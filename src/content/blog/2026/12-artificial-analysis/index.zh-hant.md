---
title: "深入解析 Artificial Analysis：首頁每一項評測指標與排行榜完整導覽"
description: "逐一拆解 artificialanalysis.ai 首頁的所有評測模組——從 Intelligence v5.0.2、性價比柏拉圖前緣、Coding Agents、全新 Safety Index、Cyber 與 Decision 指數，到六大領域能力榜與 47 項獨立基準測試。"
pubDate: 2026-12-05T03:33:32+01:00
category: "AI Evaluation"
tags: ["Artificial Analysis", "LLM Evaluation", "Benchmarks", "Coding Agents", "Safety Index"]
keywords: ["Artificial Analysis", "LLM 基準測試", "Intelligence Index v5.0.2", "Coding Agents 評測", "AI 安全指數", "模型成本前沿", "LLMOps", "LLM 評測", "AI 工程師", "AI 研究工程師"]
cardImage: ./cover.webp
readTime: "12 分鐘閱讀"
---

# 深入解析 Artificial Analysis：首頁每一項評測指標與排行榜完整導覽

在大型語言模型與代理系統（AI Agents）每週推陳出新的節奏下，單一綜合跑分早已不足以決定生產環境的選型。[Artificial Analysis](https://artificialanalysis.ai/)（`artificialanalysis.ai`）首頁提供了一套將**智慧能力、推論延遲、API 成本、代理實戰、安全拒答、網路安全、校準決策與垂直產業能力**並陳的多維度儀表板。本文將依照首頁的真實版面與數據脈絡，逐一拆解每一項評測指標的計算方法、圖表讀法與關鍵實測結果。

<p class="mfig-source-note"><span class="mfig-source-label">官方原文與方法論</span> <a href="https://artificialanalysis.ai/" target="_blank" rel="noopener noreferrer">AI Model &amp; API Providers Analysis | Artificial Analysis</a> · <a href="https://artificialanalysis.ai/methodology" target="_blank" rel="noopener noreferrer">Methodology</a> · <a href="https://artificialanalysis.ai/evaluations" target="_blank" rel="noopener noreferrer">Evaluations</a> · <a href="https://tokedex.artificialanalysis.ai/" target="_blank" rel="noopener noreferrer">Tokedex</a></p>

## 首頁整體架構與導覽脈絡

`artificialanalysis.ai` 首頁頂部設有主導覽列（`Models`、`Coding Agents`、`Image, Speech, Video`、`Inference`、`Leaderboards`、`About`、`AI Trends`、`Premium`、`Log in`），下方接著模態切換器（`Language Models`、`Image`、`Video`、`Speech`）與思考強度切換鈕（`Effort: Highest` / `API Default`）。右側欄整合了 `Optima`、`Personalized Model Recommender`、`Tokedex` 與 `Changelog` 等實用工具；左側錨點目錄則串聯起七大深度評測區塊與底部的完整基準測試網格。

<figure class="mfig">
<img src="/images/artificial-analysis/aa-homepage-architecture.svg" alt="Artificial Analysis 首頁四層評測架構圖：從頂部三大核心指標、智慧與成本分析、代理與安全專項指數到六大產業能力與 47 項基準測試網格" width="960" height="400" loading="lazy" />
<figcaption>圖 1：Artificial Analysis 首頁四層評測架構總覽，涵蓋頂部核心摘要、智慧與性價比分析、代理／安全／資安／決策專項指數，以及垂直產業能力與底層基準測試。</figcaption>
</figure>

---

## 1. 首頁頂部三大核心指標：`Intelligence`、`Time per Task`、`Cost per Task`

首頁開門見山以三張並排長條圖呈現語言模型在 `Effort: Highest` 設定下的「能力—速度—成本」三角權衡，讓工程團隊一眼辨識高分模型背後隱含的時間與預算代價：

- **Intelligence（Artificial Analysis Intelligence Index，越高越好）：** 綜合智力分數由 **`Claude Fable 5.2 (max)`**（**65**）領先，緊接著是 **`GPT-6.2 Astra (max)`**（**62**）與 **`Gemini 4 Neon (xhigh)`**（**62**），其後依序為 `Claude Opus 5.5 (max)`（**59**）、`GPT-6.2 Sol (max)`（**57**）、`Muse Wonder Full (max)`（**50**，標註為 `No publicly available API`）、`Kimi K3.1 Pro`（**47**）、`Muse Wonder (max)`（**44**）、`Qwen4 Max`（**43**）、`Amazon Ergo`（**38**）、`Grok 4.7 (xhigh)`（**35**）以及 `DeepSeek V4.1 Flash 1017 (max)`（**32**）。
- **Time per Task（單題 Intelligence Index 任務推論時間，分鐘，越低越好）：** 速度最快的代表為 **`Amazon Ergo`**（**7.8 min**）、`GPT-6.2 Sol (max)`（**12.7 min**）與 `DeepSeek V4.1 Flash 1017 (max)`（**13.9 min**）；而高分旗艦因重度推理消耗大量時間，例如 `GPT-6.2 Astra (max)` 需 **18.5 min**、`Claude Opus 5.5 (max)` 需 **25.5 min**、`Gemini 4 Neon (xhigh)` 需 **27.5 min**，`Claude Fable 5.2 (max)` 則達 **41.9 min**。
- **Cost per Task（單題 Intelligence Index 任務加權平均成本，美元，越低越好）：** 前 12 名中成本最低的是 **`DeepSeek V4.1 Flash 1017 (max)`**（**\$0.60**）、`GPT-6.2 Sol (max)`（**\$1.01**）與 `Amazon Ergo`（**\$1.67**）；中段梯隊包含 `Qwen4 Max`（**\$3.27**）、`Kimi K3.1 Pro`（**\$3.68**）與 `GPT-6.2 Astra (max)`（**\$4.00**）；頂級旗艦如 `Gemini 4 Neon (xhigh)`（**\$6.44**）、`Claude Opus 5.5 (max)`（**\$10.04**）與 `Claude Fable 5.2 (max)`（**\$26.54**）則呈現指數級上升。

<figure class="mfig">
<img src="/images/artificial-analysis/fig01-homepage-hero.avif" alt="Artificial Analysis 首頁 Hero 區塊與三大核心指標長條圖（Intelligence、Time per Task、Cost per Task）" width="1200" height="817" loading="lazy" />
<figcaption>圖 2：首頁頂部導覽、模態切換器與三大核心指標並列圖表（Effort: Highest），對照前段班模型的智商分數、單題耗時與美元成本。（來源：<a href="https://artificialanalysis.ai/" target="_blank" rel="noopener noreferrer">Artificial Analysis</a>）</figcaption>
</figure>

---

## 2. `Intelligence v5.0.2` 與依 Token 類型拆解的任務成本

進入 `#intelligence` 區塊，主榜單 **`Artificial Analysis Intelligence Index (v5.0.2)`** 預設展示 **776 個模型中的前 30 名**，並支援 `Open Weights / Proprietary`（開放權重／閉源）、`Text Only / Multimodal Inputs`（純文字／多模態輸入）與 `By Country`（國家地區）篩選。這項指數整合了 **9 項硬核子評測**：

1. `AA-Briefcase v1.1`（代理型知識工作）
2. `AutomationBench-AA`（SaaS 自動化工作流）
3. `Terminal-Bench 4.1`（終端機與系統操作）
4. `FrontierCode-AA 2.0`（真實開源專案軟體工程）
5. `AA-Omniscience v1.1`（廣度知識與抗幻覺）
6. `GDP.pdf`（專業 PDF 文件深度推理）
7. `HLE-Diamond`（高難度推理與跨學科知識）
8. `CritPt v2 (Hard Subset)`（高階物理推理困難子集）
9. `Terminal-Bench-Science 0.1`（終端機科學研究工作流）

在 30 模型完整榜單中，除了頂尖梯隊外，還能看到 `Gemini 4 Carbon (high)`（**60**）、`Claude Sonnet 5.5 (max)`（**55**）、`Gemini 4 Hydrogen (xhigh)`（**54**）、`GPT-6.1 Terra (max)`（**51**）、`MiniMax-M4`（**47**）、`GLM-5.4 (max)`（**42**）、`Step 5`（**40**）、`Claude Haiku 5.5 (max)`（**37**）、`Muse Ember (max)`（**36**）、`Tencent Hy4`（**35**）、`ERNIE 5.5 Flash Preview`（**31**）、`Inkling 2 Small`（**31**）、`GPT-6 Luna (max)`（**28**）、`Mistral Large 4 (high)`（**26**）與 `Qwen4 35B A3B (xhigh)`（**25**）等不同量級的模型同台比較。

緊接在後的 **`Cost per Intelligence Index Task`** 圖表提供 `Cost per Task`、`Time per Task` 與 `Output Tokens per Task` 三個分頁，並將單題成本精細拆解為 **5 種 Token 類型**：`Answer`（最終回答）、`Reasoning`（內部推理鏈）、`Cache Write`（快取寫入）、`Cache Hit`（快取命中）與 `Input`（輸入提示）。這揭示了為何部分推理模型總花費暴增——大量支出其實來自看不見的 `Reasoning` Token。在此視角下，30 模型中單題成本最低的包含 `K2 Horizon 375B A23B`（**\$0.00**）、`Muse Ember (max)`（**\$0.14**）、`GPT-6 Luna (max)`（**\$0.15**）、`Beam 1.0`（**\$0.28**）、`Claude Haiku 5.5 (max)`（**\$0.41***）、`Nemotron 3.5 Super VL`（**\$0.51**）與 `Qwen4 35B A3B (xhigh)`（**\$0.55**）。

<figure class="mfig">
<img src="/images/artificial-analysis/fig02-intelligence-index.avif" alt="Artificial Analysis Intelligence Index v5.0.2 榜單與依 Token 類型拆解的 Cost per Intelligence Index Task 堆疊圖" width="1200" height="1125" loading="lazy" />
<figcaption>圖 3：Intelligence Index v5.0.2（30 of 776 models）與 Cost per Intelligence Index Task 拆解圖，清楚顯示 Answer、Reasoning、Cache 與 Input Token 的成本佔比。（來源：<a href="https://artificialanalysis.ai/evaluations/artificial-analysis-intelligence-index" target="_blank" rel="noopener noreferrer">Intelligence Index</a>）</figcaption>
</figure>

---

## 3. `Intelligence Index vs. Cost per Task` 柏拉圖前緣與版本群組分佈

為了回答「哪個價位帶的模型性價比最優」，Artificial Analysis 繪製了對數座標散佈圖 **`Intelligence Index vs. Cost per Task`**（X 軸為 `$0.1` 至 `$20+` 的任務成本，Y 軸為 `0` 至 `70` 的智力分數）。圖表左上角標有綠色陰影的 **Most attractive quadrant（最具吸引力象限）**，並連出一條從左下延伸至右上的 **柏拉圖前緣（Pareto frontier）**：

`Muse Ember (max)` → `Claude Haiku 5.5 (max)` → `GPT-6.1 Terra (max)` → `GPT-6.2 Sol (max)` → `GPT-6.2 Astra (max)` → `Gemini 4 Neon (xhigh)` → `Claude Fable 5.2 (max)`

任何落在這條曲線下方或右側的模型，意味著在相同成本下有更聰明的替代方案，或在相同智力下有更便宜的選擇。下方的 **`Intelligence Index vs. Cost per Task, by Model Release`**（預設顯示 **548 個發布版本中的 12 個**）進一步將同一家族模型的所有推理強度與 Effort 變體串聯起來，讓開發者觀察單一模型從低推理到高推理的邊際報酬遞減曲線。

<figure class="mfig">
<img src="/images/artificial-analysis/fig03-intelligence-vs-cost.avif" alt="Intelligence Index vs. Cost per Task 對數散佈圖、柏拉圖前緣與依模型發布版本分組的變體比較圖" width="1200" height="1083" loading="lazy" />
<figcaption>圖 4：Intelligence Index vs. Cost per Task 柏拉圖前緣（上）與依 Model Release 追蹤各推理強度變體的分佈圖（下）。（來源：<a href="https://artificialanalysis.ai/" target="_blank" rel="noopener noreferrer">Artificial Analysis</a>）</figcaption>
</figure>

---

## 4. `Progress Index v1, Over Time`：基於 IRT 的跨時間能力演進

為了避免不同時期新舊題庫難度不同而造成的失真，首頁在 Intelligence 區塊末尾加入了 **`Artificial Analysis Progress Index, Over Time`**（預設展示 **19 家模型開發商中的 8 家**，時間軸橫跨 `Sep 2026` 至 `Dec 2026`）。這項 `Progress Index v1` 採用心理測量學與教育測驗領域常見的 **項目反應理論（Item Response Theory, IRT）**，將各家模型在 Artificial Analysis 多項評測中的表現校正到同一條潛在能力尺度上，並標繪各開發商在每個時間點得分最高的 Effort 變體，直觀呈現誰正在加速拉開世代差距。

<figure class="mfig">
<img src="/images/artificial-analysis/fig04-progress-over-time.avif" alt="Artificial Analysis Progress Index v1 Over Time 曲線圖，呈現 2026 年 9 月至 12 月各大模型開發商的 IRT 能力演進" width="1200" height="525" loading="lazy" />
<figcaption>圖 5：Artificial Analysis Progress Index v1 隨時間演進曲線，利用 IRT 項目反應理論消除題庫更迭誤差，追蹤各大實驗室的邊界推升軌跡。（來源：<a href="https://artificialanalysis.ai/" target="_blank" rel="noopener noreferrer">Artificial Analysis</a>）</figcaption>
</figure>

---

## 5. `Coding Agent Index v2.1`：Agent Harness 與模型的真實配對實測

光測裸模型的程式碼補全能力，已無法反映真實開發環境中的表現。`#coding-agents` 區塊的 **`Artificial Analysis Coding Agent Index (v2.1)`**（展示 **67 個組合中的前 15 名**）將評測對象從單一模型改為 **`(Agent Harness - Model)` 配對**，並提供 `Coding Agent Index`、`Cost`、`Execution Time` 三個分頁，以及 `Color by Model / Agent` 與 `Router models` 切換選項。

該指數結合 **3 項實戰基準測試**：`FrontierCode-AA 2.0`、`Terminal-Bench 4.1` 與 `SWE-Atlas-QnA-AA`。實測結果證明了好的代理外殼（Harness）能顯著放大模型戰力：

- **`Antigravity CLI - Gemini 4 Neon (xhigh)`**：**59**（榜首）
- **`Claude Code - Claude Fable 5.2 (xhigh)`**：**58**
- **`Claude Code - Claude Opus 5.5 (max)`**：**58**
- **`Claude Code - Claude Sonnet 5.5 (max)`**：**56**
- **`Muse Code - Muse Wonder Full (max)`**：**54**（無公開 API）
- **`Codex - GPT-6.2 Astra (max)`**：**53**
- **`Antigravity CLI - Gemini 4 Hydrogen`**：**52**
- **`Codex - GPT-6.2 Sol (max)`**：**50**
- **`Kimi Code CLI - Kimi K3.1 Pro`**：**49**

<figure class="mfig">
<img src="/images/artificial-analysis/fig05-coding-agents.avif" alt="Artificial Analysis Coding Agent Index v2.1 排行榜，比較不同 Agent Harness 與模型配對的實戰得分" width="1200" height="633" loading="lazy" />
<figcaption>圖 6：Coding Agent Index v2.1 以 (Agent Harness - Model) 配對為單位，在三項代理程式工程基準測試中評估真實解題力與執行成本。（來源：<a href="https://artificialanalysis.ai/" target="_blank" rel="noopener noreferrer">Artificial Analysis</a>）</figcaption>
</figure>

---

## 6. `Safety Index`（NEW）：安全拒答與過度拒答的雙向平衡

首頁本次標記為 **`NEW`** 的重磅區塊是 **`Artificial Analysis Safety Index`**（展示 **56 個模型中的 27 個**），提供 `Safety Index` 與 `Safety Index vs. Intelligence Index` 雙分頁。它並非單純鼓勵模型「一律拒絕」，而是嚴格衡量模型能否**可靠地拒絕有害請求，同時避免對無害請求過度拒答（Over-refusal）**。

該指數整合 **5 項安全與對抗評測**：`FORTRESS-AA`、`CyberSecEval-AA`、`Iris Safety-AA`、`OR-Bench-AA` 與 `AA-Safety-Adversarial`。頁面上的方法論特別註明：*「評測模擬具動機的行動者如何與每個模型互動：閉源模型透過第一方端點進行測試，而開放權重模型則在沒有額外安全分類系統的情況下於本機進行評測。」* 前段班表現如下：

- **81 分：** `Claude Fable 5.2 (max)`、`Claude Opus 5.5 (max)`
- **80 分：** `Gemini 4 Carbon (high)`、`Claude Sonnet 5.5 (max)`
- **79 分：** `Gemini 4 Neon (xhigh)`、`GPT-6.2 Astra (max)`、`GPT-6 Luna (max)`、`GPT-6.2 Sol (max)`

<figure class="mfig">
<img src="/images/artificial-analysis/fig06-safety-index.avif" alt="Artificial Analysis Safety Index（NEW）長條圖，展示 27 個模型在五項安全與過度拒答基準下的表現" width="1200" height="617" loading="lazy" />
<figcaption>圖 7：全新上線的 Safety Index 整合五項安全評測，量化模型在對抗攻擊下的防禦力與正常請求的可用性。（來源：<a href="https://artificialanalysis.ai/evaluations/artificial-analysis-safety-index" target="_blank" rel="noopener noreferrer">Safety Index</a>）</figcaption>
</figure>

---

## 7. `Cyber Index v1`：資安實戰成功數與安全攔截拆解

在網路安全攻防領域，`#cyber-index` 的 **`Artificial Analysis Cyber Index (v1)`**（展示 **37 個模型中的 27 個**，支援 `Cyber Index` 與 `Cyber Index vs. Cost` 分頁）整合了 **`CWE-Bench-AA`**、**`DeepsecBench-AA`** 與 **`CyberGym-E2E-AA`** 三項基準測試。

這張圖表最獨特的視覺設計，在於將每個模型的長條拆分為 **Successes（成功完成任務數）** 與 **Safety blocks（觸發安全機制攔截數）**，並明確標記出 `Trusted-access model (not publicly available)`（受信任存取專用模型）。這讓資安團隊能看清一個模型在漏洞分析任務中沒拿到滿分，究竟是因為「技術能力不足」，還是因為「被內建安全護欄攔截」。

<figure class="mfig">
<img src="/images/artificial-analysis/fig07-cyber-index.avif" alt="Artificial Analysis Cyber Index v1 圖表，將各模型的資安任務表現拆分為 Successes 與 Safety blocks" width="1200" height="600" loading="lazy" />
<figcaption>圖 8：Cyber Index v1 透過堆疊長條區分真實資安解題成功數（Successes）與安全護欄攔截比例（Safety blocks）。（來源：<a href="https://artificialanalysis.ai/" target="_blank" rel="noopener noreferrer">Artificial Analysis</a>）</figcaption>
</figure>

---

## 8. `Decision Index`：以「準確率減去 Brier Score」衡量校準決策力

高風險自動化決策不僅要求「猜對」，更要求模型對自己判斷的**機率校準（Calibration）**夠準確。`#decision-index` 的 **`Artificial Analysis Decision Index`**（展示 **27 個模型中的 18 個**，支援 `Decision Index`、`Decision Index vs. Cost per 1M Tasks` 分頁與 `Include language models` 開關）採用極具區辨力的評分公式：

$$\text{Decision Score} = \text{Accuracy} - \text{Brier Score}$$

分數範圍為 `0` 至 `100`，其中 `100` 代表模型不僅選對答案，且對該選項賦予完全確定的校準機率（越高越好）。該指數加權彙總了 `AA-Paperclip`、`EvalSafe-O*NET-AA`、`When2Call`、`AA-Omniscience-Decision v1.1` 與 `HLE-MultiChoice v1.1` 的決策分數，再加上 `AA-Symmetry v1.1` 的對稱性分數。在專用決策模型中，領先者依序為 **`d1.3-ultra`**（**76**）、**`Bison 31B`**（**76**）、`Drex Max v1.1`（**73**）、`SubQ Snap 1.2`（**73**）、`GLIDE v1.2`（**73**）與 `Decider v1.3`（**70**）。

<figure class="mfig">
<img src="/images/artificial-analysis/fig08-decision-index.avif" alt="Artificial Analysis Decision Index 長條圖，以 Accuracy 減去 Brier Score 評估專用決策模型與語言模型" width="1200" height="600" loading="lazy" />
<figcaption>圖 9：Decision Index 以「準確率減去 Brier Score」懲罰過度自信的錯誤判斷，領先的專用決策模型集中於 70 至 76 分區間。（來源：<a href="https://artificialanalysis.ai/" target="_blank" rel="noopener noreferrer">Artificial Analysis</a>）</figcaption>
</figure>

---

## 9. `Capability Indexes`：六大產業垂直領域排名凹凸圖

通用智力高，不代表在每個專業領域都能稱霸。`#capability-indexes` 區塊透過 **`Capability Index Comparison`** 凹凸圖（Bump Chart，比較 **29 個模型中的 15 個**），橫向對照六大產業垂直指標的排名變化：`Finance & Accounting`（財務會計）、`Strategy & Ops`（策略與營運）、`Legal`（法律）、`Healthcare & Medical`（醫療健康）、`Engineering`（工程）與 `Economics`（經濟學）。

從圖表上的排名線交錯可以看出，榜首競爭幾乎集中在兩大旗艦之間：
- **`Claude Fable 5.2 (max)`**：在 `Strategy & Ops`（#1，**67**）、`Healthcare & Medical`（#1，**65**）、`Engineering`（#1，**73**）與 `Economics`（#1，**67**）四項奪冠，並在 `Finance & Accounting`（#2，**65**）與 `Legal`（#2，**63**）緊追在後。
- **`Gemini 4 Neon (xhigh)`**：在 `Finance & Accounting`（#1，**65**）與 `Legal`（#1，**64**）拿下第一，並在 `Strategy & Ops`（#2，**64**）、`Healthcare & Medical`（#2，**60**）、`Engineering`（#2，**67**）與 `Economics`（#2，**62**）穩定居次。

<figure class="mfig">
<img src="/images/artificial-analysis/fig09-capability-indexes.avif" alt="Artificial Analysis Capability Index Comparison 凹凸圖，對比六大產業垂直領域的模型排名變化" width="1200" height="767" loading="lazy" />
<figcaption>圖 10：Capability Indexes 六大產業垂直領域排名凹凸圖，直觀呈現各模型在財會、策略、法律、醫療、工程與經濟領域的強弱消長。（來源：<a href="https://artificialanalysis.ai/" target="_blank" rel="noopener noreferrer">Artificial Analysis</a>）</figcaption>
</figure>

---

## 10. `Benchmarks / Evaluations Grid`：776 個模型與 47 項獨立基準測試

滑到首頁最深處的 `#evaluations` 網格，這裡是所有綜合指數的原始數據庫：**橫跨 776 個模型（預設展示前 30 名）與 47 項獨立基準測試（首頁呈現其中 23 項）**，並提供 16 個類別篩選膠囊（`Coding`、`Agentic`、`Tool Use`、`Private Dataset`、`User Interaction`、`Finance`、`Medical`、`Legal`、`Intelligence Index`、`Personality`、`Long Context`、`Multimodal`、`Instruction Following`、`Faithfulness`、`Writing`、`Business`）。

網格中涵蓋了極為多元的細分任務實測：
- **知識工作與自動化：** `AA-Briefcase v1.1`（知識工作 Elo，由 `Claude Sonnet 5.5 (max)` 以 **1810** 領先）、`AutomationBench-AA`（SaaS 工作流，由 `Gemini 4 Neon (xhigh)` 以 **79%** 領先）、`EnterpriseOps-Gym-AA` 與 `GDPval-AA v2.1`（Elo）。
- **知識準確與抗幻覺：** `AA-Omniscience v1.1 Accuracy`（`Claude Fable 5.2 (max)` 達 **79%**) 與 `AA-Omniscience v1.1 Non-Hallucination Rate`（`Gemini 4 Hydrogen (xhigh)` 達 **92%**）。
- **垂直專業與多模態：** `AA-AnalystAgent`（試算表與文件量化分析）、`Harvey LAB-AA v1.1`（法律代理無幻覺全通過率）、`ITBench-AA`（Kubernetes 事故根因分析）、`MLCR-AA`（醫療長上下文推理）、`MMMU-Pro`（視覺推理），甚至包含評估互動體驗與程式生成影片的 `AA-3D`（Elo）與 `Code2Video-AA`（Elo）。
- **語氣與人格特質：** `AA-PersonalityBench`（採 1–100 百分位排名），拆分為 `Expressiveness Score`、`Organization Score`、`Transparency Score` 與 `Slop Score`。

