---
title: "Garage (AGPLv3) Deep Dive: CRDT Geo-Distributed S3 in ~7 MiB Idle RAM—And Its Intentional S3 Trade-Offs"
description: "An engineering deep dive into Deuxfleurs Garage (v2.6.0 / v3.0.0-beta1, AGPLv3): leaderless Dynamo hash ring + CRDT metadata, 1-RTT WAN resilience, ~7 MiB idle footprint, built-in Web Admin UI, official WAN latency benchmarks, and explicit S3 gaps (no Versioning, Object Lock, or JSON Bucket Policies)."
pubDate: 2026-12-03T00:52:58+01:00
category: "Engineering"
tags: ["Garage", "S3", "Object Storage", "AGPLv3", "CRDT", "Rust", "Distributed Systems"]
keywords: ["Garage S3", "Deuxfleurs Garage", "S3 Object Storage", "CRDT", "Dynamo Hash Ring", "Geo-Distributed Storage", "AGPLv3", "Rust Distributed Systems", "Infrastructure Engineer", "Cloud Storage Architecture"]
featured: false
author: "Alex.Hsiao"
readTime: "10 min read"
cardImage: "./cover.webp"
cardImageAlt: "Garage AGPLv3 cover featuring official Garage logo, 256-partition Dynamo ring, CRDT metadata, and 3-site geo-distributed S3 architecture"
---

# Garage (AGPLv3) Deep Dive: CRDT Geo-Distributed S3 in ~7 MiB Idle RAM—And Its Intentional S3 Trade-Offs

Most distributed S3-compatible object stores assume a single low-latency datacenter: fast switches, homogeneous servers, and a Raft or Paxos consensus group that coordinates metadata writes across nodes. **Garage**—built in Rust by the **Deuxfleurs** collective under **AGPLv3**—rejects that assumption. Designed for small, geo-distributed clusters running on heterogeneous hardware across wide-area networks, Garage pairs a leaderless **256-partition Dynamo consistent hash ring** with **CRDTs (Conflict-free Replicated Data Types)** for metadata, achieving an idle footprint of **~7 MiB of RAM** and **1-RTT WAN resilience**. That simplicity comes with deliberate, well-documented S3 exclusions—no Object Versioning, no Object Lock (WORM), and no AWS JSON Bucket Policies—that every infrastructure team must check before committing.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://garagehq.deuxfleurs.fr/" target="_blank" rel="noopener noreferrer">Garage Official Site</a> · <a href="https://git.deuxfleurs.fr/Deuxfleurs/garage" target="_blank" rel="noopener noreferrer">Deuxfleurs/garage (Forgejo)</a> · <a href="https://github.com/deuxfleurs-org/garage" target="_blank" rel="noopener noreferrer">deuxfleurs-org/garage (GitHub)</a> · <a href="https://garagehq.deuxfleurs.fr/documentation/design/internals/" target="_blank" rel="noopener noreferrer">Garage Internals Documentation</a> · <a href="https://garagehq.deuxfleurs.fr/documentation/design/benchmarks/" target="_blank" rel="noopener noreferrer">Garage Official Benchmarks</a> · <a href="https://garagehq.deuxfleurs.fr/documentation/reference-manual/s3-compatibility/" target="_blank" rel="noopener noreferrer">Garage S3 Compatibility Reference</a> · <a href="https://git.deuxfleurs.fr/Deuxfleurs/garage/releases/tag/v2.6.0" target="_blank" rel="noopener noreferrer">Garage v2.6.0 Release</a> · <a href="https://git.deuxfleurs.fr/Deuxfleurs/garage/releases/tag/v3.0.0-beta1" target="_blank" rel="noopener noreferrer">Garage v3.0.0-beta1 Release</a> · <a href="/blog/2026/12-self-hosted-s3-storage-2026/">Post-MinIO Self-Hosted S3 Storage in 2026</a></p>

<div class="s3-brand-head"><span class="s3-brand-logo-wrap"><img class="s3-brand-logo s3-brand-logo--square" src="/images/garage-s3-agplv3/garage-logo.svg" alt="Garage official logo" width="128" height="128" loading="lazy" /></span><span class="s3-brand-meta">AGPLV3 · MIN 3 NODES · CRDT + DYNAMO RING</span></div>

