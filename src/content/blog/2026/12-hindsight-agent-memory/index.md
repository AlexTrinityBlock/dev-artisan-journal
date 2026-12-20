---
title: "Hindsight Deep Dive: Building Agent Memory That Retains, Recalls, and Reflects"
description: "An architectural deep dive into Hindsight (v1.3.3, formerly vectorize-io/hindsight) — the MIT-licensed AI agent memory substrate with four memory layers, TEMPR four-strategy retrieval, Decision Models (hs-decide-1-flash), PostgreSQL/pgvector storage, and verified LongMemEval, LoCoMo, AMB, and BEAM benchmarks."
pubDate: 2026-12-20T12:00:00+01:00
category: "AI"
tags: ["Hindsight", "Agent Memory", "AI Agents", "RAG", "PostgreSQL", "pgvector", "TEMPR", "MCP", "LLM", "Knowledge Graph", "Benchmarks", "Decision Models"]
keywords: ["Hindsight", "hindsightai", "vectorize-io", "agent memory", "Hindsight is 20/20", "TEMPR retrieval", "Retain Recall Reflect", "LongMemEval", "LoCoMo", "BEAM benchmark", "Agent Memory Benchmark", "pgvector", "PostgreSQL agent memory", "pg0", "Memlake", "hs-decide-1-flash", "hs-rerank-1", "hs-embed-1", "hs-date-1", "Reciprocal Rank Fusion", "BM25", "HNSW", "Cross-Encoder reranking", "Memory Banks", "Observations", "Mental Models", "Knowledge Pages", "Memory Defense", "MCP server", "LLM long-term memory"]
featured: true
author: "Alex.Hsiao"
readTime: "22 min read"
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover for Hindsight showcasing agent memory architecture with Retain, Recall, and Reflect operations"
---

# Hindsight Deep Dive: Building Agent Memory That Retains, Recalls, and Reflects

