---
title: "Google Gemini Live Duplex 1 與 Gemini Live 1 深度解析：全雙工視聽串流架構、基準測試與 LiveAV-Bench 評測全覽"
description: "全面剖析 Google DeepMind 於 2026 年 12 月 16 日發布的 Gemini Live Duplex 1 與 Gemini Live 1：三軌並行全雙工視聽串流如何實現自然插話與附和回應、70+ 語言全球規模、WebRTC/WebSocket Live Interactions API、SynthID 浮水印安全機制與 LiveAV-Bench 完整評測數據。"
pubDate: 2026-12-17T22:55:00+01:00
category: "AI"
tags: ["Gemini Live Duplex 1", "Gemini Live 1", "全雙工語音 AI", "Google DeepMind", "多模態 AI", "LiveAV-Bench", "語音互動", "WebRTC", "SynthID", "對話式 AI"]
keywords: ["Gemini Live Duplex 1", "Gemini Live 1", "gemini-live-duplex-1", "gemini-live-1", "Full-Duplex Voice AI", "Live Interactions API", "LiveAV-Bench", "Full-Duplex-Bench", "Speech Agent Arena", "AA Speech-to-Speech Index", "Hume VoiceEQ", "Sierra Tau Voice 3.0", "Big Bench Audio", "Google DeepMind", "WebRTC", "WebSocket", "SynthID"]
featured: false
author: "Alex.Hsiao"
readTime: "16 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "Google Gemini Live Duplex 1 與 Gemini Live 1 深度解析文章封面，呈現三軌並行全雙工視聽串流架構與即時對話基準測試"
---

2026 年 12 月 16 日，Google DeepMind 由 Slav Petrov 與 Tara Sainath 領銜發布兩款互補的即時對話模型——**`gemini-live-duplex-1`** 與 **`gemini-live-1`**。**`gemini-live-duplex-1`** 是 Google 首款**全雙工（Full-Duplex）**對話模型，能透過連續重疊的串流**同時看、同時聽、同時說**，徹底擺脫傳統語音助理如同對講機般輪流等待的僵硬節奏。該模型建立在 Gemini 4 Live 的低延遲視聽基礎之上（根據模型卡，相依模型為 **Gemini 3 Pro** 與 **Gemini 4 Hydrogen**，知識截止日期為 **2025 年 1 月**）。與其並肩推出的 **`gemini-live-1`** 則專為全球生產級規模打造，支援 **70+ 種語言**與 **2,000+ 種語音**，驅動新版 Gemini Live 行動裝置體驗，具備非同步背景任務執行、針對相機與螢幕畫面採取行動，以及在通話掛斷後持續完成工作等能力。

