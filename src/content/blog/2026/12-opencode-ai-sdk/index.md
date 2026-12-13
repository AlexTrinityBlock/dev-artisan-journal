---
title: "Driving OpenCode from Code: Inside @opencode-ai/sdk and Its In-Memory V2 Evolution"
description: "An accessible deep dive into @opencode-ai/sdk (v1.19.6) and its V2 successor @opencode/sdk (v2.5.1): how OpenCode goes from a terminal UI to a programmable TypeScript engine, from child-process HTTP servers to zero-hop in-memory routing, sessions, SSE streams, worktrees, and Cloudflare Durable Objects."
pubDate: 2026-12-10T16:14:00+01:00
category: "AI Engineering"
tags: ["opencode", "typescript", "ai-agents", "sdk", "sse", "cloudflare-workers"]
keywords: ["OpenCode SDK", "@opencode-ai/sdk", "@opencode/sdk V2", "TypeScript AI SDK", "SSE Event Streaming", "Cloudflare Durable Objects", "Git Worktree Isolation", "AI Coding Agents", "AI Engineer", "Agentic AI"]
featured: false
author: "Alex Trinity"
readTime: "8 min read"
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover illustrating @opencode-ai/sdk and @opencode/sdk: programmable TypeScript control over OpenCode sessions, SSE event streams, and in-memory V2 architecture"
---

# Driving OpenCode from Code: Inside `@opencode-ai/sdk` and Its In-Memory V2 Evolution

When you open **OpenCode** in your terminal, you are sitting in the driver's seat: you type a prompt, watch the coding agent inspect files, approve edits, and read the answer yourself. That interactive loop is great when a human is at the keyboard—but what if you want a **GitHub Actions workflow**, a **Slack bot**, a **custom IDE extension**, or an **automated refactoring script** to drive OpenCode on its own?

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://opencode.ai/docs/build/sdk/" target="_blank" rel="noopener noreferrer">OpenCode SDK Overview</a> · <a href="https://github.com/anomalyco/opencode" target="_blank" rel="noopener noreferrer">OpenCode GitHub Repository</a> · <a href="https://github.com/anomalyco/opencode/tree/v1.19.6/packages/sdk/js" target="_blank" rel="noopener noreferrer">@opencode-ai/sdk v1.19.6 Source</a></p>

That is exactly why **`@opencode-ai/sdk`** (and its next-generation successor **`@opencode/sdk`**) exists. Instead of wrapping a fragile CLI with string-parsing hacks, the SDK turns OpenCode into a **type-safe programmable engine** you can import and control directly from TypeScript.

<figure class="mfig-frame">
<img src="/images/opencode-ai-sdk/fig01-opencode-docs-official.avif" width="1200" height="630" alt="Official OpenCode SDK documentation overview card showing @opencode/sdk in-memory host, worktrees, event streaming, and plugin customization" loading="lazy" />
<figcaption>FIG 01 // Official OpenCode SDK documentation overview (<a href="https://opencode.ai/docs/build/sdk/" target="_blank" rel="noopener noreferrer">opencode.ai/docs/build/sdk</a>), introducing the embedded in-memory host, worktrees, SSE event streams, and plugin customization.</figcaption>
</figure>

## 1. The Remote-Control Kit Analogy: Why an SDK Exists

Think of OpenCode's terminal UI (TUI) like driving a car with a steering wheel and pedals. You see the road, steer in real time, and react to what happens.

**`@opencode-ai/sdk`** (`v1.19.6` on npm) is like installing a **drive-by-wire remote-control kit** under the hood. The engine, brakes, and sensors are the exact same OpenCode runtime—file reading, tool execution, model routing, and session state—but now your own TypeScript code holds the controller:

- **CI/CD pipelines** can spin up a session to review pull requests or fix failing tests automatically.
- **Slack or Discord bots** can answer engineering questions grounded in a live repository checkout.
- **IDE plugins & custom dashboards** can render progress bars, diffs, and tool outputs without ever touching a terminal.

