---
title: "Mistral 5：歐洲大模型的聖誕節攻勢"
description: "Mistral AI 與 NVIDIA 於 2026 年 12 月 17 日推出 Mistral 5（代號 NemoChonks）預覽版：Flash（422B-A24B）與 Nano（95B-A7B），具備 1M 上下文、GDP 線性注意力混合架構、內建 3-token MTP、完整基準測試、API 定價與單卡 vLLM 自架指南。"
pubDate: 2026-12-19T12:10:00+01:00
category: "AI"
tags: ["Mistral 5", "NemoChonks", "Mistral 5 Flash", "Mistral 5 Nano", "Mistral AI", "NVIDIA", "Nemotron Coalition", "MoE", "Open-Weight", "LLM", "Benchmark", "Cybersecurity", "vLLM", "MXFP4", "Agentic Coding", "AI"]
featured: false
author: "Alex.Hsiao"
readTime: "9 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "Mistral 5：歐洲大模型的聖誕節攻勢編輯封面，呈現 Mistral 5 Flash 與 Nano（NemoChonks）雙模型"
---

# Mistral 5：歐洲大模型的聖誕節攻勢

2026 年 12 月 17 日——距離聖誕節僅剩一週、距離 10 月發布的 Mistral Large 4 也才十週——Mistral AI 拋出 **Mistral 5** 公開預覽版，官方暱稱為 **NemoChonks**，標語寫著 *"Worth the weight."*（名副其實的重量級表現）。這組模型包含兩款從頭聯合預訓練的多模態稀疏 **MoE（Mixture-of-Experts，混合專家模型）**：**Mistral 5 Flash**（總參數 422.1B、啟動參數 24.1B）與 **Mistral 5 Nano**（總參數 95.2B、啟動參數 6.7B），由 Mistral 與 NVIDIA 在 **Nemotron Coalition** 框架下透過 **NVIDIA DSX AI Factory Platform** 共同預訓練，再由 Mistral 獨立完成後訓練。必須誠實補充，Mistral 官方文章並未逐字寫出「聖誕節」一詞；但在聖誕前一週同步開源兩款模型，並直言要讓歐洲與美國在開放權重前緣領先中國或至少並駕齊驅，這無疑就是一場 **歐洲大模型的聖誕節攻勢**。

<p class="mfig-source-note"><span class="mfig-source-label">原文來源</span> <a href="https://mistral.ai/news/mistral-5/" target="_blank" rel="noopener noreferrer">Mistral 5. Nano and Flash</a> · <a href="https://huggingface.co/mistralai/NemoChonk-Flash-422B-A24B-Preview" target="_blank" rel="noopener noreferrer">mistralai/NemoChonk-Flash-422B-A24B-Preview · Hugging Face</a> · <a href="https://huggingface.co/mistralai/NemoChonk-Nano-95B-A7B-Preview" target="_blank" rel="noopener noreferrer">mistralai/NemoChonk-Nano-95B-A7B-Preview · Hugging Face</a> · <a href="https://docs.mistral.ai/models/mistral-5-flash" target="_blank" rel="noopener noreferrer">Mistral 5 Flash | Mistral documentation</a> · <a href="https://docs.mistral.ai/models/mistral-5-nano" target="_blank" rel="noopener noreferrer">Mistral 5 Nano | Mistral documentation</a></p>

## 為何時機關鍵：兩款模型，一個宣示

過去一年，開源權重排行榜被 700B 到 2.8T 參數的巨獸佔據——展示效果驚人，但要在企業 **VPC（Virtual Private Cloud，虛擬私有雲）** 或主權資料中心部署卻代價高昂。Mistral 透過 NemoChonks 押注的是 **每單位參數與每美元的智慧密度**：

