---
title: "Agent 怎麼停了？"
description: "解析如何結合 Valkey Stream（XADD、XRANGE、XREAD BLOCK、EXPIRE）、完成一個 Round 才寫入資料庫的持久層設計、後端 15 秒心跳、前端 45 秒看門狗重連機制，以及將圖片顯示與檔案載入放到獨立 async 任務的非阻塞設計，打造不中斷、不漏字、不重複的 AI Agent 對話串流。"
pubDate: 2026-12-09T15:04:45+01:00
category: "Engineering"
tags: ["AI Agents", "Valkey", "SSE", "Streaming", "System Architecture", "Resilience", "TypeScript", "Distributed Systems"]
keywords: ["Valkey Streams", "AI Agent 斷線重連", "SSE 串流穩定性", "XADD XRANGE XREAD BLOCK", "心跳與看門狗重連", "Round 完成寫庫設計", "非阻塞非同步載入", "AI 工程師", "分散式系統架構", "即時串流系統"]
featured: false
author: "Alex.Hsiao"
readTime: "11 min read"
cardImage: "./cover.webp"
cardImageAlt: "防止 AI Agent Chat 中斷與無縫重連架構封面，結合 Valkey 官方標誌與 tsti:run:{run_id}、seq + after_seq=N、15s ping 與 45s watchdog、Round 完成寫庫設計"
---

打造生產級的 AI Agent Chat 系統時，最常讓使用者感到挫折的往往不是模型回答得不夠聰明，而是「打字打到一半突然卡死」、「切個手機 App 回來整段對話不見」，或是「網路閃斷後從頭再跑一次、重複扣費又重複顯示」。要徹底解決這些問題，我們不能把 Agent 的執行生命週期綁在單一 HTTP 連線之上，而需要一套將「背景執行」、「短暫串流緩衝」與「最終持久層」明確分離的架構：以 **Valkey Streams** 作為可重播的事件緩衝，搭配 **Round 完成才寫入資料庫** 的持久策略，並在前端實作 **看門狗計時器** 與無狀態重連機制。

<p class="mfig-source-note"><span class="mfig-source-label">參考來源</span> <a href="https://valkey.io/" target="_blank" rel="noopener noreferrer">Valkey</a> · <a href="https://valkey.io/topics/streams-intro/" target="_blank" rel="noopener noreferrer">Valkey Documentation · Streams</a> · <a href="https://valkey.io/commands/xadd/" target="_blank" rel="noopener noreferrer">Valkey Command · XADD</a> · <a href="https://valkey.io/commands/xrange/" target="_blank" rel="noopener noreferrer">Valkey Command · XRANGE</a> · <a href="https://valkey.io/commands/xread/" target="_blank" rel="noopener noreferrer">Valkey Command · XREAD</a> · <a href="https://valkey.io/commands/expire/" target="_blank" rel="noopener noreferrer">Valkey Command · EXPIRE</a> · <a href="https://html.spec.whatwg.org/multipage/server-sent-events.html" target="_blank" rel="noopener noreferrer">WHATWG HTML Standard: Server-Sent Events</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events" target="_blank" rel="noopener noreferrer">MDN: Server-sent events</a></p>

<figure class="mfig mfig-full">
<img src="/images/valkey-streams-resilient-agent-chat/fig01-valkey-streams-banner.avif" alt="Valkey Streams 與無縫重連 AI Agent Chat 架構橫幅" width="1200" height="500" loading="lazy" />
<figcaption>FIG 01 // 以 Valkey Streams（XADD / XRANGE / XREAD BLOCK / EXPIRE）為核心的 AI Agent 無縫重連串流架構，兼顧即時打字機體驗與斷線不漏字、不重複的強韌保證。</figcaption>
</figure>

## 為什麼 AI Agent Chat 特別容易「靜默斷線」？

傳統的 REST API 請求通常在幾百毫秒內就會結束，就算失敗也能立刻收到錯誤碼重試。然而，AI Agent Chat 的串流連線（SSE）往往需要維持數十秒甚至數分鐘，在這段期間內有四個非常棘手的分散式系統陷阱：

1. **半開連線（Half-open TCP Connection）**：當使用者從 Wi-Fi 切換到 5G、筆電休眠醒來，或經過的企業 Proxy / NAT 悄悄回收了閒置映射，TCP 連線其實已經死掉，但沒有送出 `FIN` 或 `RST` 封包。瀏覽器端既不會收到 `error`，也不會觸發 `close`，只會永遠停在「等待下一個封包」的假死狀態。
2. **LLM 推理與工具呼叫的長停頓**：Agent 在進入深度推理（Thinking）或執行耗時的外部工具呼叫（例如查詢資料庫、跑程式碼沙盒）時，可能長達 20–40 秒沒有吐出任何文字 Token。若沒有定期心跳，中間層的 Load Balancer（如 ALB、Nginx、Cloudflare）會直接判定閒置逾時而切斷連線。
3. **HTTP 耦合執行導致任務夭折**：如果後端是「收到連線請求才在該條 HTTP Handler 裡直接跑 Agent 迴圈」，一旦使用者重新整理頁面或網路斷線，請求被 Abort，整個 Agent 任務就會跟著中斷，既浪費已經消耗的 Token，也無法取得最終結果。
4. **多 Pod 無狀態 API 的路由現實**：在 Kubernetes 或任何水平擴展的無狀態 API 叢集裡，重連請求幾乎不可能保證回到原本建立連線的那一台 Pod。如果串流緩衝只存在單機記憶體裡，跨 Pod 重連就注定失敗。

