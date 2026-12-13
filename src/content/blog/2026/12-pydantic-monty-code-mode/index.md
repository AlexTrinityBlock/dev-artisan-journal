---
title: "Pydantic Monty & Code Mode: Solving Large-Data Bottlenecks in MCP Without Heavy Containers"
description: "An engineering deep dive into Pydantic Monty—a minimal, secure Python interpreter written in Rust—and how Code Mode transforms MCP from sequential JSON tool calling into single-turn, large-data-safe agent execution."
pubDate: 2026-12-13T07:42:54+01:00
category: "AI Infrastructure"
tags: ["Pydantic Monty", "Code Mode", "MCP", "AI Agents", "Rust", "Sandboxing", "LLM", "Context Window"]
keywords: ["Pydantic Monty", "Code Mode MCP", "Python sandbox in Rust", "LLM code execution", "Model Context Protocol large data", "Context window token bloat", "Programmatic tool calling", "JSON tool calling vs Code Mode", "Monty snapshot resume", "Microsecond Python sandbox", "Docker vs Pyodide vs Monty", "Pydantic AI CodeMode", "Rust bytecode VM", "AI agent security sandbox", "V8 Isolate vs Monty", "FFI external functions", "MCP architecture evolution", "Ruff parser Ty type checker"]
featured: false
author: "Alex.Hsiao"
readTime: "13 min read"
cardImage: ./cover.webp
cardImageAlt: "Editorial cover illustrating Pydantic Monty's microsecond Rust Python sandbox and Code Mode data filtering for MCP agents"
---

# Pydantic Monty & Code Mode: Solving Large-Data Bottlenecks in MCP Without Heavy Containers

For the first few years of production AI agents, giving a Large Language Model (LLM) access to external systems meant wiring up **JSON tool calling**: the model picks a tool name, emits a JSON argument object, waits for your server to execute it, reads the result, and decides what to do next. When an agent only needs to look up one weather forecast or create one calendar event, that loop works fine. The moment it faces real-world engineering data—a 500-row database query, a multi-megabyte HTML pricing page, or a chain of ten dependent API calls—traditional tool calling hits a wall of sequential latency and **context window token bloat**.

