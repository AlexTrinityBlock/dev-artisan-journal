---
title: "Garage（AGPLv3）深度解析：~7 MiB 空闲内存的 CRDT 跨区 S3 存储，以及刻意舍弃的 S3 功能清单"
description: "深入剖析 Deuxfleurs Garage（v2.6.0 / v3.0.0-beta1，AGPLv3）：无主节点 Dynamo 一致性哈希环与 CRDT 元数据、1-RTT 广域网容错、~7 MiB 空闲占用、内置 Web Admin UI、官方跨区延迟基准，以及明确不支持的 S3 功能（无 Versioning、无 Object Lock、无 JSON Bucket Policy）。"
pubDate: 2026-12-03T00:52:58+01:00
category: "Engineering"
tags: ["Garage", "S3", "Object Storage", "AGPLv3", "CRDT", "Rust", "Distributed Systems"]
keywords: ["Garage S3", "Deuxfleurs Garage", "S3 对象存储", "CRDT", "Dynamo 一致性哈希", "跨区分布式存储", "AGPLv3", "Rust 分布式系统", "基础设施工程师", "云存储架构"]
featured: false
author: "Alex.Hsiao"
readTime: "10 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "Garage AGPLv3 封面图：结合 Garage 官方标志、256 分区 Dynamo 哈希环、CRDT 元数据与三节点异地分布式架构"
---

