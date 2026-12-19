---
title: "Pydantic Monty & Code Mode: Inside the Sub-Millisecond Rust Python Sandbox and 1-Tool Agent Design"
description: "A deep technical guide to Pydantic Monty (v1.7.0 / v1.8.0-beta.4) — the Rust-based Python 3.15 subset interpreter for AI agents — covering its subprocess worker pool, CBOR suspend/resume snapshots, Astral ty static type checking, security boundaries, resource limits, official latency benchmarks, and Pydantic AI's 1-tool (run_code) Code Mode architecture."
pubDate: 2026-12-19T19:00:00+01:00
category: "AI"
tags: ["Pydantic Monty", "Code Mode", "AI Agents", "Python Sandbox", "Rust", "MCP", "Pydantic AI", "Agent Sandboxes", "WebAssembly", "Static Type Checking", "Security", "Benchmarks"]
keywords: ["Pydantic Monty", "pydantic-monty", "Code Mode", "CodeModeToolset", "run_code", "1-tool agent", "AI agent sandbox", "Python 3.15 subset", "Rust Python interpreter", "Samuel Colvin", "Logfire Agent Sandboxes", "monty-pool", "FunctionSnapshot", "CBOR snapshot", "Astral ty", "type_check_stubs", "cap-std", "MCP tool calling", "Programmatic tool calling", "smolagents", "Pyodide alternative", "WASI wasmtime", "Docker sandbox latency", "LLM code execution", "sub-millisecond sandbox", "MontyTypingError", "gRPC worker pool", "PyO3", "Code Mode MCP", "Python sandbox for LLM"]
featured: true
author: "Alex.Hsiao"
readTime: "20 min read"
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover for Pydantic Monty and Code Mode highlighting the Rust-based sub-millisecond Python sandbox and 1-tool agent design"
---

# Pydantic Monty & Code Mode: Inside the Sub-Millisecond Rust Python Sandbox and 1-Tool Agent Design

As AI agents move beyond single-turn tool calls into multi-step reasoning, data filtering, and parallel orchestration, traditional JSON tool calling hits two hard walls: **context-window bloat** (every intermediate payload bounces through the large language model, or **LLM**) and **latency-versus-isolation trade-offs** (raw `exec()` is unsafe, while containers and microVMs add hundreds to thousands of milliseconds per run). **Pydantic Monty** (`pydantic/monty`), created by **Samuel Colvin** under the **MIT license**, attacks both problems at the runtime layer with a minimal, custom **Python 3.15 subset interpreter written in Rust** — achieving **0.8 ms** warm pool checkout and **1.2 ms** combined sandbox creation plus 10 **REPL** (Read-Eval-Print Loop) commands. Paired with Pydantic AI's **Code Mode** (`CodeMode` / `CodeModeToolset`), it collapses an entire catalog of agent tools behind a single **`run_code`** tool so the model writes compact Python programs instead of round-tripping dozens of JSON tool calls.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://pydantic.dev/docs/monty/get-started/" target="_blank" rel="noopener noreferrer">Get started — Pydantic Monty</a> · <a href="https://github.com/pydantic/monty" target="_blank" rel="noopener noreferrer">pydantic/monty (GitHub)</a> · <a href="https://pydantic.dev/docs/monty/reference/alternatives/" target="_blank" rel="noopener noreferrer">Alternatives — Pydantic Monty</a> · <a href="https://pydantic.dev/docs/monty/concepts/security/architecture/" target="_blank" rel="noopener noreferrer">Security — Pydantic Monty</a> · <a href="https://pydantic.dev/docs/monty/concepts/resource-limits/" target="_blank" rel="noopener noreferrer">Resource limits — Pydantic Monty</a> · <a href="https://pydantic.dev/docs/monty/concepts/snapshots/" target="_blank" rel="noopener noreferrer">Snapshots — Pydantic Monty</a> · <a href="https://pydantic.dev/docs/monty/concepts/type-checking/" target="_blank" rel="noopener noreferrer">Type checking — Pydantic Monty</a> · <a href="https://pydantic.dev/docs/monty/concepts/host-functions/" target="_blank" rel="noopener noreferrer">Host functions — Pydantic Monty</a> · <a href="https://pydantic.dev/docs/monty/limitations/" target="_blank" rel="noopener noreferrer">Limitations — Pydantic Monty</a> · <a href="https://pydantic.dev/docs/ai/harness/code-mode/" target="_blank" rel="noopener noreferrer">Code Mode — Pydantic AI Harness</a> · <a href="https://pydantic.dev/logfire/agent-sandboxes" target="_blank" rel="noopener noreferrer">Agent Sandboxes — Pydantic Logfire</a> · <a href="https://github.com/pydantic/monty/blob/main/scripts/startup_performance.py" target="_blank" rel="noopener noreferrer">scripts/startup_performance.py (GitHub)</a> · <a href="https://blog.cloudflare.com/code-mode/" target="_blank" rel="noopener noreferrer">Code Mode: the better way to use MCP (Cloudflare Blog)</a> · <a href="https://www.anthropic.com/research/code-execution-with-mcp" target="_blank" rel="noopener noreferrer">Code execution with MCP (Anthropic Engineering)</a> · <a href="https://platform.claude.com/docs/en/agents-and-tools/tool-use/programmatic-tool-calling" target="_blank" rel="noopener noreferrer">Programmatic tool calling (Claude Docs)</a></p>

