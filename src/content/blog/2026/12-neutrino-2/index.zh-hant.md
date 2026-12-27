---
title: "Neutrino-2 深度解析：4.8 GB 裝下 26B 級別推理模型、MacBook Air 102 tok/s 與 131K 上下文"
description: "深入拆解 Fermion Research 推出的 Neutrino-2：將 26.4B 迴圈推理模型壓縮 10.87 倍至 4.80 GB，在 9 項基準測試保留 98.82% 準確率、無風扇 M5 Air 達 102.1 tok/s、單張 H100 達 2,073 tok/s，並透過 Fermion-KV 在 6.3 GB 記憶體跑滿 131K 上下文。"
pubDate: 2026-12-27T06:00:00+01:00
category: "AI"
tags: ["Quantization", "Local LLM", "Reasoning", "Speculative Decoding", "KV Cache", "Edge AI"]
keywords: ["Neutrino-2", "Fermion Research", "低於 2-bit 量化", "sub-2-bit quantization", "Inkling-2-Mini", "迴圈推理模型", "Fermion-KV", "Fermion Collider", "推測解碼 draft head", "智慧密度 pts/GB", "Apple M5 MacBook Air 本地 LLM", "Metal 4 推論", "H100 2073 tok/s", "131K 上下文 6.3 GB"]
featured: false
author: "Alex.Hsiao"
readTime: "13 分鐘閱讀"
cardImage: ./cover.webp
cardImageAlt: "Fermion Research Neutrino-2 編輯封面：將 26.4B 推理模型壓縮至 4.8 GB"
---

# Neutrino-2 深度解析：4.8 GB 裝下 26B 級別推理模型、MacBook Air 102 tok/s 與 131K 上下文

過去三年，想在個人筆電本地執行強大的推理模型，開發者幾乎被迫在兩個極端間取捨：不是下載動輒 20–120 GB 的權重讓記憶體直接爆掉，就是硬壓到 2-bit 以下，結果數學推導與程式碼生成陷入無限重複迴圈。2026 年 12 月 27 日，**Fermion Research** 發布 **Neutrino-2**，試圖同時打通準確率、速度與長上下文三個瓶頸。它以 **Thinking Machines Lab** 的開源 **Inkling-2-Mini**（26.4B 參數，Apache-2.0）為基礎，將這套「迴圈推理模型」壓縮至伺服器端 **4.80 GB**（Mac 端 **4.84 GB**）——比 16-bit 原始權重小 **10.87 倍**，也比官方發布版本（19.53 GB）小 **4.07 倍**——同時在橫跨 9 項基準、共 11,689 題的測試中保留了 **98.82%** 的官方準確率，且達成 **0 次重複迴圈**。

<p class="mfig-source-note"><span class="mfig-source-label">原文來源</span> <a href="https://www.fermionresearch.com/research/neutrino-2/" target="_blank" rel="noopener noreferrer">Neutrino-2: Frontier 26B Reasoning in 4.8 GB</a> — Fermion Research 官方發布文（<a href="https://www.fermionresearch.com/research/neutrino-2.md" target="_blank" rel="noopener noreferrer">Markdown 鏡像</a> · <a href="https://huggingface.co/FermionResearch/Neutrino-2" target="_blank" rel="noopener noreferrer">Hugging Face 權重</a> · <a href="https://huggingface.co/thinkingmachines/Inkling-2-Mini" target="_blank" rel="noopener noreferrer">Inkling-2-Mini 基座模型</a>）。</p>

<figure class="mfig">
  <img src="/images/neutrino-2/fermion-logo.svg" alt="Fermion Research 官方標誌" width="220" height="44" style="max-width:220px;height:auto;margin:0 auto;display:block;" loading="lazy" />
  <figcaption>Fermion Research — Neutrino-2、Fermion-KV 與 Apache-2.0 授權代理介面 Collider 的開發團隊。來源：<a href="https://www.fermionresearch.com/research/neutrino-2/" target="_blank" rel="noopener noreferrer">fermionresearch.com</a>。</figcaption>
</figure>

