---
title: "Gemini Frontend Design: How One Skill Replaces AI Web Clichés with Typographic Discipline"
description: "An interactive, HTML-first walkthrough of Google Gemini's open-source gemini-frontend-design skill — complete with live Before/After hero sandboxes, a 3-size typography lab, a clutter stripper, calibrated motion demos, and a pre-delivery audit."
pubDate: 2026-11-28T19:52:22+01:00
category: "Design"
tags: ["Frontend", "Design Systems", "HTML", "CSS", "Coding Agents", "Gemini"]
keywords: ["gemini-frontend-design", "Agent Skills", "AI Coding Agents", "Typographic Discipline", "Design Systems", "Frontend Architecture", "Context Engineering", "HTML CSS Engineering", "AI Engineer", "Staff Frontend Engineer"]
featured: false
author: "Alex.Hsiao"
readTime: "12 min read"
cardImage: "./cover.webp"
cardImageAlt: "Before and after wireframe comparison contrasting a cluttered 50/50 AI landing page with a monumental full-bleed layout guided by gemini-frontend-design, alongside 67% and 75% DemoLab blind preference bars"
---

# Gemini Frontend Design: How One Skill Replaces AI Web Clichés with Typographic Discipline

Ask a coding agent to build a landing page without design direction and you can predict the output before the first token streams: warm beige background paired with rust terracotta (or dark slate with a neon purple glow), an `01 // FEATURED` eyebrow pill above a split-screen `50/50` hero, two competing buttons, a four-column KPI bar pinned to the bottom, seven ad-hoc font sizes, nested cards inside cards, and `transition: all` on every hover state.

Google's Gemini team published [`gemini-frontend-design`](https://github.com/google-gemini/demolab/blob/main/skills/gemini-frontend-design/SKILL.md) inside [google-gemini/demolab](https://github.com/google-gemini/demolab) (Apache-2.0, v1.0.0) to break those exact model reflexes. Rather than lecturing an agent about "good taste", the skill encodes concrete structural rules: **what opening screen fits the format, how many font sizes are allowed, which UI clichés to cut, how fast motion should run, and how to visually inspect the rendered result across viewports.** In DemoLab's blind evaluations, users preferred pages built with `gemini-frontend-design` **67%** of the time over no skill and **75%** of the time over popular third-party frontend design skills.

<p class="mfig-source-note"><span class="mfig-source-label">ORIGINAL SKILL</span> <a href="https://github.com/google-gemini/demolab/blob/main/skills/gemini-frontend-design/SKILL.md">github.com/google-gemini/demolab/blob/main/skills/gemini-frontend-design/SKILL.md</a> · <a href="https://github.com/google-gemini/demolab">Repository README</a></p>

Before reading the breakdown, try the first interactive HTML exhibit below. Switch between the three opening-screen modes and inspect the underlying markup.

