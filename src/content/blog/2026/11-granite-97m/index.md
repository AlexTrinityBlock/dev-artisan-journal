---
title: "IBM Granite 97M Explained Simply: The 93 MB Multilingual Embedding Model That Reads 64-Page Docs"
description: "A plain-English, deeply verified guide to Hugging Face's ibm-granite/granite-embedding-97m-multilingual-r2 — with two interactive HTML/CSS/JS labs, monochrome architecture diagrams, official IBM benchmarks, and copy-paste quickstarts."
pubDate: 2026-11-30T01:03:36+01:00
category: "AI"
tags: ["Granite", "Embeddings", "Hugging Face", "RAG", "ModernBERT", "Multilingual"]
keywords: ["IBM Granite 97M", "granite-embedding-97m-multilingual-r2", "Multilingual Embeddings", "MTEB Multilingual", "ModernBERT", "Long-Context RAG", "Hugging Face", "MLOps", "AI Engineer", "Production AI"]
featured: false
author: "Alex.Hsiao"
readTime: "11 min read"
cardImage: "./cover.webp"
cardImageAlt: "Official IBM Granite Embedding Multilingual R2 launch banner highlighting the 97M Compact model scoring 60.3 on MTEB Multilingual (+9.4 points, best sub-100M worldwide) with 32,768-token context and 200+ languages under Apache 2.0"
---

# IBM Granite 97M Explained Simply: The 93 MB Multilingual Embedding Model That Reads 64-Page Docs

If you spotted **`ibm-granite/granite-embedding-97m-multilingual-r2`** trending on Hugging Face and wondered *"Wait — what can a tiny 97-million-parameter AI model possibly do in the era of 400B-parameter giants?"*, start by clearing up one common mix-up: **Granite 97M is not a chatbot. It is a super-fast, multilingual semantic librarian.**

Imagine a giant LLM (like Claude, Gemini, or GPT) as a brilliant professor who writes essays and reasons through problems. Before that professor can answer a question about your company's 500,000 internal PDFs, support tickets, and code repositories, someone has to sprint into the archives and pull the exact three relevant pages — whether the question is asked in English and the answer is buried inside a Japanese wiki or a Python file. **That librarian is an embedding model**, and **Granite Embedding 97M Multilingual R2** is the #1 open-source multilingual embedding model under 100M parameters worldwide.

<div class="g97-tldr">
  <span class="g97-tldr-kicker">30-SECOND TL;DR // WHY GRANITE 97M MATTERS</span>
  <h3 class="g97-tldr-title">One Sentence Summary</h3>
  <p>Released by IBM on April 29, 2026 under the <strong>Apache 2.0 license</strong> (with zero non-commercial MS-MARCO data), <code>granite-embedding-97m-multilingual-r2</code> turns any text or code snippet up to <strong>32,768 tokens (~64 pages)</strong> across <strong>200+ languages</strong> into a compact <strong>384-dimensional vector</strong>, hits <strong>60.3 on MTEB Multilingual Retrieval</strong> (+9.4 points over <code>multilingual-e5-small</code>), and shrinks to just <strong>93.7 MB</strong> in official INT8 ONNX/OpenVINO format — small enough to run locally on a laptop CPU or edge box.</p>
</div>

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://huggingface.co/ibm-granite/granite-embedding-97m-multilingual-r2">Hugging Face Model Card (97M R2)</a> · <a href="https://huggingface.co/blog/ibm-granite/granite-embedding-multilingual-r2">Official IBM Launch Blog</a> · <a href="https://arxiv.org/abs/2605.13521">Research Paper (arXiv:2605.13521)</a> · <a href="https://github.com/ibm-granite/granite-embedding-models">GitHub Repository</a> · <a href="https://www.ibm.com/granite/docs/models/embedding/">IBM Granite Docs</a> · <a href="https://huggingface.co/spaces/mteb/leaderboard">MTEB Leaderboard</a></p>

Before diving into the architecture, play with **Interactive Lab 01** below. Toggle between Granite 97M's real Hugging Face weights (`INT8 ONNX`, `Q8_0 GGUF`, `BF16 SafeTensors`, `FP32 ONNX`, or the `311M` sibling) and drag the document slider to see exact download size, vector database RAM, H100 indexing time, and hardware fit.

