---
title: "Tiger Data pg_textsearch Explained: Native BM25 Full-Text Search Inside PostgreSQL"
description: "An engineering deep dive into Tiger Data's open-source pg_textsearch extension: why native tsvector/ts_rank falls short, LSM-style memtables and immutable disk segments on PostgreSQL pages, Block-Max WAND pruning, hybrid BM25 + pgvector RRF SQL, and 1.0 GA benchmarks against ParadeDB."
pubDate: 2026-12-06T10:02:02+01:00
category: "Data"
tags: ["PostgreSQL", "BM25", "Full-Text Search", "Tiger Data", "Hybrid Search", "Database", "Information Retrieval"]
keywords: ["Tiger Data pg_textsearch", "PostgreSQL BM25", "Native Full-Text Search", "Block-Max WAND", "pgvector Hybrid Search RRF", "LSM MemTable PostgreSQL", "ParadeDB Benchmark", "Database Engineering", "AI Engineer", "RAG Retrieval"]
featured: false
author: "Alex.Hsiao"
readTime: "12 min read"
cardImage: ./cover.webp
cardImageAlt: "Editorial cover for Tiger Data pg_textsearch featuring the Tiger Data logo, <@> pg_textsearch banner, and 198.7 TPS benchmark metrics"
---

# Tiger Data pg_textsearch Explained: Native BM25 Full-Text Search Inside PostgreSQL

For decades, PostgreSQL teams needing relevance-ranked full-text search faced an uncomfortable choice: settle for built-in `tsvector` and `ts_rank`—which lack corpus-wide statistical ranking and top-k index pruning—or stand up an external search engine like Elasticsearch or OpenSearch alongside Postgres, inheriting dual-write pipelines, eventual consistency, and operational sprawl. Tiger Data's open-source **`pg_textsearch`** extension (PostgreSQL License) eliminates that trade-off by implementing **Okapi BM25** directly as a native PostgreSQL Index Access Method (`USING bm25`) in pure C, built on standard 8 KiB PostgreSQL pages with full WAL logging, MVCC visibility, `VACUUM` integration, and Block-Max WAND query pruning.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/timescale/pg_textsearch" target="_blank" rel="noopener noreferrer">timescale/pg_textsearch</a> · <a href="https://www.tigerdata.com/docs/use-timescale/latest/extensions/pg-textsearch" target="_blank" rel="noopener noreferrer">Optimize full text search with BM25 | Tiger Data Docs</a> · <a href="https://www.tigerdata.com/blog/pg-textsearch-bm25-full-text-search-postgres" target="_blank" rel="noopener noreferrer">pg_textsearch 1.0: How We Built a BM25 Search Engine on Postgres Pages</a> · <a href="https://www.tigerdata.com/blog/elasticsearchs-hybrid-search-now-in-postgres-bm25-vector-rrf" target="_blank" rel="noopener noreferrer">Elasticsearch's Hybrid Search, Now in Postgres (BM25 + Vector + RRF)</a> · <a href="https://www.tigerdata.com/blog/you-dont-need-elasticsearch-bm25-is-now-in-postgres" target="_blank" rel="noopener noreferrer">You Don’t Need Elasticsearch: BM25 is Now in Postgres</a> · <a href="https://timescale.github.io/pg_textsearch/benchmarks/" target="_blank" rel="noopener noreferrer">pg_textsearch Benchmarks</a></p>

---

## 1. Why Native `tsvector` / `ts_rank` Falls Short (and Why Pure C on Postgres Pages)

PostgreSQL's built-in full-text search (`tsvector` + GIN + `ts_rank` / `ts_rank_cd`) was designed for Boolean matching first and ranking second. When you run a top-k relevance query on millions of rows, four structural gaps appear:

1. **No Inverse Document Frequency (IDF):** `ts_rank` evaluates each document in isolation. Common terms like `"database"` or `"error"` carry the same per-match weight as rare, discriminative terms like `"deadlock"` or `"pg_textsearch"`, flooding top results with noisy matches.
2. **No Term Frequency (TF) Saturation:** In `ts_rank`, repeating a query term 50 times in a document scales its score linearly or near-linearly, rewarding keyword stuffing instead of diminishing returns. BM25 applies hyperbolic saturation controlled by `k1` (default `1.2`).
3. **No Document Length Normalization:** Longer documents naturally contain more term occurrences. Without corpus-wide average document length (`avgdl`) normalization controlled by `b` (default `0.75`), verbose logs or multi-page articles systematically outrank concise, exact answers.
4. **No Top-K Index Pruning:** A GIN index returns every matching tuple ID (`TID`) to the executor, which must fetch heap pages and compute `ts_rank` across all matches before sorting and applying `LIMIT`. On high-frequency terms, latency scales with total match count rather than `k`.