<section class="gfd-demo" data-gfd-hero aria-labelledby="gfd-hero-title">
  <div class="gfd-head">
    <div class="gfd-head-meta">
      <span class="card-tag">LIVE EXHIBIT // 00 · OPENING SCREEN &amp; FORMAT FIT</span>
      <h3 class="gfd-title" id="gfd-hero-title">One brief, three opening architectures</h3>
      <p class="gfd-sub">Switch between the default AI reflex, a monumental full-bleed hero, and a hero-free content opening.</p>
    </div>
    <div class="gfd-seg" role="tablist" aria-label="Opening layout modes">
      <button type="button" role="tab" aria-selected="false" data-gfd-tab="cliche">AI Default</button>
      <button type="button" role="tab" aria-selected="true" data-gfd-tab="hero">Full-Bleed Hero</button>
      <button type="button" role="tab" aria-selected="false" data-gfd-tab="editorial">Content-First</button>
    </div>
  </div>
  <div class="gfd-body">
    <div class="gfd-viewport">
      <!-- Scene A: AI Default -->
      <div class="gfd-scene gfd-scene-cliche" data-gfd-scene="cliche">
        <div class="gfd-cliche-nav">
          <span class="gfd-cliche-brand">Solstice Acoustic</span>
          <div class="gfd-cliche-links"><span>Features</span><span>Specs</span><span>Pricing</span></div>
        </div>
        <div class="gfd-cliche-grid">
          <div>
            <span class="gfd-cliche-eyebrow">01 · NEXT-GEN AUDIO</span>
            <p class="gfd-cliche-h">Reimagined sound<br><em>for modern craft</em></p>
            <p class="gfd-cliche-p">Elevate your listening workflow with seamless acoustic engineering, handcrafted warmth, and an ultra-refined artisanal hardware architecture built for creators everywhere.</p>
            <div class="gfd-cliche-btns">
              <span class="gfd-cliche-btn1">Pre-order Now</span>
              <span class="gfd-cliche-btn2">Watch Film</span>
            </div>
          </div>
          <div class="gfd-cliche-media">
            <span class="gfd-cliche-badge">● LIVE PREVIEW</span>
            <span style="font-size:11px;color:#4b3d2f;font-weight:600;">50/50 Right-Column Media Box</span>
          </div>
        </div>
        <div class="gfd-cliche-kpis">
          <div><strong>2.6 kg</strong><span>Chassis Mass</span></div>
          <div><strong>98 dB</strong><span>Dynamic Range</span></div>
          <div><strong>48 hr</strong><span>Battery Life</span></div>
          <div><strong>0.01%</strong><span>Distortion</span></div>
        </div>
      </div>
      <!-- Scene B: Gemini Frontend Design Monumental Hero -->
      <div class="gfd-scene gfd-scene-hero is-active" data-gfd-scene="hero">
        <div class="gfd-hero-nav">
          <span class="gfd-hero-wordmark">Pelagic</span>
          <div class="gfd-hero-links"><span>Monitors</span><span>Acoustics</span><span>Listen</span></div>
        </div>
        <div class="gfd-hero-stage">
          <p class="gfd-hero-display">Hear the room, not the box.</p>
          <p class="gfd-hero-copy">Near-field studio monitors calibrated in anechoic chambers so mixes translate cleanly to any speaker.</p>
          <span class="gfd-hero-cta">Book a listening session</span>
          <div class="gfd-hero-workbench">
            <div class="gfd-hero-wave">
              <div class="gfd-hero-wave-label">Frequency response (38 Hz to 24 kHz)</div>
              <div class="gfd-hero-wave-val">±1.2 dB</div>
            </div>
            <div class="gfd-hero-wave">
              <div class="gfd-hero-wave-label">Phase coherence at crossover</div>
              <div class="gfd-hero-wave-val">0.4° drift</div>
            </div>
          </div>
        </div>
      </div>
      <!-- Scene C: Format-Fit Content-First -->
      <div class="gfd-scene gfd-scene-editorial" data-gfd-scene="editorial">
        <div class="gfd-ed-top">
          <span class="gfd-ed-masthead">Field Notes on Acoustics</span>
          <div class="gfd-ed-nav"><span>Reports</span><span>Measurements</span><span>Archive</span></div>
        </div>
        <div class="gfd-ed-grid">
          <div>
            <p class="gfd-ed-lead-h">Why small control rooms collapse below 80 Hz</p>
            <p class="gfd-ed-lead-p">Boundary reflections cancel the fundamental before the direct wave reaches the desk. Moving the monitors 35 cm closer to the front wall shifts the null above the crossover point.</p>
            <div class="gfd-ed-meta">Room acoustics · Updated Nov 28, 2026 · 8 min read</div>
          </div>
          <div class="gfd-ed-side">
            <div class="gfd-ed-item">
              <div class="gfd-ed-item-h">Measuring port turbulence with a single USB mic</div>
              <div class="gfd-ed-item-m">Lab method · 6 min</div>
            </div>
            <div class="gfd-ed-item">
              <div class="gfd-ed-item-h">Open-back waveguides in compact studio desks</div>
              <div class="gfd-ed-item-m">Hardware · 11 min</div>
            </div>
          </div>
        </div>
      </div>
    </div>
    <div class="gfd-diagnose" data-gfd-note="cliche" hidden>
      <strong>What went wrong:</strong> Beige-and-rust palette reflex, a cramped 50/50 split trapping the headline, an <code>01 · NEXT-GEN</code> eyebrow pill, an italic <code>&lt;br&gt;&lt;em&gt;</code> split, filler words ("reimagined", "elevate", "seamless"), two competing buttons, a fake <code>LIVE</code> badge, and a 4-column spec bar padded onto the bottom of the hero.
    </div>
    <div class="gfd-diagnose" data-gfd-note="hero">
      <strong>Why this passes:</strong> Deep marine palette drawn from the brand subject, borderless header bleeding to <code>y = 0</code> with a dominant brand wordmark, a full-width centered display headline with tight <code>0.94</code> leading, 15 words of benefit-led copy, one primary CTA, zero decorative pills, and an immediate data stage above the fold.
    </div>
    <div class="gfd-diagnose" data-gfd-note="editorial" hidden>
      <strong>Why this skips the hero:</strong> Blogs, news front pages, docs, dashboards, and utilities open directly into the masthead and live stories. Pushing articles below a <code>100vh</code> marketing banner wastes the reader's first viewport.
    </div>
    <div class="gfd-code-drawer">
      <button type="button" class="gfd-code-toggle" data-gfd-code-toggle aria-expanded="false">VIEW HTML + CSS SPECIMEN ▾</button>
      <div class="gfd-code-panel" data-gfd-code-panel hidden>
        <div data-gfd-code="cliche" hidden>
<pre><code>&lt;!-- Anti-pattern: 50/50 split + eyebrow + filler + competing CTAs + bottom KPI strip --&gt;
&lt;section class="split-hero"&gt;
  &lt;div&gt;
    &lt;span class="eyebrow-pill"&gt;01 · NEXT-GEN AUDIO&lt;/span&gt;
    &lt;h1&gt;Reimagined sound&lt;br&gt;&lt;em&gt;for modern craft&lt;/em&gt;&lt;/h1&gt;
    &lt;p&gt;Elevate your listening workflow with seamless acoustic engineering...&lt;/p&gt;
    &lt;div class="btn-row"&gt;&lt;button&gt;Pre-order Now&lt;/button&gt;&lt;button&gt;Watch Film&lt;/button&gt;&lt;/div&gt;
  &lt;/div&gt;
  &lt;div class="media-box"&gt;&lt;span class="badge"&gt;LIVE PREVIEW&lt;/span&gt;&lt;/div&gt;
&lt;/section&gt;
&lt;div class="kpi-strip-4col"&gt;...&lt;/div&gt;</code></pre>
        </div>
        <div data-gfd-code="hero">
