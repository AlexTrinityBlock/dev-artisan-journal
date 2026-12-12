---
title: "Cloudflare Durable Objects 深度解析：零延迟内嵌 SQLite、Output Gates 与有状态边缘 Actor"
description: "深入剖析 Cloudflare Durable Objects 架构：通过 idFromName() 实现全球单一写入者 Actor、同线程同步 SQLite（L5 NVMe 缓存）、Output Gates 与 Storage Relay Service、WebSocket Hibernation、30 天 PITR、计费模型，以及如何支撑 Cloudflare Artifacts。"
pubDate: 2026-12-12
category: "Architecture"
tags: ["Cloudflare", "Durable Objects", "SQLite", "Serverless", "Distributed Systems"]
author: "Alex.Hsiao"
readTime: "阅读时间约 14 分钟"
cardImage: "./cover.webp"
cardImageAlt: "Cloudflare Durable Objects 编辑封面，展示有状态边缘 Actor、内嵌 SQLite 与 Output Gates 架构"
---

# Cloudflare Durable Objects 深度解析：零延迟内嵌 SQLite、Output Gates 与有状态边缘 Actor

传统 Serverless 架构长期存在一个结构性矛盾：无状态函数可以轻松在边缘节点水平扩展，但应用程序状态却必须跨越网络送到集中式数据库，从而重新引入往返延迟（RTT）、连接池耗尽与分布式锁等难题。**Cloudflare Durable Objects（DO）** 彻底反转了这一模型——它将单线程计算与强一致性存储结合在一个可全球寻址的 Actor 之中。随着 **SQLite-backed Durable Objects** 在 Workers Free 与 Paid 方案全面正式上线，每个 DO 实例都在同一个 JavaScript 线程内直接嵌入完整的 SQLite 引擎，把本地 NVMe SSD 当作“L5 缓存”使用，并由跨数据中心同步 WAL 复制与 30 天时间点恢复（PITR）提供持久性保障。

<p class="mfig-source-note"><span class="mfig-source-label">原始参考来源</span> <a href="https://www.cloudflare.com/zh-tw/products/durable-objects/" target="_blank" rel="noopener noreferrer">Cloudflare Durable Objects Product (繁體中文)</a> · <a href="https://developers.cloudflare.com/durable-objects/" target="_blank" rel="noopener noreferrer">Cloudflare Durable Objects Documentation</a> · <a href="https://blog.cloudflare.com/sqlite-in-durable-objects/" target="_blank" rel="noopener noreferrer">Zero-latency SQLite storage in every Durable Object</a> · <a href="https://developers.cloudflare.com/durable-objects/platform/pricing/" target="_blank" rel="noopener noreferrer">Durable Objects Pricing</a></p>

<figure class="mfig-fig">
  <img src="/images/cloudflare-durable-objects/fig01-do-sqlite-hero.avif" alt="Cloudflare Durable Objects 在全球边缘网络嵌入零延迟 SQLite 存储的架构插图" width="1200" height="675" loading="lazy" />
  <figcaption>
    <div class="mfig-fig-title">图 1 — 每个 Durable Object 内置零延迟 SQLite 存储引擎</div>
    <p class="mfig-fig-sub">应用无需通过网络查询远端数据库，而是在全球边缘网络的同一线程内直接调用内嵌 SQLite。来源：<a href="https://blog.cloudflare.com/sqlite-in-durable-objects/" target="_blank" rel="noopener noreferrer">Cloudflare Blog</a>。</p>
  </figcaption>
</figure>

---

## 1. Actor 模型与全球单一写入者（Single-Writer）唯一性

从本质上讲，Durable Object 是部署在 Cloudflare 全球边缘网络上的 **Actor 模型**实现：

