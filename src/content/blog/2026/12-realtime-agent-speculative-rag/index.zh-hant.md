---
title: "20 秒 SLA 內的實時查詢 Agent 架構：平行投機生成、系統直連驗證與背景知識庫沉澱"
description: "當 Agent 必須在 20 秒內生成 PromQL 並給出可信答案時，單線程試錯迴圈註定超時。本文拆解「線上快路徑＋背景慢迴圈」雙迴圈架構：平行執行多個 Agent 投機生成、直連 Prometheus 驗證並選優、超時即丟棄，再由背景 Agent 異步測試沉澱進知識庫，讓下一次查詢透過 RAG 越跑越快、越準。"
pubDate: 2026-12-03T00:35:11+01:00
category: "Engineering"
tags: ["AI Agents", "PromQL", "Prometheus", "Speculative Execution", "RAG", "Real-Time Systems"]
keywords: ["實時查詢 AI Agent", "平行投機執行", "PromQL 自動生成", "Prometheus 直連驗證", "背景知識庫沉澱", "RAG 知識庫", "20 秒 SLA 架構", "AI 工程師", "Agentic AI", "AIOps 可觀測性"]
featured: false
author: "Alex.Hsiao"
readTime: "10 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "20 秒 SLA 實時查詢 Agent 雙迴圈架構黑白編輯風封面圖：呈現平行投機 Agent 競速、Prometheus 驗證、Timeout 丟棄與背景知識庫沉澱"
---

在設計可觀測性或維運類的實時查詢 Agent 時，最常見也最殘酷的工程題目是這樣的：系統要求 Agent 根據使用者的自然語言提問，生成像是 **PromQL** 這類高度依賴實際指標與標籤結構的查詢語法，並在 **20 秒硬性 SLA** 內把可信的結果交回使用者手上。

如果你的第一個直覺是套用標準的單線程 ReAct（Reasoning + Acting）迴圈——先猜一條 PromQL、打一次工具發現標籤寫錯、再讓 LLM 讀錯誤訊息反思重寫、再打一次——在實戰裡幾乎註定超時。單次 LLM 生成加上工具往返動輒 4 到 7 秒，只要前兩次試錯踩到指標名稱拼錯、忘記加 `rate()` 或寫錯 `le` 分位數標籤，第三輪還沒跑完，20 秒的倒數計時就已經歸零。

<p class="mfig-source-note">官方文件與站內延伸閱讀：<a href="https://prometheus.io/docs/prometheus/latest/querying/basics/" target="_blank" rel="noopener noreferrer">Querying basics | Prometheus</a> · <a href="/zh-hant/blog/2026/12-bounded-rag-search-agent-prompts/">有限範圍 RAG 中的搜索 Agent 提示詞：用四大邊界規範，終結「溫暖卻致命」的常識補腦</a> · <a href="/zh-hant/blog/2026/12-agent-tool-awareness/">「我手上有哪些工具」：AI Agent 工具說明與環境感知的重要性</a></p>

## 為什麼單線程試錯迴圈撐不住 20 秒 SLA？

問題不在於模型不夠聰明，而在於**線上查詢的時間預算與「慢速探索」本質上衝突**。PromQL 並不是純粹的邏輯題，它高度依賴當下叢集裡真正存在的 metric 名稱、label 鍵值、時間區間與數據稀疏度。單一 Agent 在沒有先驗知識的情況下，通常得經過「探勘指標 → 嘗試語法 → 修正錯誤 → 驗證非空」好幾個序列步驟，延遲呈現線性疊加：

- **序列延遲不可控：** 3 輪 ReAct 迴圈很容易突破 18–25 秒，任何一次 LLM 抖動或 Prometheus 慢查詢都會直接擊穿 SLA。
- **未經執行的語法不可信：** 即使 PromQL 語法本身完全合法，只要選錯一個 `job` 或 `namespace` 標籤，Prometheus 照樣回傳 HTTP 200 與空序列 `[]`——單靠 LLM 自己「看語法覺得對」完全沒意義。
- **每次重問都在重複繳學費：** 如果今天早上有人問過「checkout 服務的 HTTP 5xx 錯誤率」，晚上另一個人換個說法再問一次，單純的無狀態 Agent 還是得從頭摸索一遍。

要同時滿足「**20 秒內給出經過真實系統驗證的答案**」與「**系統越用越準、越跑越快**」，解法是把線上回應與深度探索徹底拆開，設計成「**線上快路徑（Online Fast Path）＋ 背景慢迴圈（Offline Async Loop）**」的雙迴圈架構：

