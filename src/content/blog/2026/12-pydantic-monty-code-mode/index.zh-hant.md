---
title: "Pydantic Monty 與 Code Mode 深度解析：次毫秒級 Rust Python 沙盒與 1-Tool（run_code）代理設計"
description: "深入剖析 Pydantic Monty（v1.7.0 / v1.8.0-beta.4）——以 Rust 撰寫的 Python 3.15 子集直譯器——涵蓋子行程工作池（monty-pool）、CBOR 暫停／恢復快照、Astral ty 靜態型別檢查、安全邊界與資源限制、官方啟動延遲基準測試，以及 Pydantic AI 的 1-tool（run_code）Code Mode 架構。"
pubDate: 2026-12-19T19:00:00+01:00
category: "AI"
tags: ["Pydantic Monty", "Code Mode", "AI Agents", "Python Sandbox", "Rust", "MCP", "Pydantic AI", "Agent Sandboxes", "WebAssembly", "Static Type Checking", "Security", "Benchmarks"]
keywords: ["Pydantic Monty", "pydantic-monty", "Code Mode", "CodeModeToolset", "run_code", "1-tool agent", "AI 代理沙盒", "Python 3.15 子集", "Rust Python 直譯器", "Samuel Colvin", "Logfire Agent Sandboxes", "monty-pool", "FunctionSnapshot", "CBOR 快照", "Astral ty", "type_check_stubs", "cap-std", "MCP 工具呼叫", "Programmatic tool calling", "smolagents", "Pyodide 替代方案", "WASI wasmtime", "Docker 沙盒延遲", "LLM 程式碼執行", "次毫秒級沙盒", "MontyTypingError", "gRPC 工作池", "PyO3", "Code Mode MCP", "LLM Python 沙盒"]
featured: true
author: "Alex.Hsiao"
readTime: "20 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "Pydantic Monty 與 Code Mode 編輯封面圖，呈現 Rust 次毫秒級 Python 沙盒與 1-tool 代理設計架構"
---

# Pydantic Monty 與 Code Mode 深度解析：次毫秒級 Rust Python 沙盒與 1-Tool（run_code）代理設計

當 AI 代理（Agent）從單輪工具呼叫邁向多步驟推理、資料過濾與並行編排時，傳統的 JSON 工具呼叫模式會撞上兩道高牆：**上下文視窗膨脹**（每一筆中間資料都要來回穿梭於大型語言模型 **LLM** 之間）與**延遲與隔離的兩難**（直接執行 `exec()` 極不安全，而容器與微虛擬機往往帶來數百至數千毫秒的啟動開銷）。由 **Samuel Colvin** 打造、以 **MIT 授權**開源的 **Pydantic Monty**（`pydantic/monty`），直接從執行時期層級解決問題——它是一個**以 Rust 撰寫的精簡 Python 3.15 子集直譯器**，具備 **0.8 ms** 的暖池簽出（checkout）延遲，以及僅 **1.2 ms** 的「新沙盒建立＋10 道 **REPL**（Read-Eval-Print Loop）指令」總耗時。搭配 Pydantic AI 的 **Code Mode**（`CodeMode` / `CodeModeToolset`），整組代理工具可收斂成單一的 **`run_code`** 工具，讓模型直接撰寫簡潔的 Python 程式，取代數十輪 JSON 工具往返。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://pydantic.dev/docs/monty/get-started/" target="_blank" rel="noopener noreferrer">Get started — Pydantic Monty</a> · <a href="https://github.com/pydantic/monty" target="_blank" rel="noopener noreferrer">pydantic/monty (GitHub)</a> · <a href="https://pydantic.dev/docs/monty/reference/alternatives/" target="_blank" rel="noopener noreferrer">Alternatives — Pydantic Monty</a> · <a href="https://pydantic.dev/docs/monty/concepts/security/architecture/" target="_blank" rel="noopener noreferrer">Security — Pydantic Monty</a> · <a href="https://pydantic.dev/docs/monty/concepts/resource-limits/" target="_blank" rel="noopener noreferrer">Resource limits — Pydantic Monty</a> · <a href="https://pydantic.dev/docs/monty/concepts/snapshots/" target="_blank" rel="noopener noreferrer">Snapshots — Pydantic Monty</a> · <a href="https://pydantic.dev/docs/monty/concepts/type-checking/" target="_blank" rel="noopener noreferrer">Type checking — Pydantic Monty</a> · <a href="https://pydantic.dev/docs/monty/concepts/host-functions/" target="_blank" rel="noopener noreferrer">Host functions — Pydantic Monty</a> · <a href="https://pydantic.dev/docs/monty/limitations/" target="_blank" rel="noopener noreferrer">Limitations — Pydantic Monty</a> · <a href="https://pydantic.dev/docs/ai/harness/code-mode/" target="_blank" rel="noopener noreferrer">Code Mode — Pydantic AI Harness</a> · <a href="https://pydantic.dev/logfire/agent-sandboxes" target="_blank" rel="noopener noreferrer">Agent Sandboxes — Pydantic Logfire</a> · <a href="https://github.com/pydantic/monty/blob/main/scripts/startup_performance.py" target="_blank" rel="noopener noreferrer">scripts/startup_performance.py (GitHub)</a> · <a href="https://blog.cloudflare.com/code-mode/" target="_blank" rel="noopener noreferrer">Code Mode: the better way to use MCP (Cloudflare Blog)</a> · <a href="https://www.anthropic.com/research/code-execution-with-mcp" target="_blank" rel="noopener noreferrer">Code execution with MCP (Anthropic Engineering)</a> · <a href="https://platform.claude.com/docs/en/agents-and-tools/tool-use/programmatic-tool-calling" target="_blank" rel="noopener noreferrer">Programmatic tool calling (Claude Docs)</a></p>

