---
title: "You and I: Designing an Agent Platform That Imitates Human Workflows"
description: "You and I is a system design for an AI agent platform that imitates human workflows. Built on bidirectional transparency, imitation of raw history, and multiple-choice decisions, combining real-time UI, minimal agent loop and minimal Tool surface, transparent feedback, Raw-RAG progressive disclosure, and sub-millisecond Code Mode sandboxes."
pubDate: 2026-12-25T05:40:00+01:00
category: "AI Agents"
tags: ["ai-agents", "agent-workflow", "agent-harness", "rag", "human-in-the-loop", "monty", "system-design"]
keywords: ["You and I", "imitating human workflows", "agent platform system design", "usability over complexity", "bidirectional transparency", "human-in-the-loop", "multiple-choice AI workflow", "agent harness", "Freehand", "The Bitter Lesson", "minimal Tool", "minimal agent loop", "Raw-RAG", "progressive disclosure", "Code Mode", "pydantic monty", "transparent tool feedback", "imitation-first prompting", "agent memory", "LoCoMo", "LongMemEval"]
featured: false
author: "Alex.Hsiao"
readTime: "9 min read"
cardImage: "./cover.webp"
cardImageAlt: "Low-poly geometric editorial illustration depicting a human and an AI agent facing each other in collaboration"
---

The essence of engineering is **usability, not complexity**.

Over the past year, agent engineering has drifted toward baroque architectures: multi-layer orchestration graphs, dozens of narrowly scoped tool schemas, background entity-extraction pipelines, and elaborate memory mutation policies. Yet whenever a real human sits down to ship work with an AI agent, the systems that actually feel effortless share the opposite traits. They stay observable, learn directly from real past actions, keep decisions lightweight, and strip away anything that gets between the model and the work.

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://arxiv.org/abs/2612.02442" target="_blank" rel="noopener noreferrer">Freehand: The Bitter Lesson Comes to Agent Harnesses</a> (arXiv:2612.02442) · <a href="https://arxiv.org/abs/2610.30755" target="_blank" rel="noopener noreferrer">Is Complex Agentic Memory Always Needed? Naive RAG Is Stronger Than We Thought</a> (arXiv:2610.30755) · <a href="http://www.incompleteideas.net/IncIdeas/BitterLesson.html" target="_blank" rel="noopener noreferrer">The Bitter Lesson</a> (Rich Sutton, 2019) · <a href="https://github.com/pydantic/monty" target="_blank" rel="noopener noreferrer">pydantic/monty</a> (GitHub)</p>

This post outlines a concrete vision for an **agent automation workflow** designed around a simple premise: a system does not become more capable because its diagram has more boxes. It becomes more capable when both humans and agents can see what is happening, imitate what already works, and spend their attention on decisions that matter.

## 1. Three Core Design Pillars

Every implementation choice below flows from three design pillars. If a new feature violates one of them, it usually adds friction rather than capability.

<figure class="fig">
<img src="/images/agent-automation-workflow-vision/fig01-three-pillars.svg" alt="Diagram of the three core design pillars: bidirectional transparency, imitation from raw human history, and multiple-choice decisions over open-ended essay questions" width="600" height="720" loading="lazy" />
<figcaption>FIG 01 // Three core pillars for a usable agent automation workflow: mutually visible operations, history-grounded imitation before action, and concrete multiple-choice proposals.</figcaption>
</figure>

### Pillar 1: Bidirectional Transparency

Automation breaks down when either side operates in the dark. In a truly collaborative workflow, **both the human and the AI can act on the workspace, and every action from either side is mutually visible**.

- When the agent runs a shell command, edits a file, queries logs, or retries after an error, the human sees the exact action and its raw result without digging through hidden daemon logs.
- When the human steps in to rename a file, adjust a parameter, or fix a formatting mistake, that action lands in the exact same shared timeline—so the agent sees the correction immediately instead of overwriting it on the next turn.

### Pillar 2: Imitation Before Action

Most teams try to teach personal conventions through ever-longer system prompts. That rarely scales because real human habits live in **raw operation history**: past commits, renamed artifacts, message replies, config edits, and debugging traces.

An agent should **read the raw human operation history before acting** and imitate those established patterns—naming schemes, tone, folder layout, verification commands, and escalation habits. Reading history first turns every past task into a reusable demonstration without requiring the human to write a specification document for every edge case.

### Pillar 3: Multiple-Choice Over Essay Questions

