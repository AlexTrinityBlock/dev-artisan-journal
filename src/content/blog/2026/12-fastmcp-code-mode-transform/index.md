---
title: "FastMCP Code Mode Transform: Solving Large Tool Catalogs, Big Data Payloads, and the Evolution of Code Mode MCP"
description: "A deep dive into FastMCP 3.1's CodeMode transform: how progressive discovery (BM25 Search, GetSchemas, GetTags) eliminates context bloat, how Pydantic Monty's Rust-backed Python micro-sandbox processes large datasets across chained tool calls, and how it bridges Cloudflare's V8 Code Mode with the Python MCP ecosystem."
pubDate: 2026-12-13T07:42:53+01:00
category: "AI Engineering"
tags: ["FastMCP", "MCP", "Code Mode", "Pydantic Monty", "AI Agents", "Python", "Sandbox", "LLM"]
keywords: ["FastMCP CodeMode", "FastMCP transforms", "Code Mode MCP", "Model Context Protocol", "MontySandboxProvider", "Pydantic Monty Python sandbox", "progressive tool discovery", "BM25 tool search", "MCP context bloat", "LLM tool call latency", "Cloudflare Code Mode V8", "Anthropic code execution with MCP", "CodeModeClient FastMCP", "ClientGroup multi-server MCP", "MCP meta-tools search get_schema execute", "LLM large dataset filtering", "AI agent tool orchestration", "FastMCP 3.1.0"]
featured: false
author: "Alex.Hsiao"
readTime: "12 min read"
cardImage: ./cover.webp
cardImageAlt: "Editorial cover illustrating FastMCP Code Mode Transform bridging progressive tool discovery and Pydantic Monty Python micro-sandboxing"
---

# FastMCP Code Mode Transform: Solving Large Tool Catalogs, Big Data Payloads, and the Evolution of Code Mode MCP

When the **Model Context Protocol (MCP)** first gained adoption, connecting an AI agent to ten or twenty tools felt effortless. You registered your functions, the MCP server sent every tool's name, description, and full JSON Schema to the model, and the Large Language Model (LLM) picked one tool per turn.

At enterprise scale—hundreds of database, SaaS, cloud, and internal API tools—that naive loop breaks down in two places. First, loading hundreds of verbose tool schemas into the prompt burns tens of thousands of tokens before the user even asks a question. Second, every multi-step workflow forces a slow **round-trip** through the LLM's context window: fetch a list of 500 records, dump all 500 records into the prompt, ask the LLM to filter them, call another tool per item, and repeat.

**FastMCP 3.1.0** introduces the `CodeMode` transform (`fastmcp.experimental.transforms.code_mode`) to solve both bottlenecks without rewriting a single existing tool. Instead of exposing your raw tool catalog upfront, `CodeMode` swaps it for a compact set of **meta-tools**—allowing the LLM to discover tools on demand and write short Python scripts that loop, filter, join, and aggregate data inside a fast, isolated **Pydantic Monty** sandbox.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://gofastmcp.com/docs/servers/transforms/code-mode" target="_blank" rel="noopener noreferrer">Code Mode - FastMCP</a> · <a href="https://github.com/PrefectHQ/fastmcp" target="_blank" rel="noopener noreferrer">PrefectHQ/fastmcp</a> · <a href="https://blog.cloudflare.com/code-mode/" target="_blank" rel="noopener noreferrer">Code Mode (Cloudflare Blog)</a> · <a href="https://www.anthropic.com/engineering/code-execution-with-mcp" target="_blank" rel="noopener noreferrer">Code Execution with MCP (Anthropic)</a> · <a href="https://github.com/pydantic/monty" target="_blank" rel="noopener noreferrer">pydantic/monty</a></p>

<figure class="mfig">
  <img src="/images/fastmcp-code-mode-transform/fig01-fastmcp-official.avif" alt="Official FastMCP framework visual and PrefectHQ/fastmcp ecosystem overview" loading="lazy" />
  <figcaption>Figure 1 — FastMCP (<code>PrefectHQ/fastmcp</code>) introduces the experimental <code>CodeMode</code> transform in v3.1.0, turning any standard Python MCP server into a progressive-discovery, sandboxed code-execution runtime. Source: <a href="https://gofastmcp.com/docs/servers/transforms/code-mode" target="_blank" rel="noopener noreferrer">gofastmcp.com/docs/servers/transforms/code-mode</a>.</figcaption>
</figure>

---

## 1. Plain-Language Primer & Key Terms Cheat Sheet

Before diving into FastMCP's implementation, let's demystify the core terms used across Code Mode architectures:

- **MCP (Model Context Protocol):** An open standard that lets AI clients (like Claude Desktop, Cursor, or custom agent frameworks) discover and invoke external tools, resources, and prompts exposed by MCP servers over a unified JSON-RPC interface.
- **Transform:** In FastMCP, a composable middleware layer attached to a server (`FastMCP(..., transforms=[...])`) that reshapes how tools appear and execute for clients—without modifying the underlying `@mcp.tool` Python functions.
- **Meta-tool:** A higher-order tool whose job is to inspect or orchestrate *other* tools. In `CodeMode`, the LLM sees meta-tools such as `search`, `get_schema`, and `execute` rather than hundreds of domain-specific tools.
- **Progressive Discovery:** Revealing tool metadata in stages—first short names and one-line summaries, then compact parameter signatures, and only finally full JSON Schemas when truly needed—instead of dumping the entire catalog upfront.
- **JSON Schema:** A structured, machine-readable contract describing a tool's input parameters, types, allowed enum/literal values, defaults, and output shape.
- **BM25 (Best Matching 25):** A classic, lightweight keyword-ranking algorithm (the same family used in traditional search engines) that FastMCP's `Search` meta-tool uses to match natural-language queries against tool names and descriptions.
- **Context Bloat:** The token waste and reasoning degradation caused by stuffing unused tool schemas and raw intermediate API payloads into the LLM's finite context window.
- **Round-Trip Latency:** The cumulative wall-clock delay and API cost incurred when an agent must bounce back to the LLM after every single tool call just to read an intermediate result and decide the next call.
- **SandboxProvider:** FastMCP's pluggable protocol interface for running untrusted, LLM-generated Python code safely in isolation (never using raw `exec()`).
- **Monty (`pydantic-monty`):** A minimal, secure Python interpreter written in Rust by the Pydantic team (`pydantic/monty`). Unlike heavy Docker containers that take hundreds of milliseconds to boot, Monty starts in sub-millisecond time and enforces strict memory, timeout, and recursion limits.

### Key Terms Cheat Sheet

| Term | Plain-Language Meaning | Role in FastMCP Code Mode |
| :--- | :--- | :--- |
| **MCP** | Standardized protocol for AI-to-tool communication | Defines `tools/list` and `tools/call` |
| **Transform** | Non-invasive server wrapper layer | Swaps raw tools for meta-tools without rewriting `@mcp.tool` |
| **Meta-tool** | A tool that discovers or runs other tools | `search`, `get_schema`, `get_tags`, `list_tools`, `execute` |
| **Progressive Discovery** | On-demand, staged loading of tool metadata | Cuts upfront schema tokens from tens of thousands to ~1k |
| **BM25** | Keyword-relevance ranking algorithm | Powers `Search` queries over large tool catalogs |
| **Monty (`pydantic-monty`)** | Rust-backed Python micro-sandbox | Default `MontySandboxProvider` with `<1ms` startup & caps |
| **Context Bloat** | Prompt stuffed with unused schemas & raw data | Eliminated by on-demand discovery + in-sandbox filtering |
| **Round-Trip Latency** | Waiting on an LLM turn between every tool call | Eliminated by chaining `await call_tool()` loops in Python |

---

## 2. The Evolution of Code Mode MCP: Bridging Cloudflare V8 and Pydantic Monty

The idea behind Code Mode did not start in FastMCP. It emerged from a shared realization across the AI engineering community: **LLMs are dramatically better at writing code than at playing telephone across dozens of JSON tool-call turns.**

1. **Cloudflare's V8 Code Mode:** Cloudflare pioneered the term in [*Code Mode*](https://blog.cloudflare.com/code-mode/), demonstrating that instead of exposing thousands of Cloudflare API endpoints as individual MCP tools (which can exceed a million tokens of schema), an MCP server can expose minimal discovery/execution tools and let the LLM write TypeScript/JavaScript executed inside a **V8 isolate** (Dynamic Worker) with strict RPC bindings.
2. **Anthropic's Code Execution with MCP:** Anthropic expanded on the pattern in [*Code Execution with MCP*](https://www.anthropic.com/engineering/code-execution-with-mcp), showing how agents that write code to compose tools achieve massive token reductions on complex, multi-step workflows and large intermediate datasets.
3. **The Python Gap:** Most AI/data engineers and MCP server authors write in **Python**, not JavaScript. Yet running untrusted LLM-generated Python safely has historically meant spinning up Docker containers, Firecracker microVMs, or remote sandbox microservices—adding 200–1,000+ ms of cold-start latency and operational complexity.
4. **FastMCP + Pydantic Monty:** FastMCP `CodeMode` bridges Cloudflare's architectural insight with the Python ecosystem. It pairs a zero-rewrite `Transform` API with **`MontySandboxProvider`**, powered by Pydantic's Rust-written Python micro-sandbox (`pydantic-monty`). You get V8-class startup speed and isolation, native Python `async/await` syntax, and seamless integration with existing FastMCP servers and clients.