## 版本快照與專案生態系

截至 **2026 年 12 月 19 日**，OSS Monty 既是可嵌入本地應用的開源執行引擎，也是 Pydantic Logfire 託管服務 **Agent Sandboxes**（目前於**美國 US** 與**歐盟 EU** 開放 beta）的底層核心。

| 屬性 | 已驗證規格（截至 2026-12-19） |
| :--- | :--- |
| **專案／儲存庫** | **Monty**（OSS Monty）— [`pydantic/monty`](https://github.com/pydantic/monty) |
| **作者與授權** | Samuel Colvin · **MIT License** |
| **託管對應服務** | **Agent Sandboxes**（Pydantic Logfire，US & EU beta） |
| **最新穩定版** | **`v1.7.0`**（發布於 `2026-11-24`） |
| **最新預覽版** | **`v1.8.0-beta.4`**（發布於 `2026-12-18`） |
| **GitHub 數據** | **9,360** stars · **547** forks · **297** open issues |
| **Rust 工具鏈** | Rust Edition 2024（`rust-version = "1.98"`） |
| **`crates.io` 下載量** | **398,649** 次下載 |
| **目標語言** | **Python 3.15 子集**（已實作功能遵循精確的 CPython 3.15 語意） |
| **官方綁定** | Python（`uv add pydantic-monty`，約 4.5 MB）· JS/TS（`npm install @pydantic/monty`）· Rust（`cargo add monty` / `monty-pool`） |
| **社群綁定** | `gomonty`（Go）· `dart_monty`（Dart） |

不同於把 CPython 封裝進 Docker，或將完整 CPython 編譯至 WebAssembly（WASM，如 Pyodide），Monty 專為**代理產生的短小 Python 片段**而設計，提供決定性隔離、極速重置與明確的宿主邊界。

---

## 為何需要 Code Mode 與「1-Tool（`run_code`）」代理設計

業界三篇關鍵技術文章共同指出了從龐大 JSON 工具清單轉向「讓 LLM 直接寫程式碼編排」的趨勢：

- Cloudflare 的 [*Code Mode: the better way to use MCP*](https://blog.cloudflare.com/code-mode/) 指出，大型語言模型對閱讀與撰寫真實程式碼（TypeScript/Python）的訓練熟練度，遠高於呼叫大量自訂的 JSON 工具 Schema。
- Anthropic 的 [*Code execution with MCP*](https://www.anthropic.com/research/code-execution-with-mcp) 與 [*Programmatic tool calling*](https://platform.claude.com/docs/en/agents-and-tools/tool-use/programmatic-tool-calling) 展示了把迴圈、過濾與中間聚合搬進沙盒執行，能避免大量中間資料塞爆模型上下文視窗。
- Hugging Face 的 **`smolagents`** 則在 Python 生態中推廣了以程式碼作為行動載體（code-as-action）的代理範式。

Pydantic AI 透過 **`CodeMode` / `CodeModeToolset`**（隨 `pydantic-ai-harness[codemode]` 提供）將這個模式帶入正式環境。`CodeModeToolset` 不必把數十個工具定義全部攤平給模型、也不用為了每次查詢與篩選支付一輪 LLM 推論，而是把符合條件的工具包裝在**單一的 `run_code` 工具**背後。在單一回合內，模型即可撰寫具備標準迴圈、條件判斷、**`asyncio.gather`** 與本地過濾的 Python 程式。以官方 `examples/sql_playground` 情境為例：擷取 50 則以上的推文並進行情緒分析完全在沙盒內完成——**中間資料列絕不會湧入 LLM 上下文視窗**，只有最終彙整結果會回傳給模型。

<figure class="mfig">
  <img src="/images/pydantic-monty-code-mode/fig01-code-mode-vs-tool-calling.zh-hant.svg" alt="單色架構圖，對比傳統多輪 JSON 工具呼叫與 Code Mode 透過單一 run_code 工具在 Pydantic Monty 內執行的流程差異" loading="lazy" />
  <figcaption><strong>圖 1 — Code Mode 與傳統工具呼叫對比。</strong>傳統工具呼叫會讓每份中間資料往返 LLM 上下文視窗，增加延遲與 token 成本；Code Mode 將工具收斂至單一 <code>run_code</code> 工具，讓 LLM 在 Monty 沙盒內執行迴圈、條件判斷、<code>asyncio.gather</code> 與資料過濾，只回傳精煉結果。</figcaption>
</figure>

### 傳統工具呼叫 vs. Code Mode

| 比較面向 | 傳統工具呼叫（JSON） | Code Mode（`run_code` + Monty） |
| :--- | :--- | :--- |
| **暴露給 LLM 的工具數量** | 所有工具 Schema（常見 10–100+ 個） | **1 個工具**（`run_code`）加上選擇性直出的工具 |
| **多步驟控制流程** | 每一步至少 1 次 LLM 往返 | 原生 Python `for`、`if`、推導式、`asyncio.gather` |
| **中間資料流向** | 序列化後塞進 LLM 上下文視窗 | 留在沙盒記憶體內本地篩選，只回傳摘要結果 |
| **Token 成本與延遲** | 隨中間資料量線性膨脹 | 批次查詢與聚合大幅降低成本（如 50+ 則推文） |
| **並行處理** | 仰賴模型自行發出多個並行工具呼叫 | 在單一回合內明確使用 `asyncio.gather(...)` |
| **選擇性治理** | 依賴各工具個別 Schema 與 hook | 透過 `CodeMode(tools=...)`、`model_facing=True`、`requires_approval=True` 彈性控制 |

### 選擇性包裝與執行後端比較

`CodeMode` 並不需要一次性全面切換：你可以透過 **`CodeMode(tools=...)`** 選擇性包裝工具、用 **`model_facing=True`** 讓特定工具仍直接暴露給模型，並以 **`requires_approval=True`** 為敏感操作加上人工審核閘門（與 Monty 的暫停／恢復快照完美搭配）。

| Code Mode 後端 | 執行環境 | 隔離機制與限制 | 適用場景 |
| :--- | :--- | :--- | :--- |
| **OSS Monty** | 本地 Rust Python 3.15 子集直譯器 | 語言層沙盒＋子行程工作池（`~0.8 ms` 閒置簽出） | 需要極速、嚴格隔離且無 C 擴充依賴的正式環境代理 |
| **IPython Code Mode** | 本地完整 CPython 核心 | 預設幾乎無沙盒隔離，需外部額外防護 | 信任環境的本地原型開發，需要 `numpy`、`pandas` 等 PyPI 套件 |
| **Logfire Agent Sandboxes** | 託管遠端 Monty（US & EU beta） | **50 ms** 處理時間上限 · **20 MiB** 記憶體 · **1,000** 次宿主呼叫 · **7 天**保存 session ID | 不想自管本地工作池的 Serverless／無狀態後端 |

---

## Rust Workspace 與直譯器架構剖析

Monty **不是** CPython 的外殼包裝，而是**從零打造的自訂 Rust 直譯器**，內建專屬的**堆積記憶體區域（heap arena）**、**參考計數垃圾回收（refcounting GC）**與**位元組碼虛擬機（bytecode VM）**——在客體（guest）執行迴圈內達成**零 CPython 啟動成本**、**零 C 擴充套件**與**零 FFI（外部函式介面）**。

### Workspace Crates 組成

整個儲存庫切分為清晰的 Rust crate 模組：

| Crate | 職責 |
| :--- | :--- |
| **`monty`** | 核心直譯器、位元組碼 VM、heap arena、參考計數 GC（設定 `unsafe_code = "deny"`） |
| **`monty-types`** | 跨宿主邊界共用的 Python 值與型別表達 |
| **`monty-alloc`** | 記憶體追蹤與配置上限強制執行 |
| **`monty-fs`** | 基於 **`cap-std`**（`cap-std = "4.0"`）與 `path_security.rs` 的能力導向檔案系統 |
| **`monty-runtime`** | 執行編排與執行時期整合 |
| **`monty-proto`** | 工作行程通訊的線協定定義 |
| **`monty-pool`** | 透過 **HTTP/2 上 gRPC** 通訊的子行程工作池 |
| **`monty-wasm-runtime`** | 瀏覽器／WebAssembly 執行時期目標 |
| **`monty-python`** | 基於 **PyO3** 的 Python 綁定（`pydantic-monty`，約 4.5 MB wheel） |
| **`monty-js`** | JavaScript / TypeScript 綁定（`@pydantic/monty`） |
| **`monty-type-checking`** 與 **`monty-typeshed`** | 內建 **Astral `ty`** 靜態型別檢查器與修補版 typeshed（`sys.platform == 'monty'`） |

核心相依套件包含 **`ruff_python_parser`**、**`ruff_python_ast`**、**`ty_python_semantic`**、**`ty_python_core`**、**`salsa`**、**`cap-std = "4.0"`**、**`rustls = "0.23"`**、**`tokio`**、**`logfire`** 與 **`opentelemetry`**。

### 子行程工作池生命週期

為了隔離當機、OOM（記憶體耗盡）與不可復原的資源限制違規，Monty 透過 **`monty-pool`** 管理獨立的子行程工作池並以 gRPC/HTTP/2 通訊：

- **記憶體基準：** 每個 worker 基礎佔用約 **~2 MB**，再加上設定的 `max_memory` 上限。
- **簽出與往返延遲：** 閒置往返 **0.8 ms**、連續暖執行 **0.04 ms**、建立全新工作池約 **~4.5–5 ms**。
- **自動回收：** 預設每完成 **1,000 次 checkout** 後自動回收重建 worker，以限制長期碎片化與殘留狀態。

<figure class="mfig">
  <img src="/images/pydantic-monty-code-mode/fig02-suspend-resume-architecture.zh-hant.svg" alt="單色架構圖，呈現 Monty 子行程工作池、宿主邊界與 CBOR 暫停恢復快照迴圈" loading="lazy" />
  <figcaption><strong>圖 2 — Monty 工作池與暫停／恢復架構。</strong>宿主透過 gRPC/HTTP/2 與隔離的 <code>monty-pool</code> 子行程 worker（基礎記憶體約 ~2 MB）通訊。當客體程式碼觸及宿主函式、未解析名稱或非同步 future 時，Monty 會產生具型別的快照，可立即恢復或序列化為輕量 CBOR 供人工審核閘門、跨主機遷移或 session 分叉。</figcaption>
</figure>

---

## 快照（`dump()`）、暫停／恢復與宿主邊界

由於 Monty 完整掌握整個 VM 堆疊與 heap arena，它能在**運算式執行到一半時暫停**，將狀態序列化為緊湊的二進位負載，並在稍後或甚至另一台主機上恢復執行。

### 二進位快照格式與種類

由 `dump()` 產生的每個快照皆以魔術標頭 **`MONTY\0`** 開頭，接著是格式**版本號**（`19`，向下相容讀取 `18`）與 **CBOR**（Concise Binary Object Representation）負載——大小通常僅有**數 KB**（相較於動輒數百 MB 的虛擬機記憶體映像或實驗性的容器 CRIU — Checkpoint/Restore In Userspace — 檢查點）。

Monty 區分兩種持久化格式：
- **Session dump**（`load_session()`）：在 REPL 回合之間保存存活的 session。
- **Mid-feed snapshot**（`load_snapshot()`）：擷取在宿主邊界暫停的執行中狀態。

四種具型別的快照狀態代表執行進度：
- **`FunctionSnapshot`** — 客體程式碼呼叫外部宿主函式（可檢視 `function_name`、`args`、`kwargs`）。
- **`NameLookupSnapshot`** — 客體程式碼參照未解析的全域變數名稱，交由宿主延遲解析。
- **`FutureSnapshot` / `AsyncFutureSnapshot`** — 客體程式碼 await 一個或多個尚未完成的宿主非同步 future。
- **`MontyComplete`** — 執行順利結束，結果位於 `result.output`。

> **安全性提醒：** Monty **不會對快照進行身份驗證或完整性驗證**。若你需要將 `dump()` 負載跨信任邊界儲存或傳輸（例如訊息佇列、物件儲存或用戶端裝置），呼叫端**必須**先以 **MAC**（訊息鑑別碼）或數位簽章驗證完整性，再呼叫 `load_session()` 或 `load_snapshot()`。

### 宿主邊界設計

所有超出純運算的互動都必須經過明確宣告的宿主邊界：
- **`external_lookup`**：將可呼叫的宿主函式或值注入客體作用域（直接執行或走暫停／恢復流程）。
- **`external_modules`**：提供虛擬可匯入模組（可選附 `.pyi` stub 供靜態型別檢查）。
- **`ClassInstance` / `ClassType`**：暴露宿主支援的物件，可細部控制 **`eager_attrs`**、**`lazy_attrs`**、**`allowed_methods`** 與可選的 **`init=True`**。
- **`cap-std` 檔案系統掛載**：掛載點位於 **VM 外部**，以能力控制代碼（capability handles）而非原始作業系統路徑強制管控，防範路徑遍歷、符號連結逃逸與 TOCTOU（Time-of-Check to Time-of-Use）競態條件。

---

## 快速上手與官方 Python 範例

使用 `uv` 安裝約 4.5 MB 的 Python 綁定（JS/TS 為 `npm install @pydantic/monty`，Rust 為 `cargo add monty` / `monty-pool`）：

```bash
uv add pydantic-monty
```

### 1. 快速上手：巧克力棒熱量計算

在工作池 session 內執行模型撰寫的 Python 程式碼，傳入輸入參數與白名單 `nutrition` 宿主函式：

```python
from pydantic_monty import Monty

code = """
kcal = nutrition('chocolate bar')['kcal']
hours = kcal * 4184 / (bulb_watts * 3600)
print(f'a chocolate bar powers a {bulb_watts} W bulb for {hours:.1f} hours')
"""

with Monty() as pool:
    with pool.checkout() as session:
        session.feed_run(
            code,
            inputs={"bulb_watts": 10},
            external_lookup={"nutrition": lambda food: {"kcal": 230}},
        )
#> a chocolate bar powers a 10 W bulb for 26.7 hours.
```

### 2. 暫停與恢復：`FunctionSnapshot`（`greet('Ada')`）

使用 `feed_start()` 在運算式中途暫停，檢查呼叫參數（可視需求持久化或執行審核），再帶入宿主回傳值恢復執行：

```python
from pydantic_monty import FunctionSnapshot, Monty, MontyComplete

with Monty() as pool:
    with pool.checkout() as session:
        snapshot = session.feed_start('greet(name) + "!"', inputs={"name": "Ada"})

        assert isinstance(snapshot, FunctionSnapshot)
        print(snapshot.function_name, snapshot.args)
        #> greet ('Ada',)

        result = snapshot.resume({"return_value": "hello Ada"})
        assert isinstance(result, MontyComplete)
        print(result.output)
        #> hello Ada!
```

### 3. 搭配宿主 Stub 啟用靜態型別檢查（`get_temperature('London')`）

Monty 內建 **Astral 的 `ty`** 型別檢查器（`monty-type-checking` + `monty-typeshed`，修補為 `sys.platform == 'monty'`）。此功能**預設關閉**；透過 `type_check=True` 開啟後，可用 **`type_check_stubs`**（或 `ExternalModule(..., stubs=...)`）宣告宿主函式簽章。啟用 `prewarm_type_checker` 每個 worker 約增加 **~6 MiB** 記憶體。由於僅執行靜態檢查，動態 `eval()` 與 `exec()` 不會被檢查。

```python
from pydantic_monty import Monty

# 1. Provide type stubs so the static type checker knows about the host function
stubs = """
def get_temperature(city: str) -> float: ...
"""

# 2. Define the actual Python implementation on the host
def get_temperature(city: str) -> float:
    return 21.5

with Monty() as pool:
    # Enable type checking and pass the stubs to the session checkout
    with pool.checkout(type_check=True, type_check_stubs=stubs) as session:
        result = session.feed_run(
            "f'{get_temperature(\"London\")} degrees'",
            external_lookup={"get_temperature": get_temperature},
        )
        print(result)  #> 21.5 degrees
```

若 LLM 傳入錯誤型別（例如將 `int` 傳給預期的 `str`），Monty 會在執行前拋出 `MontyTypingError`，讓代理能即時自我修正。

---

## Python 3.15 子集支援範圍與已知差異

Monty 對已實作的功能嚴格遵循 **CPython 3.15 語意**，同時刻意將語言表面積維持精簡與可預期。

| 分類 | 功能／模組 |
| :--- | :--- |
| **支援語法與核心特性** | `def`、`async def`、閉包、`lambda`、產生器（generators）、類別與多重繼承、`@dataclass`、`match`（**PEP 634**）、f-strings（含 `=`）、`asyncio` |
| **解析期直接拒絕（`NotImplementedError`）** | 非同步產生器、`try*` / `except*` 例外群組、**PEP 695** `type` 別名、`async with`、`async for` |
| **內建標準函式庫** | `json`、`math`、`re`（由 `fancy-regex` 驅動）、`itertools`、`hashlib`、`tomllib`、`os` / `pathlib`（受限範圍）、`io`、`random`、`statistics`、`pydantic` 等 |
| **刻意移除（安全考量）** | `socket`、`subprocess`、`multiprocessing`、`threading`、`ctypes` |
| **尚未實作** | `enum`、`contextlib`、`struct`、`inspect`、`logging`、`traceback`、`uuid`、`urllib` |

### 主要語意差異

- **`assert`**：輸出 **pytest 風格**的詳細斷言失敗訊息。
- **Eager 與 Lazy 內建函式**：`enumerate`、`zip` 與 `reversed` 為 **eager**（立即求值），而 `map` 與 `filter` 為 **lazy**（惰性求值）。
- **`re.finditer`**：回傳 **`list`** 而非串流迭代器（底層為 Rust `fancy-regex`）。
- **動態屬性 hook**：不支援 `__getattr__` 系列方法。

---

## 安全模型與資源限制

Monty 是具備**零隱式權限（zero ambient authority）**的**語言層沙盒**——除非宿主明確授權，客體程式碼無法開啟 socket、建立子行程或碰觸宿主檔案系統。**系統時間（wall clock）**與**作業系統熵源（OS entropy）**則是可設定的例外。

### `checkout(limits=...)` 限制參數

| 參數名稱 | 預設值／用途 |
| :--- | :--- |
| `max_memory` | 限制客體 heap arena 配置上限（疊加於 ~2 MB worker 基準之上） |
| `max_feed_duration_secs` | 單次 `feed_*` 呼叫的實際執行時間上限 |
| `max_turn_duration_secs` | 整個回合（含所有 resume）的總執行時間上限 |
| `max_recursion_depth` | **`1000`** — 防止客體函式堆疊耗盡 |
| `max_suspensions` | **`1000`** — 限制宿主邊界往返次數（觸發不可攔截的 `RuntimeError`） |
| `max_total_sleep_secs` | 限制累計 `asyncio.sleep` 時間 |
| `gc_interval` | **`100,000`** — 觸發循環 GC 的配置次數門檻 |

**其他內部硬性上限：** 字串／串流 **`10 MiB`** · 記憶體內檔案 **`50 MB`** · 熵源 **`1 MiB`** · 非同步參數 **`256 MiB`** · import-stubs **`64 MiB`**。

### Monty 的保證 vs. 不保證事項

| Monty **保證** | Monty **不保證** |
| :--- | :--- |
| 零隱式檔案系統、網路、子行程或 `ctypes` 權限 | **行程內（in-process）Rust crate / CLI** 使用不具 OS 層當機／OOM 隔離（請用 `monty-pool`） |
| 決定性地強制執行記憶體、遞迴深度、執行時間與暫停次數上限 | **WASM 建置**的記憶體隔離強度弱於子行程 worker |
| 核心 `monty` crate 強制 `unsafe_code = "deny"`，且 `cap-std` 掛載位於 VM 外 | **宿主回呼函式**以**完整宿主權限**執行——務必驗證所有來自客體的參數 |
| 透過 `path_security.rs` 實施能力範圍路徑控管 | **快照未經身分驗證**——載入不可信位元組前須驗證 MAC／簽章 |
| 不可攔截的限制錯誤（如觸及 `max_suspensions`）可阻斷惡意 `try/except` 迴圈 | 觸發不可攔截限制錯誤的 session **必須捨棄**，不可重複使用 |

---

## 官方啟動延遲基準測試

Pydantic 的官方基準測試腳本（[`scripts/startup_performance.py`](https://github.com/pydantic/monty/blob/main/scripts/startup_performance.py)）同時量測取得新沙盒的延遲，以及執行 **10 道連續 REPL 指令**（模擬典型代理工作階段）的耗時。

<figure class="mfig">
  <img src="/images/pydantic-monty-code-mode/startup-latency-official.svg" alt="Pydantic 官方啟動延遲圖表，比較 OSS Monty、Agent Sandboxes、WASI wasmtime、Docker、Sandboxing service 與 Pyodide 的新沙盒加上 10 道 REPL 指令總耗時" loading="lazy" />
  <figcaption><strong>圖 3 — 官方啟動延遲基準測試。</strong>取得新沙盒並執行 10 道 REPL 指令的總時間（來源：Pydantic <code>docs/img/startup-latency.svg</code>，由 <code>scripts/startup_performance.py</code> 產生）。</figcaption>
</figure>

### 延遲比較總表

| 沙盒／執行環境 | 新沙盒建立／簽出 | 代理執行（10 道 REPL 指令） | 合計總耗時 |
| :--- | ---: | ---: | ---: |
| **OSS Monty**（本地工作池） | **0.8 ms** | **0.4 ms** | **1.2 ms** |
| **Agent Sandboxes**（Logfire 遠端） | 24 ms | 125 ms | **150 ms** |
| **WASI / wasmtime**（本地） | 16 ms | 180 ms | **200 ms** |
| **Docker**（本地容器） | 195 ms | 700 ms | **900 ms** |
| **Sandboxing service**（遠端微虛擬機） | 1,500 ms | 400 ms | **1,900 ms** |
| **Pyodide**（本地 WASM CPython） | 2,700 ms | —（官方合併圖表四捨五入為 2,700 ms） | **2,700 ms** |

*基準測試方法註腳：* 使用 `scripts/startup_performance.py` 於 **2026-09-03** 在 **Apple M3 Max（96 GB RAM）**、**macOS 26.5.2** 上量測。OSS Monty 數值為從預先建立的本地工作池 checkout 之延遲（建立全新工作池約 `~4.5–5 ms`）；Agent Sandboxes 數值為透過網路從預熱遠端池 checkout 之延遲。

<figure class="mfig">
  <img src="/images/pydantic-monty-code-mode/fig03-sandbox-latency-benchmarks.zh-hant.svg" alt="雙尺度單色延遲拆解圖，比較 OSS Monty 次毫秒級操作與 WASI、Docker、Sandboxing service 及 Pyodide" loading="lazy" />
  <figcaption><strong>圖 4 — 雙尺度沙盒延遲拆解。</strong>由於 OSS Monty 僅需 <strong>1.2 ms</strong>（較本地 Docker 快 750 倍、較 Pyodide 快 2,250 倍），雙尺度視圖可清晰區分次毫秒級工作池操作（連續暖執行 0.04 ms、10 道 REPL 0.4 ms、閒置簽出 0.8 ms、新建工作池 ~4.5–5 ms）與數百毫秒至數秒的替代方案。</figcaption>
</figure>

---

## 替代方案質化功能比較

依據 Pydantic 官方 [`docs/alternatives.md`](https://pydantic.dev/docs/monty/reference/alternatives/) 比較矩陣，下表整理各方案在語言完整度、安全性、執行位置、成本、設定難度、檔案掛載與快照能力的差異：

| 技術／沙盒 | 語言完整度 | 安全模型 | 執行環境 | 新沙盒＋10 REPL | 開源／授權 | 設定複雜度 | 檔案掛載支援 | 快照支援 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **OSS Monty**（Pydantic） | 部分（嚴格 Python 3.15 子集） | 嚴格（白名單宿主函式） | 本地 | **~1.2 ms**（`0.8 ms` 簽出；`~5 ms` 新池） | 免費／開源（MIT） | 容易 | 容易（透過 `cap-std` 宿主綁定） | 直譯器層級（**KB 等級**，CBOR） |
| **Agent Sandboxes**（Pydantic Logfire） | 部分（嚴格 Python 3.15 子集） | 嚴格 | 遠端（US & EU beta） | **~150 ms**（`24 ms` 簽出） | 非免費（託管） | 容易 | Volumes | 直譯器層級（**KB 等級**，7 天 ID） |
| **Docker** | 完整（CPython） | 良好（容器隔離） | 本地 | ~900 ms（`195 ms` 新建） | 免費／開源 | 中等 | 容易 | CRIU 映像（實驗性） |
| **Pyodide** | 完整（WASM 版 CPython） | 較弱（執行時期邊界較廣） | 本地 | ~2,700 ms | 免費／開源 | 中等 | 無 | 無 |
| **starlark-rust** | 非常有限（類 Python 方言） | 良好 | 本地 | ~1.3 ms | 免費／開源 | 容易 | 不支援 | 無 |
| **WASI / wasmtime** | 部分（視客體執行時期而定） | 接近完整／嚴格 | 本地 | ~200 ms（`16 ms` 新建） | 免費／開源 | 中等 | 容易 | 無 |
| **Sandboxing service**（如微虛擬機） | 完整 | 嚴格 | 遠端 | ~1,900 ms（`1,500 ms` 新建） | 非免費 | 中等 | 困難 | VM 記憶體映像（**數百 MB**） |
| **YOLO Python**（直接 `exec`/`eval`） | 完整 | 無隔離 | 本地 | ~0.1 ms / 30 ms | 免費／開源 | 容易 | 容易／危險 | 無 |

---

## 在瀏覽器執行 Monty（WASM 示範）

由於 Monty 沒有任何 C 擴充套件，可透過 **`monty-wasm-runtime`** 與 **`@pydantic/monty`** 乾淨地編譯為 WebAssembly，直接在使用者瀏覽器端執行，無須下載數十 MB 的 CPython WASM 執行環境。Pydantic 官方提供了致敬 **xkcd 353（「Antigravity」）** 的瀏覽器互動範例，實證 Monty 能在純前端流暢執行 Python。

<figure class="mfig">
  <img src="/images/pydantic-monty-code-mode/antigravity-wasm-demo.avif" alt="Pydantic Monty 官方瀏覽器 WebAssembly 示範截圖，致敬 xkcd 353 Antigravity" loading="lazy" />
  <figcaption><strong>圖 5 — 官方瀏覽器 WASM 示範（xkcd 353 Antigravity）。</strong>透過 <code>monty-wasm-runtime</code> 編譯為 WebAssembly 的 Monty 直接在瀏覽器內執行 Python，無須下載 CPython（來源：<code>pydantic/monty</code> <code>examples/antigravity/antigravity-screenshot.png</code>）。</figcaption>
</figure>

---

## 術語速查表（Glossary）

| 術語／縮寫 | 說明 |
| :--- | :--- |
| **API** | Application Programming Interface（應用程式介面），定義服務或宿主函式的呼叫契約。 |
| **AST** | Abstract Syntax Tree（抽象語法樹），程式碼經解析器（如 `ruff_python_parser`）產生的結構化樹狀表示。 |
| **cap-std** | Rust 的能力導向標準函式庫，透過控制代碼在客體 VM 外部強制限制檔案系統存取範圍。 |
| **CBOR** | Concise Binary Object Representation（RFC 8949），Monty `dump()` 所使用的緊湊二進位序列化格式。 |
| **CLI** | Command-Line Interface（命令列介面），直接透過終端機執行的程式。 |
| **CPython** | 以 C 撰寫的官方標準 Python 實作（有別於 Monty 的 Rust 直譯器）。 |
| **CRIU** | Checkpoint/Restore In Userspace，Linux 上實驗性的容器行程快照與還原機制。 |
| **FFI** | Foreign Function Interface（外部函式介面），跨語言呼叫原生 C/系統函式的機制（Monty 客體執行迴圈內無 FFI）。 |
| **FOSS** | Free and Open-Source Software（自由與開源軟體），指以 MIT 等開源授權釋出的軟體。 |
| **GC** | Garbage Collection（垃圾回收），自動釋放記憶體；Monty 結合參考計數與週期性循環 GC（`gc_interval`）。 |
| **gRPC** | 高效能遠端程序呼叫（RPC, Remote Procedure Call）框架，`monty-pool` 用來透過 HTTP/2 與子行程 worker 通訊。 |
| **HTTP/2** | 支援多工的二進位 HTTP 協定，承載 `monty-pool` 的 gRPC 流量。 |
| **I/O (IO)** | 輸入／輸出操作（檔案、網路、串流），在 Monty 內預設全面禁止，僅能經宿主授權執行。 |
| **JSON** | JavaScript Object Notation，傳統 LLM 工具呼叫 Schema 最常使用的文字資料格式。 |
| **LLM** | Large Language Model（大型語言模型），負責產生工具呼叫或 `run_code` Python 腳本的推理模型。 |
| **MAC** | Message Authentication Code（訊息鑑別碼），用於驗證未經 Monty 驗證之快照完整性的密碼學標籤。 |
| **MCP** | Model Context Protocol，標準化代理如何探索與呼叫外部工具的開放協定。 |
| **OOM** | Out of Memory（記憶體耗盡），可藉由 `max_memory` 與子行程 worker 隔離降低影響範圍。 |
| **OS** | Operating System（作業系統），管理行程、記憶體、熵源與檔案系統邊界的宿主核心。 |
| **OSS** | Open-Source Software（開源軟體），此處指以 MIT 授權釋出的 `pydantic/monty`。 |
| **PEP 634** | 引入結構化模式比對（`match` / `case`）的 Python 增強提案，Monty 已支援。 |
| **PEP 695** | 引入 `type` 別名語法的 Python 增強提案，目前於 Monty 解析期拒絕。 |
| **PyO3** | Rust 與 Python 的綁定框架，用來建置 `pydantic-monty`（`monty-python`）套件。 |
| **PyPI** | Python Package Index，託管第三方 Python 套件（如 `numpy`、`pandas`）的官方儲存庫。 |
| **REPL** | Read-Eval-Print Loop，具備狀態保留的多回合互動式執行會話。 |
| **SDK** | Software Development Kit（軟體開發套件），指各語言綁定或用戶端函式庫（如 `pydantic-monty`、`@pydantic/monty`）。 |
| **TOCTOU** | Time-of-Check to Time-of-Use 競態條件漏洞，透過 `cap-std` 能力控制代碼而非路徑字串來緩解。 |
| **VM** | Virtual Machine（虛擬機），指 Monty 自訂的 Rust 位元組碼執行引擎（或替代方案中的遠端微虛擬機）。 |
| **WASI** | WebAssembly System Interface，在瀏覽器外執行 WASM 的標準能力介面（如 `wasmtime`）。 |
| **WASM** | WebAssembly，可攜式二進位指令格式，用於 `monty-wasm-runtime` 瀏覽器端執行。 |

---

## 核心重點總結

1. **當隔離性、啟動速度與嚴格宿主邊界比完整 PyPI 生態更重要時，優先選擇 Monty。** 如果你的代理主要是編排具型別的宿主工具、過濾 JSON、彙整數據並執行 `asyncio.gather`，Monty 能以 **1.2 ms** 總耗時、**零 CPython 啟動**與 **KB 等級 CBOR 快照**完成任務。
2. **漸進式導入 Code Mode。** 先用 `CodeModeToolset`（`pydantic-ai-harness[codemode]`）將高對話量的查詢工具收斂在 `run_code` 背後，敏感工具保留 `model_facing=True` 或加上 `requires_approval=True`，並開啟 `type_check=True` 與 stub，讓 LLM 在執行前就攔截簽章錯誤。
3. **嚴守沙盒邊界。** 正式環境一律使用子行程工作池（`monty-pool`），在每個宿主回呼內驗證傳入參數，為持久化儲存的 `dump()` 位元組加上 MAC／簽章驗證，並在觸發不可攔截限制錯誤時直接捨棄該 session。

<p class="mfig-source-note"><span class="mfig-source-label">REFERENCES &amp; VERIFIED LINKS</span> <a href="https://pydantic.dev/docs/monty/get-started/" target="_blank" rel="noopener noreferrer">Get started — Pydantic Monty</a> · <a href="https://github.com/pydantic/monty" target="_blank" rel="noopener noreferrer">pydantic/monty (GitHub)</a> · <a href="https://pydantic.dev/docs/monty/reference/alternatives/" target="_blank" rel="noopener noreferrer">Alternatives — Pydantic Monty</a> · <a href="https://pydantic.dev/docs/monty/concepts/security/architecture/" target="_blank" rel="noopener noreferrer">Security — Pydantic Monty</a> · <a href="https://pydantic.dev/docs/monty/concepts/resource-limits/" target="_blank" rel="noopener noreferrer">Resource limits — Pydantic Monty</a> · <a href="https://pydantic.dev/docs/monty/concepts/snapshots/" target="_blank" rel="noopener noreferrer">Snapshots — Pydantic Monty</a> · <a href="https://pydantic.dev/docs/monty/concepts/type-checking/" target="_blank" rel="noopener noreferrer">Type checking — Pydantic Monty</a> · <a href="https://pydantic.dev/docs/monty/concepts/host-functions/" target="_blank" rel="noopener noreferrer">Host functions — Pydantic Monty</a> · <a href="https://pydantic.dev/docs/monty/limitations/" target="_blank" rel="noopener noreferrer">Limitations — Pydantic Monty</a> · <a href="https://pydantic.dev/docs/ai/harness/code-mode/" target="_blank" rel="noopener noreferrer">Code Mode — Pydantic AI Harness</a> · <a href="https://pydantic.dev/logfire/agent-sandboxes" target="_blank" rel="noopener noreferrer">Agent Sandboxes — Pydantic Logfire</a> · <a href="https://github.com/pydantic/monty/blob/main/scripts/startup_performance.py" target="_blank" rel="noopener noreferrer">scripts/startup_performance.py (GitHub)</a> · <a href="https://blog.cloudflare.com/code-mode/" target="_blank" rel="noopener noreferrer">Code Mode: the better way to use MCP (Cloudflare Blog)</a> · <a href="https://www.anthropic.com/research/code-execution-with-mcp" target="_blank" rel="noopener noreferrer">Code execution with MCP (Anthropic Engineering)</a> · <a href="https://platform.claude.com/docs/en/agents-and-tools/tool-use/programmatic-tool-calling" target="_blank" rel="noopener noreferrer">Programmatic tool calling (Claude Docs)</a></p>
