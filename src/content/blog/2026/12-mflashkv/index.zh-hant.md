---
title: "MFlashKV：LLM 模型與分散式 NVMe 儲存協同設計，實現 HBM 級速度的稀疏注意力推論"
description: "深入解析 MiniMax MFlashKV：結合 2 層前置 MoE 前瞻選擇、4× Softmax Pool FP4 索引壓縮、4 KiB 頁對齊共享 KV、全域精確 LRU 快取與 GPU 主導 RDMA-NVMe 非同步 I/O，以分散式 SSD 實現 HBM 級稀疏注意力推論。"
pubDate: 2026-12-07T13:27:01+01:00
category: "AI Research"
tags: ["MFlashKV", "Sparse Attention", "KV Cache", "NVMe SSD", "RDMA", "MiniMax M4", "LLM Inference"]
keywords: ["MFlashKV", "KV Cache", "稀疏注意力", "LLM 推理最佳化", "NVMe SSD 卸載", "GPU RDMA", "MiniMax M4", "FP4 索引壓縮", "AI 系統工程師", "推論基礎設施"]
featured: false
author: "Alex Trinity"
readTime: "15 min read"
cardImage: "./cover.webp"
cardImageAlt: "收錄 MiniMax 官方標誌、MFlashKV HBM-SSD 架構預覽與推論加速指標的編輯封面"
---

# MFlashKV：LLM 模型與分散式 NVMe 儲存協同設計，實現 HBM 級速度的稀疏注意力推論

隨著大型語言模型（LLM）從單輪問答全面邁向多輪代理（Multi-Turn Agentic）工作流，一次長程任務往往在反覆推理、工具呼叫與結果回填（Append Prefill）之間累積數十萬甚至上百萬 token 的上下文。雖然區塊稀疏注意力（Block Sparse Attention）已能將注意力計算與 KV 讀取量大幅壓低，但每個解碼步動態挑選出的相關區塊仍會隨回合劇烈變化，系統依然必須保留完整歷史 KV 狀態。當暫停等待工具呼叫的並行會話膨脹至數千個時，GPU HBM 與昂貴的主機 DRAM 雙雙見頂；然而，若直接將冷 KV 卸載至跨節點分散式 NVMe SSD 池，又會被網路往返延遲、小區塊隨機讀取與索引掃描開銷拖垮效能。MiniMax 提出的 **MFlashKV** 給出了根本性的破局之道：**不再把模型視為黑盒，而是將 KV 選擇時機、索引壓縮與儲存粒度納入模型與基礎設施的協同設計（Model–Storage Co-Design）**，在完全省去主機 DRAM KV 層的同時，以分散式 SSD 跑出媲美全 HBM 的推論吞吐量。

<p class="mfig-source-note"><span class="mfig-source-label">官方原文來源</span> <a href="https://github.com/MiniMax-AI/MFlashKV/blob/main/docs/MFlashKV-MiniMax.pdf" target="_blank" rel="noopener noreferrer">MFlashKV: LLM Model and Storage Infrastructure Co-Design for High-Performance Sparse Attention Serving</a> · <a href="https://github.com/MiniMax-AI/MFlashKV" target="_blank" rel="noopener noreferrer">MiniMax-AI/MFlashKV（GitHub 開源儲存庫）</a></p>

<div class="mfig-lead">
  <div class="mfig-lead-head">
    <span class="mfig-lead-kicker">30 秒重點總覽 // MFLASHKV（MINIMAX MODEL–STORAGE CO-DESIGN）</span>
    <h3 class="mfig-lead-title">2 層前瞻選擇 × 4× Softmax Pool FP4 索引 × GPU 主導 RDMA-NVMe</h3>
    <p class="mfig-lead-sub">直接以 HBM–SSD 雙層架構服務 3T 級 MiniMax-M4 生產模型，在 25 ms TPOT 門檻下超越 DRAM 與全 HBM 基線。</p>
  </div>
  <div class="mfig-lead-grid">
    <div>
      <strong>2 層前置 MoE 前瞻選擇</strong>
      <span>訓練第 <em>ℓ</em> 層索引器直接從第 <em>ℓ</em>−2 層 MoE 前隱藏狀態產生最終 Top-<em>k</em>，消除目標層二次重算與修正讀取，打開 1.5 層隱藏窗口。</span>
    </div>
    <div>
      <strong>4× Softmax Pool + FP4 壓縮</strong>
      <span>以可學習探針進行 4:1 查詢對齊池化並量化為 FP4，單一 16-token 區塊索引由 <code>4,096 B</code> 壓縮至 <code>288 B</code>（<code>14.2×</code>），常駐 HBM 無需讀 SSD。</span>
    </div>
    <div>
      <strong>4 KiB 頁對齊共享 KV 與全域 LRU</strong>
      <span>128 頭共享 256 維 FP8 KV 剛好對齊單一 <code>4 KiB</code> SSD 頁面（<code>16 × 256 B</code>）；每 GPU 單一全域精確 LRU 結合預填充尾端預熱將平均命中率推升至 <code>90.5%</code>。</span>
    </div>
    <div>
      <strong>GPU 主導非同步 I/O 與實測表現</strong>
      <span>透過單邊 RDMA 直驅遠端 NVMe 佇列與門鈴，雙端零逐 I/O CPU 介入；在 3T MiniMax-M4 上達成 <code>53.8K tok/s</code>，較 Janus 提升 <code>1.5–1.8×</code> 吞吐並降低 <code>48–52%</code> 延遲。</span>
    </div>
  </div>
