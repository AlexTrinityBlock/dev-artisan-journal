---
title: "2026 Low-Resource Embeddings Field Guide: From HashingVectorizer and LSA to Blink-64M, Bekko, LEAF, and Hybrid SQLite RRF"
description: "An engineering field guide to running text embeddings on 256 MB–2 GB CPU hosts in 2026: comparing stateless HashingVectorizer and LSA (TF-IDF + SVD) against zero-active-parameter static tables (blink-multilingual-64M, bekko-static-embedding-v1), pruned encoders (bekko-a8m/a25m, mdbr-leaf-ir), Matryoshka quantization, and SQLite FTS5 + sqlite-vec RRF."
pubDate: 2026-12-06T05:08:48+01:00
category: "AI"
tags: ["Embeddings", "Low-Resource AI", "Model2Vec", "Static Embeddings", "Information Retrieval", "SQLite", "Quantization"]
keywords: ["Embedding Models", "Low-Resource AI", "Model2Vec", "Blink-64M", "Bekko", "MongoDB LEAF", "SQLite FTS5", "sqlite-vec", "Matryoshka Quantization", "AI Engineer"]
featured: false
author: "Alex.Hsiao"
readTime: "13 min read"
cardImage: ./cover.webp
cardImageAlt: "Editorial overview card for 2026 Low-Resource Embeddings featuring Blink, Bekko, Model2Vec, MongoDB LEAF, and scikit-learn logos alongside the 5-tier memory spectrum"
---

# 2026 Low-Resource Embeddings Field Guide: From HashingVectorizer and LSA to Blink-64M, Bekko, LEAF, and Hybrid SQLite RRF

Running semantic search on a **256 MB to 2 GB CPU host**—whether a Raspberry Pi 5, a micro-VPS, a local CLI tool, or a single-container edge worker—used to force an ugly binary choice. You either settled for brittle keyword heuristics or blew past your RAM ceiling trying to load a 110M–560M-parameter Transformer plus its ONNX Runtime memory arena. Between 2025 and 2026, that middle ground filled in dramatically: zero-active-parameter static embedding tables (`blink-multilingual-64M`, `bekko-static-embedding-v1`, `static-retrieval-mrl-en-v1`), pruned ultra-compact encoders (`bekko-embedding-v1-a8m`, `bekko-embedding-v1-a25m`), and teacher-aligned distilled retrievers (`mdbr-leaf-ir`) now deliver strong multilingual and English retrieval on plain CPUs with predictable memory footprints.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://huggingface.co/minishlab/blink-multilingual-64M">minishlab/blink-multilingual-64M</a> · <a href="https://github.com/MinishLab/model2vec">MinishLab/model2vec</a> · <a href="https://huggingface.co/hotchpotch/bekko-static-embedding-v1">hotchpotch/bekko-static-embedding-v1</a> · <a href="https://huggingface.co/hotchpotch/bekko-embedding-v1-a8m">bekko-embedding-v1-a8m</a> · <a href="https://huggingface.co/hotchpotch/bekko-embedding-v1-a25m">bekko-embedding-v1-a25m</a> · <a href="https://arxiv.org/abs/2607.25180">Bekko Embedding: Parameter-Efficient Multilingual Retrieval with Ultra-Compact Encoders</a> · <a href="https://huggingface.co/MongoDB/mdbr-leaf-ir">MongoDB/mdbr-leaf-ir</a> · <a href="https://arxiv.org/abs/2509.12539">LEAF: Knowledge Distillation of Text Embedding Models with Teacher-Aligned Representations</a> · <a href="https://scikit-learn.org/stable/modules/generated/sklearn.feature_extraction.text.HashingVectorizer.html">scikit-learn HashingVectorizer</a> · <a href="https://scikit-learn.org/stable/modules/generated/sklearn.decomposition.TruncatedSVD.html">scikit-learn TruncatedSVD</a></p>

Before diving into the architectures, look at the **5-tier low-resource embedding spectrum** below. Instead of treating "embeddings" as a single category, it helps to separate models by whether they rely on **stateless hashing**, **corpus-fitted linear projection**, **zero-active-parameter lookup tables**, or **compact Transformer encoders**.