| Dimension | Traditional MCP | Cloudflare V8 Code Mode | FastMCP `CodeMode` (Monty) |
| :--- | :--- | :--- | :--- |
| **Tool Exposure** | Every tool & full JSON Schema upfront | Minimal search + execute surface | Configurable meta-tools (`search`, `get_schema`, `execute`) |
| **Language Written by LLM** | JSON tool-call arguments per turn | JavaScript / TypeScript | Python (`async/await` with `call_tool`) |
| **Sandbox Runtime** | None (host executes single calls) | V8 Isolate (Dynamic Workers) | Rust-backed Python micro-sandbox (`pydantic-monty`) |
| **Intermediate Data Flow** | Passes through LLM context window | Stays inside V8 isolate memory | Stays inside Monty sandbox memory |
| **Server Migration Effort** | Baseline | Requires JS/Worker-compatible bindings | **Zero-rewrite:** add `transforms=[CodeMode()]` |

---

## 3. Zero-Rewrite Wrapping: How `CodeMode` Transforms Existing Servers

One of FastMCP's cleanest design choices is that `CodeMode` is implemented as a **server transform**, not a new decorator API. After installing the extra (`pip install "fastmcp[code-mode]"`), you attach `CodeMode()` to any existing `FastMCP` instance:

```python
from fastmcp import FastMCP
from fastmcp.experimental.transforms.code_mode import CodeMode

mcp = FastMCP("Server", transforms=[CodeMode()])

@mcp.tool
def add(x: int, y: int) -> int:
    """Add two numbers."""
    return x + y

@mcp.tool
def multiply(x: int, y: int) -> int:
    """Multiply two numbers."""
    return x * y
```

Your `@mcp.tool` functions do not change at all. Yet when an MCP client connects and calls `tools/list`, it no longer sees `add` and `multiply`. Instead, it sees only the Code Mode meta-tools (`search`, `get_schema`, and `execute`). Behind the scenes, the original tools remain registered in the server's catalog and are invoked through the `CodeMode` layer with the **exact same request context and authorization checks** as normal tool calls.

<figure class="mfig">
  <img src="/images/fastmcp-code-mode-transform/fig02-fastmcp-transform-pipeline-en.svg" alt="Architecture diagram showing how FastMCP CodeMode transforms raw MCP tools into progressive discovery meta-tools and a Monty sandbox execution pipeline" loading="lazy" />
  <figcaption>Figure 2 — FastMCP's <code>CodeMode</code> transform wraps existing <code>@mcp.tool</code> functions without modification, replacing the raw catalog with on-demand discovery meta-tools and routing <code>execute</code> scripts through <code>MontySandboxProvider</code>.</figcaption>
</figure>

---

## 4. Progressive Discovery: Eliminating Upfront Tool-Schema Bloat

To write valid Python against your tools, the LLM still needs to know what tools exist and what parameters they accept. FastMCP frames this as a deliberate engineering tradeoff between **tokens** and **round-trips**:

- **More discovery stages** = fewer wasted tokens (the model pulls only what it needs), at the cost of extra LLM turns.
- **Fewer discovery stages** = lower latency, at the cost of sending more schema tokens upfront.

By default, `CodeMode` configures a **Three-Stage** workflow (`Search` → `GetSchemas` → `execute`), and ships with four built-in, composable discovery tools plus three detail levels.

### Detail Levels Across Discovery Tools

| Detail Level | What It Returns | Token Cost | Best Used For |
| :--- | :--- | :--- | :--- |
| **`"brief"`** | Tool names and one-line descriptions | Lowest | Initial catalog scanning (`Search`, `ListTools` default) |
| **`"detailed"`** | Compact Markdown: parameter names, types, literals (up to 8 values), defaults, required markers, and 1-level `$ref`/`$defs` object fields | Medium | Writing code directly (`GetSchemas` default) |
| **`"full"`** | Complete raw JSON Schema | Highest | Deeply nested schemas where compact Markdown isn't enough |

### Built-In Discovery Tools & Patterns

