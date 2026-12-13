---
title: "Pydantic Monty 與 Code Mode：免重型容器解決 MCP 大數據瓶頸與架構演進"
description: "深度解析 Pydantic Monty——以 Rust 從頭打造的極簡安全 Python 直譯器——如何以微秒級啟動與 KB 級狀態快照，讓 Code Mode 徹底解決 MCP 傳統 JSON Tool Calling 的大數據 Context 膨脹難題。"
pubDate: 2026-12-13T07:42:54+01:00
category: "AI Infrastructure"
tags: ["Pydantic Monty", "Code Mode", "MCP", "AI Agents", "Rust", "Sandboxing", "LLM", "Context Window"]
keywords: ["Pydantic Monty 教學", "Code Mode MCP 架構", "Rust Python 沙盒", "LLM 程式碼執行沙盒", "MCP 大數據處理瓶頸", "Context Window Token 膨脹", "Programmatic Tool Calling", "JSON Tool Calling 與 Code Mode 比較", "Monty 快照恢復 Snapshot Resume", "微秒級 Python 沙盒", "Docker Pyodide Monty 延遲對比", "Pydantic AI CodeMode", "Rust 字節碼虛擬機", "AI Agent 安全沙盒隔離", "V8 Isolate 與 Monty", "FFI 外部函式呼叫", "MCP 架構演進", "Ruff 解析器 Ty 型別檢查"]
featured: false
author: "Alex.Hsiao"
readTime: "13 分鐘閱讀"
cardImage: ./cover.webp
cardImageAlt: "Pydantic Monty 微秒級 Rust Python 沙盒與 Code Mode MCP 大數據過濾架構專題封面"
---

# Pydantic Monty 與 Code Mode：免重型容器解決 MCP 大數據瓶頸與架構演進

在生產環境開發 AI Agent 的前幾年，想讓大語言模型（LLM）存取外部系統，標準做法幾乎清一色是 **JSON Tool Calling**：模型挑選一個工具名稱、填入 JSON 參數、等待伺服器執行並回傳結果，接著再決定下一步。當 Agent 只需要查一次天氣或建一筆行事曆事件時，這種循環運作得很好；但只要任務碰上真實世界的工程資料——例如 500 筆資料庫查詢結果、數 MB 的網頁 HTML 定價表，或需要串接十個相依 API 的流程——傳統 Tool Calling 就會撞上「多輪往返延遲」與 **Context Window（上下文視窗）Token 膨脹**的雙重高牆。

