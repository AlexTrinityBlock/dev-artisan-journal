---
title: "Why Two-Stage Vector Recall + In-Memory BM25 RRF Replaces Persistent FTS Tables"
description: "A 200-query nDCG@10 benchmark with 95% confidence intervals showing how top-128 vector recall paired with ephemeral RAM BM25 reranking and RRF lifts static and neural embeddings by +5.7 to +10.6 points, preserves 3x dimension reduction, and achieves statistical parity with persistent BM25 and production hybrid tables."
pubDate: 2026-12-06T14:04:38+01:00
category: "AI"
tags: ["BM25", "RRF", "Reranking", "Hybrid Search", "Information Retrieval", "Embeddings", "RAG"]
keywords: ["Hybrid Search", "BM25 Reranking", "Reciprocal Rank Fusion (RRF)", "Two-Stage Vector Recall", "nDCG@10 Benchmark", "In-Memory BM25", "RAG Retrieval Pipeline", "Information Retrieval", "AI Engineer", "Search & Relevance"]
featured: false
author: "Alex.Hsiao"
readTime: "8 min read"
cardImage: ./cover.webp
cardImageAlt: "Editorial cover illustrating two-stage vector recall (top-128) followed by ephemeral RAM BM25 + RRF, highlighting +10.6 nDCG@10 on static-256, 62.0 OpenAI RRF parity, and zero persistent BM25 table"
---

# Why Two-Stage Vector Recall + In-Memory BM25 RRF Replaces Persistent FTS Tables

Hybrid search—fusing dense vector similarity with lexical BM25—has long been the default recipe for production RAG. In practice, however, keeping a persistent full-text search (FTS) inverted index synchronized with a vector store creates disproportionate operational friction in multi-tenant and embedded deployments. When you eliminate the on-disk BM25 table and instead run **two-stage retrieval—top-128 vector recall followed by ephemeral in-memory BM25 reranking and Reciprocal Rank Fusion (RRF)**—you keep only the vector index on disk while recovering **+5.7 to +10.6 nDCG@10** over pure dense search and reaching **statistical parity** with both a persistent BM25 table and full production hybrid search.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="/blog/2026/12-low-resource-embeddings-benchmark/">521-Query Low-Resource Embeddings Benchmark</a> · <a href="/blog/2026/12-low-resource-embeddings-2026/">2026 Low-Resource Embeddings Field Guide</a> · <a href="https://arxiv.org/abs/2607.25180">Bekko Embedding: Parameter-Efficient Multilingual Retrieval with Ultra-Compact Encoders</a> · <a href="https://huggingface.co/hotchpotch/bekko-embedding-v1-a8m">hotchpotch/bekko-embedding-v1-a8m</a> · <a href="https://huggingface.co/hotchpotch/bekko-static-embedding-v1">hotchpotch/bekko-static-embedding-v1</a></p>

---

## 1. Why Persistent BM25 Tables Hurt Multi-Tenant & Embedded RAG

Maintaining a persistent FTS table (such as SQLite FTS5, Tantivy, or a dedicated inverted-index engine) alongside vector storage introduces three compounding costs as tenant count grows:

1. **Disk inverted-index bloat:** Every document chunk must be stored and indexed twice—once as a quantized or float vector and once as tokenized postings lists with term frequencies, positions, and norms. On text-heavy corpora across thousands of isolated tenant workspaces, the FTS index frequently rivals or exceeds the size of the vector index itself.
2. **Dual-write locks and consistency drift:** Every insert, update, or delete must commit atomically across both the vector store and the FTS table. Under concurrent ingestion, FTS write locks stall query threads or force eventual-consistency queues that leave lexical and vector states temporarily out of sync.
3. **Tokenizer migration pain across tenants:** Changing a CJK segmenter, stopword list, or code-identifier splitter on a persistent FTS table requires rebuilding every tenant's on-disk inverted index from raw text—an expensive offline migration whenever retrieval rules evolve.

