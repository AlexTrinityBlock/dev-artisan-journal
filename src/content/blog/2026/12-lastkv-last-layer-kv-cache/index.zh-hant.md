---
title: "LastKV：為什麼只保留最後一層 KV Cache 就夠了？六個反直覺的研究啟發"
description: "深度解析 LastKV（COLM 2026 Workshop on Efficient Reasoning）：如何改從「深度維度」壓縮 KV Cache 並逼近 1/L 記憶體比例、為何反而增加表達深度與梯度連通性，以及訓練時間與 vLLM 部署的真實取捨。"
pubDate: 2026-12-27T06:30:00+01:00
category: "AI"
tags: ["KV Cache", "Transformers", "Long Context", "Efficiency", "Research"]
keywords: ["LastKV", "Last Layer Key-Value Cache is All You Need", "KV Cache 壓縮", "深度冗餘 Transformer", "跨深度遞迴", "分塊遞迴注意力", "COLM 2026 Workshop on Efficient Reasoning", "Zefan Cai LastKV", "vLLM LastKV 8B GQA", "RULER 長上下文基準", "VJP 梯度流 Transformer", "SWA Hybrid KV Cache", "NVS PSNR Objaverse DL3DV", "VBench Wan 14B 1.3B", "Mamba-2 YOCO MoBA HySparse 比較"]
cardImage: "./cover.webp"
cardImageAlt: "LastKV 主題視覺圖：已完成分塊僅保留最後一層 Transformer KV Cache 並跨深度共享"
readTime: "12 分鐘閱讀"
featured: false
author: "Alex.Hsiao"
---

# LastKV：為什麼只保留最後一層 KV Cache 就夠了？六個反直覺的研究啟發

標準 Transformer 在每一層都會獨立保存一份 **Key-Value（KV）快取（KV Cache）**。對於一個 $L$ 層、序列長度為 $T$、每個 token 的 KV 向量維度為 $d$ 的模型，長期 KV 記憶體會同時隨序列長度與網路深度線性膨脹（$O(TLd)$）。過去大多數壓縮研究都把刀揮向**「Token 維度」**——例如丟棄低注意力權重的歷史 token，或是做低位元量化。**LastKV**（論文收錄於 **COLM 2026** — *Conference on Language Modeling* 語言模型會議 — **Workshop on Efficient Reasoning**）則選擇了一條截然不同的軸線：**深度（Depth）**。它把序列切成固定大小的**分塊（Chunk，長度為 $C$）**，分塊內維持標準平行因果注意力，一旦分塊計算完成，就丟棄前面所有淺層的歷史快取，**只保留最後一層的 KV Cache**，供未來分塊的所有層共同讀取。

<p class="mfig-source-note"><strong>原文來源：</strong>論文論壇：<a href="https://openreview.net/forum?id=7EzHdJarRE" target="_blank" rel="noopener noreferrer">Last Layer Key-Value Cache is All You Need</a>（OpenReview, COLM 2026 Workshop on Efficient Reasoning） · 官方專案頁：<a href="https://zefan-cai.github.io/LastKV.github.io/" target="_blank" rel="noopener noreferrer">LastKV Project Page</a> · 官方程式碼與 vLLM 後端：<a href="https://github.com/Zefan-Cai/LastKV" target="_blank" rel="noopener noreferrer">Zefan-Cai/LastKV (GitHub)</a>。</p>

這篇論文最有趣的地方，遠不只是「KV 變小了」。當你把它的前向傳播、反向梯度流、訓練耗時、vLLM 實際記憶體布局，以及那些**不均勻的基準分數**攤開來看，會發現**六個相當反直覺的研究啟發**——它們直接挑戰了我們對長上下文壓縮「省記憶體必然犧牲表達力」的既有直覺。

## 一條公式看懂 LastKV

LastKV 將長度 $T$ 的序列切分成多個大小為 $C$ 的分塊（chunk）：

