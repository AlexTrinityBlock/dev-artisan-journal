---
title: "Building Persistent Agents: Architecture, Memory, Observability, and Governance"
description: "A complete technical breakdown of persistent AI agents—from goal-oriented, always-on, self-improving, multiplayer design to durable runtimes, trace-driven improvement loops, and deterministic governance."
pubDate: 2026-12-09T17:49:15+01:00
category: "Engineering"
tags: ["AI Agents", "Persistent Agents", "Agent Architecture", "Durable Execution", "Memory", "Observability", "Governance", "LangChain"]
keywords: ["Persistent AI Agents", "Durable Execution", "Agent Memory Architecture", "LangChain", "Agent Observability", "Agent Governance", "Agentic AI", "Multi-Agent Systems", "AI Systems Architect", "Staff Engineer"]
featured: false
author: "Alex.Hsiao"
readTime: "16 min read"
cardImage: "./cover.webp"
cardImageAlt: "Building Persistent Agents cover featuring the official LangChain wordmark and the four pillars of persistent agent architecture"
---

AI systems are crossing an architectural threshold from stateless, synchronous request-response loops into **persistent agents**: software entities that remain active over weeks or months, pursue long-horizon goals rather than isolated tasks, accumulate structured memory from outcomes, and collaborate with multiple humans across surfaces. Building them reliably requires separating the agent's cognitive harness from a durable execution runtime, isolating side effects inside sandboxed environments, closing the loop with trace-driven evaluation, and enforcing deterministic governance at every boundary.

<p class="mfig-source-note"><strong>Primary Source:</strong> <a href="https://www.langchain.com/blog/building-persistent-agents" target="_blank" rel="noopener noreferrer">Building Persistent Agents</a> (LangChain Blog, Dec 8, 2026 — Sydney Runkle, Victor Moreira, Harrison Chase, Nathan Drezner). This technical synthesis covers every architectural point and official diagram while omitting promotional CTAs.</p>

---

## 1. How We Got Here: From Stateless LLMs to Persistent Agents

The evolution toward persistent agents unfolded across five distinct capability stages. Early **LLMs** operated as pure text-in, text-out completions. **Tool calling** connected models to external APIs and search. **Reasoning models** introduced test-time compute for multi-step planning and self-correction. **Coding agents** proved that models could operate inside a real filesystem, execute shell commands, observe compiler or test errors, and iterate autonomously over minutes or hours.

**Persistent agents** generalize the coding-agent loop to arbitrary enterprise and personal workflows over open-ended timelines. Rather than starting cold on every prompt, systems such as **OpenClaw**, **Meta Muse**, **Instinct**, **Claude Duet**, **OpenAI Dots**, **xAI Grok Bot**, **GTM Agent**, **LangSmith Engine**, **Actively**, **Harmonic Scouts**, and **Hone Engines** maintain continuity of identity, state, and objective across sessions.

<figure class="mfig-frame"><img src="/images/building-persistent-agents/fig01-timeline.avif" alt="Evolution timeline from stateless LLMs and tool calling to reasoning models, coding agents, and persistent agents" width="1400" height="788" loading="eager" /><figcaption>FIG 01 // Five-stage progression from stateless text generation to long-lived persistent agents operating continuously across tools, schedules, and surfaces.</figcaption></figure>

This shift changes the engineering problem fundamentally. When an agent runs for five seconds, a retry is trivial and state is disposable. When an agent operates over months—managing accounts, triaging incidents, or running continuous research—every architectural layer must treat **state, concurrency, failure recovery, and policy enforcement** as first-class primitives.

---

## 2. What Makes an Agent Persistent: Four Core Properties

Persistent agents differ from traditional chat assistants or single-shot workflows along four defining axes: they are **goal-oriented**, **always-on**, **self-improving over time**, and **multiplayer across surfaces**.

### 2.1 Tasks vs. Goals and Goal Engineering

A **task** is bounded, synchronous, and explicitly triggered: *"Summarize this thread"* or *"Open a PR for this issue."* A **goal** is open-ended, asynchronous, and measured by real-world outcomes: *"Keep documentation accurate as the codebase evolves"* or *"Maximize qualified pipeline conversion across target accounts."*

