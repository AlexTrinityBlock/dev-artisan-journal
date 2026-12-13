---
title: "Stateless MCP (2026-07-28) Explained Simply: Why Sessions Are Gone, How MRTR Works, and How to Scale on Plain HTTP"
description: "A plain-English, deeply verified engineering guide to the 2026-07-28 Stateless MCP specification — with compressed official topology diagrams, two interactive HTML/CSS/JS simulators, custom monochrome architecture schematics, and a full migration checklist."
pubDate: 2026-11-30T04:07:12+01:00
category: "AI"
tags: ["MCP", "Architecture", "HTTP", "Distributed Systems", "AI Agents", "Protocol"]
keywords: ["Stateless MCP", "MCP 2026-07-28", "Model Context Protocol (MCP)", "MRTR", "Horizontal Scaling", "Distributed Systems", "L7 Load Balancing", "Agentic AI", "AI Engineer", "System Design"]
featured: false
author: "Alex.Hsiao"
readTime: "12 min read"
cardImage: "./cover.webp"
cardImageAlt: "Editorial monochrome architectural schematic of Stateless MCP 2026-07-28 showing a self-contained HTTP POST request with Mcp-Method and Mcp-Name headers fanning out through a plain L7 load balancer to Node A, Node B, and Edge/FaaS workers"
---

# Stateless MCP (2026-07-28) Explained Simply: Why Sessions Are Gone, How MRTR Works, and How to Scale on Plain HTTP

If you tried deploying a remote **Model Context Protocol (MCP)** server into production in 2025, you probably ran straight into an awkward operational wall. Even though MCP used HTTP on the outside, it behaved like a stateful desktop pipe on the inside: every client had to perform a multi-step `initialize` handshake, memorize a server-minted `Mcp-Session-Id`, stay pinned to the same server instance via sticky load balancing (or bolt on a shared Redis session cluster), and hold an SSE stream open in case the server wanted to ask the user a question mid-call.

Think of the difference between a **reserved dining table with one assigned waiter** and a **modern self-contained ticket counter**:

- **Stateful MCP (`2025-11-25`)** was the assigned waiter. Before ordering coffee, you had to check in at the front desk, get a table number (`Mcp-Session-Id`), and wait for *your* waiter to remember your dietary preferences. If that waiter went on break (a Kubernetes pod restarted, an autoscaler shifted traffic, or a Cloudflare Worker / AWS Lambda spun down), the next waiter stared at your table number and replied **`404 Session Not Found`**.
- **Stateless MCP (`2026-07-28`)** is the self-contained order slip. Every HTTP `POST /mcp` carries its own protocol version, client identity, capabilities (`_meta`), and routing headers (`Mcp-Method`, `Mcp-Name`). Hand that slip to *any* barista behind *any* plain round-robin load balancer, and they execute it immediately — zero handshake, zero sticky sessions, zero shared session store.

<div class="smcp-tldr">
  <span class="smcp-tldr-kicker">30-SECOND TL;DR // MCP 2026-07-28 SPECIFICATION</span>
  <h3 class="smcp-tldr-title">What Actually Changed in Stateless MCP?</h3>
  <p>Shipped as a Release Candidate on <strong>May 21, 2026</strong> and finalized on <strong>July 28, 2026</strong> (with Tier 1 SDKs nearing <strong>500M monthly downloads</strong> and TypeScript &amp; Python each past <strong>1B total downloads</strong>), MCP <code>2026-07-28</code> transforms MCP from a bidirectional stateful protocol into a <strong>stateless HTTP request/response protocol</strong>. Six core SEPs retire the <code>initialize</code> handshake (<code>SEP-2575</code>) and <code>Mcp-Session-Id</code> (<code>SEP-2567</code>), replace held-open SSE callbacks with <strong>Multi Round-Trip Requests / MRTR</strong> (<code>SEP-2322</code>), add required <code>Mcp-Method</code> &amp; <code>Mcp-Name</code> routing headers (<code>SEP-2243</code>), make list results cacheable with <code>ttlMs</code> &amp; <code>cacheScope</code> (<code>SEP-2549</code>), and standardize W3C tracing in <code>_meta</code> (<code>SEP-414</code>).</p>
</div>

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://blog.modelcontextprotocol.io/posts/2026-07-28/">Official 2026-07-28 Final Release Blog</a> · <a href="https://blog.modelcontextprotocol.io/posts/2026-07-28-release-candidate/">Official 2026-07-28 Release Candidate Deep Dive</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28">MCP 2026-07-28 Specification</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/changelog">Full Changelog</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http">Streamable HTTP Spec</a> · <a href="https://blog.modelcontextprotocol.io/posts/2025-12-19-mcp-transport-future/">The Future of MCP Transports</a></p>

Before reading through every SEP, try **Interactive Lab 01** below. Switch between **`2025-11-25` Stateful** and **`2026-07-28` Stateless**, fire JSON-RPC calls (`tools/list`, `tools/call`, or a 2-trip MRTR confirmation), and then hit **Kill / Restart Pod A** or **Serverless Cold-Start** to see why stateful MCP breaks under cloud elasticity while stateless MCP keeps returning `200 OK`.

