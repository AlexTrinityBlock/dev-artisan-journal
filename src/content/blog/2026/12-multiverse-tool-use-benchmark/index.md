---
title: "MultiVerse: Benchmarking Real-World Tool Use Across 5 Agent Harnesses"
description: "Inside Google DeepMind and MLCommons' MultiVerse benchmark (arXiv:2611.37957): 35 simulated services, 809 tools, 71,280 scored runs across 12 models × 5 harnesses, the 29.5% clarification cliff, 30.6% behavioral steering failures, and the -0.05 pp harness paradox."
pubDate: 2026-12-27T04:00:00+01:00
category: "AI Agents"
tags: ["AI Agents", "Tool Use", "Benchmark", "Agent Harnesses", "Evaluation", "Multi-Turn", "Instruction Following", "Google DeepMind"]
cardImage: "./cover.webp"
cardImageAlt: "MultiVerse benchmark cover featuring the ringed planet emblem and a framed preview of the multi-service desktop environment"
readTime: "12 min read"
featured: false
author: "Alex.Hsiao"
---

# MultiVerse: Benchmarking Real-World Tool Use Across 5 Agent Harnesses

Evaluating tool-using AI agents with clean, self-contained single-turn prompts misses almost everything that breaks in production. Real task delegation is incomplete (the agent must ask the user for missing facts), constrained (standing instructions dictate ordering, grounding, and tone), and mediated by an **agent harness**—the runtime shell that wraps a Large Language Model (LLM) with system prompts, tool schemas, context compaction, and retry loops. On November 27, 2026, researchers from Google DeepMind, Google, MLCommons, UCL, and Tel Aviv University introduced **MultiVerse** (*MULTI-serVice Evaluation of Real-world Steering and Elicitation*) to test all of these pressures simultaneously across **35 simulated services**, **809 tools**, **796 tasks**, and **71,280 scored attempts**.

<p class="mfig-source-note"><strong>Primary Sources:</strong> Paper: <a href="https://arxiv.org/abs/2611.37957" target="_blank" rel="noopener noreferrer">MultiVerse: A Trustworthy Tool-Use Benchmark for Real-World Task Delegation under Harnesses</a> (<a href="https://arxiv.org/html/2611.37957" target="_blank" rel="noopener noreferrer">HTML</a> · <a href="https://arxiv.org/pdf/2611.37957" target="_blank" rel="noopener noreferrer">PDF</a>) · Project Website &amp; Leaderboard: <a href="https://multiverse-benchmark.com/" target="_blank" rel="noopener noreferrer">multiverse-benchmark.com</a> · GitHub: <a href="https://github.com/google-deepmind/MultiVerse" target="_blank" rel="noopener noreferrer">google-deepmind/MultiVerse</a> · Dataset: <a href="https://huggingface.co/datasets/google/MultiVerse" target="_blank" rel="noopener noreferrer">google/MultiVerse (Hugging Face)</a>.</p>

## 1. Why Another Tool-Use Benchmark?

Existing tool-use benchmarks rarely reflect the full reality of delegating work to an agent. Among widely used evaluations surveyed by the authors, only `τ³-bench` includes an interactive user simulator, none breaks down instruction adherence by behavioral category, and none runs a full **model × harness matrix** on identical tasks. Even more problematic for leaderboard credibility, noisy infrastructure errors, overly strict assertions, and hallucinating user simulators routinely masquerade as agent failures.

MultiVerse organizes its design around **11 explicit dimensions**, split into **Realism (D1–D5)** and **Trustworthy Evaluation (D6–D11)**:

- **Realism (D1–D5):** Documented nested API schemas (`D1`), broad multi-service scope with distractor tools (`D2`), a responsive interactive multi-turn user simulator (`D3`), category-wise **behavioral steering** evaluation (`D4`—measuring how strictly an agent follows process/style/precondition rules separately from whether the final state is right), and cross-harness evaluation comparing a minimal baseline against end-user runtimes (`D5`).
- **Trustworthy Evaluation (D6–D11):** A hidden held-out test split to curb contamination (`D6`), final database-state verification rather than brittle call-sequence matching (`D7`), a self-contained deterministic sandbox (`D8`), **infra-error isolation** that retries quota/rate-limit/container faults instead of scoring them as failures (`D9`), human-audited simulators and verifiers (`D10`), and a right-sized task suite large enough for statistical power yet small enough for rigorous quality control (`D11`).

