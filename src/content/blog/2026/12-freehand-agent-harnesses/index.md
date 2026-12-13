---
title: "Freehand: When The Bitter Lesson Comes to Agent Harnesses"
description: "Microsoft Research's Freehand replaces multi-thousand-token prompts, dozens of specialized tools, and fixed auto-compaction with a ~0.35K static prefix, a single bash primitive, and model-editable transcript.json self-management—achieving +5.1 pp higher scores at 49% lower cost across 11 frontier settings."
pubDate: 2026-12-05T11:40:58+01:00
category: "AI Agents & Systems"
tags: ["AI Agents", "Agent Harness", "Freehand", "The Bitter Lesson", "LLM Evaluation", "Microsoft Research"]
keywords: ["Freehand", "Agentic AI", "Agent Harness", "The Bitter Lesson", "Microsoft Research", "Context Engineering", "Bash Agent", "LLM Evaluation", "AI Engineer", "AI Systems Architecture"]
featured: false
author: "Alex.Hsiao"
readTime: "11 min read"
cardImage: ./cover.webp
cardImageAlt: "Freehand editorial cover highlighting ~0.35K static prompt prefix, 1 bash tool, and +5.1 pp / -49% frontier benchmark gains"
---

Modern AI coding and computer-use agents rarely run on raw language models alone. They run inside an **agent harness**—the outer runtime loop that constructs the system prompt, dispatches model calls, executes tool invocations, truncates or summarizes conversation history, and returns observations. Over the past two years, mainstream harnesses have grown increasingly prescriptive: multi-thousand-word behavioral playbooks, 10 to 34 specialized tools, recurring mid-run reminders, and fixed-threshold auto-compaction. In **Freehand** (`arXiv:2612.02442`, December 2026), researchers from Microsoft Research Asia, Xi'an Jiaotong University, Zhejiang University, and Fudan University test whether Rich Sutton's *Bitter Lesson* now applies to this outer loop: when models cross the frontier threshold, do hand-crafted harness presets stop helping and start hurting?

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://arxiv.org/abs/2612.02442" target="_blank" rel="noopener noreferrer">Freehand: The Bitter Lesson Comes to Agent Harnesses</a> (Zezi Zeng et al., Dec 2026) · <a href="https://github.com/microsoft/FreeHand" target="_blank" rel="noopener noreferrer">GitHub: microsoft/FreeHand</a> · <a href="https://microsoft.github.io/FreeHand/" target="_blank" rel="noopener noreferrer">Freehand Project Page</a> · <a href="https://pypi.org/project/freehand-ai/" target="_blank" rel="noopener noreferrer">PyPI: freehand-ai</a> · <a href="http://www.incompleteideas.net/IncIdeas/BitterLesson.html" target="_blank" rel="noopener noreferrer">Rich Sutton: The Bitter Lesson (2019)</a></p>

Across 191 evaluation rounds spanning five benchmarks—**Terminal-Bench 4**, **Terminal-Bench Science**, **Agents' Last Exam (ALE)**, **OSWorld 2.1**, and **AutomationBench**—the answer is unambiguous. Freehand achieves the **highest score** and **lowest cost** in all **11 frontier settings** (GPT-6-astra and Claude Opus 5.5 across all five benchmarks, plus Gemini 4 Carbon on Terminal-Bench 4). Compared with first-party harnesses (Codex CLI, Claude Code, and Gemini CLI), Freehand improves accuracy by **+5.1 percentage points** on average while cutting mean per-task cost by **49%** (\$3.73 vs. \$7.34).

<figure class="mfig">
<img src="/images/freehand/readme-header-benchmarks.avif" alt="Official Freehand 3-panel summary bar chart comparing Freehand against First-party, OpenCode, Pi, and DeepSeek Harness across 5 benchmarks with GPT-6-astra and Claude Opus 5.5" width="1200" height="675" loading="lazy" />
<figcaption>FIG 01 // Freehand vs. mainstream and first-party harnesses averaged across five benchmarks with GPT-6-astra and Claude Opus 5.5: 63.2% score, $3.23 mean cost, and 31.7 min normalized runtime (Source: <a href="https://github.com/microsoft/FreeHand" target="_blank" rel="noopener noreferrer">microsoft/FreeHand</a>).</figcaption>
</figure>

