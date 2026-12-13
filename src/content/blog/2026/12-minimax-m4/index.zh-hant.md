---
title: "MiniMax M4 深度解析：2.74T MoE 架構、MSA2 前瞻稀疏注意力與 28 專家強化學習"
description: "深入解析 MiniMax M4（2.74T 總參數／66B 啟用 MoE、1M 上下文）：結合 MSA2 前瞻稀疏注意力與 MFlashKV 非同步 SSD 卸載、以 MOPD 蒸餾整合 28 個領域 RL 專家，在 30 項基準測試奪下 27 項開源權重 SOTA，並在昇騰 950DT 實現 1,589 tps/chip 推論效率。"
pubDate: 2026-12-03T00:06:34+01:00
category: "AI Research"
tags: ["LLM", "MiniMax M4", "MoE", "Sparse Attention", "Reinforcement Learning", "Inference"]
keywords: ["MiniMax M4", "MoE 混合專家", "MSA2 前瞻稀疏注意力", "MFlashKV", "多模態 AI", "強化學習 RL", "LLM 推理最佳化", "開源權重模型", "AI 工程師", "AI 研究員"]
featured: false
author: "Alex Trinity"
readTime: "14 min read"
cardImage: "./cover.webp"
cardImageAlt: "包含 MiniMax 官方標誌、Figure 1 代理基準與昇騰 950DT 推論效率及 M4 核心規格的文章封面"
---

# MiniMax M4 深度解析：2.74T MoE 架構、MSA2 前瞻稀疏注意力與 28 專家強化學習

2026 年 12 月 3 日，MiniMax 正式發表新一代開源權重旗艦多模態模型 **MiniMax M4（`MiniMax-M4`）**。與單純堆疊參數量或依賴超高頻寬 HBM 的傳統路線不同，M4 的核心設計命題直指當代大型語言模型最現實的瓶頸：**在算力、記憶體容量與記憶體頻寬受限的硬體條件下，持續擴展模型智慧與長上下文推論效率**。透過 2.74 兆總參數（每 token 僅啟用 66B）的原生多模態 MoE 主幹、支援 1M token 的 **MSA2 前瞻稀疏注意力**、**MFlashKV** GPU 驅動 SSD 非同步卸載，以及先擴展至 **28 個領域 RL 專家**再透過 **MOPD** 蒸餾合一的後訓練管線，M4 在 30 項權威基準測試中拿下 **27 項開源權重 SOTA**，同時在華為昇騰 950DT 上跑出與 NVIDIA GB300 同級的解碼吞吐量。

<p class="mfig-source-note"><span class="mfig-source-label">官方原文來源</span> <a href="https://github.com/MiniMax-AI/MiniMax-M4/blob/main/docs/MiniMax_M4_Technical_Report.pdf" target="_blank" rel="noopener noreferrer">MiniMax-M4: Scaling Model Intelligence Under Compute Constraints</a> · <a href="https://github.com/MiniMax-AI/MiniMax-M4" target="_blank" rel="noopener noreferrer">MiniMax-AI/MiniMax-M4</a> · <a href="https://platform.minimax.io/docs/release-notes/models" target="_blank" rel="noopener noreferrer">Models - MiniMax API Docs</a> · <a href="https://huggingface.co/MiniMaxAI" target="_blank" rel="noopener noreferrer">Hugging Face (MiniMaxAI)</a></p>

<div class="mfig-lead">
  <div class="mfig-lead-head">
    <span class="mfig-lead-kicker">30 秒重點總覽 // MINIMAX M4（2026.12.03 發表）</span>
    <h3 class="mfig-lead-title">2.74T 稀疏 MoE × MSA2 前瞻注意力 × 28 專家 MOPD 蒸餾</h3>
    <p class="mfig-lead-sub">以 66B 啟用參數支撐 1M 上下文多模態代理任務，兼顧 FP4/FP8 量化感知訓練與極致推論性價比。</p>
  </div>
  <div class="mfig-lead-grid">
    <div>
      <strong>2.74T / 66B MoE 與 1M 上下文</strong>
      <span>68 層主幹（前 4 層 Dense + 64 層 MoE）、384 個路由專家（top-4 + 1 共享專家），並整合 ~631M MiniMax ViT 原生多模態視覺路徑。</span>
    </div>
    <div>
      <strong>MSA2 與 MFlashKV</strong>
      <span><code>m=2</code> 跨層索引前瞻搭配 4 倍壓縮索引器與無旋轉 Value（Rotary-Free Values），FP8 Decode Kernel 速度達 MSA 的 <code>8.00x</code>，冷 KV 直接以 4 KiB 頁面非同步卸載至 SSD。</span>
    </div>
    <div>
      <strong>28 專家 RL 與 MOPD 蒸餾</strong>
      <span>以 MSynth + Mill 自動合成任務，先以 CISPO 訓練橫跨 7 大以上領域的 28 位專家，再透過多教師同策略蒸餾（MOPD）無損合一。</span>
    </div>
    <div>
      <strong>27/30 開源 SOTA 與昇騰 950DT</strong>
      <span>在程式代理、研究工程、金融與晶片設計領域全面領先；於昇騰 950DT 在 100 tps/user 延遲下達到 <code>1,589 tps/chip</code>，API 定價低至 <code>$0.80 / $3.10</code> 每百萬 token。</span>
    </div>
  </div>
