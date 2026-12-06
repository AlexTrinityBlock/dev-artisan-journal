---
title: "低資源嵌入實測報告：521 題真實查詢下的雜湊、LSA、Bekko Static、Blink 與 a8m 全面對決"
description: "接續 2026 低資源嵌入模型指南，本文整理 521 題真實對話檢索與 300 題單執行緒延遲實測數據，完整比較 BM25、雜湊向量、TF-IDF/BM25 加權雜湊、LSA（128/256 維）、bekko-static、blink-multilingual-64M、bekko-a8m、multilingual-e5-small 與 potion-multilingual-128M 的 R@10、R@20、MRR、nDCG@10、記憶體與 p50/p95 延遲，並揭示 RRF 權重降至 w=0.3、兩階段向量召回結合 RAM BM25 重排（RRF）與多帳號免重訓架構的關鍵結論。"
pubDate: 2026-12-06
category: "AI"
tags: ["Embeddings", "Benchmark", "Low-Resource AI", "Information Retrieval", "Model2Vec", "Static Embeddings"]
featured: false
author: "Alex.Hsiao"
readTime: "12 min read"
cardImage: ./cover.webp
cardImageAlt: "521 題低資源嵌入實測報告封面圖：比較雜湊、LSA、Bekko Static、Blink-64M 與 bekko-a8m 的 MRR、延遲與記憶體"
---

在上一篇技術指南中，我們從架構光譜拆解了無 GPU 低資源主機上的五層嵌入方案；但理論與公開基準分數之外，真正決定生產環境體驗的，往往是**真實對話檢索查詢**下的排序品質、單執行緒延遲與多帳號維護成本。本篇報告直接攤開 **521 題真實查詢**與 **300 題單執行緒資源壓測**的完整數據，橫向比較傳統雜湊、TF-IDF/BM25 加權雜湊、LSA（128/256 維）與新一代預訓練輕量模型（`bekko-static`、`blink-multilingual-64M`、`bekko-a8m`、`multilingual-e5-small`、`potion-multilingual-128M`），並進一步加入 **nDCG@10** 評測，驗證兩大立即可見效的系統優化：將混合檢索的 RRF 向量權重從 `w=1.0` 調降為 `w=0.3`，以及透過「**向量召回 + 記憶體內 RAM BM25 重排（RRF）**」在免除持久化 BM25 索引表的前提下逼近正式環境排序品質。

<p class="mfig-source-note"><strong>延伸閱讀與官方模型來源：</strong>前導架構指南 <a href="/zh-hant/blog/2026/12-low-resource-embeddings-2026/">2026 低資源主機嵌入模型實戰指南</a>；論文 <a href="https://arxiv.org/abs/2607.25180" target="_blank" rel="noopener noreferrer">Bekko Embedding: Parameter-Efficient Multilingual Retrieval with Ultra-Compact Encoders</a>；實測模型 <a href="https://huggingface.co/hotchpotch/bekko-static-embedding-v1" target="_blank" rel="noopener noreferrer">hotchpotch/bekko-static-embedding-v1</a>、<a href="https://huggingface.co/hotchpotch/bekko-embedding-v1-a8m" target="_blank" rel="noopener noreferrer">hotchpotch/bekko-embedding-v1-a8m</a>、<a href="https://huggingface.co/minishlab/blink-multilingual-64M" target="_blank" rel="noopener noreferrer">minishlab/blink-multilingual-64M</a>、<a href="https://huggingface.co/minishlab/potion-multilingual-128M" target="_blank" rel="noopener noreferrer">minishlab/potion-multilingual-128M</a> 與 <a href="https://huggingface.co/intfloat/multilingual-e5-small" target="_blank" rel="noopener noreferrer">intfloat/multilingual-e5-small</a>。</p>

---

## 評測方法與實驗設計

為了避免公開學術資料集與實際生產語料脫節，本次基準測試完全建立在真實系統的使用紀錄之上，並遵循以下四項嚴格規範：

