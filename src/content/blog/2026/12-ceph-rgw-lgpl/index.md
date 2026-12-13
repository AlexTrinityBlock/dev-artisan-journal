---
title: "Ceph Object Gateway (RADOSGW) Deep Dive: Enterprise S3 Under LGPL—And Why Single-VM Deployments Are Overkill"
description: "An engineering deep dive into Ceph RGW (LGPL-2.1/3): RADOS and CRUSH architecture, BlueStore OSDs, S3 Versioning and Object Lock, STS/OIDC federation, multi-site zone sync, commercial ecosystem, and why Ceph shines on 3+ dedicated nodes rather than a single VM."
pubDate: 2026-12-03T00:52:57+01:00
category: "Engineering"
tags: ["Ceph", "Ceph RGW", "RADOSGW", "S3", "Object Storage", "LGPL", "Distributed Systems"]
keywords: ["Ceph RGW", "RADOSGW", "CRUSH Algorithm", "BlueStore OSD", "S3 Object Lock", "LGPL Object Storage", "Distributed Storage", "Cloud Native Infrastructure", "Staff Infrastructure Engineer", "Site Reliability Engineer"]
featured: false
author: "Alex.Hsiao"
readTime: "10 min read"
cardImage: "./cover.webp"
cardImageAlt: "Ceph RGW LGPL cover featuring official Ceph logo and 3-node RADOS, CRUSH, MON, and Beast HTTP gateway architecture"
---

# Ceph Object Gateway (RADOSGW) Deep Dive: Enterprise S3 Under LGPL—And Why Single-VM Deployments Are Overkill

When teams evaluate self-hosted S3-compatible object storage in the post-MinIO era, **Ceph Object Gateway (`radosgw` / Ceph RGW)** sits in a category of its own. It is not a lightweight single-binary S3 server, and it was never designed to be. Built as a stateless HTTP frontend over **RADOS** (Reliable Autonomic Distributed Object Store), Ceph RGW delivers unified **object, block (RBD), and file (CephFS)** storage under **LGPL-2.1 / LGPL-3**, backed by deterministic **CRUSH** placement, enterprise **S3 Object Lock**, **STS/OIDC federation**, **multi-site active-active replication**, and multi-vendor commercial support from **IBM**, **Red Hat**, and **Canonical**. Yet that same distributed foundation makes Ceph RGW architectural overkill on a single VM—it is built to earn its keep across **three or more dedicated storage nodes**.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://ceph.io/en/" target="_blank" rel="noopener noreferrer">Ceph Official Site</a> · <a href="https://github.com/ceph/ceph" target="_blank" rel="noopener noreferrer">ceph/ceph (GitHub)</a> · <a href="https://docs.ceph.com/en/latest/radosgw/" target="_blank" rel="noopener noreferrer">Ceph Object Gateway Docs</a> · <a href="https://docs.ceph.com/en/latest/radosgw/s3/" target="_blank" rel="noopener noreferrer">Ceph RGW S3 API Reference</a> · <a href="https://docs.ceph.com/en/latest/radosgw/multisite/" target="_blank" rel="noopener noreferrer">Ceph RGW Multi-Site Docs</a> · <a href="https://docs.ceph.com/en/latest/radosgw/STS/" target="_blank" rel="noopener noreferrer">Ceph RGW STS &amp; OIDC Docs</a> · <a href="/blog/2026/12-self-hosted-s3-storage-2026/">2026 Self-Hosted S3 Comparison</a></p>

<div class="s3-brand-head"><span class="s3-brand-logo-wrap"><img class="s3-brand-logo" src="/images/ceph-rgw-lgpl/ceph-logo.svg" alt="Ceph official logo" width="154" height="42" loading="lazy" /></span><span class="s3-brand-meta">LGPL-2.1 / 3 · MIN 3 NODES · RADOS + CRUSH</span></div>

