---
title: "Inside Cloudflare's Global DNS Pipeline: Targeted Zone Builds & Quicksilver KV"
description: "How Cloudflare engineered its two-stage authoritative DNS pipeline—from Quicksilver's LMDB pull-based fan-out tree (2.5T reads/day) to Targeted Zone Builds with Kafka Soft Committing, cutting peak memory by 85% and P99 build delay by 12x."
pubDate: 2026-12-15T08:00:00+08:00
category: "Architecture"
tags: ["Cloudflare", "DNS", "Distributed Systems", "Quicksilver", "LMDB", "Kafka"]
keywords: ["Cloudflare DNS", "Targeted Zone Builds", "Quicksilver KV", "LMDB Copy-on-Write", "Kafka Soft Committing", "Authoritative DNS", "Zone Builder", "Edge PoP Distribution"]
featured: false
author: "Alex.Hsiao"
readTime: "14 min read"
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover illustrating Cloudflare's global DNS pipeline from Targeted Zone Builds in the control plane to Quicksilver KV distribution at the edge"
---

# Inside Cloudflare's Global DNS Pipeline: Targeted Zone Builds & Quicksilver KV

<figure class="mfig">
  <img src="/images/cloudflare-dns-quicksilver/quicksilver-hero.avif" alt="Cloudflare Quicksilver distributed key-value store hero illustration showing global edge configuration distribution" width="1200" height="630" loading="eager" />
  <figcaption>Cloudflare's global authoritative DNS pipeline pairs a high-throughput control-plane Zone Builder with Quicksilver, a globally replicated LMDB-backed key-value store.</figcaption>
</figure>

When a developer updates a single DNS record in the Cloudflare dashboard or via API, that change must be compiled into an authoritative zone artifact in the core **Control Plane** and replicated to hundreds of **Edge Points of Presence (PoPs)** worldwide within seconds. Solving this at Internet scale required two foundational engineering overhauls six years apart: **Quicksilver** (2020), which replaced a lock-contended Kyoto Tycoon fleet with an **LMDB**-backed pull-based fan-out tree handling **2.5 trillion reads per day**, and **Targeted Zone Builds** (2026), which replaced brute-force full-zone rebuilds with a **Kafka Soft Committing** planner that cut peak Zone Builder memory by **85%** (79 GiB to 12 GiB) and slashed **P99** build delay by **12×** (14.6 minutes to 1.21 minutes).

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://blog.cloudflare.com/dns-targeted-zone-builds/" target="_blank" rel="noopener noreferrer">How we halved DNS build delay and cut memory use by 85%</a> · <a href="https://blog.cloudflare.com/introducing-quicksilver-configuration-distribution-at-internet-scale/" target="_blank" rel="noopener noreferrer">Introducing Quicksilver: Configuration Distribution at Internet Scale</a></p>

---

## 1. Plain-Language Glossary: DNS & Distributed Systems Terms

Both architectures bridge DNS protocol semantics with low-level storage and streaming internals. Here is what each key term means in plain language:

| Term / Acronym | Plain-Language Meaning |
| :--- | :--- |
| **DNS (Domain Name System)** | The Internet's phonebook, translating human-readable domain names (like `example.com`) into machine-routable IP addresses and service records. |
| **Authoritative DNS** | The final source of truth for a domain's records. Unlike recursive resolvers that cache answers for users, authoritative servers answer directly from the domain owner's published configuration. |
| **Zone & Zone Apex** | A **Zone** is the administrative boundary of DNS records for a domain (e.g., `example.com` and its subdomains). The **Zone Apex** is the root domain itself (`example.com` without `www.`), which carries special rules for `SOA` (**Start of Authority**, storing zone serial numbers and refresh timers), `NS`, and **CNAME flattening** (resolving a root-level `CNAME` into `A`/`AAAA` IP addresses at build or query time because DNS standards forbid `CNAME` at the Zone Apex). |
| **Record Types (`A`, `TXT`, `CAA`, `CNAME`, `NS`, `DNSSEC`, Wildcard)** | **`A`** maps a domain to an IPv4 address; **`TXT`** stores arbitrary text such as domain-verification tokens or email SPF policies; **`CAA`** specifies which Certificate Authorities may issue TLS certs; **`CNAME`** aliases one name to another; **`NS`** delegates subdomains to other name servers; **`DNSSEC`** (Domain Name System Security Extensions) adds cryptographic signatures to prevent DNS spoofing; **Wildcard (`*`)** matches any unconfigured subdomain. |
| **Control Plane vs. Edge PoP** | The **Control Plane** is Cloudflare's centralized core where API writes, validation, and zone compilation happen. **Edge PoPs** (Points of Presence) are globally distributed data centers where end-user DNS queries are answered with minimal latency. |
| **KV Store (Key-Value Store)** | A database that stores and retrieves data by a unique key—ideal for fast, high-concurrency lookups like serving DNS records or routing rules at the edge. |
| **LMDB (Lightning Memory-Mapped Database)** | An embedded, high-speed **B+ tree** (a balanced, disk-friendly index tree) key-value database that maps its data file directly into process memory (`mmap`), allowing lock-free concurrent reads across multiple processes. |
| **Copy-on-Write (CoW) / Append-Only** | Instead of overwriting existing data pages in place, **CoW** writes modified pages to new locations and atomically swaps a root pointer—guaranteeing crash safety without corrupting old snapshots. |
| **`fsync` & `SIGKILL`** | **`fsync`** is an OS system call that forces buffered writes from RAM onto physical disk. **`SIGKILL`** is an immediate, uncatchable process termination signal; without CoW or `fsync`, a `SIGKILL` mid-write can corrupt in-place database files. |
| **P99 / P99.9 Latency** | The **99th** (or **99.9th**) percentile response time: 99% (or 99.9%) of requests finish faster than this threshold. Tail latency exposes lock contention and Garbage Collection (GC) or memory stalls that averages hide. |
| **Kafka, Partition & Committed Offset** | **Apache Kafka** is a distributed event log. A topic is split into ordered **Partitions**; a consumer tracks its progress by saving a **Committed Offset** (the position of the last safely processed message). |
| **Soft Committing** | A technique where a consumer acknowledges Kafka offsets in memory or checkpoints progress logically without blocking partition consumption on slow, long-running background jobs—preventing head-of-line stalls while preserving crash recovery. |
| **Replica Lag** | The time delay between a write arriving at the primary/control-plane source and appearing on downstream edge replicas. |
| **CRC & Snappy** | **CRC (Cyclic Redundancy Check)** is a fast checksum used to detect accidental data corruption during network transfer. **Snappy** is a high-speed compression library prioritizing low CPU overhead over maximum compression ratio. |
| **OOM (Out of Memory) & GiB** | **OOM** is a fatal kernel or runtime failure triggered when a process exhausts its available RAM—often caused by loading massive multi-million-record DNS zones all at once. **GiB (Gibibyte)** equals $1024^3$ bytes ($\approx 1.074\text{ GB}$), the binary memory unit used by OS kernels and infrastructure monitoring. |
| **Workers & Durable Objects** | **Cloudflare Workers** are serverless functions running at the edge; **Durable Objects** pair serverless compute with strongly consistent, single-threaded per-object storage for stateful coordination. |

---

## 2. End-to-End Architecture: Control Plane to Edge PoP

To understand why Cloudflare needed *both* **Targeted Zone Builds** and **Quicksilver**, it helps to trace a single DNS change from start to finish. The pipeline splits cleanly into two halves: **compilation** in the core Control Plane and **distribution** out to every Edge PoP.

