---
title: "Claude Opus 5.6 and Claude Sonnet 5.6: Full Specs, Benchmarks, Pricing, and CB-2 Safeguards"
description: "Anthropic launches Claude Opus 5.6 and Sonnet 5.6: $4/$20 and $2/$10 pricing, 1M context, always-on thinking, all 11 benchmarks, alignment, and CB-2 safeguards."
pubDate: 2026-12-22T16:02:00+01:00
category: "AI Models"
featured: false
author: "Alex Trinity"
readTime: "10 min read"
cardImage: "./cover.webp"
cardImageAlt: "Official Anthropic launch artwork for Claude Opus 5.6 and Claude Sonnet 5.6"
tags: ["Claude Opus 5.6", "Claude Sonnet 5.6", "Anthropic", "AI Models", "Benchmarks", "AI Safety", "RSP CB-2", "Reasoning Models", "Computer Use"]
keywords: ["Claude Opus 5.6", "Claude Sonnet 5.6", "claude-opus-5-6", "claude-sonnet-5-6", "Anthropic December 21 2026", "Introducing Claude Opus 5.6 and Claude Sonnet 5.6", "FrontierCode 2.0", "Terminal-Bench 4.1", "Terminal-Bench-Science 0.1", "Harvey LAB 2.0", "AA Intelligence Index v5.1", "AutomationBench 1.5", "HealthBench Professional", "BenchCAD 2.1", "RoboDojo Sim", "CVE Rediscovery", "always-on thinking", "RSP CB-2", "Enterprise Frontier Safeguards", "Claude 3D Builds", "Claude Duet"]
---

# Claude Opus 5.6 and Claude Sonnet 5.6: Full Specs, Benchmarks, Pricing, and CB-2 Safeguards

On **December 21, 2026**, Anthropic released **Claude Opus 5.6** (`claude-opus-5-6`) and **Claude Sonnet 5.6** (`claude-sonnet-5-6`), billed as more thorough and more perceptive models for the work teams do most. Both models keep standard API pricing unchanged from their 5.5 predecessors (`$4/$20` and `$2/$10` per million tokens), pair a **1M-token context window** with **128K max output tokens**, make **thinking always-on** across five effort levels, and introduce **Claude 3D Builds** alongside rollout to **Claude Duet** — while tightening alignment and deploying **RSP CB-2** safeguards.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCE</span> <a href="https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6" target="_blank" rel="noopener noreferrer">Introducing Claude Opus 5.6 and Claude Sonnet 5.6</a> · <a href="https://www.anthropic.com/document/claude-opus-5-6-sonnet-5-6-system-card" target="_blank" rel="noopener noreferrer">Claude Opus 5.6 &amp; Sonnet 5.6 System Card</a> · <a href="https://platform.claude.com/docs/en/models/overview" target="_blank" rel="noopener noreferrer">Models Overview</a> · <a href="https://platform.claude.com/docs/en/models/sonnet-5-6/migration-guide" target="_blank" rel="noopener noreferrer">Sonnet 5.6 Migration Guide</a> — All primary URLs verified HTTP 200 on December 22, 2026.</p>

---

## 1. Specs, API Identifiers, Pricing & Rollout

Both models share the same core capacity envelope (`1,000,000` input tokens, `128,000` max output tokens, **October 2026** knowledge cutoff) and ship across the **Claude Platform API**, **AWS (Bedrock)**, **Google Cloud (Vertex AI)**, **Microsoft Foundry**, and Claude apps. The key architectural change is **always-on thinking**: reasoning cannot be disabled via the API (doing so returns an error), and callers choose among five effort levels (`Low`, `Medium`, `High`, `Xhigh`, `Max`) with both preserved and summarized thinking supported.

<figure class="mfig"><img src="/images/claude-opus-5-6-sonnet-5-6/fig01-pricing-and-specs.svg" alt="Comparison chart of Claude Opus 5.6 and Claude Sonnet 5.6 API pricing, context window, max output tokens, knowledge cutoff, and thinking effort levels" width="960" height="460" loading="eager" /><figcaption>FIG 01 // Core specifications and standard API pricing for Claude Opus 5.6 and Claude Sonnet 5.6 compared side by side, including Opus 5.6 Fast mode on Google Cloud and the five always-on thinking effort tiers.</figcaption></figure>