1. **真實查詢與標準答案（521 題）**：從真實對話檢索紀錄中抽出 **521 個真實下過的搜尋查詢**；每題的正確答案（Ground Truth）定義為「**那次回答最後引用的檔案或記憶**」，直接反映檢索系統能否在關鍵時刻撈出真正有用的上下文。
2. **檢索評估指標**：統一量測 **R@10**（前 10 名召回率）、**R@20**（前 20 名召回率）與 **MRR**（Mean Reciprocal Rank，平均倒數排名，用來衡量最相關結果是否排在最前面）。
3. **RRF 混合檢索與權重對照**：所有向量模型皆與 `BM25` 透過 RRF（Reciprocal Rank Fusion）合併排序，並針對「現行正式環境的向量權重 `w=1.0`」與「降權後的向量權重 `w=0.3`」進行雙軌對比。
4. **單執行緒資源壓測與隱私原則**：延遲與記憶體測試採**單執行緒、300 個真實查詢**實測（記錄駐留記憶體 MiB、p50 / p95 查詢延遲與 chunks/s 建索引吞吐量）；全程 **100% 本機計算**，無任何檔案內容送出外部 API。

---

## 混合檢索品質總覽：`w=0.3` 對比基線

先看所有候選模型在 `BM25 + 向量` RRF 混合檢索下（向量權重 `w=0.3`）與純 `BM25`、現行 `w=1.0` 雜湊基線的成績對比：

| 模型 / 檢索方案 | RRF 向量權重 | R@10 | R@20 | MRR |
| :--- | :--- | :---: | :---: | :---: |
| 純 `BM25`（無向量基線） | — | 44.9 | 56.4 | 34.3 |
| 現行雜湊向量（384 維） | `w=1.0` | 34.4 | 44.8 | 27.5 |
| `bekko-static-1024` | `w=0.3` | **45.5** | 56.3 | 34.4 |
| `bekko-static-256` | `w=0.3` | 44.5 | 57.2 | 33.7 |
| `blink-multilingual-64M` | `w=0.3` | 43.3 | 57.3 | 33.2 |
| `bekko-a8m` | `w=0.3` | **45.5** | **58.8** | **37.1** |
| `multilingual-e5-small` | `w=0.3` | 44.2 | 57.9 | 33.5 |

<figure class="fig">
<img src="/images/lowres-bench/bench-quality-metrics.svg" alt="521 題真實查詢混合檢索品質統計圖：並列比較純 BM25、w=1.0 雜湊基線與各 w=0.3 預訓練模型的 R@10、R@20 與 MRR" width="960" height="440" loading="lazy" />
<figcaption>FIG 01 // 521 題真實查詢混合檢索品質三指標並列長條圖（R@10、R@20、MRR）：bekko-a8m（w=0.3）以 R@10 45.5、R@20 58.8、MRR 37.1 全面領先；bekko-static-1024 亦以 R@10 45.5、MRR 34.4 穩定超越純 BM25，反觀現行 w=1.0 雜湊基線全指標明顯倒退。</figcaption>
</figure>

從這張總表可以立刻看出兩個驚人的事實：第一，現行正式環境把 384 維雜湊向量以 `w=1.0` 混入 `BM25`，不僅沒有加分，反而讓 R@10 從 44.9 暴跌到 34.4、MRR 從 34.3 跌到 27.5；第二，當我們把權重調整為 `w=0.3` 並換上預訓練語意模型後，`bekko-a8m` 取得全場最高的 **MRR 37.1** 與 **R@20 58.8**，而純查表架構的 `bekko-static-1024` 也以 **R@10 45.5** 與 **MRR 34.4** 穩穩超越純 `BM25`。

---

## 單執行緒資源與吞吐量實測（300 題真實查詢）

在無 GPU 的低資源主機上，模型能不能用往往取決於記憶體峰值與單執行緒延遲。下表整理 300 個真實查詢下的單執行緒實測表現：

