---
title: "深入解析 Cloudflare 全球 DNS 管线：Targeted Zone Builds 与 Quicksilver KV 分发架构"
description: "剖析 Cloudflare 两代权威 DNS 核心工程革新：从 Quicksilver 以 LMDB 与拉取式扇出树承载每日 2.5 万亿次读取，到 Targeted Zone Builds 结合 Kafka Soft Committing 实现内存大降 85%、P99 构建延迟缩减 12 倍。"
pubDate: 2026-12-15T08:00:00+08:00
category: "Architecture"
tags: ["Cloudflare", "DNS", "分布式系统", "Quicksilver", "LMDB", "Kafka"]
keywords: ["Cloudflare DNS", "Targeted Zone Builds", "Quicksilver KV", "LMDB Copy-on-Write", "Kafka Soft Committing", "权威 DNS", "Zone Builder", "边缘节点分发"]
featured: false
author: "Alex.Hsiao"
readTime: "14 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "Cloudflare 全球 DNS 管线技术文章封面：从控制平面 Targeted Zone Builds 到边缘节点 Quicksilver KV 分发架构"
---

# 深入解析 Cloudflare 全球 DNS 管线：Targeted Zone Builds 与 Quicksilver KV 分发架构

<figure class="mfig">
  <img src="/images/cloudflare-dns-quicksilver/quicksilver-hero.avif" alt="Cloudflare Quicksilver 分布式键值存储系统主视觉图，呈现全球边缘配置分发架构" width="1200" height="630" loading="eager" />
  <figcaption>Cloudflare 全球权威 DNS 管线结合了控制平面的高吞吐量 Zone Builder，以及负责全球同步的 LMDB 键值存储系统 Quicksilver。</figcaption>
</figure>

当开发者在 Cloudflare 控制台或通过 API 修改一条 DNS 记录时，这项变更必须在数秒内于核心**控制平面（Control Plane）**编译成权威区域（Zone）数据，并同步至全球数百个**边缘节点（Edge PoPs）**。为了在互联网规模下实现低延迟与高稳定性，Cloudflare 先后完成了两次关键架构革新：2020 年推出的 **Quicksilver** 以 **LMDB** 搭配拉取式扇出树（Pull-based Fan-out Tree）取代锁竞争严重的 Kyoto Tycoon，承载每日 **2.5 万亿次读取**；2026 年推出的 **Targeted Zone Builds** 则通过 **Kafka Soft Committing** 与精准编译调度取代暴力全量重建，将 Zone Builder 峰值内存大降 **85%**（79 GiB 降至 12 GiB），并把 **P99** 构建延迟缩减 **12 倍**（14.6 分钟降至 1.21 分钟）。

<p class="mfig-source-note"><span class="mfig-source-label">原文与一手来源</span> <a href="https://blog.cloudflare.com/dns-targeted-zone-builds/" target="_blank" rel="noopener noreferrer">How we halved DNS build delay and cut memory use by 85%</a> · <a href="https://blog.cloudflare.com/introducing-quicksilver-configuration-distribution-at-internet-scale/" target="_blank" rel="noopener noreferrer">Introducing Quicksilver: Configuration Distribution at Internet Scale</a></p>

---

## 1. 白话技术名词表：DNS 与分布式系统关键词

这两套系统横跨 DNS 协议语义、存储引擎底层与流式调度设计。以下用白话厘清每个核心术语：