## The Bitter Lesson: From Crutch to Cage

In March 2019, Rich Sutton observed in *The Bitter Lesson* that general methods leveraging computation consistently outperform human-crafted domain knowledge and heuristics over time. Zeng et al. demonstrate that the exact same dynamic governs LLM agent harnesses.

Mainstream harnesses intervene on three axes *before* a model ever inspects a task:

1. **A1 — Strategy (Task-solving behavioral guidance):** Multi-thousand-word system prompts prescribing step-by-step lifecycles (such as *Research → Strategy → Execution*), tool-preference rules (`read` before `edit`, `rg` before `grep`), and mid-run `<system-reminder>` injections.
2. **A2 — Execution (Specialized action & observation interfaces):** 10 to 34 built-in tools—dedicated file readers, patchers, search wrappers, sub-agent orchestrators, and GUI MCP servers—paired with hardcoded command timeouts (typically 30s or 120s).
3. **A3 — Memory (Threshold-driven context management):** Append-only conversation histories managed by passive, fixed-threshold auto-compaction (such as summarizing at 80%–90% of the context window or `window - 33K`) and fixed-length output truncation.

The paper's central hypothesis draws a sharp line between model capability tiers:

- **On weaker or lower-tier models**, these presets act as a **crutch**—preventing planning failures, malformed edits, tool misuse, and runaway context overflow.
- **On frontier models**, the balance flips: fixed presets become a **cage**. They override superior runtime judgments grounded in live task evidence, block efficient shell-level batching, and impose thousands of static-prefix tokens on every single turn.

Freehand's design rule distills this reversal into a single principle: *"Give the model a shell, its own memory, and a meter—and let it decide everything else."*

## Auditing Seven Harnesses Across A1, A2, and A3

To quantify how heavily current harnesses constrain the model, the authors audited six widely used open-source and first-party harnesses alongside Freehand:

| Harness | Static Prefix | A1: Representative Rules | A2: Default Tools | A3: Default Context Management |
|---|---:|---|---:|---|
| **Codex CLI** | ~15.1K tokens | Parallel batching, `rg` search, test rules (~3.3K-word prompt) | 23 | Auto-summarization at 90% window |
| **Gemini CLI** | ~9.5K tokens | Research → Strategy → Execution & validation (~3.9K-word prompt; loop checker from turn 30) | 16 | Threshold compression + output masking (>256 KiB) |
| **Claude Code** | ~8.5K tokens | Read-before-edit, tool priority & recurring `<system-reminder>` injections | 22 | Auto-summarization (~window - 33K) + output clearing |
| **DeepSeek Harness** | ~6.5K tokens | Concurrent sub-agents, read-before-edit & reminders after 3/5/8 identical calls | 34 | 8,192-char output pruning + 80% auto-summary (16% tail) |
| **OpenCode** | ~5.2K tokens | Dedicated-tool priority, batch reads, `apply_patch`, verification (~1.5K-word prompt) | 10 | Overflow summary + recent-tail retention |
| **Pi** | ~1.2K tokens | Explicit `read`/`edit`/`write` tool rules | 4 | Auto-summarization at window - 16,384 |
| **Freehand** | **~0.35K tokens** | **No preset rules (~200-word descriptive prompt)** | **1 (`bash`)** | **Direct model-side context self-management (`transcript.json`)** |

<figure class="mfig">
<img src="/images/freehand/harness-overview.avif" alt="Architecture comparison along Strategy (A1), Execution (A2), and Memory (A3) between mainstream harnesses and Freehand" width="1200" height="416" loading="lazy" />
<figcaption>FIG 02 // Architecture comparison along Strategy (A1), Execution (A2), and Memory (A3) between mainstream harnesses and Freehand (Source: <a href="https://microsoft.github.io/FreeHand/" target="_blank" rel="noopener noreferrer">Freehand Project Page</a>).</figcaption>
</figure>

## Freehand's Architecture: Shell, Native Memory, and a Meter

