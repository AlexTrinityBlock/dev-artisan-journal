---
title: "LastKV: Why Sharing Only the Last Layer's KV Cache Works — Six Counter-Intuitive Insights"
description: "A deep dive into LastKV (COLM 2026 Workshop on Efficient Reasoning): why dropping layer-specific historical KV caches shrinks persistent memory toward 1/L, boosts expressive depth and gradient connectivity, yet brings real training-time and serving trade-offs."
pubDate: 2026-12-27T06:30:00+01:00
category: "AI"
tags: ["KV Cache", "Transformers", "Long Context", "Efficiency", "Research"]
keywords: ["LastKV", "Last Layer Key-Value Cache is All You Need", "KV cache compression", "depth redundancy Transformer", "cross-depth recurrence", "chunked recurrence attention", "COLM 2026 Workshop on Efficient Reasoning", "Zefan Cai LastKV", "vLLM LastKV 8B GQA", "RULER long context benchmark", "VJP gradient flow Transformer", "SWA hybrid KV cache", "NVS PSNR Objaverse DL3DV", "VBench Wan 14B 1.3B", "Mamba-2 YOCO MoBA HySparse comparison"]
cardImage: "./cover.webp"
cardImageAlt: "Editorial visual summarizing LastKV: sharing only the final Transformer layer's KV cache across depth for completed chunks"
readTime: "12 min read"
featured: false
author: "Alex.Hsiao"
---

# LastKV: Why Sharing Only the Last Layer's KV Cache Works — Six Counter-Intuitive Insights

Every standard Transformer keeps a separate **Key-Value (KV) cache** at every layer. For an $L$-layer model processing a sequence of length $T$ with per-token KV dimension $d$, long-term KV memory grows linearly with both sequence length and network depth ($O(TLd)$). Most compression research attacks the *token* axis — evicting low-attention tokens or quantizing entries to lower bit widths. **LastKV** (*Last Layer Key-Value Cache is All You Need*, accepted to the **COLM 2026** — *Conference on Language Modeling* — **Workshop on Efficient Reasoning**) takes a radically different axis: **depth**. It divides the sequence into **chunks** of size $C$, processes each chunk with ordinary parallel causal attention, and once a chunk completes, discards every earlier layer's history — keeping **only the final layer's KV cache** for all layers in future chunks to read.

<p class="mfig-source-note"><strong>Primary Sources:</strong> Paper forum: <a href="https://openreview.net/forum?id=7EzHdJarRE" target="_blank" rel="noopener noreferrer">Last Layer Key-Value Cache is All You Need</a> (OpenReview, COLM 2026 Workshop on Efficient Reasoning) · Official project page: <a href="https://zefan-cai.github.io/LastKV.github.io/" target="_blank" rel="noopener noreferrer">LastKV Project Page</a> · Official code &amp; vLLM backend: <a href="https://github.com/Zefan-Cai/LastKV" target="_blank" rel="noopener noreferrer">Zefan-Cai/LastKV (GitHub)</a>.</p>

What makes LastKV genuinely interesting is not merely "a smaller KV cache." When you actually trace its forward pass, backward pass, training throughput, serving layout, and non-uniform benchmark scores, **six counter-intuitive insights** jump out — insights that challenge the usual mental model of memory-vs-quality trade-offs in long-context Transformers.

## How LastKV Works in One Equation

LastKV partitions a sequence of $T$ tokens into chunks of $C$ tokens:

1. **Intra-chunk parallel attention:** Inside the active chunk $t$, every layer computes standard causal self-attention over its own current-chunk KV states — preserving parallel training and prefill inside the chunk.
2. **Cross-chunk shared history:** For all older completed chunks ($1, \dots, t - 2$), every layer attends to the **single shared last-layer KV cache** instead of its own layer-specific history.
3. **Boundary blending (chunk $t - 1$):** For the immediately preceding chunk $t - 1$, learned **per-head gates** blend each layer's local KV with the shared last-layer KV (plus learned per-head value scales on incoming deep values in the released 8B implementation), smoothing the representational jump across chunk boundaries.

With $L$ layers, total sequence length $T$, and chunk size $C$, the **persistent KV ratio** relative to a standard Transformer (assuming equal KV widths, deduplicated storage, and excluding temporary buffers and training activations) is:

$$\frac{\text{Persistent KV}_{\text{LastKV}}}{\text{Persistent KV}_{\text{Transformer}}} = \frac{T + (L - 1)C}{LT} \xrightarrow{T \gg C} \frac{1}{L}$$

Notice the boundary case: setting $C = T$ collapses the ratio to $1$ and recovers a plain Transformer. In a **Sliding Window Attention (SWA) Hybrid** architecture (blocks of three local SWA layers followed by one full-attention layer), LastKV can apply either to *all layers* (routing SWA history through the shared last-layer KV inside the window $W$) or to *full layers only* (leaving SWA layers with their own windowed cache).

<figure class="mfig"><img src="/images/lastkv/fig01-architecture-ratio.svg" alt="Diagram illustrating LastKV cross-depth recurrence across chunks and the persistent KV ratio (T + (L-1)C)/(LT) approaching 1/L" width="920" height="420" loading="lazy" /><figcaption><strong>Cross-depth recurrence &amp; persistent KV scaling.</strong> While tokens within the active chunk $t$ run standard parallel causal attention, older completed chunks expose only the last layer's KV cache to every layer in future chunks. As $T/C$ grows, persistent KV storage approaches $1/L$ of a standard Transformer (adapted from the official LastKV specification).</figcaption></figure>

---

## Six Counter-Intuitive Insights from LastKV

### Insight 1: Depth Redundancy Is Orthogonal to Token Redundancy

Mainstream KV cache compression — token eviction (e.g., H2O, which keeps high-attention "heavy-hitter" tokens, and StreamingLLM, which retains initial attention-sink and recent tokens), sparse block routing, and INT4/FP8 quantization — assumes redundancy lives along the **sequence (token)** dimension or numerical precision. You either throw away old tokens or approximate their vectors.

LastKV keeps **100% of past tokens directly addressable by attention**, but compresses along the **depth (layer)** dimension: instead of caching $L$ separate snapshots of each historical token at layers $1, 2, \dots, L$, it keeps only the refined layer-$L$ representation. That makes LastKV structurally **orthogonal** to token-level methods and quantization: in principle, you could still apply precision reduction or eviction on top of the already-shared single-layer history.

### Insight 2: Compressing Memory Actually *Increases* Expressive Depth

Normally, shrinking a cache is a lossy compromise. In LastKV, forcing shallow layers to read the final layer's KV of past chunks creates **cross-depth recurrence**:

$$\text{Chunk } 1 \xrightarrow{\text{Layers } 1 \to L} \text{KV}_L^{(1)} \xrightarrow{\text{read by Layers } 1 \dots L} \text{Chunk } 2 \xrightarrow{\text{Layers } 1 \to L} \text{KV}_L^{(2)} \longrightarrow \dots$$

In a standard Transformer, layer 1 of token 10,000 can *only* inspect layer-1 features of token 100 — it is architecturally blind to the deep, multi-layer reasoning the network already computed at token 100. In LastKV, **every** layer of a future chunk sees the deepest completed representations of past chunks. By deleting shallow historical caches, the model inadvertently gains **effective depth across time** while retaining full intra-chunk parallelism.

### Insight 3: A Surprise in the Backward Pass (With a Careful Caveat)

Retaining the computation graph of the shared last-layer KV changes gradient propagation dramatically. During backpropagation via **Vector-Jacobian Products (VJPs)**, a loss at a late chunk can flow backward through the shared last-layer KV directly into earlier deep layers — and through them, into shallow layers of earlier chunks.

On randomly initialized 6-layer probe models reported on the official project page, retaining this graph expands backward gradient connectivity drastically:

- At layer $\ell = 1$, active cross-chunk gradient paths jump from **`0/35` → `35/35`**.
- At layer $\ell = 3$, active cross-chunk gradient paths jump from **`0/21` → `21/21`**.
- When the shared KV is **detached** (stopping gradients across chunk boundaries), those counts collapse right back to **`0`**.

<figure class="mfig"><img src="/images/lastkv/fig03-gradients.avif" alt="Official LastKV gradient-flow routes and connectivity heatmaps across layers" width="1200" height="687" loading="lazy" /><figcaption><strong>Recurrence and gradient flow.</strong> Retaining the shared KV computation graph lets later losses reach the computations producing earlier deep states in randomly initialized 6-layer models. Source: <a href="https://zefan-cai.github.io/LastKV.github.io/" target="_blank" rel="noopener noreferrer">Official LastKV Project Page</a> (<code>assets/figures/gradients.webp</code>).</figcaption></figure>