---

## 1. 發布總覽：壓縮「迴圈推理模型」為何特別困難

**Inkling-2-Mini** 屬於**迴圈推理模型（Looped reasoning model）**——這類架構會讓同一組共享權重在多次推理迴圈中反覆運算，而非單純堆疊更多獨立層。正因權重會被重複套用，**低於 2-bit 量化（Sub-2-bit quantization）**所帶來的數值誤差不會停留在單一層，而是會在每一次思維鏈迴圈中不斷放大，這也是為何一般極限量化常讓推理模型崩潰或卡死在重複語句中。

Neutrino-2 額外隨附一個僅 **131 MB** 的客製化**草稿頭（Draft head）**（只佔模型體積的 **2.7%**），用於**推測解碼（Speculative decoding）**：由極小的草稿網路先行預測多個候選 token，再由主模型一次平行驗證。該草稿頭以超過 **1.65 億（>165M）個自我生成 token** 訓練，單步最多可平行驗證 **M=16** 個 token。

| 項目 | Neutrino-2 | 對照基準 |
| :--- | :--- | :--- |
| **基座模型** | Inkling-2-Mini（Thinking Machines Lab，Apache-2.0） | 26.4B 參數迴圈推理模型 |
| **伺服器端權重大小** | **4.80 GB**（`4,795,427,584 B`） | 較 16-bit（`52.14 GB`）縮小 **10.87×** |
| **Mac 端權重大小** | **4.84 GB**（`4,841,920,896 B`） | 較官方發布版（`19.53 GB`）縮小 **4.07×** |
| **推測解碼草稿頭** | **131 MB**（佔模型 `2.7%`） | >165M 自我生成 token 訓練；最多平行驗證 **M=16** |
| **9 項基準平均得分** | **86.97%**（`11,689` 題，`B=30,000` 思考預算） | 保留官方版（`88.01%`）的 **98.82%** |
| **重複迴圈次數** | **0 / 11,689** 題 | 內建**思考迴圈斷路器（thinking-loop circuit breaker）** |
| **智慧密度** | **16.8 pts/GB** | MMLU-Pro 與 GPQA-Diamond 平均值 ÷ GB 體積 |
| **邊緣解碼（M5 Air 16 GB）** | **102.1 tok/s** 結構化持續輸出（數學 `80.5`、峰值 `150`） | 無草稿頭 `44.4 tok/s`；純 CPU **ARM64 NEON** `17.3 tok/s` |
| **資料中心（單張 H100 80 GB）** | **2,073 tok/s** 批次吞吐（`B=288`，`78 GiB`） | 原生 CUDA 核心（**SM75–SM120**） |
| **滿載 131K 上下文記憶體** | **6.3 GB**（Compact）/ **6.5 GB**（Balanced） | 標準 FP16 KV 需 `9.9 GB`；競品多於 `12.7 GB` Metal 上限 OOM |

---

## 2. 九項基準測試：4.8 GB 保留 98.82% 官方實力

Fermion 使用完全相同的 9 項基準測試套件（共 **11,689 題**、**B=30,000 思考預算**、程式題採沙盒執行）對照 Neutrino-2 與 19.53 GB 官方發布版；同時也以同一套評測管線實測 16-bit 官方版 **Qwen4-35B-A3B**（總體積 113.6 GB：35B **MoE〔混合專家架構〕**骨幹 + 20B n-gram embedding + 2B **MTP〔多 Token 預測〕**模組，體積為 Neutrino-2 的 **24 倍**）。