</div>

<figure class="mfig-frame">
  <img src="/images/minimax-m4/fig01-agentic-overview.avif" alt="MiniMax M4 在六大代理基準測試與昇騰 950DT 解碼吞吐量對比總覽" loading="eager" />
  <figcaption>圖 1：MiniMax M4（圖左）在六項核心代理與工程基準上的開源權重領先表現，以及（圖右）在華為昇騰 950DT 與 NVIDIA GB300／GB200 上的解碼吞吐量對比曲線。來源：MiniMax-AI/MiniMax-M4 官方技術報告 Figure 1。</figcaption>
</figure>

---

## 一、為什麼「算力受限下的智慧擴展」是 M4 的核心命題？

過去兩年，前沿模型的競爭重心正從單純的預訓練規模轉向**長程代理執行（Long-Horizon Agentic Execution）**與**測試時推理擴展（Test-Time Compute Scaling）**。然而，這兩者都會讓推論成本急劇膨脹：一方面，軟體工程、終端機操作與深度研究任務動輒累積數十萬至百萬 token 的上下文歷史；另一方面，高強度推理會產生大量輸出 token，將伺服器推向**記憶體容量與 HBM 頻寬雙重受限（Memory-Bound）**的懸崖。

MiniMax 在技術報告 Figure 1b 給出了一個極具指標性的硬體實測結果：在華為 **昇騰 950DT（Ascend 950DT）** 平台上——相較於 NVIDIA GB300，昇騰 950DT 的 HBM 容量僅為 **0.50x**（144 GB 對比 288 GB）、HBM 頻寬僅為 **0.50x**（4 TB/s 對比 8 TB/s）、FP8 峰值算力僅為 **0.20x**（1 PF 對比 5 PF）、FP4 峰值算力更只有 **0.13x**（2 PF 對比 15 PF）——但 2.74T 規模的 MiniMax M4 依然能在滿足 **100 tps/user** 互動延遲門檻的同時，達成 **1,589 tps/chip** 的單晶片解碼吞吐量，不僅追平 GB300 同級表現，更全面超越所有 GB200 基線。這背後仰賴的正是從架構、量化、稀疏注意力到 KV 快取卸載的系統級協同設計。

---

## 二、2.74T 參數 / 66B 啟用 MoE 主幹與原生多模態架構

<figure class="mfig-frame">
  <img src="/images/minimax-m4/fig03-m4-architecture.avif" alt="MiniMax M4 整體架構圖，展示堆疊式 MSA2 與模態分離 MoE 路由" loading="lazy" />
  <figcaption>圖 2：MiniMax M4 整體架構，呈現堆疊式 MSA2（含 m=2 前瞻索引、4 倍壓縮鍵序列與 Shared-KV MQA）以及針對文字與視覺 token 分離設計的 MoE 負載均衡機制。來源：MiniMax M4 Technical Report Figure 3。</figcaption>
</figure>

### 主幹維度與 MoE 配置

根據技術報告第 4.2 節，MiniMax M4 的語言主幹採用精細化稀疏混合專家（MoE）設計，總參數量達 **2.74T**，每個 token 僅啟用 **66B** 參數：

