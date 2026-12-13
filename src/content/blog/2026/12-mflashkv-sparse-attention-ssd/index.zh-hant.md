---
title: "MFlashKV：MiniMax 如何繞過主機記憶體，讓 GPU 直接從 NVMe SSD 串流讀取 KV Cache"
description: "深入淺出解析 MiniMax 最新論文 MFlashKV：透過模型與儲存架構協同設計（兩層前瞻稀疏注意力、14.2 倍 Softmax-FP4 索引壓縮、4 KiB 頁對齊與無 CPU 參與的 GPU 直連 RDMA–NVMe 引擎），將長上下文推論吞吐推升至 53.8K tok/s。"
pubDate: 2026-12-10T23:31:35+01:00
category: "AI Systems"
tags: ["ai-systems", "kv-cache", "sparse-attention", "nvme", "rdma", "llm-inference"]
keywords: ["MFlashKV", "MiniMax", "KV Cache", "稀疏注意力", "LLM 推理最佳化", "NVMe SSD", "RDMA-NVMe", "長上下文推論", "AI 系統工程師", "GPU 最佳化"]
featured: false
author: "Alex Trinity"
readTime: "11 min read"
cardImage: "./cover.webp"
cardImageAlt: "MFlashKV 編輯封面圖：面向高效能稀疏注意力推論的 LLM 模型與儲存基礎設施協同設計"
---

# MFlashKV：MiniMax 如何繞過主機記憶體，讓 GPU 直接從 NVMe SSD 串流讀取 KV Cache

想像你走進一家座無虛席的頂級無菜單餐廳。如果負責甜點的副主廚每次都要等到前一道熱菜端上桌後，才跑去遠在街角的中央冷凍庫翻找食材，客人的餐桌一定會卡住；但如果他能**提前兩道菜就精準鎖定接下來需要的甜點食材**，並把冷凍庫裡的原料預先分裝成**剛好塞滿標準 4 KiB 貨箱的規格**，自己手上只留一張**薄薄的口袋重點索引卡**，直接叫無人搬運車從倉庫送進廚房流理台——那麼整條出餐線就完全不會斷流。

<p class="mfig-source-note"><strong>原文來源：</strong> <a href="https://github.com/MiniMax-AI/MFlashKV/blob/main/docs/MFlashKV-MiniMax.pdf" target="_blank" rel="noopener noreferrer">MFlashKV: LLM Model and Storage Infrastructure Co-Design for High-Performance Sparse Attention Serving</a>（Weiqi Xu、Weiwei Chen、Xunhao Lai 等 — MiniMax，2026）· <a href="https://github.com/MiniMax-AI/MFlashKV" target="_blank" rel="noopener noreferrer">MiniMax-AI/MFlashKV 官方 GitHub 儲存庫</a></p>

這正是 **MiniMax** 在最新系統論文與開源專案 **MFlashKV** 中交出的答案。過去我們總認為，大型語言模型（LLM）推論時用來記住對話脈絡的 **KV Cache（鍵值快取）**，就算塞不下昂貴的 GPU 高頻寬記憶體（HBM），也至少得放在主機記憶體（Host DRAM）才不會拖垮速度；直接從 NVMe SSD 讀取？那是萬不得已的「最後防線」。然而 MFlashKV 打破了這項鐵律：透過**模型結構與儲存基礎設施的協同設計（Co-Design）**，系統能直接繞過傳統 Host DRAM 快取層與 CPU 軟體堆疊，讓 GPU 透過 RDMA 直接從遠端 NVMe SSD 儲存池串流讀取稀疏注意力所需的 KV 區塊，最終在 **MiniMax-M4** 上跑出 **53.8K tok/s** 的驚人吞吐量——甚至比純靠昂貴 DRAM 分層快取的架構還要快。

---

## 為什麼多輪 Agent 工作負載會把 HBM 與主機 DRAM 徹底撐爆？

