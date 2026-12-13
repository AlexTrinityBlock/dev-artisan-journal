---
title: "MiniMax M4: 2.74T MoE Scaling, MSA2 Lookahead, and 28-Expert RL Under Compute Constraints"
description: "Inside MiniMax M4, a 2.74T-total / 66B-active multimodal MoE with a 1M-token context window combining MSA2 lookahead sparse attention, MFlashKV SSD offloading, and 28 RL experts distilled via MOPD to win 27 of 30 open-weight SOTA benchmarks."
pubDate: 2026-12-03T00:06:34+01:00
category: "AI Research"
tags: ["LLM", "MiniMax M4", "MoE", "Sparse Attention", "Reinforcement Learning", "Inference"]
keywords: ["MiniMax M4", "Mixture of Experts", "MoE", "MSA2 Lookahead", "MFlashKV", "Multimodal AI", "Reinforcement Learning", "LLM Inference", "Open-Weight LLM", "AI Research Engineer"]
featured: false
author: "Alex Trinity"
readTime: "14 min read"
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover featuring MiniMax official logo, Figure 1 agentic benchmarks, Ascend 950DT serving efficiency, and M4 specs"
---

On December 3, 2026, MiniMax released **MiniMax M4** (`MiniMax-M4`), a `2.74T`-parameter (`66B` active) natively multimodal Mixture-of-Experts flagship built explicitly around a constraint most frontier labs treat as secondary: **hardware and compute efficiency**. Rather than chasing dense parameter counts or relying exclusively on top-bin HBM clusters, MiniMax co-designed the attention kernel, KV-cache storage layout, quantization schedule, and post-training reinforcement learning pipeline as a single stack—achieving open-weight state-of-the-art on **27 of 30** agentic, systems, chip-design, and finance benchmarks while serving `1,589 tokens/s` per chip at `100 tokens/s` per user on Huawei Ascend 950DT.

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://github.com/MiniMax-AI/MiniMax-M4/blob/main/docs/MiniMax_M4_Technical_Report.pdf" target="_blank" rel="noopener noreferrer">MiniMax-M4: Scaling Model Intelligence Under Compute Constraints</a> (Technical Report PDF) · <a href="https://github.com/MiniMax-AI/MiniMax-M4" target="_blank" rel="noopener noreferrer">MiniMax-AI/MiniMax-M4</a> (GitHub) · <a href="https://platform.minimax.io/docs/release-notes/models" target="_blank" rel="noopener noreferrer">Models - MiniMax API Docs</a> · <a href="https://huggingface.co/MiniMaxAI" target="_blank" rel="noopener noreferrer">MiniMaxAI on Hugging Face</a> (weights pending release)</p>

<figure class="mfig-frame">
<img src="/images/minimax-m4/fig01-agentic-overview.avif" alt="MiniMax M4 Figure 1 showing six core agentic coding and finance benchmark comparisons on the left and Ascend 950DT versus GB300 and GB200 decoding throughput curves on the right" loading="eager" />
<figcaption>FIG 01 // Overview of MiniMax M4 agentic performance across six flagship evaluations and hardware-normalized decoding throughput on Ascend 950DT vs. NVIDIA GB300 and GB200 baselines (MiniMax-M4 Technical Report, Figure 1).</figcaption>
</figure>

Two themes run through the technical report: **memory-bandwidth decoupling** in long-context inference, and **non-saturating RL scaling** via specialization followed by on-policy distillation. Both address bottlenecks that normally force teams to choose between intelligence and deployability.

## 1. Backbone & Multimodal Architecture: 2.74T Total, 66B Active

MiniMax M4 scales to **2.74 trillion total parameters** across `68` transformer layers with a hidden dimension of `d = 7,168`, while activating **66 billion parameters per token**:

| Component | Specification |
|---|---|
| **Total / Active Parameters** | `2.74T` total / `66B` active per token |
| **Context Window** | `1,000,000` (`1M`) tokens |
| **Layer Stack** | `68` total layers (`4` dense layers + `64` MoE layers) |
| **MoE Routing** | `384` routed experts (`top-4` per token) + `1` shared expert; `d_ff = 5,120` |
| **Normalization** | Zero-centered RMSNorm + per-head QK-Norm |
| **Attention** | MiniMax Sparse Attention 2 (`MSA2`) across all `68` layers (`H_q = 128`, `H_kv = 1`, `d_h = 256`) |
| **Vision Encoder** | `MiniMax ViT` (`~631M` params, `32` layers, GELU FFN, 3D RoPE, no `[CLS]` or abs pos embed) |
| **Visual Token Compression** | `2x14x14` spatio-temporal patch embed + `2x2` spatial merge MLP (`4x` image / `8x` video reduction) |
| **Speculative Draft Model** | `DSpark` (`5`-layer dense draft model trained jointly with Rollout Anchor Replay) |

<figure class="mfig-frame">
<img src="/images/minimax-m4/fig03-m4-architecture.avif" alt="MiniMax M4 architecture diagram illustrating stacked MSA2 blocks with m=2 indexer lookahead, 4x compressed indexer, shared-KV MQA, and modality-separated MoE load balancing" loading="lazy" />
<figcaption>FIG 02 // MiniMax M4 backbone architecture: MSA2 attention with m=2 lookahead, 4x key-compressed indexer, shared-KV MQA with rotary-free values, and modality-separated MoE routing (MiniMax-M4 Technical Report, Figure 3).</figcaption>
</figure>

### Native Vision Pathway & Modality-Separated Routing

Rather than bolting on a separate adapter late in training, MiniMax M4 routes visual tokens through a **631M-parameter MiniMax ViT** (`32` layers, GELU FFN) that drops absolute positional embeddings and `[CLS]` tokens in favor of **3D RoPE** (`26` rotary dimensions each for temporal `t`, height `h`, and width `w` inside `80`-dim heads). Inputs are resized to multiples of `28` px and compressed via a `2x14x14` patch embedding (merging two video frames temporally) followed by a `2x2` spatial merge MLP—yielding `4x` token reduction for static images and `8x` for video frame pairs.

Mixing text and vision tokens inside the same `384`-expert MoE layers creates a subtle routing hazard: dense visual patches can starve text experts or collapse routing diversity. M4 resolves this with **modality-separated MoE load balancing**—applying token-choice routing with stateful bias updates for text tokens, while switching to block-wise expert-choice routing for visual tokens.

## 2. MSA2 & MFlashKV: Overlapping Lookahead with 4 KiB SSD Pages

Long-context serving at `1M` tokens is fundamentally an I/O problem. Standard Multi-Head Latent Attention or naive sparse attention still stalls GPU tensor cores waiting on KV-cache fetches from HBM or host/NVMe storage. **MiniMax Sparse Attention 2 (MSA2)** attacks both arithmetic intensity and memory latency simultaneously:

1. **Extreme Shared-KV MQA (`G = 128`):** Every layer pairs `H_q = 128` query heads with a **single** shared key-value head (`H_kv = 1`) of dimension `d_h = 256`, maximizing arithmetic intensity per byte loaded.
2. **Rotary-Free Values (`192` dims):** RoPE is applied only to `d_R = 64` dimensions of each key (`k_j = [R_j c_j^R; c_j^N]`), while the value vector `v_j = c_j^N` uses strictly the **`192` non-rotary dimensions**. Eliminating inverse rotation on values avoids BF16/FP8 rounding drift and simplifies shared-KV decoding.
3. **SSD-Aligned Fine-Grained Blocks (`B_k = 16`):** Keys and values are partitioned into `16`-token blocks. In FP8 (8-bit KV), a single `16 x 256` block occupies **`4,096` bytes (`4 KiB`)**—matching a physical SSD page one-to-one. The indexer selects `k = 128` blocks per query (`2,048` recalled tokens).
4. **4x Compressed Multi-Head Indexer:** An Index Branch with `H_I = 16` query heads and a single `d_I = 128` key head (`d_R = 64` RoPE) compresses keys `4x` along the sequence dimension (`4` compressed keys per `16`-token block), cutting index scoring cost.
5. **Indexer Lookahead (`m = 2`):** For every layer `n >= 2` (the first two layers omit lookahead), the Index Branch reads the post-attention residual `x'_{n-2}` from **two layers earlier**. That gives the system two full MoE blocks plus one intervening attention block to score blocks and prefetch `4 KiB` KV pages asynchronously before layer `n` needs them.