<p class="mfig-source-note"><strong>原始資料來源：</strong> <a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-live-duplex-1/" target="_blank" rel="noopener noreferrer">Pushing the frontier of natural conversations with Gemini Live 1 and Gemini Live Duplex 1</a> · <a href="https://deepmind.google/models/model-cards/gemini-live-duplex-1/" target="_blank" rel="noopener noreferrer">Gemini Live Duplex 1 Model Card</a> · <a href="https://storage.googleapis.com/deepmind-media/Model-Cards/Gemini-Live-Duplex-1-Model-Card.pdf" target="_blank" rel="noopener noreferrer">Gemini Live Duplex 1 Model Card (PDF)</a> · <a href="https://storage.googleapis.com/deepmind-media/gemini/gemini_live_duplex_1_model_evaluation.pdf" target="_blank" rel="noopener noreferrer">Gemini Live Duplex 1 Model Evaluation (PDF)</a> · <a href="https://storage.googleapis.com/gweb-uniblog-publish-prod/documents/liveav-bench__evaluating_real-time_audio-visual_full-duplex_assistants.pdf" target="_blank" rel="noopener noreferrer">LiveAV-Bench: Evaluating Real-Time Audio-Visual Full-Duplex Assistants (PDF)</a> · <a href="https://github.com/google-deepmind/liveav_bench" target="_blank" rel="noopener noreferrer">google-deepmind/liveav_bench (GitHub)</a> · <a href="https://huggingface.co/datasets/google/liveav-bench" target="_blank" rel="noopener noreferrer">google/liveav-bench (Hugging Face)</a> · <a href="https://deepmind.google/models/model-cards/gemini-live-1/" target="_blank" rel="noopener noreferrer">Gemini Live 1 Model Card</a> · <a href="https://storage.googleapis.com/deepmind-media/gemini/gemini_live_1_model_evaluation.pdf" target="_blank" rel="noopener noreferrer">Gemini Live 1 Model Evaluation (PDF)</a> · <a href="https://aistudio.google.com/docs/models/gemini-live-duplex-1" target="_blank" rel="noopener noreferrer">Gemini Live Duplex 1 (Google AI Studio Docs)</a> · <a href="https://aistudio.google.com/docs/live-api/live-interactions" target="_blank" rel="noopener noreferrer">Live Interactions API (Google AI Studio Docs)</a> · <a href="https://arxiv.org/abs/2507.23159" target="_blank" rel="noopener noreferrer">Full-Duplex-Bench (arXiv:2507.23159)</a> · <a href="https://deepmind.google/models/synthid/" target="_blank" rel="noopener noreferrer">SynthID (Google DeepMind)</a></p>

為了真正衡量模型在即時重疊視聽串流中的表現，而非僅測試靜態的輪流問答，Google DeepMind 同步開源了 **LiveAV-Bench**——一套涵蓋 861 捲錄影帶、1,944 個評分時刻的即時視聽評測基準。無論在外部語音基準測試或 LiveAV-Bench 上，`gemini-live-duplex-1` 皆創下自然對話流暢度的新紀錄，而 `gemini-live-1` 則在多語系支援與多步驟工具呼叫可靠性上領先群倫。

<figure class="mfig-frame"><img src="/images/gemini-live-duplex-1/official-how-it-works-streams.avif" alt="Google DeepMind 官方示意圖，說明 Gemini Live Duplex 1 如何同時交織使用者視訊、使用者音訊與 Gemini 音訊三條連續並行串流" width="1200" height="675" loading="eager" /><figcaption>FIG 01 // Gemini Live Duplex 1 如何同時處理三條連續、重疊的串流：使用者視訊、使用者音訊與 Gemini 音訊。來源：Google DeepMind。</figcaption></figure>

---

## 1. 半雙工與全雙工架構：為何輪流式語音 AI 聽起來像機器人？

在通訊工程中，**半雙工（Half-Duplex）**代表同一時間只能單向傳輸（如同對講機），而**全雙工（Full-Duplex）**則允許雙方同時傳送與接收訊號（如同電話通話或面對面交談）。目前絕大多數語音 AI 系統即使標榜「即時」，底層依然是半雙工架構，並受限於三大瓶頸：

1. **VAD 與端點偵測延遲：** 傳統管線仰賴**語音活動偵測（Voice Activity Detection，簡稱 `VAD`）**，透過偵測靜音長度來判斷使用者何時說完，這項邊界判定稱為**端點偵測（Endpointing）**。靜音門檻設得太短（例如 `300 ms`），使用者思考停頓時就會被 AI 粗暴打斷；設得太長（例如 `1,200 ms`），整體反應又會顯得遲鈍。
2. **快照式視覺上下文：** 輪流式多模態助理通常只在使用者回合結束時才擷取靜態畫面快照，當模型正在說話時，往往會漏掉鏡頭前的快速手勢或環境變化。
3. **附和回應觸發誤切：** 人類在傾聽時會自然發出**附和回應（Backchanneling）**——例如「嗯哼（*mm-hmm*）」、「對（*right*）」或「了解」等簡短確認訊號，藉此表示專注而無意搶話。半雙工 `VAD` 管線會把「嗯哼」誤判為正式打斷，立刻中斷自身輸出並重置對話狀態。

