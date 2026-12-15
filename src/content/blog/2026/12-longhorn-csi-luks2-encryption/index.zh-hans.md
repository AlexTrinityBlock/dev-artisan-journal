---
title: "Longhorn CSI 卷加密深度解析：dm-crypt 与 LUKS2 如何守护 Kubernetes 静态数据安全"
description: "兼顾白话导读与工程实战的 Longhorn CSI 卷加密（v1.13.x）完整解析：深入拆解 NodeStageVolume、dm-crypt 与 LUKS2 如何透明加密 Kubernetes 持久卷，为何 Replica 副本与 S3/NFS 备份只会存下密文，以及全局与单卷 Secret 的配置对比。"
pubDate: 2026-12-15T12:00:00+08:00
category: "Kubernetes"
tags: ["Kubernetes", "Longhorn", "CSI", "LUKS2", "Storage Security", "dm-crypt"]
keywords: ["Longhorn 卷加密", "Longhorn CSI LUKS2", "dm-crypt Kubernetes", "NodeStageVolume cryptsetup", "Longhorn StorageClass CRYPTO_KEY_VALUE", "Longhorn 单卷 Secret 加密", "Kubernetes 静态数据加密", "Longhorn v1.13.1 加密", "cryptsetup luksFormat luksOpen", "csi.allowControllerSecretAccess"]
featured: false
author: "Alex.Hsiao"
readTime: "14 分钟阅读"
cardImage: ./cover.webp
cardImageAlt: "Longhorn CSI 卷加密深度解析封面：整合 dm-crypt 与 LUKS2 架构"
---

# Longhorn CSI 卷加密深度解析：dm-crypt 与 LUKS2 如何守护 Kubernetes 静态数据安全

当 Kubernetes 工作负载将敏感数据写入持久磁盘时，单靠 Pod 的 **RBAC（Role-Based Access Control，Kubernetes 的基于角色访问控制规则）** 并不足够。一旦有人对底层卷创建快照（Snapshot）、从工作节点复制 Replica 副本文件，或获取 **S3 兼容对象存储**备份存储桶的读取权限，未加密的磁盘块就可能让数据直接暴露。**Longhorn** 选择在自家的 **CSI（Container Storage Interface，容器存储接口）** 节点插件中，原生集成 Linux 久经考验的 **`dm-crypt`** 内核子系统与 **`LUKS2`**（Linux Unified Key Setup）格式——在任何一个字节写入 Longhorn 分布式块设备之前，就先完成透明加密。

如果你看到 **CSI**、**LUKS2**、**`dm-crypt`**、**Argon2i** 与 **XTS** 这些缩写觉得有些抽象，其实不必是 Linux 内核专家也能轻松掌握。你可以把 `dm-crypt` 想象成一扇**隐形的装甲金库大门**，立在 Pod 的文件系统与底层虚拟硬盘之间：应用程序在门内正常读写明文文件，而 `dm-crypt` 会在写入时把每个数据块打乱成密文，读取时再实时解锁还原。下文会先用白话术语表扫清所有名词障碍，再带你走过 Longhorn 完整的 CSI 生命周期（`NodeStageVolume` → `NodePublishVolume` → `NodeUnstageVolume`）、完整 YAML 示例与生产环境注意事项。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://longhorn.io/docs/latest/advanced-resources/security/volume-encryption/" target="_blank" rel="noopener noreferrer">Volume Encryption | Longhorn</a> · <a href="https://github.com/longhorn/longhorn" target="_blank" rel="noopener noreferrer">longhorn/longhorn</a> · <a href="https://github.com/longhorn/longhorn-manager/blob/master/csi/node_server.go" target="_blank" rel="noopener noreferrer">longhorn-manager/csi/node_server.go</a> · <a href="https://github.com/longhorn/longhorn-manager/blob/master/csi/crypto/crypto.go" target="_blank" rel="noopener noreferrer">longhorn-manager/csi/crypto/crypto.go</a> · <a href="https://kubernetes-csi.github.io/docs/secrets-and-credentials-storage-class.html" target="_blank" rel="noopener noreferrer">Secrets and Credentials in StorageClass | Kubernetes CSI</a> · <a href="https://gitlab.com/cryptsetup/cryptsetup" target="_blank" rel="noopener noreferrer">cryptsetup / LUKS2</a></p>