To break past that wall, the industry converged on **Code Mode** (also called *Programmatic Tool Calling*): instead of issuing dozens of JSON tool calls one turn at a time, the LLM writes a single Python script that orchestrates loops, parallel async calls, and data filtering inside a sandbox, returning only the distilled answer. The catch has always been *where* to run that AI-generated code safely without paying a 200 ms to 2,800 ms container or WebAssembly cold-start tax on every step. Enter **[Pydantic Monty](https://github.com/pydantic/monty)**—a minimal, capability-restricted Python interpreter written from scratch in Rust that starts in **microseconds**, snapshots mid-flight execution to **kilobytes**, and makes Code Mode practical for everyday production agents.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://pydantic.dev/articles/pydantic-monty" target="_blank" rel="noopener noreferrer">Pydantic Monty: you probably don't need a full sandbox</a> · <a href="https://github.com/pydantic/monty" target="_blank" rel="noopener noreferrer">pydantic/monty</a> · <a href="https://pydantic.dev/docs/ai/harness/code-mode/" target="_blank" rel="noopener noreferrer">Pydantic AI Code Mode</a></p>

<figure class="mfig">
  <img src="/images/pydantic-monty-code-mode/fig01-monty-official.avif" alt="Pydantic Monty official sandbox continuum diagram showing where Monty sits between JSON tool calling and full computer use" loading="lazy" />
  <figcaption>Figure 1 — The control-versus-capability continuum from Pydantic's launch article: Monty sits immediately to the right of JSON tool calling, unlocking loops, conditionals, and local data transforms while keeping strict host-controlled boundaries. Source: <a href="https://pydantic.dev/articles/pydantic-monty" target="_blank" rel="noopener noreferrer">pydantic.dev/articles/pydantic-monty</a>.</figcaption>
</figure>

---

## 1. Plain-Language Primer & Key Terms Cheat Sheet

Before diving into Rust bytecode VMs and Model Context Protocol (MCP) pipelines, let us ground the core terms in plain engineering language:

- **MCP (Model Context Protocol):** An open standard (popularized by Anthropic) that lets AI models discover and call external tools, databases, and APIs through a unified client-server interface, typically communicating over **JSON-RPC** (a lightweight remote procedure call protocol encoded in JSON).
- **Context Window & Token Bloat:** An LLM's **context window** is its working memory—every system prompt, tool schema, user message, and tool output consumes tokens inside it. **Token bloat** happens when verbose tool definitions or raw API payloads flood that memory, driving up cost, slowing down Time-to-First-Token (TTFT), and degrading reasoning accuracy.
- **AST (Abstract Syntax Tree) & Bytecode VM:** When Python runs a script, it first parses the text into a tree of syntax nodes (**AST**), then compiles that tree into compact instructions (**bytecode**) executed by a Virtual Machine (**VM**). Monty uses [Ruff's](https://github.com/astral-sh/ruff) Rust-based Python parser to build the AST and runs its own custom Rust bytecode VM—no CPython involved.
- **GIL (Global Interpreter Lock):** CPython's mutex that allows only one thread to execute Python bytecode at a time inside a process. Because CPython is tightly coupled to OS-level state, global modules, and the GIL, you cannot safely isolate untrusted AI code inside the same CPython process using `exec()`—a malicious or buggy snippet can mutate globals, exhaust memory, or escape into `os`/`sys`.
- **Wasm / Pyodide:** **WebAssembly (Wasm)** is a portable binary instruction format designed for sandboxed execution. **Pyodide** compiles the entire CPython runtime plus scientific packages to Wasm. While strongly isolated, Pyodide carries a large runtime payload (~2,800 ms cold-start latency in typical benchmarks) because it boots a full CPython environment inside Wasm.
- **V8 Isolate:** The lightweight JavaScript/WebAssembly execution sandbox used by Chrome and Cloudflare Workers. Cloudflare's own Code Mode MCP server uses Dynamic Worker Loaders (V8 Isolates) for TypeScript/JavaScript orchestration; Monty brings a similarly lightweight, embedded isolation model natively to **Python**.
- **FFI (Foreign Function Interface) & External Functions:** The bridge that lets code in one language (Monty's Rust VM) invoke functions implemented in another (your host Python, Rust, or Node.js process). In Monty, AI code has zero direct OS access; it crosses the sandbox boundary *only* through explicitly registered external functions.
- **Snapshot / Resume:** Pausing a running program mid-execution, serializing its entire call stack, variables, and instruction pointer into a compact byte buffer (**snapshot**), storing or sending it elsewhere, and later deserializing it to continue from the exact line where it paused (**resume**).

### Key Terms Cheat Sheet

| Term | Plain-Language Meaning | Why It Matters for Code Mode |
| :--- | :--- | :--- |
| **MCP / JSON-RPC** | Standard protocol for connecting LLMs to external tools via JSON messages | Traditional MCP exposes each endpoint as a separate JSON tool, causing schema and round-trip overhead |
| **Token Bloat** | Flooding the LLM's working memory with tool schemas or raw data payloads | Forces higher API bills, slower responses, and "lost-in-the-middle" reasoning errors |
| **AST / Bytecode VM** | Parsing source code into a syntax tree and executing compiled instructions in a VM | Lets Monty enforce memory, recursion, and time limits inside the interpreter itself |
| **GIL** | CPython's process-wide execution lock tied to shared interpreter state | Explains why `exec()` in CPython is unsafe for untrusted agent code |
| **Wasm / Pyodide** | Running full CPython compiled to WebAssembly | Strong isolation, but ~2.8 s startup overhead is too heavy for per-turn agent scripts |
| **V8 Isolate** | Lightweight sandboxed JS/Wasm runtime used by serverless edge workers | Great for JS Code Mode; Monty provides the equivalent speed for Python |
| **FFI / External Functions** | Controlled callback boundary from the sandbox back to host code | Keeps filesystem, network, and secrets out of reach while exposing safe capabilities |
| **Snapshot / Resume** | Freezing VM execution state to bytes and continuing later | Enables durable workflows, async host calls, and human-in-the-loop approvals |

---

## 2. Architectural Evolution: From JSON Tool Calling to Code Mode MCP

To understand why Pydantic built Monty, it helps to trace how agent tool use evolved between 2023 and 2026:

1. **Stage 1 — Sequential JSON Tool Calling (2023–2024):** Every capability (`get_user`, `list_orders`, `get_invoice`) is registered as a JSON Schema in the LLM's system prompt. To join data across three endpoints, the model makes three separate round-trips. Worse, every intermediate JSON response is appended to the conversation history and re-tokenized on every subsequent turn.
2. **Stage 2 — Standard MCP Servers (2024–2025):** MCP standardized *how* tools are discovered and invoked across clients (IDEs, desktop apps, cloud agents). However, connecting an agent to enterprise MCP servers (GitHub, Jira, Slack, cloud infrastructure APIs) exposed a scaling flaw: loading 100+ tool schemas upfront consumed tens of thousands of tokens before the user even asked a question.
3. **Stage 3 — Code Mode & Programmatic Tool Calling (2025–2026):** Researchers and platform teams at Anthropic (*Code Execution with MCP* / *Programmatic Tool Calling*), Cloudflare (*Code Mode* for MCP), and HuggingFace (`smolagents`) recognized a simple truth: **LLMs are trained on billions of lines of real Python and TypeScript.** Writing a `for` loop, an `if` filter, or `asyncio.gather()` comes far more naturally to frontier models than juggling synthetic JSON-RPC turn-by-turn. Instead of 100 individual tools, the agent sees a compact `run_code` (or `search` + `execute`) interface.

The missing piece in Stage 3 was **the Python runtime**. Most Python teams had to choose between unsafe `exec()`, slow local Docker containers, or external cloud sandboxes with network round-trips.

---

## 3. Why Traditional Sandboxes Fail for Per-Turn Agent Loops

When an agent executes short, model-generated Python snippets inside an inner reasoning loop, sandbox startup latency and operational weight dominate the user experience.

Traditional sandboxing works **backwards**: you start with a full Linux container or micro-VM (full filesystem, network stack, OS syscalls, full CPython), and then play whack-a-mole trying to lock down every escape vector via `seccomp`, AppArmor, network namespaces, and read-only mounts. As Cursor's engineering team documented on agent sandboxing, maintaining those restrictions consistently across Linux, macOS, and Windows is notoriously fragile.

**Pydantic Monty flips the security model ("Start Left, Move Right"):**

- **Zero access by default:** Inside Monty, the filesystem, environment variables, and network **do not exist**. There is no `os.system`, no `socket`, and no ambient credentials to leak.
- **Explicit allowlist via External Functions:** The host registers only the exact functions, inputs, and virtual mounts the agent is permitted to touch.
- **Embedded in-process:** Monty ships as a ~4.5 MB package (`pydantic-monty` for Python, `@pydantic/monty` for JS/TS, `monty` for Rust) adding roughly ~5 MB of memory—no Docker daemon, no sidecar container, and no third-party cloud API key required.

<figure class="mfig">
  <img src="/images/pydantic-monty-code-mode/fig02-monty-vs-containers-en.svg" alt="Comparison chart of startup latency, memory footprint, and snapshot size across Pydantic Monty, Docker, Cloud Sandboxes, and Pyodide" loading="lazy" />
  <figcaption>Figure 2 — Architectural and latency comparison across Python sandbox runtimes. Monty eliminates container boot and Wasm initialization overhead by embedding a Rust bytecode VM directly in the host process.</figcaption>
</figure>

### Runtime Comparison: Monty vs. Alternatives

| Dimension | Pydantic Monty (OSS) | Docker Container | Cloud Sandbox (E2B / Modal) | Pyodide (Wasm CPython) |
| :--- | :--- | :--- | :--- | :--- |
| **Cold-Start Latency** | **~4.5 µs** (0.004 ms; ~4.8 ms with `ty` type check; `<1 ms` pooled) | ~195 ms | ~1,000 ms – 1,500 ms+ | ~2,800 ms |
| **Security Model** | **Capability allowlist** (zero OS/FS/net by default) | OS isolation (must lock down syscalls & net) | Remote micro-VM / container isolation | Wasm linear memory sandbox |
| **State Snapshot Size** | **Single-digit KB** (VM state to bytes) | Not natively portable mid-call | Gigabytes (full VM memory snapshot) | Heavy Wasm heap serialization |
| **Setup & Infra** | `uv add pydantic-monty` (~4.5 MB) | Docker daemon + image builds | External cloud account + network hop | Browser/Node Wasm bundle |
| **3rd-Party C-Extensions** | No (host shims / dataclasses only) | Yes (full `pip` ecosystem) | Yes (full `pip` ecosystem) | Partial (Wasm-compiled wheels) |
| **Best Fit** | **Code Mode orchestration, data filtering, high-frequency agents** | Untrusted full-repo builds & arbitrary `pip` | Long-running coding agents with full Linux shell | Client-side browser notebooks |

*Note: Latency benchmarks above are drawn from Pydantic's published measurements (`pydantic.dev/articles/pydantic-monty` and `github.com/pydantic/monty`).*

---

## 4. Inside Monty's Architecture: Rust VM, `ty` Type Checking & Snapshot/Resume

Monty is **not** CPython with `builtins` monkey-patched out, nor is it Python compiled to WebAssembly. It is a ground-up Python 3.15-targeting interpreter written in Rust with four key architectural pillars:

1. **Ruff Parser + Custom Rust Bytecode VM:** Monty parses LLM-generated Python using Ruff's battle-tested Rust parser, compiles it to Monty's own bytecode, and executes it with strict interpreter-level resource limits (maximum memory allocation, maximum recursion depth, and execution duration).
2. **Built-in `ty` Type Checking:** Before a single instruction runs, Monty can run Astral's ultra-fast Rust type checker ([`ty`](https://docs.astral.sh/ty/)) against host-provided `.pyi`-style stubs (`type_check=True`, taking ~4.8 ms total in benchmarks). If the LLM hallucinates a wrong argument name or passes a `str` where an `int` is expected, Monty catches the bug deterministically *before* invoking any external API.
3. **External Function Callbacks (Pause-and-Dispatch):** Whenever the sandboxed script hits a registered external function (such as `get_temp(lat, lng)` or `query_db(sql)`), the Monty VM pauses execution, hands the call arguments across the FFI boundary to the host application, awaits the host's sync or async result, and feeds the return value back into the VM. Crucially, the sandbox **never sees** the host's database credentials, HTTP client, or private secrets—only the return value.
4. **Kilobyte-Scale Snapshot / Resume:** Because Monty owns its entire VM stack and heap in Rust, it can serialize a paused execution state into a few kilobytes of bytes (`dump` / `load`). If an external function requires human-in-the-loop approval or triggers a long-running durable workflow (e.g., waiting 2 hours for a webhook), your server can persist those few kilobytes to Redis or Postgres, drop the in-memory session, and resume execution seamlessly later—even on a different worker machine.

```python
import pydantic_monty

code = "print(f'{get_greeting(tone=\"friendly\")} {place}')"
type_stubs = """
def get_greeting(tone: str) -> str: ...
place: str
"""

m = pydantic_monty.Monty(
    code,
    inputs=["place"],
    external_functions=["get_greeting"],
    type_check=True,
    type_check_stubs=type_stubs,
)

def get_greeting(tone: str) -> str:
    return "Hello" if tone == "friendly" else "Greetings"

m.run(inputs={"place": "World"}, external_functions={"get_greeting": get_greeting})
```

---

## 5. Solving Large-Data Bottlenecks in Code Mode & MCP

The biggest practical win of pairing **Code Mode** with **Monty** is solving **large-data context exhaustion**.

Consider two concrete scenarios that break traditional JSON tool calling:

### Scenario A: Multi-Step Fan-Out (The Weather Agent Benchmark)

In Pydantic's Weather Agent benchmark (`Compare the weather of London and Paris` using `get_lat_lng`, `get_temp`, and `get_weather_description` with Claude Sonnet 4.5):

- **Traditional JSON Tool Calling:** Requires **4 to 7 sequential LLM round-trips** because `get_temp` depends on `get_lat_lng`, and `get_weather_description` depends on `get_temp`. Total: **12.2 s**, **4.1k input tokens**, 480 output tokens, **\$0.019**.
- **Code Mode with Monty:** The LLM writes **one** Python script using `asyncio.gather()` to fetch coordinates for both cities in parallel, then temperatures in parallel, then descriptions in parallel, returning one structured dictionary. Total: **2 LLM calls**, **9.1 s**, **3.3k input tokens**, 493 output tokens, **\$0.017**.

### Scenario B: Filtering Megabytes of Raw Data Before It Touches the LLM

The Weather Agent returns tiny payloads, so the token savings are modest. Now imagine an agent scraping LLM provider pricing pages with Playwright and BeautifulSoup, querying 500 customer support tickets from Postgres, or scanning 10,000 lines of Kubernetes logs:

- **Without Code Mode:** Every tool output is serialized into the LLM's message history. A single raw HTML page or 500-row JSON array can inject **50,000+ tokens** into the context window. You pay for those tokens on every subsequent turn, latency spikes, and the model easily loses track of key details.
- **With Code Mode + Monty:** The host exposes `open_page()` and `beautiful_soup()` (returning a lightweight `Tag` dataclass handle rather than raw CPython objects) or `fetch_logs()`. Inside Monty, the LLM's Python script loops over the rows, runs CSS selectors or string filters, aggregates counts, and returns **only the 5 matching records** (a few hundred bytes) back to the model's context window.

<figure class="mfig">
  <img src="/images/pydantic-monty-code-mode/fig03-large-data-flow-en.svg" alt="Data flow diagram comparing traditional MCP JSON tool calling where large payloads flood the LLM context window versus Code Mode with Monty filtering data locally in the sandbox" loading="lazy" />
  <figcaption>Figure 3 — How Code Mode + Monty prevents large-data token bloat: heavy API responses, HTML trees, and multi-step loops stay inside the host-sandbox boundary, while only the distilled summary enters the LLM context window.</figcaption>
</figure>

### Architectural Trade-Offs: Tool Calling vs. Code Mode (Monty)

| Capability | Traditional JSON Tool Calling | Code Mode + Monty |
| :--- | :--- | :--- |
| **Control Flow (Loops / `if` / `try`)** | Handled by LLM across multiple network turns | Executed deterministically in Python in 1 turn |
| **Parallel Execution** | Only if the model emits a parallel tool-call batch | Explicit `asyncio.gather()` across dependent stages |
| **Large Payloads (HTML / Logs / Tables)** | Dumped directly into LLM context window (high token cost) | Filtered and aggregated inside Monty; only final summary returned |
| **Tool Schema Overhead** | Dozens of JSON schemas sent on every prompt | Single `run_code` tool + compact typed Python stubs |
| **Type Safety Before Execution** | Runtime JSON validation per call | Static `ty` check across the whole script before execution |
| **Durable Pause & Resume** | Conversation history replay | Kilobyte-scale VM state snapshot (`dump` / `load`) |

---

## 6. Current Limitations & Practical Engineering Guidance

Monty is deliberately minimal, and understanding its boundaries is essential before adopting it in production:

- **Not for arbitrary `pip` packages:** Monty targets a curated subset of Python 3.15 (functions, async/await, closures, comprehensions, f-strings, type hints, and core modules like `sys`, `typing`, `asyncio`, `pathlib`, with `re`, `datetime`, and `json` rolling out). It does not run NumPy, Pandas, or arbitrary C-extensions inside the VM. If your agent needs heavy data-science libraries, expose those operations as **host-side external functions** (e.g., DuckDB, Polars, or BeautifulSoup wrapped behind clean typed functions and dataclasses) rather than trying to run the library inside the sandbox.
- **Language features in active development:** Full user-defined `class` syntax, `match` statements, and context managers (`with`) are still maturing in Monty's roadmap—though host-returned `dataclass` instances already let sandboxed code read attributes and invoke methods cleanly.
- **When to still use a full container:** If you are building an interactive coding agent (like Claude Code or Cursor) that needs `bash`, `git`, compilers, and arbitrary `pip install` inside a real Linux filesystem, a Docker container or cloud micro-VM (Modal, E2B, Daytona) remains the right tool.

**The bottom line:** Most business and data-processing AI agents do not need a Linux kernel—they need loops, conditionals, parallel async calls, and safe local data filtering. By replacing heavyweight containers with a microsecond Rust bytecode VM, **Pydantic Monty** turns Code Mode from an infrastructure headache into a drop-in library.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES &amp; REFERENCES</span> <a href="https://pydantic.dev/articles/pydantic-monty" target="_blank" rel="noopener noreferrer">Pydantic Monty: you probably don't need a full sandbox</a> · <a href="https://github.com/pydantic/monty" target="_blank" rel="noopener noreferrer">pydantic/monty</a> · <a href="https://pydantic.dev/docs/ai/harness/code-mode/" target="_blank" rel="noopener noreferrer">Pydantic AI Code Mode</a> · <a href="https://www.anthropic.com/engineering/code-execution-with-mcp" target="_blank" rel="noopener noreferrer">Code execution with MCP: Building more efficient agents (Anthropic)</a> · <a href="https://blog.cloudflare.com/code-mode-mcp/" target="_blank" rel="noopener noreferrer">Code Mode: give agents an entire API in 1,000 tokens (Cloudflare)</a></p>