Asking a busy human an open-ended essay question (*"How would you like to structure this release?"*) dumps the entire cognitive load back onto the user. Asking a concrete **multiple-choice question grounded in history** flips the workload: the AI does the recall and synthesis, and the human spends two seconds picking or adjusting the best option.

| Dimension | Essay Question (High Friction) | Multiple-Choice Grounded in History (Low Friction) |
|---|---|---|
| **Agent prompt to human** | "How should I categorize and summarize these notes?" | "Based on your last 4 quarterly notes, pick: **(A)** Group by project + 3-bullet risk summary *(default match)*, **(B)** Chronological timeline, **(C)** Action items only, or **(D)** Custom tweak." |
| **Human cognitive cost** | Recall conventions from scratch, draft instructions, verify edge cases | Scan concrete options, recognize the familiar pattern, click or reply `A` |
| **Failure mode** | Ambiguous reply → mismatched output → extra revision rounds | Clear commitment before execution → predictable formatting on the first pass |
| **Decision speed** | Minutes of typing per checkpoint | Seconds per checkpoint |

## 2. Five System Components for Implementation

Turning those three pillars into a working system does not require a sprawling microservices stack. It takes **five tightly aligned components**.

<figure class="fig">
<img src="/images/agent-automation-workflow-vision/fig02-five-components.svg" alt="Architecture diagram of the five system components: real-time UI, minimal agent loop and minimal Tool surface, transparent tool-call feedback, raw-history progressive memory with Code Mode, and imitation-first prompting" width="600" height="840" loading="lazy" />
<figcaption>FIG 02 // Five system components implementing the workflow: human-visible execution control, a minimal agent loop and minimal Tool surface, honest tool reports, raw-history progressive memory, and imitation-first system instructions.</figcaption>
</figure>

### 1. Real-Time or Near-Real-Time UI

Transparency requires an interface that reflects reality as it unfolds. Every background process, queued job, and active agent run should be **visible in real time (or near real time)**.

Just as importantly, visibility must come with control: humans need to **pause, interrupt, and edit mid-flight** without killing the whole session and starting over. If an agent is heading down the wrong path on turn 8 of 20, steering it at turn 8 preserves all seven valid steps that came before it.

### 2. A Fluid, Minimal Agent Loop and Minimal Tool Surface (`Freehand` & *The Bitter Lesson*)

Rich Sutton wrote in *The Bitter Lesson* that *"The biggest lesson that can be read from 70 years of AI research is that general methods that leverage computation are ultimately the most effective, and by a large margin."*

Modern agent harnesses often forget that lesson. They pre-decide workflows in sprawling prompts, wrap every basic operation in dozens of rigid tools, and auto-compact context behind the model's back. In *Freehand: The Bitter Lesson Comes to Agent Harnesses* (`arXiv:2612.02442v2`), researchers tested the opposite extreme: **a ~200-word descriptive prompt (~0.35K static prefix tokens vs. ~5.2K–15.1K in mainstream harnesses, a 93%–98% reduction), a single `bash(command, timeout_s?)` primitive, a mutable `transcript.json` context file, and a one-line token/cost meter.**

While *Freehand* specifically tests a single `bash(command, timeout_s?)` primitive (and compares against Codex, Claude Code, and Gemini CLI), our platform generalizes that insight into the **minimal Tool** principle: expose the smallest possible composable tool surface instead of dozens of rigid schemas.

| Finding (`arXiv:2612.02442v2`) | Verified Result | Engineering Takeaway |
|---|---|---|
| **Frontier overall (11/11 settings)** | Outscores first-party harnesses (Codex, Claude Code, Gemini CLI) in **all 11 settings** by **+5.1 pp** on average at **45% lower cost** (range **30%–71%**) | Heavy harness presets act as a **cage** for frontier models at high reasoning effort |
| **Controlled wall-clock latency (lockstep)** | Other harnesses take **17%–62% longer** than Freehand on the same machines and API endpoints | Less prompt/tool overhead translates directly into faster end-to-end loops |
| **Self-managed context (`transcript.json`)** | Left untouched on **97.8%–99.8%** of short tasks; actively edited in **59%–64%** of long scientific tasks and **78%–92%** of GUI tasks | Frontier models know when to prune and when not to bother |
| **Lower-tier reversal (Table 8, Terminal-Bench 4)** | First-party harnesses still lead on weaker/mid-tier models: GPT-6 Sol (`34.9%` vs. `29.2%`), Claude Sonnet 5.5 (`41.6%` vs. `34.9%`), DeepSeek V4.1 Flash (`28.9%` vs. `23.8%`) | Minimal harnesses are a trade-off, not magic: presets still act as a **crutch** for smaller models even though Freehand is **58% cheaper**, **22% cheaper**, and cuts input tokens by **25%** respectively |