<figure class="mfig">
  <img src="/images/longhorn-csi-luks2-encryption/longhorn-horizontal-logo.avif" alt="CNCF 云原生分布式块存储项目 Longhorn 官方标志" loading="lazy" />
  <figcaption>图 1 — Longhorn 是 CNCF 云原生 Kubernetes 分布式块存储系统，通过 CSI、dm-crypt 与 LUKS2 提供透明的静态数据加密能力。来源：<a href="https://longhorn.io/docs/latest/advanced-resources/security/volume-encryption/" target="_blank" rel="noopener noreferrer">longhorn.io</a>。</figcaption>
</figure>

---

## 1. 白话术语表：每个关键名词一次看懂

在阅读 Go 源码路径与 YAML 配置文件之前，先把每个 Kubernetes 与 Linux 存储术语对应到实际的磁盘行为，会清楚很多：

- **Pod、PVC、PV 与 `StorageClass`：** **Pod** 是运行应用程序的容器单位。当它需要持久化存储空间时，会提交一张 **PVC（PersistentVolumeClaim，持久卷声明）**——就像填写申请单说“我要 20 GiB 的加密磁盘”。**`StorageClass`（存储类）** 则是存储方案模板，告诉 Kubernetes 该调用哪个 CSI 驱动、带入哪些参数，以及去哪个 Secret 拿加密密钥。接着 Kubernetes 会将 PVC 绑定到由 Longhorn 提供的 **PV（PersistentVolume，持久卷）**。
- **CSI（Container Storage Interface，容器存储接口）：** Kubernetes 与外部存储系统通信的标准插件接口，让集群不必将各家存储逻辑写死在核心代码里。CSI 将工作拆分为 **Controller（控制端）**（负责集群层级的挂载、创建与扩容）与 **Node（节点端）**（负责节点上的格式化、解密与挂载目录）。
- **Kubernetes `Secret`（`stringData` 与 `data`）：** 用来存放密码等敏感信息的对象。在 YAML 中，`stringData` 可以直接写纯文本（存储时 Kubernetes 会自动进行 Base64 编码），而 `data` 则要求你事先提供已编码的 Base64 字符串。
- **块设备（`/dev/longhorn/<vol>`）vs. 文件系统（`ext4`/`xfs`）与 `mkfs`：** **块设备**是一整片尚未格式化的原始字节数组，就像刚买来的空白硬盘，里面没有文件夹也没有文件名。Longhorn 会将挂载到 Linux 节点的磁盘暴露在 `/dev/longhorn/<volume-name>`。Pod 要能存放文件，Linux 必须先通过 **`mkfs`**（make filesystem）命令在上面写入**文件系统**（如 `ext4` 或 `xfs`）。
- **`dm-crypt` / Device Mapper（`/dev/mapper/<vol>`）：** Linux 内核内置的磁盘加密框架。延续前面的**装甲金库大门**比喻：`/dev/longhorn/<vol>` 是门外只看得到乱码密文的原始金库空间，`/dev/mapper/<vol>` 则是门内解锁后的虚拟设备（对文件系统呈现干净明文），而 `dm-crypt` 就是站在门口的实时翻译官，在内核内存中将所有写入加密、所有读取解密。
- **LUKS / LUKS2 与 16 MiB 头部：** **LUKS（Linux Unified Key Setup）** 是 Linux 磁盘加密的标准磁盘格式，而 **LUKS2** 是其现代化第二代规范。LUKS2 会在原始块设备的最前端保留一段元数据头部（通常为 **16 MiB**），用来存放加密算法参数、密钥槽（Key Slots）与加密盐值（Salt），让 Linux 在解锁磁盘前能先验证密码是否正确。
- **`cryptsetup`：** 用来操作内核 `dm-crypt` 模块的 Linux 用户空间命令行工具。Longhorn 在底层会依次调用以下子命令：
  - `isLuks`：检查原始设备是否已经存在 LUKS 头部。
  - `luksFormat --type luks2`：在全新的空白磁盘上建立 16 MiB LUKS2 头部与密钥槽。
  - `luksOpen`：验证密码并创建解密后的虚拟块设备 `/dev/mapper/<vol>`。
  - `luksClose`：卸载 `/dev/mapper/<vol>` 并将内核内存中的密钥清除。
  - `resize`：在底层块设备扩容后，同步放大活动中的 `dm-crypt` 映射空间。
  - `status`：查询指定映射设备当前是否处于打开与活动状态。
