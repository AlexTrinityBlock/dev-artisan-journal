---
title: "別讓工具箱裝滿：Agent 動態載入工具的雙架構實戰（MCP + OpenAI Tool Search）"
description: "深入解析 MCP Client Best Practices (2026-07-28) 與 OpenAI Tool Search API：如何以漸進式探索、Namespace 分組、沙盒程式化呼叫與 Context 尾端注入，解決 150K Token 工具定義膨脹與 Prompt Cache 失效問題。"
pubDate: 2026-12-11
category: "Agent Engineering"
tags: ["mcp", "openai", "tool-search", "agent-engineering", "context-window", "prompt-caching"]
featured: false
author: "Alex Trinity"
readTime: "12 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "結合 MCP 與 OpenAI Developers 標誌的編輯風封面，呈現從 150K 降至 2K tokens 的動態工具載入架構"
---

# 別讓工具箱裝滿：Agent 動態載入工具的雙架構實戰（MCP + OpenAI Tool Search）

想像你請一位資深工程師修繕一台伺服器，卻在開工前先把整座五金行連同所有貨架、說明書與螺絲規格表全數搬進機房。這正是多數生產級 AI Agent 目前面臨的困境：當 Agent 串接數十個 MCP Server 與上百個工具時，若在對話一開始就把所有 JSON Schema 塞進 Context Window，光是工具定義本身就會消耗約 **150,000 tokens**——還沒開始推理，視窗就已經半滿。這不僅大幅推高首字延遲（TTFT）與 Token 帳單，更會嚴重稀釋模型在相似工具之間的選擇準確率。別讓工具箱裝滿，才是 Agent 走向規模化的第一條設計準則。

<p class="mfig-source-note"><span class="mfig-source-label">原始資料來源</span> <a href="https://modelcontextprotocol.io/docs/2026-07-28/develop/clients/client-best-practices">Model Context Protocol: Client Best Practices (2026-07-28)</a> · <a href="https://developers.openai.com/api/docs/guides/tools-tool-search">OpenAI API Guide: Tool search</a>（<a href="https://developers.openai.com/api/docs/guides/tools-tool-search?hl=zh-TW">zh-TW 檢視</a>）</p>

<figure class="mfig-frame"><img src="/images/dynamic-tools/official-mcp-progressive-discovery.svg" alt="MCP 官方架構比較圖：預載全部工具定義消耗約 150,000 tokens，漸進式探索僅需約 2,000 tokens" width="760" height="440" loading="eager" /><figcaption>FIG 01 // MCP 2026-07-28 官方比較圖：一次載入所有工具定義會消耗約 150,000 tokens，而漸進式探索僅載入任務所需工具，將消耗降至約 2,000 tokens。</figcaption></figure>

## 為什麼「預載所有工具」會在規模化時失效

在只有 5 到 10 個工具的原型階段，將全部工具定義直接放進 System Prompt 或 API 的 `tools` 陣列是最直覺、也最穩定的做法。然而，根據 **Model Context Protocol (MCP) Client Best Practices (`2026-07-28`)** 的實務歸納，一旦工具生態系跨過企業級整合的門檻，傳統的「全量預載（Eager Loading）」模式會立刻撞上兩大結構性瓶頸：

1. **工具定義預載膨脹（Tool Definition Bloat）**：每個工具都帶有函式名稱、詳細說明、`inputSchema`、列舉值與參數描述。當系統連接數十台伺服器、數百個工具時，靜態 Schema 輕鬆突破 100K–150K tokens。模型每次推論都必須重新消化這批與當前任務無關的規格書，不僅造成延遲飆升，也會因注意力分散而提高參數填錯或選錯工具的機率。
2. **中間結果反覆經過模型 Context（Intermediate Result Churn）**：當 Agent 需要串接多個工具（例如先查日誌、過濾錯誤、比對使用者紀錄，再建立工單）時，若採用傳統的逐次呼叫模式，每一次工具回傳的龐大 Payload（動輒數萬 tokens 的 JSON 或純文字）都必須完整寫入模型 Context，再由模型讀完後決定下一步。這種「資料往復經過 LLM」的架構，很快就會把剩餘的 Context Window 耗盡。

那麼，什麼時候該從「全部預載」切換為「動態載入」？MCP 官方給出了一個極具參考價值的 **Context Window 1%–5% 門檻原則**：

