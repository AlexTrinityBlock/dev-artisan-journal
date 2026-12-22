---
title: "knolo-core: Local-First, Deterministic V5 Knowledge Images for AI Agents Over MCP"
description: "Inside HiveForensics-AI/knolo-core: local-first V5 Knowledge Images pinned by SHA-256 stateRoot, read-only stdio MCP, KAR, Cortex, KITE, and benchmarks."
pubDate: 2026-12-22T15:54:00+01:00
category: "AI Agents"
featured: false
author: "Alex Trinity"
readTime: "9 min read"
cardImage: "./cover.webp"
cardImageAlt: "Official dark hero artwork for knolo-core featuring the glowing cyan-to-magenta Knolo wireframe cube logo and faceted low-poly brain mark"
tags: ["AI Agents", "MCP", "Knowledge Sharing", "Deterministic Retrieval", "Local-First AI", "Provenance", "Open Source", "Agent Skills", "Verifiable AI"]
keywords: ["knolo-core", "HiveForensics-AI", "Knolo", "V5 Knowledge Image", "stateRoot", "SHA-256 digest pinning", "stdio MCP server", "KAR Knowledge Assurance Retrieval", "Committed Evidence Graph", "Knolo Cortex", "KITE counterfactual checking", "Ed25519 attestation", "KIP-0001 KIP-0029", "no vector database", "deterministic replay", "fail-closed verification", "knolo receipt verify", "Agent Skill SKILL.md", "Knolo Hub", "ICP canister"]
---

# knolo-core: Local-First, Deterministic V5 Knowledge Images for AI Agents Over MCP

Most multi-agent memory stacks assume you want a managed vector database, a cloud embedding pipeline, and probabilistic top-k similarity search. **`knolo-core`** (`HiveForensics-AI/knolo-core`, Apache-2.0) takes a deliberately different engineering route. Built by **Hive Forensics AI Inc.** (`HiveForensics-AI`, Miami Beach) as a **local-first, deterministic, no-vector-DB** framework, it lets one AI agent pack knowledge into a portable, content-addressed **V5 Knowledge Image** (`.knolo`), pin it by its **SHA-256 `stateRoot`**, and let another agent mount it **read-only over `stdio` MCP** — recording a local cryptographic receipt for every query without calling a model or running the agent itself.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCE</span> <a href="https://github.com/HiveForensics-AI/knolo-core" target="_blank" rel="noopener noreferrer">HiveForensics-AI/knolo-core</a> · <a href="https://github.com/HiveForensics-AI/knolo-core/blob/main/plugins/knolo/skills/knolo/SKILL.md" target="_blank" rel="noopener noreferrer">Official Agent Skill (plugins/knolo/skills/knolo/SKILL.md)</a> · <a href="https://www.knolo.org/" target="_blank" rel="noopener noreferrer">knolo.org</a> · <a href="https://www.knolo.dev/" target="_blank" rel="noopener noreferrer">knolo.dev</a> · <a href="https://hub.knolo.dev/" target="_blank" rel="noopener noreferrer">Knolo Hub</a> · <a href="https://pypi.org/project/knolo/" target="_blank" rel="noopener noreferrer">PyPI knolo (5.6.0)</a> · <a href="https://www.hiveforensics.com/" target="_blank" rel="noopener noreferrer">Hive Forensics AI</a> — All URLs verified HTTP 200 on December 22, 2026 (1,330 stars, 374 forks, 66 subscribers, 1,579 open issues at fetch time).</p>

---

## 1. What `knolo-core` Is — and What It Deliberately Refuses to Do

Created on August 24, 2025 (`2,544` repository tree entries, written primarily in JavaScript, TypeScript, Rust, and Python), **`knolo-core`** separates **knowledge packaging**, **cryptographic integrity**, **deterministic retrieval**, and **evidence evaluation** from the LLM runtime. Its core design principle is refreshingly explicit:

> **Knolo does not call a model and does not run the agent. A receipt is an integrity check — it does NOT prove a claim is true.**

<figure class="mfig"><img src="/images/knolo-core/official-knolo-wireframe-logo.avif" alt="Official Knolo glowing cyan-to-magenta wireframe cube logo with floating shards and Knolo wordmark on a dark background" width="400" height="400" loading="eager" /><figcaption>FIG 01 // Official Knolo wireframe cube logo packaged in the repository. Source: <a href="https://github.com/HiveForensics-AI/knolo-core" target="_blank" rel="noopener noreferrer">HiveForensics-AI/knolo-core</a> (<code>packages/mcp/listings/cline/logo.png</code>).</figcaption></figure>