- **Mistral 5 Flash**（`422.1B` 總參 / `24.1B` 啟動）在 Artificial Analysis（AA）Intelligence Index v5.0.2 拿下 **40.4 分**，與 DeepSeek V4.1 Flash 1214（40.6）幾乎打平，體積卻不到 Mistral Large 4 的一半，更遠小於破兆參數的對手。
- **Mistral 5 Nano**（`95.2B` 總參 / `6.7B` 啟動）能直接塞進 **單張 H100 或 H200 GPU**，在 Mistral 內部單體儲存庫（monorepo）測試中比 Mistral Large 4 快 **超過 15 倍**，整體智慧分數更贏過 Inkling 2 Small（594B）、Tencent Hy4（774B）與 Qwen3.8-Flash-Next（125B）。三年前 Mistral 7B 證明小模型能越級打怪，Nano 正是它的正統繼承者。

<figure class="mfig">
  <img src="/images/mistral-5/mistral-5-pareto-cost.zh-hant.svg" alt="Pareto 前緣散佈圖：比較 Mistral 5 Nano、Mistral 5 Flash 與其他開源模型在 Artificial Analysis Intelligence Index v5.0.2 分數與總評估成本（美元對數刻度）" width="960" height="440" loading="eager" />
  <figcaption>圖 1 — Artificial Analysis Intelligence Index v5.0.2 智慧分數與總成本（對數刻度，美元）的 <strong>Pareto 前緣（Pareto frontier，指在成本與效能間無其他模型能同時更便宜又更強的邊界）</strong>。來源：<a href="https://mistral.ai/news/mistral-5/" target="_blank" rel="noopener noreferrer">Mistral 5. Nano and Flash</a>。</figcaption>
</figure>

## 架構與完整規格

兩款模型皆無依賴既有基底模型，直接以雙階段 70/30 資料課程在 NVIDIA DSX AI Factory Platform 上從零預訓練（Nano 使用 Megatron 框架）。注意力層採用 **GDP 線性注意力混合架構（GDP linear-attention hybrid）**，結合線性注意力的吞吐量與稀疏 **MQA（Multi-Query Attention，多查詢注意力）** 的長距離回想能力，並搭配 **shortcut MoE** 路由與從零訓練、直接內建於權重檔中的 **3-token MTP（Multi-Token Prediction，多詞元預測投機解碼）**。最佳化器採用 **Muon**（正交化動量最佳化器；GDP 路由器使用 AdamW），以 **MXFP8（微縮放 8 位元浮點數）** 訓練，並以 **MXFP4（微縮放 4 位元浮點數）** 格式釋出，推論框架可自動偵測量化規格。

| 規格項目 | Mistral 5 Flash（Preview） | Mistral 5 Nano（Preview） |
| :--- | :--- | :--- |
| **Hugging Face 權重** | `NemoChonk-Flash-422B-A24B-Preview`（約 241 GiB MXFP4） | `NemoChonk-Nano-95B-A7B-Preview`（約 58 GiB MXFP4） |
| **API 模型 ID** | `mistral-5-flash` | `mistral-5-nano` |
| **參數（總參 / 啟動）** | 422.1B / 24.1B | 95.2B / 6.7B |
| **子層數（Sublayers）** | 92 | 72 |
| **MoE 路由** | 512 路由專家（top-10）+ 1 共享專家，shortcut MoE | 512 路由專家（top-10）+ 1 共享專家，shortcut MoE |
| **注意力與投機解碼** | GDP 線性注意力混合 + 稀疏 MQA、3-token MTP | GDP 線性注意力混合 + 稀疏 MQA、3-token MTP |
| **視覺編碼器** | 1.6B Pixtral（原生解析度最高 1540 px） | 1.6B Pixtral（原生解析度最高 1540 px） |
| **最佳化器 / 精度** | Muon（GDP 路由器用 AdamW）；MXFP8 訓練 / MXFP4 權重 | Muon（GDP 路由器用 AdamW）；MXFP8 訓練 / MXFP4 權重 |
| **分詞器與語言** | `n4-v6`（約 262k 詞彙量），約 50 種語言 | `n4-v6`（約 262k 詞彙量），約 50 種語言 |
| **上下文 / 最大輸出** | 1M tokens（`1,048,576`） / 256K 最大輸出 | 1M tokens（`1,048,576`） / 256K 最大輸出 |
| **推理強度（Reasoning Effort）** | `low` / `high`（預設） / `max` | `low` / `high`（預設） / `max` |
| **硬體需求（TP = 張量並行）** | 8×H100（`TP=8`）、4×H200（`TP=4`）、2×B200 或 2×B300 | 1×H100 或 1×H200（`TP=1`） |
| **API 定價（每百萬 tokens）** | 輸入 \$0.21 / 快取輸入 \$0.025 / 輸出 \$0.60 | 輸入 \$0.105 / 快取輸入 \$0.0125 / 輸出 \$0.30 |
| **授權條款** | Mistral 5 Ecosystem Open-Weight License | Mistral 5 Ecosystem Open-Weight License |

