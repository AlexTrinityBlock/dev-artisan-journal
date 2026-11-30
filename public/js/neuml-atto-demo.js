(() => {
  "use strict";

  // ── VERIFIED BENCHMARK DATA (huggingface.co/blog/neuml/introducing-atto + HF model configs) ──
  const MODELS = [
    // Dense Atto
    { id: "atto-36k-384d", fam: "dense", params: "36K", paramsNum: 36000, size: "142 KB", hidden: 32, proj: 10, dims: 384, layers: 1, vocab: "1K", pool: "Max", arguana: 0.3249, nfcorpus: 0.2286, scifact: 0.4920, avg: 0.3485, repo: "NeuML/atto-36k-384d-embeddings" },
    { id: "atto-50k-768d", fam: "dense", params: "50K", paramsNum: 50000, size: "192 KB", hidden: 32, proj: 10, dims: 768, layers: 1, vocab: "1K", pool: "Max", arguana: 0.3264, nfcorpus: 0.2430, scifact: 0.5334, avg: 0.3676, repo: "NeuML/atto-50k-768d-embeddings" },
    { id: "atto-90k-2048d", fam: "dense", params: "90K", paramsNum: 90000, size: "357 KB", hidden: 32, proj: 10, dims: 2048, layers: 1, vocab: "1K", pool: "Max", arguana: 0.4021, nfcorpus: 0.2676, scifact: 0.6074, avg: 0.4257, repo: "NeuML/atto-90k-2048d-embeddings" },
    { id: "atto-1m-2048d", fam: "dense", params: "1M", paramsNum: 1000000, size: "5.1 MB", hidden: 128, proj: 64, dims: 2048, layers: 4, vocab: "4K", pool: "Max", arguana: 0.4189, nfcorpus: 0.2941, scifact: 0.6229, avg: 0.4453, repo: "NeuML/atto-1m-2048d-embeddings" },
    { id: "atto-1m-4096d", fam: "dense", params: "1M", paramsNum: 1000000, size: "6.1 MB", hidden: 128, proj: 64, dims: 4096, layers: 4, vocab: "4K", pool: "Max", arguana: 0.4223, nfcorpus: 0.3044, scifact: 0.6417, avg: 0.4561, repo: "NeuML/atto-1m-4096d-embeddings" },
    { id: "atto-2m-8192d", fam: "dense", params: "2M", paramsNum: 2000000, size: "8.1 MB", hidden: 128, proj: 64, dims: 8192, layers: 4, vocab: "4K", pool: "Max", arguana: 0.4343, nfcorpus: 0.3125, scifact: 0.6653, avg: 0.4707, repo: "NeuML/atto-2m-8192d-embeddings" },
    { id: "atto-14m-384d", fam: "dense", params: "14M", paramsNum: 14000000, size: "56.4 MB", hidden: 384, proj: 128, dims: 384, layers: 6, vocab: "30K", pool: "Mean", arguana: 0.4874, nfcorpus: 0.3329, scifact: 0.6472, avg: 0.4892, repo: "NeuML/atto-14m-384d-embeddings" },
    { id: "atto-17m-8192d", fam: "dense", params: "17M", paramsNum: 17000000, size: "67.8 MB", hidden: 384, proj: 128, dims: 8192, layers: 6, vocab: "30K", pool: "Max", arguana: 0.4963, nfcorpus: 0.3455, scifact: 0.6909, avg: 0.5109, repo: "NeuML/atto-17m-8192d-embeddings" },
    { id: "atto-25m-384d", fam: "dense", params: "25M", paramsNum: 25000000, size: "97.1 MB", hidden: 384, proj: 128, dims: 384, layers: 12, vocab: "30K", pool: "Mean", arguana: 0.4879, nfcorpus: 0.3426, scifact: 0.6600, avg: 0.4968, repo: "NeuML/atto-25m-384d-embeddings" },
    { id: "atto-28m-8192d", fam: "dense", params: "28M", paramsNum: 28000000, size: "108.5 MB", hidden: 384, proj: 128, dims: 8192, layers: 12, vocab: "30K", pool: "Max", arguana: 0.5111, nfcorpus: 0.3461, scifact: 0.6843, avg: 0.5138, repo: "NeuML/atto-28m-8192d-embeddings" },
    // Sparse Atto
    { id: "atto-17m-8192d-sparse", fam: "sparse", params: "17M", paramsNum: 17000000, size: "67.8 MB", hidden: 384, proj: 128, dims: 8192, layers: 6, vocab: "30K", pool: "Splade (Max+ReLU)", arguana: 0.3981, nfcorpus: 0.3208, scifact: 0.6600, avg: 0.4596, repo: "NeuML/atto-17m-8192d-sparse-embeddings" },
    { id: "atto-28m-8192d-sparse", fam: "sparse", params: "28M", paramsNum: 28000000, size: "108.5 MB", hidden: 384, proj: 128, dims: 8192, layers: 12, vocab: "30K", pool: "Splade (Max+ReLU)", arguana: 0.3651, nfcorpus: 0.3292, scifact: 0.6618, avg: 0.4520, repo: "NeuML/atto-28m-8192d-sparse-embeddings" },
    // ColBERT Atto
    { id: "colbert-atto-840-8d", fam: "colbert", params: "840", paramsNum: 840, size: "4.7 KB", hidden: 4, proj: 2, dims: 8, layers: 1, vocab: "250", pool: "MaxSim (per-token)", arguana: 0.2143, nfcorpus: 0.2585, scifact: 0.4688, avg: 0.3139, repo: "NeuML/colbert-atto-840-8d" },
    { id: "colbert-atto-9k-16d", fam: "colbert", params: "9K", paramsNum: 9000, size: "37.3 KB", hidden: 8, proj: 8, dims: 16, layers: 1, vocab: "1K", pool: "MaxSim (per-token)", arguana: 0.2459, nfcorpus: 0.2902, scifact: 0.5604, avg: 0.3655, repo: "NeuML/colbert-atto-9k-16d" },
    { id: "colbert-atto-90k-32d", fam: "colbert", params: "90K", paramsNum: 90000, size: "354 KB", hidden: 48, proj: 16, dims: 32, layers: 1, vocab: "4K", pool: "MaxSim (per-token)", arguana: 0.3435, nfcorpus: 0.3263, scifact: 0.6663, avg: 0.4454, repo: "NeuML/colbert-atto-90k-32d" },
    { id: "colbert-atto-950k-128d", fam: "colbert", params: "950K", paramsNum: 950000, size: "3.6 MB", hidden: 128, proj: 32, dims: 128, layers: 4, vocab: "4K", pool: "MaxSim (per-token)", arguana: 0.4149, nfcorpus: 0.3352, scifact: 0.6946, avg: 0.4816, repo: "NeuML/colbert-atto-950k-128d" },
    { id: "colbert-atto-4m-384d", fam: "colbert", params: "4M", paramsNum: 4000000, size: "16.7 MB", hidden: 128, proj: 128, dims: 384, layers: 2, vocab: "30K", pool: "MaxSim (per-token)", arguana: 0.4157, nfcorpus: 0.3349, scifact: 0.6949, avg: 0.4818, repo: "NeuML/colbert-atto-4m-384d" },
    { id: "colbert-atto-14m-384d", fam: "colbert", params: "14M", paramsNum: 14000000, size: "56.4 MB", hidden: 384, proj: 128, dims: 384, layers: 6, vocab: "30K", pool: "MaxSim (per-token)", arguana: 0.4248, nfcorpus: 0.3483, scifact: 0.7057, avg: 0.4929, repo: "NeuML/colbert-atto-14m-384d" },
    { id: "colbert-atto-25m-384d", fam: "colbert", params: "25M", paramsNum: 25000000, size: "97.1 MB", hidden: 384, proj: 128, dims: 384, layers: 12, vocab: "30K", pool: "MaxSim (per-token)", arguana: 0.4395, nfcorpus: 0.3461, scifact: 0.7130, avg: 0.4995, repo: "NeuML/colbert-atto-25m-384d" },
    // Reference Baselines
    { id: "bert-hash-femto", fam: "baseline", params: "243K", paramsNum: 243000, size: "~1.0 MB", hidden: 128, proj: null, dims: 128, layers: 2, vocab: "30K", pool: "Mean (Hash)", arguana: 0.1964, nfcorpus: 0.1402, scifact: 0.2830, avg: 0.2065, repo: "NeuML/bert-hash-femto-embeddings" },
    { id: "bert-hash-pico", fam: "baseline", params: "442K", paramsNum: 442000, size: "~1.8 MB", hidden: 128, proj: null, dims: 128, layers: 2, vocab: "30K", pool: "Mean (Hash)", arguana: 0.2853, nfcorpus: 0.2075, scifact: 0.3912, avg: 0.2947, repo: "NeuML/bert-hash-pico-embeddings" },
    { id: "bert-hash-nano", fam: "baseline", params: "953K", paramsNum: 953000, size: "~3.8 MB", hidden: 128, proj: null, dims: 128, layers: 4, vocab: "30K", pool: "Mean (Hash)", arguana: 0.3828, nfcorpus: 0.2562, scifact: 0.5032, avg: 0.3807, repo: "NeuML/bert-hash-nano-embeddings" },
    { id: "all-MiniLM-L6-v2", fam: "baseline", params: "23M", paramsNum: 23000000, size: "~90.9 MB", hidden: 384, proj: null, dims: 384, layers: 6, vocab: "30K", pool: "Mean (BERT)", arguana: 0.4789, nfcorpus: 0.3089, scifact: 0.6527, avg: 0.4802, repo: "sentence-transformers/all-MiniLM-L6-v2" },
    { id: "DenseOn (Teacher)", fam: "baseline", params: "110M", paramsNum: 110000000, size: "~440 MB", hidden: 768, proj: null, dims: 768, layers: 12, vocab: "50K", pool: "Dense Teacher", arguana: 0.5408, nfcorpus: 0.3915, scifact: 0.7591, avg: 0.5638, repo: "lightonai/denseon" },
    { id: "LateOn (Baseline)", fam: "baseline", params: "110M", paramsNum: 110000000, size: "~440 MB", hidden: 768, proj: null, dims: 768, layers: 12, vocab: "50K", pool: "ColBERT Ref", arguana: 0.4979, nfcorpus: 0.3802, scifact: 0.7609, avg: 0.5463, repo: "lightonai/lateon" },
    { id: "SlideOn (Baseline)", fam: "baseline", params: "174M", paramsNum: 174000000, size: "~696 MB", hidden: 768, proj: null, dims: 768, layers: 12, vocab: "50K", pool: "Sparse Ref", arguana: 0.4655, nfcorpus: 0.3863, scifact: 0.7529, avg: 0.5349, repo: "lightonai/slideon" }
  ];

  const I18N = {
    en: {
      famLabels: { dense: "DENSE", sparse: "SPARSE", colbert: "COLBERT", baseline: "REF" },
      docsUnit: "docs",
      openCard: "Open HF Model Card ↗",
      layersUnit: "L",
      storageDense: (mb, docs, dims) => `~${mb} MB raw FP32 vectors for ${docs.toLocaleString()} docs (${dims}d × 4 B/doc; INT8 cuts ~4×)`,
      storageSparse: (mb, docs) => `~${mb} MB estimated sparse postings for ${docs.toLocaleString()} docs (8192d latent space; stores only active non-zero slots)`,
      storageColbert: (mb, docs, dims) => `~${mb} MB raw FP32 token vectors for ${docs.toLocaleString()} docs (assuming ~100 tokens/doc × ${dims}d; quantize or use as reranker!)`,
      notes: {
        dense: "Single-vector semantic search. Think compact in hidden space, expand wide right before pooling.",
        sparse: "Operates in an 8192d learned latent space via SpladePooling (Max + ReLU) — no giant 30K–50K vocabulary output head.",
        colbert: "Token-level late interaction (MaxSim). Remember: tiny model weights do not mean tiny index storage — shines as a second-stage reranker!",
        baseline: "Reference baseline from the official NeuML Atto BEIR evaluation table (ArguAna, NFCorpus, SciFact)."
      },
      poolModes: {
        mean: {
          title: "Conventional Mean Pooling (384d)",
          scoreLabel: "Signal Dilution Risk: HIGH",
          copy: "Averages all 28 tokens together. Because unrelated context sentences outnumber the 3–4 matching keywords, the migraine/caffeine signal gets blurred toward the document's average topic.",
          meta: "STORAGE: 1 vector/doc (1.5 KB @ 384d FP32) · BEST FOR: short, single-topic snippets"
        },
        max: {
          title: "Atto Wide Max Pooling (2048d / 8192d)",
          scoreLabel: "Peak Preservation: STRONG",
          copy: "Each of the 2048–8192 dimensions acts like a specialized feature detector that takes the MAX across the whole passage. Even a single strong phrase ('caffeine constricts blood vessels') stays razor-sharp without getting averaged away.",
          meta: "STORAGE: 1 vector/doc (8–32 KB FP32; ~2–8 KB INT8) · HOW ATTO-90K HITS 0.4257 WITH 32D HIDDEN"
        },
        sparse: {
          title: "Atto Latent Sparse (8192d Max + ReLU)",
          scoreLabel: "Active Dimensions: SPARSE (~90% Dense Quality)",
          copy: "Applies Max Pooling + ReLU across 8192 learned latent dimensions. Noise dimensions clamp cleanly to 0.00 so inverted-index engines only store and score active semantic concepts.",
          meta: "STORAGE: Only non-zero slots stored · NO 30K–50K VOCAB HEAD NEEDED (txtai 9.0+ / SparseEncoder)"
        },
        colbert: {
          title: "ColBERT Late Interaction (Token MaxSim)",
          scoreLabel: "Granularity: MAXIMUM (Token-to-Token)",
          copy: "Refuses to compress the document into one vector. Keeps an 8d–384d vector for every token, then scores each query token against its single best matching document token (MaxSim). Even 840 parameters reach 0.3139!",
          meta: "STORAGE: Per-token vectors (N tokens × d) · IDEAL FOR: Reranking top-K candidates in RAG"
        }
      }
    },
    "zh-hant": {
      famLabels: { dense: "密集 Dense", sparse: "稀疏 Sparse", colbert: "ColBERT", baseline: "基準線" },
      docsUnit: "篇文件",
      openCard: "開啟 HF 模型卡 ↗",
      layersUnit: "層",
      storageDense: (mb, docs, dims) => `約 ${mb} MB 原始 FP32 向量（${docs.toLocaleString()} 篇文件 × ${dims} 維 × 4B；INT8 量化可再縮約 4 倍）`,
      storageSparse: (mb, docs) => `約 ${mb} MB 估計稀疏倒排索引（${docs.toLocaleString()} 篇文件；8192 維潛在空間僅儲存非零啟動維度）`,
      storageColbert: (mb, docs, dims) => `約 ${mb} MB 原始 FP32 詞元向量（${docs.toLocaleString()} 篇 × 假設每篇 100 tokens × ${dims} 維；建議搭配量化或作二階段 Reranker）`,
      notes: {
        dense: "單向量語意搜尋。核心心法：內部用超窄隱藏層思考，輸出前再一次展開成高維向量搭配 Max Pooling。",
        sparse: "透過 SpladePooling（Max + ReLU）在 8192 維學習潛在空間做稀疏檢索，不需承擔 30K–50K 詞表大小的輸出頭。",
        colbert: "詞元級延遲互動（MaxSim）。注意：模型權重極小不等於索引體積極小，實戰最適合當作 RAG 第二階段精排（Reranker）！",
        baseline: "官方 NeuML Atto BEIR 基準評測對照模型（ArguAna、NFCorpus、SciFact 平均 nDCG@10）。"
      },
      poolModes: {
        mean: {
          title: "傳統 Mean Pooling 平均池化（384 維）",
          scoreLabel: "關鍵訊號稀釋風險：高",
          copy: "把整段 28 個詞元的向量全部取平均。當「睡眠、補水」等無關句子比「咖啡因收縮血管、緩解偏頭痛」更長時，真正命中的語意訊號會被稀釋、抹平。",
          meta: "索引體積：每篇 1 條向量（384d FP32 約 1.5 KB） · 適合主題單純的短句"
        },
        max: {
          title: "Atto 寬維度 Max Pooling（2048 / 8192 維）",
          scoreLabel: "局部峰值保留度：強",
          copy: "把 2048～8192 個維度想像成數千個專屬偵測器，每個維度只保留整篇文章中「最強的峰值訊號」。就算關鍵詞只出現一次，也不會被其他句子平均掉！",
          meta: "索引體積：每篇 1 條向量（FP32 約 8–32 KB；INT8 約 2–8 KB） · 90K 參數靠 32d 隱藏層拿 0.4257 的關鍵"
        },
        sparse: {
          title: "Atto 潛在稀疏空間（8192 維 Max + ReLU）",
          scoreLabel: "非零啟動維度：稀疏（保留約 90% 密集精度）",
          copy: "在 8192 維學習潛在空間做 Max Pooling 後接 ReLU，無關概念直接歸零（0.00）。倒排索引只存真正亮起的語意特徵，完全省去 30K–50K 詞表輸出層。",
          meta: "索引體積：只儲存非零項目 · 支援 txtai 9.0+ 與 Sentence-Transformers SparseEncoder"
        },
        colbert: {
          title: "ColBERT 延遲互動（Token MaxSim）",
          scoreLabel: "比對細緻度：最高（詞元對詞元）",
          copy: "不硬把整篇文章壓成一條向量，而是為每個詞元保留 8d–384d 向量，查詢時把每個問題詞元對齊文章裡最像的那個詞元（MaxSim）。連 840 參數都能拿到 0.3139！",
          meta: "索引體積：每個詞元各存 1 條向量（N tokens × d） · 最適合用於 RAG 候選結果精排"
        }
      }
    },
    "zh-hans": {
      famLabels: { dense: "稠密 Dense", sparse: "稀疏 Sparse", colbert: "ColBERT", baseline: "基线" },
      docsUnit: "篇文档",
      openCard: "打开 HF 模型卡 ↗",
      layersUnit: "层",
      storageDense: (mb, docs, dims) => `约 ${mb} MB 原始 FP32 向量（${docs.toLocaleString()} 篇文档 × ${dims} 维 × 4B；INT8 量化可再缩约 4 倍）`,
      storageSparse: (mb, docs) => `约 ${mb} MB 估计稀疏倒排索引（${docs.toLocaleString()} 篇文档；8192 维潜在空间仅存储非零激活维度）`,
      storageColbert: (mb, docs, dims) => `约 ${mb} MB 原始 FP32 词元向量（${docs.toLocaleString()} 篇 × 假设每篇 100 tokens × ${dims} 维；建议配合量化或作二阶段 Reranker）`,
      notes: {
        dense: "单向量语义检索。核心思路：内部用极窄隐藏层思考，输出前再一次性展开为高维向量并做 Max Pooling。",
        sparse: "通过 SpladePooling（Max + ReLU）在 8192 维学习潜在空间执行稀疏检索，无需承担 30K–50K 词表大小的巨大输出头。",
        colbert: "词元级延迟交互（MaxSim）。注意：模型权重极小不等于索引体积极小，实战中最适合作为 RAG 第二阶段重排器（Reranker）！",
        baseline: "官方 NeuML Atto BEIR 基准评测对照模型（ArguAna、NFCorpus、SciFact 平均 nDCG@10）。"
      },
      poolModes: {
        mean: {
          title: "传统 Mean Pooling 平均池化（384 维）",
          scoreLabel: "关键信号稀释风险：高",
          copy: "将整段 28 个词元的向量全部求平均。当“睡眠、补水”等无关句子比“咖啡因收缩血管、缓解偏头痛”更长时，真正命中的语义信号会被稀释、抹平。",
          meta: "索引体积：每篇 1 条向量（384d FP32 约 1.5 KB） · 适合主题单一的短句"
        },
        max: {
          title: "Atto 宽维度 Max Pooling（2048 / 8192 维）",
          scoreLabel: "局部峰值保留度：强",
          copy: "把 2048～8192 个维度想象成数千个专属探测器，每个维度只保留整篇文章中“最强的峰值信号”。哪怕关键词只出现一次，也不会被其他句子平均掉！",
          meta: "索引体积：每篇 1 条向量（FP32 约 8–32 KB；INT8 约 2–8 KB） · 90K 参数凭 32d 隐藏层拿到 0.4257 的秘诀"
        },
        sparse: {
          title: "Atto 潜在稀疏空间（8192 维 Max + ReLU）",
          scoreLabel: "非零激活维度：稀疏（保留约 90% 稠密精度）",
          copy: "在 8192 维学习潜在空间做 Max Pooling 后接 ReLU，无关概念直接归零（0.00）。倒排索引只存真正激活的语义特征，彻底省去 30K–50K 词表输出层。",
          meta: "索引体积：仅存储非零项 · 支持 txtai 9.0+ 与 Sentence-Transformers SparseEncoder"
        },
        colbert: {
          title: "ColBERT 延迟交互（Token MaxSim）",
          scoreLabel: "匹配细粒度：最高（词元对词元）",
          copy: "不硬把整篇文章压成一条向量，而是为每个词元保留 8d–384d 向量，查询时把每个问题词元与文章里最相似的词元逐一对齐（MaxSim）。仅 840 参数也能拿到 0.3139！",
          meta: "索引体积：每个词元各存 1 条向量（N tokens × d） · 最适合用于 RAG 候选结果精排"
        }
      }
    }
  };

  function buildSnippet(m) {
    if (m.fam === "sparse") {
      return `import txtai\n# Requires txtai 9.0+ (or Sentence-Transformers SparseEncoder)\nembeddings = txtai.Embeddings(sparse="${m.repo}", content=True)\nembeddings.index(["Your domain documents..."])\nprint(embeddings.search("your semantic query"))`;
    }
    if (m.fam === "colbert") {
      return `from sentence_transformers import MultiVectorEncoder\n# Sentence-Transformers v6.0+ (or txtai 9.0+ Reranker)\nmodel = MultiVectorEncoder("${m.repo}", trust_remote_code=True)\nq_emb = model.encode_query("your semantic query")\nd_emb = model.encode_document(["Candidate doc A", "Candidate doc B"])\nprint(model.similarity(q_emb, d_emb))  # MaxSim score`;
    }
    if (m.fam === "baseline") {
      return `from sentence_transformers import SentenceTransformer\n# Reference baseline model (${m.params} params · ${m.dims}d)\nmodel = SentenceTransformer("${m.repo}")\nvecs = model.encode(["Your domain text"])\nprint(vecs.shape)`;
    }
    return `import txtai\n# Apache-2.0 · ${m.params} params · ${m.size} on disk · ${m.dims}d ${m.pool} pooling\nembeddings = txtai.Embeddings(\n    path="${m.repo}",\n    content=True,\n    vectors={"trust_remote_code": True}\n)\nembeddings.index(["Your domain documents..."])\nprint(embeddings.search("your semantic query"))`;
  }

  function estimateStorageMB(m, docs) {
    if (m.fam === "colbert") {
      // Assume 100 tokens/doc * dims * 4 bytes (FP32)
      return ((docs * 100 * m.dims * 4) / (1024 * 1024)).toFixed(1);
    }
    if (m.fam === "sparse") {
      // Roughly ~120 active non-zero (index uint16 + weight float16 = 4B) per doc
      return ((docs * 120 * 4) / (1024 * 1024)).toFixed(1);
    }
    // Dense single vector: dims * 4 bytes (FP32)
    return ((docs * m.dims * 4) / (1024 * 1024)).toFixed(1);
  }

  function initExplorer(root) {
    const lang = root.getAttribute("data-lang") || "en";
    const t = I18N[lang] || I18N.en;
    const tbody = root.querySelector("[data-atto-tbody]");
    const filterBtns = Array.from(root.querySelectorAll("[data-atto-filter]"));
    const presetBtns = Array.from(root.querySelectorAll("[data-atto-preset]"));
    const slider = root.querySelector("[data-atto-docs]");
    const docsLabel = root.querySelector("[data-atto-docs-val]");
    if (!tbody) return;

    let activeFilter = "all";
    let selectedId = "atto-90k-2048d";

    function renderInspector() {
      const m = MODELS.find(x => x.id === selectedId) || MODELS[2];
      const docs = slider ? Number(slider.value) : 10000;
      if (docsLabel) docsLabel.textContent = `${docs.toLocaleString()} ${t.docsUnit}`;

      const set = (k, v) => {
        const el = root.querySelector(`[data-atto-insp="${k}"]`);
        if (el) el.textContent = v;
      };
      set("name", m.repo);
      const link = root.querySelector("[data-atto-insp-link]");
      if (link) {
        link.href = `https://huggingface.co/${m.repo}`;
        link.textContent = t.openCard;
      }
      set("params", `${m.params}`);
      set("size", m.size);
      set("arch", `${m.hidden}d → ${m.dims}d`);
      set("archSub", `${m.layers}${t.layersUnit} · vocab ${m.vocab} · ${m.pool}`);
      set("beir", m.avg.toFixed(4));
      set("beirSub", `A:${m.arguana.toFixed(3)} · N:${m.nfcorpus.toFixed(3)} · S:${m.scifact.toFixed(3)}`);
      const vsMini = ((m.avg / 0.4802) * 100).toFixed(1);
      set("ratio", `${vsMini}%`);
      const paramRatio = m.paramsNum < 23000000
        ? `${Math.round(23000000 / m.paramsNum)}× smaller`
        : `${(m.paramsNum / 23000000).toFixed(1)}× larger`;
      set("ratioSub", `vs MiniLM 23M (${paramRatio})`);

      const mb = estimateStorageMB(m, docs);
      const storageEl = root.querySelector("[data-atto-storage]");
      if (storageEl) {
        if (m.fam === "colbert") storageEl.textContent = t.storageColbert(mb, docs, m.dims);
        else if (m.fam === "sparse") storageEl.textContent = t.storageSparse(mb, docs);
        else storageEl.textContent = t.storageDense(mb, docs, m.dims);
      }

      const codeEl = root.querySelector("[data-atto-code]");
      if (codeEl) codeEl.textContent = buildSnippet(m);

      const noteEl = root.querySelector("[data-atto-note]");
      if (noteEl) noteEl.textContent = t.notes[m.fam] || "";
    }

    function renderTable() {
      const list = activeFilter === "all" ? MODELS : MODELS.filter(m => m.fam === activeFilter);
      if (!list.some(m => m.id === selectedId) && list.length) {
        selectedId = list[0].id;
      }
      tbody.innerHTML = "";
      list.forEach(m => {
        const tr = document.createElement("tr");
        if (m.id === selectedId) tr.className = "is-selected";
        tr.tabIndex = 0;
        const pct = Math.max(8, Math.min(100, Math.round((m.avg / 0.58) * 100)));
        tr.innerHTML = `
          <td><span class="atto-model-name">${m.id}</span><span class="atto-fam-tag">${t.famLabels[m.fam]}</span></td>
          <td class="atto-num">${m.params}</td>
          <td class="atto-num">${m.size}</td>
          <td class="atto-num">${m.hidden}→${m.dims}d</td>
          <td class="atto-num">${m.vocab}</td>
          <td class="atto-num atto-bar-cell"><span class="atto-bar-track"><span class="atto-bar-fill" style="width:${pct}%"></span></span><strong>${m.avg.toFixed(4)}</strong></td>
        `;
        const selectRow = () => {
          selectedId = m.id;
          presetBtns.forEach(b => b.setAttribute("aria-pressed", "false"));
          renderTable();
          renderInspector();
        };
        tr.addEventListener("click", selectRow);
        tr.addEventListener("keydown", e => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            selectRow();
          }
        });
        tbody.appendChild(tr);
      });
      renderInspector();
    }

    filterBtns.forEach(btn => {
      btn.addEventListener("click", () => {
        activeFilter = btn.getAttribute("data-atto-filter") || "all";
        filterBtns.forEach(b => b.setAttribute("aria-pressed", String(b === btn)));
        presetBtns.forEach(b => b.setAttribute("aria-pressed", "false"));
        renderTable();
      });
    });

    presetBtns.forEach(btn => {
      btn.addEventListener("click", () => {
        const targetId = btn.getAttribute("data-atto-preset");
        if (!targetId) return;
        activeFilter = "all";
        selectedId = targetId;
        filterBtns.forEach(b => b.setAttribute("aria-pressed", String(b.getAttribute("data-atto-filter") === "all")));
        presetBtns.forEach(b => b.setAttribute("aria-pressed", String(b === btn)));
        renderTable();
      });
    });

    if (slider) {
      slider.addEventListener("input", renderInspector);
    }

    renderTable();
  }

  // ── LAB 02: POOLING & LATE INTERACTION SIMULATOR ──
  const SIM_CASES = [
    {
      id: "medical",
      query: {
        en: "Can caffeine help relieve migraine headaches?",
        "zh-hant": "咖啡因有助於緩解偏頭痛嗎？ (Query: caffeine relieve migraine)",
        "zh-hans": "咖啡因有助于缓解偏头痛吗？ (Query: caffeine relieve migraine)"
      },
      tokens: [
        { w: "Consistent", s: 0 }, { w: "sleep", s: 0 }, { w: "schedules", s: 0 }, { w: "and", s: 0 },
        { w: "daily", s: 0 }, { w: "hydration", s: 0 }, { w: "reduce", s: 1 }, { w: "fatigue.", s: 0 },
        { w: "In", s: 0 }, { w: "acute", s: 1 }, { w: "migraine", s: 2 }, { w: "episodes,", s: 1 },
        { w: "moderate", s: 0 }, { w: "caffeine", s: 2 }, { w: "constricts", s: 1 }, { w: "dilated", s: 0 },
        { w: "blood", s: 0 }, { w: "vessels", s: 0 }, { w: "and", s: 0 }, { w: "relieves", s: 2 },
        { w: "headache", s: 2 }, { w: "pain.", s: 1 }, { w: "However,", s: 0 }, { w: "excessive", s: 0 },
        { w: "evening", s: 0 }, { w: "intake", s: 0 }, { w: "disrupts", s: 0 }, { w: "REM", s: 0 }
      ],
      dims: {
        mean: [
          { n: "dim[041] sleep/rest", v: 64, m: true },
          { n: "dim[112] hydration", v: 52, m: true },
          { n: "dim[208] migraine", v: 26, m: false },
          { n: "dim[275] caffeine", v: 24, m: false },
          { n: "dim[330] pain relief", v: 29, m: false }
        ],
        max: [
          { n: "dim[0142] sleep/rest", v: 78, m: true },
          { n: "dim[0891] migraine", v: 95, m: false },
          { n: "dim[1404] caffeine", v: 93, m: false },
          { n: "dim[1772] vasoconstrict", v: 86, m: false },
          { n: "dim[1998] pain relief", v: 91, m: false }
        ],
        sparse: [
          { n: "lat[0142] sleep/rest", v: 0, m: true },
          { n: "lat[0891] migraine", v: 94, m: false },
          { n: "lat[1404] caffeine", v: 91, m: false },
          { n: "lat[3210] hydration", v: 0, m: true },
          { n: "lat[7840] pain relief", v: 88, m: false }
        ],
        colbert: [
          { n: "caffeine ↔ caffeine", v: 98, m: false },
          { n: "relieve ↔ relieves", v: 96, m: false },
          { n: "migraine ↔ migraine", v: 99, m: false },
          { n: "headaches ↔ headache", v: 95, m: false },
          { n: "context ↔ acute/pain", v: 82, m: false }
        ]
      }
    },
    {
      id: "code",
      query: {
        en: "How does PostgreSQL VACUUM reclaim dead tuples?",
        "zh-hant": "PostgreSQL VACUUM 如何回收 dead tuples？",
        "zh-hans": "PostgreSQL VACUUM 如何回收 dead tuples？"
      },
      tokens: [
        { w: "Release", s: 0 }, { w: "17.2", s: 0 }, { w: "improves", s: 0 }, { w: "JSON", s: 0 },
        { w: "logging,", s: 0 }, { w: "TLS", s: 0 }, { w: "ciphers,", s: 0 }, { w: "and", s: 0 },
        { w: "dashboard", s: 0 }, { w: "metrics.", s: 0 }, { w: "Under", s: 0 }, { w: "MVCC,", s: 1 },
        { w: "PostgreSQL", s: 2 }, { w: "VACUUM", s: 2 }, { w: "scans", s: 1 }, { w: "heap", s: 1 },
        { w: "pages", s: 1 }, { w: "to", s: 0 }, { w: "reclaim", s: 2 }, { w: "dead", s: 2 },
        { w: "tuples", s: 2 }, { w: "left", s: 0 }, { w: "by", s: 0 }, { w: "UPDATE", s: 1 },
        { w: "and", s: 0 }, { w: "DELETE", s: 1 }, { w: "before", s: 0 }, { w: "wraparound.", s: 1 }
      ],
      dims: {
        mean: [
          { n: "dim[018] release notes", v: 66, m: true },
          { n: "dim[092] TLS/logging", v: 55, m: true },
          { n: "dim[184] PostgreSQL", v: 31, m: false },
          { n: "dim[249] VACUUM/MVCC", v: 27, m: false },
          { n: "dim[361] dead tuples", v: 24, m: false }
        ],
        max: [
          { n: "dim[0310] release notes", v: 74, m: true },
          { n: "dim[2104] PostgreSQL", v: 96, m: false },
          { n: "dim[4412] VACUUM/MVCC", v: 94, m: false },
          { n: "dim[6022] reclaim space", v: 90, m: false },
          { n: "dim[7911] dead tuples", v: 95, m: false }
        ],
        sparse: [
          { n: "lat[0310] release notes", v: 0, m: true },
          { n: "lat[2104] PostgreSQL", v: 95, m: false },
          { n: "lat[4412] VACUUM/MVCC", v: 92, m: false },
          { n: "lat[5190] TLS/logging", v: 0, m: true },
          { n: "lat[7911] dead tuples", v: 91, m: false }
        ],
        colbert: [
          { n: "PostgreSQL ↔ PostgreSQL", v: 99, m: false },
          { n: "VACUUM ↔ VACUUM", v: 99, m: false },
          { n: "reclaim ↔ reclaim", v: 97, m: false },
          { n: "dead ↔ dead", v: 98, m: false },
          { n: "tuples ↔ tuples", v: 98, m: false }
        ]
      }
    }
  ];

  function initPoolingSim(root) {
    const lang = root.getAttribute("data-lang") || "en";
    const t = (I18N[lang] || I18N.en).poolModes;
    const modeBtns = Array.from(root.querySelectorAll("[data-atto-mode]"));
    const caseBtns = Array.from(root.querySelectorAll("[data-atto-case]"));
    const qEl = root.querySelector("[data-atto-sim-query]");
    const tokWrap = root.querySelector("[data-atto-sim-tokens]");
    const vecWrap = root.querySelector("[data-atto-sim-vecs]");
    const titleEl = root.querySelector("[data-atto-sim-title]");
    const scoreEl = root.querySelector("[data-atto-sim-score]");
    const copyEl = root.querySelector("[data-atto-sim-copy]");
    const metaEl = root.querySelector("[data-atto-sim-meta]");
    if (!tokWrap || !vecWrap) return;

    let activeCase = SIM_CASES[0].id;
    let activeMode = "max";

    function render() {
      const c = SIM_CASES.find(x => x.id === activeCase) || SIM_CASES[0];
      const info = t[activeMode] || t.max;

      if (qEl) qEl.textContent = c.query[lang] || c.query.en;
      if (titleEl) titleEl.textContent = info.title;
      if (scoreEl) scoreEl.textContent = info.scoreLabel;
      if (copyEl) copyEl.textContent = info.copy;
      if (metaEl) metaEl.textContent = info.meta;

      tokWrap.innerHTML = "";
      c.tokens.forEach(tok => {
        const span = document.createElement("span");
        let cls = "atto-tok";
        if (activeMode === "mean") {
          // Mean pooling treats every token equally (slight warm tint everywhere)
          cls += tok.s >= 2 ? " is-warm" : "";
        } else if (activeMode === "max" || activeMode === "sparse") {
          if (tok.s === 2) cls += " is-hot";
          else if (tok.s === 1) cls += " is-warm";
        } else if (activeMode === "colbert") {
          if (tok.s >= 1) cls += tok.s === 2 ? " is-hot" : " is-warm";
        }
        span.className = cls;
        span.textContent = tok.w;
        tokWrap.appendChild(span);
      });

      vecWrap.innerHTML = "";
      (c.dims[activeMode] || []).forEach(d => {
        const row = document.createElement("div");
        row.className = "atto-dim-row";
        row.innerHTML = `
          <span class="atto-dim-name">${d.n}</span>
          <span class="atto-dim-track"><span class="atto-dim-fill${d.m ? " is-muted" : ""}" style="width:${d.v}%"></span></span>
          <span class="atto-dim-val">${(d.v / 100).toFixed(2)}</span>
        `;
        vecWrap.appendChild(row);
      });
    }

    modeBtns.forEach(btn => {
      btn.addEventListener("click", () => {
        activeMode = btn.getAttribute("data-atto-mode") || "max";
        modeBtns.forEach(b => b.setAttribute("aria-pressed", String(b === btn)));
        render();
      });
    });

    caseBtns.forEach(btn => {
      btn.addEventListener("click", () => {
        activeCase = btn.getAttribute("data-atto-case") || SIM_CASES[0].id;
        caseBtns.forEach(b => b.setAttribute("aria-pressed", String(b === btn)));
        render();
      });
    });

    render();
  }

  function boot() {
    document.querySelectorAll("[data-atto-explorer]").forEach(initExplorer);
    document.querySelectorAll("[data-atto-pooling]").forEach(initPoolingSim);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
