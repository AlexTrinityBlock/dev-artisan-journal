---
title: "knolo-core Explained Simply: Packing Verified Offline Knowledge Bundles for AI Agents (No Vector DB)"
description: "Plain-language guide to knolo-core: pack SHA-256-pinned V5 knowledge images for AI agents to share over read-only MCP — no vector database, with walkthroughs and benchmarks."
pubDate: 2026-12-22T15:54:00+01:00
category: "AI Agents"
featured: false
author: "Alex Trinity"
readTime: "12 min read"
cardImage: "./cover.webp"
cardImageAlt: "Official dark hero artwork for knolo-core featuring the glowing cyan-to-magenta Knolo wireframe cube logo and faceted low-poly brain mark"
tags: ["AI Agents", "MCP", "Knowledge Sharing", "Deterministic Retrieval", "Local-First AI", "Provenance", "Open Source", "Agent Skills", "Verifiable AI"]
keywords: ["knolo-core", "HiveForensics-AI", "Knolo", "V5 Knowledge Image", "stateRoot", "SHA-256 digest pinning", "stdio MCP server", "KAR Knowledge Assurance Retrieval", "Committed Evidence Graph", "Knolo Cortex", "KITE counterfactual checking", "Ed25519 attestation", "KIP-0001 KIP-0029", "no vector database", "deterministic replay", "fail-closed verification", "knolo receipt verify", "Agent Skill SKILL.md", "Knolo Hub", "ICP canister"]
---

# knolo-core Explained Simply: Packing Verified Offline Knowledge Bundles for AI Agents (No Vector DB)

Imagine you have two AI assistants — or two engineers each using their own AI — that need to inspect the exact same batch of company policies, security audit records, or technical docs.

With the usual setup (**RAG + vector database**), you have to spin up a cloud vector DB, compute embeddings, and hope for the best. Worse, **the snippets you get back today may differ from what you get tomorrow**, and if someone quietly edits a single line in the source files, you probably will not notice.

**`knolo-core`** (`HiveForensics-AI/knolo-core`, Apache-2.0) solves this like a **read-only offline data bundle stamped with a tamper-evident seal (`.knolo`)** — think of a Docker image or a ZIP/ISO paired with a SHA-256 checksum. Built by **Hive Forensics AI Inc.** (`HiveForensics-AI`, Miami Beach), it lets Agent A pack files into a **V5 Knowledge Image** (`.knolo`), stamp a **SHA-256 fingerprint (`stateRoot`)** on the cover, and hand it to Agent B to open **read-only over local `stdio` MCP**. **Drop one character or flip one byte, and verification immediately refuses to open it.**

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCE</span> <a href="https://github.com/HiveForensics-AI/knolo-core" target="_blank" rel="noopener noreferrer">HiveForensics-AI/knolo-core</a> · <a href="https://github.com/HiveForensics-AI/knolo-core/blob/main/plugins/knolo/skills/knolo/SKILL.md" target="_blank" rel="noopener noreferrer">Official Agent Skill (plugins/knolo/skills/knolo/SKILL.md)</a> · <a href="https://www.knolo.org/" target="_blank" rel="noopener noreferrer">knolo.org</a> · <a href="https://www.knolo.dev/" target="_blank" rel="noopener noreferrer">knolo.dev</a> · <a href="https://hub.knolo.dev/" target="_blank" rel="noopener noreferrer">Knolo Hub</a> · <a href="https://pypi.org/project/knolo/" target="_blank" rel="noopener noreferrer">PyPI knolo (5.6.0)</a> · <a href="https://www.hiveforensics.com/" target="_blank" rel="noopener noreferrer">Hive Forensics AI</a> — All URLs verified HTTP 200 on December 22, 2026 (1,330 stars, 374 forks, 66 subscribers, 1,579 open issues at fetch time).</p>

---

## 1. The 30-Second Version: What It Does (and Refuses to Do)

Created on August 24, 2025 (`2,544` repository tree entries, written primarily in JavaScript, TypeScript, Rust, and Python), **`knolo-core`** keeps **data packaging, tamper checks, repeatable lookup, and evidence checking** completely separate from the LLM itself.

