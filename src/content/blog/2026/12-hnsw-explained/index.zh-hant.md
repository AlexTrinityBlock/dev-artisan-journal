---
title: "Hierarchical Navigable Small World (HNSW) 一看就懂：為什麼 AI 能在上億筆資料裡毫秒找到最像的那一個？"
description: "用高鐵轉乘與六度分隔的直覺，一次搞懂向量搜尋之王 HNSW 的分層跳表結構、啟發式選邊（Heuristic）、M / efConstruction / ef 三大參數，以及 arXiv:1603.09320 實測數據。"
pubDate: 2026-12-07T14:46:19+01:00
category: "AI Research"
tags: ["HNSW", "Vector Search", "ANN", "hnswlib", "RAG", "Algorithms"]
keywords: ["HNSW", "向量檢索", "Vector Search", "近似最近鄰搜尋", "hnswlib", "向量資料庫", "RAG 架構", "嵌入檢索", "AI 工程師", "搜尋基礎設施"]
featured: false
author: "Alex Trinity"
readTime: "10 min read"
cardImage: "./cover.webp"
cardImageAlt: "HNSW 分層可導航小世界圖解封面，包含論文 Figure 1 分層搜尋示意圖"
---

想像一下：你的手機相簿或企業知識庫裡存了 **1 億張照片**（或是 1 億段 RAG 文件向量）。當使用者輸入一句「夕陽下在海邊奔跑的黃金獵犬」，AI 必須在 **1 毫秒** 內，從這 1 億個高維向量裡找出最像的那幾筆。

如果用最直覺的暴力法（Brute-Force）一筆一筆算距離，每次查詢都要對 1 億個 768 維或 1536 維的浮點數陣列做內積或歐氏距離計算，就算用上多核心 CPU，單次查詢往往也得花上幾百毫秒甚至數秒——在真實的搜尋引擎與 AI 應用裡完全不可行。這正是 **近似最近鄰搜尋（Approximate Nearest Neighbor, ANN）** 誕生的原因：只要願意犧牲極微小的精準度（例如從 100% 降到 98%～99%），換來的卻是 **數百到數千倍的搜尋速度**。而在眾多 ANN 演算法中，由 Yury A. Malkov 與 Dmitry A. Yashunin 在 2016 年提出的 **HNSW（Hierarchical Navigable Small World）**，至今依然是向量資料庫與推薦系統的預設首選。

<p class="mfig-source-note"><strong>原始文獻與開源實作：</strong> <a href="https://arxiv.org/abs/1603.09320" target="_blank" rel="noopener noreferrer">Efficient and robust approximate nearest neighbor search using Hierarchical Navigable Small World graphs</a>（Yury A. Malkov &amp; Dmitry A. Yashunin, arXiv:1603.09320 · <a href="https://arxiv.org/pdf/1603.09320" target="_blank" rel="noopener noreferrer">PDF 原文</a>）· <a href="https://github.com/nmslib/hnswlib" target="_blank" rel="noopener noreferrer">nmslib/hnswlib</a>（官方 C++ / Python 實作）· <a href="https://milvus.io/docs/zh/hnsw.md" target="_blank" rel="noopener noreferrer">Milvus 官方 HNSW 索引文件</a></p>

## 先把名字拆開來看：四個字講完 HNSW 的核心直覺

「Hierarchical Navigable Small World」聽起來像某種艱深的物理學名詞，但把它拆成四個單字，其實每個概念都跟我們的日常生活一模一樣：

1. **Graph（圖）：把資料點當成車站**
   不要再把 1 億筆資料當成一張長長的清單，而是把它們想成地圖上的 1 億個車站。每筆向量是一個節點，彼此相似的資料之間就連一條線（邊）。找相似資料，就變成「在地圖上找路」。

2. **Small World（小世界）：六度分隔理論**
   社會學有個經典的「六度分隔」概念：地球上任意兩個陌生人，平均只要透過六層朋友關係就能認識。原因在於我們除了身邊的鄰居之外，偶爾也會有幾個住在不同城市、不同國家的朋友。在圖結構裡，只要有少數幾條這種「跨區長途連線」，整張圖的任意兩點之間就能在極少步數內抵達。

