---
title: "PNG、WebP 与 AVIF 怎么选？用真实小图实测看懂三大网页图片格式"
description: "不用死记复杂的编解码术语：通过透明角色图、NASA 真实太空日落照片与锐利 UI 界面卡片三组真实小图并排实测，用精确的字节数据看懂 PNG、WebP 与 AVIF 的差异与选型法则。"
pubDate: 2026-11-29T06:37:51+01:00
category: "Web"
tags: ["PNG", "WebP", "AVIF", "图片优化", "前端性能", "Web"]
keywords: ["PNG vs WebP vs AVIF", "AVIF 图片压缩", "图片优化", "Core Web Vitals", "前端性能", "前端工程师", "资深前端架构", "网页性能调优", "Web 标准", "UI 性能"]
featured: false
author: "Alex.Hsiao"
readTime: "10 分钟"
cardImage: "./cover.webp"
cardImageAlt: "PNG、WebP 与 AVIF 三种网页图片格式在透明角色、真实照片与锐利 UI 卡片上的真实压缩体积对比图"
---

# PNG、WebP 与 AVIF 怎么选？用真实小图实测看懂三大网页图片格式

做网页或写博客时，最常遇到的问题之一就是：“这张图到底该存成 **PNG**、**WebP**，还是 **AVIF**？”

如果用日常生活来打比方，这三种格式其实一点也不神秘：

- **PNG 就像“原封不动的防潮收藏箱”**：你放进去的每一个像素，拿出来都和原来一模一样，绝不失真；缺点是只要画面细节或噪点一多，箱子就会非常重。
- **WebP 就像“万用的日常收纳箱”**：既有有损压缩也有无损模式，支持透明背景与动图，编码速度快、浏览器支持度几乎满分，是现代网站最稳的日常主力。
- **AVIF 就像“次世代真空压缩袋”**：直接借用最新 AV1 视频编码技术来压缩单张图片，同等画质下文件通常最小，还支持 10-bit / 12-bit 高色深与平滑渐变，代价则是转码时更消耗 CPU。

<p class="mfig-source-note"><strong>规范与官方原始资料链接：</strong>本文所有规格与最佳实践均对照官方标准文档——<a href="https://www.w3.org/TR/png-3/">W3C PNG 规范（Third Edition）</a>、<a href="https://developers.google.com/speed/webp">Google WebP 官方开发文档</a>、<a href="https://aomediacodec.github.io/av1-avif/">AOMedia AVIF 标准规格</a>与 <a href="https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Image_types">MDN 网页图片格式指南</a>。</p>

与其只看抽象的理论表格，我们不如直接把**完全相同的原始像素**，在本地用 Bun 与 `sharp` 分别存成 `.png`、`.webp` 与 `.avif`，再把这 **9 张真实小图** 直接放上网页让你肉眼对比、用实测字节说话。

## 一分钟先看总览：三个格式的核心差别

<div class="imgfmt-overview">
  <div class="imgfmt-pill-card">
    <span class="imgfmt-pill-kicker">PNG · 1996 · W3C 标准</span>
    <h4>防潮收藏箱（纯无损）</h4>
    <p>采用 DEFLATE 算法，保证 100% 像素还原、完全没有压缩噪点。适合平面图表、母档保存与需要零失真的编辑流程，但拿来存照片或复杂插画会非常膨胀。</p>
    <div class="imgfmt-pill-meta">编码核心：DEFLATE · 仅无损</div>
  </div>
  <div class="imgfmt-pill-card imgfmt-pill-card--webp">
    <span class="imgfmt-pill-kicker">WebP · 2010 · Google</span>
    <h4>万用日常主力（双模式）</h4>
    <p>同时内置 VP8（有损）与 VP8L（无损）两种引擎。照片比 PNG 小上九成、无损模式又常常比 PNG 更省空间，加上编码快、兼容性极高，是最实用的兜底首选。</p>
    <div class="imgfmt-pill-meta">编码核心：VP8 / VP8L · 有损 + 无损</div>
  </div>
  <div class="imgfmt-pill-card imgfmt-pill-card--avif">
    <span class="imgfmt-pill-kicker">AVIF · 2019 · AOMedia</span>
    <h4>真空压缩袋（体积最小）</h4>
    <p>把 AV1 视频编码的关键帧拿来存静态图片。对自然照片、天空渐变与半透明图层的压缩率惊人，并支持 10/12-bit 色彩与 HDR，让网页 LCP 加载飞快。</p>
    <div class="imgfmt-pill-meta">编码核心：AV1 Intra · 10/12-bit 色深</div>
  </div>
</div>

先把我们接下来要亲自验货的 **三组真实测试结果** 画在同一条线性坐标轴（单位：KB）上，让你一眼感受体积差距有多夸张：