- **隱藏層維度（Hidden Size）**：`7,168`
- **總層數**：`68` 層，其中前 `4` 層為 Dense 層以穩定早期特徵表徵，其餘 `64` 層皆為 MoE 層。
- **MoE 專家配置**：每層包含 `384` 個路由專家（Routed Experts），採 `top-4` 路由，外加 `1` 個常駐啟用的共享專家（Shared Expert）；FFN 中間層維度為 `5,120`。
- **正規化設計**：全面採用零中心化均方根層正規化（Zero-Centered RMSNorm）與每頭獨立的 QK-Norm，以確保超大規模訓練與低精度量化下的數值穩定性。

### 原生多模態視覺路徑（MiniMax ViT）

M4 並非事後拼接視覺編碼器，而是在主幹設計階段便納入原生多模態路徑（第 2.2 節）：

- **MiniMax ViT 編碼器**：採用約 **631M 參數** 的 ViT-H 主幹，共 `32` 層、使用 GELU FFN，移除絕對位置嵌入與 `[CLS]` token，改採 **3D RoPE**（每個 80 維注意力頭中，時間 `t`、高度 `h`、寬度 `w` 各分配 `26` 維旋轉位置編碼）。
- **時空雙重壓縮**：輸入影像或影片先對齊至 `28` px 的倍數，經過 `2x14x14` 的 patch embedding（合併相鄰 2 幀時間維度），再透過 `2x2` 空間合併的 MLP 投影器，為靜態影像帶來 **4 倍** token 壓縮，為影片幀對帶來 **8 倍** token 壓縮。
- **模態分離的 MoE 負載均衡（第 2.4.1 節）**：針對文字與視覺 token 分佈差異極大的問題，M4 在同一組 MoE 專家上採取分離路由策略——文字 token 採用附帶狀態偏置更新（Stateful Bias Updates）的 **Token-Choice 路由**；視覺 token 則採用區塊級（Block-wise）**Expert-Choice 路由**，避免視覺序列擁擠特定專家導致文字訓練震盪。

### QAT 量化感知訓練、DSpark 草稿模型與 Muon 優化器

為了在推論端安全落地低精度運算而不損失準確率，MiniMax 從 1M-token 中期訓練（Mid-training）一路貫穿至 SFT 與 RL 階段全面導入 **QAT（Quantization-Aware Training）**（第 2.4.2–2.4.3 節）：

- **混合精度 QAT 策略**：路由 MoE 專家權重採用 **1D 區塊縮放 FP4（1D Block-Scaled FP4）**；注意力投影與共享專家採用 **FP8**；稀疏注意力的 `qkv` 採用 **FP8 E4M3**；MSA2 索引器的 Q/K 則採用區塊縮放 FP4。
- **DSpark 投機解碼草稿模型**：從 1M-token 訓練階段起同步聯合訓練一個 **5 層 Dense 結構的 DSpark 草稿模型**（梯度不反向傳播至主模型），並在 RL 階段結合線上 **Rollout Anchor Replay（RAR）** 機制持續對齊主模型分佈，顯著提升長輸出時的投機解碼接受率。
- **Muon 優化器（第 2.3 節）**：針對 2D 主幹矩陣採用 **Muon**，並設計客製化的 10 步 Newton-Schulz 迭代排程，能將低至 `10^-5` 的奇異值映射至接近 `1`；在後訓練 MOPD 蒸餾階段將動量 `beta` 調整為 `0.80` 以防過衝（overshoot）。其餘嵌入層、LM Head、正規化層與 ViT 則維持使用 **AdamW**。

---

## 三、MSA2 前瞻稀疏注意力與 MFlashKV：打破 1M 上下文的記憶體牆

在 1M token 上下文下，傳統全注意力或粗粒度稀疏注意力的瓶頸不只在於計算量，更在於 KV Cache 的 HBM 佔用與隨機讀取延遲。MiniMax M4 在全部 `68` 層引入 **MiniMax Sparse Attention 2（MSA2）**（第 2.1 與 3.1 節），從數學結構與硬體排程兩端同時重構注意力機制：