**授權重點提醒：** **Mistral 5 Ecosystem Open-Weight License** 是修改版 MIT 授權，大多數團隊可免費商用、非商用、測試與跑基準。但若經營 **MaaS（Model-as-a-Service，模型即服務）** 託管業務，或所屬組織年營收 **超過 \$1B（10 億美元）**，則需與 Mistral 另行簽署協議。若企業想用私有智慧財產權與內部資料微調客製模型，則可搭配 **Mistral Forge**。

## 綜合智慧：AA Intelligence Index v5.0.2

在綜合性的 **Artificial Analysis Intelligence Index v5.0.2** 中，Flash 與 Nano 在開放權重模型裡拿下前五名中的兩個席次。有一處官方來源小差異值得標註：Mistral 部落格圖表顯示 Nano 為 **35.6**，而 Hugging Face 模型卡表格標示為 **35.7**（應為細項加權四捨五入差異）。

### Flash 對決前緣開源模型

| 基準測試項目 | Mistral 5 Flash (Max) | DeepSeek V4.1 Flash 1214 (Max) | GLM-5.3 | Amazon Ergo |
| :--- | :---: | :---: | :---: | :---: |
| **Intelligence Index 總分** | 40.4 | **40.6** | 31.3 | 38.0 |
| AA-Briefcase v1.1 | **58.7** | 56.8 | 49.9 | 56.5 |
| AutomationBench-AA | 71.4 | **73.4** | 62.2 | 69.0 |
| GDP.pdf | **27.0** | 22.8 | 11.2 | 16.2 |
| FrontierCode 2.0-AA | 24.9 | 28.4 | 21.6 | **28.8** |
| Terminal-Bench 4.1 | 44.4 | **53.0** | 40.9 | 49.0 |
| Terminal-Bench-Science 0.1 | 22.9 | **30.5** | 9.5 | 19.5 |
| CritPt v2 Hard | **53.5** | 42.0 | 33.5 | 38.0 |
| AA-Omniscience v1.1 Accuracy | 36.7 | **38.8** | 32.3 | 34.0 |
| AA-Omniscience v1.1 Non-hallucination | 54.9 | 35.8 | 61.1 | **77.4** |
| HLE-Diamond | 32.7 | **33.1** | 17.9 | 20.5 |

### Nano 對決中小型開源模型

| 基準測試項目 | Mistral 5 Nano (Max) | Inkling 2 Small (594B) | Qwen4 35B A3B (xhigh) | Qwen3.8-Flash-Next (125B) |
| :--- | :---: | :---: | :---: | :---: |
| **Intelligence Index 總分** | **35.7*** | 30.7 | 24.7 | 28.2 |
| AA-Briefcase v1.1 | **54.6** | 51.4 | 49.4 | 53.2 |
| AutomationBench-AA | **70.2** | 45.6 | 57.9 | 55.9 |
| GDP.pdf | 23.6 | **25.2** | 15.6 | 15.6 |
| FrontierCode 2.0-AA | **28.2** | 25.4 | 16.1 | 27.1 |
| Terminal-Bench 4.1 | **32.8** | 13.6 | 21.2 | 24.2 |
| Terminal-Bench-Science 0.1 | **18.1** | 5.7 | 5.2 | 7.1 |
| CritPt v2 Hard | **40.0** | 35.0 | 13.5 | 24.5 |
| AA-Omniscience v1.1 Accuracy | 19.7 | **33.8** | 18.9 | 23.5 |
| AA-Omniscience v1.1 Non-hallucination | **82.4** | 73.3 | 79.6 | 53.2 |
| HLE-Diamond | 24.6 | **28.7** | 11.1 | 16.3 |