| 基準測試（題數） | Neutrino-2 (4.8 GB) | 官方發布版 (19.53 GB) | 保留率 | Qwen4-35B-A3B (113.6 GB) |
| :--- | :---: | :---: | :---: | :---: |
| **MATH-500**（`500`） | **98.40%** | 98.40% | 100.00% | 97.6% |
| **GSM8K**（`1,319`） | **96.36%** | 96.44% | 99.92% | 96.5% |
| **HumanEval+**（`164`） | **93.29%** | 92.68% | 100.66% | 90.9% |
| **MGSM**（`2,750`，11 種語言） | **89.78%** | 89.38% | 100.45% | 90.3% |
| **IFEval strict**（`541`；loose `92.05%`） | **89.65%** | 92.98% | 96.42% | 80.0% |
| **MMLU-Pro**（`2,000`） | **82.20%** | 84.05% | 97.80% | 85.6% |
| **GPQA-Diamond**（`396`） | **78.79%** | 85.61% | 92.03% | 87.1% |
| **BFCL** 單輪函式呼叫（`3,641`） | **78.06%** | 76.13% | 102.54% | 79.0% |
| **MBPP+**（`378`） | **76.19%** | 76.46% | 99.65% | 70.6% |
| **9 項平均（Avg-9）** | **86.97%** | **88.01%** | **98.82%** | **86.4%** |

從數據可歸納四個重點：

- **數學與寫程式幾乎零損耗：** **MATH-500**（競賽數學）持平於 **98.40%**，**GSM8K**（小學應用數學）保留 **99.92%**，**MBPP+**（Python 程式任務）保留 **99.65%**，**HumanEval+**（含擴充邊界測試的函式生成）甚至略勝官方版（**93.29%** vs. `92.68%`）。
- **工具呼叫能力逆勢提升：** 在 **BFCL**（Berkeley Function Calling Leaderboard 單輪函式呼叫）上達到 **78.06%**，較 19.53 GB 官方版高出 **+1.93 個百分點**（`102.54%` 保留率）。
- **多語言推理穩固：** 橫跨 11 種語言的 **MGSM** 拿下 **89.78%**（`100.45%` 保留率）。
- **極限量化真正的弱點：** 掉分最明顯的是高難度博士級科學問答 **GPQA-Diamond**（**−6.82 pp**，保留率 `92.03%`），其次是嚴格指令格式限制 **IFEval prompt-strict**（**−3.33 pp**，不過寬鬆版 prompt-loose 仍維持 **92.05%**）。

<figure class="mfig">
  <img src="/images/neutrino-2/fig01-accuracy-retention.svg" alt="Neutrino-2 九項基準測試準確率保留率與官方版及 Qwen4-35B-A3B 對照圖" loading="lazy" />
  <figcaption>圖 1 — 4.8 GB Neutrino-2 相對於 19.53 GB 官方版與 113.6 GB Qwen4-35B-A3B 在九項基準測試（共 11,689 題，B=30,000 思考預算）的表現對照。資料來源：<a href="https://www.fermionresearch.com/research/neutrino-2/" target="_blank" rel="noopener noreferrer">Fermion Research</a>。</figcaption>
</figure>

### 低於 2-bit 量化保留率橫向對比

在同級 Sub-2-bit 釋出模型中，**Neutrino-2 保留率位居第一**。下表特別標註哪些是同一套 Avg-9 實測、哪些為各廠商自行報告：

| 模型 | 體積 | 保留率 | 評測依據 |
| :--- | :---: | :---: | :--- |
| **Neutrino-2** | **4.8 GB** | **98.8%** | 相同 Avg-9 套件（`11,689` 題） |
| **Majorana-1** | 5.6 GB | 98.3% | 相同 Avg-9 套件（平均 `86.49%`） |
| **Bonsai 2.5 27B** | 6.0 GB | 97.4% | 廠商自報（16 項基準套件） |
| **Majorana-1S** | 4.9 GB | 96.9% | 廠商自報 |
| **LookAtMyQuant v4** | 4.7 GB | 93.6% | 相同 Avg-9 套件（平均 `82.37%`） |
| **Loyal Pack-of-Pups** | 11.6 GB\* | 92.0% | 廠商自報 |
| **Loyal-Puli 30B** | 7.0 GB | 85.0% | 廠商自報 |

*\*註：關於 Loyal Pack-of-Pups 體積標示差異（`11.6 GB` vs. `16.1 GB`），請見第 7 節來源誤差說明。*

---

## 3. 智慧密度（pts/GB）與越級挑戰

