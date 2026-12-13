---
title: "面向 AI Agent 的非阻塞系統存取方案：以玻璃窗隔離、DB + Cache、分頁視口、Grep 與 MCP 解放主線程注意力"
description: "針對 AI Agent 執行長時終端機指令、下載或呼叫 SubAgent 時容易阻塞與死鎖的痛點，提出結合玻璃窗隔離、DB 與 Cache 分層、start_job / read_page / grep_job / kill_job 工具組，以及可插拔 MCP 執行期的非阻塞系統存取架構。"
pubDate: 2026-12-07T16:49:06+01:00
category: "AI"
tags: ["AI Agents", "MCP", "Architecture", "Async", "Tool Use", "Systems"]
keywords: ["非阻塞 AI Agent", "MCP 協定", "非同步工具執行", "job_id 任務派發", "Agentic AI 架構", "分頁視口與 Grep 檢索", "AI 工程師", "系統架構設計", "多 Agent 協作", "分散式系統"]
featured: false
author: "Alex.Hsiao"
readTime: "10 min read"
cardImage: "./cover.webp"
cardImageAlt: "面向 AI Agent 的非阻塞系統存取架構封面圖，展示 job_id 非同步派發、DB 與 Cache 隔離、分頁視口、Grep 搜索與可插拔 MCP 執行期"
---

在建構能夠自主操作系統的 **AI Agent** 時，最常見卻也最致命的工程瓶頸，往往不是模型推理能力不足，而是**同步阻塞（Synchronous Blocking）**。當 Agent 在終端機執行一個耗時 10 分鐘的 Docker 建置、下載數 GB 的模型權重，或是等待另一個 SubAgent 回傳結果時，傳統的 `exec(command)` 工具會將整個對話迴圈卡死在該次工具呼叫上——就像地面上突然裂開一個深坑，Agent 一腳踩進去就動彈不得，使用者只能對著轉圈圈的介面乾等，甚至因為超時或狀態不同步而讓整個 Agent 陷入永久死鎖（Deadlock）。

為了解決這個問題，我們需要一套**面向 AI Agent 的非阻塞系統存取架構（Non-Blocking System Access Architecture）**：把「指令派發」與「狀態觀察」徹底拆開，透過 **DB + Cache 分層持久化**、**受限視口分頁（`read_page`）**、**模糊搜索跳轉（`grep_job`）**、**優雅終止（`kill_job`）**，以及標準化的 **MCP（Model Context Protocol）** 可插拔模組，讓主 Agent 像操作真正的多線程事件迴圈一樣，隨時切換注意力、同時處理多項系統任務與人類對話。

<p class="mfig-source-note"><span class="mfig-source-label">參考規範來源</span> <a href="https://modelcontextprotocol.io/specification/2026-07-28">Model Context Protocol (MCP) 2026-07-28 Specification</a></p>

---

## 為什麼同步終端機存取會成為 Agent 的「深坑」？

在傳統的單線程工具呼叫模型中，LLM 發出一次 `run_command`，Harness 就必須啟動子行程並阻塞等待 `EOF` 與 `exit_code`，最後把整份 `stdout` / `stderr` 塞回工具回傳訊息。這種設計在 `ls` 或 `git status` 等毫秒級指令上運作良好，但只要遇到長時任務就會同時引爆四個結構性災難：

| 維度 | 傳統同步阻塞模式（Blocking `exec`） | 非阻塞玻璃窗架構（Non-Blocking `job_id`） |
| :--- | :--- | :--- |
| **主線程可用性** | 完全卡死；指令未結束前，Agent 無法回應使用者或處理新事件 | 毫秒級回傳 `job_id`；Agent 立即恢復自由，可回應對話或派發其他任務 |
| **Context Window 消耗** | 數萬行編譯或下載進度條一次灌入上下文，瞬間擠爆 Token 預算 | 嚴格限制單頁視口大小（例如 40–80 行），只看最新進度或按需翻頁 |
| **錯誤排查與定位** | 必須等任務完全失敗或超時後，從截斷的尾部日誌裡碰運氣 | 執行中即可用 `grep_job` 模糊搜索關鍵字與頁碼，再用 `read_page` 精準跳轉 |
| **失控與死鎖處理** | 行程卡死時 Agent 失去控制權，只能靠外部人工強殺或整個 Session 崩潰 | 隨時呼叫 `kill_job` 觸發 `SIGTERM` → `SIGKILL` 與行程群組清理 |

