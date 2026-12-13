---
title: "The Secret to Auto-Selecting Card Colors: W3C CSS Color 4 Named Colors & the Golden Angle (137.508°)"
description: "How to automatically assign distinct, readable colors to any number of web cards using W3C CSS Color Module Level 4 Named Colors, Golden Angle hue stepping (137.508°), used-color tracking, and automatic cycle reset—featuring an interactive hue-wheel animation."
pubDate: 2026-12-09T14:52:32+01:00
updatedDate: 2026-12-09
category: "Web"
tags: ["CSS", "Color", "W3C", "Data Visualization", "Algorithms", "Animation", "Web"]
keywords: ["CSS Color 4", "W3C Named Colors", "Golden Angle 137.508", "OKLCH Color Space", "Data Visualization", "Color Generation Algorithm", "Frontend Engineering", "UI Engineering", "Design Systems", "Web Accessibility"]
featured: false
author: "Alex.Hsiao"
readTime: "11 min read"
cardImage: "./cover.webp"
cardImageAlt: "Mono editorial cover framing the W3C logo, CSS Color 4 hue wheel, and six W3C named color cards stepped by the 137.508° Golden Angle"
---

# The Secret to Auto-Selecting Card Colors: W3C CSS Color 4 Named Colors & the Golden Angle (137.508°)

When you build a dashboard, Kanban board, tag cloud, or analytics grid where cards are created dynamically, picking colors by hand breaks down fast. Hardcoding a 6-color or 8-color palette works only until the ninth card arrives; `Math.random()` inevitably deals two nearly identical blues side by side; and stepping linearly around the hue wheel (`+15°` or `+30°`) clusters consecutive cards into a muddy gradient of neighboring shades. By combining the **W3C CSS Color Module Level 4 Named Colors** catalog with **Golden Angle hue stepping (`137.508°`)**, a **`Set`-backed used-color tracker**, and **automatic cycle reset**, you can deal visually distinct, WCAG-readable card colors indefinitely—whether a user adds 3 cards or 300.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://www.w3.org/TR/css-color-4/" target="_blank" rel="noopener noreferrer">CSS Color Module Level 4</a> (W3C Candidate Recommendation Draft, 7 December 2026) · <a href="https://www.w3.org/TR/css-color-4/#named-colors" target="_blank" rel="noopener noreferrer">Section 6.1 Named Colors</a> · <a href="https://www.w3.org/groups/wg/css" target="_blank" rel="noopener noreferrer">W3C CSS Working Group</a></p>

Before diving into the math and TypeScript implementation, test the algorithm live below. Click **+ Add Card** or **Deal 12**, then switch **Strategy** between **Golden Angle (+137.508°)**, **Linear (+15°)**, and **Random**—and try **12-Color Cycle Test** to watch the used-color `Set` exhaust and automatically reset for Cycle #2.