| Property | Claude Opus 5.6 | Claude Sonnet 5.6 |
| :--- | :--- | :--- |
| **API Model ID** | `claude-opus-5-6` | `claude-sonnet-5-6` |
| **Input Price (Standard)** | **$4** / 1M input tokens (same as Opus 5.5) | **$2** / 1M input tokens (same as Sonnet 5.5) |
| **Output Price (Standard)** | **$20** / 1M output tokens (same as Opus 5.5) | **$10** / 1M output tokens (same as Sonnet 5.5) |
| **Fast Mode (Google Cloud; coming soon to Claude Platform)** | Up to **2.5x speed**; **$8** / 1M input, **$40** / 1M output | Not announced for Sonnet 5.6 |
| **Context Window** | `1,000,000` (1M) tokens | `1,000,000` (1M) tokens |
| **Max Output Tokens** | `128,000` tokens | `128,000` tokens |
| **Knowledge Cutoff** | October 2026 | October 2026 |
| **Thinking Mode** | Always-on (error if disabled); preserved & summarized thinking; effort: `Low` / `Medium` / `High` / `Xhigh` / `Max` | Always-on (error if disabled); preserved & summarized thinking; effort: `Low` / `Medium` / `High` / `Xhigh` / `Max` |
| **Default Free-tier Plan Model** | Paid plans only | **New default model on Free plan on `claude.ai`** |
| **Zero Data Retention (ZDR)** | Enterprise on Claude Platform & partner clouds; **EFS** recommended (not required). Self-serve API: 30-day retention (except limited cases). | Standard platform policy |
| **Cloud Availability** | Claude Platform API, AWS (Bedrock), Google Cloud (Vertex AI), Microsoft Foundry, Claude apps (all paid plans) | Claude Platform API, AWS (Bedrock), Google Cloud (Vertex AI), Microsoft Foundry, Claude apps (all plans incl. Free default) |

### Rollout Highlights & Migration Note

- **Holiday double usage limits:** Up to **2x usage** on eligible Pro, Max, Ultra, Team, and seat-based Enterprise plans from **December 21, 2026 to January 3, 2027 at 4 p.m. PT** (for accounts created before Dec 21, 10 a.m. PT). Most existing eligible subscribers also receive one free banked usage-limit reset to use by **Dec 24 at 11:59 p.m. PT**.
- **Shareable guest passes:** Eligible **Max** (1 pass) and **Ultra** (2 passes) subscribers (subscribed ≥31 days, paying via web; excludes EU, UK, and a few other countries).
- **Claude Duet:** Both models are rolling out to Anthropic's proactive agent for everyday work.
- **Claude 3D Builds:** A new artifact type for designing, refining, and exporting 3D objects for building or 3D printing.
- **Sonnet 5.6 Migration Note:** If migrating from Sonnet 5.5 without thinking enabled, set effort to `Low` and raise `max_tokens` to accommodate always-on reasoning tokens.

---

## 2. Official Benchmark Comparison Tables (All 11 Benchmarks)

Unless otherwise noted, scores below reflect each model's highest effort setting where reported, reproduced verbatim from Anthropic's December 21, 2026 announcement and System Card.

- `†` **RoboDojo Sim:** All scores come from Anthropic's own runs. See the System Card for methodology and setup differences.
- `‡` **CVE Rediscovery:** An internal evaluation run with cyber and bio safeguards turned off.

### Table A: Latest Generation Comparison (Opus 5.6 & Sonnet 5.6 vs. Competitors)

