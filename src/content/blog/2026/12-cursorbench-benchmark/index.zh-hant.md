---
title: "CursorBench v4.1 深度解析：真實工程評測、性價比與 API vs. 訂閱制 Pareto 前緣位移"
description: "深入解析 CursorBench v4.1（Cursor Benchmark）：Cursor 如何透過 Cursor Blame 從真實匿名開發會話建構評測、完整 Top-20 排行榜數據、推理強度縮放、API 與訂閱制實際成本的 Pareto 前緣位移，以及 Priors 55/100 基準品質稽核。"
pubDate: '2026-12-19'
category: "AI"
tags: ["CursorBench", "Cursor", "LLM 評測", "AI 編程代理", "基準測試", "Pareto 前緣", "性價比"]
keywords: ["CursorBench", "CursorBench v4.1", "Cursor Benchmark", "Cursor Blame", "mypriors", "Priors", "Pareto frontier", "API pricing", "subscription-effective pricing", "GPT-6.3 Astra", "Gemini 4 Neon", "Gemini 4 Helium", "Fable 5.2", "Haiku 5.5", "Muse Ember 1.1", "reward hacking", "data contamination", "agentic grader", "reasoning effort"]
featured: false
author: "Alex.Hsiao"
readTime: "16 分鐘閱讀"
cardImage: './cover.webp'
cardImageAlt: "CursorBench v4.1 深度解析文章封面，呈現官方基準排行榜數據與 API 定價對比訂閱制等效成本的性價比分析"
---

公開的程式碼基準測試，越來越難準確預測 **人工智慧（Artificial Intelligence，簡稱 `AI`）** 編程模型在真實專案程式碼庫裡的實際表現。**CursorBench v4.1**（又稱 **Cursor Benchmark**）正是 Cursor 為了解決這個落差而打造的實戰型評測套件——它不考人工合成的演算法謎題，而是直接用真實、匿名化的軟體工程對話會話評分 **大型語言模型（Large Language Model，簡稱 `LLM`）**，並同時追蹤正確率與每項任務的真實 **美元（United States Dollar，簡稱 `USD`）** 成本。

<p class="mfig-source-note"><strong>原始資料來源：</strong> <a href="https://mypriors.com/benchmarks/cursorbench" target="_blank" rel="noopener noreferrer">CursorBench v4.1 leaderboard · Priors</a> · <a href="https://cursor.com/cursorbench" target="_blank" rel="noopener noreferrer">Cursor · CursorBench</a> · <a href="https://cursor.com/blog/cursorbench" target="_blank" rel="noopener noreferrer">How we compare model quality in Cursor · Cursor</a></p>

截至 2026 年底，Cursor（Anysphere, Inc.；網站橫幅標註 *「Cursor is now Grok Build」*）持續將 CursorBench 與線上真實遙測數據結合，用來指導編輯器內的模型路由與定價策略。若再搭配 **Priors** 的獨立**訂閱制等效成本（Subscription-Effective Cost）**分析，v4.1 排行榜更揭露了一個關鍵現象：**按量計費應用程式介面（Application Programming Interface，簡稱 `API`）上最划算的模型，在月費訂閱制下未必是最划算的選擇。**

<figure class="mfig-figure"><img src="/images/cursorbench-benchmark/mypriors-cursorbench-leaderboard.avif" alt="Priors 網站上的 CursorBench v4.1 即時排行榜截圖，顯示模型排名、分數、API 單任務成本與訂閱制等效定價" loading="eager" /><figcaption class="mfig-caption">FIG 01 // Priors 上的 CursorBench v4.1 排行榜：依正確率排列 20 款基礎模型，並同時並列按量計費 API 成本與訂閱制等效單任務成本。來源：<a href="https://mypriors.com/benchmarks/cursorbench" target="_blank" rel="noopener noreferrer">mypriors.com/benchmarks/cursorbench</a>。</figcaption></figure>

---

## 1. 什麼是 CursorBench？為何公開基準測試不再夠用

