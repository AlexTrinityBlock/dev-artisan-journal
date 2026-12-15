---
title: "Longhorn CSI Volume Encryption Deep Dive: How dm-crypt and LUKS2 Protect Kubernetes Data-at-Rest"
description: "A plain-language and engineering deep dive into Longhorn CSI volume encryption (v1.13.x): how NodeStageVolume, dm-crypt, and LUKS2 encrypt Kubernetes persistent volumes, why replicas and S3/NFS backups store only ciphertext, and how to configure global vs. per-volume encryption Secrets."
pubDate: 2026-12-15T12:00:00+08:00
category: "Kubernetes"
tags: ["Kubernetes", "Longhorn", "CSI", "LUKS2", "Storage Security", "dm-crypt"]
keywords: ["Longhorn volume encryption", "Longhorn CSI LUKS2", "dm-crypt Kubernetes", "NodeStageVolume cryptsetup", "Longhorn StorageClass CRYPTO_KEY_VALUE", "Longhorn per-volume Secret", "Kubernetes data-at-rest encryption", "Longhorn v1.13.1 encryption", "cryptsetup luksFormat luksOpen", "csi.allowControllerSecretAccess"]
featured: false
author: "Alex.Hsiao"
readTime: "14 min read"
cardImage: ./cover.webp
cardImageAlt: "Editorial cover for Longhorn CSI volume encryption deep dive with dm-crypt and LUKS2"
---

# Longhorn CSI Volume Encryption Deep Dive: How dm-crypt and LUKS2 Protect Kubernetes Data-at-Rest