<section class="smcp-lab" data-smcp-sim data-lang="en" aria-labelledby="smcp-lab1-title">
  <div class="smcp-lab-head">
    <div>
      <span class="smcp-lab-kicker">LIVE INTERACTIVE LAB // 01 · TOPOLOGY &amp; LOAD-BALANCER SIMULATOR</span>
      <h3 class="smcp-lab-title" id="smcp-lab1-title">Stateful (2025-11-25) vs. Stateless (2026-07-28) Under Pod Restarts &amp; Serverless</h3>
      <p class="smcp-lab-sub">Toggle protocol modes, inject cluster faults, and inspect the exact HTTP headers and JSON-RPC wire payloads defined by the official specification.</p>
    </div>
    <span class="smcp-lab-badge">INTERACTIVE · HTML/CSS/JS</span>
  </div>
  <div class="smcp-controls">
    <div class="smcp-controls-split">
      <div>
        <span class="smcp-section-label">1. Select Protocol Mode</span>
        <div class="smcp-chip-row" role="group" aria-label="Select MCP protocol mode">
          <button type="button" class="smcp-chip" data-smcp-mode="stateful" aria-pressed="false">2025-11-25 · Stateful (Sticky Session)</button>
          <button type="button" class="smcp-chip" data-smcp-mode="stateless" aria-pressed="true">2026-07-28 · Stateless (Any-Node)</button>
        </div>
      </div>
      <div>
        <span class="smcp-section-label">2. Inject Production Chaos</span>
        <div class="smcp-chip-row" role="group" aria-label="Inject infrastructure faults">
          <button type="button" class="smcp-chip smcp-chip--chaos" data-smcp-fault="kill-a" aria-pressed="false">Kill / Restart Pod A</button>
          <button type="button" class="smcp-chip smcp-chip--chaos" data-smcp-fault="edge" aria-pressed="false">Serverless Cold-Start</button>
          <button type="button" class="smcp-chip" data-smcp-fault="reset">Reset</button>
        </div>
      </div>
    </div>
    <span class="smcp-section-label">3. Fire JSON-RPC Request Over Streamable HTTP</span>
    <div class="smcp-chip-row" role="group" aria-label="Send MCP RPC request">
      <button type="button" class="smcp-chip" data-smcp-rpc="init">initialize / server/discover</button>
      <button type="button" class="smcp-chip" data-smcp-rpc="list">tools/list</button>
      <button type="button" class="smcp-chip" data-smcp-rpc="call">tools/call (search)</button>
      <button type="button" class="smcp-chip" data-smcp-rpc="elicit">tools/call (delete_files · Elicitation / MRTR)</button>
    </div>
  </div>
  <div class="smcp-topo">
    <div class="smcp-topo-top">
      <div class="smcp-box">MCP CLIENT / AGENT</div>
      <span class="smcp-arrow">→</span>
      <div class="smcp-box smcp-box--lb">L7 LOAD BALANCER / GATEWAY</div>
    </div>
    <div class="smcp-route-banner" data-smcp-route>—</div>
    <div class="smcp-nodes" data-smcp-nodes></div>
    <div class="smcp-store-bar" data-smcp-store>—</div>
  </div>
  <div class="smcp-metrics">
    <div class="smcp-metric smcp-metric--ink">
      <span class="smcp-metric-k">Spec Mode</span>
      <span class="smcp-metric-v" data-smcp-m="mode">2026-07-28</span>
    </div>
    <div class="smcp-metric">
      <span class="smcp-metric-k">Requests Sent</span>
      <span class="smcp-metric-v" data-smcp-m="reqs">0</span>
    </div>
    <div class="smcp-metric">
      <span class="smcp-metric-k">Success Rate</span>
      <span class="smcp-metric-v" data-smcp-m="rate">—</span>
    </div>
    <div class="smcp-metric">
      <span class="smcp-metric-k">Session Store Ops</span>
      <span class="smcp-metric-v" data-smcp-m="ops">0</span>
    </div>
  </div>
  <div class="smcp-wire-grid">
    <div class="smcp-wire-box">
      <div class="smcp-wire-head"><span>CLIENT → SERVER (WIRE REQUEST)</span><span>POST /mcp</span></div>
      <pre class="smcp-wire-pre" data-smcp-wire-req>// Click any RPC button above to inspect live HTTP headers &amp; JSON-RPC body</pre>
    </div>
    <div class="smcp-wire-box">
      <div class="smcp-wire-head"><span>SERVER → CLIENT (WIRE RESPONSE)</span><span data-smcp-wire-status>IDLE</span></div>
      <pre class="smcp-wire-pre" data-smcp-wire-res>// Live response status, headers &amp; resultType appear here</pre>
    </div>
  </div>
  <p class="smcp-note" data-smcp-note></p>
  <div class="smcp-log" data-smcp-log aria-label="Simulated request log"></div>
  <div class="smcp-lab-foot">
    <span>LAB 01 · VERIFIED AGAINST MCP 2026-07-28 STREAMABLE HTTP SPEC</span>
    <span>TRY: STATEFUL → INITIALIZE → KILL POD A → TOOLS/CALL VS. STATELESS</span>
  </div>
</section>

---

## 1. The Official Topology Shift: Why Sticky Sessions & Shared Session Stores Are Gone

Look closely at the **official MCP topology diagram** published alongside the `2026-07-28` Release Candidate below (compressed here into a crisp `12.9 KB` AVIF). Everything highlighted in amber on the left — the **sticky route** from the load balancer and the **shared session store** underneath every MCP server pod — is completely deleted on the right.

<figure class="fig">
  <img src="/images/stateless-mcp/fig01-official-stateless-topology.avif" alt="Official MCP 2026-07-28 topology diagram comparing Before (2025-11-25) with a sticky load balancer route and shared session store against After (2026-07-28) where any request routes to any of three MCP server instances with no session store" width="1520" height="712" loading="lazy" />
  <figcaption>Official MCP topology comparison (compressed to 12.9 KB AVIF). Left (<code>2025-11-25</code>): sticky routing pins each client to one server instance while all nodes depend on a shared session store. Right (<code>2026-07-28</code>): plain round-robin routing sends any request to any healthy MCP server instance with zero session store. Source: <a href="https://blog.modelcontextprotocol.io/posts/2026-07-28-release-candidate/">Model Context Protocol Official Blog (2026-07-28 RC)</a>.</figcaption>
</figure>

Two foundational SEPs work together to collapse that architecture into plain HTTP:

1. **Retiring the `initialize` / `notifications/initialized` handshake ([SEP-2575](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2575)):** Previously, protocol version, client identity, and client capabilities were negotiated once at connection open and remembered in server memory. Now, **every request carries them inline inside `params._meta`** (`io.modelcontextprotocol/protocolVersion`, `io.modelcontextprotocol/clientCapabilities`, and `io.modelcontextprotocol/clientInfo`). Servers also echo `io.modelcontextprotocol/serverInfo` in response `_meta`.
   - If a client *wants* to inspect a server's supported versions and capabilities up front, it can call the new required **`server/discover`** RPC — but it is **optional** on Streamable HTTP. A client can jump straight into `tools/call` on packet #1!
   - If the requested version isn't supported, the server returns HTTP `400 Bad Request` with `UnsupportedProtocolVersionError` (JSON-RPC code **`-32022`**) listing its `supported` versions so the client can immediately retry.
   - `ping`, `logging/setLevel`, `notifications/roots/list_changed`, and SSE stream resumability (`Last-Event-ID`) are all removed; per-request log verbosity now travels in `_meta["io.modelcontextprotocol/logLevel"]`.
