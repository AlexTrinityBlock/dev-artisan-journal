---
title: "網頁 Card 自動選色的秘訣：W3C CSS Color 4 具名顏色與黃金角（137.508°）"
description: "如何運用 W3C CSS Color Module Level 4 具名顏色（Named Colors）、黃金角（137.508°）色相步進、已使用顏色追蹤與耗盡重頭循環機制，讓網頁上無論 3 張或 20 張 Card 都能均勻錯開色系並保持可讀性，附互動色相環動畫實測。"
pubDate: 2026-12-09T14:52:32+01:00
updatedDate: 2026-12-09
category: "Web"
tags: ["CSS", "Color", "W3C", "Data Visualization", "Algorithms", "Animation", "Web"]
keywords: ["CSS Color 4", "W3C 具名顏色", "黃金角 137.508", "色彩演算法", "資料視覺化", "前端工程師", "UI 工程", "設計系統", "網頁無障礙", "Design Systems"]
featured: false
author: "Alex.Hsiao"
readTime: "11 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "單色編輯風封面圖，呈現 W3C 標誌、CSS Color 4 色相環與六張以 137.508° 黃金角步進的 W3C 具名顏色卡片"
---

開發網頁儀表板、看板（Kanban）、標籤徽章或資料視覺化卡片時，我們經常需要在不事先指定固定數量的前提下，為每一張動態產生的 Card 自動配發背景色。頁面上有時只有 3 張卡片，有時會一口氣長到 20 張甚至上百張。如果只用 `Math.random()` 隨機挑選或固定 `+15°` 線性遞增色相，很快就會遇到相鄰卡片「撞色」、視覺擠在同一色區，甚至深淺文字對比失效的問題。把 W3C CSS Color Module Level 4 的具名顏色（Named Colors）整理成色池，搭配植物葉序常見的黃金角（`137.508°`）步進與耗盡重頭循環狀態機，就能用極少程式碼解決這道經典前端難題。

<p class="mfig-source-note"><strong>規格與原始資料來源：</strong><a href="https://www.w3.org/TR/css-color-4/">CSS Color Module Level 4</a>（W3C 候選推薦標準草案，2026 年 12 月 7 日）、<a href="https://www.w3.org/TR/css-color-4/#named-colors">Section 6.1 Named Colors</a>、<a href="https://www.w3.org/groups/wg/css">W3C CSS Working Group</a>。</p>

## 互動實測：色相環與卡片自動選色器

在進入數學推導與程式碼之前，先透過下方的互動模擬器直接觀察差別。試著切換 **黃金角 (+137.508°)**、**線性 (+15°)** 與 **隨機** 三種選色策略並連發 12 張卡片，也可以切換成 **12 色循環測試**，觀察色池耗盡後如何自動重置並進入下一輪。