When a Kubernetes workload writes sensitive data to a persistent disk, simply locking down Pod **RBAC (Role-Based Access Control—Kubernetes's permission rules)** is not enough. If someone snapshots the underlying volume, pulls a replica off a worker node, or browses an **S3-compatible object storage** backup bucket, unencrypted blocks can expose everything on disk. **Longhorn** solves this natively in its **Container Storage Interface (CSI)** node plugin using Linux's battle-tested **`dm-crypt`** kernel subsystem and **`LUKS2`** (Linux Unified Key Setup) format—encrypting data transparently before a single byte ever reaches Longhorn's replicated block device.

If storage security acronyms like **CSI**, **LUKS2**, **`dm-crypt`**, **Argon2i**, and **XTS** feel overwhelming, you do not need to be a Linux kernel maintainer to follow along. Think of `dm-crypt` as an **invisible armored vault door** sitting between your Pod's filesystem and the raw virtual disk: your application writes normal files in plain sight, and `dm-crypt` scrambles every block on the way down and unscrambles it on the way back up. Below, we start with a plain-language glossary, then trace Longhorn's exact CSI lifecycle (`NodeStageVolume` → `NodePublishVolume` → `NodeUnstageVolume`), complete YAML configurations, and production caveats.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://longhorn.io/docs/latest/advanced-resources/security/volume-encryption/" target="_blank" rel="noopener noreferrer">Volume Encryption | Longhorn</a> · <a href="https://github.com/longhorn/longhorn" target="_blank" rel="noopener noreferrer">longhorn/longhorn</a> · <a href="https://github.com/longhorn/longhorn-manager/blob/master/csi/node_server.go" target="_blank" rel="noopener noreferrer">longhorn-manager/csi/node_server.go</a> · <a href="https://github.com/longhorn/longhorn-manager/blob/master/csi/crypto/crypto.go" target="_blank" rel="noopener noreferrer">longhorn-manager/csi/crypto/crypto.go</a> · <a href="https://kubernetes-csi.github.io/docs/secrets-and-credentials-storage-class.html" target="_blank" rel="noopener noreferrer">Secrets and Credentials in StorageClass | Kubernetes CSI</a> · <a href="https://gitlab.com/cryptsetup/cryptsetup" target="_blank" rel="noopener noreferrer">cryptsetup / LUKS2</a></p>

<figure class="mfig">
  <img src="/images/longhorn-csi-luks2-encryption/longhorn-horizontal-logo.avif" alt="Official Longhorn CNCF cloud-native distributed block storage project logo" loading="lazy" />
  <figcaption>Figure 1 — Longhorn is a CNCF cloud-native distributed block storage system for Kubernetes that implements transparent data-at-rest encryption via CSI, dm-crypt, and LUKS2. Source: <a href="https://longhorn.io/docs/latest/advanced-resources/security/volume-encryption/" target="_blank" rel="noopener noreferrer">longhorn.io</a>.</figcaption>
</figure>

---

## 1. Plain-Language Glossary: Every Term Decoded

Before reading Go source paths or YAML templates, it helps to map every Kubernetes and Linux storage term to what it actually does on disk.

- **Pod, PVC, PV, and `StorageClass`:** A **Pod** is your running application container. When it needs durable storage, it submits a **PVC (PersistentVolumeClaim)**—a request slip saying "I need 20 GiB of encrypted storage." A **`StorageClass`** is the storage menu template that tells Kubernetes *how* to fulfill that request (which CSI driver to call, what parameters to pass, and which Secret holds the encryption key). Kubernetes then binds the PVC to a **PV (PersistentVolume)** backed by Longhorn.
- **CSI (Container Storage Interface):** The standard plugin API that lets Kubernetes talk to external storage systems like Longhorn without hard-coding storage vendor logic into Kubernetes itself. CSI splits work into a **Controller** (cluster-level attach/create/resize) and a **Node** plugin (node-level formatting, decryption, and mounting).
- **Kubernetes `Secret` (`stringData` vs. `data`):** A Kubernetes API object for storing sensitive values such as passphrases. In YAML, `stringData` accepts plain UTF-8 text (Kubernetes base64-encodes it automatically on save), whereas `data` requires you to supply pre-encoded base64 strings.
- **Block Device (`/dev/longhorn/<vol>`) vs. Filesystem (`ext4`/`xfs`) & `mkfs`:** A **block device** is a raw, unformatted array of bytes—like a blank hard drive with no folders or filenames. Longhorn exposes each attached volume on the Linux host at `/dev/longhorn/<volume-name>`. Before a Pod can store files, Linux must write a **filesystem** (like `ext4` or `xfs`) onto that block device using **`mkfs`** (make filesystem).
- **`dm-crypt` / Device Mapper (`/dev/mapper/<vol>`):** Linux's kernel-level disk encryption framework. Using our **armored vault door** analogy: `/dev/longhorn/<vol>` is the raw storage vault on the outside (containing only scrambled ciphertext), `/dev/mapper/<vol>` is the unlocked virtual doorway on the inside (presenting clean plaintext to the filesystem), and `dm-crypt` is the real-time translator standing in the doorway encrypting every write and decrypting every read in kernel memory.
- **LUKS / LUKS2 & the 16 MiB Header:** **LUKS (Linux Unified Key Setup)** is the standard on-disk format for Linux disk encryption, and **LUKS2** is its modern v2 specification. LUKS2 reserves a metadata header (typically **16 MiB** at the start of the raw block device) that stores the cipher parameters, key slots, and cryptographic salt—so Linux can verify your passphrase before unlocking the disk.
- **`cryptsetup`:** The Linux user-space command-line tool that talks to the `dm-crypt` kernel module. Longhorn invokes `cryptsetup` subcommands under the hood:
  - `isLuks`: Checks whether a raw device already has a LUKS header.
  - `luksFormat --type luks2`: Initializes a brand-new 16 MiB LUKS2 header and key slot on an empty disk.
  - `luksOpen`: Verifies the passphrase and creates the decrypted virtual block device `/dev/mapper/<vol>`.
  - `luksClose`: Tears down `/dev/mapper/<vol>` and wipes the active key from kernel memory.
  - `resize`: Expands the active `dm-crypt` mapping after the underlying block device grows.
  - `status`: Queries whether a mapped device is currently open and active.
- **Bind Mount:** A Linux mount operation (`mount --bind`) that projects an already-mounted directory from one path (the node's global staging directory) into another path (a specific Pod's private container directory).
- **Cipher & Key Derivation Terms (`AES-XTS`, `SHA-256`, `Argon2i`, `PBKDF`/`PBKDF2`, `FIPS`):**
  - **`AES-XTS` (`aes-xts-plain64`)**: The default symmetric block-cipher mode for disk encryption, encrypting each disk sector independently so random reads/writes stay fast.
  - **`SHA-256`**: A cryptographic hash function used to verify integrity and derive keys.
  - **`Argon2i` / `PBKDF` / `PBKDF2`**: **Password-Based Key Derivation Functions** that intentionally add computational work when turning a human passphrase into a raw binary encryption key, slowing down brute-force attacks. LUKS2 defaults to `Argon2i` (memory-hard), while **FIPS** (Federal Information Processing Standards) environments can configure `pbkdf2` to satisfy compliance rules.
- **Operational Terms:**
  - **Data-at-Rest**: Data sitting idle on physical disks, snapshots, or object-store backups (as opposed to data in transit over the network).
  - **Replica, Snapshot, and Backup**: In Longhorn, a **Replica** is a synchronous copy of a volume's blocks stored on a node's disk; a **Snapshot** is a point-in-time delta on the volume; a **Backup** pushes compressed snapshot blocks to external S3 or **NFS (Network File System)** storage.
  - **RWX (`ReadWriteMany`)**: An access mode where multiple Pods on different nodes mount the same volume simultaneously (in Longhorn, backed by a Share Manager Pod exporting **NFSv4**, a network file-sharing protocol).
  - **`TRIM` / `fstrim` (`--allow-discards`)**: Commands that tell the storage layer which filesystem blocks were deleted so sparse disk space can be reclaimed; disabled by default on encrypted devices unless explicitly permitted.
  - **Host Mount & IPC Namespaces (`dm_crypt`)**: Linux isolation boundaries. Longhorn's CSI node plugin runs in the host mount and **IPC (Inter-Process Communication)** namespaces so `cryptsetup` inside the container can load and communicate with the host kernel's `dm_crypt` module and **`udev`** (Linux's device-event manager that creates `/dev/*` nodes).

### Quick-Reference Cheat Sheet

| Term | Plain-Language Role |
| :--- | :--- |
| **`/dev/longhorn/<vol>`** | Raw, encrypted block device attached to the Linux worker node by Longhorn |
| **`/dev/mapper/<vol>`** | Decrypted virtual block device exposed by `dm-crypt` after `luksOpen` |
| **`LUKS2` Header** | 16 MiB metadata block at the front of the volume storing cipher info and key slots |
| **`cryptsetup`** | User-space CLI that initializes LUKS2 headers and opens/closes `dm-crypt` mappings |
| **`NodeStageVolume`** | CSI step where Longhorn reads the Secret, unlocks LUKS2, runs `mkfs` (if new), and mounts |
| **`NodePublishVolume`** | CSI step that bind-mounts the already-unlocked staging path into the Pod |

---

## 2. Architecture: Why Encryption Lives in `NodeStageVolume`

To understand why Longhorn encrypts volumes the way it does, look at how Longhorn integrates with Kubernetes's CSI architecture.

<figure class="mfig">
  <img src="/images/longhorn-csi-luks2-encryption/how-longhorn-works-with-k8s.avif" alt="Official Longhorn architecture diagram showing Kubernetes CSI integration, Longhorn Manager, Longhorn Engine, and node replicas" loading="lazy" />
  <figcaption>Figure 2 — Official Longhorn architecture with Kubernetes: Longhorn Manager coordinates CSI and Engine instances per volume, while Replicas persist raw blocks across nodes. Source: <a href="https://longhorn.io/docs/latest/concepts/" target="_blank" rel="noopener noreferrer">longhorn.io/docs/latest/concepts</a>.</figcaption>
</figure>

A common architectural question is: **Why doesn't the Longhorn Controller encrypt the volume during `ControllerPublishVolume`?**

1. **The Controller never sees the filesystem or plaintext I/O:** `ControllerPublishVolume` only attaches the Longhorn Engine to the target node so `/dev/longhorn/<vol>` appears as a raw block device. It does not mount filesystems or intercept Pod writes.
2. **Keys stay strictly on the node where the Pod runs:** By performing `cryptsetup` operations inside **`NodeStageVolume`** (`csi/node_server.go`), the encryption passphrase is only read by the CSI node plugin on the worker node hosting the Pod—and the unlocked `/dev/mapper/<vol>` device never leaves that node's kernel memory.
3. **Tighter RBAC since Longhorn v1.13.x (`csi.allowControllerSecretAccess=false`):** Earlier CSI configurations often referenced both `csi.storage.k8s.io/provisioner-secret-*` and `csi.storage.k8s.io/node-stage-secret-*`. In Longhorn v1.13.x, **only `node-stage-secret-name`, `node-stage-secret-namespace`, `node-publish-secret-name`, and `node-publish-secret-namespace` are required**—the provisioner/controller does not need `provisioner-secret-*` at all. That allows administrators to set `csi.allowControllerSecretAccess=false` in **Helm (Kubernetes's package manager)** or deployment values, stripping Secret-read permissions from the CSI controller entirely.

<figure class="mfig">
  <img src="/images/longhorn-csi-luks2-encryption/longhorn-dm-crypt-layer-stack.svg" alt="Monochrome layer stack diagram showing Pod bind mount, ext4 or xfs filesystem, dm-crypt /dev/mapper/<vol>, 16 MiB LUKS2 header, /dev/longhorn/<vol> raw ciphertext, and Longhorn replicas and S3/NFS backups" loading="lazy" />
  <figcaption>Figure 3 — Longhorn dm-crypt / LUKS2 layer stack: encryption sits in kernel space between the filesystem and /dev/longhorn/&lt;vol&gt;, ensuring replicas, snapshots, and S3/NFS backups only ever handle ciphertext. Source: synthesized from <a href="https://github.com/longhorn/longhorn-manager/blob/master/csi/node_server.go" target="_blank" rel="noopener noreferrer">longhorn-manager/csi/node_server.go</a>.</figcaption>
</figure>

---

## 3. End-to-End CSI Lifecycle: From `Attach` to `luksClose`

Let's trace every CSI **RPC (Remote Procedure Call)** in `longhorn-manager/csi/node_server.go` and `longhorn-manager/csi/crypto/crypto.go` when a Pod mounts an encrypted Longhorn volume for the first time—and when it restarts or expands later.

<figure class="mfig">
  <img src="/images/longhorn-csi-luks2-encryption/longhorn-csi-luks2-lifecycle.svg" alt="Monochrome lifecycle flow diagram showing ControllerPublishVolume, NodeStageVolume with cryptsetup isLuks/luksFormat/luksOpen and mkfs, NodePublishVolume bind mount, NodeUnstageVolume luksClose, and NodeExpandVolume cryptsetup resize" loading="lazy" />
  <figcaption>Figure 4 — Complete Longhorn CSI LUKS2 lifecycle: first-mount formatting vs. subsequent-mount unlock, Pod bind-mounting, and cleanup on unstage. Source: synthesized from <a href="https://github.com/longhorn/longhorn-manager/blob/master/csi/node_server.go" target="_blank" rel="noopener noreferrer">node_server.go</a> &amp; <a href="https://github.com/longhorn/longhorn-manager/blob/master/csi/crypto/crypto.go" target="_blank" rel="noopener noreferrer">crypto.go</a>.</figcaption>
</figure>

### Step 1: `ControllerPublishVolume` — Raw Block Attachment
When Kubernetes schedules a Pod to a node, the CSI controller attaches the Longhorn volume to that node. On the host Linux OS, Longhorn's Engine creates the raw block device:

```text
/dev/longhorn/<volume-name>
```

At this point, no encryption or filesystem logic has run yet.

### Step 2: `NodeStageVolume` — Unlocking (or Formatting) the Vault
Next, **`kubelet`** (the Kubernetes node agent running on every worker node) calls `NodeStageVolume` on the node's Longhorn CSI plugin, passing the `Secrets` map referenced by `csi.storage.k8s.io/node-stage-secret-name` and `node-stage-secret-namespace`.

1. **Secret Validation:** Longhorn reads `CRYPTO_KEY_VALUE` (required) and optional overrides (`CRYPTO_KEY_CIPHER`, `CRYPTO_KEY_HASH`, `CRYPTO_KEY_SIZE`, `CRYPTO_PBKDF`, `CRYPTO_PBKDF_FORCE_ITERATIONS`, `CRYPTO_PBKDF_MEMORY`—used to tune PBKDF2 iteration count or Argon2i memory cost) from the Secret.
2. **Check Existing LUKS Header (`cryptsetup isLuks`):** Longhorn runs `cryptsetup isLuks /dev/longhorn/<vol>`.
   - **First-ever mount (blank volume):** `isLuks` returns false. Longhorn runs `cryptsetup luksFormat --type luks2` with the configured cipher (default `aes-xts-plain64`), hash (default `sha256`), key size (default `256` bits), and PBKDF (default `argon2i`), writing the **16 MiB LUKS2 header** to the start of the device.
   - **Subsequent mount (existing volume / Pod rescheduled):** `isLuks` returns true, so `luksFormat` is **skipped**—protecting existing data from ever being overwritten.
3. **Open the Encrypted Mapping (`cryptsetup luksOpen`):** Longhorn pipes the passphrase to `cryptsetup luksOpen` (mapping `/dev/longhorn/<vol>` to `/dev/mapper/<vol>`).
4. **Filesystem Format & Stage Mount (`Filesystem` vs. `Block` Mode):**
   - **Filesystem Mode (supported since Longhorn v1.2.0):** If `/dev/mapper/<vol>` has no filesystem yet, Longhorn runs `mkfs` (`ext4` or `xfs`) on `/dev/mapper/<vol>` (never on `/dev/longhorn/<vol>`!) and mounts it to the node's global staging target path.
   - **Raw Block Mode (supported since Longhorn v1.6.0):** For `volumeMode: Block` PVCs (which expose the unformatted block device directly to the Pod without creating `ext4`/`xfs`, used by databases or workloads that manage raw storage themselves), Longhorn skips `mkfs` and stages `/dev/mapper/<vol>` directly as a decrypted block device.

### Step 3: `NodePublishVolume` — Bind-Mounting Into the Pod
`kubelet` calls `NodePublishVolume` to **bind-mount** the already-staged directory (or raw block device) into the Pod's container path.

- **`restageRequired` Safeguard:** If a volume was somehow detached and reattached without `NodeUnstageVolume` completing cleanly, Longhorn's node server detects the stale staging state (`restageRequired`) and refuses to expose a broken or unencrypted mount, forcing `kubelet` to re-run `NodeStageVolume` cleanly.

### Step 4: `NodeUnstageVolume` — Unmounting and Wiping Keys
When the last Pod using the volume leaves the node, `kubelet` calls `NodeUnstageVolume`:
1. Unmounts the staging target path.
2. Runs `cryptsetup luksClose <vol>`, which removes `/dev/mapper/<vol>` and erases the symmetric volume key from kernel memory.
3. `ControllerUnpublishVolume` detaches `/dev/longhorn/<vol>`.

### Step 5: Volume Expansion (`ControllerExpandVolume` + `NodeExpandVolume`)
When you increase a PVC's size:
1. `ControllerExpandVolume` grows the underlying Longhorn volume and `/dev/longhorn/<vol>`.
2. `NodeExpandVolume` runs **`cryptsetup resize`** on the active `/dev/mapper/<vol>` mapping first, and *then* grows the filesystem (`resize2fs` for `ext4`, `xfs_growfs` for `xfs`).

---

## 4. Configuration: Encryption `Secret` & `StorageClass` Patterns

To enable encryption, you create a Kubernetes `Secret` containing your cryptographic parameters and reference it from a `StorageClass`.

### Encryption `Secret` Manifest

```yaml
apiVersion: v1
kind: Secret
metadata:
  name: longhorn-crypto
  namespace: longhorn-system
type: Opaque
stringData:
  CRYPTO_KEY_VALUE: "replace-with-a-high-entropy-passphrase-at-least-32-chars"
  CRYPTO_KEY_PROVIDER: "secret"
  # Optional overrides (values below show Longhorn defaults):
  CRYPTO_KEY_CIPHER: "aes-xts-plain64"
  CRYPTO_KEY_HASH: "sha256"
  CRYPTO_KEY_SIZE: "256"
  CRYPTO_PBKDF: "argon2i"
  # For FIPS-compliant clusters, switch PBKDF to pbkdf2:
  # CRYPTO_PBKDF: "pbkdf2"
```

> **Note on `stringData` vs. `data`:** Using `stringData` lets you write readable strings in YAML; Kubernetes encodes them to base64 when storing the Secret in **`etcd`** (Kubernetes's cluster state database). Never commit real production passphrases to Git—use Sealed Secrets, External Secrets Operator, or a **KMS (Key Management Service, e.g., AWS KMS or HashiCorp Vault)** integration.

### Option A: Global Shared Secret (Single `Secret` for All PVCs)

In Option A, every PVC created from this `StorageClass` uses the exact same `longhorn-crypto` Secret in `longhorn-system`:

```yaml
apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: longhorn-crypto-global
provisioner: driver.longhorn.io
allowVolumeExpansion: true
reclaimPolicy: Delete
volumeBindingMode: Immediate
parameters:
  numberOfReplicas: "3"
  staleReplicaTimeout: "2880"
  encrypted: "true"
  csi.storage.k8s.io/node-stage-secret-name: "longhorn-crypto"
  csi.storage.k8s.io/node-stage-secret-namespace: "longhorn-system"
  csi.storage.k8s.io/node-publish-secret-name: "longhorn-crypto"
  csi.storage.k8s.io/node-publish-secret-namespace: "longhorn-system"
```

### Option B: Per-Volume Secret (`${pvc.name}` / `${pvc.namespace}`)

In multi-tenant clusters, sharing one passphrase across every team violates tenant isolation. Kubernetes CSI supports parameter templating so each PVC looks up its own dedicated Secret inside the PVC's namespace:

```yaml
apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: longhorn-crypto-per-volume
provisioner: driver.longhorn.io
allowVolumeExpansion: true
reclaimPolicy: Delete
volumeBindingMode: WaitForFirstConsumer
parameters:
  numberOfReplicas: "3"
  staleReplicaTimeout: "2880"
  encrypted: "true"
  csi.storage.k8s.io/node-stage-secret-name: "${pvc.name}-crypto"
  csi.storage.k8s.io/node-stage-secret-namespace: "${pvc.namespace}"
  csi.storage.k8s.io/node-publish-secret-name: "${pvc.name}-crypto"
  csi.storage.k8s.io/node-publish-secret-namespace: "${pvc.namespace}"
```

Notice that **neither Option A nor Option B includes `csi.storage.k8s.io/provisioner-secret-*`**. In Longhorn v1.13.x, omitting provisioner secrets keeps controller RBAC minimal (`csi.allowControllerSecretAccess=false`). Also note the `StorageClass` scheduling parameters: `volumeBindingMode: WaitForFirstConsumer` (recommended over `Immediate`) delays volume creation and binding until a Pod is actually scheduled onto a node, and `staleReplicaTimeout: "2880"` sets how many minutes (48 hours) Longhorn waits before purging a disconnected replica.

### Comparison: Global Shared Secret vs. Per-Volume Secret

| Dimension | Option A: Global Shared Secret | Option B: Per-Volume Secret |
| :--- | :--- | :--- |
| **Secret Management Overhead** | Low — manage one Secret in `longhorn-system` | Higher — each PVC needs `<pvc-name>-crypto` in its namespace |
| **Tenant Blast Radius** | High — one leaked passphrase decrypts all volumes in the class | **Isolated** — compromising one Secret affects only one PVC |
| **Automated Provisioning** | Works immediately for any new PVC | Requires a controller, **GitOps (Git-driven deployment)** template, or pre-created Secret |
| **Best Fit** | Single-tenant clusters, homelabs, shared internal tooling | Multi-tenant clusters, regulated workloads, strict compliance |

---

## 5. Why Replicas, Snapshots, and S3/NFS Backups Store Only Ciphertext

Understanding *where* `dm-crypt` sits in Longhorn's v1 data path explains one of Longhorn's strongest security properties.

<figure class="mfig">
  <img src="/images/longhorn-csi-luks2-encryption/longhorn-v1-data-path.avif" alt="Official Longhorn v1 data path diagram showing frontend block device, Longhorn Engine controller, and synchronous replication to Longhorn Replicas" loading="lazy" />
  <figcaption>Figure 5 — Longhorn v1 data path: the Longhorn Engine receives blocks from the frontend device (/dev/longhorn/&lt;vol&gt;) and replicates them to node Replicas. Because dm-crypt encrypts above /dev/longhorn/&lt;vol&gt;, all downstream replicas, snapshots, and backups remain encrypted. Source: <a href="https://longhorn.io/docs/latest/architecture/" target="_blank" rel="noopener noreferrer">longhorn.io/docs/latest/architecture</a>.</figcaption>
</figure>

Because `dm-crypt` sits **above** `/dev/longhorn/<vol>` in the Linux I/O stack:
- **Replicas on every worker node** receive already-encrypted 4 KiB sectors from the Longhorn Engine.
- **Snapshots** capture point-in-time deltas of encrypted blocks—there is no plaintext snapshot cache.
- **S3 and NFS Backups** upload compressed chunks of those encrypted blocks to your backup target. Even if someone gains read access to your S3 backup bucket, they only see LUKS2 ciphertext and cannot reconstruct files without the original `CRYPTO_KEY_VALUE` (plus the LUKS2 header).

> **Note on RWX (`ReadWriteMany`) Volumes:** Longhorn supports encrypted RWX volumes as well. The Share Manager Pod mounts the encrypted volume via `NodeStageVolume` (decrypting it with `dm-crypt` inside the Share Manager's node) and exports the filesystem over NFSv4 to client Pods. Make sure in-cluster network traffic is also encrypted (e.g., via **CNI (Container Network Interface)** with WireGuard or **mTLS (mutual TLS)**) if you require encryption-in-transit between client Pods and the Share Manager.

---

## 6. Production Caveats & Operational Checklist

Before rolling out Longhorn LUKS2 encryption in production, verify these five operational requirements:

1. **Node Prerequisites (`dm_crypt` + `cryptsetup`):** Every worker node that can run an encrypted Pod must have `cryptsetup` installed and the **`dm_crypt` kernel module** loaded (`modprobe dm_crypt`). Longhorn's CSI node plugin runs in the host mount and IPC namespaces so it can coordinate with the host kernel's device-mapper subsystem.
2. **16 MiB LUKS2 Header Overhead:** Formatting a volume with LUKS2 reserves ~16 MiB at the start of the block device. Account for this when sizing tiny PVCs (for example, a 100 MiB PVC will only have ~84 MiB of usable filesystem space).
3. **`TRIM` / `fstrim` (`--allow-discards`) Trade-off:** By default, `dm-crypt` does **not** pass `TRIM`/`DISCARD` requests down to the underlying device because revealing which sectors are empty can leak minor metadata patterns. If you rely on Longhorn's space reclamation (`fstrim`) for **sparse volumes** (volumes that only consume host disk space for blocks actually written), understand that `--allow-discards` is a deliberate security-vs.-capacity trade-off.
4. **Key Rotation Requires Explicit LUKS Key-Slot Management:** Changing `CRYPTO_KEY_VALUE` in a Kubernetes `Secret` does **not** automatically re-encrypt existing volumes—in fact, it will break `luksOpen` on the next Pod reschedule unless you first add the new passphrase to a LUKS2 key slot (`cryptsetup luksAddKey`) on the existing volume!
5. **Losing the Secret = Unrecoverable Data:** There is no "forgot password" backdoor in LUKS2. Back up your encryption Secrets (and their mapping to PVC/volume names) in an external KMS or encrypted vault separate from the cluster's `etcd` backups.

---

## Summary

Longhorn's CSI volume encryption pairs Kubernetes's standard `StorageClass` Secret model with Linux's native `dm-crypt` and `LUKS2` stack. By placing decryption strictly inside `NodeStageVolume`, Longhorn keeps passphrases off the CSI controller (`csi.allowControllerSecretAccess=false`) while guaranteeing that every replica, snapshot, and S3/NFS backup stores only ciphertext.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://longhorn.io/docs/latest/advanced-resources/security/volume-encryption/" target="_blank" rel="noopener noreferrer">Volume Encryption | Longhorn</a> · <a href="https://github.com/longhorn/longhorn" target="_blank" rel="noopener noreferrer">longhorn/longhorn</a> · <a href="https://github.com/longhorn/longhorn-manager/blob/master/csi/node_server.go" target="_blank" rel="noopener noreferrer">longhorn-manager/csi/node_server.go</a> · <a href="https://github.com/longhorn/longhorn-manager/blob/master/csi/crypto/crypto.go" target="_blank" rel="noopener noreferrer">longhorn-manager/csi/crypto/crypto.go</a> · <a href="https://kubernetes-csi.github.io/docs/secrets-and-credentials-storage-class.html" target="_blank" rel="noopener noreferrer">Secrets and Credentials in StorageClass | Kubernetes CSI</a> · <a href="https://gitlab.com/cryptsetup/cryptsetup" target="_blank" rel="noopener noreferrer">cryptsetup / LUKS2</a></p>