- **通过 `idFromName()` 保证全球唯一性：** 当任何无状态的 Cloudflare Worker 调用 `env.MY_DO.idFromName("room:42")` 并获取 `env.MY_DO.get(id)` stub 时，Cloudflare 的全球路由器保证来自世界各地（无论是台北、法兰克福还是弗吉尼亚）对 `"room:42"` 的请求，都会被导向**同一个单线程 Durable Object 实例**。
- **单一写入者序列化（Single-Writer）：** 由于每个 ID 同时只存在一个活跃实例，且运行在单一 V8 Isolate 线程中，开发者完全不需要编写分布式锁、乐观并发重试或担心双写脑裂（split-brain）。
- **水平扩展（Scale-out），而非垂直扩展（Scale-up）：** 单个 Durable Object 因为是单线程，简单操作的软性吞吐上限约为 **每秒 1,000 次请求（RPS）**，Workers Paid 方案下单个对象的 SQLite 存储上限为 **10 GB**。正确的扩展方式是按逻辑单元分片——例如每个聊天室、每份文档、每位用户会话、每台 IoT 设备或每个 Git 仓库各自对应一个 DO，在无上限的命名空间内创建数百万甚至数十亿个独立对象。

<figure class="mfig-fig">
  <img src="/images/cloudflare-durable-objects/do-actor-lifecycle.svg" alt="Durable Object Actor 生命周期单色编辑架构图，展示 idFromName 全球路由、Output Gates、WebSocket 休眠与内嵌 SQLite 及 Storage Relay Service" width="960" height="540" loading="lazy" />
  <figcaption>
    <div class="mfig-fig-title">图 2 — Durable Object Actor 生命周期：路由、闸门、休眠与持久化</div>
    <p class="mfig-fig-sub">全球 <code>idFromName()</code> 路由将请求汇聚至单一写入者 Actor，结合线程内 SQLite、Input/Output Gates、WebSocket 休眠与异步 WAL-to-R2 复制。</p>
  </figcaption>
</figure>

---

## 2. 计算与存储共置：将本地 NVMe SSD 视为“L5 缓存”的同线程 SQLite

在传统云架构中，无状态应用服务器与远端数据库集群分离，即使位于同一个可用区（AZ），每次查询仍需承担 TCP/TLS 序列化与毫秒级的网络往返延迟。

<figure class="mfig-fig">
  <img src="/images/cloudflare-durable-objects/fig02-do-arch-1.avif" alt="传统云架构图：无状态应用服务器通过网络与远端数据库通信" width="1200" height="540" loading="lazy" />
  <figcaption>
    <div class="mfig-fig-title">图 3 — 传统云架构：无状态计算与远端存储分离</div>
    <p class="mfig-fig-sub">每次查询都必须跨越网络边界，迫使开发者进行查询批处理、管理连接池并极力减少往返次数。来源：<a href="https://blog.cloudflare.com/sqlite-in-durable-objects/" target="_blank" rel="noopener noreferrer">Cloudflare Blog</a>。</p>
  </figcaption>
</figure>

Durable Objects 彻底消除了这道边界。由于 SQLite 是作为 C 库直接链接进 Workers 运行时的，调用 `ctx.storage.sql.exec()` 时，数据库引擎就运行在与 TypeScript/JavaScript 代码**完全相同的线程**内——没有任何网络跳跃，甚至没有操作系统的 Context Switch。

<figure class="mfig-fig">
  <img src="/images/cloudflare-durable-objects/fig03-do-arch-2.avif" alt="Durable Objects 架构图：应用代码与 SQLite 数据库共置于同一线程内" width="1200" height="600" loading="lazy" />
  <figcaption>
    <div class="mfig-fig-title">图 4 — Durable Objects 架构：计算与 SQLite 共置于同一线程</div>
    <p class="mfig-fig-sub">SQLite 作为内嵌库在应用线程内执行，并将本地 NVMe SSD 视为 L5 缓存层。来源：<a href="https://blog.cloudflare.com/sqlite-in-durable-objects/" target="_blank" rel="noopener noreferrer">Cloudflare Blog</a>。</p>
  </figcaption>
