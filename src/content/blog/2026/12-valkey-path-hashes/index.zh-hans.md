---
title: "Valkey Path Hashes 深度解析：9.2.0 新增的 Radix Tree 分层哈希类型"
description: "深入拆解 Valkey 9.2.0 推出的 Path Hashes：基于 rax 压缩基数树的数据模型、12 个 PH* 命令完整语法、PR #4506 到正式版的重命名对照、src/t_path_hash.c 实现细节与 9.2.1 forkless save 崩溃修复。"
pubDate: 2026-12-26T15:35:00+01:00
category: "Databases"
tags: ["Valkey", "Path Hashes", "Radix Tree", "Caching", "Data Structures", "Databases"]
cardImage: "./cover.webp"
cardImageAlt: "Valkey Path Hashes 文章封面图，结合官方 Valkey 标志与单色压缩基数树路径结构示意"
readTime: "10 分钟阅读"
featured: false
author: "Alex.Hsiao"
---

# Valkey Path Hashes 深度解析：9.2.0 新增的 Radix Tree 分层哈希类型

**Valkey 9.2.0** 于 2026 年 11 月 19 日正式发布，并带来全新的原生数据类型 **Path Hashes**（路径哈希）。它能在单个顶层 Key 之下，以字节排序的分层路径索引多个字段／值映射表（field-value map）。这一设计主要是为了解决大语言模型（LLM）推理的 **KV Cache**（Key-Value 缓存）位置路由、分层 API（Application Programming Interface，应用程序接口）路由表与确定性前缀索引等场景——过去工程师常得硬凑扁平 Key、Hash 与 Sorted Set 才能勉强实现。底层实现完全复用 Valkey 既有的压缩 **Radix Tree**（基数树，`rax`）与标准 Hash 编码（`listpack` 与 `hashtable`）。

<p class="mfig-source-note"><strong>原始资料来源：</strong> 官方文档：<a href="https://valkey.io/topics/path-hashes/" target="_blank" rel="noopener noreferrer">Path Hashes</a> · 版本公告：<a href="https://valkey.io/blog/valkey-9.2-release/" target="_blank" rel="noopener noreferrer">Valkey 9.2 offers forkless snapshots, compressed replication, ACL roles, and more</a> · 核心实现 PR：<a href="https://github.com/valkey-io/valkey/pull/4506" target="_blank" rel="noopener noreferrer">valkey-io/valkey#4506 (Feature valkey path hash)</a> · 9.2.1 稳定性修复：<a href="https://github.com/valkey-io/valkey/pull/5112" target="_blank" rel="noopener noreferrer">valkey-io/valkey#5112 (Pause rehashing of path hash payloads during background iteration)</a>。</p>

<figure class="mfig mfig-compact-logo"><img src="/images/valkey-path-hashes/official-valkey-horizontal.svg" alt="Valkey 官方横向标识" width="188" height="64" loading="lazy" /><figcaption>Valkey 官方标识（来源：<code>valkey.io/img/valkey-horizontal.svg</code>）。</figcaption></figure>

## 1. 核心数据模型：`BinaryString → Map<field, value>`

从概念上看，一个 Path Hash 是在单个标准 Valkey Key 里保存一棵路径树：

```text
Tree: BinaryString (path) -> Map<BinaryString (field), BinaryString (value)>
```

这个模型的每一层都直接对应 Valkey 既有的核心抽象：

