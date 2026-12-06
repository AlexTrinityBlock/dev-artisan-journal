---
title: "Low-Resource Embeddings Benchmark: 521 Real Queries Across Hashing, LSA, Bekko Static, Blink-64M, and a8m"
description: "Following up on the 2026 Low-Resource Embeddings Field Guide, this benchmark evaluates 521 real retrieval queries and 300 single-threaded latency runs locally across BM25, feature hashing, TF-IDF/BM25-weighted hashing, LSA (128/256d), bekko-static, blink-multilingual-64M, bekko-a8m, multilingual-e5-small, and potion-multilingual-128M—plus an nDCG@10 evaluation of two-stage vector recall with in-memory RAM BM25 reranking (RRF)—revealing why hashing fails, why per-account LSA breaks down, and how RAM BM25 reranking matches a persistent BM25 table without index overhead."
pubDate: 2026-12-06
category: "AI"
tags: ["Embeddings", "Benchmark", "Low-Resource AI", "Information Retrieval", "Model2Vec", "Static Embeddings"]
featured: false
author: "Alex.Hsiao"
readTime: "12 min read"
cardImage: ./cover.webp
cardImageAlt: "Editorial benchmark cover comparing Hashing, LSA, Bekko Static, Blink-64M, and bekko-a8m across 521 real queries, MRR, p95 latency, and RAM"
---

# Low-Resource Embeddings Benchmark: 521 Real Queries Across Hashing, LSA, Bekko Static, Blink-64M, and a8m

In our [2026 Low-Resource Embeddings Field Guide](/blog/2026/12-low-resource-embeddings-2026/), we mapped the architectural spectrum from stateless hashing and Latent Semantic Analysis (LSA) to zero-active-parameter static lookup tables and ultra-compact pruned encoders. Theory and MTEB leaderboards only tell half the story, however. When you drop an embedding model into a **real production hybrid search pipeline**—where BM25 already anchors exact lexical matches via Reciprocal Rank Fusion (RRF)—does a 384-dimensional hash vector actually help? Does per-corpus LSA beat a pre-trained static table? How much does the RRF weight itself distort the comparison? And if you drop the persistent BM25 table altogether in favor of **two-stage vector recall + in-memory RAM BM25 reranking (RRF)**, how close can you get on **nDCG@10**? To find out, we benchmarked **521 real retrieval queries** and **300 single-threaded latency runs** locally on CPU across classical baselines, static embedding tables, compact neural encoders, and two-stage RAM BM25 reranking.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="/blog/2026/12-low-resource-embeddings-2026/">2026 Low-Resource Embeddings Field Guide</a> · <a href="https://huggingface.co/hotchpotch/bekko-static-embedding-v1">hotchpotch/bekko-static-embedding-v1</a> · <a href="https://huggingface.co/hotchpotch/bekko-embedding-v1-a8m">hotchpotch/bekko-embedding-v1-a8m</a> · <a href="https://huggingface.co/minishlab/blink-multilingual-64M">minishlab/blink-multilingual-64M</a> · <a href="https://huggingface.co/minishlab/potion-multilingual-128M">minishlab/potion-multilingual-128M</a> · <a href="https://huggingface.co/intfloat/multilingual-e5-small">intfloat/multilingual-e5-small</a> · <a href="https://arxiv.org/abs/2607.25180">Bekko Embedding: Parameter-Efficient Multilingual Retrieval with Ultra-Compact Encoders</a></p>

---

## 1. Benchmark Methodology

Every design choice in this evaluation mirrors a real multi-tenant retrieval service rather than a synthetic academic split:

- **Query & Ground-Truth Set:** **521 real search queries** collected from actual usage. Ground truth is defined strictly as **the file or memory cited in the final answer**, capturing real-world phrasing, shorthand, and mixed-language queries rather than clean benchmark paraphrases.
- **Evaluation Metrics:** **Recall@10 (R@10)**, **Recall@20 (R@20)**, and **Mean Reciprocal Rank (MRR)**—measuring both whether the right document enters the candidate pool and how high it ranks near the top.
- **Hybrid RRF Pipeline:** Each model is evaluated inside a **BM25 + vector hybrid search merged via Reciprocal Rank Fusion (RRF)** matching production. Crucially, we test both **`w=1.0`** (the existing production setting giving equal weight to vector and BM25 ranks) and **`w=0.3`** (anchoring on BM25 while letting vector similarity supply semantic recall).
- **100% Local Execution:** All indexing, SVD fitting, embedding inference, and scoring ran **100% locally** on CPU—zero file content was sent to any external API.
- **Resource & Latency Profiling:** Memory footprint, **p50 / p95 query latency**, and **indexing throughput (chunks/s)** were measured **single-threaded across 300 real queries** so multi-core batching never hides per-request tail latency.

---

## 2. Hybrid Retrieval Quality: Tuned RRF (`w=0.3`) vs. Baselines

The headline surprise appears immediately when we compare the existing production hash baseline (`w=1.0`) against BM25 alone and pre-trained models tuned to `w=0.3`.

| Model / Configuration | RRF Weight | R@10 | R@20 | MRR |
| :--- | :---: | :---: | :---: | :---: |
| **BM25 only** | — | 44.9 | 56.4 | 34.3 |
| **Current Hash** (384d) | `w=1.0` | 34.4 | 44.8 | 27.5 |
| **bekko-static-1024** | `w=0.3` | **45.5** | 56.3 | 34.4 |
| **bekko-static-256** | `w=0.3` | 44.5 | 57.2 | 33.7 |
| **blink-multilingual-64M** | `w=0.3` | 43.3 | 57.3 | 33.2 |
| **bekko-a8m** | `w=0.3` | **45.5** | **58.8** | **37.1** |
| **multilingual-e5-small** | `w=0.3` | 44.2 | 57.9 | 33.5 |

Two numbers jump off the table:

1. **The current `Hash` baseline at `w=1.0` is actively hurting retrieval.** BM25 alone achieves **44.9 R@10 / 56.4 R@20 / 34.3 MRR**. Adding the 384-dim hash vector at `w=1.0` *drops* performance to **34.4 / 44.8 / 27.5**—a **6.8-point MRR collapse**.
2. **`bekko-a8m` at `w=0.3` leads every metric simultaneously**, reaching **45.5 R@10**, **58.8 R@20**, and **37.1 MRR**—outperforming even `multilingual-e5-small` (33.5 MRR) while `bekko-static-1024` matches or edges out BM25 in R@10 (45.5) and MRR (34.4) with zero Transformer layers at inference time.

<figure class="fig">
  <img src="/images/lowres-bench/bench-quality-metrics.svg" alt="Side-by-side grouped comparison chart of R@10, R@20, and MRR across 521 real queries for BM25 only, Current Hash (w=1.0), bekko-static-1024, bekko-static-256, blink-multilingual-64M, bekko-a8m, and multilingual-e5-small (w=0.3)" width="960" height="440" loading="lazy" />
  <figcaption>521-query hybrid retrieval quality (R@10, R@20, and MRR): Current Hash at w=1.0 drops 6.8 MRR points below BM25 alone (27.5 vs. 34.3), whereas bekko-a8m at w=0.3 leads all three metrics (45.5 R@10, 58.8 R@20, 37.1 MRR) and bekko-static-1024 matches or beats BM25 with zero Transformer layers.</figcaption>
</figure>

---

## 3. Single-Thread Resource Footprint & Throughput

Accuracy without latency and memory bounds is meaningless on a low-resource CPU host. Below are the **single-threaded resource measurements across 300 real queries** and document chunk indexing runs:

| Model / Runtime | RAM (MiB) | Query p50 / p95 (ms) | Indexing Throughput |
| :--- | :---: | :---: | :---: |
| **Hash** (384d) | 1 | 0.05 / 0.09 ms | 1,636 chunks/s |
| **bekko-static** | 244 | 0.3 / 0.5 ms | ~1,500 chunks/s |
| **blink-multilingual-64M** | 415 | 0.01 / 0.02 ms | **26,735 chunks/s** |
| **bekko-a8m** (PyTorch) | 880 | 9 / 14 ms | 8 chunks/s |
| **multilingual-e5-small** | 572 | 30 / 73 ms | 3.3 chunks/s |
| **potion-multilingual-128M** | 1,666 | 0.02 / 0.05 ms | 3,663 chunks/s |

Look at the operational spread:

- **`blink-multilingual-64M`** processes **26,735 chunks/s** with **0.01 ms p50 / 0.02 ms p95** query latency in **415 MiB**—making it extraordinary for high-throughput batch indexing and sub-millisecond edge serving.
- **`bekko-static`** uses just **244 MiB RAM**, answers queries in **0.3 ms p50 / 0.5 ms p95**, and indexes at **~1,500 chunks/s**—virtually indistinguishable from hashing in query latency while beating every hashing and LSA variant in MRR.
- **`bekko-a8m` (PyTorch)** consumes **880 MiB RAM** and runs at **9 ms p50 / 14 ms p95** (8 chunks/s indexing), which is **5.2x faster at p95** than `multilingual-e5-small` (**30 ms p50 / 73 ms p95**, 3.3 chunks/s) while delivering **+3.6 MRR** over `e5-small`.
- **`potion-multilingual-128M`** is blazingly fast at inference (**0.02 / 0.05 ms**, 3,663 chunks/s), but its **1,666 MiB** memory footprint pushes it out of the sub-1 GB low-resource tier.

<figure class="fig">
  <img src="/images/lowres-bench/bench-resource-throughput.svg" alt="Multi-panel statistical chart comparing RAM footprint (MiB), single-threaded p50 and p95 query latency (ms), and indexing throughput (chunks/s) across 300 real queries for Hash, bekko-static, blink-multilingual-64M, bekko-a8m, multilingual-e5-small, and potion-multilingual-128M" width="960" height="480" loading="lazy" />
  <figcaption>Single-threaded resource and throughput profile (300 real queries): blink-multilingual-64M leads ingestion at 26,735 chunks/s (0.01 / 0.02 ms query latency, 415 MiB RAM), bekko-static keeps RAM at 244 MiB with 0.3 / 0.5 ms queries, and bekko-a8m stays under 1 GB (880 MiB) at 9 / 14 ms.</figcaption>
</figure>

### Latency vs. Quality Trade-Off

<figure class="fig">
  <img src="/images/lowres-bench/bench-mrr-vs-latency.svg" alt="Scatter and comparison chart plotting MRR against single-threaded p95 query latency and RAM footprint across Hash, LSA 128d/256d, blink-multilingual-64M, bekko-static-1024, bekko-a8m, and multilingual-e5-small" width="960" height="440" loading="lazy" />
  <figcaption>MRR versus single-threaded p95 query latency (300 real queries) and model RAM footprint: bekko-static-1024 delivers sub-millisecond p95 (0.5 ms) at 244 MiB, while bekko-a8m hits the highest MRR (37.1) at 14 ms p95—5.2x faster at p95 than multilingual-e5-small (73 ms).</figcaption>
</figure>

---

## 4. Classic Baselines vs. Pre-trained Bekko (`w=1.0` / `w=0.3`)

To test whether smarter classical engineering could rescue zero-neural baselines—such as weighting hash buckets with TF-IDF or BM25, or fitting per-corpus LSA via `TruncatedSVD`—we ran the full matrix across both `w=1.0` and `w=0.3`.