3. **Navigable（可導航）：不用看整張地圖也能走到終點**
   就算人脈網只有六度分隔，如果沒有導航線索，你還是不知道該問哪位朋友。**可導航（Navigable）** 的意思是：你不需要看整張地圖，只要站在目前這個節點，看看相連的幾個鄰居誰「離目標更近」，就往那邊跨一步（**貪婪搜尋，Greedy Search**），一步步逼近終點。

4. **Hierarchical（分層）：高鐵 → 區間車 → 巷弄步行**
   如果只有一張密密麻麻的單層地圖，剛開始搜尋時還是很容易卡在局部小圈圈，或是得走很多步才能跨過整個城市。HNSW 的天才之處，就是把一維資料結構裡的 **Skip List（跳表）** 概念推廣到高維空間：建立多層地圖。最上層只有少數幾個「高鐵站」，站與站之間跨距極大；中間層是「區間車」，站點變多、涵蓋更細；最底層（Layer 0）則是包含所有資料點的「巷弄街道圖」。

<figure class="mfig-frame"><img src="/images/hnsw-explained/svg01-express-local-analogy.svg" alt="HNSW 分層搜尋直覺圖解：從高層快線跳躍到第 0 層局部精細搜尋" width="960" height="520" loading="eager" /><figcaption>FIG 01 // 高鐵轉乘類比：先在高層稀疏網路大步跨區（Layer 2 → Layer 1），卡住時降層切換成精密地圖，最後在第 0 層完成精準定位。</figcaption></figure>

## 搜尋怎麼運作？從高空俯衝到巷弄的「縮放導航」

當一個新的查詢向量 $q$（例如使用者剛輸入的搜尋句子）送進 HNSW 索引時，搜尋流程就像搭高鐵轉乘進市區：

1. **從最頂層的入口點（Entry Point）出發**：系統記錄一個固定的頂層入口節點，從這裡開始計算它與查詢點 $q$ 的距離。
2. **在當前層級執行貪婪搜尋**：檢查目前節點的所有鄰居，如果有任何鄰居比目前節點更接近 $q$，就立刻跳過去。重複這個動作，直到四周鄰居沒有任何一個比自己更近為止——這代表你在這一層已經抵達「局部極小值（Local Minimum）」。
3. **卡住了就往下掉一層（Zoom In）**：把剛才在上一層找到的最近節點，直接當成下一層的出發起點。因為下一層的站點更密、連線更細，你又能繼續往更接近 $q$ 的方向前進。
4. **抵達 Layer 0 後展開候選清單搜尋**：一路降到最底層（Layer 0）後，演算法不再只保留單一「目前最佳點」，而是維護一個長度為 `ef` 的動態候選優先佇列（Priority Queue），把周遭最有潛力的節點都納進來探索，最後從中挑出距離最近的 $k$ 筆結果回傳。

<figure class="mfig-frame"><img src="/images/hnsw-explained/fig01-hnsw-layers.avif" alt="Malkov & Yashunin 論文 Figure 1：HNSW 多層搜尋路徑示意" width="367" height="374" loading="lazy" /><figcaption>FIG 02 // 論文原圖（Figure 1）：搜尋從最上層的紅色起點出發，沿紅色箭頭貪婪逼近綠色查詢點，每到局部極小值就垂直降往下一層（圖源：arXiv:1603.09320）。</figcaption></figure>

因為高層節點極少、每一跳的跨距又大，這種從粗到細的分層搜尋，讓整體搜尋的時間複雜度落在近似 $O(\log N)$ 的對數等級——這也是為什麼資料量從 100 萬暴增到 1 億筆時，查詢時間卻只增加一點點的原因。

## 這張多層地圖是怎麼建出來的？還有「孤島陷阱」怎麼解？

理解了怎麼「找路」，接下來自然會問：這張多層地圖當初是怎麼「蓋起來」的？

### 1. 指數衰減的樓層分配（Exponentially Decaying Level）

每當有一筆新資料插入 HNSW，系統會先用一個隨機公式決定它「最高可以住到第幾層」：