<pre><code>&lt;!-- Recommended: borderless y=0 header, full-width display type, &lt;=25 words, 1 CTA --&gt;
&lt;section class="hero"&gt;
  &lt;header class="top-nav"&gt;
    &lt;a class="wordmark" href="/"&gt;Pelagic&lt;/a&gt;
    &lt;nav&gt;&lt;a href="#monitors"&gt;Monitors&lt;/a&gt;&lt;a href="#acoustics"&gt;Acoustics&lt;/a&gt;&lt;/nav&gt;
  &lt;/header&gt;
  &lt;h1&gt;Hear the room, not the box.&lt;/h1&gt;
  &lt;p&gt;Near-field studio monitors calibrated in anechoic chambers so mixes translate cleanly to any speaker.&lt;/p&gt;
  &lt;a class="cta" href="#listen"&gt;Book a listening session&lt;/a&gt;
&lt;/section&gt;
/* .hero h1 { font-size: clamp(3.5rem, 7.5vw, 8rem); line-height: 0.94; letter-spacing: -0.04em; } */</code></pre>
        </div>
        <div data-gfd-code="editorial" hidden>
<pre><code>&lt;!-- Recommended for blogs, docs, news &amp; workspaces: skip the 100vh hero --&gt;
&lt;header class="masthead"&gt;
  &lt;h1&gt;Field Notes on Acoustics&lt;/h1&gt;
  &lt;nav&gt;&lt;a href="/reports"&gt;Reports&lt;/a&gt;&lt;a href="/archive"&gt;Archive&lt;/a&gt;&lt;/nav&gt;
&lt;/header&gt;
&lt;main class="story-grid"&gt;
  &lt;article class="lead-story"&gt;
    &lt;h2&gt;Why small control rooms collapse below 80 Hz&lt;/h2&gt;
    &lt;p&gt;Boundary reflections cancel the fundamental before the direct wave reaches the desk.&lt;/p&gt;
  &lt;/article&gt;
&lt;/main&gt;</code></pre>
        </div>
      </div>
    </div>
  </div>
  <div class="gfd-foot">
    <span>INTERACTIVE HTML SPECIMEN · SECTIONS 1, 2 &amp; 4</span>
    <span>SOURCE: GOOGLE-GEMINI/DEMOLAB SKILL.MD</span>
  </div>
</section>

<p class="mfig-bridge">Look at how little markup is left in the passing versions. The skill is fundamentally subtractive: remove decorative chrome so proportion, typography, and real content carry the screen.</p>

<section class="mfig-lead">
  <div class="mfig-lead-head">
    <span class="card-tag">SKILL ARCHITECTURE // 00</span>
    <p class="mfig-lead-kicker">One Markdown file, five concrete constraints, and a mandatory visual critique loop.</p>
    <h3 class="mfig-lead-title">Commit to a direction. Cut the chrome. Verify the pixels.</h3>
    <p class="mfig-lead-sub">How gemini-frontend-design turns subjective design taste into auditable rules for coding agents.</p>
  </div>
  <div class="mfig-lead-grid">
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/></svg></div>
      <div class="mfig-tag">DIRECTION // SCALE</div>
      <h4>Subject-driven palette &amp; 3 sizes</h4>
      <p>Escape beige/neon clichés, lock 2 font families and 3 body sizes, and match the opening screen to the page format.</p>
      <div class="mfig-meta">SECTIONS 1–2 · TOKENS &amp; LAYOUT</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9 12l2 2 4-4"/></svg></div>
      <div class="mfig-tag">IMAGERY // ANTI-CLUTTER</div>
      <h4>Calibrated motion, zero badges</h4>
      <p>140–240 ms ease-out transitions, bespoke imagery, and a strict ban on eyebrows, decorative pills, button walls, and card cages.</p>
      <div class="mfig-meta">SECTIONS 3–4 · MOTION &amp; COPY</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg></div>
      <div class="mfig-tag">VERIFY // VIEWPORTS</div>
      <h4>Inspect rendered screenshots</h4>
      <p>Serve locally, capture desktop top, desktop scrolled, and 390×844 mobile screenshots, then fix collisions in one focused pass.</p>
      <div class="mfig-meta">SECTION 5 · VISUAL CRITIQUE</div>
    </div>
  </div>
  <div class="mfig-lead-flow mfig-scroll">
    <svg class="mfig-svg" viewBox="0 0 840 192" role="img" aria-labelledby="gfd-eval-title gfd-eval-desc">
      <title id="gfd-eval-title">Gemini Frontend Design blind evaluation preference rates</title>
      <desc id="gfd-eval-desc">Horizontal bar chart comparing blind user preference for gemini-frontend-design: 67% preferred over no skill, and 75% preferred over popular third-party frontend design skills, plotted on a 0 to 100 percent scale.</desc>
      <text x="24" y="18" class="f" font-size="7.5" letter-spacing="1.2">BLIND EVALUATION PREFERENCE · 0 TO 100% NON-BROKEN AXIS</text>
      <text x="816" y="18" class="f" font-size="7.5" text-anchor="end" letter-spacing="1">DEMOLAB BENCHMARK</text>
      <line x1="24" y1="26" x2="816" y2="26" class="rule"/>
      <!-- Vertical hairline grid ticks: x=260 (0%) to x=760 (100%) => 5px per 1% -->
      <line x1="260" y1="40" x2="260" y2="146" class="rule"/>
      <line x1="385" y1="40" x2="385" y2="146" class="dash"/>
      <line x1="510" y1="40" x2="510" y2="146" class="dash"/>
      <line x1="635" y1="40" x2="635" y2="146" class="dash"/>
      <line x1="760" y1="40" x2="760" y2="146" class="rule-soft"/>
      <!-- Row 1: vs No Skill (67% -> 335px) -->
      <text x="24" y="70" class="t" font-size="10.5" font-weight="700">vs. No frontend skill</text>
      <text x="24" y="84" class="m" font-size="7.5">Gemini 4 baseline prompt</text>
      <rect x="260" y="56" width="500" height="22" fill="#E4E3DC"/>
      <rect x="260" y="56" width="335" height="22" fill="#4A4944"/>
      <text x="605" y="71" class="t mono" font-size="11" font-weight="800">67%</text>
      <!-- Row 2: vs Third-Party Skills (75% -> 375px, Hero darkest bar) -->
      <text x="24" y="120" class="t" font-size="10.5" font-weight="700">vs. 3rd-party frontend skills</text>
      <text x="24" y="134" class="m" font-size="7.5">Popular external skill baselines</text>
      <rect x="260" y="106" width="500" height="22" fill="#E4E3DC"/>
      <rect x="260" y="106" width="375" height="22" fill="#1C1C1A"/>
      <circle cx="635" cy="117" r="4.6" fill="#1C1C1A"/>
      <circle cx="635" cy="117" r="8.2" fill="none" stroke="#1C1C1A" stroke-width="1"/>
      <text x="652" y="121" class="t mono" font-size="11" font-weight="800">75%</text>
      <!-- Axis labels -->
      <text x="260" y="160" class="f" font-size="7.2" text-anchor="middle">0%</text>
      <text x="385" y="160" class="f" font-size="7.2" text-anchor="middle">25%</text>
      <text x="510" y="160" class="f" font-size="7.2" text-anchor="middle">50% PARITY</text>
      <text x="635" y="160" class="f" font-size="7.2" text-anchor="middle">75%</text>
      <text x="760" y="160" class="f" font-size="7.2" text-anchor="middle">100%</text>
      <text x="420" y="182" class="f" font-size="6.8" text-anchor="middle" letter-spacing="0.6">HORIZONTAL BAR · SOLID INK = HIGHER WIN RATE · SOURCE: GOOGLE-GEMINI/DEMOLAB README</text>
    </svg>
  </div>
  <p class="mfig-lead-note"><b>Why a model-specific skill matters:</b> Every model family has its own default visual habits. <code>gemini-frontend-design</code> explicitly names and counteracts those habits instead of repeating vague advice like "make it clean and modern."</p>
