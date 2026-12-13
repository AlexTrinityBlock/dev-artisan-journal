---
title: "Google Gemini 4 全家族解析 — Argon、Carbon、Hydrogen 與 Neon"
description: "從工程視角完整拆解 Google DeepMind 的 Gemini 4 模型家族（Argon、Carbon、Hydrogen、Neon）與 Genie 4 世界模型：比較稀疏 MoE 血統、統一 1M 長解碼視窗、四段思考層級、定價經濟學、安全邊界與多模型編排實務。"
pubDate: 2026-11-28T20:09:03+01:00
category: "AI"
tags: ["AI", "Gemini 4", "前沿模型", "代理工作流", "資安防禦", "Google DeepMind"]
keywords: ["Google Gemini 4", "Gemini 4 Argon Carbon Hydrogen Neon", "Genie 4", "Google DeepMind", "1M 長上下文", "前沿模型 2026", "Agentic AI", "Agent 系統架構", "AI 工程師", "Production AI"]
featured: false
author: "Alex.Hsiao"
readTime: "11 分鐘"
cardImage: "./cover.webp"
cardImageAlt: "Google Gemini 4 官方主視覺：在發光藍色漸層背景中央呈現磨砂玻璃質感的數字 4"
---

# Google Gemini 4 全家族解析 — Argon、Carbon、Hydrogen 與 Neon

從 2026 年 10 月 13 日到 11 月 18 日——短短 36 天內——Google DeepMind 接連推出了一整張以化學元素命名的前沿推論模型譜系：**Gemini 4 Argon**、**Gemini 4 Carbon**、**Gemini 4 Hydrogen** 與 **Gemini 4 Neon**，並同步在 10 月底發表即時互動世界模型 **Genie 4**。

Gemini 4 在架構上最值得工程師關注的，並不是單一巨型旗艦的跑分，而是 Google 選擇打造一支**高度協同的四模型艦隊**：全系列共用**統一 1,048,576 token 的輸入輸出上下文視窗**、最高 **1M token 的背景長解碼（long decode）**、**95% 隱式上下文快取折扣**，以及專為多模型代理編排（multi-model orchestration）微調的**分級思考控制**。

<p class="mfig-source-note"><span class="mfig-source-label">官方原文連結</span> <a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-argon/">Gemini 4 Argon</a> · <a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-carbon/">Gemini 4 Carbon</a> · <a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-hydrogen/">Gemini 4 Hydrogen</a> · <a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-neon/">Gemini 4 Neon</a> · <a href="https://deepmind.google/models/model-cards/gemini-4-neon/">DeepMind 模型卡</a> · <a href="https://ai.google.dev/gemini-api/docs/pricing">Gemini API 定價文件</a></p>

<section class="mfig-lead" aria-label="2026 前沿模型系列導覽">
  <div class="mfig-lead-head">
    <p class="mfig-lead-kicker">SERIES // 2026 前沿模型巡禮 · 三部曲技術評析</p>
    <h3 class="mfig-lead-title">2026 年末三大前沿模型家族版圖</h3>
    <p class="mfig-lead-sub">本系列逐一檢視三家前沿實驗室的官方基準數據、API 成本結構、安全框架與工程落地取捨。</p>
  </div>
  <div class="mfig-lead-grid">
    <div class="mfig-card">
      <div class="mfig-tag">PART 01 · 本篇</div>
      <h4><a href="/zh-hant/blog/2026/11-gemini-4/">Google Gemini 4</a></h4>
      <p>Argon、Carbon、Hydrogen 與 Neon：統一 1M 長解碼架構、四段思考層級、資安攻防能力與多模型編排策略。</p>
      <div class="mfig-meta">目前閱讀中</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-tag">PART 02 · 下一篇</div>
      <h4><a href="/zh-hant/blog/2026/11-claude-5-5/">Anthropic Claude 5.5</a></h4>
      <p>Opus 5.5 與 Sonnet 5.5：電腦操作精準度、程式紀律、長工作階段對齊與企業導入取捨。</p>
      <div class="mfig-meta">閱讀中篇</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-tag">PART 03 · 系列篇</div>
      <h4><a href="/zh-hant/blog/2026/11-gpt-6/">OpenAI GPT-6 to 6.2</a></h4>
      <p>GPT-6 Astra、GPT-6.1 Terra 與 GPT-6.2 Sol：單任務成本效率、推論擴展與代理編碼基準。</p>
      <div class="mfig-meta">閱讀下篇</div>
    </div>
  </div>
  <p class="mfig-lead-note"><b>上篇取材範圍：</b>本文所有規格、定價與評測分數均直接核對自 2026 年 11 月 Google 官方部落格公告、Google DeepMind 模型卡與 Gemini API 官方文件。</p>