<figure class="mfig-frame">
<img src="/images/minimax-m4/msa2-lookahead-pipeline.svg" alt="Monochrome pipeline diagram showing MSA2 lookahead distance m=2 overlapping index scoring and MFlashKV 4 KiB SSD page prefetch across intervening MoE and attention layers" loading="lazy" />
<figcaption>FIG 03 // MSA2 lookahead pipeline (m = 2): layer n's Index Branch reads residual x'_{n-2} two layers ahead, overlapping 4x-compressed block selection and MFlashKV 4 KiB SSD prefetch with intervening MoE and attention compute.</figcaption>
</figure>

Across sparse attention kernels, MSA2 delivers substantial throughput gains over MiniMax's prior MSA and peer sparse designs: **`3.98x`** in BF16 Forward, **`1.54x`** in BF16 Backward, **`4.48x`** in FP8 Prefill, and **`8.00x`** in FP8 Decode relative to MSA.

<figure class="mfig-frame">
<img src="/images/minimax-m4/fig04-msa2-kernel-tflops.avif" alt="Bar chart comparing relative sparse attention kernel TFLOP/s across QSA, GLM DSA, V4-Pro CSA, MSA, and MSA2 for BF16 Forward, BF16 Backward, FP8 Prefill, and FP8 Decode" loading="lazy" />
<figcaption>FIG 04 // Relative sparse attention kernel TFLOP/s vs. MSA: MSA2 reaches 3.98x in BF16 Forward, 1.54x in BF16 Backward, 4.48x in FP8 Prefill, and 8.00x in FP8 Decode (MiniMax-M4 Technical Report, Figure 6).</figcaption>
</figure>

### MFlashKV, Fast MegaEngine, and Ascend 950DT Serving

To turn algorithmic sparsity into real-world serving density, **MFlashKV** offloads cold KV histories to local or remote SSDs via GPU-driven asynchronous I/O in `4 KiB` pages, driven directly by MSA2's `m = 2` lookahead prefetches. **Fast MegaEngine** executes persistent megakernels across `8`-way tensor parallelism while dedicating a single GPU rank (`Rank 0`) to run the Index Branch.

<figure class="mfig-frame">
<img src="/images/minimax-m4/fig05-mflashkv-timeline.avif" alt="Execution timeline of MFlashKV showing lookahead indexing at layer n-2 and asynchronous SSD KV reads overlapping with intervening MoE and attention computation" loading="lazy" />
<figcaption>FIG 05 // MFlashKV execution timeline: lookahead indexing and asynchronous 4 KiB SSD page reads hide storage latency behind two MoE blocks and one attention block (MiniMax-M4 Technical Report, Figure 11).</figcaption>
</figure>

The payoff shows up clearly on **Huawei Ascend 950DT**: despite having **`0.50x` HBM capacity** (`144` vs `288` GB), **`0.50x` HBM bandwidth** (`4` vs `8` TB/s), **`0.20x` FP8 peak** (`1` vs `5` PFLOPS), and **`0.13x` FP4 peak** (`2` vs `15` PFLOPS) compared to NVIDIA GB300, M4 achieves **`1,589 tokens/s` per chip at `100 tokens/s` per user**, matching GB300 peers and outperforming all GB200 baselines.

<div id="mm4-demo" data-lang="en"></div>
<script src="/js/minimax-m4-demo.js" defer></script>