| 术语 / 缩写 | 白话工程解释 |
| :--- | :--- |
| **DNS（Domain Name System）** | 互联网的电话簿，负责把人类可读的域名（如 `example.com`）转译为机器可连接的 IP 地址与服务记录。 |
| **Authoritative DNS（权威 DNS）** | 域名记录的最终事实来源。不同于帮用户缓存答案的递归解析器，权威服务器直接依据域名所有者发布的配置回答查询。 |
| **Zone 与 Zone Apex** | **Zone（区域）**是域名及其子域名的 DNS 管理边界；**Zone Apex（区域顶点）**则是不带 `www.` 的根域名本身（例如 `example.com`），涉及 `SOA`（**Start of Authority**，存储区域序列号与更新计时器）、`NS` 与 **CNAME 扁平化**（由于 DNS 标准禁止在区域顶点使用 `CNAME`，系统会在编译或查询时将根域名 `CNAME` 解析为 `A`/`AAAA` IP 地址）。 |
| **记录类型（`A`、`TXT`、`CAA`、`CNAME`、`NS`、`DNSSEC`、Wildcard）** | **`A`** 将域名映射至 IPv4 地址；**`TXT`** 存储域名验证令牌或邮件 SPF 策略等任意文本；**`CAA`** 指定谁能为域名签发 TLS 证书；**`CNAME`** 设置别名指向；**`NS`** 将子域名委派给其他名称服务器；**`DNSSEC`**（Domain Name System Security Extensions，域名系统安全扩展）通过加密签名防止 DNS 欺骗；**Wildcard（`*` 通配符）**则匹配所有未明确设置的子域名。 |
| **Control Plane vs. Edge PoP** | **Control Plane（控制平面）**是处理 API 写入、验证与编译区域文件的核心中枢；**Edge PoP（边缘接入点）**则是遍布全球的数据中心，负责以最低延迟响应终端用户的 DNS 查询。 |
| **KV Store（键值存储系统）** | 以唯一键（Key）快速存取对应数值（Value）的数据库，极适合边缘节点的高并发 DNS 与路由规则查询。 |
| **LMDB（Lightning Memory-Mapped Database）** | 一种高性能嵌入式 **B+ 树**（一种平衡且适合磁盘/内存映射访问的索引树结构）键值数据库，通过 `mmap` 将文件直接映射进内存，支持跨多进程的无锁并发读取。 |
| **Copy-on-Write（CoW，写时复制）/ Append-Only** | 修改数据时不直接覆盖原有磁盘页，而是将新数据写入新页面并原子切换根指针，确保程序崩溃时旧快照依然完整无损。 |
| **`fsync` 与 `SIGKILL`** | **`fsync`** 强制操作系统将内存缓冲区数据刷入物理磁盘；**`SIGKILL`** 是无法拦截的强制终止信号。若无 CoW 或 `fsync` 保护，写入中途遭 `SIGKILL` 容易损毁数据库文件。 |
| **P99 / P99.9 延迟** | 第 99（或第 99.9）百分位延迟，代表 99%（或 99.9%）的请求皆快于此数值。长尾延迟能揭露平均值所掩盖的锁竞争与内存停顿。 |
| **Kafka、Partition 与 Committed Offset** | **Apache Kafka** 是分布式事件日志；主题（Topic）拆分为有序的 **Partition（分区）**，消费者通过存储 **Committed Offset（已提交偏移量）**来记录最后安全处理完毕的位置。 |
| **Soft Committing（软提交）** | 在内存中跟踪进行中的任务状态，将分区消费进度与耗时的后台任务解耦，避免单一慢任务卡住整个分区，同时在崩溃时仍能安全重试。 |
| **Replica Lag（副本延迟）** | 数据从控制平面写入源头出发，到实际出现在下游边缘副本之间的时间落差。 |
| **CRC 与 Snappy** | **CRC（循环冗余校验）**用于快速检测网络传输中的数据毁损；**Snappy** 则是优先考量低 CPU 开销的高速压缩算法。 |
| **OOM（Out of Memory）与 GiB** | **OOM** 是进程耗尽可用内存时触发的致命错误，常见于一次将数千万条 DNS 记录全部加载进内存重编译的场景。**GiB（Gibibyte）**等于 $1024^3$ 字节（约 $1.074\text{ GB}$），是操作系统内核与基础设施监控常用的二进制内存单位。 |
| **Workers 与 Durable Objects** | **Cloudflare Workers** 是运行于边缘的无服务器函数；**Durable Objects** 则将无服务器计算与单线程强一致存储结合，实现有状态的全球协调节点。 |

---

## 2. 端到端架构总览：从控制平面到边缘节点

要理解 Cloudflare 为何同时需要 **Targeted Zone Builds** 与 **Quicksilver**，最直观的方式是追踪一条 DNS 修改的完整旅程。整条管线清楚划分为两半：核心控制平面的**编译层**，以及通往全球 Edge PoP 的**分发层**。