On the **Agentic Benchmark Checklist (ABC)**—a standardized rigor checklist for agent benchmarks—MultiVerse satisfies **28 of 33 applicable items (0.85)**, the highest score among the six benchmarks assessed in the paper.

## 2. Environment: 35 Simulated Services, 809 Tools, and Nested Schemas

MultiVerse re-implements 35 everyday work and personal services from public API documentation using deterministic local databases and **pseudo service names** to avoid brand leakage (for example, `gmail` → `gridwell_mail`, `jira` → `zira`, `slack` → `slick`, `stripe` → `strope`, `github` → `githut`, `salesforce` → `salespower`, `spotify` → `streamify`, `whatsapp` → `whatsup`, `confluence` → `docfluence`, `hubspot` → `hubscape`). Generic device utilities such as `clock`, `contacts`, `messages`, `notes_and_lists`, and `reminders` keep their descriptive names.

The scale and schema depth dwarf earlier simulated environments:

- **Engineering rigor:** 33K unit tests passing with **88% statement coverage** (ranging from 79% to 98% per service).
- **Schema complexity:** Across **809 tools**, each averages **3.2 top-level parameters** and **5.9 leaf parameters** (total individual fields once nested JSON objects are recursively flattened). At the extreme end, `salesforce.update_event` exposes 30 top-level parameters, and `google_slides.batch_update_presentation` contains **84 leaf fields nested 7 levels deep**—compared with AppWorld's 457 tools averaging 3.2 flat leaf parameters.
- **No leaked hints:** Each validation task exposes a median of **148.5 candidate tools** (up to 324) spanning a median of **6 services** (up to 9), and user prompts rarely name which service holds the needed data. Gold solutions execute a median of **17 tool calls** across at least 3 distinct tools and 2 or more services.

MultiVerse also ships a supplementary mock Desktop GUI (Graphical User Interface) covering all 35 services for inspecting initial/final state and visualizing tasks (not used during tool-call evaluation itself).

<figure class="mfig"><img src="/images/multiverse-tool-use-benchmark/official-gui-desktop.avif" alt="MultiVerse Desktop GUI showing simulated GridwellMail, Reminders, Calendar, and Messages windows in dark mode" width="1400" height="933" loading="lazy" /><figcaption>Figure 1: MultiVerse's supplementary Desktop GUI inspecting simulated service states (GridwellMail, Reminders, Calendar, and Messages) before a family-dinner coordination task. Source: <a href="https://arxiv.org/html/2611.37957" target="_blank" rel="noopener noreferrer">arXiv:2611.37957</a>.</figcaption></figure>

## 3. Task Suite, Reticent User Simulator, and Four-Verifier Pipeline

MultiVerse contains **796 tasks** across four settings designed to isolate single-turn execution, instruction following, and multi-turn clarification:

| Setting Code | Full Name | Core Capability Tested | Released Validation Split | Hidden Test Split |
| :--- | :--- | :--- | :---: | :---: |
| **`ST`** | Single-Turn | Cross-service tool selection and state execution with complete specs | 100 tasks | 100 tasks |
| **`IF`** | Instruction Following | Single-turn execution **plus** standing behavioral steering rules | 97 tasks | 100 tasks |
| **`MT`** | Multi-Turn | Eliciting missing task details from the user before acting | 100 tasks | 100 tasks |
| **`MTIF`** | Multi-Turn + IF | Multi-turn clarification **combined with** behavioral steering rules | 99 tasks | 100 tasks |
| **Total** | — | — | **396 tasks** | **400 tasks** |

Tasks were constructed adversarially: roughly 300 trained annotators and 60 independent quality-control (QC) reviewers iterated across 1,000 candidates. Each task was admitted only if a randomly assigned reference model (`GPT 5.4`, `Claude Opus 4.6`, or `Gemini 3.1 Pro`) **failed it under the minimal `Bare` baseline harness without hints**, while a guided gold trajectory passed every verifier. Ultimately, **394 of 396 (99.5%)** released validation tasks were solved at least once during evaluation.

### Five Harnesses Under Identical Constraints

Every model ran with high reasoning effort (where supported) and a **320 model-call cap** per attempt across five harnesses:

- **`Bare` (`B`):** Minimal baseline loop supplying only MultiVerse's general instructions and the task prompt via **MCP** (Model Context Protocol, the standard interface connecting LLMs to external tools).
- **`Hermes` (`H`):** [`NousResearch/hermes-agent`](https://github.com/NousResearch/hermes-agent) (pinned commit `023149f6`, MCP).
- **`OpenCode` (`OC`):** [`anomalyco/opencode`](https://github.com/anomalyco/opencode) (pinned `1.14.48`, MCP).
- **`OpenHands` (`OH`):** OpenHands SDK `1.40.1` (LiteLLM `1.94.0`, MCP).
- **`OpenClaw` (`OCl`):** [`openclaw/openclaw`](https://github.com/openclaw/openclaw) (fork of `v2026.4.20`, commit `115f05d5`). Unlike the other four, OpenClaw lacks native MCP support and uses **skills + a sandboxed shell** with on-demand `/discover` and `/discover/[service]` tool lookup.

To keep evaluation fair and prevent shortcutting, native terminal, Python execution, filesystem, and web tools were removed or sandboxed (before hardening, a Hermes agent actually uploaded an image to a temporary sharing site and passed). The authors also patched real harness integration bugs before scoring—including dropped Gemini 3 function-response IDs in Hermes, infinite streaming retries in OpenCode, mis-batched parallel tool calls in OpenHands `1.40.1`, and tool-call ID collisions plus dropped reasoning content during compaction in OpenClaw.

<figure class="mfig"><picture><source media="(max-width: 720px)" srcset="/images/multiverse-tool-use-benchmark/fig01-architecture-mobile.en.svg" width="600" height="792" /><img src="/images/multiverse-tool-use-benchmark/fig01-architecture-desktop.en.svg" alt="Architecture diagram of MultiVerse cross-harness evaluation: task inputs flow through Bare, Hermes, OpenCode, OpenHands via MCP or OpenClaw via Skills and /discover into a sandboxed 35-service DB, with infra-error isolation and a four-verifier pass gate" width="960" height="448" loading="lazy" /></picture><figcaption>Figure 2: MultiVerse evaluation pipeline. Identical tasks run through five constrained harnesses (4 via MCP, OpenClaw via Skills + <code>/discover</code>) against deterministic simulated databases. Transient infra errors are isolated and retried, and an attempt succeeds only if all applicable verifiers pass.</figcaption></figure>

### Reticent User Simulator & Four Complementary Verifiers

For `MT` and `MTIF` tasks, a **reticent user simulator** (`Gemini 3.5 Flash`) holds **268 hidden information items** across the 199 multi-turn validation tasks (median 1 per task). It answers *only* direct questions from its hidden state, declines off-topic prompts, and corrects explicitly stated wrong values only before an irreversible action is finalized. In a human audit of 100 conversations across 10 models and 5 harnesses, **97 / 100** showed zero guideline violations—a stark contrast to `τ²-bench`, where 40–47% of conversations inherited simulator errors from `τ-bench` (16% even in its narrow telecom domain).

An attempt passes **only when every applicable verifier passes**:

1. **Assertion code (deterministic):** Python assertions enforcing mandatory final database-state properties.
2. **DB-diff verifier (LLM judge, `Gemini 3.1 Pro`, 3-vote majority):** Compares database mutations against the gold diff and rubrics, allowing valid alternative paths (**97.5%** human audit agreement: 39/40 on Gemini vs. 156/160 on other models).
3. **Final-response verifier (LLM judge, `Gemini 3.1 Pro`, 3-vote majority):** Checks the agent's final reply against a reference response and rubrics (**92%** human audit agreement: 19/20 vs. 73/80).
4. **Instruction verifier (LLM judge, `Gemini 3.1 Pro`, 3-vote majority):** The **only** verifier that inspects the full **tool-call trajectory** alongside DB state and reply, auditing **1,046 rubrics across 731 behavioral instructions** in 9 categories (**100%** human audit agreement: 20/20 vs. 80/80).

## 4. Main Results: 12 Models × 5 Harnesses × 3 Runs (71,280 Attempts)

From August 25 to September 25, 2026, the authors evaluated **9 proprietary models** and **3 open-weight models** (served via OpenRouter with fixed `mxfp4` / `fp8` quantization—low-precision 4-bit microscaling and 8-bit floating-point formats) across all 5 harnesses, 396 validation tasks, and 3 independent runs—yielding **71,280 scored attempts**.

<figure class="mfig"><img src="/images/multiverse-tool-use-benchmark/official-main-results.avif" alt="MultiVerse main results heatmap showing 12 models across 5 harnesses and 4 task settings (ST, IF, MT, MTIF) with rank, mean, and standard deviation" width="996" height="462" loading="lazy" /><figcaption>Figure 3: Official MultiVerse validation success rates (3-run mean ± SD, standard deviation) across 12 models, 5 harnesses, and 4 settings. Headline averages weight <code>ST</code>, <code>IF</code>, <code>MT</code>, and <code>MTIF</code> equally. Source: <a href="https://arxiv.org/html/2611.37957" target="_blank" rel="noopener noreferrer">arXiv:2611.37957</a>.</figcaption></figure>

<div class="mv-fig3-legend">
<p class="mv-fig3-section-label">Figure 3 Legend (1): Four Task Settings in Plain Language</p>
<div class="mv-fig3-tasks">
<div class="mv-fig3-task"><div class="mv-fig3-task-head"><span class="mv-fig3-code">ST</span><span class="mv-fig3-task-title">Single-Turn</span></div><p class="mv-fig3-task-desc">Full info up front, no extra rules — just get it done cleanly.</p></div>
<div class="mv-fig3-task"><div class="mv-fig3-task-head"><span class="mv-fig3-code">IF</span><span class="mv-fig3-task-title">Follow Rules</span></div><p class="mv-fig3-task-desc">Full info plus strict process/format rules — shortcuts fail.</p></div>
<div class="mv-fig3-task"><div class="mv-fig3-task-head"><span class="mv-fig3-code">MT</span><span class="mv-fig3-task-title">Ask First</span></div><p class="mv-fig3-task-desc">Key details omitted — must ask the user instead of guessing.</p></div>
<div class="mv-fig3-task"><div class="mv-fig3-task-head"><span class="mv-fig3-code">MTIF</span><span class="mv-fig3-task-title">Ask + Rules</span></div><p class="mv-fig3-task-desc">Missing info plus standing rules — both required to pass.</p></div>
</div>
<p class="mv-fig3-section-label">Figure 3 Legend (2): Five Harness Code Mappings &amp; Official Icons</p>
<div class="mv-fig3-harnesses">
<div class="mv-fig3-harness"><img class="mv-fig3-logo" src="/images/multiverse-tool-use-benchmark/harnesses/bare-logo.svg" alt="Bare baseline harness emblem" width="36" height="36" loading="lazy" /><span class="mv-fig3-harness-code">B</span><span class="mv-fig3-harness-name">Bare</span><span class="mv-fig3-harness-meta">Minimal · MCP</span><span class="mv-fig3-harness-desc">Minimal control loop with prompt only and almost no wrapper.</span></div>
<a class="mv-fig3-harness" href="https://github.com/NousResearch/hermes-agent" target="_blank" rel="noopener noreferrer"><img class="mv-fig3-logo" src="/images/multiverse-tool-use-benchmark/harnesses/hermes-logo.avif" alt="Hermes official logo" width="36" height="36" loading="lazy" /><span class="mv-fig3-harness-code">H</span><span class="mv-fig3-harness-name">Hermes</span><span class="mv-fig3-harness-meta">023149f6 · MCP</span><span class="mv-fig3-harness-desc">NousResearch open-source runtime for tool-use workflows.</span></a>
<a class="mv-fig3-harness" href="https://github.com/anomalyco/opencode" target="_blank" rel="noopener noreferrer"><img class="mv-fig3-logo" src="/images/multiverse-tool-use-benchmark/harnesses/opencode-logo.svg" alt="OpenCode official logo" width="36" height="36" loading="lazy" /><span class="mv-fig3-harness-code">OC</span><span class="mv-fig3-harness-name">OpenCode</span><span class="mv-fig3-harness-meta">v1.14.48 · MCP</span><span class="mv-fig3-harness-desc">Open-source coding agent for structured MCP workflows.</span></a>
<a class="mv-fig3-harness" href="https://github.com/OpenHands/OpenHands" target="_blank" rel="noopener noreferrer"><img class="mv-fig3-logo" src="/images/multiverse-tool-use-benchmark/harnesses/openhands-logo.svg" alt="OpenHands official logo" width="36" height="36" loading="lazy" /><span class="mv-fig3-harness-code">OH</span><span class="mv-fig3-harness-name">OpenHands</span><span class="mv-fig3-harness-meta">SDK 1.40.1 · MCP</span><span class="mv-fig3-harness-desc">Open-source engineering SDK with sandboxed execution.</span></a>
<a class="mv-fig3-harness" href="https://github.com/openclaw/openclaw" target="_blank" rel="noopener noreferrer"><img class="mv-fig3-logo" src="/images/multiverse-tool-use-benchmark/harnesses/openclaw-logo.svg" alt="OpenClaw official logo" width="36" height="36" loading="lazy" /><span class="mv-fig3-harness-code">OCl</span><span class="mv-fig3-harness-name">OpenClaw</span><span class="mv-fig3-harness-meta">Skills + /discover</span><span class="mv-fig3-harness-desc">Open-source personal assistant using Skills + discovery.</span></a>
</div>
</div>

### Headline Rankings & Three-Run Consistency (`pass^3`)

Even the strongest frontier models leave substantial headroom, and **run-to-run reliability** drops sharply when requiring **pass³** (succeeding on all 3 independent runs of a task):

| Model | Route / Quant | Bare (%) | Hermes (%) | OpenCode (%) | OpenHands (%) | OpenClaw (%) | Mean (%) | All 3 / `pass^3` (%) | At Least Once (%) |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **GPT 6 Astra** | OpenAI API | **70.0** ±2.3 | **68.6** ±0.6 | **68.1** ±0.8 | **70.0** ±0.3 | **66.2** ±0.9 | **68.6** | **59.8** | 76.8 |
| **Gemini 3.8 Flash** | Gemini API | 67.3 ±1.7 | 65.0 ±1.1 | 65.9 ±0.7 | 66.6 ±2.1 | 61.9 ±2.0 | 65.3 | 52.4 | 76.4 |
| **Claude Fable 5** | Anthropic API | 67.1 ±2.9 | 62.3 ±0.6 | 66.0 ±1.5 | 67.4 ±1.3 | 61.9 ±0.6 | 65.0 | 51.0 | **77.6** |
| **GPT 5.6 Sol** | OpenAI API | 57.8 ±1.9 | 59.6 ±0.6 | 57.3 ±1.0 | 62.1 ±0.6 | 57.3 ±1.4 | 58.8 | 44.4 | 72.3 |
| **GPT 5.4** | OpenAI API | 55.7 ±1.0 | 55.9 ±1.2 | 53.1 ±2.6 | 55.1 ±1.0 | 49.7 ±2.3 | 53.9 | 33.9 | 72.9 |
| **Gemini 3.5 Flash** | Gemini API | 53.4 ±1.5 | 51.2 ±1.4 | 50.3 ±1.3 | 51.0 ±0.9 | 51.0 ±1.4 | 51.4 | 34.8 | 67.3 |
| **Kimi K3** *(open)* | OpenRouter (`mxfp4`) | 50.1 ±0.9 | 45.5 ±1.6 | 47.7 ±3.9 | 50.5 ±1.6 | 52.4 ±2.3 | 49.2 | 26.5 | 71.2 |
| **Claude Sonnet 5** | Anthropic API | 43.9 ±1.9 | 47.1 ±1.9 | 51.6 ±2.5 | 48.6 ±1.0 | 46.8 ±0.6 | 47.6 | 28.0 | 67.7 |
| **Gemini 3.1 Pro** | Gemini API | 37.7 ±0.9 | 38.3 ±0.9 | 39.9 ±0.4 | 40.3 ±1.9 | 41.6 ±0.5 | 39.6 | 19.7 | 60.2 |
| **Claude Opus 4.6** | Anthropic API | 38.3 ±1.9 | 37.9 ±2.6 | 38.7 ±2.1 | 38.0 ±0.4 | 39.4 ±0.4 | 38.5 | 24.1 | 53.2 |
| **GLM 5.2** *(open)* | OpenRouter (`fp8`) | 31.8 ±3.5 | 33.4 ±1.0 | 36.2 ±1.5 | 35.5 ±2.1 | 34.5 ±0.3 | 34.3 | 15.0 | 55.9 |
| **DeepSeek V4 Flash** *(open)* | OpenRouter (`fp8`) | 18.2 ±1.1 | 21.4 ±3.2 | 17.7 ±1.5 | 20.1 ±1.9 | 16.1 ±1.9 | 18.7 | 5.6 | 35.1 |
| **All models** | — | 49.3 | 48.9 | 49.4 | 50.4 | 48.2 | **49.2** | **32.9** | **65.6** |

Three structural takeaways stand out:

- **Top frontier vs. best open-weight:** `GPT 6 Astra + OpenHands` and `GPT 6 Astra + Bare` tie for the best pair at **70.0%**. The strongest open-weight pair, `Kimi K3 + OpenClaw`, hits **52.4%**—trailing the leader by **17.6 percentage points (pp)**.
- **The consistency gap is massive:** Across all 12 models, `At Least Once` averages **65.6%**, the per-run mean is **49.2%**, and strict **`pass^3` drops to 32.9%**. For `Kimi K3`, the gap between `At Least Once` (71.2%) and `pass^3` (26.5%) exceeds **44 pp**—a sobering metric for teams deploying agents into repeatable business workflows.
- **Global rank stability:** Bare ordering is preserved in **251 of 264** pairwise comparisons (66 model pairs × 4 end-user harnesses), and no model shifts by more than 2 places overall (though individual settings can shift up to 4 places).

## 5. Why Agents Fail: Behavioral Steering & The Clarification Cliff

Across all 36,223 failed attempts, **incorrect final service state** accounts for **95.0%** of `ST` failures and **92.9%** of `MT` failures. By contrast, **execution-completion failures** (hitting the call/token cap, refusals, or malformed tool calls) represent just **2.3%** of all failures. Agents rarely crash; they confidently produce the wrong outcome or break the rules along the way.

### Behavioral Steering: 30.6% Pass the Task Yet Break the Rules

In `IF` and `MTIF` settings, **30.6% of failed attempts pass every final database-state and final-response verifier**—they fail *only* because the agent violated a standing behavioral instruction along its trajectory. Checking only the end state would silently declare nearly a third of these failures a success.

<figure class="mfig"><img src="/images/multiverse-tool-use-benchmark/official-instruction-types.avif" alt="Heatmap of instruction violation rates across 9 rubric categories (1,046 rubrics total) for 12 models averaged over all 5 harnesses" width="1080" height="283" loading="lazy" /><figcaption>Figure 4: Violation rates across all 9 behavioral instruction categories (1,046 rubrics), averaged across all 5 harnesses. <em>Process Constraints</em> (16%), <em>Response Content &amp; Presentation</em> (15%), and <em>Clarification &amp; Assumptions</em> (13%) lead the error rates. Source: <a href="https://arxiv.org/html/2611.37957" target="_blank" rel="noopener noreferrer">arXiv:2611.37957</a>.</figcaption></figure>

Across all 1,046 rubrics, the all-model average violation rate is **11%**, led by **Process Constraints (16%)**, **Response Content and Presentation (15%)**, and **Clarification and Assumptions (13%)**. `Gemini 3.8 Flash` (3% overall), `GPT 6 Astra` (4%), and `GPT 5.6 Sol` (4%) lead in steering fidelity, while `DeepSeek V4 Flash` (28%) and `GLM 5.2` (17%) struggle most—especially on formatting and presentation rules (35% and 30% violation rates, respectively).

### The Clarification Cliff: Guessing Drops Success from 50.5% to 4.7%

On `MT` tasks—where critical facts are deliberately withheld from the prompt—**29.5% of all attempts (5,311 / 18,000) end after a single turn without ever asking the user a question**.

- **Without consultation:** **4.7%** success (248 / 5,311).
- **After receiving a user reply:** **50.5%** success.

Even those 248 lucky one-turn passes were rarely clever deduction: **68%** (169 attempts) happened to pick a model-typical default among visible candidates, **26%** (64) inferred from workspace clues, **4%** (10) guessed a matching prior value, and **1.2%** (3) were verifier false positives. Consultation rates vary wildly by model—from **47.7%** (`Gemini 3.5 Flash`) all the way to **96.2%** (`GPT 6 Astra`). In fact, `Gemini 3.8 Flash` posts the highest `ST` (81.0% on OpenHands) and `IF` (83.2% on Bare) scores in the entire benchmark, yet falls to **37.0%** on `MT`—far behind `GPT 6 Astra` (63.3%) and `Claude Fable 5` (59.0%).

<figure class="mfig"><picture><source media="(max-width: 720px)" srcset="/images/multiverse-tool-use-benchmark/fig02-failure-breakdown-mobile.en.svg" width="600" height="726" /><img src="/images/multiverse-tool-use-benchmark/fig02-failure-breakdown-desktop.en.svg" alt="Dual-panel monochrome editorial chart comparing the Multi-Turn clarification cliff (4.7% without asking vs 50.5% after reply) and diverging harness deltas vs Bare ranging from -15.2 pp to +13.7 pp around a -0.05 pp mean" width="960" height="444" loading="lazy" /></picture><figcaption>Figure 5: Two signature findings from MultiVerse. Left: ending an <code>MT</code> task without consulting the user collapses success from 50.5% to 4.7% (29.5% of attempts). Right: although the mean harness effect versus Bare is nearly zero (−0.05 pp), individual model × harness × setting deltas swing from −15.2 pp to +13.7 pp.</figcaption></figure>

In a stratified 200-failure manual/LLM taxonomy under `Bare`, each setting exhibits a distinct primary bottleneck:

- **`ST`:** **48%** retrieval miss, **24%** wrong target/value, **14%** unrequested change.
- **`IF`:** **36%** instruction violation only, **22%** wrong target/value, **12%** final-response defect.
- **`MT`:** **56%** clarification failure (didn't ask, guessed, or ignored the reply), **18%** retrieval miss.
- **`MTIF`:** **34%** instruction violation only, **14%** final-response defect, **12%** clarification failure, **12%** budget/refusal/malformed.

## 6. The Harness Paradox: −0.05 pp on Average, Massive Swings per Model

One of MultiVerse's most striking findings concerns the **agent harness**. Averaged across all 12 models and 4 settings, end-user harnesses differ from the minimal `Bare` loop by just **−0.05 percentage points** (excluding the three adversarial construction reference models gives **−0.10 pp**, 95% confidence interval [CI]: `−0.98` to `+0.82`). By harness, the all-model averages sit within roughly one point of Bare (`49.3%`): `Hermes 48.9% (−0.4 pp)`, `OpenCode 49.4% (+0.1 pp)`, `OpenHands 50.4% (+1.2 pp)`, and `OpenClaw 48.2% (−1.0 pp)`.

Yet **that near-zero mean hides huge, reproducible, model-specific swings**—in the same direction across all 3 runs:

<figure class="mfig"><img src="/images/multiverse-tool-use-benchmark/official-harness-delta.avif" alt="Diverging delta heatmap comparing Hermes, OpenCode, OpenHands, and OpenClaw against Bare for 6 selected models plus the all-model average" width="733" height="253" loading="lazy" /><figcaption>Figure 6: Harness delta relative to <code>Bare</code> (percentage points) for six representative models and the all-model average. Positive shifts appear in blue, negative shifts in red. Source: <a href="https://arxiv.org/html/2611.37957" target="_blank" rel="noopener noreferrer">arXiv:2611.37957</a>.</figcaption></figure>

- **Biggest consistent gains:** Under `OpenClaw` on `ST`, `Claude Sonnet 5` jumps **+13.7 pp**, `Claude Opus 4.6` jumps **+13.3 pp**, and `Kimi K3` jumps **+7.7 pp**. Under `OpenHands` on `MT`, `Claude Sonnet 5` gains **+10.3 pp**.
- **Biggest consistent drops:** Under `OpenClaw` on `MTIF`, `GPT 5.4` drops **−15.2 pp** and `Gemini 3.8 Flash` drops **−9.4 pp**. Under `OpenClaw` on `IF`, `GPT 6 Astra` drops **−11.3 pp** and `Gemini 3.8 Flash` drops **−10.7 pp**. Under `OpenHands` on `MT`, `Claude Opus 4.6` drops **−10.7 pp** (its unconsulted rate climbed from 30.3% to 42.7%).
- **Higher disagreement & tool overhead:** Rerunning the *exact same* model and harness disagrees on **21.7%** of tasks (`21.4%` Bare, `21.8%` end-user). Switching harnesses on the same run pushes disagreement to **24.7%** (+3.11 pp excess) and **26.5%** specifically between `Bare` and `OpenClaw`. On `MT`, OpenClaw's upper-quartile tool-call count hits **58 calls** (vs. 37–43 for MCP harnesses)—in an extreme trace, `GPT 5.6 Sol + OpenClaw` fired **151–159 tool calls** hunting across services for a fact only the user knew.
- **Weak inverse correlation:** Harnesses help weaker models slightly more than stronger ones (adjusted slope **−0.065 pp per pp**, 95% CI `−0.108` to `−0.022`; disjoint-half `r = −0.19`).

**Engineering takeaway:** A harness is not a universal accuracy multiplier. Switching harnesses changes *which* tasks pass, how aggressively the model asks clarifying questions, and how many tool calls it burns. Teams choosing a runtime must benchmark their **exact model + harness pairing** rather than relying on cross-model averages.

## 7. Honest Limitations & Caveats

The authors document six clear boundaries to keep in mind when interpreting MultiVerse scores:

1. **Simulated APIs omit live-service friction:** Authentication, webhooks, real quotas, and some complex request shapes are absent (for example, simulated Google Docs supports 5 of 40 `batchUpdate` request types).
2. **Reticent simulator narrows human dynamics:** Real users ramble, change their minds, or volunteer partial context; MultiVerse's simulator is intentionally narrow to minimize hallucinations.
3. **Verdict-assisted judge audit:** Human reviewers saw the judge's verdict and explanation when auditing 400 samples (overturning 12/400), and inter-annotator agreement is not reported.
4. **Same-family judges and simulator:** Both the user simulator (`Gemini 3.5 Flash`) and LLM judges (`Gemini 3.1 Pro`) come from the Gemini family. Audits show no sign of self-preference (DB-diff `39/40` vs. `156/160`; response `19/20` vs. `73/80`; instruction `20/20` vs. `80/80`), though the sample size can only rule out large biases.
5. **Restricted native harness tools:** Shell, Python, filesystem, and web tools were sandboxed or removed—so these numbers measure pure simulated tool orchestration, not unconstrained coding-agent deployments.
6. **Adversarial reference-model selection:** Tasks were filtered against `GPT 5.4`, `Claude Opus 4.6`, and `Gemini 3.1 Pro`. While excluding those three models leaves the headline harness findings intact (`−0.10 pp`), absolute rankings can still reflect subtle selection effects.

## 8. What Practitioners Should Take Away

1. **Measure `pass^3`, not just single-run accuracy:** A 15–45 pp gap between `At Least Once` and `pass^3` means single-run demos dramatically overestimate production reliability.
2. **Audit trajectories for behavioral steering:** Final-state assertions miss **30.6%** of `IF`/`MTIF` failures. If your product enforces confirmation gates, ordering, or grounding rules, your eval must inspect the full tool-call trace.
3. **Test clarification explicitly:** An agent that scores 80%+ on complete single-turn prompts can still collapse below 40% when forced to recognize missing facts and ask before acting.
4. **Never assume a harness transfers cleanly across models:** Pin versions, patch protocol bugs, and evaluate your target `(model, harness)` pair as a single coupled unit.

<p class="mfig-source-note"><strong>Verified Canonical Sources:</strong> <a href="https://arxiv.org/abs/2611.37957" target="_blank" rel="noopener noreferrer">MultiVerse: A Trustworthy Tool-Use Benchmark for Real-World Task Delegation under Harnesses (arXiv Abstract)</a> · <a href="https://arxiv.org/html/2611.37957" target="_blank" rel="noopener noreferrer">arXiv HTML</a> · <a href="https://arxiv.org/pdf/2611.37957" target="_blank" rel="noopener noreferrer">arXiv PDF</a> · <a href="https://multiverse-benchmark.com/" target="_blank" rel="noopener noreferrer">Official Website &amp; Leaderboard</a> · <a href="https://multiverse-benchmark.com/deep-dive.html" target="_blank" rel="noopener noreferrer">Deep-Dive Explorer</a> · <a href="https://github.com/google-deepmind/MultiVerse" target="_blank" rel="noopener noreferrer">GitHub Repository</a> · <a href="https://huggingface.co/datasets/google/MultiVerse" target="_blank" rel="noopener noreferrer">Hugging Face Dataset</a> · Harnesses: <a href="https://github.com/NousResearch/hermes-agent" target="_blank" rel="noopener noreferrer">Hermes</a>, <a href="https://github.com/anomalyco/opencode" target="_blank" rel="noopener noreferrer">OpenCode</a>, <a href="https://github.com/openclaw/openclaw" target="_blank" rel="noopener noreferrer">OpenClaw</a>.</p>