</section>

## 36 天連發節奏與架構血統

有別於前幾代以 `Pro` 與 `Flash` 命名，Gemini 4 改用元素名稱區分定位，而 Google DeepMind 的官方模型卡也清楚交代了四款模型之間的**演進依賴樹**：

1. **Gemini 4 Argon（`gemini-4-argon`，2026 年 10 月 13 日）**是全新起點：一款從零訓練的大型**稀疏混合專家（Sparse MoE）**原生多模態 Transformer，於 Google TPU 叢集搭配 **JAX** 與 **ML Pathways** 訓練而成，知識截止時間為 2026 年 3 月。
2. **Gemini 4 Carbon（`gemini-4-carbon`，2026 年 10 月 28 日發表，11 月 10 日發布模型卡）**是**基於 Argon 演進**的深度旗艦。它透過強化後訓練與更多思考 token，支撐長達數日的自主軟體工程、資安防禦與科學驗證迴圈。
3. **Gemini 4 Hydrogen（`gemini-4-hydrogen`，2026 年 11 月 12 日）**是**從 Carbon 適配而來**的高速日常執行引擎，也是 Gemini 4 中唯一在 AI Studio 提供免費層（Free Tier）的模型，同時全面驅動 Google Search 與大眾版 Gemini App。
4. **Gemini 4 Neon（`gemini-4-neon`，2026 年 11 月 18 日）**同樣**適配自 Carbon**，精準卡位在 Hydrogen 與 Carbon 之間，主打生產環境的柏拉圖前緣（Pareto frontier）：以更快端到端完成速度與更低單任務成本，交付前沿等級的推論與資安防禦表現。

<figure class="fig">
  <img src="/images/gemini-4/fig01-gemini4-family-positioning.avif" alt="Google 官方 Gemini 4 產品線對照圖，比較 Carbon、Neon 與 Hydrogen 的最佳應用場景、Artificial Analysis Intelligence Index 分數（60、61、54）、定價、思考層級、速度、訂閱方案與平台可用性" width="1200" height="675" loading="lazy" />
  <figcaption><b>官方定位矩陣</b> — Google 於 2026 年 11 月 18 日公布的 Carbon、Neon 與 Hydrogen 對照表，涵蓋品質分數（AA Index v5.0.1：60 / 61 / 54）、單價、思考層級與速度評級（Carbon 之 $2/$10 推廣價適用至 11 月 30 日）。來源：<a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-neon/">Google Blog, "Introducing Gemini 4 Neon"</a>（2026 年 11 月）。</figcaption>
</figure>

### Gemini 4 四款模型核心規格對照