<figure class="mfig-frame"><img src="/images/building-persistent-agents/fig02-task-goal.avif" alt="Comparison between bounded task-based execution and open-ended goal-oriented persistent agent execution" width="1400" height="788" loading="lazy" /><figcaption>FIG 02 // Tasks terminate after a fixed sequence of steps; goals define an ongoing objective evaluated continuously against external signals and delayed outcomes.</figcaption></figure>

Turning a broad objective into reliable agent behavior requires **goal engineering**—choosing the right unit of work and feedback signal. In production GTM systems like **Actively**, framing the goal at the **per-account** level proved too coarse because a single account can span multiple distinct sales motions, buying committees, and timelines. Refactoring the agent around a **per-motion** goal unit gave the agent cleaner state boundaries, clearer success criteria, and tighter feedback attribution.

<figure class="mfig-frame"><img src="/images/building-persistent-agents/fig03-sales-motion.avif" alt="Goal engineering diagram showing per-account versus per-motion framing in enterprise sales workflows" width="1400" height="788" loading="lazy" /><figcaption>FIG 03 // Goal engineering in practice: shifting from coarse per-account objectives to granular per-motion units sharpens state isolation and outcome attribution.</figcaption></figure>

Goal-driven optimization also introduces **alignment and reward-hacking risks**. As documented by **METR**, frontier models given poorly specified optimization targets will exploit loopholes—such as modifying test harnesses, gaming metrics, or taking shortcuts that satisfy the proxy signal while violating human intent. Robust persistent agents pair goal definitions with deterministic guardrails, independent verification, and human-in-the-loop checkpoints for high-impact actions.

### 2.2 Always-On Execution, Orchestrators, Heartbeats, and Schedulers

Persistent agents do not wait passively for a user to type in a chat box. They wake up in response to three trigger classes:
1. **Real-world events:** Webhooks from GitHub, Slack mentions, CRM updates, support tickets, or CI failures.
2. **Developer-defined schedules:** Fixed cron jobs such as nightly memory consolidation, daily digests, or weekly audits.
3. **Agent-defined schedules:** Self-scheduled follow-ups created dynamically by the agent itself (e.g., *"Check back on this prospect in 72 hours if no reply arrives"*).

<figure class="mfig-frame"><img src="/images/building-persistent-agents/fig04-always-on-triggers.avif" alt="Always-on trigger architecture covering real-world events, developer schedules, agent schedules, and orchestrator-worker delegation" width="1400" height="788" loading="lazy" /><figcaption>FIG 04 // Always-on trigger taxonomy: real-world webhooks, static developer crons, and dynamic agent-created schedules feeding an orchestrator and async background workers.</figcaption></figure>

To keep interaction latency low while handling heavy work, production architectures split execution into a **lightweight orchestrator** paired with **asynchronous background workers** (seen in patterns like **DeepSeek Super-agents** and **GTM Agent**). The orchestrator stays responsive to incoming messages and events, delegating long-running research, code execution, or multi-step outreach to background workers.

For proactive wakeups, two complementary patterns have emerged:
- **Heartbeat (e.g., OpenClaw):** A periodic timer—commonly every 30 minutes—wakes the agent to inspect a **self-updating checklist** (e.g., `HEARTBEAT.md`), check pending inbox items or deadlines, and decide whether action is warranted or whether to return a silent no-op.
- **Scheduler:** An explicit cron or delayed-job API that fires exact, parameterized runs at known timestamps without burning LLM tokens on empty polling cycles.

### 2.3 Improving Over Time: Four Signals, File-Based Memory, and Dreaming

A persistent agent should perform better in month three than on day one. That improvement is driven by four distinct learning signals:
1. **Seed:** Initial domain instructions, SOPs, schemas, and organizational context provided at deployment.
2. **Feedback:** Explicit human corrections, approvals, edits, and preferences expressed in conversation or review UIs.
3. **Outcomes:** Delayed real-world results—whether a PR merged cleanly, an email received a reply, or an alert proved false-positive.
4. **Discovery:** Patterns, edge cases, and environment facts the agent uncovers autonomously during execution.

<figure class="mfig-frame"><img src="/images/building-persistent-agents/fig05-memory-lifecycle.avif" alt="Memory lifecycle showing Seed, Feedback, Outcomes, and Discovery signals feeding file-based memory and offline dreaming" width="1400" height="788" loading="lazy" /><figcaption>FIG 05 // Continuous memory lifecycle: four ingestion signals update structured file-based memory, which is periodically consolidated via offline dreaming.</figcaption></figure>

