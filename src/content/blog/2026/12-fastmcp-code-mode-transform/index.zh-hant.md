---
title: "FastMCP Code Mode Transform 深度解析：解決大型工具目錄、海量資料傳輸與 Code Mode MCP 演進"
description: "深入解析 FastMCP 3.1 的 CodeMode Transform：如何透過漸進式工具探索（BM25 Search、GetSchemas、GetTags）消除 Context 膨脹、如何利用 Pydantic Monty 的 Rust 微型沙盒在單次執行中過濾與聚合大型資料集，以及它如何橋接 Cloudflare V8 Code Mode 與 Python MCP 生態。"
pubDate: 2026-12-13T07:42:53+01:00
category: "AI Engineering"
tags: ["FastMCP", "MCP", "Code Mode", "Pydantic Monty", "AI Agents", "Python", "Sandbox", "LLM"]
keywords: ["FastMCP CodeMode", "FastMCP transforms 轉換器", "Code Mode MCP", "Model Context Protocol 模型上下文協定", "MontySandboxProvider", "Pydantic Monty Python 沙盒", "漸進式工具探索 Progressive Discovery", "BM25 工具搜尋", "MCP Context 膨脹", "LLM 工具呼叫延遲 Round-Trip Latency", "Cloudflare Code Mode V8", "Anthropic code execution with MCP", "CodeModeClient FastMCP", "ClientGroup 多伺服器 MCP", "MCP Meta-tools 中繼工具", "LLM 大型資料過濾聚合", "AI Agent 工具編排", "FastMCP 3.1.0"]
featured: false
author: "Alex.Hsiao"
readTime: "12 分鐘閱讀"
cardImage: ./cover.webp
cardImageAlt: "FastMCP Code Mode Transform 專題封面，呈現漸進式工具探索與 Pydantic Monty Python 微型沙盒的架構橋接"
---

# FastMCP Code Mode Transform 深度解析：解決大型工具目錄、海量資料傳輸與 Code Mode MCP 演進

當 **Model Context Protocol（MCP，模型上下文協定）** 剛開始普及時，將 AI Agent 接到十幾個工具非常輕鬆：註冊好函式，MCP Server 把每個工具的名稱、描述與完整 JSON Schema 一次送給模型，大語言模型（LLM）每回合挑選一個工具呼叫即可。

然而一旦進入企業級規模——面對數百個資料庫、SaaS、雲端基礎設施與內部 API 工具——這種傳統迴圈會在兩個地方撞牆。第一，開局就把數百份冗長的 JSON Schema 塞進提示詞（Prompt），使用者都還沒提問就先燒掉數萬個 Token；第二，任何多步驟任務都會被迫在 LLM 的 Context Window 裡來回進行**往返呼叫（Round-Trip）**：先撈出 500 筆資料、把 500 筆資料全部倒進提示詞、讓 LLM 篩選、再逐筆呼叫下一個工具，週而復始。

**FastMCP 3.1.0** 推出的 `CodeMode` 轉換器（`fastmcp.experimental.transforms.code_mode`），正是為了解決這兩個瓶頸——而且**完全不需要改寫任何既有的工具函式**。`CodeMode` 會將原本龐大的工具目錄包裝成精簡的**中繼工具（Meta-tools）**，讓 LLM 按需探索工具並撰寫 Python 腳本，直接在隔離的 **Pydantic Monty** 微型沙盒內完成迴圈、過濾、Join 與聚合運算。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://gofastmcp.com/docs/servers/transforms/code-mode" target="_blank" rel="noopener noreferrer">Code Mode - FastMCP</a> · <a href="https://github.com/PrefectHQ/fastmcp" target="_blank" rel="noopener noreferrer">PrefectHQ/fastmcp</a> · <a href="https://blog.cloudflare.com/code-mode/" target="_blank" rel="noopener noreferrer">Code Mode (Cloudflare Blog)</a> · <a href="https://www.anthropic.com/engineering/code-execution-with-mcp" target="_blank" rel="noopener noreferrer">Code Execution with MCP (Anthropic)</a> · <a href="https://github.com/pydantic/monty" target="_blank" rel="noopener noreferrer">pydantic/monty</a></p>

