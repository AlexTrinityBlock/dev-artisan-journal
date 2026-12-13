---
title: "PNG、WebP 與 AVIF 怎麼選？用真實小圖實測看懂三大網頁圖片格式"
description: "不用背複雜的編解碼術語：透過透明角色圖、NASA 真實太空日落照片與銳利 UI 介面卡片三組真實小圖並排實測，用精確的位元組數據看懂 PNG、WebP 與 AVIF 的差異與選型法則。"
pubDate: 2026-11-29T06:37:51+01:00
category: "Web"
tags: ["PNG", "WebP", "AVIF", "圖片最佳化", "前端效能", "Web"]
keywords: ["PNG vs WebP vs AVIF", "AVIF 圖片壓縮", "圖片最佳化", "Core Web Vitals", "前端效能", "前端工程師", "資深前端架構", "網頁效能調校", "Web 標準", "UI 效能"]
featured: false
author: "Alex.Hsiao"
readTime: "10 分鐘"
cardImage: "./cover.webp"
cardImageAlt: "PNG、WebP 與 AVIF 三種網頁圖片格式在透明角色、真實照片與銳利 UI 卡片上的真實壓縮體積對比圖"
---

# PNG、WebP 與 AVIF 怎麼選？用真實小圖實測看懂三大網頁圖片格式

做網頁或寫部落格時，最常遇到的問題之一就是：「這張圖到底該存成 **PNG**、**WebP**，還是 **AVIF**？」

如果用日常生活來比喻，這三種格式其實一點也不神秘：

- **PNG 就像「原封不動的防潮收藏箱」**：你放進去的每一個像素，拿出來都跟原本一模一樣，絕不失真；缺點是只要畫面細節或雜訊一多，箱子就會非常重。
- **WebP 就像「萬用的日常收納箱」**：有失真壓縮也有無失真模式，支援透明背景與動畫，編碼速度快、瀏覽器支援度幾乎滿分，是現代網站最穩的日常主力。
- **AVIF 就像「次世代真空壓縮袋」**：直接借用最新 AV1 影片編碼技術來壓單張圖片，同樣畫質下檔案常常最小，還支援 10-bit / 12-bit 高色深與平滑漸層，代價則是轉檔時比較吃 CPU。

<p class="mfig-source-note"><strong>規範與官方原始資料連結：</strong>本文所有規格與最佳實務皆對照官方標準文件——<a href="https://www.w3.org/TR/png-3/">W3C PNG 規範（Third Edition）</a>、<a href="https://developers.google.com/speed/webp">Google WebP 官方開發文件</a>、<a href="https://aomediacodec.github.io/av1-avif/">AOMedia AVIF 標準規格</a>與 <a href="https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Image_types">MDN 網頁圖片格式指南</a>。</p>

與其只看抽象的理論表格，我們不如直接把**完全相同的原始像素**，在本機用 Bun 與 `sharp` 分別存成 `.png`、`.webp` 與 `.avif`，再把這 **9 張真實小圖** 直接放上網頁讓你用眼睛對比、用實測位元組說話。

## 一分鐘先看總覽：三個格式的核心差別

<div class="imgfmt-overview">
  <div class="imgfmt-pill-card">
    <span class="imgfmt-pill-kicker">PNG · 1996 · W3C 標準</span>
    <h4>防潮收藏箱（純無失真）</h4>
    <p>採用 DEFLATE 演算法，保證 100% 像素還原、完全沒有壓縮雜訊。適合平面圖表、母檔保存與需要零失真的編輯流程，但拿來存照片或複雜插畫會非常膨脹。</p>
    <div class="imgfmt-pill-meta">編碼核心：DEFLATE · 僅無失真</div>
  </div>
  <div class="imgfmt-pill-card imgfmt-pill-card--webp">
    <span class="imgfmt-pill-kicker">WebP · 2010 · Google</span>
    <h4>萬用日常主力（雙模式）</h4>
    <p>同時內建 VP8（有損）與 VP8L（無失真）兩種引擎。照片比 PNG 小上九成、無失真模式又常常比 PNG 更省空間，加上編碼快、相容性極高，是最實用的保底首選。</p>
    <div class="imgfmt-pill-meta">編碼核心：VP8 / VP8L · 有損 + 無失真</div>
  </div>
  <div class="imgfmt-pill-card imgfmt-pill-card--avif">
    <span class="imgfmt-pill-kicker">AVIF · 2019 · AOMedia</span>
    <h4>真空壓縮袋（體積最小）</h4>
    <p>把 AV1 影片編碼的關鍵影格拿來存靜態圖片。對自然照片、天空漸層與半透明圖層的壓縮率驚人，並支援 10/12-bit 色彩與 HDR，讓網頁 LCP 載入飛快。</p>
    <div class="imgfmt-pill-meta">編碼核心：AV1 Intra · 10/12-bit 色深</div>
  </div>
</div>

先把我們接下來要親自驗貨的 **三組真實測試結果** 畫在同一條線性座標軸（單位：KB）上，讓你一眼感受體積差距有多誇張：