1. **Shared-KV MQA（共享鍵值多查詢注意力）**：每層配置 `H_q = 128` 個查詢頭，共享單一 `H_kv = 1` 的鍵值頭（分組比 `G = 128`），頭維度為 `d_h = 256`。
2. **Rotary-Free Values（無旋轉 Value 設計）**：每個頭的 `256` 維中，僅前 `d_R = 64` 維套用 RoPE 旋轉位置編碼（`k_j = [R_j c_j^R; c_j^N]`），而 Value 向量 `v_j = c_j^N` 僅取後方 `192` 維非旋轉分量。這項巧妙設計徹底消除了在 BF16/FP8 低精度下執行逆旋轉（Inverse Rotation）時產生的捨入誤差。
3. **細粒度區塊稀疏（Fine-Grained Block-Sparse）**：以 `B_k = 16` 個 token 為一個區塊，每次查詢僅精選 `k = 128` 個區塊（共 `2,048` 個 token）。更關鍵的是，一個 8-bit 壓縮後的 KV 區塊（`16 × 256` bytes）剛好等於 **`4 KiB`**，與作業系統及 NVMe SSD 的實體分頁大小嚴絲合縫對齊。
4. **4 倍壓縮多頭索引器與 `m = 2` 跨層前瞻（Indexer Lookahead）**：索引分支擁有 `H_I = 16` 個索引查詢頭與單一 `d_I = 128`（含 `d_R = 64` RoPE）索引鍵頭，並對鍵序列進行 **4 倍壓縮**（每 16-token 區塊僅對應 4 個壓縮鍵）。除前 `2` 層外，對於第 `n >= 2` 層，索引分支會直接讀取兩層之前的注意力後殘差 `x'_{n-2}`（即前瞻距離 `m = 2`），提前計算索引分數並發起非同步 SSD KV 預取，將漫長的 I/O 與索引延遲完全隱藏在中間 **2 個 MoE 區塊 + 1 個注意力區塊** 的計算時間內。

<figure class="mfig-frame">
  <img src="/images/minimax-m4/msa2-lookahead-pipeline.svg" alt="MSA2 m=2 跨層索引前瞻與 MFlashKV 4 KiB 非同步預取管線圖" loading="lazy" />
  <figcaption>圖 3：MSA2 的 m=2 跨層前瞻機制示意——第 n 層的稀疏索引評估提前於第 n-2 層殘差啟動，並透過 MFlashKV 以 4 KiB 頁面非同步預取 SSD 中的冷 KV 區塊，將 I/O 完全重疊隱藏。</figcaption>
</figure>

這種硬體親和的排程帶來了驚人的核心算子（Kernel）加速。根據技術報告 Figure 6，與初代 MSA 相比，MSA2 在各項操作上的相對 TFLOP/s 全面躍升：

- **BF16 Forward**：`3.98x`
- **BF16 Backward**：`1.54x`
- **FP8 Prefill**：`4.48x`
- **FP8 Decode**：高達 **`8.00x`**

<figure class="mfig-frame">
  <img src="/images/minimax-m4/fig04-msa2-kernel-tflops.avif" alt="QSA、GLM DSA、V4-Pro CSA、MSA 與 MSA2 相對核心算子 TFLOP/s 比較" loading="lazy" />
  <figcaption>圖 4：不同稀疏注意力架構（QSA、GLM DSA、V4-Pro CSA、MSA 與 MSA2）在 BF16 Forward/Backward 及 FP8 Prefill/Decode 下的相對 TFLOP/s 比較，MSA2 在 FP8 Decode 達到 MSA 的 8.00 倍。來源：MiniMax M4 Technical Report Figure 6。</figcaption>
</figure>

### MFlashKV 與 Fast MegaEngine 推論引擎

為了將 MSA2 的 `4 KiB` 區塊設計發揮到極致，MiniMax 實作了 **MFlashKV**（第 3.3.2 節）與 **Fast MegaEngine**（第 3.3.5 節）：

- **MFlashKV**：由 GPU 直接驅動非同步 SSD I/O，將冷（Cold）KV 歷史以 4 KiB 頁面形式卸載至本地或遠端 SSD 儲存池，並藉由 MSA2 的 `m = 2` 前瞻訊號精準預取所需區塊進 HBM，大幅降低單機記憶體壓力。
- **Fast MegaEngine**：採用持久化巨型核心（Persistent Megakernels）結合 8 路張量並行（8-way TP），並指派 **1 個專屬 GPU Rank（`Rank 0`）專責執行 Index Branch**，確保索引計算與主流水線零爭搶。

<figure class="mfig-frame">
  <img src="/images/minimax-m4/fig05-mflashkv-timeline.avif" alt="MFlashKV 執行時間軸展示非同步 SSD KV 讀取與運算重疊" loading="lazy" />
  <figcaption>圖 5：MFlashKV 執行時間軸，呈現基於 n-2 前瞻索引的非同步 SSD KV 讀取如何與後續層的計算完全重疊，消除冷 KV 存取延遲。來源：MiniMax M4 Technical Report Figure 11。</figcaption>