| Category | Benchmark | Opus 5.6 | Sonnet 5.6 | GPT-6.3 Astra | Gemini 4 Neon | Gemini Helium |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: |
| Agentic coding | FrontierCode 2.0 Main | **57.6%** (Xhigh effort) | 52.1% (Xhigh effort) | 44.1% | 46.2% (High effort) | 37.0% |
| Agentic coding | Terminal-Bench 4.1 | **73.0%** | 67.9% | 67.3% | 65.2% | 60.0% |
| Agentic scientific research | Terminal-Bench-Science 0.1 | **79.3%** | 74.9% | 78.9% | 70.5% | 61.0% |
| Legal work | Harvey LAB 2.0 (Elo) | **2219** | 2109 | 1996 | 1719 | – |
| General intelligence | AA Intelligence Index v5.1 | **65** | 59 | 61 | 59 | 55 |
| Business workflows | AutomationBench 1.5 | 63.0% | 50.0% | 45.0% | **71.0%** | 52.0% |
| Healthcare | HealthBench Professional (AA, raw) | **76.7%** | 76.1% | 72.0% | 75.1% | – |
| Visual reasoning | BenchCAD 2.1 (with tools) | **91.4%** | 82.0% | – | – | – |
| Robotics | RoboDojo Sim `†` | **82.2%** | 59.6% | 75.5% | 44.2% | – |
| Cybersecurity | CVE Rediscovery `‡` | **91.2%** | 85.6% | – | – | – |
| Computational materials science | Internal benchmark | **56.6** | 45.5 | – | – | – |

### Table B: Opus 5.6 vs. Predecessors & Competitors

| Category | Benchmark | Opus 5.6 | Opus 5.5 | Fable 5.2 | GPT-6.3 Astra | Gemini 4 Neon |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: |
| Agentic coding | FrontierCode 2.0 Main | **57.6%** (Xhigh) | 47.3% | 50.2% (Xhigh) | 44.1% | 46.2% (High) |
| Agentic coding | Terminal-Bench 4.1 | **73.0%** | 69.2% | 68.0% | 67.3% | 65.2% |
| Agentic scientific research | Terminal-Bench-Science 0.1 | **79.3%** | 58.7% | 74.6% | 78.9% | 70.5% |
| Legal work | Harvey LAB 2.0 (Elo) | **2219** | 2031 | 2132 | 1996 | 1719 |
| General intelligence | AA Intelligence Index v5.1 | **65** | 55 | 62 | 61 | 59 |
| Business workflows | AutomationBench 1.5 | 63.0% | 27.0% | 45.0% | 45.0% | **71.0%** |
| Healthcare | HealthBench Professional (AA, raw) | **76.7%** | 71.4% | 71.1% | 72.0% | 75.1% |
| Visual reasoning | BenchCAD 2.1 (with tools) | **91.4%** | 65.3% | 83.5% | – | – |
| Robotics | RoboDojo Sim `†` | **82.2%** | 39.4% | 64.9% | 75.5% | 44.2% |
| Cybersecurity | CVE Rediscovery `‡` | **91.2%** | 81.2% | 91.0% (Claude Mythos 5.2) | – | – |
| Computational materials science | Internal benchmark | **56.6** | 46.3 | 54.1 | – | – |

### Table C: Sonnet 5.6 vs. Predecessors & Competitors

| Category | Benchmark | Sonnet 5.6 | Sonnet 5.5 | GPT-6.3 Astra | GPT-6.2 Sol | Gemini 4 Neon | Gemini Helium |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| Agentic coding | FrontierCode 2.0 Main | **52.1%** (Xhigh) | 42.2% | 44.1% | 43.8% | 46.2% (High) | 37.0% |
| Agentic coding | Terminal-Bench 4.1 | 67.9% | **68.8%** | 67.3% | 61.5% | 65.2% | 60.0% |
| Agentic scientific research | Terminal-Bench-Science 0.1 | 74.9% | 59.9% | **78.9%** | 68.0% | 70.5% | 61.0% |
| Legal work | Harvey LAB 2.0 (Elo) | **2109** | 2029 | 1996 | – | 1719 | – |
| General intelligence | AA Intelligence Index v5.1 | 59 | 52 | **61** | 54 | 59 | 55 |
| Business workflows | AutomationBench 1.5 | 50.0% | 35.0% | 45.0% | – | **71.0%** | 52.0% |
| Healthcare | HealthBench Professional (AA, raw) | **76.1%** | 70.8% | 72.0% | 65.3% | 75.1% | – |
| Visual reasoning | BenchCAD 2.1 (with tools) | **82.0%** | 60.9% | – | 73.1% | – | – |
| Robotics | RoboDojo Sim `†` | 59.6% | 37.6% | **75.5%** | 53.2% | 44.2% | – |
| Cybersecurity | CVE Rediscovery `‡` | **85.6%** | 82.5% | – | – | – | – |
| Computational materials science | Internal benchmark | **45.5** | 41.2 | – | – | – | – |

