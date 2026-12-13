---
title: "MFlashKV: Co-Designing LLM Sparse Attention and Disaggregated NVMe Storage for HBM-Speed Serving"
description: "Co-designing 2-layer pre-MoE lookahead, 4× Softmax Pool FP4 index, 4 KiB shared KV, global LRU + warm-up, and GPU RDMA-NVMe I/O for 1.5–1.8× Janus throughput on 3T MiniMax-M4."
pubDate: 2026-12-07T13:27:01+01:00
category: "AI Research"
tags: ["MFlashKV", "Sparse Attention", "KV Cache", "NVMe SSD", "RDMA", "MiniMax M4", "LLM Inference"]
keywords: ["MFlashKV", "KV Cache", "Sparse Attention", "LLM Inference", "NVMe SSD Offloading", "GPU RDMA", "MiniMax M4", "FP4 Quantization", "Inference Engineer", "AI Systems"]
featured: false
author: "Alex Trinity"
readTime: "15 min read"
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover featuring MiniMax official logo, MFlashKV HBM-SSD architecture preview, and serving speedup metrics"
---

Long-context sparse attention slashes per-step attention FLOPs and KV-cache traffic, yet multi-turn coding and tool-use agents still accumulate massive KV histories across turns. Because relevant blocks shift dynamically at every decoding step, serving engines must retain the entire KV state—quickly exhausting GPU HBM and even multi-terabyte host DRAM pools. Offloading cold KV to a disaggregated NVMe SSD pool solves capacity at roughly `1/22` the cost of DRAM, but treating the model as a black box exposes cross-node read latency and indexing overhead on the decode critical path. **MFlashKV**, introduced by MiniMax alongside [MiniMax-M4](/blog/2026/12-minimax-m4/), breaks this trade-off through full-stack model–storage co-design: serving trillion-parameter sparse attention directly from an HBM–SSD hierarchy at HBM-level throughput with no host-DRAM KV tier.

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://github.com/MiniMax-AI/MFlashKV/blob/main/docs/MFlashKV-MiniMax.pdf" target="_blank" rel="noopener noreferrer">MFlashKV: LLM Model and Storage Infrastructure Co-Design for High-Performance Sparse Attention Serving</a> (Technical Paper PDF) · <a href="https://github.com/MiniMax-AI/MFlashKV" target="_blank" rel="noopener noreferrer">MiniMax-AI/MFlashKV</a> (Open-Source GitHub Repository)</p>

<figure class="mfig-frame">
<img src="/images/mflashkv/fig01-design-comparison.avif" alt="Comparison of sparse attention serving designs showing per-token speed versus KV storage capacity across All-HBM, HiSparse/ECHO, Janus, and MFlashKV" loading="eager" />
<figcaption>FIG 01 // Capacity versus per-token speed across KV storage tiers: All-HBM (~100 GB, $220/GB), Host DRAM via HiSparse/ECHO (~4 TB, $10–34/GB), Local SSDs via Janus (~10 TB, $1.25/GB), and MFlashKV's model–storage co-design over a PB-scale disaggregated SSD pool ($1.25/GB) at HBM-level speed (MFlashKV Paper, Figure 1).</figcaption>
</figure>

## 1. Why Agentic Workflows Break HBM, DRAM, and Black-Box SSD Offloading

In single-turn question answering, a KV cache lives only as long as one generation. In multi-turn agentic workflows (such as DeepSWE coding trajectories), an agent repeatedly reasons, invokes tools, and appends tool outputs via append prefill. Across MiniMax's DeepSWE traces, a median session occupies **`5.48 GB`** of KV state. By Little's law, a two-node serving unit hosting `1,700–4,000` concurrently paused agent sessions requires **`9.4–21.9 TB`** of KV capacity—**`2.4–5.5×`** the `4 TB` of host DRAM available on a server node, at `~22×` the cost per gigabyte of NVMe SSDs (`$10–34/GB` for DRAM vs. `$1.25/GB` for SSDs and `$220/GB` for GPU HBM).

Disaggregating NVMe SSDs across storage nodes decouples KV capacity from GPU compute, enabling prefill–decode disaggregation and global prefix deduplication across multi-node DP-EP deployments. However, characterizing existing black-box offloading systems—**HiSparse** and **ECHO** (host DRAM), **SolidAttention** (local SSD step-reuse), and **Janus** (local SSD speculative prefetching)—on a 3T-parameter **MiniMax-M4** (`68` layers, `16`-way DP attention + EP MoE, `32` NVMe SSDs across `4` nodes over RoCEv2) reveals three fundamental bottlenecks:

1. **Observation 1 — Disaggregated SSD latency and small-random-read amplification:** Reaching a remote SSD over RoCEv2 doubles the median latency of a `4 KiB` read from **`32.3 µs`** (local `fio` at QD1) to **`65.6 µs`** (`82.4 µs` P99). Driving `4 KiB` random reads from host CPUs saturates `fio` with interrupt coalescing at **`20.6 MIOPS`** across `4` jobs per SSD; doubling to `8` jobs burns **`27.8 -> 42.4` equivalent CPU cores** with zero throughput gain. Worse, sparse attention's scattered `256 B` per-token KV entries suffer **`93.8%` bandwidth waste** on a `4 KiB` minimum SSD page read, and serializing `16` remote completions takes **`802.1 µs`** at P50—nearly an entire `812 µs` decode layer. By contrast, GPU-issued `4 KiB` random reads scale linearly to **`28.2 MIOPS`**, and batching `64` remote reads completes in **`137.0 µs`** (`2.1 µs`/block).
2. **Observation 2 — The $O(L^2)$ indexer becomes the compute and HBM bottleneck:** While sparse attention reads a fixed Top-$k$ budget ($O(Lk)$), the indexer must score every prior token ($O(L^2)$ per layer). At a `1M`-token history, the indexer's share of per-layer decode time climbs from **`16%`** at batch size `2` to **`56%`** at batch size `64` and **`63%`** at batch size `128`; `16K`-chunk append prefill shows the same scaling (`17%` at `64K` to **`66%`** at `1M`). In HBM, even unpooled FP4 index keys (`72 B/token/layer` with scales) grow from `0.30 GiB` at `64K` to **`4.78 GiB`** at `1M`—consuming **`53%–95%`** of per-request HBM KV footprint against a bounded `0.27 GiB` (`16K`-token) main KV cache. Naive `4×` uniform average pooling (`AvgPool`) shrinks the index but collapses RULER-32K multi-key retrieval (MK) from **`81.8%` to `28.2%`**.
3. **Observation 3 — Training-free lookahead trades accuracy for critical-path corrective reads:** Feeding an unadapted layer $\ell$'s indexer with earlier hidden states—pre-attention of $\ell-1$ (`1-A`), pre-MoE of $\ell-2$ (`2-M`), or pre-attention of $\ell-2$ (`2-A`)—misses **`12.4%`**, **`16.0%`**, and **`18.0%`** of target blocks in a median layer, and **`47%–54%`** in the worst layers. Consuming those predictions without correction drops RULER-32K MK from **`81.8%`** to `74.8%`, `70.2%`, and `70.0%`, respectively. Keeping Janus-style corrective reads restores accuracy but pushes re-indexing and SSD fetches back onto the critical path. Crucially, however, earlier hidden states maintain **`0.85–0.90+` cosine similarity** with target-layer inputs under target-layer normalization—proving the indexer can be *trained* to select accurately ahead of time.

## 2. Architecture Overview & The 1.5-Layer Time Budget

MFlashKV eliminates the host-DRAM KV tier entirely. On each serving GPU, HBM holds model weights, runtime buffers, active sessions' compressed FP4 index keys, pinned sink/local KV blocks (plus layers `0–1`), and a **single global exact-LRU cache pool** shared across all offloaded layers and requests. The disaggregated SSD pool stripes complete KV histories in `4 KiB` pages across local and remote NVMe drives, accessed uniformly over RDMA (via RNIC loopback for local drives) with zero per-I/O CPU work at either endpoint.

<figure class="mfig-frame">
<img src="/images/mflashkv/fig02-architecture-read-path.avif" alt="MFlashKV system architecture and 8-step per-layer KV read path between the serving GPU and disaggregated SSD pool" loading="lazy" />
<figcaption>FIG 02 // MFlashKV architecture and 8-step per-layer KV read path: layer ℓ − 2's pre-MoE state drives lookahead indexing (1–2), global LRU planning (3), asynchronous RDMA-NVMe submission (4), completion into reserved HBM slots (5–7), and attention execution (8) (MFlashKV Paper, Figure 6).</figcaption>
</figure>

For any offloaded layer $\ell \ge 2$, routing layer $\ell$'s Index Branch from layer $\ell - 2$'s pre-MoE residual state opens a **1.5-layer computation window** before layer $\ell$'s attention consumes its KV:

