---
title: "為何「向量召回 + RAM BM25 RRF 重排」能取代持久化 FTS 表？200 題 nDCG@10 與信賴區間實證"
description: "以 200 題真實查詢的 nDCG@10 與 95% 信賴區間實測，解析兩階段「第一階段向量召回 Top-128 → 記憶體內即時 BM25 重排 / RRF」如何替靜態與神經嵌入帶來 +5.7 至 +10.6 增益、在 1/3 向量維度下守住排序品質，並在統計上打平持久化 BM25 大表與正式環境。"
pubDate: 2026-12-06T14:04:38+01:00
category: "AI"
tags: ["BM25", "RRF", "Reranking", "Hybrid Search", "Information Retrieval", "Embeddings", "RAG"]
keywords: ["混合搜尋架構", "BM25 重排", "RRF 倒數排名融合", "兩階段向量召回", "nDCG@10 基準測試", "記憶體內 BM25", "RAG 檢索管線", "資訊檢索系統", "AI 工程師", "搜尋排序演算法"]
featured: false
author: "Alex.Hsiao"
readTime: "8 min read"
cardImage: ./cover.webp
cardImageAlt: "兩階段向量召回（Top-128）結合記憶體內 RAM BM25 + RRF 文章封面，展示 static-256 提升 +10.6 nDCG@10、OpenAI RRF 62.0 與零持久化 BM25 索引表"
---

在多數生產環境的 RAG（Retrieval-Augmented Generation）與個人知識庫檢索系統中，「混合檢索（Hybrid Search）」幾乎被視為標準配備：一邊維護向量索引，一邊在資料庫裡維護一張持久化的全文檢索（FTS / BM25）倒排索引表，最後透過 RRF（Reciprocal Rank Fusion）合併結果。然而在**多帳號（Multi-Tenant）或嵌入式本地 RAG** 場景下，那張落地磁碟的持久化 BM25 索引表往往是維運與效能的最大痛點。這篇技術實證以 **200 題真實查詢** 的 **nDCG@10** 與 **95% 信賴區間（Confidence Interval）** 數據，驗證「**第一階段向量召回 Top-128 → 第二階段記憶體內即時 RAM BM25 重排 / RRF**」如何在**完全零持久化 FTS 表**的前提下，替靜態與神經嵌入模型帶來 `+5.7` 至 `+10.6` 的大幅增益，並在統計上打平甚至追平既有正式環境架構。

<p class="mfig-source-note"><strong>延伸閱讀與核心文獻來源：</strong>前導基準 <a href="/zh-hant/blog/2026/12-low-resource-embeddings-benchmark/">521 題低資源嵌入模型實測基準</a> 與 <a href="/zh-hant/blog/2026/12-low-resource-embeddings-2026/">2026 低資源主機嵌入模型實戰指南</a>；論文 <a href="https://arxiv.org/abs/2607.25180" target="_blank" rel="noopener noreferrer">Bekko Embedding: Parameter-Efficient Multilingual Retrieval with Ultra-Compact Encoders</a>；實測模型 <a href="https://huggingface.co/hotchpotch/bekko-embedding-v1-a8m" target="_blank" rel="noopener noreferrer">hotchpotch/bekko-embedding-v1-a8m</a> 與 <a href="https://huggingface.co/hotchpotch/bekko-static-embedding-v1" target="_blank" rel="noopener noreferrer">hotchpotch/bekko-static-embedding-v1</a>。</p>

---

## 為何持久化 BM25 表是多帳號與嵌入式 RAG 的痛點？

傳統混合檢索之所以令人頭痛，並非 BM25 演算法本身複雜，而是「**將倒排索引持久化在磁碟上**」所衍生的系統耦合代價：