1. **分塊內平行注意力（Intra-chunk parallel attention）：** 在目前處理的分塊 $t$ 中，每一層仍使用自己的局部 KV 執行標準因果自注意力，完整保留分塊內的平行訓練與 prefill 效率。
2. **跨分塊共享深層歷史：** 對於更早的已完成分塊（$1, \dots, t - 2$），所有層都改去讀取**唯一一份共享的最後一層 KV Cache**，不再各自維護層專屬歷史。
3. **邊界融合（Boundary blending，分塊 $t - 1$）：** 針對緊鄰前一個分塊 $t - 1$，透過可學習的**逐頭閘門（per-head gate）**把該層局部 KV 與共享的最後一層 KV 加權混合（釋出的 8B 實作中也包含針對傳入深層 Value 的逐頭縮放參數），用來平滑分塊邊界的表徵跳變。

假設層數為 $L$、總長度為 $T$、分塊大小為 $C$，在 KV 寬度相同、去重儲存、且**不含**暫存緩衝區與訓練激活值（activations）的前提下，**持久 KV 記憶體比例**為：

$$\frac{\text{Persistent KV}_{\text{LastKV}}}{\text{Persistent KV}_{\text{Transformer}}} = \frac{T + (L - 1)C}{LT} \xrightarrow{T \gg C} \frac{1}{L}$$

當 $C = T$ 時，比例等於 $1$，精確退回標準 Transformer。而在 **SWA Hybrid（滑動視窗注意力混合架構，每 3 層局部 SWA 搭配 1 層完整注意力）** 中，LastKV 支援兩種模式：套用至 *all layers*（連 SWA 層在視窗 $W$ 內的歷史也改讀共享最後一層 KV），或是 *full layers only*（保留 SWA 層自己的視窗快取）。

<figure class="mfig"><img src="/images/lastkv/fig01-architecture-ratio.svg" alt="LastKV 跨深度遞迴架構與持久 KV 比例公式 (T + (L-1)C)/(LT) 趨近 1/L 之示意圖" width="920" height="420" loading="lazy" /><figcaption><strong>跨深度遞迴與持久 KV 縮放比例。</strong> 目前分塊 $t$ 內維持平行因果注意力；更早的已完成分塊僅對未來所有層暴露最後一層的 KV Cache。隨著 $T/C$ 增長，持久 KV 逼近標準 Transformer 的 $1/L$（改繪自 LastKV 官方規格）。</figcaption></figure>

---

## 六個反直覺的研究啟發

### 啟發 1：深度冗餘與 Token 冗餘是正交的

主流的 KV 壓縮技術——包含 token 驅逐（如保留高注意力權重 token 的 H2O，以及保留開頭注意力匯聚點與近期視窗的 StreamingLLM）、稀疏區塊路由、或 INT4/FP8 量化——都假設冗餘存在於 **Token 維度**或數值精度上。你不是丟掉某些舊 token，就是降低向量精度。

LastKV 則是**完整保留 100% 歷史 token 的直接注意力尋址能力**，轉而壓縮**深度（Layer）維度**：它不在第 $1, 2, \dots, L$ 層各自存一份舊 token 快照，而是只留下經過 $L$ 層淬鍊後的最後一層表徵。這使它與 token 驅逐或量化完全**正交（orthogonal）**——理論上你仍可在單層共享快取上再疊加量化或稀疏策略。

### 啟發 2：壓縮記憶體反而*增加*了表達深度

直覺上，砍掉快取是一種有損妥協。但在 LastKV 中，強迫淺層讀取過去分塊的「最後一層 KV」，創造了**跨深度遞迴（Cross-depth recurrence）**：

$$\text{Chunk } 1 \xrightarrow{\text{Layers } 1 \to L} \text{KV}_L^{(1)} \xrightarrow{\text{供 Layers } 1 \dots L \text{ 讀取}} \text{Chunk } 2 \xrightarrow{\text{Layers } 1 \to L} \text{KV}_L^{(2)} \longrightarrow \dots$$