<figure class="fig">
  <img src="/images/lowres-emb/lowres-embedding-spectrum.svg" alt="5-tier low-resource embedding spectrum from Tier 0 Stateless HashingVectorizer and Tier 1 LSA (TF-IDF + TruncatedSVD) through Tier 2 Static Embedding Tables (blink-multilingual-64M, bekko-static-embedding-v1), Tier 3 Pruned and Distilled Encoders (bekko-a8m/a25m, mdbr-leaf-ir), and Tier 4 Compact Quantized 300M Encoders (embeddinggemma-300m Q4)" width="960" height="420" loading="lazy" />
  <figcaption>The 5-tier low-resource embedding spectrum in 2026: moving from zero-model stateless baselines and corpus-dependent LSA to static lookup tables with 0 active Transformer parameters and ultra-compact neural encoders.</figcaption>
</figure>

Use the interactive simulator below to explore how each tier trades off **model RAM**, **active parameters**, **CPU throughput**, and **vector storage** across different RAM budgets and Matryoshka/quantization settings.

<div id="lre-demo-root" data-lang="en"></div>
<script defer src="/js/lowres-emb-demo.js"></script>

---

## 1. Classical Zero-GPU Baselines: `HashingVectorizer` & LSA

When your host has **256 MB of RAM or less**, or when you cannot ship any external model weights at all, classical scikit-learn pipelines remain surprisingly effective baselines—provided you understand their exact mathematical invariants and failure modes.

### `HashingVectorizer`: Stateless, Streaming, Zero-Vocabulary Projection

