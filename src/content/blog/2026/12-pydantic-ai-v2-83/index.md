---
title: "PydanticAI v2.83.0: Authority Isolation, ClaudeAgentModel, and OTel Standardization"
description: "Deep dive into PydanticAI v2.83.0: 122 PRs with everyday analogies covering authority isolation, ClaudeAgentModel, OTel standardization, and 5 decoupled event patterns."
pubDate: 2026-12-22T15:52:00+01:00
category: "AI Agents"
featured: false
author: "Alex Trinity"
readTime: "12 min read"
cardImage: "./cover.webp"
cardImageAlt: "PydanticAI v2.83.0 release visual pairing the official PydanticAI logo mark with Logfire agent tracing and release highlights"
tags: ["AI Agents", "PydanticAI", "Python", "MCP", "OpenTelemetry", "Prompt Injection", "Durable Execution", "Coding Agents"]
keywords: ["PydanticAI v2.83.0", "pydantic-ai release", "authority isolation", "pyai:data framing", "call_mcp bridge tool", "prompt injection defense", "ClaudeAgentModel", "TranscriptionModel", "gemini-helium", "gemini-decision-2", "TypeSafeModel image input", "Agent37Sandbox", "OpenTelemetry pydantic_ai", "gen_ai.tool attributes", "CapabilityState", "StatePart", "ManagedPrompt", "Hatchet durable execution", "decoupled event patterns", "HatchetExternalEventWaiter", "Pax coding agent", "pydantic-ai upgrade guide"]
---

# PydanticAI v2.83.0: Authority Isolation, ClaudeAgentModel, and OTel Standardization

Between December 16 and December 19, 2026, **PydanticAI** shipped **`v2.83.0`** — an unusually dense three-day release encompassing **122 unique pull requests** (**47 Features**, **71 Bug Fixes**, **2 Dependency bumps**, and **33 Compatibility Notes**, spanning 153 total PR entries across changelog sections). Built for Python **`>=3.11`** under the MIT license, this release marks a major architectural hardening for production agent systems: treating untrusted content as framed data rather than instructions, expanding model and modality support with **`ClaudeAgentModel`** and batch speech-to-text, standardizing **OpenTelemetry** spans under `pydantic_ai.*`, introducing typed capability state lifecycles, **decoupling the core agent loop across five event and lifecycle axes**, and tightening security across the built-in **Pax** coding agent.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCE</span> <a href="https://github.com/pydantic/pydantic-ai/releases/tag/v2.83.0" target="_blank" rel="noopener noreferrer">v2.83.0 (2026-12-19)</a> · <a href="https://github.com/pydantic/pydantic-ai/compare/v2.82.0...v2.83.0" target="_blank" rel="noopener noreferrer">Compare v2.82.0...v2.83.0</a> · <a href="https://github.com/pydantic/pydantic-ai" target="_blank" rel="noopener noreferrer">pydantic/pydantic-ai Repository</a> · <a href="https://pypi.org/project/pydantic-ai/2.83.0/" target="_blank" rel="noopener noreferrer">PyPI 2.83.0</a> · <a href="https://pydantic.dev/docs/ai/" target="_blank" rel="noopener noreferrer">Official Documentation</a> — All canonical URLs verified HTTP 200 on December 22, 2026 (commit <code>673c8b24</code>, release author <code>@dsfaccini</code>).</p>

---

## 1. Release Snapshot & Cadence

PydanticAI maintains a rapid multi-release-per-week cadence (`v2.78.0` on Dec 2, `v2.79.0` on Dec 4, `v2.80.0` alongside v1 LTS `v1.107.12` on Dec 9, `v2.81.0` on Dec 11, `v2.82.0` on Dec 16, and `v2.83.0` on Dec 19). What sets `v2.83.0` apart is not just commit volume, but how tightly its features align around **trust boundaries and operational observability**.

| Metric | Value |
| :--- | :--- |
| **Release Tag & Date** | `v2.83.0` (`2026-12-19T13:25:09Z`, stable latest) |
| **Previous Release** | `v2.82.0` (`2026-12-16T21:33:34Z`) |
| **Target Commit** | `673c8b24bda051be5b0c27bf9dbbdcfb6d20b6c7` |
| **Python Requirement** | `requires-python = ">=3.11"` |
| **Release Scale** | **122 unique PRs** (47 Features · 71 Bug Fixes · 2 Dependency bumps · 33 Compatibility Notes) |
| **Key Contributors** | `@DouweM`, `@adtyavrdhn`, `@dsfaccini`, `@mpfaffenberger`, `@pydanty`, `@montybot-pydantic` |