1. **磁碟倒排索引膨脹（On-Disk Inverted Index Bloat）**：SQLite FTS5 或各類搜尋引擎的倒排索引，通常會為每個文件切出大量詞元（Tokens）並記錄詞頻與位置偏移量。當語料以對話紀錄、程式碼片段或細碎筆記為主時，FTS 表的磁碟佔用往往會膨脹到原始文本的數倍，大幅拖慢備份、快照與容器搬遷速度。
2. **寫入鎖競爭（Write-Lock Contention）**：在嵌入式資料庫（如 SQLite）或單節點儲存引擎中，每次新增、修改或刪除文件都必須執行「向量索引 + 磁碟 FTS 表」的**雙寫（Dual-Write）**。一旦高併發背景同步任務與線上查詢同時發生，FTS 倒排索引的合併（Merge / Vacuum）極易觸發寫入鎖阻塞，直接拉高 p95 延遲。
3. **多租戶斷詞表遷移與雙寫同步負擔**：不同語系或不同租戶可能需要調整斷詞器（Tokenizer，例如切換 Jieba、Sudachi、ICU 或自訂停用詞）。只要調整斷詞規則，就必須對所有租戶的持久化 FTS 表執行全量重建（Re-index）；若雙寫過程中發生部分失敗，還會出現「向量找得到、FTS 找不到」的狀態漂移問題。

### 解法：兩階段 `Vector Recall (Top-128) → RAM BM25 RRF`

既然持久化 FTS 表的維護成本這麼高，我們不妨換個思路：**我們真的需要對全庫十萬筆文件維護磁碟倒排索引嗎？還是只需要在查詢當下，對高潛力候選集即時算一次詞彙匹配？**

在「向量召回 + 記憶體內 RAM BM25 RRF」兩階段架構中：

- **寫入路徑徹底簡化（Single Write）**：文件寫入時**只寫入向量索引**，完全移除磁碟 FTS 表與雙寫同步邏輯（零磁碟 FTS 膨脹、零寫入鎖競爭）。
- **第一階段（Stage 1：向量召回 Top-128）**：查詢進來時，先透過稠密向量（Dense ANN）快速撈出前 **128 筆** 語意候選文件（Top-128 Candidates）。
- **第二階段（Stage 2：即時記憶體內 BM25 + RRF）**：僅針對這 128 筆候選文件的文本內容，在記憶體中即時建構短生命週期（Ephemeral）的 BM25 計分器，算出字詞重疊排名後，再與第一階段的向量排名透過 **RRF** 融合，輸出最終的 **Top-10** 結果。

由於只對 128 筆短文本計算 BM25，斷詞與 IDF 統計都在毫秒級內於記憶體完成，且隨時可依照查詢語系或租戶設定動態抽換斷詞器，完全無須遷移任何磁碟資料表。

<figure class="fig">
<img src="/images/ram-bm25-rerank/fig01-two-stage-ram-bm25-arch.svg" alt="傳統持久化 BM25 混合架構與兩階段向量召回結合記憶體內 RAM BM25 RRF 架構對比圖" width="960" height="420" loading="lazy" />
<figcaption>FIG 01 // 架構對比：傳統混合檢索必須雙寫向量索引與磁碟 FTS/BM25 表並面臨寫入鎖與索引膨脹；兩階段「向量召回 Top-128 → 即時 RAM BM25 + RRF」完全卸除持久化 FTS 表，達成零磁碟膨脹與零雙寫同步負擔。</figcaption>
</figure>

---

## 完整 nDCG@10 基準測試（9 組系統對照）

為了驗證「只靠第一階段向量召回 Top-128，再於記憶體內用 BM25 重排」究竟能救回多少排序品質，我們在 **200 題真實查詢** 上對照了 **9 組系統配置**，並以 **nDCG@10**（Normalized Discounted Cumulative Gain @ 10，越接近 100 代表越相關的文件越靠前）作為核心評測指標，同時以現行**持久化 BM25 大表（`60.7`）** 與**正式環境混合檢索 `BM25 + OpenAI 1536`（`63.7`）** 作為兩條基準線。