<figure class="mfig">
  <img src="/images/cloudflare-dns-quicksilver/end-to-end-control-to-edge-zh-hans.svg" alt="Cloudflare 端到端 DNS 架构图：控制平面通过 Kafka Soft Committing 与 Targeted Zone Builder 编译区域差异，再经由 Quicksilver 的 LMDB 拉取式扇出树分发至全球边缘节点" loading="lazy" />
  <figcaption>图 1 — Cloudflare 端到端 DNS 管线：控制平面借助 Kafka Soft Committing 与 Targeted Zone Builds 产出最小化区域差异，再写入 Quicksilver 的 LMDB 拉取式扇出树同步至全球边缘节点。</figcaption>
</figure>

只要**控制平面（Zone Builder）**在编译 2,000 万条记录的区域时卡住或发生 OOM，新配置就无法进入数据库；反之，若**分发层（Quicksilver）**出现写入锁竞争或复制延迟，编译好的数据也无法及时送达边缘服务器。

---

## 3. 上篇 — Quicksilver：在互联网规模下取代 Kyoto Tycoon（2020）

2020 年之前，Cloudflare 使用基于 Kyoto Cabinet 的 **Kyoto Tycoon（KT）** 进行全球 DNS 与边缘配置分发。随着边缘规模扩张，KT 成为严重的运维瓶颈，**SRE（Site Reliability Engineering，站点可靠性工程）团队每周必须耗费 48 小时的人工运维工时（toil，重复性的手动运维工作）**来维持集群稳定。

### Kyoto Tycoon 为何在竞争下崩溃

KT 的架构存在三个无法克服的瓶颈：

1. **独占写入锁（`accept` 与 `synchronize`）**：KT 在 `kcplandb.h`（`accept`）与 `kcfile.cc`（`synchronize`）中的内部锁机制会让读取请求排队等待写入。仅仅极少量的写入就会引爆长尾延迟：**0 个写入者**时 P99 读取延迟为 **9 ms**；**1 个写入者**飙升至 **154 ms**；**2 个写入者**更暴增至 **701 ms**。
2. **崩溃毁损与脆弱复制**：若未在每次写入时执行 `fsync`，进程崩溃或断电就可能导致数据库文件静默损毁；而其基于时间戳的复制机制（`write_rts`）也极易受到时钟偏移影响而漏失更新。
3. **无法零停机升级**：重启或升级 KT 进程会直接中断本地边缘读取服务，让例行维护成为高风险操作。

<figure class="mfig">
  <img src="/images/cloudflare-dns-quicksilver/kt-contention-latency.avif" alt="Kyoto Tycoon 写入竞争下的读取延迟图表：无写入者 P99 为 9ms，1 个写入者升至 154ms，2 个写入者达 701ms" width="1200" height="620" loading="lazy" />
  <figcaption>图 2 — Kyoto Tycoon 在写入竞争下的读取延迟：P99 延迟从无写入时的 9 ms 急剧恶化至 154 ms（1 写入者）与 701 ms（2 写入者）。来源：<a href="https://blog.cloudflare.com/introducing-quicksilver-configuration-distribution-at-internet-scale/" target="_blank" rel="noopener noreferrer">Introducing Quicksilver: Configuration Distribution at Internet Scale</a>。</figcaption>
</figure>

### Quicksilver 的 LMDB 基础与拉取式扇出树

Cloudflare 从零打造 **Quicksilver** 取而代之，在每个节点本地采用 **LMDB**，全球同步则改用**拉取式扇出复制树（Pull-based Fan-out Tree）**：

- **无锁多进程读取**：LMDB 通过 `mmap` 将数据库文件直接映射至内存，底层采用 **Copy-on-Write（CoW）** B+ 树。多个本地 DNS 与代理工作进程可以完全无锁地同时读取内存，即使单一写入者正在追加新的 CoW 页面也不受影响。
- **不依赖 `fsync` 停顿的崩溃安全性**：由于 CoW 从不原地覆盖使用中的数据页，即使遭遇突发 `SIGKILL` 或断电，上一个已提交的根指针仍保持完好，彻底根除 KT 式文件损毁并支持实时一致性快照。
- **拉取式扇出复制树**：由一个**获选的单一数据中心（Elected Single DC）**汇总所有写入并赋予**单调递增序号（Monotonic Sequence ID）**，再通过多层拉取树（**top-mains → main-nodes → edge nodes**）逐层分发。
- **传输优化**：写入每 **500 ms** 批次聚合一次，经 **Snappy** 压缩并附带 **CRC 校验码**确保端到端数据正确性。

