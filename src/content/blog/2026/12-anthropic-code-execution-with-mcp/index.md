---
title: "Code Execution with MCP: How Anthropic Pioneered Code Mode for Large Data, PII Isolation, and Progressive Tool Discovery"
description: "A deep-dive engineering guide to Anthropic's 'Code execution with MCP': how modeling MCP servers as a TypeScript filesystem API cuts token usage by 98.7% (150,000 to 2,000 tokens), keeps 10,000-row payloads and PII out of the LLM context, and laid the blueprint for Cloudflare Code Mode, Pydantic Monty, and FastMCP CodeMode."
pubDate: 2026-12-13T07:55:00+01:00
category: "AI Engineering"
tags: ["MCP", "Code Mode", "AI Agents", "Anthropic", "Context Engineering", "TypeScript", "Sandboxing", "PII Privacy"]
keywords: ["Code execution with MCP", "Anthropic Code Mode MCP", "Model Context Protocol optimization", "progressive tool disclosure MCP", "search_tools detail_level", "MCP token reduction 98.7 percent", "intermediate result bloat LLM", "context window overload MCP", "in-sandbox data filtering", "PII tokenization MCP client", "agent state persistence SKILL.md", "Cloudflare Code Mode V8 isolates", "Pydantic Monty sandbox", "FastMCP CodeMode transform", "TypeScript MCP filesystem API", "JSON-RPC tool calling overhead", "TTFT latency reduction agents", "enterprise AI agent security", "large spreadsheet agent processing", "reusable agent skills workspace", "LLM control flow Promise.all", "AI engineering context management"]
featured: false
author: "Alex.Hsiao"
readTime: "13 min read"
cardImage: ./cover.webp
cardImageAlt: "Editorial cover illustrating Anthropic's Code Execution with MCP architecture, progressive filesystem tool discovery, and in-sandbox PII isolation"
---

# Code Execution with MCP: How Anthropic Pioneered Code Mode for Large Data, PII Isolation, and Progressive Tool Discovery

When Anthropic introduced the **Model Context Protocol (MCP)** in November 2024, it solved a painful integration problem: instead of writing custom glue code for every pairing of an AI model and an external service, developers could implement MCP once and connect agents to thousands of community servers. By late 2025, however, teams running production agents against dozens of MCP servers hit a wall. Loading hundreds or thousands of tool schemas upfront—and bouncing massive intermediate payloads back and forth through the model—turned capable agents into slow, expensive, error-prone loops.

On November 4, 2025, Anthropic engineers Adam Jones and Conor Kelly published a landmark engineering post, **"Code execution with MCP: Building more efficient agents."** Alongside parallel work from Cloudflare under the name **"Code Mode,"** it proposed a deceptively simple shift: stop forcing Large Language Models (LLMs) to call every tool through rigid JSON function calls, and instead **present MCP servers as a TypeScript code API inside a sandboxed execution environment**. That single architectural flip cut a 150,000-token workload down to 2,000 tokens (**98.7% reduction**), kept 10,000-row spreadsheets and sensitive customer data out of the model's context window, and set the blueprint for modern agent runtimes like Cloudflare's V8 Isolate (lightweight isolated JavaScript/WebAssembly runtime inside the V8 engine) Code Mode, Pydantic Monty, and FastMCP's `CodeMode`.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://www.anthropic.com/engineering/code-execution-with-mcp" target="_blank" rel="noopener noreferrer">Code execution with MCP: Building more efficient agents</a> · <a href="https://blog.cloudflare.com/code-mode/" target="_blank" rel="noopener noreferrer">Cloudflare: Code Mode</a> · <a href="https://gofastmcp.com/docs/servers/transforms/code-mode" target="_blank" rel="noopener noreferrer">FastMCP: Code Mode Transform</a> · <a href="https://github.com/pydantic/monty" target="_blank" rel="noopener noreferrer">pydantic/monty</a></p>

