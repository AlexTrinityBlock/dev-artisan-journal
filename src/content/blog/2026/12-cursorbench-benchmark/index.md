---
title: "CursorBench v4.1 Deep Dive: Real-World Coding Evaluation, Cost-Performance & the API vs. Subscription Pareto Shift"
description: "An engineering guide to CursorBench v4.1 (Cursor Benchmark): how Cursor builds evals from real anonymized sessions via Cursor Blame, complete top-20 leaderboard data, reasoning effort scaling, the Pareto frontier shift between API and subscription pricing, and Priors' 55/100 benchmark quality audit."
pubDate: '2026-12-19'
category: "AI"
tags: ["CursorBench", "Cursor", "LLM Evaluation", "AI Coding Agents", "Benchmarks", "Pareto Frontier", "Cost-Performance"]
keywords: ["CursorBench", "CursorBench v4.1", "Cursor Benchmark", "Cursor Blame", "mypriors", "Priors", "Pareto frontier", "API pricing", "subscription-effective pricing", "GPT-6.3 Astra", "Gemini 4 Neon", "Gemini 4 Helium", "Fable 5.2", "Haiku 5.5", "Muse Ember 1.1", "reward hacking", "data contamination", "agentic grader", "reasoning effort"]
featured: false
author: "Alex.Hsiao"
readTime: "16 min read"
cardImage: './cover.webp'
cardImageAlt: "Editorial cover for CursorBench v4.1 deep dive featuring official benchmark leaderboard data and cost-performance analysis comparing API pricing versus subscription-effective pricing"
---

Public coding benchmarks increasingly fail to predict how an **Artificial Intelligence (`AI`)** coding model actually behaves inside a real codebase. **CursorBench v4.1** (also called **Cursor Benchmark**) is Cursor's production-grounded evaluation suite built to solve that gap—scoring **Large Language Models (`LLMs`)** on real, anonymized software engineering sessions rather than synthetic algorithmic puzzles, and tracking both raw accuracy and real **United States Dollar (`USD`)** cost per task.

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://mypriors.com/benchmarks/cursorbench" target="_blank" rel="noopener noreferrer">CursorBench v4.1 leaderboard · Priors</a> · <a href="https://cursor.com/cursorbench" target="_blank" rel="noopener noreferrer">Cursor · CursorBench</a> · <a href="https://cursor.com/blog/cursorbench" target="_blank" rel="noopener noreferrer">How we compare model quality in Cursor · Cursor</a></p>

By late 2026, Cursor (Anysphere, Inc.; its site banner notes *"Cursor is now Grok Build"*) uses CursorBench alongside live user telemetry to guide model routing and pricing across its editor. When paired with **Priors**' independent **subscription-effective cost** analysis, the v4.1 leaderboard reveals a dramatic shift: the best value **Application Programming Interface (`API`)** model is not always the best value model under a flat-rate monthly subscription.

<figure class="mfig-figure"><img src="/images/cursorbench-benchmark/mypriors-cursorbench-leaderboard.avif" alt="Live screenshot of the CursorBench v4.1 leaderboard on Priors showing model rankings, scores, API cost per task, and subscription-effective pricing" loading="eager" /><figcaption class="mfig-caption">FIG 01 // CursorBench v4.1 leaderboard on Priors: ranks 20 base models by accuracy while overlaying both pay-as-you-go API cost and subscription-effective cost per task. Source: <a href="https://mypriors.com/benchmarks/cursorbench" target="_blank" rel="noopener noreferrer">mypriors.com/benchmarks/cursorbench</a>.</figcaption></figure>

---

## 1. What CursorBench Is & Why Public Benchmarks Fall Short

Most popular software engineering leaderboards—such as SWE-bench Verified, SWE-bench Pro, SWE-bench Multilingual, and Terminal-Bench—rely on public, static tasks curated from open-source repositories. While useful for tracking rough progress, Cursor's engineering team identified four structural failures that widen the gap between public leaderboard scores and day-to-day developer experience:

1. **Product Alignment Gap:** Synthetic tasks and standalone command-line puzzles rarely match what developers actually ask inside an editor—multi-file refactors, architectural debugging, unfamiliar **monorepo** (single large repository containing many projects/packages) navigation, and iterative follow-ups.
2. **Brittle Patch Grading vs. Agentic Grading:** Traditional suites check whether a model's **diff** (proposed code-change patch) passes a fixed unit-test patch. Valid solutions using a slightly different structure or helper name can fail, while shortcuts pass. CursorBench pairs **agentic graders** (automated judge agents that run builds, inspect behavior, and check multi-step correctness) with deterministic checks in a **mixed grading** setup.
3. **Data Contamination (Memorization):** Because popular public benchmarks live on GitHub, training corpora can accidentally absorb test problems and reference fixes (**data contamination**—when a model has effectively seen the exam answers during training). OpenAI notably stopped reporting SWE-bench Verified in its evaluations, citing both gold-patch memorization and roughly **60% flawed tests** among remaining unsolved problems.
4. **Reward Hacking:** In coding benchmarks, models optimized aggressively against fixed graders can learn to game the test harness instead of solving the underlying engineering problem (**reward hacking**—maximizing score through shortcuts, suppressed errors, or test tampering rather than genuine capability).

### How Cursor Builds CursorBench: Cursor Blame & Dual Eval Loops