The authors are refreshingly disciplined here: **broader gradient connectivity alone does not establish better optimization.** Having a path does not guarantee well-conditioned gradients or faster convergence — it simply explains why cross-depth recurrence is mathematically a very different dynamical system from standard layer-isolated causal attention.

### Insight 4: Physical KV Memory ≠ Free Lunch in Training Time

A tempting misreading of "10× smaller KV cache" is "10× faster and 10× less total GPU memory." The measured **A100-SXM4-80GB** numbers on the official project page dispel both myths immediately:

- **Physical KV savings are not total GPU-memory savings:** Weights, optimizer states, activations, and temporary attention workspaces are excluded from the KV figures.
- **Dense attention remains quadratic** in sequence length.
- **Training time increases** on matched LLM and video workloads because chunked recurrence and recomputation/boundary handling add step overhead — and **chunk size $C$ controls that tax**: smaller **`1K` chunks** incur a **`2.11×`** training slowdown, while widening chunks to **`8K`** narrows the overhead to **`1.08×`**.

<figure class="mfig"><img src="/images/lastkv/fig02-efficiency.avif" alt="Official LastKV four-panel efficiency chart showing chunk-size ablation, training time, prefill KV, and decode KV" width="1200" height="318" loading="lazy" /><figcaption><strong>Efficiency and chunk-size trade-offs on A100-SXM4-80GB.</strong> Larger chunks sharply reduce training-step overhead while keeping massive prefill and decode KV reductions across NVS (Novel View Synthesis), Video 1.3B, and LLMs (760M, 1.5B, 3B). Source: <a href="https://zefan-cai.github.io/LastKV.github.io/" target="_blank" rel="noopener noreferrer">Official LastKV Project Page</a> (<code>assets/figures/efficiency.webp</code>).</figcaption></figure>

Below are the exact matched A100-SXM4-80GB measurements (LLMs trained at 32K context and evaluated with a 128K inference prefix using 4K chunks; decode KV measured after 128 additional generated tokens; 1.5B and 3B training fixtures use matched random initialization for runtime measurement):

| Workload | Train Time: Transformer (s/step) ↓ | Train Time: LastKV (s/step) ↓ | Prefill KV: Transformer (GiB) ↓ | Prefill KV: LastKV (GiB) ↓ | Decode KV: Transformer (GiB) ↓ | Decode KV: LastKV (GiB) ↓ |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **NVS** | 1.99 | **1.89** | 0.375 | **0.047** | 0.375 | **0.047** |
| **Video 1.3B** | **13.65** | 15.08 | 11.247 | **1.982** | 12.854 | **2.035** |
| **LLM 760M** | **2.91** | 3.28 | 18.000 | **1.875** | 18.035 | **1.876** |
| **LLM 1.5B** | **4.31** | 4.89 | 25.000 | **2.562** | 25.049 | **2.564** |
| **LLM 3B** | **7.12** | 7.81 | 36.000 | **3.750** | 36.070 | **3.753** |

*Note: Bold marks the lower (better) value in each pair. Memory counts shared physical self-attention KV allocations once, including retained local buffers, excluding model weights and temporary workspaces.*

### Insight 5: Practical vLLM Serving Reality on 8B GQA (`32×` Smaller Paged KV)

How does this look in a real serving engine? The official repository includes a dedicated **vLLM 0.25** backend (`vllm/`, built on the open-source high-throughput LLM serving engine) for **`ZefanCai/LastKV-LLM-8B-Base`** (a 32-layer **Grouped-Query Attention (GQA)** model with 8.03B parameters, released in two BF16 revisions: `main` / `8k-step-059904` and `256k-step-001209`, using $C = 1{,}024$ tokens per chunk).

The serving memory layout splits cleanly into two pools:

1. **Fixed per-sequence ring buffer:** Each concurrent sequence slot reserves a **two-chunk ring** of per-layer K/V — **`256 MiB`** per sequence on the 8B model. Therefore `--max-num-seqs` sets a fixed VRAM reservation up front (e.g., 32 sequences = 8 GiB of ring buffers).
2. **Paged final-layer history pool:** Older completed chunks keep **only the final layer's K/V** in vLLM's paged 16-token blocks: **`4 KiB/token`**, versus **`128 KiB/token`** for a standard Transformer of the same shape — a **`32×` reduction in per-token paged KV**.

