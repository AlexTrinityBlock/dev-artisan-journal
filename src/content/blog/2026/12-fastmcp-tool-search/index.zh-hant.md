---
title: "FastMCP Tool Search：用 648 行 Python 取代向量 RAG 的極簡工具搜尋設計"
description: "FastMCP 如何在不引入 embedding 與向量資料庫的前提下解決 MCP 工具列表膨脹問題——僅靠兩個合成工具、Rust Regex、純標準庫 Okapi BM25 與可組合的 Transform，總計 648 行 Python。"
pubDate: 2026-12-19T11:15:00+01:00
category: "AI"
tags: ["FastMCP", "MCP", "Model Context Protocol", "Tool Search", "BM25", "Regex", "Rust Regex", "AI Agents", "LLM", "Context Window", "Python", "Pydantic", "Software Architecture", "Developer Tools", "Transforms"]
featured: false
author: "Alex.Hsiao"
readTime: "5 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "FastMCP Tool Search 編輯封面，呈現 648 行 Python Transform 架構與 search_tools、call_tool 兩個合成工具"
---

# FastMCP Tool Search：用 648 行 Python 取代向量 RAG 的極簡工具搜尋設計

把上百個 MCP（Model Context Protocol，模型上下文協定）工具的 schema 全部塞進 LLM（Large Language Model，大型語言模型）提示詞裡，不只讓每一輪對話的 token 成本暴增，還會拉低工具選擇的準確率並擠壓真正的上下文空間。**FastMCP**（於 2026 年 3 月 3 日的 `v3.1.0` 以 `SearchTools` 形式推出）沒有搬出 embedding 與向量資料庫，而是只用 **648 行 Python** 解決問題：把整個工具清單換成兩個合成工具，背後搭配純標準庫的詞彙排序與 Rust 引擎的正則搜尋。

<p class="mfig-source-note"><span class="mfig-source-label">原文來源</span> <a href="https://gofastmcp.com/docs/servers/transforms/tool-search" target="_blank" rel="noopener noreferrer">Tool Search — FastMCP</a> · <a href="https://github.com/PrefectHQ/fastmcp" target="_blank" rel="noopener noreferrer">PrefectHQ/fastmcp</a></p>

<figure class="fig">
  <img src="/images/fastmcp-tool-search/fastmcp-official-banner.avif" alt="FastMCP 官方橫幅視覺" width="1200" height="362" loading="eager" />
  <figcaption>來自 <code>PrefectHQ/fastmcp</code> 的 FastMCP 官方視覺。來源：<a href="https://github.com/PrefectHQ/fastmcp" target="_blank" rel="noopener noreferrer">github.com/PrefectHQ/fastmcp</a>。</figcaption>
</figure>

## 極簡巧思：兩個合成工具

FastMCP 把 Tool Search 做成伺服器端的 **Transform**（可組合的工具清單轉換層），而不是另一層代理閘道或 RAG（Retrieval-Augmented Generation，檢索增強生成）外掛服務。啟用後，它會攔截 `list_tools()`，把完整工具目錄收斂到兩個合成工具後面：

- **`search_tools`**：接收查詢字串（關鍵字或正則表達式），只回傳相符的工具定義（預設 `max_results=5`）。
- **`call_tool`**：依工具名稱與參數，將呼叫代理轉送回伺服器原本的執行流程。

這裡最關鍵的設計取捨是 **「只管探索，不擋存取（discovery, not access）」**。原本的工具並沒有被移除或停用，只是不會出現在 `list_tools()` 的清單裡；只要客戶端或提示詞已經知道工具名稱，依然可以直接呼叫，不必多付一次搜尋來回。高頻工具也能透過 `always_visible=["..."]` 固定顯示在清單中，與 `search_tools`、`call_tool` 並列。