<figure class="mfig-frame"><img src="/images/gemini-live-duplex-1/fig01-half-vs-full-duplex-streams.svg" alt="單色架構對比圖：傳統半雙工 VAD 輪流式語音 AI 與 Gemini Live Duplex 1 全雙工三軌連續串流架構" width="960" height="480" loading="lazy" /><figcaption>FIG 02 // 半雙工 VAD 端點偵測架構與 Gemini Live Duplex 1 三軌並行全雙工串流架構對比。</figcaption></figure>

`gemini-live-duplex-1` 以**三條連續並行軌道**取代離散的回合邊界：

- **軌道 1 — 使用者視訊（User Video）：** 持續串流即時鏡頭或螢幕畫面，讓模型在聆聽或說話的*同時*就能察覺視覺變化。
- **軌道 2 — 使用者音訊（User Audio）：** 無間斷持續接收麥克風輸入，不再經過硬性 `VAD` 閘門切分。
- **軌道 3 — Gemini 音訊（Gemini Audio）：** 連續語音輸出，可在說話中途依情境暫停、讓步、點頭附和或即時調整語氣。

由於三條軌道共享同一套即時時間狀態，模型得以解鎖四項輪流式系統無法偽裝的自然行為：

- **自然節奏與流暢度：** 以接近人類的對話節奏回應，無須等待僵硬的靜音計時器。
- **主動傾聽與附和回應：** 在你說話時適時發出簡短回饋（*「mm-hmm」*、*「right」*），同時也能忽略*你的*附和聲而不中斷自己的思路。
- **雙向主動插話（Bidirectional Barge-in）：** **插話（Barge-in）**指對話中任一方開口打斷並引導話題。使用者可以隨時在模型話說到一半時插話，模型若在鏡頭中發現緊急狀況（例如插錯電源線或鍋子快燒乾），也能主動輕聲介入提醒。
- **同步即時視覺理解：** 視覺脈絡在對話過程中持續更新，而非凍結在回合切換點。

---

## 2. 雙模型定位：`gemini-live-duplex-1` 與 `gemini-live-1`

Google 刻意推出兩款專精分工的模型，而非強迫單一模型權重在「實驗性全雙工串流」與「全球多語系工具呼叫穩定度」之間妥協：

| 比較維度 | `gemini-live-duplex-1` | `gemini-live-1` |
| :--- | :--- | :--- |
| **核心定位** | 首款全雙工視聽即時對話模型 | 全球生產級多語系對話與代理（Agent）模型 |
| **技術基礎** | Gemini 4 Live 低延遲視聽底座（相依：Gemini 3 Pro + Gemini 4 Hydrogen） | Gemini 4 Live 生產級架構 |
| **知識截止日期** | 2025 年 1 月 | 2025 年 1 月 |
| **語言支援** | 針對**英語**最佳化 | 支援 **70+ 種語言** |
| **語音庫** | **2,000+ 種語音** | **2,000+ 種語音** |
| **上下文視窗（輸入 / 輸出）** | 最高 **64K tokens** 串流音訊 + 視訊輸入 / **64K tokens** 串流音訊 + 文字輸出 | 最高 **64K tokens** 串流音訊 + 視訊輸入 / **64K tokens** 串流音訊 + 文字輸出 |
| **關鍵優勢** | 三軌重疊串流、附和回應、雙向插話、`0.58s` 平均首字音訊延遲 | 多語系覆蓋、非同步工具呼叫、相機/螢幕操作、掛斷後持續完成任務 |

在新版 **Gemini Live** 行動體驗中，`gemini-live-1` 負責支撐日常全球互動——讓使用者請助理針對鏡頭或螢幕內容採取行動、觸發**非同步任務（Asynchronous Tasks，即在背景獨立執行而不阻塞對話的工作）**，甚至在使用者掛斷電話後仍持續把任務跑完。而 `gemini-live-duplex-1` 則面向以英語為主的開發者與研究團隊，打造極致自然、可隨時插話的視聽互動介面。

