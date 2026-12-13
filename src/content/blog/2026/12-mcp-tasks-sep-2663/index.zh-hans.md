---
title: "MCP Tasks Extension (SEP-2663) 深度解析：Model Context Protocol 的异步、服务端主导任务执行架构"
description: "深入解析官方 MCP Tasks Extension（io.modelcontextprotocol/tasks，SEP-2663）：为何将 Tasks 从核心协议剥离为扩展、每次请求的能力声明、CreateTaskResult 与五态生命周期、tasks/get / tasks/update / tasks/cancel、Streamable HTTP 路由与 @modelcontextprotocol/ext-tasks 实战。"
pubDate: 2026-12-12T20:39:11+01:00
category: "AI"
tags: ["MCP", "Model Context Protocol", "SEP-2663", "AI Agents", "JSON-RPC", "Async Execution", "TypeScript"]
keywords: ["MCP Tasks Extension", "SEP-2663", "io.modelcontextprotocol/tasks", "Model Context Protocol", "CreateTaskResult", "tasks/get tasks/update tasks/cancel", "MCP 异步工具执行", "@modelcontextprotocol/ext-tasks", "Streamable HTTP Mcp-Name", "MCP Elicitation"]
featured: false
author: "Alex.Hsiao"
readTime: "10 min read"
cardImage: ./cover.webp
cardImageAlt: "MCP Tasks Extension (SEP-2663) 专文封面：包含 Model Context Protocol 标志、五态生命周期图与 ext-tasks 架构"
---

# MCP Tasks Extension (SEP-2663) 深度解析：Model Context Protocol 的异步、服务端主导任务执行架构