- **低於 Context Window 的 1%**：直接載入所有工具定義，無需引入額外的探索延遲或架構複雜度。
- **達到 Context Window 的 1%–5% 以上**：例如在 200K Context Window 中工具定義開始超過 2K–10K tokens，就應該切換為**漸進式探索（Progressive Tool Discovery）**或平台原生的動態載入機制，把 Context 留給真正需要處理的對話與推論狀態。

## MCP Progressive Tool Discovery（漸進式工具探索）

MCP Client Best Practices (`2026-07-28`) 提出一套標準化的客戶端模式：與其一次把整套目錄塞給模型，不如讓 Host 僅暴露極少量的「探索型中繼工具（Meta-tools）」，讓模型依任務需求逐步展開細節。

### 三層探索模式（Catalog → Inspect → Execute）

這套模式將工具的認知與呼叫拆解為三個清晰的階層：

- **Layer 1 — Catalog（目錄檢索）**：Host 提供 `search_tools({ query })` 工具。模型只需輸入自然語言或關鍵字查詢，系統便只回傳符合條件的工具名稱與單行簡短描述（One-line summary），完全不附帶龐大的 JSON Schema，Token 消耗極低。
- **Layer 2 — Inspect（規格檢視）**：當模型鎖定候選工具後，呼叫 `get_tool_details({ name })` 取得該單一工具的完整 `inputSchema`、選用的 `outputSchema` 與完整說明文件，確認參數格式後再行準備呼叫。
- **Layer 3 — Execute（正式執行）**：模型透過標準的 `tools/call`（或代理呼叫機制）正式觸發該工具並取得執行結果。

在底層的檢索實作上，Host 可以依規模與延遲預算靈活選擇策略：
- **關鍵字檢索**：使用 BM25 或正規表達式（Regex）比對工具名稱與描述，零額外模型成本且延遲極低。
- **向量語意檢索（Embedding）**：將工具描述預先向量化，解決同義詞或跨領域術語的搜尋落差。
- **小型 Subagent 篩選**：交由輕量級模型（如 Claude Haiku 或 Gemini Flash）在獨立 Context 中從完整清單挑選候選工具。
- **Hybrid 混合檢索**：結合 BM25 精確比對與向量語意排序，兼顧關鍵字命中與語意理解。
- **平台原生 Tool Search**：若底層模型供應商已提供原生搜尋工具（如 OpenAI Responses API 或 Anthropic 的 Tool Search 功能），Host 可直接橋接並交由平台端執行探索。

### 動態伺服器管理與快取失效控制

在企業環境中，工具往往分散在多台可插拔的 MCP Server 上。MCP `2026-07-28` 規範建議 Host 進一步將伺服器啟閉也納入生命週期管理：

1. **按需探索與掛載**：透過 `search_available_servers` 尋找可用的 MCP Server，再由 `enable_server` 啟動連線、執行 `server/discover` 並呼叫 `tools/list` 取得該伺服器的工具清單。
2. **對話邊界回收**：在任務結束或對話邊界適時呼叫 `disable_server`，釋放連線資源並避免閒置工具持續佔用後續狀態。
3. **快取與即時失效（Cache Invalidation）**：為了避免每次查詢都重拉 `tools/list`，Host 應為工具目錄與定義設定 `ttlMs` 與 `cacheScope`（例如區分租戶、使用者或工作區），同時透過 `subscriptions/listen` 訂閱伺服器的 `toolsListChanged: true` 能力，在收到 `notifications/tools/list_changed` 通知時立即讓過期快取失效，確保動態擴充或權限變更即時生效。

### Prompt Cache 保護：別讓省下來的 Token 變成重算帳單

動態載入工具時最容易踩到的隱形地雷，就是 **破壞 Prefix Cache（前綴快取）**。現代 LLM API 的 Prompt Caching 高度依賴請求前綴（包含 System Prompt 與 `tools` 陣列）的位元組級完全一致。如果在對話中途隨意增刪、修改或重新排序 `tools` 陣列，該位置之後的所有快取都會瞬間失效，導致整個對話歷史必須以全額重新計費，成本往往遠高於省下的工具定義 Token。