| 規格項目 | Gemini 4 Argon | Gemini 4 Carbon | Gemini 4 Hydrogen | Gemini 4 Neon |
| :--- | :--- | :--- | :--- | :--- |
| **API 模型 ID** | `gemini-4-argon` | `gemini-4-carbon` | `gemini-4-hydrogen` | `gemini-4-neon` |
| **發布日期** | 2026-10-13 | 2026-10-28 | 2026-11-12 | 2026-11-18 |
| **模型血統** | 全新稀疏 MoE 基礎模型 | 基於 Argon 強化 | 適配自 Carbon | 適配自 Carbon |
| **核心定位** | 高效率前沿推論與科學探索 | 最艱難長程工程、深度研究與資安 | 快速日常開發、搜尋與並行子代理 | 生產級性價比前緣：開發、企業與資安 |
| **上下文視窗** | 1,048,576 統一（輸入+輸出） | 1,048,576 統一（輸入+輸出） | 1,048,576 統一（輸入+輸出） | 1,048,576 統一（輸入+輸出） |
| **最大輸出** | 65,536 同步 / 1M 長解碼 | 65,536 同步 / 1M 長解碼 | 65,536 同步 / 1M 長解碼 | 65,536 同步 / 1M 長解碼 |
| **思考層級** | `low`、`medium`、`high` | `low`、`medium`、`high` | `low`、`medium`、`high`（預設）、`xhigh` | `low`、`medium`、`high`（預設）、`xhigh` |
| **標準定價（輸入 / 輸出，每百萬 token）** | 11/30 前 \$2 / \$10；12/1 起 **\$4 / \$20** | 11/30 前 \$2 / \$10；12/1 起 **\$4 / \$20** | **\$1.50 / \$7.50** 單一費率（含免費層） | **\$3.00 / \$15.00** 單一費率 |
| **快取輸入（隱式 95% 折扣）** | \$0.10 → \$0.20 | \$0.10 → \$0.20 | \$0.075 | \$0.15 |
| **AA Index（v5.0 / v5.0.1）** | 50 | 59（v5.0）/ 60（v5.0.1） | 51（`high`）/ 54（`xhigh`） | 60（`high`）/ **61**（`xhigh`） |

*依據 Gemini API 官方定價說明：四款模型皆支援 Batch 與 Flex 計費（標準價 5 折），以及 Priority 優先層（標準價 1.8 倍）。上下文快取僅支援**隱式快取（implicit only）**、不支援顯式快取；且**模型處理的每個 token——包含思考 token 與工具宣告——皆計入費用**。*

## 統一 1M 長解碼與四段思考控制

有兩項平台層級的機制貫穿整個 Gemini 4 開發體驗，也改變了長程代理的系統設計方式：

1. **統一 1M 輸入輸出總額 + 背景長解碼（Long Decode）：** 四款模型皆在 **1,048,576 token** 共享額度內原生處理文字、影像、音訊、影片與 PDF。同步請求預設最大輸出為 **65,536 token**，但透過背景 **long decode** 與續傳協定（continuation protocol），單次長思考與生成軌跡最高可延伸至完整的 **1M token**。在 256k 至 1M 長上下文檢索測試 GraphWalks（BFS F1）上，Carbon 達到 **96.2%**、Neon 達到 **95.2%**、Argon 為 **84.2%**，大幅領先 Claude Opus 5.5（66.8%）與 GPT-6.2 Sol（80.1%）。
2. **平滑遞進的四段思考層級（`low` → `xhigh`）：** Argon 與 Carbon 提供三段思考設定（`low`、`medium`、`high`），而較晚發布的 Hydrogen 與 Neon 新增了第四階 **`xhigh`**，讓團隊能依任務難度線性調整品質、延遲與花費，避免推論成本斷崖式飆升。

<figure class="fig">
  <img src="/images/gemini-4/fig02-neon-aa-intelligence-index.avif" alt="Artificial Analysis Intelligence Index v5.0.1 分數與單任務美元成本折線圖，比較 Gemini 4 Neon（Low、Med、High、Xhigh）、Gemini 4 Carbon、Claude Opus 5.5 與 GPT-6.2 Sol" width="1200" height="675" loading="lazy" />
  <figcaption><b>單任務成本柏拉圖前緣</b> — 在 AA Index v5.0.1 上，Gemini 4 Neon 隨思考層級平滑攀升至 61 分（<code>xhigh</code>）；在預設 <code>high</code> 設定下單任務成本較 Carbon 低 32%，最高階設定仍較同級競品節省 36% 以上成本。來源：<a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-neon/">Google Blog, "Introducing Gemini 4 Neon"</a>（2026 年 11 月）。</figcaption>