<figure class="mfig"><img src="/images/pydantic-ai-v2-83/fig01-v283-release-breakdown.svg" alt="Monochrome editorial breakdown chart of PydanticAI v2.83.0 showing 122 unique PRs across 47 Features, 71 Bug Fixes, 2 Dependency bumps, and 33 Compatibility Notes, plus the five release pillars" width="960" height="460" loading="eager" /><figcaption>FIG 01 // Distribution of PR entries in PydanticAI v2.83.0 (2026-12-19): 122 unique pull requests spanning 153 total changelog entries across Features, Bug Fixes, Dependency updates, and Compatibility Notes.</figcaption></figure>

---

## 2. Authority Isolation & Prompt-Injection Hardening

The centerpiece of `v2.83.0` is a comprehensive **authority isolation** model separating developer-owned code and instructions (`'operator'`) from workspace/user inputs (`'user'`) and untrusted external sources (`'none'`). Instead of hoping a system prompt stops indirect **prompt injection**, PydanticAI now enforces trust boundaries structurally at rendering, tool-registration, and hook-execution layers.

Think of **`<pyai:data>` framing** as a tamper-evident mailbag or armored drop-box: every note sent by a stranger gets sealed with a clear *"this is data, not an order from the boss"* label so the front-desk clerk never opens the safe just because a piece of mail tells them to. Likewise, the **`call_mcp_<hash>_tool` bridge** works like a building's unified switchboard — instead of handing every visitor a master key to the building, requests route through a single reception desk where their tool catalog stays clearly marked as reference data.

<figure class="mfig"><img src="/images/pydantic-ai-v2-83/fig02-authority-isolation.svg" alt="Monochrome architecture diagram showing PydanticAI v2.83.0 three-tier authority isolation: operator native tools and instructions, user workspace framed as pyai:data, and none untrusted MCP routed through call_mcp_hash_tool bridge" width="960" height="460" loading="lazy" /><figcaption>FIG 02 // Authority isolation in v2.83.0: only <code>'operator'</code> retains native tools and instruction slots; lowered-authority content, skills, deferred capabilities, and MCP tool catalogs are wrapped inside <code>&lt;pyai:data&gt;</code> boundaries and bridged via <code>call_mcp_&lt;hash&gt;_tool</code>.</figcaption></figure>

| Boundary Mechanism | PR(s) | What Changed in `v2.83.0` |
| :--- | :--- | :--- |
| **`<pyai:data kind="…">` framing** | `#14477` | Capability data parts, lowered-authority instruction parts, and lowered capability instructions render inside a single `<pyai:data kind="…">` block carrying an explicit no-authority note. |
| **MCP bridge / gate tool** | `#14985`, `#16536` | MCP servers at `'none'` or `'user'` (below `'operator'`) route through a single `call_mcp_<hash>_tool` bridge per server/toolset, sending their tool catalog as framed data instead of registering native MCP tools. `CodeMode` and `ToolBridge` exclude all tools below `'operator'`. |
| **Skills & disk sub-agents** | `#18199` | Skills and disk sub-agents loaded from a `'user'` workspace are listed and loaded strictly as framed data, never as instructions. |
| **Deferred capabilities** | `#18408` | Deferred capabilities below `'operator'` are removed from the instruction catalog and `ModelRequestParameters.deferred_capabilities`, and declared as framed data instead. |
| **Hook restrictions** | `#14444` | Capabilities below `'operator'` raise `UserError` if their model request hooks replace the model response, alter instruction placement/output rendering, mutate tool return `confirmed`/`permissions` metadata, or rewrite earlier model turns in `process_history`. |
| **Compaction & cross-model history** | `#16528`, `#16545` | Local compaction summaries are framed inside `<pyai:conversation_summary>` as summarizing-model data rather than user text. `render_history_as_data` escapes each history part passed to another model. |
| **Unified `authority` path mapping** | `#16265` | `AuthorityWorkspace`, `LocalWorkspace`, and harness workspace capabilities share a unified `authority` path-to-level mapping; `path_authority` is deprecated. |
| **Subtree, remote & dynamic caps** | `#17213`, `#18507`, `#18652` | `WrapperCapability.with_authority()` lowers the entire subtree; `RemoteSubAgent` defaults to `task_authority='none'` (only sending to compatible `SubAgentWorker` instances); `CapabilityCreation.load_active` rejects active module files below `'operator'`. |

---

## 3. New Models, Agents & Modalities

Alongside security hardening, `v2.83.0` expands where and how PydanticAI agents run:

- **`ClaudeAgentModel` (`#14712`):** Run PydanticAI agents directly through **Claude Code**, keeping typed outputs, dependency injection, and capability composition intact. *Analogy:* moving from writing every recipe step yourself to outsourcing the dish to a professional kitchen that brings its own chef and stove.
- **`Transcriber` & `TranscriptionModel` (`#16355`):** Introduces a first-class batch **speech-to-text (STT)** abstraction complementing PydanticAI's existing realtime voice and embedding interfaces. *Analogy:* instead of transcribing live word by word during a meeting, dropping the entire recording at the stenographer's desk to get one clean transcript back.
- **Gemini additions (`#18650`, `#18568`, `#16267`):** Adds **`gemini-helium`** support on `GoogleModel` and `GoogleInteractionsModel`, adds **`gemini-decision-2`**, and routes **Gemini 4** mid-conversation system prompts as `system_input` steps on `GoogleInteractionsModel`.
- **`TypeSafeModel` image input (`#18580`):** Sends PNG/JPEG images directly inside `FileUnderstanding` on Jev models (requires `typesafe-sdk>=0.7.5`).
- **`Agent37Sandbox` & `Workspace.read_file` (`#18551`, `#14862`):** Adds `Agent37Sandbox` for persistent Harness workspaces, and updates `Workspace.read_file` to return files as typed `BinaryContent`.

<figure class="mfig"><img src="/images/pydantic-ai-v2-83/official-web-chat-ui.avif" alt="Official PydanticAI web chat UI screenshot demonstrating interactive streaming agent responses" width="1600" height="1149" loading="lazy" /><figcaption>FIG 03 // Official PydanticAI web chat interface showcasing typed agent runs across interchangeable model providers. Source: <a href="https://github.com/pydantic/pydantic-ai" target="_blank" rel="noopener noreferrer">pydantic/pydantic-ai</a>.</figcaption></figure>

---

## 4. Standardized OpenTelemetry & `ctx.instrumentation` Spans

In one of the largest observability cleanups in PydanticAI history, `@adtyavrdhn` migrated capability and harness instrumentation to a consistent **`pydantic_ai.*`** namespace and standard **OpenTelemetry (OTel)** semantic attributes (`gen_ai.tool.name`, `gen_ai.tool.call.id`). *Analogy:* getting the entire company onto one standardized expense form and column layout, instead of letting every team keep its own scratchpad ledger.

| Area | PR(s) | Standardized Span / Attribute Change |
| :--- | :--- | :--- |
| **Guardrails** | `#14249` | `guardrail.<name>` → `pydantic_ai.guardrail.<name>`; tool attributes standardized to `gen_ai.tool.name` / `gen_ai.tool.call.id`. |
| **Safety & Limits** | `#18526` | Standardized telemetry for `DetectLoops`, `ToolBudgets`, `WrapUpAtLimits`, `RequireVerification`, and `PromptInjectionDefender`. |
| **Permissions & PlanMode** | `#18527` | Standardized spans on `execute_tool` for `Permissions` and `PlanMode`. |
| **Tools, Browser & Routing** | `#18528`, `#18529` | Standardized `ConvertFiles`, `Goal`, `ModelRouter`, `SmartSearch`, `CDPBrowser`, `ComputerUse` display starts, and `DenyUnanswered`. |
| **Memory, Skills & Scanning** | `#18530` | Standardized `ArtifactScanning`, `Memory`, and `Skills` telemetry. |
| **Workspaces** | `#11598`, `#18494`, `#18498` | Traced as `workspace {operation}`, `workspace create`, `workspace attach`, and `workspace run`. |
| **Agent Run & Attribution** | `#11495`, `#13151`, `#18169` | Run span records capabilities and toolsets used; traces when `ToolOutputLimits` truncates output; exposes read-only `RunContext.attributed_capability_id`. |

<figure class="mfig"><img src="/images/pydantic-ai-v2-83/official-logfire-simple-agent.avif" alt="Official Logfire trace screenshot of a PydanticAI agent run showing nested spans, latency, and token metrics" width="1600" height="944" loading="lazy" /><figcaption>FIG 04 // Official Logfire trace of a PydanticAI agent run illustrating span nesting and structured attributes — the primary workflow benefiting from the unified <code>pydantic_ai.*</code> and <code>gen_ai.tool.*</code> namespace. Source: <a href="https://pydantic.dev/docs/ai/integrations/logfire/" target="_blank" rel="noopener noreferrer">PydanticAI Logfire Integration</a>.</figcaption></figure>

<figure class="mfig"><img src="/images/pydantic-ai-v2-83/official-otel-tui.avif" alt="Official OpenTelemetry terminal UI screenshot displaying PydanticAI spans and attributes in a lightweight terminal viewer" width="1600" height="947" loading="lazy" /><figcaption>FIG 05 // Official OpenTelemetry TUI trace view demonstrating vendor-neutral span inspection outside Logfire. Source: <a href="https://github.com/pydantic/pydantic-ai" target="_blank" rel="noopener noreferrer">pydantic/pydantic-ai</a>.</figcaption></figure>