為了跨越模型體積量級比較效率，Fermion 採用**智慧密度（Intelligence density，單位：pts/GB）**：以 **MMLU-Pro** 與 **GPQA-Diamond** 兩項高難度指標的平均值，除以模型權重體積（GB）。

| 模型 | 體積 | MMLU-Pro | GPQA-Diamond | 均值 | 智慧密度（pts/GB） |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Neutrino-2** | **4.8 GB** | **82.2%** | **78.8%** | **80.5%** | **16.8** |
| **LookAtMyQuant v4** | 4.7 GB | 79.2% | 75.0% | 77.1% | 16.3\* |
| **Majorana-1** | 5.6 GB | 82.0% | 77.8% | 79.9% | 14.3 |
| **Gemma 4 12B QAT** | 7.0 GB | 77.2% | 78.8% | 78.0% | 11.2 |
| **Qwen3.5-4B** | 9.3 GB | 79.1% | 76.2% | 77.7% | 8.3 |
| **Official release** | 19.5 GB | 84.1% | 85.6% | 84.8% | 4.3 |
| **Nemotron-3.5 30B NVFP4** | 21.6 GB | 81.9% | 75.4% | 78.7% | 3.6 |
| **Mistral-Small-4 119B FP8** | 120.9 GB | 78.0% | 71.2% | 74.6% | 0.6 |
| **Mistral-Large-3 675B FP8\*** | 681.5 GB | 80.9% | 64.1% | 72.5% | 0.1 |

*\*`Mistral-Large-3 675B FP8` 為**非推理（non-reasoning）模型**；`LookAtMyQuant v4` 的 `16.3` vs. `16.4` 四捨五入差異見第 7 節。*

<figure class="mfig">
  <img src="/images/neutrino-2/fig02-intelligence-density.svg" alt="九款開源模型智慧密度對比圖（pts/GB），從 Neutrino-2 16.8 到 Mistral-Large-3 675B 0.1" loading="lazy" />
  <figcaption>圖 2 — 九款開源模型的智慧密度比較（MMLU-Pro 與 GPQA-Diamond 平均值除以十進位 GB 體積）。資料來源：<a href="https://www.fermionresearch.com/research/neutrino-2/" target="_blank" rel="noopener noreferrer">Fermion Research</a>。</figcaption>
</figure>

### 越級領先更大體積的開源模型

僅 4.8 GB 的 Neutrino-2，在特定基準上領先體積 **5× 至 142×** 的模型：

- **對 Mistral-Large-3 675B FP8\*（非推理，681.5 GB）：** GPQA-Diamond 領先 **+14.7 pp**（`78.8%` vs. `64.1%`）。
- **對 Mistral-Small-4 119B FP8（120.9 GB）：** GPQA-Diamond 領先 **+7.6 pp**（`78.8%` vs. `71.2%`）。
- **對 Qwen4-35B-A3B（113.6 GB）：** MBPP+ 領先 **+5.3 / +5.6 pp**（`76.19%` vs. `70.6%`）、IFEval strict 領先 **+9.7 pp**（`89.65%` vs. `80.0%`），且 Avg-9 總均分更高（`86.97%` vs. `86.4%`）。
- **對 Nemotron-3.5 30B NVFP4（21.6 GB）：** GPQA-Diamond 領先 **+3.4 pp**（`78.8%` vs. `75.4%`）。
- **對 GLM-4.7-Flash 31B：** 領先 **+3.6 pp**。
- **對 Gemma 4 26B：** MATH-500 領先 **+2.7 pp**。
- **對 Nemotron-3-Puzzle 75B：** 領先 **+0.8 pp**。
- **對 Liquid LFM2.5 24B Q4：** 領先 **+4.4 pp**。

---

## 4. 真實硬體實測：無風扇 M5 Air 與單張 H100

如果推論核心每次解碼都要把壓縮權重還原成慢速 FP16 中間值，模型再小也跑不快。`fermion-research` 直接內建編譯好的 **Metal 4**（Apple 最新 GPU 運算 API）、**ARM64 NEON**（Arm CPU SIMD 向量指令）、**CUDA SM75–SM120**（NVIDIA Turing 至 Blackwell）與 **Vulkan**（AMD/Intel GPU）原生核心。

