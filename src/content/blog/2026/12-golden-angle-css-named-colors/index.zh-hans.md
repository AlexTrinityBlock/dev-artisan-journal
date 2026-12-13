---
title: "网页 Card 自动选色的秘诀：W3C CSS Color 4 具名颜色与黄金角（137.508°）"
description: "如何利用 W3C CSS Color Module Level 4 具名颜色（Named Colors）、黄金角（137.508°）色相步进、已用颜色追踪与耗尽重头循环机制，让网页上无论 3 张还是 20 张 Card 都能均匀错开色系并保持可读性，附交互式色相环动画演示。"
pubDate: 2026-12-09T14:52:32+01:00
updatedDate: 2026-12-09
category: "Web"
tags: ["CSS", "Color", "W3C", "Data Visualization", "Algorithms", "Animation", "Web"]
keywords: ["CSS Color 4", "W3C 具名颜色", "黄金角 137.508", "色彩算法", "数据可视化", "前端工程师", "UI 工程", "设计系统", "网页无障碍", "Design Systems"]
featured: false
author: "Alex.Hsiao"
readTime: "11 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "单色编辑风封面图，展示 W3C 标志、CSS Color 4 色相环与六张按 137.508° 黄金角步进的 W3C 具名颜色卡片"
---

在仪表盘、看板、标签云或内容推荐网格中，我们经常需要为一组数量不固定的卡片（Card）自动分配彼此区分的背景色或强调色——有时页面上只有 3 张卡片，有时则会动态加载到 20 张甚至更多。然而，直接用 `Math.random()` 随机抽色，很快就会出现相邻两张卡片“撞色”或挤在同一色区的尴尬情况；改用固定步长（例如每次加 `15°`）线性递增，在卡片较少时又会把所有颜色堆在红橙或黄绿的局部扇区里。真正优雅的工程解其实只需两样基础组件：**W3C CSS Color Module Level 4** 规范定义的具名颜色色池，以及植物学与数论中常见的**黄金角（`137.508°`）**无理数步进算法，再配合已用颜色 `Set` 追踪、耗尽重头循环与 WCAG 文本对比度自动匹配。

<p class="mfig-source-note">
  <strong>官方规范与一手资料：</strong>
  <a href="https://www.w3.org/TR/css-color-4/" target="_blank" rel="noopener noreferrer">CSS Color Module Level 4</a>（W3C 候选推荐标准草案，2026 年 12 月 7 日） ·
  <a href="https://www.w3.org/TR/css-color-4/#named-colors" target="_blank" rel="noopener noreferrer">Section 6.1 Named Colors</a> ·
  <a href="https://www.w3.org/groups/wg/css" target="_blank" rel="noopener noreferrer">W3C CSS Working Group</a>
</p>

## 交互式演练：色相环与卡片自动选色器

在深入算法细节之前，你可以直接在下方的实时交互模拟器中对比 **黄金角（`+137.508°`）**、**线性步进（`+15°`）** 与 **随机选色** 的实际分布差异。试着点击「连发 12 张」，观察卡片在 360° 色相环上的落点与“最小色相间距”读数；也可以将色池切换为「12 色循环测试」，亲自触发第 13 张卡片耗尽色池并重头开启第 2 轮循环的完整过程。