### Why Not Wrap Tantivy via Rust FFI or Run an Elasticsearch Sidecar?

Other PostgreSQL search extensions—most notably ParadeDB (`pg_search`)—embed the Rust-based Tantivy search engine inside Postgres via FFI and custom storage hooks. While Tantivy is a strong standalone engine, Tiger Data chose to write **`pg_textsearch` in pure C directly on top of PostgreSQL's Buffer Manager and Index Access Method (IAM) API** (`IndexAmRoutine`) for three architectural reasons:

- **Zero sidecar or dual-storage split:** Index pages live in Postgres relation forks, share `shared_buffers`, obey Postgres checkpoints, and stream automatically over physical and logical replication without custom WAL sidecars.
- **Native MVCC and `VACUUM` semantics:** Visibility checks, index-only/bitmap interactions, transaction rollbacks, and `pg_upgrade` compatibility work through standard Postgres mechanisms rather than external commit logs.
- **Predictable memory and concurrency:** Avoiding a separate Rust allocator and FFI boundary keeps per-backend memory overhead tight under high connection counts—a difference that shows up dramatically under 16-client concurrent load.

---

## 2. LSM-Style Architecture on PostgreSQL Pages

Inverted indexes for BM25 face a classic tension: appending new documents one by one into compressed posting lists is expensive, while scanning unindexed buffers slows queries. `pg_textsearch` resolves this with a **Log-Structured Merge-tree (LSM) architecture** mapped onto standard 8 KiB PostgreSQL pages.

<figure class="fig">
  <img src="/images/pg-textsearch/fig01-architecture.avif" alt="Architecture diagram of pg_textsearch showing Block 0 metapage, WAL-logged L0 memtable chain, shared-memory read cache, and immutable disk segments on PostgreSQL pages" width="1200" height="1874" loading="lazy" />
  <figcaption>Figure 1 — Tiger Data <code>pg_textsearch</code> LSM-style storage architecture on standard 8 KiB PostgreSQL pages: Block 0 metapage coordinates the WAL-logged on-disk L0 memtable chain, shared-memory read cache, and immutable compacted disk segments. Source: <a href="https://www.tigerdata.com/blog/pg-textsearch-bm25-full-text-search-postgres" target="_blank" rel="noopener noreferrer">pg_textsearch 1.0: How We Built a BM25 Search Engine on Postgres Pages</a>.</figcaption>
</figure>

### Block 0 Metapage, L0 Memtable Chain, and Immutable Segments

- **Block 0 Metapage:** The root page of the index relation stores corpus-wide BM25 statistics (`total_docs`, `total_len` for computing `avgdl`), pointers to the active L0 memtable chain, and the list of compacted immutable segment root blocks.
- **WAL-Logged On-Disk L0 Memtable + Shared-Memory Read Cache:** Incoming `INSERT` and `UPDATE` operations append tokenized terms to a lightweight, WAL-logged on-disk L0 memtable chain while mirroring hot structures in a shared-memory cache for fast reads. Because L0 writes are logged through PostgreSQL's **`GenericXLog`** API, crash recovery replays incomplete writes deterministically without custom WAL record types that would break external tools.
- **Immutable Disk Segments:** When the L0 memtable crosses its spill threshold, `pg_textsearch` flushes it into a sorted, compressed, immutable disk segment. Background or explicit compaction merges smaller segments into larger levels, reclaiming dead tuples flagged during `VACUUM`.
- **Operational Compatibility:** Every page goes through `shared_buffers` and `GenericXLog`, preserving standard PostgreSQL `VACUUM`, `pg_basebackup`, streaming replication, and `pg_upgrade` behavior.

---

## 3. Inside an Immutable Segment & Block-Max WAND Pruning

Once data lands in an immutable disk segment, `pg_textsearch` organizes terms, posting lists, and document metadata for single-pass top-k retrieval without touching the heap for non-qualifying rows.

<figure class="fig">
  <img src="/images/pg-textsearch/fig02-segment-structure.avif" alt="Internal layout of a pg_textsearch immutable disk segment showing dictionary, skip index upper bounds, 128-document posting blocks, SmallFloat 1-byte fieldnorm, and split Doc ID to CTID mapping" width="1200" height="1957" loading="lazy" />
  <figcaption>Figure 2 — Internal layout of a <code>pg_textsearch</code> immutable disk segment: term dictionary, skip index with block-level upper bounds, 128-document compressed posting blocks, 1-byte <code>SmallFloat</code> fieldnorm array, and split Doc ID to PostgreSQL <code>CTID</code> mapping. Source: <a href="https://www.tigerdata.com/blog/pg-textsearch-bm25-full-text-search-postgres" target="_blank" rel="noopener noreferrer">pg_textsearch 1.0: How We Built a BM25 Search Engine on Postgres Pages</a>.</figcaption>
