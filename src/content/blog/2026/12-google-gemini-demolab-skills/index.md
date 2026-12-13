---
title: "How Google Gemini Ships Production Demos: Inside the 3 Skills of google-gemini/demolab"
description: "A deep dive into the three official Agent Skills in google-gemini/demolab: deep-research for parallel primary-source synthesis, gemini-frontend-design for anti-template web craft, and nano-banana-parallax for 4K multi-plane 2.5D storytelling with automated WCAG pixel QA."
pubDate: 2026-12-10T23:54:08+01:00
category: "Agent Engineering"
tags: ["agent-skills", "gemini", "deep-research", "frontend-design", "nano-banana-3", "playwright"]
keywords: ["google-gemini/demolab", "Agent Skills", "SKILL.md", "Gemini Frontend Design", "Nano Banana 3", "Deep Research Agent", "Playwright QA", "Agentic AI", "AI Engineer", "Frontend AI"]
featured: false
author: "Alex Trinity"
readTime: "11 min read"
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover featuring the Google Gemini mark and the three skills of google-gemini/demolab"
---

# How Google Gemini Ships Production Demos: Inside the 3 Skills of google-gemini/demolab

When Google's Gemini team builds flagship model demos, they do not leave research rigor, visual hierarchy, or scroll-driven motion to generic prompting. Instead, they package those engineering habits into [`google-gemini/demolab`](https://github.com/google-gemini/demolab) (v1.2.0, Apache-2.0) — an open-source collection of prompts, scripts, and three composable Agent Skills: [`deep-research`](https://github.com/google-gemini/demolab/blob/main/skills/deep-research/SKILL.md), [`gemini-frontend-design`](https://github.com/google-gemini/demolab/blob/main/skills/gemini-frontend-design/SKILL.md), and [`nano-banana-parallax`](https://github.com/google-gemini/demolab/blob/main/skills/nano-banana-parallax/SKILL.md). Together, they form an end-to-end production pipeline that takes an agent from primary-source synthesis to anti-template web UI and 4K multi-plane 2.5D storytelling verified by automated Playwright pixel QA.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/google-gemini/demolab">google-gemini/demolab Repository</a> · <a href="https://github.com/google-gemini/demolab/tree/main/skills">Skills Directory</a> · <a href="https://github.com/google-gemini/demolab/blob/main/skills/deep-research/SKILL.md"><code>deep-research/SKILL.md</code></a> · <a href="https://github.com/google-gemini/demolab/blob/main/skills/gemini-frontend-design/SKILL.md"><code>gemini-frontend-design/SKILL.md</code></a> · <a href="https://github.com/google-gemini/demolab/blob/main/skills/nano-banana-parallax/SKILL.md"><code>nano-banana-parallax/SKILL.md</code></a></p>

<figure class="mfig-frame"><img src="/images/demolab-skills/official-demolab-og.avif" alt="Official GitHub OpenGraph card for google-gemini/demolab" width="1200" height="600" loading="eager" /><figcaption>FIG 01 // Official GitHub repository card for google-gemini/demolab (v1.2.0, Apache-2.0), packaging the prompts, skills, and scripts behind Gemini model demos.</figcaption></figure>

## Packaging & Multi-Platform Distribution

Rather than tying its skills to a single IDE or CLI, `google-gemini/demolab` ships v1.2.0 (`plugin.json`) with manifests for every major agent ecosystem: `.agents/plugins/marketplace.json`, `.claude-plugin/`, `.codex-plugin/`, and `.cursor-plugin/`. You can install individual skills directly into your workspace or agent harness in one command:

```bash
# Universal skills CLI
npx skills add google-gemini/demolab --skill deep-research
npx skills add google-gemini/demolab --skill gemini-frontend-design
npx skills add google-gemini/demolab --skill nano-banana-parallax

# Context7 skills installer
npx ctx7 skills install /google-gemini/demolab deep-research

# Antigravity CLI plugin installer
agy plugin install google-gemini/demolab
```

At first glance, the three skills look like unrelated utilities — one for research, one for CSS/HTML discipline, and one for 4K parallax scenes. In practice, they form a staged production pipeline where each skill hands clean, verified artifacts to the next.

