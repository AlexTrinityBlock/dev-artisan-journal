---
title: "Cloudflare Code Mode MCP Server 深度解析：在 V8 Isolate 中處理巨量 API 與大型資料"
description: "深入解析 Cloudflare Code Mode MCP Server（@cloudflare/codemode）架構：如何透過 DynamicWorkerExecutor、env.LOADER 與 search/execute 模式，將超過 2,500 個 OpenAPI 端點從 117 萬 Tokens 壓縮至約 1,000 Tokens，並將大型資料過濾隔離在 LLM 上下文之外。"
pubDate: 2026-12-13T07:42:52+01:00
category: "AI Infrastructure"
tags: ["Cloudflare Workers", "MCP", "Code Mode", "V8 Isolates", "AI Agents", "OpenAPI", "TypeScript", "AI Infrastructure"]
keywords: ["Cloudflare Code Mode MCP Server", "@cloudflare/codemode 教學", "DynamicWorkerExecutor", "Worker Loader env.LOADER", "codeMcpServer", "openApiMcpServer", "V8 Isolate 沙盒隔離", "MCP 大型資料處理", "Token Tax 工具稅", "延遲倍增 Latency Multiplication", "search 與 execute 模式", "ToolDispatcher RPC", "globalOutbound null 網路隔離", "Durable Objects CodemodeRuntime", "TypeScript AST SDK 自動生成", "OpenAPI 2500 端點 1000 tokens", "AI Agent 上下文最佳化", "MCP 6000 tokens 截斷機制"]
featured: false
author: "Alex.Hsiao"
readTime: "13 分鐘閱讀"
cardImage: ./cover.webp
cardImageAlt: "Cloudflare Code Mode MCP Server 架構專題封面，呈現 DynamicWorkerExecutor 與 V8 Isolate 沙盒隔離流程"
---

# Cloudflare Code Mode MCP Server 深度解析：在 V8 Isolate 中處理巨量 API 與大型資料

當 **Model Context Protocol（MCP，模型上下文協定）** 剛開始普及時，最常見的整合方式非常直覺：把後端的每一個 REST 端點或業務動作包裝成獨立的 JSON 工具描述（Tool Schema），再整包交給大語言模型（LLM）挑選。這套做法在 5 到 10 個工具時運作良好；但一旦面對擁有數百個端點的企業系統，或是單次 API 回傳數 MB 原始日誌、分頁訂單明細與龐大設定檔的場景，整個架構就會迅速崩潰。

Cloudflare 在自家的 API（擁有**超過 2,500 個端點**）上就親身撞上了這道牆：若將所有端點以傳統 MCP 工具形式展開，光工具定義就會吃掉約 **117 萬個 Tokens**，在對話還沒開始前就撐爆上下文視窗。為此，Cloudflare 發展出 **Code Mode**（`@cloudflare/codemode`）架構與開發套件，將冗長的 JSON 工具目錄替換為由 **V8 Isolate** 與 **Dynamic Worker Loader（`env.LOADER`）** 驅動的沙盒化 JavaScript 執行環境。模型不再逐個呼叫工具，而是撰寫精簡腳本在隔離的 Cloudflare Worker 內查詢規格、串接呼叫並過濾大型資料，只把最後提煉出的結果傳回給 LLM。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://developers.cloudflare.com/agents/model-context-protocol/guides/build-codemode-mcp-server/" target="_blank" rel="noopener noreferrer">Build a Code Mode MCP server</a> · <a href="https://developers.cloudflare.com/agents/tools/codemode/api-reference/" target="_blank" rel="noopener noreferrer">Code Mode API reference</a> · <a href="https://blog.cloudflare.com/code-mode-mcp/" target="_blank" rel="noopener noreferrer">Code Mode: give agents an entire API in 1,000 tokens</a> · <a href="https://blog.cloudflare.com/code-mode/" target="_blank" rel="noopener noreferrer">Code Mode: the better way to use MCP</a></p>

<figure class="mfig">
  <img src="/images/cloudflare-codemode-mcp-server/fig01-cloudflare-codemode-official.avif" alt="Cloudflare Code Mode MCP 官方架構視覺，展示將龐大 OpenAPI 規格壓縮為約 1,000 Tokens 的 search 與 execute 介面" loading="lazy" />
  <figcaption>圖 1 — Cloudflare Code Mode MCP 架構將龐大的 OpenAPI 目錄收斂為運行於沙盒 Worker 內的 <code>search</code> 與 <code>execute</code> 介面。來源：<a href="https://blog.cloudflare.com/code-mode-mcp/" target="_blank" rel="noopener noreferrer">Cloudflare Blog — Code Mode: give agents an entire API in 1,000 tokens</a>。</figcaption>