### 無風扇 16 GB Apple M5 MacBook Air 單串流解碼

在同一台無風扇 16 GB Apple M5 MacBook Air（10 核 GPU、Metal 建議工作集 **12.71 GB**）上以原生 Metal GPU 實測（`-fa 0`，無 CPU fallback）：

| 執行環境 / 模式 | 吞吐速度 | 備註 |
| :--- | :---: | :--- |
| **Neutrino-2 單步峰值** | **150.0 tok/s** | Metal 4 `M=1..16` 推測驗證突發速度 |
| **Neutrino-2 持續輸出（結構化）** | **102.1 tok/s** | 啟用 131 MB 草稿頭（結構化輸出預設） |
| **Neutrino-2 + Fermion-KV @ 32K** | **98.9 tok/s** | 32K 上下文下幾乎無明顯掉速 |
| **Neutrino-2 持續輸出（數學）** | **80.5 tok/s** | 符號數學推導草稿接受率較低 |
| **Neutrino-2（無草稿頭）** | **44.4 tok/s** | 標準解碼，仍比最快 25B+ 競品快 **1.7×** |
| **Neutrino-2 純 CPU（0% GPU）** | **17.3 tok/s** | **ARM64 NEON**，勝過滿載 GPU 的 Bonsai/Gemma/Loyal |
| **Bonsai 2.5 27B（`PTQ1_0`，6.0 GB）** | 16.2 tok/s | PrismML 官方 Metal 分支 `prism-b12389` |
| **Loyal-Puli 30B（7.0 GB）** | 8.6 tok/s | 官方 MLX 執行環境 |
| **Liquid LFM2.5 24B Q4** | **OOM** | 超出筆電目標上下文記憶體上限 |

在 5 題 M5 現場定性測試（算術、代數證明、Python 程式、嚴格 JSON、停止控制；`T=0.0`，上限 1,024 tokens）中，Neutrino-2 拿到 **5/5（0 迴圈）**，優於 `LookAtMyQuant v4`（`4/5`）、`Unsloth 26B`（`4/5`）、`AtomicChat 26B`（`3/5`）、`Loyal-Puli 30B`（`3/5`，1 迴圈）與 `Gemma 4 12B`（`2/5`）。

### 資料中心吞吐：單張 H100 達 2,073 tok/s

在單張 **NVIDIA H100 80 GB** 上，Neutrino-2 原生 CUDA 核心可在 **`B=288`** 批次與 **78 GiB** 顯存內達成 **2,073 tok/s** 批次輸出，讓單張 GPU 就能同時撐起數百條高併發推理串流。

<figure class="mfig">
  <img src="/images/neutrino-2/fig03-edge-speed-memory.svg" alt="Apple M5 MacBook Air 邊緣解碼速度與 Fermion-KV 滿載 131K 上下文記憶體佔用對照圖" loading="lazy" />
  <figcaption>圖 3 — 無風扇 16 GB Apple M5 MacBook Air 單串流解碼速度，以及滿載 131,072-token 上下文時所需的統一記憶體對照。資料來源：<a href="https://www.fermionresearch.com/research/neutrino-2/" target="_blank" rel="noopener noreferrer">Fermion Research</a>。</figcaption>
</figure>

---

## 5. Fermion-KV：在 6.3 GB 記憶體跑滿 131K 上下文

即使模型權重縮至 4.8 GB，只要拉長上下文，**KV Cache**（快取歷史 token 的注意力 Key/Value 張量）就會迅速反客為主吃光記憶體。16 GB MacBook Air 的 Metal 建議上限約 **12.71 GB**，標準 FP16 KV 很快就會讓多數 25B 級模型在到達 131K 前觸發**記憶體不足（OOM，Out-of-Memory）**。

**Fermion-KV** 是隨 `fermion-research` 一起釋出的 KV 快取壓縮引擎（目前以編譯二進位形式提供，官方預計隨後發布獨立開源技術版本）。