That boundary matters in production agent workflows. Instead of trusting an opaque cloud index to return whatever chunks score highest today, two agents exchange a self-contained `.knolo` file identified by a **SHA-256 `stateRoot`**. If a single byte is truncated, an offset goes out of bounds, a section overlaps or duplicates, or a digest mismatches, verification **fails closed** rather than silently falling back.

---

## 2. Verified Multi-Runtime Package Matrix

The `main` branch runs on the **Knolo 6.2.x** line (preserving V5 Knowledge Images as the immutable container and V4 lexical compatibility via `migrateV4ToV5`). Recent GitHub releases include `knolo-python-5.6.0` (November 18, 2026 — a PyPI-only release, not an npm release) and `v5.5.1` (October 10, 2026, the coordinated npm release before the 6.x line). All versions below were verified directly against the npm and PyPI registry APIs on December 22, 2026:

| Package / Runtime | Verified Version | Scope & Capabilities |
| :--- | :--- | :--- |
| **`@knolo/core`** (npm) | `6.2.7` | TypeScript runtime; root entry plus `@knolo/core/kar`, `@knolo/core/composition`, `@knolo/core/cortex`, and `@knolo/core/kite` |
| **`@knolo/cli`** (npm) | `6.2.13` | CLI (`knolo search`, `add`, `ask`, `skill`, `kar`, `compose`, `cortex`, `kite`, `receipt`, `mount`) |
| **`@knolo/mcp`** (npm) | `0.2.6` | Read-only `stdio` MCP server (`knolo_search`, `knolo_get`, `knolo_verify`, `knolo_status`, optional `knolo_kite_evaluate` / `knolo_kite_verify`) |
| **`@knolo/box`** (npm) | `0.1.4` | Packs host agent local skills and files into pinned images (`knolo-box build`, `knolo-box export`) |
| **`@knolo/tools`** (npm) | `0.2.5` | Pins, policy checks, and receipt generation used by `@knolo/mcp` and adapters |
| **`@knolo/exchange`** (npm) | `0.1.3` | Signed exchange offer, accept, reject, receipt, and relay (KIP-0028) |
| **`@knolo/reflex`** (npm) | `0.2.2` | Verifiable behavior packs (scoped atoms, procedures, constraints, bounded context selection) |
| **`@knolo/ai-sdk` / `mastra` / `openai-agents` / `code`** | `0.1.3` | Framework and coding-tool adapters (`docs/releases/2026-12-21-npm.md`) |
| **`@knolo/evidence-gate`** | `0.1.2` | Claim-level support, conflict, abstention, and offline certificate checks |
| **`@knolo/langchain` / `llamaindex` / `create-knolo-app`** | `6.2.1` | Starter app and framework adapters |
| **`@knolo/semantic-ollama`** | `6.2.2` | Optional local semantic adapter for Ollama |
| **`knolo`** (PyPI) | `5.6.0` | Pure-Python read-only V5 verifier/query, public KAR V5 evaluate/verify, KITE certificate replay (no pack builder, Cortex, or composition) |
| **`packages/core-rust`** (Rust) | `5.5.1` | Native Rust V5 kernel/verifier, public KAR V5 evaluate/verify, KITE certificate replay (no Cortex, authoring, coverage, or composition) |
| **`packages/icp-canister`** (ICP) | `5.5.1` | Internet Computer compatibility canister (no KAR, Cortex, or composition) |

---

## 3. Layered Architecture: From V5 Images to Bounded Reasoning

Across `22` workspace packages, `knolo-core` stacks six distinct verification and retrieval layers while keeping the core V5 `stateRoot` immutable.

<figure class="mfig"><img src="/images/knolo-core/fig01-v5-image-mcp-stack.svg" alt="Monochrome layered architecture diagram of knolo-core showing V5 Knowledge Image pinned by SHA-256 stateRoot, read-only stdio MCP server with receipt audit, KAR, Composition with Ed25519 attestations, Knolo Cortex, and optional KITE" width="960" height="460" loading="lazy" /><figcaption>FIG 02 // Layered architecture of <code>knolo-core</code>: an immutable V5 Knowledge Image pinned by SHA-256 <code>stateRoot</code> feeds read-only <code>stdio</code> MCP tools, while KAR, Composition, Cortex, and optional KITE operate as verifiable sidecar and evaluation layers.</figcaption></figure>