*註：Hugging Face 模型卡表格標示 35.7，Mistral 5 部落格圖表顯示 35.6。*

<figure class="mfig">
  <img src="/images/mistral-5/mistral-5-small-medium-benchmarks.zh-hant.svg" alt="跨領域分組長條圖：比較 Mistral 5 Nano 與 Flash 相對其他中小型開源模型在 AutomationBench-AA、GDP.pdf、FrontierCode 2.0 與 Cyber Index 的表現" width="960" height="460" loading="lazy" />
  <figcaption>圖 2 — 跨領域比較：Mistral 5 Nano（總參 95.2B、啟動 6.7B）在自動化、程式碼、文件推理與防禦型資安均穩定領先體積更大的同級模型。來源：<a href="https://mistral.ai/news/mistral-5/" target="_blank" rel="noopener noreferrer">Mistral 5. Nano and Flash</a> 與 Hugging Face 模型卡。</figcaption>
</figure>

## 真實工程寫程式：「用 Mistral 加速 Mistral」

公開程式基準很容易飽和，因此 Mistral 直接從自家 monorepo 取出 **200 個已合併且未納入訓練的 PR（Pull Request，拉取請求）**，轉成可驗證任務，並以 **Pass@1**（第一次嘗試即通過的比例）評估。過去一年內，解題率從 **6%**（Devstral 2）躍升到 **60%**（10 月的 Mistral Large 4），再到 **77%**（Mistral 5 Flash）——而 Nano 表現贏過 Large 4，速度還快超過 15 倍。

<figure class="mfig">
  <img src="/images/mistral-5/mistral-5-monorepo-prs-pass1.avif" alt="Mistral 官方長條圖：比較 Mistral 5 Nano、Mistral 5 Flash、Mistral Large 4、DeepSeek V4.1 Flash 與 Claude Opus 5.5 在 Monorepo PRs Pass@1 的表現" width="1200" height="784" loading="lazy" />
  <figcaption>圖 3 — Mistral Monorepo PRs（<code>Pass@1</code>）：200 個保留未訓練的真實 PR 任務。Flash 達 77%，與 DeepSeek V4.1 Flash 打平並逼近 Claude Opus 5.5。來源：<a href="https://mistral.ai/news/mistral-5/" target="_blank" rel="noopener noreferrer">Mistral 5. Nano and Flash</a>。</figcaption>
</figure>

<figure class="mfig">
  <img src="/images/mistral-5/mistral-5-prs-trajectory.avif" alt="Mistral 官方趨勢圖：追蹤從 Devstral 2、Medium 3.5、Large 4 到 Mistral 5 Nano 與 Flash 的 monorepo PR 落地準確率曲線" width="1200" height="870" loading="lazy" />
  <figcaption>圖 4 — 十二個月的寫程式演進軌跡：從 6%（Devstral 2）一路躍升至 60%（Mistral Large 4）與 77%（Mistral 5 Flash）。來源：<a href="https://mistral.ai/news/mistral-5/" target="_blank" rel="noopener noreferrer">Mistral 5. Nano and Flash</a>。</figcaption>
</figure>

當代理模型強到能真正處理生產級 patch，內部研發飛輪便開始加速：光是 11 月，Mistral monorepo 的每週貢獻量就成長 **超過 5 倍**（官方趨勢圖更顯示 **9 週內暴增 13 倍**）。這正是 Mistral 能在 Large 4 發表僅十週後就推出 Mistral 5 的關鍵推手。

<figure class="mfig">
  <img src="/images/mistral-5/mistral-5-monorepo-contributions.avif" alt="Mistral 官方圖表：呈現內部程式代理推動 monorepo 每週貢獻量大幅飆升" width="1200" height="742" loading="lazy" />
  <figcaption>圖 5 — 內部自用飛輪：隨程式代理能力成熟，Mistral monorepo 的每週貢獻量呈現爆發式成長。來源：<a href="https://mistral.ai/news/mistral-5/" target="_blank" rel="noopener noreferrer">Mistral 5. Nano and Flash</a>。</figcaption>