<figure class="mfig">
  <img src="/images/anthropic-code-execution-with-mcp/fig01-anthropic-code-execution-official.avif" alt="Official Anthropic engineering diagram comparing traditional direct MCP tool calling with code execution against MCP servers" loading="lazy" />
  <figcaption>Figure 1 — Anthropic's engineering illustration contrasting naive direct MCP tool calling (every definition and intermediate payload passes through the model) against code execution with MCP. Source: <a href="https://www.anthropic.com/engineering/code-execution-with-mcp" target="_blank" rel="noopener noreferrer">anthropic.com/engineering/code-execution-with-mcp</a>.</figcaption>
</figure>

---

## 1. Plain-Language Primer & Key Terms Cheat Sheet

If you are coming from backend web engineering or infrastructure rather than AI research, a lot of MCP optimization terminology can sound abstract. Here is what every term in this article means in plain engineering language:

- **MCP (Model Context Protocol):** An open standard created by Anthropic that acts like "USB-C for AI agents." An **MCP client** (inside your agent app) talks to one or more **MCP servers** (wrapping Google Drive, Salesforce, Slack, or your internal database) using a standard protocol rather than bespoke REST adapters.
- **JSON-RPC:** A lightweight remote procedure call protocol encoded in JSON. Traditional MCP clients exchange tool definitions and tool invocations as structured JSON-RPC messages between the agent harness (the host orchestration layer wrapping the LLM and sandbox) and MCP servers.
- **Context Window:** The LLM's working memory for a single request—every system prompt, tool definition, user message, intermediate tool output, and generated reply must fit inside this fixed token budget.
- **Token Bloat:** Wasting context window capacity on repetitive schemas or raw data dumps that the model does not actually need to read word-for-word. Every extra token increases inference cost and slows down responses.
- **Progressive Disclosure:** A UI and systems design principle where you reveal details only when needed. Instead of dumping 500 tool manuals onto the model's desk before it reads the user's question, the model browses a directory or runs a lightweight search and loads only the 2–3 tools required for the job.
- **`detail_level`:** A parameter on a `search_tools` helper that lets the agent choose *how much* metadata to fetch for matching tools—for example, `name` only, `name + description`, or the `full` TypeScript/JSON schema.
- **TypeScript SDK / API:** Instead of exposing tools as raw JSON schemas for single-shot function calls, the harness generates typed TypeScript wrapper functions (like `gdrive.getDocument(...)`) backed by `callMCPTool(...)`. Because LLMs are heavily trained on TypeScript, they compose these APIs naturally.
- **Sandbox:** An isolated execution environment (such as a container, microVM, V8 Isolate, or Rust-based Python interpreter) with strict CPU, memory, filesystem, and network limits where agent-generated code runs safely without touching the host machine.
- **Control Flow:** Standard programming constructs—`if/else` branches, `while` loops, `try/catch` error handling, and `Promise.all` concurrency—executed directly in code rather than asking the LLM to decide the next step one turn at a time.
- **Round-Trip Latency & TTFT:** Every time an agent pauses to send a tool result back to the LLM and wait for the next tool call, it pays a network and inference round-trip. **TTFT (Time to First Token)** is how long the model takes to start streaming its next decision; eliminating unnecessary LLM turns slashes end-to-end latency.
- **PII (Personally Identifiable Information):** Sensitive user or customer fields such as email addresses, phone numbers, full names, or account IDs that must not leak into LLM prompts, logs, or model provider telemetry.
- **Tokenization (Privacy / PII Sense):** Not to be confused with how LLMs split text into subword tokens! In security and data privacy, **PII tokenization** means intercepting sensitive values in the MCP client and replacing them with opaque placeholders like `[EMAIL_1]` or `[PHONE_1]` before the model ever sees them, then swapping the real values back when writing to a downstream tool.
- **State Persistence & `SKILL.md`:** Saving intermediate files (like `./workspace/leads.csv`) and reusable TypeScript helper functions (like `./skills/save-sheet-as-csv.ts`) on disk across runs. Pairing saved functions with a `SKILL.md` instruction file turns ad-hoc code into a structured, reusable **Agent Skill**.

### Key Terms Cheat Sheet