</figure>

---

## 互動式架構探索器：MSA2 前瞻管線與推論效能模擬

下方互動模組可讓你即時切換觀察 MSA2 的 `m = 2` 跨層前瞻時序、調整上下文長度與推理深度，並試算 MFlashKV 在不同部署規模下的 KV 卸載與節省比例：

<div id="mm4-demo" data-lang="zh-hant"></div>
<script src="/js/minimax-m4-demo.js" defer></script>

---

## 四、訓練管線、28 專家強化學習與 Forge / AFlow 基礎設施

<figure class="mfig-frame">
  <img src="/images/minimax-m4/fig02-rl-scaling-mopd.avif" alt="MiniMax M4 強化學習 Scale-Out 至 28 專家與 Scale-In MOPD 蒸餾架構" loading="lazy" />
  <figcaption>圖 6：MiniMax M4 後訓練擴展範式：先進行 Scale-Out 訓練 28 個領域專屬 RL 專家，再透過 Scale-In 的多教師同策略蒸餾（MOPD）整合為單一模型，實現不飽和的 RL 算力擴展（Scale-Up）。來源：MiniMax M4 Technical Report Figure 2。</figcaption>
</figure>

### 預訓練與三階段中期訓練

MiniMax M4 的預訓練在 `24K` 上下文長度下採用 **WSD（Warmup-Stable-Decay）學習率排程**（峰值學習率 `2e-5`，權重衰減 `0.1`）。隨後投入相當於預訓練 **20% 算力** 進行三階段中期訓練（Mid-training）：

1. **Stage 1**：透過 YaRN 將上下文窗口擴展至 `192K`。
2. **Stage 2**：進一步將上下文擴展至 `1M` token。
3. **Stage 3**：以 ChatML 格式進行 SFT 冷啟動，並建立五個顯式的推理深度等級（Reasoning Effort）：`low`、`medium`、`high`、`xhigh` 與 `max`。

### 28 位領域 RL 專家與 MOPD 多教師同策略蒸餾

後訓練強化學習（Post-Training RL）佔了預訓練 **21% 的算力**，核心分為「資料合成」、「多專家分治」與「同策略蒸餾合一」三步驟：

- **MSynth + Mill 自動任務合成**：以標準化 Harbor 格式自動建構 `(Query, World, Verifier)` 三元組任務環境，並透過 `Author -> Solver -> Reviewer` 閉環持續精煉題目難度與驗證器正確性。
- **Scale-Out（28 位領域專屬 RL 專家，Table 1）**：橫跨 7 大以上垂直領域，包含 **Coding（9 位）**、**Terminal Use & Agent（6 位）**、**Computer Use（4 位）**、**Design & Artifacts（2 位）**、**Science（2 位）**、**Cybersecurity（1 位）**、**Finance（2 位）** 與 **其他專業領域（2 位：法律／顧問與電路工程）**。訓練演算法採用 **CISPO**，並結合「推理長度」與「互動輪數」的聯合懲罰項，避免模型陷入無效的冗長思考。
- **Scale-In（MOPD 蒸餾合一）**：透過 **Multi-Teacher On-Policy Distillation（MOPD）** 將 28 位專家的能力無損收斂回單一模型。藉由階段式視界擴展（Staged Horizon Expansion），僅在字首階段花費 **10–15% 的 GPU 小時**，即可縮小高達 **80% 以上** 的能力落差。

### Forge 與 AFlow 後訓練基礎設施

<figure class="mfig-frame">
  <img src="/images/minimax-m4/fig06-forge-architecture.avif" alt="Forge 後訓練系統與 AFlow 閘道器架構圖" loading="lazy" />
  <figcaption>圖 7：Forge 與 AFlow 後訓練基礎設施架構，整合共置式 EPD 資源池、Fast MegaEngine、Delta 專家熱切換、Checkpoint 服務與零侵入式代理環境閘道器。來源：MiniMax M4 Technical Report Figure 20。</figcaption>
</figure>

為支撐 2.74T 模型的高併發 RL 訓練，MiniMax 打造了 **Forge** 系統與 **AFlow** 閘道器（第 6.4 節）：