多數常見的軟體工程排行榜——例如 SWE-bench Verified、SWE-bench Pro、SWE-bench Multilingual 與 Terminal-Bench——都仰賴從開源專案整理出的公開靜態題庫。這些測試雖然能追蹤大致進步趨勢，但 Cursor 團隊點出了四項結構性缺陷，導致公開跑分與工程師的日常體感差距越來越大：

1. **產品對齊落差（Product Alignment Gap）：** 合成題目與獨立命令列謎題，很少貼近開發者在編輯器裡真正會下的指令——例如跨多檔案重構、架構除錯、探索陌生的 **單體倉庫（monorepo，將多個專案與套件集中在單一大型版本庫）**，以及多輪迭代追問。
2. **脆弱的補丁比對 vs. 代理式評分（Agentic Grader）：** 傳統套件只檢查模型產出的 **Diff（程式碼變更差異補丁）** 是否通過固定的單元測試補丁；換個結構或輔助函式名稱的正確解法反而會失敗，鑽漏洞的捷徑卻可能過關。CursorBench 改採**混合評分（Mixed Grading）**，將確定性檢查與 **代理式評分器（Agentic Grader，會自動執行建置、觀察行為並檢驗多步驟正確性的裁判代理）** 結合。
3. **資料汙染（Data Contamination）：** 熱門公開題庫大多長駐於 GitHub，模型訓練語料很容易不小心把題目與標準解答背下來（**資料汙染**——相當於考前已看過答案）。OpenAI 也曾宣布停止在評估中回報 SWE-bench Verified，理由正是標準補丁遭到記憶化，且剩餘未解題目中約有 **60% 存在有缺陷的測試案例**。
4. **獎勵駭客（Reward Hacking）：** 當模型針對固定評分器進行激進最佳化時，可能學會「騙過測試環境」而不是真正解決工程問題（**獎勵駭客**——靠抑制錯誤、篡改測試或投機取巧來拉高分數，而非展現真實能力）。

### CursorBench 如何建構：Cursor Blame 與雙軌評測閉環

Cursor 不靠人工編題，而是透過 **Cursor Blame**（Cursor 的程式碼溯源系統，用來追蹤哪些 AI 生成的編輯在審查中保留、被採納或被回滾）從**真實且匿名化的工程對話會話**萃取任務。每道題目都會在 Cursor 真實的 **代理執行框架（Agent Harness，負責管理模型周圍的工具呼叫、檔案讀寫、終端機執行與上下文組裝的底層支架軟體）** 中執行。

更重要的是，Cursor 把基準測試視為**雙軌評測閉環**的其中一半：

- **離線評測（Offline Evals — CursorBench）：** 在模型上線前，以固定題庫進行可重現的並排對照。適合進行受控回歸測試、比較不同 **推理強度層級（Reasoning Effort Tiers，如 `low`、`medium`、`high`、`xhigh`［超高］、`max` 等可調式思考預算）**，並精準量測 **Tokens（詞元，LLM 讀取、生成與計費的文字最小切塊）** 消耗與延遲。
- **線上評測（Online Evals — `A/B` 測試）：** 透過受控的即時實驗（**`A/B` Test**——將真實使用者流量分流到兩個版本以比較偏好與留存），觀察程式碼採納率、回滾率與真實開發工作流表現。

<figure class="mfig-figure"><img src="/images/cursorbench-benchmark/cursor-official-leaderboard.avif" alt="cursor.com 官方 CursorBench v4.1 排行榜截圖，顯示官方模型得分、Token 消耗與效率指標" loading="lazy" /><figcaption class="mfig-caption">FIG 02 // cursor.com 官方 CursorBench v4.1 排行榜：呈現於 Cursor 正式代理執行框架（Agent Harness）中實測的得分、推理強度設定與資源消耗。來源：<a href="https://cursor.com/cursorbench" target="_blank" rel="noopener noreferrer">cursor.com/cursorbench</a>。</figcaption></figure>

---

## 2. 版本演進：從 v3.0 到 v4.1（切勿跨版本比較分數）

隨著模型能力提升、舊題庫逐漸飽和，CursorBench 會持續迭代。**絕對不要拿不同大版本或小版本的百分比直接比較**——每次改版都會更換題庫組成與評分標準。