| 模型 / 方法 | 記憶體佔用 | p50 / p95 延遲 | 建索引吞吐量 |
| :--- | :---: | :---: | :---: |
| 現行雜湊向量 | 1 MiB | 0.05 / 0.09 ms | 1,636 chunks/s |
| `bekko-static` | 244 MiB | 0.3 / 0.5 ms | 約 1,500 chunks/s |
| `blink-multilingual-64M` | 415 MiB | **0.01 / 0.02 ms** | **26,735 chunks/s** |
| `bekko-a8m`（PyTorch） | 880 MiB | 9 / 14 ms | 8 chunks/s |
| `multilingual-e5-small` | 572 MiB | 30 / 73 ms | 3.3 chunks/s |
| `potion-multilingual-128M` | 1,666 MiB | 0.02 / 0.05 ms | 3,663 chunks/s |

<figure class="fig">
<img src="/images/lowres-bench/bench-resource-throughput.svg" alt="300 題單執行緒資源與吞吐量三面板統計圖：比較各模型的駐留記憶體（MiB）、p50/p95 查詢延遲（ms）與建索引吞吐量（chunks/s）" width="960" height="480" loading="lazy" />
<figcaption>FIG 02 // 300 題單執行緒資源與吞吐量三面板統計圖（駐留記憶體、p50/p95 查詢延遲、建索引吞吐量）：blink-multilingual-64M 以 26,735 chunks/s 與 0.02 ms p95 創下吞吐上限；bekko-static 僅佔 244 MiB 且延遲低至 0.5 ms p95；potion-multilingual-128M 則因 1,666 MiB 記憶體門檻超出多數低資源容器預算。</figcaption>
</figure>

這組數據揭露了靜態查表模型與神經編碼器之間巨大的速度落差：

- **`blink-multilingual-64M` 展現驚人的吞吐上限**：單執行緒查詢僅 **0.01 / 0.02 ms**，建索引高達 **26,735 chunks/s**，非常適合需要頻繁重建大型語料庫的批次作業。
- **`bekko-static` 兼顧記憶體與精準度**：僅需 **244 MiB** 記憶體與 **0.3 / 0.5 ms** 查詢延遲，就能跑出約 **1,500 chunks/s** 的穩定吞吐，對 512 MB–1 GB VPS 非常友善。
- **`bekko-a8m` 擊敗傳統小型 Transformer**：在 PyTorch 單執行緒下佔用 **880 MiB**、p50/p95 為 **9 / 14 ms**，不僅比 `multilingual-e5-small`（30 / 73 ms）快上數倍，MRR 更大幅領先 3.6 個百分點（37.1 vs 33.5）。
- **`potion-multilingual-128M` 記憶體門檻過高**：雖然速度極快（0.02 / 0.05 ms、3,663 chunks/s），但 **1,666 MiB** 的駐留記憶體已超出多數低資源容器的承受範圍。

<figure class="fig">
<img src="/images/lowres-bench/bench-mrr-vs-latency.svg" alt="521 題真實查詢 MRR 與單執行緒 p95 延遲及記憶體氣泡對照圖：比較雜湊、LSA、bekko-static、blink-64M、bekko-a8m 與 multilingual-e5-small" width="960" height="440" loading="lazy" />
<figcaption>FIG 03 // 排序品質（MRR）與單執行緒查詢 p95 延遲、記憶體佔用對照：bekko-static-1024 以 244 MiB 與 0.5 ms p95 坐落於極致性價比甜蜜點，bekko-a8m 則以 880 MiB 與 14 ms p95 拿下全場最高 MRR 37.1。</figcaption>
</figure>

---

## 經典基線（雜湊 / 加權雜湊 / LSA）vs 預訓練 Bekko：`w=1.0 / 0.3` 完整對比

為了徹底驗證「不依賴預訓練神經網路，只靠詞袋加權或矩陣分解（LSA）能不能逼近現代輕量模型」，我們把現行雜湊、TF-IDF 加權雜湊、BM25 加權雜湊、LSA（128 維與 256 維）放進同一組 521 題測試，並完整比較 `w=1.0` 與 `w=0.3` 兩種權重設定：

