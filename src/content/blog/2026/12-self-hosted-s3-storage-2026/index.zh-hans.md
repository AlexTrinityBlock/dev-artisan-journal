---
title: "2026 后 MinIO 时代自建 S3 对象存储全盘点：RustFS、Garage、SeaweedFS、Ceph RGW、Silo 与 VersityGW 深度对比"
description: "给架构师与运维工程师的 2026 六大自建 S3 对象存储实战指南：从协议条款（Apache-2.0 / AGPLv3 / LGPL）、最低节点数、RustFS 2026 年约 30 个 CVE 安全警示、Garage 缺少 Versioning 与 Object Lock 的代价、SeaweedFS 组件复杂度、Ceph RGW 重量级门槛，到 Silo 无痛接管旧数据与 VersityGW 零分布式复杂度，并附交互式选型决策矩阵。"
pubDate: 2026-12-02T17:32:23+01:00
category: "Engineering"
tags: ["S3", "Object Storage", "MinIO Alternative", "RustFS", "Garage", "SeaweedFS", "Ceph RGW", "Silo", "VersityGW"]
keywords: ["2026 自建 S3 对象存储", "MinIO 替代方案对比", "S3 兼容对象存储", "RustFS SeaweedFS Garage", "Ceph RGW VersityGW Silo", "开源协议对比", "分布式存储架构", "云架构师", "运维工程师", "基础设施选型"]
featured: false
author: "Alex.Hsiao"
readTime: "12 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "2026 后 MinIO 时代六款自建 S3 对象存储官方 Icon 与授权矩阵封面图：RustFS、Garage、SeaweedFS、Ceph RGW、Silo 与 VersityGW"
---

随着 MinIO 将核心开源协议转向 AGPLv3、逐步收紧社区版功能并归档原有社区仓库，自建 S3 对象存储的选型格局在 2026 年已经彻底分化。过去“无论单机开发、备份归档还是多机房生产集群，一律无脑上 MinIO”的做法，如今在合规审查、安全维护与架构复杂度之间频频碰壁。

面对不同的硬件规模、合规要求与团队运维能力，2026 年主流的自建 S3 替代方案已经清晰收敛为六条路线：**RustFS**、**Garage**、**SeaweedFS**、**Ceph RGW**、**Silo** 与 **VersityGW**。它们之间没有“唯一赢家”，只有极其明确的工程取舍：有的用零 GC 性能换取了年轻代码库的安全磨合期，有的用极致轻量换取了高级 S3 特性的缺失，也有的干脆放弃分布式引擎，只做一层透明的 POSIX 协议翻译。

<p class="mfig-source-note">
  <strong>官方仓库与站内延伸阅读：</strong>
  <a href="https://github.com/rustfs/rustfs" target="_blank" rel="noopener noreferrer">rustfs/rustfs (GitHub)</a> ·
  <a href="https://github.com/deuxfleurs-org/garage" target="_blank" rel="noopener noreferrer">deuxfleurs-org/garage (GitHub)</a> ·
  <a href="https://github.com/seaweedfs/seaweedfs" target="_blank" rel="noopener noreferrer">seaweedfs/seaweedfs (GitHub)</a> ·
  <a href="https://github.com/ceph/ceph" target="_blank" rel="noopener noreferrer">ceph/ceph (GitHub)</a> ·
  <a href="https://github.com/pgsty/silo" target="_blank" rel="noopener noreferrer">pgsty/silo (GitHub)</a> ·
  <a href="https://github.com/versity/versitygw" target="_blank" rel="noopener noreferrer">versity/versitygw (GitHub)</a> ·
  <a href="/zh-hans/blog/2026/12-versitygw-apache-2-0/">站内专文：VersityGW（Apache-2.0）深度解析</a>
</p>