</figure>

### 为何同步 `sql.exec()` 能根除竞态条件（与 N+1 查询恐惧）

由于数据大多已缓存在内存或本地 NVMe SSD（Cloudflare 工程师将其比喻为 **“L5 缓存”**），查询能在微秒级完成，并以**同步**方式直接返回结果，无需 `await`：

```ts
import { DurableObject } from "cloudflare:workers";

export class SeatAllocator extends DurableObject {
  sql = this.ctx.storage.sql;

  assignSeat(seatId: string, passengerId: string) {
    const row = [...this.sql.exec("SELECT occupant FROM seats WHERE seatId = ?", seatId)][0];
    if (!row) throw new Error(`Unknown seat: ${seatId}`);
    if (row.occupant !== null) throw new Error(`Seat ${seatId} already taken`);

    // 检查与更新之间没有任何 await：其他并发请求绝不可能中途插队！
    this.sql.exec("UPDATE seats SET occupant = NULL WHERE occupant = ?", passengerId);
    this.sql.exec("UPDATE seats SET occupant = ? WHERE seatId = ?", passengerId, seatId);
  }
}
```

这种同步执行模型带来两项关键工程优势：

1. **杜绝异步 `await` 期间的状态漂移：** 只要 JavaScript 执行 `await`，事件循环就可能切换去处理其他请求或事件，导致内存或数据库状态在你不知情的情况下被改写。同步 `sql.exec()` 让“检查并更新（check-then-act）”从头到尾原子性执行，不会被任何其他代码打断。
2. **N+1 查询不再是性能地雷：** 在延迟 5 ms 的远端数据库上，执行 101 次顺序查询需要 505 ms；但在同线程 SQLite 中，先查出 100 条文档再逐条查询作者姓名仅需数十微秒，让你用直观的代码逻辑取代复杂的多表 `JOIN`。

---

## 3. Input 与 Output Gates：兼顾高吞吐与绝不泄露未持久化状态

数据库专家常会提出一个深层疑问：*如果写入操作不必等待磁盘与跨节点确认就同步返回，万一主机在数据落盘前突然断电怎么办？*

让我们比较三种执行模型：

1. **传统异步交错执行（Async Interleaving）：** 当处理器 `await` 缓慢的写入操作时，运行时切换去处理下一个请求。虽然提升了整体吞吐量，但多个请求的执行交错在一起，极易暴露出只修改了一半的中间状态。

<figure class="mfig-fig">
  <img src="/images/cloudflare-durable-objects/fig04-do-arch-3.avif" alt="传统异步应用服务器在等待存储写入时交错处理多个并发请求的示意图" width="732" height="817" loading="lazy" />
  <figcaption>
    <div class="mfig-fig-title">图 5 — 传统异步应用服务器：并发请求交错执行</div>
    <p class="mfig-fig-sub">在 <code>await</code> 时让出控制权会使其他请求中途介入，使应用暴露于难以复现的并发与顺序错误。来源：<a href="https://blog.cloudflare.com/sqlite-in-durable-objects/" target="_blank" rel="noopener noreferrer">Cloudflare Blog</a>。</p>
  </figcaption>
</figure>

2. **天真的同步阻塞写入（Naive Synchronous Writes）：** 若每次同步写入都把整个 JS 线程卡死直到远端复制完成，请求 2 就必须等请求 1 完全落盘后才能开始，吞吐量将大幅崩跌。

<figure class="mfig-fig">
  <img src="/images/cloudflare-durable-objects/fig05-do-arch-4.avif" alt="天真的同步写入阻塞后续请求直到存储层确认持久性的示意图" width="732" height="817" loading="lazy" />
  <figcaption>
    <div class="mfig-fig-title">图 6 — 天真的同步写入：等待存储确认导致吞吐量停滞</div>
    <p class="mfig-fig-sub">在每次写入确认前阻塞单一 JS 线程，会让计算无法与 I/O 确认重叠执行。来源：<a href="https://blog.cloudflare.com/sqlite-in-durable-objects/" target="_blank" rel="noopener noreferrer">Cloudflare Blog</a>。</p>
  </figcaption>