MCP Client Best Practices 提供了兩種有效的保護策略：
- **將新發現的工具附加在 Cache Breakpoint 之後**：保持前置 System Prompt 與基礎工具陣列固定不變，僅在快取斷點（Cache Breakpoint）之後的近期訊息或尾端區塊注入新載入的工具定義。
- **統一透過穩定的 Meta-tool 代理呼叫**：完全不動 `tools` 陣列，只註冊單一且結構永不變動的 `call_tool({ name, args })` 代理工具。所有經由 `search_tools` 與 `get_tool_details` 探索到的工具，都由 `call_tool` 負責轉發給對應的 MCP Server 執行，讓整個會話的 `tools` 陣列始終維持 100% 快取命中。

<figure class="mfig-frame"><img src="/images/dynamic-tools/fig01-mcp-3layer-discovery.zh-hant.svg" alt="MCP 三層漸進式工具探索、動態伺服器生命週期與 Prompt Cache 保護機制圖解" width="960" height="460" loading="lazy" /><figcaption>FIG 02 // MCP 三層漸進式探索（目錄 → 檢視 → 執行）、動態伺服器生命週期管理與 Prompt Cache 保護機制。</figcaption></figure>

## MCP Programmatic Tool Calling / Code Mode（程式化工具呼叫）

解決了「工具定義膨脹」之後，第二個瓶頸——**龐大的中間結果反覆經過模型 Context**——就需要靠 **Programmatic Tool Calling（程式化工具呼叫，又稱 Code Mode）** 來徹底根治。

在 Code Mode 架構下，模型不再一步一步呼叫工具並等待每個 JSON 回傳，而是改為**撰寫一小段可執行的控制腳本**，把迴圈、資料過濾、聚合與條件判斷全部推入沙盒中一次性完成：

1. **將 MCP Schema 編譯為型別化函式**：Host 讀取各個 MCP Server 的工具定義，搭配選用的 `outputSchema`（若伺服器未提供 `outputSchema`，則可透過小型模型執行的 `extract(value, ExpectedType)` 輔助函式萃取結構化欄位），將其編譯為沙盒環境內可直接呼叫的型別化 API（例如 `logging_getLogs` 與 `ticketing_createIssue`）。
2. **輕量沙盒執行**：業界常見的隔離執行環境包含 **Deno**、**isolated-vm**、**Monty**、**pctx** 或 **Wasmtime**。模型只需撰寫約 200 tokens 的腳本，在沙盒內直接完成「抓取大量日誌 → 過濾特定錯誤碼 → 批次建立工單」的完整邏輯，最後僅將精簡的 `console.log` 摘要（例如約 15 tokens）回傳給模型。
3. **安全隔離與錯誤處理**：沙盒必須處於**無直接網路連線、且不暴露任何 API 金鑰或使用者憑證**的狀態。所有工具呼叫都必須透過 **Host Broker（宿主代理）** 轉發，由 Broker 執行三項關鍵防護：
   - **逐次呼叫授權（Per-call Authorization）**：驗證腳本是否有權限呼叫該工具與目標參數。
   - **跨伺服器不可信輸入審查**：防止來自某個 MCP Server 的惡意資料在腳本中引發對另一台伺服器的 Prompt Injection 或資料外洩。
   - **資源與逾時上限**：限制 CPU、記憶體與最大呼叫次數，同時將 MCP 工具回傳的 `isError: true` 轉換為沙盒內的標準例外（Exception），讓模型撰寫的腳本能以 `try` / `catch` 優雅復原或重試。

<figure class="mfig-frame"><img src="/images/dynamic-tools/official-mcp-programmatic-calling.svg" alt="MCP 官方比較圖：直接呼叫消耗超過 100K tokens，程式化呼叫僅用約 200-token 腳本與約 15-token 摘要" width="900" height="900" loading="lazy" /><figcaption>FIG 03 // MCP 2026-07-28 官方比較圖：直接呼叫會讓 ~100K+ tokens 中間結果經過模型，程式化呼叫則在沙盒執行 ~200-token 腳本並只回傳 ~15-token 摘要。</figcaption></figure>

## OpenAI Tool Search（`gpt-5.4+` Responses API 與 Agents API）

除了 MCP 在客戶端協議層定義的漸進式探索與 Code Mode，模型供應商也開始在推論 API 層提供原生支援。**OpenAI Tool Search**（支援 `gpt-5.4` 及後續機型，官方指南範例以 `gpt-6.2-astra` / `gpt-6-astra` 示範）正是針對 Responses API 與 Agents API 打造的原生動態工具載入機制。

