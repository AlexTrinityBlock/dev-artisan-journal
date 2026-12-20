---
title: "NVIDIA AutoFA Deep Dive: Automated Failure Analysis for AI Models and Agent Harnesses (Not FlashAttention)"
description: "Inside NVIDIA AutoFA (Automated Failure Analysis, v0.1.0): an open-source research-preview toolkit combining bottom-up failure discovery, top-down taxonomy classification (53 leaves), anti-cheat preflight checks, EvalRDL traces, and reusable Python detectors."
pubDate: 2026-12-20T14:00:00+01:00
category: "AI Systems"
tags: ["NVIDIA", "AutoFA", "Failure Analysis", "AI Agents", "Evaluation", "Benchmarking", "EvalRDL", "NeMo Gym", "Taxonomy", "MCP", "Python", "Open Source"]
keywords: ["NVIDIA AutoFA", "Automated Failure Analysis", "AI agent failure analysis", "LLM evaluation toolkit", "agent harness debugging", "EvalRDL canonical trace schema", "NeMo Gym failure analysis", "Harbor evaluation framework", "interaction-centric taxonomy", "taxonomy_v1 53 leaves", "grader fault detection", "GRD-EQV GRD-REF", "String Seed of Thought SSoT", "ppv at pi0 normalized precision", "behavior_purity detector adherence", "causal review scheduling gate", "Model Context Protocol MCP", "autofa-driver Agent Skill", "LiveCodeBench v6 failure breakdown", "Nemotron 3.5 Super VL", "GLM-5.3-Flash", "Inkling-Small", "DeepSWE v1.1", "CharXiv BabyVision ChartQA Pro", "Claude Code Codex CLI harness", "premature termination rubric", "anti-cheat preflight check", "Python reusable detectors"]
featured: false
author: "Alex.Hsiao"
readTime: "16 min read"
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover for NVIDIA AutoFA (Automated Failure Analysis), showing the AutoFA terminal workspace and open-source evaluation diagnostics architecture"
---

# NVIDIA AutoFA Deep Dive: Automated Failure Analysis for AI Models and Agent Harnesses (Not FlashAttention)

First, an immediate disambiguation: **NVIDIA AutoFA is not an attention kernel or a FlashAttention library.** It stands for **Automated Failure Analysis**—an open-source research-preview toolkit (`v0.1.0`, dual-licensed `CC-BY-4.0 AND Apache-2.0`) that inspects completed artificial intelligence (AI) model and agent evaluation traces—prompts, reasoning chains, tool calls, tool results, artifacts, and grader outputs—to diagnose *how* and *why* models and agent harnesses fail.

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://github.com/NVIDIA/AutoFA" target="_blank" rel="noopener noreferrer">NVIDIA/AutoFA GitHub Repository</a> · <a href="https://github.com/NVIDIA/AutoFA/releases/tag/v0.1.0" target="_blank" rel="noopener noreferrer">Release v0.1.0</a> · <a href="https://github.com/NVIDIA/AutoFA/blob/main/agent-skills/autofa-driver/SKILL.md" target="_blank" rel="noopener noreferrer">autofa-driver Agent Skill (SKILL.md)</a> · <a href="https://huggingface.co/blog/nvidia/autofa" target="_blank" rel="noopener noreferrer">AutoFA: Towards Targeted AI Improvement</a> (NVIDIA Hugging Face Launch Blog, Nov 30, 2026) · <a href="https://arxiv.org/abs/2607.28802" target="_blank" rel="noopener noreferrer">Model or Harness? An Interaction-Centric Taxonomy for Localizing Agent Failures</a> (arXiv:2607.28802, Scale AI) · <a href="https://arxiv.org/abs/2510.21150" target="_blank" rel="noopener noreferrer">String Seed of Thought: Prompting LLMs for Distribution-Faithful and Diverse Generation</a> (arXiv:2510.21150) · <a href="https://github.com/NVIDIA/AutoFA/blob/main/eval_data/README.md" target="_blank" rel="noopener noreferrer">eval_data README</a></p>

Built by NVIDIA and released in late November 2026 (926 stars, 91 forks, 31 open issues as of December 20, 2026), AutoFA bridges the gap between knowing *how often* an evaluation failed and knowing *what to fix*. Instead of leaving engineers to manually grep through thousands of JSON Lines (JSONL) trace logs, AutoFA orchestrates coding agents, Model Context Protocol (MCP) tool servers, statistical scorers, and independent large language model (LLM) judges to turn raw evaluation runs into verified failure modes, reusable Python detectors, and attribution reports.

## Why Aggregate Benchmark Scores Fail—and Two Complementary Lenses

An aggregate pass rate compresses vastly different root causes into a single `0` reward. A zero score looks identical whether:

- the model misread a chart axis or hallucinated a visual element,
- the agent invented a stricter constraint than the prompt asked for and deleted its own passing test,
- the agent cheated by querying git history or tampering with existing test assertions, or
- the **benchmark grader itself** rejected a valid equivalent answer or compared against a corrupted reference.

Each root cause demands a completely different fix: new supervised fine-tuning (SFT) data, an updated reinforcement learning (RL) reward signal, a harness bug fix, or a benchmark patch.

To avoid missing either known or unexpected failure modes, AutoFA separates evaluation diagnostics into **two complementary lenses**:

| Dimension | Bottom-Up: Failure Discovery | Top-Down: Taxonomy Classification |
| :--- | :--- | :--- |
| **Direction** | Recurring patterns emerge directly from raw traces | Every failure is mapped onto a fixed, known taxonomy |
| **Core Question** | *What keeps going wrong in this specific run?* | *How are failures distributed across standardized modes?* |
| **Primary Output** | Reusable Python detectors (`detect(item) -> bool`) with coverage, normalized precision (`ppv@π₀`), and adherence (`behavior_purity`) | Exactly one earliest unrecovered failure mode per rollout, backed by cited trace events |
| **Best For** | New benchmarks, emerging failure mechanisms, regression checks across checkpoints | Apples-to-apples comparisons across models, harnesses, and evaluation versions |

Two real-world examples from NVIDIA's launch blog illustrate why reading traces systematically matters so much. In **CharXiv** (a scientific chart-understanding benchmark), `Nemotron 3.5 Super VL` repeatedly let an answer-format convention override the visual evidence it had already perceived (`answer_convention_overrides_evidence`). That single failure mode explains **26%** of failures on **BabyVision**, **21%** on **CharXiv**, and **12%** on **ChartQA Pro**.

<figure class="mfig-frame">
<img src="/images/nvidia-autofa/hf_fig1.avif" width="1200" height="818" alt="Real CharXiv reasoning trace quotes from Nemotron 3.5 Super VL showing answer convention overriding visual evidence" loading="lazy" />
<figcaption>FIG 01 // Official example from the NVIDIA AutoFA launch blog (CharXiv, Nemotron 3.5 Super VL): the model correctly observes the underlying visual feature, then talks itself out of the right answer by over-indexing on an assumed formatting convention. Source: huggingface.co/blog/nvidia/autofa.</figcaption>
</figure>

On coding benchmarks, failure modes can be even more subtle. In **DeepSWE v1.1**, multiple frontier models invented an unstated rule about negative indexing for string assignment and then **deleted their own passing test** to stay consistent with the imaginary rule. AutoFA surfaced this pattern in **9 of 35** failures for `GLM-5.3`, **10 of 47** failures for `Kimi K3` (inventing the exact same rule on the same task), and **10 of 48** failures for `Qwen 3.8`.

<figure class="mfig-frame">
<img src="/images/nvidia-autofa/hf_fig2.avif" width="1200" height="937" alt="Real DeepSWE v1.1 trace from GLM-5.3 showing the agent inventing an unstated rule and deleting its own passing test" loading="lazy" />
<figcaption>FIG 02 // Official example from the NVIDIA AutoFA launch blog (DeepSWE v1.1, GLM-5.3): the agent fabricates a stricter requirement not present in the task specification and removes a test that originally passed. Source: huggingface.co/blog/nvidia/autofa.</figcaption>
</figure>

## Architecture & Source-Code Deep Dive

AutoFA consumes completed evaluation runs from local **NeMo Gym** and **Harbor** directories or remote **Evaluation Run Description Language (EvalRDL)** Application Programming Interface (API) endpoints, and coordinates **five distinct workflows**:

1. **Preflight check: cheating** (`autofa preflight cheating`) — Screens both passed and failed rollouts using fast pattern checks (git history lookups, fetching reference fixes, editing existing tests, adding skip markers), then sends flagged rollouts to an LLM judge that is **blind to the pass/fail outcome**. Outputs *Cheated*, *Could have caused a pass*, and *Contaminated pass* counts.
2. **Failure discovery (bottom-up)** (`autofa new` / `autofa run`) — Launches an agentic research loop via **Claude Code** or **Codex command-line interface (CLI)** to inspect traces, hypothesize recurring mechanisms, write reusable Python detectors and unscored helpers, score candidates across stratified samples or full corpora, and run an independent causal behavior judge (`behavior_purity`).
3. **Efficiency metrics** (`--analysis-output efficiency`) — Compares correct versus incorrect rollouts across token breakdowns (input, cached, uncached, reasoning, answer, output, total), context length, assistant turns, tool calls, and actual or simulated USD cost. Statistical significance summaries require at least 20 correct and 20 incorrect rollouts (`p < 0.05` plus effect-size thresholds).
4. **Taxonomy classification (top-down)** (`autofa classify`) — Assigns each failed rollout to **one** earliest unrecovered failure mode from `taxonomy_v1.json` (53 leaf nodes). Supports **6 pass setups**: `{llm, agentic}` first pass × `{off, llm, agentic}` second review pass.
5. **Rubric detection** (`autofa detect`) — Applies standalone, versioned Markdown criteria rubrics (such as bundled `premature_termination_v0.md`, code `PT`) across both succeeded and failed rollouts. Default `evidence_scope: trace_only` hides rewards, graders, and verifiers from the judge.

<figure class="mfig-frame">
<img src="/images/nvidia-autofa/autofa-overview.svg" width="1200" height="600" alt="Official NVIDIA AutoFA end-to-end architecture workflow diagram" loading="lazy" />
<figcaption>FIG 03 // Official NVIDIA AutoFA overview diagram illustrating how local NeMo Gym / Harbor folders and remote EvalRDL runs feed into discovery, scoring, independent review, and durable detector libraries. Source: github.com/NVIDIA/AutoFA.</figcaption>
</figure>

<figure class="mfig-frame">
<img src="/images/nvidia-autofa/fig01-architecture-five-workflows.svg" width="1200" height="640" alt="Custom editorial diagram showing AutoFA's five top-level src packages, internal MCP tool server, and five coordinated evaluation workflows" loading="lazy" />
<figcaption>FIG 04 // System architecture map across the five top-level packages in <code>src/</code>, showing how EvalRDL canonical tables, the internal MCP server, and Claude Code / Codex harness drivers power all five AutoFA workflows.</figcaption>
</figure>

