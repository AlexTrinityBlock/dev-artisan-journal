---
title: "VersityGW (Apache-2.0) Deep Dive: A Stateless Go S3 Translation Gateway Without Proprietary Lock-In"
description: "A practical engineering guide to Versity S3 Gateway (versitygw v1.11.0, Apache-2.0): why teams migrating off AGPLv3/archived MinIO choose a stateless Fiber/Fasthttp S3 translation layer over POSIX, ScoutFS, Azure Blob, S3 Proxy, and S3 RDMA, complete with official benchmarks and an interactive CLI explorer."
pubDate: 2026-12-02T17:09:42+01:00
category: "Engineering"
tags: ["VersityGW", "S3 Gateway", "Apache-2.0", "Go", "Object Storage", "MinIO Alternative", "POSIX"]
keywords: ["VersityGW", "Stateless S3 Gateway", "Apache-2.0 Object Storage", "Go Fiber Fasthttp S3", "POSIX S3 Translation", "S3 RDMA & ScoutFS", "MinIO Alternative 2026", "Distributed Storage", "Cloud Infrastructure Engineer", "Backend Architecture"]
featured: false
author: "Alex.Hsiao"
readTime: "11 min read"
cardImage: "./cover.webp"
cardImageAlt: "VersityGW Apache-2.0 cover featuring official Versity logo and stateless Go/Fiber S3 translation architecture (~12 MB RSS, 6,100+ MiB/s) across 5 backends"
---

# VersityGW (Apache-2.0) Deep Dive: A Stateless Go S3 Translation Gateway Without Proprietary Lock-In

If your infrastructure team only needs an S3 API in front of files you already store—on local NVMe, ZFS, CephFS, NFS, or an archival filesystem—running a monolithic, erasure-coded object store just to get HTTP SigV4 endpoints is architectural overkill. And once a monolithic object store locks your data into an opaque internal blob format under a copyleft or archived license, migrating away means copying petabytes over the wire. **Versity S3 Gateway (`versitygw`)** solves this from first principles: it is a lightweight, stateless, **Apache-2.0** S3 translation gateway written in Go that exposes standard S3 APIs directly on top of POSIX filesystems, ScoutFS, Azure Blob Storage, upstream S3 endpoints, or custom Go plugins—without ever taking hostage of your underlying data layout.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/versity/versitygw" target="_blank" rel="noopener noreferrer">versity/versitygw (GitHub)</a> · <a href="https://www.versity.com/products/versitygw/" target="_blank" rel="noopener noreferrer">Versity S3 Gateway Official Product Page</a> · <a href="https://github.com/versity/versitygw/releases/tag/v1.11.0" target="_blank" rel="noopener noreferrer">VersityGW v1.11.0 Release Notes</a> · <a href="https://github.com/versity/versitygw/wiki" target="_blank" rel="noopener noreferrer">VersityGW Official Wiki</a> · <a href="https://github.com/versity/versitygw/wiki/Performance" target="_blank" rel="noopener noreferrer">Versity S3 Gateway Performance Benchmarks</a> · <a href="https://www.apache.org/licenses/LICENSE-2.0" target="_blank" rel="noopener noreferrer">Apache License 2.0</a></p>

<div class="s3-brand-head"><span class="s3-brand-logo-wrap"><img class="s3-brand-logo" src="/images/versitygw-apache-2-0/versitygw-logo.svg" alt="Versity official logo" width="150" height="53" loading="lazy" /></span><span class="s3-brand-meta">APACHE-2.0 · STATELESS GO S3 GATEWAY · V1.11.0</span></div>

