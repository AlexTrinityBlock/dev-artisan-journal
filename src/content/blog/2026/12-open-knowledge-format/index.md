---
title: "Open Knowledge Format (OKF) v0.3 Deep Dive: Plain Markdown, Trust Tiers, and Attested Computations for AI Agents"
description: "An engineering deep dive into the Open Knowledge Format (OKF v0.3): how it formalizes the LLM-wiki pattern into portable Markdown + YAML bundles, enforces provenance and trust tiers, gates numbers via Attested Computations, and complements llms.txt, RAG, and Agent Skills."
pubDate: 2026-12-12T20:39:12+01:00
category: "AI"
tags: ["Open Knowledge Format", "OKF", "AI Agents", "Markdown", "Knowledge Graph", "Data Analytics", "Agent Skills"]
keywords: ["Open Knowledge Format", "OKF v0.3", "LLM-wiki pattern", "YAML frontmatter knowledge bundle", "Attested Computation", "OKF trust tiers", "llms.txt vs OKF", "okf-generate okf-consume Agent Skills"]
featured: false
author: "Alex.Hsiao"
readTime: "12 min read"
cardImage: ./cover.webp
cardImageAlt: "Editorial cover for Open Knowledge Format (OKF v0.3) featuring the OK mark, Google Cloud Data Analytics artwork, and a framed preview of the official OKF bundle graph visualizer"
---

# Open Knowledge Format (OKF) v0.3 Deep Dive: Plain Markdown, Trust Tiers, and Attested Computations for AI Agents

Every organization building with AI agents runs into the same context wall: tribal knowledge—why a revenue table is sharded daily, which BigQuery SQL definition Finance actually signs off on, or when a runbook became obsolete—lives scattered across dashboards, Slack threads, and proprietary catalog APIs. Originally introduced by Google Cloud in June 2026 and evolved into an independent, vendor-neutral specification at **v0.3** in November 2026, the **Open Knowledge Format (OKF)** formalizes the emerging **"LLM-wiki" pattern** into a minimal, portable standard: a plain directory of Markdown files with YAML frontmatter that both humans and AI agents can read, diff in Git, and verify without proprietary SDKs.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/open-knowledge-format/open-knowledge-format" target="_blank" rel="noopener noreferrer">open-knowledge-format/open-knowledge-format (GitHub)</a> · <a href="https://github.com/GoogleCloudPlatform/open-knowledge-format" target="_blank" rel="noopener noreferrer">GoogleCloudPlatform/open-knowledge-format (GitHub)</a> · <a href="https://github.com/open-knowledge-format/open-knowledge-format/blob/main/SPEC.md" target="_blank" rel="noopener noreferrer">Open Knowledge Format v0.3 Specification (SPEC.md)</a> · <a href="https://okf.md/" target="_blank" rel="noopener noreferrer">OKF — The Markdown Spec for Humans and AI Agents (okf.md)</a> · <a href="https://cloud.google.com/blog/products/data-analytics/how-the-open-knowledge-format-can-improve-data-sharing" target="_blank" rel="noopener noreferrer">How the Open Knowledge Format can improve data sharing (Google Cloud Blog)</a> · <a href="https://cloud.google.com/blog/products/data-analytics/introducing-okf-v0-3" target="_blank" rel="noopener noreferrer">Introducing OKF v0.3 (Google Cloud Blog)</a></p>

---

## 1. Why OKF Exists: Formalizing the "LLM-Wiki" Pattern

In 2026, engineering teams increasingly converged on maintaining an **"LLM-wiki"**—a folder of interlinked Markdown notes that agents read and continuously update alongside code. While ad-hoc Markdown folders work for a single developer, they break down as soon as multiple agents and teams share an enterprise corpus. A plain Markdown note cannot answer five operational questions:

1. **Provenance:** Where did this claim come from, and how active or authoritative is that source?
2. **Trust:** Was this text written by an LLM yesterday, confirmed by a nightly job, or reviewed by a human owner?
3. **Freshness:** Is the definition still within its expected review window?
4. **Lifecycle:** Is this concept `draft`, `stable`, or `deprecated`—and what replaced it?
5. **Attestation:** When an agent reports a metric like *Gross Margin*, did it run the sanctioned query or hallucinate its own SQL?

<figure class="fig">
  <img src="/images/open-knowledge-format/fig01-okf-md-hub.avif" alt="OKF documentation hub at okf.md showing the core philosophy of a directory of Markdown files with YAML frontmatter and progressive disclosure via index.md" width="1200" height="750" loading="lazy" />
  <figcaption>Figure 1 — The OKF community specification hub (<a href="https://okf.md/" target="_blank" rel="noopener noreferrer">okf.md</a>) illustrating the minimal bundle layout: an <code>index.md</code> entry point paired with typed YAML-frontmatter Markdown concepts.</figcaption>