<figure class="mfig">
  <img src="/images/fastmcp-code-mode-transform/fig01-fastmcp-official.avif" alt="FastMCP 官方專案視覺與 PrefectHQ/fastmcp 生態系概覽" loading="lazy" />
  <figcaption>圖 1 — FastMCP（<code>PrefectHQ/fastmcp</code>）在 v3.1.0 引入實驗性的 <code>CodeMode</code> Transform，讓任何標準 Python MCP Server 無痛升級為支援漸進式探索與沙盒程式執行的架構。來源：<a href="https://gofastmcp.com/docs/servers/transforms/code-mode" target="_blank" rel="noopener noreferrer">gofastmcp.com/docs/servers/transforms/code-mode</a>。</figcaption>
</figure>

---

## 1. 核心觀念白話導讀與術語速查表

在拆解 FastMCP 的實作細節前，先用白話釐清 Code Mode 架構中的關鍵術語：

- **MCP（Model Context Protocol，模型上下文協定）：** 讓 AI 客戶端（如 Claude Desktop、Cursor 或自建 Agent 框架）透過統一的 JSON-RPC 介面，探索並呼叫外部伺服器工具、資源與提示詞的開放標準。
- **Transform（轉換器）：** FastMCP 提供的可組合中介層（透過 `FastMCP(..., transforms=[...])` 掛載），能在不修改底層 `@mcp.tool` Python 函式的前提下，改變工具對外暴露與執行的方式。
- **Meta-tool（中繼工具）：** 用來「搜尋、查詢規格或執行其他工具」的高階工具。啟用 `CodeMode` 後，LLM 看到的不再是數百個業務工具，而是 `search`、`get_schema` 與 `execute` 等中繼工具。
- **Progressive Discovery（漸進式探索）：** 分階段按需載入工具資訊——先看名稱與一行摘要，再查精簡參數簽章，必要時才讀取完整 JSON Schema——避免開局就把整個目錄倒進 Context。
- **JSON Schema：** 描述工具輸入參數名稱、型別、列舉（Literal）允許值、預設值與回傳結構的機器可讀規格合約。
- **BM25（Best Matching 25）：** 經典且輕量的關鍵字相關性排序演算法，FastMCP 內建的 `Search` 工具預設使用 BM25 來比對自然語言查詢與工具名稱／描述。
- **Context Bloat（上下文膨脹）：** 因提示詞塞滿未使用的工具 Schema 與龐大的中間工具回傳資料，導致 Token 成本暴增與模型推理品質下降的現象。
- **Round-Trip Latency（往返延遲）：** Agent 每呼叫一次工具就必須等待結果傳回 LLM、讓模型重新思考再發出下一次呼叫的累積時間與 API 成本。
- **SandboxProvider：** FastMCP 定義的沙盒介面協定，用來安全隔離執行 LLM 產生的未知 Python 程式碼（絕不能直接用原生 `exec()`）。
- **Monty（`pydantic-monty`）：** Pydantic 團隊以 Rust 編寫的極簡安全 Python 直譯器（`pydantic/monty`）。不同於啟動動輒數百毫秒的 Docker 容器，Monty 具備亞毫秒級（`<1ms`）啟動速度，並強制執行記憶體、時間與遞迴深度上限。

### 術語速查表

| 術語 | 白話意義 | 在 FastMCP Code Mode 中的角色 |
| :--- | :--- | :--- |
| **MCP** | AI 與外部工具溝通的標準協定 | 定義 `tools/list` 與 `tools/call` |
| **Transform** | 非侵入式的伺服器包裝層 | 免改 `@mcp.tool` 程式碼即可切換為中繼工具 |
| **Meta-tool** | 用來探索或驅動其他工具的工具 | `search`、`get_schema`、`get_tags`、`list_tools`、`execute` |
| **Progressive Discovery** | 分階段按需載入工具規格 | 將開局 Schema 消耗從數萬 Token 壓低至 ~1k |
| **BM25** | 關鍵字相關性排序演算法 | 驅動 `Search` 在大型工具目錄中精準檢索 |
| **Monty (`pydantic-monty`)** | Rust 實作的 Python 微型沙盒 | `MontySandboxProvider` 的預設執行引擎，具 `<1ms` 啟動與資源上限 |
| **Context Bloat** | 未使用的 Schema 與原始資料塞爆視窗 | 透過按需探索與沙盒內過濾徹底消除 |
| **Round-Trip Latency** | 每次工具呼叫都要等 LLM 來回一趟 | 透過在沙盒內執行 Python 迴圈一次串接多個工具來消除 |