In short, the SDK separates **the AI coding engine** from **the user interface**, letting any application become the driver.

<figure class="mfig-frame">
<img src="/images/opencode-ai-sdk/fig02-sdk-remote-control.svg" width="960" height="450" alt="Diagram comparing three ways to run OpenCode: Manual Terminal Driver (TUI), V1 Remote-Control Child Process (@opencode-ai/sdk), and V2 Built-In In-Memory Engine (@opencode/sdk)" loading="lazy" />
<figcaption>FIG 02 // Three ways to drive OpenCode: sitting in the terminal UI yourself, talking to a child process over localhost in V1 (`@opencode-ai/sdk`), or embedding the router directly inside your app in V2 (`@opencode/sdk`).</figcaption>
</figure>

## 2. Under the Hood of V1 (`@opencode-ai/sdk` v1.19.6)

If you look inside the V1 source code (`packages/sdk/js/src/`), the design is remarkably clean and pragmatic. It splits into three building blocks: **`createOpencodeServer`**, **`createOpencodeClient`**, and the convenience wrapper **`createOpencode`**.

### `createOpencodeServer()` — The Child-Process Walkie-Talkie

In `src/server.ts`, calling `createOpencodeServer(options?)` does not load OpenCode into your Node/Bun process. Instead, it launches the `opencode` binary as a **child process** using `cross-spawn`:

1. **Default bindings:** It defaults to `hostname: "127.0.0.1"`, `port: 4096`, and `timeout: 5000` ms, running `opencode serve --hostname=127.0.0.1 --port=4096` (plus `--log-level=...` when configured).
2. **Configuration via env:** Any typed `Config` object you pass is serialized into `OPENCODE_CONFIG_CONTENT` as JSON in the child process environment.
3. **Readiness handshake:** It watches `stdout` until a line begins with `"opencode server listening"` and parses the `http://...` URL from `on <url>`. If the timeout expires, the process exits early, or an `AbortSignal` fires, it cleans up the child process and rejects cleanly.
4. **Lifecycle handle:** It returns `{ url, close() }` so your app knows where to connect and how to shut the server down when finished. (A sibling helper, `createOpencodeTui()`, spawns the interactive TUI with `--project`, `--model`, `--session`, and `--agent` flags.)

### `createOpencodeClient()` — The Typed OpenAPI Client

In `src/client.ts`, `createOpencodeClient({ baseUrl, directory })` wraps an OpenAPI-generated client built with **`@hey-api/openapi-ts`** (`OpencodeClient` from `gen/sdk.gen.js` and `gen/types.gen.js`). Three subtle engineering details make it reliable for long-running AI workloads:

- **No premature fetch timeouts:** If you do not supply a custom `fetch`, it attaches a wrapper setting `req.timeout = false` so multi-minute agent runs or event streams do not get killed by default HTTP timeouts.
- **Directory scoping:** Passing `directory` sets an `x-opencode-directory` header (URL-encoded), and a request interceptor automatically rewrites `GET` and `HEAD` requests to move that value into the `?directory=` query parameter.
- **Structured errors:** An error interceptor (`wrapClientError`) normalizes API failures before they reach your application code.

### `createOpencode()` — Starting Both in One Call

In `src/index.ts`, `createOpencode(options?)` simply chains the two together:

```typescript
import { createOpencode } from "@opencode-ai/sdk"

const { client, server } = await createOpencode({
  port: 4096,
  config: { logLevel: "INFO" },
})

try {
  // Drive the agent via `client`...
} finally {
  server.close()
}
```

## 3. The Restaurant Order Ticket Analogy: Sessions, Prompts & SSE Streams

Once you have a client, how do you actually talk to an AI coding agent? Unlike a simple calculator API where you send `2 + 2` and immediately get `4`, an agent might spend 45 seconds reading twelve files, running tests, and editing code.

Think of it like a **restaurant order ticket**:

1. **Open a tab (`session.create` / `sessions.create`):** You create a dedicated session tied to a workspace directory. Every message, tool call, and file edit belongs to this ticket so multiple tasks never collide.
2. **Place an order (`session.prompt` / `sessions.prompt`):** You send your instruction (e.g., *"Review the current changes"* or *"Fix the failing auth test"*).
3. **Watch the live kitchen ticker (SSE Event Stream):** Instead of staring at a frozen loading spinner, you subscribe to **Server-Sent Events (SSE)**—exposed as a standard `AsyncIterable` stream. As the agent thinks, reads files, invokes tools, and streams partial text, each event arrives in real time.

```typescript
// Subscribe to live events (V2 convenience API)
const controller = new AbortController()

for await (const event of opencode.events.subscribe(undefined, {
  signal: controller.signal,
})) {
  console.log(event.type)
  // Break out of the loop or abort the signal to cancel the stream
}
```

<figure class="mfig-frame">
<img src="/images/opencode-ai-sdk/fig03-session-kitchen-loop.svg" width="960" height="440" alt="Sequence diagram showing the Restaurant Order Ticket lifecycle: create session, send prompt, and stream real-time SSE events (thinking, file reads, tool calls, diffs, completion)" loading="lazy" />
<figcaption>FIG 03 // The restaurant order ticket model: open a session tab, place a prompt order, and consume live Server-Sent Events (`AsyncIterable`) as the agent reads files, runs tools, and finishes the task.</figcaption>
</figure>

## 4. The V2 Evolution: `@opencode/sdk` (`2.5.1`) + `@opencode/client`

While V1's child-process design works well for local scripts, spawning a separate OS binary and talking over `127.0.0.1:4096` has real friction: port conflicts, process startup latency, orphan processes if your script crashes, and zero support for serverless runtimes like Cloudflare Workers.

**V2 (`@opencode/sdk` `v2.5.1` alongside `@opencode/client`)** flips the architecture inside out.

### Zero HTTP Listener, Zero Network Hop

Calling `OpenCode.create()` **hosts OpenCode directly inside your application**. Under the hood, it assembles the OpenCode server and routes API calls through its HTTP router **entirely in memory**. It opens **no TCP port**, binds **no HTTP listener**, and adds **no network hop** between your client code and the server logic.

Yet it still exposes the exact same `Promise` return values, declared errors, request options, and `AsyncIterable` streams as the network client (`@opencode/client`), plus ergonomic shortcuts: **`opencode.sessions`** and **`opencode.events`**.

### Automatic Cleanup with `await using`

In V1, forgetting `server.close()` in an error path could leave a background `opencode serve` process running. V2 embraces TypeScript/ECMAScript **Explicit Resource Management** (`Symbol.asyncDispose`):

```typescript
import { OpenCode } from "@opencode/sdk"

await using opencode = await OpenCode.create()

const session = await opencode.sessions.create({
  location: { directory: "/workspace" },
})

await opencode.sessions.prompt({
  sessionID: session.id,
  text: "Review the current changes",
})
// Exiting scope automatically releases the router, Location services,
// fibers, and scoped plugin registrations (or call `await opencode.close()`).
```

### `instances` & Plugins: One Chef, Different Aprons Per Thread

In multi-tenant apps—such as a Slack bot handling ten channels at once—you often want different rules, tools, or agent descriptions per conversation without booting ten servers. V2 supports **plugins** (`Plugin.define` from `@opencode/plugin`) passed at startup via `OpenCode.create({ plugins: [plugin] })` or registered dynamically via `await opencode.plugin(plugin)`, along with **session-selected `instances`**. Think of it as **one chef wearing different aprons per Slack thread**: the shared engine stays in memory, while each session gets customized agent behavior.

```typescript
import { Plugin } from "@opencode/plugin"
import { OpenCode } from "@opencode/sdk"

const plugin = Plugin.define({
  id: "customize-agent",
  async setup(ctx) {
    await ctx.agent.transform((agents) => {
      agents.update("build", (agent) => {
        agent.description = "Builds features and fixes bugs for our team"
      })
    })
  },
})

await using opencode = await OpenCode.create({ plugins: [plugin] })
```