</figure>

細看這張效率曲線：Neon 在預設 `high` 就追平了 Carbon 在 AA Index v5.0.1 的最高分（60），但單任務美元花費幾乎只有一半（圖中約 \$3.7 對比 ~\$7.8）；切到 `xhigh` 更推高至 **61 分**，花費依然低於 Carbon 與 Claude Opus 5.5。在 Vals Index v2.2 與 Agent Arena 上，Neon 於 `high` 層級可比頂級競品節省 **50% 至 80%** 的單任務費用。

## 逐一拆解：四款元素的真實強項

### Gemini 4 Argon — 稀疏 MoE 的奠基者

Argon 為整個世代奠定基礎，也在 Google 內部與科研界率先驗證了超大規模工程與科學任務的可行性：

- **超大型程式碼庫重構：** Google 內部在 Antigravity 導入 Argon 後，代理提交程式碼的產出提升**超過 35%**，同時程式碼回滾（rollback）率下降近三分之一。在擁有 4,000 萬行程式碼的 Chromium 專案中，Argon 協助團隊把核心網頁處理邏輯從約 600 萬行的歷史瀏覽器功能目錄中剝離，跨數百個檔案將原本需耗時數月的架構重構壓縮至數週內完成。
- **自主效能最佳化：** 僅憑 `.agents/skills` 規範與一段目標描述，Argon 在 `google/adk-python` 上通宵作業，將長工作階段的記憶體內 session 準備時間縮短 **40%**、冷啟動匯入提速 **21%**；在開源模型上更於數日內為 Gemma 4 E2B 在 A100 的 vLLM 推論達成 **2.85 倍端到端加速**（37,900 → 108,000+ tok/s）且維持 100% token 一致性。
- **科學發現與具身推論：** Argon 將 AlphaQubit 量子糾錯解碼器轉寫為單一高效率硬體核心使吞吐量近乎翻倍、以 Lean 形式驗證寫出時空成本降低 **100 倍以上**的量子 `arcsin` 電路、協同發現核融合仿星器 Grad 猜想的新反例，並在具身空間推論 ERQA 取得 **87%**——僅觀看人類玩沙包遊戲的影片便自動生成模擬程式碼，移轉至 Apptronik Apollo 人形機器人後連續命中七球。

### Gemini 4 Carbon — 長程深度與資安先鋒

僅隔兩週推出的 Carbon，透過大幅延伸測試期推論預算，鎖定需要數日持續試錯與深層驗證的最艱難工程與資安任務。

<figure class="fig">
  <img src="/images/gemini-4/fig04-carbon-evals-table.avif" alt="Google DeepMind 官方基準表，比較 Gemini 4 Carbon 與 Gemini 4 Argon 對比 GPT-6 Astra、Claude Opus 5.5 與 Claude Fable 5.1 在綜合能力、代理編碼、電腦操作、知識工作、多模態理解、長上下文、科學數學與資安的 17 項評測分數" width="1200" height="1010" loading="lazy" />
  <figcaption><b>前沿模型基準總表</b> — Gemini 4 Carbon 與 Argon 對比同期前沿模型的 17 項評測結果（2026 年 10 月數據；資安項目為透過 Fairwind Program 解除資安護欄下測得）。來源：<a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-carbon/">Google Blog, "Gemini 4 Carbon: our next frontier model"</a>（2026 年 10 月）。</figcaption>
</figure>

從 Carbon 相對 Argon 的增幅，可以看出額外思考算力真正拉開差距的地方：

