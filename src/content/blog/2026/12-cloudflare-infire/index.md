---
title: "Cloudflare Open-Sources Infire: Lessons from Building a Rust LLM Inference Engine"
description: "How Cloudflare built Infire in Rust 2024 with custom CUDA kernels, interleaved prefill pipeline parallelism, and Mooncake RDMA disaggregated prefill/decode—outperforming SGLang on 8x H200 before open-sourcing it under Apache-2.0."
pubDate: 2026-12-12T03:51:12+01:00
category: "AI Systems"
tags: ["ai-systems", "rust", "llm-inference", "cloudflare", "cuda", "open-source"]
keywords: ["Cloudflare Infire", "Rust Inference Engine", "Disaggregated Prefill Decode", "LLM Inference", "Mooncake RDMA", "SGLang", "CUDA Kernels", "AI Systems Engineering", "MLOps", "AI Engineer"]
featured: false
author: "Alex Trinity"
readTime: "9 min read"
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover for Cloudflare Infire, illustrating the Rust 2024 LLM inference engine and disaggregated prefill/decode architecture"
---

# Cloudflare Open-Sources Infire: Lessons from Building a Rust LLM Inference Engine

Most production LLM serving stacks today are Python-orchestrated, C++-backed monoliths. Cloudflare took a deliberately different route: building **Infire**, a clean-slate LLM inference engine written in **Rust (edition 2024)** with custom CUDA kernels, interleaved pipeline parallelism, and zero-CPU RDMA KV-cache transfers—and then open-sourcing the entire engine under the **Apache-2.0** license as a reference implementation for AI systems engineers.

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://blog.cloudflare.com/open-sourcing-infire/" target="_blank" rel="noopener noreferrer">Open-sourcing Infire: Lessons from building an inference engine in Rust</a> (Cloudflare Research) · <a href="https://github.com/cloudflareresearch/infire" target="_blank" rel="noopener noreferrer">cloudflareresearch/infire (GitHub)</a></p>

What makes Infire's story compelling is not just the benchmark numbers on **8x NVIDIA H200** GPUs—where it beats **SGLang 0.5.18** by roughly **44% on prefill throughput** at high concurrency and **14% on decode throughput**—but the engineering candor behind *why* Cloudflare built it, *how* AI coding agents tuned its CUDA kernels, and *why* the team ultimately decided to open-source Infire while moving their production serving focus up the stack.

## Why Cloudflare Built an Inference Engine in Rust

Infire did not start as a quest to beat every established serving framework on day one. Cloudflare's inference engineering team—who also built **Omni** (their orchestration layer) and **Unweight** (fast weight loading)—wanted a minimal, strongly typed, systems-grade codebase where every byte of GPU memory, every CUDA stream, and every network transfer could be reasoned about without Python runtime overhead or multi-million-line framework sprawl.

Rust 2024 gave them three immediate advantages:
- **Zero-cost abstractions around async networking and scheduling:** `hyper 1.6` and `tokio 1.43` handle OpenAI-compatible HTTP ingress, request routing, and streaming token responses cleanly in the same workspace as GPU execution.
- **Strict ownership for KV-cache and sharding state:** Representing paged KV-cache allocations, SHA-256 token digests, and tensor-parallel layouts in Rust's type system prevents entire classes of lifetime and race bugs during disaggregated transfers.
- **Direct CUDA JIT control:** Rather than wrapping opaque third-party runtime graphs, Infire compiles and dispatches custom kernels through its dedicated `cuda-jit` crate (requiring **CUDA Toolkit >= 13.0**).

<figure class="mfig-frame">
<img src="/images/cloudflare-infire/infire-architecture.svg" width="960" height="460" alt="Infire Rust inference engine and disaggregated prefill/decode architecture diagram showing client ingress, infire-server-router, TP4/PP2 Prefill, TP8/PP1 Decode, Mooncake RDMA transfer, and the six Rust workspace crates" loading="lazy" />
<figcaption>FIG 01 // Infire disaggregated inference stack: OpenAI-compatible HTTP and infire-py ingress, infire-server-router coordination, asymmetric TP4/PP2 Prefill and TP8/PP1 Decode nodes connected via mooncake-rs RDMA, and the six-crate Rust 2024 workspace.</figcaption>
</figure>

## From Llama 3.1 8B to Kimi K2.7 Code (MoE + MLA)

Infire's architecture evolved alongside the frontier of open-weight models. The engine began by bringing up dense transformers like **Llama 3.1 8B**, moved through **Llama 4 Scout**, and ultimately targeted large **Mixture-of-Experts (MoE)** models with **Multi-head Latent Attention (MLA)**—specifically **Kimi K2.5** and **Kimi K2.7 Code**.

Supporting MoE + MLA at production speed is a completely different systems problem from dense 8B inference. MLA compresses the KV cache into a low-rank latent vector, drastically shrinking memory footprint per token while demanding specialized attention and projection kernels. Meanwhile, MoE routing introduces dynamic expert dispatch and all-to-all communication patterns across GPUs.

To reach competitive kernel performance without a massive kernel-engineering team, Cloudflare leaned into two key techniques:

1. **An AI agent edit-benchmark loop for CUDA kernel tuning:** Engineers paired Infire's `cuda-jit` harness with autonomous coding agents in a tight edit-compile-benchmark loop. Agents proposed kernel optimizations—tiling adjustments, shared-memory layouts, and warp-level reductions—compiled them against real hardware, and kept only changes that passed numerical verification and improved tokens-per-second.
2. **Interleaved prefill pipeline parallelism:** Standard pipeline parallelism (`PP2`) often leaves one pipeline stage idle while waiting for the other to finish a micro-batch. By interleaving prefill micro-batches across pipeline stages, Infire keeps tensor cores saturated under heavy concurrent prompt loads.

## 8x H200 Benchmarks vs. SGLang 0.5.18

Cloudflare benchmarked Infire (`@cf/moonshotai/kimi-2.7-code-infire`) against **SGLang 0.5.18** (`@cf/moonshotai/kimi-2.7-code`) on **8x H200** GPUs using `fp8_e4m3` KV-cache quantization across two distinct regimes: a **prefill-heavy** workload (8,000 input tokens, 50 output tokens, `TP4/PP2`, `INFIRE_MAX_BATCH_TOKENS=16384`) and a **decode-heavy** workload (50 input tokens, 4,096 output tokens, `TP8/PP1`, `INFIRE_MAX_BATCH_TOKENS=4096`).

<figure class="mfig-frame">
<img src="/images/cloudflare-infire/fig01-prefill-tps.avif" width="1200" height="350" alt="Benchmark chart comparing Infire vs SGLang 0.5.18 per-request input tokens per second (p50) across concurrency 1 to 32 on 8k input tokens" loading="lazy" />
<figcaption>FIG 02 // Prefill throughput (p50 input TPS, 8k input / 50 output, TP4/PP2, fp8_e4m3 KV cache): SGLang leads at concurrency 1–2, while Infire's interleaved pipeline parallelism pulls ahead from concurrency 4 onward, reaching roughly +44% higher throughput at concurrency 16–32.</figcaption>
</figure>

At very low concurrency (`1` and `2`), SGLang's single-request prefill latency is faster. Once concurrency hits `4` and scales up to `32`, Infire's interleaved prefill pipeline parallelism flips the curve—delivering roughly **44% higher per-request input TPS** at high concurrency.

That prefill advantage translates directly into **Time to First Token (TTFT)** under load:

<figure class="mfig-frame">
<img src="/images/cloudflare-infire/fig03-ttft.avif" width="1200" height="350" alt="Benchmark chart comparing Infire vs SGLang 0.5.18 p50 Time to First Token across concurrency 1 to 32 on 8k input tokens" loading="lazy" />
<figcaption>FIG 03 // Time to First Token (p50 TTFT, 8k input / 50 output, TP4/PP2): Infire cuts TTFT by roughly 28%–33% at concurrency 8–32 compared to SGLang 0.5.18.</figcaption>
</figure>

On the memory-bandwidth-bound decode workload (`50` input tokens, `4,096` output tokens, `TP8/PP1`), Infire maintains a consistent edge from concurrency `16` through `512`, peaking near `+24%` at concurrency `128` and settling around **~14% faster decode TPS** at concurrency `512`:

<figure class="mfig-frame">
<img src="/images/cloudflare-infire/fig02-decode-tps.avif" width="1200" height="350" alt="Benchmark chart comparing Infire vs SGLang 0.5.18 per-request output tokens per second (p50) across concurrency 1 to 512 on 4096 output tokens" loading="lazy" />
<figcaption>FIG 04 // Decode throughput (p50 output TPS, 50 input / 4,096 output, TP8/PP1, fp8_e4m3 KV cache): Infire outperforms SGLang across medium-to-high concurrency, holding roughly +14% higher output TPS at 512 concurrent requests.</figcaption>
</figure>

## Disaggregated Prefill and Decode with Mooncake RDMA

Prefill and decode have opposite hardware bottlenecks: prefill is **compute-bound** (saturating Tensor Cores over long prompts), whereas decode is **memory-bandwidth-bound** (streaming KV-cache pages for every generated token). Colocating both phases on the same GPU pool forces awkward compromises in parallelism and batching.

Infire solves this with **Disaggregated Prefill/Decode (PD)**—running **TP4/PP2** on Prefill nodes and **TP8/PP1** on Decode nodes, coordinated by `infire-server-router`.

<figure class="mfig-frame">
<img src="/images/cloudflare-infire/fig04-disagg-pd-sequence.avif" width="1200" height="623" alt="Sequence diagram of Infire disaggregated prefill and decode showing Client, Router, Prefill node A, and Decode node B exchanging destination information, KV cache transfer, and response stream" loading="lazy" />
<figcaption>FIG 05 // Disaggregated PD request lifecycle (from Cloudflare's disagg-pd architecture): the Router dispatches prefill and decode requests concurrently, Decode allocates KV pages and posts destination metadata, Prefill pushes the KV cache via RDMA, and Decode streams the response back to the client.</figcaption>
</figure>

Here is how a single request flows through the disaggregated pipeline:

1. **Concurrent dispatch with shared identity:** `infire-server-router` assigns a unique `request_id` and deterministic sampling `seed`, then sends the prefill request to **Prefill (Node A)** and the decode request to **Decode (Node B)** in parallel.
2. **Destination registration:** Decode allocates paged KV-cache blocks in GPU memory and issues `PUT /prefills/<request-id>/destination` to Prefill with its RDMA memory addresses, block offsets, and layout metadata.
3. **Cryptographic & layout verification:** Before initiating any transfer, Prefill and Decode verify a **SHA-256 digest** of the tokenized prompt alongside the exact KV-cache dtype and sharding layout (`fp8_e4m3`), preventing silent cache corruption from tokenizer or configuration drift.
4. **Zero-CPU GPU-to-GPU RDMA via `mooncake-rs`:** Using Rust bindings to the **Mooncake Transfer Engine** (`mooncake-rs`), Prefill pushes the computed KV-cache pages directly from its H200 VRAM to Decode's H200 VRAM over **8x 400 Gb/s InfiniBand** NICs without bouncing through host CPU memory.
5. **First-token handoff & retention:** Prefill computes the KV cache and samples the first token `y₀`, retaining the local KV entry for up to **300 seconds** in case of retries or prefix reuse. Decode receives the KV cache, immediately emits `y₀` to the client stream, and autoregressively generates from `y₁` onward.

FP8 KV-cache quantization is critical here: in BF16, a 144 GB KV-cache footprint or a 4.50 GB per-request transfer payload consumes twice the InfiniBand bandwidth and twice the H200 capacity; `fp8_e4m3` **halves the KV payload** on the wire and in VRAM, keeping RDMA transfer latency negligible relative to prefill compute.

## Inside the 6-Crate Rust Workspace

Cloudflare organized Infire as a clean six-crate Rust workspace (`cloudflareresearch/infire`), keeping hardware kernels, model logic, serving binaries, and Python bindings decoupled:

| Crate | Responsibility |
| :--- | :--- |
| `infire` | Core inference runtime, scheduler, paged KV cache, and MLA / MoE model implementations |
| `cuda-jit` | Runtime-compiled custom CUDA kernels (requires CUDA Toolkit >= 13.0) |
| `infire-server` | OpenAI-compatible HTTP server and `infire-server-router` disaggregated PD coordinator |
| `infire-model-bundle` | Safetensors weight loading, quantization metadata, and model bundle management |
| `infire-py` | Python 3.13+ bindings exposing non-blocking `poll()` scheduling for Python hosts |
| `tensor-layout` | Tensor-parallel and pipeline-parallel sharding layout utilities |

Spinning up an OpenAI-compatible server or embedding the engine directly in Python 3.13+ takes only a few lines:

```sh
# Launch an OpenAI-compatible Infire server
cargo run --release -p infire-server -- \
  --model /models/kimi-2.7-code \
  --tp 8 --kv-cache-dtype fp8_e4m3
```

```python
# Embed Infire directly in Python 3.13+ via infire-py
from infire_py import Engine

engine = Engine(model_path="/models/kimi-2.7-code", tp=8)
req = engine.submit(prompt_tokens=[...], max_tokens=256)

while not req.is_finished():
    for token in engine.poll():
        handle_token(token)
```

## Why Cloudflare Open-Sourced Infire

If Infire beat SGLang on 8x H200 benchmarks, why open-source it instead of keeping it proprietary?

Cloudflare's engineering post offers a refreshingly pragmatic answer: **the marginal return on maintaining a bespoke, full-stack inference engine is shrinking compared to building higher-level agent-layer abstractions** atop rapidly evolving open-source engines like **SGLang** and **vLLM**. Keeping pace with every new model architecture, quantization scheme, and hardware generation inside a custom engine requires a dedicated kernel and runtime team—whereas the real product differentiation is shifting toward agentic orchestration, tool-use routing, and stateful context management.

By open-sourcing Infire under **Apache-2.0**, Cloudflare gives the AI systems community a rare, production-tested **Rust 2024 reference implementation**—complete with working MLA/MoE kernels, interleaved prefill pipeline parallelism, and `mooncake-rs` disaggregated PD—that engineers can study, fork, and benchmark without wading through years of legacy glue code.

<p class="mfig-source-note"><strong>Canonical References:</strong> <a href="https://blog.cloudflare.com/open-sourcing-infire/" target="_blank" rel="noopener noreferrer">Open-sourcing Infire: Lessons from building an inference engine in Rust</a> · <a href="https://github.com/cloudflareresearch/infire" target="_blank" rel="noopener noreferrer">cloudflareresearch/infire (GitHub)</a> · <a href="https://github.com/cloudflareresearch/infire/blob/main/docs/disagg-pd.md" target="_blank" rel="noopener noreferrer">Infire Disaggregated PD Documentation (disagg-pd.md)</a> · <a href="https://docs.rs/mooncake-rs/" target="_blank" rel="noopener noreferrer">mooncake-rs (docs.rs)</a> · <a href="https://github.com/kvcache-ai/Mooncake" target="_blank" rel="noopener noreferrer">kvcache-ai/Mooncake (GitHub)</a></p>