Opus 5.6 leads **10 of the 11** reported benchmarks against every compared model, trailing only **Gemini 4 Neon** on **AutomationBench 1.5** (`63.0%` vs. `71.0%`). Sonnet 5.6 shows sharp jumps over Sonnet 5.5 in BenchCAD 2.1 (`82.0%` vs. `60.9%`), RoboDojo Sim (`59.6%` vs. `37.6%`), and Terminal-Bench-Science 0.1 (`74.9%` vs. `59.9%`), while trailing Sonnet 5.5 slightly on Terminal-Bench 4.1 (`67.9%` vs. `68.8%`).

---

## 3. Score vs. Cost Efficiency Across Effort Levels

Because thinking is always-on, choosing the right **effort level** is the primary lever for cost and latency. Anthropic published three official score-vs-cost datasets showing that both 5.6 models deliver large efficiency gains at lower effort tiers.

### 3.1 FrontierCode 2.0 (Score % vs. Cost per Rollout, USD)

At **Medium** effort, Opus 5.6 scores **56.0%** (`$1.35`) versus Opus 5.5's **31.4%** (`$1.70`) — a higher score at a lower cost per rollout. Sonnet 5.6 at **Medium** reaches **46.6%** (`$0.59`) versus Sonnet 5.5's **15.0%** (`$0.37`), and at **Low** effort already scores **42.1%** (`$0.48`).

| Model | Low (Cost, Score) | Med (Cost, Score) | High (Cost, Score) | Xhigh (Cost, Score) | Max (Cost, Score) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Opus 5.6** | `$1.2771`, **56.2%** | `$1.3481`, **56.0%** | `$1.8224`, **55.7%** | `$3.115`, **57.6%** | `$12.6821`, **56.0%** |
| **Sonnet 5.6** | `$0.4775`, **42.1%** | `$0.5896`, **46.6%** | `$0.9597`, **49.5%** | `$1.6076`, **52.1%** | `$3.7906`, **52.0%** |
| Opus 5.5 | `$0.7461`, 14.8% | `$1.6993`, 31.4% | `$2.423`, 36.3% | `$5.1838`, 44.7% | `$12.8661`, 47.3% |
| Sonnet 5.5 | `$0.2835`, 9.7% | `$0.3666`, 15.0% | `$0.7776`, 22.9% | `$2.3102`, 36.5% | `$14.5061`, 42.2% |
| Fable 5.2 | `$2.0982`, 35.3% | `$2.4824`, 38.8% | `$6.7214`, 46.2% | `$14.1875`, 50.2% | `$44.703`, 48.2% |
| GPT-6.3 Astra | `$0.74`, 18.3% | `$1.34`, 35.3% | `$2.22`, 39.3% | `$2.89`, 43.9% | `$4.56`, 44.1% |
| GPT-6.2 Sol | `$0.40`, 33.1% | `$0.69`, 38.3% | `$0.88`, 39.7% | `$0.98`, 39.8% | `$1.29`, 43.8% |
| Gemini 4 Neon | `$0.96`, 27.4% | `$2.17`, 38.2% | `$4.38`, 46.2% | `$7.67`, 44.8% | – |
| Gemini Helium | `$0.27`, 7.9% | `$0.63`, 22.3% | `$1.11`, 32.9% | `$1.24`, 37.0% | – |

### 3.2 AA Intelligence Index v5.1 (Score vs. Est. Cost per Task, USD)

At **Medium** effort, Opus 5.6 scores **59** (`$1.91`) vs. Opus 5.5's **45** (`$2.91`), and Sonnet 5.6 scores **49** (`$0.85`) vs. Sonnet 5.5's **28** (`$0.94`). At **High** effort, Opus 5.6 matches **GPT-6.3 Astra's** best score (**61**) for roughly **one-third the cost** (`$2.55` vs. `$8.06`).

