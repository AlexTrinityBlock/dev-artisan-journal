---
title: "圖片上傳安全處理秘訣（Pillow 實務筆記）：從解壓縮炸彈、Polyglot 夾帶到 EXIF 轉正與像素重編碼"
description: "依循四層防線整理圖片上傳的 Pillow 實務安全處理：從接收階段限制檔案大小、點陣圖格式白名單與 MAX_IMAGE_PIXELS 防禦圖片炸彈，到 exif_transpose 轉正與純像素重編碼去 EXIF，最後落實底層套件隔離與 HTTP 標頭防禦。"
pubDate: 2026-12-07T16:49:07+01:00
category: "Security"
tags: ["Python", "Pillow", "Security", "File Upload", "Backend", "Web"]
keywords: ["Pillow 圖片上傳安全", "解壓縮炸彈防禦", "Polyglot 夾帶攻擊", "MAX_IMAGE_PIXELS", "EXIF GPS 去識別化", "像素重編碼", "應用程式安全", "後端工程師", "OWASP 檔案上傳防護", "Web 安全架構"]
featured: false
author: "Alex.Hsiao"
readTime: "9 min read"
cardImage: "./cover.webp"
cardImageAlt: "Pillow 圖片上傳安全處理管線封面圖，涵蓋 MAX_IMAGE_PIXELS、格式白名單、exif_transpose 轉正、像素重編碼與 nosniff 安全標頭"
---

處理使用者頭像、商品縮圖或表單附檔時，許多後端服務只檢查副檔名與 `Content-Type`，頂多再用 Magic Bytes 掃一下檔頭就放行寫入磁碟。這種做法在實務上幾乎形同虛設：雙重副檔名（例如 `avatar.jpg.php`）、偽造 `Content-Type`、`GIF89a` 開頭夾帶腳本的 Polyglot 多義檔，或是僅 `200 KB` 卻能展開成 `3.6 GB` 的圖片炸彈，都能輕易繞過表層檢查。這份筆記整理一套可直接落地的 Python **Pillow** 防禦管線，依循**核心防線順序、關鍵重編碼動作、解決的安全與隱私問題、進階解碼隔離與 HTTP 傳遞**四個層面，完整拆解實務做法。

<p class="mfig-source-note">參考文件：<a href="https://pillow.readthedocs.io/en/stable/reference/Image.html">Pillow Image Module Reference</a> ｜ <a href="https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html">OWASP File Upload Cheat Sheet</a></p>

<figure class="fig">
<img src="/images/pillow-image-upload-security/svg01-upload-defense-pipeline.svg" alt="Pillow 圖片上傳縱深防禦管線圖：依序經過 Raw Bytes 上限、MAX_IMAGE_PIXELS 與警告升級、formats 白名單、n_frames 動圖檢查、exif_transpose 轉正、像素重編碼剝除 EXIF，最後以 UUIDv4 儲存並搭配 nosniff 與 CSP 標頭傳遞" width="960" height="440" loading="lazy" />
<figcaption>FIG 01 // 圖片上傳縱深防禦管線：從 Raw Bytes 限流到 pixels 重編碼與隔離託管的完整關卡。</figcaption>
</figure>

## 一、核心防線順序：大小上限、格式白名單與像素炸彈防禦

處理不可信的上傳檔案時，檢查順序本身就是安全防線的一部分。在呼叫任何圖片解碼函式庫之前，必須先完成外圍限流，再進入受限的格式與像素門檻：

### 1. 在接收階段先限制檔案大小上限

不要等到整份 Multipart 檔案落地或塞進記憶體後才判斷大小。後端應在串流讀取階段就計算累積位元組數，一旦超過 `MAX_UPLOAD_BYTES`（例如頭像限制 `5 MB`）便立刻中止並回傳 `413 Payload Too Large`，避免大檔直接拖垮 Web Worker。

### 2. 採用純點陣圖格式白名單，明確拒絕 SVG 與冷門格式

副檔名與 `Content-Type` 都是客戶端可隨意偽造的字串（例如 `curl -F "file=@shell.php;type=image/jpeg"`），絕不可信。自 Pillow 8.2 起，`Image.open()` 支援 `formats` 參數，讓你**在解碼器層級直接鎖死白名單**，只允許 `JPEG`、`PNG`、`WEBP`（或視業務需求允許 `GIF`）等純點陣圖格式：

