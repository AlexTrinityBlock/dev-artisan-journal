---
title: "Adhara2-0.3B 深度解析：HoiLai 從零訓練的持續學習模型，結合 Titans 快權重與受守護睡眠鞏固"
description: "深入剖析 hoilai-ltd/Adhara2-0.3B：一款於 2× 華為 Ascend 910A 上以純 PyTorch 從零訓練的 363.37M 參數持續學習模型，完整解析 Titans 快權重、SwiGLUMicroExpert 神經新生、Evidence Ledger 寫入閘門、SimPO 受守護睡眠鞏固與所有官方基準稽核。"
pubDate: 2026-12-19T10:30:00+01:00
category: "AI"
cardImage: "./cover.webp"
cardImageAlt: "Adhara2-0.3B 深度解析封面，結合 HoiLai 與 Adhara2 官方視覺識別與持續學習架構概覽"
tags: ["Adhara2-0.3B", "HoiLai", "Continual Learning", "Titans", "Fast Weights", "SwiGLUMicroExpert", "SimPO", "ByteBPE", "YaRN", "GQA", "From Scratch", "PyTorch", "Ascend 910A", "Apache-2.0", "Small Language Models", "Open Weights", "Neural Memory", "LLM", "Chinese LLM", "Model Benchmark", "Edge AI", "Sleep Consolidation", "Evidence Ledger", "RoPE"]
author: "Alex.Hsiao"
featured: true
readTime: "閱讀約 14 分鐘"
---

# Adhara2-0.3B 深度解析：HoiLai 從零訓練的持續學習模型，結合 Titans 快權重與受守護睡眠鞏固

多數開源權重語言模型在預訓練結束的那一刻就被「凍結」了：若想讓模型適應新使用者、新領域或被修正的事實，通常得外掛檢索管線，或是執行容易引發災難性遺忘（catastrophic forgetting）的離線微調。由 **HoiLai（`hoilai-ltd`）** 於 **2026 年 12 月 16 日** 依 **Apache-2.0** 授權釋出的 **Adhara2-0.3B**（中文代號「**弧矢七**」），採取了截然不同的架構立場，正如其標語所示：*「When Training Ends, Growth Begins.」* 它是一款以**純 PyTorch 從零實作**的 **363.37M 參數**持續學習研究模型，結合慢速 Transformer 骨幹、駐留視訊記憶體（Video Random Access Memory, `VRAM`）的 **Titans 快權重**、動態誕生的 **`SwiGLUMicroExpert`** 模組、**Evidence Ledger（證據帳本）**寫入閘門，以及透過雙語探針驗證的**受守護離線睡眠鞏固（Guarded Sleep Consolidation）**迴圈。

<p class="mfig-source-note"><strong>原文與主要來源：</strong> <a href="https://huggingface.co/hoilai-ltd/Adhara2-0.3B" target="_blank" rel="noopener noreferrer">hoilai-ltd/Adhara2-0.3B (Hugging Face Model Card)</a> · <a href="https://github.com/umr-xiaomai/Adhara2" target="_blank" rel="noopener noreferrer">umr-xiaomai/Adhara2 (GitHub Repository)</a> · <a href="https://huggingface.co/hoilai-ltd" target="_blank" rel="noopener noreferrer">hoilai-ltd (Hugging Face Organization)</a> · <a href="https://www.hoilai.com/news/63" target="_blank" rel="noopener noreferrer">HoiLai Official Release Announcement (/news/63)</a>（來源站點經 EdgeOne 偶爾回傳 HTTP 522 連線逾時）· 同系列模型：<a href="https://huggingface.co/hoilai-ltd/Adhara2-WSV-Pulsar-12B" target="_blank" rel="noopener noreferrer">Adhara2-WSV-Pulsar-12B</a> · <a href="https://huggingface.co/hoilai-ltd/Adhara2-WSV-Horizon-27B-Preview" target="_blank" rel="noopener noreferrer">Adhara2-WSV-Horizon-27B-Preview</a> · <a href="https://huggingface.co/hoilai-ltd/StarLife-V1-WSV" target="_blank" rel="noopener noreferrer">StarLife-V1-WSV</a></p>