</figure>

### Segment Layout Details

- **128-Document Posting Blocks:** Posting lists for each lexeme are chunked into fixed **128-document blocks**, bit-packed and delta-encoded for compact storage and cache-friendly sequential decoding.
- **Skip Index with Block-Level Upper Bounds:** Each posting block has a skip entry recording the maximum document ID in the block alongside the **block-max BM25 impact score** (the highest possible contribution any document in that block can make to the query score).
- **`SmallFloat` 1-Byte Fieldnorm:** Instead of storing a 4-byte or 8-byte document length per row, `pg_textsearch` encodes each document's token length using Lucene-style **1-byte `SmallFloat`** quantization, cutting per-document metadata overhead by 4x–8x while preserving BM25 length-normalization accuracy.
- **Split Doc ID → CTID Mapping:** Inside a segment, documents are numbered sequentially (`0..N-1`) for tight delta compression, with a separate compact mapping table translating local Doc IDs back to PostgreSQL heap tuple pointers (`CTID`).

### Block-Max WAND (BMW) Top-K Pruning

Rather than scoring every document that contains any query term, `pg_textsearch` executes **Block-Max WAND (Weak AND)** across all active segments and the L0 memtable:

<figure class="fig">
  <img src="/images/pg-textsearch/fig03-block-max-wand.avif" alt="Diagram illustrating Block-Max WAND pruning in pg_textsearch skipping 128-document blocks whose upper-bound BM25 scores cannot beat the current top-k threshold" width="1200" height="887" loading="lazy" />
  <figcaption>Figure 3 — Block-Max WAND pruning in <code>pg_textsearch</code>: term cursors advance across 128-document blocks and skip entire blocks whenever the sum of block upper bounds falls below the current top-k heap threshold. Source: <a href="https://www.tigerdata.com/blog/pg-textsearch-bm25-full-text-search-postgres" target="_blank" rel="noopener noreferrer">pg_textsearch 1.0: How We Built a BM25 Search Engine on Postgres Pages</a>.</figcaption>
</figure>

1. Maintain a min-heap of the current top-`k` documents and a dynamic score threshold `theta` (the lowest score in the heap).
2. Sort query term iterators by their current document ID and accumulate term-level upper-bound scores until the prefix sum reaches `theta`, identifying a **pivot document**.
3. Before decompressing postings at the pivot, check the **block-max upper bounds** of the 128-document blocks containing that pivot. If the sum of block-level upper bounds is still below `theta`, **skip the entire block without decompressing a single posting**.
4. Only when a candidate passes the block-max check are its exact term frequencies and `SmallFloat` fieldnorm decoded to compute the true BM25 score and update the top-`k` heap.

---

## 4. Hands-On SQL: Indexing, Scoring, Filtering, and Compaction

Getting started with `pg_textsearch` requires loading the extension in `postgresql.conf` so it can allocate shared-memory structures at server startup:

```ini
# postgresql.conf
shared_preload_libraries = 'pg_textsearch'
```

Then enable the extension and create a BM25 index on any `text` column:

```sql
CREATE EXTENSION pg_textsearch;

CREATE TABLE documents (
  id bigserial PRIMARY KEY,
  category text NOT NULL,
  published_at timestamptz NOT NULL DEFAULT now(),
  content text NOT NULL
);

CREATE INDEX idx_documents_bm25
  ON documents
  USING bm25 (content)
  WITH (text_config = 'english', k1 = 1.2, b = 0.75);
```

### Negative BM25 Scoring with `<@>` and `to_bm25query()`

Just as `pgvector` uses `<=>` for cosine distance so `ORDER BY ... ASC` can use an index scan for top-`k`, `pg_textsearch` introduces the **`<@>`** distance operator, which returns **negative BM25 scores** (for example, `-8.42` is a stronger match than `-3.15`). Queries pair `<@>` with `ORDER BY ... LIMIT k`:

```sql
-- Top-10 BM25 search using implicit index resolution
SELECT id, category, content <@> 'postgres vacuum deadlock' AS bm25_score
FROM documents
ORDER BY content <@> 'postgres vacuum deadlock'
LIMIT 10;

-- Explicit index binding with to_bm25query() (useful in joins, CTEs, or multi-index tables)
SELECT id,
       content <@> to_bm25query('postgres vacuum deadlock', 'idx_documents_bm25') AS bm25_score
FROM documents
ORDER BY content <@> to_bm25query('postgres vacuum deadlock', 'idx_documents_bm25')
LIMIT 10;
```