<section class="mfig-lead">
  <div class="mfig-lead-head">
    <span class="card-tag">30-SECOND TL;DR // CEPH RGW (RADOSGW)</span>
    <p class="mfig-lead-kicker">An enterprise-grade, unified distributed storage platform with a mature S3/Swift gateway—engineered for multi-node failure domains, not single-host simplicity.</p>
    <h3 class="mfig-lead-title">Three pillars that define Ceph RGW in production.</h3>
    <p class="mfig-lead-sub">CRUSH-driven scale-out durability, full enterprise S3 compliance, and a battle-tested LGPL ecosystem.</p>
  </div>
  <div class="mfig-lead-grid">
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M12 2v4"/><path d="M12 18v4"/><path d="m4.93 4.93 2.83 2.83"/><path d="m16.24 16.24 2.83 2.83"/><path d="M2 12h4"/><path d="M18 12h4"/><path d="m4.93 19.07 2.83-2.83"/><path d="m16.24 7.76 2.83-2.83"/></svg></div>
      <div class="mfig-tag">01 / RADOS + CRUSH</div>
      <h4>No central lookup bottleneck</h4>
      <p>Clients and gateways compute object placement deterministically via CRUSH maps across Placement Groups and BlueStore OSDs—no central metadata index server on the data path.</p>
      <div class="mfig-meta">MON · MGR · OSD · RGW</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/></svg></div>
      <div class="mfig-tag">02 / ENTERPRISE S3</div>
      <h4>WORM, STS &amp; Multi-Site</h4>
      <p>Supports S3 Versioning, Object Lock (GOVERNANCE and COMPLIANCE), AWS IAM/STS with OIDC federation, and asynchronous multi-site Zone Sync.</p>
      <div class="mfig-meta">BEAST HTTP · REALM / ZONE</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="16" height="16" x="4" y="4" rx="2"/><path d="M4 10h16"/><path d="M10 4v16"/></svg></div>
      <div class="mfig-tag">03 / RIGHT-SIZED QUORUM</div>
      <h4>3+ Dedicated Nodes</h4>
      <p>LGPL-2.1/3 licensing with IBM, Red Hat, and Canonical backing. Shines at multi-rack petabyte scale; wasteful on a single VM compared to lean S3 gateways.</p>
      <div class="mfig-meta">LGPL-2.1/3 · COMMERCIAL LTS</div>
    </div>
  </div>
</section>

---

## 1. RADOS & CRUSH Fundamentals: Why Ceph Scales Without a Central Lookup Server

Most distributed filesystems and object stores route reads and writes through a central metadata directory or name-node cluster that tracks where every block lives. As clusters grow into thousands of drives and billions of objects, that central lookup layer becomes a latency bottleneck and a single scaling ceiling.

Ceph eliminates that bottleneck at the **RADOS** layer using the **CRUSH** (Controlled Replication Under Scalable Hashing) algorithm:

1. **Objects map to Placement Groups (PGs):** Every RADOS object is hashed into a logical Placement Group (`pgid`) based on its pool and object name.
2. **CRUSH computes the OSD set deterministically:** Given the current **cluster map** (which lists active OSDs, weights, and failure domains such as host, rack, or datacenter) and a **CRUSH rule**, any Ceph client—including `radosgw`—calculates on its own CPU which primary and replica/erasure-coded OSDs hold that PG.
3. **Failure-domain awareness is built into placement:** CRUSH rules enforce topology constraints (for example, `step chooseleaf firstn 0 type host` or `type rack`), guaranteeing that replicas or erasure-coding shards never land on the same failure domain.
4. **Self-healing peering and rebalancing:** When an OSD fails or a new node joins, the cluster map increments its epoch and peers redistribute affected PGs automatically in the background without stopping client I/O.

Because `radosgw` speaks `librados` directly to OSDs, **the S3 gateway itself remains stateless**: you can run multiple `radosgw` daemons behind HAProxy, NGINX, or Kubernetes Ingress and scale HTTP request concurrency independently from underlying RADOS capacity.