- **共置式 EPD 與預測式排程**：將 Encode / Prefill / Decode（EPD）與訓練器共置於同一資源池，支援 **5–10 秒** 原地 P/D 角色熱切換；搭配預測式 Rollout 排程，吞吐量較固定 P/D 配置提升 **+51%**，較反應式排程提升 **+13%**。
- **Delta 專家熱切換**：由於不同領域專家僅微調部分權重，切換專家時只需傳送佔完整 Checkpoint **1–10%** 大小的 Delta 差異，耗時低於 **10 秒**。
- **Tree-MSA、Rollout 驅動 EPLB 與 AFlow**：針對樹狀搜尋軌跡最佳化 Tree-MSA、依據實際 Rollout 負載動態調整專家平行負載均衡（EPLB），並透過零侵入式的 **AFlow** 閘道器對接各式外部代理 Harness（如 MiniMax Code）。

---

## 五、基準測試全覽：30 項評測中奪下 27 項開源 SOTA

在最高推理深度（`max`）設定下，MiniMax M4 於技術報告 Table 2（第 55 頁）的 30 項基準測試中，擊敗 Kimi K3.1 Pro、DeepSeek-V4.1-Flash-1017 與 GLM-5.3，在 **27 項** 基準取得開源權重最高分，甚至在多項高難度工程與金融評測中逼近或超越閉源旗艦（Claude Opus 5.5、Claude Fable 5.2、Gemini 4 Neon）。

<figure class="mfig-frame">
  <img src="/images/minimax-m4/fig07-reasoning-effort-scaling.avif" alt="MiniMax M4 在五種推理深度下於 Code++、OSWorld V2.1 與 Frontier Finance 的分數隨輸出 token 變化曲線" loading="lazy" />
  <figcaption>圖 8：MiniMax M4 在 low 至 max 五種推理深度設定下，於 Code++、OSWorld V2.1 與 Frontier Finance 基準的分數與輸出 token 擴展曲線。來源：MiniMax M4 Technical Report Figure 28。</figcaption>
</figure>

### 1. 代理程式開發（Agentic Coding — 10/11 開源 SOTA）

| 基準測試 | MiniMax-M4 | Kimi K3.1 Pro | DeepSeek-V4.1-Flash-1017 | GLM-5.3 | Claude Opus 5.5 | Claude Fable 5.2 | Gemini 4 Neon |
|---|---:|---:|---:|---:|---:|---:|---:|
| FrontierCode-AA 2.0 | **33.0** | 25.5 | 28.2 | 21.6 | 46.9 | 48.8 | 44.4 |
| Terminal Bench 4.1 | 56.6 | **68.2** | 32.3 | 40.9 | 59.1 | 61.6 | 65.2 |
| SWE-Marathon v1.2 | **44.0** | 39.2 | 29.2 | 32.9 | 72.5 | 73.3 | 58.3 |
| SWE-SWEEP | **3.9** | 2.9 | 1.6 | 1.0 | 3.6 | 12.3 | 12.8 |
| Frontier SWE-v2 | **38.8** | 34.4 | 33.9 | 30.2 | 62.3 | 69.9 | 62.4 |
| ProgramBench | **40.0** | 31.5 | 29.1 | 19.0 | 65.0 | 63.5 | — |
| NL2Repo-Pro Bench | **44.3** | 40.3 | 37.7 | 30.6 | 61.7 | — | — |
| Vibe Code Bench v1.1.1 | **76.4** | 71.5 | 74.6 | 66.3 | 78.5 | 83.5 | 80.2 |
| Code++ (Internal) | **50.3** | 46.5 | 38.3 | 26.8 | 86.5 | — | 82.3 |
| Code Arena (WebDev Overall) | **1725.0** | 1682.0 | 1661.0 | 1623.0 | 1818.0 | 1819.0 | 1759.0 |
| DesignArena (HTML) | **1440.0** | 1402.0 | 1361.0 | 1335.0 | 1445.0 | 1460.0 | 1437.0 |

### 2. 科學研究與系統工程（Research & Systems Engineering — 5/6 開源 SOTA）

| 基準測試 | MiniMax-M4 | Kimi K3.1 Pro | DeepSeek-V4.1-Flash-1017 | GLM-5.3 | Claude Opus 5.5 | Gemini 4 Neon |
|---|---:|---:|---:|---:|---:|---:|
| PMPP-Hard | 85.5 | **86.9** | 85.5 | 81.1 | 86.9 | 85.5 |
| Terminal Bench Science | **42.9** | 38.1 | 12.9 | 8.1 | 58.7 | 70.5 |
| FrontierCS 2 (FCI) | **46.6** | 32.0 | 26.1 | 34.0 | 53.0 | 56.3 |
| FrontierRSI v1.1 | **15.8** | 13.7 | — | — | 31.1 | 32.5 |
| Posttrain Bench v1.2 | **38.2** | 36.5 | 30.5 | 34.5 | 43.8 | 40.6 |
| RSI-Infra Bench | **22.5** | 10.0 | 14.2 | 13.8 | 40.0 | 43.2 |