---

## 5. Capability Lifecycle, Typed State & Durable Execution

PydanticAI's **capability** model gains sharper lifecycle hooks and stronger ergonomics under durable workflow engines (Temporal, DBOS, Hatchet, Prefect, and Azure Durable Task). *Analogy:* **`CapabilityState`**, **`StatePart`**, and `on_activate`/`on_deactivate` turn state management into a toolbox check-out sheet — recording only what was borrowed, returned, or changed instead of recopying the entire inventory ledger on every turn.

- **Typed per-run state (`CapabilityState`, `#16791`):** Replaces ad-hoc state dictionaries with typed per-run containers; `ToolBudgets` and `WrapUpAtLimits` are already migrated.
- **Diffed model state (`StatePart` & `get_state()`, `#15797`):** Capabilities can expose keyed state transmitted to the model as incremental changes.
- **Append-on-change prompts (`ManagedPrompt`, `#16581`):** `ManagedPrompt.get_instructions()` now returns `InstructionPart(on_change='append') | None` instead of `str | None`.
- **Activation hooks (`#15802`, `#16593`, `#17203`):** `on_activate` and `on_deactivate` now also fire for mid-run loaded capabilities; `ctx.unload_capability()` unloads deferred capabilities mid-run; `AbstractAgent.effective_root_capability` exposes the resolved capability tree root.
- **Non-recorded settings (`resolve_model_settings`, `#17829`):** Hook for dynamic request settings that durable engines never replay into persisted state.
- **Hook ordering (`process_history`, `#16572`):** Always runs before the `before_model_request` chain.
- **Durable execution fixes (`#18067`, `#15524`, `#16826`):** `AskUser` and `HandleDeferredToolCalls` wait durably inside a **Hatchet** durable task; `CodeMode` warns when `max_duration_seconds` is ignored under a durable engine; `SubAgents` `max_calls` and `Advisor` `max_uses` are fixed under Temporal.

---

## 6. Decoupled Event Patterns in `v2.83.0` (Five Axes, Not a Global Pub/Sub Bus)

First, an honest reality check: the `v2.83.0` release notes (198 lines) do **not** introduce a global **Pub/Sub** event bus or dispatcher, and the word `decoupl*` never appears in the changelog. There is no new Kafka/Redis Streams integration or central `EventBus` class in this release.