Its most important promise is refreshingly blunt:

> **Knolo does not call an LLM and does not run your AI agent. A receipt only proves "the file was not altered and these exact contents were queried" — it does NOT prove "what is written inside is actually true."**

<figure class="mfig"><img src="/images/knolo-core/official-knolo-wireframe-logo.avif" alt="Official Knolo glowing cyan-to-magenta wireframe cube logo with floating shards and Knolo wordmark on a dark background" width="400" height="400" loading="eager" /><figcaption>FIG 01 // Official Knolo wireframe cube logo packaged with the project. Source: <a href="https://github.com/HiveForensics-AI/knolo-core" target="_blank" rel="noopener noreferrer">HiveForensics-AI/knolo-core</a> (<code>packages/mcp/listings/cline/logo.png</code>).</figcaption></figure>

In plain English: if someone packs a wrong policy memo into a `.knolo` bundle, Knolo will faithfully guard that exact memo and prove nobody edited it after packing. It guarantees **integrity and repeatability**, not factual truth.

---

## 2. Two Concrete Examples: How You Actually Use It

### Walkthrough 1: Multi-Agent Security Audit Handoff *(Illustrative Scenario)*

> *Note: The workflow below is an **illustrative scenario** to make the concepts concrete. The CLI commands, config filenames, and MCP tool names are real commands verified from `knolo-core`; the audit handoff story itself is not an official case study.*

Imagine **Agent A** (investigation) just finished collecting security notes, error logs, and team rules, and needs to hand them off to **Agent B** (code reviewer) for a safe audit:

1. **Step 1 — Pack & Stamp (Agent A):**
   Agent A packs those files into a single portable **V5 Knowledge Image** (`.knolo`) using `knolo skill pack`, `knolo-box build`, or `knolo-box export`. Knolo computes a unique **SHA-256 fingerprint (`stateRoot`)** for the exact bytes inside — like sealing a shipping crate and printing its tamper-evident serial number on the outside.
2. **Step 2 — Share & Lock the Fingerprint (Handoff):**
   Agent A shares the `.knolo` file through the local filesystem, Git, or **Knolo Hub** (`https://hub.knolo.dev/`, or a local `--hub ./catalog`). Agent B writes the expected `stateRoot` pin into `knolo-mcp.json`. **What if someone changes a single comma or truncates the file in transit?** Because the SHA-256 fingerprint no longer matches, verification **fails closed** — it stops with an error immediately instead of silently feeding bad data to the AI.
3. **Step 3 — Read-Only Query & Receipt (Agent B):**
   Agent B mounts the bundle over local, read-only **`stdio` MCP** (its `agentId` is locked in `knolo-mcp.json` and cannot be spoofed by tool arguments). When Agent B calls `knolo_search`, Knolo writes a local **query receipt** (`qr_` + `24` hex chars recording `stateRoot`, `planRoot`, and `resultRoot`) to the audit folder **before** returning results. Agent B then fetches exact objects with `knolo_get` and checks mounted integrity with `knolo_verify`. Later, a human auditor can run:
   ```sh
   knolo receipt verify <bundle>
   knolo receipt cite <bundle>
   ```
   to confirm that the lookup genuinely ran against the pinned bundle and was not altered after the fact.

### Walkthrough 2: Why Not Just Use a Vector Database? (Side-by-Side Comparison)

| Question | Traditional Vector DB + RAG | `knolo-core` Offline Knowledge Bundle |
| :--- | :--- | :--- |
| **Setup & hosting cost** | Needs a vector DB service, indexing pipeline, and embedding API calls | Single `.knolo` file on disk; **no vector DB** required |
| **Offline / air-gapped handoff** | Hard — usually depends on live network access to the DB | Easy — copy one file via disk, Git, or a local `--hub ./catalog` |
| **Tamper-evident check** | Rarely built in; silently updating a doc changes future answers | Built in — pinned by SHA-256 `stateRoot`; even 1 changed byte fails closed |
| **Same query = same result?** | Often **no** (approximate similarity & shifting index scores) | **Yes** — deterministic retrieval plus replayable local receipts |
| **Calls an LLM inside?** | Often paired with cloud embedding/rerank models | **No** — never calls an LLM or runs an agent itself |
| **Best-fit use case** | Fuzzy semantic search over huge, constantly changing live corpora | Audit handoffs, compliance packs, versioned engineering docs, reproducible agent sharing |

