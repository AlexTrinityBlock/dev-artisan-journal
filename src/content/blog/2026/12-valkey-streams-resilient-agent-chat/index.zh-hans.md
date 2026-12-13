---
title: "Agent 怎么停了？"
description: "解析如何结合 Valkey Stream（XADD、XRANGE、XREAD BLOCK、EXPIRE）、完成一个 Round 才写入数据库的持久层设计、后端 15 秒心跳、前端 45 秒看门狗重连机制，以及图片显示与后端文件加载的异步非阻塞处理，打造不中断、不漏字、不重复的 AI Agent 对话流。"
pubDate: 2026-12-09T15:04:45+01:00
category: "Engineering"
tags: ["AI Agents", "Valkey", "SSE", "Streaming", "System Architecture", "Resilience", "TypeScript", "Distributed Systems"]
keywords: ["Valkey Streams", "AI Agent 断线重连", "SSE 流式稳定性", "XADD XRANGE XREAD BLOCK", "心跳与看门狗重连", "Round 完成写库设计", "非阻塞异步加载", "AI 工程师", "分布式系统架构", "实时流式系统"]
featured: false
author: "Alex.Hsiao"
readTime: "11 min read"
cardImage: "./cover.webp"
cardImageAlt: "防止 AI Agent Chat 中断与无缝重连架构封面，结合 Valkey 官方标志与 tsti:run:{run_id}、seq + after_seq=N、15s ping 与 45s watchdog、Round 完成写库设计"
---

与普通的单轮问答不同，AI Agent 对话一次往往会持续数十秒甚至数分钟：模型需要先思考推理、调用外部工具、等待沙箱或数据库返回，再分多段生成最终回复。如果把 Agent 的执行生命周期直接绑定在浏览器发起的那条 HTTP SSE 连接上，只要遇到移动网络切换、反向代理超时、笔记本合盖休眠，或者后端 Pod 滚动发布，前端就会在毫无报错的情况下“静默卡死”。要彻底解决这一问题，核心在于把**执行（Execution）**、**事件缓冲（Event Buffer）**、**连接传输（Streaming Transport）**与**持久化（Durability）**解耦：让 Agent 在后台独立完成整个 Round，将面向浏览器的 SSE 事件按单调递增序号写入 Valkey Stream，并在前后端同时建立心跳与看门狗重连闭环。

<p class="mfig-source-note"><span class="mfig-source-label">技术规范与官方文档</span> <a href="https://valkey.io/" target="_blank" rel="noopener noreferrer">Valkey</a> · <a href="https://valkey.io/topics/streams-intro/" target="_blank" rel="noopener noreferrer">Valkey Documentation · Streams</a> · <a href="https://valkey.io/commands/xadd/" target="_blank" rel="noopener noreferrer">Valkey Command · XADD</a> · <a href="https://valkey.io/commands/xrange/" target="_blank" rel="noopener noreferrer">Valkey Command · XRANGE</a> · <a href="https://valkey.io/commands/xread/" target="_blank" rel="noopener noreferrer">Valkey Command · XREAD</a> · <a href="https://valkey.io/commands/expire/" target="_blank" rel="noopener noreferrer">Valkey Command · EXPIRE</a> · <a href="https://html.spec.whatwg.org/multipage/server-sent-events.html" target="_blank" rel="noopener noreferrer">WHATWG HTML Standard: Server-Sent Events</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events" target="_blank" rel="noopener noreferrer">MDN: Server-sent events</a></p>

<figure class="mfig">
<img src="/images/valkey-streams-resilient-agent-chat/fig01-valkey-streams-banner.avif" alt="Valkey Streams 驱动的防中断 AI Agent Chat 架构主视觉横幅，展示 Valkey 官方标志与高可用流式重连核心机制" width="1200" height="500" loading="eager" />
<figcaption>FIG 01 // 基于 Valkey Streams 的高可用 AI Agent 流式对话架构：通过单调序号 seq、after_seq=N 断点续传、15 秒服务端心跳与 45 秒前端看门狗定时器实现无缝重连。</figcaption>
</figure>

## 为什么 AI Agent Chat 总是静默中断？

在实际生产环境中，传统的“单条 HTTP 长连接直推 SSE”之所以频频失灵，往往不是因为代码抛出异常，而是源于以下四类**静默失败模式**：

1. **半开连接（Half-Open TCP Connection）**：当用户在地铁切换基站、Wi-Fi 闪断或 NAT 映射表过期时，浏览器端可能收不到任何 TCP `FIN` 或 `RST` 包。此时 `fetch` 的 `ReadableStream.read()` 会无限期挂起——既不产出新字节，也不触发 `catch`，界面上的加载光标永远停在原地。
2. **LLM 静默推理或工具长耗时停顿**：在多步工具调用或深度推理阶段，模型可能连续 20～60 秒没有任何文本 Token 输出。如果没有应用层心跳包保活，中间的 Nginx、Cloudflare、ALB 或企业防火墙会判定连接空闲并直接掐断。
3. **执行生命周期与 HTTP 请求强耦合**：如果后端在 SSE 处理函数里直接运行 Agent 循环，一旦客户端断连或触发 `AbortSignal`，整个 Agent 任务就会被连带取消，已经消耗的 Token 与工具副作用半途而废。
4. **多实例无状态 API 池的路由漂移**：在 Kubernetes 或多容器部署下，用户断线重连时的请求几乎不可能精准打回原先那台 Pod。如果流式状态只保存在单机内存中，新 Pod 根本无从得知这轮对话进行到哪一步。

