---
title: "\"What Tools Do I Have?\" — Why AI Agent Tool Manifests and Runtime Environment Awareness Matter"
description: "Even after disabling internet access, an AI Agent often keeps assuming it can browse the web. Here is how injecting explicit enabled/disabled tool states at session start and on tool changes—alongside remaining context budget—gives Agents true runtime environment awareness."
pubDate: 2026-12-02T06:19:20+01:00
category: "AI"
tags: ["AI Agents", "Tool Use", "Context Engineering", "Prompt Design", "Architecture"]
keywords: ["AI Agents", "Tool Manifest", "Runtime Environment Awareness", "Context Engineering", "Prompt Engineering", "Context Budget", "Agentic AI", "LLMOps", "AI Engineer", "System Design"]
featured: false
author: "Alex.Hsiao"
readTime: "8 min read"
cardImage: "./cover.webp"
cardImageAlt: "AI Agent runtime tool capability manifest (web_search OFF, fs_read and bash_exec ON) and remaining context budget telemetry cover"
---
<svg class="ata-sprite" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <symbol id="ata-i-wrench" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></symbol>
    <symbol id="ata-i-wifi-off" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h.01"/><path d="M8.5 16.429a5 5 0 0 1 7 0"/><path d="M5 12.859a10 10 0 0 1 5.17-2.69"/><path d="M19 12.859a10 10 0 0 0-2.007-1.523"/><path d="M2 8.82a15 15 0 0 1 4.177-2.643"/><path d="M22 8.82a15 15 0 0 0-11.288-3.764"/><path d="m2 2 20 20"/></symbol>
    <symbol id="ata-i-sliders" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" x2="4" y1="21" y2="14"/><line x1="4" x2="4" y1="10" y2="3"/><line x1="12" x2="12" y1="21" y2="12"/><line x1="12" x2="12" y1="8" y2="3"/><line x1="20" x2="20" y1="21" y2="16"/><line x1="20" x2="20" y1="12" y2="3"/><line x1="2" x2="6" y1="14" y2="14"/><line x1="10" x2="14" y1="8" y2="8"/><line x1="18" x2="22" y1="16" y2="16"/></symbol>
    <symbol id="ata-i-cpu" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="16" height="16" x="4" y="4" rx="2"/><rect width="6" height="6" x="9" y="9" rx="1"/><path d="M15 2v2"/><path d="M15 20v2"/><path d="M2 15h2"/><path d="M2 9h2"/><path d="M20 15h2"/><path d="M20 9h2"/><path d="M9 2v2"/><path d="M9 20v2"/></symbol>
    <symbol id="ata-i-layers" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/></symbol>
    <symbol id="ata-i-check-circle-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></symbol>
  </defs>
</svg>

# "What Tools Do I Have?" — Why AI Agent Tool Manifests and Runtime Environment Awareness Matter

I recently ran into a deceptively simple bug while testing an AI Agent in an air-gapped configuration: **after I explicitly disabled internet access, the Agent kept acting as if it could still browse the web.**

It didn't fail quietly once and move on. Turn after turn, it drafted multi-step research plans around live documentation lookups, attempted phantom `web_search` or `curl` calls against unreachable endpoints, or confidently told the user *"Let me check the latest release notes online"* before hitting a wall.

The backend permission check worked—no packets left the sandbox. The failure was **Capability Desync**: the model's internal belief about what it could do had drifted out of sync with the runtime environment it was actually executing in. Static instructions in the System Prompt, stale examples in the conversation history, and strong pretraining priors all conspired to convince the Agent it still had internet access.

<section class="mfig-lead">
  <div class="mfig-lead-head">
    <span class="card-tag">RUNTIME AWARENESS // 00</span>
    <p class="mfig-lead-kicker">An Agent cannot reason reliably about constraints it cannot see.</p>
    <h3 class="mfig-lead-title">Three layers turn blind tool guessing into grounded execution.</h3>
    <p class="mfig-lead-sub">Separating static identity from dynamic tool state and context budget keeps the Agent accurate without breaking prompt prefix caching.</p>
  </div>
  <div class="mfig-lead-grid">
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24"><use href="#ata-i-wrench"></use></svg></div>
      <div class="mfig-tag">01 / SYSTEM PROMPT &amp; TOOLS</div>
      <h4>Decouple identity from permissions</h4>
      <p>Keep the System Prompt focused on role, principles, and tool usage rules—never hardcode ephemeral online/offline assumptions.</p>
      <div class="mfig-meta">STATIC PREFIX · SCHEMA</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24"><use href="#ata-i-wifi-off"></use></svg></div>
      <div class="mfig-tag">02 / ENABLED &amp; DISABLED STATE</div>
      <h4>Declare both ON and OFF explicitly</h4>
      <p>Inject a tool manifest at session start and emit a dialogue delta notice whenever a tool toggles mid-session.</p>
      <div class="mfig-meta">SESSION INIT · TOOL DELTA</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24"><use href="#ata-i-sliders"></use></svg></div>
      <div class="mfig-tag">03 / DIALOGUE &amp; CONTEXT AWARENESS</div>
      <h4>Surface live context budget</h4>
      <p>Report remaining context window alongside active tools so the Agent converges early instead of hitting sudden compaction.</p>
      <div class="mfig-meta">CONTEXT % · PREFIX CACHE</div>
    </div>
  </div>
