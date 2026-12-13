---
title: "Why Is Your Chat AI Connection Surprisingly Slow?"
description: "HTTP/1.1 Keep-Alive has been enabled by default since 1997—so why does your chat AI stall before every single reply? Learn how per-request HTTPX and OpenAI() clients accidentally destroy connection pooling, with a timeline diagram, interactive latency simulator, and clean fix."
pubDate: 2026-11-30T05:09:00+01:00
category: "AI"
tags: ["HTTP", "Python", "HTTPX", "OpenAI", "Latency", "Performance"]
keywords: ["HTTP/1.1 Keep-Alive", "HTTPX Connection Pooling", "AsyncOpenAI", "LLM Latency Optimization", "TLS Handshake Overhead", "Distributed Systems", "Python Asyncio", "Production AI", "LLMOps", "Staff Backend Engineer"]
featured: false
author: "Alex.Hsiao"
readTime: "6 min read"
cardImage: "./cover.webp"
cardImageAlt: "Monochrome editorial architectural schematic comparing ephemeral per-request httpx.AsyncClient connections repeating TCP and TLS handshakes with TIME_WAIT socket churn against a shared AsyncOpenAI persistent Keep-Alive connection pool"
---

# Why Is Your Chat AI Connection Surprisingly Slow?

When wiring up an LLM chat backend, you may have noticed a frustrating pattern: once tokens start streaming, the model feels snappy—yet **every single user message pauses for an awkward 200 to 500 ms before the first token appears**. Most teams immediately blame model latency, prompt size, or network congestion. Surprisingly often, the real culprit is your own code hanging up the phone after every single sentence.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://www.rfc-editor.org/rfc/rfc9112.html#section-9.3">RFC 9112 §9.3 (HTTP/1.1 Persistence)</a> · <a href="https://www.python-httpx.org/advanced/clients/">HTTPX Docs: Clients &amp; Connection Pooling</a> · <a href="https://www.python-httpx.org/advanced/resource-limits/">HTTPX Docs: Resource Limits</a> · <a href="https://github.com/openai/openai-python">OpenAI Python SDK (GitHub)</a> · <a href="https://github.com/openai/openai-python#managing-http-resources">OpenAI SDK: Managing HTTP Resources</a></p>

## 1. HTTP/1.1 Keep-Alive Has Always Been On by Default