> **场景示例：** 通勤搭地铁时，手机在进站瞬间从 Wi-Fi 切换到 5G，而 Agent 正在后台执行一个耗时 30 秒的 SQL 查询工具。若没有应用层心跳与断点续传机制，手机端已经变成半开连接，浏览器既不报错也不继续渲染；30 秒后 SQL 跑完、Agent 生成了最终报表，用户屏幕上却始终停在“思考中”的转圈动画。

## 四角色解耦架构拓扑

为了消除单点状态耦合，整个流式对话系统被拆分为四个职责清晰的角色，使任意 API 实例都能无缝接管任意一次重连请求：

<figure class="mfig">
<img src="/images/valkey-streams-resilient-agent-chat/fig02-resilient-chat-architecture.zh-hans.svg" alt="四角色解耦架构图：浏览器前端客户端、无状态 API 实例池、Valkey Stream 可抛弃缓存与 Round 完成写入的持久数据库" width="960" height="540" loading="lazy" />
<figcaption>FIG 02 // 四角色解耦架构（4-Role Topology）：实线代表主路径流式传输（POST /runs 与 GET /runs/{id}/stream?after_seq=N），虚线代表 Round 完成写库与 404/410 过期降级回退。</figcaption>
</figure>

1. **浏览器前端（Client）**：通过 `POST /runs` 发起一轮任务并立即拿到 `run_id`，随后连接 `GET /runs/{id}/stream?after_seq=N`。前端维护 `lastSeq` 用于事件去重、45 秒看门狗定时器（`AbortController("idle")`），并监听 `online` 与 `visibilitychange` 事件，在网络恢复或切回标签页时主动触发退避加抖动重连。
2. **无状态计算池（Stateless API Pool）**：所有 API Pod 均可独立处理鉴权与身份模拟（Impersonation）校验。其中 **Run Executor Worker** 在后台独立执行 Agent 循环，不受客户端连接断开影响，为每个面向浏览器的事件分配单调递增序号 `seq`，并按固定间隔发出 `: ping` 心跳；**Stream Reader（SSE）** 则负责从 Valkey Stream 追平历史消息并继续阻塞读取实时增量，可在任意 Pod 上运行。
3. **可抛弃缓存层（Valkey Stream · Disposable Cache）**：以 `tsti:run:{run_id}` 为键保存当前正在运行或刚结束不久的流式事件缓冲，通过 `XADD MAXLEN ~` 限制单次 Run 的内存上限，并在任务结束事件 `run_end` 后设置 `EXPIRE 600s` 自动过期清理。
4. **持久存储层（Database · Round Store）**：只在**整个 Round 完成**时执行一次原子写入，作为对话历史的唯一真实数据源（Source of Truth）；当 Valkey 中的 Stream 因超过 10 分钟 TTL 或内存淘汰返回 `404` / `410` 时，前端回退读取数据库记录。

> **场景示例：** 用户在回答生成到一半时不小心按下了刷新页面（F5）。浏览器重新加载后向负载均衡发起重连请求，请求被路由到 **Pod B**；与此同时，原先承接任务的 **Pod A** 仍在后台稳稳跑完整个 Agent 回合，并把后续事件持续写入 Valkey Stream。Pod B 只需从 Valkey 读取进度并接管推送，用户完全感知不到切换过程。

## 完成一个 Round 才写库 + Valkey 作为可抛弃缓存

流式场景下最常见的架构陷阱，是每收到一个 LLM Token 就去更新一次数据库记录，或是把原始调试日志一股脑塞进消息队列。前者会造成严重的**逐 Token 写放大（Per-Token DB Write Amplification）**，后者则会迅速撑爆缓存内存。

<figure class="mfig">
<img src="/images/valkey-streams-resilient-agent-chat/fig04-round-persistence-fallback.zh-hans.svg" alt="Round 完成写库与 Valkey 可抛弃缓存降级路径对比图：Panel A 为写入路径，Panel B 为读取与 404/410 回退路径" width="960" height="400" loading="lazy" />
<figcaption>FIG 04 // Round 完成持久化与可抛弃缓存降级（Round-Complete Persistence &amp; Fallback）：Token 增量先在 Valkey Stream 中缓冲，每个 Round 仅在结束时写入一次数据库；Stream 过期（404/410）时回退读库，仅损失逐字打字机效果，绝不丢失正文内容。</figcaption>
</figure>