<figure class="mfig">
  <img src="/images/cloudflare-dns-quicksilver/quicksilver-fanout-tree.avif" alt="Quicksilver 拉取式扇出复制树架构图：从获选单一数据中心流经 top-mains、main-nodes 到边缘节点" width="1200" height="675" loading="lazy" />
  <figcaption>图 3 — Quicksilver 拉取式扇出树：由获选单一数据中心分配单调序号，将 500 ms Snappy 压缩与 CRC 校验的批次数据经 top-mains 与 main-nodes 传递至边缘节点。来源：<a href="https://blog.cloudflare.com/introducing-quicksilver-configuration-distribution-at-internet-scale/" target="_blank" rel="noopener noreferrer">Introducing Quicksilver: Configuration Distribution at Internet Scale</a>。</figcaption>
</figure>

### Quicksilver 生产环境成效

将本地读取与复制写入彻底解耦后，Quicksilver 规模已扩展至超过 **90,000 个数据库实例**，每日处理 **2.5 万亿次读取**与 **3,000 万次写入**，平均读取延迟降至**微秒（microsecond）级别**，**P99 延迟较 Kyoto Tycoon 降低两个数量级**。

---

## 4. 下篇 — DNS Targeted Zone Builds：延迟减半、内存大降 85%（2026）

当 Quicksilver 解决了边缘分发问题后，下一个瓶颈出现在上游的 **Zone Builder**——负责在写入 Quicksilver 之前，将客户的 DNS 记录编译成权威区域结构的控制平面服务。

### 旧版全量重建的瓶颈

Cloudflare 的 Zone Builder 每秒需处理约 **~700 条记录变更**与 **~100 条其他区域事件**，而最大型的客户区域更拥有超过 **2,000 万条记录（>20M records）**。在旧架构下，*任何*单一记录的修改（哪怕只是新增一条 `TXT` 或 `A` 记录）都会触发**全量区域重建（Full Zone Rebuild）**：

1. 每次变更都迫使 Zone Builder 重新拉取并将该区域的所有记录加载进内存。
2. 当多个编辑同时命中超过 2,000 万条记录的大型区域时，内存用量剧烈飙升并引发 **OOM** 崩溃风险。
3. 庞大区域占据工作队列，导致 **Kafka** 消费速率在 **300 至 1,550 msg/s** 之间剧烈震荡，**P99 构建延迟**更拉长至 **14.6 分钟**。

<figure class="mfig">
  <img src="/images/cloudflare-dns-quicksilver/dns-propagation-pipeline.avif" alt="Cloudflare DNS 传播管线示意图：记录变更经由 API 与 Kafka 进入 Zone Builder 再写入 Quicksilver" width="1200" height="630" loading="lazy" />
  <figcaption>图 4 — 引入 Targeted Zone Builds 前的 DNS 传播管线：单条记录异动即触发 Zone Builder 重新加载整份区域。来源：<a href="https://blog.cloudflare.com/dns-targeted-zone-builds/" target="_blank" rel="noopener noreferrer">How we halved DNS build delay and cut memory use by 85%</a>。</figcaption>
</figure>

### 统一规划与调度器（Unified Planner & Scheduler）与 Kafka Soft Committing

为了在保留严格顺序保证的前提下淘汰暴力全量重建，Cloudflare 引入了结合 **Kafka Soft Committing** 的**统一规划与调度器（Unified Planner and Scheduler）**：

<figure class="mfig">
  <img src="/images/cloudflare-dns-quicksilver/planner-unified-scheduler.avif" alt="Unified Planner and Scheduler 架构图：分析 DNS 变更事件并合并冗余更新为精准构建任务" width="1200" height="640" loading="lazy" />
  <figcaption>图 5 — 统一规划与调度器会检查传入的 DNS 事件、合并重复异动，并仅派发所需的最小构建范围。来源：<a href="https://blog.cloudflare.com/dns-targeted-zone-builds/" target="_blank" rel="noopener noreferrer">How we halved DNS build delay and cut memory use by 85%</a>。</figcaption>
