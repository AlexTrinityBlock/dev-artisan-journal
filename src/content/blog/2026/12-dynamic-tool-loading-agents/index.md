---
title: "Dynamic Tool Loading for High-Efficiency Context and KV Cache"
description: "Why mutating tools[] mid-conversation destroys KV Cache on vLLM, SGLang, and API gateways—and how freezing three static meta-tools preserves 100% prefix cache hits."
pubDate: 2026-12-11T00:40:20+01:00
category: "Agent Engineering"
tags: ["mcp", "kv-cache", "tool-search", "agent-engineering", "vllm", "prompt-caching"]
keywords: ["Dynamic Tool Loading", "KV Cache", "Prefix Cache Hit", "vLLM", "SGLang", "Model Context Protocol (MCP)", "Prompt Caching", "Token Optimization", "AI Engineer", "LLMOps"]
featured: false
author: "Alex Trinity"
readTime: "10 min read"
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover illustrating dynamic tool loading from 150K to 2K tokens with prefix cache preservation"
---

# Don't Mutate the Toolbox: Cache-Safe Dynamic Tool Loading for AI Agents

Connecting an AI agent to dozens of MCP servers and hundreds of functions creates an immediate context-engineering failure: **the overstuffed toolbox**. Eagerly dumping every JSON schema, parameter description, and enum list into the prompt burns roughly **150,000 tokens** before the user asks a single question. Both the **MCP Client Best Practices (`2026-07-28`)** and the **MCP Progressive Disclosure Charter (`2026-06`)**—structured around Grouping, Tool Search, and Code Mode—recommend progressive discovery once tool definitions cross **1%–5% of the context window**.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://modelcontextprotocol.io/docs/2026-07-28/develop/clients/client-best-practices">Model Context Protocol: Client Best Practices (2026-07-28)</a> · <a href="https://modelcontextprotocol.io/community/working-groups/progressive-disclosure">Model Context Protocol: Progressive Disclosure Charter (2026-06)</a> · <a href="https://developers.openai.com/api/docs/guides/tools-tool-search">OpenAI API Guide: Tool search</a></p>

<figure class="mfig-frame"><img src="/images/dynamic-tools/official-mcp-progressive-discovery.svg" alt="Official MCP diagram comparing ~150,000 tokens upfront vs ~2,000 tokens with progressive discovery" width="760" height="440" loading="eager" /><figcaption>FIG 01 // Official MCP 2026-07-28 comparison: eager tool loading consumes ~150,000 tokens upfront, while progressive discovery loads only ~2,000 tokens of task-relevant schemas.</figcaption></figure>

Yet the naive fix—searching for tools on Turn 1 and injecting their schemas into `tools[]` on Turn 2—triggers a costly paradox. **Mutating `tools[]` mid-conversation invalidates the prefix KV Cache and often costs *more* in uncached prefill tokens than eager loading.**

## Low-Level KV Cache Mechanics: Why `tools[]` Is Sacred

To understand why dynamic `tools[]` mutation backfires, you have to look at how inference engines and API gateways serialize a request into a token stream before computing attention keys and values.

In the **Anthropic Messages API**, prompt caching evaluates prefixes in a strict hierarchy: **`tools` → `system` → `messages`**. In self-hosted open-weight inference engines (**vLLM** and **SGLang**), the server applies the model's Jinja chat template to render **`system + tools` → `messages`** into a flat token array. In both architectures, `tools[]` sits at the absolute root of the prompt—before the system prompt and before Turn 1.

That root position interacts fatally with how modern engines index KV memory:

- **vLLM 16-Token Block Hashing:** vLLM's Automatic Prefix Caching (APC) partitions the rendered token stream into fixed **16-token KV blocks**. Each block is keyed by a chained hash of `(parent_block_hash, token_ids[i..i+15])`. If you insert, remove, or reorder a single tool schema inside `tools[]` on Turn 2, the token IDs inside Block 0 (or the boundary where `tools[]` meets `system`) change. Because every subsequent block's hash depends on its parent hash, **100% of downstream blocks—the system prompt, conversation history, and prior tool outputs—suffer a cache miss** and must be recomputed from scratch.
- **SGLang RadixAttention Prefix Trees:** SGLang stores cached KV states in a **radix tree** over token sequences in GPU HBM. Mutating `tools[]` forces the radix tree to split right at the root divergence point, creating an uncached branch for the entire remainder of the conversation. Even if 98% of the `messages[]` tokens are identical to Turn 1, they cannot reuse the Turn 1 KV tensors because their prefix path no longer matches.
- **Non-Deterministic JSON Key Ordering:** Even without adding tools, rebuilding `tools[]` dynamically from a `Map` or database query with shifting object key insertion order (e.g., `properties` serialized before `description` on Turn 1, and after `description` on Turn 2) alters the BPE tokenization of the JSON string. That single key swap silently drops your prefix cache hit rate from >90% to 0%.
- **Provider-Specific Failure Modes:** OpenAI's Responses API (`tool_search`, `defer_loading: true`, and `additional_tools`) avoids this trap inside its managed runtime by appending discovered schemas to the **tail of the active context** rather than rewriting `tools[]`. Step outside OpenAI's loop, however, and portability collapses: Anthropic's API rejects combining `defer_loading: true` with `cache_control` on the same tool definition (`400 Bad Request`), while cross-provider gateways such as LiteLLM either strip `tool_search` on unsupported routes or fall back to dumping every deferred schema upfront.

<figure class="mfig-frame"><img src="/images/dynamic-tools/fig01-kv-cache-trap.svg" alt="Diagram contrasting KV Cache invalidation when mutating tools[] vs cache preservation when appending to messages[]" width="960" height="480" loading="lazy" /><figcaption>FIG 02 // Why mutating tools[] busts vLLM 16-token block hashing and SGLang RadixAttention from Turn 1 onward, whereas appending discoveries to messages[] preserves the prefix.</figcaption></figure>

## The Universal Solution: Freeze `tools[]`, Append to `messages[]`

To guarantee **100% prefix KV Cache hits** across OpenAI, Anthropic, vLLM, and SGLang, stop treating `tools[]` as a mutable registry. Freeze `tools[]` at Turn 0 to **three static Meta-Tools** (~300–500 tokens total) serialized with deterministic key ordering:

1. **`search_tools`**: Queries the Host's local catalog using hybrid **BM25 + vector similarity** (or regex/subagent filtering). Supports three progressive detail levels—`name_only`, `summary`, and `full`—so the model only pays context tokens for the metadata it needs.
2. **`get_tool_details`**: Fetches the complete `inputSchema` (and optional `outputSchema`) for 1–3 shortlisted candidates, backed by a per-session deduplication cache.
3. **`call_tool({ name, arguments })`**: Dispatches execution through the Host, which validates `arguments` against the real JSON Schema before forwarding to the target MCP server.

```ts
const META_TOOLS = [
  {
    name: "search_tools",
    description: "Search available MCP tools by keyword or intent.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string" },
        detail: { type: "string", enum: ["name_only", "summary", "full"], default: "summary" },
        limit: { type: "integer", minimum: 1, maximum: 10, default: 5 }
      },
      required: ["query"]
    }
  },
  {
    name: "get_tool_details",
    description: "Fetch full inputSchema for 1-3 candidate tool names.",
    inputSchema: {
      type: "object",
      properties: {
        names: { type: "array", items: { type: "string" }, minItems: 1, maxItems: 3 }
      },
      required: ["names"]
    }
  },
  {
    name: "call_tool",
    description: "Execute a discovered tool with validated JSON arguments.",
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string" },
        arguments: { type: "object", additionalProperties: true }
      },
      required: ["name", "arguments"]
    }
  }
] as const;
```

