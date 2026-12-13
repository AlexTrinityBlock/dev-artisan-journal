---
title: "PNG vs. WebP vs. AVIF: A Practical Guide with Real Small Image Benchmarks"
description: "Skip abstract codec jargon: inspect 9 real small PNG, WebP, and AVIF files side-by-side—a transparent character sprite, a NASA orbital sunset photo, and a crisp UI card—with exact measured byte sizes and a 3-second decision guide."
pubDate: 2026-11-29T06:37:51+01:00
category: "Web"
tags: ["PNG", "WebP", "AVIF", "Image Optimization", "Web Performance", "Web"]
keywords: ["PNG vs WebP vs AVIF", "AVIF Compression", "Image Optimization", "Core Web Vitals", "Web Performance", "Frontend Engineering", "Senior Frontend Engineer", "Asset Pipeline", "Web Standards", "UI Performance"]
featured: false
author: "Alex.Hsiao"
readTime: "10 min read"
cardImage: "./cover.webp"
cardImageAlt: "Real measured file-size comparison of PNG, WebP, and AVIF across a transparent sprite, a NASA orbital sunset photograph, and a crisp UI card"
---

# PNG vs. WebP vs. AVIF: A Practical Guide with Real Small Image Benchmarks

Whenever you publish an article, landing page, or app UI, the same practical question pops up: **"Should I export this image as PNG, WebP, or AVIF?"**

In plain everyday terms, the three formats play very different roles:

- **PNG is a sealed archival box**: every single pixel you put in comes back out 100% bit-for-bit identical, with zero compression artifacts. The catch is weight—the moment an image has natural texture or camera noise, the box gets heavy fast.
- **WebP is the all-purpose daily workhorse**: it ships both lossy and lossless engines, supports transparency and animation, encodes quickly, and runs almost everywhere on the modern web.
- **AVIF is next-generation vacuum-sealed packing**: it borrows the intra-frame codec from AV1 video to squeeze still images into tiny payloads while supporting 10-bit / 12-bit color depth and silky-smooth gradients—at the cost of slower CPU encoding.

<p class="mfig-source-note"><strong>Primary Specifications &amp; Official Docs:</strong> Every technical claim and workflow in this guide links directly to the canonical standards—<a href="https://www.w3.org/TR/png-3/">W3C PNG Specification (Third Edition)</a>, <a href="https://developers.google.com/speed/webp">Google WebP Documentation</a>, <a href="https://aomediacodec.github.io/av1-avif/">AOMedia AVIF Specification</a>, and the <a href="https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Image_types">MDN Image File Type and Format Guide</a>.</p>

Instead of reading abstract numbers in a vacuum, we took **identical uncompressed pixel buffers**, encoded them locally with Bun and `sharp` into `.png`, `.webp`, and `.avif`, and embedded all **9 real small files** right here on this page so you can inspect the pixels and byte counts yourself.

## One-Minute Overview: What Sets the Three Formats Apart

<div class="imgfmt-overview">
  <div class="imgfmt-pill-card">
    <span class="imgfmt-pill-kicker">PNG · 1996 · W3C STANDARD</span>
    <h4>Archival Box (Lossless Only)</h4>
    <p>Uses DEFLATE compression to guarantee exact pixel fidelity with zero artifacts. Great for flat diagrams, master assets, and editing workflows—but bloated for photos or rich illustrations.</p>
    <div class="imgfmt-pill-meta">Codec: DEFLATE · Lossless only</div>
  </div>
  <div class="imgfmt-pill-card imgfmt-pill-card--webp">
    <span class="imgfmt-pill-kicker">WebP · 2010 · GOOGLE</span>
    <h4>Daily Workhorse (Dual Mode)</h4>
    <p>Combines VP8 (lossy) and VP8L (lossless) in one container. Shrinks photos by 90%+ vs. PNG, frequently beats PNG in lossless mode too, encodes fast, and enjoys near-universal browser support.</p>
    <div class="imgfmt-pill-meta">Codec: VP8 / VP8L · Lossy + Lossless</div>
  </div>
  <div class="imgfmt-pill-card imgfmt-pill-card--avif">
    <span class="imgfmt-pill-kicker">AVIF · 2019 · AOMEDIA</span>
    <h4>Vacuum-Sealed (Smallest Files)</h4>
    <p>Encodes still images as AV1 video keyframes. Delivers dramatic savings on photographs, sky gradients, and transparent sprites, plus 10/12-bit color and HDR for ultra-fast LCP loads.</p>
    <div class="imgfmt-pill-meta">Codec: AV1 Intra · 10/12-bit Color</div>
  </div>
</div>

Before we inspect each test set individually, here are all **9 locally measured file sizes** plotted on one shared linear KB axis so the scale difference jumps off the screen:

<figure class="imgfmt-svg-fig">
  <div class="imgfmt-bench-head">
    <span class="card-tag">FIG 01 // MEASURED FILE SIZE FROM IDENTICAL RAW PIXELS (LINEAR KB)</span>
    <span class="imgfmt-bench-sub">ENCODED LOCALLY WITH BUN + SHARP · SHORTER IS LIGHTER</span>
  </div>
  <div class="imgfmt-svg-body">
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 368" role="img" aria-label="Measured file sizes in kilobytes for PNG, WebP, and AVIF across transparent sprite, NASA photo, and crisp UI card test sets">
      <rect width="760" height="368" fill="#F0EFEB"/>
      <rect x="210" y="14" width="12" height="12" fill="#B0AFA9"/>
      <text x="228" y="24" font-family="DejaVu Sans Mono, monospace" font-size="11" font-weight="700" fill="#1C1C1A">PNG</text>
      <rect x="284" y="14" width="12" height="12" fill="#4A4944"/>
      <text x="302" y="24" font-family="DejaVu Sans Mono, monospace" font-size="11" font-weight="700" fill="#1C1C1A">WebP</text>
      <rect x="366" y="14" width="12" height="12" fill="#B08A36"/>
      <text x="384" y="24" font-family="DejaVu Sans Mono, monospace" font-size="11" font-weight="700" fill="#1C1C1A">AVIF</text>
      <text x="742" y="24" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="10" fill="#65645E">Shared scale: 0 – 130 KB</text>
      <line x1="210" y1="42" x2="210" y2="338" stroke="#65645E" stroke-width="1"/>
      <line x1="300" y1="42" x2="300" y2="338" stroke="#DEDDD6" stroke-width="0.8" stroke-dasharray="3 3"/>
      <line x1="390" y1="42" x2="390" y2="338" stroke="#DEDDD6" stroke-width="0.8" stroke-dasharray="3 3"/>
      <line x1="480" y1="42" x2="480" y2="338" stroke="#DEDDD6" stroke-width="0.8" stroke-dasharray="3 3"/>
      <line x1="570" y1="42" x2="570" y2="338" stroke="#DEDDD6" stroke-width="0.8" stroke-dasharray="3 3"/>
      <text x="196" y="72" text-anchor="end" font-family="DejaVu Sans, sans-serif" font-size="12" font-weight="700" fill="#1C1C1A">Set 1 · Transparent Sprite</text>
      <text x="196" y="90" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="10" fill="#65645E">240×360 RGBA</text>
      <rect x="210" y="54" width="334" height="18" fill="#B0AFA9"/>
      <text x="552" y="67" font-family="DejaVu Sans Mono, monospace" font-size="11" font-weight="700" fill="#1C1C1A">111.3 KB</text>
      <rect x="210" y="78" width="60" height="18" fill="#4A4944"/>
      <text x="278" y="91" font-family="DejaVu Sans Mono, monospace" font-size="11" font-weight="700" fill="#1C1C1A">19.9 KB (-82.1%)</text>
      <rect x="210" y="102" width="36" height="18" fill="#B08A36"/>
      <text x="254" y="115" font-family="DejaVu Sans Mono, monospace" font-size="11" font-weight="700" fill="#1C1C1A">12.1 KB (-89.1%)</text>
      <line x1="18" y1="138" x2="742" y2="138" stroke="#DEDDD6" stroke-width="0.8"/>
      <text x="196" y="174" text-anchor="end" font-family="DejaVu Sans, sans-serif" font-size="12" font-weight="700" fill="#1C1C1A">Set 2 · Real NASA Photo</text>
      <text x="196" y="192" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="10" fill="#65645E">360×240 RGB</text>
      <rect x="210" y="156" width="362" height="18" fill="#B0AFA9"/>
      <text x="580" y="169" font-family="DejaVu Sans Mono, monospace" font-size="11" font-weight="700" fill="#1C1C1A">120.7 KB</text>
      <rect x="210" y="180" width="11" height="18" fill="#4A4944"/>
      <text x="229" y="193" font-family="DejaVu Sans Mono, monospace" font-size="11" font-weight="700" fill="#1C1C1A">3.7 KB (-97.0%)</text>
      <rect x="210" y="204" width="7" height="18" fill="#B08A36"/>
      <text x="225" y="217" font-family="DejaVu Sans Mono, monospace" font-size="11" font-weight="700" fill="#1C1C1A">2.3 KB (-98.1%)</text>
      <line x1="18" y1="240" x2="742" y2="240" stroke="#DEDDD6" stroke-width="0.8"/>
      <text x="196" y="276" text-anchor="end" font-family="DejaVu Sans, sans-serif" font-size="12" font-weight="700" fill="#1C1C1A">Set 3 · Crisp UI Card</text>
      <text x="196" y="294" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="10" fill="#65645E">360×220 Flat Text</text>
      <rect x="210" y="258" width="36" height="18" fill="#B0AFA9"/>
      <text x="254" y="271" font-family="DejaVu Sans Mono, monospace" font-size="11" font-weight="700" fill="#1C1C1A">11.9 KB</text>
      <rect x="210" y="282" width="21" height="18" fill="#4A4944"/>
      <text x="239" y="295" font-family="DejaVu Sans Mono, monospace" font-size="11" font-weight="700" fill="#1C1C1A">7.0 KB (Lossless -40.9%)</text>
      <rect x="210" y="306" width="12" height="18" fill="#B08A36"/>
      <text x="230" y="319" font-family="DejaVu Sans Mono, monospace" font-size="11" font-weight="700" fill="#1C1C1A">3.9 KB (-67.3%)</text>
      <line x1="210" y1="338" x2="600" y2="338" stroke="#65645E" stroke-width="1"/>
      <text x="210" y="355" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="10" fill="#65645E">0 KB</text>
      <text x="300" y="355" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="10" fill="#65645E">30 KB</text>
      <text x="390" y="355" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="10" fill="#65645E">60 KB</text>
      <text x="480" y="355" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="10" fill="#65645E">90 KB</text>
      <text x="570" y="355" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="10" fill="#65645E">120 KB</text>
    </svg>
  </div>
  <figcaption class="imgfmt-cap"><strong>FIG 01:</strong> Exact measured file sizes produced by encoding identical raw pixel buffers into PNG, WebP, and AVIF via <code>sharp</code>. WebP and AVIF cut transparent illustrations and real photos by 82%–98%, while on flat UI graphics PNG starts small—and Lossless WebP trims another 40.9% without altering a single pixel.</figcaption>
