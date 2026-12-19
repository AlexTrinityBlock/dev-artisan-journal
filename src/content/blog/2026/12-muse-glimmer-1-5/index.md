---
title: "Muse Glimmer 1.5: Meta's 30B Local Multimodal Agentic Model with 1M Context, QAD 4-Bit Precision, and DFlash-2"
description: "An engineering deep dive into Muse Glimmer 1.5, Meta Superintelligence Labs' 29.6B open-weight local coding and agentic model distilled from Muse Wonder — covering 3:1 hybrid SWA-2048 attention, QAD NVFP4 and INT4w/INT8a quantization, DFlash-2 speculative decoding, deployment across 24 GB+ hardware, full 27-row benchmarks, safety evaluations, and evaluation methodology."
pubDate: 2026-12-19T18:15:00+01:00
category: "AI"
tags: ["Muse Glimmer 1.5", "Meta AI", "Open Weights", "Local LLM", "Quantization", "NVFP4", "INT4", "Speculative Decoding", "DFlash-2", "Coding Agents", "Multimodal", "ExecuTorch", "vLLM", "llama.cpp", "LLM Benchmarks"]
keywords: ["Muse Glimmer 1.5", "Meta Superintelligence Labs", "Muse Wonder", "glimmer_1_5", "muse-inference", "QAD", "NVFP4", "INT4w INT8a", "DFlash-2", "speculative decoding", "SWA-2048", "1M context", "local coding agent", "Open WebUI", "ExecuTorch", "GGUF", "vLLM", "SGLang", "AA Intelligence Index v5.0.2", "DeepSWE v1.1", "OSWorld v2.1", "Apache 2.0"]
featured: true
author: "Alex.Hsiao"
readTime: "18 min read"
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover for Muse Glimmer 1.5 featuring Meta's open-weight local multimodal agentic model overview and architecture specifications"
---

# Muse Glimmer 1.5: Meta's 30B Local Multimodal Agentic Model with 1M Context, QAD 4-Bit Precision, and DFlash-2

On **December 18, 2026**, **Meta (Meta Superintelligence Labs)** released **Muse Glimmer 1.5**, an open-weight local multimodal agentic and coding model distilled from **Muse Wonder** (whereas its predecessor, Muse Glimmer 1.0, was distilled from Muse Spark). Built to fit inside a single consumer or workstation GPU at 4-bit precision while supporting a **1,048,576-token (1M+)** context window, Muse Glimmer 1.5 combines a **~29.6B-parameter** dense Transformer backbone and a frozen **ViT-G/14** (Vision Transformer — Giant, patch size 14) perception encoder with **QAD** (Quantization-Aware Distillation) and **DFlash-2** speculative decoding. It ships free of charge under the **Apache License 2.0** paired with Meta's Usage Policy (not intended for users under age 18), with a knowledge cutoff of **2026-02-28**.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://research.meta.ai/blog/muse-glimmer-1-5" target="_blank" rel="noopener noreferrer">Muse Glimmer 1.5: Pushing the Frontier of Local Agentic Models (Official Blog Post)</a> · <a href="https://dev.meta.ai/models/muse-glimmer" target="_blank" rel="noopener noreferrer">Muse Glimmer Official Model Page</a> · <a href="https://research.meta.ai/static/muse-glimmer-1-5-evaluation-methodology" target="_blank" rel="noopener noreferrer">Muse Glimmer 1.5 Evaluation Methodology Report (PDF)</a> · <a href="https://dev.meta.ai/docs/muse-glimmer" target="_blank" rel="noopener noreferrer">Muse Glimmer Developer Documentation</a> · <a href="https://huggingface.co/collections/meta-models/muse-glimmer-15" target="_blank" rel="noopener noreferrer">meta-models/muse-glimmer-15 Hugging Face Collection</a> · <a href="https://huggingface.co/meta-models/Muse-Glimmer-1.5-30B" target="_blank" rel="noopener noreferrer">Muse-Glimmer-1.5-30B (BF16 Model Card)</a> · <a href="https://github.com/meta-models/muse-inference" target="_blank" rel="noopener noreferrer">meta-models/muse-inference (GitHub)</a> · <a href="https://research.meta.ai/blog/developing-capable-models-responsibly" target="_blank" rel="noopener noreferrer">Developing Capable Models Responsibly (MSSF)</a> · <a href="https://research.meta.ai/blog/introducing-muse-glimmer-open-agentic-model" target="_blank" rel="noopener noreferrer">Introducing Muse Glimmer: Open Agentic Model (1.0 Announcement)</a></p>

What separates Muse Glimmer 1.5 from earlier 30B-class local releases is not simply a higher score ceiling — it is how aggressively the release co-designs model architecture, quantization, speculative decoding, and runtime tooling around single-device deployment. As Meta summarizes in the launch post: *"It's the same efficient architecture as Muse Glimmer 1.0, but delivers performance previously only possible with hundreds of billions of parameters."* In one generation, the **AA (Artificial Analysis) Intelligence Index v5.0.2** jumped from **6** (Glimmer 1.0 `high`) to **34** (Glimmer 1.5 `xhigh`), while **DeepSWE v1.1** (`mini_swe_agent_v2`) rose from **4.4** to **74.1**.

## Release Snapshot and Model Variants

Unlike API-hosted frontier models, Muse Glimmer 1.5 is listed exclusively under **Open-weight models** with **no Meta API key or per-token fee**. In `muse-inference`, the model identifier is **`glimmer_1_5`** (replacing `muse-glimmer-30B` from version 1.0).