<figure class="imgfmt-svg-fig">
  <div class="imgfmt-bench-head">
    <span class="card-tag">FIG 01 // 同源像素真實體積實測（線性刻度：KB）</span>
    <span class="imgfmt-bench-sub">BUN + SHARP 本機實測 · 數值越短越輕量</span>
  </div>
  <div class="imgfmt-svg-body">
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 368" role="img" aria-label="三組測試圖片在 PNG、WebP 與 AVIF 下的真實 KB 體積對比長條圖">
      <rect width="760" height="368" fill="#F0EFEB"/>
      <rect x="210" y="14" width="12" height="12" fill="#B0AFA9"/>
      <text x="228" y="24" font-family="DejaVu Sans Mono, Noto Sans CJK TC, monospace" font-size="11" font-weight="700" fill="#1C1C1A">PNG</text>
      <rect x="284" y="14" width="12" height="12" fill="#4A4944"/>
      <text x="302" y="24" font-family="DejaVu Sans Mono, Noto Sans CJK TC, monospace" font-size="11" font-weight="700" fill="#1C1C1A">WebP</text>
      <rect x="366" y="14" width="12" height="12" fill="#B08A36"/>
      <text x="384" y="24" font-family="DejaVu Sans Mono, Noto Sans CJK TC, monospace" font-size="11" font-weight="700" fill="#1C1C1A">AVIF</text>
      <text x="742" y="24" text-anchor="end" font-family="DejaVu Sans Mono, Noto Sans CJK TC, monospace" font-size="10" fill="#65645E">共享刻度：0 – 130 KB</text>
      <line x1="210" y1="42" x2="210" y2="338" stroke="#65645E" stroke-width="1"/>
      <line x1="300" y1="42" x2="300" y2="338" stroke="#DEDDD6" stroke-width="0.8" stroke-dasharray="3 3"/>
      <line x1="390" y1="42" x2="390" y2="338" stroke="#DEDDD6" stroke-width="0.8" stroke-dasharray="3 3"/>
      <line x1="480" y1="42" x2="480" y2="338" stroke="#DEDDD6" stroke-width="0.8" stroke-dasharray="3 3"/>
      <line x1="570" y1="42" x2="570" y2="338" stroke="#DEDDD6" stroke-width="0.8" stroke-dasharray="3 3"/>
      <text x="196" y="72" text-anchor="end" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif" font-size="12.5" font-weight="700" fill="#1C1C1A">實測 1 · 透明角色圖</text>
      <text x="196" y="90" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="10" fill="#65645E">240×360 RGBA</text>
      <rect x="210" y="54" width="334" height="18" fill="#B0AFA9"/>
      <text x="552" y="67" font-family="DejaVu Sans Mono, monospace" font-size="11" font-weight="700" fill="#1C1C1A">111.3 KB</text>
      <rect x="210" y="78" width="60" height="18" fill="#4A4944"/>
      <text x="278" y="91" font-family="DejaVu Sans Mono, monospace" font-size="11" font-weight="700" fill="#1C1C1A">19.9 KB (-82.1%)</text>
      <rect x="210" y="102" width="36" height="18" fill="#B08A36"/>
      <text x="254" y="115" font-family="DejaVu Sans Mono, monospace" font-size="11" font-weight="700" fill="#1C1C1A">12.1 KB (-89.1%)</text>
      <line x1="18" y1="138" x2="742" y2="138" stroke="#DEDDD6" stroke-width="0.8"/>
      <text x="196" y="174" text-anchor="end" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif" font-size="12.5" font-weight="700" fill="#1C1C1A">實測 2 · 真實照片</text>
      <text x="196" y="192" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="10" fill="#65645E">360×240 RGB (NASA)</text>
      <rect x="210" y="156" width="362" height="18" fill="#B0AFA9"/>
      <text x="580" y="169" font-family="DejaVu Sans Mono, monospace" font-size="11" font-weight="700" fill="#1C1C1A">120.7 KB</text>
      <rect x="210" y="180" width="11" height="18" fill="#4A4944"/>
      <text x="229" y="193" font-family="DejaVu Sans Mono, monospace" font-size="11" font-weight="700" fill="#1C1C1A">3.7 KB (-97.0%)</text>
      <rect x="210" y="204" width="7" height="18" fill="#B08A36"/>
      <text x="225" y="217" font-family="DejaVu Sans Mono, monospace" font-size="11" font-weight="700" fill="#1C1C1A">2.3 KB (-98.1%)</text>
      <line x1="18" y1="240" x2="742" y2="240" stroke="#DEDDD6" stroke-width="0.8"/>
      <text x="196" y="276" text-anchor="end" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif" font-size="12.5" font-weight="700" fill="#1C1C1A">實測 3 · 銳利 UI 卡片</text>
      <text x="196" y="294" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="10" fill="#65645E">360×220 Flat Text</text>
      <rect x="210" y="258" width="36" height="18" fill="#B0AFA9"/>
      <text x="254" y="271" font-family="DejaVu Sans Mono, monospace" font-size="11" font-weight="700" fill="#1C1C1A">11.9 KB</text>
      <rect x="210" y="282" width="21" height="18" fill="#4A4944"/>
      <text x="239" y="295" font-family="DejaVu Sans Mono, monospace" font-size="11" font-weight="700" fill="#1C1C1A">7.0 KB (無失真 -40.9%)</text>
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
  <figcaption class="imgfmt-cap"><strong>FIG 01：</strong>三組真實小圖在相同原始像素緩衝區下，分別以 <code>sharp</code> 轉存 PNG、WebP 與 AVIF 後的精確檔案大小。可以看到在透明插畫與真實照片上，WebP 與 AVIF 動輒省下 82%–98% 流量；而在純色塊與文字為主的 UI 卡片上，PNG 本身已經很小，無失真 WebP 還能再縮小 40.9%。</figcaption>
