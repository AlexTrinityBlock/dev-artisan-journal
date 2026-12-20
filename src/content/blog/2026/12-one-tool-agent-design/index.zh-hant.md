---
title: "工具只要一個，就能涵蓋所有功能：我的 AI Agent 工具設計"
description: "分享我如何在 Apsor Archive 中，以單一 run_code 工具搭配 Pydantic Monty 沙盒、3 個非同步元工具與 BM25 + 向量混合檢索，取代 28+ 內建工具與動態 MCP 的提示詞負擔。"
pubDate: 2026-12-20T16:00:00+01:00
category: "AI Systems"
tags: ["AI Agents", "Tool Design", "Code Mode", "Pydantic Monty", "MCP", "Apsor Archive", "LLM Engineering", "Sandbox", "Hybrid Search"]
keywords: ["AI Agent 工具設計", "run_code", "單一工具代理", "Code Mode", "Pydantic Monty", "pydantic-monty", "Apsor Archive", "search_tools", "get_tools", "call_tool", "MCP", "Model Context Protocol", "元工具", "BM25", "Reciprocal Rank Fusion", "RRF", "漸進式揭露", "上下文視窗最佳化", "LLM 沙盒", "PostgreSQL RLS", "人工審批"]
featured: false
author: "Alex Trinity"
readTime: "5 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "Apsor Archive 單一工具架構編輯封面：以 1 個 run_code 工具串接 3 個元工具（search_tools、get_tools、call_tool）與無限的內建及 MCP 工具"
---

# 工具只要一個，就能涵蓋所有功能：我的 AI Agent 工具設計

剛開始開發 AI Agent 時，新增工具總讓人覺得輕鬆：幫讀取檔案寫一份 **JSON Schema**（參數規格描述）、幫搜尋筆記寫一份、再補幾個 Gmail 與日曆工具，全部塞進每一次的 **LLM**（大型語言模型）請求就好。但當你開始接上 **MCP**（Model Context Protocol）伺服器，問題很快就浮現——就算使用者只是打聲招呼，每一次對話都得背著好幾萬字元的工具定義一起送出。

在 [**Apsor Archive**](/zh-hant/blog/2026/12-apsor-archive/)（`AlexTrinityBlock/apsor-archive`）裡，我改用了完全相反的做法——也就是常說的 **Code Mode**（程式碼模式）：不再把 **28 個內建工具**和所有遠端 MCP 工具一次攤平在提示詞裡，而是只交給模型**唯一一個工具：`run_code`**。它的工具定義只有約 **1,600 個 JSON 字元**（相較 `archive-tools-v44` 總共 `36,000` 字元的內建目錄上限，縮小了約 **20 倍**），而且未來無論接上多少 MCP 工具，提示詞都不會再多出 **任何一個字元**。

<p class="mfig-source-note"><strong>原文與專案連結：</strong><a href="https://github.com/AlexTrinityBlock/apsor-archive" target="_blank" rel="noopener noreferrer">AlexTrinityBlock/apsor-archive</a> · <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/docs/agent-tools.md" target="_blank" rel="noopener noreferrer">docs/agent-tools.md</a> · <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/docs/zh-TW/agent-tools.md" target="_blank" rel="noopener noreferrer">docs/zh-TW/agent-tools.md</a> · <a href="https://github.com/pydantic/monty" target="_blank" rel="noopener noreferrer">pydantic/monty</a> · 延伸閱讀：<a href="/zh-hant/blog/2026/12-apsor-archive/">Apsor Archive</a> · <a href="/zh-hant/blog/2026/12-pydantic-monty-code-mode/">Pydantic Monty 與 Code Mode</a></p>

## 1. 唯一的外層工具：`run_code`

每次送往模型的工具清單裡，永遠只有這一個函式：

- **名稱：** `run_code`
- **唯一參數：** `code: str`（長度 `1`–`20,000` 字元的 Python 程式碼，支援頂層 `await`）
- **定義大小上限：** 約 `1,600` 個 JSON 字元（由 `test_tool_catalog_budget.py` 中的 `RUN_CODE_DEFINITION_MAX_CHARS = 2_500` 強制把關）

作為對照，`archive-tools-v41` 曾費力把內建工具目錄從 **~42,800** 縮減到 **~25,200** 字元；但 `archive-tools-v44` 補進 10 個 Gmail 與日曆工具（約 6,900 字元）後，總預算上限又回升到 `TOOL_DEFINITIONS_MAX_CHARS = 36_000`。把所有能力收進 `run_code` 之後，原本隨功能不斷膨脹的提示詞成本，直接變成一條平坦的固定開銷。