<figure class="fig">
  <img src="/images/non-blocking-agent-system-access/svg01-blocking-vs-async.svg" alt="對比傳統同步阻塞模式讓 Agent 掉入等待深坑與死鎖，以及非阻塞架構透過 start_job 立即回傳 job_id 並保持主線程自由的流程圖" width="960" height="480" loading="lazy" />
  <figcaption>圖 1：同步阻塞與非阻塞系統存取的對比——傳統模式會將主 Agent 鎖死在長時任務中；非阻塞架構透過立即回傳 <code>job_id</code>，讓主線程隨時回應使用者與平行追蹤多項工作。</figcaption>
</figure>

---

## 1. 核心隱喻：介面與環境分離（玻璃窗原則）

這套架構的第一原則，可以用**「玻璃窗」**來理解：

> **就像隔著一扇玻璃窗看風景——你能清楚看見窗外的風吹草動、雨勢大小與車流變化，但窗外狂風吹過時，不會把你的帽子吹落，更不會讓你手忙腳亂。**

在傳統設計裡，Agent 的對話視窗直接綁定在終端機的標準輸出串流上，環境裡任何雜訊、ANSI 進度條或突發的大量吐字都會直接衝擊 Agent 的注意力與 Context Window。而在「玻璃窗隔離」設計下，**執行環境（Environment）**與**觀察介面（Interface）**完全解耦：

1. **執行環境專注於寫入（Write-Only Stream）：** 終端機或背景 Worker 啟動後，會持續將 `stdout`、`stderr`、心跳時間戳與狀態變更（`running` / `succeeded` / `failed` / `killed`）**一段一段（Chunk-by-Chunk）寫入資料庫（DB）**作為不可變的完整紀錄。
2. **熱狀態同步至 Cache：** 執行環境同時將**最新幾頁的輸出切片**與任務摘要（目前行數、總頁數、最新狀態碼）寫入高速 **Cache（如 Redis 或記憶體 Ring Buffer）**。
3. **Agent 透過唯讀視窗多次輪詢：** Agent 啟動指令後不需要「待在現場」，而是像偶爾抬頭看一眼窗外一樣，隨時呼叫觀察工具讀取 Cache 或 DB 切片。即使背景輸出突然暴增十萬行，Agent 的主線程也不會被淹沒、卡死或產生誤操作。

---

## 2. 輸入派發：`start_job` 立即回傳 `job_id`

所有可能超過數秒的操作——無論是 `cargo build --release`、大型資料集下載、整合測試套件，甚至是派發給另一個專門領域的 SubAgent——都透過統一的 **`start_job`** 入口啟動。

`start_job` 不等待任務完成，而是在完成行程建立（Spawn）與資料庫初始化後，於幾十毫秒內回傳一個輕量的控制代碼（Handle）：

```json
// Tool Call: start_job
{
  "command": "bun run build && pytest tests/integration",
  "cwd": "/workspace/project",
  "timeout_seconds": 1800,
  "label": "build-and-integration-test"
}

// Tool Response (立即回傳，不阻塞主線程)
{
  "job_id": "job_01JFE8K9M2X7",
  "pgid": 48291,
  "status": "running",
  "started_at": "2026-12-07T15:30:02Z",
  "page_size": 50,
  "hint": "任務已於背景啟動。請使用 read_page 檢視最新輸出，或使用 grep_job 搜尋關鍵字。"
}
```

拿到 `job_id` 之後，主 Agent 就完成了「派發動作」。此時如果使用者在聊天視窗問：「順便幫我查一下昨天那份設定檔在哪裡？」，Agent 可以立刻回答使用者，完全不必等 `pytest` 跑完；同時它也能一口氣啟動 `job_A`（下載模型）、`job_B`（跑單元測試）與 `job_C`（背景 SubAgent 程式碼審查），憑藉各自獨立的 `job_id` 進行多工追蹤。

---

## 3. 視口大小限制與分頁機制：`read_page` 保護 Context Window

如果讓 Agent 一次讀取完整個終端機日誌，幾次編譯失敗的堆疊追蹤（Stack Trace）就會吃掉上萬 Token，導致模型注意力稀釋（Lost in the Middle）。因此，觀察介面的視口必須**刻意保持小巧**——預設只看**最新狀態與最後一頁**，其餘內容交由分頁機制按需載入。