| 方案 | 記憶體 | p50 / p95 延遲 | R@10 (`w=1.0 / 0.3`) | R@20 (`w=1.0 / 0.3`) | MRR (`w=1.0 / 0.3`) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| 純 `BM25` | — | — | 44.9 | 56.4 | 34.3 |
| 現行雜湊（384 維） | 0 MiB | 0.05 / 0.09 ms | 34.4 / 41.3 | 44.8 / 53.8 | 27.5 / 30.1 |
| TF-IDF 加權雜湊（384 維） | 2.6 MiB | 0.02 / 0.06 ms | 33.9 / 42.3 | 44.4 / 54.1 | 28.9 / 31.3 |
| BM25 加權雜湊（384 維） | 2.6 MiB | 0.01 / 0.03 ms | 33.0 / 42.1 | 45.3 / 54.4 | 27.7 / 31.7 |
| LSA 128 維 | 46.5 MiB | 8 / 126 ms | 40.7 / 45.0 | 56.8 / 57.4 | 26.8 / 30.8 |
| LSA 256 維 | 90.3 MiB | 13 / 98 ms | 44.2 / 45.2 | 57.1 / 57.2 | 30.2 / 32.3 |
| `bekko-static-1024` | 244 MiB | 0.3 / 0.5 ms | 41.5 / **45.5** | 53.8 / 56.3 | 32.3 / 34.4 |
| `bekko-a8m` | 880 MiB | 9 / 14 ms | 44.7 / **45.5** | 56.2 / **58.8** | 36.0 / **37.1** |

<figure class="fig">
<img src="/images/lowres-bench/bench-rrf-weight-shift.svg" alt="RRF 向量權重從 w=1.0 調降至 w=0.3 對各模型 R@10、R@20 與 MRR 的全面拉升效果比較圖" width="960" height="400" loading="lazy" />
<figcaption>FIG 04 // RRF 向量權重從 w=1.0 調整為 w=0.3 的實測位移圖：降權後 BM25 重新主導精準字詞錨定，所有測試方案的 R@10、R@20 與 MRR 同步出現顯著躍升。</figcaption>
</figure>

---

## 四大核心結論與多帳號實務洞察

把這三張表與 521 題真實查詢的錯誤案例攤開來看，我們可以歸納出四條對低資源系統架構最具決定性的工程結論：

### 1. 雜湊類方法全部無效：別再用 BM25 當向量

無論是無權重的現行雜湊、TF-IDF 加權雜湊，還是 BM25 加權雜湊，全部無法在混合檢索中提供正收益：

- **維度碰撞過於嚴重**：把高維詞彙空間硬壓進 384 維雜湊空間，大量無關詞彙發生雜湊碰撞，直接稀釋了餘弦相似度的訊號純度。
- **訊號與 BM25 高度重複**：即使加上 TF-IDF 或 BM25 權重，它捕捉的依然是完全相同的「字詞統計訊號」，這也證實了「**用 BM25 的思維去構造向量，加不出任何新東西**」。在 `w=1.0` 下，雜湊向量甚至會搶走 `BM25` 原本精準的排名，把 MRR 從 **34.3** 一路拖垮到 **27.5**（TF-IDF 與 BM25 加權雜湊也只有 28.9 與 27.7）。

### 2. LSA 的三大實務陷阱：排序差、詞表膨脹、多帳號重訓惡夢

表面上 LSA 256 維在 `w=0.3` 時拿到了看似不錯的 R@10（45.2）與 R@20（57.2），但深入工程細節與真實排序品質後，會發現 LSA 存在三個難以接受的致命傷：

1. **前 20 名撈得到，但排序最差**：LSA 128 維與 256 維的 MRR 僅有 **30.8** 與 **32.3**，遠低於純 `BM25` 的 34.3，代表它經常把關鍵檔案塞在第 10 到 20 名之間，無法精準推上第一頁最頂端。
2. **詞表隨語料成長，記憶體持續膨脹**：LSA 必須把整個詞表放進投影矩陣。以實測檔案庫目前的 **44,942 個詞**來說，LSA 256 維就得吃掉 **90.3 MiB**，而且這個數字會隨著文件累積不斷長大；查詢尾端延遲也偏高（p95 高達 **98–126 ms**，甚至比神經編碼器 `bekko-a8m` 的 14 ms 還慢）。
3. **多帳號架構的維運災難**：在多租戶或多帳號環境下，LSA **每個帳號都必須各自訓練獨立的 SVD 矩陣**；更糟的是，每次檔案庫擴充導致必須重訓矩陣時，**該帳號底下的所有歷史向量都得全部重新嵌入**，帶來極高的寫入與 CPU 成本。