<figure class="mfig">
  <img src="/images/ceph-rgw-lgpl/ceph-architecture-stack.avif" alt="Official Ceph Storage Stack diagram showing RADOS at the base, librados, and clients including Ceph Object Gateway (RGW), RBD block device, and CephFS" width="693" height="490" loading="lazy" />
  <figcaption>Figure 1 — Official Ceph Storage Stack: RADOS and librados sit underneath unified interfaces for Object (RADOSGW), Block (RBD), and File (CephFS). Source: Ceph Architecture Documentation.</figcaption>
</figure>

---

## 2. Core Daemons & BlueStore: What Actually Runs in a Ceph Cluster

Unlike single-binary S3 servers, a production Ceph RGW deployment is a coordinated distributed system composed of four distinct daemon roles:

| Daemon | Role in Cluster | Key Engineering Responsibilities |
| :--- | :--- | :--- |
| **`ceph-mon`** | Cluster Monitor | Maintains cluster maps (MON, OSD, PG, CRUSH) using **Paxos** quorum. Always deployed in an odd count (**3 or 5**) across separate hosts. |
| **`ceph-mgr`** | Cluster Manager | Collects cluster-wide metrics, runs orchestrator modules (`cephadm`), exposes the Prometheus exporter, and serves the **Ceph Dashboard**. |
| **`ceph-osd`** | Object Storage Daemon | Owns physical storage devices, serves `librados` I/O, performs replication/erasure coding, scrubbing, and recovery. Runs **BlueStore** directly on raw block devices. |
| **`radosgw`** | Object Gateway | Stateless HTTP frontend translating **S3** and **Swift** REST requests into RADOS operations via its **Beast** (Boost.Beast/Asio) async HTTP engine. |

### Why BlueStore Matters

Historically, early Ceph versions stored objects on top of local POSIX filesystems like XFS (`FileStore`), which suffered from double-journaling and filesystem metadata overhead. Modern Ceph uses **BlueStore**, which writes object data directly to **raw block devices (NVMe/SSD/HDD)** while managing internal allocation and object metadata in an embedded **RocksDB** key-value store (typically accelerated on NVMe/SSD `block.db` partitions). BlueStore also computes full data and metadata checksums on write and verifies them on read, catching silent bit-rot during background scrubbing.

### Why `radosgw` Uses the Beast HTTP Frontend

Current Ceph releases standardize on the **Beast** HTTP frontend (`rgw_frontends = beast port=7480`) built on C++ Boost.Beast and Boost.Asio. Beast replaces older CivetWeb thread-per-connection models with asynchronous, event-driven I/O, letting each `radosgw` daemon handle high concurrent S3 connection counts with predictable thread and memory usage behind a TLS-terminating load balancer.

<figure class="mfig">
  <img src="/images/ceph-rgw-lgpl/ceph-dashboard.avif" alt="Official Ceph Dashboard web UI displaying cluster health, monitor quorum, OSD status, capacity utilization, and RGW telemetry" width="1200" height="741" loading="lazy" />
  <figcaption>Figure 2 — Official Ceph Dashboard (served by ceph-mgr): centralized visibility into quorum health, OSDs, pools, capacity, and RGW object gateway metrics. Source: Ceph Manager Dashboard Documentation.</figcaption>
</figure>

---

## 3. Enterprise S3 Completeness: Versioning, Object Lock, STS/OIDC & Multi-Site

Where lightweight self-hosted S3 servers often omit complex AWS S3 semantics to stay minimal, Ceph RGW targets full enterprise parity—making it a drop-in backing store for backup appliances, regulated archives, and multi-tenant platforms:

- **S3 Bucket Versioning:** Full support for `Suspended` and `Enabled` versioning states, `VersionId` tracking, and delete markers so accidental overwrites or deletions remain recoverable.
- **S3 Object Lock (WORM):** Implements AWS-compatible Write-Once-Read-Many immutability in both **`GOVERNANCE`** mode (overridable only with explicit `s3:BypassGovernanceRetention` permissions) and **`COMPLIANCE`** mode (cannot be shortened or deleted even by privileged root users until the retention timestamp expires), plus **Legal Hold** flags for litigation/audit freezes.
- **IAM, STS & OIDC Federation:** Beyond static S3 access/secret keys, `radosgw` implements AWS **IAM** user/role/policy evaluation and **Security Token Service (STS)** APIs (`AssumeRole`, `AssumeRoleWithWebIdentity`). External identity providers—such as **Keycloak**, **Dex**, or **Okta**—issue OIDC JWTs that applications exchange via STS for short-lived, least-privilege S3 credentials.
- **Bucket Policies, Lifecycle & Notifications:** Supports standard AWS JSON bucket policies, automated **Lifecycle** expiration and storage-class tiering rules, and bucket event notifications to **Kafka**, **AMQP (RabbitMQ)**, or **HTTP** endpoints.