在標準 Transformer 中，第 10,000 個 token 的第 1 層**只能**看到第 100 個 token 的第 1 層特徵，架構上完全看不到模型曾在第 100 個 token 算出的深層推理結果。LastKV 則讓未來分塊的**每一層**都能直接存取歷史分塊的最深層表徵。丟棄淺層歷史快取，反而讓模型在時間軸上獲得了額外的**有效深度**，同時保留分塊內的平行運算優勢。

### 啟發 3：反向傳播的意外發現（以及作者的克制提醒）

保留共享最後一層 KV 的計算圖（computation graph），徹底改變了反向傳播的結構。在 **VJP（Vector-Jacobian Product，向量-雅可比積）** 的反向梯度流中，較晚分塊的 loss 可以直接穿透共享 KV，回傳到更早分塊的深層計算，再一路傳回淺層。

根據官方專案頁在隨機初始化 6 層探測模型上的量測：

- 第 $\ell = 1$ 層的跨分塊梯度連通路徑從 **`0/35` 躍升至 `35/35`**。
- 第 $\ell = 3$ 層的跨分塊梯度連通路徑從 **`0/21` 躍升至 `21/21`**。
- 一旦將共享 KV **detach（截斷梯度）**，這些路徑數會立刻跌回 **`0`**。

<figure class="mfig"><img src="/images/lastkv/fig03-gradients.avif" alt="LastKV 官方跨分塊反向梯度流路徑與各層連通性熱力圖" width="1200" height="687" loading="lazy" /><figcaption><strong>遞迴與梯度流連通性。</strong> 在隨機初始化的 6 層模型中，保留共享 KV 計算圖讓後期 loss 能觸達前期深層計算。來源：<a href="https://zefan-cai.github.io/LastKV.github.io/" target="_blank" rel="noopener noreferrer">Official LastKV Project Page</a>（<code>assets/figures/gradients.webp</code>）。</figcaption></figure>

作者在此展現了很值得敬佩的學術克制：他們明確強調**「更廣泛的梯度連通性，本身並不能證明最佳化一定更好」**。有路可走不代表梯度條件數更好或收斂更快，但它清楚解釋了為何跨深度遞迴在動力學上與傳統分層獨立的注意力完全不同。

### 啟發 4：實體 KV 變小 ≠ 訓練時間免費午餐

看到「KV Cache 縮小 10 倍」，很容易誤以為「訓練也快 10 倍、總顯存省 10 倍」。但官方在 **A100-SXM4-80GB** 上的實測直接打破這兩個迷思：

- **實體 KV 節省不等於總 GPU 顯存節省**：模型權重、最佳化器狀態、激活值與暫存工作區都未計入 KV 數據。
- **稠密注意力本質上仍是 $O(T^2)$**。
- **訓練時間反而上升**：在匹配的 LLM 與視訊任務上，分塊遞迴帶來額外開銷，且**分塊大小 $C$ 直接決定這筆稅金**——使用 **`1K` 小分塊**會讓訓練變慢 **`2.11×`**，但放大到 **`8K` 分塊**後，額外開銷會大幅收斂到 **`1.08×`**。

<figure class="mfig"><img src="/images/lastkv/fig02-efficiency.avif" alt="LastKV 官方四格效率圖：分塊大小消融、訓練時間、Prefill KV 與 Decode KV 記憶體比較" width="1200" height="318" loading="lazy" /><figcaption><strong>A100-SXM4-80GB 跨領域效率實測與分塊大小消融。</strong> 較大分塊能顯著壓低訓練額外開銷，同時維持 NVS（新視角合成，Novel View Synthesis）、Video 1.3B 與各尺寸 LLM 的大幅 KV 縮減。來源：<a href="https://zefan-cai.github.io/LastKV.github.io/" target="_blank" rel="noopener noreferrer">Official LastKV Project Page</a>（<code>assets/figures/efficiency.webp</code>）。</figcaption></figure>

