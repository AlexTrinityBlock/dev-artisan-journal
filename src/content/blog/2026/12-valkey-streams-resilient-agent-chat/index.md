---
title: "Why Did the Agent Stop?"
description: "How to prevent AI Agent chat dropouts and reconnect seamlessly using Valkey Streams (XADD, XRANGE, XREAD BLOCK, EXPIRE), round-complete database writes, 15s SSE heartbeats, a 45s client watchdog, and non-blocking async media loading."
pubDate: 2026-12-09T15:04:45+01:00
category: "Engineering"
tags: ["AI Agents", "Valkey", "SSE", "Streaming", "System Architecture", "Resilience", "TypeScript", "Distributed Systems"]
keywords: ["Valkey Streams", "Resilient AI Agent Streaming", "SSE Reconnection", "XADD XRANGE XREAD BLOCK", "15s Heartbeat 45s Watchdog", "Round-Complete DB Commit", "Async Media Loading", "AI Engineer", "Distributed Systems", "Real-Time Architecture"]
featured: false
author: "Alex.Hsiao"
readTime: "11 min read"
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover for Resilient AI Agent Chat Streaming featuring the official Valkey logo alongside tsti:run:{run_id}, seq + after_seq=N, 15s ping and 45s watchdog, and Round to DB Commit"
---

Streaming tokens from a single LLM prompt over Server-Sent Events (SSE) looks simple in a local demo. The moment you deploy a multi-step **AI Agent** to production—where a single user turn can spend 30 to 180 seconds calling tools, waiting on external APIs, and synthesizing long responses—naive HTTP streaming breaks constantly. Wi-Fi switches, mobile sleep, corporate proxies, and load-balancer timeouts silently sever the socket, leaving the user staring at a frozen cursor with half a sentence and no way to resume.

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://valkey.io/" target="_blank" rel="noopener noreferrer">Valkey</a> · <a href="https://valkey.io/topics/streams-intro/" target="_blank" rel="noopener noreferrer">Valkey Documentation · Streams</a> · <a href="https://valkey.io/commands/xadd/" target="_blank" rel="noopener noreferrer">Valkey Command · XADD</a> · <a href="https://valkey.io/commands/xrange/" target="_blank" rel="noopener noreferrer">Valkey Command · XRANGE</a> · <a href="https://valkey.io/commands/xread/" target="_blank" rel="noopener noreferrer">Valkey Command · XREAD</a> · <a href="https://valkey.io/commands/expire/" target="_blank" rel="noopener noreferrer">Valkey Command · EXPIRE</a> · <a href="https://html.spec.whatwg.org/multipage/server-sent-events.html" target="_blank" rel="noopener noreferrer">WHATWG HTML Standard: Server-Sent Events</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events" target="_blank" rel="noopener noreferrer">MDN: Server-sent events</a></p>

<figure class="mfig-frame"><img src="/images/valkey-streams-resilient-agent-chat/fig01-valkey-streams-banner.avif" alt="Valkey Streams for Agent Chat overview showing XADD MAXLEN ~, XRANGE, XREAD BLOCK, and EXPIRE 600s for the tsti:run:{run_id} ephemeral event bus" width="1200" height="500" loading="eager" /><figcaption>FIG 01 // Valkey Streams as a per-run disposable event bus (tsti:run:{run_id}): decoupling LLM execution from brittle browser HTTP connections.</figcaption></figure>

---

## 1. Why AI Agent Chats Break in Production

Naive streaming setups fail under real-world network conditions for four structural reasons:

- **Half-open TCP drops:** When a user's laptop closes, a phone switches from Wi-Fi to 5G, or a NAT gateway drops an idle mapping, neither the browser nor the server immediately receives a `FIN` or `RST` packet. The client sits waiting indefinitely on a dead socket.
- **Silent LLM pauses vs. dead sockets:** An AI agent running a slow SQL query, a web search, or a long reasoning step can legitimately go silent for 15–40 seconds. Without an explicit heartbeat, the browser cannot tell whether the agent is thinking hard or the connection died 20 seconds ago.
- **Run lifecycle coupled to one HTTP connection:** If the agent loop executes only while the initial `POST /chat` response stream stays open, any client disconnect either aborts the agent mid-tool-call or orphans the work with no way for the browser to reattach.
- **Multi-instance load balancers:** Behind a stateless API pool, a reconnecting browser almost never lands on the same worker pod that started the agent run. In-memory event emitters inside a single Node.js or Python process cannot serve a reconnect request that hits Pod B while Pod A is executing the run.