That honesty matters when designing an automation workflow. On frontier models, keep the loop minimal and fluid so the harness never fights the model's reasoning. On smaller, cost-sensitive worker models, keep lightweight guardrails where Table 8 proves they still buy accuracy.

### 3. Transparent Tool-Call Feedback

Agents only spiral into blind retry loops when the harness hides the truth. **Every tool call should return a complete, descriptive report on both success and failure**—exit codes, exact paths modified, line counts, byte sizes, truncated warnings, and translated error explanations when a platform limit is hit.

When a tool fails silently or surfaces an opaque vendor code like `API_ERR_400`, the agent has no choice but to retry the exact same broken plan. When the harness translates the failure into plain, actionable feedback directly inside the tool message channel, the agent self-corrects on the very next turn. I documented a concrete 384k-token overflow case in [Giving AI Agents Transparent Environment Feedback](/blog/2026/12-transparent-agent-error-feedback/).

### 4. Memory via Raw History, Progressive Disclosure, and Code Mode

If you want an agent to imitate human habits accurately, **do not destroy the raw history with lossy LLM summarization or speculative graph mutations**. Keep the raw record intact and retrieve from it cleanly.

<figure class="fig">
<img src="/images/agent-automation-workflow-vision/fig03-progressive-memory.svg" alt="Diagram showing Raw-RAG and progressive disclosure memory flow: raw immutable history indexed into chunks, broad snippet search first via Code Mode sandbox, and on-demand full record expansion" width="600" height="760" loading="lazy" />
<figcaption>FIG 03 // Memory pipeline combining immutable raw history, progressive disclosure (titles and short snippets before full records), and sub-millisecond Code Mode filtering via pydantic/monty.</figcaption>
</figure>

The empirical case for keeping raw evidence intact is strikingly strong. In *Is Complex Agentic Memory Always Needed? Naive RAG Is Stronger Than We Thought* (`arXiv:2610.30755v1`), a simple **`Raw-RAG`** baseline—indexing raw serialized history with timestamps in **256-token windows (32-token overlap)**, retrieving the **top 128** by cosine similarity, and cross-encoder reranking to the **top 15**—beats far more complex agentic memory systems across standard benchmarks:

| Benchmark / Metric (`arXiv:2610.30755v1`) | `Raw-RAG` Result | Comparison / Context |
|---|---|---|
| **Overall ranking** | **1st in 6 of 7** benchmark–model settings | Outperforms the strongest compared agentic memory system by **+0.13 to +5.53 pts** |
| **LoCoMo (GPT-4o-mini)** | **89.07%** | Ahead of MemMachine (`88.12%`), EverMemOS (`86.76%`), Full-context (`72.30%`), Mem0 (`66.88%`) |
| **LoCoMo (GPT-4.1-mini)** | **93.70%** | Ahead of EverMemOS (`93.05%`), MemMachine (`91.69%`), Full-context (`80.60%`), Mem0 (`64.20%`) |
| **LongMemEval (GPT-4.1-mini)** | **87.53%** | Ahead of Memora (`87.40%`), EMem (`83.00%`), EverMemOS (`83.00%`), Full-context (`65.60%`) |
| **Mem0 mutation audit (LoCoMo)** | **69.42%** (mutation disabled) vs. **67.36%** (full policy) | Turning off memory mutation improves accuracy by **+2.06 pts** (`+6.94` open-domain, `+3.32` temporal) |
| **Evidence coverage** | **45.29%** (MemoryAgentBench) / **76.35%** (MEME) | Highest coverage among evaluated systems; raw evidence preserves answer values and derivation paths |
| **MEME slice speed (10 episodes, 110 Qs)** | **305.91 s** | **5.1× faster** than the next fastest system and **30.4× faster** than EverMemOS |
| **MemoryAgentBench (11 sources)** | **12 min** | Vs. **2.9–8.8 hours** and **21.6–109.3M LLM tokens** for complex memory additions |
| **BEAM-1M ingestion (~1M tokens)** | **0.33 h** (~20 min) | Vs. MemOS (**3.25 h**) and Memora (**26.95 h**) |

Two practical techniques make raw history dramatically easier for an agent to use day to day:

- **Progressive disclosure:** Never dump 50,000 tokens of raw logs into the active context window on the first query. Search **titles and short snippets first**, let the agent judge relevance, and **expand full records only on demand**. That keeps the active window sharp while preserving 100% of the underlying evidence on disk.
- **Broad, filterable Code Mode search with `pydantic/monty`:** Instead of locking search behind rigid single-shot keyword tools, let the agent write short Python filter scripts against the raw history in a secure sandbox. [`pydantic/monty`](https://github.com/pydantic/monty) is a minimal, MIT-licensed Python sandbox written in Rust designed specifically for AI-generated code. In official benchmarks (creating a new sandbox plus running 10 REPL commands), OSS Monty averages **1.20 ms combined latency** (`0.80 ms` sandbox startup + `0.40 ms` run), compared with **150 ms** for remote Agent Sandboxes, **200 ms** for local WASI (`wasmtime`), **900 ms** for local Docker, **1,900 ms** for remote sandboxing services, and **2,700 ms** for Pyodide in Deno. At ~1 ms per cycle, programmatic filtering, date-range joins, regex sweeps, and frequency counts over raw history feel instantaneous.

### 5. Imitation-First Prompting

System prompts should stop trying to describe every edge case procedurally and instead establish a clear **imitation-first norm**:

- Instruct the agent explicitly to **inspect past examples and human conventions before proposing or executing changes**.
- When an edge case is ambiguous or a specific precedent is missing, tell the agent to **approximate thoughtfully from the closest historical example** (and flag the assumption in its multiple-choice proposal or summary) rather than leaving blank gaps or stalling with vague questions.

## 3. Architecture Summary

| Design Pillar | System Component | Failure Mode Prevented | Primary Evidence / Reference |
|---|---|---|---|
| **Bidirectional Transparency** | Real-Time / Near-Real-Time UI + Pause/Interrupt/Edit Controls | Black-box background runs; human fixes silently overwritten by stale agent state | Human-in-the-loop operational control |
| **Bidirectional Transparency** | Transparent Tool-Call Feedback | Blind retry loops after opaque vendor errors (`API_ERR_400`, token ceilings) | [Transparent Agent Error Feedback](/blog/2026/12-transparent-agent-error-feedback/) |
| **Imitation Before Action** | Raw History + Progressive Disclosure + Code Mode (`pydantic/monty`) | Lossy LLM summaries; memory mutation drift; slow ingestion; context bloat | [`arXiv:2610.30755`](https://arxiv.org/abs/2610.30755); [`pydantic/monty`](https://github.com/pydantic/monty) |
| **Imitation Before Action** | Imitation-First System Prompting | Generic "AI default" outputs that ignore team naming, tone, and conventions | Past human operation history as live few-shot demonstrations |
| **Multiple-Choice Over Essays** | Fluid, Minimal Agent Loop & Minimal Tool (`Freehand` style) | Rigid harness presets boxing in frontier reasoning; slow, expensive multi-tool overhead | [`arXiv:2612.02442`](https://arxiv.org/abs/2612.02442); [*The Bitter Lesson*](http://www.incompleteideas.net/IncIdeas/BitterLesson.html) |

## 4. Related Reading on This Journal

If you want to go deeper into any individual piece of this architecture, these posts explore the experiments and benchmarks behind it:

- [Freehand: When The Bitter Lesson Comes to Agent Harnesses](/blog/2026/12-freehand-agent-harnesses/) — deep dive into the single-`bash` harness architecture and benchmark trade-offs.
- [Raw History Is the Memory System: What a Naive RAG Baseline Exposes](/blog/2026/11-raw-rag-memory-baseline/) — closer look at why preserving raw evidence outperforms complex mutation pipelines.
- [Agent Conversation Memory & Linear History](/blog/2026/12-linear-agent-memory-history/) — why append-only `Message` + `Tool Message` timelines align with how models reason.
- [Giving AI Agents Transparent Environment Feedback](/blog/2026/12-transparent-agent-error-feedback/) — breaking the 384k-token blind retry loop with translated tool-message reports.
- [Pydantic Monty & Code Mode](/blog/2026/12-pydantic-monty-code-mode/) — benchmarking the sub-millisecond Rust Python sandbox and 1-tool `run_code` design.
- [Apsor Archive: A Self-Hosted Family Memory House](/blog/2026/12-apsor-archive/) — a real-world self-hosted archive built around readable history and human-in-the-loop curation.
- [One Tool to Cover Them All](/blog/2026/12-one-tool-agent-design/) — practical notes on designing a minimal unified tool surface in Apsor Archive.

## 5. Glossary of Key Terms & Acronyms

- **Agent Loop:** The repeated cycle where a model observes context, decides an action (or tool call), executes it, reads the result, and decides the next step until the task finishes.
- **Agent Harness:** The outer runtime wrapping an LLM—its system prompt, tool definitions, execution environment, timeout rules, context compaction logic, and error handling.
- **Minimal Tool:** Exposing the smallest possible composable tool surface (such as a single `run_code` or unified execution primitive) instead of dozens of rigid, narrowly scoped JSON schemas, reducing prompt overhead and preserving model reasoning freedom.
- **CLI (Command-Line Interface):** A text-based interface (like `bash`) for running programs, inspecting files, and composing utilities via pipes and scripts.
- **UI (User Interface) / GUI (Graphical User Interface):** The visual layer through which humans inspect state, read logs, and issue controls (`pause`, `interrupt`, `edit`). A GUI uses graphical windows, buttons, and panels rather than text commands alone.
- **LLM (Large Language Model):** A neural foundation model trained on large text corpora to interpret instructions, reason over context, and generate text or tool calls.
- **API (Application Programming Interface):** A structured interface allowing software components (such as an agent harness and a model provider) to exchange requests, responses, and error codes.
- **RAG / `Raw-RAG`:** *Retrieval-Augmented Generation*. `Raw-RAG` indexes original, unedited records directly (without LLM summarization or graph mutation) and retrieves relevant chunks at query time.
- **Cross-Encoder Reranker:** A scoring model that reads a question and each candidate chunk *together* to rank the most relevant passages accurately after an initial fast vector search.
- **Progressive Disclosure:** Revealing information in stages—showing lightweight titles and short snippets first, then loading full raw records only when the agent needs them.
- **Code Mode:** Letting an agent write and execute short code snippets (such as Python filters) against data and tools instead of invoking dozens of rigid pre-defined JSON tool schemas.
- **REPL (Read-Eval-Print Loop):** A persistent interactive execution session where variables and state survive between commands, avoiding repeated startup overhead.
- **WASI (WebAssembly System Interface):** A portable, capability-based sandbox interface for running WebAssembly modules with restricted OS access (used in `wasmtime`).
- **Human-in-the-Loop (HITL):** A workflow design where humans remain actively able to observe, approve, interrupt, correct, or steer automated AI actions at key checkpoints.
- **Bitter Lesson:** Rich Sutton's 2019 thesis arguing that general methods that scale with compute consistently outperform hand-crafted human domain rules over the long term.
- **LoCoMo:** A benchmark evaluating long-term conversational memory across multi-session dialogues (single-hop, multi-hop, temporal, and open-domain questions).
- **LongMemEval:** A benchmark testing long-term interactive memory over extended chat histories, including information extraction, updates, and temporal reasoning.
- **MEME:** A memory evaluation benchmark measuring both whether a system retrieves the right underlying evidence (coverage) and how well it uses it to answer questions.
- **MemoryAgentBench:** A benchmark suite assessing agentic memory across multiple realistic tasks and non-conflict data sources, measuring accuracy, coverage, and runtime cost.
- **BEAM-1M:** A long-horizon scaling benchmark featuring a 1,710-message conversation approaching 1 million tokens, used to test memory ingestion speed.
- **`pp` (Percentage Points):** The arithmetic difference between two percentages (for example, moving from `50.0%` to `55.1%` is `+5.1 pp`, not `+5.1%` relative).
- **JSON (JavaScript Object Notation):** A lightweight, human-readable text format for structured key-value data and arrays (used for `transcript.json` and tool payloads).

<p class="mfig-source-note"><strong>Canonical Primary Sources:</strong> <a href="https://arxiv.org/abs/2612.02442" target="_blank" rel="noopener noreferrer">Freehand: The Bitter Lesson Comes to Agent Harnesses (arXiv:2612.02442)</a> · <a href="https://arxiv.org/abs/2610.30755" target="_blank" rel="noopener noreferrer">Is Complex Agentic Memory Always Needed? Naive RAG Is Stronger Than We Thought (arXiv:2610.30755)</a> · <a href="http://www.incompleteideas.net/IncIdeas/BitterLesson.html" target="_blank" rel="noopener noreferrer">The Bitter Lesson (Rich Sutton, 2019)</a> · <a href="https://github.com/pydantic/monty" target="_blank" rel="noopener noreferrer">pydantic/monty (GitHub)</a> · <a href="https://pydantic.dev/docs/monty/get-started/" target="_blank" rel="noopener noreferrer">Pydantic Monty Get Started Docs</a></p>