<section class="mfig-lead">
  <div class="mfig-lead-head">
    <span class="card-tag">30-SECOND TL;DR // VERSITYGW v1.11.0 (APACHE-2.0)</span>
    <p class="mfig-lead-kicker">An S3 translation layer that keeps your files readable as ordinary files, scales statelessly behind any TCP/HTTP load balancer, and ships under a permissive Apache-2.0 license.</p>
    <h3 class="mfig-lead-title">Three reasons engineering teams are standardizing on VersityGW.</h3>
    <p class="mfig-lead-sub">Permissive licensing, ~12 MB idle footprint, and zero-lock-in POSIX and clustered-FS backends.</p>
  </div>
  <div class="mfig-lead-grid">
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/></svg></div>
      <div class="mfig-tag">01 / LICENSE &amp; OWNERSHIP</div>
      <h4>Apache-2.0, zero lock-in</h4>
      <p>Permissive Apache-2.0 license with ~3,188 GitHub stars and active v1.11.0 releases. Objects on POSIX remain plain directories and files.</p>
      <div class="mfig-meta">APACHE-2.0 · NO COPYLEFT</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="16" height="16" x="4" y="4" rx="2"/><rect width="6" height="6" x="9" y="9" rx="1"/><path d="M15 2v2"/><path d="M15 20v2"/><path d="M2 15h2"/><path d="M2 9h2"/><path d="M20 15h2"/><path d="M20 9h2"/><path d="M9 2v2"/><path d="M9 20v2"/></svg></div>
      <div class="mfig-tag">02 / STATELESS GO ENGINE</div>
      <h4>~12 MB RSS, 6,100+ MiB/s</h4>
      <p>Built on Fiber, Fasthttp, and aws-sdk-go-v2. Stateless nodes scale horizontally behind NGINX, HAProxy, or Pound with zero cluster gossip.</p>
      <div class="mfig-meta">11,908 KB IDLE · EMBEDGW</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/></svg></div>
      <div class="mfig-tag">03 / MODULAR BACKENDS</div>
      <h4>POSIX to S3 over RDMA</h4>
      <p>One S3 frontend over posix, scoutfs, s3 proxy, azure blob, custom Go plugins, or vgwrdma (NVIDIA cuObject GPUDirect Storage).</p>
      <div class="mfig-meta">5+ BACKENDS · WEBGUI · IAM</div>
    </div>
  </div>
</section>

---

## 1. Why VersityGW Matters Now: Apache-2.0 vs. AGPLv3 and Archived MinIO

For years, engineering teams that needed a self-hosted S3 endpoint over an existing NAS, SAN, or local filesystem reached for MinIO's gateway mode. That era ended in two stages: first, MinIO shifted its license from Apache-2.0 to **AGPLv3** and deprecated its NAS/filesystem gateway mode in favor of its own proprietary erasure-coded storage engine; later, MinIO moved its open-source repository into an **archived** state. For organizations building commercial appliances, SaaS platforms, or hybrid data-lake pipelines, AGPLv3 network-copyleft obligations and an unmaintained upstream create immediate legal and operational risk.

**VersityGW (`versity/versitygw`)** fills that exact gap cleanly:

- **True Apache-2.0 licensing:** You can embed, fork, redistribute, or bundle `versitygw` inside commercial products and internal platforms without copyleft source-disclosure triggers.
- **Actively maintained:** With roughly **3,188 GitHub stars** and regular releases—most recently **`v1.11.0` (released November 6, 2026)**—the project ships continuous improvements across S3 compatibility, IAM caching, Azure backend metadata, and WebGUI tooling.
- **Translation layer, not a storage engine:** VersityGW does not try to reinvent RAID, ZFS, Ceph, or Lustre. It assumes you already have a reliable filesystem or object store and focuses 100% on high-throughput, spec-compliant S3 protocol translation.

---

## 2. Stateless Architecture & the Go / Fiber Engine

Most distributed object stores embed a metadata database, consensus ring, or gossip layer inside the server binary. That coupling forces you to manage cluster membership, quorum recovery, and stateful upgrades. VersityGW takes the opposite design: **the gateway is completely stateless**.