</section>

## 1. Visual Direction & Strict 3-Size Typography

The first section of `SKILL.md` attacks two habits simultaneously: **color clichés** and **font-size creep**.

On color, it explicitly calls out the twin defaults LLMs reach for automatically: warm beige/cream with rust-terracotta (triggered whenever a prompt mentions "craft", "artisanal", "food", or "warm") and dark slate with neon purple glow. Unless the brief asks for them, the skill pushes you to pull palette and surface contrast from the subject's real materials: deep roast, forest, ink, or marine darks; cool architectural stone or silver; sunlit pastels; or crisp gallery light. Define clean `:root` tokens for page background, subtle secondary surface, primary text, WCAG AA (`4.5:1`) muted text, and **one deliberate accent**.

On typography, the rule is unusually crisp and enforceable:

- **At most 2 font families** across the entire project (1 versatile sans across weights, or a purposeful 2-font pairing). Never load a 3rd monospace font just for prices, timers, or counters — use `font-variant-numeric: tabular-nums` on the body font unless building a code or terminal tool.
- **At most 3 font sizes in the body** (`--text-heading`, `--text-body`, `--text-sm`). Differentiate `<h3>`, buttons, and labels using **weight, family, and color** instead of inventing intermediate `20px–24px` steps.
- **Above-the-fold freedom**: The primary hero `<h1>` and navbar brand wordmark are exempt from the 3-size limit so they can carry architectural scale — while **zero `< 13px` (`0.8125rem`) text** is allowed above the fold.
- **Uniform prose & lists**: Keep consecutive paragraphs and bullet/numbered lists at the exact same body scale (no oversized `.lead` paragraph above tiny bullet points), constrain line length to `<= 65ch`, and use **sentence case** for UI labels and table headers.

Test the difference live below. Toggle **Strict 3-Size** versus **Unconstrained AI (7 Sizes)**, switch on **Inspect sizes**, and watch the live-updating figures in the table.

