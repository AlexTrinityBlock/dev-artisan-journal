---
title: "Don't Overstuff the Toolbox: Dynamic Tool Loading for AI Agents with MCP & OpenAI Tool Search"
description: "How MCP Client Best Practices (2026-07-28) and OpenAI's Tool Search API replace upfront 150K-token tool dumps with progressive discovery, namespaces, programmatic sandboxes, and cache-safe context-end injection."
pubDate: 2026-12-11
category: "Agent Engineering"
tags: ["mcp", "openai", "tool-search", "agent-engineering", "context-window", "prompt-caching"]
featured: false
author: "Alex Trinity"
readTime: "12 min read"
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover with MCP and OpenAI Developers marks illustrating dynamic tool loading from 150K to 2K tokens"
---

# Don't Overstuff the Toolbox: Dynamic Tool Loading for AI Agents with MCP & OpenAI Tool Search

Connecting an AI agent to dozens of servers and hundreds of tools creates an immediate context-engineering failure: **the overstuffed toolbox**. Before the user even types a question, eager tool loading dumps roughly **150,000 tokens** of JSON schemas, parameter descriptions, and enum lists straight into the prompt. Every turn pays higher latency and token cost for definitions the model will never call, while competing schemas actively degrade tool-selection accuracy.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://modelcontextprotocol.io/docs/2026-07-28/develop/clients/client-best-practices">Model Context Protocol: Client Best Practices (2026-07-28)</a> · <a href="https://developers.openai.com/api/docs/guides/tools-tool-search">OpenAI API Guide: Tool search</a></p>

Both the **Model Context Protocol (MCP) Client Best Practices (`2026-07-28`)** and **OpenAI's Tool Search API (`gpt-5.4+`)** converge on the same architectural principle: keep the upfront tool surface minimal, let the model discover capabilities on demand, and preserve prefix prompt caches while doing so.

<figure class="mfig-frame"><img src="/images/dynamic-tools/official-mcp-progressive-discovery.svg" alt="Official MCP diagram comparing ~150,000 tokens upfront vs ~2,000 tokens with progressive discovery" width="760" height="440" loading="eager" /><figcaption>FIG 01 // Official MCP 2026-07-28 comparison: loading all tool definitions upfront consumes ~150,000 tokens, whereas progressive discovery uses ~2,000 tokens by loading only what the task requires.</figcaption></figure>

## Why Eager Tool Loading Breaks at Scale

The MCP `2026-07-28` Client Best Practices specification identifies two distinct ways eager tool loading breaks production agents:

1. **Upfront tool-definition bloat:** Serializing hundreds of full `inputSchema` objects into every request crowds out conversation history, increases time-to-first-token, and forces the model to disambiguate between dozens of overlapping functions on every reasoning step.
2. **Intermediate output bloat:** Even when the model picks the right tool, sequential direct calls force huge intermediate payloads—raw log dumps, paginated records, or database rows—back through the model's context window just so the agent can extract a single field or pass an ID to the next tool.

Dynamic loading is not free, either: it adds discovery round-trips and retrieval complexity. That is why MCP Client Best Practices recommends a **1%–5% context window threshold**: if your total tool definitions occupy less than 1%–5% of the model's context window, eager loading is simpler and faster. Once definitions cross that threshold—typically around a few dozen tools across multiple servers—switch to progressive discovery.

## MCP Progressive Tool Discovery (`2026-07-28` Spec)

To replace monolithic `tools/list` dumps, the MCP `2026-07-28` specification outlines a **3-layer progressive discovery pattern** that separates *browsing* from *inspection* and *execution*:

- **Layer 1 — Catalog (`search_tools({ query })`):** The host exposes a lightweight search tool that returns only matching tool names and one-line descriptions. No parameter schemas are loaded yet.
- **Layer 2 — Inspect (`get_tool_details({ name })`):** Once the model narrows down a candidate, it fetches the full `inputSchema`, optional `outputSchema`, and usage notes for that specific tool.
- **Layer 3 — Execute (`tools/call`):** The model invokes the tool with exact, verified parameter types.

### Retrieval Strategies

