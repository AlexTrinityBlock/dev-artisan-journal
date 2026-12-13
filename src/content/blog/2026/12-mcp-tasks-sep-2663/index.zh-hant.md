---
title: "MCP Tasks Extension (SEP-2663) 深度解析：Model Context Protocol 的非同步、伺服器主導任務執行架構"
description: "深入解析官方 MCP Tasks Extension（io.modelcontextprotocol/tasks，SEP-2663）：為何將 Tasks 從核心協議抽離為擴充、每次請求的能力宣告、CreateTaskResult 與五態生命週期、tasks/get / tasks/update / tasks/cancel、Streamable HTTP 路由與 @modelcontextprotocol/ext-tasks 實戰。"
pubDate: 2026-12-12T20:39:11+01:00
category: "AI"
tags: ["MCP", "Model Context Protocol", "SEP-2663", "AI Agents", "JSON-RPC", "Async Execution", "TypeScript"]
keywords: ["MCP Tasks Extension", "SEP-2663", "io.modelcontextprotocol/tasks", "Model Context Protocol", "CreateTaskResult", "tasks/get tasks/update tasks/cancel", "MCP 非同步工具執行", "@modelcontextprotocol/ext-tasks", "Streamable HTTP Mcp-Name", "MCP Elicitation"]
featured: false
author: "Alex.Hsiao"
readTime: "10 min read"
cardImage: ./cover.webp
cardImageAlt: "MCP Tasks Extension (SEP-2663) 專文封面：包含 Model Context Protocol 標誌、五態生命週期圖與 ext-tasks 架構"
---

# MCP Tasks Extension (SEP-2663) 深度解析：Model Context Protocol 的非同步、伺服器主導任務執行架構