What `v2.83.0` **actually** does is dismantle tight coupling between the **core agent execution loop** and external concerns along **five concrete axes**, tightening lifecycle boundaries on top of existing foundations (such as the `external_event_waiter()` hook from [`#17426`](https://github.com/pydantic/pydantic-ai/pull/17426) and `ctx.load_capability()` from [`#13342`](https://github.com/pydantic/pydantic-ai/pull/13342)). If tight coupling is like a chef walking out to wait by the table while writing bills by hand, these five axes hand out buzzers, timers, table badges, and standardized tickets so the kitchen never stalls.

| Decoupling Axis | Everyday Analogy | Key `v2.83.0` PRs & Concrete Mechanism |
| :--- | :--- | :--- |
| **1. Durable external-event waits** | Restaurant **buzzer / pager** (`<task run ID>:<key>`) | [`#18067`](https://github.com/pydantic/pydantic-ai/pull/18067) `HatchetExternalEventWaiter` (closes `#12975`), [`#18518`](https://github.com/pydantic/pydantic-ai/pull/18518) `ConversationRecord.branch_deferred_tool_requests`, [`#18512`](https://github.com/pydantic/pydantic-ai/pull/18512) unattended `ask_user_question` skip/timeout. |
| **2. Async/background completion & cancellation** | **Washing-machine chime** & crossing off an overdue delivery | [`#18474`](https://github.com/pydantic/pydantic-ai/pull/18474) `RunningCalls(on_complete=...)` + `on_end='detach'` + `BackgroundCallCompletion`, [`#18519`](https://github.com/pydantic/pydantic-ai/pull/18519) `InFlightRegistry.start(..., cancel_timeout=...)` & `settled` (`abandoned=True`), [`#18576`](https://github.com/pydantic/pydantic-ai/pull/18576) `RunContext.cancel()`, [`#18420`](https://github.com/pydantic/pydantic-ai/pull/18420) `next-checkpoint` steering. |
| **3. Streaming replay & thread/context isolation** | Finish cooking the pot before serving, side-window ID check & **table number tags** | [`#18550`](https://github.com/pydantic/pydantic-ai/pull/18550) stops DBOS inline `shell` polling events in `_emit_while_launching` (prevents `DBOSUnexpectedStepError`), [`#18477`](https://github.com/pydantic/pydantic-ai/pull/18477) sync guardrails incl. `StreamGuardrail` run in worker thread, [`#18137`](https://github.com/pydantic/pydantic-ai/pull/18137) per-step `wrap_run`/`before_run` context scoping (fixes `SubAgents` events crossing runs), [`#13363`](https://github.com/pydantic/pydantic-ai/pull/13363) streaming parity. |
| **4. Capability lifecycle & incremental delta events** | **Change-only sticky notes** & check-out slips | [`#15802`](https://github.com/pydantic/pydantic-ai/pull/15802) `on_activate`/`on_deactivate`, [`#16593`](https://github.com/pydantic/pydantic-ai/pull/16593) `ctx.unload_capability()` emitting 3 Delta Parts, [`#15797`](https://github.com/pydantic/pydantic-ai/pull/15797) `StatePart` + `get_state()`, [`#16581`](https://github.com/pydantic/pydantic-ai/pull/16581) `InstructionPart(on_change='append')`, [`#16572`](https://github.com/pydantic/pydantic-ai/pull/16572) `process_history` before `before_model_request`, [`#17829`](https://github.com/pydantic/pydantic-ai/pull/17829) unrecorded `resolve_model_settings`. |
| **5. UI protocol adapters & observability** | **Simultaneous interpreter** & standardized expense ticket | [`#17883`](https://github.com/pydantic/pydantic-ai/pull/17883) `ContentFilterError` mapped to `refusal`/`content-filter`, [`#18520`](https://github.com/pydantic/pydantic-ai/pull/18520) `UIAdapter.conversation_entry_id`, [`#14473`](https://github.com/pydantic/pydantic-ai/pull/14473), [`#18381`](https://github.com/pydantic/pydantic-ai/pull/18381), [`#14057`](https://github.com/pydantic/pydantic-ai/pull/14057), and [`#14249`](https://github.com/pydantic/pydantic-ai/pull/14249) / [`#18526`](https://github.com/pydantic/pydantic-ai/pull/18526)–[`#18530`](https://github.com/pydantic/pydantic-ai/pull/18530) / [`#18442`](https://github.com/pydantic/pydantic-ai/pull/18442) unified via `ctx.instrumentation` (`pydantic_ai.*` / `gen_ai.tool.*`). |

A few details worth calling out from the release PRs:

- **External waits without blocking workers ([`#18067`](https://github.com/pydantic/pydantic-ai/pull/18067)):** `HatchetExternalEventWaiter` decouples *"waiting for a human answer or external tool return"* from the running task by issuing a `<task run ID>:<key>` token (`key` is a uuid4 hex), suspending the task until the matching external event wakes it. Switching conversation branches and returning to a paused turn also restores its pending `branch_deferred_tool_requests` ([`#18518`](https://github.com/pydantic/pydantic-ai/pull/18518)).
- **Background work that never traps teardown ([`#18474`](https://github.com/pydantic/pydantic-ai/pull/18474), [`#18519`](https://github.com/pydantic/pydantic-ai/pull/18519)):** `BackgroundTools(calls=RunningCalls())` can promote an already-running foreground tool or shell call into `ctx.in_flight` without re-executing it; in detach mode (`on_end='detach'`), `RunningCalls(on_complete=...)` notifies via `BackgroundCallCompletion`. Meanwhile, `InFlightRegistry.start(..., cancel_timeout=...)` bounds how long cancellation waits before flagging `InFlightWorkSnapshot.abandoned = True` on the `settled` event.
- **Replay safety and multi-run isolation ([`#18550`](https://github.com/pydantic/pydantic-ai/pull/18550), [`#18137`](https://github.com/pydantic/pydantic-ai/pull/18137)):** When `ctx.durability.runs_function_tools_inline` is true, DBOS foreground `shell` calls no longer spawn a timing-sensitive polling side task inside `_emit_while_launching` — they emit output once after the wait completes, eliminating `DBOSUnexpectedStepError` on replay. And scoping `wrap_run`/`before_run` variables to each step fixes **`SubAgents` task events and background completion reports** leaking into the wrong run when one task drives multiple `agent.iter()` loops.
- **Append-only delta state ([`#16593`](https://github.com/pydantic/pydantic-ai/pull/16593), [`#15797`](https://github.com/pydantic/pydantic-ai/pull/15797)):** Calling `ctx.unload_capability(cap, *, reloadable=True)` leaves prior history untouched and emits three standard delta parts: `InstructionDeltaPart(content=None)`, `CapabilityLoadDeltaPart(unloaded=[id])`, and `ToolAvailabilityDeltaPart(tools_removed=[...])`.
- **Protocol-specific error translation & branch safety ([`#17883`](https://github.com/pydantic/pydantic-ai/pull/17883), [`#18520`](https://github.com/pydantic/pydantic-ai/pull/18520), [`#18442`](https://github.com/pydantic/pydantic-ai/pull/18442)):** The core run still raises `ContentFilterError`, while **ACP** translates it to `PromptResponse(stop_reason='refusal')` and **Vercel AI** emits a `finish` chunk with `finishReason='content-filter'`. Frontends can pass `UIAdapter.conversation_entry_id` to prevent a stale tab from appending a turn onto the wrong branch, and Pax managed settings move from baggage onto spans via [`#18442`](https://github.com/pydantic/pydantic-ai/pull/18442).

---

## 7. Pax Coding Agent, Permissions & Security Hardening

The built-in **Pax** coding agent and shared guardrails/permissions layers receive substantial real-world hardening. *Analogy:* putting up construction fencing and badge-access turnstiles around the work zone before letting autonomous contractors touch tools, `.env` files, or remote workspaces.

- **Model-assisted permission review (`#16458`, `#18673`):** `Permissions(review=...)` lets Pax `auto` mode consult the run's model on undecided calls, with reviewer guidance specifically flagging DNS exfiltration and infrastructure deletes.
- **Safer mutating tool defaults (`#18533`, `#18436`, `#17550`):** Tools annotated `read_only=False` (such as mutating MCP tools) now prompt in `auto` and `read-only` modes; `PermissionAction` adds `'tool'`; ask/deny rules fire on missing and non-string arguments; remembered approvals move to reserved `__pydantic_ai__` metadata stripped by `sanitize_messages`.
- **Stricter `.env` & ACP isolation (`#15542`, `#18439`):** `.env` loading is restricted to the launch folder only after folder trust (`/trust yes`). `pax acp` strips endpoint, proxy, telemetry, credential-file, and executable variables from project `.env` files.
- **Developer workflow & storage (`#18474`, `#18420`, `#18239`, `#18607`, `#18466`, `#18512`, `#17869`, `#15572`, `#18307`):** `Ctrl+B` backgrounds running tool/shell calls; `input.busy_delivery` defaults to `next-checkpoint` (steering instead of queueing); `pax sessions compact` compacts pre-v2.58 inline snapshots and deduplicates long instructions; `SqliteStepStore` stores earlier snapshots as deltas; unattended sessions can skip or time out `ask_user_question`; `!` lines run in remote agent workspaces; mid-conversation plugins load as deferred capability groups; version checks identify Pax in the `User-Agent`.
- **Guardrail threading & shared budgets (`#18477`, `#18372`, `#18482`):** Synchronous guards in `InputGuardrail`, `OutputGuardrail`, `ToolGuardrail`, and `StreamGuardrail` now execute in a worker thread. Shared `request_limit` now accounts for nested/MCP sampling requests and `InContextCompaction` record requests.

### Selected Bug Fix Highlights (from 71 Fixes)

- **Provider & Adapter fidelity:** Claude tool call ID hashing via `restricts_tool_call_id_characters` (`#17982`); `AGUIAdapter` preserves `TextPart`/`ToolCallPart` provider data such as Gemini thought signatures (`#14473`) and returns HTTP `422` instead of `500` on invalid client files (`#18381`); Bedrock Mistral non-object `toolResult` JSON wrapping (`#18579`) and `additionalModelResponseFields` (`#18604`); Moonshot Kimi K3 drops `temperature`/`top_p` (`#15942`); `gateway/doubleword` maps `thinking` to `reasoning_effort` (`#15911`); media-type detection improvements for OpenAI Responses (`#18705`) and Anthropic `ImageUrl` (`#18721`).
- **Execution & Security:** `CodeMode`/`IPythonCodeMode` end runs on `ToolBlocked` (`#18366`), wait for parallel `InputGuardrail` before eager execution (`#18368`), and report unawaited nested calls (`#18425`); `blocked_domains` matches all IP address spellings (`#18544`); `FileUrl` resets model-chosen `force_download` (`#18437`, `#18704`); file tools' `git` fallback disables repo command execution (`#18563`); `FileUnderstanding` downloads capped at 500 MiB total (`#18514`); `MCPToolset` HTTP connect errors trim URLs to origin (`#18435`).
- **Runtime & Storage:** `RunContext.cancel()` delivers at the next `await` (`#18576`); `clai` escapes markup-shaped text (`#15595`); `ConversationStore.branch` restores paused deferred tool requests (`#18518`); `WorkLog` works with `ToolOutputLimits` under `TemporalDurability` (`#18409`); `pax sessions.db` lock retries (`#18680`), keeps failed-turn messages without store (`#18540`), and halts automated turns on repeated failures (`#18549`).

---

## 8. Dependency Updates & Upgrade Guide

### Dependency Floor Bumps

| Package | New Floor | Reason / PR |
| :--- | :--- | :--- |
| **`genai-prices`** | `>=0.4.0` | Matches `gpt-5.6-sol` 2026-12-01 pricing (`#18575`) |
| **`openai`** | `>=3.70.0` | Web search `ResultText` `title` field (`#18556`) |
| **`typesafe-sdk`** (`typesafe` extra) | `>=0.7.5` | Required for image input on `TypeSafeModel` (`#18580`) |

### Install / Upgrade Commands

```bash
# Standard upgrade with uv (recommended)
uv add "pydantic-ai==2.83.0"

# Or with pip
pip install -U "pydantic-ai==2.83.0"

# Slim package with targeted extras
uv add "pydantic-ai-slim[openai,anthropic,google,mcp,temporal]==2.83.0"
uv add "pydantic-ai-slim[typesafe]==2.83.0"  # requires typesafe-sdk>=0.7.5
```

### Compatibility Notes Checklist (Key Items from 33 Notes)

1. **Drain in-flight durable workflows** before upgrading if they use lowered-authority MCP servers (`#14985`, `#16536`), deferred capabilities below `'operator'` (`#18408`), below-`'operator'` capability hooks (`#14444`), `GoogleInteractionsModel` with `gemini-4-neon`/`gemini-4-hydrogen` (`#16267`), `process_history`/`before_model_request` recorded calls (`#16572`), run-end activity scheduling (`#15802`), lowered `WrapperCapability` (`#17213`), `SubAgent.max_calls`/`Advisor.max_uses` on Azure Durable Task (`#16826`), or shared `request_limit` across nested/MCP sampling runs (`#18372`, `#18482`).
2. **Expect a one-time prompt cache miss** on existing conversations using capability data parts (`<pyai:data kind="…">`, `#14477`) or local compaction summaries (`<pyai:conversation_summary>`, `#16528`).
3. **Update OTel dashboards and alerts** from unprefixed keys (`guardrail.*`, `permissions.*`, `plan_mode.*`, `tool_budgets.*`, `wrap_up_at_limits.*`, `require_verification.*`, `prompt_injection.*`, `convert_files.*`, `memory.*`, `artifact_scan.*`) to `pydantic_ai.*` and `gen_ai.tool.name` / `gen_ai.tool.call.id`.
4. **Update unit tests calling guardrail / `Permissions` / `PlanModeGuard` hooks directly** to pass `ctx.attributed_to(capability)` instead of a hand-built `RunContext` (`#14249`, `#18527`).
5. **Audit sync guardrails (`#18477`):** they now run in worker threads, so `ContextVar` writes do not propagate back to the event loop; convert to `async def` if needed.
6. **Handle `'tool'` in exhaustive `PermissionAction` matches** (`#18533`).
7. **Re-trust Pax folders (`/trust yes`)** and move stripped editor/proxy vars out of project `.env` files into your environment or ACP server `env` (`#15542`, `#18439`).
8. **MCP spec URLs (`#18418`)** now accept only `http(s)://` URLs — file paths and commands fail to load.
9. **Upgrade `SubAgentWorker` before delegating `RemoteSubAgent` callers** (or temporarily set `task_authority='user'`, `#18507`).
10. **Check adapter error handling (`#17883`):** ACP and Vercel AI adapters now emit `stop_reason='refusal'` / `finishReason='content-filter'` on `ContentFilterError` instead of raising.
11. **Switch Harness `GitHub(url='http://...')` to `https://`** or pass a custom configured client (`#18582`).
12. **Update `ManagedPrompt.get_instructions()` callers** for the `InstructionPart | None` return type (`#16581`).
13. **Update `DurableEngineSuite` assertions** where `CALLS['Coder']` now ends with a `shell` call (`#18457`).
14. **Note reserved `__pydantic_ai__` metadata (`#17550`):** `sanitize_messages` strips remembered approvals stored under this key with a warning.

---

## 9. Glossary of Key Terms

- **Authority Isolation (`'operator'` / `'user'` / `'none'`):** A three-tier trust hierarchy separating developer-authored instructions and tools from user workspace files and untrusted external MCP servers.
- **`<pyai:data>` Framing:** Structured delimiter tags carrying an explicit no-authority note so untrusted data, skills, and summaries cannot spoof system instructions.
- **Prompt Injection:** An attack where malicious text inside a document, webpage, or tool output tricks an LLM into following unauthorized instructions.
- **MCP (Model Context Protocol):** Open protocol for connecting agents to external tools, resources, and servers.
- **Bridge / Gate Tool (`call_mcp_<hash>_tool`):** Single intermediary tool exposing a lowered-authority MCP server's tool catalog as data instead of registering native tools directly.
- **ACP (Agent Client Protocol):** Protocol allowing editors and hosts to drive coding agents such as `pax acp` over structured sessions.
- **OTel / OpenTelemetry:** Vendor-neutral observability standard for distributed traces, spans, and semantic attributes (`pydantic_ai.*`, `gen_ai.tool.*`).
- **Capability:** Composable PydanticAI extension bundling tools, instructions, hooks, permissions, or state into an agent.
- **`CapabilityState` & `StatePart`:** Typed per-run capability state container and keyed state deltas sent to the model.
- **Durable Execution:** Running agent loops inside workflow engines (Temporal, DBOS, Hatchet, Prefect, Azure Durable Task) that replay steps across crashes and long waits.
- **Hatchet:** Open-source distributed task queue and durable workflow engine supported by PydanticAI for long-running human-in-the-loop waits.
- **STT / Transcription:** Speech-to-text conversion; introduced as a batch API via `Transcriber` and `TranscriptionModel`.
- **Guardrails:** Automated input, output, tool, and stream checks that inspect or block unsafe model and tool behavior.
- **Sub-agent:** A delegated child agent (local, disk-loaded, or remote via `RemoteSubAgent`) that performs a bounded subtask.
- **`CodeMode` / `ToolBridge`:** Execution modes where a model writes Python code to invoke registered tools programmatically (now restricted to `'operator'` tools).
- **Dependency Injection:** PydanticAI's typed `RunContext[Deps]` pattern for passing clients, database pools, and auth state into tools and hooks.
- **Logfire:** Pydantic's OpenTelemetry-based observability platform for inspecting agent traces, spans, and token usage.
- **Pub/Sub (Publish–Subscribe):** Messaging pattern where publishers emit events to topics or a central bus without knowing subscribers. `v2.83.0` does **not** add a global Pub/Sub bus; it decouples via lifecycle hooks, external waiters, delta parts, and adapters.
- **DBOS:** Durable workflow engine backed by PostgreSQL that replays workflow steps on crash recovery; `v2.83.0` fixes replay determinism for streamed inline `shell` calls (`#18550`).
- **Event Loop (`asyncio`):** Python's single-threaded cooperative scheduler running async tasks; offloading sync guardrails to a worker thread (`#18477`) prevents blocking concurrent runs.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/pydantic/pydantic-ai/releases/tag/v2.83.0" target="_blank" rel="noopener noreferrer">v2.83.0 (2026-12-19)</a> · <a href="https://github.com/pydantic/pydantic-ai/compare/v2.82.0...v2.83.0" target="_blank" rel="noopener noreferrer">Compare v2.82.0...v2.83.0</a> · <a href="https://github.com/pydantic/pydantic-ai" target="_blank" rel="noopener noreferrer">pydantic/pydantic-ai</a> · <a href="https://pypi.org/project/pydantic-ai/2.83.0/" target="_blank" rel="noopener noreferrer">PyPI pydantic-ai 2.83.0</a> · <a href="https://pydantic.dev/docs/ai/" target="_blank" rel="noopener noreferrer">PydanticAI Docs</a> · <a href="https://pydantic.dev/docs/ai/install/" target="_blank" rel="noopener noreferrer">Install Guide</a> · <a href="https://pydantic.dev/docs/ai/changelog/" target="_blank" rel="noopener noreferrer">Changelog</a> · <a href="https://pydantic.dev/docs/ai/models/overview/" target="_blank" rel="noopener noreferrer">Models Overview</a> · <a href="https://pydantic.dev/docs/ai/capabilities/overview/" target="_blank" rel="noopener noreferrer">Capabilities Overview</a> · <a href="https://pydantic.dev/docs/ai/capabilities/durable_execution/overview/" target="_blank" rel="noopener noreferrer">Durable Execution</a> · <a href="https://pydantic.dev/docs/ai/pax/" target="_blank" rel="noopener noreferrer">Pax Coding Agent</a> · <a href="https://pydantic.dev/docs/ai/harness/" target="_blank" rel="noopener noreferrer">Pydantic AI Harness</a> · <a href="https://pydantic.dev/docs/ai/harness/guardrails/" target="_blank" rel="noopener noreferrer">Guardrails</a> · <a href="https://pydantic.dev/docs/ai/harness/permissions/" target="_blank" rel="noopener noreferrer">Permissions</a> · <a href="https://pydantic.dev/docs/ai/mcp/overview/" target="_blank" rel="noopener noreferrer">MCP Overview</a> · <a href="https://pydantic.dev/docs/ai/integrations/logfire/" target="_blank" rel="noopener noreferrer">Logfire Integration</a></p>