以下為匹配負載、精度與 A100-SXM4-80GB 硬體的實測數據（LLM 於 32K 訓練，並以 128K prefix + 4K chunk 量測推理；Decode KV 為額外生成 128 token 後之數值；1.5B 與 3B 訓練時間以匹配隨機初始化量測）：

| 負載（Workload） | 訓練時間：Transformer (s/step) ↓ | 訓練時間：LastKV (s/step) ↓ | Prefill KV：Transformer (GiB) ↓ | Prefill KV：LastKV (GiB) ↓ | Decode KV：Transformer (GiB) ↓ | Decode KV：LastKV (GiB) ↓ |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **NVS** | 1.99 | **1.89** | 0.375 | **0.047** | 0.375 | **0.047** |
| **Video 1.3B** | **13.65** | 15.08 | 11.247 | **1.982** | 12.854 | **2.035** |
| **LLM 760M** | **2.91** | 3.28 | 18.000 | **1.875** | 18.035 | **1.876** |
| **LLM 1.5B** | **4.31** | 4.89 | 25.000 | **2.562** | 25.049 | **2.564** |
| **LLM 3B** | **7.12** | 7.81 | 36.000 | **3.750** | 36.070 | **3.753** |

*註：粗體標示每組較低（較佳）數值。記憶體數據僅統計一次共享實體自注意力 KV 配置（含保留的局部緩衝區），不含權重與暫存工作區。*

### 啟發 5：8B GQA 在 vLLM 部署的真實面貌（Paged KV 縮小 32 倍）

放進真實推理引擎會是什麼樣子？官方 Repo 為 **`ZefanCai/LastKV-LLM-8B-Base`**（32 層 **GQA，Grouped-Query Attention** 架構、8.03B 參數，提供 BF16 的 `main` / `8k-step-059904` 與 `256k-step-001209` 兩個 revision，分塊大小 $C = 1{,}024$）提供了專用的 **vLLM 0.25**（高吞吐量開源 LLM 推理引擎）後端（`vllm/`）。

實際顯存會拆成兩塊：

1. **每條序列固定的雙分塊環形緩衝區（2-chunk ring buffer）：** 在 8B 模型上，每個併發序列槽位會預先保留 **`256 MiB`** 的逐層 K/V 環形緩衝區，因此 `--max-num-seqs` 會決定固定的顯存預留量（例如 32 條序列即固定佔用 8 GiB）。
2. **分頁式最後一層歷史池（Paged KV blocks）：** 更早的已完成分塊在 vLLM 的 16-token paged blocks 中**只存最後一層的 K/V**，每 token 僅 **`4 KiB`**；同形狀標準 Transformer 則需 **`128 KiB/token`**——**每 token 分頁 KV 縮小整整 32 倍**。

`vllm/README.md` 也誠實揭露了一項 H100（SM90）上的**數值誤差提醒**：相較 `llm/` 的 Transformers 參考實作，在 1.5K 與 5K prompt 下，`--eager` 參考路徑與預設 32 條序列的快速路徑（`RMARIN_FAST=1`，含 FlashAttention 3、fused norm、CUDA graphs），平均 $|\Delta\text{logprob}|$ 約 **`0.004–0.007`**，top-1 一致率 **`99.3–99.7%`**；但當拉高至 `--max-num-seqs 64` 時，5K prompt 的平均誤差升至 **`0.011`**（top-1 **`99.2%`**），且**官方明確註明原因尚未查明**。

### 啟發 6：收益並不均勻——哪裡暴衝、哪裡持平

LastKV **不是**每個指標都全面輾壓，細看數字反而更能看清它到底擅長什麼：