标准的 Model Context Protocol (MCP) `tools/call` 请求默认采用同步请求－响应模型：Client 发起调用后必须等待 Server 执行完毕并返回 `CallToolResult`。然而当 AI Agent 需要触发动辄数分钟的 CI/CD 流水线、数据仓库导出、批量推理任务或人工审批流程时，长连接阻塞就会成为瓶颈。由 Luca Chang 与 Caitie McCaffrey 代表 Agents Working Group 提出的 **SEP-2663（Tasks Extension，`io.modelcontextprotocol/tasks`）**，正是将“**先调用、后取回（call-now, fetch-later）**”的执行模型标准化为官方 MCP 扩展。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/modelcontextprotocol/ext-tasks" target="_blank" rel="noopener noreferrer">modelcontextprotocol/ext-tasks (GitHub)</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2663" target="_blank" rel="noopener noreferrer">SEP-2663: Tasks Extension (PR #2663)</a> · <a href="https://modelcontextprotocol.io/extensions/tasks/overview" target="_blank" rel="noopener noreferrer">MCP Tasks Extension Overview</a> · <a href="https://modelcontextprotocol.github.io/ext-tasks/typescript/" target="_blank" rel="noopener noreferrer">@modelcontextprotocol/ext-tasks TypeScript Guide</a> · <a href="https://modelcontextprotocol.github.io/ext-tasks/typescript/getting-started.html" target="_blank" rel="noopener noreferrer">Call Your First Task-Enabled Tool (TypeScript)</a></p>

---

## 1. 为何 SEP-2663 将 Tasks 从核心 MCP 剥离为独立扩展

MCP 曾在 `2025-11-25` 规范中于核心协议内置实验性的 `tasks` 功能，但当时协议尚未正式确立扩展机制（Extensions）。生产环境的实现经验很快暴露出四个结构性问题，促使 SEP-2663 在 `2026-07-28` 稳定快照中全面重构：

| `2025-11-25` 实验版 Tasks 的痛点 | 根本原因 | SEP-2663 的解法（`io.modelcontextprotocol/tasks`） |
| :--- | :--- | :--- |
| **脆弱的 `tools/list` 预热握手** | Client 必须先调用 `tools/list` 检查 `execution.taskSupport`，才能决定是否在 `tools/call` 携带 `task` 参数。 | **服务端主导创建：** Client 只需在每次请求的能力字段声明 `io.modelcontextprotocol/tasks`，由 Server 逐笔决定是否创建任务。 |
| **阻塞式的 `tasks/result` SSE 陷阱** | Client 看到 `input_required` 时必须提前调用 `tasks/result` 撑住一条 SSE 流，让 Server 侧边推送请求。 | **非阻塞生命周期：** 全面移除 `tasks/result`；Client 通过 `tasks/get` 轮询并以 `tasks/update` 回传输入（对齐 SEP-2260 与 SEP-2322）。 |
| **无法定义 `tasks/list` 的访问边界** | 在 SEP-2567 移除 Session 后，Server 缺乏统一的调用方作用域，支持 `tasks/list` 容易泄露他人的 `taskId`。 | **移除 `tasks/list`：** 彻底删除 `tasks/list`，以高熵且不可猜测的 `taskId` 搭配每次请求的权限校验来隔离状态。 |
| **Client 端托管任务与 SEP-2260 冲突** | 旧版允许 Client 托管 elicitation / sampling 任务，需由 Server 主动发起轮询，违反 SEP-2260 规范。 | **仅限 Server 端托管：** 目前仅 `tools/call` 支持任务扩展；所有交互输入均通过 `inputRequests` 与 `tasks/update` 完成。 |

将 Tasks 移入 `io.modelcontextprotocol/tasks` 扩展轨道后，规范也能独立于核心协议发布节奏持续演进，待生态成熟后再晋升回核心规范。

<figure class="fig">
  <img src="/images/mcp-tasks-sep-2663/fig01-mcp-ext-tasks-repo.avif" alt="modelcontextprotocol/ext-tasks 官方 GitHub 仓库，收录 SEP-2663、2026-07-28 版本化 Schema 与 @modelcontextprotocol/ext-tasks TypeScript SDK" width="1200" height="675" loading="lazy" />
  <figcaption>图 1 — 官方 <code>modelcontextprotocol/ext-tasks</code> 仓库，收录 SEP-2663、不可变的 <code>2026-07-28</code> TypeScript / JSON Schema 与 <code>@modelcontextprotocol/ext-tasks</code> 包。来源：<a href="https://github.com/modelcontextprotocol/ext-tasks" target="_blank" rel="noopener noreferrer">modelcontextprotocol/ext-tasks</a>。</figcaption>
</figure>

---

## 2. 每次请求的能力声明与服务端主导分流

配合 **SEP-2575（无状态 MCP）** 的设计，能力协商改为**随请求携带（per-request）**而非依赖长生命周期的 Session 状态。Client 会在请求的 `_meta["io.modelcontextprotocol/clientCapabilities"].extensions` 中声明支持 `io.modelcontextprotocol/tasks`：

```jsonc
{
  "jsonrpc": "2.0",
  "id": 2,
  "method": "tools/call",
  "params": {
    "name": "run_warehouse_export",
    "arguments": { "quarter": "Q4" },
    "_meta": {
      "io.modelcontextprotocol/clientCapabilities": {
        "extensions": {
          "io.modelcontextprotocol/tasks": {}
        }
      }
    }
  }
}
```

Server 则在 `server/discover` 响应的 `capabilities.extensions["io.modelcontextprotocol/tasks"]` 声明支持。当 Client 在 `tools/call` 附上此能力后，**是否创建任务完全由 Server 决定**：

- **快速路径：** 若工具能立即完成，Server 直接返回标准 `CallToolResult`（`resultType: "complete"`）。
- **异步路径：** 若任务耗时或需人工审批，Server 改返回 `CreateTaskResult`（`resultType: "task"`）。
- **未声明防护：** 若 Client 未在该次请求声明 `io.modelcontextprotocol/tasks`，Server **绝不可**返回 `CreateTaskResult`；若该工具无法同步完成，Server **必须**返回 JSON-RPC 错误 **`-32021`（Missing Required Client Capability）** 并在 `error.data.requiredCapabilities.extensions` 指明所需扩展。

### `CreateTaskResult` 与多态 `resultType` 判别字段

SEP-2663 延续 **SEP-2322（Multi Round-Trip Requests）** 的设计，在 `ResultType`（`"complete" | "input_required" | "task" | string`）新增 `"task"` 判别值。`CreateTaskResult` 是将 `Result` 与 `Task` 扁平合并的对象，且 `resultType` 必为 `"task"`：

```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "result": {
    "resultType": "task",
    "taskId": "786512e2-9e0d-44bd-8f29-789f820fe840",
    "status": "working",
    "statusMessage": "Exporting Q4 warehouse partitions (0/12)",
    "createdAt": "2026-12-12T10:30:00Z",
    "lastUpdatedAt": "2026-12-12T10:30:00Z",
    "ttlMs": 3600000,
    "pollIntervalMs": 2000
  }
}
```

`Task` 核心字段包括：
- `taskId`：Server 生成的稳定标识符，须具备足够熵值以防被枚举或猜测。
- `ttlMs`：自 `createdAt` 起算的存活毫秒数（`null` 代表无期限），可在任务期间动态调整。
- `pollIntervalMs`：建议的轮询间隔毫秒数，Client **应**遵守以避免触发限流。

<figure class="fig">
  <img src="/images/mcp-tasks-sep-2663/fig02-mcp-tasks-spec-docs.avif" alt="modelcontextprotocol.io 上的官方 MCP Tasks Extension 规范与概览文档页面" width="1200" height="675" loading="lazy" />
  <figcaption>图 2 — <code>modelcontextprotocol.io</code> 上的官方 MCP Tasks Extension 概览与规范文档。来源：<a href="https://modelcontextprotocol.io/extensions/tasks/overview" target="_blank" rel="noopener noreferrer">MCP Tasks Extension Overview</a>。</figcaption>
</figure>

---

## 3. 五态生命周期与 `DetailedTask` 变体

每个任务都在五个明确状态（`TaskStatus`）之间流转。在 `tasks/get` 响应与 `notifications/tasks` 推送通知中，Server 会返回对应状态的 `DetailedTask` 联合类型，将状态专属的载荷直接内嵌于任务对象中：

<figure class="mfig">
  <img src="/images/mcp-tasks-sep-2663/fig03-mcp-tasks-lifecycle-zh-hans.svg" alt="MCP Tasks 五态生命周期图，展示 working、input_required、completed、failed 与 cancelled 状态及转换路径" width="960" height="440" loading="lazy" />
  <figcaption>图 3 — MCP Tasks 五态生命周期：执行中的任务通过 <code>tasks/get</code> 与 <code>tasks/update</code> 在 <code>working</code> 与 <code>input_required</code> 之间流转，最终进入终态（<code>completed</code>、<code>failed</code> 或 <code>cancelled</code>）。</figcaption>
</figure>

| 状态 | 是否为终态 | `DetailedTask` 变体与附加字段 | 行为规范 |
| :--- | :--- | :--- | :--- |
| **`working`** | 否 | `WorkingTask`（基础 `Task` 字段） | 请求正在执行中；Client 按 `pollIntervalMs` 轮询或等待 `notifications/tasks`。 |
| **`input_required`** | 否 | `InputRequiredTask`（`inputRequests`） | Server 需要 Client 提供额外输入（如 elicitation 或 sampling）。`inputRequests` 的键值在单一任务生命周期内**必须**唯一，便于 Client 跨轮询去重。 |
| **`completed`** | 是 | `CompletedTask`（`result`） | 底层请求执行完毕并产出标准结果——包括 `isError: true` 的工具层级错误结果。 |
| **`failed`** | 是 | `FailedTask`（`error`） | 底层执行发生 **JSON-RPC 协议层级错误**。**绝不可**用来表示工具层级的 `isError: true`。 |
| **`cancelled`** | 是 | `CancelledTask`（基础 `Task` 字段） | 任务在完成前经由协作式 `tasks/cancel` 取消。 |

将 `completed`（即使 `result.isError === true`）与 `failed`（JSON-RPC 协议错误）严格区分，使封装 Tasks 的同步风格 SDK 能直接解包 `CompletedTask.result`，完整保留工具本身的错误语义。

---

## 4. 核心 JSON-RPC 方法、推送通知与 Streamable HTTP 路由

该扩展定义了三个请求方法（`tasks/get`、`tasks/update`、`tasks/cancel`），以及通过 `subscriptions/listen` 订阅的可选推送通知（`notifications/tasks`）。

<figure class="mfig">
  <img src="/images/mcp-tasks-sep-2663/fig04-mcp-tasks-protocol-flow-zh-hans.svg" alt="MCP Tasks 端到端 JSON-RPC 时序图，涵盖 tools/call 能力声明、CreateTaskResult、tasks/get 轮询、input_required、tasks/update 与 completed 结果" width="960" height="520" loading="lazy" />
  <figcaption>图 4 — 端到端 JSON-RPC 2.0 消息流：包含 <code>tools/call</code> 声明、立即返回 <code>CreateTaskResult</code>、非阻塞 <code>tasks/get</code> 轮询、中途以 <code>tasks/update</code> 响应 <code>input_required</code>，以及最终获取 <code>CompletedTask</code>。</figcaption>
</figure>

### `tasks/get`（状态轮询与结果取回）

Client 发送 `{ "method": "tasks/get", "params": { "taskId": "..." } }`，Server 返回 `GetTaskResult`（`resultType: "complete"` 合并 `DetailedTask`）。若 `taskId` 不存在或因超过 `ttlMs` 已被清理，Server **必须**返回 JSON-RPC 错误 `-32602`（`Invalid params`）。

### `tasks/update`（响应 `input_required`）

当 Client 观察到 `status: "input_required"`，需读取 `inputRequests` 并应用宿主端既有的信任模型（对任务内含的 elicitation / sampling 请求采取与直接请求相同的安全审查），再以对应的请求键值通过 `tasks/update` 发送 `inputResponses`。Server 返回空确认对象（`UpdateTaskResult`，`resultType: "complete"`）。该操作为**最终一致（eventually consistent）**：若仅部分回复，任务将维持 `input_required`，且 Server 会忽略过期或已回答过的键值。

### `tasks/cancel`（协作式取消）

Client 发送 `{ "method": "tasks/cancel", "params": { "taskId": "..." } }`，且**绝不可**使用 `notifications/cancelled` 来取消任务。取消属于**协作式且最终一致**：Server 立即确认（`CancelTaskResult`），Client 可随即释放本地任务状态，即使底层作业在取消生效前恰好执行完毕亦属合规。

### 可选推送（`notifications/tasks`）与 Streamable HTTP 路由请求头

- **推送订阅：** Client 可通过 `subscriptions/listen` 指定感兴趣的 `taskIds` 以接收 `notifications/tasks`。需注意 `notifications/progress` 与 `notifications/message` **不可**在任务订阅流上发送。
- **无状态负载均衡路由：** 通过 Streamable HTTP 传输 `tasks/get`、`tasks/update` 或 `tasks/cancel` 时，Client **必须**将 HTTP 请求头 `Mcp-Name` 设为 `params.taskId`（搭配 `Mcp-Method`）。这使反向代理与负载均衡器无需依赖 Sticky Session，即可精准将后续请求路由至持有该任务状态的后端实例。

---

## 5. TypeScript SDK 实战（`@modelcontextprotocol/ext-tasks`）

官方包 `@modelcontextprotocol/ext-tasks`（`v0.2.3`）刻意**不提供根路径导出**，开发者须按职责导入 `/client`、`/receiver`、`/core`、`/core/v1` 或 `/core/v2`。在 Client 端，`createTaskSessionFromClient` 可封装既有的 MCP `Client`，透明处理同步 `CallToolResult` 与异步任务轮询：

```ts
import {
  createTaskSessionFromClient,
  resultFromTaskOutcome,
} from "@modelcontextprotocol/ext-tasks/client";

const session = createTaskSessionFromClient(client, {
  endpointId: "warehouse-mcp-prod", // 供断线重连或跨进程恢复使用的稳定 Server ID
});

try {
  const execution = await session.callTool("run_warehouse_export", {
    quarter: "Q4",
  });
  const { outcome } = await execution.settle();
  const result = resultFromTaskOutcome(outcome);
  console.log(result);
} finally {
  await session.close();
}
```

借助 `execution` 对象提供的生命周期事件、取消与交接接口，团队既能用 `await execution.settle()` 保持简洁的调用体验，也能持久化 `taskId` 与 `endpointId` 以实现进程重启后的任务恢复。

---

## 6. 对比：同步 `tools/call`、独立 MCP Elicitation 与 `io.modelcontextprotocol/tasks`

| 对比维度 | 同步 `tools/call` | 独立 MCP Elicitation | Tasks 扩展（`io.modelcontextprotocol/tasks`） |
| :--- | :--- | :--- | :--- |
| **连接生命周期** | 单一请求持续阻塞至完成 | 绑定于活跃的父请求／流（SEP-2260） | 与连接解耦；通过持久化 `taskId` 与 `ttlMs` 跨断线存活 |
| **执行模式** | 立即返回 `CallToolResult` | 请求进行中发起交互式提示 | 服务端主导异步（返回 `resultType: "task"` 的 `CreateTaskResult`） |
| **执行中人工／模型输入** | 返回后不支持 | 通过开启中的连接直接调用 `elicitation/create` | 通过 `InputRequiredTask.inputRequests` 暴露，并以 `tasks/update` 回传 |
| **进度跟踪与取消** | `notifications/progress` / `notifications/cancelled` | 随父请求取消而连带取消 | `tasks/get` 轮询（或 `notifications/tasks`）搭配协作式 `tasks/cancel` |
| **水平扩展路由** | 任意无状态副本皆可处理 | 须维持活跃流亲和性 | 以 `Mcp-Name: <taskId>` 请求头将后续请求精准导向状态持有节点 |

对于构建长周期 AI Agent 的工程团队而言，SEP-2663 补齐了 MCP 最关键的可靠性拼图：短请求保持零额外开销的同步响应，而高耗时或需人工审批的工作流则能平稳转入可观察、可恢复的明确状态机。

<p class="mfig-source-note"><span class="mfig-source-label">REFERENCES</span> <a href="https://github.com/modelcontextprotocol/ext-tasks" target="_blank" rel="noopener noreferrer">modelcontextprotocol/ext-tasks (GitHub)</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2663" target="_blank" rel="noopener noreferrer">SEP-2663: Tasks Extension (PR #2663)</a> · <a href="https://modelcontextprotocol.io/extensions/tasks/overview" target="_blank" rel="noopener noreferrer">MCP Tasks Extension Overview</a> · <a href="https://modelcontextprotocol.github.io/ext-tasks/typescript/" target="_blank" rel="noopener noreferrer">@modelcontextprotocol/ext-tasks TypeScript Guide</a> · <a href="https://modelcontextprotocol.github.io/ext-tasks/typescript/getting-started.html" target="_blank" rel="noopener noreferrer">Call Your First Task-Enabled Tool (TypeScript)</a></p>