<section class="mfig-lead">
  <div class="mfig-lead-head">
    <span class="card-tag">30-SECOND TL;DR // DEUXFLEURS GARAGE (v2.6.0 / v3.0.0-beta1)</span>
    <p class="mfig-lead-kicker">A leaderless, Rust-based S3 object store engineered for 3+ site geo-distributed clusters on modest hardware—without Raft/Paxos consensus overhead.</p>
    <h3 class="mfig-lead-title">Three engineering realities that define Garage.</h3>
    <p class="mfig-lead-sub">Tiny memory footprint, WAN-friendly 1-RTT semantics, and explicit S3 feature boundaries.</p>
  </div>
  <div class="mfig-lead-grid">
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 3v4"/><path d="M12 17v4"/><path d="M3 12h4"/><path d="M17 12h4"/></svg></div>
      <div class="mfig-tag">01 / LEADERLESS ARCHITECTURE</div>
      <h4>Dynamo Ring + CRDTs</h4>
      <p>256-partition consistent hash ring and CRDT metadata replace Raft/Paxos. An idle node uses ~7 MiB of RAM and requires at least 3 nodes for replication.</p>
      <div class="mfig-meta">~7 MIB IDLE · MIN 3 NODES</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg></div>
      <div class="mfig-tag">02 / WAN RESILIENCE</div>
      <h4>1-RTT Geo-Distributed S3</h4>
      <p>Avoids multi-round leader consensus stalls across high-latency links, keeping PutObject, GetObject, and RemoveObject fast over 100ms+ RTT WANs.</p>
      <div class="mfig-meta">3-SITE QUORUM · WEB ADMIN UI</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/></svg></div>
      <div class="mfig-tag">03 / LICENSE &amp; S3 GAPS</div>
      <h4>AGPLv3 &amp; No WORM / Versioning</h4>
      <p>Shipped under AGPLv3 with active v2.6.0 and v3.0.0-beta1 releases. Intentionally omits Object Versioning, Object Lock, and AWS JSON Bucket Policies.</p>
      <div class="mfig-meta">NO LOCK · NO JSON POLICIES</div>
    </div>
  </div>
</section>

---

## 1. Why Garage Exists: Leaderless Dynamo Ring + CRDTs Without Raft/Paxos

In our [2026 Post-MinIO Self-Hosted S3 comparison](/blog/2026/12-self-hosted-s3-storage-2026/), Garage stood out as the only distributed storage engine designed from the ground up for **geo-distributed, heterogeneous clusters** rather than uniform racks in a single datacenter. Originally created by the Deuxfleurs collective to self-host static sites, email attachments, and community media across recycled servers in separate locations, Garage continues to evolve actively through **`v2.6.0`** and **`v3.0.0-beta1`**.

Instead of relying on a single-leader consensus protocol like Raft or Paxos for metadata coordination, Garage combines two classical distributed-systems primitives:

- **256-partition Dynamo consistent hash ring:** Cluster storage is divided into 256 fixed partitions mapped across nodes and availability zones. Any node can accept an incoming S3 request and route reads or writes directly to the responsible storage nodes using quorum semantics—there is no metadata leader to elect or overload.
- **CRDTs (Conflict-free Replicated Data Types) for metadata:** Bucket state, access keys, and object index metadata are modeled as CRDTs. Because CRDT merges are associative, commutative, and idempotent, nodes can exchange state asynchronously over flaky or high-latency WAN links and converge deterministically without distributed locks.
- **~7 MiB idle RAM footprint:** Written in Rust without a garbage collector or heavy JVM/C++ runtime overhead, an idle Garage daemon consumes roughly **7 MiB of RSS**, making it viable on small VPS instances, ARM boards, or older repurposed hardware alongside other services.
- **Minimum 3 nodes for replication:** While a single-node setup can be used for local testing, Garage's intended multi-zone replication model requires **at least 3 nodes** (typically spread across 3 sites or availability zones) so quorums can tolerate a node or link outage.

---

## 2. 1-RTT WAN Resilience & Official Latency Benchmarks

Consensus-backed object stores pay a steep latency tax when nodes are separated by wide-area networks. Every mutating operation that must serialize through a Raft leader—or wait for multi-round coordination across datacenters—multiplies the underlying WAN round-trip time (RTT).

Garage's leaderless Dynamo + CRDT design avoids that bottleneck. Because any node can coordinate a request in a single round-trip (**1-RTT**) to the partition's replica nodes—and read-only metadata lookups such as `ListBuckets` can be served from local CRDT state—latency stays tightly bounded even when inter-node RTT climbs to 100 ms with jitter.

