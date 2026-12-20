---
title: "One Tool to Cover Them All: How I Designed AI Agent Tools in Apsor Archive"
description: "Why I replaced 28+ built-in tools and dynamic MCP schemas with a single run_code tool powered by Pydantic Monty, three async meta tools, and hybrid BM25 + vector tool search in Apsor Archive."
pubDate: 2026-12-20T16:00:00+01:00
category: "AI Systems"
tags: ["AI Agents", "Tool Design", "Code Mode", "Pydantic Monty", "MCP", "Apsor Archive", "LLM Engineering", "Sandbox", "Hybrid Search"]
keywords: ["AI agent tool design", "run_code", "1-tool agent", "Code Mode", "Pydantic Monty", "pydantic-monty", "Apsor Archive", "search_tools", "get_tools", "call_tool", "MCP", "Model Context Protocol", "meta tools", "BM25", "Reciprocal Rank Fusion", "RRF", "progressive disclosure", "context window optimization", "LLM sandbox", "PostgreSQL RLS", "human in the loop"]
featured: false
author: "Alex Trinity"
readTime: "5 min read"
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover illustrating the 1-tool architecture in Apsor Archive: run_code leading to three meta tools (search_tools, get_tools, call_tool) and limitless built-in and MCP tools"
---

# One Tool to Cover Them All: How I Designed AI Agent Tools in Apsor Archive

When you first build an AI agent, adding tools feels effortless: define a **JSON Schema** (parameter specification) for reading files, another for searching notes, a few for Gmail and Calendar, and attach them all to every **LLM** (Large Language Model) request. Then you add **MCP** (Model Context Protocol) servers, and suddenly every single user message drags tens of thousands of schema characters along for the ride—even when the user just says "hi."

In [**Apsor Archive**](/blog/2026/12-apsor-archive/) (`AlexTrinityBlock/apsor-archive`), I took the opposite route—a pattern often called **Code Mode**. Instead of sending **28 built-in tools** plus every connected MCP tool on every turn, the model receives **only one tool: `run_code`**. Its schema takes roughly **1,600 JSON characters** (about **20× smaller** than the `36,000`-character built-in catalog budget in `archive-tools-v44`), and attaching more MCP tools adds **zero extra prompt characters**.

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://github.com/AlexTrinityBlock/apsor-archive" target="_blank" rel="noopener noreferrer">AlexTrinityBlock/apsor-archive</a> · <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/docs/agent-tools.md" target="_blank" rel="noopener noreferrer">docs/agent-tools.md</a> · <a href="https://github.com/pydantic/monty" target="_blank" rel="noopener noreferrer">pydantic/monty</a> · Related: <a href="/blog/2026/12-apsor-archive/">Apsor Archive</a> · <a href="/blog/2026/12-pydantic-monty-code-mode/">Pydantic Monty &amp; Code Mode</a></p>

## 1. The One Tool: `run_code`

The entire outbound tool list sent to the model contains a single function signature:

- **Name:** `run_code`
- **Single argument:** `code: str` (`1`–`20,000` characters of Python, with top-level `await` enabled)
- **Schema budget:** ~`1,600` JSON characters (enforced `< 2,500` by `RUN_CODE_DEFINITION_MAX_CHARS = 2_500` in `test_tool_catalog_budget.py`)

For context, trimming the built-in catalog in `archive-tools-v41` only got it down from **~42,800** to **~25,200** characters. Once `archive-tools-v44` added 10 Gmail and Calendar tools (~6,900 characters), the full catalog budget rose to `TOOL_DEFINITIONS_MAX_CHARS = 36_000`. Moving everything behind `run_code` turns a growing tax into a fixed cost.

