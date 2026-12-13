---
title: "事情做好叫醒我：自動 AI Agent 喚醒機制"
description: "當 AI Agent 執行下載檔案、建置專案等長程任務時，阻塞等待會讓用戶等到天荒地老，丟到背景又會讓休眠中的 Agent 不知何時完成——解析事件驅動的自動喚醒架構、扇入柵欄與看門狗防線。"
pubDate: 2026-12-09T17:56:41+01:00
category: "Engineering"
tags: ["AI Agents", "Async Architecture", "Event-Driven", "System Design", "Wakeup Mechanism", "Resilience", "TypeScript"]
keywords: ["Agent 自動喚醒機制", "事件驅動架構", "Fan-In 屏障", "TTL 看門狗", "非同步 AI Agent", "Agentic AI", "分散式系統", "TypeScript", "Staff Engineer", "Agent 系統架構"]
featured: false
author: "Alex.Hsiao"
readTime: "8 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "事情做好叫醒我：自動 AI Agent 喚醒機制 Low-poly 幾何編輯風封面"
---

當 AI Agent 接到一個或多個長程任務時——例如下載數 GB 的大型檔案、執行完整的專案建置（Build）、或是向外部 API 批次抓取資料——系統馬上就會撞上一道兩難的架構牆。如果選擇**阻塞等待**，非得等到檔案下載完畢 Agent 才能繼續動作，不僅推理迴圈被長期卡死，用戶也只能盯著轉圈圈的畫面等到地老天荒；但如果為了維持介面流暢，把任務**立刻丟到背景運作**，Agent 隨即結束當前回合並進入休眠狀態，接下來就會完全不知道任務什麼時候完成、成功還是失敗。真正優雅的解法很直覺：**讓任務在背景非同步執行、讓 Agent 零算力休眠，等長程任務完畢後，由事件系統自動觸發一次 Agent 喚醒**。

<p class="mfig-source-note"><strong>工程筆記：</strong>本文為原創系統架構筆記，整理非同步長程任務下 AI Agent 零算力休眠與自動喚醒閉環設計。</p>

## 長程任務的兩難：阻塞等死 vs. 背景失聯

在傳統的單回合請求／回應模型中，LLM 的每一次推論回合（Turn）都像是一場不可中斷的同步通話。當工具呼叫（Tool Call）耗時從幾百毫秒拉長到幾分鐘甚至數十分鐘時，同步模型就會出現嚴重的資源錯配與體驗斷裂：

- **阻塞等待（Blocking Wait）：** Agent 在 Tool Call 中原地死等結果。這段期間對話串被鎖住，用戶無法發送新指令，HTTP 連線或 Serverless Worker 隨時可能觸發逾時（Timeout），而長時間掛著等待的 Context 也不斷消耗記憶體與連線池配額。
- **盲目背景執行（Fire-and-Forget）：** 工具立刻回傳「已開始在背景下載」後，Agent 便向用戶道別並結束回合，進入休眠。然而沒有人負責「回頭敲門」，就算下載五分鐘後完成了，Agent 依然睡死在資料庫裡，除非用戶自己跑去重問一次「載好了沒？」，否則後續的解壓縮、分析或部署流程永遠不會啟動。
- **非同步派發＋自動喚醒（Async + Auto-Wakeup）：** 將「任務執行」與「LLM 推論」徹底解耦。Agent 派發任務並拿到控制代碼後，立刻交代進度並休眠；直到背景 Worker 發出完成事件，喚醒調度器才把結果注回對話並重新啟動推論回合。

<figure class="mfig-frame"><img src="/images/auto-agent-wakeup-mechanism/fig01-wakeup-patterns.zh-hant.svg" alt="AI Agent 執行模式比較：阻塞等待、盲目背景執行、與非同步加自動喚醒機制" width="960" height="480" loading="eager" /><figcaption>FIG 01 // 阻塞等待讓用戶乾等；盲目丟背景讓 Agent 睡死失聯；非同步派發加上自動喚醒才兼顧即時回應與任務續跑。</figcaption></figure>

這也是為什麼「**事情做好叫醒我**」不是一個可有可無的體驗優化，而是 Agent 從「聊天機器人」走向「自主執行系統」的必備基礎設施：推論引擎只需要在「決策」與「消化結果」時醒著，所有漫長的 I/O 與計算等待都不該佔用任何 LLM 算力。

## 自動喚醒閉環：「事情做好叫醒我」的三個步驟

要讓休眠中的 Agent 能夠精準接手背景任務的成果，整套閉環可以拆解為三個職責明確的階段：

### 步驟一：非同步派發並回傳 `task_id`，隨即零算力休眠

