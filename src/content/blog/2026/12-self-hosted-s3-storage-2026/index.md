---
title: "Post-MinIO Self-Hosted S3 Storage in 2026: Comparing RustFS, Garage, SeaweedFS, Ceph RGW, Silo, and VersityGW"
description: "An honest 2026 engineering comparison of six self-hosted S3-compatible object storage alternatives to MinIO—covering license traps, minimum node footprints, RustFS's 2026 CVE wave, Garage's missing Lock/Versioning, SeaweedFS's moving parts, Ceph RGW's weight, Silo's drop-in migration, and VersityGW's stateless POSIX simplicity."
pubDate: 2026-12-02T17:32:23+01:00
category: "Engineering"
tags: ["S3", "Object Storage", "MinIO Alternative", "RustFS", "Garage", "SeaweedFS", "Ceph RGW", "Silo", "VersityGW"]
keywords: ["Self-Hosted S3 Storage 2026", "MinIO Alternatives", "S3 Compatible Object Storage", "RustFS vs SeaweedFS vs Garage", "Ceph RGW vs VersityGW", "PGSTY Silo", "Apache-2.0 vs AGPLv3", "Distributed Storage", "Cloud Architect", "Infrastructure Engineering"]
featured: false
author: "Alex.Hsiao"
readTime: "12 min read"
cardImage: "./cover.webp"
cardImageAlt: "Editorial 3x2 matrix card featuring official logos of RustFS, Garage, SeaweedFS, Ceph RGW, Silo, and VersityGW across license and minimum node footprint"
---

# Post-MinIO Self-Hosted S3 Storage in 2026: Comparing RustFS, Garage, SeaweedFS, Ceph RGW, Silo, and VersityGW

For nearly a decade, "self-hosted S3" had a reflexive default answer: deploy MinIO, point your SDKs at port 9000, and move on. That default is gone. Between MinIO's earlier relicensing from Apache-2.0 to **AGPLv3**, the deprecation of its filesystem/NAS gateway mode, and the eventual archival of its open-source community repository, infrastructure teams in 2026 face a fragmented landscape with no single drop-in universal winner. Picking the right replacement now requires evaluating five concrete engineering dimensions—**license exposure**, **minimum node quorum**, **operational complexity**, **S3 feature completeness**, and **real security track record**—rather than chasing synthetic throughput charts.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/rustfs/rustfs" target="_blank" rel="noopener noreferrer">rustfs/rustfs (GitHub)</a> · <a href="https://github.com/deuxfleurs-org/garage" target="_blank" rel="noopener noreferrer">deuxfleurs-org/garage (GitHub)</a> · <a href="https://github.com/seaweedfs/seaweedfs" target="_blank" rel="noopener noreferrer">seaweedfs/seaweedfs (GitHub)</a> · <a href="https://github.com/ceph/ceph" target="_blank" rel="noopener noreferrer">ceph/ceph (GitHub)</a> · <a href="https://github.com/pgsty/silo" target="_blank" rel="noopener noreferrer">pgsty/silo (GitHub)</a> · <a href="https://github.com/versity/versitygw" target="_blank" rel="noopener noreferrer">versity/versitygw (GitHub)</a> · <a href="/blog/2026/12-versitygw-apache-2-0/">VersityGW (Apache-2.0) Deep Dive</a></p>

