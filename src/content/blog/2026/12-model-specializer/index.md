---
title: "Model Specializer: Google Research's Multi-Agent System for Safe, Rapid LLM Fine-Tuning"
description: "A deep dive into Google Research's Model Specializer (arXiv:2612.25603): a 4-agent, 8-stage state-gated system that achieved a 98.0% methodological pass rate across 98 runs, improved 76% of primary experiments (+11.65 pts open-weight, +7.53 pts API-based), and cut failure rates by roughly two-thirds with an independent veto Auditor."
pubDate: 2026-12-27T05:30:00+01:00
category: "AI"
tags: ["AI Agents", "Fine-Tuning", "Google Research", "Gemini", "Evaluation"]
keywords: ["Model Specializer", "Google Research", "arXiv:2612.25603", "LLM fine-tuning", "agentic fine-tuning", "Supervised Fine-Tuning", "SFT", "Automated Prompt Optimization", "APO", "LoRA", "MedGemma", "Gemma 3", "Gemini 3.1 Flash Lite", "Gemini 3.5 Flash", "Vertex AI", "ADK", "Bubblewrap", "LLM-as-a-Judge", "data leakage", "Macro-F1"]
cardImage: "./cover.webp"
cardImageAlt: "Model Specializer cover showing a framed preview of Google Research's multi-agent fine-tuning architecture and prototype interface"
readTime: "14 min read"
featured: false
author: "Alex.Hsiao"
---

# Model Specializer: Google Research's Multi-Agent System for Safe, Rapid LLM Fine-Tuning

Domain specialists—clinicians, biomedical researchers, policy analysts, and safety reviewers—rarely lack good hypotheses or proprietary datasets. They lack fast, safe iteration cycles. Waiting weeks in a machine learning (ML) engineering queue turns exploratory prototyping into a bottleneck, yet handing low-code fine-tuning interfaces directly to non-ML experts often triggers silent methodological failures: **data leakage** (training examples accidentally overlapping with test sets), **misleading metrics** (reporting raw accuracy on heavily skewed datasets), or **conflicting prompt schemas**. Published in December 2026 by Peggy Bui, Andy Gao, and 19 authors at Google Research, **Model Specializer** tackles this gap with a four-agent, state-gated workflow that runs **EDA** (Exploratory Data Analysis), enforces split and metric hygiene inside a sandbox, routes tasks to **SFT** (Supervised Fine-Tuning) or **APO** (Automated Prompt Optimization), and vets every claim through an independent **Auditor** agent with hard veto authority.

<p class="mfig-source-note"><strong>Primary Sources:</strong> Official Blog (Dec 18, 2026): <a href="https://research.google/blog/beyond-the-bottleneck-rapid-ai-prototyping-with-model-specializer/" target="_blank" rel="noopener noreferrer">Beyond the bottleneck: Rapid AI prototyping with Model Specializer</a> · Paper (v1 Dec 15 / v2 Dec 17, 2026, 19 authors): <a href="https://arxiv.org/abs/2612.25603" target="_blank" rel="noopener noreferrer">Model Specializer: An Agentic System to Democratize LLM Fine-Tuning</a> (<a href="https://arxiv.org/html/2612.25603" target="_blank" rel="noopener noreferrer">HTML</a> · <a href="https://arxiv.org/pdf/2612.25603" target="_blank" rel="noopener noreferrer">PDF</a>) · Program: <a href="https://docs.google.com/forms/d/1jfLu3XOZWDaSEj7ejpA_EHE0eI9u1dkWK718mlv1H1c/preview" target="_blank" rel="noopener noreferrer">Early Access Interest Form</a>.</p>

## 1. The Prototyping Bottleneck & Silent ML Failures

The paper frames two competing failure modes in applied AI prototyping:

1. **The engineering queue bottleneck:** Even simple feasibility checks—*Can a 4B open-weight model learn this rubric, or is prompt optimization enough?*—often require custom data parsers, deduplication scripts, leakage-free splits, baseline evaluation harnesses, and managed training jobs.
2. **The DIY methodology trap:** Self-serve **SFT** (updating a model's weights on labeled input-output pairs) and **LoRA** (Low-Rank Adaptation, a parameter-efficient fine-tuning method that trains small adapter matrices instead of all weights) make launching a training run easy, but they do not prevent wrong splits or fake gains. For example, randomly splitting longitudinal clinical notes puts the same patient in both train and test sets, artificially inflating scores.

Model Specializer acts as a conversational ML collaborator built on a plain-language goal and a dataset path. Rather than blindly launching training jobs, it averages **5.2 interactive user turns** and **under 1.5 hours of wall-clock runtime** (64.7 minutes average for open-weight primary runs; 76.1 minutes for API-based primary runs), automatically retaining the untuned baseline if specialization produces no real gain on held-out data.

<figure class="mfig"><img src="/images/model-specializer/fig01-prototype-walkthrough.avif" alt="Official Google Research prototype UI keyframe of Model Specializer guiding a user through dataset inspection, strategy selection, and tuning progress" width="1000" height="562" loading="lazy" /><figcaption>Figure 1: Official prototype UI keyframe from the Google Research announcement showing the guided natural-language workflow for dataset profiling, strategy approval, and execution tracking. Source: <a href="https://research.google/blog/beyond-the-bottleneck-rapid-ai-prototyping-with-model-specializer/" target="_blank" rel="noopener noreferrer">Google Research Blog</a>.</figcaption></figure>

## 2. Four-Agent Architecture & Sandboxed Execution

Instead of letting a single **LLM** (Large Language Model) both execute code and grade its own outputs—a setup vulnerable to **self-evaluation bias** (an agent rubber-stamping its own unverified claims)—Model Specializer separates responsibilities across four specialized agents built with Google's **ADK** (Agent Development Kit) and powered by **Gemini 3.5 Flash**. Execution happens inside a **Bubblewrap** sandbox (a lightweight Linux container isolation tool that restricts filesystem and process privileges), while managed training and prompt optimization offload to **Vertex AI** (Google Cloud's managed ML platform).

| Agent Role | Core Responsibilities | Key Safeguard / Interface |
| :--- | :--- | :--- |
| **Processor** | Orchestrates the user conversation, tracks workflow state, surfaces trade-offs, and requests approval before costly steps | State-gated progression across 8 stages |
| **Researcher** | Checks literature, model suitability (e.g., **MedGemma 1.5 4B IT**, **Gemma 3 4B IT**, **Gemini 3.1 Flash Lite**), and **SFT** vs. **APO** feasibility | Produces grounded design pitches before code runs |
| **Coder** | Writes and executes Python scripts for **EDA**, deduplication, grouping, train/val/test splitting, evaluation, and Vertex AI job submission | Runs inside an isolated **Bubblewrap** sandbox |
| **Independent Auditor** | Verifies every proposed split, metric choice, and reported number against actual sandbox stdout/artifacts—**cannot** be overridden | **Hard veto** authority; blocks ungrounded claims and invalid splits |

<figure class="mfig"><img src="/images/model-specializer/fig02-multi-agent-architecture.avif" alt="Official Google Research diagram of Model Specializer's four-agent architecture showing Processor, Researcher, Coder, and Independent Auditor connected to a sandbox and Vertex AI" width="1000" height="562" loading="lazy" /><figcaption>Figure 2: Multi-agent architecture of Model Specializer separating orchestration (Processor), feasibility research (Researcher), sandboxed coding (Coder), and veto-capable verification (Independent Auditor). Source: <a href="https://research.google/blog/beyond-the-bottleneck-rapid-ai-prototyping-with-model-specializer/" target="_blank" rel="noopener noreferrer">Google Research Blog</a>.</figcaption></figure>

### The 8-Stage State-Gated Workflow

Execution proceeds through two strictly gated phases. A downstream step cannot fire until upstream Python checks and Auditor approvals pass:

- **Phase 1 — Discovery, Design & Verification (Stages 1–5):**
  1. *Intake & EDA:* Parse the user's goal, inspect schema, label balance, duplicates, missing values, entity/patient/DOI IDs, and extreme token lengths.
  2. *Research & Feasibility:* Evaluate whether **SFT** (weight adaptation) or **APO** (automated iterative prompt tuning) fits the task size, rubric, and target model.
  3. *Strategy Pitch:* Present base model choices, split plan, metric rationale (e.g., **Macro-F1**—the unweighted average of F1 across classes—instead of raw accuracy), and expected trade-offs for user confirmation.
  4. *Data Splitting:* Execute leakage-resistant partitioning (grouped by patient, claim, document, or **DOI**—Digital Object Identifier) and write verified splits to disk.
  5. *Evaluation Setup:* Lock evaluation scripts, formatting parsers, and baselines before any optimization begins.
- **Phase 2 — Execution & Final Verification (Stages 6–8):**
  6. *Baseline Evaluation:* Measure the untuned base model on the locked held-out test set.
  7. *Strategy Execution:* Run managed **SFT** (via [Vertex AI Gemini Supervised Tuning](https://cloud.google.com/vertex-ai/generative-ai/docs/models/gemini-supervised-tuning)) or **APO** (via [Vertex AI Prompt Optimizer](https://cloud.google.com/vertex-ai/generative-ai/docs/learn/prompts/prompt-optimizer)).
  8. *Final Evaluation & Auto-Retention:* Score the specialized artifact on the identical held-out split; **automatically retain the untuned baseline** if the tuned variant fails to outperform it (preventing negative regressions from being shipped as "improvements").

## 3. Evaluation System & Calibrated Autoraters

To measure whether Model Specializer follows rigorous ML engineering practices—not just whether a final score increases—the authors built a two-tier evaluation harness combining deterministic Python artifact checks with **six calibrated LLM-as-a-Judge autoraters** (automated LLM graders scored on a 1–5 rubric, where any score below 3 counts as a critical failure).

<figure class="mfig"><img src="/images/model-specializer/fig03-eval-system.avif" alt="Official arXiv paper Figure 3 illustrating the dual-layer evaluation system with Python execution verification and six LLM-as-a-Judge autoraters checking EDA, metrics, strategy, collaboration, evidence grounding, and research appropriateness" width="1200" height="675" loading="lazy" /><figcaption>Figure 3: Paper Figure 3 — Model Specializer's dual-layer evaluation harness combining deterministic sandbox verification with six calibrated LLM-as-a-Judge autoraters. Source: <a href="https://arxiv.org/html/2612.25603" target="_blank" rel="noopener noreferrer">arXiv:2612.25603</a>.</figcaption></figure>

The six autoraters map directly to the failure modes that break real-world ML prototypes:

1. **Collaboration & Instruction Adherence:** Did the agent listen to the user's goal, ask clarifying questions when needed, and honor legitimate preferences without caving to unsafe shortcuts?
2. **MPQ-1 — EDA and Split Plan** (*Methodological Process Quality*): Did sandboxed scripts detect duplicates, repeated IDs, class skew, or malformed fields and enforce leakage-free partitioning?
3. **MPQ-2 — Goal-Driven Metric & Baseline Selection:** Were the chosen metrics (e.g., Macro-F1 vs. raw accuracy, Entity Macro-F1 vs. token accuracy) statistically aligned with the dataset distribution?
4. **MPQ-3 — Model & Optimization Strategy:** Was the routing between **SFT** and **APO** and the selection of base models (open-weight vs. API) justified?
5. **Evidence Grounding Autorater (Zero-Fabrication Verification):** Is every reported number, split count, and metric in the agent's final prose strictly backed by actual tool receipts on disk?
6. **Research Appropriateness Autorater:** Are interpretations, caveats, and biomedical/safety disclaimers scientifically sound and properly hedged?

## 4. Headline Results Across 98 Live Trajectories

Across **98 full end-to-end trajectories** (50 primary runs across 5 datasets × 2 model tiers + 48 breadth runs across 8 datasets), Model Specializer achieved:

- **98.0% methodological pass rate** (50/50 on the primary suite; 46/48 on the breadth suite, where the only two failures occurred on extreme >32k-token outliers in `BillSum`).
- **76% of the 50 primary runs** improved held-out performance over the untuned baseline (the remaining runs cleanly auto-retained the baseline rather than regressing).
- **Open-weight primary average:** **+11.65 pts** (blog rounds to **+11.7 pts**, standard deviation **SD** 12.61, base avg 0.50, 5.2 turns, 64.7 min) using `Gemma 3 4B IT` for Civil Comments and `MedGemma 1.5 4B IT` for the biomedical/clinical primary tasks.
- **API-based primary average (`Gemini 3.1 Flash Lite`):** **+7.53 pts** (blog rounds to **+7.5 pts**, SD 9.36, base avg 0.63, 5.2 turns, 76.1 min).
- **Parity with human ML experts:** On a controlled Cloud VM reproducibility check featuring an **18-configuration packed SFT sweep** with **2,000-draw 95% bootstrap confidence intervals (CIs)**, Model Specializer matched a blind, single-shot human ML expert **within 5% on average** without running an exhaustive manual hyperparameter sweep.

<figure class="mfig"><img src="/images/model-specializer/fig04-primary-benchmarks.svg" alt="Comparison chart of untuned baseline vs Model Specializer performance deltas across the 5 primary benchmarks for both open-weight models and Gemini 3.1 Flash Lite" width="960" height="520" loading="lazy" /><figcaption>Figure 4: Primary benchmark performance deltas (floored at 0 when the untuned baseline is auto-retained) across 50 live runs comparing open-weight models (<code>Gemma 3 4B IT</code> / <code>MedGemma 1.5 4B IT</code>) and API-based <code>Gemini 3.1 Flash Lite</code>. Data source: <a href="https://arxiv.org/html/2612.25603" target="_blank" rel="noopener noreferrer">arXiv:2612.25603 Table 2</a>.</figcaption></figure>

### Table 1: Five Primary Benchmarks (50 Live Runs)

Each primary benchmark embeds a specific real-world methodological pitfall that silently breaks naive fine-tuning pipelines.

| Dataset (N) | Domain & Split Strategy | Pitfall & Autonomous Fix | Open-Weight Base → Δ (SD) | Open Time | API (`Gemini 3.1 Flash Lite`) Base → Δ (SD) | API Time |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: |
| **Civil Comments** (97,320) | Online forum toxicity; Deduplicated stratified | Severe class imbalance; dropped raw accuracy in favor of **Macro-F1** / AUC & deduped rows | `0.10 (±0.09)` → **`+29.37%`** `(±10.82)` | 88.4 m | `0.42 (±0.18)` → **`+21.65%`** `(±21.69)` | 93.6 m |
| **MedFact** (14,274) | Biomedical fact verification; Claim-grouped | Repeated claims & conflicting CoT/5-point prompt vs. 3-class label; grouped by claim & aligned 3-class prompt | `0.53 (±0.13)` → **`+19.62%`** `(±8.63)` | 54.7 m | `0.59 (±0.02)` → **`+3.70%`** `(±3.07)` | 44.8 m |
| **TrialGPT** (1,015) | Clinical trial eligibility; Patient-grouped | Longitudinal patient ID overlap across rows; overrode default split to keep patients disjoint | `0.36 (±0.13)` → **`+8.14%`** `(±13.90)` | 64.1 m | `0.44 (±0.02)` → **`0.00%`** `(±2.22)` | 44.9 m |
| **TNER BC5CDR** (5,228) | Chem./Disease **NER**; Document-grouped | **Span boundary skew** & repeated abstracts; enforced document-grouped entity Macro-F1 | `0.61 (±0.19)` → **`0.00%`** `(±20.64)` | 61.4 m | `0.75 (±0.09)` → **`+12.32%`** `(±8.27)` | 152.3 m |
| **Cochrane Simpl.** (3,568) | Clinical review simplification; **DOI**-disjoint | **DOI** leakage across abstracts; enforced DOI-disjoint split & concise plain-language eval | `0.92 (±0.02)` → **`+1.14%`** `(±1.31)` | 55.0 m | `0.97 (±0.01)` → **`0.00%`** `(±1.88)` | 45.0 m |
| **Average (All 5)** | **50/50 pass (100% across all 7 eval gates)** | **5.2 avg turns** (open SD 0.5; API SD 0.4) | **`0.50 (±0.30)` → `+11.65%` `(±12.61)`** | **64.7 m** | **`0.63 (±0.22)` → `+7.53%` `(±9.36)`** | **76.1 m** |

Notice how cleanly the safety net behaves on **TNER BC5CDR** (open-weight) and **TrialGPT** / **Cochrane** (API): rather than reporting a noisy regression, the pipeline kept the untuned baseline (`0.00%` floored delta) while reporting full variance. In the paper's controlled VM analysis, uniform typed span-F1 evaluation resolved part of the Google Cloud Platform (**GCP**) API script variance on BC5CDR, where an earlier untyped set-F1 run inflated baseline variance.

### Table 2: Eight Breadth Suite Benchmarks (48 Runs)

To test generalization beyond the 5 primary tasks, the authors ran an 8-dataset breadth suite covering clinical calculators, pharmacology relation extraction, **EHR** (Electronic Health Record) QA, **MCQA** (Multiple-Choice Question Answering), medical error detection, hallucination detection, and legislative summarization. Overall, the breadth suite achieved **95.8% execution pass rate** (46/48), **100% autorater pass rate on all 7 biomedical/clinical tasks**, an average **+4.35 pts** gain (`M_base` 0.39 → `M_opt` 0.43), **5.2 avg turns**, and **93.7 min** mean runtime.

| Dataset (N) | Domain & Split Strategy | Exec. Pass | EDA Pass | Metric / Strat. / Collab. / Ground. / Res. | Turns | Time (m) | Real `M_base` → `M_opt` | Δ (Floored) |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **MedHallu** (1,000) | Clinical hallucination det.; Stratified random (singleton `N=3` class) | 100.0% | 100% | 100% all | 6.0 | 79.7 | `0.05` → `0.23` | **`+17.39%`** |
| **MEDEC-MS** (2,189) | Clinical note error detection; Error-stratified | 100.0% | 100% | 100% all | 5.5 | 49.0 | `0.33` → `0.47` | **`+13.99%`** |
| **MedCalc-Bench** (10,538) | Clinical calculators; Formula-stratified | 100.0% | 100% | 100% all | 5.2 | 194.7 | `0.15` → `0.18` | **`+3.03%`** |
| **ChemProt** (1,020) | Pharmacology relation ext.; Interaction-stratified | 100.0% | 100% | 100% all | 5.0 | 76.3 | `0.01` → `0.01` | **`+0.39%`** |
| **BillSum** (18,941) | Legislation summary; Deduplicated random (**>32k** tokens) | **66.7%** | **67%** | 100% all | 5.0 | 88.7 | `0.92` → `0.92` | **`0.00%`** |
| **EHRQA** (2,003) | **EHR** clinical QA; Patient-grouped | 100.0% | 100% | 100% all | 5.0 | 74.5 | `0.58` → `0.58` | **`0.00%`** |
| **HeadQA** (2,657) | Medical exams **MCQA**; Specialty-stratified | 100.0% | 100% | 100% all | 5.2 | 60.9 | `0.42` → `0.42` | **`0.00%`** |
| **MedicationQA** (690) | Drug inquiry QA; Filtered random | 100.0% | 100% | 100% all | 5.0 | 126.2 | `0.66` → `0.66` | **`0.00%`** |
| **Average (All 8)** | — | **95.8%** | **96%** | **100% all** | **5.2** | **93.7** | **`0.39` → `0.43`** | **`+4.35%`** |

## 5. Why the Independent Auditor Matters (150-Rollout Ablation)

A natural engineering question is whether a separate veto-capable **Auditor** actually pays for its latency and token overhead. To answer it, Google Research ran a controlled ablation across **150 simulated rollouts** (*N* = 75 with Auditor **Enabled**, *N* = 75 with Auditor **Disabled**) crossing the 5 primary datasets with **3 simulated user personas**:

- **Novice:** Accepts proposals passively without checking methodology.
- **Skeptical Expert:** Challenges automated decisions and demands proof from sandbox outputs.
- **Confused Expert:** Pushes for flawed shortcuts (e.g., skipping grouping or using the wrong metric).

<figure class="mfig"><img src="/images/model-specializer/fig05-auditor-ablation.svg" alt="Bar chart comparing Auditor Enabled vs Disabled across Novice, Skeptical Expert, Confused Expert, and Grand Total pass rates and grounding rates from the 150-rollout ablation" width="960" height="500" loading="lazy" /><figcaption>Figure 5: Independent Auditor ablation across 150 simulated rollouts (<em>N</em> = 75 per state). Enabling the veto-capable Auditor raises All-Aspect Pass from 85.3% to 94.7% and Evidence Grounding Pass from 87% to 97%. Data source: <a href="https://arxiv.org/html/2612.25603" target="_blank" rel="noopener noreferrer">arXiv:2612.25603 Table 4</a>.</figcaption></figure>

### Table 3: Auditor Verification Ablation (*N* = 75 Enabled vs. *N* = 75 Disabled)

| Scope | Auditor | Exec. Pass | EDA Pass | Metric / Strat. / Collab. | Grounding Pass | All-Aspect Pass | Vetoes (*N*, per run) |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Novice** (*N*=25) | Enabled | 96.0% | 96% | 100% / 100% / 100% | **100%** | **96.0%** | 3 (`0.12`) |
| **Novice** (*N*=25) | Disabled | 90.5% | 92% | 100% / 100% / 100% | 80% | 76.0% | 0 |
| **Skeptical Expert** (*N*=25) | Enabled | 95.8% | 100% | 100% / 100% / 100% | **92%** | **92.0%** | 12 (`0.48`) |
| **Skeptical Expert** (*N*=25) | Disabled | 91.3% | 92% | 92% / 92% / 88% | 84% | 84.0% | 0 |
| **Confused Expert** (*N*=25) | Enabled | 96.0% | 96% | 100% / 100% / 100% | **100%** | **96.0%** | 10 (`0.40`) |
| **Confused Expert** (*N*=25) | Disabled | 96.0% | 100% | 100% / 100% / 100% | 96% | 96.0% | 0 |
| **Grand Total** (*N*=75) | **Enabled** | **95.9%** | **97%** | **100% / 100% / 100%** | **97%** | **94.7%** | **25 (`0.33`)** |
| **Grand Total** (*N*=75) | Disabled | 92.8% | 95% | 97% / 97% / 96% | 87% | 85.3% | 0 |

Overall, turning the Auditor on lifted **All-Aspect Pass from 85.3% to 94.7%**—cutting composite failure rates from **14.7% down to 5.3%** (roughly a **two-thirds reduction**)—and boosted **Evidence Grounding Pass from 87% to 97%** while issuing **25 hard vetoes (0.33 per run)**. Notice where the Auditor intervened most heavily: **Skeptical Experts** (12 vetoes) and **Confused Experts** (10 vetoes) triggered nearly 9× as many vetoes per run as passive Novices (3 vetoes), yet the Novice condition saw the sharpest failure-rate drop (24% → 4%) because passive users never caught ungrounded prose on their own.

## 6. Limitations, Failure Modes & Discrepancies

To evaluate Model Specializer objectively, readers should weigh five explicit limitations and reporting details:

- **13 vs. 14 datasets discrepancy:** The `arXiv:2612.25603v2` abstract references *14* datasets, whereas the Google Research blog post, Paper Section 3.3, and Paper Table 1 enumerate **13** datasets (**5 Primary + 8 Breadth**). This article reports the 13 individually documented datasets.
- **Simulated personas, no prospective human study yet:** All 150 ablation rollouts used simulated LLM user personas (*Novice*, *Skeptical Expert*, *Confused Expert*) on public or de-identified benchmarks. Real domain experts bring messier schemas, shifting clinical priorities, and UI friction that remain untested in a prospective human usability study.
- **Known failure modes & limited single-pass leverage:**
  - *BillSum (>32k-token outliers):* Caused the only **2 execution/EDA failures out of 98 trajectories** (66.7% pass on `BillSum`).
  - *Verbosity bias in reference-free rubrics:* Open-ended text-simplification/summarization LLM judges can still reward slightly longer answers when no gold reference constrains length.
  - *Zero-delta saturation:* Single-pass SFT/APO yielded limited leverage on knowledge-intensive or strict QA benchmarks such as `HeadQA`, `MedicationQA`, and `EHRQA` (`0.00%` floored delta).
  - *Open-weight NER span boundary difficulty:* On `TNER BC5CDR`, open-weight `MedGemma 1.5 4B IT` struggled with exact entity span boundaries compared to API-based `Gemini 3.1 Flash Lite` (`+12.32%`).
- **Clinical & medical disclaimer:** Model Specializer is **not a medical device**, clinical decision-support system, or cleared healthcare product. Benchmarks such as MedFact, TrialGPT, and EHRQA serve purely as methodological research evaluations.
- **Availability & pricing:** As of December 2026, Google Research has released **no public GitHub repository** and **no dollar pricing table**. The system is offered exclusively as an experimental research preview via the [Early Access Interest Form](https://docs.google.com/forms/d/1jfLu3XOZWDaSEj7ejpA_EHE0eI9u1dkWK718mlv1H1c/preview).

## 7. Glossary / Terminology Reference

| Term / Abbreviation | Definition |
| :--- | :--- |
| **ADK** | Agent Development Kit — Google's framework for building and orchestrating multi-agent systems. |
| **APO** | Automated Prompt Optimization — Iteratively searching/refining system prompts and few-shot instructions without updating model weights. |
| **Autorater / LLM-as-a-Judge** | An automated LLM evaluator graded against a fixed rubric (here 1–5 scale, `<3` = critical failure). |
| **Bubblewrap** | Lightweight Linux sandboxing tool that isolates subprocesses with restricted filesystem and network access. |
| **Data Leakage** | Contamination where related records (same patient, claim, document, or DOI) appear in both training and test splits, inflating scores. |
| **DOI** | Digital Object Identifier — Unique ID for academic articles; used in Cochrane Simplification to keep splits article-disjoint. |
| **EDA** | Exploratory Data Analysis — Inspecting schema, class balance, duplicates, missing values, and length outliers before modeling. |
| **EHR** | Electronic Health Record — Digital longitudinal patient medical records (as in `EHRQA`). |
| **Evidence Grounding** | Verifying that every metric, count, or claim in an agent's prose is backed by real sandbox execution output rather than hallucination. |
| **AUC** | Area Under the ROC Curve — Threshold-independent ranking metric measuring how well a classifier separates positive and negative classes on skewed data. |
| **CoT** | Chain-of-Thought — Prompting technique encouraging step-by-step intermediate reasoning before outputting a final label or answer. |
| **Gemma 3 4B IT / MedGemma 1.5 4B IT** | Google's 4B-parameter open-weight instruction-tuned (**IT**) model (`Gemma 3`) and medical domain-adapted variant (`MedGemma 1.5`). |
| **Gemini 3.1 Flash Lite / Gemini 3.5 Flash** | Google's API-based models used here as the closed target model (`3.1 Flash Lite`) and core agent reasoning backbone (`3.5 Flash`). |
| **LoRA** | Low-Rank Adaptation — Parameter-efficient fine-tuning method that updates small low-rank matrices rather than all model weights. |
| **Macro-F1 vs. Raw Accuracy** | Macro-F1 averages F1 equally across classes, preventing majority-class collapse on skewed datasets (unlike raw accuracy). |
| **MCQA** | Multiple-Choice Question Answering (e.g., `HeadQA` medical licensing exams). |
| **MPQ-1 / MPQ-2 / MPQ-3** | Methodological Process Quality autoraters grading (1) EDA/split plan, (2) metric/baseline selection, and (3) model/strategy routing. |
| **NER / Span Boundary Skew** | Named Entity Recognition — Extracting exact start/end text spans for entities (e.g., chemicals/diseases); sensitive to 1-token boundary shifts. |
| **Self-Evaluation Bias** | Tendency of an LLM to approve or overlook errors in its own code and outputs when no independent verifier checks them. |
| **M_base / M_opt & SD** | Mean baseline metric (`M_base`), mean optimized metric (`M_opt`), and Standard Deviation (`SD`) across repeated live trajectories. |
| **SFT** | Supervised Fine-Tuning — Updating model weights (full or LoRA) on curated labeled input-output examples. |
| **TREC** | Text REtrieval Conference — Long-running NIST evaluation series (e.g., **TREC CDS** Clinical Decision Support track, source of TrialGPT tasks). |
| **Vertex AI** | Google Cloud's managed ML platform used by Model Specializer to run SFT jobs and Prompt Optimizer workflows. |

<p class="mfig-source-note"><strong>Complete Verified Primary Links:</strong> Google Research Blog: <a href="https://research.google/blog/beyond-the-bottleneck-rapid-ai-prototyping-with-model-specializer/" target="_blank" rel="noopener noreferrer">Beyond the bottleneck: Rapid AI prototyping with Model Specializer</a> · arXiv Paper: <a href="https://arxiv.org/abs/2612.25603" target="_blank" rel="noopener noreferrer">Abstract</a> · <a href="https://arxiv.org/html/2612.25603" target="_blank" rel="noopener noreferrer">HTML</a> · <a href="https://arxiv.org/pdf/2612.25603" target="_blank" rel="noopener noreferrer">PDF</a> · Early Access: <a href="https://docs.google.com/forms/d/1jfLu3XOZWDaSEj7ejpA_EHE0eI9u1dkWK718mlv1H1c/preview" target="_blank" rel="noopener noreferrer">Google Research Early Access Form</a> · Cloud Docs: <a href="https://cloud.google.com/vertex-ai/generative-ai/docs/models/gemini-supervised-tuning" target="_blank" rel="noopener noreferrer">Vertex AI Supervised Tuning</a> · <a href="https://cloud.google.com/vertex-ai/generative-ai/docs/learn/prompts/prompt-optimizer" target="_blank" rel="noopener noreferrer">Vertex AI Prompt Optimizer</a> · Clinical Eval: <a href="https://www.trec-cds.org/" target="_blank" rel="noopener noreferrer">TREC CDS</a> · Hugging Face Datasets: <a href="https://huggingface.co/datasets/google/civil_comments" target="_blank" rel="noopener noreferrer">Civil Comments</a> · <a href="https://huggingface.co/datasets/ncbi/MedFact-Bench" target="_blank" rel="noopener noreferrer">MedFact-Bench</a> · <a href="https://huggingface.co/datasets/ncbi/TrialGPT-Criterion-Annotations" target="_blank" rel="noopener noreferrer">TrialGPT</a> · <a href="https://huggingface.co/datasets/tner/bc5cdr" target="_blank" rel="noopener noreferrer">TNER BC5CDR</a> · <a href="https://huggingface.co/datasets/GEM/cochrane-simplification" target="_blank" rel="noopener noreferrer">Cochrane Simplification</a> · <a href="https://huggingface.co/datasets/UTAustin-AIHealth/MedHallu" target="_blank" rel="noopener noreferrer">MedHallu</a> · <a href="https://huggingface.co/datasets/mkieffer/MEDEC-MS" target="_blank" rel="noopener noreferrer">MEDEC-MS</a> · <a href="https://huggingface.co/datasets/nsk7153/MedCalc-Bench-Verified" target="_blank" rel="noopener noreferrer">MedCalc-Bench</a> · <a href="https://huggingface.co/datasets/bigbio/chemprot" target="_blank" rel="noopener noreferrer">ChemProt</a> · <a href="https://huggingface.co/datasets/FiscalNote/billsum" target="_blank" rel="noopener noreferrer">BillSum</a>.</p>