The architectural fix is straightforward: **decouple agent execution from the HTTP response stream**, buffer browser-facing events in a shared, replayable **Valkey Stream**, and treat the relational database as the durable store for completed rounds.

> **Example Scenario — Commuting on a Train (Wi-Fi to 5G Handoff):** You ask an AI Agent to audit quarterly revenue, triggering a 30-second SQL query tool. Ten seconds in, your train leaves the station and your phone switches from station Wi-Fi to 5G. Without decoupled streaming, the half-open TCP socket hangs and the Agent's SQL result is lost; with Valkey Streams, the Agent finishes the query in the background and your phone catches up the instant 5G connects.

---

## 2. The 4-Role Architecture

A resilient streaming chat system separates responsibilities cleanly across four roles:

1. **Frontend Browser (`fetch` + `ReadableStream` + Watchdog):** Submits the user prompt via `POST`, tracks the highest processed sequence number (`lastSeq`), resets a **45-second watchdog** on every incoming chunk (including `: ping` heartbeats), and reconnects automatically to any API pod with `after_seq=N`.
2. **Stateless API Pool (Executor + Reconnect Reader):** Any pod can accept the initial `POST`, execute the agent loop in the background, and emit events to Valkey. Any *other* pod can handle `GET /agent/runs/{id}/stream?after_seq=N`, verify ownership, replay missed events via `XRANGE`, and tail live events via `XREAD BLOCK`.
3. **Valkey Stream (`tsti:run:{run_id}`, Disposable Cache):** Holds the ordered sequence of browser-facing SSE events for an active or recently finished run. It is fast, shared across all API pods, bounded in length, and given a short TTL (`600` seconds) once the run finishes.
4. **Relational Database (Durable Round Store):** Persists the canonical conversation history **only when a Round completes**. It is never hammered on every token, and it serves as the authoritative fallback if a client reconnects after the Valkey stream has already expired.

> **Example Scenario — Mid-Generation Browser Refresh:** A user accidentally hits `Cmd+R` while the Agent is halfway through streaming a response from **Pod A**. When the browser reloads and opens `GET /agent/runs/{id}/stream?after_seq=18`, the load balancer routes the request to **Pod B**. Because Pod A writes every `seq`-numbered event to the shared Valkey Stream, Pod B seamlessly replays missed events and tails the rest of Pod A's execution.

<figure class="mfig-frame"><img src="/images/valkey-streams-resilient-agent-chat/fig02-resilient-chat-architecture.svg" alt="Four-role resilient agent chat architecture connecting Frontend Browser, Stateless API Pool, Valkey Stream tsti:run:{run_id}, and Relational Database Round store" width="960" height="540" loading="lazy" /><figcaption>FIG 02 // The 4-role architecture: the executing worker publishes seq-numbered SSE events to Valkey, any stateless API pod can serve a reconnect via XRANGE + XREAD BLOCK, and the database commits once per completed Round.</figcaption></figure>

---

## 3. Round-Complete Database Persistence & Valkey as a Disposable Cache

A common mistake when adding persistence to streaming chat is writing every token—or every intermediate log line—straight to PostgreSQL or MySQL. That creates massive write amplification, row-lock contention, and messy partial records when a run crashes mid-stream.

Instead, split **ephemeral streaming state** from **durable conversation history**:

- **Curated, monotonically numbered SSE events:** The executing API worker assigns a strictly increasing integer `seq` (`1, 2, 3, ...`) to browser-facing SSE events (`token`, `step`, `tool_result`, `run_end`) and appends them to `tsti:run:{run_id}`. Raw internal debug logs, full prompt payloads, and noisy stack traces stay in your observability pipeline—never dump them into the client stream.
- **Database writes happen once per Round:** A *Round* is one complete user-turn → agent-execution → final-response cycle. While the agent is streaming, tokens live in Valkey. Only when the Round finishes (or terminates in a final error/cancellation state) does the worker commit the finalized message, tool summary, and metadata to the relational database in a single transaction.
- **Valkey is strictly a disposable cache:** You do not need AOF/RDB durability guarantees for `tsti:run:{run_id}`. If Valkey restarts, evicts the key under memory pressure, or expires it after 600 seconds, the reconnect endpoint returns `404` or `410 Gone`. The browser immediately falls back to querying the database for the completed Round. The user loses only the live typewriter animation for an already-finished turn—**never the data**.