| Model | RAM (MiB) | Query p50 / p95 | R@10 (`w=1.0 / 0.3`) | R@20 (`w=1.0 / 0.3`) | MRR (`w=1.0 / 0.3`) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **BM25 only** | — | — | 44.9 | 56.4 | 34.3 |
| **Current Hash** | 0 | 0.05 / 0.09 ms | 34.4 / 41.3 | 44.8 / 53.8 | 27.5 / 30.1 |
| **TF-IDF Weighted Hash 384d** | 2.6 | 0.02 / 0.06 ms | 33.9 / 42.3 | 44.4 / 54.1 | 28.9 / 31.3 |
| **BM25 Weighted Hash 384d** | 2.6 | 0.01 / 0.03 ms | 33.0 / 42.1 | 45.3 / 54.4 | 27.7 / 31.7 |
| **LSA 128d** | 46.5 | 8 / 126 ms | 40.7 / 45.0 | 56.8 / 57.4 | 26.8 / 30.8 |
| **LSA 256d** | 90.3 | 13 / 98 ms | 44.2 / 45.2 | 57.1 / 57.2 | 30.2 / 32.3 |
| **bekko-static-1024** | 244 | 0.3 / 0.5 ms | 41.5 / **45.5** | 53.8 / 56.3 | 32.3 / 34.4 |
| **bekko-a8m** | 880 | 9 / 14 ms | 44.7 / **45.5** | 56.2 / **58.8** | 36.0 / **37.1** |

<figure class="fig">
  <img src="/images/lowres-bench/bench-rrf-weight-shift.svg" alt="Paired comparison chart showing R@10, R@20, and MRR gains across every model when shifting RRF vector weight from w=1.0 to w=0.3" width="960" height="400" loading="lazy" />
  <figcaption>Effect of tuning RRF vector weight from w=1.0 to w=0.3: every model improves across R@10, R@20, and MRR because BM25 retains exact-match authority while vectors contribute semantic recall.</figcaption>
</figure>

---

## Bonus Evaluation: Local bekko-a8m vs. OpenAI text-embedding-3-small (Limited Personal Chinese-Only Test)

> **Caveat:** **This is only a personal, limited, Chinese-only evaluation**—useful as a sanity check between local low-resource models and a cloud API on Chinese notes/files, not a universal multilingual benchmark.

| Method / Model | R@10 | MRR | Single-Query Latency |
| --- | ---: | ---: | --- |
| `BM25 only (Keyword)` | 44.9 | 34.3 | — |
| `Current Default: Hash` | 34.4 | 27.5 | &lt; 1 ms |
| `OpenAI text-embedding-3-small` | 42.5 | 35.0 | ~180 ms (API call) |
| **`bekko-a8m` (Local)** | **44.7** | **35.8** | **~5–10 ms** |

<figure class="fig">
  <img src="/images/lowres-bench/bench-local-vs-openai-zh.svg" alt="Comparison chart of BM25 only, Current Default Hash, OpenAI text-embedding-3-small, and local bekko-a8m on a limited personal Chinese-only evaluation across R@10, MRR, and single-query latency" width="960" height="360" loading="lazy" />
  <figcaption>Limited personal Chinese-only evaluation (not a universal multilingual benchmark): local bekko-a8m edges out OpenAI text-embedding-3-small on R@10 (44.7 vs. 42.5) and MRR (35.8 vs. 35.0) while running in ~5–10 ms locally instead of ~180 ms over a network API call.</figcaption>
</figure>

In this limited personal Chinese-only run, local `bekko-a8m` edges out `OpenAI text-embedding-3-small` on both R@10 (**44.7** vs. **42.5**) and MRR (**35.8** vs. **35.0**) while cutting single-query latency from **~180 ms** (network API call) down to **~5–10 ms** locally with zero external data transfer.

---

## 5. Four Engineering Conclusions & the Multi-Tenant Reality

### Conclusion 1: Hashing Variants All Fail in Hybrid Search
Even when upgraded with corpus-computed IDF (`TF-IDF Weighted Hash 384d` and `BM25 Weighted Hash 384d`), **all hashing variants underperform BM25 alone**. At 384 dimensions, token collisions are severe, and the signal is fundamentally lexical—meaning it is **redundant with BM25** and adds zero semantic recall. Worse, at `w=1.0` it actively drowns out BM25's exact-term ranking, dragging MRR down from **34.3** to **27.5–28.9** (and still trailing BM25 at **30.1–31.7** even after tuning to `w=0.3`).

