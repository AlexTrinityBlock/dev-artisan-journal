---
title: "MCP 2026-07-28 Specification Explained Simply: Stateless Core, MRTR, Header Routing & Complete Changelog"
description: "A plain-English, technically complete guide to the landmark MCP 2026-07-28 specification release — covering the stateless core (SEP-2567/2575), Multi Round-Trip Requests (SEP-2322), header-based routing (SEP-2243), cacheable list results (SEP-2549), Tasks extension (SEP-2663), OAuth hardening, deprecations, and interactive wire-diff labs."
pubDate: 2026-11-30T04:07:09+01:00
category: "AI"
tags: ["MCP", "Model Context Protocol", "AI Agents", "JSON-RPC", "HTTP", "OAuth", "Protocol Design"]
keywords: ["MCP 2026-07-28", "Model Context Protocol (MCP)", "Stateless MCP", "MRTR", "SEP-2567", "SEP-2322", "JSON-RPC", "OAuth 2.1", "Agentic AI", "AI Engineer"]
featured: false
author: "Alex.Hsiao"
readTime: "14 min read"
cardImage: "./cover.webp"
cardImageAlt: "Official Model Context Protocol Blog launch graphic for The 2026-07-28 Specification release published July 28, 2026"
---

# MCP 2026-07-28 Specification Explained Simply: Stateless Core, MRTR, Header Routing & Complete Changelog

On July 28, 2026, the Model Context Protocol (MCP) maintainers shipped the **`2026-07-28` specification** — the single biggest architectural evolution of MCP since its debut. With Tier 1 SDK downloads approaching half a billion per month (and both TypeScript and Python SDKs crossing 1 billion cumulative downloads), production teams running remote MCP servers kept hitting the exact same wall: **stateful sessions and open bidirectional streams do not scale cleanly behind ordinary cloud load balancers.**

The `2026-07-28` release solves that problem from the ground up. It transforms MCP from a **stateful, handshake-bound bidirectional pipe** into a **stateless, cloud-native request/response protocol** — while adding header-based gateway routing, first-class caching hints, Multi Round-Trip Requests (MRTR), a formal extensions framework, OAuth 2.1 security hardening, and a predictable 12-month deprecation policy.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://modelcontextprotocol.io/specification/2026-07-28/changelog">MCP 2026-07-28 Official Changelog</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28">MCP 2026-07-28 Specification</a> · <a href="https://blog.modelcontextprotocol.io/posts/2026-07-28/">Official Release Announcement (MCP Blog)</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/deprecated">Deprecated Features Registry</a> · <a href="https://github.com/modelcontextprotocol/specification/compare/2025-11-25...2026-07-28">GitHub Full Diff (2025-11-25 → 2026-07-28)</a></p>

## The 30-Second TL;DR: From Private Phone Call to Self-Addressed Postcard

If you have ever wondered *why* `2026-07-28` changes so many things at once, keep one everyday analogy in mind:

- **Old MCP (`2025-11-25` and earlier) worked like a private phone call.** Before asking a single question, client and server had to shake hands (`initialize` + `notifications/initialized`), agree on a call badge (`Mcp-Session-Id`), keep a line pinned to one server instance (sticky sessions or Redis), and let the server interrupt mid-call over an open SSE pipe whenever it wanted user input.
- **New MCP (`2026-07-28`) works like a self-addressed postcard.** There is **no opening handshake** and **no session header**. Every JSON-RPC POST carries its own protocol version, client capabilities, and identity inside `_meta`, mirrors routing metadata into HTTP headers (`Mcp-Method`, `Mcp-Name`, `Mcp-Param-*`), and can land on **any stateless replica behind a plain round-robin load balancer**. If a tool needs extra user input, the server replies with `resultType: "input_required"` plus a signed opaque `requestState` token, and the client simply sends a fresh follow-up postcard with the answers!

Before diving into each architectural pillar, explore **every single verified change** from `2025-11-25` to `2026-07-28` in the interactive wire-diff explorer below — filter by category and click any row to compare legacy vs. modern HTTP/JSON-RPC payloads side by side.