$$
A_\ell = T^{\text{MoE}}_{\ell-2} + T^{\text{layer}}_{\ell-1}
$$

Splitting the offloaded read path into selection plus cache planning ($T^{\text{sel}}_\ell$, steps 1–3) and cross-node SSD fetching ($T^{\text{fetch}}_\ell$, steps 4–7) yields a clean sufficient schedule:

$$
T^{\text{sel}}_\ell \le T^{\text{MoE}}_{\ell-2}, \qquad T^{\text{fetch}}_\ell \le T^{\text{layer}}_{\ell-1}
$$

When both inequalities hold, all index scoring, LRU planning, and cross-node NVMe reads stay completely off the critical path of step 8.

## 3. 2-Layer Pre-MoE Lookahead, 4× Softmax Pool, and 4 KiB Shared KV

### Why Tap at Layer $\ell - 2$ Pre-MoE (`2-M`)?

MFlashKV detaches layer $\ell - 2$'s post-attention, pre-MoE residual $x^{\text{pre}}_{\ell-2}$ via a stop-gradient operator $\text{sg}(\cdot)$ and re-normalizes it using layer $\ell$'s attention-input RMSNorm parameters before projecting both index queries $q^{\text{idx}}_\ell$ and index keys $k^{\text{idx}}_\ell$ ($H_I = 16$ query heads, $1$ shared key head, $d_{\text{idx}} = 128$, Top-$k = 128$ blocks). Only the Index Branch moves early; the Main Branch still computes layer $\ell$'s KV from its own input $x_\ell$.

Choosing `2-M` over `1-A` or `2-A` balances scheduling slack against representation drift: `1-A` lacks an MoE all-to-all phase and forces selection and remote I/O to share one layer, while `2-A` adds an extra attention block of drift without widening the fetch window. Under `2-M`, the indexer executes on a side stream during layer $\ell - 2$'s MoE all-to-all communication—when GPU compute units would otherwise sit idle—and hands the **final, exact** Top-$k$ block IDs to the planner before layer $\ell - 1$ begins. Because attention consumes this set directly, **target-layer re-indexing and corrective reads disappear completely**. (Layers `0–1` remain in HBM; layers `2–5` draw lookahead from MiniMax-M4's four dense layers `0–3`.)

### 4× Softmax Pool + FP4 Index & 4 KiB Page-Aligned Shared KV

<figure class="mfig-frame">
<img src="/images/mflashkv/fig03-block-softmax-pool.avif" alt="Anatomy of a 16-token block on the MFlashKV read path showing 4x Softmax Pool FP4 index compression and 4 KiB FP8 shared-KV page alignment" loading="lazy" />
<figcaption>FIG 03 // One 16-token block on the read path: 4× Softmax Pool with FP4 quantization shrinks the HBM-resident index from 4,096 B to 288 B (14.2×), while 16 × 256 B FP8 shared KV aligns 1:1 with a 4 KiB SSD page and HBM slot (MFlashKV Paper, Figure 9).</figcaption>
</figure>

To guarantee $T^{\text{sel}}_\ell \le T^{\text{MoE}}_{\ell-2}$ at million-token contexts and keep full-history indices resident in HBM, MFlashKV replaces uniform `AvgPool` with **4× Softmax Pool**. Each non-overlapping window of four consecutive raw index keys $k_{4i+j} \in \mathbb{R}^{d_{\text{idx}}}$ is summarized into one pooled key $\bar{k}_i$ using a per-layer learnable probe $\hat{q}_\ell \in \mathbb{R}^{d_{\text{idx}}}$:

$$
\bar{k}_i = \sum_{j=0}^{3} w_{ij} k_{4i+j}, \qquad w_{ij} = \text{softmax}_j\!\left(\frac{\hat{q}_\ell k_{4i+j}^\top}{\sqrt{d_{\text{idx}}}}\right)
$$

Quantizing each pooled key to **FP4** (`72 B` including `8 B` scales) amortizes storage across four tokens to **`18 B/token/layer`**—shrinking a `16`-token block's index from **`4,096 B` (FP16) to `288 B`** (`14.2×` overall reduction, `4×` over uncompressed FP4) and cutting index scan compute fourfold.

On the Main Branch, all `128` query heads share a single `256`-dimensional KV vector per token: `64` dimensions carry RoPE for keys, while the remaining **`192` rotation-free dimensions** are reused directly as values without separate storage or inverse rotation. In **FP8**, a `16`-token block occupies $16 \times 256 = \mathbf{4,096\text{ B}}$ (**`4 KiB`**)—aligning the model's selection unit, the cache slot, and the NVMe SSD page 1:1.