The two official Garage benchmark charts below (published in the [Garage Benchmarks documentation](https://garagehq.deuxfleurs.fr/documentation/design/benchmarks/) comparing `garage 0.5.0` against `minio RELEASE.2021-11-24T23-19-33Z` under simulated 100 ms RTT + 20 ms jitter with no contention) illustrate the structural difference:

<figure class="mfig">
  <img src="/images/garage-s3-agplv3/endpoint-latency.avif" alt="Official Garage benchmark chart showing S3 endpoint latency across 100 measurements on 5 nodes with 100ms RTT and 20ms jitter: Garage 0.5.0 vs MinIO RELEASE.2021-11-24T23-19-33Z for removeobject, putobject, listobjects, listbuckets, and getobject" width="1200" height="660" loading="lazy" />
  <figcaption>Figure 1 — Official simulated WAN benchmark (5 nodes, 100 ms RTT + 20 ms jitter, 100 measurements, no contention). Garage's leaderless 1-RTT path keeps removeobject, putobject, listbuckets, and getobject mean latency dramatically lower than consensus-heavy alternatives. Source: Garage Official Benchmarks.</figcaption>
</figure>

Across the 5-node WAN simulation, `garage` completes `putobject` and `getobject` in roughly one RTT (~120–130 ms mean) and serves `listbuckets` locally near 0 ms, whereas `minio` averages over 500 ms on `getobject` and over 1,100 ms on `putobject` and `removeobject` due to intra-cluster round trips. Extending the simulation to **6 nodes across 3 datacenters (2 nodes/DC)** with 100 ms RTT + 20 ms jitter between datacenters yields the same architectural separation:

<figure class="mfig">
  <img src="/images/garage-s3-agplv3/endpoint-latency-dc.avif" alt="Official Garage benchmark chart showing S3 endpoint latency across 100 measurements on 6 nodes in 3 datacenters (2 nodes per DC) with 100ms RTT and 20ms jitter between DCs: Garage 0.5.0 vs MinIO RELEASE.2021-11-24T23-19-33Z" width="1200" height="660" loading="lazy" />
  <figcaption>Figure 2 — Official 3-datacenter simulated WAN benchmark (6 nodes, 2 nodes/DC, 100 ms RTT + 20 ms jitter between DCs, 100 measurements). Garage maintains consistent 1-RTT latency across 3-site topologies while listobjects remains comparable across both engines. Source: Garage Official Benchmarks.</figcaption>
</figure>

---

## 3. Built-In Web Admin UI & Day-2 Operations

Historically, lightweight self-hosted storage engines forced operators to manage every bucket, key, and cluster layout change strictly via CLI or raw REST calls. Modern Garage includes a clean, built-in **Web Admin UI** that surfaces cluster health, storage utilization, and access control without pulling in heavy external monitoring stacks.

<figure class="mfig">
  <img src="/images/garage-s3-agplv3/webadmin-overview.avif" alt="Garage Web Admin Overview dashboard showing Connected Nodes, Storage Nodes 1/1 Cluster Healthy, Buckets Content, Data and Metadata Space Available, Access Keys, Admin Tokens, and Storage health with Resync queue and Scrub corruption counters" width="1132" height="888" loading="lazy" />
  <figcaption>Figure 3 — Garage Web Admin Overview dashboard: real-time cluster health, data/metadata space estimates, bucket and key counts, and per-node resync queue, resync error, and scrub corruption telemetry. Source: Garage Official Documentation.</figcaption>
</figure>

From an operational standpoint, two details in the Web Admin UI stand out:

1. **Per-node repair visibility on the landing page:** Each node card exposes its zone tag, **Resync queue**, **Resync error**, and **Scrub corruption** counters alongside separate **Data** and **Metadata** disk usage bars—making split-brain recovery and background anti-entropy easy to verify at a glance.
2. **Frictionless S3 credential export:** On the Access Keys screen, administrators can inspect key expiration, toggle bucket creation permissions, grant per-bucket `Read/Write/Owner` rights, and click **Get S3 access variables** to export ready-to-use environment variables for S3 clients.

<figure class="mfig">
  <img src="/images/garage-s3-agplv3/webadmin-key-env.avif" alt="Garage Web Admin Access Keys screen showing default access key details, Get S3 access variables download button, masked Key Secret with Copy button, and Buckets with access table listing Read/Write/Owner permissions" width="1200" height="756" loading="lazy" />
  <figcaption>Figure 4 — Garage Web Admin Access Keys view: one-click S3 access variable export, secret management, and explicit per-bucket Read/Write/Owner permission grants replacing complex IAM JSON policies. Source: Garage Official Documentation.</figcaption>
</figure>

---

## 4. Intentional S3 Trade-Offs & When Not to Choose Garage

Garage's small CRDT state machine and 1-RTT behavior are only possible because the maintainers explicitly refuse to implement S3 features that require strict global serialization or complex policy evaluation engines. Before adopting Garage, verify your workload against its **intentional S3 gaps** documented in the [S3 Compatibility Reference](https://garagehq.deuxfleurs.fr/documentation/reference-manual/s3-compatibility/):

- **No S3 Object Versioning:** Garage does not store multi-version object history or delete markers. Applications that rely on bucket versioning for accidental-overwrite recovery or Terraform/CI state rollback cannot use Garage natively.
- **No S3 Object Lock (WORM):** Compliance retention (`COMPLIANCE` / `GOVERNANCE` modes) and legal holds (`--object-lock-enabled-for-bucket`) are not supported. If you need ransomware-immutable backup targets for Veeam, Restic/Kopia, or regulatory WORM archives, Garage is the wrong tool.
- **No AWS JSON Bucket Policies:** Garage does not parse AWS-style JSON policy documents with conditional `Principal`, `Resource`, or IP-range blocks. Instead, access control uses Garage's simpler key-to-bucket `Read`/`Write`/`Owner` permission model.
- **AGPLv3 license & 3-node minimum:** Garage is licensed under **AGPLv3** (network copyleft), which may require legal review if you embed or modify it as part of a hosted commercial service. And because replication is built around multi-node quorums, **single-VM deployments** do not get Garage's core fault-tolerance benefits.

### Quick Fit Checklist

| Requirement | Garage Fit | Better Alternative |
| :--- | :--- | :--- |
| **3-site geo-distributed media, Mastodon/Matrix, or static web hosting** | **Excellent** (~7 MiB idle RAM, 1-RTT WAN resilience) | — |
| **Immutable WORM backups (`Object Lock`) or Object Versioning** | **Not supported** | **RustFS**, **SeaweedFS**, **Ceph RGW**, or **VersityGW** (versioning) |
| **Fine-grained AWS JSON Bucket Policies & complex multi-tenant IAM** | **Not supported** | **Ceph RGW**, **RustFS**, or **Silo** |
| **Single-node S3 over existing POSIX / ZFS / NFS files** | **Overkill** (needs 3 nodes for replication) | **VersityGW** (`Apache-2.0`, ~12 MB RSS, 1 node) |
| **Strict Apache-2.0 / no-copyleft mandate** | **Blocked (AGPLv3)** | **VersityGW**, **SeaweedFS**, or hardened **RustFS** |

---

## Summary

**Garage (`v2.6.0` / `v3.0.0-beta1`, `AGPLv3`)** is one of the cleanest examples of disciplined scope in modern infrastructure software. By trading away S3 Object Versioning, Object Lock, and AWS JSON Bucket Policies in favor of a **256-partition Dynamo hash ring** and **CRDT metadata**, Deuxfleurs built a geo-distributed S3 engine that idles in **~7 MiB of RAM**, stays fast across **100 ms+ WAN links**, and ships with a practical **Web Admin UI**. If your workload fits within its S3 boundary and AGPLv3 policy, few self-hosted object stores match its resilience per megabyte of memory.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://garagehq.deuxfleurs.fr/" target="_blank" rel="noopener noreferrer">Garage Official Site</a> · <a href="https://git.deuxfleurs.fr/Deuxfleurs/garage" target="_blank" rel="noopener noreferrer">Deuxfleurs/garage (Forgejo)</a> · <a href="https://github.com/deuxfleurs-org/garage" target="_blank" rel="noopener noreferrer">deuxfleurs-org/garage (GitHub)</a> · <a href="https://garagehq.deuxfleurs.fr/documentation/design/internals/" target="_blank" rel="noopener noreferrer">Garage Internals Documentation</a> · <a href="https://garagehq.deuxfleurs.fr/documentation/design/benchmarks/" target="_blank" rel="noopener noreferrer">Garage Official Benchmarks</a> · <a href="https://garagehq.deuxfleurs.fr/documentation/reference-manual/s3-compatibility/" target="_blank" rel="noopener noreferrer">Garage S3 Compatibility Reference</a> · <a href="https://git.deuxfleurs.fr/Deuxfleurs/garage/releases/tag/v2.6.0" target="_blank" rel="noopener noreferrer">Garage v2.6.0 Release</a> · <a href="https://git.deuxfleurs.fr/Deuxfleurs/garage/releases/tag/v3.0.0-beta1" target="_blank" rel="noopener noreferrer">Garage v3.0.0-beta1 Release</a> · <a href="/blog/2026/12-self-hosted-s3-storage-2026/">Post-MinIO Self-Hosted S3 Storage in 2026</a></p>