在單純的單輪問答時代，對話結束後 KV Cache 就能立即釋放。但如今主流的 AI 應用是**多輪程式碼代理（Multi-turn Coding Agents）**與長鏈條工具呼叫（例如 **DeepSWE** 追蹤紀錄中的軟體工程任務）：模型動輒讀入整個程式碼庫、反覆執行測試並來回修正數十輪。

這種工作負載對記憶體容量與成本帶來了毀滅性的壓力：
1. **GPU HBM（約 100 GB／顆，每 GB 約 $220 美元）：** 速度最快，但容量極為有限。當大量併發工作階段同時處於「思考或等待工具回傳」的狀態時，HBM 幾乎不可能長期保留所有歷史 KV Cache。
2. **主機 DRAM（單節點約 4 TB，每 GB 約 $10–$34 美元）：** 過去的標準解法是把暫時用不到的 KV Cache 卸載（Offload）到 Host DRAM。但在 DeepSWE 生產環境的真實追蹤數據中，光是同時維持 **1,700 至 4,000 個活躍工作階段**，所需的 KV Cache 總量就高達 **9.4 TB 至 21.9 TB**——遠遠超出單台伺服器的 DRAM 上限。
3. **NVMe SSD 儲存池（每 GB 僅約 $0.1 美元）：** 容量動輒數十到上百 TB、成本只有 HBM 的兩千分之一、DRAM 的百分之一。如果推論系統能直接把海量歷史狀態穩穩放在 SSD 池中，硬體擴充的經濟帳將徹底改寫。

<figure class="mfig-frame">
<img src="/images/mflashkv/fig01-storage-economics.zh-hant.svg" width="960" height="440" alt="GPU HBM、主機 DRAM 與 NVMe SSD 儲存池的容量、每 GB 成本與多輪 Agent KV Cache 需求對比圖" loading="lazy" />
<figcaption>圖 1 // 儲存階層的經濟現實：在多輪 Agent 場景下，1,700–4,000 個工作階段即可吃掉 9.4–21.9 TB 的 KV Cache。唯有單位成本低至 ~$0.1/GB 的 NVMe SSD 儲存池能從容承載，但前提是必須克服隨機讀取延遲與頻寬放大問題。</figcaption>
</figure>

---

## 讓「直接讀 SSD」長年無法落地的三大瓶頸

既然 SSD 這麼便宜又大容量，為什麼過去沒有人敢在線上高吞吐推論中「直接用 GPU 讀 SSD」？MiniMax 團隊拆解了三個環環相扣的系統與演算法死結：

### 瓶頸一：跨節點 SSD 延遲、CPU 飽和與高達 93.8% 的次頁讀取浪費
在傳統架構中，GPU 想從遠端或本地 NVMe SSD 拿取一塊 KV 資料，必須由 GPU 通知 CPU，CPU 透過作業系統核心態的區塊層與檔案系統發出 I/O，再透過網路或 PCIe 搬進主機記憶體，最後才複製到 GPU。這條路徑不僅會讓 **CPU 核心在高併發隨機讀取下迅速飽和**，GPU 也經常陷入空等輪詢（Polling Stalls）。更致命的是 **讀取放大（Read Amplification）**：NVMe SSD 的最小實體讀取單位是 **4 KiB 頁（Page）**，如果模型設計的單一 Token KV 區塊只有兩百多字節，每次讀取就會白白浪費掉高達 **93.8%** 的無效頻寬。

### 瓶頸二：$O(L^2)$ 索引器運算爆炸與 53%–95% 的 HBM 膨脹
為了節省注意力計算與傳輸量，現代長文本模型普遍採用**稀疏注意力（Sparse Attention）**——先用一個輕量「索引器（Indexer）」在整段歷史中挑出最重要的 Top-k 區塊，再只讀取這些區塊的完整 KV。但這套機制在長上下文下本身就成了新瓶頸：索引器的查詢與鍵值點積隨上下文長度呈 **$O(L^2)$** 成長，在解碼（Decode）階段甚至能吃掉單層高達 **63% 的運算時間**；同時，為了讓索引器隨時都能掃描全歷史，系統必須把索引向量全部常駐在 GPU HBM 裡，反而造成 **53% 到 95% 的 HBM 空間膨脹**。