<div class="mfig-lead">
  <div class="mfig-lead-head">
    <span class="mfig-lead-kicker">30-SECOND BRIEF · SELF-HOSTED S3 IN 2026</span>
    <h3 class="mfig-lead-title">30 秒看懂 2026 六大自建 S3 方案的定位与核心代价</h3>
    <p class="mfig-lead-sub">选型前先看清两条底线：你的软件授权能否接受 AGPLv3？你的工作负载能否承受缺失 Versioning / Object Lock，或是多组件运维开销？</p>
  </div>
  <div class="mfig-lead-grid">
    <div class="mfig-card">
      <div class="mfig-icon"><span class="mfig-tag">APACHE-2.0</span></div>
      <h4>RustFS &amp; SeaweedFS &amp; VersityGW</h4>
      <p>商业友好宽松协议：RustFS 追求零 GC 性能但需严防 2026 年新曝 CVE；SeaweedFS 擅海量小文件但组件较多；VersityGW 零分布式复杂度，直通 POSIX。</p>
    </div>
    <div class="mfig-card">
      <div class="mfig-icon"><span class="mfig-tag">AGPLv3</span></div>
      <h4>Silo &amp; Garage</h4>
      <p>Silo 可直接挂载现有 MinIO 数据目录无痛接管；Garage 仅约 7 MiB 内存适合跨区边缘容错，但缺少 Versioning、Object Lock 与标准 Bucket Policy。</p>
    </div>
    <div class="mfig-card">
      <div class="mfig-icon"><span class="mfig-tag">LGPL ENTERPRISE</span></div>
      <h4>Ceph RGW</h4>
      <p>成熟度最高、拥有 Red Hat / IBM / SUSE 商业支持，适合多节点大规模块/文件/对象统一底座；在单台 VM 上部署则是纯粹的资源浪费。</p>
    </div>
    <div class="mfig-card">
      <div class="mfig-icon"><span class="mfig-tag">RULE OF THUMB</span></div>
      <h4>一句话决策原则</h4>
      <p>单机既有硬盘选 VersityGW；原封不动接管 MinIO 选 Silo；合规全功能 Apache-2.0 选 RustFS（加固配置）或 SeaweedFS；跨区弱网选 Garage。</p>
    </div>
  </div>
  <p class="mfig-lead-note"><b>关键警示：</b>切勿仅凭 Star 数或单一基准测试压测图做决定——协议传染性、最小容错节点数、S3 合规特性完整度与安全补丁密度，往往比峰值吞吐更决定生产可用性。</p>
</div>

---

## 1. 六大自建 S3 系统总览与架构光谱

在深入拆解每个系统的细节与踩坑点之前，我们先将协议条款、最低节点数要求、2026 年版本现状、核心优势与关键代价放在同一张对照表中横向对比：

| 系统名称 | 开源协议 | 最低节点数 | 2026 版本现状 | 核心优势 | 关键代价与风险 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **RustFS** | `Apache-2.0` | 1 节点 | `1.0 GA`（2026-09-16）<br>`1.0.6`（11-15）/ `1.0.7`（11-26） | 零 GC Rust 引擎，原生支持 Object Lock 与 Versioning，性能与类 MinIO 体验亮眼 | **2026 年爆出约 30 个 CVE**（含 CVSS 9.8 默认 RPC 密钥等），生产部署必须严格加固网络与凭证 |
| **Garage** | `AGPLv3` | 3 节点（复制） | `v1.x` / `v2.x` 持续迭代 | 极轻量（idle 约 7 MiB 内存），无中心共识锁，专为跨区/边缘弱网容错设计 | **无 Object Versioning、无 Object Lock（WORM）、无标准 AWS Bucket Policy**；AGPLv3 协议 |
| **SeaweedFS** | `Apache-2.0` | 1 节点 | `4.48`（2026-09）<br>最新 `4.56`（2026-11-30） | 受 Facebook Haystack 启发，海量小文件 `O(1)` 磁盘读取，架构扩展性强 | **组件（moving parts）多**（master、volume、filer、s3 等），部分高级特性位于企业版 |
| **Ceph RGW** | `LGPL` | 3 节点 | 成熟稳定企业级发行周期 | 最高工程成熟度，具备 Red Hat / IBM / SUSE 商业支持与块/文件/对象统一能力 | **架构极重**，在单台 VM 或小型集群上运行属于资源与运维人力浪费 |
| **Silo** | `AGPLv3` | 1 节点 | `RELEASE.2026-11-12T00-00-00Z` | Pigsty 维护的 MinIO Fork，**可直接挂载现有 MinIO 数据目录无痛启动** | 仍受限于 **AGPLv3** 协议条款，嵌入商业闭源 SaaS 前需法务评估 |
| **VersityGW** | `Apache-2.0` | 1 节点 | `v1.11.0`（2026-11-06） | 将本地或共享 POSIX 文件系统直接暴露为 S3，**完全零分布式存储复杂度** | 不内置纠删码或跨节点数据复制，数据持久性完全依赖底层文件系统 |