<section class="m728-lab" data-m728-changelog data-lang="en" aria-labelledby="m728-lab1-title">
  <div class="m728-lab-head">
    <div>
      <span class="m728-lab-kicker">LIVE INTERACTIVE LAB // 01 · COMPLETE CHANGELOG &amp; WIRE-DIFF EXPLORER</span>
      <h3 class="m728-lab-title" id="m728-lab1-title">Inspect Every Major, Minor, Auth &amp; Deprecation Change in MCP 2026-07-28</h3>
      <p class="m728-lab-sub">Filter by protocol domain and click any item to inspect why it changed, concrete Client vs. Server migration impact, and real before/after wire payloads.</p>
    </div>
    <span class="m728-lab-badge">INTERACTIVE · HTML/CSS/JS</span>
  </div>
  <div class="m728-controls">
    <div class="m728-pill-group" role="group" aria-label="Filter changelog items by domain">
      <button type="button" class="m728-pill" data-m728-filter="all" aria-pressed="true">All (15)</button>
      <button type="button" class="m728-pill" data-m728-filter="breaking" aria-pressed="false">Stateless Core (4)</button>
      <button type="button" class="m728-pill" data-m728-filter="mrtr" aria-pressed="false">MRTR &amp; Extensions (3)</button>
      <button type="button" class="m728-pill" data-m728-filter="transport" aria-pressed="false">HTTP &amp; Errors (3)</button>
      <button type="button" class="m728-pill" data-m728-filter="schema" aria-pressed="false">Caching &amp; Schema (2)</button>
      <button type="button" class="m728-pill" data-m728-filter="auth" aria-pressed="false">OAuth &amp; Deprecations (3)</button>
    </div>
  </div>
  <div class="m728-table-wrap">
    <table class="m728-table">
      <thead>
        <tr>
          <th>Change Item</th>
          <th>Type</th>
          <th>SEP / Spec</th>
        </tr>
      </thead>
      <tbody data-m728-tbody></tbody>
    </table>
  </div>
  <div class="m728-inspector">
    <div class="m728-insp-top">
      <h4 class="m728-insp-name" data-m728-insp="name">Stateless Core: Remove initialize / initialized Handshake</h4>
      <a class="m728-insp-link" data-m728-insp-link href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2575" target="_blank" rel="noopener">SEP-2575 · Read Primary SEP / Spec ↗</a>
    </div>
    <p class="m728-insp-why" data-m728-insp="why"></p>
    <div class="m728-impact-row">
      <div class="m728-impact-box">
        <span class="m728-impact-label">CLIENT IMPACT</span>
        <span class="m728-impact-text" data-m728-insp="client"></span>
      </div>
      <div class="m728-impact-box">
        <span class="m728-impact-label">SERVER IMPACT</span>
        <span class="m728-impact-text" data-m728-insp="server"></span>
      </div>
    </div>
    <div class="m728-diff-grid">
      <div class="m728-diff-col">
        <div class="m728-diff-head">BEFORE · 2025-11-25 (LEGACY)</div>
        <pre class="m728-code-box is-legacy" data-m728-insp="before"></pre>
      </div>
      <div class="m728-diff-col">
        <div class="m728-diff-head is-modern">AFTER · 2026-07-28 (MODERN)</div>
        <pre class="m728-code-box" data-m728-insp="after"></pre>
      </div>
    </div>
  </div>
  <div class="m728-lab-foot">
    <span>LAB 01 · VERIFIED AGAINST MODELCONTEXTPROTOCOL.IO/SPECIFICATION/2026-07-28/CHANGELOG</span>
    <span>Click any row or press Enter to switch wire diff</span>
  </div>
</section>

---

## 1. The Big Picture: Stateless Core & Explicit Handles (`SEP-2567`, `SEP-2575`)

At the highest level, MCP's role has not changed: it remains the open JSON-RPC 2.0 standard connecting **AI Hosts & Clients** (chat apps, IDEs, agents) with **MCP Servers** (databases, dev tools, SaaS connectors).

<figure class="m728-avif-fig">
  <img src="/images/mcp-2026-07-28-spec/fig01-mcp-overview.avif" alt="Official Model Context Protocol overview diagram connecting Chat interfaces, IDEs, and other AI applications through the standardized MCP protocol to Data systems, Development tools, and Productivity tools" width="1200" height="469" loading="lazy" />
  <figcaption><strong>Official MCP Architecture Overview (compressed AVIF, 15.8 KB):</strong> MCP still connects AI applications (Hosts/Clients) to external tools and data sources (Servers) — what <code>2026-07-28</code> transforms is <em>how</em> messages travel across the wire so remote servers behave like ordinary stateless HTTP services. Source: <a href="https://modelcontextprotocol.io/docs/2026-07-28/getting-started/intro">MCP 2026-07-28 Documentation</a>.</figcaption>
</figure>

What changed in `2026-07-28` is the **entire protocol substrate underneath that box**. Compare the legacy stateful flow against the modern stateless flow:

<figure class="mfig-fig mfig-fig-arch">
  <figcaption>
    <span class="mfig-tag">FIG 01 // PROTOCOL ARCHITECTURE SHIFT</span>
    <div class="mfig-fig-title">From Stateful Pipe to Stateless Cloud Protocol: MCP 2025-11-25 vs. 2026-07-28</div>
    <p class="mfig-fig-sub">Verified against <code>SEP-2567</code>, <code>SEP-2575</code>, and <code>SEP-2243</code> · Removing connection sessions unlocks plain round-robin scaling and header-layer API gateways.</p>
  </figcaption>
  <div class="mfig-svg-wrap">
    <svg class="mfig-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 380" width="760" height="380" role="img" aria-label="MCP 2025-11-25 vs 2026-07-28 architecture comparison">
      <rect x="0" y="0" width="760" height="380" fill="#F5F4F0"/>
      <rect x="8" y="8" width="744" height="364" fill="none" stroke="#DEDDD6" stroke-width="0.8"/>
      <rect x="18" y="20" width="724" height="132" fill="#F0EFEB" stroke="#C6C5BF" stroke-width="0.8" stroke-dasharray="4 3"/>
      <text x="30" y="38" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="700" letter-spacing="0.6" fill="#6A6963">BEFORE · 2025-11-25 (STATEFUL &amp; CONNECTION-BOUND)</text>
      <rect x="30" y="50" width="152" height="86" fill="#F5F4F0" stroke="#8F8E88" stroke-width="0.8"/>
      <text x="106" y="72" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="11" font-weight="700" fill="#4A4944">1. Handshake</text>
      <text x="106" y="96" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="9" fill="#6A6963">initialize +</text>
      <text x="106" y="114" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="9" fill="#6A6963">initialized</text>
      <line x1="182" y1="93" x2="206" y2="93" stroke="#8F8E88" stroke-width="1"/>
      <polygon points="210,93 203,89 203,97" fill="#8F8E88"/>
      <rect x="212" y="50" width="152" height="86" fill="#F5F4F0" stroke="#8F8E88" stroke-width="0.8"/>
      <text x="288" y="72" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="11" font-weight="700" fill="#4A4944">2. Sticky Session</text>
      <text x="288" y="96" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="9" fill="#6A6963">Mcp-Session-Id</text>
      <text x="288" y="114" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8.5" fill="#6A6963">header on every call</text>
      <line x1="364" y1="93" x2="388" y2="93" stroke="#8F8E88" stroke-width="1"/>
      <polygon points="392,93 385,89 385,97" fill="#8F8E88"/>
      <rect x="394" y="50" width="152" height="86" fill="#E8E7E1" stroke="#8F8E88" stroke-width="0.8"/>
      <text x="470" y="72" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="11" font-weight="700" fill="#4A4944">3. Sticky LB / Redis</text>
      <text x="470" y="96" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8.8" fill="#4A4944">Pinned to 1 node</text>
      <text x="470" y="114" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8.5" fill="#6A6963">open GET SSE pipe</text>
      <line x1="546" y1="93" x2="570" y2="93" stroke="#8F8E88" stroke-width="1"/>
      <polygon points="574,93 567,89 567,97" fill="#8F8E88"/>
      <rect x="576" y="50" width="154" height="86" fill="#F5F4F0" stroke="#8F8E88" stroke-width="0.8"/>
      <text x="653" y="72" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="11" font-weight="700" fill="#4A4944">4. Server Pushes</text>
      <text x="653" y="96" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8.8" fill="#6A6963">elicitation / roots</text>
      <text x="653" y="114" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8.5" fill="#6A6963">sent on SSE stream</text>
      <rect x="18" y="166" width="724" height="168" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1.1"/>
      <text x="30" y="185" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="700" letter-spacing="0.6" fill="#1C1C1A">AFTER · 2026-07-28 (STATELESS &amp; CLOUD-NATIVE CORE)</text>
      <rect x="30" y="198" width="152" height="90" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="1"/>
      <text x="106" y="220" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="11" font-weight="700" fill="#1C1C1A">1. Self-Describing POST</text>
      <text x="106" y="244" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8.5" fill="#4A4944">0 Handshake · _meta:</text>
      <text x="106" y="262" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8.5" font-weight="700" fill="#1C1C1A">version + caps + info</text>
      <line x1="182" y1="243" x2="206" y2="243" stroke="#1C1C1A" stroke-width="1.2"/>
      <polygon points="210,243 203,239 203,247" fill="#1C1C1A"/>
      <rect x="212" y="198" width="152" height="90" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="1"/>
      <text x="288" y="220" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="11" font-weight="700" fill="#1C1C1A">2. Header Routing</text>
      <text x="288" y="244" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8.4" font-weight="700" fill="#1C1C1A">Mcp-Method / Mcp-Name</text>
      <text x="288" y="262" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8.2" fill="#4A4944">Mcp-Param-* (SEP-2243)</text>
      <line x1="364" y1="243" x2="388" y2="243" stroke="#1C1C1A" stroke-width="1.2"/>
      <polygon points="392,243 385,239 385,247" fill="#1C1C1A"/>
      <rect x="394" y="198" width="152" height="90" fill="#1C1C1A"/>
      <text x="470" y="220" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="11" font-weight="700" fill="#F0EFEB">3. Plain Round-Robin</text>
      <text x="470" y="244" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8.5" fill="#DCDAD2">Any replica handles</text>
      <text x="470" y="262" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8.5" font-weight="700" fill="#F0EFEB">any call · 0 sticky state</text>
      <line x1="546" y1="243" x2="570" y2="243" stroke="#1C1C1A" stroke-width="1.2"/>
      <polygon points="574,243 567,239 567,247" fill="#1C1C1A"/>
      <rect x="576" y="198" width="154" height="90" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="1"/>
      <text x="653" y="220" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="11" font-weight="700" fill="#1C1C1A">4. Polymorphic Result</text>
      <text x="653" y="244" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8.5" font-weight="700" fill="#1C1C1A">resultType: complete</text>
      <text x="653" y="262" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8.3" fill="#4A4944">| input_required | task</text>
      <rect x="30" y="298" width="700" height="24" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="0.7"/>
      <text x="380" y="314" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8.5" font-weight="600" fill="#1C1C1A">OPTIONAL DISCOVERY: server/discover (cacheable ttlMs)  ·  CHANGE PUSH: POST subscriptions/listen</text>
      <line x1="18" y1="346" x2="742" y2="346" stroke="#DEDDD6" stroke-width="0.8"/>
      <text x="18" y="361" font-family="DejaVu Sans Mono, monospace" font-size="8.2" font-weight="600" fill="#6A6963">ARCHITECTURAL SHIFT: CONNECTION STATE REMOVED -&gt; EXPLICIT HANDLES + PER-REQUEST _META</text>
      <text x="742" y="361" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="8.2" font-weight="700" fill="#4A4944">SEP-2567 · SEP-2575</text>
    </svg>
  </div>
  <div class="mfig-fig-src">SOURCE · VERIFIED AGAINST MCP 2026-07-28 SPECIFICATION (SEP-2567, SEP-2575, SEP-2243)</div>
</figure>

Here are the four foundational rules that make the stateless core tick:

1. **No `Mcp-Session-Id`, No Per-Connection Tool Lists ([SEP-2567](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2567)):** Protocol-level sessions are gone from Streamable HTTP. `tools/list`, `resources/list`, and `prompts/list` no longer vary per connection. Crucially, *stateless protocol* does **not** mean your application cannot have state — if a server manages a browser tab, code sandbox, or SQL transaction across tool calls, it simply **mints an explicit handle** (for example `sandboxId: "sbx_7f3a"`) and has the model pass it back as a regular tool argument!
2. **No `initialize` / `notifications/initialized` Handshake ([SEP-2575](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2575)):** Every client request is self-contained. Two `_meta` fields are now **REQUIRED** on every request (missing either yields JSON-RPC `-32602` / HTTP `400 Bad Request`):
   - `io.modelcontextprotocol/protocolVersion` (e.g., `"2026-07-28"`)
   - `io.modelcontextprotocol/clientCapabilities` (e.g., `{ "elicitation": { "form": {} }, "extensions": { ... } }`)
   - Clients **SHOULD** also attach `io.modelcontextprotocol/clientInfo`, and servers **SHOULD** attach `io.modelcontextprotocol/serverInfo` in every response's `_meta` (for logging/display only — never for security decisions).