---

## 3. 開發者 API、快取計費經濟性與安全防護

### Live Interactions API 與首發合作夥伴

兩款模型皆已整合至 **Google AI Studio** 與 **Live Interactions API**，支援兩種低延遲傳輸協定：

- **WebRTC（Web Real-Time Communication）：** 基於 UDP 的點對點媒體傳輸協定，專為瀏覽器與行動裝置的亞秒級音視訊串流設計，內建抖動緩衝（Jitter Buffering）與回音消除。
- **WebSocket：** 基於 TCP 的全雙工雙向訊框協定，適合伺服器對伺服器的電話閘道橋接、後端編排系統與自訂媒體管線。

Live Interactions API 支援**非同步工具呼叫（Async Tool Calling）**（讓模型在外部 API 執行期間仍能繼續自然對話）以及 **Google Search 接地搜尋（Grounding，將回答錨定於即時網頁搜尋結果）**。首發基礎設施合作夥伴包含 **Agora**、**Fishjam**、**LiveKit**、**Pipecat**、**Stream Agents** 與 **Vercel**。

### 隱式上下文快取（快取輸入 Token 享 95% 折扣）

長時間的視聽串流會迅速累積龐大的 Token 歷史紀錄，因為每一秒的音訊與視訊都在持續寫入上下文視窗。為確保連續串流具備商業可行性，Google 導入**隱式上下文快取（Implicit Context Caching）**——由系統自動在伺服器記憶體中重複利用近期對話的共用前綴，無須開發者手動管理快取鍵值——為**快取輸入 Token 提供高達 95% 的價格折扣**。

### SynthID 浮水印與前線安全評估

`gemini-live-duplex-1` 與 `gemini-live-1` 輸出的每一段音訊串流，皆內嵌肉耳無法察覺的 **SynthID** 音訊浮水印，讓下游偵測器在不損及音質的前提下辨識 AI 生成語音。由於全雙工模型會在沒有完整回合緩衝的情況下連續吐出音訊，Google 同步部署了**連續串流護欄（Continuous-Stream Guardrails）**，即時監控重疊輸入與輸出軌道的安全性。在 Google DeepMind 的**前線安全評估（Frontier Safety Assessment）**中（與 **Gemini 3.7 Flash** 及 **Gemini 4 Hydrogen** 共同受測），兩款模型皆未觸及 **T/CCLs（Threshold / Critical Capability Levels，臨界／關鍵能力門檻——即需要強化部署防護措施的內部風險門檻）**。

---

## 4. 完整官方基準測試：延遲、推理、語音品質與工具呼叫

橫跨七項外部與內部基準測試，`gemini-live-duplex-1` 在對話自然度、延遲與全雙工互動機制上全面領先，而 `gemini-live-1` 則在多語系與複雜多步驟工具任務上展現強大實力。

### 4.1 AA Speech-to-Speech Index v2.1

在 **Artificial Analysis（`AA`）Speech-to-Speech Index v2.1** 評測中，**`gemini-live-duplex-1` 以 `90.9` 分奪下總排名第 1**，領先 `Phonic 1.1`（`90.2`）、`gemini-live-1`（`89.6`）及其他競品語音模型。

| 模型 | AA Speech-to-Speech Index v2.1 | 排名 |
| :--- | :---: | :---: |
| **`gemini-live-duplex-1`** | **`90.9`** | **#1** |
| Phonic 1.1 | `90.2` | #2 |
| **`gemini-live-1`** | **`89.6`** | **#3** |
| Phonic 1 | `89.1` | #4 |
| Gemini 4 Live | `86.6` | #5 |
| Grok Voice 3.0 | `85.5` | #6 |
| Realtime1-Mini | `85.0` | #7 |
| GPT-Live-1 | `83.6` | #8 |