<figure class="mfig">
  <img src="/images/cloudflare-dns-quicksilver/end-to-end-control-to-edge.svg" alt="End-to-end architecture diagram showing DNS record changes flowing through Kafka Soft Committing and Targeted Zone Builder in the Control Plane into Quicksilver's LMDB pull-based fan-out tree to global Edge PoPs" loading="lazy" />
  <figcaption>Figure 1 — End-to-end Cloudflare DNS pipeline: Control-plane Targeted Zone Builds compile minimal zone diffs via Kafka Soft Committing, then publish versioned state into Quicksilver's LMDB pull-based fan-out tree.</figcaption>
</figure>

If the **Control Plane** (Zone Builder) stalls or runs out of memory while compiling a 20-million-record zone, changes never reach the database. Conversely, if the **Distribution Layer** (Quicksilver) suffers write-lock contention or slow replication, compiled zones sit idle while edge servers answer with stale data.

---

## 3. Part I — Quicksilver: Replacing Kyoto Tycoon at Internet Scale (2020)

Before 2020, Cloudflare distributed DNS and edge configuration using **Kyoto Tycoon (KT)**, a network-accessible key-value server built on Kyoto Cabinet. As Cloudflare's edge grew, KT became an operational bottleneck requiring **48 hours per week of SRE (Site Reliability Engineering) toil** (repetitive manual operational work) just to keep the fleet healthy.

### Why Kyoto Tycoon Broke Under Contention

Three architectural flaws in Kyoto Tycoon made it untenable at Internet scale:

1. **Exclusive Write Locks (`accept` & `synchronize`)**: KT's internal locking in `kcplandb.h` (`accept`) and `kcfile.cc` (`synchronize`) serialized reads behind writes. Even a tiny trickle of writes caused massive tail-latency spikes: with **0 writers**, P99 read latency sat at **9 ms**; with **1 writer**, P99 jumped to **154 ms**; with **2 writers**, P99 exploded to **701 ms**.
2. **Crash Corruption & Weak Replication**: Running KT without `fsync` on every write risked silent database corruption during crashes or power loss, while its timestamp-based replication (`write_rts`) was vulnerable to clock skew and dropped updates.
3. **No Zero-Downtime Upgrades**: Upgrading or restarting KT processes disrupted local edge readers, turning routine maintenance into high-risk operations.

<figure class="mfig">
  <img src="/images/cloudflare-dns-quicksilver/kt-contention-latency.avif" alt="Latency chart showing Kyoto Tycoon P99 read latency spiking from 9ms with zero writers to 154ms with one writer and 701ms with two writers" width="1200" height="620" loading="lazy" />
  <figcaption>Figure 2 — Kyoto Tycoon read latency under write contention: P99 latency escalated from 9 ms (no writers) to 154 ms (1 writer) and 701 ms (2 writers). Source: <a href="https://blog.cloudflare.com/introducing-quicksilver-configuration-distribution-at-internet-scale/" target="_blank" rel="noopener noreferrer">Introducing Quicksilver: Configuration Distribution at Internet Scale</a>.</figcaption>
</figure>

### Quicksilver's LMDB Foundation & Pull-Based Fan-Out Tree

Cloudflare rebuilt the distribution layer from scratch as **Quicksilver**, pairing **LMDB** locally on every node with a **pull-based fan-out replication tree** globally:

- **Lock-Free Multi-Process Reads**: LMDB maps the database file into memory (`mmap`) using a **Copy-on-Write (CoW)** B+ tree. Multiple local DNS and proxy worker processes read directly from memory concurrently with zero locks—even while a single writer appends new CoW pages.
- **Crash Safety Without `fsync` Stalls**: Because CoW never overwrites active data pages in place, an abrupt `SIGKILL` or power loss leaves the previous committed root pointer intact, eliminating KT-style file corruption and enabling live, consistent snapshots.
- **Pull-Based Fan-Out Tree**: Rather than pushing updates blindly to thousands of servers, an **elected single datacenter (DC)** aggregates writes and stamps each with a **monotonic sequence ID**. From there, updates flow down a multi-tier pull tree (**top-mains → main-nodes → edge nodes**).
- **Wire Efficiency**: Writes are batched every **500 ms**, compressed with **Snappy**, and verified end-to-end with **CRC checksums**.