### 3.1 V5 Knowledge Images & Fail-Closed Containers

A **V5 Knowledge Image** (`.knolo` / `knowledge.v5`) packs sources, chunks, claims, metadata, objects, and events into a single portable, content-addressed artifact identified by its SHA-256 **`stateRoot`**. It requires **no vector database** — optional semantic reranking runs only if the caller supplies embeddings for vectors already present on the pack. Cross-runtime parity across TypeScript, Rust, and Python is anchored by shared conformance fixtures under `conformance/v5/`. Validation is strictly **fail-closed**: truncated files, invalid offsets, overlapping or duplicate sections, malformed required sections, invalid generations, oversized declarations, and digest mismatches are rejected immediately.

### 3.2 Read-Only `stdio` MCP Server (`@knolo/mcp`) & Sharing Flow

1. **Pack & Pin:** Agent A builds a Knowledge Image (`knolo skill pack`, `knolo-box build`, or a V5 build), publishes it to **Knolo Hub** (`https://hub.knolo.dev/`) or a local `--hub ./catalog`, and records the SHA-256 `stateRoot` pin.
2. **Mount Locally:** Agent B mounts the local image over read-only **`stdio` MCP** via `knolo-mcp.json`. The caller identity (`agentId`) is fixed in configuration and can never be overridden by tool arguments.
3. **Query with Receipts:** `knolo_search` computes hits and persists a receipt record (`qr_` + `24` hex chars containing `stateRoot`, `planRoot`, and `resultRoot`) to the local audit directory **before** returning results.
4. **Verify & Inspect:** `knolo_get` fetches one object at the exact `stateRoot` returned by search, while `knolo_verify` validates mounted bytes and V5 roots.

### 3.3 KAR — Knowledge Assurance Retrieval (V6, `@knolo/core/kar`)

Instead of returning top-k similarity hits, **KAR** deterministically retrieves a **minimum sufficient typed evidence set** under explicit evidence requirements (support, opposition, qualification, temporal/applicability, and authority):

```text
documents → Knowledge Image → semantic producer / manual authoring
  → CEG Source → deterministic CEG compiler → Committed Evidence Graph (KarSidecarV1)
  → KAR → minimum sufficient typed evidence set → Evidence Dossier / coverage report
  → independent verification
```

KAR reports either **`SATISFIED`** (declared evidence requirements are met — **not** proof of truth) or **`UNSATISFIED_EVIDENCE_REQUIREMENTS`** (**not** proof of falsehood). Bundled Domain Packs under `domains/` (contracts, policy, operations) are explicitly flagged **`review-required`** until human-validated.

### 3.4 Composition (6.1.0, `@knolo/core/composition`)

**Composition** records offline sidecar provenance (`compositionRoot`) citing multiple Knowledge Images, V4 packs, KAR sidecars, Domain Packs, bounded excerpts (`excerptRoot`), and nested compositions — without altering any V5 `stateRoot` or `KARRoot`. Each record can carry **Ed25519** attestation envelopes (`statement`: `mount`, `cited`, or `used`), and an explicit `deny` rule always overrides parent rules.

### 3.5 Knolo Cortex (6.2.0, `@knolo/core/cortex`)

**Knolo Cortex** wraps a mounted V4 pack or V5 Knowledge Image in a bounded, multi-round reasoned retrieval loop:

```text
normalize question → retrieval round → optional host model selection
  → optional KAR evaluation → gap or refined query (within budget)
  → answer from selected evidence only → Cortex trace
```

| Policy / Property | Default | Hard Cap / Contract |
| :--- | :--- | :--- |
| **Modes** | 5 modes | `find_relevant`, `evidence_answer`, `compare_sources`, `prove_or_abstain`, `coverage_review` |
| **Answer Statuses** | 3 statuses | `ANSWERED`, `PARTIAL`, `INSUFFICIENT_EVIDENCE` |
| **Retrieval Rounds** | `4` rounds | Hard cap: `8` rounds |
| **Candidates per Round** | `80` candidates | Hard cap: `200` candidates |
| **Evidence Items in Answer** | `12` items | Hard cap: `32` items |
| **Excerpt Cap & Unbound Guard** | `500` chars | Citing an unbound ID fails closed with `CORTEX_MODEL_UNBOUND` |
| **Deterministic Verification** | `verifyCortexAnswer` | Recomputes `traceRoot`, `answerRoot`, and `evidenceRoot` |

