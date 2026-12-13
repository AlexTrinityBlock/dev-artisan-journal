---
title: "Chronos-3 深度解析：用自然語言引導時間序列預測模型"
description: "Amazon 發布開源時間序列基礎模型 Chronos-3（25M 至 1.5B 參數、支援 32K 上下文），結合凍結的 Qwen3-Embedding-0.6B 與受限詞彙 LLM 翻譯架構，在 fev-text 基準平均降低約 30% 預測誤差，且比直接讓 LLM 預測快 12 倍、成本省 98%。"
pubDate: 2026-12-08T16:47:14+01:00
category: "AI"
tags: ["Time Series", "Chronos-3", "Foundation Models", "Forecasting", "Amazon Science", "LLM"]
keywords: ["Chronos-3", "時間序列基礎模型", "Qwen3-Embedding-0.6B", "fev-text 基準測試", "自然語言預測引導", "Amazon Science", "多模態 AI", "機器學習工程師", "AI 工程師", "LLMOps"]
featured: false
author: "Alex.Hsiao"
readTime: "8 min read"
cardImage: "./cover.webp"
cardImageAlt: "Chronos-3 在奧地利復活節星期一全國用電負載的語言引導預測圖，加入文字說明後誤差降低 53%"
---

時間序列預測長期面臨一個結構性盲點：歷史數值曲線往往只記錄了「過去發生過什麼」，卻看不見「未來即將發生什麼」。當電網即將迎來國定假日、雲端服務準備執行 24 小時流量切換，或是電商商品即將斷貨與補貨時，這些關鍵脈絡通常以自然語言的形式存在於行事曆、變更單或營運公告裡。Amazon Science 團隊正式發布 **Chronos-3**——一款採用 **Apache 2.0** 授權的開源時間序列基礎模型（累計下載量已突破 **13 億次**的 Chronos 系列最新世代），首次將**多變量數值預測**與**自然語言引導（Language Steering）**原生整合於同一套高速編碼器架構之中。

<p class="mfig-source-note"><span class="mfig-source-label">原文出處</span> <a href="https://www.amazon.science/blog/introducing-chronos-3-steering-forecasts-with-natural-language" target="_blank" rel="noopener noreferrer">Introducing Chronos-3: Steering forecasts with natural language</a> · <a href="https://huggingface.co/amazon/chronos-3-base" target="_blank" rel="noopener noreferrer">amazon/chronos-3-base (Hugging Face)</a> · <a href="https://github.com/amazon-science/chronos-forecasting" target="_blank" rel="noopener noreferrer">amazon-science/chronos-forecasting (GitHub)</a> · <a href="https://github.com/autogluon/fev/tree/main/benchmarks/fev_text" target="_blank" rel="noopener noreferrer">fev-text Benchmark</a></p>

## 為什麼純數值模型在真實場景會失準？

傳統統計模型與前幾代時間序列基礎模型（包含 Chronos-2）都只依賴歷史觀測值與已知數值協變數。然而在實務營運中，許多劇烈波動屬於「結構性突變」，單靠歷史週期完全無法推斷：

1. **國定假日與跨日效應（奧地利復活節星期一用電負載，誤差降低 53%）：** 復活節每年落在不同日期，且復活節星期一的用電曲線既不像一般週一，也不完全等同週日。當在提示文字中告知模型當天為國定假日並描述預期負載形態時，Chronos-3 的預測誤差直接下降 **53%**。
2. **系統流量切換與服務下線（模型部署遷移 CPU 需求，誤差降低 79%）：** 在雲端服務升級時，舊部署（`cpu_demand_deployment_01`）與新部署（`cpu_demand_deployment_02`，起初僅承載 5% 影子流量）會在 24 小時內平滑切換。純數值模型只會延續舊節點的高峰週期並讓新節點停留在 5%；加入變更單文字後，Chronos-3 精準捕捉了舊服務歸零與新服務爬升的交叉軌跡，誤差大幅下降 **79%**。
3. **供應鏈斷貨與補貨（零售商品銷量，誤差降低 92%）：** 當商品進入缺貨期，歷史銷量會突然歸零，但純數值模型無法得知何時恢復供貨。透過文字補充補貨時間點與庫存恢復資訊，Chronos-3 的預測誤差一口氣降低 **92%**。

