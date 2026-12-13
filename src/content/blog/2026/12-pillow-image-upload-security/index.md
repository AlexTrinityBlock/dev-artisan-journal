---
title: "Image Upload Security with Pillow: Practical Defense Against Decompression Bombs, Polyglots, and EXIF Leaks"
description: "Production-tested Python and Pillow practices for hardening image uploads against decompression bombs, polyglot payloads, unsafe decoders, EXIF GPS leaks, sideways mobile photos, and C-codec risks."
pubDate: 2026-12-07T16:49:07+01:00
category: "Security"
tags: ["Python", "Pillow", "Security", "File Upload", "Backend", "Web"]
keywords: ["Pillow Image Security", "Decompression Bomb Defense", "Polyglot File Attack", "MAX_IMAGE_PIXELS", "EXIF GPS Stripping", "Pixel Re-encoding", "X-Content-Type-Options nosniff", "Application Security", "Backend Engineer", "OWASP File Upload"]
featured: false
author: "Alex.Hsiao"
readTime: "9 min read"
cardImage: "./cover.webp"
cardImageAlt: "Monochrome architectural diagram of a hardened Pillow image upload pipeline covering MAX_IMAGE_PIXELS, format allowlists, exif_transpose, pixel re-encoding, and nosniff delivery"
---

# Image Upload Security with Pillow: Practical Defense Against Decompression Bombs, Polyglots, and EXIF Leaks

Accepting user-uploaded images looks deceptively simple until an attacker uploads a 40 KB PNG that expands to 1.6 GB of RAM, a `GIF89a` polyglot carrying executable script bytes, or a smartphone photo leaking home GPS coordinates in EXIF metadata. Checking file extensions (`avatar.jpg.php`), trusting client-supplied `Content-Type` headers, or calling Python's legacy `imghdr` module (deprecated in 3.11 and removed in 3.13) only inspects outer labels—none of those stop crafted payloads. Hardening an image upload endpoint requires a strict **defense order** paired with **full pixel-buffer re-encoding**, **C-library isolation**, and **safe HTTP delivery**.

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://pillow.readthedocs.io/en/stable/reference/Image.html" target="_blank" rel="noopener noreferrer">Pillow Image Module Reference</a> · <a href="https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html" target="_blank" rel="noopener noreferrer">OWASP File Upload Cheat Sheet</a></p>

## 1. Core Defense Order: Ingestion Cap, Raster Allowlist, and `MAX_IMAGE_PIXELS`

Order matters when handling untrusted bytes. Never let a decoder allocate unbounded memory or probe arbitrary parsers before basic resource limits are enforced.

<figure class="fig">
  <img src="/images/pillow-image-upload-security/svg01-upload-defense-pipeline.svg" alt="Monochrome defense-in-depth pipeline for Pillow image uploads showing byte cap, MAX_IMAGE_PIXELS check, format allowlist, verify plus full decode, exif_transpose, pixel re-encoding, UUIDv4 storage, and nosniff isolated delivery" width="960" height="440" loading="lazy" />
  <figcaption><strong>Figure 1 — Hardened Pillow Image Upload Pipeline:</strong> Every upload passes through strict byte-size streaming, pixel-count limits, an explicit raster-only decoder allowlist, full pixel decoding, orientation normalization, clean re-encoding, and isolated <code>nosniff</code> delivery.</figcaption>
</figure>

### (a) File Size Cap at Ingestion

Never call `await file.read()` unboundedly into memory or pass an unmeasured stream directly into `Image.open()`. Stream incoming chunks up to a hard byte ceiling (for example, `10 MiB`) *before* touching Pillow:

```python
from io import BytesIO

MAX_UPLOAD_BYTES = 10 * 1024 * 1024  # 10 MiB raw upload cap
CHUNK_SIZE = 64 * 1024               # 64 KiB read chunks


class UploadTooLargeError(ValueError):
    """Raised when the raw upload stream exceeds MAX_UPLOAD_BYTES."""


async def read_bounded_upload(upload_file, max_bytes: int = MAX_UPLOAD_BYTES) -> BytesIO:
    """Stream an async UploadFile (FastAPI/Starlette) into memory with a strict byte cap."""
    buf = BytesIO()
    total = 0
    while chunk := await upload_file.read(CHUNK_SIZE):
        total += len(chunk)
        if total > max_bytes:
            raise UploadTooLargeError(f"Upload exceeds {max_bytes} bytes")
        buf.write(chunk)
    buf.seek(0)
    return buf
```

In **Flask**, set `app.config["MAX_CONTENT_LENGTH"] = 10 * 1024 * 1024` at the WSGI layer and still bound stream reads when ingesting from object-storage webhooks or custom workers.