> **情境範例：通勤搭捷運時的 Wi-Fi 切換 5G**  
> 使用者在手機上請 Agent 分析上季營收並執行一段需時 30 秒的 SQL 查詢工具。就在查詢跑到第 12 秒時，使用者走進捷運站、手機從公司 Wi-Fi 切換成 5G 行動網路，原本的 TCP 連線瞬間變成沒有 `FIN` 封包的**半開連線**。如果系統沒有心跳與斷線續傳機制，畫面就會永遠卡在「正在查詢資料庫…」，使用者只能眼睜睜看著請求停擺，甚至被迫重新提問一次。

## 四角色解耦架構

要讓任何一台 API Pod 都能接手任何一條斷線重連的串流，我們必須把系統拆成四個職責單一的角色：**前端瀏覽器（Client）**、**無狀態 API Pool（Stateless Compute）**、**Valkey Stream（Event Buffer）**，以及**資料庫（Round Persistence）**。

<figure class="mfig mfig-full">
<img src="/images/valkey-streams-resilient-agent-chat/fig02-resilient-chat-architecture.zh-hant.svg" alt="四角色解耦架構圖：Frontend、Stateless API Pool、Valkey Stream 與 Database 的資料流與重連路徑" width="960" height="540" loading="lazy" />
<figcaption>FIG 02 // 四角色解耦拓樸：POST /runs 觸發背景執行並寫入 Valkey Stream（tsti:run:{run_id}），任何 API Pod 都能透過 after_seq=N 與 XRANGE/XREAD 提供無狀態 SSE 重連，並以 Round 完成寫庫作為最終退路。</figcaption>
</figure>

在這套拓樸中：

- **Frontend (Browser)**：發起 `POST /runs` 取得 `run_id` 後，透過 `GET /agent/runs/{id}/stream` 消費 SSE；內部維護 `lastSeq` 序號與 **45 秒看門狗計時器**，並在斷線時以 **退避加抖動** 發起帶有 `after_seq=N` 的重連。
- **Stateless API Pool (Any Instance)**：執行期（Executor）與串流端點（SSE Endpoint）完全解耦。Executor 只管把事件寫進 Valkey，並在一個 **Round** 完成時寫入資料庫；任何一台 Pod 的 SSE Endpoint 都只負責從 Valkey 讀出資料推給瀏覽器，並每 15 秒送出 `: ping` 心跳。
- **Valkey Stream (`tsti:run:{run_id}`)**：擔任高速、可依序重播的熱緩衝區，保留單次執行期間的 SSE 事件與遞增 `seq`。
- **Database**：儲存長期歷史紀錄。當一個 **Round** 完整結束時才寫入，確保資料一致且不受短期連線波動影響。

> **情境範例：回答生成到一半誤觸重新整理（F5）**  
> Agent 正在逐字輸出技術方案到第 400 字時，使用者不小心按下瀏覽器的重新整理（F5）。此時原本負責執行該回合的 **Pod A** 完全不受 HTTP 中斷影響，仍在背景持續跑完 Agent 迴圈並把事件寫入 `tsti:run:{run_id}`；幾百毫秒後頁面重載完成，前端帶著 `after_seq` 發出重連請求，Load Balancer 把它導向 **Pod B**，Pod B 直接從 Valkey 補齊中斷期間的字元並接續串流，使用者幾乎感受不到任何中斷。

## Round 完成寫庫與 Valkey 的「可拋棄快取」定位

許多團隊在導入 Redis / Valkey Streams 時，很容易陷入一個誤區：把 Stream 當成永久訊息佇列，什麼內部日誌、LLM 原始 Prompt、Tool 除錯輸出全部往裡面塞，結果記憶體暴漲、清理困難。

在這套架構中，我們對資料流做了兩項極為關鍵的約束：

1. **Stream 只放「瀏覽器前端要消費的 SSE 事件」**：例如 `text_delta`、`tool_start`、`tool_result`、`done` 等。龐大的內部推理日誌、系統追蹤（Tracing）與完整模型 Context 留在伺服器端自己的觀測系統，絕對不寫進 `tsti:run:{run_id}`。
2. **完成一個 Round 才寫入資料庫，Valkey 只是可拋棄快取（Disposable Cache）**：一次完整的對話互動（使用者提問 → Agent 思考與呼叫工具 → 產出最終回覆）稱為一個 **Round**。Executor 在執行過程中持續將即時事件寫入 Valkey Stream，直到該 **Round** 正式結束，才將完整結果一次性寫入資料庫，並替該 Valkey Key 設定 10 分鐘過期時間。

<figure class="mfig mfig-full">
<img src="/images/valkey-streams-resilient-agent-chat/fig04-round-persistence-fallback.zh-hant.svg" alt="Round 完成寫庫與 Valkey 過期後的 404/410 資料庫降級讀取流程圖" width="960" height="400" loading="lazy" />
<figcaption>FIG 04 // Round 完成寫庫與雙路徑降級設計：Valkey 僅保留瀏覽器 SSE 事件並於結束後 10 分鐘過期；若重連遇到 404/410，前端直接從資料庫載入完整 Round 結果，最壞情況只失去即時打字機動畫。</figcaption>
</figure>