<figure class="mfig">
  <img src="/images/cloudflare-dns-quicksilver/quicksilver-fanout-tree.avif" alt="Diagram of Quicksilver pull-based fan-out replication tree from elected single datacenter to top-mains, main-nodes, and edge nodes" width="1200" height="675" loading="lazy" />
  <figcaption>Figure 3 — Quicksilver's pull-based fan-out tree: an elected single DC assigns monotonic sequence IDs, propagating 500 ms Snappy-compressed, CRC-verified batches through top-mains and main-nodes to edge PoPs. Source: <a href="https://blog.cloudflare.com/introducing-quicksilver-configuration-distribution-at-internet-scale/" target="_blank" rel="noopener noreferrer">Introducing Quicksilver: Configuration Distribution at Internet Scale</a>.</figcaption>
</figure>

### Quicksilver Production Impact

By decoupling local reads from replication writes, Quicksilver scaled to **>90,000 database instances** serving **2.5 trillion reads per day** and **30 million writes per day**—delivering **microsecond average read latency** and cutting **P99 latency by two orders of magnitude** compared to Kyoto Tycoon.

---

## 4. Part II — DNS Targeted Zone Builds: Halving Delay & Cutting Memory 85% (2026)

With Quicksilver reliably distributing state to the edge, the next bottleneck lived upstream in the **Zone Builder**—the control-plane service that compiles customer DNS records into authoritative zone structures before writing them to Quicksilver.

### The Legacy Full-Rebuild Bottleneck

Cloudflare's Zone Builder ingests roughly **~700 record changes per second** plus **~100 other zone events per second**, and its largest customer zones exceed **20 million records**. In the legacy architecture, *any* single record edit—even adding one `TXT` or `A` record—triggered a **full zone rebuild**:

1. Every change forced the Zone Builder to fetch and load all records for that zone into memory.
2. When multiple edits hit a massive >20M-record zone simultaneously, memory usage spiked violently, risking **OOM (Out of Memory)** crashes.
3. Heavy zones monopolized worker queues, driving **Kafka** consumption swings between **300 and 1,550 messages/sec** and pushing **P99 build delay** to **14.6 minutes**.

<figure class="mfig">
  <img src="/images/cloudflare-dns-quicksilver/dns-propagation-pipeline.avif" alt="Cloudflare DNS propagation pipeline showing record changes flowing from API through Kafka to Zone Builder and Quicksilver" width="1200" height="630" loading="lazy" />
  <figcaption>Figure 4 — Cloudflare's DNS propagation pipeline before Targeted Zone Builds: single-record mutations triggered full zone reloads inside the Zone Builder. Source: <a href="https://blog.cloudflare.com/dns-targeted-zone-builds/" target="_blank" rel="noopener noreferrer">How we halved DNS build delay and cut memory use by 85%</a>.</figcaption>
</figure>

### Unified Planner, Scheduler & Kafka Soft Committing

To replace brute-force full rebuilds without losing ordering guarantees, Cloudflare introduced a **Unified Planner and Scheduler** backed by **Kafka Soft Committing**:

<figure class="mfig">
  <img src="/images/cloudflare-dns-quicksilver/planner-unified-scheduler.avif" alt="Architecture diagram of the Unified Planner and Scheduler coalescing DNS change events into targeted build tasks" width="1200" height="640" loading="lazy" />
  <figcaption>Figure 5 — The Unified Planner and Scheduler inspects incoming DNS events, coalesces redundant updates, and dispatches only the minimal build scope required. Source: <a href="https://blog.cloudflare.com/dns-targeted-zone-builds/" target="_blank" rel="noopener noreferrer">How we halved DNS build delay and cut memory use by 85%</a>.</figcaption>