Under the hood, `run_code` executes inside [**Monty**](https://github.com/pydantic/monty) (`pydantic-monty>=1.7.0`), Pydantic's Rust-based Python interpreter—something I explored in more detail in [Pydantic Monty & Code Mode](/blog/2026/12-pydantic-monty-code-mode/). Every call runs in a fresh worker subprocess with **zero filesystem, network, environment variable, or subprocess access**, exposing only a small standard library (`json`, `re`, `math`, `datetime`, `collections`, `asyncio`). Default resource limits keep runs predictable:

- **4 concurrent workers** per process (`agent_code_workers`, checkout timeout 30 s)
- **30 s execution time** (`agent_code_max_duration_seconds`; waiting on host tools does not count)
- **256 MiB heap** (`agent_code_max_memory_mb`)
- **100 host calls** per run (`agent_code_max_tool_calls`) and **recursion depth 200** (`max_recursion_depth`)
- **64,000 output characters** (`max_output_chars`, truncated with a note) and **16 MiB max snapshot** when pausing for approval

Because variables do **not** persist across calls, each `run_code` invocation starts clean and returns one compact JSON payload (`output`, `result`, `error`, `notes`) to the model. Raw tool outputs stay inside Python memory, so filtering, regex matching, and arithmetic happen before anything consumes **Token** (context text unit) budget in the conversation history.

<figure class="mfig-frame">
<img src="/images/one-tool-agent-design/fig01-one-tool-vs-many-tools.svg" alt="Comparison diagram showing traditional multi-tool JSON schema overhead (~36,000 chars plus growing MCP tools) versus Apsor Archive's single run_code tool (~1,600 chars with zero extra MCP prompt overhead)" loading="eager" />
<figcaption>FIG 01 // Traditional all-tools-in-prompt layout (~36,000 JSON chars + MCP growth) versus a single <code>run_code</code> tool (~1,600 chars fixed, ~20× smaller).</figcaption>
</figure>

## 2. Three Meta Tools Inside the Sandbox

Inside the Monty sandbox, the agent cannot touch the outside world directly. Instead, it reaches every built-in and MCP tool through **three async host functions** injected as Python stubs in the `run_code` description:

| Meta Tool | Signature | Purpose & Key Guardrail |
| :--- | :--- | :--- |
| `search_tools` | `search_tools(query: str, limit: int = 10)` | Finds relevant tools and returns short `{"id", "purpose"}` stubs (plus `source`/`runs` for MCP). Query max 500 chars; limit 1–30. |
| `get_tools` | `get_tools(ids: list[str])` | Fetches full descriptions and **JSON Schema** parameters only for the IDs you plan to use. Live cap: `GET_TOOLS_MAX_IDS = 20`. |
| `call_tool` | `call_tool(id: str, arguments: dict)` | Executes a built-in tool (`read_file`) or remote MCP tool (`mcp.<server>.<tool>`) through normal validation, **RLS** (Row-Level Security), quotas, permissions, and approval gates. |

In practice, the model discovers tools on demand, inspects their schemas, calls them, and filters the results in a single script:

```python
hits = await search_tools("read a file")
tools = await get_tools(["read_file"])
print(tools[0]["parameters"])

import re
text = await call_tool("read_file", {"file_id": 12})
matches = [line for line in text.splitlines() if re.search(r"budget|\d{4}-\d{2}", line)]
print(matches[:20])
```

Two details make this feel surprisingly smooth in production:

- **Parallel calls with `asyncio.gather(...)`:** Using Python's `asyncio` module, independent reads run concurrently inside one `run_code` turn instead of bouncing back and forth across multiple LLM turns.
- **Human-in-the-loop pause/resume:** `run_code` itself never prompts for permission. If a nested `call_tool` requires approval (such as `text_edit`, `gmail_send`, or an MCP tool set to `Ask`), Monty calls `snapshot.dump()` to serialize the interpreter state into the owner-only `agent_approval` row. Once you approve, a fresh worker reloads the snapshot and finishes the script; declining raises `PermissionError` right inside the code. Meanwhile, each nested call still renders as its own `#n` step card in the chat UI.

<figure class="mfig-frame">
<img src="/images/one-tool-agent-design/fig02-three-meta-tools-loop.svg" alt="Flow diagram of the three meta tools inside the Monty sandbox: search_tools discovers stubs, get_tools loads JSON schemas, and call_tool invokes built-in or MCP tools with parallel gather and snapshot pause/resume for human approval" loading="lazy" />
<figcaption>FIG 02 // Inside the Monty sandbox: <code>search_tools</code> → <code>get_tools</code> → <code>call_tool</code>, with <code>asyncio.gather()</code> concurrency and <code>snapshot.dump()</code> suspend/resume for human approval.</figcaption>
</figure>

## 3. Searching Countless Tools Without Prompt Bloat

Putting only one tool in the prompt works only if the agent can reliably **find** the right hidden tool. In Apsor Archive, the searchable pool combines **28 built-in tools** with every enabled remote MCP tool (indexed individually as `mcp.<server>.<tool>`). Unavailable tools—such as unconfigured web search or disabled MCP actions—are withheld from the pool so the agent never sees or calls them.

Each tool's searchable `index_text` is built from its ID (with `_` and `.` turned into spaces), `purpose`, `description`, and flattened parameter descriptions. Queries run through a hybrid pipeline:

1. **Vector similarity:** Built-in tool vectors are computed on demand and cached in process memory as **fp16** (16-bit half-precision float) unit vectors (`_builtin_vectors`, cap `1,024`). Remote MCP tool vectors are persisted on each owner-only `mcp_server_tool` row and lazily re-embedded when the model, dimension, or `definition_hash` changes.
2. **BM25 lexical search:** Keyword matching runs alongside vector search, with a **CJK n-gram** (overlapping Chinese/Japanese/Korean character chunks) fallback so non-spaced queries match cleanly.
3. **RRF fusion (`k=60`):** Both ranked lists are merged using **Reciprocal Rank Fusion** (`rerank_candidates`, `k=60`). Ties break by vector rank, then catalog order, with no hard score cutoff.
4. **Graceful fallback:** If no embedding model is configured or an embedding call fails, search falls back to `lexical` (**BM25**-only) mode instead of breaking the turn.

Combined with structural hygiene enforced by `test_tool_catalog_budget.py` (no error codes, result-only fields, or XML markup inside tool descriptions), the model gets just enough signal to pick the right tool and learns edge-case details from tool results only when they actually occur.

<figure class="mfig-frame">
<img src="/images/one-tool-agent-design/fig03-hybrid-tool-search.svg" alt="Architecture diagram of hybrid tool search combining in-memory fp16 built-in tool vectors and persisted MCP tool vectors with BM25 lexical search and CJK n-gram fallback, fused via RRF (k=60) and degrading gracefully to BM25-only" loading="lazy" />
<figcaption>FIG 03 // Hybrid tool search: fp16 built-in vector cache (1,024 cap) + persisted <code>mcp_server_tool</code> vectors + BM25 (CJK n-gram fallback), fused with RRF (<code>k=60</code>).</figcaption>
</figure>

## 4. Key Trade-offs & When to Use It

- **One extra discovery step vs. huge prompt savings:** When an agent already knows the exact tool name, direct tool calling can skip `search_tools`. Once you cross ~20+ tools or add dynamic MCP servers, the constant `~1,600`-char `run_code` schema and in-sandbox filtering quickly win on both cost and context clarity.
- **Note on a legacy constant:** In the live `run_code` path (`code_mode.py` and `docs/agent-tools.md`), `GET_TOOLS_MAX_IDS` is **`20`**. You may still spot `GET_TOOLS_MAX_IDS = 5` in `tool_search_domain.py`, which belongs to the retired provider-level meta tools kept only for replaying old transcripts.
- **Real security boundaries stay intact:** `run_code` never weakens permissions. Every nested `call_tool` still runs inside the user's PostgreSQL **RLS** session, validates arguments strictly, respects quotas, and triggers approval cards when required.
- **Better fit for multi-step orchestration:** If your app only exposes 3–5 tiny static tools, plain JSON tool calling is simpler. If your tool catalog keeps growing—or your agent frequently filters large outputs and chains parallel calls—the `1 tool → 3 meta tools → ∞ tools` pattern keeps both your prompt and your architecture clean.

## Quick-Reference Glossary

| Term | Short Explanation |
| :--- | :--- |
| **LLM** | Large Language Model—the AI model that reads the prompt and writes responses or tool calls. |
| **AI Agent** | An LLM wrapped in a loop that can plan, call external tools, inspect results, and take follow-up steps. |
| **MCP** | Model Context Protocol—a standard way to plug external tool servers (GitHub, Jira, weather, etc.) into an agent. |
| **JSON Schema** | A structured JSON specification describing a tool's accepted parameter names, types, and constraints. |
| **Code Mode** | Giving the model a code execution tool so it calls APIs/tools in code rather than emitting one JSON tool call per step. |
| **Sandbox** | An isolated runtime that restricts memory, CPU time, filesystem, and network access for untrusted code. |
| **Monty** | `pydantic-monty`, Pydantic's lightweight Python interpreter written in Rust with fast startup and snapshot/resume support. |
| **Meta Tool** | A tool that discovers, inspects, or invokes other tools (`search_tools`, `get_tools`, `call_tool`). |
| **RLS** | Row-Level Security—a PostgreSQL feature that isolates database rows per user account automatically. |
| **BM25** | A classic keyword-based ranking algorithm widely used in full-text search engines. |
| **RRF** | Reciprocal Rank Fusion—a simple formula that merges multiple ranked search lists using rank positions (`k=60`). |
| **CJK n-gram** | Splitting Chinese, Japanese, or Korean text into short overlapping character chunks so keyword search works without spaces. |
| **fp16** | 16-bit floating-point number format used to cut vector memory footprint roughly in half. |
| **Token** | The small text unit LLMs bill and count against their context window limit. |

<p class="mfig-source-note"><strong>Verified Primary Links:</strong> <a href="https://github.com/AlexTrinityBlock/apsor-archive" target="_blank" rel="noopener noreferrer">AlexTrinityBlock/apsor-archive</a> · <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/README.md" target="_blank" rel="noopener noreferrer">README.md</a> · <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/docs/agent-tools.md" target="_blank" rel="noopener noreferrer">docs/agent-tools.md</a> · <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/backend/app/module/agent/domain/run_code_domain.py" target="_blank" rel="noopener noreferrer">run_code_domain.py</a> · <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/backend/app/module/agent/service/code_mode.py" target="_blank" rel="noopener noreferrer">code_mode.py</a> · <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/backend/app/infrastructure/sandbox/monty_sandbox.py" target="_blank" rel="noopener noreferrer">monty_sandbox.py</a> · <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/backend/app/module/agent/domain/tool_search_domain.py" target="_blank" rel="noopener noreferrer">tool_search_domain.py</a> · <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/backend/app/module/agent/service/tool_search_service.py" target="_blank" rel="noopener noreferrer">tool_search_service.py</a> · <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/backend/tests/test_tool_catalog_budget.py" target="_blank" rel="noopener noreferrer">test_tool_catalog_budget.py</a> · <a href="https://github.com/pydantic/monty" target="_blank" rel="noopener noreferrer">pydantic/monty</a> · <a href="https://pypi.org/project/pydantic-monty/" target="_blank" rel="noopener noreferrer">pydantic-monty (PyPI)</a></p>
