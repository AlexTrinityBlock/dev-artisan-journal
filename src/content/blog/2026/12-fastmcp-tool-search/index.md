---
title: "FastMCP Tool Search: Replacing Vector RAG With 648 Lines of Python"
description: "How FastMCP solves MCP tool-catalog bloat without embeddings or vector databases—using two synthetic tools, Rust-backed regex, pure-stdlib Okapi BM25, and composable transforms in just 648 lines of Python."
pubDate: 2026-12-19T11:15:00+01:00
category: "AI"
tags: ["FastMCP", "MCP", "Model Context Protocol", "Tool Search", "BM25", "Regex", "Rust Regex", "AI Agents", "LLM", "Context Window", "Python", "Pydantic", "Software Architecture", "Developer Tools", "Transforms"]
featured: false
author: "Alex.Hsiao"
readTime: "5 min read"
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover for FastMCP Tool Search highlighting the 648-line Python transform architecture with search_tools and call_tool"
---

# FastMCP Tool Search: Replacing Vector RAG With 648 Lines of Python

Dumping 100+ MCP (Model Context Protocol) tool schemas into an LLM (Large Language Model) prompt bloats every turn's token bill, degrades tool-selection accuracy, and crowds out the actual conversation. Rather than reaching for embeddings and a vector database, **FastMCP** (introduced in `v3.1.0` as `SearchTools` on March 3, 2026) solves the catalog problem in **648 lines of Python**—swapping the entire tool list for two synthetic tools powered by pure Python standard library (stdlib) lexical ranking and Rust-backed regex.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCE</span> <a href="https://gofastmcp.com/docs/servers/transforms/tool-search" target="_blank" rel="noopener noreferrer">Tool Search — FastMCP</a> · <a href="https://github.com/PrefectHQ/fastmcp" target="_blank" rel="noopener noreferrer">PrefectHQ/fastmcp</a></p>

<figure class="fig">
  <img src="/images/fastmcp-tool-search/fastmcp-official-banner.avif" alt="Official FastMCP banner graphic" width="1200" height="362" loading="eager" />
  <figcaption>Official FastMCP branding from <code>PrefectHQ/fastmcp</code>. Source: <a href="https://github.com/PrefectHQ/fastmcp" target="_blank" rel="noopener noreferrer">github.com/PrefectHQ/fastmcp</a>.</figcaption>
</figure>

## The Minimalist Trick: Two Synthetic Tools

FastMCP implements Tool Search as a server **Transform** (a composable interceptor over the tool catalog) rather than a separate gateway or RAG (Retrieval-Augmented Generation) sidecar. When enabled, it intercepts `list_tools()` and hides the full catalog behind just two synthetic tools:

- **`search_tools`**: accepts a query (keywords or regex) and returns only the matching tool definitions (default `max_results=5`).
- **`call_tool`**: proxies execution by tool name and arguments back through the server's normal invocation path.

The subtle architectural choice is **discovery, not access**. The original tools are not removed or disabled; they are simply omitted from `list_tools()`. Any client or prompt that already knows a tool's name can still call it directly without paying for a search round-trip. You can also pin high-frequency tools with `always_visible=["..."]` so they stay in the prompt alongside `search_tools` and `call_tool`.

<figure class="fig">
  <img src="/images/fastmcp-tool-search/fastmcp-tool-search-flow.svg" alt="Flow diagram showing how FastMCP Tool Search rewrites list_tools to expose search_tools and call_tool while keeping original tools directly callable through the full middleware and auth pipeline" width="960" height="420" loading="lazy" />
  <figcaption>Figure 1 — FastMCP Tool Search transform flow: <code>list_tools()</code> exposes only <code>search_tools</code>, <code>call_tool</code>, and optional <code>always_visible</code> tools, while every invocation still traverses the full server pipeline. Source: <a href="https://github.com/PrefectHQ/fastmcp/blob/main/fastmcp_slim/fastmcp/server/transforms/search/base.py" target="_blank" rel="noopener noreferrer">search/base.py</a>.</figcaption>
</figure>

## 648 Lines, Zero Infrastructure

The core transform family totals **648 LOC (Lines of Code)**: shared orchestration in `base.py` (413 LOC), plus two built-in lexical engines—`bm25.py` (149 LOC) and `regex.py` (86 LOC). Instead of shipping embedding models, ANN (Approximate Nearest Neighbor) indexes, or background sync workers, FastMCP covers most catalogs with those two engines and offers one optional experimental backend for model-assisted selection:

| Transform | LOC | Engine & Dependencies | Key Safeguards & Mechanics | Best Fit |
| :--- | :--- | :--- | :--- | :--- |
| **`RegexSearchTransform`** | 86 | `pydantic_core` Rust Regex (Regular Expression) | `_max_pattern_length = 1000` chars; `_search_time_budget = 1.0`s; linear-time engine prevents ReDoS (Regular Expression Denial of Service) | Exact prefixes, namespaces, structured naming conventions |
| **`BM25SearchTransform`** | 149 | Pure Python stdlib Okapi BM25 (Best Matching 25) | `k1=1.5`, `b=0.75` (term saturation & length normalization); NFKC (Unicode Normalization Form KC) + `casefold`; SHA-256 (Secure Hash Algorithm 256-bit) catalog digest for lazy rebuilds | Natural-language queries over 50–500+ tool descriptions |
| **`JevSearchTransform`** *(experimental)* | Optional (`fastmcp[jev]`) | TypeSafe Jev structured reranking | Tested against the 187-tool Prefect OpenAPI (OpenAPI Specification) catalog in 0.6–1.1s | High-ambiguity catalogs where lexical overlap is thin |

