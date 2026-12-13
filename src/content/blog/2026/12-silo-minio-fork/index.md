---
title: "PGSTY Silo (AGPLv3) Deep Dive: Zero-Migration Continuity for Existing MinIO Fleets"
description: "An engineering deep dive into PGSTY Silo (RELEASE.2026-11-12T00-00-00Z, AGPLv3): booting directly against existing MinIO xl.meta and .minio.sys directories, preserving MINIO_* runtime compatibility, restoring silo-console v2.7.2 and mcli, Pigsty pgBackRest integration, and AGPLv3 governance."
pubDate: 2026-12-03T00:53:01+01:00
category: "Engineering"
tags: ["Silo", "MinIO Fork", "S3", "Object Storage", "AGPLv3", "Pigsty", "Go"]
keywords: ["PGSTY Silo", "MinIO Fork AGPLv3", "S3 Compatible Storage", "xl.meta Zero-Migration", "Pigsty pgBackRest", "Object Storage Continuity", "Self-Hosted S3 2026", "Distributed Storage", "Database & Storage Engineer", "Infrastructure Architecture"]
featured: false
author: "Alex.Hsiao"
readTime: "9 min read"
cardImage: "./cover.webp"
cardImageAlt: "PGSTY Silo AGPLv3 cover featuring official Silo logo and zero-migration drop-in continuity over xl.meta and .minio.sys"
---

# PGSTY Silo (AGPLv3) Deep Dive: Zero-Migration Continuity for Existing MinIO Fleets

When an organization is already running terabytes or petabytes of production objects on MinIO, rewriting the storage layer is rarely a weekend project. Switching to a different object store—whether Ceph RGW, Garage, SeaweedFS, or a POSIX gateway like VersityGW—requires provisioning parallel capacity, draining and re-syncing buckets over the network, and re-validating IAM policies, lifecycle rules, and backup tooling. **PGSTY Silo** (`pgsty/silo`) takes a fundamentally different path: it is an actively maintained, community-governed fork of MinIO under **AGPLv3** engineered for **zero-migration operational continuity**. Instead of forcing an object-by-object export, Silo boots directly against existing MinIO `xl.meta` erasure-coded drives and `.minio.sys` metadata directories while preserving `MINIO_*` environment variables, `/minio/*` management routes, `mcli`, and the restored **Silo Console (`v2.7.2`)**.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/pgsty/silo" target="_blank" rel="noopener noreferrer">pgsty/silo (GitHub)</a> · <a href="https://silo.pgsty.com/" target="_blank" rel="noopener noreferrer">PGSTY Silo Official Documentation</a> · <a href="https://github.com/pgsty/silo/releases/tag/RELEASE.2026-11-12T00-00-00Z" target="_blank" rel="noopener noreferrer">Silo RELEASE.2026-11-12T00-00-00Z</a> · <a href="https://silo.pgsty.com/compatibility/migration/" target="_blank" rel="noopener noreferrer">Migrate from MinIO to Silo</a> · <a href="https://silo.pgsty.com/about/manifesto/" target="_blank" rel="noopener noreferrer">The PGSTY SILO Manifesto</a> · <a href="https://pigsty.io/docs/minio/" target="_blank" rel="noopener noreferrer">Pigsty MINIO Module Docs</a> · <a href="/blog/2026/12-self-hosted-s3-storage-2026/">Post-MinIO Self-Hosted S3 Storage in 2026</a></p>

<div class="s3-brand-head"><span class="s3-brand-logo-wrap"><img class="s3-brand-logo" src="/images/silo-minio-fork/silo-logo.svg" alt="Silo official logo" width="1500" height="570" loading="lazy" /></span><span class="s3-brand-meta">AGPLV3 · MIN 1 NODE · DROP-IN XL.META</span></div>