標準的 Model Context Protocol (MCP) `tools/call` 請求預設採用同步請求－回應模型：Client 發起呼叫後必須等待 Server 執行完畢並回傳 `CallToolResult`。然而當 AI Agent 需要觸發動輒數分鐘的 CI/CD 管線、資料倉儲匯出、批次推論任務或人工審批流程時，長連線阻塞就會成為瓶頸。由 Luca Chang 與 Caitie McCaffrey 代表 Agents Working Group 提出的 **SEP-2663（Tasks Extension，`io.modelcontextprotocol/tasks`）**，正是將「**先呼叫、後取回（call-now, fetch-later）**」的執行模型標準化為官方 MCP 擴充。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/modelcontextprotocol/ext-tasks" target="_blank" rel="noopener noreferrer">modelcontextprotocol/ext-tasks (GitHub)</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2663" target="_blank" rel="noopener noreferrer">SEP-2663: Tasks Extension (PR #2663)</a> · <a href="https://modelcontextprotocol.io/extensions/tasks/overview" target="_blank" rel="noopener noreferrer">MCP Tasks Extension Overview</a> · <a href="https://modelcontextprotocol.github.io/ext-tasks/typescript/" target="_blank" rel="noopener noreferrer">@modelcontextprotocol/ext-tasks TypeScript Guide</a> · <a href="https://modelcontextprotocol.github.io/ext-tasks/typescript/getting-started.html" target="_blank" rel="noopener noreferrer">Call Your First Task-Enabled Tool (TypeScript)</a></p>

---

## 1. 為何 SEP-2663 將 Tasks 從核心 MCP 抽離為獨立擴充

MCP 曾在 `2025-11-25` 規範中於核心協議內建實驗性的 `tasks` 功能，但當時協議尚未正式確立擴充機制（Extensions）。真實環境的實作經驗很快暴露出四個結構性問題，促使 SEP-2663 在 `2026-07-28` 穩定快照中全面重構：

| `2025-11-25` 實驗版 Tasks 的痛點 | 根本原因 | SEP-2663 的解法（`io.modelcontextprotocol/tasks`） |
| :--- | :--- | :--- |
| **脆弱的 `tools/list` 預熱交握** | Client 必須先呼叫 `tools/list` 檢查 `execution.taskSupport`，才能決定是否在 `tools/call` 夾帶 `task` 參數。 | **伺服器主導建立：** Client 只需在每次請求的能力欄位宣告 `io.modelcontextprotocol/tasks`，由 Server 逐筆決定是否建立任務。 |
| **阻塞式的 `tasks/result` SSE 陷阱** | Client 看到 `input_required` 時必須提前呼叫 `tasks/result` 撐住一條 SSE 串流，讓 Server 側邊推送請求。 | **非阻塞生命週期：** 全面移除 `tasks/result`；Client 透過 `tasks/get` 輪詢並以 `tasks/update` 回傳輸入（對齊 SEP-2260 與 SEP-2322）。 |
| **無法定義 `tasks/list` 的存取邊界** | 在 SEP-2567 移除 Session 後，Server 缺乏統一的呼叫端範疇，支援 `tasks/list` 容易外洩他人的 `taskId`。 | **移除 `tasks/list`：** 徹底刪除 `tasks/list`，以高熵且不可猜測的 `taskId` 搭配每次請求的權限驗證來隔離狀態。 |
| **Client 端託管任務與 SEP-2260 衝突** | 舊版允許 Client 託管 elicitation / sampling 任務，需由 Server 主動發起輪詢，違反 SEP-2260 規範。 | **僅限 Server 端託管：** 目前僅 `tools/call` 支援任務擴充；所有互動輸入皆透過 `inputRequests` 與 `tasks/update` 完成。 |

將 Tasks 移入 `io.modelcontextprotocol/tasks` 擴充軌道後，規範也能獨立於核心協議發布節奏持續演進，待生態系成熟後再晉升回核心規範。

<figure class="fig">
  <img src="/images/mcp-tasks-sep-2663/fig01-mcp-ext-tasks-repo.avif" alt="modelcontextprotocol/ext-tasks 官方 GitHub 儲存庫，收錄 SEP-2663、2026-07-28 版本化 Schema 與 @modelcontextprotocol/ext-tasks TypeScript SDK" width="1200" height="675" loading="lazy" />
  <figcaption>圖 1 — 官方 <code>modelcontextprotocol/ext-tasks</code> 儲存庫，收錄 SEP-2663、不可變的 <code>2026-07-28</code> TypeScript / JSON Schema 與 <code>@modelcontextprotocol/ext-tasks</code> 套件。來源：<a href="https://github.com/modelcontextprotocol/ext-tasks" target="_blank" rel="noopener noreferrer">modelcontextprotocol/ext-tasks</a>。</figcaption>
</figure>

---

## 2. 每次請求的能力宣告與伺服器主導分流

配合 **SEP-2575（無狀態 MCP）** 的設計，能力協商改為**隨請求攜帶（per-request）**而非依賴長生命週期的 Session 狀態。Client 會在請求的 `_meta["io.modelcontextprotocol/clientCapabilities"].extensions` 中宣告支援 `io.modelcontextprotocol/tasks`：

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

Server 則在 `server/discover` 回應的 `capabilities.extensions["io.modelcontextprotocol/tasks"]` 宣告支援。當 Client 在 `tools/call` 附上此能力後，**是否建立任務完全由 Server 決定**：

- **快速路徑：** 若工具能立即完成，Server 直接回傳標準 `CallToolResult`（`resultType: "complete"`）。
- **非同步路徑：** 若任務耗時或需人工審批，Server 改回傳 `CreateTaskResult`（`resultType: "task"`）。
- **未宣告防護：** 若 Client 未在該次請求宣告 `io.modelcontextprotocol/tasks`，Server **絕不可**回傳 `CreateTaskResult`；若該工具無法同步完成，Server **必須**回傳 JSON-RPC 錯誤 **`-32021`（Missing Required Client Capability）** 並在 `error.data.requiredCapabilities.extensions` 指明所需擴充。

### `CreateTaskResult` 與多型 `resultType` 判別欄位

SEP-2663 延續 **SEP-2322（Multi Round-Trip Requests）** 的設計，在 `ResultType`（`"complete" | "input_required" | "task" | string`）新增 `"task"` 判別值。`CreateTaskResult` 是將 `Result` 與 `Task` 扁平合併的物件，且 `resultType` 必為 `"task"`：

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

`Task` 核心欄位包含：
- `taskId`：Server 產生的穩定識別碼，須具備足夠熵值以防被列舉或猜測。
- `ttlMs`：自 `createdAt` 起算的存活毫秒數（`null` 代表無期限），可於任務期間動態調整。
- `pollIntervalMs`：建議的輪詢間隔毫秒數，Client **應**遵守以避免觸發限流。

<figure class="fig">
  <img src="/images/mcp-tasks-sep-2663/fig02-mcp-tasks-spec-docs.avif" alt="modelcontextprotocol.io 上的官方 MCP Tasks Extension 規範與概覽文件頁面" width="1200" height="675" loading="lazy" />
  <figcaption>圖 2 — <code>modelcontextprotocol.io</code> 上的官方 MCP Tasks Extension 概覽與規範文件。來源：<a href="https://modelcontextprotocol.io/extensions/tasks/overview" target="_blank" rel="noopener noreferrer">MCP Tasks Extension Overview</a>。</figcaption>
</figure>

---

## 3. 五態生命週期與 `DetailedTask` 變體

每個任務都在五個明確狀態（`TaskStatus`）之間轉移。在 `tasks/get` 回應與 `notifications/tasks` 推送通知中，Server 會回傳對應狀態的 `DetailedTask` 聯集型別，將狀態專屬的酬載直接內嵌於任務物件中：

<figure class="mfig">
  <img src="/images/mcp-tasks-sep-2663/fig03-mcp-tasks-lifecycle-zh-hant.svg" alt="MCP Tasks 五態生命週期圖，展示 working、input_required、completed、failed 與 cancelled 狀態與轉換路徑" width="960" height="440" loading="lazy" />
  <figcaption>圖 3 — MCP Tasks 五態生命週期：執行中的任務透過 <code>tasks/get</code> 與 <code>tasks/update</code> 在 <code>working</code> 與 <code>input_required</code> 之間流轉，最終進入終態（<code>completed</code>、<code>failed</code> 或 <code>cancelled</code>）。</figcaption>
</figure>

| 狀態 | 是否為終態 | `DetailedTask` 變體與附加欄位 | 行為規範 |
| :--- | :--- | :--- | :--- |
| **`working`** | 否 | `WorkingTask`（基礎 `Task` 欄位） | 請求正在執行中；Client 依 `pollIntervalMs` 輪詢或等待 `notifications/tasks`。 |
| **`input_required`** | 否 | `InputRequiredTask`（`inputRequests`） | Server 需要 Client 提供額外輸入（如 elicitation 或 sampling）。`inputRequests` 的鍵值在單一任務生命週期內**必須**唯一，方便 Client 跨輪詢去重。 |
| **`completed`** | 是 | `CompletedTask`（`result`） | 底層請求執行完畢並產出標準結果——包含 `isError: true` 的工具層級錯誤結果。 |
| **`failed`** | 是 | `FailedTask`（`error`） | 底層執行發生 **JSON-RPC 協議層級錯誤**。**絕不可**用來表示工具層級的 `isError: true`。 |
| **`cancelled`** | 是 | `CancelledTask`（基礎 `Task` 欄位） | 任務在完成前經由協作式 `tasks/cancel` 取消。 |

將 `completed`（即使 `result.isError === true`）與 `failed`（JSON-RPC 協議錯誤）嚴格區分，讓包覆 Tasks 的同步風格 SDK 能直接解包 `CompletedTask.result`，完整保留工具本身的錯誤語意。

---

## 4. 核心 JSON-RPC 方法、推送通知與 Streamable HTTP 路由

此擴充定義了三個請求方法（`tasks/get`、`tasks/update`、`tasks/cancel`），以及透過 `subscriptions/listen` 訂閱的選用推送通知（`notifications/tasks`）。

<figure class="mfig">
  <img src="/images/mcp-tasks-sep-2663/fig04-mcp-tasks-protocol-flow-zh-hant.svg" alt="MCP Tasks 端到端 JSON-RPC 時序圖，涵蓋 tools/call 能力宣告、CreateTaskResult、tasks/get 輪詢、input_required、tasks/update 與 completed 結果" width="960" height="520" loading="lazy" />
  <figcaption>圖 4 — 端到端 JSON-RPC 2.0 訊息流：包含 <code>tools/call</code> 宣告、立即回傳 <code>CreateTaskResult</code>、非阻塞 <code>tasks/get</code> 輪詢、中途以 <code>tasks/update</code> 回應 <code>input_required</code>，以及最終取得 <code>CompletedTask</code>。</figcaption>
</figure>

### `tasks/get`（狀態輪詢與結果取回）

Client 發送 `{ "method": "tasks/get", "params": { "taskId": "..." } }`，Server 回傳 `GetTaskResult`（`resultType: "complete"` 合併 `DetailedTask`）。若 `taskId` 不存在或因超過 `ttlMs` 已被清除，Server **必須**回傳 JSON-RPC 錯誤 `-32602`（`Invalid params`）。

### `tasks/update`（回應 `input_required`）

當 Client 觀察到 `status: "input_required"`，需讀取 `inputRequests` 並套用宿主端既有的信任模型（對任務內含的 elicitation / sampling 請求採取與直接請求相同的安全審查），再以對應的請求鍵值透過 `tasks/update` 送出 `inputResponses`。Server 回傳空確認物件（`UpdateTaskResult`，`resultType: "complete"`）。該操作為**最終一致（eventually consistent）**：若僅部分回覆，任務將維持 `input_required`，且 Server 會忽略過期或已回答過的鍵值。

### `tasks/cancel`（協作式取消）

Client 發送 `{ "method": "tasks/cancel", "params": { "taskId": "..." } }`，且**絕不可**使用 `notifications/cancelled` 來取消任務。取消屬於**協作式且最終一致**：Server 立即確認（`CancelTaskResult`），Client 可隨即釋放本地任務狀態，即使底層作業在取消生效前剛好執行完畢亦屬合規。

### 選用推送（`notifications/tasks`）與 Streamable HTTP 路由標頭

- **推送訂閱：** Client 可透過 `subscriptions/listen` 指定感興趣的 `taskIds` 以接收 `notifications/tasks`。需注意 `notifications/progress` 與 `notifications/message` **不可**在任務訂閱串流上發送。
- **無狀態負載平衡路由：** 透過 Streamable HTTP 傳輸 `tasks/get`、`tasks/update` 或 `tasks/cancel` 時，Client **必須**將 HTTP 標頭 `Mcp-Name` 設為 `params.taskId`（搭配 `Mcp-Method`）。這讓反向代理與負載平衡器無需依賴 Sticky Session，即可精準將後續請求路由至持有該任務狀態的後端實例。

---

## 5. TypeScript SDK 實戰（`@modelcontextprotocol/ext-tasks`）

官方套件 `@modelcontextprotocol/ext-tasks`（`v0.2.3`）刻意**不提供根路徑匯出**，開發者須依職責匯入 `/client`、`/receiver`、`/core`、`/core/v1` 或 `/core/v2`。在 Client 端，`createTaskSessionFromClient` 可包覆既有的 MCP `Client`，透明處理同步 `CallToolResult` 與非同步任務輪詢：

```ts
import {
  createTaskSessionFromClient,
  resultFromTaskOutcome,
} from "@modelcontextprotocol/ext-tasks/client";

const session = createTaskSessionFromClient(client, {
  endpointId: "warehouse-mcp-prod", // 供斷線重連或跨程序恢復使用的穩定 Server ID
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

透過 `execution` 物件提供的生命週期事件、取消與交接介面，團隊既能用 `await execution.settle()` 維持簡潔的呼叫體驗，也能持久化 `taskId` 與 `endpointId` 以實現程序重啟後的任務恢復。

---

## 6. 比較：同步 `tools/call`、獨立 MCP Elicitation 與 `io.modelcontextprotocol/tasks`

| 比較維度 | 同步 `tools/call` | 獨立 MCP Elicitation | Tasks 擴充（`io.modelcontextprotocol/tasks`） |
| :--- | :--- | :--- | :--- |
| **連線生命週期** | 單一請求持續阻塞至完成 | 綁定於活躍的父請求／串流（SEP-2260） | 與連線解耦；透過持久化 `taskId` 與 `ttlMs` 跨斷線存活 |
| **執行模式** | 立即回傳 `CallToolResult` | 請求進行中發起互動式提示 | 伺服器主導非同步（回傳 `resultType: "task"` 的 `CreateTaskResult`） |
| **執行中人工／模型輸入** | 回傳後不支援 | 透過開啟中的連線直接呼叫 `elicitation/create` | 透過 `InputRequiredTask.inputRequests` 揭露，並以 `tasks/update` 回傳 |
| **進度追蹤與取消** | `notifications/progress` / `notifications/cancelled` | 隨父請求取消而連帶取消 | `tasks/get` 輪詢（或 `notifications/tasks`）搭配協作式 `tasks/cancel` |
| **水平擴展路由** | 任意無狀態副本皆可處理 | 須維持活躍串流親和性 | 以 `Mcp-Name: <taskId>` 標頭將後續請求精準導向狀態持有節點 |

對於建置長週期 AI Agent 的工程團隊而言，SEP-2663 補齊了 MCP 最關鍵的可靠性拼圖：短請求保持零額外開銷的同步回應，而高耗時或需人工審批的工作流則能平順轉入可觀察、可恢復的明確狀態機。

<p class="mfig-source-note"><span class="mfig-source-label">REFERENCES</span> <a href="https://github.com/modelcontextprotocol/ext-tasks" target="_blank" rel="noopener noreferrer">modelcontextprotocol/ext-tasks (GitHub)</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2663" target="_blank" rel="noopener noreferrer">SEP-2663: Tasks Extension (PR #2663)</a> · <a href="https://modelcontextprotocol.io/extensions/tasks/overview" target="_blank" rel="noopener noreferrer">MCP Tasks Extension Overview</a> · <a href="https://modelcontextprotocol.github.io/ext-tasks/typescript/" target="_blank" rel="noopener noreferrer">@modelcontextprotocol/ext-tasks TypeScript Guide</a> · <a href="https://modelcontextprotocol.github.io/ext-tasks/typescript/getting-started.html" target="_blank" rel="noopener noreferrer">Call Your First Task-Enabled Tool (TypeScript)</a></p>