| Term | Plain-Language Meaning | Why It Matters in Code Mode MCP |
| :--- | :--- | :--- |
| **MCP / JSON-RPC** | Universal JSON protocol connecting agents to tools | Standardizes tool integration, but naive JSON schemas bloat context |
| **Context Window** | The LLM's fixed per-request working memory | Filling it with unused schemas leaves less room for reasoning |
| **Progressive Disclosure** | Loading tool definitions on demand via filesystem or `search_tools` | Cuts upfront prompt size by up to **98.7%** (`150k → 2k` tokens) |
| **`detail_level`** | Granularity flag (`name`, `description`, `full schema`) in `search_tools` | Lets the agent inspect a catalog cheaply before fetching full types |
| **Sandbox** | Isolated runtime with strict CPU, memory, and I/O limits | Safely executes LLM-written TypeScript or Python code |
| **Control Flow** | Loops, conditionals, `Promise.all`, and retries inside code | Replaces slow multi-turn LLM round-trips with native execution |
| **PII Tokenization** | Swapping real emails/phones for `[EMAIL_1]` at the client boundary | Lets data flow between tools without entering the LLM context |
| **State & `SKILL.md`** | Persisting `./workspace` files and documented helper modules | Lets agents resume long jobs and build a reusable skill library |

---

## 2. The Two Failure Modes of Naive MCP

In a standard ("direct tool-calling") MCP client, the orchestration loop is straightforward: the client connects to every configured MCP server, fetches every tool's JSON schema, injects all of them into the model's system prompt, and waits for the model to emit structured tool calls one step at a time. At small scale—say, 5 to 10 tools—this works fine. At enterprise scale—hundreds or thousands of tools across Google Drive, Salesforce, Slack, Jira, GitHub, and internal databases—two structural bottlenecks break the model's economics and reliability.

### Failure Mode 1: Context Window Overload

Every MCP tool definition carries a name, prose description, parameter types, enum lists, and return-shape notes:

```text
gdrive.getDocument
Description: Retrieves a document from Google Drive
Parameters:
  documentId (required, string): The ID of the document to retrieve
  fields (optional, string): Specific fields to return
Returns: Document object with title, body content, metadata, permissions, etc.

salesforce.updateRecord
Description: Updates a record in Salesforce
Parameters:
  objectType (required, string): Type of Salesforce object (Lead, Contact, Account, etc.)
  recordId (required, string): The ID of the record to update
  data (required, object): Fields to update with their new values
Returns: Updated record object with confirmation
```

When an agent is connected to thousands of tools, loading every definition upfront forces the model to process **hundreds of thousands of tokens before it even reads the user's request**. You pay for those input tokens on every turn, TTFT climbs, and attention quality degrades as irrelevant tool schemas crowd the prompt.

### Failure Mode 2: Intermediate Result Bloat

Even worse, every intermediate tool output must pass *through* the model's context window. Consider a simple request: *"Download my meeting transcript from Google Drive and attach it to the Salesforce lead."*

In a naive MCP loop:

1. The model calls `gdrive.getDocument(documentId: "abc123")`.
2. The MCP client returns the entire transcript into the model's context window.
3. The model must then **copy and emit that entire transcript again** inside the `Notes` field of `salesforce.updateRecord(...)`.

For a two-hour sales call, that transcript can easily consume **50,000 tokens—flowing through the model twice**. Larger documents or multi-megabyte exports can exceed the context window outright and crash the workflow. Worse, asking an LLM to copy tens of thousands of tokens verbatim between tool arguments invites subtle truncation or transcription errors.

---

## 3. Anthropic's Architectural Flip: MCP Servers as a Filesystem Code API

Anthropic's core insight—converging with Cloudflare's parallel "Code Mode" work—is that **LLMs are already extraordinarily good at navigating filesystems and writing TypeScript**. Instead of treating MCP tools as flat JSON-RPC schemas injected into the prompt, the agent harness presents connected MCP servers as a **directory tree of typed TypeScript modules**.

### Modeling Tools as `./servers/<server>/<tool>.ts`

Each MCP tool becomes a small, self-documenting TypeScript wrapper that delegates back to the MCP client bridge (`callMCPTool`):

