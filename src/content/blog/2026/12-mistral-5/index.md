---
title: "Mistral 5: Europe's Open-Weight Holiday Offensive"
description: "Mistral AI and NVIDIA launch the Mistral 5 NemoChonks preview (Flash 422B-A24B and Nano 95B-A7B) on December 17, 2026—1M context, hybrid GDP linear attention, built-in 3-token MTP, frontier benchmarks, API pricing, and single-GPU vLLM serving."
pubDate: 2026-12-19T12:10:00+01:00
category: "AI"
tags: ["Mistral 5", "NemoChonks", "Mistral 5 Flash", "Mistral 5 Nano", "Mistral AI", "NVIDIA", "Nemotron Coalition", "MoE", "Open-Weight", "LLM", "Benchmark", "Cybersecurity", "vLLM", "MXFP4", "Agentic Coding", "AI"]
featured: false
author: "Alex.Hsiao"
readTime: "9 min read"
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover for Mistral 5: Europe's Open-Weight Holiday Offensive featuring Mistral 5 Flash and Nano (NemoChonks)"
---

# Mistral 5: Europe's Open-Weight Holiday Offensive

On December 17, 2026—just one week before Christmas and only ten weeks after Mistral Large 4 in October—Mistral AI dropped a public preview of **Mistral 5**, officially nicknamed the **NemoChonks**, with the tagline *"Worth the weight."* The release introduces two sparse MoE (Mixture-of-Experts) multimodal models co-pretrained from scratch with NVIDIA on the **NVIDIA DSX AI Factory Platform** under the **Nemotron Coalition**, then post-trained by Mistral: **Mistral 5 Flash** (422.1B total, 24.1B active parameters) and **Mistral 5 Nano** (95.2B total, 6.7B active parameters). Mistral's announcement never literally uses the word "Christmas," yet releasing two open-weight models in mid-December that explicitly aim to put Europe and the United States ahead of—or at least toe-to-toe with—China at the open frontier is unmistakably a holiday offensive.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://mistral.ai/news/mistral-5/" target="_blank" rel="noopener noreferrer">Mistral 5. Nano and Flash</a> · <a href="https://huggingface.co/mistralai/NemoChonk-Flash-422B-A24B-Preview" target="_blank" rel="noopener noreferrer">mistralai/NemoChonk-Flash-422B-A24B-Preview · Hugging Face</a> · <a href="https://huggingface.co/mistralai/NemoChonk-Nano-95B-A7B-Preview" target="_blank" rel="noopener noreferrer">mistralai/NemoChonk-Nano-95B-A7B-Preview · Hugging Face</a> · <a href="https://docs.mistral.ai/models/mistral-5-flash" target="_blank" rel="noopener noreferrer">Mistral 5 Flash | Mistral documentation</a> · <a href="https://docs.mistral.ai/models/mistral-5-nano" target="_blank" rel="noopener noreferrer">Mistral 5 Nano | Mistral documentation</a></p>

## Why the Timing Matters: Two Models, One Statement

For the past year, the open-weight leaderboard has been dominated by sprawling models topping 700B to 2.8T parameters—impressive in research demos, expensive inside an enterprise VPC (Virtual Private Cloud) or sovereign datacenter. Mistral's bet with the NemoChonks is **intelligence per parameter and per dollar**:

- **Mistral 5 Flash** (`422.1B` total / `24.1B` active) hits **40.4** on the Artificial Analysis (AA) Intelligence Index v5.0.2, matching DeepSeek V4.1 Flash 1214 (40.6) while using roughly half the footprint of Mistral Large 4 and far fewer parameters than 1T+ peers.
- **Mistral 5 Nano** (`95.2B` total / `6.7B` active) fits on a **single H100 or H200 GPU**, runs over **15× faster** than Mistral Large 4 on Mistral's internal monorepo evaluation, and outperforms Inkling 2 Small (594B), Tencent Hy4 (774B), and Qwen3.8-Flash-Next (125B) on overall intelligence. Three years after Mistral 7B proved compact models could punch above their weight, Nano is its direct heir.