</figure>

### OKF vs. `llms.txt` vs. Traditional Vector RAG

OKF does not replace vector search or `llms.txt`; instead, it occupies the **curated, structured-yet-readable knowledge layer** between raw text chunks and rigid metadata registries:

| Dimension | `llms.txt` | Traditional Vector RAG | Open Knowledge Format (OKF v0.3) |
| :--- | :--- | :--- | :--- |
| **Primary Unit** | Single root index file pointing to flat docs | Fixed-size text chunks + embeddings | **Knowledge Bundle** (hierarchical `.md` + YAML tree) |
| **Navigation** | Flat link list at site root | Top-$k$ semantic similarity search | **Progressive disclosure** via `index.md` + directed link graph |
| **Provenance & Trust** | None standardized | Chunk-level document ID only | Per-source credibility signals, `generated`, `verified`, and **3 trust tiers** |
| **Staleness & Lifecycle** | None | Re-index schedule (opaque to consumer) | Explicit `status`, `superseded_by`, and UTC `stale_after` |
| **Metric Computation** | Out of scope | LLM generates SQL/code from retrieved text | **Attested Computation** contract + deterministic attester |
| **Version Control** | Single file | Opaque vector store state | Native **Git** (`diff`, `blame`, PR review, `log.md`) |

---

## 2. Bundle Structure, Reserved Files, and Path Resolution

An OKF **Knowledge Bundle** is a self-contained directory tree. Any tool that can read files—`cat`, `git clone`, Obsidian, MkDocs, or an LLM coding agent—can inspect it immediately.

<figure class="fig">
  <img src="/images/open-knowledge-format/fig03-okf-bundle-graph.svg" alt="Monochrome editorial diagram of OKF v0.3 bundle anatomy, root-relative and file-relative path resolution rules, and directed concept graph edges" width="960" height="540" loading="lazy" />
  <figcaption>Figure 2 — OKF v0.3 bundle anatomy (§3), dual path resolution rules (§6), and the directed concept graph (§6.4) connecting metrics, attested computations, policies, and deterministic attester assets.</figcaption>
</figure>

### Concepts vs. Assets vs. Reserved Files

OKF v0.3 (§3.1–3.2) defines crisp boundaries so bundles can coexist with standard repository documentation (`README.md`, `AGENTS.md`, `SKILL.md`) without breaking parsers:

- **Concept:** Any `.md` file inside the bundle root that is **not** a reserved filename and has YAML frontmatter containing a non-empty `type` key. Its **Concept ID** is its relative path without `.md` (e.g., `computations/revenue`).
- **Non-concept Markdown:** Any `.md` file lacking frontmatter or lacking `type` (such as `README.md` or `CONTRIBUTING.md`) is safely skipped by consumers.
- **Asset:** Any non-`.md` file (images, `.py` attester scripts, `.sql` files). Assets can be linked from concepts, but are not concepts themselves.
- **Dot-paths:** Files and directories starting with `.` (such as `.git/`) are excluded from the bundle.
- **Reserved filenames (`index.md` and `log.md`):**
  - `index.md`: Supports **progressive disclosure** at any directory level so an agent reads directory summaries before opening individual files. Only the **bundle-root `index.md`** may carry YAML frontmatter (`okf_version: "0.3"`, `title`, `description`, `license`)—an agent juggling multiple bundles reads the root `description` to pick the right one.
  - `log.md`: Chronological, frontmatter-free change history grouped by ISO 8601 `YYYY-MM-DD` headings (newest first).

### Dual Path Resolution & Sandbox Guard (§6)

In v0.3, both Markdown links (`[text](target)`) and YAML path fields (`resource`, `sources[].resource`, `computation`, `executor.resource`, `attester.resource`, `superseded_by`) share one unambiguous resolution rule:

1. **URI scheme (`https://...`):** Treated as an external URL; consumers must **never** read it from the local filesystem.
2. **Leading `/` (`/references/attesters/sql-equality.py`):** Resolves from the **bundle root**—ideal for YAML path fields.
3. **No leading `/` (`../tables/orders.md`):** Resolves from the **directory of the containing file**—ideal for Markdown body links so GitHub and Obsidian render them natively.

If any resolved path escapes the bundle root (including via symlinks), conforming consumers **must** refuse to read it. Meanwhile, **broken links are explicitly permitted** in OKF: a link to an unwritten concept represents a known knowledge gap rather than a parse error.

---

## 3. Concept Frontmatter: Minimal Core, Rich Governance

The only required frontmatter key for a concept is `type` (a free-form string such as `BigQuery Table`, `Metric`, `Playbook`, or `Attested Computation`). Everything else is optional, and consumers must preserve unknown extension keys (producers are encouraged to namespace custom fields as `x-<producer>-<name>`).