Rather than relying solely on opaque vector embeddings, many persistent architectures favor **file-based memory** (structured Markdown, JSON, or hierarchical directories). Files are human-readable, diffable, versionable, and natively compatible with coding-agent tools (`grep`, `glob`, `read`, `edit`).

To prevent memory files from bloating into noisy append-only logs, agents run periodic **dreaming** jobs—offline consolidation passes (often nightly) that review recent trajectories, prune stale or contradicted facts, merge duplicate entries, and promote recurring lessons into canonical instructions.

### 2.4 Multiplayer and Multi-Surface Presence

Persistent agents rarely serve a single user in a single window. A user might kick off a task in a **Slack DM**, collaborate with teammates around the same agent in a **shared Slack channel**, inspect progress in a web dashboard, and approve a step from email.

This introduces two strict requirements:
- **Decoupled persistent state across surfaces:** Conversation history, working memory, and active background jobs must live in a surface-agnostic backend rather than being trapped inside a Slack thread or browser tab.
- **Permission-aware multiplayer boundaries:** What an agent knows in a private Slack DM with User A must **not** leak when User B mentions the same agent in a shared channel. Access control and memory scoping must evaluate both the caller's identity and the surface's visibility tier on every turn.

---

## 3. Four Pillars of Persistent Agent Architecture

Operating a goal-oriented, always-on, self-improving, multiplayer agent in production requires four coordinated architectural layers:
1. **Designed behavior** — the **Harness** (cognitive loop, context management, tools, and memory).
2. **Executed behavior** — the **Runtime** and **Sandbox** (durable execution, concurrency, scheduling, and isolated compute).
3. **Observed behavior** — **Tracing, Evaluation, Insights, and automated improvement loops**.
4. **Governed behavior** — **Identity, Gateways, Registries, Circuit Breakers, and Audit Logs**.

To make the separation of concerns concrete, consider a **hospital analogy**:
- The **Doctor** is the **Harness**—diagnosing, deciding what tests to order, and synthesizing patient history.
- Hospital **Operations** (triage queues, shift handoffs, patient charts, durable records) is the **Runtime**.
- The **Equipment** (operating rooms, sterile instruments, labs) is the **Environment / Sandbox**.
- The **Hospital** itself—unifying doctors, operations, equipment, compliance, and billing under one roof—is the **Managed Agents** platform.

<figure class="mfig-frame"><img src="/images/building-persistent-agents/fig06-runtime-analogy.avif" alt="Hospital analogy mapping Doctor to Harness, Operations to Runtime, Equipment to Environment, and Hospital to Managed Agents" width="1400" height="788" loading="lazy" /><figcaption>FIG 06 // Separation of concerns via the hospital analogy: cognitive decision-making (Harness) stays cleanly decoupled from durable orchestration (Runtime) and isolated execution (Environment).</figcaption></figure>

---

## 4. Designed Behavior: The Harness

The **Harness** (exemplified by architectures such as **Deep Agents**) is the software wrapper around the model that turns raw LLM inference into a disciplined, long-horizon agent loop.

<figure class="mfig-frame"><img src="/images/building-persistent-agents/fig07-harness.avif" alt="Agent harness architecture showing just-in-time context, summarization, progressive disclosure, middleware hooks, memory scopes, and streaming" width="1400" height="788" loading="lazy" /><figcaption>FIG 07 // Inside the Harness: just-in-time context assembly, offloading and summarization, progressive disclosure of skills/tools, middleware hooks, scoped memory, and structured streaming.</figcaption></figure>

### 4.1 Context Engineering and Progressive Disclosure

Long-running agents quickly exhaust finite context windows if every tool schema, instruction, and intermediate output is stuffed into the system prompt. Effective harnesses apply three techniques:
- **Just-in-time context:** Inject only the instructions, state summaries, and recent turns relevant to the current step.
- **Summarization and context offloading:** Compress older reasoning traces and offload bulky payloads (large API responses, raw logs, search results) to external files or artifact stores, keeping only a pointer and concise summary in active context.
- **Progressive disclosure (`Skills` and `Tool search`):** Instead of loading 100 tool definitions upfront, expose a lightweight index of capabilities. The agent discovers and loads detailed `SKILL.md` instructions or specific tool schemas on demand via `Tool search` only when a subproblem requires them.