### (b) Raster-Only Format Allowlist (Reject SVG and Obscure Decoders)

By default, `Image.open(buf)` probes **over 40 registered decoders**—including `EPS`, `PDF`, `PSD`, `TIFF`, `ICO`, `TGA`, and `PCX`. Many of those formats expose complex legacy C parsers or invoke external tools (such as Ghostscript for `EPS`). Meanwhile, **SVG** is not a raster image at all: it is an XML document that can embed `<script>` tags, event handlers (`onload=`), and external resource references, making any inline-served SVG an immediate **Stored XSS** vector.

Restrict Pillow to an explicit raster-only allowlist via `formats`:

```python
ALLOWED_INPUT_FORMATS = ("JPEG", "PNG", "WEBP")  # Add "GIF" only if needed

with Image.open(buf, formats=ALLOWED_INPUT_FORMATS) as img:
    ...
```

If you permit animated formats (`WEBP` or `GIF`), also check `getattr(img, "n_frames", 1)` immediately after opening and reject excessive frame counts (e.g., `n_frames > 1` for static avatars, or `n_frames > 60` for short animations) to prevent frame-iteration CPU/memory exhaustion.

### (c) Width/Height & `Image.MAX_IMAGE_PIXELS` Header Check Before Full Decode

A **decompression bomb** exploits compressed-to-uncompressed asymmetry: a **50 KB** PNG of solid pixels can declare `20,000 × 20,000` dimensions, allocating **~1.6 GB** of raw RGBA RAM (`20,000 × 20,000 × 4` bytes) during full decode.

Pillow's default `Image.MAX_IMAGE_PIXELS` (`89_478_485`, ~89.5 MP) is too generous for typical web uploads, and between `1×` and `2×` that limit Pillow **only emits `Image.DecompressionBombWarning`** instead of raising an error. Lower the threshold (e.g., `25_000_000` for ~5000 × 5000), promote the warning to an exception, and enforce explicit max width/height bounds from the header *before* calling `img.load()`:

```python
import warnings
from PIL import Image

Image.MAX_IMAGE_PIXELS = 25_000_000  # ~25 MP (~100 MB raw RGBA worst case)
warnings.simplefilter("error", Image.DecompressionBombWarning)
```

---

## 2. Key Pillow Re-Encoding Actions: `exif_transpose()` First, Then Strip & Re-Save