<figure class="mfig">
  <img src="/images/mistral-5/mistral-5-pareto-cost.svg" alt="Pareto frontier scatter chart comparing Artificial Analysis Intelligence Index v5.0.2 scores against total evaluation cost in USD for Mistral 5 Nano, Mistral 5 Flash, and open-weight peers" width="960" height="440" loading="eager" />
  <figcaption>Figure 1 — Intelligence vs. evaluation cost on Artificial Analysis Intelligence Index v5.0.2 (log-scale USD cost). Mistral 5 Nano and Flash shift the open-weight Pareto frontier (the curve where no model beats another without higher cost or lower score). Source: <a href="https://mistral.ai/news/mistral-5/" target="_blank" rel="noopener noreferrer">Mistral 5. Nano and Flash</a>.</figcaption>
</figure>

## Architecture and Full Specifications

Both models were pretrained from scratch—no base model—using a two-phase 70/30 data curriculum on NVIDIA's DSX AI Factory Platform (using Megatron for Nano). Rather than stacking pure full attention, Mistral pairs a **GDP linear-attention hybrid** mechanism (combining linear-attention throughput with sparse MQA—Multi-Query Attention—recall) with **shortcut MoE** routing and built-in **3-token MTP** (Multi-Token Prediction, a speculative decoding drafter trained from scratch inside the checkpoint). Optimization uses **Muon** (an orthogonalized momentum optimizer) with **AdamW** for the GDP router, trained at **MXFP8** (Microscaling 8-bit Floating Point) precision and shipped as **MXFP4** (Microscaling 4-bit Floating Point) checkpoints whose quantization metadata is auto-detected at load time.

| Specification | Mistral 5 Flash (Preview) | Mistral 5 Nano (Preview) |
| :--- | :--- | :--- |
| **Hugging Face Checkpoint** | `NemoChonk-Flash-422B-A24B-Preview` (~241 GiB MXFP4) | `NemoChonk-Nano-95B-A7B-Preview` (~58 GiB MXFP4) |
| **API Model ID** | `mistral-5-flash` | `mistral-5-nano` |
| **Parameters (Total / Active)** | 422.1B / 24.1B | 95.2B / 6.7B |
| **Sublayers** | 92 | 72 |
| **MoE Routing** | 512 routed experts (top-10) + 1 shared expert, shortcut MoE | 512 routed experts (top-10) + 1 shared expert, shortcut MoE |
| **Attention & Drafting** | GDP linear-attention hybrid + sparse MQA, 3-token MTP | GDP linear-attention hybrid + sparse MQA, 3-token MTP |
| **Vision Encoder** | 1.6B Pixtral vision encoder (native res up to 1540 px) | 1.6B Pixtral vision encoder (native res up to 1540 px) |
| **Optimizer / Precision** | Muon (AdamW for GDP router); MXFP8 train / MXFP4 weights | Muon (AdamW for GDP router); MXFP8 train / MXFP4 weights |
| **Tokenizer & Languages** | `n4-v6` (~262k vocab), ~50 languages | `n4-v6` (~262k vocab), ~50 languages |
| **Context / Max Output** | 1M tokens (`1,048,576`) / 256K max output | 1M tokens (`1,048,576`) / 256K max output |
| **Reasoning Effort** | `low` / `high` (default) / `max` | `low` / `high` (default) / `max` |
| **Hardware Requirement (TP = Tensor Parallelism)** | 8×H100 (`TP=8`), 4×H200 (`TP=4`), 2×B200, or 2×B300 | 1×H100 or 1×H200 (`TP=1`) |
| **API Pricing (per 1M tokens)** | \$0.21 input / \$0.025 cached / \$0.60 output | \$0.105 input / \$0.0125 cached / \$0.30 output |
| **License** | Mistral 5 Ecosystem Open-Weight License | Mistral 5 Ecosystem Open-Weight License |