這種設計帶來了一個非常優雅的降級保證：假設使用者在筆電休眠了 30 分鐘後才打開蓋子，此時 `tsti:run:{run_id}` 早已因 TTL 到期而被 Valkey 自動清除，重連端點會回傳 `404` 或 `410`。前端收到後不需要報錯，只要改為呼叫對話歷史 API 從資料庫載入該 **Round** 的最終結果即可——**最壞情況只是失去即時打字機動畫，絕對不會遺失任何一個字**。

> **情境範例：2,000 Token 程式碼生成與 20 分鐘後的 TTL 過期降級**  
> 一個輸出 2,000 個 token 的程式碼重構 **Round**，在執行過程中會產生上千筆串流片段，但系統只在整個 **Round** 結束時對 PostgreSQL 寫入 **1 筆**完整對話紀錄，而不是執行 2,000 次 `UPDATE` 壓垮資料庫。20 分鐘後，`tsti:run:{run_id}` 的 10 分鐘 TTL 早已過期清除；當使用者再次打開對話視窗、重連端點回傳 `404` 時，前端自動改從 PostgreSQL 歷史 API 載入完整回答——內容一字不差，僅少掉當下的打字機逐字動畫。

## Valkey Stream 指令實戰詳解（`tsti:run:{run_id}`）

我們為每次 Agent 執行分配一個獨立的 Stream Key：`tsti:run:{run_id}`。在實作層面，整個生命周期只依賴四個核心 Valkey 指令；下面把每個指令的完整語法與特殊符號（`*`、`-`、`+`、`(`、`$`、`0-0`、`MAXLEN ~`、`BLOCK`、`NX/XX/GT/LT`）一次講透：

### 1. `XADD`：寫入帶有遞增 `seq` 的 SSE 事件

完整語法如下：

```sh
XADD key [NOMKSTREAM] [<MAXLEN | MINID> [= | ~] threshold [LIMIT count]] <* | id> field value [field value ...]
```

在實戰中，每次 Executor 產生一個前端事件，就透過 `XADD` 追加到 Stream 尾端：

```sh
XADD tsti:run:01JEX9K2M8 MAXLEN ~ 2000 * seq 42 event "delta" payload '{"text":"Valkey "}'
```

逐一拆解各個參數與符號的意義：

- **`NOMKSTREAM`**：若該 Stream Key 尚未存在，預設 `XADD` 會自動建立一條新的 Stream；加上 `NOMKSTREAM` 則要求「僅在 Key 已存在時才寫入」，否則直接回傳 `nil`。在本文架構中，Executor 本來就需要隨第一筆事件自動建 Stream，因此不加 `NOMKSTREAM`。
- **`MAXLEN =` vs `MAXLEN ~`（與 `MINID` / `LIMIT`）**：用來限制 Stream 大小，避免極長輸出撐爆記憶體。
  - `MAXLEN = 2000` 是**精確修剪**，每次寫入都嚴格砍到剛好 2000 筆；
  - `MAXLEN ~ 2000` 則是**近似修剪**（`~` 代表「大約」）。Valkey 底層以 Radix Tree 的 **macro-node**（一整塊壓縮節點）存放多筆訊息；用 `~` 時，只有當整個舊節點都超過上限才會整塊釋放，省去拆節點的成本，寫入效能可維持在均攤 **$O(1)$**。
  - 除了依筆數修剪，也可用 **`MINID ~ <id>`** 改為「刪掉比某個時間戳記還舊的事件」；若擔心單次修剪太多阻塞主執行緒，還可加上 **`LIMIT count`**（僅能搭配 `~` 使用）限制單次最多刪除的筆數。
- **`*` 與 `<ms>-*`（兩段式 Stream ID）**：Valkey Stream 的每筆資料 ID 固定為 **`<毫秒時間戳>-<序列號>`**（64-bit 無號整數對，例如 `1733750000000-0`）。
  - 傳入 **`*`** 代表請 Valkey 自動依伺服器當下時間產生 ID；若同一毫秒內連續寫入多筆，序列號會自動遞增為 `0, 1, 2...`（例如 `1733750000000-0`、`1733750000000-1`），保證嚴格遞增且不碰撞。
  - 若想沿用自訂毫秒時間戳但讓 Valkey 自動配序列號，可寫成 **`<ms>-*`**（例如 `1733750000000-*`）；若手動指定完整 ID，則必須嚴格大於 Stream 中現有最後一筆 ID，否則會報錯。
- **`field value [field value ...]`**：每筆 Stream 訊息本質上是一組依序保留的鍵值對（類似迷你 Hash）。我們在這裡寫入應用層單調遞增的 `seq`（`1, 2, 3, ...`）、事件類型 `event` 與 JSON `payload`；`seq` 讓前端能以純整數比對並帶出 `after_seq=N` 游標。

### 2. `XRANGE`：斷線重連時精準補課

完整語法如下（若要從新到舊反向讀取，則對應使用 **`XREVRANGE key end start [COUNT count]`**）：

```sh
XRANGE key start end [COUNT count]
```