| 系統 / 檢索方案 | 向量維度 | 重排 / 融合方式 | nDCG@10 | 相對純向量增益 | 對比 BM25 大表 (60.7) | 對比正式環境 (63.7) |
| :--- | :---: | :--- | :---: | :---: | :---: | :---: |
| `BM25 + OpenAI 1536 (Prod)` | 1536 | 持久化 BM25 + 向量 RRF | **63.7** | — | `+3.0` | `0.0` (基準) |
| 現行持久化 `BM25` 大表 | — | 純磁碟 FTS5 倒排索引 | **60.7** | — | `0.0` (基準) | `-3.0` |
| `static-256`（純向量） | 256 | 無重排（Top-30） | 45.3 | — | `-15.4` | `-18.4` |
| `static-256 → RAM BM25 Rerank` | 256 | 記憶體內 BM25 純重排（Top-128） | **55.9** | **`+10.6`** | `-4.8 [-7.4, -2.2]` | — |
| `a8m`（純向量） | 384 | 無重排（Top-30） | 53.5 | — | `-7.2` | `-10.2` |
| `a8m → RAM BM25 RRF` | 384 | 記憶體內 BM25 + RRF（Top-128） | **59.2** | **`+5.7`** | `-1.4 [-4.5, +1.6]` | `-4.4 [-7.0, -1.8]` |
| `OpenAI 1536`（純向量） | 1536 | 無重排（Top-30） | 55.0 | — | `-5.7` | `-8.7` |
| `OpenAI 1536 → RAM BM25 RRF` | 1536 | 記憶體內 BM25 + RRF（Top-128） | **62.0** | **`+7.0`** | **`+1.3 [-2.0, +4.5]`** | **`-1.7 [-3.7, +0.4]`** |
| `OpenAI 512 → RAM BM25 RRF` | 512 | 記憶體內 BM25 + RRF（Top-128） | **60.5** | — | **`-0.2`** | `-3.2` |

<figure class="fig">
<img src="/images/ram-bm25-rerank/fig02-ndcg-ram-bm25-rerank.svg" alt="9 組檢索系統在 200 題查詢下的 nDCG@10 基準長條圖與基準線對照" width="960" height="460" loading="lazy" />
<figcaption>FIG 02 // 完整 9 組系統 nDCG@10 對照圖：加入記憶體內 RAM BM25 重排或 RRF 後，static-256 躍升 +10.6 分至 55.9，a8m 提升 +5.7 分至 59.2，OpenAI 1536 提升 +7.0 分至 62.0（正式超越持久化 BM25 大表的 60.7）；而維度縮減至 1/3 的 OpenAI 512 亦守住 60.5 分。</figcaption>
</figure>

這張總表傳遞出一個極為明確的訊號：**所有純向量檢索模型在沒有字詞重排的情況下，面對真實查詢都會明顯落後給傳統 BM25 大表**（`static-256` 落後 `15.4` 分、`a8m` 落後 `7.2` 分、`OpenAI 1536` 落後 `5.7` 分）。然而只要在第一階段召回 Top-128 候選後補上一層完全不落地的 RAM BM25 重排或 RRF，所有模型的排序品質立刻大幅彈升。

---

## 200 題並排實測：沒有重排 vs. BM25 重排 vs. RRF（95% 信賴區間）

為了進一步釐清在第二階段究竟該「直接用 BM25 分數覆蓋原排序（**BM25 Rerank**）」，還是「把第一階段向量名次與第二階段 BM25 名次透過 **RRF** 融合」，我們針對 `static-256`、`a8m`（`bekko-embedding-v1-a8m`）與 `OpenAI 1536` 三個不同層級的向量模型，進行了 200 題並排實測與 95% 信賴區間檢定。

### 三種第二階段策略之 nDCG@10 並排比較

| 第一階段向量模型 | 無重排（Top-30） | 純 BM25 重排（Top-128） | BM25 + RRF 融合（Top-128） | RRF 相對純重排差異 |
| :--- | :---: | :---: | :---: | :---: |
| `static-256`（靜態查表） | `45.3` | **`55.9`** (`+10.6`) | `55.5` (`+10.2`) | `-0.4` |
| `a8m`（輕量神經編碼器） | `53.5` | `56.9` (`+3.4`) | **`59.2`** (`+5.7`) | **`+2.3`** |
| `OpenAI 1536`（大型雲端嵌入） | `55.0` | `58.7` (`+3.7`) | **`62.0`** (`+7.0`) | **`+3.3`** |

### 95% 信賴區間差值對照（vs. 現行 BM25 大表 60.7 與正式環境 63.7）