在底層，`run_code` 執行於 [**Monty**](https://github.com/pydantic/monty)（`pydantic-monty>=1.7.0`）——Pydantic 以 Rust 撰寫的輕量 Python 直譯器，相關細節也可參考我先前寫的〈[Pydantic Monty 與 Code Mode 深度解析](/zh-hant/blog/2026/12-pydantic-monty-code-mode/)〉。每次呼叫都會在全新的 worker 子行程中執行，**預設完全隔離檔案系統、網路、環境變數與子行程**，只開放精簡標準庫（`json`、`re`、`math`、`datetime`、`collections`、`asyncio`）。預設資源限制如下：

- **4 個並行 worker**（`agent_code_workers`，借出逾時 30 秒）
- **30 秒執行時間**（`agent_code_max_duration_seconds`，等待宿主工具回傳的時間**不計入**）
- **256 MiB 記憶體上限**（`agent_code_max_memory_mb`）
- **單次最多 100 次宿主呼叫**（`agent_code_max_tool_calls`）與**遞迴深度上限 200**（`max_recursion_depth`）
- **64,000 輸出字元上限**（`max_output_chars`，超過會截斷並附註）與 **16 MiB 快照上限**（暫停等待人工審批時使用）

因為變數**不會**跨呼叫保留，每一次 `run_code` 都從乾淨狀態開始，最後只把一份精簡的 JSON（`output`、`result`、`error`、`notes`）送回模型。原始工具結果留在 Python 記憶體裡，先做迴圈、正規表示式過濾與計算，再把真正需要的答案交給模型，省下大量 **Token**（上下文文字計量單位）。

<figure class="mfig-frame">
<img src="/images/one-tool-agent-design/fig01-one-tool-vs-many-tools.zh-hant.svg" alt="比較圖：傳統將所有工具 JSON Schema 塞進提示詞（約 36,000 字元且隨 MCP 持續膨脹）對比 Apsor Archive 單一 run_code 工具（固定約 1,600 字元，MCP 零額外提示詞負擔）" loading="eager" />
<figcaption>圖 1：傳統全量工具提示詞（約 36,000 JSON 字元＋MCP 持續增加）對比單一 <code>run_code</code> 工具（固定約 1,600 字元，縮小約 20 倍）。</figcaption>
</figure>

## 2. 沙盒裡的 3 個元工具

在 Monty 沙盒內，模型不能直接存取外部系統，而是透過 `run_code` 說明中宣告的 **3 個非同步宿主函式**來操作所有內建與 MCP 工具：

| 元工具 | 函式簽章 | 用途與主要護欄 |
| :--- | :--- | :--- |
| `search_tools` | `search_tools(query: str, limit: int = 10)` | 依需求搜尋工具，只回傳簡短的 `{"id", "purpose"}`（MCP 會附上 `source`/`runs`）。查詢上限 500 字元，筆數 1–30。 |
| `get_tools` | `get_tools(ids: list[str])` | 只讀取即將使用的工具完整說明與 **JSON Schema** 參數。現行上限：`GET_TOOLS_MAX_IDS = 20`。 |
| `call_tool` | `call_tool(id: str, arguments: dict)` | 執行內建工具（如 `read_file`）或遠端 MCP 工具（`mcp.<server>.<tool>`），完整經過參數驗證、**RLS**（列級安全隔離）、配額、權限與人工審批。 |

實際運作時，模型可以在同一段簡短程式碼裡完成「搜尋 → 讀規格 → 呼叫 → 過濾」：

```python
hits = await search_tools("read a file")
tools = await get_tools(["read_file"])
print(tools[0]["parameters"])

import re
text = await call_tool("read_file", {"file_id": 12})
matches = [line for line in text.splitlines() if re.search(r"budget|\d{4}-\d{2}", line)]
print(matches[:20])
```

這套設計在實戰中有兩個特別好用的細節：

- **用 `asyncio.gather(...)` 並行呼叫：** 透過 Python 的 `asyncio` 非同步模組，彼此獨立的讀取操作可以在同一次 `run_code` 內同時發出，不必在模型與系統之間來回好幾輪。
- **透過快照暫停／恢復人工審批：** `run_code` 本身從不跳出審批視窗。當巢狀的 `call_tool` 碰到需要授權的操作（例如 `text_edit`、`gmail_send` 或設為 `Ask` 的 MCP 工具），Monty 會用 `snapshot.dump()` 把直譯器狀態序列化存進僅限本人存取的 `agent_approval` 資料列。你按下核准後，系統會在新的 worker 載入快照接續執行；若拒絕，程式碼內就會直接收到 `PermissionError`。同時，聊天介面上每個子呼叫仍會顯示為獨立的 `#n` 步驟卡片。

<figure class="mfig-frame">
<img src="/images/one-tool-agent-design/fig02-three-meta-tools-loop.zh-hant.svg" alt="Monty 沙盒內 3 個元工具的執行流程圖：search_tools 找出工具摘要、get_tools 載入 JSON Schema、call_tool 執行內建或 MCP 工具，並支援 asyncio.gather 並行與 snapshot.dump 審批暫停恢復" loading="lazy" />
<figcaption>圖 2：Monty 沙盒內部流程：<code>search_tools</code> → <code>get_tools</code> → <code>call_tool</code>，並內建 <code>asyncio.gather()</code> 並行與 <code>snapshot.dump()</code> 人工審批恢復機制。</figcaption>
</figure>

## 3. 如何檢索數不清的工具

「外層只放一個工具」之所以成立，關鍵在於模型必須**找得到**對的隱藏工具。在 Apsor Archive 裡，可檢索的工具池由 **28 個內建工具**加上所有已啟用的遠端 MCP 工具（以 `mcp.<server>.<tool>` 個別建立索引）組成；未設定或已停用的工具會直接從池中移除，既搜不到也無法呼叫。

每個工具的索引文字（`index_text`）會整合其 ID（將 `_` 與 `.` 換成空白）、`purpose`、`description` 與展開後的參數說明。檢索時則走一條混合排序管線：

1. **向量語意檢索：** 內建工具向量會按需計算，並以 **fp16**（16 位元半精度浮點數）單位向量快取在行程記憶體中（`_builtin_vectors`，上限 `1,024` 筆）；遠端 MCP 工具的向量則保存在僅限本人存取的 `mcp_server_tool` 資料列中，當模型、維度或 `definition_hash` 變更時才自動重算。
2. **BM25 關鍵字檢索：** 與向量檢索平行執行，並內建 **CJK n-gram**（中日韓短重疊字元片段）回退機制，確保無空白分隔的查詢也能穩定命中。
3. **RRF 排名融合（`k=60`）：** 兩份排序名單透過 **Reciprocal Rank Fusion**（`rerank_candidates`，`k=60`）合併，平手時依向量排名與目錄順序決定，不設硬性分數門檻。
4. **優雅降級：** 若未設定嵌入模型或呼叫失敗，檢索會自動切換成純 `lexical`（僅 **BM25**）模式，不會讓整個對話輪次中斷。

再加上 `test_tool_catalog_budget.py` 在結構上禁止工具說明夾帶錯誤碼、結果欄位名稱或 XML 標籤，模型在搜尋階段只看到乾淨的用途資訊，遇到邊界情況再從回傳結果即時學習。

<figure class="mfig-frame">
<img src="/images/one-tool-agent-design/fig03-hybrid-tool-search.zh-hant.svg" alt="混合工具檢索架構圖：內建工具 fp16 記憶體向量快取與持久化 MCP 向量結合 BM25 關鍵字與 CJK n-gram 回退，透過 RRF（k=60）融合排序，並可在無嵌入模型時優雅降級為純 BM25" loading="lazy" />
<figcaption>圖 3：混合工具檢索管線：fp16 內建向量快取（上限 1,024）＋持久化 <code>mcp_server_tool</code> 向量＋BM25（含 CJK n-gram 回退），經 RRF（<code>k=60</code>）融合。</figcaption>
</figure>

## 4. 關鍵取捨與適用時機

- **多一步搜尋，換來巨大的提示詞節省：** 如果模型早已確定工具名稱，傳統直接呼叫能省下一次 `search_tools`；但只要工具超過約 20 個、或開始串接動態 MCP 伺服器，固定約 `1,600` 字元的 `run_code` 與沙盒內過濾在成本與上下文清晰度上都會明顯勝出。
- **一個容易混淆的舊常數：** 在現行 `run_code` 路徑（`code_mode.py` 與 `docs/agent-tools.md`）中，`GET_TOOLS_MAX_IDS` 為 **`20`**。你在 `tool_search_domain.py` 裡仍可能看到 `GET_TOOLS_MAX_IDS = 5`，那是先前已退役的外層元工具留下的常數，只用於重播舊對話紀錄。
- **安全邊界完全不打折：** `run_code` 並不會繞過權限控管。每一個巢狀 `call_tool` 依然在使用者自己的 PostgreSQL **RLS** 工作階段內執行，照樣進行參數驗證、配額檢查與人工審批。
- **適合工具持續成長的系統：** 如果你的應用只有 3–5 個固定小工具，直接用 JSON Tool Calling 反而更簡單；但只要工具庫不斷擴張，或 Agent 常需要篩選大量文字與並行呼叫多個 API，「`1 個工具 → 3 個元工具 → 無限工具`」就能讓提示詞與架構長期保持清爽。

## 名詞速查表

| 術語／縮寫 | 簡短說明 |
| :--- | :--- |
| **LLM** | 大型語言模型（Large Language Model），負責閱讀提示詞並產生回覆或工具呼叫。 |
| **AI Agent** | 結合 LLM 與迴圈機制的代理程式，能規劃步驟、呼叫外部工具並依據結果繼續行動。 |
| **MCP** | Model Context Protocol，一種讓 Agent 串接外部工具伺服器（如 GitHub、Jira、天氣服務）的標準協定。 |
| **JSON Schema** | 用來描述工具參數名稱、型別與限制條件的結構化 JSON 格式。 |
| **Code Mode** | 讓模型透過執行程式碼來組合與呼叫工具，取代一次只能發一個 JSON 工具呼叫的做法。 |
| **Sandbox** | 沙盒隔離執行環境，用來限制程式碼的記憶體、時間、檔案與網路權限。 |
| **Monty** | `pydantic-monty`，Pydantic 以 Rust 打造的輕量 Python 直譯器，支援高速啟動與快照暫停／恢復。 |
| **Meta Tool** | 元工具，指用來搜尋、讀取規格或呼叫其他工具的高階工具（`search_tools`、`get_tools`、`call_tool`）。 |
| **RLS** | 列級安全隔離（Row-Level Security），PostgreSQL 用來確保不同帳號資料彼此隔離的機制。 |
| **BM25** | 經典的關鍵字相關度排序演算法，廣泛用於全文檢索。 |
| **RRF** | 倒數排名融合（Reciprocal Rank Fusion），依據各名單中的名次來合併多種搜尋結果（`k=60`）。 |
| **CJK n-gram** | 將中日韓文字切成短重疊字元片段的技巧，讓沒有空白分隔的語言也能做關鍵字檢索。 |
| **fp16** | 16 位元半精度浮點數，可將向量的記憶體佔用大約減半。 |
| **Token** | LLM 計算成本與上下文視窗上限的基本文字單位。 |

<p class="mfig-source-note"><strong>已驗證原文與原始碼連結：</strong><a href="https://github.com/AlexTrinityBlock/apsor-archive" target="_blank" rel="noopener noreferrer">AlexTrinityBlock/apsor-archive</a> · <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/README.md" target="_blank" rel="noopener noreferrer">README.md</a> · <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/docs/agent-tools.md" target="_blank" rel="noopener noreferrer">docs/agent-tools.md</a> · <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/backend/app/module/agent/domain/run_code_domain.py" target="_blank" rel="noopener noreferrer">run_code_domain.py</a> · <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/backend/app/module/agent/service/code_mode.py" target="_blank" rel="noopener noreferrer">code_mode.py</a> · <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/backend/app/infrastructure/sandbox/monty_sandbox.py" target="_blank" rel="noopener noreferrer">monty_sandbox.py</a> · <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/backend/app/module/agent/domain/tool_search_domain.py" target="_blank" rel="noopener noreferrer">tool_search_domain.py</a> · <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/backend/app/module/agent/service/tool_search_service.py" target="_blank" rel="noopener noreferrer">tool_search_service.py</a> · <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/backend/tests/test_tool_catalog_budget.py" target="_blank" rel="noopener noreferrer">test_tool_catalog_budget.py</a> · <a href="https://github.com/pydantic/monty" target="_blank" rel="noopener noreferrer">pydantic/monty</a> · <a href="https://pypi.org/project/pydantic-monty/" target="_blank" rel="noopener noreferrer">pydantic-monty (PyPI)</a></p>