## Release Snapshot & Project Ecosystem

As of **December 19, 2026**, OSS Monty is actively developed as both a local embeddable runtime and the execution engine behind **Agent Sandboxes**, Pydantic Logfire's hosted counterpart (currently in beta in both the **US** and **EU**).

| Attribute | Verified Specification (as of 2026-12-19) |
| :--- | :--- |
| **Project / Repository** | **Monty** (OSS Monty) — [`pydantic/monty`](https://github.com/pydantic/monty) |
| **Author & License** | Samuel Colvin · **MIT License** |
| **Hosted Counterpart** | **Agent Sandboxes** (Pydantic Logfire, beta in US & EU) |
| **Latest Stable Release** | **`v1.7.0`** (published `2026-11-24`) |
| **Latest Prerelease** | **`v1.8.0-beta.4`** (published `2026-12-18`) |
| **GitHub Metrics** | **9,360** stars · **547** forks · **297** open issues |
| **Rust Toolchain** | Rust Edition 2024 (`rust-version = "1.98"`) |
| **`crates.io` Downloads** | **398,649** downloads |
| **Target Language** | **Python 3.15 subset** (exact CPython 3.15 semantics for implemented features) |
| **Official Bindings** | Python (`uv add pydantic-monty`, ~4.5 MB) · JS/TS (`npm install @pydantic/monty`) · Rust (`cargo add monty` / `monty-pool`) |
| **Community Bindings** | `gomonty` (Go) · `dart_monty` (Dart) |

Unlike wrapping CPython inside Docker or compiling the full CPython runtime to WebAssembly (WASM), as Pyodide does, Monty is purpose-built for **short, agent-authored Python snippets** that need deterministic isolation, fast reset, and explicit host boundaries.

---

## Why Code Mode & the "1-Tool" (`run_code`) Agent Design

Three converging industry essays crystallized the shift away from massive JSON tool catalogs toward letting LLMs write executable orchestration code:

- Cloudflare's [*Code Mode: the better way to use MCP*](https://blog.cloudflare.com/code-mode/) observed that models are far better trained on reading and writing real code (TypeScript/Python) than on invoking sprawling sequences of bespoke JSON tool schemas.
- Anthropic's [*Code execution with MCP*](https://www.anthropic.com/research/code-execution-with-mcp) and [*Programmatic tool calling*](https://platform.claude.com/docs/en/agents-and-tools/tool-use/programmatic-tool-calling) demonstrated how moving loops, filtering, and intermediate aggregation into a sandbox keeps large intermediate results out of the model's context window.
- Hugging Face's **`smolagents`** popularized code-as-action agents directly in Python ecosystems.

Pydantic AI brings this pattern into production via **`CodeMode` / `CodeModeToolset`** (shipped in `pydantic-ai-harness[codemode]`). Instead of exposing twenty separate tool definitions to the model and paying an LLM inference turn for every lookup or filter step, `CodeModeToolset` wraps eligible tools behind a **single `run_code` tool**. Inside that single turn, the model can write Python using standard loops, conditionals, **`asyncio.gather`**, and local data filtering. For example, in Pydantic's `examples/sql_playground` pattern, fetching 50+ tweets and running sentiment classification happens inside the sandbox — **intermediate rows never flood the LLM context window**, and only the final summarized output returns to the model.

<figure class="mfig">
  <img src="/images/pydantic-monty-code-mode/fig01-code-mode-vs-tool-calling.svg" alt="Monochrome architecture diagram comparing traditional multi-turn JSON tool calling against Code Mode's single run_code tool executed inside Pydantic Monty" loading="lazy" />
  <figcaption><strong>Figure 1 — Code Mode vs. Traditional Tool Calling.</strong> Traditional tool calling round-trips every intermediate payload through the LLM context window, adding latency and token cost per step. Code Mode wraps eligible tools behind a single <code>run_code</code> tool so the LLM executes loops, conditionals, <code>asyncio.gather</code>, and filtering inside Monty and returns only the distilled result.</figcaption>
</figure>

### Standard Tool Calling vs. Code Mode

| Dimension | Standard Tool Calling (JSON) | Code Mode (`run_code` + Monty) |
| :--- | :--- | :--- |
| **Tools exposed to LLM** | Every tool schema (often 10–100+) | **1 tool** (`run_code`) plus any non-wrapped tools |
| **Multi-step control flow** | 1+ LLM round trip per step | Native Python `for`, `if`, comprehensions, `asyncio.gather` |
| **Intermediate data** | Serialized into the LLM context window | Held in sandbox memory; filtered locally before returning |
| **Token cost & latency** | Scales linearly with intermediate payloads | Drastically reduced for batch queries and joins (e.g., 50+ tweet rows) |
| **Parallelism** | Depends on model emitting parallel tool calls | Explicit `asyncio.gather(...)` inside a single turn |
| **Selective governance** | Per-tool schemas and hooks | Selective wrapping via `CodeMode(tools=...)`, `model_facing=True`, `requires_approval=True` |

### Selective Wrapping and Runtime Backends

`CodeMode` does not force an all-or-nothing migration. You can selectively wrap tools using **`CodeMode(tools=...)`**, expose selected tools directly alongside `run_code` via **`model_facing=True`**, and gate sensitive operations with **`requires_approval=True`** (which pairs naturally with Monty's suspend/resume snapshots).

| Code Mode Backend | Runtime | Isolation & Limits | Best Fit |
| :--- | :--- | :--- | :--- |
| **OSS Monty** | Local Rust Python 3.15 subset interpreter | Language-level sandbox + subprocess worker pool (`~0.8 ms` idle checkout) | Production local agents needing fast, strict isolation without C extensions |
| **IPython Code Mode** | Full local CPython kernel | Minimal/no built-in sandbox unless wrapped externally | Local trusted prototyping requiring arbitrary PyPI packages (e.g., `numpy`, `pandas`) |
| **Logfire Agent Sandboxes** | Hosted remote Monty (US & EU beta) | **50 ms** processing limit · **20 MiB** memory · **1,000** host calls · **7 days** saved session ID | Serverless/stateless backends wanting zero local worker management |

---

## Inside the Rust Workspace & Interpreter Architecture

Monty is **not** a CPython wrapper. It is a **custom Rust interpreter** featuring its own **heap arena**, **reference-counting garbage collector (GC)**, and **bytecode VM** — delivering **zero CPython startup**, **zero C extensions**, and **zero FFI (foreign function interface)** inside the guest execution loop.

### Workspace Crates

The repository is organized into modular Rust crates:

| Crate | Responsibility |
| :--- | :--- |
| **`monty`** | Core interpreter, bytecode VM, heap arena, refcounting GC (`#![deny(unsafe_code)]` via `unsafe_code = "deny"`) |
| **`monty-types`** | Shared Python value/type representations across host boundaries |
| **`monty-alloc`** | Memory accounting and allocation limit enforcement |
| **`monty-fs`** | Capability-based filesystem access built on **`cap-std`** (`cap-std = "4.0"`) + `path_security.rs` |
| **`monty-runtime`** | Execution orchestration and runtime integration |
| **`monty-proto`** | Wire protocol definitions for worker communication |
| **`monty-pool`** | Subprocess worker pool communicating via **gRPC over HTTP/2** |
| **`monty-wasm-runtime`** | Browser/WebAssembly runtime target |
| **`monty-python`** | Python bindings powered by **PyO3** (`pydantic-monty`, ~4.5 MB wheel) |
| **`monty-js`** | JavaScript / TypeScript bindings (`@pydantic/monty`) |
| **`monty-type-checking`** & **`monty-typeshed`** | Bundled **Astral `ty`** static type checker with patched typeshed (`sys.platform == 'monty'`) |

Key foundational dependencies include **`ruff_python_parser`**, **`ruff_python_ast`**, **`ty_python_semantic`**, **`ty_python_core`**, **`salsa`**, **`cap-std = "4.0"`**, **`rustls = "0.23"`**, **`tokio`**, **`logfire`**, and **`opentelemetry`**.

### Subprocess Worker Pool Lifecycle

To contain crashes, OOMs (out-of-memory errors), and unrecoverable limit violations, Monty runs sessions inside a managed **subprocess worker pool** (`monty-pool`) over gRPC/HTTP/2:

- **Memory baseline:** ~**2 MB** baseline per worker plus the configured `max_memory` cap.
- **Checkout & round-trip latency:** **0.8 ms** idle round trip, **0.04 ms** back-to-back warm execution, and **~4.5–5 ms** to spin up a brand-new pool.
- **Automatic recycling:** Each worker recycles after **1,000 checkouts** by default to bound long-term fragmentation and state residue.

<figure class="mfig">
  <img src="/images/pydantic-monty-code-mode/fig02-suspend-resume-architecture.svg" alt="Monochrome architecture diagram of Monty's subprocess worker pool, host boundary, and CBOR suspend/resume snapshot loop" loading="lazy" />
  <figcaption><strong>Figure 2 — Monty Worker Pool &amp; Suspend/Resume Architecture.</strong> The host communicates with isolated <code>monty-pool</code> subprocess workers (~2 MB baseline each) over gRPC/HTTP/2. When guest code hits a host call, unresolved name, or async future, Monty yields a typed snapshot that can be resumed immediately or serialized as a compact CBOR payload for approval gates, migration, or session forking.</figcaption>
</figure>

---

## Snapshots (`dump()`), Suspend/Resume, and Host Boundaries

Because Monty owns the entire VM stack and heap arena, it can **pause execution mid-expression**, serialize the entire state to a compact binary payload, and resume later — even on a different host.

### Binary Snapshot Format & Kinds

Every serialized snapshot produced by `dump()` starts with the magic header **`MONTY\0`**, followed by a format **version** (`19`, with backward-compatible reading of `18`), and a **CBOR** (Concise Binary Object Representation) payload — typically only a **few kilobytes** (compared with hundreds of megabytes for VM memory images or experimental container CRIU — Checkpoint/Restore In Userspace — checkpoints).

Monty distinguishes two persistence formats:
- **Session dump** (`load_session()`): Persists a live session between REPL turns.
- **Mid-feed snapshot** (`load_snapshot()`): Captures an in-flight execution suspended at a host boundary.

Four typed snapshot states represent execution progress:
- **`FunctionSnapshot`** — Guest code invoked an external host function (inspect `function_name`, `args`, `kwargs`).
- **`NameLookupSnapshot`** — Guest code referenced an unresolved global name for lazy resolution.
- **`FutureSnapshot` / `AsyncFutureSnapshot`** — Guest code awaited one or more unresolved host async futures.
- **`MontyComplete`** — Execution finished cleanly with `result.output`.

> **Security caveat:** Snapshots are **not authenticated** by Monty. If you persist or transmit a `dump()` payload across trust boundaries (queues, object storage, client devices), the caller **must** verify integrity using a **MAC** (Message Authentication Code) or cryptographic signature before calling `load_session()` or `load_snapshot()`.

### Host Boundaries

Everything outside pure computation passes through explicit host boundaries:
- **`external_lookup`**: Maps callable host functions or values into guest scope (eagerly or via suspend/resume).
- **`external_modules`**: Exposes synthetic importable modules (with optional `.pyi` stubs for static type checking).
- **`ClassInstance` / `ClassType`**: Exposes host-backed objects with controlled **`eager_attrs`**, **`lazy_attrs`**, **`allowed_methods`**, and optional **`init=True`**.
- **`cap-std` filesystem mounts**: Mounted **outside** the VM and enforced via capability handles rather than raw OS paths, preventing traversal, symlink escapes, and TOCTOU (Time-of-Check to Time-of-Use) races.

---

## Quickstart & Verbatim Official Python Examples

Install the ~4.5 MB Python binding with `uv` (or `npm install @pydantic/monty` for JS/TS, `cargo add monty` / `monty-pool` for Rust):

```bash
uv add pydantic-monty
```

### 1. Quickstart: Chocolate Bar Nutrition

Running model-written Python inside a pooled session with injected inputs and an allow-listed `nutrition` host function:

```python
from pydantic_monty import Monty

code = """
kcal = nutrition('chocolate bar')['kcal']
hours = kcal * 4184 / (bulb_watts * 3600)
print(f'a chocolate bar powers a {bulb_watts} W bulb for {hours:.1f} hours')
"""

with Monty() as pool:
    with pool.checkout() as session:
        session.feed_run(
            code,
            inputs={"bulb_watts": 10},
            external_lookup={"nutrition": lambda food: {"kcal": 230}},
        )
#> a chocolate bar powers a 10 W bulb for 26.7 hours.
```

### 2. Suspend & Resume: `FunctionSnapshot` (`greet('Ada')`)

Pausing execution mid-expression with `feed_start()`, inspecting the call, optionally persisting or gating approval, and resuming with a host return value:

```python
from pydantic_monty import FunctionSnapshot, Monty, MontyComplete

with Monty() as pool:
    with pool.checkout() as session:
        snapshot = session.feed_start('greet(name) + "!"', inputs={"name": "Ada"})

        assert isinstance(snapshot, FunctionSnapshot)
        print(snapshot.function_name, snapshot.args)
        #> greet ('Ada',)

        result = snapshot.resume({"return_value": "hello Ada"})
        assert isinstance(result, MontyComplete)
        print(result.output)
        #> hello Ada!
```

### 3. Static Type Checking with Host Stubs (`get_temperature('London')`)

Monty bundles **Astral's `ty`** type checker (`monty-type-checking` + `monty-typeshed` patched with `sys.platform == 'monty'`). It is **off by default**; when enabled via `type_check=True`, pass function stubs via **`type_check_stubs`** (or `ExternalModule(..., stubs=...)`). Enabling `prewarm_type_checker` adds roughly **~6 MiB per worker**. Because checking is strictly static, dynamic `eval()` and `exec()` calls remain unchecked.

```python
from pydantic_monty import Monty

# 1. Provide type stubs so the static type checker knows about the host function
stubs = """
def get_temperature(city: str) -> float: ...
"""

# 2. Define the actual Python implementation on the host
def get_temperature(city: str) -> float:
    return 21.5

with Monty() as pool:
    # Enable type checking and pass the stubs to the session checkout
    with pool.checkout(type_check=True, type_check_stubs=stubs) as session:
        result = session.feed_run(
            "f'{get_temperature(\"London\")} degrees'",
            external_lookup={"get_temperature": get_temperature},
        )
        print(result)  #> 21.5 degrees
```

If an LLM passes an invalid argument type (e.g., an `int` where `str` is expected), Monty raises a `MontyTypingError` before execution so the agent can self-correct immediately.

---

## Python 3.15 Subset Coverage & Known Divergences

Monty targets exact **CPython 3.15 semantics** for every feature it implements, while keeping the surface area intentionally small and predictable.

| Category | Features / Modules |
| :--- | :--- |
| **Supported syntax & core** | `def`, `async def`, closures, `lambda`, generators, classes & multiple inheritance, `@dataclass`, `match` (**PEP 634**), f-strings (including `=`), `asyncio` |
| **Rejected at parse time (`NotImplementedError`)** | Async generators, `try*` / `except*` exception groups, **PEP 695** `type` aliases, `async with`, `async for` |
| **Included stdlib modules** | `json`, `math`, `re` (via `fancy-regex`), `itertools`, `hashlib`, `tomllib`, `os` / `pathlib` (scoped), `io`, `random`, `statistics`, `pydantic`, etc. |
| **Absent by design (security)** | `socket`, `subprocess`, `multiprocessing`, `threading`, `ctypes` |
| **Not yet implemented** | `enum`, `contextlib`, `struct`, `inspect`, `logging`, `traceback`, `uuid`, `urllib` |

### Key Semantic Divergences to Keep in Mind

- **`assert`**: Renders **pytest-style** rich assertion failure messages.
- **Eager vs. lazy builtins**: `enumerate`, `zip`, and `reversed` are **eager**, whereas `map` and `filter` are **lazy**.
- **`re.finditer`**: Returns a **`list`** rather than a streaming iterator (backed by Rust's `fancy-regex`).
- **Dynamic attribute hooks**: The `__getattr__` family is not supported.

---

## Security Model & Resource Limits

Monty is a **language-level sandbox** with **zero ambient authority** — guest code cannot open sockets, spawn processes, or touch the host filesystem unless the host explicitly grants a capability. **Wall clock time** and **OS entropy** are configurable exceptions.

### `checkout(limits=...)` Configuration

| Limit Parameter | Default / Purpose |
| :--- | :--- |
| `max_memory` | Caps guest heap arena allocations (added on top of ~2 MB worker baseline) |
| `max_feed_duration_secs` | Wall-clock time cap for a single `feed_*` invocation |
| `max_turn_duration_secs` | Total execution cap across all resumes in a turn |
| `max_recursion_depth` | **`1000`** — prevents stack exhaustion inside guest calls |
| `max_suspensions` | **`1000`** — bounds host-boundary bounce loops (triggers uncatchable `RuntimeError`) |
| `max_total_sleep_secs` | Caps cumulative `asyncio.sleep` duration |
| `gc_interval` | **`100,000`** — allocation threshold triggering cycle GC pass |

**Additional internal hard caps:** **`10 MiB`** string/stream cap · **`50 MB`** in-memory files cap · **`1 MiB`** entropy cap · **`256 MiB`** async args cap · **`64 MiB`** import-stubs cap.

### What Monty Guarantees vs. What It Does Not

| Monty Guarantees | Monty Does **Not** Guarantee |
| :--- | :--- |
| No ambient filesystem, network, subprocess, or `ctypes` authority | **In-process Rust crate / CLI** usage does not give OS-level crash/OOM isolation (use `monty-pool`) |
| Deterministic enforcement of memory, recursion, duration, and suspension caps | **WASM builds** have weaker memory isolation guarantees than subprocess workers |
| Strict `unsafe_code = "deny"` in core `monty` crate and `cap-std` filesystem mounts outside the VM | **Host callbacks** execute with **full host authority** — validate all arguments from guest code |
| Capability-scoped paths via `path_security.rs` | **Snapshots are unauthenticated** — verify MAC/signature before loading untrusted bytes |
| Uncatchable limit errors (e.g., hitting `max_suspensions`) stop malicious `try/except` loops | Sessions hitting uncatchable limit errors **must be discarded** rather than reused |

---

## Official Startup Latency Benchmarks

Pydantic's benchmark script ([`scripts/startup_performance.py`](https://github.com/pydantic/monty/blob/main/scripts/startup_performance.py)) measures both the latency to acquire a fresh sandbox and the time to execute **10 sequential REPL commands** representing a typical agent session.

<figure class="mfig">
  <img src="/images/pydantic-monty-code-mode/startup-latency-official.svg" alt="Official Pydantic startup latency chart comparing combined new sandbox plus 10 REPL commands across OSS Monty, Agent Sandboxes, WASI wasmtime, Docker, Sandboxing service, and Pyodide" loading="lazy" />
  <figcaption><strong>Figure 3 — Official Startup Latency Benchmark.</strong> Combined time to acquire a new sandbox and execute 10 REPL commands (source: Pydantic <code>docs/img/startup-latency.svg</code>, generated by <code>scripts/startup_performance.py</code>).</figcaption>
</figure>

### Latency Comparison Table

| Sandbox / Runtime | New Sandbox | Agent Run (10 REPL Commands) | Combined Total |
| :--- | ---: | ---: | ---: |
| **OSS Monty** (local pool) | **0.8 ms** | **0.4 ms** | **1.2 ms** |
| **Agent Sandboxes** (Logfire remote) | 24 ms | 125 ms | **150 ms** |
| **WASI / wasmtime** (local) | 16 ms | 180 ms | **200 ms** |
| **Docker** (local container) | 195 ms | 700 ms | **900 ms** |
| **Sandboxing service** (remote microVM) | 1,500 ms | 400 ms | **1,900 ms** |
| **Pyodide** (local WASM CPython) | 2,700 ms | — (combined chart rounded to 2,700 ms) | **2,700 ms** |

*Benchmark methodology footnote:* Measured using `scripts/startup_performance.py` on an **Apple M3 Max (96 GB RAM)** running **macOS 26.5.2** on **2026-09-03**. OSS Monty figures reflect checkout from a pre-created local pool (`~4.5–5 ms` for spinning up a new pool); Agent Sandboxes figures reflect checkout from a pre-warmed remote pool over the network.

<figure class="mfig">
  <img src="/images/pydantic-monty-code-mode/fig03-sandbox-latency-benchmarks.svg" alt="Editorial dual-scale monochrome latency breakdown comparing OSS Monty micro-latencies against WASI, Docker, Sandboxing service, and Pyodide" loading="lazy" />
  <figcaption><strong>Figure 4 — Dual-Scale Sandbox Latency Breakdown.</strong> Because OSS Monty finishes in <strong>1.2 ms</strong> (a 750× advantage over local Docker and a 2,250× advantage over Pyodide), a dual-scale view separates sub-millisecond pool operations (0.04 ms warm back-to-back, 0.4 ms 10 REPL commands, 0.8 ms idle checkout, ~4.5–5 ms new pool) from millisecond-to-second alternatives.</figcaption>
</figure>

---

## Qualitative Feature Comparison (Alternatives)

Based on Pydantic's official [`docs/alternatives.md`](https://pydantic.dev/docs/monty/reference/alternatives/) matrix, here is how Monty stacks up across completeness, security, cost, setup effort, filesystem support, and snapshotting:

| Technology / Sandbox | Language Completeness | Security Model | Execution Environment | New Sandbox + 10 REPL | FOSS / Licensing | Setup Complexity | File Mounting Support | Snapshotting Support |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **OSS Monty** (Pydantic) | Partial (strict Python 3.15 subset) | Strict (allow-list host functions) | Local | **~1.2 ms** (`0.8 ms` checkout; `~5 ms` new pool) | Free / OSS (MIT) | Easy | Easy (via `cap-std` host bindings) | Interpreter-level (**kilobytes**, CBOR) |
| **Agent Sandboxes** (Pydantic Logfire) | Partial (strict Python 3.15 subset) | Strict | Remote (US & EU beta) | **~150 ms** (`24 ms` checkout) | Not Free (Hosted) | Easy | Volumes | Interpreter-level (**kilobytes**, 7-day ID) |
| **Docker** | Full (CPython) | Good (container isolation) | Local | ~900 ms (`195 ms` new) | Free / OSS | Intermediate | Easy | CRIU image (Experimental) |
| **Pyodide** | Full (CPython via WASM) | Poor (broad runtime boundary) | Local | ~2,700 ms | Free / OSS | Intermediate | No | No |
| **starlark-rust** | Very Limited (Python-like dialect) | Good | Local | ~1.3 ms | Free / OSS | Easy | Not available | No |
| **WASI / wasmtime** | Partial (guest runtime dependent) | Almost Full / Strict | Local | ~200 ms (`16 ms` new) | Free / OSS | Intermediate | Easy | No |
| **Sandboxing service** (e.g., microVMs) | Full | Strict | Remote | ~1,900 ms (`1,500 ms` new) | Not Free | Intermediate | Hard | VM memory image (**100s of MB**) |
| **YOLO Python** (raw `exec`/`eval`) | Full | Non-existent | Local | ~0.1 ms / 30 ms | Free / OSS | Easy | Easy / Scary | No |

---

## Running Monty in the Browser (WASM Demo)

Because Monty has zero C extensions and compiles cleanly to WebAssembly via **`monty-wasm-runtime`** and **`@pydantic/monty`**, it runs directly inside client-side browsers without pulling a multi-megabyte CPython WASM distribution. Pydantic ships an official interactive example inspired by **xkcd 353 ("Antigravity")** demonstrating Monty executing Python directly inside the browser.

<figure class="mfig">
  <img src="/images/pydantic-monty-code-mode/antigravity-wasm-demo.avif" alt="Screenshot of Pydantic Monty's official browser WebAssembly demo inspired by xkcd 353 Antigravity" loading="lazy" />
  <figcaption><strong>Figure 5 — Official Browser WASM Demo (xkcd 353 Antigravity).</strong> Monty compiled to WebAssembly via <code>monty-wasm-runtime</code> executing Python in the browser with no CPython download (source: <code>pydantic/monty</code> <code>examples/antigravity/antigravity-screenshot.png</code>).</figcaption>
</figure>

---

## Quick-Reference Glossary

| Term | Definition |
| :--- | :--- |
| **API** | Application Programming Interface — defined contract for calling services or host functions. |
| **AST** | Abstract Syntax Tree — structured tree representation produced by parsing source code (via `ruff_python_parser`). |
| **cap-std** | Capability-based standard library for Rust that enforces scoped filesystem handles outside the guest VM. |
| **CBOR** | Concise Binary Object Representation (RFC 8949) — compact binary serialization format used by Monty `dump()` payloads. |
| **CLI** | Command-Line Interface — terminal executable for running scripts or tools directly. |
| **CPython** | Standard reference implementation of Python written in C (distinct from Monty's Rust interpreter). |
| **CRIU** | Checkpoint/Restore In Userspace — experimental Linux mechanism for snapshotting running container processes. |
| **FFI** | Foreign Function Interface — mechanism for calling native C/system routines from another language (absent inside Monty guest execution). |
| **FOSS** | Free and Open-Source Software — software distributed under an open-source license such as MIT. |
| **GC** | Garbage Collection — automatic memory reclamation; Monty pairs reference counting with a periodic cycle GC (`gc_interval`). |
| **gRPC** | High-performance Remote Procedure Call (RPC) framework used by `monty-pool` over HTTP/2 to talk to subprocess workers. |
| **HTTP/2** | Multiplexed binary HTTP protocol carrying `monty-pool` gRPC traffic. |
| **I/O (IO)** | Input/Output operations (files, network, streams) — strictly denied inside Monty unless granted by host capabilities. |
| **JSON** | JavaScript Object Notation — text data format commonly used by traditional LLM tool-calling schemas. |
| **LLM** | Large Language Model — the reasoning model generating tool calls or `run_code` Python scripts. |
| **MAC** | Message Authentication Code — cryptographic tag used by callers to verify integrity/authenticity of unauthenticated Monty snapshots. |
| **MCP** | Model Context Protocol — open protocol standardizing how agents discover and invoke external tools. |
| **OOM** | Out of Memory — process termination condition mitigated by `max_memory` and subprocess worker isolation. |
| **OS** | Operating System — host kernel managing processes, memory, entropy, and filesystem boundaries. |
| **OSS** | Open-Source Software — here, the MIT-licensed `pydantic/monty` repository. |
| **PEP 634** | Python Enhancement Proposal introducing structural pattern matching (`match` / `case`), supported by Monty. |
| **PEP 695** | Python Enhancement Proposal introducing `type` alias syntax, currently rejected at parse time in Monty. |
| **PyO3** | Rust-to-Python binding framework used to build the `pydantic-monty` (`monty-python`) package. |
| **PyPI** | Python Package Index — public repository hosting third-party Python packages (e.g., `numpy`, `pandas`). |
| **REPL** | Read-Eval-Print Loop — stateful multi-turn interactive execution session. |
| **SDK** | Software Development Kit — language binding or client library (`pydantic-monty`, `@pydantic/monty`). |
| **TOCTOU** | Time-of-Check to Time-of-Use — race condition class mitigated by capability-based `cap-std` handles instead of path strings. |
| **VM** | Virtual Machine — Monty's custom Rust bytecode execution engine (or a remote microVM in competing sandboxing services). |
| **WASI** | WebAssembly System Interface — standardized capability interface for running WASM outside browsers (e.g., via `wasmtime`). |
| **WASM** | WebAssembly — portable binary instruction format used by `monty-wasm-runtime` for browser execution. |

---

## Key Takeaways

1. **Choose Monty when isolation, speed, and tight host control matter more than full PyPI access.** If your agent mostly orchestrates typed host tools, filters JSON, computes aggregates, and runs `asyncio.gather`, Monty gives you **1.2 ms** total runtime with **zero CPython startup** and **kilobyte-sized CBOR snapshots**.
2. **Adopt Code Mode incrementally.** Start with `CodeModeToolset` (`pydantic-ai-harness[codemode]`), wrap high-chatter read/query tools behind `run_code`, keep sensitive tools either directly `model_facing=True` or gated via `requires_approval=True`, and turn on `type_check=True` with explicit stubs so the LLM catches signature errors before execution.
3. **Respect the sandbox boundary.** Always use the subprocess worker pool (`monty-pool`) in production, validate arguments inside every host callback, authenticate persisted `dump()` bytes with a MAC/signature, and discard sessions that trip uncatchable resource limits.

<p class="mfig-source-note"><span class="mfig-source-label">REFERENCES &amp; VERIFIED LINKS</span> <a href="https://pydantic.dev/docs/monty/get-started/" target="_blank" rel="noopener noreferrer">Get started — Pydantic Monty</a> · <a href="https://github.com/pydantic/monty" target="_blank" rel="noopener noreferrer">pydantic/monty (GitHub)</a> · <a href="https://pydantic.dev/docs/monty/reference/alternatives/" target="_blank" rel="noopener noreferrer">Alternatives — Pydantic Monty</a> · <a href="https://pydantic.dev/docs/monty/concepts/security/architecture/" target="_blank" rel="noopener noreferrer">Security — Pydantic Monty</a> · <a href="https://pydantic.dev/docs/monty/concepts/resource-limits/" target="_blank" rel="noopener noreferrer">Resource limits — Pydantic Monty</a> · <a href="https://pydantic.dev/docs/monty/concepts/snapshots/" target="_blank" rel="noopener noreferrer">Snapshots — Pydantic Monty</a> · <a href="https://pydantic.dev/docs/monty/concepts/type-checking/" target="_blank" rel="noopener noreferrer">Type checking — Pydantic Monty</a> · <a href="https://pydantic.dev/docs/monty/concepts/host-functions/" target="_blank" rel="noopener noreferrer">Host functions — Pydantic Monty</a> · <a href="https://pydantic.dev/docs/monty/limitations/" target="_blank" rel="noopener noreferrer">Limitations — Pydantic Monty</a> · <a href="https://pydantic.dev/docs/ai/harness/code-mode/" target="_blank" rel="noopener noreferrer">Code Mode — Pydantic AI Harness</a> · <a href="https://pydantic.dev/logfire/agent-sandboxes" target="_blank" rel="noopener noreferrer">Agent Sandboxes — Pydantic Logfire</a> · <a href="https://github.com/pydantic/monty/blob/main/scripts/startup_performance.py" target="_blank" rel="noopener noreferrer">scripts/startup_performance.py (GitHub)</a> · <a href="https://blog.cloudflare.com/code-mode/" target="_blank" rel="noopener noreferrer">Code Mode: the better way to use MCP (Cloudflare Blog)</a> · <a href="https://www.anthropic.com/research/code-execution-with-mcp" target="_blank" rel="noopener noreferrer">Code execution with MCP (Anthropic Engineering)</a> · <a href="https://platform.claude.com/docs/en/agents-and-tools/tool-use/programmatic-tool-calling" target="_blank" rel="noopener noreferrer">Programmatic tool calling (Claude Docs)</a></p>