</figure>

In standard Kafka consumers, you only advance the **Committed Offset** after a job finishes. If a 20M-record full rebuild takes minutes while small updates sit behind it on the same **Partition**, either the partition stalls or committing early risks data loss on a crash. **Soft Committing** decouples Kafka offset tracking from worker execution: the scheduler tracks in-flight jobs independently and only advances the durable Kafka **Committed Offset** up to the oldest still-uncompleted event, allowing fast targeted builds to finish immediately without blocking behind slow full builds.

<figure class="mfig">
  <img src="/images/cloudflare-dns-quicksilver/kafka-soft-committing.avif" alt="Diagram illustrating Kafka Soft Committing tracking in-flight targeted builds without blocking partition consumption" width="1200" height="620" loading="lazy" />
  <figcaption>Figure 6 — Kafka Soft Committing tracks in-flight build states so fast targeted builds are never head-of-line blocked by occasional large zone rebuilds. Source: <a href="https://blog.cloudflare.com/dns-targeted-zone-builds/" target="_blank" rel="noopener noreferrer">How we halved DNS build delay and cut memory use by 85%</a>.</figcaption>
</figure>

### The 5 Targeted Build Types

Because DNS semantics have subtle cross-record dependencies—such as **Wildcard (`*`)** matching, **Zone Apex** `CNAME` flattening, **`NS`** delegation cuts, and **`CAA`** inheritance—not every change can be patched in isolation. Cloudflare's Planner classifies every build into one of **five build types**:

| Build Type | Share of Builds | When It Runs & Why |
| :--- | :--- | :--- |
| **`Resources only`** | **86.81%** | Standard record additions, edits, or deletions that do not alter zone-wide metadata, apex rules, or delegation boundaries. |
| **`Full zone`** | **7.04%** | Structural changes (such as complex wildcard/delegation shifts or recovery) that genuinely require recompiling the entire zone graph. |
| **`Resources and metadata`** | **2.54%** | Record updates paired with zone-level metadata changes (e.g., DNSSEC or SOA parameters). |
| **`Apex and metadata`** | **2.30%** | Changes at the **Zone Apex** affecting root `CNAME` flattening, `NS`, `SOA`, or `CAA` evaluation alongside metadata. |
| **`Purge`** | **1.30%** | Complete zone deletion or offboarding from authoritative edge storage. |

Combined, **92.95% of all builds avoided full rebuilds** (`86.81% + 2.54% + 2.30% + 1.30%`), and total full-zone builds dropped by **~40%**.

<figure class="mfig">
  <img src="/images/cloudflare-dns-quicksilver/build-types-breakdown.avif" alt="Chart showing the distribution of the five DNS targeted build types: Resources only 86.81%, Full zone 7.04%, Resources and metadata 2.54%, Apex and metadata 2.30%, and Purge 1.30%" width="1200" height="620" loading="lazy" />
  <figcaption>Figure 7 — Distribution of the five DNS build types: 92.95% of builds bypass full zone recompilation, with Resources-only builds accounting for 86.81%. Source: <a href="https://blog.cloudflare.com/dns-targeted-zone-builds/" target="_blank" rel="noopener noreferrer">How we halved DNS build delay and cut memory use by 85%</a>.</figcaption>
</figure>

### Shadow Validation: Mirror Zone Builder with Workers & Durable Objects

Before cutting production traffic over to Targeted Zone Builds, Cloudflare built a **Mirror Zone Builder** powered by **Cloudflare Workers** and **Durable Objects** to compare the exact compiled output of the legacy full builder against the new targeted builder in shadow mode. Across **234,313 matched zones**, the comparison surfaced just a **0.31% diff rate**—allowing engineers to pinpoint and fix subtle edge cases (such as wildcard and apex flattening interactions) before any customer traffic relied on the new path.

### Memory, Latency & Kafka Stability Results