</section>

## 1. System Prompts and Tool Definitions Are Not Enough

Most Agent harnesses start with a reasonable assumption: *"The model sees the `tools` JSON schema array in the API request, so if I remove `web_search` from `tools`, the model will know it doesn't have internet access."*

In practice, that assumption breaks in two ways:

1. **Hardcoded capabilities in the System Prompt:** Engineers often write broad capability statements in the System Prompt—*"You are a research assistant with access to local files, shell execution, and web search."* When a deployment flips to offline mode or a read-only sandbox, the static System Prompt still tells the model it can browse. The model treats the System Prompt as authoritative truth and assumes the missing tool is either an oversight or reachable via `bash_exec` (`curl`, `wget`, Python `urllib`).
2. **Behavioral inertia from conversation history and priors:** Even if the System Prompt is clean, removing a tool from the `tools` array only tells the model what *is* in the schema—not *why* a capability is absent or whether it was intentionally revoked. If earlier turns in the conversation included web searches, or if the task strongly resembles an online lookup, **silence looks ambiguous**. The model falls back on pretraining priors: it hallucinates a tool call, tries to shell out to the network, or promises the user an online check it cannot perform.

<figure class="ata-fig">
<img src="/images/agent-tool-awareness/fig01-desync-vs-manifest.svg" alt="Comparison between static prompt capability desync and dynamic session-start plus delta tool state injection" loading="lazy" />
<figcaption>FIG 01 // Static prompt assumptions cause capability desync when permissions change; pairing a session-start manifest with explicit mid-session tool deltas keeps the model grounded.</figcaption>
</figure>

Removing a capability silently forces the model to infer constraints by omission. Explicit runtime state eliminates that guesswork.

## 2. Explicit Enabled and Disabled Tool State Notifications

The fix that eliminated phantom web calls in our harness was straightforward: **never rely on omission to communicate a disabled capability.** Instead, treat tool availability as explicit runtime state delivered in two places:

- **At conversation start (`<environment_state>`):** Inject a structured capability manifest listing *every* known tool category, explicitly partitioned into `[ENABLED]` and `[DISABLED]` with concise reason codes (for example, `offline mode`, `read-only sandbox`, or `policy: requires approval`).
- **On mid-session capability changes (`<tool_delta>`):** Whenever a user toggles network access, switches from plan mode to write mode, or grants a temporary permission mid-conversation, inject a lightweight delta notice directly into the dialogue stream before the next model turn.

Why list `[DISABLED]` tools explicitly instead of only listing `[ENABLED]` ones? Because **knowing what you cannot use is just as actionable as knowing what you can use.** When the model reads `web_search: OFF (offline mode)` and `web_fetch: OFF (offline mode)`, it immediately pivots to local alternatives (`fs_read`, `grep_search`, local docs) or informs the user up front that live verification is unavailable—without wasting a turn attempting `curl` in `bash_exec`.

Try toggling tools, switching between **Silent Removal** and **Explicit Manifest + Delta**, and adjusting the context budget in the interactive simulator below:

<div class="ata-demo" data-ata-demo data-lang="en"></div>
<script src="/js/agent-tool-awareness-demo.js" defer></script>

## 3. Dialogue Inertia and Context Budget: Two Sides of Environment Awareness

Once you implement explicit tool state notifications, an interesting architectural pattern jumps out: **telling an Agent which tools are currently enabled or disabled and telling an Agent how much context window remains are the exact same design principle.**

Both belong to **Runtime Environment Awareness**—giving the model live, structured telemetry about the boundaries of the execution environment it is operating inside right now.

Consider what happens when an Agent is blind to its remaining context window:

- It keeps launching broad, exploratory tool calls (`find`, `list_dir`, full-file reads) at 85% context utilization, unaware that the next verbose `stdout` dump will force an emergency compaction.
- When compaction hits unexpectedly, [lossy prose summaries erase exact progress cursors and trap the agent in a token-burning death spiral](/blog/2026/12-dense-agent-compaction/).