The repository also documents an honest **numerical caveat** on H100 (SM90): against the reference Transformers implementation (`llm/`) over 1.5K- and 5K-token prompts, both `--eager` and the fast path (`RMARIN_FAST=1` with FlashAttention 3, fused norms, CUDA graphs, and the default 32 sequences) differ by a mean $|\Delta\text{logprob}|$ of **`0.004–0.007`** with **`99.3–99.7%`** top-1 agreement. However, raising `--max-num-seqs 64` increases mean $|\Delta\text{logprob}|$ on the 5K prompt to **`0.011`** (`99.2%` top-1), and the README explicitly states that **the cause has not yet been identified**.

### Insight 6: Non-Uniform Gains — Where It Soars vs. Where It Ties

LastKV is **not** a uniform win on every metric, and reading the numbers closely reveals exactly *what* cross-depth recurrence helps most:

- **124M vs. 760M long-context reversal:** At 124M, LastKV's **tail loss** (validation loss on tokens 30K+) is slightly *worse* than Transformer (`3.1067` vs `3.0869`), yet its **RULER** retrieval average jumps **`+3.53` percentage points** (`16.52% → 20.05%`). At 760M, the pattern flips: tail loss becomes *better* (`2.556` vs `2.598`), while RULER essentially ties (`34.3%` vs `34.2%`).
- **Massive jumps in state tracking & recall:** On synthetic 2K-context tasks requiring crisp tracking of past state transitions and key-value bindings, LastKV leaps from **`68.4%` → `100.0%`** on **Multi-Query Associative Recall** and from **`78.8%` → `92.6%`** on **Mode Switch**.

---

## Full Benchmark Results Across Four Domains

### 1. Long-Context Language Modeling (32K Context)

Pretrained at 32K context; **Tail loss** measures the 30K+ token positions, and **RULER** averages retrieval accuracy across 4K, 8K, 16K, and 32K. Selected baselines from the official project page:

| Model | 124M Tail Loss ↓ | 124M RULER (%) ↑ | 760M Tail Loss ↓ | 760M RULER (%) ↑ |
| :--- | :---: | :---: | :---: | :---: |
| Transformer | 3.0869 | 16.52 | 2.598 | 34.2 |
| Mamba-2 | 3.085 | 13.0 | 2.586 | 23.5 |
| Kimi Delta Attention | **3.057** | 12.1 | 2.571 | 22.8 |
| MoBA | 3.0872 | 14.70 | 2.563 | 34.2 |
| LaCT | 3.123 | 8.5 | 2.579 | 23.2 |
| YOCO | 3.0672 | 15.14 | 2.575 | 26.4 |
| HySparse | 3.0835 | 18.74 | 2.636 | 30.2 |
| **LastKV** | 3.1067 | **20.05** | **2.556** | **34.3** |

<figure class="mfig"><img src="/images/lastkv/fig04-language-loss.avif" alt="Official LastKV per-token validation loss across 32K context on a log-scaled position axis" width="1200" height="340" loading="lazy" /><figcaption><strong>Per-token validation loss across 32K context.</strong> Positions below 2K are omitted; x-axis is log-scaled. Lower is better. Source: <a href="https://zefan-cai.github.io/LastKV.github.io/" target="_blank" rel="noopener noreferrer">Official LastKV Project Page</a> (<code>assets/figures/language-loss.webp</code>).</figcaption></figure>

### 2. State Tracking & Memory Retention (2K Context, 7 Task Families)

LastKV is best or tied-best on five of the seven synthetic task families in the full paper comparison. Paired token accuracy (%) at 2K context:

| Task | Transformer (%) ↑ | LastKV (%) ↑ | Delta (pp) |
| :--- | :---: | :---: | :---: |
| Fixed finite-state automaton | 40.7 | **43.2** | +2.5 |
| Mode switch | 78.8 | **92.6** | **+13.8** |
| Generalized modular sum | 11.4 | **21.3** | +9.9 |
| Group word | 25.3 | **27.6** | +2.3 |
| Permutation composition | 57.7 | **59.8** | +2.1 |
| Multi-query associative recall | 68.4 | **100.0** | **+31.6** |
| Selective copy | 99.9 | **100.0** | +0.1 |