### Conclusion 2: LSA's Hidden Operational & Latency Costs
At first glance, `LSA 256d` looks tempting: **57.2 R@20** (`w=0.3`) and **45.2 R@10**. Beneath that headline, however, LSA breaks down on four practical fronts:

1. **Worst ranking precision:** Its MRR (**30.8** for 128d, **32.3** for 256d) still trails plain BM25 (**34.3**)—it brings noisy candidates into the top 20 without placing the right answer near rank 1.
2. **Vocabulary-bound memory growth:** LSA must retain the entire vocabulary dictionary and projection matrix (`vocab_size x n_components`). In our tested repository alone, **44,942 terms** consumed **90.3 MiB** at 256d (and **46.5 MiB** at 128d), growing linearly as the corpus expands.
3. **Per-account training & full re-embedding:** In a multi-tenant product, you cannot share one SVD matrix across isolated accounts. Every account requires its own `fit`, and every periodic retrain invalidates the latent basis—forcing a **full vector re-embedding** of all stored chunks.
4. **High tail query latency:** Single-threaded p95 latency spikes to **98 ms** (256d) and **126 ms** (128d)—roughly **200x slower** at p95 than `bekko-static` (**0.5 ms**) and **7x–9x slower** than `bekko-a8m` (**14 ms**).

### Conclusion 3: RRF Weight Tuning (`w=1.0` → `w=0.3`) Unlocks Every Model
Shifting the vector RRF weight from `w=1.0` to `w=0.3` lifts **every single model** across R@10, R@20, and MRR:

- `Current Hash`: MRR **27.5 → 30.1** (+2.6)
- `BM25 Weighted Hash`: MRR **27.7 → 31.7** (+4.0)
- `LSA 128d`: MRR **26.8 → 30.8** (+4.0)
- `bekko-static-1024`: MRR **32.3 → 34.4** (+2.1), R@10 **41.5 → 45.5**
- `bekko-a8m`: MRR **36.0 → 37.1** (+1.1), R@20 **56.2 → 58.8**

When `w=1.0`, noisy vector ranks overwrite exact keyword hits. At `w=0.3`, BM25 anchors exact identifiers, filenames, and rare terms while the vector channel promotes genuine semantic paraphrases and cross-lingual matches.

### Conclusion 4: Pre-Trained Bekko Models Win on Quality, Simplicity, and Multi-Tenancy
Unlike LSA, pre-trained static and ultra-compact models require **zero per-repo or per-account training** and **zero full re-embedding on corpus growth**:

- **Best overall retrieval quality:** **`bekko-a8m`** (`w=0.3`) tops the benchmark at **37.1 MRR**, **58.8 R@20**, and **45.5 R@10** in **880 MiB RAM** and **9 / 14 ms** latency—beating `multilingual-e5-small` on both accuracy and speed.
- **Best sub-millisecond / 256 MB–512 MB tier:** **`bekko-static-1024`** (`w=0.3`) delivers **34.4 MRR** and **45.5 R@10** in **244 MiB RAM** at **0.3 / 0.5 ms** query latency and **~1,500 chunks/s** indexing.
- **Fastest bulk indexer:** **`blink-multilingual-64M`** (`w=0.3`) hits **57.3 R@20** and **33.2 MRR** in **415 MiB RAM** at **26,735 chunks/s** and **0.01 / 0.02 ms** query latency.

<figure class="fig">
  <img src="/images/lowres-bench/bench-multiaccount-scaling.svg" alt="Scaling comparison chart contrasting per-account LSA (linear vocabulary RAM growth, per-tenant SVD fitting, and full re-embedding on retrain) against shared pre-trained Bekko static and a8m models (constant RAM and zero re-embedding)" width="960" height="380" loading="lazy" />
  <figcaption>Multi-account scaling comparison: per-account LSA multiplies vocabulary and projection memory (90.3 MiB for 44,942 terms at 256d per index) and forces full re-embedding on every retrain, whereas pre-trained Bekko models share a single constant-memory weights footprint across all tenants.</figcaption>
