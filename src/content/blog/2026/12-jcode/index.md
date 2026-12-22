---
title: "jcode: Inside the Rust Multi-Agent Coding Harness Built for Parallel Terminal Work"
description: "Deep dive into jcode (v1.11.7 / 1.11.8): Rust Edition 2024 shared daemon, root-only swarm fan-out, TypeSafe Jev memory recall, and verified PSS benchmarks."
pubDate: 2026-12-22T15:56:00+01:00
category: "AI Agents"
featured: false
author: "Alex Trinity"
readTime: "9 min read"
cardImage: "./cover.webp"
cardImageAlt: "Official jcode launch frame showing a dual-pane terminal interface running parallel coding sessions with the torus brand mark"
tags: ["AI Agents", "Rust", "Coding Agents", "Terminal UI", "Multi-Agent", "MCP", "Swarm Orchestration", "Open Source", "Prompt Caching"]
keywords: ["jcode", "1jehuang jcode", "Rust coding agent harness", "multi-agent coding workflow", "jcode serve daemon", "jcode swarm fan-out", "TypeSafe Jev memory recall", "jcode PSS benchmark", "ratatui-jcode", "agentgrep", "KV cache monitor", "self-dev reload", "serverless relay socket", "MCP shared pool", "set_context_cap", "phases lanes items todos", "jcode optimization SKILL.md", "MIT Rust Edition 2024", "YC S26 jcode", "Claude Code alternative Rust"]
---

# jcode: Inside the Rust Multi-Agent Coding Harness Built for Parallel Terminal Work

Running one terminal coding agent is easy. Running ten or seventeen of them in parallel without burning gigabytes of RAM, duplicating **MCP** (Model Context Protocol) servers, or letting two agents silently overwrite each other's edits is an infrastructure problem. **jcode** (`1jehuang/jcode`), created by Jeremy Huang (`1jehuang`, **Y Combinator S26**), tackles that problem in **Rust Edition 2024** (`MIT` license) as a monolithic workspace of **~90+ crates** plus a vendored fork of **`ratatui`** (`vendor/ratatui-jcode/{ratatui-core,ratatui-widgets}`). As of December 22, 2026, the repository reports **23,637 stars**, **2,774 forks**, and **3.63M GitHub downloads** (`docs/badges/downloads.json`), with latest GitHub release **`v1.11.7`** (published December 19, 2026, 11 release assets) and `Cargo.toml` at **`1.11.8`**.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCE</span> <a href="https://github.com/1jehuang/jcode" target="_blank" rel="noopener noreferrer">1jehuang/jcode (GitHub Repository)</a> · <a href="https://github.com/1jehuang/jcode/releases/tag/v1.11.7" target="_blank" rel="noopener noreferrer">v1.11.7 Release</a> · <a href="https://jcode.sh" target="_blank" rel="noopener noreferrer">jcode.sh</a> · <a href="https://jcode.sh/docs" target="_blank" rel="noopener noreferrer">jcode Docs</a> · <a href="https://www.ycombinator.com/companies/jcode" target="_blank" rel="noopener noreferrer">Y Combinator S26 Profile</a> · <a href="https://github.com/1jehuang/jcode/blob/master/.jcode/skills/optimization/SKILL.md" target="_blank" rel="noopener noreferrer">Bundled Optimization Skill (.jcode/skills/optimization/SKILL.md)</a> — All primary URLs verified HTTP 200 on December 22, 2026.</p>

---

## 1. Snapshot: Why jcode Stands Out

Most coding agent CLIs treat every terminal tab as an isolated process with its own runtime, tool pool, and memory overhead. **jcode** inverts that model by separating thin terminal clients from a detached background daemon that coordinates sessions, shared pools, swarm messaging, and live reloads.