---

## 2. Code Mode MCP 的演進：橋接 Cloudflare V8 與 Pydantic Monty

Code Mode 的概念並非憑空出現，而是源於 AI 工程界的一個共同洞察：**LLM 寫程式來編排工具的能力，遠勝於在幾十回合的 JSON 工具呼叫之間玩「傳話遊戲」。**

1. **Cloudflare 的 V8 Code Mode：** Cloudflare 在 [*Code Mode*](https://blog.cloudflare.com/code-mode/) 中率先提出此架構，證明面對動輒上千個端點的 Cloudflare API 時，與其把所有工具定義塞進破百萬 Token 的提示詞，不如只暴露極簡的探索與執行工具，讓 LLM 撰寫 TypeScript/JavaScript，並在具備嚴格 RPC 綁定的 **V8 Isolate（Dynamic Worker）** 中執行。
2. **Anthropic 的 Code Execution with MCP：** Anthropic 在 [*Code Execution with MCP*](https://www.anthropic.com/engineering/code-execution-with-mcp) 進一步驗證了這個模式，展示當 Agent 改用程式碼組合工具呼叫與過濾大型中間資料時，Token 消耗與執行效率都能獲得數量級的改善。
3. **Python 生態系的缺口：** 然而，絕大多數資料工程師、AI Agent 開發者與 MCP Server 作者使用的都是 **Python**，而非 JavaScript。過去要在 Python 環境安全執行 LLM 產生的程式碼，往往得依賴 Docker 容器、Firecracker microVM 或遠端沙盒微服務，帶來 200–1,000 ms 以上的冷啟動延遲與維運負擔。
4. **FastMCP + Pydantic Monty 的橋接：** FastMCP 的 `CodeMode` 正是將 Cloudflare 的架構思想落地到 Python MCP 生態的橋樑。它以零改寫的 `Transform` 介面，搭配由 Pydantic 團隊以 Rust 打造的 **`MontySandboxProvider`**（`pydantic-monty`），同時兼顧 V8 等級的啟動速度與隔離性、原生 Python `async/await` 語法，以及與既有 FastMCP Server / Client 的無縫整合。

| 比較維度 | 傳統 MCP | Cloudflare V8 Code Mode | FastMCP `CodeMode` (Monty) |
| :--- | :--- | :--- | :--- |
| **工具暴露方式** | 開局一次送出所有工具與完整 JSON Schema | 極簡搜尋 + 執行介面 | 可配置的中繼工具（`search`、`get_schema`、`execute`） |
| **LLM 撰寫的格式** | 每回合單筆 JSON 工具呼叫參數 | JavaScript / TypeScript | Python（搭配 `await call_tool()`） |
| **沙盒執行環境** | 無（由 Host 執行單次呼叫） | V8 Isolate（Dynamic Workers） | Rust 實作的 Python 微型沙盒（`pydantic-monty`） |
| **中間資料流向** | 每次都經過 LLM Context Window | 留在 V8 Isolate 記憶體內處理 | 留在 Monty 沙盒記憶體內處理 |
| **既有伺服器改造成本** | 基準線 | 需轉寫為相容 Worker 的 RPC 綁定 | **零改寫：** 加上 `transforms=[CodeMode()]` 即可 |

---

## 3. 零改寫包裝：`CodeMode` 如何轉換既有的 MCP Server

FastMCP 最優雅的設計之一，就是將 `CodeMode` 實作為**伺服器轉換器（Transform）**，而非要求開發者重寫工具定義。安裝擴充套件（`pip install "fastmcp[code-mode]"`）後，只需在既有的 `FastMCP` 實例掛上 `CodeMode()`：

```python
from fastmcp import FastMCP
from fastmcp.experimental.transforms.code_mode import CodeMode

mcp = FastMCP("Server", transforms=[CodeMode()])

@mcp.tool
def add(x: int, y: int) -> int:
    """Add two numbers."""
    return x + y

@mcp.tool
def multiply(x: int, y: int) -> int:
    """Multiply two numbers."""
    return x * y
```

你原本的 `@mcp.tool` 函式完全不用動。但當 MCP Client 連線並呼叫 `tools/list` 時，它不再直接看到 `add` 與 `multiply`，而是看到 `CodeMode` 提供的中繼工具（`search`、`get_schema`、`execute`）。底層工具依然存在於伺服器目錄中，當沙盒呼叫它們時，會透過當前請求的 Context 分派執行，並保留**完全相同的權限與授權檢查**。

<figure class="mfig">
  <img src="/images/fastmcp-code-mode-transform/fig02-fastmcp-transform-pipeline-zh-hant.svg" alt="架構圖展示 FastMCP CodeMode 如何將原始 MCP 工具轉換為漸進式探索中繼工具與 Monty 沙盒執行管線" loading="lazy" />
  <figcaption>圖 2 — FastMCP 的 <code>CodeMode</code> Transform 免改寫既有 <code>@mcp.tool</code> 函式，將原始工具目錄替換為按需探索的中繼工具，並透過 <code>MontySandboxProvider</code> 安全執行編排腳本。</figcaption>
</figure>

---

## 4. 漸進式探索（Progressive Discovery）：消除開局 Schema 膨脹

LLM 要寫出正確的 Python 呼叫程式碼，仍需先知道有哪些工具、以及參數長什麼樣子。FastMCP 將此設計為 **Token 消耗 vs. 往返次數（Round-Trips）** 的工程權衡：

- **探索階段越多** ＝ 浪費的 Token 越少（模型只拉取真正需要的規格），代價是多幾次 LLM 往返。
- **探索階段越少** ＝ 延遲更低，代價是開局送出較多未必用得上的 Schema Token。

預設情況下，`CodeMode` 採用**三階段（Three-Stage）**流程（`Search` → `GetSchemas` → `execute`），並內建四種可自由組合的探索工具與三種詳細程度（Detail Levels）。

### 探索工具的三種詳細程度

| 詳細程度 | 回傳內容 | Token 成本 | 適用時機 |
| :--- | :--- | :--- | :--- |
| **`"brief"`** | 工具名稱與一行摘要描述 | 最低 | 初步掃描目錄（`Search`、`ListTools` 預設值） |
| **`"detailed"`** | 精簡 Markdown：參數名、型別、Literal 允許值（最多 8 個）、預設值、必填標記，以及自動展開一層 `$ref`/`$defs` 物件欄位 | 中等 | 足以直接寫出正確程式碼（`GetSchemas` 預設值） |
| **`"full"`** | 完整原始 JSON Schema | 最高 | 參數結構深層巢狀、精簡格式不足時使用 |

### 內建探索工具與組合模式

1. **`Search`（預設啟用）：** 使用 **BM25 排序** 匹配自然語言查詢（例如 `search(query="math numbers")`），預設回傳 `"brief"` 摘要。支援 `default_limit` 限制回傳筆數、`tags` 分類篩選（包含 `"untagged"`），也可傳入自訂非同步 `search_fn` 替換成向量語意搜尋。
2. **`GetSchemas`（預設啟用）：** 針對指定工具名稱回傳 `"detailed"` 精簡 Markdown 規格，並自動沿著 `$ref` 展開一層 `$defs` 欄位（例如 `list[Card]` 會顯示為 `items (object[]): id, url, title, …`），大幅減少冗餘括號與 JSON 雜訊。
3. **`GetTags`（選用）：** 讓 LLM 依標籤瀏覽工具分類（`"brief"` 顯示標籤與數量，`"full"` 列出各標籤下的工具）。加入 `GetTags()` 可構成**四階段**漸進式揭露（`GetTags` → `Search` → `GetSchemas` → `execute`），特別適合大型企業目錄。
4. **`ListTools`（選用）：** 一次列出整個工具目錄。適合少於約 20 個工具的小型伺服器，省去多次搜尋往返。

若工具目錄較小，也可切換為**兩階段**（`Search(default_detail="detailed")` 搭配 `GetSchemas()` 作為 `"full"` 備援），或在極簡伺服器中採用**單階段**（`discovery_tools=[]`，直接把工具簽章寫進 `execute_description`）。

```python
from fastmcp import FastMCP
from fastmcp.experimental.transforms.code_mode import (
    CodeMode,
    GetSchemas,
    GetTags,
    Search,
)

# 適用於大型分類目錄的四階段漸進式探索配置
code_mode = CodeMode(
    discovery_tools=[
        GetTags(),
        Search(default_limit=5),
        GetSchemas(),
    ],
)

mcp = FastMCP("EnterpriseCatalog", transforms=[code_mode])
```

此外，探索工具存取目錄時會透過**請求作用域（Request-Scoped）**的 `GetToolCatalog` 函式，方便實作依使用者權限動態過濾的自訂探索工具；若後端原本就有工具撞名 `search` 或 `execute`，也能透過 `Search(name="find_tools")` 與 `execute_tool_name="run_workflow"` 自訂名稱避開衝突。

---

## 5. 在 `MontySandboxProvider` 內處理大型資料集

Schema 膨脹只是問題的一半；在實際的資料工程、CRM、可觀測性或電商 MCP Server 中，**工具回傳的資料量往往才是真正的 Context 殺手**。

假設使用者問：「找出 Q3 所有逾期發票，關聯查詢每位客戶的帳號等級，列出逾期總金額最高的前三名企業級客戶。」

在傳統 MCP 中：
1. `list_invoices(quarter="Q3")` 回傳 800 筆 JSON 物件 → **超過 40,000 個 Token** 直接灌進 LLM Context Window。
2. LLM 讀完這 800 筆後挑出 60 筆逾期發票，接著發出 60 次 `get_customer(id=...)` 呼叫——耗費**數十次網路與推論往返**，且每回合都要把越來越長的歷史紀錄重送一遍。

改用 FastMCP `CodeMode` 後，LLM 只需寫出**一段 Python 腳本**送交 `execute`：

```python
invoices = await call_tool("list_invoices", {"quarter": "Q3", "status": "overdue"})

totals_by_customer = {}
for inv in invoices["items"]:
    cid = inv["customer_id"]
    totals_by_customer[cid] = totals_by_customer.get(cid, 0.0) + inv["amount_due"]

enterprise_totals = []
for cid, total in totals_by_customer.items():
    customer = await call_tool("get_customer", {"customer_id": cid})
    if customer["tier"] == "enterprise":
        enterprise_totals.append({"name": customer["name"], "overdue": total})

enterprise_totals.sort(key=lambda x: x["overdue"], reverse=True)
return enterprise_totals[:3]
```

在 `MontySandboxProvider` 內部發生了三件關鍵的事：
- `call_tool(name, params)` 是透過 `external_functions` 注入沙盒的**唯一**外部函式。若工具定義了 Output Schema，它會直接回傳結構化物件，否則回傳文字（單一純量如 `int` 會被包裝成 `{"result": ...}`）。
- 800 筆發票、迴圈迭代、客戶查詢、條件過濾、排序與加總，**全部留在 Monty 沙盒的記憶體內完成**。
- LLM 在**單一次 `execute` 回合**中，只會收到 `return` 回來的那 3 筆精簡結果。

<figure class="mfig">
  <img src="/images/fastmcp-code-mode-transform/fig03-token-reduction-architecture-zh-hant.svg" alt="對比圖展示傳統 MCP 每回合將大量中間資料傳回 LLM Context 與 FastMCP CodeMode 在沙盒內過濾聚合後僅回傳最終結果的差異" loading="lazy" />
  <figcaption>圖 3 — 傳統 MCP 會讓每筆中間資料流經 LLM 的 Context Window；FastMCP <code>CodeMode</code> 則把迴圈、Join 與大型資料過濾留在 <code>MontySandboxProvider</code> 內部執行，只將精簡的最終答案回傳給模型。</figcaption>
</figure>

---

## 6. 生產環境防護網：資源上限、呼叫次數限制與 Client 端 Code Mode

在生產環境執行 LLM 產生的程式碼必須有嚴格的防護機制。`MontySandboxProvider` 開箱即套用保守的資源上限（`max_feed_duration_secs=30` 秒、`max_memory=100_000_000` bytes 即 100 MB，以及 Monty 預設遞迴深度 `1,000`），而 `CodeMode` 也提供額外的保護層：

| 防護參數 | 預設值 | 防止的風險 |
| :--- | :--- | :--- |
| **`max_feed_duration_secs`** | `30` 秒 | 沙盒內出現無窮迴圈或高耗時計算（不計入等待 Host 工具的時間） |
| **`max_turn_duration_secs`** | 未設定 | 單次 Host 往返之間的沙盒運算超時 |
| **`max_memory`** | `100_000_000`（100 MB） | 沙盒內建立過大串列或字典導致記憶體耗盡 |
| **`max_recursion_depth`** | `1,000` | 失控的遞迴函式引發堆疊溢位 |
| **`max_tool_calls`** | `50` | LLM 寫的迴圈在單次 `execute` 內對後端 API 發出過多請求 |
| **`wall_clock_timeout_secs`** | `None` | 後端工具卡死導致 `execute` 永遠無法結束（超時將取消沙盒與進行中的呼叫） |

若你的架構需要遠端微虛擬機或自訂隔離層，也可以實作 `SandboxProvider` 協定（`async def run(self, code, *, inputs=None, external_functions=None)`），透過 `CodeMode(sandbox_provider=RemoteSandboxProvider())` 抽換。

### Client 端的 `CodeModeClient` 與多伺服器 `ClientGroup`

如果你無法修改第三方 MCP Server 的程式碼，FastMCP 也提供 Client 端的 **`CodeModeClient`**（`fastmcp.experimental.client.code_mode`），可直接包裝任何標準 `Client`，甚至跨多個伺服器的 **`ClientGroup`**：

```python
from fastmcp import Client, ClientGroup
from fastmcp.experimental.client.code_mode import CodeModeClient

group = ClientGroup(
    {
        "weather": Client("https://weather.example.com/mcp"),
        "chat": Client("https://chat.example.com/mcp"),
    }
)
code_mode = CodeModeClient(group, max_tool_calls=20)
```

遠端 MCP Server 完全不會看到任何 Python 程式碼；本地 Monty 沙盒內的每一次 `call_tool()` 都會被自動轉換為標準 `tools/call`，並依據命名空間路由到對應的伺服器。如果後端工具執行失敗，`call_tool()` 會在沙盒內拋出例外，讓模型寫的 Python 程式碼甚至能用 `try/except` 自行容錯處理。

---

## 7. 選型指南：何時該用 `CodeMode` 與傳統 MCP

| 應用情境 | 建議配置 | 原因 |
| :--- | :--- | :--- |
| **小型伺服器（< 15 個工具）、單步查詢** | 標準 MCP（不加 Transform） | 無需額外探索回合，Schema 直接放進 Context 即可 |
| **小型伺服器（< 20 個工具）、多步驟編排** | `CodeMode(discovery_tools=[ListTools(), GetSchemas()])` 或單階段模式 | 省去搜尋回合，同時享受 Python 迴圈串接呼叫的好處 |
| **中大型目錄（20–100+ 個工具）** | 預設 `CodeMode()`（三階段：`Search` → `GetSchemas` → `execute`） | 透過 BM25 按需載入，大幅削減開局 Schema Token |
| **企業級超大型目錄（數百個跨領域工具）** | `CodeMode(discovery_tools=[GetTags(), Search(default_limit=5), GetSchemas()])` | 四階段漸進式揭露，先選標籤再搜尋，避免檢索雜訊 |
| **第三方伺服器／跨伺服器整合** | `CodeModeClient(ClientGroup(...))` | 無需改動遠端伺服器，即可在 Client 端沙盒跨站編排工具 |

FastMCP 的 `CodeMode` 目前在 v3.1.0 仍標記為實驗性功能，探索工具的參數細節還會持續演進；但技術方向已經非常明確——結合**漸進式 BM25／標籤探索**與 **Pydantic Monty 亞毫秒級 Python 微型沙盒**，讓 MCP Server 不再需要在「工具目錄規模」與「Context Window 效率」之間二選一。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://gofastmcp.com/docs/servers/transforms/code-mode" target="_blank" rel="noopener noreferrer">Code Mode - FastMCP</a> · <a href="https://github.com/PrefectHQ/fastmcp" target="_blank" rel="noopener noreferrer">PrefectHQ/fastmcp</a> · <a href="https://blog.cloudflare.com/code-mode/" target="_blank" rel="noopener noreferrer">Code Mode (Cloudflare Blog)</a> · <a href="https://www.anthropic.com/engineering/code-execution-with-mcp" target="_blank" rel="noopener noreferrer">Code Execution with MCP (Anthropic)</a> · <a href="https://github.com/pydantic/monty" target="_blank" rel="noopener noreferrer">pydantic/monty</a></p>