<section class="g97-lab" data-g97-calc data-lang="en" aria-labelledby="g97-lab1-title">
  <div class="g97-lab-head">
    <div>
      <span class="g97-lab-kicker">LIVE INTERACTIVE LAB // 01 · FOOTPRINT &amp; VECTOR-DB CALCULATOR</span>
      <h3 class="g97-lab-title" id="g97-lab1-title">What Does "97M Parameters + 384 Dimensions" Actually Cost?</h3>
      <p class="g97-lab-sub">All file sizes and H100 throughputs are pulled directly from the official Hugging Face repository and <code>arXiv:2605.13521</code>.</p>
    </div>
    <span class="g97-lab-badge">INTERACTIVE · HTML/CSS/JS</span>
  </div>
  <span class="g97-section-label">1. Select Model &amp; Quantization Format</span>
  <div class="g97-chip-row" role="group" aria-label="Select model quantization">
    <button type="button" class="g97-chip" data-g97-model="int8" aria-pressed="true">97M · INT8 ONNX (93.7 MB)</button>
    <button type="button" class="g97-chip" data-g97-model="gguf" aria-pressed="false">97M · GGUF Q8_0 (109.7 MB)</button>
    <button type="button" class="g97-chip" data-g97-model="bf16" aria-pressed="false">97M · BF16 PyTorch (185.9 MB)</button>
    <button type="button" class="g97-chip" data-g97-model="fp32" aria-pressed="false">97M · FP32 ONNX (371.9 MB)</button>
    <button type="button" class="g97-chip" data-g97-model="m311" aria-pressed="false">Compare: 311M · BF16 (~593 MB)</button>
  </div>
  <div class="g97-controls-grid">
    <div>
      <div class="g97-slider-head">
        <span class="g97-section-label">2. Document Corpus Size</span>
        <span class="g97-slider-val" data-g97-docs-val>1M docs</span>
      </div>
      <input type="range" class="g97-range" data-g97-docs min="0" max="7" step="1" value="5" aria-label="Document corpus size" />
      <div class="g97-range-ticks"><span>10K</span><span>50K</span><span>100K</span><span>250K</span><span>500K</span><span>1M</span><span>5M</span><span>10M</span></div>
    </div>
    <div>
      <span class="g97-section-label">3. Vector Index Precision</span>
      <div class="g97-chip-row" role="group" aria-label="Vector index precision">
        <button type="button" class="g97-chip" data-g97-prec="4" aria-pressed="true">FP32 (4 B/dim)</button>
        <button type="button" class="g97-chip" data-g97-prec="2" aria-pressed="false">FP16 (2 B/dim)</button>
        <button type="button" class="g97-chip" data-g97-prec="1" aria-pressed="false">INT8 (1 B/dim)</button>
      </div>
    </div>
  </div>
  <div class="g97-metrics-grid">
    <div class="g97-metric g97-metric--ink">
      <span class="g97-metric-k">Model Download</span>
      <span class="g97-metric-v" data-g97-out="size">—</span>
      <p class="g97-metric-note" data-g97-out="size-note">—</p>
    </div>
    <div class="g97-metric">
      <span class="g97-metric-k">Vector Index RAM</span>
      <span class="g97-metric-v" data-g97-out="idx">—</span>
      <p class="g97-metric-note" data-g97-out="idx-note">—</p>
    </div>
    <div class="g97-metric">
      <span class="g97-metric-k">1× H100 Index Time</span>
      <span class="g97-metric-v" data-g97-out="time">—</span>
      <p class="g97-metric-note" data-g97-out="time-note">—</p>
    </div>
    <div class="g97-metric">
      <span class="g97-metric-k">MTEB Multilingual</span>
      <span class="g97-metric-v" data-g97-out="mteb">—</span>
      <p class="g97-metric-note" data-g97-out="mteb-note">—</p>
    </div>
  </div>
  <div class="g97-bars-box">
    <span class="g97-section-label">Raw Vector Storage Comparison (Same Document Count)</span>
    <div data-g97-bars></div>
  </div>
  <div class="g97-fit-strip" data-g97-fit aria-label="Hardware compatibility"></div>
  <p class="g97-analogy" data-g97-analogy></p>
  <div class="g97-lab-foot">
    <span>LAB 01 · VERIFIED HF WEIGHT SIZES &amp; H100 THROUGHPUT</span>
    <span>384-DIM = 2× SMALLER THAN 768-DIM · 4× SMALLER THAN 1536-DIM</span>
  </div>
</section>

---

## 1. The Secret Inside "97M Parameters": Only 28.3M Actually Run Per Token

When most developers hear "97 million parameters," they assume every token has to multiply through 97 million weights. **That is not what happens inside Granite 97M — and understanding why explains both its blazing speed and its multilingual superpower.**

According to the official `config.json` and Table 1 of IBM's paper (`arXiv:2605.13521`), Granite 97M contains exactly **`97,441,152` parameters**, split cleanly into two wildly different halves:

1. **`69.12M` parameters (71%) live inside the 180,000-token vocabulary lookup table** (`180,000 × 384`). Think of this as a massive 200-language dictionary sitting in memory. When a word arrives, the model does **one instant `O(1)` table lookup** — virtually zero math!
2. **Only `28.32M` parameters (29%) make up the 12 active ModernBERT transformer layers** (`hidden_size = 384`, `12 attention heads`, `SiLU` activation, `intermediate_size = 1536`). That tiny 28.3M core is the *only* part performing matrix multiplications on every token.

And how did IBM make a 28.3M-active-parameter encoder read **32,768 tokens** (64× longer than the old 512-token R1 model) without choking on quadratic attention? Through **ModernBERT's 3:1 Alternating Attention** (`global_attn_every_n_layers = 3`):

- Only **4 layers** (`L0, L3, L6, L9`) run full **Global Attention** across all 32,768 tokens (using Rotary Position Embeddings with `global_rope_theta = 150,000`).
- The other **8 layers** (`L1, L2, L4, L5, L7, L8, L10, L11`) run an ultra-fast **Local Sliding Window Attention** of just **128 tokens** (`local_rope_theta = 160,000`).