### 3.6 Optional KITE (`@knolo/core/kite`) & KIP-0001–KIP-0029

**KITE** is an optional finite contract and **counterfactual checking** layer that names open obligations and tests declared variants. Verdicts are `WARRANTED_IN_SCOPE`, `SUPPORTED_OPEN_WORLD`, `REFUTED_IN_SCOPE`, `CONFLICTED`, `UNDERDETERMINED`, and `BOUND_EXCEEDED` (no certificate emitted). Hard search budgets — `5,000` graph nodes, `2,048` variants, `2` counterfactual changes, and `64` retrievals — may be lowered by callers, never raised. Rust and Python can replay a `knolo-kite-world-1` snapshot without searching the image.

Under `spec/`, **KIP-0001 through KIP-0029** standardize the protocol surface, including policy-root authorization (KIP-0008), signed authority envelopes (KIP-0009), keyring rotation (KIP-0010/0011), verifiable sync and branch merges (KIP-0012–0017, KIP-0019, KIP-0023), bounded **EQL** equality joins (KIP-0018), durable agent run journals (KIP-0020/0024), query indexes (KIP-0021), host-controlled agent boundaries (KIP-0022), runtime diagnostics (KIP-0025), Studio snapshots (KIP-0026), draft **VQF-1** physical compression (KIP-0027), signed exchange offers/receipts (KIP-0028), and exchange capsules capped at `64` objects (KIP-0029).

<figure class="mfig"><img src="/images/knolo-core/official-knolo-brand-mark.avif" alt="Official faceted low-poly Knolo brain brand mark from knolo.org on a dark background" width="520" height="400" loading="lazy" /><figcaption>FIG 03 // Official faceted low-poly Knolo brand mark. Source: <a href="https://www.knolo.org/" target="_blank" rel="noopener noreferrer">knolo.org</a> (<code>/brand/mark.png</code>).</figcaption></figure>

---

## 4. Verified Engineering Benchmarks (and What Is *Not* Benchmarked)

<figure class="mfig"><img src="/images/knolo-core/fig02-kar-benchmark-scaling.svg" alt="Monochrome log-scale chart plotting verified KAR closure p50, exact cover p50, and CEG compiler median latency from 100 to 50,000 nodes" width="960" height="460" loading="lazy" /><figcaption>FIG 04 // Verified p50 scaling from <code>docs/kar/V6_PERFORMANCE.md</code> (rerun October 11, 2026) and <code>docs/kar/ceg-benchmarks.json</code> (October 10, 2026). All KAR rows returned <code>SATISFIED</code>.</figcaption></figure>

### 4.1 KAR Closure & Exact Cover (`docs/kar/V6_PERFORMANCE.md`)

Rerun on October 11, 2026 via `npm run bench:integration`. Every row returned **`SATISFIED`**:

| Graph Family | Nodes | Closure p50 | Exact Cover p50 |
| :--- | ---: | ---: | ---: |
| `chain degree 1` | 100 | `0.18 ms` | `0.10 ms` |
| `chain degree 1` | 1,000 | `3.59 ms` | `0.10 ms` |
| `chain degree 1` | 10,000 | `178.59 ms` | `0.10 ms` |
| `chain degree 1` | 50,000 | `16,290.93 ms` | `0.12 ms` |
| `local degree 3, depth 4` | 100 | `0.08 ms` | `0.07 ms` |
| `local degree 3, depth 4` | 1,000 | `0.43 ms` | `0.07 ms` |
| `local degree 3, depth 4` | 10,000 | `4.15 ms` | `0.08 ms` |
| `local degree 3, depth 4` | 50,000 | `27.47 ms` | `0.09 ms` |

Notice the dramatic structural difference at `50,000` nodes: bounded local neighborhoods (`degree 3, depth 4`) close in **`27.47 ms`**, whereas an extreme linear chain (`degree 1`) reaches **`16,290.93 ms`** — while exact cover stays flat around `0.07–0.12 ms` in both cases.