<section class="mfig-lead">
  <div class="mfig-lead-head">
    <span class="card-tag">30-SECOND TL;DR // PGSTY SILO (RELEASE.2026-11-12T00-00-00Z)</span>
    <p class="mfig-lead-kicker">A drop-in, security-patched continuation of MinIO that reuses your existing erasure-coded volumes in place, restores the full Console and CLI toolchain, and locks AGPLv3 governance with DCO-only ownership.</p>
    <h3 class="mfig-lead-title">Three pillars of PGSTY Silo's continuity model.</h3>
    <p class="mfig-lead-sub">In-place xl.meta compatibility, restored Console v2.7.2 + mcli, and verifiable AGPLv3 release hygiene.</p>
  </div>
  <div class="mfig-lead-grid">
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/></svg></div>
      <div class="mfig-tag">01 / ZERO-COPY CUTOVER</div>
      <h4>Boot on existing xl.meta</h4>
      <p>Reuses MinIO erasure-coded volumes and .minio.sys metadata in place. Keeps MINIO_* env vars, port 9000, /minio/* routes, and minio_* metrics.</p>
      <div class="mfig-meta">IN-PLACE · NO RE-SYNC</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="14" x="3" y="4" rx="2"/><path d="M8 20h8"/><path d="M12 16v4"/></svg></div>
      <div class="mfig-tag">02 / RESTORED TOOLCHAIN</div>
      <h4>Console v2.7.2 + mcli</h4>
      <p>Ships embedded silo-console v2.7.2, mcli 20261112, silo-pkg 3.16.1, and KES 20261026—with upstream SUBNET and call-home telemetry stripped.</p>
      <div class="mfig-meta">GO 1.27.4 · HELM 7.0.5</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/></svg></div>
      <div class="mfig-tag">03 / AGPLV3 GOVERNANCE</div>
      <h4>DCO-only, no CLA</h4>
      <p>Retains AGPLv3 with no copyright aggregation. Ships SHA-256 checksums, SPDX SBOMs, Sigstore manifests, and GitHub build provenance.</p>
      <div class="mfig-meta">SBOM · SIGSTORE · DCO</div>
    </div>
  </div>
</section>

---

## 1. Why Silo Exists: Solving the Post-MinIO Continuity Gap

In our [Post-MinIO Self-Hosted S3 Storage in 2026](/blog/2026/12-self-hosted-s3-storage-2026/) comparison, we separated S3 alternatives into two distinct buckets: **clean-slate replacements** (such as VersityGW, Garage, SeaweedFS, and Ceph RGW) and **in-place continuity**. When upstream MinIO stripped community console features, tightened commercial boundaries, and eventually archived its open-source repository, operators running live `xl.meta` clusters were left with an uncomfortable choice:

- Stay on an unpatched, archived binary and accumulate unmitigated CVEs, or
- Stand up a brand-new storage cluster and migrate terabytes of objects, bucket policies, versioning histories, and `pgBackRest` / CI integrations under pressure.

Maintained under the **PGSTY** organization (the team behind the open-source PostgreSQL distribution **Pigsty**), **Silo** was created in early 2026 to give existing MinIO fleets an immediate, non-disruptive exit ramp. Its premise is explicit in **Article 2 of the PGSTY SILO Manifesto**: *"The product and its trademark are renamed; the protocol and your data are not."*

---

## 2. Zero-Migration On-Disk & Runtime Compatibility

Silo's core engineering contract is **binary and on-disk continuity** with compatible MinIO erasure deployments. Rather than inventing a new chunk format or metadata store, Silo preserves the exact layout your drives already hold.

### What Stays Identical

According to the official [Migrate from MinIO to Silo](https://silo.pgsty.com/compatibility/migration/) specification, the following surfaces remain unchanged across a cutover:

- **On-disk erasure layout & metadata:** Object layouts, erasure-coding formats, `xl.meta` headers, and the `.minio.sys` metadata directory are reused directly in place. Existing buckets, object versions, IAM users, access keys, policies, lifecycle rules, and server-side encryption configurations remain active.
- **S3 API & CLI:** Standard S3 APIs, SigV4 signing, presigned URLs, AWS SDKs, and `mc` / `mcli` workflows continue operating without application code changes.
- **Network & volume mounts:** Endpoint hostnames, S3 API port **`9000`**, Console port **`9001`**, and container/host data volume mount paths remain unchanged.
- **Runtime configuration:** Existing **`MINIO_*`** environment variables and server CLI flags continue to work verbatim.
- **Observability & policy namespaces:** **`/minio/*`** HTTP routes (including `/minio/metrics/v3`), **`x-minio-*`** response headers, **`minio_*`** Prometheus metric names, and **`arn:minio:*`** / **`minio:s3`** IAM policy namespaces keep their exact spelling.

### What Changes During Cutover

Silo intentionally renames the product identity and removes upstream phone-home paths:

| Dimension | Upstream MinIO | PGSTY Silo (`20261112`) |
| :--- | :--- | :--- |
| **Container Image** | `minio/minio`, `quay.io/minio/minio`, `pgsty/minio` | **`docker.io/pgsty/silo`** |
| **Binary & Systemd Service** | `minio` | **`silo`** |
| **Default Config Dir (fresh)** | `~/.minio` | **`~/.silo`** (existing `~/.minio/certs` still honored) |
| **Self-Updater & Call-Home** | `mc admin update`, SUBNET, call-home | **Removed** — upgrades via packages, containers, or orchestrator |
| **Branding** | MinIO banners, Console, logs | **Silo** banners, Console UI, logs, and docs |

> [!IMPORTANT]
> **Always take an offline consistent backup before switching binaries.** Although Silo reuses data volumes in place without re-copying objects, server startup, background healing, and subsequent writes can update persistent metadata inside `.minio.sys` (such as IAM revocation records or bucket configurations). Review the release notes' tested rollback scope before cutting over production clusters.

### Verified Single-Node Field Report

Silo's migration documentation cites a community production cutover (`SILO #228`, documented on `2026-09-26` by `@yupoet`) upgrading a single-node, single-drive Docker Compose deployment (`xl-single` via `server /data`) from MinIO `RELEASE.2025-10-15T17-29-55Z` directly to Silo `RELEASE.2026-09-16T00-00-00Z`. Across ~5,900 objects (~34,000 underlying storage chunks), the existing volume mounted cleanly with zero errors, and multipart uploads, reads, listing, and deletion checks passed immediately. Note that legacy `fs` (non-erasure filesystem) mode—already removed in upstream MinIO—is not supported; deployments still on legacy `fs` must migrate to erasure mode (`xl-single` or multi-drive) first.

---

## 3. Security & Correctness in `RELEASE.2026-11-12T00-00-00Z`

An active fork is only worth running if it ships timely security fixes and storage correctness patches without breaking backward compatibility. **`RELEASE.2026-11-12T00-00-00Z`** (built with **Go 1.27.4**, package version `20261112000000.0.0`, Helm chart `7.0.5`) demonstrates Silo's release discipline across both security advisories and deep storage engine fixes:

### Security Advisories Addressed

- **`SN-2026-020` (Critical):** Rejects dot-segment, backslash, control-character, and non-canonical keys in S3 `DeleteObjects` across single-pool and multi-pool deployments; routes explicit `VersionId` and unaddressed deletes that could replace a locked `null` version through single-object validation; enforces Object Lock across suspended or prefix-excluded replication targets.
- **`SN-2026-021` & `SN-2026-025` (High):** Preserves existing service-account inline session policies when `UpdateServiceAccount` omits `newPolicy`, replicates stored service-account policy modes across sites, preserves disabled service-account/group status during `ImportIAM`, and normalizes versionless inline policies to `"2012-10-17"`.
- **`SN-2026-022` (Critical):** Authenticates `DeleteObjectTagging` before local lookup or replication proxying, authorizes stored tags across active-active replicas before proxied `?tagging` operations (failing closed on unreadable targets), and gates `x-amz-tagging-count` and `X-Amz-Object-Lock-*` headers on local and proxied `GET`/`HEAD`.
- **`SN-2026-023` (High):** Enforces the 15-minute `X-Amz-Date` clock-skew window and signed-header coverage on `Authorization`-authenticated `STREAMING-UNSIGNED-PAYLOAD-TRAILER` uploads while keeping anonymous public-bucket streams intact.
- **`SN-2026-024` (High):** Authorizes `GetObjectAttributes` and read-only `.zip` extraction (`x-minio-extract: true`) against stored `UserTags`, requires `s3:GetObject` on the archive before member listing, and keeps read-time `.zip` index construction strictly in memory.

### Storage, Lifecycle & Rebalance Fixes

Beyond CVE remediation, `RELEASE.2026-11-12T00-00-00Z` resolves subtle multi-year MinIO storage edge cases:

- **Compressed + encrypted ranged reads (`#352`):** Fixes indexed sub-block byte-range reads on objects that are both server-side compressed (`.zstd` / `.s2`) and encrypted (`SSE-S3` / `SSE-C` / `SSE-KMS`) instead of returning `500 InternalError`.
- **Lifecycle & restore revision identity (`#332`, `#344`):** Unifies revision keys across pre-`2024-04-28` MinIO headers, healed drives, and `xlFlagUsesDataDir` differences so lifecycle expiration and native restore generation checks do not stall permanently.
- **Pool decommission & rebalance (`#334`, `#335`):** Repeats bucket drain passes when source removals expose nested child keys, counts lifecycle expirations as progress, tolerates offline drives within read quorum, and fails closed when physical metadata remains.

Every Silo release ships with **SHA-256 checksums, SPDX SBOMs, Sigstore-signed manifests, and GitHub build provenance**, allowing security teams to verify artifacts end-to-end without trusting a central vendor binary.

---

## 4. Restoring the Full Ecosystem: `silo-console` v2.7.2, `mcli`, and `silo-pkg`

One of the sharpest pain points in late-stage upstream MinIO was the progressive stripping of the open-source web console. Silo restores the complete, self-contained operational stack in a single release matrix:

- **Silo Server (`20261112`)** — core S3/Admin API server (`RELEASE.2026-11-12T00-00-00Z`).
- **Embedded Silo Console (`v2.7.2`)** — full administrative web UI on port `9001` for bucket browsing, object inspection, IAM policies, access keys, site replication, event notifications, and live cluster metrics.
- **`mcli` (`20261112`)** — compatible CLI client preserving standard `mc` workflows (`mcli ls`, `mcli admin`, etc.).
- **`silo-pkg` (`3.16.1`)** & **KES (`20261026`)** — native RPM/DEB packaging and Key Encryption Service support for SSE-KMS.

<figure class="mfig">
  <img src="/images/silo-minio-fork/console-metrics.avif" alt="Silo Console v2.7.2 Metrics view showing buckets, objects, online servers and drives, erasure health, and /data/minio drive capacity" width="1200" height="784" loading="lazy" />
  <figcaption>Figure 1 — Embedded Silo Console (v2.7.2) Metrics dashboard: displaying erasure health, bucket/object counts, and underlying /data/minio drive capacity with zero external dashboard containers required. Source: PGSTY Silo official documentation.</figcaption>
</figure>

<figure class="mfig">
  <img src="/images/silo-minio-fork/console-login.avif" alt="Silo Object Storage Console login screen with Keep the S3 Interface, Own the Object Store slogan and Community maintained MinIO, forked by Pigsty AGPLv3 attribution" width="1200" height="854" loading="lazy" />
  <figcaption>Figure 2 — Silo Object Storage Console login screen: retaining the familiar administrative workflow and external authentication methods while clearly branding the community-maintained AGPLv3 fork. Source: PGSTY Silo official documentation.</figcaption>
</figure>

---

## 5. Pigsty `MINIO` Module & `pgBackRest` Integration

Because Silo is maintained by the **Pigsty** team, it serves as the default S3-compatible object store inside Pigsty's **`MINIO` compatibility module**—most commonly used as a high-speed remote **`pgBackRest` backup repository** for PostgreSQL clusters.

In Pigsty's current documentation (`pigsty.io/docs/minio/`), the module retains the `MINIO` / `minio_*` parameter namespace so existing inventories do not break, while `minio_type` accepts **`silo`** (older `minio` and `rustfs` values are rejected during identity validation):

```yaml
minio:
  hosts:
    10.10.10.10: { minio_seq: 1 }
  vars:
    minio_cluster: minio
    minio_type: silo
```

Deploying with `./minio.yml -l minio` supports four standard topologies—**SNSD** (Single-Node Single-Disk), **SNMD** (Single-Node Multi-Disk), **MNSD** (Multi-Node Single-Disk), and **MNMD** (Multi-Node Multi-Disk for production HA)—while automatically issuing TLS certificates via the Pigsty CA and scraping Prometheus metrics from `/minio/metrics/v3` into built-in Grafana dashboards.

---

## 6. AGPLv3 Governance, the Silo Manifesto, and Honest Trade-Offs

For teams burned by sudden license changes or feature paywalls, governance matters as much as code. The [PGSTY SILO Manifesto](https://silo.pgsty.com/about/manifesto/) establishes three structural guarantees that go beyond verbal promises:

1. **No CLA, DCO-only ownership (Article 3):** Contributions require only Developer Certificate of Origin (DCO) sign-off, with **no Contributor License Agreement** and **no copyright aggregation**. Because no single entity holds unified copyright, nobody—including PGSTY—can unilaterally relicense Silo away from **AGPLv3**.
2. **Append-only "Never List" (Article 5):** Silo commits never to move existing features behind a paywall, put a registration/login wall in front of downloads, ship telemetry/call-home code, require a CLA, or change the license. Weakening any manifesto article requires 90 days' public notice, and Article 5 is permanently append-only.
3. **Continuity & Exit Plan (Article 9):** Repositories live under the `pgsty` organization rather than a personal account, builds are provenance-attested, and if active maintenance stops for six months, the maintainers commit to announcing it publicly and archiving cleanly rather than letting the repo rot silently.

### The Honest Gotcha: AGPLv3 Still Applies

Silo solves **upstream abandonment, CVE patching, and Console restoration**—it does **not** remove **AGPLv3**. While PGSTY's stated position (not legal advice) is that talking to Silo over its network S3 API does not make your client application a derivative work, organizations whose legal teams enforce a blanket ban on AGPLv3 binaries—especially inside commercial appliances or redistributed SaaS control planes—must still choose a permissively licensed alternative such as **VersityGW (`Apache-2.0`)**, **SeaweedFS (`Apache-2.0`)**, or **RustFS (`Apache-2.0`)**.

### Summary: When to Choose Silo

- **Choose PGSTY Silo** when you already run MinIO (`xl.meta` / `.minio.sys`) in internal enterprise infrastructure where **AGPLv3** is cleared, and you want **zero-copy, zero-downtime continuity**, restored **Console `v2.7.2` + `mcli`**, and **Pigsty / `pgBackRest`** integration with active security advisories.
- **Choose VersityGW or another Apache-2.0 store** when **AGPLv3** is a legal blocker, or when you want a stateless S3 translation layer directly over plain POSIX directories without an erasure-coded object engine.

<p class="mfig-source-note"><span class="mfig-source-label">CANONICAL REFERENCES</span> <a href="https://github.com/pgsty/silo" target="_blank" rel="noopener noreferrer">pgsty/silo (GitHub)</a> · <a href="https://silo.pgsty.com/" target="_blank" rel="noopener noreferrer">PGSTY Silo Official Documentation</a> · <a href="https://github.com/pgsty/silo/releases/tag/RELEASE.2026-11-12T00-00-00Z" target="_blank" rel="noopener noreferrer">Silo RELEASE.2026-11-12T00-00-00Z</a> · <a href="https://silo.pgsty.com/compatibility/migration/" target="_blank" rel="noopener noreferrer">Migrate from MinIO to Silo</a> · <a href="https://silo.pgsty.com/about/manifesto/" target="_blank" rel="noopener noreferrer">The PGSTY SILO Manifesto</a> · <a href="https://pigsty.io/docs/minio/" target="_blank" rel="noopener noreferrer">Pigsty MINIO Module Docs</a> · <a href="/blog/2026/12-self-hosted-s3-storage-2026/">Post-MinIO Self-Hosted S3 Storage in 2026</a></p>
