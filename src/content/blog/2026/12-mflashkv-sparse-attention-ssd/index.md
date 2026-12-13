---
title: "MFlashKV: How MiniMax Bypasses Host RAM to Stream LLM KV Caches Directly from NVMe SSDs"
description: "An accessible deep dive into MiniMax's MFlashKV: co-designing 2-layer lookahead sparse attention, 14.2x Softmax-FP4 index compression, 4 KiB page-aligned KV blocks, and CPU-free GPU-to-NVMe RDMA I/O to reach 53.8K tok/s."
pubDate: 2026-12-10T23:31:35+01:00
category: "AI Systems"
tags: ["ai-systems", "kv-cache", "sparse-attention", "nvme", "rdma", "llm-inference"]
keywords: ["MFlashKV", "MiniMax", "KV Cache", "Sparse Attention", "LLM Inference", "NVMe SSD", "RDMA-NVMe", "Long-Context Serving", "AI Systems Engineer", "GPU Optimization"]
featured: false
author: "Alex Trinity"
readTime: "11 min read"
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover for MFlashKV: LLM Model and Storage Infrastructure Co-Design for High-Performance Sparse Attention Serving"
---

Imagine running a high-volume restaurant kitchen where every diner orders a 20-course tasting menu—and before you can plate course 14, you have to remember every garnish from courses 1 through 13. Your **prep counter** (GPU HBM) only holds a handful of plates (~100 GB at roughly **$220/GB**), and even the **walk-in fridge** next to the stove (4 TB of Host DRAM at **$10–34/GB**) overflows the moment 1,700 to 4,000 multi-turn AI agent sessions pile up **9.4 to 21.9 TB** of conversation history. That is the exact memory wall facing modern long-context agent serving. **MFlashKV**, a model-and-storage co-design from MiniMax, solves it by letting the GPU skip the CPU and Host DRAM altogether—like a **sous-chef prepping two courses ahead** directly from a high-speed **dry-goods pantry** of NVMe SSDs over RDMA.

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://github.com/MiniMax-AI/MFlashKV/blob/main/docs/MFlashKV-MiniMax.pdf" target="_blank" rel="noopener noreferrer">MFlashKV: LLM Model and Storage Infrastructure Co-Design for High-Performance Sparse Attention Serving</a> (Weiqi Xu, Weiwei Chen, Xunhao Lai, et al. — MiniMax, 2026) · <a href="https://github.com/MiniMax-AI/MFlashKV" target="_blank" rel="noopener noreferrer">MiniMax-AI/MFlashKV Official Repository</a></p>

## Why Serving Multi-Turn Agents Breaks Both HBM and Host RAM

In single-shot chat, KV cache pressure is manageable. In multi-turn coding agents, deep-research loops, and tool-using workflows, sessions stay alive for dozens of turns while accumulating hundreds of thousands of tokens of context.

At that scale, the economics of the memory hierarchy invert:

- **GPU HBM** is fast, but ~100 GB per accelerator at ~$220/GB makes holding terabytes of idle-between-turns KV state prohibitively expensive.
- **Host DRAM** is cheaper ($10–34/GB), yet a 4 TB host pool still cannot hold 9.4–21.9 TB of active session state across 1,700–4,000 concurrent agent sessions without aggressive eviction and costly re-prefill.
- **NVMe SSDs** offer dense, inexpensive capacity—if only the serving engine could read sparse KV blocks from flash without stalling the GPU decode loop.

<figure class="mfig-frame"><img src="/images/mflashkv/fig01-storage-economics.svg" alt="Comparison of GPU HBM, Host DRAM, and NVMe SSD capacity, cost per GB, and multi-turn agent KV cache footprint" width="960" height="440" loading="eager" /><figcaption>FIG 01 // Storage economics of multi-turn agent serving: 1,700–4,000 concurrent sessions demand 9.4–21.9 TB of KV history, outgrowing ~100 GB HBM and 4 TB Host DRAM and motivating direct NVMe SSD streaming.</figcaption></figure>

Most systems assume SSDs are too slow for token-by-token decode. MiniMax's key observation is that **sparse attention changes the math**: each decode step only needs a small, predictable subset of historical KV blocks, provided the model architecture and the storage path are designed together.

## The Three Root Bottlenecks of SSD-Backed Sparse Attention

Before introducing MFlashKV, the paper dissects why simply bolting an SSD tier onto an existing sparse-attention engine fails:

1. **Cross-Node SSD Latency, Polling Overhead, and 93.8% Sub-Page Read Waste.** Standard storage stacks bounce control signals through CPU threads, kernel filesystems, and host memory copies. Worse, NVMe SSDs read in **4 KiB pages** at minimum. When a system stores tiny per-token or misaligned KV slices (such as 256-byte chunks), fetching one slice wastes **93.8%** of every 4 KiB page read off flash.
2. **$O(L^2)$ Indexer Compute and HBM Bloat.** Sparse-attention token selectors (like lightning indexers) have to score historical keys to pick top-$k$ blocks. At **1M context**, the indexer itself can consume up to **63% of decode layer time** and **95% of the HBM KV footprint**—meaning the "index" meant to save memory becomes the new memory and latency bottleneck.
3. **The Lookahead–Accuracy Dilemma.** To hide SSD latency, you want to prefetch layer $l+1$'s KV blocks while computing layer $l$. However, naive **1-layer lookahead** using stale or mismatched representations misses **12.4–18.0% of blocks at the median** and **47–54% in the worst layers**, forcing **critical-path corrective reads** that stall the GPU anyway.

## Inside MFlashKV: Four Co-Designed Pillars

MFlashKV eliminates all three bottlenecks by co-designing the Transformer's sparse-attention schedule, its index and KV layout, its cache planner, and its RDMA–NVMe datapath.

### 1. 2-Layer Lookahead (`2-M` Pre-MoE Tap Point)

Instead of guessing the next layer's needed KV blocks at the last possible microsecond, MFlashKV trains and serves the model with **2-layer lookahead** using the **`2-M` Pre-MoE tap point**.

Because the router/hidden state before the Mixture-of-Experts (MoE) block is tapped two layers ahead, the storage engine gains a **1.5-layer overlap window** to dispatch and complete asynchronous NVMe reads while the GPU stays busy executing MoE and attention compute on intermediate layers. Crucially, the model is trained with this lookahead structure, so there are **zero corrective reads** on the critical path.

<figure class="mfig-frame"><img src="/images/mflashkv/fig02-lookahead-timeline.svg" alt="Timeline comparing naive 1-layer speculation with corrective stalls against MFlashKV 2-layer lookahead 2-M Pre-MoE tap point and 1.5-layer overlap" width="960" height="480" loading="lazy" /><figcaption>FIG 02 // Lookahead timeline: naive 1-layer speculation suffers 47–54% worst-layer misses and critical-path corrective stalls; MFlashKV's 2-M Pre-MoE tap point opens a 1.5-layer overlap window with zero corrective reads.</figcaption></figure>

### 2. 4× Softmax Pool + FP4 Index & 4 KiB Page-Aligned Shared-KV

To shrink the indexer without losing retrieval accuracy, MFlashKV replaces per-token full-precision index keys with a **4× Softmax Pool + FP4** representation. Pooling across 4 tokens and quantizing to FP4 achieves **14.2× index compression**, bringing the index footprint down to **288 B per block** (**18 B per token per layer**).

On the value side, MFlashKV aligns the KV block layout directly to the hardware's native flash granularity via **4 KiB Page-Aligned Shared-KV**:

- **16 tokens × 256-dim FP8 = 4,096 B = 1 NVMe page = 1 HBM slot.**

Every single NVMe read fetches an exact, self-contained 16-token KV block with **zero sub-page read amplification** and a 1:1 mapping into HBM cache slots.

<figure class="mfig-frame"><img src="/images/mflashkv/fig03-index-and-page-layout.svg" alt="Diagram of 4x Softmax Pool plus FP4 index compression to 288 B per block and 4 KiB page-aligned Shared-KV layout" width="960" height="460" loading="lazy" /><figcaption>FIG 03 // Memory and storage layout: 4× Softmax Pool + FP4 compresses the index 14.2× (288 B/block, 18 B/token/layer), while 16-token × 256-dim FP8 Shared-KV aligns cleanly to a single 4,096 B NVMe page and HBM slot.</figcaption></figure>

### 3. Global Exact-LRU Cache Planner + 512-Token Prefill Tail Warm-Up

With thousands of concurrent sessions sharing a bounded HBM cache, deciding which 4 KiB blocks stay in HBM and which get fetched from SSD cannot be left to ad-hoc CPU heuristics. MFlashKV runs a **3-stage GPU cache planner (`Resolve → Access → Emit`)** implementing **Global Exact-LRU** directly on the device:

1. **`Resolve`**: Maps requested logical block IDs to current HBM slots or identifies cache misses.
2. **`Access`**: Updates exact global LRU metadata in parallel without host synchronization.
3. **`Emit`**: Emits compact descriptors for missing 4 KiB pages straight to the RDMA–NVMe work queues.

To prevent cold-start misses right after prefill finishes, MFlashKV also applies a **512-Token Prefill Tail Warm-Up**, seeding the most recent context blocks in HBM. Together, these policies lift the **worst-layer cache hit rate from 85.2% to 92.9%** and push the **step-1 decode hit rate to 84%**.