<figure class="imgfmt-svg-fig">
  <div class="imgfmt-bench-head">
    <span class="card-tag">FIG 01 // 同源像素真实体积实测（线性刻度：KB）</span>
    <span class="imgfmt-bench-sub">BUN + SHARP 本地实测 · 数值越短越轻量</span>
  </div>
  <div class="imgfmt-svg-body">
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 368" role="img" aria-label="三组测试图片在 PNG、WebP 与 AVIF 下的真实 KB 体积对比条形图">
      <rect width="760" height="368" fill="#F0EFEB"/>
      <rect x="210" y="14" width="12" height="12" fill="#B0AFA9"/>
      <text x="228" y="24" font-family="DejaVu Sans Mono, Noto Sans CJK SC, monospace" font-size="11" font-weight="700" fill="#1C1C1A">PNG</text>
      <rect x="284" y="14" width="12" height="12" fill="#4A4944"/>
      <text x="302" y="24" font-family="DejaVu Sans Mono, Noto Sans CJK SC, monospace" font-size="11" font-weight="700" fill="#1C1C1A">WebP</text>
      <rect x="366" y="14" width="12" height="12" fill="#B08A36"/>
      <text x="384" y="24" font-family="DejaVu Sans Mono, Noto Sans CJK SC, monospace" font-size="11" font-weight="700" fill="#1C1C1A">AVIF</text>
      <text x="742" y="24" text-anchor="end" font-family="DejaVu Sans Mono, Noto Sans CJK SC, monospace" font-size="10" fill="#65645E">共享刻度：0 – 130 KB</text>
      <line x1="210" y1="42" x2="210" y2="338" stroke="#65645E" stroke-width="1"/>
      <line x1="300" y1="42" x2="300" y2="338" stroke="#DEDDD6" stroke-width="0.8" stroke-dasharray="3 3"/>
      <line x1="390" y1="42" x2="390" y2="338" stroke="#DEDDD6" stroke-width="0.8" stroke-dasharray="3 3"/>
      <line x1="480" y1="42" x2="480" y2="338" stroke="#DEDDD6" stroke-width="0.8" stroke-dasharray="3 3"/>
      <line x1="570" y1="42" x2="570" y2="338" stroke="#DEDDD6" stroke-width="0.8" stroke-dasharray="3 3"/>
      <text x="196" y="72" text-anchor="end" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif" font-size="12.5" font-weight="700" fill="#1C1C1A">实测 1 · 透明角色图</text>
      <text x="196" y="90" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="10" fill="#65645E">240×360 RGBA</text>
      <rect x="210" y="54" width="334" height="18" fill="#B0AFA9"/>
      <text x="552" y="67" font-family="DejaVu Sans Mono, monospace" font-size="11" font-weight="700" fill="#1C1C1A">111.3 KB</text>
      <rect x="210" y="78" width="60" height="18" fill="#4A4944"/>
      <text x="278" y="91" font-family="DejaVu Sans Mono, monospace" font-size="11" font-weight="700" fill="#1C1C1A">19.9 KB (-82.1%)</text>
      <rect x="210" y="102" width="36" height="18" fill="#B08A36"/>
      <text x="254" y="115" font-family="DejaVu Sans Mono, monospace" font-size="11" font-weight="700" fill="#1C1C1A">12.1 KB (-89.1%)</text>
      <line x1="18" y1="138" x2="742" y2="138" stroke="#DEDDD6" stroke-width="0.8"/>
      <text x="196" y="174" text-anchor="end" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif" font-size="12.5" font-weight="700" fill="#1C1C1A">实测 2 · 真实照片</text>
      <text x="196" y="192" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="10" fill="#65645E">360×240 RGB (NASA)</text>
      <rect x="210" y="156" width="362" height="18" fill="#B0AFA9"/>
      <text x="580" y="169" font-family="DejaVu Sans Mono, monospace" font-size="11" font-weight="700" fill="#1C1C1A">120.7 KB</text>
      <rect x="210" y="180" width="11" height="18" fill="#4A4944"/>
      <text x="229" y="193" font-family="DejaVu Sans Mono, monospace" font-size="11" font-weight="700" fill="#1C1C1A">3.7 KB (-97.0%)</text>
      <rect x="210" y="204" width="7" height="18" fill="#B08A36"/>
      <text x="225" y="217" font-family="DejaVu Sans Mono, monospace" font-size="11" font-weight="700" fill="#1C1C1A">2.3 KB (-98.1%)</text>
      <line x1="18" y1="240" x2="742" y2="240" stroke="#DEDDD6" stroke-width="0.8"/>
      <text x="196" y="276" text-anchor="end" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif" font-size="12.5" font-weight="700" fill="#1C1C1A">实测 3 · 锐利 UI 卡片</text>
      <text x="196" y="294" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="10" fill="#65645E">360×220 Flat Text</text>
      <rect x="210" y="258" width="36" height="18" fill="#B0AFA9"/>
      <text x="254" y="271" font-family="DejaVu Sans Mono, monospace" font-size="11" font-weight="700" fill="#1C1C1A">11.9 KB</text>
      <rect x="210" y="282" width="21" height="18" fill="#4A4944"/>
      <text x="239" y="295" font-family="DejaVu Sans Mono, monospace" font-size="11" font-weight="700" fill="#1C1C1A">7.0 KB (无损 -40.9%)</text>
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
  <figcaption class="imgfmt-cap"><strong>FIG 01：</strong>三组真实小图在相同原始像素缓冲区下，分别以 <code>sharp</code> 转存 PNG、WebP 与 AVIF 后的精确文件大小。可以看到在透明插画与真实照片上，WebP 与 AVIF 动辄省下 82%–98% 流量；而在纯色块与文字为主的 UI 卡片上，PNG 本身已经很小，无损 WebP 还能再缩小 40.9%。</figcaption>
