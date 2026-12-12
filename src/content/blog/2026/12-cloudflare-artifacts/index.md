---
title: "Cloudflare Artifacts: Scaling Git to 40 Million Repos on Durable Objects and gitty-js"
description: "How Cloudflare rearchitected Git for autonomous AI agents—backing 40M+ isolated repositories with per-repo Durable Objects, dual SQLite storage, Web Streams in gitty-js, repo-scoped tokens, shallow-fork, and ArtifactFS."
pubDate: 2026-12-12
category: "Architecture"
tags: ["Cloudflare", "Git", "AI Agents", "Durable Objects", "Storage"]
author: "Alex.Hsiao"
readTime: "10 min read"
cardImage: "./cover.webp"
cardImageAlt: "Cloudflare Artifacts editorial cover illustrating 40 million agent-scale Git repositories backed by Durable Objects"
---

# Cloudflare Artifacts: Scaling Git to 40 Million Repos on Durable Objects and gitty-js

Most infrastructure providers scaling Git for AI coding agents are optimizing the **monorepo**: tuning massive shared repositories so thousands of human developers, CI runners, and agents can fetch and push concurrently. **Cloudflare Artifacts**—now Generally Available (GA) across both Workers Free and Workers Paid plans—inverts that assumption entirely. Instead of crowding every session into one giant codebase, platforms on Artifacts provision an isolated repository per user, per project, or per agent task. Over the past 90 days, that model drove roughly **5x growth to more than 40 million repositories**, peaking at **750,000 new repositories created in a single day** and serving around **1.5 billion operations per month**.

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://www.cloudflare.com/products/artifacts/" target="_blank" rel="noopener noreferrer">Cloudflare Artifacts Product</a> · <a href="https://developers.cloudflare.com/artifacts/" target="_blank" rel="noopener noreferrer">Cloudflare Artifacts Documentation</a> · <a href="https://blog.cloudflare.com/scaling-artifacts-to-40-million-repos/" target="_blank" rel="noopener noreferrer">What we learned from scaling Git to 40 million repos in 3 months</a> · <a href="https://developers.cloudflare.com/artifacts/guides/artifact-fs/" target="_blank" rel="noopener noreferrer">ArtifactFS Guide</a></p>

<figure class="mfig-fig">
  <img src="/images/cloudflare-artifacts/fig01-artifacts-scaling-hero.avif" width="1200" height="675" alt="Cloudflare Artifacts scaling Git to 40 million repositories hero illustration" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">FIG 01 // Cloudflare Artifacts: 40M+ Repositories in 90 Days</span>
    <span class="mfig-fig-sub">Official launch visual for Cloudflare Artifacts GA, illustrating multi-tenant Git-compatible storage built on Durable Objects for agentic workflows.</span>
  </figcaption>
</figure>

## Why Agentic Workloads Invert the Monorepo Model

When every AI session, sandbox, or user workspace gets its own repository, the workload profile looks nothing like traditional enterprise Git hosting:

- **Explosive creation and short lifespans:** Platforms spin up over **500,000 repositories per day** (peaking at **750,000/day**), with a median repository size of just **120 KB**.
- **Template-driven parallel exploration:** Platforms fork repositories more than **60,000 times a day**, repeatedly branching from a shared starter template or checkpoint so autonomous agents can explore competing fixes in isolation.
- **Two distinct front doors:** Inside a sandbox, coding agents still use standard `git clone` and `git push` because every LLM and developer tool already speaks Git. Outside the sandbox, however, orchestration layers and web UIs rarely want to boot a container just to inspect a file or render a file tree. Direct API and Workers binding reads (`readFile`, `readTree`, `readCommit`) have grown **over 200x since early September** to **more than 30 million operations per day** at roughly **42 ms p50**, surpassing `git pull` in account adoption.

<figure class="mfig-fig">
  <img src="/images/cloudflare-artifacts/fig02-artifacts-arch-1.avif" width="1200" height="623" alt="Chart showing Cloudflare Artifacts total repositories growing to 40 million from June to December 2026" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">FIG 02 // Repository Growth Trajectory (June–December 2026)</span>
    <span class="mfig-fig-sub">Total repositories on Cloudflare Artifacts surging 5x over 90 days to surpass 40 million isolated repos. Source: Cloudflare Blog.</span>
  </figcaption>