2. **Retiring `Mcp-Session-Id` and protocol-level sessions ([SEP-2567](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2567)):** The `Mcp-Session-Id` header is gone, and list endpoints (`tools/list`, `resources/list`, `prompts/list`) no longer vary per transport connection. Any server pod, container, Lambda function, or Cloudflare Worker isolate can serve any call independently.

### Before vs. After on the Wire (Exact Official Payload Diff)

Look at what calling a single `search` tool took before versus now:

**Before (`2025-11-25` — Two round trips + sticky `Mcp-Session-Id`):**

```http
# Round trip 1: Mandatory initialize handshake
POST /mcp HTTP/1.1
Content-Type: application/json

{"jsonrpc":"2.0","id":1,"method":"initialize",
 "params":{"protocolVersion":"2025-11-25","capabilities":{},
           "clientInfo":{"name":"my-app","version":"1.0"}}}

# Round trip 2: Every subsequent call must carry Mcp-Session-Id to the pinned server
POST /mcp HTTP/1.1
Mcp-Session-Id: 1868a90c-3a3f-4f5b
Content-Type: application/json

{"jsonrpc":"2.0","id":2,"method":"tools/call",
 "params":{"name":"search","arguments":{"q":"otters"}}}
```

**After (`2026-07-28` — One self-contained HTTP request, runnable on any pod):**

```http
POST /mcp HTTP/1.1
MCP-Protocol-Version: 2026-07-28
Mcp-Method: tools/call
Mcp-Name: search
Content-Type: application/json

{"jsonrpc":"2.0","id":1,"method":"tools/call",
 "params":{"name":"search","arguments":{"q":"otters"},
           "_meta":{"io.modelcontextprotocol/protocolVersion":"2026-07-28",
                    "io.modelcontextprotocol/clientInfo":{"name":"my-app","version":"1.0"},
                    "io.modelcontextprotocol/clientCapabilities":{}}}}
```

Notice what disappeared: zero handshake latency on cold starts, zero `Mcp-Session-Id`, zero Redis lookups just to check whether a connection is alive.

---

## 2. "Stateless Protocol, Stateful Applications": The Explicit Handle Pattern

The first question almost every engineer asks when hearing "Stateless MCP" is:

> *"Wait — my MCP server controls a headless browser, edits a shopping basket, or runs a multi-step SQL transaction. If sessions are gone, how do I keep state across tool calls?"*

The official specification's answer is disarmingly simple — and follows the exact lesson REST and HTTP APIs learned twenty years ago: **separate protocol state from application state using Explicit Server-Minted Handles.**

<figure class="fig">
  <img src="/images/stateless-mcp/fig02-official-handle-pattern.avif" alt="Official MCP Explicit Handle Pattern sequence diagram showing Model calling create_basket(), MCP server returning basket_id b_123, and Model passing basket_id b_123 back as an ordinary argument to add_item" width="1280" height="722" loading="lazy" />
  <figcaption>Official Explicit Handle Pattern sequence diagram (compressed to 8.3 KB AVIF). Instead of hiding state inside a transport session, the server mints an explicit handle (<code>"b_123"</code>) stored in your application backend, and the model passes it back as a normal tool argument. Source: <a href="https://blog.modelcontextprotocol.io/posts/2026-07-28-release-candidate/">Model Context Protocol Official Blog (2026-07-28 RC)</a>.</figcaption>
</figure>

As the MCP lead maintainers emphasized in both the RC and Final posts, this pattern isn't a compromise — **it is actually *more powerful* than hidden transport session state**:

- **The LLM can actually see the state handle:** When state lived invisibly inside `Mcp-Session-Id`, a model couldn't easily compare two shopping carts, hold two browser tabs simultaneously, or pass a resource created by Server A into a workflow on Server B.
- **Explicit handles make composition trivial:** With `basket_id: "b_123"` or `browser_id: "tab_9"` visible in tool arguments, the model can reason over multiple handles, hand them off across steps, and recover cleanly even if a pod restarts mid-conversation (because your app stores `"b_123"` in Postgres, DynamoDB, or Durable Objects — not in a single container's RAM).

---

## 3. How Mid-Call User Prompts Work Without Persistent Connections: Multi Round-Trip Requests (MRTR)

There was one genuinely hard problem in making MCP stateless: **what happens when a tool needs something from the user halfway through execution?**

Imagine an agent calling `delete_files` or provisioning a paid cloud database. Before executing, the MCP server wants to ask the user: *"Delete 3 files?"* or *"This project costs \$25/month — confirm?"*.

In `2025-11-25`, the server held the HTTP SSE response stream open and sent a reverse JSON-RPC request (`elicitation/create`, `sampling/createMessage`, or `roots/list`) *back* to the client. That design broke completely on serverless runtimes (which time out idle sockets) and caused instant failures whenever a pod restarted while the user paused for 30 seconds to think.

MCP `2026-07-28` solves this cleanly with two SEPs:

1. **Active-request scoping ([SEP-2260](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2260)):** Servers may *only* ask the client for input while actively processing a client request — never out of thin air. Every prompt traces directly back to an action the user or agent initiated.
2. **Multi Round-Trip Requests / MRTR ([SEP-2322](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2322)):** Servers no longer initiate reverse JSON-RPC requests at all. Instead, **every MCP result now includes a required `resultType` field**:
   - `"complete"` — normal finished result.
   - `"input_required"` — an `InputRequiredResult` carrying `inputRequests` (the prompt schema) and an opaque `requestState` token (for example, base64-encoded or signed checkpoint data). The HTTP response ends cleanly!

<figure class="mfig-fig">
  <figcaption>
    <div class="mfig-tag">FIG 03 // MULTI ROUND-TRIP REQUESTS (MRTR)</div>
    <div class="mfig-fig-title">Why Mid-Call Confirmations No Longer Need Held-Open SSE Streams</div>
    <p class="mfig-fig-sub">Trip 1 closes cleanly on Pod A with an opaque requestState; after the user confirms locally, Trip 2 can land on Pod B and finish with resultType: "complete".</p>
  </figcaption>
  <div class="mfig-scroll">
    <svg class="mfig-svg" viewBox="0 0 760 404" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Comparison between 2025-11-25 persistent SSE elicitation and 2026-07-28 stateless MRTR two-round-trip flow">
      <rect x="1" y="1" width="758" height="402" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.7"/>
      <text x="24" y="28" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="DejaVu Sans, Inter, sans-serif">BEFORE (2025-11-25) — SERVER HOLDS SSE STREAM OPEN WHILE USER THINKS</text>
      <rect x="24" y="42" width="128" height="68" fill="#E8E7E1" stroke="#8F8E88" stroke-width="0.8"/>
      <text x="88" y="80" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1C1C1A" font-family="DejaVu Sans, Inter, sans-serif">Client / Host</text>
      <rect x="608" y="42" width="128" height="68" fill="#E8E7E1" stroke="#8F8E88" stroke-width="0.8"/>
      <text x="672" y="80" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1C1C1A" font-family="DejaVu Sans, Inter, sans-serif">Pod A (Pinned)</text>
      <line x1="152" y1="60" x2="600" y2="60" stroke="#4A4944" stroke-width="1.0"/>
      <polygon points="600,56 607,60 600,64" fill="#4A4944"/>
      <text x="380" y="54" text-anchor="middle" font-size="9.5" font-weight="600" fill="#4A4944" font-family="DejaVu Sans, Inter, sans-serif">1. POST tools/call (SSE stream stays open)</text>
      <line x1="608" y1="90" x2="160" y2="90" stroke="#65645E" stroke-width="1.0" stroke-dasharray="4 3"/>
      <polygon points="160,86 153,90 160,94" fill="#65645E"/>
      <text x="380" y="84" text-anchor="middle" font-size="9.5" font-weight="600" fill="#65645E" font-family="DejaVu Sans, Inter, sans-serif">2. Server pushes elicitation/create over SSE</text>
      <rect x="190" y="118" width="380" height="22" fill="#E8E7E1" stroke="#B0AFA9" stroke-width="0.7" stroke-dasharray="3 2"/>
      <text x="380" y="133" text-anchor="middle" font-size="9.5" font-weight="600" fill="#4A4944" font-family="DejaVu Sans, Inter, sans-serif">Pod restarts or LB shifts → stream drops &amp; call fails</text>
      <line x1="24" y1="154" x2="736" y2="154" stroke="#DEDDD6" stroke-width="0.8"/>
      <text x="24" y="176" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#1C1C1A" font-family="DejaVu Sans, Inter, sans-serif">AFTER (2026-07-28) — MULTI ROUND-TRIP REQUESTS (MRTR · SEP-2322)</text>
      <rect x="24" y="192" width="128" height="162" fill="#1C1C1A"/>
      <text x="88" y="276" text-anchor="middle" font-size="12" font-weight="700" fill="#F0EFEB" font-family="DejaVu Sans, Inter, sans-serif">Client / Host</text>
      <rect x="608" y="192" width="128" height="58" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1.0"/>
      <text x="672" y="225" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1C1C1A" font-family="DejaVu Sans, Inter, sans-serif">Pod A (Any)</text>
      <line x1="152" y1="208" x2="600" y2="208" stroke="#1C1C1A" stroke-width="1.1"/>
      <polygon points="600,204 607,208 600,212" fill="#1C1C1A"/>
      <text x="380" y="202" text-anchor="middle" font-size="9.5" font-weight="700" fill="#1C1C1A" font-family="DejaVu Sans, Inter, sans-serif">TRIP 1 · POST tools/call</text>
      <line x1="608" y1="236" x2="160" y2="236" stroke="#1C1C1A" stroke-width="1.1"/>
      <polygon points="160,232 153,236 160,240" fill="#1C1C1A"/>
      <text x="380" y="230" text-anchor="middle" font-size="9.5" font-weight="600" fill="#4A4944" font-family="DejaVu Sans Mono, monospace">200 OK · resultType: input_required + requestState</text>
      <rect x="172" y="261" width="564" height="24" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="0.7" stroke-dasharray="3 3"/>
      <text x="454" y="277" text-anchor="middle" font-size="9.5" font-weight="700" fill="#1C1C1A" font-family="DejaVu Sans, Inter, sans-serif">HTTP closes cleanly · User answers prompt locally (zero held sockets)</text>
      <rect x="608" y="296" width="128" height="58" fill="#1C1C1A"/>
      <text x="672" y="329" text-anchor="middle" font-size="11.5" font-weight="700" fill="#F0EFEB" font-family="DejaVu Sans, Inter, sans-serif">Pod B (Any)</text>
      <line x1="152" y1="312" x2="600" y2="312" stroke="#1C1C1A" stroke-width="1.1"/>
      <polygon points="600,308 607,312 600,316" fill="#1C1C1A"/>
      <text x="380" y="306" text-anchor="middle" font-size="9.5" font-weight="700" fill="#1C1C1A" font-family="DejaVu Sans, Inter, sans-serif">TRIP 2 · Retry POST + inputResponses + requestState</text>
      <line x1="608" y1="340" x2="160" y2="340" stroke="#1C1C1A" stroke-width="1.1"/>
      <polygon points="160,336 153,340 160,344" fill="#1C1C1A"/>
      <text x="380" y="334" text-anchor="middle" font-size="9.5" font-weight="700" fill="#1C1C1A" font-family="DejaVu Sans, Inter, sans-serif">200 OK · resultType: complete (Pod B finishes!)</text>
      <line x1="24" y1="370" x2="736" y2="370" stroke="#DEDDD6" stroke-width="0.7"/>
      <text x="24" y="388" font-size="9" font-weight="600" letter-spacing="0.05em" fill="#65645E" font-family="DejaVu Sans, Inter, sans-serif">FIG 03 · MRTR (SEP-2322) + ACTIVE-REQUEST RULE (SEP-2260) · ZERO HELD CONNECTIONS</text>
    </svg>
  </div>
  <div class="mfig-fig-src">MONO EDITORIAL DIAGRAM · SOURCE: MCP 2026-07-28 SPECIFICATION (SEP-2322 &amp; SEP-2260)</div>
</figure>

Here is the exact `InputRequiredResult` payload from the official specification blog:

```json
{
  "resultType": "input_required",
  "inputRequests": {
    "confirm": {
      "type": "elicitation",
      "message": "Delete 3 files?",
      "schema": { "type": "boolean" }
    }
  },
  "requestState": "eyJzdGVwIjoxLCJmaWxlcyI6WyJhIiwiYiIsImMiXX0="
}
```

Once the user clicks **Approve** (whether 2 seconds or 5 minutes later), the client re-issues the exact same `tools/call` POST attaching `inputResponses` and the echoed `requestState`. **Any healthy server instance can pick up Trip 2 and finish the job** — which is why stateless serverless providers like **Supabase** and **Cloudflare Workers** immediately unlocked interactive user confirmations on day zero of `2026-07-28`!

*(Note: Because out-of-band elicitation flows now resolve via client retry, `notifications/elicitation/complete` and `elicitationId` from `2025-11-25` are removed — servers simply encode their own correlation token inside `requestState`.)*

---

## 4. Speaking Native HTTP: Header Routing, Caching & OpenTelemetry Tracing

Making MCP stateless isn't just about deleting sessions — it's about making MCP behave like a **first-class HTTP citizen** that works out of the box with NGINX, Envoy, Cloudflare, Kong, AWS ALB, and OpenTelemetry. Three SEPs complete the picture:

### 4.1 Header-Based Routing Without Deep Packet Inspection ([SEP-2243](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2243))

Previously, every MCP call hit `POST /mcp` with opaque JSON inside. If your API gateway wanted to rate-limit `delete_database` more strictly than `get_weather`, or route `search` to a dedicated pool, it had to parse every JSON body (expensive DPI).

In `2026-07-28`, Streamable HTTP **requires** mirroring key routing fields into HTTP headers:

| HTTP Header | Mirrored From JSON Body | Required For |
| :--- | :--- | :--- |
| `MCP-Protocol-Version` | `params._meta["io.modelcontextprotocol/protocolVersion"]` | All POST requests |
| `Mcp-Method` | `method` (e.g., `tools/call`, `tools/list`, `server/discover`) | All POST requests |
| `Mcp-Name` | `params.name` or `params.uri` (Base64-sentinel encoded if non-ASCII) | `tools/call`, `resources/read`, `prompts/get` |
| `Mcp-Param-{name}` | Primitive tool argument annotated with `x-mcp-header` in `inputSchema` | Optional (server opt-in; clients MUST mirror when declared) |

**Critical security invariant:** The JSON body remains the source of truth. If a malicious or buggy client sends `Mcp-Name: get_weather` in the HTTP header while the JSON body calls `delete_database`, the server **MUST reject the request with HTTP `400 Bad Request` and JSON-RPC error code `-32020` (`HeaderMismatchError`)**.

### 4.2 Cacheable List Results & Prompt-Cache Stability ([SEP-2549](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2549))

Every result returned by `server/discover`, `tools/list`, `prompts/list`, `resources/list`, `resources/read`, and `resources/templates/list` now implements `CacheableResult` with two required fields modeled on HTTP `Cache-Control`:

- **`ttlMs`**: Freshness duration in milliseconds so clients stop hammering `tools/list` on every turn.
- **`cacheScope`**: `"public"` (safe for shared intermediaries/CDNs across users) or `"private"` (user-specific only).

Even smarter for AI engineering: **servers SHOULD return `tools/list` in a deterministic order**. Why does that matter? Because LLM providers (Anthropic, OpenAI, Google) hash the system prompt + tool definitions prefix for **prompt caching**. Shuffling tool order across reconnects busts your LLM prompt cache and drives up token costs — deterministic ordering + `ttlMs` keeps those upstream prompt caches warm!

### 4.3 Standardized W3C Trace Context in `_meta` ([SEP-414](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/414))

The spec locks down the exact `_meta` keys **`traceparent`**, **`tracestate`**, and **`baggage`** per W3C Trace Context. Now a single distributed trace starting in your agent host flows cleanly through the MCP client SDK, your API gateway, the stateless MCP server, and downstream databases — rendering as one unified span tree in OpenTelemetry backends like Honeycomb, Jaeger, or Grafana Tempo.

<figure class="mfig-fig">
  <figcaption>
    <div class="mfig-tag">FIG 04 // SELF-CONTAINED PACKET ANATOMY</div>
    <div class="mfig-fig-title">Three Layers Inside Every 2026-07-28 Stateless MCP Exchange</div>
    <p class="mfig-fig-sub">HTTP headers drive L7 routing and WAF rules; JSON-RPC _meta carries identity, capabilities, and W3C tracing; responses carry resultType and cache contracts.</p>
  </figcaption>
  <div class="mfig-scroll">
    <svg class="mfig-svg" viewBox="0 0 760 330" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Three-layer anatomy of a 2026-07-28 stateless MCP HTTP request and response">
      <rect x="1" y="1" width="758" height="328" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.7"/>
      <text x="24" y="30" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="DejaVu Sans, Inter, sans-serif">ANATOMY OF ONE SELF-CONTAINED STATELESS MCP HTTP REQUEST &amp; RESPONSE (2026-07-28)</text>
      <rect x="24" y="48" width="218" height="232" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="36" y="70" font-size="9" font-weight="700" fill="#65645E" font-family="DejaVu Sans, Inter, sans-serif">01 · HTTP HEADERS (SEP-2243)</text>
      <text x="36" y="92" font-size="13" font-weight="700" fill="#1C1C1A" font-family="DejaVu Sans, Inter, sans-serif">Gateway Routing Layer</text>
      <text x="36" y="110" font-size="9.5" fill="#4A4944" font-family="DejaVu Sans, Inter, sans-serif">Read by LB / WAF / Rate-Limiter</text>
      <line x1="36" y1="124" x2="230" y2="124" stroke="#DEDDD6" stroke-width="0.7"/>
      <text x="36" y="146" font-size="9.5" font-weight="700" fill="#1C1C1A" font-family="DejaVu Sans Mono, monospace">MCP-Protocol-Version</text>
      <text x="36" y="162" font-size="9" fill="#65645E" font-family="DejaVu Sans Mono, monospace">  2026-07-28</text>
      <text x="36" y="184" font-size="9.5" font-weight="700" fill="#1C1C1A" font-family="DejaVu Sans Mono, monospace">Mcp-Method: tools/call</text>
      <text x="36" y="204" font-size="9.5" font-weight="700" fill="#1C1C1A" font-family="DejaVu Sans Mono, monospace">Mcp-Name: search</text>
      <text x="36" y="224" font-size="9" fill="#4A4944" font-family="DejaVu Sans Mono, monospace">Mcp-Param-*: x-mcp-header</text>
      <line x1="36" y1="244" x2="230" y2="244" stroke="#DEDDD6" stroke-width="0.7" stroke-dasharray="3 2"/>
      <text x="36" y="264" font-size="9" font-weight="700" fill="#1C1C1A" font-family="DejaVu Sans, Inter, sans-serif">Mismatch → 400 + -32020</text>
      <line x1="242" y1="164" x2="264" y2="164" stroke="#1C1C1A" stroke-width="1.1"/>
      <polygon points="264,160 271,164 264,168" fill="#1C1C1A"/>
      <rect x="271" y="48" width="218" height="232" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="283" y="70" font-size="9" font-weight="700" fill="#4A4944" font-family="DejaVu Sans, Inter, sans-serif">02 · JSON-RPC + _META (SEP-2575)</text>
      <text x="283" y="92" font-size="13" font-weight="700" fill="#1C1C1A" font-family="DejaVu Sans, Inter, sans-serif">Self-Describing Body</text>
      <text x="283" y="110" font-size="9.5" fill="#4A4944" font-family="DejaVu Sans, Inter, sans-serif">Source of truth · zero handshake</text>
      <line x1="283" y1="124" x2="477" y2="124" stroke="#B0AFA9" stroke-width="0.7"/>
      <text x="283" y="146" font-size="8.8" font-weight="700" fill="#1C1C1A" font-family="DejaVu Sans Mono, monospace">_meta.io.modelcontextprotocol/</text>
      <text x="283" y="166" font-size="9.5" fill="#1C1C1A" font-family="DejaVu Sans Mono, monospace">• protocolVersion</text>
      <text x="283" y="185" font-size="9.5" fill="#1C1C1A" font-family="DejaVu Sans Mono, monospace">• clientInfo</text>
      <text x="283" y="204" font-size="9.5" fill="#1C1C1A" font-family="DejaVu Sans Mono, monospace">• clientCapabilities</text>
      <text x="283" y="223" font-size="9.5" fill="#4A4944" font-family="DejaVu Sans Mono, monospace">• traceparent / baggage</text>
      <line x1="283" y1="244" x2="477" y2="244" stroke="#B0AFA9" stroke-width="0.7" stroke-dasharray="3 2"/>
      <text x="283" y="264" font-size="9" font-weight="700" fill="#1C1C1A" font-family="DejaVu Sans, Inter, sans-serif">W3C Trace Context (SEP-414)</text>
      <line x1="489" y1="164" x2="511" y2="164" stroke="#1C1C1A" stroke-width="1.1"/>
      <polygon points="511,160 518,164 511,168" fill="#1C1C1A"/>
      <rect x="518" y="48" width="218" height="232" fill="#1C1C1A"/>
      <text x="530" y="70" font-size="9" font-weight="700" fill="#8F8E88" font-family="DejaVu Sans, Inter, sans-serif">03 · RESPONSE (SEP-2322 / 2549)</text>
      <text x="530" y="92" font-size="13" font-weight="700" fill="#F0EFEB" font-family="DejaVu Sans, Inter, sans-serif">Cacheable Contract</text>
      <text x="530" y="110" font-size="9.5" fill="#C9C7BD" font-family="DejaVu Sans, Inter, sans-serif">Deterministic list &amp; MRTR state</text>
      <line x1="530" y1="124" x2="724" y2="124" stroke="#4A4944" stroke-width="0.7"/>
      <text x="530" y="146" font-size="9.5" font-weight="700" fill="#F0EFEB" font-family="DejaVu Sans Mono, monospace">resultType:</text>
      <text x="530" y="163" font-size="8.8" fill="#DCDAD2" font-family="DejaVu Sans Mono, monospace">"complete" | "input_required"</text>
      <text x="530" y="185" font-size="9.5" font-weight="700" fill="#F0EFEB" font-family="DejaVu Sans Mono, monospace">ttlMs: 300000</text>
      <text x="530" y="205" font-size="9" font-weight="700" fill="#F0EFEB" font-family="DejaVu Sans Mono, monospace">cacheScope: "public"|"private"</text>
      <text x="530" y="225" font-size="9" fill="#B3B0A4" font-family="DejaVu Sans Mono, monospace">_meta: serverInfo</text>
      <line x1="530" y1="244" x2="724" y2="244" stroke="#4A4944" stroke-width="0.7" stroke-dasharray="3 2"/>
      <text x="530" y="264" font-size="9" font-weight="700" fill="#F0EFEB" font-family="DejaVu Sans, Inter, sans-serif">Protects LLM prompt caches</text>
      <line x1="24" y1="296" x2="736" y2="296" stroke="#DEDDD6" stroke-width="0.7"/>
      <text x="24" y="314" font-size="9" font-weight="600" letter-spacing="0.05em" fill="#65645E" font-family="DejaVu Sans, Inter, sans-serif">FIG 04 · EVERY PACKET CARRIES ROUTING, IDENTITY, CAPABILITIES, TRACING &amp; CACHE METADATA</text>
    </svg>
  </div>
  <div class="mfig-fig-src">MONO EDITORIAL DIAGRAM · SOURCE: MCP 2026-07-28 STREAMABLE HTTP &amp; LIFECYCLE SPECS</div>
</figure>

---

## 5. Beyond the Core: Extensions, `subscriptions/listen`, Auth Hardening & Deprecations

The `2026-07-28` release does not just rip out sessions; it establishes a clean governance and extensibility model so future updates won't force another breaking transport rewrite:

- **First-Class Extensions Framework ([SEP-2133](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2133)):** Optional capabilities use reverse-DNS IDs negotiated inside `capabilities.extensions`, version independently, and live in dedicated `ext-*` repos:
  - **Tasks (`io.modelcontextprotocol/tasks`, [SEP-2663](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2663)):** Graduated from experimental core into an official extension (contributed with AWS). Servers can return a task handle unsolicited on `tools/call`; clients poll `tasks/get`, supply additional input via `tasks/update`, or cancel via `tasks/cancel`. `tasks/list` is removed because it cannot be safely scoped without sessions.
  - **MCP Apps (`io.modelcontextprotocol/ui`, [SEP-1865](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/1865)):** Servers ship interactive HTML UIs rendered in sandboxed host iframes (`text/html;profile=mcp-app`) that talk back to the host over the same audited JSON-RPC protocol.
  - **Enterprise Managed Authorization (EMA)** joins as an official extension for enterprise identity integration.
- **Replacing HTTP `GET` SSE with `subscriptions/listen` (`SEP-2575`):** The legacy HTTP `GET` endpoint and `resources/subscribe`/`unsubscribe` are replaced by a single opt-in `POST` `subscriptions/listen` response stream. Clients explicitly opt into `toolsListChanged`, `promptsListChanged`, `resourcesListChanged`, or `resourceSubscriptions` (tagged with `io.modelcontextprotocol/subscriptionId`), while request-scoped `notifications/progress` continues to flow strictly on that request's own SSE response stream (and closing that stream cleanly cancels the request — no `notifications/cancelled` POST needed on HTTP!).
- **Authorization Hardening:** Clients must validate the `iss` parameter per **RFC 9207** (`SEP-2468`) to prevent authorization-server mix-up attacks, declare `application_type` during DCR so CLI/desktop `localhost` redirects stop failing (`SEP-837`), bind credentials strictly to their issuing server (`SEP-2352`), and prepare for the formal shift from **Dynamic Client Registration (DCR)** (now deprecated) to **Client ID Metadata Documents (CIMD)**.
- **Full JSON Schema 2020-12 & Standardized Error Codes:** Tool `inputSchema` and `outputSchema` now support full JSON Schema 2020-12 (`oneOf`, `anyOf`, `allOf`, conditionals, `$ref`/`$defs` — with mandatory no-external-fetch and depth bounds, `SEP-2106`), and `structuredContent` can be *any* JSON value. Missing resource errors switch from custom `-32002` to standard JSON-RPC `-32602` (`Invalid Params`, `SEP-2164`), and MCP reserves `-32020..-32099` (`HeaderMismatch -32020`, `MissingRequiredClientCapability -32021`, `UnsupportedProtocolVersion -32022`).
- **12-Month Formal Deprecation Policy (`SEP-2596` & `SEP-2577`):** Every feature follows `Active → Deprecated (≥12 months) → Removed`. **`Roots`**, **`Sampling`**, **`Logging`**, the legacy **`HTTP+SSE` transport**, and **`DCR`** are formally deprecated (they still work for at least a year, but new implementations should not adopt them):

| Deprecated Feature | Recommended Replacement in `2026-07-28` |
| :--- | :--- |
| **Roots** | Pass paths/URIs via tool parameters, resource URIs, or server config |
| **Sampling** | Call LLM provider APIs directly from the server |
| **Logging** | `stderr` for stdio transports; **OpenTelemetry** (`SEP-414`) for structured observability |
| **Legacy `HTTP+SSE` (2024-11-05)** | **Streamable HTTP** (`POST /mcp`) |
| **OAuth DCR (RFC 7591)** | **Client ID Metadata Documents (CIMD)** |

---

## 6. Interactive Migration & Architecture Workbench

Not sure how a specific feature from your existing MCP server maps onto the new stateless model? Click through the 7 production scenarios in **Interactive Lab 02** to inspect the exact architectural pattern, SEP reference, wire snippet, and migration action.

<section class="smcp-lab" data-smcp-matrix data-lang="en" aria-labelledby="smcp-lab2-title">
  <div class="smcp-lab-head">
    <div>
      <span class="smcp-lab-kicker">LIVE INTERACTIVE LAB // 02 · CAPABILITY &amp; MIGRATION DECISION MATRIX</span>
      <h3 class="smcp-lab-title" id="smcp-lab2-title">How Does Your MCP Pattern Map to Stateless 2026-07-28?</h3>
      <p class="smcp-lab-sub">Pick any real-world workload to compare 2025-11-25 vs. 2026-07-28 and copy verified wire structures.</p>
    </div>
    <span class="smcp-lab-badge">7 PATTERNS · SPEC VERIFIED</span>
  </div>
  <span class="smcp-section-label">Choose a Real-World MCP Scenario</span>
  <div class="smcp-chip-row" role="group" aria-label="Select MCP migration scenario">
    <button type="button" class="smcp-chip" data-smcp-case="tool" aria-pressed="true">01 · Standard Tool Call</button>
    <button type="button" class="smcp-chip" data-smcp-case="handle" aria-pressed="false">02 · Cart / Browser State</button>
    <button type="button" class="smcp-chip" data-smcp-case="mrtr" aria-pressed="false">03 · User Confirmation (MRTR)</button>
    <button type="button" class="smcp-chip" data-smcp-case="tasks" aria-pressed="false">04 · Long-Running Jobs (Tasks)</button>
    <button type="button" class="smcp-chip" data-smcp-case="subs" aria-pressed="false">05 · List Changes &amp; Caching</button>
    <button type="button" class="smcp-chip" data-smcp-case="gateway" aria-pressed="false">06 · WAF / Gateway / OTel</button>
    <button type="button" class="smcp-chip" data-smcp-case="compat" aria-pressed="false">07 · Supporting 2025 Clients</button>
  </div>
  <div class="smcp-verdict-bar">
    <span class="smcp-verdict-main" data-smcp-m-verdict>—</span>
    <span class="smcp-verdict-sep" data-smcp-m-sep>—</span>
  </div>
  <div class="smcp-diff-grid">
    <div class="smcp-diff-card">
      <span class="smcp-diff-tag">BEFORE · 2025-11-25 (STATEFUL)</span>
      <p data-smcp-m-before>—</p>
    </div>
    <div class="smcp-diff-card smcp-diff-card--after">
      <span class="smcp-diff-tag">AFTER · 2026-07-28 (STATELESS)</span>
      <p data-smcp-m-after>—</p>
    </div>
  </div>
  <div class="smcp-wire-box" style="margin-bottom:12px;">
    <div class="smcp-wire-head"><span>VERIFIED 2026-07-28 WIRE EXAMPLE</span><span>SPEC COMPLIANT</span></div>
    <pre class="smcp-wire-pre" data-smcp-m-wire>—</pre>
  </div>
  <p class="smcp-note" data-smcp-m-tip></p>
  <div class="smcp-lab-foot">
    <span>LAB 02 · GROUNDED IN MCP 2026-07-28 CHANGELOG &amp; LIFECYCLE SPEC</span>
    <span>ALL 4 TIER-1 SDKS (TS / PY / GO / C#) READY</span>
  </div>
</section>

---

## 7. Real-World Adoption & Dual-Era Upgrade Checklist

Worried about breaking older `2025-11-25` clients on day one? The specification explicitly defines **Dual-Era** interoperability on the *same* `/mcp` endpoint:

- **Dual-Era Server:** Inspect the incoming request. If it carries modern per-request `_meta` + `MCP-Protocol-Version: 2026-07-28`, serve it **statelessly**. If it opens with a legacy `initialize` RPC, fall back to legacy session semantics for that client.
- **Dual-Era Client:** On Streamable HTTP, try a modern request first; if the server returns `400 Bad Request` *without* a recognized modern error (like `-32022`), fall back to `initialize`. On `stdio`, probe with `server/discover` first.
- **SDK & Cloud Readiness:** All four Tier 1 SDKs (**TypeScript**, **Python**, **Go**, **C#**) ship `2026-07-28` support at GA, with the **Rust SDK** in beta. Production numbers from launch partners already show the impact:
  - **Cloudflare Agents SDK** runs `2026-07-28` MCP servers directly on Workers (with customers like Sentry and Linear adopting day zero).
  - **AWS Bedrock AgentCore** runs stateless MCP servers natively alongside the **Tasks** extension AWS helped contribute.
  - **Manufact Cloud / `mcp-use`** reported that SDK v2's client-server split cut package size by **~83%** and ran **25% faster**, while stateless routing removed fragile session workarounds across thousands of hosted servers.
  - **Honeycomb** noted nearly **20% of all monthly interactive queries** now come from AI agents, and stateless MRTR unlocks safe elicitations at enterprise scale.
  - **Supabase**, **Figma**, **Microsoft Foundry**, **Netlify**, **Google Cloud**, and **FastMCP 4.0** all endorsed stateless HTTP as the milestone that turned MCP into real enterprise infrastructure.

### Practical 6-Step Migration Checklist

1. **Upgrade to a `2026-07-28` Tier 1 SDK** (TypeScript, Python, Go, or C#) and enable Dual-Era mode if you still serve legacy clients.
2. **Delete protocol-level session stores:** Remove `Mcp-Session-Id` middleware and sticky-cookie rules from your load balancer / Ingress.
3. **Move business state to Explicit Handles:** Any cross-call workflow (carts, cursors, sandboxes) should mint an opaque ID stored in your database and accept it as a typed tool parameter.
4. **Add header validation & gateway rules:** Verify `Mcp-Method` and `Mcp-Name` match the JSON body (`-32020` on mismatch), and configure rate limits directly on HTTP headers at your WAF/ALB.
5. **Emit `ttlMs`, `cacheScope`, and deterministic tool order:** Keep client polling minimal and preserve upstream LLM prompt cache hit rates.
6. **Convert mid-call prompts to MRTR (`resultType: "input_required"`)** and long-running background jobs to **`io.modelcontextprotocol/tasks`** — and make sure your reverse proxy sets `X-Accel-Buffering: no` for any request-scoped SSE or `subscriptions/listen` stream.

---

## Closing Takeaway

For its first 18 months, MCP proved that AI agents desperately needed a universal tool protocol — but its stateful, session-pinned transport fought against everything modern cloud infrastructure is good at. By removing `initialize` handshakes and `Mcp-Session-Id`, turning mid-call user confirmations into stateless MRTR round trips, exposing `Mcp-Method` and `Mcp-Name` to ordinary L7 load balancers, and making tool catalogs cacheable, **MCP `2026-07-28` finally works like the rest of the web**: stateless at the transport layer, explicitly stateful at the application layer, and effortlessly scalable from a single laptop to global edge Workers.

<p class="mfig-source-note"><span class="mfig-source-label">DEEP READING // MCP CLIENT ARCHITECTURE</span> <a href="/blog/2026/12-dynamic-tool-loading-agents/">Dynamic Tool Loading for High-Efficiency Context and KV Cache</a> — How to pair MCP Client Best Practices (<code>2026-07-28</code>) and Progressive Disclosure with a frozen 3-meta-tool (<code>search_tools</code> + <code>get_tool_details</code> + <code>call_tool</code>) pattern that preserves KV Cache across OpenAI, Anthropic, vLLM, and SGLang.</p>

<p class="mfig-source-note"><span class="mfig-source-label">VERIFIED CANONICAL LINKS</span> <a href="https://blog.modelcontextprotocol.io/posts/2026-07-28/">Official Blog: The 2026-07-28 Specification</a> · <a href="https://blog.modelcontextprotocol.io/posts/2026-07-28-release-candidate/">Official Blog: 2026-07-28 Release Candidate (with Official Topology Diagrams)</a> · <a href="https://blog.modelcontextprotocol.io/posts/2025-12-19-mcp-transport-future/">Official Blog: The Future of MCP Transports</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28">MCP 2026-07-28 Specification</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/changelog">2026-07-28 Full Changelog</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http">Streamable HTTP Transport Spec</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/basic/lifecycle">Versioning &amp; Dual-Era Compatibility</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2575">SEP-2575 (Stateless Core)</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2567">SEP-2567 (Remove Sessions)</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2322">SEP-2322 (MRTR)</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2243">SEP-2243 (Header Routing)</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2549">SEP-2549 (Cacheable Lists)</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2663">SEP-2663 (Tasks Extension)</a></p>

<script defer src="/js/stateless-mcp-demo.js"></script>