<figure class="mfig-figure"><img src="/images/adhara2-0-3b/starlife-logo.avif" alt="代表 Adhara2 持續學習研究計畫的 StarLife 與 HoiLai 官方品牌橫幅" width="900" height="288" loading="lazy" /><figcaption class="mfig-caption">FIG 01 // 與 Adhara2 及 WSV 模型家族相關的 StarLife / HoiLai 官方視覺識別。來源：<a href="https://huggingface.co/hoilai-ltd" target="_blank" rel="noopener noreferrer">huggingface.co/hoilai-ltd</a>。</figcaption></figure>

---

## 1. 專案定位與純 PyTorch AST 防火牆

Adhara2-0.3B 的定位非常清楚：它是**研究預覽版（research preview）**，並非用來取代 7B–700B 規模通用助理模型。對系統工程師而言，儲存庫（`umr-xiaomai/Adhara2`）最值得關注的是其嚴格的**從零血統（`created_from_scratch: true`）**：整個管線完全沒有載入任何預訓練權重，並且透過純 PyTorch **抽象語法樹（Abstract Syntax Tree, `AST`）**防火牆明確禁止匯入高階大型語言模型（Large Language Model, `LLM`）或外部封裝套件：

| 防火牆類別 | 禁止套件 | 工程設計理由 |
| :--- | :--- | :--- |
| **模型與訓練框架** | `transformers`、`huggingface_hub`、`peft`、`trl`、`vllm` | 確保每個注意力區塊、旋轉位置編碼（RoPE）縮放路徑、快權重更新與推論迴圈皆由專案自行掌控，沒有隱藏的權重載入器。 |
| **外部斷詞器與自然語言處理（NLP）工具** | `tiktoken`、`sentencepiece`、`jieba` | 強制使用自包含的 `ByteBPE`（位元組層級 Byte Pair Encoding）斷詞器，在中英文與任意 Unicode 間提供決定性的 UTF-8（Unicode 8 位元可變長度編碼）位元組回退。 |
| **外部 API（應用程式介面）與本地資料庫** | `openai`、`anthropic`、`ollama`、`sqlite3` | 防止意外委派至雲端推論，或在明確的張量／JSON（JavaScript Object Notation）狀態檔之外偷藏 SQLite（嵌入式 SQL 資料庫）記憶庫。 |

這項紀律的確帶來生態系代價（例如目前尚未提供開箱即用的 `vLLM` 高吞吐量 LLM 推論引擎或 `GGUF` 量化模型檔案格式匯出），但讓每一項基準測試、回滾機制與參數計數都具備極高的可稽核性。

<figure class="mfig-figure"><img src="/images/adhara2-0-3b/hf-adhara2-model-card.avif" alt="hoilai-ltd/Adhara2-0.3B 官方 Hugging Face 模型頁面截圖，展示 Apache-2.0 授權、規格與發布說明" width="1200" height="816" loading="lazy" /><figcaption class="mfig-caption">FIG 02 // hoilai-ltd/Adhara2-0.3B 官方 Hugging Face 模型卡，記錄其 Apache-2.0 授權、零預訓練權重血統與檢查點結構。來源：<a href="https://huggingface.co/hoilai-ltd/Adhara2-0.3B" target="_blank" rel="noopener noreferrer">huggingface.co/hoilai-ltd/Adhara2-0.3B</a>。</figcaption></figure>

---

## 2. `Adhara2-0.3B`（`mid` 預設組態）完整架構規格

釋出的檢查點對應 Adhara2 家族中的 **`mid`** 預設組態。其權重檔（`soul.pt`，`format_version: 4`，以 **Brain Floating Point 16 (`BF16`)** 格式儲存，檔案約 **768.85 MB**）明確分離了慢速結構知識與快速對話適應：

- **活躍總參數量：** `363,373,680`（**363.37M**）
  - **慢速骨幹（Slow Backbone）：** `342.40M` 參數（僅在受守護離線睡眠鞏固期間更新）
  - **Titans 快權重（Fast Weights）：** `20.97M` 參數（駐留 VRAM，另配有獨立的 `20.97M` **動量緩衝區 momentum buffer**）

完整硬體與模型架構規格如下：