<section class="mfig-lead">
  <div class="mfig-lead-head">
    <span class="card-tag">2026 LANDSCAPE // POST-MINIO REALITY CHECK</span>
    <p class="mfig-lead-kicker">There is no universal drop-in successor to MinIO—every 2026 candidate trades off licensing, minimum cluster size, S3 compliance, or operational weight.</p>
    <h3 class="mfig-lead-title">Three axes that decide your self-hosted S3 architecture.</h3>
    <p class="mfig-lead-sub">Filter out hype by matching your legal constraints, node budget, and compliance checklist before writing a single Helm chart.</p>
  </div>
  <div class="mfig-lead-grid">
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/></svg></div>
      <div class="mfig-tag">01 / LICENSE &amp; SECURITY</div>
      <h4>Permissive vs. Copyleft</h4>
      <p>Apache-2.0 (RustFS, SeaweedFS, VersityGW) avoids AGPLv3 SaaS triggers, while RustFS's 2026 CVE wave proves permissive licensing still demands strict network hardening.</p>
      <div class="mfig-meta">APACHE-2.0 · AGPLV3 · LGPL</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="16" height="16" x="4" y="4" rx="2"/><rect width="6" height="6" x="9" y="9" rx="1"/><path d="M15 2v2"/><path d="M15 20v2"/><path d="M2 15h2"/><path d="M2 9h2"/><path d="M20 15h2"/><path d="M20 9h2"/><path d="M9 2v2"/><path d="M9 20v2"/></svg></div>
      <div class="mfig-tag">02 / FOOTPRINT &amp; QUORUM</div>
      <h4>1-Node VM vs. 3-Node Cluster</h4>
      <p>VersityGW, Silo, RustFS, and SeaweedFS can run on a single host; Garage needs 3 nodes for replication, and Ceph RGW is wasteful below 3+ dedicated storage nodes.</p>
      <div class="mfig-meta">7 MIB IDLE TO MULTI-DAEMON</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/></svg></div>
      <div class="mfig-tag">03 / FEATURE COMPLETENESS</div>
      <h4>WORM, Versioning &amp; Migration</h4>
      <p>Garage lacks Object Lock, Versioning, and AWS JSON Bucket Policies; Silo boots existing MinIO xl.meta directories directly; VersityGW keeps files as plain POSIX trees.</p>
      <div class="mfig-meta">OBJECT LOCK · POSIX · XL.META</div>
    </div>
  </div>
</section>

---

## 1. Master Comparison Matrix & Architecture Spectrum

Before diving into each codebase, the table below summarizes the six primary self-hosted S3 systems teams evaluate in late 2026, paired with their real-world licensing, minimum node footprint, recent 2026 release milestones, and non-negotiable tradeoffs.

| System | License | Min Nodes | 2026 Milestone | Core Strength | Critical Tradeoff |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **RustFS** (`rustfs/rustfs`) | **Apache-2.0** | 1 Node | 1.0 GA (`2026-09-16`), `1.0.6` (`2026-11-15`), `1.0.7` (`2026-11-26`) | Zero-GC Rust throughput, MinIO-familiar ergonomics, permissive license | ~30 CVEs in 2026 (including CVSS 9.8 default RPC secret and IAM/path-traversal bugs) |
| **Garage** (`deuxfleurs-org/garage`) | **AGPLv3** | 3 Nodes (for replication) | `v1.x` / `v2.x` mature geo-distributed releases | ~7 MiB idle RSS, CRDT metadata without Raft/Paxos, resilient on WAN/edge | No Object Versioning, no Object Lock (WORM), no AWS JSON Bucket Policies |
| **SeaweedFS** (`seaweedfs/seaweedfs`) | **Apache-2.0** | 1 Node | `4.48` (`2026-09`) to `4.56` (`2026-11-30`) | Haystack-inspired `O(1)` disk lookup for billions of small files | Many moving parts (`master`, `volume`, `filer`, `s3`); some enterprise features gated |
| **Ceph RGW** (`ceph/ceph`) | **LGPL** | 3 Nodes | Continuous LTS (`Squid` / `Tentacle` era) | Battle-tested durability with Red Hat / IBM / SUSE commercial support | Massive operational and memory overhead on a single VM or small cluster |
| **Silo** (`pgsty/silo`) | **AGPLv3** | 1 Node | `RELEASE.2026-11-12T00-00-00Z` | Actively maintained MinIO fork; boots existing MinIO `xl.meta` dirs with zero copy | Carries AGPLv3 network-copyleft obligations and fork-governance dependency |
| **VersityGW** (`versity/versitygw`) | **Apache-2.0** | 1 Node | `v1.11.0` (`2026-11-06`) | Stateless Go S3 gateway (~12 MB RSS) over POSIX, ZFS, NFS, ScoutFS, or Azure | Not a distributed storage engine; relies on underlying FS for RAID/replication |

<figure class="mfig">
  <img src="/images/self-hosted-s3-storage-2026/s3-architecture-spectrum.svg" alt="Monochrome 2D architecture spectrum plotting VersityGW, Silo, RustFS, SeaweedFS, Garage, and Ceph RGW by minimum quorum footprint versus operational complexity and license type" width="880" height="410" loading="lazy" />
  <figcaption>Figure 1 — 2D Architecture Spectrum: minimum node quorum versus operational complexity across the six 2026 self-hosted S3 candidates, coded by license (Apache-2.0, AGPLv3, and LGPL).</figcaption>
</figure>

---

## 2. Interactive 2026 Decision Matrix