<figure class="mfig-fig">
  <figcaption>
    <div class="mfig-tag">FIG 01 // ARCHITECTURE ANATOMY</div>
    <div class="mfig-fig-title">Why Granite 97M Feels Like a 28M Model at Runtime</div>
    <p class="mfig-fig-sub">71% of the weights belong to the O(1) 180K multilingual dictionary; only 12 alternating ModernBERT layers (28.3M active params) compute on every token.</p>
  </figcaption>
  <div class="mfig-scroll">
    <svg class="mfig-svg" viewBox="0 0 760 350" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Granite 97M parameter budget breakdown and 12-layer alternating attention pipeline">
      <rect x="1" y="1" width="758" height="348" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.7" />
      <text x="24" y="32" font-size="9.5" font-weight="600" letter-spacing="0.08em" fill="#65645E" font-family="JetBrains Mono, monospace">PARAMETER BUDGET (97,441,152 TOTAL · BF16 = 185.9 MB · INT8 = 93.7 MB)</text>
      <rect x="24" y="46" width="505" height="46" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="0.8" />
      <text x="38" y="66" font-size="11.5" font-weight="700" fill="#1C1C1A">69.12M (71%) — 180K Multilingual Vocabulary Table (180,000 × 384)</text>
      <text x="38" y="83" font-size="10" fill="#4A4944">O(1) array lookup per token · almost zero FLOPs during inference</text>
      <rect x="529" y="46" width="207" height="46" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="0.8" />
      <text x="541" y="66" font-size="11" font-weight="700" fill="#F0EFEB">28.32M (29%) — Active Core</text>
      <text x="541" y="83" font-size="10" fill="#C9C7BD">12 ModernBERT layers only</text>
      <text x="24" y="114" font-size="9.5" fill="#65645E">Pruned from 311M: vocab 262K → 180K · layers 22 → 12 · hidden 768 → 384 · SiLU FFN (1,536) · multi-teacher distilled</text>
      <line x1="24" y1="132" x2="736" y2="132" stroke="#DEDDD6" stroke-width="0.7" />
      <text x="24" y="156" font-size="9.5" font-weight="600" letter-spacing="0.08em" fill="#65645E" font-family="JetBrains Mono, monospace">FORWARD PASS — HOW 12 ALTERNATING LAYERS ENCODE 32,768 TOKENS FAST</text>
      <rect x="24" y="172" width="144" height="122" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.8" />
      <text x="36" y="194" font-size="9.5" font-weight="600" fill="#65645E" font-family="JetBrains Mono, monospace">01 · INPUT</text>
      <text x="36" y="216" font-size="12.5" font-weight="700" fill="#1C1C1A">Text or Code</text>
      <text x="36" y="236" font-size="10.5" fill="#4A4944">200+ languages</text>
      <text x="36" y="253" font-size="10.5" fill="#4A4944">≤ 32,768 tokens</text>
      <text x="36" y="278" font-size="9.5" font-weight="600" fill="#65645E" font-family="JetBrains Mono, monospace">180K Tokenizer</text>
      <line x1="168" y1="233" x2="195" y2="233" stroke="#1C1C1A" stroke-width="1.0" />
      <polygon points="195,229 202,233 195,237" fill="#1C1C1A" />
      <rect x="202" y="172" width="356" height="122" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="0.9" />
      <text x="216" y="193" font-size="9.5" font-weight="700" fill="#1C1C1A" font-family="JetBrains Mono, monospace">02 · 12 MODERNBERT LAYERS (GLOBAL EVERY 3RD LAYER)</text>
      <rect x="216" y="206" width="23" height="44" fill="#1C1C1A" /><text x="227.5" y="231" text-anchor="middle" font-size="8.5" font-weight="700" fill="#F0EFEB" font-family="JetBrains Mono, monospace">L0</text>
      <rect x="244" y="206" width="23" height="44" fill="#E8E7E1" stroke="#8F8E88" stroke-width="0.7" /><text x="255.5" y="231" text-anchor="middle" font-size="8.5" font-weight="600" fill="#1C1C1A" font-family="JetBrains Mono, monospace">L1</text>
      <rect x="272" y="206" width="23" height="44" fill="#E8E7E1" stroke="#8F8E88" stroke-width="0.7" /><text x="283.5" y="231" text-anchor="middle" font-size="8.5" font-weight="600" fill="#1C1C1A" font-family="JetBrains Mono, monospace">L2</text>
      <rect x="300" y="206" width="23" height="44" fill="#1C1C1A" /><text x="311.5" y="231" text-anchor="middle" font-size="8.5" font-weight="700" fill="#F0EFEB" font-family="JetBrains Mono, monospace">L3</text>
      <rect x="328" y="206" width="23" height="44" fill="#E8E7E1" stroke="#8F8E88" stroke-width="0.7" /><text x="339.5" y="231" text-anchor="middle" font-size="8.5" font-weight="600" fill="#1C1C1A" font-family="JetBrains Mono, monospace">L4</text>
      <rect x="356" y="206" width="23" height="44" fill="#E8E7E1" stroke="#8F8E88" stroke-width="0.7" /><text x="367.5" y="231" text-anchor="middle" font-size="8.5" font-weight="600" fill="#1C1C1A" font-family="JetBrains Mono, monospace">L5</text>
      <rect x="384" y="206" width="23" height="44" fill="#1C1C1A" /><text x="395.5" y="231" text-anchor="middle" font-size="8.5" font-weight="700" fill="#F0EFEB" font-family="JetBrains Mono, monospace">L6</text>
      <rect x="412" y="206" width="23" height="44" fill="#E8E7E1" stroke="#8F8E88" stroke-width="0.7" /><text x="423.5" y="231" text-anchor="middle" font-size="8.5" font-weight="600" fill="#1C1C1A" font-family="JetBrains Mono, monospace">L7</text>
      <rect x="440" y="206" width="23" height="44" fill="#E8E7E1" stroke="#8F8E88" stroke-width="0.7" /><text x="451.5" y="231" text-anchor="middle" font-size="8.5" font-weight="600" fill="#1C1C1A" font-family="JetBrains Mono, monospace">L8</text>
      <rect x="468" y="206" width="23" height="44" fill="#1C1C1A" /><text x="479.5" y="231" text-anchor="middle" font-size="8.5" font-weight="700" fill="#F0EFEB" font-family="JetBrains Mono, monospace">L9</text>
      <rect x="496" y="206" width="23" height="44" fill="#E8E7E1" stroke="#8F8E88" stroke-width="0.7" /><text x="507.5" y="231" text-anchor="middle" font-size="8.5" font-weight="600" fill="#1C1C1A" font-family="JetBrains Mono, monospace">L10</text>
      <rect x="524" y="206" width="23" height="44" fill="#E8E7E1" stroke="#8F8E88" stroke-width="0.7" /><text x="535.5" y="231" text-anchor="middle" font-size="8.5" font-weight="600" fill="#1C1C1A" font-family="JetBrains Mono, monospace">L11</text>
      <rect x="216" y="266" width="10" height="10" fill="#1C1C1A" />
      <text x="231" y="275" font-size="9" font-weight="600" fill="#1C1C1A">Global Attn (4 layers · θ=150K)</text>
      <rect x="406" y="266" width="10" height="10" fill="#E8E7E1" stroke="#8F8E88" stroke-width="0.7" />
      <text x="421" y="275" font-size="9" fill="#4A4944">Local 128-tok (8 layers)</text>
      <line x1="558" y1="233" x2="585" y2="233" stroke="#1C1C1A" stroke-width="1.0" />
      <polygon points="585,229 592,233 585,237" fill="#1C1C1A" />
      <rect x="592" y="172" width="144" height="122" fill="#1C1C1A" />
      <text x="604" y="194" font-size="9.5" font-weight="600" fill="#8F8E88" font-family="JetBrains Mono, monospace">03 · OUTPUT</text>
      <text x="604" y="216" font-size="12.5" font-weight="700" fill="#F0EFEB">384-D Vector</text>
      <text x="604" y="236" font-size="10.5" fill="#DCDAD2">CLS Token Pooling</text>
      <text x="604" y="253" font-size="10.5" fill="#DCDAD2">L2 Normalized</text>
      <text x="604" y="278" font-size="9.5" font-weight="600" fill="#B3B0A4" font-family="JetBrains Mono, monospace">1.5 KB (FP32) / 768 B</text>
      <line x1="24" y1="314" x2="736" y2="314" stroke="#DEDDD6" stroke-width="0.7" />
      <text x="24" y="332" font-size="9" font-weight="600" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, monospace">FIG 01 · VERIFIED FROM CONFIG.JSON &amp; ARXIV:2605.13521 · FLASH ATTENTION 2.0 READY</text>
    </svg>
  </div>
  <div class="mfig-fig-src">MONO EDITORIAL DIAGRAM · SOURCE: IBM-GRANITE/GRANITE-EMBEDDING-97M-MULTILINGUAL-R2</div>