- **Bind Mount（绑定挂载）：** 一种 Linux 挂载操作（`mount --bind`），将已经挂载好的源目录（节点全局暂存路径）直接投影到另一个目标路径（特定 Pod 的容器内部目录）。
- **密码学与密钥派生术语（`AES-XTS`、`SHA-256`、`Argon2i`、`PBKDF`/`PBKDF2`、`FIPS`）：**
  - **`AES-XTS`（`aes-xts-plain64`）**：磁盘加密最常用的对称块加密模式，能让每个磁盘扇区独立加解密，维持高速随机读写性能。
  - **`SHA-256`**：用于验证数据完整性与派生密钥的密码学哈希函数。
  - **`Argon2i` / `PBKDF` / `PBKDF2`**：**基于口令的密钥派生函数**，在将人类可读密码转换为二进制加密密钥时刻意加入计算成本，借此大幅拖慢暴力破解速度。LUKS2 默认使用具备内存困难特性的 `Argon2i`；而在 **FIPS**（美国联邦信息处理标准）合规环境中，则可切换为 `pbkdf2`。
- **运维关键术语：**
  - **静态数据（Data-at-Rest）**：静置于物理磁盘、快照或对象存储备份中的数据（相对于网络传输中的数据）。
  - **Replica（副本）、Snapshot（快照）与 Backup（备份）**：在 Longhorn 中，**Replica** 是分散在各节点磁盘上的同步块副本；**Snapshot** 是卷的时间点差异记录；**Backup** 则是将压缩后的快照块上传至外部 S3 或 **NFS（Network File System，网络文件系统）** 存储空间。
  - **RWX（`ReadWriteMany`）**：允许多个位于不同节点的 Pod 同时读写同一份卷的访问模式（Longhorn 会通过 Share Manager Pod 导出网络文件共享协议 **NFSv4** 来实现）。
  - **`TRIM` / `fstrim`（`--allow-discards`）**：通知底层存储系统哪些文件系统块已被删除，以便回收稀疏磁盘空间的指令；在加密设备上默认关闭，需显式启用。
  - **主机挂载与 IPC 命名空间（`dm_crypt` 内核模块）**：Linux 的隔离边界。Longhorn 的 CSI 节点插件必须运行在主机的 Mount 与 **IPC（Inter-Process Communication，进程间通信）** 命名空间中，容器内的 `cryptsetup` 才能顺利与宿主机内核的 `dm_crypt` 模块及 **`udev`**（Linux 负责创建 `/dev/*` 设备节点的设备事件管理器）通信。

### 核心概念速查表