| 模型與重排策略 | Delta vs. BM25 大表 (`60.7`) [95% CI] | 是否跨過 0（統計打平） | Delta vs. 正式環境 (`63.7`) [95% CI] | 是否跨過 0（統計打平） |
| :--- | :---: | :---: | :---: | :---: |
| `a8m` 無重排 | `-7.2 [-11.3, -3.1]` | 否（顯著落後） | `-10.2 [-13.7, -6.8]` | 否（顯著落後） |
| `a8m` 純 BM25 重排 | `-3.7 [-6.6, -0.9]` | 否（顯著落後） | `-6.7 [-9.8, -3.6]` | 否（顯著落後） |
| `a8m` **BM25 + RRF** | **`-1.4 [-4.5, +1.6]`** | **是（統計打平）** | `-4.4 [-7.0, -1.8]` | 否 |
| `OpenAI 1536` 無重排 | `-5.7 [-9.8, -1.7]` | 否（顯著落後） | `-8.7 [-11.8, -5.4]` | 否（顯著落後） |
| `OpenAI 1536` 純 BM25 重排 | **`-1.9 [-4.5, +0.6]`** | **是（統計打平）** | `-4.9 [-7.6, -2.2]` | 否 |
| `OpenAI 1536` **BM25 + RRF** | **`+1.3 [-2.0, +4.5]`** | **是（超越且打平）** | **`-1.7 [-3.7, +0.4]`** | **是（統計打平）** |

<figure class="fig">
<img src="/images/ram-bm25-rerank/fig03-rerank-vs-rrf-ci.svg" alt="200 題並排實測圖：左側比較無重排、BM25 重排與 RRF 的 nDCG@10，右側展示相對於 BM25 大表與正式環境的 95% 信賴區間森林圖" width="960" height="480" loading="lazy" />
<figcaption>FIG 03 // 200 題並排實測與 95% 信賴區間森林圖：在神經嵌入模型（a8m、OpenAI 1536）上，RRF 明顯優於純 BM25 重排；OpenAI 1536 + RAM BM25 RRF 相較於持久化 BM25 大表（+1.3 [-2.0, +4.5]）與正式環境（-1.7 [-3.7, +0.4]）的信賴區間皆跨過 0，代表在統計上達成實質打平。</figcaption>
</figure>

---

## 深度拆解：為何 RRF 勝過純 BM25 重排，且能節省 3 倍儲存空間？

從圖表與數據中，我們可以拆解出四個對架構選型極具價值的工程洞察：

### 1. 靜態模型的字詞精準補救：`static-256` 暴增 `+10.6`

`bekko-static-embedding-v1`（`static-256`）這類零主動參數靜態查表模型，雖然吞吐極快、記憶體極低，但因為沒有注意力機制，對「精確專有名詞、函式名稱、錯誤代碼、縮寫」的區辨力較弱，純向量表現僅 `45.3`。一旦加入 RAM BM25 重排，BM25 立刻把這 128 筆候選中具備精確字面命中的文件拉回前排，nDCG@10 直接跳升 **`+10.6`** 至 **`55.9`**。這也說明了**為何靜態模型幾乎總是應該搭配一層記憶體內詞彙重排**：在這個組合下，甚至直接採用純 BM25 重排（`55.9`）就已經與 RRF（`55.5`）不相上下。

### 2. 為何神經嵌入上 RRF 比純 BM25 重排多贏 `+2.3` 至 `+3.3`？

當第一階段換成具備上下文語意理解的神經編碼器時，情勢出現明顯反轉：
- 在輕量編碼器 `a8m` 上，RRF（`59.2`）比純 BM25 重排（`56.9`）高出 **`+2.3`** 分；
- 在大型雲端模型 `OpenAI 1536` 上，RRF（`62.0`）比純 BM25 重排（`58.7`）高出 **`+3.3`** 分。

原因在於**「純 BM25 重排」會無條件丟棄第一階段的語意排序訊號**。只要某筆候選文件因為同義詞或跨語系表達而與查詢語意高度吻合，但字面重疊較少，純 BM25 重排就會把它踢出 Top-10；相反地，RRF 採用倒數排名融合公式：