</figure>

---

## 1. 核心觀念白話導讀與術語速查表

在拆解 `DynamicWorkerExecutor` 與 `@cloudflare/codemode/mcp` 之前，我們先用白話釐清這套架構背後的每一個專有名詞與縮寫：

- **MCP（Model Context Protocol，模型上下文協定）：** 一套開放標準，讓 AI 用戶端（如 IDE、桌面助理、Agent 框架）能透過結構化的 JSON-RPC 介面連接外部資料源與工具。
- **Token Tax（工具定義稅）：** 在對話的**每一輪**推論中，系統都必須把所有工具名稱、說明與 JSON 參數規格塞進提示詞裡所付出的固定輸入成本。工具一多，Token Tax 不只燒錢，還會稀釋模型的注意力與推理準確率。
- **Latency Multiplication（延遲倍增）：** 在傳統工具呼叫模式下，如果 Agent 需要先查出 20 個活躍專案，再逐一查詢每個專案的任務，就必須來回進行 20 多次獨立的 LLM 推論回合——每次都得重新傳送越來越長的對話紀錄。一個簡單的迴圈邏輯，會被放大成數十次緩慢的網路與模型往返。
- **V8 Isolate（V8 隔離區）：** V8 JavaScript 引擎（Chrome 與 Cloudflare Workers 的核心）內部的輕量級沙盒執行單元。相較於沉重的 Linux 容器或微虛擬機（MicroVM），V8 Isolate 能在幾毫秒內啟動且記憶體開銷極低，因此可以為每一次模型生成的程式碼動態建立全新、用完即棄的沙盒。
- **Dynamic Worker Loader（`env.LOADER`，動態 Worker 載入器）：** Cloudflare Workers 的一項綁定能力（在 Wrangler 中透過 `[[worker_loaders]]` 設定），讓宿主 Worker 能在執行期間動態載入並執行不可信或由模型產生的 JavaScript 模組。
- **RPC（遠端程序呼叫）與 `ToolDispatcher`：** 讓隔離沙盒能安全呼叫宿主端函式而無需共享記憶體的通訊橋樑。在 `@cloudflare/codemode` 中，`ToolDispatcher` 繼承自 `RpcTarget`，讓沙盒內的 Worker 能透過 Workers RPC 傳遞序列化 JSON 參數，呼叫宿主端的工具或已驗證的 `request()` 回呼函式。
- **Egress / 網路隔離（`globalOutbound: null`）：** 控制沙盒內的程式碼能否主動對外發起網路連線。`DynamicWorkerExecutor` 預設將 `globalOutbound` 設為 `null`，直接封鎖沙盒內的 `fetch()` 與 `connect()`，強迫所有外部連線都必須經過宿主端受控的回呼介面。
- **TypeScript AST / SDK 生成：** 將上游 MCP 伺服器的 Zod 或 JSON Schema 定義，自動轉換為精簡的 TypeScript `.d.ts` 型別宣告（例如 `codemode.get_order(...)`）。由於 LLM 在訓練語料中見過大量 TypeScript 程式碼，面對強型別介面寫出的程式遠比手寫 JSON 工具呼叫穩定。
- **Durable Objects（`CodemodeRuntime`）：** Cloudflare 提供的有狀態、單執行緒無伺服器物件，內建持久化儲存。相較於無狀態的 MCP 包裝器（`codeMcpServer`、`openApiMcpServer`），`@cloudflare/codemode` 亦提供基於 Durable Objects 的 `CodemodeRuntime`，支援執行暫停、人工審批（`approve`/`reject`）、`rollback` 回滾與完整稽核紀錄。

### 核心術語速查表

| 術語 | 白話解釋 | 在大型資料 Agent 中的關鍵作用 |
| :--- | :--- | :--- |
| **Token Tax** | 為宣告工具規格而消耗的提示詞 Token | 傳統 MCP 展開 2,500+ 端點需耗費約 117 萬 Tokens |
| **Latency Multiplication** | 迴圈與多步驟串接導致的推論回合暴增 | 單次 `code` 腳本可取代 10–50 次來回呼叫 |
| **V8 Isolate** | 毫秒級啟動、無容器開銷的 JS 沙盒 | 為每次模型產生的程式碼提供安全、獨立的執行環境 |
| **Dynamic Worker Loader** | 動態生成沙盒 Worker 的 `env.LOADER` 綁定 | 讓任何 MCP Server 都能內建自己的程式碼沙盒 |
| **`ToolDispatcher` RPC** | 連接沙盒與宿主端的 `RpcTarget` 橋樑 | 傳遞工具呼叫結果，同時完全隔離宿主記憶體與金鑰 |
| **`globalOutbound: null`** | 預設封鎖沙盒內的直接 `fetch()` / `connect()` | 防止生成程式碼進行 SSRF（伺服器端請求偽造）攻擊或外洩敏感憑證 |