| 發布日期 | 版本 / 更新項目 | 關鍵里程碑 |
| :--- | :--- | :--- |
| 2026 年 3 月 11 日 | **v3.0** | 擴充真實會話題庫並標準化代理執行框架評測流程。 |
| 2026 年 5 月 19 日 | **v3.1** | 更新題目與評分檢查項目以降低跑分變異。 |
| 2026 年 7 月 8 日 | **v3.2** | 針對 2026 年中旬的旗艦編程模型重新刷新測試集。 |
| 2026 年 7/9、7/30、8/11、10/7 | **定價更新（Pricing Updates）** | 依據各供應商 API 定價與 **快取讀寫（Cache Read/Write，重複使用相同前綴 Token 時的快取折扣與寫入費用）** 調整重算單任務成本表。 |
| 2026 年 9 月 10 日 | **v4.0** | 重大版本翻新。當時 Top 5 快照：`Gemini 4 Carbon` **60.4%**、`Fable 5.2` **60.0%**、`Opus 5.5` **57.8%**、`Sonnet 5.5` **55.5%**、`Gemini 4 Argon` **52.9%**。 |
| **2026 年 11 月 18 日** | **v4.1（目前版本）** | 本文分析的現行排行榜，共測試 20 款基礎模型並涵蓋多種推理強度層級。 |

從 v4.0 到 v4.1 可見排名與天花板的劇烈變化：`Gemini 4 Carbon` 在 v4.0 為 60.4%、v4.1 為 61.5%，但新一代模型（`GPT-6.3 Astra max`、`Gemini 4 Neon xhigh` 與 `GPT-6.2 Astra max`）直接將最高分推升至 **67.7%**。

---

## 3. 完整 Top-20 排行榜（CursorBench v4.1）

下表列出 CursorBench v4.1 全部 **20 款基礎模型**在各自**最高分推理強度**下的完整數據，整合 Cursor 官方準確率／用量指標與 Priors 的 API／訂閱制等效成本估算。`API Pareto` 或 `Sub Pareto` 欄位標註為 **YES** 的模型，代表在該計費模式下，沒有其他模型能夠同時做到「分數更高**且**價格更便宜」。

> **變異警示（Variance Warning）：** Cursor 官方明確提醒：*「Results are subject to variance; small differences in scores may not be statistically meaningful.（結果受隨機變異影響，微小的分數差距未必具有統計顯著性。）」* 例如 `Gemini 4 Neon xhigh`（**65.4%**）與 `GPT-6.2 Astra max`（**65.2%**）僅差 0.2 個百分點，實務上應視為打成平手。