```yaml
---
type: BigQuery Table
title: Customer Orders
description: One row per completed customer order across all channels.
resource: https://console.cloud.google.com/bigquery?p=acme&d=sales&t=orders
tags: [sales, orders, revenue]
status: stable
stale_after: "2026-12-31T00:00:00Z"
generated: { by: "reference_agent/gemini-2.5-pro", at: "2026-06-20T22:53:05Z" }
verified:
  - { by: "human:ahormati", at: "2026-06-25T09:00:00Z" }
  - { by: "process:finance-nightly", at: "2026-06-26T02:00:00Z" }
sources:
  - id: ga4-schema
    resource: https://developers.google.com/analytics/bigquery/export-schema
    title: GA4 BigQuery Export schema
    author: "team:ga4-docs"
    usage_count: 5000
    last_modified: "2026-05-30T00:00:00Z"
usage_window: { from: "2026-06-01T00:00:00Z", to: "2026-06-30T00:00:00Z" }
---
```

### Provenance & Per-Claim Attribution (§5.1)

Rather than storing subjective "confidence scores" that rot across tools, OKF records **objective credibility signals** on each `sources` entry: `author` (using the actor convention), `usage_count` paired with `usage_window` (an order-of-magnitude liveness signal), and `last_modified`. In the Markdown body, specific claims bind to a source via named footnotes (`[^ga4-schema]`) matching `sources[].id`—never positional indices like `sources[0]`, which silently break when agents reorder lists.

---

## 4. Trust Tiers, Lifecycle, and Attested Computations

When AI agents continuously maintain a knowledge base, **who wrote a document** and **who confirmed it** diverge quickly. OKF separates these concerns into two complementary mechanisms: static **document trust tiers** and runtime **Attested Computations**.

<figure class="fig">
  <img src="/images/open-knowledge-format/fig04-okf-trust-attestation.svg" alt="Two-track monochrome diagram of OKF v0.3 trust tier calculation from verified timestamps and the per-run Attested Computation deterministic gate" width="960" height="520" loading="lazy" />
  <figcaption>Figure 3 — OKF v0.3 separates slow, definition-level trust tiers (§5.2–5.5) from fast, per-run deterministic attestation (§10.2–10.6) where no LLM is permitted inside the attester.</figcaption>
</figure>

### How Consumers Derive Trust Tiers (§5.3, §7)

A verification event in `verified[]` is **current** only if its `at` timestamp is greater than or equal to `generated.at` (using RFC 3339 timestamps). If an agent rewrites a concept after a human signed off, that older human review drops into history and no longer counts as current. From current events, consumers compute one of three tiers:

- **`human-reviewed`:** At least one current `verified` event from a `human:<id>` actor.
- **`machine-confirmed`:** Current `verified` events exist, but only from non-`human:` actors (`process:<id>`, `team:<id>`, or `<producer>/<version>`). Note that `team:` intentionally yields `machine-confirmed` because a team name does not identify an accountable individual.
- **`unverified`:** No current `verified` event (still consumable—trust tiers are advisory, never access control).

Similarly, lifecycle state (`status: draft | stable | deprecated`, defaulting to `stable`) and `stale_after` (an absolute UTC instant where `now >= stale_after` triggers a re-check warning) allow consumers to resolve conflicts deterministically: **current status > higher trust tier > fresh > latest `generated.at`**.

### Attested Computations: Gating Numbers Without Trusting Agent SQL (§10)

For quantitative metrics, prose definitions are not enough. An `Attested Computation` concept pairs a **sanctioned query** (either inline under `# Computation` or in an external `computation` file) with typed `parameters`, an `executor` (`resource` + expected `receipt` fields), and a deterministic `attester` script (no LLM):

1. **Parameterize:** The agent supplies **only** typed parameter values (e.g., `year: 2026`). It **must not** edit or rewrite the SQL.
2. **Execute:** The runner executes `executor.resource` and returns a runtime `receipt` (e.g., `[job_id, executed_sql, result]`).
3. **Attest & Gate:** The consumer runs `attester.resource` locally on the receipt. The attester independently re-binds the sanctioned SQL with the claimed parameters, compares it against `executed_sql`, and verifies the result directly against the authoritative job ID. If `{ ok: false }`, the consumer **must suppress the number** and display the failure reason.

