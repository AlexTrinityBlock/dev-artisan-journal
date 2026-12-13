---
title: "Designing Multi-Keyword grep & search Tools for AI Agents: One Call, Wider Recall, Less Effort"
description: "Why allowing an Agent's grep and search tools to accept an array of keywords in a single call cuts LLM round-trips, widens recall across synonyms and naming conventions, and deduplicates context."
pubDate: 2026-11-30T02:22:16+01:00
category: "AI"
tags: ["AI Agents", "Tool Design", "ripgrep", "MCP", "Search"]
keywords: ["AI Agents", "Multi-Keyword Search", "ripgrep", "Tool Design", "Model Context Protocol (MCP)", "Context Engineering", "Agentic AI", "LLM Tool Use", "AI Engineer", "Production AI"]
featured: false
author: "Alex.Hsiao"
readTime: "6 min read"
cardImage: "./cover.webp"
cardImageAlt: "Dark monochrome editorial cover titled MULTI-KEYWORD AGENT SEARCH comparing 4 sequential single-keyword calls against 1 batched multi-keyword call"
---

Most coding and research agents spend a surprising share of their token budget and wall-clock latency on a surprisingly mundane bottleneck: searching for one string at a time. When an agent tool signature exposes `grep(query: string)` instead of `grep(queries: string[])`, every synonym, abbreviation, or naming convention (`oauth`, `jwt`, `session`, `cookie`) forces a separate LLM inference turn, a separate tool invocation, and another round of overlapping file paths and context lines. Upgrading `grep` and `search` tools to accept a bounded array of keywords in a single call collapses four sequential guesses into one deterministic fan-out, widens recall immediately, and lets the server deduplicate and rank results before a single token returns to the model.

<p class="mfig-source-note"><strong>Primary References:</strong> <a href="https://github.com/BurntSushi/ripgrep" target="_blank" rel="noopener noreferrer">ripgrep (BurntSushi/ripgrep)</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/server/tools" target="_blank" rel="noopener noreferrer">MCP Tools Specification</a> · <a href="https://json-schema.org/understanding-json-schema/reference/array" target="_blank" rel="noopener noreferrer">JSON Schema Array Reference</a></p>

## The Single-Keyword Tax

When an agent is asked to investigate authentication middleware, logging pipelines, or retry logic in an unfamiliar repository, it rarely knows the exact identifier in advance. The codebase might name the concept `oauth`, `oidc`, `jwt`, `bearer`, `session`, or `cookie`—or mix `camelCase`, `snake_case`, and domain-specific abbreviations across modules.

Under a single-keyword `query: string` interface, the agent pays a three-part tax on every investigation:

1. **Sequential guessing across LLM round-trips:** The model emits `grep("oauth")`, waits for the tool response, reasons over partial hits, emits `grep("jwt")`, waits again, and repeats. Four related terms mean four full inference turns before the agent even begins reading files.
2. **Repeated context tokens:** Files like `src/middleware/auth.ts` or `docs/security.md` often contain multiple related keywords on adjacent lines. Four separate calls return the same file headers, line snippets, and metadata four times, inflating the prompt with redundant context.
3. **Narrow recall under step budgets:** Agents operating under strict turn limits or latency budgets often stop after one or two queries once they find *something* plausible, missing the primary implementation simply because it used a synonym (`tokenVerifier` instead of `jwt`).