### 3. Novel View Synthesis (NVS)

Reconstruction quality measured in **Peak Signal-to-Noise Ratio (PSNR, in decibels / dB)** — higher is better:

| Model | Objaverse PSNR (dB) ↑ | DL3DV PSNR (dB) ↑ |
| :--- | :---: | :---: |
| Transformer | 25.36 | 17.41 |
| DeltaNet | 23.94 | 15.82 |
| Gated DeltaNet | 24.32 | 16.05 |
| LaCT | 23.99 | 16.14 |
| **LastKV** | **25.94†** | **17.80** |

*Caveat (`†`): The Objaverse LastKV score (`25.94 dB`) comes from logged in-training evaluation with **random view draws**, whereas all other NVS results use **fixed-view full-test evaluation**.*

<figure class="mfig"><img src="/images/lastkv/fig05-nvs.avif" alt="Official LastKV NVS reconstruction PSNR curve as observed views increase" width="1200" height="408" loading="lazy" /><figcaption><strong>NVS reconstruction quality as observed views grow.</strong> Per-view PSNR (dB); higher is better. Note the Objaverse LastKV curve uses logged in-training random-view draws. Source: <a href="https://zefan-cai.github.io/LastKV.github.io/" target="_blank" rel="noopener noreferrer">Official LastKV Project Page</a> (<code>assets/figures/nvs.webp</code>).</figcaption></figure>

### 4. Autoregressive Video Generation (VBench)

After teacher-forced fine-tuning on Wan-based causal text-to-video models, evaluated with **VBench** across **4,730 generated videos** (946 prompts × 5 samples):

| Model | Quality (%) ↑ | Semantic (%) ↑ | Total (%) ↑ |
| :--- | :---: | :---: | :---: |
| Transformer 1.3B | 83.1 | 76.5 | 81.8 |
| **LastKV 1.3B** | **83.5** | **78.0** | **82.4** |
| Transformer 14B | 82.2 | 72.7 | 80.3 |
| **LastKV 14B** | **83.0** | **76.4** | **81.6** |

Notice that the **Semantic** score jumps substantially more than Quality at 14B (`72.7 → 76.4`, `+3.7 pp`), aligning with the qualitative claim that feeding deep past representations back into every layer improves prompt adherence and long-horizon coherence.

---

## Limitations & What This Means for Practitioners

If you are evaluating LastKV for real-world systems, keep four grounded boundaries in mind:

1. **You cannot drop LastKV into a stock Llama/Transformers `DynamicCache`:** Pretrained weights expect chunk-aligned recurrence, per-head boundary blending, and incoming value scaling. Loading requires custom architecture support (provided in `llm/` and `vllm/`).
2. **Small chunks hurt training throughput:** Choose chunk size $C$ deliberately — `1K` chunks double training time (`2.11×`), while `8K` chunks bring overhead down to `1.08×` at the cost of a larger retained local buffer $(L - 1)C$.
3. **Evaluation caveats matter:** The 124M tail-loss regression, the 760M RULER tie, the Objaverse random-view evaluation caveat (`†`), and the unidentified `max-num-seqs=64` vLLM numeric drift (`0.011` mean $|\Delta\text{logprob}|$) are all openly documented — respect them before assuming universal dominance.
4. **Attention itself is still $O(T^2)$:** LastKV solves *historical KV capacity* (and enables cross-depth recurrence), not the quadratic FLOPs of dense attention. Pairing it with SWA Hybrid layers or sparse attention is a natural next step.

---

## Glossary / Terminology Reference