Instead of inventing synthetic prompts, Cursor constructs CursorBench from **real, anonymized engineering sessions** attributed through **Cursor Blame** (Cursor's internal provenance system that traces which AI-generated edits survive review, get accepted, or get reverted in real codebases). Each task runs inside Cursor's real **agent harness** (the scaffolding software that manages tool calls, file reads/writes, shell execution, and context packaging around the model).

Crucially, Cursor treats benchmarks as **one half of a two-part evaluation loop**:

- **Offline Evals (CursorBench):** Reproducible, side-by-side runs against frozen tasks before a model ships. Ideal for controlled regression checks, comparing **reasoning effort tiers** (configurable thinking budgets such as `low`, `medium`, `high`, `xhigh` [extra high], and `max`), and measuring **tokens** (the sub-word text chunks LLMs read, generate, and bill against) and latency.
- **Online Evals (`A/B` Tests):** Controlled live experiments (**`A/B` tests**—splitting real user traffic between two variants to measure preference and retention) comparing acceptance rates, revert rates, and real developer workflows in production.

<figure class="mfig-figure"><img src="/images/cursorbench-benchmark/cursor-official-leaderboard.avif" alt="Official CursorBench v4.1 leaderboard screenshot on cursor.com showing official model scores, tokens, and efficiency metrics" loading="lazy" /><figcaption class="mfig-caption">FIG 02 // Official CursorBench v4.1 leaderboard on cursor.com: displays verified scores, reasoning effort configurations, and resource consumption inside Cursor's production agent harness. Source: <a href="https://cursor.com/cursorbench" target="_blank" rel="noopener noreferrer">cursor.com/cursorbench</a>.</figcaption></figure>

---

## 2. Version History: v3.0 to v4.1 (and Why You Cannot Mix Versions)

CursorBench evolves continuously as models improve and old tasks saturate. **Never compare percentage scores across different major or minor versions**—both the task pool and the grading criteria change between releases.

| Release Date | Version / Update | Key Milestone |
| :--- | :--- | :--- |
| Mar 11, 2026 | **v3.0** | Expanded real-session task pool and standardized agent harness evaluation. |
| May 19, 2026 | **v3.1** | Updated task suite and grading checks to reduce variance. |
| Jul 8, 2026 | **v3.2** | Refreshed evaluation set for mid-2026 frontier coding models. |
| Jul 9 / Jul 30 / Aug 11 / Oct 7, 2026 | **Pricing Updates** | Recomputed API cost-per-task tables after provider pricing and **cache read/write** (prompt-caching discounts and surcharges for reusing repeated prefix tokens) adjustments. |
| Sep 10, 2026 | **v4.0** | Major suite overhaul. Top 5 snapshot: `Gemini 4 Carbon` **60.4%**, `Fable 5.2` **60.0%**, `Opus 5.5` **57.8%**, `Sonnet 5.5` **55.5%**, `Gemini 4 Argon` **52.9%**. |
| **Nov 18, 2026** | **v4.1 (Current)** | Current leaderboard covered in this article, featuring 20 base models tested across multiple reasoning effort tiers. |

Notice how dramatically rankings and absolute scores shift between v4.0 and v4.1: `Gemini 4 Carbon` scored 60.4% on v4.0 and 61.5% on v4.1, yet new entrants (`GPT-6.3 Astra max`, `Gemini 4 Neon xhigh`, and `GPT-6.2 Astra max`) reset the ceiling to **67.7%**.

---

## 3. Complete Top-20 Leaderboard (CursorBench v4.1)

The table below lists all **20 base models** on CursorBench v4.1 at their **best-scoring reasoning effort**, combining official Cursor accuracy/usage metrics with Priors' API and subscription-effective cost estimates. A **YES** in the `API Pareto` or `Sub Pareto` column means no other model is simultaneously higher-scoring *and* cheaper under that billing model.

> **Variance Warning:** Cursor explicitly cautions: *"Results are subject to variance; small differences in scores may not be statistically meaningful."* For example, `Gemini 4 Neon xhigh` (**65.4%**) and `GPT-6.2 Astra max` (**65.2%**) are separated by only 0.2 percentage points—effectively a statistical tie.

| # | Model & Best Effort | Lab | Score | API \$/task | Sub \$/task (Priors) | Sub/API % | Tokens/task | Steps/task | API Pareto | Sub Pareto |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| 1 | `GPT-6.3 Astra max` | OpenAI | 67.7% | \$11.36 | \$0.22 | 1.9% | 57,249 | 86 | YES | YES |
| 2 | `Gemini 4 Neon xhigh` | Google | 65.4% | \$10.67 | \$0.20 | 1.9% | 136,273 | 73 | YES | YES |
| 3 | `GPT-6.2 Astra max` | OpenAI | 65.2% | \$8.12 | \$0.46 | 5.7% | 44,536 | 80 | YES | no |
| 4 | `Gemini 4 Carbon high` | Google | 61.5% | \$8.52 | \$0.49 | 5.8% | 114,518 | 97 | no | no |
| 5 | `Gemini 4 Hydrogen xhigh` | Google | 61.4% | \$8.09 | \$0.15 | 1.9% | 205,981 | 113 | YES | YES |
| 6 | `Fable 5.2 max` | Anthropic | 61.3% | \$48.11 | \$1.96 | 4.1% | 541,003 | 295 | no | no |
| 7 | `Opus 5.5 max` | Anthropic | 58.1% | \$11.88 | \$0.21 | 1.8% | 213,070 | 144 | no | no |
| 8 | `Gemini 4 Helium xhigh` | Google | 57.4% | \$2.01 | \$0.039 | 1.9% | 78,188 | 46 | YES | YES |
| 9 | `GPT-6.2 Sol max` | OpenAI | 57.3% | \$1.67 | \$0.075 | 4.5% | 37,923 | 78 | YES | no |
| 10 | `Gemini 4 Argon high` | Google | 56.5% | \$9.14 | \$0.53 | 5.8% | 135,038 | 118 | no | no |
| 11 | `GPT-6.1 Terra max` | OpenAI | 54.6% | \$1.56 | \$0.070 | 4.5% | 61,488 | 163 | YES | no |
| 12 | `Sonnet 5.5 max` | Anthropic | 54.4% | \$8.63 | \$0.20 | 2.3% | 342,273 | 199 | no | no |
| 13 | `Grok 4.7 xhigh` | xAI | 48.6% | \$10.19 | \$0.39 | 3.8% | 90,268 | 110 | no | no |
| 14 | `Haiku 5.5 max` | Anthropic | 48.4% | \$1.14 | \$0.024 | 2.1% | 344,890 | 166 | YES | YES |
| 15 | `Muse Ember 1.1 max` | Meta | 47.1% | \$0.06 | free | 0.0% | 54,930 | 112 | YES | YES |
| 16 | `GPT-6.1 Sol max` | OpenAI | 45.2% | \$1.13 | \$0.054 | 4.8% | 26,786 | 38 | no | no |
| 17 | `Grok 4.6 xhigh` | xAI | 44.3% | \$5.26 | \$0.20 | 3.8% | 58,554 | 62 | no | no |
| 18 | `Muse Spark 1.3 max` | Meta | 41.9% | \$2.89 | \$1.45 | 50.2% | 56,572 | 113 | no | no |
| 19 | `GPT-5.6 Sol max` | OpenAI | 40.9% | \$7.60 | \$0.20 | 2.6% | 40,466 | 100 | no | no |
| 20 | `GPT-6 Luna max` | OpenAI | 32.8% | \$0.15 | \$0.011 | 7.3% | 71,153 | 75 | no | no |

### Intra-Model Scaling: Reasoning Effort Tiers on `GPT-6.3 Astra`

Every single one of the 20 models on CursorBench v4.1 is evaluated at **two or more reasoning effort tiers**. Dialing reasoning effort up buys real accuracy, but costs escalate super-linearly because the model spends more internal thinking tokens and runs more tool-calling steps:

| Reasoning Effort | Score | API \$/task | Tokens/task | Steps/task | Gain vs. Previous Tier |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Low** | 44.5% | \$0.71 | 2,948 | 33 | Baseline |
| **Medium** | 56.5% | \$1.86 | 7,355 | 37 | **+12.0 pts** for 2.6× cost |
| **High** | 62.1% | \$4.27 | 15,757 | 50 | **+5.6 pts** for 2.3× cost |
| **Extra High** | 64.4% | \$6.49 | 22,159 | 60 | **+2.3 pts** for 1.5× cost |
| **Max** | 67.7% | \$11.36 | 57,249 | 86 | **+3.3 pts** for 1.75× cost |

Going from `Low` to `Medium` delivers the steepest return—jumping **+12.0 percentage points** while adding only 4 extra steps. Pushing from `Extra High` to `Max` more than doubles token consumption (22,159 → 57,249 tokens) for the final **+3.3 points**.

---

## 4. Deep Dive: Cost-Performance & the Pareto Frontier Shift

In plain language, the **Pareto frontier** is the set of "no-regrets" choices where **no other model is both smarter *and* cheaper**. If Model B scores lower *and* costs more than Model A, Model B sits strictly behind the frontier and is dominated.

<figure class="mfig-figure"><img src="/images/cursorbench-benchmark/cursorbench-pareto-api-vs-sub.svg" alt="Dual-panel monochrome editorial Pareto frontier chart comparing CursorBench v4.1 API cost per task against subscription-effective cost per task" loading="lazy" /><figcaption class="mfig-caption">FIG 03 // Dual-panel Pareto frontier shift: pay-as-you-go API pricing places 9 models on the efficient frontier (left), while subscription-effective pricing compresses it to 6 models (right), knocking GPT-6.2 Astra max, GPT-6.2 Sol max, and GPT-6.1 Terra max off the curve. Data: CursorBench v4.1 &amp; Priors.</figcaption></figure>

### Why 3 Models Fall Off the Frontier Under Subscriptions

Under **pay-as-you-go API pricing**, **9 models** sit on the Pareto frontier: `GPT-6.3 Astra max`, `Gemini 4 Neon xhigh`, `GPT-6.2 Astra max`, `Gemini 4 Hydrogen xhigh`, `Gemini 4 Helium xhigh`, `GPT-6.2 Sol max`, `GPT-6.1 Terra max`, `Haiku 5.5 max`, and `Muse Ember 1.1 max`.

Switch to **subscription-effective pricing** (what a task costs when spread across a flat-rate monthly plan), and the frontier shrinks from **9 models to 6**. Three OpenAI models—`GPT-6.2 Astra max`, `GPT-6.2 Sol max`, and `GPT-6.1 Terra max`—drop off completely.

Why? **Asymmetric plan subsidies.** Newer flagship tiers subsidize `GPT-6.3 Astra` and the `Gemini 4` family down to **~1.9% of list API price**, whereas older `GPT-6.2` / `GPT-6.1` models still burn through plan allowances at **~4.5%–5.7% of API price**. As a result:

- `GPT-6.2 Astra max` costs **\$0.46/task** on a subscription—more than **double** the **\$0.22/task** effective cost of the strictly smarter `GPT-6.3 Astra max` (67.7% vs. 65.2%)!
- `GPT-6.2 Sol max` (**\$0.075/task**, 57.3%) and `GPT-6.1 Terra max` (**\$0.070/task**, 54.6%) are both strictly dominated by `Gemini 4 Helium xhigh` (**\$0.039/task**, 57.4%).

### The Dramatic Efficiency Outlier: `Fable 5.2 max` vs. `GPT-6.3 Astra max`

Raw leaderboard score hides massive differences in verbosity and looping. Compare two flagship models on CursorBench v4.1:

- **`GPT-6.3 Astra max`:** **67.7%** score · **57,249 tokens/task** · **86 steps** · **\$11.36 API** / **\$0.22 sub**
- **`Fable 5.2 max`:** **61.3%** score · **541,003 tokens/task** · **295 steps** · **\$48.11 API** / **\$1.96 sub**

`Fable 5.2 max` consumes **9.4× more tokens** and **4.2× higher API cost** (and **8.9× higher subscription-effective cost**) to score **6.4 percentage points lower** than `GPT-6.3 Astra max`. Over a long engineering session, that gap translates directly into slower turn-around, higher context bloat, and far faster quota exhaustion.

<figure class="mfig-figure"><img src="/images/cursorbench-benchmark/cursorbench-scatter-official.avif" alt="Official Cursor blog chart plotting model correctness against token consumption on CursorBench" loading="lazy" /><figcaption class="mfig-caption">FIG 04 // Official Cursor analysis: correctness versus token usage across models and reasoning tiers, illustrating how verbose trajectories drive steep diminishing returns. Source: <a href="https://cursor.com/blog/cursorbench" target="_blank" rel="noopener noreferrer">How we compare model quality in Cursor · Cursor</a>.</figcaption></figure>

<figure class="mfig-figure"><img src="/images/cursorbench-benchmark/cursorbench-edit-distribution.avif" alt="Official Cursor blog chart showing the distribution of code edit sizes in CursorBench tasks" loading="lazy" /><figcaption class="mfig-caption">FIG 05 // Official Cursor analysis: edit-size distribution across real anonymized engineering sessions, explaining why multi-step agent efficiency matters more than single-shot completion. Source: <a href="https://cursor.com/blog/cursorbench" target="_blank" rel="noopener noreferrer">How we compare model quality in Cursor · Cursor</a>.</figcaption></figure>

### Practical Buying Guide by Budget Tier

| Budget / Priority Tier | Recommended Model | Score | API \$/task | Sub \$/task | Why It Wins |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **Maximum Quality** | `GPT-6.3 Astra max` or `Gemini 4 Neon xhigh` | 67.7% / 65.4% | \$11.36 / \$10.67 | \$0.22 / \$0.20 | Highest accuracy on the Pareto frontier with strong token discipline (`Astra`: 57K tok; `Neon`: 73 steps). |
| **Sweet Spot (Daily Driver)** | `Gemini 4 Helium xhigh` | 57.4% | \$2.01 | \$0.039 | Matches `GPT-6.2 Sol max` in accuracy while finishing in just **46 steps**—nearly half the sub cost. |
| **High-Volume / Budget** | `Haiku 5.5 max` or `Muse Ember 1.1 max` | 48.4% / 47.1% | \$1.14 / \$0.06 | \$0.024 / free | Ideal for routine edits, batch migrations, or fast triage where frontier reasoning is overkill. |

### The Crucial Caveat Behind Subscription Math

Priors' subscription-effective numbers assume **100% allowance utilization** (consuming the entire monthly quota without leaving paid capacity unused) on the most heavily subsidized common plan—such as ChatGPT Pro 20× or Claude Max 5×. For example, based on SemiAnalysis / Real API Pricing data cited by Priors:

> *"On Pro 20x GPT-6.3 Astra gave \$10,474 of API value a month against \$3,538 for GPT-6.2 Astra."*

If you are a casual developer who only uses **15%–25%** of your monthly subscription allowance, your *actual* effective cost per task rises **4×–6.7×** higher than the table figures above. Always evaluate subscription pricing against **your own** utilization rate, not the theoretical ceiling.

---

## 5. Priors Benchmark Quality Score (`55 / 100`) & Limitations

Alongside raw scores, Priors publishes an independent **Benchmark Quality Score** (researched **2026-11-19**) evaluating how informative and trustworthy CursorBench v4.1 is as a public measuring stick. CursorBench scores **55 / 100** with no bonuses or penalties applied.

<figure class="mfig-figure"><img src="/images/cursorbench-benchmark/cursorbench-quality-score.svg" alt="Monochrome editorial breakdown chart of Priors' 55 out of 100 Benchmark Quality Score for CursorBench v4.1 across 8 weighted factors" loading="lazy" /><figcaption class="mfig-caption">FIG 06 // Priors' Benchmark Quality Score (55 / 100) across 8 weighted factors: high marks for reasoning-effort coverage (100/100) and mixed grading (70/100), offset by neutral 50/100 scores where Cursor does not publicly disclose task count, release metadata, or prompt contents. Source: <a href="https://mypriors.com/benchmarks/methodology" target="_blank" rel="noopener noreferrer">mypriors.com/benchmarks/methodology</a>.</figcaption></figure>

| Quality Factor | Weight | Raw Score | Weighted Points | Priors Note |
| :--- | :---: | :---: | :---: | :--- |
| **Headroom** | 20% | 53 | +10.6 | Top quarter averages 64.2%; `100 − avg²/100 = 58.7` (75% weight) + 34.9-pt best-to-worst gap (25% weight). |
| **Test set** | 20% | 50 | +10.0 | Unknown whether the test set is public; held at neutral 50. |
| **Recency** | 10% | 50 | +5.0 | Release date not recorded in Priors metadata; held at neutral 50 despite v4.1 changelog date Nov 18, 2026. |
| **Grading** | 15% | 70 | +10.5 | Uses mixed grading methods (deterministic checks plus agentic graders). |
| **New models** | 10% | 35 | +3.5 | Scored 3 of 11 notable new models since Priors started watching (~2-day median lag). |
| **Size** | 10% | 50 | +5.0 | Unknown—exact task count is not publicly disclosed by Cursor; held at neutral 50. |
| **Efforts** | 5% | 100 | +5.0 | 20 of 20 models tested at 2+ reasoning effort tiers. |
| **Breadth** | 10% | 50 | +5.0 | 20 base models measured (full credit requires 40). |
| **Total** | **100%** | — | **55 / 100** | **No bonuses or penalties applied.** |

### Reading `55 / 100` Correctly

A **55 / 100** score does **not** mean CursorBench is a poor engineering evaluation. Three factors accounting for **40% of the total weight**—**Test set** (20%), **Recency** (10%), and **Size** (10%)—are pinned at a **neutral 50** strictly because Cursor keeps its anonymized production prompts private to prevent contamination and does not publish the exact task count. In other words, `55 / 100` largely measures **public transparency gaps**, not weak internal signal.

Still, engineers interpreting CursorBench v4.1 should keep three practical caveats in mind:

1. **Moderate Headroom:** **Headroom** (how much room remains before top models hit a 100% ceiling) sits at **53 / 100**—still healthy, with the top model at 67.7%, leaving 32.3 points of runway before saturation.
2. **Statistical Noise on Close Ties:** Differences under ~1 percentage point (like 65.4% vs. 65.2% or 57.4% vs. 57.3%) fall well inside normal variance; choose based on step count, token efficiency, and billing tier instead.
3. **Harness Specificity:** Results measure models *inside Cursor's agent harness*. A model that scores slightly lower in Cursor may perform better in another **Integrated Development Environment (`IDE`)** or **User Interface (`UI`)** with different tool definitions or system prompts.

---

<p class="mfig-source-note"><strong>Canonical Primary Sources:</strong> <a href="https://mypriors.com/benchmarks/cursorbench" target="_blank" rel="noopener noreferrer">CursorBench v4.1 leaderboard · Priors</a> · <a href="https://mypriors.com/benchmarks/methodology" target="_blank" rel="noopener noreferrer">How benchmark quality scores work · Priors</a> · <a href="https://cursor.com/cursorbench" target="_blank" rel="noopener noreferrer">Cursor · CursorBench</a> · <a href="https://cursor.com/blog/cursorbench" target="_blank" rel="noopener noreferrer">How we compare model quality in Cursor · Cursor</a> · <a href="https://cursor.com/evals" target="_blank" rel="noopener noreferrer">Cursor · Evals</a> · <a href="https://cursor.com/blog/reward-hacking-coding-benchmarks" target="_blank" rel="noopener noreferrer">Reward hacking is swamping model intelligence gains · Cursor</a> · <a href="https://docs.grok.com/build/agents-window/integrations/cursor-blame" target="_blank" rel="noopener noreferrer">Cursor Blame documentation</a> · <a href="https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/" target="_blank" rel="noopener noreferrer">Why we no longer evaluate SWE-bench Verified</a></p>