</figure>

3. **Durable Objects 的 Output Gates 机制：** 当 DO 调用 `sql.exec("INSERT ...")` 时，JavaScript 会立即继续执行、组装 HTTP/RPC 响应，并接着处理下一个请求（全程不交错）。但与此同时，运行时会在所有对外网络通道（HTTP 响应、`fetch()` 请求、WebSocket 帧）前设置一道 **Output Gate（输出闸门）**——它会暂时扣留对外响应，直到底层 **Storage Relay Service（SRS）** 确认写入已安全持久化为止。

<figure class="mfig-fig">
  <img src="/images/cloudflare-durable-objects/fig06-do-arch-5.avif" alt="Durable Objects 搭配 Output Gates 处理多个写入请求的示意图，将响应组装与存储确认重叠以降低延迟" width="732" height="734" loading="lazy" />
  <figcaption>
    <div class="mfig-fig-title">图 7 — 搭配 Output Gates 的 Durable Objects：零交错且更低延迟</div>
    <p class="mfig-fig-sub">每个请求无交错地执行完毕，同时 Output Gates 缓冲对外响应直到 SRS 确认数据持久化。来源：<a href="https://blog.cloudflare.com/sqlite-in-durable-objects/" target="_blank" rel="noopener noreferrer">Cloudflare Blog</a>。</p>
  </figcaption>
</figure>

万一写入最终失败，Output Gate 会直接丢弃已组装的成功响应、改回传错误给调用端，并重启该 Durable Object——确保**任何外部客户端永远不可能看到未持久化的写入结果**。

### 底层引擎：Storage Relay Service（SRS）

SRS 如何在不等待缓慢对象存储上传的前提下，于毫秒级内确认数据持久性？

- **WAL 批量上传至对象存储：** SRS 通过自定义 VFS 拦截 SQLite 的 Write-Ahead Log（WAL），每 **10 秒或累积达 16 MB**（以先到者为准）便将变更批量上传至类 R2 的对象存储；当累积日志超过数据库本身大小时，SRS 会上传完整快照，确保重建数据库时最多只需下载 2 倍数据库大小的数据。
- **跨 5 座数据中心的同步中继（Follower Quorum）：** 每次 SQLite 提交事务时，SRS 会立即将 WAL 变更日志转发给位于**不同物理数据中心的 5 台 Follower 机器**。只要其中**至少 3 台 Follower** 确认已写入本地磁盘缓冲区，写入即视为确认并开启 Output Gate。若主机在 10 秒批处理窗口内宕机，存活的 Follower 会负责将尚未上传的 WAL 送入对象存储；此外，只要能联系到 5 台中的 3 台 Follower 并下令停止为失联主机确认写入，系统就能安全隔离旧实例并启动新实例接手。

---

## 4. 架构比较矩阵：Actor 路由、Output Gates 与计费模型

下方的架构比较矩阵同时展开四种核心执行与计费模式，直接对比传统远程数据库的网络跳数，以及 Durable Objects 的同线程 SQLite、Input/Output Gates 与 WebSocket 休眠机制。

