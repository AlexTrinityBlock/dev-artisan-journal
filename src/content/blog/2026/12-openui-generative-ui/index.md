---
title: "OpenUI by Thesys: A Compact Streaming DSL for Generative UI, Architecture Deep Dive, and Benchmark Audit"
description: "An engineering deep dive into thesysdev/openui (MIT): how OpenUI Lang replaces verbose JSON Patch trees with a line-oriented streaming DSL, reactive client execution, multi-platform renderers, and vendor-reported token and reliability benchmarks."
pubDate: 2026-12-26T14:10:00+01:00
category: "Frontend"
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover for OpenUI by Thesys illustrating plain-text LLM output transformed into rich, interactive Generative UI components"
tags: ["Generative UI", "OpenUI", "LLM", "DSL", "Streaming", "React", "Benchmarks"]
author: "Alex.Hsiao"
featured: false
readTime: "10 min read"
---

# OpenUI by Thesys: A Compact Streaming DSL for Generative UI, Architecture Deep Dive, and Benchmark Audit

When a **Large Language Model (`LLM`)** answers a user query with a wall of Markdown prose, the user still has to read, parse, and mentally reconstruct comparisons, charts, or forms. **Generative UI (`GenUI`)** shifts that boundary by letting the model emit structured user-interface components—tables, charts, forms, and action cards—directly into a host application's design system. **OpenUI by Thesys** (`thesysdev/openui`, **MIT** license, ~26.4K GitHub stars) approaches that problem not by inventing another verbose **JSON** (JavaScript Object Notation) schema, but by defining **OpenUI Lang**: a compact, line-oriented **Domain-Specific Language (`DSL`)** designed specifically for streaming **LLM** output, progressive client parsing, and zero-round-trip local interactivity.

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://github.com/thesysdev/openui" target="_blank" rel="noopener noreferrer">thesysdev/openui (GitHub Repository)</a> · <a href="https://www.openui.com" target="_blank" rel="noopener noreferrer">OpenUI Official Website &amp; Documentation</a> · <a href="https://www.openui.com/blog/generative-ui-benchmark" target="_blank" rel="noopener noreferrer">Generative UI Reliability benchmark</a> (Thesys vendor benchmark) · Official Agent Skill: <a href="https://github.com/thesysdev/skills/tree/main/skills/openui" target="_blank" rel="noopener noreferrer">thesysdev/skills/skills/openui</a> (<a href="https://github.com/thesysdev/skills/blob/main/skills/openui/SKILL.md" target="_blank" rel="noopener noreferrer">SKILL.md</a>)</p>

<figure class="mfig-figure"><img src="/images/openui/official-openui-banner.avif" alt="Official OpenUI banner showing the mascot emblem and the tagline The Open Standard for Generative UI" width="1200" height="571" loading="lazy" /><figcaption class="mfig-caption">FIG 01 // Official OpenUI brand banner from the <code>thesysdev/openui</code> repository. Source: <a href="https://github.com/thesysdev/openui" target="_blank" rel="noopener noreferrer">github.com/thesysdev/openui</a>.</figcaption></figure>

