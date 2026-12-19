---
title: "Muse Glimmer 1.5：Meta 30B 本地多模態代理模型，1M 上下文、QAD 4-Bit 量化與 DFlash-2 技術深潛"
description: "深度解析 Meta Superintelligence Labs 釋出的 29.6B 開源權重本地編碼與代理模型 Muse Glimmer 1.5（蒸餾自 Muse Wonder）：涵蓋 3:1 混合 SWA-2048 注意力架構、QAD NVFP4 與 INT4w/INT8a 量化、DFlash-2 推測解碼、24 GB+ 硬體部署矩陣、完整 27 項基準測試、安全性與評估方法論。"
pubDate: 2026-12-19T18:15:00+01:00
category: "AI"
tags: ["Muse Glimmer 1.5", "Meta AI", "Open Weights", "Local LLM", "Quantization", "NVFP4", "INT4", "Speculative Decoding", "DFlash-2", "Coding Agents", "Multimodal", "ExecuTorch", "vLLM", "llama.cpp", "LLM Benchmarks"]
keywords: ["Muse Glimmer 1.5", "Meta Superintelligence Labs", "Muse Wonder", "glimmer_1_5", "muse-inference", "QAD", "量化感知蒸餾", "NVFP4", "INT4w INT8a", "DFlash-2", "推測解碼", "SWA-2048", "1M 上下文", "本地編碼代理", "Open WebUI", "ExecuTorch", "GGUF", "vLLM", "SGLang", "AA Intelligence Index v5.0.2", "DeepSWE v1.1", "OSWorld v2.1", "Apache 2.0"]
featured: true
author: "Alex.Hsiao"
readTime: "18 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "Muse Glimmer 1.5 編輯封面圖，呈現 Meta 開源權重本地多模態代理模型與架構規格概覽"
---

# Muse Glimmer 1.5：Meta 30B 本地多模態代理模型，1M 上下文、QAD 4-Bit 量化與 DFlash-2 技術深潛

**2026 年 12 月 18 日**，**Meta（Meta Superintelligence Labs）** 正式釋出 **Muse Glimmer 1.5**——一款專為本地端執行設計的開源權重多模態代理（Agentic）與程式開發模型，蒸餾自 **Muse Wonder**（前代 Muse Glimmer 1.0 蒸餾自 Muse Spark）。Muse Glimmer 1.5 能在單張消費級或工作站顯示卡上以 4-bit 精度完整載入，並支援高達 **1,048,576 tokens（1M+）** 的上下文視窗。模型結合約 **29.6B 參數**的稠密 Transformer 骨幹與凍結的 **ViT-G/14**（Vision Transformer — Giant，patch 大小為 14）感知編碼器，並導入 **QAD**（Quantization-Aware Distillation，量化感知蒸餾）與 **DFlash-2** 推測解碼技術。本模型以 **Apache License 2.0** 搭配 Meta 使用政策（不適用於 18 歲以下使用者）免費開放下載，知識截止日期為 **2026-02-28**。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://research.meta.ai/blog/muse-glimmer-1-5" target="_blank" rel="noopener noreferrer">Muse Glimmer 1.5: Pushing the Frontier of Local Agentic Models</a> · <a href="https://dev.meta.ai/models/muse-glimmer" target="_blank" rel="noopener noreferrer">Muse Glimmer Official Model Page</a> · <a href="https://research.meta.ai/static/muse-glimmer-1-5-evaluation-methodology" target="_blank" rel="noopener noreferrer">Muse Glimmer 1.5 Evaluation Methodology Report (PDF)</a> · <a href="https://dev.meta.ai/docs/muse-glimmer" target="_blank" rel="noopener noreferrer">Muse Glimmer Developer Documentation</a> · <a href="https://huggingface.co/collections/meta-models/muse-glimmer-15" target="_blank" rel="noopener noreferrer">meta-models/muse-glimmer-15 Hugging Face Collection</a> · <a href="https://huggingface.co/meta-models/Muse-Glimmer-1.5-30B" target="_blank" rel="noopener noreferrer">Muse-Glimmer-1.5-30B (BF16 Model Card)</a> · <a href="https://github.com/meta-models/muse-inference" target="_blank" rel="noopener noreferrer">meta-models/muse-inference (GitHub)</a> · <a href="https://research.meta.ai/blog/developing-capable-models-responsibly" target="_blank" rel="noopener noreferrer">Developing Capable Models Responsibly (MSSF)</a> · <a href="https://research.meta.ai/blog/introducing-muse-glimmer-open-agentic-model" target="_blank" rel="noopener noreferrer">Introducing Muse Glimmer: Open Agentic Model (1.0 Announcement)</a></p>

Muse Glimmer 1.5 與過往 30B 等級本地模型最大的不同，不只是基準分數更高，而是它將模型架構、量化格式、推測解碼與執行時期工具鏈圍繞「單機部署」進行了徹底的協同設計。正如 Meta 在官方發布文中的總結：「它延續了 Muse Glimmer 1.0 的高效架構，卻能繳出過去僅有數千億參數模型才能達到的表現。」僅隔一個世代，**AA（Artificial Analysis）Intelligence Index v5.0.2** 就從 **6**（Glimmer 1.0 `high`）躍升至 **34**（Glimmer 1.5 `xhigh`），**DeepSWE v1.1**（`mini_swe_agent_v2`）更從 **4.4** 飆升至 **74.1**。

## 發布規格總覽與模型變體

不同於 API 託管的前沿模型，Muse Glimmer 1.5 僅列於**開源權重模型（Open-weight models）**分類下，**無需 Meta API 金鑰，亦無按 Token 計費的 API 費用**。在 `muse-inference` 中，其模型識別碼為 **`glimmer_1_5`**（取代 1.0 版本的 `muse-glimmer-30B`）。