> **Example Scenario — 2,000-Token Code Generation & 20-Minute Reopen:** An Agent generates a 2,000-token TypeScript module. Instead of executing 2,000 `UPDATE` queries against PostgreSQL, Valkey buffers the token stream and PostgreSQL receives **1 row** when `run_end` fires. Twenty minutes later—well after Valkey's 600-second `EXPIRE` has evicted the stream—the user reopens the tab; the `404`/`410` response triggers a clean DB fetch that loads the complete Round.

<figure class="mfig-frame"><img src="/images/valkey-streams-resilient-agent-chat/fig04-round-persistence-fallback.svg" alt="Round-complete database persistence and Valkey disposable cache fallback flow showing 404/410 fallback to DB after stream eviction or TTL expiry" width="960" height="400" loading="lazy" /><figcaption>FIG 04 // Round-complete persistence and disposable cache fallback: Valkey absorbs high-frequency token writes during the run, the DB commits once at run_end, and 404/410 on expired streams triggers a clean DB fetch.</figcaption></figure>

---

## 4. Valkey Stream Commands Explained One by One

Valkey Streams give you an append-only, ordered log with built-in range queries and blocking tail reads—exactly what SSE replay requires, using just four commands.

### 1. `XADD` — Append Events and Cap Memory

```text
XADD key [NOMKSTREAM] [<MAXLEN | MINID> [= | ~] threshold [LIMIT count]] <* | id> field value [field value ...]
```

In our worker, every token, tool call, or status event is appended to the run's dedicated stream:

```text
XADD tsti:run:01JEX9K2M8 MAXLEN ~ 2000 * seq 42 event token data '{"text":"Valkey"}'
```

- **`tsti:run:01JEX9K2M8`**: A dedicated stream key per agent run keeps keys isolated, makes cleanup trivial, and avoids cross-run head-of-line scanning.
- **`NOMKSTREAM`**: Optional flag that instructs Valkey **not** to create the stream if `key` does not already exist (returning `nil`). Useful when a secondary writer should only append to an active stream and never resurrect an expired one.
- **`MAXLEN =` vs. `MAXLEN ~` (plus `MINID` and `LIMIT`)**:
  - `MAXLEN = 2000` enforces an **exact** cap by walking and trimming individual entries down to 2,000.
  - `MAXLEN ~ 2000` uses **approximate trimming**: Valkey stores stream entries inside Radix Tree macro-nodes (listpacks) and only drops whole macro-nodes once the stream exceeds the threshold, running in $O(1)$ amortized time instead of scanning entry-by-entry.
  - `MINID [= | ~] threshold` trims by **ID age** instead of entry count (evicting entries older than a specific `<ms>-<seq>` ID, e.g., to enforce a time window).
  - `LIMIT count` (valid only with `~`) caps the maximum number of entries evicted in a single `XADD` call so trimming a huge backlog never stalls Valkey's single-threaded event loop.
- **`*` vs. `<ms>-*` vs. explicit `id`**:
  - `*` tells Valkey to auto-generate a monotonically increasing 64-bit pair ID `<millisecondsTime>-<sequenceNumber>` (e.g., `1733750000123-0`). If multiple events arrive within the same millisecond, Valkey increments `<sequenceNumber>` (`-1`, `-2`, ...).
  - `<ms>-*` lets you supply the millisecond timestamp while Valkey auto-generates the sequence number.
  - An explicit `<ms>-<seq>` ID is also accepted, provided it is strictly greater than the stream's current last ID.
- **`field value [field value ...]`**: Ordered field-value pairs stored in the entry. Storing `seq 42 event token data '...'` preserves your application-level `seq`, SSE event name, and serialized JSON payload in one atomic append.

### 2. `XRANGE` (and `XREVRANGE`) — Replay Missed Events Deterministically

```text
XRANGE key start end [COUNT count]
XREVRANGE key end start [COUNT count]
```