<figure class="mfig-frame"><img src="/images/gemini-live-duplex-1/official-aa-s2s-index.avif" alt="Artificial Analysis Speech-to-Speech Index v2.1 官方基準圖表，顯示 Gemini Live Duplex 1 以 90.9 分位居第一" width="1200" height="675" loading="lazy" /><figcaption>FIG 03 // Artificial Analysis Speech-to-Speech Index v2.1：Gemini Live Duplex 1 以 90.9 分奪冠，其次為 Phonic 1.1（90.2）與 Gemini Live 1（89.6）。來源：Google DeepMind。</figcaption></figure>

### 4.2 Speech Agent Arena 與 Tau-Voice 2.0 (EN)

- **Speech Agent Arena：** 透過 **Elo**（源於西洋棋的兩兩對戰積分制度，分數越高代表實戰勝率越高）與任務成功率衡量人類對即時語音代理的偏好。`gemini-live-duplex-1` 取得 **`1112 (±28)` Elo**——大幅領先 `Grok Voice 3.0`（`1066`）、`Phonic 1.1`（`1044`）與 `gemini-live-1`（`1028`）——並達成 **`94.7%` 任務成功率**（`322 / 340` 項任務；`gemini-live-1` 更高達 **`95.8%`**）。
- **Tau-Voice 2.0 (EN)：** 評測口語客服場景下的 **Pass@1**（無重試情況下的首次嘗試成功率）。`gemini-live-duplex-1` 總分為 **`84.7%`**（**Airline `82.7%`**、**Retail `80.0%`**、**Telecom `91.3%`**），而 `gemini-live-1` 則拿下 **`86.9%`**（與 `Phonic 1.1` 的 `87.1%` 相近）。

<figure class="mfig-frame"><img src="/images/gemini-live-duplex-1/official-tau2-vs-arena-elo.avif" alt="Tau-Voice 2.0 準確率與 Speech Agent Arena Elo 對比官方圖表" width="1200" height="675" loading="lazy" /><figcaption>FIG 04 // Tau-Voice 2.0 (EN) 任務準確率對比 Speech Agent Arena Elo：Gemini Live Duplex 1 以 1112 (±28) 領跑 Arena Elo，Gemini Live 1 在 Tau-Voice 2.0 達 86.9%。來源：Google DeepMind。</figcaption></figure>

### 4.3 Hume Real-World VoiceEQ (MOS)

**Hume Real-World VoiceEQ** 以 **1–5 分平均意見分數（Mean Opinion Score，簡稱 `MOS`）** 評估語音韻律、情感適切度與自然度（由人類聽眾盲測評分並取平均值）。**`gemini-live-duplex-1` 獲得 `4.09 / 5.0`**，**`gemini-live-1` 獲得 `4.01`**，雙雙超越 `Gemini 3.1 Flash Live`（`3.93`）、`GPT-Live-1`（`3.93`）、`GPT-Realtime-2`（`3.52`）、`Grok Voice 3.0`（`3.49`）與 `Inworld Cascade-3`（`3.06`）。

<figure class="mfig-frame"><img src="/images/gemini-live-duplex-1/official-hume-voiceeq.avif" alt="Hume Real-World VoiceEQ 官方基準圖表，Gemini Live Duplex 1 獲得 4.09 分、Gemini Live 1 獲得 4.01 分（滿分 5.0）" width="1200" height="675" loading="lazy" /><figcaption>FIG 05 // Hume Real-World VoiceEQ（MOS 滿分 5.0）：Gemini Live Duplex 1（4.09）與 Gemini Live 1（4.01）領先所有受測語音模型。來源：Google DeepMind。</figcaption></figure>

### 4.4 Big Bench Audio (BBA) 與首字音訊延遲（TTFA）