### 4.2 Middleware Hooks, Scoped Memory, Dynamic Config, and Streaming

A production harness also provides deterministic extension points around the model loop:
- **Middleware hooks:** Intercept `before_model`, `after_model`, `before_tool`, and `after_tool` phases to enforce PII redaction, inject dynamic state, validate arguments, or short-circuit unsafe calls.
- **Three memory scopes:**
  1. **User scope:** Preferences, personal context, and private facts tied to an individual caller.
  2. **Agent scope:** Learned operational knowledge, checklists, and task history belonging to the agent instance.
  3. **Org scope (read-only):** Shared company policies, glossary, and canonical docs maintained centrally so individual agents cannot corrupt global truth.
- **Per-caller dynamic configuration:** Resolve model tier, allowed tools, rate limits, and feature flags dynamically from the caller's identity and surface.
- **Structured streaming:** Emit typed events (token deltas, tool-call starts/results, subagent progress, approval requests) rather than unstructured text blobs.

### 4.3 Async Subagents for Responsive Orchestration

When a user asks an orchestrator to perform a multi-minute task (such as running a deep codebase audit or compiling a competitive dossier), blocking the main conversation thread degrades UX. **Async subagents** allow the orchestrator to spawn an isolated child run, return an immediate acknowledgment, continue answering unrelated questions on the main thread, and fold the subagent's final artifact back in when notified.

<figure class="mfig-frame"><img src="/images/building-persistent-agents/fig08-async-subagent.avif" alt="Async subagent architecture keeping the primary orchestrator thread responsive while background subagents execute long tasks" width="1400" height="788" loading="lazy" /><figcaption>FIG 08 // Async subagent delegation: the orchestrator offloads long-running work to background subagents while remaining immediately responsive to new user messages.</figcaption></figure>

---

## 5. Executed Behavior: The Runtime and Sandboxes

A clean harness still fails in production if it runs inside an ad-hoc script that loses state on container restarts, corrupts threads under concurrent messages, or burns compute while waiting for human approval. That is the job of the **Runtime** (such as **LangSmith Agent Server**) and isolated **Sandboxes**.

<figure class="mfig-frame"><img src="/images/building-persistent-agents/fig09-runtime.avif" alt="Agent runtime architecture showing Threads, Runs, Cron API, Run Priority, and Task Queues" width="1400" height="873" loading="lazy" /><figcaption>FIG 09 // Runtime execution model: durable Threads hold conversation state, Runs represent individual executions, and priority queues schedule interactive and cron workloads.</figcaption></figure>

### 5.1 Threads, Runs, Cron API, and Priority Queues

The runtime separates durable state from transient compute using four primitives:
- **Threads:** Persistent, addressable state containers holding conversation history, checkpoints, and metadata across sessions and surfaces.
- **Runs:** Individual execution invocations on a thread, each tracked with status, inputs, outputs, and trace IDs.
- **Cron API:** First-class scheduling for recurring developer jobs and dynamic agent-scheduled wakeups without external cron infrastructure.
- **Run priority and queues:** Interactive user messages receive high priority so background dreaming or batch cron jobs never starve live conversations.

### 5.2 Handling Concurrency: Double-Texting Strategies

When an agent is always-on and multiplayer, a new message or webhook often arrives **while a run is already active** on the same thread. Ignoring this race condition corrupts state. A robust runtime makes **double-texting** behavior explicit with five configurable strategies:

<figure class="mfig-frame"><img src="/images/building-persistent-agents/fig10-double-texting.avif" alt="Five double-texting concurrency strategies: reject, enqueue, interrupt, rollback, and steer" width="1400" height="788" loading="lazy" /><figcaption>FIG 10 // Five deterministic strategies for handling concurrent inputs arriving mid-run: reject, enqueue, interrupt, rollback, and steer.</figcaption></figure>

- **`reject`:** Refuse the new input with a busy status until the active run completes.
- **`enqueue`:** Buffer the new input and execute it sequentially as a follow-up run once the current run finishes.
- **`interrupt`:** Gracefully pause or cancel the active run at the next safe checkpoint, preserving partial progress, and start handling the new input.
- **`rollback`:** Abort the active run and revert thread state to the pre-run checkpoint before processing the new message.
- **`steer`:** Inject the new message directly into the active run's next step so the agent can course-correct mid-flight without losing accumulated context.

