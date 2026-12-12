---
title: "Cloudflare Durable Objects Deep Dive: Zero-Latency SQLite, Output Gates & Stateful Edge Actors"
description: "An architectural guide to Cloudflare Durable Objects: single-writer global actors via idFromName(), in-thread synchronous SQLite on L5 NVMe cache, Output Gates and the Storage Relay Service, WebSocket Hibernation, 30-day PITR, pricing, and how DOs power Cloudflare Artifacts."
pubDate: 2026-12-12
category: "Architecture"
tags: ["Cloudflare", "Durable Objects", "SQLite", "Serverless", "Distributed Systems"]
author: "Alex.Hsiao"
readTime: "14 min read"
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover for Cloudflare Durable Objects showing stateful edge actors, embedded SQLite, and Output Gates architecture"
---

# Cloudflare Durable Objects Deep Dive: Zero-Latency SQLite, Output Gates & Stateful Edge Actors

Traditional serverless computing forces an awkward split: stateless functions scale effortlessly at the edge, while application state gets pushed across the network to a centralized database—reintroducing round-trip latency, connection-pool exhaustion, and distributed locking headaches. **Cloudflare Durable Objects (DO)** invert that model by uniting single-threaded compute with strongly consistent storage inside a globally addressable actor. With **SQLite-backed Durable Objects** now generally available on both Workers Free and Paid plans, each object embeds a full SQLite engine in the very same JavaScript thread, turning local NVMe SSDs into an "L5 cache" backed by synchronous multi-datacenter WAL replication and 30-day Point-in-Time Recovery.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://www.cloudflare.com/zh-tw/products/durable-objects/" target="_blank" rel="noopener noreferrer">Cloudflare Durable Objects Product (繁體中文)</a> · <a href="https://developers.cloudflare.com/durable-objects/" target="_blank" rel="noopener noreferrer">Cloudflare Durable Objects Documentation</a> · <a href="https://blog.cloudflare.com/sqlite-in-durable-objects/" target="_blank" rel="noopener noreferrer">Zero-latency SQLite storage in every Durable Object</a> · <a href="https://developers.cloudflare.com/durable-objects/platform/pricing/" target="_blank" rel="noopener noreferrer">Durable Objects Pricing</a></p>

<figure class="mfig-fig">
  <img src="/images/cloudflare-durable-objects/fig01-do-sqlite-hero.avif" alt="Illustration of Cloudflare Durable Objects embedding zero-latency SQLite storage across the global edge network" width="1200" height="675" loading="lazy" />
  <figcaption>
    <div class="mfig-fig-title">Figure 1 — Zero-latency SQLite storage inside every Durable Object</div>
    <p class="mfig-fig-sub">Instead of querying a remote database over the network, each Durable Object runs SQLite directly in-thread alongside application logic across Cloudflare's global network. Source: <a href="https://blog.cloudflare.com/sqlite-in-durable-objects/" target="_blank" rel="noopener noreferrer">Cloudflare Blog</a>.</p>
  </figcaption>
</figure>

---

## 1. The Actor Model & Single-Writer Global Uniqueness

At its core, a Durable Object is an implementation of the **Actor Model** distributed across Cloudflare's global edge:

- **Global uniqueness via `idFromName()`:** When a stateless Cloudflare Worker calls `env.MY_DO.idFromName("room:42")` and `env.MY_DO.get(id)`, Cloudflare's global router guarantees that every request for `"room:42"`—whether originating in Taipei, Frankfurt, or Virginia—routes to the **exact same single-threaded instance** of that Durable Object.
- **Single-writer serialization:** Because only one active instance exists per ID and it executes on a single V8 isolate thread, you eliminate distributed locks, optimistic concurrency retries, and split-brain writes for that logical entity.
- **Scale-out, not scale-up:** A single Durable Object has a soft throughput limit of roughly **1,000 requests per second** (for simple operations) and a maximum SQLite database size of **10 GB** on the Workers Paid plan. To scale, you shard by logical unit—one DO per chat room, per document, per user session, per IoT device, or per Git repository—creating millions or billions of independent objects across an unlimited namespace.