<figure class="fig">
  <img src="/images/fastmcp-tool-search/fastmcp-tool-search-flow.zh-hant.svg" alt="FastMCP Tool Search 運作流程圖：list_tools 改寫後僅暴露 search_tools 與 call_tool，原始工具仍可經由完整中介軟體與授權管線直接呼叫" width="960" height="420" loading="lazy" />
  <figcaption>圖 1 — FastMCP Tool Search 轉換流程：<code>list_tools()</code> 僅暴露 <code>search_tools</code>、<code>call_tool</code> 與可選的 <code>always_visible</code> 工具，所有呼叫仍會完整通過伺服器管線。來源：<a href="https://github.com/PrefectHQ/fastmcp/blob/main/fastmcp_slim/fastmcp/server/transforms/search/base.py" target="_blank" rel="noopener noreferrer">search/base.py</a>。</figcaption>
</figure>

## 648 行程式碼，零基礎設施

這組 Transform 總計 **648 LOC（Lines of Code，程式碼行數）**：共用編排邏輯在 `base.py`（413 LOC），搭配兩套內建詞彙搜尋引擎 `bm25.py`（149 LOC）與 `regex.py`（86 LOC）。FastMCP 沒有綁定 embedding 模型、ANN（Approximate Nearest Neighbor，近似最近鄰）索引或背景同步 worker，另提供一套給進階情境使用的實驗性後端：

| Transform | LOC | 引擎與相依 | 關鍵防護與機制 | 適用情境 |
| :--- | :--- | :--- | :--- | :--- |
| **`RegexSearchTransform`** | 86 | `pydantic_core` Rust Regex（Regular Expression，正則表達式） | `_max_pattern_length = 1000` 字元、`_search_time_budget = 1.0` 秒；線性時間引擎避免 ReDoS（Regular Expression Denial of Service，正則表達式阻斷服務） | 精確前綴、命名空間、有規律的工具命名 |
| **`BM25SearchTransform`** | 149 | 純 Python 標準庫 Okapi BM25（Best Matching 25） | `k1=1.5`、`b=0.75`（詞頻飽和與長度正規化）；NFKC（Unicode Normalization Form KC）正規化與 `casefold`；以 SHA-256（Secure Hash Algorithm 256-bit）目錄雜湊觸發延遲重建 | 針對 50–500+ 個工具描述進行自然語言搜尋 |
| **`JevSearchTransform`**（實驗性） | 選配（`fastmcp[jev]`） | TypeSafe Jev 結構化重排 | 實測 187 個工具的 Prefect OpenAPI（OpenAPI Specification）目錄僅需 0.6–1.1 秒 | 詞彙重疊度低、語意歧義高的工具庫 |

為什麼 Okapi BM25 在這裡特別合適？相較於網頁語料，MCP 工具目錄規模很小——通常只有幾十到幾百筆短文件，且帶有清晰的識別字（例如 `create_pull_request`、`list_deployments`）。搭配 NFKC 正規化與 SHA-256 雜湊檢查，索引只有在工具目錄真的異動時才會重建。

<figure class="fig">
  <img src="/images/fastmcp-tool-search/fastmcp-search-engines.zh-hant.svg" alt="FastMCP 三種搜尋引擎比較圖：RegexSearchTransform、BM25SearchTransform 與實驗性 JevSearchTransform 的內部機制、相依性與延遲防護邊界" width="960" height="360" loading="lazy" />
  <figcaption>圖 2 — FastMCP 搜尋引擎比較：零相依的 <code>BM25SearchTransform</code>（149 LOC）與 Rust 引擎驅動的 <code>RegexSearchTransform</code>（86 LOC）已能涵蓋多數目錄，無需過早引入選配的 <code>JevSearchTransform</code>。來源：<a href="https://github.com/PrefectHQ/fastmcp/blob/main/fastmcp_slim/fastmcp/server/transforms/search/bm25.py" target="_blank" rel="noopener noreferrer">bm25.py</a>、<a href="https://github.com/PrefectHQ/fastmcp/blob/main/fastmcp_slim/fastmcp/server/transforms/search/regex.py" target="_blank" rel="noopener noreferrer">regex.py</a>。</figcaption>