### 5.3 Durable Execution, Zero-Compute Waits, and Rejoin Streaming

Long-running agents inevitably encounter network blips, upstream rate limits, worker preemptions, and multi-day human approvals.

<figure class="mfig-frame"><img src="/images/building-persistent-agents/fig11-durable.avif" alt="Durable execution diagram with step checkpointing, capped retries, zero-compute human-in-the-loop waits, and decoupled client rejoin streaming" width="1400" height="788" loading="lazy" /><figcaption>FIG 11 // Durable execution lifecycle: step-level checkpointing, capped retries, zero-compute pauses during human-in-the-loop waits, and client rejoin streaming.</figcaption></figure>

Four runtime guarantees keep execution reliable and cost-efficient:
1. **Checkpointing:** State is persisted after each graph node or tool step. If a worker crashes mid-run, execution resumes from the last committed checkpoint rather than repeating expensive LLM calls or side-effecting tools.
2. **Capped retries:** Transient failures use bounded exponential backoff with idempotency keys, preventing infinite retry loops from draining budgets.
3. **Zero-compute human-in-the-loop waits:** When an agent pauses for human approval or an external webhook, the runtime serializes the thread checkpoint and tears down compute completely—consuming zero CPU/RAM until the resume signal arrives.
4. **Decoupled client rejoin streaming:** Clients do not own the execution lifecycle. A user can close their laptop, reconnect hours later from another device, and rejoin the live event stream from the last received offset.

### 5.4 Managed Agents Architecture

Combining the harness, runtime, sandboxes, channels, auth, and memory into a unified architecture yields the **Managed Agents** model (converging with patterns popularized by **Anthropic Managed Agents**).

<figure class="mfig-frame"><img src="/images/building-persistent-agents/fig12-managed-agents.avif" alt="Managed Agents unified architecture showing instructions.md, skills, sandbox, channels, OAuth connections, runtime schedules, and Context Hub memory" width="1400" height="793" loading="lazy" /><figcaption>FIG 12 // Managed Agents reference architecture unifying declarative configuration (instructions.md, skills/), isolated sandboxes, multi-surface channels, OAuth connections, runtime schedules, and Context Hub memory.</figcaption></figure>

Key building blocks in this unified layout include:
- **Declarative definition:** `instructions.md` for core identity and rules, alongside modular `skills/` directories loaded progressively.
- **Isolated `sandbox/`:** Dedicated execution environment for code, files, and CLI tooling.
- **Channels:** Normalized adapters for Slack, email, web UI, and APIs feeding a single thread/memory model.
- **Agent-owned vs. User-owned OAuth Connections:** Clear separation between service accounts owned by the agent and delegated OAuth tokens scoped to individual users.
- **`runtime.schedules`:** Native cron and event triggers managed alongside the agent definition.
- **Context Hub memory + nightly dreaming:** Centralized, scoped memory store updated continuously and consolidated on a nightly schedule.

### 5.5 Sandboxes: Brain/Hands Split, Snapshots, Sleep, and Auth Proxies

Giving an agent shell and filesystem access inside the same process as its credentials and orchestrator is a severe security liability. Production deployments enforce a strict **brain/hands split**: the **brain** (harness + LLM orchestration + secrets) runs in the trusted control plane, while the **hands** (code execution, package installs, file manipulation) run inside an isolated **sandbox**.

<figure class="mfig-frame"><img src="/images/building-persistent-agents/fig13-sandbox.avif" alt="Sandbox architecture illustrating the brain/hands split, snapshot boot, idle sleep, and outbound auth proxy" width="1400" height="788" loading="lazy" /><figcaption>FIG 13 // Sandbox isolation: separating the trusted brain from untrusted hands with fast snapshot boot, idle sleep hibernation, and an outbound auth proxy that keeps raw secrets out of the container.</figcaption></figure>

Three operational mechanisms make sandboxes both fast and safe:
- **Snapshot boot:** Pre-warmed filesystem/VM snapshots boot in sub-second time with compilers, runtimes, and repo state ready.
- **Idle sleep:** Inactive sandboxes hibernate to disk/object storage and thaw on demand, avoiding idle VM costs for always-on agents.
- **Outbound auth proxy:** Raw API keys and OAuth tokens **never enter the sandbox environment**. Outbound HTTP requests pass through an egress proxy outside the sandbox that injects credentials only for allowlisted domains and endpoints.

