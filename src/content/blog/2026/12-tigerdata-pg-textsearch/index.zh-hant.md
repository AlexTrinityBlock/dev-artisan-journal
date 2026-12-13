---
title: "Tiger Data pg_textsearch 深度解析：直接在 PostgreSQL 分頁上實現原生 BM25 全文檢索"
description: "深入解析 Tiger Data 開源 PostgreSQL 擴充套件 pg_textsearch：為何原生 tsvector/ts_rank 不足、純 C 撰寫的 LSM 風格 MemTable 與不可變磁碟分段架構、Block-Max WAND 剪枝、結合 pgvector 的 RRF 混合搜尋 SQL，以及 MS-MARCO v2 1.38 億文件實測效能。"
pubDate: 2026-12-06T10:02:02+01:00
category: "Data"
tags: ["PostgreSQL", "BM25", "Full-Text Search", "Tiger Data", "Hybrid Search", "Database", "Information Retrieval"]
keywords: ["Tiger Data pg_textsearch", "PostgreSQL 原生 BM25", "全文檢索擴充套件", "Block-Max WAND 剪枝", "pgvector RRF 混合搜尋", "LSM MemTable 架構", "資料庫工程", "AI 工程師", "RAG 檢索架構", "高效能資料庫"]
featured: false
author: "Alex.Hsiao"
readTime: "12 min read"
cardImage: ./cover.webp
cardImageAlt: "Tiger Data pg_textsearch 文章封面，結合 Tiger Data 官方標誌、<@> pg_textsearch 橫幅與 198.7 TPS 效能數據"
---

# Tiger Data pg_textsearch 深度解析：直接在 PostgreSQL 分頁上實現原生 BM25 全文檢索

長期以來，要在 **PostgreSQL** 上建置高品質的全文檢索與現代 **RAG（Retrieval-Augmented Generation）混合搜尋**，工程團隊幾乎都面臨一個兩難抉擇：要麼將就於 PostgreSQL 原生 `tsvector` 與 `ts_rank` 陽春的相關性排序，要麼咬牙引入 **Elasticsearch** 或 **OpenSearch** 作為外部搜尋引擎，從此背負 Kafka / Debezium CDC 同步管線、最終一致性除錯與多套系統維運的高昂成本。

Tiger Data（原 Timescale）開源的 **`pg_textsearch`**（`timescale/pg_textsearch`）正是為了終結這個架構分裂而生。它沒有把搜尋引擎塞進 FFI 外部函式庫，而是選擇一條更硬核、也更貼近資料庫本質的路線——**以純 C 語言撰寫 PostgreSQL Custom Index Access Method（`USING bm25`）**，將現代搜尋引擎的 **BM25（Okapi BM25）** 演算法、**LSM-tree 混合記憶體與磁碟分段架構**、以及 **Block-Max WAND（BMW）動態剪枝**，直接建構在 PostgreSQL 標準的 8 KB 分頁（Pages）、Shared Buffers、WAL 與 MVCC 機制之上。

<p class="mfig-source-note"><span class="mfig-source-label">官方原文來源</span> <a href="https://github.com/timescale/pg_textsearch">timescale/pg_textsearch</a> · <a href="https://www.tigerdata.com/docs/use-timescale/latest/extensions/pg-textsearch">Optimize full text search with BM25 | Tiger Data Docs</a> · <a href="https://www.tigerdata.com/blog/pg-textsearch-bm25-full-text-search-postgres">pg_textsearch 1.0: How We Built a BM25 Search Engine on Postgres Pages</a> · <a href="https://www.tigerdata.com/blog/elasticsearchs-hybrid-search-now-in-postgres-bm25-vector-rrf">Elasticsearch's Hybrid Search, Now in Postgres (BM25 + Vector + RRF)</a> · <a href="https://www.tigerdata.com/blog/you-dont-need-elasticsearch-bm25-is-now-in-postgres">You Don’t Need Elasticsearch: BM25 is Now in Postgres</a> · <a href="https://timescale.github.io/pg_textsearch/benchmarks/">pg_textsearch Benchmarks</a></p>

---

## 1. 原生 `tsvector`/`ts_rank` 的四大限制，與為何選擇純 C 撰寫 `USING bm25`

PostgreSQL 內建的 `tsvector`、`tsquery` 與 **GIN（Generalized Inverted Index）** 對於精確關鍵字比對表現優異，但當場景進入「依相關性排序前 K 筆（Top-K Relevance Ranking）」時，原生機制暴露出四個結構性限制：