</div>

<figure class="mfig-frame">
  <img src="/images/mflashkv/fig01-design-comparison.avif" alt="不同稀疏注意力推論架構在每 token 推論速度與 KV 儲存容量及單位成本上的對比圖" loading="eager" />
  <figcaption>圖 1：不同稀疏注意力服務架構在每 token 速度與 KV 儲存容量上的定位對比。MFlashKV 透過模型與儲存協同設計，在分散式 SSD 池上容納 PB 級 KV 歷史並維持 HBM 級推論速度。來源：MFlashKV 論文 Figure 1。</figcaption>
</figure>

---

## 一、為何既有黑盒卸載在分散式 SSD 上舉步維艱？

在生產級多輪代理場景中，KV 快取的容量壓力遠比單輪對話嚴峻。根據 MiniMax 在 **DeepSWE** 程式代理軌跡上的實測，單一會話的中位數 KV 佔用即達 **5.48 GB**，且在等待工具執行期間必須持續保留。依據利特爾法則（Little's Law），一組雙節點推論單元常需同時掛載 **1,700 至 4,000 個**暫停或執行中的會話，總 KV 需求高達 **9.4–21.9 TB**——相當於伺服器上限 **4 TB 主機 DRAM 的 2.4–5.5 倍**。

從單位容量成本來看，GPU HBM 高達 **\$220/GB**、主機 DRAM 約 **\$10–34/GB**，而 NVMe SSD 僅約 **\$1.25/GB**（與 DRAM 存在約 **22×** 的成本落差）。將冷 KV 卸載至跨節點分散式 SSD 池（如 4 節點、32 顆低延遲 NVMe SSD 透過 RoCEv2 互連）不僅能解耦運算與儲存容量，更是支援 Prefill–Decode 分離與多節點 DP-EP 全域前綴去重的必然選擇。然而，論文第 3 節在 3T 參數級 **MiniMax-M4（68 層）** 生產平台上對 HiSparse、ECHO、SolidAttention 與 Janus 等黑盒卸載系統進行深度剖析後，歸納出三大核心瓶頸：

### 觀察一：分散式 SSD 放大讀取延遲與處理器開銷，小粒度隨機讀取雪上加霜

| 讀取路徑 | 單批區塊數 | P50 延遲（µs） | P99 延遲（µs） | 單塊攤提延遲 |
| :--- | ---: | ---: | ---: | ---: |
| 本地 SSD（`fio` QD1） | 1 | 32.3 | 37.1 | 32.3 µs |
| 遠端 SSD（單次讀取，RoCEv2） | 1 | 65.6 | 82.4 | 65.6 µs |
| 遠端 SSD（批次讀取） | 64 | 137.0 | 155.7 | 2.1 µs |
| 遠端 SSD（序列逐筆完成） | 16 | 802.1 | 825.6 | 50.1 µs |

*表 1：4 KiB 讀取在不同路徑下的延遲對比（來源：MFlashKV 論文 Table 1）。*

跨節點存取為每次讀取加上一個網路往返，使 4 KiB 隨機讀取的中位數延遲從本地的 **32.3 µs** 翻倍至 **65.6 µs**。更致命的是，若採傳統主機 CPU 驅動（如 8 顆本地 SSD 上執行 `fio` 並開啟中斷合併），4 KiB 隨機讀取在每 SSD 4 個執行緒時便於 **20.6 MIOPS** 觸頂（消耗 **27.8 個**等效 CPU 核心；倍增至 8 執行緒時 CPU 飆升至 **42.4 核心**卻毫無吞吐增益）；相較之下，由 GPU 直接發起的 4 KiB 隨機讀取隨 SSD 數量近線性擴展，單工作即達 **28.2 MIOPS**，追平 **28.7 MIOPS** 的 128 KiB 循序讀取。