这一设计遵循三条核心原则：

- **写入路径（Write Path）：一个 Round 只写一次数据库**：在 Agent 运行期间，高频产出的 Token 增量（Delta）只通过 `XADD` 写入 Valkey Stream。只有当整个 Round 完成（产出最终回复与完整的消息条目）时，后端才向关系型或文档数据库提交一次事务。这彻底消除了逐字 `UPDATE` 带来的锁竞争与磁盘 I/O 压力。
- **Stream 中只放“面向浏览器的 SSE 事件”，绝不放原始日志**：`tsti:run:{run_id}` 是面向前端渲染的传输缓冲，只存储诸如 `message_delta`、`tool_call`、`tool_result`、`run_end` 等 UI 所需事件；Prompt 原文、模型内部调试信息或冗余的后端堆栈日志一律留在服务端日志系统，不进入 Valkey Stream。
- **Valkey 是严格意义上的“可抛弃缓存（Disposable Cache）”**：一旦某个 Stream 超过 10 分钟 TTL 自动过期，或因节点重启、内存淘汰而丢失，前端在请求重连时会收到 `404` 或 `410` 状态码。此时客户端只需自动降级拉取该对话的数据库历史接口即可——**唯一损失的只是实时的逐字打字机效果（Typewriter Animation），核心对话内容零丢失**。

> **场景示例：** 一个输出 2,000 个 token 的代码生成 Round，只在最后结束时向 PostgreSQL 写入 1 条完整记录，而不是执行 2,000 次 `UPDATE`。20 分钟后，Valkey 中对应的 Stream 因 TTL 到期被自动清理；此时用户重新打开这段历史对话，前端收到 `404`/`410` 后自动回退到数据库接口，依然能完整读取全部代码回答，只是不再重放逐字打字机动画。

## Valkey Stream 核心命令实战：`tsti:run:{run_id}`