- **Big Bench Audio (`BBA`)：** 測試 1,000 題口語邏輯與空間推理任務。**`gemini-live-duplex-1` 拿下 `98.3%`（`983 / 1,000`）**——細項包含 **Formal Fallacies `96.0%`**、**Navigate `99.2%`**、**Object Counting `100%`** 與 **Web of Lies `98.0%`**——超越 `gemini-live-1` 的 `96.9%`。
- **延遲表現（`TTFA`）：** **首字音訊延遲（Time-to-First-Audio，簡稱 `TTFA`）**衡量從使用者話語結束（或觸發瞬間）到模型第一個音訊封包送達的時間。`gemini-live-duplex-1` 繳出 **平均 `0.58s`**、**中位數 `0.67s`**、**p90 `0.90s`**（第 90 百分位數，代表 90% 的回應皆在 0.90 秒內開始發聲）。

### 4.5 Full-Duplex-Bench (AA 四大支柱與 v1.5)

在專門壓力測試重疊語音機制的 **Full-Duplex-Bench**（arXiv:2507.23159）中：

- **AA 4-Pillar 總分：** **`92.7`** —— 細分為 **Pause `95.6%`**、**Turn `100%`**（`0.81s`）、**Interruption `82.5%`**（`1.05s`）與 **Backchannel `92.9%`**（`1.00s`）。
- **Full-Duplex-Bench v1.5：** 總分 **`88.4%`**，大幅領先 `GPT-Live-1`（`80.1%`）。

<figure class="mfig-frame"><img src="/images/gemini-live-duplex-1/official-fullduplex-bench.avif" alt="Full-Duplex-Bench 官方圖表，呈現 Pause、Turn、Interruption、Backchannel 與 v1.5 成績" width="1200" height="675" loading="lazy" /><figcaption>FIG 06 // Full-Duplex-Bench 測試結果：Gemini Live Duplex 1 在 AA 四大支柱取得 92.7 分，並在 v1.5 以 88.4% 領先 GPT-Live-1（80.1%）。來源：Google DeepMind。</figcaption></figure>

### 4.6 Sierra Tau Voice 3.0

在評估複雜多輪企業工具呼叫的 **Sierra Tau Voice 3.0** 基準中：

- **`gemini-live-1` (High)：** 取得 **`88.0%`**——較 `Gemini 4 Live` 的 `79.2%` 大幅躍升，並領先 `Ava Zero`（`87.3%`）、`Phonic 1.1`（`87.3%`）與 `GPT-Live-1`（`79.9%`）。
- **`gemini-live-duplex-1` (Medium)：** 取得 **`82.0%`**，反映出超低延遲全雙工串流與深度多步驟推理運算預算之間的刻意取捨。

<figure class="mfig-frame"><img src="/images/gemini-live-duplex-1/official-sierra-tau3.avif" alt="Sierra Tau Voice 3.0 官方基準圖表，顯示 Gemini Live 1 達 88.0%、Gemini Live Duplex 1 達 82.0%" width="1200" height="675" loading="lazy" /><figcaption>FIG 07 // Sierra Tau Voice 3.0：Gemini Live 1 (High) 以 88.0% 居首，較 Gemini 4 Live 的 79.2% 顯著提升。來源：Google DeepMind。</figcaption></figure>

---

## 5. LiveAV-Bench 深度剖析：即時視聽助理的評測新標準

現有語音基準測試大多忽略視訊串流或僅測試靜態輪流問答。為了評測必須**同時看、同時聽、同時說**的視聽助理，Google DeepMind 推出並開源了 **LiveAV-Bench**（`google-deepmind/liveav_bench`，評分器採 Apache-2.0 授權，並在 Hugging Face 釋出 15 捲 `CC BY 4.0` 公開子集）。

### 5.1 資料集規模與複合評分公式