---

## 3. Jargon Translator: Every Key Concept in Plain English

Before diving into the engineering reference below, here is what each piece of `knolo-core` actually means in everyday developer terms:

| Term / Layer | In Plain English… | Technical Role |
| :--- | :--- | :--- |
| **V5 Knowledge Image** (`.knolo`) | A **read-only ZIP/ISO for AI agents** — packs docs, chunks, claims, and metadata into one portable file. | Immutable, content-addressed container (`knowledge.v5`); optional semantic reranking only if caller supplies embeddings for existing pack vectors. |
| **`stateRoot`** | The **tamper-evident fingerprint** printed on the outside of the bundle. | SHA-256 root digest uniquely identifying every byte inside a V5 Knowledge Image before mounting. |
| **`fail-closed`** | **"Lock the door on any error"** — refuse to open rather than guess or silently fall back. | Immediately rejects truncated files, bad offsets, overlapping/duplicate sections, invalid generations, oversized declarations, or digest mismatches. |
| **`stdio` MCP** | A **local read-only chat pipe** between your AI client and the bundle on your own machine. | `@knolo/mcp` JSON-RPC server over standard input/output exposing `knolo_search`, `knolo_get`, `knolo_verify`, and `knolo_status` (plus optional KITE tools). |
| **KAR** | **Retrieval with an evidence checklist** — instead of "top 5 similar paragraphs," it checks whether you have support, counter-evidence, rules, and authority. | V6 deterministic retrieval (`@knolo/core/kar`) returning the minimum sufficient typed evidence set (`SATISFIED` or `UNSATISFIED_EVIDENCE_REQUIREMENTS`). |
| **CEG** | The **evidence relationship map** showing which claim supports, contradicts, or limits another claim. | Committed Evidence Graph (`KarSidecarV1`), compiled deterministically from `CEG Source`. |
| **Cortex** | A **bounded multi-round lookup helper** that reads a bundle step by step without wandering off. | `@knolo/core/cortex` (6.2.0) loop with hard caps on rounds, candidates, evidence items, and excerpt length, plus replayable trace roots. |
| **KITE** | A **"what if this evidence were missing?" stress test** for bounded assumptions. | Optional finite-contract & counterfactual checker (`@knolo/core/kite`) testing up to `2` changes and `2,048` variants; emits bounded verdicts. |
| **`Ed25519` attestation envelope** | A **digital wax-seal signature** recording "I mounted / cited / used this bundle" without modifying the bundle itself. | Compact cryptographic signature envelope (`mount`, `cited`, `used`) attached in Composition (`6.1.0`) sidecars. |
| **`KIP` specs (`KIP-0001`–`0029`)** | **Numbered rulebooks / feature proposals** (like Python PEPs or RFCs) defining how each feature works on disk and over the wire. | Formal specifications under `spec/` covering auth, sync, joins, diagnostics, draft compression, and exchange capsules. |

---

## 4. Visual Architecture & Advanced Technical Reference

Everything below preserves the complete, verified technical specs, package versions, and official benchmarks from the repository for engineers who want to evaluate or integrate `knolo-core`.

<figure class="mfig"><img src="/images/knolo-core/fig01-v5-image-mcp-stack.svg" alt="Monochrome layered architecture diagram of knolo-core showing V5 Knowledge Image pinned by SHA-256 stateRoot, read-only stdio MCP server with receipt audit, KAR, Composition with Ed25519 attestations, Knolo Cortex, and optional KITE" width="960" height="460" loading="lazy" /><figcaption>FIG 02 // How the layers stack: at the bottom sits the locked V5 bundle (<code>stateRoot</code>); above it, read-only <code>stdio</code> MCP handles queries and receipts, while KAR, Composition, Cortex, and optional KITE add evidence checks without altering the bundle.</figcaption></figure>

### 4.1 Verified Multi-Runtime Package Matrix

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

### 4.2 Container Parity, KAR, Composition, Cortex, KITE & KIP Specs