| 术语 | 白话角色说明 |
| :--- | :--- |
| **`/dev/longhorn/<vol>`** | Longhorn 挂载到 Linux 工作节点上的原始加密块设备 |
| **`/dev/mapper/<vol>`** | 经 `luksOpen` 解锁后，由 `dm-crypt` 暴露出的解密虚拟块设备 |
| **`LUKS2` 头部** | 位于卷最前端的 16 MiB 元数据块，记录加密算法与密钥槽 |
| **`cryptsetup`** | 负责初始化 LUKS2 头部与打开／关闭 `dm-crypt` 映射的用户空间工具 |
| **`NodeStageVolume`** | CSI 阶段：Longhorn 读取 Secret、解锁 LUKS2、执行 `mkfs`（首次）并挂载 |
| **`NodePublishVolume`** | CSI 阶段：将已解锁的暂存挂载路径 Bind Mount 进 Pod 容器内 |

---

## 2. 架构解析：为何加密逻辑放在 `NodeStageVolume`

要理解 Longhorn 的加密设计，必须先看清楚 Longhorn 如何与 Kubernetes CSI 架构衔接。

<figure class="mfig">
  <img src="/images/longhorn-csi-luks2-encryption/how-longhorn-works-with-k8s.avif" alt="Longhorn 官方架构图：呈现 Kubernetes CSI 集成、Longhorn Manager、Longhorn Engine 与节点 Replica 的协作关系" loading="lazy" />
  <figcaption>图 2 — Longhorn 与 Kubernetes 官方架构：Longhorn Manager 协调 CSI 与每个卷的 Engine 实例，而 Replicas 则将原始块持久化在各节点上。来源：<a href="https://longhorn.io/docs/latest/concepts/" target="_blank" rel="noopener noreferrer">longhorn.io/docs/latest/concepts</a>。</figcaption>
</figure>

工程师最常问的一个问题是：**为什么不由 Longhorn Controller 在 `ControllerPublishVolume` 阶段就进行加密？**

1. **Controller 根本不接触文件系统与明文 I/O：** `ControllerPublishVolume` 只负责把 Longhorn Engine 挂载到目标节点，让 `/dev/longhorn/<vol>` 作为原始块设备出现，并不会挂载文件系统或拦截 Pod 的写入操作。
2. **密钥严格留在运行 Pod 的节点上：** 将 `cryptsetup` 操作放进 **`NodeStageVolume`**（`csi/node_server.go`），代表加密密码只会被“实际运行该 Pod 的工作节点”上的 CSI 节点插件读取；而且解锁后的 `/dev/mapper/<vol>` 设备绝不会离开该节点的内核内存。
3. **Longhorn v1.13.x 起更严谨的 RBAC 权限（`csi.allowControllerSecretAccess=false`）：** 早期的 CSI 配置常同时列出 `csi.storage.k8s.io/provisioner-secret-*` 与 `csi.storage.k8s.io/node-stage-secret-*`。在 Longhorn v1.13.x 中，**只需要 `node-stage-secret-name`、`node-stage-secret-namespace`、`node-publish-secret-name` 与 `node-publish-secret-namespace`**——制备器（Controller）完全不需要 `provisioner-secret-*`。这让管理员能在 **Helm（Kubernetes 包管理工具）** 或部署配置中关闭 `csi.allowControllerSecretAccess=false`，彻底移除 CSI Controller 读取 Secret 的权限。

<figure class="mfig">
  <img src="/images/longhorn-csi-luks2-encryption/longhorn-dm-crypt-layer-stack-zh-hans.svg" alt="黑白单色层级堆叠图：由上而下呈现 Pod Bind Mount、ext4 或 xfs 文件系统、dm-crypt /dev/mapper/<vol>、16 MiB LUKS2 头部、/dev/longhorn/<vol> 原始密文，以及 Longhorn Replicas 与 S3/NFS 备份" loading="lazy" />
  <figcaption>图 3 — Longhorn dm-crypt / LUKS2 层级堆叠：加密层位于内核空间的文件系统与 /dev/longhorn/&lt;vol&gt; 之间，确保 Replicas、快照与 S3/NFS 备份全程只接触密文。来源：整理自 <a href="https://github.com/longhorn/longhorn-manager/blob/master/csi/node_server.go" target="_blank" rel="noopener noreferrer">longhorn-manager/csi/node_server.go</a>。</figcaption>