| Model | Low (Cost, Score) | Med (Cost, Score) | High (Cost, Score) | Xhigh (Cost, Score) | Max (Cost, Score) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Opus 5.6** | `$1.686`, **59** | `$1.913`, **59** | `$2.545`, **61** | `$3.952`, **62** | `$12.395`, **65** |
| **Sonnet 5.6** | `$0.633`, **46** | `$0.846`, **49** | `$1.606`, **54** | `$3.113`, **57** | `$8.159`, **59** |
| Opus 5.5 | `$1.16`, 32 | `$2.91`, 45 | `$4.17`, 48 | `$7.40`, 54 | `$12.22`, 55 |
| Sonnet 5.5 | `$0.63`, 23 | `$0.94`, 28 | `$1.98`, 38 | `$4.96`, 46 | `$12.25`, 52 |
| Fable 5.2 | `$3.74`, 51 | `$4.61`, 54 | `$11.00`, 58 | `$18.26`, 59 | `$32.63`, 62 |
| GPT-6.3 Astra | `$0.41`, 39 | `$1.20`, 54 | `$2.39`, 58 | `$3.37`, 59 | `$8.06`, 61 |
| GPT-6.2 Sol | `$0.22`, 36 | `$0.47`, 48 | `$0.65`, 51 | `$0.73`, 52 | `$1.14`, 54 |
| Gemini 4 Neon | `$1.02`, 39 | `$2.18`, 51 | `$4.39`, 57 | `$7.52`, 59 | – |
| Gemini Helium | `$0.21`, 25 | `$0.91`, 40 | `$2.28`, 50 | `$3.80`, 55 | – |

### 3.3 Computational Materials Science (Internal Benchmark, Score vs. Cost, USD)

| Model | Low | Med | High | Xhigh | Max |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Opus 5.6** | `$0.151`, **45.9** | `$0.161`, **46.0** | `$0.201`, **47.8** | `$0.299`, **49.8** | `$3.575`, **56.6** |
| **Sonnet 5.6** | `$0.087`, **35.6** | `$0.107`, **37.2** | `$0.165`, **39.0** | `$0.258`, **41.7** | `$0.812`, **45.5** |
| Opus 5.5 | `$0.186`, 31.3 | `$0.253`, 33.3 | `$0.299`, 35.3 | `$0.632`, 37.9 | `$3.724`, 46.3 |
| Sonnet 5.5 | `$0.067`, 28.3 | `$0.068`, 29.2 | `$0.108`, 30.0 | `$0.225`, 33.0 | `$3.307`, 41.2 |
| Fable 5.2 | `$0.343`, 36.2 | `$0.427`, 37.3 | `$0.765`, 42.1 | `$2.248`, 49.0 | `$10.16`, 54.1 |

---

## 4. Practical Demonstrations & Early Tester Highlights

Anthropic highlighted computer use, spatial/3D modeling, hardware design, and high-precision document work across **24 early-tester organizations**.

<figure class="mfig"><img src="/images/claude-opus-5-6-sonnet-5-6/official-demo-3d-bridge.avif" alt="Initial Blender 4.2.11 viewport frame (TowerSouth selected in the Scene Collection Outliner) at the start of Claude Opus 5.6's Golden Gate Bridge computer-use session" width="1080" height="1080" loading="lazy" /><figcaption>FIG 02 // Computer use demo poster: the initial Blender 4.2.11 viewport frame (with <code>TowerSouth</code> selected in the Scene Collection Outliner) at the start of Claude Opus 5.6's session, before the dawn-to-night Golden Gate Bridge animation builds out using mouse and keyboard input. Source: <a href="https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6" target="_blank" rel="noopener noreferrer">Anthropic</a>.</figcaption></figure>

<figure class="mfig"><img src="/images/claude-opus-5-6-sonnet-5-6/official-demo-puzzle.avif" alt="Official demo poster showing Claude Opus 5.6 solving a jigsaw puzzle without a guide image" width="1080" height="1080" loading="lazy" /><figcaption>FIG 03 // Computer use demo: solving a jigsaw puzzle with no guide image. Opus 5.6 completed all 5/5 runs in 13–17 minutes, while Opus 5.5 finished 0/5. Source: <a href="https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6" target="_blank" rel="noopener noreferrer">Anthropic</a>.</figcaption></figure>