</figure>

## Namespaces, Per-Repo Durable Objects, and Dual SQLite Storage

Spinning up dedicated containers or keeping warm replicas on shared fileservers for 40 million mostly-idle 120 KB repos is economically unviable. Artifacts solves this by mapping **every single repository to its own Cloudflare Durable Object**:

1. **Implicit namespaces & jurisdiction pinning:** A namespace is the top-level routing and naming boundary (`2–63` characters). You do not provision namespaces ahead of time; creating the first repo in a namespace creates it implicitly. Pinning a namespace to the **EU** or **U.S.** ensures every repo Durable Object in that namespace lives and processes data in that jurisdiction.
2. **Zero idle compute & lock-free write serialization:** Each Durable Object is a single-threaded, globally addressable server with private embedded SQLite storage. Idle repos cost nothing beyond storage. Because writes execute sequentially on a single thread, concurrent pushes to the same branch are serialized naturally—one succeeds and the conflicting push is cleanly rejected without an external distributed lock service.
3. **Synchronous durability:** Cloudflare replicates repository state synchronously across multiple data centers and asynchronously copies snapshots to object storage, eliminating manual failover or backup pipelines.

Inside each Durable Object's embedded **SQLite** database, Artifacts maintains a **dual-storage layout**:
- **Raw compressed Git objects** so standard Git clients can clone, fetch, and push over the Git smart HTTP protocol.
- **Structured SQL tables** indexing commits, directory trees, and commit history. Because SQLite runs in-process alongside compute, `readFile`, `readTree`, and `readCommit` resolve directly against indexed SQL rows in **~42 ms p50** without booting a sandbox or unpacking raw packfiles on every request.

<figure class="mfig-fig">
  <img src="/images/cloudflare-artifacts/fig03-artifacts-arch-2.avif" width="1200" height="623" alt="Chart comparing 952 million Direct API and binding reads against Git push and Git pull operations" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">FIG 03 // Direct API & Binding Reads (952M) vs. Git Push & Pull</span>
    <span class="mfig-fig-sub">Programmatic Workers binding and REST reads (readFile, readTree, readCommit) outpacing traditional Git pull workflows across Artifacts accounts. Source: Cloudflare Blog.</span>
  </figcaption>
</figure>

## Rewriting `gitty` from Zig/Wasm to `gitty-js` in TypeScript

When Artifacts launched in April, Cloudflare wrote its Git engine, **`gitty`**, in **Zig** compiled to an ~**100 KB WebAssembly** binary. The motivation was straightforward: Durable Objects enforce a strict **128 MB memory limit**, and manual memory management seemed essential for parsing packfiles and resolving Git deltas within that ceiling.

As Artifacts scaled, the team uncovered two lessons:
- **Streaming architecture—not language choice—dictates memory:** Once incoming packfiles stream straight into SQLite, peak memory depends on the size of a single Git object rather than the total push or repository size.
- **Single-language velocity:** Maintaining a split Zig/Wasm + TypeScript codebase slowed down iteration across the API, Git protocol, and storage layers.

Cloudflare rewrote the engine in TypeScript as **`gitty-js`**, built directly on Workers primitives:

<figure class="mfig-fig">
  <img src="/images/cloudflare-artifacts/artifacts-gittyjs-pipeline.svg" width="960" height="460" alt="Architecture diagram of gitty-js streaming Git packfile ingestion into Durable Object SQLite with hidden-to-visible staging" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">FIG 04 // `gitty-js` Streaming Packfile Pipeline Inside 128 MB DO RAM</span>
    <span class="mfig-fig-sub">Incoming packfile bytes flow through Web Streams chunk decompression, AsyncLocalStorage staging isolation, zero-recompression SQLite batch writes, and atomic hidden-to-visible promotion while yielding to interleaved reads.</span>
  </figcaption>
</figure>