同時，稀疏注意力的隨機存取模式會將這兩項成本成倍放大：若每個 token 的稀疏 KV 項目僅 **256 B**，直接從 SSD 讀取仍需傳輸完整的 **4 KiB** 最小閃存頁，造成高達 **93.8%** 的頻寬浪費；若 16 個缺失區塊採序列逐筆讀取，P50 耗時高達 **802.1 µs**，幾乎等同於一整個 **812 µs** 的解碼層執行時間；唯有合併為單批 64 區塊讀取，才能將總耗時壓縮至 **137.0 µs**（僅單次讀取的 **2.1×**，單塊攤提降至 **2.1 µs**）。而既有的 GPU 主導儲存方案（如 BaM）採用同步鎖步輪詢，會讓 GPU 執行緒在遠端讀取期間持續空轉佔用算力，無法與運算重疊。

### 觀察二：稀疏注意力將瓶頸轉移至索引器（計算與 HBM 佔用雙雙失控）

稀疏注意力雖將下游注意力計算從 $O(L^2)$ 降至 $O(Lk)$，但負責挑選 Top-$k$ 區塊的索引器（Indexer）仍必須為整個歷史序列評分，每層維持 $O(L^2)$ 複雜度。在 1M token 上下文解碼時，索引器佔單層時間的比例從 batch size 2 的 **16%** 急遽攀升至 batch size 64 的 **56%** 與 batch size 128 的 **63%**（16K chunk append prefill 亦從 64K 的 **17%** 升至 1M 的 **66%**），這段掃描時間已遠超前一計算區塊，無論串行或重疊都必落入關鍵路徑。

在空間維度上，當主 KV 卸載至 SSD、僅在 HBM 保留 16K-token 工作集（每請求固定 **0.27 GiB**）時，即便將原生 FP16 索引鍵（`256 B/token/layer`）量化為未池化的 FP4（含縮放因子仍需 **72 B/token/layer**），每個請求的索引鍵仍會隨上下文從 64K 的 **0.30 GiB** 線性膨脹至 1M 的 **4.78 GiB**，佔據 HBM KV 總空間的 **53%–95%**，嚴重限縮單卡並行會話數。若直接套用無需重訓的均勻 `4× AvgPool`（如 Qwen3.8-Flash-Next 路線），雖能縮減掃描與空間，卻會稀釋關鍵 token 分數，導致 MiniMax-M4 在 RULER-32K 多鍵檢索（MK）上的準確率從 **81.8%** 雪崩至 **28.2%**。

### 觀察三：無訓練適應的前瞻預測陷入「關鍵路徑修正」與「準確率崩跌」的兩難

以 Janus 為代表的推測式預取方案，將第 $\ell$ 層的索引器套用於更早層的隱藏狀態來預測讀取集。然而，在未經訓練適應的 MiniMax-M4 上，無論使用第 $\ell-1$ 層注意力前狀態（`1-A`）、第 $\ell-2$ 層 MoE 前狀態（`2-M`）或第 $\ell-2$ 層注意力前狀態（`2-A`），典型層的遺漏率即達 **12.4%、16.0% 與 18.0%**，最差層更遺漏高達 **47–54%** 的目標區塊。若不修正直接供注意力使用，RULER-32K MK 準確率會從 **81.8%** 跌至 **74.8% / 70.2% / 70.0%**；若在目標層重算精確 Top-$k$ 並補讀遺漏區塊，修正讀取又會直接落回關鍵路徑，抵銷預取收益。

不過，研究團隊在分析中發現一個關鍵線索：**在目標層正規化（RMSNorm）之下，早期隱藏狀態與目標層輸入之間仍維持 0.85 至 0.90 以上的餘弦相似度（Cosine Similarity）**——這意味著模型完全有能力透過微調適應，讓「早期選擇」直接成為「最終選擇」。

---

## 二、MFlashKV 整體架構與雙層時間預算

基於上述三大觀察，MFlashKV 徹底捨棄主機 DRAM KV 層，建構了由 **Serving GPU HBM** 與 **Disaggregated SSD Pool** 組成的雙層儲存架構：

<figure class="mfig-frame">
  <img src="/images/mflashkv/fig02-architecture-read-path.avif" alt="MFlashKV 雙層儲存架構與單一解碼層 KV 讀取路徑（步驟 1 至 8）" loading="lazy" />
  <figcaption>圖 2：MFlashKV 系統架構與單一卸載解碼層（第 <em>ℓ</em> 層）的 KV 讀取路徑。步驟 ❶–❼ 透過 2 層前瞻與非同步 GPU-RDMA I/O 隱藏於計算背後，步驟 ❽ 直接執行稀疏注意力。來源：MFlashKV 論文 Figure 6。</figcaption>
</figure>