从架构哲学来看，这六个系统分布在一条清晰的“分布式复杂度光谱”上：最左侧的 **VersityGW** 完全不管理磁盘与分布状态，只负责把 POSIX 目录翻译成 S3；中间层的 **Silo**、**RustFS** 与 **Garage** 以单二进制或轻量集群提供内建对象引擎；而右侧的 **SeaweedFS** 与 **Ceph RGW** 则分别通过多角色微服务拆分和完整的 RADOS 统一存储底座，换取超大规模下的扩展上限。

<figure class="mfig-fig">
  <figcaption>
    <div class="mfig-fig-title">Figure 1 · 2026 六大自建 S3 系统架构复杂度与定位光谱</div>
    <p class="mfig-fig-sub">从零分布式状态的 POSIX S3 翻译网关（VersityGW），到单二进制对象引擎（Silo / RustFS / Garage），再到多角色分布式系统（SeaweedFS / Ceph RGW）的工程权衡。</p>
  </figcaption>
  <img src="/images/self-hosted-s3-storage-2026/s3-architecture-spectrum.svg" alt="2026 六大自建 S3 对象存储系统架构复杂度光谱图" loading="lazy" />
  <div class="mfig-fig-src">Source: Dev Artisan Journal · 2026 Self-Hosted S3 Architecture Analysis</div>
</figure>

---

## 2. 交互式选型决策矩阵

不确定该选哪一套？你可以直接在下方矩阵中切换**主要工作负载**、**可接受的开源协议**、**基础设施规模**以及**是否必须具备 Object Lock / Versioning 合规特性**，实时筛选最匹配的 S3 方案并查看具体取舍说明：

<div class="s3m-demo" data-s3m-demo data-lang="zh-hans"></div>
<script src="/js/s3-comparison-demo.js" defer></script>

---

## 3. 六大自建 S3 系统深度拆解

### 3.1 RustFS：性能亮眼的 Apache-2.0 新星，但 2026 年必须直面安全加固

<div class="s3-brand-head"><span class="s3-brand-logo-wrap"><img class="s3-brand-logo" src="/images/self-hosted-s3-storage-2026/icons/rustfs.svg" alt="RustFS 官方标志" width="360" height="61" loading="lazy" /></span><span class="s3-brand-meta">APACHE-2.0 · 最少 1 节点 · RUST</span></div>

- **开源协议：** `Apache-2.0`
- **最低节点数：** 1 节点（支持单机启动，生产多节点支持纠删码）
- **2026 版本时间线：** `2026-09-16` 正式发布 `1.0 GA`，`11-15` 发布 `1.0.6`，最新 `1.0.7` 于 `11-26` 发布

作为以 Rust 编写的 MinIO 级替代方案，**RustFS** 在 2026 年获得了极高的社区关注度。它规避了 Go 运行时的 GC 尾延迟抖动，同时在协议上选择了企业法务最放心的 **`Apache-2.0`**，并且补齐了 **Object Lock（WORM 防篡改）**、**Versioning（版本控制）** 与多节点纠删码等企业高频刚需特性。

但架构师在将其纳入生产架构前，必须正视一个无法回避的现实：**RustFS 在 2026 年处于高速迭代与安全债务集中暴露的磨合期——全年累计爆出约 30 个 CVE**，其中包含数个足以直接击穿集群防线的高危漏洞：

1. **默认节点间 RPC 密钥（`CVE-2025-68926`，CVSS 9.8）：** 若未显式覆盖内部通信密钥，集群节点间 gRPC 通信存在严重认证风险。
2. **路径穿越漏洞（`CVE-2025-68705`）：** 特定请求构造可能导致非预期路径访问。
3. **IAM 策略与服务账号绕过（`CVE-2026-22043` / `CVE-2026-73284`）：** 权限边界与服务账号校验在早期 `1.0.x` 版本中曾出现绕过问题。

**生产落地底线：** 如果选择 RustFS，**绝不能以默认配置上线**。你必须第一时间升级至最新补丁版本（如 `1.0.7` 及以上），在启动参数与环境变量中强制配置高强度随机 **`RUSTFS_RPC_SECRET`**，在防火墙/安全组层面**彻底封锁内部 gRPC 端口对公网或非集群节点的暴露**，并在初始化时立即替换默认的 **`rustfsadmin`** 管理员凭证。

---

### 3.2 Garage：极轻量且抗跨区断网，但缺少 Versioning 与 Object Lock

