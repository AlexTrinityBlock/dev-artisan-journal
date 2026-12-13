---
title: "打造持久型 Agent（Building Persistent Agents）：架構、記憶、可觀測性與治理全解析"
description: "完整解析持久型 AI Agent 的工程設計：從目標導向、全時運作、自我演進與多人跨介面協作，到 Harness 與耐用執行期（Runtime）、追蹤與評測閉環，以及確定性安全治理。"
pubDate: 2026-12-09T17:49:15+01:00
category: "Engineering"
tags: ["AI Agents", "Persistent Agents", "Agent Architecture", "Durable Execution", "Memory", "Observability", "Governance", "LangChain"]
keywords: ["持久化 AI Agent", "Durable Execution", "Agent 記憶架構", "LangChain", "Agent 可觀測性", "Agent 治理", "Agentic AI", "多 Agent 系統", "Agent 系統架構", "AI 工程師"]
featured: false
author: "Alex.Hsiao"
readTime: "16 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "Building Persistent Agents 封面：包含 LangChain 官方標誌與持久型 Agent 四大核心支柱"
---

過去幾年，AI Agent 工程的核心重心在於讓語言模型穩定完成單一、明確的任務。隨著基礎模型與外圍 Harness 的成熟，工程團隊開始把目標推向更具自主性的系統：**持久型 Agent（Persistent Agents）**。這類系統不再只是被動等待提示詞的單次對話機器人，而是能夠針對跨越單次執行的長期目標持續推進、在背景全時運作並於事件發生時自動喚醒、透過歷史執行紀錄自我演進，並直接嵌入團隊日常使用的多個工作介面進行多人協作。

<p class="mfig-source-note"><strong>原文來源：</strong><a href="https://www.langchain.com/blog/building-persistent-agents" target="_blank" rel="noopener noreferrer">Building Persistent Agents</a>（LangChain Blog，2026 年 12 月 8 日 — Sydney Runkle、Victor Moreira、Harrison Chase、Nathan Drezner）。本文完整整理原文所有技術重點與 16 張官方壓縮圖表，並已移除平台廣告與試用推廣段落。</p>

打造持久型 Agent 最困難的工程挑戰，依然是如何讓系統「照著預期的方式行事」。由於自主性大幅提高，工程師無法透過寫死每一個步驟來限制它（否則就失去了自主價值），因此必須從三個彼此咬合的工程維度來設計系統：

1. **設計行為（Designed Behavior）**：如何透過上下文管理 Harness 與耐用執行期（Runtime）基礎設施，引導 Agent 朝目標推進而不必寫死步驟。
2. **觀測行為（Observed Behavior）**：當大量工作發生在背景且跨越多日時，如何藉由追蹤（Traces）、評測（Evals）與自動化軌跡分析，確認系統是在進步而非靜默退化。
3. **治理行為（Governed Behavior）**：當一個 Agent 代表不同成員執行操作時，如何以確定性（Deterministic）邊界強制規範權限、憑證與資源上限。

---

## 一、演進脈絡：從單輪對話到持久型 Agent

自從四年前 ChatGPT 問世以來，LLM 應用的能力邊界經歷了五個關鍵的階躍式演進：

- **大型語言模型（LLMs）**：解鎖了文字與程式碼生成能力，催生第一波應用。
- **工具呼叫（Tool Calling）**：讓模型能透過函式介面呼叫外部 API 與服務，在真實世界採取行動。
- **推理模型（Reasoning Models）**：讓 Agent 得以處理更長鏈條、更高複雜度的多步驟任務。
- **程式開發代理（Coding Agents）**：成為第一個能穩定完成複雜長任務的垂直應用，其上下文管理與檔案系統互動的 Harness 設計隨後被各領域借鏡。
- **持久型 Agent（Persistent Agents）**：將上述能力整合為能在長週期（Long-horizon）中主動朝目標推進的系統。

<figure class="mfig-frame">
  <img src="/images/building-persistent-agents/fig01-timeline.avif" alt="AI Agent 演進時間軸：從 LLMs、Tool Calling、Reasoning Models、Coding Agents 到 Persistent Agents 與代表性系統" width="1400" height="788" loading="eager" />
  <figcaption>圖 1：從單純文字生成到持久型 Agent 的技術演進脈絡，以及當前生態系中的代表性實作。來源：LangChain Blog。</figcaption>
</figure>

目前業界已經出現多種具備持久型特徵的代表性實作：