Use the interactive filter below to narrow down the six systems by **workload profile**, **license policy** (whether AGPLv3 is permitted), **available node count**, and **Object Lock / Versioning** requirements.

<div class="s3m-demo" data-s3m-demo data-lang="en"></div>
<script src="/js/s3-comparison-demo.js" defer></script>

---

## 3. Deep Dive: Six Systems, Honest Strengths & Production Gotchas

### 3.1 RustFS (`Apache-2.0`, Min 1 Node) — Fast Rust Engine, Heavy 2026 CVE Warning

<div class="s3-brand-head"><span class="s3-brand-logo-wrap"><img class="s3-brand-logo" src="/images/self-hosted-s3-storage-2026/icons/rustfs.svg" alt="RustFS official logo" width="360" height="61" loading="lazy" /></span><span class="s3-brand-meta">APACHE-2.0 · MIN 1 NODE · RUST</span></div>

**RustFS** (`rustfs/rustfs`) emerged as the headline permissive-license challenger to MinIO, shipping **1.0 GA on `2026-09-16`**, followed rapidly by **`1.0.6` on `2026-11-15`** and **`1.0.7` on `2026-11-26`**. Written in Rust with zero garbage-collection pauses, an Apache-2.0 license, and a familiar MinIO-inspired console and erasure-coding layout, it looks on paper like the cleanest 1-to-1 replacement for teams fleeing AGPLv3.

**The honest gotcha:** Rust's memory safety does **not** prevent logic, authentication, or configuration vulnerabilities. In 2026, RustFS experienced a major security shakedown with **roughly 30 CVEs disclosed across the year**, including several critical findings:

- **`CVE-2025-68926` (CVSS 9.8):** A hardcoded default inter-node RPC secret allowed unauthenticated remote actors able to reach internal cluster RPC ports to forge privileged cluster operations.
- **`CVE-2025-68705`:** Path traversal flaws in request/key handling that required urgent input-normalization patches.
- **`CVE-2026-22043` and `CVE-2026-73284`:** IAM policy evaluation and service-account authorization bypasses allowing privilege escalation beyond intended bucket/prefix scopes.

If you deploy RustFS in production, **do not expose it with default settings**. Upgrade to `1.0.7+` and enforce these mandatory hardening controls before accepting traffic:

1. **Set a strong, unique `RUSTFS_RPC_SECRET`:** Generate a high-entropy random secret (`openssl rand -hex 32`) across all nodes so inter-node gRPC/RPC calls cannot fall back to defaults.
2. **Firewall internal cluster & RPC ports:** Isolate inter-node RPC, metrics, and admin console ports onto a private VPC/overlay network or strict `NetworkPolicy`; only expose the S3 data-plane port behind a TLS-terminating reverse proxy.
3. **Override default `rustfsadmin` credentials immediately:** Provision dedicated, least-privilege IAM service accounts for applications and disable or rotate the bootstrap root credentials out-of-band.

### 3.2 Garage (`AGPLv3`, Min 3 Nodes for Replication) — Edge Resilience Without WORM

<div class="s3-brand-head"><span class="s3-brand-logo-wrap"><img class="s3-brand-logo s3-brand-logo--square" src="/images/self-hosted-s3-storage-2026/icons/garage.svg" alt="Garage official logo" width="128" height="128" loading="lazy" /></span><span class="s3-brand-meta">AGPLV3 · MIN 3 NODES · CRDT</span></div>

Built by the **Deuxfleurs** collective (`deuxfleurs-org/garage`), **Garage** takes a radically different approach to distributed state. Instead of running Raft or Paxos consensus for metadata, Garage uses **CRDTs (Conflict-free Replicated Data Types)** and Dynamo-style consistent hashing. An idle Garage node consumes **~7 MiB of RAM**, tolerates high-latency WAN links and heterogeneous consumer hardware, and requires **at least 3 nodes** to achieve its intended multi-zone replication model.

**The honest gotcha:** Garage intentionally omits heavy S3 enterprise features to keep its CRDT state machine small and partition-tolerant. Specifically, Garage **does not support**:

- **S3 Object Versioning** (multi-version object history and delete markers)
- **S3 Object Lock / WORM** (immutable compliance retention or legal holds)
- **AWS JSON Bucket Policies** (fine-grained cross-account/IP-conditional JSON policy documents; permissions are managed via Garage's simpler key-to-bucket allow/deny grants)

If your workloads are backup targets requiring ransomware-proof Object Lock (`--object-lock-enabled-for-bucket`), Terraform/CI state buckets relying on versioning, or multi-tenant apps expecting IAM JSON bucket policies, Garage will block you. For static web hosting, Mastodon/Matrix media, or geo-distributed small clusters, however, its 7 MiB footprint is unmatched.

### 3.3 SeaweedFS (`Apache-2.0`, Min 1 Node) — `O(1)` Small-File Speed vs. Moving Parts

<div class="s3-brand-head"><span class="s3-brand-logo-wrap"><img class="s3-brand-logo s3-brand-logo--square" src="/images/self-hosted-s3-storage-2026/icons/seaweedfs.avif" alt="SeaweedFS official logo" width="256" height="256" loading="lazy" /></span><span class="s3-brand-meta">APACHE-2.0 · MIN 1 NODE · HAYSTACK O(1)</span></div>

**SeaweedFS** (`seaweedfs/seaweedfs`)—shipping **`4.48` in September 2026** and **`4.56` on `2026-11-30`**—is modeled on Facebook's **Haystack** paper. Instead of storing one inode per tiny object on a local filesystem, SeaweedFS packs objects into large sequential volume files and tracks offsets in memory, achieving **`O(1)` disk seeks** even when serving billions of small thumbnails, ML training shards, or log chunks. It runs under **Apache-2.0** and can start as a single-node all-in-one binary (`weed server`).

**The honest gotcha:** Once you scale beyond a single-node `weed server`, SeaweedFS's architecture splits into multiple distinct roles—**`master`** (volume topology & IDs), **`volume`** (raw data storage), **`filer`** (directory/metadata store backed by LevelDB, Postgres, TiKV, or Redis), and **`s3`** (the S3 protocol gateway). Keeping `filer` metadata databases healthy, tuning compaction/erasure coding, and managing four separate daemon lifecycles introduces real operational surface area. Additionally, while the core remains Apache-2.0, **some advanced enterprise governance and multi-region management features live in the commercial enterprise edition**, so verify your exact feature list against the open-source tree before committing.

### 3.4 Ceph RGW (`LGPL`, Min 3 Nodes) — Enterprise Gold Standard, Single-VM Overkill

<div class="s3-brand-head"><span class="s3-brand-logo-wrap"><img class="s3-brand-logo" src="/images/self-hosted-s3-storage-2026/icons/ceph.svg" alt="Ceph official logo" width="154" height="42" loading="lazy" /></span><span class="s3-brand-meta">LGPL · MIN 3 NODES · RADOS</span></div>

**Ceph Object Gateway (RADOS Gateway / RGW)** (`ceph/ceph`) is the undisputed heavyweight of open-source object storage. Licensed under **LGPL**, it sits atop RADOS with mature erasure coding, multi-site active-active replication, Object Lock, Versioning, STS/OIDC federation, and full commercial SLA backing from **Red Hat, IBM, and SUSE**.

**The honest gotcha:** Ceph is designed for **multi-rack, dedicated storage clusters** (minimum **3 physical nodes**, and practically 3+ OSDs, MONs, MGRs, and RGWs). Trying to shoehorn Ceph RGW onto a single VM or a small 2-node Docker Compose stack results in massive memory, CPU, and operational waste—you end up babysitting MON quorum, PG scrubbing, and OSD recovery daemons for a workload that a single stateless binary could serve in 15 MB of RAM. Choose Ceph when you are building a multi-hundred-terabyte shared storage foundation with a dedicated platform team; skip it for single-node or lightweight app deployments.

### 3.5 Silo (`AGPLv3`, Min 1 Node) — Zero-Migration Continuity for Existing MinIO Fleets

<div class="s3-brand-head"><span class="s3-brand-logo-wrap"><img class="s3-brand-logo" src="/images/self-hosted-s3-storage-2026/icons/silo.svg" alt="Silo official logo" width="1500" height="570" loading="lazy" /></span><span class="s3-brand-meta">AGPLV3 · MIN 1 NODE · MINIO FORK</span></div>

**Silo** (`pgsty/silo`), maintained by the **Pigsty** team with active releases such as **`RELEASE.2026-11-12T00-00-00Z`**, is an actively maintained fork of MinIO focused on **drop-in operational continuity**. Its killer feature is binary compatibility with MinIO's on-disk format: **Silo can boot directly against an existing MinIO data directory and `xl.meta` erasure-coded layout** without copying terabytes of objects across the network.

**The honest gotcha:** Silo inherits MinIO's **AGPLv3** license. If your legal or compliance team banned MinIO specifically because of AGPLv3 network-copyleft risk in a SaaS or commercial appliance, Silo does **not** solve the licensing issue—it solves the **upstream maintenance and CVE patching** issue while buying you zero-downtime migration time. For internal enterprise infrastructure where AGPLv3 is acceptable, Silo is the fastest possible exit ramp off an archived MinIO binary.

### 3.6 VersityGW (`Apache-2.0`, Min 1 Node) — Stateless POSIX Simplicity

<div class="s3-brand-head"><span class="s3-brand-logo-wrap"><img class="s3-brand-logo" src="/images/self-hosted-s3-storage-2026/icons/versitygw.svg" alt="Versity official logo" width="150" height="53" loading="lazy" /></span><span class="s3-brand-meta">APACHE-2.0 · MIN 1 NODE · POSIX GATEWAY</span></div>

**VersityGW** (`versity/versitygw`, latest **`v1.11.0` on `2026-11-06`**) takes the cleanest possible path for teams that already have reliable storage: **it is a stateless Go S3 translation gateway, not a distributed storage engine**. Consuming roughly **~12 MB of RSS** at idle and licensed under **Apache-2.0**, VersityGW exposes local NVMe, ZFS, NFS, CephFS, ScoutFS, or Azure Blob directly as S3 endpoints—leaving your files readable as ordinary POSIX directories and files with zero proprietary blob lock-in.

For a full architectural breakdown, official `s3bench` throughput numbers, backend flags, and an interactive CLI builder, read our companion [**VersityGW (Apache-2.0) Deep Dive**](/blog/2026/12-versitygw-apache-2-0/).

---

## 4. Scenario-Based Selection Playbook

Rather than picking a single "winner," map your deployment directly to one of these six production scenarios:

1. **You already have ZFS, NFS, CephFS, or local NVMe and want Apache-2.0 + zero lock-in:** Deploy **VersityGW** (`1+` stateless nodes behind HAProxy/NGINX). Your files stay plain POSIX files, and upgrading or removing the gateway never requires data migration.
2. **You have terabytes of live MinIO `xl.meta` data and need an immediate security-patched binary:** Boot **Silo** directly against your existing MinIO volumes (assuming **AGPLv3** is cleared by your legal team for internal use).
3. **You need an Apache-2.0 distributed erasure-coded store with MinIO-like ergonomics:** Deploy **RustFS `1.0.7+`**, **but** treat `RUSTFS_RPC_SECRET`, private RPC port firewalling, and `rustfsadmin` replacement as mandatory Day-0 deployment gates.
4. **You store billions of tiny objects (1 KB–100 KB) under Apache-2.0:** Choose **SeaweedFS**, budgeting engineering time to monitor its `master`, `volume`, `filer`, and `s3` components cleanly.
5. **You run 3+ low-power or geo-distributed edge nodes with unreliable WAN links (and no WORM/Versioning need):** Choose **Garage** for its ~7 MiB footprint and CRDT resilience.
6. **You are building a multi-rack, multi-hundred-TB enterprise storage cloud with full WORM/IAM and commercial support:** Deploy **Ceph RGW** on dedicated 3+ node hardware.

<p class="mfig-source-note"><span class="mfig-source-label">CANONICAL REFERENCES</span> <a href="https://github.com/rustfs/rustfs" target="_blank" rel="noopener noreferrer">rustfs/rustfs (GitHub)</a> · <a href="https://github.com/deuxfleurs-org/garage" target="_blank" rel="noopener noreferrer">deuxfleurs-org/garage (GitHub)</a> · <a href="https://github.com/seaweedfs/seaweedfs" target="_blank" rel="noopener noreferrer">seaweedfs/seaweedfs (GitHub)</a> · <a href="https://github.com/ceph/ceph" target="_blank" rel="noopener noreferrer">ceph/ceph (GitHub)</a> · <a href="https://github.com/pgsty/silo" target="_blank" rel="noopener noreferrer">pgsty/silo (GitHub)</a> · <a href="https://github.com/versity/versitygw" target="_blank" rel="noopener noreferrer">versity/versitygw (GitHub)</a> · <a href="/blog/2026/12-versitygw-apache-2-0/">VersityGW (Apache-2.0) Deep Dive</a></p>