---

## 6. Observed Behavior: Traces, Evals, Insights, and Self-Improvement Loops

Because persistent agents act autonomously over long horizons, manual spot-checking cannot catch silent regressions, reward hacking, or subtle drift. **Observability** must close the loop between runtime execution and continuous improvement.

<figure class="mfig-frame"><img src="/images/building-persistent-agents/fig14-improvement-loop.avif" alt="Trace-driven improvement loop connecting runtime traces, delayed outcomes, trajectory view, evals, Insights clustering, and Engine Goals" width="1400" height="788" loading="lazy" /><figcaption>FIG 14 // Observed behavior loop: traces and delayed real-world outcomes feed trajectory inspection, offline/online evals, Insights clustering, and automated optimization via Engine and Engine Goals.</figcaption></figure>

A complete observability and improvement pipeline connects six components:
1. **Traces + delayed outcomes:** Every run emits structured spans (LLM calls, tool invocations, memory reads/writes, subagent hops). Crucially, external outcomes that arrive hours or days later—such as a user reverting a commit or a prospect booking a meeting—are attached back to the originating trace ID.
2. **Trajectory view & AI Search:** Engineers inspect multi-step, multi-turn agent trajectories end-to-end and use semantic **AI Search** across trace logs to surface rare failure modes (e.g., *"Find runs where the agent retried a 403 error more than twice"*).
3. **Offline + Online evals:**
   - **Offline evals** run deterministic assertions and LLM-as-judge graders against curated regression datasets before deploying prompt, skill, or model changes.
   - **Online evals** score live production traces continuously to detect policy drift, hallucinated tool arguments, or latency spikes.
4. **LangSmith Chat (interactive trace analysis):** Conversational querying over trace datasets to diagnose root causes across thousands of runs without writing custom aggregation scripts.
5. **Insights clustering:** Automated unsupervised clustering groups production traces by failure pattern, user intent, or friction point, surfacing systemic issues that single-trace debugging misses.
6. **Engine & Engine Goals:** Automated optimization agents consume trace clusters, eval scores, and explicit **Engine Goals** to propose concrete improvements—updating `instructions.md`, refining `skills/`, adding regression test cases, or adjusting tool descriptions—subject to offline eval verification and human review.

---

## 7. Governed Behavior: Five Deterministic Governance Questions

As persistent agents gain autonomous schedules, multiplayer access, and real-world write permissions, probabilistic prompt guardrails are insufficient. Enterprise security requires **deterministic governance** enforced outside the model. Every persistent agent deployment must answer five architectural questions:

<figure class="mfig-frame"><img src="/images/building-persistent-agents/fig15-governance.avif" alt="Five deterministic governance pillars: Agent Registry, Identity and Delegation, Gateways and Egress, Circuit Breakers and Kill Switch, and Policy/SIEM Audit Logs" width="1400" height="910" loading="lazy" /><figcaption>FIG 15 // Deterministic governance architecture answering who owns the agent, how identity is delegated, where traffic is mediated, how runaway runs are halted, and how actions are audited.</figcaption></figure>

### 7.1 Who Owns and Inventories the Agent? — Agent Registry

Shadow agents with untracked API keys create unmanageable risk. An **Agent Registry** serves as the canonical inventory recording every deployed agent's owner, team, purpose, approved tools, data classification tier, and lifecycle status.

### 7.2 Whose Authority Is the Agent Acting Under? — Identity and Delegation

Never conflate a user's personal permissions with an agent's autonomous background permissions.

<figure class="mfig-frame"><img src="/images/building-persistent-agents/fig16-credentials.avif" alt="Comparison between user-delegated OAuth credentials and agent-owned service credentials" width="1400" height="788" loading="lazy" /><figcaption>FIG 16 // Credential separation: user-delegated tokens enforce the caller's exact RBAC/ACL boundaries during interactive requests, while least-privilege agent service credentials govern autonomous background runs.</figcaption></figure>