3. **Mandatory `server/discover` RPC ([SEP-2575](https://modelcontextprotocol.io/specification/2026-07-28/server/discover)):** Every `2026-07-28` server **MUST** implement `server/discover`. It returns `supportedVersions`, `capabilities`, optional LLM `instructions`, `serverInfo`, and caching hints (`ttlMs`, `cacheScope`) in one lightweight call. Clients do **not** have to call it on HTTP — they can jump straight to `tools/list` or `tools/call` and react to `UnsupportedProtocolVersionError` (`-32022`) — while on `stdio` it serves as the clean backward-compatibility probe.
4. **Connection-Global Side Effects Are Gone (`ping`, `logging/setLevel`, `notifications/roots/list_changed`):** Because a `stdio` process or HTTP endpoint may interleave unrelated conversations concurrently, mutable connection-wide state is removed. Want server logs for one debugging call? Attach `io.modelcontextprotocol/logLevel` inside that single request's `_meta` — servers **MUST NOT** emit `notifications/message` for requests that omitted it.

---

## 2. Stateless Interaction: MRTR, Mandatory `resultType`, & Tasks Extension (`SEP-2322`, `SEP-2663`)

A natural question immediately pops up: *"Wait — if MCP is now stateless request/response, how can a tool pause to ask the user for confirmation, or run a 10-minute CI deployment?"*

`2026-07-28` answers both cases cleanly by introducing a **mandatory polymorphic `resultType` field** on every JSON-RPC result (`"complete"`, `"input_required"`, or extension-defined values like `"task"` — clients MUST treat an omitted `resultType` from older servers as `"complete"`):

<figure class="mfig-fig mfig-fig-arch">
  <figcaption>
    <span class="mfig-tag">FIG 02 // STATELESS INTERACTION PATTERNS</span>
    <div class="mfig-fig-title">How Stateless Servers Ask Humans for Input (MRTR) &amp; Run Long Jobs (Tasks Extension)</div>
    <p class="mfig-fig-sub">Verified against <code>SEP-2322</code> (Multi Round-Trip Requests) and <code>SEP-2663</code> (<code>io.modelcontextprotocol/tasks</code>) · Zero server-initiated RPCs over held-open streams.</p>
  </figcaption>
  <div class="mfig-svg-wrap">
    <svg class="mfig-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 376" width="760" height="376" role="img" aria-label="MRTR and Tasks Extension stateless workflow comparison">
      <rect x="0" y="0" width="760" height="376" fill="#F5F4F0"/>
      <rect x="8" y="8" width="744" height="360" fill="none" stroke="#DEDDD6" stroke-width="0.8"/>
      <rect x="18" y="20" width="354" height="314" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1"/>
      <text x="30" y="39" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="700" fill="#1C1C1A">PATTERN A · MRTR (CORE PROTOCOL · SEP-2322)</text>
      <text x="30" y="54" font-family="DejaVu Sans, sans-serif" font-size="9.5" fill="#6A6963">Short interactive round-trips · 0 server state</text>
      <rect x="30" y="64" width="330" height="34" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="42" y="85" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="600" fill="#1C1C1A">1. POST tools/call (id: 1) -&gt; Replica A</text>
      <line x1="195" y1="98" x2="195" y2="112" stroke="#1C1C1A" stroke-width="1"/>
      <polygon points="195,116 191,109 199,109" fill="#1C1C1A"/>
      <rect x="30" y="118" width="330" height="44" fill="#1C1C1A"/>
      <text x="42" y="136" font-family="DejaVu Sans Mono, monospace" font-size="9.2" font-weight="700" fill="#F0EFEB">2. resultType: "input_required"</text>
      <text x="42" y="152" font-family="DejaVu Sans Mono, monospace" font-size="8.4" fill="#DCDAD2">inputRequests + AEAD requestState</text>
      <line x1="195" y1="162" x2="195" y2="176" stroke="#1C1C1A" stroke-width="1"/>
      <polygon points="195,180 191,173 199,173" fill="#1C1C1A"/>
      <rect x="30" y="182" width="330" height="32" fill="#E8E7E1" stroke="#4A4944" stroke-width="0.8" stroke-dasharray="3 2"/>
      <text x="42" y="202" font-family="DejaVu Sans, sans-serif" font-size="9.5" font-weight="600" fill="#1C1C1A">3. Client prompts user / gathers answers</text>
      <line x1="195" y1="214" x2="195" y2="228" stroke="#1C1C1A" stroke-width="1"/>
      <polygon points="195,232 191,225 199,225" fill="#1C1C1A"/>
      <rect x="30" y="234" width="330" height="44" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="42" y="252" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="700" fill="#1C1C1A">4. Retry tools/call (id: 2) -&gt; Replica B</text>
      <text x="42" y="268" font-family="DejaVu Sans Mono, monospace" font-size="8.2" fill="#4A4944">original params + inputResponses + requestState</text>
      <line x1="195" y1="278" x2="195" y2="290" stroke="#1C1C1A" stroke-width="1"/>
      <polygon points="195,294 191,287 199,287" fill="#1C1C1A"/>
      <rect x="30" y="296" width="330" height="28" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="1.1"/>
      <text x="42" y="314" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="700" fill="#1C1C1A">5. resultType: "complete" (final output)</text>
      <rect x="388" y="20" width="354" height="314" fill="#F0EFEB" stroke="#4A4944" stroke-width="1"/>
      <text x="400" y="39" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="700" fill="#1C1C1A">PATTERN B · TASKS EXTENSION (SEP-2663)</text>
      <text x="400" y="54" font-family="DejaVu Sans, sans-serif" font-size="9.5" fill="#6A6963">Long async jobs · io.modelcontextprotocol/tasks</text>
      <rect x="400" y="64" width="330" height="34" fill="#F5F4F0" stroke="#4A4944" stroke-width="0.9"/>
      <text x="412" y="85" font-family="DejaVu Sans Mono, monospace" font-size="8.8" font-weight="600" fill="#1C1C1A">1. POST tools/call (with tasks extension cap)</text>
      <line x1="565" y1="98" x2="565" y2="112" stroke="#4A4944" stroke-width="1"/>
      <polygon points="565,116 561,109 569,109" fill="#4A4944"/>
      <rect x="400" y="118" width="330" height="44" fill="#1C1C1A"/>
      <text x="412" y="136" font-family="DejaVu Sans Mono, monospace" font-size="9.2" font-weight="700" fill="#F0EFEB">2. resultType: "task" (durable taskId)</text>
      <text x="412" y="152" font-family="DejaVu Sans Mono, monospace" font-size="8.4" fill="#DCDAD2">status: working · ttlMs · pollIntervalMs</text>
      <line x1="565" y1="162" x2="565" y2="176" stroke="#4A4944" stroke-width="1"/>
      <polygon points="565,180 561,173 569,173" fill="#4A4944"/>
      <rect x="400" y="182" width="330" height="44" fill="#F5F4F0" stroke="#4A4944" stroke-width="0.9"/>
      <text x="412" y="200" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="700" fill="#1C1C1A">3. Client polls tasks/get(taskId)</text>
      <text x="412" y="216" font-family="DejaVu Sans Mono, monospace" font-size="8.3" fill="#4A4944">If status == input_required -&gt; tasks/update</text>
      <line x1="565" y1="226" x2="565" y2="236" stroke="#4A4944" stroke-width="1" stroke-dasharray="3 2"/>
      <polygon points="565,240 561,233 569,233" fill="#4A4944"/>
      <rect x="400" y="242" width="330" height="40" fill="#E8E7E1" stroke="#8F8E88" stroke-width="0.8"/>
      <text x="412" y="259" font-family="DejaVu Sans Mono, monospace" font-size="8.8" font-weight="600" fill="#1C1C1A">4. Optional push via subscriptions/listen</text>
      <text x="412" y="274" font-family="DejaVu Sans Mono, monospace" font-size="8.2" fill="#4A4944">notifications/tasks carries full state</text>
      <line x1="565" y1="282" x2="565" y2="292" stroke="#4A4944" stroke-width="1"/>
      <polygon points="565,296 561,289 569,289" fill="#4A4944"/>
      <rect x="400" y="298" width="330" height="26" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="1.1"/>
      <text x="412" y="315" font-family="DejaVu Sans Mono, monospace" font-size="8.9" font-weight="700" fill="#1C1C1A">5. Terminal: completed | failed | cancelled</text>
      <line x1="18" y1="346" x2="742" y2="346" stroke="#DEDDD6" stroke-width="0.8"/>
      <text x="18" y="361" font-family="DejaVu Sans Mono, monospace" font-size="8.2" font-weight="600" fill="#6A6963">BOTH PATTERNS REMOVE BIDIRECTIONAL SERVER-INITIATED RPC STREAMS</text>
      <text x="742" y="361" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="8.2" font-weight="700" fill="#4A4944">SEP-2322 · SEP-2663</text>
    </svg>
  </div>
  <div class="mfig-fig-src">SOURCE · VERIFIED AGAINST MCP 2026-07-28 MRTR SPEC &amp; EXT-TASKS EXTENSION</div>
</figure>

### Multi Round-Trip Requests (MRTR — [SEP-2322](https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr))

Servers are **no longer allowed** to send independent server-to-client requests (`elicitation/create`, `sampling/createMessage`, or `roots/list`) over open streams. Instead, on `tools/call`, `prompts/get`, or `resources/read` (and ONLY those three methods), a server can return an `InputRequiredResult`:

- **`inputRequests`**: a keyed map of the requests the client must fulfill (only using capabilities the client actually declared in `_meta.clientCapabilities`!).
- **`requestState`**: an opaque server-defined string echoed untouched by the client on retry. Because `requestState` travels through the client, the spec mandates treating it as **attacker-controlled input**: whenever it affects authorization or business logic, servers **MUST** protect it with **HMAC or AEAD**, and **SHOULD** embed the authenticated principal, a short expiry (TTL), and a digest of the originating request method + parameters.
- Because URL-mode elicitation now also completes by retrying the original request with `requestState`, `2026-07-28` cleanly **removes `notifications/elicitation/complete` and `elicitationId`** (introduced in `2025-11-25`).

### Formal Extensions & Redesigned Tasks ([SEP-2663](https://modelcontextprotocol.io/extensions/tasks/overview))

`ClientCapabilities` and `ServerCapabilities` now include a first-class `extensions` map using reverse-DNS identifiers — enabling modular capabilities like **Tasks** (`io.modelcontextprotocol/tasks`), **MCP Apps** (`io.modelcontextprotocol/ui`), and **Skills over MCP** without bloating the core spec.

Under `SEP-2663`, experimental Tasks graduate out of core into `io.modelcontextprotocol/tasks` with four major improvements:
1. **Server-directed activation:** Clients opt in once via `extensions["io.modelcontextprotocol/tasks"]`; servers can return `CreateTaskResult` (`resultType: "task"`) unsolicited whenever an operation will be long-running.
2. **Polling replaces blocking:** The old blocking `tasks/result` RPC is replaced by `tasks/get` (respecting `pollIntervalMs`) and `tasks/list` is removed.
3. **Mid-flight human input via `tasks/update`:** If a task pauses at `status: "input_required"`, `tasks/get` returns `inputRequests`, and the client delivers answers via `tasks/update`.
4. **Optional live pushes:** Servers can push full task state snapshots via `notifications/tasks` over `subscriptions/listen`, eliminating polling overhead when desired.

---

## 3. Streamable HTTP Evolution: `subscriptions/listen` & Header-Based Routing (`SEP-2575`, `SEP-2243`)

For platform engineers deploying MCP behind Envoy, NGINX, Cloudflare, Kong, or cloud API gateways, `2026-07-28` turns Streamable HTTP into a joy to operate:

- **Single POST-only MCP endpoint:** The old `GET /mcp` SSE endpoint, `resources/subscribe`, and `resources/unsubscribe` are replaced by **`POST subscriptions/listen`** ([spec](https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/subscriptions)). Clients opt in explicitly to `toolsListChanged`, `promptsListChanged`, `resourcesListChanged`, and/or `resourceSubscriptions`. The server **MUST** send `notifications/subscriptions/acknowledged` first and tag every event with `_meta["io.modelcontextprotocol/subscriptionId"]` (the originating JSON-RPC request ID). Request-scoped `notifications/progress` and `notifications/message` stay on the originating request's own response stream — never mixed into `subscriptions/listen`.
- **No SSE resumability (`Last-Event-ID` removed):** Servers no longer maintain event replay buffers. If a response SSE stream drops mid-flight, that request is lost and clients **MUST** re-issue it with a new request ID. Closing an SSE stream is itself the cancellation signal on HTTP (no `notifications/cancelled` POST needed). Servers should also send `X-Accel-Buffering: no` and periodic SSE comment keep-alives (`:\r\n`).
- **Mandatory Routing Headers + Custom `x-mcp-header` ([SEP-2243](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2243)):** Every Streamable HTTP POST **MUST** carry `MCP-Protocol-Version` and `Mcp-Method`, plus `Mcp-Name` for `tools/call`, `resources/read`, and `prompts/get`. Even better: servers can annotate statically reachable primitive tool parameters (`string`, `integer`, `boolean` — never `number` or inside `items`/`oneOf`/`$ref`) with `"x-mcp-header": "Region"`, and conforming HTTP clients **MUST** mirror that value into `Mcp-Param-Region`! Non-ASCII or unsafe header values use a strict Base64 sentinel format:

```http
POST /mcp HTTP/1.1
Host: api.example.com
Content-Type: application/json
Accept: application/json, text/event-stream
MCP-Protocol-Version: 2026-07-28
Mcp-Method: tools/call
Mcp-Name: execute_sql
Mcp-Param-Region: us-west1
Mcp-Param-Label: =?base64?SGVsbG8sIOS4lueVjA==?=
```

Servers **MUST** validate that headers match the JSON-RPC body (after decoding any `=?base64?...?=` sentinel) and reject mismatches with HTTP `400 Bad Request` and **`HeaderMismatchError` (`-32020`)**.

---

## 4. Caching, Observability, Schema Freedom & Error Code Hygiene

Four quieter changes in `2026-07-28` deliver huge real-world reliability and cost wins:

1. **Mandatory Caching Hints (`ttlMs` & `cacheScope` — [SEP-2549](https://modelcontextprotocol.io/specification/2026-07-28/server/utilities/caching), PR #2855) + Deterministic `tools/list`:**
   Every `"complete"` result from `server/discover`, `tools/list`, `prompts/list`, `resources/list`, `resources/read`, and `resources/templates/list` **MUST** include `ttlMs` (freshness window in ms, `>= 0`) and `cacheScope` (`"public"` for shared/identical catalogs vs. `"private"` for per-user or auth-scoped data). Clients check `now < t_received + ttlMs` on access, immediately invalidate on `list_changed` notifications, and **MUST NOT** cache MRTR retries (`inputResponses` / `requestState`). Combined with the new rule that servers **SHOULD** return `tools/list` in a **deterministic order**, upstream LLM prompt-cache hit rates stay high across reconnects!
2. **Full JSON Schema 2020-12 & `structuredContent` Freedom ([SEP-2106](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2106), PR #2710):**
   `inputSchema` and `outputSchema` now accept the full JSON Schema 2020-12 keyword set, `structuredContent` can be *any* JSON value (arrays, strings, numbers, booleans — not just objects), and `schema.json` fixes an earlier generator bug where `minimum`/`maximum`/`default` were erroneously typed as `integer` instead of `number`. Crucially, the spec adds mandatory security guards: implementations **MUST NOT** auto-dereference network `$ref` URIs (blocking SSRF) and **SHOULD** bound `anyOf`/`oneOf`/`allOf` depth and validation time (blocking schema DoS).
3. **Standardized OpenTelemetry Trace Context ([SEP-414](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/414)):**
   `traceparent`, `tracestate`, and `baggage` are formally reserved unprefixed keys in `_meta` following W3C Trace Context and Baggage, enabling end-to-end distributed traces across agents and tool servers.
4. **Clean Error Code Allocation Policy (`-32020` to `-32099`) & Resource Not Found Fix ([SEP-2164](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2164)):**

| Code | Name / Status in `2026-07-28` | Meaning & Migration Note |
| :--- | :--- | :--- |
| **`-32000`..`-32019`** | Legacy implementation-defined | Grandfathered; new codes MUST NOT be allocated here |
| **`-32020`** | `HeaderMismatchError` | HTTP header (`MCP-Protocol-Version`, `Mcp-Method`, `Mcp-Name`, `Mcp-Param-*`) conflicts with JSON-RPC body (renumbered from draft `-32001`) |
| **`-32021`** | `MissingRequiredClientCapabilityError` | Server needs a capability missing from `_meta.clientCapabilities` (renumbered from draft `-32003`) |
| **`-32022`** | `UnsupportedProtocolVersionError` | Includes `data.supported` list so client can retry (renumbered from draft `-32004`) |
| **`-32602`** | Invalid Params (standard JSON-RPC) | Now also used for **Resource Not Found** (replaces retired `-32002`) and missing required `_meta` fields |
| **`-32002` / `-32042`** | Retired (MUST NOT emit) | Legacy resource-not-found (`-32002`, clients SHOULD still accept from old servers) & `2025-11-25` URL elicitation error (`-32042`) |

---

## 5. OAuth 2.1 Hardening, Formal Deprecations & Governance

Authorization has consistently been the #1 integration time sink across the MCP ecosystem, and `2026-07-28` tightens three subtle vulnerabilities while clarifying the long-term registration path:

- **RFC 9207 `iss` Issuer Validation ([SEP-2468](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2468)):** Authorization servers **SHOULD** return the `iss` parameter on authorization responses, and MCP clients **MUST** verify `iss` matches the recorded issuer before redeeming the code — closing authorization-server mix-up attacks.
- **Issuer-Bound Credentials ([SEP-2352](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2352)):** Clients **MUST** key stored credentials by the AS `issuer`, **MUST NOT** reuse them with another AS, and **MUST** re-register if protected resource metadata switches authorization servers.
- **`application_type` in DCR ([SEP-837](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/837)):** Clients using Dynamic Client Registration **MUST** specify `application_type` (`"native"` for desktop/mobile/CLI/localhost apps, `"web"` for remote web apps), fixing the notorious OIDC `redirect_uri` rejections on `localhost`.
- **DCR Deprecated in Favor of Client ID Metadata Documents ([PR #2858](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2858)):** With CIMD, a client's `client_id` is simply an HTTPS URL pointing to its metadata JSON (portable across every AS with zero registration state). Client priority order is now: **Pre-registered → CIMD → DCR fallback → user prompt**.

### The New 12-Month Feature Lifecycle & Deprecated Registry (`SEP-2596`, `SEP-2577`)

Alongside formalizing the PR-based SEP process in `seps/` (**[SEP-1850](https://github.com/modelcontextprotocol/specification/pull/1850)**), `2026-07-28` adopts a binding **[Feature Lifecycle & Deprecation Policy](https://modelcontextprotocol.io/community/feature-lifecycle)** (`Active → Deprecated → Removed`) guaranteeing a **minimum 12-month deprecation window** (shortenable to at least 90 days only for active, unmitigated security risks) and requiring Tier 1 SDKs to emit native deprecation annotations and runtime warnings.

| Deprecated Feature | SEP / PR | Deprecated In | Official Migration Path | Earliest Removal |
| :--- | :--- | :--- | :--- | :--- |
| **Roots** | [SEP-2577](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2577) | `2026-07-28` | Pass directories/files via tool parameters, resource URIs, or server config | On or after `2027-07-28` |
| **Sampling** | [SEP-2577](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2577) | `2026-07-28` | Integrate directly with LLM provider APIs | On or after `2027-07-28` |
| **Logging** | [SEP-2577](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2577) | `2026-07-28` | Log to `stderr` (stdio) or use OpenTelemetry | On or after `2027-07-28` |
| **Dynamic Client Registration (RFC 7591)** | [PR #2858](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2858) | `2026-07-28` | Use [Client ID Metadata Documents](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/client-registration#client-id-metadata-documents) (CIMD) | On or after `2027-07-28` |
| **`includeContext`: `"thisServer"` / `"allServers"`** | [SEP-2596](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2596) | `2025-11-25` | Omit the field or use `"none"` | Follows Sampling |
| **HTTP+SSE Transport** | [SEP-2596](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2596) | `2025-03-26` | Migrate to [Streamable HTTP](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http) | 3 months after SEP-2596 Final |

---

## 6. Dual-Era Compatibility Simulator & Upgrade Checklist

Upgrading a massive ecosystem does not happen overnight — so `2026-07-28` explicitly defines **Modern**, **Legacy** (`2025-11-25` and earlier), and **Dual-era** implementations. Test every combination from the official compatibility matrix (plus `-32020`, `-32021`, `-32022`, and MRTR flows) in Interactive Lab 02 below!

<section class="m728-lab" data-m728-negotiator data-lang="en" aria-labelledby="m728-lab2-title">
  <div class="m728-lab-head">
    <div>
      <span class="m728-lab-kicker">LIVE INTERACTIVE LAB // 02 · DUAL-ERA COMPATIBILITY &amp; ERROR SIMULATOR</span>
      <h3 class="m728-lab-title" id="m728-lab2-title">Simulate Modern, Dual-Era &amp; Legacy Negotiation Across HTTP and stdio</h3>
      <p class="m728-lab-sub">Pick any Client era, Server era, Transport, and protocol edge case to see the exact compatibility verdict, HTTP status codes, JSON-RPC error codes, and wire trace.</p>
    </div>
    <span class="m728-lab-badge">INTERACTIVE · HTML/CSS/JS</span>
  </div>
  <div class="m728-sim-controls">
    <div class="m728-sim-group">
      <label class="m728-sim-label" for="m728-sel-client-en">CLIENT ERA</label>
      <select class="m728-sim-select" id="m728-sel-client-en" data-m728-sel="client">
        <option value="dual" selected>Dual-era (2026-07-28 + 2025-11-25)</option>
        <option value="modern">Modern-only (2026-07-28)</option>
        <option value="legacy">Legacy-only (2025-11-25)</option>
      </select>
    </div>
    <div class="m728-sim-group">
      <label class="m728-sim-label" for="m728-sel-server-en">SERVER ERA</label>
      <select class="m728-sim-select" id="m728-sel-server-en" data-m728-sel="server">
        <option value="modern" selected>Modern-only (2026-07-28)</option>
        <option value="dual">Dual-era (both eras)</option>
        <option value="legacy">Legacy-only (2025-11-25)</option>
      </select>
    </div>
    <div class="m728-sim-group">
      <label class="m728-sim-label" for="m728-sel-transport-en">TRANSPORT</label>
      <select class="m728-sim-select" id="m728-sel-transport-en" data-m728-sel="transport">
        <option value="http" selected>Streamable HTTP</option>
        <option value="stdio">stdio (local process)</option>
      </select>
    </div>
  </div>
  <div class="m728-scenario-bar" role="group" aria-label="Protocol edge-case scenarios">
    <span class="m728-scenario-label">Scenario:</span>
    <button type="button" class="m728-pill" data-m728-scenario="happy" aria-pressed="true">Normal Connect</button>
    <button type="button" class="m728-pill" data-m728-scenario="version-mismatch" aria-pressed="false">Version Mismatch (-32022)</button>
    <button type="button" class="m728-pill" data-m728-scenario="header-mismatch" aria-pressed="false">Header Mismatch (-32020)</button>
    <button type="button" class="m728-pill" data-m728-scenario="missing-cap" aria-pressed="false">Missing Capability (-32021)</button>
    <button type="button" class="m728-pill" data-m728-scenario="mrtr" aria-pressed="false">MRTR Elicitation</button>
  </div>
  <div class="m728-verdict" data-m728-verdict>
    <span class="m728-verdict-badge" data-m728-verdict-badge>WORKS · MODERN STATELESS</span>
    <p class="m728-verdict-copy" data-m728-verdict-copy></p>
  </div>
  <div class="m728-trace-list" data-m728-trace></div>
  <div class="m728-lab-foot">
    <span>LAB 02 · OFFICIAL 3×3 COMPATIBILITY MATRIX (VERSIONING.MD) &amp; ERROR REGISTRY</span>
    <span>Tip: Try Dual-era Client + Legacy Server on HTTP vs. stdio</span>
  </div>
</section>

### Practical Upgrade Checklist (Tier 1 SDKs Ready Today)

All four Tier 1 SDKs — **TypeScript, Python, Go, and C#** — ship `2026-07-28` support at launch (with the **Rust SDK** in beta). Before flipping the version switch, walk through this checklist:

- **If you maintain an MCP Server:**
  1. Implement `server/discover` and return `resultType: "complete"`, `ttlMs`, and `cacheScope` on every cacheable endpoint; sort `tools/list` deterministically.
  2. Replace `Mcp-Session-Id` state with explicit tool handles; remove `GET /mcp`, `ping`, `logging/setLevel`, and SSE `Last-Event-ID` buffers.
  3. Validate `MCP-Protocol-Version`, `Mcp-Method`, `Mcp-Name`, and any `Mcp-Param-*` headers against the JSON body (returning HTTP `400` + `-32020` on mismatch).
  4. Migrate any mid-call `elicitation/create` to MRTR (`resultType: "input_required"`) with HMAC/AEAD-protected `requestState`, and move long-running jobs to `io.modelcontextprotocol/tasks`.
  5. Switch missing-resource errors from `-32002` to `-32602`, and stop emitting `notifications/message` unless the request supplied `io.modelcontextprotocol/logLevel`.
- **If you maintain an MCP Client / Host:**
  1. Attach `_meta["io.modelcontextprotocol/protocolVersion"]` and `_meta["io.modelcontextprotocol/clientCapabilities"]` (plus `clientInfo`) on every request, and emit `Mcp-Method`, `Mcp-Name`, and `x-mcp-header` (`Mcp-Param-*`) headers on Streamable HTTP.
  2. Handle polymorphic `resultType` (`"complete"` default for legacy, `"input_required"` MRTR retry loop, and `"task"` if you advertise `io.modelcontextprotocol/tasks`).
  3. Implement dual-era fallback: probe `server/discover` on stdio, or inspect `400` bodies on HTTP before falling back to `initialize`, and cache the detected era per origin/process.
  4. Respect `ttlMs` + `cacheScope` (never sharing `"private"` caches across tokens) and invalidate immediately on `subscriptions/listen` change events.
  5. Validate RFC 9207 `iss`, bind stored OAuth credentials strictly by `issuer`, and prefer Client ID Metadata Documents (CIMD) over DCR.

<p class="mfig-source-note"><span class="mfig-source-label">DEEP READING // MCP CLIENT ARCHITECTURE</span> <a href="/blog/2026/12-dynamic-tool-loading-agents/">Dynamic Tool Loading for High-Efficiency Context and KV Cache</a> — How to pair MCP Client Best Practices (<code>2026-07-28</code>) and Progressive Disclosure with a frozen 3-meta-tool (<code>search_tools</code> + <code>get_tool_details</code> + <code>call_tool</code>) pattern that preserves KV Cache across OpenAI, Anthropic, vLLM, and SGLang.</p>

<p class="mfig-source-note"><span class="mfig-source-label">CANONICAL PRIMARY REFERENCES</span> <a href="https://modelcontextprotocol.io/specification/2026-07-28/changelog">2026-07-28 Changelog</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28">2026-07-28 Spec Home</a> · <a href="https://blog.modelcontextprotocol.io/posts/2026-07-28/">MCP Official Release Blog Post</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/basic/versioning">Versioning &amp; Compatibility</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr">MRTR Pattern (SEP-2322)</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/subscriptions">Subscriptions (<code>subscriptions/listen</code>)</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http">Streamable HTTP &amp; Headers (SEP-2243)</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/server/discover"><code>server/discover</code></a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/server/utilities/caching">Caching Hints (SEP-2549)</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/client-registration">OAuth Client Registration &amp; CIMD</a> · <a href="https://modelcontextprotocol.io/extensions/tasks/overview">Tasks Extension (SEP-2663)</a> · <a href="https://modelcontextprotocol.io/community/feature-lifecycle">Feature Lifecycle Policy (SEP-2596)</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/deprecated">Deprecated Features Registry</a></p>
<script defer src="/js/mcp-2026-07-28-spec-demo.js"></script>