When a browser reconnects with `?after_seq=41`, the API pod first catches up on everything already buffered in Valkey:

```text
XRANGE tsti:run:01JEX9K2M8 - +
```

Or, when resuming from a known Valkey stream ID (`Last-Event-ID`, e.g., `1733750000000-0`), use an **exclusive lower bound** with `(` so you do not re-send the cursor boundary:

```text
XRANGE tsti:run:01JEX9K2M8 (1733750000000-0 + COUNT 500
```

- **`-` and `+` (Boundary Tokens)**:
  - **`-`** represents the **minimum possible ID** (`0-0`, the very start of the stream).
  - **`+`** represents the **maximum possible ID** (`18446744073709551615-18446744073709551615`, the current end of the stream).
  - Together, `XRANGE tsti:run:01JEX9K2M8 - +` reads the entire stream from start to end in chronological order (`XREVRANGE` reverses the arguments `end start` to scan newest-to-oldest, e.g., `XREVRANGE key + - COUNT 1` to peek at the latest entry).
- **Inclusive `[start, end]` vs. Exclusive `(` Intervals**: By default, both `start` and `end` are **inclusive closed intervals**. Prefixing either bound with **`(`** turns it into an **exclusive open interval**—for example, `(1733750000000-0` skips the already-delivered boundary entry and starts at the next entry, preventing off-by-one duplicates during cursor pagination.
- **Millisecond-Only Auto-Completion**: If you omit `-<seq>` and pass only a millisecond timestamp (e.g., `1733750000000`), Valkey automatically expands `start` to `<ms>-0` and `end` to `<ms>-18446744073709551615`.
- **`COUNT count`**: Caps the number of entries returned per call for safe pagination, preventing a single `XRANGE` from allocating a massive response buffer on large streams.

### 3. `XREAD` & `XREAD BLOCK` — Zero-Polling Live Tailing

```text
XREAD [COUNT count] [BLOCK milliseconds] STREAMS key [key ...] ID [ID ...]
```

Once `XRANGE` drains all historical entries up to the latest ID (say `1733752800450-0`), the SSE handler switches to live tailing:

```text
XREAD COUNT 100 BLOCK 15000 STREAMS tsti:run:01JEX9K2M8 1733752800450-0
```

- **`BLOCK milliseconds`**:
  - `BLOCK 15000` parks the connection inside Valkey for up to **15,000 ms (15 seconds)** waiting for a new entry. The instant a token arrives, Valkey wakes the blocked client with sub-millisecond latency. If 15 seconds pass with no new events (for example, during a slow LLM tool call), `XREAD` returns `nil`, giving your API pod the exact cadence to emit an SSE heartbeat comment:
    ```text
    : ping\n\n
    ```
  - **Never use `BLOCK 0` here:** `BLOCK 0` blocks indefinitely until a new entry arrives, which prevents your SSE loop from waking up to send `: ping` heartbeats—causing proxies, load balancers, and the frontend 45-second watchdog to treat an idle tool call as a dead connection.
- **`COUNT count`**: Limits how many entries are returned per wake-up so a burst of buffered tokens is flushed in bounded batches.
- **`STREAMS` Keyword Placement**: `STREAMS` must appear **after** all `COUNT` / `BLOCK` options and **immediately before** the list of stream keys, followed by the matching list of IDs in the exact same positional order (`STREAMS k1 k2 id1 id2`).
- **Strictly-Greater-Than (`>`) Semantics & the Three ID Forms**: `XREAD` always returns entries with IDs **strictly greater than** the ID you pass:
  - **Explicit Stream ID** (e.g., `1733752800450-0`): Used right after `XRANGE` (and on every subsequent loop iteration) to resume from the last delivered entry without gaps or duplicates.
  - **`0-0`**: Reads from the very beginning of the stream (all entries with ID `> 0-0`).
  - **`$`**: Means "only entries added **after** this `XREAD` call starts blocking." Only ever use `$` on the **first** call if you intentionally want to skip history—**never** pass `$` inside a `while` loop, or any event written during the microseconds between `XREAD` returning and the next `XREAD` starting will be silently lost.

### 4. `EXPIRE` — Auto-Evict Disposable Buffers

```text
EXPIRE key seconds [NX | [XX] [GT | LT]]
```