| 元件 | 確切規格 | 技術說明 |
| :--- | :--- | :--- |
| **Transformer 深度與注意力** | `20` 層（`3:1` 混合）：`15` 層 Local-4K 滑動視窗 + `5` 層全域 **YaRN** **GQA** | 每 4 層配置一層全域注意力，以抑制二次方成長的 **鍵值快取（Key-Value, `KV`）** 記憶體需求，同時保留長距召回能力。 |
| **隱藏層與前饋網路（FFN）維度** | `d_model = 1024`、`ffn_hidden = 2880`（**SwiGLU**） | **SwiGLU**（Swish-Gated Linear Unit）取代傳統雙矩陣多層感知器（Multi-Layer Perceptron, MLP），在相同運算量下提供更佳的參數效率。 |
| **注意力頭與詞嵌入** | `16Q : 4KV`（**分組查詢注意力 Grouped-Query Attention, `GQA`**，`head_dim = 64`）、`tie_embeddings = true` | 4:1 的 Q/KV 共享比例將 KV-cache 體積縮小為多頭注意力的 1/4；輸入與輸出詞嵌入共享權重。 |
| **位置編碼** | **旋轉位置編碼（Rotary Position Embedding, `RoPE`）**，`rope_theta = 500000.0`、`max_seq_len = 4096` | 支援透過 **YaRN**（Yet another RoPE extensioN）與 **Dynamic NTK**（神經切線核感知基底縮放，Neural Tangent Kernel）進行長上下文外推。 |
| **斷詞器（`ByteBPE`）** | `32,768` 詞表，零 `<UNK>` 未知詞 | **位元組層級 BPE（Byte-level Byte Pair Encoding, `ByteBPE`）**，內含 `8` 個固定特殊 token（`<PAD>` 填充、`<BOS>` 句首、`<EOS>` 句尾至 `<SEP>` 分隔），完整支援 **中日韓（`CJK`）** 與二進位回退。 |
| **隱空間調節** | `16D` 無標籤隱空間狀態，透過 **自適應層正規化（Adaptive Layer Normalization, `AdaLN`）** | 以 16 維內部狀態向量動態調節層正規化的縮放與偏移，不依賴寫死的情緒標籤。 |
| **Titans 快權重** | `memory_dim = 512`、`memory_hidden = 1024`、`memory_chunk_size = 512`、`memory_max_lr = 0.25`、`norm_cap = 12.0`、`grad_clip = 1.0`、`20` banks | 受 **Titans** 啟發的測試期神經記憶：在嚴格的範數與梯度上限內進行線上更新。 |
| **KV-Cache 記憶體（`BF16`）** | `0.68 GB @ 128K` · `5.06 GB @ 1M` · `10.06 GB @ 2M` | `3:1` 滑動視窗與 `16:4` GQA 讓理論 KV-cache 隨上下文長度呈次線性成長。 |
| **推論記憶體佔用** | 約 `1.1–1.4 GB` VRAM（**BF16**）或純 CPU（**FP32**） | 可輕鬆部署於消費級 GPU（圖形處理器）、邊緣工作站或純 CPU（中央處理器）容器。 |
| **預訓練硬體** | **`2× 華為 Ascend 910A (32 GB)`** **神經處理單元（`NPU`）** | 採用華為昇騰異構計算架構 **CANN 8.0**（Compute Architecture for Neural Networks）+ **PyTorch 2.1** + **華為集合通訊函式庫（`HCCL`）** **分散式資料並行（`DDP`）** 訓練。 |

> **精度縮寫速查：** **BF16** 保留了與 **FP32**（32 位元單精度浮點數）相同的 8-bit 指數範圍，訓練時數值較穩定；**FP16**（IEEE 16 位元半精度浮點數）則將位元留給尾數，缺乏損失縮放（loss scaling）時較容易溢位。

### 模型家族預設組態（Presets）

在 Adhara2 程式碼庫中，`Adhara2-0.3B` 位於可擴展組態階梯的 **`mid`** 層級：

| 預設組態 | 在 Adhara2 家族中的角色 | 狀態 |
| :--- | :--- | :--- |
| **`tiny`** | 用於本機快速除錯的最小煙霧測試／單元測試組態 | 程式碼庫預設 |
| **`mini`** | 用於消融實驗的緊湊層級 | 程式碼庫預設 |
| **`base`** | 低於 `mid` 的入門研究層級 | 程式碼庫預設 |
| **`mid`** | **`Adhara2-0.3B`**（`363.37M` 活躍參數、`20` 層、`d_model=1024`、`16Q:4KV`） | **已釋出（`Apache-2.0`）** |
| **`pro`** | 高於 `mid` 的中型進階組態 | 程式碼庫預設 |
| **`1b`** | 路線圖旗艦層級（`1B → 4B → 8B` 擴展計畫第一站） | 路線圖規劃 |
| **`xl`** | 頂級多節點擴展預設（適合 **FSDP2** / **ZeRO-3** 等分片訓練架構） | 程式碼庫預設 |