- **124M 與 760M 的反轉現象：** 在 124M 規模，LastKV 的 **Tail loss**（30K+ 後段驗證損失）其實略*差*於 Transformer（`3.1067` vs `3.0869`），但 **RULER** 長上下文檢索平均卻跳升 **`+3.53` 個百分點**（`16.52% → 20.05%`）；到了 760M 則反過來，Tail loss 變*更好*（`2.556` vs `2.598`），RULER 則幾乎持平（`34.3%` vs `34.2%`）。
- **狀態追蹤與關聯回憶大爆發：** 在 2K 上下文的合成狀態追蹤任務中，**Multi-Query Associative Recall** 從 **`68.4%` 直衝 `100.0%`**，**Mode Switch** 也從 **`78.8%` 躍升至 `92.6%`**。

---

## 四大領域完整基準結果

### 1. 長上下文語言模型（32K Context）

於 32K 上下文預訓練；**Tail loss** 衡量 30K+ 區段損失，**RULER** 為 4K、8K、16K、32K 四個長度之平均準確率（%）。節錄自官方專案頁：

| 模型 | 124M Tail Loss ↓ | 124M RULER (%) ↑ | 760M Tail Loss ↓ | 760M RULER (%) ↑ |
| :--- | :---: | :---: | :---: | :---: |
| Transformer | 3.0869 | 16.52 | 2.598 | 34.2 |
| Mamba-2 | 3.085 | 13.0 | 2.586 | 23.5 |
| Kimi Delta Attention | **3.057** | 12.1 | 2.571 | 22.8 |
| MoBA | 3.0872 | 14.70 | 2.563 | 34.2 |
| LaCT | 3.123 | 8.5 | 2.579 | 23.2 |
| YOCO | 3.0672 | 15.14 | 2.575 | 26.4 |
| HySparse | 3.0835 | 18.74 | 2.636 | 30.2 |
| **LastKV** | 3.1067 | **20.05** | **2.556** | **34.3** |

<figure class="mfig"><img src="/images/lastkv/fig04-language-loss.avif" alt="LastKV 官方 32K 序列各位置驗證損失曲線（對數位置軸）" width="1200" height="340" loading="lazy" /><figcaption><strong>32K 序列的逐 Token 驗證損失。</strong> 橫軸採對數刻度且省略 2K 以下位置，越低越好。來源：<a href="https://zefan-cai.github.io/LastKV.github.io/" target="_blank" rel="noopener noreferrer">Official LastKV Project Page</a>（<code>assets/figures/language-loss.webp</code>）。</figcaption></figure>

### 2. 狀態追蹤與記憶保持（2K Context，7 大任務家族）

在論文完整比較中，LastKV 於 7 項合成任務家族中的 5 項拿下最佳或並列最佳。以下為 2K 上下文之配對 token 準確率（%）：

| 任務（Task） | Transformer (%) ↑ | LastKV (%) ↑ | 差值 (pp) |
| :--- | :---: | :---: | :---: |
| Fixed finite-state automaton（固定有限狀態機） | 40.7 | **43.2** | +2.5 |
| Mode switch（模式切換） | 78.8 | **92.6** | **+13.8** |
| Generalized modular sum（廣義模數累加） | 11.4 | **21.3** | +9.9 |
| Group word（群字運算） | 25.3 | **27.6** | +2.3 |
| Permutation composition（置換複合） | 57.7 | **59.8** | +2.1 |
| Multi-query associative recall（多查詢關聯回憶） | 68.4 | **100.0** | **+31.6** |
| Selective copy（選擇性複製） | 99.9 | **100.0** | +0.1 |

### 3. 新視角合成（NVS, Novel View Synthesis）

以**峰值訊噪比（PSNR，單位：分貝 dB）**衡量重建品質，越高越好：

| 模型 | Objaverse PSNR (dB) ↑ | DL3DV PSNR (dB) ↑ |
| :--- | :---: | :---: |
| Transformer | 25.36 | 17.41 |
| DeltaNet | 23.94 | 15.82 |
| Gated DeltaNet | 24.32 | 16.05 |
| LaCT | 23.99 | 16.14 |
| **LastKV** | **25.94†** | **17.80** |

*注意（`†`）：Objaverse 上的 LastKV 分數（`25.94 dB`）係來自訓練過程中記錄的**隨機視角抽樣評估**；其餘所有 NVS 結果皆為固定視角完整測試集評估。*