### Staged Continued Training Without Restarting From Scratch

Adapting MiniMax-M4 requires no optimizer reset. The model undergoes two-stage continued training with gradient isolation (zero gradients from the Index Branch into shared RMSNorm weights):

1. **Stage 1 (2-M Lookahead):** Aligns the early Index Branch with the detached, group-averaged Main Branch attention distribution via KL divergence loss.
2. **Stage 2 (4× Softmax Pool):** Initializes $\hat{q}_\ell$ to the offline calibration mean of index queries, then jointly optimizes $\hat{q}_\ell$ and the Index Branch under a window-level KL distillation loss (excluding the local block to preserve causality).

| Adaptation Stage / Variant | Benchmark | Pre-Switch / Baseline | Initial | Recovered / Final |
|---|---|---|---|---|
| **Lookahead (`2-M`)** | RULER-32K MK | `100.0%` | `100.0%` | `100.0%` |
| **Lookahead (`2-M`)** | RULER-128K MK | `98.0%` | `97.6%` | **`99.8%`** |
| **Softmax Pool (`4×`)** | RULER-256K avg | `79.5%` | `76.8%` | **`79.9%`** |
| **Softmax Pool (`4×`)** | RULER-512K avg | `78.5%` | `70.2%` | `78.2%` |
| **Softmax Pool (`4×`)** | LongBio-512K | `71.7%` | `64.6%` | **`72.1%`** |
| **Post-SFT** | AIME (`6.5K/58K`) | `87.39%` | — | **`88.52%`** (`91.32%` Lookahead) |
| **Post-SFT** | MMMU-Pro (`2.9K/25K`) | `73.86%` | — | `73.37%` (`74.23%` Lookahead) |
| **Post-SFT** | DeepSWE (`294K/440K`) | `40.22%` | — | **`43.48%`** (`+3.26 pp`) |

## 4. Global Exact-LRU Cache Planner & Prefill Tail Warm-Up

Across `1,533` production decode traces (`64K–512K+` tokens), `8` speculative query tokens selecting `128` blocks (`1,024` raw selections) land on only **`294–311` distinct blocks**, with roughly two-thirds reselected on the next step. However, with isolated per-request, per-layer partitions at quota $Q = 32\text{K}$, the worst layers (`L5–L8` and `L64`) miss `2×` as often as the mean and `6×` as often as the coldest layer, while short requests leave slots idle.

MFlashKV pools all remaining decode HBM into **one global exact-LRU cache per GPU** shared across all offloaded layers and requests:
- **Worst-layer & traffic gains:** At $Q = 32\text{K}$, global pooling lifts the worst-layer hit rate from **`85.2%` to `89.3%`** (mean `91.9% -> 93.8%`), cutting the busiest layer's reads by **`30%`** to `3.1K` blocks on average (`4.3K` P99). Cutting the quota over `5×` (from `64K` to `12K`) raises step time by at most **`1.7%`**.
- **Lock-free GPU planning (`Resolve -> Access -> Emit`):** Rather than pointer-chasing a per-slot linked list, MFlashKV tracks slots in **`256`-slot descriptors** ordered cold-to-hot. `Resolve` deduplicates selections across speculative tokens and shared prefixes; `Access` serves pinned blocks and moves hits to the hot end while claiming cold slots in parallel; `Emit` writes a ring of three block tables (one executing, up to two planned ahead) for CUDA Graph replay. Freeing a session increments its history generation counter, invalidating all its blocks in **$O(1)$**.

To eliminate the cold-start ramp when a request arrives from prefill (where step-1 misses `12×` steady-state volume and lowers turn-average hit rate to `81.6%` vs. `91.5%` steady state), MFlashKV performs **best-effort prefill tail warm-up**. A per-layer kernel records the last token selecting each block (`atomicMax`) across the last $\min(L_{\text{ext}}, 512)$ computed prompt tokens, capped at the per-layer quota (`2,048` blocks / `8 MiB` per layer, `512 MiB` total). Prefill pushes these blocks over RDMA into cold-end slots before step 1—raising step-1 hit rate to **`84%`** (`90%` on step 2), lifting per-request hit rate from **`81.6%` to `90.5%`**, and cutting decode-time SSD reads by **`25%`**.

## 5. GPU-Driven Cross-Node RDMA–NVMe I/O Engine