已釋出的 `0.3B` 模型可透過 **DDP** 在兩張 Ascend 910A 上完成訓練；若進一步擴展至 `1B`、`4B`、`8B`，則需要 PyTorch **完全分片資料並行 2（`FSDP2`）** 或 DeepSpeed **零冗餘最佳化器第 3 階段（`ZeRO-3`）** 等方案將參數、梯度與最佳化器狀態分散至多張運算卡。

---

## 3. 持續學習管線內部機制

Adhara2-0.3B 並不允許使用者的每句輸入直接改寫骨幹權重，而是在對話輸入與永久權重更新之間設置了**六道防線**。

<figure class="mfig-figure"><img src="/images/adhara2-0-3b/adhara2-architecture-pipeline.zh-hant.svg" alt="Adhara2-0.3B 持續學習管線的單色編輯風格架構圖，涵蓋寫入閘門、證據帳本、多租戶狀態池、Titans 快權重與 SwiGLUMicroExpert 以及受守護離線睡眠鞏固" width="960" height="520" loading="lazy" /><figcaption class="mfig-caption">FIG 03 // Adhara2-0.3B 端到端持續學習管線：將線上寫入閘門、租戶隔離的 Titans 快權重與零初始化 SwiGLUMicroExpert 神經新生，與具備原子回滾的離線睡眠鞏固完全解耦。來源：依據 <a href="https://github.com/umr-xiaomai/Adhara2" target="_blank" rel="noopener noreferrer">umr-xiaomai/Adhara2</a> 架構整理。</figcaption></figure>

### 3.1 寫入準入閘門（Write Admission Gate）與沙箱隔離
每筆對話或事件在接觸長期狀態前，都必須通過 **Write Admission Gate**。當 **`trust_score < 0.25`** 時，該輸入會被導入**沙箱隔離區（sandbox quarantine）**，防止低信任雜訊或提示詞注入汙染快權重與證據儲存。

### 3.2 證據帳本（Evidence Ledger, `users/*.evidence.json`）
通過驗證的事實與偏好更新會寫入各租戶專屬的 `users/*.evidence.json`。每份帳本上限為 **512 筆條目**與 **128 個知識缺口（gaps）**，支援 **`strict`** 與 **`auto`** 兩種驗證模式，透過 **`ambiguity_margin = 0.04`** 偵測衝突信念，並以 **`as_of`** 時間戳追蹤有效期。

### 3.3 Titans 線上快權重與結構性神經新生（`SwiGLUMicroExpert`）
在不擾動 `342.40M` 慢速骨幹的前提下，線上適應透過兩條路徑完成：

1. **Titans 線上快權重（`20.97M`）：** `20` 個分塊記憶庫（`memory_chunk_size = 512`）直接在 VRAM 內執行有界測試期梯度更新（`memory_max_lr = 0.25`、`norm_cap = 12.0`、`grad_clip = 1.0`）。
2. **結構性神經新生（`SwiGLUMicroExpert`）：** 當現有容量面對新領域趨於飽和時，模型會生成路由式的 **`SwiGLUMicroExpert`** 模組，採用**零初始化誕生（zero-init birth）**（確保誕生當下的前向輸出在數學上與誕生前一致）、**Top-2 餘弦路由（cosine routing）**，並鎖定 **`train_experts_only = True`**，讓梯度僅微調新專家而非覆蓋既有通用能力。

### 3.4 自主 `<MEM>` / `<AI>` 路由與隱性不滿偵測
推論期間，模型會自主區分記憶操作（`<MEM>`）與助理推理／生成（`<AI>`），並搭配**隱性不滿偵測**，將可能的使用者糾正或召回失敗標記為後續偏好對齊的候選樣本。

### 3.5 受守護睡眠鞏固（以 `nats` 為單位的原子回滾）
當伺服器進入離線鞏固（「睡眠」）流程時：

