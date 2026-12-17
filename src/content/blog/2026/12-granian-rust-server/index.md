---
title: "Granian Deep Dive: Inside the Rust HTTP Server for Python (RSGI, ASGI, WSGI & Benchmarks)"
description: "A complete engineering guide to Granian: how Tokio, Hyper, rustls, and PyO3 power RSGI 2.0, ASGI/3, and WSGI workloads, complete with 2026 benchmarks, Free-threaded Python 3.14 scaling, CLI flags, and Python APIs."
pubDate: 2026-12-17T22:55:00+01:00
category: "Backend"
tags: ["Granian", "Python", "Rust", "RSGI", "ASGI", "WSGI", "PyO3", "Tokio", "Hyper", "Performance"]
keywords: ["Granian", "Rust HTTP Server", "Python Web Server", "RSGI", "ASGI", "WSGI", "PyO3", "Tokio", "Hyper", "rustls", "uvloop", "Free-threaded Python", "Python 3.14", "Uvicorn", "Gunicorn", "Hypercorn", "Benchmarks"]
featured: false
author: "Alex.Hsiao"
readTime: "15 min read"
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover for Granian Rust HTTP server for Python deep dive illustrating Tokio, Hyper, PyO3, and RSGI/ASGI/WSGI throughput"
---

For over a decade, serving Python web applications in production meant stacking a reverse proxy in front of a Python-managed socket loop—such as Gunicorn, uWSGI, or Uvicorn—where HTTP parsing, Transport Layer Security (TLS) handshakes, and connection scheduling still competed with application logic inside the Python process. **Granian** (`emmett-framework/granian`, BSD-3-Clause, created by Giovanni Barillari under the Emmett Framework ecosystem) flips that architecture on its head: it is a **Rust-native HTTP server for Python** built on **Tokio** (an asynchronous Rust runtime), **Hyper** (a low-level Rust HTTP engine), and **rustls** (a memory-safe TLS library), bridged directly to Python via **PyO3** (a Rust-to-Python binding framework).

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://github.com/emmett-framework/granian" target="_blank" rel="noopener noreferrer">emmett-framework/granian (GitHub Repository)</a> · <a href="https://github.com/emmett-framework/granian/releases/tag/v2.8.10" target="_blank" rel="noopener noreferrer">Granian v2.8.10 Release Notes</a> · <a href="https://pypi.org/project/granian/" target="_blank" rel="noopener noreferrer">Granian on PyPI</a> · <a href="https://github.com/emmett-framework/granian/blob/master/docs/spec/RSGI.md" target="_blank" rel="noopener noreferrer">RSGI Specification (v2.0)</a> · <a href="https://github.com/emmett-framework/granian/blob/master/benchmarks/vs.md" target="_blank" rel="noopener noreferrer">Official Server Benchmarks (vs.md)</a> · <a href="https://github.com/emmett-framework/granian/blob/master/benchmarks/README.md" target="_blank" rel="noopener noreferrer">Benchmark Methodology (README.md)</a> · <a href="https://github.com/emmett-framework/granian/blob/master/benchmarks/concurrency.md" target="_blank" rel="noopener noreferrer">GIL &amp; Free-threaded Scaling (concurrency.md)</a> · <a href="https://emmett.sh" target="_blank" rel="noopener noreferrer">Emmett Framework</a></p>

By moving socket I/O, HTTP/1.1 and HTTP/2 (the multiplexed binary evolution of HTTP) framing, static file serving, and TLS termination into compiled Rust threads—and exposing a single binary package across Python's three gateway interfaces: **RSGI** (Rust Server Gateway Interface), **ASGI** (Asynchronous Server Gateway Interface), and **WSGI** (Web Server Gateway Interface)—Granian eliminates layers of Python-side overhead while remaining a drop-in replacement for existing FastAPI, Starlette, Litestar, Django, and Flask deployments.