As soon as the executing worker writes the terminal `done` (`run_end`) event and commits the Round to the database, it arms a TTL on the stream:

```text
EXPIRE tsti:run:01JEX9K2M8 600 NX
```

- **`NX | XX | GT | LT` Modifiers**:
  - **`NX`**: Set the expiry **only if the key has no existing expiry** (prevents accidentally overwriting an already-armed TTL).
  - **`XX`**: Set the expiry **only if the key already has an expiry**.
  - **`GT`**: Set the expiry **only if the new TTL is greater than** the current TTL.
  - **`LT`**: Set the expiry **only if the new TTL is less than** the current TTL.
- **`XADD` Does Not Reset TTLs**: Appending new entries with `XADD` never refreshes or clears an existing `EXPIRE` timer on the key. If you set a TTL at stream creation, a 20+ minute agent turn (multi-step reasoning, deep research, or chained tool calls) would have its stream deleted mid-flight.
- **Why `EXPIRE tsti:run:{id} 600 NX` Goes *After* `done`**: Leaving the stream without a TTL during execution guarantees long-running turns never expire prematurely. Arming `EXPIRE tsti:run:{id} 600 NX` only after `done` is written gives flaky-Wi-Fi and mobile clients 10 full minutes to reconnect and replay the tail, after which Valkey reclaims the memory automatically with zero cron jobs or `DEL` sweeps.

> **Example Scenario — Tracing `tsti:run:8842` (`seq=1..45`):** The worker appends events `seq=1..45` to `tsti:run:8842` using `XADD`. The user's connection drops right after receiving `seq=30` while the worker keeps writing `seq=31..42`. When the client reconnects with `?after_seq=30`, the API pod runs `XRANGE` to flush `seq=31..42` immediately, then enters `XREAD BLOCK 15000` to stream live events `seq=43..45` before `EXPIRE tsti:run:8842 600` arms cleanup.

---

## 5. Stateless Reconnect Endpoint (`GET /agent/runs/{id}/stream`)

Every pod in the API pool exposes the same stateless reconnect endpoint:

```text
GET /agent/runs/{id}/stream?after_seq=N
```

It also honors the standard `Last-Event-ID` HTTP header when present (taking the maximum of `after_seq` and `Last-Event-ID` if both are supplied). Execution follows four strict steps:

1. **Account ownership & impersonation check (`target_account`):** Authenticate the caller, resolve the effective `target_account` (supporting admin impersonation scopes where applicable), and verify that `run_id` belongs to `target_account`. Never allow a user to guess or enumerate another tenant's `run_id`.
2. **`XRANGE` catch-up:** Check if `tsti:run:{run_id}` exists.
   - If the key is missing (`EXISTS` = 0), check the database: if the Round is already finalized, return `410 Gone` (or `404 Not Found` if the run never existed) so the client fetches the committed Round directly from the DB.
   - If the key exists, run `XRANGE` from `-` (filtering `seq > after_seq`) or `(last_stream_id` to `+` and flush all missed SSE frames immediately.
3. **`XREAD BLOCK` live tailing:** If `run_end` was not among the replayed events, loop with `XREAD BLOCK 15000 STREAMS tsti:run:{run_id} <last_id>`. Forward every new event as `id: <seq>\nevent: <event>\ndata: <json>\n\n`, and emit `: ping\n\n` whenever `XREAD` times out after 15 seconds.
4. **Send `done` / `run_end` and close:** As soon as the `run_end` event is flushed to the client, end the loop and close the HTTP response cleanly.

> **Example Scenario — Support Engineer Account Impersonation:** A support engineer uses `target_account` impersonation to inspect a customer's long-running Agent job. **Pod C** authenticates the support session, verifies that the requested `run_id` belongs to `target_account`, replays missed events from Valkey via `XRANGE`, tails the remaining live events with `XREAD BLOCK`, and closes the stream cleanly on `done` / `run_end`.

---

## 6. Frontend Watchdog & Custom `fetch` Retry

Browser-native `EventSource` has two dealbreakers for AI agent chat:

1. **`EventSource` only supports `GET` requests.** Submitting a chat turn with prompts, attachments, and model parameters requires `POST`, and `EventSource` cannot send a `POST` body or custom `Authorization` headers.
2. **No programmable stall watchdog.** Native `EventSource` relies on TCP/browser heuristics and does not expose a clean 45-second silence timer that resets on `: ping` comments.