<section class="ga-demo" data-ga-demo data-lang="zh-hant">
  <div class="ga-head">
    <div>
      <div class="ga-eyebrow" data-ga-eyebrow>INTERACTIVE SIMULATION // W3C CSS COLOR 4 + GOLDEN ANGLE</div>
      <div class="ga-title" data-ga-title>色相環與卡片自動選色器</div>
    </div>
    <div class="ga-banner" data-ga-banner role="status" aria-live="polite"></div>
  </div>
  <div class="ga-controls">
    <div class="ga-actions">
      <button type="button" class="ga-btn is-primary" data-ga-add>+ 新增卡片</button>
      <button type="button" class="ga-btn" data-ga-auto aria-pressed="false">自動播放</button>
      <button type="button" class="ga-btn" data-ga-deal12>連發 12 張</button>
      <button type="button" class="ga-btn" data-ga-reset>重置</button>
    </div>
    <div class="ga-selectors">
      <div class="ga-seg-group">
        <span class="ga-seg-label" data-ga-strategy-label>選色策略</span>
        <button type="button" class="ga-seg-btn is-active" data-ga-strategy="golden" aria-pressed="true">黃金角 (+137.508°)</button>
        <button type="button" class="ga-seg-btn" data-ga-strategy="linear" aria-pressed="false">線性 (+15°)</button>
        <button type="button" class="ga-seg-btn" data-ga-strategy="random" aria-pressed="false">隨機</button>
      </div>
      <div class="ga-seg-group">
        <span class="ga-seg-label" data-ga-pool-label>色池</span>
        <button type="button" class="ga-seg-btn is-active" data-ga-pool="chromatic" aria-pressed="true">有彩色 W3C (128)</button>
        <button type="button" class="ga-seg-btn" data-ga-pool="all" aria-pressed="false">全部唯一 W3C (139)</button>
        <button type="button" class="ga-seg-btn" data-ga-pool="cycle12" aria-pressed="false">12 色循環測試</button>
      </div>
    </div>
  </div>
  <div class="ga-workspace">
    <div class="ga-stage">
      <canvas class="ga-canvas" data-ga-canvas aria-label="W3C 具名顏色色相環"></canvas>
      <div class="ga-tooltip" data-ga-tooltip hidden></div>
    </div>
    <div class="ga-side">
      <div class="ga-readouts">
        <div class="ga-kpi">
          <div class="ga-kpi-lbl" data-ga-hue-lbl>目標色相</div>
          <div class="ga-kpi-val" data-ga-hue>—</div>
        </div>
        <div class="ga-kpi is-wide">
          <div class="ga-kpi-lbl" data-ga-selected-lbl>選中顏色</div>
          <div class="ga-kpi-val" data-ga-selected>—</div>
        </div>
        <div class="ga-kpi">
          <div class="ga-kpi-lbl" data-ga-used-lbl>已用 / 色池</div>
          <div class="ga-kpi-val" data-ga-used>0 / 128</div>
        </div>
        <div class="ga-kpi">
          <div class="ga-kpi-lbl" data-ga-cycle-lbl>循環輪次</div>
          <div class="ga-kpi-val" data-ga-cycle>第 1 輪</div>
        </div>
        <div class="ga-kpi">
          <div class="ga-kpi-lbl" data-ga-mingap-lbl>最小色相間距</div>
          <div class="ga-kpi-val" data-ga-mingap>—</div>
        </div>
      </div>
      <div class="ga-cards-wrap">
        <div class="ga-cards-heading" data-ga-cards-heading>已分配卡片</div>
        <div class="ga-cards" data-ga-cards></div>
      </div>
    </div>
  </div>
  <div class="ga-motion-note" data-ga-motion-note hidden></div>
</section>
<script src="/js/golden-angle-colors-demo.js" defer></script>

## 為什麼隨機與線性選色會讓 Card 撞色？

實務上最常見的兩種直覺寫法，都在卡片數量一多時露出破綻：

1. **純隨機取色（Random Sampling）**：根據生日悖論（Birthday Paradox），就算色池有 128 個顏色，只要抽到第 14 張左右，出現極相近色相甚至重複取樣的機率就已經超過 50%。更糟的是，隨機分佈沒有「排斥機制」，經常第 1 張是 `crimson`、第 2 張馬上跳出幾乎分辨不出差異的 `firebrick` 或 `darkred`。
2. **固定小步長線性遞增（Linear Stepping，如 `+15°`）**：表面上很有條理，但如果頁面上只有 6 到 12 張 Card，所有顏色都會擠在 `0°` 到 `165°` 的暖色與黃綠區間，右半邊的藍紫與洋紅區完全空著。相鄰兩張卡片只差 `15°`，使用者在視覺上仍會覺得「整排都是同一種顏色」。若把步長放大到能均分色輪的因數（例如 `+60°`），雖然 6 張卡很完美，一旦新增第 7 張就立刻重疊回原點。

我們真正需要的是一種**對任意數量 `N` 都成立的無週期低差異序列（Low-Discrepancy Sequence）**：無論目前畫面上只有 3 張 Card，還是動態累加到 20 張、50 張，每多加一張都能精準插進目前色環上最空曠的弧段。

## W3C CSS Color 4 具名顏色深度解析