---

## 2. Code Mode MCP 的演進脈絡（2025–2026）

Cloudflare 的 Code Mode 並非一蹴可幾，而是隨著團隊將 MCP 從小型示範推向大型生產級 API 的過程中，經歷了三個關鍵演進階段：

1. **第一階段 — 型別化 TypeScript SDK 包裝（2025 年 9 月）：** 在〈*Code Mode: the better way to use MCP*〉中，Cloudflare 工程團隊指出 LLM 撰寫 TypeScript 呼叫 SDK 的能力遠勝於拼湊零散的 JSON 工具呼叫。讓模型撰寫一段呼叫 `codemode` 命名空間的腳本，就能在單次執行內完成迴圈、條件判斷與多步驟編排，徹底消除 Latency Multiplication。
2. **第二階段 — 針對超大型 OpenAPI 的 `search` + `execute` 模式（2026 年初）：** 將 10 個工具轉成 TypeScript 宣告放進工具描述沒問題，但若面對 **2,500+ 個 OpenAPI 端點**，光型別宣告本身依然會塞滿上下文。在〈*Code Mode: give agents an entire API in 1,000 tokens*〉中，Cloudflare 將介面拆分為兩個固定工具：`search`（在沙盒內搜尋 OpenAPI 規格）與 `execute`（透過宿主回呼發起已驗證的 API 請求）。無論背後是 50 個還是 5,000 個端點，暴露給模型的介面體積始終維持在約 **1,000 Tokens**。
3. **第三階段 — `@cloudflare/codemode` 生產級工具鏈（2026 年底）：** 現行的 `@cloudflare/codemode` 套件透過 `codeMcpServer()`、`openApiMcpServer()`、`DynamicWorkerExecutor` 以及可選的 Durable Objects `CodemodeRuntime`，讓任何缺乏本地沙盒的 MCP 用戶端都能安全接入這套模式。

<figure class="mfig">
  <img src="/images/cloudflare-codemode-mcp-server/fig02-codemode-evolution-zh-hant.svg" alt="演進圖：從傳統逐端點 JSON MCP 工具，演進至單一工具 codeMcpServer 與雙工具 openApiMcpServer 的 search + execute 模式" loading="lazy" />
  <figcaption>圖 2 — MCP 工具暴露架構的演進：從隨端點數量線性膨脹的 JSON Schema（O(N) Token Tax），收斂至 <code>codeMcpServer()</code> 與固定上下文佔用的 <code>openApiMcpServer()</code>（<code>search</code> + <code>execute</code>）。</figcaption>
</figure>

---

## 3. `@cloudflare/codemode/mcp` 的兩種實作模式

根據官方指南（`build-codemode-mcp-server`），在 Cloudflare Workers 上建置 Code Mode MCP Server 可依 API 規模選擇兩種模式。兩者目前皆回傳 MCP SDK v1 伺服器，並透過 `agents/mcp` 的 `createLegacyMcpHandler` 對外提供服務。

| 比較維度 | 單一程式碼工具（`codeMcpServer()`） | 搜尋與執行雙工具（`openApiMcpServer()`） |
| :--- | :--- | :--- |
| **對外暴露的 MCP 工具** | 1 個工具：`code` | 2 個工具：`search`、`execute` |
| **模型可見的 API** | 由上游工具產生的 `codemode.*` 型別宣告 | `codemode.spec()`（兩者皆有）+ `codemode.request()`（僅 `execute`） |
| **規格存放位置** | 嵌入在 `code` 工具的描述中（`{{types}}`） | 留在沙盒內部的 `codemode.spec()`，不佔用 LLM 上下文 |
| **上下文 Token 佔用** | 隨上游工具數量線性成長 | 固定約 ~1,000 Tokens，與 OpenAPI 端點數量無關 |
| **最佳適用場景** | 已有現成 `McpServer` 且工具數量適中 | 大型 OpenAPI 3.x 目錄（數百至數千個端點） |
| **逐次呼叫持久審批** | 無內建（需於上游工具處理函式內驗證） | 無內建（需於宿主端 `request` 回呼內驗證） |