<div class="s3-brand-head"><span class="s3-brand-logo-wrap"><img class="s3-brand-logo s3-brand-logo--square" src="/images/self-hosted-s3-storage-2026/icons/garage.svg" alt="Garage 官方标志" width="128" height="128" loading="lazy" /></span><span class="s3-brand-meta">AGPLV3 · 最少 3 节点 · CRDT</span></div>

- **开源协议：** `AGPLv3`
- **最低节点数：** 3 节点（推荐跨物理机/跨区域 3 副本复制）
- **维护团队：** Deuxfleurs 协会（Rust 编写）

**Garage** 是另一款用 Rust 编写的对象存储，但它的设计哲学与 RustFS 截然不同。Deuxfleurs 当初打造 Garage，是为了让资源有限的自托管社区能把廉价服务器散落在多个地理位置不同的机房里，因此它采用了基于 CRDT 与 Dynamo 思想的**无中心共识锁架构**：

- **极致轻量：** 空闲状态下内存占用仅约 **7 MiB**，在树莓派、廉价 VPS 或边缘节点上都能轻松常驻。
- **天然容忍跨区高延迟与网络分区：** 没有中心化 Metadata Leader，部分区域断网时其余节点仍可依据一致性哈希与局部仲裁继续提供读写。

然而，这种极简分布式设计带来了**功能面上的硬伤**——这也是许多团队上线后才发现的踩坑点：

- **没有 Object Versioning（对象版本控制）：** 无法保留历史版本，误覆盖或误删除即直接丢失旧数据。
- **没有 Object Lock（WORM 防篡改锁定）：** 无法满足勒索软件防护、金融审计留存或合规不可变备份的要求。
- **没有标准 AWS Bucket Policy：** 权限模型主要围绕 Key 与 Bucket 的绑定关系展开，依赖复杂 IAM Policy JSON 或 Terraform 自动化下发细粒度策略的团队会感到明显受限。

此外，Garage 采用 **`AGPLv3`** 协议，且最小高可用复制拓扑要求 **3 节点**起步，因此它最适合**轻量级静态资源托管、边缘节点分发或个人/小团队自建异地容灾备份**，而不适合作为企业合规主库。

---

### 3.3 SeaweedFS：海量小文件王者，但必须消化多组件运维复杂度

<div class="s3-brand-head"><span class="s3-brand-logo-wrap"><img class="s3-brand-logo s3-brand-logo--square" src="/images/self-hosted-s3-storage-2026/icons/seaweedfs.avif" alt="SeaweedFS 官方标志" width="256" height="256" loading="lazy" /></span><span class="s3-brand-meta">APACHE-2.0 · 最少 1 节点 · HAYSTACK O(1)</span></div>

- **开源协议：** `Apache-2.0`
- **最低节点数：** 1 节点（单命令 `weed server` 可在单机跑起全套角色，但生产通常拆分部署）
- **2026 版本时间线：** `4.48`（2026-09）持续演进至最新 **`4.56`**（2026-11-30）

受 Facebook Haystack 论文启发，**SeaweedFS** 长期以来都是**海量小文件场景**下的性能标杆。传统对象存储面对数亿级 KB 级小文件时，往往会死在文件系统 inode 耗尽或元数据查询放大上；而 SeaweedFS 将多个小文件顺序打包进大体积的 Volume 文件中，使得每次读取仅需 **`O(1)` 磁盘寻址**，吞吐与 IOPS 表现极其稳定。

但 SeaweedFS 的工程代价同样鲜明：

1. **组件（Moving Parts）众多：** 一套完整提供 S3 服务的 SeaweedFS 集群，背后涉及 **`master`**（卷位置与拓扑管理）、**`volume`**（实际存储块）、**`filer`**（目录树与元数据索引，通常还需外接 LevelDB/PostgreSQL/Cassandra 等后端）以及 **`s3`**（协议网关）等多个逻辑角色。排障链路明显长于单二进制方案。
2. **商业边界需提前核对：** 核心存储与 S3 网关虽为 `Apache-2.0`，但**部分企业级高级管理、跨中心复制增强或企业安全特性位于商业企业版中**，选型前需对照官方功能矩阵确认是否在开源版覆盖范围内。

---

### 3.4 Ceph RGW：企业级成熟度天花板，但单机 VM 部署是纯属浪费

<div class="s3-brand-head"><span class="s3-brand-logo-wrap"><img class="s3-brand-logo" src="/images/self-hosted-s3-storage-2026/icons/ceph.svg" alt="Ceph 官方标志" width="154" height="42" loading="lazy" /></span><span class="s3-brand-meta">LGPL · 最少 3 节点 · RADOS</span></div>