</figure>

---

## 6. Practical Decision Matrix

1. **Drop `HashingVectorizer` (and weighted hashing) from hybrid pipelines:** If you already run BM25, 384d hash vectors only dilute precision.
2. **Avoid per-account LSA in multi-tenant systems:** Unbounded vocabulary RAM (`44,942` terms → `90.3 MiB` for a single 256d index), ~100 ms p95 tail latency, and forced re-indexing on retrain make it operationally brittle.
3. **Tune RRF before swapping models:** Lowering vector weight from `w=1.0` to `w=0.3` is a free accuracy upgrade across the board.
4. **Pick your tier cleanly:** Choose **`bekko-static-1024`** for ultra-tight RAM (244 MiB) and sub-millisecond queries, **`blink-multilingual-64M`** for massive ingestion throughput (26,735 chunks/s), or **`bekko-a8m`** when you have ~880 MiB RAM and want the highest MRR (**37.1**) and R@20 (**58.8**).
5. **Use `Vector Recall -> RAM BM25 RRF` when you want hybrid quality without a persistent FTS table:** If maintaining an on-disk BM25 index per tenant causes write locks, disk bloat, or tokenizer migration pain, run pure vector recall first and fuse with in-memory BM25 over the top-K candidates—recovering **+5.7 to +10.6 nDCG@10** over pure vectors while matching or beating a persistent BM25 table.

---

## 7. Two-Stage Vector Recall + RAM BM25 Reranking (nDCG@10)

Maintaining a persistent full-text BM25 table alongside a vector index is not always free—especially in multi-tenant or embedded deployments where disk bloat, write locks, and tokenizer migrations complicate operations. To measure whether **in-memory BM25 reranking / RRF over only the top-K vector candidates** can replace a persistent BM25 table, we evaluated **nDCG@10** against both the **Current BM25 Table (`60.7`)** and **Production `BM25 + OpenAI 1536` (`63.7`)**:

| System | nDCG@10 | vs. Current BM25 Table | vs. Production (`BM25 + OpenAI 1536`) |
| :--- | :---: | :---: | :---: |
| **Current BM25 Table** | 60.7 | — | −3.0 |
| **BM25 + OpenAI 1536 (Production)** | **63.7** | +3.0 | — |
| `static-256` Pure Vector | 45.3 | −15.4 | −18.4 |
| `static-256` → RAM BM25 Rerank | 55.9 | −4.8 [−7.4, −2.2] | −7.8 |
| `a8m` Pure Vector | 53.5 | −7.2 | −10.2 |
| `a8m` → RAM BM25 RRF | 59.2 | −1.4 [−4.5, +1.6] | −4.4 |
| `OpenAI 1536` Pure Vector | 55.0 | −5.7 | −8.7 |
| `OpenAI 1536` → RAM BM25 RRF | 62.0 | +1.3 | −1.7 [−3.7, +0.4] |
| `OpenAI 512` → RAM BM25 RRF | 60.5 | −0.2 | −3.2 |

<figure class="fig">
  <img src="/images/lowres-bench/bench-ndcg-ram-bm25-rerank.svg" alt="nDCG@10 comparison chart contrasting pure vector retrieval against RAM BM25 reranking / RRF, the current BM25 table (60.7), and production BM25 + OpenAI 1536 (63.7) with 95% confidence intervals" width="960" height="460" loading="lazy" />
  <figcaption>Two-stage vector recall + in-memory BM25 reranking (nDCG@10): static-256 jumps +10.6 points (45.3 to 55.9), a8m reaches 59.2 (within −1.4 [−4.5, +1.6] of the persistent BM25 table), and OpenAI 1536 reaches 62.0 (+1.3 over the BM25 table alone and within −1.7 [−3.7, +0.4] of full production).</figcaption>