```text
RRF_score(d) = 1 / (k + rank_vector(d)) + 1 / (k + rank_bm25(d))
```

當 `k = 60`（標準常數）時，RRF 既能讓同時具備語意相似與字詞命中的文件穩居榜首，也能替「向量排名極高（例如前 3 名）但字面剛好沒對到」的同義詞文件保留合理的分數下限，完整保留神經嵌入的語意紅利。

### 3. 95% 信賴區間跨過 `0` 的統計意義

在 200 題樣本數下，單看平均分數容易被少數極端查詢誤導，因此觀察 **95% 信賴區間是否跨過 `0`（Zero Tie Line）** 至關重要：
- `a8m → RAM BM25 RRF` 對比持久化 BM25 大表（`60.7`）的差值為 **`-1.4 [-4.5, +1.6]`**——信賴區間跨過 `0`，代表在**沒有任何磁碟 FTS 表**、且僅用極小輕量模型的情況下，排序品質已與持久化 BM25 大表處於同一統計水準。
- `OpenAI 1536 → RAM BM25 RRF` 不只對比 BM25 大表來到 **`+1.3 [-2.0, +4.5]`**，就連對比需要維護龐大磁碟雙索引的正式環境（`BM25 + OpenAI 1536` = `63.7`），其差值也僅為 **`-1.7 [-3.7, +0.4]`**，信賴區間同樣跨過 `0`。換言之，**卸除持久化 BM25 大表並沒有造成統計上顯著的品質退化**。

### 4. `OpenAI 512 → RAM BM25 RRF`：以 1/3 向量寬度守住 `60.5`

更令人驚豔的發現來自維度壓縮測試：當我們利用 Matryoshka 截斷特性將 `OpenAI` 向量從 `1536` 維縮減為 **`512` 維**（向量儲存空間與記憶體快取直接省下 **3 倍**），再搭配記憶體內 RAM BM25 RRF 重排，nDCG@10 依然穩穩守在 **`60.5`**，與現行持久化 BM25 大表（`60.7`）僅差 **`-0.2`** 分，甚至比未經重排的 `OpenAI 1536` 純向量（`55.0`）還高出 **`+5.5`** 分！

<figure class="fig">
<img src="/images/ram-bm25-rerank/fig04-delta-lift-and-dim-compression.svg" alt="RRF 相對純 BM25 重排的增益對比與 OpenAI 512 維節省 3 倍儲存空間實測圖" width="960" height="420" loading="lazy" />
<figcaption>FIG 04 // 左圖：RRF 在神經模型（a8m、OpenAI 1536）上保留了語意名次訊號，比純 BM25 重排多出 +2.3 至 +3.3 分增益；右圖：將向量從 1536 維降至 512 維並搭配 RAM BM25 RRF，能以 1/3 向量儲存成本維持 60.5 nDCG@10，僅與持久化 BM25 大表相差 -0.2 分。</figcaption>
</figure>

---

## 工程實作參考：記憶體內即時 BM25 + RRF

這套第二階段重排器幾乎沒有外部相依套件，在 Python 或 TypeScript/Node 環境下只需幾十行程式碼即可針對 Top-128 候選文本即時完成計算：

```python
import math
from collections import Counter

def ram_bm25_rrf(
    query_tokens: list[str],
    candidates: list[dict],  # [{"id": ..., "tokens": [...], "vec_rank": 1..128}]
    k1: float = 1.5,
    b: float = 0.75,
    rrf_k: int = 60,
    top_k: int = 10,
) -> list[dict]:
    n_docs = len(candidates)
    if n_docs == 0:
        return []

    avgdl = sum(len(doc["tokens"]) for doc in candidates) / n_docs
    df = Counter()
    for doc in candidates:
        df.update(set(doc["tokens"]))

    bm25_scores = []
    for doc in candidates:
        tf = Counter(doc["tokens"])
        dl = len(doc["tokens"])
        score = 0.0
        for term in query_tokens:
            if term not in tf:
                continue
            idf = math.log((n_docs - df[term] + 0.5) / (df[term] + 0.5) + 1.0)
            freq = tf[term]
            denom = freq + k1 * (1.0 - b + b * (dl / avgdl))
            score += idf * (freq * (k1 + 1.0)) / denom
        bm25_scores.append((doc["id"], score))

    # 依 BM25 分數排序取得 bm25_rank (1-based)
    bm25_ranked = sorted(bm25_scores, key=lambda x: x[1], reverse=True)
    bm25_rank_map = {doc_id: rank for rank, (doc_id, _) in enumerate(bm25_ranked, start=1)}

    # RRF 融合第一階段向量名次與第二階段 RAM BM25 名次
    fused = []
    for doc in candidates:
        doc_id = doc["id"]
        rrf_score = 1.0 / (rrf_k + doc["vec_rank"]) + 1.0 / (rrf_k + bm25_rank_map[doc_id])
        fused.append({**doc, "rrf_score": rrf_score})

    return sorted(fused, key=lambda x: x["rrf_score"], reverse=True)[:top_k]
```