當瀏覽器帶著 `after_seq=40` 重連進來時，API Pod 直接用 `XRANGE` 掃描該 Stream（再於應用層過濾 `seq > after_seq`）：

```sh
XRANGE tsti:run:01JEX9K2M8 - +
```

這裡最常讓初學者疑惑的兩個特殊符號 **`-`** 與 **`+`**，意思其實非常直覺：

- **`-`（減號）**：代表 Stream 中**最小可能的 ID**，等價於 `0-0`，也就是「**從頭第一筆開始**」。
- **`+`（加號）**：代表 Stream 中**最大可能的 ID**，等價於 `18446744073709551615-18446744073709551615`（兩個 64-bit 無號整數的最大值），也就是「**讀到目前最後一筆為止**」。
- 因此，`XRANGE tsti:run:01JEX9K2M8 - +` 翻成白話文就是：「**把這條 Stream 從頭到尾現有的全部資料一次讀出來**」。

進階邊界與分頁用法：

- **預設閉區間 vs 開區間前綴 `(`**：`XRANGE` 預設包含 `start` 與 `end` 本身（閉區間 `[start, end]`）。如果已知上一頁最後一筆 ID 是 `1733750000000-0`，想從「下一筆」接著讀而不要重複拿到邊界那筆，就在 ID 前面加上左括號 **`(`** 改成開區間：
  ```sh
  XRANGE tsti:run:01JEX9K2M8 (1733750000000-0 + COUNT 100
  ```
- **只填毫秒時的自動補齊**：若 `start` 或 `end` 只寫毫秒時間戳（沒寫 `-序列號`），Valkey 會自動將 `start` 補齊為 `<ms>-0`，將 `end` 補齊為 `<ms>-18446744073709551615`，方便直接按時間區間查詢。
- **`COUNT count`**：限制單次最多回傳幾筆。對單次對話 Round（通常數百到兩千筆內事件）而言，直接 `- +` 掃描並在記憶體篩選 `seq > 40` 只需不到 1 毫秒；若單次 Stream 規模更大，便可搭配 `(last_id` 與 `COUNT` 做游標分頁。

### 3. `XREAD` 與 `XREAD BLOCK`：無空轉阻塞訂閱即時事件

完整語法如下：

```sh
XREAD [COUNT count] [BLOCK milliseconds] STREAMS key [key ...] ID [ID ...]
```

補課追上最新進度後，API Pod 進入即時串流迴圈，改用 `XREAD BLOCK` 阻塞等待新事件：

```sh
XREAD BLOCK 15000 STREAMS tsti:run:01JEX9K2M8 1733750000000-0
```

關鍵參數與三種 `ID` 寫法務必分清：

- **`BLOCK milliseconds`**：若目前沒有比指定 `ID` 更新的事件，連線會掛起阻塞最多指定的毫秒數。我們設為 **`BLOCK 15000`**（15 秒），剛好對齊 SSE 心跳週期：期間一有新事件寫入就**立刻喚醒回傳**；若整整 15 秒都沒有新資料（例如模型正在深度思考或呼叫慢速工具），`XREAD` 會回傳 `nil`，伺服器端剛好順手送出一行 `: ping\n\n` 保活。**實務上不建議設 `BLOCK 0`（無限期阻塞）**，因為這樣既無法定時送出 SSE 心跳（中間 Proxy 容易因閒置斷線），在用戶端悄悄斷線或伺服器優雅關閉時也不易及時抽身。
- **`COUNT count`**：限制單次喚醒最多拉取幾筆事件（例如 `COUNT 50`），避免突發大量資料一次塞爆單次回應。
- **`STREAMS key ... ID ...`（必填且位置固定）**：`STREAMS` 關鍵字必須放在所有選項之後，後方依序列出要監聽的 `key`，再依**相同順序與數量**列出每個 `key` 對應的起始 `ID`。
- **嚴格「大於」ID 語意與三種 `ID` 寫法**：`XREAD` 只會回傳**嚴格大於（`>`）** 所傳 `ID` 的事件（本身不會重複回傳）：
  1. **具體 ID（例如 `1733750000000-0`）**：接續 `XRANGE` 最後一筆或上一輪 `XREAD` 拿到的最後一筆 ID，保證一筆不漏、也不重複。
  2. **`0-0`（或 `0`）**：從該 Stream 裡比 `0-0` 大的第一筆（也就是從頭）開始讀，且只要 Stream 內有資料就會立刻回傳、不會阻塞。
  3. **`$`（特殊符號）**：代表「**只等待 `XREAD` 開始阻塞之後才新寫入的事件**」（等價於呼叫當下 Stream 的最後一筆 ID）。**務必注意：如果要用 `$`，它只能用在迴圈的第一次呼叫！** 拿到資料進入下一輪迴圈時，一定要把 `$` 換成上一輪最後一筆的真實 ID，否則每次重呼 `$` 都會把兩次呼叫之間剛寫入的事件直接跳過而漏訊。在本架構中，因為我們已經先用 `XRANGE` 取得最後一筆 ID，所以連第一次呼叫都可以直接傳具體 ID，完全避開 `$` 的接縫風險。

### 4. `EXPIRE`：Run 結束後設定 10 分鐘自動回收

完整語法如下：

```sh
EXPIRE key seconds [NX | [XX] [GT | LT]]
```

