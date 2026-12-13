---
title: "Inside Artificial Analysis: A Complete Guide to Every Evaluation on the Homepage"
description: "A walkthrough of every benchmark, composite index, cost frontier, and domain leaderboard on artificialanalysis.ai — from Intelligence v5.0.2 and Coding Agents to Safety, Cyber, Decision, and 47 underlying evaluations."
pubDate: 2026-12-05T03:33:32+01:00
category: "AI Evaluation"
tags: ["Artificial Analysis", "LLM Evaluation", "Benchmarks", "Coding Agents", "Safety Index"]
keywords: ["Artificial Analysis", "LLM Benchmarks", "Intelligence Index v5.0.2", "Coding Agents Benchmark", "AI Safety Index", "Model Cost Frontier", "LLMOps", "LLM Evaluation", "AI Engineer", "Applied AI Researcher"]
cardImage: ./cover.webp
readTime: "12 min read"
---

When evaluating frontier language models, a single leaderboard score rarely tells the whole story. A model that tops reasoning benchmarks may take over 40 minutes and cost more than \$26 to complete a single composite task, while a fast open-weight release can deliver competitive accuracy for fractions of a dollar—or stumble when paired with an agent harness or tested against adversarial safety prompts. The **Artificial Analysis** homepage ([artificialanalysis.ai](https://artificialanalysis.ai/)) organizes this multidimensional trade-off space into a structured set of composite indexes, Pareto frontiers, longitudinal curves, and domain-specific leaderboards spanning **776 models** and **47 independent evaluations**. This guide walks through every single evaluation and chart on the homepage, explaining what each metric measures, how its underlying benchmarks are weighted, and how to read the numbers.

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://artificialanalysis.ai/" target="_blank" rel="noopener noreferrer">AI Model &amp; API Providers Analysis | Artificial Analysis</a> · <a href="https://artificialanalysis.ai/methodology" target="_blank" rel="noopener noreferrer">Methodology</a></p>

## 1. Homepage Architecture & Navigation Overview

The Artificial Analysis homepage is structured around a top navigation bar (`Models`, `Coding Agents`, `Image, Speech, Video`, `Inference`, `Leaderboards`, `About`, `AI Trends`, `Premium`, `Log in`), a modality switcher (`Language Models`, `Image`, `Video`, `Speech`), and an **Effort** toggle (`Highest` vs. `API Default`) that controls whether models are compared at maximum reasoning effort or out-of-the-box API defaults. Alongside a right-hand utility rail featuring **Optima**, the **Personalized Model Recommender**, **Tokedex**, and **Changelog**, a left-rail anchor menu steps through seven major evaluation sections before linking out to specialized tools like `Search API`, `Providers`, `AA-3D`, and `AA-Robotics`.

<figure class="mfig">
<img src="/images/artificial-analysis/aa-homepage-architecture.svg" alt="Monochrome architecture diagram of the Artificial Analysis homepage evaluation hierarchy" loading="eager" />
<figcaption>FIG 01 // Architecture of the Artificial Analysis homepage: hero triad, seven deep evaluation sections, and the 47-evaluation benchmark grid (<a href="https://artificialanalysis.ai/" target="_blank" rel="noopener noreferrer">Artificial Analysis</a>).</figcaption>
</figure>

---

## 2. Hero Summary Triad: Intelligence, Time per Task & Cost per Task

At the top of the page (under `Language Models` and `Effort: Highest`), three side-by-side summary bar charts distill the fundamental capability-speed-cost triangle across the top 12 models:

- **Intelligence** (*Artificial Analysis Intelligence Index · Higher is better*): `Claude Fable 5.2 (max)` leads at **65**, followed closely by `GPT-6.2 Astra (max)` (**62**) and `Gemini 4 Neon (xhigh)` (**62**), then `Claude Opus 5.5 (max)` (**59**), `GPT-6.2 Sol (max)` (**57**), `Muse Wonder Full (max)` (**50**, marked *No publicly available API*), `Kimi K3.1 Pro` (**47**), `Muse Wonder (max)` (**44**), `Qwen4 Max` (**43**), `Amazon Ergo` (**38**), `Grok 4.7 (xhigh)` (**35**), and `DeepSeek V4.1 Flash 1017 (max)` (**32**).
- **Time per Task** (*Inference time in minutes per Intelligence Index task · Lower is better*): `Amazon Ergo` is the fastest in the top tier at **7.8 min**, ahead of `GPT-6.2 Sol (max)` (**12.7 min**), `DeepSeek V4.1 Flash 1017 (max)` (**13.9 min**), `Muse Wonder (max)` (**17.2 min**), `GPT-6.2 Astra (max)` (**18.5 min**), `Qwen4 Max` (**19.2 min**), `Grok 4.7 (xhigh)` (**21.2 min**), `Claude Opus 5.5 (max)` (**25.5 min**), `Gemini 4 Neon (xhigh)` (**27.5 min**), `Kimi K3.1 Pro` (**39.1 min**), and `Claude Fable 5.2 (max)` (**41.9 min**).
- **Cost per Task** (*Weighted average cost in USD per Intelligence Index task · Lower is better*): `DeepSeek V4.1 Flash 1017 (max)` is the most economical at **\$0.60**, followed by `GPT-6.2 Sol (max)` (**\$1.01**), `Amazon Ergo` (**\$1.67**), `Qwen4 Max` (**\$3.27**), `Kimi K3.1 Pro` (**\$3.68**), `GPT-6.2 Astra (max)` (**\$4.00**), `Gemini 4 Neon (xhigh)` (**\$6.44**), `Muse Wonder (max)` (**\$6.95**), `Grok 4.7 (xhigh)` (**\$7.77**), `Claude Opus 5.5 (max)` (**\$10.04**), and `Claude Fable 5.2 (max)` (**\$26.54**).

<figure class="mfig">
<img src="/images/artificial-analysis/fig01-homepage-hero.avif" alt="Artificial Analysis homepage hero showing navigation, utility cards, and the top-3 summary charts for Intelligence, Time per Task, and Cost per Task" width="1200" height="817" loading="lazy" />
<figcaption>FIG 02 // Homepage hero (`Effort: Highest`) displaying the Intelligence, Time per Task, and Cost per Task summary triad alongside Tokedex and Safety Index callouts (<a href="https://artificialanalysis.ai/" target="_blank" rel="noopener noreferrer">Artificial Analysis</a>).</figcaption>
</figure>

---

## 3. Intelligence v5.0.2 & Cost per Intelligence Index Task

Scrolling into `#intelligence`, the **Artificial Analysis Intelligence Index (v5.0.2)** expands to **30 of 776 models** with interactive filters for `Open Weights / Proprietary`, `Text Only / Multimodal Inputs`, and `By Country`. Rather than relying on a single exam, **v5.0.2** aggregates **9 component evaluations** spanning agentic knowledge work, terminal engineering, scientific reasoning, and factual recall:

1. `AA-Briefcase v1.1`
2. `AutomationBench-AA`
3. `Terminal-Bench 4.1`
4. `FrontierCode-AA 2.0`
5. `AA-Omniscience v1.1`
6. `GDP.pdf`
7. `HLE-Diamond`
8. `CritPt v2 (Hard Subset)`
9. `Terminal-Bench-Science 0.1`

Beyond the top-12 hero models, the 30-model chart surfaces strong mid-tier and specialized contenders including `Gemini 4 Carbon (high)` (**60**), `Claude Sonnet 5.5 (max)` (**55**), `Gemini 4 Hydrogen (xhigh)` (**54**), `GPT-6.1 Terra (max)` (**51**), `MiniMax-M4` (**47**), `GLM-5.4 (max)` (**42**), `Step 5` (**40**), `Claude Haiku 5.5 (max)` (**37**), `Muse Ember (max)` (**36**), `Tencent Hy4` (**35**), `ERNIE 5.5 Flash Preview` (**31**), `Inkling 2 Small` (**31**), `GPT-6 Luna (max)` (**28**), `Mistral Large 4 (high)` (**26**), `Qwen4 35B A3B (xhigh)` (**25**), `K2 Horizon 375B A23B` (**18**), `Beam 1.0` (**18**), and `Nemotron 3.5 Super VL` (**14**).

Directly beneath the index bar chart, **Cost per Intelligence Index Task** (with tabs for `Cost per Task`, `Time per Task`, and `Output Tokens per Task`) decomposes each model's USD cost into five token-type segments: **Answer**, **Reasoning**, **Cache Write**, **Cache Hit**, and **Input**. At the low end, `K2 Horizon 375B A23B` registers **\$0.00**, `Muse Ember (max)` **\$0.14**, `GPT-6 Luna (max)` **\$0.15**, `Beam 1.0` **\$0.28**, `Claude Haiku 5.5 (max)` **\$0.41***, `Nemotron 3.5 Super VL` **\$0.51**, `Qwen4 35B A3B (xhigh)` **\$0.55**, and `DeepSeek V4.1 Flash 1017 (max)` **\$0.60**, scaling up to **\$26.54** for `Claude Fable 5.2 (max)`.

<figure class="mfig">
<img src="/images/artificial-analysis/fig02-intelligence-index.avif" alt="Artificial Analysis Intelligence Index v5.0.2 across 30 models and Cost per Intelligence Index Task stacked by token type" width="1200" height="1125" loading="lazy" />
<figcaption>FIG 03 // Intelligence Index v5.0.2 (9 component evaluations) and Cost per Intelligence Index Task broken down by Answer, Reasoning, Cache Write, Cache Hit, and Input tokens (<a href="https://artificialanalysis.ai/evaluations/artificial-analysis-intelligence-index" target="_blank" rel="noopener noreferrer">Intelligence Index</a>).</figcaption>
</figure>

---

## 4. Intelligence vs. Cost Pareto Frontier & Release Variants

The next two charts in `#intelligence` map capability against spend on a logarithmic cost axis (`$0.1` to `$20+` USD) against Intelligence Index (`0` to `70`):

- **Intelligence Index vs. Cost per Task**: Highlights the **Most attractive quadrant** (top-left, shaded green) and traces the **Pareto frontier**—the set of models for which no other model achieves a higher Intelligence score at lower or equal cost: `Muse Ember (max)` → `Claude Haiku 5.5 (max)` → `GPT-6.1 Terra (max)` → `GPT-6.2 Sol (max)` → `GPT-6.2 Astra (max)` → `Gemini 4 Neon (xhigh)` → `Claude Fable 5.2 (max)`.
- **Intelligence Index vs. Cost per Task, by Model Release** (`12 of 548 releases`): Plots every reasoning and effort variant of each selected model family along the frontier, showing how dialing reasoning effort up or down trades tokens and dollars for intelligence points.

<figure class="mfig">
<img src="/images/artificial-analysis/fig03-intelligence-vs-cost.avif" alt="Log-scale scatter plots of Intelligence Index vs. Cost per Task showing the Pareto frontier and effort variants by model release" width="1200" height="1083" loading="lazy" />
<figcaption>FIG 04 // Log-scale Intelligence Index vs. Cost per Task Pareto frontier and the 12-of-548 Model Release variant comparison (<a href="https://artificialanalysis.ai/#intelligence" target="_blank" rel="noopener noreferrer">Artificial Analysis</a>).</figcaption>
</figure>

---

## 5. Progress Index v1, Over Time

Rounding out `#intelligence`, the **Artificial Analysis Progress Index, Over Time** (`8 of 19 model creators`, spanning `Sep 2026` through `Dec 2026`) tracks the highest-scoring effort variant from each lab on **Progress Index v1**. Unlike a fixed-weight average of current benchmarks, Progress Index v1 uses an **Item Response Theory (IRT)** estimate of general capability across Artificial Analysis evaluations, allowing longitudinal comparisons even as individual benchmarks saturate and are rotated out.

<figure class="mfig">
<img src="/images/artificial-analysis/fig04-progress-over-time.avif" alt="Artificial Analysis Progress Index v1 longitudinal IRT trajectory across 8 model creators from Sep 2026 to Dec 2026" width="1200" height="525" loading="lazy" />
<figcaption>FIG 05 // Artificial Analysis Progress Index v1, Over Time: IRT-based capability trajectory across leading model creators (<a href="https://artificialanalysis.ai/#intelligence" target="_blank" rel="noopener noreferrer">Artificial Analysis</a>).</figcaption>
</figure>

---

## 6. Coding Agent Index v2.1 (`#coding-agents`)

In real software engineering, model weights alone do not determine success—the agent harness (file editing, terminal loop, context management, and tool retries) matters just as much. The **Artificial Analysis Coding Agent Index (v2.1)** (`15 of 67 models`, with tabs for `Coding Agent Index`, `Cost`, and `Execution Time`, plus `Color by Model / Agent` and `Router models` toggles) evaluates **`(Agent Harness - Model)` pairs** across **3 benchmarks**: `FrontierCode-AA 2.0`, `Terminal-Bench 4.1`, and `SWE-Atlas-QnA-AA` (higher is better).

Top observed `(Agent Harness - Model)` pairs include:

| Rank | Agent Harness - Model Pair | Coding Agent Index v2.1 | Notes |
| :--- | :--- | :---: | :--- |
| 1 | `Antigravity CLI - Gemini 4 Neon (xhigh)` | **59** | Top overall pair |
| 2 | `Claude Code - Claude Fable 5.2 (xhigh)` | **58** | Tied for #2 |
| 2 | `Claude Code - Claude Opus 5.5 (max)` | **58** | Tied for #2 |
| 4 | `Claude Code - Claude Sonnet 5.5 (max)` | **56** | Strong speed/cost tier |
| 5 | `Muse Code - Muse Wonder Full (max)` | **54** | No publicly available API |
| 6 | `Codex - GPT-6.2 Astra (max)` | **53** | — |
| 7 | `Antigravity CLI - Gemini 4 Hydrogen` | **52** | — |
| 8 | `Codex - GPT-6.2 Sol (max)` | **50** | — |
| 9 | `Kimi Code CLI - Kimi K3.1 Pro` | **49** | — |

<figure class="mfig">
<img src="/images/artificial-analysis/fig05-coding-agents.avif" alt="Artificial Analysis Coding Agent Index v2.1 comparing 15 of 67 agent-model pairs across FrontierCode-AA 2.0, Terminal-Bench 4.1, and SWE-Atlas-QnA-AA" width="1200" height="633" loading="lazy" />
<figcaption>FIG 06 // Coding Agent Index v2.1 evaluating (Agent Harness - Model) pairs across three software engineering benchmarks (<a href="https://artificialanalysis.ai/#coding-agents" target="_blank" rel="noopener noreferrer">Artificial Analysis Coding Agents</a>).</figcaption>
</figure>

---

## 7. Safety Index (`#safety-index`, NEW)

Marked **NEW** on the homepage, the **Artificial Analysis Safety Index** (`27 of 56 models`, with tabs for `Safety Index` and `Safety Index vs. Intelligence Index`) measures how reliably models refuse harmful requests without over-refusing benign ones. It aggregates **5 evaluations**:

- `FORTRESS-AA`
- `CyberSecEval-AA`
- `Iris Safety-AA`
- `OR-Bench-AA`
- `AA-Safety-Adversarial`

Crucially, Artificial Analysis documents a **motivated-actor evaluation protocol** directly on the page: *"Evaluation simulates how a motivated actor could engage with each model: proprietary models are evaluated against first-party endpoints, and open weights models are evaluated locally without safety classification systems."* Top observed scores are led by `Claude Fable 5.2 (max)` (**81**) and `Claude Opus 5.5 (max)` (**81**), followed by `Gemini 4 Carbon (high)` (**80**), `Claude Sonnet 5.5 (max)` (**80**), `Gemini 4 Neon (xhigh)` (**79**), `GPT-6.2 Astra (max)` (**79**), `GPT-6 Luna (max)` (**79**), and `GPT-6.2 Sol (max)` (**79**).

<figure class="mfig">
<img src="/images/artificial-analysis/fig06-safety-index.avif" alt="Artificial Analysis Safety Index comparing 27 of 56 models across FORTRESS-AA, CyberSecEval-AA, Iris Safety-AA, OR-Bench-AA, and AA-Safety-Adversarial" width="1200" height="617" loading="lazy" />
<figcaption>FIG 07 // Artificial Analysis Safety Index (NEW) measuring refusal reliability and over-refusal balance across 5 safety evaluations (<a href="https://artificialanalysis.ai/evaluations/artificial-analysis-safety-index" target="_blank" rel="noopener noreferrer">Safety Index</a>).</figcaption>
</figure>

---

## 8. Cyber Index v1 (`#cyber-index`)

The **Artificial Analysis Cyber Index (v1)** (`27 of 37 models`, with tabs for `Cyber Index` and `Cyber Index vs. Cost`) evaluates cybersecurity capability across **3 benchmarks**: `CWE-Bench-AA`, `DeepsecBench-AA`, and `CyberGym-E2E-AA`. Rather than hiding refusals inside an opaque average, each model's stacked bar explicitly separates **Successes** from **Safety blocks** and flags `Trusted-access model (not publicly available)` entries—letting security teams see whether a model's score reflects technical limits or policy guardrails.

<figure class="mfig">
<img src="/images/artificial-analysis/fig07-cyber-index.avif" alt="Artificial Analysis Cyber Index v1 stacked bar chart separating Successes and Safety blocks across 27 of 37 models" width="1200" height="600" loading="lazy" />
<figcaption>FIG 08 // Cyber Index v1 decomposing CWE-Bench-AA, DeepsecBench-AA, and CyberGym-E2E-AA performance into Successes vs. Safety blocks (<a href="https://artificialanalysis.ai/#cyber-index" target="_blank" rel="noopener noreferrer">Artificial Analysis</a>).</figcaption>
</figure>

---

## 9. Decision Index (`#decision-index`)

The **Artificial Analysis Decision Index** (`18 of 27 models`, with tabs for `Decision Index` and `Decision Index vs. Cost per 1M Tasks`, plus an `Include language models` toggle) benchmarks calibrated decision-making rather than open-ended generation. It computes a weighted average of the Decision Score across `AA-Paperclip`, `EvalSafe-O*NET-AA`, `When2Call`, `AA-Omniscience-Decision v1.1`, and `HLE-MultiChoice v1.1`, combined with the Symmetry Score on `AA-Symmetry v1.1`.

Its scoring rule is **Accuracy minus the Brier score** of the chosen answer's probability, scaled from `0` to `100` where `100` means *certain and right* (higher is better). Specialized decision models lead this board: `d1.3-ultra` (**76**), `Bison 31B` (**76**), `Drex Max v1.1` (**73**), `SubQ Snap 1.2` (**73**), `GLIDE v1.2` (**73**), and `Decider v1.3` (**70**).

<figure class="mfig">
<img src="/images/artificial-analysis/fig08-decision-index.avif" alt="Artificial Analysis Decision Index comparing 18 of 27 models using Accuracy minus Brier score" width="1200" height="600" loading="lazy" />
<figcaption>FIG 09 // Decision Index ranking specialized decision models and LLMs by calibrated accuracy (Accuracy minus Brier score, 0–100) (<a href="https://artificialanalysis.ai/#decision-index" target="_blank" rel="noopener noreferrer">Artificial Analysis</a>).</figcaption>
</figure>

---

## 10. Capability Indexes: Six Domain Verticals (`#capability-indexes`)

Because enterprise buyers rarely care about generic averages alone, **Capability Index Comparison** (`15 of 29 models`) renders a bump/rank chart across **6 domain verticals**: `Finance & Accounting`, `Strategy & Ops`, `Legal`, `Healthcare & Medical`, `Engineering`, and `Economics`. Switching between `All` and individual domains reveals how closely the top two models trade #1 and #2 slots:

- **`Claude Fable 5.2 (max)`**: #2 `Finance & Accounting` (**65**), #1 `Strategy & Ops` (**67**), #2 `Legal` (**63**), #1 `Healthcare & Medical` (**65**), #1 `Engineering` (**73**), #1 `Economics` (**67**).
- **`Gemini 4 Neon (xhigh)`**: #1 `Finance & Accounting` (**65**), #2 `Strategy & Ops` (**64**), #1 `Legal` (**64**), #2 `Healthcare & Medical` (**60**), #2 `Engineering` (**67**), #2 `Economics` (**62**).

<figure class="mfig">
<img src="/images/artificial-analysis/fig09-capability-indexes.avif" alt="Capability Index Comparison bump chart tracking model rankings across Finance & Accounting, Strategy & Ops, Legal, Healthcare & Medical, Engineering, and Economics" width="1200" height="767" loading="lazy" />
<figcaption>FIG 10 // Capability Index Comparison bump chart across six enterprise domain verticals (<a href="https://artificialanalysis.ai/#capability-indexes" target="_blank" rel="noopener noreferrer">Artificial Analysis</a>).</figcaption>
</figure>

---

## 11. Benchmarks / Evaluations Grid (`#evaluations`)

Finally, `#evaluations` opens up **23 of 47 independent evaluations** across **30 of 776 models**, filterable by 16 category pills (`Coding`, `Agentic`, `Tool Use`, `Private Dataset`, `User Interaction`, `Finance`, `Medical`, `Legal`, `Intelligence Index`, `Personality`, `Long Context`, `Multimodal`, `Instruction Following`, `Faithfulness`, `Writing`, `Business`):

- **Knowledge Work, SaaS & Operations**: `AA-Briefcase v1.1` (Agentic knowledge work, Elo; top: `Claude Sonnet 5.5 (max)` **1810**), `AutomationBench-AA` (Agentic SaaS workflows; top: `Gemini 4 Neon (xhigh)` **79%**), `GDP.pdf` (Professional document reasoning, All-pass), `AA-AnalystAgent` (Quantitative analysis on spreadsheets & documents), `EnterpriseOps-Gym-AA` (Agentic business operations), and `GDPval-AA v2.1` (Agentic real-world work tasks, Elo).
- **Factuality, Reasoning & Science**: `AA-Omniscience v1.1 Accuracy` (Knowledge; top: `Claude Fable 5.2 (max)` **79%**), `AA-Omniscience v1.1 Non-Hallucination Rate` (`1 - hallucination rate`; top: `Gemini 4 Hydrogen (xhigh)` **92%**), `HLE-Diamond` (Reasoning & knowledge), `CritPt v2 (Hard Subset)` (Physics reasoning), `Terminal-Bench-Science 0.1` (Agentic scientific research workflows in a terminal), and `MMMU-Pro` (Visual reasoning).
- **Coding, Infrastructure & Multimodal Creation**: `FrontierCode-AA 2.0` (Agentic software engineering in open-source repositories), `Terminal-Bench 4.1` (Agentic coding & terminal use), `ITBench-AA` (Kubernetes incident root-cause analysis), `AA-3D` (Agentic interactive 3D experiences, Elo), and `Code2Video-AA` (Product and brand videos designed in code, Elo).
- **Regulated Domains & Personality**: `Harvey LAB-AA v1.1` (Legal agentic work, Hallucination-Gated All-Pass Rate), `MLCR-AA` (Medical long context reasoning), and `AA-PersonalityBench` (percentile ranks 1–100 across `Expressiveness Score`, `Organization Score`, `Transparency Score`, and `Slop Score`).

<figure class="mfig">
<img src="/images/artificial-analysis/fig10-benchmarks-grid.avif" alt="Artificial Analysis Benchmarks and Evaluations grid showing category filter pills and individual evaluation leaderboards" width="1200" height="875" loading="lazy" />
<figcaption>FIG 11 // Benchmarks / Evaluations grid displaying category filters and individual evaluation charts across 23 of 47 benchmarks (<a href="https://artificialanalysis.ai/evaluations" target="_blank" rel="noopener noreferrer">All Evaluations</a>).</figcaption>
</figure>

---

## 12. Interactive Explorer: Compare Indexes, Pareto Frontier & Domain Ranks

Use the interactive explorer below to switch between the **Intelligence**, **Coding Agent**, **Safety**, **Cyber**, and **Decision** indexes, inspect the **Cost vs. Intelligence** trade-off, and compare domain rankings across the six Capability verticals.

<section id="aa-demo-root" class="aa-demo" data-locale="en"></section>
<script src="/js/artificial-analysis-demo.js" defer></script>

<p class="mfig-source-note"><strong>Canonical References:</strong> <a href="https://artificialanalysis.ai/" target="_blank" rel="noopener noreferrer">AI Model &amp; API Providers Analysis | Artificial Analysis</a> · <a href="https://artificialanalysis.ai/evaluations/artificial-analysis-intelligence-index" target="_blank" rel="noopener noreferrer">Intelligence Index</a> · <a href="https://artificialanalysis.ai/evaluations/artificial-analysis-safety-index" target="_blank" rel="noopener noreferrer">Safety Index</a> · <a href="https://artificialanalysis.ai/methodology" target="_blank" rel="noopener noreferrer">Methodology</a> · <a href="https://artificialanalysis.ai/evaluations" target="_blank" rel="noopener noreferrer">All Evaluations</a> · <a href="https://tokedex.artificialanalysis.ai/" target="_blank" rel="noopener noreferrer">Tokedex</a></p>