- **V5 parity (`conformance/v5/`):** TypeScript, Rust, and Python verify the exact same V5 conformance fixtures.
- **KAR pipeline (`@knolo/core/kar`):**
  ```text
  documents → Knowledge Image → semantic producer / manual authoring
    → CEG Source → deterministic CEG compiler → Committed Evidence Graph (KarSidecarV1)
    → KAR → minimum sufficient typed evidence set → Evidence Dossier / coverage report
    → independent verification
  ```
  `SATISFIED` means declared evidence requirements are met (**not** proof of truth); `UNSATISFIED_EVIDENCE_REQUIREMENTS` means requirements are not met (**not** proof of falsehood). Bundled Domain Packs under `domains/` (contracts, policy, operations) are flagged **`review-required`** until human-validated.
- **Composition (`6.1.0`, `@knolo/core/composition`):** Records offline sidecar provenance (`compositionRoot`) referencing multiple Knowledge Images, V4 packs, KAR sidecars, Domain Packs, bounded excerpts (`excerptRoot`), and nested compositions without mutating any V5 `stateRoot` or `KARRoot`. Explicit `deny` rules always override parent rules.
- **Knolo Cortex (`6.2.0`, `@knolo/core/cortex`):**
  ```text
  normalize question → retrieval round → optional host model selection
    → optional KAR evaluation → gap or refined query (within budget)
    → answer from selected evidence only → Cortex trace
  ```

| Cortex Policy / Property | Default | Hard Cap / Contract |
| :--- | :--- | :--- |
| **Modes** | 5 modes | `find_relevant`, `evidence_answer`, `compare_sources`, `prove_or_abstain`, `coverage_review` |
| **Answer Statuses** | 3 statuses | `ANSWERED`, `PARTIAL`, `INSUFFICIENT_EVIDENCE` |
| **Retrieval Rounds** | `4` rounds | Hard cap: `8` rounds |
| **Candidates per Round** | `80` candidates | Hard cap: `200` candidates |
| **Evidence Items in Answer** | `12` items | Hard cap: `32` items |
| **Excerpt Cap & Unbound Guard** | `500` chars | Citing an unbound ID fails closed with `CORTEX_MODEL_UNBOUND` |
| **Deterministic Verification** | `verifyCortexAnswer` | Recomputes `traceRoot`, `answerRoot`, and `evidenceRoot` |

- **KITE (`@knolo/core/kite`):** Verdicts are `WARRANTED_IN_SCOPE`, `SUPPORTED_OPEN_WORLD`, `REFUTED_IN_SCOPE`, `CONFLICTED`, `UNDERDETERMINED`, and `BOUND_EXCEEDED` (no certificate emitted). Hard caps — `5,000` graph nodes, `2,048` variants, `2` counterfactual changes, and `64` retrievals — may be lowered by callers, never raised. Rust and Python can replay a `knolo-kite-world-1` snapshot without searching the image.
- **Protocol specs (`spec/KIP-0001`–`KIP-0029`):** Policy-root authorization (KIP-0008), signed authority envelopes (KIP-0009), keyring rotation (KIP-0010/0011), verifiable sync and branch merges (KIP-0012–0017, KIP-0019, KIP-0023), bounded **EQL** equality joins (KIP-0018), durable agent run journals (KIP-0020/0024), query indexes (KIP-0021), host-controlled agent boundaries (KIP-0022), runtime diagnostics (KIP-0025), Studio snapshots (KIP-0026), draft **VQF-1** physical compression (KIP-0027), signed exchange offers/receipts (KIP-0028), and exchange capsules capped at `64` objects (KIP-0029).

<figure class="mfig"><img src="/images/knolo-core/official-knolo-brand-mark.avif" alt="Official faceted low-poly Knolo brain brand mark from knolo.org on a dark background" width="520" height="400" loading="lazy" /><figcaption>FIG 03 // Official faceted low-poly Knolo brand mark. Source: <a href="https://www.knolo.org/" target="_blank" rel="noopener noreferrer">knolo.org</a> (<code>/brand/mark.png</code>).</figcaption></figure>

---