Because `search_tools`, `get_tool_details`, and `call_tool` return standard `tool_result` messages appended strictly to the **tail of `messages[]`**, the `tools[]` prefix remains byte-for-byte identical from Turn 0 to Turn $N$. Every 16-token block in vLLM and every radix node in SGLang stays pinned in cache.

<figure class="mfig-frame"><img src="/images/dynamic-tools/fig02-search-detail-call.svg" alt="Sequence diagram of the universal 3-meta-tool pattern: search_tools, get_tool_details, and call_tool appending to messages[]" width="960" height="480" loading="lazy" /><figcaption>FIG 03 // The universal 3-Meta-Tool loop: frozen tools[] at Turn 0, with discovery and execution results appended to the tail of messages[] for 100% prefix cache reuse.</figcaption></figure>

| Pattern | `tools[]` Prefix Stability | Cross-Provider Portability | Upfront Token Overhead |
| --- | --- | --- | --- |
| **Naive `tools[]` Mutation** | Broken on every discovery turn | High cache-miss penalty everywhere | Low initially, spikes on re-prefill |
| **OpenAI `tool_search`** | Preserved via server-side injection | OpenAI Responses / Agents API only | Minimal (deferred namespaces) |
| **Universal 3-Meta-Tool** | **100% byte-identical** across turns | **Universal** (OpenAI, Anthropic, vLLM, SGLang) | **~300–500 tokens fixed** |

## Production Host Harness in TypeScript

Moving the 3-Meta-Tool pattern into production requires a Host-side dispatcher that handles three subtle failure modes: noisy search results, duplicate schema fetching across turns, and invalid inner arguments (since `call_tool.arguments` is typed as a generic object, the model loses native constrained decoding on inner parameters).

The TypeScript harness below implements hybrid BM25 + vector ranking for `search_tools`, a per-session `fetchedSchemas` set for `get_tool_details` (returning a compact pointer instead of repeating an 800-token schema), and strict Ajv validation inside `call_tool` so the model self-corrects field-level errors in a single turn:

```ts
import Ajv, { type ValidateFunction } from "ajv";

type DetailLevel = "name_only" | "summary" | "full";

interface ToolEntry {
  name: string;
  serverId: string;
  description: string;
  inputSchema: Record<string, unknown>;
  outputSchema?: Record<string, unknown>;
  embedding: number[];
  validate: ValidateFunction;
  version: string;
}

export class MetaToolHarness {
  private ajv = new Ajv({ allErrors: true, strict: false });
  private registry = new Map<string, ToolEntry>();
  private fetchedInSession = new Map<string, string>(); // toolName -> version

  registerTool(raw: Omit<ToolEntry, "validate">) {
    this.registry.set(raw.name, {
      ...raw,
      validate: this.ajv.compile(raw.inputSchema),
    });
  }

  async dispatch(name: string, args: Record<string, unknown>, queryVec?: number[]) {
    switch (name) {
      case "search_tools":
        return this.handleSearch(
          String(args.query ?? ""),
          (args.detail as DetailLevel) ?? "summary",
          Math.min(Number(args.limit ?? 5), 10),
          queryVec
        );

      case "get_tool_details":
        return this.handleDetails((args.names as string[]) ?? []);

      case "call_tool":
        return this.handleCall(
          String(args.name ?? ""),
          (args.arguments as Record<string, unknown>) ?? {}
        );

      default:
        return { isError: true, content: `Unknown meta-tool: ${name}` };
    }
  }

  private handleSearch(query: string, detail: DetailLevel, limit: number, queryVec?: number[]) {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    const ranked = [...this.registry.values()]
      .map((tool) => {
        const hay = `${tool.name} ${tool.description}`.toLowerCase();
        const bm25 = terms.reduce((acc, t) => acc + (hay.includes(t) ? 1 : 0), 0) / Math.max(terms.length, 1);
        const vec = queryVec ? cosineSimilarity(queryVec, tool.embedding) : 0;
        const score = 0.6 * bm25 + 0.4 * vec; // Hybrid ranker
        return { tool, score };
      })
      .filter((r) => r.score > 0.05)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);

    return {
      isError: false,
      content: ranked.map(({ tool }) => {
        if (detail === "name_only") return { name: tool.name, server: tool.serverId };
        if (detail === "summary") {
          const required = (tool.inputSchema.required as string[]) ?? [];
          return { name: tool.name, server: tool.serverId, description: tool.description, required };
        }
        return { name: tool.name, description: tool.description, inputSchema: tool.inputSchema };
      }),
    };
  }

  private handleDetails(names: string[]) {
    const results = names.slice(0, 3).map((name) => {
      const tool = this.registry.get(name);
      if (!tool) return { name, error: "Tool not found. Re-run search_tools." };

      // Dedup cache: avoid re-emitting ~800 tokens if schema is already in context
      if (this.fetchedInSession.get(name) === tool.version) {
        return { name, status: "already_loaded", note: "Schema already present in prior context." };
      }

      this.fetchedInSession.set(name, tool.version);
      return {
        name: tool.name,
        description: tool.description,
        inputSchema: tool.inputSchema,
        ...(tool.outputSchema ? { outputSchema: tool.outputSchema } : {}),
      };
    });

    return { isError: false, content: results };
  }

  private async handleCall(name: string, args: Record<string, unknown>) {
    const tool = this.registry.get(name);
    if (!tool) {
      return { isError: true, content: `Tool '${name}' not found. Call search_tools to refresh.` };
    }

    if (!tool.validate(args)) {
      const errors = (tool.validate.errors ?? []).map((e) => ({
        path: e.instancePath || "/",
        message: e.message,
        params: e.params,
      }));
      return {
        isError: true,
        content: { error: "Argument validation failed", validationErrors: errors },
      };
    }

    return this.forwardToMcpServer(tool.serverId, tool.name, args);
  }

  private async forwardToMcpServer(_serverId: string, _name: string, _args: Record<string, unknown>) {
    // Forward validated JSON-RPC tools/call to the target MCP transport
    return { isError: false, content: { ok: true } };
  }
}

function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0, normA = 0, normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  return dot / (Math.sqrt(normA) * Math.sqrt(normB) + 1e-9);
}
```

Notice how clean the failure boundaries are: if the model guesses an enum value or omits a required nested field, `handleCall` catches it locally in microseconds and returns a structured `validationErrors` array. The MCP server never receives malformed traffic, and the model fixes the exact JSON path on the very next turn.

## MCP `2026-07-28` Client Best Practices: Discovery, Lifecycle & Prompt Caching

In multi-tenant or hot-reloading environments, tools are rarely static. The **MCP `2026-07-28` Client Best Practices** formalize how Hosts index, retrieve, and cache dynamic server capabilities without bloating the context window or breaking KV Cache prefixes:

- **Background Indexing & the 1%–5% Threshold:** Instead of dumping every server's full `tools/list` payload into the prompt, the Host fetches and indexes `tools/list` in the background. When total tool schemas exceed **1%–5% of the context window** (for example, **~150K tokens** under eager loading vs. **~2K tokens** under progressive discovery), the Host switches to deferred discovery.
- **Dynamic Server Management:** Connect and disconnect MCP servers lazily per task, but treat **server disconnection as a conversation-boundary operation**—disconnecting or removing servers mid-conversation mutates the prompt prefix and invalidates KV/prompt caches. Pair dynamic server activation with **Agent Skills** that explicitly declare their required MCP servers so the Host only connects what the active skill needs.
- **Three Detail / Granularity Levels & Grouping:** Expose progressive detail levels—`name-only`, `name-and-description`, and `full-schema`—mapped directly to **Catalog** (`search_tools`), **Inspect** (`get_tool_details`), and **Execute** (`call_tool`), optionally organized via server-based grouping so models can browse a server's domain before pulling full JSON Schemas.

