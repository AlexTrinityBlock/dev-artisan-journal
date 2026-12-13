---
title: "MCP Tasks Extension (SEP-2663) Deep Dive: Asynchronous, Server-Directed Execution for Model Context Protocol"
description: "An engineering deep dive into the official MCP Tasks Extension (io.modelcontextprotocol/tasks, SEP-2663): why Tasks moved out of core MCP, per-request capability opt-in, CreateTaskResult and the 5-state lifecycle, tasks/get, tasks/update, tasks/cancel, Streamable HTTP routing, and @modelcontextprotocol/ext-tasks."
pubDate: 2026-12-12T20:39:11+01:00
category: "AI"
tags: ["MCP", "Model Context Protocol", "SEP-2663", "AI Agents", "JSON-RPC", "Async Execution", "TypeScript"]
keywords: ["MCP Tasks Extension", "SEP-2663", "io.modelcontextprotocol/tasks", "Model Context Protocol", "CreateTaskResult", "tasks/get tasks/update tasks/cancel", "MCP Async Tool Execution", "@modelcontextprotocol/ext-tasks", "Streamable HTTP Mcp-Name", "MCP Elicitation"]
featured: false
author: "Alex.Hsiao"
readTime: "10 min read"
cardImage: ./cover.webp
cardImageAlt: "Editorial cover for MCP Tasks Extension (SEP-2663) featuring the Model Context Protocol mark, lifecycle state diagram, and ext-tasks architecture"
---

# MCP Tasks Extension (SEP-2663) Deep Dive: Asynchronous, Server-Directed Execution for Model Context Protocol