當 Executor 寫入最終的 `done`（或 `error`）事件並完成 **Round** 寫庫後，立即對該 Stream Key 設定 600 秒（10 分鐘）的 TTL：

```sh
EXPIRE tsti:run:01JEX9K2M8 600 NX
```

四個旗標讓過期時間的更新條件非常明確：

- **`NX`**：僅在 Key **尚未設定任何過期時間**時才設定（最常用於「首次寫入 TTL」）。
- **`XX`**：僅在 Key **已經存在過期時間**時才更新（不會誤幫永久 Key 加上 TTL）。
- **`GT`**：僅在**新的秒數大於目前剩餘 TTL** 時才更新（延長生命週期；注意若 Key 原本沒有 TTL，在 Valkey 中視為無限大，因此 `GT` 不會生效）。
- **`LT`**：僅在**新的秒數小於目前剩餘 TTL** 時才更新（縮短生命週期；對原本無 TTL 的 Key 則會生效）。

**關鍵設計：`XADD` 寫入不會重設 TTL。** 如果在 Run 剛啟動時就先設好 `EXPIRE 600`，萬一某個複雜 Agent 任務執行超過 10 分鐘，整個 Stream 會在任務進行到一半時突然被 Valkey 蒸發，導致線上用戶斷線無法補課。因此我們採取「**Run 進行中不設 TTL，直到 `done` / `error` 落地才執行 `EXPIRE ... 600 NX`**」：既能保證長任務執行期間資料絕對安全，又能在結束後 10 分鐘自動釋放記憶體，完全不需要額外寫定時清理腳本；若 API Pod 在送出 `done` 時補做一次防禦性 `EXPIRE ... 600 NX`，也因為有 `NX` 而不會不小心把早已倒數中的 TTL 重新拉回 600 秒。

> **情境範例：實際追蹤 `tsti:run:8842` 的 `seq=1..45` 斷線續傳**  
> 假設一次 Agent 執行的 Stream `tsti:run:8842` 總共會產生 `seq=1..45` 的事件。使用者收到 `seq=30` 後網路短暫中斷了 4 秒，期間 Executor 已經繼續產出並寫入 `31..42`。當前端重連並帶入 `after_seq=30` 時，API Pod 先透過 `XRANGE tsti:run:8842 - +` 篩選出 `seq=31..42` 一次補齊給前端；緊接著以 `42` 對應的 Stream ID 進入 `XREAD BLOCK 15000`，無縫接上後面即時吐出的 `seq=43..45`，直到 `done` 結束。

## 無狀態重連端點：`GET /agent/runs/{id}/stream?after_seq=N`

任何一台無狀態 API Pod 在收到前端的 SSE 請求時，都會依循標準的四步驟流程處理，支援查詢參數 `after_seq=N` 與標準 HTTP 標頭 `Last-Event-ID`（取兩者較大值或優先採用 `after_seq`）：

1. **步驟 1：身分驗證與身分模擬（Impersonation）目標檢查**
   驗證使用者的存取憑證後，必須檢查目前身分（包含管理員透過**身分模擬**切換後的效果目標使用者）是否有權存取該 `run_id` 所屬的對話。絕不能只憑一個 UUID 就開放讀取串流。
2. **步驟 2：檢索 Stream 與 `XRANGE` 補課**
   先確認 `tsti:run:{run_id}` 是否存在，若不存在且該 Run 已於資料庫標記完成，直接回傳 `404` 或 `410`（通知前端改走資料庫載入）；若存在，則讀取 `after_seq=N`（或 `Last-Event-ID`），透過 `XRANGE` 將所有 `seq > N` 的歷史事件依序推送給前端。
3. **步驟 3：`XREAD BLOCK` 即時串流與 15 秒 `: ping` 心跳**
   接著從 `XRANGE` 最後一筆的 Stream ID 開始進入 `XREAD BLOCK 15000` 迴圈。每收到新事件就格式化為標準 SSE（帶上 `id: <seq>` 與 `data: ...`）送出；若阻塞逾時沒有新事件，就送出 `: ping\n\n` 保活；若偵測到用戶端主動中斷連線（`req.signal.aborted`），則乾淨退出迴圈釋放連線。
4. **步驟 4：送出 `done` 並確保 `EXPIRE` 生效**
   一旦讀到 `done` 事件，將其送出給瀏覽器後正常關閉 SSE 回應流，並確保 `tsti:run:{run_id}` 的 10 分鐘 `EXPIRE` TTL 已設定完成。

> **情境範例：客服透過身分模擬（Impersonation）即時協助客戶**  
> 客戶回報「Agent 跑到一半好像卡住了」，技術支援工程師在後台開啟**身分模擬**切換到該客戶帳號的 `target_account`，並開啟同一個對話視窗。此時連線打進 **Pod C** 的重連端點，Pod C 依 `target_account` 驗證該模擬身分確實擁有此 `run_id` 的讀取權限後，立刻透過 `XRANGE` 補齊先前已生成的事件，再以 `XREAD BLOCK` 同步接收後續輸出，並在回合結束時送出 `done`，讓工程師與客戶看到完全一致的即時進度。

## 前端韌性串流：`fetch` + `ReadableStream` 與 45 秒看門狗

