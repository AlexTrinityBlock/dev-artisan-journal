---
title: "MCP Skills Extension (SEP-2640) Deep Dive: Serving Agent Skills via Resources, SHA-256 Manifests, and Progressive Disclosure"
description: "An engineering deep dive into the official MCP Skills Extension (io.modelcontextprotocol/skills, SEP-2640): capability negotiation, skill:// URIs, skills/list and skills/get manifests, resources/directory/read, progressive disclosure, SHA-256 verification, and prompt-injection defenses."
pubDate: 2026-12-12T00:45:00+01:00
category: "AI"
tags: ["MCP", "Model Context Protocol", "SEP-2640", "Agent Skills", "AI Agents", "JSON-RPC", "Security"]
keywords: ["MCP Skills Extension", "SEP-2640", "io.modelcontextprotocol/skills", "Model Context Protocol", "Agent Skills SKILL.md", "skills/list skills/get", "resources/directory/read", "skill:// URI scheme", "MCP Progressive Disclosure", "MCP Skill SHA-256 Verification"]
featured: false
author: "Alex.Hsiao"
readTime: "11 min read"
cardImage: ./cover.webp
cardImageAlt: "Editorial cover for MCP Skills Extension (SEP-2640) featuring the Model Context Protocol mark, progressive disclosure layers, and ext-skills architecture"
---

# MCP Skills Extension (SEP-2640) Deep Dive: Serving Agent Skills via Resources, SHA-256 Manifests, and Progressive Disclosure