</figure>

---

## 3. 端到端 CSI 生命周期：从挂载到 `luksClose`

以下顺着 `longhorn-manager/csi/node_server.go` 与 `longhorn-manager/csi/crypto/crypto.go` 的实际 **RPC（Remote Procedure Call，远程过程调用）** 顺序，追踪加密 Longhorn 卷在首次创建、重新调度与扩容时的每一个步骤。

<figure class="mfig">
  <img src="/images/longhorn-csi-luks2-encryption/longhorn-csi-luks2-lifecycle-zh-hans.svg" alt="Longhorn CSI LUKS2 生命周期流程图：涵盖 ControllerPublishVolume、NodeStageVolume（cryptsetup isLuks/luksFormat/luksOpen 与 mkfs）、NodePublishVolume Bind Mount、NodeUnstageVolume luksClose 与 NodeExpandVolume cryptsetup resize" loading="lazy" />
  <figcaption>图 4 — Longhorn CSI LUKS2 完整生命周期：包含首次挂载格式化、后续重新挂载解锁、Pod Bind Mount 以及卸载清除密钥。来源：整理自 <a href="https://github.com/longhorn/longhorn-manager/blob/master/csi/node_server.go" target="_blank" rel="noopener noreferrer">node_server.go</a> 与 <a href="https://github.com/longhorn/longhorn-manager/blob/master/csi/crypto/crypto.go" target="_blank" rel="noopener noreferrer">crypto.go</a>。</figcaption>
</figure>

### 步骤 1：`ControllerPublishVolume` — 挂载原始块设备
当 Kubernetes 将 Pod 调度到某台工作节点时，CSI Controller 会把 Longhorn 卷附挂到该节点上。在宿主机 Linux 操作系统中，Longhorn Engine 会创建原始块设备：

```text
/dev/longhorn/<volume-name>
```

此时尚未执行任何加密或文件系统格式化动作。

### 步骤 2：`NodeStageVolume` — 解锁（或首次初始化）加密金库
接着，**`kubelet`**（运行在每台工作节点上的 Kubernetes 节点代理程序）会调用节点上 Longhorn CSI 插件的 `NodeStageVolume`，并传入由 `csi.storage.k8s.io/node-stage-secret-name` 与 `node-stage-secret-namespace` 指定的 `Secrets` 内容。

1. **读取并验证 Secret 参数：** Longhorn 从 Secret 读取 `CRYPTO_KEY_VALUE`（必填），以及选填的覆盖参数（`CRYPTO_KEY_CIPHER`、`CRYPTO_KEY_HASH`、`CRYPTO_KEY_SIZE`、`CRYPTO_PBKDF`、`CRYPTO_PBKDF_FORCE_ITERATIONS`、`CRYPTO_PBKDF_MEMORY`——用于微调 PBKDF2 迭代次数或 Argon2i 内存成本）。
2. **检查是否已存在 LUKS 头部（`cryptsetup isLuks`）：** Longhorn 执行 `cryptsetup isLuks /dev/longhorn/<vol>`。
   - **首次挂载（全新空白磁盘）：** `isLuks` 返回失败。Longhorn 会执行 `cryptsetup luksFormat --type luks2`，套用指定的加密模式（默认 `aes-xts-plain64`）、哈希函数（默认 `sha256`）、密钥长度（默认 `256` 位）与 PBKDF（默认 `argon2i`），在设备最前端写入 **16 MiB 的 LUKS2 头部**。
   - **后续挂载（既有磁盘／Pod 重新调度）：** `isLuks` 返回成功，因此**跳过** `luksFormat`，确保既有数据绝对不会被覆盖。