当多数分布式对象存储系统还在围绕“同机房万兆内网、同构大容量裸盘、强一致 Raft 共识锁”做文章时，由法国非营利自托管组织 **Deuxfleurs** 用 Rust 打造的开源对象存储 **[Garage](https://garagehq.deuxfleurs.fr/)** 却走了一条截然相反的路线：它专为**跨地域广域网（Geo-distributed）、低配置异构硬件、甚至经常发生网络抖动或临时断连的小规模集群**而设计。

在 **[2026 后 MinIO 时代自建 S3 对象存储全盘点](/zh-hans/blog/2026/12-self-hosted-s3-storage-2026/)** 中，我们已经看到 Garage 在轻量级与跨区容错上的独特位置——空闲内存占用仅约 **~7 MiB**、无需中心主节点即可实现跨机房读写；但与此同时，它也明确做出了几项让不少企业架构师直接止步的取舍：**没有 Object Versioning（对象版本控制）、没有 Object Lock（WORM 防篡改锁定）、也没有 AWS 风格的 JSON Bucket Policy**，并且采用 **AGPLv3** 开源协议。

本文将基于 Garage 官方架构文档、延迟基准测试、S3 兼容性参考手册以及最新的 `v2.6.0` 与 `v3.0.0-beta1` 发布动态，系统拆解它的核心原理与适用边界。

<p class="mfig-source-note">
  <strong>官方原文与一手资料：</strong>
  <a href="https://garagehq.deuxfleurs.fr/" target="_blank" rel="noopener noreferrer">Garage Official Site</a> ·
  <a href="https://git.deuxfleurs.fr/Deuxfleurs/garage" target="_blank" rel="noopener noreferrer">Deuxfleurs/garage (Forgejo)</a> ·
  <a href="https://github.com/deuxfleurs-org/garage" target="_blank" rel="noopener noreferrer">deuxfleurs-org/garage (GitHub Mirror)</a> ·
  <a href="https://garagehq.deuxfleurs.fr/documentation/design/internals/" target="_blank" rel="noopener noreferrer">Garage Internals</a> ·
  <a href="https://garagehq.deuxfleurs.fr/documentation/design/benchmarks/" target="_blank" rel="noopener noreferrer">Garage Benchmarks</a> ·
  <a href="https://garagehq.deuxfleurs.fr/documentation/reference-manual/s3-compatibility/" target="_blank" rel="noopener noreferrer">S3 Compatibility Status</a> ·
  <a href="https://git.deuxfleurs.fr/Deuxfleurs/garage/releases/tag/v2.6.0" target="_blank" rel="noopener noreferrer">v2.6.0</a> ·
  <a href="https://git.deuxfleurs.fr/Deuxfleurs/garage/releases/tag/v3.0.0-beta1" target="_blank" rel="noopener noreferrer">v3.0.0-beta1</a> ·
  <a href="/zh-hans/blog/2026/12-self-hosted-s3-storage-2026/">站内总览：2026 六大自建 S3 深度对比</a>
</p>

<div class="s3-brand-head"><span class="s3-brand-logo-wrap"><img class="s3-brand-logo s3-brand-logo--square" src="/images/garage-s3-agplv3/garage-logo.svg" alt="Garage 官方标志" width="128" height="128" loading="lazy" /></span><span class="s3-brand-meta">AGPLV3 · 最少 3 节点 · CRDT + DYNAMO 哈希环</span></div>

<div class="mfig-lead">
  <div class="mfig-lead-head">
    <span class="mfig-lead-kicker">30-SECOND BRIEF · DEUXFLEURS GARAGE</span>
    <h3 class="mfig-lead-title">30 秒看懂 Garage 的架构定位与核心取舍</h3>
    <p class="mfig-lead-sub">用 Dynamo 一致性哈希环 + CRDT 取代中心共识锁，换取极低内存与跨区 1-RTT 容错；代价是刻意舍弃重型 S3 合规特性。</p>
  </div>
  <div class="mfig-lead-grid">
    <div class="mfig-card">
      <div class="mfig-icon"><span class="mfig-tag">FOOTPRINT</span></div>
      <h4>~7 MiB 空闲内存</h4>
      <p>单二进制 Rust 服务，无 JVM/GC 开销，实测空闲内存占用仅约 7 MiB，可轻松运行在小型 VPS 或边缘节点。</p>
    </div>
    <div class="mfig-card">
      <div class="mfig-icon"><span class="mfig-tag">CONSENSUS-FREE</span></div>
      <h4>Dynamo + CRDT 元数据</h4>
      <p>固定 256 逻辑分区映射至集群节点，元数据通过 CRDT 最终一致合并，跨机房操作免去全局 Raft 选主往返。</p>
    </div>
    <div class="mfig-card">
      <div class="mfig-icon"><span class="mfig-tag">WEB ADMIN</span></div>
      <h4>内置 Web Admin UI</h4>
      <p>v2.6.0 引入由 NLnet 资助的全新 Web 管理界面，支持节点健康度查看、Access Key 管理与一键导出 S3 环境变量。</p>
    </div>
    <div class="mfig-card">
      <div class="mfig-icon"><span class="mfig-tag">TRADE-OFFS</span></div>
      <h4>刻意舍弃的功能</h4>
      <p>截至 v2.6.0 不支持 Object Versioning、Object Lock 与 JSON Bucket Policy；生产高可用至少需要 3 个节点。</p>
    </div>
  </div>
  <p class="mfig-lead-note"><b>核心提醒：</b>如果你需要 WORM 合规归档（Object Lock）、多版本历史回溯或复杂的 AWS IAM Policy 表达式，请直接避开 Garage，优先评估 RustFS、SeaweedFS 或 Ceph RGW。</p>
</div>

---

## 1. 为什么会有 Garage：为自托管社区与跨区弱网而生

绝大多数开源分布式存储（例如 Ceph 或早期基于纠删码同机房设计的 MinIO）都隐含了一个前提：**所有节点处于同一个低延迟局域网中，且拥有近似的磁盘容量与稳定的电源网络。**

但在真实的中小团队与独立基础设施场景里，需求往往恰恰相反：你可能手头只有散落在不同地区的三台廉价 VPS，或者分布在三个不同机房/办公室里的异构主机——磁盘容量大小不一、节点之间隔着 `50 ms` 到 `100 ms` 以上的广域网延迟，甚至偶尔会有一台机器因维护或线路波动短暂失联。

Deuxfleurs 最初正是为了支撑自家分布式自托管基础设施（邮件、静态网站托管、Nextcloud 与 Matrix 媒体存储等）而启动了 Garage 项目：

- **开源协议：** **`AGPLv3`**。对于自建内部平台、基础设施运维团队而言完全免费开源；但若计划将其源码修改或深度嵌入商业闭源 SaaS 产品中，需要提前评估 AGPLv3 的条款边界。
- **版本演进现状：** 在稳定运行的 `v2.x` 分支上，Garage 于 2026 年 11 月下旬发布了 **`v2.6.0`**（引入了由 NLnet 资助开发的全新 Web Admin UI 与多项性能稳定性改进）；同时官方已开启 **`v3.0.0-beta1`** 测试周期，在路线图中开始推进包括 S3 Versioning 在内的下一代特性演进。
- **最低集群规模：** 虽然技术上可以在单机以无副本模式跑起来做开发测试，但 Garage 的设计初衷与生产高可用基线是**至少 3 个节点**（常见配置为 `replication_factor = 3` 跨区容错）。

---

## 2. 核心架构拆解：256 分区 Dynamo 哈希环与 CRDT 元数据

在 [Garage Internals](https://garagehq.deuxfleurs.fr/documentation/design/internals/) 中，开发团队用非常克制且经典的分布式原语构建了整个系统，核心可以拆成三层：

### 2.1 无主节点（Leaderless）的 Dynamo 256 分区环

不同于需要选出 Leader、所有元数据变更都必须经过中心共识组确认的系统，Garage 借鉴了 Amazon **Dynamo** 论文的思路：

1. **固定 256 个逻辑分区：** Garage 将集群内所有可存储的数据空间划分为固定数量的 **256 个逻辑分区（partitions）**。
2. **布局（Layout）自动映射与异构权重：** 管理员只需在集群布局中声明每个节点的容量权重（Capacity）和所属区域（Zone），Garage 的布局算法就会把这 256 个分区均匀且跨区分散地映射到各台物理节点上。
3. **规模边界提示：** 也正因为逻辑分区数固定为 256，官方架构文档明确指出了其设计边界——**Garage 并不面向超大规模集群**；当集群节点数超过约 `10 × 副本数`（例如 3 副本下超过约 30 台节点）时，受限于 256 分区粒度，数据分布均匀度会开始下降。

### 2.2 基于 CRDT 的最终一致元数据引擎

为了让跨机房节点在网络分区或高延迟下依然能保持极低开销，Garage 放弃了重型的分布式事务锁，转而使用 **CRDT（无冲突复制数据类型，Conflict-Free Replicated Data Types）** 来同步集群内部的桶信息、访问密钥、对象索引与分块映射表：

- **任意节点皆可接单：** 客户端的 S3 请求可以发往集群中的任意一台节点，该节点会依据本地持有的分区环视图，直接向目标分区对应的副本节点发起读/写法定人数（Quorum）请求。
- **确定性合并：** 当短暂断网恢复或并发更新发生时，节点之间通过后台反熵（Anti-entropy）机制交换 CRDT 状态并确定性地自动合并，无需人工介入“脑裂修复”。

### 2.3 1 MiB 默认分块、内容寻址与 ~7 MiB 内存占用

在数据面，Garage 将上传的 S3 对象切分为连续的数据块（默认块大小为 **1 MiB**），以内容哈希进行寻址与去重存储。得益于 Rust 零运行时垃圾回收（Zero-GC）的内存模型以及克制的状态缓存设计，Garage 进程在**空闲状态下的常驻内存占用仅约 ~7 MiB**——这意味着哪怕是一台 1 GB 内存的入门级云主机，也能毫无压力地长期驻留运行。

---

## 3. 内置 Web Admin UI 与日常运维体验

早期版本的 Garage 几乎完全依赖 `garage` 命令行工具（CLI）管理集群布局、Bucket 与 Key 权限。随着 **`v2.6.0`** 的发布，Garage 正式内置了由 **NLnet 基金资助**打造的官方 **Web Admin UI**，大幅降低了日常巡检与凭证分发的门槛。

<figure class="mfig-fig">
  <figcaption>
    <div class="mfig-fig-title">Figure 1 · Garage v2.6.0 Web Admin 总览界面（Overview）</div>
    <p class="mfig-fig-sub">直观呈现已连接节点数、集群健康状态（Cluster Healthy）、对象总量、可用数据/元数据空间，以及每个节点的 Resync 队列与 Scrub 校验错误计数。</p>
  </figcaption>
  <img src="/images/garage-s3-agplv3/webadmin-overview.avif" alt="Garage Web Admin 总览界面截图：显示集群健康状态、可用空间与节点同步状态" width="1132" height="888" loading="lazy" />
  <div class="mfig-fig-src">Source: Deuxfleurs Garage v2.6.0 Official Release Notes &amp; Web Admin</div>
</figure>

在 **Overview** 视图中，运维人员可以一眼确认集群最关键的几项健康指标：包括节点连接比例、Data 与 Metadata 各自的磁盘使用率、**Resync queue（待同步队列）**、**Resync error** 以及后台数据校验的 **Scrub corruption** 计数，无需每次都 SSH 登录节点敲命令。

<figure class="mfig-fig">
  <figcaption>
    <div class="mfig-fig-title">Figure 2 · Garage Web Admin 访问密钥与 S3 环境变量导出</div>
    <p class="mfig-fig-sub">在 Access Keys 详情页中查看 Key Secret、创建日期、Bucket 细粒度读写/Owner 权限，并通过「Get S3 access variables」一键生成客户端配置。</p>
  </figcaption>
  <img src="/images/garage-s3-agplv3/webadmin-key-env.avif" alt="Garage Web Admin Access Keys 页面截图：展示密钥管理、Bucket 权限列表与 Get S3 access variables 按钮" width="1200" height="756" loading="lazy" />
  <div class="mfig-fig-src">Source: Deuxfleurs Garage v2.6.0 Official Release Notes &amp; Web Admin</div>
</figure>

在 **Access Keys** 页面中，你可以直接为某个密钥绑定具体的 Bucket 访问权限（如 `Read/Write/Owner`），并通过顶部的 **`Get S3 access variables`** 按钮直接导出标准化的 S3 环境变量，方便快速接入备份工具（如 `restic`、`kopia`）或应用服务。

---

## 4. 官方跨区延迟基准：为什么无主 1-RTT 在广域网上快得多

很多人会好奇：同样是分布式 S3 存储，Garage 凭什么敢主打“跨机房广域网容错”？[Garage 官方 Benchmarks](https://garagehq.deuxfleurs.fr/documentation/design/benchmarks/) 给出了非常直观的量化对比。

官方在模拟的广域网（Geo-distributed）环境中，对 `garage 0.5.0` 与 `minio RELEASE.2021-11-24T23-19-33Z` 进行了无竞争状态下的 S3 接口延迟实测（每项操作测量 100 次，节点间人为注入 **`100ms RTT + 20ms jitter`** 延迟抖动）：

<figure class="mfig-fig">
  <figcaption>
    <div class="mfig-fig-title">Figure 3 · 5 节点全互联广域网模拟下的 S3 接口延迟对比（100ms RTT + 20ms 抖动）</div>
    <p class="mfig-fig-sub">在无并发竞争、纯粹体现集群内部通信开销的测试中，Garage 凭借单轮次（1-RTT）分布式协同，在 <code>putobject</code>、<code>getobject</code>、<code>removeobject</code> 与 <code>listbuckets</code> 上显著领先。</p>
  </figcaption>
  <img src="/images/garage-s3-agplv3/endpoint-latency.avif" alt="5 节点广域网模拟集群 S3 接口延迟对比柱状图：Garage 0.5.0 对比 MinIO" width="1200" height="660" loading="lazy" />
  <div class="mfig-fig-src">Source: Garage Official Benchmarks (garagehq.deuxfleurs.fr/documentation/design/benchmarks/)</div>
</figure>

<figure class="mfig-fig">
  <figcaption>
    <div class="mfig-fig-title">Figure 4 · 6 节点跨 3 数据中心（每 DC 2 节点）S3 接口延迟对比</div>
    <p class="mfig-fig-sub">跨 3 个数据中心（100ms RTT + 20ms 抖动）拓扑下，Garage 的延迟分布几乎与单节点独立延迟持平，避免了跨区多轮同步锁放大。</p>
  </figcaption>
  <img src="/images/garage-s3-agplv3/endpoint-latency-dc.avif" alt="6 节点跨 3 数据中心广域网模拟集群 S3 接口延迟对比柱状图：Garage 0.5.0 对比 MinIO" width="1200" height="660" loading="lazy" />
  <div class="mfig-fig-src">Source: Garage Official Benchmarks (garagehq.deuxfleurs.fr/documentation/design/benchmarks/)</div>
</figure>

从两张基准测试图（柱状图为均值延迟，误差线为最小值与最大值范围）可以清晰看到：

- **写入与删除延迟差距悬殊：** 在 `putobject` 与 `removeobject` 上，需要多轮集群内部一致性协调与锁交互的对照组平均延迟超过 `1,100 ms` 甚至逼近 `1,300 ms`；而 Garage 通过本地视图直接路由至目标分区副本并完成 quorum 确认，将 `putobject` 平均延迟压低在接近单次跨区往返（约 `100+ ms`）的量级。
- **读取与列举桶同样轻快：** `listbuckets` 在 Garage 上几乎只需读取本地同步好的 CRDT 状态，耗时趋近于 `0 ms`；`getobject` 也保持在单次跨区往返的水平附近。
- **当然也要客观看待测试前提：** 这组官方基准测试的重点在于**衡量高延迟广域网下的集群内部协议通信开销（Intra-cluster communications）**，并非万兆内网下的极限大文件吞吐压测；在本地高速 NVMe 单机房场景下，追求极致单流吞吐的系统仍会有不同表现。

---

## 5. 刻意舍弃的 S3 功能清单：上线前必须核对的红线

根据 [Garage S3 Compatibility Status](https://garagehq.deuxfleurs.fr/documentation/reference-manual/s3-compatibility/) 官方兼容性文档，Garage 的设计哲学非常务实——**只实现绝大多数自托管应用真正用到的核心 S3 API**（如基础的 Bucket/Object 增删改查、Multipart Upload 分片上传、Presigned URL 预签名链接、静态网站托管等），而对以下高复杂度企业特性明确标注为**不支持（Not Supported）**：

| S3 特性 | Garage 支持状态（v2.6.0） | 替代机制或影响说明 |
| :--- | :--- | :--- |
| **Object Versioning（对象版本控制）** | **不支持** | `GetBucketVersioning` 仅作为桩接口（stub）返回“未启用版本控制”。同名覆盖即直接覆盖（注：`v3.0.0-beta1` 路线图已开始展望该特性，但现网稳定版尚不具备）。 |
| **Object Lock（WORM 防篡改锁定）** | **不支持** | 无法提供合规模式（Compliance/Governance）防删除保护，**不适用于勒索软件不可变备份或金融合规归档**。 |
| **AWS 风格 JSON Bucket Policy & ACL** | **不支持** | 不解析复杂 JSON IAM Policy 语句或传统 ACL，无法直接套用现成的 AWS 策略模板。 |
| **权限控制模型** | **原生 Per-Key-Per-Bucket** | 改用 Garage 自己的访问控制模型：通过 CLI、Admin API 或 Web Admin UI 为每个 Access Key 显式授予指定 Bucket 的 `Read` / `Write` / `Owner` 权限。 |

正是这种“做减法”的克制，让 Garage 得以把代码复杂度、内存占用和跨区同步状态量压缩到极致；但反过来说，**如果你的备份软件强依赖 Object Lock，或者你的多租户平台需要动态下发精细前缀级的 JSON Bucket Policy，Garage 就不是合适的工具。**

---

## 6. 选型决策：什么时候选 Garage，什么时候应该绕道

在 2026 年的自建 S3 版图中，Garage 的定位极其清晰——它不是“全能型 MinIO 替代品”，而是**小规模、跨地域、低资源预算下的特种兵**：

- **最适合选择 Garage 的场景：**
  1. 你有 **3 台及以上跨地区 VPS 或边缘节点**，节点间网络延迟较高（几十到上百毫秒）甚至偶发抖动，需要容忍单节点离线而不影响读写可用性。
  2. 服务器内存和 CPU 预算极度紧张（例如小型集群、家庭实验室、社区自托管基础设施），希望存储引擎静默驻留、占用尽量少的 RAM。
  3. 上层应用只需要标准 S3 读写、分片上传或静态资源托管（如 Nextcloud、Matrix、Mastodon、Peertube、Restic/Borg 常规备份等），不依赖 Versioning 或 Object Lock。

- **建议绕道并改选其他方案的场景：**
  - 需要 **Object Lock（WORM）与 Versioning**，且团队能接受 `Apache-2.0` 下的安全加固投入 → 考虑 **RustFS** 或 **SeaweedFS**。
  - 只有 **1 台主机 + 既有 POSIX 文件系统/NAS**，完全不想维护分布式集群 → 考虑 **[VersityGW](/zh-hans/blog/2026/12-versitygw-apache-2-0/)**。
  - 需要 **原封不动挂载旧 MinIO 数据目录** 无痛迁移 → 考虑 **Silo**。
  - 拥有 **数十台以上同机房服务器** 并需要块/文件/对象统一底座 → 考虑 **Ceph RGW**。

如需把这六套系统的协议条款、最低节点数与适用场景放在一起横向对比，欢迎进一步查阅主盘点文：**[2026 后 MinIO 时代自建 S3 对象存储全盘点](/zh-hans/blog/2026/12-self-hosted-s3-storage-2026/)**。

<p class="mfig-source-note">
  <strong>参考来源与权威链接汇总：</strong>
  <a href="https://garagehq.deuxfleurs.fr/" target="_blank" rel="noopener noreferrer">Garage Official Site</a> ·
  <a href="https://git.deuxfleurs.fr/Deuxfleurs/garage" target="_blank" rel="noopener noreferrer">Deuxfleurs/garage (Forgejo)</a> ·
  <a href="https://github.com/deuxfleurs-org/garage" target="_blank" rel="noopener noreferrer">deuxfleurs-org/garage (GitHub)</a> ·
  <a href="https://garagehq.deuxfleurs.fr/documentation/design/internals/" target="_blank" rel="noopener noreferrer">Garage Internals</a> ·
  <a href="https://garagehq.deuxfleurs.fr/documentation/design/benchmarks/" target="_blank" rel="noopener noreferrer">Garage Benchmarks</a> ·
  <a href="https://garagehq.deuxfleurs.fr/documentation/reference-manual/s3-compatibility/" target="_blank" rel="noopener noreferrer">Garage S3 Compatibility Status</a> ·
  <a href="https://git.deuxfleurs.fr/Deuxfleurs/garage/releases/tag/v2.6.0" target="_blank" rel="noopener noreferrer">Garage v2.6.0 Release</a> ·
  <a href="https://git.deuxfleurs.fr/Deuxfleurs/garage/releases/tag/v3.0.0-beta1" target="_blank" rel="noopener noreferrer">Garage v3.0.0-beta1 Release</a> ·
  <a href="/zh-hans/blog/2026/12-self-hosted-s3-storage-2026/">2026 后 MinIO 时代自建 S3 对象存储全盘点</a>
</p>