<figure class="mfig">
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 380" width="840" height="380">
  <rect x="0" y="0" width="840" height="380" fill="#F0EFEB"/>
  <text x="28" y="34" font-family="DejaVu Sans, sans-serif" font-size="15" font-weight="bold" fill="#1C1C1A" letter-spacing="0.4">SINGLE-KEYWORD LOOP vs. MULTI-KEYWORD BATCH</text>
  <text x="28" y="54" font-family="DejaVu Sans, sans-serif" font-size="11" fill="#6A6963">Comparing sequential grep(query) round-trips against parallel grep(queries[]) fan-out &amp; ranking</text>
  <line x1="28" y1="68" x2="812" y2="68" stroke="#C6C5BF" stroke-width="1"/>
  <!-- Left Panel -->
  <rect x="28" y="82" width="374" height="278" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="1"/>
  <text x="48" y="103" font-family="DejaVu Sans, sans-serif" font-size="11" font-weight="bold" fill="#6A6963" letter-spacing="0.6">A · SINGLE-KEYWORD LOOP</text>
  <rect x="145" y="116" width="140" height="26" fill="#1C1C1A"/>
  <text x="215" y="133" font-family="DejaVu Sans, sans-serif" font-size="11" font-weight="bold" fill="#F0EFEB" text-anchor="middle">LLM AGENT</text>
  <line x1="215" y1="142" x2="215" y2="154" stroke="#8F8E88" stroke-width="1.2"/>
  <polygon points="212,150 218,150 215,155" fill="#8F8E88"/>
  <rect x="48" y="156" width="334" height="26" fill="#F0EFEB" stroke="#C6C5BF" stroke-width="1"/>
  <text x="60" y="173" font-family="DejaVu Sans, sans-serif" font-size="11" font-weight="bold" fill="#6A6963">Turn 1</text>
  <text x="122" y="173" font-family="DejaVu Sans Mono, DejaVu Sans, monospace" font-size="11" fill="#1C1C1A">grep("oauth")</text>
  <text x="370" y="173" font-family="DejaVu Sans, sans-serif" font-size="10.5" fill="#8F8E88" text-anchor="end">Round-trip #1</text><line x1="215" y1="182" x2="215" y2="190" stroke="#8F8E88" stroke-width="1.2"/><polygon points="212,186 218,186 215,191" fill="#8F8E88"/>
  <rect x="48" y="190" width="334" height="26" fill="#F0EFEB" stroke="#C6C5BF" stroke-width="1"/>
  <text x="60" y="207" font-family="DejaVu Sans, sans-serif" font-size="11" font-weight="bold" fill="#6A6963">Turn 2</text>
  <text x="122" y="207" font-family="DejaVu Sans Mono, DejaVu Sans, monospace" font-size="11" fill="#1C1C1A">grep("jwt")</text>
  <text x="370" y="207" font-family="DejaVu Sans, sans-serif" font-size="10.5" fill="#8F8E88" text-anchor="end">Round-trip #2</text><line x1="215" y1="216" x2="215" y2="224" stroke="#8F8E88" stroke-width="1.2"/><polygon points="212,220 218,220 215,225" fill="#8F8E88"/>
  <rect x="48" y="224" width="334" height="26" fill="#F0EFEB" stroke="#C6C5BF" stroke-width="1"/>
  <text x="60" y="241" font-family="DejaVu Sans, sans-serif" font-size="11" font-weight="bold" fill="#6A6963">Turn 3</text>
  <text x="122" y="241" font-family="DejaVu Sans Mono, DejaVu Sans, monospace" font-size="11" fill="#1C1C1A">grep("session")</text>
  <text x="370" y="241" font-family="DejaVu Sans, sans-serif" font-size="10.5" fill="#8F8E88" text-anchor="end">Round-trip #3</text><line x1="215" y1="250" x2="215" y2="258" stroke="#8F8E88" stroke-width="1.2"/><polygon points="212,254 218,254 215,259" fill="#8F8E88"/>
  <rect x="48" y="258" width="334" height="26" fill="#F0EFEB" stroke="#C6C5BF" stroke-width="1"/>
  <text x="60" y="275" font-family="DejaVu Sans, sans-serif" font-size="11" font-weight="bold" fill="#6A6963">Turn 4</text>
  <text x="122" y="275" font-family="DejaVu Sans Mono, DejaVu Sans, monospace" font-size="11" fill="#1C1C1A">grep("cookie")</text>
  <text x="370" y="275" font-family="DejaVu Sans, sans-serif" font-size="10.5" fill="#8F8E88" text-anchor="end">Round-trip #4</text>
  <rect x="48" y="300" width="334" height="44" fill="#F0EFEB" stroke="#8F8E88" stroke-width="1" stroke-dasharray="3,3"/>
  <text x="215" y="318" font-family="DejaVu Sans, sans-serif" font-size="11" font-weight="bold" fill="#1C1C1A" text-anchor="middle">4 LLM round-trips · repeated context tokens</text>
  <text x="215" y="334" font-family="DejaVu Sans, sans-serif" font-size="10" fill="#6A6963" text-anchor="middle">Narrow single-term recall per step</text>
  <!-- Right Panel -->
  <rect x="438" y="82" width="374" height="278" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.2"/>
  <text x="458" y="103" font-family="DejaVu Sans, sans-serif" font-size="11" font-weight="bold" fill="#1C1C1A" letter-spacing="0.6">B · MULTI-KEYWORD BATCH</text>
  <rect x="555" y="116" width="140" height="26" fill="#1C1C1A"/>
  <text x="625" y="133" font-family="DejaVu Sans, sans-serif" font-size="11" font-weight="bold" fill="#F0EFEB" text-anchor="middle">LLM AGENT</text>
  <line x1="625" y1="142" x2="625" y2="154" stroke="#1C1C1A" stroke-width="1.2"/>
  <polygon points="622,150 628,150 625,155" fill="#1C1C1A"/>
  <rect x="458" y="156" width="334" height="30" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1"/>
  <text x="625" y="175" font-family="DejaVu Sans Mono, DejaVu Sans, monospace" font-size="10.5" font-weight="bold" fill="#1C1C1A" text-anchor="middle">1 Call: grep(["oauth","jwt","session","cookie"])</text>
  <line x1="625" y1="186" x2="625" y2="198" stroke="#1C1C1A" stroke-width="1.2"/>
  <polygon points="622,194 628,194 625,199" fill="#1C1C1A"/>
  <rect x="458" y="200" width="334" height="36" fill="#F0EFEB" stroke="#C6C5BF" stroke-width="1"/>
  <text x="625" y="215" font-family="DejaVu Sans, sans-serif" font-size="10.5" font-weight="bold" fill="#1C1C1A" text-anchor="middle">Parallel rg -e / BM25 OR Engine</text>
  <text x="625" y="229" font-family="DejaVu Sans Mono, DejaVu Sans, monospace" font-size="9.5" fill="#6A6963" text-anchor="middle">oauth  |  jwt  |  session  |  cookie</text>
  <line x1="625" y1="236" x2="625" y2="248" stroke="#1C1C1A" stroke-width="1.2"/>
  <polygon points="622,244 628,244 625,249" fill="#1C1C1A"/>
  <rect x="458" y="250" width="334" height="34" fill="#F0EFEB" stroke="#C6C5BF" stroke-width="1"/>
  <text x="625" y="265" font-family="DejaVu Sans, sans-serif" font-size="10.5" font-weight="bold" fill="#1C1C1A" text-anchor="middle">Deduplicated + Hit-Count Ranked Results</text>
  <text x="625" y="278" font-family="DejaVu Sans, sans-serif" font-size="9.5" fill="#6A6963" text-anchor="middle">Multi-keyword co-occurrence boosted to top</text>
  <line x1="625" y1="284" x2="625" y2="298" stroke="#1C1C1A" stroke-width="1.2"/>
  <polygon points="622,294 628,294 625,299" fill="#1C1C1A"/>
  <rect x="458" y="300" width="334" height="44" fill="#1C1C1A"/>
  <text x="625" y="318" font-family="DejaVu Sans, sans-serif" font-size="11" font-weight="bold" fill="#F0EFEB" text-anchor="middle">1 LLM round-trip · wider recall</text>
  <text x="625" y="334" font-family="DejaVu Sans, sans-serif" font-size="10" fill="#C6C5BF" text-anchor="middle">Zero duplicate context tokens</text>