1. 先建立當前權重的 **CPU 快照（snapshot）**。
2. 透過**經驗重播（experience replay）**混合新接受的證據與歷史樣本。
3. 執行 **簡單偏好最佳化（Simple Preference Optimization, `SimPO`）**——一種不需額外參考模型（reference-free）的偏好目標函數，直接最佳化偏好與拒絕回覆間的長度正規化獎勵邊際。
4. 使用 **`64` 道雙語驗證探針**同時評估 **`slow`**（慢速骨幹）與 **`live`**（即時快權重）兩條路徑。
5. **原子回滾：** 損失以自然對數資訊單位 **`nats`**（與以 2 為底的 bit 對應）衡量。只要平均探針漂移超過 **`0.05 nats`**，候選權重便會被丟棄並原子性地還原至 CPU 快照。

### 3.6 多租戶 `PerUserMemoryPool`
為了在單一 GPU 上安全服務多位使用者，**`PerUserMemoryPool`** 建立了三層狀態階層：**活躍 VRAM 插槽 ↔ 主機 RAM 最近最少使用（Least Recently Used, `LRU`）快取 ↔ 磁碟 `users/<hash>.pt`**，並提供 **`DELETE /api/users/{user_id}/memory`** API 以確定性地清除特定使用者的記憶與證據帳本。

---

## 4. 三階段訓練配方與官方基準測試稽核

釋出的 `Adhara2-0.3B` 在總計 **`434,095,483` 個獨立 token**、**`670,994` 筆樣本**的雙語偏重語料上從零訓練（語言比例為 **`70%` 中文 / `25%` 英文 / `5%` 其他語言**）。

| 訓練階段 | 步數／資料量 | 核心目標與官方指標 |
| :--- | :--- | :--- |
| **Stage 1：基礎預訓練** | `34,000` 步（約 `2.23B` tokens） | 於 `2× Ascend 910A` 從隨機初始化預測下一個 token；最佳 **`val_loss = 1.5316`**。 |
| **Stage 2：持續召回訓練** | `+13,500` 步（累計約 `3.11B` tokens） | 混合一般語料與 **`1,686` 段召回事件（recall episodes）**；`last_recall_loss = 1.3591`，第 `46550` 步達最佳 **`val_loss = 1.5370`**。 |
| **Stage 3：SimPO 偏好對齊** | `459` 組偏好對、**`2 epochs`** | 無參考模型 SimPO 微調；獎勵邊際由 **`-1.0240 → +5.3744`**，**訓練勝率 `100.0%`**。 |

<figure class="mfig-figure"><img src="/images/adhara2-0-3b/adhara2-benchmarks-chart.zh-hant.svg" alt="靜態編輯圖表，彙整 Adhara2-0.3B 在 eval_recall.json 的反事實召回準確率、exp4 五隨機種子受守護 SimPO 穩定性，以及 EXP5 千輪持續學習關鍵指標" width="960" height="470" loading="lazy" /><figcaption class="mfig-caption">FIG 04 // Adhara2-0.3B 官方儲存庫驗證數據。左：反事實召回準確率（36 組）顯示目前增益由歷史上下文驅動，修正題型仍具挑戰；右：exp4 五隨機種子受守護 SimPO 穩定性與 EXP5 千輪持續成長結果。來源：<a href="https://github.com/umr-xiaomai/Adhara2" target="_blank" rel="noopener noreferrer">umr-xiaomai/Adhara2</a>。</figcaption></figure>

### 4.1 基準 1：反事實召回（`eval_recall.json`，36 組 / 72 案例）

這項評測檢驗模型能否在 `direct`、`distractor` 與 `correction` 三類情境中選出正確的使用者反事實偏好。

| 評測條件 | 整體準確率 | 關鍵觀察 |
| :--- | :--- | :--- |
| **`baseline`** | `50.00%` | 無歷史與記憶時，二選一平衡資料集的隨機基準。 |
| **`memory_only`** | `50.00%`（睡眠前 exact match 為 `0.0%`） | **重要限制：** 尚未經過睡眠鞏固的線上快權重，單獨使用時仍未超越隨機機率。 |
| **`history_only`** | **`79.17%`**（圖 04 顯示為 `79.2%`） | 上下文歷史帶動主要增益：**`direct 87.50%`**、**`distractor 87.50%`**、**`correction 62.50%`**。 |
| **`both`（歷史 + 記憶）** | **`79.17%`** | 與 `history_only` 持平；另需留意 Stage 2 **SimPO 之前**曾達 **`86.11%`**，反映對齊與召回間的取捨。 |