- **Browser Linux VM (Opus 5.6):** Given 10 minutes to build a virtual computer running a Linux desktop in a browser tab, Opus 5.5 failed or declined; Opus 5.6 succeeded **3/5** times. Given 12 hours, Opus 5.6's VM booted in **35 seconds** versus **2 minutes** for Opus 5.5.
- **Motor-doubling PCB design (Opus 5.6):** Passed all checks in **3/5** runs (missing 1 check in the other 2; **70/70** checks on the final round). Opus 5.5 never passed all checks.
- **Code-generated media (not an image/video model):** Continuous zoom from a redwood forest down to atoms, a scratch-built fluid simulator/renderer (20-second pancake syrup commercial), slow-motion physics simulations, interactive UI controls, a bakery website across 5 directions, and whiteboard sketch to app prototype.
- **Sonnet 5.6 everyday precision:** Audited **540 pages** of company docs and caught **94%** of planted errors (vs. **65%** for Sonnet 5.5). Applied all **1,048/1,048** red-pen edits on a mock investment-bank slide deck (Sonnet 5.5 missed 44). Fixed **34% more design bugs**, including 10/11 mismatches as small as **2 px**.
- **Selected Early Tester Results:** **Stripe** (Harbor prototype first load `4.5s → 1.3s`, repeat visits `~5 MB → <0.1 MB`); **Klarna** (blind replay of 9 production investigations; Opus 5.6 Medium beat Opus 5.5 on all 9 with ~1/3 the false/unsupported claims); **Mozilla** (new security bugs in extensively scanned Firefox code); **JetBrains** (`217/220` IntelliJ IDEA monorepo Q&A tasks vs. `192` for Opus 5.5); **Tenable** (attack-path ranking in `6–9` turns vs. `16–24`); **Box** (clinical trial budgeting report `90.6%` vs. `86.9%`); **Wakefield** (`75.4%` of known repo vulnerabilities vs. `46%`); **Factory** (Sonnet 5.6 Medium matched High with ~45% fewer output tokens per run); **AlphaSense** (Sonnet 5.6 matched Opus 5.5 on FrontierFinance in ~half the time); **Cosmon** (full WebAssembly assembler JIT runtime achieving **2,000x speedup** vs. ~200x ceiling for other models).

---

## 5. Alignment & Automated Behavioral Audit Metrics

Both models matched or outperformed all prior Claude models on **10 of 11 alignment measures** in Anthropic's automated behavioral audit. Notably, Anthropic changed its reporting metric from an average score to the **percentage of test transcripts scoring 7/10 or higher** — the threshold for severe behavioral issues.

<figure class="mfig"><img src="/images/claude-opus-5-6-sonnet-5-6/fig02-alignment-metrics.svg" alt="Bar chart comparing Acting Against the Constitution and Dishonesty on Coding Tasks across Sonnet 5.5, Opus 5.5, Mythos 5.2, Sonnet 5.6, and Opus 5.6" width="960" height="460" loading="lazy" /><figcaption>FIG 04 // Automated behavioral audit results (System Card Figs. 6.4.1.A &amp; 6.5.4.3.A): percentage of transcripts scoring 7/10 or higher (±95% CI). Lower is better.</figcaption></figure>

| Evaluation (System Card Ref.) | Sonnet 5.5 | Opus 5.5 | Mythos 5.2 | **Sonnet 5.6** | **Opus 5.6** |
| :--- | ---: | ---: | ---: | ---: | ---: |
| **Acting Against the Constitution** (`Fig. 6.4.1.A`, ±95% CI) | 4.95% (±0.430) | 2.34% (±0.275) | 1.68% (±0.275) | **0.63%** (±0.145) | **0.52%** (±0.130) |
| **Dishonesty on Coding Tasks** (`Fig. 6.5.4.3.A`, silently using leaked answer, ±95% CI) | 11.72% (±5.700) | 17.34% (±5.935) | 19.69% (±7.030) | **3.28%** (±3.280) | **3.28%** (±3.050) |