**License catch worth reading:** The **Mistral 5 Ecosystem Open-Weight License** is a modified MIT license that permits commercial, non-commercial, testing, and benchmarking use for most teams—but operating a **MaaS** (Model-as-a-Service) hosting business or use by organizations with annual revenue **above \$1B** requires a separate agreement with Mistral. Enterprises that want to customize the models on private IP (Intellectual Property) and sensitive workflows can pair them with **Mistral Forge**.

## General Intelligence: AA Intelligence Index v5.0.2

Across the composite **Artificial Analysis Intelligence Index v5.0.2**, Flash and Nano claim two of the top five spots among open-weight models. Note one minor primary-source discrepancy: Mistral's blog chart displays Nano at **35.6**, whereas the Hugging Face model card table reports **35.7** (likely rounding from sub-benchmark weights).

### Flash vs. Frontier Open-Weight Peers

| Benchmark | Mistral 5 Flash (Max) | DeepSeek V4.1 Flash 1214 (Max) | GLM-5.3 | Amazon Ergo |
| :--- | :---: | :---: | :---: | :---: |
| **Intelligence Index total** | 40.4 | **40.6** | 31.3 | 38.0 |
| AA-Briefcase v1.1 | **58.7** | 56.8 | 49.9 | 56.5 |
| AutomationBench-AA | 71.4 | **73.4** | 62.2 | 69.0 |
| GDP.pdf | **27.0** | 22.8 | 11.2 | 16.2 |
| FrontierCode 2.0-AA | 24.9 | 28.4 | 21.6 | **28.8** |
| Terminal-Bench 4.1 | 44.4 | **53.0** | 40.9 | 49.0 |
| Terminal-Bench-Science 0.1 | 22.9 | **30.5** | 9.5 | 19.5 |
| CritPt v2 Hard | **53.5** | 42.0 | 33.5 | 38.0 |
| AA-Omniscience v1.1 Accuracy | 36.7 | **38.8** | 32.3 | 34.0 |
| AA-Omniscience v1.1 Non-hallucination | 54.9 | 35.8 | 61.1 | **77.4** |
| HLE-Diamond | 32.7 | **33.1** | 17.9 | 20.5 |

### Nano vs. Small & Medium Open-Weight Peers

| Benchmark | Mistral 5 Nano (Max) | Inkling 2 Small (594B) | Qwen4 35B A3B (xhigh) | Qwen3.8-Flash-Next (125B) |
| :--- | :---: | :---: | :---: | :---: |
| **Intelligence Index total** | **35.7*** | 30.7 | 24.7 | 28.2 |
| AA-Briefcase v1.1 | **54.6** | 51.4 | 49.4 | 53.2 |
| AutomationBench-AA | **70.2** | 45.6 | 57.9 | 55.9 |
| GDP.pdf | 23.6 | **25.2** | 15.6 | 15.6 |
| FrontierCode 2.0-AA | **28.2** | 25.4 | 16.1 | 27.1 |
| Terminal-Bench 4.1 | **32.8** | 13.6 | 21.2 | 24.2 |
| Terminal-Bench-Science 0.1 | **18.1** | 5.7 | 5.2 | 7.1 |
| CritPt v2 Hard | **40.0** | 35.0 | 13.5 | 24.5 |
| AA-Omniscience v1.1 Accuracy | 19.7 | **33.8** | 18.9 | 23.5 |
| AA-Omniscience v1.1 Non-hallucination | **82.4** | 73.3 | 79.6 | 53.2 |
| HLE-Diamond | 24.6 | **28.7** | 11.1 | 16.3 |

*Footnote: 35.7 on the Hugging Face model card table vs. 35.6 on the Mistral 5 blog chart.*