</figure>

**Bonus engineer's tip on quantization:** Because 71% of Granite 97M sits in the vocabulary embedding matrix, naive 4-bit quantization pipelines that only compress linear `MatMul` layers (`model_q4.onnx` at `280.8 MB` on `onnx-community`) leave the 69M token table in FP32 and actually end up *larger* than full **INT8 quantization**. IBM's official `onnx/model_quint8_avx2.onnx` (`93.7 MB`) and `openvino/openvino_model_qint8_quantized.bin` (`93.4 MB`) quantize the full graph down under 100 MB!

<figure class="fig">
  <img src="/images/granite-97m/fig02-r1-to-r2-changes.avif" alt="Official IBM Granite comparison table showing upgrades from R1 XLM-RoBERTa models to R2 ModernBERT 97M Compact and 311M Full-size models" width="1200" height="589" loading="lazy" />
  <figcaption>Official IBM upgrade breakdown from R1 (XLM-RoBERTa, 512 tokens) to R2 (ModernBERT, 32,768 tokens, alternating global attention, RoPE, 9 programming languages, and Apache 2.0 with zero non-commercial MS-MARCO data). Source: <a href="https://huggingface.co/blog/ibm-granite/granite-embedding-multilingual-r2">IBM Granite Hugging Face Blog</a>.</figcaption>
</figure>

---

## 2. How Cross-Lingual Retrieval Actually Works (No Translation Needed)

Granite 97M is a **bi-encoder**: you run your documents through it *once* offline and store their 384-dimensional vectors in a vector database (like Qdrant, Milvus, pgvector, or SQLite-vec). Later, when a user asks a question in *any* language, you run just that short query through the same model and compare angles via **cosine similarity**.

Because IBM trained Granite 97M with **multi-teacher knowledge distillation** and **cross-lingual contrastive pairs** across 52 core languages (plus 9 programming languages: Python, Go, Java, JavaScript, PHP, Ruby, SQL, C, C++), semantically identical concepts land on top of each other in the same 384-D space — regardless of script or language. And unlike older E5 or BGE models, **you do not need any magic `"query: "` or `"passage: "` prefixes.**