Freehand strips the harness down to the minimal observe–reason–act loop while keeping host-level safety boundaries (containers/VMs, OS permissions, and total cost/turn budgets) intact. Three components define the runtime:

### 1. A ~200-Word Descriptive Prompt (~0.35K Static Prefix)
Instead of prescribing workflows or tool hierarchies, Freehand's system prompt only describes how the loop operates, how `bash` works, where `transcript.json` lives, and how to read the per-turn status footer. It tells the model explicitly: *"Nothing else is decided for you. How you approach the task, how you use your context, and so on are all yours to manage."* There are zero behavioral rules, zero workflow stages, and zero mid-run reminder injections.

### 2. A Single `bash(command, timeout_s)` Primitive
Freehand exposes exactly one tool: `bash(command: string, timeout_s?: integer)`, executed via `bash -lc` in the working directory and returning combined `stdout`/`stderr` plus exit code. While `timeout_s` defaults to `120` seconds, the model can set any value from **`1` to `86,400` seconds** (24 hours)—for example, `timeout_s: 1800` for a long compilation or scientific simulation—eliminating artificial polling loops. Replying without invoking `bash` terminates the loop cleanly.

### 3. Editable `transcript.json` + Per-Turn Meter
Rather than hiding conversation state behind an append-only log and an opaque auto-compactor, Freehand stores the live history in `` `$FREEHAND_SESSION/transcript.json` `` (defaulting to `/freehand/transcript.json`) using the **provider's native API message schema** (OpenAI Responses, Anthropic, or Chat Completions).

After turn `t+1`'s `bash` execution, Freehand checks whether `transcript.json` was modified. If the updated JSON array is valid, the harness adopts it immediately for the next API call (reverting with error feedback if malformed). This unlocks three model-driven capabilities:

- **Selective pruning:** Dropping noisy build logs or solved intermediate steps while preserving critical file paths and hypotheses.
- **Subtask condensation:** Summarizing completed phases at natural boundaries rather than waiting for an arbitrary 90% window threshold.
- **Native multimodal inspection:** Writing base64-encoded screenshots directly into `transcript.json` as native image blocks (`input_image`, `image`, or `image_url`) without needing a dedicated GUI or vision tool.

On every turn, Freehand appends a compact **meter** footer so the model can price its own context and runtime decisions:

```text
[harness] turn <t> | context <c> tokens | total in <i> (cached <k>) out <o> | $<d> | <m> min elapsed
```

Optional auto-compaction (adapted from `pi`) exists in configuration, but is **off by default**.

<figure class="mfig">
<img src="/images/freehand/freehand-loop-diagram.svg" alt="Monochrome diagram of the Freehand minimal runtime loop showing the ~0.35K static prefix, single bash(command, timeout_s) primitive, model-editable transcript.json, and per-turn resource meter" width="960" height="400" loading="lazy" />
<figcaption>FIG 03 // Freehand's minimal runtime loop: the model receives a ~0.35K-token descriptive prompt and a per-turn resource meter, acts through a single <code>bash</code> primitive (1–86,400s), and directly curates its own <code>transcript.json</code> between turns.</figcaption>
</figure>

## Interactive Explorer: Mainstream Presets vs. Freehand

Explore how Freehand's minimal loop contrasts with mainstream harnesses across Strategy (A1), Execution (A2), and Memory (A3), and inspect the frontier benchmark results, crutch-to-cage reversal, ablations, and case studies interactively:

<div id="freehand-interactive-demo" data-locale="en"></div>
<script src="/js/freehand-demo.js" defer></script>

## Frontier Benchmark Evaluation (11 Settings, 5 Domains)

Zeng et al. evaluated Freehand at `high` reasoning effort across five diverse benchmarks:

- **Terminal-Bench 4** (63 tasks, 5 rounds) — systems & security
- **Terminal-Bench Science** (70 tasks, 3 rounds) — scientific computing
- **Agents' Last Exam (ALE)** (105 tasks, 3 rounds) — research & engineering
- **OSWorld 2.1** (108 tasks, 3 rounds) — Ubuntu GUI tasks (notably, Freehand uses **only `bash`** with no GUI MCP server)
- **AutomationBench** (600 tasks, 2 rounds) — enterprise workflows