### 模式 A：包裝現有 MCP Server（`codeMcpServer`）

如果你已經有一個包含 5 到 30 個工具的 `McpServer`，`codeMcpServer()` 會自動讀取上游的 Zod / JSON Schema，生成對應的 TypeScript 型別宣告，並對外只暴露一個 `code` 工具。你還可以透過自訂描述中的 `{{types}}` 與 `{{example}}` 佔位符來控制提示格式。

```ts
import { DynamicWorkerExecutor } from "@cloudflare/codemode";
import { codeMcpServer } from "@cloudflare/codemode/mcp";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { createLegacyMcpHandler } from "agents/mcp";
import { z } from "zod";

function createOrderServer() {
  const server = new McpServer({ name: "orders", version: "1.0.0" });
  server.registerTool(
    "get_order",
    {
      description: "Get an order by ID",
      inputSchema: { orderId: z.string().describe("Order ID") },
    },
    async ({ orderId }) => ({
      structuredContent: { id: orderId, status: "processing" },
      content: [{ type: "text", text: JSON.stringify({ id: orderId, status: "processing" }) }],
    }),
  );
  return server;
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const upstream = createOrderServer();
    const executor = new DynamicWorkerExecutor({ loader: env.LOADER });
    const server = await codeMcpServer({ server: upstream, executor });
    return createLegacyMcpHandler(server, { route: "/mcp" })(request, env, ctx);
  },
} satisfies ExportedHandler<Env>;
```

在 `code` 工具中，LLM 只需寫出一段非同步箭頭函式，就能像一般 JavaScript 一樣進行迴圈、篩選與例外處理（上游 MCP 錯誤會直接轉為可 `catch` 的 JS 例外）：

```js
async () => {
  const projects = await codemode.list_projects({ status: "active" });
  const blocked = [];
  for (const project of projects) {
    const tasks = await codemode.list_tasks({ projectId: project.id });
    blocked.push(...tasks.filter((t) => t.status === "blocked"));
  }
  return blocked;
};
```

### 模式 B：發佈大型 OpenAPI 服務（`openApiMcpServer`）

當 OpenAPI 3.x 文件包含數千個路由時，就算轉成 TypeScript 宣告也會塞爆提示詞。`openApiMcpServer()` 將整份 OpenAPI 文件保留在沙盒內部：

1. **`search` 工具：** 模型撰寫 JavaScript 查詢 `codemode.spec()` 來探索路徑、HTTP 方法與參數。本地的 OpenAPI `$ref` 參照會在沙盒內自動解析（外部參照則維持未解析狀態），且探索過程**不會發起任何實際 API 請求**。
2. **`execute` 工具：** 確認目標端點後，模型透過 `codemode.request({ method, path, query, body, contentType, rawBody })` 發起 API 呼叫、組合多個回傳結果，並只將精煉後的資料傳回。

---

## 4. 如何在不污染上下文的情況下處理大型資料？

Code Mode MCP 最核心的工程價值，在於同時解決了輸入端的**大型規格膨脹**與輸出端的**大型資料回傳污染**。

<figure class="mfig">
  <img src="/images/cloudflare-codemode-mcp-server/fig03-worker-loader-flow-zh-hant.svg" alt="資料流圖：展示 DynamicWorkerExecutor、env.LOADER V8 Isolate、ToolDispatcher RPC 與 6000 Token 輸出過濾機制" loading="lazy" />
  <figcaption>圖 3 — <code>DynamicWorkerExecutor</code> 內部的大型資料隔離機制：龐大的 OpenAPI 規格與數 MB 的原始 API 回應都留在 V8 Isolate 內處理，只有精簡後的摘要會回到 LLM 上下文視窗。</figcaption>
</figure>

在傳統 MCP 架構中，呼叫一次 `GET /orders?limit=100` 就會把 100 筆包含冗長中繼欄位與時間戳記的完整 JSON 倒進 LLM 對話歷史裡；若要翻頁 5 次，500 筆原始紀錄就會直接淹沒上下文，造成推理費用暴增與「迷失在中間（Lost-in-the-middle）」的準確率下降。

Code Mode MCP 透過三道防線鎖住大型資料：

