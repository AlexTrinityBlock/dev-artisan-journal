---
title: "Enabling uvloop in Granian: Installation, Loop Precedence, Dual-Loop Architecture, and Benchmarks"
description: "A practical guide to running Granian with uvloop: why granian[all] excludes uvloop, CLI and Python API setup, --loop auto precedence in granian/_loops.py, how Rust Tokio/Hyper pairs with libuv, Python 3.14 benchmark gains, and container tuning."
pubDate: 2026-12-17T22:55:00+08:00
category: "Engineering"
tags: ["Granian", "uvloop", "Python", "Rust", "ASGI", "RSGI", "Performance", "Containers"]
keywords: ["Granian uvloop", "granian[uvloop]", "granian --loop uvloop", "GRANIAN_LOOP", "granian _loops.py", "rloop", "zuvloop", "winloop", "Tokio Hyper PyO3", "ASGI", "RSGI", "Python 3.14 free-threaded", "Uvicorn vs Granian", "libuv"]
featured: false
author: "Alex.Hsiao"
readTime: "12 min read"
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover for enabling uvloop in Granian, illustrating the Rust Tokio/Hyper and Python libuv dual-loop execution path and loop selection"
---

If you are migrating a Python web service from Uvicorn or Gunicorn to **[Granian](/blog/2026/12-granian-rust-server/)**—the Rust-based HTTP server built by the Emmett Framework team—one of the first operational questions is whether you still need **[`uvloop`](/blog/2026/12-python-uvloop/)** and how to guarantee it is actually active in production. Even though Granian offloads network socket I/O and HTTP parsing to Rust, switching its Python worker event loop from standard-library `asyncio` to `uvloop` still delivers **1.72× to 3.05× higher Requests Per Second (`RPS`)** in Granian's official Python 3.14 benchmarks. Yet a common trap catches teams off guard: installing `granian[all]` does **not** install `uvloop`, and relying on `--loop auto` can silently select a different loop if another package is present in the environment.

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://github.com/emmett-framework/granian" target="_blank" rel="noopener noreferrer">emmett-framework/granian (GitHub Repository)</a> · <a href="https://github.com/emmett-framework/granian/blob/master/pyproject.toml" target="_blank" rel="noopener noreferrer">pyproject.toml (Optional Extras)</a> · <a href="https://github.com/emmett-framework/granian/blob/master/granian/_loops.py" target="_blank" rel="noopener noreferrer">granian/_loops.py (Loop Registry &amp; Auto Precedence)</a> · <a href="https://github.com/emmett-framework/granian/blob/master/granian/constants.py" target="_blank" rel="noopener noreferrer">granian/constants.py (Interfaces &amp; Loops Enums)</a> · <a href="https://github.com/emmett-framework/granian/blob/master/granian/cli.py" target="_blank" rel="noopener noreferrer">granian/cli.py (CLI &amp; Env Vars)</a> · <a href="https://github.com/emmett-framework/granian/blob/master/benchmarks/asyncio.md" target="_blank" rel="noopener noreferrer">benchmarks/asyncio.md (2026-12-16 Loop Benchmarks)</a> · <a href="https://github.com/emmett-framework/granian/blob/master/benchmarks/vs.md" target="_blank" rel="noopener noreferrer">benchmarks/vs.md (Server Comparison)</a> · <a href="https://pypi.org/project/uvloop/" target="_blank" rel="noopener noreferrer">uvloop on PyPI</a></p>

This guide walks through the exact installation extras, **Command-Line Interface (`CLI`)** flags, environment variables, Python **Application Programming Interface (`API`)** hooks, `--loop auto` precedence rules, dual-loop internals, official `2026-12-16` benchmarks, and container deployment settings needed to run Granian + `uvloop` reliably.

<figure class="mfig-frame"><img src="/images/granian-uvloop-setup/granian-uvloop-official-pair.avif" alt="Official header pairing the Granian Rust HTTP server identity with the MagicStack uvloop logo" width="1120" height="380" loading="eager" /><figcaption>FIG 01 // Pairing Granian's Rust-backed HTTP engine with MagicStack's uvloop Cython/libuv event loop for Python async workers. Sources: emmett-framework/granian and MagicStack uvloop.</figcaption></figure>

---

## 1. Installation: Why `granian[all]` Does Not Include `uvloop`