當 Agent 決定執行一個長程動作（例如下載資料集或觸發 CI 建置）時，Tool Handler 不會直接阻塞等待任務結束，而是將任務寫入持久化佇列（Job Queue），取得一個全域唯一的 `task_id` 與訂閱資訊後立即返回。

Agent 收到 `task_id` 後，向用戶簡短回報「已啟動背景下載，完成後會自動接續處理」，接著**主動結束當前回合**。此時沒有任何運行中的 LLM 實例，整個對話狀態只是一筆靜靜躺在資料庫中的 Checkpoint，算力消耗歸零。

### 步驟二：獨立 Worker 完成任務並發出事件

實際的重活交給與對話生命週期完全隔離的背景 Worker（例如獨立的容器、Queue Consumer 或 Webhook 接收端）。當檔案下載校驗通過、建置成功，或發生不可恢復的錯誤時，Worker 將產物路徑、狀態碼與摘要寫入儲存層，並向事件匯流排（Event Bus）發佈一筆標準化的任務完成事件。

### 步驟三：Wakeup Dispatcher 喚醒對話並注入系統通知

事件匯流排的消費者——**Wakeup Dispatcher（喚醒調度器）**——收到完成事件後，會根據事件中的 `conversation_id` 與 `turn_id` 載入休眠中的 Agent 狀態，將任務結果封裝成一則結構化的系統通知（System Notification），注入對話歷史的尾端，隨即觸發一次新的推論迴圈。Agent 醒來後讀到這則通知，就像剛睡醒收到便條紙一樣，自然地接著執行下一步驗證、分析或回報給用戶。

下面是一段簡潔的 TypeScript 介面與事件處理範例，展示這個三步驟閉環的核心骨架：

```typescript
export interface BackgroundTaskPayload {
  taskId: string;
  conversationId: string;
  wakeupId: string;
  status: "succeeded" | "failed" | "timed_out";
  artifactUri?: string;
  errorMessage?: string;
  completedAt: string;
}

export class WakeupDispatcher {
  constructor(
    private readonly store: ConversationStore,
    private readonly agentRunner: AgentRunner,
    private readonly dedup: IdempotencyGuard,
  ) {}

  async handleTaskCompleted(event: BackgroundTaskPayload): Promise<void> {
    // 1. 冪等檢查：同一個 wakeupId 只允許喚醒一次
    const acquired = await this.dedup.tryAcquire(event.wakeupId);
    if (!acquired) return;

    // 2. 檢查該回合是否已超過安全喚醒次數上限
    const session = await this.store.loadSession(event.conversationId);
    if (session.wakeupsInCurrentTurn >= session.maxWakeupsPerTurn) {
      await this.store.markManualInterventionRequired(event.conversationId, event);
      return;
    }

    // 3. 注入結構化系統通知並喚醒 Agent 接續執行
    await this.store.appendSystemEvent(event.conversationId, {
      type: "BACKGROUND_TASK_RESULT",
      taskId: event.taskId,
      status: event.status,
      artifactUri: event.artifactUri,
      errorMessage: event.errorMessage,
      completedAt: event.completedAt,
    });

    await this.agentRunner.resumeTurn(event.conversationId, {
      reason: `wakeup:${event.taskId}`,
    });
  }
}
```

這段程式碼刻意把「派發」與「喚醒」切開：Worker 不需要認識 LLM 是誰，它只負責把 `BackgroundTaskPayload` 丟進匯流排；而 `WakeupDispatcher` 也不關心下載怎麼實作，只專注於安全地把通知送進對應的對話並重啟推論。

## 多任務並發：Fan-Out / Fan-In 柵欄與看門狗計時器

真實場景往往不只一個任務。想像一下，用戶請 Agent 幫忙準備環境，Agent 同時派出了三個背景工作：**下載檔案 A**、**建置專案 B**、**抓取外部資料 C**。如果三個 Worker 各自完成時都直接去喚醒 Agent，系統就會發生「零碎喚醒風暴」——Agent 被吵醒三次，前兩次醒來還得無奈地說「A 好了，但 B 跟 C 還在跑，我先繼續睡」，白白浪費三次推論成本，甚至可能因為競態條件導致對話狀態錯亂。

為了解決多任務並發的聚合問題，我們需要在 Worker 與 Wakeup Dispatcher 之間加入一層 **Task Registry & Barrier（任務註冊表與扇入柵欄）**，並搭配 **TTL Watchdog（存活時間看門狗）**：