<figure class="mfig-fig">
  <img src="/images/cloudflare-durable-objects/do-actor-lifecycle.svg" alt="Monochrome editorial diagram of Durable Object actor lifecycle showing global idFromName routing, Output Gates, WebSocket Hibernation, and embedded SQLite with Storage Relay Service" width="960" height="540" loading="lazy" />
  <figcaption>
    <div class="mfig-fig-title">Figure 2 — Durable Object actor lifecycle: routing, gates, hibernation, and persistence</div>
    <p class="mfig-fig-sub">Global <code>idFromName()</code> routing converges requests onto a single-writer actor with in-thread SQLite, Input/Output Gates, WebSocket Hibernation, and asynchronous WAL-to-R2 replication.</p>
  </figcaption>
</figure>

---

## 2. Co-Locating Compute & Storage: In-Thread SQLite as "L5 Cache"

In a conventional cloud stack, stateless application servers sit on one tier and communicate over TCP/TLS with a managed database cluster on another tier. Even inside the same availability zone, every query pays a network serialization and round-trip penalty measured in milliseconds.

<figure class="mfig-fig">
  <img src="/images/cloudflare-durable-objects/fig02-do-arch-1.avif" alt="Traditional cloud architecture diagram with stateless application servers communicating over the network to a remote database" width="1200" height="540" loading="lazy" />
  <figcaption>
    <div class="mfig-fig-title">Figure 3 — Traditional cloud architecture: stateless compute separated from remote storage</div>
    <p class="mfig-fig-sub">Every query crosses a network boundary, forcing developers to batch queries, manage connection pools, and minimize round-trips. Source: <a href="https://blog.cloudflare.com/sqlite-in-durable-objects/" target="_blank" rel="noopener noreferrer">Cloudflare Blog</a>.</p>
  </figcaption>
</figure>

Durable Objects collapse that boundary completely. Because SQLite is compiled as a C library linked directly into the Workers runtime, `ctx.storage.sql.exec()` executes **in the exact same thread** as your TypeScript/JavaScript handler—with zero network hops and zero OS context switches.

<figure class="mfig-fig">
  <img src="/images/cloudflare-durable-objects/fig03-do-arch-2.avif" alt="Durable Objects architecture diagram showing application code and SQLite database co-located inside the same thread" width="1200" height="600" loading="lazy" />
  <figcaption>
    <div class="mfig-fig-title">Figure 4 — Durable Objects architecture: compute and SQLite co-located in-thread</div>
    <p class="mfig-fig-sub">SQLite runs as an embedded library in the same thread as the application, treating local NVMe SSD as an L5 cache tier. Source: <a href="https://blog.cloudflare.com/sqlite-in-durable-objects/" target="_blank" rel="noopener noreferrer">Cloudflare Blog</a>.</p>
  </figcaption>
</figure>

### Why Synchronous `sql.exec()` Eliminates Race Conditions (and N+1 Fear)

Because data is hot in memory—or on local NVMe SSD, which Cloudflare engineers treat as an **"L5 cache"**—queries complete in microseconds and return **synchronously** without `await`:

```ts
import { DurableObject } from "cloudflare:workers";

export class SeatAllocator extends DurableObject {
  sql = this.ctx.storage.sql;

  assignSeat(seatId: string, passengerId: string) {
    const row = [...this.sql.exec("SELECT occupant FROM seats WHERE seatId = ?", seatId)][0];
    if (!row) throw new Error(`Unknown seat: ${seatId}`);
    if (row.occupant !== null) throw new Error(`Seat ${seatId} already taken`);

    // Zero `await`s between check and update: no concurrent handler can interleave!
    this.sql.exec("UPDATE seats SET occupant = NULL WHERE occupant = ?", passengerId);
    this.sql.exec("UPDATE seats SET occupant = ? WHERE seatId = ?", passengerId, seatId);
  }
}
```

This synchronous execution model unlocks two major architectural wins:

1. **No mid-handler state drift:** Whenever JavaScript `await`s an async I/O call, other requests or event handlers can interleave and mutate in-memory or database state behind your back. With synchronous `sql.exec()`, your check-then-act sequence runs atomically from start to finish.
2. **N+1 queries become harmless:** On a 5 ms remote database, 101 sequential queries cost 505 ms. With in-thread SQLite, iterating through 100 rows and issuing a lookup per row runs in microseconds—letting you write straightforward imperative code instead of contorted multi-table joins.

---

## 3. Input & Output Gates: Speed Without Leaking Unconfirmed State

A classic objection from database engineers is: *if writes return synchronously without waiting for disk/network durability, what happens if the host crashes before the write is persisted?*

Let's compare the three execution models:

1. **Traditional async interleaving:** When a handler `await`s a slow storage write, the runtime switches to another request. Requests finish faster in aggregate, but concurrent handlers interleave and can observe partially mutated state.

<figure class="mfig-fig">
  <img src="/images/cloudflare-durable-objects/fig04-do-arch-3.avif" alt="Diagram of traditional asynchronous application server interleaving multiple concurrent requests while waiting on storage writes" width="732" height="817" loading="lazy" />
  <figcaption>
    <div class="mfig-fig-title">Figure 5 — Traditional async app server: interleaved execution across concurrent requests</div>
    <p class="mfig-fig-sub">Yielding on <code>await</code> allows other requests to run mid-flight, exposing applications to subtle concurrency and ordering bugs. Source: <a href="https://blog.cloudflare.com/sqlite-in-durable-objects/" target="_blank" rel="noopener noreferrer">Cloudflare Blog</a>.</p>
  </figcaption>
</figure>

2. **Naive synchronous writes:** If every synchronous write blocked the thread until replication completed, request 2 could not even start until request 1's disk/network confirmation returned, cratering throughput.

<figure class="mfig-fig">
  <img src="/images/cloudflare-durable-objects/fig05-do-arch-4.avif" alt="Diagram of naive synchronous writes blocking subsequent requests until storage confirms durability" width="732" height="817" loading="lazy" />
  <figcaption>
    <div class="mfig-fig-title">Figure 6 — Naive synchronous writes: serializing on storage confirmation stalls throughput</div>
    <p class="mfig-fig-sub">Blocking the single JS thread until every write is durably replicated prevents useful work from overlapping with I/O. Source: <a href="https://blog.cloudflare.com/sqlite-in-durable-objects/" target="_blank" rel="noopener noreferrer">Cloudflare Blog</a>.</p>
  </figcaption>
</figure>

3. **Durable Objects Output Gates:** When your DO calls `sql.exec("INSERT ...")`, JavaScript continues immediately, constructs the HTTP/RPC response, and moves on to the next request without interleaving. However, the runtime places an **Output Gate** on all outbound network communications (HTTP responses, `fetch()` calls, WebSocket frames). The Output Gate **buffers the response** until the underlying **Storage Relay Service (SRS)** confirms the write is durable.

<figure class="mfig-fig">
  <img src="/images/cloudflare-durable-objects/fig06-do-arch-5.avif" alt="Diagram of Durable Objects handling multiple write requests with Output Gates overlapping response construction with storage confirmation" width="732" height="734" loading="lazy" />
  <figcaption>
    <div class="mfig-fig-title">Figure 7 — Durable Objects with Output Gates: non-interleaved execution with lower latency</div>
    <p class="mfig-fig-sub">Each request runs to completion without interleaving while Output Gates hold outbound responses until SRS confirms durability. Source: <a href="https://blog.cloudflare.com/sqlite-in-durable-objects/" target="_blank" rel="noopener noreferrer">Cloudflare Blog</a>.</p>
  </figcaption>
</figure>

If the write ever fails, the Output Gate discards the buffered response, returns an error to the caller, and restarts the Durable Object—guaranteeing that **no client can ever observe an unpersisted write**.

### Under the Hood: Storage Relay Service (SRS)

How does SRS confirm durability in milliseconds without waiting for slow object storage uploads?