- **資料集規模：** 收錄 **861 捲錄影帶**，總時長 **16.4 小時**（源自 **542 部原始影片**），涵蓋 **1,944 個評分時刻**與 **13 種真實世界情境**（如烹飪指導、硬體組裝、導航與即時故障排除）。
- **自動化裁判：** 採用 **Gemini 4 Hydrogen** 擔任自動化多模態裁判，與人類評審的一致率達 **`78.6%`**——幾乎追平人類評審員彼此之間 **`79.8%`** 的基準一致率。
- **複合指標公式：** LiveAV-Bench 以幾何加權平均整合對話自然度（Natural）、任務智慧度（Smart）與反應速度（Fast）：

$$\text{Index} = \text{Natural}^{0.40} \times \text{Smart}^{0.40} \times \text{Fast}^{0.20}$$

<figure class="mfig-frame"><img src="/images/gemini-live-duplex-1/fig02-liveav-bench-architecture.svg" alt="LiveAV-Bench 評測架構圖，呈現 861 捲錄影帶、13 種情境 1,944 個評分時刻、Gemini 4 Hydrogen 裁判與 Natural/Smart/Fast 加權公式" width="960" height="500" loading="lazy" /><figcaption>FIG 08 // LiveAV-Bench 評測管線：861 捲視聽錄影帶、1,944 個評分時刻、Gemini 4 Hydrogen 裁判（78.6% 人類一致率）與複合指數公式。</figcaption></figure>

### 5.2 主要評測結果（Table 4）

| 模型 | LiveAV-Bench 總指數 | Natural (`0.40`) | Smart (`0.40`) | Fast (`0.20`) | TTFA（中位數 / p90） |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **`gemini-live-duplex-1`** | **`72.8`** | **`75.2`** | `62.3` | **`93.2`** | **`0.6s` / `1.0s`** |
| **`gemini-live-1` (PV，預覽版)** | `66.6` | `60.2` | **`63.7`** | `88.7` | `0.8s` / `1.2s` |
| Qwen3.8-Omni | `47.6` | — | — | — | `1.6s` / `2.4s` |
| GPT-Realtime-2.1 | `47.1` | — | — | — | `2.2s` / `4.1s` |

<figure class="mfig-frame"><img src="/images/gemini-live-duplex-1/official-liveav-bench.avif" alt="LiveAV-Bench 官方評測結果圖表，對比 Gemini Live Duplex 1 (72.8)、Gemini Live 1 PV (66.6)、Qwen3.8-Omni (47.6) 與 GPT-Realtime-2.1 (47.1)" width="1200" height="675" loading="lazy" /><figcaption>FIG 09 // LiveAV-Bench 官方結果：Gemini Live Duplex 1 以 72.8 總分領先，Fast 達 93.2，TTFA 為 0.6s / 1.0s。來源：Google DeepMind。</figcaption></figure>

### 5.3 診斷洞察：全雙工的優勢與尚未攻克的瓶頸

LiveAV-Bench 的時刻級診斷指標揭示了 `gemini-live-duplex-1` 在實戰中聽起來截然不同的原因，也點出全雙工 AI 下一步的研究方向：

1. **附和連續性（`97.0`）：** 當模型正在解說、使用者簡短插一句「嗯哼」或「好」時，`gemini-live-duplex-1` 能在 **`97.0%`** 的情境下自然接續語句——相較之下，`gemini-live-1` 為 `53.6%`，其他半雙工競品更只有 `35.7%` 與 `19.3%`，經常因此誤觸發中斷。
2. **模型說話時的旁白干擾（`82.8`）與背景人聲（`89.2`）：** 當模型掌握話語權時遇到旁人插嘴或環境背景人聲，`gemini-live-duplex-1` 能有效過濾干擾（旁白干擾 `82.8` 分、背景人聲 `89.2` 分）。
3. **暫停與插話讓步的取捨（`Yields to barge-in`）：** 面對使用者插話時，`gemini-live-duplex-1` 採取**漸進式 `1.11s` 收尾**（在即時硬切指標得分 `64.0`），而採用**強制清空音訊緩衝（Hard Flush）**的系統雖可在 `0.24s` 內瞬間閉嘴（得分 `99.7`），卻容易顯得生硬。這是對話優雅度與即時靜音之間的刻意設計權衡。
4. **主動性瓶頸（`29.3`）：** 即便強如 `gemini-live-duplex-1`，在**無提示主動介入（Proactivity）**——即在使用者尚未開口前，單憑鏡頭畫面變化就主動判斷何時該出聲提醒——僅拿到 **`29.3` 分**，顯示「主動視覺時機判斷」仍是全雙工 AI 最具挑戰性的未解難題。