- **徹底拒絕 SVG：** SVG 本質上是 XML 程式碼，內部可直接嵌入 `<script>` 與事件處理器，若由同源網域回傳就會觸發 Stored XSS。
- **關閉冷門解析器：** 排除 TIFF、EPS、ICO、PSD、PDF 等複雜格式，能大幅縮減底層 C 函式庫的攻擊面。
- **限制動圖影格數：** 即使在白名單內，微小的動態 WebP 或 GIF 仍可能塞入上萬個影格耗盡 CPU 與記憶體。若業務僅收靜態圖，應以 `getattr(img, "n_frames", 1) > 1` 直接拒絕。

### 3. 限制長寬與像素總數，防禦解壓縮炸彈（Decompression Bomb）

PNG 與 WebP 的無失真壓縮率極高，一張 `200 KB` 的全白或規律圖樣，若標頭宣告為 `30,000 × 30,000` `RGBA`（每像素 4 bytes），解壓縮進記憶體會瞬間膨脹為 **3.6 GB**，直接導致服務 OOM。

務必在全域設定較嚴格的 `Image.MAX_IMAGE_PIXELS`（例如 `25_000_000`，約 `5000 × 5000` 像素），並透過 `warnings.simplefilter("error", Image.DecompressionBombWarning)` 將警告升級為例外；在 `img.load()` 之前也可以先檢查 `img.size`（長寬上限），確認未超標才解碼像素。

```python
import warnings
from PIL import Image

# 限制單張圖片最大像素總數（預設約 89M 像素在 API 環境仍偏高）
Image.MAX_IMAGE_PIXELS = 25_000_000
warnings.simplefilter("error", Image.DecompressionBombWarning)

ALLOWED_FORMATS = ["JPEG", "PNG", "WEBP"]
MAX_DIMENSION = 6000
MAX_FRAMES = 1
```

<figure class="fig">
<img src="/images/pillow-image-upload-security/svg02-decompression-bomb-and-polyglot.svg" alt="解壓縮炸彈與 Polyglot 夾帶攻防對比圖：左側說明 200 KB PNG 如何膨脹至 3.6 GB 並被 MAX_IMAGE_PIXELS 攔截；右側說明 GIF89a 夾帶尾部 Payload 透過像素重編碼徹底清除" width="960" height="400" loading="lazy" />
<figcaption>FIG 02 // 兩大經典威脅與防禦機制：解壓縮炸彈的記憶體膨脹攔截（左）與 Polyglot 夾帶的像素重編碼清洗（右）。</figcaption>
</figure>

## 二、Pillow 重新編碼的關鍵動作：先轉正，再拆殼重存

許多開發者會用 `img.verify()` 檢查圖片後就直接把原始檔案存起來，這是非常危險的陷阱。`img.verify()` 只檢查檔頭與結構完整性，**不會完整解碼所有像素**（也無法抓出掃描線中間的畸形資料），且呼叫後會關閉檔案指標、必須重新開啟。

真正安全的做法是**完整解碼像素（`load()`）→ 轉正方向 → 純像素另存新檔**：

### 1. 先呼叫 `ImageOps.exif_transpose(img)` 轉正方向

手機直拍照片為了節省儲存時旋轉整張點陣圖的效能，通常維持橫向像素排列，僅在 EXIF 寫入 `Orientation` 標籤（例如 `6` 代表順時針 90 度）。如果你先清空 EXIF 再重存，瀏覽器失去方向資訊，所有手機直拍照片都會橫躺或倒立。因此**必須先執行 `ImageOps.exif_transpose(img)`**，讓 Pillow 把方向直接烘焙（Bake）進像素陣列裡。

### 2. 拆殼重存去 EXIF（不寫回任何 `info`）

呼叫 `img.convert(...)` 取得純淨的 `RGB` 或 `RGBA` 像素緩衝區後，呼叫 `save()` 時**不要傳入 `exif=`、`icc_profile=` 或原始 `info` 字典**。這樣輸出端會從零建立一個全新容器，把所有 EXIF、XMP、IPTC 與註解區段徹底捨棄。