1. **沙盒內過濾、映射與分頁聚合：** 由於生成的腳本在具備完整 JavaScript 運算能力的 V8 Isolate 中執行，模型可以先抓取 500 筆資料、篩選出 `status === "blocked"`、計算總數，最後只回傳 `{ totalBlocked: 3, ids: ["ord_12", "ord_44", "ord_91"] }`。高達 99% 的原始 JSON 根本不會進入 LLM 視窗。
2. **智慧結構化拆封：** 在 `codeMcpServer()` 中，若上游工具回傳 `structuredContent`，Code Mode 會直接將該物件暴露給腳本；純文字內容則會自動串接並嘗試解析為 JSON，兼顧開發體驗與資料處理效率。
3. **約 6,000 Tokens 的輸出截斷防線：** 作為最後一道防護，`@cloudflare/codemode/mcp` 會將最終回傳給 MCP 用戶端的結果限制在約 **6,000 個估算 Tokens** 內，超出部分會標記 `--- TRUNCATED ---`。官方文件特別提醒，截斷是在執行完成後才發生，並不能減少已經執行的 API 負載，因此應在提示詞中引導模型於沙盒內先完成欄位篩選、聚合或分頁。

---

## 5. 沙盒安全邊界與授權控管

在伺服器上執行模型生成的程式碼，最直接的疑慮就是：*如果腳本被 Prompt Injection 誘導，去存取內網或竊取 API 金鑰怎麼辦？*

`DynamicWorkerExecutor` 預設採用多層縱深防禦：

- **預設封鎖對外連線（`globalOutbound: null`）：** `DynamicWorkerExecutor` 預設將 `globalOutbound` 設為 `null`，徹底禁用沙盒內的 `fetch()` 與 `connect()`。生成程式碼無法直接連向公網或內部 VPC，所有外部通訊都必須透過 `ToolDispatcher` RPC 呼叫宿主端開放的介面。
- **憑證永不進入沙盒：** 在 `openApiMcpServer()` 範例中，宿主 Worker 會讀取 `Authorization: Bearer ...` 標頭並將其封裝在宿主端的 `request()` 回呼內。沙盒內的腳本完全接觸不到 Token——就算刻意 `console.log` 或拋出錯誤也不會外洩。
- **路徑與來源驗證：** 由於模型會傳入 `options.path` 給 `codemode.request()`，宿主端回呼必須強制檢查 `options.path.startsWith("/")` 並拼接至固定的 `API_ORIGIN`，絕不可接受任意外部網域。
- **無狀態 MCP 與持久型 `CodemodeRuntime` 的取捨：** `codeMcpServer()` 與 `openApiMcpServer()` 都不支援在腳本執行中途暫停等待人工逐筆核准。如果你的業務包含高風險寫入操作，除了在宿主端回呼內強制驗證權限外，也可改用 `@cloudflare/codemode` 提供的 `CodemodeRuntime`（基於 `DurableObject`），取得原生的 `approve()`、`reject()`、`rollback()` 與稽核紀錄能力。

---

## 6. 部署設定與實務選型建議

要在 Cloudflare Workers 上部署 Code Mode MCP Server，只需安裝 `@cloudflare/codemode`、`agents`、`@modelcontextprotocol/sdk` 與 `zod`，並在 `wrangler.jsonc` 加入 `nodejs_compat` 與 `worker_loaders` 綁定：

```jsonc
{
  "name": "codemode-mcp-server",
  "main": "src/server.ts",
  "compatibility_date": "2026-12-13",
  "compatibility_flags": ["nodejs_compat"],
  "worker_loaders": [
    { "binding": "LOADER" }
  ]
}
```

**實務上何時該採用 Code Mode MCP？**
- **選用 `codeMcpServer()`：** 當你的 MCP Server 擁有 5–50 個工具，且 Agent 經常需要對回傳資料做迴圈、過濾或多步驟串接時。
- **選用 `openApiMcpServer()`：** 當你需要對外開放大型 OpenAPI 3.x 服務（數百至數千個端點），或 API 回傳的 JSON 資料量龐大、極易撐爆上下文視窗時。
- **維持傳統 MCP 工具：** 僅當系統只有 1–3 個極簡單、單輪即可完成，且高度依賴用戶端 UI 逐次彈窗確認的操作時，才適合保留傳統單一工具模式。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://developers.cloudflare.com/agents/model-context-protocol/guides/build-codemode-mcp-server/" target="_blank" rel="noopener noreferrer">Build a Code Mode MCP server</a> · <a href="https://developers.cloudflare.com/agents/tools/codemode/api-reference/" target="_blank" rel="noopener noreferrer">Code Mode API reference</a> · <a href="https://blog.cloudflare.com/code-mode-mcp/" target="_blank" rel="noopener noreferrer">Code Mode: give agents an entire API in 1,000 tokens</a> · <a href="https://blog.cloudflare.com/code-mode/" target="_blank" rel="noopener noreferrer">Code Mode: the better way to use MCP</a></p>