為了突破這道瓶頸，業界逐步收斂出 **Code Mode**（又稱 *Programmatic Tool Calling*，程式化工具呼叫）：不再讓模型一輪一輪發送 JSON 工具呼叫，而是直接讓 LLM 寫出一段 Python 腳本，在沙盒內完成迴圈、條件判斷、非同步並發呼叫與資料過濾，最後只把精煉後的結果回傳給模型。然而，過去最大的工程難題一直是：**要在哪裡安全執行 AI 產生的程式碼，才不會每跑一步就付出 200 毫秒到 2,800 毫秒的容器或 WebAssembly 冷啟動代價？** 由 Pydantic 團隊開源的 **[Pydantic Monty](https://github.com/pydantic/monty)** 正是為此而生——它是一個以 Rust 從頭編寫的極簡安全 Python 直譯器，啟動只需**微秒（µs）級**，執行狀態快照只有**幾 KB**，讓 Code Mode 真正具備高頻生產環境的實用性。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://pydantic.dev/articles/pydantic-monty" target="_blank" rel="noopener noreferrer">Pydantic Monty: you probably don't need a full sandbox</a> · <a href="https://github.com/pydantic/monty" target="_blank" rel="noopener noreferrer">pydantic/monty</a> · <a href="https://pydantic.dev/docs/ai/harness/code-mode/" target="_blank" rel="noopener noreferrer">Pydantic AI Code Mode</a></p>

<figure class="mfig">
  <img src="/images/pydantic-monty-code-mode/fig01-monty-official.avif" alt="Pydantic Monty 官方控制力與能力光譜圖，展示 Monty 位於 JSON Tool Calling 與完整電腦控制之間" loading="lazy" />
  <figcaption>圖 1 — Pydantic 官方發佈的控制力與能力光譜（Continuum）：Monty 精準定位於 JSON Tool Calling 右側，在不交出系統控制權的前提下，為 Agent 解鎖迴圈、條件邏輯與本地資料轉換能力。來源：<a href="https://pydantic.dev/articles/pydantic-monty" target="_blank" rel="noopener noreferrer">pydantic.dev/articles/pydantic-monty</a>。</figcaption>
</figure>

---

## 1. 核心觀念白話導讀與術語速查表

在深入 Rust 字節碼虛擬機與 Model Context Protocol（MCP）管線之前，先用一般工程師熟悉的語言釐清幾個關鍵技術名詞：

- **MCP（Model Context Protocol，模型上下文協定）：** 由 Anthropic 推廣的開放標準，讓 AI 模型能透過統一的 Client-Server 介面探索並呼叫外部工具、資料庫與 API，底層通常採用 **JSON-RPC**（以 JSON 格式編碼的輕量級遠端程序呼叫協定）進行通訊。
- **Context Window 與 Token Bloat（上下文視窗與 Token 膨脹）：** Context Window 是 LLM 的「工作記憶體」，系統提示詞、工具定義、對話紀錄與工具回傳值都會消耗其中的 Token。當大量冗長的 JSON Schema 或未經過濾的原始 API 回應灌入視窗時，就會發生 **Token 膨脹**，導致帳單暴增、首字延遲（TTFT）變慢，甚至出現「資訊淹沒在中間（Lost in the Middle）」的推理退化。
- **AST（抽象語法樹）與 Bytecode VM（字節碼虛擬機）：** 執行 Python 程式時，直譯器會先將原始碼解析為語法結構樹（**AST**），再編譯成精簡指令（**Bytecode**）交由虛擬機（**VM**）執行。Monty 直接採用 [Ruff](https://github.com/astral-sh/ruff) 的 Rust Python 解析器建立 AST，並運行自研的 Rust 字節碼 VM，完全不依賴 CPython。
- **GIL（Global Interpreter Lock，全域直譯器鎖）：** CPython 用來保證同一時間只有一個執行緒執行 Python 字節碼的互斥鎖。由於 CPython 深度綁定作業系統狀態、全域模組與 GIL，我們無法在同一個 CPython 行程內靠 `exec()` 安全隔離不受信任的 AI 程式碼——惡意或出錯的腳本可能篡改全域變數、耗盡記憶體或存取 `os`/`sys`。
- **Wasm / Pyodide：** **WebAssembly（Wasm）** 是一種可攜式二進位沙盒指令格式，而 **Pyodide** 則是將整套 CPython 與科學計算套件編譯成 Wasm。雖然隔離性強，但因為必須在 Wasm 內啟動完整 CPython 環境，基準測試中冷啟動往往需要約 2,800 毫秒。
- **V8 Isolate：** Chrome 與 Cloudflare Workers 所採用的輕量級 JS/Wasm 隔離執行環境。Cloudflare 的 Code Mode MCP 伺服器便是透過 Dynamic Worker Loaders（V8 Isolates）來安全執行 TypeScript/JavaScript；而 Monty 則把同等級的嵌入式輕量隔離體驗帶進了 **Python** 生態系。
- **FFI（外部函式介面）與 External Functions：** 讓一種語言的執行環境（Monty 的 Rust VM）安全呼叫另一種語言函式（宿主端的 Python、Rust 或 Node.js）的橋樑。在 Monty 中，AI 程式碼完全沒有作業系統存取權，*唯一*與外界互動的方式就是透過開發者明確註冊的外部函式。
- **Snapshot / Resume（快照與恢復）：** 在程式執行到一半時暫停，將整個呼叫堆疊、變數與指令指標序列化成極小的位元組陣列（**Snapshot**），存入資料庫或傳送到另一台機器，之後再反序列化從中斷的那一行繼續執行（**Resume**）。

### 關鍵術語速查表

| 術語 | 白話解釋 | 在 Code Mode 中的核心角色 |
| :--- | :--- | :--- |
| **MCP / JSON-RPC** | 透過 JSON 訊息連接 LLM 與外部工具的標準協定 | 傳統 MCP 將每個端點暴露為獨立工具，導致 Schema 過多與多輪往返開銷 |
| **Token Bloat** | 過多工具定義或龐大原始資料塞爆 LLM 工作記憶體 | 推高推論成本、拉長延遲並降低模型準確率 |
| **AST / Bytecode VM** | 將程式碼解析為語法樹並在虛擬機中執行編譯後的指令 | 讓 Monty 能在直譯器層級嚴格強制記憶體、遞迴與執行時間上限 |
| **GIL** | CPython 綁定共用狀態的行程級執行鎖 | 解釋為何不能直接用宿主 Python 的 `exec()` 跑 AI 程式碼 |
| **Wasm / Pyodide** | 編譯至 WebAssembly 執行的完整 CPython | 隔離性高，但約 2.8 秒的啟動延遲對每輪 Agent 腳本來說太重 |
| **V8 Isolate** | 邊緣運算與無伺服器常用的輕量級 JS/Wasm 沙盒 | 適合 JS Code Mode；Monty 為 Python 提供同等速度的原生解方 |
| **FFI / 外部函式** | 沙盒向宿主端請求能力的受控回呼邊界 | 徹底隱藏檔案系統、網路與機密金鑰，只開放審計過的函式介面 |
| **Snapshot / Resume** | 將 VM 執行中狀態凍結為位元組並於日後接續執行 | 支援持久化工作流、非同步等待與人工審批（Human-in-the-loop） |

---

## 2. 架構演進：從 JSON Tool Calling 到 Code Mode MCP

要理解 Pydantic 為什麼要打造 Monty，可以先回顧 2023 至 2026 年間 Agent 工具呼叫架構的三個演進階段：

1. **第一階段 — 循序 JSON Tool Calling（2023–2024）：** 開發者把每個能力（`get_user`、`list_orders`、`get_invoice`）寫成 JSON Schema 放進 System Prompt。若要串接三個端點，模型就得跟伺服器來回三次；更糟的是，每一次工具回傳的完整 JSON 都會被塞進對話紀錄，在下一輪重新計算 Token。
2. **第二階段 — 標準化 MCP 伺服器（2024–2025）：** MCP 統一了 IDE、桌面端與雲端 Agent 探索與呼叫工具的介面。但當企業把 GitHub、Jira、Slack 與雲端基建 API 全接上 MCP 後，規模瓶頸隨之浮現：光是在對話開始前載入上百個工具的 JSON 定義，就會吃掉數萬個 Token。
3. **第三階段 — Code Mode 與程式化工具呼叫（2025–2026）：** Anthropic（*Code Execution with MCP* / *Programmatic Tool Calling*）、Cloudflare（*Code Mode* MCP）與 HuggingFace（`smolagents`）先後驗證了一個關鍵事實：**LLM 在預訓練階段看過數十億行真實的 Python 與 TypeScript 程式碼。** 讓模型直接寫 `for` 迴圈、`if` 過濾條件或 `asyncio.gather()` 並發呼叫，遠比讓它一輪一輪拼接 JSON-RPC 更自然、更少出錯。對 Agent 而言，上百個工具被濃縮成單一 `run_code`（或 `search` + `execute`）介面。

在第三階段中，唯一缺席的拼圖就是**專為 Python 打造的輕量沙盒**——過去團隊往往只能在「不安全的 `exec()`」、「笨重的本機 Docker 容器」或「需要跨網路呼叫的雲端沙盒」之間做痛苦妥協。

---

## 3. 為什麼傳統沙盒不適合高頻 Agent 迴圈？

當 Agent 在推理迴圈中需要高頻執行短小的 AI 產生腳本時，沙盒的啟動延遲與維運複雜度會直接決定系統能否落地。

傳統沙盒採取的是**「由全到無（反向鎖定）」**的思路：先啟動一個完整的 Linux 容器或微虛擬機（擁有完整檔案系統、網路堆疊、作業系統呼叫與完整 CPython），再靠 `seccomp`、AppArmor、網路命名空間與唯讀掛載逐一封鎖危險操作。正如 Cursor 工程團隊在探討 Agent 沙盒時指出的，要在 Linux、macOS 與 Windows 上維持一致且無漏洞的封鎖邊界，維護成本極高且極易遺漏。

**Pydantic Monty 則反其道而行（「由左向右，預設零權限」）：**

- **預設完全隔離：** 在 Monty 沙盒內，檔案系統、環境變數與網路**根本不存在**。沒有 `os.system`、沒有 `socket`，也沒有任何環境金鑰可被竊取。
- **透過外部函式明確授權：** 宿主端只將允許呼叫的函式、輸入參數與虛擬掛載點注入沙盒。
- **零外部依賴嵌入：** Monty 只是一個約 4.5 MB 的套件（Python 版 `pydantic-monty`、JS/TS 版 `@pydantic/monty`、Rust 版 `monty`），在 CPython 中執行僅增加約 5 MB 記憶體——不需要 Docker Daemon、不需要 Sidecar 容器，也不需要第三方雲端 API Key。

<figure class="mfig">
  <img src="/images/pydantic-monty-code-mode/fig02-monty-vs-containers-zh-hant.svg" alt="Pydantic Monty 與 Docker、雲端沙盒、Pyodide 在啟動延遲、記憶體佔用與狀態快照大小之對比圖" loading="lazy" />
  <figcaption>圖 2 — 主流 Python 沙盒執行環境的延遲與架構對比。Monty 將 Rust 字節碼虛擬機直接嵌入宿主行程，徹底消除容器啟動與 Wasm 初始化開銷。</figcaption>
</figure>

### 執行環境對比：Monty vs. 傳統替代方案

| 比較維度 | Pydantic Monty (OSS) | Docker 容器 | 雲端沙盒服務 (E2B / Modal) | Pyodide (Wasm CPython) |
| :--- | :--- | :--- | :--- | :--- |
| **冷啟動延遲** | **~4.5 µs**（0.004 ms；含 `ty` 型別檢查約 4.8 ms；池化 `<1 ms`） | ~195 ms | ~1,000 ms – 1,500 ms+ | ~2,800 ms |
| **安全模型** | **能力白名單**（預設無 OS / 檔案 / 網路） | 作業系統隔離（需手動封鎖 Syscall 與網路） | 遠端微虛擬機 / 容器隔離 | Wasm 線性記憶體沙盒 |
| **狀態快照大小** | **個位數 KB**（VM 狀態直接序列化） | 原生不支援執行中可攜快照 | 數 GB（完整 VM 記憶體快照） | 龐大的 Wasm 堆積序列化 |
| **部署與維運** | `uv add pydantic-monty`（約 4.5 MB） | 需維護 Docker Daemon 與映像檔 | 需外部雲端帳號與跨網呼叫 | 瀏覽器 / Node Wasm 套件 |
| **第三方 C 擴充套件** | 不支援（透過宿主端轉接函式與 Dataclass） | 支援（完整 `pip` 生態） | 支援（完整 `pip` 生態） | 部分支援（需 Wasm 編譯版） |
| **最適合場景** | **Code Mode 編排、資料過濾、高頻 Agent** | 需執行任意 `pip` 與完整編譯的開發任務 | 長時間執行且需完整 Linux Shell 的 Coding Agent | 瀏覽器前端互動式 Notebook |

*註：以上延遲數據整理自 Pydantic 官方公開基準測試（`pydantic.dev/articles/pydantic-monty` 與 `github.com/pydantic/monty`）。*

---

## 4. 深入 Monty 核心：Rust VM、`ty` 型別檢查與快照恢復機制

Monty **不是**把 CPython 拔掉內建函式的閹割版，也不是編譯成 Wasm 的 Python，而是一個以 Rust 從零打造的 Python 3.15 目標直譯器，具備四大技術支柱：

1. **Ruff 解析器 + 自研 Rust 字節碼 VM：** Monty 使用 Ruff 經過大量實戰驗證的 Rust Python 解析器，將 AI 產生的程式碼編譯為專屬字節碼，並在 VM 內部強制執行記憶體上限、遞迴深度與執行逾時保護。
2. **內建 Astral `ty` 靜態型別檢查：** 在執行任何一行指令前，Monty 可先用內建的極速 Rust 型別檢查器 [`ty`](https://docs.astral.sh/ty/)，對照宿主端提供的型別存根（`type_check=True`，基準測試總耗時約 4.8 ms）。若 LLM 幻覺寫錯參數名稱或把 `str` 傳給預期 `int` 的函式，在真正呼叫外部 API 前就會被精準攔截並回報給模型修正。
3. **外部函式回呼（暫停並分派）：** 當沙盒內的腳本呼叫註冊的外部函式（例如 `get_temp(lat, lng)` 或 `query_db(sql)`）時，Monty VM 會暫停執行，透過 FFI 邊界將參數交給宿主應用程式，等待同步或非同步結果後再把回傳值送回 VM。整個過程中，沙盒**完全看不到**資料庫密碼、HTTP Client 或任何機密憑證。
4. **KB 級狀態快照與恢復（Snapshot / Resume）：** 由於整個 VM 堆疊與記憶體都由 Rust 掌控，Monty 能將執行到一半的狀態序列化為僅幾 KB 的位元組（`dump` / `load`）。當外部函式需要等待人工審批（Human-in-the-loop）或長耗時的非同步工作流時，伺服器只需把這幾 KB 存入 Redis 或 Postgres 並釋放記憶體，數小時後仍可在另一台 Worker 機器上從原處無縫接續執行。

```python
import pydantic_monty

code = "print(f'{get_greeting(tone=\"friendly\")} {place}')"
type_stubs = """
def get_greeting(tone: str) -> str: ...
place: str
"""

m = pydantic_monty.Monty(
    code,
    inputs=["place"],
    external_functions=["get_greeting"],
    type_check=True,
    type_check_stubs=type_stubs,
)

def get_greeting(tone: str) -> str:
    return "Hello" if tone == "friendly" else "Greetings"

m.run(inputs={"place": "World"}, external_functions={"get_greeting": get_greeting})
```

---

## 5. Code Mode + Monty 如何解決 MCP 大數據 Context 難題

將 **Code Mode** 與 **Monty** 結合，最大的實戰價值就是徹底解決**大數據導致的 Context Window 耗盡問題**。

我們可以從兩個具體場景看出差異：

### 場景 A：多步驟相依並發（天氣查詢 Agent 基準測試）

在 Pydantic 官方的天氣 Agent 基準測試中（使用 Claude Sonnet 4.5 比較倫敦與巴黎的天氣，串接 `get_lat_lng`、`get_temp` 與 `get_weather_description` 三個工具）：

- **傳統 JSON Tool Calling：** 因為後續工具依賴前一步的輸出，模型必須進行 **4 到 7 輪循序往返**。總計耗時 **12.2 秒**、消耗 **4.1k 輸入 Token**、480 輸出 Token、成本 **\$0.019**。
- **Code Mode + Monty：** 模型直接寫出**一段**包含 `asyncio.gather()` 的 Python 腳本，先並發查詢兩座城市的座標，再並發查詢氣溫，最後並發取得天氣描述並組裝回傳字典。總計只需 **2 次 LLM 呼叫**、耗時 **9.1 秒**、輸入降為 **3.3k Token**、輸出 493 Token、成本 **\$0.017**。

### 場景 B：在資料進入 LLM 之前先完成數 MB 級過濾

天氣範例的回傳資料很小，省下的 Token 還不算驚人；但換成實務中常見的「用 Playwright + BeautifulSoup 爬取 AI 廠商定價網頁」、「從 Postgres 撈取 500 筆客服工單」或「掃描 10,000 行 Kubernetes 日誌」時，差距就會呈指數級放大：

- **沒有 Code Mode 時：** 每次工具呼叫的原始輸出都會直接塞進對話歷史。光是一份完整 HTML 網頁或 500 筆 JSON 陣列，就能瞬間灌入 **50,000+ Token**，不僅後續每一輪都要重複付費，還會讓模型在雜訊中迷失重點。
- **採用 Code Mode + Monty 後：** 宿主端只暴露 `open_page()` 與 `beautiful_soup()`（回傳輕量的 `Tag` dataclass 介面而非原始 CPython 物件）或 `fetch_logs()`。LLM 寫出的 Python 腳本會在 Monty 沙盒內完成迴圈遍歷、CSS 選擇器提取、欄位清洗與聚合計算，最後**只把符合條件的 5 筆精煉結果**（僅數百位元組）回傳進 Context Window。

<figure class="mfig">
  <img src="/images/pydantic-monty-code-mode/fig03-large-data-flow-zh-hant.svg" alt="資料流向對比圖：傳統 MCP JSON Tool Calling 將龐大資料灌入 LLM Context Window，而 Code Mode + Monty 在沙盒內完成過濾與聚合" loading="lazy" />
  <figcaption>圖 3 — Code Mode + Monty 消除大數據 Token 膨脹的資料流向對比：龐大的 API 回應、HTML 樹與多輪迴圈全數留在宿主與沙盒邊界內消化，只有最終精煉摘要進入 LLM 上下文。</figcaption>
</figure>

### 架構能力對比：傳統 Tool Calling vs. Code Mode (Monty)

| 評估面向 | 傳統 JSON Tool Calling | Code Mode + Monty |
| :--- | :--- | :--- |
| **控制流程（迴圈 / `if` / 錯誤處理）** | 由 LLM 透過多輪網路往返控制 | 在單一回合內於 Python 確定性執行 |
| **並發執行能力** | 僅限模型單輪同時發出多個獨立工具呼叫 | 可透過 `asyncio.gather()` 編排跨階段相依並發 |
| **大數據負載（HTML / 日誌 / 報表）** | 原始資料直接灌入 Context Window，Token 成本暴增 | 於沙盒內就地過濾與聚合，僅回傳精煉結論 |
| **工具定義開銷** | 每輪請求都需攜帶數十個 JSON Schema | 僅需單一 `run_code` 工具搭配精簡 Python 型別存根 |
| **執行前型別防呆** | 呼叫當下才做 JSON 參數驗證 | 執行前即以 `ty` 對整段腳本進行靜態型別檢查 |
| **跨時段暫停與恢復** | 依賴重放冗長的對話歷史 | 直接將 VM 狀態序列化為幾 KB 快照（`dump` / `load`） |

---

## 6. 限制與實務選型建議

Monty 刻意保持極簡設計，在導入生產環境前，工程團隊應清楚掌握它的適用邊界：

- **不直接支援任意 `pip` 套件：** Monty 實作的是專為 Agent 最佳化的 Python 3.15 子集（支援函式、`async`/`await`、閉包、推導式、f-string、型別標註，以及 `sys`、`typing`、`asyncio`、`pathlib` 等核心模組，`re`、`datetime`、`json` 亦陸續完善中），但不支援直接在 VM 內載入 NumPy、Pandas 或 C 擴充套件。若業務需要複雜資料科學運算，正確做法是在**宿主端透過外部函式提供介面**（例如將 DuckDB、Polars 或 BeautifulSoup 封裝成乾淨的型別函式與 Dataclass），讓沙盒負責調度而非直接執行底層套件。
- **語法覆蓋度持續演進：** 使用者自訂 `class`、`match` 語句與上下文管理器（`with`）仍在持續補齊中；不過透過宿主端回傳 `dataclass`，沙盒內的程式碼已經能流暢讀取屬性與呼叫物件方法。
- **何時仍應選用完整容器：** 如果你要打造的是像 Claude Code 或 Cursor 這類需要真實 Linux 檔案系統、`bash`、`git` 編譯器與任意 `pip install` 的互動式開發 Agent，Docker 容器或雲端微虛擬機（Modal、E2B、Daytona）依然是不可替代的選擇。

**總結來說：** 絕大多數企業自動化與資料處理型 Agent 並不需要一整套 Linux 核心——它們真正需要的只是迴圈、條件判斷、非同步並發與安全的本地資料過濾。**Pydantic Monty** 用微秒級啟動的 Rust 字節碼虛擬機取代笨重容器，讓 Code Mode 真正成為每個 Python 團隊都能輕鬆引入的標準元件。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES &amp; REFERENCES</span> <a href="https://pydantic.dev/articles/pydantic-monty" target="_blank" rel="noopener noreferrer">Pydantic Monty: you probably don't need a full sandbox</a> · <a href="https://github.com/pydantic/monty" target="_blank" rel="noopener noreferrer">pydantic/monty</a> · <a href="https://pydantic.dev/docs/ai/harness/code-mode/" target="_blank" rel="noopener noreferrer">Pydantic AI Code Mode</a> · <a href="https://www.anthropic.com/engineering/code-execution-with-mcp" target="_blank" rel="noopener noreferrer">Code execution with MCP: Building more efficient agents (Anthropic)</a> · <a href="https://blog.cloudflare.com/code-mode-mcp/" target="_blank" rel="noopener noreferrer">Code Mode: give agents an entire API in 1,000 tokens (Cloudflare)</a></p>