### 3. RRF 向量權重 `w=1.0 -> w=0.3` 的決定性調校

本次實測最立竿見影的系統優化，就是將 RRF 混合檢索中的向量權重從 `w=1.0` 降至 `w=0.3`：

- 在 `w=1.0` 時，任何稍弱的向量模型都會與 `BM25` 平起平坐，把精準字詞命中的文件擠出前幾名。
- 調降為 `w=0.3` 後，系統確立了「**BM25 負責鎖定精準關鍵字、向量負責語意補位與同義詞召回**」的分工結構。結果顯示，**所有測試方法的 R@10、R@20 與 MRR 全部同步拉升**（例如 `bekko-static-1024` 的 MRR 從 32.3 升至 34.4，R@10 從 41.5 升至 45.5；`bekko-a8m` 的 MRR 從 36.0 升至 37.1，R@20 從 56.2 升至 58.8）。

### 4. 預訓練模型勝出：免重訓、跨帳號共用、MRR 最高

與 LSA 形成鮮明對比的是，`bekko-static` 與 `bekko-a8m` 這類預訓練輕量模型**完全不需要針對你的檔案庫進行訓練**，卻能交出全場最高的 MRR。在多帳號系統中，所有租戶可以共用同一份唯讀模型權重，新增檔案只需要做單次前向查表或推論，徹底免除重訓與全量重算向量的負擔。

<figure class="fig">
<img src="/images/lowres-bench/bench-multiaccount-scaling.svg" alt="多帳號架構下 LSA 隨帳號數量與詞表線性膨脹並需頻繁重訓，對比預訓練 Bekko 共享唯讀權重與 O(1) 記憶體擴展的結構圖" width="960" height="380" loading="lazy" />
<figcaption>FIG 05 // 多帳號系統擴展性對比：LSA 每個帳號皆須維護獨立 SVD 詞表矩陣且擴充語料時得全量重算歷史向量；預訓練 Bekko 模型則由所有帳號共用單一唯讀權重，新增文件僅需單次前向查表或推論。</figcaption>
</figure>

根據主機資源預算，最終選型建議十分明確：

- **極省資源與超低延遲首選（`bekko-static-1024`）**：僅需 **244 MiB RAM**，單執行緒延遲 **0.3 / 0.5 ms**、吞吐 **約 1,500 chunks/s**，在 `w=0.3` 下即可達到 **R@10 45.5、MRR 34.4**，是 512 MB–1 GB 低資源主機最均衡的生產級解答。
- **最高排序品質首選（`bekko-a8m`）**：當主機具備 **約 880 MiB RAM** 預算且對回答精準度要求極高時，`bekko-a8m` 以 **9 / 14 ms** 單執行緒延遲拿下全場最高 **R@20 58.8** 與 **MRR 37.1**。
- **超高吞吐批次建索引備選（`blink-multilingual-64M`）**：若業務重心在於海量文件快速寫入與秒級重建索引，**415 MiB RAM** 與 **26,735 chunks/s** 的 `blink-multilingual-64M`（R@20 57.3、MRR 33.2）則是無可取代的吞吐王者。
- **免持久化 FTS/BM25 表的兩階段替代方案（`Vector Recall -> RAM BM25 RRF`）**：若資料庫缺乏全文索引支援或希望卸除持久化 BM25 索引表，只需先以向量召回候選集，再於記憶體內即時進行 RAM BM25 RRF 重排，即可用近乎零的額外成本取回絕大多數的關鍵字精準度（詳見下方進階實測）。

---

## 番外實測：本機 bekko-a8m 對比 OpenAI text-embedding-3-small（個人有限純中文測試）

在決定採用本機輕量模型之前，許多團隊都會問一個現實問題：**如果把資料送去呼叫雲端 Embedding API（例如 `OpenAI text-embedding-3-small`），檢索品質會不會明顯海放本機模型？**