Computing **BM25 ephemerally in RAM** over only the **Stage-1 top-128 vector candidates** eliminates all three failure modes. There is no persistent inverted index on disk, no dual-write lock during ingestion, and no FTS schema migration: updating the tokenizer is a pure code deploy that takes effect on the very next query. Because scoring 128 short chunks in memory takes sub-millisecond CPU time, the architecture reduces storage and operational state to a single vector index.

<figure class="fig">
  <img src="/images/ram-bm25-rerank/fig01-two-stage-ram-bm25-arch.svg" alt="Architecture diagram contrasting a legacy persistent BM25 FTS table with dual-write locks against two-stage top-128 vector recall followed by ephemeral in-memory BM25 tokenization, scoring, and RRF fusion" width="960" height="420" loading="lazy" />
  <figcaption>Architecture shift: replacing a persistent on-disk BM25 FTS table and dual-write locks with Stage-1 top-128 vector recall followed by ephemeral in-memory BM25 scoring and Reciprocal Rank Fusion (RRF).</figcaption>
</figure>

---

## 2. Full nDCG@10 Benchmark (9 Systems vs. Persistent BM25 & Production)

To measure how closely two-stage vector recall + RAM BM25 matches persistent hybrid tables, we evaluated **nDCG@10** across **9 configurations** against two production baselines: the **Current BM25 Table (`60.7`)** and **Production `BM25 + OpenAI 1536` (`63.7`)**:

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

Three takeaways stand out immediately from the 9-system leaderboard:

- **Pure vectors alone trail persistent BM25 badly:** Without lexical rescoring, `static-256` (`45.3`), `a8m` (`53.5`), and even `OpenAI 1536` (`55.0`) fall **−5.7 to −15.4 nDCG@10** behind the persistent BM25 table (`60.7`).
- **RAM BM25 closes the gap without an FTS table:** Adding ephemeral RAM BM25 over Stage-1 candidates lifts `static-256` to **55.9** (+10.6), `a8m` to **59.2** (+5.7), and `OpenAI 1536` to **62.0** (+7.0)—surpassing the persistent BM25 table by **+1.3** points.
- **3× dimension reduction stays competitive:** Truncating `OpenAI` vectors from 1536 to 512 dimensions (`OpenAI 512 → RAM BM25 RRF`) still scores **60.5 nDCG@10**, within **−0.2** of the persistent BM25 table while cutting vector storage by **3×**.

<figure class="fig">
  <img src="/images/ram-bm25-rerank/fig02-ndcg-ram-bm25-rerank.svg" alt="nDCG@10 bar chart across 9 systems comparing pure vector search, RAM BM25 reranking and RRF, the current BM25 table (60.7), and production BM25 + OpenAI 1536 (63.7) with 95% confidence intervals" width="960" height="460" loading="lazy" />
  <figcaption>Full 9-system nDCG@10 benchmark: pure dense vectors trail the persistent BM25 table (60.7) by −5.7 to −15.4 points, whereas RAM BM25 RRF lifts a8m to 59.2 (−1.4 [−4.5, +1.6]), OpenAI 512 to 60.5 (−0.2), and OpenAI 1536 to 62.0 (−1.7 [−3.7, +0.4] vs. production).</figcaption>
</figure>

---

## 3. 200-Query Side-by-Side: No Rerank vs. BM25 Rerank vs. RRF (Top-128 Stage-1, 95% CI)

To separate the effect of pure lexical rescoring (`BM25 Rerank`) from rank fusion (`RRF`), we evaluated **200 real queries** (`nDCG@10`) where Stage-1 retrieves the **top 128 candidates** (while `No Rerank` uses the pure vector top 30):

| Stage-1 Vector | No Rerank (Pure Vector) | BM25 Rerank | RRF (Vector + BM25) | Rerank vs. No Rerank | RRF vs. No Rerank |
| :--- | :---: | :---: | :---: | :---: | :---: |
| `static-256` | 45.3 | **55.9** | 55.5 | +10.6 | +10.2 |
| `a8m` (Production) | 53.5 | 56.9 | **59.2** | +3.4 | +5.7 |
| `OpenAI 1536` | 55.0 | 58.7 | **62.0** | +3.7 | +7.0 |