在瀏覽器端，許多開發者第一個想到的 SSE 工具是原生的 `EventSource`，但在企業級 AI Agent 應用裡，`EventSource` 有三個致命限制：

- **無法自訂 HTTP Headers**：你無法直接帶入 `Authorization: Bearer ...` 或自訂的身分模擬標頭，只能把 Token 塞在 URL Query（有安全風險）。
- **無法掌控逾時與半開連線**：`EventSource` 在遭遇靜默的**半開連線**時完全不會觸發 `onerror`，頁面就這樣永遠卡在轉圈圈。
- **重連策略不透明**：無法精細控制**退避加抖動**、重連前狀態檢查，以及搭配 `lastSeq` 做無縫接軌。

因此，我們改用 `fetch` 搭配 `ReadableStream` 手動解析 SSE 幀，並為其加上 **45 秒看門狗計時器**。

<figure class="mfig mfig-full">
<img src="/images/valkey-streams-resilient-agent-chat/fig03-reconnect-watchdog-sequence.zh-hant.svg" alt="前端 45 秒看門狗計時器偵測半開連線並透過 after_seq 跨 Pod 無狀態重連的時序圖" width="960" height="560" loading="lazy" />
<figcaption>FIG 03 // 看門狗逾時與無狀態重連時序：後端每 15 秒發送 : ping，前端 45 秒未收到任何資料即由 AbortController("idle") 觸發中止，並以退避加抖動帶著 after_seq=lastSeq 連向任意可用 API Pod 接續串流。</figcaption>
</figure>

以下是一份可直接作為生產實作藍本的 TypeScript `follow(runId, onEvent)` 核心架構：

```typescript
export interface AgentStreamEvent {
  seq: number;
  type: "delta" | "tool_start" | "tool_result" | "image" | "file" | "done" | "error";
  payload: unknown;
}

// 獨立非同步處理圖片顯示與後端檔案載入，絕不阻塞 reader.read() 與主事件迴圈
async function hydrateMediaAsync(
  ev: AgentStreamEvent,
  onMediaReady: (seq: number, result: { objectUrl?: string; error?: string }) => void
): Promise<void> {
  try {
    const { url } = ev.payload as { url: string };
    const res = await fetch(url, { credentials: "include" });
    if (!res.ok) throw new Error(`Media fetch failed: ${res.status}`);
    const blob = await res.blob();
    const objectUrl = URL.createObjectURL(blob);
    onMediaReady(ev.seq, { objectUrl });
  } catch (err) {
    onMediaReady(ev.seq, { error: err instanceof Error ? err.message : "Load failed" });
  }
}

const HEARTBEAT_TIMEOUT_MS = 45_000; // 45s 看門狗（後端每 15s 送 : ping，容許 3 倍週期波動）
const MAX_BACKOFF_MS = 15_000;

export async function follow(
  runId: string,
  onEvent: (ev: AgentStreamEvent) => void,
  onMediaReady: (seq: number, result: { objectUrl?: string; error?: string }) => void,
  fetchRunFallback: (runId: string) => Promise<void>,
  outerSignal?: AbortSignal
): Promise<void> {
  let lastSeq = 0;
  let attempt = 0;
  let finished = false;

  // 輔助函式：計算退避加抖動（Backoff + Jitter），避免同時重連打爆 API Pool
  const nextDelayMs = (retryCount: number) => {
    const base = Math.min(1000 * 2 ** retryCount, MAX_BACKOFF_MS);
    const jitter = Math.random() * 0.3 * base;
    return Math.round(base + jitter);
  };

  // 當裝置恢復網路或分頁切回前景時，可用來提早喚醒等待中的重連
  let wakeReconnect: (() => void) | null = null;
  const triggerWake = () => wakeReconnect?.();
  window.addEventListener("online", triggerWake);
  const onVisibility = () => {
    if (document.visibilityState === "visible") triggerWake();
  };
  document.addEventListener("visibilitychange", onVisibility);

  try {
    while (!finished && !outerSignal?.aborted) {
      // 重連前狀態檢查（避免針對已過期或已完成的 Run 無謂重試）
      if (attempt > 0) {
        const statusRes = await fetch(`/agent/runs/${runId}/status`, {
          credentials: "include",
          signal: outerSignal,
        });
        if (statusRes.status === 404 || statusRes.status === 410) {
          await fetchRunFallback(runId);
          return;
        }
        if (statusRes.ok) {
          const meta = (await statusRes.json()) as { status: string };
          if (meta.status === "completed") {
            await fetchRunFallback(runId);
            return;
          }
        }
      }

      const idleController = new AbortController();
      const combinedSignal = outerSignal
        ? AbortSignal.any([outerSignal, idleController.signal])
        : idleController.signal;

      let watchdogTimer: ReturnType<typeof setTimeout> | undefined;
      const resetWatchdog = () => {
        if (watchdogTimer) clearTimeout(watchdogTimer);
        watchdogTimer = setTimeout(() => {
          // 超過 45 秒未收到任何事件或 : ping，判定為半開連線並主動中止
          idleController.abort("idle");
        }, HEARTBEAT_TIMEOUT_MS);
      };

      try {
        resetWatchdog();
        const url = `/agent/runs/${runId}/stream?after_seq=${lastSeq}`;
        const res = await fetch(url, {
          headers: {
            Accept: "text/event-stream",
            "Last-Event-ID": String(lastSeq),
          },
          credentials: "include",
          signal: combinedSignal,
        });

        // 若 Valkey Stream 已過期（10 分鐘 TTL）或不存在，優雅退回資料庫讀取完整 Round
        if (res.status === 404 || res.status === 410) {
          await fetchRunFallback(runId);
          return;
        }
        if (!res.ok || !res.body) {
          throw new Error(`Unexpected SSE status: ${res.status}`);
        }

        // 連線成功建立，重置重試計數
        attempt = 0;

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;

          // 只要收到任何位元組（包含 : ping 註解），立刻重置 45 秒看門狗
          resetWatchdog();
          buffer += decoder.decode(value, { stream: true });

          const frames = buffer.split("\n\n");
          buffer = frames.pop() ?? "";

          for (const frame of frames) {
            if (!frame.trim() || frame.startsWith(":")) {
              // 略過 : ping 等 SSE 註解行，已於上方重置看門狗
              continue;
            }

            let dataLine = "";
            for (const line of frame.split("\n")) {
              if (line.startsWith("data:")) {
                dataLine += line.slice(5).trim();
              }
            }
            if (!dataLine) continue;

            const event = JSON.parse(dataLine) as AgentStreamEvent;

            // lastSeq 去重：確保跨 Pod 重連或邊界重疊時絕不重複渲染
            if (event.seq <= lastSeq) continue;
            lastSeq = event.seq;

            // 先同步更新文字/工具狀態或掛上媒體佔位骨架
            onEvent(event);

            // 圖片顯示與後端檔案載入派發給獨立 async 任務，不 await、不阻塞串流消費
            if (event.type === "image" || event.type === "file") {
              void hydrateMediaAsync(event, onMediaReady);
            }

            if (event.type === "done" || event.type === "error") {
              finished = true;
              return;
            }
          }
        }
      } catch (err) {
        if (outerSignal?.aborted) return;
        // 無論是 idle 看門狗中止或網路錯誤，都進入退避加抖動重連
        const delay = nextDelayMs(attempt++);
        await new Promise<void>((resolve) => {
          const t = setTimeout(() => {
            wakeReconnect = null;
            resolve();
          }, delay);
          wakeReconnect = () => {
            clearTimeout(t);
            wakeReconnect = null;
            resolve();
          };
        });
      } finally {
        if (watchdogTimer) clearTimeout(watchdogTimer);
      }
    }
  } finally {
    window.removeEventListener("online", triggerWake);
    document.removeEventListener("visibilitychange", onVisibility);
  }
}
```