```python
import io
from PIL import Image, ImageOps

def sanitize_image(raw_bytes: bytes, output_format: str = "WEBP") -> bytes:
    with Image.open(io.BytesIO(raw_bytes), formats=ALLOWED_FORMATS) as img:
        if getattr(img, "n_frames", 1) > MAX_FRAMES:
            raise ValueError("不支援動態圖片")

        w, h = img.size
        if w > MAX_DIMENSION or h > MAX_DIMENSION:
            raise ValueError("圖片長寬超過安全上限")

        # 1. 強制完整解碼像素，驗證壓縮串流沒有截斷或畸形結構
        img.load()

        # 2. 先依 EXIF Orientation 轉正像素，再進行後續轉換
        img = ImageOps.exif_transpose(img)
        img.thumbnail((2048, 2048), Image.Resampling.LANCZOS)

        # 3. 僅保留純像素並另存全新容器，徹底剝除 EXIF / XMP / IPTC / ICC
        mode = "RGBA" if img.mode in ("RGBA", "LA", "PA") else "RGB"
        clean_img = img.convert(mode)

        out = io.BytesIO()
        if output_format == "JPEG":
            clean_img.convert("RGB").save(out, format="JPEG", quality=85, optimize=True)
        elif output_format == "PNG":
            clean_img.save(out, format="PNG", optimize=True)
        else:
            clean_img.save(out, format="WEBP", quality=82, method=4)

        return out.getvalue()
```

<figure class="fig">
<img src="/images/pillow-image-upload-security/svg03-exif-transpose-vs-strip.svg" alt="EXIF 處理順序對比圖：錯誤順序先剝除 EXIF 再重存會導致直拍照片橫躺；正確順序先呼叫 ImageOps.exif_transpose() 旋轉像素，再透過 convert 與 save 重編碼剝除 GPS 與全部 EXIF" width="960" height="360" loading="lazy" />
<figcaption>FIG 03 // EXIF 處理順序對比：必須先呼叫 ImageOps.exif_transpose() 將方向烘焙進像素，再重編碼剝除 GPS 與其餘 EXIF。</figcaption>
</figure>

## 三、重新編碼能解決哪些安全與隱私問題？

透過「完整解碼後純像素重編碼」，原本檔案裡除了像素以外的所有位元組都會被丟棄，一次解決四類實務問題：

- **保護個人隱私：** 自動清除 GPS 經緯度、拍攝時間、手機裝置型號與編輯軟體版本，防止使用者上傳生活照時外洩住家或工作地點，同時略微替檔案瘦身。
- **破壞複合檔（Polyglot）與隱藏腳本：** 攻擊者常在 `GIF89a` 檔頭後、檔案結尾（EOF 之後）、JPEG `APPn` 區段或 PNG `tEXt` 註解區塊夾帶 PHP / JavaScript 負載。重編碼後的檔案只由純像素生成，這些夾帶程式碼會被完全摧毀。
- **攔截偽裝檔案：** 把 `.php`、`.html` 或損毀的二進位檔改名為 `.jpg` 上傳時，強制 `img.load()` 完整解碼會在解析階段直接拋出 `UnidentifiedImageError` 或 `OSError`，立即阻擋寫入。
- **標準化圖片結構：** 統一輸出成規格齊全的 WebP / JPEG / PNG 與標準色彩模式（`RGB` / `RGBA`），能大幅降低畸形色表、異常 Chunk 或非標準編碼導致前端瀏覽器與行動端 App 渲染閃退的機率。

## 四、容易忽略的進階風險與儲存傳遞隔離

就算邏輯寫對了，實務維運上還有兩個常被低估的風險與最後一哩路防線：

### 1. 解碼當下風險最高，務必隔離與更新底層 C 套件

Pillow 的影像解碼底層依賴 `libjpeg-turbo`、`libpng`、`libwebp`、`zlib` 等 C 函式庫。**「伺服器正在解碼不可信外部輸入」的那一瞬間，反而是整個系統風險最高的時刻**——一旦底層 C 函式庫存在緩衝區溢位或記憶體損毀漏洞，攻擊者就能在解碼階段發動攻擊。因此：

- 務必在**完成檔案大小、格式白名單與像素上限檢查之後**才呼叫 `img.load()`。
- 定期更新基礎映像檔與 Pillow / 系統套件（`libjpeg`、`libpng`、`libwebp`）。
- 高安全需求場景下，將轉檔任務拆進**權限受限（無網路、唯讀根目錄、嚴格記憶體與 CPU Cgroup 限制）的獨立容器或 Worker** 中執行，避免單一圖片漏洞波及主應用伺服器。

### 2. 儲存命名與 HTTP 傳遞隔離（FastAPI 完整範例）