Most AI agents suffer from a fragile illusion of continuity. They stuff raw chat transcripts into a sprawling context window or dump flat text chunks into a vector database using basic **RAG** (Retrieval-Augmented Generation) and hope semantic similarity surfaces the right snippet when a user asks a follow-up question weeks later. **Hindsight** ([`hindsightai/hindsight`](https://github.com/hindsightai/hindsight), formerly `vectorize-io/hindsight` prior to the December 1, 2026 rebrand *"Vectorize is now Hindsight AI"*) rejects both shortcuts. Grounded in the paper *Hindsight is 20/20: Building Agent Memory that Retains, Recalls, and Reflects* (arXiv `2512.12818v1`), Hindsight treats agent memory as a **structured reasoning substrate that learns over time**, governed by two engineering principles: **"do the hard work once, when you write"** and **"keep the facts, rebuild the beliefs."**

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://arxiv.org/abs/2512.12818" target="_blank" rel="noopener noreferrer">Hindsight is 20/20: Building Agent Memory that Retains, Recalls, and Reflects</a> (<a href="https://arxiv.org/pdf/2512.12818" target="_blank" rel="noopener noreferrer">PDF</a>) · <a href="https://github.com/hindsightai/hindsight" target="_blank" rel="noopener noreferrer">hindsightai/hindsight (GitHub)</a> · <a href="https://github.com/hindsightai/hindsight/releases/tag/v1.3.3" target="_blank" rel="noopener noreferrer">Release v1.3.3</a> · <a href="https://hindsight.ai/oss/" target="_blank" rel="noopener noreferrer">Hindsight OSS Docs</a> · <a href="https://hindsight.ai/blog/vectorize-is-now-hindsight-ai" target="_blank" rel="noopener noreferrer">Vectorize is now Hindsight AI</a> · <a href="https://hindsight.ai/oss/blog/2026/12/14/happy-birthday-hindsight" target="_blank" rel="noopener noreferrer">Happy Birthday Hindsight (1-Year Post)</a> · <a href="https://benchmarks.hindsight.ai/" target="_blank" rel="noopener noreferrer">Hindsight Benchmarks</a></p>

<figure class="mfig">
  <img src="/images/hindsight-agent-memory/hindsight-banner.avif" alt="Official Hindsight banner showing project branding and agent memory positioning" loading="lazy" />
  <figcaption><strong>Figure 1 — Hindsight Official Banner.</strong> Formerly <code>vectorize-io/hindsight</code>, rebranded on December 1, 2026 as Hindsight AI, built around structured long-term memory for AI agents (source: <a href="https://github.com/hindsightai/hindsight" target="_blank" rel="noopener noreferrer"><code>hindsightai/hindsight</code></a>).</figcaption>
</figure>

## Project Snapshot & First-Year Trajectory

Between its repository creation on `2025-10-30` and release **`v1.3.3`** on `2026-12-18`, Hindsight grew into one of the most widely adopted open-source agent memory engines in production. In its one-year retrospective (December 14, 2026), the team also highlighted rapid ecosystem adoption across Python, TypeScript, and hosted deployments.

| Metric | Verified Value |
| :--- | :--- |
| **Repository** | [`hindsightai/hindsight`](https://github.com/hindsightai/hindsight) (formerly `vectorize-io/hindsight`) |
| **Rebrand Date** | `2026-12-01` — *"Vectorize is now Hindsight AI"* |
| **License** | **MIT License** |
| **Primary Stack** | Python (primary), TypeScript, MDX, Rust, Shell, JS, CSS, Go |
| **Created / Latest Release** | `2025-10-30` / **`v1.3.3`** (`2026-12-18`) |
| **GitHub Metrics** | **75,124** stars · **9,282** forks · **183** open issues |
| **1-Year Engineering Output** (`2026-12-14`) | **289** contributors · **3,921** merged **PRs** (Pull Requests) · **81** releases |
| **Package & Cloud Adoption** | **1,179,845** **PyPI** (Python Package Index) `hindsight-client` 30-day downloads · **1,296,736** all-time TypeScript client downloads · **45,000+** Hindsight Cloud users |
| **Foundational Paper** | *Hindsight is 20/20: Building Agent Memory that Retains, Recalls, and Reflects* — arXiv `2512.12818v1` (`2025-12-14`) |
| **Paper Authors** | Chris Latimer, Nicoló Boschi, Andrew Neeser, Chris Bartholomew, Gaurav Srivastava, Xuan Wang, Naren Ramakrishnan (Virginia Tech Sanghani Center for AI and Data Analytics) |

### Why Flat RAG Falls Short for Agent Memory

Standard **RAG** treats every document or chat message as an independent static chunk. That works for immutable reference manuals, but it breaks down for stateful agents in four predictable ways:

1. **No belief evolution:** If a user switches jobs or reverses a preference, flat chunks leave contradictory statements side by side with no evidence weighting or consolidation.
2. **Weak temporal reasoning:** Vector similarity cannot reliably separate *"what happened last Tuesday"* from *"what I learned yesterday."*
3. **Blindness to relationships:** Entities, causes, and effects require graph traversal rather than pure cosine similarity over isolated embeddings.
4. **Expensive read-time guesswork:** Pushing raw, unstructured logs into an **LLM** (Large Language Model) at query time wastes tokens and increases hallucination risk.

Hindsight flips this architecture around three core verbs — **`retain`**, **`recall`**, and **`reflect`** — backed by a strict separation between immutable facts and synthesized beliefs.

<figure class="mfig">
  <img src="/images/hindsight-agent-memory/hindsight-overview.avif" alt="Official Hindsight architecture overview diagram illustrating Retain, Recall, and Reflect operations over structured memory banks" loading="lazy" />
  <figcaption><strong>Figure 2 — Official Hindsight Architecture Overview.</strong> High-level flow across <code>retain</code> (write-time extraction and graph indexing), <code>recall</code> (multi-strategy retrieval), and <code>reflect</code> (agentic reasoning over layered memory) (source: <a href="https://hindsight.ai/oss/" target="_blank" rel="noopener noreferrer">Hindsight OSS Documentation</a>).</figcaption>
</figure>

---

## Memory Data Model: Four Layers Inside Isolated Memory Banks

Every tenant, user, project, or agent persona in Hindsight lives inside an isolated **Memory Bank**. Inside each bank, information is organized across **four distinct layers** rather than a single flat vector table.

| Layer | Identifier / Artifact | Epistemic Role & Mutability |
| :--- | :--- | :--- |
| **1. World facts** | `world` | Objective, third-party facts about people, systems, environments, and events. Immutable historical record once extracted. |
| **2. Experiences** | `experience` | First-person episodic memories of what the agent itself did, observed, or committed to. Determined by **speaker identity, not grammar** — so a user saying *"I deploy on Fridays"* is stored as a `world` fact about the user, while the agent's own action becomes an `experience`. |
| **3. Observations** | Consolidated beliefs | Evidence-backed syntheses built asynchronously from raw facts. Each observation keeps **exact quotes** and a **`proof_count`** measuring reinforcing evidence. When new facts arrive, observations are **refined, not silently overwritten**. |
| **4. Mental Models & Pages** | Standing answers & living wikis | Pre-computed, standing answers to recurring questions (refreshed in the background so runtime lookups are a **plain database read**). **Pages** expose curated, living Markdown wikis (compatible with portable Markdown workflows such as **OKF** / Open Knowledge Format conventions) generated from the bank's memory. |

> **Terminology Evolution (Paper vs. `v1.3.3`):** The December 2025 arXiv paper (`2512.12818v1`) introduced the original conceptual taxonomy covering World facts, Experiences, Observations, and opinion/mental-model synthesis. By `v1.3.3`, Hindsight's production **API** (Application Programming Interface) and docs sharpened that top layer into explicit **Mental Models** (standing answers refreshed out-of-band) and **Pages** (living Markdown wiki views backed by Memory Bank evidence).

<figure class="mfig">
  <img src="/images/hindsight-agent-memory/fig01-memory-taxonomy-and-cycle.svg" alt="Monochrome editorial diagram showing Hindsight's four memory layers inside an isolated Memory Bank, dual temporal dimensions, and four knowledge graph link types" loading="lazy" />
  <figcaption><strong>Figure 3 — Memory Taxonomy, Graph Edges &amp; Write-Time Cycle.</strong> Isolated Memory Banks separate immutable <code>world</code> facts and speaker-scoped <code>experience</code> records from consolidated <strong>Observations</strong> (<code>proof_count</code> + exact quotes) and background-refreshed <strong>Mental Models &amp; Pages</strong>. Every fact connects via four graph link types and two temporal axes.</figcaption>
</figure>

### Knowledge Graph Links & Dual Temporal Dimensions

During `retain`, facts are not merely embedded — they are woven into a lightweight knowledge graph using **four typed link classes**:

- **Entity links:** Shared canonical entities (people, services, repositories, products) extracted and resolved across facts.
- **Temporal links:** Ordering and proximity relations along time.
- **Semantic kNN links:** **kNN** (k-Nearest Neighbors) vector edges connecting conceptually related facts even when they share no keywords.
- **Causal links:** Directed cause-and-effect connections (e.g., an outage caused by a specific configuration change).

Every record also tracks **two distinct temporal dimensions**:

1. **Event time (when it happened):** When the underlying fact or action actually occurred in the real world.
2. **Ingestion / learning time (when it was learned):** When the agent encountered and stored that fact.

Separating these two clocks makes retrospective queries unambiguous: an agent can accurately answer *"When did we migrate the billing service?"* separately from *"When did you first hear about the migration?"*

---

## Storage Engine Architecture

Rather than inventing an opaque proprietary database from scratch, Hindsight anchors its open-source engine on **PostgreSQL 15+** with **`pgvector` 0.5.0+** — unlocking **ACID** (Atomicity, Consistency, Isolation, Durability) transactions, **HNSW** (Hierarchical Navigable Small World) approximate nearest-neighbor vector indexes, **GIN** (Generalized Inverted Index) full-text indexes over `tsvector`, structured **JSONB** (Binary JSON) payloads, and **recursive CTEs** (Common Table Expressions) for multi-hop graph traversal inside a single database.

| Storage Option | Backing Technology | Key Characteristics & Best Fit |
| :--- | :--- | :--- |
| **PostgreSQL + `pgvector`** | PostgreSQL 15+, `pgvector` 0.5.0+ (optional **Citus** horizontal sharding) | Production default. Combines HNSW vector search, GIN/`tsvector`, JSONB metadata, recursive CTE graph walks, and ACID guarantees. |
| **Embedded `pg0`** | Self-contained local PostgreSQL on port **`5555`** (`~/.hindsight/pg0/`) | Zero-setup developer experience for local **CLI** (Command-Line Interface), testing, and `HindsightServer` embedded deployments. |
| **Pluggable BM25 Extensions** | `native`, `vchord`, `pg_textsearch`, `pgroonga`, `pg_search` | Upgraded lexical **BM25** (Best Matching 25) scoring beyond default **TF-IDF** (Term Frequency–Inverse Document Frequency). `pg_search` adds **CJK** (Chinese, Japanese, and Korean) tokenizers including **`jieba`**, **`chinese_compatible`**, and **`ngram`**. |
| **Oracle AI Database 23ai** | Oracle 23ai native vector & relational engine | Supported enterprise relational backend for organizations standardized on Oracle infrastructure. |
| **Memlake (Enterprise)** | Custom **Rust** object-storage engine | Built for extreme scale: **100M memories at <100 ms** retrieval latency directly over object storage. |

---

## Three Core Operations: Retain, Recall, and Reflect

### 1. `retain` — Do the Hard Work Once at Write Time

The `retain` endpoint ingests conversations, documents, or multimodal payloads and transforms them into structured facts, graph edges, and embeddings:

- **Extraction modes:** Choose **`concise`** (compact high-signal facts), **`verbose`** (detailed preservation), **`custom`** (domain-specific extraction rules), **`verbatim`** (exact wording), or **`chunks`** (lightweight raw segmentation when LLM extraction is skipped).
- **Experimental chunking:** `retain_chunking: "scan"` provides an experimental scanning chunker for long unstructured inputs.
- **Mission steering:** **`retain_mission`** supplies bank-level instructions telling the extractor what matters most for a specific agent or domain.
- **Multimodal input:** Supports **`text` + base64 `image`** (binary-to-text encoded image) payloads processed via a configurable **VLM** (Vision-Language Model) set by `HINDSIGHT_API_VLM_MODEL`.
- **Memory Defense:** Built-in security scanner enforcing **45 secret and PII** (Personally Identifiable Information) detection patterns. If an entire batch is blocked by Memory Defense, the API fails closed with **HTTP 422** (**HTTP**: Hypertext Transfer Protocol; `422` = Unprocessable Entity).
- **Asynchronous consolidation:** After raw facts land, a background consolidation worker compares them against existing **Observations** (default cosine similarity threshold **`0.97`**) to merge reinforcing quotes, increment `proof_count`, or refine beliefs without overwriting underlying `world` or `experience` records.

### 2. `recall` — TEMPR Four-Strategy Retrieval Pipeline

When an agent needs evidence, `recall` executes **TEMPR** (**Temporal Entity Memory Priming Retrieval**), firing four complementary search strategies **in parallel** before fusing, reranking, boosting, and truncating the candidate set to fit the caller's token budget.

<figure class="mfig">
  <img src="/images/hindsight-agent-memory/fig02-tempr-retrieval-pipeline.svg" alt="Monochrome editorial flow diagram of Hindsight's TEMPR retrieval pipeline showing 4 parallel retrieval strategies, Stage 1 RRF k=60 fusion, Stage 2 Cross-Encoder or Decision Model reranking, Stage 3 multiplicative boosts, and Stage 4 token budget truncation" loading="lazy" />
  <figcaption><strong>Figure 4 — TEMPR Four-Strategy Retrieval Pipeline.</strong> Four parallel legs (Semantic HNSW, BM25/FTS, Graph traversal, and Temporal <code>hs-date-1</code>) converge into <strong>RRF</strong> (<code>k=60</code>), followed by either Cross-Encoder reranking + multiplicative boosts or the <code>hs-decide-1-flash</code> Decision Model fast path, before token-budget truncation.</figcaption>
</figure>

#### Four Parallel Retrieval Legs

1. **Semantic search:** `pgvector` **HNSW** approximate nearest-neighbor search with **`ef_search`** configurable up to **`1000`** for high-recall candidate generation.
2. **Lexical search (**BM25 / FTS**):** **FTS** (Full-Text Search) backed by PostgreSQL GIN/`tsvector` or pluggable **BM25** extensions (`native`, `vchord`, `pg_textsearch`, `pgroonga`, `pg_search`).
3. **Graph traversal:** Multi-hop link expansion scoring candidates as:

$$
\text{graph\_score} = \text{entity\_score} + \text{semantic\_score} + \text{causal\_score} \in [0, 3]
$$

   where entity overlap saturates smoothly via hyperbolic tangent:

$$
\text{entity\_score} = \tanh(\text{shared\_entity\_count} \times 0.5)
$$

4. **Temporal search:** Powered by **`hs-date-1`**, a lightweight date-resolution model supporting **16 languages** in roughly **~1 ms**, aligning query expressions against the bank's dual temporal axes.

#### Four Post-Retrieval Stages

- **Stage 1 — Reciprocal Rank Fusion (RRF):** Combines the four ranked lists without fragile score calibration using standard **RRF** (`k = 60`):

$$
\text{RRF}(d) = \sum_{s \in S} \frac{1}{60 + \text{rank}_s(d)}
$$

- **Stage 2 — Reranking (Cross-Encoder or Decision Model):**
  - *Standard path:* A Cross-Encoder reranks the **top 300** fused candidates (batch size **32** local, or **128** when served via **TEI** — Text Embeddings Inference). Any raw **logits** (unnormalized model output scores) falling outside `[0, 1]` undergo **sigmoid normalization** ($\sigma(x) = 1/(1+e^{-x})$, mapping any real score into $(0, 1)$).
  - *Decision Model path:* When **`hs-decide-1-flash`** is enabled, the small decision model simultaneously reranks, prunes irrelevant entries, and deduplicates overlapping memories — **skipping Stage 3 multiplicative boosts entirely**.
- **Stage 3 — Multiplicative Boosts (Standard Path):** Applies three bounded multiplicative signals:
  - **Recency** ($\alpha = 0.2$): **365-day linear decay** clamped to **`[0.1, 1.0]`**.
  - **Temporal alignment** ($\alpha = 0.2$): Boosts memories whose event/ingestion timestamps match the query's resolved date range.
  - **Evidence strength (`proof_count`)** ($\alpha = 0.1$): Rewards well-corroborated observations using:

$$
\text{proof\_factor} = \text{clamp}\!\left(0.5 + \frac{\ln(\text{proof\_count})}{10},\; 0,\; 1\right)
$$

    reaching maximum weight at **150+ reinforcing proofs** ($\ln$ denotes the natural logarithm). Combined, Stage 3 boosts swing scores between **+27% and -23%**.
- **Stage 4 — Token Budget Truncation:** Packs final memories under **`max_tokens=4096`**. Effort budgets use either **fixed caps** (`low = 100`, `mid = 300`, `high = 1000`) or **adaptive budgets** (`2.5%`, `7.5%`, `25%`), clamped to **`[20, 2000]`**.

### 3. `reflect` — Agentic Reasoning Over Hierarchical Memory

While `recall` returns ranked memory items, **`reflect`** runs a bounded **agentic reasoning loop (up to 10 iterations)** designed to synthesize coherent, grounded answers. It follows a strict **hierarchical retrieval order** — checking **Mental Models → Observations → Raw Facts** — so high-level synthesized knowledge is used before falling back to granular evidence.

The loop exposes six tools to the reflecting model:

1. `search_mental_models` — locate relevant standing answers.
2. `read_mental_models` — pull full pre-computed Mental Model content.
3. `search_observations` — retrieve evidence-backed Observations with quotes.
4. `recall` — invoke the TEMPR pipeline when higher layers lack detail.
5. `expand` — inspect surrounding context or connected graph nodes for a specific memory.
6. `done` — finalize the synthesized answer.

Two steering layers control *how* the agent thinks:

- **Disposition (soft traits):** Three numeric personality axes scored **`1–5`** — **`skepticism`**, **`literalism`**, and **`empathy`** — paired with a natural-language **`mission`**.
- **Directives (hard rules):** Non-negotiable constraints the answer must respect.

Outputs support structured **`response_schema`** validation, **validated `based_on` citations** pointing to real memory IDs, and an optional execution **`trace`** for auditing every loop turn. With the Decision Model (`hs-decide-1-flash`) handling retrieval pruning, average `reflect` loop turns drop from **`4.4 → 2.5`**.

---

## Decision Models (`v1.2.0`) & Open-Weight Hugging Face Ecosystem

In November 2026 (`v1.2.0`), Hindsight introduced specialized small **Decision Models** trained specifically for agent memory orchestration — replacing expensive frontier **LLM** calls at four repetitive internal control points. All three core models ship with open weights on Hugging Face.

| Model | Params | License | Base Architecture | Context Window | Cost (Input) | Latency / Output |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **[`hs-decide-1-flash`](https://huggingface.co/hindsight-ai/hs-decide-1-flash)** | **`0.8B`** | Apache 2.0 | `Qwen/Qwen3.5-0.8B` | `65,536` | **`$0.02 / 1M`** | Median **`167 ms`**, **p90** (90th percentile) **`350 ms`** |
| **[`hs-rerank-1`](https://huggingface.co/hindsight-ai/hs-rerank-1)** | **`114M`** | MIT | `jhu-clsp/mmBERT-small` | `8,192` | **`$0.015 / 1M`** | Multilingual Cross-Encoder reranker |
| **[`hs-embed-1`](https://huggingface.co/hindsight-ai/hs-embed-1)** | **`112M`** | MIT | `hotchpotch/bekko-embedding-v1-a25m` | `8,192` | **`$0.005 / 1M`** | **`384-d`** dense embedding vector |

<figure class="mfig">
  <img src="/images/hindsight-agent-memory/hindsight-models-cover.avif" alt="Official Hindsight Decision Models launch graphic highlighting hs-decide-1-flash, hs-rerank-1, and hs-embed-1" loading="lazy" />
  <figcaption><strong>Figure 5 — Official Hindsight Models Release Visual.</strong> Specialized open-weight models released in November 2026 (<code>v1.2.0</code>) to offload memory reranking, pruning, consolidation, and page curation from general-purpose LLMs (source: <a href="https://hindsight.ai/oss/blog/2026/11/03/hindsight-models" target="_blank" rel="noopener noreferrer">Hindsight Models Blog Post</a>).</figcaption>
</figure>

### The Four Decision Points

1. **Recall:** Reranks, prunes, and deduplicates fused TEMPR candidates in one pass (skipping Stage 3 heuristic boosts).
2. **Consolidation:** Decides whether new facts reinforce, refine, or diverge from existing Observations — cutting LLM calls by **~40%**.
3. **Reflect:** Prunes evidence inside the agentic loop, trimming average turns from **`4.4 → 2.5`**.
4. **Knowledge Pages:** Collapses page-generation planning from **`3 → 1` calls**, using **~70% fewer input tokens**.

### Honest 1,000-Case Evaluation Trade-Offs

Hindsight's engineering blog publishes candid trade-offs from a **1,000-case evaluation** comparing default LLM-only orchestration against pairing each LLM with `hs-decide-1-flash`:

- **`gemini-3.8-flash`:** Total cost drops **`$147 → $61`** (**2.4× cheaper**), overall speed is **1.9× faster**, and `reflect` cost alone drops **`$36 → $7.91`**.
- **`glm-5.3-flash`:** Answer quality jumps **`73.8 → 87.1`**, while total cost rises modestly **`$4.58 → $7.72`** because the decision model upgrades weaker routing decisions.
- **`gpt-6-luna`:** Total cost drops **`$16 → $9.88`**.
- **Important caveat on `reflect`:** The team transparently reported an approximate **`~3 pp` (percentage points) `reflect` quality dip on 4 of 7 LLMs**, including a notable drop on **`gemini-3.1-flash-lite`** (**`94.1 → 85.3`**). Teams running ultra-sensitive reflection tasks should benchmark `hs-decide-1-flash` on their own domain set before turning it on globally.

---

## Verified Benchmarks: LongMemEval, LoCoMo, AMB & BEAM

Hindsight evaluates across four distinct benchmarks spanning short conversational turns, multi-session updates, persona consistency, and massive **100K–10M token** histories.

<figure class="mfig">
  <img src="/images/hindsight-agent-memory/hindsight-longmemeval-official.avif" alt="Official LongMemEval benchmark chart comparing Hindsight against full-context LLMs, Zep, and Supermemory" loading="lazy" />
  <figcaption><strong>Figure 6 — Official LongMemEval Results.</strong> Reported in arXiv <code>2512.12818v1</code> (Table 3) across all six LongMemEval evaluation categories (source: <a href="https://arxiv.org/abs/2512.12818" target="_blank" rel="noopener noreferrer">Hindsight is 20/20 paper</a> / <a href="https://benchmarks.hindsight.ai/" target="_blank" rel="noopener noreferrer">benchmarks.hindsight.ai</a>).</figcaption>
</figure>

### LongMemEval (arXiv `2512.12818v1`, Table 3)

**LongMemEval** tests long-term interactive memory across **six categories**: `single-session-user`, `single-session-assistant`, `single-session-preference`, `knowledge-update`, `temporal-reasoning`, and `multi-session`. Below is the complete verified per-category breakdown from arXiv `2512.12818v1` Table 3 (bold marks the best score in each row):

| Category | Full-ctx GPT-4o | Full-ctx OSS-20B | Zep GPT-4o | Supermemory GPT-4o | Supermemory GPT-5 | Supermemory Gemini-3 | Hindsight OSS-20B | Hindsight OSS-120B | Hindsight Gemini-3 |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `single-session-user` | `81.4` | `38.6` | `92.9` | `97.1` | `97.1` | `98.6` | `95.7` | **`100.0`** | `97.1` |
| `single-session-assistant` | `94.6` | `80.4` | `80.4` | `96.4` | **`100.0`** | `98.2` | `94.6` | `98.2` | `96.4` |
| `single-session-preference` | `20.0` | `20.0` | `56.7` | `70.0` | `76.7` | `70.0` | `66.7` | **`86.7`** | `80.0` |
| `knowledge-update` | `78.2` | `60.3` | `83.3` | `88.5` | `87.2` | `89.7` | `84.6` | `92.3` | **`94.9`** |
| `temporal-reasoning` | `45.1` | `31.6` | `62.4` | `76.7` | `81.2` | `82.0` | `79.7` | `85.7` | **`91.0`** |
| `multi-session` | `44.3` | `21.1` | `57.9` | `71.4` | `75.2` | `76.7` | `79.7` | `81.2` | **`87.2`** |
| **Overall** | `60.2` | `39.0` | `71.2` | `81.6` | `84.6` | `85.2` | `83.6` | `89.0` | **`91.4`** |

*Note: On the **OSS-20B** open-weight backbone, Hindsight lifts overall LongMemEval accuracy by **+44.6 percentage points (pp)** over full-context prompting (`39.0 → 83.6`).*

### LoCoMo (arXiv `2512.12818v1`, Table 4)

**LoCoMo** measures long-horizon multi-session conversational memory consistency.

| System | LoCoMo Score | Notes |
| :--- | :--- | :--- |
| OpenAI | `52.90%` | Reference baseline |
| LangMem | `58.10%` | Framework baseline |
| Mem0 | `66.88%` | Vector/fact memory baseline |
| Mem0-Graph | `68.44%` | Graph-augmented variant |
| Zep | `75.14%` | Temporal graph baseline |
| Memobase | `75.78%` | Published baseline |
| Backboard | `90.00%` | Self-reported figure |
| **Hindsight (OSS-20B)** | **`83.18%`** | Open-weight backbone |
| **Hindsight (OSS-120B)** | **`85.67%`** | Open-weight backbone |
| **Hindsight (Gemini-3)** | **`89.61%`** | Paper Table 4 Hindsight high |

### Agent Memory Benchmark (AMB, `v0.4.19`, March 2026)

Released via [`hindsightai/agent-memory-benchmark`](https://github.com/hindsightai/agent-memory-benchmark), **AMB** (Agent Memory Benchmark) standardizes reproducible evaluation across four suites using **v0.4.19** (March 2026):

| AMB Suite | Hindsight `v0.4.19` Score |
| :--- | :--- |
| **LoCoMo** | **`92.0%`** |
| **LongMemEval** | **`94.6%`** |
| **LifeBench** | **`71.5%`** |
| **PersonaMem** | **`86.6%`** |

### BEAM (100K–10M Tokens, April 2026)

**BEAM** pushes agent memory into extreme context scales from **100K up to 10M tokens** — where naive full-context prompting collapses under latency, cost, and "lost in the middle" degradation.

<figure class="mfig">
  <img src="/images/hindsight-agent-memory/hindsight-beam-official.avif" alt="Official BEAM benchmark chart comparing Hindsight, Honcho, LIGHT, and RAG from 100K to 10M tokens" loading="lazy" />
  <figcaption><strong>Figure 7 — Official BEAM Benchmark (100K–10M Tokens).</strong> Published April 2, 2026, comparing Hindsight against Honcho, LIGHT, and standard RAG across four long-context tiers (source: <a href="https://hindsight.ai/oss/blog/2026/04/02/beam-sota" target="_blank" rel="noopener noreferrer">Hindsight BEAM SOTA Blog Post</a>).</figcaption>
</figure>

| System | Tier 1 | Tier 2 | Tier 3 | Tier 4 |
| :--- | :--- | :--- | :--- | :--- |
| **Hindsight** | **`73.4`** | **`71.1`** | **`73.9`** | **`64.1`** |
| Honcho | `63.0` | `64.9` | `63.1` | `40.6` |
| LIGHT | `35.8` | `35.9` | `33.6` | `26.6` |
| Standard RAG | `32.3` | `33.0` | `30.7` | `24.9` |

*Note: Retrieval quality benchmarks in Hindsight also track ranking metrics such as **nDCG@10** (Normalized Discounted Cumulative Gain at rank 10) to measure whether the most relevant memories surface in the top 10 slots.*

<figure class="mfig">
  <img src="/images/hindsight-agent-memory/fig03-benchmarks-and-decision-models.svg" alt="Monochrome editorial comparison chart summarizing LongMemEval, LoCoMo, BEAM scores alongside Decision Model cost and latency trade-offs" loading="lazy" />
  <figcaption><strong>Figure 8 — Benchmark Summary &amp; Decision Model Trade-Offs.</strong> Cross-suite comparison of LongMemEval, LoCoMo, and BEAM alongside the 1,000-case cost/quality impact of pairing frontier LLMs with <code>hs-decide-1-flash</code>.</figcaption>
</figure>

---

## Code Quickstarts: Python, TypeScript, LiteLLM & Embedded Server

All four client and server integration paths share the same `retain` / `recall` / `reflect` contract across the **SDK** (Software Development Kit) ecosystem.

### Python Client (`hindsight-client`)

```python
from hindsight_client import Hindsight

client = Hindsight(base_url="http://localhost:8888")

# 1. Retain: extract structured world facts, experiences, and graph links
client.retain(
    bank_id="my-bank",
    content="Alice joined the platform team in March and prefers PostgreSQL over DynamoDB.",
)

# 2. Recall: TEMPR 4-strategy retrieval with token budget
results = client.recall(
    bank_id="my-bank",
    query="What database does Alice prefer?",
)

# 3. Reflect: hierarchical reasoning (Mental Models -> Observations -> Raw Facts)
answer = client.reflect(
    bank_id="my-bank",
    query="Recommend a storage engine for Alice's new microservice.",
)
print(answer.text)
```

### Node.js / TypeScript Client (`@vectorize-io/hindsight-client`)

```typescript
import { HindsightClient } from "@vectorize-io/hindsight-client";

const client = new HindsightClient({ baseUrl: "http://localhost:8888" });

await client.retain("my-bank", "Alice joined the platform team in March.");

const memories = await client.recall("my-bank", "Which team did Alice join?");

const reflection = await client.reflect(
  "my-bank",
  "Summarize Alice's current engineering focus."
);
console.log(reflection.text);
```

### Zero-Refactor OpenAI Wrapper (`hindsight-litellm`)

```python
from openai import OpenAI
from hindsight_litellm import wrap_openai

client = wrap_openai(
    OpenAI(),
    bank_id="user-123",
    hindsight_api_url="http://localhost:8888",
)

response = client.chat.completions.create(
    model="gpt-4o",
    messages=[{"role": "user", "content": "What database did I say I prefer?"}],
)
print(response.choices[0].message.content)
```

### Embedded Server (`HindsightServer` + `pg0`)

```python
from hindsight import HindsightServer, HindsightClient

with HindsightServer(llm_provider="openai", llm_api_key="...") as server:
    client = HindsightClient(base_url=server.url)
    client.retain(bank_id="local-demo", content="Deploy window is Tuesdays 02:00 UTC.")
    print(client.reflect(bank_id="local-demo", query="When do we deploy?").text)
```

---

## Deployment & Ecosystem Integrations

Hindsight supports everything from single-developer laptops to Kubernetes clusters and coding-agent **MCP** (Model Context Protocol) setups:

- **Docker (all-in-one image):** `images.hindsight.ai/hindsight:latest`, exposing the **API** on port **`8888`** and the Control Plane **UI** (User Interface) on port **`9999`**.
- **Docker Compose:** Multi-service deployment pairing Hindsight API, UI, and external PostgreSQL + `pgvector`.
- **Python package:** `pip install hindsight-api` (optionally with embedded `pg0` on port `5555`).
- **Zero-install CLI runner:** `uvx hindsight-embed` to spin up an embedded server instantly.
- **Kubernetes Helm Chart:** `oci://images.hindsight.ai/charts/hindsight` (**OCI**: Open Container Initiative registry format).
- **Built-in MCP Server:** Exposed directly per Memory Bank at **`/mcp/{bank_id}/`**, allowing any MCP-compatible client to invoke `retain`, `recall`, and `reflect` as tools.
- **Coding Agents Installer:** `npx @vectorize-io/hindsight-coding-agents install all` to attach persistent memory across developer coding agents.
- **Provider Breadth:** **25+ LLM providers** and **60+ integrations** across frameworks, gateways, and agent runtimes.

---

## Quick-Reference Glossary

| Term | Definition |
| :--- | :--- |
| **ACID** | Atomicity, Consistency, Isolation, Durability — transactional reliability guarantees provided by PostgreSQL. |
| **AMB** | Agent Memory Benchmark (`hindsightai/agent-memory-benchmark`) — Hindsight's open evaluation harness across LoCoMo, LongMemEval, LifeBench, and PersonaMem. |
| **API** | Application Programming Interface — HTTP/REST contract exposed on port `8888`. |
| **base64** | Binary-to-text encoding scheme used to transmit inline images alongside text in multimodal `retain` payloads. |
| **BEAM** | Long-context agent memory benchmark scaling from `100K` up to `10M` tokens. |
| **BM25** | Best Matching 25 — probabilistic lexical ranking algorithm improving on basic TF-IDF term weighting. |
| **Citus** | Distributed PostgreSQL extension enabling horizontal sharding across multiple nodes. |
| **CJK** | Chinese, Japanese, and Korean — scripts requiring specialized tokenizers such as `jieba`, `chinese_compatible`, or `ngram` in `pg_search`. |
| **CLI** | Command-Line Interface — terminal tooling such as `uvx hindsight-embed`. |
| **CTE** | Common Table Expression — named temporary query block; recursive CTEs power SQL graph traversal. |
| **FTS** | Full-Text Search — inverted-index keyword search inside PostgreSQL (`tsvector` + GIN). |
| **GIN** | Generalized Inverted Index — PostgreSQL index type accelerating full-text and JSONB containment queries. |
| **HNSW** | Hierarchical Navigable Small World — graph-based approximate nearest-neighbor index used by `pgvector`. |
| **HTTP** | Hypertext Transfer Protocol — web transport used by the Hindsight REST API (e.g., `HTTP 422` when Memory Defense blocks a batch). |
| **JSON** | JavaScript Object Notation — lightweight text format for structured data exchange. |
| **JSONB** | Binary JSON — indexed, structured JSON storage format in PostgreSQL. |
| **kNN** | k-Nearest Neighbors — similarity search linking each fact to its closest semantic vectors. |
| **LLM** | Large Language Model — foundation model used for fact extraction, reflection, or agent reasoning. |
| **ln** | Natural logarithm ($\log_e$) — used in Stage 3 `proof_factor` to give diminishing returns to repeated evidence. |
| **LoCoMo** | Long-horizon multi-session conversational memory benchmark reported in arXiv `2512.12818v1`. |
| **logit** | Raw unnormalized model score emitted before probability calibration (e.g., via sigmoid). |
| **LongMemEval** | Six-category long-term interactive agent memory benchmark (Table 3 of arXiv `2512.12818v1`). |
| **MCP** | Model Context Protocol — open protocol allowing agents to mount tools such as `/mcp/{bank_id}/`. |
| **MIT** | Massachusetts Institute of Technology License — permissive open-source software license used by Hindsight, `hs-rerank-1`, and `hs-embed-1`. |
| **nDCG@10** | Normalized Discounted Cumulative Gain at rank 10 — ranking metric rewarding relevant items placed near the top. |
| **OCI** | Open Container Initiative — open standard for container images and Helm chart registries (`oci://`). |
| **OKF** | Open Knowledge Format — portable Markdown/frontmatter convention compatible with wiki-style Knowledge Pages. |
| **OSS** | Open-Source Software — publicly available source code and documentation (e.g., Hindsight OSS docs); also used in model names such as `OSS-20B` / `OSS-120B`. |
| **p90** | 90th percentile — latency threshold below which 90% of requests complete (`350 ms` for `hs-decide-1-flash`). |
| **PII** | Personally Identifiable Information — sensitive personal data guarded by Memory Defense's 45 detection patterns. |
| **pp** | Percentage points — absolute arithmetic difference between two percentage scores (e.g., `39.0%` to `83.6%` is `+44.6 pp`). |
| **PR** | Pull Request — proposed code contribution merged via GitHub (`3,921` merged in year one). |
| **PyPI** | Python Package Index — official repository hosting Python packages such as `hindsight-client` and `hindsight-api`. |
| **RAG** | Retrieval-Augmented Generation — flat chunk-retrieval pattern contrasted against Hindsight's structured memory substrate. |
| **RRF** | Reciprocal Rank Fusion — rank-based ensemble formula ($\sum 1 / (k + \text{rank})$, here `k = 60`) merging parallel search legs. |
| **SDK** | Software Development Kit — official client libraries (`hindsight-client`, `@vectorize-io/hindsight-client`). |
| **sigmoid** | Logistic function $\sigma(x) = 1/(1+e^{-x})$ normalizing raw Cross-Encoder logits into `(0, 1)`. |
| **SOTA** | State of the Art — highest verified score currently achieved on a benchmark suite (e.g., BEAM). |
| **SQL** | Structured Query Language — standard language used to query PostgreSQL tables, JSONB fields, and recursive CTEs. |
| **tanh** | Hyperbolic tangent function — smooth S-curve bounded in `(-1, 1)` used to saturate `entity_score`. |
| **TEI** | Text Embeddings Inference — Hugging Face serving runtime enabling batch size `128` Cross-Encoder reranking. |
| **TEMPR** | Temporal Entity Memory Priming Retrieval — Hindsight's four-strategy parallel recall architecture. |
| **TF-IDF** | Term Frequency–Inverse Document Frequency — classical lexical weighting baseline outperformed by BM25. |
| **UI** | User Interface — Hindsight's Control Plane web dashboard served on port `9999`. |
| **URL** | Uniform Resource Locator — web address pointing to an API endpoint (e.g., `base_url`) or reference resource. |
| **UTC** | Coordinated Universal Time — primary time standard for unambiguous timestamps (e.g., `02:00 UTC`). |
| **VLM** | Vision-Language Model — multimodal model configured via `HINDSIGHT_API_VLM_MODEL` for `text` + base64 `image` ingestion. |

---

## Key Takeaways

1. **Shift heavy work to write time.** Separating immutable `world`/`experience` facts from evidence-backed **Observations** (`proof_count` + exact quotes) and background-refreshed **Mental Models & Pages** lets agents read coherent beliefs in one database query instead of re-deriving them from raw transcripts.
2. **Use PostgreSQL + `pgvector` before adding exotic infra.** Hindsight proves that ACID transactions, HNSW (`ef_search` up to `1000`), pluggable BM25 (`pg_search` with CJK support), JSONB, and recursive CTEs carry production workloads cleanly — with **Memlake** available when you reach 100M+ memories.
3. **Evaluate Decision Models on your own reflection traffic.** `hs-decide-1-flash` (`$0.02/1M`, `167 ms` median) slashes consolidation calls by **~40%**, Page generation tokens by **~70%**, and `gemini-3.8-flash` total cost by **2.4×** — just verify the **`~3 pp` `reflect` caveat** on your chosen LLM before enabling it globally.

<p class="mfig-source-note"><span class="mfig-source-label">REFERENCES &amp; VERIFIED LINKS</span> <a href="https://arxiv.org/abs/2512.12818" target="_blank" rel="noopener noreferrer">Hindsight is 20/20: Building Agent Memory that Retains, Recalls, and Reflects</a> (<a href="https://arxiv.org/pdf/2512.12818" target="_blank" rel="noopener noreferrer">PDF</a>) · <a href="https://github.com/hindsightai/hindsight" target="_blank" rel="noopener noreferrer">hindsightai/hindsight (GitHub)</a> · <a href="https://github.com/hindsightai/hindsight/releases/tag/v1.3.3" target="_blank" rel="noopener noreferrer">Release v1.3.3</a> · <a href="https://github.com/hindsightai/hindsight/releases/tag/v1.0.0" target="_blank" rel="noopener noreferrer">Release v1.0.0</a> · <a href="https://hindsight.ai/" target="_blank" rel="noopener noreferrer">Hindsight AI</a> · <a href="https://hindsight.ai/oss/" target="_blank" rel="noopener noreferrer">Hindsight OSS Docs</a> · <a href="https://hindsight.ai/oss/developer/retain" target="_blank" rel="noopener noreferrer">Retain Docs</a> · <a href="https://hindsight.ai/oss/developer/retrieval" target="_blank" rel="noopener noreferrer">Recall / Retrieval Docs</a> · <a href="https://hindsight.ai/oss/developer/reflect" target="_blank" rel="noopener noreferrer">Reflect Docs</a> · <a href="https://hindsight.ai/oss/developer/observations" target="_blank" rel="noopener noreferrer">Observations Docs</a> · <a href="https://hindsight.ai/oss/developer/mental-models" target="_blank" rel="noopener noreferrer">Mental Models Docs</a> · <a href="https://hindsight.ai/oss/developer/pages" target="_blank" rel="noopener noreferrer">Knowledge Pages Docs</a> · <a href="https://hindsight.ai/oss/developer/decision-models" target="_blank" rel="noopener noreferrer">Decision Models Docs</a> · <a href="https://hindsight.ai/oss/developer/storage" target="_blank" rel="noopener noreferrer">Storage Docs</a> · <a href="https://hindsight.ai/oss/developer/rag-vs-hindsight" target="_blank" rel="noopener noreferrer">RAG vs Hindsight</a> · <a href="https://hindsight.ai/oss/developer/mcp-server" target="_blank" rel="noopener noreferrer">MCP Server Docs</a> · <a href="https://hindsight.ai/oss/blog/2026/03/23/agent-memory-benchmark" target="_blank" rel="noopener noreferrer">AMB Blog Post</a> · <a href="https://hindsight.ai/oss/blog/2026/04/02/beam-sota" target="_blank" rel="noopener noreferrer">BEAM SOTA Blog Post</a> · <a href="https://hindsight.ai/oss/blog/2026/11/03/hindsight-models" target="_blank" rel="noopener noreferrer">Hindsight Models Blog Post</a> · <a href="https://hindsight.ai/oss/blog/2026/12/14/happy-birthday-hindsight" target="_blank" rel="noopener noreferrer">Happy Birthday Hindsight</a> · <a href="https://hindsight.ai/blog/vectorize-is-now-hindsight-ai" target="_blank" rel="noopener noreferrer">Vectorize is now Hindsight AI</a> · <a href="https://benchmarks.hindsight.ai/" target="_blank" rel="noopener noreferrer">benchmarks.hindsight.ai</a> · <a href="https://github.com/hindsightai/agent-memory-benchmark" target="_blank" rel="noopener noreferrer">agent-memory-benchmark (GitHub)</a> · <a href="https://huggingface.co/hindsight-ai/hs-decide-1-flash" target="_blank" rel="noopener noreferrer">hs-decide-1-flash (HF)</a> · <a href="https://huggingface.co/hindsight-ai/hs-rerank-1" target="_blank" rel="noopener noreferrer">hs-rerank-1 (HF)</a> · <a href="https://huggingface.co/hindsight-ai/hs-embed-1" target="_blank" rel="noopener noreferrer">hs-embed-1 (HF)</a></p>