- **顶层 Key（Top-level key）：** 标准的 Valkey Key，负责决定命名空间、**Cluster Slot**（集群哈希槽；所有路径集中于同一个 Key 时，无需额外通过 `{hash-tag}` 强制同槽路由），以及整棵树共用的 **TTL**（Time to Live，存活时间）。
- **内部索引（`rax`）：** 直接复用 Valkey 既有的压缩 **Radix Tree**（`rax`，以 `raxNew()` 创建），将共用前缀的路径压缩存储，并额外维护 `num_fields` 计数器（`path_hash->num_fields`）。
- **单路径负载（`createHashObject()`）：** 每个逻辑路径都指向标准 Valkey Hash 对象。小型数据会维持紧凑的 **`listpack`**（连续序列化列表），超过标准 `hash-max-listpack-*` 阈值时自动升级为 **`hashtable`**。
- **逻辑路径 vs. 内部节点：** 路径、字段与值都是二进制安全的字节串（binary-safe bytes）。仅为了前缀压缩而存在的内部导航节点，若未挂载非空的 field-value map，**不会**被视为已存储的逻辑路径。
- **纯字节前缀匹配（不含分隔符语义）：** 前缀查询直接比较原始字节，不会将 `/` 或 `:` 视为特殊分隔符。查询 `app` 会同时匹配 `app/api` 与 `apple`；若想限制在斜线目录边界下，查询时应主动带上尾端斜线（例如 `app/`）。
- **空路径（`""`）即为根节点：** 空字符串 `""` 是合法路径，代表根负载。在 `PHPREFIXES` 查询中，若存在根负载，它会作为所有查询的默认祖先；执行 `PHPATHDEL key "" WITHSUBPATHS` 则会删除整棵树。

为什么每个路径要存储一个 **field-value map**，而不是单个序列化字符串？因为多个写入端可以同时、幂等地更新同一路径上的不同字段——例如 `worker-a` 与 `worker-b` 平行上报同一段缓存 Prompt 前缀的状态——完全不会发生 Read-Modify-Write 覆盖丢失更新的问题。

<figure class="mfig"><picture><source media="(max-width: 720px)" srcset="/images/valkey-path-hashes/fig01-radix-path-hash-model.mobile.zh-hans.svg" width="600" height="940" /><img src="/images/valkey-path-hashes/fig01-radix-path-hash-model.desktop.zh-hans.svg" alt="示意单个 Valkey Path Hash Key 内含 rax 压缩基数树，已存储的逻辑路径指向 listpack 或 hashtable 编码的 Hash 负载，内部导航节点则无负载" width="960" height="560" loading="lazy" /></picture><figcaption>图 1：Path Hash 存储架构。单个顶层 Key 持有一棵 <code>rax</code> 压缩基数树；只有挂载非空 Hash 负载（<code>listpack</code> 或 <code>hashtable</code>）的节点才算逻辑路径。</figcaption></figure>

## 2. 底层实现（`src/t_path_hash.c`）与子系统集成