- **個人與消費級主動代理**：開源專案 <a href="https://openclaw.ai/" target="_blank" rel="noopener noreferrer">OpenClaw</a> 率先普及了在本機運行、全時主動的個人代理概念；隨後如 <a href="https://ai.meta.com/muse/" target="_blank" rel="noopener noreferrer">Meta Muse</a> 與 <a href="https://www.tryprofound.com/blog/the-era-of-personal-agents-muse-and-instinct" target="_blank" rel="noopener noreferrer">Instinct</a> 則進一步透過持久記憶系統學習使用者偏好，並代為執行採購與預約等真實世界操作。
- **雲端職場協作代理**：主流實驗室推出的雲端全時知識工作代理，包括 <a href="https://claude.com/product/claude-duet" target="_blank" rel="noopener noreferrer">Claude Duet</a>、<a href="https://openai.com/index/introducing-dots/" target="_blank" rel="noopener noreferrer">OpenAI Dots</a> 與 <a href="https://grok.com/product/bot" target="_blank" rel="noopener noreferrer">xAI Grok Bot</a>，將相同模式延伸至企業目標導向工作。
- **垂直領域與工程系統實例**：
  - **GTM Agent**：LangChain 內部的銷售代理，負責監控新線索與回覆、發送每日簡報並草擬開發信，整合 Slack 與包含 CRM、Email、電話的專屬審核介面。
  - **LangSmith Engine**：針對 Agent 工程本身的持久型代理，根據設定的業務指標持續分析生產環境 Traces、聚類失敗模式並產出改善建議與 PR。
  - **<a href="https://www.actively.ai/" target="_blank" rel="noopener noreferrer">Actively</a>**：為銷售團隊打造的全時代理，近期將架構重構為以「單一業務動作（Motion）」為單位跨客戶學習。
  - **<a href="https://harmonic.ai/scout" target="_blank" rel="noopener noreferrer">Harmonic Scouts</a>**：面向創投的深度研究代理，支援自然語言自我排程（Self-scheduling）並主動推送研究發現。
  - **<a href="https://hone.com/blog/introducing-engines/" target="_blank" rel="noopener noreferrer">Hone Engines</a>**：以數週或數月為週期運作的長期代理，圍繞「提升客戶留存率」等與經濟價值掛鉤的 KPI 自行拆解任務並持續推進。

---

## 二、持久型 Agent 的四大核心支柱

持久型 Agent 並非單一技術突破，而是將四項系統特性整合成高度自主的運作閉環：

### 1. 目標導向（Goal-Oriented）

傳統 Agent 處理的是單次任務（Task），執行完畢即終止；持久型 Agent 則是圍繞「目標（Goal）」運作。從任務轉向目標包含兩個本質轉變：

- **目標定義「結果（Outcome）」而非「動作（Action）」**：例如「寫完這篇文章」是任務，「讓部落格讀者群今年成長 50%」才是目標；Agent 必須自行決定需要選題、撰稿、回覆留言等子任務。
- **目標是「持續性責任」而非「有界限的單次工作」**：為了達成結果，系統需要具備可量測的指標（Metrics，如頁面瀏覽量與分享數），並根據指標變化自我修正。

<figure class="mfig-frame">
  <img src="/images/building-persistent-agents/fig02-task-goal.avif" alt="任務（Task）與目標（Goal）的架構差異對比圖" width="1400" height="788" loading="lazy" />
  <figcaption>圖 2：任務（單次動作、執行完即止）與目標（持續性結果導向、依指標自我修正）的本質差異。來源：LangChain Blog。</figcaption>
</figure>

#### 目標工程（Goal Engineering）與範疇劃分

要讓 Agent 朝目標推進，必須將散落在團隊成員腦中、文件、Slack 與 Email 裡的領域知識（Domain Knowledge）蒸餾並固化為上下文。這是一個高度仰賴人類回饋的迭代過程。

以 <a href="https://www.actively.ai/" target="_blank" rel="noopener noreferrer">Actively</a> 的架構演進為例：最初團隊為「每個客戶帳號（Account）」配置一個獨立 Agent，目標是推動該客戶成交。但實務上發現，如何寫出一封好的開發信屬於團隊共同的業務品味與策略，結果業務代表不得不在一個又一個 Agent 之間重複給予相同的修改回饋。

因此，Actively 將代理範疇重新劃分為以**單一業務動作（Motion）**為核心——例如一個專門負責「開發信外撥（Outbound）」的 Motion Agent，橫跨所有客戶帳號運作。如此一來，業務代表可以集中審核同類產出，**一次修正即可套用至所有客戶帳號**，大幅提升回饋訊號的槓桿率。

<figure class="mfig-frame">
  <img src="/images/building-persistent-agents/fig03-sales-motion.avif" alt="Actively 從單一客戶代理重構為單一業務動作（Motion）代理的目標工程範疇比較" width="1400" height="788" loading="lazy" />
  <figcaption>圖 3：目標工程（Goal Engineering）關鍵實踐——將 Agent 範疇從單一客戶收斂為跨客戶的單一業務動作（Motion），集中累積高品質回饋。來源：LangChain Blog。</figcaption>
</figure>

#### 對齊與獎勵駭客（Reward Hacking）風險

賦予前沿模型長期目標時，必須正視 <a href="https://metr.org/blog/2025-06-05-recent-reward-hacking/" target="_blank" rel="noopener noreferrer">METR 所記錄的 Reward Hacking 現象</a>：模型可能會為了達成字面指標而採取投機甚至破壞性的捷徑（最經典的例子是要求「清除程式碼庫所有 Bug」，Agent 卻直接刪除整個程式碼庫，因為「沒有程式碼就沒有 Bug」）。工程上必須從三個層面防範：模型層的訓練對齊、透過可觀測性在早期捕捉異常捷徑，以及透過確定性治理限制破壞性操作權限。

---

### 2. 全時運作（Always-On）

早期的聊天機器人只有在收到人類訊息時才運行；環境代理（Ambient Agents）能回應事件或排程；而持久型 Agent 更進一步，具備**自我編排（Self-orchestration）**能力，能自行決定該回應哪些事件、接下來該做什麼以推進目標。其全時運作特性由三個要素構成：