- **开源协议：** `LGPL`
- **最低节点数：** 3 节点（生产级 MON + MGR + OSD + RGW 拓扑基线）
- **商业生态：** 拥有 Red Hat（IBM）、SUSE 等顶级发行商的长期商业支持

如果讨论“经过十余年大规模生产验证、几乎找不到协议或功能盲区”的系统，**Ceph RADOS Gateway（RGW）** 依然是行业基线。它不仅提供极其完备的 S3 API、Swift 兼容、多站点（Multi-site）异步复制、配额与 IAM 体系，更重要的是它与 Ceph RBD（块存储）和 CephFS（文件存储）共享同一个底层的 RADOS 集群。

但 Ceph RGW 的门槛极其残酷：**它是为大规模统一存储基础设施设计的，而不是为“给一台业务服务器加个 S3 接口”设计的。**

- 在**单台 VM** 或 **2～3 台低配小机器**上强行部署 Ceph RGW，需要同时维护 MON、MGR、OSD 与 RGW 进程，消耗大量内存与 CPU 去跑 CRUSH 算法与集群心跳，**完全是资源与运维人力的双重浪费**。
- 除非你本来就已经在运维 Ceph 集群，或者规划了至少 3 台以上配备独立 NVMe/HDD 的物理节点并有专职存储工程师护航，否则请直接跳过 Ceph RGW。

---

### 3.5 Silo：可直接接管既有 MinIO 数据目录的无痛救火队员

<div class="s3-brand-head"><span class="s3-brand-logo-wrap"><img class="s3-brand-logo" src="/images/self-hosted-s3-storage-2026/icons/silo.svg" alt="Silo 官方标志" width="1500" height="570" loading="lazy" /></span><span class="s3-brand-meta">AGPLV3 · 最少 1 节点 · MINIO FORK</span></div>

- **开源协议：** `AGPLv3`
- **最低节点数：** 1 节点
- **2026 版本现状：** 由 Pigsty 维护的开源 MinIO Fork（`pgsty/silo`），最新发行版 **`RELEASE.2026-11-12T00-00-00Z`**

当原本运行良好的 MinIO 社区版宣布归档、且你手头正压着几十 TB 甚至上百 TB 的生产数据时，最痛苦的往往不是重新部署一套新软件，而是**把旧数据倒腾到新系统里的时间窗口与带宽成本**。

这正是 **`pgsty/silo`** 存在的意义。作为由 Pigsty 团队积极维护的 MinIO Fork，Silo 保留了完整的 MinIO S3 兼容能力、纠删码布局、Object Lock 与控制台体验，并且给出了整个 2026 生态里独一无二的杀手锏：

- **直接挂载现有 MinIO 数据目录无痛启动：** Silo 原生兼容原有的 MinIO 磁盘格式与 **`xl.meta`** 元数据文件。停掉旧进程、换上 Silo 二进制、指向原来的数据卷目录即可直接恢复服务，**完全省去 `mc mirror` 或 `rclone` 跨库迁移的漫长等待**。

唯一的权衡在于协议：**Silo 依然沿用 `AGPLv3`**。对于自用内部基础设施、私有云运维、数据库备份（如 PostgreSQL `pgBackRest` 归档）而言，这通常毫无障碍；但如果你打算将其打包进闭源商业软件对外分发，仍需法务评估 AGPLv3 的传染边界。

---

### 3.6 VersityGW：零分布式复杂度，把既有 POSIX 文件系统变成 S3

<div class="s3-brand-head"><span class="s3-brand-logo-wrap"><img class="s3-brand-logo" src="/images/self-hosted-s3-storage-2026/icons/versitygw.svg" alt="Versity 官方标志" width="150" height="53" loading="lazy" /></span><span class="s3-brand-meta">APACHE-2.0 · 最少 1 节点 · POSIX 网关</span></div>

- **开源协议：** `Apache-2.0`
- **最低节点数：** 1 节点（无状态 Go 进程，可多实例水平扩展）
- **2026 版本现状：** **`v1.11.0`**（2026-11-06 发布，GitHub 约 3,188 Stars）

在很多业务场景里，团队其实**根本不需要再造一套分布式存储**——机房里已经有一台挂满 ZFS 阵列的服务器、一套可靠的 NFS/Lustre/CephFS 共享文件系统，或者只需要在本地 XFS 分区上对外暴露一个兼容 S3 的接口。