<figure class="fig">
<img src="/images/chronos-3-steering-forecasts/chronos3-model-migration.avif" alt="Chronos-3 在兩個模型部署切換期間的 5 分鐘平均 CPU 需求預測對比，加入變更單文字說明後預測曲線緊貼真實切換軌跡" width="960" height="540" loading="lazy" />
<figcaption>FIG 01 // 模型遷移場景實測：加入「24 小時平滑切換至 deployment_02 並下線 deployment_01」的文字說明後，Chronos-3 準確預測出流量交叉曲線，誤差較純數值預測降低 79%。（來源：Amazon Science）</figcaption>
</figure>

## 橫掃三大公開基準測試的模型規格與成績

在設計語言引導能力之前，Chronos-3 先在純時間序列預測能力上進行了全面升級。全系列提供 **5 種參數規模**，支援高達 **32,768 個時間步（32K 上下文視窗）**，並在輸出端一次產生 **103 個非交叉分位數（Non-crossing Quantiles）**，涵蓋細緻的不確定性區間而無需反覆採樣。

| 模型規格 | 參數量 | fev-bench (%) | GIFT-Eval (%) | TIME (%) |
| --- | --- | --- | --- | --- |
| **Chronos-3 (Tiny)** | 25M | 49.9 | 53.9 | 45.9 |
| **Chronos-3 (Mini)** | 60M | 51.2 | 55.0 | 46.9 |
| **Chronos-3 (Small)** | 150M | 52.6 | 55.9 | 47.8 |
| **Chronos-3 (Base)** | 400M | 53.1 | 56.5 | 48.1 |
| **Chronos-3 (Large)** | 1.5B | **53.5** | **57.0** | **48.3** |

在 **fev-bench**、**GIFT-Eval** 與 **TIME** 三大權威時間序列基準測試中，Chronos-3 (Large) 全面位居榜首，即便是最小巧的 25M 參數版本 `Chronos-3 (Tiny)`，其表現也在多數任務上超越了前代主力 `Chronos-2`（在 fev-bench 取得 49.9% vs. 47.3%、GIFT-Eval 取得 53.9% vs. 51.5%、TIME 取得 45.9% vs. 44.4%）。

<figure class="fig">
<img src="/images/chronos-3-steering-forecasts/chronos3-benchmarks.avif" alt="Chronos-3 全系列在 fev-bench、GIFT-Eval 與 TIME 三大時間序列基準上的平均分位數損失技能分數排行榜" width="960" height="2165" loading="lazy" />
<figcaption>FIG 02 // Chronos-3 在 fev-bench、GIFT-Eval 與 TIME 三大公開基準測試的表現，Large、Base 與 Small 版本全面領先同儕開源與專有時間序列模型。（來源：Amazon Science）</figcaption>
</figure>

## 核心架構創新：受限詞彙翻譯與凍結文本編碼器

如何讓一個數值基礎模型聽懂自由格式的人類語言，同時避免在大規模圖文配對資料極度稀缺的情況下產生過擬合？Chronos-3 選擇了一條極具工程巧思的**兩階段解耦路線**：

<figure class="fig">
<img src="/images/chronos-3-steering-forecasts/chronos3-architecture.avif" alt="Chronos-3 語言引導架構圖：包含推論期 LLM 翻譯器、受限詞彙陳述句、凍結文字編碼器前綴 Token、0/1 事件標記與訓練期合成事件注入" width="1024" height="348" loading="lazy" />
<figcaption>FIG 03 // Chronos-3 端到端架構：推論時由 LLM 翻譯器將原始上下文轉譯為受限詞彙陳述與 0/1 事件標記，再透過凍結的 Qwen3-Embedding-0.6B 生成前綴 Token 注入 Transformer 堆疊。（來源：Amazon Science）</figcaption>
</figure>