```typescript
// ./servers/google-drive/getDocument.ts
import { callMCPTool } from "../../../client.js";

interface GetDocumentInput {
  documentId: string;
}

interface GetDocumentResponse {
  content: string;
}

/* Read a document from Google Drive */
export async function getDocument(
  input: GetDocumentInput
): Promise<GetDocumentResponse> {
  return callMCPTool<GetDocumentResponse>('google_drive__get_document', input);
}
```

Now look at the exact same Google Drive-to-Salesforce task when the agent writes code against this API:

```typescript
// Read transcript from Google Docs and add to Salesforce prospect
import * as gdrive from './servers/google-drive';
import * as salesforce from './servers/salesforce';

const transcript = (await gdrive.getDocument({ documentId: 'abc123' })).content;
await salesforce.updateRecord({
  objectType: 'SalesMeeting',
  recordId: '00Q5f000001abcXYZ',
  data: { Notes: transcript }
});
```

Notice what just changed:
- **Zero transcript tokens hit the model.** `transcript` lives as a local variable inside the execution sandbox, flowing from `gdrive.getDocument` directly into `salesforce.updateRecord` with zero LLM copy-paste errors.
- **Minimal schema footprint.** The model only read the TypeScript definitions it actually needed for this task.

### Progressive Disclosure & `search_tools` with `detail_level`

How does the agent find `getDocument.ts` and `updateRecord.ts` without reading all 1,000 files? Anthropic highlights two complementary **progressive disclosure** patterns:

1. **Filesystem Exploration:** The agent lists `./servers/` to see available integrations (`google-drive`, `salesforce`, `slack`), lists `./servers/google-drive/` to see available functions, and reads only `getDocument.ts` and `updateRecord.ts`.
2. **`search_tools` with `detail_level`:** For massive catalogs, the server or harness can expose a `search_tools` function with a `detail_level` parameter—letting the agent request **names only** to scan broadly, **name + description** to narrow candidates, or **full definitions with schemas** only for the final 1–2 tools it intends to call.

In Anthropic's benchmarked example, switching from upfront tool injection to on-demand filesystem/code discovery reduced token consumption from **150,000 tokens down to 2,000 tokens—a 98.7% savings in tokens, time, and cost**.

<figure class="mfig">
  <img src="/images/anthropic-code-execution-with-mcp/fig02-mcp-filesystem-discovery-en.svg" alt="Diagram comparing upfront MCP tool schema loading of 150,000 tokens against progressive filesystem discovery at 2,000 tokens" loading="lazy" />
  <figcaption>Figure 2 — Progressive tool discovery: instead of injecting all MCP schemas upfront (150,000 tokens), the agent explores <code>./servers/</code> or queries <code>search_tools(detail_level)</code> and loads only the TypeScript modules needed (2,000 tokens, −98.7%).</figcaption>
</figure>

---

## 4. In-Sandbox Large Data, Control Flow, Privacy, and State Persistence

Once an agent runs inside a code execution sandbox with filesystem access and an MCP client bridge, four additional capabilities emerge naturally from standard software engineering patterns.

### 1. In-Sandbox Large-Data Filtering & Aggregation

Suppose an agent needs to inspect pending orders in a **10,000-row Google Sheet**. With direct MCP tool calling, `gdrive.getSheet` dumps all 10,000 rows into the LLM context window for the model to scan manually. With code execution, the filtering happens in-memory inside the sandbox:

```typescript
const allRows = await gdrive.getSheet({ sheetId: 'abc123' });
const pendingOrders = allRows.filter(row => row["Status"] === 'pending');

console.log(`Found ${pendingOrders.length} pending orders`);
console.log(pendingOrders.slice(0, 5)); // Only log first 5 for review
```

The model receives a concise summary and **5 rows instead of 10,000**. The exact same pattern handles `GROUP BY` aggregations, multi-source joins (e.g., matching Stripe invoices against Postgres users), and field projections—without ever paying LLM token costs for unused rows.

### 2. Native Control Flow Without LLM Round-Trips

Direct tool calling forces the LLM to act as a slow, expensive `while` loop—emitting a tool call, waiting for the response, generating another thought, and repeating. In Code Mode, the agent writes native **loops, conditionals, `Promise.all` concurrency, and `try/catch` retries** in a single code block.