<section class="gfd-demo" data-gfd-type aria-labelledby="gfd-type-title">
  <div class="gfd-head">
    <div class="gfd-head-meta">
      <span class="card-tag">LIVE EXHIBIT // 01 · 3-SIZE TYPOGRAPHY &amp; TABULAR-NUMS</span>
      <h3 class="gfd-title" id="gfd-type-title">Hierarchy from weight and color, not seven font sizes</h3>
      <p class="gfd-sub">Watch how numbers stay locked in vertical alignment without importing a 3rd monospace font.</p>
    </div>
    <div class="gfd-seg" role="tablist" aria-label="Typography discipline mode">
      <button type="button" role="tab" aria-selected="true" data-gfd-type-mode="strict">Strict 3-Size</button>
      <button type="button" role="tab" aria-selected="false" data-gfd-type-mode="chaotic">Unconstrained (7 Sizes)</button>
    </div>
  </div>
  <div class="gfd-body">
    <div class="gfd-type-bar">
      <label class="gfd-switch">
        <input type="checkbox" data-gfd-inspect />
        <span class="gfd-track" aria-hidden="true"></span>
        <span>Inspect computed sizes</span>
      </label>
    </div>
    <div class="gfd-type-sheet" data-gfd-type-sheet data-mode="strict" data-inspect="false">
      <p class="gfd-ts-h2">Regional transit capacity <span class="gfd-size-pill">--text-heading · 24px</span></p>
      <p class="gfd-ts-lead">Commuter rail timetables run on 12-minute headways across all coastal corridors during weekday peaks, keeping platform crowding predictable. <span class="gfd-size-pill">--text-body · 15px</span></p>
      <p class="gfd-ts-h3">Operational priorities <span class="gfd-size-pill">--text-body · 15px · 700</span></p>
      <ul class="gfd-ts-list">
        <li>Synchronize feeder bus departures within four minutes of rail arrivals. <span class="gfd-size-pill">--text-body · 15px</span></li>
        <li>Keep live delay counters readable at arm's length without horizontal jump.</li>
      </ul>
      <table class="gfd-ts-table">
        <thead>
          <tr>
            <th>Corridor <span class="gfd-size-pill">--text-sm · 13px</span></th>
            <th class="gfd-ts-num">Riders / hr</th>
            <th class="gfd-ts-num">Load index</th>
            <th class="gfd-ts-num">On-time</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>North Harbor Line</td>
            <td class="gfd-ts-num" data-gfd-tick>1,118.40</td>
            <td class="gfd-ts-num" data-gfd-tick>42.11</td>
            <td class="gfd-ts-num" data-gfd-tick>98.1%</td>
          </tr>
        </tbody>
      </table>
    </div>
    <div class="gfd-type-tally">
      <div class="gfd-tally-cell">
        <div class="gfd-tally-k">BODY FONT SIZES</div>
        <div class="gfd-tally-v" data-gfd-out="sizes">3</div>
      </div>
      <div class="gfd-tally-cell">
        <div class="gfd-tally-k">FONT FAMILIES</div>
        <div class="gfd-tally-v" data-gfd-out="fonts">1</div>
      </div>
      <div class="gfd-tally-cell">
        <div class="gfd-tally-k">COLUMN JITTER</div>
        <div class="gfd-tally-v" data-gfd-out="jitter" data-strict-label="0 px (tabular-nums)" data-chaotic-label="3rd mono font">0 px (tabular-nums)</div>
      </div>
    </div>
  </div>
  <div class="gfd-foot">
    <span>INTERACTIVE TYPOGRAPHY SPECIMEN · SECTION 1</span>
    <span>MAX 2 FAMILIES · MAX 3 BODY SIZES · &lt;= 65CH MEASURE</span>
  </div>
</section>

Here is the minimal CSS token scaffold that enforces those rules from line one:

```css
:root {
  /* Purposeful subject palette (example: crisp architectural stone) */
  --bg: #f7f7f5;
  --surface: #eeede9;
  --text: #15171a;
  --muted: #525861;        /* >= 4.5:1 WCAG AA contrast on --bg */
  --accent: #1d4ed8;       /* One deliberate accent */

  /* Strict 3-size body scale (hero H1 & navbar wordmark exempt) */
  --text-heading: 1.5rem;  /* 24px: section h2 */
  --text-body: 0.9375rem;  /* 15px: h3 (bold), paragraphs, lists, buttons */
  --text-sm: 0.8125rem;    /* 13px: table headers, captions, helper text */
}

p, li {
  font-size: var(--text-body);
  max-width: 65ch;
}

.metric, td.numeric {
  font-variant-numeric: tabular-nums; /* Aligns digits without a 3rd monospace font */
}
```

## 2. Match the Opening Screen to the Format

Section 2 draws a sharp line between **immediacy formats** and **hero-earned formats**, then banishes the generic `50/50` split hero.

| Format | Opening screen rule | What carries the first viewport |
| :--- | :--- | :--- |
| **Blogs, news, docs, dashboards, directories, utility tools, CVs** | **Skip the hero banner completely.** Never push content below a `100vh` marketing cover. | Bold masthead proportion, crisp grid tension, live controls, or lead article. |
| **Brands, products, storefronts, events, portfolios, long-form stories** | **Earn a bold, non-split hero** bleeding cleanly to `y = 0` behind a borderless header. | Monumental display `<h1>` (`clamp(3.5rem, 7.5vw, 8rem)`, leading `0.9–1.0`), `<= 25` words, and one clear primary CTA. |

Instead of locking every product page into a left-column-text / right-column-box `50/50` split, the skill suggests four spatial directions to adapt or combine:

1. **Centered monumental headline + wide interactive stage**: Display `<h1>` spanning `70%–92%` of the viewport (optionally embedding an inline visual token between words), paired with an `80%–100%` interactive preview visible above the fold.
2. **Full-bleed photographic or living-canvas takeover**: Edge-to-edge (`100dvh`) photography or interactive canvas from `top: 0`, placing display type and CTA in a clean, high-contrast clearing.
3. **Layered depth & foreground occlusion**: Ultra-wide display lettering running *behind* a central cutout subject via `z-index`, anchoring the CTA along the lower horizon.
4. **Wall-to-wall poster or corner-to-corner choreography**: Tightly stacked poster typography across bold color-blocking, painterly top-edge gradients, or diagonal corner-to-corner tension.