Calling [`img.verify()`](https://pillow.readthedocs.io/en/stable/reference/Image.html#PIL.Image.Image.verify) is only a preliminary header/CRC check: it does **not** decode all pixel scanlines and leaves the underlying file pointer unusable, requiring `buf.seek(0)` and a second `Image.open()`. To neutralize container-level attacks, you must **fully decode into pixels and re-encode**.

### (a) Run `ImageOps.exif_transpose(img)` *First*

Smartphones capture sensor pixels in landscape orientation and store rotation instructions in the EXIF `Orientation` tag (`1`–`8`). If you strip EXIF metadata *before* transposing (or copy pixels into a fresh `Image.new()` first), the orientation tag is lost and **portrait mobile photos turn 90° sideways or upside down**. Always call `img = ImageOps.exif_transpose(img)` **before** converting modes or discarding metadata—this physically rotates/flips the pixel grid and clears the `Orientation` tag.

<figure class="fig">
  <img src="/images/pillow-image-upload-security/svg03-exif-transpose-vs-strip.svg" alt="Comparison showing wrong order where stripping EXIF first turns a portrait mobile photo sideways versus correct order where ImageOps.exif_transpose runs before mode conversion and clean WebP re-encoding" width="960" height="440" loading="lazy" />
  <figcaption><strong>Figure 2 — <code>ImageOps.exif_transpose()</code> Ordering Rule:</strong> Stripping EXIF before transposing loses the sensor orientation tag and rotates portrait photos sideways. Calling <code>exif_transpose()</code> first bakes the rotation into the pixel grid before clean re-encoding drops GPS and camera metadata.</figcaption>
</figure>

### (b) "Strip the Shell & Re-Save" From Raw Pixels

After `exif_transpose()`, call `img.load()` to force full pixel decompression, normalize the color mode (`RGBA` if alpha transparency is present, otherwise `RGB`), optionally downscale with `thumbnail()`, and save to a fresh `BytesIO` buffer **without** passing `exif`, `icc_profile`, or `pnginfo`/`info` dictionaries back into `save()`:

```python
import warnings
from io import BytesIO
from PIL import Image, ImageOps, UnidentifiedImageError

Image.MAX_IMAGE_PIXELS = 25_000_000

ALLOWED_INPUT_FORMATS = ("JPEG", "PNG", "WEBP")
MAX_DIMENSION = 2048
MAX_FRAMES = 1


class InvalidImageError(ValueError):
    """Raised when an upload fails format, dimension, or decode validation."""


def sanitize_image(raw_buf: BytesIO) -> tuple[BytesIO, str, str]:
    """
    Validate, orient, decode, and re-encode an untrusted image buffer to clean WebP.
    Returns (clean_bytes_io, file_extension, content_type).
    """
    with warnings.catch_warnings():
        warnings.simplefilter("error", Image.DecompressionBombWarning)

        # Pass 1: Header, frame-count, and structural verification
        try:
            raw_buf.seek(0)
            with Image.open(raw_buf, formats=ALLOWED_INPUT_FORMATS) as probe:
                if getattr(probe, "n_frames", 1) > MAX_FRAMES:
                    raise InvalidImageError("Animated images are not permitted")
                if probe.width > 10_000 or probe.height > 10_000:
                    raise InvalidImageError("Image dimensions exceed maximum bounds")
                probe.verify()
        except (UnidentifiedImageError, Image.DecompressionBombError,
                Image.DecompressionBombWarning, OSError, SyntaxError) as exc:
            raise InvalidImageError("Invalid or unsafe image file") from exc

        # Pass 2: Re-open, transpose orientation, full pixel decode, and clean re-encode
        try:
            raw_buf.seek(0)
            with Image.open(raw_buf, formats=ALLOWED_INPUT_FORMATS) as img:
                img.load()  # Force full pixel decompression

                # MUST run before stripping metadata so portrait photos stay upright
                img = ImageOps.exif_transpose(img)

                has_alpha = img.mode in ("RGBA", "LA") or (
                    img.mode == "P" and "transparency" in img.info
                )
                clean = img.convert("RGBA" if has_alpha else "RGB")
                clean.thumbnail((MAX_DIMENSION, MAX_DIMENSION), Image.Resampling.LANCZOS)

                out = BytesIO()
                # Saving without exif= or icc_profile= drops EXIF, XMP, IPTC, and GPS
                clean.save(out, format="WEBP", quality=85, method=4)
                out.seek(0)
                return out, "webp", "image/webp"
        except (UnidentifiedImageError, Image.DecompressionBombError,
                Image.DecompressionBombWarning, OSError, ValueError) as exc:
            raise InvalidImageError("Failed to decode and re-encode image") from exc
```

---

## 3. Security & Privacy Problems Solved by Re-Encoding

Re-encoding from raw pixels is not just a format conversion—it resolves four distinct security and privacy classes simultaneously:

1. **Privacy & Bandwidth Reduction:** Discards EXIF GPS coordinates, capture timestamps, camera/phone models, serial numbers, and embedded EXIF thumbnails—protecting user privacy while significantly reducing stored file size.
2. **Breaking Polyglots & Hidden Scripts:** Because only raw `RGB`/`RGBA` pixel arrays are encoded into a brand-new container, any PHP, HTML, JavaScript, or ZIP payload hidden after JPEG `EOI` (`\xFF\xD9`), PNG `IEND`, comment chunks (`COM`, `tEXt`/`zTXt`), or XMP/EXIF tags is completely eliminated.
3. **Catching Disguised Executables & Scripts:** Calling `img.load()` forces full scanline decompression. Any executable, shell script, or text file disguised with a prepended `GIF89a` or `\x89PNG` header immediately fails decoding and is rejected before reaching storage.
4. **Normalizing Malformed Structures:** Re-encoding produces a clean, spec-compliant bitstream, preventing malformed headers, corrupted color tables, or non-standard chunk layouts from crashing downstream browsers, mobile apps, or thumbnail services.

<figure class="fig">
  <img src="/images/pillow-image-upload-security/svg02-decompression-bomb-and-polyglot.svg" alt="Diagram comparing a decompression bomb expanding from 50 KB compressed to 1.6 GB RAM against a GIF89a polyglot containing hidden script or PHP payloads after image data" width="960" height="440" loading="lazy" />
  <figcaption><strong>Figure 3 — Decompression Bombs vs. Polyglot Payloads:</strong> Compressed byte caps alone cannot stop a 50 KB image from allocating 1.6 GB of pixel RAM, while magic-byte checks cannot detect executable payloads appended after image markers or hidden in metadata chunks.</figcaption>
</figure>

---

## 4. Overlooked Advanced Risks & Safe Delivery Hardening

### (a) The Decoding Moment Carries the Highest Risk

Even with re-encoding, **parsing untrusted input inside Pillow's decoders is the highest-risk step**. Before `img.load()` allocates buffers or walks compressed bitstreams, you must already have enforced:
- Raw byte size cap (`MAX_UPLOAD_BYTES`)
- Raster-only `formats=` allowlist
- Header dimension bounds, `n_frames`, `Image.MAX_IMAGE_PIXELS`, and `DecompressionBombWarning` promotion.

### (b) Isolating & Updating Underlying C Libraries (`libjpeg`, `libpng`, `libwebp`)

Pillow delegates heavy decoding to native C libraries (`libjpeg-turbo`, `libpng`, `libwebp`, `zlib`). Historically, severe vulnerabilities (heap buffer overflows, integer overflows) have occurred inside those C codecs when parsing crafted bitstreams. For high-risk or multi-tenant workloads:

- **Keep Pillow and system codecs patched:** Regularly update `pillow` wheels (which bundle `libjpeg-turbo`, `libpng`, and `libwebp`) and OS packages.
- **Isolate the decode worker:** Run image sanitization inside a **restricted-privilege container or worker process**—non-root UID, read-only root filesystem, dropped Linux capabilities, strict memory/CPU cgroup limits, and **no outbound network access**—so a hypothetical codec memory-corruption bug cannot pivot into your database or internal network.

### (c) Safe Storage & HTTP Delivery Hardening

Finally, follow the [OWASP File Upload Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html) for storage and serving:

- **UUIDv4 filenames only:** Discard `upload.filename` completely (do not rely on `os.path.basename()` for disk keys). Store files under `f"{uuid.uuid4().hex}.{ext}"` outside the web root or in object storage.
- **Separate origin & strict headers:** Serve user uploads from a dedicated domain (e.g., `usercontent.example.com`) with `X-Content-Type-Options: nosniff`, `Content-Security-Policy: default-src 'none'; sandbox`, and an explicit `Content-Type: image/webp`.

```python
import uuid
from pathlib import Path
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.responses import Response

app = FastAPI()
UPLOAD_DIR = Path("/var/lib/app/sanitized_uploads")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


@app.post("/api/avatars")
async def upload_avatar(file: UploadFile = File(...)):
    try:
        raw_buf = await read_bounded_upload(file)
        clean_buf, ext, content_type = sanitize_image(raw_buf)
    except UploadTooLargeError as exc:
        raise HTTPException(status_code=413, detail=str(exc)) from exc
    except InvalidImageError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    key = f"{uuid.uuid4().hex}.{ext}"
    (UPLOAD_DIR / key).write_bytes(clean_buf.getvalue())
    return {"key": key, "content_type": content_type}


@app.get("/cdn/{key}")
def serve_avatar(key: str):
    if not key.endswith(".webp") or len(key) != 37 or not key[:-5].isalnum():
        raise HTTPException(status_code=404, detail="Not found")

    target = (UPLOAD_DIR / key).resolve()
    if target.parent != UPLOAD_DIR.resolve() or not target.is_file():
        raise HTTPException(status_code=404, detail="Not found")

    return Response(
        content=target.read_bytes(),
        media_type="image/webp",
        headers={
            "X-Content-Type-Options": "nosniff",
            "Content-Security-Policy": "default-src 'none'; sandbox",
            "Cache-Control": "public, max-age=31536000, immutable",
        },
    )
```

---

## Summary Checklist

| Defense Layer | Threat Mitigated | Production Rule |
| :--- | :--- | :--- |
| **Bounded Stream Read** | Request memory exhaustion / DoS | Cap raw upload bytes (`MAX_UPLOAD_BYTES`) *before* `Image.open()` |
| **Raster-Only `formats=`** | SVG XSS & obscure C parsers (EPS/PDF/TIFF) | Pass `formats=("JPEG", "PNG", "WEBP")` explicitly; cap `n_frames` |
| **Header Bounds & `MAX_IMAGE_PIXELS`** | Decompression bombs | Set `Image.MAX_IMAGE_PIXELS = 25_000_000` + promote `DecompressionBombWarning` |
| **`exif_transpose()` First** | Sideways portrait mobile photos | Call `ImageOps.exif_transpose(img)` *before* mode conversion and stripping |
| **Full `load()` + Clean Re-Encode** | Polyglots, EXIF/GPS leaks, malformed chunks | Decode all pixels, convert to `RGB`/`RGBA`, save fresh `WEBP` without EXIF/ICC |
| **Isolated Worker + `nosniff` Delivery** | C-codec CVEs, path traversal, stored XSS | Isolate decode workers, patch codecs, use UUIDv4 keys, separate origin + `nosniff` |

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://pillow.readthedocs.io/en/stable/reference/Image.html" target="_blank" rel="noopener noreferrer">Pillow Image Module Reference</a> · <a href="https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html" target="_blank" rel="noopener noreferrer">OWASP File Upload Cheat Sheet</a></p>
