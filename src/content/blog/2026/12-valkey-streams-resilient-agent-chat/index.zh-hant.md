---
title: "防止 AI Agent Chat 中斷與無縫重連架構：Valkey Streams、Round 完成寫庫與前端看門狗"
description: "解析如何結合 Valkey Stream（XADD、XRANGE、XREAD BLOCK、EXPIRE）、完成一個 Round 才寫入資料庫的持久層設計、後端 15 秒心跳與前端 45 秒看門狗重連機制，打造不中斷、不漏字、不重複的 AI Agent 對話串流。"
pubDate: 2026-12-09
category: "Engineering"
tags: ["AI Agents", "Valkey", "SSE", "Streaming", "System Architecture", "Resilience", "TypeScript", "Distributed Systems"]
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

## Valkey Stream 指令實戰詳解（`tsti:run:{run_id}`）

我們為每次 Agent 執行分配一個獨立的 Stream Key：`tsti:run:{run_id}`。在實作層面，整個生命周期只依賴四個核心 Valkey 指令：

### 1. `XADD`：寫入帶有遞增 `seq` 的 SSE 事件

每次 Executor 產生一個前端事件，就透過 `XADD` 追加到 Stream 尾端，同時附上應用層單調遞增的整數序號 `seq`，並搭配 `MAXLEN ~` 做近似修剪，防止單次極長輸出撐爆記憶體：

```sh
XADD tsti:run:01JEX9K2M8 MAXLEN ~ 2000 * seq 42 event "delta" payload '{"text":"Valkey "}'
```

這裡的 `*` 讓 Valkey 自動產生毫秒級遞增的 Stream ID（例如 `1733750000000-0`），而應用層的 `seq`（`1, 2, 3, ...`）則提供給前端做為絕對連續、好比對且方便計算 `after_seq=N` 的游標。

### 2. `XRANGE`：斷線重連時精準補課

當瀏覽器帶著 `after_seq=40` 重連進來時，API Pod 不需要自己猜測從哪個位置開始讀，直接用 `XRANGE` 掃描該 Stream（實務上可由應用層過濾 `seq > after_seq`，或在寫入時將 `seq` 對應至 Stream ID / 從 `-` 讀取並跳過 `seq <= N`）：

```sh
XRANGE tsti:run:01JEX9K2M8 - +
```

對單次對話 Round（通常數百到兩千筆內事件）而言，讀取並篩選出 `seq > 40` 的補課片段只需不到 1 毫秒，瞬間就能把斷線期間漏掉的字元補齊給前端。

### 3. `XREAD BLOCK`：無空轉阻塞訂閱即時事件

補課追上最新進度後，API Pod 進入即時串流迴圈，改用 `XREAD BLOCK` 阻塞等待新事件。將 `BLOCK` 設為 `15000`（15 秒），剛好與後端的心跳週期對齊：

```sh
XREAD BLOCK 15000 STREAMS tsti:run:01JEX9K2M8 1733750000000-0
```

只要有新事件寫入，`XREAD` 就會立刻喚醒並回傳；如果整整 15 秒都沒有新資料（例如模型正在深度思考或呼叫慢速工具），`XREAD` 會回傳 `nil`，此時伺服器端剛好順手往 SSE 連線送出一行 `: ping\n\n` 註解心跳，既保持 TCP 與 Proxy 連線活躍，又不會污染前端的業務事件解析。

### 4. `EXPIRE`：Run 結束後設定 10 分鐘自動回收

當 Executor 寫入最終的 `done`（或 `error`）事件並完成 **Round** 寫庫後，立即對該 Stream Key 設定 600 秒（10 分鐘）的 TTL：

```sh
EXPIRE tsti:run:01JEX9K2M8 600
```

這 10 分鐘的緩衝期足以涵蓋絕大多數的網路切換與短暫頁面重整；時間一到，Valkey 自動釋放記憶體，系統完全不需要額外寫一支定時清理腳本。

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
  type: "delta" | "tool_start" | "tool_result" | "done" | "error";
  payload: unknown;
}

const HEARTBEAT_TIMEOUT_MS = 45_000; // 45s 看門狗（後端每 15s 送 : ping，容許 3 倍週期波動）
const MAX_BACKOFF_MS = 15_000;

export async function follow(
  runId: string,
  onEvent: (ev: AgentStreamEvent) => void,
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

            onEvent(event);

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

## 六大關鍵設計重點

回顧整套防止 AI Agent Chat 中斷與無縫重連的架構，實戰上只要守住以下六個原則，就能讓串流體驗既輕量又具備高可用性：

1. **執行與串流徹底解耦**：`POST /runs` 觸發背景執行並寫入 `tsti:run:{run_id}`，SSE 端點只是無狀態的資料轉發器，任何一台 API Pod 都能接手重連。
2. **Round 完成寫庫，Valkey 當可拋棄快取**：Valkey Stream 只存瀏覽器需要的 SSE 事件且於結束後 10 分鐘過期，真正可靠的狀態在 **Round** 完成時才落盤資料庫。
3. **單調遞增 `seq` 與 `after_seq=N` 游標**：以應用層 `seq` 搭配 `XRANGE` 補課與前端 `lastSeq` 去重，同時保證「不漏字」與「不重複」。
4. **後端 15 秒 `: ping` 搭配前端 45 秒看門狗**：用 SSE 註解心跳對抗 Proxy Idle Timeout，用 `AbortController("idle")` 主動終結無聲的**半開連線**。
5. **用 `fetch` + `ReadableStream` 取代 `EventSource`**：取得完整的標頭授權、身分模擬相容性、串流中斷控制權與細緻的**退避加抖動**重連節奏。
6. **`404` / `410` 優雅降級資料庫**：當離線時間超過 Stream TTL，從資料庫補回完整 **Round** 內容——使用者最多只少看一次打字機動畫，對話紀錄永遠完整無缺。

<p class="mfig-source-note"><span class="mfig-source-label">參考資料與官方文件彙整</span> <a href="https://valkey.io/" target="_blank" rel="noopener noreferrer">Valkey</a> · <a href="https://valkey.io/topics/streams-intro/" target="_blank" rel="noopener noreferrer">Valkey Documentation · Streams</a> · <a href="https://valkey.io/commands/xadd/" target="_blank" rel="noopener noreferrer">Valkey Command · XADD</a> · <a href="https://valkey.io/commands/xrange/" target="_blank" rel="noopener noreferrer">Valkey Command · XRANGE</a> · <a href="https://valkey.io/commands/xread/" target="_blank" rel="noopener noreferrer">Valkey Command · XREAD</a> · <a href="https://valkey.io/commands/expire/" target="_blank" rel="noopener noreferrer">Valkey Command · EXPIRE</a> · <a href="https://html.spec.whatwg.org/multipage/server-sent-events.html" target="_blank" rel="noopener noreferrer">WHATWG HTML Standard: Server-Sent Events</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events" target="_blank" rel="noopener noreferrer">MDN: Server-sent events</a></p>