Just as important: **sustain that ambition below the fold.** Do not design a cinematic opening screen only to drop into generic three-column bordered card rows in section two. Vary pacing with full-bleed stages, asymmetric editorial splits, interactive tools, and quiet reading bands.

## 3. Art-Directed Imagery & Calibrated Motion

Section 3 sets pragmatic rules for visuals and transitions:

- **Imagery**: Skip decorative stock photos inside dense workspaces where they fight controls. When imagery earns its place, generate **one unique visual per item** matched to the container's aspect ratio (`16:9`, `4:5`, `3:2`, `1:1`), saved at project-relative paths (never guessed external URLs or machine-local paths), and composed with clean figure-ground contrast so overlaid text passes WCAG AA without a muddy full-screen dark scrim.
- **Scroll choreography**: Only add pinned stages or scroll-linked reveals (`animation-timeline` / `requestAnimationFrame`) where they clarify a story; keep utility tools, feeds, docs, and sidebars strictly native.
- **Micro-transitions**: Keep interactive transitions brisk (**`140ms–240ms`**), use smooth ease-out (`cubic-bezier(0.22, 1, 0.36, 1)`), animate GPU-friendly properties (`transform`, `opacity`, `clip-path`), **never write `transition: all`**, cut idle bobbing loops, and always honor `@media (prefers-reduced-motion: reduce)`.

Hover or click both cards below to feel the contrast between sluggish `ease-in` + idle bobbing and calibrated `180ms` ease-out, then toggle the reduced-motion switch.

<section class="gfd-demo" data-gfd-motion data-reduced="false" aria-labelledby="gfd-motion-title">
  <div class="gfd-head">
    <div class="gfd-head-meta">
      <span class="card-tag">LIVE EXHIBIT // 02 · CALIBRATED MOTION</span>
      <h3 class="gfd-title" id="gfd-motion-title">180 ms ease-out versus sluggish idle bobbing</h3>
      <p class="gfd-sub">Hover or click each stage. Flip the switch to verify prefers-reduced-motion behavior.</p>
    </div>
    <label class="gfd-switch">
      <input type="checkbox" data-gfd-reduce />
      <span class="gfd-track" aria-hidden="true"></span>
      <span>Simulate reduced motion</span>
    </label>
  </div>
  <div class="gfd-body">
    <div class="gfd-motion-grid">
      <div class="gfd-motion-box">
        <div class="gfd-motion-label">AVOID · 620MS EASE-IN · TRANSITION: ALL · IDLE BOB</div>
        <div class="gfd-motion-stage" data-gfd-stage tabindex="0" role="button" aria-label="Trigger sluggish motion example">
          <div class="gfd-motion-card gfd-motion-card--bad">
            <strong style="display:block;font-size:12.5px;color:var(--mono-ink);">Floating idle card</strong>
            <span style="font-size:11px;color:var(--mono-label);">Hesitates on entry, drifts while idle.</span>
          </div>
        </div>
      </div>
      <div class="gfd-motion-box">
        <div class="gfd-motion-label">TARGET · 180MS CUBIC-BEZIER(0.22, 1, 0.36, 1) · EXPLICIT PROPS</div>
        <div class="gfd-motion-stage" data-gfd-stage tabindex="0" role="button" aria-label="Trigger calibrated motion example">
          <div class="gfd-motion-card gfd-motion-card--good">
            <strong style="display:block;font-size:12.5px;color:var(--mono-ink);">Calibrated response</strong>
            <span style="font-size:11px;color:var(--mono-label);">Fast start, crisp stop, completely still at rest.</span>
          </div>
        </div>
      </div>
    </div>
  </div>
  <div class="gfd-foot">
    <span>INTERACTIVE MOTION LAB · SECTION 3</span>
    <span>NEVER TRANSITION: ALL · HONOR PREFERS-REDUCED-MOTION</span>
  </div>
</section>

```css
.interactive-card {
  /* Explicit properties only — never transition: all */
  transition:
    transform 180ms cubic-bezier(0.22, 1, 0.36, 1),
    opacity 180ms cubic-bezier(0.22, 1, 0.36, 1),
    border-color 180ms cubic-bezier(0.22, 1, 0.36, 1);
}

@media (prefers-reduced-motion: reduce) {
  .interactive-card {
    transition-duration: 0.01ms;
    animation: none;
  }
}
```

## 4. UI & Copy Patterns to Avoid

Section 4 is the sharpest editorial scalpel in the entire skill. Every item corresponds to a real tell that gives away unguided LLM frontends:

1. **No pre-heading eyebrows, decorative chips, or hero spec strips**: Start sections directly with `<h1>` or `<h2>`. Reserve bordered pills and capsules for interactive controls or genuine semantic status cells inside data tables.
2. **No button walls or nested card cages**: Give marketing and content sections **at most one primary CTA button**. For modes, filters, or sizes, use a connected segmented toggle, tabs, radios, switches, or `<select>` — not a cluster of separate bordered buttons. Group related regions with whitespace, `1px` dividers, or subtle surface tint instead of bordered boxes nested inside bordered boxes.
3. **No decorative numbering or fake telemetry**: Cut `01`, `02`, `[ 01 / 04 ]`, and Roman numerals unless steps are a real sequence; drop synthetic `LIVE` dots, `SCROLL` cues, and rotated edge text.
4. **Direct, benefit-led copy**: Cut manifestos, filler words (*"seamless"*, *"elevate"*, *"reimagined"*), and stacked adjectives. Lead headings with user benefits (`"Lightweight shell"`, not `"2.6 kg Cabin Mass"`), keep headlines whole without `<br><em>` italic splits, and avoid em-dashes or spaced en-dashes in generated UI copy.

