---
title: "Qwen 4 Explained: Hybrid Linear-Sparse Architecture, 20.5B N-gram Offloading, and the Qwen4-35B-A3B & Qwen4-Max Rollout"
description: "A technical breakdown of Alibaba's Qwen 4 series—from the Qwen3.8-Flash-Next preview and 2.4T Qwen4-Max API to the open-weight Apache 2.0 Qwen4-35B-A3B with 1M context, 4-stream Gated Residual, and Layer-2 N-gram PLE."
pubDate: 2026-12-05T01:31:40+01:00
category: "AI Models"
tags: ["Qwen", "Qwen 4", "Qwen4-35B-A3B", "Qwen4-Max", "MoE", "Apache 2.0"]
keywords: ["Qwen 4", "Qwen4-35B-A3B", "Qwen4-Max", "Hybrid Linear-Sparse Attention", "Mixture of Experts (MoE)", "N-gram PLE Offloading", "1M Context Window", "Open-Weight LLM", "AI Engineer", "LLM Inference"]
featured: false
author: "Alex Trinity"
readTime: "12 min read"
cardImage: "./cover.webp"
cardImageAlt: "Qwen 4 cover card featuring the official Qwen logo and architecture summary for Qwen4-35B-A3B and Qwen4-Max"
---

Alibaba's **Qwen 4 (`Qwen4`)** generation represents a clean architectural break from pure dense-attention transformers. Rather than scaling standard quadratic self-attention across longer context windows, Qwen 4 pairs **Gated DeltaNet** linear recurrence with **Qwen Sparse Attention (QSA)**, widens the hidden stream with a **4-branch Gated Residual**, and moves massive pattern-lookup capacity into a **Layer-2 Per-Layer N-gram Embedding (PLE)** table that can be offloaded to host RAM or SSD. Following the August 2026 `Qwen3.8-Flash-Next` preview and the November 16, 2026 launch of the flagship `Qwen4-Max` API, the **December 4, 2026** release of **`Qwen4-35B-A3B`** and **`Qwen4-35B-A3B-FP8`** under **Apache 2.0** brings this 1M-context multimodal architecture to local workstations and single-GPU servers.

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://github.com/QwenLM/Qwen4" target="_blank" rel="noopener noreferrer">QwenLM/Qwen4</a> · <a href="https://huggingface.co/blog/qwen4" target="_blank" rel="noopener noreferrer">Welcome Qwen 4: Cutting-edge intelligence on-device</a> · <a href="https://huggingface.co/collections/Qwen/qwen4" target="_blank" rel="noopener noreferrer">Qwen4 — Hugging Face Collection</a> · <a href="https://huggingface.co/Qwen/Qwen4-35B-A3B" target="_blank" rel="noopener noreferrer">Qwen/Qwen4-35B-A3B</a></p>

<figure class="fig">
<img src="/images/qwen-4/fig01-qwen4-hero.avif" alt="Official Hugging Face and Qwen launch banner for Qwen4-35B-A3B" width="1200" height="648" loading="eager" />
<figcaption>FIG 01 // Official Hugging Face × Qwen launch banner for Qwen4-35B-A3B, released December 4, 2026 under Apache 2.0 (<a href="https://huggingface.co/blog/qwen4" target="_blank" rel="noopener noreferrer">Welcome Qwen 4: Cutting-edge intelligence on-device</a>).</figcaption>
</figure>

## 1. The Two-Phase Qwen 4 Rollout & Lineage

To understand why `Qwen4-35B-A3B` packs `56.8B` total parameters on Hugging Face while activating only `~3.8B` per token, it helps to trace the three-step lineage that led to December's open-weight release:

1. **Architectural Preview — `Qwen3.8-Flash-Next` (August 26, 2026):** Alibaba first validated the hybrid linear-plus-sparse decoder and N-gram embedding split in `Qwen3.8-Flash-Next`, an open-weight preview featuring `125B` main parameters (`6B` active per token) plus a `51B` N-gram table.
2. **Phase 1: Flagship Commercial API — `Qwen4-Max` (November 16, 2026):** Previewed to Token Plan subscribers on November 11 and opened publicly on November 16, `Qwen4-Max` scaled the architecture to a **2.4T-parameter** sparse MoE backbone (**71B active parameters/token** + **328B N-gram embedding parameters**) with native **1M-token context** and native text, image, and video understanding. On QwenCloud / Model Studio, `Qwen4-Max` is priced at **\$1.50 / 1M** input tokens (**\$0.075 / 1M** cached input) and **\$4.50 / 1M** output tokens.
3. **Phase 2: First Open-Weight Qwen 4 Models — `Qwen4-35B-A3B` & `Qwen4-35B-A3B-FP8` (December 4, 2026):** Released under **Apache 2.0**, `Qwen4-35B-A3B` distills the Qwen 4 stack into a `35B` main backbone (`~3B`–`3.8B` active/token), a `~20.5B` Layer-2 N-gram PLE table, and a `~2B` Multi-Token Prediction (MTP) speculative head (**56,823,261,843** total parameters on Hugging Face), alongside an official FP8-quantized checkpoint (`Qwen4-35B-A3B-FP8`).

> **Scope Note (as of December 5, 2026):** Only **`Qwen4-35B-A3B`** and **`Qwen4-35B-A3B-FP8`** have been published in the open-weight `Qwen/qwen4` collection so far. Smaller or larger open-weight Qwen 4 sizes have not yet been released; the official model card notes that *"the Qwen4 open model series is now on its way."*

| Model | Release Date | Availability & License | Backbone / Total Params | Active Params / Token | N-gram PLE + MTP | Context Window | Modalities |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Qwen3.8-Flash-Next** *(Preview)* | Aug 26, 2026 | Open-weight preview | 125B main (+ 51B N-gram) | 6B | 51B N-gram | Long context | Text, Image, Video → Text |
| **Qwen4-Max** *(Flagship)* | Nov 16, 2026 | Proprietary API (QwenCloud / Model Studio) | 2.4T MoE (+ 328B N-gram) | 71B | 328B N-gram | 1M native | Text, Image, Video → Text |
| **Qwen4-35B-A3B** | Dec 4, 2026 | Open-weight (**Apache 2.0**) | 35B main (**56.8B** total on HF) | ~3B (~3.8B per HF blog) | ~20.5B PLE + ~2B MTP | 1,048,576 (1M) native | Text, Image, Video → Text |
| **Qwen4-35B-A3B-FP8** | Dec 4, 2026 | Open-weight (**Apache 2.0**, FP8) | 35B main (56.8B total) | ~3B (~3.8B) | ~20.5B PLE + ~2B MTP | 1,048,576 (1M) native | Text, Image, Video → Text |

## 2. Inside the `Qwen4-35B-A3B` Architecture

Every design choice in `Qwen4-35B-A3B` targets the same bottleneck: keeping per-token compute and KV-cache memory small enough for **1,048,576-token** inference without sacrificing recall on needle-in-a-haystack or multi-file repository tasks.

<figure class="fig">
<img src="/images/qwen-4/fig02-qwen4-architecture.avif" alt="Official Qwen4-35B-A3B architecture diagram showing the 10x(3xGDN + QSA) stack, 4-stream Gated Residual, Layer-2 N-gram PLE, and 256-expert MoE" width="1200" height="945" loading="lazy" />
<figcaption>FIG 02 // Official Qwen4-35B-A3B architecture overview: 40-layer hybrid decoder, 4-stream Gated Residual, Layer-2 N-gram PLE table, and 256-expert MoE (<a href="https://huggingface.co/Qwen/Qwen4-35B-A3B" target="_blank" rel="noopener noreferrer">Qwen/Qwen4-35B-A3B</a>).</figcaption>
</figure>

### 40-Layer Hybrid Decoder (`10 × 4` Pattern)

Instead of running full self-attention at every layer, the 40-layer decoder repeats a 4-layer block **10 times**:

`10 × (3 × (Gated DeltaNet → MoE) → 1 × (Qwen Sparse Attention → MoE))`