Core Model Context Protocol (MCP) gives AI agents two foundational primitives for interacting with the outside world: `tools` (what can run) and `resources` (what data exists). What core MCP lacks is a standardized way for a server to ship **procedural knowledge**—the multi-step workflows, domain conventions, templates, and helper scripts that tell an agent *how* and *when* to orchestrate those tools without stuffing thousands of tokens into the initial system prompt. **SEP-2640 (Skills Extension, `io.modelcontextprotocol/skills`)**—accepted as Final in September 2026 and maintained by the Skills Over MCP Working Group—bridges that gap by serving [Agent Skills](https://agentskills.io/) (`SKILL.md` directories) over MCP's existing Resources primitive with SHA-256 integrity manifests, lazy loading, and strict origin isolation.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/modelcontextprotocol/ext-skills" target="_blank" rel="noopener noreferrer">modelcontextprotocol/ext-skills (GitHub)</a> · <a href="https://github.com/modelcontextprotocol/ext-skills/blob/main/specification/beta/skills.mdx" target="_blank" rel="noopener noreferrer">Skills Extension Specification (Beta, 2026-07-28)</a> · <a href="https://modelcontextprotocol.io/seps/2640-skills-extension" target="_blank" rel="noopener noreferrer">SEP-2640: Skills Extension</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2640" target="_blank" rel="noopener noreferrer">PR #2640 (GitHub)</a> · <a href="https://modelcontextprotocol.io/extensions/skills/overview" target="_blank" rel="noopener noreferrer">MCP Skills Extension Overview</a> · <a href="https://modelcontextprotocol.io/community/working-groups/skills-over-mcp" target="_blank" rel="noopener noreferrer">Skills Over MCP Working Group</a></p>

---

## 1. Why `io.modelcontextprotocol/skills` Was Created

Engineering teams building MCP servers quickly hit a recurring bottleneck: a server can expose 30 well-typed tools and still fail in practice because the model does not know the team's sequence of operations, edge-case fallbacks, or output templates. Dumping those instructions into `serverInfo` or `instructions` bloats every session's context window from turn one, while bundling them as local `.agents/skills` folders breaks when capabilities are hosted remotely.

Rather than inventing a fourth top-level MCP primitive alongside `tools`, `resources`, and `prompts` (an approach earlier explored in SEP-2076), the Skills Over MCP Working Group built `io.modelcontextprotocol/skills` directly on top of **MCP Resources**:

- **Skills are directories of files:** An Agent Skill is a directory anchored by a `SKILL.md` file (YAML frontmatter + Markdown instructions) alongside optional `references/`, `templates/`, `scripts/`, and `examples/`.
- **Resources already model files:** Reusing the `resources` primitive inherits URI addressability, `resources/read`, `subscriptions/listen` (`resourceSubscriptions`), and existing client transport machinery.
- **Format delegation:** The extension defines only the **MCP transport binding**. Frontmatter fields, naming rules, and directory conventions remain governed by the [Agent Skills specification](https://agentskills.io/specification) so the two specs never drift apart.

<figure class="fig">
  <img src="/images/mcp-skills-sep-2640/fig01-mcp-ext-skills-repo.avif" alt="Official modelcontextprotocol/ext-skills GitHub repository hosting SEP-2640, the Beta specification, TypeScript/JSON schemas, and working group documentation" width="1200" height="675" loading="lazy" />
  <figcaption>Figure 1 — The official <code>modelcontextprotocol/ext-skills</code> repository houses the Beta <code>skills.mdx</code> specification, generated JSON Schema 2020-12 definitions, and the Skills Over MCP Working Group decision log. Source: <a href="https://github.com/modelcontextprotocol/ext-skills" target="_blank" rel="noopener noreferrer">modelcontextprotocol/ext-skills</a>.</figcaption>
</figure>

---

## 2. Capability Negotiation (`server/discover`)

Written against MCP base protocol revision `2026-07-28`, the extension is advertised during capability negotiation under `capabilities.extensions["io.modelcontextprotocol/skills"]`:

```jsonc
{
  "capabilities": {
    "resources": {},
    "extensions": {
      "io.modelcontextprotocol/skills": {
        "directoryRead": true
      }
    }
  }
}
```

Three normative rules govern this handshake:

1. **`resources` is mandatory:** Because skill files are fetched via `resources/read`, any server declaring `io.modelcontextprotocol/skills` **MUST** also declare the base `resources` capability.
2. **Core methods are required:** A server declaring the extension **MUST** implement both `skills/list` and `skills/get`.
3. **`directoryRead` gates directory listing:** The single extension setting `directoryRead` (boolean, default `false`) indicates whether the server implements `resources/directory/read`. Clients **MUST NOT** call `resources/directory/read` unless the server explicitly advertises `directoryRead: true`.

For legacy clients that do not understand `io.modelcontextprotocol/skills`, `skill://` URIs degrade gracefully into ordinary MCP resources.

<figure class="fig">
  <img src="/images/mcp-skills-sep-2640/fig02-mcp-skills-spec-docs.avif" alt="Official Model Context Protocol Skills extension overview documentation on modelcontextprotocol.io" width="1200" height="675" loading="lazy" />
  <figcaption>Figure 2 — Official documentation on <code>modelcontextprotocol.io</code> detailing capability negotiation, message flows, and client support for the Skills extension. Source: <a href="https://modelcontextprotocol.io/extensions/skills/overview" target="_blank" rel="noopener noreferrer">MCP Skills Extension Overview</a>.</figcaption>
</figure>

---

## 3. The `skill://` URI Scheme and Multi-Origin Identity

Every file inside a skill directory is exposed as an individually addressable MCP resource. Servers **SHOULD** use the `skill://` URI scheme (though domain-native schemes such as `github://` are permitted under the same structural rules):

```text
skill://<skill-path>/<file-path>
```

| Skill Path | Relative File | Resource URI |
| :--- | :--- | :--- |
| `git-workflow` | `SKILL.md` | `skill://git-workflow/SKILL.md` |
| `pdf-processing` | `templates/invoice.md` | `skill://pdf-processing/templates/invoice.md` |
| `acme/billing/refunds` | `SKILL.md` | `skill://acme/billing/refunds/SKILL.md` |
| `acme/billing/refunds` | `examples/email.md` | `skill://acme/billing/refunds/examples/email.md` |

Three structural constraints make `skill://` URIs unambiguous without extra round trips:

- **Explicit `SKILL.md`:** A skill's entry point is always `skill://<skill-path>/SKILL.md`, and its root directory is `skill://<skill-path>` (with no trailing slash). Relative references inside `SKILL.md` (such as `templates/invoice.md`) resolve against that directory, matching local filesystem behavior.
- **Final segment equals `frontmatter.name`:** Servers may add organizational prefixes (`acme/billing/`), but the final segment of `<skill-path>` **MUST** match the `name` field in `SKILL.md` frontmatter. Hosts and models can read the skill's name directly from the URI, while the authority segment carries no DNS or network resolution semantics.
- **Server-scoped identity:** Two connected servers can both publish `skill://refunds/SKILL.md`. The canonical identity of an MCP-served skill is therefore the pair `(host-assigned server identity, uri)`—never `uri` alone. Any local cache or virtual mount **MUST** encode the originating server identity so skills from different servers cannot collide.

---

## 4. Core Methods and Wire Types

The extension defines three JSON-RPC methods (`skills/list`, `skills/get`, and the optional `resources/directory/read`) and reuses base `resources/read` for byte retrieval.

### The `Skill` and `SkillResource` Entry Shape

Both `skills/list` and `skills/get` return the exact same `Skill` object:

```typescript
interface SkillResource {
  uri: string;
  digest: string; // "sha256:{64 lowercase hex chars}"
  size: number;   // exact raw byte length covered by digest
}

interface Skill {
  uri: string; // URI of SKILL.md
  frontmatter: {
    name: string;
    description: string;
    [key: string]: unknown; // verbatim YAML frontmatter fields
  };
  resources: SkillResource[] | "dynamic";
  _meta?: MetaObject; // extension keys use "io.modelcontextprotocol.skills/"
}
```

To bound host exposure, SEP-2640 fixes two per-skill limits: at most **512 `resources` entries** per skill and **16 MiB (16,777,216 bytes)** total file size per skill—both checkable from the manifest before downloading a single byte.

### `skills/list` and `skills/get`

- **`skills/list` (Catalog & Manifests):** Returns a paginated (`cursor` / `nextCursor`), cacheable (`ttlMs`, `cacheScope`) list of `Skill` entries with `resultType: "complete"`. Crucially, a server with thousands of generated skills or a dynamic gateway **MAY** return an empty or partial list. Hosts **MUST NOT** treat an empty `skills/list` response as proof that a server has no skills.
- **`skills/get` (URI Lookup & Targeted Refresh):** Accepts `params.uri` (the `SKILL.md` URI) and returns a single `Skill` entry. This solves two problems: verifying unlisted skills referenced in server `instructions`, and refreshing one skill's SHA-256 digests after an update without re-enumerating an entire catalog. Unknown URIs return JSON-RPC `-32602` (Invalid params).

### `resources/read` and `resources/directory/read`

- **`resources/read` (Byte Transport Only):** Fetches `SKILL.md` and supporting files on demand. Reading `SKILL.md` via `resources/read` does **not** activate the skill; activation happens only through the host's verified skill-loading path.
- **`resources/directory/read` (Scoped `readdir`):** When `directoryRead: true`, hosts can list direct children of any directory resource (e.g., `skill://pdf-processing/templates`). Subdirectories are returned with `mimeType: "inode/directory"`. Importantly, for static skills, the held entry's `resources` array remains authoritative: if a directory read reveals a newly added file not present in the held manifest, the host **MUST NOT** read it until it refreshes the entry with `skills/get` and obtains fresh user approval.

---

## 5. Progressive Disclosure Architecture

Why go to all this trouble instead of putting instructions in `tools/list` or system prompts? Because **progressive disclosure** keeps context consumption proportional to what the agent actually uses in a session:

1. **Stage 1 — Catalog Discovery (Metadata Only):** The host calls `skills/list` (or `skills/get` for a hinted URI) and surfaces only `frontmatter.name`, `frontmatter.description`, and the originating server label to the model. Zero `SKILL.md` bodies or supporting files are downloaded.
2. **Stage 2 — On-Demand Activation (`SKILL.md`):** Only when the model selects a skill does the host obtain user approval, call `resources/read` on `skill://<skill-path>/SKILL.md`, verify its size, SHA-256 digest, and frontmatter, and inject the workflow instructions into context.
3. **Stage 3 — Lazy Supporting Reads:** Scripts, templates, and reference docs are fetched individually via `resources/read` (and directories explored via `resources/directory/read`) only when the active workflow reaches them.

<figure class="mfig">
  <img src="/images/mcp-skills-sep-2640/fig03-mcp-skills-progressive-disclosure-en.svg" alt="Progressive disclosure architecture of MCP Skills Extension across Catalog Discovery, On-Demand Activation, and Lazy Supporting Reads" loading="lazy" />
  <figcaption>Figure 3 — Three-stage progressive disclosure in <code>io.modelcontextprotocol/skills</code>: hosts discover skills via verbatim frontmatter, load <code>SKILL.md</code> only when selected, and fetch supporting files lazily on demand.</figcaption>
</figure>

<figure class="mfig">
  <img src="/images/mcp-skills-sep-2640/fig04-mcp-skills-protocol-flow-en.svg" alt="End-to-end JSON-RPC message flow for MCP Skills Extension showing server/discover, skills/list, content-bound approval, resources/read with SHA-256 check, resources/directory/read, and skills/get refresh" loading="lazy" />
  <figcaption>Figure 4 — End-to-end JSON-RPC protocol flow: capability negotiation, manifest retrieval, content-bound approval, verified <code>resources/read</code>, directory listing, and <code>skills/get</code> manifest refresh when a directory changes.</figcaption>
</figure>

---

## 6. Integrity Verification and Security Defenses

Because skill content is instructional text delivered to an LLM, SEP-2640 treats MCP-served skills as a **higher-risk surface than remote tool invocation**: a malicious or compromised server can attempt prompt injection, trick the host into running bundled scripts, or impersonate a local skill.

- **Byte-Size, SHA-256, and Frontmatter Verification:** Every read of a file in a static skill's `resources` array **MUST** match both `size` and `digest` (`sha256:{hex}`). After fetching `SKILL.md`, the host **MUST** parse its YAML frontmatter and verify field-by-field equality with the entry's `frontmatter`.
- **Digests Are Not a Trust Anchor:** Digests are unsigned and supplied by the same server (or intermediary) that serves the bytes. A digest match proves consistency between the manifest and the file—**not** that the server is trustworthy.
- **Content-Bound Approval:** Any persisted per-skill user approval **MUST** bind to the entire `resources` `{uri, digest}` set. If a later `skills/list` or `skills/get` returns a modified, added, or removed file—including inside a nested skill—the prior approval is revoked. Skills with `"resources": "dynamic"` cannot be content-bound, and hosts **MAY** refuse to load them.
- **Origin Tagging & No Silent Shadowing:** Hosts **MUST** tag MCP skill content with a host-assigned server label (not self-reported `serverInfo.name`) and **MUST NOT** let a remote skill shadow a local filesystem skill or another server's skill of the same name.
- **Cross-Origin Confused-Deputy & Execution Gates:** A skill from Server A **MUST NOT** trigger `resources/read` against Server B without explicit per-call approval naming both servers. Frontmatter `allowed-tools` grants **MUST** be ignored for MCP-origin skills unless explicitly approved, and any disk cache **MUST** be excluded from local filesystem-skill discovery paths so cached MCP skills never inherit local trust.

---

## 7. Comparison: `io.modelcontextprotocol/skills` vs. Prompts, Tools, and Local Skills

| Dimension | `io.modelcontextprotocol/skills` (SEP-2640) | MCP `prompts` | MCP `tools` | Local `.agents/skills` (`SKILL.md`) |
| :--- | :--- | :--- | :--- | :--- |
| **Primary Role** | Remote procedural workflows + supporting files | User-invoked parameterized message templates | Executable server-side functions | Local repository or user-scoped workflows |
| **Initiator** | Model or host skill-loading path | Typically user-selected (`/command` or picker) | Model (`tools/call`) | Model or host harness |
| **Multi-File Support** | Yes (`SKILL.md` + up to 512 files / 16 MiB via `resources/read` & `resources/directory/read`) | No (single prompt message array) | No (structured JSON arguments/results) | Yes (direct POSIX filesystem reads) |
| **Context Footprint** | Progressive disclosure (frontmatter first, body & files on demand) | Injected only when invoked | Tool schemas always loaded in context | Progressive disclosure (frontmatter first) |
| **Integrity & Approval** | Per-file SHA-256 + `size` manifest; content-bound approval | None beyond transport | Per-call or tool-level approval | Local filesystem trust / Git review |
| **Trust Boundary** | Untrusted remote input; origin-tagged; `allowed-tools` gated | Server-supplied template | Server-side execution | Local workspace / user trust |

---

## Summary

`io.modelcontextprotocol/skills` (SEP-2640) gives MCP servers a clean, composable standard for shipping Agent Skills without bloating context windows or inventing redundant protocol primitives. By combining `skills/list` and `skills/get` manifests, `skill://` resource addressing, optional `resources/directory/read` traversal, and strict content-bound SHA-256 verification, hosts can safely discover and execute remote procedural workflows while keeping trust boundaries explicit.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/modelcontextprotocol/ext-skills" target="_blank" rel="noopener noreferrer">modelcontextprotocol/ext-skills (GitHub)</a> · <a href="https://github.com/modelcontextprotocol/ext-skills/blob/main/specification/beta/skills.mdx" target="_blank" rel="noopener noreferrer">Skills Extension Specification (Beta, 2026-07-28)</a> · <a href="https://github.com/modelcontextprotocol/ext-skills/blob/main/schema/beta/schema.ts" target="_blank" rel="noopener noreferrer">schema/beta/schema.ts</a> · <a href="https://github.com/modelcontextprotocol/ext-skills/blob/main/docs/rationale.md" target="_blank" rel="noopener noreferrer">Design Rationale (docs/rationale.md)</a> · <a href="https://modelcontextprotocol.io/seps/2640-skills-extension" target="_blank" rel="noopener noreferrer">SEP-2640: Skills Extension</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2640" target="_blank" rel="noopener noreferrer">PR #2640 (GitHub)</a> · <a href="https://modelcontextprotocol.io/extensions/skills/overview" target="_blank" rel="noopener noreferrer">MCP Skills Extension Overview</a> · <a href="https://modelcontextprotocol.io/community/working-groups/skills-over-mcp" target="_blank" rel="noopener noreferrer">Skills Over MCP Working Group</a></p>