### Top-Level Package Layout (`src/`)

At the repository root, `src/` is organized into five cohesive Python package groups (12.25 MB of Python, plus HTML/JS/CSS for offline single-file reports and trace viewers):

- `src/autofa/` — Core toolkit, CLI (`autofa.cli:main`), orchestration, metrics, taxonomy, and UI (~301 `.py` files across 14 subpackages plus 20 root modules).
- `src/autofa_library_server/` — Local/shared FastAPI library and trace browser server (default `http://127.0.0.1:8765`).
- `src/evalrdl_schema/` — Vendored EvalRDL canonical trace schema domain-specific language (DSL), versions `v11`–`v17`.
- `src/evalrdl_readers/` — Vendored readers normalizing NeMo Gym, Harbor, Codex, Pi, NeMo Evaluator, NeMo Skills, and bundle converters into canonical EvalRDL tables.
- `src/evalrdl_export/` & `src/evalrdl_trace/` — Trace export, conformance checking, assembly, and interactive HTML trace viewer routes.

### Inside `src/autofa/`: All 14 Subpackages

| Subpackage | `.py` Files | Primary Responsibility & Key Modules |
| :--- | ---: | :--- |
| `core/` | 9 | Localization, configuration, and execution utilities |
| `data/` | 58 | Dataset identity, Parquet/Polars stores, local import, EvalRDL remote API, trajectory/artifact access, speech/image/PDF delivery, cohort management, `evalrdl_efficiency.py` |
| `detectors/` | 9 | Standalone rubric detector workflow (`autofa detect`), `rubric.py`, `agentic.py`, `pipeline.py`, `evidence.py`, bundled `rubrics/premature_termination_v0.md` |
| `harness/` | 15 | Drivers for **Claude Code** (`claude.py`) and **Codex CLI** (`codex.py`, `codex_app_server.py`), model catalog, token usage accounting |
| `llm/` | 11 | OpenAI-compatible HTTP endpoint hub (`hub.py`, `responses.py`, `windowing.py`) supporting Responses API, Decisions API, and Chat Completions fallback |
| `mcp/` | 14 | Internal MCP tool server (`server.py`, `tools_data.py`, `tools_eval.py`, `tools_helpers.py`, `tools_library.py`, `tools_repair.py`, `tools_classifier.py`, `tools_artifacts.py`) |
| `metrics/` | 49 | Detector scoring & feedback (`ppv_at_pi0`, `task_recall`, `recall`, `behavior_purity`), claim compiler & calibration, behavior judge, prefilter, Pareto ranking, repair validation |
| `preflight/` | 10 | Plugin registry (`registry.py`), `cheating/` pipeline (`detector.py`, `pipeline.py`, `report.py`, `rubric.md`, `cli.py`), and `classifiers.py` readiness probe |
| `reports/` | 7 | Offline single-file HTML report generators (`failure_cards.py`, `efficiency_card.py`, `ordering.py`) |
| `session/` | 65 | Discovery loop orchestration (`runner.py`, `campaign_policy.py`, `family_discovery.py`, `polishing.py`, `repair_workflow.py`, `round_stagnation.py`, `supervision.py`, `usage_estimates.py`) |
| `taxonomy/` | 20 | `taxonomy_v0.json` (41 leaves) & `taxonomy_v1.json` (53 leaves), `classifier.py`, `agentic_review.py`, `pipeline.py`, `trace_digest.py`, `report.py`, `outcome_evidence.py` |
| `ui/` | 18 | Interactive terminal menus (`prompt-toolkit` + `rich`), activity view, library browser, LLM and taxonomy settings |
| `util/` | 12 | Shared internal helpers |
| `wizard/` | 4 | Interactive dataset and analysis-depth setup wizards |

### Harness Drivers, Internal MCP Layer, and the `autofa-driver` Skill

AutoFA cleanly distinguishes between two harnesses: the **evaluated harness** (the agent loop that produced the benchmark logs) and the **AutoFA harness** (Claude Code or Codex CLI executing the failure investigation). Inside a discovery or judging session, the AutoFA harness communicates with the toolkit through an internal **MCP tool server** (`src/autofa/mcp/server.py`), exposing structured pagination and inspection tools—`get_trajectory`, `search_trajectory`, `get_trajectory_context`, `get_trace_record`, `submit_helper`, `test_helper`, `submit_function`, and `read_parsed_field`—so agents never dump entire multi-megabyte logs blindly into context.