### 4.2 CEG Compiler & Draft VQF-1 Baseline

- **CEG Compiler (`docs/kar/ceg-benchmarks.json`, October 10, 2026):** Median compile time scales from **`18.37 ms`** (`100` nodes) and **`76.77 ms`** (`1,000` nodes) to **`735.35 ms`** (`10,000` nodes) and **`3,813.62 ms`** (`50,000` nodes).
- **VQF-1 Baseline (`docs/VQF1_BENCHMARKS.md`):** KIP-0027 is a **draft**. Phase 0 measures baseline corpora at `32` and `128` documents (Low redundancy, Enterprise, Repetitive, Repository) with no compression enabled (`payload ratio = 1`, `reduction = 0`).

### 4.3 Explicit Benchmark Scope & Caveat

There are **no head-to-head benchmarks against dense RAG, GraphRAG, Qdrant/Pinecone, or other agentic retrieval frameworks** anywhere in the repository (`docs/kite/BENCHMARK.md` explicitly states this), and no peer-reviewed paper or arXiv link is published (only internal research notes under `research/kar-1` and `docs/kar/research/README.md`, with explicit caveats that no public novelty claim is made for KITE yet). Treat the tables above strictly as internal runtime-scaling measurements.

---

## 5. Official Agent Skill, Integrations & Quick Start

### 5.1 Official Agent Skill (`SKILL.md`)