</figure>

Four practical advantages stand out from the nDCG@10 results:

1. **Massive recovery over pure dense vectors (+5.7 to +10.6 nDCG@10):** Pure dense retrieval struggles on exact identifiers, proper nouns, and numbers (`static-256` drops to **45.3**, `a8m` to **53.5**, and `OpenAI 1536` to **55.0**). Scoring the recalled candidates with in-memory BM25 restores exact lexical anchoring immediately—lifting `static-256` by **+10.6** points (**55.9**), `a8m` by **+5.7** (**59.2**), and `OpenAI 1536` by **+7.0** (**62.0**).
2. **Matches or beats a persistent BM25 table without maintaining one:** `a8m -> RAM BM25 RRF` hits **59.2** (within **−1.4**, 95% CI `[−4.5, +1.6]`, of the persistent BM25 table at **60.7**), while `OpenAI 1536 -> RAM BM25 RRF` reaches **62.0**—beating the persistent BM25 table by **+1.3** and landing within **−1.7** (95% CI `[−3.7, +0.4]`) of full production (`63.7`).
3. **Zero persistent FTS index / table overhead:** Because BM25 is computed in RAM solely over the top-K vector candidates returned for a query, there is no on-disk inverted index to maintain, no FTS write-lock contention during ingestion, and no multi-tenant tokenizer migration when tokenization rules evolve.
4. **Resilient under dimensionality reduction:** Even when `OpenAI` embeddings are truncated to one-third of their width, `OpenAI 512 -> RAM BM25 RRF` still scores **60.5** (**−0.2** vs. the persistent BM25 table), cutting vector storage by **3x** while preserving hybrid-grade ranking.

### 200-Query Side-by-Side: No Rerank vs. BM25 Rerank vs. RRF (95% CI)

To isolate how much ranking gain comes from pure lexical rescoring versus rank fusion over the same candidate pool, we evaluated **200 real queries** (`nDCG@10`) with Stage-1 retrieving the **top 128 candidates** (while `No Rerank` uses the pure vector top 30):

| Stage-1 Vector | No Rerank (Pure Vector) | BM25 Rerank | RRF (Vector + BM25) | Rerank vs. No Rerank | RRF vs. No Rerank |
| :--- | :---: | :---: | :---: | :---: | :---: |
| `static-256` | 45.3 | **55.9** | 55.5 | +10.6 | +10.2 |
| `a8m` (Production) | 53.5 | 56.9 | **59.2** | +3.4 | +5.7 |
| `OpenAI 1536` | 55.0 | 58.7 | **62.0** | +3.7 | +7.0 |

Comparing each configuration against the two legacy persistent-table baselines with **95% confidence intervals** (intervals crossing `0` indicate statistical parity within noise):

| System | vs. Legacy BM25 Table (60.7) | vs. Legacy Prod `OpenAI + BM25` Table (63.7) |
| :--- | :---: | :---: |
| `a8m` No Rerank | −7.2 [−11.3, −3.1] | −10.2 [−13.7, −6.8] |
| `a8m` BM25 Rerank | −3.7 [−6.6, −0.9] | −6.7 [−9.8, −3.6] |
| `a8m` RRF | **−1.4 [−4.5, +1.6]** | −4.4 [−7.0, −1.8] |
| `OpenAI` No Rerank | −5.7 [−9.8, −1.7] | −8.7 [−11.8, −5.4] |
| `OpenAI` BM25 Rerank | **−1.9 [−4.5, +0.6]** | −4.9 [−7.6, −2.2] |
| `OpenAI` RRF | **+1.3 [−2.0, +4.5]** | **−1.7 [−3.7, +0.4]** |