</figure>

在传统 Kafka 消费者设计中，唯有任务完成后才能推进 **Committed Offset**。但若同一个 **Partition** 上有一笔耗时数分钟的 2,000 万条记录全量重建，后续所有小型更新都会遭到队头阻塞（Head-of-Line Blocking）；若提前提交偏移量，程序崩溃时又会遗失事件。**Soft Committing** 将偏移量跟踪与任务执行解耦：调度器在内存中独立跟踪进行中的任务，并仅将持久化的 Kafka **Committed Offset** 推进至最旧且尚未完成的事件位置，让轻量的精准构建能立刻完成而不被卡住。

<figure class="mfig">
  <img src="/images/cloudflare-dns-quicksilver/kafka-soft-committing.avif" alt="Kafka Soft Committing 运行图：独立跟踪进行中的精准构建任务而不阻塞分区消费" width="1200" height="620" loading="lazy" />
  <figcaption>图 6 — Kafka Soft Committing 独立跟踪进行中的构建状态，确保快速的精准构建不会被偶发的大型区域重建阻塞。来源：<a href="https://blog.cloudflare.com/dns-targeted-zone-builds/" target="_blank" rel="noopener noreferrer">How we halved DNS build delay and cut memory use by 85%</a>。</figcaption>
</figure>

### 五种精准构建类型（5 Build Types）

由于 DNS 协议存在跨记录依赖性——例如 **Wildcard（`*`）** 匹配、**Zone Apex** 的 `CNAME` 扁平化、**`NS`** 委派边界与 **`CAA`** 继承——并非所有变更都能单独修补。Planner 将每次构建精确分类为以下**五种构建类型**：

| 构建类型 | 占比 | 触发时机与原因 |
| :--- | :--- | :--- |
| **`Resources only`（仅资源记录）** | **86.81%** | 一般记录新增、修改或删除，不涉及区域级元数据、Apex 规则或委派边界变动。 |
| **`Full zone`（全量区域）** | **7.04%** | 结构性异动（例如复杂通配符或委派拓扑改变、异常恢复），确实需要重编整张区域图。 |
| **`Resources and metadata`（资源与元数据）** | **2.54%** | 记录更新同时伴随区域层级元数据变动（如 DNSSEC 或 SOA 参数）。 |
| **`Apex and metadata`（顶点与元数据）** | **2.30%** | 发生于 **Zone Apex** 的变更，影响根域名 `CNAME` 扁平化、`NS`、`SOA` 或 `CAA` 评估与元数据。 |
| **`Purge`（清除）** | **1.30%** | 将整份区域从权威边缘存储中完全移除或下线。 |

合计下来，**92.95% 的构建成功避开了全量重建**（`86.81% + 2.54% + 2.30% + 1.30%`），整体全量构建次数也减少了 **约 40%**。

<figure class="mfig">
  <img src="/images/cloudflare-dns-quicksilver/build-types-breakdown.avif" alt="五种 DNS 精准构建类型占比图：Resources only 86.81%、Full zone 7.04%、Resources and metadata 2.54%、Apex and metadata 2.30%、Purge 1.30%" width="1200" height="620" loading="lazy" />
  <figcaption>图 7 — 五种 DNS 构建类型分布：92.95% 的构建跳过全量重编译，其中 Resources-only 占 86.81%。来源：<a href="https://blog.cloudflare.com/dns-targeted-zone-builds/" target="_blank" rel="noopener noreferrer">How we halved DNS build delay and cut memory use by 85%</a>。</figcaption>
</figure>

### 影子验证：以 Workers 与 Durable Objects 打造 Mirror Zone Builder

在将正式流量切换至 Targeted Zone Builds 之前，Cloudflare 利用 **Cloudflare Workers** 与 **Durable Objects** 构建了 **Mirror Zone Builder**，在影子模式下逐一比对旧版全量构建与新版精准构建的输出结果。在 **234,313 个比对区域**中，双边差异率仅为 **0.31%**，让工程师得以在任何正式客户受影响之前，精准修复通配符与 Apex 扁平化等极端边界案例。

### 内存、延迟与 Kafka 稳定性成果