</figure>

接下来，我们直接把这 9 张**真实编码出的图片文件**一组一组摊开来看。你可以直接点击每张卡片底部的“查看原图 ↗”，或打开浏览器开发者工具（Network 面板）确认它们货真价实的后缀名与传输大小。

## 实测 1：透明抠图角色（Alpha 通道＋细致线稿）

很多人对透明背景有一个过时的印象：“只要需要透明抠图，就只能存成 PNG！”

这个观念在 15 年前没错（因为传统 JPEG 不支持透明度），但 **WebP 和 AVIF 早就完整支持 8-bit Alpha 透明通道**（包括柔和的半透明边缘与阴影）。我们把本站文章里登场过的抠图角色立绘 **Vellum**（来自开源项目 [Apsor Archive](https://github.com/AlexTrinityBlock/apsor-archive)）统一缩放到 `240×360` 的共同 RGBA 原始像素，再分别输出三种格式，刻意垫上灰白棋盘格背景让你检查抠图边缘：

<figure class="imgfmt-bench">
  <div class="imgfmt-bench-head">
    <span class="card-tag">BENCHMARK 01 // 透明抠图角色立绘（240×360 RGBA）</span>
    <span class="imgfmt-bench-sub">同源像素 · 棋盘格背景验证 ALPHA 透明度</span>
  </div>
  <div class="imgfmt-grid">
    <div class="imgfmt-card">
      <div class="imgfmt-card-head">
        <span class="imgfmt-badge">PNG</span>
        <span class="imgfmt-file">alpha-vellum.png</span>
      </div>
      <a class="imgfmt-stage imgfmt-stage--alpha imgfmt-checker" href="/images/png-webp-avif/alpha-vellum.png" target="_blank" rel="noopener noreferrer" aria-label="打开 alpha-vellum.png 原图">
        <img src="/images/png-webp-avif/alpha-vellum.png" alt="Vellum 透明抠图角色立绘 PNG 格式实测样本" width="240" height="360" loading="lazy" />
      </a>
      <div class="imgfmt-metrics">
        <div><span class="imgfmt-size">111.3 KB</span> <span class="imgfmt-bytes">(114,010 B)</span></div>
        <span class="imgfmt-delta">基准 100%</span>
      </div>
      <div class="imgfmt-card-foot">
        <span class="imgfmt-codec-note">compressionLevel: 9</span>
        <a class="imgfmt-open" href="/images/png-webp-avif/alpha-vellum.png" target="_blank" rel="noopener noreferrer">查看原图 ↗</a>
      </div>
    </div>
    <div class="imgfmt-card">
      <div class="imgfmt-card-head">
        <span class="imgfmt-badge imgfmt-badge--webp">WebP</span>
        <span class="imgfmt-file">alpha-vellum.webp</span>
      </div>
      <a class="imgfmt-stage imgfmt-stage--alpha imgfmt-checker" href="/images/png-webp-avif/alpha-vellum.webp" target="_blank" rel="noopener noreferrer" aria-label="打开 alpha-vellum.webp 原图">
        <img src="/images/png-webp-avif/alpha-vellum.webp" alt="Vellum 透明抠图角色立绘 WebP 格式实测样本" width="240" height="360" loading="lazy" />
      </a>
      <div class="imgfmt-metrics">
        <div><span class="imgfmt-size">19.9 KB</span> <span class="imgfmt-bytes">(20,360 B)</span></div>
        <span class="imgfmt-delta imgfmt-delta--save">省 82.1%</span>
      </div>
      <div class="imgfmt-card-foot">
        <span class="imgfmt-codec-note">q: 80 · alphaQ: 90</span>
        <a class="imgfmt-open" href="/images/png-webp-avif/alpha-vellum.webp" target="_blank" rel="noopener noreferrer">查看原图 ↗</a>
      </div>
    </div>
    <div class="imgfmt-card">
      <div class="imgfmt-card-head">
        <span class="imgfmt-badge imgfmt-badge--avif">AVIF</span>
        <span class="imgfmt-file">alpha-vellum.avif</span>
      </div>
      <a class="imgfmt-stage imgfmt-stage--alpha imgfmt-checker" href="/images/png-webp-avif/alpha-vellum.avif" target="_blank" rel="noopener noreferrer" aria-label="打开 alpha-vellum.avif 原图">
        <img src="/images/png-webp-avif/alpha-vellum.avif" alt="Vellum 透明抠图角色立绘 AVIF 格式实测样本" width="240" height="360" loading="lazy" />
      </a>
      <div class="imgfmt-metrics">
        <div><span class="imgfmt-size">12.1 KB</span> <span class="imgfmt-bytes">(12,419 B)</span></div>
        <span class="imgfmt-delta imgfmt-delta--save">省 89.1%</span>
      </div>
      <div class="imgfmt-card-foot">
        <span class="imgfmt-codec-note">q: 58 · effort: 6</span>
        <a class="imgfmt-open" href="/images/png-webp-avif/alpha-vellum.avif" target="_blank" rel="noopener noreferrer">查看原图 ↗</a>
      </div>
    </div>
  </div>
  <figcaption class="imgfmt-cap"><strong>实测观察：</strong>三张图的抠图轮廓、发丝与蕾丝褶皱几乎肉眼无差，但 <strong>PNG 高达 111.3 KB</strong>，<strong>WebP 只要 19.9 KB（少 82.1%）</strong>，<strong>AVIF 更压到 12.1 KB（少 89.1%）</strong>——几乎只有 PNG 的九分之一。角色素材来源：<a href="https://github.com/AlexTrinityBlock/apsor-archive">Apsor Archive</a>。</figcaption>
</figure>

**为什么 PNG 在这张图上特别大？** 因为角色裙摆、金属花纹与雾面光影里充满连续的色阶变化，对只做“无损字典压缩（DEFLATE）”的 PNG 来说，几乎找不到大片重复像素可以折叠；而 WebP 与 AVIF 会把色彩平面交给有损感知压缩，再单独高精准保留 Alpha 透明遮罩，因此文件直接瘦身超过 8 成。

## 实测 2：真实照片与柔和渐变（最能拉开差距的战场）

接下来测试网页最常见的素材：**真实相机拍出来的照片**。我们选用一张来自国际空间站（ISS）拍摄的 **NASA 公领域真实照片**（[`iss074e0556690`](https://images.nasa.gov/details/iss074e0556690)，由宇航员 Jessica Meir 拍摄于太平洋上空 258 英里处的轨道日落），画面同时具备**大面积深蓝到金橘的天空渐变**与**细碎云层质感**。

我们将这张真实照片统一裁剪缩放到 `360×240` 的共同 RGB 像素，看看三种格式的表现：

<figure class="imgfmt-bench">
  <div class="imgfmt-bench-head">
    <span class="card-tag">BENCHMARK 02 // 真实轨道日落照片（360×240 RGB）</span>
    <span class="imgfmt-bench-sub">NASA PUBLIC DOMAIN · ISS074E0556690</span>
  </div>
  <div class="imgfmt-grid">
    <div class="imgfmt-card">
      <div class="imgfmt-card-head">
        <span class="imgfmt-badge">PNG</span>
        <span class="imgfmt-file">photo-scene.png</span>
      </div>
      <a class="imgfmt-stage imgfmt-stage--photo" href="/images/png-webp-avif/photo-scene.png" target="_blank" rel="noopener noreferrer" aria-label="打开 photo-scene.png 原图">
        <img src="/images/png-webp-avif/photo-scene.png" alt="NASA 国际空间站轨道日落照片 PNG 格式实测样本" width="360" height="240" loading="lazy" />
      </a>
      <div class="imgfmt-metrics">
        <div><span class="imgfmt-size">120.7 KB</span> <span class="imgfmt-bytes">(123,547 B)</span></div>
        <span class="imgfmt-delta">基准 100%</span>
      </div>
      <div class="imgfmt-card-foot">
        <span class="imgfmt-codec-note">compressionLevel: 9</span>
        <a class="imgfmt-open" href="/images/png-webp-avif/photo-scene.png" target="_blank" rel="noopener noreferrer">查看原图 ↗</a>
      </div>
    </div>
    <div class="imgfmt-card">
      <div class="imgfmt-card-head">
        <span class="imgfmt-badge imgfmt-badge--webp">WebP</span>
        <span class="imgfmt-file">photo-scene.webp</span>
      </div>
      <a class="imgfmt-stage imgfmt-stage--photo" href="/images/png-webp-avif/photo-scene.webp" target="_blank" rel="noopener noreferrer" aria-label="打开 photo-scene.webp 原图">
        <img src="/images/png-webp-avif/photo-scene.webp" alt="NASA 国际空间站轨道日落照片 WebP 格式实测样本" width="360" height="240" loading="lazy" />
      </a>
      <div class="imgfmt-metrics">
        <div><span class="imgfmt-size">3.7 KB</span> <span class="imgfmt-bytes">(3,744 B)</span></div>
        <span class="imgfmt-delta imgfmt-delta--save">省 97.0%</span>
      </div>
      <div class="imgfmt-card-foot">
        <span class="imgfmt-codec-note">q: 80 · effort: 6</span>
        <a class="imgfmt-open" href="/images/png-webp-avif/photo-scene.webp" target="_blank" rel="noopener noreferrer">查看原图 ↗</a>
      </div>
    </div>
    <div class="imgfmt-card">
      <div class="imgfmt-card-head">
        <span class="imgfmt-badge imgfmt-badge--avif">AVIF</span>
        <span class="imgfmt-file">photo-scene.avif</span>
      </div>
      <a class="imgfmt-stage imgfmt-stage--photo" href="/images/png-webp-avif/photo-scene.avif" target="_blank" rel="noopener noreferrer" aria-label="打开 photo-scene.avif 原图">
        <img src="/images/png-webp-avif/photo-scene.avif" alt="NASA 国际空间站轨道日落照片 AVIF 格式实测样本" width="360" height="240" loading="lazy" />
      </a>
      <div class="imgfmt-metrics">
        <div><span class="imgfmt-size">2.3 KB</span> <span class="imgfmt-bytes">(2,385 B)</span></div>
        <span class="imgfmt-delta imgfmt-delta--save">省 98.1%</span>
      </div>
      <div class="imgfmt-card-foot">
        <span class="imgfmt-codec-note">q: 55 · effort: 6</span>
        <a class="imgfmt-open" href="/images/png-webp-avif/photo-scene.avif" target="_blank" rel="noopener noreferrer">查看原图 ↗</a>
      </div>
    </div>
  </div>
  <figcaption class="imgfmt-cap"><strong>实测观察：</strong>只是一张 360×240 的小照片，<strong>PNG 就吃掉 120.7 KB</strong>；换成 <strong>WebP 瞬间掉到 3.7 KB（省 97.0%）</strong>；<strong>AVIF 更只要 2.3 KB（省 98.1%）</strong>——体积差了超过 50 倍！摄影来源：<a href="https://images.nasa.gov/details/iss074e0556690">NASA / Jessica Meir（ISS074E0556690，Public Domain）</a>。</figcaption>
</figure>

**为什么照片千万别用 PNG？** 因为相机传感器拍出的每个相邻像素，都带有肉眼几乎察觉不到的微弱噪点（Noise）与细微色差。PNG 为了“100% 连噪点都原封不动记下来”，得花掉极大量字节；反之，WebP（VP8）与 AVIF（AV1）知道人类眼睛对亮度变化比色度细节敏感，能大胆丢掉看不见的高频噪点。特别是像这种**深黑太空到湛蓝大气层的平滑渐变**，AVIF 原生支持更先进的区块预测与 10-bit / 12-bit 色深管线，能在极低文件大小下依然避免色带断层（Color Banding）。

## 实测 3：锐利 UI 界面与文字截图（反直觉的关键发现！）

看到前两组动辄省 90% 的数字，很多人会想：“那以后所有图无脑全转成有损 AVIF 不就好了？”

先等等！来看第三组非常容易被忽略的场景：**纯色块、1px 细框线、加上小字号等宽文字的 UI 状态卡片截图**（`360×220`）。这一次，我们刻意让 WebP 启用 **`lossless: true`（无损 WebP 模式）**，和 24-bit 无损 PNG 以及有损 AVIF 放在一起正面对决：

<figure class="imgfmt-bench">
  <div class="imgfmt-bench-head">
    <span class="card-tag">BENCHMARK 03 // 锐利 UI 卡片与文字（360×220 FLAT GRAPHICS）</span>
    <span class="imgfmt-bench-sub">纯色块 · 1PX 细线 · 无损 WEBP 正面对决 PNG</span>
  </div>
  <div class="imgfmt-grid">
    <div class="imgfmt-card">
      <div class="imgfmt-card-head">
        <span class="imgfmt-badge">PNG</span>
        <span class="imgfmt-file">ui-card.png</span>
      </div>
      <a class="imgfmt-stage imgfmt-stage--ui" href="/images/png-webp-avif/ui-card.png" target="_blank" rel="noopener noreferrer" aria-label="打开 ui-card.png 原图">
        <img src="/images/png-webp-avif/ui-card.png" alt="锐利 UI 状态卡片 PNG 无损格式实测样本" width="360" height="220" loading="lazy" />
      </a>
      <div class="imgfmt-metrics">
        <div><span class="imgfmt-size">11.9 KB</span> <span class="imgfmt-bytes">(12,170 B)</span></div>
        <span class="imgfmt-delta">基准 100%</span>
      </div>
      <div class="imgfmt-card-foot">
        <span class="imgfmt-codec-note">24-bit 无损 lv9</span>
        <a class="imgfmt-open" href="/images/png-webp-avif/ui-card.png" target="_blank" rel="noopener noreferrer">查看原图 ↗</a>
      </div>
    </div>
    <div class="imgfmt-card">
      <div class="imgfmt-card-head">
        <span class="imgfmt-badge imgfmt-badge--webp">WebP</span>
        <span class="imgfmt-file">ui-card.webp</span>
      </div>
      <a class="imgfmt-stage imgfmt-stage--ui" href="/images/png-webp-avif/ui-card.webp" target="_blank" rel="noopener noreferrer" aria-label="打开 ui-card.webp 原图">
        <img src="/images/png-webp-avif/ui-card.webp" alt="锐利 UI 状态卡片 Lossless WebP 无损格式实测样本" width="360" height="220" loading="lazy" />
      </a>
      <div class="imgfmt-metrics">
        <div><span class="imgfmt-size">7.0 KB</span> <span class="imgfmt-bytes">(7,196 B)</span></div>
        <span class="imgfmt-delta imgfmt-delta--save">无损省 40.9%</span>
      </div>
      <div class="imgfmt-card-foot">
        <span class="imgfmt-codec-note">lossless: true</span>
        <a class="imgfmt-open" href="/images/png-webp-avif/ui-card.webp" target="_blank" rel="noopener noreferrer">查看原图 ↗</a>
      </div>
    </div>
    <div class="imgfmt-card">
      <div class="imgfmt-card-head">
        <span class="imgfmt-badge imgfmt-badge--avif">AVIF</span>
        <span class="imgfmt-file">ui-card.avif</span>
      </div>
      <a class="imgfmt-stage imgfmt-stage--ui" href="/images/png-webp-avif/ui-card.avif" target="_blank" rel="noopener noreferrer" aria-label="打开 ui-card.avif 原图">
        <img src="/images/png-webp-avif/ui-card.avif" alt="锐利 UI 状态卡片 AVIF 有损格式实测样本" width="360" height="220" loading="lazy" />
      </a>
      <div class="imgfmt-metrics">
        <div><span class="imgfmt-size">3.9 KB</span> <span class="imgfmt-bytes">(3,981 B)</span></div>
        <span class="imgfmt-delta imgfmt-delta--save">省 67.3%</span>
      </div>
      <div class="imgfmt-card-foot">
        <span class="imgfmt-codec-note">q: 65 · effort: 6</span>
        <a class="imgfmt-open" href="/images/png-webp-avif/ui-card.avif" target="_blank" rel="noopener noreferrer">查看原图 ↗</a>
      </div>
    </div>
  </div>
  <figcaption class="imgfmt-cap"><strong>实测观察：</strong>在纯色区块与文字为主的 UI 截图上，24-bit <strong>PNG 本身就只有 11.9 KB</strong>（如果改用 256 色索引调色盘 <code>palette: true</code> 则为 6.9 KB，但会牺牲部分抗锯齿灰阶）；而 <strong>无损 WebP（<code>lossless: true</code>）在每个像素与 PNG 100% 完全一致的前提下，只要 7.0 KB（直接少 40.9%）</strong>！有损 AVIF 虽然能进一步降到 3.9 KB，但点开原图放大细看“LIVE 200”金色胶囊与小字边缘，仍会察觉极轻微的色度柔和化。</figcaption>
</figure>

这是很多前端工程师常踩的坑，也是一个超实用的秘诀：
1. **UI 截图、代码截图、教学标注图**最怕有损压缩在文字旁边留下雾蒙蒙的“蚊状噪点（Ringing）”或把 1px 细线糊掉。
2. 遇到这类图片，**无损 WebP（Lossless WebP）就是隐藏版神兵**——像素和 PNG 一模一样锐利，却因为 VP8L 内置空间预测、色彩缓存与更强的熵编码，文件通常直接比标准 PNG 小 30%–45%！

## 一眼看懂规格对照表：什么时候该选谁？

| 比较项目 | PNG | WebP | AVIF |
| :--- | :--- | :--- | :--- |
| **问世年份 / 标准** | 1996（W3C / ISO） | 2010（Google） | 2019（AOMedia） |
| **核心压缩算法** | DEFLATE（纯无损） | VP8（有损）＋ VP8L（无损） | AV1 视频关键帧（Intra） |
| **有损 / 无损** | 仅无损 | 两者皆支持（无损极强） | 两者皆支持（有损最强） |
| **Alpha 透明背景** | 支持 | 支持（有损图片也能带透明） | 支持 |
| **动态图片（动图）** | 需靠扩展格式 APNG | 原生支持 | 原生支持（AVIS 序列） |
| **色深与 HDR** | 8 / 16-bit RGB(A) | 8-bit 为主 | 8 / 10 / 12-bit、广色域、HDR |
| **转码（编码）速度** | 快 | 快 | 较慢（高 `effort` 较耗 CPU） |
| **现代浏览器支持** | 100%（几乎所有环境） | 约 96%+（所有现代浏览器） | 约 93%+（Chrome / Safari / Firefox / Edge 均支持） |
| **最佳使用场景** | 设计原档、像素级保存、极旧环境兜底 | 日常万用默认、无损 UI 截图、AVIF 降级兜底 | 照片、文章封面、电商商品图、透明插画的首选分发格式 |

如果你不想每次存图都查表格，只要记住这张 **3 秒选图决策树** 就够了：

<figure class="imgfmt-svg-fig">
  <div class="imgfmt-bench-head">
    <span class="card-tag">FIG 02 // 三秒选图决策流程图</span>
    <span class="imgfmt-bench-sub">从上往下问三个问题 · 直接拿到答案</span>
  </div>
  <div class="imgfmt-svg-body">
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 350" role="img" aria-label="PNG、WebP、AVIF 与 SVG 的三秒选图决策流程图">
      <defs>
        <marker id="imgfmt-arr-zh-hans" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#1C1C1A"/>
        </marker>
      </defs>
      <rect width="760" height="350" fill="#F0EFEB"/>
      <rect x="18" y="28" width="218" height="68" fill="#FFFFFF" stroke="#1C1C1A" stroke-width="1.2"/>
      <text x="127" y="56" text-anchor="middle" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif" font-size="13" font-weight="700" fill="#1C1C1A">1. 是 Logo、图标或简单线图？</text>
      <text x="127" y="76" text-anchor="middle" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif" font-size="11" fill="#65645E">矢量几何、放大不能糊</text>
      <line x1="236" y1="62" x2="314" y2="62" stroke="#1C1C1A" stroke-width="1.2" marker-end="url(#imgfmt-arr-zh-hans)"/>
      <text x="273" y="54" text-anchor="middle" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif" font-size="11" font-weight="700" fill="#1C1C1A">是</text>
      <rect x="322" y="28" width="420" height="68" fill="#E8E7E1" stroke="#65645E" stroke-width="1"/>
      <rect x="322" y="28" width="5" height="68" fill="#8F8E88"/>
      <text x="342" y="55" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif" font-size="14" font-weight="700" fill="#1C1C1A">直接用 SVG（别转成位图）</text>
      <text x="342" y="76" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif" font-size="11.5" fill="#4A4944">任何分辨率都锐利，文件常只有几百字节</text>
      <line x1="127" y1="96" x2="127" y2="132" stroke="#1C1C1A" stroke-width="1.2" marker-end="url(#imgfmt-arr-zh-hans)"/>
      <text x="142" y="119" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif" font-size="11" font-weight="700" fill="#65645E">否</text>
      <rect x="18" y="140" width="218" height="68" fill="#FFFFFF" stroke="#1C1C1A" stroke-width="1.2"/>
      <text x="127" y="168" text-anchor="middle" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif" font-size="13" font-weight="700" fill="#1C1C1A">2. 要 100% 像素无损？</text>
      <text x="127" y="188" text-anchor="middle" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif" font-size="11" fill="#65645E">细字 UI 截图、代码、归档原档</text>
      <line x1="236" y1="174" x2="314" y2="174" stroke="#1C1C1A" stroke-width="1.2" marker-end="url(#imgfmt-arr-zh-hans)"/>
      <text x="273" y="166" text-anchor="middle" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif" font-size="11" font-weight="700" fill="#1C1C1A">是</text>
      <rect x="322" y="140" width="420" height="68" fill="#E8E7E1" stroke="#4A4944" stroke-width="1"/>
      <rect x="322" y="140" width="5" height="68" fill="#4A4944"/>
      <text x="342" y="167" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif" font-size="14" font-weight="700" fill="#1C1C1A">无损 WebP（兜底或原档用 PNG）</text>
      <text x="342" y="188" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif" font-size="11.5" fill="#4A4944">像素完全一致零糊边，体积通常比 PNG 再小 30%–45%</text>
      <line x1="127" y1="208" x2="127" y2="244" stroke="#1C1C1A" stroke-width="1.2" marker-end="url(#imgfmt-arr-zh-hans)"/>
      <text x="142" y="231" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif" font-size="11" font-weight="700" fill="#65645E">否</text>
      <rect x="18" y="252" width="218" height="72" fill="#FFFFFF" stroke="#1C1C1A" stroke-width="1.2"/>
      <text x="127" y="282" text-anchor="middle" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif" font-size="13" font-weight="700" fill="#1C1C1A">3. 照片、插画、封面、抠图？</text>
      <text x="127" y="302" text-anchor="middle" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif" font-size="11" fill="#65645E">90% 以上的网站视觉素材</text>
      <line x1="236" y1="288" x2="314" y2="288" stroke="#1C1C1A" stroke-width="1.2" marker-end="url(#imgfmt-arr-zh-hans)"/>
      <text x="273" y="280" text-anchor="middle" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif" font-size="11" font-weight="700" fill="#1C1C1A">是</text>
      <rect x="322" y="252" width="420" height="72" fill="#1C1C1A"/>
      <rect x="322" y="252" width="6" height="72" fill="#B08A36"/>
      <text x="342" y="281" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif" font-size="14" font-weight="700" fill="#F0EFEB">AVIF 优先 ＋ WebP 降级（&lt;picture&gt;）</text>
      <text x="342" y="303" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif" font-size="11.5" fill="#DCDAD2">体积最轻（省 80%–98%），单纯部署只出一份时选 WebP</text>
    </svg>
  </div>
  <figcaption class="imgfmt-cap"><strong>FIG 02：</strong>日常开发的 3 秒图片格式选型流程。如果你的网站架构不想同时维护多份图片（例如静态博客单档贴图），直接统一压成 <strong>WebP</strong> 就能拿到八九成的红利；若有自动化构建管线或图片 CDN，则用 <strong>AVIF 优先＋WebP 兜底</strong> 把性能拉满。</figcaption>
</figure>

## 实战拿去用：HTML `<picture>` 自动降级与 Bun + `sharp` 批量转码

### 1. HTML 原生 `<picture>` 写法（自动挑最小支持格式）

你完全不需要写 JavaScript 去检测浏览器支不支持 AVIF。只要用 HTML 标准的 [`<picture>`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/picture) 标签，浏览器会从上到下挑第一个看得懂的格式来下载，**不会重复下载多张图**：

```html
<picture>
  <!-- 现代浏览器首选：体积最小（2.3 KB） -->
  <source srcset="/images/png-webp-avif/photo-scene.avif" type="image/avif" />
  <!-- 第二顺位：高速、高兼容（3.7 KB） -->
  <source srcset="/images/png-webp-avif/photo-scene.webp" type="image/webp" />
  <!-- 最终兜底：同时负责设置 alt、尺寸与懒加载 -->
  <img
    src="/images/png-webp-avif/photo-scene.png"
    alt="国际空间站拍摄的地球轨道日落照片"
    width="360"
    height="240"
    loading="lazy"
    decoding="async"
  />
</picture>
```

> **记得一定要写 `width` 与 `height`**：浏览器在图片还没下载完前就能先预留正确宽高比，彻底避免布局抖动（CLS）。

### 2. 用 Bun + `sharp` 一键产出三种格式（本文同款脚本）

本文上面这 9 张实测图，就是用下面这段极简的 **Bun + [sharp](https://sharp.pixelplumbing.com/)** 脚本从共同像素缓冲区直接生成的。你可以直接改路径拿去批量转码：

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

// 如果是锐利 UI 截图，只要把 WebP 改成无损模式即可：
// await fromRaw().webp({ lossless: true, effort: 6 }).toFile("ui-card.webp");

for (const file of ["photo-scene.png", "photo-scene.webp", "photo-scene.avif"]) {
  const bytes = statSync(file).size;
  console.log(`${file}: ${(bytes / 1024).toFixed(1)} KB (${bytes} B)`);
}
```

### 上线前必查的 5 个实用建议

1. **别把该用 SVG 的小图标硬转成位图**：Logo、箭头、简单几何图标留在 SVG，不仅放大不失真，还常比任何位图格式都更小。
2. **注意 AVIF 的编码耗时**：AVIF 压缩率惊人，但高 `effort`（例如 `6–9`）的编码时间明显比 WebP 长；非常适合放在**构建阶段（Build time）或带缓存的图片 CDN**，不要在每次 API 请求时实时重压。
3. **UI 截图与文字图善用 `lossless: true` 的 WebP**：像素和 PNG 一样锐利，却能白白省下三到四成带宽。
4. **不要拿已经高度压缩过的小 JPEG 盲目重压成高画质 PNG**：只会把文件变大十倍，画质却完全不会变好；转码永远从最高质量母档出发。
5. **永远同时写上 `width`、`height` 与首屏策略**：首屏以下的图片加 `loading="lazy"`，但首屏最大主图（LCP）别设 `lazy`，改加 `fetchpriority="high"`。

## 参考资料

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
- [Apsor Archive — Vellum 角色立绘开源项目（GitHub）](https://github.com/AlexTrinityBlock/apsor-archive)

<p class="mfig-source-note"><strong>原始资料与测试素材总览：</strong>规范文档详见 <a href="https://www.w3.org/TR/png-3/">W3C PNG 规范</a>、<a href="https://developers.google.com/speed/webp">Google WebP 文档</a>、<a href="https://aomediacodec.github.io/av1-avif/">AOMedia AVIF 规格</a>、<a href="https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Image_types">MDN 图片格式指南</a>、<a href="https://web.dev/articles/choose-the-right-image-format">web.dev 格式选型指南</a>与 <a href="https://caniuse.com/avif">Can I use AVIF</a>；转码工具为 <a href="https://sharp.pixelplumbing.com/">sharp</a>；实测原图分别取自 <a href="https://github.com/AlexTrinityBlock/apsor-archive">Apsor Archive（Vellum）</a>与 <a href="https://images.nasa.gov/details/iss074e0556690">NASA Public Domain（iss074e0556690）</a>。</p>