在單一解碼步中，第 $\ell$ 層（$\ell \ge 2$）的資料流如下：
1. **步驟 ❶–❷（早期確定選擇）**：第 $\ell-2$ 層 MoE 前隱藏狀態送入第 $\ell$ 層訓練好的前瞻索引器，在 HBM 中掃描 4:1 壓縮的 FP4 索引，直接產出最終的 Top-$k$ 區塊 ID，無需目標層重算或修正。
2. **步驟 ❸（快取規劃）**：MFlashKV 快取規劃器（Cache Planner）對跨查詢 token 與共享前綴去重，將命中項映射至 HBM 槽位、為缺失項預留冷端槽位，並將缺失清單交給 I/O 引擎。
3. **步驟 ❹–❼（分離式非同步 I/O）**：I/O 引擎的 `issue` 核心透過單邊 RDMA 將 64 位元組 NVMe 讀取指令寫入遠端 SQ 並敲響門鈴後立即返回，不佔用 GPU 算力；SSD 自主將 4 KiB 頁面讀入暫存槽（Staging Slots）；在第 $\ell$ 層注意力執行前，`finish` 核心檢查 CQ 並將頁面經 GPUDirect RDMA 搬入預留 HBM 槽位。
4. **步驟 ❽（執行計算）**：所有 KV 就緒後直接執行稀疏注意力，新生成的完整 16-token 區塊則經由低優先權佇列非同步寫回 SSD 池。

為確保步驟 ❶–❼ 完全不阻塞步驟 ❽，2 層前瞻打開了跨越第 $\ell-2$ 層 MoE 區塊與整個第 $\ell-1$ 層的計算時間窗口 $A_\ell$：

$$A_\ell = T^{\text{MoE}}_{\ell-2} + T^{\text{layer}}_{\ell-1}$$

只要選擇與快取規劃時間 $T^{\text{sel}}_\ell$ 以及 SSD 讀取與完成時間 $T^{\text{fetch}}_\ell$ 滿足 $T^{\text{sel}}_\ell + T^{\text{fetch}}_\ell \le A_\ell$（充分條件為 $T^{\text{sel}}_\ell \le T^{\text{MoE}}_{\ell-2}$ 且 $T^{\text{fetch}}_\ell \le T^{\text{layer}}_{\ell-1}$），整個稀疏注意力的讀取延遲便能被完美隱藏於主路徑計算之中。在多 GPU 專家並行（EP）部署下，第 $\ell-2$ 層的 MoE 區塊包含全對全（All-to-All）通訊空檔，側流（Side Stream）上的索引掃描剛好填滿這些原本閒置的計算資源；而第 0 與第 1 層因無前兩層來源，其 KV 直接常駐 HBM（第 2–5 層則從前 4 個 Dense 層前瞻並同樣卸載至 SSD）。

---

## 三、模型側協同設計：2 層前瞻、Softmax Pool FP4 與頁對齊共享 KV

為了讓 $T^{\text{sel}}_\ell$ 塞進來源 MoE 區塊、且讓每個缺失區塊對應恰好一次高效率的 SSD 讀取，MFlashKV 在模型架構與訓練適應上導入三項關鍵協同設計：

<figure class="mfig-frame">
  <img src="/images/mflashkv/fig03-block-softmax-pool.avif" alt="單一 16-token 區塊在讀取路徑上的雙分支壓縮與頁對齊設計：上層為 4× Softmax Pool FP4 索引，下層為 4 KiB 頁對齊 FP8 共享 KV" loading="lazy" />
  <figcaption>圖 3：單一 16-token 區塊於讀取路徑上的表示方式。索引分支透過 4× Softmax Pool 與 FP4 將每區塊壓縮 14.2 倍至 288 B 並常駐 HBM；主分支採用 256 維 FP8 共享 KV MQA，使每缺失區塊恰好對應單一 4 KiB SSD 讀取與 HBM 槽位。來源：MFlashKV 論文 Figure 9。</figcaption>
</figure>

### 1. 2 層前置 MoE 前瞻選擇與梯度隔離適應

對於第 $\ell$ 層，MFlashKV 擷取第 $\ell-2$ 層注意力後、MoE 層前的殘差狀態 $x^{\text{pre}}_{\ell-2}$，先以停止梯度算子 $\text{sg}(\cdot)$ 截斷反向傳播，再使用第 $\ell$ 層專屬的注意力輸入 RMSNorm 與索引投影 $f^Q_\ell, f^K_\ell$ 產生早期索引查詢 $q^{\text{idx}}_\ell$（$H_I = 16$ 個查詢頭、$d_{\text{idx}} = 128$）與共享索引鍵 $k^{\text{idx}}_\ell$：