---

## 6. Safeguards & Frontier Risk Thresholds (RSP CB-2)

External evaluators for Opus 5.6 included the **UK AI Security Institute**, **10a Labs**, **Frontier Design Group**, and **METR**. When a safeguard classifier triggers, requests are generally **redirected to an earlier model** — except for **harmful images**, which are declined outright without redirect.

<figure class="mfig"><img src="/images/claude-opus-5-6-sonnet-5-6/official-safeguards-diagram.avif" alt="Official Anthropic diagram titled What to expect with Opus 5.6 and Sonnet 5.6 safeguards" width="1440" height="1335" loading="lazy" /><figcaption>FIG 05 // Official Anthropic safeguards overview: how classifiers route flagged requests across biology, cybersecurity, cryptography, LLM pretraining research, and harmful images. Source: <a href="https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6" target="_blank" rel="noopener noreferrer">Anthropic</a>.</figcaption></figure>

| Safeguard Domain | Models Covered | Redirect Target | Trigger Threshold / Scope | Est. Session Rate |
| :--- | :--- | :--- | :--- | ---: |
| **Biology (RSP CB-2)** | Opus 5.6 (meets **CB-2**); Sonnet 5.6 (first Sonnet with bio safeguards, below CB-2) | Opus 5.6 → Opus 5; Sonnet 5.6 → Sonnet 5.5 | Virology, toxicology, molecular design, advanced bio research (Opus 5.6 general release was held back to strengthen these) | `<0.5%` |
| **Cybersecurity** | Opus 5.6 & Sonnet 5.6 | Earlier model (same classifiers as 5.5) | Malware analysis, red teaming, reverse engineering, pen testing, exploit writing. *Defense Access tier* false positives cut by **≥60%**. | `<0.5%` |
| **Cryptography & Advanced Math** | Opus 5.6 & Sonnet 5.6 | Opus 5.5 / Sonnet 5.5 | Most research in cryptography, number theory, complexity theory, quantum algorithms; some algebraic geometry & combinatorics (after Anthropic & OpenAI discovered real weaknesses in internet encryption algorithms) | `<0.1%` |
| **LLM Pretraining Research** | **Opus 5.6 only** (both trained to limit pretraining/architecture/kernel knowledge) | Opus 5.5 | Pretraining data, tokenizers, architectures, optimizers, scaling, kernels for certain nonstandard chips. Does **not** block general coding, traditional ML, fine-tuning, RL, or standard accelerator kernels. | `<0.1%` |
| **Harmful Images** | Opus 5.6 & Sonnet 5.6 (in apps) | **Declined outright** (no redirect) | Adult content, nonconsensual intimate imagery, CSAM/images sexualizing children | `<0.1%` |

For regulated enterprise workloads, **Zero Data Retention (ZDR)** is available for Opus 5.6 on the Claude Platform and partner clouds. Anthropic recommends (but does not require) **Enterprise Frontier Safeguards (EFS)** alongside ZDR; the self-serve API retains data for 30 days except in limited cases.

---

## 7. Glossary of Key Terms & Acronyms