<figure class="mfig-fig">
  <figcaption>
    <div class="mfig-tag">FIG 02 // BI-ENCODER WORKFLOW</div>
    <div class="mfig-fig-title">Pre-Index Millions of Docs Once, Match Across Languages in Milliseconds</div>
    <p class="mfig-fig-sub">An English question hits a Japanese paragraph (0.8869), a German question hits an English song bio (0.9577), and a Japanese question hits a German city entry (0.9112) — zero translation step.</p>
  </figcaption>
  <div class="mfig-scroll">
    <svg class="mfig-svg" viewBox="0 0 760 320" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Bi-encoder cross-lingual retrieval workflow with verified cosine similarity scores from IBM model card">
      <rect x="1" y="1" width="758" height="318" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.7" />
      <text x="24" y="30" font-size="9.5" font-weight="600" letter-spacing="0.08em" fill="#65645E" font-family="JetBrains Mono, monospace">BI-ENCODER RETRIEVAL — SAME 97M WEIGHTS, TWO INDEPENDENT TRACKS</text>
      <rect x="24" y="48" width="186" height="88" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.8" />
      <text x="36" y="68" font-size="9" font-weight="600" fill="#65645E" font-family="JetBrains Mono, monospace">OFFLINE INDEXING</text>
      <text x="36" y="88" font-size="12" font-weight="700" fill="#1C1C1A">Docs · PDFs · Code</text>
      <text x="36" y="106" font-size="10" fill="#4A4944">JA / EN / DE / ZH / Python</text>
      <text x="36" y="122" font-size="10" fill="#65645E">Up to 32,768 tokens/doc</text>
      <rect x="24" y="162" width="186" height="88" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="0.8" />
      <text x="36" y="182" font-size="9" font-weight="700" fill="#1C1C1A" font-family="JetBrains Mono, monospace">LIVE USER QUERY</text>
      <text x="36" y="202" font-size="10.5" font-weight="700" fill="#1C1C1A">"Tallest peak in Japan?"</text>
      <text x="36" y="220" font-size="10" fill="#4A4944">Any of 200+ languages</text>
      <text x="36" y="236" font-size="10" fill="#65645E">No query prefix required</text>
      <line x1="210" y1="92" x2="245" y2="92" stroke="#1C1C1A" stroke-width="1.0" />
      <polygon points="245,88 252,92 245,96" fill="#1C1C1A" />
      <line x1="210" y1="206" x2="245" y2="206" stroke="#1C1C1A" stroke-width="1.0" />
      <polygon points="245,202 252,206 245,210" fill="#1C1C1A" />
      <rect x="252" y="48" width="152" height="202" fill="#1C1C1A" />
      <text x="328" y="78" text-anchor="middle" font-size="9" font-weight="600" fill="#8F8E88" font-family="JetBrains Mono, monospace">SHARED WEIGHTS</text>
      <text x="328" y="104" text-anchor="middle" font-size="13" font-weight="800" fill="#F0EFEB">Granite 97M R2</text>
      <text x="328" y="123" text-anchor="middle" font-size="10.5" fill="#DCDAD2">ModernBERT Bi-Encoder</text>
      <line x1="272" y1="142" x2="384" y2="142" stroke="#4A4944" stroke-width="0.8" stroke-dasharray="3 3" />
      <text x="328" y="166" text-anchor="middle" font-size="10.5" font-weight="700" fill="#F0EFEB" font-family="JetBrains Mono, monospace">93.7 MB (INT8)</text>
      <text x="328" y="186" text-anchor="middle" font-size="10" fill="#C9C7BD">28.3M active params</text>
      <text x="328" y="205" text-anchor="middle" font-size="10" fill="#C9C7BD">384-D CLS + L2 Norm</text>
      <text x="328" y="229" text-anchor="middle" font-size="9.5" fill="#8F8E88" font-family="JetBrains Mono, monospace">2,534 docs/s (H100)</text>
      <line x1="404" y1="92" x2="439" y2="92" stroke="#1C1C1A" stroke-width="1.0" />
      <polygon points="439,88 446,92 439,96" fill="#1C1C1A" />
      <line x1="404" y1="206" x2="439" y2="206" stroke="#1C1C1A" stroke-width="1.0" />
      <polygon points="439,202 446,206 439,210" fill="#1C1C1A" />
      <rect x="446" y="48" width="290" height="202" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="0.9" />
      <text x="460" y="70" font-size="9.5" font-weight="700" fill="#1C1C1A" font-family="JetBrains Mono, monospace">VERIFIED COSINE SIMILARITY</text>
      <text x="460" y="96" font-size="10.5" font-weight="600" fill="#1C1C1A">EN Query ↔ JA Mt. Fuji Passage</text>
      <rect x="460" y="103" width="206" height="10" fill="#E8E7E1" stroke="#DEDDD6" stroke-width="0.7" />
      <rect x="460" y="103" width="183" height="10" fill="#1C1C1A" />
      <text x="722" y="112" text-anchor="end" font-size="11" font-weight="800" fill="#1C1C1A" font-family="JetBrains Mono, monospace">0.8869</text>
      <text x="460" y="141" font-size="10.5" font-weight="600" fill="#1C1C1A">DE Query ↔ EN Song Passage</text>
      <rect x="460" y="148" width="206" height="10" fill="#E8E7E1" stroke="#DEDDD6" stroke-width="0.7" />
      <rect x="460" y="148" width="197" height="10" fill="#1C1C1A" />
      <text x="722" y="157" text-anchor="end" font-size="11" font-weight="800" fill="#1C1C1A" font-family="JetBrains Mono, monospace">0.9577</text>
      <text x="460" y="186" font-size="10.5" font-weight="600" fill="#1C1C1A">JA Query ↔ DE Berlin Passage</text>
      <rect x="460" y="193" width="206" height="10" fill="#E8E7E1" stroke="#DEDDD6" stroke-width="0.7" />
      <rect x="460" y="193" width="188" height="10" fill="#1C1C1A" />
      <text x="722" y="202" text-anchor="end" font-size="11" font-weight="800" fill="#1C1C1A" font-family="JetBrains Mono, monospace">0.9112</text>
      <text x="460" y="232" font-size="9" fill="#65645E">Non-matching cross-pairs: 0.64 – 0.75 (clear margin)</text>
      <line x1="24" y1="274" x2="736" y2="274" stroke="#DEDDD6" stroke-width="0.7" />
      <text x="24" y="294" font-size="9" font-weight="600" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, monospace">FIG 02 · EXACT COSINE MATRIX FROM IBM-GRANITE/GRANITE-EMBEDDING-97M-MULTILINGUAL-R2 README</text>
    </svg>
  </div>
  <div class="mfig-fig-src">MONO EDITORIAL DIAGRAM · SOURCE: OFFICIAL MODEL CARD OUTPUT</div>