1. **缺乏詞頻飽和（Term Frequency Saturation）：** `ts_rank` 對詞彙出現次數的計算缺乏有效的飽和曲線。在實務上，一篇反覆堆砌 `"postgres"` 50 次的短文，排名很容易壓過一篇全面探討 PostgreSQL 調校但只出現該詞 5 次的深度文章。BM25 透過參數 `k1`（預設 `1.2`）讓詞頻帶來的分數成長迅速收斂，避免關鍵字堆砌失真。
2. **缺乏語料庫級別的 IDF 與文件長度正規化：** `ts_rank` 無法在索引層級追蹤整個資料表的總文件數（`doc_count`）與平均文件長度（`avg_doc_length`），因此既無法精確計算 **逆向文件頻率（IDF）** 來區分罕見詞與常見詞，也無法透過 BM25 的 `b` 參數（預設 `0.75`）合理懲罰過長文件所帶來的天然詞頻優勢。
3. **GIN 索引不支援 Top-K 提前終止（Early Termination）：** 原生 GIN 索引只負責回傳「所有符合條件的 `ctid` 集合」，本身不儲存詞頻（TF）或文件長度統計。當你執行 `ORDER BY ts_rank(...) DESC LIMIT 10` 時，PostgreSQL 必須掃描全部匹配文件的 posting list、回表讀取 Heap Tuple，對每一筆資料重新計算 `ts_rank` 後才能排序取前 10 筆。面對高頻詞彙時，延遲會從毫秒級飆升至數秒。
4. **難以與向量檢索進行分數對齊：** 在現代 RAG 應用中，若要將關鍵字檢索與 `pgvector` 語意檢索結合，`ts_rank` 缺乏語料庫統計基礎的粗糙評分往往讓後續排序（例如 RRF 或加權融合）的召回品質打折。

### 架構路線抉擇：Sidecar、Rust FFI 還是原生 C 分頁引擎？

在 `pg_textsearch` 之前，PostgreSQL 團隊通常只有兩種替代方案，但各自伴隨明顯代價：

| 架構方案 | 代表作 | 優點 | 結構性代價 |
| :--- | :--- | :--- | :--- |
| **外部搜尋引擎 Sidecar** | Elasticsearch / OpenSearch + Kafka / Debezium | 完整 Lucene 生態、分散式水平擴展能力成熟 | 需維護 CDC 同步管線與獨立叢集、資料存在最終一致性延遲（Stale Data）、失去單一 ACID 交易邊界 |
| **Rust / Tantivy FFI 擴充** | ParadeDB（`pg_search`，基於 `pgrx` + Tantivy） | 快速複用現成 Rust 搜尋引擎與 BM25 / 語法生態 | 跨 FFI 邊界開銷大、索引格式獨立於 PostgreSQL 原生分頁與 Buffer Pool 之外、高並發與磁碟空間效率受限 |
| **純 C 原生 Index AM** | **Tiger Data `pg_textsearch`**（`USING bm25`） | **零外部程序、零 FFI 開銷**；直接共享 Shared Buffers、WAL、MVCC、VACUUM 與串流複寫 | 必須從頭以純 C 在 PostgreSQL 分頁抽象上實作 LSM 索引、壓縮與 Block-Max WAND |

Tiger Data 選擇了最艱難但長期回報最高的一條路：**不依賴外部程序，也不透過 FFI 包裝外部引擎，而是用純 C 直接實作 `IndexAmRoutine`**。這代表每一個 BM25 索引都跟 B-tree 或 HNSW 索引一樣，是 PostgreSQL 資料庫的一等公民——自動享有 ACID 交易原子性、Crash Recovery、Point-in-Time Recovery（PITR）與只讀副本（Read Replica）同步。

---

## 2. 建構在 PostgreSQL 分頁上的 LSM 架構

傳統倒排索引（Inverted Index）最大的痛點在於**隨機寫入放大**：每插入一筆包含 200 個不重複詞彙的文件，理論上就得更新磁碟上 200 個不同位置的 posting list，對 PostgreSQL 的 Buffer Pool 與 WAL 造成災難性負擔。

為了解決寫入放大並維持高查詢吞吐，`pg_textsearch` 在 PostgreSQL 的標準 8 KB 分頁之上，實作了一套經典的 **LSM-tree（Log-Structured Merge-tree）混合架構**，將資料生命週期拆分為記憶體中的 **MemTable** 與磁碟上的 **不可變分段（Immutable Segments）**：