- **WAL batching to R2-style object storage:** SRS intercepts SQLite's Write-Ahead Log (WAL) via a custom VFS hook and batches changes every **10 seconds or 16 MB** (whichever comes first) into object storage, periodically uploading full snapshots whenever accumulated logs exceed the database size (capping reconstruction download size to 2x DB size).
- **5-follower synchronous relay:** On every committed transaction, SRS immediately forwards the WAL frames to **5 follower machines in different physical data centers**. Once **at least 3 of the 5 followers** acknowledge receipt on local disk, the write is confirmed and the Output Gate opens. If the host crashes within the 10-second batch window, a surviving follower uploads the buffered WAL to object storage—and contacting 3 of 5 followers also fences off an unreachable host before a replacement DO starts.

---

## 4. Architecture Comparison: Actor Routing, Output Gates & Billing

The comparison matrix below lays out all four execution and billing models side by side—contrasting traditional remote database hops against Durable Objects' in-thread SQLite, Input/Output Gates, and WebSocket Hibernation.

<section class="cdo-matrix" aria-label="Durable Objects architecture comparison matrix">
<div class="cdo-matrix-header">
<div>
<p class="cdo-matrix-eyebrow">Architecture Matrix // 4 Core Modes</p>
<h3 class="cdo-matrix-title">Remote DB vs. In-Thread SQLite, Output Gates &amp; Hibernation</h3>
</div>
<p class="cdo-matrix-subtitle">Side-by-side latency, network hops, consistency, and billing characteristics</p>
</div>
<div class="cdo-matrix-grid">
<article class="cdo-matrix-card">
<div class="cdo-matrix-card-head">
<p class="cdo-matrix-mode">01 / Traditional App + Remote DB</p>
<h4 class="cdo-matrix-card-title">Stateless Worker + External Database</h4>
<div class="cdo-matrix-badges">
<span class="cdo-matrix-badge"><span class="cdo-matrix-badge-label">Hops</span> 2+ TCP/TLS</span>
<span class="cdo-matrix-badge"><span class="cdo-matrix-badge-label">Latency</span> ~8–45 ms</span>
<span class="cdo-matrix-badge"><span class="cdo-matrix-badge-label">Billing</span> Per-request + DB</span>
</div>
</div>
<p class="cdo-matrix-summary">Every read or write crosses the network to a centralized database or connection pooler. Concurrent async handlers risk read-modify-write interleaving and connection-pool exhaustion under traffic spikes.</p>
<div class="cdo-matrix-api"><span class="cdo-matrix-api-label">Call Pattern</span><code>await db.query('UPDATE accounts SET ...')</code></div>
</article>
<article class="cdo-matrix-card">
<div class="cdo-matrix-card-head">
<p class="cdo-matrix-mode">02 / Durable Object (In-Thread SQLite)</p>
<h4 class="cdo-matrix-card-title">Zero-Hop Embedded SQLite Storage</h4>
<div class="cdo-matrix-badges">
<span class="cdo-matrix-badge"><span class="cdo-matrix-badge-label">Hops</span> 0 (same thread)</span>
<span class="cdo-matrix-badge"><span class="cdo-matrix-badge-label">Latency</span> ~0.02 ms</span>
<span class="cdo-matrix-badge"><span class="cdo-matrix-badge-label">Billing</span> Active CPU + Rows</span>
</div>
</div>
<p class="cdo-matrix-summary">SQLite runs inside the same OS thread as your JavaScript isolate over L5 page cache and local NVMe SSD. Synchronous zero-await execution removes async round-trips and eliminates mid-transaction interleaving.</p>
<div class="cdo-matrix-api"><span class="cdo-matrix-api-label">API Call</span><code>this.ctx.storage.sql.exec('UPDATE accounts SET ...')</code></div>
</article>
<article class="cdo-matrix-card">
<div class="cdo-matrix-card-head">
<p class="cdo-matrix-mode">03 / Single-Writer Actor + Output Gate</p>
<h4 class="cdo-matrix-card-title">Global Routing &amp; Quorum Durability</h4>
<div class="cdo-matrix-badges">
<span class="cdo-matrix-badge"><span class="cdo-matrix-badge-label">Routing</span> TPE/NRT/SJC/FRA &rarr; 1</span>
<span class="cdo-matrix-badge"><span class="cdo-matrix-badge-label">Order</span> Input Gate A&rarr;B&rarr;C</span>
<span class="cdo-matrix-badge"><span class="cdo-matrix-badge-label">Quorum</span> WAL + 3/5 Followers</span>
</div>
</div>
<p class="cdo-matrix-summary"><code>idFromName()</code> routes global PoPs (<code>TPE</code>, <code>NRT</code>, <code>SJC</code>, <code>FRA</code>) to one authoritative actor. Input Gates serialize overlapping requests <code>A&rarr;B&rarr;C</code>; Output Gates hold outbound replies until WAL + 5-follower quorum confirms durability.</p>
<div class="cdo-matrix-api"><span class="cdo-matrix-api-label">API Call</span><code>env.ROOM.get(env.ROOM.idFromName('room-42'))</code></div>
</article>
<article class="cdo-matrix-card">
<div class="cdo-matrix-card-head">
<p class="cdo-matrix-mode">04 / WebSocket Hibernation</p>
<h4 class="cdo-matrix-card-title">Zero-Duration Idle Connections</h4>
<div class="cdo-matrix-badges">
<span class="cdo-matrix-badge"><span class="cdo-matrix-badge-label">Idle</span> 0 GB-s</span>
<span class="cdo-matrix-badge"><span class="cdo-matrix-badge-label">Active</span> 128 MB wall-clock</span>
<span class="cdo-matrix-badge"><span class="cdo-matrix-badge-label">WS Ratio</span> 20:1 msg billing</span>
</div>
</div>
<p class="cdo-matrix-summary">Evicts JS memory while idle sockets stay open at the runtime edge, cutting idle duration charges to <code>0 GB-s</code> (vs. <code>128 MB</code> active wall-clock) with <code>20:1</code> incoming message billing and state preserved in <code>serializeAttachment()</code> &amp; SQLite.</p>
<div class="cdo-matrix-api"><span class="cdo-matrix-api-label">API Call</span><code>this.ctx.acceptWebSocket(ws); ws.serializeAttachment(meta)</code></div>
</article>
</div>
</section>