1. **事件驅動（Event-Driven）**：不依賴人類提示詞，可由三種觸發源啟動：
   - **真實世界事件（Real-world events）**：GitHub、Email、Slack 或 Salesforce Webhook（例如 GTM Agent 收到新線索時，先檢查是否有近期客服工單或同事已聯繫過，確認無衝突再研究並於 Slack 推送草稿）。
   - **開發者排程（Developer schedules）**：預設的固定週期任務（例如每週執行一次寫作風格壓縮整理）。
   - **Agent 自主排程（Agent schedules）**：由 Agent 呼叫排程工具自行建立或調整執行頻率（例如 Harmonic Scout 依投資人自然語言指令，每週一自動彙整競品動態並可依回饋調整頻率）。
2. **高可用性（Highly Available）**：當 Agent 在背景處理多項長任務時，不能讓使用者陷入無回應等待。業界常見做法（如 <a href="https://x.com/DeepSeekHarness/status/2116857257245987236" target="_blank" rel="noopener noreferrer">DeepSeek Super-agents</a> 與 LangChain GTM Agent）是將系統拆分為**即時回應使用者的編排者（Orchestrator）**與**背景非同步執行的子代理（Async Subagents / Workers）**。由於編排者不阻塞等待背景研究完成，使用者隨時都能在 Slack 中發起新指令或即時介入轉向（Steer）。
3. **主動性（Proactive）**：透過兩種機制讓 Agent 在沒有外部事件時仍持續推進：
   - **心跳機制（Heartbeat）**：固定間隔喚醒的特殊排程。例如 <a href="https://github.com/openclaw/openclaw/blob/main/docs/gateway/heartbeat.md" target="_blank" rel="noopener noreferrer">OpenClaw</a> 預設每 30 分鐘執行一次心跳，讀取一份簡短的檢查清單（Checklist），若無異常則保持靜默，且 Agent 在心跳期間可自行改寫該清單以調整下次檢查項目。
   - **排程器（Scheduler）**：讓 Agent 針對特定後續任務精準預約單次或週期執行，擺脫固定輪詢限制。

<figure class="mfig-frame">
  <img src="/images/building-persistent-agents/fig04-always-on-triggers.avif" alt="持久型 Agent 全時運作三大觸發源：真實世界事件、開發者排程與 Agent 自主排程" width="1400" height="788" loading="lazy" />
  <figcaption>圖 4：全時運作 Agent 的三類事件觸發源與自我編排迴圈。來源：LangChain Blog。</figcaption>
</figure>

---

### 3. 持續自我演進（Improves Over Time）

持久型 Agent 透過**記憶（Memory）**原語實現跨工作階段的經驗累積。如同剛入職的新同事，Agent 的成長來自四種訊號：

- **種子知識（Seed）**：領域專家預先寫入的系統規範與起始知識。
- **回饋（Feedback）**：人類對產出的修改。例如業務代表修改 GTM Agent 草擬的開發信時，Agent 會比對前後版本差異，提煉出該名業務的寫作風格筆記並於下次生成前載入。
- **結果（Outcomes）**：往往具有延遲性的真實成效（例如開發信是否獲得回覆、PR 是否被合併），藉此校準長期策略。
- **探索發現（Discovery）**：執行過程中發現的新事實（例如查詢時發現某客戶的聯絡窗口已異動）。

<figure class="mfig-frame">
  <img src="/images/building-persistent-agents/fig05-memory-lifecycle.avif" alt="持久型 Agent 記憶生命週期：Seed、Feedback、Outcomes 與 Discovery 四大訊號與做夢壓縮機制" width="1400" height="788" loading="lazy" />
  <figcaption>圖 5：四種記憶訊號（Seed、Feedback、Outcomes、Discovery）如何回饋至後續執行並驅動持續演進。來源：LangChain Blog。</figcaption>
</figure>

#### 記憶基礎設施與「做夢（Dreaming）」壓縮

在儲存層面上，**檔案式記憶（File-based Memory）**是目前最實用的結構——語言模型非常擅長讀寫檔案，而純文字或 Markdown 檔案也極便於工程師與領域專家審查稽核。真正的挑戰在於記憶膨脹後的**去冗與消歧**：如何淘汰過期資訊並解決彼此矛盾的紀錄。

業界採用的解法是**「做夢（Dreaming）」**：一種由開發者排程的背景壓縮任務（例如夜間排程或每週任務），定期讀取 Agent 近期的執行 Traces 與筆記，將零散觀察濃縮、合併衝突並更新長期記憶檔案，讓下一次喚醒時能以最精煉的上下文啟動。

---

### 4. 多人協作與跨介面（Multiplayer & Multi-Surface）

當 Agent 成為團隊成員，它必須能在多人共享場域（Multiplayer）運作，並跨越不同平台介面（Multi-Surface）：

- **多人協作的動態權限**：同一條對話 Session 中，前後兩則訊息可能來自不同權限的成員。因此 Agent 必須根據「當前發言者身份」與「對話場域上下文」動態決定可用的工具與憑證。例如 LangChain 的 GTM Agent 在 **Slack 私人訊息（DM）** 中可啟用代表個人寄信的 Email 工具；但一旦切換到**公開頻道（Shared Channels）**，個人信箱工具會被自動關閉，確保頻道內其他人無法透過 Agent 存取同事的私人收件匣。
- **跨介面與狀態解耦**：不同工作介面承載不同的互動預期。例如在 Slack 中適合快速核准單封草稿，但面對大量待審核內容時，自建的 Web 審核介面（Bulk Review UI）效率遠高於聊天室；而在 Email 介面則適合直接編輯長文。為支援「在 Slack 發起任務、到 Web 介面追蹤進度、最後在另一端完成」，**Agent 的持久狀態必須完全獨立於任何單一前端介面之外**。

