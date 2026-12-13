---
title: "Amazon Ergo: 1.1T Open-Weights Coding MoE, 3:1 Hybrid Attention, and 2,200 tok/s on Trainium3SR"
description: "Inside Amazon Ergo (Amazon-FMR/Ergo), a 1.1T-total / 55B-active Mixture-of-Experts model with 1M context, 3:1 SWA-512 + Global NoPE attention, ReLU² MoE experts, the 3.24B Ergo-dspark speculative draft model, and Trainium3 / SGLang / vLLM serving."
pubDate: 2026-12-06T23:15:36+01:00
category: "AI Research"
tags: ["LLM", "Amazon Ergo", "MoE", "Speculative Decoding", "Coding Agents", "Trainium3", "SGLang", "vLLM"]
keywords: ["Amazon Ergo", "Mixture of Experts (MoE)", "Speculative Decoding", "Trainium3", "SGLang", "vLLM", "Coding Agents", "1M Context", "LLM Inference", "AI Engineer"]
featured: false
author: "Alex Trinity"
readTime: "10 min read"
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover featuring the official AWS Introducing Amazon Ergo graphic and model specifications"
---

On December 1, 2026, Amazon Frontier Model Research (FMR) released **Amazon Ergo** (`Amazon-FMR/Ergo`), a `1.1T`-total / `55B`-active open-weights Mixture-of-Experts (MoE) model engineered specifically for long-horizon coding, terminal workflows, and enterprise agentic tasks. Published under the **Amazon Ergo Open-Weights License**—free of charge with commercial use permitted subject to an acceptable use policy—Ergo pairs a `1M`-token context window and `128K`-token output ceiling with a hardware-co-designed speculative draft model (`Ergo-dspark`) that scales inference from `>400` output tokens/s on **Trainium3** to up to `2,200` output tokens/s on **Trainium3SR** Turbo mode.

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://huggingface.co/Amazon-FMR/Ergo" target="_blank" rel="noopener noreferrer">Amazon-FMR/Ergo on Hugging Face</a> · <a href="https://huggingface.co/Amazon-FMR/Ergo-dspark" target="_blank" rel="noopener noreferrer">Amazon-FMR/Ergo-dspark on Hugging Face</a> · <a href="https://www.aboutamazon.com/amazon-ergo" target="_blank" rel="noopener noreferrer">Introducing Amazon Ergo — About Amazon</a> · <a href="https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-ergo-1-0.html" target="_blank" rel="noopener noreferrer">Amazon Ergo Model Card — Amazon Bedrock Docs</a> · <a href="https://docs.sglang.io/cookbook/autoregressive/Amazon/Ergo" target="_blank" rel="noopener noreferrer">SGLang Ergo Cookbook</a> · <a href="https://recipes.vllm.ai/Amazon-FMR/Ergo" target="_blank" rel="noopener noreferrer">vLLM Ergo Recipe</a></p>

<figure class="mfig-frame">
<img src="/images/amazon-ergo/fig01-launch-banner.avif" alt="Official Amazon Ergo launch banner showing Introducing Amazon Ergo with 1.1T total parameters, 55B active parameters, 1M context window, and open-weights availability" width="1200" height="600" loading="eager" />
<figcaption>FIG 01 // Official launch banner for Amazon Ergo (Amazon Frontier Model Research, December 1, 2026).</figcaption>
</figure>

Unlike generalist multimodal flagships, Ergo is **text-only** (with a June 2026 knowledge cutoff) and purposefully strips away non-coding modalities to maximize KV-cache efficiency, routing stability, and token-per-second throughput in multi-step software engineering loops.

## 1. Architecture: 1.1T Total / 55B Active with ReLU² MoE

From `config.json` and the Amazon Bedrock Model Card, Ergo spans `64` transformer layers with `hidden_size = 8,192`. Rather than running sparse routing on the very first block, layer `0` is a **dense ReLU² warmup layer** (`first_dense_intermediate_size = 32,768`), followed by `63` MoE layers (`num_hidden_layers = 64`):

| Component | Specification |
|---|---|
| **Total / Active Parameters** | `1.1T` total / `55B` active per token |
| **Modality & Cutoff** | Text-only / June 2026 knowledge cutoff |
| **Context / Output Window** | `1,048,576` (`1M`) input / `131,072` (`128K`) max output |
| **Layer Stack** | `64` layers (`1` dense ReLU² warmup layer + `63` MoE layers) |
| **Hidden Dimension** | `hidden_size = 8,192`; `first_dense_intermediate_size = 32,768` |
| **MoE Experts** | `256` routed ReLU² experts (`top-8`, `moe_intermediate_size = 4,096`) + `1` shared ReLU² expert (`shared_intermediate_size = 8,192`) |
| **MoE Routing & Norm** | `sigmoid_topk` routing, `deepseek` load-balancing, `moe_routed_scaling_factor = 2.8284` ($\approx 2\sqrt{2}$), `moe_expert_output_rms_norm = true` |
| **Attention Layout** | `3:1` hybrid (`48` local SWA-512 GPT-J RoPE layers + `16` global NoPE layers, `global_attention_every_n_layers = 4`) |
| **GQA & Heads** | `64` query heads / `8` KV heads (`head_dim = 128`, QK-Norm) |
| **Tokenizer** | SentencePiece `ErgoTokenizer` (`vocab_size = 262,144`) with `CONTROL`-token framing |