1. **`Search` (Default):** Uses **BM25 ranking** to match natural-language queries (e.g., `search(query="math numbers")`) and returns `"brief"` results by default. Supports `default_limit` to cap results on huge catalogs, `tags` filtering (including `"untagged"`), and custom async `search_fn` overrides (e.g., if you want semantic/embedding search instead of BM25).
2. **`GetSchemas` (Default):** Fetches `"detailed"` Markdown signatures for specific tool names—automatically resolving `$ref` into `$defs` one level down so `list[Card]` renders as `items (object[]): id, url, title, …` rather than an opaque `object[]`.
3. **`GetTags` (Optional):** Lets the LLM browse categories by tag metadata (`"brief"` shows tag names and counts; `"full"` lists tools under each tag). Adding `GetTags()` creates a **Four-Stage** flow (`GetTags` → `Search` → `GetSchemas` → `execute`) ideal for massive enterprise catalogs.
4. **`ListTools` (Optional):** Dumps the entire catalog at the requested detail level. Best for smaller servers (under ~20 tools) where one upfront listing beats multiple search turns.

You can also collapse the flow into **Two-Stage** (`Search(default_detail="detailed")`, keeping `GetSchemas()` as a fallback for `"full"`) or **Single-Stage** (`discovery_tools=[]` with tool signatures baked directly into `execute_description` for tiny servers).

```python
from fastmcp import FastMCP
from fastmcp.experimental.transforms.code_mode import (
    CodeMode,
    GetSchemas,
    GetTags,
    Search,
)

# Four-stage progressive discovery for large tagged catalogs
code_mode = CodeMode(
    discovery_tools=[
        GetTags(),
        Search(default_limit=5),
        GetSchemas(),
    ],
)

mcp = FastMCP("EnterpriseCatalog", transforms=[code_mode])
```

Because `get_catalog` is passed as a **request-scoped async callable** (`GetToolCatalog`), you can even write custom discovery tools that respect per-user authentication—and rename `Search(name="find_tools")`, `GetSchemas(name="describe")`, or `execute_tool_name="run_workflow"` if your backend already has a tool named `search` or `execute`.

---

## 5. Handling Large Data Inside `MontySandboxProvider`

Schema bloat is only half the problem. In real-world data engineering, CRM, observability, or e-commerce MCP servers, **tool outputs are often huge**.

Imagine a user asks: *"Find all overdue invoices from Q3, join them with each customer's account tier, and tell me the top 3 enterprise accounts by total overdue balance."*

In traditional MCP:
1. `list_invoices(quarter="Q3")` returns 800 JSON objects → **40,000+ tokens** pushed into the LLM's context window.
2. The LLM reads those 800 objects, picks 60 overdue ones, and emits 60 sequential `get_customer(id=...)` calls—burning **dozens of round-trips** and re-sending the growing conversation history every turn.

With FastMCP `CodeMode`, the LLM writes **one Python block** and sends it to `execute`:

```python
invoices = await call_tool("list_invoices", {"quarter": "Q3", "status": "overdue"})

totals_by_customer = {}
for inv in invoices["items"]:
    cid = inv["customer_id"]
    totals_by_customer[cid] = totals_by_customer.get(cid, 0.0) + inv["amount_due"]

enterprise_totals = []
for cid, total in totals_by_customer.items():
    customer = await call_tool("get_customer", {"customer_id": cid})
    if customer["tier"] == "enterprise":
        enterprise_totals.append({"name": customer["name"], "overdue": total})

enterprise_totals.sort(key=lambda x: x["overdue"], reverse=True)
return enterprise_totals[:3]
```

Notice what happens inside `MontySandboxProvider`:
- `call_tool(name, params)` is the **only** external function injected into the sandbox scope (via `external_functions`). It returns structured content when the tool has an output schema, or text otherwise (bare primitives like `int` are wrapped as `{"result": ...}`).
- All 800 invoices, loop iterations, customer lookups, filtering, sorting, and aggregation stay **inside Monty's sandbox memory**.
- The LLM receives **only the `return` value**—three compact JSON objects—in a **single `execute` turn**.

<figure class="mfig">
  <img src="/images/fastmcp-code-mode-transform/fig03-token-reduction-architecture-en.svg" alt="Comparison diagram showing traditional MCP round-trip context bloat versus FastMCP CodeMode in-sandbox data filtering and aggregation" loading="lazy" />
  <figcaption>Figure 3 — Traditional MCP streams every intermediate payload through the LLM's context window on every turn; FastMCP <code>CodeMode</code> keeps loops, joins, and large dataset filtering inside <code>MontySandboxProvider</code> and returns only the final result.</figcaption>