Using `fetch()` + `ReadableStream` + `AbortController` solves both and gives you deterministic reconnection across `GET /agent/runs/{id}/stream?after_seq=N`.

<figure class="mfig-frame"><img src="/images/valkey-streams-resilient-agent-chat/fig03-reconnect-watchdog-sequence.svg" alt="Reconnect and 45s watchdog sequence diagram showing 15s server ping resetting the 45s client AbortController timer, network drop recovery with after_seq=N, and XRANGE + XREAD BLOCK catch-up" width="960" height="560" loading="lazy" /><figcaption>FIG 03 // Watchdog and reconnect sequence: 15s server pings keep the 45s client AbortController alive during slow LLM tool calls; if a silent drop exceeds 45s, the client aborts, checks run status, and resumes with after_seq=N.</figcaption></figure>

### Non-Blocking `async` Image & File Loading in the SSE Loop

Streaming resilience is not only about TCP sockets—it also depends on **never blocking the client's `reader.read()` loop**. When the Agent emits an event to display an inline chart image or fetch a generated attachment from the backend, **never `await` that image decode or file download inside the `reader.read()` SSE loop**, and never run heavy synchronous parsing on the main event loop. Doing so stalls SSE consumption, freezes token rendering, starves `: ping` heartbeat processing, and can trip the 45-second watchdog even when the network is healthy.

Instead, dispatch media and file hydration into a detached `async` function (`void hydrateAttachmentAsync(ev)` / `void hydrateMediaAsync(ev)`) with placeholder UI state and independent error handling so the SSE loop immediately returns to `reader.read()` and lets the Agent keep going.

> **Example Scenarios — Laptop Wake & Mid-Turn 15 MB Attachment:**
> - **(a) Laptop wakes from sleep after 2 minutes:** Closing the lid suspends JavaScript timers and TCP reads. Opening the lid fires `visibilitychange`, which wakes `sleepWithWakeup()` immediately for an instant reconnect instead of waiting out the remaining backoff timer.
> - **(b) Inline chart image + 15 MB CSV mid-turn:** The Agent emits an `image` event for a rendered chart and a `file` event for a 15 MB CSV export while still streaming tokens. Offloading the fetch and decode to a detached `async` background task renders a lightweight placeholder card right away and keeps `reader.read()` draining tokens and `: ping` heartbeats without interruption.

Below is a complete, production-ready TypeScript `follow(runId, onEvent)` implementation incorporating:
- **45s `AbortController` watchdog** reset on *any* received byte chunk (including `: ping` comments)
- **`lastSeq` deduplication** so replayed boundary events are never rendered twice
- **Non-blocking `void hydrateMediaAsync(ev)` dispatch** for `image` and `file` events so media fetches never block `reader.read()`
- **`404` / `410` DB fallback** when the Valkey stream has already expired
- **Exponential backoff + jitter** (`1s → 2s → 4s → ...` capped at `15s`)
- **Instant retry on `online` and `visibilitychange`** events when a laptop wakes or network returns
- **Run status pre-check** before opening a new stream so already-completed runs go straight to the DB

```typescript
export interface AgentSseEvent {
  seq: number;
  event: "token" | "step" | "tool_result" | "image" | "file" | "run_end";
  data: unknown;
}

export interface FollowOptions {
  initialAfterSeq?: number;
  watchdogMs?: number; // Default: 45_000 (3x the 15s server heartbeat)
  maxRetries?: number;
  signal?: AbortSignal;
  fetchRunStatus: (runId: string) => Promise<{ status: "running" | "completed" | "failed" }>;
  fetchFinalRoundFromDb: (runId: string) => Promise<void>;
  onMediaReady?: (seq: number, blobUrl: string) => void;
  onMediaError?: (seq: number, err: unknown) => void;
}

async function hydrateMediaAsync(
  ev: AgentSseEvent,
  onReady?: (seq: number, blobUrl: string) => void,
  onError?: (seq: number, err: unknown) => void,
): Promise<void> {
  try {
    const { url } = ev.data as { url: string };
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Media HTTP ${res.status}`);
    const blob = await res.blob();
    const blobUrl = URL.createObjectURL(blob);
    onReady?.(ev.seq, blobUrl);
  } catch (err) {
    // Handle independently so a failed attachment never aborts the SSE stream
    onError?.(ev.seq, err);
  }
}