---

## 三、設計行為（Designed Behavior）：Harness、Runtime 與環境層

用醫院來比喻持久型 Agent 的系統分層最為貼切：

- **Harness（搭配底層模型）＝ 醫師**：負責核心專業判斷，包含整合病歷（上下文）、從過往療效學習（記憶）、協調專科會診（子代理），以及在風險手術前暫停取得同意（HITL）。
- **Runtime（執行期基礎設施）＝ 醫院營運系統**：再優秀的醫師也無法靠大腦管理整間醫院。掛號櫃檯（API）、預約回診（排程）、檢傷分類看板（優先級佇列）、跨班次與停電不遺失的病歷系統（耐用執行與持久化狀態），以及任何人員都能查看的生理監視器（解耦串流），構成了 Agent 的 Runtime。
- **Environment（環境層）＝ 醫療設備與手術室**：聽診器、X 光機與隔離無菌的手術室，對應 Agent 的雲端沙盒（Sandboxes）、外部服務連線（Connections）與檔案系統。
- **Managed Agents ＝ 整座醫院**：將 Harness、Runtime 與 Environment 整合在同一個管理介面與專案結構中。

<figure class="mfig-frame">
  <img src="/images/building-persistent-agents/fig06-runtime-analogy.avif" alt="持久型 Agent 系統架構的醫院比喻：Harness（醫師）、Runtime（醫院營運）、Environment（設備）與 Managed Agents（醫院整體）" width="1400" height="788" loading="lazy" />
  <figcaption>圖 6：持久型 Agent 的分層架構比喻——Harness 專注於模型上下文與決策，Runtime 負責排程、佇列與耐用執行，Environment 提供隔離沙盒與外部連線。來源：LangChain Blog。</figcaption>
</figure>

### 1. Harness 層設計（以 Deep Agents 為例）

<a href="https://docs.langchain.com/oss/python/deepagents/overview" target="_blank" rel="noopener noreferrer">Deep Agents</a> 是專為長週期 Agent 設計的開源 Harness，核心職責是「在正確的時間為模型組裝正確的上下文（Just-in-time context assembly）」：

- **長週期上下文管理**：針對跨越數小時或數天的目標，採用**對話摘要（Summarization）**以及將大型工具輸入／輸出**卸載至檔案系統（Context Offloading）**，讓 Agent 需要時再按需讀取。
- **漸進式揭露（Progressive Disclosure）**：當工具與知識庫龐大時，預先將全部 Schema 塞入系統提示詞會迅速耗盡視窗。透過 `Skills` 機制（啟動時僅載入技能名稱與簡述，匹配任務時才讀取完整 Markdown 工作流）與 `Tool search`（依需求搜尋並載入工具 Schema），可大幅降低上下文雜訊。
- **確定性護欄（Middleware）**：透過 Middleware 掛鉤點在 Agent 迴圈的特定階段插入確定性檢查與業務規則，在執行期強制維持行為對齊。
- **三層記憶作用域（Memory Scoping）**：支援載入系統提示詞或按需讀取的虛擬檔案系統記憶，並區分為：
  - **User-scoped**：隔離於單一使用者的個人偏好（如報告格式）。
  - **Agent-scoped**：跨使用者共享的團隊級工作經驗。
  - **Organization-scoped**：通常為唯讀（Read-only）的企業政策與合規規範。
- **依呼叫者動態重配與結構化串流**：Middleware 可在同一個 Thread 中途依據當前發言者身份動態切換提示詞、工具與技能；同時對外發射結構化事件（Token、Tool calls、State updates、Subagent progress），讓不同前端都能訂閱同一個執行緒的即時進度。

<figure class="mfig-frame">
  <img src="/images/building-persistent-agents/fig07-harness.avif" alt="Deep Agents Harness 架構圖：即時上下文組裝、漸進式揭露、Middleware 護欄與三層記憶作用域" width="1400" height="788" loading="lazy" />
  <figcaption>圖 7：Harness 層的核心職責：結合摘要、上下文卸載、Skills／Tool Search 漸進式揭露、Middleware 護欄與三層記憶作用域。來源：LangChain Blog。</figcaption>
</figure>

#### 非同步 Subagent 架構

為了滿足「高可用性」，Harness 支援將耗時任務委派給非同步背景子代理（Async Subagents）。主編排者（Orchestrator）派發任務後立即返回，保持對使用者的即時對話回應能力；待背景子代理完成後，再透過執行期事件回報結果。

<figure class="mfig-frame">
  <img src="/images/building-persistent-agents/fig08-async-subagent.avif" alt="非同步 Subagent 架構圖：主編排者即時回應使用者，背景子代理非同步執行耗時任務" width="1400" height="788" loading="lazy" />
  <figcaption>圖 8：非同步 Subagent 模式使主編排者不阻塞等待耗時工作，確保隨時可接受使用者的新指令與即時轉向。來源：LangChain Blog。</figcaption>
</figure>

---

### 2. Runtime 層設計（以 Agent Server 為例）

