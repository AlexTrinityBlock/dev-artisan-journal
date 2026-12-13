---
title: "Freehand 深度解析：當〈苦澀的教訓〉降臨 AI Agent 外殼（Harness）"
description: "微軟亞洲研究院提出極簡代理外殼 Freehand：僅保留約 0.35K Token 靜態前綴、單一 bash 原語與可編輯的 transcript.json 記憶自我管理，在五大前沿基準測試平均提升 +5.1 pp 準確率並降低 49% 成本。"
pubDate: 2026-12-05T11:40:58+01:00
category: "AI Agents & Systems"
tags: ["AI Agents", "Agent Harness", "Freehand", "The Bitter Lesson", "LLM Evaluation", "Microsoft Research"]
keywords: ["Freehand", "Agentic AI", "Agent Harness", "The Bitter Lesson", "微軟亞洲研究院", "Context Engineering", "Bash Agent", "AI 工程師", "AI 代理架構", "LLM 評測"]
cardImage: ./cover.webp
cardImageAlt: "Freehand 技術文章封面，標示 ~0.35K 靜態提示前綴、單一 bash 工具與 +5.1 pp / -49% 前沿基準測試收益"
readTime: "11 分鐘閱讀"
---

2026 年 12 月 1 日，微軟亞洲研究院（Microsoft Research Asia）聯合西安交通大學、浙江大學與復旦大學研究團隊發表論文，正式推出開源極簡 AI Agent 外殼（Harness）——**Freehand**（屬於微軟 **AgentOpt** 系列研究之一）。研究團隊 Zezi Zeng、Yuke Zhao、Muzhao Tian、Yifan Yang、Qi Dai、Bei Liu、Kai Qiu、Bohan Zhuang、Jihua Zhu 與 Chong Luo 指出：當前沿大型語言模型（LLM）已具備強大的自主規劃與除錯能力時，主流代理外殼塞入的數千字策略提示、數十個專用工具與強制自動壓縮機制，反而從早期的「拐杖（Crutch）」變成了限制模型發揮的「牢籠（Cage）」。只要把系統還原為「一個 Shell、一份屬於自己的記憶，以及一個狀態計量表（Meter）」，前沿模型在五大基準測試中不僅創下 **+5.1 個百分點（pp）** 的平均分數領先，還將單任務平均成本大幅壓低 **49%**。

<p class="mfig-source-note"><span class="mfig-source-label">論文與官方第一手資源</span> <a href="https://arxiv.org/abs/2612.02442" target="_blank" rel="noopener noreferrer">Freehand: The Bitter Lesson Comes to Agent Harnesses</a> · <a href="https://github.com/microsoft/FreeHand" target="_blank" rel="noopener noreferrer">microsoft/FreeHand (GitHub)</a> · <a href="https://microsoft.github.io/FreeHand/" target="_blank" rel="noopener noreferrer">Freehand Project Page</a> · <a href="https://pypi.org/project/freehand-ai/" target="_blank" rel="noopener noreferrer">freehand-ai (PyPI)</a> · <a href="http://www.incompleteideas.net/IncIdeas/BitterLesson.html" target="_blank" rel="noopener noreferrer">Rich Sutton: The Bitter Lesson (2019)</a></p>

<figure class="mfig">
<img src="/images/freehand/readme-header-benchmarks.avif" alt="Freehand 與第一方外殼、OpenCode、Pi 及 DeepSeek Harness 在五大基準測試上的平均分數、成本與執行時間對比" width="1200" height="675" loading="lazy" />
<figcaption>Freehand 與主流及第一方外殼在五大基準測試（結合 GPT-6-astra 與 Claude Opus 5.5 共 10 組設定）的平均表現：最高準確率（63.2%）、最低成本（<code>$3.23</code>）與最快淨執行時間（31.7 分鐘）。來源：<a href="https://github.com/microsoft/FreeHand" target="_blank" rel="noopener noreferrer">microsoft/FreeHand</a></figcaption>
</figure>

## 從〈苦澀的教訓〉談起：當「拐杖」反轉成「牢籠」