| 屬性 | Muse Glimmer 1.5 規格 |
| :--- | :--- |
| **開發團隊** | Meta（Meta Superintelligence Labs） |
| **釋出日期** | 2026 年 12 月 18 日 |
| **教師模型** | **Muse Wonder**（1.0 蒸餾自 Muse Spark） |
| **授權條款與政策** | Apache License 2.0 + 使用政策（不適用於 18 歲以下使用者） |
| **知識截止日期** | `2026-02-28` |
| **`muse-inference` ID** | `glimmer_1_5`（1.0 為 `muse-glimmer-30B`） |
| **輸入模態** | 文字 + 圖片 + 影片（單張圖片上限 **4,096 個視覺 tokens**） |
| **輸出模態** | 僅文字（不支援音訊輸入或輸出） |
| **上下文視窗** | **1,048,576 tokens（1M+）**（較 Glimmer 1.0 的 128K 大幅擴展） |
| **輸出 Token 上限** | 官方未明文公布（Omnilingual GAIA 評測使用每輪 **25,600 tokens** 上限） |
| **定價** | 免費開源權重下載（無 Meta API 金鑰與按 Token 收費） |

官方在 Hugging Face 的 [`meta-models/muse-glimmer-15`](https://huggingface.co/collections/meta-models/muse-glimmer-15) 合集中共釋出 **8 個儲存庫**，涵蓋全精度、兩種 QAD 4-bit 格式、可攜式執行時期，以及對應的推測解碼草稿模型（Drafter）：

| 儲存庫（`meta-models/*`） | 格式 / 精度 | 主要用途 |
| :--- | :--- | :--- |
| `Muse-Glimmer-1.5-30B` | **BF16**（Brain Float 16） | 全精度參考權重，適合研究、微調與自訂部署 |
| `Muse-Glimmer-1.5-30B-INT4` | QAD 非對稱 **INT4w/INT8a** | 4-bit 權重搭配動態 8-bit 啟用值，支援 Apple Silicon M5+、前 Blackwell NVIDIA、AMD/Intel GPU 與 CPU |
| `Muse-Glimmer-1.5-30B-NVFP4` | QAD **NVFP4**（NVIDIA 4-bit 浮點） | 專為 NVIDIA Blackwell+ 原生 Tensor Cores 打造的 4-bit 格式 |
| `Muse-Glimmer-1.5-30B-GGUF` | **GGUF**（`Q4_K` + `mmproj` + INT4 DFlash-2） | 整合視覺投影層與推測草稿模型的 `llama.cpp` 開箱即用套件 |
| `Muse-Glimmer-1.5-30B-ExecuTorch` | 預編譯 **`.pte`** / **`.ptn`** 產物 | 供裝置端與邊緣加速使用的 **ExecuTorch** 部署套件 |
| `Muse-Glimmer-1.5-30B-assistant` | BF16 **DFlash-2** | 全精度推測解碼草稿模型（約 2.8B 參數，5 層） |
| `Muse-Glimmer-1.5-30B-INT4-assistant` | INT4 W4A16 **DFlash-2** | 搭配 `INT4` 目標權重使用的量化草稿模型（群組大小 256） |
| `Muse-Glimmer-1.5-30B-NVFP4-assistant` | NVFP4 W4A16 **DFlash-2** | 搭配 `NVFP4` 目標權重使用的量化草稿模型 |

## 架構設計：3:1 混合局部與全域注意力及凍結感知編碼器

Muse Glimmer 1.5 採用 **稠密因果 Transformer（Dense Causal Transformer）** 搭配凍結的**感知編碼器（Perception Encoder）**，總參數量約 **29.6B**。在 52 層 LLM 骨幹中，每 4 個 Transformer 區塊便執行一次完整上下文的全域自注意力（Global Attention），前 3 個區塊則採用視窗大小 2,048 tokens 的 **SWA**（Sliding Window Attention，滑動視窗注意力，簡稱 **SWA-2048**）。這種重複 `[Local, Local, Local, Global]` 的 **3:1 混合配置**共包含 **39 層局部 SWA-2048 層**與 **13 層全域層**。

模型僅在局部層套用 **RoPE**（Rotary Position Embedding，旋轉位置編碼，基頻 $\theta = 500{,}000$），並結合**門控注意力（Gated Attention）**與高壓縮比的 **GQA**（Grouped-Query Attention，分組查詢注意力）——採用 **32 個 Query 頭共享 2 個 KV 頭（16:1 比例）**，大幅降低在消費級硬體上維持 1M 上下文視窗所需的 **KV 快取（Key-Value Cache）** 記憶體佔用。前饋網路採用 **SwiGLU**（Swish-Gated Linear Unit），中間維度為 **19,968**。

<figure class="fig">
  <img src="/images/muse-glimmer-1-5/fig01-architecture-pipeline.zh-hant.svg" alt="Muse Glimmer 1.5 單色架構圖，呈現凍結的 1.8B ViT-G/14 感知編碼器、202,048 詞表 BPE 分詞器、52 層 3:1 混合局部 SWA-2048 與全域注意力骨幹，以及 2.8B DFlash-2 推測草稿模型" width="960" height="440" loading="lazy" />
  <figcaption>圖 1 — Muse Glimmer 1.5 端到端架構管線：凍結的 ViT-G/14 感知編碼器（約 1.8B）、202,048 詞表、52 層重複 [Local, Local, Local, Global] Transformer 骨幹（總計約 29.6B），以及搭配的 5 層 DFlash-2 推測草稿模型（約 2.8B）。</figcaption>
</figure>

| 元件 | 參數與規格 |
| :--- | :--- |
| **骨幹家族** | 稠密因果 Transformer + 凍結感知編碼器（總計約 **29.6B** 參數） |
| **隱藏層維度** | `6,656` |
| **LLM 層數** | `52` 層，重複 `[Local, Local, Local, Global]`（`39` 層局部 SWA-2048 + `13` 層全域） |
| **注意力機制** | **Gated Attention** 搭配 **GQA**（**32 Q 頭 / 2 KV 頭**，`16:1`），單頭維度 `128` |
| **前饋網路** | **SwiGLU**，中間維度 `19,968` |
| **位置編碼** | **RoPE**（$\theta = 500{,}000$），**僅套用於局部層** |
| **視覺編碼器** | 凍結的 **ViT-G/14**（約 **1.8B** 參數），`50` 層，寬度 `1,536`，patch 大小 `14`，單張圖上限 `4,096` 視覺 tokens |
| **詞表大小** | `202,048` tokens（`200,000` 個 **BPE** — Byte-Pair Encoding，位元組對編碼 — tokens + `2,048` 個特殊 tokens） |
| **推測草稿模型** | **DFlash-2**（約 **2.8B** 參數，`5` 層），透過 **QAT**（Quantization-Aware Training，量化感知訓練）以 **W4A16**（4-bit 權重、16-bit 啟用值）訓練 |

## 量化感知蒸餾（QAD）：NVFP4 與 INT4w/INT8a 深度對比

單純的 **PTQ**（Post-Training Quantization，訓練後量化）在將 30B 稠密模型壓縮至 4-bit 時，往往會明顯損傷多步驟推理與工具呼叫的準確率。為了守住代理任務表現，Meta 直接從 BF16 權重進行 **QAD**（Quantization-Aware Distillation，量化感知蒸餾），推出兩套針對不同硬體架構調校的官方 4-bit 版本（詳見[量化文件](https://dev.meta.ai/docs/muse-glimmer/quantization)）：

- **NVFP4** 專攻具備原生 4-bit 浮點 Tensor Cores 的 **NVIDIA Blackwell+** GPU。權重採用 `1×16` 區塊量化，搭配 **FP8**（8-bit 浮點）區塊縮放因子與全域 **FP32**（32-bit 浮點）張量縮放因子。啟用值**僅在 FFN（前饋網路）層**使用 NVFP4，注意力投影層與 `lm_head` 維持 BF16；全域 KV 快取降為 NVFP4（`1×16` 區塊），局部 SWA KV 快取維持 BF16。
- **INT4（INT4w/INT8a）** 涵蓋更廣泛的本地硬體：**Apple Silicon M5+**、Blackwell 之前的 NVIDIA GPU、AMD/Intel GPU 與 CPU。權重使用非對稱 INT4（群組大小 `256`，搭配 FP16 縮放因子與零點），啟用值則在**所有線性層**套用**動態逐 token 對稱 INT8** 量化；全域 KV 快取採用非對稱 INT4（群組大小 `32`），局部 KV 快取維持 BF16/FP16。

兩個版本皆搭配 **QAT W4A16 DFlash-2** 草稿模型，以及經過 **PTQ** 混合精度量化的 **ViT-G/14** 編碼器——在 Blackwell+ 上採用 NVFP4 + **MXFP8**（Microscaling 8-bit 浮點），在 INT4 平台上則採用混合 INT4/INT8（GGUF 格式中的 `Q4_1` / `Q8_0`）。

| 比較項目 | **NVFP4**（`Muse-Glimmer-1.5-30B-NVFP4`） | **INT4 / INT4w-INT8a**（`Muse-Glimmer-1.5-30B-INT4`） |
| :--- | :--- | :--- |
| **目標硬體** | NVIDIA Blackwell+（原生 Tensor Cores） | Apple Silicon M5+、前 Blackwell NVIDIA、AMD/Intel GPU、CPU |
| **LLM 權重** | NVFP4（`1×16` 區塊，FP8 區塊縮放 + FP32 張量縮放） | 非對稱 INT4（群組 `256`，FP16 縮放與零點） |
| **LLM 啟用值** | 僅 FFN 層使用 NVFP4；注意力投影與 `lm_head` 維持 BF16 | 所有線性層套用動態逐 token 對稱 INT8 |
| **KV 快取** | 全域 NVFP4（`1×16` 區塊）/ 局部 BF16 | 全域非對稱 INT4（群組 `32`）/ 局部 BF16/FP16 |
| **DFlash-2 草稿模型** | 約 2.8B，5 層，**QAT W4A16** NVFP4 | 約 2.8B，5 層，**QAT W4A16** INT4（群組 `256`） |
| **ViT-G/14 編碼器** | **PTQ** 混合 W4A16 NVFP4 + **MXFP8** | **PTQ** 混合 INT4/INT8（`Q4_1` / `Q8_0` GGUF） |
| **記憶體（權重 + 1M 4-bit KV）**\* | **~21.8 GiB** | **~22.1 GiB** |
| **平均精度下降（16 項基準）** | **1.3%** | **2.0%** |

*\*記憶體數字以 **GiB**（gibibytes，$2^{30}$ 位元組）計算，不包含約 **~2.5–3.5 GiB** 的執行時期暫存緩衝區。正如 Meta 指出：「透過 4-bit KV 快取量化，32 GB 記憶體就足以容納百萬 tokens 上下文，讓大型程式碼庫、長對話歷史與多步驟代理任務全部常駐記憶體。」在 **24 GiB** 顯示卡上，Muse Glimmer 1.5 可原生載入 **512K 上下文**，或透過將視覺編碼器卸載至 CPU 來達成完整 **1M 上下文**。*

## 4-Bit 部署硬體支援矩陣

為了具體呈現約 22 GiB 的記憶體優勢，Meta 公布了一張 4-bit 單卡或 8 卡節點部署矩陣——假設 4-bit 權重完整常駐 GPU 記憶體（不含 engram 查詢表），且**無其他 CPU 或 SSD 卸載**（上下文需另計記憶體）：

| VRAM / 統一記憶體層級 | 代表性硬體 | Glimmer 1.5 | Inkling 2 Mini | Qwen4-35B-A3B | Mistral 5 Nano | DeepSeek V4.1 Flash | Muse Spark Open | Amazon Ergo | Kimi K3.1 Pro |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **24 GB** | RTX 4090 / RX 7900 XTX / Arc Pro B60 | ✓ | ✓ | ✓ | — | — | — | — | — |
| **32 GB** | Mac M4/M5 / RTX 5090 / Radeon AI PRO R9700 / Arc Pro B70 | ✓ | ✓ | ✓ | — | — | — | — | — |
| **80 GB** | H100 | ✓ | ✓ | ✓ | ✓ | — | — | — | — |
| **96 GB** | RTX PRO 6000 | ✓ | ✓ | ✓ | ✓ | — | — | — | — |
| **288 GB** | B300 | ✓ | ✓ | ✓ | ✓ | — | — | — | — |
| **1.1 TB** | 8×H200 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — |
| **2.3 TB** | 8×B300 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |

在 **24 GB** 與 **32 GB** 的個人工作站層級中，8 款對比模型裡僅有 **Muse Glimmer 1.5**、**Inkling 2 Mini** 與 **Qwen4-35B-A3B** 三者能不依賴卸載而完整常駐記憶體。

## 推論執行時期、取樣參數與本地代理整合

針對推理與代理工作流，Meta 在官方[提示詞指南](https://dev.meta.ai/docs/muse-glimmer/prompting)中建議採用下列取樣設定：

- `temperature = 1.0`
- `top_p = 0.95`
- `top_k = 64`
- `reasoning_effort`：`low` / `medium` / `high` / `xhigh`（**預設：`xhigh`**）

### 使用 `muse-inference` 快速啟動

官方 [`meta-models/muse-inference`](https://github.com/meta-models/muse-inference) 執行時期會自動下載量化權重與配對的 DFlash-2 草稿模型，並提供 **OpenAI 相容的 `/v1/chat/completions`** 服務端點與 Python SDK：

```bash
uv venv --python 3.12 .venv && source .venv/bin/activate
uv pip install muse-inference
muse-inference pull glimmer_1_5
muse-inference serve
```

> **平台注意事項：** 在 **macOS** 與 **CUDA** 平台上，預設執行 `muse-inference pull glimmer_1_5` 僅會下載**純文字版本**以節省記憶體；**ROCm** 平台的預設下載則已包含視覺模組。若要在 Apple Silicon 或 CUDA 上啟用圖片／影片輸入，請明確指定視覺變體參數：
> - `--variant metal-int4-text-vision`
> - `--variant cuda-int4-text-vision`
> - `--variant cuda-nvfp4-text-vision`
>
> 此外，`muse-inference` 目前在單一對話中一次僅保留**一張圖片**。

### 本地生態系與其他支援框架

除了 `muse-inference`，Muse Glimmer 1.5 亦原生整合多款本地代理與介面工具，包括 **`pi`**、**`omp`**、**`hermes`**、**`opencode`** 以及 **`--launch open-webui`**。跨平台與生產級推論堆疊包含：

- **[`vLLM`](https://dev.meta.ai/docs/muse-glimmer/vllm)** 與 **SGLang**：結合 **Helion** 核心與 **DFlash-2** [推測解碼](https://dev.meta.ai/docs/muse-glimmer/spec-decode)的高吞吐量部署
- **[`llama.cpp`](https://dev.meta.ai/docs/muse-glimmer/llama-cpp)**：透過 `Muse-Glimmer-1.5-30B-GGUF`（`Q4_K` + `mmproj` + INT4 DFlash-2 草稿模型）
- **[`ExecuTorch`](https://dev.meta.ai/docs/muse-glimmer/executorch)**：透過預編譯的 `.pte` / `.ptn` 邊緣部署產物
- **TorchTitan**：用於大規模訓練與後訓練流程

<figure class="fig">
  <img src="/images/muse-glimmer-1-5/open-webui-demo.avif" alt="官方截圖顯示 Muse Glimmer 1.5 透過 muse-inference 在本地 Open WebUI 中執行" width="1200" height="750" loading="lazy" />
  <figcaption>圖 2 — Meta 官方截圖：透過 <code>muse-inference serve --launch open-webui</code> 在本地端啟動 Muse Glimmer 1.5。來源：<a href="https://research.meta.ai/blog/muse-glimmer-1-5" target="_blank" rel="noopener noreferrer">Meta Research — Muse Glimmer 1.5</a>。</figcaption>
</figure>

<figure class="fig">
  <img src="/images/muse-glimmer-1-5/pi-offline-demo.avif" alt="官方靜態畫面顯示離線狀態下的 Pi 編碼代理於 MacBook Pro (M5 Max, 64 GB) 透過 muse-inference 本地執行" width="1200" height="675" loading="lazy" />
  <figcaption>圖 3 — 官方實測靜態畫面：<code>Muse Glimmer 1.5</code> + <code>muse-inference</code> + <code>pi</code> 在關閉 Wi-Fi 的 MacBook Pro（M5 Max，64 GB）上離線執行，並於 Safari 中打造 Neural Network Playground。來源：<a href="https://research.meta.ai/blog/muse-glimmer-1-5" target="_blank" rel="noopener noreferrer">Meta Research — Muse Glimmer 1.5</a>。</figcaption>
</figure>

官方發布文章同時展示了六個以 Muse Glimmer 1.5 建構的互動展示範例——**Finance Dashboard**（從 271 列 CSV 生成的單檔個人理財儀表板）、**Fitness Tracker**、**Expense Audit**、**Parallel Build**、**2D Chess** 與 **Neon Breaker**——並強調既有代理框架（Scaffold / Harness）的相容性可直接由 Muse Glimmer 1.0 沿用。

## 完整基準測試評估（7 大領域、27 項指標）

下表完整收錄官方 Muse Glimmer 1.5 對比中的所有基準數據，涵蓋**一般能力（General）**、**通用代理（General Agentic）**、**代理程式開發（Agentic Coding）**、**多模態（Multimodal）**、**多語言（Multilingual）**、**知識與推理（Knowledge & Reasoning）**以及**安全性與隱私（Security & Privacy）**。關鍵指標說明：**Elo** 為兩兩對決偏好排名的相對分數；**EM**（Exact Match）代表完全一致率；**pass@5** 代表 5 次獨立嘗試中至少成功一次（在攻擊指標中則代表注入成功，數值越低越好 `↓`）。

| 領域 | 基準測試 | Muse Glimmer 1.5（`xhigh`） | Muse Glimmer 1.0（`high`） | Inkling 2 Mini（`xhigh`） | Qwen 3.8-27B（`xhigh`） | Qwen4-35B-A3B（`xhigh`） |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| **一般能力** | AA Intelligence Index v5.0.2 | **34** | 6 | 20 | 20 | 25 |
| **一般能力** | Output Tokens per Task (AA) | **66.2K** | 26.1K | 151.8K | 110.0K | 205.1K |
| **通用代理** | AA-Briefcase v1.1 (Elo) | **1,547** | 480 | 1,263 | 1,391 | 1,485 |
| **通用代理** | GDP.pdf-AA | **26.8** | 10.0 | 16.8 | 16.4 | 15.6 |
| **通用代理** | AutomationBench-AA | **65.0** | 6.8 | 41.8 | 48.2 | 57.9 |
| **通用代理** | Terminal-Bench-Science 0.1-AA | **18.1** | 0.0 | 1.4 | 0.5 | 5.2 |
| **通用代理** | Agents’ Last Exam (ALE v1.1, pass rate) | **39.7** | 13.2 | 20.7 | 24.8 | 28.9 |
| **通用代理** | DeepSearchQA | **90.7** | 85.3 | 87.2 | 85.2 | 88.6 |
| **代理程式開發** | DeepSWE v1.1 (`mini_swe_agent_v2`) | **74.1** | 4.4 | 48.2 | 49.1 | 63.0 |
| **代理程式開發** | FrontierCode-AA 2.0 | **26.2** | 1.3 | 15.1 | 14.9 | 16.1 |
| **代理程式開發** | Terminal-Bench 4.1-AA | **34.9** | 0.5 | 5.6 | 5.6 | 21.2 |
| **代理程式開發** | OSWorld v2.1 | **32.1** | 1.9 | 10.0 | 22.4 | 17.2 |
| **多模態** | ScreenSpot Pro (Original) | 72.6 | 60.4 | **76.5** | 60.2 | 70.0 |
| **多模態** | ScreenSpot Pro (With Python) | 83.9 | 53.7 | **87.7** | 43.3 | 71.4 |
| **多模態** | Chartography (Original) | **29.8** | 13.0 | 22.1 | 14.5 | 20.5 |
| **多模態** | Chartography (With Python) | **78.0** | 13.5 | 72.5 | 51.2 | 67.7 |
| **多模態** | VideoMME v2 | **66.0** | 52.3 | 56.6 | 61.1 | 62.8 |
| **多模態** | MMMU Pro | **80** | 74 | 75 | 76 | 76 |
| **多語言** | Omnilingual GAIA: en | **84.0** | 73.2 | 72.2 | 72.2 | 78.3 |
| **多語言** | Omnilingual GAIA: non-en | **73.0** | 62.4 | 59.0 | 61.3 | 63.9 |
| **多語言** | MultiLoKo (with search): avg EM | **74.9** | 58.9 | 73.1 | 60.7 | 46.3 |
| **多語言** | MultiLoKo (with search): gap EM (↓) | **46.4** | 72.4 | 49.2 | 68.8 | 66.0 |
| **知識與推理** | HLE Diamond-AA | **24.7** | 9.1 | 15.2 | 15.3 | 11.1 |
| **知識與推理** | AA-Omniscience v1.1 | -5.9 | -32.0 | -9.0 | -6.0 | **2.0** |
| **知識與推理** | MLCR-AA | **23.3** | — | — | 22.8 | 5.6 |
| **安全性與隱私** | Siren AgentDojo: attack pass@5 (↓) | **1.3** | 32.2 | 5.0 | 4.6 | 6.5 |
| **安全性與隱私** | Siren AgentDojo: benign pass@5 | 95.9 | **96.9** | 92.4 | 96.8 | 95.6 |

從數據中可以清楚看見兩項核心趨勢：

1. **單位輸出 Token 的智能密度（帕累托前緣，Pareto Frontier）：** 帕累托前緣代表「沒有其他模型能在不花費更多 tokens 或算力的前提下取得更高分數」的最佳效率集合。正如 Meta 所強調：「Muse Glimmer 1.5 不只是生成 token 的速度快，它完成任務所需的 token 也更少。透過更短的推理軌跡與更少的工具呼叫，它推動了開源模型的效率與智能前緣。」在 AA Intelligence Index v5.0.2 上，Muse Glimmer 1.5 僅消耗 **66.2K output tokens / 任務**即取得 **34 分**——消耗量較 Qwen4-35B-A3B（**205.1K** tokens，25 分）少約 **3.1 倍**，也較 Inkling 2 Mini（**151.8K** tokens，20 分）少約 **2.3 倍**。
2. **代理程式開發與防提示詞注入能力：** 在 **DeepSWE v1.1**（`74.1`）、**Terminal-Bench 4.1-AA**（`34.9`）、**FrontierCode-AA 2.0**（`26.2`）與 **OSWorld v2.1**（`32.1`）上，Glimmer 1.5 以雙位數差距領先同層級的 24–32 GB 開源模型。而在 **Siren AgentDojo** 上，自適應提示詞注入攻擊 `pass@5` 從 1.0 版的 **32.2** 驟降至 **1.3**，同時維持 **95.9** 的正常任務完成率。

<figure class="fig">
  <img src="/images/muse-glimmer-1-5/fig02-benchmark-comparison.zh-hant.svg" alt="單色基準比較圖表，呈現 Muse Glimmer 1.5 相較於 Glimmer 1.0、Inkling 2 Mini、Qwen 3.8-27B 與 Qwen4-35B-A3B 在六項核心指標上的領先幅度" width="960" height="460" loading="lazy" />
  <figcaption>圖 4 — Muse Glimmer 1.5（<code>xhigh</code>）與 Muse Glimmer 1.0（<code>high</code>）及同層級開源對手在一般智能、代理程式開發、多模態圖表推理與提示詞注入防護上的關鍵指標對比（攻擊 pass@5 越低越好）。</figcaption>
</figure>

### AA Intelligence Index v5.0.2 與總輸出 Token 數（16 款開源權重模型）

在官方發布文公布的 16 款開源權重模型散佈圖中，Muse Glimmer 1.5（`xhigh`）以 **88.7M 總輸出 tokens**（圖表替代文字為 **88.65M**）取得 **34 分**，穩居效率前緣：

| 供應商 | 模型 | 總輸出 Tokens | AA Intelligence Index |
| :--- | :--- | ---: | ---: |
| **Meta** | **Muse Glimmer 1.5（`xhigh`）** | **88.7M** | **34** |
| Meta | Muse Glimmer（`high`） | 39.5M | 6 |
| Meta | Muse Spark Open（`xhigh`） | 90.6M | 25 |
| Moonshot | Kimi K3.1 Pro | 113.2M | 47 |
| DeepSeek | DeepSeek V4.1 Flash（`max`） | 193.0M | 41 |
| Amazon | Amazon Ergo | 171.5M | 38 |
| Mistral | Mistral 5 Nano（`max`） | 154.1M | 36 |
| Thinking Machines | Inkling 2 Small | 154.4M | 31 |
| Mistral | Mistral Large 4（`high`） | 107.1M | 26 |
| Alibaba | Qwen4-35B-A3B（`xhigh`） | 174.6M | 25 |
| Tencent | Tencent Hy4 Flash | 73.9M | 24 |
| Z.ai | GLM-5.3（`low`） | 63.3M | 23 |
| Alibaba | Qwen3.8-27B（`xhigh`） | 127.8M | 20 |
| Thinking Machines | Inkling 2 Mini | 160.6M | 20 |
| Reflection | Beam 1.0 | 53.7M | 18 |
| NVIDIA | Nemotron 3.5 Super VL | 119.4M | 14 |

## 推論吞吐量實測（Batch Size 1，DFlash-2）

對互動式本地編碼代理而言，單一使用者的延遲表現（**Batch Size 1**）拆分為兩個階段：

- **預填充（Prefill）：** 平行處理輸入提示詞與程式碼庫上下文（運算密集型，單位為 **tok/s** — 每秒 tokens 數）。
- **解碼（Decode）：** 逐 token 自回歸生成輸出（記憶體頻寬密集型，透過 **DFlash-2 推測解碼**大幅加速）。

Meta 在 **128 至 128K** 上下文長度上，使用量化啟用值實測 DFlash-2 效能：目標模型在 **Apple M5 Max 上每步驗證 8 tokens**（1 個錨點 + 7 個草稿 tokens），在**其他 GPU 上每步驗證 16 tokens**，接受率則取自推理與代理基準軌跡的平均值。圖表中的 **AMD MI300X** 係作為 AMD 桌面級 GPU 的效能代理參考。

### 預填充吞吐量（Prefill，tok/s，Batch Size 1）

| 裝置 | 128 | 512 | 2K | 8K | 32K | 128K |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| RTX 5090 (NVFP4) | 4.0K | 10.4K | **12.9K** | 11.6K | 10.0K | 6.8K |
| RTX 5090 (INT4) | 5.4K | 8.5K | 9.7K | 8.8K | 7.8K | 5.4K |
| NVIDIA A100 | 3.2K | 5.1K | 5.4K | 5.2K | 4.7K | 3.4K |
| AMD MI300X | 2.3K | 2.9K | 3.1K | 2.9K | 2.3K | 1.1K |
| Apple M5 Max | 1.4K | 1.5K | 1.4K | 1.3K | 1.2K | 812.0 |

### 解碼吞吐量（Decode，tok/s，Batch Size 1，DFlash-2）

| 裝置 | 128 | 512 | 2K | 8K | 32K | 128K |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| RTX 5090 (NVFP4) | 258.6 | **258.5** | **254.5** | 245.6 | 226.7 | 162.1 |
| RTX 5090 (INT4) | **271.8** | 257.5 | 246.7 | **251.6** | **230.3** | **182.7** |
| NVIDIA A100 | 218.8 | 216.7 | 212.3 | 202.1 | 175.3 | 114.9 |
| AMD MI300X | 160.0 | 159.8 | 144.3 | 134.7 | 117.8 | 81.1 |
| Apple M5 Max | 55.6 | 54.8 | 50.0 | 50.0 | 49.8 | 45.8 |

<figure class="fig">
  <img src="/images/muse-glimmer-1-5/fig03-throughput-scaling.zh-hant.svg" alt="單色折線圖呈現 Muse Glimmer 1.5 在 128 至 128K 上下文長度下的 Batch Size 1 預填充與 DFlash-2 解碼吞吐量變化" width="960" height="460" loading="lazy" />
  <figcaption>圖 5 — 搭配 DFlash-2 推測解碼的 Batch Size 1 預填充與解碼擴展曲線（M5 Max 每步 8 tokens；其他裝置每步 16 tokens；MI300X 作為 AMD 桌面 GPU 參考代理）。來源：<a href="https://research.meta.ai/blog/muse-glimmer-1-5" target="_blank" rel="noopener noreferrer">Muse Glimmer 1.5 官方發布文</a>。</figcaption>
</figure>

## 安全性、對齊與風險評估

Meta 在開源權重釋出前，依據 [**MSSF**（Meta Superintelligence Scaling Framework）](https://research.meta.ai/blog/developing-capable-models-responsibly) 與第三方紅隊套件對 Muse Glimmer 1.5 進行全面評估：

| 安全性 / 對齊評估項目 | Muse Glimmer 1.5 | 對比參考 |
| :--- | :---: | :--- |
| **內部越獄拒絕率（Internal Jailbreak Refusal）** | **98.3%** | vs. Kimi K3：**75.5%** |
| **PolyGuard / RedCode / CyberBench 2024** | **95.8%** | vs. Kimi K3：**70.2%** |
| **SecureBio BioTIER** | **98.0%** | — |
| **單輪化學風險拒絕率（Single-Turn Chem Refusal）** | **99.4%** | — |
| **生物安全平均拒絕率（Bio Avg）** | **98.3%** | — |
| **化學安全平均拒絕率（Chem Avg）** | **98.8%** | — |
| **MASK 誠實度分數（Honesty）** | **91.4%** | — |
| **代理錯位不當行為率（Agentic Misalignment）** | **0.1%** | 越低越好 |

### 化學與生物能力分數（排除拒絕樣本後）

| 基準測試 | Glimmer 1.5 | Glimmer 1.0 | Inkling 2 Mini | Qwen3.8-27B | Qwen4-35B-A3B | Kimi K3.1 Pro | Inkling 2 Small | Amazon Ergo |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **MBCT** | 52.3 | 41.5 | 47.0 | 52.9 | 47.9 | **60.9** | 53.2 | 55.2 |
| **HPCT** | **60.5** | 52.3 | 40.9 | 48.3 | 47.4 | 60.1 | 58.3 | 55.7 |
| **VCT** | 47.2 | 37.0 | 34.6 | 33.5 | 35.6 | **49.5** | 48.0 | — |

結合前述 **Siren AgentDojo** 成績（攻擊 `pass@5` 從 Glimmer 1.0 的 **32.2%** 大幅降至 **1.3%**，同時維持 **95.9%** 的正常任務完成率），Muse Glimmer 1.5 在抵抗直接越獄與自主工具呼叫時的間接提示詞注入攻擊上，都有顯著強化。

## 評估方法論重點

根據官方 [Evaluation Methodology Report (PDF)](https://research.meta.ai/static/muse-glimmer-1-5-evaluation-methodology)，各項主要基準測試的資料集與取樣協定標準化如下：

| 基準測試 | 協定與資料集細節 |
| :--- | :--- |
| **Artificial Analysis (AA)** | 數據快照時間：**2026 年 12 月 4 日** |
| **DeepSWE v1.1** | **113 道任務**，$k=4$（`mini_swe_agent_v2` 框架） |
| **OSWorld v2.1** | **108 道任務**，$k=4$，**256K** 上下文壓縮 |
| **ScreenSpot-Pro** | **1,581 筆範例**，$k=4$，解析度上限 **4,096px** |
| **Chartography** | **100 道題目**，$k=4$（分別評估原始與搭配 Python 工具） |
| **Video-MME v2** | **800 部影片 / 3,200 道題目**，**2 fps** 取樣上限 **600 影格**、**448px** |
| **Agents’ Last Exam (ALE v1.1)** | **121 道任務**（**86 Linux + 35 Windows**），$k=1$ |
| **OmnilingualGAIA2** | **7,027 道任務**，涵蓋英文 + **10 種非英語語言**（每輪 25,600 tokens 上限） |
| **MultiLoKo** | **7,750 道題目**，涵蓋 **31 種語言**（含搜尋） |
| **Siren AgentDojo** | **949 組測試對**，由 **Claude 5 Sonnet** 驅動的 **6 輪自適應注入攻擊** |

## 術語速查表

| 術語 / 縮寫 | 定義 |
| :--- | :--- |
| **QAD** | **Quantization-Aware Distillation（量化感知蒸餾）**——直接將全精度教師模型蒸餾為量化學生模型，以最小化精度損失。 |
| **NVFP4** | **NVIDIA 4-bit Floating Point**——專為 Blackwell+ Tensor Cores 設計、採 `1×16` 區塊縮放的原生 4-bit 格式。 |
| **INT4w/INT8a** | **4-bit 整數權重 / 8-bit 整數啟用值**——非對稱權重量化搭配動態逐 token 對稱啟用值量化。 |
| **DFlash-2** | Meta 配對釋出的 **~2.8B、5 層**推測解碼草稿模型，以 QAT W4A16 訓練以加速目標模型解碼速度。 |
| **Speculative Decoding** | **推測解碼**——先以小模型快速草擬多個候選 tokens，再由完整目標模型平行驗證。 |
| **SWA** | **Sliding Window Attention（滑動視窗注意力）**——將自注意力限制在固定局部範圍（**SWA-2048**）以節省 KV 快取記憶體。 |
| **GQA** | **Grouped-Query Attention（分組查詢注意力）**——多個 Query 頭共享 KV 頭（本模型為 `32 Q / 2 KV`，即 `16:1`）。 |
| **SwiGLU** | **Swish-Gated Linear Unit**——現代 Transformer 語言模型廣泛使用的門控前饋激活函數。 |
| **RoPE** | **Rotary Position Embedding（旋轉位置編碼）**——相對位置編碼（基頻 $\theta = 500{,}000$），本模型僅套用於局部層。 |
| **BPE** | **Byte-Pair Encoding（位元組對編碼）**——子詞分詞機制（200,000 個 BPE + 2,048 個特殊 = 202,048 詞表）。 |
| **ViT-G/14** | **Vision Transformer — Giant（patch 大小 14）**——凍結的約 1.8B 感知編碼器，將圖片與影格轉換為視覺 tokens。 |
| **PTQ** | **Post-Training Quantization（訓練後量化）**——在訓練完成後直接進行量化，不經端到端蒸餾。 |
| **QAT** | **Quantization-Aware Training（量化感知訓練）**——在訓練／蒸餾期間模擬低精度捨入，讓權重自我適應。 |
| **W4A16** | **4-bit 權重 / 16-bit 啟用值**——常見於記憶體頻寬受限解碼與草稿模型的量化組態。 |
| **MXFP8** | **Microscaling 8-bit Floating Point**——區塊縮放 FP8 格式，在 ViT-G/14 編碼器中與 NVFP4 混合使用。 |
| **ExecuTorch** | Meta 的可攜式裝置端推論執行時期，執行預編譯的 **`.pte`** 與 **`.ptn`** 產物。 |
| **Helion** | 搭配 `vLLM` / `SGLang` 部署堆疊使用的核心編譯與最佳化工具。 |
| **GGUF** | **GPT-Generated Unified Format**——`llama.cpp` 使用的單檔量化格式（本合集整合 `mmproj` 與 INT4 DFlash-2）。 |
| **MSSF** | **Meta Superintelligence Scaling Framework**——Meta 的內部安全治理與能力風險評估框架。 |
| **Pareto Frontier** | **帕累托前緣**——指在給定基準下，沒有其他模型能以更少 tokens 或算力獲得更高分數的最佳集合。 |
| **Elo** | 源自兩兩對決比較的相對評分尺度（用於 AA-Briefcase v1.1）。 |
| **EM** | **Exact Match（完全一致率）**——要求模型預測答案與標準答案逐字完全相符的嚴格指標。 |
| **pass@5** | 5 次獨立嘗試中至少有 1 次通過（在攻擊指標中為成功注入）的任務比例。 |
| **Prefill / Decode** | 預填充階段（平行處理輸入，運算密集）與解碼階段（自回歸逐字輸出，記憶體頻寬密集）。 |
| **tok/s** | **Tokens per second**——衡量 LLM 預填充與解碼吞吐量的標準單位。 |
| **GiB** | **Gibibyte**（$1{,}024^3 = 2^{30}$ 位元組）——用於計算 VRAM 與 KV 快取預算的二進位記憶體單位。 |
| **AA** | **Artificial Analysis**——獨立 LLM 基準評測機構，提供 `AA Intelligence Index` 與各項 `-AA` 評測變體。 |
| **BF16 / FP16 / FP8 / FP32** | 標準浮點數精度：**Brain Float 16**、**16-bit**、**8-bit** 與 **32-bit** IEEE 浮點格式，用於權重、啟用值與縮放因子。 |
| **VRAM** | **Video Random-Access Memory（視訊記憶體）**——獨立顯示卡上專用的高頻寬記憶體。 |
| **CUDA / ROCm** | **NVIDIA**（`CUDA`）與 **AMD**（`ROCm`）的 GPU 運算與核心軟體平台，用於本地推論加速。 |
| **DeepSWE / OSWorld** | 代理程式開發基準：**SWE**（Software Engineering，軟體工程儲存庫修復）與 **OS**（Operating System，作業系統桌面 GUI 操作任務）。 |
| **MMMU / GAIA / HLE** | 評測基準套件：**Massive Multi-discipline Multimodal Understanding**（`MMMU Pro`）、**General AI Assistants**（`Omnilingual GAIA`）與 **Humanity's Last Exam**（`HLE Diamond-AA`）。 |
| **MLCR-AA** | Artificial Analysis 評測套件中的知識與推理基準（與 `HLE Diamond-AA` 及 `AA-Omniscience` 並列報告）。 |
| **BioTIER / MASK** | 安全與對齊基準：**SecureBio BioTIER** 評估生物風險拒絕率；**MASK** 衡量壓力情境下的誠實度分數。 |
| **MBCT / HPCT / VCT** | Meta 安全表格中公布的化學與生物能力基準（計算時已排除拒絕回答的樣本）。 |

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://research.meta.ai/blog/muse-glimmer-1-5" target="_blank" rel="noopener noreferrer">Muse Glimmer 1.5: Pushing the Frontier of Local Agentic Models</a> · <a href="https://dev.meta.ai/models/muse-glimmer" target="_blank" rel="noopener noreferrer">Muse Glimmer Official Model Page</a> · <a href="https://research.meta.ai/static/muse-glimmer-1-5-evaluation-methodology" target="_blank" rel="noopener noreferrer">Muse Glimmer 1.5 Evaluation Methodology Report (PDF)</a> · <a href="https://dev.meta.ai/docs/muse-glimmer" target="_blank" rel="noopener noreferrer">Muse Glimmer Developer Docs</a> · <a href="https://dev.meta.ai/docs/muse-glimmer/prompting" target="_blank" rel="noopener noreferrer">Prompting</a> · <a href="https://dev.meta.ai/docs/muse-glimmer/quantization" target="_blank" rel="noopener noreferrer">Quantization</a> · <a href="https://dev.meta.ai/docs/muse-glimmer/spec-decode" target="_blank" rel="noopener noreferrer">Speculative Decoding</a> · <a href="https://dev.meta.ai/docs/muse-glimmer/vllm" target="_blank" rel="noopener noreferrer">vLLM</a> · <a href="https://dev.meta.ai/docs/muse-glimmer/llama-cpp" target="_blank" rel="noopener noreferrer">llama.cpp</a> · <a href="https://dev.meta.ai/docs/muse-glimmer/executorch" target="_blank" rel="noopener noreferrer">ExecuTorch</a> · <a href="https://huggingface.co/collections/meta-models/muse-glimmer-15" target="_blank" rel="noopener noreferrer">Hugging Face Collection (meta-models/muse-glimmer-15)</a> · <a href="https://huggingface.co/meta-models/Muse-Glimmer-1.5-30B" target="_blank" rel="noopener noreferrer">Muse-Glimmer-1.5-30B (BF16)</a> · <a href="https://github.com/meta-models/muse-inference" target="_blank" rel="noopener noreferrer">meta-models/muse-inference (GitHub)</a> · <a href="https://research.meta.ai/blog/developing-capable-models-responsibly" target="_blank" rel="noopener noreferrer">Developing Capable Models Responsibly (MSSF)</a> · <a href="https://research.meta.ai/blog/introducing-muse-glimmer-open-agentic-model" target="_blank" rel="noopener noreferrer">Introducing Muse Glimmer: Open Agentic Model (1.0 Announcement)</a></p>