與其自己硬編一組有限的 HEX 色票，不如直接取用瀏覽器原生支援的 [W3C CSS Color Module Level 4 Section 6.1 Named Colors](https://www.w3.org/TR/css-color-4/#named-colors)。這份標準定義了所有 CSS 引擎內建的 `<named-color>` 關鍵字，但直接把整張表倒進陣列前，有四個規格細節必須先處理乾淨：

<figure class="mfig-card">
  <img src="/images/golden-angle-css-named-colors/fig01-w3c-css-color4-banner.avif" alt="W3C CSS Color Module Level 4 具名顏色架構總覽圖，包含 CIE L*a*b* 色相輪、148 個具名顏色、139 個唯一 sRGB 色值與 9 組同義別名" loading="lazy" />
  <figcaption><strong>圖 1：W3C CSS Color Module Level 4 具名顏色架構總覽。</strong>規格第 6.1 節共定義 148 個不透明具名顏色關鍵字，扣除 9 組 sRGB 完全相同的同義別名後，得到 139 個獨立 sRGB 色值；其中 <code>rebeccapurple</code>（<code>#663399</code>）為 Color 4 正式納入的新成員。來源：<a href="https://www.w3.org/TR/css-color-4/#named-colors">W3C CSS Color Module Level 4</a></figcaption>
</figure>

- **148 個不透明關鍵字與 `transparent`**：CSS Color 4 的具名顏色表共有 **148** 個不透明 `<named-color>` 關鍵字；至於 `transparent` 雖然也是合法的 `<color>` 關鍵字，代表全透明黑色 `rgba(0, 0, 0, 0)`，但並不屬於這 148 個不透明具名顏色表，實作卡片背景色時必須排除。
- **9 組同義別名（實得 139 個唯一 sRGB 色值）**：規格中有 9 對名稱指向完全相同的 sRGB 三元組——`aqua` / `cyan`（`#00FFFF`）、`fuchsia` / `magenta`（`#FF00FF`），以及 `gray` / `grey` 系列共 7 對（`gray`/`grey`、`darkgray`/`darkgrey`、`dimgray`/`dimgrey`、`lightgray`/`lightgrey`、`lightslategray`/`lightslategrey`、`slategray`/`slategrey`、`darkslategray`/`darkslategrey`）。如果不先去重，卡片追蹤器會誤以為 `aqua` 與 `cyan` 是不同顏色而連續配出兩個正青色。
- **Color 4 新成員 `rebeccapurple`（`#663399`）**：為紀念 CSS 先驅 Eric Meyer 的女兒 Rebecca 而加入的標準色，RGB 為 `(102, 51, 153)`，也是這份清單中唯一在 CSS Color 4 新增的具名顏色。
- **過濾低飽和度灰階（`S <= 15`）**：在 139 個唯一 sRGB 色值裡，包含 `black`、`white`、`gainsboro`、`silver`、`slategray` 等共 11 個無彩色或極低飽和度灰階。這些顏色的色相角（Hue）在幾何上沒有意義（RGB 等值時為 `0°`，或僅帶極微弱藍調），若留在主色池中會干擾色相環的均勻分佈。實務上建議把飽和度門檻設為 `S > 15`（或依設計系統需求過濾純黑白與淺灰），將主力色池收斂為 **128 個高辨識度有彩色**。

## 黃金角（137.508°）的數學原理

向日葵花盤的種子與松果鱗片之所以能密實排列卻不互相遮擋，靠的正是**黃金角（Golden Angle）**。它來自黃金比例 $\varphi = \frac{1 + \sqrt{5}}{2} \approx 1.6180339887$ 的無理數特性：

$$\theta_{\text{golden}} = 360^\circ \times \left(1 - \frac{1}{\varphi}\right) = 360^\circ \times \left(2 - \varphi\right) \approx 137.507764^\circ \approx 137.508^\circ$$

因為 $1 - \frac{1}{\varphi}$ 是無理數（連分數展開全為 $1$，是最難被有理分數逼近的無理數），每次將目標色相推進 `137.508°` 並對 `360` 取餘數，軌跡永遠不會在有限步數內回到精確原點：

<figure class="mfig-card">
  <img src="/images/golden-angle-css-named-colors/fig02-golden-angle-geometry.svg" alt="線性步進 +15° 與黃金角步進 +137.508° 在 12 張卡片下的色相環分佈對比圖" loading="lazy" />
  <figcaption><strong>圖 2：線性步進（+15°）與黃金角步進（+137.508°）幾何對比。</strong>在 12 張卡片的場景下，線性步進會把所有卡片擠在 <code>0°–165°</code>，留下高達 <code>195°</code> 的空白弧段；黃金角則將 12 個點均勻撐滿整圈 <code>360°</code>，讓相鄰卡片（如 01 與 02、02 與 03）維持大跨度的色相跳躍。</figcaption>
</figure>

這帶來三個工程上的好處：
1. **任意截斷皆均勻**：你不需要預知總共有幾張卡片。只取前 3 張，色相分別落在 `0°`、`137.5°`、`275.0°`，剛好形成近乎等邊三角形；繼續增加到 8 張、13 張、21 張（費氏數列節點），每一批新卡片都會恰好落入上一輪留下的最大空隙中。
2. **相鄰卡片永遠不撞色**：第 $k$ 張與第 $k+1$ 張卡片之間的目標色相差永遠是 `137.508°`，在視覺上跨越超過三分之一圈色相環。
3. **圓周距離計算**：在色相環上比對候選顏色與目標色相 `targetHue` 的距離時，不能只算 `Math.abs(h1 - h2)`，否則 `355°` 與 `5°` 會被誤算成相差 `350°`。正確的圓周最短弧距公式為：

$$\Delta h_{\text{circ}}(h_1, h_2) = \min\left(|h_1 - h_2|,\; 360 - |h_1 - h_2|\right) \in [0^\circ, 180^\circ]$$

<figure class="mfig-card">
  <img src="/images/golden-angle-css-named-colors/fig03-named-color-nearest-match-pipeline.svg" alt="五階段 W3C 具名顏色選色與對比度檢查管線：推進色相、計算圓周距離、過濾已使用集合、最近鄰匹配、WCAG AA 文字對比配對" loading="lazy" />
  <figcaption><strong>圖 3：五階段 W3C 具名顏色選色與對比度管線。</strong>從黃金角推進目標色相開始，經由圓周最短弧距計算、<code>Set</code> 已使用集合過濾、未用色池最近鄰匹配，最後依據 WCAG 相對亮度決定卡片上的深色或淺色文字。</figcaption>
</figure>

## 記錄已使用顏色與耗盡重頭循環

有了黃金角目標色相與圓周最近鄰匹配，還差最後一道防線：**防止同名顏色重複出現，以及色池用盡時不崩潰**。

如果只算最近鄰而不記錄狀態，當多張卡片的目標色相先後落在同一個具名顏色密集的區域（例如綠色或藍色區在 W3C 清單中特別豐富，而橘黃區相對稀疏），就可能重複挑到同一個關鍵字。解法是維護一個 `usedColors: Set<string>`：

1. 每次選色時，先從色池中篩選出 `!usedColors.has(color.name)` 的候選集合。
2. 若候選集合已空（`usedColors.size === pool.length`），代表本輪所有顏色都已發放完畢：**立即執行 `usedColors.clear()`，將 `cycle` 輪次加一**，並保留當前持續推進的黃金角 `hue`（甚至可微調起始偏移），讓下一輪卡片從頭循環但順序不會僵硬重疊。
3. 從候選集合中找出圓周距離 $\Delta h_{\text{circ}}$ 最小的顏色（若距離相同，可優先挑飽和度較高或亮度適中者），寫入 `usedColors.add(picked.name)` 並回傳。

<figure class="mfig-card">
  <img src="/images/golden-angle-css-named-colors/fig04-used-pool-cycle-state-machine.svg" alt="已使用色池追蹤與耗盡重頭循環狀態機流程圖" loading="lazy" />
  <figcaption><strong>圖 4：色池耗盡安全追蹤與循環重置狀態機。</strong>單一循環輪次內保證零重複關鍵字；當卡片數量超過色池上限（例如 128 色或 139 色）時，系統於邊界自動清空 <code>used</code> 集合並遞增 <code>cycle</code> 計數器，確保永不回傳 <code>undefined</code>。</figcaption>
</figure>

## 完整 TypeScript / JavaScript 實作與對比度檢查

以下提供可直接用於生產環境的 TypeScript 模組。實作包含三個核心部分：**W3C 具名顏色正規化與別名去重**、**黃金角循環選色器（`GoldenNamedColorPicker`）**，以及依據 W3C WCAG 2.x 相對亮度公式自動選擇深色（`#1C1C1A`）或白色（`#FFFFFF`）文字的輔助函式。

```ts
export interface NamedColorEntry {
  name: string;
  rgb: readonly [number, number, number];
  hue: number;
  saturation: number;
  lightness: number;
  luminance: number;
}

export interface PickedCardColor {
  color: NamedColorEntry;
  targetHue: number;
  cycle: number;
  textColor: '#1C1C1A' | '#FFFFFF';
  contrastRatio: number;
}

const GOLDEN_ANGLE = 360 * (1 - 1 / ((1 + Math.sqrt(5)) / 2)); // 137.50776405003785°

// 節錄示範 W3C CSS Color 4 具名顏色表；實際專案可放完整 148 色陣列
const W3C_NAMED_COLORS_RAW: ReadonlyArray<readonly [string, readonly [number, number, number]]> = [
  ['crimson', [220, 20, 60]],
  ['coral', [255, 127, 80]],
  ['goldenrod', [218, 165, 32]],
  ['mediumseagreen', [60, 179, 113]],
  ['teal', [0, 128, 128]],
  ['aqua', [0, 255, 255]],
  ['cyan', [0, 255, 255]], // 同義別名，去重時會略過
  ['dodgerblue', [30, 144, 255]],
  ['rebeccapurple', [102, 51, 153]],
  ['fuchsia', [255, 0, 255]],
  ['magenta', [255, 0, 255]], // 同義別名，去重時會略過
  ['slategray', [112, 128, 144]],
  ['slategrey', [112, 128, 144]], // 同義別名，且為低飽和度灰階
];

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;

  if (max === min) return [0, 0, Math.round(l * 100)];

  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;

  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;

  return [(h / 6) * 360, s * 100, l * 100];
}

function relativeLuminance(r: number, g: number, b: number): number {
  const toLinear = (c: number): number => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function contrastRatio(l1: number, l2: number): number {
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function circularHueDistance(h1: number, h2: number): number {
  const diff = Math.abs(h1 - h2);
  return Math.min(diff, 360 - diff);
}

export function buildW3CColorPool(minSaturation = 15): NamedColorEntry[] {
  const seenRgb = new Set<string>();
  const pool: NamedColorEntry[] = [];

  for (const [name, rgb] of W3C_NAMED_COLORS_RAW) {
    const rgbKey = rgb.join(',');
    if (seenRgb.has(rgbKey)) continue; // 排除 9 組同義別名（aqua/cyan, gray/grey 等）
    seenRgb.add(rgbKey);

    const [hue, saturation, lightness] = rgbToHsl(rgb[0], rgb[1], rgb[2]);
    if (saturation <= minSaturation) continue; // 過濾無彩色與低飽和度灰階

    pool.push({
      name,
      rgb,
      hue,
      saturation,
      lightness,
      luminance: relativeLuminance(rgb[0], rgb[1], rgb[2]),
    });
  }
  return pool;
}

export class GoldenNamedColorPicker {
  private readonly pool: NamedColorEntry[];
  private readonly used = new Set<string>();
  private targetHue: number;
  private cycle = 1;
  private stepCount = 0;

  constructor(pool: NamedColorEntry[], initialHue = 12) {
    if (pool.length === 0) throw new Error('Color pool must not be empty.');
    this.pool = pool;
    this.targetHue = ((initialHue % 360) + 360) % 360;
  }

  public next(): PickedCardColor {
    if (this.used.size >= this.pool.length) {
      this.used.clear();
      this.cycle += 1;
    }

    if (this.stepCount > 0) {
      this.targetHue = (this.targetHue + GOLDEN_ANGLE) % 360;
    }
    this.stepCount += 1;

    let best: NamedColorEntry | null = null;
    let bestDistance = Infinity;

    for (const candidate of this.pool) {
      if (this.used.has(candidate.name)) continue;
      const dist = circularHueDistance(this.targetHue, candidate.hue);
      if (dist < bestDistance) {
        bestDistance = dist;
        best = candidate;
      }
    }

    const picked = best!;
    this.used.add(picked.name);

    const darkInkLum = relativeLuminance(28, 28, 26); // #1C1C1A
    const whiteLum = 1.0; // #FFFFFF
    const darkContrast = contrastRatio(picked.luminance, darkInkLum);
    const lightContrast = contrastRatio(whiteLum, picked.luminance);
    const useDarkText = darkContrast >= lightContrast;

    return {
      color: picked,
      targetHue: this.targetHue,
      cycle: this.cycle,
      textColor: useDarkText ? '#1C1C1A' : '#FFFFFF',
      contrastRatio: Number((useDarkText ? darkContrast : lightContrast).toFixed(2)),
    };
  }
}
```

這套設計把「色相錯開」、「合法標準關鍵字」、「無重複與耗盡重頭循環」以及「文字可讀性」四件事拆解成各自獨立的純函式與精簡狀態機。下次在產品中遇到動態標籤、專案看板或統計卡片需要自動上色時，不妨直接套用 `137.508°` 黃金角與 W3C CSS Color 4 具名色池，讓每一張 Card 都能在視覺上自然拉開距離。

<p class="mfig-source-note"><strong>參考與規範原文連結：</strong><a href="https://www.w3.org/TR/css-color-4/">CSS Color Module Level 4</a>（W3C 候選推薦標準草案，2026-12-07）、<a href="https://www.w3.org/TR/css-color-4/#named-colors">CSS Color Module Level 4 — Section 6.1 Named Colors</a>、<a href="https://www.w3.org/groups/wg/css">W3C CSS Working Group</a>。</p>