核心实现位于 [`src/t_path_hash.c`](https://raw.githubusercontent.com/valkey-io/valkey/9.2/src/t_path_hash.c)（`9.2` 分支）。Valkey 并未另造一套存储引擎，而是直接组合既有组件：

- **v1 不支持单路径或单字段 TTL：** `pathHashSetField()` 会直接将 `EXPIRY_NONE`（无过期标志）传给 `hashTypeSet()`。过期时间（`EXPIRE`、`PEXPIRE` 等）仅作用于顶层 Valkey Key。
- **`PHPATHDEL WITHSUBPATHS` 分批暂存上限（PR，Pull Request，[`#5179`](https://github.com/valkey-io/valkey/pull/5179)）：** 由于 `raxRemove` 会让执行中的迭代器失效，`PHPATHDEL` 会将符合前缀的路径分批收集，每批上限为 `PATH_HASH_DELETE_CHUNK_SIZE = 256` 条路径或 `PATH_HASH_DELETE_CHUNK_BYTES = 64 * 1024` 字节（**64 KiB**，kibibytes），再逐批删除。**关键运维提醒：** 此上限**仅限制暂存副本的内存用量**，整棵符合条件的子树仍会在单个命令中**同步（synchronously）**删除，面对庞大子树时仍可能阻塞事件循环。
- **Valkey 9.2.1 Forkless Save 崩溃修复（PR [`#5112`](https://github.com/valkey-io/valkey/pull/5112)）：** Valkey 9.2 引入 **Forkless Save**（无 `fork()` 后台快照，避免 copy-on-write 内存翻倍）。当后台迭代进行时，若内部 `OBJ_ENCODING_HASHTABLE` 负载触发 rehash，可能导致程序崩溃。**9.2.1**（2026-11-26）新增了 `pathHashTypePauseRehashing()` 与 `pathHashTypeResumeRehashing()`，在后台迭代期间安全暂停内层负载的 rehash。

Path Hash 在 Valkey 各子系统的集成行为如下：

| 子系统 | Valkey 9.2.0 行为 |
| :--- | :--- |
| **`TYPE` / `OBJECT ENCODING`** | 两者皆返回 `pathhash`（用于查看 Key 类型与内部编码）。 |
| **Key 扫描** | 支持 `SCAN ... TYPE pathhash`。 |
| **ACL 类别** | 专属 **`@pathhash`** 访问控制列表（Access Control List）类别，涵盖全部 12 个命令。 |
| **Keyspace Notifications** | 标志位为 **`p`**（`NOTIFY_PATH_HASH`，键空间变更事件）。会发出 `"phset"`、`"phmset"`、`"phdel"`、`"phpathdel"` 事件；当最后一个路径被删除导致 Key 移除时，额外发出通用的 `"del"` 事件。 |
| **RDB 持久化** | **RDB**（Redis Database 快照文件格式）对象类型代码 **`23`**，对应 RDB 格式版本 **`81`**。**降级提醒：** 旧版 Valkey 无法加载包含 Path Hash Key 的 RDB 文件。 |
| **AOF 持久化** | 完整支持 **AOF**（Append Only File）写入与重放。 |
| **Modules API** | `ValkeyModule_KeyType()` 返回 `VALKEYMODULE_KEYTYPE_PATH_HASH`。 |
| **复制与集群** | 标准主从异步复制（async replication）与单 Key Cluster Slot 路由。 |

v1 明确**未纳入**（于 PR `#4506` 讨论后延后）的功能包含：单路径／字段 TTL、`SAMEFIELDS` 负载去重、语义或向量相似度匹配，以及跨 Key／跨 Slot 的 Path Hash。

## 3. 完整命令参考（12 个 `PH*` 命令）

全部 12 个命令皆隶属于 `@pathhash` ACL 类别，自 Valkey **9.2.0** 起提供。复杂度符号沿用官方文档：`L` = 路径或查询长度（字节）、`F` = 字段数、`U` = 单字段访问／更新成本、`O` = 输出大小、`C` = 游标定位成本、`S` = 被删路径的字段数、`N` = 扫描到的符合路径数、`M` = 所有分组的总字段数。

| 命令 | 语法（9.2.0） | 时间复杂度 | ACL 标签 | 返回值与关键语义 |
| :--- | :--- | :--- | :--- | :--- |
| [`PHSET`](https://valkey.io/commands/phset/) | `PHSET key path [FNX \| FXX] FIELDS numfields field value [field value ...]` | `O(L + F*U)` | `@pathhash @write @fast` | `OK` 或 `nil`（`FNX`/`FXX` 条件不成立时）。条件为**整组级别**：`FNX` = 全部不存在、`FXX` = 全部已存在。重复字段以后者为准。 |
| [`PHMSET`](https://valkey.io/commands/phmset/) | `PHMSET key path FIELDS numfields field value [...] [path FIELDS ...]` | `O(sum(L) + M*U)` | `@pathhash @write @fast` | `OK`。写入前先验证整份参数列表，在单个 Key 内跨多路径具原子性。 |
| [`PHGET`](https://valkey.io/commands/phget/) | `PHGET key path field [field ...]` | `O(L + F*U)` | `@pathhash @read @fast` | 字符串或 `nil` 的数组。即使只查 1 个字段仍返回数组；仅匹配精确路径。 |
| [`PHMGET`](https://valkey.io/commands/phmget/) | `PHMGET key path FIELDS numfields field [...] [path FIELDS ...]` | `O(sum(L) + M*U)` | `@pathhash @read @fast` | 横跨所有分组与字段的扁平数组；Key 不存在时返回与请求等长的 `nil` 数组。 |
| [`PHGETALL`](https://valkey.io/commands/phgetall/) | `PHGETALL key path` | `O(L + O)` | `@pathhash @read @slow` | 字段对应值的 map（RESP3 为 map／RESP2 为扁平数组；Redis Serialization Protocol），不存在则为空；字段顺序未定。 |
| [`PHPATHEXISTS`](https://valkey.io/commands/phpathexists/) | `PHPATHEXISTS key path` | `O(L)` | `@pathhash @read @fast` | 整数 `1` 或 `0`。仅检查**精确已存储路径**；仅作前缀压缩的中间节点返回 `0`。 |
| [`PHPREFIXES`](https://valkey.io/commands/phprefixes/) | `PHPREFIXES key query [LENGTHS] [WITHVALUES \| FIELDS numfields field ...] [COUNT count] [MAXPATHLEN max-path-bytes] [EXCLUDESELF]` | `O(L + O)` | `@pathhash @read @slow` | `query` 的已存储字节前缀，按**由长到短**排序。默认包含精确匹配，除非加上 `EXCLUDESELF`。可用最短返回路径搭配 `EXCLUDESELF` 继续往更短祖先分页。 |
| [`PHPATHSCAN`](https://valkey.io/commands/phpathscan/) | `PHPATHSCAN key cursor [PREFIX prefix] [COUNT count]` | `O(L + C + O)` | `@pathhash @read @slow` | `[next_cursor, [paths...]]`，按**字节字典序**返回（不受 `hash-seed` 影响）。`COUNT` 为**硬性每页上限**（默认 `10`）。不透明游标（如 `"1:6170702f617069"`），即使上一条路径已被删除仍严格从其后接续；每个路径至多返回一次。 |
| [`PHPATHCOUNT`](https://valkey.io/commands/phpathcount/) | `PHPATHCOUNT key [PREFIX prefix]` | 无／空前缀为 `O(1)`；带前缀为 `O(L + N)` | `@pathhash @read @slow` | 整数，代表符合前缀的路径数量。省略或空前缀时直接读取 `raxSize`。 |
| [`PHSCAN`](https://valkey.io/commands/phscan/) | `PHSCAN key path cursor [MATCH pattern] [COUNT count]` | `O(L)` + `HSCAN` 成本 | `@pathhash @read @slow` | 扫描单个精确路径下的 `[next_cursor, [field, value, ...]]`。无符号 64 位数字游标，`COUNT` 为**工作量提示**（默认 `10`），`MATCH` 使用 glob 语法。 |
| [`PHDEL`](https://valkey.io/commands/phdel/) | `PHDEL key path [field [field ...]]` | `O(L + F*U)` 或 `O(L + S)` | `@pathhash @write @slow` | 整数，代表移除的字段数（或删除整条路径时的 `1`/`0`）。删掉最后一个字段会移除路径；删掉最后一个路径会移除 Key。 |
| [`PHPATHDEL`](https://valkey.io/commands/phpathdel/) | `PHPATHDEL key path [WITHSUBPATHS]` | `O(L + S)` 或 `O(L + sum(P_i + F_i))` | `@pathhash @write @slow` | 整数，代表移除的路径数。删除精确路径，或搭配 `WITHSUBPATHS` 删除整棵子树；空路径 `""` 加 `WITHSUBPATHS` 会清空整棵树。变空时会移除顶层 Key。 |

<figure class="mfig"><picture><source media="(max-width: 720px)" srcset="/images/valkey-path-hashes/fig02-commands-and-rename-map.mobile.zh-hans.svg" width="600" height="1000" /><img src="/images/valkey-path-hashes/fig02-commands-and-rename-map.desktop.zh-hans.svg" alt="图解 PHPREFIXES 由长到短回溯祖先与 PHPATHSCAN 字典序前缀扫描的两种遍历方向，并对照 PR #4506 草案到 Valkey 9.2.0 正式版的命令重命名" width="960" height="560" loading="lazy" /></picture><figcaption>图 2：两种互补的遍历方向（<code>PHPREFIXES</code> 往更短祖先回溯；<code>PHPATHSCAN</code> 按字节顺序向前扫描），以及 PR <code>#4506</code> 到 Valkey 9.2.0 正式版之间的六项 API 调整。</figcaption></figure>

## 4. API 演进：PR `#4506` 草案 vs. Valkey 9.2.0 正式版（GA，General Availability）

如果你曾看过早期依据 2026 年 9 月原始 PR（[`#4506`](https://github.com/valkey-io/valkey/pull/4506)）撰写的笔记，请留意：在 9.2.0 发布前的 11 月初，官方通过六个后续 PR（`#5066`–`#5071`）重塑了命令接口与空 Key 生命周期：

| PR `#4506` 草案 | Valkey 9.2.0 正式版 | PR | 调整原因 |
| :--- | :--- | :--- | :--- |
| `PHEXISTS` | **`PHPATHEXISTS`** | [`#5069`](https://github.com/valkey-io/valkey/pull/5069) | 避免混淆“路径存在”与“字段存在”。 |
| `PHCARD` | **`PHPATHCOUNT key [PREFIX prefix]`** | [`#5071`](https://github.com/valkey-io/valkey/pull/5071) | 支持前缀计数，同时保留无前缀时 `O(1)` 读取 `raxSize`。 |
| `PHLONGEST` | **`PHPREFIXES ... COUNT 1`** | [`#5070`](https://github.com/valkey-io/valkey/pull/5070) | 将**最长前缀匹配**（Longest Prefix Match）整合进 `PHPREFIXES`，支持分页与 `EXCLUDESELF`。 |
| `PHDELPREFIX` | **`PHPATHDEL key path [WITHSUBPATHS]`** | [`#5067`](https://github.com/valkey-io/valkey/pull/5067) | 将单路径删除与子树删除统一为单个命令。 |
| `PHSCAN`（扫描路径） | **`PHSCAN`（扫描精确路径字段）+ `PHPATHSCAN`（扫描路径）** | [`#5066`](https://github.com/valkey-io/valkey/pull/5066) | 区分 `HSCAN` 风格的数字游标字段扫描，与不透明游标的确定性路径扫描。 |
| 保留空 Key（类似 Streams） | **自动删除空 Key 并发出 `del` 事件** | [`#5068`](https://github.com/valkey-io/valkey/pull/5068) | 与标准 Valkey Hash、Set、Sorted Set 的生命周期语义保持一致。 |

## 5. 实用 `valkey-cli` 示例与主要应用场景

### 5.1 LLM 推理 KV Cache 位置索引

PR `#4506` 最核心的动机场景是追踪哪些推理 Worker 持有已缓存的 **KV Cache** Prompt 块。Worker 将缓存事件（`created`、`stored`、`evicted`）送给 Bridge 服务，由 Bridge 针对累计块哈希路径进行幂等的字段写入：

```sh
# Bridge 记录两台 Worker 在同一个累计 Prompt 前缀的缓存位置
PHSET kv:model-a "b01/b02/b03" FIELDS 2 worker-1 "hbm:gen=42" worker-2 "ssd:gen=17"

# 单 Key 内跨多路径的原子批量更新
PHMSET kv:model-a \
  "b01/b02" FIELDS 1 worker-1 "hbm:gen=41" \
  "b01/b02/b03/b04" FIELDS 1 worker-3 "hbm:gen=9"

# Router 以单次 RTT（Round-Trip Time，往返时间）获取所有已缓存的祖先前缀（由长到短）
PHPREFIXES kv:model-a "b01/b02/b03/b04/b05" WITHVALUES COUNT 3
```

由于 Valkey 复制是异步的，在值内附带单调递增的**代际编号（generation number）**（例如 `gen=42`），能让 Router 在故障转移或延迟驱逐事件下容忍旧删除消息的竞态风险。

### 5.2 分层 API 路由表

将默认后端放在较短前缀、特定子路径覆盖后端目标，只需一次 `PHPREFIXES ... COUNT 1` 就能完成**最长前缀匹配**：

```sh
PHMSET api:routes \
  "/api/v2" FIELDS 1 backend "svc-default:8080" \
  "/api/v2/billing" FIELDS 1 backend "svc-billing:9090"

# 返回 /api/v2/billing 及其对应字段
PHPREFIXES api:routes "/api/v2/billing/invoices/123" COUNT 1 WITHVALUES
```

### 5.3 自动补全与确定性前缀枚举

当需要不受 `hash-seed` 影响的字节字典序分页时，使用 `PHPATHSCAN` 并加上目录边界分隔符：

```sh
# 每页硬性最多返回 10 条 "app/" 开头的路径
PHPATHSCAN idx:docs 0 PREFIX "app/" COUNT 10

# 以 HSCAN 风格游标查看单个精确路径下的字段
PHSCAN idx:docs "app/api" 0 MATCH "meta:*" COUNT 20
```

## 6. 性能基准现状与数据结构取舍

> **性能基准说明（截至 2026-12-26）：** Valkey 官方尚未发布任何正式的 Path Hash 吞吐量、延迟或内存基准数据与图表。[Valkey 9.2 发布博客](https://valkey.io/blog/valkey-9.2-release/)虽公布了 **Sorted Set B+ tree**（每成员内存开销降低 36–43%）与 **LZ4 复制压缩**（带宽降低 52%、吞吐量开销低于 1%）的基准结果，以及一则 `listpack` Hash 字段过期的微型示例（`80` bytes vs. `240` bytes），但**不包含 Path Hash 的基准数据**；PR `#4506` 正文与讨论串亦无基准测试表格。

在正式基准数据出炉前，可依已验证的时间复杂度与结构特性进行选型比较：

| 数据结构 | 前缀祖先查询（最长前缀匹配） | 前缀子树扫描 | 单路径多字段并发更新 | 单路径／单字段 TTL | 跨 Slot 水平分片 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Path Hash（`pathhash`）** | 原生（`PHPREFIXES`，`O(L + O)`） | 原生且具确定性（`PHPATHSCAN`） | 原生（`PHSET` / `PHMSET`） | v1 不支持（仅 Key 级别 TTL） | 否（单 Key／单 Slot） |
| **Hash（`hash`）** | 非原生（需客户端扫描） | 非原生 | 原生（`HSET`） | 支持（9.0+ Hash Field Expiration） | 否（单 Key／单 Slot） |
| **Sorted Set（`zset`, lex）** | 繁琐（反向字典序范围查询＋过滤） | 原生（`ZRANGEBYLEX`） | 否（成员为单个不透明字符串） | 否（仅 Key 级别 TTL） | 否（单 Key／单 Slot） |
| **扁平顶层 Keys** | 需 `N` 次往返请求 | 需扫描整个 Keyspace（`SCAN`） | 须搭配每个 Key 独立 Hash | 支持（各 Key 独立 `EXPIRE`） | 是（可分散于多个 Cluster Slots） |

如果你的工作负载需要**单路径独立过期**或**跨多个 Cluster Slots 水平分片**，扁平 Key 或 Hash Field Expiration 仍是目前更合适的选择；反之，如果数据适合收敛于单个 Key，且同时需要**单次 RTT 最长前缀查询**、**确定性字节前缀扫描**与**无冲突的字段级更新**，Valkey Path Hashes 提供了干净且奠基于成熟 `rax` 与 Hash 实现的原生原语。

<p class="mfig-source-note"><strong>已验证原始链接汇总：</strong> <a href="https://valkey.io/topics/path-hashes/" target="_blank" rel="noopener noreferrer">Path Hashes（官方文档）</a> · <a href="https://valkey.io/blog/valkey-9.2-release/" target="_blank" rel="noopener noreferrer">Valkey 9.2 offers forkless snapshots, compressed replication, ACL roles, and more</a> · <a href="https://github.com/valkey-io/valkey/releases/tag/9.2.0" target="_blank" rel="noopener noreferrer">Valkey 9.2.0 Release</a> · <a href="https://github.com/valkey-io/valkey/releases/tag/9.2.1" target="_blank" rel="noopener noreferrer">Valkey 9.2.1 Release</a> · <a href="https://raw.githubusercontent.com/valkey-io/valkey/9.2/src/t_path_hash.c" target="_blank" rel="noopener noreferrer">src/t_path_hash.c（branch 9.2）</a> · PRs：<a href="https://github.com/valkey-io/valkey/pull/4506" target="_blank" rel="noopener noreferrer">#4506</a>、<a href="https://github.com/valkey-io/valkey/pull/5066" target="_blank" rel="noopener noreferrer">#5066</a>、<a href="https://github.com/valkey-io/valkey/pull/5067" target="_blank" rel="noopener noreferrer">#5067</a>、<a href="https://github.com/valkey-io/valkey/pull/5068" target="_blank" rel="noopener noreferrer">#5068</a>、<a href="https://github.com/valkey-io/valkey/pull/5069" target="_blank" rel="noopener noreferrer">#5069</a>、<a href="https://github.com/valkey-io/valkey/pull/5070" target="_blank" rel="noopener noreferrer">#5070</a>、<a href="https://github.com/valkey-io/valkey/pull/5071" target="_blank" rel="noopener noreferrer">#5071</a>、<a href="https://github.com/valkey-io/valkey/pull/5179" target="_blank" rel="noopener noreferrer">#5179</a>、<a href="https://github.com/valkey-io/valkey/pull/5112" target="_blank" rel="noopener noreferrer">#5112</a> · 命令文档：<a href="https://valkey.io/commands/phset/" target="_blank" rel="noopener noreferrer">PHSET</a>、<a href="https://valkey.io/commands/phmset/" target="_blank" rel="noopener noreferrer">PHMSET</a>、<a href="https://valkey.io/commands/phget/" target="_blank" rel="noopener noreferrer">PHGET</a>、<a href="https://valkey.io/commands/phmget/" target="_blank" rel="noopener noreferrer">PHMGET</a>、<a href="https://valkey.io/commands/phgetall/" target="_blank" rel="noopener noreferrer">PHGETALL</a>、<a href="https://valkey.io/commands/phpathexists/" target="_blank" rel="noopener noreferrer">PHPATHEXISTS</a>、<a href="https://valkey.io/commands/phprefixes/" target="_blank" rel="noopener noreferrer">PHPREFIXES</a>、<a href="https://valkey.io/commands/phpathscan/" target="_blank" rel="noopener noreferrer">PHPATHSCAN</a>、<a href="https://valkey.io/commands/phpathcount/" target="_blank" rel="noopener noreferrer">PHPATHCOUNT</a>、<a href="https://valkey.io/commands/phscan/" target="_blank" rel="noopener noreferrer">PHSCAN</a>、<a href="https://valkey.io/commands/phdel/" target="_blank" rel="noopener noreferrer">PHDEL</a>、<a href="https://valkey.io/commands/phpathdel/" target="_blank" rel="noopener noreferrer">PHPATHDEL</a>。</p>