### 1. 推論期 LLM 翻譯器與受限詞彙（Constrained Vocabulary）

Chronos-3 並不直接把雜亂的營運郵件或新聞稿塞進時間序列 Transformer，而是在推論前端引入一個輕量級 **LLM Translator**，將任意自然語言轉譯成模型在訓練期熟悉的一組**受限詞彙陳述句（Statements）**——例如「從第 17 步開始出現暫時性的正向位準偏移（level shift），持續至第 21 步」，同時自動在時間軸上生成對應區間的 **0/1 事件標記（Event Marker）** 作為輔助通道。

### 2. 訓練期「構建即為真」的合成事件注入

為了解決真實世界「時間序列 + 精確事件文字」標註資料稀缺的難題，研究團隊在訓練階段直接於真實或合成時間窗中**程式化注入已知事件**（例如在預測視窗第 21 步注入永久性向上位準偏移，幅度為上下文範圍的 0.8 倍），再由結構化記錄透過模板與詞彙庫自動產生對應陳述句。這種 **True by construction** 的資料管線，讓 Chronos-3 穩定學會「歷史曲線 + 語意陳述 → 未來分位數變化」的因果映射。

### 3. 凍結的 Qwen3-Embedding-0.6B 與雙向注意力堆疊

在編碼階段，受限詞彙陳述句會送入凍結權重的 **`Qwen3-Embedding-0.6B`** 文本編碼器，經由一個可訓練的投影層（Projector）轉換為 **前綴 Token（Prefix Tokens）**；數值部分則依序經過 **Robust Scaling**、**Meta Features** 提取與 **Patching / Patch Embedding**。兩組 Token 合併後進入由 **Time Attention**、**Group Attention**（負責跨序列與多變量交互）及 **Feed Forward** 組成的 Transformer 堆疊，最後由 **Quantile Head** 與 **Unscaling** 輸出最終機率預測。

### 4. 原生區間聚合層（Native Interval Aggregation）

現實世界的需求常伴隨「總量」或「極值」限制——例如「本週五天累計銷售總量預計達 1,200 件」或「尖峰用電上限不超過 80 MW」。Chronos-3 在架構中內建了原生的 **區間聚合層（`sum`、`max`、`min`）**，能將文字中給定的區間總和或極值約束直接轉換為預測頭的結構化引導，僅此一項設計便在對應任務上**額外降低約 30% 的預測誤差**。

## fev-text 基準實測：快 12 倍、成本省 98%

為了系統性評估語言引導時間序列預測的效果，Amazon 團隊同步開源了 **`fev-text`** 基準測試。在這個任務上，一個直覺的對照組是「乾脆直接把歷史數值轉成文字，讓通用 LLM（如 Opus 5.5 或 Haiku 5.5）直接預測，或是先讓 Chronos-3 預測再由 LLM 修改」。

<figure class="fig">
<img src="/images/chronos-3-steering-forecasts/chronos3-fev-text-pareto.avif" alt="fev-text 基準上的技能分數與單次預測耗時 Pareto 前緣曲線，對比 Chronos-3 搭配 Haiku/Opus 翻譯器與直接使用 LLM 預測的效能差異" width="1024" height="887" loading="lazy" />
<figcaption>FIG 04 // fev-text 基準的 Pareto 前緣曲線（橫軸為對數刻度耗時）：Chronos-3 搭配輕量 LLM 翻譯器位於左上角最佳區間，較純數值預測平均降低約 30% 誤差，且比直接讓 LLM 預測快 12 倍、推論成本節省 98%。（來源：Amazon Science）</figcaption>
</figure>