> **測試限制聲明：** **這只是個人有限純中文語料與查詢下的實測結果**，僅供低資源本機部署與雲端 API 的體感參考，不能直接外推為通用多語系基準。

| 方法 | R@10 | MRR | 單次查詢延遲 |
| :--- | :---: | :---: | :---: |
| 只用關鍵字（BM25） | 44.9 | 34.3 | — |
| 現行預設：雜湊 | 34.4 | 27.5 | `< 1 ms` |
| OpenAI text-embedding-3-small | 42.5 | 35.0 | 約 180 ms（呼叫 API） |
| **bekko-a8m（本機）** | **44.7** | **35.8** | **約 5–10 ms** |

<figure class="fig">
<img src="/images/lowres-bench/bench-local-vs-openai-zh.svg" alt="個人有限純中文測試下，BM25、現行預設雜湊、OpenAI text-embedding-3-small 與本機 bekko-a8m 的 R@10、MRR 與單次查詢延遲對比圖" width="960" height="360" loading="lazy" />
<figcaption>FIG 06 // 番外對比（這只是個人有限純中文語料與查詢下的實測結果，僅供低資源本機部署與雲端 API 的體感參考，不能直接外推為通用多語系基準）：本機 bekko-a8m 在 R@10（44.7）與 MRR（35.8）皆略高於 OpenAI text-embedding-3-small，且查詢延遲從約 180 ms 降至約 5–10 ms。</figcaption>
</figure>

在這組個人有限的純中文測試中，本機 8M 主動參數的 `bekko-a8m` 在前 10 名命中率（`44.7` vs `42.5`）與排序 MRR（`35.8` vs `35.0`）上都略勝呼叫遠端 API 的 `OpenAI text-embedding-3-small`，同時把單次查詢延遲從約 `180 ms` 壓低到約 `5–10 ms`，且完全不需把檔案內容送出本機。

---

## 進階實測：向量召回 + RAM BM25 重排（RRF）的 nDCG@10 表現與工程優點

如果系統受限於資料庫引擎、不想長期維護持久化 FTS/BM25 索引表，或希望減少寫入鎖與斷詞表遷移負擔，我們進一步以 **nDCG@10**（含 95% 信賴區間）評估了「**兩階段架構：純向量召回候選集 → 記憶體內即時 BM25 重排 / RRF**」的實際效果：

| 系統 | nDCG@10 | 與現行 BM25 表比較 | 與正式環境比較 |
| :--- | :---: | :---: | :---: |
| 現行 BM25 表 | 60.7 | — | −3.0 |
| BM25 + OpenAI 1536（正式環境） | **63.7** | +3.0 | — |
| `static-256` 純向量 | 45.3 | −15.4 | −18.4 |
| `static-256` → RAM BM25 重排 | 55.9 | −4.8 [−7.4, −2.2] | −7.8 |
| `a8m` 純向量 | 53.5 | −7.2 | −10.2 |
| `a8m` → RAM BM25 RRF | 59.2 | −1.4 [−4.5, +1.6] | −4.4 |
| `OpenAI 1536` 純向量 | 55.0 | −5.7 | −8.7 |
| `OpenAI 1536` → RAM BM25 RRF | 62.0 | +1.3 | −1.7 [−3.7, +0.4] |
| `OpenAI 512` → RAM BM25 RRF | 60.5 | −0.2 | −3.2 |

<figure class="fig">
<img src="/images/lowres-bench/bench-ndcg-ram-bm25-rerank.svg" alt="nDCG@10 實測對比圖：純向量召回對比 RAM BM25 重排／RRF 與現行 BM25 表及正式環境的差距與 95% 信賴區間" width="960" height="460" loading="lazy" />
<figcaption>FIG 07 // 向量召回結合記憶體內 BM25 重排（RAM BM25 RRF）的 nDCG@10 實測：static-256 暴升 +10.6（45.3 → 55.9）、a8m 升至 59.2（與現行 BM25 表差距僅 −1.4 [−4.5, +1.6]）、OpenAI 1536 升至 62.0（超越單用 BM25 表 +1.3，並逼近正式環境 −1.7 [−3.7, +0.4]）。</figcaption>
</figure>