$$l = \lfloor -\ln(\text{uniform}(0, 1)) \cdot m_L \rfloor \quad \text{其中 } m_L = \frac{1}{\ln(M)}$$

你不需要背這個公式，只要記住它的直覺效果：它就像抽籤蓋高樓，**絕大多數的點只會待在最底層（Layer 0）**；大約只有 $1/M$ 的點能爬上 Layer 1；大約 $1/M^2$ 的點能爬上 Layer 2，越往上越稀疏。一旦決定了這個點最高出現在第 $l$ 層，它就會同時存在於第 $0, 1, \dots, l$ 層中。

### 2. 為什麼「只連最近鄰居」會失敗？啟發式選邊（Heuristic）的巧思

在把新節點連上圖的時候，最直覺的做法是執行論文裡的 `SELECT-NEIGHBORS-SIMPLE`：找出距離新節點最近的 $M$ 個鄰居，全部連起來就對了。

但這在真實世界會遇到一個致命陷阱：**資料通常是聚落（Cluster）分布的**。

假設圖上有一區全是「貓的照片（Cluster 1）」，另一區全是「狗的照片（Cluster 2）」，兩群之間隔了一段距離。如果一隻長得有點像狗的貓（位於 Cluster 1 邊界的新節點）插進來，四周已經擠滿了 20 隻貓，只連「最近的 $M$ 個鄰居」會讓它把所有連線名額都拿去連身邊的貓，完全不連對面的狗（Cluster 2）。結果就是 Cluster 1 變成一座封閉的「孤島」，當搜尋需要跨過聚落邊界時，圖就會斷在半路、找不到正確目標。

為了解決這個問題，HNSW 採用了 **啟發式選邊（`SELECT-NEIGHBORS-HEURISTIC`）**：檢查候選鄰居 $e$ 時，不只是看「$e$ 離新節點有多近」，還會檢查「$e$ 離我**已經選中的鄰居們**是不是太近了」。如果 $e$ 已經跟現有鄰居擠在同一個方向，演算法會刻意跳過它，把珍貴的連線名額留給不同方向、甚至跨越空隙連向另一個聚落的節點（例如圖中連向 Cluster 2 節點 $e_2$ 的橋樑）。

<figure class="mfig-frame"><img src="/images/hnsw-explained/fig02-neighbor-heuristic.avif" alt="Malkov & Yashunin 論文 Figure 2：啟發式選邊跨聚落連線示意" width="382" height="380" loading="lazy" /><figcaption>FIG 03 // 論文原圖（Figure 2）：新插入節點位於 Cluster 1 邊界，若只連最近鄰居會形成孤島；啟發式演算法刻意保留連向 Cluster 2 節點 <em>e</em><sub>2</sub> 的跨區橋樑（圖源：arXiv:1603.09320）。</figcaption></figure>

這個小小的選邊規則，就是 HNSW 在複雜、不均勻的高維資料上，召回率（Recall）依然遠勝傳統單層圖演算法的關鍵原因。

## 工程師必懂的三個核心參數：`M`、`efConstruction`、`ef`

在實務上使用 `hnswlib` 或各種向量資料庫（Qdrant、Milvus、pgvector 等）時，你幾乎一定會遇到這三個調整旋鈕：

<figure class="mfig-frame"><img src="/images/hnsw-explained/fig05-milvus-hnsw.avif" alt="Milvus 官方 HNSW 圖解：展示 Layer 2 到 Layer 0 的入口點、局部極小值、M=5 邊數上限與第 0 層 ef 搜尋廣度" width="1080" height="716" loading="lazy" /><figcaption>FIG 04 // Milvus 官方 HNSW 圖解：直觀呈現頂層 Entry point 貪婪前進至 Local minimum、逐層降落，以及 <em>M</em>（單節點最大連邊數）與 <em>ef</em>（第 0 層搜尋廣度圓圈）的幾何意義（圖源：<a href="https://milvus.io/docs/zh/hnsw.md" target="_blank" rel="noopener noreferrer">Milvus HNSW 文件</a>）。</figcaption></figure>