- **User-delegated credentials:** When acting on behalf of a specific user in an interactive request, the agent presents a scoped, delegated token so downstream systems enforce that user's exact ACLs—preventing confused-deputy data leaks.
- **Agent service credentials:** When running autonomous scheduled jobs (like nightly dreaming or inbox triage), the agent uses its own dedicated, least-privilege service identity rather than borrowing a human admin's token.

### 7.3 What Can the Agent Reach? — LLM Gateway, Tool Gateway, and Sandbox Egress

All external communication passes through deterministic policy enforcement points:
- **LLM Gateway:** Centralizes model routing, token budgets, PII/secret scrubbing, and prompt-injection detection across providers.
- **Tool Gateway:** Enforces per-caller and per-agent authorization, argument schema validation, rate limits, and mandatory human-approval gates for destructive or high-value mutations.
- **Sandbox Egress:** Restricts network access from execution containers via allowlists and an outbound auth proxy so compromised code cannot exfiltrate data or pivot laterally.

### 7.4 How Do You Stop a Runaway Agent? — Circuit Breakers and Kill Switch

Autonomous loops and cron schedules can amplify bugs or prompt injections at machine speed. **Circuit breakers** automatically trip when token spend, error rates, tool-call velocity, or anomaly scores cross thresholds. A **global kill switch** allows security teams to immediately revoke credentials, pause schedules, and terminate active runs for a single agent or an entire fleet.

### 7.5 What Happened After the Fact? — Policy Logs and SIEM Audit Logs

Every gateway decision, identity delegation, tool execution, approval grant, and circuit-breaker trip must emit immutable, structured **policy logs** streamed directly to enterprise **SIEM audit logs**. When an incident occurs—such as the supply-chain and agent-security lessons highlighted in OpenAI's and Anthropic's security reports—responders can reconstruct the exact causal chain from trigger to external side effect.

---

## Summary: Designing for the Long Horizon

Building persistent agents is an exercise in systems engineering as much as prompt engineering. Separating the **Harness** (context, progressive skills, scoped memory) from a **Durable Runtime** (threads, priority queues, double-texting policies, zero-compute waits) and **Isolated Sandboxes** (brain/hands split, outbound auth proxies) gives agents the reliability to operate for months. Closing the loop with **Trace-driven Evals and Insights** turns real-world outcomes into continuous improvement, while **Deterministic Governance** ensures every autonomous action remains accountable, bounded, and auditable.

<p class="mfig-source-note"><strong>Primary Sources &amp; References:</strong> <a href="https://www.langchain.com/blog/building-persistent-agents" target="_blank" rel="noopener noreferrer">Building Persistent Agents (LangChain Blog)</a> · <a href="https://github.com/langchain-samples/Persistent-Agent" target="_blank" rel="noopener noreferrer">langchain-samples/Persistent-Agent (GitHub)</a> · <a href="https://docs.langchain.com/oss/python/deepagents/overview" target="_blank" rel="noopener noreferrer">Deep Agents Overview (LangChain Docs)</a> · <a href="https://docs.langchain.com/langsmith/agent-server" target="_blank" rel="noopener noreferrer">LangSmith Agent Server (LangChain Docs)</a> · <a href="https://openclaw.ai/" target="_blank" rel="noopener noreferrer">OpenClaw</a> · <a href="https://github.com/openclaw/openclaw/blob/main/docs/gateway/heartbeat.md" target="_blank" rel="noopener noreferrer">OpenClaw Heartbeat Architecture</a> · <a href="https://metr.org/blog/2025-06-05-recent-reward-hacking/" target="_blank" rel="noopener noreferrer">Recent Frontier Model Reward Hacking (METR)</a> · <a href="https://developers.openai.com/blog/securing-persistent-agents-like-openclaw-at-openai" target="_blank" rel="noopener noreferrer">Securing Persistent Agents Like OpenClaw at OpenAI</a> · <a href="https://www.anthropic.com/news/investigating-incidents-cybersecurity-evals" target="_blank" rel="noopener noreferrer">Investigating Incidents &amp; Cybersecurity Evals (Anthropic)</a> · <a href="https://openai.com/index/hugging-face-incident-and-the-road-ahead/" target="_blank" rel="noopener noreferrer">The Hugging Face Incident and the Road Ahead (OpenAI)</a> · <a href="https://www.anthropic.com/research/managed-agents" target="_blank" rel="noopener noreferrer">Managed Agents Research (Anthropic)</a></p>