### 16 GB MacBook Air 滿載 131K 上下文總記憶體

| 配置 / 模型 | KV 快取大小 | 131K 總記憶體 | 狀態 |
| :--- | :---: | :---: | :---: |
| **Neutrino-2 + Fermion-KV（Compact）** | **0.85 GB** | **6.3 GB** | 131K 預設；保留約 9.7 GB 餘裕 |
| **Neutrino-2 + Fermion-KV（Balanced）** | **1.01 GB** | **6.5 GB** | 32K 與 65K 預設 |
| **Neutrino-2 + 標準 FP16 KV** | 4.48 GB | 9.9 GB | 可執行，但系統餘裕明顯縮小 |
| **Bonsai 2.5 27B** | — | 14.7 GB | **OOM**（超過 12.7 GB Metal 上限） |
| **Loyal-Puli 30B / Pack** | — | 14.9 GB | **OOM**（超過 12.7 GB Metal 上限） |
| **Liquid LFM2.5 24B Q4** | — | 16.3 GB | **OOM**（超過 12.7 GB Metal 上限） |
| **Ministral 3 14B/24B** | — | 23.5 GB | **OOM** |
| **官方 Inkling-2-Mini（19.5 GB）** | — | 24.0 GB | **OOM** |

在長文本大海撈針測試中，Neutrino-2 搭配 Fermion-KV 成功找回 **10%–95% 深度**的全部 **6/6** 根針。

### 跨模型品質與伺服器加速表現

- **KL 散度（KL divergence，衡量壓縮後輸出機率分佈與 FP16 基準的偏差，越低越好）：** 在 4 款模型（`Qwen3-8B`、`Qwen2.5-7B-Instruct`、`Llama-3.1-8B-Instruct`、`Mistral-7B-v0.2`）共 **40 份保留測試 16K 文件**上平均僅 **0.0021**，**4/4** 勝過 **SealKV**。
- **Apple M5 Air（65K 對照 FP16）：** Prefill 快 **1.85×**，Decode 快 **1.35×**。
- **NVIDIA H100 vLLM：** 在 `Qwen3-8B` 的 **16/16** 組配置上較原生 BF16 快 **1.1×–2.2×**，並以 **32/32** 全勝批次 FlashAttention-3 **SealKV**。

---

## 6. 快速上手：本地 CLI、OpenAI API 與 Collider 代理介面

透過 PyPI 安裝 `fermion-research`，即可一次取得執行期、Metal 4 / CUDA / Vulkan / NEON 編譯核心、Fermion-KV，以及零依賴的 **Apache-2.0** 本地代理介面 **Fermion Collider**（`collider`，支援工具呼叫與 **MCP** 模型上下文協定）：

```bash
pip install -U fermion-research
fermion doctor                             # 檢查 GPU 後端（Metal 4 / CUDA / Vulkan）
fermion chat neutrino-2                    # 終端機互動式本地推理
fermion serve neutrino-2 --kv auto         # 在 :8000 啟動 OpenAI 相容 API（auto|compact|fp16）
fermion studio neutrino-2                  # 啟動支援 131K 的本地瀏覽器 Studio UI
collider                                   # 啟動 Apache-2.0 本地代理介面
```

需要更深思考預算可加上 `--effort high`；任何 OpenAI SDK 用戶端也能直接連線 `http://127.0.0.1:8000/v1`：

```python
from openai import OpenAI

client = OpenAI(
    base_url="http://127.0.0.1:8000/v1",
    api_key="fermion-local",
)
resp = client.chat.completions.create(
    model="neutrino-2",
    messages=[{"role": "user", "content": "Prove infinitely many primes are 4k+3."}],
)
print(resp.choices[0].message.content)
```

---

## 7. 限制、授權條款與來源數據差異

從工程審慎角度，以下是這份發布仍需留意的邊界條件：