- **長程自主任務表現：** SWE-sweep 分數翻倍以上（**4.3% → 9.6%**）、Terminal-Bench 4.0 躍升 **+8.1 個百分點**（**57.1% → 65.2%**）、Agents' Last Exam v1.1 達 **77.4%**、Vending-Bench 2 長程商業模擬達 **\$16,484**；WebDev Arena 則一口氣增加 **+89 Elo** 來到 **1768**。
- **完整資安防禦生命週期領先：** 在無護欄的 Fairwind 基準測試中，Carbon 於漏洞挖掘 SEC-bench Pro 取得 **88.2%**、漏洞利用驗證 ExploitGym 取得 **54.8%**、根因修補 CWE-bench 達 **71.0%**。Chrome 團隊回報，Carbon 產出高品質安全修補程式的表現超越某競爭實驗室大型前沿模型 **10 倍以上**。
- **務實看待限制：** 模型卡坦言 Carbon 在高思考層級下偶有延遲或逾時風險，且思考 token 消耗較高；另外在發布當時，OSWorld-2.1 電腦操作（81.5% 對 Claude Opus 5.5 的 87.2%）與 FrontierSWE 2（61.2% 對 GPT-6 Astra 的 65.5%）仍由競爭對手領先。

### Gemini 4 Hydrogen — 高速執行與並行子代理主力

對多數日常開發者而言，Hydrogen 是最具實用價值的里程碑：它以全 1M 視窗單一費率 **\$1.50 / \$7.50**（且提供 AI Studio 免費層），把 Gemini 4 推論品質下放到高頻執行層。

<figure class="fig">
  <img src="/images/gemini-4/fig03-hydrogen-score-vs-time.avif" alt="Artificial Analysis Intelligence Index 5.0.1 分數對比每任務耗時（分鐘）折線圖，比較 Gemini 4 Hydrogen（Low、Med、High、X High）與 Claude Sonnet 5.5 及 GPT-6.1 Terra" width="1200" height="675" loading="lazy" />
  <figcaption><b>速度與智力前沿對比</b> — 在 AA Index 5.0.1 上，Gemini 4 Hydrogen 於 <code>high</code> 僅約 6 分鐘即達 51 分、於 <code>xhigh</code> 約 13 分鐘達 54 分，以不到一半的牆上時間追平 Claude Sonnet 5.5 的最高分。來源：<a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-hydrogen/">Google Blog, "Introducing Gemini 4 Hydrogen"</a>（2026 年 11 月）。</figcaption>
</figure>

相較前代 Gemini 3.8 Flash，Hydrogen 在預設 `high` 下任務完成速度快 **2.5 倍**，Terminal-Bench 4.1 準確率更翻三倍以上（**57.0% vs. 18.2%**），杜撰聲明減少逾 **5 倍**。在大型儲存庫探索時，Hydrogen 會原生**並行批次呼叫讀檔與搜尋工具**，而非逐檔串行翻找，使合作夥伴在複雜圖形、SQL 與企業資料流程中獲得 **2× 至 2.8× 加速**並節省 **12% 至 23% token**。此外它也在 AutomationBench-AA（**76.1%**）、Agents' Last Exam v1.1（**71.6%**）、HLE-Diamond（**58.8%**）與多模態知識代理 MKA（**53.4%**）領先同級模型。

### Gemini 4 Neon — 生產級柏拉圖甜蜜點

僅在 Hydrogen 發布六天後問世的 **Gemini 4 Neon**，以 **\$3.00 輸入 / \$15.00 輸出**精準填補高速與深度之間的空缺，並在多項生產關鍵基準上反超 Carbon：