| Term / Abbreviation | Definition |
| :--- | :--- |
| **KV Cache** | Key-Value Cache — stored attention Key and Value tensors from past tokens so autoregressive decoding avoids recomputing them. |
| **LastKV** | *Last Layer Key-Value Cache is All You Need* — shares only the final layer's KV cache for older completed chunks across all layers. |
| **Chunk ($C$)** | Contiguous block of $C$ tokens processed in parallel inside each recurrent step (e.g., $C = 1{,}024$ for the released 8B model, $C = 4{,}096$ in the 128K A100 measurements). |
| **Cross-depth recurrence** | Feedback loop where deep final-layer KV states from earlier chunks are read by *all* layers (including shallow ones) of subsequent chunks. |
| **Per-head gate / blending** | Learned per-head parameters that mix a layer's local KV with the shared last-layer KV on the immediately preceding chunk ($t - 1$) to smooth boundaries. |
| **SWA Hybrid** | Sliding Window Attention hybrid — alternates blocks of local windowed attention layers (e.g., 3 layers with window $W$) with 1 full-attention layer. |
| **GQA** | Grouped-Query Attention — multiple query heads share fewer K/V heads to reduce KV cache size (e.g., 8B Llama/Marin-style models). |
| **RULER** | Long-context retrieval and reasoning benchmark suite; reported here as the average accuracy across 4K, 8K, 16K, and 32K lengths. |
| **VJP** | Vector-Jacobian Product — the core backward-pass operation in reverse-mode automatic differentiation (backpropagation). |
| **Tail loss** | Cross-entropy validation loss measured specifically on the late tail portion of a long sequence (30K+ tokens in the 32K LM benchmark). |
| **NVS** | Novel View Synthesis — generating unseen camera viewpoints of a 3D scene from observed context images and camera poses. |
| **PSNR** | Peak Signal-to-Noise Ratio (dB) — reconstruction fidelity metric comparing rendered images to ground truth; higher is better. |
| **VBench** | Comprehensive video generation benchmark reporting Quality, Semantic adherence, and weighted Total scores. |
| **EMA** | Exponential Moving Average — smoothed checkpoint weights commonly used for video/diffusion model inference (default for LastKV Wan weights). |
| **MiB / KiB / GiB** | Binary memory units (powers of 1,024): $1\text{ KiB} = 1{,}024\text{ B}$, $1\text{ MiB} = 1{,}024\text{ KiB}$, $1\text{ GiB} = 1{,}024\text{ MiB}$. |
| **YOCO** | *You Only Cache Once* — decoder-decoder architecture that computes KV cache once and reuses it in upper cross-attention layers. |
| **MoBA** | *Mixture of Block Attention* — sparse attention baseline that dynamically routes queries to relevant KV blocks. |
| **Mamba-2** | State-space sequence model (**SSM**, using State Space Duality / SSD) replacing softmax attention with linear-time recurrent state updates. |
| **DeltaNet** | Linear attention variant applying delta-rule updates to fast-weight associative memory (also in Gated DeltaNet and Kimi Delta Attention variants). |
| **LaCT** | *Large Chunk Test-Time Training* — baseline using large chunks to update fast weights at test time. |
| **HySparse** | Hybrid sparse-attention long-context baseline evaluated alongside LastKV. |

---

<p class="mfig-source-note"><strong>Verified Primary Sources &amp; Transparency Note:</strong> OpenReview forum: <a href="https://openreview.net/forum?id=7EzHdJarRE" target="_blank" rel="noopener noreferrer">Last Layer Key-Value Cache is All You Need</a> · Official project page: <a href="https://zefan-cai.github.io/LastKV.github.io/" target="_blank" rel="noopener noreferrer">zefan-cai.github.io/LastKV.github.io</a> · Official BibTeX: <a href="https://zefan-cai.github.io/LastKV.github.io/citation.bib" target="_blank" rel="noopener noreferrer">citation.bib</a> · GitHub repository: <a href="https://github.com/Zefan-Cai/LastKV" target="_blank" rel="noopener noreferrer">Zefan-Cai/LastKV</a> · Hugging Face collection: <a href="https://huggingface.co/collections/ZefanCai/lastkv" target="_blank" rel="noopener noreferrer">ZefanCai/lastkv</a> · Public 8B checkpoint: <a href="https://huggingface.co/ZefanCai/LastKV-LLM-8B-Base" target="_blank" rel="noopener noreferrer">ZefanCai/LastKV-LLM-8B-Base</a> (Wan checkpoints referenced in the repo: <code>ZefanCai/LastKV-Wan-1.3B</code> and <code>ZefanCai/LastKV-Wan-14B</code>). <em>Transparency note:</em> OpenReview's API/forum sits behind a challenge gate, so all architecture details, benchmark tables, serving figures, and caveats in this article were verified directly from the authors' official project page, BibTeX, GitHub repository (<code>README.md</code>, <code>llm/README.md</code>, <code>vllm/README.md</code>), and official figures; direct OpenReview reviewer comments were not accessed.</p>