To test whether replacing the persistent BM25 table introduces a statistically meaningful regression, we computed **95% confidence intervals** for the nDCG@10 delta against both legacy persistent-table baselines (**intervals crossing `0` indicate statistical parity within noise**):

| System | vs. Legacy BM25 Table (60.7) | vs. Legacy Prod `OpenAI + BM25` Table (63.7) |
| :--- | :---: | :---: |
| `a8m` No Rerank | −7.2 [−11.3, −3.1] | −10.2 [−13.7, −6.8] |
| `a8m` BM25 Rerank | −3.7 [−6.6, −0.9] | −6.7 [−9.8, −3.6] |
| `a8m` RRF | **−1.4 [−4.5, +1.6]** | −4.4 [−7.0, −1.8] |
| `OpenAI` No Rerank | −5.7 [−9.8, −1.7] | −8.7 [−11.8, −5.4] |
| `OpenAI` BM25 Rerank | **−1.9 [−4.5, +0.6]** | −4.9 [−7.6, −2.2] |
| `OpenAI` RRF | **+1.3 [−2.0, +4.5]** | **−1.7 [−3.7, +0.4]** |

<figure class="fig">
  <img src="/images/ram-bm25-rerank/fig03-rerank-vs-rrf-ci.svg" alt="200-query nDCG@10 side-by-side comparison of No Rerank, BM25 Rerank, and RRF over top-128 Stage-1 candidates alongside 95% confidence intervals against Legacy BM25 (60.7) and Legacy Prod OpenAI + BM25 (63.7)" width="960" height="480" loading="lazy" />
  <figcaption>200-query side-by-side comparison (top-128 Stage-1 candidates, nDCG@10) with 95% confidence intervals: RRF outperforms pure BM25 reranking on neural encoders (+2.3 on a8m, +3.3 on OpenAI 1536), putting a8m RRF on statistical parity with the legacy BM25 table (−1.4 [−4.5, +1.6]) and OpenAI RRF on statistical parity with legacy production (−1.7 [−3.7, +0.4]).</figcaption>
</figure>

---

## 4. Why BM25 Reranking & RRF Work (Gain Decomposition & 3× Dimension Reduction)

The 200-query ablation exposes four distinct mechanisms behind why ephemeral RAM BM25 works so reliably over a 128-candidate vector pool:

### a. Lexical Rescue on `static-256` (+10.6 nDCG@10)

Static subword-pooling models such as `static-256` average token vectors without contextual attention. That makes them fast and compact, but it blurs exact identifiers, rare proper nouns, SKUs, and numeric codes—dropping pure vector nDCG@10 to **45.3**. As long as Stage-1 vector recall places the relevant chunk anywhere inside the **top 128**, scoring those 128 candidates in RAM with BM25 immediately restores exact-term authority, lifting `static-256` by **+10.6** points to **55.9** (and **55.5** with RRF, **+10.2**).

### b. Why RRF Beats Pure BM25 Reranking on Neural Encoders (+2.3 on `a8m`, +3.3 on `OpenAI 1536`)

Replacing the Stage-1 ranking outright with BM25 scores (`BM25 Rerank`) throws away the neural encoder's semantic ordering whenever a query uses synonyms, paraphrases, or cross-lingual phrasing. As a result, pure `BM25 Rerank` leaves `a8m` at **56.9** (+3.4) and `OpenAI 1536` at **58.7** (+3.7). Fusing the Stage-1 vector rank and the in-memory BM25 rank via standard Reciprocal Rank Fusion (`1 / (k + rank_vec) + 1 / (k + rank_bm25)`) preserves semantic rank while rewarding lexical overlap—adding another **+2.3** points on `a8m` (**59.2**, +5.7 over No Rerank) and **+3.3** points on `OpenAI 1536` (**62.0**, +7.0 over No Rerank).

### c. What 95% Confidence Intervals Crossing `0` Prove

Without Stage-2 lexical scoring, neither neural encoder reaches statistical parity with the persistent BM25 table (`a8m` No Rerank is **−7.2 [−11.3, −3.1]**; `OpenAI` No Rerank is **−5.7 [−9.8, −1.7]**). Once Stage-1 candidates are fused via RAM BM25 RRF:

- **`a8m` RRF** lands at **−1.4 [−4.5, +1.6]** against the legacy persistent BM25 table (`60.7`)—crossing zero and establishing statistical parity with zero on-disk FTS index.
- **`OpenAI` RRF** lands at **+1.3 [−2.0, +4.5]** against the legacy BM25 table and **−1.7 [−3.7, +0.4]** against full legacy production (`OpenAI + BM25`, `63.7`)—crossing zero against both baselines.

### d. 3× Storage Savings Under Dimensionality Reduction

Matryoshka/truncation compression often exposes a sharp accuracy cliff when pure dense vectors lose fine-grained lexical capacity. Pairing **`OpenAI 512`** with **RAM BM25 RRF** recovers that lexical precision at query time, reaching **60.5 nDCG@10** (**−0.2** vs. the persistent BM25 table) while cutting vector storage footprint and memory bandwidth by **3×**.

<figure class="fig">
  <img src="/images/ram-bm25-rerank/fig04-delta-lift-and-dim-compression.svg" alt="Two-panel chart decomposing nDCG@10 delta lifts from BM25 Rerank versus RRF across static-256, a8m, and OpenAI 1536 alongside 3x dimension compression comparing OpenAI 1536 and OpenAI 512 with RAM BM25 RRF" width="960" height="420" loading="lazy" />
  <figcaption>Gain decomposition and dimension compression: pure BM25 rerank delivers the largest rescue on static-256 (+10.6), RRF adds +2.3 to +3.3 points over pure reranking on neural encoders, and OpenAI 512 + RAM BM25 RRF retains 60.5 nDCG@10 (−0.2 vs. persistent BM25) with 3x smaller vectors.</figcaption>
</figure>

---

## 5. Engineering Trade-offs & When You Still Need Persistent BM25

Two-stage vector recall + RAM BM25 RRF is not magic: **Stage-2 can only rerank documents that Stage-1 actually retrieved.** That single architectural constraint defines both the tuning knob and the boundary conditions:

- **Why top-128 candidate pool sizing matters:** Setting Stage-1 `k` too small (for example, `k=20` or `k=30`) starves RAM BM25 whenever an exact-match document sits at vector rank 45 or 90 due to semantic noise. Fetching **top-128** candidates keeps ANN recall latency nearly flat while giving ephemeral BM25 enough headroom to surface buried exact matches into the top 10.
- **When you still need a persistent BM25 table:** If your workload is dominated by **pure exact-match-only queries** with zero semantic signal—such as opaque UUIDs, arbitrary hex hashes, stack-trace memory addresses, or unnormalized SKU codes that have never appeared in pre-training—Stage-1 dense vectors may miss the document in all **top-128** candidates. In those workloads, a persistent inverted index (or a dedicated exact-identifier lookup table) remains necessary so Stage-1 recall does not depend solely on dense embeddings.

For the vast majority of multi-tenant notes, documentation, and conversational RAG workloads, however, **top-128 vector recall + ephemeral RAM BM25 RRF** delivers statistical parity with persistent hybrid tables while deleting the entire FTS indexing, locking, and migration stack.

<p class="mfig-source-note"><span class="mfig-source-label">REFERENCES &amp; PRIMARY LINKS</span> <a href="/blog/2026/12-low-resource-embeddings-benchmark/">521-Query Low-Resource Embeddings Benchmark</a> · <a href="/blog/2026/12-low-resource-embeddings-2026/">2026 Low-Resource Embeddings Field Guide</a> · <a href="https://arxiv.org/abs/2607.25180">Bekko Embedding: Parameter-Efficient Multilingual Retrieval with Ultra-Compact Encoders</a> · <a href="https://huggingface.co/hotchpotch/bekko-embedding-v1-a8m">hotchpotch/bekko-embedding-v1-a8m</a> · <a href="https://huggingface.co/hotchpotch/bekko-static-embedding-v1">hotchpotch/bekko-static-embedding-v1</a></p>