For example, polling Slack until a deployment finishes:

```typescript
let found = false;
while (!found) {
  const messages = await slack.getChannelHistory({ channel: 'C123456' });
  found = messages.some(m => m.text.includes('deployment complete'));
  if (!found) await new Promise(r => setTimeout(r, 5000));
}
console.log('Deployment notification received');
```

Instead of burning 10+ LLM turns alternating between `getChannelHistory` and sleep commands, the sandbox executes the entire polling loop locally and wakes the model only when `'deployment complete'` appears. Evaluating `if/else` trees in code also eliminates extra **TTFT latency** at every branch.

### 3. Privacy-Preserving PII Tokenization

Because intermediate variables stay inside the sandbox by default, the model only sees what the script explicitly logs or returns. For regulated or sensitive workloads, Anthropic demonstrates **automatic PII tokenization inside the MCP client**:

```typescript
const sheet = await gdrive.getSheet({ sheetId: 'abc123' });
for (const row of sheet.rows) {
  await salesforce.updateRecord({
    objectType: 'Lead',
    recordId: row.salesforceId,
    data: {
      Email: row.email,
      Phone: row.phone,
      Name: row.name
    }
  });
}
console.log(`Updated ${sheet.rows.length} leads`);
```

If the agent tries to log `sheet.rows` for debugging, the MCP client intercepts PII fields before they reach the model and replaces them with deterministic tokens:

```typescript
// What the agent would see, if it logged sheet.rows:
[
  { salesforceId: '00Q...', email: '[EMAIL_1]', phone: '[PHONE_1]', name: '[NAME_1]' },
  { salesforceId: '00Q...', email: '[EMAIL_2]', phone: '[PHONE_2]', name: '[NAME_2]' },
  // ...
]
```

When the script passes `row.email` into `salesforce.updateRecord`, the MCP client **untokenizes** `[EMAIL_1]` via an in-client lookup table. Real customer emails, phone numbers, and names flow securely from Google Sheets to Salesforce **without ever entering the LLM's context window**, and teams can enforce deterministic security rules on which servers are allowed to untokenize which fields.

<figure class="mfig">
  <img src="/images/anthropic-code-execution-with-mcp/fig03-in-sandbox-pii-and-filtering-en.svg" alt="Diagram showing in-sandbox 10,000-row filtering to 5 rows and MCP client PII tokenization between Google Sheets and Salesforce" loading="lazy" />
  <figcaption>Figure 3 — In-sandbox data hygiene: 10,000-row spreadsheets are filtered down to 5 rows before logging, while the MCP client tokenizes PII (<code>[EMAIL_1]</code>, <code>[PHONE_1]</code>) so real customer data never enters the LLM context.</figcaption>
</figure>

### 4. State Persistence & Reusable `SKILL.md` Libraries

Giving the sandbox access to a persistent `./workspace` directory lets agents checkpoint long-running workflows across turns or sessions:

```typescript
const leads = await salesforce.query({
  query: 'SELECT Id, Email FROM Lead LIMIT 1000'
});
const csvData = leads.map(l => `${l.Id},${l.Email}`).join('\n');
await fs.writeFile('./workspace/leads.csv', csvData);

// Later execution picks up where it left off
const saved = await fs.readFile('./workspace/leads.csv', 'utf-8');
```

Even more powerfully, once an agent writes and verifies a useful workflow, it can save that function into `./skills/`—and pair it with a **`SKILL.md`** instruction file so future runs can import and reuse it directly:

```typescript
// In ./skills/save-sheet-as-csv.ts
import * as gdrive from './servers/google-drive';

export async function saveSheetAsCsv(sheetId: string) {
  const data = await gdrive.getSheet({ sheetId });
  const csv = data.map(row => row.join(',')).join('\n');
  await fs.writeFile(`./workspace/sheet-${sheetId}.csv`, csv);
  return `./workspace/sheet-${sheetId}.csv`;
}
```

Over time, the agent builds its own tested, high-level toolbox rather than reinventing boilerplate scripts on every prompt.