[`HashingVectorizer`](https://scikit-learn.org/stable/modules/generated/sklearn.feature_extraction.text.HashingVectorizer.html) maps tokens directly into a fixed-width sparse vector using a **stateless 32-bit signed MurmurHash3** function. By default, it sets `n_features=1048576` (<code>2^20</code>), `alternate_sign=True`, and `norm='l2'`.

Why those defaults matter in production:

- **Zero `fit` state and zero vocabulary dictionary:** Unlike `CountVectorizer` or `TfidfVectorizer`, `HashingVectorizer` never stores a Python `dict` mapping strings to column indices. Its memory footprint is essentially constant, and it works seamlessly with streaming / out-of-core `partial_fit` pipelines.
- **Unbiased inner products via `alternate_sign=True`:** When two distinct tokens collide into the same bucket, `alternate_sign=True` uses the hash sign bit (`+1` or `-1`) so collisions cancel out in expectation rather than inflating dot products.
- **Real trade-offs:** Because there is no stored vocabulary, you get **no `inverse_transform`** for debugging feature weights, **no built-in IDF weighting** (common stopwords still dominate unless you strip them or layer a separate `TfidfTransformer`), and unavoidable **hash collisions** if you shrink `n_features` too aggressively.

### LSA (`TfidfVectorizer` + `TruncatedSVD`): Dense Topic Geometry Without a Neural Net

Latent Semantic Analysis (LSA) pairs `TfidfVectorizer` with [`TruncatedSVD`](https://scikit-learn.org/stable/modules/generated/sklearn.decomposition.TruncatedSVD.html) to compress a high-dimensional sparse term-document matrix into a dense low-rank subspace—typically **`n_components` between 100 and 300**.

Crucially, `TruncatedSVD` operates directly on **sparse CSR matrices without mean-centering** (unlike standard PCA, which would densify the matrix and OOM on large vocabularies). By default it uses `algorithm='randomized'` with `n_iter=5`, making fitting fast on CPU.

- **Where LSA shines:** On narrow, jargon-heavy corpora (internal error logs, legal clauses, part catalogs) where co-occurring terms form clean latent clusters.
- **Where LSA hurts:** It is **corpus-dependent and cold-start sensitive**—new terminology unseen during `fit` is silently dropped. Worse, the projection matrix `components_` scales as `vocab_size x n_components`: a 200,000-term vocabulary at `n_components=300` in `float64` consumes ~480 MB on its own before query vectors are even allocated.

---

## 2. The Zero-Active-Parameter Static Revolution (2025–2026)

Static token-embedding tables eliminate the Transformer forward pass entirely. Instead of running self-attention over a sequence, inference is just **tokenization + table lookup + pooling** (mean or SIF-weighted averaging). You get **0 active Transformer parameters**—meaning CPU latency scales linearly with token count and stays orders of magnitude faster than even tiny BERT models.

### Primer: What Are Static Embeddings—and Why Does Turning Inference into a Lookup Table Matter?

If you have never worked with embedding internals, the easiest way to picture the difference between a Transformer encoder and a static embedding model is **a live translator vs. a pre-compiled semantic dictionary**:

- **Live translator (Transformer) vs. pre-compiled dictionary (Static Embedding):** A standard Transformer encoder behaves like a live simultaneous translator—for every sentence, it runs `O(N^2)` self-attention across 12 to 24 neural layers so every word dynamically re-interprets every other word in context. A static embedding flips that work to training time: it pre-computes one fixed semantic vector per subword token and stores them in a flat matrix. At inference time, encoding text is literally three cheap steps—split text into tokens, look up each token's row in the array, and average (pool) them. There are zero attention layers and zero matrix-multiplication stacks, reducing sequence cost to linear `O(N)`.
- **Why 2026 static models beat 2013 Word2Vec and GloVe:** Classical static vectors (`Word2Vec`, `GloVe`) only captured local window co-occurrence statistics and broke down with `[UNK]` out-of-vocabulary gaps on rare or multilingual terms. Modern static models (`Blink`, `Model2Vec`, `Bekko-static`) either distill dense retrieval geometry directly from giant Transformer teachers like `BAAI/bge-m3` or train contrastively from scratch on hundreds of millions of query–document pairs across 200k–250k script-complete subword vocabularies.
- **Practical significance and boundary:** Turning neural inference into an `O(1)`-per-token CPU memory lookup delivers **100x–500x speedups** with no quadratic context-length explosion—making it trivial to embed thousands of sentences per second on a single CPU core or 256 MB edge host. The trade-off is **bag-of-tokens order insensitivity**: because vectors are pooled without cross-token attention, word-order flips (*"dog bites man"* vs. *"man bites dog"*) and subtle negations collapse to nearly identical vectors. That makes static embeddings ideal for high-throughput first-stage recall, edge filtering, and hybrid BM25 + vector pipelines, while leaving fine-grained ordering to a second-stage reranker or compact encoder.

### `minishlab/blink-multilingual-64M`: 99.12% of `LaBSE` at Zero Attention Cost

Built on the [Model2Vec](https://github.com/MinishLab/model2vec) ecosystem, [`minishlab/blink-multilingual-64M`](https://huggingface.co/minishlab/blink-multilingual-64M) is an MIT-licensed static embedding table covering **100+ languages**:

- **Shape & footprint:** A `250,000 x 256` uncased WordPiece table spanning **57 scripts** with **no `[UNK]` token** (plus 20k Chinese and 10k Japanese whole-word entries). Total embedding parameters: **64.0M**, active Transformer parameters: **0**. On disk, `model.safetensors` is **244.14 MiB** (~256 MB in FP32) and `tokenizer.json` is **11.11 MiB**.
- **6-step training recipe:** Initialized from `BAAI/bge-m3` with PCA + SIF weighting, refined via Tokenlearn on 4M C4 documents, trained with contrastive MNRL on 64M pairs, stabilized with a 0.8 / 0.2 weight average, and adjusted with an NLLB language-code shift.
- **Verified benchmarks:** Achieves **51.60** MMTEB Mean(task)—**99.12%** of `LaBSE`'s **52.06** at 256d—with **47.52** Retrieval, **67.47** STS, **51.38** across the 96 non-English tasks, **41.18** on HAKARI MNanoBEIR, and **65.41** on NanoMIRACL.

For even tighter footprints or specialized workloads in the same family:

- **`minishlab/blink-8M`:** Ultra-light English static model scoring **55.35** on MTEB eng v2.
- **`minishlab/potion-retrieval-32M`:** Retrieval-tuned English static model at **123.22 MB** scoring **53.70** on MTEB eng v2.
- **`minishlab/shimmer`:** A sparse static BM25 replacement that hits **43.0** on BEIR-15 compared to **41.3** for classical BM25.

### `hotchpotch/bekko-static-embedding-v1` & Sentence-Transformers Static MRL

[`hotchpotch/bekko-static-embedding-v1`](https://huggingface.co/hotchpotch/bekko-static-embedding-v1) takes a different route: instead of distilling from a teacher model, it trains a **`200,000 x 1024` Matryoshka (MRL)** static table **from scratch** across **40 languages** using MNRL + MRL on **~814M pairs** (0 active params).

- **Footprint & truncation:** Its `model.safetensors` is **409.6 MB** in FP16, while `onnx/model_int8_dim512.onnx` drops to **103.2 MB**. Thanks to MRL, vectors truncate cleanly to `512`, `256`, `128`, `64`, or `32` dimensions.
- **Verified benchmarks:** Scores **50.18** MMTEB at 1024d (**48.37** at 256d), and **65.36** on HAKARI NanoJMTEB-v2 at 1024d (**64.40** at 512d).

Meanwhile, Hugging Face's Sentence-Transformers static MRL releases remain standout options when ONNX INT8 footprint is the primary constraint:

- **`sentence-transformers/static-retrieval-mrl-en-v1`:** **29.81 MB** INT8 ONNX, **52.00** MTEB eng v2, running **100x–400x faster on CPU** than `all-mpnet-base-v2`.
- **`sentence-transformers/static-similarity-mrl-multilingual-v1`:** **103.40 MB** INT8 ONNX, **46.88** MMTEB, running **~125x faster** than `multilingual-e5-small`.

<figure class="fig">
  <img src="/images/lowres-emb/fig02-st-static-cpu-speed.avif" alt="Official Sentence-Transformers benchmark chart comparing CPU embedding speed of static MRL models against standard transformer encoders like all-mpnet-base-v2 and multilingual-e5-small" width="900" height="600" loading="lazy" />
  <figcaption>Official Sentence-Transformers CPU throughput comparison showing static MRL lookup models achieving 100x–400x speedups over dense Transformer baselines. Source: <a href="https://huggingface.co/blog/static-embeddings">Hugging Face / Sentence-Transformers Static Embeddings</a>.</figcaption>
</figure>

<figure class="fig">
  <img src="/images/lowres-emb/fig03-mrl-truncation-curve.avif" alt="Official Matryoshka Representation Learning (MRL) truncation curve showing retrieval and similarity quality retention as dimensions shrink from 1024 down to 32" width="1000" height="600" loading="lazy" />
  <figcaption>Matryoshka Representation Learning (MRL) truncation curve: front-loading semantic variance into earlier dimensions lets low-resource systems slice vectors down to 256d or 128d with minimal quality loss. Source: <a href="https://huggingface.co/blog/static-embeddings">Hugging Face / Sentence-Transformers Static Embeddings</a>.</figcaption>
</figure>

---

## 3. Ultra-Compact Pruned & Distilled Neural Encoders

Static tables cannot capture word-order negation or compositional syntax ("not approved" vs. "approved"). When your host has **512 MB to 1.5 GB of RAM** and needs genuine contextual attention, 2026's pruned and teacher-aligned encoders close the gap.

### `bekko-embedding-v1-a8m` & `bekko-embedding-v1-a25m` (Active vs. Total Parameters)

Detailed in [*Bekko Embedding: Parameter-Efficient Multilingual Retrieval with Ultra-Compact Encoders*](https://arxiv.org/abs/2607.25180), the Bekko neural series separates **vocabulary table size** from **active Transformer compute**:

- **[`hotchpotch/bekko-embedding-v1-a8m`](https://huggingface.co/hotchpotch/bekko-embedding-v1-a8m):** A pruned `mmBERT-L4H384` (4 layers) with only **7.67M active parameters** (~106.0M total including its 256k vocabulary), **384d MRL**, **8,192-token context**, and **~124 MiB** ONNX/OpenVINO size with an INT8 embedding table. It scores **56.7** MMTEB (beating `multilingual-e5-small`'s **56.4**), **0.545** on HAKARI, and **75.93** on NanoJMTEB-v2—while running **364 docs/s** on a Ryzen 9 7950X (OpenVINO) and **33 docs/s** on a **Raspberry Pi 5**.
- **[`hotchpotch/bekko-embedding-v1-a25m`](https://huggingface.co/hotchpotch/bekko-embedding-v1-a25m):** Scales to 13 layers with **24.93M active parameters** (~123.2M total), 384d MRL, and **~190 MiB** ONNX/OpenVINO with an INT8 embedding table. It reaches **58.3** MMTEB and **0.570** HAKARI, sustaining **134 docs/s** on Ryzen 9 7950X and **10.5 docs/s** on a **Raspberry Pi 5**.

<figure class="fig">
  <img src="/images/lowres-emb/fig01-bekko-hakari-vs-ap.avif" alt="Official Bekko paper plot comparing HAKARI multilingual retrieval score against active parameter count (AP), showing bekko-embedding-v1-a8m and bekko-embedding-v1-a25m outperforming much larger encoders at 7.67M and 24.93M active parameters" width="1200" height="788" loading="lazy" />
  <figcaption>HAKARI retrieval performance vs. active parameters (AP) from the Bekko Embedding paper: pruning depth while keeping a 256k multilingual vocabulary yields strong multilingual retrieval at 7.67M and 24.93M active parameters. Source: <a href="https://arxiv.org/abs/2607.25180">Bekko Embedding (arXiv:2607.25180)</a>.</figcaption>
</figure>

### `MongoDB/mdbr-leaf-ir` (ACL 2026 LEAF) & Compact English Alternatives

For English information retrieval, [*LEAF: Knowledge Distillation of Text Embedding Models with Teacher-Aligned Representations*](https://arxiv.org/abs/2509.12539) (ACL 2026) powers [`MongoDB/mdbr-leaf-ir`](https://huggingface.co/MongoDB/mdbr-leaf-ir):

- **23M parameters**, 384d MRL + int8/binary quantization support, and **21.89 MB** as an INT8 ONNX file.
- **#1 on BEIR at <=100M parameters:** Hits **53.55** BEIR Avg nDCG@10 in symmetric mode and **54.03** in **asymmetric mode** (paired with `snowflake-arctic-embed-m-v1.5` on the document side), outperforming `bge-small-en-v1.5` (**51.65**) and `Snowflake/snowflake-arctic-embed-xs` (**50.15**, **21.91 MB** INT8).
- **Other compact options:** [`TaylorAI/bge-micro-v2`](https://huggingface.co/TaylorAI/bge-micro-v2) shrinks to **16.60 MB** in quantized ONNX for ultra-tight English deployments. If you have **1–2 GB RAM** and want higher multilingual headroom, `google/embeddinggemma-300m` via `onnx-community/embeddinggemma-300m-ONNX` offers Q4 (**187.61 MB**) and Q4F16 (**167.28 MB**) weights scoring **61.15** MMTEB—just note that `embeddinggemma-300m` does not support `fp16` activations.

---

## 4. Engineering Deep Dive: Why Low-Resource Systems Actually OOM & How to Build a 512 MB Hybrid Stack

Most production OOM crashes on 512 MB or 1 GB hosts have nothing to do with the `.onnx` or `.safetensors` file size on disk. Three architectural realities dominate real-world memory usage:

### 1. Active Parameters vs. Embedding Table Split

In multilingual encoders like `bekko-embedding-v1-a8m` (~106.0M total, 7.67M active), ~92% of the weights live in the **256k-token vocabulary embedding table**. During a forward pass, only the rows corresponding to the input tokens are touched. If that table is stored in INT8 and `mmap`-backed, the OS page cache keeps hot subwords in RAM while cold scripts stay on disk—giving you 100-language coverage without paying 100M-parameter FLOPs.

### 2. Runtime RSS Traps (`onnxruntime` vs. `llama.cpp` vs. Static Lookup)

- **The `onnxruntime` memory arena trap:** With default settings, `onnxruntime` pre-allocates and grows CPU memory arenas aggressively across thread pools, routinely pushing process RSS to **700–1,200 MB** even for a 22 MB–124 MB INT8 model. On a 512 MB container, explicitly cap `intra_op_num_threads` (e.g., `2` or `4`), set `inter_op_num_threads=1`, and disable or bound `enable_cpu_mem_arena` / `arena_extend_strategy`—or run via OpenVINO / `llama.cpp` where supported.
- **`llama.cpp` GGUF `mmap`:** For GGUF-compatible encoders (`Q4_K_M`), `mmap` keeps RSS typically around **130–300 MB** with predictable scratch buffers.
- **Static lookup (`model2vec-rs` / NumPy):** With zero attention layers, there is no KV cache, no intermediate activation tensor graph, and no ONNX arena—peak RSS stays close to the raw table size (`~30–256 MB`).

### 3. Single-File Hybrid Retrieval (`SQLite FTS5` + `sqlite-vec` / `usearch` + RRF)

Dense embeddings—especially compressed 256d/384d or binary-quantized ones—struggle with exact SKUs, error codes (`ERR_OOM_137`), and UUIDs. On a low-resource host, running a separate vector database daemon wastes hundreds of megabytes of baseline RAM. Instead, combine:

1. **Lexical branch (`SQLite FTS5`):** Built into SQLite, BM25-ranked, zero extra daemon RAM, exact match on IDs, symbols, and rare nouns.
2. **Vector branch (`sqlite-vec` or `usearch`):**
   - `sqlite-vec` keeps everything in the **same `.db` file** using exact SIMD scans, supporting **`int8` (4x compression)** and **`bit[N]` binary vectors (32x compression)**.
   - For larger local corpora, `usearch` provides **`mmap`-backed HNSW** with `ubinary` / `int8` two-stage rescoring so the index never needs to fit fully in heap RAM.
3. **Reciprocal Rank Fusion (RRF):** Merge the top-K lists from FTS5 and `sqlite-vec` using `score = sum(1 / (k + rank_i))` (typically `k = 60`), requiring zero score calibration between BM25 and cosine similarity.
4. **Asymmetric Indexing:** When using `mdbr-leaf-ir`, embed documents offline on a beefy CI/build machine with `snowflake-arctic-embed-m-v1.5`, and run **only** the 21.89 MB `mdbr-leaf-ir` INT8 model on your 512 MB host for live queries—pushing BEIR nDCG@10 from **53.55** to **54.03** at zero runtime cost.

### Decision Matrix by Host RAM Tier

| Host RAM Budget | Recommended Embedding Tier | Storage & Hybrid Engine | Expected Peak RSS |
| :--- | :--- | :--- | :--- |
| **<= 256 MB** | `HashingVectorizer` (`2^20`), LSA (`n_components=150`), or `static-retrieval-mrl-en-v1` (29.81 MB INT8) | SQLite `FTS5` + `sqlite-vec` (`bit[N]` / `int8`) + RRF | ~40–140 MB |
| **512 MB** | `mdbr-leaf-ir` (21.89 MB INT8, English) or `bekko-static-embedding-v1` INT8 512d (103.2 MB, multilingual) | SQLite `FTS5` + `sqlite-vec` (`int8` MRL 256d) + RRF | ~120–280 MB |
| **1 GB** | `blink-multilingual-64M` (244.14 MiB) or `bekko-embedding-v1-a8m` (~124 MiB INT8, 7.67M active) | `FTS5` + `sqlite-vec` or `usearch` `mmap` HNSW + RRF | ~300–550 MB |
| **2 GB+** | `bekko-embedding-v1-a25m` (~190 MiB INT8, 24.93M active) or `embeddinggemma-300m` Q4 (187.61 MB) | `FTS5` + `usearch` (`mmap` HNSW + `int8` rescore) + RRF | ~600 MB–1.1 GB |

<p class="mfig-source-note"><span class="mfig-source-label">CANONICAL REFERENCES</span> <a href="https://huggingface.co/minishlab/blink-multilingual-64M">minishlab/blink-multilingual-64M</a> · <a href="https://github.com/MinishLab/model2vec">MinishLab/model2vec</a> · <a href="https://huggingface.co/hotchpotch/bekko-static-embedding-v1">hotchpotch/bekko-static-embedding-v1</a> · <a href="https://huggingface.co/hotchpotch/bekko-embedding-v1-a8m">hotchpotch/bekko-embedding-v1-a8m</a> · <a href="https://huggingface.co/hotchpotch/bekko-embedding-v1-a25m">hotchpotch/bekko-embedding-v1-a25m</a> · <a href="https://arxiv.org/abs/2607.25180">Bekko Embedding (arXiv:2607.25180)</a> · <a href="https://huggingface.co/MongoDB/mdbr-leaf-ir">MongoDB/mdbr-leaf-ir</a> · <a href="https://arxiv.org/abs/2509.12539">LEAF (arXiv:2509.12539)</a> · <a href="https://huggingface.co/blog/static-embeddings">Sentence-Transformers Static Embeddings</a> · <a href="https://scikit-learn.org/stable/modules/generated/sklearn.feature_extraction.text.HashingVectorizer.html">scikit-learn HashingVectorizer</a> · <a href="https://scikit-learn.org/stable/modules/generated/sklearn.decomposition.TruncatedSVD.html">scikit-learn TruncatedSVD</a></p>