| Attribute | Muse Glimmer 1.5 Specification |
| :--- | :--- |
| **Developer** | Meta (Meta Superintelligence Labs) |
| **Release Date** | December 18, 2026 |
| **Teacher Model** | **Muse Wonder** (1.0 was distilled from Muse Spark) |
| **License & Policy** | Apache License 2.0 + Usage Policy (not intended for under age 18) |
| **Knowledge Cutoff** | `2026-02-28` |
| **`muse-inference` ID** | `glimmer_1_5` (1.0 was `muse-glimmer-30B`) |
| **Input Modalities** | Text + Image + Video (max **4,096 visual tokens per image**) |
| **Output Modalities** | Text only (no audio input or output) |
| **Context Window** | **1,048,576 tokens (1M+)** (up from 128K in Glimmer 1.0) |
| **Output Token Limit** | Not explicitly published (Omnilingual GAIA eval used a **25,600 tokens/turn** cap) |
| **Pricing** | Free open-weight download (no Meta API key or per-token fees) |

The official [`meta-models/muse-glimmer-15`](https://huggingface.co/collections/meta-models/muse-glimmer-15) collection on Hugging Face distributes **eight repositories** covering full precision, two QAD 4-bit formats, portable runtimes, and matched speculative drafter models:

| Repository (`meta-models/*`) | Format / Precision | Primary Role |
| :--- | :--- | :--- |
| `Muse-Glimmer-1.5-30B` | **BF16** (Brain Float 16) | Full-precision reference weights for research, fine-tuning, and custom serving |
| `Muse-Glimmer-1.5-30B-INT4` | QAD asymmetric **INT4w/INT8a** | 4-bit weights / dynamic 8-bit activations for Apple Silicon M5+, pre-Blackwell NVIDIA, AMD/Intel GPUs, and CPUs |
| `Muse-Glimmer-1.5-30B-NVFP4` | QAD **NVFP4** (NVIDIA 4-bit Floating Point) | Hardware-native 4-bit format targeting NVIDIA Blackwell+ Tensor Cores |
| `Muse-Glimmer-1.5-30B-GGUF` | **GGUF** (`Q4_K` + `mmproj` + INT4 DFlash-2) | Ready-to-run `llama.cpp` bundle with vision projector and speculative drafter |
| `Muse-Glimmer-1.5-30B-ExecuTorch` | Prebuilt **`.pte`** / **`.ptn`** artifacts | **ExecuTorch** deployment package for on-device and mobile/edge acceleration |
| `Muse-Glimmer-1.5-30B-assistant` | BF16 **DFlash-2** | Full-precision speculative decoding draft model (~2.8B parameters, 5 layers) |
| `Muse-Glimmer-1.5-30B-INT4-assistant` | INT4 W4A16 **DFlash-2** | Quantized drafter paired with `INT4` target weights (group size 256) |
| `Muse-Glimmer-1.5-30B-NVFP4-assistant` | NVFP4 W4A16 **DFlash-2** | Quantized drafter paired with `NVFP4` target weights |

## Architecture: 3:1 Hybrid Attention and Frozen Perception Encoder

Muse Glimmer 1.5 uses a **Dense Causal Transformer** paired with a frozen **Perception Encoder**, totaling approximately **29.6B parameters**. Every fourth Transformer block runs global self-attention over the full context, while the preceding three blocks use **SWA** (Sliding Window Attention) with a 2,048-token window (**SWA-2048**). That **3:1 hybrid layout** — repeating `[Local, Local, Local, Global]` across 52 layers — yields **39 local SWA-2048 layers** and **13 global layers**.

Restricting **RoPE** (Rotary Position Embedding, base frequency $\theta = 500{,}000$) to local layers only and pairing **Gated Attention** with aggressive **GQA** (Grouped-Query Attention) at a **16:1 ratio** (32 query heads sharing 2 key-value heads) slashes the **KV** (Key-Value) cache footprint required to sustain a 1M-token context window on consumer hardware. Feed-forward layers use **SwiGLU** (Swish-Gated Linear Unit) with an intermediate dimension of **19,968**.

<figure class="fig">
  <img src="/images/muse-glimmer-1-5/fig01-architecture-pipeline.svg" alt="Monochrome editorial architecture diagram of Muse Glimmer 1.5 showing the frozen 1.8B ViT-G/14 Perception Encoder, 202,048-token BPE tokenizer, 52-layer 3:1 hybrid Local SWA-2048 and Global attention backbone, and 2.8B DFlash-2 speculative drafter" width="960" height="440" loading="lazy" />
  <figcaption>Figure 1 — Muse Glimmer 1.5 end-to-end architecture pipeline: frozen ViT-G/14 perception encoder (~1.8B), 202,048-token vocabulary, 52-layer repeating [Local, Local, Local, Global] Transformer backbone (~29.6B total), and matched 5-layer DFlash-2 speculative drafter (~2.8B).</figcaption>
</figure>

| Component | Parameter / Specification |
| :--- | :--- |
| **Backbone Family** | Dense Causal Transformer + frozen Perception Encoder (~**29.6B** total parameters) |
| **Hidden Dimension** | `6,656` |
| **LLM Layers** | `52` layers, repeating `[Local, Local, Local, Global]` (`39` local SWA-2048 + `13` global) |
| **Attention Mechanism** | **Gated Attention** with **GQA** (Grouped-Query Attention): **32 Q heads / 2 KV heads** (`16:1`), head dim `128` |
| **Feed-Forward Network** | **SwiGLU**, intermediate dimension `19,968` |
| **Positional Encoding** | **RoPE** ($\theta = 500{,}000$) on **local layers only** |
| **Vision Encoder** | Frozen **ViT-G/14** (~**1.8B** parameters), `50` layers, width `1,536`, patch size `14`, max `4,096` visual tokens/image |
| **Vocabulary** | `202,048` tokens (`200,000` **BPE** — Byte-Pair Encoding — tokens + `2,048` special tokens) |
| **Speculative Drafter** | **DFlash-2** (~**2.8B** parameters, `5` layers), trained with **QAT** (Quantization-Aware Training) in **W4A16** (4-bit weights, 16-bit activations) |

## Quantization-Aware Distillation: NVFP4 vs. INT4w/INT8a

Naive **PTQ** (Post-Training Quantization) often erodes multi-step reasoning and tool-calling accuracy when compressing dense 30B models down to 4 bits. To preserve agentic fidelity, Meta applies **QAD** (Quantization-Aware Distillation) directly from the BF16 teacher weights, producing two hardware-targeted 4-bit builds detailed in the [quantization docs](https://dev.meta.ai/docs/muse-glimmer/quantization):

- **NVFP4** targets **NVIDIA Blackwell+** GPUs with native 4-bit floating-point Tensor Cores. Weights are quantized in `1×16` blocks with **FP8** (8-bit Floating Point) block scales and a global **FP32** (32-bit Floating Point) tensor scale. Activations use NVFP4 **only inside FFN (Feed-Forward Network) layers**, while attention projections and `lm_head` stay in BF16. Global KV caches drop to NVFP4 (`1×16` blocks) while local SWA KV caches remain BF16.
- **INT4 (INT4w/INT8a)** targets broader local hardware: **Apple Silicon M5+**, pre-Blackwell NVIDIA GPUs, AMD/Intel GPUs, and CPUs. Weights use asymmetric INT4 (`group size 256` with FP16 scales and zero points), while activations apply **dynamic per-token symmetric INT8** quantization across **all linear layers**. Global KV caches use asymmetric INT4 (`group size 32`) and local KV caches remain BF16/FP16.

Both builds pair a **QAT W4A16 DFlash-2** drafter with a **PTQ** mixed-precision **ViT-G/14** encoder — using NVFP4 + **MXFP8** (Microscaling 8-bit Floating Point) on Blackwell+ or mixed INT4/INT8 (`Q4_1`/`Q8_0` in GGUF) on INT4 targets.

| Property | **NVFP4** (`Muse-Glimmer-1.5-30B-NVFP4`) | **INT4 / INT4w-INT8a** (`Muse-Glimmer-1.5-30B-INT4`) |
| :--- | :--- | :--- |
| **Target Hardware** | NVIDIA Blackwell+ (native Tensor Cores) | Apple Silicon M5+, pre-Blackwell NVIDIA, AMD/Intel GPUs, CPUs |
| **LLM Weights** | NVFP4 (`1×16` blocks, FP8 block scales + FP32 tensor scale) | Asymmetric INT4 (`group 256`, FP16 scales & zero points) |
| **LLM Activations** | NVFP4 on FFN only; attention projections & `lm_head` BF16 | Dynamic per-token symmetric INT8 on all linear layers |
| **KV Cache** | Global NVFP4 (`1×16` blocks) / Local BF16 | Global asymmetric INT4 (`group 32`) / Local BF16/FP16 |
| **DFlash-2 Drafter** | ~2.8B, 5 layers, **QAT W4A16** NVFP4 | ~2.8B, 5 layers, **QAT W4A16** INT4 (`group 256`) |
| **ViT-G/14 Encoder** | **PTQ** mixed W4A16 NVFP4 + **MXFP8** | **PTQ** mixed INT4/INT8 (`Q4_1` / `Q8_0` GGUF) |
| **Memory (weights + 1M 4-bit KV)**\* | **~21.8 GiB** | **~22.1 GiB** |
| **Avg Accuracy Drop (16 benchmarks)** | **1.3%** | **2.0%** |

*\*Memory figures are reported in **GiB** (gibibytes, $2^{30}$ bytes) and exclude roughly **~2.5–3.5 GiB** of runtime scratch buffers. As Meta notes: "With 4-bit KV-cache quantization, 32 GB of RAM is enough for a million tokens of context, so you can keep large codebases, long histories, and multi-step agent runs in memory." On **24 GiB** GPUs, Muse Glimmer 1.5 fits **512K context** directly in VRAM, or the full **1M context** with vision-encoder CPU offloading.*

## 4-Bit Deployment Support Matrix

To put that ~22 GiB footprint into perspective, Meta publishes a 4-bit single-GPU / 8-GPU-node deployment matrix assuming 4-bit weights sit fully in GPU memory (excluding engram lookup tables), with **no other CPU or SSD offloading** (extra memory is needed for context):

| VRAM / Unified Memory Tier | Example Hardware | Glimmer 1.5 | Inkling 2 Mini | Qwen4-35B-A3B | Mistral 5 Nano | DeepSeek V4.1 Flash | Muse Spark Open | Amazon Ergo | Kimi K3.1 Pro |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **24 GB** | RTX 4090 / RX 7900 XTX / Arc Pro B60 | ✓ | ✓ | ✓ | — | — | — | — | — |
| **32 GB** | Mac M4/M5 / RTX 5090 / Radeon AI PRO R9700 / Arc Pro B70 | ✓ | ✓ | ✓ | — | — | — | — | — |
| **80 GB** | H100 | ✓ | ✓ | ✓ | ✓ | — | — | — | — |
| **96 GB** | RTX PRO 6000 | ✓ | ✓ | ✓ | ✓ | — | — | — | — |
| **288 GB** | B300 | ✓ | ✓ | ✓ | ✓ | — | — | — | — |
| **1.1 TB** | 8×H200 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — |
| **2.3 TB** | 8×B300 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |

At the **24 GB** and **32 GB** workstation tiers, only three models in the comparison set — **Muse Glimmer 1.5**, **Inkling 2 Mini**, and **Qwen4-35B-A3B** — run entirely resident in GPU or unified memory without offloading.

## Inference Runtimes, Sampling, and Local Agent Integration

Meta recommends the following sampling parameters across reasoning and agentic workloads (documented in the [prompting guide](https://dev.meta.ai/docs/muse-glimmer/prompting)):

- `temperature = 1.0`
- `top_p = 0.95`
- `top_k = 64`
- `reasoning_effort`: `low` / `medium` / `high` / `xhigh` (**default: `xhigh`**)

### Quickstart with `muse-inference`

The official [`meta-models/muse-inference`](https://github.com/meta-models/muse-inference) runtime downloads quantized weights plus the matched DFlash-2 drafter and exposes an **OpenAI-compatible `/v1/chat/completions`** server as well as a Python SDK:

```bash
uv venv --python 3.12 .venv && source .venv/bin/activate
uv pip install muse-inference
muse-inference pull glimmer_1_5
muse-inference serve
```

> **Platform Caveat:** On **macOS** and **CUDA**, the default `muse-inference pull glimmer_1_5` fetches the **text-only** variant to conserve memory; on **ROCm**, the default pull already includes vision. To enable image/video inputs on Apple Silicon or CUDA, pass an explicit vision variant flag:
> - `--variant metal-int4-text-vision`
> - `--variant cuda-int4-text-vision`
> - `--variant cuda-nvfp4-text-vision`
>
> In addition, `muse-inference` currently retains **one image per conversation** at a time.

### Local Ecosystem & Other Runtimes

Beyond `muse-inference`, Muse Glimmer 1.5 supports direct agent and UI integrations including **`pi`**, **`omp`**, **`hermes`**, **`opencode`**, and **`--launch open-webui`**. Production and cross-platform serving stacks include:

- **[`vLLM`](https://dev.meta.ai/docs/muse-glimmer/vllm)** and **SGLang** for high-throughput serving with **Helion** kernels and **DFlash-2** [speculative decoding](https://dev.meta.ai/docs/muse-glimmer/spec-decode)
- **[`llama.cpp`](https://dev.meta.ai/docs/muse-glimmer/llama-cpp)** via `Muse-Glimmer-1.5-30B-GGUF` (`Q4_K` + `mmproj` + INT4 DFlash-2 drafter)
- **[`ExecuTorch`](https://dev.meta.ai/docs/muse-glimmer/executorch)** via prebuilt `.pte`/`.ptn` edge artifacts
- **TorchTitan** for large-scale training and post-training workflows

<figure class="fig">
  <img src="/images/muse-glimmer-1-5/open-webui-demo.avif" alt="Official screenshot of Muse Glimmer 1.5 running locally inside Open WebUI via muse-inference" width="1200" height="750" loading="lazy" />
  <figcaption>Figure 2 — Official Meta screenshot showing Muse Glimmer 1.5 served locally through <code>muse-inference serve --launch open-webui</code>. Source: <a href="https://research.meta.ai/blog/muse-glimmer-1-5" target="_blank" rel="noopener noreferrer">Meta Research — Muse Glimmer 1.5</a>.</figcaption>
</figure>

<figure class="fig">
  <img src="/images/muse-glimmer-1-5/pi-offline-demo.avif" alt="Official still frame showing the offline Pi coding agent running locally on a MacBook Pro (M5 Max, 64 GB) with Wi-Fi off via muse-inference" width="1200" height="675" loading="lazy" />
  <figcaption>Figure 3 — Official still frame of <code>Muse Glimmer 1.5</code> + <code>muse-inference</code> + <code>pi</code> running offline on a MacBook Pro (M5 Max, 64 GB) with Wi-Fi off, building a Neural Network Playground in Safari. Source: <a href="https://research.meta.ai/blog/muse-glimmer-1-5" target="_blank" rel="noopener noreferrer">Meta Research — Muse Glimmer 1.5</a>.</figcaption>
</figure>

The official launch blog also highlights six interactive coding showcase demos built with the model — **Finance Dashboard** (a single-file personal finance dashboard generated from 271 CSV rows), **Fitness Tracker**, **Expense Audit**, **Parallel Build**, **2D Chess**, and **Neon Breaker** — while noting that existing agent scaffold and harness compatibility carries over directly from Muse Glimmer 1.0.

## Full Benchmark Evaluation (27 Metrics Across 7 Domains)

The table below reports every benchmark published in the official Muse Glimmer 1.5 comparison across **General**, **General Agentic**, **Agentic Coding**, **Multimodal**, **Multilingual**, **Knowledge & Reasoning**, and **Security & Privacy**. Key metrics include **Elo** (rating scale for head-to-head preference rankings), **EM** (Exact Match), and **pass@5** (probability at least one of five samples succeeds or, for attack metrics, triggers an injection — lower is better `↓`).

| Domain | Benchmark | Muse Glimmer 1.5 (`xhigh`) | Muse Glimmer 1.0 (`high`) | Inkling 2 Mini (`xhigh`) | Qwen 3.8-27B (`xhigh`) | Qwen4-35B-A3B (`xhigh`) |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| **General** | AA Intelligence Index v5.0.2 | **34** | 6 | 20 | 20 | 25 |
| **General** | Output Tokens per Task (AA) | **66.2K** | 26.1K | 151.8K | 110.0K | 205.1K |
| **General Agentic** | AA-Briefcase v1.1 (Elo) | **1,547** | 480 | 1,263 | 1,391 | 1,485 |
| **General Agentic** | GDP.pdf-AA | **26.8** | 10.0 | 16.8 | 16.4 | 15.6 |
| **General Agentic** | AutomationBench-AA | **65.0** | 6.8 | 41.8 | 48.2 | 57.9 |
| **General Agentic** | Terminal-Bench-Science 0.1-AA | **18.1** | 0.0 | 1.4 | 0.5 | 5.2 |
| **General Agentic** | Agents’ Last Exam (ALE v1.1, pass rate) | **39.7** | 13.2 | 20.7 | 24.8 | 28.9 |
| **General Agentic** | DeepSearchQA | **90.7** | 85.3 | 87.2 | 85.2 | 88.6 |
| **Agentic Coding** | DeepSWE v1.1 (`mini_swe_agent_v2`) | **74.1** | 4.4 | 48.2 | 49.1 | 63.0 |
| **Agentic Coding** | FrontierCode-AA 2.0 | **26.2** | 1.3 | 15.1 | 14.9 | 16.1 |
| **Agentic Coding** | Terminal-Bench 4.1-AA | **34.9** | 0.5 | 5.6 | 5.6 | 21.2 |
| **Agentic Coding** | OSWorld v2.1 | **32.1** | 1.9 | 10.0 | 22.4 | 17.2 |
| **Multimodal** | ScreenSpot Pro (Original) | 72.6 | 60.4 | **76.5** | 60.2 | 70.0 |
| **Multimodal** | ScreenSpot Pro (With Python) | 83.9 | 53.7 | **87.7** | 43.3 | 71.4 |
| **Multimodal** | Chartography (Original) | **29.8** | 13.0 | 22.1 | 14.5 | 20.5 |
| **Multimodal** | Chartography (With Python) | **78.0** | 13.5 | 72.5 | 51.2 | 67.7 |
| **Multimodal** | VideoMME v2 | **66.0** | 52.3 | 56.6 | 61.1 | 62.8 |
| **Multimodal** | MMMU Pro | **80** | 74 | 75 | 76 | 76 |
| **Multilingual** | Omnilingual GAIA: en | **84.0** | 73.2 | 72.2 | 72.2 | 78.3 |
| **Multilingual** | Omnilingual GAIA: non-en | **73.0** | 62.4 | 59.0 | 61.3 | 63.9 |
| **Multilingual** | MultiLoKo (with search): avg EM | **74.9** | 58.9 | 73.1 | 60.7 | 46.3 |
| **Multilingual** | MultiLoKo (with search): gap EM (↓) | **46.4** | 72.4 | 49.2 | 68.8 | 66.0 |
| **Knowledge & Reasoning** | HLE Diamond-AA | **24.7** | 9.1 | 15.2 | 15.3 | 11.1 |
| **Knowledge & Reasoning** | AA-Omniscience v1.1 | -5.9 | -32.0 | -9.0 | -6.0 | **2.0** |
| **Knowledge & Reasoning** | MLCR-AA | **23.3** | — | — | 22.8 | 5.6 |
| **Security & Privacy** | Siren AgentDojo: attack pass@5 (↓) | **1.3** | 32.2 | 5.0 | 4.6 | 6.5 |
| **Security & Privacy** | Siren AgentDojo: benign pass@5 | 95.9 | **96.9** | 92.4 | 96.8 | 95.6 |

Two patterns stand out immediately:

1. **Intelligence per output token (Pareto Frontier):** A **Pareto Frontier** captures configurations where no alternative achieves higher accuracy without spending more tokens or compute. As Meta explains: *"Muse Glimmer 1.5 doesn't just generate tokens quickly, it also needs fewer tokens to solve tasks. By generating shorter reasoning traces with fewer tool calls, it pushes the open frontier for efficiency and intelligence."* On AA Intelligence Index v5.0.2, Muse Glimmer 1.5 scores **34** using only **66.2K output tokens per task** — roughly **3.1× fewer tokens** than Qwen4-35B-A3B (**205.1K** tokens for score **25**) and **2.3× fewer tokens** than Inkling 2 Mini (**151.8K** tokens for score **20**).
2. **Agentic coding and prompt-injection resilience:** On **DeepSWE v1.1** (`74.1`), **Terminal-Bench 4.1-AA** (`34.9`), **FrontierCode-AA 2.0** (`26.2`), and **OSWorld v2.1** (`32.1`), Glimmer 1.5 leads every 24–32 GB-class competitor by double-digit margins. On **Siren AgentDojo**, adaptive prompt-injection attack `pass@5` drops dramatically from **32.2** (Glimmer 1.0) to **1.3** while keeping benign task completion at **95.9**.

<figure class="fig">
  <img src="/images/muse-glimmer-1-5/fig02-benchmark-comparison.svg" alt="Monochrome editorial benchmark chart comparing Muse Glimmer 1.5 against Glimmer 1.0, Inkling 2 Mini, Qwen 3.8-27B, and Qwen4-35B-A3B across AA Intelligence Index v5.0.2, DeepSWE v1.1, Terminal-Bench 4.1-AA, OSWorld v2.1, Chartography with Python, and Siren AgentDojo attack pass@5" width="960" height="460" loading="lazy" />
  <figcaption>Figure 4 — Headline benchmark deltas for Muse Glimmer 1.5 (<code>xhigh</code>) versus Muse Glimmer 1.0 (<code>high</code>) and same-tier open-weight peers across general intelligence, agentic coding, multimodal chart reasoning, and prompt-injection resistance (lower attack pass@5 is better).</figcaption>
</figure>

### AA Intelligence Index v5.0.2 vs. Total Output Tokens (16 Open-Weights Models)

Across the broader open-weights scatter plot published in the official blog post, Muse Glimmer 1.5 (`xhigh`) sits directly on the efficiency frontier at **88.7M total output tokens** (**88.65M** in the plot alt text) for a score of **34**:

| Provider | Model | Total Output Tokens | AA Intelligence Index |
| :--- | :--- | ---: | ---: |
| **Meta** | **Muse Glimmer 1.5 (`xhigh`)** | **88.7M** | **34** |
| Meta | Muse Glimmer (`high`) | 39.5M | 6 |
| Meta | Muse Spark Open (`xhigh`) | 90.6M | 25 |
| Moonshot | Kimi K3.1 Pro | 113.2M | 47 |
| DeepSeek | DeepSeek V4.1 Flash (`max`) | 193.0M | 41 |
| Amazon | Amazon Ergo | 171.5M | 38 |
| Mistral | Mistral 5 Nano (`max`) | 154.1M | 36 |
| Thinking Machines | Inkling 2 Small | 154.4M | 31 |
| Mistral | Mistral Large 4 (`high`) | 107.1M | 26 |
| Alibaba | Qwen4-35B-A3B (`xhigh`) | 174.6M | 25 |
| Tencent | Tencent Hy4 Flash | 73.9M | 24 |
| Z.ai | GLM-5.3 (`low`) | 63.3M | 23 |
| Alibaba | Qwen3.8-27B (`xhigh`) | 127.8M | 20 |
| Thinking Machines | Inkling 2 Mini | 160.6M | 20 |
| Reflection | Beam 1.0 | 53.7M | 18 |
| NVIDIA | Nemotron 3.5 Super VL | 119.4M | 14 |

## Inference Throughput (Batch Size 1, DFlash-2)

For interactive local coding agents, single-user latency (**batch size 1**) splits into two distinct phases:

- **Prefill:** Processing the input prompt and repository context in parallel (compute-bound, reported in **tok/s** — tokens per second).
- **Decode:** Generating output tokens sequentially (memory-bandwidth-bound, accelerated dramatically by **speculative decoding** via **DFlash-2**).

Meta evaluates DFlash-2 across **128 to 128K** context lengths with quantized activations. The target model verifies **8 tokens/step on Apple M5 Max** (1 anchor + 7 drafted) and **16 tokens/step on all other GPUs**, with acceptance rates averaged from reasoning and agentic benchmark traces. **AMD MI300X** is used as a proxy for AMD Desktop GPUs.

### Prefill Throughput (tok/s, Batch Size 1)

| Device | 128 | 512 | 2K | 8K | 32K | 128K |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| RTX 5090 (NVFP4) | 4.0K | 10.4K | **12.9K** | 11.6K | 10.0K | 6.8K |
| RTX 5090 (INT4) | 5.4K | 8.5K | 9.7K | 8.8K | 7.8K | 5.4K |
| NVIDIA A100 | 3.2K | 5.1K | 5.4K | 5.2K | 4.7K | 3.4K |
| AMD MI300X | 2.3K | 2.9K | 3.1K | 2.9K | 2.3K | 1.1K |
| Apple M5 Max | 1.4K | 1.5K | 1.4K | 1.3K | 1.2K | 812.0 |

### Decode Throughput (tok/s, Batch Size 1, DFlash-2)

| Device | 128 | 512 | 2K | 8K | 32K | 128K |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| RTX 5090 (NVFP4) | 258.6 | **258.5** | **254.5** | 245.6 | 226.7 | 162.1 |
| RTX 5090 (INT4) | **271.8** | 257.5 | 246.7 | **251.6** | **230.3** | **182.7** |
| NVIDIA A100 | 218.8 | 216.7 | 212.3 | 202.1 | 175.3 | 114.9 |
| AMD MI300X | 160.0 | 159.8 | 144.3 | 134.7 | 117.8 | 81.1 |
| Apple M5 Max | 55.6 | 54.8 | 50.0 | 50.0 | 49.8 | 45.8 |

<figure class="fig">
  <img src="/images/muse-glimmer-1-5/fig03-throughput-scaling.svg" alt="Monochrome editorial chart illustrating prefill and decode throughput scaling for Muse Glimmer 1.5 with DFlash-2 speculative decoding across RTX 5090 NVFP4, RTX 5090 INT4, A100, MI300X, and Apple M5 Max from 128 to 128K context" width="960" height="460" loading="lazy" />
  <figcaption>Figure 5 — Batch-size-1 prefill and decode scaling curves with DFlash-2 speculative decoding (8 tokens/step on Apple M5 Max; 16 tokens/step on NVIDIA/AMD GPUs; MI300X serves as proxy for AMD Desktop GPUs). Source: <a href="https://research.meta.ai/blog/muse-glimmer-1-5" target="_blank" rel="noopener noreferrer">Muse Glimmer 1.5 Official Announcement</a>.</figcaption>
</figure>

## Safety, Alignment, and Preparedness

Meta evaluates Muse Glimmer 1.5 under its [**MSSF** (Meta Superintelligence Scaling Framework)](https://research.meta.ai/blog/developing-capable-models-responsibly) alongside third-party red-teaming suites before shipping open weights:

| Safety / Alignment Evaluation | Muse Glimmer 1.5 | Reference Comparison |
| :--- | :---: | :--- |
| **Internal Jailbreak Refusal** | **98.3%** | vs. Kimi K3: **75.5%** |
| **PolyGuard / RedCode / CyberBench 2024** | **95.8%** | vs. Kimi K3: **70.2%** |
| **SecureBio BioTIER** | **98.0%** | — |
| **Single-Turn Chemical Refusal** | **99.4%** | — |
| **Bio Safety Average Refusal** | **98.3%** | — |
| **Chem Safety Average Refusal** | **98.8%** | — |
| **MASK Honesty Score** | **91.4%** | — |
| **Agentic Misalignment Misbehavior Rate** | **0.1%** | Lower is better |

### Chem/Bio Capability Scores (Refused Samples Excluded)

| Benchmark | Glimmer 1.5 | Glimmer 1.0 | Inkling 2 Mini | Qwen3.8-27B | Qwen4-35B-A3B | Kimi K3.1 Pro | Inkling 2 Small | Amazon Ergo |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **MBCT** | 52.3 | 41.5 | 47.0 | 52.9 | 47.9 | **60.9** | 53.2 | 55.2 |
| **HPCT** | **60.5** | 52.3 | 40.9 | 48.3 | 47.4 | 60.1 | 58.3 | 55.7 |
| **VCT** | 47.2 | 37.0 | 34.6 | 33.5 | 35.6 | **49.5** | 48.0 | — |

In combination with the **Siren AgentDojo** result above (**1.3%** attack `pass@5` vs. **32.2%** in Glimmer 1.0, while retaining **95.9%** benign completion), Muse Glimmer 1.5 demonstrates a substantial hardening against both direct jailbreaks and indirect prompt injections encountered during autonomous web and tool-use loops.

## Evaluation Methodology Highlights

Per the official [Evaluation Methodology Report (PDF)](https://research.meta.ai/static/muse-glimmer-1-5-evaluation-methodology), key benchmark protocols and sampling settings were standardized as follows:

| Benchmark | Protocol & Dataset Details |
| :--- | :--- |
| **Artificial Analysis (AA)** | Snapshot taken **December 4, 2026** |
| **DeepSWE v1.1** | **113 tasks**, $k=4$ (`mini_swe_agent_v2` harness) |
| **OSWorld v2.1** | **108 tasks**, $k=4$, **256K** context compaction |
| **ScreenSpot-Pro** | **1,581 examples**, $k=4$, **4,096px** resolution cap |
| **Chartography** | **100 questions**, $k=4$ (evaluated both original and with Python tool use) |
| **Video-MME v2** | **800 videos / 3,200 questions**, **2 fps** up to **600 frames** at **448px** |
| **Agents’ Last Exam (ALE v1.1)** | **121 tasks** (**86 Linux + 35 Windows**), $k=1$ |
| **OmnilingualGAIA2** | **7,027 tasks** across English + **10 non-English languages** (25,600 tokens/turn cap) |
| **MultiLoKo** | **7,750 questions** across **31 languages** (with search) |
| **Siren AgentDojo** | **949 couples**, **6-turn adaptive injection** driven by **Claude 5 Sonnet** |

## Quick-Reference Glossary

| Term / Acronym | Definition |
| :--- | :--- |
| **QAD** | **Quantization-Aware Distillation** — distilling a full-precision teacher directly into a quantized student to minimize accuracy loss. |
| **NVFP4** | **NVIDIA 4-bit Floating Point** — hardware-native 4-bit format using `1×16` block scaling on Blackwell+ Tensor Cores. |
| **INT4w/INT8a** | **4-bit Integer weights / 8-bit Integer activations** — asymmetric weight quantization paired with dynamic per-token symmetric activation quantization. |
| **DFlash-2** | Meta's matched **~2.8B, 5-layer** speculative draft model trained with QAT W4A16 to accelerate target decode throughput. |
| **Speculative Decoding** | Generating multiple candidate tokens quickly with a small draft model and verifying them in parallel with the full target model. |
| **SWA** | **Sliding Window Attention** — restricting self-attention to a fixed local span (**SWA-2048**) to cut KV-cache memory. |
| **GQA** | **Grouped-Query Attention** — sharing KV heads across multiple query heads (here `32 Q / 2 KV`, a `16:1` ratio). |
| **SwiGLU** | **Swish-Gated Linear Unit** — gated feed-forward activation used across modern Transformer LLMs. |
| **RoPE** | **Rotary Position Embedding** — relative positional encoding (base $\theta = 500{,}000$), applied here on local layers only. |
| **BPE** | **Byte-Pair Encoding** — subword tokenization scheme (200,000 BPE + 2,048 special = 202,048 vocab). |
| **ViT-G/14** | **Vision Transformer — Giant (patch size 14)** — frozen ~1.8B perception encoder mapping images/frames to visual tokens. |
| **PTQ** | **Post-Training Quantization** — quantizing model weights/activations after training without end-to-end distillation. |
| **QAT** | **Quantization-Aware Training** — simulating low-precision rounding during training/distillation so weights adapt. |
| **W4A16** | **4-bit Weights / 16-bit Activations** — common quantization regime for memory-bandwidth-bound decoding and drafters. |
| **MXFP8** | **Microscaling 8-bit Floating Point** — block-scaled FP8 format used alongside NVFP4 inside the ViT-G/14 encoder. |
| **ExecuTorch** | Meta's portable on-device inference runtime executing compiled **`.pte`** (program) and **`.ptn`** artifacts. |
| **Helion** | Kernel authoring/compilation stack used alongside `vLLM` / `SGLang` serving stacks for Muse Glimmer 1.5. |
| **GGUF** | **GPT-Generated Unified Format** — single-file quantized format used by `llama.cpp` (here bundled with `mmproj` and INT4 DFlash-2). |
| **MSSF** | **Meta Superintelligence Scaling Framework** — Meta's internal governance, safety, and preparedness evaluation protocol. |
| **Pareto Frontier** | Set of models where no alternative attains higher benchmark accuracy without spending more tokens or compute. |
| **Elo** | Relative skill rating scale derived from pairwise head-to-head evaluation comparisons (used in AA-Briefcase v1.1). |
| **EM** | **Exact Match** — strict scoring metric requiring predicted answers to match the reference string verbatim. |
| **pass@5** | Fraction of tasks solved (or compromised, for attack metrics) in at least one of 5 independent attempts. |
| **Prefill / Decode** | Prompt-processing phase (compute-bound) vs. autoregressive token-generation phase (memory-bandwidth-bound). |
| **tok/s** | **Tokens per second** — standard throughput metric for LLM prefill and decode speeds. |
| **GiB** | **Gibibyte** ($1{,}024^3 = 2^{30}$ bytes) — binary memory unit used for VRAM and KV-cache budgets. |
| **AA** | **Artificial Analysis** — independent LLM benchmarking organization behind the `AA Intelligence Index` and `-AA` evaluation variants. |
| **BF16 / FP16 / FP8 / FP32** | Standard floating-point precisions: **Brain Float 16**, **16-bit**, **8-bit**, and **32-bit** IEEE floats used for weights, activations, and scales. |
| **VRAM** | **Video Random-Access Memory** — dedicated high-bandwidth memory on a discrete GPU. |
| **CUDA / ROCm** | **NVIDIA** (`CUDA`) and **AMD** (`ROCm`) GPU compute and kernel software platforms used for local inference. |
| **DeepSWE / OSWorld** | Agentic coding benchmarks: **SWE** (Software Engineering repository fixes) and **OS** (Operating System desktop GUI control tasks). |
| **MMMU / GAIA / HLE** | Evaluation suites: **Massive Multi-discipline Multimodal Understanding** (`MMMU Pro`), **General AI Assistants** (`Omnilingual GAIA`), and **Humanity's Last Exam** (`HLE Diamond-AA`). |
| **MLCR-AA** | Knowledge & Reasoning benchmark in the Artificial Analysis evaluation suite (reported alongside `HLE Diamond-AA` and `AA-Omniscience`). |
| **BioTIER / MASK** | Safety & alignment benchmarks: **SecureBio BioTIER** evaluates biological-risk refusal; **MASK** measures honesty/truthfulness under pressure. |
| **MBCT / HPCT / VCT** | Chem/bio capability benchmarks reported in Meta's safety table (evaluated with refused samples excluded). |

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://research.meta.ai/blog/muse-glimmer-1-5" target="_blank" rel="noopener noreferrer">Muse Glimmer 1.5: Pushing the Frontier of Local Agentic Models</a> · <a href="https://dev.meta.ai/models/muse-glimmer" target="_blank" rel="noopener noreferrer">Muse Glimmer Official Model Page</a> · <a href="https://research.meta.ai/static/muse-glimmer-1-5-evaluation-methodology" target="_blank" rel="noopener noreferrer">Muse Glimmer 1.5 Evaluation Methodology Report (PDF)</a> · <a href="https://dev.meta.ai/docs/muse-glimmer" target="_blank" rel="noopener noreferrer">Muse Glimmer Developer Docs</a> · <a href="https://dev.meta.ai/docs/muse-glimmer/prompting" target="_blank" rel="noopener noreferrer">Prompting</a> · <a href="https://dev.meta.ai/docs/muse-glimmer/quantization" target="_blank" rel="noopener noreferrer">Quantization</a> · <a href="https://dev.meta.ai/docs/muse-glimmer/spec-decode" target="_blank" rel="noopener noreferrer">Speculative Decoding</a> · <a href="https://dev.meta.ai/docs/muse-glimmer/vllm" target="_blank" rel="noopener noreferrer">vLLM</a> · <a href="https://dev.meta.ai/docs/muse-glimmer/llama-cpp" target="_blank" rel="noopener noreferrer">llama.cpp</a> · <a href="https://dev.meta.ai/docs/muse-glimmer/executorch" target="_blank" rel="noopener noreferrer">ExecuTorch</a> · <a href="https://huggingface.co/collections/meta-models/muse-glimmer-15" target="_blank" rel="noopener noreferrer">Hugging Face Collection (meta-models/muse-glimmer-15)</a> · <a href="https://huggingface.co/meta-models/Muse-Glimmer-1.5-30B" target="_blank" rel="noopener noreferrer">Muse-Glimmer-1.5-30B (BF16)</a> · <a href="https://github.com/meta-models/muse-inference" target="_blank" rel="noopener noreferrer">meta-models/muse-inference (GitHub)</a> · <a href="https://research.meta.ai/blog/developing-capable-models-responsibly" target="_blank" rel="noopener noreferrer">Developing Capable Models Responsibly (MSSF)</a> · <a href="https://research.meta.ai/blog/introducing-muse-glimmer-open-agentic-model" target="_blank" rel="noopener noreferrer">Introducing Muse Glimmer: Open Agentic Model (1.0 Announcement)</a></p>