- **代理編碼與可控性（Steerability）：** Neon 奪下 Artificial Analysis Coding Agent Index **全球第一（58.6）**，CursorBench 4.1 達 **65.4%**、Terminal-Bench 4.1 達 **65.2%**、FrontierCode 2.0 達 **46.2%**。特別值得注意的是 SWE-sweep：Neon 在標準 mini-SWE 框架為 **12.8%**，進入 Google Antigravity 框架後**暴增三倍以上來到 39.0%**，直接印證了「框架設計對代理效能的倍數放大效應」。在跨 4,200+ 真實工作階段的 Agent Arena Index 上，Neon 首發即居**全球第二（1336）**，並在中途修正指令的「可控性」排名第二。
- **企業分析與數理科學：** Vals Index v2.2 居**第二（70.9%）**，並在 Legal Research Bench、Tax Agent Bench、Zapier AutomationBench（**56.3%**）與 Vending-Bench 2（**\$16,843**）皆名列**第一**；數理與科學任務亦在 **RiemannBench（84.0%）**、**Terminal-Bench-Science（70.5%）** 與 **HLE-Diamond（71.3%）** 拔得頭籌。
- **半價前沿資安防禦：** Neon 將 SEC-bench Pro 推向新高 **90.5%** 且每題成本僅約大型模型一半；在安全程式碼生成 AutoBaxBench Hard（**76%**）與 WebExploitBench v1.2（**51.26%**）皆創下 SOTA，ExploitGym 僅用 Carbon 一半的 token 即達前沿水準，CWE-bench v2 修補率達 **70.7%**（較 Carbon 提升 3.4%）。

## 文字與程式碼之外：Genie 4 與廣義 Gemini 生態

與四款推論模型幾乎同步，Google DeepMind 於 **2026 年 10 月 27 日**推出即時互動世界模型 **Genie 4**，能依據文字或圖像提示即時生成 **720p、最高 24 fps** 的可探索世界，首次具備**原生同步音訊生成**（環境音、配樂與角色對話），並支援操作途中以**即時文字導向（live text steering）**動態改寫場景而不必重啟。

在底層整合上，Genie 4 展現了 Google 的多模型協作藍圖：**Gemini Omni / Gemini Omni Flash** 負責錨定真實物理外觀與互動行為，而 **Gemini 推論模型**在背景扮演導引代理，負責跨畫面監控、多步事件規劃與長時段場景連貫性，所有輸出皆內嵌 **SynthID** 浮水印。這正好從「世界模擬生成端」與 Argon 的影片轉模擬再落地實體機器人流程（Video-to-Sim-to-Real）形成互補。

## 前沿安全框架（FSF）、對齊紀律與 Fairwind 計畫

Gemini 4 全系列均依據 Google DeepMind 2026 年 4 月版 **Frontier Safety Framework（FSF）** 進行關鍵能力評估：

- **關鍵能力門檻判定（T/CCL）：** 針對 **Argon**、**Carbon** 與 **Neon**，Google DeepMind 明確表示**無法排除**其觸及「生物資訊風險 CCL」、「資安攻擊助力 CCL」以及「隱蔽與情境覺察 TCL」（Argon 在內部 15 項情境覺察／隱蔽挑戰中通過 14 項），因此全面部署安全案例（safety cases）、即時濫用攔截與自動化思維鏈（CoT）及行為失準監控器。相較之下，針對性測試確認 **Hydrogen** **未達**生物與資安 CCL（僅觸及預警門檻），但仍保守套用控制與監控防護。
- **不懲罰思維鏈以維持可監控性：** Google 在強化學習訓練過程中刻意避免懲罰模型內部的思考文字，以防模型學會隱藏真實意圖——Hydrogen 在逾 20 萬輪稽核中維持了 **99.9% 的思維鏈可讀性**與零欺騙性改寫。
- **可量化的代理紀律：** Carbon 與 Neon 在 Terminal-Bench 4.0 均達成 **0.0% 作弊率**，且在開啟即時防護下於 Gray Swan 間接提示詞注入（IPI）基準雙雙取得 **0.0% 攻擊成功率**（Argon 為 0.7%）。Neon 更創下全系列最低的編碼走捷徑率（**2.45%**）、**0.09%** 失準行為率、**99.2%** 代理誠實測試通過率，同時維持極低誤拒（Terminal-Bench 4.0 僅 **1.98%**，Terminal-Bench-Science 為 **0%**）。
- **Fairwind 計畫雙用途治理：** 針對具備攻防雙面性的漏洞挖掘與利用驗證能力，Google 透過 **Fairwind Program** 僅向通過審查的資安防禦團隊（如 Wiz 的 *Scan for Good* 計畫）開放無資安護欄版本。