Standard Model Context Protocol (MCP) `tools/call` requests assume a synchronous request-response window: the client opens a call, waits for the server to finish, and receives a `CallToolResult`. That assumption breaks down as soon as an AI agent invokes a multi-minute CI/CD pipeline, a data-warehouse export, a batch inference job, or a human-in-the-loop approval workflow. **SEP-2663 (Tasks Extension, `io.modelcontextprotocol/tasks`)**—authored by Luca Chang and Caitie McCaffrey on behalf of the Agents Working Group—solves this by standardizing a **"call-now, fetch-later"** execution model as an official MCP extension.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/modelcontextprotocol/ext-tasks" target="_blank" rel="noopener noreferrer">modelcontextprotocol/ext-tasks (GitHub)</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2663" target="_blank" rel="noopener noreferrer">SEP-2663: Tasks Extension (PR #2663)</a> · <a href="https://modelcontextprotocol.io/extensions/tasks/overview" target="_blank" rel="noopener noreferrer">MCP Tasks Extension Overview</a> · <a href="https://modelcontextprotocol.github.io/ext-tasks/typescript/" target="_blank" rel="noopener noreferrer">@modelcontextprotocol/ext-tasks TypeScript Guide</a> · <a href="https://modelcontextprotocol.github.io/ext-tasks/typescript/getting-started.html" target="_blank" rel="noopener noreferrer">Call Your First Task-Enabled Tool (TypeScript)</a></p>

---

## 1. Why SEP-2663 Decoupled Tasks from Core MCP

MCP first introduced an experimental `tasks` feature in the `2025-11-25` specification, before the protocol's formal extension mechanism existed. Production implementations quickly surfaced four structural problems that SEP-2663 was designed to eliminate in the `2026-07-28` extension snapshot:

| Problem in `2025-11-25` Experimental Tasks | Root Cause | How SEP-2663 Fixes It (`io.modelcontextprotocol/tasks`) |
| :--- | :--- | :--- |
| **Fragile `tools/list` warmup handshake** | Clients had to inspect `execution.taskSupport` via `tools/list` before deciding whether to attach a `task` parameter to `tools/call`. | **Server-directed creation:** Clients simply declare `io.modelcontextprotocol/tasks` in per-request capabilities; the server decides per call whether to return a task. |
| **Blocking `tasks/result` SSE trap** | Clients observing `input_required` had to call `tasks/result` prematurely to hold open an SSE stream for server-to-client elicitation or sampling. | **Consolidated non-blocking lifecycle:** Removes `tasks/result` entirely. Clients poll `tasks/get` and send answers via `tasks/update` (aligned with SEP-2260 & SEP-2322). |
| **Unscoped `tasks/list` leakage risk** | Without sessions (removed by SEP-2567), servers had no universal caller scope for `tasks/list` and risked exposing another caller's task IDs. | **No `tasks/list`:** Removes `tasks/list` completely. Unguessable `taskId` handles act as scoped references checked against server auth on every call. |
| **Client-hosted tasks conflict with SEP-2260** | Client-hosted elicitation/sampling tasks required unsolicited server-to-client polling requests, which SEP-2260 forbids. | **Server-hosted tasks only:** Only `tools/call` (server-hosted) supports task augmentation today; client input flows via `inputRequests` / `tasks/update`. |

Moving Tasks into `io.modelcontextprotocol/tasks` also lets the specification iterate independently of core MCP releases until it achieves broad adoption and is ready for promotion back into core.

<figure class="fig">
  <img src="/images/mcp-tasks-sep-2663/fig01-mcp-ext-tasks-repo.avif" alt="Official modelcontextprotocol/ext-tasks GitHub repository hosting SEP-2663, versioned 2026-07-28 schemas, and the @modelcontextprotocol/ext-tasks TypeScript SDK" width="1200" height="675" loading="lazy" />
  <figcaption>Figure 1 — The official <code>modelcontextprotocol/ext-tasks</code> repository houses SEP-2663, the immutable <code>2026-07-28</code> TypeScript/JSON schemas, and the <code>@modelcontextprotocol/ext-tasks</code> SDK package. Source: <a href="https://github.com/modelcontextprotocol/ext-tasks" target="_blank" rel="noopener noreferrer">modelcontextprotocol/ext-tasks</a>.</figcaption>
</figure>

---

## 2. Per-Request Opt-In and Server-Directed Offloading

In alignment with **SEP-2575 (Make MCP Stateless)**, capability negotiation happens **per request** rather than relying on fragile session-wide state. A client signals support by including `io.modelcontextprotocol/tasks` inside `_meta["io.modelcontextprotocol/clientCapabilities"].extensions`:

```jsonc
{
  "jsonrpc": "2.0",
  "id": 2,
  "method": "tools/call",
  "params": {
    "name": "run_warehouse_export",
    "arguments": { "quarter": "Q4" },
    "_meta": {
      "io.modelcontextprotocol/clientCapabilities": {
        "extensions": {
          "io.modelcontextprotocol/tasks": {}
        }
      }
    }
  }
}
```

Servers advertise support in `server/discover` under `capabilities.extensions["io.modelcontextprotocol/tasks"] = {}`. Once a client includes the capability on a `tools/call` request, **the server is the sole decider**:

- **Fast path:** If the operation finishes immediately, the server returns a standard `CallToolResult` (`resultType: "complete"`).
- **Async path:** If the operation is long-running or requires out-of-band approval, the server returns a `CreateTaskResult` (`resultType: "task"`).
- **Missing capability guard:** A server **MUST NOT** return `CreateTaskResult` if the client omitted `io.modelcontextprotocol/tasks` on that specific request. If the server cannot service the request synchronously, it **MUST** return JSON-RPC error **`-32021` (`Missing Required Client Capability`)** listing `io.modelcontextprotocol/tasks` in `error.data.requiredCapabilities.extensions`.

### `CreateTaskResult` and Polymorphic `resultType`

SEP-2663 builds on **SEP-2322 (Multi Round-Trip Requests)** by adding `"task"` to the `ResultType` discriminator (`"complete" | "input_required" | "task" | string`). `CreateTaskResult` is a flat `Result & Task` object with `resultType: "task"`:

```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "result": {
    "resultType": "task",
    "taskId": "786512e2-9e0d-44bd-8f29-789f820fe840",
    "status": "working",
    "statusMessage": "Exporting Q4 warehouse partitions (0/12)",
    "createdAt": "2026-12-12T10:30:00Z",
    "lastUpdatedAt": "2026-12-12T10:30:00Z",
    "ttlMs": 3600000,
    "pollIntervalMs": 2000
  }
}
```

Key fields on every `Task` object:
- `taskId`: Stable, server-generated identifier with sufficient entropy to prevent enumeration.
- `ttlMs`: Integer milliseconds from `createdAt` (or `null` for unlimited), acting as a retention backstop; may be updated over the task's lifetime.
- `pollIntervalMs`: Optional suggested polling cadence in integer milliseconds; clients **SHOULD** honor it to avoid rate-limiting.

<figure class="fig">
  <img src="/images/mcp-tasks-sep-2663/fig02-mcp-tasks-spec-docs.avif" alt="Official Model Context Protocol Tasks Extension documentation page on modelcontextprotocol.io" width="1200" height="675" loading="lazy" />
  <figcaption>Figure 2 — Official MCP Tasks Extension specification and overview documentation on <code>modelcontextprotocol.io</code>. Source: <a href="https://modelcontextprotocol.io/extensions/tasks/overview" target="_blank" rel="noopener noreferrer">MCP Tasks Extension Overview</a>.</figcaption>
</figure>

---

## 3. The 5-State Lifecycle and `DetailedTask` Variants

Every task transitions through five explicit states (`TaskStatus`). In `tasks/get` responses and `notifications/tasks` push events, the server returns a `DetailedTask` union that inlines status-specific payload fields directly on the task object:

<figure class="mfig">
  <img src="/images/mcp-tasks-sep-2663/fig03-mcp-tasks-lifecycle-en.svg" alt="MCP Tasks 5-state lifecycle diagram showing working, input_required, completed, failed, and cancelled states with transitions" width="960" height="440" loading="lazy" />
  <figcaption>Figure 3 — The five-state MCP Tasks lifecycle: active tasks move between <code>working</code> and <code>input_required</code> via <code>tasks/get</code> and <code>tasks/update</code> before reaching a terminal state (<code>completed</code>, <code>failed</code>, or <code>cancelled</code>).</figcaption>
</figure>

| State | Terminal? | `DetailedTask` Variant & Extra Fields | Behavioral Contract |
| :--- | :--- | :--- | :--- |
| **`working`** | No | `WorkingTask` (base `Task` fields) | Request is actively executing; client continues polling at `pollIntervalMs` or waits for `notifications/tasks`. |
| **`input_required`** | No | `InputRequiredTask` (`inputRequests`) | Server needs client input (e.g., elicitation or sampling). Keys in `inputRequests` **MUST** be unique over the task's lifetime so clients can deduplicate across polls. |
| **`completed`** | Yes | `CompletedTask` (`result`) | Underlying request finished and returned a standard result—including tool results with `isError: true`. |
| **`failed`** | Yes | `FailedTask` (`error`) | Underlying execution encountered a **JSON-RPC protocol error**. **MUST NOT** be used for application-level tool errors (`isError: true`). |
| **`cancelled`** | Yes | `CancelledTask` (base `Task` fields) | Task was cancelled via cooperative `tasks/cancel` before completion. |

Separating `completed` (even when `result.isError === true`) from `failed` (JSON-RPC protocol error) preserves the exact semantics of synchronous `tools/call`: a client wrapping Tasks behind a synchronous `CallToolResult` interface can unwrap `CompletedTask.result` directly without losing tool-level error context.

---

## 4. Core JSON-RPC Methods, Notifications, and Streamable HTTP Routing

The extension defines three request methods (`tasks/get`, `tasks/update`, `tasks/cancel`) and an optional push notification (`notifications/tasks` via `subscriptions/listen`).

<figure class="mfig">
  <img src="/images/mcp-tasks-sep-2663/fig04-mcp-tasks-protocol-flow-en.svg" alt="MCP Tasks end-to-end JSON-RPC sequence diagram covering tools/call opt-in, CreateTaskResult, tasks/get polling, input_required, tasks/update, and completed result" width="960" height="520" loading="lazy" />
  <figcaption>Figure 4 — End-to-end JSON-RPC 2.0 flow: per-request opt-in on <code>tools/call</code>, immediate <code>CreateTaskResult</code>, non-blocking <code>tasks/get</code> polling, mid-flight <code>tasks/update</code> for <code>input_required</code>, and final <code>CompletedTask</code> retrieval.</figcaption>
</figure>

### `tasks/get` (Polling & Result Retrieval)

Clients send `{ "method": "tasks/get", "params": { "taskId": "..." } }`. The server responds with `GetTaskResult` (`resultType: "complete"` merged with `DetailedTask`). If the `taskId` is unknown or has been purged after `ttlMs` elapsed, the server **MUST** return JSON-RPC error `-32602` (`Invalid params`).

### `tasks/update` (Fulfilling `input_required`)

When a client observes `status: "input_required"`, it inspects `inputRequests`, runs the host's normal trust checks (treating surfaced elicitation/sampling payloads identically to direct server-to-client requests), and sends `tasks/update` with `inputResponses` keyed by the exact `inputRequests` identifiers. The server returns an empty acknowledgement (`UpdateTaskResult` with `resultType: "complete"`). Processing is **eventually consistent**: partial responses keep the task in `input_required`, and servers ignore stale or already-answered keys.

### `tasks/cancel` (Cooperative Cancellation)

Clients send `{ "method": "tasks/cancel", "params": { "taskId": "..." } }`—never `notifications/cancelled`. Cancellation is **cooperative and eventually consistent**: the server acknowledges immediately (`CancelTaskResult`), and the client may discard local task state right away, even if the underlying job finishes just before cancellation takes effect.

### Optional Push (`notifications/tasks`) & Streamable HTTP Routing

- **Push subscriptions:** Instead of busy polling, clients may subscribe to `notifications/tasks` for specific `taskIds` via `subscriptions/listen`. Note that `notifications/progress` and `notifications/message` **MUST NOT** be sent on task subscription streams.
- **Stateless load-balancer routing:** Over Streamable HTTP transport, clients **MUST** set the `Mcp-Name` HTTP header to `params.taskId` (alongside `Mcp-Method`) on `tasks/get`, `tasks/update`, and `tasks/cancel`. Transport intermediaries and reverse proxies can route every follow-up request to the exact backend node holding that task's state without needing sticky sessions.

---

## 5. Practical TypeScript Usage (`@modelcontextprotocol/ext-tasks`)

The official `@modelcontextprotocol/ext-tasks` package (`v0.2.3`) intentionally has **no root export**; consumers import specific entry points (`/client`, `/receiver`, `/core`, `/core/v1`, or `/core/v2`) depending on their layer. On the client side, `createTaskSessionFromClient` wraps an MCP `Client` and transparently handles both immediate `CallToolResult` responses and task-backed polling:

```ts
import {
  createTaskSessionFromClient,
  resultFromTaskOutcome,
} from "@modelcontextprotocol/ext-tasks/client";

const session = createTaskSessionFromClient(client, {
  endpointId: "warehouse-mcp-prod", // stable server ID for task recovery
});

try {
  const execution = await session.callTool("run_warehouse_export", {
    quarter: "Q4",
  });
  const { outcome } = await execution.settle();
  const result = resultFromTaskOutcome(outcome);
  console.log(result);
} finally {
  await session.close();
}
```

Because `execution` exposes lifecycle events, cancellation, and handoff, hosts can either `await execution.settle()` for drop-in synchronous ergonomics or persist `taskId` + `endpointId` to survive process restarts.

---

## 6. Comparing Synchronous `tools/call`, MCP Elicitation, and `io.modelcontextprotocol/tasks`

| Dimension | Synchronous `tools/call` | Standalone MCP Elicitation | Tasks Extension (`io.modelcontextprotocol/tasks`) |
| :--- | :--- | :--- | :--- |
| **Connection lifetime** | Single request blocks until completion | Tied to an active parent request/stream (SEP-2260) | Decoupled; survives disconnects via durable `taskId` + `ttlMs` |
| **Execution mode** | Immediate `CallToolResult` | Interactive mid-request user prompt | Server-directed async (`CreateTaskResult` with `resultType: "task"`) |
| **Mid-flight user input** | Not supported after response | Direct `elicitation/create` during open call | Surfaced in `InputRequiredTask.inputRequests`; answered via `tasks/update` |
| **Progress & cancellation** | `notifications/progress` / `notifications/cancelled` | Tied to parent request cancellation | `tasks/get` polling (or `notifications/tasks`) + cooperative `tasks/cancel` |
| **Horizontal scaling** | Any stateless replica | Requires affinity for active request stream | `Mcp-Name: <taskId>` header routes follow-ups to state owner |

For teams building durable AI agents, SEP-2663 closes the biggest operational gap in MCP: short tool calls stay fast and synchronous, while expensive or approval-gated work transitions cleanly into an explicit, recoverable state machine.

<p class="mfig-source-note"><span class="mfig-source-label">REFERENCES</span> <a href="https://github.com/modelcontextprotocol/ext-tasks" target="_blank" rel="noopener noreferrer">modelcontextprotocol/ext-tasks (GitHub)</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2663" target="_blank" rel="noopener noreferrer">SEP-2663: Tasks Extension (PR #2663)</a> · <a href="https://modelcontextprotocol.io/extensions/tasks/overview" target="_blank" rel="noopener noreferrer">MCP Tasks Extension Overview</a> · <a href="https://modelcontextprotocol.github.io/ext-tasks/typescript/" target="_blank" rel="noopener noreferrer">@modelcontextprotocol/ext-tasks TypeScript Guide</a> · <a href="https://modelcontextprotocol.github.io/ext-tasks/typescript/getting-started.html" target="_blank" rel="noopener noreferrer">Call Your First Task-Enabled Tool (TypeScript)</a></p>