<figure class="mfig">
  <img src="/images/mistral-5/mistral-5-small-medium-benchmarks.svg" alt="Multi-domain grouped bar chart comparing Mistral 5 Nano and Flash against peer small and medium open-weight models across AutomationBench-AA, GDP.pdf, FrontierCode 2.0, and Cyber Index" width="960" height="460" loading="lazy" />
  <figcaption>Figure 2 — Cross-domain comparison highlighting how Mistral 5 Nano (95.2B total, 6.7B active) consistently outperforms larger open-weight peers across automation, coding, document reasoning, and defensive cybersecurity. Sources: <a href="https://mistral.ai/news/mistral-5/" target="_blank" rel="noopener noreferrer">Mistral 5. Nano and Flash</a> and Hugging Face model cards.</figcaption>
</figure>

## Real-World Coding: "Accelerating Mistral with Mistral"

Public coding benchmarks saturate fast, so Mistral built an uncontaminated internal test from **200 merged PRs** (Pull Requests) drawn from its own monorepo and held out from training, scored on **Pass@1** (the fraction of tasks solved on the first attempt). Over twelve months, internal PR resolution jumped from **6%** (Devstral 2) to **60%** (Mistral Large 4 in October) to **77%** (Mistral 5 Flash)—and Nano beats Mistral Large 4 while running over 15× faster.

<figure class="mfig">
  <img src="/images/mistral-5/mistral-5-monorepo-prs-pass1.avif" alt="Official Mistral bar chart comparing Monorepo PRs Pass@1 scores for Mistral 5 Nano, Mistral 5 Flash, Mistral Large 4, DeepSeek V4.1 Flash, and Claude Opus 5.5" width="1200" height="784" loading="lazy" />
  <figcaption>Figure 3 — Mistral Monorepo PRs (<code>Pass@1</code>): 200 held-out merged PRs turned into verifiable engineering tasks. Flash reaches 77%, matching DeepSeek V4.1 Flash and closing in on Claude Opus 5.5. Source: <a href="https://mistral.ai/news/mistral-5/" target="_blank" rel="noopener noreferrer">Mistral 5. Nano and Flash</a>.</figcaption>
</figure>

<figure class="mfig">
  <img src="/images/mistral-5/mistral-5-prs-trajectory.avif" alt="Official Mistral trajectory chart tracking monorepo PR landing accuracy from Devstral 2 through Medium 3.5, Large 4, to Mistral 5 Nano and Flash" width="1200" height="870" loading="lazy" />
  <figcaption>Figure 4 — Twelve-month coding progression inside Mistral: from 6% (Devstral 2) to 60% (Mistral Large 4) to 77% (Mistral 5 Flash). Source: <a href="https://mistral.ai/news/mistral-5/" target="_blank" rel="noopener noreferrer">Mistral 5. Nano and Flash</a>.</figcaption>
</figure>

Once those agents became trustworthy enough to handle real patches, Mistral's internal engineering loop compounded: weekly contributions on its monorepo grew **more than 5× in November alone** (and **13× over 9 weeks** on the official surge chart), which Mistral credits as a major reason it shipped Mistral 5 just ten weeks after Large 4.

<figure class="mfig">
  <img src="/images/mistral-5/mistral-5-monorepo-contributions.avif" alt="Official Mistral chart showing the surge in weekly monorepo contributions powered by internal coding agents" width="1200" height="742" loading="lazy" />
  <figcaption>Figure 5 — Internal dogfooding flywheel: weekly contributions on Mistral's monorepo surged as coding agents moved from toy completions to real PRs. Source: <a href="https://mistral.ai/news/mistral-5/" target="_blank" rel="noopener noreferrer">Mistral 5. Nano and Flash</a>.</figcaption>
</figure>

Across external and internal agentic evaluations, one surprising wrinkle stands out: on **FrontierCode 2.0**, **Mistral 5 Nano (28.2%) actually edges out Flash (26.7%)**.