<figure class="fig">
  <img src="/images/pg-textsearch/fig01-architecture.avif" alt="pg_textsearch 架構圖：展示 INSERT/UPDATE 進入共享記憶體 MemTable，累積達 32M postings 或每交易 100K terms 時溢出至 PostgreSQL 分頁構成的 Level 0/1/2 分段，並整合標準 VACUUM/WAL/Replication" width="1200" height="1874" loading="lazy" />
  <figcaption>圖 1：<code>pg_textsearch</code> 整體架構——寫入先進入共享記憶體 MemTable，再依規則溢出（Spill）為儲存於 PostgreSQL 分頁上的多層不可變分段（圖源：Tiger Data 官方技術部落格）。</figcaption>
</figure>

整個寫入與查詢生命週期如圖 1 所示，核心運作機制如下：

- **MemTable（Shared Memory 共享記憶體）：**
  所有 `INSERT` 與 `UPDATE` 會先寫入位於 PostgreSQL 共享記憶體的活躍 MemTable。MemTable 內部維護三個核心結構：
  1. **String Table（Term Dedup）：** 對寫入詞彙進行字串去重，避免重複儲存相同詞根。
  2. **Posting Lists（`TERM -> [DOC, TF]`）：** 動態記錄每個詞彙對應的文件識別碼與詞頻。
  3. **Corpus Stats：** 即時追蹤全域 `doc_count`（總文件數）與 `avg_doc_length`（平均文件長度），確保剛寫入的資料也能立即參與精確的 BM25 計算。
- **觸發 Spill（溢出寫入磁碟分段）：**
  當 MemTable 累積達到 **3,200 萬筆 postings（32M postings）**，或是單一交易寫入超過 **10 萬個詞彙（100K terms/txn）** 時，`pg_textsearch` 會將 MemTable 凍結並序列化為一個不可變分段（Segment），寫入標準的 **PostgreSQL Pages** 之中，並納入 WAL 保護。
- **分層壓實（Leveled Compaction，Level 0 → Level 1 → Level 2）：**
  新溢出的分段會進入 **Level 0**。隨著寫入持續累積，當任一層級累積達到 **8 個分段（8 Segments）** 時，系統會觸發合併（Merge / Compaction），將多個小型分段歸併為下一層（Level 1、Level 2）更大的有序分段，同時清理已刪除文件的無效紀錄，避免查詢時需要掃描過多零散分段。
- **查詢（SELECT）與標準 PostgreSQL 基礎設施：**
  執行查詢時，引擎會同時掃描當前的 MemTable 與磁碟上的所有分段，各自取得局部候選後合併出最終 **Top-K** 結果。正因為所有分段都封裝在標準 PostgreSQL 分頁內，`VACUUM`、WAL 歸檔與串流複寫（Streaming Replication）全部開箱即用。

---

## 3. 不可變分段內部結構與 Block-Max WAND 剪枝

當資料被寫入磁碟上的不可變分段（Segment）後，`pg_textsearch` 如何做到比基於 Rust/Tantivy 的引擎更快、更省空間？答案藏在分段內部高度針對快取與剪枝最佳化的二進位佈局，以及 **Block-Max WAND（BMW）** 演算法中。

<figure class="fig">
  <img src="/images/pg-textsearch/fig02-segment-structure.avif" alt="pg_textsearch 不可變分段內部結構圖：包含 112 bytes Header、Term Dictionary、String Pool、Dict Entries、每塊 128 筆文件的壓縮 Posting Blocks、BMW 專用的 Skip Index、1-byte Fieldnorm Table 以及 CTID Map" width="1200" height="1957" loading="lazy" />
  <figcaption>圖 2：<code>pg_textsearch</code> 不可變分段（Segment）內部儲存佈局——將詞典、128 文件壓縮區塊、Skip Index 與 CTID 映射表緊密打包於 PostgreSQL 分頁中（圖源：Tiger Data 官方技術部落格）。</figcaption>
</figure>

如圖 2 所示，每一個不可變分段由八個緊密銜接的區段組成：