<section class="cdo-matrix" aria-label="Durable Objects 架构比较矩阵">
<div class="cdo-matrix-header">
<div>
<p class="cdo-matrix-eyebrow">Architecture Matrix // 4 Core Modes</p>
<h3 class="cdo-matrix-title">远程数据库 vs. 同线程 SQLite、Output Gates 与 WebSocket 休眠</h3>
</div>
<p class="cdo-matrix-subtitle">延迟、网络跳数、一致性保证与计费模型并排对照</p>
</div>
<div class="cdo-matrix-grid">
<article class="cdo-matrix-card">
<div class="cdo-matrix-card-head">
<p class="cdo-matrix-mode">01 / Traditional App + Remote DB</p>
<h4 class="cdo-matrix-card-title">无状态 Worker + 远程数据库</h4>
<div class="cdo-matrix-badges">
<span class="cdo-matrix-badge"><span class="cdo-matrix-badge-label">跳数</span> 2+ TCP/TLS</span>
<span class="cdo-matrix-badge"><span class="cdo-matrix-badge-label">延迟</span> ~8–45 ms</span>
<span class="cdo-matrix-badge"><span class="cdo-matrix-badge-label">计费</span> 请求 + 远程 DB</span>
</div>
</div>
<p class="cdo-matrix-summary">每次读写都必须跨越网络连往集中式数据库或连接池。并发异步处理器容易出现读写交错（Async Interleave）风险，且高流量下易发生连接池争用。</p>
<div class="cdo-matrix-api"><span class="cdo-matrix-api-label">调用模式</span><code>await db.query('UPDATE accounts SET ...')</code></div>
</article>
<article class="cdo-matrix-card">
<div class="cdo-matrix-card-head">
<p class="cdo-matrix-mode">02 / Durable Object (In-Thread SQLite)</p>
<h4 class="cdo-matrix-card-title">零网络跳数同线程 SQLite</h4>
<div class="cdo-matrix-badges">
<span class="cdo-matrix-badge"><span class="cdo-matrix-badge-label">跳数</span> 0（同线程）</span>
<span class="cdo-matrix-badge"><span class="cdo-matrix-badge-label">延迟</span> ~0.02 ms</span>
<span class="cdo-matrix-badge"><span class="cdo-matrix-badge-label">计费</span> 活跃 CPU + 行数</span>
</div>
</div>
<p class="cdo-matrix-summary">SQLite 与 JS 隔离区运行于同一条操作系统线程，直读 L5 缓存与本地 SSD。同步、零 <code>await</code> 的 API 彻底消除网络往返延迟与事务中途交错。</p>
<div class="cdo-matrix-api"><span class="cdo-matrix-api-label">API 调用</span><code>this.ctx.storage.sql.exec('UPDATE accounts SET ...')</code></div>
</article>
<article class="cdo-matrix-card">
<div class="cdo-matrix-card-head">
<p class="cdo-matrix-mode">03 / Single-Writer Actor + Output Gate</p>
<h4 class="cdo-matrix-card-title">全局单一写入者与持久性闸门</h4>
<div class="cdo-matrix-badges">
<span class="cdo-matrix-badge"><span class="cdo-matrix-badge-label">路由</span> TPE/NRT/SJC/FRA &rarr; 1</span>
<span class="cdo-matrix-badge"><span class="cdo-matrix-badge-label">排序</span> Input Gate A&rarr;B&rarr;C</span>
<span class="cdo-matrix-badge"><span class="cdo-matrix-badge-label">仲裁</span> WAL + 5 Follower</span>
</div>
</div>
<p class="cdo-matrix-summary"><code>idFromName()</code> 将全球节点（<code>TPE</code>、<code>NRT</code>、<code>SJC</code>、<code>FRA</code>）导向唯一权威 Actor；Input Gate 将重叠请求序列化为 <code>A&rarr;B&rarr;C</code>；Output Gate 则扣留响应直到 WAL 与 5 台 Follower 仲裁确认持久写入。</p>
<div class="cdo-matrix-api"><span class="cdo-matrix-api-label">API 调用</span><code>env.ROOM.get(env.ROOM.idFromName('room-42'))</code></div>
</article>
<article class="cdo-matrix-card">
<div class="cdo-matrix-card-head">
<p class="cdo-matrix-mode">04 / WebSocket Hibernation</p>
<h4 class="cdo-matrix-card-title">闲置零计费 WebSocket 休眠</h4>
<div class="cdo-matrix-badges">
<span class="cdo-matrix-badge"><span class="cdo-matrix-badge-label">闲置</span> 0 GB-s</span>
<span class="cdo-matrix-badge"><span class="cdo-matrix-badge-label">活跃</span> 128 MB 墙上时间</span>
<span class="cdo-matrix-badge"><span class="cdo-matrix-badge-label">计费比</span> 20:1 WS 消息</span>
</div>
</div>
<p class="cdo-matrix-summary">闲置时释放 JS 内存并由运行时托管连接，Duration 计费降为 <code>0 GB-s</code>（相较于 <code>128 MB</code> 常驻墙上时间），传入 WS 消息享 <code>20:1</code> 计费折扣，状态则通过 <code>serializeAttachment()</code> 与 SQLite 保存。</p>
<div class="cdo-matrix-api"><span class="cdo-matrix-api-label">API 调用</span><code>this.ctx.acceptWebSocket(ws); ws.serializeAttachment(meta)</code></div>
</article>
</div>
</section>