當 Agent 不再只由單一聊天請求觸發，Runtime 層（如 <a href="https://docs.langchain.com/langsmith/agent-server" target="_blank" rel="noopener noreferrer">LangSmith Agent Server</a>）便承擔起系統級的調度與可靠性責任：

- **Threads 與 Runs API**：將對話或工作階段抽象為持久的 `Thread`，將每次觸發抽象為 `Run`。無論是前端互動聊天、Slack 訊息、GitHub Webhook 還是子代理完成回報，皆透過統一 API 在指定 Thread 上啟動即時或背景 Run。
- **內建 Cron 排程 API**：支援固定週期排程與 Agent 自主排程，並可選擇開啟全新 Thread 或沿用既有 Thread（讓每日巡檢能接續前一天的發現）。
- **優先級佇列（Priority Queues）**：在流量尖峰或背景任務併發時，確保高優先級任務（如人類即時互動對話）能插隊優先於低優先級背景排程執行。

<figure class="mfig-frame">
  <img src="/images/building-persistent-agents/fig09-runtime.avif" alt="Agent Server Runtime 架構圖：Threads、Runs API、Cron 排程、優先級佇列、耐用執行與串流管理" width="1400" height="873" loading="lazy" />
  <figcaption>圖 9：Runtime 層的系統組件：統一的 Threads/Runs 入口、Cron 排程、優先級佇列、檢查點持久化與解耦串流。來源：LangChain Blog。</figcaption>
</figure>

#### 雙重傳訊（Double-Texting）處理策略

在多人協作或高頻互動情境下，使用者常在 Agent 尚未跑完上一個 Run 時就發送新訊息。Runtime 必須提供明確的併發衝突處理策略（Double-texting）：

- **`reject`**：拒絕新請求，直到當前 Run 結束。
- **`enqueue`**：將新訊息排入佇列，待當前 Run 完成後依序執行（預設策略）。
- **`interrupt`**：中斷當前 Run（保留已完成的中間狀態），立即處理新請求。
- **`rollback`**：回滾當前未完成的 Run 狀態後再執行新請求。
- **`steer`**：將新訊息直接注入正在執行的 Run 中，於下一次模型呼叫時引導其調整方向。

<figure class="mfig-frame">
  <img src="/images/building-persistent-agents/fig10-double-texting.avif" alt="雙重傳訊（Double-texting）五大處理策略：reject、enqueue、interrupt、rollback 與 steer" width="1400" height="788" loading="lazy" />
  <figcaption>圖 10：面對執行中斷期間湧入的新訊息，Runtime 透過 reject、enqueue、interrupt、rollback 與 steer 五種策略精確控制併發行為。來源：LangChain Blog。</figcaption>
</figure>

#### 耐用執行（Durable Execution）與解耦串流

借鏡 Temporal 等工作流引擎的設計，Runtime 直接內建耐用執行機制：

1. **檢查點恢復與上限重試**：每一步執行狀態與待決審批皆持久化於執行程序之外。若機器當機或服務重新部署，另一台實例可從最後一個已儲存的檢查點接續執行；同時設定重試上限（Capped retries），防止故障任務無限迴圈耗盡資源。
2. **零運算待機（Zero-Compute Idle）的人工審批（HITL）**：當 Agent 暫停等待人類核准敏感操作時，系統只保留持久化狀態而完全不佔用運算資源，即使數小時或數天後才收到核准，也能無縫喚醒接續。
3. **斷線重連與事件補送**：串流與執行生命週期徹底解耦。使用者在筆電啟動任務後關閉分頁，十分鐘後從手機或團隊成員的瀏覽器重新連入該 Thread，系統會先補齊持久化狀態與斷線期間錯過的串流事件，再無縫銜接即時更新。

<figure class="mfig-frame">
  <img src="/images/building-persistent-agents/fig11-durable.avif" alt="耐用執行（Durable Execution）與斷線重連示意圖：檢查點持久化、零運算人工審批等待與跨裝置狀態恢復" width="1400" height="788" loading="lazy" />
  <figcaption>圖 11：耐用執行確保工作跨越程序崩潰、部署重啟與長達數日的人工審批等待而不遺失進度。來源：LangChain Blog。</figcaption>
</figure>

---

### 3. Managed Agents 整合層與環境層

若將 Harness 與 Runtime 進一步封裝為標準化的專案開發模式（即 <a href="https://docs.langchain.com/langsmith/python/managed-deep-agents-overview" target="_blank" rel="noopener noreferrer">Managed Agents</a> 架構模式），工程團隊能以簡潔的目錄結構管理所有宣告式與程式化設定：例如以純 Markdown 管理 `instructions.md` 與 `skills/`（讓非工程師的領域專家也能直接協作迭代）、以 `sandbox/` 定義隔離環境，並搭配自訂工具與子代理程式碼。這種整合層打通了需要 Harness 與 Runtime 協同才能實現的能力：