1. **Header（112 bytes）：** 記錄魔術數字（`MAGIC`）、格式版本（`VERSION`）、分段內文件總數（`NUM_DOCS`）、不重複詞彙數（`NUM_TERMS`）以及各區段的起始偏移量（`OFFSETS`）。
2. **Term Dictionary（排序偏移陣列）與 String Pool：** 詞典區段僅存放按字典序排列的字串偏移量（`OFF0 | OFF1 | OFF2 ...`），支援 `O(log N)` 二分搜尋快速定位詞彙，實際字串（如 `"DATABASE"`、`"INDEX"`、`"QUERY"`）則集中緊湊地存放在 **String Pool** 中，大幅提升 CPU L1/L2 快取命中率。
3. **Dict Entries：** 每個詞彙對應一筆中繼紀錄，包含指向跳躍索引的 `SKIP_OFFSET`、佔用的區塊數（`BLOCK COUNT`）與文件頻率（`DF`）。
4. **Posting Blocks（每塊 128 筆文件，欄位式壓縮）：** 倒排清單以每 **128 筆文件** 為一個固定大小的 Block 進行壓縮儲存。每個 Block 內部採用欄位分離佈局，分別壓縮儲存文件 ID 差值（`ΔID x128`）、詞頻（`TF`）與欄位長度正規化因子（`FNORM`）。
5. **Skip Index（每個 Block 一筆紀錄，專為 BMW 設計）：** 在不解壓縮 Posting Block 的前提下，Skip Index 直接記錄了每個區塊的 **`LAST_DOC_ID`**、區塊內最大詞頻 **`MAX_TF`**、最小長度正規化因子 **`MIN_FNORM`**（對應最短文件，亦即分數貢獻上限）以及 **`POSTING_OFFSET`**。
6. **Fieldnorm Table：** 以每筆文件僅 **1 byte** 的量化長度（Quantized Length）記錄 `DOC_ID -> FNORM`，將記憶體與磁碟開銷壓到極低。
7. **CTID Map（Pages + Offsets）：** 分別以 **4 bytes** 儲存 Heap Page 編號、**2 bytes** 儲存 Page 內 Offset，按 `DOC_ID` 循序排列。只有最終勝出的 Top-K 文件才需要透過 CTID Map 回查 PostgreSQL 資料表，徹底避免中間候選階段的隨機 I/O。

### Block-Max WAND（BMW）：跳過 90–99%+ 無關區塊的秘密

有了 Skip Index 提供的 `MAX_TF` 與 `MIN_FNORM`，查詢引擎在進入每個 Posting Block 之前，就能用極低成本計算出**「這個區塊內任何一筆文件所能達到的理論最高 BM25 分數（Block Max Score）」**。這就是 **Block-Max WAND（BMW）** 動態剪枝的核心：

<figure class="fig">
  <img src="/images/pg-textsearch/fig03-block-max-wand.avif" alt="Block-Max WAND 視覺化：查詢 DATABASE 時 Top-K 門檻為 12.3，6 個區塊中僅 Block 0 (15.2)、Block 3 (14.7) 與 Block 5 (13.1) 超過門檻需要解碼評分，其餘 Block 1、2、4 直接跳過" width="1200" height="887" loading="lazy" />
  <figcaption>圖 3：Block-Max WAND 剪枝流程——當 Top-K 最小堆門檻來到 12.3 時，上界低於 12.3 的區塊（Block 1、2、4）直接整塊跳過，無需解壓縮與逐筆算分（圖源：Tiger Data 官方技術部落格）。</figcaption>
</figure>

以圖 3 的單詞查詢 `"DATABASE"` 為例：假設目前的 Top-10 最小堆（Top-K Heap）第 10 名門檻分數已經來到 **`12.3`**。面對該詞彙的 6 個 Posting Blocks（每個含 128 筆文件）：

- **Block 0（上界 `MAX=15.2` > `12.3`）：** 有機會擠進前 10 名 → **解壓並逐筆評分（SCORE）**。
- **Block 1（上界 `MAX=11.8` < `12.3`）：** 整個區塊最強的文件也不可能贏過第 10 名 → **整塊跳過（SKIP）**。
- **Block 2（上界 `MAX=9.1` < `12.3`）：** **整塊跳過（SKIP）**。
- **Block 3（上界 `MAX=14.7` > `12.3`）：** **解壓並評分（SCORE）**。
- **Block 4（上界 `MAX=7.3` < `12.3`）：** **整塊跳過（SKIP）**。
- **Block 5（上界 `MAX=13.1` > `12.3`）：** **解壓並評分（SCORE）**。