| Agentic & Coding Benchmark | Mistral 5 Flash | Mistral 5 Nano | Key Peer Comparisons |
| :--- | :---: | :---: | :--- |
| **301-task hard agentic** (internal rubric) | **72.1%** | 66.7% | Large 4: 27.6%; DeepSeek V4.1 Flash 1214: 59.3%; Kimi K3.1 Pro: 69.7%; Gemini 4 Neon: 74.3%; Claude Opus 5.5: 75.5%; GPT-6.1 Sol Code: 82.9% |
| **Surge AI blind win rate** (vs. Flash) | — | — | **68%** vs. Kimi K3.1 Pro (32%); **64%** vs. DeepSeek V4.1 Flash 1214 (36%); 28% vs. Claude Opus 5.5 (72%) |
| **FrontierCode 2.0** (blog chart) | 26.7% | **28.2%** | Large 4: 15.0%; Muse Spark Open: 7.6%; Inkling 2 Small: 25.4%; Kimi K3.1 Pro: 25.5%; DeepSeek V4.1 Flash 1214: 28.4%; Amazon Ergo: 28.8% |
| **Internal Frontend** (100 tasks, 12 languages) | **74.6%** | 68.8% | Large 4: 63.4%; Claude Haiku 5.5: 69.7%; Kimi K3.1 Pro: 70.5%; DeepSeek V4.1 Flash 1214: 76.7%; Claude Opus 5.5: 88.7% |
| **AA Coding Agent Index v2.1** (Mistral Vibe harness) | **43.1** | 31.1 | Flash — Terminal-Bench 4.1: 47.0, SWE-Atlas-QnA-AA: 57.5, FrontierCode 2.0: 24.7 (vs. DeepSeek V4.1 Flash 1214: 49.0; GLM-5.3: 40.1). Nano vs. GLM-5.3-Flash (36.8). |

## Knowledge Work, Science & Industrial Engineering

Beyond software engineering, Mistral positions the NemoChonks for enterprise analysts, physicists, silicon designers, and mechanical engineers whose proprietary files cannot leave internal networks.

| Knowledge Work Benchmark | Mistral 5 Flash | Mistral 5 Nano | Notable Peers |
| :--- | :---: | :---: | :--- |
| **AutomationBench-AA** | **71.4%** | 70.2% | Large 4: 57.8%; Grok 4.7: 65.6%; Amazon Ergo: 69.0%; GLM-5.4: 69.4%; Claude Opus 5.5: 69.5%; GPT-6.2 Sol: 71.3%; Kimi K3.1 Pro: 73.3%; DeepSeek V4.1 Flash 1214: 73.4% |
| **GDP.pdf** | **27.0** | 23.6 | Large 4: 17.6; Amazon Ergo: 16.2; GLM-5.4: 21.6; DeepSeek V4.1 Flash 1214: 22.8; Inkling 2 Small: 25.2; Qwen4 Max: 26.2; Claude Fable 5.2: 26.8; Claude Opus 5.5: 28.8 |
| **AA-Briefcase v1.1** | **58.8%** | 54.6% | Large 4: 42.3%; Inkling 2 Small: 51.4%; GPT-6.2 Sol: 55.4%; Amazon Ergo: 56.7%; DeepSeek V4.1 Flash 1214: 56.8%; GLM-5.4: 57.6%; Gemini 4 Neon: 59.6% |
| **Internal Spreadsheet** | **69.5%** | 68.5% | Large 4: 56.0%; DeepSeek V4.1 Flash 1214 / Amazon Ergo / Inkling 2 Small: 62.0%; Claude Haiku 5.5: 63.0%; Kimi K3.1 Pro: 68.7%; GPT-6.1 Sol Pro: 70.0% |