</figure>

接下來，我們直接把這 9 張**真實編碼出的圖片檔案**一組一組攤開來看。你可以直接點擊每張卡片底部的「檢視原圖 ↗」，或打開瀏覽器開發者工具（Network 面板）確認它們貨真價實的副檔名與傳輸大小。

## 實測 1：透明去背角色圖（Alpha 通道＋細緻線稿）

很多人對透明背景有一個過時的印象：「只要需要去背透明，就只能存成 PNG！」

這個觀念在 15 年前沒錯（因為傳統 JPEG 不支援透明度），但 **WebP 和 AVIF 早就完整支援 8-bit Alpha 透明通道**（包括柔和的半透明邊緣與陰影）。我們把本站文章裡登場過的去背角色立繪 **Vellum**（來自開源專案 [Apsor Archive](https://github.com/AlexTrinityBlock/apsor-archive)）統一縮放到 `240×360` 的共同 RGBA 原始像素，再分別輸出三種格式，刻意墊上灰白棋盤格背景讓你檢查去背邊緣：

<figure class="imgfmt-bench">
  <div class="imgfmt-bench-head">
    <span class="card-tag">BENCHMARK 01 // 透明去背角色立繪（240×360 RGBA）</span>
    <span class="imgfmt-bench-sub">同源像素 · 棋盤格背景驗證 ALPHA 透明度</span>
  </div>
  <div class="imgfmt-grid">
    <div class="imgfmt-card">
      <div class="imgfmt-card-head">
        <span class="imgfmt-badge">PNG</span>
        <span class="imgfmt-file">alpha-vellum.png</span>
      </div>
      <a class="imgfmt-stage imgfmt-stage--alpha imgfmt-checker" href="/images/png-webp-avif/alpha-vellum.png" target="_blank" rel="noopener noreferrer" aria-label="開啟 alpha-vellum.png 原圖">
        <img src="/images/png-webp-avif/alpha-vellum.png" alt="Vellum 透明去背角色立繪 PNG 格式實測樣本" width="240" height="360" loading="lazy" />
      </a>
      <div class="imgfmt-metrics">
        <div><span class="imgfmt-size">111.3 KB</span> <span class="imgfmt-bytes">(114,010 B)</span></div>
        <span class="imgfmt-delta">基準 100%</span>
      </div>
      <div class="imgfmt-card-foot">
        <span class="imgfmt-codec-note">compressionLevel: 9</span>
        <a class="imgfmt-open" href="/images/png-webp-avif/alpha-vellum.png" target="_blank" rel="noopener noreferrer">檢視原圖 ↗</a>
      </div>
    </div>
    <div class="imgfmt-card">
      <div class="imgfmt-card-head">
        <span class="imgfmt-badge imgfmt-badge--webp">WebP</span>
        <span class="imgfmt-file">alpha-vellum.webp</span>
      </div>
      <a class="imgfmt-stage imgfmt-stage--alpha imgfmt-checker" href="/images/png-webp-avif/alpha-vellum.webp" target="_blank" rel="noopener noreferrer" aria-label="開啟 alpha-vellum.webp 原圖">
        <img src="/images/png-webp-avif/alpha-vellum.webp" alt="Vellum 透明去背角色立繪 WebP 格式實測樣本" width="240" height="360" loading="lazy" />
      </a>
      <div class="imgfmt-metrics">
        <div><span class="imgfmt-size">19.9 KB</span> <span class="imgfmt-bytes">(20,360 B)</span></div>
        <span class="imgfmt-delta imgfmt-delta--save">省 82.1%</span>
      </div>
      <div class="imgfmt-card-foot">
        <span class="imgfmt-codec-note">q: 80 · alphaQ: 90</span>
        <a class="imgfmt-open" href="/images/png-webp-avif/alpha-vellum.webp" target="_blank" rel="noopener noreferrer">檢視原圖 ↗</a>
      </div>
    </div>
    <div class="imgfmt-card">
      <div class="imgfmt-card-head">
        <span class="imgfmt-badge imgfmt-badge--avif">AVIF</span>
        <span class="imgfmt-file">alpha-vellum.avif</span>
      </div>
      <a class="imgfmt-stage imgfmt-stage--alpha imgfmt-checker" href="/images/png-webp-avif/alpha-vellum.avif" target="_blank" rel="noopener noreferrer" aria-label="開啟 alpha-vellum.avif 原圖">
        <img src="/images/png-webp-avif/alpha-vellum.avif" alt="Vellum 透明去背角色立繪 AVIF 格式實測樣本" width="240" height="360" loading="lazy" />
      </a>
      <div class="imgfmt-metrics">
        <div><span class="imgfmt-size">12.1 KB</span> <span class="imgfmt-bytes">(12,419 B)</span></div>
        <span class="imgfmt-delta imgfmt-delta--save">省 89.1%</span>
      </div>
      <div class="imgfmt-card-foot">
        <span class="imgfmt-codec-note">q: 58 · effort: 6</span>
        <a class="imgfmt-open" href="/images/png-webp-avif/alpha-vellum.avif" target="_blank" rel="noopener noreferrer">檢視原圖 ↗</a>
      </div>
    </div>
  </div>
  <figcaption class="imgfmt-cap"><strong>實測觀察：</strong>三張圖的去背輪廓、髮絲與蕾絲褶皺幾乎肉眼無差，但 <strong>PNG 高達 111.3 KB</strong>，<strong>WebP 只要 19.9 KB（少 82.1%）</strong>，<strong>AVIF 更壓到 12.1 KB（少 89.1%）</strong>——幾乎只有 PNG 的九分之一。角色素材來源：<a href="https://github.com/AlexTrinityBlock/apsor-archive">Apsor Archive</a>。</figcaption>
</figure>

**為什麼 PNG 在這張圖特別大？** 因為角色裙擺、金屬花紋與霧面光影裡充滿連續的色階變化，對只做「無失真字典壓縮（DEFLATE）」的 PNG 來說，幾乎找不到大片重複像素可以折疊；而 WebP 與 AVIF 會把色彩平面交給有損感知壓縮，再單獨高精準保留 Alpha 透明遮罩，因此檔案直接瘦身超過 8 成。

## 實測 2：真實照片與柔和漸層（最能拉開差距的戰場）

接下來測試網頁最常見的素材：**真實相機拍出來的照片**。我們選用一張來自國際太空站（ISS）拍攝的 **NASA 公領域真實照片**（[`iss074e0556690`](https://images.nasa.gov/details/iss074e0556690)，由太空人 Jessica Meir 拍攝於太平洋上空 258 英里處的軌道日落），畫面同時具備**大面積深藍到金橘的天空漸層**與**細碎雲層質感**。

我們將這張真實照片統一裁切縮放成 `360×240` 的共同 RGB 像素，看看三種格式的表現：

<figure class="imgfmt-bench">
  <div class="imgfmt-bench-head">
    <span class="card-tag">BENCHMARK 02 // 真實軌道日落照片（360×240 RGB）</span>
    <span class="imgfmt-bench-sub">NASA PUBLIC DOMAIN · ISS074E0556690</span>
  </div>
  <div class="imgfmt-grid">
    <div class="imgfmt-card">
      <div class="imgfmt-card-head">
        <span class="imgfmt-badge">PNG</span>
        <span class="imgfmt-file">photo-scene.png</span>
      </div>
      <a class="imgfmt-stage imgfmt-stage--photo" href="/images/png-webp-avif/photo-scene.png" target="_blank" rel="noopener noreferrer" aria-label="開啟 photo-scene.png 原圖">
        <img src="/images/png-webp-avif/photo-scene.png" alt="NASA 國際太空站軌道日落照片 PNG 格式實測樣本" width="360" height="240" loading="lazy" />
      </a>
      <div class="imgfmt-metrics">
        <div><span class="imgfmt-size">120.7 KB</span> <span class="imgfmt-bytes">(123,547 B)</span></div>
        <span class="imgfmt-delta">基準 100%</span>
      </div>
      <div class="imgfmt-card-foot">
        <span class="imgfmt-codec-note">compressionLevel: 9</span>
        <a class="imgfmt-open" href="/images/png-webp-avif/photo-scene.png" target="_blank" rel="noopener noreferrer">檢視原圖 ↗</a>
      </div>
    </div>
    <div class="imgfmt-card">
      <div class="imgfmt-card-head">
        <span class="imgfmt-badge imgfmt-badge--webp">WebP</span>
        <span class="imgfmt-file">photo-scene.webp</span>
      </div>
      <a class="imgfmt-stage imgfmt-stage--photo" href="/images/png-webp-avif/photo-scene.webp" target="_blank" rel="noopener noreferrer" aria-label="開啟 photo-scene.webp 原圖">
        <img src="/images/png-webp-avif/photo-scene.webp" alt="NASA 國際太空站軌道日落照片 WebP 格式實測樣本" width="360" height="240" loading="lazy" />
      </a>
      <div class="imgfmt-metrics">
        <div><span class="imgfmt-size">3.7 KB</span> <span class="imgfmt-bytes">(3,744 B)</span></div>
        <span class="imgfmt-delta imgfmt-delta--save">省 97.0%</span>
      </div>
      <div class="imgfmt-card-foot">
        <span class="imgfmt-codec-note">q: 80 · effort: 6</span>
        <a class="imgfmt-open" href="/images/png-webp-avif/photo-scene.webp" target="_blank" rel="noopener noreferrer">檢視原圖 ↗</a>
      </div>
    </div>
    <div class="imgfmt-card">
      <div class="imgfmt-card-head">
        <span class="imgfmt-badge imgfmt-badge--avif">AVIF</span>
        <span class="imgfmt-file">photo-scene.avif</span>
      </div>
      <a class="imgfmt-stage imgfmt-stage--photo" href="/images/png-webp-avif/photo-scene.avif" target="_blank" rel="noopener noreferrer" aria-label="開啟 photo-scene.avif 原圖">
        <img src="/images/png-webp-avif/photo-scene.avif" alt="NASA 國際太空站軌道日落照片 AVIF 格式實測樣本" width="360" height="240" loading="lazy" />
      </a>
      <div class="imgfmt-metrics">
        <div><span class="imgfmt-size">2.3 KB</span> <span class="imgfmt-bytes">(2,385 B)</span></div>
        <span class="imgfmt-delta imgfmt-delta--save">省 98.1%</span>
      </div>
      <div class="imgfmt-card-foot">
        <span class="imgfmt-codec-note">q: 55 · effort: 6</span>
        <a class="imgfmt-open" href="/images/png-webp-avif/photo-scene.avif" target="_blank" rel="noopener noreferrer">檢視原圖 ↗</a>
      </div>
    </div>
  </div>
  <figcaption class="imgfmt-cap"><strong>實測觀察：</strong>只是一張 360×240 的小照片，<strong>PNG 就吃掉 120.7 KB</strong>；換成 <strong>WebP 瞬間掉到 3.7 KB（省 97.0%）</strong>；<strong>AVIF 更只要 2.3 KB（省 98.1%）</strong>——體積差了超過 50 倍！攝影來源：<a href="https://images.nasa.gov/details/iss074e0556690">NASA / Jessica Meir（ISS074E0556690，Public Domain）</a>。</figcaption>
</figure>

**為什麼照片千萬別用 PNG？** 因為相機感光元件拍出的每個相鄰像素，都帶有肉眼幾乎察覺不到的微弱雜訊（Noise）與細微色差。PNG 為了「100% 連雜訊都原封不動記下來」，得花掉極大量位元組；反之，WebP（VP8）與 AVIF（AV1）知道人類眼睛對亮度變化比色度細節敏感，能大膽丟掉看不見的高頻雜訊。特別是像這種**深黑太空到湛藍大氣層的平滑漸層**，AVIF 原生支援更先進的區塊預測與 10-bit / 12-bit 色深管線，能在極低檔案大小下依然避免色帶斷層（Color Banding）。

## 實測 3：銳利 UI 介面與文字截圖（反直覺的關鍵發現！）

看到前兩組動輒省 90% 的數字，很多人會想：「那以後所有圖無腦全轉成有損 AVIF 不就好了？」

先等等！來看第三組非常容易被忽略的場景：**純色塊、1px 細框線、加上小字號等寬文字的 UI 狀態卡片截圖**（`360×220`）。這一次，我們刻意讓 WebP 啟用 **`lossless: true`（無失真 WebP 模式）**，和 24-bit 無失真 PNG 以及有損 AVIF 放在一起正面對決：

<figure class="imgfmt-bench">
  <div class="imgfmt-bench-head">
    <span class="card-tag">BENCHMARK 03 // 銳利 UI 卡片與文字（360×220 FLAT GRAPHICS）</span>
    <span class="imgfmt-bench-sub">純色塊 · 1PX 細線 · 無失真 WEBP 正面對決 PNG</span>
  </div>
  <div class="imgfmt-grid">
    <div class="imgfmt-card">
      <div class="imgfmt-card-head">
        <span class="imgfmt-badge">PNG</span>
        <span class="imgfmt-file">ui-card.png</span>
      </div>
      <a class="imgfmt-stage imgfmt-stage--ui" href="/images/png-webp-avif/ui-card.png" target="_blank" rel="noopener noreferrer" aria-label="開啟 ui-card.png 原圖">
        <img src="/images/png-webp-avif/ui-card.png" alt="銳利 UI 狀態卡片 PNG 無失真格式實測樣本" width="360" height="220" loading="lazy" />
      </a>
      <div class="imgfmt-metrics">
        <div><span class="imgfmt-size">11.9 KB</span> <span class="imgfmt-bytes">(12,170 B)</span></div>
        <span class="imgfmt-delta">基準 100%</span>
      </div>
      <div class="imgfmt-card-foot">
        <span class="imgfmt-codec-note">24-bit 無失真 lv9</span>
        <a class="imgfmt-open" href="/images/png-webp-avif/ui-card.png" target="_blank" rel="noopener noreferrer">檢視原圖 ↗</a>
      </div>
    </div>
    <div class="imgfmt-card">
      <div class="imgfmt-card-head">
        <span class="imgfmt-badge imgfmt-badge--webp">WebP</span>
        <span class="imgfmt-file">ui-card.webp</span>
      </div>
      <a class="imgfmt-stage imgfmt-stage--ui" href="/images/png-webp-avif/ui-card.webp" target="_blank" rel="noopener noreferrer" aria-label="開啟 ui-card.webp 原圖">
        <img src="/images/png-webp-avif/ui-card.webp" alt="銳利 UI 狀態卡片 Lossless WebP 無失真格式實測樣本" width="360" height="220" loading="lazy" />
      </a>
      <div class="imgfmt-metrics">
        <div><span class="imgfmt-size">7.0 KB</span> <span class="imgfmt-bytes">(7,196 B)</span></div>
        <span class="imgfmt-delta imgfmt-delta--save">無失真省 40.9%</span>
      </div>
      <div class="imgfmt-card-foot">
        <span class="imgfmt-codec-note">lossless: true</span>
        <a class="imgfmt-open" href="/images/png-webp-avif/ui-card.webp" target="_blank" rel="noopener noreferrer">檢視原圖 ↗</a>
      </div>
    </div>
    <div class="imgfmt-card">
      <div class="imgfmt-card-head">
        <span class="imgfmt-badge imgfmt-badge--avif">AVIF</span>
        <span class="imgfmt-file">ui-card.avif</span>
      </div>
      <a class="imgfmt-stage imgfmt-stage--ui" href="/images/png-webp-avif/ui-card.avif" target="_blank" rel="noopener noreferrer" aria-label="開啟 ui-card.avif 原圖">
        <img src="/images/png-webp-avif/ui-card.avif" alt="銳利 UI 狀態卡片 AVIF 有損格式實測樣本" width="360" height="220" loading="lazy" />
      </a>
      <div class="imgfmt-metrics">
        <div><span class="imgfmt-size">3.9 KB</span> <span class="imgfmt-bytes">(3,981 B)</span></div>
        <span class="imgfmt-delta imgfmt-delta--save">省 67.3%</span>
      </div>
      <div class="imgfmt-card-foot">
        <span class="imgfmt-codec-note">q: 65 · effort: 6</span>
        <a class="imgfmt-open" href="/images/png-webp-avif/ui-card.avif" target="_blank" rel="noopener noreferrer">檢視原圖 ↗</a>
      </div>
    </div>
  </div>
  <figcaption class="imgfmt-cap"><strong>實測觀察：</strong>在純色區塊與文字為主的 UI 截圖上，24-bit <strong>PNG 本身就只有 11.9 KB</strong>（如果改用 256 色索引調色盤 <code>palette: true</code> 則為 6.9 KB，但會犧牲部分抗鋸齒灰階）；而 <strong>無失真 WebP（<code>lossless: true</code>）在每個像素與 PNG 100% 完全一致的前提下，只要 7.0 KB（直接少 40.9%）</strong>！有損 AVIF 雖然能進一步降到 3.9 KB，但點開原圖放大細看「LIVE 200」金色膠囊與小字邊緣，仍會察覺極輕微的色度柔和化。</figcaption>
</figure>

這是很多前端工程師常踩的坑，也是一個超實用的秘訣：
1. **UI 截圖、程式碼截圖、教學標註圖**最怕有損壓縮在文字旁邊留下霧霧的「蚊狀雜訊（Ringing）」或把 1px 細線糊掉。
2. 遇到這類圖片，**無失真 WebP（Lossless WebP）就是隱藏版神兵**——像素跟 PNG 一模一樣銳利，卻因為 VP8L 內建空間預測、色彩快取與更強的熵編碼，檔案通常直接比標準 PNG 小 30%–45%！

## 一眼看懂規格對照表：什麼時候該選誰？

| 比較項目 | PNG | WebP | AVIF |
| :--- | :--- | :--- | :--- |
| **問世年份 / 標準** | 1996（W3C / ISO） | 2010（Google） | 2019（AOMedia） |
| **核心壓縮演算法** | DEFLATE（純無失真） | VP8（有損）＋ VP8L（無失真） | AV1 影片關鍵影格（Intra） |
| **有損 / 無失真** | 僅無失真 | 兩者皆支援（無失真極強） | 兩者皆支援（有損最強） |
| **Alpha 透明背景** | 支援 | 支援（有損圖片也能帶透明） | 支援 |
| **動態圖片（動畫）** | 需靠擴充格式 APNG | 原生支援 | 原生支援（AVIS 序列） |
| **色深與 HDR** | 8 / 16-bit RGB(A) | 8-bit 為主 | 8 / 10 / 12-bit、廣色域、HDR |
| **轉檔（編碼）速度** | 快 | 快 | 較慢（高 `effort` 較耗 CPU） |
| **現代瀏覽器支援** | 100%（幾乎所有環境） | 約 96%+（所有現代瀏覽器） | 約 93%+（Chrome / Safari / Firefox / Edge 均支援） |
| **最佳使用場景** | 設計原檔、像素級保存、極舊環境保底 | 日常萬用預設、無失真 UI 截圖、AVIF 降級保底 | 照片、文章封面、電商商品圖、透明插畫的首選發行格式 |

如果你不想每次存圖都查表格，只要記住這張 **3 秒選圖決策樹** 就夠了：

<figure class="imgfmt-svg-fig">
  <div class="imgfmt-bench-head">
    <span class="card-tag">FIG 02 // 三秒選圖決策流程圖</span>
    <span class="imgfmt-bench-sub">從上往下問三個問題 · 直接拿到答案</span>
  </div>
  <div class="imgfmt-svg-body">
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 350" role="img" aria-label="PNG、WebP、AVIF 與 SVG 的三秒選圖決策流程圖">
      <defs>
        <marker id="imgfmt-arr-zh-hant" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#1C1C1A"/>
        </marker>
      </defs>
      <rect width="760" height="350" fill="#F0EFEB"/>
      <rect x="18" y="28" width="218" height="68" fill="#FFFFFF" stroke="#1C1C1A" stroke-width="1.2"/>
      <text x="127" y="56" text-anchor="middle" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif" font-size="13" font-weight="700" fill="#1C1C1A">1. 是 Logo、圖示或簡單線圖？</text>
      <text x="127" y="76" text-anchor="middle" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif" font-size="11" fill="#65645E">向量幾何、放大不能糊</text>
      <line x1="236" y1="62" x2="314" y2="62" stroke="#1C1C1A" stroke-width="1.2" marker-end="url(#imgfmt-arr-zh-hant)"/>
      <text x="273" y="54" text-anchor="middle" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif" font-size="11" font-weight="700" fill="#1C1C1A">是</text>
      <rect x="322" y="28" width="420" height="68" fill="#E8E7E1" stroke="#65645E" stroke-width="1"/>
      <rect x="322" y="28" width="5" height="68" fill="#8F8E88"/>
      <text x="342" y="55" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif" font-size="14" font-weight="700" fill="#1C1C1A">直接用 SVG（別轉成點陣圖）</text>
      <text x="342" y="76" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif" font-size="11.5" fill="#4A4944">任何解析度都銳利，檔案常只有幾百位元組</text>
      <line x1="127" y1="96" x2="127" y2="132" stroke="#1C1C1A" stroke-width="1.2" marker-end="url(#imgfmt-arr-zh-hant)"/>
      <text x="142" y="119" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif" font-size="11" font-weight="700" fill="#65645E">否</text>
      <rect x="18" y="140" width="218" height="68" fill="#FFFFFF" stroke="#1C1C1A" stroke-width="1.2"/>
      <text x="127" y="168" text-anchor="middle" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif" font-size="13" font-weight="700" fill="#1C1C1A">2. 要 100% 像素無失真？</text>
      <text x="127" y="188" text-anchor="middle" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif" font-size="11" fill="#65645E">細字 UI 截圖、程式碼、封存原檔</text>
      <line x1="236" y1="174" x2="314" y2="174" stroke="#1C1C1A" stroke-width="1.2" marker-end="url(#imgfmt-arr-zh-hant)"/>
      <text x="273" y="166" text-anchor="middle" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif" font-size="11" font-weight="700" fill="#1C1C1A">是</text>
      <rect x="322" y="140" width="420" height="68" fill="#E8E7E1" stroke="#4A4944" stroke-width="1"/>
      <rect x="322" y="140" width="5" height="68" fill="#4A4944"/>
      <text x="342" y="167" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif" font-size="14" font-weight="700" fill="#1C1C1A">無失真 WebP（備援或原檔用 PNG）</text>
      <text x="342" y="188" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif" font-size="11.5" fill="#4A4944">像素完全一致零糊邊，體積通常比 PNG 再小 30%–45%</text>
      <line x1="127" y1="208" x2="127" y2="244" stroke="#1C1C1A" stroke-width="1.2" marker-end="url(#imgfmt-arr-zh-hant)"/>
      <text x="142" y="231" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif" font-size="11" font-weight="700" fill="#65645E">否</text>
      <rect x="18" y="252" width="218" height="72" fill="#FFFFFF" stroke="#1C1C1A" stroke-width="1.2"/>
      <text x="127" y="282" text-anchor="middle" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif" font-size="13" font-weight="700" fill="#1C1C1A">3. 照片、插畫、封面、去背？</text>
      <text x="127" y="302" text-anchor="middle" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif" font-size="11" fill="#65645E">90% 以上的網站視覺素材</text>
      <line x1="236" y1="288" x2="314" y2="288" stroke="#1C1C1A" stroke-width="1.2" marker-end="url(#imgfmt-arr-zh-hant)"/>
      <text x="273" y="280" text-anchor="middle" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif" font-size="11" font-weight="700" fill="#1C1C1A">是</text>
      <rect x="322" y="252" width="420" height="72" fill="#1C1C1A"/>
      <rect x="322" y="252" width="6" height="72" fill="#B08A36"/>
      <text x="342" y="281" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif" font-size="14" font-weight="700" fill="#F0EFEB">AVIF 優先 ＋ WebP 降級（&lt;picture&gt;）</text>
      <text x="342" y="303" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif" font-size="11.5" fill="#DCDAD2">體積最輕（省 80%–98%），單純部署只出一份時選 WebP</text>
    </svg>
  </div>
  <figcaption class="imgfmt-cap"><strong>FIG 02：</strong>日常開發的 3 秒圖片格式選型流程。如果你的網站架構不想同時維護多份圖片（例如靜態部落格單檔貼圖），直接統一壓成 <strong>WebP</strong> 就能拿到八九成的紅利；若有自動化建置管線或圖片 CDN，則用 <strong>AVIF 優先＋WebP 保底</strong> 把效能拉到滿。</figcaption>
</figure>

## 實戰拿去用：HTML `<picture>` 自動降級與 Bun + `sharp` 批次轉檔

### 1. HTML 原生 `<picture>` 寫法（自動挑最小支援格式）

你完全不需要寫 JavaScript 去偵測瀏覽器支不支援 AVIF。只要用 HTML 標準的 [`<picture>`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/picture) 標籤，瀏覽器會從上到下挑第一個看得懂的格式來下載，**不會重複下載多張圖**：

```html
<picture>
  <!-- 現代瀏覽器首選：體積最小（2.3 KB） -->
  <source srcset="/images/png-webp-avif/photo-scene.avif" type="image/avif" />
  <!-- 第二順位：高速、高相容（3.7 KB） -->
  <source srcset="/images/png-webp-avif/photo-scene.webp" type="image/webp" />
  <!-- 最終保底：同時負責設定 alt、尺寸與懶載入 -->
  <img
    src="/images/png-webp-avif/photo-scene.png"
    alt="國際太空站拍攝的地球軌道日落照片"
    width="360"
    height="240"
    loading="lazy"
    decoding="async"
  />
</picture>
```

> **記得一定要寫 `width` 與 `height`**：瀏覽器在圖片還沒下載完前就能先預留正確長寬比，徹底避免版面跳動（CLS）。

### 2. 用 Bun + `sharp` 一鍵產出三種格式（本文同款腳本）

本文上面這 9 張實測圖，就是用下面這段極簡的 **Bun + [sharp](https://sharp.pixelplumbing.com/)** 腳本從共同像素緩衝區直接產生的。你可以直接改路徑拿去批次轉檔：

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

// 如果是銳利 UI 截圖，只要把 WebP 改成無失真模式即可：
// await fromRaw().webp({ lossless: true, effort: 6 }).toFile("ui-card.webp");

for (const file of ["photo-scene.png", "photo-scene.webp", "photo-scene.avif"]) {
  const bytes = statSync(file).size;
  console.log(`${file}: ${(bytes / 1024).toFixed(1)} KB (${bytes} B)`);
}
```

### 上線前必查的 5 個實用建議

1. **別把該用 SVG 的小圖示硬轉成點陣圖**：Logo、箭頭、簡單幾何圖示留在 SVG，不僅放大不失真，還常比任何點陣格式都更小。
2. **注意 AVIF 的編碼耗時**：AVIF 壓縮率驚人，但高 `effort`（例如 `6–9`）的編碼時間明顯比 WebP 長；非常適合放在**建置階段（Build time）或帶快取的圖片 CDN**，不要在每次 API 請求時即時重壓。
3. **UI 截圖與文字圖善用 `lossless: true` 的 WebP**：像素跟 PNG 一樣銳利，卻能白白省下三到四成頻寬。
4. **不要拿已經高度壓縮過的小 JPEG 盲目重壓成高畫質 PNG**：只會把檔案變大十倍，畫質卻完全不會變好；轉檔永遠從最高品質母檔出發。
5. **永遠同時寫上 `width`、`height` 與首屏策略**：捲動區域以下的圖片加 `loading="lazy"`，但首屏最大主圖（LCP）別設 `lazy`，改加 `fetchpriority="high"`。

## 參考資料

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
- [Apsor Archive — Vellum 角色立繪開源專案（GitHub）](https://github.com/AlexTrinityBlock/apsor-archive)

<p class="mfig-source-note"><strong>原始資料與測試素材總覽：</strong>規格文件詳見 <a href="https://www.w3.org/TR/png-3/">W3C PNG 規範</a>、<a href="https://developers.google.com/speed/webp">Google WebP 文件</a>、<a href="https://aomediacodec.github.io/av1-avif/">AOMedia AVIF 規格</a>、<a href="https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Image_types">MDN 圖片格式指南</a>、<a href="https://web.dev/articles/choose-the-right-image-format">web.dev 格式選型指南</a>與 <a href="https://caniuse.com/avif">Can I use AVIF</a>；轉檔工具為 <a href="https://sharp.pixelplumbing.com/">sharp</a>；實測原圖分別取自 <a href="https://github.com/AlexTrinityBlock/apsor-archive">Apsor Archive（Vellum）</a>與 <a href="https://images.nasa.gov/details/iss074e0556690">NASA Public Domain（iss074e0556690）</a>。</p>