---

## 5. WebSocket 休眠、Alarms 与 30 天时间点恢复（PITR）

Durable Objects 除了存储引擎之外，还提供三项专为长生命周期有状态负载设计的核心原语：

- **WebSocket Hibernation（`ctx.acceptWebSocket()`）：** 若使用标准 `ws.accept()`，即使没有任何消息往来，Durable Object 仍会常驻内存并持续产生计算时长费用。改用 `this.ctx.acceptWebSocket(ws)` 后，闲置的 WebSocket 连接将交由 Workers 运行时托管：当没有消息或 I/O 处理时，DO 会自动**休眠（Hibernation）**（释放 JS 内存但维持 TCP 连接开启），期间**计算时长费用为零**，直到 `webSocketMessage()` 或 `webSocketClose()` 事件将其唤醒。搭配 `ctx.setWebSocketAutoResponse()` 还可实现零计费的心跳自动回复。
- **Alarms API（`ctx.storage.setAlarm()`）：** 每个 DO 皆可排程一个持久化的未来唤醒任务（`alarm()` 处理器每次最长可执行 15 分钟墙上时间）。即使对象被内存回收或重启，Alarm 依然可靠触发，适合延迟重试、会话过期清理或定期压缩。每次调用 `setAlarm()` 计为 1 条行写入。
- **30 天时间点恢复（PITR）：** 由于 SRS 本身就会将 WAL 批次与快照保存于对象存储中，只需将旧日志的删除标记延后 **30 天**，所有 SQLite-backed DO 便默认免费具备按需 PITR 能力——无需事先启用，若误执行错误的 Migration 或破坏数据，可将任一对象还原至过去 30 天内的任意时间点。

---

## 6. SQLite-Backed Durable Objects 定价与资源限制

Workers Free 方案仅支持 **SQLite-backed Durable Objects**（需在 `wrangler.toml` 以 `new_sqlite_classes` 声明），Cloudflare 也建议所有付费方案的新建 DO 类一律采用 SQLite 后端。计算时长固定按每个活跃（未休眠）对象分配 **128 MB** 内存计算（不论实际用量），而传入的 WebSocket 消息享有 **20:1 计费折算**（100 条传入消息仅计为 5 次请求，传出消息免费）。