## 5. Official Engineering Benchmarks (and What Is *Not* Tested)

<figure class="mfig"><img src="/images/knolo-core/fig02-kar-benchmark-scaling.svg" alt="Monochrome log-scale chart plotting verified KAR closure p50, exact cover p50, and CEG compiler median latency from 100 to 50,000 nodes" width="960" height="460" loading="lazy" /><figcaption>FIG 04 // Official scaling measurements from <code>docs/kar/V6_PERFORMANCE.md</code> (rerun October 11, 2026) and <code>docs/kar/ceg-benchmarks.json</code> (October 10, 2026). Every KAR row returned <code>SATISFIED</code>.</figcaption></figure>

### 5.1 KAR Closure & Exact Cover (`docs/kar/V6_PERFORMANCE.md`)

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

What does this mean in plain terms? At `50,000` nodes, a typical branched local graph (`degree 3, depth 4`) finishes in **`27.47 ms`**, while a worst-case 50,000-step straight line (`chain degree 1`) jumps to **`16,290.93 ms`** — yet selecting the exact cover stays flat around **`0.07–0.12 ms`** in both shapes.

### 5.2 CEG Compiler, Draft VQF-1 & Honest Scope Caveat

- **CEG Compiler (`docs/kar/ceg-benchmarks.json`, October 10, 2026):** Median compile time scales from **`18.37 ms`** (`100` nodes) and **`76.77 ms`** (`1,000` nodes) to **`735.35 ms`** (`10,000` nodes) and **`3,813.62 ms`** (`50,000` nodes).
- **VQF-1 Baseline (`docs/VQF1_BENCHMARKS.md`):** KIP-0027 is still a **draft**. Phase 0 measures baseline corpora at `32` and `128` documents (Low redundancy, Enterprise, Repetitive, Repository) with no compression enabled (`payload ratio = 1`, `reduction = 0`).
- **Important limitation:** There are **no head-to-head benchmarks against dense RAG, GraphRAG, Qdrant/Pinecone, or other agentic retrieval frameworks** anywhere in the repository (`docs/kite/BENCHMARK.md` explicitly states this), and no peer-reviewed paper or arXiv link is published (only internal research notes under `research/kar-1` and `docs/kar/research/README.md`, with explicit caveats that no public novelty claim is made for KITE yet). Treat the numbers above strictly as internal runtime-scaling measurements.

---

## 6. Official Agent Skill, Quick Start & Integrations