相比传统 Pub/Sub（发后即忘、断线期间消息永久丢失），[Valkey Streams](https://valkey.io/topics/streams-intro/) 原生具备持久化时间线、范围回溯（`XRANGE`）和阻塞消费（`XREAD BLOCK`）能力，非常适合承载可断点续传的 SSE 事件流。下面以键名 `tsti:run:{run_id}` 为例，逐一拆解四个关键命令的完整语法与核心符号：

### 1. `XADD`：写入有序事件并控制容量上限

完整语法：

```text
XADD key [NOMKSTREAM] [<MAXLEN | MINID> [= | ~] threshold [LIMIT count]] <* | id> field value [field value ...]
```

Executor 每生成一个面向浏览器的 SSE 事件，就分配一个应用层单调递增序号 `seq`（`1, 2, 3, ...`），连同 JSON 载荷一起写入 Stream：

```text
XADD tsti:run:run_9f8a7b MAXLEN ~ 10000 * seq "1" event "message_delta" data "{\"text\":\"你好，\"}"
XADD tsti:run:run_9f8a7b MAXLEN ~ 10000 * seq "2" event "message_delta" data "{\"text\":\"正在查询\"}"
XADD tsti:run:run_9f8a7b MAXLEN ~ 10000 * seq "3" event "tool_call"     data "{\"name\":\"search_docs\"}"
```

各参数与特殊符号的含义如下：

- **`<* | id>` 与两段式 Stream ID**：传入 `*` 时，Valkey 自动生成 `<毫秒时间戳>-<序列号>` 两段式 ID（例如 `1733750400000-0`）；同一毫秒内连续写入多条事件时，序列号会自动递增为 `0, 1, 2...`，天然保证全局严格有序。此外也支持 `<ms>-*`（指定毫秒时间戳、由服务端自动补全序列号）或显式指定完整 `<ms>-<seq>`（新 ID 必须严格大于当前 Stream 末尾 ID）。
- **`NOMKSTREAM`**：仅当 `key` 已存在时才追加写入，不会自动创建新 Stream；适合在迟到事件到达时避免把已过期清理的键重新“复活”。
- **`MAXLEN =` vs `MAXLEN ~`**：两者都用于限制 Stream 最大长度，防止极端长会话撑爆内存。`=` 表示**精确修剪**，每次写入都会把条数严格裁剪到阈值，可能触发 Radix Tree 宏节点（macro-node）拆分，开销较高；`~` 表示**近似修剪**，Valkey 只会在整个 Radix Tree 宏节点都超出范围时才整块回收，实现 **O(1) 均摊高性能**（代价是实际条数可能短暂略高于 `10000`，通常多出几十条）。
- **`MINID` 与 `LIMIT count`**：除了按条数 `MAXLEN` 修剪，也可用 `MINID` 按最小 ID 淘汰过旧事件；配合 `~` 使用 `LIMIT count` 时，可限制单次 `XADD` 最多驱逐的条目数，避免一次性清理过多数据引发延迟毛刺。
- **`field value [field value ...]`**：以成对的字段与值写入条目，并严格保留字段的插入顺序（本架构中固定写入 `seq`、`event`、`data` 三个字段）。

### 2. `XRANGE`：断线重连时的零遗漏历史追平

完整语法（若需逆序扫描，则使用 `XREVRANGE key end start [COUNT count]`）：

```text
XRANGE key start end [COUNT count]
```

当客户端带着 `after_seq=N` 重连时，新接入的任意 API Pod 首先需要把 `seq > N` 的积压事件全部补发给浏览器：

```text
XRANGE tsti:run:run_9f8a7b - +
```

在服务端内存中跳过所有 `Number(fields.seq) <= afterSeq` 的条目，将其余历史事件按 SSE 格式立即推送给客户端，并记录最后一条推送的 Stream Entry ID（记作 `cursorId`）。这条命令里最关键的两个符号是 **`-`** 和 **`+`**：

- **`-` 是什么**：代表 Stream 中**最小可能的 ID**（等价于 `0-0`，即从第一条记录开始）。
- **`+` 是什么**：代表 Stream 中**最大可能的 ID**（等价于 `18446744073709551615-18446744073709551615`，即 64 位无符号整数上限的毫秒与序列号，也就是读到当前最后一条）。
- **合起来的含义**：`XRANGE tsti:run:run_9f8a7b - +` 通俗讲就是**“把这条 Stream 从头到尾现有的全部数据一次性读出来”**。

进阶用法与边界规则：

- **默认闭区间 vs 开区间前缀 `(`**：`XRANGE` 默认是闭区间 `[start, end]`（包含两端边界本身）。如果已知游标 `lastStreamId`，想从下一条开始续传而不重复读取边界，可以在 ID 前加上开区间前缀 **`(`**，例如 `XRANGE tsti:run:run_9f8a7b (1733750000000-0 +`。
- **只写毫秒时的自动补全**：如果省略 `-<seq>` 只写毫秒时间戳，Valkey 会为 `start` 自动补全 `-0`，为 `end` 自动补全 `-18446744073709551615`（例如 `XRANGE key 1733750000000 1733750001000` 会覆盖这两毫秒之间的所有事件）。
- **`COUNT count` 限流分页**：对于超长会话，可搭配 `COUNT 500` 分批拉取，每批用上一批最后一条 ID 拼接 `(` 作为下一轮的 `start`，实现零重复、零遗漏的游标分页。

### 3. `XREAD` 与 `XREAD BLOCK`：低延迟实时尾随推送

完整语法：

```text
XREAD [COUNT count] [BLOCK milliseconds] STREAMS key [key ...] ID [ID ...]
```

历史积压追平后，如果任务尚未结束（未遇到 `run_end`），API Pod 就地转入 `XREAD BLOCK` 模式，紧跟 `cursorId` 等待新事件到达：

```text
XREAD COUNT 100 BLOCK 15000 STREAMS tsti:run:run_9f8a7b 1733750400000-0
```

关键参数、位置规则与三种 `ID` 写法：

- **`BLOCK 15000` 与心跳配合（为何不用 `BLOCK 0`）**：`BLOCK 15000` 表示无新数据时最多阻塞 15,000 毫秒（15 秒）。15 秒内只要有新事件写入，`XREAD` 立即返回，服务端推进 `cursorId` 并推送 SSE `id: <seq>` 与 `data: ...`；若 15 秒超时仍无新数据（例如模型正在深度思考或工具正在执行），`XREAD` 返回空值（`nil`），服务端立刻向客户端写入一行 SSE 注释心跳 `: ping\n\n`，随后继续下一轮 `XREAD BLOCK 15000`。**切勿设为 `BLOCK 0`（无限期阻塞）**：这会导致空闲期间无法按时发出 `: ping` 心跳（浏览器、Nginx 或 CDN 会误判为死连接而掐断），且在客户端断开或 Pod 优雅下线时长时间挂死服务端连接。
- **`COUNT` 与 `STREAMS` 的必填位置**：`COUNT 100` 限制单次唤醒最多读取 100 条，防止突发性积压导致单次响应过大；`STREAMS` 关键字必须位于所有选项之后、`key` 列表之前，且前面列出了几个 `key`，后面就必须按相同顺序提供对应数量的 `ID`。
- **严格“大于”语义**：与 `XRANGE` 默认闭区间不同，`XREAD` 天生只返回 ID **严格大于**传入 `ID` 的新条目（不会重复返回 `ID` 本身，因此无需额外加 `(`）。
- **三种常用 `ID` 写法**：
  1. **具体 ID（如 `1733750400000-0`）**：接续 `XRANGE` 读到的最后一条 `cursorId`，精确拉取之后到达的新事件（本架构循环中的标准用法）。
  2. **`0-0`**：从该 Stream 的开头读起（返回所有 ID 大于 `0-0` 的已有数据）。
  3. **`$`**：仅等待**“本次 `XREAD` 阻塞开始之后才新写入”**的事件，直接跳过此前已存在的历史数据。**注意：`$` 只能用于第一次调用**；在循环体中必须把 `$` 替换为上一轮返回的真实末尾 ID，否则每次重新进入循环都传 `$` 会漏掉两次调用间隙写入的事件。

### 4. `EXPIRE`：任务结束后设置 10 分钟 TTL

完整语法：

```text
EXPIRE key seconds [NX | [XX] [GT | LT]]
```

当 Executor 写入最终的 `run_end` 事件后，立即为该 Stream 键设置 `600` 秒（10 分钟）的过期时间：

```text
XADD tsti:run:run_9f8a7b MAXLEN ~ 10000 * seq "42" event "run_end" data "{\"status\":\"completed\"}"
EXPIRE tsti:run:run_9f8a7b 600 NX
```

各标志与设计考量如下：

- **四个条件标志 `NX / XX / GT / LT`**：
  - `NX`：仅当键**尚未设置**过期时间时才写入 TTL（避免重复调用覆盖已有倒计时）。
  - `XX`：仅当键**已经设置**过过期时间时才更新 TTL。
  - `GT`：仅当新 TTL **大于**当前剩余 TTL 时才更新（无过期时间的永久键视为无限大，因此 `GT` 不会对其生效）。
  - `LT`：仅当新 TTL **小于**当前剩余 TTL 时才更新（对永久键同样生效，常用于缩短生命周期）。
- **`XADD` 不会重置 TTL**：向已设置过期的 Stream 继续执行 `XADD` 只会追加条目，不会自动延长或清除该键的过期时间。
- **为何在 Run 进行中不设 TTL，直到 `done` 才执行 `EXPIRE ... 600 NX`**：复杂的 Agent 任务可能连续运行数分钟甚至十几分钟。如果在任务启动时就预设短 TTL，长任务尚未执行完，Stream 就可能在中途过期消失；而等到最终 `run_end` 写入后再执行 `EXPIRE ... 600 NX`，既能确保长任务运行期间实时事件流绝对不会半途丢失，又能在任务结束 10 分钟后自动释放 Valkey 内存——这 10 分钟窗口足以覆盖合盖休眠、地铁出站恢复信号等绝大多数短时重连场景，超时后则由客户端优雅降级读取数据库持久化记录。

> **场景示例：** 实际追踪流键 `tsti:run:8842` 从 `seq=1..45` 的完整生命周期——用户在 `seq=30` 时因网络波动断线，此时后端 Executor 仍在继续产出事件并写入到 `seq=42`。浏览器重连时携带 `after_seq=30` 发起请求，服务端先通过 `XRANGE` 一次性补齐 `31..42`，随后无缝切入 `XREAD BLOCK`，接上实时吐出的 `43..45` 直到任务结束。

## 无状态 `GET /agent/runs/{id}/stream?after_seq=N` 服务端四步流转

任意一台 API 实例收到 `GET /agent/runs/{id}/stream` 请求时，既支持显式查询参数 `?after_seq=N`，也兼容浏览器/代理标准请求头 `Last-Event-ID`（取两者中的较大值作为断点基准 `afterSeq`）。整条无状态服务端处理流程严格分为四步：

1. **鉴权与身份模拟目标校验（Auth & Impersonation Target Check）**：首先验证调用方的会话令牌或权限上下文；如果当前处于管理员或客服**身份模拟（Impersonation）**模式，必须同时校验调用方权限以及 `target_account` 对该 `run_id` 的归属权，防止越权订阅他人的对话流。接着检查 `tsti:run:{run_id}` 是否存在：若键不存在且数据库显示该 Run 已完成，直接返回 `410 Gone`（或 `404 Not Found`），引导前端回退读库。
2. **历史追平（`XRANGE` Catch-Up）**：设置 `Content-Type: text/event-stream`、`Cache-Control: no-cache, no-transform` 与 `X-Accel-Buffering: no`（关闭 Nginx 缓冲），执行 `XRANGE` 过滤出 `seq > afterSeq` 的所有事件并即时刷出；若追平过程中已经读到 `run_end`，直接跳至第 4 步。
3. **实时尾随与 15 秒心跳循环（`XREAD BLOCK` Live Tail）**：在客户端连接未断开且任务未结束的循环中，持续执行 `XREAD BLOCK 15000`。每次收到事件即更新 `cursorId` 并输出标准 SSE 帧（附带 `id: ${seq}`）；每次 `BLOCK` 超时无数据时，写入 `: ping\n\n` 刷新代理与浏览器活跃状态。
4. **发送 `done` 并优雅关闭（Emit `done` & Close Cleanly）**：一旦从 Stream 中读到 `run_end`，向前端发送终结事件（如 `event: done`），确保最后一个帧刷新至 TCP 缓冲区后主动关闭响应流，避免客户端误判为异常断线而触发无效重连。

> **场景示例：** 一名支持工程师或管理员通过**身份模拟（Impersonation）**模式排查客户正在运行的 Agent 回合。该重连请求被路由到 **Pod C**，Pod C 首先校验管理员权限以及 `target_account` 对该 `run_id` 的归属权，确认无误后从 Valkey 补齐未读事件并实时尾随，最终在任务结束时发送 `done` 优雅关闭连接。

## 为什么放弃 `EventSource`，改用 `fetch` + `ReadableStream`？

原生的浏览器 `EventSource` API 虽然自带断线重连和 `Last-Event-ID`，但在真实工程中存在三个硬伤：**无法自定义请求头**（例如携带 `Authorization: Bearer ...` 或身份模拟所需的 `X-Impersonate-Account` 头）、**无法精细控制空闲超时**（面对半开 TCP 连接时，`EventSource` 往往要等操作系统 TCP 超时数分钟才会察觉），以及**遇到非 2xx 状态码（如 401/404/410）时缺乏灵活的降级与退避策略**。

因此，前端统一采用 `fetch` + `ReadableStream` 手动解析 SSE 帧，并围绕**45 秒看门狗定时器**构建无缝重连状态机：

> **场景示例（A · 休眠唤醒）：** 笔记本电脑合盖休眠 2 分钟后开盖唤醒，此时 `visibilitychange` 事件在页面恢复可见的瞬间触发，立刻唤醒重连流程，而不必傻傻等待指数退避计时器走完。
>
> **场景示例（B · 异步媒体与大文件加载）：** Agent 输出到一半，先在对话中弹出显示一张图表图片，随后又需要从后端加载一份 15 MB 的报表文件。前端把图片解码与文件下载放到独立的 `async` 异步任务中执行，完全不阻塞主事件循环，让 `reader.read()` 继续顺畅读取后续文本流与心跳包。

<figure class="mfig">
<img src="/images/valkey-streams-resilient-agent-chat/fig03-reconnect-watchdog-sequence.zh-hans.svg" alt="时序图：正常 SSE 推送与 15 秒心跳、半开断线触发 45 秒看门狗中止、以及跨 Pod B 的无状态重连与历史追平" width="960" height="560" loading="lazy" />
<figcaption>FIG 03 // 客户端看门狗与无状态 Pod 故障转移时序：15 秒服务端 : ping 持续重置前端 45 秒看门狗；遇到半开断线时，45 秒超时触发 AbortController("idle")，随后通过退避加抖动与状态预检切换至任意 Pod B 从 after_seq=3 无缝续传。</figcaption>
</figure>

下面是一份完整的、带有详细注释的 TypeScript `follow(runId, onEvent)` 实现骨架，涵盖了 45 秒看门狗、15 秒 `: ping` 续命、`lastSeq` 去重、退避加抖动（Backoff + Jitter）、`online` / `visibilitychange` 触发器以及重连前的状态预检：

```typescript
export interface StreamEvent {
  seq: number;
  event: string;
  data: unknown;
}

export async function follow(
  runId: string,
  onEvent: (ev: StreamEvent) => void,
  signal?: AbortSignal,
): Promise<"completed" | "fallback_db" | "aborted"> {
  let lastSeq = 0;
  let attempt = 0;
  const WATCHDOG_MS = 45_000; // 45s 看门狗：高于后端 15s : ping 的 3 倍容忍窗口

  while (!signal?.aborted) {
    // 1. 重连前状态预检（首次直连可跳过，重连时先确认任务是否已落库或已过期）
    if (attempt > 0) {
      const statusRes = await fetch(`/agent/runs/${runId}`, { signal });
      if (statusRes.status === 404 || statusRes.status === 410) {
        return "fallback_db"; // Stream 已过期或不存在，交由调用方拉取数据库历史
      }
      if (statusRes.ok) {
        const meta = await statusRes.json();
        if (meta.status === "completed" && meta.streamExpired) {
          return "fallback_db";
        }
      }
    }

    const ctrl = new AbortController();
    const onOuterAbort = () => ctrl.abort("outer_abort");
    signal?.addEventListener("abort", onOuterAbort, { once: true });

    // 45s 看门狗定时器：任何有效数据帧或 : ping 注释都会重置该定时器
    let watchdogTimer: ReturnType<typeof setTimeout> | undefined;
    const resetWatchdog = () => {
      if (watchdogTimer) clearTimeout(watchdogTimer);
      watchdogTimer = setTimeout(() => ctrl.abort("idle"), WATCHDOG_MS);
    };

    try {
      resetWatchdog();
      const res = await fetch(
        `/agent/runs/${runId}/stream?after_seq=${lastSeq}`,
        {
          headers: {
            Accept: "text/event-stream",
            ...(lastSeq > 0 ? { "Last-Event-ID": String(lastSeq) } : {}),
          },
          signal: ctrl.signal,
        },
      );

      if (res.status === 404 || res.status === 410) {
        return "fallback_db";
      }
      if (!res.ok || !res.body) {
        throw new Error(`HTTP ${res.status}`);
      }

      // 连接成功建立，重置退避计数
      attempt = 0;
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        // 只要收到任何字节（含 ": ping\n\n"），立即重置 45s 看门狗
        resetWatchdog();
        buffer += decoder.decode(value, { stream: true });

        // 按 SSE 双换行分割完整事件块
        const frames = buffer.split("\n\n");
        buffer = frames.pop() ?? "";

        for (const frame of frames) {
          if (!frame.trim() || frame.startsWith(":")) {
            // ": ping" 仅用于保活与重置看门狗，不向上层派发
            continue;
          }

          let eventName = "message";
          let eventId: number | null = null;
          const dataLines: string[] = [];

          for (const line of frame.split("\n")) {
            if (line.startsWith("event:")) {
              eventName = line.slice(6).trim();
            } else if (line.startsWith("id:")) {
              eventId = Number(line.slice(3).trim());
            } else if (line.startsWith("data:")) {
              dataLines.push(line.slice(5).trim());
            }
          }

          const payload = dataLines.join("\n");
          const parsed = payload ? JSON.parse(payload) : null;
          const seq = eventId ?? parsed?.seq ?? 0;

          // 基于单调序号 lastSeq 进行严格去重，防止重连边界重复渲染
          if (seq > 0 && seq <= lastSeq) continue;
          if (seq > 0) lastSeq = seq;

          // 图片显示与后端文件加载派发到独立 async 任务，绝不阻塞 SSE 读取循环
          if (eventName === "image" || eventName === "file") {
            void hydrateMediaAsync({ seq, event: eventName, data: parsed }, onEvent);
          } else {
            onEvent({ seq, event: eventName, data: parsed });
          }

          if (eventName === "done" || eventName === "run_end") {
            return "completed";
          }
        }
      }
    } catch (err) {
      if (signal?.aborted) return "aborted";
      // 无论是 ctrl.abort("idle") 触发的半开超时，还是网络异常，均进入退避重连
      console.warn("[stream] disconnected, scheduling reconnect:", err);
    } finally {
      if (watchdogTimer) clearTimeout(watchdogTimer);
      signal?.removeEventListener("abort", onOuterAbort);
    }

    // 2. 指数退避加抖动（Backoff + Jitter），同时监听 online 与 visibilitychange 提前唤醒
    attempt += 1;
    const baseMs = Math.min(1000 * 2 ** (attempt - 1), 15_000);
    const jitterMs = Math.floor(Math.random() * 500);
    await waitWithWakeup(baseMs + jitterMs, signal);
  }

  return "aborted";
}

function waitWithWakeup(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const finish = () => {
      clearTimeout(timer);
      window.removeEventListener("online", onWake);
      document.removeEventListener("visibilitychange", onVisible);
      signal?.removeEventListener("abort", finish);
      resolve();
    };
    const onWake = () => finish();
    const onVisible = () => {
      if (document.visibilityState === "visible") finish();
    };

    const timer = setTimeout(finish, ms);
    window.addEventListener("online", onWake, { once: true });
    document.addEventListener("visibilitychange", onVisible);
    signal?.addEventListener("abort", finish, { once: true });
  });
}

async function hydrateMediaAsync(
  ev: StreamEvent,
  onEvent: (ev: StreamEvent) => void,
): Promise<void> {
  // 1. 先派发占位状态，让 UI 立即渲染加载骨架屏，不阻塞后续 SSE 帧
  onEvent({ ...ev, data: { ...(ev.data as object), status: "loading" } });

  try {
    const payload = ev.data as { url: string; kind: "image" | "file" };
    if (payload.kind === "image") {
      // 后台预加载并异步解码图片（img.decode() 避免主线程瞬时卡顿）
      const img = new Image();
      img.src = payload.url;
      await img.decode();
      onEvent({ ...ev, data: { ...payload, status: "ready" } });
    } else {
      // 后端大文件（如 15 MB CSV/报表）在独立 async 任务中流式下载或转换 Blob
      const fileRes = await fetch(payload.url);
      if (!fileRes.ok) throw new Error(`File HTTP ${fileRes.status}`);
      const blob = await fileRes.blob();
      const objectUrl = URL.createObjectURL(blob);
      onEvent({ ...ev, data: { ...payload, status: "ready", objectUrl } });
    }
  } catch (err) {
    // 独立的 try/catch 确保单个图片或附件加载失败不会中断整个 Agent 对话流
    onEvent({ ...ev, data: { ...(ev.data as object), status: "error", error: String(err) } });
  }
}
```

### 前端图片显示与后端文件加载：放到独立 `async` 任务，绝不阻塞主事件循环

在包含多模态输出或工具附件的 Agent 对话中，前端经常会在流式输出中途遇到两类重资源操作：一是弹出显示生成的图表或截图（`<img>` 加载、Blob 转换与 `img.decode()` 解码），二是从后端下载并解析大型附件文件（例如 `fetch('/api/files/...')` 拉取 15 MB 的 CSV/JSON 报表）。

**千万不要在 `reader.read()` 的 SSE 消费循环里直接 `await` 这些媒体或文件请求，更不能在主线程做同步阻塞解析。** 一旦在消费循环内同步阻塞或长时间 `await`：

1. **主事件循环与流读取被卡死**：浏览器界面会出现明显掉帧卡顿，后续已经到达的文字 Token 无法及时渲染上屏。
2. **无法及时消费 `: ping` 心跳导致误断线**：由于 `reader.read()` 被拖住，哪怕服务端每 15 秒准时送达了 `: ping`，`resetWatchdog()` 也来不及执行，最终极易误触发 45 秒看门狗 `ctrl.abort("idle")`，把原本健康的对话连接强行掐断。

正确的工程做法是**“主循环只管收帧与推进状态，重资源异步旁路处理”**：将图片显示与后端文件加载派发到独立的 `async` 任务（如上例中的 `void hydrateMediaAsync(ev, onEvent)`），先用占位卡片让 UI 立即响应，再在独立 `try/catch` 中完成下载、解码或错误兜底。这样 `reader.read()` 就能毫秒级返回并继续读取下一条事件，让 Agent 流畅地跑完整个回合。

这套前端闭环之所以稳健，关键在于时间窗口与非阻塞调度的配合：**服务端每 15 秒发出一次 `: ping`，前端看门狗设定为 45 秒，且所有重资源加载均在消费循环外异步执行**。这意味着即便偶尔丢掉一两次心跳或遇到短时网络抖动，连接依然能够存活；一旦连续 45 秒没有任何字节到达，看门狗便果断判定为半开连接，调用 `ctrl.abort("idle")` 主动切断僵死套接字，并在用户网络恢复（`online`）或切回页面（`visibilitychange`）的瞬间立即唤醒重连。

## 七条关键架构 Takeaways

> **场景示例：** 企业周一早高峰期间，某台 API Pod 执行滚动重启，正在服务的 500 位同时在线用户同时断线。得益于客户端内置的“指数退避加抖动（Backoff + Jitter）”重连策略，这 500 个重连请求在数秒内自然错峰分散到其他健康 Pod，避免瞬时重连风暴打爆后端数据库与 Valkey。

1. **执行与传输必须解耦**：Agent 循环在后台 Worker 中独立跑完整个 Round，客户端掉线绝不应中止正在进行的推理与工具调用。
2. **用单调序号 `seq` + `after_seq=N` 保证不漏字、不重复**：所有面向浏览器的事件都在写入 Valkey Stream 时分配严格递增的 `seq`，前端用 `lastSeq` 去重、重连时用 `after_seq` 追平，天然支持跨 Pod 无状态故障转移。
3. **15 秒服务端心跳配对 45 秒前端看门狗**：`: ping` 负责穿透中间代理的空闲超时，45 秒 `AbortController("idle")` 负责主动击穿半开 TCP 连接的无限挂起。
4. **放弃 `EventSource`，拥抱 `fetch` + `ReadableStream`**：只有掌控底层字节流读取器，才能同时拥有自定义鉴权/身份模拟请求头、空闲超时中止、状态预检以及退避加抖动重连能力。
5. **Round 完成再写库，消除逐 Token 写放大**：高频增量缓冲在 Valkey `tsti:run:{run_id}`（`XADD MAXLEN ~`），数据库只在 Round 结束时提交一次原子写入。
6. **将 Valkey 视为可抛弃缓存，优雅接受 `404/410` 降级**：Stream 中只放浏览器 UI 事件，并在 `run_end` 后设置 10 分钟 `EXPIRE`；过期后回退读取数据库历史，仅损失逐字打字机效果，内容永远完整。
7. **图片显示与后端文件加载必须放到独立 `async` 任务**：切勿在 `reader.read()` 循环内直接 `await` 或同步解析大文件，避免阻塞主事件循环与 `: ping` 消费而误触发 45 秒看门狗断线，让 Agent 对话始终保持丝滑推进。

<p class="mfig-source-note"><span class="mfig-source-label">参考资料与规范汇总</span> <a href="https://valkey.io/" target="_blank" rel="noopener noreferrer">Valkey</a> · <a href="https://valkey.io/topics/streams-intro/" target="_blank" rel="noopener noreferrer">Valkey Documentation · Streams</a> · <a href="https://valkey.io/commands/xadd/" target="_blank" rel="noopener noreferrer">Valkey Command · XADD</a> · <a href="https://valkey.io/commands/xrange/" target="_blank" rel="noopener noreferrer">Valkey Command · XRANGE</a> · <a href="https://valkey.io/commands/xread/" target="_blank" rel="noopener noreferrer">Valkey Command · XREAD</a> · <a href="https://valkey.io/commands/expire/" target="_blank" rel="noopener noreferrer">Valkey Command · EXPIRE</a> · <a href="https://html.spec.whatwg.org/multipage/server-sent-events.html" target="_blank" rel="noopener noreferrer">WHATWG HTML Standard: Server-Sent Events</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events" target="_blank" rel="noopener noreferrer">MDN: Server-sent events</a></p>