在這個簡化範例中，引擎僅解碼了 6 個區塊中的 3 個就省下 50% 的計算量；而在圖 3 標註的真實大規模語料工作負載中，Block-Max WAND 通常可以**跳過 90% 至 99% 以上的 postings**。查詢越高頻、語料庫越大，這個優勢就越顯著。

---

## 4. 實戰 SQL：`USING bm25`、`<@>` 負分排序、布林過濾下推與中文斷詞

將 `pg_textsearch` 導入現有 PostgreSQL 專案的門檻非常低。由於 MemTable 需要預先在啟動階段配置共享記憶體，首先需在 `postgresql.conf` 加入預載設定並重啟實例：

```ini
# postgresql.conf
shared_preload_libraries = 'pg_textsearch'
```

接著在目標資料庫啟用擴充套件並建立 `USING bm25` 索引：

```sql
CREATE EXTENSION IF NOT EXISTS pg_textsearch;

CREATE TABLE documents (
  id bigserial PRIMARY KEY,
  category text NOT NULL,
  title text NOT NULL,
  body text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- 建立 BM25 索引，可自訂 text_config 與 BM25 超參數 k1、b
CREATE INDEX idx_documents_bm25
  ON documents USING bm25 (body)
  WITH (text_config = 'english', k1 = 1.2, b = 0.75);
```

### 為什麼 `<@>` 回傳負分？

執行 BM25 排序查詢時，需搭配 **`<@>` 距離運算子** 與 **`to_bm25query()`** 函式：

```sql
SELECT
  id,
  title,
  -(body <@> to_bm25query('postgres bm25 index', 'idx_documents_bm25')) AS bm25_score
FROM documents
ORDER BY body <@> to_bm25query('postgres bm25 index', 'idx_documents_bm25') ASC
LIMIT 10;
```

細心的讀者可能會注意到：為什麼 `ORDER BY` 用的是 **`ASC`**，而且我們在 `SELECT` 中加了一個負號 `-` 才印出 `bm25_score`？

這是因為在 PostgreSQL 的規劃器（Planner）與 `IndexAmRoutine` 設計中，索引掃描（Index Scan）搭配 `LIMIT` 的 Top-K 最佳化預設是為**升序距離（越接近 0 或越負代表越近）**設計的（如同 `pgvector` 的 `<->` 距離運算子）。然而 BM25 本質上是**分數越高越相關**。因此 `pg_textsearch` 讓 `<@>` 直接回傳**負的 BM25 分數**（例如 BM25 分數為 `14.82` 時，`<@>` 回傳 `-14.82`），讓 `ORDER BY ... ASC LIMIT 10` 能夠毫無阻礙地觸發索引的 Top-K 掃描路徑。

### 關鍵版本進階特性（`v1.4.0` ～ `v1.6.1`）

`pg_textsearch` 在 1.0 GA 之後維持快速迭代，幾個對生產環境極為關鍵的特性已陸續落地：

- **原生中文分詞支援（`v1.4.0`）：** 支援與 **`zhparser`** 等中文斷詞擴充套件整合。只要在系統安裝 `zhparser` 並定義好 Text Search Configuration（例如 `chinese`），即可直接在 `CREATE INDEX ... USING bm25 (body) WITH (text_config = 'chinese')` 中套用中文分詞進行 BM25 檢索。
- **布林 `@@` 過濾下推（`v1.5.0` / `v1.6.0`）：** 過去使用純向量或早期全文索引時，混合 `WHERE` 條件常導致過度掃描或召回不足。`pg_textsearch` 在 `v1.5.0` 與 `v1.6.0` 強化了布林 `@@` 過濾與條件下推（Filter Pushdown），讓多條件過濾能更緊密地與索引掃描結合，避免在堆表階段大量丟棄候選列。
- **背景非同步壓實 `pg_durable`：** 針對高頻寫入的工作負載，`pg_textsearch` 可配合 `pg_durable` 在背景執行分段壓實（Background Compaction），將耗時的 LSM 分段合併作業從使用者前景交易路徑中抽離，確保寫入延遲穩定平滑。

---

## 5. 結合 `pgvector` / `pgvectorscale` 與 RRF 的混合搜尋

在真實的 AI 與企業知識庫檢索場景中，純粹的關鍵字搜尋容易漏掉同義詞或語意關聯，而純粹的向量搜尋則常常在精確型號、錯誤碼（如 `ERR_CONNECTION_REFUSED`）、專有名詞或人名上失準。