- **Chunked Web Streams & zero recompression:** Pushes arrive over standard Web Streams, decompress chunk by chunk to locate object boundaries and verify hashes, and store base objects using the **exact compressed bytes** sent by the client—eliminating CPU-heavy recompression.
- **Hidden-to-visible SQLite staging:** `AsyncLocalStorage` tracks a temporary staging ID across async steps without manual parameter plumbing. Incoming rows are written in small batches marked **hidden** so concurrent readers never observe partial pushes. Once the entire packfile is verified, rows flip to **visible** in batches with zero data copying.
- **Interleaved reads & zero-migration rollout:** Yielding back to the V8 event loop between chunks allows read requests to interleave cleanly during large pushes, while V8's GC reclaims short-lived chunk buffers. Because `gitty-js` shares the exact core object and ref tables as the Zig engine (with only additive schema changes), Cloudflare ran both engines side by side behind a feature flag and migrated tens of millions of repos **without a single data migration**.

The comparison matrix below lays out all four Cloudflare Artifacts access and fork modes side by side—comparing latency, billing ratio, Durable Object memory/isolation guarantees, and API calls without requiring any clicks:

<section class="cfa-matrix" aria-label="Cloudflare Artifacts 4-Mode Comparison Matrix">
  <div class="cfa-matrix-shell">
    <header class="cfa-matrix-header">
      <div class="cfa-matrix-eyebrow">ACCESS &amp; FORK MODES // 128 MB DO BUDGET</div>
      <h3 class="cfa-matrix-title">Cloudflare Artifacts — Four Access &amp; Fork Patterns</h3>
      <p class="cfa-matrix-subtitle">All four modes run against the same SQLite-backed Durable Object storage with repo-scoped short-lived tokens.</p>
    </header>
    <div class="cfa-matrix-grid">
      <article class="cfa-matrix-card">
        <div class="cfa-matrix-card-top">
          <span class="cfa-matrix-tag">01 / Shallow Fork</span>
          <div class="cfa-matrix-badges">
            <span class="cfa-matrix-badge">~65 ms p50</span>
            <span class="cfa-matrix-badge">1:1 op billing</span>
          </div>
        </div>
        <h4 class="cfa-matrix-card-title">1-Commit Tree Copy (<code>POST /shallow-fork</code>)</h4>
        <p class="cfa-matrix-card-desc">Copies only the target commit's tree without history or branches into a fresh repo. Ideal for template starters and parallel agent session branching.</p>
        <div class="cfa-matrix-meta"><strong>Memory &amp; Isolation:</strong> &lt; 128 MB DO ceiling · Fresh isolated DO + repo-scoped token</div>
        <pre class="cfa-matrix-code"><code>POST /repos/:id/shallow-fork
{ "ref": "main", "target": "agent-run-42" }</code></pre>
      </article>
      <article class="cfa-matrix-card">
        <div class="cfa-matrix-card-top">
          <span class="cfa-matrix-tag">02 / Full Fork</span>
          <div class="cfa-matrix-badges">
            <span class="cfa-matrix-badge">~120 ms p50</span>
            <span class="cfa-matrix-badge">1:1 op billing</span>
          </div>
        </div>
        <h4 class="cfa-matrix-card-title">Complete History Copy (<code>POST /fork</code>)</h4>
        <p class="cfa-matrix-card-desc">Copies complete Git history, branches, and tags into an isolated Durable Object. Ideal when agents or CI pipelines need full audit and <code>git blame</code> continuity.</p>
        <div class="cfa-matrix-meta"><strong>Memory &amp; Isolation:</strong> &lt; 128 MB DO ceiling · Isolated DO + repo-scoped token</div>
        <pre class="cfa-matrix-code"><code>POST /repos/:id/fork
{ "target": "audit-branch-v2" }</code></pre>
      </article>
      <article class="cfa-matrix-card">
        <div class="cfa-matrix-card-top">
          <span class="cfa-matrix-tag">03 / ArtifactFS</span>
          <div class="cfa-matrix-badges">
            <span class="cfa-matrix-badge">~90 ms mount</span>
            <span class="cfa-matrix-badge">Lazy FUSE</span>
          </div>
        </div>
        <h4 class="cfa-matrix-card-title">FUSE Lazy Hydration (Blobless Clone)</h4>
        <p class="cfa-matrix-card-desc">Fetches <code>commits</code> and <code>trees</code> first, then hydrates file blobs on demand via FUSE—prioritizing manifests and source files over large binaries.</p>
        <div class="cfa-matrix-meta"><strong>Memory &amp; Isolation:</strong> &lt; 128 MB DO ceiling · Sandbox mount + repo-scoped token</div>
        <pre class="cfa-matrix-code"><code>artifactfs mount \
  --repo "$REPO_URL" --token "$SCOPED_TOKEN" /workspace</code></pre>
      </article>
      <article class="cfa-matrix-card">
        <div class="cfa-matrix-card-top">
          <span class="cfa-matrix-tag">04 / Direct Reads</span>
          <div class="cfa-matrix-badges">
            <span class="cfa-matrix-badge">~42 ms p50</span>
            <span class="cfa-matrix-badge">100:1 billing</span>
          </div>
        </div>
        <h4 class="cfa-matrix-card-title">API &amp; Binding Reads (Zero-Clone)</h4>
        <p class="cfa-matrix-card-desc">Zero-clone SQLite index lookup for <code>readFile</code>, <code>readTree</code>, and <code>readCommit</code>. 100 reads count as 1 billed op, handling &gt;30M ops/day.</p>
        <div class="cfa-matrix-meta"><strong>Memory &amp; Isolation:</strong> &lt; 128 MB DO ceiling · Worker binding + repo-scoped token</div>
        <pre class="cfa-matrix-code"><code>const file = await repo.readFile({
  ref: "main", path: "package.json"
});</code></pre>
      </article>
    </div>
  </div>