## 3. Training Recipe: Muon, FP4/FP8 QAT, and DSpark

MiniMax M4's training pipeline spans three stages under a Warmup-Stable-Decay (WSD) schedule (peak learning rate `2e-5`, weight decay `0.1`):

- **Pre-training (`24K` context):** Uses **Muon** for all 2D backbone weight matrices (with a custom `10`-step Newton-Schulz orthogonalization schedule that maps singular values as small as `10^-5` close to `1`) and **AdamW** for embeddings, the LM head, normalization layers, and MiniMax ViT.
- **Mid-training (`20%` of pre-training compute):** Stage 1 extends context from `24K` to `192K` via YaRN; Stage 2 extends to `1M` tokens; Stage 3 performs SFT cold-start in ChatML format with five explicit reasoning-effort levels (`low`, `medium`, `high`, `xhigh`, `max`).
- **Quantization-Aware Training (QAT) & DSpark:** Starting at the `1M`-token mid-training stage and continuing through SFT and RL, M4 trains with mixed low-precision QAT: **1D block-scaled FP4** for routed MoE experts, **FP8** for attention projections and shared experts, **FP8 E4M3** `qkv` for sparse attention, and **block-scaled FP4** for indexer Q/K. Simultaneously, **DSpark**—a `5`-layer dense speculative draft model—is trained jointly without backpropagating gradients into the main model, and stays aligned during RL via online **Rollout Anchor Replay (RAR)**.

## 4. Post-Training RL: 28 Experts, MOPD, and Forge

Post-training reinforcement learning consumes **`21%` of pre-training compute** and follows a three-part **Scale-Out → Scale-In → Scale-Up** architecture:

<figure class="mfig-frame">
<img src="/images/minimax-m4/fig02-rl-scaling-mopd.avif" alt="Diagram of MiniMax M4 RL scaling showing Scale-Out across 28 domain-specialized experts, Scale-In via Multi-Teacher On-Policy Distillation, and non-saturating Scale-Up curves" loading="lazy" />
<figcaption>FIG 06 // Post-training RL scaling loop: Scale-Out into 28 domain experts trained with CISPO, Scale-In via Multi-Teacher On-Policy Distillation (MOPD), and non-saturating Scale-Up compute curves (MiniMax-M4 Technical Report, Figure 2).</figcaption>
</figure>

### MSynth + Mill and the 28-Expert Pool

To generate verifiable long-horizon environments at scale, MiniMax built **MSynth + Mill**, synthesizing Harbor-format `(Query, World, Verifier)` tasks through an iterative `Author -> Solver -> Reviewer` refinement loop. Using **CISPO** with joint reasoning-length and interaction-turn penalties, MiniMax trained **28 domain-specialized RL experts** across 7+ categories:

- **Coding (`9` experts)**, **Terminal Use & Agent (`6`)**, **Computer Use (`4`)**
- **Design & Artifacts (`2`)**, **Science (`2`)**, **Finance (`2`)**
- **Cybersecurity (`1`)**, **Other Specialized Domains (`2`: legal/consulting & circuit engineering)**

### MOPD: Consolidating 28 Teachers Without Collapse

Distilling 28 specialized teachers back into a single unified checkpoint without catastrophic forgetting or off-policy drift is handled by **Multi-Teacher On-Policy Distillation (MOPD)**. Using staged horizon expansion, MOPD closes **>=80% of the performance gap** during the prefix stage at just **`10–15%` of total GPU hours**, while setting Muon momentum to `beta = 0.80` to prevent update overshoot.

### Forge & AFlow: Disaggregated RL Infrastructure

Running 28 RL jobs concurrently requires elastic infrastructure. **Forge** unifies training and rollout inside a colocated Encode-Prefill-Decode (EPD) pool featuring:

- **5–10s in-place P/D hot-switching** and **predictive rollout scheduling**, delivering **`+51%` throughput** over fixed P/D splits and **`+13%`** over reactive scheduling.
- **Delta-based expert hot-switching** in `<10s` (transferring only `1–10%` of checkpoint size).
- **Tree-MSA** for shared-prefix rollout efficiency, **Rollout-driven EPLB** for dynamic expert load balancing, and **AFlow** as a zero-intrusion agentic harness gateway.

<figure class="mfig-frame">
<img src="/images/minimax-m4/fig06-forge-architecture.avif" alt="System architecture diagram of Forge and AFlow showing EPD disaggregation, Fast MegaEngine, Expert Nodes, Checkpoint Service, and Storage Pool" loading="lazy" />
<figcaption>FIG 07 // Forge post-training and AFlow gateway architecture: colocated EPD pool, delta-based expert checkpoint service, and zero-intrusion harness routing (MiniMax-M4 Technical Report, Figure 20).</figcaption>
</figure>

## 5. Benchmarks: 27/30 Open-Weight SOTA

At `max` reasoning effort (Table 2 of the technical report), **MiniMax-M4** achieves the highest open-weight score on **27 of 30** benchmarks against Kimi K3.1 Pro, DeepSeek-V4.1-Flash-1017, and GLM-5.3, while closing in on—or beating—proprietary frontier models in several agentic and financial domains.

### Agentic Coding (`10/11` Open-Weight SOTA)

| Benchmark | MiniMax-M4 | Kimi K3.1 Pro | DeepSeek-V4.1-Flash-1017 | GLM-5.3 | Claude Opus 5.5 | Claude Fable 5.2 | Gemini 4 Neon |
|---|---:|---:|---:|---:|---:|---:|---:|
| FrontierCode-AA 2.0 | **33.0** | 25.5 | 28.2 | 21.6 | 46.9 | 48.8 | 44.4 |
| Terminal Bench 4.1 | 56.6 | **68.2** | 32.3 | 40.9 | 59.1 | 61.6 | 65.2 |
| SWE-Marathon v1.2 | **44.0** | 39.2 | 29.2 | 32.9 | 72.5 | 73.3 | 58.3 |
| SWE-SWEEP | **3.9** | 2.9 | 1.6 | 1.0 | 3.6 | 12.3 | 12.8 |
| Frontier SWE-v2 | **38.8** | 34.4 | 33.9 | 30.2 | 62.3 | 69.9 | 62.4 |
| ProgramBench | **40.0** | 31.5 | 29.1 | 19.0 | 65.0 | 63.5 | — |
| NL2Repo-Pro Bench | **44.3** | 40.3 | 37.7 | 30.6 | 61.7 | — | — |
| Vibe Code Bench v1.1.1 | **76.4** | 71.5 | 74.6 | 66.3 | 78.5 | 83.5 | 80.2 |
| Code++ (Internal) | **50.3** | 46.5 | 38.3 | 26.8 | 86.5 | — | 82.3 |
| Code Arena (WebDev Overall) | **1725.0** | 1682.0 | 1661.0 | 1623.0 | 1818.0 | 1819.0 | 1759.0 |
| DesignArena (HTML) | **1440.0** | 1402.0 | 1361.0 | 1335.0 | 1445.0 | 1460.0 | 1437.0 |

### Research & Systems Engineering (`5/6` Open-Weight SOTA)

| Benchmark | MiniMax-M4 | Kimi K3.1 Pro | DeepSeek-V4.1-Flash-1017 | GLM-5.3 | Claude Opus 5.5 | Gemini 4 Neon |
|---|---:|---:|---:|---:|---:|---:|
| PMPP-Hard | 85.5 | **86.9** | 85.5 | 81.1 | 86.9 | 85.5 |
| Terminal Bench Science | **42.9** | 38.1 | 12.9 | 8.1 | 58.7 | 70.5 |
| FrontierCS 2 (FCI) | **46.6** | 32.0 | 26.1 | 34.0 | 53.0 | 56.3 |
| FrontierRSI v1.1 | **15.8** | 13.7 | — | — | 31.1 | 32.5 |
| Posttrain Bench v1.2 | **38.2** | 36.5 | 30.5 | 34.5 | 43.8 | 40.6 |
| RSI-Infra Bench | **22.5** | 10.0 | 14.2 | 13.8 | 40.0 | 43.2 |