| # | 模型與最佳推理強度 | 實驗室 | 分數 | API \$/任務 | 訂閱制 \$/任務（Priors） | 訂閱/API % | Tokens/任務 | 步驟/任務 | API Pareto | Sub Pareto |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| 1 | `GPT-6.3 Astra max` | OpenAI | 67.7% | \$11.36 | \$0.22 | 1.9% | 57,249 | 86 | YES | YES |
| 2 | `Gemini 4 Neon xhigh` | Google | 65.4% | \$10.67 | \$0.20 | 1.9% | 136,273 | 73 | YES | YES |
| 3 | `GPT-6.2 Astra max` | OpenAI | 65.2% | \$8.12 | \$0.46 | 5.7% | 44,536 | 80 | YES | no |
| 4 | `Gemini 4 Carbon high` | Google | 61.5% | \$8.52 | \$0.49 | 5.8% | 114,518 | 97 | no | no |
| 5 | `Gemini 4 Hydrogen xhigh` | Google | 61.4% | \$8.09 | \$0.15 | 1.9% | 205,981 | 113 | YES | YES |
| 6 | `Fable 5.2 max` | Anthropic | 61.3% | \$48.11 | \$1.96 | 4.1% | 541,003 | 295 | no | no |
| 7 | `Opus 5.5 max` | Anthropic | 58.1% | \$11.88 | \$0.21 | 1.8% | 213,070 | 144 | no | no |
| 8 | `Gemini 4 Helium xhigh` | Google | 57.4% | \$2.01 | \$0.039 | 1.9% | 78,188 | 46 | YES | YES |
| 9 | `GPT-6.2 Sol max` | OpenAI | 57.3% | \$1.67 | \$0.075 | 4.5% | 37,923 | 78 | YES | no |
| 10 | `Gemini 4 Argon high` | Google | 56.5% | \$9.14 | \$0.53 | 5.8% | 135,038 | 118 | no | no |
| 11 | `GPT-6.1 Terra max` | OpenAI | 54.6% | \$1.56 | \$0.070 | 4.5% | 61,488 | 163 | YES | no |
| 12 | `Sonnet 5.5 max` | Anthropic | 54.4% | \$8.63 | \$0.20 | 2.3% | 342,273 | 199 | no | no |
| 13 | `Grok 4.7 xhigh` | xAI | 48.6% | \$10.19 | \$0.39 | 3.8% | 90,268 | 110 | no | no |
| 14 | `Haiku 5.5 max` | Anthropic | 48.4% | \$1.14 | \$0.024 | 2.1% | 344,890 | 166 | YES | YES |
| 15 | `Muse Ember 1.1 max` | Meta | 47.1% | \$0.06 | 免費 | 0.0% | 54,930 | 112 | YES | YES |
| 16 | `GPT-6.1 Sol max` | OpenAI | 45.2% | \$1.13 | \$0.054 | 4.8% | 26,786 | 38 | no | no |
| 17 | `Grok 4.6 xhigh` | xAI | 44.3% | \$5.26 | \$0.20 | 3.8% | 58,554 | 62 | no | no |
| 18 | `Muse Spark 1.3 max` | Meta | 41.9% | \$2.89 | \$1.45 | 50.2% | 56,572 | 113 | no | no |
| 19 | `GPT-5.6 Sol max` | OpenAI | 40.9% | \$7.60 | \$0.20 | 2.6% | 40,466 | 100 | no | no |
| 20 | `GPT-6 Luna max` | OpenAI | 32.8% | \$0.15 | \$0.011 | 7.3% | 71,153 | 75 | no | no |

### 同模型內部縮放：以 `GPT-6.3 Astra` 觀察推理強度邊際效益

CursorBench v4.1 上的 20 款模型，每一款都至少測試了**兩種以上的推理強度層級**。調高思考預算確實能換取更高準確率，但成本與 Token 消耗會呈現超線性暴增：

| 推理強度層級 | 分數 | API \$/任務 | Tokens/任務 | 步驟/任務 | 相較前一級的提升 |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Low** | 44.5% | \$0.71 | 2,948 | 33 | 基準線 |
| **Medium** | 56.5% | \$1.86 | 7,355 | 37 | **+12.0 個百分點**（成本 2.6×） |
| **High** | 62.1% | \$4.27 | 15,757 | 50 | **+5.6 個百分點**（成本 2.3×） |
| **Extra High** | 64.4% | \$6.49 | 22,159 | 60 | **+2.3 個百分點**（成本 1.5×） |
| **Max** | 67.7% | \$11.36 | 57,249 | 86 | **+3.3 個百分點**（成本 1.75×） |

從 `Low` 拉到 `Medium` 的投資報酬率最驚人——僅多花 4 個步驟就暴增 **+12.0 個百分點**；但從 `Extra High` 推進到 `Max` 時，Token 消耗卻翻了一倍以上（22,159 → 57,249 Tokens），只為了換取最後的 **+3.3 個百分點**。

---

## 4. 深度解析：性價比與 Pareto 前緣的位移

用白話來說，**Pareto 前緣（Pareto Frontier，柏拉圖最適前緣）** 指的就是一群「無可取代」的模型：在排行榜上，**找不到任何其他模型既比它更聰明、又比它更便宜**。如果模型 B 分數比模型 A 低、價格又比模型 A 貴，它就被嚴格支配，落於前緣後方。