A common misconception is that persistent connections require special configuration. In reality, ever since HTTP/1.1 debuted in 1997 (RFC 2068 → RFC 2616 → today's [RFC 9112 §9.3](https://www.rfc-editor.org/rfc/rfc9112.html#section-9.3)), **persistent connections (`keep-alive`) have been the standard default**.

Unless either side explicitly sends `Connection: close`, the underlying TCP + TLS tunnel stays open so the next HTTP request reuses it immediately—zero extra handshakes. That is exactly how your web browser loads dozens of scripts, images, and API calls without stalling on every asset.

## 2. Why Your Chat AI Code Accidentally Breaks It

If HTTP/1.1 keeps connections alive by default, why does a chat backend still pay a cold-start penalty on every turn? Because **your code is manually closing the socket pool after every request**.

The classic anti-pattern is placing `async with httpx.AsyncClient() as client:` directly inside a request handler. As soon as that `async with` block exits, the temporary client tears down its connection pool. Every subsequent chat turn is forced to repeat a full **TCP 3-way handshake (1 RTT) + TLS 1.3 handshake (1 RTT—or 2 RTT on TLS 1.2)**, burning hundreds of milliseconds straight onto your Time-To-First-Token (TTFT).

<figure class="hka-diagram">
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 356" width="840" height="356" role="img" aria-label="Per-Request Client vs. Reused Connection Pool (3 Chat Turns)"><rect width="840" height="356" fill="#F0EFEB"/><rect x="8" y="8" width="824" height="340" fill="none" stroke="#DEDDD6" stroke-width="0.8"/><text x="24" y="38" font-family="DejaVu Sans" font-size="16" font-weight="700" fill="#1C1C1A">Per-Request Client vs. Reused Connection Pool (3 Chat Turns)</text><text x="24" y="57" font-family="DejaVu Sans" font-size="11.5" fill="#6A6963">TCP (1 RTT) + TLS 1.3 (1 RTT) handshake overhead vs. warm HTTP/1.1 Keep-Alive reuse</text><line x1="24" y1="70" x2="816" y2="70" stroke="#DEDDD6" stroke-width="0.8"/><text x="24" y="96" font-family="DejaVu Sans" font-size="11" font-weight="700" fill="#65645E">A. NEW CLIENT EVERY CALL  (async with httpx.AsyncClient() inside handler)</text><g><rect x="24" y="112" width="44" height="34" fill="#D8D7D1" stroke="#8F8E88" stroke-width="0.8"/><text x="46" y="133" text-anchor="middle" font-family="DejaVu Sans Mono" font-size="9.5" font-weight="700" fill="#1C1C1A">TCP</text><rect x="68" y="112" width="44" height="34" fill="#B0AFA9" stroke="#6A6963" stroke-width="0.8"/><text x="90" y="133" text-anchor="middle" font-family="DejaVu Sans Mono" font-size="9.5" font-weight="700" fill="#1C1C1A">TLS</text><rect x="112" y="112" width="52" height="34" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1"/><text x="138" y="133" text-anchor="middle" font-family="DejaVu Sans Mono" font-size="9.5" font-weight="700" fill="#1C1C1A">POST</text><rect x="168" y="116" width="48" height="26" fill="none" stroke="#8F8E88" stroke-width="0.8" stroke-dasharray="2.5 2"/><text x="192" y="133" text-anchor="middle" font-family="DejaVu Sans" font-size="9" font-weight="700" fill="#65645E">× CLOSE</text><text x="94" y="164" text-anchor="middle" font-family="DejaVu Sans" font-size="10" font-weight="600" fill="#6A6963">TURN 1</text></g><g><rect x="232" y="112" width="44" height="34" fill="#D8D7D1" stroke="#8F8E88" stroke-width="0.8"/><text x="254" y="133" text-anchor="middle" font-family="DejaVu Sans Mono" font-size="9.5" font-weight="700" fill="#1C1C1A">TCP</text><rect x="276" y="112" width="44" height="34" fill="#B0AFA9" stroke="#6A6963" stroke-width="0.8"/><text x="298" y="133" text-anchor="middle" font-family="DejaVu Sans Mono" font-size="9.5" font-weight="700" fill="#1C1C1A">TLS</text><rect x="320" y="112" width="52" height="34" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1"/><text x="346" y="133" text-anchor="middle" font-family="DejaVu Sans Mono" font-size="9.5" font-weight="700" fill="#1C1C1A">POST</text><rect x="376" y="116" width="48" height="26" fill="none" stroke="#8F8E88" stroke-width="0.8" stroke-dasharray="2.5 2"/><text x="400" y="133" text-anchor="middle" font-family="DejaVu Sans" font-size="9" font-weight="700" fill="#65645E">× CLOSE</text><text x="302" y="164" text-anchor="middle" font-family="DejaVu Sans" font-size="10" font-weight="600" fill="#6A6963">TURN 2</text></g><g><rect x="440" y="112" width="44" height="34" fill="#D8D7D1" stroke="#8F8E88" stroke-width="0.8"/><text x="462" y="133" text-anchor="middle" font-family="DejaVu Sans Mono" font-size="9.5" font-weight="700" fill="#1C1C1A">TCP</text><rect x="484" y="112" width="44" height="34" fill="#B0AFA9" stroke="#6A6963" stroke-width="0.8"/><text x="506" y="133" text-anchor="middle" font-family="DejaVu Sans Mono" font-size="9.5" font-weight="700" fill="#1C1C1A">TLS</text><rect x="528" y="112" width="52" height="34" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1"/><text x="554" y="133" text-anchor="middle" font-family="DejaVu Sans Mono" font-size="9.5" font-weight="700" fill="#1C1C1A">POST</text><rect x="584" y="116" width="48" height="26" fill="none" stroke="#8F8E88" stroke-width="0.8" stroke-dasharray="2.5 2"/><text x="608" y="133" text-anchor="middle" font-family="DejaVu Sans" font-size="9" font-weight="700" fill="#65645E">× CLOSE</text><text x="510" y="164" text-anchor="middle" font-family="DejaVu Sans" font-size="10" font-weight="600" fill="#6A6963">TURN 3</text></g><rect x="648" y="106" width="168" height="58" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="0.8"/><text x="732" y="131" text-anchor="middle" font-family="DejaVu Sans" font-size="14" font-weight="800" fill="#1C1C1A">6 RTT WASTED</text><text x="732" y="150" text-anchor="middle" font-family="DejaVu Sans" font-size="10" fill="#4A4944">Re-handshakes every turn</text><line x1="24" y1="184" x2="816" y2="184" stroke="#DEDDD6" stroke-width="0.8" stroke-dasharray="4 3"/><text x="24" y="210" font-family="DejaVu Sans" font-size="11" font-weight="700" fill="#1C1C1A">B. REUSED CONNECTION POOL  (single AsyncClient / AsyncOpenAI at startup)</text><g><rect x="24" y="226" width="44" height="34" fill="#D8D7D1" stroke="#8F8E88" stroke-width="0.8"/><text x="46" y="247" text-anchor="middle" font-family="DejaVu Sans Mono" font-size="9.5" font-weight="700" fill="#1C1C1A">TCP</text><rect x="68" y="226" width="44" height="34" fill="#B0AFA9" stroke="#6A6963" stroke-width="0.8"/><text x="90" y="247" text-anchor="middle" font-family="DejaVu Sans Mono" font-size="9.5" font-weight="700" fill="#1C1C1A">TLS</text><rect x="112" y="226" width="52" height="34" fill="#1C1C1A"/><text x="138" y="247" text-anchor="middle" font-family="DejaVu Sans Mono" font-size="9.5" font-weight="700" fill="#F0EFEB">POST</text><text x="94" y="278" text-anchor="middle" font-family="DejaVu Sans" font-size="10" font-weight="700" fill="#1C1C1A">TURN 1</text><line x1="164" y1="243" x2="256" y2="243" stroke="#1C1C1A" stroke-width="1.3"/><polygon points="256,239 264,243 256,247" fill="#1C1C1A"/><text x="212" y="236" text-anchor="middle" font-family="DejaVu Sans" font-size="8.5" font-weight="700" fill="#4A4944">KEEP-ALIVE ──▶</text><rect x="264" y="226" width="68" height="34" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1"/><text x="298" y="247" text-anchor="middle" font-family="DejaVu Sans" font-size="9" font-weight="700" fill="#1C1C1A">REUSE 0ms</text><rect x="332" y="226" width="52" height="34" fill="#1C1C1A"/><text x="358" y="247" text-anchor="middle" font-family="DejaVu Sans Mono" font-size="9.5" font-weight="700" fill="#F0EFEB">POST</text><text x="324" y="278" text-anchor="middle" font-family="DejaVu Sans" font-size="10" font-weight="700" fill="#1C1C1A">TURN 2</text><line x1="384" y1="243" x2="476" y2="243" stroke="#1C1C1A" stroke-width="1.3"/><polygon points="476,239 484,243 476,247" fill="#1C1C1A"/><text x="432" y="236" text-anchor="middle" font-family="DejaVu Sans" font-size="8.5" font-weight="700" fill="#4A4944">KEEP-ALIVE ──▶</text><rect x="484" y="226" width="68" height="34" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1"/><text x="518" y="247" text-anchor="middle" font-family="DejaVu Sans" font-size="9" font-weight="700" fill="#1C1C1A">REUSE 0ms</text><rect x="552" y="226" width="52" height="34" fill="#1C1C1A"/><text x="578" y="247" text-anchor="middle" font-family="DejaVu Sans Mono" font-size="9.5" font-weight="700" fill="#F0EFEB">POST</text><text x="544" y="278" text-anchor="middle" font-family="DejaVu Sans" font-size="10" font-weight="700" fill="#1C1C1A">TURN 3</text></g><rect x="648" y="220" width="168" height="58" fill="#1C1C1A"/><text x="732" y="245" text-anchor="middle" font-family="DejaVu Sans" font-size="14" font-weight="800" fill="#F0EFEB">2 RTT ONCE</text><text x="732" y="264" text-anchor="middle" font-family="DejaVu Sans" font-size="9.5" fill="#C6C5BF">-67% on 3 turns (-90% on 10)</text><rect x="24" y="298" width="10" height="10" fill="#D8D7D1" stroke="#8F8E88" stroke-width="0.7"/><text x="40" y="307" font-family="DejaVu Sans Mono" font-size="9.5" fill="#4A4944">TCP 3-WAY</text><rect x="122" y="298" width="10" height="10" fill="#B0AFA9" stroke="#6A6963" stroke-width="0.7"/><text x="138" y="307" font-family="DejaVu Sans Mono" font-size="9.5" fill="#4A4944">TLS HANDSHAKE</text><rect x="244" y="298" width="10" height="10" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="0.9"/><text x="260" y="307" font-family="DejaVu Sans Mono" font-size="9.5" fill="#4A4944">POOL REUSE (0ms)</text><rect x="384" y="298" width="10" height="10" fill="#1C1C1A"/><text x="400" y="307" font-family="DejaVu Sans Mono" font-size="9.5" fill="#4A4944">HTTP POST / LLM API</text><line x1="24" y1="320" x2="816" y2="320" stroke="#DEDDD6" stroke-width="0.8"/><text x="24" y="338" font-family="DejaVu Sans Mono" font-size="9.5" font-weight="600" letter-spacing="0.8" fill="#8F8E88">CONNECTION TIMELINE · RFC 9112 KEEP-ALIVE · MONO-EDITORIAL SCHEMATIC</text></svg>
<figcaption>Three consecutive chat turns: creating a new client per request repeats TCP + TLS setup and immediately tears down the socket; a shared connection pool pays the handshake cost once and reuses warm sockets on turns 2..N.</figcaption>
</figure>

Try the simulator below to see how quickly wasted handshakes add up—especially when your backend runs in Asia or Europe while calling a US-hosted LLM endpoint (`140–180 ms` RTT):

<section class="hka-sim" data-hka-sim data-lang="en" aria-labelledby="hka-sim-title">
  <div class="hka-head">
    <div>
      <span class="hka-kicker">INTERACTIVE SIMULATOR // HTTP/1.1 KEEP-ALIVE vs. PER-REQUEST CLIENT</span>
      <h3 class="hka-title" id="hka-sim-title">How Many Milliseconds Does Each Chat Turn Waste?</h3>
      <p class="hka-sub">Pick a network RTT, TLS version, and conversation length to compare cold per-call clients against a warm connection pool.</p>
    </div>
    <span class="hka-badge">INTERACTIVE · HTML/CSS/JS</span>
  </div>
  <div class="hka-controls">
    <div>
      <span class="hka-label">1. Network Round-Trip Time (RTT)</span>
      <div class="hka-chip-row" role="group" aria-label="Select network RTT">
        <button type="button" class="hka-chip" data-hka-rtt="20" aria-pressed="false">20ms · Same-Region</button>
        <button type="button" class="hka-chip" data-hka-rtt="80" aria-pressed="false">80ms · Cross-Region</button>
        <button type="button" class="hka-chip" data-hka-rtt="160" aria-pressed="true">160ms · Trans-Pacific</button>
      </div>
    </div>
    <div>
      <span class="hka-label">2. TLS Handshake Version</span>
      <div class="hka-chip-row" role="group" aria-label="Select TLS version">
        <button type="button" class="hka-chip" data-hka-tls="1.3" aria-pressed="true">TLS 1.3 (1-RTT)</button>
        <button type="button" class="hka-chip" data-hka-tls="1.2" aria-pressed="false">TLS 1.2 (2-RTT)</button>
      </div>
    </div>
    <div class="hka-ctrl-full">
      <div class="hka-slider-wrap">
        <label class="hka-label" for="hka-turns-range">3. Conversation Turns</label>
        <input id="hka-turns-range" class="hka-range" type="range" min="1" max="10" value="5" data-hka-turns />
        <span class="hka-turns-val" data-hka-turns-val>5 turns</span>
      </div>
      <button type="button" class="hka-replay" data-hka-replay>Replay Timeline</button>
    </div>
  </div>
  <div class="hka-legend">
    <span class="hka-leg-item"><span class="hka-swatch hka-swatch--tcp"></span>TCP 3-Way (1×RTT)</span>
    <span class="hka-leg-item"><span class="hka-swatch hka-swatch--tls"></span>TLS Handshake (1–2×RTT)</span>
    <span class="hka-leg-item"><span class="hka-swatch hka-swatch--warm"></span>Pool Reuse (0ms)</span>
    <span class="hka-leg-item"><span class="hka-swatch hka-swatch--api"></span>API First-Token Base (180ms)</span>
  </div>
  <div class="hka-compare">
    <div class="hka-track">
      <div class="hka-track-head">
        <span class="hka-track-title">New Client Every Call</span>
        <span class="hka-track-code">async with AsyncClient()</span>
      </div>
      <div class="hka-bars" data-hka-bars="bad"></div>
    </div>
    <div class="hka-track hka-track--good">
      <div class="hka-track-head">
        <span class="hka-track-title">Reused Connection Pool</span>
        <span class="hka-track-code">lifespan / shared AsyncOpenAI()</span>
      </div>
      <div class="hka-bars" data-hka-bars="good"></div>
    </div>
  </div>
  <div class="hka-metrics">
    <div class="hka-metric">
      <span class="hka-metric-k">Per-Turn Handshake</span>
      <span class="hka-metric-v" data-hka-m="per-turn">+320 ms</span>
    </div>
    <div class="hka-metric">
      <span class="hka-metric-k">New Client Total</span>
      <span class="hka-metric-v" data-hka-m="bad-total">1,600 ms</span>
    </div>
    <div class="hka-metric">
      <span class="hka-metric-k">Pool Reuse Total</span>
      <span class="hka-metric-v" data-hka-m="good-total">320 ms</span>
    </div>
    <div class="hka-metric hka-metric--ink">
      <span class="hka-metric-k">Latency Saved</span>
      <span class="hka-metric-v" data-hka-m="saved">1,280 ms (-80%)</span>
    </div>
  </div>
  <p class="hka-note" data-hka-note></p>
  <div class="hka-foot">
    <span>MODEL · TCP 1 RTT + TLS 1.3 (1 RTT) / TLS 1.2 (2 RTT)</span>
    <span>CONSTANT 180 MS BASELINE API PROCESSING FOR COMPARISON</span>
  </div>
</section>

## 3. The Fix: Create One Client at Startup and Reuse the Pool

The fix is straightforward: **scope `httpx.AsyncClient` to your application lifecycle** (for example, inside FastAPI's `lifespan`), share its connection pool across all incoming requests, and cleanly close it on shutdown with `await client.aclose()`.

```python
import httpx
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request

# ❌ Bad: builds and destroys a fresh client & pool on every single call
async def chat_bad(payload: dict):
    async with httpx.AsyncClient() as client:
        resp = await client.post("https://api.example.com/v1/chat", json=payload)
        return resp.json()

# ✅ Good: create one long-lived AsyncClient at startup and reuse its pool
@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.http = httpx.AsyncClient(
        limits=httpx.Limits(
            max_connections=100,           # Max concurrent sockets (default 100)
            max_keepalive_connections=20,  # Warm idle pool size (default 20)
            keepalive_expiry=30.0,         # Idle socket TTL in seconds (default is 5s!)
        ),
        timeout=httpx.Timeout(30.0, connect=5.0),
    )
    yield
    await app.state.http.aclose()

app = FastAPI(lifespan=lifespan)

@app.post("/chat")
async def chat_good(payload: dict, request: Request):
    resp = await request.app.state.http.post(
        "https://api.example.com/v1/chat",
        json=payload,
    )
    return resp.json()
```

> **One subtle default worth tuning:** Per the [HTTPX Resource Limits docs](https://www.python-httpx.org/advanced/resource-limits/), `keepalive_expiry` defaults to just **5 seconds**. In a low-traffic personal chat app, a user often takes more than 5 seconds to read and type the next message—causing idle sockets to expire right before the next turn. Raising `keepalive_expiry` to `30.0` seconds (aligned with upstream idle timeouts) keeps even human-paced conversations warm.

## 4. The Exact Same Rule Applies to `OpenAI()` / `AsyncOpenAI()`

Using the official [`openai/openai-python`](https://github.com/openai/openai-python) SDK? **The exact same rule holds.** Under the hood, `OpenAI()` and `AsyncOpenAI()` are built on an HTTPX/HTTPX2 connection pool:

- **Instantiate `OpenAI()` or `AsyncOpenAI()` once and reuse it:** The SDK automatically maintains a warm pool of persistent connections across every `responses.create()` or `chat.completions.create()` call.
- **Instantiate `AsyncOpenAI()` inside every request handler:** You create a brand-new connection pool for one call and leave it for garbage collection—falling straight back to cold short-lived connections and throwing away pooling completely.

```python
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from openai import AsyncOpenAI

# ❌ Bad: instantiates a brand-new AsyncOpenAI() pool on every request
async def ask_bad(prompt: str):
    client = AsyncOpenAI()  # Cold handshake every single turn!
    return await client.responses.create(model="gpt-5.4", input=prompt)

# ✅ Good: share one AsyncOpenAI() singleton across the app lifecycle
@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.openai = AsyncOpenAI()
    yield
    await app.state.openai.close()

app = FastAPI(lifespan=lifespan)

@app.post("/ask")
async def ask_good(prompt: str, request: Request):
    resp = await request.app.state.openai.responses.create(
        model="gpt-5.4",
        input=prompt,
    )
    return {"text": resp.output_text}
```

The official SDK README ([Managing HTTP Resources](https://github.com/openai/openai-python#managing-http-resources)) explicitly recommends closing `AsyncOpenAI` via an application-level `async with` or `await client.close()` before shutting down the event loop—never spinning up and discarding a client per request.

## 5. Four Core Benefits of Connection Pool Reuse

Moving client creation out of your request handler and into application startup delivers four immediate engineering wins:

1. **Lower TTFT & tail latency:** Skip repeated TCP + TLS handshakes—saving 2 to 3 RTTs (**100–400ms+** on cross-region or trans-oceanic LLM calls) on every turn after the first.
2. **Lower CPU usage:** TLS handshakes require expensive asymmetric key exchange (ECDHE) and certificate-chain verification; connection reuse turns $O(N)$ crypto overhead into $O(1)$.
3. **No ephemeral port exhaustion or `TIME_WAIT` storms:** Rapidly opening and closing short-lived sockets under concurrency piles up OS sockets in `TIME_WAIT` (typically for 60 seconds), which can exhaust ephemeral ports and trigger sudden connection failures.
4. **Predictable concurrency & lifecycle control:** Explicit `httpx.Limits` (`max_connections`, `max_keepalive_connections`, `keepalive_expiry`) protect both your own workers and upstream API gateways during traffic spikes.

Before swapping models or rewriting prompts next time your chat AI feels oddly sluggish, check whether your handler is quietly instantiating a fresh `AsyncClient()` or `AsyncOpenAI()` on every turn. Hoisting that single line to startup is often the fastest 200–400 ms TTFT win you will ever ship.

<p class="mfig-source-note"><span class="mfig-source-label">REFERENCES &amp; PRIMARY LINKS</span> <a href="https://www.rfc-editor.org/rfc/rfc9112.html#section-9.3">RFC 9112 §9.3: HTTP/1.1 Persistence</a> · <a href="https://www.python-httpx.org/advanced/clients/">HTTPX Advanced Usage: Clients</a> · <a href="https://www.python-httpx.org/advanced/resource-limits/">HTTPX Resource Limits</a> · <a href="https://github.com/openai/openai-python">openai/openai-python (GitHub)</a> · <a href="https://github.com/openai/openai-python#configuring-the-http-client">Configuring the HTTP client</a> · <a href="https://github.com/openai/openai-python#managing-http-resources">Managing HTTP resources</a></p>

<script defer src="/js/http-keepalive-demo.js"></script>