---

## 5. WebSocket Hibernation, Alarms & 30-Day Point-in-Time Recovery

Durable Objects pair their storage engine with three production primitives designed for long-lived stateful workloads:

- **WebSocket Hibernation (`ctx.acceptWebSocket()`):** Standard `ws.accept()` keeps the Durable Object pinned in memory—and billed for compute duration—for the entire lifetime of the connection. By contrast, `this.ctx.acceptWebSocket(ws)` delegates idle TCP/WebSocket connections to the Workers runtime. When no messages or I/O are active, the DO **hibernates** (evicting JS memory while keeping sockets open) and **incurs zero duration charges** until a `webSocketMessage()` or `webSocketClose()` event wakes it up. You can also configure `ctx.setWebSocketAutoResponse()` for zero-cost ping/pong heartbeats.
- **Alarms API (`ctx.storage.setAlarm()`):** Every Durable Object can schedule a durable future wakeup (`alarm()` handler, up to 15 minutes wall time per invocation). Alarms survive object eviction and crashes, making them ideal for delayed retries, session expiration, and periodic compaction. Each `setAlarm()` counts as a single row written.
- **30-Day Point-in-Time Recovery (PITR):** Because SRS already retains WAL batches and snapshots in object storage, marking old logs for deletion **30 days later** enables always-on Point-in-Time Recovery with zero opt-in configuration. You can revert any SQLite-backed DO to any timestamp within the past 30 days if a bad migration or buggy query corrupts state.

---

## 6. SQLite-Backed Durable Objects Pricing & Limits