<section class="ga-demo" data-ga-demo data-lang="zh-hans">
  <div class="ga-head">
    <div>
      <div class="ga-eyebrow" data-ga-eyebrow>INTERACTIVE SIMULATION // W3C CSS COLOR 4 + GOLDEN ANGLE</div>
      <div class="ga-title" data-ga-title>色相环与卡片自动选色器</div>
    </div>
    <div class="ga-banner" data-ga-banner role="status" aria-live="polite"></div>
  </div>
  <div class="ga-controls">
    <div class="ga-actions">
      <button type="button" class="ga-btn is-primary" data-ga-add>+ 新增卡片</button>
      <button type="button" class="ga-btn" data-ga-auto aria-pressed="false">自动播放</button>
      <button type="button" class="ga-btn" data-ga-deal12>连发 12 张</button>
      <button type="button" class="ga-btn" data-ga-reset>重置</button>
    </div>
    <div class="ga-selectors">
      <div class="ga-seg-group">
        <span class="ga-seg-label" data-ga-strategy-label>选色策略</span>
        <button type="button" class="ga-seg-btn is-active" data-ga-strategy="golden" aria-pressed="true">黄金角 (+137.508°)</button>
        <button type="button" class="ga-seg-btn" data-ga-strategy="linear" aria-pressed="false">线性 (+15°)</button>
        <button type="button" class="ga-seg-btn" data-ga-strategy="random" aria-pressed="false">随机</button>
      </div>
      <div class="ga-seg-group">
        <span class="ga-seg-label" data-ga-pool-label>色池</span>
        <button type="button" class="ga-seg-btn is-active" data-ga-pool="chromatic" aria-pressed="true">有彩色 W3C (128)</button>
        <button type="button" class="ga-seg-btn" data-ga-pool="all" aria-pressed="false">全部唯一 W3C (139)</button>
        <button type="button" class="ga-seg-btn" data-ga-pool="cycle12" aria-pressed="false">12 色循环测试</button>
      </div>
    </div>
  </div>
  <div class="ga-workspace">
    <div class="ga-stage">
      <canvas class="ga-canvas" data-ga-canvas aria-label="W3C 具名颜色色相环"></canvas>
      <div class="ga-tooltip" data-ga-tooltip hidden></div>
    </div>
    <div class="ga-side">
      <div class="ga-readouts">
        <div class="ga-kpi">
          <div class="ga-kpi-lbl" data-ga-hue-lbl>目标色相</div>
          <div class="ga-kpi-val" data-ga-hue>—</div>
        </div>
        <div class="ga-kpi is-wide">
          <div class="ga-kpi-lbl" data-ga-selected-lbl>选中颜色</div>
          <div class="ga-kpi-val" data-ga-selected>—</div>
        </div>
        <div class="ga-kpi">
          <div class="ga-kpi-lbl" data-ga-used-lbl>已用 / 色池</div>
          <div class="ga-kpi-val" data-ga-used>0 / 128</div>
        </div>
        <div class="ga-kpi">
          <div class="ga-kpi-lbl" data-ga-cycle-lbl>循环轮次</div>
          <div class="ga-kpi-val" data-ga-cycle>第 1 轮</div>
        </div>
        <div class="ga-kpi">
          <div class="ga-kpi-lbl" data-ga-mingap-lbl>最小色相间距</div>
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

---

## 一、为什么“随机”或“线性”选色会让卡片撞色？

许多前端团队在实现动态卡片着色时，第一反应通常是以下两种朴素方案：

1. **纯随机抽色（Random Sampling）**：从调色盘中随机挑选颜色，即使记录了“不重复”，一旦相邻两张卡片恰好落入相近色相（例如 `crimson` 与 `firebrick`，或 `dodgerblue` 与 `royalblue`），肉眼看起来依然像同一组颜色，缺乏视觉层次。更糟的是，根据生日悖论，色池哪怕有 100 多种颜色，随机抽取十几张时就极易出现色相距离小于 `10°` 的“近亲撞色”。
2. **固定有理数步长（Linear Stepping，如 `+15°` 或 `+30°`）**：如果页面一开始只有 4 张或 6 张卡片，每次增加 `15°` 会把所有卡片困在 `0°–75°`（红—橙—黄）这一小段弧线上，蓝、紫、青色区完全闲置；而如果把步长设得很大（如 `+60°` 或 `+90°`），虽然前 4 张拉开了距离，但第 5 张或第 7 张就会因为 `360°` 的整数倍约数特性直接落回原点，与第 1 张卡片发生精准重合。

我们需要的是一种**无需预先知道卡片总数**的序列生成方式：无论当前只有 3 张、7 张、12 张还是 20 张卡片，每一张新加入的卡片都应该尽量落在已有色相之间最大的空白弧段中。