### The Trade-Off: Sandbox Infrastructure & Security

Anthropic is explicit that Code Mode is not free. Executing LLM-generated code introduces operational overhead that direct JSON-RPC tool calls avoid: you must provision a **secure sandbox** with strict memory/CPU caps, execution timeouts, network egress controls, and monitoring so untrusted or buggy agent code cannot escape or exhaust host resources.

---

## 5. How Anthropic's Pattern Sparked the Broader Code Mode MCP Ecosystem

Anthropic's November 2025 post did not stay a theoretical pattern—it catalyzed a wave of specialized runtimes across both TypeScript/Edge and Python ecosystems. While the underlying principle is identical (replace bloated tool catalogs and multi-turn loops with progressive discovery + sandboxed code execution), each major implementation optimizes a different runtime boundary:

| Implementation | Language & Sandbox | Discovery Mechanism | Primary Strength |
| :--- | :--- | :--- | :--- |
| **Anthropic Code Execution with MCP** | TypeScript / Node or Deno sandbox | `./servers/` virtual filesystem + `search_tools(detail_level)` | Reference architecture for progressive disclosure, PII tokenization, and `./skills` + `SKILL.md` persistence |
| **Cloudflare Code Mode** | TypeScript / **V8 Isolates** (Dynamic Worker Loaders) | Fixed 2-tool API: `search()` + `execute()` | Sub-millisecond isolate startup; compresses thousands of Cloudflare API endpoints into a fixed **~1,000-token** footprint |
| **Pydantic Monty (`pydantic/monty`)** | Python subset / **Rust-based micro-interpreter** | Host-injected Python functions | Microsecond startup with zero container overhead; no default filesystem, network, or env access |
| **FastMCP `CodeMode`** | Python / `MontySandboxProvider` (pluggable) | `Search` + `GetSchemas` + `execute` transform | Drop-in `transforms=[CodeMode(...)]` for existing Python FastMCP servers with configurable memory/time limits |

Together, these four pillars show why Code Mode has become the standard architecture for tool-heavy AI agents: **the LLM plans in code, the sandbox filters data and enforces privacy, and the MCP client bridges typed capabilities safely.**

---

## 6. Practical Takeaways for Engineering Teams

1. **Audit your tool count and payload sizes first:** If your agent connects to fewer than 10 lightweight tools returning short JSON objects, direct MCP tool calling is simpler and avoids sandbox ops. Once you cross dozens of tools or multi-kilobyte payloads, switch to Code Mode.
2. **Enforce `detail_level` on discovery:** Never dump full parameter schemas for every search hit. Let the agent list names first, inspect descriptions second, and fetch full TypeScript/Python signatures only for the 1–3 tools it will actually invoke.
3. **Keep PII out of `console.log` and LLM context:** Treat the MCP client boundary as a security perimeter—tokenize emails, phone numbers, and secrets before returning data to the sandbox's stdout, and untokenize only on authorized downstream tool calls.
4. **Separate workspace state from reusable skills:** Store transient artifacts in `./workspace/` and promote battle-tested scripts into `./skills/` with a clear `SKILL.md` contract.

<p class="mfig-source-note"><span class="mfig-source-label">REFERENCES &amp; PRIMARY SOURCES</span> <a href="https://www.anthropic.com/engineering/code-execution-with-mcp" target="_blank" rel="noopener noreferrer">Code execution with MCP: Building more efficient agents</a> (Anthropic Engineering, Nov 4, 2025) · <a href="https://blog.cloudflare.com/code-mode/" target="_blank" rel="noopener noreferrer">Code Mode: the better way to use MCP</a> (Cloudflare) · <a href="https://blog.cloudflare.com/code-mode-mcp/" target="_blank" rel="noopener noreferrer">Code Mode MCP Server</a> (Cloudflare) · <a href="https://gofastmcp.com/docs/servers/transforms/code-mode" target="_blank" rel="noopener noreferrer">FastMCP CodeMode Transform Docs</a> · <a href="https://github.com/pydantic/monty" target="_blank" rel="noopener noreferrer">pydantic/monty on GitHub</a></p>