| Dimension | Verified Fact (Dec 22, 2026 Snapshot) |
| :--- | :--- |
| **Repository & License** | `1jehuang/jcode` (`MIT`), default branch `master` |
| **Creator / Batch** | Jeremy Huang (`1jehuang`, X: `@1jehuang`), Y Combinator **S26** |
| **Language & Workspace** | Rust Edition 2024 (~90+ crates + vendored `ratatui-jcode`) |
| **Release / Crate Version** | GitHub release **`v1.11.7`** (`2026-12-19`) · `Cargo.toml` **`1.11.8`** |
| **Adoption Signals** | **23,637** stars · **2,774** forks · **3.63M** GitHub downloads |
| **Release Cadence** | Rapid daily/hourly shipping (`v1.10.0` on Dec 17 through `v1.11.7` on Dec 19, 2026) |
| **Memory Recall Engine** | **TypeSafe `Jev`** typed relevance decisions (default builds omit ONNX/embeddings) |
| **Bundled Agent Skill** | [`.jcode/skills/optimization/SKILL.md`](https://github.com/1jehuang/jcode/blob/master/.jcode/skills/optimization/SKILL.md) |

The workspace separates core runtime (`jcode-agent-runtime`, `jcode-app-core`, `jcode-base`, `jcode-core`, `jcode-protocol`, `jcode-storage`, `jcode-transport`, `jcode-harness-api`, `jcode-harness-api-server`, `jcode-sdk`), **TUI** rendering (`jcode-tui`, `jcode-tui-core`, `jcode-tui-markdown`, `jcode-tui-mermaid`, `jcode-tui-messages`, `jcode-tui-render`, `jcode-tui-style`, `jcode-tui-anim`, `jcode-tui-workspace`, `jcode-terminal-image`, `jcode-render-core`), multi-agent orchestration (`jcode-swarm-core`, `jcode-plan`, `jcode-todo-policy`, `jcode-task-types`, `jcode-selfdev-types`, `jcode-compaction-core`, `jcode-overnight-core`), providers (Anthropic, OpenAI, OpenRouter, Gemini, Copilot, Antigravity, Bedrock, Cursor runtime, Grok build runtime, Azure auth, plus `jcode-provider-doctor` and `jcode-schema-dialect`), and companion modules (`jcode-serverless`, `jcode-serverless-tui`, `jcode-companion`, `jcode-voice`, `jcode-pdf`, `jcode-codemode`).

### Installation & Update Channels

```bash
# macOS & Linux
curl -fsSL https://jcode.sh/install | bash

# Prereleases (Linux x86_64, supports live-updating running sessions)
curl -fsSL https://jcode.sh/install | bash -s -- --prerelease
```

```powershell
# Windows (PowerShell, not Git Bash) — auto-selects x64 or ARM64
irm https://jcode.sh/install.ps1 | iex
jcode
```

Channel switching is built in via `jcode update --prerelease` / `jcode update --stable` (or `/update prerelease` / `/update stable` inside a session). **jcode** also supports video input: drop a clip into the terminal or run `jcode run --video clip.mp4 'What changes on screen?'`. The README notes that GPT-6.3 Astra with an OpenAI API key can request both frames and audio, while a ChatGPT/Codex sign-in receives timestamped frames **without audio**.

---

## 2. Shared Daemon Architecture & Local Serverless Relay

Rather than booting a fresh runtime per tab, compatible terminals attach to a single detached background **daemon** (`jcode serve`, spawned via `setsid()`).

<figure class="mfig"><img src="/images/jcode/fig01-daemon-swarm-architecture.svg" alt="Monochrome architecture diagram of jcode showing thin terminal clients connecting via Unix socket or named pipe to the detached shared daemon, local serverless relay, MCP pool, and root-only one-level swarm fan-out" width="960" height="460" loading="eager" /><figcaption>FIG 01 // jcode's detached daemon topology: compatible local terminals share <code>jcode.sock</code> (or a Windows named pipe), interactive serverless sessions share <code>jcode-sl-&lt;digest&gt;.sock</code>, and only depth-0 root sessions can fan out one-level swarm workers with automatic file-conflict notices.</figcaption></figure>

Key architectural mechanics documented in `docs/SERVER_ARCHITECTURE.md` (referenced from [`README.md`](https://github.com/1jehuang/jcode/blob/master/README.md)):

- **IPC transport & discovery:** Linux and macOS use a **Unix socket** (`/run/user/$UID/jcode.sock`); Windows uses a **named pipe**. Debugging attaches to `jcode-debug.sock`, and running servers are registered in `~/.jcode/servers.json`.
- **Memorable naming:** Each server receives a modifier (such as `blazing`, `frozen`, or `swift`), and each session receives an animal noun (such as `fox`, `bear`, or `owl`), producing identifiers like `blazing fox`.
- **Shared MCP pool:** Multiple sessions share one pool of connected MCP tool servers inside the daemon instead of spawning duplicate child processes per tab.
- **Idle timeout:** The shared server exits after a fixed **300 seconds (5 minutes)** with no attached clients and no live headless swarm workers, polled every 10 seconds.
- **Local serverless relay:** Interactive serverless launches share a separate local relay socket (`jcode-sl-<digest>.sock`, distinct from `jcode.sock`), scoped by authenticated account and compatible settings.
- **One-shot headless mode:** `jcode run` builds an `Agent` directly in-process without starting a daemon—unless the `swarm` tool is invoked, which spawns a server on demand.
- **Live `/reload` self-dev mode:** jcode can enter self-development mode to edit, compile, and test its own Rust source code, then invoke `/reload`. The server calls `exec` into the newly built binary on the **same socket path**, and connected clients reconnect automatically without losing their sessions.

<figure class="mfig"><img src="/images/jcode/official-resume-menu.avif" alt="Official jcode resume menu screenshot showing multi-session selection with preview pane inside the terminal UI" width="1400" height="857" loading="lazy" /><figcaption>FIG 02 // Official jcode session resume menu with live preview pane, letting developers jump across concurrent sessions managed by the shared daemon. Source: <a href="https://jcode.sh" target="_blank" rel="noopener noreferrer">jcode.sh</a>.</figcaption></figure>

---

## 3. Root-Only Swarm Fan-Out & File-Conflict Notices

Multi-agent orchestration in **jcode** is deliberately constrained to keep coordination predictable and debuggable. Activate it with `/effort swarm`, which does not rewrite the system prompt; instead, it appends `"Use swarms to get things done in parallel."` to each user message and runs the root session at `agents.swarm_root_effort`.

- **Former `swarm-deep` removed:** The older task-graph mode (`task_graph`, `expand_node`, `complete_node`, `inject_gap`) has been removed from the architecture.
- **Root-only one-level fan-out:** Only the depth-0 root session may spawn worker agents. Workers report back through `report_back_to_session_id` and **cannot** recursively spawn grandchildren.
- **5-minute parallelism reminder:** If the root spends 5 minutes in a turn with fewer than 2 active workers, jcode emits a one-time reminder asking whether independent tasks would benefit from parallel execution.
- **Automatic file-conflict notices:** When Agent A modifies a file that Agent B has already read, the daemon notifies Agent B that code shifted under its feet so it can inspect the diff or proceed consciously.
- **Automatic worker output delivery:** When an owned worker completes a prompted turn, the server automatically forwards a bounded tail of its output to the owning coordinator—no separate reporting tool call is required.
- **Communication & lifecycle:** Agents communicate over DMs, repo-scoped broadcasts, server-wide broadcasts, and channels. Workers transition through explicit lifecycle states: `spawned`, `ready`, `running`, `blocked`, `completed`, `failed`, `stopped`, and `crashed`.
- **Shared out-of-band plan:** Each `swarm_id` holds a single `VersionedPlan` owned by the root coordinator, stored in daemon snapshots rather than inside the git repo so it survives reloads and crashes. Optional git worktrees can isolate parallel edits.

<figure class="mfig"><img src="/images/jcode/official-swarm-conflict.avif" alt="Official jcode screenshot showing an automatic swarm file-conflict notification alerting an agent that another worker modified a file it had read" width="1080" height="1322" loading="lazy" /><figcaption>FIG 03 // Official swarm file-conflict notice in action: when one worker edits a file another session previously read, the daemon alerts the affected session automatically. Source: <a href="https://jcode.sh" target="_blank" rel="noopener noreferrer">jcode.sh</a>.</figcaption></figure>

---

## 4. Harness Engineering: Context, Cache & Planning

Beyond the daemon and swarm layer, [`docs/HARNESS.md`](https://github.com/1jehuang/jcode/blob/master/docs/HARNESS.md) documents a set of focused primitives aimed at lowering wasted tokens and keeping long-running sessions disciplined:

- **`agentgrep`:** An agent-oriented code search tool (`crates/jcode-app-core/src/tool/agentgrep.rs`) that returns matches together with enclosing file structure (functions and locations), adaptively trimming output based on what the agent has already seen to avoid repeating context.
- **KV cache monitor:** Tracks provider-reported prompt cache usage and compares request signatures (`crates/jcode-base/src/kv_cache_monitor.rs`) to detect meaningful cache misses inside the agent and emit classified cache-miss events.
- **`phases → lanes → items` todos:** Structured planning where phases execute sequentially, lanes inside a phase can run in parallel, and optional `after` prerequisites let a lane begin as soon as specific tasks in earlier phases finish.
- **Per-session context ceilings (`set_context_cap`):** Sets a persistent compaction budget per session (never exceeding the model's context window).
- **Subprocess env & proxy isolation:** `SetSessionEnv` applies ephemeral per-session environment overrides (explicitly lost on daemon restart or reload) and HTTP proxy routing (`HTTP_PROXY`, `HTTPS_PROXY`, `ALL_PROXY`, `NO_PROXY`) for `webfetch`/`websearch` with an LRU pool capped at 32 configs.
- **Bridge lifecycle & pricing:** `jcode api-bridge --stdio --cleanup-on-eof` cancels pending work and archives temporary sessions on stdin EOF, while bridge `token_usage` tracks `prompt_tokens`, provider-specific cache reads/writes (`cache_write_ttls`), and API-equivalent `pricing` (`metered` nanos, `unpriced`, `partial`).

<figure class="mfig"><img src="/images/jcode/official-cache-cold.avif" alt="Official jcode screenshot showing a KV cache cold miss notification inside the terminal interface" width="1080" height="1322" loading="lazy" /><figcaption>FIG 04 // Official KV cache-cold notification alerting the operator when a prompt prefix changes enough to trigger a cache miss. Source: <a href="https://jcode.sh" target="_blank" rel="noopener noreferrer">jcode.sh</a>.</figcaption></figure>

---

## 5. Memory Recall: TypeSafe `Jev`, Not Default ONNX Embeddings

> **Accuracy correction vs. older third-party articles:** Several older blog posts and summaries still describe **jcode** as using local semantic vector embeddings with ONNX. That is **outdated**. According to [`docs/MEMORY_ARCHITECTURE.md`](https://github.com/1jehuang/jcode/blob/master/docs/MEMORY_ARCHITECTURE.md) (updated September 19, 2026), **default builds no longer include the ONNX/tokenizer embedding stack**. The `embeddings` Cargo feature remains opt-in only for historical benchmarks and debugging.

Instead, jcode performs recall through **TypeSafe `Jev` typed relevance decisions**:

- **Zero local vector stack:** No vector database, no embedding model, no BM25 prefilter, no generative reranker, and no sidecar LLM inside recall.
- **Compatible local storage:** Memories remain stored locally in `~/.jcode/memory/global.json` and `~/.jcode/memory/projects/<working-directory-hash>.json`.
- **Provider order (`auto`):** (1) Jcode gateway subscription (`/v1/decisions`), (2) OpenRouter (`openrouter.ai/api/alpha/decisions`), (3) TypeSafe (`api.typesafe.ai/v1/systemone`), and (4) AI/ML API (`api.aimlapi.com/v1/decisions`).
- **Strict batching & fail-closed behavior:** Up to **24 memories** per batch, **64 KiB** encoded request budget, **60-second** whole-selection deadline, and at most **5 memories** returned by auto-recall (it may return 0). Relevance threshold sits in `0.8..=1.0`. If any batch fails, the entire selection is invalidated (**fail closed**, no silent fallback).
- **Privacy trade-off:** Storage stays on disk locally, but Jev recall sends the focused query and candidate memories to the selected remote decision provider.

---

## 6. Verified Memory & Startup Benchmarks (Dates Separated)

Benchmark numbers in the coding-agent ecosystem are frequently mixed across incompatible versions and test harnesses. Below, jcode's **December 20–21, 2026 scripted PSS benchmarks** and its **October 21, 2026 live-model snapshot** are presented cleanly separated with their exact methodologies.

<figure class="mfig"><img src="/images/jcode/fig02-pss-memory-benchmarks.svg" alt="Static monochrome bar chart showing jcode December 21 2026 PSS per extra session across local headless, serverless headless, local terminal, and serverless terminal workloads before and after optimization" width="960" height="460" loading="lazy" /><figcaption>FIG 05 // Verified December 21, 2026 PSS per extra session (MiB, median of 5 paired differences <code>(PSS_10 - PSS_1) / 9</code>) comparing commits <code>0e21bac71</code> and <code>a0e9d2a13</code>. Scripted replies; real daemon, tools, and terminals.</figcaption></figure>

### A. December 21, 2026 — Serverless vs. Local Terminal PSS

Source: [`docs/benchmarks/session-pss-2026-12-21.md`](https://github.com/1jehuang/jcode/blob/master/docs/benchmarks/session-pss-2026-12-21.md). Compares two jcode commits (`0e21bac71` vs. `a0e9d2a13`) on Linux x86-64 (Intel Core Ultra X9 388H, 16 CPUs, Linux 7.3.6, glibc 2.44, Rust 1.99.1). Model replies are **scripted** while the agent loop, tools (`bash`, `read`, `agentgrep`), terminals, and daemon are real. Metric: **PSS** (Proportional Set Size) from `/proc/<pid>/smaps_rollup`, median of 5 paired `(PSS_10 - PSS_1) / 9` differences in MiB. This does **not** compare against external agents and excludes remote gateway inference.

| Workload | Before (MiB/extra) | After (MiB/extra) | Change | After 1 Session | After 10 Sessions |
| :--- | ---: | ---: | ---: | ---: | ---: |
| **Local headless, 5 turns** | 0.61 | **0.62** | +0.02 | 56.24 MiB | 61.84 MiB |
| **Serverless headless, 5 turns** | 0.49 | **0.48** | -0.01 | 52.93 MiB | 57.64 MiB |
| **Local terminal, 5 turns** | 7.09 | **6.95** | -0.14 | 93.98 MiB | 156.32 MiB |
| **Serverless terminal, 5 turns** | 7.87 | **6.92** | -0.95 | 92.99 MiB | 155.06 MiB |
| **Local terminal, no turns** | 6.39 | **6.10** | -0.29 | 85.19 MiB | 140.66 MiB |
| **Serverless terminal, no turns** | 7.08 | **6.31** | -0.77 | 84.13 MiB | 140.56 MiB |

Optimizations driving the December 21 numbers: moving pooled TLS/HTTP bootstrap onto a short-lived thread (native root certs previously triggered 4,567,752 bytes of allocation traffic that left glibc pages resident), deduplicating immutable static tables (login catalog 8→1, compatible-provider catalog 12→1, Unicode case table 2→1, cutting dirty executable relocation pages from 3,600 KiB to 3,376 KiB per process), capping companion scheduler workers at 4 (down from 18 threads to 6 on a 16-CPU host), and skipping unused CLI subcommand construction on terminal launches.

### B. December 20, 2026 — Headless & Terminal PSS

Source: [`docs/benchmarks/session-pss-2026-12-20.md`](https://github.com/1jehuang/jcode/blob/master/docs/benchmarks/session-pss-2026-12-20.md). Same scripted methodology comparing `c9516e5e0` vs. `9e33c884f` on Linux:

| Workload | Before (MiB/extra) | After (MiB/extra) | Relative Drop | After 1 / 10 Sessions |
| :--- | ---: | ---: | ---: | ---: |
| **Headless, 5 turns** | 1.41 | **0.67** | -52% | 56.09 / 62.02 MiB |
| **Local terminal, 5 turns** | 8.89 | **7.21** | -19% | 94.25 / 159.09 MiB |
| **Fresh local terminal** | 7.49 | **6.55** | -13% | — / 145.01 MiB |
| **Fresh serverless terminal** | 8.01 | **7.19** | -10% | — / 148.90 MiB |

Those gains came from sharing tool definitions across sessions after catalog comparison, eliminating duplicate client transcripts, and reusing the terminal's previous frame instead of keeping a third copy.

### C. October 21, 2026 — Earlier Cross-Tool Live-Model Snapshot

Source: `README.md` `<details>` section (`scripts/bench_headless_memory.py` at commit `e168c36c`). Keep this separate from the December scripted PSS series above:

| Tool | First Session RAM | Additional Session RAM | Multiplier vs. jcode | Time to First Input (10 launches) |
| :--- | ---: | ---: | ---: | ---: |
| **jcode** | **71.3 MB** | **~3.3 MB** | baseline | **19.1 ms** (baseline) |
| **OpenCode** | 637.1 MB | ~5.9 MB | 1.8× more | 1047.9 ms (54.9× slower) |
| **pi** | 84.0 MB | ~79.6 MB | 24.1× more | 596.4 ms (31.2× slower) |
| **Claude Code** | 272.9 MB | ~169.3 MB | 51.3× more | 3512.8 ms (183.9× slower) |
| **Codex CLI** | 398.6 MB | ~194.1 MB | 58.8× more | 905.8 ms (47.4× slower) |

> **Warning on older graphics:** An older static image still inside the repository (`assets/demos/jcode-vs-claude-code.png`) displays earlier single-machine figures (`67 MB` binary, `30 MB` idle RAM, `8 ms` startup, `~970 MB` for 10 sessions vs. Claude Code `213 MB` binary, `203 MB` idle, `124 ms` startup, `~2+ GB`). Do **not** conflate those legacy figures with the October 21 or December 20–21, 2026 documented benchmarks.

---

## 7. Bundled Agent Skill: `optimization`

Alongside the harness itself, jcode ships an internal Agent Skill at [`.jcode/skills/optimization/SKILL.md`](https://github.com/1jehuang/jcode/blob/master/.jcode/skills/optimization/SKILL.md) (inside [`1jehuang/jcode`](https://github.com/1jehuang/jcode)). It defines a disciplined workflow for performance, latency, throughput, and memory work: define target metrics, measure comprehensively, attribute bottlenecks, validate with static analysis, and prioritize macro-optimizations before micro-optimizations. Its `allowed-tools` list explicitly enables `bash, read, write, grep, agentgrep, batch, todo`—reflecting how the project's own PSS optimization commits are executed.

---

## 8. Glossary of Technical Terms

| Term / Acronym | Plain-Language Meaning |
| :--- | :--- |
| **TUI** | Terminal User Interface — a full-screen interactive UI drawn inside the terminal instead of a browser or Electron window. |
| **Daemon** | A detached background process (`jcode serve` via `setsid()`) that stays alive independently of any single terminal tab. |
| **Unix Socket** | A local file-path IPC endpoint (`/run/user/$UID/jcode.sock`) used on Linux and macOS for fast inter-process communication. |
| **Named Pipe** | Windows' equivalent local IPC mechanism connecting thin terminal clients to the jcode daemon. |
| **PSS** | Proportional Set Size — a Linux memory metric (`/proc/<pid>/smaps_rollup`) that divides shared memory pages proportionally across processes. |
| **RSS** | Resident Set Size — total memory pages mapped to a process, which can double-count shared pages in multi-process benchmarks. |
| **KV Cache** | Key-Value / Prompt Cache — provider-side reuse of repeated prompt prefixes to cut latency and token costs. |
| **MCP** | Model Context Protocol — an open standard for connecting external tool servers; pooled once across sessions inside jcode's daemon. |
| **`ratatui`** | A popular Rust TUI library; jcode vendors a customized fork at `vendor/ratatui-jcode/{ratatui-core,ratatui-widgets}`. |
| **ONNX** | Open Neural Network Exchange — a runtime format previously used for local embedding models; omitted from jcode's default builds now. |
| **Self-Dev `/reload`** | jcode's live binary-replacement command that `exec`s the daemon into a freshly compiled binary on the same socket path. |
| **Swarm Fan-out** | Spawning parallel worker agents from a single depth-0 root coordinator (one level deep, no grandchildren). |
| **Headless Mode** | Running jcode without an interactive terminal UI (for example `jcode run` or automated CI/bridge calls). |
| **`Jev`** | TypeSafe's typed relevance-decision API used by jcode for memory recall instead of local vector embeddings or generative rerankers. |
| **MiB / MB** | Binary mebibyte (`1,048,576` bytes, used by Linux `/proc/<pid>/smaps_rollup` and Dec 2026 PSS benchmarks) vs. decimal megabyte (`1,000,000` bytes, used in the Oct 2026 README table). |

<p class="mfig-source-note"><span class="mfig-source-label">VERIFIED SOURCES</span> <a href="https://github.com/1jehuang/jcode" target="_blank" rel="noopener noreferrer">1jehuang/jcode</a> · <a href="https://jcode.sh" target="_blank" rel="noopener noreferrer">jcode.sh</a> · <a href="https://jcode.sh/docs" target="_blank" rel="noopener noreferrer">jcode Docs</a> · <a href="https://www.ycombinator.com/companies/jcode" target="_blank" rel="noopener noreferrer">Y Combinator: jcode (S26)</a> · <a href="https://github.com/1jehuang/jcode/blob/master/README.md" target="_blank" rel="noopener noreferrer">README.md</a> · <a href="https://github.com/1jehuang/jcode/blob/master/docs/HARNESS.md" target="_blank" rel="noopener noreferrer">docs/HARNESS.md</a> · <a href="https://github.com/1jehuang/jcode/blob/master/docs/MEMORY_ARCHITECTURE.md" target="_blank" rel="noopener noreferrer">docs/MEMORY_ARCHITECTURE.md</a> · <a href="https://github.com/1jehuang/jcode/blob/master/docs/benchmarks/session-pss-2026-12-20.md" target="_blank" rel="noopener noreferrer">session-pss-2026-12-20.md</a> · <a href="https://github.com/1jehuang/jcode/blob/master/docs/benchmarks/session-pss-2026-12-21.md" target="_blank" rel="noopener noreferrer">session-pss-2026-12-21.md</a> · <a href="https://github.com/1jehuang/jcode/releases/tag/v1.11.7" target="_blank" rel="noopener noreferrer">Release v1.11.7</a> · <a href="https://github.com/1jehuang/jcode/blob/master/.jcode/skills/optimization/SKILL.md" target="_blank" rel="noopener noreferrer">.jcode/skills/optimization/SKILL.md</a> — Checked December 22, 2026.</p>