### 3. 通用代理、晶片工程與金融商業（金融領域 7/7 全滿貫）

- **通用代理（General Agent）**：Agent Arena 達 **`1194.0`**（開源 SOTA）、Vals Index v2.2 達 **`61.7`**（開源 SOTA）、OSWorld v2.1 達 **`80.0`**（開源 SOTA）；GDPx v1.0 為 `5.3`（略低於 Kimi K3.1 Pro 的 `6.3`）。
- **晶片工程（Chip Engineering）**：Analog Design Bench 達 **`88.7`**（開源 SOTA），Razavi-Bench 更衝上 **`94.3`**（開源 SOTA，超越 GPT-6.2 Sol 的 `92.7`）。
- **金融與商業（Finance & Business，7/7 開源 SOTA）**：Finance Agent v2 **`66.7`**、Vals Finance Index **`63.7`**、Frontier Finance **`64.1`**（超越 Claude Opus 5.5 的 `57.2` 與 GPT-6.2 Sol 的 `47.0`）、Banker Tool Bench **`75.5`**、EMB **`72.8`**、Tax Agent Bench **`44.5`**，並在 YC-Bench 創下 **`$2.9M`**（追平 Claude Opus 5.5 的 `$2.9M`）。

---

## 六、API 規格、定價與開源權重現況

目前開發者已可透過 MiniMax 官方 API 與 **MiniMax Code** 代理平台立即呼叫 `MiniMax-M4`：

- **Model ID**：`MiniMax-M4`
- **雙相容端點**：同時支援 Anthropic 相容端點（`https://api.minimax.io/anthropic`）與 OpenAI 相容端點（`https://api.minimax.io/v1`）。
- **推理深度控制**：透過參數 `output_config: {"effort": "max"}` 靈活切換 `low`、`medium`、`high`、`xhigh`、`max` 五個檔位。
- **API 定價（每百萬 token）**：
  - **Input**：`$0.80 / M` tokens
  - **Output**：`$3.10 / M` tokens
  - **Prompt Caching Read**：`$0.05 / M` tokens
  - *(對照輕量版 `MiniMax-M3.1-Flash` 為 Input `$0.15` / Output `$0.60` / Cached Read `$0.015`)*
- **開源權重進度**：Hugging Face 官方組織頁面（`MiniMaxAI`）已明確標註 *「We will release the weights soon.」*，權重即將公開釋出；同時 MiniMax 也於 `MiniMax-AI/Research` 倉庫開源了研究安全驗證腳本。

<p class="mfig-source-note"><span class="mfig-source-label">本文引用與官方原始連結總整理</span> <a href="https://github.com/MiniMax-AI/MiniMax-M4/blob/main/docs/MiniMax_M4_Technical_Report.pdf" target="_blank" rel="noopener noreferrer">MiniMax-M4: Scaling Model Intelligence Under Compute Constraints (PDF)</a> · <a href="https://github.com/MiniMax-AI/MiniMax-M4" target="_blank" rel="noopener noreferrer">MiniMax-AI/MiniMax-M4 (GitHub)</a> · <a href="https://platform.minimax.io/docs/release-notes/models" target="_blank" rel="noopener noreferrer">Models - MiniMax API Docs</a> · <a href="https://platform.minimax.io/docs/guides/text-generation" target="_blank" rel="noopener noreferrer">Text Generation - MiniMax API Docs</a> · <a href="https://platform.minimax.io/docs/pricing/overview" target="_blank" rel="noopener noreferrer">Pricing Overview - MiniMax API Docs</a> · <a href="https://agent.minimax.io/" target="_blank" rel="noopener noreferrer">MiniMax Code (Agentic Harness)</a> · <a href="https://github.com/MiniMax-AI/Research" target="_blank" rel="noopener noreferrer">MiniMax-AI/Research</a> · <a href="https://huggingface.co/MiniMaxAI" target="_blank" rel="noopener noreferrer">Hugging Face (MiniMaxAI)</a></p>