### 瓶頸三：前瞻與準確度的兩難（Lookahead–Accuracy Dilemma）
要掩蓋從 SSD 讀取資料的延遲，最直覺的做法是**預取（Prefetch）**——也就是「在第 $i$ 層計算時，提前猜測第 $i+1$ 層或第 $i+2$ 層會用到哪些 KV 區塊」。但論文實測發現，若直接拿現成模型硬做未經訓練的投機性前瞻，結果慘不忍睹：**中位數漏失率（Miss Rate）高達 12.4%–18.0%，最差層甚至高達 47%–54%**。一旦猜錯，GPU 就必須臨時停下來發起「補救讀取（Corrective Reads）」，整個非同步管線瞬間破功。

---

## MFlashKV 的四大協同設計：把模型與儲存系統當成同一台機器來設計

MFlashKV 沒有選擇單方面優化系統或單方面修改模型，而是把模型層排程、資料格式、快取管理與網路儲存通道一次打通。

### 1. `2-M` Pre-MoE 訓練前瞻：提前兩道菜鎖定甜點，零補救讀取
回到開場的副主廚比喻：MFlashKV 提出 **`2-M`（Two-Layer Pre-MoE）前瞻架構**。團隊在模型訓練階段就直接教會第 $\ell$ 層在 **MoE（混合專家）前饋網路之前** 的隱藏狀態，去預測第 $\ell+2$ 層稀疏注意力所需要的 Top-k KV 索引。

為什麼是「提前兩層 + Pre-MoE」？因為前一層的密集運算與 MoE 專家路由、All-to-All 通訊剛好提供了寬裕的**計算與通訊掩蓋視窗（Overlap Window）**——實測可創造相當於 **1.5 層的完整時間掩蓋**。由於模型本身就是針對兩層前瞻進行聯合訓練的，預測準確率極高，推論時完全**不需要任何補救讀取（Zero Corrective Reads）**，讓 SSD 預取徹底融入計算時間線中。

<figure class="mfig-frame">
<img src="/images/mflashkv/fig02-lookahead-timeline.zh-hant.svg" width="960" height="480" alt="未訓練投機預取與 MFlashKV 2-M Pre-MoE 兩層前瞻管線執行時間線對比圖" loading="lazy" />
<figcaption>圖 2 // 執行時間線對比：傳統投機預取因高漏失率被迫觸發同步補救讀取而停頓；MFlashKV 透過 2-M Pre-MoE 聯合訓練，讓第 ℓ 層在 MoE 運算前即確定第 ℓ+2 層索引，創造 1.5 層的無縫 I/O 掩蓋視窗。</figcaption>
</figure>

### 2. 口袋裡的重點索引卡 + 剛好裝滿的 4 KiB 標準貨箱
為了解決索引器太慢、太佔 HBM 以及 SSD 讀取放大的雙重問題，MFlashKV 從資料表示法下手做了兩項精準裁剪：
* **索引壓縮 14.2 倍（`4× Softmax Pool + FP4`）：** 與其把每個 Token 的高精度索引向量都塞進 HBM，MFlashKV 先對連續 4 個 Token 的索引鍵值做 **Softmax 加權池化（4× Softmax Pool）**，濃縮出區塊代表向量，再量化成 **FP4（4 位元浮點數）**。這讓每個 KV 區塊的索引大小足足縮小 **14.2 倍**，降到僅 **288 B/block**——就像把厚重的整本食譜濃縮成一張能輕鬆放進口袋的重點索引卡，既大幅削減 HBM 佔用，也讓索引器算得飛快。
* **剛剛好塞滿 4 KiB 的頁對齊 FP8 Shared-KV：** 為了消滅 93.8% 的次頁讀取浪費，MFlashKV 將稀疏注意力的共享鍵值（Shared-KV）設定為每個區塊包含 **16 個 Token**、每個 Token 佔用 **256 位元組（FP8 格式）**。兩者相乘：**`16 × 256 = 4,096 B`（剛好 4 KiB）**。每一個儲存區塊都完美對齊 NVMe SSD 的實體 4 KiB 頁面，單次隨機 I/O 的有效資料利用率達到 **100%**。