</figure>

Try **Interactive Lab 02** below to explore two verified superpowers: switch between the **Cross-Lingual Cosine Matrix** (IBM's exact model-card scores across English, German, and Japanese) and the **32K Context Window Slider** (IBM's exact Table 14 LongEmbed curve from `512` to `32,768` tokens).

<section class="g97-lab" data-g97-sim data-lang="en" aria-labelledby="g97-lab2-title">
  <div class="g97-lab-head">
    <div>
      <span class="g97-lab-kicker">LIVE INTERACTIVE LAB // 02 · CROSS-LINGUAL &amp; 32K CONTEXT EXPLORER</span>
      <h3 class="g97-lab-title" id="g97-lab2-title">Inspect Verified Cross-Lingual Matching &amp; Long-Context Scaling</h3>
      <p class="g97-lab-sub">Switch tabs to test exact cosine similarity scores from the model card and LongEmbed accuracy from 512 to 32,768 tokens.</p>
    </div>
    <span class="g97-lab-badge">VERIFIED DATA · ZERO MOCKS</span>
  </div>
  <div class="g97-tabs" role="tablist" aria-label="Lab 02 modes">
    <button type="button" class="g97-chip" role="tab" data-g97-tab="sim" aria-selected="true">Tab A · Cross-Lingual Cosine Matrix</button>
    <button type="button" class="g97-chip" role="tab" data-g97-tab="ctx" aria-selected="false">Tab B · 512 → 32,768 Token Context Slider</button>
  </div>
  <div class="g97-panel" data-g97-panel="sim">
    <span class="g97-section-label">Click a Query to Inspect Verified Similarity Against All 3 Foreign-Language Passages</span>
    <div class="g97-chip-row" role="group" aria-label="Choose query language">
      <button type="button" class="g97-chip" data-g97-query="0" aria-pressed="true">[EN] Tallest mountain in Japan?</button>
      <button type="button" class="g97-chip" data-g97-query="1" aria-pressed="false">[DE] Wer hat Achy Breaky Heart…</button>
      <button type="button" class="g97-chip" data-g97-query="2" aria-pressed="false">[JA] ドイツの首都はどこ？</button>
    </div>
    <div class="g97-sim-query-box">
      <span class="g97-sim-qtag" data-g97-qtag>QUERY</span>
      <p class="g97-sim-qtext" data-g97-qtext>—</p>
    </div>
    <div class="g97-passage-list" data-g97-passages></div>
  </div>
  <div class="g97-panel" data-g97-panel="ctx" hidden>
    <div class="g97-slider-head">
      <span class="g97-section-label">Drag Max Sequence Length (arXiv:2605.13521 Table 14 · LongEmbed 6 Tasks)</span>
      <span class="g97-slider-val" data-g97-ctx-val>32,768 tokens</span>
    </div>
    <input type="range" class="g97-range" data-g97-ctx-slider min="0" max="6" step="1" value="6" aria-label="Max sequence length" />
    <div class="g97-range-ticks"><span>512</span><span>1K</span><span>2K</span><span>4K</span><span>8K</span><span>16K</span><span>32K</span></div>
    <div class="g97-ctx-grid" style="margin-top:14px;">
      <div class="g97-metric g97-metric--ink">
        <span class="g97-metric-k">Granite 97M R2</span>
        <span class="g97-metric-v" data-g97-ctx="g97">65.5</span>
        <p class="g97-metric-note">97M params · native 32K</p>
      </div>
      <div class="g97-metric">
        <span class="g97-metric-k">Granite 311M R2</span>
        <span class="g97-metric-v" data-g97-ctx="g311">71.7</span>
        <p class="g97-metric-note">311M params · native 32K</p>
      </div>
      <div class="g97-metric">
        <span class="g97-metric-k">gte-multilingual-base</span>
        <span class="g97-metric-v" data-g97-ctx="gte">62.1*</span>
        <p class="g97-metric-note" data-g97-ctx="gte-note">Capped at 8,192 tokens</p>
      </div>
    </div>
    <p class="g97-analogy" data-g97-ctx-note></p>
  </div>
  <div class="g97-lab-foot">
    <span>LAB 02 · GROUNDED IN OFFICIAL MODEL CARD &amp; ARXIV TABLE 14</span>
    <span>ZERO TRANSLATION · ZERO QUERY PREFIXES</span>
  </div>
</section>

---

## 3. Verified Benchmarks: Punching Three Weight Classes Up

Why did Granite 97M catch the attention of RAG and search engineers so quickly? Look at the official IBM Speed vs. Quality scatter plot below: **Granite 97M matches or beats 300M-class models like `gte-multilingual-base` (305M) and `snowflake-arctic-embed-m-v2.0` (305M) while being 3× smaller and running at `2,534 docs/s` on a single H100** (and up to `3,268 spans/s` under `transformers 4.57.6` with full ModernBERT unpadding, per Appendix Table 12!).