- **Gated DeltaNet (GDN) — 30 Layers:** Linear attention that compresses sequence history into a fixed-size recurrent memory state rather than an ever-growing KV cache. `Qwen4-35B-A3B` uses `32` linear attention heads for Value (`V`) and `16` heads for Query/Key (`QK`), with head dimension `128`.
- **Qwen Sparse Attention (QSA) — 10 Layers:** Every fourth layer runs exact grouped-query attention (`16` Query heads, `2` KV heads, head dimension `256`, RoPE dimension `64`), guided by a lightweight **MQA Indexer** (`4` Query heads, `1` Shared Key head, head dim `128`). The indexer groups prefix tokens into **4-token blocks**, scores each block via its mean index key, and selects up to **512 blocks (`2,048` tokens)** plus up to `3` tokens in the unfinished tail. Even at `1M` context, each QSA layer attends to a constant `2,048`-token sparse budget.

<figure class="fig">
<img src="/images/qwen-4/qwen4-hybrid-architecture.svg" alt="Monochrome editorial diagram of the Qwen 4 40-layer 10x4 hybrid decoder, MQA indexer, 4-branch Gated Residual, and Layer-2 offloaded N-gram PLE" loading="lazy" />
<figcaption>FIG 03 // Qwen 4 Hybrid 10×4 Decoder &amp; Memory Hierarchy: fixed-size Gated DeltaNet state, 512-block (2,048-token) QSA sparse selection across 1M context, 4-branch Gated Residual, and Layer-2 offloaded 20.5B PLE.</figcaption>
</figure>

### 256-Expert MoE & 4-Stream Gated Residual

- **Mixture of Experts (MoE):** Each of the 40 layers routes tokens across **`256` routed experts**, activating **`8` routed experts + `1` shared expert** per token with an expert intermediate dimension of `512`.
- **Gated Residual (GR):** Rather than passing a single `2,048`-dimensional residual vector from layer to layer, Qwen 4 widens the residual stream into **4 parallel branches**. Learned dynamic gates (bottleneck rank `256`) control how each block reads from and writes back to those 4 streams, improving multi-hop feature routing without blowing up activation width inside the attention or MLP blocks.

### Layer-2 `20.5B` N-gram PLE & Offloadable Memory

At **Layer 2**, `Qwen4-35B-A3B` injects a **`10,000,000`-row Per-Layer N-gram Embedding (PLE)** table (`~20.5B` parameters) encoding bigrams and trigrams:

- Each token performs **16 sparse lookups** (`8` for the last 2 tokens, `8` for the last 3 tokens), gates those embeddings into the 4 residual streams, and passes them through a short convolution.
- Because N-gram lookups are pure `O(1)` index fetches—not matrix multiplications—the entire `20.5B` PLE table can be **offloaded to host RAM or NVMe SSD** (for example via `oMLX`) with minimal latency impact, keeping GPU VRAM focused on the `35B` active backbone and KV cache.

### Built-In `~2B` MTP Speculative Head, Native `16×16` ViT & `reasoning_effort`

- **Multi-Token Prediction (MTP):** A dedicated `~2B`-parameter MTP layer sits on top of the decoder, enabling built-in speculative decoding out of the box in `vLLM`, `SGLang`, `llama.cpp`, and `oMLX`.
- **Native `16×16` Vision & Video Encoder:** A unified ViT processes `16 × 16` patches with `2 × 2` spatial merge. For video, it samples `2 fps` by default and groups consecutive frames into pairs (`longest_edge: 469,762,048` recommended for `224k` video tokens).
- **Four-Tier `reasoning_effort` Control:** Inference supports `"xhigh"`, `"high"` (default), `"low"`, and `"off"` (`enable_thinking=False` maps to `"off"`), with `preserve_thinking=True` enabled by default for multi-turn agentic trajectories. Recommended max output lengths reach `262,144` tokens for reasoning plus `131,072` tokens for the final response.

## 3. Interactive Qwen 4 Architecture & Benchmark Explorer

Explore the parameter breakdown across `Qwen4-Max`, `Qwen4-35B-A3B`, and `Qwen3.8-Flash-Next`, filter all 12 official benchmarks by domain, and simulate QSA's constant `2,048`-token sparse attention budget up to `1M` context:

<div id="qwen4-demo" data-lang="en"></div>
<script defer src="/js/qwen-4-demo.js"></script>

## 4. Official Benchmarks: How `Qwen4-35B-A3B` Compares