$$q^{\text{idx}}_\ell = f^Q_\ell\big(\text{sg}(x^{\text{pre}}_{\ell-2})\big), \quad k^{\text{idx}}_\ell = f^K_\ell\big(\text{sg}(x^{\text{pre}}_{\ell-2})\big), \quad \mathcal{I}_\ell = \text{TopKBlocks}\big(q^{\text{idx}}_\ell, \bar{K}^{\text{idx}}_\ell\big)$$

由於 $q^{\text{idx}}_\ell$ 與 $k^{\text{idx}}_\ell$ 皆從同一個前置殘差投影而來，兩者天然位於共享表徵空間；而主分支（Main Branch）的真實 KV 仍於第 $\ell$ 層執行時由自身輸入 $x_\ell$ 計算。

在訓練階段，團隊無需從頭重訓 3T 級 MiniMax-M4，而是從既有中間檢查點出發，沿用原有優化器狀態與學習率排程進行**兩階段接續訓練**：先開啟 2 層前瞻（`2-M`），再開啟 `4× Softmax Pool`。透過對共享 RMSNorm 權重實施梯度隔離，並以僅用於訓練的 KL 散度損失將索引分支的多頭評分對齊主分支群組平均注意力分佈，模型在約 **420B token** 內即可完全恢復長上下文檢索精度：

| 訓練後模型變體（Post-SFT） | AIME（6.5K/58K） | MMMU-Pro（2.9K/25K） | DeepSWE（294K/440K） |
| :--- | ---: | ---: | ---: |
| Baseline（無前瞻、無壓縮） | 87.39% | 73.86% | 40.22% |
| Lookahead Only（僅 2-M 前瞻） | **91.32%** | **74.23%** | 40.22% |
| **MFlashKV（2-M 前瞻 + 4× Softmax Pool）** | 88.52% | 73.37% | **43.48%** |

*表 2：相同 SFT 配方下的下游基準準確率（來源：MFlashKV 論文 Table 6）。在長程程式代理基準 DeepSWE 上，MFlashKV 反超 Baseline 達 3.26 個百分點。*

### 2. 4× Softmax Pool 與 FP4 索引壓縮（`4,096 B → 288 B`）

為了解決 `4× AvgPool` 稀釋高分關鍵字的問題，MFlashKV 為每層引入一個可學習探針 $\hat{q}_\ell \in \mathbb{R}^{d_{\text{idx}}}$（於訓練前離線初始化為校準集索引查詢的均值），對每 4 個連續索引鍵 $k_{4i+j}$ 計算查詢對齊的 Softmax 權重：

$$\bar{k}_i = \sum_{j=0}^{3} w_{ij} k_{4i+j}, \quad w_{ij} = \text{softmax}_j\big(\hat{q}_\ell k_{4i+j}^\top / \sqrt{d_{\text{idx}}}\big)$$

在 4 倍序列壓縮之上結合 **FP4 量化**（每個池化鍵含縮放因子佔 `72 B`，攤提至 4 個 token 僅 **18 B/token/layer**），單一 16-token 區塊的索引儲存從 FP16 的 **4,096 B** 大幅縮減至 **288 B**（總壓縮比 **14.2×**，相較未池化 FP4 再省 **4×**）。這不僅讓索引掃描工作量降至四分之一以塞入 $T^{\text{MoE}}_{\ell-2}$，更讓活躍會話的完整索引鍵得以安全常駐 HBM。

### 3. 4 KiB 頁對齊的共享 KV MQA（`16 × 256 B FP8 = 4 KiB`）

主分支採用 **Shared-KV MQA** 架構：所有 128 個查詢頭共享單一 256 維儲存向量（前 64 維施加 RoPE 作為 Key，後 192 維無旋轉維度直接復用為 Value，無需分開儲存或逆旋轉）。在 **FP8** 精度下，一個 16-token 區塊正好佔據 $16 \times 256\text{ B} = \mathbf{4,096\text{ B}} = \mathbf{4\text{ KiB}}$——模型選擇粒度、快取槽位、RDMA 傳輸與 SSD 實體頁面完全統一，徹底根除 93.8% 的次頁讀取浪費。

---

## 四、系統側協同設計：全域精確 LRU 規劃器與 GPU 主導 RDMA-NVMe 引擎

即使單次讀取對齊 4 KiB，若沒有快取吸收重複存取與高效能跨節點 I/O 通道，大量並行請求的缺失總量仍會擠爆第 $\ell-1$ 層的抓取窗口。MFlashKV 在系統層以兩大引擎完成最後一哩拼圖：

### 1. 每 GPU 單一全域精確 LRU 快取規劃器與預填充尾端預熱