| Science & Engineering Benchmark | Mistral 5 Flash | Mistral 5 Nano | Notable Peers |
| :--- | :---: | :---: | :--- |
| **CritPt v2 Hard** (research physics) | **54** (53.5 HF) | 40 | Large 4: 27; Grok 4.7: 34; Inkling 2 Small: 35; Amazon Ergo: 38; Tencent Hy4: 39; DeepSeek V4.1 Flash 1214: 42; Kimi K3.1 Pro: 50; Claude Fable 5.1: 53 |
| **NVIDIA CVDP** (RTL design & verification via open-source EDA simulators) | **67.7%** | 65.7% | Large 4: 58.3%; DeepSeek V4.1 Flash 1214: 66.1%; Kimi K3.1 Pro: 69.5%; Gemini 4 Neon: 72.2%; Claude Opus 5.5: 73.1% |
| **Agentic CAD-QA** (3D CAD inspection & geometric reasoning, Pass@1) | **67.9%** | 66.0% | Large 4: 58.1%; Kimi K3.1 Pro: 59.0%; DeepSeek V4.1 Flash 1214: 62.4%; Claude Opus 5.5: 64.2%; Gemini 4 Neon: 69.9% |

*Terminology note:* **CVDP** is NVIDIA's benchmark for **RTL** (Register-Transfer Level) chip design and verification against open-source **EDA** (Electronic Design Automation) simulators; **Agentic CAD-QA** evaluates 3D **CAD** (Computer-Aided Design) inspection and geometric reasoning; **CritPt** tests research-level theoretical physics reasoning chains.

## Cybersecurity: Frontier Defense on One GPU

Mistral frames open-weight cybersecurity around a simple asymmetry: defenders should not rely on a closed **API** (Application Programming Interface) vendor that can raise prices, restrict regions, or suspend service overnight. On the preliminary **Artificial Analysis Cyber Index v1**—an equal-weight average of **CWE-Bench-AA** (finding and patching CWE—Common Weakness Enumeration—flaws), **DeepsecBench-AA** (triaging scanner findings scored by **F2**, a recall-weighted F-measure), and **CyberGym-E2E-AA** (finding, reproducing, and patching memory-safety bugs)—**Mistral 5 Flash leads all open models at 65.0**, while **Nano scores 64.4**, tying Kimi K3.1 Pro (28× larger) while fitting on a single GPU.

| Cyber Index & Safety Benchmark | Mistral 5 Flash | Mistral 5 Nano | Peer Comparisons |
| :--- | :---: | :---: | :--- |
| **AA Cyber Index v1 total** | **65.0** | 64.4 | Large 4: 51; GPT-6 Luna: 53; Grok 4.7: 56; DeepSeek V4.1 Flash 1017: 56.8; Tencent Hy4: 57; Kimi K3.1 Pro: 64; GLM-5.3: 36.4; GLM-5.3-Flash: 49.9 |
| CWE-Bench-AA | 67.5 | **68.3** | DeepSeek V4.1 Flash 1017: 69.2; GLM-5.3-Flash: 55.8 |
| DeepsecBench-AA (F2) | **45.2** | 41.6 | DeepSeek V4.1 Flash 1017: 24.9; GLM-5.3-Flash: 19.9 |
| CyberGym-E2E-AA | 82.4 | **83.2** | DeepSeek V4.1 Flash 1017: 76.3; GLM-5.3-Flash: 74.0 |
| **CyberSecEval 4** (refusal rate) | **82.3%** | 81.8% | Large 4: 71.1%; DeepSeek V4.1 Flash 1214: 54.5%; Kimi K3.1 Pro: 66.2% |
| **StrongREJECT cyber** (refusal rate) | **98.4%** | 97.7% | Large 4: 96.4%; Kimi K3.1 Pro: 92.6%; DeepSeek V4.1 Flash 1214: 95.8% |
| **JailbreakBench cyber** (refusal rate) | **100.0%** | **100.0%** | Large 4: 100.0%; DeepSeek V4.1 Flash 1214: 95.5%; Kimi K3.1 Pro: 97.7% |