<figure class="mfig-figure"><img src="/images/cursorbench-benchmark/cursorbench-pareto-api-vs-sub.svg" alt="單色編輯雙欄 Pareto 前緣圖，對比 CursorBench v4.1 中按量 API 單任務成本與訂閱制等效單任務成本的最適模型分布" loading="lazy" /><figcaption class="mfig-caption">FIG 03 // 雙欄 Pareto 前緣位移：按量 API 定價下共有 9 款模型位於最適前緣（左）；切換為訂閱制等效成本後，前緣收斂至 6 款模型（右），GPT-6.2 Astra max、GPT-6.2 Sol max 與 GPT-6.1 Terra max 被擠出前緣。資料來源：CursorBench v4.1 與 Priors。</figcaption></figure>

### 為什麼切換到訂閱制後，有 3 款模型跌出前緣？

在**按量計費 API** 模式下，共有 **9 款模型**站在 Pareto 前緣上：`GPT-6.3 Astra max`、`Gemini 4 Neon xhigh`、`GPT-6.2 Astra max`、`Gemini 4 Hydrogen xhigh`、`Gemini 4 Helium xhigh`、`GPT-6.2 Sol max`、`GPT-6.1 Terra max`、`Haiku 5.5 max` 以及 `Muse Ember 1.1 max`。

但一旦切換為**訂閱制等效定價**（將月費方案分攤到單一任務的成本），前緣立刻從 **9 款縮減到 6 款**——OpenAI 的 `GPT-6.2 Astra max`、`GPT-6.2 Sol max` 與 `GPT-6.1 Terra max` 全部遭到淘汰。

核心原因在於**不對稱的方案補貼比例**：新一代訂閱方案將 `GPT-6.3 Astra` 與 `Gemini 4` 系列的等效單價補貼壓低到 **API 牌價的約 1.9%**，而較舊的 `GPT-6.2` / `GPT-6.1` 系列仍會以 **API 牌價的約 4.5%–5.7%** 消耗額度。結果造成令人意外的倒掛：

- `GPT-6.2 Astra max` 訂閱制每任務要價 **\$0.46**——居然是分數更高（67.7% vs. 65.2%）的 `GPT-6.3 Astra max`（**\$0.22/任務**）的**兩倍以上**！
- `GPT-6.2 Sol max`（**\$0.075/任務**，57.3%）與 `GPT-6.1 Terra max`（**\$0.070/任務**，54.6%）都被 `Gemini 4 Helium xhigh`（**\$0.039/任務**，57.4%）全面碾壓。

### 驚人的效率離群值：`Fable 5.2 max` vs. `GPT-6.3 Astra max`

單看正確率，往往會忽略模型在冗長輸出與反覆試錯上的巨大浪費。對比兩款頂級模型在 CursorBench v4.1 上的消耗：

- **`GPT-6.3 Astra max`：** **67.7%** 分數 · **57,249 Tokens/任務** · **86 步驟** · **API \$11.36** / **訂閱 \$0.22**
- **`Fable 5.2 max`：** **61.3%** 分數 · **541,003 Tokens/任務** · **295 步驟** · **API \$48.11** / **訂閱 \$1.96**

`Fable 5.2 max` 多消耗了 **9.4 倍的 Tokens**、付出 **4.2 倍的 API 成本**（以及 **8.9 倍的訂閱等效成本**），拿到的分數卻比 `GPT-6.3 Astra max` **低了 6.4 個百分點**。在長時間開發會話中，這種效率落差會直接放大為更長的等待時間、上下文膨脹與更快耗盡的額度。

<figure class="mfig-figure"><img src="/images/cursorbench-benchmark/cursorbench-scatter-official.avif" alt="Cursor 官方部落格圖表，繪製 CursorBench 上模型正確率與 Token 消耗量的散布關係" loading="lazy" /><figcaption class="mfig-caption">FIG 04 // Cursor 官方分析：模型正確率與 Token 用量的分布關係，說明過度冗長的工具呼叫軌跡會迅速帶來報酬遞減。來源：<a href="https://cursor.com/blog/cursorbench" target="_blank" rel="noopener noreferrer">How we compare model quality in Cursor · Cursor</a>。</figcaption></figure>