Now contrast that with surfacing live context telemetry right alongside tool state—for example, `context_remaining: 64%` during normal work, escalating to `context_remaining: 18% (compact_threshold: <20%)` as the window fills. Just as `web_search: OFF (offline mode)` stops the Agent from planning impossible online lookups, `context_remaining: 18%` signals the Agent to stop broad exploration, synthesize its findings, and hand off a dense, structured state ledger before compaction triggers.

## 4. Prefix-Cache-Friendly Runtime Architecture

There is one critical implementation constraint when injecting dynamic runtime state: **do not mutate the System Prompt on every turn.**

Modern LLM APIs rely heavily on **KV / Prefix Caching** to keep latency and token costs low across multi-turn agent loops. If you interpolate `context_remaining: 64%` or a toggled tool list into the top of the System Prompt, you invalidate the entire prefix cache on every turn—re-computing thousands of system and tool-definition tokens from scratch.

The clean solution is to keep the System Prompt and `tools` schema prefix **byte-identical** for the lifetime of the session, and append dynamic runtime telemetry at **turn boundaries** inside the trailing user/developer message stream:

<figure class="ata-fig">
<img src="/images/agent-tool-awareness/fig02-runtime-awareness-architecture.svg" alt="Unified runtime environment awareness architecture preserving immutable system prompt prefix cache" loading="lazy" />
<figcaption>FIG 02 // Keep the static System Prompt and tool schemas immutable for KV/Prefix Cache hits, and inject session-start manifests, tool deltas, and context budget at turn boundaries.</figcaption>
</figure>

Here is a minimal TypeScript pattern for building the `<environment_state>` and `<tool_delta>` blocks without disturbing the cached prefix:

```typescript
interface ToolStatus {
  name: string;
  enabled: boolean;
  reason?: string; // e.g., "offline mode" | "read-only sandbox"
}

interface RuntimeTelemetry {
  tools: ToolStatus[];
  contextUsedTokens: number;
  contextMaxTokens: number;
  compactThresholdPct: number;
}

function formatEnvironmentState(t: RuntimeTelemetry): string {
  const remainingPct = Math.max(
    0,
    Math.round(((t.contextMaxTokens - t.contextUsedTokens) / t.contextMaxTokens) * 100)
  );
  const enabled = t.tools
    .filter((x) => x.enabled)
    .map((x) => `  - [ENABLED]  ${x.name}`);
  const disabled = t.tools
    .filter((x) => !x.enabled)
    .map((x) => `  - [DISABLED] ${x.name}${x.reason ? ` (${x.reason})` : ""}`);

  const budgetNote =
    remainingPct <= t.compactThresholdPct
      ? `WARNING: below ${t.compactThresholdPct}% compact trigger — converge output & preserve state`
      : "healthy — normal tool execution allowed";

  return [
    "<environment_state>",
    `context_remaining: ${remainingPct}% (${t.contextUsedTokens}/${t.contextMaxTokens} tokens) — ${budgetNote}`,
    "tools:",
    ...enabled,
    ...disabled,
    "</environment_state>",
  ].join("\n");
}

function formatToolDelta(changed: Array<ToolStatus & { prev: boolean }>): string {
  const lines = changed.map(
    (c) =>
      `  - ${c.name}: ${c.prev ? "ENABLED" : "DISABLED"} -> ${c.enabled ? "ENABLED" : "DISABLED"}${
        c.reason ? ` (${c.reason})` : ""
      }`
  );
  return ["<tool_delta>", ...lines, "</tool_delta>"].join("\n");
}
```

At session initialization, append `formatEnvironmentState(telemetry)` to the initial turn context. On subsequent turns, only emit `formatToolDelta(changed)` when a tool's availability actually flips, and update the lightweight `context_remaining` line at the tail of the message list so everything above the current turn stays 100% cacheable.

## Four Rules for Grounded, Environment-Aware Agents

1. **Never hardcode ephemeral permissions in the System Prompt.** Keep the System Prompt about identity, reasoning standards, and how to use tools *when available*—not which network or filesystem flags happen to be on today.
2. **Declare disabled tools explicitly with reason codes.** Omission breeds hallucinated tool calls and `curl` workarounds; `[DISABLED] web_search (offline mode)` stops phantom planning immediately.
3. **Emit `<tool_delta>` notices on mid-session state changes.** Conversation history creates strong behavioral inertia; an explicit delta overrides stale examples from earlier turns.
4. **Treat tool availability and context budget as one unified telemetry layer.** Append both at turn boundaries so your Agent stays grounded in reality while your KV/Prefix Cache stays intact.