- **尚未公開量化演算法細節：** 官方發布文展示了出色的實測數據與零迴圈表現，但**並未揭露確切的量化演算法或隨附技術論文**（位元分配、校準資料與恢復訓練流程均未公開）。
- **授權拆分：** 模型權重採 **Fermion Community License 1.1**——研究、教育、個人，以及**年營收低於 US\$1M 且總募資額低於 US\$1M** 的組織可免費使用（需註冊一次）；超過門檻的企業須購買商業授權。**Collider CLI** 則採 **Apache-2.0** 開源；**Fermion-KV** 目前隨套件以**編譯二進位檔**形式發行。
- **局部掉分明顯：** **GPQA-Diamond** 下滑 **−6.82 pp**（`85.61%` → `78.79%`），**IFEval prompt-strict** 下滑 **−3.33 pp**（`92.98%` → `89.65%`）。高度依賴冷門博士級科學知識或極端嚴格格式限制的任務，建議自行重跑驗證。
- **`102.1 tok/s` 的硬體與工作負載前提：** 此數據來自 **16 GB Apple M5 Air 搭配 131 MB 草稿頭執行結構化輸出**。數學推導平均為 **80.5 tok/s**；關閉草稿頭為 **44.4 tok/s**；舊款 **M1/M2** 晶片目前尚未被現有 Metal 4 核心完全吃滿。
- **公開資料中的細微數字出入：**
  1. `LookAtMyQuant v4` 智慧密度在表格中列為 **16.3 pts/GB**（其他段落因進位差異偶爾引用 **16.4**）。
  2. `Loyal Pack-of-Pups` 在保留率表中為 **11.6 GB**，部分次要資料則記載為 **16.1 GB**。
  3. `Qwen4-35B-A3B` 的 **MBPP+** 領先幅度在摘要中寫為 **+5.3 pp**，但在對戰內文為 **+5.6 pp**（`76.19% − 70.6% = +5.59 pp`）。
- **非推理模型對照註記：** `Mistral-Large-3 675B FP8`（`*`）為**非推理模型**，Neutrino-2 在 GPQA-Diamond 領先 +14.7 pp，反映的是「具備測試期迴圈計算的推理模型」與「單次前向傳遞模型」的本質差異。

---

## 8. 專有名詞與縮寫速查表