</svg>
<figcaption>Sequential single-keyword grep calls multiply LLM round-trips and repeat overlapping context, whereas a batched <code>queries[]</code> call fans out in one pass and surfaces multi-hit files first.</figcaption>
</figure>

## Interactive Simulator: Single-Keyword Loop vs. Multi-Keyword Batch

Toggle between **Single-Keyword Loop** and **Multi-Keyword Batch** below, or switch scenarios (`Auth Flow`, `Rate Limiter`, `Schema Migration`) to inspect how LLM round-trips, duplicate context tokens, and file hit-count rankings change when the tool accepts an array of keywords.

<section class="mks-lab" data-mks-lab data-lang="en"><noscript>Enable JavaScript to run the interactive Single-Keyword Loop vs. Multi-Keyword Batch simulator.</noscript></section>
<script src="/js/multi-keyword-search-demo.js" defer></script>

## Designing the Tool Schema

An effective multi-keyword search tool should make batching the obvious default in its [MCP tool schema](https://modelcontextprotocol.io/specification/2026-07-28/server/tools) while keeping bounds tight enough to prevent runaway regex compilations or oversized payloads. Using [JSON Schema array constraints](https://json-schema.org/understanding-json-schema/reference/array), a clean contract looks like this:

```json
{
  "name": "grep_search",
  "description": "Search workspace files using one or more keywords or regex patterns in a single pass. Prefer passing 2-6 related synonyms, naming variants, or abbreviations together rather than issuing sequential single-keyword calls.",
  "inputSchema": {
    "type": "object",
    "additionalProperties": false,
    "required": ["queries"],
    "properties": {
      "queries": {
        "type": "array",
        "items": { "type": "string", "minLength": 1 },
        "minItems": 1,
        "maxItems": 10,
        "description": "List of keywords or patterns to search in parallel."
      },
      "matchMode": {
        "type": "string",
        "enum": ["any", "all"],
        "default": "any",
        "description": "'any' returns files matching at least one query (OR); 'all' requires every query to appear in the same file (AND)."
      },
      "fixedStrings": {
        "type": "boolean",
        "default": true,
        "description": "Treat each query as a literal string rather than a regular expression."
      },
      "maxMatchesPerFile": {
        "type": "integer",
        "minimum": 1,
        "maximum": 20,
        "default": 5
      },
      "maxTotalMatches": {
        "type": "integer",
        "minimum": 1,
        "maximum": 100,
        "default": 40
      }
    }
  }
}
```

Four schema choices do most of the heavy lifting:

- **`queries: string[]` with `minItems: 1`, `maxItems: 10`:** Allows a single term when the exact symbol is known, encourages 2–6 synonyms during exploration, and caps fan-out before a model dumps 40 noisy tokens into one call.
- **`matchMode: "any" | "all"`:** `"any"` (OR) handles synonym expansion and naming-convention coverage; `"all"` (AND) acts as a file-level co-occurrence filter when the agent wants files that mention *both* `retry` and `backoff` (or `stripe` and `webhook`).
- **`fixedStrings: boolean` defaulting to `true`:** Agents frequently search for identifiers containing dots, brackets, or dollar signs (`process.env`, `req.headers['authorization']`). Defaulting to literal matching avoids accidental regex syntax errors and catastrophic backtracking; the model opts into regex only when it intentionally supplies a pattern.
- **Explicit output budgets (`maxMatchesPerFile`, `maxTotalMatches`):** Prevents a single generated bundle or lockfile from exhausting the entire response budget.

## Execution Engine: `ripgrep` & BM25 Fan-Out

On the server side, multi-keyword search should run as **one pass** over the index or filesystem whenever possible—not a sequential loop inside the tool handler.

### Code Search with `ripgrep` (`rg`)

[ripgrep](https://github.com/BurntSushi/ripgrep) natively supports multiple `-e` patterns and structured `--json` output, compiling all patterns into a single Aho-Corasick or multi-pattern DFA automaton:

```ts
import { spawn } from "node:child_process";

interface GrepParams {
  queries: string[];
  matchMode?: "any" | "all";
  fixedStrings?: boolean;
  maxMatchesPerFile?: number;
  maxTotalMatches?: number;
}

function buildRgArgs(params: GrepParams, targetPath: string): string[] {
  const args = ["--json", "--line-number", "--no-heading", "--smart-case"];
  if (params.fixedStrings ?? true) {
    args.push("--fixed-strings");
  }
  for (const q of params.queries) {
    args.push("-e", q);
  }
  args.push("--", targetPath);
  return args;
}
```

Notice the `--` separator before `targetPath` and the `-e` flag before every query: even if a query starts with `-` (such as `--retry` or `-flag`), `ripgrep` treats it as a pattern rather than a CLI option.

When streaming `rg --json` events, the handler groups matches by `filePath` and tracks **which** distinct queries matched each line and file:

1. **Line-level deduplication:** If two queries (`"auth"` and `"authToken"`) match the same line `L42`, emit line `42` once and attach both matched keywords to its metadata instead of duplicating the line.
2. **File-level `matchMode: "all"` filtering:** Drop any file whose `matchedKeywords.size < uniqueQueries.length`.
3. **Hit-count ranking:** Sort files by `(matchedKeywords.size DESC, totalHits DESC, path ASC)`. A file matching 4 of 4 keywords (`oauth`, `jwt`, `session`, `cookie`) rises immediately to rank #1, while incidental single-keyword mentions sink to the bottom.

### Docs & Memory Search with SQLite FTS5 / BM25

For knowledge bases, markdown notes, or agent memory stores backed by SQLite FTS5, the same `queries[]` array maps cleanly to a parameterized `OR` query (or `AND` when `matchMode === "all"`):

```sql
SELECT
  doc_id,
  path,
  bm25(docs_fts) AS rank,
  snippet(docs_fts, 1, '[', ']', '...', 12) AS excerpt
FROM docs_fts
WHERE docs_fts MATCH ?
ORDER BY rank
LIMIT ?;
```

With FTS5, wrapping each literal term in double quotes (`"oauth" OR "jwt" OR "session"`) prevents FTS syntax characters like `-` or `:` from being interpreted as column filters or negation operators, while BM25 naturally scores documents that contain multiple query terms higher than single-term matches.

## Production Guardrails

Batching multiple keywords into one call changes the failure modes you need to guard against:

- **Per-keyword attribution (`matchedKeywords`):** Always return which keywords from `queries[]` hit each file (and optionally each line), plus a summary of any queries that produced **zero** matches. Without attribution, the model cannot tell whether `"cookie"` had zero hits or was simply truncated by `maxTotalMatches`.
- **Per-file and global output caps:** Enforce `maxMatchesPerFile` (e.g., 5) *before* `maxTotalMatches` (e.g., 40) so one noisy file cannot crowd out four other relevant files. Return a `truncated: true` flag and total matched file count so the agent knows whether to narrow its path scope.
- **Escaping, deduplication, and timeouts:** Deduplicate and trim `queries` before execution, strip empty strings, pass `--` before paths, use `fixedStrings: true` by default, and attach a hard process timeout (e.g., 5–10 seconds) with `AbortController` so an expensive regex in a large monorepo never hangs the agent loop.

Giving an agent `queries: string[]` instead of `query: string` is one of the highest-leverage tool upgrades you can ship: zero new model capabilities required, fewer round-trips, cleaner context windows, and sharper ranking on the very first call.

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://github.com/BurntSushi/ripgrep" target="_blank" rel="noopener noreferrer">ripgrep (BurntSushi/ripgrep)</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/server/tools" target="_blank" rel="noopener noreferrer">MCP Tools Specification</a> · <a href="https://json-schema.org/understanding-json-schema/reference/array" target="_blank" rel="noopener noreferrer">JSON Schema Array Reference</a></p>