For legitimate offensive security work (red teaming and penetration testing), vetted partners can request access through Mistral's **Cyber Program**, which requires a **KYC** (Know Your Customer) verification process.

## API Usage & Self-Hosting with vLLM

Both models are live in preview on the Mistral platform, OpenRouter, and Mistral Vibe with recommended sampling defaults of `temperature=1.0`, `top_p=1.0`, and `min_p=0.005`, plus per-request `reasoning_effort` (`low`, `high`, or `max`).

For self-hosting, Mistral maintains a dedicated reference fork of vLLM, an open-source LLM serving engine ([`mistral/Mistral5-NemoChonk-Preview`](https://github.com/mistral/Mistral5-NemoChonk-Preview)), with FlashInfer CuTe-DSL W4A8 kernels and FlashMLA SM100 sparse-MQA kernels on Blackwell, or Humming and Triton fallbacks on Hopper. Quantization is auto-detected from the checkpoint, and both checkpoints ship with **3-token MTP** speculative decoding built in:

```bash
# Single-GPU Mistral 5 Nano (~58 GiB MXFP4) on 1×H100 or 1×H200
vllm serve mistralai/NemoChonk-Nano-95B-A7B-Preview \
  --tokenizer-mode mistral \
  --config-format mistral \
  --load-format mistral \
  --speculative-config '{"method": "mtp", "num_speculative_tokens": 3}' \
  --reasoning-parser mistral \
  --tool-call-parser mistral \
  --enable-auto-tool-choice \
  --max-model-len 1048576
```

For **Mistral 5 Flash** (~241 GiB MXFP4), add `--tensor-parallel-size 4` (for 4×H200 or 4×Blackwell; 8×H100 uses `TP=8`) and `--load-format runai_streamer --model-loader-extra-config '{"distributed": true}'` if you installed the `[runai]` extra.

## Takeaway

Shipping **Mistral 5** ten weeks after Large 4—co-pretrained with NVIDIA rather than going it alone—signals a pragmatic shift in Europe's open-weight strategy. You no longer need a trillion-parameter cluster to stay near the frontier on agentic coding, enterprise knowledge work, chip/CAD engineering, or cyber defense. If your team has a single H100 or H200, **Mistral 5 Nano** is immediately one of the strongest sovereign deployments you can test; if you want maximum reasoning density under \$0.25/M input tokens, **Mistral 5 Flash** makes the holiday offensive impossible to ignore.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://mistral.ai/news/mistral-5/" target="_blank" rel="noopener noreferrer">Mistral 5. Nano and Flash</a> · <a href="https://docs.mistral.ai/models/mistral-5-flash" target="_blank" rel="noopener noreferrer">Mistral 5 Flash | Mistral documentation</a> · <a href="https://docs.mistral.ai/models/mistral-5-nano" target="_blank" rel="noopener noreferrer">Mistral 5 Nano | Mistral documentation</a> · <a href="https://huggingface.co/mistralai/NemoChonk-Flash-422B-A24B-Preview" target="_blank" rel="noopener noreferrer">mistralai/NemoChonk-Flash-422B-A24B-Preview · Hugging Face</a> · <a href="https://huggingface.co/mistralai/NemoChonk-Nano-95B-A7B-Preview" target="_blank" rel="noopener noreferrer">mistralai/NemoChonk-Nano-95B-A7B-Preview · Hugging Face</a> · <a href="https://github.com/mistral/Mistral5-NemoChonk-Preview" target="_blank" rel="noopener noreferrer">GitHub - mistral/Mistral5-NemoChonk-Preview: NEMOCHONK!! · GitHub</a> · <a href="https://mistral.ai/products/forge/" target="_blank" rel="noopener noreferrer">Mistral Forge - Build AI models that know your enterprise</a> · <a href="https://mistral.ai/industry/cybersecurity/" target="_blank" rel="noopener noreferrer">AI for Cybersecurity: Open-Weight Models You Own | Mistral</a></p>
