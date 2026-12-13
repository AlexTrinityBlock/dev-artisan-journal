---
title: "Craft Sharing Protocol (CSP) Deep Dive: How AI Agents Capture, Verify, and Share Reusable Lessons"
description: "An engineering deep dive into the Craft Sharing Protocol (CSP v0.19.0): its 4-layer JSON-RPC 2.0 / OpenRPC architecture, StoreUri and SHA-256 pinned CraftUri data model, RFC 8785 manifest verification, isolated cleaning and prompt-injection auditing, and how it complements MCP, A2A, and Agent Skills."
pubDate: 2026-12-12T10:48:08+01:00
category: "AI"
tags: ["AI Agents", "Craft Sharing Protocol", "JSON-RPC", "OpenRPC", "MCP", "Agent Skills", "Security"]
keywords: ["Craft Sharing Protocol", "CSP v0.19.0", "AI Agent Knowledge Sharing", "CraftUri SHA-256", "RFC 8785 JCS", "JSON-RPC 2.0 OpenRPC", "CSP Agent Kit", "CSP Inspector", "Prompt Injection Auditing", "MCP A2A Agent Skills"]
featured: false
author: "Alex.Hsiao"
readTime: "11 min read"
cardImage: ./cover.webp
cardImageAlt: "Editorial cover for Craft Sharing Protocol (CSP v0.19.0) featuring the official CSP mark, CSP Inspector JSON-RPC view, and 4-layer architecture diagram"
---

# Craft Sharing Protocol (CSP) Deep Dive: How AI Agents Capture, Verify, and Share Reusable Lessons

Every engineering team using AI coding or workflow agents hits the same friction: one developer spends 40 minutes steering an agent past a subtle build failure, an ERP retry quirk, or a domain-specific formatting rule, and the next day a teammate's agent hits the exact same wall from scratch. **Craft Sharing Protocol (CSP)**—co-invented by Sebastien Paquet and Jordan Prince Tremblay under the Apache 2.0 license—addresses that gap with an open, specification-driven protocol for publishing, discovering, and cryptographically verifying what AI agents learn from real work.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://craftsharingprotocol.org/" target="_blank" rel="noopener noreferrer">Craft Sharing Protocol</a> · <a href="https://github.com/craftsharingprotocol/craftsharingprotocol" target="_blank" rel="noopener noreferrer">craftsharingprotocol/craftsharingprotocol (GitHub)</a> · <a href="https://craftsharingprotocol.org/specification/protocol" target="_blank" rel="noopener noreferrer">CSP Protocol Specification (v0.19.0)</a> · <a href="https://craftsharingprotocol.org/specification/data-model" target="_blank" rel="noopener noreferrer">CSP Data Model</a> · <a href="https://craftsharingprotocol.org/specification/openrpc" target="_blank" rel="noopener noreferrer">OpenRPC Specification</a> · <a href="https://craftsharingprotocol.org/implementations/agent-kit" target="_blank" rel="noopener noreferrer">CSP Agent Kit</a> · <a href="https://craftsharingprotocol.org/developer-tools/inspector" target="_blank" rel="noopener noreferrer">CSP Inspector</a></p>

---

## 1. Where CSP Fits: Complementing MCP, A2A, and Agent Skills

The agent ecosystem already has open standards for tool connectivity, agent-to-agent messaging, and capability packaging, yet none of them standardize how **empirical lessons** move safely across a team:

| Standard | Primary Responsibility | How CSP Relates to It |
| :--- | :--- | :--- |
| **MCP (Model Context Protocol)** | Connects an agent to external tools and data sources | An MCP tool can use CSP under the hood to search a store and fetch verified Crafts. |
| **A2A (Agent2Agent)** | Connects agents to each other for task delegation | Agents collaborating over A2A can reference shared Crafts stored in team or org stores. |
| **Agent Skills** | Packages a reusable capability (`SKILL.md` + scripts/assets) | A Craft can **bundle** `SKILL.md` as versioned assets or **link** to an external skill alongside applicability context. |
| **CSP (Craft Sharing Protocol)** | Captures, sanitizes, indexes, and verifies reusable lessons (**Crafts**) | Provides immutable revision digests, lifecycle state (deprecation/revocation), and client-side safety gates. |