<figure class="mfig-frame">
<img src="/images/mflashkv/fig03-index-and-page-layout.zh-hant.svg" width="960" height="460" alt="MFlashKV 的 4× Softmax Pool + FP4 14.2 倍索引壓縮與 16×256=4096 B 頁對齊儲存版面圖" loading="lazy" />
<figcaption>圖 3 // 資料版面協同設計：左側將 4 個 Token 的索引向量經 Softmax 池化並量化為 FP4（壓縮 14.2 倍至 288 B/block）常駐 HBM；右側將 16 個 FP8 Token 精準打包為 4,096 B，與 NVMe 4 KiB 實體頁一對一完美對齊。</figcaption>
</figure>

### 3. 全域精確 LRU（`Resolve → Access → Emit`）與 512-Token 尾部預熱
當數千個工作階段共享有限的 HBM 快取空間與龐大的 SSD 池時，快取替換策略必須既精準又不能拖慢 GPU。MFlashKV 在控制面上設計了**全域精確 LRU（Global Exact-LRU）** 狀態機，將每個請求的區塊存取拆解為嚴謹的三階段生命週期：**`Resolve`（解析位址與命中狀態）→ `Access`（鎖定並存取緩衝區）→ `Emit`（釋放與更新 LRU 順位）**，確保高併發下不會發生區塊提前被驅逐的競爭危害。

此外，對於剛剛生成、最常在下一輪被密集參考的近期上下文，MFlashKV 引入了 **512-token 尾部預熱（Tail Warm-up）** 機制，讓最新鮮的尾部 KV 區塊優先保留在高速層中，進一步降低遠端 SSD 的熱點讀取壓力。

### 4. 無 CPU 參與的 GPU 直連 RDMA–NVMe 引擎（`issue` / `finish`）
最後一塊拼圖，是徹底把 CPU 移出關鍵資料路徑。MFlashKV 實作了一套 **由 GPU 核心直接驅動的非同步 RDMA–NVMe 引擎**：
* 在兩層前瞻窗口打開時，GPU 執行緒直接透過雙向訊號佇列發出非同步 **`issue`** 指令，經由 RDMA 網路（CUDA 環境支援本地與 RoCEv2 **`verbs`**；華為昇騰 Ascend 950 則支援 **`urma`**）直達遠端儲存節點。
* 儲存端透過特製的輕量核心模組 **`mflashkv_target.ko`**（已隨專案開源於 `MiniMax-AI/MFlashKV`）直接將 NVMe SSD 頁對應到 RDMA 記憶體區域，資料完全不經過遠端或本地主機 DRAM 與使用者態 CPU 搬運，直接寫入 GPU 預留的 HBM 槽位。
* 當兩層後的注意力核心準備開算前，GPU 僅需檢查對應的 **`finish`** 完成標記，確認資料已就位即可無縫開算。

<figure class="mfig-frame">
<img src="/images/mflashkv/fig04-gpu-rdma-nvme-path.zh-hant.svg" width="960" height="480" alt="傳統 CPU 仲介 SSD 讀取路徑與 MFlashKV 無 CPU 參與 GPU 直連 RDMA-NVMe 路徑對比圖" loading="lazy" />
<figcaption>圖 4 // 資料路徑革新：傳統路徑須層層經過 CPU 與 Host DRAM 拷貝；MFlashKV 讓 GPU 直接發出 issue/finish 訊號，透過 RoCEv2 verbs 或 URMA 協同遠端 mflashkv_target.ko，將 4 KiB KV 頁直接 DMA 送進 GPU HBM。</figcaption>
</figure>