</figure>

Now let's examine all 9 **real encoded image files** side-by-side. Click "Open original ↗" under any card—or open your browser's Network panel—to verify every file extension and exact transfer size directly.

## Benchmark 1: Transparent Character Illustration (Alpha + Fine Line Art)

One of the stickiest myths in web development is: *"If it needs a transparent background, it has to be PNG."*

That was true fifteen years ago when classic JPEG had no alpha channel—but **both WebP and AVIF natively support full 8-bit alpha transparency**, including smooth semi-transparent edges. Below, we resized our transparent character sprite **Vellum** (from the open-source [Apsor Archive](https://github.com/AlexTrinityBlock/apsor-archive)) to a common `240×360` RGBA buffer and placed all three outputs on a checkerboard backdrop so you can inspect the transparency edges directly:

<figure class="imgfmt-bench">
  <div class="imgfmt-bench-head">
    <span class="card-tag">BENCHMARK 01 // TRANSPARENT CHARACTER SPRITE (240×360 RGBA)</span>
    <span class="imgfmt-bench-sub">IDENTICAL SOURCE PIXELS · CHECKERBOARD ALPHA VERIFICATION</span>
  </div>
  <div class="imgfmt-grid">
    <div class="imgfmt-card">
      <div class="imgfmt-card-head">
        <span class="imgfmt-badge">PNG</span>
        <span class="imgfmt-file">alpha-vellum.png</span>
      </div>
      <a class="imgfmt-stage imgfmt-stage--alpha imgfmt-checker" href="/images/png-webp-avif/alpha-vellum.png" target="_blank" rel="noopener noreferrer" aria-label="Open original alpha-vellum.png">
        <img src="/images/png-webp-avif/alpha-vellum.png" alt="Transparent character illustration Vellum encoded as PNG" width="240" height="360" loading="lazy" />
      </a>
      <div class="imgfmt-metrics">
        <div><span class="imgfmt-size">111.3 KB</span> <span class="imgfmt-bytes">(114,010 B)</span></div>
        <span class="imgfmt-delta">Baseline 100%</span>
      </div>
      <div class="imgfmt-card-foot">
        <span class="imgfmt-codec-note">compressionLevel: 9</span>
        <a class="imgfmt-open" href="/images/png-webp-avif/alpha-vellum.png" target="_blank" rel="noopener noreferrer">Open original ↗</a>
      </div>
    </div>
    <div class="imgfmt-card">
      <div class="imgfmt-card-head">
        <span class="imgfmt-badge imgfmt-badge--webp">WebP</span>
        <span class="imgfmt-file">alpha-vellum.webp</span>
      </div>
      <a class="imgfmt-stage imgfmt-stage--alpha imgfmt-checker" href="/images/png-webp-avif/alpha-vellum.webp" target="_blank" rel="noopener noreferrer" aria-label="Open original alpha-vellum.webp">
        <img src="/images/png-webp-avif/alpha-vellum.webp" alt="Transparent character illustration Vellum encoded as WebP" width="240" height="360" loading="lazy" />
      </a>
      <div class="imgfmt-metrics">
        <div><span class="imgfmt-size">19.9 KB</span> <span class="imgfmt-bytes">(20,360 B)</span></div>
        <span class="imgfmt-delta imgfmt-delta--save">-82.1%</span>
      </div>
      <div class="imgfmt-card-foot">
        <span class="imgfmt-codec-note">q: 80 · alphaQ: 90</span>
        <a class="imgfmt-open" href="/images/png-webp-avif/alpha-vellum.webp" target="_blank" rel="noopener noreferrer">Open original ↗</a>
      </div>
    </div>
    <div class="imgfmt-card">
      <div class="imgfmt-card-head">
        <span class="imgfmt-badge imgfmt-badge--avif">AVIF</span>
        <span class="imgfmt-file">alpha-vellum.avif</span>
      </div>
      <a class="imgfmt-stage imgfmt-stage--alpha imgfmt-checker" href="/images/png-webp-avif/alpha-vellum.avif" target="_blank" rel="noopener noreferrer" aria-label="Open original alpha-vellum.avif">
        <img src="/images/png-webp-avif/alpha-vellum.avif" alt="Transparent character illustration Vellum encoded as AVIF" width="240" height="360" loading="lazy" />
      </a>
      <div class="imgfmt-metrics">
        <div><span class="imgfmt-size">12.1 KB</span> <span class="imgfmt-bytes">(12,419 B)</span></div>
        <span class="imgfmt-delta imgfmt-delta--save">-89.1%</span>
      </div>
      <div class="imgfmt-card-foot">
        <span class="imgfmt-codec-note">q: 58 · effort: 6</span>
        <a class="imgfmt-open" href="/images/png-webp-avif/alpha-vellum.avif" target="_blank" rel="noopener noreferrer">Open original ↗</a>
      </div>
    </div>
  </div>
  <figcaption class="imgfmt-cap"><strong>Takeaway:</strong> All three silhouettes, hair strands, and lace folds look virtually indistinguishable to the eye, yet <strong>PNG weighs 111.3 KB</strong>, <strong>WebP drops to 19.9 KB (-82.1%)</strong>, and <strong>AVIF shrinks all the way to 12.1 KB (-89.1%)</strong>—nearly one-ninth the size of PNG. Character asset: <a href="https://github.com/AlexTrinityBlock/apsor-archive">Apsor Archive</a>.</figcaption>
</figure>

**Why is PNG so large here?** Painted drapery, metallic trim, and matte shading contain continuous tonal transitions. Because PNG's lossless DEFLATE engine must store every subtle color variation verbatim, it finds very few repeating runs to collapse. WebP and AVIF apply perceptual lossy compression to the color channels while preserving a crisp alpha mask—slashing file size by more than 80%.

## Benchmark 2: Real Photograph & Smooth Gradients (Where Codecs Separate)

Next up is the most common asset on the web: **a real camera photograph**. We used an authentic **NASA Public Domain photograph** captured from the International Space Station ([`iss074e0556690`](https://images.nasa.gov/details/iss074e0556690), photographed by astronaut Jessica Meir 258 miles above the Pacific Ocean). It pairs **wide atmospheric sky gradients** with **fine sunlit cloud texture**.

Resizing and center-cropping the exact same `360×240` RGB pixels into all three formats produces a staggering gap:

<figure class="imgfmt-bench">
  <div class="imgfmt-bench-head">
    <span class="card-tag">BENCHMARK 02 // REAL ORBITAL SUNSET PHOTOGRAPH (360×240 RGB)</span>
    <span class="imgfmt-bench-sub">NASA PUBLIC DOMAIN · ISS074E0556690</span>
  </div>
  <div class="imgfmt-grid">
    <div class="imgfmt-card">
      <div class="imgfmt-card-head">
        <span class="imgfmt-badge">PNG</span>
        <span class="imgfmt-file">photo-scene.png</span>
      </div>
      <a class="imgfmt-stage imgfmt-stage--photo" href="/images/png-webp-avif/photo-scene.png" target="_blank" rel="noopener noreferrer" aria-label="Open original photo-scene.png">
        <img src="/images/png-webp-avif/photo-scene.png" alt="NASA ISS orbital sunset photograph encoded as PNG" width="360" height="240" loading="lazy" />
      </a>
      <div class="imgfmt-metrics">
        <div><span class="imgfmt-size">120.7 KB</span> <span class="imgfmt-bytes">(123,547 B)</span></div>
        <span class="imgfmt-delta">Baseline 100%</span>
      </div>
      <div class="imgfmt-card-foot">
        <span class="imgfmt-codec-note">compressionLevel: 9</span>
        <a class="imgfmt-open" href="/images/png-webp-avif/photo-scene.png" target="_blank" rel="noopener noreferrer">Open original ↗</a>
      </div>
    </div>
    <div class="imgfmt-card">
      <div class="imgfmt-card-head">
        <span class="imgfmt-badge imgfmt-badge--webp">WebP</span>
        <span class="imgfmt-file">photo-scene.webp</span>
      </div>
      <a class="imgfmt-stage imgfmt-stage--photo" href="/images/png-webp-avif/photo-scene.webp" target="_blank" rel="noopener noreferrer" aria-label="Open original photo-scene.webp">
        <img src="/images/png-webp-avif/photo-scene.webp" alt="NASA ISS orbital sunset photograph encoded as WebP" width="360" height="240" loading="lazy" />
      </a>
      <div class="imgfmt-metrics">
        <div><span class="imgfmt-size">3.7 KB</span> <span class="imgfmt-bytes">(3,744 B)</span></div>
        <span class="imgfmt-delta imgfmt-delta--save">-97.0%</span>
      </div>
      <div class="imgfmt-card-foot">
        <span class="imgfmt-codec-note">q: 80 · effort: 6</span>
        <a class="imgfmt-open" href="/images/png-webp-avif/photo-scene.webp" target="_blank" rel="noopener noreferrer">Open original ↗</a>
      </div>
    </div>
    <div class="imgfmt-card">
      <div class="imgfmt-card-head">
        <span class="imgfmt-badge imgfmt-badge--avif">AVIF</span>
        <span class="imgfmt-file">photo-scene.avif</span>
      </div>
      <a class="imgfmt-stage imgfmt-stage--photo" href="/images/png-webp-avif/photo-scene.avif" target="_blank" rel="noopener noreferrer" aria-label="Open original photo-scene.avif">
        <img src="/images/png-webp-avif/photo-scene.avif" alt="NASA ISS orbital sunset photograph encoded as AVIF" width="360" height="240" loading="lazy" />
      </a>
      <div class="imgfmt-metrics">
        <div><span class="imgfmt-size">2.3 KB</span> <span class="imgfmt-bytes">(2,385 B)</span></div>
        <span class="imgfmt-delta imgfmt-delta--save">-98.1%</span>
      </div>
      <div class="imgfmt-card-foot">
        <span class="imgfmt-codec-note">q: 55 · effort: 6</span>
        <a class="imgfmt-open" href="/images/png-webp-avif/photo-scene.avif" target="_blank" rel="noopener noreferrer">Open original ↗</a>
      </div>
    </div>
  </div>
  <figcaption class="imgfmt-cap"><strong>Takeaway:</strong> Even at a compact 360×240 resolution, <strong>PNG balloons to 120.7 KB</strong>; <strong>WebP plunges to 3.7 KB (-97.0%)</strong>; and <strong>AVIF delivers the exact same scene in just 2.3 KB (-98.1%)</strong>—more than 50× smaller than PNG! Photo credit: <a href="https://images.nasa.gov/details/iss074e0556690">NASA / Jessica Meir (ISS074E0556690, Public Domain)</a>.</figcaption>
</figure>

**Why does PNG explode on real photographs?** Camera sensors introduce tiny, imperceptible per-pixel grain and micro-variations across every frame. Lossless PNG faithfully preserves every speck of sensor noise. Modern lossy codecs—WebP (VP8) and AVIF (AV1)—exploit human vision (far more sensitive to luminance than fine chroma noise) to discard invisible entropy. On smooth atmospheric gradients like deep space fading into glowing blue and amber light, AVIF's modern block prediction and 10-bit / 12-bit color pipeline also help hold back ugly color banding even at tiny bitrates.

## Benchmark 3: Crisp UI Card & Sharp Text (The Counter-Intuitive Insight)

After seeing 89%–98% savings above, it's tempting to batch-convert every image on your site to lossy AVIF and call it a day.

Hold on! Look at a third scenario every developer publishes regularly: **a miniature UI status card with flat solid fills, 1px hairline borders, and small monospace text** (`360×220`). For this test, we explicitly switched WebP into **`lossless: true` (Lossless WebP)** and lined it up against 24-bit lossless PNG and lossy AVIF:

<figure class="imgfmt-bench">
  <div class="imgfmt-bench-head">
    <span class="card-tag">BENCHMARK 03 // CRISP UI STATUS CARD &amp; TEXT (360×220 FLAT GRAPHICS)</span>
    <span class="imgfmt-bench-sub">SOLID BLOCKS · 1PX BORDERS · LOSSLESS WEBP VS. PNG</span>
  </div>
  <div class="imgfmt-grid">
    <div class="imgfmt-card">
      <div class="imgfmt-card-head">
        <span class="imgfmt-badge">PNG</span>
        <span class="imgfmt-file">ui-card.png</span>
      </div>
      <a class="imgfmt-stage imgfmt-stage--ui" href="/images/png-webp-avif/ui-card.png" target="_blank" rel="noopener noreferrer" aria-label="Open original ui-card.png">
        <img src="/images/png-webp-avif/ui-card.png" alt="Crisp UI status card encoded as lossless PNG" width="360" height="220" loading="lazy" />
      </a>
      <div class="imgfmt-metrics">
        <div><span class="imgfmt-size">11.9 KB</span> <span class="imgfmt-bytes">(12,170 B)</span></div>
        <span class="imgfmt-delta">Baseline 100%</span>
      </div>
      <div class="imgfmt-card-foot">
        <span class="imgfmt-codec-note">24-bit lossless lv9</span>
        <a class="imgfmt-open" href="/images/png-webp-avif/ui-card.png" target="_blank" rel="noopener noreferrer">Open original ↗</a>
      </div>
    </div>
    <div class="imgfmt-card">
      <div class="imgfmt-card-head">
        <span class="imgfmt-badge imgfmt-badge--webp">WebP</span>
        <span class="imgfmt-file">ui-card.webp</span>
      </div>
      <a class="imgfmt-stage imgfmt-stage--ui" href="/images/png-webp-avif/ui-card.webp" target="_blank" rel="noopener noreferrer" aria-label="Open original ui-card.webp">
        <img src="/images/png-webp-avif/ui-card.webp" alt="Crisp UI status card encoded as Lossless WebP" width="360" height="220" loading="lazy" />
      </a>
      <div class="imgfmt-metrics">
        <div><span class="imgfmt-size">7.0 KB</span> <span class="imgfmt-bytes">(7,196 B)</span></div>
        <span class="imgfmt-delta imgfmt-delta--save">Lossless -40.9%</span>
      </div>
      <div class="imgfmt-card-foot">
        <span class="imgfmt-codec-note">lossless: true</span>
        <a class="imgfmt-open" href="/images/png-webp-avif/ui-card.webp" target="_blank" rel="noopener noreferrer">Open original ↗</a>
      </div>
    </div>
    <div class="imgfmt-card">
      <div class="imgfmt-card-head">
        <span class="imgfmt-badge imgfmt-badge--avif">AVIF</span>
        <span class="imgfmt-file">ui-card.avif</span>
      </div>
      <a class="imgfmt-stage imgfmt-stage--ui" href="/images/png-webp-avif/ui-card.avif" target="_blank" rel="noopener noreferrer" aria-label="Open original ui-card.avif">
        <img src="/images/png-webp-avif/ui-card.avif" alt="Crisp UI status card encoded as lossy AVIF" width="360" height="220" loading="lazy" />
      </a>
      <div class="imgfmt-metrics">
        <div><span class="imgfmt-size">3.9 KB</span> <span class="imgfmt-bytes">(3,981 B)</span></div>
        <span class="imgfmt-delta imgfmt-delta--save">-67.3%</span>
      </div>
      <div class="imgfmt-card-foot">
        <span class="imgfmt-codec-note">q: 65 · effort: 6</span>
        <a class="imgfmt-open" href="/images/png-webp-avif/ui-card.avif" target="_blank" rel="noopener noreferrer">Open original ↗</a>
      </div>
    </div>
  </div>
  <figcaption class="imgfmt-cap"><strong>Takeaway:</strong> On flat colors and razor-sharp text, 24-bit <strong>PNG is already compact at 11.9 KB</strong> (an indexed 256-color <code>palette: true</code> PNG hits 6.9 KB by quantizing anti-aliased shades). Meanwhile, <strong>Lossless WebP (<code>lossless: true</code>) delivers 100% pixel-identical output in just 7.0 KB (-40.9%)</strong>—zero blur, zero ringing! Lossy AVIF shrinks further to 3.9 KB, though zooming closely into the gold <code>LIVE 200</code> pill or tiny glyphs reveals faint chroma softening typical of 4:2:0 lossy encoding.</figcaption>
</figure>

This is one of the highest-leverage tricks in frontend image optimization:
1. **UI screenshots, code snippets, and technical callouts** suffer noticeably when lossy chroma subsampling adds halos around 1px lines or small text.
2. **Lossless WebP (`lossless: true`) is a secret weapon here**: VP8L uses spatial prediction, a local color cache, and stronger entropy coding to beat standard 24-bit PNG by 30%–45% while preserving every single pixel untouched.

## Side-by-Side Spec Comparison: When to Pick Which

| Feature | PNG | WebP | AVIF |
| :--- | :--- | :--- | :--- |
| **Year / Spec** | 1996 (W3C / ISO) | 2010 (Google) | 2019 (AOMedia) |
| **Compression Engine** | DEFLATE (lossless only) | VP8 (lossy) + VP8L (lossless) | AV1 video keyframe (Intra) |
| **Lossy / Lossless** | Lossless only | Both (standout lossless mode) | Both (standout lossy efficiency) |
| **Alpha Transparency** | Yes | Yes (even with lossy color) | Yes |
| **Animation** | Via APNG extension | Native | Native (AVIS sequence) |
| **Color Depth / HDR** | 8 / 16-bit RGB(A) | 8-bit primary | 8 / 10 / 12-bit, wide gamut, HDR |
| **Encoding Speed** | Fast | Fast | Slower (higher CPU at high `effort`) |
| **Browser Support** | 100% (universal) | ~96%+ (all modern browsers) | ~93%+ (Chrome, Safari, Firefox, Edge) |
| **Sweet Spot** | Master files, pixel-exact archival, legacy fallback | Everyday default, lossless UI screenshots, AVIF fallback | Photos, hero covers, product shots, transparent sprites |

No need to memorize the whole matrix—just walk down this **3-second decision flowchart**:

<figure class="imgfmt-svg-fig">
  <div class="imgfmt-bench-head">
    <span class="card-tag">FIG 02 // 3-SECOND IMAGE FORMAT DECISION TREE</span>
    <span class="imgfmt-bench-sub">THREE YES/NO QUESTIONS · INSTANT FORMAT PICK</span>
  </div>
  <div class="imgfmt-svg-body">
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 350" role="img" aria-label="Three-second decision flowchart for choosing between SVG, Lossless WebP or PNG, and AVIF with WebP fallback">
      <defs>
        <marker id="imgfmt-arr-en" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#1C1C1A"/>
        </marker>
      </defs>
      <rect width="760" height="350" fill="#F0EFEB"/>
      <rect x="18" y="28" width="218" height="68" fill="#FFFFFF" stroke="#1C1C1A" stroke-width="1.2"/>
      <text x="127" y="56" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="12.5" font-weight="700" fill="#1C1C1A">1. Logo, icon, or line graphic?</text>
      <text x="127" y="75" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="10.5" fill="#65645E">Geometric shapes &amp; crisp scaling</text>
      <line x1="236" y1="62" x2="314" y2="62" stroke="#1C1C1A" stroke-width="1.2" marker-end="url(#imgfmt-arr-en)"/>
      <text x="273" y="54" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="10.5" font-weight="700" fill="#1C1C1A">YES</text>
      <rect x="322" y="28" width="420" height="68" fill="#E8E7E1" stroke="#65645E" stroke-width="1"/>
      <rect x="322" y="28" width="5" height="68" fill="#8F8E88"/>
      <text x="342" y="55" font-family="DejaVu Sans, sans-serif" font-size="13.5" font-weight="700" fill="#1C1C1A">Use SVG (stay vector)</text>
      <text x="342" y="76" font-family="DejaVu Sans, sans-serif" font-size="11" fill="#4A4944">Infinitely sharp at any DPI; often just a few hundred bytes</text>
      <line x1="127" y1="96" x2="127" y2="132" stroke="#1C1C1A" stroke-width="1.2" marker-end="url(#imgfmt-arr-en)"/>
      <text x="142" y="119" font-family="DejaVu Sans Mono, monospace" font-size="10.5" font-weight="700" fill="#65645E">NO</text>
      <rect x="18" y="140" width="218" height="68" fill="#FFFFFF" stroke="#1C1C1A" stroke-width="1.2"/>
      <text x="127" y="168" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="12.5" font-weight="700" fill="#1C1C1A">2. Need 100% lossless pixels?</text>
      <text x="127" y="187" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="10.5" fill="#65645E">Sharp UI screenshots or archival</text>
      <line x1="236" y1="174" x2="314" y2="174" stroke="#1C1C1A" stroke-width="1.2" marker-end="url(#imgfmt-arr-en)"/>
      <text x="273" y="166" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="10.5" font-weight="700" fill="#1C1C1A">YES</text>
      <rect x="322" y="140" width="420" height="68" fill="#E8E7E1" stroke="#4A4944" stroke-width="1"/>
      <rect x="322" y="140" width="5" height="68" fill="#4A4944"/>
      <text x="342" y="167" font-family="DejaVu Sans, sans-serif" font-size="13.5" font-weight="700" fill="#1C1C1A">Lossless WebP (PNG for fallback / master)</text>
      <text x="342" y="188" font-family="DejaVu Sans, sans-serif" font-size="11" fill="#4A4944">Pixel-identical to PNG with zero blur, usually 30%–45% smaller</text>
      <line x1="127" y1="208" x2="127" y2="244" stroke="#1C1C1A" stroke-width="1.2" marker-end="url(#imgfmt-arr-en)"/>
      <text x="142" y="231" font-family="DejaVu Sans Mono, monospace" font-size="10.5" font-weight="700" fill="#65645E">NO</text>
      <rect x="18" y="252" width="218" height="72" fill="#FFFFFF" stroke="#1C1C1A" stroke-width="1.2"/>
      <text x="127" y="282" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="12.5" font-weight="700" fill="#1C1C1A">3. Photo, cover, or sprite?</text>
      <text x="127" y="301" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="10.5" fill="#65645E">90%+ of real-world web imagery</text>
      <line x1="236" y1="288" x2="314" y2="288" stroke="#1C1C1A" stroke-width="1.2" marker-end="url(#imgfmt-arr-en)"/>
      <text x="273" y="280" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="10.5" font-weight="700" fill="#1C1C1A">YES</text>
      <rect x="322" y="252" width="420" height="72" fill="#1C1C1A"/>
      <rect x="322" y="252" width="6" height="72" fill="#B08A36"/>
      <text x="342" y="281" font-family="DejaVu Sans, sans-serif" font-size="13.5" font-weight="700" fill="#F0EFEB">AVIF primary + WebP fallback (&lt;picture&gt;)</text>
      <text x="342" y="303" font-family="DejaVu Sans, sans-serif" font-size="11" fill="#DCDAD2">Smallest files (-80% to -98%); pick WebP if shipping one file only</text>
    </svg>
  </div>
  <figcaption class="imgfmt-cap"><strong>FIG 02:</strong> A 3-second rule of thumb for production sites. If your workflow ships a single static file per image (such as a lightweight blog), <strong>WebP</strong> captures most of the performance win with universal compatibility; if you run a build pipeline or image CDN, serve <strong>AVIF first with WebP fallback</strong>.</figcaption>
</figure>

## Copy-Paste Production Recipes: `<picture>` & Bun + `sharp`

### 1. Progressive HTML `<picture>` Fallback (Zero JavaScript)

You don't need client-side feature detection to serve AVIF safely. Wrap your image in the native [`<picture>`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/picture) element—browsers read `<source>` tags top to bottom and download **only the first format they understand**:

```html
<picture>
  <!-- Modern browsers pick this first: 2.3 KB -->
  <source srcset="/images/png-webp-avif/photo-scene.avif" type="image/avif" />
  <!-- Fast, near-universal fallback: 3.7 KB -->
  <source srcset="/images/png-webp-avif/photo-scene.webp" type="image/webp" />
  <!-- Final baseline + alt text, intrinsic dimensions, and lazy loading -->
  <img
    src="/images/png-webp-avif/photo-scene.png"
    alt="Orbital sunset over Earth's atmosphere photographed from the ISS"
    width="360"
    height="240"
    loading="lazy"
    decoding="async"
  />
</picture>
```

> **Always include `width` and `height`**: browsers reserve the exact aspect ratio before bytes arrive, preventing Cumulative Layout Shift (CLS).

### 2. Batch-Encode All Three Formats with Bun + `sharp`

This is the exact **Bun + [sharp](https://sharp.pixelplumbing.com/)** pattern we ran locally to generate the benchmark files in this post:

```ts
import sharp from "sharp";
import { statSync } from "node:fs";

const input = "raw-photo.jpg";
const raw = await sharp(input)
  .resize(360, 240, { fit: "cover", kernel: "lanczos3" })
  .removeAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });

const fromRaw = () =>
  sharp(raw.data, {
    raw: {
      width: raw.info.width,
      height: raw.info.height,
      channels: raw.info.channels,
    },
  });

await fromRaw().png({ compressionLevel: 9 }).toFile("photo-scene.png");
await fromRaw().webp({ quality: 80, effort: 6 }).toFile("photo-scene.webp");
await fromRaw().avif({ quality: 55, effort: 6 }).toFile("photo-scene.avif");

// For crisp UI screenshots, switch WebP to pixel-exact lossless mode:
// await fromRaw().webp({ lossless: true, effort: 6 }).toFile("ui-card.webp");

for (const file of ["photo-scene.png", "photo-scene.webp", "photo-scene.avif"]) {
  const bytes = statSync(file).size;
  console.log(`${file}: ${(bytes / 1024).toFixed(1)} KB (${bytes} B)`);
}
```

### 5-Point Pre-Ship Checklist

1. **Don't rasterize icons or logos that belong in SVG**: crisp vectors scale infinitely and usually weigh less than any bitmap codec.
2. **Account for AVIF encode time**: AVIF's high `effort` presets (`6–9`) take noticeably more CPU than WebP—run them at **build time** or behind a caching image CDN, never synchronously on every request.
3. **Reach for Lossless WebP on sharp UI & code screenshots**: identical pixels to PNG, routinely 30%–45% lighter.
4. **Always encode from your highest-quality master**: re-encoding a heavily compressed JPEG into PNG inflates the file 10× without restoring lost detail.
5. **Pair dimensions with smart loading priorities**: set `width` and `height` everywhere, add `loading="lazy"` below the fold, and keep your hero LCP image eager with `fetchpriority="high"`.

## References

- [W3C — Portable Network Graphics (PNG) Specification (Third Edition)](https://www.w3.org/TR/png-3/)
- [Google for Developers — An image format for the Web (WebP)](https://developers.google.com/speed/webp)
- [AOMedia — AV1 Image File Format (AVIF) Specification](https://aomediacodec.github.io/av1-avif/)
- [MDN Web Docs — Image file type and format guide](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Image_types)
- [MDN Web Docs — `<picture>`: The Picture element](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/picture)
- [web.dev — Choose the right image format](https://web.dev/articles/choose-the-right-image-format)
- [web.dev — Serving AVIF images](https://web.dev/articles/compress-images-avif)
- [Can I use — AVIF image format](https://caniuse.com/avif)
- [sharp — High performance Node.js / Bun image processing](https://sharp.pixelplumbing.com/)
- [NASA Image and Video Library — `iss074e0556690` (Public Domain, Credit: NASA / Jessica Meir)](https://images.nasa.gov/details/iss074e0556690)
- [Apsor Archive — Vellum Character Sprite Repository (GitHub)](https://github.com/AlexTrinityBlock/apsor-archive)

<p class="mfig-source-note"><strong>Primary Sources &amp; Benchmark Credits:</strong> Specifications and guides at <a href="https://www.w3.org/TR/png-3/">W3C PNG</a>, <a href="https://developers.google.com/speed/webp">Google WebP</a>, <a href="https://aomediacodec.github.io/av1-avif/">AOMedia AVIF</a>, <a href="https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Image_types">MDN Image Types</a>, <a href="https://web.dev/articles/choose-the-right-image-format">web.dev Format Guide</a>, and <a href="https://caniuse.com/avif">Can I use AVIF</a>; image encoding powered by <a href="https://sharp.pixelplumbing.com/">sharp</a>; benchmark source media from <a href="https://github.com/AlexTrinityBlock/apsor-archive">Apsor Archive (Vellum)</a> and <a href="https://images.nasa.gov/details/iss074e0556690">NASA Public Domain (iss074e0556690)</a>.</p>