全面上线后，Targeted Zone Builds 彻底改写了 Zone Builder 集群的资源曲线：

- **峰值内存**：从 **79 GiB 降至 12 GiB**（**大降 85%**）。
- **平均内存**：从 **49 GiB 降至 7 GiB**（**大降 86%**）。
- **长尾 P99 构建延迟**：从 **14.6 分钟骤降至 1.21 分钟**（**缩减 12 倍**）。
- **中位数构建延迟**：从 **约 7.7 秒减半至约 3.3 秒**。
- **Kafka 消费稳定度**：消除了 **300–1,550 msg/s** 的剧烈震荡，稳定维持在 **600–800 msg/s**。

<figure class="mfig">
  <img src="/images/cloudflare-dns-quicksilver/zone-builder-memory-drop.avif" alt="Zone Builder 内存用量下降曲线图：峰值内存从 79 GiB 降至 12 GiB（降幅 85%），平均内存从 49 GiB 降至 7 GiB（降幅 86%）" width="1200" height="600" loading="lazy" />
  <figcaption>图 8 — 引入 Targeted Zone Builds 后的 Zone Builder 内存表现：峰值内存大降 85%（79 GiB → 12 GiB），平均内存大降 86%（49 GiB → 7 GiB）。来源：<a href="https://blog.cloudflare.com/dns-targeted-zone-builds/" target="_blank" rel="noopener noreferrer">How we halved DNS build delay and cut memory use by 85%</a>。</figcaption>
</figure>

<figure class="mfig">
  <img src="/images/cloudflare-dns-quicksilver/p99-build-delay-log.avif" alt="对数坐标图显示 DNS P99 构建延迟从 14.6 分钟缩减 12 倍至 1.21 分钟，中位数延迟从约 7.7 秒减半至约 3.3 秒" width="1200" height="600" loading="lazy" />
  <figcaption>图 9 — 对数坐标下的 DNS 构建延迟：P99 长尾延迟缩减 12 倍（14.6 分钟 → 1.21 分钟），中位数延迟亦从 ~7.7 秒减半至 ~3.3 秒。来源：<a href="https://blog.cloudflare.com/dns-targeted-zone-builds/" target="_blank" rel="noopener noreferrer">How we halved DNS build delay and cut memory use by 85%</a>。</figcaption>
</figure>

---

## 5. 关键工程启示

1. **存储并发模型必须贴合读写比例**：边缘 DNS 属于极端读多写少场景（每日 2.5 万亿次读取 vs. 3,000 万次写入）。从锁竞争严重的 Kyoto Tycoon 切换至 **LMDB 的无锁 `mmap` Copy-on-Write**，彻底消除读写干扰并将 P99 延迟降低两个数量级。
2. **拉取式扇出树比扁平推送更稳健**：通过获选单一数据中心分配单调序号，并以 **500 ms Snappy + CRC 批次**沿 **top-mains → main-nodes → edge nodes** 传递，能有效避免源头遭遇惊群效应（Thundering Herd，大量节点在故障后同时重试导致的瞬间过载）。
3. **别为了一条异动重编 2,000 万条记录**：将异动划分为**五种精准构建类型**，让 **92.95%** 的 DNS 构建跳过全量重载，使峰值内存大降 **85%**、P99 延迟缩减 **12 倍**。
4. **将 Kafka 偏移量推进与长尾任务解耦**：**Soft Committing** 让偶发的 2,000 万条记录全量重建不再阻塞同一分区上的数千条亚秒级精准更新。
5. **用影子模式验证增量状态机**：通过 **Workers + Durable Objects** 比对 **234,313 个区域**（捕捉 **0.31%** 的边界差异率），让核心 DNS 架构重写能以可验证、零意外的方式平滑上线。

<p class="mfig-source-note"><span class="mfig-source-label">原文与一手来源</span> <a href="https://blog.cloudflare.com/dns-targeted-zone-builds/" target="_blank" rel="noopener noreferrer">How we halved DNS build delay and cut memory use by 85%</a> · <a href="https://blog.cloudflare.com/introducing-quicksilver-configuration-distribution-at-internet-scale/" target="_blank" rel="noopener noreferrer">Introducing Quicksilver: Configuration Distribution at Internet Scale</a></p>