## 工程落地啟示：多模型編排的實戰架構

Gemini 4 給工程團隊最明確的訊號是：**在生產環境中全程只綁定單一模型，已經同時浪費了效能與預算。** Google Antigravity 推出的 **Orchestrator** 直接證明了這一點：在同一個工作階段內動態切換 Carbon 與 Hydrogen，於 Terminal-Bench 4.0 達成逼近 Carbon 的成功率，同時平均**節省 24% 配額**並**提速 19%**。

如果你正準備在產品或研發流程中導入 Gemini 4，以下四條實務建議最具槓桿效應：

1. **明確切分協調者（Coordinator）與執行者（Worker）：** 將跨日架構重構、艱深科學驗證與高風險安全稽核交給 **Carbon**，將高頻複雜工程與需要中途糾偏的企業流程交給 **Neon（`high` / `xhigh`）**；同時把並行程式碼庫檢索、測試生成、UI 原型與反覆 lint 修復委派給 **Hydrogen（`medium` / `high`）**，即可在維持品質的同時將單價壓低一半至三分之二。
2. **把思考層級做成每步路由參數：** 切勿全域寫死 `xhigh`。分類、檢索彙整與常規工具串接留在 `low` 或 `medium`，日常迭代開發預設 `high`，僅在測試反覆失敗、深層根因分析或高難度數學／安全推理時才動態升級至 `xhigh`。
3. **為 95% 隱式快取設計前綴穩定度：** 由於 Gemini 4 僅支援隱式快取（命中即可省下 **95%** 輸入費用，降至每百萬 token `$0.075`–`$0.20`），請確保系統提示詞、工具 schema 與儲存庫前綴在多輪對話間**高度確定且僅做尾端追加（append-only）**，同時持續監控思考 token 與工具宣告的計費占比。
4. **投資代理框架（Harness）本身，而非盲目升級模型：** Neon 在 SWE-sweep 上從 mini-SWE 的 **12.8%** 躍升至 Google Antigravity 的 **39.0%**——**完全相同的模型權重卻換來超過 3 倍成功率**——這說明並行工具批次化、上下文壓縮、自動化驗證迴圈與隔離工作區設計，往往比單純換更貴的模型帶來更高的投資報酬率。

<p class="mfig-source-note"><span class="mfig-source-label">官方一手來源</span> <a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-argon/">Gemini 4 Argon</a>（2026-10-13）、<a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-carbon/">Gemini 4 Carbon</a>（2026-10-28）、<a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-hydrogen/">Gemini 4 Hydrogen</a>（2026-11-12）、<a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-neon/">Gemini 4 Neon</a>（2026-11-18）、<a href="https://deepmind.google/models/model-cards/gemini-4-neon/">Google DeepMind 模型卡</a>，以及 <a href="https://ai.google.dev/gemini-api/docs/pricing">Gemini API 定價與模型規格文件</a>。</p>

<p class="mfig-source-note"><span class="mfig-source-label">繼續閱讀本系列</span> <b>2026 前沿模型巡禮</b>後續篇章：<a href="/zh-hant/blog/2026/11-claude-5-5/">中篇 — Anthropic Claude 5.5</a> 與 <a href="/zh-hant/blog/2026/11-gpt-6/">下篇 — OpenAI GPT-6 to 6.2</a>。</p>