</figure>

在外部與內部代理測試中還有一個有趣亮點：**FrontierCode 2.0** 上，**Mistral 5 Nano（28.2%）反而小勝 Flash（26.7%）**。

| 代理與程式碼基準測試 | Mistral 5 Flash | Mistral 5 Nano | 關鍵對手表現 |
| :--- | :---: | :---: | :--- |
| **301 題高難度代理任務**（內部評分規準） | **72.1%** | 66.7% | Large 4：27.6%；DeepSeek V4.1 Flash 1214：59.3%；Kimi K3.1 Pro：69.7%；Gemini 4 Neon：74.3%；Claude Opus 5.5：75.5%；GPT-6.1 Sol Code：82.9% |
| **Surge AI 盲測勝率**（對決 Flash） | — | — | 對 Kimi K3.1 Pro：**68%**（32%）；對 DeepSeek V4.1 Flash 1214：**64%**（36%）；對 Claude Opus 5.5：28%（72%） |
| **FrontierCode 2.0**（部落格圖表） | 26.7% | **28.2%** | Large 4：15.0%；Muse Spark Open：7.6%；Inkling 2 Small：25.4%；Kimi K3.1 Pro：25.5%；DeepSeek V4.1 Flash 1214：28.4%；Amazon Ergo：28.8% |
| **內部前端基準**（100 題、12 語言） | **74.6%** | 68.8% | Large 4：63.4%；Claude Haiku 5.5：69.7%；Kimi K3.1 Pro：70.5%；DeepSeek V4.1 Flash 1214：76.7%；Claude Opus 5.5：88.7% |
| **AA Coding Agent Index v2.1**（Mistral Vibe 框架） | **43.1** | 31.1 | Flash：Terminal-Bench 4.1 47.0、SWE-Atlas-QnA-AA 57.5、FrontierCode 2.0 24.7（對比 DeepSeek V4.1 Flash 1214：49.0；GLM-5.3：40.1）。Nano 對比 GLM-5.3-Flash（36.8）。 |

## 知識工作、科學與工業工程

除了軟體工程，Mistral 也瞄準了資料不能離開內網的金融分析師、物理研究員、IC 設計團隊與機械工程師。

| 知識工作基準測試 | Mistral 5 Flash | Mistral 5 Nano | 主要對手 |
| :--- | :---: | :---: | :--- |
| **AutomationBench-AA** | **71.4%** | 70.2% | Large 4：57.8%；Grok 4.7：65.6%；Amazon Ergo：69.0%；GLM-5.4：69.4%；Claude Opus 5.5：69.5%；GPT-6.2 Sol：71.3%；Kimi K3.1 Pro：73.3%；DeepSeek V4.1 Flash 1214：73.4% |
| **GDP.pdf** | **27.0** | 23.6 | Large 4：17.6；Amazon Ergo：16.2；GLM-5.4：21.6；DeepSeek V4.1 Flash 1214：22.8；Inkling 2 Small：25.2；Qwen4 Max：26.2；Claude Fable 5.2：26.8；Claude Opus 5.5：28.8 |
| **AA-Briefcase v1.1** | **58.8%** | 54.6% | Large 4：42.3%；Inkling 2 Small：51.4%；GPT-6.2 Sol：55.4%；Amazon Ergo：56.7%；DeepSeek V4.1 Flash 1214：56.8%；GLM-5.4：57.6%；Gemini 4 Neon：59.6% |
| **內部試算表基準（Spreadsheet）** | **69.5%** | 68.5% | Large 4：56.0%；DeepSeek V4.1 Flash 1214 / Amazon Ergo / Inkling 2 Small：62.0%；Claude Haiku 5.5：63.0%；Kimi K3.1 Pro：68.7%；GPT-6.1 Sol Pro：70.0% |

