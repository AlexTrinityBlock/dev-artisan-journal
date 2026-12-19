---
title: "Google Antigravity — Choosing an Agent Pattern: Single Thread, Orchestrator, /boost, /swarm, and /run-workflow"
description: "A practical engineering guide to picking the right agent pattern in Google Antigravity—covering Single Thread, Orchestrator, /boost, /swarm, /run-workflow, custom subagents, /teamwork, App vs CLI launch controls, quota tips, and common pitfalls."
pubDate: '2026-12-19'
category: "AI"
tags: ["Google Antigravity", "Agent Patterns", "Orchestrator", "Boost", "Swarm", "Dynamic Workflows", "AI Agents", "Multi-Agent Systems"]
keywords: ["Google Antigravity", "choosing an agent pattern", "Antigravity Orchestrator", "/boost", "/swarm", "/run-workflow", "Dynamic Workflows", "invoke_subagent", "/teamwork", "/grill-me", "/plan", "/goal", "/compact", "/effort", "/usage", "ANTIGRAVITY_PYTHON", "agent.beta.run_workflow", "Gemini 4 Neon", "Gemini 4 Hydrogen", "Gemini Carbon High"]
featured: false
author: "Alex.Hsiao"
readTime: "14 min read"
cardImage: './cover.webp'
cardImageAlt: "Editorial cover for Google Antigravity agent pattern guide illustrating routing across Single Thread, Orchestrator, /boost, /swarm, and /run-workflow"
---