分析 1,533 條生產環境解碼軌跡（64K–512K+ 上下文）顯示，儘管每層每步 8 個投機查詢 token 各自挑選 128 個區塊（共 1,024 次選擇），經去重後平均僅落於 **294–311 個**不重複區塊，且下一步有約三分之二會被重複選中。然而，不同層與不同請求的未命中極度不均：在隔離分區下，最繁忙層（L5–L8 與 L64）的未命中率是平均值的 2 倍、最冷層的 6 倍；短請求留有大量閒置槽位，長請求卻持續顛簸。

MFlashKV 因此將扣掉權重、執行期緩衝、壓縮索引與第 0–1 層 KV 後的所有剩餘 HBM 整合為**每 GPU 單一全域精確 LRU 快取池**，跨所有卸載層與請求動態共享：
- **無指標追蹤的精確 LRU**：為避免數百萬槽位的鏈表指標追蹤開銷，規劃器以由冷至熱排列的 **256-slot 描述子陣列**管理槽位，透過 GPU 平行三階段（`Resolve` 去重、`Access` 平行將命中項移至熱端並為缺失項領取冷端槽位、`Emit` 輸出區塊表與缺失清單）完成規劃，並以三組區塊表環（1 組執行中、最多 2 組預規劃）鎖定於裝置執行圖內。釋放歷史僅需遞增世代計數器即可 $O(1)$ 失效。
- **顯著拉升最差層命中率**：在 $Q = 32\text{K}$ 配額下，全域 LRU 將最差層命中率從隔離分區的 **85.2%** 拉升至 **89.3%**（L5–L8 谷底）與 **92.9%**（L64），並使最繁忙層的批次總讀取量減少 **30%**（平均 3.1K 區塊、P99 4.3K 區塊）。
- **預填充尾端預熱（Best-Effort Tail Warm-Up）**：新請求剛從 Prefill 轉入 Decode 時會遭遇冷啟動（首步讀取量達穩態的 12×，使平均命中率僅 **81.6%**）。MFlashKV 讓 Prefill 節點在移交前，透過 `atomicMax` 記錄最後 $\min(L_{\text{ext}}, 512)$ 個新計算提示 token 所選中的區塊（上限每層 2,048 塊，跨 68 層最高 **512 MiB**），並經 GPU-to-GPU RDMA 預先寫入解碼端 GPU 快取池冷端借來的槽位。此舉將首步命中率推升至 **84%**、第二步達 **90%**，整體每請求命中率從 **81.6%** 躍升至 **90.5%**，同時削減 **25%** 的解碼期 SSD 讀取量。

### 2. GPU 主導非同步 RDMA-NVMe I/O 引擎與開源實作

<figure class="mfig-frame">
  <img src="/images/mflashkv/fig04-async-rdma-nvme.avif" alt="Serving GPU 與遠端 NVMe SSD 之間的非同步 RDMA-NVMe I/O 協定流程圖（issue 與 finish 分離式核心）" loading="lazy" />
  <figcaption>圖 4：Serving GPU 與遠端 SSD 之間的非同步 I/O 流程。<code>issue</code> 核心透過單邊 RDMA 鏈式寫入 SQ 與門鈴後立即返回（❶–❷），SSD 自主完成讀取（❸–❺），<code>finish</code> 核心再以單一 RDMA 鏈拉回 CQE 與 4 KiB 資料頁並確認（❻–❼）。來源：MFlashKV 論文 Figure 12。</figcaption>
</figure>

為消除跨節點小隨機讀取的 CPU 中繼瓶頸，儲存端核心模組 `mflashkv_target.ko` 直接接管 NVMe 控制器，為每組佇列對（QP）匯出五個 RDMA 註冊區域：**SQ、CQ、暫存緩衝區（Staging Buffer）、4 位元組 SQ-tail 門鈴與 4 位元組 CQ-head 門鈴**（深度 256 的佇列僅需 1 MiB 暫存槽與 20 KiB SQ/CQ）。整個資料路徑上**雙端完全無需逐 I/O CPU 介入**，並透過以下機制實現與計算圖的無縫融合：
- **鏈式提交與分離式完成**：`issue` 核心在裝置端直接讀取規劃器寫入的缺失清單，建構 64 位元組 NVMe 指令並以單一有序 RDMA 工作請求鏈發送「寫入 SQ → 8 位元組回讀保序 → 寫入 SQ-tail 門鈴」。在 150 筆跨 8 SSD 的微基準測試中，鏈式提交將 `issue` 中位數耗時從 `55.26 µs` 壓低 **3.4×** 至 **`16.22 µs`**。隨後 GPU 立即釋放算力供第 $\ell-1$ 層執行模型運算；待接近第 $\ell$ 層時，`finish` 核心再以單一圍欄 RDMA 鏈讀回 CQE 並把 4 KiB 資料頁搬入 HBM（無延遲背對背呼叫整批耗時從 `151.39 µs` 降至 **`110.11 µs`**，降幅 **27%**；若於 **500 µs** 計算空檔後才呼叫 `finish`，其本身執行時間僅剩 **`43.01 µs`**）。
- **跨硬體開源生態（`MiniMax-AI/MFlashKV`）**：MiniMax 已以 MIT 授權開源這套 4 KiB 區塊 I/O 引擎，提供統一的裝置端批次介面 `mflashkv::IoBatch` 與 `IoLink` 抽象，同時支援 **NVIDIA CUDA SM90+（透過 DOCA GPUNetIO 驅動 RoCEv2 RC QP，支援 `Fused` 與 `Pipelined` 兩種 `ReadPolicy`）** 與 **Huawei Ascend 950 AIV（透過專用 UDMA 佇列對接本地 CPU URMA 端點與 ACLSHMEM）**：