### 4.2 基準 2：六階段生命週期診斷（`eval_lifetime.json`，12 組 / 36 探針）

此診斷追蹤在**獨立、原始且未受保護的睡眠週期**（`standalone_raw_unprotected`）下，保留知識（`retained`）與修正知識（`corrected`）的變化：

| 階段 | 關鍵指標軌跡（`eval_lifetime.json`） | 診斷解讀 |
| :--- | :--- | :--- |
| **1. `baseline`** | 初始狀態 · `retained 33.33%` · `corrected 41.67%` · `loss 5.0194` | 線上暴露與鞏固前的基準表現。 |
| **2. `after_online_write`** | 睡眠前快權重寫入 | 即時記憶緩衝區吸收新對話，慢速骨幹保持凍結。 |
| **3. `before_sleep`** | 鞏固前檢查點 | 記錄任何離線梯度更新前的線上穩定度。 |
| **4. `after_sleep_raw`** | 未受保護的原始睡眠更新 | 凸顯缺乏回滾閘門與專家隔離時的潛在風險。 |
| **5. `after_save`** | 磁碟序列化（`soul.pt`） | 驗證快權重、骨幹與中繼資料能一致寫出。 |
| **6. `after_reload`** | **`retained 66.67%`** · **`corrected 25.00%`** · **`loss 2.1932`** | 損失大幅下降（`5.0194 → 2.1932`）且保留率倍增（`33.33% → 66.67%`），但 **`corrected` 下滑（`41.67% → 25.00%`）**——這正是催生下方 v1.0.1 受守護稽核的直接原因。 |

### 4.3 持續成長稽核套件（`v101_continual_growth_audit.json`）

為驗證 v1.0.1 的修正效果，官方在 **NVIDIA RTX 4090** 與 **PyTorch `2.13.0+cu132`** 上公開了完整稽核結果。

#### `exp1_lifetime_4way` — 五種鞏固策略對比

| 策略變體 | 保護與更新範圍 | 架構角色 |
| :--- | :--- | :--- |
| **`no_sleep`** | 不執行離線更新 | 穩定度下界對照組（零骨幹漂移、零鞏固增益）。 |
| **`raw_unprotected_sleep`** | 無帳本對帳、無探針回滾 | 重現 `eval_lifetime.json` 中的未保護脆弱性。 |
| **`reconciled_unprotected_sleep`** | 僅執行 Evidence Ledger 對帳，無探針保護 | 獨立檢驗結構化事實對帳的單獨效益。 |
| **`reconciled_guarded_full_bb`** | 對帳 + `0.05 nats` 探針保護，更新全骨幹 | 測試單靠回滾閘門能否馴服全骨幹 SimPO 漂移。 |
| **`reconciled_guarded_micro_expert`** | 對帳 + `0.05 nats` 探針保護，`train_experts_only=True` | v1.0.1 目標架構，將更新嚴格限制於零初始化微專家。 |

#### `exp3_v100_vs_v101_audit` — 數值正確性修復

| 稽核項目 | v1.0.0（修復前） | v1.0.1（修復後） | 工程意義 |
| :--- | :--- | :--- | :--- |
| **微專家零初始化誕生差異** | `1.9390` / `2.5909` | **`8.34e-6`** | 新增微專家不再於誕生瞬間衝擊前向輸出。 |
| **注意力前綴洩漏（Prefix Leak）** | `0.1383` | **`0.0`** | 徹底消除快取前綴邊界上的因果洩漏。 |
| **KV-Cache 一致性誤差** | `0.2264` | **`1.91e-5`** | 確保增量快取解碼與完整序列 logits 近乎完全一致。 |

#### `exp4_multiseed_simpo` — `0.05 nats` 閘門下的 5 隨機種子穩定性