To keep the host CPU off the critical path and let GPU compute run uninterrupted while SSDs service reads, MFlashKV splits each layer's remote I/O into two graph-captured kernels—**`issue`** and **`finish`**—communicating with a storage-side Linux kernel module (`mflashkv_target.ko`) over standard one-sided RDMA.

<figure class="mfig-frame">
<img src="/images/mflashkv/fig04-async-rdma-nvme.avif" alt="Asynchronous GPU-driven RDMA-NVMe I/O sequence showing issue and finish kernels bypassing remote CPUs" loading="lazy" />
<figcaption>FIG 04 // Asynchronous GPU-driven RDMA–NVMe I/O: the issue kernel posts chained SQ writes, ordering readback, and SQ-tail doorbell (1–2), releases GPU SMs while the SSD executes autonomously (3–5), and the finish kernel fuses CQ polling with RDMA payload reads (6–7) before attention (8) (MFlashKV Paper, Figure 12).</figcaption>
</figure>

Each GPU owns dedicated NVMe queue pairs (`IoLink`) on the SSDs it accesses, exposing five RDMA regions per queue pair: SQ, CQ, a `4 KiB`-per-slot staging buffer (`1 MiB` + `20 KiB` for depth `256`), and two `4 B` doorbell registers.
- **Chained `issue` (`16.22 µs`):** GPU threads construct `64 B` NVMe commands directly from the device miss list and post a single RDMA chain—SQ write, `8 B` SQ readback, and fenced SQ-tail doorbell write—dropping median submission time `3.4×` from `55.26 µs` to **`16.22 µs`** and returning immediately with reads in flight.
- **Fused `finish` (`43.01 µs` after `500 µs` gap):** Near the consuming layer, `finish` posts one RDMA chain that reads CQ entries and, via fenced reads, transfers completed `4 KiB` pages from staging into their reserved HBM slots, followed by a CQ-head doorbell update. Deferring `finish` across the intervening layer drops its median duration from `91.52 µs` (at `0 µs` gap) to **`43.01 µs`** (at `500 µs` gap) and saves `1.1–5.0 ms` per decode step (`2.7%–4.4%` of step time).
- **Writes & Open-Source Backends:** Finished `16`-token decode blocks are written back with `FUA` (force unit access) on separate low-priority queues. The [open-source MFlashKV repository](https://github.com/MiniMax-AI/MFlashKV) ships both **NVIDIA CUDA SM90+** (RoCEv2 via DOCA GPUNetIO) and **Huawei Ascend 950 AIV** (UDMA/URMA) backends with identical `mflashkv::IoBatch` descriptors:

```cpp
int read_cuda(const mflashkv::IoBatch* batches, uint32_t n, cudaStream_t stream) {
    int rc = mflashkv::cuda::submit_batches(batches, n, stream, mflashkv::Operation::Read);
    if (rc) return rc;
    return mflashkv::cuda::finish_batches(batches, n, stream);
}
```

## 6. End-to-End Evaluation on 3T MiniMax-M4

MiniMax evaluated MFlashKV on **MiniMax-M4** (`3` pipeline-parallel prefill instances, `1` `16`-way DP-EP decode instance, `5`-layer speculative draft model averaging `4.16` accepted tokens/step, `32` NVMe SSDs across `4` nodes) replaying **`429` recorded DeepSWE sessions** (`51,225` requests, `114.4K` mean prompt length, `0.77K` mean output).

<figure class="mfig-frame">
<img src="/images/mflashkv/fig05-e2e-performance.avif" alt="End-to-end serving metrics comparing All-HBM, MFlashKV SSD, MFlashKV DRAM, Janus SSD, and HiCache across 768, 1152, 1536, and 1920 concurrent DeepSWE sessions" loading="lazy" />
<figcaption>FIG 05 // End-to-end DeepSWE serving at 768, 1,152, 1,536, and 1,920 concurrent sessions: MFlashKV matches All-HBM at 768 sessions (38.5K vs. 38.8K tok/s) and scales to 53.8K tok/s (70.0 req/s) with just 0.2% read stall at 1,920 sessions (MFlashKV Paper, Figure 13).</figcaption>
</figure>

| System | KV Tier | `768` Sessions (`tok/s` / `TPOT P50`) | `1,152` Sessions (`tok/s` / `TPOT P50`) | `1,920` Sessions (`tok/s` / `TPOT P50`) | Peak `≤25 ms` TPOT (`tok/s`) |
|---|---|---|---|---|---|
| **All-HBM** | HBM | `38.8K` / `14.2 ms` | `2.1K` (collapses) | — | `38.8K` (HBM cap) |
| **HiCache** | HBM + DRAM | `38.5K` / `14.8 ms` | `38.6K` / `23.3 ms` | — | `38.6K` (step time) |
| **MFlashKV (DRAM)** | Host DRAM | `37.0K` / `15.1 ms` | `42.9K` / `19.5 ms` | — | `42.9K` (DRAM cap) |
| **Janus (SSD)** | Disagg. SSD | `22.6K` / `27.8 ms` | `27.0K` / `35.5 ms` | `35.7K` / `45.9 ms` | `—` (read stalls) |
| **MFlashKV (SSD)** | Disagg. SSD | **`38.5K` / `14.2 ms`** | **`47.6K` / `17.1 ms`** | **`53.8K` / `23.1 ms`** | **`53.8K`** (`1.25–1.39×`) |

- **Matching HBM within HBM capacity (`768` sessions):** MFlashKV achieves **`38.5K tok/s`** (**`99.3%`** of All-HBM's `38.8K`), waiting on SSD reads for only **`1.7%`** of decode time, while delivering **`1.71×`** Janus's throughput at **`48.9%` lower median TPOT**.
- **Scaling past HBM (`1,152` sessions):** When `7.7M` tokens per rank overflow the `5.45M`-token HBM pool, All-HBM collapses to **`2.1K tok/s`** from prefix recomputation and HiCache stalls at `38.6K tok/s` copying `29.9 TB` from DRAM. MFlashKV lifts throughput **`23.6%`** to **`47.6K tok/s`** (`58.4 req/s`, **`0.8%`** read stall, `17.1 ms` TPOT P50).
- **Scaling past DRAM (`1,536–1,920` sessions):** At `1,920` sessions (`78.8` active requests/rank), MFlashKV reaches **`53.8K tok/s`** (**`70.0 req/s`** vs. `42.9 req/s` for Janus) with just **`0.2%`** read stall. Across loads, MFlashKV delivers **`1.5–1.8×`** Janus throughput at **`48–52%` lower median TPOT**, and **`1.25–1.39×`** the qualifying `≤25 ms` TPOT throughput of MFlashKV (DRAM), HiCache, and All-HBM.

<figure class="mfig-frame">
<img src="/images/mflashkv/fig06-step-breakdown.avif" alt="Decode-step time breakdown at 64K and 8K token cache quotas comparing No lookahead, 0.5-layer lookahead, Janus d=1 and d=2, and MFlashKV" loading="lazy" />
<figcaption>FIG 06 // Decode-step time breakdown at 64K and 8K cache quotas: MFlashKV hides 28–31 ms of selection, planning, and SSD reads behind compute, leaving only 0.59–0.86 ms of exposed KV read time vs. 9.42–22.08 ms for Janus (MFlashKV Paper, Figure 15).</figcaption>
</figure>

The step-time breakdown explains why: at `64K` and `8K` cache quotas, MFlashKV hides **`28–31 ms`** of indexing, planning, and SSD I/O per step, leaving just **`0.59–0.86 ms`** of exposed KV read time (`97.1%–97.2%` of step time spent on model compute and communication). In contrast, Janus exposes `9.42–22.08 ms` of corrective KV reads and slows Attention (`1.5×`) and MoE (`1.3×`) kernels via uncoalesced background traffic. In storage microbenchmarks, MFlashKV scales aggregate bandwidth **`7.92×`** across `8` SSDs (**`99.0%`** linear efficiency) and completes **`5.22 million`** paced cross-node I/O calls across `1–32` GPU/SSD pairs with zero errors and only `1.6%`/`1.2%` P50/P99 latency growth from `8` local to `32` cross-node pairs.

<p class="mfig-source-note"><strong>Canonical Primary Links:</strong> <a href="https://github.com/MiniMax-AI/MFlashKV/blob/main/docs/MFlashKV-MiniMax.pdf" target="_blank" rel="noopener noreferrer">MFlashKV: LLM Model and Storage Infrastructure Co-Design for High-Performance Sparse Attention Serving</a> (Technical Paper PDF) · <a href="https://github.com/MiniMax-AI/MFlashKV" target="_blank" rel="noopener noreferrer">MiniMax-AI/MFlashKV</a> (CUDA SM90+ &amp; Ascend 950 AIV Source Code) · Related Coverage: <a href="/blog/2026/12-minimax-m4/">MiniMax M4: 2.74T MoE Scaling, MSA2 Lookahead, and 28-Expert RL Under Compute Constraints</a></p>