3. **打开加密映射设备（`cryptsetup luksOpen`）：** Longhorn 将密码通过标准输入传给 `cryptsetup luksOpen`，将 `/dev/longhorn/<vol>` 解锁并映射为 `/dev/mapper/<vol>`。
4. **格式化文件系统与暂存挂载（`Filesystem` 模式 vs. `Block` 模式）：**
   - **Filesystem 模式（自 Longhorn v1.2.0 起支持）：** 若 `/dev/mapper/<vol>` 尚未创建文件系统，Longhorn 会在 `/dev/mapper/<vol>` 上执行 `mkfs`（`ext4` 或 `xfs`，绝对不是在 `/dev/longhorn/<vol>` 上！），再将其挂载到节点的全局暂存目标路径（Staging Target Path）。
   - **Raw Block 模式（自 Longhorn v1.6.0 起支持）：** 针对 `volumeMode: Block` 的 PVC（不创建 `ext4`/`xfs` 文件系统，直接将未格式化的裸块设备暴露给 Pod，常见于自行管理底层存储的数据库或工作负载），Longhorn 会跳过 `mkfs`，直接将已解密的 `/dev/mapper/<vol>` 作为裸块设备完成暂存。

### 步骤 3：`NodePublishVolume` — Bind Mount 进 Pod 容器
`kubelet` 调用 `NodePublishVolume`，将已经解锁并挂载好的暂存目录（或裸块设备）**Bind Mount** 进 Pod 的容器目录中。

- **`restageRequired` 防护机制：** 若卷在未完整执行 `NodeUnstageVolume` 的情况下意外分离并重新附挂，Longhorn 节点服务器会检测到过期的暂存状态（`restageRequired`）并拒绝暴露损坏或未加密的挂载点，强制 `kubelet` 重新完整执行 `NodeStageVolume`。

### 步骤 4：`NodeUnstageVolume` — 卸载并清除内核密钥
当该节点上最后一个使用此卷的 Pod 结束后，`kubelet` 会调用 `NodeUnstageVolume`：
1. 卸载全局暂存目标路径。
2. 执行 `cryptsetup luksClose <vol>`，移除 `/dev/mapper/<vol>` 并将对称密钥从内核内存中抹除。
3. `ControllerUnpublishVolume` 分离 `/dev/longhorn/<vol>`。

### 步骤 5：卷扩容（`ControllerExpandVolume` + `NodeExpandVolume`）
当你调大 PVC 容量时：
1. `ControllerExpandVolume` 先放大底层 Longhorn 卷与 `/dev/longhorn/<vol>`。
2. `NodeExpandVolume` 会先对活动中的 `/dev/mapper/<vol>` 执行 **`cryptsetup resize`**，**接着**才放大文件系统（`ext4` 使用 `resize2fs`，`xfs` 使用 `xfs_growfs`）。

---

## 4. 配置实战：加密 `Secret` 与两种 `StorageClass` 模式

启用加密的标准流程，是创建一个存放密码学参数的 Kubernetes `Secret`，并在 `StorageClass` 中引用它。

### 加密 `Secret` 示例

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
  # 以下为选填覆盖参数（数值为 Longhorn 默认值）：
  CRYPTO_KEY_CIPHER: "aes-xts-plain64"
  CRYPTO_KEY_HASH: "sha256"
  CRYPTO_KEY_SIZE: "256"
  CRYPTO_PBKDF: "argon2i"
  # 若需符合 FIPS 合规要求，可将 PBKDF 改为 pbkdf2：
  # CRYPTO_PBKDF: "pbkdf2"