</section>

## Repo-Scoped Tokens, `shallow-fork`, `ArtifactFS`, and Local Dev

Autonomous agents cannot be trusted with long-lived personal access tokens or SSH keys that unlock every repository in an account. Artifacts enforces **repo-scoped, short-lived tokens** minted by your Worker or API layer with explicit permission boundaries:
- **`read`:** Clone, fetch, pull, indexing, and code review.
- **`write`:** Push and ref mutations.

In November alone, platforms minted **256 million repo-scoped tokens**, making authentication the second busiest operation on the platform behind reads.

<figure class="mfig-fig">
  <img src="/images/cloudflare-artifacts/fig04-artifacts-arch-3.avif" width="1200" height="623" alt="Chart showing 256 million repo-scoped token issuances in November on Cloudflare Artifacts" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">FIG 05 // 256M Repo-Scoped Token Issuances in November</span>
    <span class="mfig-fig-sub">Per-sandbox, short-lived read and write tokens isolate compromised or runaway agents to a single repository. Source: Cloudflare Blog.</span>
  </figcaption>
</figure>

### Shallow Fork (`shallow-fork`)

A standard fork copies a repository's full commit history, branches, and tags. When provisioning user workspaces from a starter template—or branching an agent session from a clean checkpoint—that history is often unnecessary baggage. The **`shallow-fork`** endpoint copies just a single commit's tree into an empty target repository as one initial commit:

```bash
curl -X POST "https://api.cloudflare.com/client/v4/accounts/$ACCOUNT_ID/artifacts/namespaces/$NAMESPACE/repos/my-project/shallow-fork" \
  -H "Authorization: Bearer $API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "source": { "namespace": "'$NAMESPACE'", "name": "starter-template" },
    "commit": "9f2c1e7a4b8d3f6e0a1c5b9d2e7f4a8c3b6d1e0f",
    "message": "Initial commit from starter-template"
  }'
```

### `ArtifactFS`: Blobless FUSE Hydration for Large Repos

For large repositories inside sandboxes, containers, or VMs where `git clone` delays startup, **ArtifactFS** (`github.com/cloudflare/artifact-fs`) performs a **blobless clone** (fetching commits, trees, and refs first) and mounts the working tree via **FUSE**:
- File contents hydrate asynchronously on demand; reads only block if a requested blob has not arrived yet, and subsequent reads hit the local blob cache.
- Package manifests, dependency lockfiles, and common source files are prioritized ahead of large binary assets so developer tools and agents unblock immediately.