### Multi-Site Active-Active Replication (`Realms`, `Zonegroups`, `Zones`)

For disaster recovery and geo-distributed workloads, Ceph RGW organizes clusters into a three-tier multi-site hierarchy:

1. **Realm:** The global namespace boundary containing shared users, tenants, and period configuration.
2. **Zonegroup:** A collection of one or more zones defining a shared bucket namespace and metadata synchronization scope.
3. **Zone:** An individual Ceph cluster's RGW deployment (backed by its own RADOS pools).

In a multi-site configuration, **one master zone** coordinates metadata changes (users, buckets) while **zones replicate object data asynchronously** in active-active or active-passive topologies—allowing clients in different regions to read and write against local RGW endpoints without synchronous cross-WAN write stalls.

<figure class="mfig">
  <img src="/images/ceph-rgw-lgpl/rgw-multisite-zone-sync.svg" alt="Official Ceph RGW Multi-Site Zone Sync architecture diagram illustrating Realm, Zonegroup, Master Zone, and asynchronous Zone-to-Zone data replication" width="380" height="639" loading="lazy" />
  <figcaption>Figure 3 — Official Ceph RGW Multi-Site Zone Sync: Realms and Zonegroups coordinate global metadata while Zones asynchronously synchronize object data across clusters. Source: Ceph RGW Multi-Site Documentation.</figcaption>
</figure>

---

## 4. LGPL-2.1 / LGPL-3 Licensing & the Commercial Support Ecosystem

In the 2026 post-MinIO landscape, licensing clarity is often the deciding factor for platform teams and ISVs:

- **LGPL-2.1 and LGPL-3 (not AGPLv3):** Ceph is predominantly licensed under **LGPL-2.1** and **LGPL-3** (with specific documentation/client components under permissive licenses). Unlike **AGPLv3**, running Ceph RGW over a network as a SaaS backend or internal cloud service **does not trigger network-copyleft source disclosure** for your proprietary applications that talk to it over S3 or dynamically link `librados`.
- **Multi-vendor commercial backing:** Because Ceph is governed as a mature open-source foundation project rather than a single-company gatekept binary, enterprises can purchase supported LTS distributions from multiple major vendors:
  - **[IBM Storage Ceph](https://www.ibm.com/products/storage-ceph):** IBM's enterprise storage distribution following its acquisition of Red Hat's storage portfolio.
  - **[Red Hat Ceph Storage](https://www.redhat.com/en/technologies/storage/ceph):** Tightly integrated with Red Hat Enterprise Linux (RHEL) and OpenShift Data Foundation.
  - **[Canonical Ubuntu Ceph](https://ubuntu.com/ceph):** Turnkey Ceph lifecycle management via Juju/Charmed Ceph and Ubuntu Pro LTS support.

---

## 5. Why Single-VM Ceph Is Overkill—And When 3+ Nodes Make Sense

If Ceph RGW checks every enterprise S3 box, why shouldn't you deploy it on a single cloud VM or a solitary homelab server? Because **Ceph's architecture assumes multiple independent failure domains**:

1. **Quorum tax (`ceph-mon`):** Production Ceph expects **3 Monitors** on separate failure domains to survive a host loss without losing Paxos quorum. Running 3 MONs on one VM gives you zero fault tolerance while still paying consensus overhead.
2. **Memory and CPU footprint:** BlueStore OSDs maintain RocksDB caches and OSD memory targets (commonly tuned to several GBs per OSD), alongside `ceph-mon`, `ceph-mgr`, and `radosgw`. On a modest single VM, Ceph's control plane consumes RAM that a lean S3 server leaves free for OS page cache.
3. **Replication amplification on one host:** Default Ceph pools use `size=3` replication (`min_size=2`). Forcing `size=1` or crushing three OSDs onto a single VM's virtual disks defeats CRUSH's entire purpose—a single host kernel panic, hypervisor outage, or virtual disk corruption takes down every replica simultaneously.
4. **Operational surface area:** Managing PG states, OSD scrubbing, BlueStore `block.db` sizing, and `cephadm` upgrades makes complete sense when protecting **tens of terabytes to petabytes across 3 to 100+ servers**. For a 500 GB bucket on one VM, it is pure operational friction.

### Quick Architecture Fit Check

| Deployment Scenario | Recommended Choice | Why |
| :--- | :--- | :--- |
| **3+ dedicated storage nodes, 10GbE/25GbE+, multi-TB to PB** | **Ceph RGW** | Full CRUSH failure-domain resilience, Object Lock, STS/OIDC, multi-site, and unified RBD/CephFS. |
| **Single VM or existing ZFS / NFS / POSIX mount** | **VersityGW** (`Apache-2.0`) | ~12 MB RSS, stateless Go S3 translation, zero data lock-in, files remain readable via POSIX. |
| **Single VM replacing archived MinIO `xl.meta` dirs** | **Silo** (`AGPLv3`) | Boots existing MinIO data directories directly with zero copy. |
| **Billions of tiny files on 1+ nodes** | **SeaweedFS** (`Apache-2.0`) | Haystack-style `O(1)` disk lookup minimizes small-file metadata amplification. |

For a side-by-side matrix of all six post-MinIO alternatives, see our [2026 Self-Hosted S3 Storage Comparison](/blog/2026/12-self-hosted-s3-storage-2026/).

---

## 6. Verdict

**Ceph Object Gateway (`radosgw`)** remains the gold standard for **multi-node, self-hosted enterprise S3** under a business-friendly **LGPL-2.1/3** license. If you have **three or more dedicated nodes**, fast networking, and a need for **Object Lock (WORM), STS/OIDC federation, multi-site replication, or unified block/file/object storage**, Ceph RGW is unmatched. If you are running on a **single VM or a 1–2 node NAS**, skip the distributed consensus overhead and reach for a lean stateless gateway or single-node S3 engine instead.

<p class="mfig-source-note"><span class="mfig-source-label">CANONICAL REFERENCES</span> <a href="https://ceph.io/en/" target="_blank" rel="noopener noreferrer">Ceph Official Site</a> · <a href="https://github.com/ceph/ceph" target="_blank" rel="noopener noreferrer">ceph/ceph (GitHub)</a> · <a href="https://docs.ceph.com/en/latest/radosgw/" target="_blank" rel="noopener noreferrer">Ceph Object Gateway Docs</a> · <a href="https://docs.ceph.com/en/latest/radosgw/s3/" target="_blank" rel="noopener noreferrer">Ceph RGW S3 API Reference</a> · <a href="https://docs.ceph.com/en/latest/radosgw/multisite/" target="_blank" rel="noopener noreferrer">Ceph RGW Multi-Site Docs</a> · <a href="https://docs.ceph.com/en/latest/radosgw/STS/" target="_blank" rel="noopener noreferrer">Ceph RGW STS &amp; OIDC Docs</a> · <a href="https://www.ibm.com/products/storage-ceph" target="_blank" rel="noopener noreferrer">IBM Storage Ceph</a> · <a href="https://www.redhat.com/en/technologies/storage/ceph" target="_blank" rel="noopener noreferrer">Red Hat Ceph Storage</a> · <a href="https://ubuntu.com/ceph" target="_blank" rel="noopener noreferrer">Canonical Ubuntu Ceph</a> · <a href="/blog/2026/12-self-hosted-s3-storage-2026/">2026 Self-Hosted S3 Comparison</a></p>