const sleepWithWakeup = (ms: number, outerSignal?: AbortSignal): Promise<void> =>
  new Promise((resolve, reject) => {
    if (outerSignal?.aborted) return reject(new DOMException("Aborted", "AbortError"));

    const timer = setTimeout(cleanupAndResolve, ms);
    const onOnline = () => cleanupAndResolve();
    const onVisible = () => {
      if (document.visibilityState === "visible") cleanupAndResolve();
    };
    const onOuterAbort = () => {
      cleanup();
      reject(new DOMException("Aborted", "AbortError"));
    };

    function cleanup() {
      clearTimeout(timer);
      window.removeEventListener("online", onOnline);
      document.removeEventListener("visibilitychange", onVisible);
      outerSignal?.removeEventListener("abort", onOuterAbort);
    }

    function cleanupAndResolve() {
      cleanup();
      resolve();
    }

    window.addEventListener("online", onOnline, { once: true });
    document.addEventListener("visibilitychange", onVisible);
    outerSignal?.addEventListener("abort", onOuterAbort, { once: true });
  });

export async function follow(
  runId: string,
  onEvent: (ev: AgentSseEvent) => void,
  opts: FollowOptions,
): Promise<void> {
  const watchdogMs = opts.watchdogMs ?? 45_000;
  const maxRetries = opts.maxRetries ?? 8;
  let lastSeq = opts.initialAfterSeq ?? 0;
  let attempt = 0;

  while (attempt <= maxRetries) {
    if (opts.signal?.aborted) return;

    // 1. Pre-check run status on reconnects to skip streaming if already finished
    if (attempt > 0) {
      const { status } = await opts.fetchRunStatus(runId);
      if (status === "completed" || status === "failed") {
        await opts.fetchFinalRoundFromDb(runId);
        return;
      }
    }

    const attemptController = new AbortController();
    const onOuterAbort = () => attemptController.abort();
    opts.signal?.addEventListener("abort", onOuterAbort, { once: true });

    let watchdogTimer: ReturnType<typeof setTimeout> | undefined;
    const resetWatchdog = () => {
      if (watchdogTimer) clearTimeout(watchdogTimer);
      watchdogTimer = setTimeout(() => {
        attemptController.abort(new Error("SSE watchdog timeout (45s silence)"));
      }, watchdogMs);
    };

    try {
      resetWatchdog();
      const res = await fetch(
        `/agent/runs/${encodeURIComponent(runId)}/stream?after_seq=${lastSeq}`,
        {
          method: "GET",
          headers: {
            Accept: "text/event-stream",
            "Last-Event-ID": String(lastSeq),
          },
          signal: attemptController.signal,
        },
      );

      // 2. Disposable Valkey cache expired or evicted -> DB fallback
      if (res.status === 404 || res.status === 410) {
        await opts.fetchFinalRoundFromDb(runId);
        return;
      }
      if (!res.ok || !res.body) {
        throw new Error(`Stream HTTP ${res.status}`);
      }

      attempt = 0; // Connected cleanly; reset backoff counter
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        // Reset 45s watchdog on ANY received chunk, including ": ping"
        resetWatchdog();
        buffer += decoder.decode(value, { stream: true });

        const frames = buffer.split("\n\n");
        buffer = frames.pop() ?? "";

        for (const frame of frames) {
          if (!frame.trim() || frame.startsWith(":")) continue; // Heartbeat comment

          let eventName: AgentSseEvent["event"] = "token";
          let idSeq: number | null = null;
          const dataLines: string[] = [];

          for (const line of frame.split("\n")) {
            if (line.startsWith("id:")) idSeq = Number(line.slice(3).trim());
            else if (line.startsWith("event:")) eventName = line.slice(6).trim() as AgentSseEvent["event"];
            else if (line.startsWith("data:")) dataLines.push(line.slice(5).trim());
          }

          if (dataLines.length === 0) continue;
          const parsed = JSON.parse(dataLines.join("\n"));
          const seq = idSeq ?? Number(parsed.seq ?? 0);

          // 3. Deduplicate by monotonic seq
          if (seq <= lastSeq) continue;
          lastSeq = seq;

          const ev: AgentSseEvent = { seq, event: eventName, data: parsed };
          onEvent(ev); // Render text or placeholder state immediately

          // 4. Offload image/file fetch & decode so reader.read() never stalls
          if (eventName === "image" || eventName === "file") {
            void hydrateMediaAsync(ev, opts.onMediaReady, opts.onMediaError);
          }
          if (eventName === "run_end") return;
        }
      }

      // Stream ended without run_end -> verify status and reconnect if still running
      throw new Error("Stream closed before run_end");
    } catch (err) {
      if (opts.signal?.aborted) return;
      attempt += 1;
      if (attempt > maxRetries) {
        await opts.fetchFinalRoundFromDb(runId);
        return;
      }
      const baseMs = Math.min(15_000, 1_000 * 2 ** (attempt - 1));
      const jitterMs = Math.floor(Math.random() * 400);
      await sleepWithWakeup(baseMs + jitterMs, opts.signal);
    } finally {
      if (watchdogTimer) clearTimeout(watchdogTimer);
      opts.signal?.removeEventListener("abort", onOuterAbort);
    }
  }
}
```

---

## 7. 7 Key Resilience Rules

1. **Decouple execution from the HTTP socket:** Never tie an agent's lifecycle to the initial `POST` response stream; write browser-facing events to `tsti:run:{run_id}` in Valkey.
2. **Assign a monotonic `seq` to curated events only:** Keep `seq` strictly increasing across `token`, `step`, `tool_result`, `image`, `file`, and `run_end`, and leave noisy internal logs out of the stream.
3. **Commit to the database once per Round:** Avoid per-token DB write amplification; persist the canonical Round only when execution finishes.
4. **Treat Valkey as a disposable cache:** Cap streams with `XADD ... MAXLEN ~`, expire finished runs with `EXPIRE ... 600`, and fall back to the DB on `404`/`410`.
5. **Pair a 15s server heartbeat with a 45s client watchdog:** `XREAD BLOCK 15000` naturally drives `: ping\n\n` every 15 seconds so the browser's 45-second `AbortController` distinguishes slow LLM thinking from dead TCP sockets.
6. **Keep reconnects stateless and authorized:** Serve `GET /agent/runs/{id}/stream?after_seq=N` from any API pod after validating `target_account` ownership, replaying with `XRANGE`, and tailing with `XREAD BLOCK`.
7. **Never block the SSE `reader.read()` loop on media or file loading:** Dispatch `image` and `file` hydration into a detached `async` task (`void hydrateMediaAsync(ev)`) with placeholder UI and independent error handling so token rendering and `: ping` watchdog resets never stall.

> **Example Scenario — Enterprise Morning Peak Pod Restart:** During a 9:00 AM enterprise rollout, one API pod restarts while 500 users have active Agent streams open. Instead of all 500 browsers slamming the remaining pods in the exact same millisecond, exponential backoff plus random jitter spreads the `after_seq=N` reconnects smoothly over several seconds, preventing a thundering herd.

<p class="mfig-source-note"><strong>References &amp; Documentation:</strong> <a href="https://valkey.io/" target="_blank" rel="noopener noreferrer">Valkey</a> · <a href="https://valkey.io/topics/streams-intro/" target="_blank" rel="noopener noreferrer">Valkey Documentation · Streams</a> · <a href="https://valkey.io/commands/xadd/" target="_blank" rel="noopener noreferrer">Valkey Command · XADD</a> · <a href="https://valkey.io/commands/xrange/" target="_blank" rel="noopener noreferrer">Valkey Command · XRANGE</a> · <a href="https://valkey.io/commands/xread/" target="_blank" rel="noopener noreferrer">Valkey Command · XREAD</a> · <a href="https://valkey.io/commands/expire/" target="_blank" rel="noopener noreferrer">Valkey Command · EXPIRE</a> · <a href="https://html.spec.whatwg.org/multipage/server-sent-events.html" target="_blank" rel="noopener noreferrer">WHATWG HTML Standard: Server-Sent Events</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events" target="_blank" rel="noopener noreferrer">MDN: Server-sent events</a></p>