```bash
go install github.com/cloudflare/artifact-fs/cmd/artifact-fs@latest
export ARTIFACTS_TOKEN_SECRET="${ARTIFACTS_TOKEN%%\?expires=*}"
export ARTIFACTS_AUTH_REMOTE="https://x:${ARTIFACTS_TOKEN_SECRET}@${ARTIFACTS_REMOTE#https://}"

artifact-fs add-repo --name starter-repo --remote "$ARTIFACTS_AUTH_REMOTE" --branch main --mount-root /tmp
artifact-fs daemon --root /tmp &
```

### Local Development & Lifecycle Events

Artifacts also supports **local development**, allowing engineers to create repos, import over HTTPS, mint tokens, and test Git operations locally isolated from production data. Local repositories emit the exact same lifecycle events as production—covering `create`, `import`, `fork`, `delete`, `push`, `clone`, `fetch`, and token creation/revocation—so event-driven Workflows (such as triggering a build or review agent on every `git push`) can be validated end to end before deploying.

## Pricing & Platform Limits

Artifacts is available on both **Workers Free** and **Workers Paid** plans, with billing split between **Operations** (weighted by type) and **Storage** (`GB-mo`, matching Durable Objects SQL storage, with replicas included at no extra storage charge):

| Dimension | Workers Free | Workers Paid | Notes |
| :--- | :--- | :--- | :--- |
| **Operations** | `1,000 / day` | `10,000 / mo` included + `$0.15 / 1,000` | `create`, `push`, `pull`, `fork`, `delete` = 1 op; **Reads = 100:1**; **Tokens = 5:1** |
| **Storage (`GB-mo`)** | `100 MB` total (`32 MB` / repo) | `1 GB / mo` included + `$0.50 / GB-mo` | Replicas free; Paid max `1 GB` / repo (from 2026-09-29; `10 GB` earlier), `1 TB` / account |
| **Repositories** *(coming soon)* | Up to `1,000` repos | `100,000 / mo` included + `$0.01 / repo` | Repository count billing has not started yet |
| **Control-Plane / Git Rate** | `2,000 req / 10s` per namespace / artifact | `2,000 req / 10s` per namespace / artifact | Namespaces: unlimited (`2–63` chars) |
| **Push & File Ceilings** | `64 MiB` push · `32 MiB` file | `64 MiB` push · `32 MiB` file | Max `50,000` objects/push · `1 MiB` ref updates/push · `100,000` entries/folder |

By pairing per-repo Durable Objects with dual SQLite indexing, a streaming TypeScript Git engine (`gitty-js`), and repo-scoped ephemeral auth, Cloudflare Artifacts turns Git from a shared bottleneck into an on-demand primitive for multi-tenant AI agent platforms.

<p class="mfig-source-note"><strong>References &amp; Canonical Links:</strong> <a href="https://www.cloudflare.com/products/artifacts/" target="_blank" rel="noopener noreferrer">Cloudflare Artifacts Product</a> · <a href="https://developers.cloudflare.com/artifacts/" target="_blank" rel="noopener noreferrer">Cloudflare Artifacts Documentation</a> · <a href="https://blog.cloudflare.com/scaling-artifacts-to-40-million-repos/" target="_blank" rel="noopener noreferrer">What we learned from scaling Git to 40 million repos in 3 months</a> · <a href="https://developers.cloudflare.com/artifacts/concepts/how-artifacts-works/" target="_blank" rel="noopener noreferrer">How Artifacts Works</a> · <a href="https://developers.cloudflare.com/artifacts/guides/artifact-fs/" target="_blank" rel="noopener noreferrer">ArtifactFS Guide</a> · <a href="https://developers.cloudflare.com/artifacts/platform/pricing/" target="_blank" rel="noopener noreferrer">Artifacts Pricing</a> · <a href="https://developers.cloudflare.com/artifacts/platform/limits/" target="_blank" rel="noopener noreferrer">Artifacts Limits</a></p>