Two architectural choices stand out in the FFN blocks:

1. **Squared ReLU (`ReLU²`) everywhere:** Both the initial dense FFN, the `256` routed experts (`moe_intermediate_size = 4,096`), and the always-active shared expert (`shared_intermediate_size = 8,192`) use `ReLU²` instead of SwiGLU. Combined with `moe_expert_output_rms_norm = true`, expert outputs are RMS-normalized before weighted summation, preventing magnitude spikes across deep `64`-layer stacks.
2. **Sigmoid Top-8 Routing with $2\sqrt{2}$ Scaling:** Ergo uses `sigmoid_topk` gating (`top-8` of `256` routed experts per token) paired with DeepSeek-style bias load balancing (`deepseek` strategy) and `moe_routed_scaling_factor = 2.8284` ($\approx 2\sqrt{2}$) to balance routed and shared expert contributions.

## 2. 3:1 Hybrid Attention: SWA-512 + Global NoPE

To sustain a `1,048,576`-token context window without linear-time KV memory exhaustion, Ergo interleaves local and global attention in a **3:1 ratio** (`global_attention_every_n_layers = 4`):

- **48 Local Sliding-Window Layers:** Three out of every four layers restrict attention to a `512`-token sliding window (`SWA-512`), applying **GPT-J RoPE** with `rope_theta = 1,000,000`. Because each local layer only retains `512` tokens in its active window, KV-cache memory across `75%` of the network stays constant regardless of prompt length.
- **16 Global NoPE Layers:** Every fourth layer drops positional embeddings (**NoPE**) and attends across the full `1M`-token sequence, acting as long-range cross-repository information aggregators.
- **64Q / 8KV GQA with QK-Norm:** All `64` layers use `8:1` Grouped-Query Attention (`64` query heads, `8` KV heads, `head_dim = 128`) stabilized by per-head QK-Norm.

For tokenization, Ergo uses a SentencePiece-based `ErgoTokenizer` (`vocab_size = 262,144`) that reserves explicit `CONTROL` tokens to frame reasoning traces and structured tool calls cleanly inside multi-turn agent harnesses.

<figure class="mfig-frame">
<img src="/images/amazon-ergo/fig03-ergo-architecture.svg" alt="Monochrome architecture diagram of Amazon Ergo showing the 64-layer 3:1 hybrid attention and ReLU squared MoE backbone alongside the 5-layer Ergo-dspark speculative draft loop" width="1120" height="560" loading="lazy" />
<figcaption>FIG 02 // Amazon Ergo 64-layer backbone (1 dense warmup + 63 MoE layers, 3:1 SWA-512 GPT-J RoPE and Global NoPE) paired with the 3.24B Ergo-dspark speculative draft loop tapping layers [1, 16, 31, 46, 61].</figcaption>
</figure>

## 3. Ergo-dspark: 3.24B Speculative Draft Model

High-throughput agentic coding depends on low inter-token latency, especially when generating long diffs or `128K`-token reasoning chains. Alongside the target model, Amazon FMR released **`Amazon-FMR/Ergo-dspark`** (`6.48 GB` in BF16), a `3.24B`-parameter speculative draft model (`DSparkDraftModel`):

- **5-Layer Dense Draft Backbone:** Matches the target hidden dimension (`hidden_size = 8,192`) with `intermediate_size = 16,384` and `64Q / 8KV` GQA, using a `32,768`-token sliding window.
- **Multi-Layer Target Tapping:** Instead of reading only the final hidden state, `Ergo-dspark` taps intermediate representations from target layers `[1, 16, 31, 46, 61]`.
- **Rank-256 Markov Confidence Head:** Proposes `block_size = 8` draft tokens per step, using a Rank-256 Markov confidence head to estimate per-token acceptance and maximize speculative speedup on long code generations.

## 4. Released Checkpoints

Amazon FMR published four official Hugging Face repositories covering quantized inference, full-precision fine-tuning, and speculative drafting:

| Repository | Precision | Size | Primary Use Case |
|---|---|---|---|
| `Amazon-FMR/Ergo` | MXFP4 | `626 GB` | Default low-footprint production serving (SGLang / vLLM / Trainium3) |
| `Amazon-FMR/Ergo-mxfp8` | MXFP8 | `1.17 TB` | High-precision 8-bit serving |
| `Amazon-FMR/Ergo-bf16` | BF16 | `2.22 TB` | Transformers inference, fine-tuning, and evaluation baselines |
| `Amazon-FMR/Ergo-dspark` | BF16 | `6.48 GB` | Speculative decoding draft model (`DSparkDraftModel`) |

## 5. Benchmarks: Where Ergo Leads—and Where Kimi K3.1 Pro Leads

Amazon FMR evaluated Ergo across software engineering, terminal automation, scientific computing, ML engineering, and enterprise knowledge benchmarks.