### General Agent, Chip Engineering & Finance

- **General Agent:** Agent Arena `1194.0` (OW SOTA), Vals Index v2.2 `61.7` (OW SOTA), OSWorld v2.1 `80.0` (OW SOTA), and GDPx v1.0 `5.3` (trailing Kimi K3.1 Pro at `6.3`).
- **Chip Engineering:** Analog Design Bench `88.7` (OW SOTA) and Razavi-Bench `94.3` (OW SOTA, surpassing GPT-6.2 Sol at `92.7`).
- **Finance & Business (`7/7` Open-Weight SOTA):** Finance Agent v2 `66.7`, Vals Finance Index `63.7`, Frontier Finance `64.1` (beating Claude Opus 5.5 at `57.2` and GPT-6.2 Sol at `47.0`), Banker Tool Bench `75.5`, EMB `72.8`, Tax Agent Bench `44.5`, and YC-Bench `$2.9M` (matching Claude Opus 5.5 at `$2.9M`).

## 6. API, Reasoning Effort & Pricing

`MiniMax-M4` is live via both Anthropic-compatible (`https://api.minimax.io/anthropic`) and OpenAI-compatible (`https://api.minimax.io/v1`) endpoints. Thinking depth is tuned directly via `output_config: {"effort": "<level>"}` across five tiers: `low`, `medium`, `high`, `xhigh`, and `max`.

<figure class="mfig-frame">
<img src="/images/minimax-m4/fig07-reasoning-effort-scaling.avif" alt="Three-panel chart showing score versus output tokens across low, medium, high, xhigh, and max reasoning effort levels on Code++, OSWorld V2.1, and Frontier Finance" loading="lazy" />
<figcaption>FIG 08 // Reasoning effort scaling across Code++, OSWorld V2.1, and Frontier Finance: smooth accuracy-vs-token curves from low to max effort (MiniMax-M4 Technical Report, Figure 28).</figcaption>
</figure>

On the pricing front, `MiniMax-M4` lists at **`$0.80` / 1M input tokens**, **`$3.10` / 1M output tokens**, and **`$0.05` / 1M prompt-cached read tokens** (compared against `MiniMax-M3.1-Flash` at `$0.15` input / `$0.60` output / `$0.015` cached read). Open-weight checkpoints are scheduled for release on Hugging Face (`MiniMaxAI`).

<p class="mfig-source-note"><strong>All Canonical Primary Sources:</strong> <a href="https://github.com/MiniMax-AI/MiniMax-M4/blob/main/docs/MiniMax_M4_Technical_Report.pdf" target="_blank" rel="noopener noreferrer">MiniMax-M4 Technical Report (PDF)</a> · <a href="https://github.com/MiniMax-AI/MiniMax-M4" target="_blank" rel="noopener noreferrer">MiniMax-AI/MiniMax-M4 (GitHub)</a> · <a href="https://platform.minimax.io/docs/release-notes/models" target="_blank" rel="noopener noreferrer">Models - MiniMax API Docs</a> · <a href="https://platform.minimax.io/docs/guides/text-generation" target="_blank" rel="noopener noreferrer">Text Generation - MiniMax API Docs</a> · <a href="https://platform.minimax.io/docs/pricing/overview" target="_blank" rel="noopener noreferrer">Pricing Overview - MiniMax API Docs</a> · <a href="https://agent.minimax.io/" target="_blank" rel="noopener noreferrer">MiniMax Code (Agentic Harness)</a> · <a href="https://github.com/MiniMax-AI/Research" target="_blank" rel="noopener noreferrer">MiniMax-AI/Research</a> · <a href="https://huggingface.co/MiniMaxAI" target="_blank" rel="noopener noreferrer">MiniMaxAI on Hugging Face</a></p>