Flip the five switches in the **Interactive Clutter Stripper** below to remove each anti-pattern one by one from the same HTML component.

<section class="gfd-demo" data-gfd-strip aria-labelledby="gfd-strip-title">
  <div class="gfd-head">
    <div class="gfd-head-meta">
      <span class="card-tag">LIVE EXHIBIT // 03 · INTERACTIVE CLUTTER STRIPPER</span>
      <h3 class="gfd-title" id="gfd-strip-title">Strip five AI clichés from one component</h3>
      <p class="gfd-sub">Toggle each rule individually — or apply all five — and watch signal replace chrome.</p>
    </div>
    <button type="button" class="gfd-code-toggle" data-gfd-strip-all data-clean-label="APPLY ALL 5 RULES" data-reset-label="RESET TO CLUTTERED">APPLY ALL 5 RULES</button>
  </div>
  <div class="gfd-body">
    <div class="gfd-strip-grid">
      <div class="gfd-switches">
        <label class="gfd-switch-card">
          <input type="checkbox" data-gfd-rule="eyebrow" />
          <div>
            <strong>1. Remove eyebrow, fake <code>01</code> &amp; <code>LIVE</code> dot</strong>
            <span>Start the section directly with the heading.</span>
          </div>
        </label>
        <label class="gfd-switch-card">
          <input type="checkbox" data-gfd-rule="chips" />
          <div>
            <strong>2. Remove decorative non-interactive chips</strong>
            <span>Replace pill badges with plain typographic hierarchy.</span>
          </div>
        </label>
        <label class="gfd-switch-card">
          <input type="checkbox" data-gfd-rule="cages" />
          <div>
            <strong>3. Flatten nested card-in-card cages</strong>
            <span>Use whitespace and 1px dividers instead of double borders.</span>
          </div>
        </label>
        <label class="gfd-switch-card">
          <input type="checkbox" data-gfd-rule="wall" />
          <div>
            <strong>4. Replace button wall &amp; secondary CTA</strong>
            <span>Use one connected segmented control + one primary CTA.</span>
          </div>
        </label>
        <label class="gfd-switch-card">
          <input type="checkbox" data-gfd-rule="copy" />
          <div>
            <strong>5. Rewrite spec/filler copy to benefits</strong>
            <span>Drop <code>&lt;br&gt;&lt;em&gt;</code> splits, filler adjectives, and em-dashes.</span>
          </div>
        </label>
      </div>
      <div class="gfd-specimen" data-gfd-specimen data-strip-eyebrow="false" data-strip-chips="false" data-strip-cages="false" data-strip-wall="false" data-strip-copy="false">
        <div class="gfd-sp-eyebrow">
          <span class="gfd-sp-live-dot" aria-hidden="true"></span>
          <span>01 / 04 · LIVE HARDWARE SPEC</span>
        </div>
        <h4 class="gfd-sp-h" data-gfd-sp-title data-dirty="256 GB RAM Tier<br><em>Reimagined for Seamless AI</em>" data-clean="Run large local models with zero cloud wait">256 GB RAM Tier<br><em>Reimagined for Seamless AI</em></h4>
        <div class="gfd-sp-chips">
          <span class="gfd-sp-chip">FLAGSHIP</span>
          <span class="gfd-sp-chip">SILENT COOLING</span>
          <span class="gfd-sp-chip">PRO GRADE</span>
        </div>
        <p class="gfd-sp-copy" data-gfd-sp-copy data-dirty="Elevate your next-generation workflow — a hyper-crafted, ultra-quiet workstation engineered for seamless developer excellence." data-clean="Load 70B-parameter weights straight into unified memory and keep fan noise below a quiet library.">Elevate your next-generation workflow — a hyper-crafted, ultra-quiet workstation engineered for seamless developer excellence.</p>
        <div class="gfd-sp-cage">
          <div class="gfd-sp-cage-inner">
            <div style="font-size:12px;font-weight:600;color:#17191c;">Memory configuration</div>
            <div class="gfd-sp-wall" data-gfd-tier-group>
              <button type="button">64 GB</button>
              <button type="button" class="is-on">128 GB</button>
              <button type="button">256 GB</button>
              <button type="button">512 GB</button>
            </div>
            <div class="gfd-sp-clean-seg" role="group" aria-label="Memory configuration" data-gfd-tier-group>
              <button type="button">64 GB</button>
              <button type="button" class="is-on">128 GB</button>
              <button type="button">256 GB</button>
              <button type="button">512 GB</button>
            </div>
          </div>
        </div>
        <div class="gfd-sp-actions">
          <button type="button" class="gfd-sp-cta">Configure workstation</button>
          <button type="button" class="gfd-sp-ghost">Download spec sheet</button>
        </div>
      </div>
    </div>
  </div>
  <div class="gfd-foot">
    <span>CLUTTER RULES APPLIED: <strong data-gfd-strip-score>0 / 5</strong></span>
    <span>SECTION 4 · ANTI-CLUTTER &amp; BENEFIT-LED COPY</span>
  </div>