<figure class="mfig-frame"><img src="/images/demolab-skills/fig01-demolab-pipeline.svg" alt="End-to-end pipeline connecting deep-research, gemini-frontend-design, and nano-banana-parallax" width="960" height="460" loading="lazy" /><figcaption>FIG 02 // How the three demolab skills form a complete demo-production pipeline: parallel primary-source research, anti-template UI engineering, and 4K 2.5D parallax execution.</figcaption></figure>

| Skill | Scope & Footprint | Core Mechanism | Measured / Enforced Gate |
| :--- | :--- | :--- | :--- |
| **`deep-research`** | `SKILL.md` (21 lines) | 5-step parallel decomposition, primary quotes, straggler cancellation | **>90%** judge preference on Gemini 4 models (blind eval) |
| **`gemini-frontend-design`** | `SKILL.md` (245 lines) | Format-first opening rules, 2-font / 3-size caps, explicit cliché ban list | **67%** preference vs. no skill; **75%** vs. third-party skills |
| **`nano-banana-parallax`** | `SKILL.md` (459 lines), `prompt-recipes.md` (138 lines), `layer_pipeline.mjs` (743 lines), `qa_capture.mjs` (358 lines) | `gemini-nano-banana-3` native RGBA layers, fixed-stage Z-sandwich, Playwright pixel QA | **WCAG** median >= 4.5:1 (body) / >= 3.0:1 (display); `bg_std <= 0.20` |

---

## 1. `deep-research`: 21 Lines That Replace Rambling Search Loops