On Alibaba's 12-benchmark evaluation suite, `Qwen4-35B-A3B` (`35B` main / `~3.8B` active) trades blows with—and on several agentic, healthcare, and multimodal tasks outperforms—the `3.5×` larger `Qwen3.8-Flash-Next` (`125B-A6B`) and dense `Qwen3.8-27B`:

<figure class="fig">
<img src="/images/qwen-4/fig03-qwen4-35b-a3b-benchmarks.avif" alt="Official 12-benchmark comparison chart from Alibaba Qwen Team comparing Qwen4-35B-A3B against Qwen3.8-Flash-Next, Qwen3.8-27B, and Inkling2 Mini" width="1200" height="800" loading="lazy" />
<figcaption>FIG 04 // Official 12-benchmark comparison from the Alibaba Qwen Team: Qwen4-35B-A3B leads on DeepSWE v1.1 (61.8), NL2Repo (51.7), AutomationBench-AA (57.9), HealthBench Professional (47.4), and VideoIndex (52.9) (<a href="https://huggingface.co/Qwen/Qwen4-35B-A3B" target="_blank" rel="noopener noreferrer">Qwen/Qwen4-35B-A3B</a>).</figcaption>
</figure>

| Benchmark | Category | Qwen4-35B-A3B | Qwen3.8-Flash-Next (125B-A6B) | Qwen3.8-27B | Inkling2 Mini |
| :--- | :--- | :---: | :---: | :---: | :---: |
| **DeepSWE v1.1** | Software Engineering | **61.8** | 58.7 | 42.2 | 48.2 |
| **Terminal Bench 4.1** | Terminal Agent | 21.2 | **24.2** | 5.6 | 5.6 |
| **FrontierCode-AA 2.0** | Software Engineering | 16.1 | **27.1** | 14.9 | 15.1 |
| **NL2Repo** | Repository Development | **51.7** | 48.1 | 42.3 | 41.8 |
| **Work360** | Professional Work | 42.9 | **43.7** | 37.1 | 30.4 |
| **APEX Agents v1.1** | Professional Agent Tasks | 59.0 | **61.0** | 47.5 | 50.9 |
| **AA-Briefcase v1.1 (Elo)** | Professional Work | 1486 | **1567** | 1391 | 1263 |
| **AutomationBench-AA** | Task Automation | **57.9** | 55.9 | 48.2 | 41.8 |
| **HealthBench Professional** | Healthcare Reasoning | **47.4** | 34.8 | 29.8 | 45.7 |
| **GPQA** | Graduate-Level Reasoning | 86.9 | **91.7** | 89.2 | 86.9 |
| **Chartography** | Chart Understanding | **27.8** | 24.6 | **27.8** | 22.1 |
| **VideoIndex** | Video Understanding | **52.9** | 51.4 | 51.9 | 44.0 |

Two patterns stand out from the table and Hugging Face's Frontier List evaluation below:

1. **Repository-scale coding & tool automation:** `Qwen4-35B-A3B` reaches **61.8** on `DeepSWE v1.1`, **51.7** on `NL2Repo`, and **57.9** on `AutomationBench-AA`, beating the `125B-A6B` `Qwen3.8-Flash-Next` preview by `3.1`, `3.6`, and `2.0` points respectively while activating roughly 37% fewer parameters per token.
2. **Where raw active capacity still shows:** On `FrontierCode-AA 2.0` (`16.1` vs `27.1`), `AA-Briefcase v1.1` (`1486` vs `1567` Elo), and `GPQA` (`86.9` vs `91.7`), the larger `125B-A6B` preview retains an edge—illustrating the exact gap that larger Qwen 4 open-weight tiers and `Qwen4-Max` (`71B` active) are designed to cover.

<figure class="fig">
<img src="/images/qwen-4/fig04-qwen4-hf-benchmarks.avif" alt="Hugging Face Frontier List 8-benchmark comparison for Qwen4-35B-A3B" width="1200" height="585" loading="lazy" />
<figcaption>FIG 05 // Hugging Face Frontier List 8-benchmark comparison highlighting Qwen4-35B-A3B's efficiency against larger open-weight baselines (<a href="https://huggingface.co/blog/qwen4" target="_blank" rel="noopener noreferrer">Welcome Qwen 4: Cutting-edge intelligence on-device</a>).</figcaption>
</figure>