<figure class="fig">
  <img src="/images/non-blocking-agent-system-access/svg02-db-cache-pagination-grep.svg" alt="展示執行環境將輸出分塊寫入 DB 並將最新切片寫入 Cache，Agent 透過 read_page 讀取固定視口分頁以及透過 grep_job 取得頁碼與前後文再精準跳轉的架構圖" width="960" height="480" loading="lazy" />
  <figcaption>圖 2：DB + Cache 分層與分頁 / Grep 協作機制——最新進度由 Cache 毫秒級服務，歷史分頁留存於 DB；Agent 先以 <code>grep_job</code> 鎖定頁碼與前後文，再用 <code>read_page</code> 精準跳轉。</figcaption>
</figure>

透過 **`read_page`**，Agent 可以決定要看最新頁（`page: "latest"`，直接命中 Cache），或是向前／向後捲動到指定頁碼（查詢 DB 中已分段索引的頁面）：

```json
// Tool Call: read_page (不帶 page 時預設讀取 latest，直接從 Cache 回傳)
{
  "job_id": "job_01JFE8K9M2X7",
  "page": "latest"
}

// Tool Response
{
  "job_id": "job_01JFE8K9M2X7",
  "status": "running",
  "current_page": 18,
  "total_pages": 18,
  "total_lines": 874,
  "source": "cache",
  "has_prev": true,
  "has_next": false,
  "content": "[851] test_auth_refresh ... PASSED\n[852] test_rate_limiter ... RUNNING\n..."
}
```

這種視口設計帶來兩個關鍵好處：
- **極低 Token 開銷：** 每次查看進度固定只消耗約 300–600 Tokens，Agent 可以安心輪詢十幾次也不會爆表。
- **明確的邊界感：** 回傳體永遠附帶 `current_page`、`total_pages` 與 `status`，Agent 隨時知道「任務是否還在跑」以及「後面還有沒有未讀內容」。

---

## 4. 模糊搜索與跳轉：`grep_job` 取代盲目翻頁

當一個任務累積了 200 頁輸出（例如一萬行的編譯日誌或大型抓取腳本），如果要求 Agent 一頁一頁往前翻找 `ERROR:` 或 `ModuleNotFoundError`，不僅浪費輪次，也很容易迷失方向。

這時就需要 **`grep_job`**。它在後端直接對資料庫中的分塊日誌執行模糊或正則搜索（支援大小寫忽略、錯誤關鍵字或近似比對），但**不回傳整份檔案**，而是回傳**命中的頁碼、一小段前後文（Context Snippet）與總命中數**：

```json
// Tool Call: grep_job
{
  "job_id": "job_01JFE8K9M2X7",
  "pattern": "timeout|ConnectionError",
  "context_lines": 2,
  "limit": 5
}

// Tool Response
{
  "job_id": "job_01JFE8K9M2X7",
  "total_matches": 2,
  "matches": [
    {
      "page": 7,
      "line": 312,
      "snippet": "310: connecting to staging-db:5432\n311: retrying handshake (attempt 3/3)\n312: [ERROR] ConnectionError: upstream timeout after 5000ms\n313: falling back to local fixture..."
    },
    {
      "page": 14,
      "line": 689,
      "snippet": "687: ...waiting for webhook\n689: [WARN] soft timeout on mock endpoint\n690: continuing suite..."
    }
  ]
}
```

Agent 看完這份極為精簡的索引後，就能立刻判斷第 7 頁才是真正出錯的地方，緊接著呼叫 `read_page(job_id="job_01JFE8K9M2X7", page=7)` 直接跳過去閱讀完整上下文。**「Grep 定位頁碼 → `read_page` 跳轉精讀」**的兩段式檢索，讓 Agent 在百萬字元級別的日誌裡依然能保持手術刀般的精準度。

---

## 5. 乾淨終止失控任務：`kill_job` 與行程群組清理

非阻塞架構如果只能啟動與觀察、卻無法中途喊停，依然是不完整的。當 Agent 透過 `read_page` 發現下載速度掉到 0 KB/s、測試進入無窮重試迴圈，或是使用者臨時喊卡說「不用跑了，我們換個方案」時，Agent 必須擁有乾淨俐落的止損工具——**`kill_job`**。

實務上，終端機指令經常會衍生多層子行程（例如 `bun run` 啟動 `vite` 或 `python` 再衍生 worker）。如果只殺掉父行程 PID，子行程會變成孤兒行程繼續在背景佔用埠號與記憶體。因此 `kill_job` 必須實作標準的**行程群組（Process Group, `PGID`）級聯終止**：