<figure class="fig">
  <img src="/images/granite-97m/fig01-speed-vs-quality.avif" alt="Official IBM Speed vs Quality Pareto scatter plot on NVIDIA H100 showing granite-97m-r2 at 60.3 MTEB Multilingual Retrieval and 2,534 docs/s, +9.4 points over multilingual-e5-small" width="1200" height="680" loading="lazy" />
  <figcaption>Speed vs. Quality Pareto frontier on a single NVIDIA H100 (512-token chunks). <code>granite-97m-r2</code> sits far ahead of every sub-100M peer (+9.4 points above <code>multilingual-e5-small</code>) while beating 305M-class <code>gte-multilingual-base</code> and <code>snowflake-arctic-embed-m-v2.0</code>. Source: <a href="https://arxiv.org/abs/2605.13521">arXiv:2605.13521</a> / <a href="https://huggingface.co/blog/ibm-granite/granite-embedding-multilingual-r2">IBM Hugging Face Blog</a>.</figcaption>
</figure>

Here is the side-by-side verified comparison across all five retrieval suites from `arXiv:2605.13521` (Tables 5 & 7) and the official Hugging Face model card:

| Model | Params | Dim | MTEB ML (18) | MTEB Code (12) | MTEB EN (10) | LongEmbed (6) | RaR-b (17) | H100 Speed (docs/s) |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `granite-embedding-107m-multilingual` (R1) | 107M | 384 | 48.1 | 40.7 | 47.9 | 34.3 | 17.1 | 3,113 |
| `f2llm-v2-80m` | 80M | 320 | 50.1 | 68.0 | 47.5 | 31.7 | 17.9 | 2,190 |
| `multilingual-e5-small` | 96M | 384 | 50.9 | 51.3 | 46.5 | 38.8 | 20.3 | 2,604 |
| `snowflake-arctic-embed-m-v2.0` | 305M | 768 | 54.8 | 55.2 | 58.4 | 55.4 | 23.3 | 2,190 |
| `gte-multilingual-base` | 305M | 768 | 57.2 | 57.5 | 50.8 | 62.1 | 19.0 | 2,018 |
| **`granite-embedding-97m-multilingual-r2`** | **97M** | **384** | **60.3** | **60.4** | **50.1** | **65.5\*** | **24.9** | **2,534** |
| `embeddinggemma-300m` | 300M | 768 | 62.5 | 69.0 | 54.6 | 55.4 | 26.1 | 1,349 |
| `granite-embedding-311m-multilingual-r2` | 311M | 768 | 65.2 | 63.8 | 52.6 | 71.7 | 28.0 | 1,828 |

*\*Note: `65.5` is Granite 97M's full 32,768-token LongEmbed score reported on the Hugging Face model card and arXiv Table 10/14 (at 8K truncation in Table 5 it scores `62.9`). On MIRACL per-language retrieval (Table 11), Granite 97M improves Chinese (`zh`) from `52.02` (R1 107M) to **`55.07`**, while maintaining efficient CJK tokenizer fertility (`0.86` tokens/word for `zh` and `0.82` for `ja` in Table 2).*

Even more striking is Figure 1 from the arXiv paper, which includes OpenAI's proprietary `text-embedding-3-small`:

<figure class="fig">
  <img src="/images/granite-97m/fig03-5bench-average.avif" alt="Official arXiv 2605.13521 Figure 1 bar chart comparing 15 multilingual embedding models across 5 benchmarks, showing granite-embedding-97m-multilingual-r2 at 50.2 ahead of OpenAI text-embedding-3-small at 45.3" width="1200" height="682" loading="lazy" />
  <figcaption>Official 5-benchmark average across 15 multilingual embedding models (dotted bars mark models under 120M parameters). <code>granite-embedding-97m-multilingual-r2</code> (50.2) beats OpenAI's <code>text-embedding-3-small</code> (45.3), <code>gte-multilingual-base</code> (47.3), <code>snowflake-arctic-embed-m-v2.0</code> (48.0), and <code>embeddinggemma-300m</code> (49.7). Source: <a href="https://arxiv.org/abs/2605.13521">arXiv:2605.13521, Figure 1</a>.</figcaption>
</figure>

---

## 4. Copy-Paste Quickstart (5 Minutes, Zero Boilerplate)

Every snippet below is verified directly against the official `ibm-granite/granite-embedding-97m-multilingual-r2` model card.

### Option A: `sentence-transformers` (Fastest Way to Try Cross-Lingual Search)

```bash
pip install -U sentence-transformers
# Optional on modern NVIDIA GPUs for maximum 32K speed:
# pip install flash-attn
```

```python
from sentence_transformers import SentenceTransformer, util

model = SentenceTransformer("ibm-granite/granite-embedding-97m-multilingual-r2")

queries = [
    "What is the tallest mountain in Japan?",          # English
    "Wer hat das Lied Achy Breaky Heart geschrieben?", # German
    "ドイツの首都はどこですか？",                            # Japanese
]

passages = [
    "富士山は、静岡県と山梨県にまたがる活火山で、標高3776.12 mで日本最高峰の独立峰である。",
    "Achy Breaky Heart is a country song written by Don Von Tress. Originally titled Don't Tell My Heart and performed by The Marcy Brothers in 1991.",
    "Berlin ist die Hauptstadt und ein Land der Bundesrepublik Deutschland. Die Stadt ist mit rund 3,7 Millionen Einwohnern die bevölkerungsreichste Kommune Deutschlands.",
]

q_emb = model.encode(queries)
p_emb = model.encode(passages)
print(util.cos_sim(q_emb, p_emb))
# Diagonal matches: EN→JA 0.8869, DE→EN 0.9577, JA→DE 0.9112
```

### Option B: 93.7 MB Ultra-Fast CPU Deployment (Official ONNX & OpenVINO INT8)

IBM ships pre-converted ONNX and OpenVINO INT8 weights inside the official repository — no manual export scripts required:

```python
from sentence_transformers import SentenceTransformer

# 1) Official ONNX INT8 (93.7 MB, works on CPU / CUDA / TensorRT / DirectML)
onnx_model = SentenceTransformer(
    "ibm-granite/granite-embedding-97m-multilingual-r2",
    backend="onnx",
    model_kwargs={"file_name": "onnx/model_quint8_avx2.onnx"},
)

# 2) Official OpenVINO INT8 (93.4 MB, tuned for Intel CPUs & iGPUs)
ov_model = SentenceTransformer(
    "ibm-granite/granite-embedding-97m-multilingual-r2",
    backend="openvino",
    model_kwargs={"file_name": "openvino/openvino_model_qint8_quantized.xml"},
)

vec = ov_model.encode(["Multilingual RAG running locally on a laptop CPU"])
print(vec.shape)  # (1, 384)
```

### Option C: Production Embedding API (`vLLM`) or Zero-Python Local CLI (`llama.cpp`)

```bash
# 1) High-throughput OpenAI-compatible embedding server via vLLM
vllm serve ibm-granite/granite-embedding-97m-multilingual-r2 --task embed

# 2) Convert to GGUF and run via llama.cpp (or grab a community Q8_0 GGUF at 109.7 MB)
python convert_hf_to_gguf.py ibm-granite/granite-embedding-97m-multilingual-r2 \
  --outfile granite-embedding-97m-multilingual-r2.gguf
llama-embedding -m granite-embedding-97m-multilingual-r2.gguf -p "example text"
```

> **Important ecosystem note:** Per IBM's official model card, **Ollama does not currently support ModernBERT-based models**, so use `sentence-transformers`, `ONNX Runtime`, `OpenVINO`, `vLLM`, or `llama.cpp` instead.

---

## 5. Honest Boundaries: Where Granite 97M Shines vs. Where It Does NOT Belong

A great engineering guide tells you both when to adopt a model *and* when to walk away.

| Scenario | Verdict | Why |
| :--- | :--- | :--- |
| **Multilingual & cross-lingual RAG (52+ core languages)** | **Ideal fit** | #1 sub-100M open model (`60.3` MTEB ML); zero translation step; zero query prefixes. |
| **Long contracts, PDFs & multi-file code search** | **Ideal fit** | Native `32,768`-token window + explicit training on 9 coding languages (Python, Go, Java, JS, PHP, Ruby, SQL, C, C++). |
| **Laptop CPU, edge box, desktop app, low-VRAM server** | **Ideal fit** | Official INT8 weights are `93.7 MB`; `384-dim` vectors cut vector DB RAM by **2×–4×**. |
| **Enterprise commercial apps with strict legal audits** | **Ideal fit** | **Apache 2.0** + IBM data governance + **zero non-commercial MS-MARCO data**. |
| **Chatting, summarizing, or generating text** | **Wrong tool** | Encoder-only bi-encoder — it outputs vectors, not tokens. Pair it with a generative LLM for RAG. |
| **Pure English-only pipelines** | **Use English R2** | IBM's `granite-embedding-small-english-r2` (47M) or `granite-embedding-english-r2` (149M) are leaner and sharper for monolingual English. |
| **Need Matryoshka dynamic dimension shrinking** | **Use 311M R2** | Only `granite-embedding-311m-multilingual-r2` supports Matryoshka (`768→512→384→256→128`); 97M is fixed at `384`. |
| **Ultra-low-resource languages or max leaderboard accuracy** | **Use 311M R2** | As IBM notes in the model card, low-resource languages outside the 52 enhanced set degrade faster in the pruned 97M model than in 311M. |
| **Drop-in Ollama workflow** | **Not yet** | Ollama currently lacks ModernBERT support; run via `llama.cpp`, `vLLM`, `ONNX`, or `OpenVINO`. |

---

## Closing Takeaway

You do not need a multi-gigabyte model or a paid cloud embedding API just to build world-class multilingual search. By pruning a 22-layer ModernBERT encoder down to 12 alternating-attention layers (`28.3M` active compute parameters), pairing it with a crisp 180K multilingual tokenizer, and shipping official `93.7 MB` INT8 weights under clean Apache 2.0 governance, **`granite-embedding-97m-multilingual-r2`** proves that in retrieval engineering, **small, smart, and legally clean beats bloated every single time.**

<p class="mfig-source-note"><span class="mfig-source-label">VERIFIED CANONICAL LINKS</span> <a href="https://huggingface.co/ibm-granite/granite-embedding-97m-multilingual-r2">ibm-granite/granite-embedding-97m-multilingual-r2</a> · <a href="https://huggingface.co/ibm-granite/granite-embedding-311m-multilingual-r2">granite-embedding-311m-multilingual-r2 (311M Sibling)</a> · <a href="https://huggingface.co/blog/ibm-granite/granite-embedding-multilingual-r2">IBM Launch Blog on Hugging Face</a> · <a href="https://arxiv.org/abs/2605.13521">Paper: Granite Embedding Multilingual R2 Models (arXiv:2605.13521)</a> · <a href="https://github.com/ibm-granite/granite-embedding-models">GitHub: ibm-granite/granite-embedding-models</a> · <a href="https://www.ibm.com/granite/docs/models/embedding/">IBM Granite Embedding Docs</a> · <a href="https://huggingface.co/onnx-community/granite-embedding-97m-multilingual-r2-ONNX">Community ONNX</a> · <a href="https://huggingface.co/terminela/granite-embedding-97m-multilingual-r2-GGUF">Community GGUF</a></p>

<script defer src="/js/granite-97m-demo.js"></script>