<figure class="mfig-frame"><img src="/images/granian-rust-server/granian-official-banner.avif" alt="Official Granian project banner featuring the Rust HTTP server for Python branding" width="1067" height="600" loading="eager" /><figcaption>FIG 01 // Granian: a single Rust-powered HTTP server supporting RSGI, ASGI/3, and WSGI applications. Source: emmett-framework/granian.</figcaption></figure>

---

## 1. Why Granian Exists: Moving the Network Plane Out of Python

Traditional Python web servers suffer from a structural bottleneck: even when they wrap C libraries like `httptools` or `libuv`, the server's HTTP state machine, request/response dictionary allocation, and **backpressure** (flow control that limits or slows incoming work when workers are saturated) bookkeeping still execute in Python or cross the C-API boundary repeatedly per header and body chunk.

Granian was designed around four goals:

1. **A single, unified Rust network plane** handling HTTP/1.1, HTTP/2 (with HTTP/3—the QUIC-based next-generation HTTP protocol—noted in Granian's roadmap/rationale as *"and eventually 3"*, while the current `--http` flag supports `auto`, `1`, and `2`), **WebSockets** (persistent, full-duplex communication channels over a single TCP connection), and TLS without requiring a separate Python supervisor process.
2. **One server across three Python gateway protocols**:
   - **WSGI (Web Server Gateway Interface)**: Synchronous PEP 3333 standard used by Flask, Django (sync), and Pyramid.
   - **ASGI (Asynchronous Server Gateway Interface)**: Asynchronous standard (ASGI/3) used by FastAPI, Starlette, Litestar, and Django (async).
   - **RSGI (Rust Server Gateway Interface)**: Granian's own protocol (currently **RSGI v2.0**) designed specifically to minimize object allocation and **Foreign Function Interface (`FFI`)** (cross-language call boundary) round-trips between Rust and Python.
3. **Predictable tail latency (`p99`, 99th-percentile latency)**: Bounding in-flight work via native backpressure before requests ever queue up inside Python's event loop or thread pool.
4. **First-class readiness for Free-threaded Python**: Supporting both standard **Global Interpreter Lock (`GIL`)** builds (where a mutex allows only one thread to execute Python bytecode at a time) and **Free-threaded Python** (`PEP 703` no-GIL builds, such as Python 3.14t, enabling true multi-thread parallelism) across multiple workers and runtime threads.

> **Companion Reading:** If you are tuning the Python event loop beneath Granian's ASGI or RSGI workers, see our deep dive on [uvloop internals and libuv integration](/blog/2026/12-python-uvloop/) and our step-by-step [Granian + uvloop production setup guide](/blog/2026/12-granian-uvloop-setup/).

---

## 2. Inside Granian's Rust Architecture

Granian's internal pipeline cleanly separates network I/O from Python execution using four Rust crates and a thin **PyO3** bridge.

<figure class="mfig-frame"><img src="/images/granian-rust-server/granian-rust-architecture.svg" alt="Granian architecture diagram showing Tokio, Hyper, rustls, and Static File Offload in Rust feeding through the PyO3 FFI bridge to RSGI 2.0, ASGI/3, and WSGI Python workers" width="960" height="440" loading="lazy" /><figcaption>FIG 02 // Granian's Rust-to-Python execution pipeline: Tokio I/O, Hyper HTTP framing, rustls termination, static file offload, and the PyO3 FFI bridge into RSGI 2.0, ASGI/3, and WSGI.</figcaption></figure>

### Core Rust Components

- **[Tokio](https://github.com/tokio-rs/tokio) (Asynchronous Rust Runtime)**: Drives non-blocking TCP/Unix-socket acceptors, timers, and multi-threaded task scheduling (`--runtime-threads`). By default, Granian runs a single-threaded Tokio runtime per worker (`--runtime-mode st`) or a multi-threaded Tokio runtime (`--runtime-mode mt`) depending on your workload profile.
- **[Hyper](https://github.com/hyperium/hyper) (HTTP/1.1 & HTTP/2 Engine)**: Parses HTTP/1.1 and HTTP/2 frames in zero-allocation Rust buffers, handles header validation, connection keep-alive, and HTTP/2 stream multiplexing before Python sees a single byte.
- **rustls (Memory-Safe TLS & mTLS)**: Handles Transport Layer Security (`TLS`) and **mutual TLS (`mTLS`)** (where both client and server verify each other's certificates) directly in Rust without OpenSSL runtime dependencies. Private keys must be provided in **`PKCS#8`** (Public-Key Cryptography Standards #8, the standard private-key syntax format) format.
- **Static File Offload**: When configured via `--static-path-route` and `--static-path-mount`, Granian serves static assets directly from Tokio/Hyper—completely bypassing Python and the **GIL**—and in RSGI mode supports **`pathsend`**, allowing Python handlers to return a filesystem path so Rust streams the file directly.
- **[PyO3](https://pyo3.rs/) (Rust-to-Python FFI Bridge)**: Translates Hyper requests into Python scopes and invokes either RSGI callbacks, ASGI coroutines, or WSGI callables. Memory allocators such as **`jemalloc`** or **`mimalloc`** can be enabled at build/runtime to reduce heap fragmentation under high-concurrency Rust+Python workloads.

### Why RSGI 2.0 Outperforms ASGI in Overhead-Sensitive Paths

Under **ASGI**, every HTTP request allocates a nested Python `dict` (`scope`) with byte-encoded header tuples `(b"name", b"value")`, spawns an async task, and exchanges `receive()` / `send()` event dictionaries across the FFI boundary multiple times per request.

**RSGI v2.0** (`docs/spec/RSGI.md`) replaces those per-message dictionaries with typed, Rust-backed **Scope** and **Protocol (`proto`)** objects exposed via PyO3:
- Headers are accessed lazily or via lightweight key-value views rather than eagerly allocating `list[tuple[bytes, bytes]]`.
- Responses are sent with direct method calls (`proto.response_str(...)`, `proto.response_bytes(...)`, `proto.response_file(...)`, or streaming via `proto.response_stream(...)`) instead of constructing `{"type": "http.response.start", ...}` dicts.

---

## 3. Official 2026 Benchmarks: Granian vs. Uvicorn, Gunicorn, uWSGI & Hypercorn

The official Granian benchmark suite (`benchmarks/vs.md`, `benchmarks/README.md`, `benchmarks/concurrency.md`, updated **December 16, 2026**) evaluates **Granian 3.0.0** on an **AMD Ryzen 7 5700X**, **Gentoo Linux 6.18.65**, and **Python 3.14**, driven by `oha` for 10 seconds per test with 1 worker (`--runtime-threads 2` for Granian, `uvloop` enabled for async servers).

> **Version Note:** The latest tagged GitHub/PyPI release at the time of writing is **`v2.8.10`** (2026-12-03), while the `master` branch benchmark suite already records **`Granian 3.0.0`** numbers on Python 3.14.

### ASGI HTTP/1.1, HTTP/2 & Static File Responses

<figure class="mfig-frame"><img src="/images/granian-rust-server/granian-vs-servers-bench.svg" alt="Bar chart comparing Granian ASGI against Uvicorn httptools, Uvicorn zttp, Gunicorn ASGI, Uvicorn h11, and Hypercorn for HTTP/1.1 and HTTP/2 10KB GET requests" width="960" height="520" loading="lazy" /><figcaption>FIG 03 // Official ASGI 10KB GET benchmarks (c128, 1 worker, Python 3.14, oha 10s). Granian sustains 151,666 RPS (requests per second) on HTTP/1.1 and 144,717 RPS on HTTP/2. Source: emmett-framework/granian/benchmarks/vs.md.</figcaption></figure>

| Benchmark Scenario (1 Worker, `oha` 10s) | Server / Stack | Throughput (`RPS`, req/s) | Latency Notes |
|---|---|---|---|
| **ASGI HTTP/1.1** (10KB GET, `c128`) | **Granian ASGI** | **151,666** | `0.843 ms` avg, `1.216 ms` `p99` |
| ASGI HTTP/1.1 (10KB GET, `c128`) | Uvicorn (`httptools`) | 48,345 | ~3.1× slower than Granian |
| ASGI HTTP/1.1 (10KB GET, `c128`) | Uvicorn (`zttp`) | 39,914 | — |
| ASGI HTTP/1.1 (10KB GET, `c128`) | Gunicorn ASGI | 34,253 | — |
| ASGI HTTP/1.1 (10KB GET, `c128`) | Uvicorn (`h11`) | 11,558 | Pure-Python HTTP parser |
| ASGI HTTP/1.1 (10KB GET, `c128`) | Hypercorn | 7,798 | — |
| **ASGI Echo** (10KB POST, `c128`) | **Granian ASGI** vs Uvicorn (`httptools`) | **75,799** vs 35,330 | >2.1× faster request body round-trip |
| **ASGI HTTP/2** (10KB GET, `c128`) | **Granian ASGI** | **144,717** | Minimal drop vs HTTP/1.1 |
| ASGI HTTP/2 (10KB GET, `c128`) | Uvicorn (`zttp`) | 28,951 | ~5.0× slower than Granian |
| ASGI HTTP/2 (10KB GET, `c128`) | Gunicorn ASGI | 6,816 | — |
| ASGI HTTP/2 (10KB GET, `c128`) | Hypercorn | 6,002 | — |
| **ASGI File Response** (~50KB JPEG, `c128`) | **Granian (`pathsend`)** vs Uvicorn (`httptools`) | **93,981** vs 24,744 | ~3.8× faster via Rust file streaming |

### WSGI Throughput & WebSockets Broadcast

<figure class="mfig-frame"><img src="/images/granian-rust-server/granian-wsgi-ws-bench.svg" alt="Bar chart comparing Granian WSGI against uWSGI, Gunicorn gevent, and Gunicorn gthread, plus WebSockets 1KB broadcast across Granian RSGI, Granian ASGI, Uvicorn, Gunicorn, and Hypercorn" width="960" height="400" loading="lazy" /><figcaption>FIG 04 // Official WSGI 10KB GET (c64, --blocking-threads 1) and WebSockets 1KB broadcast (64 clients) benchmarks. Source: emmett-framework/granian/benchmarks/vs.md.</figcaption></figure>

- **WSGI HTTP/1.1 (`c64`, `--blocking-threads 1`)**: Granian WSGI achieves **`237,032 RPS`**, compared to uWSGI (`12,256 RPS`), Gunicorn `gevent` (`11,210 RPS`), and Gunicorn `gthread` (`8,639 RPS`)—nearly **20× higher** throughput in single-worker synthetic microbenchmarks because Hyper handles keep-alive, parsing, and socket multiplexing natively in Rust.
- **WebSockets Broadcast (1KB payload, 64 clients)**: Granian RSGI delivers **`250,916` recv msg/s** and Granian ASGI delivers **`245,238` recv msg/s**, ahead of Uvicorn `h11` (`138,190`), Gunicorn ASGI (`130,449`), and Hypercorn (`91,795`).
- **Internal Interface Comparison (1KB GET)**: Within Granian itself, **WSGI** hits **`292,547 RPS`**, **RSGI** hits **`274,223 RPS`**, and **ASGI** hits **`167,401 RPS`**—clearly quantifying the per-request dictionary and coroutine allocation tax of ASGI compared to RSGI and WSGI.

### GIL vs. Free-Threaded Python 3.14 Scaling

Granian's `concurrency.md` benchmark compares multi-worker scaling (`1 -> 2 -> 4` workers, 1KB GET) on standard **GIL** Python 3.14 versus **Free-threaded Python 3.14**:

| Runtime & Interface | 1 Worker (`RPS`) | 2 Workers (`RPS`) | 4 Workers (`RPS`) | Scaling Observation |
|---|---:|---:|---:|---|
| **GIL Python 3.14 — RSGI** | 272,328 | 378,036 | 354,622 | Peaks at 2 workers on 1KB micro-payload |
| **GIL Python 3.14 — ASGI** | 161,534 | 258,200 | 348,255 | Near-linear scaling to 4 workers |
| **Free-threaded Python 3.14 — RSGI** | 281,618 | 349,034 | 356,224 | Higher 1-worker baseline, smooth 4-worker plateau |
| **Free-threaded Python 3.14 — ASGI** | 243,712 | 270,113 | 340,585 | **+50.9% higher 1-worker ASGI** vs GIL build |

Notice that on single-worker ASGI, Free-threaded Python 3.14 starts **50.9% faster** (`243,712` vs `161,534 RPS`) because Tokio runtime threads and Python execution suffer less GIL contention, while multi-worker RSGI converges around ~355k RPS as kernel socket saturation takes over.

---

## 4. Installation, CLI (Command-Line Interface) Flags & Production Configuration

Install Granian from PyPI with `pip` or `uv`:

```bash
# Minimal installation
pip install granian

# With uvloop (recommended on Linux/macOS for ASGI/RSGI) and process naming
pip install "granian[uvloop,pname]"

# Or with uv
uv add "granian[uvloop,pname]"
```

Optional extras include `uvloop`, `rloop` (Rust-backed Python event loop), `pname` (`setproctitle` for readable `ps` worker names), and `reload` (watchfiles-based auto-reload for development).

### Essential CLI Flags

```bash
granian \
  --interface asgi \
  --http auto \
  --host 0.0.0.0 \
  --port 8000 \
  --workers 4 \
  --runtime-threads 2 \
  --runtime-mode st \
  --backpressure 256 \
  --static-path-route /static \
  --static-path-mount ./public \
  --metrics \
  --metrics-port 9090 \
  app:app
```

| Flag | Options / Example | Purpose |
|---|---|---|
| `--interface` | `rsgi`, `asgi`, `asginl`, `wsgi` | Selects gateway protocol (`asginl` disables ASGI lifespan) |
| `--http` | `auto`, `1`, `2` | Sets HTTP protocol version (`auto` negotiates HTTP/2 over TLS ALPN or h2c; HTTP/3 is roadmap-only) |
| `--workers` | Integer (e.g. `4`) | Number of OS worker processes |
| `--runtime-threads` | Integer (e.g. `1` or `2`) | Tokio runtime threads per worker |
| `--runtime-mode` | `st` (single-thread), `mt` (multi-thread) | Tokio scheduler mode per worker |
| `--backpressure` | Integer (e.g. `256`) | Max concurrent in-flight requests per worker before applying TCP backpressure |
| `--static-path-route` / `--static-path-mount` | `/static` + `./public` | Offloads static file serving directly to Rust without entering Python |
| `--metrics` / `--metrics-port` | Boolean + port (`9090`) | Exposes a **Prometheus** (open-source time-series monitoring system) metrics endpoint (`/metrics`) for connections, requests, and worker state |
| `--ssl-certificate` / `--ssl-keyfile` | PEM cert + **PKCS#8** private key | Enables rustls TLS (and `--ssl-ca` / `--ssl-client-verify` for **mTLS**) |

---

## 5. Minimal RSGI 2.0 App & Python Programmatic APIs

### Minimal RSGI v2.0 Application (`rsgi_app.py`)

```python
async def app(scope, proto):
    if scope.proto == "http":
        if scope.path == "/health":
            proto.response_str(
                status=200,
                headers=[("content-type", "text/plain; charset=utf-8")],
                body="ok",
            )
            return

        if scope.path == "/asset":
            # Offloads file streaming directly to Rust (pathsend)
            proto.response_file(
                status=200,
                headers=[("content-type", "image/jpeg")],
                file="./assets/sample.jpg",
            )
            return

        proto.response_str(
            status=200,
            headers=[("content-type", "application/json")],
            body='{"server":"granian","protocol":"rsgi-2.0"}',
        )
```

Run it with:

```bash
granian --interface rsgi --port 8000 rsgi_app:app
```

### Programmatic Python APIs: `Granian` vs. `Server`

Granian provides two Python entrypoints depending on whether you want a multi-process CLI-equivalent launcher or an embeddable async server:

```python
# 1) Process-managed launcher (multi-worker capable)
from granian import Granian
from granian.constants import Interfaces, HTTPModes

if __name__ == "__main__":
    Granian(
        "app:app",
        address="0.0.0.0",
        port=8000,
        interface=Interfaces.ASGI,
        http=HTTPModes.auto,
        workers=4,
        runtime_threads=2,
    ).serve()
```

```python
# 2) Embeddable asyncio Server (single-process, great for custom lifecycles & tests)
import asyncio
from granian.server import Server
from granian.constants import Interfaces

async def app(scope, proto):
    proto.response_str(200, [("content-type", "text/plain")], "embedded granian")

async def main():
    server = Server(
        app,
        address="127.0.0.1",
        port=8000,
        interface=Interfaces.RSGI,
    )
    await server.serve()

if __name__ == "__main__":
    asyncio.run(main())
```

---

## 6. When to Choose Granian (and Practical Trade-offs)

- **Choose Granian when** you want higher HTTP/1.1, HTTP/2, WebSocket, or WSGI throughput per CPU core, predictable `p99` latency under burst traffic via native `--backpressure`, built-in **Prometheus** metrics, or zero-dependency **rustls** TLS/mTLS and static file offloading.
- **Keep an eye on**:
  - **PKCS#8 keys**: `rustls` requires PKCS#8 private keys (`openssl pkcs8 -topk8 -nocrypt ...` if you have legacy RSA `PKCS#1` keys).
  - **HTTP/3**: Mentioned in Granian's design rationale, but not yet exposed in `--http` (`auto`, `1`, `2`). Terminate HTTP/3 (QUIC) at your edge proxy (Cloudflare, Envoy, Caddy, or Nginx) if required today.
  - **Memory allocators**: For long-running high-RPS containers, pairing Granian with `uvloop` and testing `jemalloc`/`mimalloc` helps keep RSS stable.

<p class="mfig-source-note"><strong>Primary Sources &amp; References:</strong> <a href="https://github.com/emmett-framework/granian" target="_blank" rel="noopener noreferrer">emmett-framework/granian (GitHub)</a> · <a href="https://github.com/emmett-framework/granian/releases/tag/v2.8.10" target="_blank" rel="noopener noreferrer">Granian v2.8.10 Release</a> · <a href="https://pypi.org/project/granian/" target="_blank" rel="noopener noreferrer">Granian on PyPI</a> · <a href="https://github.com/emmett-framework/granian/blob/master/docs/spec/RSGI.md" target="_blank" rel="noopener noreferrer">RSGI v2.0 Specification</a> · <a href="https://github.com/emmett-framework/granian/blob/master/benchmarks/vs.md" target="_blank" rel="noopener noreferrer">Benchmarks: vs.md</a> · <a href="https://github.com/emmett-framework/granian/blob/master/benchmarks/README.md" target="_blank" rel="noopener noreferrer">Benchmarks: README.md</a> · <a href="https://github.com/emmett-framework/granian/blob/master/benchmarks/concurrency.md" target="_blank" rel="noopener noreferrer">Benchmarks: concurrency.md</a> · <a href="https://emmett.sh" target="_blank" rel="noopener noreferrer">Emmett Framework</a> · <a href="https://github.com/tokio-rs/tokio" target="_blank" rel="noopener noreferrer">Tokio</a> · <a href="https://github.com/hyperium/hyper" target="_blank" rel="noopener noreferrer">Hyper</a> · <a href="https://pyo3.rs/" target="_blank" rel="noopener noreferrer">PyO3</a> · Companion Guides: <a href="/blog/2026/12-python-uvloop/">uvloop Deep Dive</a> · <a href="/blog/2026/12-granian-uvloop-setup/">Granian + uvloop Setup Guide</a></p>