這段實作將四個關鍵防線緊密串在一起：

- **15 秒 `: ping` 與 45 秒看門狗**：後端每 15 秒送出 `: ping`，前端容許最多 3 次波動（45 秒）；一旦超過 45 秒完全沒收到位元組，看門狗就以 `AbortController("idle")` 主動斬斷僵死的**半開連線**。
- **`lastSeq` 去重**：即使兩次請求在邊界重疊收到相同事件，只要 `event.seq <= lastSeq` 就直接略過，畫面絕不重複吐字。
- **退避加抖動與環境感知**：透過 `online` 與 `visibilitychange` 事件，使用者切回分頁或連上 Wi-Fi 的瞬間就能立刻喚醒重連，不必傻等退避倒數結束；同時加上隨機抖動避免大量用戶同時重連衝擊 API Pool。
- **重連前狀態檢查與 404/410 降級**：每次重連前先確認狀態，若 Stream 已被 10 分鐘 TTL 回收，直接無痛切換至資料庫讀取該 **Round** 結果。

> **情境範例 (a)：筆電休眠 2 分鐘後掀蓋喚醒**  
> 使用者合上筆電去倒杯咖啡，2 分鐘後回來掀開螢幕，瀏覽器其實正處於退避重試的等待倒數中。由於我們註冊了 `visibilitychange`（以及 `online`）監聽器，當分頁切回 `visible` 的瞬間，`triggerWake()` 會立刻取消剩餘的退避計時器並發起帶有 `after_seq=lastSeq` 的重連，不必傻等好幾秒的退避時間。

### 前端圖片顯示與後端檔案載入放到 `async`，不阻塞主事件迴圈

在真實的 AI Agent Chat 場景裡，串流回來的並不只有純文字 Token。Agent 常常會在回答到一半時吐出需要渲染的圖表圖片，或是附上一個儲存在後端物件儲存的報表檔案連結（例如 15 MB 的分析 CSV 或大型 JSON）。

這裡有一個非常容易踩到、卻會直接摧毀串流體驗的效能陷阱：**千萬不要在 `reader.read()` 的 SSE 消費迴圈裡直接 `await` 圖片下載解碼（`<img>` decode / Blob 轉換）或後端檔案載入（`fetch('/api/files/...')` 與大型檔案解析），也不要在事件回呼裡做同步阻塞運算**。