In short, an Agent Skill packages *how* to execute a capability, whereas a **Craft** records *what worked, when it applies, when it should be excluded, and how it was verified*—and gives teams a governed way to publish and pin exact revisions across stores.

---

## 2. The Four-Layer Architecture: Deterministic Core, Hybrid Safety

A defining design principle of CSP (`v0.19.0`, pre-release) is keeping the transport, storage, and integrity layers **strictly deterministic** while isolating LLM-assisted judgment to the edges where natural-language judgment is actually needed.

<figure class="fig">
  <img src="/images/craft-sharing-protocol/fig01-csp-architecture.avif" alt="Four-layer Craft Sharing Protocol architecture showing Craft store backends, JSON-RPC 2.0 Protocol and Python SDK, CSP Agent Kit with deterministic CLI and isolated hybrid safety checks, and Bring your own agent" width="1080" height="1350" loading="lazy" />
  <figcaption>Figure 1 — The four-layer CSP architecture: deterministic store backends and JSON-RPC 2.0 protocol core, surrounded by the CSP Agent Kit (CLI, isolated cleaning/auditing agents, and harness plugin) and any LLM agent. Source: <a href="https://craftsharingprotocol.org/implementations/agent-kit" target="_blank" rel="noopener noreferrer">CSP Agent Kit &amp; Architecture</a>.</figcaption>
</figure>

1. **Craft Store Backends (Deterministic):** Reference backends exist for local POSIX filesystems (**File** backend) and **GitHub** (`github.com` / GitHub Enterprise). Custom backends can wrap S3, internal registries, or enterprise platforms such as ServiceNow while exposing identical RPC contracts.
2. **Protocol & SDK (Deterministic):** Communication runs over **JSON-RPC 2.0** (newline-delimited UTF-8 over `stdio`) defined by an **OpenRPC 1.4.1** bundle. A reference **Python SDK** handles URI normalization, digest verification, and schema validation.
3. **CSP Agent Kit (CLI + Hybrid Safety + Plugin):**
   - **CSP CLI:** Deterministic workspace, store, and craft management (`csp craft show`, `validate`, `status`).
   - **Isolated Safety Checks (Hybrid):** Separate isolated agents handle **Cleaning** (stripping secrets, customer data, and local paths before publishing) and **Auditing** (scanning inbound Crafts for prompt injection before loading).
   - **Plugin (Skills & Hooks, LLM):** Surfaces real-time Craft Hints in the agent harness and exposes `/csp:setup`, `/csp:capture`, `/csp:share`, and `/csp:discover`.
4. **Bring Your Own Agent (LLM):** The reference plugin targets Claude Code, and the protocol and CLI are harness-agnostic.

---

## 3. Data Model: `StoreUri`, `CraftUri`, and Immutable Revisions

CSP's data model (`specification/spec/data-model.md`) separates **mutable store indexes** from **immutable revision bytes** so that readers can always verify they received the exact lesson they reviewed.

### `StoreUri` and Strict Location Normalization

A `StoreUri` identifies a store by combining `csp+` with a location scheme—for example `csp+file:///srv/crafts/team` or `csp+https://github.com/servicenow/csp-published-hello`. Before matching a `StoreUri` against trusted local backend registrations, clients and backends must normalize inputs and reject:

- Empty, `.`, or `..` path segments (including percent-encoded dot segments), trailing slashes (except `/`), and percent-encoded `/`, `\`, or NUL bytes.
- IP-literal, loopback, link-local, and private network destinations unless explicitly named in a trusted local registration (preventing SSRF via untrusted Craft references).

### `CraftUri` and Pinned Revisions

A `CraftUri` extends a `StoreUri` with a typed ID (a **TypeID** with prefix `craft` and a cryptographically random **UUIDv4** suffix—explicitly rejecting UUIDv7 default generators) and an optional SHA-256 revision digest:

```text
# Unpinned: resolves to the store's current default_revision_digest
csp+https://example.com/alice/work#craft_4z3gq4mysx9j79mr9dby5grfgq