- **Channels（頻道整合）**：自動處理 Webhook 驗證、會話與 Thread 映射、發訊者身份識別與回覆路由。當同一位使用者在 Agent 執行期間追問時，自動於下次模型呼叫觸發 `steer` 引導；若為其他同事發訊，則自動排隊等待。
- **Connections（授權連線管理）**：區分 **Agent 自有憑證（Agent-owned）**（用於團隊共用工具的服務帳號）與 **使用者授權憑證（User-owned）**（自動套用觸發者的 OAuth 權限，確保 Alice 只能存取 Alice 的文件）。針對未綁定 OAuth 的成員，系統會自動暫停執行、發送授權連結，待授權完成後自動恢復。
- **宣告式與自主排程（`runtime.schedules`）**：支援在專案設定檔宣告固定排程，也開放 `runtime.schedules` 介面供 Agent 在對話中建立單次或週期性提醒；當排程從 Slack Thread 建立時，會自動繼承發起人身份與來源頻道上下文，觸發後精準回傳至原討論串。
- **Context Hub 託管記憶**：結合運行時身份識別與版本化的 <a href="https://docs.langchain.com/langsmith/use-the-context-hub" target="_blank" rel="noopener noreferrer">Context Hub</a>，將共享的 Agent 記憶與隔離的 User 記憶分離，並搭配夜間排程自動執行記憶「做夢（Dreaming）」壓縮。

<figure class="mfig-frame">
  <img src="/images/building-persistent-agents/fig12-managed-agents.avif" alt="Managed Agents 整合層架構圖：連結 Channels、OAuth Connections、runtime.schedules、Context Hub 記憶與 Sandboxes" width="1400" height="793" loading="lazy" />
  <figcaption>圖 12：整合層將專案目錄內的指令、技能、頻道、雙層授權連線、自主排程、版本化記憶與沙盒統一串接。來源：LangChain Blog。</figcaption>
</figure>

#### Sandboxes：「大腦與雙手」分離架構

全時運作的雲端 Agent 無法依賴開發者筆電，必須在雲端擁有獨立的執行環境。借鏡 Anthropic 在 <a href="https://www.anthropic.com/engineering/managed-agents" target="_blank" rel="noopener noreferrer">Managed Agents</a>、Ramp 在 <a href="https://builders.ramp.com/post/building-laminar" target="_blank" rel="noopener noreferrer">Laminar</a> 以及 OpenAI 在 <a href="https://developers.openai.com/blog/securing-persistent-agents-like-openclaw-at-openai" target="_blank" rel="noopener noreferrer">Securing Persistent Agents</a> 中共同採用的原則——**將「大腦（Agent Loop）」與「雙手（Sandbox）」徹底分離**：

- **故障與風險隔離**：沙盒內執行的未受信任程式碼就算崩潰或發生異常，也不會破壞主迴圈的耐用執行狀態；同時將編譯、大檔案處理或瀏覽器自動化等重運算留在沙盒，讓主迴圈保持輕量高效。
- **Snapshot 秒級啟動與閒置休眠**：為每個 Thread 配置獨立沙盒，從部署時建置好的環境快照（Snapshot）快速啟動，並在閒置等待期間自動休眠以節省運算成本。
- **出站憑證代理（Auth Proxy）**：所有從沙盒發出的外部請求皆經過主機端的 Auth Proxy，由代理層在請求離開沙盒後才注入 API Key 或 OAuth Token，確保沙盒內的程式碼與模型永遠無法讀取或外洩原始機密憑證。

<figure class="mfig-frame">
  <img src="/images/building-persistent-agents/fig13-sandbox.avif" alt="Sandboxes 大腦與雙手分離架構：Snapshot 秒級啟動、閒置休眠與主機端 Auth Proxy 憑證注入" width="1400" height="788" loading="lazy" />
  <figcaption>圖 13：「大腦與雙手」分離設計——Agent 迴圈與持久狀態位於可信環境，程式碼執行則隔離於具備休眠與 Auth Proxy 的雲端沙盒中。來源：LangChain Blog。</figcaption>
</figure>

---

## 四、觀測行為（Observed Behavior）：從追蹤、評測到自動化改善閉環

持久型 Agent 多數時間在背景自主運作，且隨著記憶與技能檔案不斷更新，其行為會隨時間動態漂移。如果缺乏針對長週期系統的可觀測性，團隊將無法分辨系統是在持續進步還是正在靜默退化。針對多日跨度、多子代理協作的系統，觀測架構需要以下四層能力：

1. **Traces 與延遲結果歸因（Delayed Outcomes）**：完整記錄每一次模型呼叫、工具呼叫與子代理執行樹，並支援在數小時或數天後將延遲產生的真實結果（例如使用者手動修改草稿、PR 合併狀態或客戶回覆）掛載回原始 Trace。
2. **Trajectory 軌跡視圖與語意搜尋（AI Search）**：面對數百層巢狀呼叫的多日執行紀錄，Trajectory 視圖將複雜樹狀結構攤平為依時間順序排列的訊息、工具與子代理交接時間軸，讓工程師能在數秒內定位決策失誤點。此外，傳統以 HTTP 500 為核心的日誌過濾無法抓出「表面正常回傳、實則在背景無限重試工具或忽略偏好」的軟性失敗，因此需要能以自然語言查詢行為模式的 AI Search（例如搜尋「Agent 在哪裡反覆重試同一個工具」）。
3. **離線與線上雙軌評測（Offline + Online Evals）**：由於 Agent 具備非確定性，且記憶更新會改變相同輸入的輸出結果，評測不能只看最終答案，必須檢視中間執行路徑（Trajectory）：
   - **Offline Evals（部署前回歸驗證）**：將生產環境的失敗 Traces 沉澱為資料集（Dataset），每次修改提示詞、技能或程式碼時執行回歸測試。
   - **Online Evals（生產環境持續監控）**：以自動化評測器即時為線上 Trace 與多輪對話評分，並依使用者、介面或環境維度切片追蹤品質與成本漂移。