---

## 6. 選型建議：何時選擇 `gemini-live-duplex-1` 或 `gemini-live-1`？

- **選擇 `gemini-live-duplex-1`：** 適合英語優先的即時視聽互動應用（如即時運動／烹飪教練、免持硬體維修指導、互動教學或協作螢幕分享），當**重疊對話、附和耐受度、雙向插話與 `0.58s` 平均首字延遲**是產品體驗核心時，它是首選。
- **選擇 `gemini-live-1`：** 適合需要**支援 70+ 種語言**、極致**多步驟工具呼叫可靠度**（Sierra Tau Voice 3.0 達 `88.0%`、Speech Agent Arena 任務成功率 `95.8%`），或需要**通話結束後仍在背景完成的非同步任務**之全球生產級應用。

<p class="mfig-source-note"><strong>參考文獻與官方連結：</strong> <a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-live-duplex-1/" target="_blank" rel="noopener noreferrer">Pushing the frontier of natural conversations with Gemini Live 1 and Gemini Live Duplex 1 (Google Blog)</a> · <a href="https://deepmind.google/models/model-cards/gemini-live-duplex-1/" target="_blank" rel="noopener noreferrer">Gemini Live Duplex 1 Model Card</a> · <a href="https://storage.googleapis.com/deepmind-media/Model-Cards/Gemini-Live-Duplex-1-Model-Card.pdf" target="_blank" rel="noopener noreferrer">Gemini Live Duplex 1 Model Card (PDF)</a> · <a href="https://storage.googleapis.com/deepmind-media/gemini/gemini_live_duplex_1_model_evaluation.pdf" target="_blank" rel="noopener noreferrer">Gemini Live Duplex 1 Model Evaluation (PDF)</a> · <a href="https://deepmind.google/models/model-cards/gemini-live-1/" target="_blank" rel="noopener noreferrer">Gemini Live 1 Model Card</a> · <a href="https://storage.googleapis.com/deepmind-media/gemini/gemini_live_1_model_evaluation.pdf" target="_blank" rel="noopener noreferrer">Gemini Live 1 Model Evaluation (PDF)</a> · <a href="https://storage.googleapis.com/gweb-uniblog-publish-prod/documents/liveav-bench__evaluating_real-time_audio-visual_full-duplex_assistants.pdf" target="_blank" rel="noopener noreferrer">LiveAV-Bench Paper (PDF)</a> · <a href="https://github.com/google-deepmind/liveav_bench" target="_blank" rel="noopener noreferrer">google-deepmind/liveav_bench (GitHub)</a> · <a href="https://huggingface.co/datasets/google/liveav-bench" target="_blank" rel="noopener noreferrer">google/liveav-bench (Hugging Face)</a> · <a href="https://aistudio.google.com/docs/models/gemini-live-duplex-1" target="_blank" rel="noopener noreferrer">Gemini Live Duplex 1 Docs (Google AI Studio)</a> · <a href="https://aistudio.google.com/docs/live-api/live-interactions" target="_blank" rel="noopener noreferrer">Live Interactions API Docs</a> · <a href="https://arxiv.org/abs/2507.23159" target="_blank" rel="noopener noreferrer">Full-Duplex-Bench (arXiv:2507.23159)</a> · <a href="https://deepmind.google/models/synthid/" target="_blank" rel="noopener noreferrer">SynthID Audio Watermarking</a></p>