<figure class="mfig"><img src="/images/lastkv/fig05-nvs.avif" alt="LastKV 官方 NVS 重建 PSNR 隨觀測視角數量增長曲線" width="1200" height="408" loading="lazy" /><figcaption><strong>隨觀測視角增加的重建品質（PSNR）。</strong> 越高越好。Objaverse 的 LastKV 曲線使用訓練期間隨機視角抽樣記錄。來源：<a href="https://zefan-cai.github.io/LastKV.github.io/" target="_blank" rel="noopener noreferrer">Official LastKV Project Page</a>（<code>assets/figures/nvs.webp</code>）。</figcaption></figure>

### 4. 自回歸影片生成（VBench）

對 Wan 系列因果文生影片模型進行 teacher-forced 微調後，以 **VBench** 評測 **4,730 支生成影片**（946 個 prompt × 5 次抽樣）：

| 模型 | Quality (%) ↑ | Semantic (%) ↑ | Total (%) ↑ |
| :--- | :---: | :---: | :---: |
| Transformer 1.3B | 83.1 | 76.5 | 81.8 |
| **LastKV 1.3B** | **83.5** | **78.0** | **82.4** |
| Transformer 14B | 82.2 | 72.7 | 80.3 |
| **LastKV 14B** | **83.0** | **76.4** | **81.6** |

可以看到 14B 規模下 **Semantic（語意一致性）** 進步幅度明顯大於 Quality（`72.7 → 76.4`，`+3.7 pp`），呼應了將深層歷史回饋給所有層能改善指令遵循與長程連貫性的觀點。

---

## 限制與工程實務提醒

1. **無法直接塞進原廠 Llama / Transformers `DynamicCache`：** 權重依賴分塊遞迴、逐頭邊界融合與深層 Value 縮放，需使用官方 `llm/` 或 `vllm/` 自訂實作。
2. **分塊太小會拖慢訓練：** 選用分塊大小 $C$ 時必須權衡——`1K` 分塊訓練慢 `2.11×`，`8K` 分塊能壓回 `1.08×`，但代價是保留較大的局部緩衝區 $(L - 1)C$。
3. **正視評估條件差異：** 124M Tail loss 略退步、760M RULER 幾乎持平、Objaverse 隨機視角評估註記（`†`），以及 vLLM `--max-num-seqs 64` 原因未明的數值偏移（平均 $|\Delta\text{logprob}|$ `0.011`），都提醒我們別把它神話成無條件全面取代。
4. **注意力 FLOPs 仍是 $O(T^2)$：** LastKV 解決的是歷史 KV *容量*（並帶來跨深度遞迴），並未消除稠密注意力的平方計算複雜度。

---

## 術語與縮寫對照表（Glossary）