<figure class="mfig-frame">
<img src="/images/amazon-ergo/fig02-benchmarks.avif" alt="Official Hugging Face benchmark chart comparing Amazon Ergo against peer open-weights and frontier models across FMR-Bench, DeepSWE, and FrontierSWE v2" width="1200" height="645" loading="lazy" />
<figcaption>FIG 03 // Official benchmark comparison from the Amazon-FMR/Ergo model card across FMR-Bench (AI SWE, Ultra Long Horizon, Code Quality), DeepSWE, and FrontierSWE v2.</figcaption>
</figure>

The full evaluation suite from the `Amazon-FMR/Ergo` README highlights a sharp competitive picture among open-weights models:

| Benchmark | Domain | Amazon Ergo | Open-Weights Context |
|---|---|---|---|
| **FMR-Bench AI SWE** | End-to-end SWE | `65.4` | — |
| **FMR-Bench Ultra Long Horizon** | Extended multi-file SWE | `20.5` | — |
| **FMR-Bench Code Quality** | Code cleanliness & maintainability | `32.1` | — |
| **DeepSWE** | Deep software engineering | `74.2` | — |
| **FrontierSWE v2** | Hard SWE issue resolution | `31.5` | — |
| **Terminal-Bench 4.0** | Shell & CLI task execution | `46.2` | — |
| **ProgramBench** | Program synthesis & repair | `23.5` | — |
| **Terminal-Bench Science 0.1** | Scientific CLI workflows | `21.3` | — |
| **FrontierML** | ML engineering tasks | `24.5` | — |
| **AutomationBench-AA** | Agentic automation | `70.0` | Ergo leads open-weights |
| **GDPval-AA 1.0** | Economic/knowledge tasks | `86.2` | Ergo leads open-weights |
| **Briefcase-AA 1.1** | Enterprise reasoning (Elo) | `1615` | Kimi K3.1 Pro leads open-weights |

In short: among open-weights releases, **Amazon Ergo** takes the lead on **AutomationBench-AA (`70.0`)** and **GDPval-AA 1.0 (`86.2`)**, while **Kimi K3.1 Pro** retains the open-weights edge on **Briefcase-AA 1.1** (`1615` Elo for Ergo).

## 6. Serving, Throughput, and Pricing

Ergo ships with both managed AWS infrastructure and day-one open-source engine support:

- **Amazon Bedrock on Trainium3 & Trainium3SR:** Standard Trainium3 instances deliver **`>400` output tokens/s**, while **Trainium3SR Turbo mode** (in limited preview) pushes output throughput up to **`2,200` output tokens/s**. Bedrock pricing is set at **\$1 per million input tokens, \$0.03 per million cached input tokens, and \$3 per million output tokens**, backed by zero data retention on the AWS Nitro System.
- **Self-Hosted via SGLang:** Day-one support is available via the `lmsysorg/sglang:ergo` container image and `sglang-neuron` for AWS `trn3.48xlarge` instances (`docs.sglang.io/cookbook/autoregressive/Amazon/Ergo`).
- **Self-Hosted via vLLM:** Official deployment recipes are published at `recipes.vllm.ai/Amazon-FMR/Ergo`.
- **Recommended Sampling Parameters:** Amazon FMR recommends `temperature = 1.0`, `top_p = 0.99`, and `max_tokens` up to `131,072`.

## 7. Limitations, Agentic Best Practices, and Safety

Before deploying Ergo in production pipelines, teams should account for three documented constraints from the Model Card:

1. **Text-Only & Fixed Reasoning Effort:** Ergo accepts text only and operates with a **fixed reasoning effort**—it always generates internal reasoning traces rather than exposing a toggleable "instant/non-thinking" mode.
2. **Verify First-Attempt Outputs with Tests:** While Ergo excels in iterative coding loops, its single-shot first-attempt accuracy trails top closed frontier models. In agentic harnesses, always pair generation with automated test execution, linters, or compiler checks so the model can self-correct.
3. **Safety & Compliance Documentation:** Ergo was evaluated under **Amazon's Frontier Model Safety Framework**, and Amazon FMR published an accompanying **EU AI Act training summary PDF** detailing its training data governance.

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://huggingface.co/Amazon-FMR/Ergo" target="_blank" rel="noopener noreferrer">Amazon-FMR/Ergo on Hugging Face</a> · <a href="https://huggingface.co/Amazon-FMR/Ergo-dspark" target="_blank" rel="noopener noreferrer">Amazon-FMR/Ergo-dspark on Hugging Face</a> · <a href="https://www.aboutamazon.com/amazon-ergo" target="_blank" rel="noopener noreferrer">Introducing Amazon Ergo — About Amazon</a> · <a href="https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-ergo-1-0.html" target="_blank" rel="noopener noreferrer">Amazon Ergo Model Card — Amazon Bedrock Docs</a> · <a href="https://docs.sglang.io/cookbook/autoregressive/Amazon/Ergo" target="_blank" rel="noopener noreferrer">SGLang Ergo Cookbook</a> · <a href="https://recipes.vllm.ai/Amazon-FMR/Ergo" target="_blank" rel="noopener noreferrer">vLLM Ergo Recipe</a></p>