### Four Discovery Strategies Compared

The `2026-07-28` specification outlines four retrieval strategies for Host-side `search_tools` implementations:

| Strategy | Mechanism | Strengths | Trade-offs |
| :--- | :--- | :--- | :--- |
| **Keyword (`BM25` / regex)** | Lexical matching over tool names, descriptions, and server tags | Zero-latency, deterministic, zero external model cost | Misses synonyms when user intent and tool naming diverge |
| **Embedding (vector similarity)** | Semantic nearest-neighbor search over pre-embedded tool definitions | Handles paraphrased queries and broad natural-language intents | Requires embedding index maintenance when catalogs change |
| **Subagent-based** | Lightweight model (e.g., Claude Haiku or Gemini Flash) filters candidate catalogs | Strong reasoning over ambiguous multi-step tool needs | Adds subagent inference latency and token cost per search |
| **Hybrid** | Combines BM25/regex exact-match signals with vector similarity or reranking | Balances exact identifier recall with semantic flexibility | Slightly more Host indexing complexity |

Use **built-in provider search** (such as Anthropic `tool_search_tool` or OpenAI `tool_search`) when standard lexical/semantic ranking suffices and you want zero Host index maintenance; use **custom Host search** when you need domain-specific ranking signals, multi-server namespace weighting, or strict per-user **ACL filtering** before tool names ever reach the model.

### Lifecycle Events, Memoization & Prompt-Cache Preservation

To keep Host indexes fresh without invalidating LLM KV caches, MCP `2026-07-28` defines explicit cache-control and invalidation primitives:

- **`server/discover` & `ttlMs` / `cacheScope`:** Returns available capabilities alongside explicit caching hints (`ttlMs` and `"session"`, `"global"`, or `"request"` scope) plus host-side **definition memoization** across turns.
- **`subscriptions/listen` (`toolsListChanged: true`) & `notifications/tools/list_changed`:** When a server emits `notifications/tools/list_changed`, the Host immediately invalidates cached `tools/list`, `server/discover`, and `resources/read` entries—even before `ttlMs` expires.
- **Explicit Prompt-Cache Guidance:** MCP `2026-07-28` explicitly warns against mutating the leading `tools[]` prefix mid-session. Clients must either **append newly discovered definitions after the cache breakpoint** or **route all execution through a stable `call_tool({ name, args })` meta-tool** so the leading prefix stays frozen.

With the 3-Meta-Tool architecture, `notifications/tools/list_changed` updates **only the Host's local `MetaToolHarness` registry**:

1. `notifications/tools/list_changed` arrives from an MCP server.
2. The Host calls `tools/list` on that server, invalidates stale `server/discover` / `resources/read` caches, re-indexes its BM25/embedding entries, recompiles Ajv validators, and bumps each modified tool's `version` hash.
3. The LLM's `tools[]` prefix stays **100% frozen**.
4. If the model calls a stale tool version or a removed tool, `get_tool_details` detects the version mismatch and serves the updated schema, while `call_tool` returns a structured `isError: true` message instructing the model to re-discover the updated signature.

## Composing Discovery with MCP Code Mode & the Progressive Disclosure Charter

Progressive discovery solves **schema bloat**, not **payload bloat**. If an agent queries a Prometheus server or GitHub issues API and receives 500 JSON records per call, sequential `call_tool` turns will still flood `messages[]` with 100,000+ tokens of raw data.

The **MCP Progressive Disclosure Charter (`2026-06`)**—chartered on `2026-06-18` and renamed on `2026-09-21` from the *Primitive Grouping* Working Group to the **Progressive Disclosure Working Group** (status: `Active Exploration`)—addresses context overload, cost/latency inefficiency, and poor DX across **all four MCP primitives** (`Tools`, `Resources`, `Prompts`, and `Tasks`). Rather than mandating a single breaking spec change upfront, the working group runs **three technical tracks** with Python and TypeScript reference extensions feeding into the **SEP (Specification Enhancement Proposal) process**:

1. **Grouping (`MCP Grouping Convention v0.1`):** Hierarchical server/domain grouping for progressive catalog navigation.
2. **Tool Search:** Standardized search and deferred schema inspection patterns.
3. **Code Mode:** Sandboxed execution of model-authored orchestration scripts (**Deno**, **`isolated-vm`**, **Wasmtime**, **Monty**, or **`pctx`**) against typed stubs.

The Charter also sets clear **scope boundaries**: privilege- and security-based tool hiding is explicitly **Out of Scope**; server discovery and registries belong to the **Registry WG**; and cross-cutting ergonomics overlap with the **Skills Over MCP WG** and **Tool Annotations IG**.

Composing Tool Search with Code Mode works naturally:

1. **Discover & Compile Typed Stubs:** Once `get_tool_details` resolves `inputSchema` and `outputSchema` for a small set of tools, the Host compiles those schemas into typed TypeScript, Python, or WIT function stubs inside the sandbox.
2. **Execute in Sandbox Memory & Catch `isError: true`:** The model writes a short script that calls the stubs, joins multi-page responses, filters 500 error logs in memory, and returns only the aggregated result. Inside Code Mode runtimes, MCP tool responses with `isError: true` are converted into **thrown exceptions** so the script's `try/catch` blocks can handle retries or fallbacks locally without an extra LLM turn.
3. **Handle Untyped Servers with `extract(value, ExpectedType)`:** Many community MCP servers omit `outputSchema` and return unstructured JSON blobs. Inside runtimes like `pctx`, the Host exposes `extract(value, ExpectedType)` to validate and narrow untyped outputs against a model-specified schema inside the sandbox—collapsing ~100K+ tokens of raw intermediate payloads down to **~15 tokens** of typed output in `messages[]`.

### Six Code Mode Sandbox Security Rules

Executing model-generated code against live MCP tools requires enforcing six sandbox invariants from the `2026-07-28` Client Best Practices:

1. **Per-call HITL or categorical script approval:** Require human-in-the-loop confirmation for destructive tool calls or categorical approval of the script's declared tool capabilities before execution.
2. **Cross-server untrusted data flow protection:** Prevent untrusted outputs read from one MCP server (e.g., an external issue or email) from silently triggering privileged mutations on another server without policy checks.
3. **Network isolation:** Block arbitrary outbound HTTP/DNS sockets from the sandbox; allow communication only through the Host's mediated MCP tool stubs.
4. **No credential exposure:** Never inject API keys, OAuth tokens, or environment secrets into sandbox memory—credentials stay strictly inside the Host's MCP transport layer.
5. **Resource limits:** Enforce strict CPU time, memory caps, and maximum tool-call budgets to stop infinite loops or runaway fan-out.
6. **Output filtering:** Scrub or bound script `stdout`/return payloads before injecting them back into `messages[]` to prevent prompt injection or context flooding.

## Production Checklist

Before shipping dynamic tool loading in production, verify these four invariants:

1. **Respect the 1%–5% threshold:** Progressive discovery adds 1–2 extra round-trips. If your entire toolset fits under **1%–5% of the context window**, eager loading with deterministic key ordering is faster and simpler.
2. **Freeze and canonicalize `tools[]`:** Never mutate `tools[]` mid-session, treat server disconnection as a conversation-boundary operation, and canonicalize JSON key order at Turn 0 so vLLM 16-token blocks and SGLang radix nodes never split.
3. **Deduplicate and validate in the Host:** Track fetched schema versions per session in `get_tool_details`, and run Ajv validation in `call_tool` before touching any MCP server.
4. **Escalate to Code Mode for large payloads:** Keep schemas small with the 3-Meta-Tool pattern, and keep intermediate data out of `messages[]` with sandboxed Code Mode execution under the six security invariants.