2019 年 3 月 13 日，強化學習先驅 Rich Sutton 在著名短文 [〈苦澀的教訓〉（*The Bitter Lesson*）](http://www.incompleteideas.net/IncIdeas/BitterLesson.html) 中寫道：人工智慧七十年來的歷史反覆證明，試圖將人類領域知識與啟發式規則硬編碼進系統的做法，短期內雖能帶來進展，長期卻終究會被「善用算力的通用方法」大幅超越。

Zeng 等人（2026）將這項洞見精準投射到現代 **Agent Harness（代理外殼／框架）**——也就是包裹在 LLM 外圍、負責組裝上下文、派發模型推論、執行動作並回傳觀測結果的外層迴圈（Outer Loop）。作者群盤點了當代主流外殼在模型還沒看到任務之前就預先介入的三個維度：

1. **A1 — 策略（Strategy，任務解決行為指引）**：動輒數千字的系統提示詞（System Prompt），強行規定工作階段（例如 `Research -> Strategy -> Execution`）、工具優先順序（先 `read` 再 `edit`、優先使用 `rg`），並在執行中途不斷插入 `<system-reminder>` 提醒。
2. **A2 — 執行（Execution，專用動作與觀測介面）**：內建 10 到 34 個不等的專用工具（讀檔器、補丁修改器、搜尋包裝器、子代理編排器、GUI MCP 伺服器等），並綁定固定逾時上限（例如 30 秒或 120 秒）。
3. **A3 — 記憶（Memory，閾值驅動的上下文管理）**：採用只增不減（Append-only）的對話日誌，並在上下文視窗（Context Window）達到固定比例（如 80%–90% 或 `window - 33K`）時被動觸發自動摘要壓縮與輸出截斷。

論文的核心假說非常直白：**對於較弱或較低階的模型，這些預設規則確實是實用的「拐杖」**，能防止規劃崩潰、工具誤用與上下文溢位；但**對於前沿模型，天秤會徹底反轉**——外殼的固定預設反而成了「牢籠」，不僅在每一輪推論都收取高昂的靜態前綴 Token 費用，更會壓制模型依據即時任務證據所做出的更佳判斷。

## 七大主流外殼的三軸體檢（A1 / A2 / A3）

研究團隊對包含自家 Freehand 在內的 7 個代表性代理外殼進行了系統性拆解（論文 Table 1），結果清楚呈現出「越重的外殼、前綴越龐大、限制也越多」的現象：

| 代理外殼（Harness） | 靜態前綴（Static Prefix） | A1：代表性策略規則 | A2：預設工具數 | A3：預設上下文管理 |
|---|---:|---|---:|---|
| **Codex CLI** | ~15.1K tokens | 平行批次處理、`rg` 搜尋、測試規範等（約 3.3K 字提示） | 23 | 視窗達 90% 時自動摘要 |
| **Gemini CLI** | ~9.5K tokens | Research -> Strategy -> Execution 與驗證流程（約 3.9K 字；第 30 輪起啟用迴圈檢查） | 16 | 閾值壓縮 + 輸出遮罩（>256 KiB） |
| **Claude Code** | ~8.5K tokens | 先讀後改（Read-before-edit）、工具優先序與週期性 `<system-reminder>` 注入 | 22 | 自動摘要（`~window - 33K`）+ 輸出清除 |
| **DeepSeek Harness** | ~6.5K tokens | 並行子代理、先讀後改，以及連續 3/5/8 次相同呼叫後插入提醒 | 34 | 8,192 字元輸出修剪 + 80% 自動摘要（保留 16% 尾部） |
| **OpenCode** | ~5.2K tokens | 專用工具優先、批次讀取、`apply_patch`、驗證規則（約 1.5K 字提示） | 10 | 溢位摘要 + 保留近期尾部對話 |
| **Pi** | ~1.2K tokens | 明確的 `read` / `edit` / `write` 工具規範 | 4 | 於 `window - 16,384` 時自動摘要 |
| **Freehand** | **~0.35K tokens** | **無預設行為規則（約 200 字描述性提示）** | **1（`bash`）** | **模型端直接自我管理上下文（`transcript.json`）** |

<figure class="mfig">
<img src="/images/freehand/harness-overview.avif" alt="主流外殼與 Freehand 在策略 A1、執行 A2 與記憶 A3 三個維度的架構對比圖" width="1200" height="416" loading="lazy" />
<figcaption>主流代理外殼（左）與 Freehand（右）在策略（A1）、執行（A2）與記憶（A3）三個軸線上的架構對比。來源：<a href="https://microsoft.github.io/FreeHand/" target="_blank" rel="noopener noreferrer">Freehand Project Page</a></figcaption>
</figure>

## Freehand 架構設計：一個 Shell、一份記憶、一個計量表

Freehand 的設計哲學可以濃縮為一句話：**「給模型一個 Shell、屬於它自己的記憶，以及一個計量表——其餘的一切交由它自己決定。」**（*"Give the model a shell, its own memory, and a meter—and let it decide everything else."*）

在具體實作上，Freehand 僅保留最核心的「觀測—推理—行動（Observe–Reason–Act）」迴圈，並將容器／虛擬機隔離、作業系統權限與總預算控制等安全邊界留在宿主機與環境層，將 A1、A2、A3 完整歸還給模型：

1. **僅約 200 字的描述性執行期提示（A1，約 0.35K 靜態前綴 Token）**
   系統提示只解釋外殼迴圈如何運作、唯一可用的工具、`transcript.json` 的位置與狀態頁尾格式，並明確告知模型：*「除此之外沒有任何事替你決定；如何切入任務、如何使用上下文等，全權由你管理。」* 全程零行為規範、零工作流階段、零執行期提醒。
2. **單一 `bash` 原語（A2）**
   工具簽名為 `bash(command: string, timeout_s?: integer)`，會在工作目錄下透過 `bash -lc` 執行指令並回傳合併後的 stdout/stderr 與結束碼（Exit Code）。預設 `timeout_s` 為 `120` 秒，但**模型可自行指定 `1` 到 `86,400` 秒之間的任意逾時時間**（例如針對長時間編譯或模擬設為 `timeout_s: 1800`），徹底擺脫被迫輪詢（Polling）的窘境。當模型回覆而不呼叫 `bash` 時，迴圈即乾淨終止。
3. **可編輯的原生記憶 `transcript.json` 與每輪狀態計量表（A3）**
   對話歷史儲存在 `` `$FREEHAND_SESSION/transcript.json` ``（預設路徑 `/freehand/transcript.json`），且**直接採用各家 API 供應商的原生訊息 Schema**（OpenAI Responses、Anthropic 或 Chat Completions）。每當模型在第 `t+1` 輪呼叫 `bash` 後，Freehand 會檢查 `transcript.json` 是否被修改；若格式合法，便直接採納這份編輯後的陣列（若格式毀損則回退並附上錯誤訊息提示模型）。
   這讓模型能夠主動修剪冗長過時的日誌、壓縮已完成的子任務紀錄，甚至把螢幕截圖轉成 Base64 編碼後，以原生影像區塊（`input_image` / `image` / `image_url`）寫入記憶中進行多模態檢視——完全不需要額外掛載專用的視覺工具。此外，每輪觀測結果底部都會附上一行輕量計量表（Meter）：
   `[harness] turn <t> | context <c> tokens | total in <i> (cached <k>) out <o> | $<d> | <m> min elapsed`
   （Freehand 設定檔中也保留了改編自 `pi` 的可選自動壓縮功能，但預設為關閉。）

<figure class="mfig">
<img src="/images/freehand/freehand-loop-diagram.svg" alt="Freehand 執行迴圈示意圖：單一 bash 原語、transcript.json 原生記憶自我管理與每輪狀態計量表" width="960" height="400" loading="lazy" />
<figcaption>Freehand 極簡執行迴圈：模型透過單一 <code>bash(command, timeout_s?)</code> 原語與系統互動，可隨時讀寫原生的 <code>transcript.json</code> 進行上下文修剪或塞入截圖，並依據每輪計量表自我決策。</figcaption>
</figure>

想實際感受不同外殼設計在靜態前綴、工具呼叫次數與上下文成長上的差異，可以操作下方的互動式對比模擬器，切換檢視各項基準測試與典型案例的軌跡變化：

<div id="freehand-interactive-demo" data-locale="zh-hant"></div>
<script src="/js/freehand-demo.js" defer></script>

## 五大基準測試結果：11 組前沿設定全數稱王

研究團隊在橫跨系統安全、科學計算、研究工程、桌面 GUI 操作與企業工作流的 **5 個領域、共 191 輪評估**中對 Freehand 進行了全面檢驗（所有前沿模型皆開啟 `high` 推理強度）：

- **Terminal-Bench 4**（63 題，5 輪）：系統與資安任務
- **Terminal-Bench Science**（70 題，3 輪）：科學計算任務
- **Agents' Last Exam (ALE)**（105 題，3 輪）：研究與工程綜合題
- **OSWorld 2.1**（108 題，3 輪）：Ubuntu 桌面 GUI 任務（Freehand **僅使用 `bash`**，不接任何 GUI MCP 伺服器）
- **AutomationBench**（600 題，2 輪）：企業自動化工作流

### 整體前沿表現與五方同步鎖步驗證

在全部 **11 組前沿設定**（GPT-6-astra 與 Claude Opus 5.5 各自跑滿全部 5 項基準，加上 Gemini 4 Carbon 於 Terminal-Bench 4）中，Freehand **在每一組設定都同時拿下最高分與最低成本**：

- **對比第一方外殼（Codex、Claude Code、Gemini CLI）平均（11 組設定）**：
  - **準確率**：平均高出 **+5.1 pp**（單項最高差距達 OSWorld 2.1 GPT-6-astra 的 **+7.9 pp**、TB4 Gemini 4 Carbon 的 **+7.6 pp**，以及 TB4 Claude Opus 5.5 的 **+7.0 pp**）。
  - **單任務平均成本**：大幅下降 **49%**（`` `$3.73` `` 對比 `` `$7.34` ``；各設定降幅介於 `-30%` 至 `-74%`）。
- **10 組共通設定平均（GPT-6-astra 與 Claude Opus 5.5 跨 5 大基準）**：
  - **Freehand**：平均得分 **63.2%** ｜ 單任務成本 **`` `$3.23` ``** ｜ 標準化淨時間 **31.7 分鐘**
  - **Pi**：59.3% ｜ `` `$4.49` `` ｜ 36.5 分鐘
  - **第一方外殼（Codex / Claude Code）**：58.4% ｜ `` `$6.70` `` ｜ 33.0 分鐘
  - **DeepSeek Harness**：57.4% ｜ `` `$12.76` `` ｜ 35.1 分鐘
  - **OpenCode**：56.8% ｜ `` `$5.16` `` ｜ 32.0 分鐘
- **嚴格控制環境的五方同步鎖步驗證（44 個共通任務、440 次試驗，同主機／同 API／同時段）**：
  - **Freehand**：**6.25 分鐘**（1.00x），平均得分 **69.1%**
  - **Pi**：7.24 分鐘（**1.17x**），59.3%
  - **Codex / Claude Code**：7.18 分鐘（**1.22x**），59.3%
  - **DeepSeek Harness**：6.89 分鐘（**1.28x**），61.2%
  - **OpenCode**：8.70 分鐘（**1.62x**），68.6%
  - 換言之，其他競品外殼在相同硬體與網路條件下，執行時間比 Freehand 多花了 **17% 到 62%**。

### 各項基準與模型明細（論文 Table 2）

| 基準測試（任務數） | 模型 | Freehand（分數 / 成本 / 時間） | 第一方外殼（分數 / 成本 / 時間） |
|---|---|---:|---:|
| **Terminal-Bench 4** (63 題) | GPT-6-astra | **57.1%** · **`` `$3.12` ``** · 18.7m | Codex 54.6% · `` `$5.88` `` · 19.0m |
| | Claude Opus 5.5 | **61.9%** · **`` `$3.38` ``** · 39.3m | Claude Code 54.9% · `` `$4.91` `` · 43.6m |
| | Gemini 4 Carbon | **57.1%** · **`` `$8.76` ``** · 107.9m | Gemini CLI 49.5% · `` `$13.72` `` · 108.1m |
| **TB-Science** (70 題) | GPT-6-astra | **63.8%** · **`` `$7.71` ``** · 58.9m | Codex 58.1% · `` `$12.99` `` · 35.3m |
| | Claude Opus 5.5 | **55.2%** · **`` `$8.16` ``** · 129.7m | Claude Code 54.3% · `` `$12.86` `` · 132.9m |
| **Agents' Last Exam** (105 題) | GPT-6-astra | **67.5%** · **`` `$1.92` ``** · 14.3m | Codex 63.6% · `` `$4.45` `` · 13.4m |
| | Claude Opus 5.5 | **66.5%** · **`` `$1.16` ``** · 25.6m | Claude Code 62.2% · `` `$2.29` `` · 31.2m |
| **OSWorld 2.1** (108 題) | GPT-6-astra | **76.2%** · **`` `$3.96` ``** · 12.0m | Codex 68.3% · `` `$14.94` `` · 23.2m |
| | Claude Opus 5.5 | **80.1%** · **`` `$2.09` ``** · 15.5m | Claude Code 74.9% · `` `$7.49` `` · 28.2m |
| **AutomationBench** (600 題) | GPT-6-astra | **49.5%** · **`` `$0.56` ``** · 2.0m | Codex 44.8% · `` `$0.89` `` · 2.2m |
| | Claude Opus 5.5 | **54.4%** · **`` `$0.19` ``** · 0.9m | Claude Code 47.9% · `` `$0.27` `` · 1.0m |

## 反轉實驗與受控消融：拐杖何時變成牢籠？

為了驗證「拐杖反轉成牢籠」的假說，研究團隊在 **Terminal-Bench 4**（5 輪）上測試了三個較低階／輕量級模型，結果出現了完全相反的勝負關係：

- **GPT-6 Sol**：Codex **34.9%** 對比 Freehand 29.2%（**-5.7 pp**）
- **Claude Sonnet 5.5**：Claude Code **41.6%** 對比 Freehand 34.9%（**-6.7 pp**）
- **DeepSeek V4.1 Flash**：DeepSeek Harness **28.9%** 對比 Freehand 23.8%（**-5.1 pp**）

最耐人尋味的是：**完全同一個版本的 DeepSeek Harness（`0.2.2rc2`）**，在 DeepSeek V4.1 Flash 上能幫模型拉高 +5.1 pp；但一換到 GPT-6-astra 與 Claude Opus 5.5 身上，反而分別落後 Freehand 達 **-6.0 pp** 與 **-4.4 pp**。這證明了「最佳外殼並非固定不變」，而是高度取決於基座模型的能力邊界。

同時，團隊也在 GPT-6-astra 上做了三組單變量受控消融實驗（Controlled Ablations）：

- **移除上下文自我管理（`w/o Self-Management`，改用 90% 自動摘要壓縮）**：準確率幾乎沒變（ALE 為 67.7% vs. 67.5%；TB4 為 56.8% vs. 57.1%），但單任務成本明顯上升——ALE 增加 **+19%**（`` `$2.28` `` vs. `` `$1.92` ``），TB4 增加 **+7%**（`` `$3.35` `` vs. `` `$3.12` ``）。
- **將 Codex 的提示詞與專用工具塞回 Freehand 迴圈（`+Codex Prompt+Tools`）**：準確率立刻下跌，ALE 掉 **-3.8 pp**（67.5% -> 63.7%）且成本暴增 **+68%**（`` `$1.92` `` -> `` `$3.23` ``）；TB4 掉 **-2.5 pp**（57.1% -> 54.6%）且成本大漲 **+53%**（`` `$3.12` `` -> `` `$4.78` ``）。
- **對比固定 30 秒逾時的純 Bash 外殼（`mini-swe-agent` v2.4.6，含 6 步檢核清單與寫死的 30 秒逾時）**：在 TB4 上落後 Freehand **-3.5 pp**（53.7% vs. 57.1%），成本還高出 **+35%**（`` `$4.21` `` vs. `` `$3.12` ``），主因是 30 秒硬性截斷中斷了高達 **60%（38/63）** 的 TB4 任務。

## 四大真實案例拆解：極簡主義為何更聰明、更省錢？

論文透過四個具體執行軌跡，直觀揭示了複雜外殼究竟如何在真實任務中拖垮前沿模型：

### 案例一：GUI 批次操作（OSWorld 2.1 Task 065，火車訂票）

<figure class="mfig">
<img src="/images/freehand/case-gui.avif" alt="OSWorld 2.1 火車訂票任務軌跡對比：Codex 430 次呼叫花費 57.45 美元仍失敗，Freehand 139 次 bash 呼叫花費 9.95 美元成功" width="1200" height="270" loading="lazy" />
<figcaption>OSWorld 2.1 案例對比：Freehand 透過 <code>bash</code> 撰寫 Python／<code>pyautogui</code> 腳本批次執行 GUI 動作，取代了 Codex 繁瑣的 430 次零碎 GUI 工具呼叫。來源：<a href="https://microsoft.github.io/FreeHand/" target="_blank" rel="noopener noreferrer">Freehand Project Page</a></figcaption>
</figure>

面對桌面訂票任務，Codex 動用了 20 多個專用 GUI 工具，陷入「點擊或按鍵 -> 截圖 -> 檢視」的固定節拍（每 3 個動作就需要 9 次工具呼叫），總計執行 **430 次呼叫、耗時 76 分鐘、燒掉 5,070 萬 Token、花費 `` `$57.45` ``，最終依然失敗**。反觀 Freehand，模型直接在 `bash` 裡撰寫 Python 與 `pyautogui` 腳本批次操作（在 139 次呼叫內完成 316 個 GUI 動作，單次呼叫最多執行 14 個動作），並主動從 `transcript.json` 修剪舊截圖，最終僅用 **21 分鐘、286 萬 Token、`` `$9.95` ``** 順利完成訂票。

### 案例二：大型 PDF 解析（ALE `sec_10k_financial_parsing`）

<figure class="mfig">
<img src="/images/freehand/case-pdf.avif" alt="ALE 財報解析任務的上下文大小軌跡對比：OpenCode 讀入整份 78 頁 PDF 導致上下文暴增至 260K，Freehand 以 pdftotext 與 grep 維持 73K 峰值" width="1200" height="301" loading="lazy" />
<figcaption>Agents' Last Exam 案例對比：利用磁碟上的 <code>pdftotext</code> 與 <code>grep</code> 過濾轉換後的 PDF，避免在每一輪重複傳送 138K Token 的龐大載荷。來源：<a href="https://microsoft.github.io/FreeHand/" target="_blank" rel="noopener noreferrer">Freehand Project Page</a></figcaption>
</figure>

在「優先使用專用工具」的規則驅使下，OpenCode 在第 3 次呼叫時使用內建 `read` 工具直接把整份 78 頁的 SEC 10-K 財報 PDF 載入上下文（一口氣灌入 **+138K Token**），導致上下文膨脹至 260K，並在接下來每一輪重複重送這筆龐大資料（共 44 次呼叫、909 萬 Token、**`` `$13.09` ``**）。Freehand 則直接在硬碟上用 `pdftotext` 將 PDF 轉成純文字，再用 `grep` 精準擷取相關行數，上下文峰值僅 **73K**，以 27 次呼叫、116 萬 Token、**`` `$2.66` ``** 完成任務，且取得幾乎完全相同的評分（0.915 對比 0.914）。

### 案例三：硬編碼逾時引發的輪詢地獄（Terminal-Bench 4 `ctr-optimization`）

<figure class="mfig">
<img src="/images/freehand/case-timeout.avif" alt="Terminal-Bench 4 逾時處理對比：mini-swe-agent 30 秒截斷觸發 334 次 sleep 輪詢共 70.77 美元，Freehand 設定 24 分鐘逾時僅 42 次呼叫花費 2.28 美元" width="1200" height="211" loading="lazy" />
<figcaption>Terminal-Bench 4 案例對比：由模型自行設定 <code>timeout_s</code>，徹底消除了寫死 30 秒逾時所引發的 334 次無意義輪詢步驟。來源：<a href="https://microsoft.github.io/FreeHand/" target="_blank" rel="noopener noreferrer">Freehand Project Page</a></figcaption>
</figure>

在執行長時間最佳化運算時，`mini-swe-agent` 寫死的 30 秒逾時上限強迫模型把工作丟到背景，然後在 403 次呼叫裡反覆執行了 **334 次 `sleep 29s` 與進度檢查輪詢**，累計消耗 6,032 萬 Token、高達 **`` `$70.77` ``**。Freehand 則讓模型在單次呼叫中直接指定 24 分鐘的 `timeout_s`，最終僅用 42 次呼叫、72 萬 Token、**`` `$2.28` ``** 便完成任務。

### 案例四：超長提示詞誘發的誤拒（ALE `zdock`）

<figure class="mfig">
<img src="/images/freehand/case-refusal.avif" alt="ALE zdock 任務單變量消融：換入 Codex 3000 多字系統提示導致 10 次執行全部誤拒，Freehand 原生 200 字提示 10 次全數通過" width="1200" height="172" loading="lazy" />
<figcaption>Agents' Last Exam 受控提示詞消融實驗：僅僅把 Codex 的系統提示詞換進 Freehand，就會在無害的蛋白質對接評分任務上誘發第一輪誤拒。來源：<a href="https://microsoft.github.io/FreeHand/" target="_blank" rel="noopener noreferrer">Freehand Project Page</a></figcaption>
</figure>

最令人警醒的發現出現在生物資訊任務 `zdock`（對無害的蛋白質結構 PDB `1HVR` 進行對接姿態評分）。研究人員進行了嚴格的單變量消融：只把 Codex 長達 3,000 多字的系統提示詞（其中**完全沒有任何生物安全條款**）替換進 Freehand，結果模型在 **10 次測試中全數於第 1 輪觸發誤拒（False Refusal）**；而保留 Freehand 原本約 200 字提示詞的版本，則在 **10 次測試中全數於 5 次呼叫內通過**。這顯示過度冗長、充滿指令約束的前綴提示詞，可能會在邊界情境下干擾模型的安全判斷分布。

## 結語：把自主權還給模型，把邊界留給基礎設施

Freehand 的實證結果為 2026 年末的 AI Agent 工程指明了一條極具說服力的分水嶺：過去我們為了彌補弱模型而堆疊的複雜工作流提示、數十個專用工具與被動摘要閾值，在面對具備高階推理與自我管理能力的前沿模型時，正迅速轉變為昂貴且低效的「牢籠」。與其在外殼層不斷撰寫精巧的啟發式規則，不如做好容器沙盒、權限隔離與總預算護欄，然後把 Shell、原生記憶與計量表交給模型本身。對於正在開發自主系統與評估 Agent 框架的工程團隊而言，Freehand 無疑是驗證「少即是多（Less is More）」的最佳起點。

<p class="mfig-source-note"><span class="mfig-source-label">參考來源與官方連結彙整</span> <a href="https://arxiv.org/abs/2612.02442" target="_blank" rel="noopener noreferrer">Freehand: The Bitter Lesson Comes to Agent Harnesses (arXiv Abstract)</a> · <a href="https://arxiv.org/html/2612.02442v1" target="_blank" rel="noopener noreferrer">arXiv HTML Full Text</a> · <a href="https://arxiv.org/pdf/2612.02442" target="_blank" rel="noopener noreferrer">arXiv PDF</a> · <a href="https://github.com/microsoft/FreeHand" target="_blank" rel="noopener noreferrer">microsoft/FreeHand (GitHub)</a> · <a href="https://microsoft.github.io/FreeHand/" target="_blank" rel="noopener noreferrer">Freehand Project Page</a> · <a href="https://pypi.org/project/freehand-ai/" target="_blank" rel="noopener noreferrer">freehand-ai (PyPI)</a> · <a href="https://microsoft.github.io/SkillOpt/agentopt/" target="_blank" rel="noopener noreferrer">Microsoft Research AgentOpt Series</a> · <a href="http://www.incompleteideas.net/IncIdeas/BitterLesson.html" target="_blank" rel="noopener noreferrer">Rich Sutton: The Bitter Lesson (2019)</a></p>
