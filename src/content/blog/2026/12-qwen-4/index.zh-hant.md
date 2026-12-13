---
title: "Qwen 4 全面解析：Qwen4-Max、Qwen4-35B-A3B／FP8 與 Qwen3.8-Flash-Next 混合架構演進"
description: "深入剖析阿里巴巴 Qwen 4 兩階段發布歷程：從 Qwen3.8-Flash-Next 架構預覽、2.4T 參數旗艦 Qwen4-Max API，到 2026 年 12 月 4 日開源的 Apache 2.0 原生多模態 MoE 模型 Qwen4-35B-A3B 與 FP8 版本，完整拆解 40 層混合解碼器、4 路門控殘差、可卸載 N-gram PLE、MTP 推測解碼與實測效能。"
pubDate: 2026-12-05T01:31:40+01:00
category: "AI Models"
tags: ["Qwen", "Qwen 4", "Qwen4-35B-A3B", "Qwen4-Max", "MoE", "Apache 2.0"]
keywords: ["Qwen 4", "Qwen4-35B-A3B", "Qwen4-Max", "混合線性稀疏注意力", "MoE 混合專家模型", "N-gram PLE 卸載", "1M 上下文視窗", "開源大語言模型", "AI 工程師", "LLM 推論架構"]
featured: false
author: "Alex Trinity"
readTime: "12 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "Qwen 4 封面圖：結合 Qwen 官方標誌與 Qwen4-35B-A3B 混合注意力架構、1M 上下文視窗及 Apache 2.0 開源生態"
---

# Qwen 4 全面解析：Qwen4-Max、Qwen4-35B-A3B／FP8 與 Qwen3.8-Flash-Next 混合架構演進