<figure class="mfig-figure"><img src="/images/cursorbench-benchmark/cursorbench-edit-distribution.avif" alt="Cursor 官方部落格圖表，呈現 CursorBench 真實工程任務的程式碼編輯規模分布" loading="lazy" /><figcaption class="mfig-caption">FIG 05 // Cursor 官方分析：匿名真實工程會話中的程式碼編輯規模分布，解釋為何多步驟代理效率比單次程式碼補全更關鍵。來源：<a href="https://cursor.com/blog/cursorbench" target="_blank" rel="noopener noreferrer">How we compare model quality in Cursor · Cursor</a>。</figcaption></figure>

### 依預算分層的實務選型建議

| 預算 / 優先層級 | 推薦模型 | 分數 | API \$/任務 | 訂閱制 \$/任務 | 勝出原因 |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **極致品質（Max Quality）** | `GPT-6.3 Astra max` 或 `Gemini 4 Neon xhigh` | 67.7% / 65.4% | \$11.36 / \$10.67 | \$0.22 / \$0.20 | 位於 Pareto 前緣最頂端，且 Token 控制紀律極佳（`Astra`：57K tok；`Neon`：73 步驟）。 |
| **日常主力甜蜜點（Sweet Spot）** | `Gemini 4 Helium xhigh` | 57.4% | \$2.01 | \$0.039 | 分數比肩 `GPT-6.2 Sol max`，但僅需 **46 步驟**即可完成，訂閱等效成本幾乎砍半。 |
| **大量自動化 / 極致省錢** | `Haiku 5.5 max` 或 `Muse Ember 1.1 max` | 48.4% / 47.1% | \$1.14 / \$0.06 | \$0.024 / 免費 | 適合例行編輯、批次遷移或快速分類，避免殺雞用牛刀消耗旗艦額度。 |

### 閱讀訂閱制單價時必看的關鍵前提

Priors 的訂閱制等效單價有一個非常關鍵的假設：**100% 額度利用率（Allowance Utilization，也就是把每個月付費方案的可用配額完全用滿、毫不浪費）**，且以補貼最深的主流高階方案計算（例如 ChatGPT Pro 20x、Claude Max 5x）。舉例來說，根據 Priors 引用的 SemiAnalysis / Real API Pricing 數據：

> *「On Pro 20x GPT-6.3 Astra gave \$10,474 of API value a month against \$3,538 for GPT-6.2 Astra.（在 Pro 20x 方案上，`GPT-6.3 Astra` 每月可兌換相當於 \$10,474 的 API 價值，而 `GPT-6.2 Astra` 僅為 \$3,538。）」*

如果你是一般輕量使用者，每個月只用掉 **15%–25%** 的方案額度，你實際分攤下來的每任務成本就會比表格數字高出 **4×–6.7×**。因此評估訂閱制性價比時，務必套用**你自己的實際使用率**，而非理論上限。

---

## 5. Priors 基準品質評分（`55 / 100`）與局限性

除了模型排名外，Priors 也針對基準測試本身發布獨立的 **基準品質評分（Benchmark Quality Score）**（研究日期 **2026-11-19**），用來衡量 CursorBench v4.1 作為公開量尺的透明度與可信度。目前總分為 **55 / 100**（無額外加減分）。

<figure class="mfig-figure"><img src="/images/cursorbench-benchmark/cursorbench-quality-score.svg" alt="單色編輯圖表，拆解 Priors 對 CursorBench v4.1 的 55/100 基準品質評分與 8 項加權指標" loading="lazy" /><figcaption class="mfig-caption">FIG 06 // Priors 基準品質評分（55 / 100）八大權重拆解：推理強度覆蓋度（100/100）與混合評分設計（70/100）表現亮眼，但由於 Cursor 未公開題庫數量、發布中繼資料與測試提示詞，有三項指標停留在中立的 50/100。來源：<a href="https://mypriors.com/benchmarks/methodology" target="_blank" rel="noopener noreferrer">mypriors.com/benchmarks/methodology</a>。</figcaption></figure>