| 參數名稱 | 白話意義 | `hnswlib` 常見設定 | Milvus 預設值與推薦範圍 | 調大之後的影響 |
| --- | --- | --- | --- | --- |
| `M` | 每個節點最多保留幾條雙向連線（Layer 0 上限為 `2 * M`） | 預設 `16`；常見範圍 `12–48` | 允許 `[2, 2048]`；預設 `30`；推薦 `[5, 100]` | 高維資料與高召回需求更準，但每個節點約額外增加 `M * 8–10` bytes 圖結構記憶體，建圖也更慢 |
| `efConstruction` / `ef_construction` | **建圖階段**的候選搜尋寬度（圖蓋得有多仔細） | 預設 `200` | 允許 `[1, int_max]`；預設 `360`；推薦 `[50, 500]` | 索引品質更好、召回率更高，建置時間變長，但**不影響**查詢時佔用的記憶體大小 |
| `ef` | **查詢階段**僅作用於 **Layer 0** 的候選搜尋廣度（可於查詢時動態調整、無須重建索引） | 查詢時動態指定（須 ≥ `k`） | 允許 `[1, int_max]`；預設 `max(limit, 16)`（kNN）／`512`（範圍搜尋）；推薦 `[K, 10K]` | 搜尋時在 Layer 0 多看幾條岔路，召回率提升、查詢延遲增加；可依每次請求靈活調整 |

用官方的 `hnswlib` Python 套件，只要短短幾行就能建立並查詢一個 HNSW 索引：

```python
import hnswlib
import numpy as np

dim, num_elements = 128, 10000
data = np.float32(np.random.random((num_elements, dim)))

index = hnswlib.Index(space="l2", dim=dim)
index.init_index(max_elements=num_elements, ef_construction=200, M=16)
index.add_items(data)

index.set_ef(50)  # 查詢時的候選佇列大小，須大於等於 k
labels, distances = index.knn_query(data[:1], k=5)
```

若使用生產級向量資料庫（以 **Milvus / `pymilvus`** 的 `MilvusClient` 為例），建立索引時透過 `prepare_index_params()` 設定 `M` 與 `efConstruction`，查詢時再動態傳入 `ef`：

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="http://localhost:19530")
index_params = client.prepare_index_params()
index_params.add_index(
    field_name="vector",
    index_type="HNSW",
    metric_type="L2",
    params={"M": 30, "efConstruction": 360},
)
client.create_index(collection_name="my_collection", index_params=index_params)