<figure class="fig">
  <img src="/images/open-knowledge-format/fig02-okf-acme-viz.avif" alt="Official OKF bundle visualizer for acme_retail showing the force-directed knowledge graph and the Attested Computation detail panel with human reviewed badge, stale after date, sources, and BigQuery SQL" width="1200" height="750" loading="lazy" />
  <figcaption>Figure 4 — The official OKF bundle visualizer (<code>reference_agent visualize</code>) rendering <code>bundles/acme_retail</code>: directed concept graph on the left, and the <code>Attested Computation</code> contract with <code>stable</code>, <code>human reviewed</code>, <code>stale after</code>, <code>Sources</code>, and sanctioned SQL on the right. Source: <a href="https://github.com/open-knowledge-format/open-knowledge-format/tree/main/bundles/acme_retail" target="_blank" rel="noopener noreferrer">bundles/acme_retail</a>.</figcaption>
</figure>

---

## 5. Tooling, Reference Agent, and Official Agent Skills

The `open-knowledge-format/open-knowledge-format` repository ships both a proof-of-concept **reference pipeline** and two portable **Agent Skills** (`agentskills.io` standard) that any coding agent can install today:

- **Reference Agent (`src/reference_agent`):** A two-pass Python producer that extracts BigQuery dataset/table metadata (`--source bq`) and runs a bounded web-enrichment pass (`--web-seed-file`, `--web-max-pages`, `--web-allowed-host`) to mint or enrich OKF concepts, plus a `visualize` command that compiles any bundle into a self-contained `viz.html` (powered by Cytoscape.js and `marked`).
- **Official `okf-generate` Skill ([`skills/okf-generate/SKILL.md`](https://github.com/open-knowledge-format/open-knowledge-format/blob/main/skills/okf-generate/SKILL.md)):** Guides agents to bootstrap, migrate, and validate bundles (`scripts/validate.py`), enforcing strict rules: never invent unsourced facts, never forge `human:` verifications, and never author unapproved `Attested Computation` queries.
- **Official `okf-consume` Skill ([`skills/okf-consume/SKILL.md`](https://github.com/open-knowledge-format/open-knowledge-format/blob/main/skills/okf-consume/SKILL.md)):** Guides agents to scan bundles progressively (`scripts/scan.py` or `index.md` traversal), resolve conflicts by trust tier and freshness, execute attested computations without modifying SQL, and cite `sources[].id` footnotes in every answer.

You can install the OKF skills plugin directly in Claude Code, Codex CLI, or Antigravity CLI:

```sh
# Antigravity CLI (1.3.2+)
agy plugin install https://github.com/open-knowledge-format/open-knowledge-format

# Claude Code
/plugin marketplace add open-knowledge-format/open-knowledge-format
/plugin install okf@open-knowledge-format

# Codex CLI
codex plugin marketplace add open-knowledge-format/open-knowledge-format
codex plugin add okf@open-knowledge-format
```

---

## 6. Key Takeaways for Engineering Teams

1. **Plainness is a distribution superpower:** By standardizing on UTF-8 CommonMark + YAML 1.2 without a mandatory runtime or registry, OKF bundles inherit Git diffs, PR reviews, static hosting, and zero-adapter LLM readability out of the box.
2. **Separate authorship from verification:** When agents edit knowledge continuously, `generated.at` invalidating stale `verified[]` events prevents "rubber-stamped" hallucinations from masquerading as human-reviewed truth.
3. **Gate quantitative answers deterministically:** Pairing `Attested Computation` concepts with parameter-only agent invocation and non-LLM attesters closes the gap between natural-language flexibility and auditable enterprise numbers.

<p class="mfig-source-note"><span class="mfig-source-label">CANONICAL REFERENCES</span> <a href="https://github.com/open-knowledge-format/open-knowledge-format" target="_blank" rel="noopener noreferrer">open-knowledge-format/open-knowledge-format (GitHub)</a> · <a href="https://github.com/GoogleCloudPlatform/open-knowledge-format" target="_blank" rel="noopener noreferrer">GoogleCloudPlatform/open-knowledge-format (GitHub)</a> · <a href="https://github.com/open-knowledge-format/open-knowledge-format/blob/main/SPEC.md" target="_blank" rel="noopener noreferrer">SPEC.md (OKF v0.3)</a> · <a href="https://okf.md/" target="_blank" rel="noopener noreferrer">okf.md</a> · <a href="https://cloud.google.com/blog/products/data-analytics/how-the-open-knowledge-format-can-improve-data-sharing" target="_blank" rel="noopener noreferrer">How the Open Knowledge Format can improve data sharing</a> · <a href="https://cloud.google.com/blog/products/data-analytics/introducing-okf-v0-3" target="_blank" rel="noopener noreferrer">Introducing OKF v0.3</a> · <a href="https://github.com/open-knowledge-format/open-knowledge-format/blob/main/skills/okf-generate/SKILL.md" target="_blank" rel="noopener noreferrer">okf-generate/SKILL.md</a> · <a href="https://github.com/open-knowledge-format/open-knowledge-format/blob/main/skills/okf-consume/SKILL.md" target="_blank" rel="noopener noreferrer">okf-consume/SKILL.md</a></p>