**2026 年 12 月 4 日**，阿里巴巴 Qwen 團隊正式開源 Qwen 4 世代的首批開放權重（Open-Weight）模型——**[`Qwen4-35B-A3B`](https://huggingface.co/Qwen/Qwen4-35B-A3B)** 與 **`Qwen4-35B-A3B-FP8`**，採用寬鬆的 **Apache 2.0** 授權條款。這不僅是繼 **8 月 26 日**架構預覽版 **`Qwen3.8-Flash-Next`** 與 **11 月 16 日**商業旗艦 **`Qwen4-Max`**（2.4T 參數稀疏 MoE API）之後的關鍵里程碑，也標誌著 Qwen 4 正式將原生 **1M（1,048,576）Token 上下文視窗**、文字／影像／影片原生多模態理解，以及結合線性注意力、稀疏注意力、4 路門控殘差與可卸載 N-gram 嵌入表的全新骨幹架構，帶入單卡乃至消費級裝置的推論場景。

<p class="mfig-source-note"><span class="mfig-source-label">官方原文與第一手資源</span> <a href="https://github.com/QwenLM/Qwen4">QwenLM/Qwen4</a> · <a href="https://huggingface.co/blog/qwen4">Welcome Qwen 4: Cutting-edge intelligence on-device</a> · <a href="https://huggingface.co/collections/Qwen/qwen4">Qwen4 — Hugging Face Collection</a> · <a href="https://huggingface.co/Qwen/Qwen4-35B-A3B">Qwen/Qwen4-35B-A3B</a></p>

<figure class="fig">
<img src="/images/qwen-4/fig01-qwen4-hero.avif" alt="Hugging Face 與 Qwen 聯合發布的 Qwen4-35B-A3B 官方主視覺橫幅" width="1200" height="648" loading="lazy" />
<figcaption>圖 1：Hugging Face 官方部落格發布的 Qwen 4 首波開源主視覺（<a href="https://huggingface.co/blog/qwen4">Welcome Qwen 4: Cutting-edge intelligence on-device</a>）。</figcaption>
</figure>

---

## 1. 兩階段發布版圖與目前開源範圍（截至 2026 年 12 月 5 日）

Qwen 4 並非單一模型的一步到位，而是沿著「架構預覽 → 雲端旗艦 → 端側與單卡開源」的節奏分兩階段推進。在閱讀各項規格前，必須先釐清目前各版本的授權與取得方式：

> **現況範圍說明（截至 2026 年 12 月 5 日）：** 在開放權重的 [Qwen4 — Hugging Face Collection](https://huggingface.co/collections/Qwen/qwen4) 中，**目前僅釋出 `Qwen4-35B-A3B` 與 `Qwen4-35B-A3B-FP8` 兩款模型**。其餘更小或更大尺寸的開源版本尚未發布；官方模型卡亦明確指出：*「the Qwen4 open model series is now on its way.」*

| 模型名稱 | 發布日期 | 取得方式與授權 | 主幹／總參數量 | 每 Token 啟用參數 | N-gram PLE + MTP | 原生上下文視窗 | 支援模態 |
| :--- | :--- | :--- | :--- | :---: | :--- | :--- | :--- |
| **`Qwen3.8-Flash-Next`** *(架構預覽)* | 2026 年 8 月 26 日 | 開放權重預覽 | 125B 主體（+ 51B N-gram） | 6B | 51B N-gram | 長上下文 | 文字、影像、影片 → 文字 |
| **`Qwen4-Max`** *(旗艦級)* | 2026 年 11 月 16 日 | 商業閉源 API（QwenCloud / Model Studio） | 2.4T MoE（+ 328B N-gram） | 71B | 328B N-gram | 1M 原生 | 文字、影像、影片 → 文字 |
| **`Qwen4-35B-A3B`** | 2026 年 12 月 4 日 | 開放權重（**Apache 2.0**） | 35B 主體（HF 總計 **56.8B**） | ~3B（HF 部落格載 ~3.8B） | ~20.5B PLE + ~2B MTP | 1,048,576（1M）原生 | 文字、影像、影片 → 文字 |
| **`Qwen4-35B-A3B-FP8`** | 2026 年 12 月 4 日 | 開放權重（**Apache 2.0**，FP8 量化） | 35B 主體（總計 56.8B） | ~3B（~3.8B） | ~20.5B PLE + ~2B MTP | 1,048,576（1M）原生 | 文字、影像、影片 → 文字 |

從架構脈絡來看，**2026 年 8 月 26 日**登場的 [`Qwen3.8-Flash-Next`](https://qwen.ai/blog?id=qwen3.8-flash-next) 率先驗證了大規模 N-gram 嵌入表與混合注意力在極致性價比上的潛力；隨後於 **11 月 11 日**開放 Token Plan 訂閱者預覽、**11 月 16 日**正式上線的 [`Qwen4-Max`](https://qwen.ai/blog?id=qwen4-max)，將這套設計推升至 **2.4T 總參數（每 Token 啟用 71B）** 與 **328B N-gram 嵌入參數** 的旗艦規模；最終於 **12 月 4 日**釋出的 **`Qwen4-35B-A3B`**，則將相同世代的核心技術濃縮進 **35B 主體參數（Hugging Face 權重總數為 `56,823,261,843`）** 的精簡骨架中，讓單張高階資料中心 GPU 或具備記憶體卸載能力的本機工作站也能跑滿 1M 上下文與原生多模態能力。

---

## 2. 核心架構深潛：`10 × (3 × GDN + 1 × QSA)` 與記憶階層設計

過去稀疏 MoE 模型在面對百萬級上下文視窗時，往往卡在傳統全注意力（Full Attention）的 KV Cache 膨脹與長距離檢索成本。`Qwen4-35B-A3B` 透過四項相互配合的結構創新，在固定記憶狀態與精準跨距檢索之間取得平衡：

<figure class="fig">
<img src="/images/qwen-4/fig02-qwen4-architecture.avif" alt="Qwen4-35B-A3B 官方架構圖：展示 10×(3×GDN + QSA) 混合層、4 路門控殘差、第 2 層 N-gram PLE 與 256 專家 MoE" width="1200" height="945" loading="lazy" />
<figcaption>圖 2：Qwen 4 官方架構圖，完整呈現 40 層混合解碼器、4 路門控殘差（Gated Residual）、第 2 層 N-gram PLE 與 256 專家 MoE 路由。（來源：<a href="https://huggingface.co/blog/qwen4">Welcome Qwen 4: Cutting-edge intelligence on-device</a>）</figcaption>
</figure>

### 2.1 40 層混合解碼器：`3 × Gated DeltaNet + 1 × Qwen Sparse Attention`

整個語言主幹由 **10 組重複區塊、共 40 層**組成，每一組遵循 `3 × (Gated DeltaNet → MoE) → 1 × (Qwen Sparse Attention → MoE)` 的節奏（總計 30 層 GDN 與 10 層 QSA）：

- **Gated DeltaNet（GDN，線性注意力）：** 負責維持一個**固定大小的線性遞迴記憶狀態（Fixed-size memory state）**，不會隨著對話或文件拉長而線性擴張 KV 佔用。規格上配置 **32 個 V（Value）線性注意力頭**與 **16 個 QK 線性注意力頭**，單頭維度為 **`128`**。
- **Qwen Sparse Attention（QSA，稀疏注意力）：** 每經過三層 GDN 後插入一層 QSA 進行精準長程檢索。QSA 本身採用 **16 個 Query 頭**與 **2 個 KV 頭（GQA）**，單頭維度 **`256`**，RoPE 旋轉位置編碼維度為 **`64`**。其核心亮點在於內建的輕量級 **MQA Indexer**（`4` 個 Query 頭、`1` 個共享 Key 頭，單頭維度 `128`）：系統會將前綴 Token 分組為 **4-Token 區塊（Blocks）**，透過平均索引鍵（Mean Index Keys）為每個區塊評分，最終最多僅挑選 **512 個區塊（即 `2,048` 個 Token）**，加上未滿 4 個 Token 的尾端最多 3 個 Token 參與注意力計算。換言之，即使上下文拉滿至 **1,048,576 Token**，每層 QSA 的注意力預算依然維持恆定。

### 2.2 4 路門控殘差（Gated Residual, GR）與 256 專家 MoE

- **4 路門控殘差（Gated Residual）：** Qwen 4 將隱藏殘差流（Hidden dimension `2,048`）拓寬為 **4 條平行分支**，並透過瓶頸秩（Bottleneck rank）為 **`256`** 的動態學習門控（Dynamic gates），精細控制每個區塊對各條殘差流的讀取與寫入權重，避免多模態與長序列資訊在深層網路中互相擠壓。
- **細粒度專家路由（MoE）：** 每一層 MoE 皆包含 **`256` 個路由專家（Routed experts）**，每次推論為每個 Token 啟用 **`8` 個路由專家 + `1` 個共享專家（Shared expert）**，專家內部中間層維度（Intermediate dimension）為 **`512`**。這使得模型在維持 35B 主體知識容量的同時，每個 Token 僅需執行約 **3B～3.8B** 的有效計算量。

### 2.3 第 2 層 `20.5B` N-gram PLE：可卸載至主機記憶體或 SSD

為了讓小型活躍參數量依然具備龐大的詞彙與片語記憶力，Qwen 4 在解碼器 **第 2 層**引入了 **Per-Layer N-gram Embedding（PLE）**。這是一張高達 **`10,000,000` 列（~20.5B 參數）** 的 N-gram 查找表，專門編碼雙連詞（Bigrams）與三連詞（Trigrams）。推論時每個 Token 會執行 **16 次查表**（8 次對應最近 2 個 Token、8 次對應最近 3 個 Token），經過門控注入 4 條殘差流後，再通過一層短卷積（Short convolution）。

最關鍵的系統工程優勢在於：**這 20.5B 的 PLE 參數完全屬於查表型稀疏讀取，不參與密集矩陣乘法，因此可以無痛卸載（Offload）至主機系統 RAM 甚至高速 NVMe SSD**（例如透過 `oMLX` 等推論框架），大幅降低顯卡 VRAM 門檻。

### 2.4 內建 `2B` MTP 推測解碼頭與原生 `16×16` ViT

- **Multi-Token Prediction（MTP）：** 權重中額外包含 **1 層 MTP（~2B 參數）**，於訓練階段即學習多步預測，讓 `vLLM`、`SGLang`、`llama.cpp` 與 `oMLX` 在上線首日即可直接啟用內建推測解碼（Speculative Decoding），無需額外訓練草稿模型。
- **原生多模態 ViT 與思考控制：** 視覺編碼器採用原生 **`16 × 16` Patch** 搭配 **`2 × 2` 空間合併（Spatial merge）**；影片預設以 **`2 fps`** 取樣並將相鄰影格兩兩配對（官方建議 224k 影片 Token 上限對應 `longest_edge: 469,762,048`）。思考模式方面，API 與推論介面透過 `reasoning_effort` 支援 **`"xhigh"`、`"high"`（預設）、`"low"`、`"off"`** 四段切換（`enable_thinking=False` 等同於 `"off"`，且預設 `preserve_thinking=True`），官方建議的最大輸出長度配置為推理鏈 **`262,144` Token** 加上最終回覆 **`131,072` Token**。

<figure class="fig">
<img src="/images/qwen-4/qwen4-hybrid-architecture.svg" alt="Qwen4-35B-A3B 混合 10×4 解碼器與記憶階層架構圖：展示第 2 層可卸載 N-gram PLE、4 路門控殘差、3×GDN 與 1×QSA 交替迴圈及 2B MTP 推測解碼" width="960" height="400" loading="lazy" />
<figcaption>圖 3：Qwen4-35B-A3B 混合 10×4 解碼器與記憶階層示意圖——GDN 以固定狀態壓縮百萬字歷史，QSA 以 4-Token 區塊索引器維持恆定 2,048 Token 稀疏注意力預算，而第 2 層 20.5B PLE 可安全卸載至主機 RAM／SSD。</figcaption>
</figure>

---

## 3. 互動探索器：Qwen 4 世代規格、基準測試與 QSA 預算模擬

下方互動模組整理自官方模型卡與發布數據，你可以切換檢視 **（1）三大代表模型參數解剖**、**（2）12 項官方基準測試分類對比**，以及 **（3）`reasoning_effort` 思考模式與 QSA 恆定稀疏注意力預算模擬**：

<div id="qwen4-demo" data-lang="zh-hant"></div>
<script defer src="/js/qwen-4-demo.js"></script>

---

## 4. 官方基準測試成績分析（12 項指標完整對比）

根據阿里巴巴 Qwen 團隊公布的官方基準圖表（下圖 4），`Qwen4-35B-A3B` 雖然每 Token 僅啟用約 3.8B 參數，但在軟體工程、專業代理人任務、醫療推理與影片理解等多個項目上，已能與規模大上數倍的 `Qwen3.8-Flash-Next`（125B-A6B）互有領先，並大幅拉開與密集模型 `Qwen3.8-27B` 及同級競品 `Inkling2 Mini` 的差距。

<figure class="fig">
<img src="/images/qwen-4/fig03-qwen4-35b-a3b-benchmarks.avif" alt="阿里巴巴 Qwen 團隊公布的 Qwen4-35B-A3B 12 項基準測試官方比較圖" width="1200" height="800" loading="lazy" />
<figcaption>圖 4：Qwen4-35B-A3B 與 Qwen3.8-Flash-Next (125B-A6B)、Qwen3.8-27B 及 Inkling2 Mini 在 12 項基準上的官方實測對比。（來源：<a href="https://github.com/QwenLM/Qwen4">QwenLM/Qwen4</a>）</figcaption>
</figure>

以下為圖 4 中 **12 項官方基準測試**的完整逐項數值整理：

| 基準測試（Benchmark） | 評測類別 | `Qwen4-35B-A3B` | `Qwen3.8-Flash-Next` (125B-A6B) | `Qwen3.8-27B` | `Inkling2 Mini` |
| :--- | :--- | :---: | :---: | :---: | :---: |
| **DeepSWE v1.1** | 軟體工程 | **61.8** | 58.7 | 42.2 | 48.2 |
| **Terminal Bench 4.1** | 終端機代理人 | 21.2 | **24.2** | 5.6 | 5.6 |
| **FrontierCode-AA 2.0** | 軟體工程 | 16.1 | **27.1** | 14.9 | 15.1 |
| **NL2Repo** | 程式碼儲存庫開發 | **51.7** | 48.1 | 42.3 | 41.8 |
| **Work360** | 專業職場任務 | 42.9 | **43.7** | 37.1 | 30.4 |
| **APEX Agents v1.1** | 專業代理人任務 | 59.0 | **61.0** | 47.5 | 50.9 |
| **AA-Briefcase v1.1 (Elo)** | 專業職場任務 | 1486 | **1567** | 1391 | 1263 |
| **AutomationBench-AA** | 任務自動化 | **57.9** | 55.9 | 48.2 | 41.8 |
| **HealthBench Professional** | 醫療專業推理 | **47.4** | 34.8 | 29.8 | 45.7 |
| **GPQA** | 研究所等級科學推理 | 86.9 | **91.7** | 89.2 | 86.9 |
| **Chartography** | 圖表理解 | **27.8** | 24.6 | **27.8** | 22.1 |
| **VideoIndex** | 影片理解 | **52.9** | 51.4 | 51.9 | 44.0 |

從數據中可以觀察到三個明確趨勢：

1. **端側／單卡軟體工程與自動化強勢反超：** 在 `DeepSWE v1.1`（**61.8**）、`NL2Repo`（**51.7**）與 `AutomationBench-AA`（**57.9**）上，`Qwen4-35B-A3B` 以 35B 主體（3.8B 活躍）擊敗了啟用參數量接近兩倍的 `Qwen3.8-Flash-Next`。
2. **醫療與多模態理解表現突出：** `HealthBench Professional` 達到 **47.4**（領先 `Qwen3.8-Flash-Next` 達 12.6 分），`VideoIndex`（**52.9**）與 `Chartography`（**27.8**）亦全面居冠。
3. **極限難度知識與終端任務仍保留尺寸階梯：** 在高難度科學問答 `GPQA`（86.9 vs 91.7）與 `FrontierCode-AA 2.0`（16.1 vs 27.1）上，較大總參數量與活躍參數的 `125B-A6B` 仍保有優勢，這也凸顯了後續更大尺寸 Qwen 4 開源模型的空間。

此外，Hugging Face 發布部落格亦同步公開了 **Frontier List 8 項基準測試**（包含多項極具挑戰性的長程與代理人評測），呈現 `Qwen4-35B-A3B` 在開源生態中的定位：

<figure class="fig">
<img src="/images/qwen-4/fig04-qwen4-hf-benchmarks.avif" alt="Hugging Face Frontier List 8 項基準測試對比圖，展示 Qwen4-35B-A3B 的各項評測表現" width="1200" height="585" loading="lazy" />
<figcaption>圖 5：Hugging Face Frontier List 8 項基準測試比較結果。（來源：<a href="https://huggingface.co/blog/qwen4">Welcome Qwen 4: Cutting-edge intelligence on-device</a>）</figcaption>
</figure>

---

## 5. Day-0 部署生態、吞吐量實測與 API 定價

`Qwen4-35B-A3B` 在發布首日即獲得主流推論引擎的完整支援，結合內建的 **2B MTP 推測解碼頭**，在單張 **NVIDIA H200 (141GB)**（BF16 精度搭配 MTP 2 個草稿 Token）上的官方實測數據相當亮眼：

- **vLLM（[`Qwen4-35B-A3B` — vLLM Recipes](https://recipes.vllm.ai/Qwen/Qwen4-35B-A3B)）：** 使用 `vllm/vllm-openai:qwen4` 映像檔，單一請求輸出速度達 **~330 tok/s**（首字延遲 TTFT 約 **~90 ms**）；在 **64 併發請求**下，總輸出吞吐量高達 **~2,660 output tok/s**。
- **SGLang（[`Qwen4-35B-A3B` — SGLang Cookbook](https://docs.sglang.io/cookbook/autoregressive/Qwen/Qwen4-35B-A3B)）：** 使用 `lmsysorg/sglang:qwen4` 映像檔，單一請求約 **~260 tok/s**（TTFT 約 **~80 ms**）；64 併發下可達 **~2,180 output tok/s**。
- **llama.cpp 與 Apple Silicon 本機部署：** 官方合作提供 `ggml-org/Qwen4-35B-A3B-GGUF`（涵蓋 `Q4_K_M`、`Q6_K`、`Q8_0` 等量化格式）。在 Apple Silicon M5（Q4 量化）上啟用 MTP 參數 `--spec-type draft-mtp --spec-draft-n-max 3` 後，生成速度可再獲得 **+22%** 的實質加速；同時亦可透過 [`qwen4` — Ollama Library](https://ollama.com/library/qwen4) 快速拉取執行，或參考 [`Qwen4` — Unsloth Documentation](https://unsloth.ai/docs/models/qwen4) 進行微調與本機最佳化。

若你的應用需要 **2.4T 旗艦級推理能力**而不方便自建算力，雲端商業版 **`Qwen4-Max`** 已透過 QwenCloud 與阿里雲 Model Studio 提供服務，公開定價為輸入 **`$1.50 / 1M` Token**（快取命中輸入僅 **`$0.075 / 1M` Token**），輸出 **`$4.50 / 1M` Token**。

---

## 6. 總結：從「參數堆疊」轉向「記憶與計算解耦」

Qwen 4 的真正意義，不只是多了一個 35B-A3B 的 Apache 2.0 模型，而是透過 **`3 × GDN + 1 × QSA`** 將百萬級上下文的注意力開銷鎖死在恆定預算內，再以 **第 2 層 20.5B N-gram PLE** 把龐大的詞彙記憶從昂貴的 GPU 運算單元抽離出來，變成可卸載至主機記憶體或 SSD 的查表結構，最後補上原生 **2B MTP** 讓推測解碼成為出廠標配。隨著 `Qwen4-35B-A3B` 與 `FP8` 版本率先落地，接下來 Qwen 4 家族其餘尺寸的開源權重將如何補齊，值得所有 AI 系統工程師與端側開發者持續關注。

<p class="mfig-source-note"><span class="mfig-source-label">參考來源與官方連結彙整</span> <a href="https://github.com/QwenLM/Qwen4">QwenLM/Qwen4</a> · <a href="https://huggingface.co/blog/qwen4">Welcome Qwen 4: Cutting-edge intelligence on-device</a> · <a href="https://huggingface.co/collections/Qwen/qwen4">Qwen4 — Hugging Face Collection</a> · <a href="https://huggingface.co/Qwen/Qwen4-35B-A3B">Qwen/Qwen4-35B-A3B</a> · <a href="https://huggingface.co/Qwen/Qwen4-35B-A3B-FP8">Qwen/Qwen4-35B-A3B-FP8</a> · <a href="https://qwen.ai/blog?id=qwen4-max">Qwen4-Max：新同事，已就位</a> · <a href="https://qwen.ai/blog?id=qwen3.8-flash-next">Qwen3.8-Flash-Next: A New Architecture, Towards Ultimate Cost-Efficiency</a> · <a href="https://www.modelscope.cn/collections/Qwen/Qwen4">Qwen/Qwen4 on ModelScope</a> · <a href="https://www.qwencloud.com/models/qwen4-35b-a3b">Qwen4-35B-A3B on Qwen Cloud</a> · <a href="https://recipes.vllm.ai/Qwen/Qwen4-35B-A3B">Qwen4-35B-A3B — vLLM Recipes</a> · <a href="https://docs.sglang.io/cookbook/autoregressive/Qwen/Qwen4-35B-A3B">Qwen4-35B-A3B — SGLang Cookbook</a> · <a href="https://ollama.com/library/qwen4">qwen4 — Ollama Library</a> · <a href="https://unsloth.ai/docs/models/qwen4">Qwen4 — Unsloth Documentation</a></p>