<figure class="fig">
  <img src="/images/lowres-bench/bench-rerank-vs-rrf-ci.svg" alt="200-query nDCG@10 side-by-side comparison of No Rerank, BM25 Rerank, and RRF (top-128 Stage-1 candidates) alongside 95% confidence intervals against the legacy BM25 table (60.7) and legacy production OpenAI + BM25 (63.7)" width="960" height="480" loading="lazy" />
  <figcaption>200-query side-by-side benchmark (top-128 Stage-1 candidates, nDCG@10): BM25 reranking boosts static-256 by +10.6 points, while RRF (Vector + BM25) beats pure BM25 reranking on neural encoders (+2.3 on a8m, +3.3 on OpenAI 1536), putting a8m RRF on statistical parity with the legacy BM25 table (−1.4 [−4.5, +1.6]) and OpenAI RRF on statistical parity with legacy production (−1.7 [−3.7, +0.4]).</figcaption>
</figure>

Why BM25 reranking and BM25 RRF consistently improve embedding vectors:

- **Rescuing exact lexical matches on static vectors (`static-256`):** Bag-of-subwords static pooling blurs exact identifiers, rare proper nouns, and numeric codes. Scoring the top-128 Stage-1 candidates with in-memory BM25 immediately recovers those exact-match signals—boosting `static-256` by **+10.6** points with pure `BM25 Rerank` (**55.9**) and **+10.2** with `RRF` (**55.5**).
- **Why RRF beats pure BM25 reranking on neural encoders (`a8m` and `OpenAI 1536`):** Replacing the Stage-1 order outright with BM25 scores (`BM25 Rerank`) discards valuable semantic similarity when queries are paraphrased or conceptually phrased, leaving `a8m` at **56.9** (+3.4) and `OpenAI 1536` at **58.7** (+3.7). Fusing the Stage-1 vector rank with the in-memory BM25 rank via **RRF** preserves semantic ordering while rewarding lexical agreement, lifting `a8m` another **+2.3** points to **59.2** (+5.7 over No Rerank) and `OpenAI 1536` another **+3.3** points to **62.0** (+7.0 over No Rerank).
- **What the 95% CIs crossing 0 prove:** Neither `a8m` nor `OpenAI` can match a persistent BM25 table with pure vector search alone (`a8m` No Rerank is **−7.2 [−11.3, −3.1]**; `OpenAI` No Rerank is **−5.7 [−9.8, −1.7]**). Once Stage-1 candidates are fused with in-memory BM25 RRF, **`a8m` RRF** (`−1.4 [−4.5, +1.6]`) reaches statistical parity with the persistent BM25 table (`60.7`), and **`OpenAI` RRF** (`+1.3 [−2.0, +4.5]` vs. Legacy BM25; `−1.7 [−3.7, +0.4]` vs. Legacy Prod `OpenAI + BM25` `63.7`) reaches statistical parity with full persistent hybrid production—demonstrating that an on-disk BM25 table can be replaced by in-memory RRF over top-128 vector recall without losing measurable ranking quality.

<p class="mfig-source-note"><span class="mfig-source-label">REFERENCES &amp; PRIMARY LINKS</span> <a href="/blog/2026/12-low-resource-embeddings-2026/">2026 Low-Resource Embeddings Field Guide</a> · <a href="https://huggingface.co/hotchpotch/bekko-static-embedding-v1">hotchpotch/bekko-static-embedding-v1</a> · <a href="https://huggingface.co/hotchpotch/bekko-embedding-v1-a8m">hotchpotch/bekko-embedding-v1-a8m</a> · <a href="https://huggingface.co/minishlab/blink-multilingual-64M">minishlab/blink-multilingual-64M</a> · <a href="https://huggingface.co/minishlab/potion-multilingual-128M">minishlab/potion-multilingual-128M</a> · <a href="https://huggingface.co/intfloat/multilingual-e5-small">intfloat/multilingual-e5-small</a> · <a href="https://arxiv.org/abs/2607.25180">Bekko Embedding: Parameter-Efficient Multilingual Retrieval with Ultra-Compact Encoders</a></p>