從 Pareto 前緣曲線可以清楚看出兩者的差距：

- **準確度躍升：** 相較於不帶文字的 `Chronos-3 (no text)`（約 40.5% 技能分數）與 `Chronos-2`（約 36–37%），搭配 LLM 翻譯器的 Chronos-3 技能分數躍升至 **57%–59%** 區間，在 `fev-text` 基準上**平均降低約 30% 的預測誤差**。
- **速度與成本壓倒性優勢：** 直接呼叫大型 LLM 進行數值預測或覆寫（單次含重試需耗時約 100 至 190 秒），不僅延遲極高，Token 帳單也非常驚人；而 `Chronos-3 + LLM Translator` 僅需讓 LLM 輸出極短的受限詞彙結構化陳述（約 5.5 至 8.5 秒完成單次預測），整體**速度提升 12 倍、成本節省高達 98%**，同時保留了 Chronos-3 嚴格校準的 103 個非交叉機率分位數。

## Python 快速上手範例

Chronos-3 權重已託管於 Hugging Face，並整合進官方 `chronos-forecasting` 套件中。開發者只需透過 `Chronos3Pipeline` 即可載入模型並進行預測：

```python
import pandas as pd
from chronos import Chronos3Pipeline

# 載入 Apache 2.0 授權的 Chronos-3 Base (400M) 模型
pipeline = Chronos3Pipeline.from_pretrained(
    "amazon/chronos-3-base",
    device_map="cuda",
)

# 準備歷史時間序列 DataFrame（支援多變量與 32K 上下文）
context_df = pd.read_csv("https://example.com/energy_load.csv")

# 透過自然語言或轉譯後的受限陳述引導未來視窗預測
forecast_df = pipeline.predict_df(
    context_df,
    prediction_length=48,
    quantile_levels=[0.1, 0.5, 0.9],
    id_column="series_id",
    timestamp_column="timestamp",
    target="load_mw",
)

print(forecast_df.head())
```

## 總結：時間序列與語言模型的最佳分工

Chronos-3 為多模態時間序列預測立下了一個務實的工程典範：**讓 LLM 做它最擅長的語意理解與事件結構化轉譯，把高精度的多變量數值外推、長上下文週期建模與機率分位數校準交給專精的時間序列基礎模型**。透過受限詞彙合成訓練、凍結的 `Qwen3-Embedding-0.6B` 前綴編碼與原生區間聚合層，開發者不再需要在「無法理解業務事件」與「高昂緩慢的 LLM 直接推論」之間妥協，就能在生產環境以極低成本部署具備領域常識的預測管線。

<p class="mfig-source-note"><span class="mfig-source-label">參考資料與官方連結</span> <a href="https://www.amazon.science/blog/introducing-chronos-3-steering-forecasts-with-natural-language" target="_blank" rel="noopener noreferrer">Introducing Chronos-3: Steering forecasts with natural language (Amazon Science)</a> · <a href="https://huggingface.co/amazon/chronos-3-base" target="_blank" rel="noopener noreferrer">amazon/chronos-3-base (Hugging Face)</a> · <a href="https://github.com/amazon-science/chronos-forecasting" target="_blank" rel="noopener noreferrer">amazon-science/chronos-forecasting (GitHub)</a> · <a href="https://github.com/autogluon/fev/tree/main/benchmarks/fev_text" target="_blank" rel="noopener noreferrer">fev-text Benchmark (GitHub)</a> · <a href="https://huggingface.co/Qwen/Qwen3-Embedding-0.6B" target="_blank" rel="noopener noreferrer">Qwen/Qwen3-Embedding-0.6B (Hugging Face)</a> · <a href="https://arxiv.org/abs/2510.15821" target="_blank" rel="noopener noreferrer">Chronos-2 Technical Report (arXiv:2510.15821)</a></p>