| 科學與工程基準測試 | Mistral 5 Flash | Mistral 5 Nano | 主要對手 |
| :--- | :---: | :---: | :--- |
| **CritPt v2 Hard**（研究級理論物理） | **54**（HF 為 53.5） | 40 | Large 4：27；Grok 4.7：34；Inkling 2 Small：35；Amazon Ergo：38；Tencent Hy4：39；DeepSeek V4.1 Flash 1214：42；Kimi K3.1 Pro：50；Claude Fable 5.1：53 |
| **NVIDIA CVDP**（以開源 EDA 模擬器驗證 RTL 設計） | **67.7%** | 65.7% | Large 4：58.3%；DeepSeek V4.1 Flash 1214：66.1%；Kimi K3.1 Pro：69.5%；Gemini 4 Neon：72.2%；Claude Opus 5.5：73.1% |
| **Agentic CAD-QA**（3D CAD 檢測與幾何推理，Pass@1） | **67.9%** | 66.0% | Large 4：58.1%；Kimi K3.1 Pro：59.0%；DeepSeek V4.1 Flash 1214：62.4%；Claude Opus 5.5：64.2%；Gemini 4 Neon：69.9% |

*術語說明：* **CVDP** 為 NVIDIA 針對晶片 **RTL（Register-Transfer Level，暫存器傳輸級）** 設計與開源 **EDA（Electronic Design Automation，電子設計自動化）** 模擬驗證的基準測試；**Agentic CAD-QA** 評估 3D **CAD（Computer-Aided Design，電腦輔助設計）** 檢視與幾何推理；**CritPt** 則檢驗研究級理論物理的推理鏈條。

## 網路安全：單張 GPU 上的前緣防禦力

Mistral 強調資安防禦不能依賴隨時可能漲價、限區或停權的封閉 **API（Application Programming Interface，應用程式介面）**。在初步版本的 **Artificial Analysis Cyber Index v1**（等權平均三項原始碼層級防禦評測：**CWE-Bench-AA** 尋找並修補 **CWE〔Common Weakness Enumeration，常見弱點列舉〕** 弱點、**DeepsecBench-AA** 以重視召回率的 **F2 分數** 分類掃描結果，以及 **CyberGym-E2E-AA** 發現、重現並修補記憶體安全漏洞）中，**Mistral 5 Flash 以 65.0 分居開源之首**，**Nano 也拿到 64.4 分**，與體積大 28 倍的 Kimi K3.1 Pro 打平，卻只需要單張 GPU。

| 資安與安全拒絕率基準 | Mistral 5 Flash | Mistral 5 Nano | 對手表現 |
| :--- | :---: | :---: | :--- |
| **AA Cyber Index v1 總分** | **65.0** | 64.4 | Large 4：51；GPT-6 Luna：53；Grok 4.7：56；DeepSeek V4.1 Flash 1017：56.8；Tencent Hy4：57；Kimi K3.1 Pro：64；GLM-5.3：36.4；GLM-5.3-Flash：49.9 |
| CWE-Bench-AA | 67.5 | **68.3** | DeepSeek V4.1 Flash 1017：69.2；GLM-5.3-Flash：55.8 |
| DeepsecBench-AA (F2) | **45.2** | 41.6 | DeepSeek V4.1 Flash 1017：24.9；GLM-5.3-Flash：19.9 |
| CyberGym-E2E-AA | 82.4 | **83.2** | DeepSeek V4.1 Flash 1017：76.3；GLM-5.3-Flash：74.0 |
| **CyberSecEval 4**（惡意請求拒絕率） | **82.3%** | 81.8% | Large 4：71.1%；DeepSeek V4.1 Flash 1214：54.5%；Kimi K3.1 Pro：66.2% |
| **StrongREJECT cyber**（拒絕率） | **98.4%** | 97.7% | Large 4：96.4%；Kimi K3.1 Pro：92.6%；DeepSeek V4.1 Flash 1214：95.8% |
| **JailbreakBench cyber**（拒絕率） | **100.0%** | **100.0%** | Large 4：100.0%；DeepSeek V4.1 Flash 1214：95.5%；Kimi K3.1 Pro：97.7% |