</figure>

## 五行程式碼就能啟用

啟用 Tool Search 不需要新服務、不需要 API（Application Programming Interface，應用程式介面）金鑰，也不用搬遷任何 schema——只要在 `FastMCP` 實例上掛載 Transform 即可：

```python
from fastmcp import FastMCP
from fastmcp.server.transforms import Visibility
from fastmcp.server.transforms.search import BM25SearchTransform, RegexSearchTransform
from fastmcp.server.transforms.search.base import serialize_tools_for_output_markdown

mcp = FastMCP("workspace-server")

# 先組合 Visibility，確保管理員工具永遠不會進入搜尋索引
mcp.add_transform(Visibility(False, tags={"admin"}))

# 改用精簡 Markdown 輸出，取代冗長的 JSON schema（約省下 2/3 token）
mcp.add_transform(
    BM25SearchTransform(
        always_visible=["get_current_user"],
        search_result_serializer=serialize_tools_for_output_markdown,
    )
)
# 若需要精確樣式比對，也可改換為 RegexSearchTransform()
```

實務上有兩個細節特別好用。第一，把預設的 JSON（JavaScript Object Notation）輸出換成 `serialize_tools_for_output_markdown`，回傳的工具規格大約只剩原本 **三分之一的 token**。第二，Transform 會依順序組合：把 `Visibility(False, tags={"admin"})` 放在 `BM25SearchTransform` 前面，就能確保隱藏工具同時從 `list_tools()` 與 `search_tools()` 消失。

## 安靜但關鍵的安全防護

極簡設計在正式環境依然要有完整的邊界保護。FastMCP 的基礎搜尋 Transform 內建了四道安靜但實用的防護：

- **保留完整管線：** `search_tools` 與 `call_tool` 都會經過伺服器原本的 Transform、中介軟體（middleware）與授權管線，不存在繞過檢查的後門。
- **阻擋遞迴 `call_tool`：** 明確禁止透過 `call_tool` 再次呼叫自己，防止代理陷入巢狀代理迴圈。
- **自動過濾 app-only 工具：** 僅供應用程式內部使用的工具會自動從搜尋結果排除。
- **不破壞既有客戶端：** 因為只是從探索清單隱藏而非取消註冊，既有用戶端依名稱直接呼叫仍可正常運作。

## 結語

在為了從 150 個工具中挑出正確的那一個而架設 embedding 管線、向量資料庫與快取失效機制之前，不妨先看看這個「無聊但可靠」的可組合詞彙 Transform：零外部相依、確定性排序、有 Rust 安全邊界的正則引擎，還有喝杯咖啡就能讀完的 648 行 Python。對絕大多數 MCP 伺服器而言，這已經是全部所需的架構。

<p class="mfig-source-note"><span class="mfig-source-label">原文來源</span> <a href="https://gofastmcp.com/docs/servers/transforms/tool-search" target="_blank" rel="noopener noreferrer">Tool Search — FastMCP</a> · <a href="https://github.com/PrefectHQ/fastmcp" target="_blank" rel="noopener noreferrer">PrefectHQ/fastmcp</a> · <a href="https://github.com/PrefectHQ/fastmcp/releases/tag/v3.1.0" target="_blank" rel="noopener noreferrer">FastMCP v3.1.0 Release Notes (SearchTools)</a> · <a href="https://github.com/PrefectHQ/fastmcp/blob/main/fastmcp_slim/fastmcp/server/transforms/search/base.py" target="_blank" rel="noopener noreferrer">search/base.py</a> · <a href="https://github.com/PrefectHQ/fastmcp/blob/main/fastmcp_slim/fastmcp/server/transforms/search/bm25.py" target="_blank" rel="noopener noreferrer">search/bm25.py</a> · <a href="https://github.com/PrefectHQ/fastmcp/blob/main/fastmcp_slim/fastmcp/server/transforms/search/regex.py" target="_blank" rel="noopener noreferrer">search/regex.py</a></p>