### Git `worktree` Isolation & Edge Runtimes (`effect` / `workerd`)

V2 also treats parallel agent safety and modern runtimes as first-class citizens:

- **Built-in `worktree` management:** Using `session.projectID`, your code can call `opencode.worktree.create({ projectID, name: "task" })`, `refresh({ projectID })`, and `remove({ projectID, directory, force: false })`. Each automated task gets an isolated checkout directory so parallel agents do not trample each other's edits.
- **`@opencode/sdk/effect`:** First-class Effect integration for codebases built on structured concurrency and typed effect pipelines.
- **`@opencode/sdk/workerd`:** A dedicated entry point tailored for **Cloudflare Durable Objects**, bringing OpenCode's in-memory host to edge workers where spawning a local CLI binary was previously impossible.

<figure class="mfig-frame">
<img src="/images/opencode-ai-sdk/fig04-v1-vs-v2-architecture.svg" width="960" height="440" alt="Architecture comparison between @opencode-ai/sdk V1 (cross-spawn child process over 127.0.0.1:4096) and @opencode/sdk V2 (in-memory HTTP router, await using disposal, instances, worktrees, and workerd)" loading="lazy" />
<figcaption>FIG 04 // Architecture comparison: V1 (`@opencode-ai/sdk` v1.19.6) spawns an `opencode serve` child process over localhost HTTP, whereas V2 (`@opencode/sdk` v2.5.1) embeds the router in memory with `await using` cleanup, `instances`, `worktree` isolation, and `workerd` support.</figcaption>
</figure>

## V1 vs. V2 at a Glance

| Dimension | V1 (`@opencode-ai/sdk` `1.19.6`) | V2 (`@opencode/sdk` `2.5.1`) |
| --- | --- | --- |
| **Execution model** | Spawns `opencode serve` child process via `cross-spawn` | Embeds server & HTTP router **in memory** (`OpenCode.create()`) |
| **Network & ports** | Binds `127.0.0.1:4096` (configurable); HTTP over localhost | **No HTTP listener**, zero network hop |
| **Lifecycle cleanup** | Manual `server.close()` or `AbortSignal` | `await using` (`Symbol.asyncDispose`) or `await opencode.close()` |
| **Client ergonomics** | `createOpencodeClient` (`@hey-api/openapi-ts`) | Full `@opencode/client` + `opencode.sessions` & `opencode.events` |
| **Per-session customization** | `OPENCODE_CONFIG_CONTENT` env JSON at spawn | `Plugin.define`, `opencode.plugin()`, and session-selected `instances` |
| **Isolation & runtimes** | Node / Bun local CLI required | Built-in `worktree` APIs, `@opencode/sdk/effect`, `@opencode/sdk/workerd` |

## Which One Should You Choose?

If you are maintaining an existing local automation script that already expects a standalone `opencode` CLI binary on the machine, **`@opencode-ai/sdk` (V1)** remains straightforward and battle-tested. For any **new TypeScript integration**—especially multi-session bots, parallel `worktree` workflows, Effect services, or Cloudflare Durable Objects—**`@opencode/sdk` (V2)** eliminates child-process headaches while keeping the exact same typed client semantics.

<p class="mfig-source-note"><strong>References &amp; Official Links:</strong> <a href="https://opencode.ai/docs/build/sdk/" target="_blank" rel="noopener noreferrer">OpenCode SDK Overview (opencode.ai)</a> · <a href="https://github.com/anomalyco/opencode" target="_blank" rel="noopener noreferrer">OpenCode Repository (anomalyco/opencode)</a> · <a href="https://github.com/anomalyco/opencode/tree/v1.19.6/packages/sdk/js" target="_blank" rel="noopener noreferrer">@opencode-ai/sdk v1.19.6 Source</a></p>