</section>

## 5. Pre-Delivery Checklist & Full-Page Visual Critique

The final section turns the skill from a one-shot prompt into a **verification loop**. Before declaring a task complete, the agent audits its HTML, CSS, and copy against four explicit criteria, then runs the local dev server to capture and visually inspect **three views**:

1. **Desktop opening viewport** (single-line navigation, clean `y = 0` bleed or content-first grid, zero `< 13px` text).
2. **Scrolled below-the-fold desktop sections** (clean scrolled header separation, sustained visual ambition all the way to the footer, 3-size body discipline intact).
3. **Mobile `390×844` viewport** (zero horizontal overflow, zero clipped display words, clean stacking).

Use the interactive checklist below as a quick pre-ship gate on your own frontend builds.

<section class="gfd-demo" data-gfd-audit aria-labelledby="gfd-audit-title">
  <div class="gfd-head">
    <div class="gfd-head-meta">
      <span class="card-tag">LIVE EXHIBIT // 04 · PRE-DELIVERY AUDIT</span>
      <h3 class="gfd-title" id="gfd-audit-title">Eight gates before shipping a page</h3>
      <p class="gfd-sub">Mirrors Section 5 of SKILL.md across code hygiene and rendered viewport inspection.</p>
    </div>
  </div>
  <div class="gfd-body">
    <div class="gfd-audit-bar">
      <div class="gfd-audit-track"><div class="gfd-audit-fill" data-gfd-audit-fill></div></div>
      <span class="gfd-audit-score" data-gfd-audit-score>0 / 8</span>
    </div>
    <div class="gfd-audit-list">
      <label class="gfd-audit-item"><input type="checkbox" /><span><strong>Opening format fit:</strong> Content/workspace pages skip the hero; hero-led pages bleed to <code>y = 0</code> with &lt;= 25 words and 1 CTA.</span></label>
      <label class="gfd-audit-item"><input type="checkbox" /><span><strong>Typography discipline:</strong> &lt;= 2 font families, &lt;= 3 body sizes, <code>tabular-nums</code>, sentence-case labels, no &lt; 13px text above the fold.</span></label>
      <label class="gfd-audit-item"><input type="checkbox" /><span><strong>Zero decorative clutter:</strong> No eyebrows, non-interactive chips, fake <code>01</code>/<code>LIVE</code> cues, button walls, or nested card cages.</span></label>
      <label class="gfd-audit-item"><input type="checkbox" /><span><strong>Copy &amp; transitions:</strong> Benefit-led whole headlines, no em-dashes in UI copy, explicit transition properties, reduced-motion support.</span></label>
      <label class="gfd-audit-item"><input type="checkbox" /><span><strong>Desktop opening capture:</strong> Single-line nav, dominant brand wordmark, zero text/visual collisions.</span></label>
      <label class="gfd-audit-item"><input type="checkbox" /><span><strong>Desktop scrolled capture:</strong> Clean scrolled header separation and sustained visual craft to the footer.</span></label>
      <label class="gfd-audit-item"><input type="checkbox" /><span><strong>Mobile 390×844 capture:</strong> Zero horizontal overflow and zero clipped display typography.</span></label>
      <label class="gfd-audit-item"><input type="checkbox" /><span><strong>Single focused fix pass:</strong> Every visual defect spotted in screenshots resolved before delivery.</span></label>
    </div>
  </div>
  <div class="gfd-foot">
    <span>INTERACTIVE SHIP GATE · SECTION 5</span>
    <span>DESKTOP TOP · DESKTOP SCROLLED · MOBILE 390×844</span>
  </div>
</section>

## Installing the Skill — And Coexisting with an Existing Design System

Because `gemini-frontend-design` follows the open [Agent Skills](https://agentskills.io/) specification, you can install it directly from `google-gemini/demolab` into your agent toolchain:

```sh
# Vercel skills CLI
npx skills add google-gemini/demolab --skill gemini-frontend-design

# Context7 skills CLI
npx ctx7 skills install /google-gemini/demolab gemini-frontend-design

# Antigravity (AGY CLI)
agy plugin install https://github.com/google-gemini/demolab
```

One detail in Section 1 deserves special attention if you maintain an established product or publication:

> *"In an existing codebase, respect its established framework and design tokens."*  
> *"Honor explicit style requests; otherwise derive the aesthetic from the subject."*

Look at this very page. **DEV ARTISAN // JOURNAL** uses its own mono editorial design system (`alex-trinity-block-style`), which intentionally uses uppercase monospace catalog headers, `0.7px` hairline frames, and numbered exhibit labels. Notice how `gemini-frontend-design` does **not** tell an agent to steamroll an existing visual language. Its sharpest rules shine on greenfield sites, product pages, redesigns, and interactive prototypes — while its layout discipline, `tabular-nums`, explicit CSS transitions, connected segmented controls, and multi-viewport visual critique improve *every* codebase immediately.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCE</span> <a href="https://github.com/google-gemini/demolab/blob/main/skills/gemini-frontend-design/SKILL.md">google-gemini/demolab — skills/gemini-frontend-design/SKILL.md (v1.0.0, Apache-2.0)</a> and <a href="https://github.com/google-gemini/demolab">DemoLab README</a>.</p>

<script src="/js/gemini-frontend-design-demo.js" defer></script>