透過在單一 PostgreSQL 資料庫內同時啟用 `pg_textsearch` 與 `pgvector`（或 Tiger Data 針對 DiskANN 最佳化的 `pgvectorscale`），我們不再需要圖 4 左側那套昂貴的「Postgres → Kafka / Debezium → Elasticsearch」同步管線，而是直接用標準 **SQL CTE + RRF（Reciprocal Rank Fusion，倒數排名融合）** 完成混合搜尋：

<figure class="fig">
  <img src="/images/pg-textsearch/fig04-hybrid-search.avif" alt="混合搜尋架構對比圖：Before 需要維護 Postgres、Kafka/Debezium 與 Elasticsearch 三套系統及同步管線；After 直接在單一 PostgreSQL 內以 pg_textsearch、pgvectorscale 與原生 SQL RRF 完成混合搜尋" width="1200" height="800" loading="lazy" />
  <figcaption>圖 4：混合搜尋架構演進——從需要維護 CDC 同步與過期資料除錯的三系統架構（Before），收斂為單一 PostgreSQL 內的 <code>pg_textsearch</code> + <code>pgvectorscale</code> + SQL RRF（After）（圖源：Tiger Data 官方技術部落格）。</figcaption>
</figure>

以下是一段可直接用於生產環境的混合搜尋 RRF SQL 範本（常數 `k = 60` 為 RRF 標準平滑參數，與查詢語意無關，可依業務微調）：

```sql
WITH bm25_candidates AS (
  SELECT
    id,
    ROW_NUMBER() OVER (
      ORDER BY body <@> to_bm25query('pg_textsearch block max wand', 'idx_documents_bm25') ASC
    ) AS bm25_rank
  FROM documents
  ORDER BY body <@> to_bm25query('pg_textsearch block max wand', 'idx_documents_bm25') ASC
  LIMIT 50
),
vector_candidates AS (
  SELECT
    id,
    ROW_NUMBER() OVER (
      ORDER BY embedding <=> $1::vector ASC
    ) AS vec_rank
  FROM documents
  ORDER BY embedding <=> $1::vector ASC
  LIMIT 50
),
rrf_scored AS (
  SELECT
    COALESCE(b.id, v.id) AS doc_id,
    COALESCE(1.0 / (60 + b.bm25_rank), 0.0)
      + COALESCE(1.0 / (60 + v.vec_rank), 0.0) AS rrf_score,
    b.bm25_rank,
    v.vec_rank
  FROM bm25_candidates b
  FULL OUTER JOIN vector_candidates v ON b.id = v.id
)
SELECT
  d.id,
  d.title,
  r.rrf_score,
  r.bm25_rank,
  r.vec_rank
FROM rrf_scored r
JOIN documents d ON d.id = r.doc_id
ORDER BY r.rrf_score DESC
LIMIT 10;
```

這段查詢在**單一 SQL 往返（Single Round-trip）**內完成三件事：各自透過 `pg_textsearch` BM25 索引與 `pgvector` / `pgvectorscale` 向量索引取回前 50 名候選、以 `FULL OUTER JOIN` 進行無偏倚的 RRF 排名融合，最後回傳前 10 筆最精準的文件。全程享有 PostgreSQL 的交易一致性，資料一經 `COMMIT`，關鍵字與向量檢索立刻同步可見。

---

## 6. MS-MARCO v2（1.38 億文件）效能實測與授權現況

為了驗證純 C 原生分頁架構在超大規模資料集下的真實表現，Tiger Data 採用標準資訊檢索基準資料集 **MS-MARCO v2（共 1.38 億筆文件，138M docs）**，將 `pg_textsearch 1.0` 與基於 Rust / Tantivy FFI 的 **ParadeDB v0.21.6** 進行了正面對決：

<figure class="fig">
  <img src="/images/pg-textsearch/bench-pg-textsearch-vs-paradedb.svg" alt="MS-MARCO v2 1.38 億文件效能基準對比圖：pg_textsearch 1.0 在單客戶端 p50 延遲領先 2.3x 至 11.7x，16 客戶端並發吞吐量達 198.7 TPS（高出 8.7x），索引體積為 17 GB（縮小 26%）" width="960" height="420" loading="lazy" />
  <figcaption>圖 5：MS-MARCO v2（1.38 億筆文件）官方基準實測數據重繪——對比 <code>pg_textsearch 1.0</code> 與 <code>ParadeDB v0.21.6</code> 的單客戶端 p50 延遲、16 客戶端並發吞吐量與索引磁碟空間（資料來源：<a href="https://timescale.github.io/pg_textsearch/benchmarks/">pg_textsearch Benchmarks</a>）。</figcaption>