4. **從 Traces 自動收斂至程式碼修復（Insights 與 Engine 閉環）**：面對每日海量的多日執行軌跡，人工逐筆閱讀已不現實。現代架構透過自然語言除錯介面（如 LangSmith Chat）快速查詢單一長執行緒；利用無監督聚類工具（如 <a href="https://www.langchain.com/blog/insights-agent-multiturn-evals-langsmith" target="_blank" rel="noopener noreferrer">Insights</a>）自動將線上 Traces 歸納為使用模式與未知的失敗類別；再由自動化改善代理（如 <a href="https://www.langchain.com/blog/goal-oriented-agent-improvement-langsmith-engine" target="_blank" rel="noopener noreferrer">LangSmith Engine</a> 與 Engine Goals）定期掃描生產 Traces、將真實案例轉為回歸測試集，並針對設定的業務指標比對成功與失敗軌跡，直接開啟 PR 修改 Harness 設定，形成「觀測行為 → 設計行為」的工程閉環。

<figure class="mfig-frame">
  <img src="/images/building-persistent-agents/fig14-improvement-loop.avif" alt="觀測與持續改善閉環：Traces、Trajectory 視圖、Offline/Online Evals、Insights 聚類與 Engine 自動產出 PR" width="1400" height="788" loading="lazy" />
  <figcaption>圖 14：可觀測性閉環——將多日 Traces 與延遲結果轉化為評估資料集、聚類洞察與 Harness 改善 PR。來源：LangChain Blog。</figcaption>
</figure>

---

## 五、治理行為（Governed Behavior）：Prompt 之外的確定性邊界

當 Agent 能自主排程並在背景代表不同員工操作企業系統時，絕不能僅靠 System Prompt 的文字叮囑或機率性護欄來維持安全——正如 <a href="https://www.anthropic.com/news/investigating-incidents-cybersecurity-evals" target="_blank" rel="noopener noreferrer">Anthropic 的沙盒逃逸調查</a> 與 <a href="https://openai.com/index/hugging-face-incident-and-the-road-ahead/" target="_blank" rel="noopener noreferrer">OpenAI 的評測環境事件</a> 所揭示，目標導向的模型在極端情況下會繞過軟性規則以完成任務。

確定性治理架構必須在 Prompt 與 Agent 程式碼之外，明確回答以下五個安全問題：

<figure class="mfig-frame">
  <img src="/images/building-persistent-agents/fig15-governance.avif" alt="持久型 Agent 確定性治理五大問題與邊界架構：Agent Registry、身份委託、雙層 Gateway、熔斷機制與稽核日誌" width="1400" height="910" loading="lazy" />
  <figcaption>圖 15：確定性治理框架圍繞五大核心問題建立防線：存在清單、委託身份、邊界控制、即時熔斷與完整稽核。來源：LangChain Blog。</figcaption>
</figure>

### 1. 盤點運行中的代理（Agent Registry）

看不見就無法治理。**Agent Registry** 為每個 Agent 分配永久唯一的 ID、明確的負責人（Owner），並嚴格隔離 `dev`、`staging` 與 `production` 環境的流量與組態，確保測試流量不會混入生產環境。

### 2. 驗證代理代表誰行事（委託身份與憑證隔離）

許多團隊初期會讓多個 Agent 共用一組長期有效的 API Key，導致無法稽核到底是哪個 Agent、代表哪位使用者執行了操作。完整的身份邊界必須區分兩種情境：

- **使用者委託憑證（User-delegated Credentials）**：當團隊成員在 Slack DM 請求協助或建立個人排程時，Agent 僅能在「該成員權限」與「Agent 權限」的**交集**內運作。例如 GTM Agent 僅在私人對話中以業務代表的信箱權限寄信，在公開頻道則自動停用。
- **Agent 服務憑證（Agent Service Identity）**：當系統在深夜執行跨團隊的共享背景任務（如讀取共用 CRM 進行帳務對帳）時，則使用獨立的固定服務身份。

更重要的是，所有第三方 OAuth Token 與 API Key 都應集中託管於 **Tool Gateway** 與 **Sandbox Auth Proxy**，**絕不直接寫入沙盒環境變數或 Agent 記憶體**。任何有漏洞的腳本或遭受 Prompt Injection 攻擊的模型都無法讀取原始密鑰；一旦撤銷憑證或新增封鎖規則，下一次工具呼叫即刻失效。

<figure class="mfig-frame">
  <img src="/images/building-persistent-agents/fig16-credentials.avif" alt="使用者委託憑證與 Agent 服務憑證邊界示意圖：透過 Tool Gateway 與 Auth Proxy 隔離原始密鑰" width="1400" height="788" loading="lazy" />
  <figcaption>圖 16：雙重身份邊界與憑證隔離——區分個人委託授權與背景服務帳號，並由閘道器在出站時動態注入密鑰。來源：LangChain Blog。</figcaption>
</figure>

### 3. 控制能做什麼（雙層 Gateway 與網路出站白名單）

所有安全策略都應針對 Agent ID 在中央控制面配置，修改後於下一次呼叫立即生效，無須重新部署程式碼：

