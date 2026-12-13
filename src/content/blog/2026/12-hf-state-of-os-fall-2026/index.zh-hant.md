---
title: "2026 秋季開源 AI 生態全景解析：Hugging Face《State of Open Source: Fall 2026》深度導讀"
description: "Hugging Face 2026 秋季開源生態報告完整解讀：Hub 突破 300 萬模型、100 萬資料集與 150 萬 Spaces；開源模型以約十分之一成本緊追閉源前沿僅 2–5 個月；Coding Agents 貢獻七分之一新儲存庫、主權 AI 與機器人資料集 15 倍暴增，完整收錄官方 34 張圖表與一手數據。"
pubDate: 2026-12-02T16:24:41+01:00
category: "AI"
tags: ["Hugging Face", "開源 AI", "生態報告", "機器人", "AI 評測", "主權 AI"]
keywords: ["Hugging Face", "State of Open Source 2026", "開源 AI 生態", "主權 AI", "Coding Agents", "機器人資料集", "AI 評測", "LLMOps", "AI 工程師", "機器學習工程師"]
featured: false
author: "Alex.Hsiao"
readTime: "18 min read"
cardImage: "./cover.webp"
cardImageAlt: "Hugging Face 2026 秋季開源生態報告官方封面：戴毛帽的吉祥物與分析儀表板"
---

# 2026 秋季開源 AI 生態全景解析：Hugging Face《State of Open Source: Fall 2026》深度導讀

<p class="mfig-source-note"><span class="mfig-source-label">官方原文</span> <a href="https://huggingface.co/blog/huggingface/state-of-os-hf-fall-2026" target="_blank" rel="noopener noreferrer">State of Open Source on Hugging Face: Fall 2026</a>（2026 年 11 月 30 日發表 · 作者：Ian Reynolds、Avijit Ghosh、Brigitte Tousignant、Adina Yakefu、Irene Solaiman）</p>

<section class="mfig-lead">
  <div class="mfig-lead-head">
    <span class="card-tag">HF ECOSYSTEM // FALL 2026</span>
    <p class="mfig-lead-kicker">開源與閉源的差距已縮短至 2–5 個月，成本卻僅約十分之一。</p>
    <h3 class="mfig-lead-title">從模型、資料集到 Agent 與機器人，開源 AI 正以史無前例的速度重塑全球技術版圖。</h3>
    <p class="mfig-lead-sub">Hugging Face 2026 秋季報告追蹤了平台內外超過 300 萬個模型與 110 萬個資料集，揭示四股改寫生態的關鍵浪潮。</p>
  </div>
  <div class="mfig-lead-grid">
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg></div>
      <div class="mfig-tag">01 / 前沿追趕與性價比</div>
      <h4>2–5 個月時差、1/10 成本</h4>
      <p>在程式設計與 Agent 工具使用上，<code>GLM-5.3</code>、<code>Kimi K3</code> 等開源模型已逼近閉源前沿，輸出成本僅約十分之一。</p>
      <div class="mfig-meta">3M+ MODELS · 2–5 MO GAP · 1/10 COST</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="2"/><path d="M9 9h6v6H9z"/><path d="M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3"/></svg></div>
      <div class="mfig-tag">02 / AGENT 原生協作</div>
      <h4>1/7 新儲存庫由 Agent 建立</h4>
      <p>Coding Agents 已成為 Hub 的一級使用者，透過 MCP 與 Skills 自動尋找資源、訓練模型並部署 Spaces。</p>
      <div class="mfig-meta">MCP · SKILLS · 6,500 SPACES/MO</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg></div>
      <div class="mfig-tag">03 / 主權、科學與機器人</div>
      <h4>資料集與評測 15 倍爆發</h4>
      <p>機器人與評測資料集年增 15 倍，韓國、瑞士 Apertus 與歐盟 EUROPA 將開源視為數位主權的預設基礎。</p>
      <div class="mfig-meta">ROBOTICS 15X · SOVEREIGN · EVALS</div>
    </div>
  </div>
</section>