## Authoritative External Evidence

- [Introducing advanced tool use on the Claude Developer Platform](https://www.anthropic.com/research/advanced-tool-use) (Anthropic): `defer_loading: true` + Tool Search Tool cuts token bloat (>85%) while maintaining selection accuracy past 30–50 tools.
- [Tool search tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/tool-search-tool) (Anthropic Docs): Keeping the base tool-search prefix stable preserves prompt caching while lazily loading task-relevant schemas.
- [Prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching) (Anthropic Docs): Documents the strict `tools` → `system` → `messages` prefix evaluation hierarchy, explaining why mutating `tools[]` invalidates the entire downstream cache.
- [Context Engineering for AI Agents: Lessons from Building Manus](https://manus.im/blog/Context-Engineering-for-AI-Agents-Lessons-from-Building-Manus) (Manus): Identifies KV-cache hit rate as the single most critical production agent metric and warns against dynamically adding/removing tool definitions mid-iteration.
- [Code execution with MCP: Building more efficient agents](https://www.anthropic.com/research/code-execution-with-mcp) (Anthropic): Demonstrates progressive MCP tool discovery and sandboxed execution to prevent schema and payload bloat.
- [Code Mode: the better way to use MCP](https://blog.cloudflare.com/code-mode/) (Cloudflare): Replaces massive upfront tool lists with sandboxed execution against typed interfaces.
- [Code Mode: give agents an entire API in 1,000 tokens](https://blog.cloudflare.com/code-mode-mcp/) (Cloudflare): Pairs `search()` and `execute()` to collapse ~1.17M schema tokens down to ~1,000 tokens (99.9% reduction).
- [SGLang: Efficient Execution of Structured Language Model Programs](https://arxiv.org/abs/2312.07104) (LMSYS / UC Berkeley, arXiv:2312.07104): RadixAttention radix-tree KV cache indexing explains why identical leading token prefixes (`system + tools`) are reused and why leading-token changes break prefix matching.
- [Automatic Prefix Caching](https://docs.vllm.ai/en/stable/features/automatic_prefix_caching/) (vLLM Docs): Block-hash-based prefix caching (`enable_prefix_caching=True`) validates why mutating `tools[]` at the prompt root forces full KV recomputation.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://modelcontextprotocol.io/docs/2026-07-28/develop/clients/client-best-practices">Model Context Protocol: Client Best Practices (2026-07-28)</a> · <a href="https://modelcontextprotocol.io/community/working-groups/progressive-disclosure">Model Context Protocol: Progressive Disclosure Charter (2026-06)</a> · <a href="https://developers.openai.com/api/docs/guides/tools-tool-search">OpenAI API Guide: Tool search</a> · <a href="https://www.anthropic.com/research/advanced-tool-use">Introducing advanced tool use on the Claude Developer Platform</a> · <a href="https://platform.claude.com/docs/en/agents-and-tools/tool-use/tool-search-tool">Tool search tool</a> · <a href="https://platform.claude.com/docs/en/build-with-claude/prompt-caching">Prompt caching</a> · <a href="https://manus.im/blog/Context-Engineering-for-AI-Agents-Lessons-from-Building-Manus">Context Engineering for AI Agents: Lessons from Building Manus</a> · <a href="https://www.anthropic.com/research/code-execution-with-mcp">Code execution with MCP: Building more efficient agents</a> · <a href="https://blog.cloudflare.com/code-mode/">Code Mode: the better way to use MCP</a> · <a href="https://blog.cloudflare.com/code-mode-mcp/">Code Mode: give agents an entire API in 1,000 tokens</a> · <a href="https://arxiv.org/abs/2312.07104">SGLang: Efficient Execution of Structured Language Model Programs</a> · <a href="https://docs.vllm.ai/en/stable/features/automatic_prefix_caching/">Automatic Prefix Caching</a></p>