## 5. Day-0 Deployment & Throughput (`vLLM`, `SGLang`, `llama.cpp`, `Ollama`, `oMLX`, `Unsloth`)

Because `Qwen4-35B-A3B` ships with a `~2B` MTP speculative head and an offloadable `20.5B` PLE table, day-0 runtime support spans both datacenter GPUs and local Apple Silicon / consumer hardware:

- **vLLM (`vllm/vllm-openai:qwen4`):** On `1× NVIDIA H200 (141GB)` in BF16 with MTP (`2` draft tokens), vLLM delivers **~330 tok/s** single-request throughput (`~90 ms` TTFT) and **~2,660 output tok/s** across `64` concurrent requests ([vLLM Recipes](https://recipes.vllm.ai/Qwen/Qwen4-35B-A3B)).
- **SGLang (`lmsysorg/sglang:qwen4`):** On the same `1× H200` BF16 + MTP (`2` draft tokens) setup, SGLang reaches **~260 tok/s** single-request (`~80 ms` TTFT) and **~2,180 output tok/s** at `64` concurrency ([SGLang Cookbook](https://docs.sglang.io/cookbook/autoregressive/Qwen/Qwen4-35B-A3B)).
- **llama.cpp (`ggml-org/Qwen4-35B-A3B-GGUF`):** Supports `Q4_K_M`, `Q6_K`, and `Q8_0` quantizations; enabling MTP speculative decoding (`--spec-type draft-mtp --spec-draft-n-max 3`) yields a **+22% speed boost** on Apple Silicon M5 (`Q4`).
- **Local & Fine-Tuning Ecosystem:** Day-0 packages are live on [Ollama (`qwen4`)](https://ollama.com/library/qwen4), **oMLX** (with SSD/RAM PLE offloading), and [Unsloth (`Qwen4`)](https://unsloth.ai/docs/models/qwen4) for LoRA/QLoRA fine-tuning.

<p class="mfig-source-note"><strong>Verified Canonical Sources:</strong> <a href="https://github.com/QwenLM/Qwen4" target="_blank" rel="noopener noreferrer">QwenLM/Qwen4 (GitHub)</a> · <a href="https://huggingface.co/blog/qwen4" target="_blank" rel="noopener noreferrer">Welcome Qwen 4: Cutting-edge intelligence on-device (Hugging Face Blog)</a> · <a href="https://huggingface.co/collections/Qwen/qwen4" target="_blank" rel="noopener noreferrer">Qwen4 — Hugging Face Collection</a> · <a href="https://huggingface.co/Qwen/Qwen4-35B-A3B" target="_blank" rel="noopener noreferrer">Qwen/Qwen4-35B-A3B</a> · <a href="https://huggingface.co/Qwen/Qwen4-35B-A3B-FP8" target="_blank" rel="noopener noreferrer">Qwen/Qwen4-35B-A3B-FP8</a> · <a href="https://qwen.ai/blog?id=qwen4-max" target="_blank" rel="noopener noreferrer">Qwen4-Max：新同事，已就位</a> · <a href="https://qwen.ai/blog?id=qwen3.8-flash-next" target="_blank" rel="noopener noreferrer">Qwen3.8-Flash-Next: A New Architecture, Towards Ultimate Cost-Efficiency</a> · <a href="https://www.modelscope.cn/collections/Qwen/Qwen4" target="_blank" rel="noopener noreferrer">Qwen/Qwen4 (ModelScope)</a> · <a href="https://www.qwencloud.com/models/qwen4-35b-a3b" target="_blank" rel="noopener noreferrer">Qwen4-35B-A3B (Qwen Cloud)</a> · <a href="https://recipes.vllm.ai/Qwen/Qwen4-35B-A3B" target="_blank" rel="noopener noreferrer">vLLM Serving Recipe</a> · <a href="https://docs.sglang.io/cookbook/autoregressive/Qwen/Qwen4-35B-A3B" target="_blank" rel="noopener noreferrer">SGLang Serving Cookbook</a> · <a href="https://ollama.com/library/qwen4" target="_blank" rel="noopener noreferrer">Ollama Library: qwen4</a> · <a href="https://unsloth.ai/docs/models/qwen4" target="_blank" rel="noopener noreferrer">Unsloth Qwen4 Documentation</a></p>