### Boolean `@@` Filter Pushdown, Chinese (`zhparser`), and Background Compaction

Recent point releases expanded `pg_textsearch` well beyond basic English ranking:

- **Boolean `@@` Filter Pushdown (`v1.5.0` / `v1.6.0`):** You can combine BM25 ranking with selective SQL predicates or `tsquery` filters (`WHERE content @@ to_tsquery('english', 'postgres & !mysql')`), and `v1.5.0`–`v1.6.0` push filter checks directly into index scan evaluation so non-matching rows do not pollute the top-`k` heap.
- **Chinese Tokenization via `zhparser` (`v1.4.0`):** Because `pg_textsearch` delegates tokenization to PostgreSQL text search configurations (`text_config`), `v1.4.0` added verified support for **`zhparser`** (and custom CJK dictionaries), enabling native BM25 search over Traditional and Simplified Chinese corpora:

```sql
CREATE INDEX idx_articles_zh_bm25
  ON articles_zh
  USING bm25 (content)
  WITH (text_config = 'zhcfg', k1 = 1.2, b = 0.75);
```

- **Background Compaction (`compaction = 'background'` with `pg_durable`):** Under heavy write throughput, synchronous segment merges can add tail latency to `INSERT`/`UPDATE` transactions. Setting `compaction = 'background'` (coordinated via Tiger Data's `pg_durable` background worker framework) offloads segment merging to asynchronous workers while keeping foreground writes fast.

---

## 5. Hybrid Search: Combining BM25 + `pgvector` / `pgvectorscale` via RRF

Pure lexical search misses semantic synonyms (`"out of memory"` vs. `"OOM killer"`), while pure dense vector search struggles with exact error codes, SKUs, and rare identifiers (`"ERR_CONNECTION_RESET"` or `"PG-18.1"`). Running both inside PostgreSQL lets you fuse them in a single transactional SQL query using **Reciprocal Rank Fusion (RRF)**.

<figure class="fig">
  <img src="/images/pg-textsearch/fig04-hybrid-search.avif" alt="Hybrid search diagram combining pg_textsearch BM25 lexical top-k results and pgvector DiskANN semantic top-k results using Reciprocal Rank Fusion inside PostgreSQL" width="1200" height="800" loading="lazy" />
  <figcaption>Figure 4 — Single-query hybrid search inside PostgreSQL: <code>pg_textsearch</code> (<code>&lt;@&gt;</code>) and <code>pgvector</code> / <code>pgvectorscale</code> (<code>&lt;=&gt;</code>) each retrieve top-k candidates via their native indexes before Reciprocal Rank Fusion merges the ranked lists. Source: <a href="https://www.tigerdata.com/blog/elasticsearchs-hybrid-search-now-in-postgres-bm25-vector-rrf" target="_blank" rel="noopener noreferrer">Elasticsearch's Hybrid Search, Now in Postgres (BM25 + Vector + RRF)</a>.</figcaption>
</figure>

For a document `d` appearing at rank `r_bm25(d)` in the lexical branch and rank `r_vec(d)` in the vector branch (with smoothing constant `k_rrf = 60`), the RRF score is:

`RRF(d) = 1 / (60 + r_bm25(d)) + 1 / (60 + r_vec(d))`

In SQL, two CTEs pull top-`50` candidates from each index in `O(log n)` time and fuse them with `FULL OUTER JOIN`:

```sql
WITH bm25_hits AS (
  SELECT id,
         ROW_NUMBER() OVER (ORDER BY content <@> 'pg_textsearch compaction') AS rank_bm25
  FROM documents
  ORDER BY content <@> 'pg_textsearch compaction'
  LIMIT 50
),
vector_hits AS (
  SELECT id,
         ROW_NUMBER() OVER (ORDER BY embedding <=> $1::vector) AS rank_vec
  FROM documents
  ORDER BY embedding <=> $1::vector
  LIMIT 50
)
SELECT d.id,
       d.category,
       d.content,
       COALESCE(1.0 / (60 + b.rank_bm25), 0.0) +
       COALESCE(1.0 / (60 + v.rank_vec), 0.0) AS rrf_score
FROM bm25_hits b
FULL OUTER JOIN vector_hits v ON b.id = v.id
JOIN documents d ON d.id = COALESCE(b.id, v.id)
ORDER BY rrf_score DESC
LIMIT 10;
```

Notice that every step—lexical candidate generation, HNSW/DiskANN vector retrieval (`pgvector` or `pgvectorscale`), metadata filtering, and RRF re-ranking—executes inside one ACID snapshot with zero network hops to an external search cluster.

---

## 6. 1.0 GA Benchmarks: `pg_textsearch` vs. ParadeDB on MS-MARCO v2 (138M Docs)

To stress-test the pure-C PostgreSQL page architecture at web scale, Tiger Data benchmarked **`pg_textsearch 1.0`** against **ParadeDB v0.21.6** (Tantivy-in-Postgres) on the **MS-MARCO v2** corpus (**138 million documents**).

<figure class="fig">
  <img src="/images/pg-textsearch/bench-pg-textsearch-vs-paradedb.svg" alt="Benchmark chart comparing pg_textsearch 1.0 and ParadeDB v0.21.6 on MS-MARCO v2 (138M documents) across single-client p50 latency, 16-client pgbench throughput, and index disk footprint" width="960" height="420" loading="lazy" />
  <figcaption>Figure 5 — Benchmark comparison of <code>pg_textsearch 1.0</code> vs. ParadeDB v0.21.6 on MS-MARCO v2 (138M documents): single-client p50 latency by query lexeme count, 16-client concurrent throughput (60s <code>pgbench</code>), and total index footprint. Source: <a href="https://timescale.github.io/pg_textsearch/benchmarks/" target="_blank" rel="noopener noreferrer">pg_textsearch Benchmarks</a>.</figcaption>
</figure>

| Benchmark Metric (MS-MARCO v2, 138M Docs) | `pg_textsearch 1.0` | ParadeDB v0.21.6 | Advantage |
| :--- | :--- | :--- | :--- |
| **1-lexeme query p50 latency** | **5.11 ms** | 59.83 ms | **11.7x faster** |
| **2-lexeme query p50 latency** | **9.14 ms** | 59.65 ms | **6.5x faster** |
| **3-lexeme query p50 latency** | **20.04 ms** | 77.62 ms | **3.9x faster** |
| **4-lexeme query p50 latency** | **41.92 ms** | 98.89 ms | **2.4x faster** |
| **Weighted overall p50 latency** | **40.6 ms** | 94.4 ms | **2.3x faster** |
| **16-client throughput (`pgbench` 60s)** | **198.7 TPS** (81 ms avg) | 22.8 TPS (701 ms avg) | **8.7x higher TPS** |
| **Index disk footprint** | **17 GB** | 23 GB | **26% smaller** |

The **8.7x throughput gap** under 16 concurrent clients (`198.7 TPS` at `81 ms` average latency vs. `22.8 TPS` at `701 ms` average latency) highlights why keeping the index inside PostgreSQL's native buffer pool and C process model matters: there is no cross-language FFI serialization or external index lock contention when dozens of backends query simultaneously.

### Licensing & PostgreSQL Version Support

Unlike AGPL-licensed search engines or extensions with commercial enterprise tiers, `pg_textsearch` is released under the permissive **PostgreSQL License** (`timescale/pg_textsearch`), making it drop-in compatible with proprietary SaaS products, managed database offerings, and internal platforms alike. As of **`v1.6.1`**, `pg_textsearch` officially supports **PostgreSQL 17, PostgreSQL 18, and PostgreSQL 19**, giving teams a clear upgrade path without waiting on out-of-tree FFI bindings.

---

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/timescale/pg_textsearch" target="_blank" rel="noopener noreferrer">timescale/pg_textsearch</a> · <a href="https://www.tigerdata.com/docs/use-timescale/latest/extensions/pg-textsearch" target="_blank" rel="noopener noreferrer">Optimize full text search with BM25 | Tiger Data Docs</a> · <a href="https://www.tigerdata.com/blog/pg-textsearch-bm25-full-text-search-postgres" target="_blank" rel="noopener noreferrer">pg_textsearch 1.0: How We Built a BM25 Search Engine on Postgres Pages</a> · <a href="https://www.tigerdata.com/blog/elasticsearchs-hybrid-search-now-in-postgres-bm25-vector-rrf" target="_blank" rel="noopener noreferrer">Elasticsearch's Hybrid Search, Now in Postgres (BM25 + Vector + RRF)</a> · <a href="https://www.tigerdata.com/blog/you-dont-need-elasticsearch-bm25-is-now-in-postgres" target="_blank" rel="noopener noreferrer">You Don’t Need Elasticsearch: BM25 is Now in Postgres</a> · <a href="https://timescale.github.io/pg_textsearch/benchmarks/" target="_blank" rel="noopener noreferrer">pg_textsearch Benchmarks</a></p>