1. **優雅退場（`SIGTERM`）：** 先對整個行程群組（`-pgid`）發送 `SIGTERM`，讓程序有機會釋放鎖定檔案、關閉資料庫連線或寫入中斷日誌。
2. **寬限期等待（Grace Period）：** 等待設定的寬限時間（例如 3–5 秒），確認行程是否已退出。
3. **強制清除（`SIGKILL`）：** 若程序仍卡死無回應，升級為 `SIGKILL` 強制結束整個行程群組，同時在 DB 與 Cache 將任務狀態標記為 `killed`，避免後續重複操作。

```json
// Tool Call: kill_job
{
  "job_id": "job_01JFE8K9M2X7",
  "reason": "連線測試連續超時，改為先檢查本地環境變數",
  "grace_seconds": 3
}

// Tool Response
{
  "job_id": "job_01JFE8K9M2X7",
  "status": "killed",
  "signal_used": "SIGTERM",
  "exit_code": -15,
  "final_page": 19
}
```

---

## 6. 鬧鐘喚醒：超時設定與完成／錯誤事件主動通知

### 為什麼還需要「鬧鐘喚醒」？

有了 `start_job` 與 `read_page` 之後，Agent 雖然不再被同步工具卡死，但若只能靠自己寫迴圈反覆輪詢（Polling）——每隔幾秒就呼叫一次 `read_page` 確認進度——依然會白白消耗推論回合與 Token，也抓不準何時該回來檢查。更糟糕的是，若背景任務早已失敗或結束，主 Agent 卻還在空等，就會浪費寶貴的端到端回應時間。

### 指派 `job` 時設定超時（Timeout Alarm）

最自然的解法，是讓 Agent 在呼叫 `start_job` 指派任務時，順便設定這筆任務的預期上限秒數（例如 `timeout_seconds: 180`），相當於為這筆 `job_id` 掛上一個精準的系統鬧鐘。設定完成後，主 Agent 便可以立刻釋放注意力去處理其他任務或回應使用者，完全不需要自己計時或輪詢。

### 四種主動送出 Tool Message 喚醒的時機

背景執行期會在以下四種關鍵事件發生時，主動送出一則 **Tool Message** 喚醒主 Agent：

- **Stdio 完成（Process Exit / EOF）**：指令執行完畢且標準輸出／錯誤串流已經 flush 關閉。
- **下載完成（Download / Artifact Ready）**：大型檔案下載或長時 I/O 任務順利完成並寫入目標路徑。
- **錯誤中斷（Error / Crash）**：行程異常退出、回傳非零結束碼或發生不可恢復錯誤（立刻通報，不必等到超時）。
- **超時鬧鐘響起（Timeout Fired）**：到達 Agent 指派時設定的超時時間仍未結束，立刻喚醒 Agent 決定要繼續觀察（`read_page` / `grep_job`）還是果斷止損（`kill_job`）。

### 不用等、又能精準掌握時間

透過這套事件驅動的喚醒設計，主 Agent 既不用阻塞等待，又能精準掌握任務完成的瞬間或異常發生的時刻。當執行期觸發喚醒時，會推播一則精簡的 JSON **Tool Message**，只帶入決策所需的摘要欄位：

```json
{
  "job_id": "job_01JFE8K9M2X7",
  "event": "timeout_fired",
  "elapsed_seconds": 180,
  "tail_preview": "[180s] Still waiting for remote registry layer pull (64%)..."
}
```

<figure class="fig">
  <img src="/images/non-blocking-agent-system-access/svg04-alarm-wakeup-lifecycle.svg" alt="展示主 Agent 透過 start_job 設定超時後即進入免輪詢待機，當背景 Worker 發生 Stdio 完成、下載完成、錯誤中斷或超時鬧鐘觸發時主動推送 Tool Message 喚醒主 Agent 的架構圖" width="960" height="460" loading="lazy" />
  <figcaption>圖 4：事件驅動的鬧鐘喚醒機制——Agent 在指派任務時設定超時，之後完全不必輪詢等待，待 stdio 完成、下載完成、錯誤中斷或超時發生時，由執行期主動推送 Tool Message 喚醒。</figcaption>
</figure>

---

## 7. 實現方式：以 MCP（Model Context Protocol）打造輕量可插拔執行期