---

## 實測數據：吞吐量衝上 53.8K tok/s，模型品質不打折

在 **MiniMax-M4** 模型上的端到端實測結果，驗證了這套協同設計的威力。下表彙整了 MFlashKV 與主流 KV Cache 方案的吞吐量對比：

| 系統 / 架構方案 | 實測吞吐量 / 相對表現 | 核心差異與瓶頸說明 |
| :--- | :--- | :--- |
| **MFlashKV（SSD 直連）** | **53.8K tok/s** | 2-M 前瞻掩蓋延遲 + 14.2× 索引壓縮 + 無 CPU 參與 RDMA–NVMe |
| **DRAM 分層基準（DRAM-tier）** | 42.9K tok/s | 受限於 Host DRAM 容量上限與 PCIe/CPU 搬運開銷 |
| **All-HBM（全常駐 HBM）** | 38.8K tok/s | 索引膨脹與大容量 KV 壓縮了可用批次大小（Batch Size） |
| **HiCache** | 38.6K tok/s | 傳統分層快取在長文本多輪場景下面臨較高的調度與傳輸損耗 |
| **Janus** | MFlashKV 快 **1.5–1.8×** | 在同等長上下文稀疏注意力服務下展現顯著的系統吞吐優勢 |

更令人安心的是模型準確度並沒有因為激進的壓縮與兩層前瞻而崩壞：在長文本基準測試 **RULER** 與多輪軟體工程基準 **DeepSWE** 上，經過聯合訓練的 MFlashKV 完整恢復了基準模型的推論品質（Quality Recovery），證明 `4× Softmax Pool + FP4` 索引與 `2-M` 前瞻在真實複雜任務中依然穩健可靠。

---

## 給系統架構師的實務觀察與限制

MFlashKV 為超大規模長文本推論指出了一條極具吸引力的新方向，但導入前仍有幾個現實條件需要評估：
1. **需要模型端聯合訓練：** `2-M` Pre-MoE 前瞻與 `4× Softmax Pool + FP4` 並非純外掛式（Drop-in）系統補丁，而是需要模型架構與訓練流程配合，才能達到「零補救讀取」的理想狀態。
2. **高度依賴高速 RDMA 網路與特製核心模組：** 生產部署需要支援 RoCEv2 `verbs`（CUDA 生態）或 `urma`（Ascend 950 生態）的網路環境，並在儲存節點載入 `mflashkv_target.ko`。
3. **4 KiB 對齊的維度規劃：** 未來設計新模型的 KV Head 維度與區塊大小（如 `16 × 256 B`）時，將越來越需要把實體儲存頁大小視為一等公民（First-class Constraint）。

總結來說，MFlashKV 不僅是一個讓 GPU 讀 SSD 變快的技巧，它更象徵著 AI 基礎設施進入了**「模型結構向實體儲存規格對齊」**的深水區——當昂貴的 HBM 與 DRAM 不再被海量歷史快取綁架，多輪 Agent 應用的規模與經濟效益才真正得以釋放。

<p class="mfig-source-note"><strong>參考文獻與開源程式碼：</strong> <a href="https://github.com/MiniMax-AI/MFlashKV/blob/main/docs/MFlashKV-MiniMax.pdf" target="_blank" rel="noopener noreferrer">MFlashKV: LLM Model and Storage Infrastructure Co-Design for High-Performance Sparse Attention Serving</a>（Weiqi Xu、Weiwei Chen、Xunhao Lai 等 — MiniMax，2026）· <a href="https://github.com/MiniMax-AI/MFlashKV" target="_blank" rel="noopener noreferrer">MiniMax-AI/MFlashKV 官方 GitHub 儲存庫</a></p>