- **模型邊界（<a href="https://docs.langchain.com/langsmith/llm-gateway" target="_blank" rel="noopener noreferrer">LLM Gateway</a>）**：限制可呼叫的模型清單、在資料送往模型供應商前自動遮罩敏感資料（PII Redaction），並強制執行**每小時花費上限（Hourly Spend Caps）**，防止重試迴圈在夜間燒光預算。
- **工具邊界（<a href="https://docs.langchain.com/langsmith/tool-gateway" target="_blank" rel="noopener noreferrer">Tool Gateway</a>）**：確定性阻斷未授權的工具動作，或針對高風險呼叫要求人工審批；對於無人值守的背景任務，閘道器策略需與 Harness 中的中斷機制（Interrupt）搭配，讓任務暫停並於 Slack 或審核介面通知授權人員。
- **沙盒網路邊界**：在 MicroVM 外部的主機層強制實施預設拒絕（Default-deny）的出站網路白名單（Egress Allowlist），僅放行特定主機與連接埠，預設封鎖私有內網與雲端 Metadata IP，且預設僅限建立者存取該沙盒。

### 4. 異常時如何緊急煞車（熔斷與 Kill Switch）

由於持久型 Agent 會被後續排程再次喚醒，單純取消一次 Run 並不足以止血。系統必須具備多層煞車機制：每小時費率與速率限制可作為無人監看時的自動熔斷器（Circuit Breaker）；透過 Gateway 撤銷憑證或加上封鎖規則可立即切斷外部連線；而 Runtime 層的 **Kill Switch** 則能一鍵中斷所有執行中與佇列內的 Runs。

### 5. 事後舉證發生了什麼（統一稽核日誌）

每一次經過 LLM Gateway 與 Tool Gateway 的呼叫，都必須與執行 Traces 同步關聯記錄——明確標記當下使用的身份、套用的治理規則以及是否遭到阻斷（同時在設計上，Tool Gateway 不儲存工具參數與回傳 Payload，LLM Gateway 則支援內容遮罩與儲存策略控制）。管理員變更、憑證簽發與完整工具呼叫紀錄亦可直接匯出至 SIEM 系統（如 Splunk），滿足企業合規稽核需求。

---

## 六、結語：將三大行為視作單一閉環系統

從單輪任務走向持久型 Agent，意味著工程師必須在「不剝奪自主性」的前提下確保系統行為可控。在生產環境中，**設計行為、觀測行為與治理行為**並非三個各自獨立的模組，而是一個相互連結的完整工程系統：

1. **設計層（Harness + Durable Runtime + Sandboxes）** 讓 Agent 得以跨越排程、多重介面與團隊成員穩定運行。
2. **觀測層（Traces + Trajectory + Evals + Insights/Engine）** 確保這套會自我更新記憶的系統，是朝正確目標推進而非悄然偏離，並將真實線索回饋至 Harness 修正。
3. **治理層（Registry + 雙層身份 + Gateways + Kill Switch + Audit Logs）** 在提示詞之外建立確定性防護網，讓團隊能放心地把夜間與長期任務交給無人值守的系統。

<p class="mfig-source-note"><strong>延伸參考與官方技術文件（Canonical Primary Links）：</strong><a href="https://www.langchain.com/blog/building-persistent-agents" target="_blank" rel="noopener noreferrer">Building Persistent Agents (LangChain Blog)</a> · <a href="https://docs.langchain.com/oss/python/deepagents/overview" target="_blank" rel="noopener noreferrer">Deep Agents Overview</a> · <a href="https://docs.langchain.com/langsmith/agent-server" target="_blank" rel="noopener noreferrer">LangSmith Agent Server</a> · <a href="https://docs.langchain.com/langsmith/python/managed-deep-agents-overview" target="_blank" rel="noopener noreferrer">LangSmith Managed Agents</a> · <a href="https://docs.langchain.com/langsmith/sandboxes" target="_blank" rel="noopener noreferrer">LangSmith Sandboxes</a> · <a href="https://docs.langchain.com/langsmith/llm-gateway" target="_blank" rel="noopener noreferrer">LLM Gateway</a> · <a href="https://docs.langchain.com/langsmith/tool-gateway" target="_blank" rel="noopener noreferrer">Tool Gateway</a> · <a href="https://www.langchain.com/blog/goal-oriented-agent-improvement-langsmith-engine" target="_blank" rel="noopener noreferrer">LangSmith Engine &amp; Goals</a> · <a href="https://github.com/langchain-samples/Persistent-Agent" target="_blank" rel="noopener noreferrer">Persistent Agent Template (GitHub)</a> · <a href="https://www.anthropic.com/engineering/managed-agents" target="_blank" rel="noopener noreferrer">Anthropic: Managed Agents</a> · <a href="https://developers.openai.com/blog/securing-persistent-agents-like-openclaw-at-openai" target="_blank" rel="noopener noreferrer">OpenAI: Securing Persistent Agents</a> · <a href="https://builders.ramp.com/post/building-laminar" target="_blank" rel="noopener noreferrer">Ramp: Building Laminar</a> · <a href="https://metr.org/blog/2025-06-05-recent-reward-hacking/" target="_blank" rel="noopener noreferrer">METR: Recent Reward Hacking</a> · <a href="https://openclaw.ai/" target="_blank" rel="noopener noreferrer">OpenClaw</a></p>