上述六個能力（玻璃窗隔離、`start_job`、`read_page`、`grep_job`、`kill_job`、鬧鐘喚醒）在實作上最適合透過 **MCP（Model Context Protocol）** 封裝成獨立的 Server 模組。

為什麼選擇 MCP，而不是把邏輯寫死在單一 Agent 框架的內建迴圈裡？因為 MCP 將「工具介面（Tools）」與「資源狀態（Resources）」標準化了，這讓整個非阻塞執行期具備三個決定性的架構優勢：

<figure class="fig">
  <img src="/images/non-blocking-agent-system-access/svg03-mcp-pluggable-runtime.svg" alt="展示主 Agent 透過 MCP Client 同時掛載多個輕量可插拔 MCP Server（Terminal Job MCP、SubAgent Orchestrator MCP、Remote Sandbox MCP），各模組內部以 Worker、DB 與 Cache 實現非阻塞執行" width="960" height="480" loading="lazy" />
  <figcaption>圖 3：可插拔 MCP 執行期架構——無論是本地終端機、遠端沙盒還是 SubAgent 調度器，皆透過一致的 <code>start_job / read_page / grep_job / kill_job</code> 介面掛載至主 Agent。</figcaption>
</figure>

### 統一的 MCP Tool Contract

無論底層是本地 Bash、Docker 容器、SSH 遠端主機，還是另一個獨立運行的 SubAgent，對主 Agent 來說都只是一個遵循相同 MCP Tool Contract 的模組：

| MCP Tool 名稱 | 職責 | 讀寫目標 | 阻塞特性 |
| :--- | :--- | :--- | :--- |
| `start_job` | 派發指令或 SubAgent 任務並建立 DB 紀錄 | 寫入 DB + Spawn Worker | **非阻塞**（立即回傳 `job_id`） |
| `read_page` | 讀取指定頁碼或最新狀態視口（預設 `latest`） | 優先讀 Cache，歷史讀 DB | **非阻塞**（固定小視口回傳） |
| `grep_job` | 跨分頁模糊／正則搜索並回傳頁碼與前後文 | 查詢 DB 分塊索引 | **非阻塞**（僅回傳摘要切片） |
| `list_jobs` | 列出所有運行中與近期任務的摘要狀態 | 讀取 Cache / DB 索引 | **非阻塞**（一眼掌握全域多工） |
| `kill_job` | 依 `SIGTERM` → `SIGKILL` 清理整個行程群組 | 發送訊號 + 更新 DB/Cache | **非阻塞**（寬限期後立即確認） |

### 讓終端機與 SubAgent 一起「輕量化」與「可插拔」

當我們把這套模式同時套用在**終端機執行器**與 **SubAgent 調度器**上時，會發生一個質變：

- **SubAgent 也是 `job_id`：** 主 Agent 不再需要為了等一個 SubAgent 研究完十份檔案而原地凍結。它可以用 `start_job` 派發 `research-agent-1` 與 `code-reviewer-2`，把兩個工作進度當成兩個「窗外景觀」，隨時用 `read_page` 偷瞄它們的思考與執行日誌，發現方向偏了就直接 `kill_job` 或重新派發。
- **真正的多線程與 Async 體驗：** 主 Agent 的注意力被徹底解放出來。在技術上，這是事件驅動與非同步 I/O；在體驗上，這讓 **Agent 與人類之間終於實現了真正意義上的平行協作**——人類可以隨時插話、調整需求或切換優先順序，而背景任務依然穩健推進，誰也不用再掉進阻塞的深坑裡。

---

## 結語

打造可靠的 AI Agent 系統存取層，關鍵不在於把單次同步呼叫的超時時間越拉越長，也不在於祈禱 Context Window 永遠不會被日誌塞滿，而在於承認**真實世界的系統操作本質上是非同步的**。

透過「玻璃窗隔離」把執行環境與觀察介面拆開，用 **DB + Cache** 承載持續產出的狀態流，再以 `start_job`、`read_page`、`grep_job`、`kill_job` 四把手術刀搭配**事件驅動的鬧鐘喚醒機制**與 **MCP 可插拔模組**，我們就能讓 AI Agent 告別卡死、輪詢空轉與死鎖，真正具備從容調度多項系統任務的工程能力。

<p class="mfig-source-note"><span class="mfig-source-label">參考規範與架構出處</span> <a href="https://modelcontextprotocol.io/specification/2026-07-28">Model Context Protocol (MCP) 2026-07-28 Specification</a></p>