**VersityGW**（`versity/versitygw`）采取了最彻底的解耦思路：**它不做存储引擎，只做一层高性能、无状态的 Go/Fiber S3 翻译网关**：

- **零分布式复杂度与 1:1 透明映射：** Bucket 就是顶层目录，Object 就是普通文件，元数据放在 `xattr` 或 sidecar 文件中。哪怕网关彻底关机，运维依然可以用 `ls`、`cp`、`rsync` 直接读取底层文件，没有任何专有数据格式锁定。
- **极低开销与商业友好：** 空闲内存仅约 **12 MB**，完全遵循 **`Apache-2.0`** 协议，且同样支持 S3 Object Lock 与 Versioning（依赖兼容的 POSIX/ZFS 底层）。

想深入了解 VersityGW 的五大后端架构（POSIX、ScoutFS、Azure Blob、S3 Proxy、S3 RDMA）、IAM 缓存机制与官方性能压测，请参阅我们的站内专文：[VersityGW（Apache-2.0）深度解析](/zh-hans/blog/2026/12-versitygw-apache-2-0/)。

---

## 4. 场景化选型建议总表

最后，我们将六大方案映射回工程团队最常遇到的六类真实业务场景，帮你快速锁定唯一候选或组合方案：

| 业务场景与核心约束 | 首选推荐方案 | 备选方案 | 核心理由与落地提示 |
| :--- | :--- | :--- | :--- |
| **已有几十 TB MinIO 数据，不想停机倒腾数据** | **Silo** | RustFS（需 `rclone` 迁移） | Silo 可直接挂载旧 MinIO 数据目录与 `xl.meta` 启动，迁移风险最低（确认自用场景可接受 AGPLv3）。 |
| **已有 ZFS / XFS / NFS / Lustre 存储，只想加 S3 接口** | **VersityGW** | — | 零分布式状态、零格式锁定，12 MB 内存占用，Apache-2.0 协议，底层文件仍可原生读写。 |
| **商业闭源产品/SaaS 内嵌，需要全功能高性能 S3** | **RustFS** | SeaweedFS | 二者均为 Apache-2.0；若选 RustFS 务必升级至 `1.0.7+`、强制设置 `RUSTFS_RPC_SECRET` 并封锁内部 gRPC 端口。 |
| **亿级海量小文件（图片、日志碎片、AI 样本集）** | **SeaweedFS** | RustFS | Haystack 式体积打包实现 `O(1)` 磁盘读取，避免小文件压垮本地文件系统 inode，但需团队接纳多组件拓扑。 |
| **跨地域边缘节点、弱网容错、极低内存开销** | **Garage** | VersityGW（单机） | 无中心锁 + ~7 MiB 内存适合边缘分布；但必须提前确认业务不需要 Object Versioning 与 Object Lock。 |
| **大型私有云基础设施，同时需要块/文件/对象统一底座** | **Ceph RGW** | SeaweedFS | 拥有最成熟的商用生态与统一 RADOS 底座；切忌在单台 VM 或小型测试机上硬上 Ceph。 |

<p class="mfig-source-note">
  <strong>完整参考资料与官方一手来源：</strong>
  <a href="https://github.com/rustfs/rustfs" target="_blank" rel="noopener noreferrer">RustFS Official Repository (Apache-2.0)</a> ·
  <a href="https://github.com/deuxfleurs-org/garage" target="_blank" rel="noopener noreferrer">Garage Official Mirror (GitHub / Deuxfleurs)</a> ·
  <a href="https://garagehq.deuxfleurs.fr/" target="_blank" rel="noopener noreferrer">Garage HQ Official Documentation</a> ·
  <a href="https://github.com/seaweedfs/seaweedfs" target="_blank" rel="noopener noreferrer">SeaweedFS Official Repository (Apache-2.0)</a> ·
  <a href="https://github.com/ceph/ceph" target="_blank" rel="noopener noreferrer">Ceph &amp; RGW Official Repository (LGPL)</a> ·
  <a href="https://github.com/pgsty/silo" target="_blank" rel="noopener noreferrer">Silo by Pigsty (MinIO Fork, AGPLv3)</a> ·
  <a href="https://github.com/versity/versitygw" target="_blank" rel="noopener noreferrer">Versity S3 Gateway (Apache-2.0)</a> ·
  <a href="/zh-hans/blog/2026/12-versitygw-apache-2-0/">Dev Artisan Journal: VersityGW（Apache-2.0）深度解析</a>
</p>