1. **Fan-Out 註冊：** 當 Agent 一次派發多個子任務時，系統會為這批任務建立一個共同的 `barrier_id`，登記總數 `expected_count = 3` 與每個子任務的狀態槽位。
2. **Fan-In 聚合：** 每個 Worker 完成工作後，向 Task Registry 回報結果並原子性更新對應槽位。只有當聚合條件滿足時，柵欄才會放行並產生**單一筆**彙總後的喚醒事件。
3. **三種放行策略：**
   - **All Done（全部完成）：** 所有子任務都回傳成功（或均已抵達終態），柵欄將三個產物指標打包成一份完整報告，精準喚醒 Agent 一次。
   - **Fail-Fast（快速失敗）：** 若任務屬於強相依流程（例如建置 B 失敗就沒必要等資料 C），可設定關鍵任務一旦失敗就立刻突破柵欄喚醒 Agent，讓它提早止損或通知用戶。
   - **TTL Watchdog（看門狗超時）：** 如果某個 Worker 因為 OOM、網路斷線或節點重啟而靜默掛掉，沒有發出任何完成事件，柵欄就會永遠卡在 `2/3`。TTL Watchdog 會在預設時間到期時強制觸發逾時結算，帶著「A 與 B 已完成、C 逾時未回應」的部分結果喚醒 Agent，絕不讓對話無限期懸空。

<figure class="mfig-frame"><img src="/images/auto-agent-wakeup-mechanism/fig02-fanout-barrier-watchdog.zh-hant.svg" alt="多任務扇出扇入柵欄與 TTL 看門狗自動喚醒架構圖" width="960" height="460" loading="lazy" /><figcaption>FIG 02 // 多任務扇出／扇入柵欄與看門狗計時器：將多個長程背景任務安全聚合成單一可靠的喚醒事件。</figcaption></figure>

透過這道柵欄，無論背後同時跑了 3 個還是 30 個並行任務，對休眠中的 Agent 而言，體驗永遠是乾淨俐落的「一次睡覺、一次醒來、一次收齊所有結果」。

## 上線必備的四道防護網

自動喚醒機制一旦上線，就等同於賦予系統「無人值守下自我觸發 LLM 推論」的能力。如果缺少邊界保護，網路重送或邏輯迴圈很快就會把 Token 預算與運算配額燒穿。實務上線前，建議務必補齊以下四道防護網：

1. **冪等喚醒與去重（Idempotency via `wakeup_id` / `task_id`）：**
   訊息佇列（如 Kafka、SQS、Redis Streams）通常提供 At-Least-Once 投遞保證，事件重送是常態而非例外。每一筆喚醒事件都必須攜帶由 `barrier_id` 或 `task_id` 衍生的唯一 `wakeup_id`，並在 Redis 或資料庫的 `UNIQUE` 約束下完成搶佔，確保同一個完成訊號絕對不會讓 Agent 醒來執行兩次重複的後續動作（例如重複寄信或重複扣款）。
2. **喚醒次數上限（`max_wakeups_per_turn` 防無限重試風暴）：**
   萬一 Agent 醒來後發現任務失敗，又決定「再重試一次」，而每次重試都失敗並再次喚醒自己，系統就會陷入跨回合的無限喚醒迴圈。在對話狀態中維護 `wakeups_in_current_turn` 計數器並設定硬性上限（例如單一用戶指令鏈最多允許自動喚醒 5 次），一旦觸頂就強制切換為人工介入狀態並通知用戶。
3. **看門狗超時防 Worker 靜默掛掉（TTL Watchdog & Heartbeat）：**
   不要相信背景進程一定會優雅地回傳錯誤。除了為每個任務與柵欄設定絕對的 TTL Watchdog 計時器，對於超長程任務（例如跨小時的資料處理）也應搭配輕量級 Heartbeat（心跳續約）。只要心跳中斷超過閾值，就提前宣告失敗並喚醒 Agent 處理善後。
4. **用戶離線時的狀態落庫與延遲投遞（Offline Persistence & Deferred Delivery）：**
   背景任務完成時，用戶可能早就關掉瀏覽器分頁或 App 退到背景了。`WakeupDispatcher` 必須完全獨立於前端 WebSocket 連線存在：Agent 醒來後的推論結果、生成的檔案與最終回覆，要先完整落庫（Persist to DB），若偵測到用戶當前在線就透過即時通道推送；若用戶離線，則將結果標記為未讀並透過 Push Notification 或 Email 提醒，等用戶下次開啟頁面時直接看到已經做好的成果。

<p class="mfig-source-note"><strong>架構總結：</strong>原創工程筆記——透過非同步任務控制代碼、扇入聚合柵欄與 TTL 看門狗，讓 AI Agent 在長程等待期間零算力休眠，事情做好第一時間自動醒來接手。</p>