<section class="ga-demo" data-ga-demo data-lang="en">
  <div class="ga-head">
    <div>
      <div class="ga-eyebrow" data-ga-eyebrow>INTERACTIVE SIMULATION // W3C CSS COLOR 4 + GOLDEN ANGLE</div>
      <div class="ga-title" data-ga-title>Hue Wheel &amp; Card Color Dealer</div>
    </div>
    <div class="ga-banner" data-ga-banner role="status" aria-live="polite"></div>
  </div>
  <div class="ga-controls">
    <div class="ga-actions">
      <button type="button" class="ga-btn is-primary" data-ga-add>+ Add Card</button>
      <button type="button" class="ga-btn" data-ga-auto aria-pressed="false">Auto Play</button>
      <button type="button" class="ga-btn" data-ga-deal12>Deal 12</button>
      <button type="button" class="ga-btn" data-ga-reset>Reset</button>
    </div>
    <div class="ga-selectors">
      <div class="ga-seg-group">
        <span class="ga-seg-label" data-ga-strategy-label>Strategy</span>
        <button type="button" class="ga-seg-btn is-active" data-ga-strategy="golden" aria-pressed="true">Golden Angle (+137.508°)</button>
        <button type="button" class="ga-seg-btn" data-ga-strategy="linear" aria-pressed="false">Linear (+15°)</button>
        <button type="button" class="ga-seg-btn" data-ga-strategy="random" aria-pressed="false">Random</button>
      </div>
      <div class="ga-seg-group">
        <span class="ga-seg-label" data-ga-pool-label>Color Pool</span>
        <button type="button" class="ga-seg-btn is-active" data-ga-pool="chromatic" aria-pressed="true">Chromatic W3C (128)</button>
        <button type="button" class="ga-seg-btn" data-ga-pool="all" aria-pressed="false">All Unique W3C (139)</button>
        <button type="button" class="ga-seg-btn" data-ga-pool="cycle12" aria-pressed="false">12-Color Cycle Test</button>
      </div>
    </div>
  </div>
  <div class="ga-workspace">
    <div class="ga-stage">
      <canvas class="ga-canvas" data-ga-canvas aria-label="W3C Named Colors Hue Wheel"></canvas>
      <div class="ga-tooltip" data-ga-tooltip hidden></div>
    </div>
    <div class="ga-side">
      <div class="ga-readouts">
        <div class="ga-kpi">
          <div class="ga-kpi-lbl" data-ga-hue-lbl>Target Hue</div>
          <div class="ga-kpi-val" data-ga-hue>—</div>
        </div>
        <div class="ga-kpi is-wide">
          <div class="ga-kpi-lbl" data-ga-selected-lbl>Selected Color</div>
          <div class="ga-kpi-val" data-ga-selected>—</div>
        </div>
        <div class="ga-kpi">
          <div class="ga-kpi-lbl" data-ga-used-lbl>Used / Pool</div>
          <div class="ga-kpi-val" data-ga-used>0 / 128</div>
        </div>
        <div class="ga-kpi">
          <div class="ga-kpi-lbl" data-ga-cycle-lbl>Cycle</div>
          <div class="ga-kpi-val" data-ga-cycle>Cycle #1</div>
        </div>
        <div class="ga-kpi">
          <div class="ga-kpi-lbl" data-ga-mingap-lbl>Min Hue Gap</div>
          <div class="ga-kpi-val" data-ga-mingap>—</div>
        </div>
      </div>
      <div class="ga-cards-wrap">
        <div class="ga-cards-heading" data-ga-cards-heading>Dealt Cards</div>
        <div class="ga-cards" data-ga-cards></div>
      </div>
    </div>
  </div>
  <div class="ga-motion-note" data-ga-motion-note hidden></div>
</section>
<script src="/js/golden-angle-colors-demo.js" defer></script>

<figure class="mfig-card">
  <img src="/images/golden-angle-css-named-colors/fig01-w3c-css-color4-banner.avif" alt="W3C CSS Color Module Level 4 editorial banner showing the W3C mark, 148 opaque named color keywords, 139 unique sRGB values, and 128 chromatic card candidates" width="1200" height="520" loading="lazy" />
  <figcaption>Figure 1 — W3C CSS Color Module Level 4 Named Colors overview: 148 opaque keywords deduplicate to 139 unique sRGB values and 128 chromatic candidates after filtering low-saturation grays.</figcaption>
</figure>

---

## 1. Why Naive Random & Linear Color Selection Fail

Most ad-hoc card color pickers fail for one of two geometric reasons:

| Strategy | Formula | Failure Mode on Dynamic UI Cards | Typical Min Hue Gap (12 Cards) |
| :--- | :--- | :--- | :--- |
| **Pure Random** | `h = Math.random() * 360` | **Birthday-paradox clustering:** adjacent cards frequently land within 5°–10° of each other, making neighboring cards visually indistinguishable. | `2° – 12°` |
| **Linear Step** | `h = (h + 15) % 360` | **Sequential similarity:** card `#1` (`red`), `#2` (`orangered`), and `#3` (`orange`) all sit in the same warm band; if you only have 4 cards, they all look orange-red. | `15°` (locked) |
| **Fixed Palette + Modulo** | `palette[i % 8]` | **Early repetition:** Card `#9` duplicates Card `#1` even when dozens of unused hues remain available. | Repeats at `N + 1` |
| **Golden Angle + Used `Set`** | `h = (h + 137.508) % 360` | **Maximally separated:** consecutive cards leap across the wheel, filling gaps evenly whether `N = 3`, `N = 12`, or `N = 100`. | `> 20°` across 12 cards |

Notice what happens in the interactive simulator above when you click **Reset**, select **Linear (+15°)**, and click **Deal 12**: all twelve cards sit in a single contiguous wedge on the right side of the hue wheel. Switch to **Golden Angle (+137.508°)** and click **Deal 12**: the dots immediately distribute across the entire `360°` circumference, and every consecutive card jumps across the circle.

---

## 2. Anatomy of W3C CSS Color Module Level 4 Named Colors