The smallest file in the repository is [`deep-research/SKILL.md`](https://github.com/google-gemini/demolab/blob/main/skills/deep-research/SKILL.md) — just 21 lines of terse, imperative instructions. Yet according to the `demolab` `README.md`, blind evaluations on Gemini 4 models showed judges preferred outputs produced with `deep-research` **more than 90% of the time** over baseline runs.

The skill starts by scoping itself out of trivial work: it is **not** for simple lookups, single-fact questions, or quick code checks. When a task genuinely requires multi-source synthesis, it enforces a strict five-step workflow:

1. **Orient first, then decompose:** Before firing parallel searches, inspect the problem space and split it into **3–5 non-overlapping sub-questions** so subagents or search branches do not duplicate effort.
2. **Gather in parallel with a tight budget:** Dispatch those sub-questions concurrently, capping each branch at an **8–12 step budget** to prevent runaway browsing loops.
3. **Keep evidence primary:** Record exact quotes, raw tool outputs, file paths, and canonical URLs rather than paraphrased second-hand summaries.
4. **Resolve gaps and cancel stragglers:** Once most parallel branches return sufficient evidence, evaluate what is still missing, run targeted follow-ups if needed, and **cancel stragglers** instead of blocking the entire synthesis on one slow tail query.
5. **Synthesize with structural discipline:** Write in **Simplified Technical English**, lead with a **2-sentence top-line summary**, attach **inline clickable citations** directly to claims, and end with an explicit **`Unresolved`** section listing any open contradictions or missing data rather than papering over gaps.

That `Unresolved` section is the real secret. Most agents hallucinate confidence to make a report feel complete; `deep-research` treats honest gap reporting as a required deliverable.

---

## 2. `gemini-frontend-design`: Breaking Default AI-Slop Reflexes

Ask an unguided coding agent to build a web interface and it almost always falls back on the same tired tropes: warm beige with terracotta accents, or dark slate lit by neon purple gradients, paired with a `50/50` split hero, an `01 // FEATURED` eyebrow pill, a 4-column KPI strip, and seven ad-hoc font sizes. [`gemini-frontend-design/SKILL.md`](https://github.com/google-gemini/demolab/blob/main/skills/gemini-frontend-design/SKILL.md) (245 lines) replaces vague advice about "clean aesthetics" with hard structural constraints. In DemoLab's blind evaluations, users preferred pages built with this skill **67%** of the time over a no-skill baseline and **75%** of the time over popular third-party frontend design skills.

### Typography, Layout, and Motion Budgets

Instead of leaving hierarchy to guesswork, `gemini-frontend-design` sets numerical ceilings:

- **Font families:** Maximum **2 font families** per page. Use `tabular-nums` on numeric columns or metrics instead of introducing a third monospace font.
- **Scale discipline:** Maximum **3 body font sizes** below the hero, **zero text smaller than `13px`** above the fold, and prose line lengths capped at **`<= 65ch`**.
- **Format-fit opening screens:** Skip the `100vh` marketing hero entirely on blogs, news sites, documentation, dashboards, and CVs — those formats belong content-first.
- **Hero restraint:** Ban the generic `50/50` split hero template. Keep supporting hero copy to **`<= 25` words** with **1 primary CTA**.
- **Calibrated motion:** Restrict UI transitions to **`140ms–240ms`** with an ease-out curve (`cubic-bezier(0.22, 1, 0.36, 1)`), avoiding sluggish `500ms` fades or `transition: all`.

### The Explicit Ban List

Equally important is what the skill forbids by name so the model cannot rationalize decorative clutter:

- No `.eyebrow` or `.kicker` micro-labels above headings.
- No decorative chips, status pills, or tag clouds.
- No 3–4 column KPI strips padded with vanity numbers.
- No `01` / `02` / `03` numeric section prefixes.
- No fake `LIVE`, `ONLINE`, or `SCROLL` indicator cues.
- No card-in-card nesting.
- No `<br><em>` headline splits engineered for artificial contrast.
- No em-dashes or en-dashes used as decorative punctuation crutches.

By turning taste into verifiable DOM and CSS rules, `gemini-frontend-design` gives both the generating agent and a reviewing engineer an objective checklist.

---

## 3. `nano-banana-parallax`: 4K 2.5D Storytelling with Automated Pixel QA

Where `gemini-frontend-design` governs static and editorial interfaces, [`nano-banana-parallax`](https://github.com/google-gemini/demolab/blob/main/skills/nano-banana-parallax/SKILL.md) tackles full-bleed, scroll-driven 2.5D narrative experiences. It is by far the heaviest skill in `demolab`, combining a 459-line `SKILL.md`, a 138-line `references/prompt-recipes.md`, a 743-line asset processor (`scripts/layer_pipeline.mjs`), and a 358-line automated visual verifier (`scripts/qa_capture.mjs`). Running the toolchain requires **Node >= 22** alongside `@google/genai ^3.8.0`, `playwright ^1.52.0`, and `sharp ^0.35.6`.

<figure class="mfig-frame"><img src="/images/demolab-skills/fig02-parallax-qa-loop.svg" alt="3-plane Z-sandwich architecture and automated Playwright WCAG pixel-contrast QA loop in nano-banana-parallax" width="960" height="480" loading="lazy" /><figcaption>FIG 03 // Inside nano-banana-parallax: separating 4K opaque backgrounds from native RGBA cutouts via layer_pipeline.mjs, sandwiching typography in depth, and running automated WCAG contrast checks with qa_capture.mjs.</figcaption></figure>

### Native RGBA Layers and the Z-Sandwich Architecture

Traditional 2.5D web demos either rely on heavy WebGL meshes or crude CSS cutouts with visible white halos. `nano-banana-parallax` targets **`gemini-nano-banana-3`**, which generates **4K (`3840x2160`)** scenes with **native RGBA transparency** for foreground and midground cutouts across **5–6 scroll-driven scenes**.

To give typography genuine physical depth without obscuring readability, the skill uses a **Z-sandwich** layout on the cover and key beats:

1. **`z-scene` (Background):** Opaque 4K environment plate moving at the slowest parallax rate.
2. **Sandwiched Typography:** Display headlines placed *in front of* the distant background (`z-scene`) yet *behind* closer foreground/midground elements.
3. **`z-mid` / `z-near` (Foreground Cutouts):** Native RGBA transparent layers moving faster on scroll, passing cleanly across edges without blocking core legibility.

Crucially, the stage uses **`position: fixed; inset: 0;`** over an outer scroll spacer rather than `position: sticky`. The skill documents why: Chromium's HiDPI compositor hits clipping and layer-promotion limits under `position: sticky` when juggling multiple 4K textures, whereas a `fixed` viewport stage driven by scroll progress avoids those artifacts. To keep GPU memory predictable, the runtime also enforces **`<= 6` active 4K textures** at any time, culling off-screen scene assets cleanly.

### Asset Processing (`layer_pipeline.mjs`) and Pixel-Level QA (`qa_capture.mjs`)

Generating raw layers is only half the workflow. `scripts/layer_pipeline.mjs` provides a deterministic CLI pipeline to prepare and validate every asset before it hits the browser:

- `generate` and `export-base` orchestrate 4K background and cutout generation via `@google/genai`.
- `clean-rgba --bleed 12,16,14 --flip-x --split-left/--split-right` strips edge fringing, applies color-bleed padding around alpha boundaries, mirrors elements when needed, and splits wide foreground plates into left/right framing curtains.
- `inspect-alpha` verifies true alpha-channel integrity so opaque rectangles never slip in as cutouts.
- `check-contrast` pre-screens text placement regions against background luminance.

Once the page is assembled, `scripts/qa_capture.mjs` launches headless Chromium via Playwright across three viewports (**`1440x900`**, **`1366x768`**, and **`390x844`**) plus **`?reducedMotion=1`**. Instead of taking a single static screenshot, it scrubs to exact scroll seam frames — **`start-0.001`**, **`start`**, **`25%`**, **`50%`**, and **`95%`** — and samples the rendered pixels behind every text bounding box. Each frame must pass automated thresholds:

- **WCAG contrast:** Median contrast ratio **`>= 4.5:1`** for body copy and **`>= 3.0:1`** for display headings.
- **Background uniformity:** Background luminance standard deviation **`bg_std <= 0.20`** behind text blocks, catching busy texture collisions that pass average contrast checks but still ruin legibility.

---

## Why the Three Skills Work Better Together

On their own, each skill solves a narrow failure mode: `deep-research` stops shallow hallucinations, `gemini-frontend-design` stops template clichés, and `nano-banana-parallax` stops broken 4K scroll rigs. Together, they share a unified engineering philosophy: **replace subjective prompting with verifiable gates**.

1. **Shared anti-clutter discipline:** `nano-banana-parallax` inherits `gemini-frontend-design`'s typography and restraint rules — no noisy eyebrows, no badge clutter, and strict legibility budgets — so 4K visuals never turn into unreadable spectacle.
2. **Evidence-to-interface continuity:** `deep-research` outputs structured, cited claims with an honest `Unresolved` boundary, giving `gemini-frontend-design` and `nano-banana-parallax` factual narrative beats rather than filler marketing copy.
3. **Closed-loop verification:** Every stage ends with a checkable artifact — primary citations in `deep-research`, DOM/CSS constraints in `gemini-frontend-design`, and Playwright pixel-contrast telemetry in `qa_capture.mjs`.

If you are building agentic workflows that ship user-facing demos, `google-gemini/demolab` is worth studying not just for its prompts, but for how little it trusts unverified model output.

<p class="mfig-source-note"><span class="mfig-source-label">CANONICAL REFERENCES</span> <a href="https://github.com/google-gemini/demolab">google-gemini/demolab (Repository)</a> · <a href="https://github.com/google-gemini/demolab/tree/main/skills">Skills Directory</a> · <a href="https://github.com/google-gemini/demolab/blob/main/skills/deep-research/SKILL.md"><code>deep-research/SKILL.md</code></a> · <a href="https://github.com/google-gemini/demolab/blob/main/skills/gemini-frontend-design/SKILL.md"><code>gemini-frontend-design/SKILL.md</code></a> · <a href="https://github.com/google-gemini/demolab/blob/main/skills/nano-banana-parallax/SKILL.md"><code>nano-banana-parallax/SKILL.md</code></a> · <a href="https://github.com/google-gemini/demolab/blob/main/skills/nano-banana-parallax/scripts/layer_pipeline.mjs"><code>layer_pipeline.mjs</code></a> · <a href="https://github.com/google-gemini/demolab/blob/main/skills/nano-banana-parallax/scripts/qa_capture.mjs"><code>qa_capture.mjs</code></a></p>