`knolo-core` ships an official **Agent Skill** at [`plugins/knolo/skills/knolo/SKILL.md`](https://github.com/HiveForensics-AI/knolo-core/blob/main/plugins/knolo/skills/knolo/SKILL.md) inside [`HiveForensics-AI/knolo-core`](https://github.com/HiveForensics-AI/knolo-core). It teaches coding agents to answer using `knolo_search`, `knolo_get`, `knolo_verify`, and `knolo_status`, cite `imageId` / `objectId` / `stateRoot`, verify receipts via `knolo receipt verify` and `knolo receipt cite`, pack local skills with `knolo-box export`, and mount packs with `knolo mount add <reference>`.

Additional plugin skills include `plugins/codex-knolo/skills/knolo/SKILL.md`, `plugins/knolo-box/skills/knolo-box/SKILL.md`, `plugins/knolo-code/skills/knolo-code/SKILL.md`, and `packages/openclaw/skills/knolo-grounding/SKILL.md`, alongside example packs under `examples/` (`research-and-cite`, `share-findings`, `eu-ai-act-engineering-readiness-pack`, `solana-token-2022-security-pack`, and `windows-node-ci-pack`).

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

## 7. Plain-Language Glossary

| Term | Plain-Language Meaning |
| :--- | :--- |
| **Attestation** | A signed wax-seal note (`mount`, `cited`, or `used`) proving who touched a bundle, without changing the bundle itself. |
| **CEG (Committed Evidence Graph)** | The compiled relationship map (`KarSidecarV1`) showing which pieces of evidence support, oppose, or qualify a claim. |
| **Counterfactual Checking** | Asking "what if this assumption or evidence were missing?" inside KITE (capped at `2` changes and `2,048` variants). |
| **Deterministic Replay** | Re-running a check on a receipt, Cortex trace (`traceRoot`, `answerRoot`, `evidenceRoot`), or `knolo-kite-world-1` snapshot to get the exact same byte-for-byte result. |
| **Domain Packs (`review-required`)** | Starter rule templates under `domains/` (contracts, policy, operations) that still need human review before production trust. |
| **Ed25519** | A fast, modern digital-signature algorithm used to sign Knolo Composition attestation envelopes. |
| **EQL** | A bounded exact-match join query format (KIP-0018) for linking records across packs deterministically. |
| **Fail-Closed Verification** | If anything looks corrupted, truncated, mismatched, or over budget, stop with an error instead of guessing or silently continuing. |
| **GraphRAG** | RAG paired with a knowledge graph; mentioned only to clarify that `knolo-core` has **no** head-to-head GraphRAG benchmarks. |
| **ICP (Internet Computer)** | A decentralized compute platform supported as a compatibility target by `packages/icp-canister` (`5.5.1`). |
| **KAR (Knowledge Assurance Retrieval)** | Retrieval with an evidence checklist — finds the smallest set of evidence needed to meet declared rules (`SATISFIED` or `UNSATISFIED_EVIDENCE_REQUIREMENTS`). |
| **KIP (Knolo Improvement Proposal)** | Numbered spec documents (`KIP-0001`–`KIP-0029`) describing file formats, auth, sync, joins, diagnostics, compression drafts, and exchange rules. |
| **KITE** | Optional finite-contract and counterfactual test layer (`@knolo/core/kite`) that returns bounded verdicts rather than open-ended claims. |
| **Knolo Cortex** | A bounded multi-round lookup helper (`6.2.0`) that inspects a mounted bundle step by step with replayable trace roots. |
| **MCP (Model Context Protocol)** | Standard tool-calling protocol letting AI assistants connect safely to local read-only `@knolo/mcp` tools. |
| **RAG (Retrieval-Augmented Generation)** | Feeding retrieved documents into an LLM prompt; `knolo-core` focuses on verifiable offline bundles rather than vector-DB RAG. |
| **Receipt (`qr_...` / `sr_...`)** | A local audit slip tying a query to `stateRoot`, `planRoot`, and `resultRoot`. Proves *the lookup wasn't tampered with*, not that the text is true. |
| **SHA-256** | Standard cryptographic fingerprint algorithm used to seal immutable Knowledge Images. |
| **`stateRoot`** | The unique SHA-256 cover fingerprint identifying every exact byte inside a V5 Knowledge Image. |
| **`stdio`** | Standard input/output pipe used to run `@knolo/mcp` locally without opening a network port. |
| **VQF-1** | Draft compression spec (KIP-0027); Phase 0 only records an uncompressed baseline (`payload ratio = 1`, `reduction = 0`). |

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES &amp; REFERENCES</span> <a href="https://github.com/HiveForensics-AI/knolo-core" target="_blank" rel="noopener noreferrer">HiveForensics-AI/knolo-core</a> · <a href="https://github.com/HiveForensics-AI/knolo-core/blob/main/plugins/knolo/skills/knolo/SKILL.md" target="_blank" rel="noopener noreferrer">plugins/knolo/skills/knolo/SKILL.md</a> · <a href="https://www.knolo.org/" target="_blank" rel="noopener noreferrer">knolo.org</a> · <a href="https://www.knolo.dev/" target="_blank" rel="noopener noreferrer">knolo.dev</a> · <a href="https://hub.knolo.dev/" target="_blank" rel="noopener noreferrer">Knolo Hub</a> · <a href="https://pypi.org/project/knolo/" target="_blank" rel="noopener noreferrer">PyPI knolo (5.6.0)</a> · <a href="https://www.hiveforensics.com/" target="_blank" rel="noopener noreferrer">Hive Forensics AI</a> · Benchmark docs in repository: <code>docs/kar/V6_PERFORMANCE.md</code>, <code>docs/kar/ceg-benchmarks.json</code>, <code>docs/VQF1_BENCHMARKS.md</code>, and <code>docs/kite/BENCHMARK.md</code>.</p>