In [Section 6.1 Named Colors](https://www.w3.org/TR/css-color-4/#named-colors) of [CSS Color Module Level 4](https://www.w3.org/TR/css-color-4/) (maintained by the [W3C CSS Working Group](https://www.w3.org/groups/wg/css)), CSS defines **148 opaque named color keywords** plus the special keyword **`transparent`** (`rgba(0, 0, 0, 0)`).

Why use W3C Named Colors instead of raw `hsl(h, 70%, 50%)` strings?

1. **Human-readable debugging & telemetry:** Seeing `crimson`, `darkturquoise`, or `rebeccapurple` in DOM attributes, logs, and UI badges is far clearer than `hsl(270.05, 50%, 40%)`.
2. **Zero external palette dependencies:** Every browser natively understands all 148 keywords in CSS without shipping a third-party swatch library.
3. **Curated perceptual variety:** Names like `coral`, `mediumseagreen`, `dodgerblue`, and `goldenrod` span diverse lightness and saturation levels that feel more editorial than uniform synthetic `hsl()` rings.

### Deduplicating the 9 Alias Pairs (148 → 139 Unique sRGB Values)

Nine pairs of keywords in the W3C specification map to the exact same sRGB hex value. If you keep both names in your candidate pool, your algorithm can deal `#00FFFF` twice under two different names (`aqua` and `cyan`):

| Canonical Keyword | Alias Keyword | sRGB Hex | Notes |
| :--- | :--- | :--- | :--- |
| `aqua` | `cyan` | `#00FFFF` | Identical pure cyan |
| `fuchsia` | `magenta` | `#FF00FF` | Identical pure magenta |
| `gray` | `grey` | `#808080` | US vs. UK spelling |
| `darkgray` | `darkgrey` | `#A9A9A9` | US vs. UK spelling |
| `darkslategray` | `darkslategrey` | `#2F4F4F` | US vs. UK spelling |
| `dimgray` | `dimgrey` | `#696969` | US vs. UK spelling |
| `lightgray` | `lightgrey` | `#D3D3D3` | US vs. UK spelling |
| `lightslategray` | `lightslategrey` | `#778899` | US vs. UK spelling |
| `slategray` | `slategrey` | `#708090` | US vs. UK spelling |

Removing those 9 duplicate aliases (plus `transparent`, which has alpha `0` and no meaningful card fill) leaves **139 unique opaque sRGB colors**—including `rebeccapurple` (`#663399`), which was standardized in CSS Color 4 in memory of Rebecca Alison Meyer.

### Filtering Low-Saturation Grays (`S > 15` → 128 Chromatic Colors)

In HSL space, achromatic colors like `black` (`#000000`), `white` (`#FFFFFF`), `silver` (`#C0C0C0`), `gainsboro` (`#DCDCDC`), and `whitesmoke` (`#F5F5F5`) all have `S = 0%` and an arbitrary `H = 0°` (red). Similarly, `darkslategray` (`#2F4F4F`) or `lightslategray` (`#778899`) sit near the center of the wheel with very low saturation.

If you leave those 11 low-saturation colors (`S <= 15`) in the pool, any target hue near `0°` or `180°` could accidentally match a flat gray card instead of a vivid hue. Filtering to `hsl.s > 15` leaves **128 chromatic W3C named colors**—every single one carrying a distinct hue angle around the wheel.

---

## 3. The Golden Angle (`137.508°`): Why Every Prefix Looks Balanced

In phyllotaxis (the arrangement of sunflower seeds and leaves around a stem), nature avoids overlapping by stepping each new element by the **Golden Angle**:

```ts
const PHI = (1 + Math.sqrt(5)) / 2;           // 1.618033988749895
const GOLDEN_ANGLE = 360 * (1 - 1 / PHI);     // 137.50776405003785° (≈ 137.508°)
```

Because `1 / φ` is the most irrational number (its continued fraction is `[0; 1, 1, 1, ...]`), multiples of `137.508° mod 360°` **never synchronize into repeating spokes**. More importantly for UI engineering, every new point always lands inside one of the **largest remaining angular gaps** on the circle.

That gives you a remarkable property for dynamic lists: **you do not need to know `N` (the total number of cards) in advance.** Whether the user stops at 3 cards, 7 cards, 15 cards, or 50 cards, every prefix `1..k` is evenly spread around `0°–360°`.

<figure class="mfig-card">
  <img src="/images/golden-angle-css-named-colors/fig02-golden-angle-geometry.svg" alt="Geometric comparison between Golden Angle stepping (+137.508°) and Linear stepping (+15°) across 12 cards on a 360-degree hue wheel" width="960" height="460" loading="lazy" />
  <figcaption>Figure 2 — Geometric comparison: Golden Angle stepping (+137.508°) spans the full 360° wheel from the first few cards, whereas Linear stepping (+15°) packs 12 cards into a narrow 165° arc.</figcaption>
</figure>

### Circular Hue Distance (`min(|Δh|, 360 - |Δh|)`)

Hue is circular: `358°` and `2°` are only `4°` apart, not `356°` apart. When searching for the closest unused W3C named color to `targetHue`, always measure **shortest-arc circular distance**:

```ts
export function hueDistance(a: number, b: number): number {
  const diff = Math.abs(a - b) % 360;
  return diff > 180 ? 360 - diff : diff;
}
```

When two unused W3C colors tie (or fall within `0.001°` of each other, such as `red` `#FF0000` and `indianred` `#CD5C5C` near `0°`), a lightweight perceptual tie-breaker prefers mid-lightness, well-saturated colors (`Math.abs(l - 50) + Math.abs(s - 75) * 0.5`) before falling back to paler pastels or ultra-dark shades.

<figure class="mfig-card">
  <img src="/images/golden-angle-css-named-colors/fig03-named-color-nearest-match-pipeline.svg" alt="Data pipeline diagram showing target hue generation, circular hue distance scoring against unused W3C named colors, tie-breaking, and WCAG contrast text selection" width="960" height="440" loading="lazy" />
  <figcaption>Figure 3 — Nearest-match pipeline: each Golden Angle target hue scores all unused W3C candidates by circular hue distance, breaks ties by saturation/lightness balance, and selects WCAG-compliant ink.</figcaption>
</figure>

---

## 4. Used-Color Tracking (`Set`) & Automatic Cycle Reset

Golden Angle stepping guarantees a well-spaced *target* hue, while a **`Set<string>`** of already-dealt color names guarantees **zero duplicates within a cycle**:

1. **Before dealing:** Check `if (used.size >= pool.length)`.
2. **Pool exhausted → Automatic Cycle Reset:** Clear `used.clear()`, increment `cycle += 1`, and continue stepping from `targetHue` cleanly into the new cycle.
3. **Deal & record:** Filter out any `color` where `used.has(color.name)`, pick the minimum circular `hueDistance`, and call `used.add(best.name)`.

Because `targetHue` keeps advancing by `137.508°` across the cycle boundary rather than resetting to `0°`, **Cycle #2 deals colors in a fresh sequence** instead of repeating Cycle #1 in the exact same order.

<figure class="mfig-card">
  <img src="/images/golden-angle-css-named-colors/fig04-used-pool-cycle-state-machine.svg" alt="State machine diagram for used-color Set tracking and automatic cycle reset when pool capacity is reached" width="960" height="440" loading="lazy" />
  <figcaption>Figure 4 — Used-pool state machine: each dealt card adds its keyword to the used Set; once all candidates in the pool are consumed, the Set clears and increments the cycle counter.</figcaption>
</figure>

---

## 5. Complete Production Implementation (TypeScript / JavaScript)

Below is a self-contained, zero-dependency `CardColorDealer` class you can drop into any web app, React/Vue/Astro component, or charting tool. It includes:

- Full 139 unique W3C CSS Color 4 named colors (deduplicated from the 148 spec keywords)
- Automatic `S > 15` chromatic filtering (128 colors) with an option to include all 139
- Golden Angle (`137.508°`) hue stepping with circular distance & perceptual tie-breaking
- `Set`-based used tracking and automatic cycle reset
- **WCAG 2.x relative-luminance contrast selection**, automatically pairing each card background with dark ink (`#1C1C1A`) or crisp white (`#FFFFFF`)

```ts
const GOLDEN_ANGLE = 360 * (1 - 1 / ((1 + Math.sqrt(5)) / 2)); // 137.50776405003785°

export interface NamedColor {
  name: string;
  hex: string;
  h: number;
  s: number;
  l: number;
  textColor: '#1C1C1A' | '#FFFFFF';
}

// 139 unique opaque sRGB values from W3C CSS Color Module Level 4 (Section 6.1)
const RAW_W3C_NAMED_COLORS: ReadonlyArray<readonly [string, string]> = [
  ['aliceblue', '#F0F8FF'], ['antiquewhite', '#FAEBD7'], ['aqua', '#00FFFF'], ['aquamarine', '#7FFFD4'],
  ['azure', '#F0FFFF'], ['beige', '#F5F5DC'], ['bisque', '#FFE4C4'], ['black', '#000000'],
  ['blanchedalmond', '#FFEBCD'], ['blue', '#0000FF'], ['blueviolet', '#8A2BE2'], ['brown', '#A52A2A'],
  ['burlywood', '#DEB887'], ['cadetblue', '#5F9EA0'], ['chartreuse', '#7FFF00'], ['chocolate', '#D2691E'],
  ['coral', '#FF7F50'], ['cornflowerblue', '#6495ED'], ['cornsilk', '#FFF8DC'], ['crimson', '#DC143C'],
  ['darkblue', '#00008B'], ['darkcyan', '#008B8B'], ['darkgoldenrod', '#B8860B'], ['darkgray', '#A9A9A9'],
  ['darkgreen', '#006400'], ['darkkhaki', '#BDB76B'], ['darkmagenta', '#8B008B'], ['darkolivegreen', '#556B2F'],
  ['darkorange', '#FF8C00'], ['darkorchid', '#9932CC'], ['darkred', '#8B0000'], ['darksalmon', '#E9967A'],
  ['darkseagreen', '#8FBC8F'], ['darkslateblue', '#483D8B'], ['darkslategray', '#2F4F4F'], ['darkturquoise', '#00CED1'],
  ['darkviolet', '#9400D3'], ['deeppink', '#FF1493'], ['deepskyblue', '#00BFFF'], ['dimgray', '#696969'],
  ['dodgerblue', '#1E90FF'], ['firebrick', '#B22222'], ['floralwhite', '#FFFAF0'], ['forestgreen', '#228B22'],
  ['fuchsia', '#FF00FF'], ['gainsboro', '#DCDCDC'], ['ghostwhite', '#F8F8FF'], ['gold', '#FFD700'],
  ['goldenrod', '#DAA520'], ['gray', '#808080'], ['green', '#008000'], ['greenyellow', '#ADFF2F'],
  ['honeydew', '#F0FFF0'], ['hotpink', '#FF69B4'], ['indianred', '#CD5C5C'], ['indigo', '#4B0082'],
  ['ivory', '#FFFFF0'], ['khaki', '#F0E68C'], ['lavender', '#E6E6FA'], ['lavenderblush', '#FFF0F5'],
  ['lawngreen', '#7CFC00'], ['lemonchiffon', '#FFFACD'], ['lightblue', '#ADD8E6'], ['lightcoral', '#F08080'],
  ['lightcyan', '#E0FFFF'], ['lightgoldenrodyellow', '#FAFAD2'], ['lightgray', '#D3D3D3'], ['lightgreen', '#90EE90'],
  ['lightpink', '#FFB6C1'], ['lightsalmon', '#FFA07A'], ['lightseagreen', '#20B2AA'], ['lightskyblue', '#87CEFA'],
  ['lightslategray', '#778899'], ['lightsteelblue', '#B0C4DE'], ['lightyellow', '#FFFFE0'], ['lime', '#00FF00'],
  ['limegreen', '#32CD32'], ['linen', '#FAF0E6'], ['maroon', '#800000'], ['mediumaquamarine', '#66CDAA'],
  ['mediumblue', '#0000CD'], ['mediumorchid', '#BA55D3'], ['mediumpurple', '#9370DB'], ['mediumseagreen', '#3CB371'],
  ['mediumslateblue', '#7B68EE'], ['mediumspringgreen', '#00FA9A'], ['mediumturquoise', '#48D1CC'], ['mediumvioletred', '#C71585'],
  ['midnightblue', '#191970'], ['mintcream', '#F5FFFA'], ['mistyrose', '#FFE4E1'], ['moccasin', '#FFE4B5'],
  ['navajowhite', '#FFDEAD'], ['navy', '#000080'], ['oldlace', '#FDF5E6'], ['olive', '#808000'],
  ['olivedrab', '#6B8E23'], ['orange', '#FFA500'], ['orangered', '#FF4500'], ['orchid', '#DA70D6'],
  ['palegoldenrod', '#EEE8AA'], ['palegreen', '#98FB98'], ['paleturquoise', '#AFEEEE'], ['palevioletred', '#DB7093'],
  ['papayawhip', '#FFEFD5'], ['peachpuff', '#FFDAB9'], ['peru', '#CD853F'], ['pink', '#FFC0CB'],
  ['plum', '#DDA0DD'], ['powderblue', '#B0E0E6'], ['purple', '#800080'], ['rebeccapurple', '#663399'],
  ['red', '#FF0000'], ['rosybrown', '#BC8F8F'], ['royalblue', '#4169E1'], ['saddlebrown', '#8B4513'],
  ['salmon', '#FA8072'], ['sandybrown', '#F4A460'], ['seagreen', '#2E8B57'], ['seashell', '#FFF5EE'],
  ['sienna', '#A0522D'], ['silver', '#C0C0C0'], ['skyblue', '#87CEEB'], ['slateblue', '#6A5ACD'],
  ['slategray', '#708090'], ['snow', '#FFFAFA'], ['springgreen', '#00FF7F'], ['steelblue', '#4682B4'],
  ['tan', '#D2B48C'], ['teal', '#008080'], ['thistle', '#D8BFD8'], ['tomato', '#FF6347'],
  ['turquoise', '#40E0D0'], ['violet', '#EE82EE'], ['wheat', '#F5DEB3'], ['white', '#FFFFFF'],
  ['whitesmoke', '#F5F5F5'], ['yellow', '#FFFF00'], ['yellowgreen', '#9ACD32'],
];

function hexToHsl(hex: string): { h: number; s: number; l: number } {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }

  return { h, s: s * 100, l: l * 100 };
}

function relativeLuminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

const L_DARK_INK = relativeLuminance('#1C1C1A');

function pickContrastText(hex: string): '#1C1C1A' | '#FFFFFF' {
  const L = relativeLuminance(hex);
  const darkContrast = (L + 0.05) / (L_DARK_INK + 0.05);
  const lightContrast = 1.05 / (L + 0.05);
  return darkContrast >= lightContrast ? '#1C1C1A' : '#FFFFFF';
}

function hueDistance(a: number, b: number): number {
  const diff = Math.abs(a - b) % 360;
  return diff > 180 ? 360 - diff : diff;
}

export class CardColorDealer {
  private readonly pool: NamedColor[];
  private readonly used = new Set<string>();
  private targetHue = 0;
  private hasDealt = false;
  public cycle = 1;

  constructor({ chromaticOnly = true, initialHue = 0 } = {}) {
    const all: NamedColor[] = RAW_W3C_NAMED_COLORS.map(([name, hex]) => {
      const { h, s, l } = hexToHsl(hex);
      return { name, hex, h, s, l, textColor: pickContrastText(hex) };
    });
    this.pool = chromaticOnly ? all.filter((c) => c.s > 15) : all;
    this.targetHue = ((initialHue % 360) + 360) % 360;
  }

  next(): NamedColor {
    if (this.used.size >= this.pool.length) {
      this.used.clear();
      this.cycle += 1;
    }

    if (this.hasDealt) {
      this.targetHue = (this.targetHue + GOLDEN_ANGLE) % 360;
    }
    this.hasDealt = true;

    let best = this.pool[0];
    let bestDist = Infinity;
    let bestTie = Infinity;

    for (const candidate of this.pool) {
      if (this.used.has(candidate.name)) continue;
      const dist = hueDistance(candidate.h, this.targetHue);
      const tie = Math.abs(candidate.l - 50) + Math.abs(candidate.s - 75) * 0.5;
      if (dist < bestDist - 0.001 || (Math.abs(dist - bestDist) <= 0.001 && tie < bestTie)) {
        best = candidate;
        bestDist = dist;
        bestTie = tie;
      }
    }

    this.used.add(best.name);
    return best;
  }

  reset(initialHue = 0): void {
    this.used.clear();
    this.cycle = 1;
    this.hasDealt = false;
    this.targetHue = ((initialHue % 360) + 360) % 360;
  }
}
```

### Practical Production Tips

- **Persist the color on the card model, not by array index:** If a user deletes Card `#4`, remaining cards should keep their assigned color rather than shifting colors on re-render.
- **Keep `prefers-reduced-motion` respected:** In the interactive canvas demo above, needle-sweep animations automatically snap to the target angle when the user enables reduced motion.
- **Pair with semantic CSS custom properties:** Assign `style="--card-bg: ${color.hex}; --card-fg: ${color.textColor}"` on your card container so borders, badges, and focus rings can inherit readable contrast cleanly.

---

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://www.w3.org/TR/css-color-4/" target="_blank" rel="noopener noreferrer">CSS Color Module Level 4</a> (W3C Candidate Recommendation Draft, 7 December 2026) · <a href="https://www.w3.org/TR/css-color-4/#named-colors" target="_blank" rel="noopener noreferrer">Section 6.1 Named Colors</a> · <a href="https://www.w3.org/groups/wg/css" target="_blank" rel="noopener noreferrer">W3C CSS Working Group</a></p>