| 计费与限制维度 | Workers Free 方案 | Workers Paid 方案（$5/月基本费） |
| :--- | :--- | :--- |
| **请求数（HTTP / RPC / Alarm / WS）** | 100,000 次 / 天 | 每月含 100 万次，超出每百万 $0.15（WS 消息 20:1） |
| **计算时长（固定按 128 MB 计算）** | 13,000 GB-s / 天 | 每月含 400,000 GB-s，超出每百万 GB-s $12.50 |
| **SQLite 读取行数（Rows Read）** | 500 万行 / 天 | 每月含 250 亿行，超出每百万行 $0.001 |
| **SQLite 写入行数（Rows Written）** | 100,000 行 / 天 | 每月含 5,000 万行，超出每百万行 $1.00 |
| **SQL 存储空间** | 账号总计 5 GB（单对象 1 GB） | 每月含 5 GB-month，超出每 GB-month $0.20（单对象上限 10 GB） |
| **DO 类上限 / 单次请求 CPU 时间** | 100 个类 / 默认 30 秒 | 500 个类 / 默认 30 秒（`cpu_ms` 最高可调至 5 分钟） |

从 Cloudflare 官方计费示例可见 **WebSocket Hibernation** 的威力：100 个 DO 各维持 100 条连接、每分钟每条连接发送 1 条消息（每次处理 10 ms），启用 Hibernation 每月总计仅 **USD 20.65**；若未启用休眠而让对象每天保持活跃 8 小时，费用则高达 **USD 142.95**。

---

## 7. Durable Objects 如何驱动 Cloudflare Artifacts 等高阶平台

Durable Objects 不仅是开发者可用的基础组件，更是 Cloudflare 自家高阶有状态平台的底层引擎，包括 **D1**（本身即构建于 SQLite-in-DO 与 SRS 之上）以及专为 AI Agent 与自动化工作流打造的按需 Git 托管服务 **Cloudflare Artifacts**：

- **每个仓库即一个逻辑实例：** 如同 `idFromName()` 将聊天室或文档映射到全球单一 Actor，Artifacts 将每个 `namespace + repo` 地址映射为可从任何区域路由的独立逻辑实例，拥有专属的 Git 历史、Refs、细粒度 `read`/`write` 令牌与生命周期。
- **相同的 SRS 持久性架构：** 在底层，Artifacts 会将仓库状态同步复制到多个数据中心，并以异步方式将快照写入对象存储——这正是 Durable Objects 与 Storage Relay Service 所确立的持久化模式。
- **支持大规模 AI Agent 零协调并发：** 当数千个 AI Agent 同时创建分支、Fork 仓库或记录中间状态检查点时，每个仓库都作为独立的单一写入者运行，完全不会在集中式数据库锁上产生争用。

---

## 总结

Cloudflare Durable Objects 解决了边缘计算中最棘手的问题——**如何在不牺牲全球低延迟与强一致性的前提下安放可变状态**。通过 `idFromName()` 单一写入者 Actor、同线程同步 `ctx.storage.sql.exec()`、由 5 节点 SRS 复制支撑的 Output Gates、WebSocket 休眠与 30 天 PITR，开发者得以用本地内嵌 SQLite 的开发体验，获得跨数据中心级别的分布式系统可靠性。

<p class="mfig-source-note"><span class="mfig-source-label">原始参考来源与延伸阅读</span> <a href="https://www.cloudflare.com/zh-tw/products/durable-objects/" target="_blank" rel="noopener noreferrer">Cloudflare Durable Objects Product (繁體中文)</a> · <a href="https://developers.cloudflare.com/durable-objects/" target="_blank" rel="noopener noreferrer">Cloudflare Durable Objects Documentation</a> · <a href="https://blog.cloudflare.com/sqlite-in-durable-objects/" target="_blank" rel="noopener noreferrer">Zero-latency SQLite storage in every Durable Object</a> · <a href="https://developers.cloudflare.com/durable-objects/platform/pricing/" target="_blank" rel="noopener noreferrer">Durable Objects Pricing</a> · <a href="https://developers.cloudflare.com/durable-objects/platform/limits/" target="_blank" rel="noopener noreferrer">Durable Objects Limits</a> · <a href="https://developers.cloudflare.com/artifacts/concepts/how-artifacts-works/" target="_blank" rel="noopener noreferrer">How Cloudflare Artifacts Works</a></p>