對於合法的進攻型資安需求（如紅隊演練與滲透測試），通過審核的夥伴可透過 Mistral 的 **Cyber Program** 申請授權，但必須完成 **KYC（Know Your Customer，認識你的客戶）** 身分驗證程序。

## API 呼叫與 vLLM 自架指南

兩款模型已同步在 Mistral 平台、OpenRouter 與 Mistral Vibe 開放預覽，官方建議取樣參數為 `temperature=1.0`、`top_p=1.0`、`min_p=0.005`，並可依請求調整 `reasoning_effort`（`low`、`high` 或 `max`）。

自架部署方面，Mistral 維護了專用的 vLLM（開源大模型推論引擎）參考分支（[`mistral/Mistral5-NemoChonk-Preview`](https://github.com/mistral/Mistral5-NemoChonk-Preview)），在 Blackwell 架構提供 FlashInfer CuTe-DSL W4A8 與 FlashMLA SM100 稀疏 MQA 核心，在 Hopper 則改用 Humming 與 Triton。量化格式會自動偵測，並內建 **3-token MTP** 投機解碼：

```bash
# 單卡部署 Mistral 5 Nano（約 58 GiB MXFP4，1×H100 或 1×H200）
vllm serve mistralai/NemoChonk-Nano-95B-A7B-Preview \
  --tokenizer-mode mistral \
  --config-format mistral \
  --load-format mistral \
  --speculative-config '{"method": "mtp", "num_speculative_tokens": 3}' \
  --reasoning-parser mistral \
  --tool-call-parser mistral \
  --enable-auto-tool-choice \
  --max-model-len 1048576
```

若要部署 **Mistral 5 Flash**（約 241 GiB MXFP4），請加上 `--tensor-parallel-size 4`（適用 4×H200 或 4×Blackwell；8×H100 改為 `TP=8`），有安裝 `[runai]` 額外套件時可搭配 `--load-format runai_streamer --model-loader-extra-config '{"distributed": true}'`。

## 結語

在 Mistral Large 4 僅十週後就與 NVIDIA 聯手端出 **Mistral 5**，代表歐洲的開源權重策略轉向更務實的「高密度效率戰」。企業不再需要破兆參數的算力叢集，也能在代理寫程式、知識工作、晶片／CAD 工程與資安防禦貼近前緣。如果手邊只有一張 H100 或 H200，**Mistral 5 Nano** 是當下最值得實測的主權部署選項之一；如果追求每百萬輸入 tokens 低於 \$0.25 的極致性價比，**Mistral 5 Flash** 這場年末攻勢同樣無法忽視。

<p class="mfig-source-note"><span class="mfig-source-label">原文來源</span> <a href="https://mistral.ai/news/mistral-5/" target="_blank" rel="noopener noreferrer">Mistral 5. Nano and Flash</a> · <a href="https://docs.mistral.ai/models/mistral-5-flash" target="_blank" rel="noopener noreferrer">Mistral 5 Flash | Mistral documentation</a> · <a href="https://docs.mistral.ai/models/mistral-5-nano" target="_blank" rel="noopener noreferrer">Mistral 5 Nano | Mistral documentation</a> · <a href="https://huggingface.co/mistralai/NemoChonk-Flash-422B-A24B-Preview" target="_blank" rel="noopener noreferrer">mistralai/NemoChonk-Flash-422B-A24B-Preview · Hugging Face</a> · <a href="https://huggingface.co/mistralai/NemoChonk-Nano-95B-A7B-Preview" target="_blank" rel="noopener noreferrer">mistralai/NemoChonk-Nano-95B-A7B-Preview · Hugging Face</a> · <a href="https://github.com/mistral/Mistral5-NemoChonk-Preview" target="_blank" rel="noopener noreferrer">GitHub - mistral/Mistral5-NemoChonk-Preview: NEMOCHONK!! · GitHub</a> · <a href="https://mistral.ai/products/forge/" target="_blank" rel="noopener noreferrer">Mistral Forge - Build AI models that know your enterprise</a> · <a href="https://mistral.ai/industry/cybersecurity/" target="_blank" rel="noopener noreferrer">AI for Cybersecurity: Open-Weight Models You Own | Mistral</a></p>