Only **SQLite-backed Durable Objects** are available on the Workers Free plan (configured via `new_sqlite_classes` in `wrangler.toml`), and Cloudflare recommends SQLite for all new DO classes on Paid plans as well. Compute duration is billed on a **128 MB** memory allocation per active/non-hibernating object regardless of actual memory used, and incoming WebSocket messages receive a **20:1 billing ratio** (100 incoming messages = 5 billable requests; outgoing messages are free).

| Dimension | Workers Free Plan | Workers Paid Plan ($5/mo base) |
| :--- | :--- | :--- |
| **Requests (HTTP / RPC / Alarms / WS)** | 100,000 / day | 1M / month included, then $0.15 / million (WS messages 20:1) |
| **Compute Duration (128 MB allocation)** | 13,000 GB-s / day | 400,000 GB-s / month included, then $12.50 / million GB-s |
| **SQLite Rows Read** | 5 million / day | 25 billion / month included, then $0.001 / million rows |
| **SQLite Rows Written** | 100,000 / day | 50 million / month included, then $1.00 / million rows |
| **SQL Stored Data** | 5 GB total per account (1 GB/DO) | 5 GB-month included, then $0.20 / GB-month (10 GB/DO max) |
| **Max DO Classes / CPU per Request** | 100 classes / 30 s default | 500 classes / 30 s default (configurable up to 5 min `cpu_ms`) |

Notice how dramatic **WebSocket Hibernation** is in Cloudflare's own billing examples: 100 Durable Objects each holding 100 connections sending 1 message/minute (10 ms processing each) costs **USD 20.65/month** with Hibernation, compared to **USD 142.95/month** when keeping objects active 8 hours/day without hibernation.

---

## 7. How Durable Objects Power Higher-Level Platforms Like Cloudflare Artifacts

Durable Objects are not just an application primitive—they serve as the foundational stateful engine behind Cloudflare's own developer platforms, including **D1** (which runs on SQLite-in-DO and SRS) and **Cloudflare Artifacts** (on-demand Git repositories for AI agents and automated workflows):

- **One logical instance per repository:** Just as `idFromName()` maps a chat room or document to a single global actor, Artifacts maps each `namespace + repo` address to an isolated logical instance routable from any region, with its own Git history, refs, scoped `read`/`write` tokens, and lifecycle.
- **Same SRS durability pattern:** Under the hood, Artifacts replicates repository state synchronously across multiple data centers and copies snapshots asynchronously to object storage—the exact durability pattern pioneered by Durable Objects and the Storage Relay Service.
- **Zero-coordination scaling for agents:** When thousands of AI agents fork repos, run branches, or checkpoint intermediate state concurrently, each repo operates as an isolated single-writer unit without contending on a central database lock.

---

## Summary

Cloudflare Durable Objects solve the hardest problem in edge computing—**where to put mutable state without sacrificing global latency or consistency**. By combining `idFromName()` single-writer actors, in-thread synchronous `ctx.storage.sql.exec()`, Output Gates backed by 5-follower SRS replication, WebSocket Hibernation, and 30-day PITR, you get the ergonomics of local embedded SQLite with the durability of a multi-datacenter distributed system.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES &amp; REFERENCES</span> <a href="https://www.cloudflare.com/zh-tw/products/durable-objects/" target="_blank" rel="noopener noreferrer">Cloudflare Durable Objects Product (繁體中文)</a> · <a href="https://developers.cloudflare.com/durable-objects/" target="_blank" rel="noopener noreferrer">Cloudflare Durable Objects Documentation</a> · <a href="https://blog.cloudflare.com/sqlite-in-durable-objects/" target="_blank" rel="noopener noreferrer">Zero-latency SQLite storage in every Durable Object</a> · <a href="https://developers.cloudflare.com/durable-objects/platform/pricing/" target="_blank" rel="noopener noreferrer">Durable Objects Pricing</a> · <a href="https://developers.cloudflare.com/durable-objects/platform/limits/" target="_blank" rel="noopener noreferrer">Durable Objects Limits</a> · <a href="https://developers.cloudflare.com/artifacts/concepts/how-artifacts-works/" target="_blank" rel="noopener noreferrer">How Cloudflare Artifacts Works</a></p>