```

> **关于 `stringData` 与 `data`：** 使用 `stringData` 让你在 YAML 中直接写入可读字符串，Kubernetes 存入 **`etcd`**（Kubernetes 的集群状态数据库）时会自动转为 Base64。切勿将生产环境的真实密码明文提交至 Git，建议搭配 Sealed Secrets、External Secrets Operator 或 **KMS（密钥管理服务，例如 AWS KMS 或 HashiCorp Vault）** 集成管理。

### 方案 A：全局共用 Secret（所有 PVC 共用同一把密钥）

在方案 A 中，所有通过此 `StorageClass` 创建的 PVC 都会共用 `longhorn-system` 命名空间下的 `longhorn-crypto`：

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

### 方案 B：单卷独立 Secret（`${pvc.name}` / `${pvc.namespace}`）

在多租户集群中，让所有团队共用同一组密码并不符合隔离原则。Kubernetes CSI 支持参数模板替换，让每个 PVC 自动对应自己命名空间内的专属 Secret：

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

请注意：**无论方案 A 或方案 B，都不需要填入 `csi.storage.k8s.io/provisioner-secret-*`**。在 Longhorn v1.13.x 中省略 Provisioner Secret，能将 Controller 的 RBAC 权限维持在最小化状态（`csi.allowControllerSecretAccess=false`）。另外补充两个 `StorageClass` 调度参数：`volumeBindingMode: WaitForFirstConsumer`（相较于 `Immediate` 更推荐）会延迟至 Pod 实际调度到节点时才创建并绑定卷；而 `staleReplicaTimeout: "2880"` 则设定断线 Replica 经过多少分钟（即 48 小时）后会被清除。

### 方案对比：全局共用 Secret vs. 单卷独立 Secret

| 对比维度 | 方案 A：全局共用 Secret | 方案 B：单卷独立 Secret |
| :--- | :--- | :--- |
| **Secret 维护成本** | 低 —— 仅需维护 `longhorn-system` 内的单一 Secret | 较高 —— 每个 PVC 皆须在所属命名空间备妥 `<pvc-name>-crypto` |
| **租户影响范围（Blast Radius）** | 较大 —— 单一密码泄露会波及该 StorageClass 下所有卷 | **高度隔离** —— 单一 Secret 泄露仅影响单一 PVC |
| **自动化制备便利性** | 新创建的 PVC 可立即使用 | 需搭配控制器、**GitOps（以 Git 驱动部署）** 模板或预先创建 Secret |
| **适用场景** | 单一租户集群、实验环境、内部共用工具 | 多租户集群、法规合规工作负载、严格权限隔离环境 |

---

## 5. 为何 Replicas、快照与 S3/NFS 备份只会存下密文

只要看懂 `dm-crypt` 在 Longhorn v1 数据路径中的位置，就能明白这项设计最强大的安全特性。

<figure class="mfig">
  <img src="/images/longhorn-csi-luks2-encryption/longhorn-v1-data-path.avif" alt="Longhorn v1 数据路径官方架构图：呈现前端块设备、Longhorn Engine 控制器与同步写入各节点 Replicas 的流程" loading="lazy" />
  <figcaption>图 5 — Longhorn v1 数据路径：Longhorn Engine 从前端设备（/dev/longhorn/&lt;vol&gt;）接收块并同步写入各节点 Replicas。由于 dm-crypt 位于 /dev/longhorn/&lt;vol&gt; 之上，所有下游副本、快照与备份都只会保存密文。来源：<a href="https://longhorn.io/docs/latest/architecture/" target="_blank" rel="noopener noreferrer">longhorn.io/docs/latest/architecture</a>。</figcaption>
</figure>

因为 `dm-crypt` 位于 Linux I/O 堆栈中 `/dev/longhorn/<vol>` 的**上方**：
- **每个工作节点上的 Replicas** 从 Longhorn Engine 收到的都是已经加密过的 4 KiB 扇区。
- **快照（Snapshots）** 记录的是加密块的时间点差异，完全不存在明文快照缓存。
- **S3 与 NFS 备份（Backups）** 上传至备份目标的也是加密块的压缩片段。就算攻击者取得 S3 备份存储桶的读取权限，看到的也只是 LUKS2 密文——没有原始的 `CRYPTO_KEY_VALUE`（以及 LUKS2 头部），就无法还原任何文件。

> **关于 RWX（`ReadWriteMany`）卷：** Longhorn 同样支持加密的 RWX 卷。Share Manager Pod 会通过 `NodeStageVolume` 挂载并以 `dm-crypt` 解密该卷，再通过 NFSv4 导出给各客户端 Pod 使用。若需要保障客户端 Pod 与 Share Manager 之间的传输安全，请务必同时启用集群内网络加密（例如支持 WireGuard 的 **CNI（Container Network Interface，容器网络接口）** 或 **mTLS（双向 TLS）**）。

---

## 6. 生产环境注意事项与运维检查清单

在正式环境导入 Longhorn LUKS2 加密前，请先确认以下五项运维前提：

1. **节点前置条件（`dm_crypt` + `cryptsetup`）：** 每台可能运行加密 Pod 的工作节点，都必须安装 `cryptsetup` 并加载 **`dm_crypt` 内核模块**（`modprobe dm_crypt`）。Longhorn CSI 节点插件会运行在宿主机的 Mount 与 IPC 命名空间中，以确保能与宿主机内核的 Device Mapper 子系统正常通信。
2. **16 MiB LUKS2 头部空间开销：** 使用 LUKS2 格式化会在块设备开头保留约 16 MiB 空间。规划小型 PVC 时需将此纳入考量（例如 100 MiB 的 PVC 实际可用文件系统空间约为 84 MiB）。
3. **`TRIM` / `fstrim`（`--allow-discards`）的取舍：** 默认情况下，`dm-crypt` **不会**将 `TRIM`/`DISCARD` 指令传递到底层设备，因为揭露哪些扇区为空可能泄露极微量的元数据模式。若你依赖 Longhorn 的空间回收（`fstrim`）来缩减**稀疏卷（Sparse Volumes，仅针对实际写入的块占用主机磁盘空间）**体积，必须理解启用 `--allow-discards` 属于安全性与容量效率之间的刻意权衡。
4. **密钥轮替必须通过 LUKS 密钥槽管理：** 直接修改 Kubernetes `Secret` 中的 `CRYPTO_KEY_VALUE` **并不会**自动重新加密既有卷——相反地，若未先在既有卷上通过 `cryptsetup luksAddKey` 新增新密码至 LUKS2 密钥槽，下次 Pod 重新调度时 `luksOpen` 将会直接失败！
5. **丢失 Secret 等于数据永久无法恢复：** LUKS2 没有“忘记密码”的后门。务必将加密 Secret（以及它们与 PVC／卷名称的对应关系）独立备份于集群 `etcd` 备份之外的 KMS 或加密保险库中。

---

## 总结

Longhorn 的 CSI 卷加密将 Kubernetes 标准的 `StorageClass` Secret 机制与 Linux 原生的 `dm-crypt` / `LUKS2` 堆栈紧密结合。通过将解密步骤严格限制在 `NodeStageVolume` 阶段执行，Longhorn 不仅让密码远离 CSI Controller（`csi.allowControllerSecretAccess=false`），更从架构层确保所有 Replica 副本、快照与 S3/NFS 备份永远只保存密文。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://longhorn.io/docs/latest/advanced-resources/security/volume-encryption/" target="_blank" rel="noopener noreferrer">Volume Encryption | Longhorn</a> · <a href="https://github.com/longhorn/longhorn" target="_blank" rel="noopener noreferrer">longhorn/longhorn</a> · <a href="https://github.com/longhorn/longhorn-manager/blob/master/csi/node_server.go" target="_blank" rel="noopener noreferrer">longhorn-manager/csi/node_server.go</a> · <a href="https://github.com/longhorn/longhorn-manager/blob/master/csi/crypto/crypto.go" target="_blank" rel="noopener noreferrer">longhorn-manager/csi/crypto/crypto.go</a> · <a href="https://kubernetes-csi.github.io/docs/secrets-and-credentials-storage-class.html" target="_blank" rel="noopener noreferrer">Secrets and Credentials in StorageClass | Kubernetes CSI</a> · <a href="https://gitlab.com/cryptsetup/cryptsetup" target="_blank" rel="noopener noreferrer">cryptsetup / LUKS2</a></p>
