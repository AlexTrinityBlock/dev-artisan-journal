---
title: "NeuML Atto Explained Simply: How an 840-Parameter Model Pulls Off Semantic Search"
description: "A plain-English, hands-on deep dive into NeuML Atto — a family of 36 Apache-2.0 compact embedding models (840 to 28M parameters) spanning Dense, Sparse, and ColBERT retrieval, complete with interactive labs, architecture diagrams, verified BEIR benchmarks, and runnable code."
pubDate: 2026-11-30T01:03:37+01:00
category: "AI"
tags: ["NeuML", "Atto", "Embeddings", "RAG", "ColBERT", "txtai", "Information Retrieval"]
keywords: ["NeuML Atto", "Compact Embeddings", "ColBERT", "txtai", "BEIR Benchmark", "Semantic Search", "RAG", "Information Retrieval", "AI Engineer", "Production AI"]
featured: false
author: "Alex.Hsiao"
readTime: "11 min read"
cardImage: "./cover.webp"
cardImageAlt: "Official NeuML Atto launch visual illustrating parameter scale expansion from 840p and 90K through 1M+ nodes over a dark network backdrop with the ATTO wordmark"
---

# NeuML Atto Explained Simply: How an 840-Parameter Model Pulls Off Semantic Search

Most semantic search tutorials start with the same unspoken assumption: to turn text into searchable meaning, you need a 23M-to-500M parameter Transformer sitting on a GPU. In November 2026, **NeuML** (the team behind [`txtai`](https://github.com/neuml/txtai)) asked a delightfully stubborn question: **what happens if we rethink compact embedding models from first principles — how small can useful semantic retrieval actually get?**

Their answer is **Atto** (named after the SI prefix $10^{-18}$, continuing NeuML's ultra-tiny `Nano` → `Pico` → `Femto` lineage): an open-weight, **Apache-2.0** family of **36 models** on Hugging Face stretching from an **840-parameter ColBERT model (`4.7 KB` on disk — smaller than a short email!)** up to **28M-parameter dense and sparse models** that outperform `all-MiniLM-L6-v2` on BEIR.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://huggingface.co/blog/neuml/introducing-atto">Atto: Rethinking Compact Embedding Models (Official HF Blog)</a> · <a href="https://huggingface.co/collections/NeuML/atto-models">NeuML Atto Collection (36 Models)</a> · <a href="https://huggingface.co/NeuML/atto-90k-2048d-embeddings/blob/main/modeling_atto.py">Atto Architecture Source (<code>modeling_atto.py</code>)</a> · <a href="https://github.com/neuml/txtai"><code>neuml/txtai</code></a> · <a href="https://github.com/neuml/txtai/blob/master/examples/benchmarks.py">BEIR Benchmark Script</a></p>

## The 30-Second TL;DR: The "Tiny Desk, Giant Filing Cabinet" Analogy

If you have never trained an embedding model before, here is the entire breakthrough behind NeuML Atto in one everyday picture:

Imagine hiring a brilliant librarian to index a room full of research papers.
- **Traditional embedding models** insist on giving that librarian a massive gymnasium-sized desk (`hidden_size = 768` or `1024`) to think, read, and cross-reference every single word — which requires tens or hundreds of millions of parameters.
- **NeuML Atto flips the layout:** it gives the librarian a **tiny, hyper-efficient desk** (`hidden_size = 32` for the 90K model, `128` for the 1M–2M models, and just `4` for the 840-parameter ColBERT!) to read phrases and understand context — and then gives them a **wide filing cabinet** (`embedding_size = 2048` or `8192`) right at the exit, where each drawer stores only the loudest, clearest signal from the whole document (**Max Pooling**).

Because the heavy contextual thinking happens inside a tiny hidden space and expansion happens only once at the final linear layer, Atto delivers three jaw-dropping numbers on the BEIR benchmark subset (`ArguAna`, `NFCorpus`, `SciFact`, average `nDCG@10`):

1. **`colbert-atto-840-8d`** (**840 parameters**, `4.7 KB` safetensors): scores **0.3139**, beating `bert-hash-pico` (442K params, `0.2947`) with **526× fewer parameters**.
2. **`atto-90k-2048d`** (**90K parameters**, `357 KB` safetensors): scores **0.4257** — reaching **88.7%** of `all-MiniLM-L6-v2` (23M params, `0.4802`) despite being **~256× smaller**.
3. **`atto-17m-8192d`** (**17M parameters**, `67.8 MB`): scores **0.5109**, decisively beating 23M `all-MiniLM-L6-v2` (`0.4802`) while still using fewer parameters.

Before we unpack the architecture, explore **every single verified checkpoint** in the interactive lab below — click any model or goal preset to inspect its real parameter count, disk footprint, BEIR breakdown, 10,000-document index storage estimate, and runnable Python snippet.

<section class="atto-lab" data-atto-explorer data-lang="en" aria-labelledby="atto-lab1-title">
  <div class="atto-lab-head">
    <div>
      <span class="atto-lab-kicker">LIVE INTERACTIVE LAB // 01 · CHECKPOINT EXPLORER &amp; STORAGE CALCULATOR</span>
      <h3 class="atto-lab-title" id="atto-lab1-title">Explore All 26 Verified Atto &amp; Baseline Checkpoints</h3>
      <p class="atto-lab-sub">Filter by retrieval family or pick a scenario preset. Click any row to compare disk weight size, internal hidden vs. expanded output dimensions, BEIR scores, and real vector-index storage tradeoffs.</p>
    </div>
    <span class="atto-lab-badge">INTERACTIVE · HTML/CSS/JS</span>
  </div>
  <div class="atto-controls">
    <div class="atto-pill-group" role="group" aria-label="Filter by model family">
      <button type="button" class="atto-pill" data-atto-filter="all" aria-pressed="true">All (26)</button>
      <button type="button" class="atto-pill" data-atto-filter="dense" aria-pressed="false">Dense Atto (10)</button>
      <button type="button" class="atto-pill" data-atto-filter="sparse" aria-pressed="false">Sparse Atto (2)</button>
      <button type="button" class="atto-pill" data-atto-filter="colbert" aria-pressed="false">ColBERT Atto (7)</button>
      <button type="button" class="atto-pill" data-atto-filter="baseline" aria-pressed="false">Baselines (7)</button>
    </div>
  </div>
  <div class="atto-preset-bar" role="group" aria-label="Goal presets">
    <span class="atto-preset-label">Quick Picks:</span>
    <button type="button" class="atto-preset-btn" data-atto-preset="colbert-atto-840-8d" aria-pressed="false">840-Param Extreme (4.7 KB)</button>
    <button type="button" class="atto-preset-btn" data-atto-preset="atto-90k-2048d" aria-pressed="true">90K Hero Dense (357 KB)</button>
    <button type="button" class="atto-preset-btn" data-atto-preset="colbert-atto-950k-128d" aria-pressed="false">950K Ties 4M ColBERT</button>
    <button type="button" class="atto-preset-btn" data-atto-preset="atto-2m-8192d" aria-pressed="false">2M Sub-10MB Sweet Spot</button>
    <button type="button" class="atto-preset-btn" data-atto-preset="atto-17m-8192d" aria-pressed="false">17M Beats MiniLM</button>
    <button type="button" class="atto-preset-btn" data-atto-preset="atto-17m-8192d-sparse" aria-pressed="false">17M Latent Sparse</button>
  </div>
  <div class="atto-table-wrap">
    <table class="atto-table">
      <thead>
        <tr>
          <th>Model</th>
          <th class="atto-num">Params</th>
          <th class="atto-num">Weights</th>
          <th class="atto-num">Hidden→Out</th>
          <th class="atto-num">Vocab</th>
          <th class="atto-num">BEIR Avg</th>
        </tr>
      </thead>
      <tbody data-atto-tbody></tbody>
    </table>
  </div>
  <div class="atto-inspector">
    <div class="atto-insp-top">
      <h4 class="atto-insp-name" data-atto-insp="name">NeuML/atto-90k-2048d-embeddings</h4>
      <a class="atto-insp-link" data-atto-insp-link href="https://huggingface.co/NeuML/atto-90k-2048d-embeddings" target="_blank" rel="noopener">Open HF Model Card ↗</a>
    </div>
    <div class="atto-kpi-grid">
      <div class="atto-kpi">
        <span class="atto-kpi-label">Parameters / Disk</span>
        <span class="atto-kpi-val" data-atto-insp="params">90K</span>
        <span class="atto-kpi-sub" data-atto-insp="size">357 KB</span>
      </div>
      <div class="atto-kpi">
        <span class="atto-kpi-label">Think → Store Dims</span>
        <span class="atto-kpi-val" data-atto-insp="arch">32d → 2048d</span>
        <span class="atto-kpi-sub" data-atto-insp="archSub">1L · vocab 1K · Max</span>
      </div>
      <div class="atto-kpi">
        <span class="atto-kpi-label">BEIR Avg nDCG@10</span>
        <span class="atto-kpi-val" data-atto-insp="beir">0.4257</span>
        <span class="atto-kpi-sub" data-atto-insp="beirSub">A:0.402 · N:0.268 · S:0.607</span>
      </div>
      <div class="atto-kpi">
        <span class="atto-kpi-label">vs. MiniLM (23M)</span>
        <span class="atto-kpi-val" data-atto-insp="ratio">88.7%</span>
        <span class="atto-kpi-sub" data-atto-insp="ratioSub">256× smaller</span>
      </div>
    </div>
    <div class="atto-storage-bar">
      <label class="atto-slider-wrap">
        <span>Corpus Size:</span>
        <input type="range" class="atto-slider" data-atto-docs min="1000" max="100000" step="1000" value="10000" />
        <span data-atto-docs-val>10,000 docs</span>
      </label>
      <span class="atto-storage-out" data-atto-storage>—</span>
    </div>
    <pre class="atto-snippet-box" data-atto-code></pre>
    <p class="atto-insp-note" data-atto-note></p>
  </div>
  <div class="atto-lab-foot">
    <span>LAB 01 · Verified against huggingface.co/blog/neuml/introducing-atto &amp; HF config.json</span>
    <span>Click any row or press Enter · Apache-2.0 open weights</span>
  </div>
</section>

---

## How NeuML Atto Works (Without Jargon Overload)

Standard BERT-style encoders repeat plain Transformer layers: self-attention + a wide feed-forward MLP, all operating at the same embedding width from input to output. When you shrink a standard Transformer down to 36K–90K parameters, two things immediately break: the vocabulary embedding table eats almost your entire parameter budget, and the squeezed final vector loses fine-grained concepts.

NeuML redesigned the stack around four clean, tightly coordinated ideas. First, look at the official high-level architecture diagram published by NeuML:

<figure class="atto-avif-fig">
  <img src="/images/neuml-atto/fig-official-architecture.avif" alt="Official NeuML Atto architecture diagram showing Input Token Embeddings flowing through GatedConvAttentionMixer, PhaseGatedMoE, Residual connections with LayerNorm, Stacked Atto Layers, Learned Dimensional Expansion, and Dense, Sparse, and ColBERT heads" width="791" height="570" loading="lazy" />
  <figcaption><strong>Official NeuML Atto Architecture (compressed native AVIF, 9.5 KB):</strong> Every Atto layer pairs a <code>GatedConvAttentionMixer</code> with a <code>PhaseGatedMoE</code> block inside a compact residual stack, before a single <em>Learned Dimensional Expansion</em> layer feeds Dense, Sparse, or ColBERT heads. Source: <a href="https://huggingface.co/blog/neuml/introducing-atto">NeuML on Hugging Face</a>.</figcaption>
</figure>

To see exactly what happens inside the tensors, we inspected [`modeling_atto.py`](https://huggingface.co/NeuML/atto-90k-2048d-embeddings/blob/main/modeling_atto.py) and every checkpoint's `config.json`. Here is the complete step-by-step dataflow in plain English:

<figure class="mfig-fig mfig-fig-arch">
  <figcaption>
    <span class="mfig-tag">FIG 01 // VERIFIED ARCHITECTURE BLUEPRINT</span>
    <div class="mfig-fig-title">Think Small, Store Wide: Inside One Atto Block &amp; Linear Expansion</div>
    <p class="mfig-fig-sub">Exact tensor path verified from <code>modeling_atto.py</code> · Low-rank input bottleneck → Pre-RMSNorm residual Atto layers → single wide output projection.</p>
  </figcaption>
  <div class="mfig-svg-wrap">
    <svg class="mfig-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 364" width="760" height="364" role="img" aria-label="NeuML Atto internal architecture showing low-rank input projection, compact GatedConvAttentionMixer and PhaseGatedMoE block, and wide linear dimensional expansion into Dense, Sparse, and ColBERT heads">
      <rect x="0" y="0" width="760" height="364" fill="#F5F4F0"/>
      <rect x="8" y="8" width="744" height="348" fill="none" stroke="#DEDDD6" stroke-width="0.8"/>
      <rect x="18" y="20" width="138" height="296" fill="#F0EFEB" stroke="#C6C5BF" stroke-width="0.8"/>
      <text x="28" y="38" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="700" letter-spacing="0.7" fill="#4A4944">01 · INPUT</text>
      <rect x="28" y="50" width="118" height="58" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="87" y="70" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="11" font-weight="700" fill="#1C1C1A">Token IDs</text>
      <text x="87" y="86" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8.5" fill="#4A4944">vocab: 250–30K</text>
      <text x="87" y="100" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#6A6963">90K model: 1K</text>
      <line x1="87" y1="108" x2="87" y2="128" stroke="#1C1C1A" stroke-width="1"/>
      <polygon points="87,132 83,125 91,125" fill="#1C1C1A"/>
      <rect x="28" y="134" width="118" height="62" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="87" y="154" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="10.5" font-weight="700" fill="#1C1C1A">Low-Rank Emb</text>
      <text x="87" y="170" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8.5" fill="#4A4944">proj: 2d–128d</text>
      <text x="87" y="185" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#6A6963">90K: 10d table</text>
      <line x1="87" y1="196" x2="87" y2="216" stroke="#1C1C1A" stroke-width="1"/>
      <polygon points="87,220 83,213 91,213" fill="#1C1C1A"/>
      <rect x="28" y="222" width="118" height="78" fill="#E8E7E1" stroke="#4A4944" stroke-width="0.9"/>
      <text x="87" y="244" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="10.5" font-weight="700" fill="#1C1C1A">Linear + SiLU</text>
      <text x="87" y="261" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8.5" fill="#1C1C1A">hidden d:</text>
      <text x="87" y="276" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8.5" font-weight="700" fill="#1C1C1A">4 / 32 / 128 / 384</text>
      <text x="87" y="291" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="7.8" fill="#6A6963">stays compact!</text>
      <line x1="156" y1="168" x2="176" y2="168" stroke="#1C1C1A" stroke-width="1.2"/>
      <polygon points="180,168 173,164 173,172" fill="#1C1C1A"/>
      <rect x="182" y="20" width="298" height="296" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1"/>
      <text x="194" y="38" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="700" letter-spacing="0.6" fill="#1C1C1A">02 · ATTO LAYER × L (COMPACT THINKING)</text>
      <rect x="194" y="50" width="274" height="108" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="204" y="67" font-family="DejaVu Sans, sans-serif" font-size="11" font-weight="700" fill="#1C1C1A">GatedConvAttentionMixer</text>
      <text x="458" y="67" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#6A6963">Pre-RMSNorm</text>
      <text x="204" y="81" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#4A4944">Depthwise Conv1d (k=5) → Fused 5×d Proj</text>
      <rect x="204" y="90" width="112" height="58" fill="#F0EFEB" stroke="#4A4944" stroke-width="0.8"/>
      <text x="260" y="108" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="9.5" font-weight="700" fill="#1C1C1A">Local Track</text>
      <text x="260" y="123" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#4A4944">tanh(a)·sig(b)</text>
      <text x="260" y="138" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#6A6963">× SiLU · val</text>
      <line x1="316" y1="119" x2="342" y2="119" stroke="#1C1C1A" stroke-width="1"/>
      <polygon points="346,119 339,115 339,123" fill="#1C1C1A"/>
      <text x="330" y="112" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="7.5" font-weight="700" fill="#1C1C1A">gate</text>
      <rect x="348" y="90" width="110" height="58" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="403" y="108" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="9.5" font-weight="700" fill="#1C1C1A">Global Attn</text>
      <text x="403" y="123" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#4A4944">Modulates Q,K,V</text>
      <text x="403" y="138" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#6A6963">local + global</text>
      <line x1="331" y1="158" x2="331" y2="176" stroke="#1C1C1A" stroke-width="1"/>
      <polygon points="331,180 327,173 335,173" fill="#1C1C1A"/>
      <text x="342" y="172" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#4A4944">+ residual (x)</text>
      <rect x="194" y="182" width="274" height="122" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="204" y="199" font-family="DejaVu Sans, sans-serif" font-size="11" font-weight="700" fill="#1C1C1A">PhaseGatedMoE</text>
      <text x="458" y="199" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#6A6963">Zero-Router Cross-Scale</text>
      <text x="204" y="213" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#4A4944">Pre-RMSNorm → Gate &amp; Value Tracks (2×d)</text>
      <rect x="204" y="222" width="110" height="40" fill="#F0EFEB" stroke="#4A4944" stroke-width="0.8"/>
      <text x="259" y="239" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="9.5" font-weight="700" fill="#1C1C1A">Local Expert</text>
      <text x="259" y="254" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#4A4944">Conv1d k=3</text>
      <line x1="348" y1="242" x2="319" y2="242" stroke="#1C1C1A" stroke-width="1" stroke-dasharray="3 2"/>
      <polygon points="315,242 322,238 322,246" fill="#1C1C1A"/>
      <text x="331" y="235" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="7.5" fill="#1C1C1A">mod</text>
      <rect x="348" y="222" width="110" height="40" fill="#F0EFEB" stroke="#4A4944" stroke-width="0.8"/>
      <text x="403" y="239" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="9.5" font-weight="700" fill="#1C1C1A">Dilated Expert</text>
      <text x="403" y="254" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#4A4944">Conv1d k=3, d=2</text>
      <rect x="204" y="270" width="254" height="24" fill="#1C1C1A"/>
      <text x="331" y="285" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8.2" font-weight="700" fill="#F0EFEB">local·(1+tanh(dilated)) → LN → sig·SiLU(val)</text>
      <line x1="480" y1="168" x2="500" y2="168" stroke="#1C1C1A" stroke-width="1.2"/>
      <polygon points="504,168 497,164 497,172" fill="#1C1C1A"/>
      <rect x="506" y="20" width="236" height="296" fill="#F0EFEB" stroke="#C6C5BF" stroke-width="0.8"/>
      <text x="518" y="38" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="700" letter-spacing="0.7" fill="#4A4944">03 · WIDE OUTPUT SPACE</text>
      <rect x="518" y="50" width="212" height="64" fill="#1C1C1A"/>
      <text x="624" y="70" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="11" font-weight="700" fill="#F0EFEB">Learned Linear Expansion</text>
      <text x="624" y="88" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8.5" fill="#DCDAD2">32d → 2048d  (64× wider)</text>
      <text x="624" y="103" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8.5" fill="#B3B0A4">384d → 8192d (21.3× wider)</text>
      <line x1="624" y1="114" x2="624" y2="134" stroke="#1C1C1A" stroke-width="1"/>
      <polygon points="624,138 620,131 628,131" fill="#1C1C1A"/>
      <rect x="518" y="140" width="212" height="48" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="528" y="158" font-family="DejaVu Sans, sans-serif" font-size="10.5" font-weight="700" fill="#1C1C1A">Dense</text>
      <text x="720" y="158" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="8" font-weight="700" fill="#4A4944">384d – 8192d</text>
      <text x="528" y="176" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#6A6963">Max Pool (Mean for 14M/25M 384d)</text>
      <rect x="518" y="196" width="212" height="48" fill="#F5F4F0" stroke="#4A4944" stroke-width="0.9"/>
      <text x="528" y="214" font-family="DejaVu Sans, sans-serif" font-size="10.5" font-weight="700" fill="#1C1C1A">Sparse</text>
      <text x="720" y="214" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="8" font-weight="700" fill="#4A4944">8192d Latent</text>
      <text x="528" y="232" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#6A6963">SpladePooling (Max + ReLU)</text>
      <rect x="518" y="252" width="212" height="48" fill="#F5F4F0" stroke="#4A4944" stroke-width="0.9" stroke-dasharray="4 2"/>
      <text x="528" y="270" font-family="DejaVu Sans, sans-serif" font-size="10.5" font-weight="700" fill="#1C1C1A">ColBERT</text>
      <text x="720" y="270" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="8" font-weight="700" fill="#4A4944">8d – 384d / tok</text>
      <text x="528" y="288" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#6A6963">Token-level late interaction (MaxSim)</text>
      <line x1="18" y1="328" x2="742" y2="328" stroke="#DEDDD6" stroke-width="0.8"/>
      <text x="18" y="344" font-family="DejaVu Sans Mono, monospace" font-size="8.5" font-weight="600" letter-spacing="0.5" fill="#6A6963">ARCHITECTURAL PRINCIPLE: THINK COMPACT IN HIDDEN SPACE · EXPAND WIDE ONLY AT OUTPUT</text>
      <text x="742" y="344" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="8.5" font-weight="600" fill="#4A4944">MODELING_ATTO.PY</text>
    </svg>
  </div>
  <div class="mfig-fig-src">SOURCE · VERIFIED DIRECTLY AGAINST NEUML/ATTO-90K-2048D-EMBEDDINGS/MODELING_ATTO.PY</div>
</figure>

### The 4 Secret Ingredients — In Plain English

1. **Right-Sized Vocabulary + Low-Rank Token Bottleneck**
   In standard BERT (`30,522` vocab × `768` dim), the word-lookup table alone costs **23.4 million parameters** before a single attention layer runs! Atto trims vocabulary sizes from `30K` down to `4K`, `1K`, or even `250` tokens on ultra-small checkpoints, AND factorizes embeddings through a narrow `projections` bottleneck (`2d` for the 840-param model, `10d` for the 90K model, `128d` for 14M–28M) before lifting into `hidden_size` via `Linear + SiLU`. NeuML also notes Atto builds on the token-hashing insight from their earlier BERT Hash series for shrinking large vocabularies into compact spaces.
2. **`GatedConvAttentionMixer` — Read Nearby Words First, Then Look Globally**
   Before running global self-attention, Atto runs a lightweight **depthwise 1D convolution (`kernel_size=5`)** across neighboring tokens so each word immediately senses its 5-token local phrase. A single fused linear layer splits those features into `local_gate`, `local_val`, and raw `Q / K / V`. A directional gate (`tanh(a) * sigmoid(b)`) builds `local_features`, and `sigmoid(local_features)` directly **modulates `Q`, `K`, and `V`** before bidirectional multi-head attention (`F.scaled_dot_product_attention`). Think of it as underlining the important phrase *before* scanning the rest of the paragraph.
3. **`PhaseGatedMoE` — Two Specialists, Zero Router Overhead**
   Instead of a heavy Transformer MLP or a Mixture-of-Experts router network that adds extra weights and load-balancing headaches, Atto splits its feed-forward path into two tiny depthwise convolutional experts:
   - **Local Phrase Expert** (`Conv1d`, `kernel_size=3`) — catches tight 3-token phrases.
   - **Dilated Clause Expert** (`Conv1d`, `kernel_size=3, dilation=2`) — sees a wider 5-token span across clauses.
   The wider expert creates a bounded modulator `tanh(dilated)` that directly scales the local expert — `local * (1 + tanh(dilated))` — **with zero routing parameters**. After a `LayerNorm` variance reset and asymmetric `sigmoid * SiLU(value)` gate, it projects back into the residual highway.
4. **Compact Thinking + Wide Output Expansion (`nn.Linear(hidden, embedding_size)`)**
   Look at `atto-90k-2048d`: its entire internal brain runs at **`hidden_size = 32`**, yet one final linear matrix expands every token **64× wider to `2048` dimensions** right before **dimension-wise Max Pooling**! That single matrix costs just `32 × 2048 = 65,536` weights — yet suddenly gives a 90K-parameter model 2,048 independent feature slots to preserve salient terms across a document!

---

## Why Wide Max Pooling Matters (Try It Yourself!)

Beginners often wonder: *why does expanding a 32d vector to 2048d with Max Pooling beat a 384d Mean-Pooled vector, and how does it compare to Sparse and ColBERT?*

Toggle the four modes in **Interactive Lab 02** below. Watch what happens to the exact matching keywords inside a multi-topic passage when you switch from **Mean Pooling** to **Atto Wide Max Pooling**, **Atto Latent Sparse**, and **ColBERT MaxSim**:

<section class="atto-lab" data-atto-pooling data-lang="en" aria-labelledby="atto-lab2-title">
  <div class="atto-lab-head">
    <div>
      <span class="atto-lab-kicker">LIVE INTERACTIVE LAB // 02 · POOLING &amp; REPRESENTATION SIMULATOR</span>
      <h3 class="atto-lab-title" id="atto-lab2-title">See Why Atto's Wide Max Pooling Preserves Keywords That Averaging Blurs</h3>
      <p class="atto-lab-sub">Switch between a medical passage and a PostgreSQL release note, then compare how four retrieval heads compress (or preserve) the matching signals.</p>
    </div>
    <span class="atto-lab-badge">CONCEPT VISUALIZER</span>
  </div>
  <div class="atto-controls">
    <div class="atto-pill-group" role="group" aria-label="Choose retrieval head">
      <button type="button" class="atto-pill" data-atto-mode="mean" aria-pressed="false">1. Mean Pool (384d)</button>
      <button type="button" class="atto-pill" data-atto-mode="max" aria-pressed="true">2. Atto Wide Max (2048d/8192d)</button>
      <button type="button" class="atto-pill" data-atto-mode="sparse" aria-pressed="false">3. Atto Latent Sparse (8192d)</button>
      <button type="button" class="atto-pill" data-atto-mode="colbert" aria-pressed="false">4. ColBERT MaxSim (Per-Token)</button>
    </div>
    <div class="atto-pill-group" role="group" aria-label="Choose sample document">
      <button type="button" class="atto-preset-btn" data-atto-case="medical" aria-pressed="true">Doc A: Migraine &amp; Caffeine</button>
      <button type="button" class="atto-preset-btn" data-atto-case="code" aria-pressed="false">Doc B: PostgreSQL VACUUM</button>
    </div>
  </div>
  <div class="atto-sim-query">
    <span class="atto-sim-tag">QUERY</span>
    <span data-atto-sim-query>Can caffeine help relieve migraine headaches?</span>
  </div>
  <div class="atto-doc-tokens" data-atto-sim-tokens aria-label="Document token salience"></div>
  <div class="atto-sim-grid">
    <div class="atto-vec-panel">
      <h4 class="atto-panel-head">Resulting Dimension / Match Activations (Illustrative)</h4>
      <div data-atto-sim-vecs></div>
    </div>
    <div class="atto-explain-panel">
      <h4 class="atto-panel-head" data-atto-sim-title>Atto Wide Max Pooling</h4>
      <p class="atto-score-big" data-atto-sim-score>Peak Preservation: STRONG</p>
      <p class="atto-explain-copy" data-atto-sim-copy></p>
      <div class="atto-explain-meta" data-atto-sim-meta></div>
    </div>
  </div>
  <div class="atto-lab-foot">
    <span>LAB 02 · Conceptual bridge between max-pooled wide vectors and ColBERT late interaction</span>
    <span>Notice how Max Pooling behaves like encoding-time feature selection</span>
  </div>
</section>

Notice the conceptual beauty NeuML highlights in the paper-style blog post: **ColBERT** keeps every token vector and computes maximum similarity (*MaxSim*) at **query time**, whereas **Atto's wide max-pooled dense models** perform dimension-wise maximum selection at **encoding time**. They are not mathematically identical, yet wide Max Pooling lands in a compelling sweet spot between classic single-vector averaging and full token-level late interaction!

---

## Verified BEIR Benchmarks: Four Surprises (and Honest Engineering Tradeoffs)

NeuML evaluated all Atto models across three BEIR datasets — **ArguAna**, **NFCorpus**, and **SciFact** — using `txtai`'s reproducible [`benchmarks.py`](https://github.com/neuml/txtai/blob/master/examples/benchmarks.py) script (metric: `nDCG@10`). Plotting every verified checkpoint on a logarithmic parameter scale makes the efficiency jump unmistakable:

<figure class="mfig-fig mfig-fig-arch">
  <figcaption>
    <span class="mfig-tag">FIG 02 // EFFICIENCY FRONTIER (LOG SCALE)</span>
    <div class="mfig-fig-title">Atto Pushes Compact Retrieval Two Orders of Magnitude Left</div>
    <p class="mfig-fig-sub">Solid circles: Dense Atto · Hollow diamonds: ColBERT Atto · Gray squares: Sparse Atto · Crosses: BERT Hash, MiniLM, and LightOn baselines · Dashed horizontal line: <code>all-MiniLM-L6-v2</code> (0.4802 at 23M).</p>
  </figcaption>
  <div class="mfig-svg-wrap">
    <svg class="mfig-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 404" width="760" height="404" role="img" aria-label="Efficiency frontier scatter plot comparing BEIR average nDCG@10 against parameter count on a logarithmic scale across Atto Dense, Sparse, ColBERT, and baseline retrieval models">
      <rect x="0" y="0" width="760" height="404" fill="#F5F4F0"/>
      <rect x="8" y="8" width="744" height="388" fill="none" stroke="#DEDDD6" stroke-width="0.8"/>
      <circle cx="84" cy="30" r="4" fill="#1C1C1A"/>
      <text x="94" y="34" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="700" fill="#1C1C1A">Dense Atto</text>
      <path d="M182,25.5 L186.5,30 L182,34.5 L177.5,30 Z" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="1.4"/>
      <text x="193" y="34" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="700" fill="#4A4944">ColBERT Atto</text>
      <rect x="292" y="26" width="8" height="8" fill="#6A6963"/>
      <text x="306" y="34" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="700" fill="#4A4944">Sparse Atto</text>
      <line x1="398" y1="26" x2="406" y2="34" stroke="#6A6963" stroke-width="1.4"/><line x1="406" y1="26" x2="398" y2="34" stroke="#6A6963" stroke-width="1.4"/>
      <text x="412" y="34" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="700" fill="#6A6963">Baselines (BERT Hash / MiniLM / LightOn)</text>
      <line x1="78" y1="311.2" x2="720" y2="311.2" stroke="#DEDDD6" stroke-width="0.7"/>
      <text x="68" y="314.2" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="600" fill="#6A6963">0.20</text>
      <line x1="78" y1="247.4" x2="720" y2="247.4" stroke="#DEDDD6" stroke-width="0.7"/>
      <text x="68" y="250.4" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="600" fill="#6A6963">0.30</text>
      <line x1="78" y1="183.6" x2="720" y2="183.6" stroke="#DEDDD6" stroke-width="0.7"/>
      <text x="68" y="186.6" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="600" fill="#6A6963">0.40</text>
      <line x1="78" y1="119.8" x2="720" y2="119.8" stroke="#DEDDD6" stroke-width="0.7"/>
      <text x="68" y="122.8" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="600" fill="#6A6963">0.50</text>
      <line x1="78" y1="56" x2="720" y2="56" stroke="#DEDDD6" stroke-width="0.7"/>
      <text x="68" y="59" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="600" fill="#6A6963">0.60</text>
      <line x1="111.9" y1="56" x2="111.9" y2="324" stroke="#DEDDD6" stroke-width="0.7" stroke-dasharray="2 3"/>
      <text x="111.9" y="341" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="600" fill="#6A6963">1K</text>
      <line x1="224.6" y1="56" x2="224.6" y2="324" stroke="#DEDDD6" stroke-width="0.7" stroke-dasharray="2 3"/>
      <text x="224.6" y="341" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="600" fill="#6A6963">10K</text>
      <line x1="337.2" y1="56" x2="337.2" y2="324" stroke="#DEDDD6" stroke-width="0.7" stroke-dasharray="2 3"/>
      <text x="337.2" y="341" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="600" fill="#6A6963">100K</text>
      <line x1="449.9" y1="56" x2="449.9" y2="324" stroke="#DEDDD6" stroke-width="0.7" stroke-dasharray="2 3"/>
      <text x="449.9" y="341" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="600" fill="#6A6963">1M</text>
      <line x1="562.5" y1="56" x2="562.5" y2="324" stroke="#DEDDD6" stroke-width="0.7" stroke-dasharray="2 3"/>
      <text x="562.5" y="341" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="600" fill="#6A6963">10M</text>
      <line x1="675.2" y1="56" x2="675.2" y2="324" stroke="#DEDDD6" stroke-width="0.7" stroke-dasharray="2 3"/>
      <text x="675.2" y="341" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="600" fill="#6A6963">100M</text>
      <line x1="78" y1="324" x2="720" y2="324" stroke="#1C1C1A" stroke-width="0.9"/>
      <line x1="78" y1="56" x2="78" y2="324" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="399" y="360" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="9.5" font-weight="700" letter-spacing="0.5" fill="#4A4944">MODEL PARAMETERS (LOG SCALE · 840 TO 174M)</text>
      <text x="24" y="190" text-anchor="middle" transform="rotate(-90 24 190)" font-family="DejaVu Sans Mono, monospace" font-size="9.5" font-weight="700" letter-spacing="0.5" fill="#4A4944">BEIR AVG nDCG@10</text>
      <line x1="78" y1="132.4" x2="720" y2="132.4" stroke="#8F8E88" stroke-width="0.9" stroke-dasharray="4 3"/>
      <text x="84" y="145.4" font-family="DejaVu Sans Mono, monospace" font-size="8" font-weight="600" fill="#6A6963">all-MiniLM-L6-v2 (0.4802 · 23M)</text>
      <polyline points="103.4,238.6 219.4,205.6 332.1,154.6 447.4,131.6 517.7,131.4 579,124.3 607.3,120.1" fill="none" stroke="#6A6963" stroke-width="1" stroke-dasharray="4 3"/>
      <polyline points="287.2,216.5 303.3,204.3 332.1,167.2 449.9,154.7 449.9,147.8 483.8,138.5 579,126.7 588.5,112.9 612.9,111" fill="none" stroke="#1C1C1A" stroke-width="1.3"/>
      <line x1="376.7" y1="303.1" x2="384.7" y2="311.1" stroke="#6A6963" stroke-width="1.4"/><line x1="384.7" y1="303.1" x2="376.7" y2="311.1" stroke="#6A6963" stroke-width="1.4"/>
      <line x1="405.9" y1="246.8" x2="413.9" y2="254.8" stroke="#6A6963" stroke-width="1.4"/><line x1="413.9" y1="246.8" x2="405.9" y2="254.8" stroke="#6A6963" stroke-width="1.4"/>
      <line x1="443.5" y1="191.9" x2="451.5" y2="199.9" stroke="#6A6963" stroke-width="1.4"/><line x1="451.5" y1="191.9" x2="443.5" y2="199.9" stroke="#6A6963" stroke-width="1.4"/>
      <line x1="599.3" y1="128.4" x2="607.3" y2="136.4" stroke="#6A6963" stroke-width="1.4"/><line x1="607.3" y1="128.4" x2="599.3" y2="136.4" stroke="#6A6963" stroke-width="1.4"/>
      <line x1="675.8" y1="75.1" x2="683.8" y2="83.1" stroke="#6A6963" stroke-width="1.4"/><line x1="683.8" y1="75.1" x2="675.8" y2="83.1" stroke="#6A6963" stroke-width="1.4"/>
      <line x1="675.8" y1="86.3" x2="683.8" y2="94.3" stroke="#6A6963" stroke-width="1.4"/><line x1="683.8" y1="86.3" x2="675.8" y2="94.3" stroke="#6A6963" stroke-width="1.4"/>
      <line x1="698.3" y1="93.5" x2="706.3" y2="101.5" stroke="#6A6963" stroke-width="1.4"/><line x1="706.3" y1="93.5" x2="698.3" y2="101.5" stroke="#6A6963" stroke-width="1.4"/>
      <rect x="584.5" y="141.6" width="8" height="8" fill="#6A6963"/>
      <rect x="608.9" y="146.4" width="8" height="8" fill="#6A6963"/>
      <path d="M103.4,234 L108,238.6 L103.4,243.2 L98.8,238.6 Z" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="1.4"/>
      <path d="M219.4,201 L224,205.6 L219.4,210.2 L214.8,205.6 Z" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="1.4"/>
      <path d="M332.1,150 L336.7,154.6 L332.1,159.2 L327.5,154.6 Z" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="1.4"/>
      <path d="M447.4,127 L452,131.6 L447.4,136.2 L442.8,131.6 Z" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="1.4"/>
      <path d="M517.7,126.8 L522.3,131.4 L517.7,136 L513.1,131.4 Z" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="1.4"/>
      <path d="M579,119.7 L583.6,124.3 L579,128.9 L574.4,124.3 Z" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="1.4"/>
      <path d="M607.3,115.5 L611.9,120.1 L607.3,124.7 L602.7,120.1 Z" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="1.4"/>
      <circle cx="287.2" cy="216.5" r="3.4" fill="#1C1C1A"/>
      <circle cx="303.3" cy="204.3" r="3.4" fill="#1C1C1A"/>
      <circle cx="332.1" cy="167.2" r="8.5" fill="none" stroke="#1C1C1A" stroke-width="1"/><circle cx="332.1" cy="167.2" r="4.6" fill="#1C1C1A"/>
      <circle cx="449.9" cy="154.7" r="3.4" fill="#1C1C1A"/>
      <circle cx="449.9" cy="147.8" r="3.4" fill="#1C1C1A"/>
      <circle cx="483.8" cy="138.5" r="3.4" fill="#1C1C1A"/>
      <circle cx="579" cy="126.7" r="3.4" fill="#1C1C1A"/>
      <circle cx="588.5" cy="112.9" r="3.4" fill="#1C1C1A"/>
      <circle cx="607.3" cy="121.9" r="3.4" fill="#1C1C1A"/>
      <circle cx="612.9" cy="111" r="3.4" fill="#1C1C1A"/>
      <line x1="103.4" y1="245.6" x2="115.4" y2="270" stroke="#4A4944" stroke-width="0.7"/>
      <text x="90" y="284" font-family="DejaVu Sans, sans-serif" font-size="9.2" font-weight="700" fill="#1C1C1A">colbert-atto-840-8d</text>
      <text x="90" y="296" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#4A4944">840 params (4.7 KB) · 0.3139</text>
      <line x1="326.1" y1="160.2" x2="246" y2="104" stroke="#1C1C1A" stroke-width="0.8"/>
      <text x="244" y="88" text-anchor="end" font-family="DejaVu Sans, sans-serif" font-size="9.5" font-weight="700" fill="#1C1C1A">atto-90k-2048d (HERO)</text>
      <text x="244" y="100" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#4A4944">0.4257 · 256× fewer params</text>
      <line x1="447.4" y1="124.6" x2="416" y2="104" stroke="#4A4944" stroke-width="0.7"/>
      <text x="418" y="88" text-anchor="end" font-family="DejaVu Sans, sans-serif" font-size="9.2" font-weight="700" fill="#1C1C1A">colbert-950k (0.4816)</text>
      <text x="418" y="100" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#4A4944">Ties 4M ColBERT &amp; MiniLM</text>
      <line x1="588.5" y1="106.9" x2="584" y2="98" stroke="#1C1C1A" stroke-width="0.8"/>
      <text x="604" y="82" text-anchor="end" font-family="DejaVu Sans, sans-serif" font-size="9.2" font-weight="700" fill="#1C1C1A">atto-17m / 28m-8192d</text>
      <text x="604" y="94" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#4A4944">0.5109 / 0.5138 (beats MiniLM)</text>
      <line x1="675.8" y1="75.1" x2="668" y2="66" stroke="#6A6963" stroke-width="0.7"/>
      <text x="718" y="65" text-anchor="end" font-family="DejaVu Sans, sans-serif" font-size="8.8" font-weight="700" fill="#4A4944">DenseOn 110M (0.5638)</text>
      <line x1="485.8" y1="144.5" x2="508" y2="188" stroke="#4A4944" stroke-width="0.7"/>
      <text x="510" y="198" font-family="DejaVu Sans, sans-serif" font-size="8.8" font-weight="700" fill="#1C1C1A">atto-2m-8192d</text>
      <text x="510" y="210" font-family="DejaVu Sans Mono, monospace" font-size="7.8" fill="#4A4944">0.4707 (8.1 MB)</text>
      <line x1="593.5" y1="150.6" x2="626" y2="210" stroke="#6A6963" stroke-width="0.7"/>
      <text x="628" y="218" font-family="DejaVu Sans, sans-serif" font-size="8.8" font-weight="700" fill="#4A4944">sparse-17m</text>
      <text x="628" y="230" font-family="DejaVu Sans Mono, monospace" font-size="7.8" fill="#6A6963">0.4596 (~90% dense)</text>
      <text x="390.7" y="310.1" font-family="DejaVu Sans Mono, monospace" font-size="7.8" fill="#6A6963">BERT Hash Femto (243K · 0.2065)</text>
      <text x="419.9" y="253.8" font-family="DejaVu Sans Mono, monospace" font-size="7.8" fill="#6A6963">BERT Hash Pico (442K · 0.2947)</text>
      <line x1="18" y1="376" x2="742" y2="376" stroke="#DEDDD6" stroke-width="0.8"/>
      <text x="18" y="391" font-family="DejaVu Sans Mono, monospace" font-size="8.2" font-weight="600" letter-spacing="0.4" fill="#6A6963">BEIR SUBSET: ARGUANA · NFCORPUS · SCIFACT (nDCG@10) · SCORED WITH TXTAI BENCHMARKS.PY</text>
    </svg>
  </div>
  <div class="mfig-fig-src">SOURCE · NEUML ATTO OFFICIAL BENCHMARKS (HUGGINGFACE.CO/BLOG/NEUML/INTRODUCING-ATTO)</div>
</figure>

### Key Takeaways From the Numbers

| Highlight Checkpoint | Family | Params (Disk) | Internal → Output | BEIR Avg (`nDCG@10`) | Why It Stands Out |
| :--- | :--- | ---: | :--- | ---: | :--- |
| [`colbert-atto-840-8d`](https://huggingface.co/NeuML/colbert-atto-840-8d) | ColBERT | **840** (`4.7 KB`) | `4d → 8d` (1L, 250 vocab) | **0.3139** | Outscores 442K `bert-hash-pico` (`0.2947`) using 526× fewer parameters |
| [`atto-90k-2048d`](https://huggingface.co/NeuML/atto-90k-2048d-embeddings) | Dense | **90K** (`357 KB`) | `32d → 2048d` (1L, 1K vocab) | **0.4257** | 88.7% of `all-MiniLM-L6-v2` with **256× fewer parameters** |
| [`colbert-atto-950k-128d`](https://huggingface.co/NeuML/colbert-atto-950k-128d) | ColBERT | **950K** (`3.6 MB`) | `128d → 128d` (4L, 4K vocab) | **0.4816** | Virtually ties 4M `colbert-atto-4m-384d` (`0.4818`, 2L, 30K vocab) & MiniLM! |
| [`atto-2m-8192d`](https://huggingface.co/NeuML/atto-2m-8192d-embeddings) | Dense | **2M** (`8.1 MB`) | `128d → 8192d` (4L, 4K vocab) | **0.4707** | 98.0% of MiniLM's average score in an `8.1 MB` file |
| [`atto-17m-8192d-sparse`](https://huggingface.co/NeuML/atto-17m-8192d-sparse-embeddings) | Sparse | **17M** (`67.8 MB`) | `384d → 8192d` (`SpladePooling`) | **0.4596** | Retains ~90% of dense sibling's score without a 30K–50K vocab output head |
| [`atto-17m-8192d`](https://huggingface.co/NeuML/atto-17m-8192d-embeddings) | Dense | **17M** (`67.8 MB`) | `384d → 8192d` (6L, 30K vocab) | **0.5109** | **Beats 23M `all-MiniLM-L6-v2`** (`0.4802`) by `+0.0307` |
| [`atto-28m-8192d`](https://huggingface.co/NeuML/atto-28m-8192d-embeddings) | Dense | **28M** (`108.5 MB`) | `384d → 8192d` (12L, 30K vocab) | **0.5138** | Strongest Dense Atto checkpoint; closes in on 110M `DenseOn` (`0.5638`) |

Look closely at the **`colbert-atto-950k-128d` vs. `colbert-atto-4m-384d`** pair (`0.4816` vs. `0.4818`): why did a 950K model essentially tie a 4M model? Because the 950K checkpoint spent its tiny budget on **depth (4 layers)** with a compact `4K` vocabulary, whereas the 4M checkpoint spent most of its weights on a `30K` vocabulary table with only **2 layers**. **Under tight parameter budgets, deeper contextual reasoning beats giant word tables.**

### Honest Limitations & Tradeoffs You Should Know Before Deploying

NeuML's own post is refreshingly candid about what these numbers *do not* mean — and every production engineer should check these five realities:

1. **Parameter count ≠ total system cost:** `colbert-atto-840-8d` weighs just `4.7 KB`, but because ColBERT stores **one 8d vector per token**, indexing 100,000 long documents still requires token-level storage and MaxSim scoring. That is why ColBERT Atto shines brightest as a **fast second-stage reranker** over top-K candidates.
2. **Wide dense vectors (`8192d`) trade model weights for index RAM:** An uncompressed FP32 `8192d` vector takes `32 KB` per document (~21× larger than `384d`'s `1.5 KB`). For massive corpora, pair wide Atto models with **INT8 / binary quantization** in `txtai` or pick `atto-14m-384d` (`0.4892`, still beating MiniLM at compact `384d`!).
3. **Tiny vocabularies split rare words into longer sequences:** A `250` or `1K` vocabulary keeps weights tiny, but turns uncommon domain terms into more subword pieces, slightly increasing sequence length.
4. **English-only out of the box:** Current checkpoints are pretrained on English Wikipedia (`language: en`) and distilled on English MS MARCO.
5. **Custom modeling code (`trust_remote_code=True`):** Because `AttoModel` is a fresh architecture (`modeling_atto.py`), loading via `txtai`, `transformers`, or `sentence-transformers` requires `trust_remote_code=True` (plus `txtai 9.0+` for sparse/late interaction and `sentence-transformers 6.0+` for `MultiVectorEncoder`).

---

## How Atto Is Trained: Two Clean Stages

Atto deliberately separates *learning English language structure* from *learning retrieval ranking*. Here is NeuML's official two-stage pipeline:

<figure class="atto-avif-fig">
  <img src="/images/neuml-atto/fig-official-training.avif" alt="Official NeuML Atto two-stage training diagram: English Wikipedia Masked Language Modeling produces Base Atto Models, which are then distilled into Dense and Sparse models via DenseOn on MS MARCO 500K, or into ColBERT models via BGE-Gemma on MS MARCO" width="784" height="368" loading="lazy" />
  <figcaption><strong>Official NeuML Atto Training &amp; Distillation Pipeline (compressed native AVIF, 5.3 KB):</strong> Stage 1 pretrains base models via Masked Language Modeling (MLM) on English Wikipedia; Stage 2 distills retrieval skills from LightOn AI's <code>DenseOn</code> (for Dense &amp; Sparse) or <code>BGE-Gemma</code> (for ColBERT via PyLate). Source: <a href="https://huggingface.co/blog/neuml/introducing-atto">NeuML on Hugging Face</a>.</figcaption>
</figure>

1. **Stage 1 — Masked Language Modeling (MLM) on English Wikipedia:** All 16 base checkpoints (such as `NeuML/atto-90k-2048d` and `NeuML/atto-17m-8192d`) first learn vocabulary relationships, syntax, and general semantics by predicting masked tokens on Wikipedia.
2. **Stage 2 — Teacher Distillation for Retrieval:**
   - **Dense & Sparse models** are distilled for 25 epochs from LightOn AI's 110M [**DenseOn**](https://huggingface.co/lightonai/denseon) teacher using [**MS MARCO 500K Triplets**](https://huggingface.co/datasets/bclavie/msmarco-500k-triplets) (`query: ` / `document: ` prompts). Sparse models swap the final pooling layer for `SpladePooling(max, relu)` over the 8192d latent space.
   - **ColBERT models** are distilled using [**PyLate**](https://github.com/lightonai/pylate) on LightOn AI's [**MS MARCO BGE-Gemma**](https://huggingface.co/datasets/lightonai/ms-marco-en-bge-gemma) dataset to preserve fine-grained token representations.

---

## The Bigger Vision: Why Small Means *Specialized*, Not Just Cheap

If you remember only one sentence from NeuML's announcement, make it this one:

> *"Atto is not simply about smaller embedding models. It is about making specialized models practical."*

Most real-world teams do not need one monolithic model that vaguely knows every topic on the internet. A hospital needs clinical terminology; a law firm needs statutory citations; a developer platform needs its own API names and error codes. When base checkpoints weigh **357 KB to 68 MB** and live under **Apache-2.0**, training and serving **separate, laser-focused specialist models** — one for legal contracts, one for internal runbooks, one for scientific papers, one for source code — stops being a multi-GPU luxury and becomes a practical afternoon experiment.

And because [`modeling_atto.py`](https://huggingface.co/NeuML/atto-90k-2048d-embeddings/blob/main/modeling_atto.py) already ships `AttoForMaskedLM` and `AttoForSequenceClassification` alongside `AttoModel`, compact pretrained Atto backbones can also power ultra-fast **routing, intent detection, and specialized decision models** well beyond vector search.

---

## Copy-Paste Quickstart (Verified Against Official Model Cards)

Install the latest packages (`txtai >= 9.0` or `sentence-transformers >= 6.0`):

```bash
pip install -U txtai sentence-transformers
```

### 1. Dense Semantic Search (`atto-90k-2048d` or `atto-17m-8192d`)

```python
import txtai

# Swap to "neuml/atto-17m-8192d-embeddings" (beats MiniLM!) or "neuml/atto-14m-384d-embeddings" (compact 384d)
model = "neuml/atto-90k-2048d-embeddings"

embeddings = txtai.Embeddings(
    path=model,
    content=True,
    vectors={"trust_remote_code": True},
)

docs = [
    "Moderate caffeine intake can help constrict dilated blood vessels during acute migraines.",
    "PostgreSQL VACUUM reclaims storage occupied by dead tuples under MVCC.",
    "NeuML Atto separates compact internal contextual processing from wide output expansion.",
]
embeddings.index(docs)

for hit in embeddings.search("How does Atto stay small yet accurate?", limit=2):
    print(hit)
```

Or with **Sentence-Transformers**:

```python
from sentence_transformers import SentenceTransformer

model = SentenceTransformer("neuml/atto-90k-2048d-embeddings", trust_remote_code=True)
vecs = model.encode(["query: compact semantic search", "document: NeuML Atto uses wide max pooling"])
print(vecs.shape)  # (2, 2048)
```

### 2. Latent-Space Sparse Retrieval (`atto-17m-8192d-sparse`, `txtai 9.0+`)

```python
import txtai

embeddings = txtai.Embeddings(
    sparse="neuml/atto-17m-8192d-sparse-embeddings",
    content=True,
    vectors={"trust_remote_code": True},
)
embeddings.index(["Sparse retrieval in an 8192d learned latent space without a 30K vocab head."])
print(embeddings.search("latent sparse retrieval"))
```

### 3. ColBERT Token-Level Late Interaction & Reranking (`colbert-atto-840-8d` / `colbert-atto-950k-128d`)

```python
from sentence_transformers import MultiVectorEncoder

# Requires sentence-transformers >= 6.0.0; try "neuml/colbert-atto-950k-128d" for MiniLM-tier quality!
model = MultiVectorEncoder("neuml/colbert-atto-840-8d", trust_remote_code=True)

q_emb = model.encode_query("What is the capital of France?")
d_emb = model.encode_document([
    "Paris is the capital and largest city of France.",
    "Berlin is the capital of Germany.",
])
print(q_emb.shape, d_emb[0].shape)
print(model.similarity(q_emb, d_emb))  # MaxSim late-interaction scores
```

---

### Primary Sources & Official Links

<p class="mfig-source-note"><span class="mfig-source-label">VERIFIED SOURCES</span> Every parameter count, architecture detail, tensor dimension, safetensors file size, BEIR nDCG@10 score, and code snippet in this guide was verified directly against canonical primary sources: <a href="https://huggingface.co/blog/neuml/introducing-atto">Atto: Rethinking Compact Embedding Models (NeuML HF Blog)</a> · <a href="https://huggingface.co/collections/NeuML/atto-models">NeuML Atto Model Collection (36 Checkpoints)</a> · <a href="https://huggingface.co/NeuML/atto-90k-2048d-embeddings"><code>atto-90k-2048d-embeddings</code></a> · <a href="https://huggingface.co/NeuML/atto-17m-8192d-embeddings"><code>atto-17m-8192d-embeddings</code></a> · <a href="https://huggingface.co/NeuML/atto-17m-8192d-sparse-embeddings"><code>atto-17m-8192d-sparse-embeddings</code></a> · <a href="https://huggingface.co/NeuML/colbert-atto-840-8d"><code>colbert-atto-840-8d</code></a> · <a href="https://huggingface.co/NeuML/colbert-atto-950k-128d"><code>colbert-atto-950k-128d</code></a> · <a href="https://huggingface.co/NeuML/atto-90k-2048d-embeddings/blob/main/modeling_atto.py"><code>modeling_atto.py</code></a> · <a href="https://github.com/neuml/txtai"><code>neuml/txtai</code></a> · <a href="https://github.com/neuml/txtai/blob/master/examples/benchmarks.py"><code>txtai/examples/benchmarks.py</code></a> · <a href="https://github.com/lightonai/pylate">PyLate</a> · <a href="https://huggingface.co/lightonai/denseon">LightOn DenseOn</a> · <a href="https://huggingface.co/datasets/bclavie/msmarco-500k-triplets">MS MARCO 500K Triplets</a> · <a href="https://huggingface.co/datasets/lightonai/ms-marco-en-bge-gemma">MS MARCO BGE-Gemma</a> · BEIR (<a href="https://huggingface.co/datasets/BeIR/arguana">ArguAna</a>, <a href="https://huggingface.co/datasets/BeIR/nfcorpus">NFCorpus</a>, <a href="https://huggingface.co/datasets/BeIR/scifact">SciFact</a>).</p>

<script defer src="/js/neuml-atto-demo.js"></script>