</figure>

---

## 6. Production Guardrails: Sandbox Limits, Tool Caps & Client-Side Code Mode

Running LLM-generated code in production requires strict guardrails. `MontySandboxProvider` applies conservative defaults out of the box (`max_feed_duration_secs=30` and `max_memory=100_000_000` bytes / 100 MB, plus Monty's default recursion limit of `1,000`), and `CodeMode` layers additional protections on top:

| Guardrail | Default | What It Protects Against |
| :--- | :--- | :--- |
| **`max_feed_duration_secs`** | `30` s | Infinite loops or CPU-heavy Python inside the sandbox (excludes host tool wait time) |
| **`max_turn_duration_secs`** | Unset | Long-running compute between host `call_tool()` round trips |
| **`max_memory`** | `100_000_000` (100 MB) | Memory exhaustion from huge in-sandbox lists or dicts |
| **`max_recursion_depth`** | `1,000` | Stack overflow from runaway recursive functions |
| **`max_tool_calls`** | `50` | LLM-generated loops fanning out into thousands of backend API calls |
| **`wall_clock_timeout_secs`** | `None` | Slow or hanging backend tools keeping `execute` open indefinitely (cancels sandbox + in-flight calls) |

If you need a remote microVM or custom isolation tier, you can implement the `SandboxProvider` protocol (`async def run(self, code, *, inputs=None, external_functions=None)`) and pass `CodeMode(sandbox_provider=RemoteSandboxProvider())`.

### Client-Side `CodeModeClient` & Multi-Server `ClientGroup`

What if you don't control the MCP server? FastMCP also ships **`CodeModeClient`** (`fastmcp.experimental.client.code_mode`), which wraps any standard `Client`—or even a multi-server **`ClientGroup`**—on the client side:

```python
from fastmcp import Client, ClientGroup
from fastmcp.experimental.client.code_mode import CodeModeClient

group = ClientGroup(
    {
        "weather": Client("https://weather.example.com/mcp"),
        "chat": Client("https://chat.example.com/mcp"),
    }
)
code_mode = CodeModeClient(group, max_tool_calls=20)
```

The remote MCP servers never see any Python code; each `call_tool()` inside the local Monty sandbox is translated into a standard `tools/call` routed to the right server. If a backend tool fails, `call_tool()` raises inside the sandbox so the LLM's Python code can even catch and handle errors with `try/except`.

---

## 7. When to Use `CodeMode` vs. Standard MCP

| Scenario | Recommended Setup | Why |
| :--- | :--- | :--- |
| **Small server (< 15 tools), single-step lookups** | Standard MCP (no transform) | Zero discovery overhead; schemas fit easily in context |
| **Small server (< 20 tools), multi-step workflows** | `CodeMode(discovery_tools=[ListTools(), GetSchemas()])` or Single-Stage | Skips search turns while still chaining calls in Python |
| **Medium–large catalog (20–100+ tools)** | Default `CodeMode()` (Three-Stage: `Search` → `GetSchemas` → `execute`) | Cuts upfront schema tokens dramatically via BM25 |
| **Enterprise catalog (100s of tools, grouped domains)** | `CodeMode(discovery_tools=[GetTags(), Search(default_limit=5), GetSchemas()])` | Four-stage progressive disclosure prevents search clutter |
| **Third-party / multi-server orchestration** | `CodeModeClient(ClientGroup(...))` | Client-side sandboxing and cross-server Python chaining without server changes |

FastMCP's `CodeMode` transform is still marked experimental in v3.1.0, meaning discovery tool ergonomics will continue to evolve. Yet the architectural shift is already clear: by combining **progressive BM25/tag discovery** with **Pydantic Monty's sub-millisecond Python sandbox**, MCP servers no longer have to choose between tool-catalog scale and context-window efficiency.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://gofastmcp.com/docs/servers/transforms/code-mode" target="_blank" rel="noopener noreferrer">Code Mode - FastMCP</a> · <a href="https://github.com/PrefectHQ/fastmcp" target="_blank" rel="noopener noreferrer">PrefectHQ/fastmcp</a> · <a href="https://blog.cloudflare.com/code-mode/" target="_blank" rel="noopener noreferrer">Code Mode (Cloudflare Blog)</a> · <a href="https://www.anthropic.com/engineering/code-execution-with-mcp" target="_blank" rel="noopener noreferrer">Code Execution with MCP (Anthropic)</a> · <a href="https://github.com/pydantic/monty" target="_blank" rel="noopener noreferrer">pydantic/monty</a></p>