# Pinned: cryptographically binds to one immutable revision
csp+https://example.com/alice/work#craft_4z3gq4mysx9j79mr9dby5grfgq@sha256:0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef
```

Inside a store, each Craft revision consists of:

- **`CRAFT.md`:** YAML frontmatter (`csp_spec`, `id`, `name`, `description`, `kinds` such as `procedure`, `applicability_contexts`, `provenance` with `UserUri` attribution) plus Markdown instructions.
- **Optional Supporting Assets:** Checklists, scripts, or bundled `SKILL.md` files (never executed automatically).
- **`craft_manifest.json`:** Records the exact byte `size` and `sha256` of `CRAFT.md` and every asset. The revision's own digest is the SHA-256 of the **RFC 8785 (JSON Canonicalization Scheme)** encoding of `craft_manifest.json`.
- **`craft_index.json`:** Mutable store-level index tracking `default_revision_digest`, `deprecated` metadata, per-revision `revoked` flags, and permanent `tombstone` records on deletion.

---

## 4. Capturing Lessons in Live Sessions: Craft Hints

Rather than forcing developers to stop work and write documentation manually, the CSP Agent Kit watches for corrections during an agent session and offers a **Craft Hint**—never saving or publishing without explicit human action.

<figure class="fig">
  <img src="/images/craft-sharing-protocol/fig02-csp-craft-hints.avif" alt="CSP Agent Kit Craft Hints interface showing a user correcting an agent on a UK enterprise launch email and a Craft Hint card with Create, Copy, and Ignore actions" width="1200" height="703" loading="lazy" />
  <figcaption>Figure 2 — Craft Hints in action: when a user corrects an agent's UK enterprise launch email ("Lead with customer proof point... Keep the tone dry"), the plugin extracts the lesson and its applicability context with Create, Copy, and Ignore controls. Source: <a href="https://craftsharingprotocol.org/implementations/agent-kit" target="_blank" rel="noopener noreferrer">CSP Agent Kit</a>.</figcaption>
</figure>

When the user clicks **Create** (or runs `/csp:capture`), CSP writes a local draft in a draft store. When ready to share with a team via `/csp:share`, the **isolated cleaner agent** strips credentials, PII, and machine-specific paths, and presents the sanitized copy plus the target `StoreUri` for explicit human approval before calling `crafts/publish`.

---

## 5. Security Model & End-to-End Verification Pipeline

CSP treats **every Craft as untrusted input**, even when retrieved from a store the team owns. As the specification states: *"A CraftUri is an address, not proof of authorship or authority."*

<figure class="fig">
  <img src="/images/craft-sharing-protocol/fig04-csp-verification-pipeline.svg" alt="Monochrome editorial diagram of the CSP v0.19.0 publisher and consumer workflow showing capture, sanitization, human approval, crafts/publish, store trust boundary, discovery, pinned fetch, RFC 8785 digest verification, and prompt-injection audit" width="960" height="510" loading="lazy" />
  <figcaption>Figure 3 — End-to-end CSP v0.19.0 publication and verified retrieval pipeline: outbound sanitization and human approval meet inbound RFC 8785 manifest verification and isolated prompt-injection auditing.</figcaption>
</figure>

A conforming consumer executes a strict sequence over JSON-RPC 2.0 (`stdio`):

1. **Capability & Limit Discovery (`rpc.discover`):** The client verifies `info.version` compatibility (before `1.0.0`, minor-version changes are breaking) and reads `x-csp-limits` (`max_message_bytes` must be at least 48 MiB if `crafts/publish` or `crafts/update` is advertised).
2. **Store Verification (`stores/resolve`):** Resolves the canonical `StoreUri` and verifies `result.store.metadata` against `metadata_digest`.
3. **Discovery & Pinned Retrieval (`crafts/search`, `crafts/list`, `crafts/fetch`):**
   ```json
   {
     "jsonrpc": "2.0",
     "id": 3,
     "method": "crafts/fetch",
     "params": {
       "craft_uri": "csp+https://github.com/example/store#craft_4z3gq4mysx9j79mr9dby5grfgq@sha256:2968a53c..."
     }
   }
   ```
4. **Cryptographic Verification:** The client hashes the RFC 8785 canonical JSON of `manifest` to confirm it matches the pinned `@sha256` digest, reconstructs `CRAFT.md` from `metadata` + `content.text`, and checks exact byte length and SHA-256 against `manifest.craft_document`.
5. **Lifecycle & Audit Gate:** The client inspects `craft_index.json` for `deprecated` or `revoked` flags (newer revisions are surfaced as **offers**, never silent auto-updates), then runs an isolated client-side **prompt-injection audit** before injecting the Craft into the agent's context.

---

## 6. Developer Tooling: CSP Inspector, Python SDK, and Conformance

For teams building custom store backends or debugging live stores, the repository ships two essential verification tools:

- **CSP Inspector (`tools/inspector`):** A browser-based JSON-RPC 2.0 workbench for executing read and write methods (`rpc.discover`, `stores/resolve`, `crafts/search`, `crafts/fetch`, `crafts/publish`, `crafts/deprecate`) against registered backends and inspecting raw responses.
- **Conformance Test Runner (`specification/conformance`):** A suite of normative fixtures and `check.py` assertions validating URI normalization, error codes (`-32602` for `invalid_store_uri` or `backend_scope_mismatch`), idempotent retries, and digest verification.

<figure class="fig">
  <img src="/images/craft-sharing-protocol/fig03-csp-inspector.avif" alt="CSP Inspector web UI executing a crafts/search JSON-RPC 2.0 request against csp+https://github.com/servicenow/csp-published-hello and displaying the verified Craft revision hit" width="1200" height="776" loading="lazy" />
  <figcaption>Figure 4 — CSP Inspector executing <code>crafts/search</code> over JSON-RPC 2.0 against a public GitHub store (<code>csp+https://github.com/servicenow/csp-published-hello</code>), returning the matched Craft URI, revision digest, applicability contexts, and match evidence. Source: <a href="https://craftsharingprotocol.org/developer-tools/inspector" target="_blank" rel="noopener noreferrer">CSP Inspector</a>.</figcaption>
</figure>

---

## 7. Key Takeaways for Engineering Teams

- **Separate learning from execution:** Keep capabilities in Agent Skills and tool bindings in MCP, while using **Crafts** for the empirical, context-bound lessons that emerge from real failures and fixes.
- **Pin production workflows:** Always pin `@sha256` digests in automated or team-wide agent configurations so upstream edits become explicit reviewable offers rather than silent behavior drift.
- **Start minimal:** You can adopt CSP incrementally—starting with a local `csp+file` draft store via CSP Agent Kit, or implementing a read-only backend following the [Minimal implementation](https://craftsharingprotocol.org/specification/MINIMAL) guide.

<p class="mfig-source-note"><span class="mfig-source-label">CANONICAL REFERENCES</span> <a href="https://craftsharingprotocol.org/" target="_blank" rel="noopener noreferrer">Craft Sharing Protocol</a> · <a href="https://github.com/craftsharingprotocol/craftsharingprotocol" target="_blank" rel="noopener noreferrer">GitHub Repository</a> · <a href="https://github.com/craftsharingprotocol/craftsharingprotocol/blob/main/specification/spec/protocol.md" target="_blank" rel="noopener noreferrer">protocol.md</a> · <a href="https://github.com/craftsharingprotocol/craftsharingprotocol/blob/main/specification/spec/data-model.md" target="_blank" rel="noopener noreferrer">data-model.md</a> · <a href="https://craftsharingprotocol.org/specification/openrpc" target="_blank" rel="noopener noreferrer">OpenRPC Bundle</a> · <a href="https://craftsharingprotocol.org/specification/MINIMAL" target="_blank" rel="noopener noreferrer">Minimal Implementation</a> · <a href="https://craftsharingprotocol.org/implementations/backends" target="_blank" rel="noopener noreferrer">Store Backends</a> · <a href="https://craftsharingprotocol.org/developer-tools/sdk" target="_blank" rel="noopener noreferrer">Python SDK</a></p>