實務調校時只需注意兩點：
1. **候選池寬度（Top-128）**：若把候選數縮得太小（例如 Top-20），第二階段 BM25 沒有足夠的候選可以補救；Top-128 在實測中兼顧了召回覆蓋率與毫秒級計算延遲。
2. **斷詞一致性**：`query_tokens` 與 `doc["tokens"]` 應使用相同的輕量斷詞函數（如英數字正規化切分 + 中日韓雙字元 / 詞典切分），確保記憶體內 IDF 與詞頻比對精準。

---

## 工程取捨：何時仍需要持久化 BM25 表？

雖然「向量召回 Top-128 + RAM BM25 RRF」已經能取代絕大多數多租戶與嵌入式 RAG 的磁碟 FTS 表，但它有一個明確的結構性邊界：**第二階段只能重排「第一階段向量有撈進 Top-128」的文件**。在以下三種場景中，你仍然應該保留持久化 BM25 / FTS 索引：

1. **超冷門精確字串與識別碼檢索**：例如十六進位雜湊值、UUID、特定錯誤碼（`ERR_SSL_0x8004`）、客戶訂單編號或未曾出現在向量模型詞表中的罕見內部縮寫。若第一階段向量連 Top-128 都撈不到該筆文件，第二階段 RAM BM25 也無從補救。
2. **嚴格布林與欄位精確過濾需求**：當查詢需要原生支援 `AND / OR / NOT`、片語鄰近搜尋（`NEAR/3`）或精確子字串匹配作為硬性過濾條件時，持久化倒排索引或正規化欄位索引仍是必要工具。
3. **純關鍵字導向的日誌 / 稽核系統**：如果系統 80% 以上的查詢都是精確字面比對而非自然語言提問，直接以持久化 BM25 為主、向量為輔會更符合資料特性。

除此之外，對於絕大多數以**自然語言問答、個人筆記、對話記憶檢索與多帳號 SaaS 知識庫**為核心的應用而言，卸除沉重的磁碟持久化 FTS 表、改採「**低維度向量召回 Top-128 + 記憶體內 RAM BM25 RRF**」，是一條在工程簡潔度、儲存成本與統計排序品質之間取得最佳平衡的務實路徑。

<p class="mfig-source-note"><strong>總結與參考來源：</strong>本文為 <a href="/zh-hant/blog/2026/12-low-resource-embeddings-benchmark/">521 題低資源嵌入模型實測基準</a> 與 <a href="/zh-hant/blog/2026/12-low-resource-embeddings-2026/">2026 低資源主機嵌入模型實戰指南</a> 之延伸實證；相關模型與論文請參考 <a href="https://arxiv.org/abs/2607.25180" target="_blank" rel="noopener noreferrer">Bekko Embedding: Parameter-Efficient Multilingual Retrieval with Ultra-Compact Encoders</a>、<a href="https://huggingface.co/hotchpotch/bekko-embedding-v1-a8m" target="_blank" rel="noopener noreferrer">hotchpotch/bekko-embedding-v1-a8m</a> 與 <a href="https://huggingface.co/hotchpotch/bekko-static-embedding-v1" target="_blank" rel="noopener noreferrer">hotchpotch/bekko-static-embedding-v1</a>。</p>