Across the **10-setting average** (GPT-6-astra and Claude Opus 5.5 across all five benchmarks), Freehand leads on every metric:

| Harness | Mean Score | Mean Cost / Task | Normalized Net Runtime |
|---|---:|---:|---:|
| **Freehand** | **63.2%** | **\$3.23** | **31.7 min** |
| **Pi** | 59.3% | \$4.49 | 36.5 min |
| **First-Party (Codex / Claude Code)** | 58.4% | \$6.70 | 33.0 min |
| **DeepSeek Harness** | 57.4% | \$12.76 | 35.1 min |
| **OpenCode** | 56.8% | \$5.16 | 32.0 min |

Breaking down all **11 frontier settings** against each model's first-party harness (Table 2 of the paper), Freehand wins both accuracy and cost in every single row:

| Benchmark | Model | Freehand (Score / Cost / Time) | First-Party Harness (Score / Cost / Time) |
|---|---|---:|---:|
| **Terminal-Bench 4** (63 tasks) | GPT-6-astra | **57.1%** · **\$3.12** · 18.7m | Codex 54.6% · \$5.88 · 19.0m |
| | Claude Opus 5.5 | **61.9%** · **\$3.38** · 39.3m | Claude Code 54.9% · \$4.91 · 43.6m |
| | Gemini 4 Carbon | **57.1%** · **\$8.76** · 107.9m | Gemini CLI 49.5% · \$13.72 · 108.1m |
| **TB-Science** (70 tasks) | GPT-6-astra | **63.8%** · **\$7.71** · 58.9m | Codex 58.1% · \$12.99 · 35.3m |
| | Claude Opus 5.5 | **55.2%** · **\$8.16** · 129.7m | Claude Code 54.3% · \$12.86 · 132.9m |
| **Agents' Last Exam** (105 tasks) | GPT-6-astra | **67.5%** · **\$1.92** · 14.3m | Codex 63.6% · \$4.45 · 13.4m |
| | Claude Opus 5.5 | **66.5%** · **\$1.16** · 25.6m | Claude Code 62.2% · \$2.29 · 31.2m |
| **OSWorld 2.1** (108 tasks) | GPT-6-astra | **76.2%** · **\$3.96** · 12.0m | Codex 68.3% · \$14.94 · 23.2m |
| | Claude Opus 5.5 | **80.1%** · **\$2.09** · 15.5m | Claude Code 74.9% · \$7.49 · 28.2m |
| **AutomationBench** (600 tasks) | GPT-6-astra | **49.5%** · **\$0.56** · 2.0m | Codex 44.8% · \$0.89 · 2.2m |
| | Claude Opus 5.5 | **54.4%** · **\$0.19** · 0.9m | Claude Code 47.9% · \$0.27 · 1.0m |

To isolate wall-clock speed from API queue jitter, the authors also ran a **controlled 5-way lockstep validation** across 44 common tasks (440 trials on the same machine, API endpoint, and time window): Freehand finished in **6.25 min** (1.00x) with a **69.1%** mean score, whereas Pi (7.24 min, **1.17x**, 59.3%), Codex / Claude Code (7.18 min, **1.22x**, 59.3%), DeepSeek Harness (6.89 min, **1.28x**, 61.2%), and OpenCode (8.70 min, **1.62x**, 68.6%) all took **17% to 62% longer**.

## The Crutch-to-Cage Reversal & Controlled Ablations

Crucially, Freehand does *not* claim that minimal harnesses win for every model. On **Terminal-Bench 4** (5 rounds), lower-tier models still benefit from structured scaffolding:

- **GPT-6 Sol:** Codex **34.9%** vs. Freehand 29.2% (**-5.7 pp**)
- **Claude Sonnet 5.5:** Claude Code **41.6%** vs. Freehand 34.9% (**-6.7 pp**)
- **DeepSeek V4.1 Flash:** DeepSeek Harness **28.9%** vs. Freehand 23.8% (**-5.1 pp**)

The *exact same* DeepSeek Harness (`0.2.2rc2`) that boosts DeepSeek V4.1 Flash by +5.1 pp trails Freehand by -6.0 pp on GPT-6-astra and -4.4 pp on Claude Opus 5.5—confirming the crutch-to-cage transition.