How the host implements `search_tools` depends on catalog size and latency budget:

- **Keyword / lexical search:** Fast BM25 or regex matching over tool names, server names, and descriptions. Deterministic and zero-cost, ideal up to a few hundred tools.
- **Embedding-based search:** Semantic vector similarity when user intent phrasing diverges from internal tool names (e.g., matching *"check why checkout is 500ing"* to `observability_queryTraces`).
- **Subagent-based discovery:** Delegating catalog filtering to a fast, cheap model (such as Claude Haiku or Gemini Flash) that reads summaries and returns the top candidates.
- **Hybrid or provider-native search:** Combining BM25 + embeddings, or delegating directly to provider-native tool search (OpenAI `tool_search` or Anthropic tool search).

### Dynamic Server Management & Caching

At enterprise scale, even maintaining live connections to every MCP server wastes resources. The `2026-07-28` spec pairs tool search with **dynamic server lifecycle management**:

1. `search_available_servers` locates relevant integrations from a registry without connecting to them.
2. `enable_server` establishes the transport session on demand.
3. `server/discover` and `tools/list` populate the host's local catalog.
4. `disable_server` tears down idle connections at conversation boundaries.

To avoid redundant `tools/list` round-trips, hosts cache discovered schemas with explicit `ttlMs` and `cacheScope` policies, and subscribe to live invalidations via `subscriptions/listen` (`toolsListChanged: true` / `notifications/tools/list_changed`) so stale tool definitions are evicted immediately when a server updates.

### Prompt Cache Interaction

A subtle trap in naive dynamic loading is **breaking the provider's prefix prompt cache**. Most LLM providers cache the prefix up to and including the `tools` array. If your harness mutates, inserts, or re-sorts the `tools` array mid-conversation as new tools are discovered, the entire prefix cache invalidates on the next turn—often costing *more* in uncached input tokens than progressive discovery saved.

MCP Client Best Practices documents two cache-safe mitigations:

- **Append after the cache breakpoint:** Keep the base `tools` array immutable and inject newly discovered tool definitions *after* the prefix cache breakpoint (for example, in the trailing message sequence).
- **Single stable meta-tool:** Keep the `tools` array fixed to a tiny set of discovery primitives plus a single `call_tool({ name, args })` meta-tool that dispatches to any inspected MCP tool under the hood.

<figure class="mfig-frame"><img src="/images/dynamic-tools/fig01-mcp-3layer-discovery.svg" alt="Diagram of MCP 3-layer progressive tool discovery, dynamic server lifecycle, and prompt cache protection" width="960" height="460" loading="lazy" /><figcaption>FIG 02 // MCP 3-layer progressive discovery (Catalog → Inspect → Execute), dynamic server management, and prompt-cache-safe append/meta-tool patterns.</figcaption></figure>

## MCP Programmatic Tool Calling (Code Mode)

Progressive discovery solves upfront schema bloat, but it does not solve **intermediate payload bloat**. When an agent needs to fetch 500 error logs, filter for a specific trace ID, and open a ticket, sequential tool calls still push all 500 log records through the LLM context window.

MCP's answer is **Programmatic Tool Calling (Code Mode)**: instead of calling tools one by one through natural-language turns, the host compiles discovered MCP `inputSchema` definitions (and optional `outputSchema` definitions) into **typed API bindings** inside an isolated sandbox—such as **Deno**, **`isolated-vm`**, **Monty**, **`pctx`**, or **Wasmtime**. When an MCP server omits `outputSchema`, hosts can bridge untyped responses using an `extract(value, ExpectedType)` helper backed by a small model.

The agent writes a single concise script (~200 tokens) that calls multiple tools directly (`logging_getLogs`, `ticketing_createIssue`), loops and filters records in memory inside the sandbox, and emits only a compact `console.log` summary (~15 tokens) back to the model.

### Security & Error Handling in the Sandbox

Running LLM-generated code around privileged tools requires strict containment:

- **Zero direct network or credential access:** Sandbox code never sees API keys, OAuth tokens, or raw network sockets. Every tool invocation crosses a host-controlled broker.
- **Per-call authorization & untrusted-input policy:** The host broker enforces per-tool permissions, resource limits (CPU, memory, wall-clock timeout), and cross-server untrusted-input policies so data read from an external server cannot silently trigger exfiltration on an internal one.
- **Structured exception propagation:** When an MCP tool returns `isError: true`, the broker translates it into a thrown exception inside the sandbox, allowing the agent's `try`/`catch` block to recover or fall back without wasting a full LLM turn.

<figure class="mfig-frame"><img src="/images/dynamic-tools/official-mcp-programmatic-calling.svg" alt="Official MCP diagram comparing ~100K+ tokens in direct calling vs ~200-token script and ~15-token summary in programmatic calling" width="900" height="900" loading="lazy" /><figcaption>FIG 03 // Official MCP 2026-07-28 comparison: direct calling passes ~100K+ tokens of intermediate payloads through the model, while programmatic calling runs a ~200-token script in a sandbox and returns a ~15-token summary.</figcaption></figure>

## OpenAI Tool Search (`gpt-5.4+` Responses API & Agents API)

While MCP standardizes discovery at the protocol and client-harness layer, OpenAI provides first-class **Tool Search** directly in the **Responses API** (`gpt-5.4` and later; official documentation examples also target `gpt-6-astra` / `gpt-6.2-astra`) and automatic discovery for MCP/plugins in the **Agents API**.

<figure class="mfig-frame"><img src="/images/dynamic-tools/official-openai-tool-search-og.avif" alt="Official OpenAI Developers Tool search documentation card" width="1200" height="630" loading="lazy" /><figcaption>FIG 04 // Official OpenAI Developers documentation banner for the Tool search guide.</figcaption></figure>

Enabling Tool Search requires two changes to a Responses API request:

1. Include `{"type": "tool_search"}` in the top-level `tools` array.
2. Mark functions or MCP server definitions with `"defer_loading": true`.

### Grouping with Namespaces (`"type": "namespace"`)

There is an important distinction in how much metadata deferred items expose upfront:

- **Standalone deferred functions** (`"defer_loading": true` at the top level) still expose their `name` and `description` in the initial context, deferring only their `parameters` schema.
- **Namespaces (`"type": "namespace"`) and MCP servers** hide *all* inner function definitions upfront—the model sees **only** the namespace or server `name` and `description`.

OpenAI recommends grouping deferred functions into logical namespaces or MCP servers and keeping each namespace to **fewer than 10 functions** so a single `tool_search_call` loads a focused, high-signal cluster without bloating the context.

```python
from openai import OpenAI

client = OpenAI()

response = client.responses.create(
    model="gpt-6.2-astra",
    tools=[
        {"type": "tool_search"},
        {
            "type": "namespace",
            "name": "crm",
            "description": "Manage customer accounts, contacts, and support tickets.",
            "tools": [
                {
                    "type": "function",
                    "name": "get_customer_by_email",
                    "description": "Look up a customer record by email address.",
                    "defer_loading": True,
                    "parameters": {
                        "type": "object",
                        "properties": {
                            "email": {"type": "string"}
                        },
                        "required": ["email"],
                        "additionalProperties": False,
                    },
                },
                {
                    "type": "function",
                    "name": "create_support_ticket",
                    "description": "Open a new support ticket for a customer ID.",
                    "defer_loading": True,
                    "parameters": {
                        "type": "object",
                        "properties": {
                            "customer_id": {"type": "string"},
                            "summary": {"type": "string"},
                            "priority": {"type": "string", "enum": ["low", "medium", "high"]},
                        },
                        "required": ["customer_id", "summary", "priority"],
                        "additionalProperties": False,
                    },
                },
            ],
        },
    ],
    input="Find the account for alex@example.com and open a high-priority billing ticket.",
)
```

### Hosted vs. Client-Executed Tool Search

OpenAI supports two execution modes on `{"type": "tool_search"}`:

| Aspect | Hosted (`execution: "server"`, default) | Client-Executed (`execution: "client"`) |
| --- | --- | --- |
| **Search engine** | OpenAI executes search server-side over the request's deferred `tools`. | Your application executes custom search (BM25, vector DB, permissions filter). |
| **Schema configuration** | No custom `parameters` needed. | Define a custom `parameters` JSON schema on `{"type": "tool_search"}`. |
| **Turn 1 output item** | `tool_search_call` with `call_id: null`, followed inline by `tool_search_output` and `function_call`. | `tool_search_call` with a **non-null `call_id`** returned to your client. |
| **Turn 2 input** | Handled automatically within the server loop. | Client submits `tool_search_output` with matching `call_id` and `tools: [...]`. |

Client-executed mode is especially useful when your tool catalog lives in an external vector store, requires per-tenant ACL filtering before schemas are even revealed, or exceeds what you want to serialize into the request payload.

### Cache Preservation & `additional_tools`

OpenAI's Tool Search is explicitly designed to protect **prefix prompt caching**. When `tool_search_output` returns discovered schemas, the API injects those tools **at the end of the context window** rather than mutating the initial `tools` prefix. As a result:

- The cached prefix (system instructions, namespace summaries, and earlier conversation turns) stays intact.
- Tools returned in `tool_search_output.tools` remain callable across subsequent turns; **do not remove them** from conversation state, because deleting a previously injected `tool_search_output` invalidates the cache from that point forward.
- For programmatic or out-of-band tool injection without a search turn, OpenAI also supports `{"type": "additional_tools", "role": "developer", "tools": [...]}` items injected at the end of the context.
- In the **Agents API**, tool search is enabled automatically for connected MCP servers and plugins without manual `defer_loading` wiring.

<figure class="mfig-frame"><img src="/images/dynamic-tools/fig02-openai-tool-search-modes.svg" alt="Diagram of OpenAI Tool Search server vs client execution modes and context-end injection" width="960" height="480" loading="lazy" /><figcaption>FIG 05 // OpenAI Tool Search architecture: deferred namespaces (&lt;10 functions), Hosted vs. Client-Executed discovery, and context-end injection for prefix-cache preservation.</figcaption></figure>

## Architecture Decision Matrix (When to Use Which)

Choosing between MCP-level patterns and OpenAI's native `tool_search` comes down to where your tools live, how large intermediate payloads get, and whether you need multi-provider portability:

| Pattern | Best For | Schema Token Savings | Intermediate Payload Savings | Prompt Cache Strategy |
| --- | --- | --- | --- | --- |
| **MCP Progressive Discovery** (3-layer) | Multi-provider agents, custom harnesses, dynamic MCP server registries (`search_available_servers` / `enable_server`). | High (~150K → ~2K tokens) | None (still sequential `tools/call`) | Append after cache breakpoint or use stable `call_tool` meta-tool. |
| **MCP Programmatic Calling** (Code Mode) | Data-heavy workflows (logs, rows, multi-step loops, filtering) where intermediate results exceed context. | High (typed stubs or on-demand compile) | **Very High** (~100K+ → ~15-token summary) | Sandbox code executes in one turn; static bindings stay stable. |
| **OpenAI Hosted `tool_search`** (`execution: "server"`) | `gpt-5.4+` Responses API apps with tens to hundreds of tools grouped in `<10`-tool namespaces or MCP servers. | High (namespace/server summaries only) | None (standard `function_call` turns) | Built-in **context-end injection** preserves prefix cache automatically. |
| **OpenAI Client `tool_search`** (`execution: "client"`) | Massive external catalogs, custom BM25/vector retrieval, or strict per-user ACL filtering before loading schemas. | Very High (nothing deferred sent upfront) | None (standard `function_call` turns) | Built-in **context-end injection** via `tool_search_output.tools`. |

In practice, these patterns compose cleanly. You can use **OpenAI `tool_search`** (or **MCP 3-layer discovery**) to keep upfront definitions under the 1%–5% context threshold, and pair it with **MCP Code Mode** whenever a workflow needs to crunch large intermediate datasets inside a sandbox.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://modelcontextprotocol.io/docs/2026-07-28/develop/clients/client-best-practices">Model Context Protocol: Client Best Practices (2026-07-28)</a> · <a href="https://developers.openai.com/api/docs/guides/tools-tool-search">OpenAI API Guide: Tool search</a></p>