Under the hood, `versitygw` is written in **Go** on top of **Fiber** / **Fasthttp** for zero-allocation HTTP request handling and **aws-sdk-go-v2** types for canonical S3 XML/JSON serialization, SigV4/SigV2 authentication, and multipart upload semantics. Because no request state or bucket index lives in gateway memory (aside from optional, bounded IAM caches), you can run **N** identical `versitygw` processes behind a standard Layer-4 or Layer-7 load balancer—**NGINX**, **HAProxy**, or **Pound**—and scale horizontally in a straight line.

Two architectural properties stand out in production:

1. **Tiny baseline footprint:** An idle `versitygw` process consumes only **~12 MB of RSS** (`11,908 kbytes`), making it trivial to run as a Kubernetes sidecar, a systemd unit on every storage node, or a lightweight container fleet.
2. **Embeddable as a Go library (`embedgw`):** Beyond the standalone CLI binary, VersityGW exposes an embeddable Go package (`embedgw`) so Go services can mount an in-process S3 server directly inside their own binary for testing, appliance control planes, or custom data-plane services.

<figure class="mfig">
  <img src="/images/versitygw-apache-2-0/stateless-arch.avif" alt="VersityGW stateless architecture showing S3 clients connecting through a load balancer to horizontally scaled Go/Fiber gateway instances backed by shared POSIX, ScoutFS, S3, or Azure storage" width="1200" height="675" loading="lazy" />
  <figcaption>Figure 1 — Stateless gateway topology: multiple VersityGW instances sit behind a standard load balancer with zero inter-node gossip, translating S3 requests directly against shared storage backends. Source: VersityGW official documentation.</figcaption>
</figure>

---

## 3. S3-to-POSIX Translation Without Vendor Lock-In

The defining feature of VersityGW's `posix` backend is **zero data lock-in**. When an S3 client uploads `s3://datasets/2026/12/events.parquet`, VersityGW does not chunk it into hashed internal blobs or bury it inside an opaque key-value store. Instead:

- **Buckets map to top-level directories** inside your configured root directory (e.g., `/mnt/nvme/datasets`).
- **Object keys map to regular POSIX files and subdirectories** (`/mnt/nvme/datasets/2026/12/events.parquet`).
- **S3 metadata, ACLs, content-type, and user-defined `x-amz-meta-*` headers** are stored in **filesystem extended attributes (`xattr`)** by default—or in **sidecar metadata files** when targeting filesystems without `xattr` support (such as certain NFS exports).
- **Optional bucket versioning (`--versioning-dir`)** stores object version history cleanly in a separate directory tree without polluting the primary POSIX namespace.

Because the mapping is 1:1 with standard POSIX paths, **your files remain immediately readable with `ls`, `cp`, `tar`, `rsync`, Python, or Spark even if you shut `versitygw` down completely**. That works across **ext4, XFS, ZFS, NFS, and CephFS**, letting legacy HPC/analytics jobs read files over POSIX while modern cloud-native tools read and write the exact same data over S3.

<figure class="mfig">
  <img src="/images/versitygw-apache-2-0/posix-translation-arch.svg" alt="Monochrome diagram illustrating VersityGW S3-to-POSIX translation: S3 PUT/GET mapped to POSIX directories and files with xattr or sidecar metadata and optional versioning directory" width="840" height="390" loading="lazy" />
  <figcaption>Figure 2 — S3-to-POSIX translation path: VersityGW maps S3 buckets and keys 1:1 onto standard filesystem directories and regular files, isolating S3 metadata in xattr or sidecar files.</figcaption>
</figure>

---

## 4. Five Modular Backends & S3 Over RDMA (`vgwrdma`)

VersityGW's storage interface (`Backend`) cleanly decouples the S3 protocol handler from where bytes actually land. Out of the box, `versitygw` supports five primary backend modes plus a specialized RDMA transport:

| Backend / Mode | Target Storage | Key Mechanism & Use Case |
| :--- | :--- | :--- |
| **`posix`** | ext4, XFS, ZFS, NFS, CephFS | 1:1 directory/file mapping with `xattr` or sidecar metadata and optional `--versioning-dir`. |
| **`scoutfs`** | Versity **ScoutFS** / **ScoutAM** | Dual-protocol clustered HSM: high-speed NVMe/SSD tier + tape/cloud archive with native S3 & POSIX access. |
| **`s3`** | Upstream S3-compatible server | S3-to-S3 proxy for protocol normalization, SigV4/SigV2 bridging, IAM/ACL enforcement, or edge caching. |
| **`azure`** | Azure Blob Storage | Translates S3 API calls to Azure Blob containers; **`v1.11.0`** adds an optional meta container for bucket settings. |
| **`plugin`** | Custom Go backend | Dynamically loaded Go backend plugin implementing VersityGW's `Backend` interface for bespoke storage engines. |

### Dual-Protocol Clustered HSM with `scoutfs`

In media, genomics, and national-lab archives, **ScoutFS** (and Versity's **ScoutAM** archive manager) pairs an NVMe/SSD metadata and cache tier with high-capacity tape or cold object tiers. VersityGW's `scoutfs` backend leverages ScoutFS-native ioctls and extended attributes so that **both POSIX clients and S3 clients share a single consistent namespace**—including offline/staged file status awareness—without duplicating petabytes across two separate storage silos.

<figure class="mfig">
  <img src="/images/versitygw-apache-2-0/scoutam-dual-protocol.avif" alt="ScoutAM dual-protocol architecture diagram showing simultaneous POSIX file access and VersityGW S3 access over a unified ScoutFS clustered filesystem and archive tiers" width="1200" height="675" loading="lazy" />
  <figcaption>Figure 3 — Dual-protocol File + S3 access on ScoutFS/ScoutAM: HPC and media pipelines access files via POSIX while cloud-native apps hit the same namespace via VersityGW S3. Source: Versity.</figcaption>
</figure>

### S3 Over RDMA (`vgwrdma`) with NVIDIA `cuObject`

For AI training clusters and GPU-dense nodes, TCP/IP kernel-space copies become the bottleneck long before NVMe or InfiniBand/RoCE links saturate. VersityGW includes **`vgwrdma`**, an **S3 over RDMA** mode built around **NVIDIA `cuObject` / GPUDirect Storage for Objects**. Instead of bouncing multi-gigabyte checkpoints through host CPU buffers and TCP sockets, `vgwrdma` negotiates RDMA memory-region transfers over S3 control requests so bytes stream directly between storage NICs and GPU/host RDMA buffers.

---

## 5. Interactive Backend & CLI Explorer

Use the interactive explorer below to switch between `versitygw` backends (`posix`, `scoutfs`, `s3`, `azure`, `vgwrdma`), toggle production options (`--webui`, `--website`, `--iam-dir`, `--private-ports`, `--versioning-dir`), and inspect the exact generated CLI command and architecture notes.

<div class="vgw-demo" data-vgw-demo data-lang="en"></div>
<script src="/js/versitygw-demo.js" defer></script>

---

## 6. IAM, WebGUI, Static Websites & Production Ops (`v1.11.0`)

A translation gateway still needs enterprise authentication, observability, and operator ergonomics. VersityGW ships these as modular, opt-in subsystems rather than mandatory heavyweight dependencies:

- **Flexible IAM Backends:**
  - **Flat JSON (`--iam-dir`):** Zero-dependency local user and policy files for small deployments and CI.
  - **Standalone `iam` service + Gateway Cache (`v1.11.0`):** Run `versitygw` in dedicated `iam` mode behind a Unix domain socket (`--private-ports /tmp/vgw-iam.sock`) or private listener, paired with **`v1.11.0`'s gateway-side IAM cache** to eliminate repeated auth lookups on hot request paths.
  - **OIDC & AWS IAM APIs:** Authenticate via OpenID Connect providers or manage users programmatically with standard **`aws iam create-user`** CLI calls.
  - **Enterprise Directories:** Native integrations for **LDAP**, **HashiCorp Vault**, and **FreeIPA**.
- **Built-in WebGUI (`--webui :8080`):** Enable an embedded browser console directly from the gateway binary to browse buckets, inspect objects, upload/download files, and manage IAM accounts without deploying a separate dashboard container.
- **Static Website Hosting (`--website :8090`):** Serve S3 buckets directly as static HTTP websites (`index.html`, error documents) on a dedicated listener port.
- **Event Notifications:** Stream bucket object events (`ObjectCreated`, `ObjectRemoved`) to **Kafka**, **NATS**, **RabbitMQ**, or **HTTP webhooks** for event-driven pipelines.
- **Containers & Kubernetes:** Official multi-arch Docker images (`versity/versitygw:latest`) and an official OCI Helm chart (`oci://ghcr.io/versity/versitygw/charts/versitygw`) make deployment across bare metal and Kubernetes straightforward.

<figure class="mfig">
  <img src="/images/versitygw-apache-2-0/webgui.avif" alt="VersityGW built-in WebGUI screenshot showing bucket list, object browser, and management interface served via --webui" width="1200" height="720" loading="lazy" />
  <figcaption>Figure 4 — VersityGW's embedded WebGUI (--webui :8080) provides bucket and object management directly from the single Go binary. Source: VersityGW official repository.</figcaption>
</figure>

---

## 7. Official Benchmarks & Resource Footprint

VersityGW publishes reproducible `s3bench` benchmarks on its official wiki, tested on a **Dell R750** equipped with **dual Intel Xeon Silver 4314** processors and **256 GB RAM**. The measurements isolate both end-to-end proxy overhead and the theoretical ceiling of the Go/Fiber S3 frontend (`noop` backend).

### 1 MiB PUT: Gateway Proxy vs. Direct S3 Server

When proxying **1 MiB PUT** requests against an upstream S3 server, `versitygw` adds minimal latency and stays remarkably lean under high concurrency:

- **350 concurrent PUTs** sustained cleanly at **~35% CPU utilization** and **~80 MB RSS**.
- Throughput tracks the direct-to-S3 baseline closely across concurrency levels, confirming that Fiber/Fasthttp request parsing and SigV4 verification rarely become the bottleneck for typical object sizes.

<figure class="mfig">
  <img src="/images/versitygw-apache-2-0/bench-1m-put.avif" alt="Official VersityGW s3bench chart comparing 1 MiB PUT throughput through VersityGW versus direct S3 server access on Dell R750" width="1200" height="675" loading="lazy" />
  <figcaption>Figure 5 — Official 1 MiB PUT benchmark (Dell R750, dual Xeon Silver 4314, 256 GB RAM): VersityGW tracks direct S3 server throughput while holding 350 concurrent PUTs at ~35% CPU and ~80 MB RSS. Source: VersityGW Performance Wiki.</figcaption>
</figure>

### Peak Frontend Ceiling (`noop` Backend)

Using the `noop` backend (which validates S3 requests and SigV4 signatures without writing to disk) reveals the raw ceiling of VersityGW's HTTP/S3 engine:

- **1 MiB PUT:** Peaks at **~1,400 MiB/s**.
- **10 GiB Multipart PUT (64 MiB parts):** Peaks at **>6,100 MiB/s** while consuming only **~41 MB RSS** and **~140% CPU**—the vast majority of that CPU going directly to **SigV4 SHA-256 payload checksumming** rather than HTTP routing or Go GC.

<figure class="mfig">
  <img src="/images/versitygw-apache-2-0/bench-10g-noop.avif" alt="Official VersityGW noop backend benchmark showing >6,100 MiB/s throughput on 10 GiB 64-MiB-part multipart PUTs at ~41 MB RSS" width="1200" height="675" loading="lazy" />
  <figcaption>Figure 6 — Official noop frontend peak benchmark: 10 GiB multipart PUTs (64 MiB parts) exceed 6,100 MiB/s at ~41 MB RSS and ~140% CPU (dominated by SigV4 SHA-256 checksumming). Source: VersityGW Performance Wiki.</figcaption>
</figure>

### The Honest Caveat: Small-Object Metadata & ACL Amplification

Throughput numbers on 1 MiB–10 GiB objects tell only half the story. In **small-object, metadata-heavy workloads** (thousands of tiny 1–4 KB `GET`/`HEAD` requests per second), **un-cached ACL and bucket-policy lookups** can turn **1 incoming S3 request into 2 backend calls** (one to check ACL/metadata, one to fetch the object). On high-latency backends like remote `s3` proxy or `azure`, that 2x round-trip amplification directly halves small-object IOPS unless mitigated with caching (such as `v1.11.0`'s gateway-side IAM cache) or local NVMe `xattr` metadata.

---

## 8. VersityGW vs. MinIO: Architecture & Migration Summary

If you are evaluating VersityGW as a replacement for MinIO (or MinIO's deprecated gateway mode), the trade-offs are architectural rather than cosmetic:

| Dimension | VersityGW (`v1.11.0`) | MinIO (Open-Source / Archived) |
| :--- | :--- | :--- |
| **License** | **Apache-2.0** (permissive) | **AGPLv3** (network copyleft; repo archived) |
| **Core Role** | Stateless S3 translation gateway | Stateful erasure-coded object store (NAS gateway deprecated) |
| **Idle Memory** | **~12 MB RSS** (`11,908 kbytes`) | Hundreds of MBs to GBs per node |
| **Data Format on Disk** | Native POSIX files/dirs + `xattr`/sidecar | Proprietary `xl.meta` + erasure-coded parts |
| **Direct POSIX Access** | **Yes** — files readable without gateway | **No** — requires S3 API or `mc` |
| **Scaling Model** | Stateless behind NGINX / HAProxy / Pound | Stateful distributed server pools & quorum |
| **Storage Backends** | `posix`, `scoutfs`, `s3`, `azure`, `plugin`, `vgwrdma` | Local/JBOD drives (erasure coding) |
| **Embedded Go Library** | **Yes** (`embedgw`) | No |

### When to Choose VersityGW

Choose **VersityGW** when you already trust your underlying storage—ZFS, CephFS, NFS, NVMe arrays, ScoutFS, or Azure Blob—and want a **permissive Apache-2.0, ultra-lean, horizontally scalable S3 translation layer** with zero data lock-in. Keep a clustered object store like Ceph RGW or Garage only when you specifically need the S3 layer itself to manage raw-disk erasure coding and cross-rack replication.

<p class="mfig-source-note"><span class="mfig-source-label">CANONICAL REFERENCES</span> <a href="https://github.com/versity/versitygw" target="_blank" rel="noopener noreferrer">versity/versitygw (GitHub)</a> · <a href="https://www.versity.com/products/versitygw/" target="_blank" rel="noopener noreferrer">Versity S3 Gateway Official Product Page</a> · <a href="https://github.com/versity/versitygw/releases/tag/v1.11.0" target="_blank" rel="noopener noreferrer">VersityGW v1.11.0 Release Notes</a> · <a href="https://github.com/versity/versitygw/wiki" target="_blank" rel="noopener noreferrer">VersityGW Official Wiki</a> · <a href="https://github.com/versity/versitygw/wiki/Performance" target="_blank" rel="noopener noreferrer">Versity S3 Gateway Performance Benchmarks</a> · <a href="https://www.apache.org/licenses/LICENSE-2.0" target="_blank" rel="noopener noreferrer">Apache License 2.0</a></p>