---

## 二、W3C CSS Color Module Level 4 具名颜色深度解析

为什么选择 **W3C 具名颜色（Named Colors）** 作为基础色池，而不是直接把任意 `hsl(h, 70%, 55%)` 拼进样式？因为在实际业务中，开发者往往需要**可阅读、可调试、带语义名称**的色板（例如在日志、设计令牌或卡片角标中直接显示 `coral`、`teal`、`slateblue`），同时希望所有颜色都经过浏览器标准数十年验证，零运行时依赖即可在任何 CSS 引擎中原生解析。

<figure class="mfig-card">
  <img src="/images/golden-angle-css-named-colors/fig01-w3c-css-color4-banner.avif" alt="W3C CSS Color Module Level 4 具名颜色规范总览横幅" loading="lazy" />
  <figcaption>图 1：W3C CSS Color Module Level 4 第 6.1 节 Named Colors 规范概览——148 个不透明具名关键字经别名去重后得到 139 个唯一 sRGB 色值，再过滤低饱和度灰阶形成高辨识度色池。来源：W3C CSS Color Module Level 4。</figcaption>
</figure>

根据 [CSS Color Module Level 4 第 6.1 节 Named Colors](https://www.w3.org/TR/css-color-4/#named-colors) 的正式定义，规范中一共收录了 **148 个不透明的 `<named-color>` 关键字**（以及额外的透明关键字 `transparent`）。但在直接把它们放进自动选色池之前，必须处理三个容易踩坑的规范细节：

### 1. 9 组同义别名（Aliases）→ 实得 139 个唯一 sRGB 色值

由于历史原因（CSS1/2 与 X11 颜色表的沿革），148 个关键字中有 **9 对** 指向完全相同的 RGB 十六进制值：

- `aqua` 与 `cyan`（`#00FFFF`）
- `fuchsia` 与 `magenta`（`#FF00FF`）
- 7 组美式拼写 `gray` 与英式拼写 `grey`：`darkgray`/`darkgrey`、`darkslategray`/`darkslategrey`、`dimgray`/`dimgrey`、`gray`/`grey`、`lightgray`/`lightgrey`、`lightslategray`/`lightslategrey`、`slategray`/`slategrey`

如果不先做别名去重，算法就可能先后选中 `aqua` 和 `cyan`，导致两张卡片呈现肉眼完全一致的 `#00FFFF`。去重后，我们得到 **139 个互不相同的 sRGB 色值**。

### 2. `rebeccapurple` 与 `transparent`

- **`rebeccapurple`（`#663399`）**：CSS Color Level 4 正式将其纳入标准具名颜色列表，以纪念 CSS 先驱 Eric Meyer 的女儿 Rebecca Alison Meyer。它位于紫罗兰色相区（约 `270°`），饱和度与明度适中，是非常优质的卡片配色。
- **`transparent`**：在规范中属于 `<color>` 关键字（等价于 `rgba(0, 0, 0, 0)`），但不属于那 148 个不透明具名颜色，不能用于卡片背景填充，因此必须在预处理阶段排除。

### 3. 过滤低饱和度灰阶（`S <= 15`）

在 139 个唯一色值中，包含 `black`、`white`、`silver`、`gainsboro`、`whitesmoke` 以及各档 `gray`/`slategray` 等 **11 个消色差或极低饱和度的灰阶颜色**。如果在色相环匹配中保留它们，由于灰色的色相 `H` 在技术上常被记为 `0°`（与纯红同角），一旦目标色相接近 `0°`，算法就可能意外抓出一张灰白卡片，破坏整组卡片的色彩节奏。

因此，工程上通常过滤掉 `S <= 15`（或同时约束极端亮暗）的灰阶色，保留 **128 个高辨识度的有彩色（Chromatic）W3C 具名颜色**作为默认色池；当然，如果业务场景确实需要中性色参与循环，也可以随时切换回完整的 139 色全集。

---

## 三、黄金角（137.508°）的数学原理与圆周距离

把色相环看作 `[0°, 360°)` 的圆周，为什么每次推进 **`137.508°`** 就能让任意数量的卡片均匀分布？

黄金角源于黄金比例 $\varphi = \frac{1 + \sqrt{5}}{2} \approx 1.6180339887$：

$$
\theta_{\text{golden}} = 360^\circ \times \left(1 - \frac{1}{\varphi}\right) = 360^\circ \times \frac{3 - \sqrt{5}}{2} \approx 137.507764^\circ
$$

因为 $\varphi$ 是无理数（准确地说，它是连分数展开为 $[1; 1, 1, 1, \dots]$ 的“最无理数”，最难被有理数分数逼近），所以无论你连续推进多少次：

- 序列 $h_k = (h_0 + k \cdot 137.507764^\circ) \bmod 360^\circ$ **永远不会回到精确的起点**；
- 根据 **三距离定理（Three-Gap Theorem）**，前 $N$ 个点会把整个 $360^\circ$ 圆周分割成最多只有三种不同长度的弧段，且新加入的第 $N+1$ 个点总是精准落入当前最宽阔的空隙之中（这也是向日葵种子螺旋排列能最大化受光与空间利用率的同一条几何定律）。

<figure class="mfig-card">
  <img src="/images/golden-angle-css-named-colors/fig02-golden-angle-geometry.svg" alt="线性 +15° 步进与黄金角 +137.508° 步进在 12 张卡片下的色相分布对比" loading="lazy" />
  <figcaption>图 2：12 张卡片在 0°–360° 色相环上的分布对比。左侧线性 +15° 步进将所有卡片挤在 0°–165° 区间；右侧黄金角 +137.508° 步进则几乎等距地铺满整个色环，相邻卡片色相跨度始终充分。</figcaption>
</figure>

### 不可忽略的细节：圆周色相距离

当我们算出了第 $k$ 张卡片的目标色相 $h_{\text{target}}$ 后，需要在 W3C 色池中寻找“距离 $h_{\text{target}}$ 最近且尚未使用”的具名颜色。计算两个色相角 $h_1$ 与 $h_2$ 的距离时，绝不能直接取 $|h_1 - h_2|$，而必须使用**圆周最短弧长**：

$$
d_{\text{hue}}(h_1, h_2) = \min\Big(|h_1 - h_2|,\; 360 - |h_1 - h_2|\Big)
$$

例如，$355^\circ$（深红）与 $5^\circ$（朱红）在色相环上仅相隔 $10^\circ$，若直接相减会误算成 $350^\circ$，导致红色边界附近出现严重误判。

<figure class="mfig-card">
  <img src="/images/golden-angle-css-named-colors/fig03-named-color-nearest-match-pipeline.svg" alt="五阶段 W3C 具名颜色选色与 WCAG 对比度匹配流水线" loading="lazy" />
  <figcaption>图 3：五阶段选色流水线——从黄金角步进目标色相、圆周最短距离检索、已用集合排除，到 RGB→HSL 校验与 WCAG AA 文本对比度自动配对。</figcaption>
</figure>

---

## 四、已用颜色追踪与“耗尽重头循环”状态机

即使色池有 128 个有彩色（或全集 139 色），在长列表、大型看板或用户手动筛选的小型色池（例如文章开头演示里的“12 色循环测试”）中，卡片总数 $N$ 仍然可能超过色池容量 $|P|$。

如果算法在色池耗尽时直接抛出异常或停止分配，界面就会崩溃；如果改为随机兜底，又会破坏色彩分布的有序性。因此，我们需要一套**零死锁、确定性可循环的状态机**：

1. **已用追踪（`used: Set<string>`）**：每次选中一个具名颜色关键字，就将其加入 `used` 集合。在当前轮次（`cycle`）内，候选过滤条件为 `!used.has(color.name)`，确保同一轮内绝对不会出现重复的 W3C 关键字。
2. **耗尽检测与重头循环（Exhaustion Reset）**：当 `used.size >= pool.length` 时，说明本轮色池已全部派发完毕。此时触发重置：`used.clear()`、`cycle += 1`，并将色相游标保持在黄金角推进序列上（或按需求重置），无缝开启新一轮分配。

<figure class="mfig-card">
  <img src="/images/golden-angle-css-named-colors/fig04-used-pool-cycle-state-machine.svg" alt="色池追踪与耗尽重头循环状态机图" loading="lazy" />
  <figcaption>图 4：耗尽安全的色池状态机。单轮内保证 100% 不重复；当卡片数超过色池容量时，自动清空已用集合并递增 cycle 计数器，避免阻塞或崩溃。</figcaption>
</figure>

---

## 五、完整 TypeScript / JavaScript 实现（含 RGB→HSL 与 WCAG 对比度检查）

下面是一份可直接用于生产环境的 TypeScript 实现，涵盖三大核心能力：

1. **规范化的 W3C CSS Color 4 具名颜色表**（包含别名去重与低饱和度灰阶过滤）；
2. **RGB → HSL 换算与黄金角最近色相匹配器**（含 `Set` 追踪与耗尽重头循环）；
3. **WCAG 2.1 相对亮度（Relative Luminance）计算**，自动为每张卡片选择可读性更高的前景色（深墨色 `#1C1C1A` 或纯白色 `#FFFFFF`），确保浅黄色（如 `lemonchiffon`、`gold`）卡片上的文字依然清晰锐利。

```ts
export interface NamedColorEntry {
  name: string;
  hex: string;
  r: number;
  g: number;
  b: number;
  h: number; // 0..360
  s: number; // 0..100
  l: number; // 0..100
}

export interface PickedCardColor {
  color: NamedColorEntry;
  targetHue: number;
  hueDelta: number;
  cycle: number;
  textColor: "#1C1C1A" | "#FFFFFF";
  contrastRatio: number;
}

const GOLDEN_ANGLE = 360 * (1 - 1 / ((1 + Math.sqrt(5)) / 2)); // 137.50776405003785°

/**
 * 139 个去重后的 W3C CSS Color 4 具名颜色（节选核心映射结构，实际项目可由构建脚本或完整常量表注入）
 * 注：已剔除 aqua(同cyan)、fuchsia(同magenta) 及 7 组 grey 拼写别名与 transparent
 */
const W3C_UNIQUE_HEX: Record<string, string> = {
  aliceblue: "#F0F8FF", antiquewhite: "#FAEBD7", aquamarine: "#7FFFD4", azure: "#F0FFFF",
  beige: "#F5F5DC", bisque: "#FFE4C4", black: "#000000", blanchedalmond: "#FFEBCD",
  blue: "#0000FF", blueviolet: "#8A2BE2", brown: "#A52A2A", burlywood: "#DEB887",
  cadetblue: "#5F9EA0", chartreuse: "#7FFF00", chocolate: "#D2691E", coral: "#FF7F50",
  cornflowerblue: "#6495ED", cornsilk: "#FFF8DC", crimson: "#DC143C", cyan: "#00FFFF",
  darkblue: "#00008B", darkcyan: "#008B8B", darkgoldenrod: "#B8860B", darkgray: "#A9A9A9",
  darkgreen: "#006400", darkkhaki: "#BDB76B", darkmagenta: "#8B008B", darkolivegreen: "#556B2F",
  darkorange: "#FF8C00", darkorchid: "#9932CC", darkred: "#8B0000", darksalmon: "#E9967A",
  darkseagreen: "#8FBC8F", darkslateblue: "#483D8B", darkslategray: "#2F4F4F", darkturquoise: "#00CED1",
  darkviolet: "#9400D3", deeppink: "#FF1493", deepskyblue: "#00BFFF", dimgray: "#696969",
  dodgerblue: "#1E90FF", firebrick: "#B22222", floralwhite: "#FFFAF0", forestgreen: "#228B22",
  gainsboro: "#DCDCDC", ghostwhite: "#F8F8FF", gold: "#FFD700", goldenrod: "#DAA520",
  gray: "#808080", green: "#008000", greenyellow: "#ADFF2F", honeydew: "#F0FFF0",
  hotpink: "#FF69B4", indianred: "#CD5C5C", indigo: "#4B0082", ivory: "#FFFFF0",
  khaki: "#F0E68C", lavender: "#E6E6FA", lavenderblush: "#FFF0F5", lawngreen: "#7CFC00",
  lemonchiffon: "#FFFACD", lightblue: "#ADD8E6", lightcoral: "#F08080", lightcyan: "#E0FFFF",
  lightgoldenrodyellow: "#FAFAD2", lightgray: "#D3D3D3", lightgreen: "#90EE90", lightpink: "#FFB6C1",
  lightsalmon: "#FFA07A", lightseagreen: "#20B2AA", lightskyblue: "#87CEFA", lightslategray: "#778899",
  lightsteelblue: "#B0C4DE", lightyellow: "#FFFFE0", lime: "#00FF00", limegreen: "#32CD32",
  linen: "#FAF0E6", magenta: "#FF00FF", maroon: "#800000", mediumaquamarine: "#66CDAA",
  mediumblue: "#0000CD", mediumorchid: "#BA55D3", mediumpurple: "#9370DB", mediumseagreen: "#3CB371",
  mediumslateblue: "#7B68EE", mediumspringgreen: "#00FA9A", mediumturquoise: "#48D1CC", mediumvioletred: "#C71585",
  midnightblue: "#191970", mintcream: "#F5FFFA", mistyrose: "#FFE4E1", moccasin: "#FFE4B5",
  navajowhite: "#FFDEAD", navy: "#000080", oldlace: "#FDF5E6", olive: "#808000",
  olivedrab: "#6B8E23", orange: "#FFA500", orangered: "#FF4500", orchid: "#DA70D6",
  palegoldenrod: "#EEE8AA", palegreen: "#98FB98", paleturquoise: "#AFEEEE", palevioletred: "#DB7093",
  papayawhip: "#FFEFD5", peachpuff: "#FFDAB9", peru: "#CD853F", pink: "#FFC0CB",
  plum: "#DDA0DD", powderblue: "#B0E0E6", purple: "#800080", rebeccapurple: "#663399",
  red: "#FF0000", rosybrown: "#BC8F8F", royalblue: "#4169E1", saddlebrown: "#8B4513",
  salmon: "#FA8072", sandybrown: "#F4A460", seagreen: "#2E8B57", seashell: "#FFF5EE",
  sienna: "#A0522D", silver: "#C0C0C0", skyblue: "#87CEEB", slateblue: "#6A5ACD",
  slategray: "#708090", snow: "#FFFAFA", springgreen: "#00FF7F", steelblue: "#4682B4",
  tan: "#D2B48C", teal: "#008080", thistle: "#D8BFD8", tomato: "#FF6347",
  turquoise: "#40E0D0", violet: "#EE82EE", wheat: "#F5DEB3", white: "#FFFFFF",
  whitesmoke: "#F5F5F5", yellow: "#FFFF00", yellowgreen: "#9ACD32",
};

export function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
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

  return [((h * 60) + 360) % 360, s * 100, l * 100];
}

function relativeLuminance(r: number, g: number, b: number): number {
  const linearize = (channel: number) => {
    const c = channel / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b);
}

export function pickReadableTextColor(r: number, g: number, b: number): {
  textColor: "#1C1C1A" | "#FFFFFF";
  contrastRatio: number;
} {
  const bgLum = relativeLuminance(r, g, b);
  const darkLum = relativeLuminance(28, 28, 26); // #1C1C1A
  const whiteLum = 1.0; // #FFFFFF

  const darkContrast = (Math.max(bgLum, darkLum) + 0.05) / (Math.min(bgLum, darkLum) + 0.05);
  const whiteContrast = (Math.max(bgLum, whiteLum) + 0.05) / (Math.min(bgLum, whiteLum) + 0.05);

  return darkContrast >= whiteContrast
    ? { textColor: "#1C1C1A", contrastRatio: Number(darkContrast.toFixed(2)) }
    : { textColor: "#FFFFFF", contrastRatio: Number(whiteContrast.toFixed(2)) };
}

export function hueDistance(a: number, b: number): number {
  const diff = Math.abs(a - b) % 360;
  return Math.min(diff, 360 - diff);
}

export function buildW3CColorPool(includeGrays = false): NamedColorEntry[] {
  const entries = Object.entries(W3C_UNIQUE_HEX).map(([name, hex]) => {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    const [h, s, l] = rgbToHsl(r, g, b);
    return { name, hex, r, g, b, h, s, l };
  });

  return includeGrays ? entries : entries.filter((c) => c.s > 15);
}

export class GoldenAngleCardColorer {
  private readonly pool: NamedColorEntry[];
  private readonly used = new Set<string>();
  private currentHue: number;
  private cycle = 1;

  constructor(pool: NamedColorEntry[], initialHue = 12) {
    if (pool.length === 0) throw new Error("Color pool must not be empty.");
    this.pool = pool;
    this.currentHue = initialHue % 360;
  }

  public next(): PickedCardColor {
    if (this.used.size >= this.pool.length) {
      this.used.clear();
      this.cycle += 1;
    }

    const targetHue = this.currentHue;
    this.currentHue = (this.currentHue + GOLDEN_ANGLE) % 360;

    let best: NamedColorEntry | null = null;
    let bestDist = Infinity;

    for (const candidate of this.pool) {
      if (this.used.has(candidate.name)) continue;
      const dist = hueDistance(targetHue, candidate.h);
      if (dist < bestDist) {
        bestDist = dist;
        best = candidate;
      }
    }

    const selected = best!;
    this.used.add(selected.name);
    const { textColor, contrastRatio } = pickReadableTextColor(selected.r, selected.g, selected.b);

    return {
      color: selected,
      targetHue,
      hueDelta: Number(bestDist.toFixed(2)),
      cycle: this.cycle,
      textColor,
      contrastRatio,
    };
  }
}
```

---

## 六、实战选色建议与边界考量

1. **起始色相不需要写死 `0°`**：在产品实际落地时，可以把 `initialHue` 设为品牌主色的色相（例如 `210°` 科技蓝或 `14°` 活力橙），这样第 1 张卡片天然贴合品牌调性，而第 2 张起依然按 `137.508°` 迅速错开。
2. **亮色模式与卡片边框**：部分 W3C 具名颜色明度极高（如 `ivory`、`mintcream`、`lavenderblush`），在白色页面底色上可能融为一体。建议为自动选色的卡片统一加上 `1px solid rgba(28, 28, 26, 0.14)` 的微弱描边，或按背景亮度动态微调卡片阴影。
3. **只保留“强调色条”而非整卡铺色**：如果卡片内部包含大量正文、图表或头像，直接铺满高饱和 W3C 背景色（如 `lime`、`magenta`）会显得刺眼。此时完全可以复用同一套 `GoldenAngleCardColorer`，只将 `color.hex` 赋给卡片顶部的 `4px` 强调色条（Accent Bar）或分类徽章（Badge），既保留了黄金角的视觉区分度，又维持了阅读舒适度。

<p class="mfig-source-note">
  <strong>参考规范与标准链接汇总：</strong>
  <a href="https://www.w3.org/TR/css-color-4/" target="_blank" rel="noopener noreferrer">W3C CSS Color Module Level 4</a> ·
  <a href="https://www.w3.org/TR/css-color-4/#named-colors" target="_blank" rel="noopener noreferrer">CSS Color 4 Section 6.1: Named Colors</a> ·
  <a href="https://www.w3.org/groups/wg/css" target="_blank" rel="noopener noreferrer">W3C CSS Working Group</a> ·
  <a href="https://www.w3.org/TR/WCAG21/#dfn-relative-luminance" target="_blank" rel="noopener noreferrer">W3C WCAG 2.1: Relative Luminance</a>
</p>