### 200 題並排實測：沒有重排 vs BM25 重排 vs RRF（含 95% 信賴區間）

為了把「純 BM25 重排」與「RRF（向量 + BM25）」的差異拆開驗證，我們使用 **200 個真實查詢**進行並排實驗：第一階段先以向量檢索取前 **128 個候選**（「沒有重排」組則為純向量取前 **30** 筆），並以 **nDCG@10** 評估三種重排策略的表現：

| 第一階段向量 | 沒有重排（純向量） | BM25 重排 | RRF（向量 + BM25） | 重排比沒重排 | RRF 比沒重排 |
| :--- | :---: | :---: | :---: | :---: | :---: |
| `static-256` | 45.3 | **55.9** | 55.5 | +10.6 | +10.2 |
| `a8m`（正式環境） | 53.5 | 56.9 | **59.2** | +3.4 | +5.7 |
| `OpenAI 1536` | 55.0 | 58.7 | **62.0** | +3.7 | +7.0 |

進一步將這組 200 題實測與既有線上基準——**舊 BM25 大表（`60.7`）** 及 **舊正式環境 OpenAI + BM25 大表（`63.7`）**——對照，括號內為 **95% 信賴區間**（區間跨過 `0` 代表兩者差距落在統計雜訊範圍內）：

| 系統 | 比舊 BM25 大表（60.7） | 比舊正式環境 OpenAI + BM25 大表（63.7） |
| :--- | :---: | :---: |
| `a8m` 沒有重排 | −7.2 [−11.3, −3.1] | −10.2 [−13.7, −6.8] |
| `a8m` BM25 重排 | −3.7 [−6.6, −0.9] | −6.7 [−9.8, −3.6] |
| `a8m` RRF | **−1.4 [−4.5, +1.6]** | −4.4 [−7.0, −1.8] |
| `OpenAI` 沒有重排 | −5.7 [−9.8, −1.7] | −8.7 [−11.8, −5.4] |
| `OpenAI` BM25 重排 | **−1.9 [−4.5, +0.6]** | −4.9 [−7.6, −2.2] |
| `OpenAI` RRF | **+1.3 [−2.0, +4.5]** | **−1.7 [−3.7, +0.4]** |

<figure class="fig">
<img src="/images/lowres-bench/bench-rerank-vs-rrf-ci.svg" alt="200 題真實查詢（第一階段向量取前 128 候選）nDCG@10 並排對比圖：沒有重排、BM25 重排與 RRF（向量 + BM25）及其與舊 BM25 大表（60.7）、舊正式環境（63.7）的 95% 信賴區間" width="960" height="480" loading="lazy" />
<figcaption>FIG 08 // 200 題真實查詢並排實測（第一階段向量取前 128 個候選）：純 BM25 重排即可替 static-256 帶來 +10.6 暴升；而對語意能力更強的 a8m 與 OpenAI 1536，RRF（向量 + BM25）分別再比純 BM25 重排多贏出 +2.3（59.2 vs 56.9）與 +3.3（62.0 vs 58.7），使 a8m RRF 與舊 BM25 大表、OpenAI RRF 與舊正式環境的 95% 信賴區間雙雙跨過 0。</figcaption>
</figure>

#### BM25 RRF 與重排對嵌入向量的核心益處