| 防線層級 | 具體作法 | 防禦目標 |
| :--- | :--- | :--- |
| **檔名隔離** | 一律以 `uuid.uuid4().hex` 重新命名，捨棄使用者原始檔名 | 防止路徑穿越（`../../etc/passwd`）、雙重副檔名與檔名覆蓋 |
| **網域隔離** | 託管於獨立網域（如 `cdn.example-usercontent.com`）或 Object Storage（S3 / R2） | 就算發生未知瀏覽器解析缺陷，Cookie 與主站 Origin 也不會被同源存取 |
| **安全回應標頭** | 設定 `X-Content-Type-Options: nosniff`、`Content-Security-Policy: default-src 'none'` 與明確 `Content-Type` | 阻止瀏覽器做 MIME Sniffing，並禁止任何內嵌 Script 或主動內容執行 |

以下是一份整合四層防線的 FastAPI 完整上傳與安全輸出範例：

```python
import io
import uuid
import warnings
from pathlib import Path
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.responses import Response
from PIL import Image, ImageOps, UnidentifiedImageError

Image.MAX_IMAGE_PIXELS = 25_000_000
warnings.simplefilter("error", Image.DecompressionBombWarning)

MAX_UPLOAD_BYTES = 5 * 1024 * 1024  # 5 MB
ALLOWED_FORMATS = ["JPEG", "PNG", "WEBP"]
MAX_DIMENSION = 6000
UPLOAD_DIR = Path("/var/app/uploads")

app = FastAPI()

async def read_limited_bytes(upload: UploadFile, limit: int) -> bytes:
    chunks: list[bytes] = []
    total = 0
    while chunk := await upload.read(64 * 1024):
        total += len(chunk)
        if total > limit:
            raise HTTPException(status_code=413, detail="檔案大小超過 5 MB 上限")
        chunks.append(chunk)
    return b"".join(chunks)

@app.post("/api/v1/upload-avatar")
async def upload_avatar(file: UploadFile = File(...)):
    raw_bytes = await read_limited_bytes(file, MAX_UPLOAD_BYTES)

    try:
        with Image.open(io.BytesIO(raw_bytes), formats=ALLOWED_FORMATS) as img:
            if getattr(img, "n_frames", 1) > 1:
                raise HTTPException(status_code=400, detail="不支援動態圖片")

            w, h = img.size
            if w > MAX_DIMENSION or h > MAX_DIMENSION:
                raise HTTPException(status_code=400, detail="圖片尺寸超過上限")

            img.load()
            img = ImageOps.exif_transpose(img)
            img.thumbnail((1024, 1024), Image.Resampling.LANCZOS)

            mode = "RGBA" if img.mode in ("RGBA", "LA", "PA") else "RGB"
            clean = img.convert(mode)

            out = io.BytesIO()
            clean.save(out, format="WEBP", quality=82, method=4)
            clean_bytes = out.getvalue()
    except (UnidentifiedImageError, Image.DecompressionBombError, Image.DecompressionBombWarning, OSError):
        raise HTTPException(status_code=400, detail="無效或過大的圖片檔案")

    safe_filename = f"{uuid.uuid4().hex}.webp"
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    (UPLOAD_DIR / safe_filename).write_bytes(clean_bytes)

    return {"filename": safe_filename, "bytes": len(clean_bytes)}

@app.get("/media/{filename}")
def serve_media(filename: str):
    stem, _, ext = filename.partition(".")
    if ext != "webp" or len(stem) != 32 or not all(c in "0123456789abcdef" for c in stem):
        raise HTTPException(status_code=404, detail="Not found")

    target = UPLOAD_DIR / filename
    if not target.is_file():
        raise HTTPException(status_code=404, detail="Not found")

    return Response(
        content=target.read_bytes(),
        media_type="image/webp",
        headers={
            "X-Content-Type-Options": "nosniff",
            "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'",
            "Cache-Control": "public, max-age=31536000, immutable",
        },
    )
```

在正式環境中，最理想的架構是將重編碼後的 `clean_bytes` 直接上傳到 S3 或 Cloudflare R2 等物件儲存並透過獨立 CDN 網域提供讀取，同時在 CDN 回應標頭補上 `X-Content-Type-Options: nosniff` 與嚴格的 `Content-Security-Policy`，讓應用伺服器本身完全不需要承擔靜態檔 I/O 與同源安全風險。

<p class="mfig-source-note">主要參考來源：<a href="https://pillow.readthedocs.io/en/stable/reference/Image.html">Pillow Image Module Reference</a> ｜ <a href="https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html">OWASP File Upload Cheat Sheet</a></p>