<figure class="mfig-frame"><img src="/images/dynamic-tools/official-openai-tool-search-og.avif" alt="OpenAI Developers 官方 Tool search 指南封面圖" width="1200" height="630" loading="lazy" /><figcaption>FIG 04 // OpenAI Developers 官方《Tool search》技術指南封面視覺。</figcaption></figure>

### 核心設定：`tool_search`、`defer_loading` 與 `namespace`

要在 OpenAI Responses API 啟用動態載入，開發者只需兩步：在 `tools` 陣列加入 `{"type": "tool_search"}`，並對需要延遲載入的工具或 MCP Server 標記 `"defer_loading": true`。

這裡有一個非常關鍵的架構細節：**Namespace（命名空間，`"type": "namespace"`）**。
- 如果你單獨對一個頂層函式（Function Tool）設定 `"defer_loading": true`，該函式的 `name` 與 `description` 依然會在請求開始時暴露給模型，僅有 `parameters`（參數 Schema）會被延遲載入。
- 因此，OpenAI 官方明確建議**將延遲載入的函式分組至 `namespace` 或 MCP Server 之中**，且每個 Namespace 建議維持**少於 10 個函式**。採用 Namespace 分組後，請求開始時模型只看得到 Namespace 或 Server 層級的 `name` 與 `description`，底下的所有函式細節都會被完全隱藏，直到模型透過 `tool_search` 搜尋並載入為止。

以下是一個精簡的 Python Responses API 設定範例，展示如何搭配 `tool_search` 與 `namespace` 進行延遲載入：

```python
from openai import OpenAI

client = OpenAI()

response = client.responses.create(
    model="gpt-5.4",
    input="查詢訂單 ORD-2026-8812 的出貨狀態，並檢查客戶是否為 VIP。",
    tools=[
        {"type": "tool_search"},
        {
            "type": "namespace",
            "name": "crm_orders",
            "description": "客戶關係管理與訂單出貨狀態查詢工具組",
            "tools": [
                {
                    "type": "function",
                    "name": "get_order_status",
                    "description": "依訂單編號查詢即時物流與出貨進度",
                    "defer_loading": True,
                    "parameters": {
                        "type": "object",
                        "properties": {
                            "order_id": {"type": "string"}
                        },
                        "required": ["order_id"]
                    }
                },
                {
                    "type": "function",
                    "name": "get_customer_tier",
                    "description": "查詢客戶會員等級與 VIP 資格",
                    "defer_loading": True,
                    "parameters": {
                        "type": "object",
                        "properties": {
                            "customer_id": {"type": "string"}
                        },
                        "required": ["customer_id"]
                    }
                }
            ]
        }
    ]
)
```

### Hosted（`server`）與 Client-Executed（`client`）雙執行模式

OpenAI Tool Search 支援兩種截然不同的搜尋執行模式，讓開發者能在「開箱即用」與「完全自訂檢索邏輯」之間自由切換：

1. **Hosted Tool Search（`execution: "server"`，預設模式）**：
   模型決定要搜尋工具時，會產生一個內部的 `tool_search_call`（例如帶著查詢詞或目標 Namespace），並由 **OpenAI 伺服器端** 自動從你傳入的所有 `defer_loading: true` 工具中檢索符合項目，透過 `tool_search_output` 將完整定義載入 Context 後繼續推論，開發者無須撰寫任何搜尋邏輯。
2. **Client-Executed Tool Search（`execution: "client"`）**：
   適用於工具庫極度龐大（例如上千個私有工具）、或必須依賴公司內部權限系統與自建向量資料庫進行篩選的場景。在這個模式下，模型發出 `tool_search_call` 後，API 會將搜尋請求交還給你的應用程式端；開發者執行自訂的 BM25、Embedding 或權限過濾後，再將篩選出的工具定義回傳給 API 繼續執行。

### Context 尾端注入、`additional_tools` 與 Agents API 自動探索

在快取設計上，OpenAI 與 MCP 不謀而合地採用了**追加式設計（Append-only）**：當 `tool_search` 找到並載入新工具時，平台會將工具定義**注入至 Context 尾端（End of Context）**，而不是回頭修改對話開頭的 `tools` 陣列。這種設計完整保留了請求前綴的 **Prompt Prefix Cache**；官方同時提醒，開發者切勿在後續輪次手動移除已載入的歷史工具定義，否則會直接破壞該點之後的所有快取。