When you open an **Artificial Intelligence (`AI`)** coding workspace such as **Google Antigravity**, choosing the right model is only half the decision. The other half is choosing the right **execution pattern**—how the **Large Language Model (`LLM`)** plans, reads files, delegates subtasks, and verifies its own work. Running a heavy multi-agent workflow on a one-file edit wastes **quota** (your plan's allotted usage budget) and latency; keeping a cross-module refactor inside a single chat invites **context bloat** (accumulated tool output and history crowding out important instructions and degrading recall).

<p class="mfig-source-note"><strong>Primary Source:</strong> <a href="https://antigravity.google/docs/learn/choosing-an-agent-pattern/" target="_blank" rel="noopener noreferrer">Choosing an agent pattern | Google Antigravity Docs</a> · Traditional Chinese entry URL: <a href="https://antigravity.google/docs/learn/choosing-an-agent-pattern/?hl=zh-TW" target="_blank" rel="noopener noreferrer">?hl=zh-TW</a> <em>(note: the static <strong>HyperText Markup Language (<code>HTML</code>)</strong> served at <code>?hl=zh-TW</code> currently mirrors the English page)</em>.</p>

This guide walks through Google Antigravity's five core agent patterns—**Single Thread**, **Orchestrator**, **`/boost`**, **`/swarm`**, and **`/run-workflow`**—plus its two adjacent patterns (**custom subagents** via `invoke_subagent` and **`/teamwork`**). Every recommendation below maps directly to verified Antigravity documentation, with no invented benchmarks or unverified specs.

<figure class="mfig-figure"><img src="/images/antigravity-choosing-agent-pattern/agent-pattern-decision-tree.svg" alt="Monochrome editorial decision tree routing software engineering tasks in Google Antigravity across Single Thread, Orchestrator, /boost, /swarm, /run-workflow, custom subagents, and /teamwork" loading="eager" /><figcaption class="mfig-caption">FIG 01 // Decision tree for routing a task to the right Google Antigravity agent pattern: start with the simplest loop, add model pairing for multi-step edits, escalate to /boost for depth, /swarm for interacting breadth, or /run-workflow for repeatable Python orchestration.</figcaption></figure>

---

## 1. The Core Routing Rule

Antigravity's routing rule starts from **task shape**, not habit. Before invoking extra agents, ask whether the work is small and self-contained, deeply tangled in one place, spread across interacting files, or repeatable as code:

1. **Single Thread:** One clear, bounded change where a single conversation loop can read, edit, and verify cleanly.
2. **Orchestrator:** A multi-step task inside **one chat** where a stronger **planner** model designs the approach and a faster **executor** model performs routine edits and checks.
3. **`/boost`:** **Depth on one tough problem**—hard debugging, subtle root causes, or intricate logic where challenge-and-retry verification rounds pay off.
4. **`/swarm`:** **Breadth across interacting pieces**—parallel workers with fresh contexts collaborating on a shared task board with dedicated verification (`@verifier`).
5. **`/run-workflow`:** **Repeatable, scriptable fan-out**—a Python script orchestrates independent or staged agent calls without a shared board.

Two adjacent patterns sit alongside these five core options:

- **Custom Subagents (`invoke_subagent`):** A single background delegation from your main chat—ideal when one focused subtask (such as researching a module or converting assets) would otherwise clutter your primary context.
- **`/teamwork`:** Coordinated **agent teams** designed for larger, structured multi-role collaboration across longer project horizons.

<figure class="mfig-figure"><img src="/images/antigravity-choosing-agent-pattern/agent-pattern-matrix.svg" alt="Monochrome editorial 2D positioning matrix mapping Google Antigravity agent patterns by Breadth/Parallelism versus Depth/Coordination" loading="lazy" /><figcaption class="mfig-caption">FIG 02 // Positioning matrix comparing Antigravity's agent patterns along two axes: Breadth / Parallelism (single file to repo-wide fan-out) versus Depth / Coordination (straight-line execution to iterative verification and shared-board collaboration).</figcaption></figure>

---

## 2. Deep Dive: The Five Core Agent Patterns

### 2.1 Single Thread (Default Conversation Loop)

In a **Single Thread**, one model runs the classic loop inside a single chat: **`read → plan → edit → check → done`**. Because every tool call and file snippet shares one continuous transcript, overhead is minimal and you always have complete visibility into every step.

To tune **reasoning depth** (also called **thinking level**—how much internal deliberation the model performs before responding), adjust `/effort` inside the **Command-Line Interface (`CLI`)** or the corresponding setting in the **User Interface (`UI`)**:

| Level | CLI Value | Best Used For |
| :--- | :--- | :--- |
| **Low** | `low` | Quick lookups, formatting edits, trivial renames |
| **Medium** | `medium` | Everyday bug fixes, straightforward single-file features |
| **High** | `high` | Multi-step reasoning, unfamiliar code paths, careful refactoring |
| **Extra** | `xhigh` | Maximum single-thread deliberation on a tricky isolated problem |

**When to move on:** Once a single thread begins reading dozens of unrelated files, retrying the same failing fix, or juggling independent subsystems, context bloat sets in and response quality drops.

---

### 2.2 Orchestrator (Two Models, One Chat)

**Orchestrator** keeps you inside **one chat window** while automatically pairing two distinct models:

- **Planner model:** Handles high-level reasoning, architecture, task breakdown, and course corrections when something goes wrong.
- **Executor model:** Handles routine, well-scoped implementation steps—reading files, making edits, and running checks—at higher speed and lower quota cost.

On **Pro** and **Ultra** plans, you can customize your planner and executor pairing directly in **Settings** (for example, pairing **`Gemini 4 Neon Medium`** as planner with **`Gemini 4 Hydrogen Medium`** as executor). On **Enterprise** plans, Orchestrator uses a fixed pairing: **`Gemini Carbon High`** (planner) with **`Gemini Hydrogen High`** (executor).

<figure class="mfig-figure"><img src="/images/antigravity-choosing-agent-pattern/orchestrator-settings.avif" alt="Official Google Antigravity Orchestrator Settings UI showing Gemini 4 Neon Medium selected as Planner and Gemini 4 Hydrogen Medium selected as Executor" loading="lazy" /><figcaption class="mfig-caption">FIG 03 // Official Antigravity Orchestrator Settings UI: pair a stronger planner model (Gemini 4 Neon Medium) with a faster executor model (Gemini 4 Hydrogen Medium) inside a single chat. Source: Google Antigravity Docs.</figcaption></figure>

**Key trade-offs:**
- **Vs. running a top model alone:** Lower quota consumption and faster routine edits, with comparable planning quality on multi-step tasks.
- **Vs. running a fast model alone:** Much stronger architectural decisions and fewer dead-end edits on complex work, at slightly higher cost than using only a lightweight model.
- **Vs. multi-agent patterns (`/swarm`, `/run-workflow`):** Simpler mental model and zero coordination overhead, but still shares one linear chat transcript—so it does not provide true parallel execution across isolated contexts.

---

### 2.3 Boost (`/boost` — Depth on One Tough Problem)

When a task is **hard** rather than **wide**—such as a flaky race condition, a subtle regression, or an algorithmic constraint that keeps breaking naive fixes—invoke **`/boost`**.

`/boost` focuses deep reasoning on **one tough problem** by running structured **challenge-and-retry rounds**: it challenges its own hypotheses, inspects edge cases, retries failed paths, and verifies fixes more rigorously than a single-pass chat. Note that `/boost` requires a **paid plan**.

<figure class="mfig-figure"><img src="/images/antigravity-choosing-agent-pattern/boost-app-walkthrough.avif" alt="Official Google Antigravity App walkthrough screenshot demonstrating the /boost deep reasoning workflow" loading="lazy" /><figcaption class="mfig-caption">FIG 04 // Official Google Antigravity App walkthrough for /boost: deep challenge-and-retry reasoning focused on resolving one difficult engineering problem. Source: Google Antigravity Docs.</figcaption></figure>

**Best fit:** Single hard bugs, deep root-cause investigations, security or correctness audits on a critical function, or any problem where one careful answer matters more than parallel speed.

---

### 2.4 Swarm (`/swarm` — Breadth Across Interacting Pieces)

**`/swarm`** *(currently in Preview)* tackles **breadth across interacting pieces**—for example, updating an **Application Programming Interface (`API`)**, frontend client, and test suite at the same time where changes depend on one another.

Each worker in a Swarm starts with a **fresh context** (preventing context bloat from earlier exploration) and collaborates through a **shared task board**. Dedicated reviewers such as **`@verifier`** can inspect diffs, run checks, and call out issues before work is integrated. Crucially, **an idle worker costs nothing** while waiting on the board—it wakes only when mentioned or assigned new work. For isolated parallel edits in the same repository, workers can operate in separate **Git worktrees** (isolated working directories sharing the same Git repository storage) so simultaneous edits do not collide.

<figure class="mfig-figure"><img src="/images/antigravity-choosing-agent-pattern/swarm-app-ui.avif" alt="Official Google Antigravity App /swarm user interface showing parallel workers coordinating on a shared task board" loading="lazy" /><figcaption class="mfig-caption">FIG 05 // Official Google Antigravity App /swarm UI: multiple agents with fresh contexts collaborate on a shared task board, with idle workers consuming no tokens. Source: Google Antigravity Docs.</figcaption></figure>

For a complete operational breakdown of `/swarm` roster roles, board etiquette, and workspace isolation, read our companion guide: [Google Antigravity `/swarm` Deep Dive](/blog/2026/12-antigravity-swarm/).

---

### 2.5 Dynamic Workflows (`/run-workflow` — Repeatable Python Orchestration)

**`/run-workflow`** turns orchestration itself into **repeatable Python code**. Instead of coordinating agents via natural-language board messages, Antigravity executes a Python script that programmatically fans out over independent or staged tasks (such as auditing dozens of files, running parallel review angles, or aggregating structured results).

Key operational facts from the official docs:
- **Python runtime:** Uses Antigravity's built-in Python runtime, or a custom interpreter specified via the **`ANTIGRAVITY_PYTHON`** **environment variable (`env var`, a shell/system configuration value passed to the runtime)** (must be **Python `>= 3.8`**).
- **Safety gate:** Shows an **approval prompt** before executing the workflow script.
- **No shared board:** Unlike `/swarm`, workers in `/run-workflow` do not converse on a shared task board; the Python script controls inputs, sequencing, and aggregation directly.
- **SDK parity:** For automated pipelines outside the chat UI, the Google Antigravity **Software Development Kit (`SDK`)** exposes `agent.beta.run_workflow` in Python.

<figure class="mfig-figure"><img src="/images/antigravity-choosing-agent-pattern/dynamic-workflows-app.avif" alt="Official Google Antigravity App screenshot showing a /run-workflow Python orchestration run with approval prompt and task progress" loading="lazy" /><figcaption class="mfig-caption">FIG 06 // Official Google Antigravity App /run-workflow UI: repeatable Python-driven agent orchestration with an explicit approval gate before execution. Source: Google Antigravity Docs.</figcaption></figure>

<figure class="mfig-figure"><img src="/images/antigravity-choosing-agent-pattern/dynamic-workflows-cli.avif" alt="Official Google Antigravity CLI screenshot showing /run-workflow running in the terminal with Ctrl+O background task inspection" loading="lazy" /><figcaption class="mfig-caption">FIG 07 // Official Google Antigravity CLI /run-workflow output: inspect live background execution with Ctrl+O or /tasks. Source: Google Antigravity Docs.</figcaption></figure>

---

## 3. Quick Tie-Breakers

When two patterns seem close, use these three rules of thumb:

- **Orchestrator vs. `/boost`:** Both stay focused inside one primary task flow. Choose **Orchestrator** for steady multi-step execution (better quota efficiency by delegating routine edits to a faster executor). Choose **`/boost`** when you are stuck on one genuinely hard problem and need challenge-and-retry depth.
- **`/boost` vs. `/swarm`:** Choose **`/boost`** for **depth** (one knotty issue requiring deeper scrutiny). Choose **`/swarm`** for **breadth** (several interacting parts that benefit from parallel workers and fresh contexts).
- **`/run-workflow` vs. `/swarm`:** Choose **`/swarm`** when workers need to **talk, negotiate interfaces, or react to discoveries** on a shared board. Choose **`/run-workflow`** when the fan-out logic is **deterministic and repeatable**—you can express the exact pipeline in Python and run it again next week.

---

## 4. Compare at a Glance

| Pattern | Primary Strength | Context Model | Coordination | Best Fit | Key Availability / Runtime Note |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Single Thread** | Lowest overhead & maximum clarity | One shared transcript | None (linear loop) | Small edits, Q&A, localized bugs | Tune depth with `/effort` (`low` / `medium` / `high` / `xhigh`) |
| **Orchestrator** | Planner + executor balance in one chat | One shared transcript | Automatic model handoff | Everyday multi-step feature work | Pro/Ultra: custom pair; Enterprise: `Gemini Carbon High` + `Gemini Hydrogen High` |
| **`/boost`** | Deep challenge-and-retry reasoning | Focused deep session | Iterative self-challenge | One tough bug or intricate design problem | Paid plans required |
| **`/swarm`** | Parallel breadth on interacting code | Fresh context per worker | Shared task board (`@verifier`) | Cross-file refactors, multi-role builds | Preview; idle workers cost nothing |
| **`/run-workflow`** | Repeatable, scriptable fan-out | Isolated per scripted call | Python code (no shared board) | Batch audits, staged pipelines, regressions | Built-in Python or `ANTIGRAVITY_PYTHON` `>= 3.8`; approval prompt; SDK `agent.beta.run_workflow` |
| **Subagent (`invoke_subagent`)** | Focused background delegation | Isolated child context | Return message to parent | Offloading one noisy subtask | Keeps main thread free of context bloat |
| **`/teamwork`** | Structured multi-role team workflows | Multi-agent roles | Team coordination | Larger project-scale efforts | Companion to `/swarm` for team-structured delivery |

---

## 5. Match Your Task (Six Concrete Examples)

| Concrete Task | Recommended Pattern | Why It Fits |
| :--- | :--- | :--- |
| **1. Fix a typo, rename a variable, or add a small unit test** | **Single Thread** (`low`/`medium` effort) | One read-edit-check pass finishes immediately with zero coordination overhead. |
| **2. Implement a standard CRUD (`Create, Read, Update, Delete`) endpoint + UI form step by step** | **Orchestrator** | Planner designs the data flow and edge cases; fast executor writes the boilerplate edits efficiently. |
| **3. Track down a rare concurrency deadlock (tasks waiting on each other indefinitely) that breaks naive patches** | **`/boost`** | Challenge-and-retry rounds stress-test hypotheses against the codebase on one hard problem. |
| **4. Refactor auth middleware, client SDK, and integration tests together** | **`/swarm`** | Parallel workers with fresh contexts coordinate interface changes on the shared board with `@verifier`. |
| **5. Audit 40 Markdown posts for broken links and summarize findings** | **`/run-workflow`** | A repeatable Python script fans out identically over every file with no shared board chatter. |
| **6. Research a legacy subsystem without polluting your current feature chat** | **Subagent (`invoke_subagent`)** | Runs read-only exploration in a separate context and reports back a concise summary. |

---

## 6. Plan Before Adding More Agents: `/grill-me` → `/plan` → `/goal`

More agents amplify both good plans and vague prompts. Before spinning up `/swarm` or a large `/run-workflow`, Antigravity recommends aligning on requirements in three lightweight steps:

1. **`/grill-me`:** Have the agent interview you to uncover hidden constraints, edge cases, and design trade-offs before writing any code.
   - *Example prompt:* `"/grill-me on migrating our session store from cookies to signed tokens."`
2. **`/plan`:** Lock down the concrete file scope, interfaces, sequence of changes, and verification steps in a reviewable plan.
   - *Example prompt:* `"/plan the migration we just agreed on, listing exact files and rollback checks."`
3. **`/goal`:** Hand off the approved plan for thorough, autonomous execution until every acceptance check passes.
   - *Example prompt:* `"/goal Execute the approved migration plan, run the full test suite, and verify no regressions remain."`

---

## 7. Starting Each Pattern: App vs. CLI

Antigravity exposes the same core patterns across both the desktop **Integrated Development Environment (`IDE`) / App** and the terminal **CLI**, with slightly different launch controls:

| Pattern | In Antigravity App / IDE | In Antigravity CLI |
| :--- | :--- | :--- |
| **Single Thread** | Type directly in chat; adjust effort in UI selector | Type directly; adjust with `/effort` (`low`, `medium`, `high`, `xhigh`) |
| **Orchestrator** | Choose **Orchestrator** in the model selector and configure planner/executor in **Settings** | Run **`/model`** to select Orchestrator pairing |
| **`/boost`** | Run **`/boost <task>`** in the prompt input | Run **`/boost <task>`** in the CLI session |
| **`/swarm`** | Run **`/swarm <task>`** and watch progress in the Swarm pane | Run **`/swarm <task>`**; inspect status with **`/swarm board`** |
| **`/run-workflow`** | Run **`/run-workflow`** and approve the script prompt | Run **`/run-workflow`**; press **`Ctrl + O`** or run **`/tasks`** to inspect background execution |

---

## 8. Official Quota-Stretching Tips

Multi-agent workflows feel effortless until you hit a rate or budget ceiling. Apply these official tips to stretch your quota further:

- **Use `Gemini 4 Hydrogen` for execution-heavy steps:** Let a faster, lower-cost model handle routine edits, file searches, and formatting while reserving heavier models for planning and tough debugging.
- **Start `/swarm` small (2–3 helpers):** Add only the workers whose scopes are genuinely independent; remember that idle helpers cost nothing, so avoid broadcasting unnecessary wake-up messages.
- **Pick lighter models for `/run-workflow` fan-outs:** When a Python script runs the same narrow check across dozens of files, a lightweight model delivers consistent results at a fraction of the quota.
- **Trim context with `/compact`:** When a long chat accumulates old diffs and tool logs, run `/compact` to summarize history and prevent context bloat.
- **Monitor usage proactively:** Check **`/usage`** in the CLI, and review **Settings** and your **Plan** limits before launching large parallel runs.

---

## 9. Four Common Pitfalls to Avoid

1. **Using `/swarm` for a single hard bug:** Parallel workers cannot replace deep sequential reasoning on one tightly coupled root cause. Use **`/boost`** or a high-effort single thread instead.
2. **Skipping `/grill-me` and `/plan` before fanning out:** Ambiguous specs multiply across every parallel worker, creating conflicting edits and wasted quota.
3. **Treating `/run-workflow` like a chat room:** Dynamic Workflows have **no shared board**—if workers need to negotiate shared types or react to each other's findings mid-flight, use **`/swarm`**.
4. **Letting one thread accumulate unbounded context bloat:** Staying in a single thread long after a task splits across subsystems forces the model to wade through stale logs, increasing both cost and mistakes. Reset, `/compact`, or delegate with `invoke_subagent`.

---

<p class="mfig-source-note"><strong>Canonical Primary Sources:</strong> <a href="https://antigravity.google/docs/learn/choosing-an-agent-pattern/" target="_blank" rel="noopener noreferrer">Choosing an agent pattern</a> · <a href="https://antigravity.google/docs/learn/how-agents-work/" target="_blank" rel="noopener noreferrer">How AI agents work</a> · <a href="https://antigravity.google/docs/models/" target="_blank" rel="noopener noreferrer">Choose a model</a> · <a href="https://antigravity.google/docs/boost/" target="_blank" rel="noopener noreferrer">Boost deep reasoning (/boost)</a> · <a href="https://antigravity.google/docs/swarm/" target="_blank" rel="noopener noreferrer">Swarm (/swarm)</a> · <a href="https://antigravity.google/docs/dynamic-workflows/" target="_blank" rel="noopener noreferrer">Dynamic Workflows (/run-workflow)</a> · <a href="https://antigravity.google/docs/subagents/" target="_blank" rel="noopener noreferrer">Custom subagents</a> · <a href="https://antigravity.google/docs/teamwork/" target="_blank" rel="noopener noreferrer">Teamwork agent teams (/teamwork)</a> · <a href="https://antigravity.google/docs/commands/grill-me/" target="_blank" rel="noopener noreferrer">/grill-me</a> · <a href="https://antigravity.google/docs/plan/" target="_blank" rel="noopener noreferrer">/plan</a> · <a href="https://antigravity.google/docs/commands/goal/" target="_blank" rel="noopener noreferrer">/goal</a> · <a href="https://antigravity.google/docs/commands/compact/" target="_blank" rel="noopener noreferrer">/compact</a> · <a href="https://antigravity.google/docs/cli/commands/effort/" target="_blank" rel="noopener noreferrer">/effort</a> · <a href="https://antigravity.google/docs/cli/commands/usage/" target="_blank" rel="noopener noreferrer">/usage</a> · <a href="https://antigravity.google/docs/sdk/workflows/" target="_blank" rel="noopener noreferrer">Python SDK Workflows</a></p>