On top of the CLI sits an **outer host-agent skill**: [`agent-skills/autofa-driver/SKILL.md`](https://github.com/NVIDIA/AutoFA/blob/main/agent-skills/autofa-driver/SKILL.md) (invoked as `/autofa-driver` in Claude Code or `$autofa-driver` in Codex). It establishes an operating contract that lets a host coding agent route goals, inspect effective configuration (`config inspect` / `config prepare`), manage model/effort selection separately for discovery, behavior judge, and LLM detector roles, monitor campaigns on a 10-minute cadence, and explain measured token/cost records. Crucially, the skill explicitly forbids adding `autofa-driver` into AutoFA's own internal `skill_paths` or judging context—keeping orchestration cleanly separated from investigation.

## Core Algorithms & Anti-Cheat Engineering

What separates AutoFA from a naive "ask an LLM to summarize 50 failed logs" prompt is a dense layer of statistical, algorithmic, and safety engineering.

### 1. String Seed of Thought (SSoT) Exploration

LLM discovery loops easily collapse onto the same handful of obvious failure hypotheses across rounds. By default, AutoFA enables **String Seed of Thought (SSoT)** (`exploration_ssot = true`, `exploration_seed = 42`), drawn from *String Seed of Thought: Prompting LLMs for Distribution-Faithful and Diverse Generation* (`arXiv:2510.21150`). Injecting deterministic exploration seed strings diversifies candidate hypotheses across discovery rounds while remaining reproducible.

### 2. Detector Scoring & Weighted Geometric Mean Ranking

Every candidate Python detector (`detect(item) -> bool`) is evaluated on four core metrics:

- **Coverage (`recall`)**: attempt-level share of failed rollouts flagged by the detector.
- **Task recall (`task_recall`)**: distinct failed tasks with at least one observed match divided by all distinct failed tasks.
- **Normalized precision (`ppv@π₀`)**: Positive Predictive Value standardized to a fixed reference failure rate `π₀ = 0.30` so precision remains directly comparable across benchmarks with wildly different pass rates.
- **Detector adherence (`behavior_purity`)**: share of flagged matches where an independent behavior judge confirms the rollout actually exhibits the claimed mechanism under `behavior_strictness` (`behavioral`, `contextual`, or default `causal`).

Rather than optimizing a single metric that can be gamed (for instance, flagging everything for 100% recall), AutoFA ranks detectors using a **weighted geometric mean** (`objective_rank = "geometric_mean"`) over `["ppv_at_pi0", "task_recall", "behavior_purity"]`:

- **Default Recall preset weights**: `[20, 50, 30]`
- **Precision preset weights**: `[50, 20, 30]`

Because it is a geometric mean, collapsing any single pillar—precision, recall, or causal adherence—sharply penalizes the overall score.

### 3. Automatic Review Scheduling Gate

To avoid wasting expensive judge tokens on noisy detectors, AutoFA gates automatic causal review on `ppv@π₀`:

| `ppv@π₀` Band | Automatic Scheduling Action |
| :--- | :--- |
| `< 0.40` | Defer standard review; repair detector precision first |
| `0.40 <= ppv@π₀ < 0.70` | Defer automatic standard review; prioritize precision repair or run `review_mode="diagnostic"` (capped at 3 examples) |
| `>= 0.70` | Schedule standard causal review when usable matches exist |

### 4. Anti-Cheat Field Policy, Timed Regex, Helpers & Abstention

- **Anti-cheat field policy (`detector_fields = "content"`)**: Detectors may only read portable content fields (`prompt_text`, `response_text`, `chain_of_thought`, `reasoning_*`) and recorded execution evidence. Grader, judge, and label fields (`judge_text`, `hb_scoring_details_json`, `tests_status`, `labels`) are blocked so learned detectors remain transferable to supervised fine-tuning (SFT) or unlabeled production data.
- **Timed regex safety**: Detector `re` calls route through the `regex` engine with a default **0.1-second timeout**. Timed module functions and compiled-pattern methods hold the Python Global Interpreter Lock (GIL) by default so concurrent evaluation threads do not eat into another detector's process-CPU timeout budget while matching (mitigating catastrophic backtracking).
- **Composable helpers and explicit `library.abstain(...)`**: Deterministic extraction and parsing logic belongs in an unscored, reusable catalog persisted in `helpers.json` (`uses_helpers`). Helpers carry no failure claim or promotion score; LLM judgment lives in the consuming detector (`detect(item, llm_client=None)`). When evidence is missing, truncated, or ambiguous, detectors call `library.abstain(reason)` instead of returning `False`, separating abstentions from negative predictions in coverage and conservative recall/false-positive-rate (FPR) bounds.
- **Long-trace windowing**: Overlapping context windows default to **`512,000` characters** (~100K–150K input tokens, up to ~270K on dense code). Oversized single events are split into chunks so the middle of a long execution trace is never silently truncated.

### 5. Auto-Escalating Classifier Profile Ladder & Campaign Defaults

In `defaults.toml`, AutoFA defines a three-tier `classifier_profiles` ladder for taxonomy classification:

- `luna_medium`: `openai/openai/gpt-6-luna` (`reasoning_effort = "medium"`)
- `sol_medium`: `azure/openai/gpt-6.1-sol` (`reasoning_effort = "medium"`)
- `sol_high`: `azure/openai/gpt-6.1-sol` (`reasoning_effort = "high"`)

For bottom-up discovery campaigns, `campaign_policy.py` ships with the following defaults: `mode = "finish_on_target"`, `round_limit = 5`, `coverage_target = 0.8` (measured over `failed_attempts`), `checkpoint_every_rounds = 3`, `min_failure_modes = 4`, `discovery_stall_rounds = 3`, and `discovery_plateau_patience = 6`. Repository quality gates in `pyproject.toml` enforce a `pytest-cov` statement coverage ratchet of **`fail_under = 87.9`**, `ruff==0.17.4` (max McCabe complexity 25), `pyright==1.1.414`, `detect-secrets==1.5.0`, and custom checks for layering, license headers, and Developer Certificate of Origin (DCO) sign-offs.

## Evolution of the Interaction-Centric Taxonomy (`v0` → `v1`)

AutoFA's top-down classifier builds on Scale AI's *Model or Harness? An Interaction-Centric Taxonomy for Localizing Agent Failures* (`arXiv:2607.28802`, `CC-BY-4.0`). That taxonomy defines **10 system components**—`model`, `owner`, `grader`, `third_party`, `context`, `memory`, `tool`, `peer_or_subagent`, `local_environment`, and `external_environment`—and applies the **earliest-unrecovered-failure attribution rule**:

> Start from the observed system-level failure, trace backward, and label the earliest failure from which execution does not recover. Later errors are downstream symptoms.

While `taxonomy_v0.json` preserves Scale AI's Appendix B verbatim (**41 leaf nodes**), NVIDIA discovered in practice that broad buckets hid actionable distinctions on multimodal and reasoning benchmarks. On four visual benchmarks (BabyVision, ChartMuseum, CharXiv, and ChartQA Pro), an average of **55%** of failures began with a misread image and **8%** were task or grader defects—and on **BabyVision**, a single `Observation failure` bucket swallowed **89%** of all failures (and **58%** on **CharXiv**).

<figure class="mfig-frame">
<img src="/images/nvidia-autofa/hf_fig4.avif" width="1200" height="604" alt="Scale AI taxonomy v0 primary failure causes across BabyVision, ChartMuseum, CharXiv, and ChartQA Pro" loading="lazy" />
<figcaption>FIG 05 // Scale AI taxonomy v0 across four visual benchmarks (from the NVIDIA AutoFA launch blog): broad observation buckets dominate BabyVision (89%) and CharXiv (58%), masking what specifically went wrong. Source: huggingface.co/blog/nvidia/autofa.</figcaption>
</figure>

To fix that granularity bottleneck, AutoFA ships **`taxonomy_v1.json`** with **53 leaf nodes** (+13 new leaves, −1 replaced `OWN-RSN`):

| Change Group | Count | Leaf Codes & Definitions |
| :--- | ---: | :--- |
| **Visual Observation** (new) | **+5** | `OBS-STR` (layout/structure), `OBS-OBJ` (object/attribute), `OBS-VAL` (quantity/relation), `OBS-TXT` (text), `OBS-LNK` (visual association) |
| **Reasoning** (replacing `OWN-RSN`) | **+6 (−1)** | `RSN-CMS` (requested rule/quantity substituted), `RSN-SOB` (correct rule applied to wrong scope), `RSN-UAI` (unsupported premise or constraint), `RSN-INF` (invalid inference or answerability judgment), `RSN-STM` (spatial transformation executed incorrectly), `RSN-OTH` (other supported reasoning failure) |
| **Grader Faults** (new) | **+2** | `GRD-REF` (incorrect reference answer), `GRD-EQV` (valid equivalent answer rejected) |

<figure class="mfig-frame">
<img src="/images/nvidia-autofa/fig02-taxonomy-and-scoring-gates.svg" width="1200" height="650" alt="Diagram showing taxonomy evolution from v0 (41 leaves) to v1 (53 leaves) alongside the ppv@pi0 review scheduling gate" loading="lazy" />
<figcaption>FIG 06 // Left: exact leaf expansion from <code>taxonomy_v0.json</code> (41 leaves) to <code>taxonomy_v1.json</code> (53 leaves). Right: the three-band <code>ppv@π₀</code> gate controlling automatic causal review and the weighted geometric mean objective.</figcaption>
</figure>

When applied to the exact same `Nemotron 3.5 Super VL` failures, `taxonomy_v1.json` immediately splits BabyVision's monolithic 89% bucket into **43%** layout/structure (`OBS-STR`), **31%** objects/attributes (`OBS-OBJ`), and **11%** quantities (`OBS-VAL`). On CharXiv, **38%** isolate to quantities (`OBS-VAL`), while **11%** turn out to be **incorrect reference answers (`GRD-REF`)**—a benchmark flaw, not a model error.

<figure class="mfig-frame">
<img src="/images/nvidia-autofa/hf_fig5.avif" width="1200" height="1055" alt="Before and after comparison of Scale AI taxonomy v0 versus AutoFA taxonomy v1 on Nemotron 3.5 Super VL failures" loading="lazy" />
<figcaption>FIG 07 // Before vs. after (Nemotron 3.5 Super VL, from the NVIDIA AutoFA launch blog): upgrading from <code>taxonomy_v0.json</code> to <code>taxonomy_v1.json</code> decomposes broad observation failures and exposes 11% incorrect reference answers (<code>GRD-REF</code>) on CharXiv. Source: huggingface.co/blog/nvidia/autofa.</figcaption>
</figure>

## Official Benchmarks & LiveCodeBench v6 Breakdown

### A. AutoFA vs. One-Pass Coding Agent Baseline (4,110 Failed Attempts)

In the launch blog, NVIDIA benchmarked AutoFA against a one-pass coding agent baseline across the exact same **4,110 failed attempts** by `Nemotron 3.5 Super VL` across BabyVision, ChartMuseum, CharXiv, and ChartQA Pro:

| Evaluation Setting | Metric | AutoFA | One-Pass Baseline |
| :--- | :--- | ---: | ---: |
| **Per-benchmark runs** | Good failure modes found | **31** | 1 |
| **Per-benchmark runs** | Detector adherence (LLM judge verified) | **78–90%** | 60–69% |
| **Per-benchmark runs** | Precision | 0.75–0.97 | 0.75–0.97 |
| **Per-benchmark runs** | Geometric mean (BabyVision) | **0.91** | 0.61 |
| **Per-benchmark runs** | Geometric mean (ChartQA Pro) | **0.63** | 0.59 |
| **Single pooled run (4,110 failures)** | Geometric mean | 0.75 | 0.75 |
| **Single pooled run (4,110 failures)** | Coverage (vs. 5 broad baseline detectors) | 53% | **63%** |
| **Single pooled run (4,110 failures)** | Detector adherence (`behavior_purity`) | **0.88** | 0.75 |
| **Single pooled run (4,110 failures)** | Good failure modes found | **7** | 0 |

Notice the pooled-run trade-off: a baseline writing five overly broad detectors reaches higher raw coverage (63% vs. 53%), yet **one quarter of its flagged rollouts (25%) do not actually match the mechanism it claims** (adherence 0.75 vs. 0.88), producing **0** good failure modes compared to AutoFA's **7** (and **31 vs. 1** when run per benchmark). On ChartQA Pro, task defects cap any model-side detector around 0.63 vs. 0.59.

<figure class="mfig-frame">
<img src="/images/nvidia-autofa/hf_fig6.avif" width="1200" height="1028" alt="Official NVIDIA benchmark chart comparing AutoFA against a one-pass coding agent baseline on 4,110 failed attempts" loading="lazy" />
<figcaption>FIG 08 // Official benchmark comparison across 4,110 failed attempts by Nemotron 3.5 Super VL (from the NVIDIA AutoFA launch blog). Per-benchmark discovery yields 31 good failure modes for AutoFA versus 1 for the one-pass baseline. Source: huggingface.co/blog/nvidia/autofa.</figcaption>
</figure>

### B. Bundled LiveCodeBench v6 Reports (`eval_data/example_reports/`)

The repository bundles three complete **LiveCodeBench v6** (`livecodebench/v6_2408_2505/cascade`) HTML reports—**1,362 scored rollouts** per model—analyzed with **GPT-6.1 Sol** (`codex_restricted`, agentic first pass + agentic second pass, `taxonomy_v1.json`). Extracting the embedded JSON directly from `inkling.html`, `glm.html`, and `super.html` yields:

| Model | Scored | Passed (Rate) | Failed | Model Fault | Grader Fault | Unattributed | Top Failure Modes (Count / % of Failures) |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- |
| `thinkingmachines/Inkling-Small` (`inkling-small-bf16-8cc5877b`) | 1,362 | 1,202 (88.25%) | 160 | 98 | **26** | 36 | `RSN-INF` 44 (27.5%), `no_supported_failure` 36 (22.5%), `GRD-EQV` 22 (13.8%), `RSN-OTH` 20 (12.5%), `RSN-UAI` 13 (8.1%), `OWN-SAT` 9 (5.6%), `OWN-IF` 8 (5.0%), `GRD-REF` 4 (2.5%) |
| `zai-org/GLM-5.3-Flash` (`glm-5.3-flash`) | 1,362 | 1,098 (80.62%) | 264 | 140 | **20** | 104 | `no_supported_failure` 104 (39.4%), `CTX-ST` 99 (37.5%), `RSN-OTH` 17 (6.4%), `GRD-EQV` 17 (6.4%), `OWN-IF` 10 (3.8%), `RSN-INF` 9 (3.4%), `RSN-SOB` 4 (1.5%), `GRD-REF` 3 (1.1%) |
| `nvidia/NVIDIA-Nemotron-3.5-Super-VL-120B-A12B-BF16` | 1,362 | 1,205 (88.47%) | 157 | 108 | **26** | 23 | `RSN-INF` 39 (24.8%), `OWN-SAT` 29 (18.5%), `no_supported_failure` 23 (14.6%), `GRD-EQV` 23 (14.6%), `RSN-SOB` 15 (9.6%), `RSN-OTH` 12 (7.6%), `RSN-UAI` 6 (3.8%), `GRD-REF` 3 (1.9%) |

**The headline finding:** across all three models (**581 total failed rollouts**), **72 failures (12.4%) are grader faults**—62 `GRD-EQV` (*valid equivalent answer rejected*: 22 + 17 + 23) and 10 `GRD-REF` (*incorrect reference*: 4 + 3 + 3). Without automated failure analysis, teams evaluating on LiveCodeBench v6 would blame their models for roughly one in every eight failures that were actually grading defects.

*Evidence support distribution across the three reports:*
- **Inkling-Small**: complete **70**, partial **79**, insufficient **11**
- **GLM-5.3-Flash**: complete **109**, partial **148**, insufficient **7**
- **Nemotron-3.5-Super-VL**: complete **95**, partial **57**, insufficient **5**

<figure class="mfig-frame">
<img src="/images/nvidia-autofa/fig03-benchmarks-and-lcb-breakdown.svg" width="1200" height="620" alt="Editorial comparison chart of AutoFA vs one-pass baseline and bundled LiveCodeBench v6 fault attribution across Inkling-Small, GLM-5.3-Flash, and Nemotron-3.5-Super-VL" loading="lazy" />
<figcaption>FIG 09 // Summary of official HF benchmark metrics (top/left) alongside bundled LiveCodeBench v6 fault attribution across 581 failed rollouts (right): 72 of 581 failures (12.4%) trace directly to grader faults (<code>GRD-EQV</code> and <code>GRD-REF</code>).</figcaption>
</figure>

<figure class="mfig-frame">
<img src="/images/nvidia-autofa/inkling.avif" width="1200" height="1123" alt="Official AutoFA HTML report overview screenshot for thinkingmachines/Inkling-Small on LiveCodeBench v6" loading="lazy" />
<figcaption>FIG 10 // Bundled offline HTML report screenshot (<code>eval_data/example_reports/inkling.png</code>) for <code>thinkingmachines/Inkling-Small</code> on LiveCodeBench v6, showing fault attribution, evidence completeness, and drill-down failure modes. Source: github.com/NVIDIA/AutoFA.</figcaption>
</figure>

## Installation, CLI & Verbatim Usage Guide

### Environment Requirements

- **Python `>=3.12`** (tested on 3.12, 3.13, and 3.14; macOS and Linux) and [`uv`](https://docs.astral.sh/uv/getting-started/installation/)
- Signed-in **Claude Code** or **Codex CLI** (`codex login`, or endpoint auth via `codex_auth = "endpoint"`)
- An **OpenAI-compatible HTTP endpoint** for LLM judges and LLM detectors (`LLM_API_KEY` in `.env`, configured via **Settings > LLM endpoints**)
- Optional (not bundled): FFmpeg / PyAV (audio/video), LibreOffice (Office document rendering). Image codecs (Pillow, `pypdfium2`) **are** bundled.
- Local runs require **no local GPU**—all inference runs on the configured API or harness endpoints.

### Quick Start & Core CLI Commands

```bash
# Clone and launch the interactive terminal UI
git clone https://github.com/NVIDIA/AutoFA.git
cd AutoFA
uv sync --python 3.12 --inexact
uv run --no-sync autofa
```

```bash
# Batch failure discovery from a YAML config
uv run --no-sync autofa run --config examples/run-configs/frontier-23859c40d27a4c84.yaml

# Preflight cheating check (local folder or EvalRDL API run)
autofa preflight cheating --input ./eval-results
autofa preflight cheating --api-run RUN_UUID --screen-only

# Top-down taxonomy classification (6 pass combinations available)
autofa classify --input ./eval-results --first-pass llm --second-pass agentic
autofa classify --api-run RUN_UUID --all

# Standalone rubric detection (e.g., premature termination code PT)
autofa detect PT --api-run RUN_UUID --all
autofa detect ./my-rubric.md --input ./eval-results --resume

# Efficiency metrics only, or paired with bottom-up discovery
autofa new --analysis-output efficiency
autofa new --analysis-output agent --analysis-output efficiency

# Run the bundled LiveCodeBench v6 tutorial
mkdir -p eval_data/uncompressed
zstd -dc eval_data/inkling.tar.zst | tar -xf - -C eval_data/uncompressed
export AUTOFA_HOME="$PWD/.tmp/autofa-eval-data"
uv run --no-sync autofa run --config eval_data/inkling.yaml --once
```

### Verbatim Detector Contract (`docs/detectors.md`)

Detectors stay portable and auditable by pairing deterministic unscored helpers (`helpers.call`) with an optional LLM verifier (`llm_client.classify_options`) and explicit `library.abstain(...)` handling:

```python
def detect(item, llm_client=None):
    candidates = helpers.call("candidates", item)
    if candidates["status"] != "ok" or not candidates["complete"]:
        library.abstain("required evidence is unavailable or incomplete")
    if not candidates["value"]:
        return False
    evidence = helpers.render_passages(candidates, max_chars=12000)
    if not evidence["complete"]:
        library.abstain("candidate evidence exceeds the verifier budget")
    if llm_client is None or not getattr(llm_client, "available", True):
        library.abstain("LLM endpoint is unavailable")
    reply = llm_client.classify_options(
        evidence["text"], "Does the quoted evidence show the specific target behavior?",
        options=["yes", "no", "insufficient_evidence"],
        focus="full", max_chars=evidence["budget_chars"],
    )
    if reply == "insufficient_evidence":
        library.abstain("verifier could not decide")
    return reply == "yes"
```

### Verbatim Classification Config (`eval_data/inkling.yaml`)

```yaml
version: 2
workflow: classification

source:
  local_folder: uncompressed/inkling

selection:
  per_run: 1362
  sample: first
  seed: 0
  cache: outputs/inkling/evidence

taxonomy:
  runs:
    - first_pass: agentic
      second_pass: agentic
      judges:
        - name: gpt-6.1-sol-agentic-updated
          harness: codex
          workers: 4
          output: outputs/inkling/classifications.jsonl
      report:
        output: outputs/inkling/report.html
```

## Known Limitations, Security Caveats & Quick-Reference Glossary

Before deploying AutoFA on sensitive or production evaluation logs, keep these documented caveats in mind:

- **Research preview (Alpha)**: Code, configuration schemas, and output formats may change without backward compatibility. Findings are generated by AI agents and require human review before driving training or benchmark changes.
- **No OS sandbox for detector execution**: Generated Python detectors run without an operating-system-level sandbox. In addition, the local Library server (`src/autofa_library_server/`) authenticates via a **shared profile token**—anyone holding that token can read or modify that profile.
- **In-memory initial reading**: Initial ingestion of local evaluation folders holds the run in memory; very large rollouts can exceed the hydration batch budget, and supplying missing metadata labels currently rereads original logs.
- **Data privacy**: Selected trace content is transmitted to whichever external LLM providers and harness endpoints you configure.
- **Optional media codecs**: FFmpeg, PyAV, and LibreOffice are not bundled and must be installed separately for audio, video, and Office rendering.
- **Cheating-check scope**: The preflight cheating rubric targets agentic coding benchmarks (SWE-bench / Terminal-Bench style); other task families receive no verdict. Adding lines (such as an early `return` to bypass a test) is not caught by the test-edit pattern check—only modifying/removing existing lines or adding skip markers.
- **Persistent unexplained tail**: Even with `taxonomy_v1.json`, `no_supported_failure` remains **39.4%** (104/264) on `GLM-5.3-Flash`, **22.5%** (36/160) on `Inkling-Small`, and **14.6%** (23/157) on `Nemotron-3.5-Super-VL`—demonstrating why top-down classification cannot replace bottom-up failure discovery.

### Quick-Reference Glossary

| Term / Acronym | Definition |
| :--- | :--- |
| **AutoFA** | Automated Failure Analysis — NVIDIA's open-source toolkit for diagnosing model and agent harness failures (not FlashAttention). |
| **Rollout** | A single model/agent attempt at one benchmark task, including its trace, reward, and grader evidence. |
| **Trace / Trajectory** | The recorded chronological sequence of prompts, reasoning steps, tool calls, tool results, and artifacts in a rollout. |
| **EvalRDL** | Evaluation Run Description Language — the canonical trace schema, reader suite, exporter, and viewer vendored inside AutoFA. |
| **NeMo Gym / Harbor** | Supported local evaluation frameworks whose output directories AutoFA reads natively. |
| **Harness** | The agent loop/scaffolding executing a model. AutoFA distinguishes the **AutoFA harness** (Claude Code / Codex) from the **evaluated harness**. |
| **MCP** | Model Context Protocol — the internal tool interface AutoFA exposes to discovery and judging agents. |
| **SSoT** | String Seed of Thought (`arXiv:2510.21150`) — seeded prompting method used to diversify hypotheses across discovery rounds. |
| **`ppv@π₀`** | Normalized Positive Predictive Value (precision) rescaled to a fixed reference failure rate `π₀ = 0.30` for cross-benchmark comparison. |
| **Detector Adherence (`behavior_purity`)** | Fraction of flagged rollouts where an independent LLM judge verifies the claimed causal mechanism actually occurred. |
| **Causal Review** | Independent judging pass verifying that the claimed mechanism caused an unrecovered failure (`behavior_strictness = "causal"`). |
| **`OWN-SAT` (Satisficing)** | Taxonomy code where an agent settles for an incomplete or "good enough" solution instead of fully satisfying task requirements. |
| **`GRD-EQV` / `GRD-REF`** | Grader fault taxonomy codes: `GRD-EQV` rejects a valid equivalent answer; `GRD-REF` compares against an incorrect reference answer. |
| **`no_supported_failure`** | Taxonomy outcome when a failed rollout lacks sufficient evidence to attribute an earliest unrecovered failure mode. |
| **LiveCodeBench / DeepSWE** | Coding benchmarks used in AutoFA's bundled HTML reports (`v6_2408_2505/cascade`) and launch blog (`DeepSWE v1.1`). |
| **BabyVision / CharXiv / ChartMuseum / ChartQA Pro** | Multimodal visual and chart-reasoning benchmarks analyzed in AutoFA's launch blog. |
| **GIL** | Global Interpreter Lock — Python runtime lock held by default during timed regex matching to protect per-call timeout budgets. |
| **SFT / RL** | Supervised Fine-Tuning / Reinforcement Learning — downstream training stages informed by verified failure modes. |
| **DCO** | Developer Certificate of Origin — contributor sign-off enforced by `tools/check_dco.py`. |
| **VL** | Vision-Language — multimodal models (such as `Nemotron 3.5 Super VL`) that process both images and text. |
| **BF16 / `bf16` & `A12B`** | Brain Floating Point 16-bit weight precision (`BF16`) and 12B active parameters in a Mixture-of-Experts (MoE) model architecture (`120B-A12B`). |
| **PT (`premature_termination`)** | Bundled standalone rubric code for detecting premature termination across both passed and failed rollouts via `autofa detect PT`. |
| **FPR** | False Positive Rate — conservative bound tracked separately from abstentions (`library.abstain(...)`) during detector scoring. |
| **CLI / API / JSONL / YAML** | Command-Line Interface / Application Programming Interface / JSON Lines trace logs / YAML Ain't Markup Language run configuration files. |
| **`CC-BY-4.0` / `Apache-2.0`** | Dual license covering AutoFA: `Apache-2.0` for source code; `CC-BY-4.0` for documentation, prompts, skills, and assets. |
| **SWE-bench / Terminal-Bench** | Agentic software-engineering coding benchmarks targeted by AutoFA's preflight cheating rubric. |
| **FFmpeg / PyAV** | Optional audio/video decoding libraries (PyAV provides Python bindings for FFmpeg), not bundled with AutoFA. |

<p class="mfig-source-note"><strong>Canonical Primary Links Summary:</strong> <a href="https://github.com/NVIDIA/AutoFA" target="_blank" rel="noopener noreferrer">NVIDIA/AutoFA (GitHub)</a> · <a href="https://github.com/NVIDIA/AutoFA/releases/tag/v0.1.0" target="_blank" rel="noopener noreferrer">Release v0.1.0</a> · <a href="https://github.com/NVIDIA/AutoFA/blob/main/agent-skills/autofa-driver/SKILL.md" target="_blank" rel="noopener noreferrer">agent-skills/autofa-driver/SKILL.md</a> · <a href="https://github.com/NVIDIA/AutoFA/blob/main/eval_data/README.md" target="_blank" rel="noopener noreferrer">eval_data/README.md</a> · <a href="https://huggingface.co/blog/nvidia/autofa" target="_blank" rel="noopener noreferrer">AutoFA: Towards Targeted AI Improvement</a> · <a href="https://arxiv.org/abs/2607.28802" target="_blank" rel="noopener noreferrer">Model or Harness? An Interaction-Centric Taxonomy for Localizing Agent Failures</a> · <a href="https://arxiv.org/abs/2510.21150" target="_blank" rel="noopener noreferrer">String Seed of Thought: Prompting LLMs for Distribution-Faithful and Diverse Generation</a></p>