```cpp
// CUDA 與 Ascend 雙後端共用同一套 mflashkv::IoBatch 描述子與兩階段流執行模型
mflashkv::IoBatch batch{link.device, {d_items, d_count, capacity}, d_results};

int read_cuda(const mflashkv::IoBatch* batches, uint32_t n, cudaStream_t stream) {
    int rc = mflashkv::cuda::submit_batches(batches, n, stream, mflashkv::Operation::Read);
    if (rc) return rc;
    return mflashkv::cuda::finish_batches(batches, n, stream);
}
```

---

## 五、端對端 3T MiniMax-M4 基準測試與擴展性實測

研究團隊在多節點叢集上部署完整的 3T 級 **MiniMax-M4**（3 個流水線並行 Prefill 實例 + 1 個 16 路 DP 注意力與 EP MoE 解碼實例，搭配 5 層投機解碼草稿模型與 4 節點共 32 顆 NVMe SSD 透過 RoCEv2 連接），閉環重放 **429 個 DeepSWE 會話（共 51,225 次請求，平均提示詞 114.4K token）**，全面對比 All-HBM、HiCache（HBM + DRAM）、MFlashKV (DRAM)（優化後的強基準 HiSparse）與 Janus (SSD)。

<figure class="mfig-frame">
  <img src="/images/mflashkv/fig05-e2e-performance.avif" alt="768、1152、1536 與 1920 個並行會話下的端對端吞吐量、TPOT 延遲與讀取停頓比例對比圖" loading="lazy" />
  <figcaption>圖 5：在 768、1,152、1,536 與 1,920 個並行會話下的端對端效能指標。隨著會話數突破 HBM 與主機 DRAM 上限，唯有 MFlashKV 能以不到 1% 的讀取停頓持續擴展至 53.8K tok/s。來源：MFlashKV 論文 Figure 13。</figcaption>
</figure>

### 1. 突破 HBM 與 DRAM 容量牆：從 38.5K 到 53.8K tok/s 的穩健擴展

| 系統方案 | KV 儲存層級 | TPOT ≤ 20 ms 最高吞吐 | TPOT ≤ 25 ms 最高吞吐 | 效能瓶頸來源 |
| :--- | :--- | ---: | ---: | :--- |
| All-HBM | 僅 GPU HBM | 38.8K tok/s | 38.8K tok/s | HBM 容量上限 |
| HiCache | HBM + 主機 DRAM | 38.5K tok/s | 38.6K tok/s | 單步恢復時間 |
| MFlashKV (DRAM) | 主機 DRAM（1.4 TB/節點） | 42.9K tok/s | 42.9K tok/s | DRAM 容量上限 |
| Janus | 分散式 SSD | – | – | 關鍵路徑讀取停頓 |
| **MFlashKV** | **分散式 SSD** | **47.6K tok/s** | **53.8K tok/s** | **僅受限於測試最大負載** |

*表 3：在特定中位數 TPOT 延遲目標下各系統所能維持的最高輸出吞吐量（來源：MFlashKV 論文 Table 3）。*