一旦你在消費迴圈裡 `await` 一個耗時的檔案下載或進行繁重的主執行緒解析：
1. **串流讀取會被整個卡住**：`reader.read()` 停在原地等待資源載入完成，後端持續推過來的文字 Token 與工具進度全部堆積在緩衝區，畫面看起來就像「Agent 突然停了」。
2. **無法及時消化 `: ping` 心跳，誤觸發 45 秒看門狗**：因為迴圈沒有繼續往下讀位元組，`resetWatchdog()` 沒有被呼叫；就算網路其實完全正常，45 秒一到看門狗還是會誤判為**半開連線**而主動斷線重連，造成無謂的斷流。

**正確做法：將圖片顯示與後端檔案載入派發到獨立的 `async` 任務**。在 SSE 消費迴圈收到 `image` 或 `file` 事件時，只同步更新 UI 顯示一個輕量的佔位骨架（Skeleton / Loading Card），同時以 `void hydrateMediaAsync(ev)`（Fire-and-forget 搭配獨立 `try/catch` 與錯誤狀態回報）把圖片載入、解碼或後端檔案 `fetch` 丟到背景非同步執行。這樣 `reader.read()` 可以在微秒內立刻繼續讀取下一筆事件，讓 Agent 串流順暢往下跑，心跳也永遠準時被消化。

> **情境範例 (b)：串流中同時顯示圖表圖片與載入 15 MB 報表檔案**  
> Agent 在回答第 2 段時先回傳了一張銷售趨勢圖與一個 15 MB 的稽核報表下載事件，接著還需要繼續總結三大風險與建議。透過 `void hydrateMediaAsync(ev)`，前端立刻在對話氣泡裡先掛上圖片與檔案的載入中骨架，同時在背景獨立 `async` 任務去 `fetch` 圖片 Blob 與下載 15 MB 檔案；主事件迴圈與 `reader.read()` 毫無停頓地繼續接收後續的風險總結文字與 `: ping` 心跳，兩邊互不阻塞。

## 七大關鍵設計重點

回顧整套防止 AI Agent Chat 中斷與無縫重連的架構，實戰上只要守住以下七個原則，就能讓串流體驗既輕量又具備高可用性：

1. **執行與串流徹底解耦**：`POST /runs` 觸發背景執行並寫入 `tsti:run:{run_id}`，SSE 端點只是無狀態的資料轉發器，任何一台 API Pod 都能接手重連。
2. **Round 完成寫庫，Valkey 當可拋棄快取**：Valkey Stream 只存瀏覽器需要的 SSE 事件且於結束後 10 分鐘過期，真正可靠的狀態在 **Round** 完成時才落盤資料庫。
3. **單調遞增 `seq` 與 `after_seq=N` 游標**：以應用層 `seq` 搭配 `XRANGE` 補課與前端 `lastSeq` 去重，同時保證「不漏字」與「不重複」。
4. **後端 15 秒 `: ping` 搭配前端 45 秒看門狗**：用 SSE 註解心跳對抗 Proxy Idle Timeout，用 `AbortController("idle")` 主動終結無聲的**半開連線**。
5. **用 `fetch` + `ReadableStream` 取代 `EventSource`**：取得完整的標頭授權、身分模擬相容性、串流中斷控制權與細緻的**退避加抖動**重連節奏。
6. **`404` / `410` 優雅降級資料庫**：當離線時間超過 Stream TTL，從資料庫補回完整 **Round** 內容——使用者最多只少看一次打字機動畫，對話紀錄永遠完整無缺。
7. **圖片顯示與檔案載入非同步化（Non-blocking `async`）**：在 `reader.read()` 迴圈中絕不 `await` 圖片解碼或後端大型檔案下載，一律派發給獨立的 `async` 任務處理並搭配佔位骨架與獨立錯誤處理，確保主事件迴圈與 Agent 串流永遠不被阻塞。

> **情境範例：週一早上尖峰時段 Pod 滾動重啟的錯峰重連**  
> 企業週一早上 9:00 尖峰時段，Kubernetes 進行滾動更新重啟其中一台 API Pod，導致上面 500 位同時連線的使用者同時斷線。由於前端採用「指數退避加上 30% 隨機抖動（Backoff + Jitter）」，這 500 個重連請求不會在同一毫秒齊發打爆剩餘的 API Pod，而是自然分散在數秒內錯峰重連，並透過 `XRANGE` 各自補齊漏掉的事件，整個叢集平穩度過重啟。

<p class="mfig-source-note"><span class="mfig-source-label">參考資料與官方文件彙整</span> <a href="https://valkey.io/" target="_blank" rel="noopener noreferrer">Valkey</a> · <a href="https://valkey.io/topics/streams-intro/" target="_blank" rel="noopener noreferrer">Valkey Documentation · Streams</a> · <a href="https://valkey.io/commands/xadd/" target="_blank" rel="noopener noreferrer">Valkey Command · XADD</a> · <a href="https://valkey.io/commands/xrange/" target="_blank" rel="noopener noreferrer">Valkey Command · XRANGE</a> · <a href="https://valkey.io/commands/xread/" target="_blank" rel="noopener noreferrer">Valkey Command · XREAD</a> · <a href="https://valkey.io/commands/expire/" target="_blank" rel="noopener noreferrer">Valkey Command · EXPIRE</a> · <a href="https://html.spec.whatwg.org/multipage/server-sent-events.html" target="_blank" rel="noopener noreferrer">WHATWG HTML Standard: Server-Sent Events</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events" target="_blank" rel="noopener noreferrer">MDN: Server-sent events</a></p>