res = client.search(
    collection_name="my_collection",
    data=[query_vector],
    limit=5,
    search_params={"params": {"ef": 10}},
)
```

> **Milvus 實務調校技巧：** 由於 `ef` 只在查詢時作用於 Layer 0，你不需要重建整個索引，就能透過將 HNSW 搜尋結果與精確暴力搜尋（`FLAT` 索引）的召回率進行對比，並連續掃描測試多組 `ef` 數值，快速找出兼顧延遲與召回率的最佳平衡點。

## 論文實測數據與現實世界的取捨

HNSW 之所以能成為向量搜尋的事實標準，不只是因為理論漂亮，更因為它在基準測試（Benchmarks）上的壓倒性表現。

在原論文對 SIFT 1M（100 萬筆 128 維影像特徵向量）與 GloVe 1.2M（120 萬筆詞向量）的測試中，HNSW 在 **95% 以上高召回率** 區間的每秒查詢次數（QPS），把當時主流的樹狀結構（KD-Tree / Annoy）、雜湊法（LSH）與單層圖（NSW）遠遠甩在後頭，單次查詢輕鬆壓進亞毫秒（sub-millisecond）等級。

<figure class="mfig-frame"><img src="/images/hnsw-explained/fig03-recall-benchmarks.avif" alt="Malkov & Yashunin 論文 Figure 13：SIFT 1M 與 GloVe 1.2M 召回率與查詢效能對比" width="973" height="542" loading="lazy" /><figcaption>FIG 05 // 論文實測（Figure 13）：在 SIFT 1M 與 GloVe 1.2M 資料集上，HNSW 在高召回率（0.9–0.99）區間的每秒查詢吞吐量大幅領先其他 ANN 演算法（圖源：arXiv:1603.09320）。</figcaption></figure>

更驚人的是超大規模下的表現。在論文針對 **2 億筆 SIFT 向量（200M SIFT）** 的測試中，作者將純記憶體 HNSW 與 Faiss 著名的量化壓縮方案（PQ / IVFPQ）正面對決：

* **建置速度**：HNSW 僅花 **42 分鐘** 就完成 2 億筆資料建索引，而當時對比的 Faiss 方案需要 **5.6 小時**。
* **擴展曲線**：從 1,000 萬筆成長到 2 億筆，HNSW 的查詢延遲呈現平滑的對數成長（$O(\log N)$）。
* **記憶體代價**：這也是 HNSW 最大的取捨——在 200M SIFT 測試中，HNSW 消耗了約 **64 GB RAM**，而經過乘積量化（Product Quantization）壓縮的 Faiss PQ 僅需 **23.5–30 GB RAM**。

<figure class="mfig-frame"><img src="/images/hnsw-explained/fig04-faiss-200m-scaling.avif" alt="Malkov & Yashunin 論文 Figure 15：2 億筆 SIFT 向量上 HNSW 與 Faiss 的查詢效能擴展曲線" width="456" height="368" loading="lazy" /><figcaption>FIG 06 // 論文實測（Figure 15）：在 2 億筆 SIFT 向量規模下，HNSW 展現平滑的對數級擴展曲線，建置時間僅 42 分鐘，但需要約 64 GB RAM（圖源：arXiv:1603.09320）。</figcaption></figure>

### 在系統架構裡導入 HNSW 前，要知道的三件事

1. **全記憶體架構（Memory-bound）**：HNSW 需要把圖結構與原始向量（或量化後的向量）放進 RAM 才能發揮極致速度。如果你的資料量達到數十億筆且預算有限，現代向量資料庫通常會搭配 **Scalar Quantization（SQ8）**、**Binary Quantization** 或 **DiskANN** 等混合方案來壓低記憶體成本。
2. **刪除資料並不是真的「拔掉節點」**：在高度互連的圖裡直接刪除節點很容易破壞連通性，因此 `hnswlib` 採用的是 **軟刪除（`mark_deleted`）**——先把節點標記為不可見，搜尋時跳過它；等到有新資料寫入時，再透過 `replace_deleted=True` 回收該位置重新連線。
3. **為什麼幾乎所有向量資料庫都內建 HNSW？** 從專職向量庫 **Qdrant、Milvus、Weaviate**，到 PostgreSQL 的 **pgvector** 與 Meta 的 **Faiss**，HNSW 幾乎無所不在。原因很簡單：它不需要像聚類索引（IVF）那樣事先做全量訓練（Training），支援動態增量寫入（Streaming Inserts），而且開箱即用就能在極高召回率與亞毫秒延遲之間取得最佳平衡。

下次當你的 RAG 系統或 AI 搜尋框在瞬間吐出最精準的參考段落時，不妨想一下背後那座看不見的多層小世界：先搭高鐵跨過半張地圖，再轉區間車逼近社區，最後靠著跨聚落的橋樑線索，在幾毫秒內走到你要找的那一戶人家門口。

<p class="mfig-source-note"><strong>參考文獻與延伸閱讀：</strong> <a href="https://arxiv.org/abs/1603.09320" target="_blank" rel="noopener noreferrer">Efficient and robust approximate nearest neighbor search using Hierarchical Navigable Small World graphs</a>（arXiv:1603.09320 · <a href="https://arxiv.org/pdf/1603.09320" target="_blank" rel="noopener noreferrer">PDF 原文</a>）· <a href="https://github.com/nmslib/hnswlib" target="_blank" rel="noopener noreferrer">nmslib/hnswlib GitHub Repository</a> · <a href="https://github.com/nmslib/hnswlib/blob/master/ALGO_PARAMS.md" target="_blank" rel="noopener noreferrer">hnswlib ALGO_PARAMS.md 官方參數調校指南</a> · <a href="https://milvus.io/docs/zh/hnsw.md" target="_blank" rel="noopener noreferrer">Milvus HNSW 文件（中文）</a> · <a href="https://milvus.io/docs/hnsw.md" target="_blank" rel="noopener noreferrer">Milvus HNSW Docs (EN)</a></p>