| 組態名稱 | 更新範圍與步數 | 閘門通過率（5 種子） | 探針漂移（`nats`） | 關鍵結果 |
| :--- | :--- | :--- | :--- | :--- |
| **`FB-Aggressive-12st`** | 全骨幹、12 步、激進學習率 | **`0/5`** | **`6.50`** | 所有種子皆發生嚴重漂移並被 `0.05 nats` 閘門攔截。 |
| **`FB-Gentle-8st`** | 全骨幹、8 步、溫和學習率 | **`3/5`** | **`0.041`** | 僅 3/5 種子勉強過關，對隨機初始化相當敏感。 |
| **`ME-HighLR-12st`** | 僅微專家、12 步、高學習率 | 壓力測試組態 | 受閘門約束 | 測試微專家對高學習率的容忍邊界。 |
| **`ME-Gentle-8st`** | 僅微專家、8 步、溫和學習率 | **`5/5`** | **`+0.0005`** | 100% 通過率，雙語探針幾乎零漂移。 |
| **`ME-MultiStep-24st`** | 僅微專家、24 步 | **`5/5`** | **`−0.0007`** | **綜合最佳：** 100% 通過率、負漂移（探針略微改善），**訓練勝率 `97.5%`**。 |

#### `exp5_long_horizon_continual` — 5 領域、1,000 輪對話、50 次睡眠

| 長期持續學習指標 | 實測數值 | 意義 |
| :--- | :--- | :--- |
| **測試負載** | `5` 個連續領域 · `1,000` 輪 · `50` 次睡眠 | 檢驗長時間反覆累積下的穩定度。 |
| **參數成長** | **`363.87M → 365.83M`**（`+1.96M` 參數） | 受控的稀疏神經新生，總體膨脹 `< 0.6%`。 |
| **睡眠接受率** | **`48.0 / 50`**（`96%`） | 僅 2 次觸發閘門並執行原子回滾。 |
| **已見領域勝率（Seen WR）** | **`0.767`** | 對學習過的領域偏好維持良好表現。 |
| **舊領域遺忘勝率（Forgetting WR）** | **`0.0`** | 稽核測試中未觀察到舊領域退化迴歸。 |
| **慢速骨幹探針漂移** | **`0.0055 nats`** | 歷經 50 次連續睡眠後，仍低於 `0.05 nats` 上限約 9 倍。 |

---

## 5. 快速上手、HTTP API 與內建 Web 介面

得益於純 PyTorch AST 防火牆，本機執行 Adhara2-0.3B 僅需 Python、PyTorch 與官方儲存庫。

<figure class="mfig-figure"><img src="/images/adhara2-0-3b/github-adhara2-repo.avif" alt="umr-xiaomai/Adhara2 官方 GitHub 儲存庫截圖，顯示純 PyTorch 程式碼結構與文件" width="1200" height="816" loading="lazy" /><figcaption class="mfig-caption">FIG 05 // umr-xiaomai/Adhara2 官方儲存庫，包含純 PyTorch 架構、Evidence Ledger、持續成長稽核腳本與內建 Web 伺服器。來源：<a href="https://github.com/umr-xiaomai/Adhara2" target="_blank" rel="noopener noreferrer">github.com/umr-xiaomai/Adhara2</a>。</figcaption></figure>

```bash
# 1. 取得程式碼庫
git clone https://github.com/umr-xiaomai/Adhara2.git
cd Adhara2

# 2. 自 Hugging Face 下載 BF16 權重檔（約 768.85 MB soul.pt）：
#    https://huggingface.co/hoilai-ltd/Adhara2-0.3B

# 3. 啟動內建伺服器後可檢視三個路由介面：
#    - /       : 總覽與執行狀態
#    - /chat   : 互動式多輪對話介面
#    - /brain  : 記憶庫、16D 隱空間狀態與睡眠診斷面板
```

針對多租戶後端合規需求，亦提供確定性的記憶清除端點：

```bash
# 徹底清除特定租戶的快權重狀態與 Evidence Ledger 檔案
curl -X DELETE "http://localhost:8000/api/users/{user_id}/memory"
```

---

## 6. 誠實的限制、路線圖與 `hoilai-ltd` 同系列模型

嚴謹的工程評測必須同時呈現亮點與目前的邊界條件：