此外，對於需要在多個階段動態補充特定工具的進階場景，OpenAI 也支援透過 `additional_tools` 進行管理；而若你使用的是 **OpenAI Agents API**，當 Agent 掛載 MCP Server 時，框架亦支援自動化的工具探索與延遲載入流程，大幅降低手動維護 `tool_search` 迴圈的開發負擔。

<figure class="mfig-frame"><img src="/images/dynamic-tools/fig02-openai-tool-search-modes.zh-hant.svg" alt="OpenAI Tool Search 雙執行模式（Server vs Client）與 Context 尾端注入快取保護圖解" width="960" height="480" loading="lazy" /><figcaption>FIG 05 // OpenAI Tool Search 架構：Namespace（&lt;10 個函式）延遲載入、Server/Client 雙模式探索，以及透過 Context 尾端注入保留 Prefix Cache。</figcaption></figure>

## 實戰選型對照表與結語

MCP Client Best Practices (`2026-07-28`) 與 OpenAI Tool Search 並非互斥的競爭關係，而是分別站在**客戶端協議層**與**模型推論 API 層**解決同一個規模化難題。在實際架構選型時，可以參考以下對照表來決定最適合團隊的組合：

| 評估維度 | MCP Progressive Discovery | MCP Code Mode（沙盒程式化） | OpenAI Tool Search (`server` / `client`) |
| :--- | :--- | :--- | :--- |
| **核心解決的問題** | 工具定義過多（150K → 2K tokens）與多 Server 動態管理 | 多步驟呼叫時，龐大中間結果反覆佔用 Context | 原生 API 層的延遲載入、搜尋與快取保留 |
| **適用模型與生態系** | 跨模型、跨供應商通用（任何支援 MCP 的 Host） | 具備良好寫程式能力的模型，搭配 MCP Host | OpenAI `gpt-5.4+` Responses API / Agents API |
| **工具組織單位** | `search_tools` 目錄 + 動態掛載的 MCP Server | 編譯進沙盒的型別化函式 + Host Broker | `namespace`（建議 &lt;10 個函式）或 MCP Server |
| **Prompt Cache 保護** | 附加於 Cache Breakpoint 之後，或使用 `call_tool` meta-tool | 僅註冊沙盒執行工具，工具介面極度穩定 | Context 尾端注入新定義，保留完整 Prefix Cache |
| **額外基礎設施需求** | 需實作搜尋索引、TTL 快取與列表變更訂閱 | 需維護隔離沙盒（Deno / Wasmtime 等）與 Broker 權限審查 | `server` 模式零額外設施；`client` 模式需自建檢索端點 |
| **最佳實務組合** | 工具數量達 Context 1%–5% 時的跨平台標準解法 | 處理大量日誌、報表聚合或批次 API 操作時必備 | 以 OpenAI 為主力推論引擎時，最輕量的原生動態載入 |

回到最初的原則：**別讓工具箱裝滿**。當你的 Agent 還只有幾個核心工具時，保持單純、直接預載是最好的選擇；一旦工具定義開始逼近 Context Window 的 1%–5%，就是導入動態載入的明確訊號。如果是純 OpenAI 技術棧，優先啟用 `tool_search` 搭配小於 10 個函式的 `namespace`；若是跨模型、多供應商的 MCP 系統，則結合三層漸進式探索與 `call_tool` / Cache Breakpoint 保護，並在面對大量資料流轉時進一步導入 Code Mode 沙盒。把有限的 Context Window 留給真正的思考與決策，Agent 才能在企業級複雜度下維持又快、又準、又省的穩定表現。

<p class="mfig-source-note"><span class="mfig-source-label">參考資料與官方文件</span> <a href="https://modelcontextprotocol.io/docs/2026-07-28/develop/clients/client-best-practices">Model Context Protocol: Client Best Practices (2026-07-28)</a> · <a href="https://developers.openai.com/api/docs/guides/tools-tool-search">OpenAI API Guide: Tool search</a>（<a href="https://developers.openai.com/api/docs/guides/tools-tool-search?hl=zh-TW">zh-TW 檢視</a>）</p>