<figure class="mfig-fig">
  <figcaption>
    <div class="mfig-tag">FIG 01 // 雙迴圈實時查詢 AGENT 架構</div>
    <div class="mfig-fig-title">線上快路徑平行競速守住 20 秒死線，背景慢迴圈異步測試並沉澱進知識庫</div>
    <p class="mfig-fig-sub">上層在 20 秒硬性 SLA 內同時派發多路投機 Agent 生成候選 PromQL，直連 Prometheus 驗證並立即丟棄超時者；下層脫離時間限制，由背景 Agent 主動探勘指標、驗證最佳寫法後寫入知識庫，透過 RAG 持續加速下一次線上查詢。</p>
  </figcaption>
  <div class="mfig-scroll">
    <img src="/images/realtime-agent-speculative-rag/dual-loop-architecture.svg" alt="雙迴圈實時查詢 Agent 架構圖：線上快路徑包含平行投機 Agent、Prometheus 驗證與 Timeout 丟棄；背景慢迴圈包含異步探勘測試與知識庫沉澱並透過 RAG 回饋線上查詢" loading="lazy" />
  </div>
</figure>

---

## 線上快路徑：在 20 秒硬性 SLA 內用「平行投機＋直連驗證」搶答

線上快路徑的核心思想很直接：**用並發算力換取確定性的低延遲，並且只相信真實系統執行後的結果**。當使用者送出問題時，協調器（Orchestrator）不會只派一個 Agent 慢慢試，而是同步啟動三個機制：

### 1. 平行執行多個 Agent 投機生成

系統在收到查詢的第一時間，會同時派發多個（例如 3 到 5 個）輕量或不同策略的 Agent 平行運作。這些 Agent 不會彼此等待，而是從不同角度各自投機生成候選的 PromQL：

- **A1 · 快速啟發式（Fast Heuristic）：** 採用低延遲策略與常見 SRE 指標模板，搶在 3–5 秒內產出第一批候選查詢。
- **A2 · RAG 引導式（RAG-Guided）：** 優先參考從知識庫檢索到的已驗證歷史範例與標籤結構，命中率最高。

透過多路平行投機，系統不再把整個 20 秒賭在單一模型的單次輸出上；只要其中一路在結構或標籤上對準了，整體就能快速收斂。

### 2. 直接輸入 Prometheus 系統驗證

所有平行產出的候選 PromQL，**一律不經人工腦補或單純語法檢查，而是直接打進真實的 Prometheus `/api/v1/query` 或 `/api/v1/query_range` 端點驗證**。

這裡的驗證至少檢查三件事：
1. **語法與執行合法性：** Prometheus 是否成功解析並完成計算，沒有回傳 `400 Bad Request` 或執行錯誤。
2. **結果非空性：** 回傳的 `data.result` 是否包含有效時間序列，而非空陣列 `[]`。
3. **合理性檢查：** 序列數量是否落在預期範圍，避免因為漏寫標籤過濾條件而掃出整座叢集的高基數雜訊。

### 3. 選優與 Timeout 即放棄（Fail-Fast）

線上路徑必須對時間極度冷酷。協調器會設定明確的單 Agent 超時閾值（例如 12–15 秒，預留緩衝給系統驗證與結果整理）：

- **擇優勝出：** 當多個 Agent 都在時間窗內通過 Prometheus 驗證時，評選器（Selector）會根據查詢精確度、回傳序列的聚焦程度或與原始意圖的吻合度選出最佳答案，立刻回傳給使用者。
- **超時即丟棄：** 只要任何一個平行 Agent 撞到慢查詢或生成卡住而觸及 Timeout，系統立刻取消該任務並丟棄其結果，**絕對不讓落後者（Straggler）拖垮整條請求的 20 秒 SLA**。

---

## 互動模擬器：體會冷啟動與 RAG 預熱後的 SLA 差異

為了讓你更直觀觀察「平行數 `N`」、「單 Agent Timeout」與「知識庫冷／熱狀態」如何影響 20 秒 SLA 的達成率，下面這組模擬器完整重現了整條雙迴圈管線。你可以先用 `N = 1` 搭配冷啟動知識庫體驗單線程超時，再調高平行 Agent 數量並開啟知識庫預熱，觀察線上競速與背景沉澱的過程：

<div id="rta-demo-root" data-lang="zh-hant"></div>
<script src="/js/realtime-agent-demo.js" defer></script>

---

## 背景慢迴圈：脫離 20 秒限制的異步測試與知識庫沉澱

如果線上快路徑已經在 20 秒內把答案交給使用者，為什麼還需要背景慢迴圈？

原因有兩個：第一，線上偶爾還是會遇到「雖然有算出結果，但其實寫法不夠好」或「冷啟動時剛好超時失敗」的查詢；第二，線上快路徑為了搶時間，沒有餘裕把整個 Prometheus 的指標目錄翻過一遍。這些耗時但極具價值的探索工作，就應該交給**背景慢迴圈（Background Slow Loop）**在線上請求結束後異步執行。

脫離 20 秒硬性 SLA 的束縛後，背景 Agent 可以從容執行以下步驟：