The first pitfall happens at `pip` or `uv` install time. According to [`pyproject.toml`](https://github.com/emmett-framework/granian/blob/master/pyproject.toml), Granian separates operational utilities from alternative **Event Loop** (reactor loop scheduling non-blocking I/O and callbacks) implementations:

```toml
# From emmett-framework/granian/pyproject.toml (conceptual summary of optional-dependencies)
# all      -> dotenv, pname, reload   (does NOT include uvloop, rloop, winloop, or zuvloop)
# uvloop   -> uvloop (on non-Windows platforms)
```

To install Granian with `uvloop` support, request the `uvloop` extra explicitly:

```bash
# Using pip
pip install "granian[uvloop]"

# Using uv
uv add "granian[uvloop]"

# Combining operational extras with uvloop explicitly
pip install "granian[all,uvloop]"
```

If you only run `pip install "granian[all]"`, you get `.env` loading (`dotenv`), process naming (`pname`), and file-watch reloading (`reload`), but Granian falls back to standard-library `asyncio` unless `uvloop` (or `rloop`/`zuvloop`) is installed separately. On **Portable Operating System Interface (`POSIX`)** systems (Linux and macOS), `granian[uvloop]` pulls [`uvloop`](https://pypi.org/project/uvloop/) from PyPI with prebuilt wheels for standard **CPython** (the reference implementation of Python written in C).

---

## 2. Enabling `uvloop` via CLI, Environment Variables, and Python API

Granian exposes loop selection consistently across its CLI, environment variables, and programmatic Python API.

### 2.1 CLI and `GRANIAN_LOOP` Environment Variable

In [`granian/cli.py`](https://github.com/emmett-framework/granian/blob/master/granian/cli.py), the `--loop` option accepts six values (`auto | asyncio | rloop | uvloop | winloop | zuvloop`) and defaults to `auto`:

```bash
# Explicit ASGI + uvloop invocation
granian --interface asgi --loop uvloop main:app

# Explicit RSGI + uvloop invocation
granian --interface rsgi --loop uvloop main:app

# Environment variable configuration (ideal for Docker / Kubernetes manifests)
export GRANIAN_INTERFACE=asgi
export GRANIAN_LOOP=uvloop
granian main:app
```

Here, **`ASGI` (Asynchronous Server Gateway Interface)** is the standard Python async web protocol used by FastAPI, Starlette, and Litestar, whereas **`RSGI` (Rust Server Gateway Interface)** is Granian's lower-overhead native interface designed specifically for Rust-to-Python communication. (By contrast, **`WSGI` (Web Server Gateway Interface)** is the synchronous protocol used by Flask and Django's sync views, which runs in thread pools rather than an async event loop.)

### 2.2 Programmatic Python API and Custom Loop Overrides

When embedding Granian inside a Python entrypoint script, import the `Interfaces` and `Loops` enums from [`granian/constants.py`](https://github.com/emmett-framework/granian/blob/master/granian/constants.py):

```python
from granian import Granian
from granian.constants import Interfaces, Loops

if __name__ == "__main__":
    server = Granian(
        "main:app",
        address="0.0.0.0",
        port=8000,
        interface=Interfaces.ASGI,
        loop=Loops.uvloop,
    )
    server.serve()
```

If you need to customize how `uvloop` (or any custom loop policy) is constructed—for example, to attach custom exception handlers or override `auto` behavior in a shared launcher—Granian's internal registry in [`granian/_loops.py`](https://github.com/emmett-framework/granian/blob/master/granian/_loops.py) supports decorator-based registration:

```python
import uvloop
from granian._loops import loops

@loops.register("auto")
def custom_uvloop_builder():
    return uvloop.new_event_loop()
```

---

## 3. `--loop auto` Precedence vs. Explicit `--loop uvloop`

Why shouldn't production services simply leave `--loop auto` untouched? Inspecting [`granian/_loops.py`](https://github.com/emmett-framework/granian/blob/master/granian/_loops.py) reveals that `auto` probes installed loop packages in a strict priority order and picks the **first** one that imports successfully:

1. `rloop` (Rust-backed event loop)
2. `zuvloop` (Zig/libuv-backed event loop)
3. `uvloop` (**`Cython`**—an optimizing static compiler for Python/C extensions—wrapping **`libuv`**, the multi-platform C library for asynchronous I/O)
4. `winloop` (Windows port of `uvloop` over `libuv`)
5. `asyncio` (Python standard-library fallback)

<figure class="mfig-frame"><img src="/images/granian-uvloop-setup/granian-loop-auto-precedence.svg" alt="Diagram of Granian --loop auto probe order (rloop, zuvloop, uvloop, winloop, asyncio) compared against explicit --loop uvloop fail-fast behavior" width="960" height="540" loading="lazy" /><figcaption>FIG 02 // Loop resolution in granian/_loops.py: --loop auto probes rloop and zuvloop before uvloop and falls back silently to asyncio, whereas --loop uvloop fails fast with a RuntimeError if uvloop is missing.</figcaption></figure>

Using explicit `--loop uvloop` (or `GRANIAN_LOOP=uvloop`) gives you two concrete production guarantees:

- **No silent downgrade to `asyncio`:** If a container build accidentally drops `uvloop` (for instance, someone changes `granian[uvloop]` to `granian[all]`), `--loop auto` silently falls back to `asyncio`, masking a 40%–65% throughput regression until load spikes. Explicit `--loop uvloop` raises a `RuntimeError` immediately at startup so health checks catch the misconfiguration before traffic arrives.
- **No accidental override by transitive dependencies:** Notice that `rloop` and `zuvloop` rank **above** `uvloop` in `auto` mode. If a dependency or benchmark tool installs `rloop` or `zuvloop` into the same virtual environment, `--loop auto` silently switches your production event loop away from `uvloop`.

---

## 4. Dual-Loop Architecture: Why Rust Tokio/Hyper Still Needs `uvloop`

A natural question arises when adopting Granian: *If Granian is written in Rust using **Tokio** (the asynchronous Rust runtime) and **Hyper** (Rust's HTTP/1.1 and HTTP/2 engine), why does a Python event loop matter at all?*

The answer lies in the **dual-loop boundary** bridged by **PyO3** (Rust bindings for Python over a **Foreign Function Interface (`FFI`)**):

<figure class="mfig-frame"><img src="/images/granian-uvloop-setup/granian-uvloop-dual-loop.svg" alt="Dual-loop architecture diagram showing Rust Tokio and Hyper handling TCP, TLS, HTTP parsing, and backpressure, connected via PyO3 FFI to Python Worker running uvloop over libuv for coroutines and async drivers" width="960" height="540" loading="lazy" /><figcaption>FIG 03 // Dual-loop execution: Rust Tokio and Hyper own network sockets, TLS, HTTP framing, and backpressure, while uvloop (Cython + libuv) drives Python coroutines, task scheduling, and async database/HTTP clients.</figcaption></figure>

1. **Layer 1 — Rust Network Engine (`Tokio` + `Hyper`):** Owns the listening socket, kernel **Backlog** (the listen queue for pending incoming **Transmission Control Protocol (`TCP`)** connections), **Transport Layer Security (`TLS`)** handshakes, HTTP/1.1 and HTTP/2 framing, and request/response backpressure. None of this touches Python's `uvloop`.
2. **Layer 2 — Python Worker Event Loop (`uvloop` + `libuv`):** Once Tokio/Hyper hands an ASGI or RSGI request across the PyO3 FFI boundary into a Python worker, **your application code executes on the Python event loop**. Every `async def` **Coroutine** (a suspendable Python function), `asyncio.create_task()` call, `asyncio.sleep()` timer, and third-party async driver—such as `asyncpg` (PostgreSQL), `httpx` (outbound HTTP), or `redis.asyncio`—schedules its callbacks and socket waits on `uvloop`'s `libuv` loop.

Because real-world endpoints spend most of their CPU time orchestrating coroutines, awaiting database/cache/RPC sockets, and scheduling tasks, replacing pure-Python `asyncio` scheduling with `uvloop`'s Cython + `libuv` C loop eliminates a major bottleneck inside every Python worker.

---

## 5. Official Benchmarks (`2026-12-16`, Python 3.14, Granian 3.0.0)

In Granian's [`benchmarks/asyncio.md`](https://github.com/emmett-framework/granian/blob/master/benchmarks/asyncio.md) (updated `2026-12-16`, running Granian `3.0.0` on Python `3.14` at concurrency `c128`), switching from `asyncio` to `uvloop` produces dramatic gains across both standard **Global Interpreter Lock (`GIL`)** builds (CPython's mutex allowing only one thread to execute Python bytecode at a time) and **Free-threaded Python** (`3.14t`, where the GIL is disabled):

<figure class="mfig-frame"><img src="/images/granian-uvloop-setup/granian-uvloop-benchmarks.svg" alt="Bar chart comparing Granian 3.0.0 Python 3.14 benchmark throughput in RPS across asyncio, uvloop, rloop, and zuvloop for ASGI 10KB GET, ASGI Echo, RSGI 10KB GET, and Free-threaded 3.14t" width="960" height="580" loading="lazy" /><figcaption>FIG 04 // Granian 3.0.0 official benchmarks (2026-12-16, Python 3.14, c128): uvloop achieves 1.72x to 3.05x higher RPS than stdlib asyncio across ASGI, Echo, and RSGI workloads, and Granian + uvloop reaches ~3.14x Uvicorn + uvloop. Source: emmett-framework/granian benchmarks/asyncio.md &amp; benchmarks/vs.md.</figcaption></figure>

| Benchmark Scenario (`c128`, Python 3.14) | `asyncio` (RPS) | `uvloop` (RPS) | `rloop` (RPS) | `zuvloop` (RPS) | `uvloop` vs `asyncio` |
|---|---|---|---|---|---|
| **GIL ASGI 10KB GET** | 91,993 | **158,005** | 143,168 | 156,645 | **~1.72×** |
| **GIL ASGI 10KB Echo** | 31,548 | **78,476** | — | — | **~2.49×** |
| **GIL RSGI 10KB GET** | 77,981 | **237,895** | — | — | **~3.05×** |
| **Free-threaded `3.14t` ASGI 10KB GET** | 130,776 | **222,009** | 231,433 | — | **~1.70×** |

And in the cross-server comparison ([`benchmarks/vs.md`](https://github.com/emmett-framework/granian/blob/master/benchmarks/vs.md)), **Granian ASGI + `uvloop` reaches 151,666 RPS** compared to **Uvicorn (`httptools` + `uvloop`) at 48,345 RPS**—roughly **3.14× faster**—while also cutting **99th percentile tail latency (`p99`)** because Rust's Tokio/Hyper handles connection churn and framing outside Python's GIL.

Notice also how `uvloop` behaves on **Free-threaded Python (`3.14t`)**: both `uvloop` (222,009 RPS) and `rloop` (231,433 RPS) scale cleanly without the GIL, though `rloop` edges ahead slightly in that specific `3.14t` GET test. For most production teams, `uvloop` remains the battle-tested default thanks to its decade of ecosystem compatibility.

---

## 6. OS Compatibility and Container Operations

Before rolling out `granian --loop uvloop` across environments, verify these operational constraints:

- **No Windows support:** `uvloop` targets POSIX (`Linux` and `macOS`) only. On Windows, use `--loop winloop` (requires `winloop`) or `--loop asyncio` (which uses Windows `ProactorEventLoop`—note that Granian's Rust listener avoids the classic Python `ProactorEventLoop` socket accept bug, detailed in our [WinError 64 analysis](/blog/2026/12-asyncio-winerror-64-accept-failed/)). In cross-platform `pyproject.toml` files, guard the extra or marker appropriately.
- **CPython only:** `uvloop` relies on CPython's C API via Cython; it does not support PyPy.
- **One worker per container in Docker / Kubernetes:** When deploying in Kubernetes or Docker Swarm, prefer `--workers 1` per pod/container and scale horizontally via replica count. This aligns with container cgroup CPU limits, simplifies memory accounting, and avoids multi-worker `SO_REUSEPORT` lock contention.
- **Multi-worker respawning on Linux:** If you do run `--workers N` (where `N > 1`) on a bare-metal Linux host or VM with worker respawning enabled, ensure your Linux kernel is **`>= 5.14`** and enable the **`sysctl`** (Linux runtime kernel parameter tool) setting **`net.ipv4.tcp_migrate_req=1`** (TCP listener migration) so the kernel can migrate queued TCP connections from a terminating worker's socket to surviving workers instead of dropping in-flight SYNs.

### Production Dockerfile Example

```dockerfile
FROM python:3.14-slim

WORKDIR /app
COPY pyproject.toml uv.lock ./
RUN pip install --no-cache-dir "granian[uvloop]"

COPY . .

ENV GRANIAN_INTERFACE=asgi \
    GRANIAN_LOOP=uvloop \
    GRANIAN_HOST=0.0.0.0 \
    GRANIAN_PORT=8000 \
    GRANIAN_WORKERS=1

EXPOSE 8000
CMD ["granian", "main:app"]
```

For deeper dives into each side of this stack, read the companion guides on **[Granian's Rust HTTP server architecture](/blog/2026/12-granian-rust-server/)** and **[how `uvloop` accelerates Python's event loop](/blog/2026/12-python-uvloop/)**.

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://github.com/emmett-framework/granian" target="_blank" rel="noopener noreferrer">emmett-framework/granian (GitHub Repository)</a> · <a href="https://github.com/emmett-framework/granian/blob/master/pyproject.toml" target="_blank" rel="noopener noreferrer">pyproject.toml</a> · <a href="https://github.com/emmett-framework/granian/blob/master/granian/_loops.py" target="_blank" rel="noopener noreferrer">granian/_loops.py</a> · <a href="https://github.com/emmett-framework/granian/blob/master/granian/constants.py" target="_blank" rel="noopener noreferrer">granian/constants.py</a> · <a href="https://github.com/emmett-framework/granian/blob/master/granian/cli.py" target="_blank" rel="noopener noreferrer">granian/cli.py</a> · <a href="https://github.com/emmett-framework/granian/blob/master/benchmarks/asyncio.md" target="_blank" rel="noopener noreferrer">benchmarks/asyncio.md</a> · <a href="https://github.com/emmett-framework/granian/blob/master/benchmarks/vs.md" target="_blank" rel="noopener noreferrer">benchmarks/vs.md</a> · <a href="https://pypi.org/project/uvloop/" target="_blank" rel="noopener noreferrer">uvloop on PyPI</a></p>