Once rolled out globally, Targeted Zone Builds transformed the resource profile of the Zone Builder fleet:

- **Peak Memory**: Dropped from **79 GiB → 12 GiB** (**85% reduction**).
- **Average Memory**: Dropped from **49 GiB → 7 GiB** (**86% reduction**).
- **Tail P99 Build Delay**: Slashed from **14.6 minutes → 1.21 minutes** (**12× reduction**).
- **Median Build Delay**: Halved from **~7.7 seconds → ~3.3 seconds**.
- **Kafka Consumption Stability**: Eliminated wild **300–1,550 msg/s** bursts, stabilizing consumption to a steady **600–800 msg/s**.

<figure class="mfig">
  <img src="/images/cloudflare-dns-quicksilver/zone-builder-memory-drop.avif" alt="Time-series graph showing Zone Builder peak memory dropping 85% from 79 GiB to 12 GiB and average memory dropping 86% from 49 GiB to 7 GiB" width="1200" height="600" loading="lazy" />
  <figcaption>Figure 8 — Zone Builder memory footprint after Targeted Zone Builds rollout: peak memory fell 85% (79 GiB to 12 GiB) and average memory fell 86% (49 GiB to 7 GiB). Source: <a href="https://blog.cloudflare.com/dns-targeted-zone-builds/" target="_blank" rel="noopener noreferrer">How we halved DNS build delay and cut memory use by 85%</a>.</figcaption>
</figure>

<figure class="mfig">
  <img src="/images/cloudflare-dns-quicksilver/p99-build-delay-log.avif" alt="Log-scale chart showing P99 DNS build delay dropping 12x from 14.6 minutes to 1.21 minutes and median delay halving from 7.7s to 3.3s" width="1200" height="600" loading="lazy" />
  <figcaption>Figure 9 — Log-scale DNS build delay: P99 tail latency dropped 12× from 14.6 minutes to 1.21 minutes while median delay halved from ~7.7s to ~3.3s. Source: <a href="https://blog.cloudflare.com/dns-targeted-zone-builds/" target="_blank" rel="noopener noreferrer">How we halved DNS build delay and cut memory use by 85%</a>.</figcaption>
</figure>

---

## 5. Key Engineering Takeaways

1. **Match storage concurrency to your read/write ratio**: Edge DNS is overwhelmingly read-heavy (2.5T reads/day vs. 30M writes/day). Switching from lock-contended Kyoto Tycoon to **LMDB's lock-free `mmap` Copy-on-Write** eliminated read-writer interference and cut P99 latency by two orders of magnitude.
2. **Pull-based fan-out trees scale safer than flat push**: Using an elected single DC with monotonic sequence IDs and **500 ms Snappy + CRC batches** across a **top-mains → main-nodes → edge nodes** tree prevents thundering-herd overload (many clients retrying simultaneously after a failure) at the origin.
3. **Never recompile 20M records for a 1-record diff**: Classifying mutations into **five targeted build types** let **92.95%** of DNS builds skip full-zone reloads, cutting peak memory by **85%** and P99 tail delay by **12×**.
4. **Decouple Kafka offsets from slow tail jobs**: **Soft Committing** prevents occasional 20M-record full builds from head-of-line blocking thousands of sub-second targeted updates on the same partition.
5. **Verify incremental state machines in shadow mode**: Using **Workers + Durable Objects** to diff **234,313 matched zones** (catching a **0.31%** edge-case diff rate) turned a high-risk core DNS rewrite into a verifiable, zero-surprise rollout.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://blog.cloudflare.com/dns-targeted-zone-builds/" target="_blank" rel="noopener noreferrer">How we halved DNS build delay and cut memory use by 85%</a> · <a href="https://blog.cloudflare.com/introducing-quicksilver-configuration-distribution-at-internet-scale/" target="_blank" rel="noopener noreferrer">Introducing Quicksilver: Configuration Distribution at Internet Scale</a></p>