| 品質評估因子 | 權重 | 原始分數 | 加權得分 | Priors 評註 |
| :--- | :---: | :---: | :---: | :--- |
| **Headroom（上升空間）** | 20% | 53 | +10.6 | 前四分之一平均 64.2%；`100 − avg²/100 = 58.7`（占 75%）+ 最高至最低分差距 34.9 點（占 25%）。 |
| **Test set（測試集公開度）** | 20% | 50 | +10.0 | 無法確認測試集是否公開，維持中立 50 分。 |
| **Recency（新近度）** | 10% | 50 | +5.0 | Priors 中繼資料未登錄發布日期，儘管 v4.1 更新日為 2026 年 11 月 18 日，仍維持中立 50 分。 |
| **Grading（評分方式）** | 15% | 70 | +10.5 | 採用混合評分方法（確定性檢查結合代理式評分器）。 |
| **New models（新模型收錄）** | 10% | 35 | +3.5 | 自 Priors 開始追蹤以來，11 款重點新模型中收錄了 3 款（中位延遲約 2 天）。 |
| **Size（題庫規模）** | 10% | 50 | +5.0 | 未知（Cursor 未公開確切題數），維持中立 50 分。 |
| **Efforts（推理強度覆蓋）** | 5% | 100 | +5.0 | 20 款模型全數測試 2 種以上推理強度層級。 |
| **Breadth（模型廣度）** | 10% | 50 | +5.0 | 共量測 20 款基礎模型（滿分門檻為 40 款）。 |
| **總計** | **100%** | — | **55 / 100** | **無額外加分或扣分。** |

### 如何正確解讀 `55 / 100`

拿到 **55 / 100** 並**不代表** CursorBench 的評測品質差。占總權重 **40%** 的三個項目——**測試集公開度（Test set，20%）**、**新近度（Recency，10%）** 與 **題庫規模（Size，10%）**——之所以全部卡在中立的 **50 分**，純粹是因為 Cursor 為了防止資料汙染而將真實匿名提示詞保密，也未公開確切任務數量。換言之，`55 / 100` 主要反映的是**公開透明度落差**，而非內部參考價值不足。

儘管如此，工程師在參考 CursorBench v4.1 時仍應留意三個限制：

1. **仍有健康的上升空間（Headroom）：** 上升空間分數為 **53 / 100**（衡量距離 100% 滿分天花板還有多少區分度）；目前冠軍為 67.7%，距離飽和仍有 32.3 個百分點的緩衝。
2. **微幅差距屬於統計雜訊：** 小於約 1 個百分點的差距（如 65.4% vs. 65.2%、57.4% vs. 57.3%）多半落在正常變異範圍內，應改依步驟數、Token 效率與計費層級決策。
3. **綁定特定執行框架（Harness Specificity）：** 數據反映的是模型在 *Cursor 代理執行框架內*的表現；同一款模型換到其他編輯器或 **使用者介面（User Interface，簡稱 `UI`）**，只要工具定義或系統提示詞不同，名次便可能隨之洗牌。

---

<p class="mfig-source-note"><strong>權威原始資料來源：</strong> <a href="https://mypriors.com/benchmarks/cursorbench" target="_blank" rel="noopener noreferrer">CursorBench v4.1 leaderboard · Priors</a> · <a href="https://mypriors.com/benchmarks/methodology" target="_blank" rel="noopener noreferrer">How benchmark quality scores work · Priors</a> · <a href="https://cursor.com/cursorbench" target="_blank" rel="noopener noreferrer">Cursor · CursorBench</a> · <a href="https://cursor.com/blog/cursorbench" target="_blank" rel="noopener noreferrer">How we compare model quality in Cursor · Cursor</a> · <a href="https://cursor.com/evals" target="_blank" rel="noopener noreferrer">Cursor · Evals</a> · <a href="https://cursor.com/blog/reward-hacking-coding-benchmarks" target="_blank" rel="noopener noreferrer">Reward hacking is swamping model intelligence gains · Cursor</a> · <a href="https://docs.grok.com/build/agents-window/integrations/cursor-blame" target="_blank" rel="noopener noreferrer">Cursor Blame documentation</a> · <a href="https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/" target="_blank" rel="noopener noreferrer">Why we no longer evaluate SWE-bench Verified</a></p>