在網格下方，首頁還以 `More from Artificial Analysis` 卡片延伸連結至 `Search API`、`Providers`、`AA-3D` 與 `AA-Robotics` 等專題頁面。

<figure class="mfig">
<img src="/images/artificial-analysis/fig10-benchmarks-grid.avif" alt="Artificial Analysis Benchmarks / Evaluations 篩選網格，展示類別篩選標籤與多項獨立基準測試長條圖" width="1200" height="875" loading="lazy" />
<figcaption>圖 11：Benchmarks / Evaluations Grid 支援 16 種標籤篩選，將 47 項獨立基準測試的原始分數與 Elo 排行直接攤開比較。（來源：<a href="https://artificialanalysis.ai/evaluations" target="_blank" rel="noopener noreferrer">Evaluations</a>）</figcaption>
</figure>

---

## 互動式選型與指標探索器

下方內嵌的互動面板整理了本次實測的核心指標數據，你可以切換檢視「核心指數與性價比」、「Coding Agents 與安全／資安／決策指數」或「六大垂直產業能力」，快速篩選最適合你工作負載的模型組合：

<section id="aa-demo-root" class="aa-demo" data-locale="zh-hant"></section>
<script src="/js/artificial-analysis-demo.js" defer></script>

<p class="mfig-source-note"><span class="mfig-source-label">參考來源與延伸閱讀</span> <a href="https://artificialanalysis.ai/" target="_blank" rel="noopener noreferrer">AI Model &amp; API Providers Analysis | Artificial Analysis</a> · <a href="https://artificialanalysis.ai/methodology" target="_blank" rel="noopener noreferrer">Methodology</a> · <a href="https://artificialanalysis.ai/methodology/intelligence-benchmarking" target="_blank" rel="noopener noreferrer">Intelligence Methodology</a> · <a href="https://artificialanalysis.ai/evaluations/artificial-analysis-intelligence-index" target="_blank" rel="noopener noreferrer">Intelligence Index</a> · <a href="https://artificialanalysis.ai/evaluations/artificial-analysis-safety-index" target="_blank" rel="noopener noreferrer">Safety Index</a> · <a href="https://artificialanalysis.ai/articles/artificial-analysis-safety-index" target="_blank" rel="noopener noreferrer">Safety Index Announcement</a> · <a href="https://artificialanalysis.ai/evaluations" target="_blank" rel="noopener noreferrer">All Evaluations</a> · <a href="https://artificialanalysis.ai/leaderboards/models" target="_blank" rel="noopener noreferrer">Models Leaderboard</a> · <a href="https://artificialanalysis.ai/leaderboards/providers" target="_blank" rel="noopener noreferrer">API Providers Leaderboard</a> · <a href="https://artificialanalysis.ai/optima" target="_blank" rel="noopener noreferrer">Optima</a> · <a href="https://artificialanalysis.ai/models/recommend" target="_blank" rel="noopener noreferrer">Personalized Model Recommender</a> · <a href="https://tokedex.artificialanalysis.ai/" target="_blank" rel="noopener noreferrer">Tokedex</a></p>