1. **對弱語意／靜態向量（`static-256`）的精準度救援**：單靠 `static-256` 純向量只有 `45.3`；只要在記憶體內補上 `BM25 重排` 或 `RRF`，nDCG@10 立刻躍升 `+10.6` / `+10.2`（來到 `55.9` / `55.5`），迅速補回靜態向量最缺乏的精準字詞錨定能力。
2. **對強神經向量（`a8m`、`OpenAI 1536`），RRF 明顯優於純 BM25 重排**：若只用純 BM25 重排，會把第一階段辛辛苦苦算出的語意排序訊號直接丟棄，導致 `a8m` 與 `OpenAI 1536` 僅拿到 `56.9` 與 `58.7`；改用 **RRF（融合向量排名 + BM25 排名）** 後，分數分別再往上跳升至 `59.2`（比沒重排 `+5.7`）與 `62.0`（比沒重排 `+7.0`），同時保留語意泛化與關鍵字精準匹配的雙重優勢。
3. **統計顯著性驗證（95% 信賴區間跨過 `0`）**：`a8m RRF` 與舊 BM25 大表（`60.7`）的差距僅 `−1.4 [−4.5, +1.6]`，在統計上已落在雜訊範圍內打平；`OpenAI RRF` 更以 `+1.3 [−2.0, +4.5]` 微幅領先舊 BM25 大表，且與舊正式環境 `OpenAI + BM25 大表（63.7）` 的差距僅 `−1.7 [−3.7, +0.4]`（同樣跨過 `0`），證明「第一階段向量召回 128 筆 + 記憶體 RRF」幾乎能無痛取代需要長期維護的持久化 BM25 大表。

### 重排的優點：為什麼「向量召回 + RAM BM25 RRF」在工程上極具吸引力？

1. **大幅拉升純向量排序品質（+5.7 至 +10.6 nDCG@10）**：無論是輕量靜態模型 `static-256`（45.3 → 55.9，**+10.6**）、本機神經模型 `a8m`（53.5 → 59.2，**+5.7**），還是雲端 `OpenAI 1536`（55.0 → 62.0，**+7.0**），在記憶體內補上一層 BM25 重排或 RRF 後，都能即時補回純向量最弱的專有名詞、檔名、代碼與精準字詞錨定能力。
2. **統計上逼近甚至超越單獨維護的 BM25 表**：`a8m → RAM BM25 RRF` 達到 **59.2**，與現行 BM25 表（60.7）的差距僅 `−1.4`（95% CI `[−4.5, +1.6]` 跨過零點）；而 `OpenAI 1536 → RAM BM25 RRF` 更達到 **62.0**，直接超越單用現行 BM25 表（`+1.3`），且與「BM25 + OpenAI 1536 正式環境」（63.7）的差距僅 `−1.7`（95% CI `[−3.7, +0.4]` 同樣跨過零點）。
3. **免除持久化 BM25 索引表與同步負擔**：系統只需針對向量檢索回來的少量 Top-K 候選文件在 RAM 中即時算分重排，即可達成**零磁碟 BM25 索引佔用、無寫入鎖競爭、也無多帳號斷詞表重建與遷移痛點**，大幅簡化儲存架構。
4. **低維向量也能穩住表現**：即使將向量維度從 1536 壓縮至 `OpenAI 512`，搭配 `RAM BM25 RRF` 仍可維持 **60.5 nDCG@10**（與現行 BM25 表僅差 `−0.2`），在顯著節省向量儲存空間與記憶體頻寬的同時，依然守住生產級的檢索排序品質。

---

<p class="mfig-source-note"><strong>完整參考連結：</strong>前導架構指南 <a href="/zh-hant/blog/2026/12-low-resource-embeddings-2026/">2026 低資源主機嵌入模型實戰指南</a>；論文 <a href="https://arxiv.org/abs/2607.25180" target="_blank" rel="noopener noreferrer">Bekko Embedding: Parameter-Efficient Multilingual Retrieval with Ultra-Compact Encoders</a>；模型頁面 <a href="https://huggingface.co/hotchpotch/bekko-static-embedding-v1" target="_blank" rel="noopener noreferrer">hotchpotch/bekko-static-embedding-v1</a>、<a href="https://huggingface.co/hotchpotch/bekko-embedding-v1-a8m" target="_blank" rel="noopener noreferrer">hotchpotch/bekko-embedding-v1-a8m</a>、<a href="https://huggingface.co/minishlab/blink-multilingual-64M" target="_blank" rel="noopener noreferrer">minishlab/blink-multilingual-64M</a>、<a href="https://huggingface.co/minishlab/potion-multilingual-128M" target="_blank" rel="noopener noreferrer">minishlab/potion-multilingual-128M</a>、<a href="https://huggingface.co/intfloat/multilingual-e5-small" target="_blank" rel="noopener noreferrer">intfloat/multilingual-e5-small</a>。</p>