1. **主動探勘與多寫法測試：** 背景 Agent 根據使用者的原始問題與線上執行紀錄，直接向 Prometheus 查詢相關 metric 清單、檢查可用 label 鍵值（例如 `status_code` 還是 `code`、`pod` 還是 `exported_pod`），並測試多種 PromQL 寫法（比較不同時間窗、`sum by (...)` 維度與除零保護）。
2. **確認最佳且穩定可重現的寫法：** 背景測試不需要趕時間，可以反覆比對多組查詢的結果一致性與執行耗時，直到挑出最乾淨、最準確的標準 PromQL。
3. **寫入知識庫沉澱：** 一旦測試確認無誤，系統便把這組經過實戰驗證的知識結構化存入知識庫（Knowledge Base），通常至少包含：
   - **原始與改寫後的使用者問題（Intent / Question）**
   - **已驗證通過的標準 PromQL（Verified PromQL）**
   - **關鍵指標名稱、標籤意義與適用條件說明（Metric & Label Notes）**

---

## RAG 閉環飛輪：越用越快、越用越準

當背景慢迴圈把每一次查詢的實戰經驗都沉澱進知識庫之後，整個系統就不再是每次歸零的無狀態工具，而是形成一個會自我強化的 **RAG 閉環飛輪**：

1. **下次相似問題進來時，先檢索知識庫：** 線上快路徑在派發平行 Agent 之前，先從知識庫撈出語意最接近的已驗證範例。
2. **帶著正確脈絡進入投機生成：** 這些範例會連同新問題一起透過 RAG 注入線上 Agent 的上下文。Agent 不再需要瞎猜這個叢集到底是用 `http_requests_total` 還是 `istio_requests_total`，也不用猜狀態碼標籤叫 `code` 還是 `status`。
3. **首次命中率飆升、延遲大幅縮短：** 隨著知識庫覆蓋的業務指標越來越完整，原本需要 3 個 Agent 競速 12 秒才碰巧試對的查詢，往往在預熱後 **4 到 6 秒內就一次命中並通過 Prometheus 驗證**。

這也是為什麼雙迴圈架構能同時兼顧「短期 SLA」與「長期準確率」：線上快路徑負責用並發與 Timeout 守住下限，背景慢迴圈則負責用異步驗證與 RAG 持續拉高上限。

---

## 實戰防護邊界：別讓平行查詢反手打爆監控系統

把多路平行 Agent 直接接上真實的 Prometheus，在工程落地時必須設下幾道明確的護欄，否則很容易在高峰期把監控系統本身拖進雪崩：

1. **Prometheus 唯讀與查詢資源隔離：**
   Agent 使用的端點必須嚴格限制為唯讀權限，且在每次發起驗證請求時都帶上短的單次查詢 `timeout`（例如 `5s`），並對回傳時間序列數量設定上限。最好讓驗證查詢走專屬的查詢節點或限流閘道，避免高並發投機查詢搶佔告警規則（Alerting Rules）的計算資源。
2. **嚴格區分「HTTP 200 空序列 `[]`」與「真實數值 `0`」：**
   在 PromQL 裡，`rate(http_requests_total{status="500"}[5m])` 在沒有 500 錯誤時，如果該時間序列本身存在且數值為 `0`，回傳的是帶時間戳的 `0`；但如果標籤名稱拼錯（例如把 `status` 寫成 `http_status`），Prometheus 同樣回傳 HTTP 200，只是 `result` 是空的 `[]`。驗證層絕對不能看到 HTTP 200 就放行，必須把空序列視為驗證失敗（除非該指標先經存在性確認）。
3. **知識庫的過期與重驗機制：**
   微服務架構會重構，指標名稱與標籤也會隨著 Exporter 升級而改變。沉澱進知識庫的 PromQL 不是永久真理；當線上 RAG 命中了歷史範例卻在 Prometheus 驗證失敗（或連續多次回傳空序列）時，系統應自動標記該條目為過期，並重新觸發背景慢迴圈進行探勘與更新，避免陳舊範例持續誤導線上 Agent。

把「20 秒內的平行競速」與「不限時的背景沉澱」拆開之後，你不再需要強求單一 LLM 在幾秒內完美無瑕——你只需要讓系統在線上用並發與實測守住死線，在背景把每一次探索變成下一次的標準答案。

<p class="mfig-source-note">參考資源與站內延伸閱讀：<a href="https://prometheus.io/docs/prometheus/latest/querying/basics/" target="_blank" rel="noopener noreferrer">Querying basics | Prometheus</a> · <a href="/zh-hant/blog/2026/12-bounded-rag-search-agent-prompts/">有限範圍 RAG 中的搜索 Agent 提示詞：用四大邊界規範，終結「溫暖卻致命」的常識補腦</a> · <a href="/zh-hant/blog/2026/12-agent-tool-awareness/">「我手上有哪些工具」：AI Agent 工具說明與環境感知的重要性</a></p>