> **Disambiguation — `thesysdev/openui` vs. `wandb/openui`:** Do not confuse **OpenUI by Thesys** with the older **OpenUI by Weights &amp; Biases** ([`wandb/openui`](https://github.com/wandb/openui)). They are completely separate projects sharing a name:
> - **`thesysdev/openui`** (**MIT**, TypeScript/Kotlin/Swift/Python, last pushed `2026-12-25`) is a **Generative UI runtime and streaming DSL** (**OpenUI Lang**) that renders typed component libraries across Web, iOS, Android, email, and chat bots.
> - **`wandb/openui`** (**Apache-2.0**, ~23.1K stars) is a **text-to-HTML/Tailwind/React prototyping app** (*"describe UI using your imagination, then see it rendered live"*).
> - Note from the official README: OpenUI by Thesys explicitly states that it has **no official cryptocurrency, token, or coin**.

---

## 1. Why Plain Text and Verbose JSON Struggle at Streaming UI

For production teams building AI assistants, there are two familiar failure modes when turning model output into UI:

1. **Markdown-only responses** force users to squint at dense bullet points and ASCII tables instead of interactive controls or real **Key Performance Indicator (`KPI`)** charts.
2. **Deeply nested JSON or RFC 6902 JSON Patch streams** solve structure but impose heavy token overhead. **RFC 6902 (`JSON Patch`)** expresses updates as verbose operation objects such as `{"op":"add","path":"/elements/...","value":{...}}`, typically wrapped in **JSON Lines (`JSONL`)** streams where each line is a complete JSON object. Every repeated key name, bracket, and escape sequence consumes output tokens, slows **Time To First Token (`TTFT`)** / total decode time, and increases the chance that a single dangling ID breaks the whole screen.

<figure class="mfig-figure"><img src="/images/openui/official-openui-compare.avif" alt="Side-by-side comparison of plain Markdown ad spend analysis versus an interactive OpenUI dashboard with KPI cards and grouped bar charts" width="1280" height="689" loading="lazy" /><figcaption class="mfig-caption">FIG 02 // Plain Markdown text ("Ad Spend vs Sales") compared with the equivalent structured OpenUI dashboard featuring KPI cards and grouped bar charts. Source: <a href="https://www.openui.com" target="_blank" rel="noopener noreferrer">openui.com</a>.</figcaption></figure>

OpenUI Lang strips away repeated property names on the wire by using **positional arguments** and **named hoisted references**—turning UI generation into something much closer to a tiny, forgiving declarative script.

```openui-lang
root = Card([header, chart])
header = Header("Monthly Revenue", "Last 6 months")
chart = BarChart(labels, [series])
labels = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"]
series = Series("Revenue", [12000, 15000, 14000, 18000, 21000, 25000])
```

Each line binds one identifier. Because the library's typed contract—defined in TypeScript with **Zod** (a schema validation library)—already declares the argument order, the model never needs to repeat `"title":`, `"subtitle":`, `"xAxis":`, or `"data":` on every response.

---

## 2. Two-Phase Architecture: Generate Once, Execute Locally

Instead of routing every slider drag, filter change, or pagination click back through an **LLM**, OpenUI splits execution into two distinct phases:

1. **GENERATE (one-time):** Your application sends a library-generated system prompt and tool definitions to any **LLM**. The model streams back an `openui-lang` program describing layout, data bindings, and interactive actions.
2. **EXECUTE (ongoing, no LLM):** A client-side **streaming parser** incrementally closes open brackets and strings on every chunk, compiles the program into an **Abstract Syntax Tree (`AST`)**, evaluates expressions and reactive state locally, and invokes host tools directly when the user interacts.

<figure class="mfig-figure"><img src="/images/openui/official-openui-architecture.avif" alt="Official OpenUI two-phase architecture diagram separating the one-time Generate stage from the ongoing local Execute stage with no LLM round trips" width="1280" height="527" loading="lazy" /><figcaption class="mfig-caption">FIG 03 // Two-phase OpenUI architecture: the LLM runs once to emit OpenUI Lang, while subsequent filtering, state updates, and tool queries execute locally in the client. Source: <a href="https://github.com/thesysdev/openui/blob/main/spec/overview.md" target="_blank" rel="noopener noreferrer">spec/overview.md</a>.</figcaption></figure>

### Key Spec Mechanics (`v1.0` Overview / `v1.1` Grammar)

The specification in [`spec/overview.md`](https://github.com/thesysdev/openui/blob/main/spec/overview.md) and [`spec/language.md`](https://github.com/thesysdev/openui/blob/main/spec/language.md) codifies several pragmatic engineering decisions:

| Mechanism | How It Works | Why It Matters in Production |
| :--- | :--- | :--- |
| **Hoisted References** | `root = Card([header, chart])` can reference `header` and `chart` before they appear later in the stream. | The model emits high-level layout first and heavy data arrays last. Unresolved names during streaming simply mean *"not yet arrived"*, not an error. |
| **Progressive Streaming Parser** | Unclosed brackets, parentheses, and strings are closed implicitly on each chunk. | Every partial stream is renderable in real time, and final streamed output matches batch parsing byte-for-byte. |
| **Incremental Statement Patches** | When updating an existing canvas, the model emits *only* modified statements; `mergeStatements` merges them by name. Setting `chart = null` deletes a node. | Avoids regenerating an entire dashboard just to tweak a single chart or subtitle. |
| **Expressions & `@` Built-ins** | Arithmetic, comparisons, ternaries, member plucking (`sales.rows.amount`), and pure functions: `@Count`, `@Sum`, `@Avg`, `@Min`, `@Max`, `@First`, `@Last`, `@Filter`, `@Sort`, `@Round`, `@Abs`, `@Floor`, `@Ceil`, and `@Each(list, name, template)`. | Keeps lightweight aggregation and list rendering inside the client without forcing the **LLM** to pre-compute every sum. Custom synchronous functions can be registered with `defineFunction(...)`. |
| **Reactive State (`$` prefix)** | Variables prefixed with `$` (such as `$query`, `$tab`, `$days`, or `$title`) are two-way bound to UI inputs and updated via `@Set` / `@Reset`. | Dependent expressions and UI bindings re-evaluate immediately in the browser with zero **LLM** latency. |
| **Queries & Mutations** | `Query("analytics", { days: $days }, { rows: [] })` automatically re-fetches from host tools when `$days` changes (optional 4th arg sets refresh seconds). `Mutation("create_ticket", { title: $title })` executes only when triggered by `@Run`. | Separates safe, declarative read paths from explicit user-triggered write actions. |
| **Built-in Actions** | `@ToAssistant(msg, context?)`, `@OpenUrl(url)`, `@Set`, `@Reset`, `@Run`, plus custom host actions chained via `Action([...])`. | Lets cards escalate back to the assistant only when natural-language reasoning is actually needed. |
| **Forgiving Error Recovery** | Because each statement sits on its own line, a syntax or unknown-component error drops only the smallest broken piece and emits structured diagnostics (`source`, `code`, `statementId`, `message`, `hint`). | Trades rare full-page crashes for partial renders that preserve usable sections of the screen. |
| **Positional Compatibility** | Because prop names are omitted on the wire, library authors must: (1) append new props only at the end, (2) never reorder or remove props, and (3) supply defaults for new required props. | Protects persisted OpenUI messages in chat histories from silently breaking after library upgrades. |
| **Wire Framing (`]]>openui:`)** | Plain-text markers separate `]]>openui:content?library=support%401.2.0`, `]]>openui:context` (JSON form/click state), and `]]>openui:end`. Markers are stripped before sending history back to the **LLM**. | Keeps stored messages human-readable while isolating UI runtime payloads from model context. |

---

## 3. Monorepo Ecosystem, Multi-Platform Renderers, and Agent Skill

`thesysdev/openui` is structured as a multi-language monorepo spanning **TypeScript** (8.41 MB), **Kotlin** (2.10 MB), **Swift** (2.09 MB), **SCSS** (398 KB), **Python** (311 KB), plus **Svelte**, **Vue**, and **Java** bindings. Notable recent releases from December 2026 include `@openuidev/lang-core@1.4.2`, `@openuidev/react-lang@1.4.2`, `@openuidev/vue-lang@1.3.2`, `@openuidev/svelte-lang@1.3.2`, `@openuidev/angular-lang@1.3.2`, and `@openuidev/react-ui@0.20.8`.

| Layer | Packages | Purpose |
| :--- | :--- | :--- |
| **Core & Web Runtimes** | `@openuidev/lang-core`, `@openuidev/react-lang`, `@openuidev/vue-lang`, `@openuidev/svelte-lang`, `@openuidev/angular-lang`, `@openuidev/browser-bundle` | Framework-agnostic parser/evaluator plus idiomatic renderers for React, Vue 3, Svelte 5, Angular, and zero-build **CDN** (Content Delivery Network) / iframe embeds. |
| **Prebuilt UI & Headless Chat** | `@openuidev/react-ui`, `@openuidev/react-headless`, `@openuidev/react-email` | Ready-made chat layouts, built-in component libraries, streaming adapters, and model-generated HTML emails. |
| **Native Mobile & Chat Surfaces** | `OpenUI` (SwiftUI macros for iOS/macOS), `com.openui:openui-compose` (Jetpack Compose with **KSP** — Kotlin Symbol Processing — processor), `@openuidev/channels` | Compiles OpenUI Lang to native mobile UIs and interactive cards for Slack Block Kit, Microsoft Teams Adaptive Cards, Discord Components V2, Telegram, and WhatsApp. |
| **Agent Protocols & Tooling** | `@openuidev/langchain`, `@openuidev/assistant-ui`, `@openuidev/a2ui`, `@openuidev/server`, `openui-server` (**PyPI**, Python Package Index), `@openuidev/devtools`, `@openuidev/cli` | Integrates with **AG-UI** (Agent-User Interaction protocol) backends like LangGraph, **A2UI** (Agent-to-UI declarative protocol, `v1.0`) clients, Python/TypeScript servers, dev-only inspection widgets, and scaffolding **CLIs** (Command-Line Interfaces). |

### Quick Start & Official Agent Skill

Developers can scaffold a full-stack app or add bindings directly via **npm** or **pip** (or the Bun/pnpm equivalent):

```bash
# Scaffold a new Generative UI chat app
npx @openuidev/cli@latest create --name genui-chat-app

# React runtime + prebuilt components
npm install @openuidev/react-lang @openuidev/react-ui

# Framework-agnostic core parser & prompt generator
npm install @openuidev/lang-core

# Chat platform cards & Python server helper
npm install @openuidev/channels
pip install openui-server

# Official OpenUI Agent Skill (Claude Code, Codex, Cursor, etc.)
npx skills add thesysdev/skills --skill openui
```

Thesys also ships an official **Agent Skill** designed to teach coding agents how to integrate OpenUI libraries, prompts, and renderers accurately:

- **Skill Repository:** [github.com/thesysdev/skills/tree/main/skills/openui](https://github.com/thesysdev/skills/tree/main/skills/openui)
- **Exact `SKILL.md`:** [github.com/thesysdev/skills/blob/main/skills/openui/SKILL.md](https://github.com/thesysdev/skills/blob/main/skills/openui/SKILL.md)

According to [`ADOPTERS.md`](https://github.com/thesysdev/openui/blob/main/ADOPTERS.md), 13 organizations and projects list OpenUI adoption, including **Standard Metrics**, **Entelligence.AI**, **GAIA**, **&facts**, **Oodle**, **prox**, **Productboard**, **Automatio AI**, **Learnify**, **Bub**, **Qredence**, **Commonly**, and **Nuxt UI GenUI**.

---

## 4. Vendor-Reported Benchmarks: Token Efficiency and Reliability

> **Attribution & Caveat:** Every benchmark figure below is **vendor-reported by Thesys** (the creator of OpenUI) in [`benchmarks/README.md`](https://github.com/thesysdev/openui/blob/main/benchmarks/README.md) and the blog post [*Generative UI Reliability benchmark*](https://www.openui.com/blog/generative-ui-benchmark) (`2026-08-17`). No independent third-party replication was identified during research for this article.

### A. Seven-Scenario Token Efficiency Benchmark (`benchmarks/README.md`)

In this test, seven real-world UI scenarios were generated once each in OpenUI Lang using `gpt-5.2` (`temperature: 0`), parsed via `createParser(schema)`, and then **projected from the same AST** into **YAML** (a human-readable data serialization format), **Vercel JSON-Render** (**RFC 6902** **JSONL** patches), and **Thesys C1 JSON**. Tokens were counted with **`tiktoken`** (OpenAI's tokenizer library, using the `gpt-5` encoder).

*Methodological note:* Because only OpenUI Lang was generated directly by the **LLM** and the other three formats were mechanically converted from that **AST**, this benchmark isolates **wire-format density for identical UI semantics** rather than independent generation accuracy (which Benchmark B evaluates separately).

| Scenario | YAML | Vercel JSON-Render | Thesys C1 JSON | OpenUI Lang | vs. YAML | vs. Vercel | vs. C1 |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `simple-table` | 316 | 340 | 357 | **148** | -53.2% | -56.5% | -58.5% |
| `chart-with-data` | 464 | 520 | 516 | **231** | -50.2% | -55.6% | -55.2% |
| `contact-form` | 762 | 893 | 849 | **294** | -61.4% | **-67.1%** | -65.4% |
| `dashboard` | 2,128 | 2,247 | 2,261 | **1,226** | -42.4% | -45.4% | -45.8% |
| `pricing-page` | 2,230 | 2,487 | 2,379 | **1,195** | -46.4% | -52.0% | -49.8% |
| `settings-panel` | 1,077 | 1,244 | 1,205 | **540** | -49.9% | -56.6% | -55.2% |
| `e-commerce-product` | 2,145 | 2,449 | 2,381 | **1,166** | -45.6% | -52.4% | -51.0% |
| **TOTAL** | **9,122** | **10,180** | **9,948** | **4,800** | **-47.4%** | **-52.8%** | **-51.7%** |

The headline *"up to 67% fewer tokens"* comes specifically from **`contact-form`** against **Vercel JSON-Render** (`-67.1%`). Across all seven scenarios combined, OpenUI Lang uses **4,800** tokens versus **10,180** for Vercel JSON-Render (**-52.8%**), **9,948** for C1 JSON (**-51.7%**), and **9,122** for YAML (**-47.4%**). Assuming a constant **60 Tokens Per Second (`TPS`)** decode rate (excluding **TTFT** and network overhead), `contact-form` finishes in **4.90s** in OpenUI Lang versus **14.88s** in Vercel JSON-Render (**3.04× faster**), **14.15s** in C1 JSON, and **12.70s** in YAML.

<figure class="mfig-figure"><img src="/images/openui/fig01-token-efficiency-benchmark.en.svg" alt="Vertical monochrome chart comparing total tokens across 7 UI scenarios for OpenUI Lang, YAML, Thesys C1 JSON, and Vercel JSON-Render" width="600" height="580" loading="lazy" /><figcaption class="mfig-caption">FIG 04 // Vendor-reported 7-scenario token comparison (<code>tiktoken</code> <code>gpt-5</code> encoder) projected from identical ASTs. Source: <a href="https://github.com/thesysdev/openui/blob/main/benchmarks/README.md" target="_blank" rel="noopener noreferrer">benchmarks/README.md</a>.</figcaption></figure>

### B. 1,104-Run Reliability Benchmark (`generative-ui-benchmark.mdx`)

To measure **independent LLM generation** rather than AST conversion, Thesys evaluated **46 real-world prompts × 6 frontier models × 4 runs = 1,104 runs per format** against the same 70-component catalog using the official **SDK** (Software Development Kit) prompt generators and parsers for **OpenUI**, **Google A2UI**, and **Vercel `json-render`**:

| Metric (Vendor-Reported, 1,104 Runs / Format) | OpenUI Lang | Google A2UI | Vercel `json-render` |
| :--- | ---: | ---: | ---: |
| **Structural validity** | **96.5%** | 95.7% | 80.2% |
| **Fully blank screens (of 1,104)** | **1** | 35 | 4 |
| **System prompt tokens** | **5,031** | 12,610 | 7,651 |
| **Mean output tokens / screen** | **1,362** | 2,823 | 3,258 |
| **Cost / 46-screen pass (Claude Opus 4.8 list)** | **\$2.27** | \$5.85 | — |

Two details stand out in the published report:

- **Reference-graph failures dominate JSON Patch errors:** Of `json-render`'s 959 scoring errors, **929** were reference-graph issues (dangling or orphaned IDs).
- **Documentation discrepancy to note:** While the detailed blog post [`generative-ui-benchmark`](https://www.openui.com/blog/generative-ui-benchmark) (`2026-08-17`) reports **96.5% structural validity** and **1 blank screen**, the repository's shorter `docs/content/docs/openui-lang/reliability.mdx` page cites **92.9%** and **2 blank screens** across 1,104 runs. Teams making procurement or architecture decisions should verify the exact run configuration or run their own internal prompt suite.

<figure class="mfig-figure"><img src="/images/openui/fig02-reliability-comparison.en.svg" alt="Vertical monochrome chart comparing OpenUI, Google A2UI, and Vercel json-render on structural validity, blank screens, and mean output tokens per screen" width="600" height="620" loading="lazy" /><figcaption class="mfig-caption">FIG 05 // Vendor-reported 1,104-run reliability benchmark across 6 frontier models. Note: <code>reliability.mdx</code> cites 92.9% / 2 blanks for OpenUI. Source: <a href="https://www.openui.com/blog/generative-ui-benchmark" target="_blank" rel="noopener noreferrer">Generative UI Reliability benchmark</a>.</figcaption></figure>

### C. Production Failure Profile & Observability

In the same benchmark post, Thesys shared a one-week slice of production OpenUI Lang streaming traffic where roughly **7%** of generations tripped validation on the first pass:

- **No valid `root` (often truncation-related):** `44%`
- **Reference graph errors (dangling or orphaned IDs):** `36%`
- **Enum, type, and argument errors:** `16%`
- **Direct truncation:** `4%`

<figure class="mfig-figure"><img src="/images/openui/official-reliability-dashboard.avif" alt="Screenshot of the OpenUI Cloud Reliability dashboard tracking validation pass rates and streaming error categories" width="1200" height="928" loading="lazy" /><figcaption class="mfig-caption">FIG 06 // OpenUI Cloud Reliability observability dashboard tracking streaming validation and failure categories. Source: <a href="https://www.openui.com/blog/generative-ui-benchmark" target="_blank" rel="noopener noreferrer">Generative UI Reliability benchmark</a>.</figcaption></figure>

---

## 5. Framework Comparison Matrix

From [`openui.com/docs/openui-lang/comparison`](https://www.openui.com/docs/openui-lang/comparison) (vendor-authored comparison):

| Feature | OpenUI (`thesysdev/openui`) | Vercel `json-render` | Google `A2UI` | CopilotKit `OpenGenUI` |
| :--- | :--- | :--- | :--- | :--- |
| **Streaming** | Yes | Yes | Yes | Partial |
| **Consistent output** | Yes | Yes | Yes | No |
| **Design system** | Yes | Yes | Yes | No |
| **Components** | Library + custom | Library + custom | Custom only | None |
| **Built-in data fetching** | Yes (`Query` / `Mutation`) | No | No | No |
| **Chat UI included** | Yes | No | No | Yes |
| **Multi-platform** | Web, iOS, Android, email, chat apps | Web, mobile, PDF, email, video | Web, iOS, Android | Web |
| **Security risk** | Minimal | Minimal | Minimal | Medium |
| **License** | MIT | Apache-2.0 | Apache-2.0 | MIT |

---

## 6. Practical Trade-Offs Before Adopting OpenUI

OpenUI Lang's core trade-off is elegant and explicit: **it removes JSON verbosity and key names from the wire in exchange for strict positional argument contracts and a small custom DSL.**

- **Where it shines:** High-frequency chat analytics, internal ops dashboards, multi-surface assistants (Web + Slack/Teams + mobile) that reuse one component contract, and latency-sensitive UIs where cutting output tokens roughly in half meaningfully improves perceived responsiveness.
- **What to watch carefully:**
  - **Schema evolution discipline:** Positional arguments mean you cannot casually reorder or delete props in a library used by persisted chat logs.
  - **Custom DSL prompt overhead:** Although OpenUI's system prompt (`5,031` tokens in Thesys's 70-component test) is smaller than `json-render` (`7,651`) and `A2UI` (`12,610`), smaller or fine-tuned local models still need clear prompt examples or conformance testing.
  - **Independent validation:** Treat the vendor-reported benchmarks above as strong directional evidence—especially on wire-format density—and benchmark your own target **LLM**, component catalog, and truncation rate before standardizing in production.

<p class="mfig-source-note"><strong>All Verified Primary Sources:</strong> <a href="https://github.com/thesysdev/openui" target="_blank" rel="noopener noreferrer">thesysdev/openui</a> · <a href="https://www.openui.com" target="_blank" rel="noopener noreferrer">openui.com</a> · <a href="https://www.thesys.dev" target="_blank" rel="noopener noreferrer">thesys.dev</a> · <a href="https://github.com/thesysdev/openui/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">MIT LICENSE</a> · <a href="https://github.com/thesysdev/openui/blob/main/spec/overview.md" target="_blank" rel="noopener noreferrer">spec/overview.md</a> · <a href="https://github.com/thesysdev/openui/blob/main/spec/language.md" target="_blank" rel="noopener noreferrer">spec/language.md</a> · <a href="https://github.com/thesysdev/openui/blob/main/spec/prompt.md" target="_blank" rel="noopener noreferrer">spec/prompt.md</a> · <a href="https://github.com/thesysdev/openui/tree/main/benchmarks" target="_blank" rel="noopener noreferrer">benchmarks/</a> · <a href="https://github.com/thesysdev/openui/blob/main/benchmarks/README.md" target="_blank" rel="noopener noreferrer">benchmarks/README.md</a> · <a href="https://github.com/thesysdev/openui/blob/main/ADOPTERS.md" target="_blank" rel="noopener noreferrer">ADOPTERS.md</a> · <a href="https://www.openui.com/docs/openui-lang/comparison" target="_blank" rel="noopener noreferrer">Comparison Docs</a> · <a href="https://www.openui.com/docs/openui-lang/quickstart" target="_blank" rel="noopener noreferrer">OpenUI Lang Quickstart</a> · <a href="https://www.openui.com/docs/agent/getting-started/quickstart" target="_blank" rel="noopener noreferrer">Agent Quickstart</a> · <a href="https://www.openui.com/docs/surfaces" target="_blank" rel="noopener noreferrer">Multi-Surface Docs</a> · <a href="https://www.openui.com/docs/surfaces/channels" target="_blank" rel="noopener noreferrer">Channels Docs</a> · <a href="https://www.openui.com/cookbooks/conversational-analytics" target="_blank" rel="noopener noreferrer">Conversational Analytics Cookbook</a> · <a href="https://www.openui.com/blog/generative-ui-benchmark" target="_blank" rel="noopener noreferrer">Generative UI Reliability benchmark</a> · <a href="https://github.com/thesysdev/skills/tree/main/skills/openui" target="_blank" rel="noopener noreferrer">Official Agent Skill Repo</a> · <a href="https://github.com/thesysdev/skills/blob/main/skills/openui/SKILL.md" target="_blank" rel="noopener noreferrer">Official Agent Skill SKILL.md</a> · <a href="https://discord.com/invite/Pbv5PsqUSv" target="_blank" rel="noopener noreferrer">OpenUI Discord</a> · Disambiguation: <a href="https://github.com/wandb/openui" target="_blank" rel="noopener noreferrer">wandb/openui</a></p>