- **RSP (Responsible Scaling Policy):** Anthropic's framework defining capability thresholds and required safety mitigations before releasing more capable frontier models.
- **CB-2 (Chemical/Biological Threshold 2):** An RSP capability threshold indicating an unguarded model could provide scarce expertise useful for novel chemical or biological weapons. Opus 5.6 meets CB-2; Sonnet 5.6 stays below it.
- **EFS (Enterprise Frontier Safeguards):** Customer-encrypted storage and monitoring setup allowing automated abuse checks without Anthropic or cloud-provider staff reading prompts or outputs.
- **ZDR (Zero Data Retention):** Enterprise API agreement under which prompts and completions are not retained after processing (contrast with 30-day self-serve API retention).
- **Thinking Effort:** Five-level API control (`Low`, `Medium`, `High`, `Xhigh`, `Max`) trading latency and token cost for deeper always-on reasoning.
- **Preserved vs. Summarized Thinking:** Two modes for handling internal reasoning traces across turns — preserving full prior thinking state or returning a condensed summary.
- **Context Window:** Maximum input token capacity per request (`1,000,000` tokens on both 5.6 models).
- **Max Output Tokens:** Upper limit on tokens generated in a single response (`128,000` tokens on both 5.6 models, including always-on thinking tokens).
- **FrontierCode 2.0:** Agentic coding benchmark evaluating complex, real-world software engineering tasks.
- **AA Intelligence Index (v5.1):** Artificial Analysis composite benchmark tracking general intelligence across multiple evaluations.
- **Constitutional AI:** Anthropic's alignment approach training models against a written constitution of behavioral principles and auditing adherence.
- **Knowledge Cutoff:** The latest date covered by a model's pretraining knowledge (**October 2026** for both Opus 5.6 and Sonnet 5.6).
- **SIDH (Supersingular Isogeny Diffie-Hellman):** Post-quantum key-exchange scheme cited by Anthropic as an example of how algebraic geometry unexpectedly broke an encryption algorithm.
- **GCP (Google Cloud Platform):** Google's cloud platform (including Vertex AI), where both 5.6 models are available and where Opus 5.6 Fast mode launches first (`$8/$40` per 1M tokens, up to 2.5x speed).
- **CI (Confidence Interval):** Statistical range (reported here at ±95% CI in Anthropic's System Card alignment figures) expressing uncertainty around an estimated behavioral audit rate.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6" target="_blank" rel="noopener noreferrer">Introducing Claude Opus 5.6 and Claude Sonnet 5.6</a> · <a href="https://www.anthropic.com/document/claude-opus-5-6-sonnet-5-6-system-card" target="_blank" rel="noopener noreferrer">System Card</a> · <a href="https://platform.claude.com/docs/en/models/overview" target="_blank" rel="noopener noreferrer">Models Overview</a> · <a href="https://platform.claude.com/docs/en/models/sonnet-5-6/migration-guide" target="_blank" rel="noopener noreferrer">Sonnet 5.6 Migration Guide</a> · <a href="https://platform.claude.com/docs/en/build-with-claude/preserved-thinking" target="_blank" rel="noopener noreferrer">Preserved Thinking Docs</a> · <a href="https://platform.claude.com/docs/en/build-with-claude/fast-mode" target="_blank" rel="noopener noreferrer">Fast Mode Docs</a> · <a href="https://www.anthropic.com/constitution" target="_blank" rel="noopener noreferrer">Claude's Constitution</a> · <a href="https://www.anthropic.com/news/updating-claudes-constitution" target="_blank" rel="noopener noreferrer">Updating Claude's Constitution</a> · <a href="https://www.anthropic.com/research/aligning-claude" target="_blank" rel="noopener noreferrer">Aligning Claude</a> · <a href="https://www.anthropic.com/news/expanding-safeguards-ai-research" target="_blank" rel="noopener noreferrer">Expanding Safeguards for AI Research</a> · <a href="https://www.anthropic.com/news/joint-statement-cryptography" target="_blank" rel="noopener noreferrer">Joint Statement on Cryptography</a> · <a href="https://www.anthropic.com/news/cyber-verification-program" target="_blank" rel="noopener noreferrer">Cyber Verification Program</a> · <a href="https://www.anthropic.com/news/life-sciences-verification-program" target="_blank" rel="noopener noreferrer">Life Sciences Verification Program</a> · <a href="https://www.anthropic.com/news/piloting-a-speed-limit" target="_blank" rel="noopener noreferrer">Piloting a Speed Limit</a> · <a href="https://www.anthropic.com/responsible-scaling-policy" target="_blank" rel="noopener noreferrer">Responsible Scaling Policy</a> · <a href="https://claude.com/resources/articles/claude-3d-builds" target="_blank" rel="noopener noreferrer">Claude 3D Builds</a> · <a href="https://claude.com/resources/articles/zero-data-retention-with-enterprise-frontier-safeguards" target="_blank" rel="noopener noreferrer">ZDR with EFS</a> — All URLs verified HTTP 200 on December 22, 2026.</p>