- **768 個會話（KV 尚可容納於 HBM）**：MFlashKV 達到 **38.5K tok/s**，幾乎追平 All-HBM 的 **38.8K tok/s**（**99.3%**），讀取停頓僅佔解碼時間 **1.7%**；反觀 Janus 停頓高達 **23.4%**，MFlashKV 以 **48.9%** 更低的中位數 TPOT 跑出 **1.71×** 吞吐。
- **1,152 個會話（超越 HBM 容量上限）**：每 rank 駐留歷史達 7.7M token（超過 5.45M-token HBM 池），All-HBM 因被迫重算導致吞吐崩跌至 **2.1K tok/s**；HiCache 需從 DRAM 複製 29.9 TB 資料而使 TPOT 暴增 1.58×（23.3 ms），吞吐停滯在 **38.6K tok/s**；MFlashKV 則在僅 **0.8%** 讀取停頓與 **17.1 ms** TPOT 下，將吞吐推升至 **47.6K tok/s**，並可自由跨節點排程平衡負載。
- **1,536 與 1,920 個會話（超越 DRAM 容量上限）**：唯有 SSD 方案能繼續承接負載。隨每 rank 批次大小擴展至 **78.8**，更大的計算窗口反而進一步吸收了前段 Dense 層的 I/O 延遲，使讀取停頓從 **0.3%** 降至 **0.2%**，吞吐量再攀升至 **53.8K tok/s**（完成率 **70.0 req/s**，對比 Janus 的 **42.9 req/s** 達 **1.63×**）。綜觀所有負載，MFlashKV 穩定繳出超越 Janus **1.5–1.8×** 的輸出吞吐與 **48–52%** 的 TPOT 延遲降幅；在 25 ms TPOT 目標下，亦分別超越 MFlashKV (DRAM)、HiCache 與 All-HBM 達 **1.25×、1.39× 與 1.39×**。

### 2. 解碼步時間拆解與 8-SSD / 32-Pair 擴展性

<figure class="mfig-frame">
  <img src="/images/mflashkv/fig06-step-breakdown.avif" alt="64K 與 8K 快取配額下的解碼步時間拆解及暴露的 KV 讀取時間對比圖" loading="lazy" />
  <figcaption>圖 6：64K 與 8K token 快取配額下的解碼步時間拆解（a, b）與每步暴露的 KV 讀取時間（c）。MFlashKV 每步隱藏 28–31 ms 的選擇、規劃與讀取開銷，僅餘 0.59–0.86 ms 暴露的 KV 讀取。來源：MFlashKV 論文 Figure 15。</figcaption>
</figure>

在 64K 與 8K 快取配額的消融實驗中（圖 6），MFlashKV 每步成功將 **28–31 ms** 的索引選擇、快取規劃與遠端讀取隱藏在模型計算之後，使模型計算與通訊佔據高達 **97.1%–97.2%** 的總步時間（總步時 **77.5 ms / 84.5 ms**），暴露於關鍵路徑的 KV 讀取僅剩 **0.59 ms / 0.86 ms**。相比之下，無前瞻設計耗時達 **1.30× / 1.59×**，僅重疊選擇（0.5-layer）仍耗時 **1.23× / 1.52×**，而 Janus 因修正重算與預測讀取干擾模型核心，總步時慢上 **1.37× / 1.64×**。

在底層儲存擴展測試中（論文 Figure 17），單節點 8 顆 SSD 上 GPU 主導讀取頻寬展現了 **7.92×** 的近線性擴展（線性效率高達 **99.0%**）；而在橫跨 1 至 32 組 GPU/SSD 對、累計 **522 萬次**跨節點壓測呼叫中，P50 與 P99 批次服務延遲僅微幅上升 **6.6% 與 4.4%**，全程保持 **零 I/O 錯誤與零資料校驗錯誤**。

---

## 六、結語：從架構層重新定義分散式 SSD 的角色

MFlashKV 證明了當模型架構與儲存基礎設施不再各自為政，分散式 NVMe SSD 池便能從傳統的「冷資料備份層」躍升為**高並發代理推論的一級記憶體層級（First-Class Memory Tier）**。透過 **2 層前置 MoE 前瞻選擇**、**4× Softmax Pool FP4 索引壓縮**、**4 KiB 頁對齊共享 KV**、**預填充預熱的全域精確 LRU**，以及**無需雙端 CPU 介入的 GPU 主導 RDMA-NVMe 引擎**，MiniMax 成功讓 3T 級 MiniMax-M4 在省下龐大主機 DRAM 成本的同時，於分散式 SSD 上跑出 HBM 級的推論速度與更勝以往的長程代理準確率。

<p class="mfig-source-note"><span class="mfig-source-label">本文引用與官方原始連結總整理</span> <a href="https://github.com/MiniMax-AI/MFlashKV/blob/main/docs/MFlashKV-MiniMax.pdf" target="_blank" rel="noopener noreferrer">MFlashKV: LLM Model and Storage Infrastructure Co-Design for High-Performance Sparse Attention Serving (PDF)</a> · <a href="https://github.com/MiniMax-AI/MFlashKV" target="_blank" rel="noopener noreferrer">MiniMax-AI/MFlashKV (GitHub)</a> · <a href="/zh-hant/blog/2026/12-minimax-m4">MiniMax M4 深度解析：2.74T MoE 架構、MSA2 前瞻稀疏注意力與 28 專家強化學習</a></p>