Controlled ablations with **GPT-6-astra** further isolate where Freehand's gains come from:

- **Removing context self-management (`w/o Self-Management`):** Replacing `transcript.json` editing with 90% auto-compaction leaves accuracy virtually unchanged (ALE 67.7% vs. 67.5%; TB4 56.8% vs. 57.1%), but raises cost by **+19%** on ALE (\$2.28 vs. \$1.92) and **+7%** on TB4 (\$3.35 vs. \$3.12).
- **Restoring Codex's prompt and tools (`+Codex Prompt+Tools`):** Injecting Codex's system prompt and specialized toolset back into Freehand's loop drops accuracy by **-3.8 pp** on ALE (67.5% → 63.7%) at **+68% cost** (\$1.92 → \$3.23), and **-2.5 pp** on TB4 (57.1% → 54.6%) at **+53% cost** (\$3.12 → \$4.78).
- **Fixed-timeout bash-only (`mini-swe-agent` v2.4.6):** A bash-only baseline with a 6-step checklist and a hardcoded 30s timeout trails Freehand on TB4 by **-3.5 pp** (53.7% vs. 57.1%) at **+35% higher cost** (\$4.21 vs. \$3.12), because the 30s cutoff interrupts **60% (38/63)** of TB4 tasks.

## Four Qualitative Case Studies

Inspecting individual trajectories reveals *how* preset harnesses silently sabotage frontier models:

### 1. GUI Batching via `bash` (OSWorld 2.1, Task 065)
On a rail-booking GUI task, Codex relies on 20+ granular GUI tools, spending 430 calls (9 calls per 3 actions: click/key → capture → view) over 76 minutes and 50.7M tokens (\$57.45) before failing. Freehand writes Python/`pyautogui` scripts inside `bash`—executing 316 GUI actions across 139 calls (up to 14 actions per call) while pruning old screenshots from `transcript.json`—finishing in 21 minutes, 2.86M tokens, and **\$9.95**, and passing.

<figure class="mfig">
<img src="/images/freehand/case-gui.avif" alt="OSWorld 2.1 rail-booking trajectory comparison showing Codex failing after 430 calls and $57.45 versus Freehand succeeding in 139 bash calls and $9.95" width="1200" height="270" loading="lazy" />
<figcaption>FIG 04 // Case study on OSWorld 2.1: batching GUI actions via model-written scripts in <code>bash</code> replaces 430 fragmented GUI tool calls (Source: <a href="https://microsoft.github.io/FreeHand/" target="_blank" rel="noopener noreferrer">Freehand Project Page</a>).</figcaption>
</figure>

### 2. On-Disk PDF Filtering vs. Context Flooding (ALE `sec_10k_financial_parsing`)
OpenCode's built-in `read` tool loads a full 78-page PDF (+138K tokens) into context at Call 3, forcing the model to re-send that payload on every subsequent turn (44 calls, 9.09M tokens, \$13.09). Freehand converts the PDF to text on disk using `pdftotext` and extracts only matching lines with `grep`—completing the task in 27 calls, 1.16M tokens, and **\$2.66** with virtually identical accuracy (0.915 vs. 0.914).

<figure class="mfig">
<img src="/images/freehand/case-pdf.avif" alt="ALE sec_10k_financial_parsing context-size trajectory comparing OpenCode loading a 78-page PDF into context versus Freehand filtering on disk with pdftotext and grep" width="1200" height="301" loading="lazy" />
<figcaption>FIG 05 // Case study on Agents' Last Exam: filtering converted PDFs on disk with <code>pdftotext</code> and <code>grep</code> avoids re-sending a 138K-token payload on every turn (Source: <a href="https://microsoft.github.io/FreeHand/" target="_blank" rel="noopener noreferrer">Freehand Project Page</a>).</figcaption>
</figure>

### 3. Model-Controlled `timeout_s` vs. Polling Loops (TB4 `ctr-optimization`)
Hardcoded 30-second timeouts in `mini-swe-agent` force the model into 334 `sleep 29s` and progress-check polling steps across 403 calls (60.32M tokens, \$70.77). Freehand simply sets a 24-minute `timeout_s` in a single `bash` call, finishing in 42 calls, 0.72M tokens, and **\$2.28**.