Why does Okapi BM25 work so well here? Tool catalogs are tiny compared to web corpora—typically dozens to a few hundred short documents with crisp identifiers (`create_pull_request`, `list_deployments`). With NFKC normalization and a SHA-256 hash guarding lazy rebuilds, the index only refreshes when the underlying tool catalog actually changes.

<figure class="fig">
  <img src="/images/fastmcp-tool-search/fastmcp-search-engines.svg" alt="Comparison diagram of FastMCP RegexSearchTransform, BM25SearchTransform, and experimental JevSearchTransform showing engine internals, dependencies, and latency/safety bounds" width="960" height="360" loading="lazy" />
  <figcaption>Figure 2 — Search engine comparison inside FastMCP: zero-dependency <code>BM25SearchTransform</code> (149 LOC) and Rust-backed <code>RegexSearchTransform</code> (86 LOC) cover most catalogs before reaching for optional <code>JevSearchTransform</code>. Sources: <a href="https://github.com/PrefectHQ/fastmcp/blob/main/fastmcp_slim/fastmcp/server/transforms/search/bm25.py" target="_blank" rel="noopener noreferrer">bm25.py</a>, <a href="https://github.com/PrefectHQ/fastmcp/blob/main/fastmcp_slim/fastmcp/server/transforms/search/regex.py" target="_blank" rel="noopener noreferrer">regex.py</a>.</figcaption>
</figure>

## Five Lines to Enable

Enabling Tool Search requires no new servers, API (Application Programming Interface) keys, or schema migrations—just attach a transform to your `FastMCP` instance:

```python
from fastmcp import FastMCP
from fastmcp.server.transforms import Visibility
from fastmcp.server.transforms.search import BM25SearchTransform, RegexSearchTransform
from fastmcp.server.transforms.search.base import serialize_tools_for_output_markdown

mcp = FastMCP("workspace-server")

# Compose with Visibility first so admin tools never enter the search index
mcp.add_transform(Visibility(False, tags={"admin"}))

# Return compact Markdown instead of verbose JSON schemas (~1/3 the tokens)
mcp.add_transform(
    BM25SearchTransform(
        always_visible=["get_current_user"],
        search_result_serializer=serialize_tools_for_output_markdown,
    )
)
# Or swap in RegexSearchTransform() for exact pattern matching
```

Two details stand out in daily use. First, swapping the default JSON (JavaScript Object Notation) output for `serialize_tools_for_output_markdown` shrinks returned tool specs to roughly **one-third the tokens**. Second, transforms compose in order: placing `Visibility(False, tags={"admin"})` ahead of `BM25SearchTransform` guarantees hidden tools are invisible to both `list_tools()` and `search_tools()`.

## Quiet Safety Guardrails

Minimalist designs still have to behave cleanly in production. FastMCP's base search transform enforces four quiet guardrails out of the box:

- **Full pipeline preserved:** Both `search_tools` and `call_tool` run through the server's normal transform, middleware, and authorization pipeline—there is no bypass backdoor.
- **No recursive `call_tool`:** Calling `call_tool` targeting itself is explicitly blocked so agents cannot spin into nested proxy loops.
- **App-only tools filtered out:** Internal or app-only tools are excluded from search results automatically.
- **Existing clients stay unbroken:** Because the transform hides tools from discovery rather than unregistering them, direct calls by name continue working unchanged.

## Takeaway

Before standing up an embedding pipeline, a vector store, and a cache invalidation story just to pick among 150 tools, consider what a boring, composable lexical transform gives you: zero external dependencies, deterministic ranking, Rust-safe regex bounds, and 648 lines of Python you can read over coffee. For most MCP servers, that is the entire architecture you actually need.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://gofastmcp.com/docs/servers/transforms/tool-search" target="_blank" rel="noopener noreferrer">Tool Search — FastMCP</a> · <a href="https://github.com/PrefectHQ/fastmcp" target="_blank" rel="noopener noreferrer">PrefectHQ/fastmcp</a> · <a href="https://github.com/PrefectHQ/fastmcp/releases/tag/v3.1.0" target="_blank" rel="noopener noreferrer">FastMCP v3.1.0 Release Notes (SearchTools)</a> · <a href="https://github.com/PrefectHQ/fastmcp/blob/main/fastmcp_slim/fastmcp/server/transforms/search/base.py" target="_blank" rel="noopener noreferrer">search/base.py</a> · <a href="https://github.com/PrefectHQ/fastmcp/blob/main/fastmcp_slim/fastmcp/server/transforms/search/bm25.py" target="_blank" rel="noopener noreferrer">search/bm25.py</a> · <a href="https://github.com/PrefectHQ/fastmcp/blob/main/fastmcp_slim/fastmcp/server/transforms/search/regex.py" target="_blank" rel="noopener noreferrer">search/regex.py</a></p>
