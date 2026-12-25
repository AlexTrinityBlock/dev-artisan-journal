---
title: "Plexus Constellation Background vs. Node-Link Diagram: Dissecting a Pure CSS + SVG Animation"
description: "Learn the difference between decorative Plexus/Constellation meshes and data-driven Node-link Diagrams, and dissect a zero-dependency CSS + SVG constellation animation using the site's Mono / Editorial Paper & Ink (#F0EFEB / #1C1C1A) tokens.css palette, pathLength, oklab gradients, staggered custom properties, and accessible motion."
pubDate: 2026-12-23T08:30:00+01:00
category: "Design"
tags: ["SVG Animation", "CSS Design", "Motion Design", "Web Design", "Accessibility", "Color Theory", "Data Visualization"]
keywords: ["plexus background", "constellation SVG animation", "network mesh CSS", "node-link diagram vs plexus", "network graph design", "SVG pathLength 1", "stroke-dasharray 1.25", "stroke-dashoffset animation", "CSS custom properties stagger", "oklab linear gradient", "prefers-reduced-motion SVG", "pure CSS hover path highlight", "SVG drop-shadow glow", "replaceWith cloneNode replay", "animation-fill-mode backwards", "aria-hidden decorative SVG", "focus-visible keyboard ring", "cubic-bezier easing", "design tokens CSS", "monochrome paper ink palette", "tokens.css color schema"]
author: "Alex Trinity"
featured: false
readTime: "9 min read"
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover illustrating a monochrome Paper & Ink (#F0EFEB / #1C1C1A) plexus constellation SVG mesh with layered nodes, hollow rings, and an active highlighted query path"
---

# Plexus Constellation Background vs. Node-Link Diagram: Dissecting a Pure CSS + SVG Animation

You have probably seen that familiar geometric web of glowing dots and delicate hairlines drifting behind a **SaaS** (Software as a Service) hero section or an AI landing page. Designers often call them "floating dots and lines," yet in frontend engineering and data visualization, two very different names describe two very different jobs:

- **Decorative background style** (purely atmospheric, no real dataset behind the coordinates): **Plexus**, **Constellation**, or **Network Mesh**.
- **Data-driven visualization** (nodes and edges encode real entities and measured relationships): **Node-link Diagram** or **Network Graph**.

Getting that distinction right matters before you write a single line of code. A decorative **Plexus** belongs in lightweight **SVG** (Scalable Vector Graphics) or **CSS** (Cascading Style Sheets) layers that stay invisible to screen readers, whereas a real **Network Graph** demands semantic labels, reliable layout algorithms, and interactive inspection.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY REFERENCES</span> <a href="https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Attribute/pathLength" target="_blank" rel="noopener noreferrer">pathLength - SVG | MDN</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Attribute/stroke-dasharray" target="_blank" rel="noopener noreferrer">stroke-dasharray - SVG | MDN</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/color_value/oklab" target="_blank" rel="noopener noreferrer">oklab() - CSS | MDN</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion" target="_blank" rel="noopener noreferrer">prefers-reduced-motion - CSS | MDN</a></p>

---

## Try the Live Constellation Demo

Hover over (or tap) the SVG canvas below to watch the highlighted query path ripple outward node by node. Use the controls to replay the opening draw-in sequence or toggle between the light Paper (`#F0EFEB`) and dark Ink (`#1C1C1A`) Mono Editorial `oklab` themes.

<section class="plx-lab" data-lang="en" aria-label="Interactive Plexus Constellation SVG Sandbox"><noscript>Enable JavaScript to interact with the live SVG constellation animation.</noscript></section>
<script src="/js/plexus-constellation-demo.js" defer></script>

---

## 1. Normalized SVG Line Drawing (`pathLength="1"`)

Normally, animating an SVG stroke so it appears to "draw itself" requires JavaScript (`element.getTotalLength()`) to measure the exact pixel length of every single line and circle—a tedious chore when you have 47 primitives.

The demo eliminates measurement completely by declaring `pathLength="1"` on every `<line>` and `<circle>`. That tells the browser to **normalize** each shape's perimeter to a virtual length of `1`, no matter how long the segment actually is:

```css
.kg-qe, .kg-qn {
  fill: none;
  stroke-dasharray: 1.25;
  stroke-dashoffset: 1.25;
}
.stage:hover :is(.kg-qe, .kg-qn) {
  stroke-dashoffset: 0;
}
```

### Why `1.25` instead of `1`?

Think of `stroke-dasharray` as turning a solid pen line into a single dash followed by a gap of equal length, and `stroke-dashoffset` as sliding that dash backwards off the starting point. In theory, `1` should completely hide a line normalized to `pathLength="1"`. In practice, **sub-pixel rounding, anti-aliasing, and thick stroke widths** (`stroke-width: 2.5`) can let a tiny speck of ink peek out at the endpoint when the offset is exactly `1`. Adding a 25% safety margin (`1.25`) guarantees that hidden lines are cleanly tucked out of sight before the animation begins, and fully drawn once `stroke-dashoffset` hits `0`.

---

## 2. Pure CSS Staggered Animation Orchestration

Rather than running a JavaScript timer or `requestAnimationFrame` loop to cue each line in sequence, the demo passes tiny numeric schedules directly from HTML into CSS using **CSS Custom Properties** (`--d` for delay, `--t` for draw duration, and `--i` for hover step order):

```html
<!-- Base mesh edge: starts at 240ms + 29ms, draws for 240ms -->
<line class="kg-e kg-e--fld" pathLength="1" style="--d:29;--t:240" x1="497.2" y1="104.2" x2="553.9" y2="125.7"/>
<!-- Accent node & outer halo at (486, 100): anchor point (--d:0) -->
<circle class="kg-n kg-halo" pathLength="1" style="--d:0" cx="486" cy="100" r="15"/>
<circle class="kg-n kg-n1 kg-n--acc" pathLength="1" style="--d:0" cx="486" cy="100" r="9"/>
```

CSS turns those unitless integers into milliseconds with `calc()`:

```css
.kg { animation: kg-fade 400ms var(--ease) backwards; }
.kg-n { animation: kg-draw 360ms var(--ease) calc(120ms + var(--d) * 1ms) backwards; }
.kg-halo { animation-duration: 480ms; animation-delay: calc(300ms + var(--d) * 1ms); }
.kg-e { animation: kg-draw calc(var(--t) * 1ms) var(--ease) calc(240ms + var(--d) * 1ms) backwards; }
```

Two details make this choreography feel silky rather than mechanical:

1. **`animation-fill-mode: backwards`**: While a node or edge is still waiting for its delay (`calc(240ms + var(--d) * 1ms)`), the browser applies its `from` keyframe (`stroke-dashoffset: 1.25`). Without `backwards`, every line would flash fully visible on frame 0, then abruptly disappear and redraw.
2. **Radial ripple timing**: The right-side anchor node at `(486, 100)` starts at `--d: 0`. Its halo blooms at `300ms`, neighboring edges radiate out from `--d: 29` to `--d: 185`, and the far-left tail finishes around `--d: 936`. It reads like a signal propagating across a constellation rather than a rigid slide-in.

---

## 3. Three-Layer SVG Anatomy

All 47 vector primitives live inside a single `viewBox="80 5 500 200"` (`min-x min-y width height`, giving a `5:2` aspect ratio) and are intentionally grouped into three `<g>` layers so paint order works naturally:

- **Layer 1 — Anchor Cluster (`.kg-a`)**: **7** `.kg-e--fld` field edges and **7** circles (one `.kg-halo` ring and one `.kg-n1.kg-n--acc` accent node sharing `(486, 100)`, plus one `.kg-n2` and four `.kg-n3` satellite nodes).
- **Layer 2 — Field & Relation Mesh (`.kg-f`)**: **14** edges (`10` thin `.kg-e--fld` edges at `1px` and `4` bolder `.kg-e--rel` backbone links at `1.25px`) and **12** circles (a second halo + accent pair at `(360, 64)`, one `.kg-n1`, two `.kg-n2`, and seven `.kg-n3` nodes). Combined, `.kg-a` and `.kg-f` form **21 base edges** and **19 circles** across 17 distinct coordinates.
- **Layer 3 — Hover Query Overlay (`.kg-q.kg-q--full`)**: **3** `.kg-qe` query edges (`--i:0..2`) and **4** `.kg-qn` query nodes (`--i:0..3`) stacked directly above the base mesh, tracing the four-node path `(218, 140) → (292, 104) → (360, 64) → (486, 100)`.

<figure class="mfig">
  <img src="/images/plexus-constellation-svg/fig01-constellation-layers.svg" alt="Monochrome editorial diagram decomposing the SVG constellation into three stacked layers: .kg-a anchor cluster with 7 edges and 7 circles, .kg-f field and relation mesh with 14 edges and 12 circles, and .kg-q hover query overlay with 3 edges and 4 nodes" width="600" height="860" loading="lazy" />
  <figcaption>Figure 1 — Three-layer SVG anatomy of the constellation demo (<code>viewBox="80 5 500 200"</code>). Separating base structure (<code>.kg-a</code> + <code>.kg-f</code>, 21 edges / 19 circles) from the interactive overlay (<code>.kg-q</code>, 3 edges / 4 nodes) keeps stroke highlighting crisp without mutating DOM attributes or redrawing the background mesh.</figcaption>
</figure>

---

## 4. Perceptual Color & Theme Tokens (Paper & Ink `oklab` Gradients)

Switching between the site's light **Paper** (`#F0EFEB`) canvas and dark **Ink** (`#1C1C1A`) canvas requires toggling a single `.dark` class on `:root`. Every surface, stroke, opacity, and glow pulls directly from the Mono / Editorial design tokens in `src/styles/tokens.css`:

```css
:root {
  --bg: linear-gradient(160deg in oklab, #F0EFEB 0%, #E8E7E1 100%);
  --edge: #C6C5BF; --rel: #8F8E88; --node: #4A4944; --accent: #1C1C1A;
  --halo: #B0AFA9; --path: #1C1C1A;
  --edge-o: 1; --rel-o: 1; --node-o: 1; --halo-o: 1;
  --glow: none; --ui: #65645E;
  --ease: cubic-bezier(.2,.8,.2,1);
  --ease-in: cubic-bezier(.4,0,1,1);
}
:root.dark {
  --bg: linear-gradient(120deg in oklab, #1C1C1A 0%, #262522 55%, #2E2D29 100%);
  --edge: #55554F; --rel: #8F8E88; --node: #C9C7BD; --accent: #F0EFEB;
  --halo: #B3B0A4; --path: #DCDAD2;
  --edge-o: 1; --rel-o: 1; --node-o: 1; --halo-o: 1;
  --glow: drop-shadow(0 0 5px rgba(240, 239, 235, 0.35)); --ui: #B3B0A4;
}
```

### Mapping Site Design Tokens (`src/styles/tokens.css`) to the Constellation

| Constellation Variable | Light (Paper) Site Token & Value | Dark (Ink) Site Token & Value | Visual Role |
| :--- | :--- | :--- | :--- |
| `--bg` | `--mono-paper` (`#F0EFEB`) → `--mono-bg-subtle` (`#E8E7E1`) | `--mono-dark-bg` (`#1C1C1A`) → `--mono-dark-surface` (`#262522`) → `--mono-dark-grid` (`#2E2D29`) | Canvas background gradient |
| `--edge` | `--mono-faint` (`#C6C5BF`) | `--mono-dark-faint` (`#55554F`) | Ambient field edges (`.kg-e--fld`) |
| `--rel` | `--mono-muted` (`#8F8E88`) | `--mono-dark-l5` (`#8F8E88`) | Backbone relation edges (`.kg-e--rel`) |
| `--node` | `--mono-l2` (`#4A4944`) | `--mono-dark-l3` (`#C9C7BD`) | Hollow base circles (`.kg-n`) |
| `--accent` | `--mono-ink` (`#1C1C1A`) | `--mono-dark-ink` (`#F0EFEB`) | Anchor nodes & hover query rings |
| `--halo` | `--mono-l5` (`#B0AFA9`) | `--mono-dark-l4` (`#B3B0A4`) | Outer anchor halos & keyboard focus ring |
| `--path` | `--mono-ink` (`#1C1C1A`) | `--mono-dark-l2` (`#DCDAD2`) | Highlighted hover query edges (`.kg-qe`) |
| `--ui` | `--mono-label` (`#65645E`, 5.16:1 AA) | `--mono-dark-l4` (`#B3B0A4`) | Action buttons & labels |
| `--glow` | `none` | `drop-shadow(0 0 5px rgba(240, 239, 235, 0.35))` | Stroke-contour luminescence |

*Note: For crisp on-page legibility inside the embedded live sandbox (`mfig.css`), `--edge` is slightly deepened to `#8F8E88` at `0.42` opacity and `--rel` to `#6A6963` at `0.56` opacity compared with the standalone snippet below.*

Three subtle engineering choices stand out here:

- **Why `in oklab` still matters for a monochrome / warm-neutral palette?** Classic **sRGB** (Standard Red Green Blue) gradients interpolate RGB channels numerically rather than by human-perceived lightness. Even across warm grays (`#F0EFEB → #E8E7E1` and `#1C1C1A → #262522 → #2E2D29`), **Oklab** maintains uniform perceived brightness across the ramp and avoids subtle mid-tone muddiness.
- **Hex fallback before `var(--bg)`**: Writing `background: #F0EFEB; background: var(--bg);` ensures legacy environments that do not parse `in oklab` still render the crisp Paper ground instead of falling back to harsh pure white.
- **Zero-filter light paper, subtle `drop-shadow` dark ink**: `box-shadow` draws a rectangular halo around the `<svg>` box, whereas `filter: drop-shadow(0 0 5px rgba(240, 239, 235, 0.35))` wraps only the drawn strokes and circles. Turning `--glow: none` in light Paper mode preserves print-like editorial crispness while dark Ink mode gains a restrained paper-tint glow.

---

## 5. Interactive Path Highlight & Clean Replay Mechanics

Hovering anywhere inside `.stage` activates the query path using the `:is()` selector pseudo-class:

```css
.stage:hover :is(.kg-qe, .kg-qn) { stroke-dashoffset: 0; }

/* Asymmetric enter vs exit transitions */
.kg-qe, .kg-qn {
  transition: stroke-dashoffset 160ms var(--ease-in);
}
.stage:hover .kg-qn {
  transition: stroke-dashoffset 200ms var(--ease) calc(var(--i) * 170ms);
}
.stage:hover .kg-qe {
  transition: stroke-dashoffset 200ms var(--ease-in) calc(90ms + var(--i) * 170ms);
}
```

Notice the **asymmetric rhythm**:

- **On hover enter**, each node (`--i: 0, 1, 2, 3`) rings open every `170ms`, and the connecting edge follows `90ms` after its source node (`90ms + --i * 170ms`). Your eye effortlessly reads a directional flow from left to right.
- **On hover leave**, the base rule kicks in without any delay—all 7 query primitives retract together in a snappy `160ms ease-in` snap so the canvas feels immediately responsive.

### The Two-Line Replay Trick

```js
document.getElementById('replay').onclick = function () {
  var s = document.querySelector('.kg');
  s.replaceWith(s.cloneNode(true));
};
```

In CSS, simply removing and re-adding a class inside the same event turn does not restart `@keyframes` because the browser batches style recalculations. Replacing the `<svg>` element with a deep clone via `s.replaceWith(s.cloneNode(true))` creates a fresh **DOM** (Document Object Model) subtree, guaranteeing every CSS animation restarts from `t = 0`—without forcing a manual `void s.offsetWidth` reflow hack or spawning a JS animation loop.

---

## 6. Accessibility & Motion Safety

Decorative animations can easily harm usability if they ignore vestibular sensitivity or clutter assistive technologies. This snippet handles three core **WCAG** (Web Content Accessibility Guidelines) safeguards cleanly:

- **Opt-in motion (`@media (prefers-reduced-motion: no-preference)`)**: Rather than animating by default and trying to undo animations later, *every* entrance `@keyframes` rule and hover `transition` lives inside the `no-preference` media query. Users who enable "Reduce Motion" in their OS immediately see the crisp, static constellation with full hover clarity.
- **Screen reader hygiene (`aria-hidden="true" focusable="false"`)**: Marking the decorative `<svg>` with `aria-hidden="true"` removes 47 meaningless `<line>` and `<circle>` elements from accessibility trees, while `focusable="false"` prevents legacy browsers from making the SVG a wasted Tab stop.
- **Clear keyboard focus & WCAG contrast (`:focus-visible`)**: Both action buttons use `outline: 3px solid var(--halo); outline-offset: 2px;` so keyboard navigators get an unmistakable warm-gray ink focus ring (`#B0AFA9` in Paper mode, `#B3B0A4` in Ink mode) without showing boxes on mouse clicks, while `--mono-label` (`#65645E`) achieves a **5.16:1** WCAG AA contrast ratio on the `#F0EFEB` Paper ground.

---

## 7. Decorative Plexus vs. Data-Driven Node-Link Diagram

Because both styles look similar at a glance, teams frequently reach for the wrong tool. Use this comparison before starting your next hero banner or analytics view:

<figure class="mfig">
  <img src="/images/plexus-constellation-svg/fig02-plexus-vs-network-graph.svg" alt="Monochrome editorial comparison diagram contrasting a decorative Plexus Constellation background on the left with a data-driven Node-Link Diagram Network Graph on the right across coordinates, semantics, rendering technology, and accessibility" width="600" height="760" loading="lazy" />
  <figcaption>Figure 2 — Conceptual split between a decorative <strong>Plexus / Constellation</strong> mesh (fixed aesthetic coordinates, <code>aria-hidden="true"</code>) and a data-driven <strong>Node-link Diagram / Network Graph</strong> (computed layout from real records, interactive labels, accessible descriptions).</figcaption>
</figure>

| Dimension | Plexus / Constellation / Network Mesh | Node-Link Diagram / Network Graph |
| :--- | :--- | :--- |
| **Primary Purpose** | Visual atmosphere, brand mood, hero framing | Explain real relationships, paths, or clusters |
| **Coordinates** | Hand-tuned or seeded random positions | Computed by force-directed, hierarchical, or radial layouts |
| **Data Semantics** | None (edges carry no quantitative meaning) | Meaningful (weight, direction, degree, entity type) |
| **Accessibility** | Hidden from screen readers (`aria-hidden="true"`) | Requires `role="img"`, `<title>`, keyboard focus, or data table fallback |
| **Typical Element Count** | Low (`~20–100` SVG primitives) | Medium to high (`100–50,000+` nodes & edges) |
| **Recommended Stack** | Inline **SVG + pure CSS** (or lightweight Canvas) | **D3.js**, **ECharts**, **Cytoscape.js**, **Canvas**, or **WebGL** |

---

## 8. Glossary & Acronym Quick Reference

| Term / Acronym | Plain-English Definition |
| :--- | :--- |
| **Plexus / Constellation / Network Mesh** | Decorative visual motifs made of connected dots and thin lines used purely for aesthetic atmosphere. |
| **Node-link Diagram / Network Graph** | A data visualization where circles (nodes) represent real entities and lines (edges/links) represent real relationships. |
| **SVG** | *Scalable Vector Graphics* — XML-based vector image format drawn cleanly at any zoom level or DPI. |
| **CSS** | *Cascading Style Sheets* — stylesheet language controlling layout, color, transitions, and keyframe animations. |
| **HTML** | *HyperText Markup Language* — the markup language structuring web documents and inline `<svg>` elements. |
| **DOM** | *Document Object Model* — the browser's live tree representation of HTML and SVG elements in memory. |
| **viewBox** | SVG attribute (`min-x min-y width height`) defining the internal coordinate window that scales cleanly to any viewport size. |
| **pathLength** | SVG attribute that normalizes a shape's stroke length to a custom scale (here `1`) so CSS animations work identically on every line and circle. |
| **stroke-dasharray** | SVG/CSS property defining alternating lengths of drawn dashes and empty gaps along a stroke. |
| **stroke-dashoffset** | Distance by which a dash pattern is shifted along the path; animating from `1.25` to `0` creates a line-drawing effect. |
| **oklab** | A modern perceptually uniform color space in CSS (`in oklab`) designed to blend gradients smoothly without muddy midtones, even across monochrome ramps. |
| **sRGB** | *Standard Red Green Blue* — the legacy default color space of the web, less uniform than Oklab when interpolating lightness or hues. |
| **Design Tokens** | Named, reusable visual variables (like `--mono-paper`, `--mono-ink`, and `--mono-label` in `tokens.css`) that keep colors, typography, and spacing consistent across components. |
| **Hex / Hexadecimal Color** | A base-16 CSS color notation (e.g., `#F0EFEB` or `#1C1C1A`) encoding Red, Green, and Blue intensity from `00` to `FF`. |
| **`rgba()`** | A CSS color function specifying Red, Green, Blue channels plus an **Alpha** opacity value from `0` (transparent) to `1` (opaque), e.g., `rgba(240, 239, 235, 0.35)`. |
| **cubic-bezier** | A CSS timing function defining custom acceleration curves for smooth starts and decelerated landings. |
| **`:is()`** | CSS pseudo-class that groups multiple selectors concisely (e.g., `:is(.kg-qe, .kg-qn)`). |
| **prefers-reduced-motion** | CSS media feature detecting whether the user asked their operating system to minimize non-essential motion. |
| **ARIA (`aria-hidden`)** | *Accessible Rich Internet Applications* attributes; `aria-hidden="true"` hides purely decorative graphics from screen readers. |
| **WCAG** | *Web Content Accessibility Guidelines* — international standards for accessible web interfaces. |
| **GPU / Compositor** | Graphics processing pipeline; animating `opacity` and `transform` stays cheapest, while `filter: drop-shadow` on large SVGs can add rasterization cost if overused. |
| **IIFE** | *Immediately Invoked Function Expression* — a JavaScript wrapper `(function(){ ... })()` commonly used to keep demo script variables scoped out of `window`. |

---

## 9. Minimal 3-Node Starter (Zero JS, Beginner CSS Guide)

The 47-primitive full version in Section 10 can look intimidating if you are just learning CSS. Save the **~28-line, zero-JavaScript** snippet below as `mini.html` and open it in any browser—it uses just **3 hollow circles** and **2 connecting lines** to demonstrate the exact same drawing trick:

```html
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<style>
  svg { width: 320px; background: #F0EFEB; border-radius: 12px; }
  line, circle { fill: none; stroke: #4A4944; stroke-width: 2; }

  /* 1. Hide the whole stroke in the gap, then pull it back in */
  .draw {
    stroke-dasharray: 1;   /* With pathLength="1": 1 dash, 1 gap */
    stroke-dashoffset: 1;  /* Shift by 1 so it starts completely hidden */
    animation: show 0.6s ease forwards;
    animation-delay: var(--d, 0s); /* Each element enters on its own cue */
  }
  @keyframes show { to { stroke-dashoffset: 0; } } /* Back to 0 = fully drawn */

  /* 2. Hover anywhere on the SVG to darken to ink (#1C1C1A) and thicken every line */
  svg:hover .draw { stroke: #1C1C1A; stroke-width: 3; transition: 0.25s; }
</style>

<svg viewBox="0 0 240 100">
  <!-- 3 hollow nodes -->
  <circle class="draw" pathLength="1" style="--d:0s"   cx="40"  cy="50" r="8" />
  <circle class="draw" pathLength="1" style="--d:0.3s" cx="120" cy="25" r="10" />
  <circle class="draw" pathLength="1" style="--d:0.6s" cx="200" cy="60" r="7" />

  <!-- 2 edges (endpoints pulled back by each radius so lines stop at the rim) -->
  <line class="draw" pathLength="1" style="--d:0.15s" x1="48"  y1="47" x2="110" y2="28" />
  <line class="draw" pathLength="1" style="--d:0.45s" x1="129" y1="29" x2="193" y2="57" />
</svg>
```

### 4 Bite-Sized CSS Ideas Behind This Demo

1. **`pathLength="1"` — Pretend every shape is 1 meter long.** Instead of measuring the exact pixel length of every line and circle perimeter, `pathLength="1"` normalizes them all to `1` so one CSS rule animates everything identically:

   ```css
   /* Without pathLength="1", a long line finishes late or stays half-drawn. */
   /* With pathLength="1": dash 1 + offset 1 always hides 100% of any shape. */
   .draw { stroke-dasharray: 1; stroke-dashoffset: 1; }
   ```

2. **`stroke-dasharray` + `stroke-dashoffset` — A sliding window over a dashed line.** Imagine painting a solid line of length `1` followed by an invisible gap of length `1`, then sliding the tape left until only the blank gap sits on screen:

   ```css
   stroke-dashoffset: 1;   /* 100% hidden (gap fills the whole shape) */
   stroke-dashoffset: 0.5; /* Half drawn (try this in @keyframes to see!) */
   stroke-dashoffset: 0;   /* 100% visible (solid stroke fills the shape) */
   ```

3. **`--d` CSS custom property — Numbered cue cards for a stage entrance.** Think of `--d` as giving each actor a personal stopwatch delay while they all share the exact same `.draw` animation script:

   ```html
   <!-- Change 0.3s → 1s and the middle node waits a full second to appear -->
   <circle class="draw" pathLength="1" style="--d:1s" cx="120" cy="25" r="10" />
   ```

4. **`svg:hover .draw` — When the parent gets hovered, every child reacts.** You do not need to aim your cursor at a thin 2px line; hovering anywhere inside the `<svg>` box triggers the style change on all `.draw` children inside it:

   ```css
   /* Change #1C1C1A -> #65645E (muted label) or #8F8E88 and 3 -> 4 to test hover feedback */
   svg:hover .draw { stroke: #65645E; stroke-width: 4; transition: 0.25s; }
   ```

### Want to Tweak It? Just Change These 3 Numbers

| What to Change | Where It Lives | Example Tweak |
| :--- | :--- | :--- |
| **Color** | `#4A4944` (`--mono-l2` stroke) & `#1C1C1A` (hover ink) | Swap `#F0EFEB` / `#4A4944` to `#1C1C1A` / `#C9C7BD` for dark Ink mode, or `#2563eb` for cobalt blue |
| **Speed & Order** | `0.6s` (draw duration) & `--d` (delay) | Set `0.6s` → `0.25s` for snappy motion, or widen `--d` gaps to `0.5s` |
| **Thickness & Size** | `stroke-width: 2` & circle `r` | Bump `stroke-width` to `3` for bold icons, or enlarge `r="10"` → `r="14"` |

> **Production reminder:** Once this mini version clicks, wrap the `animation` rule inside `@media (prefers-reduced-motion: no-preference)` and add `aria-hidden="true" focusable="false"` to purely decorative `<svg>` backgrounds—just like Section 10 below does.

---

## 10. Complete Copy-Pasteable Single-File Source

Save the code below as `constellation.html` and open it directly in any modern browser—zero build tools, zero npm packages, zero external assets required.

```html
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Constellation Diagram</title>
<style>
/* Colors: Mono / Editorial Paper & Ink tokens from src/styles/tokens.css */
:root {
  --bg: linear-gradient(160deg in oklab, #F0EFEB 0%, #E8E7E1 100%);
  --edge: #C6C5BF; --rel: #8F8E88; --node: #4A4944; --accent: #1C1C1A; --halo: #B0AFA9; --path: #1C1C1A;
  --edge-o: 1; --rel-o: 1; --node-o: 1; --halo-o: 1; --glow: none; --ui: #65645E;
  --ease: cubic-bezier(.2,.8,.2,1); --ease-in: cubic-bezier(.4,0,1,1);
}
:root.dark {
  --bg: linear-gradient(120deg in oklab, #1C1C1A 0%, #262522 55%, #2E2D29 100%);
  --edge: #55554F; --rel: #8F8E88; --node: #C9C7BD; --accent: #F0EFEB; --halo: #B3B0A4; --path: #DCDAD2;
  --edge-o: 1; --rel-o: 1; --node-o: 1; --halo-o: 1; --glow: drop-shadow(0 0 5px rgba(240, 239, 235, 0.35)); --ui: #B3B0A4;
}
html, body { height: 100%; margin: 0; }
body { display: grid; place-items: center; overflow: hidden; background: #F0EFEB; background: var(--bg); }
.stage { width: min(92vw, 210vh); }
.kg { display: block; width: 100%; height: auto; overflow: visible; filter: var(--glow); }

/* Edges and hollow nodes */
.kg-e { fill: none; stroke: var(--edge); stroke-opacity: var(--edge-o); stroke-width: 1; }
.kg-e--rel { stroke: var(--rel); stroke-width: 1.25; opacity: var(--rel-o); }
.kg-n { fill: none; stroke: var(--node); stroke-opacity: var(--node-o); stroke-width: 1.5; }
.kg-n1 { stroke-width: 2; }
.kg-n2 { stroke-width: 1.75; }
.kg-n--acc { stroke: var(--accent); stroke-opacity: 1; }
.kg-halo { stroke: var(--halo); stroke-opacity: var(--halo-o); stroke-width: 1; }

/* Hover highlight path, hidden at rest with a dashed gap */
.kg-qe, .kg-qn { fill: none; stroke-dasharray: 1.25; stroke-dashoffset: 1.25; }
.kg-qe { stroke: var(--path); stroke-width: 2; }
.kg-qn { stroke: var(--accent); stroke-width: 2.5; }
.stage:hover :is(.kg-qe, .kg-qn) { stroke-dashoffset: 0; }

@media (prefers-reduced-motion: no-preference) {
  /* Intro: draw outward from anchor nodes (--d = delay, --t = duration in ms) */
  .kg { animation: kg-fade 400ms var(--ease) backwards; }
  .kg-n { animation: kg-draw 360ms var(--ease) calc(120ms + var(--d) * 1ms) backwards; }
  .kg-halo { animation-duration: 480ms; animation-delay: calc(300ms + var(--d) * 1ms); }
  .kg-e { animation: kg-draw calc(var(--t) * 1ms) var(--ease) calc(240ms + var(--d) * 1ms) backwards; }
  /* Hover: nodes and edges light up in sequence every 170ms */
  .kg-qe, .kg-qn { transition: stroke-dashoffset 160ms var(--ease-in); }
  .stage:hover .kg-qn { transition: stroke-dashoffset 200ms var(--ease) calc(var(--i) * 170ms); }
  .stage:hover .kg-qe { transition: stroke-dashoffset 200ms var(--ease-in) calc(90ms + var(--i) * 170ms); }
}
@keyframes kg-draw { from { stroke-dasharray: 1.25; stroke-dashoffset: 1.25; } to { stroke-dasharray: 1.25; stroke-dashoffset: 0; } }
@keyframes kg-fade { from { opacity: 0; } }

.bar { position: fixed; right: 20px; bottom: 20px; display: flex; gap: 8px; }
.bar button { font: 14px/1 "Noto Sans TC", "Microsoft JhengHei", sans-serif; padding: 10px 14px; border: 1px solid var(--ui); border-radius: 8px; background: transparent; color: var(--ui); cursor: pointer; }
.bar button:focus-visible { outline: 3px solid var(--halo); outline-offset: 2px; }
</style>
</head>
<body>
<div class="stage">
<svg class="kg" viewBox="80 5 500 200" aria-hidden="true" focusable="false">
<g class="kg-a">
<line class="kg-e kg-e--fld" pathLength="1" style="--d:174;--t:240" x1="549.1" y1="64.4" x2="558.9" y2="121.6"/>
<line class="kg-e kg-e--fld" pathLength="1" style="--d:173;--t:240" x1="515.2" y1="33.9" x2="542.8" y2="54.1"/>
<line class="kg-e kg-e--fld" pathLength="1" style="--d:29;--t:240" x1="497.2" y1="104.2" x2="553.9" y2="125.7"/>
<line class="kg-e kg-e--fld" pathLength="1" style="--d:29;--t:240" x1="495.9" y1="93.3" x2="542.6" y2="61.6"/>
<line class="kg-e kg-e--fld" pathLength="1" style="--d:29;--t:240" x1="491.2" y1="110.8" x2="516.1" y2="161.9"/>
<line class="kg-e kg-e--fld" pathLength="1" style="--d:29;--t:240" x1="489.9" y1="88.6" x2="507.9" y2="36.1"/>
<line class="kg-e kg-e--fld" pathLength="1" style="--d:29;--t:240" x1="477" y1="92" x2="436.9" y2="56.3"/>
<circle class="kg-n kg-n3" pathLength="1" style="--d:190" cx="560" cy="128" r="3.5"/>
<circle class="kg-n kg-n3" pathLength="1" style="--d:180" cx="548" cy="58" r="3.5"/>
<circle class="kg-n kg-n2" pathLength="1" style="--d:187" cx="520" cy="170" r="6"/>
<circle class="kg-n kg-n3" pathLength="1" style="--d:178" cx="510" cy="30" r="3.5"/>
<circle class="kg-n kg-halo" pathLength="1" style="--d:0" cx="486" cy="100" r="15"/>
<circle class="kg-n kg-n1 kg-n--acc" pathLength="1" style="--d:0" cx="486" cy="100" r="9"/>
<circle class="kg-n kg-n3" pathLength="1" style="--d:173" cx="432" cy="52" r="3.5"/>
</g>
<g class="kg-f">
<line class="kg-e kg-e--fld" pathLength="1" style="--d:185;--t:240" x1="511.4" y1="172.8" x2="458.2" y2="190"/>
<line class="kg-e kg-e--rel" pathLength="1" style="--d:29;--t:240" x1="475.8" y1="106.3" x2="402.2" y2="151.7"/>
<line class="kg-e kg-e--rel" pathLength="1" style="--d:29;--t:257" x1="474.5" y1="96.7" x2="371.5" y2="67.3"/>
<line class="kg-e kg-e--fld" pathLength="1" style="--d:233;--t:240" x1="446.3" y1="188.8" x2="402.4" y2="163.9"/>
<line class="kg-e kg-e--fld" pathLength="1" style="--d:298;--t:240" x1="388.3" y1="23.3" x2="366.9" y2="54.1"/>
<line class="kg-e kg-e--fld" pathLength="1" style="--d:294;--t:240" x1="381.1" y1="162.9" x2="335.9" y2="183.3"/>
<line class="kg-e kg-e--fld" pathLength="1" style="--d:341;--t:240" x1="351.1" y1="55.9" x2="322.8" y2="30.4"/>
<line class="kg-e kg-e--fld" pathLength="1" style="--d:335;--t:240" x1="349.7" y1="70.1" x2="299.8" y2="99.4"/>
<line class="kg-e kg-e--rel" pathLength="1" style="--d:288;--t:369" x1="380.1" y1="156.8" x2="227" y2="140.9"/>
<line class="kg-e kg-e--rel" pathLength="1" style="--d:485;--t:240" x1="283.9" y1="107.9" x2="226.1" y2="136.1"/>
<line class="kg-e kg-e--fld" pathLength="1" style="--d:659;--t:240" x1="213.2" y1="132.4" x2="179.5" y2="79.5"/>
<line class="kg-e kg-e--fld" pathLength="1" style="--d:671;--t:240" x1="209.7" y1="143.5" x2="148" y2="169.5"/>
<line class="kg-e kg-e--fld" pathLength="1" style="--d:760;--t:240" x1="170.1" y1="76.8" x2="101.9" y2="109.2"/>
<line class="kg-e kg-e--fld" pathLength="1" style="--d:850;--t:240" x1="138" y1="166.8" x2="100" y2="117.2"/>
<circle class="kg-n kg-n3" pathLength="1" style="--d:235" cx="452" cy="192" r="3.5"/>
<circle class="kg-n kg-n3" pathLength="1" style="--d:299" cx="392" cy="18" r="3.5"/>
<circle class="kg-n kg-n1" pathLength="1" style="--d:265" cx="392" cy="158" r="9"/>
<circle class="kg-n kg-halo" pathLength="1" style="--d:315" cx="360" cy="64" r="15"/>
<circle class="kg-n kg-n1 kg-n--acc" pathLength="1" style="--d:315" cx="360" cy="64" r="9"/>
<circle class="kg-n kg-n3" pathLength="1" style="--d:428" cx="330" cy="186" r="3.5"/>
<circle class="kg-n kg-n3" pathLength="1" style="--d:441" cx="318" cy="26" r="3.5"/>
<circle class="kg-n kg-n2" pathLength="1" style="--d:466" cx="292" cy="104" r="6"/>
<circle class="kg-n kg-n2" pathLength="1" style="--d:650" cx="218" cy="140" r="6"/>
<circle class="kg-n kg-n3" pathLength="1" style="--d:747" cx="176" cy="74" r="3.5"/>
<circle class="kg-n kg-n3" pathLength="1" style="--d:843" cx="142" cy="172" r="3.5"/>
<circle class="kg-n kg-n3" pathLength="1" style="--d:936" cx="96" cy="112" r="3.5"/>
</g>
<g class="kg-q kg-q--full">
<line class="kg-qe" pathLength="1" style="--i:0" x1="226.1" y1="136.1" x2="283.9" y2="107.9"/>
<line class="kg-qe" pathLength="1" style="--i:1" x1="299.8" y1="99.4" x2="349.7" y2="70.1"/>
<line class="kg-qe" pathLength="1" style="--i:2" x1="371.5" y1="67.3" x2="474.5" y2="96.7"/>
<circle class="kg-qn" pathLength="1" style="--i:0" cx="218" cy="140" r="6"/>
<circle class="kg-qn" pathLength="1" style="--i:1" cx="292" cy="104" r="6"/>
<circle class="kg-qn" pathLength="1" style="--i:2" cx="360" cy="64" r="9"/>
<circle class="kg-qn" pathLength="1" style="--i:3" cx="486" cy="100" r="9"/>
</g>
</svg>
</div>
<div class="bar">
  <button type="button" id="replay">Replay</button>
  <button type="button" id="tone">Dark</button>
</div>
<script>
  document.getElementById('replay').onclick = function () { var s = document.querySelector('.kg'); s.replaceWith(s.cloneNode(true)); };
  document.getElementById('tone').onclick = function () { this.textContent = document.documentElement.classList.toggle('dark') ? 'Light' : 'Dark'; };
</script>
</body>
</html>
```

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Attribute/pathLength" target="_blank" rel="noopener noreferrer">pathLength - SVG | MDN</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Attribute/stroke-dasharray" target="_blank" rel="noopener noreferrer">stroke-dasharray - SVG | MDN</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Attribute/stroke-dashoffset" target="_blank" rel="noopener noreferrer">stroke-dashoffset - SVG | MDN</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Cascading_variables/Using_CSS_custom_properties" target="_blank" rel="noopener noreferrer">Using CSS custom properties - CSS | MDN</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/animation-fill-mode" target="_blank" rel="noopener noreferrer">animation-fill-mode - CSS | MDN</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/color_value/oklab" target="_blank" rel="noopener noreferrer">oklab() - CSS | MDN</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/filter-function/drop-shadow" target="_blank" rel="noopener noreferrer">drop-shadow() - CSS | MDN</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/easing-function/cubic-bezier" target="_blank" rel="noopener noreferrer">cubic-bezier() - CSS | MDN</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Selectors/:is" target="_blank" rel="noopener noreferrer">:is() - CSS | MDN</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Selectors/:focus-visible" target="_blank" rel="noopener noreferrer">:focus-visible - CSS | MDN</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion" target="_blank" rel="noopener noreferrer">prefers-reduced-motion - CSS | MDN</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-hidden" target="_blank" rel="noopener noreferrer">aria-hidden - ARIA | MDN</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/API/Element/replaceWith" target="_blank" rel="noopener noreferrer">Element: replaceWith() method - Web APIs | MDN</a> · <a href="https://www.w3.org/TR/WCAG22/" target="_blank" rel="noopener noreferrer">Web Content Accessibility Guidelines (WCAG) 2.2 - W3C</a></p>