- **研究預覽規模（`0.3B`）：** Adhara2-0.3B **並非**用來取代 7B–700B 模型處理廣域知識、複雜程式開發或多步推理。
- **睡眠前 `memory_only` 落差：** 在 `eval_recall.json` 中，`memory_only` 為 **`50.0%`（睡眠前 exact match 為 `0.0%`）**，顯示目前的反事實召回仍高度仰賴對話歷史與睡眠後的鞏固結果。
- **語料明顯偏重中文：** 訓練資料為 **`70%` 中文 / `25%` 英文 / `5%` 其他**，非中文流暢度與領域覆蓋度相對受限。
- **生態系與維運缺口：** 目前**尚未支援 `GGUF` 或 `vLLM`**，且內建 HTTP（超文字傳輸協定）伺服器**沒有內建驗證機制**（對外暴露前請務必置於具 TLS（傳輸層安全性協定）與身分驗證的反向代理後方）。
- **擴展路線圖：** 官方規劃沿著 **`1B → 4B → 8B`** 路線逐步放大規模，以驗證 Titans 快權重與微專家神經新生在更大參數下是否同樣穩定。

### `hoilai-ltd` 同系列模型

除了從零訓練的 Adhara2-0.3B 研究線，`hoilai-ltd` 組織下也維護了數款較大規模的 **WSV** 系列模型：

- **`Adhara2-WSV-Pulsar-12B`** — Adhara2-WSV 路線的 12B 級別模型
- **`Adhara2-WSV-Horizon-27B-Preview`** — Adhara2-WSV 路線的 27B 級別預覽版
- **`StarLife-V1-WSV`** — StarLife 計畫下的 WSV 伴隨版本

<figure class="mfig-figure"><img src="/images/adhara2-0-3b/hf-hoilai-org.avif" alt="hoilai-ltd Hugging Face 組織頁面截圖，列出 Adhara2-0.3B 與同系列 WSV 模型" width="1200" height="506" loading="lazy" /><figcaption class="mfig-caption">FIG 06 // hoilai-ltd Hugging Face 組織頁面，同時展示 Adhara2-0.3B 以及同系列 Adhara2-WSV-Pulsar-12B、Adhara2-WSV-Horizon-27B-Preview 與 StarLife-V1-WSV。來源：<a href="https://huggingface.co/hoilai-ltd" target="_blank" rel="noopener noreferrer">huggingface.co/hoilai-ltd</a>。</figcaption></figure>

---

## 結語

即使你短期內不會把 `363.37M` 參數的模型放上正式環境，**Adhara2-0.3B** 仍是一份極具參考價值的**安全持續學習藍圖**。它最可遷移的工程啟發並非單一跑分，而是**寫入準入閘門**、**零初始化微專家誕生（誤差僅 `8.34e-6`）**與**以 `nats` 為單位的原子回滾（上限 `0.05`）**這組設計——這套機制實證上將脆弱的全骨幹 SimPO（`0/5` 通過、`6.50 nats` 漂移）轉化為 5 個隨機種子皆 **`5/5` 通過、`−0.0007 nats` 負漂移**的微專家睡眠週期，並在千輪持續對話中達成 **`48/50` 次成功接受**。

<p class="mfig-source-note"><strong>原文與權威連結總整理：</strong> <a href="https://huggingface.co/hoilai-ltd/Adhara2-0.3B" target="_blank" rel="noopener noreferrer">hoilai-ltd/Adhara2-0.3B (Hugging Face)</a> · <a href="https://github.com/umr-xiaomai/Adhara2" target="_blank" rel="noopener noreferrer">umr-xiaomai/Adhara2 (GitHub)</a> · <a href="https://huggingface.co/hoilai-ltd" target="_blank" rel="noopener noreferrer">hoilai-ltd Organization</a> · <a href="https://www.hoilai.com/news/63" target="_blank" rel="noopener noreferrer">HoiLai Official Release Announcement (/news/63)</a>（EdgeOne 來源偶發 HTTP 522）· <a href="https://huggingface.co/hoilai-ltd/Adhara2-WSV-Pulsar-12B" target="_blank" rel="noopener noreferrer">Adhara2-WSV-Pulsar-12B</a> · <a href="https://huggingface.co/hoilai-ltd/Adhara2-WSV-Horizon-27B-Preview" target="_blank" rel="noopener noreferrer">Adhara2-WSV-Horizon-27B-Preview</a> · <a href="https://huggingface.co/hoilai-ltd/StarLife-V1-WSV" target="_blank" rel="noopener noreferrer">StarLife-V1-WSV</a></p>