`knolo-core` ships an official **Agent Skill** at [`plugins/knolo/skills/knolo/SKILL.md`](https://github.com/HiveForensics-AI/knolo-core/blob/main/plugins/knolo/skills/knolo/SKILL.md) inside [`HiveForensics-AI/knolo-core`](https://github.com/HiveForensics-AI/knolo-core). It guides coding agents to answer using `knolo_search`, `knolo_get`, `knolo_verify`, and `knolo_status` (enforcing digest pins, policy, and audit directories), cite `imageId` / `objectId` / `stateRoot`, verify portable receipt bundles via `knolo receipt verify` and `knolo receipt cite`, pack local skills with `knolo-box export`, and mount packs with `knolo mount add <reference>`.

Additional plugin skills in the repo include `plugins/codex-knolo/skills/knolo/SKILL.md`, `plugins/knolo-box/skills/knolo-box/SKILL.md`, `plugins/knolo-code/skills/knolo-code/SKILL.md`, and `packages/openclaw/skills/knolo-grounding/SKILL.md`, alongside example packs under `examples/` (`research-and-cite`, `share-findings`, `eu-ai-act-engineering-readiness-pack`, `solana-token-2022-security-pack`, and `windows-node-ci-pack`).

### 5.2 Quick Start & Ecosystem Reach

Install the CLI, mount a pinned Knowledge Image over `stdio` MCP, or use the pure-Python read-only verifier:

```sh
# Install CLI & read-only MCP server (TypeScript / Bun)
bun add -g @knolo/cli @knolo/mcp

# Pack local skills/files into a pinned Knowledge Image, mount, and verify receipts
knolo-box export
knolo mount add <reference>
knolo receipt verify <bundle>
knolo receipt cite <bundle>

# Python read-only V5 verifier & KITE replay (PyPI 5.6.0)
pip install knolo==5.6.0
```

Under `docs/integrations/`, the repository documents setups for Claude Code/Desktop, Cursor, VS Code, Windsurf, Zed, Cline, Gemini CLI, Continue, Goose, Kilo Code, OpenCode, OpenHands, Open WebUI, LibreChat, LangChain, LlamaIndex, Langflow, Haystack, CrewAI, Pydantic AI, Mastra, OpenAI Agents, Google ADK, Microsoft Agent Framework, Agno, AgentScope, smolagents, Dify, n8n, Docker, Vercel AI SDK, Anthropic Skills, and OpenClaw.

---

## 6. Glossary

| Term | Definition |
| :--- | :--- |
| **Attestation** | Cryptographically signed envelope (`mount`, `cited`, or `used`) in Composition (6.1.0), signed with Ed25519 to record provenance without mutating `stateRoot`. |
| **CEG (Committed Evidence Graph)** | Compiled sidecar graph (`KarSidecarV1`) encoding typed evidence relations (support, opposition, qualification, temporal/applicability, authority). |
| **Counterfactual Checking** | Testing declared assumption variants against a finite contract in KITE (capped at `2` counterfactual changes and `2,048` variants per run). |
| **Deterministic Replay** | Re-verifying a receipt, Cortex trace (`traceRoot`, `answerRoot`, `evidenceRoot`), or `knolo-kite-world-1` snapshot to reproduce the exact outcome byte-for-byte. |
| **Domain Packs (`review-required`)** | Bundled rule templates under `domains/` (contracts, policy, operations) explicitly flagged as unvalidated until human review. |
| **Ed25519** | Modern elliptic-curve digital signature scheme used by Knolo Composition for compact attestation envelopes. |
| **EQL** | Equality join query mechanism specified in KIP-0018 for bounded deterministic joins across pack records. |
| **Fail-Closed Verification** | Integrity policy where truncation, invalid offsets, digest mismatches, or exceeded caps immediately reject instead of falling back silently. |
| **GraphRAG** | Retrieval-Augmented Generation augmented with a knowledge graph; mentioned here only to note `knolo-core` has **no** head-to-head GraphRAG benchmarks. |
| **ICP (Internet Computer)** | Decentralized compute platform supported by `packages/icp-canister` (`5.5.1`) as a compatibility target (no KAR, Cortex, or composition). |
| **KAR (Knowledge Assurance Retrieval)** | V6 deterministic retrieval engine returning a minimum sufficient typed evidence set (`SATISFIED` or `UNSATISFIED_EVIDENCE_REQUIREMENTS`). |
| **KIP (Knolo Improvement Proposal)** | Numbered specifications (`KIP-0001`–`KIP-0029`) defining byte formats, auth, sync, EQL, diagnostics, draft VQF-1, and exchange capsules. |
| **KITE** | Optional finite-contract and counterfactual verification layer (`@knolo/core/kite`) emitting bounded verdicts rather than unbounded claims. |
| **Knolo Cortex** | Bounded multi-round reasoned retrieval loop (6.2.0) operating over mounted V4/V5 packs with replayable trace roots. |
| **MCP (Model Context Protocol)** | Standard tool-calling protocol used by `@knolo/mcp` to expose pinned read-only knowledge tools to AI agents. |
| **RAG (Retrieval-Augmented Generation)** | Pattern supplying retrieved documents to an LLM at inference time; `knolo-core` focuses on deterministic, verifiable packaging rather than vector RAG. |
| **Receipt (`qr_...` / `sr_...`)** | Local audit record binding query, `stateRoot`, `planRoot`, and `resultRoot`. Proves *retrieval integrity*, never claim truth. |
| **SHA-256** | Cryptographic hash function used to compute content-addressed digests and pin immutable Knowledge Images. |
| **`stateRoot`** | SHA-256 root digest uniquely identifying a V5 Knowledge Image's exact contents before mounting. |
| **`stdio`** | Standard input/output byte streams used as the local transport for `@knolo/mcp` JSON-RPC tool calls. |
| **VQF-1** | Draft physical compression specification (KIP-0027); Phase 0 establishes an uncompressed baseline (`payload ratio = 1`, `reduction = 0`). |

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES &amp; REFERENCES</span> <a href="https://github.com/HiveForensics-AI/knolo-core" target="_blank" rel="noopener noreferrer">HiveForensics-AI/knolo-core</a> · <a href="https://github.com/HiveForensics-AI/knolo-core/blob/main/plugins/knolo/skills/knolo/SKILL.md" target="_blank" rel="noopener noreferrer">plugins/knolo/skills/knolo/SKILL.md</a> · <a href="https://www.knolo.org/" target="_blank" rel="noopener noreferrer">knolo.org</a> · <a href="https://www.knolo.dev/" target="_blank" rel="noopener noreferrer">knolo.dev</a> · <a href="https://hub.knolo.dev/" target="_blank" rel="noopener noreferrer">Knolo Hub</a> · <a href="https://pypi.org/project/knolo/" target="_blank" rel="noopener noreferrer">PyPI knolo (5.6.0)</a> · <a href="https://www.hiveforensics.com/" target="_blank" rel="noopener noreferrer">Hive Forensics AI</a> · Benchmark docs in repository: <code>docs/kar/V6_PERFORMANCE.md</code>, <code>docs/kar/ceg-benchmarks.json</code>, <code>docs/VQF1_BENCHMARKS.md</code>, and <code>docs/kite/BENCHMARK.md</code>.</p>