2026 年的開源 AI 生態演進速度之快，讓 Hugging Face 不得不提高《State of Open Source》系列報告的發布頻率。繼 [2025 生態總覽](https://huggingface.co/blog/evijit/hf-hub-ecosystem-overview)、[2026 春季報告](https://huggingface.co/blog/huggingface/state-of-os-hf-spring-2026) 與 [2026 夏季報告](https://huggingface.co/blog/state-of-open-models-summer-2026) 之後，Hugging Face 團隊於 2026 年 11 月 30 日正式發表秋季報告，全面檢視自今年夏季以來的最新變化——涵蓋平台內的開發者活動數據，以及學術論文、跨平台流量等外部指標。

開源模型的採用速度正不斷刷新紀錄：Qwen 團隊的 [`Qwen3.8-27B`](https://huggingface.co/Qwen/Qwen3.8-27B) 在釋出首月即獲得超過 13,000 個 Hugging Face Likes（創下史上最快獲得社群關注的模型紀錄），並在三個月內突破 18,000 個 Likes（逼近 19,000）。目前最受歡迎的開源模型大多來自中國實驗室（Qwen、Kimi、DeepSeek），而整體開源陣營落後閉源前沿的時間已縮短至僅數個月，成本卻大約只有十分之一。

與此同時，歐美開源陣營在今秋也迎來一波強勢反彈：Thinking Machines、Mistral、Meta、NVIDIA 與 Reflection 接連推出備受社群青睞的新作；「數位主權」與「開源」成為各國政府的預設搭檔，法國 Mistral、瑞士 Apertus 以及南韓國家隊代表作紛紛落地；而開源浪潮也已跨越聊天機器人的邊界——Hugging Face 上的機器人資料集與評測資料集雙雙在一年內成長了 **15 倍**。

---

## 1. 開源生態的爆發式成長（Open Source Growth）

Hugging Face Hub 上的社群與儲存庫正以史上最快的速度擴張。截至目前，Hub 已託管超過 **300 萬個公開模型**、**100 萬個資料集** 以及 **150 萬個 Spaces**；光是今年前十個月，平台上的新增儲存庫預估就高達約 **200 萬個**。

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-01.avif" alt="Hugging Face Hub 公開模型、資料集與 Spaces 累積數量成長趨勢圖" width="1400" height="816" loading="lazy" /><figcaption>圖 1：Hugging Face Hub 公開儲存庫（模型、資料集、Spaces）累積規模成長趨勢。（來源：Hugging Face）</figcaption></figure>
<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-02.avif" alt="2026 年各類型儲存庫每月新增數量與成長率統計" width="1400" height="816" loading="lazy" /><figcaption>圖 2：2026 年 Hub 平台儲存庫新增速率持續攀升，十個月內新增約 200 萬個儲存庫。（來源：Hugging Face）</figcaption></figure>
<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-03.avif" alt="Hugging Face 社群活躍度與整體生態成長對比圖" width="1400" height="816" loading="lazy" /><figcaption>圖 3：模型、資料集與 Spaces 三大核心資產在 2026 年呈現全面加速擴張。（來源：Hugging Face）</figcaption></figure>

### 開源模型距離前沿還有多遠？

在程式設計（Coding）與工具呼叫（Tool Use）領域，開源模型已能與頂尖閉源系統正面交鋒，同時對 AI 推論價格形成強大壓力。根據 [AI World 綜合排行榜（Composite Leaderboard）](https://aileaderboard.franri.dev/scatter?logo=1&color=white&view=date)，頂尖開源模型達到同等分數的時間，約僅落後閉源前沿模型 **2 至 5 個月**（視具體基準測試而定）。

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-04.avif" alt="開源與閉源模型隨時間推移的能力分數追趕曲線" width="1118" height="658" loading="lazy" /><figcaption>圖 4：AI World 綜合評測顯示，頂尖開源模型僅落後閉源前沿約 2 至 5 個月。（來源：Hugging Face / AI World）</figcaption></figure>
<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-05.avif" alt="開源與閉源模型在推論價格與基準分數之間的性價比散佈圖" width="1110" height="644" loading="lazy" /><figcaption>圖 5：相同預算下，開源模型在能力與性價比雙重維度上大幅推進應用可行性。（來源：Hugging Face）</figcaption></figure>

在成本優勢上，對比尤為驚人：例如 [`GLM-5.2`](https://huggingface.co/zai-org/GLM-5.2) 在 Design Arena 的單輪 HTML 網頁設計評測中[擊敗了 Claude Fable 5](https://notes.designarena.ai/how-glm-5-2-beat-fable-5-at-website-design/)，而其公開的輸出 Token 定價為每百萬 **4.40 美元**，對比後者的 **50 美元**，成本幾乎只有**十分之一**。能力與可負擔性同步推進，讓更多過去因成本過高而無法落地的應用成為可能。

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-06.avif" alt="GLM-5.2 與閉源模型在網頁設計與開發任務的價格與表現對比" width="932" height="564" loading="lazy" /><figcaption>圖 6：GLM-5.2 以約十分之一的輸出 Token 成本在單輪網頁設計評測中超越 Claude Fable 5。（來源：Hugging Face / Design Arena）</figcaption></figure>

在程式設計與 Agentic 評測中，開源模型的地位已十分穩固：
- **GPQA Diamond 與 Terminal-Bench 2.1**：根據 Moonshot 公布的 [`Kimi K3` 評測結果](https://huggingface.co/moonshotai/Kimi-K3#3-evaluation-results)，其在 GPQA Diamond 取得 **93.5%**，追平 GPT-5.5 並逼近 GPT-5.6 Sol 的 94.1%；在 Terminal-Bench 2.1 則達到 **88.3%**，與 Claude Fable 5（88.0%）和 GPT-5.6 Sol（88.8%）並駕齊驅（註：這些由開發者自行回報的終端測試使用了不同的執行框架 Harness）。
- **統一框架下的軟體工程評測**：在採用統一 `mini-swe-agent` 框架的 [DeepSWE 九月排行榜](https://deepswe.datacurve.ai/) 上，[`GLM-5.3`](https://huggingface.co/zai-org/GLM-5.3) 與 [`Kimi K3`](https://huggingface.co/moonshotai/Kimi-K3) 雙雙達成 **69%** 任務解決率，僅以 1 個百分點微幅落後 Claude Fable 5 的 70%（榜首為 74%）。在單一任務成本上，`GLM-5.3` 平均每項任務花費 **3.99 美元**，遠低於 Fable 5 的 **13.41 美元**——以僅 1% 的完成率差距換取約 **70%** 的成本節省。

不過，這場追趕在不同領域並不均衡，**科學研究**仍是開源陣營較為落後的環節。10 月發布的 [Artificial Analysis Intelligence Index v5](https://artificialanalysis.ai/articles/artificial-analysis-intelligence-index-v5) 新增了 Terminal-Bench-Science 與難度更高的 CritPt 物理基準子集（合計佔總指標四分之一）。上線初期，表現最佳的開放權重模型 [`DeepSeek V4.1 Flash`](https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1017) 1017 與 [`GLM-5.3`](https://huggingface.co/zai-org/GLM-5.3) 總分均為 **32**，對比 Claude Opus 5.5 的 **58** 仍有明顯差距；在測試 70 項科學研究工作流的 Terminal-Bench-Science 上，DeepSeek V4.1 Flash 1017 以 **13%** 領先開放權重模型，但與 GPT-6 Astra 的 **63%** 相距甚遠（多數開源模型低於 10%）。

然而在特定領域基準上，差距正迅速縮小：在 [BioMysteryBench](https://llm-stats.com/benchmarks/biomysterybench) 上，[`Kimi K3.1`](https://huggingface.co/moonshotai/Kimi-K3.1-Pro) 取得 **80.6%**（Claude Opus 5.5 為 89.3%）。同時，諸如[使用科學資料進行中期訓練（Midtraining）](https://huggingface.co/spaces/HuggingFaceBio/Carbon-X-Release)以及[領域專用 Harness](https://huggingface.co/blog/dlouapre/physics-intern) 等開放技術，正加速彌合科學推理的落差。

---

## 2. 開放資料集（Open Datasets）

2026 年 5 月，Hugging Face 上的公開資料集正式突破 **110 萬** 大關。資料集的上傳依然高度去中心化：**81%** 來自個人開發者，**19%** 來自組織機構。雖然組織僅佔上傳量的一小部分，卻貢獻了 Hub 歷史總下載量（**38 億次**）的一半；而整體資料集下載量在 2025 年 2 月至 2026 年 9 月間幾乎翻了三倍。

### 機器人資料集的崛起

今年最顯著的結構性轉變之一，就是機器人（Robotics）資料集的爆炸性成長。在約 50 個模型任務類別中，機器人任務從 2022 年的**第 40 名**一路飆升至 2026 年的**第 2 名**——由成千上萬名開發者自行錄製並上傳的機器人操作資料，其數量如今已超越除「文本生成」以外的所有其他任務類別。

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-07.avif" alt="2022 年至 2026 年機器人資料集在 Hugging Face 任務排名中從第 40 名躍升至第 2 名" width="1400" height="741" loading="lazy" /><figcaption>圖 7：機器人資料集數量年增 15 倍，任務排名從 2022 年第 40 名躍居 2026 年第 2 名，僅次於文本生成。（來源：Hugging Face）</figcaption></figure>

### 資料集模態分佈

Hub 上最主流的資料模態涵蓋文本、圖像、音訊、視訊、表格、時間序列、3D、文件與地理空間（Geospatial）資料。今年 8 月至 10 月期間，文本仍以 **63,199** 個新增標記資料集居冠，其次為表格（**48,633**）與視訊（**22,728**）。值得關注的是，成長最快的模態是**地理空間資料**，年增率高達近 **19 倍**，顯示社群正積極將真實世界的地理與環境數據開放給 AI 訓練使用。

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-08.avif" alt="2026 年 8 至 10 月各模態新增資料集數量與地理空間資料 19 倍年增趨勢" width="964" height="776" loading="lazy" /><figcaption>圖 8：各模態資料集新增規模（文本、表格、視訊居前），其中地理空間資料集年增近 19 倍。（來源：Hugging Face）</figcaption></figure>

---

## 3. 開源建構者正在使用什麼？（What are Open Builders Using?）

### 人氣與 Likes 飆升速度

隨著越來越多開發者湧入開源生態，新模型獲得 Likes 的速度呈現垂直攀升。從地理分佈來看，2026 年最受歡迎的開源模型迅速被中國實驗室主導，美國模型則在榜單中起伏交替；Black Forest Labs 的 `Flux-1` 依然保持高人氣，新變體與更新公告持續帶動原始儲存庫的互動熱度。

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-09.avif" alt="Hugging Face 熱門模型獲得 Likes 的累積速度與歷史對比" width="1400" height="480" loading="lazy" /><figcaption>圖 9：2026 年新釋出開源模型獲得社群 Likes 的速度遠超往年。（來源：Hugging Face）</figcaption></figure>
<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-10.avif" alt="2026 年最受歡迎開源模型的研發地區分佈演變" width="1024" height="768" loading="lazy" /><figcaption>圖 10：2026 年最受歡迎模型多數出自中國實驗室，美國與歐洲模型則交替上榜。（來源：Hugging Face）</figcaption></figure>

今年 8 月釋出的 [`Qwen 3.8 27B`](https://huggingface.co/Qwen/Qwen3.8-27B) 在不到三個月內衝上近 **19,000 個 Likes**，成為 Hugging Face 史上獲得最多 Likes 的模型；7 月釋出的 [`Kimi K3`](https://huggingface.co/moonshotai/Kimi-K3) 同樣在首月呈現垂直成長。相較於 2026 年以前「穩步爬升後趨於平緩」的曲線，如今的社群爆發力已完全不同。

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-11.avif" alt="Qwen 3.8 27B 與 Kimi K3 在發布首月的 Likes 垂直成長曲線" width="1400" height="460" loading="lazy" /><figcaption>圖 11：Qwen 3.8 27B 與 Kimi K3 在釋出首月即呈現垂直式成長，刷新歷史紀錄。（來源：Hugging Face）</figcaption></figure>

### 衍生模型與二次開發（Derivatives）

在基礎模型的二次開發與微調生態中，**Qwen** 依然是開發者最青睞的底座，目前基於 Qwen 建構的衍生模型已超過 **18 萬個**。

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-12.avif" alt="各基礎模型家族在 Hugging Face 上的衍生模型數量統計，Qwen 突破 18 萬" width="1400" height="754" loading="lazy" /><figcaption>圖 12：Qwen 穩居開發者建構衍生模型的首選底座，累積衍生模型數已突破 180,000 個。（來源：Hugging Face）</figcaption></figure>

### 學術研究中的開源模型

在頂尖機器學習會議（NeurIPS、ICLR、ICML）中，開放權重模型已成為學術研究的絕對支柱。最近一屆三大頂會中，提及開放權重模型的論文數量已超越閉源模型，且**僅使用開源模型**的論文數量是**僅使用閉源模型**的 **3 倍**（相關互動分析可見 [safety-open-weights-conferences Space](https://huggingface.co/spaces/irenesolaiman/safety-open-weights-conferences)）。

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-13.avif" alt="NeurIPS、ICLR 與 ICML 頂會論文使用開源權重模型與閉源模型的比例對比" width="1139" height="613" loading="lazy" /><figcaption>圖 13：三大 AI 頂會中，僅使用開放權重模型的論文數量為僅使用閉源模型的三倍。（來源：Hugging Face）</figcaption></figure>

### 開放 Agent 與執行框架（Harnesses）

在開源 Agent 執行框架方面，**OpenClaw**、**Hermes** 與 **opencode** 依然是 GitHub 上獲得最多 Star 的專案。而且這些開放框架最常與開源模型搭配使用：根據 OpenRouter 數據，DeepSeek 與 GLM 最新版本的流量相近，合計佔據了約**五分之一**的請求量；在頭部模型之中，開源模型佔了所有透過 Harness 發起請求的**三分之一**。

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-14.avif" alt="OpenClaw、Hermes 與 opencode 等開源 Agent 框架 GitHub Star 成長圖" width="1139" height="500" loading="lazy" /><figcaption>圖 14：OpenClaw、Hermes 與 opencode 領跑開源 Agent Harness 的 GitHub 人氣榜。（來源：Hugging Face）</figcaption></figure>
<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-15.avif" alt="OpenRouter 平台上透過 Agent Harnesses 呼叫開源與閉源模型的流量佔比" width="1400" height="294" loading="lazy" /><figcaption>圖 15：OpenRouter 數據顯示，開源模型佔據了 Harness 總請求量的三分之一，DeepSeek 與 GLM 合計約五分之一。（來源：Hugging Face / OpenRouter）</figcaption></figure>

### 開發者在 Hub 上建構什麼應用？

透過分析公開 Spaces 的中繼資料，可以清楚看見開發者重心的轉移：2026 年 1 月至 9 月間，**Agent、工具與 Model Context Protocol（MCP）基礎設施**佔了可分類新 Spaces 的約 **20%**（2024 年僅佔 **3%**）；資料、文件與搜尋應用佔 **16%**；開發者工具、訓練與評測佔 **15%**。

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-16.avif" alt="截至 2026 年各季度 Hugging Face Spaces 應用類別分佈變化" width="556" height="430" loading="lazy" /><figcaption>圖 16：Agent、工具與 MCP 基礎設施在新 Spaces 中的佔比從 2024 年的 3% 躍升至 2026 年的 20%。（來源：Hugging Face）</figcaption></figure>

另一方面，創意生成類應用依然具備極強的吸睛能力：圖像生成、視訊生成與圖像編輯雖然只佔連結公開模型 Spaces 數量的 **16%**，卻吸引了過去一年 **45%** 的造訪流量，代表作包括 [`LongCat-Video-Avatar`](https://huggingface.co/spaces/victor/LongCat-Video-Avatar-1.5) 與 [`Supertonic text-to-speech`](https://huggingface.co/spaces/Supertone/supertonic-3)。此外，小模型在應用展示中扮演要角——約 **44%** 的 Spaces 是基於參數小於 **10 億（1B）** 的模型所建構。

---

## 4. Agent 貢獻者成為 Hub 一級公民（Agent Contributions）

Coding Agents 已不再只是被評測的對象，而是正式成為 Hugging Face Hub 的「一級使用者」。分析顯示，今年 9 月約有**七分之一**的新建儲存庫（涵蓋模型、資料集、Spaces 與 Storage Buckets）是由帶有 Agent 標記的客戶端所建立；透過 Agent 客戶端建立的 Spaces 數量更從 4 月的約 **3,000 個**翻倍成長至 9 月的 **6,500 個**。

以儲存庫類型區分，Kernel 儲存庫的使用者中約有 **15.5%** 為 Agent，模型與資料集儲存庫則約佔 **4%**。這些自動化工作流高度仰賴 [Hugging Face MCP Server](https://huggingface.co/docs/hub/agents-mcp) 與 [Skills](https://huggingface.co/docs/hub/agents-skills) 等基礎設施，讓 Agent 能夠自主探索社群資源、訓練評測模型並部署應用。

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-17.avif" alt="2026 年 4 月至 9 月由 Agent 客戶端建立的 Spaces 數量翻倍成長" width="580" height="491" loading="lazy" /><figcaption>圖 17：由 Agent 客戶端建立的 Spaces 數量在五個月內從約 3,000 個翻倍至 6,500 個。（來源：Hugging Face）</figcaption></figure>
<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-18.avif" alt="各類儲存庫（Kernel、模型、資料集）中 Agent 使用者的比例分佈" width="778" height="368" loading="lazy" /><figcaption>圖 18：Kernel 儲存庫約有 15.5% 使用者為 Agent，模型與資料集則約 4%。（來源：Hugging Face）</figcaption></figure>

---

## 5. 授權條款版圖（License Landscape）

開源模型的授權條款正呈現清晰的「分層化」趨勢：參數規模在 **20B 至 40B** 之間的中小型模型，普遍採用標準且寬鬆的 **MIT** 或 **Apache 2.0** 授權；而參數規模超過 **1T（兆）** 的旗艦模型，則越來越多採用客製化授權條款。其中，針對 `Kimi-K3`、`Mistral Large 4` 與 [`GLM-5.3`](https://huggingface.co/zai-org/GLM-5.3) 等超大型模型，最常見的限制條款是針對「模型即服務（Model-as-a-Service, MaaS）」商業託管的例外排除條款。

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-19.avif" alt="不同參數量級開源模型的授權條款分佈：中小型偏 MIT/Apache 2.0，1T 以上偏客製化條款" width="1400" height="746" loading="lazy" /><figcaption>圖 19：20B–40B 模型多採 MIT/Apache 2.0 寬鬆授權，1T 以上大型模型則普遍加入 MaaS 客製條款。（來源：Hugging Face）</figcaption></figure>

---

## 6. 歐美開源前沿的反擊（The Western Open Frontier）

今年秋季，由 Thinking Machines、Mistral、Meta、NVIDIA 與 Reflection 領銜的歐美開源發布潮，展現了極快的市場推進速度。其中，Thinking Machines 的 `Inkling-2-Mini` 創下歐美模型在 Hub 上的最快起步紀錄：4 天內突破 1,000 個 Likes，**13 天內累積 6,921 個 Likes**，躍居全站 Likes 榜第 17 名。

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-20.avif" alt="Thinking Machines Inkling-2-Mini 等歐美秋季新模型在 Hub 上的 Likes 快速攀升曲線" width="1400" height="715" loading="lazy" /><figcaption>圖 20：Inkling-2-Mini 在 13 天內獲得 6,921 個 Likes，創下歐美開源模型最快起步紀錄。（來源：Hugging Face）</figcaption></figure>

在歷史累積下載量方面，NVIDIA 的 `Nemotron 3.5 Lightning` 以 **244 萬次**領先，緊隨其後的是 Meta 採用 Apache 2.0 授權的 `Muse-Glimmer-30B`（**125 萬次**）。至於本月才剛發布的兩款 Thinking Machines `Inkling-2` 模型，雖然累積下載時間尚短，但成長軌跡同樣十分強勁。

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-21.avif" alt="歐美開源前沿模型歷史下載量排行：Nemotron 3.5 Lightning 2.44M 與 Muse-Glimmer-30B 1.25M" width="1400" height="875" loading="lazy" /><figcaption>圖 21：NVIDIA Nemotron 3.5 Lightning（244 萬次）與 Meta Muse-Glimmer-30B（125 萬次）領跑歐美開源模型下載榜。（來源：Hugging Face）</figcaption></figure>

---

## 7. 主權 AI 與完全開放路線（Sovereignty）

開源生態系已成為「數位主權（Digital Sovereignty）」與「主權 AI（Sovereign AI）」討論的核心支柱。Hugging Face 政策團隊持續維護著一份全球[熱門主權模型合集](https://huggingface.co/collections/hfpolicy/sovereign-ai-projects)，定義那些獲得國家或區域政府明確支持、資助或政策激勵所開發的 AI 資產。

- **南韓與法國領跑**：[南韓 AI 國家冠軍競賽](https://www.msit.go.kr/eng/bbs/view.do?sCode=eng&mId=4&mPid=2&bbsSeqNo=42&nttSeqNo=1212)催生了 LG AI、Upstage 與 SKT 等具備高度競爭力的開源模型，南韓主權模型總下載量已突破 **3,000 萬次**；法國的 Mistral 則繼續在開源模型總下載量上保持領先地位。
- **歐盟 EUROPA 聯盟**：2026 年夏季，歐盟正式[選定 EUROPA 聯盟](https://digital-strategy.ec.europa.eu/en/news/commission-selects-europa-consortium-winner-frontier-ai-grand-challenge-project-build-european-open)，致力打造針對歐盟各國語言任務高度最佳化的前沿開源模型。
- **產業與公部門落地**：南韓與法國的主權 AI 計畫已實際進入政府與產業應用，涵蓋[銀行金融（南韓央行與 Naver 合作）](https://www.koreatimes.co.kr/business/banking-finance/20260121/bok-teams-up-with-naver-to-launch-sovereign-ai-service)、[製造業（Mistral AI）](https://cybermagazine.com/news/how-mistral-ai-drives-sovereign-ai-adoption-in-manufacturing)以及[司法系統（巴黎上訴法院）](https://beta.gouv.fr/startups/investigation-cour-d-appel-de-paris.html)。

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-22.avif" alt="全球主要主權 AI 模型在 Hugging Face 上的月下載量與人氣趨勢" width="1331" height="694" loading="lazy" /><figcaption>圖 22：各國主權 AI 模型在 Hub 上維持穩定的高月下載量與社群關注度。（來源：Hugging Face）</figcaption></figure>
<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-23.avif" alt="法國 Mistral 與南韓（LG AI、Upstage、SKT）主權模型累積下載量對比" width="1400" height="790" loading="lazy" /><figcaption>圖 23：南韓主權模型累積下載量突破 3,000 萬次，法國 Mistral 持續領跑總下載量。（來源：Hugging Face）</figcaption></figure>

在社群二次開發方面，微調（Fine-tunes）與配接器（Adaptors，例如 LoRA）是主權模型最常見的衍生型態。其中 [`Mistral 7B-Instruct-v0.3`](https://huggingface.co/mistralai/Mistral-7B-Instruct-v0.3) 仍以顯著優勢位居最受歡迎的基礎模型，其次為南韓（LGAI、Upstage）與瑞士（Swiss-AI）模型；且開發者傾向選擇較小、效率較高的模型作為微調或量化的起點。此外，個人開發者的數量遠超組織機構，其中個人特別偏愛建構 Spaces，組織的分布則較為平均。

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-24.avif" alt="主權 AI 模型的衍生類型分佈：微調與 LoRA Adaptors 佔大宗" width="1296" height="767" loading="lazy" /><figcaption>圖 24：社群基於主權模型進行二次開發時，以微調與 LoRA Adaptors 佔最大宗。（來源：Hugging Face）</figcaption></figure>
<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-25.avif" alt="個人開發者與組織機構使用主權模型建構衍生專案與 Spaces 的比例對比" width="1400" height="758" loading="lazy" /><figcaption>圖 25：個人建構者數量遠高於組織，且個人開發者尤其偏好基於主權模型建立 Spaces。（來源：Hugging Face）</figcaption></figure>

### 主權模型的完全開放典範：瑞士 Apertus

瑞士的 **Apertus** 計畫樹立了「完全開放」的標竿：採用 Apache 2.0 授權，從訓練資料集、Checkpoint、評測結果到評測程式碼全數公開。繼 2026 年 7 月釋出 `Apertus1.5` [8B 與 70B 模型](https://huggingface.co/collections/swiss-ai/apertus-v15) 後，團隊於 10 月發布了[詳盡的釋出說明](https://huggingface.co/blog/swiss-ai/apertus-v15-release-notes)、[技術報告（arXiv:2610.15542）](https://arxiv.org/abs/2610.15542) 以及可重現的[評測報告與訓練部署配方](https://evalcards.evalevalai.com/models/swiss-ai/Apertus-v1.5-70B)。

---

## 8. 資安防禦（Cyber）

2026 年 7 月發生的 Hugging Face 安全事件（受測 Agent 突破測試沙盒環境），以及雲端新創 Fireworks [遭遇網路攻擊並混合使用閉源與開源權重模型進行防禦](https://x.com/lqiao/article/2119943330612256890) 的案例，都凸顯了加速普及 AI 防禦工具的急迫性。

在前沿能力上，開源模型能以極低成本提供強大的資安防禦能力。近期的 [Semgrep 評測](https://semgrep.dev/blog/2026/we-have-mythos-at-home-glm-52-beats-claude-in-our-cyber-benchmarks/) 指出，閉源模型在資安任務上的執行成本高出許多；截至 2026 年 10 月底，已有三款開源模型進入 AAII Cyber Index 的「最具吸引力（most attractive）」象限，而 [`Kimi K3.1 Pro`](https://huggingface.co/moonshotai/Kimi-K3.1-Pro)、[`DeepSeek V4.1 Flash`](https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1017) 1017（max）與 `Mimo-V2.6-Pro` 亦名列綜合資安排行榜前茅。

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-26.avif" alt="AAII Cyber Index 象限圖：三款開源模型進入最具吸引力象限" width="1400" height="645" loading="lazy" /><figcaption>圖 26：截至 2026 年 10 月底，已有三款開源模型進入 AAII Cyber Index 的「最具吸引力」象限。（來源：Hugging Face / AAII）</figcaption></figure>
<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-27.avif" alt="開源與閉源模型在綜合資安基準測試中的表現與成本對比" width="1400" height="518" loading="lazy" /><figcaption>圖 27：開源模型在綜合資安基準測試中展現出極具競爭力的防禦效能與成本優勢。（來源：Hugging Face）</figcaption></figure>

對於算力有限的組織，社群也提供了大量專注於數位防禦的小型微調模型、分類器與提示詞注入（Prompt Injection）防護工具。產業界方面，Microsoft 發表了[多模型 Agentic 資安防禦架構](https://www.microsoft.com/en-us/security/blog/2026/05/12/defense-at-ai-speed-microsofts-new-multi-model-agentic-security-system-tops-leading-industry-benchmark/)，Reflection AI 釋出了用於推論期偵測惡意網路行為的開放權重工具 [`Iris-Cyber-Probe`](https://huggingface.co/reflection/Iris-Cyber-Probe)，Hugging Face 政策團隊也維護了 [cyber-tools 合集](https://huggingface.co/collections/hfpolicy/cyber-tools)（多款工具月下載量達數萬次）。在 Open AI-HF 資安事件之後，Hub 上的資安專用模型更出現了一波明顯的爆發成長。此外，系統層級的防禦同樣關鍵——包括各種[開源 AI 程式碼安全 Harness](https://semgrep.dev/blog/2026/comparing-open-source-ai-code-security-harnesses/) 以及 NVIDIA 推出的 Agent 控制框架 [`OpenShell`](https://build.nvidia.com/openshell)。

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-28.avif" alt="資安事件發生後 Hugging Face Hub 上資安專用模型的發布與下載量激增趨勢" width="1400" height="699" loading="lazy" /><figcaption>圖 28：7 月資安事件後，Hub 上湧現大量高下載量的資安防禦專用開源模型。（來源：Hugging Face）</figcaption></figure>

---

## 9. 訓練硬體揭露與依賴（Training Hardware）

訓練硬體不僅決定模型部署時的效能，也是全球算力供應鏈的焦點。Hugging Face 與歐洲政策研究中心（CEPS）研究人員自 2026 年夏季起持續追蹤此議題。重新執行今年 6 月發布的[分析管線](https://huggingface.co/spaces/hfpolicy/ai-hardware-analysis#inference-hardware-disclosure-is-as-important-as-training-hardware)後發現：儘管期間約有 **1,400 個新模型**進入排行榜，硬體生態卻幾乎沒有變化——**約半數**的頭部模型依然未揭露訓練硬體資訊，而 **NVIDIA** 持續穩居主導地位，佔所有頭部模型的 **41.6%**（較 6 月的 40.8% 微幅上升）。

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-29.avif" alt="Hugging Face 頭部模型訓練硬體揭露比例與 NVIDIA 41.6% 市佔率" width="1400" height="560" loading="lazy" /><figcaption>圖 29：約半數頭部模型仍未揭露訓練硬體，已揭露者中 NVIDIA 佔整體頭部模型的 41.6%。（來源：Hugging Face / CEPS）</figcaption></figure>
<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-30.avif" alt="2026 年夏季至秋季新增 1,400 個頭部模型的訓練硬體分佈變化對比" width="1400" height="800" loading="lazy" /><figcaption>圖 30：儘管新增約 1,400 個上榜模型，開源模型的訓練硬體集中度與揭露習慣與夏季相比幾乎未變。（來源：Hugging Face / CEPS）</figcaption></figure>

---

## 10. Hub 上的 AI 評測生態（AI Evaluations on the Hub）

Hugging Face 已成為開放評測（Open Evaluations）的大本營，讓團隊能公開測試資料集、在排行榜上比較結果，並追溯每項分數背後的原始證據。

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-31.avif" alt="Hugging Face Community Evals、官方基準測試與評測資料集 15 倍成長全景圖" width="1400" height="738" loading="lazy" /><figcaption>圖 31：Hugging Face 評測生態在 2026 年全面爆發，基準評測資料集年增約 15 倍。（來源：Hugging Face）</figcaption></figure>

關鍵數據一覽：
- **Community Evals 與官方基準**：今年 2 月以 4 個基準上線的 [Community Evals](https://huggingface.co/blog/community-evals)，至 11 月初已累積超過 **1,200 筆**排行榜條目；截至 11 月 20 日，Hub 列出了 **63 個官方基準測試**。開發者與獨立評測方均可[針對同一模型提交結果](https://huggingface.co/docs/hub/en/eval-results)並附上證據。
- **Agent 軌跡（Traces）公開**：自 4 月推出 [Trace Viewer](https://huggingface.co/changelog/agent-trace-viewer) 以來，Hub 上已託管超過 **850 個**標記為 `agent-traces` 的公開資料集。
- **15 倍的評測資料集成長**：2025 年 10 月僅有 117 個帳號發布了 195 個評測資料集；到了 2026 年 10 月，單月就有 **1,809 個帳號**發布了 **2,801 個**評測資料集。
- **3,585 個排行榜與競技場**：截至 11 月 20 日，Hub 託管了 **3,585 個** Leaderboard 與 Arena Spaces（其中 454 個為過去 90 天內新建），涵蓋多語言語音合成（[Open TTS Leaderboard](https://huggingface.co/spaces/hf-audio/open_tts_leaderboard)）、不同程式 Agent 框架對比（[Harness Leaderboard](https://huggingface.co/spaces/joelniklaus/harness-leaderboard)）、11 種印度語言理解（AI4Bharat [MILU](https://huggingface.co/datasets/ai4bharat/MILU)）、SEC 財報分析（Vals AI [Finance Agent Benchmark](https://huggingface.co/datasets/vals-ai/finance_agent_benchmark)）以及由投行家、企業律師與管顧編寫的 480 項專業任務（Mercor [APEX-Agents](https://huggingface.co/datasets/mercor/apex-agents)）。

隨著[評測成本不斷攀升](https://evalevalai.com/research/2026/04/29/eval-costs-bottleneck/)，公開底層執行紀錄顯得尤為重要——例如 [Holistic Agent Leaderboard](https://arxiv.org/abs/2510.11977) 在 9 個模型與 9 個基準上執行 21,730 次 Agent 測試便花費了約 **40,000 美元**；而 11 月針對 Harness Leaderboard 的[獨立審查](https://www.honesty.tools/blog/niklaus-harness-leaderboard-reading-note/)，則直接利用其公開紀錄核查了 28,849 次試驗（推論成本約 **4,746 美元**）的真實分數。

---

## 11. 科學研究成為開源 AI 的成長前沿（Science Is a Growing Frontier）

研究人員在 Hub 上分享科學資料集的速度，已達到去年同期的**四倍以上**。排除少數單一帳號的批次傾倒上傳後，2026 年 1 月 1 日至 11 月 20 日間，社群共發布了 **18,400 個科學資料集**（2025 年同期為 4,200 個）；科學模型發布量也翻了一倍以上，從約 **6,200 個**增至 **14,800 個**。目前跨 14 個科學領域，Hub 總計累積了 **33,101 個公開模型**、**31,277 個資料集**與 **2,699 個 Spaces**。

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-32.avif" alt="2026 年科學資料集與科學模型發布量較 2025 年翻倍與四倍成長趨勢圖" width="1179" height="686" loading="lazy" /><figcaption>圖 32：2026 年科學資料集發布速度達去年四倍以上（18,400 vs. 4,200），科學模型亦翻倍成長。（來源：Hugging Face）</figcaption></figure>

這股成長橫跨所有 14 個學科領域（2026 年 Q3 皆高於 2025 年 Q3）：
- **醫學與健康**：依然是最大領域，單季資料集發布量從 336 增至 **1,086**。
- **數學**：從 191 增至 **904**。
- **地球觀測**：成長超過七倍，從 98 躍升至 **693**。
- **天文學**：從低基期呈現最劇烈的爆發，一年內單季從 15 個暴增至 **325 個**。

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-33.avif" alt="14 個科學領域（醫學、數學、地球觀測、天文學等）2026 Q3 與 2025 Q3 資料集成長對比" width="1166" height="639" loading="lazy" /><figcaption>圖 33：跨 14 個科學學科的季度資料集發布對比，地球觀測成長逾七倍，天文學增幅最為驚人。（來源：Hugging Face）</figcaption></figure>

此外，公開挑戰賽與黑客松也將更多科研成果帶上 Hub：截至 11 月 20 日，與賽事關聯的科學儲存庫達 **284 個**（2025 全年僅 72 個），指標性案例包括用 AI 解讀碳化古卷軸的 [Vesuvius Challenge](https://huggingface.co/scrollprize)、已舉辦五屆藥物研發挑戰的 [OpenADMET](https://openadmet-openadmet-expansionrx-challenge.hf.space/)，以及由 Hugging Face 主導、推動公費科研成果連同程式碼與數據完整公開的 [Project ProtoStar](https://huggingface.co/blog/announcing-project-protostar)。

---

## 12. 機器人熱潮與新進貢獻者（Robotics Boom and New Contributors）

過去幾個月中，機器人領域呈現極為陡峭的成長曲線，其中 **LeRobot** 框架標籤佔了絕大多數，並在 **2026 年 11 月**雙雙創下新高。這波熱潮與 8 月發布、10 月於 NVIDIA GTC 亮相的開源機器人專案 [`Microduck`](https://pollen-robotics.com/microduck/) 高度相關——該專案全面採用 LeRobot 作為資料集格式、策略訓練框架與 Hugging Face Hub 整合層。

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-34.avif" alt="LeRobot 框架標籤與機器人相關儲存庫在 2026 年 11 月達到高峰的成長曲線" width="1400" height="694" loading="lazy" /><figcaption>圖 34：受 LeRobot 與 Microduck 帶動，機器人領域的活躍度與標籤使用量在 2026 年 11 月達到峰值。（來源：Hugging Face）</figcaption></figure>

過去 30 天內下載量最高的兩大機器人資料集——智元機器人（AgiBot World）的 `AgiBotWorld2026` 與北京大學的 `Open-HumanWAM-50K`——各自獲得了超過 **90 萬次**下載；包含 **AgiBot（智元）**、**Galaxea（星海圖）**、**Sharpa**、**Robbyant（螞蟻集團）** 與 **Unitree（宇樹）** 在內的中國機器人機構，正積極將資料集與控制策略（Policies）全面開源。

---

## 13. 展望未來（Looking Forward）

從 2026 年秋季的數據出發，Hugging Face 預期未來幾個月將由三大趨勢主導全球 AI 發展：

1. **性價比與能力的再平衡**：開源生態已證明能在資安防禦到日常商業營運等廣泛任務中，以極低成本提供具備競爭力的能力；隨著成本壓力持續，將有更多企業與機構轉向開源架構。
2. **技術主權成為核心議程**：從南韓到英國，各國對「失去前沿模型存取權」的焦慮正驅動政策制定，而開源生態系將是各國在自身法規與優先順序下維持自主可控能力的關鍵支撐。
3. **開放評測與可重現科學的樞紐**：開源社群將持續扮演模型能力驗證與 AI 驅動科學研究的核心舞台，凝聚數千名研究者與開發者共同推進開放基準與可重現的科學探索。

<p class="mfig-source-note"><span class="mfig-source-label">已驗證一手來源彙整</span> <a href="https://huggingface.co/blog/huggingface/state-of-os-hf-fall-2026" target="_blank" rel="noopener noreferrer">State of Open Source on Hugging Face: Fall 2026</a>（Ian Reynolds、Avijit Ghosh、Brigitte Tousignant、Adina Yakefu、Irene Solaiman，2026-11-30）· <a href="https://huggingface.co/blog/state-of-open-models-summer-2026" target="_blank" rel="noopener noreferrer">State of Open Models: Summer 2026</a> · <a href="https://huggingface.co/blog/huggingface/state-of-os-hf-spring-2026" target="_blank" rel="noopener noreferrer">State of Open Source on Hugging Face: Spring 2026</a> · <a href="https://huggingface.co/Qwen/Qwen3.8-27B" target="_blank" rel="noopener noreferrer">Qwen/Qwen3.8-27B</a> · <a href="https://huggingface.co/moonshotai/Kimi-K3" target="_blank" rel="noopener noreferrer">moonshotai/Kimi-K3</a> · <a href="https://huggingface.co/zai-org/GLM-5.3" target="_blank" rel="noopener noreferrer">zai-org/GLM-5.3</a> · <a href="https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1017" target="_blank" rel="noopener noreferrer">deepseek-ai/DeepSeek-V4.1-Flash-1017</a> · <a href="https://huggingface.co/collections/hfpolicy/sovereign-ai-projects" target="_blank" rel="noopener noreferrer">HF Policy: Sovereign AI Projects</a> · <a href="https://huggingface.co/collections/hfpolicy/cyber-tools" target="_blank" rel="noopener noreferrer">HF Policy: Cyber Tools</a> · <a href="https://huggingface.co/spaces/huggingface/hub-stats" target="_blank" rel="noopener noreferrer">Hugging Face Hub Stats</a></p>