### 4. CPU-Free GPU-Driven RDMA–NVMe Engine (`issue` / `finish`)

The final piece removes the host CPU from the fast path entirely. GPU kernels interact directly with storage queues using lightweight **`issue`** and **`finish`** primitives over RDMA, streaming 4 KiB pages straight from NVMe SSDs into GPU HBM.

<figure class="mfig-frame"><img src="/images/mflashkv/fig04-gpu-rdma-nvme-path.svg" alt="CPU-free GPU-driven RDMA-NVMe datapath showing issue and finish primitives, mflashkv_target.ko, CUDA RoCEv2 verbs, and Ascend 950 urma" width="960" height="480" loading="lazy" /><figcaption>FIG 04 // CPU-free GPU-to-NVMe datapath: GPU kernels drive I/O via issue/finish primitives over RoCEv2 verbs (CUDA) or urma (Ascend 950) directly into mflashkv_target.ko without host DRAM copies or CPU polling.</figcaption></figure>

In the open-source [`MiniMax-AI/MFlashKV`](https://github.com/MiniMax-AI/MFlashKV) repository, MiniMax provides the full low-level stack:

- **`mflashkv_target.ko`**: A Linux kernel target module that takes exclusive raw control of NVMe drives and exposes them over RDMA.
- **CUDA backend**: Supports both local PCIe and **RoCEv2 `verbs`** paths for NVIDIA GPUs (`SM90+`).
- **Ascend 950 backend**: Uses **`urma`** transport in the repository for Huawei Ascend 950 accelerators.

## Benchmark Results: Throughput, Latency, and Quality Recovery

Evaluated on **MiniMax-M4**, MFlashKV turns an SSD-backed tier—normally considered a throughput penalty—into the fastest serving configuration in the comparison:

| System / Configuration | Throughput (MiniMax-M4) | Latency / Efficiency Highlights |
| :--- | :--- | :--- |
| **MFlashKV (SSD-Tier, Co-Designed)** | **53.8K tok/s** | **1.5–1.8×** vs. Janus at **48–52% lower TPOT** |
| DRAM-Tier Baseline | 42.9K tok/s | Bound by host DRAM bandwidth and copy overhead |
| All-HBM Baseline | 38.8K tok/s | Severely concurrency-capped by ~100 GB HBM limit |
| HiCache | 38.6K tok/s | Stalls on host-orchestrated offloading and sub-page waste |

On long-context accuracy benchmarks (**RULER** and **DeepSWE**), the combination of `2-M` 2-layer lookahead training and 4× Softmax Pool + FP4 index compression preserves full model quality—avoiding the accuracy degradation seen in post-hoc 1-layer speculation or aggressive naive quantization.

## Practical Takeaways & Constraints

If you are evaluating MFlashKV for your own inference fleet, keep four engineering constraints in mind:

- **Exclusive raw NVMe takeover (`mflashkv_target.ko`):** Because the kernel target bypasses the standard filesystem and block-cache layers for deterministic 4 KiB I/O, dedicated NVMe drives must be handed exclusively to `mflashkv_target.ko`.
- **Hardware & driver prerequisites:** The CUDA path targets **`SM90+`** GPUs with **DOCA 3.4** / RoCEv2 `verbs` support, while the repository also includes an **Ascend 950 `urma`** implementation.
- **Model-level co-design matters:** You get the storage-engine benefits (4 KiB page alignment, CPU-free RDMA–NVMe I/O) on any compatible sparse KV layout, but achieving **zero corrective reads** via `2-M` 2-layer lookahead and **14.2×** index compression requires training or adapting the model's sparse indexer alongside the engine.
- **How it compares to GPUDirect Storage and LMCache/Mooncake:** NVIDIA GPUDirect Storage eliminates host bounce buffers for local PCIe/file I/O, and systems like LMCache or Mooncake excel at disaggregated DRAM/SSD prefix caching. MFlashKV goes a step further by co-designing the **Transformer's lookahead tap point**, **4 KiB Shared-KV geometry**, and **GPU-initiated `issue`/`finish` RDMA queues** so NVMe SSDs can sustain decode-time sparse attention without a Host DRAM tier in the middle.

<p class="mfig-source-note"><strong>References &amp; Code:</strong> <a href="https://github.com/MiniMax-AI/MFlashKV/blob/main/docs/MFlashKV-MiniMax.pdf" target="_blank" rel="noopener noreferrer">MFlashKV: LLM Model and Storage Infrastructure Co-Design for High-Performance Sparse Attention Serving</a> (MiniMax, 2026) · <a href="https://github.com/MiniMax-AI/MFlashKV" target="_blank" rel="noopener noreferrer">MiniMax-AI/MFlashKV GitHub Repository</a></p>