</figure>

從圖 5 的實測數據可以看出三個明確的工程差距：

1. **單一客戶端 p50 延遲全面領先（2.3x ～ 11.7x 更快）：**
   - **1 lexeme：** `pg_textsearch 1.0` 僅 **5.11 ms** vs. `ParadeDB v0.21.6` **59.83 ms**（快 **11.7x**）
   - **2 lexemes：** **9.14 ms** vs. **59.65 ms**（快 **6.5x**）
   - **3 lexemes：** **20.04 ms** vs. **77.62 ms**（快 **3.9x**）
   - **4 lexemes：** **41.92 ms** vs. **98.89 ms**（快 **2.4x**）
   - **加權整體（Weighted Overall）：** **40.6 ms** vs. **94.4 ms**（快 **2.3x**）
2. **16 客戶端並發吞吐量高出 8.7x（pgbench 60 秒實測）：**
   在高並發查詢壓力下，`pg_textsearch 1.0` 繳出 **198.7 TPS**（平均延遲 **81 ms**），而 `ParadeDB v0.21.6` 為 **22.8 TPS**（平均延遲 **701 ms**）。由於 `pg_textsearch` 沒有 FFI 邊界鎖定與額外引擎序列化開銷，並發擴展性高出 **8.7 倍**。
3. **索引磁碟空間節省 26%：**
   在 1.38 億筆文件的索引體積上，`pg_textsearch 1.0` 僅佔用 **17 GB**，比 `ParadeDB v0.21.6` 的 **23 GB** 節省了 **26%** 的儲存空間，這也意味著同樣的記憶體可以快取更多熱點分頁。

### 授權條款與 PostgreSQL 版本支援現況

對企業與雲端服務商而言，技術選型的最後一關往往是授權合規性與版本生命週期：

- **授權條款（PostgreSQL License）：** `pg_textsearch` 採用與 PostgreSQL 核心完全相同的 **PostgreSQL License**，屬於極度寬鬆的開源授權，沒有 AGPLv3 的傳染性條款或商業嵌入限制，可安心整合至企業內部系統與商業產品。
- **PostgreSQL 支援現況（截至 `v1.6.1`）：** 截至目前的 **`v1.6.1`** 版本，`pg_textsearch` 已完整支援 **PostgreSQL 17、18 與 19**，能直接部署於最新一代的 PostgreSQL 生產環境。

---

## 結語：讓搜尋回到資料庫本質

`pg_textsearch` 證明了一件對基礎設施團隊極具價值的事：**你不需要為了獲得現代化的 BM25 相關性排序與 RRF 混合搜尋，就拆散自己的資料架構。** 透過純 C 撰寫的 LSM 混合架構、緊湊的不可變分段與 Block-Max WAND 剪枝，PostgreSQL 終於在自己的 8 KB 分頁上長出了不輸甚至超越獨立搜尋引擎的全文檢索核心——少一套同步管線、少一倍維運焦慮，卻多出數倍的吞吐與完整的 ACID 保證。

<p class="mfig-source-note"><span class="mfig-source-label">本文參考與原始出處</span> <a href="https://github.com/timescale/pg_textsearch">timescale/pg_textsearch (GitHub)</a> · <a href="https://www.tigerdata.com/docs/use-timescale/latest/extensions/pg-textsearch">Optimize full text search with BM25 | Tiger Data Docs</a> · <a href="https://www.tigerdata.com/blog/pg-textsearch-bm25-full-text-search-postgres">pg_textsearch 1.0: How We Built a BM25 Search Engine on Postgres Pages</a> · <a href="https://www.tigerdata.com/blog/elasticsearchs-hybrid-search-now-in-postgres-bm25-vector-rrf">Elasticsearch's Hybrid Search, Now in Postgres (BM25 + Vector + RRF)</a> · <a href="https://www.tigerdata.com/blog/you-dont-need-elasticsearch-bm25-is-now-in-postgres">You Don’t Need Elasticsearch: BM25 is Now in Postgres</a> · <a href="https://timescale.github.io/pg_textsearch/benchmarks/">pg_textsearch Benchmarks</a></p>