| 術語／縮寫 | 定義與在本文中的角色 |
| :--- | :--- |
| **KV Cache** | 鍵值快取，儲存歷史 token 的 Key 與 Value 張量，避免自回歸解碼重複計算。 |
| **LastKV** | *Last Layer Key-Value Cache is All You Need*，讓所有層共享已完成分塊的最後一層 KV Cache。 |
| **Chunk ($C$)** | 每次遞迴步驟中平行處理的連續 token 區塊大小（如釋出的 8B 模型為 $C = 1{,}024$，A100 128K 量測為 $C = 4{,}096$）。 |
| **Cross-depth recurrence（跨深度遞迴）** | 前一分塊最深層（第 $L$ 層）的 KV 狀態回饋至後續分塊的*所有*層（包含淺層）。 |
| **Per-head gate / blending（逐頭閘門融合）** | 可學習的逐頭參數，用來混合緊鄰前一分塊（$t - 1$）的局部 KV 與共享最後一層 KV，平滑邊界跳變。 |
| **SWA Hybrid** | 滑動視窗注意力混合架構，例如每 3 層局部視窗 $W$ 的 SWA 層搭配 1 層完整注意力層。 |
| **GQA** | Grouped-Query Attention（分組查詢注意力），多個 Query 頭共享較少組的 K/V 頭以縮小快取。 |
| **RULER** | 長上下文檢索與推理基準，此處報告 4K、8K、16K、32K 四長度平均準確率。 |
| **VJP** | Vector-Jacobian Product（向量-雅可比積），反向傳播自動微分的核心運算。 |
| **Tail loss** | 針對長序列後段（32K 基準中的 30K+ 區段）所計算的交叉熵驗證損失。 |
| **NVS** | Novel View Synthesis（新視角合成），根據已知視角影像與相機姿態生成未見視角。 |
| **PSNR** | Peak Signal-to-Noise Ratio（峰值訊噪比，dB），衡量重建影像品質，越高越好。 |
| **VBench** | 影片生成綜合評測基準，包含 Quality、Semantic 與 Total 分數。 |
| **EMA** | Exponential Moving Average（指數移動平均），影片／擴散模型推論常用的平滑權重。 |
| **MiB / KiB / GiB** | 二進位記憶體單位（1,024 進位）：$1\text{ KiB} = 1{,}024\text{ B}$，$1\text{ MiB} = 1{,}024\text{ KiB}$，$1\text{ GiB} = 1{,}024\text{ MiB}$。 |
| **YOCO** | *You Only Cache Once*，只計算一次 KV 快取並供上層交叉注意力重用的解碼器架構。 |
| **MoBA** | *Mixture of Block Attention*，動態將 query 路由至相關 KV 區塊的稀疏注意力基線。 |
| **Mamba-2** | 以狀態空間模型（**SSM**，採用狀態空間對偶 SSD 架構）取代 softmax 注意力的線性時間序列架構。 |
| **DeltaNet** | 套用 delta rule 更新快速權重關聯記憶的線性注意力架構（含 Gated DeltaNet、Kimi Delta Attention 變體）。 |
| **LaCT** | *Large Chunk Test-Time Training*，在測試期間以大分塊更新快速權重的基線方法。 |
| **HySparse** | 本研究一同比較的混合稀疏注意力長上下文基線。 |

---

<p class="mfig-source-note"><strong>已驗證原文連結與透明聲明：</strong>OpenReview 論文頁：<a href="https://openreview.net/forum?id=7EzHdJarRE" target="_blank" rel="noopener noreferrer">Last Layer Key-Value Cache is All You Need</a> · 官方專案頁：<a href="https://zefan-cai.github.io/LastKV.github.io/" target="_blank" rel="noopener noreferrer">zefan-cai.github.io/LastKV.github.io</a> · 官方 BibTeX：<a href="https://zefan-cai.github.io/LastKV.github.io/citation.bib" target="_blank" rel="noopener noreferrer">citation.bib</a> · GitHub 程式碼庫：<a href="https://github.com/Zefan-Cai/LastKV" target="_blank" rel="noopener noreferrer">Zefan-Cai/LastKV</a> · Hugging Face 合集：<a href="https://huggingface.co/collections/ZefanCai/lastkv" target="_blank" rel="noopener noreferrer">ZefanCai/lastkv</a> · 公開 8B 權重：<a href="https://huggingface.co/ZefanCai/LastKV-LLM-8B-Base" target="_blank" rel="noopener noreferrer">ZefanCai/LastKV-LLM-8B-Base</a>（Repo 另提及 Wan 影片權重 <code>ZefanCai/LastKV-Wan-1.3B</code> 與 <code>ZefanCai/LastKV-Wan-14B</code>）。<em>透明聲明：</em>因 OpenReview API／論壇頁面位於驗證閘道後方，本文所有架構細節、基準表格、部署數據與限制皆直接核對自作者官方專案頁、BibTeX、GitHub 程式碼庫（<code>README.md</code>、<code>llm/README.md</code>、<code>vllm/README.md</code>）與官方圖表，未直接存取 OpenReview 審稿人評論。</p>