<figure class="mfig">
<img src="/images/freehand/case-timeout.avif" alt="Terminal-Bench 4 ctr-optimization timeout comparison showing mini-swe-agent's 334 polling steps at $70.77 versus Freehand's 24-minute timeout_s at $2.28" width="1200" height="211" loading="lazy" />
<figcaption>FIG 06 // Case study on Terminal-Bench 4: model-controlled <code>timeout_s</code> eliminates 334 polling steps caused by a hardcoded 30s timeout (Source: <a href="https://microsoft.github.io/FreeHand/" target="_blank" rel="noopener noreferrer">Freehand Project Page</a>).</figcaption>
</figure>

### 4. Prompt-Induced Turn-1 False Refusals (ALE `zdock`)
Perhaps the most surprising finding comes from a single-variable ablation on ALE's `zdock` task (scoring benign PDB `1HVR` docking poses). Swapping *only* Codex's 3,000+ word system prompt—which contains zero biosecurity clauses—into Freehand's loop causes Turn-1 false refusals in **10 out of 10 runs**. Unmodified Freehand, running its ~200-word prompt, passes **10 out of 10 runs** in 5 calls.

<figure class="mfig">
<img src="/images/freehand/case-refusal.avif" alt="Controlled prompt ablation on ALE zdock showing Codex's 3,000+ word prompt triggering 10/10 false refusals versus Freehand's ~200-word prompt passing 10/10 runs" width="1200" height="172" loading="lazy" />
<figcaption>FIG 07 // Controlled prompt ablation on Agents' Last Exam: swapping in Codex's prompt alone induces Turn-1 false refusals on a benign docking-pose task (Source: <a href="https://microsoft.github.io/FreeHand/" target="_blank" rel="noopener noreferrer">Freehand Project Page</a>).</figcaption>
</figure>

## Practical Takeaways for Agent Builders

Freehand's results suggest a clear architectural shift as frontier models continue to improve:

1. **Audit your static prefix:** Every behavioral rule and tool schema added to the system prompt is paid on every turn and can interact unpredictably with safety boundaries.
2. **Treat `bash` as a composable meta-tool:** Frontier models already know how to write Python scripts, chain Unix filters (`pdftotext`, `grep`, `jq`), and batch GUI actions when you stop forcing them through 20+ narrow wrappers.
3. **Move safety to the sandbox, not the prompt:** Keep execution boundaries—containers, OS permissions, and spend caps—at the host layer so the model has full autonomy inside a safe environment.
4. **Expose cost and context visibility:** Giving the model a lightweight per-turn meter and direct read/write access to `transcript.json` turns context management from a blind threshold into an informed optimization.

<p class="mfig-source-note"><strong>Canonical Primary Links:</strong> <a href="https://arxiv.org/abs/2612.02442" target="_blank" rel="noopener noreferrer">Freehand: The Bitter Lesson Comes to Agent Harnesses (arXiv Abstract)</a> · <a href="https://arxiv.org/html/2612.02442v1" target="_blank" rel="noopener noreferrer">arXiv HTML Full Text</a> · <a href="https://arxiv.org/pdf/2612.02442" target="_blank" rel="noopener noreferrer">arXiv PDF</a> · <a href="https://github.com/microsoft/FreeHand" target="_blank" rel="noopener noreferrer">GitHub: microsoft/FreeHand</a> · <a href="https://microsoft.github.io/FreeHand/" target="_blank" rel="noopener noreferrer">Freehand Project Page</a> · <a href="https://pypi.org/project/freehand-ai/" target="_blank" rel="noopener noreferrer">PyPI: freehand-ai</a> · <a href="https://microsoft.github.io/SkillOpt/agentopt/" target="_blank" rel="noopener noreferrer">Microsoft Research AgentOpt Series</a> · <a href="http://www.incompleteideas.net/IncIdeas/BitterLesson.html" target="_blank" rel="noopener noreferrer">Rich Sutton: The Bitter Lesson (2019)</a></p>