| 術語 / 縮寫 | 說明 |
| :--- | :--- |
| **Looped reasoning model（迴圈推理模型）** | 在多次推理步中重複使用同一組共享權重的 Transformer 架構，能以較小參數量完成多步推理。 |
| **Sub-2-bit quantization（低於 2-bit 量化）** | 將神經網路權重壓縮至平均每參數低於 2 bits（26.4B 參數壓至 4.80 GB，含開銷約 1.45 bits/param）。 |
| **Intelligence density（智慧密度，pts/GB）** | Fermion 採用的效率指標：`(MMLU-Pro + GPQA-Diamond) / 2 ÷ 模型體積 (GB)`。 |
| **Speculative decoding / Draft head** | 由極小草稿網路（`131 MB`）預測最多 `M=16` 個候選 token，再交給主模型平行驗證以加速解碼且不改變採樣分佈。 |
| **KV cache / Fermion-KV** | 快取過去 token 注意力 Key/Value 張量的記憶體區；Fermion-KV 可將 131K 上下文壓縮至 `0.85–1.01 GB`。 |
| **KL divergence（KL 散度）** | 衡量壓縮後輸出機率分佈相對於未壓縮 FP16 基準的偏差，數值越低越好。 |
| **Metal 4 / ARM64 NEON / CUDA SM75–SM120 / Vulkan** | 內建於 `fermion-research` 的跨平台運算後端：Apple GPU、Arm CPU SIMD、NVIDIA Turing–Blackwell GPU、AMD/Intel GPU。 |
| **MCP（Model Context Protocol）** | 開放協定，讓 Collider 等本地代理能安全且標準化地呼叫外部工具與資料來源。 |
| **MMLU-Pro / GPQA-Diamond** | 高難度多領域學術推理（`2,000` 題）與博士級科學問答（`396` 題）基準。 |
| **MATH-500 / GSM8K / MGSM** | 競賽數學（`500`）、小學應用數學（`1,319`）與 11 語言多語數學（`2,750`）基準。 |
| **HumanEval+ / MBPP+** | 附帶擴充邊界測試案例的沙盒 Python 程式生成基準（`164` 與 `378` 題）。 |
| **IFEval（prompt-strict / loose）** | 可驗證指令格式遵循基準（`541` 題），區分嚴格與寬鬆判定。 |
| **FP16 / BF16 / FP8 / NVFP4** | 浮點數權重與快取精度格式：16-bit IEEE（`FP16`）、16-bit Brain Float（`BF16`）、8-bit（`FP8`）及 NVIDIA 4-bit 格式（`NVFP4`）。 |
| **QAT / PTQ1_0** | 量化感知訓練（`QAT`，訓練期納入低精度模擬）與 1-bit 訓練後量化（`PTQ1_0`，訓練完成後直接壓縮）。 |
| **MoE / MTP** | 混合專家架構（`MoE`，動態將 token 路由至稀疏子網路）與多 Token 預測（`MTP`，輔助頭同步預測多個後續 token）。 |
| **OOM** | Out-of-Memory（記憶體不足錯誤），當模型權重加上 KV 快取超出顯存或系統建議上限（16 GB Air 為 `12.71 GB` Metal 上限）時發生。 |
| **MLX / vLLM / FlashAttention-3** | Apple 推出的 Apple Silicon 機器學習框架（MLX）、高吞吐 GPU 推理引擎（vLLM）與高速注意力核心（FlashAttention-3）。 |
| **Prefill / Decode** | LLM 推理兩階段：`prefill` 為平行處理輸入提示詞（首字延遲），`decode` 為逐步自迴歸生成輸出 token。 |
| **tok/s / pp / GiB vs. GB** | 每秒生成 token 數（`tok/s`）、百分點差值（`pp`）、二進位 GiB（2³⁰ B）與十進位 GB（10⁹ B）。 |
| **BFCL（FC）** | Berkeley Function Calling Leaderboard（`3,641` 題單輪函式呼叫），衡量工具與 API 呼叫準確率。 |
| **Thinking-loop circuit breaker** | 思考迴圈斷路器，用於偵測並中斷無止盡的重複推理循環。 |

---

<p class="mfig-source-note"><span class="mfig-source-label">主要資料來源</span> <a href="https://www.fermionresearch.com/research/neutrino-2/" target="_blank" rel="noopener noreferrer">Neutrino-2: Frontier 26B Reasoning in 4.8 GB</a> · <a href="https://www.fermionresearch.com/research/neutrino-2.md" target="_blank" rel="noopener noreferrer">Markdown 鏡像</a> · <a href="https://www.fermionresearch.com/models/neutrino-2/" target="_blank" rel="noopener noreferrer">Neutrino-2 模型頁</a> · <a href="https://huggingface.co/FermionResearch/Neutrino-2" target="_blank" rel="noopener noreferrer">Hugging Face 權重</a> · <a href="https://huggingface.co/FermionResearch/Neutrino-2-draft" target="_blank" rel="noopener noreferrer">草稿頭（131 MB）</a> · <a href="https://huggingface.co/thinkingmachines/Inkling-2-Mini" target="_blank" rel="noopener noreferrer">基座模型：Inkling-2-Mini</a> · <a href="https://github.com/fermionresearch/collider" target="_blank" rel="noopener noreferrer">Fermion Collider GitHub（Apache-2.0）</a> · <a href="https://www.fermionresearch.com/docs/collider/" target="_blank" rel="noopener noreferrer">Collider 文件</a> · <a href="https://pypi.org/project/fermion-research/" target="_blank" rel="noopener noreferrer">PyPI: fermion-research</a> · <a href="https://github.com/fermionresearch/llama.cpp" target="_blank" rel="noopener noreferrer">Fermion llama.cpp 分支</a> · <a href="https://www.fermionresearch.com/research/the-neutrino-engine/" target="_blank" rel="noopener noreferrer">前作：The Neutrino Engine（Neutrino-1）</a>。</p>
