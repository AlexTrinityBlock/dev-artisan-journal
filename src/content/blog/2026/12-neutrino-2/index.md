---
title: "Neutrino-2: Frontier 26B Reasoning in 4.8 GB, 102 tok/s on MacBook Air, and 131K Context via Fermion-KV"
description: "An engineering deep dive into Fermion Research's Neutrino-2: a 26.4B looped reasoning model compressed 10.87x to 4.80 GB with 98.82% accuracy retention across 9 benchmarks, 102.1 tok/s speculative decode on a fanless M5 Air, 2,073 tok/s on one H100, and full 131K context in 6.3 GB RAM."
pubDate: 2026-12-27T06:00:00+01:00
category: "AI"
tags: ["Quantization", "Local LLM", "Reasoning", "Speculative Decoding", "KV Cache", "Edge AI"]
keywords: ["Neutrino-2", "Fermion Research", "sub-2-bit quantization", "Inkling-2-Mini", "looped reasoning model", "Fermion-KV", "Fermion Collider", "speculative decoding draft head", "intelligence density pts/GB", "local LLM Apple M5 MacBook Air", "Metal 4 LLM inference", "H100 2073 tok/s", "131K context 6.3 GB RAM", "open-weight reasoning model 2026"]
featured: false
author: "Alex.Hsiao"
readTime: "13 min read"
cardImage: ./cover.webp
cardImageAlt: "Editorial cover for Neutrino-2 by Fermion Research showing a 26.4B reasoning model compressed to 4.8 GB"
---

# Neutrino-2: Frontier 26B Reasoning in 4.8 GB, 102 tok/s on MacBook Air, and 131K Context via Fermion-KV

For the past three years, running a serious reasoning model locally meant accepting an uncomfortable trade-off: either download a 20–120 GB checkpoint that pushes a laptop straight into swap, or compress it below 2 bits per weight and watch math proofs collapse into endless repetition loops. On December 27, 2026, **Fermion Research** shipped **Neutrino-2**, a release designed to break that trade-off simultaneously across accuracy, speed, and context length. Built on **Thinking Machines Lab**'s **Inkling-2-Mini** (26.4B parameters, Apache-2.0), Neutrino-2 packs a frontier-class looped reasoning model into **4.80 GB** on servers (**4.84 GB** on Apple silicon Macs) — **10.87× smaller** than 16-bit weights and **4.07× smaller** than the 19.53 GB official release — while retaining **98.82%** of the official release's accuracy across a nine-benchmark, 11,689-prompt suite, with **zero repetition loops**.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCE</span> <a href="https://www.fermionresearch.com/research/neutrino-2/" target="_blank" rel="noopener noreferrer">Neutrino-2: Frontier 26B Reasoning in 4.8 GB</a> — Fermion Research release post (<a href="https://www.fermionresearch.com/research/neutrino-2.md" target="_blank" rel="noopener noreferrer">Markdown mirror</a> · <a href="https://huggingface.co/FermionResearch/Neutrino-2" target="_blank" rel="noopener noreferrer">Hugging Face weights</a> · <a href="https://huggingface.co/thinkingmachines/Inkling-2-Mini" target="_blank" rel="noopener noreferrer">Inkling-2-Mini base model</a>).</p>

<figure class="mfig">
  <img src="/images/neutrino-2/fermion-logo.svg" alt="Fermion Research official wordmark logo" width="220" height="44" style="max-width:220px;height:auto;margin:0 auto;display:block;" loading="lazy" />
  <figcaption>Fermion Research — developer of Neutrino-2, Fermion-KV, and the Apache-2.0 Collider agent runtime. Source: <a href="https://www.fermionresearch.com/research/neutrino-2/" target="_blank" rel="noopener noreferrer">fermionresearch.com</a>.</figcaption>
</figure>

---

## 1. Release Snapshot: Compressing a Looped Reasoning Model

**Inkling-2-Mini** is a **looped reasoning model** (a recurrent/iterative transformer architecture that reuses shared parameter layers across multiple reasoning passes rather than simply stacking unique layers). Because the same weights are applied repeatedly during chain-of-thought generation, quantization error does not stay localized — it compounds across every loop iteration. That is why naive **sub-2-bit quantization** (storing model weights in fewer than 2 bits per parameter on average) routinely degrades looped reasoners and triggers degenerate repetition loops.

Neutrino-2 ships alongside a custom **131 MB draft head** (just **2.7%** of the model size) for **speculative decoding** (a technique where a tiny fast draft network predicts multiple candidate tokens ahead and the main model verifies them in a single parallel pass). Trained on **>165M self-generated tokens**, this draft head lets the runtime verify up to **M=16** tokens in parallel per step.

| Attribute | Neutrino-2 | Comparison Baseline |
| :--- | :--- | :--- |
| **Base model** | Inkling-2-Mini (Thinking Machines Lab, Apache-2.0) | 26.4B-parameter looped reasoning model |
| **Server weight size** | **4.80 GB** (`4,795,427,584 B`) | **10.87× smaller** than 16-bit (`52.14 GB`) |
| **Mac weight size** | **4.84 GB** (`4,841,920,896 B`) | **4.07× smaller** than official release (`19.53 GB`) |
| **Speculative draft head** | **131 MB** (`2.7%` of model size) | Trained on **>165M** self-generated tokens; verifies up to **M=16** tokens |
| **Avg-9 benchmark score** | **86.97%** (`11,689` prompts, `B=30,000` thinking budget) | **98.82%** of official release (`88.01%`) |
| **Repetition loops** | **0 / 11,689** prompts | Built-in **thinking-loop circuit breaker** in runtime |
| **Intelligence density** | **16.8 pts/GB** | Avg of MMLU-Pro & GPQA-Diamond divided by size in GB |
| **Edge decode (M5 Air 16 GB)** | **102.1 tok/s** sustained structured (`80.5` math, `150` peak) | `44.4 tok/s` no draft; `17.3 tok/s` **ARM64 NEON** CPU-only |
| **Datacenter decode (1× H100 80 GB)** | **2,073 tok/s** batched (`B=288`, `78 GiB`) | Native CUDA kernels (**SM75–SM120**) |
| **Full 131K context RAM** | **6.3 GB** (Compact) / **6.5 GB** (Balanced) | Standard FP16 KV needs `9.9 GB`; rivals OOM past `12.7 GB` Metal cap |

---

## 2. Nine-Benchmark Accuracy: 98.82% Retained at 4.8 GB

Fermion evaluated Neutrino-2 and the 19.53 GB official release on an identical nine-benchmark battery totaling **11,689 prompts**, with a **B=30,000 thinking budget** (maximum reasoning tokens allowed before emitting the final answer) and sandboxed code execution for coding benchmarks. The official 16-bit **Qwen4-35B-A3B** (113.6 GB total: 35B **MoE** [Mixture-of-Experts] backbone, 20B n-gram embeddings, and 2B **MTP** [Multi-Token Prediction] module — **24× larger** than Neutrino-2) was run on the exact same harness for an apples-to-apples comparison.

| Benchmark (Prompts) | Neutrino-2 (4.8 GB) | Official Release (19.53 GB) | Retained | Qwen4-35B-A3B (113.6 GB) |
| :--- | :---: | :---: | :---: | :---: |
| **MATH-500** (`500`) | **98.40%** | 98.40% | 100.00% | 97.6% |
| **GSM8K** (`1,319`) | **96.36%** | 96.44% | 99.92% | 96.5% |
| **HumanEval+** (`164`) | **93.29%** | 92.68% | 100.66% | 90.9% |
| **MGSM** (`2,750`, 11 langs) | **89.78%** | 89.38% | 100.45% | 90.3% |
| **IFEval strict** (`541`; loose `92.05%`) | **89.65%** | 92.98% | 96.42% | 80.0% |
| **MMLU-Pro** (`2,000`) | **82.20%** | 84.05% | 97.80% | 85.6% |
| **GPQA-Diamond** (`396`) | **78.79%** | 85.61% | 92.03% | 87.1% |
| **BFCL** single-turn FC (`3,641`) | **78.06%** | 76.13% | 102.54% | 79.0% |
| **MBPP+** (`378`) | **76.19%** | 76.46% | 99.65% | 70.6% |
| **Average (9 benchmarks)** | **86.97%** | **88.01%** | **98.82%** | **86.4%** |

Four takeaways stand out from the table:

- **Zero loss on math and code:** **MATH-500** (competition math) is tied at **98.40%**, **GSM8K** (grade-school math) retains **99.92%**, **MBPP+** (Python programming tasks) retains **99.65%**, and **HumanEval+** (Python function synthesis with extended tests) slightly edges the official release (**93.29%** vs. `92.68%`).
- **Tool use improves:** On **BFCL** (Berkeley Function Calling Leaderboard, single-turn function calling), Neutrino-2 reaches **78.06%** — **+1.93 percentage points** (`102.54%` retention) above the 19.53 GB release.
- **Multilingual reasoning holds steady:** Across the 11 languages of **MGSM** (Multilingual Grade School Math), Neutrino-2 scores **89.78%** (`100.45%` retained).
- **Where quantization still hurts:** The largest drop occurs on **GPQA-Diamond** (graduate-level PhD science questions: **−6.82 pp**, `92.03%` retained), followed by **IFEval prompt-strict** (strict constraint-following evaluation: **−3.33 pp**, though prompt-loose holds at **92.05%**). Deep factual recall and brittle formatting constraints remain the first casualties of extreme compression.

<figure class="mfig">
  <img src="/images/neutrino-2/fig01-accuracy-retention.svg" alt="Chart comparing Neutrino-2 nine-benchmark accuracy retention against the official release and Qwen4-35B-A3B" loading="lazy" />
  <figcaption>Figure 1 — Nine-benchmark accuracy retention for 4.8 GB Neutrino-2 versus the 19.53 GB official release and 113.6 GB Qwen4-35B-A3B across 11,689 prompts (B=30,000 thinking budget). Data source: <a href="https://www.fermionresearch.com/research/neutrino-2/" target="_blank" rel="noopener noreferrer">Fermion Research</a>.</figcaption>
</figure>

### Sub-2-Bit Accuracy Retention Comparison

Across competing sub-2-bit releases, **Neutrino-2 ranks first in base-model retention**. Note which rows were measured on the identical Avg-9 suite versus each vendor's own published suite:

| Model | Size | Base Retention | Evaluation Basis |
| :--- | :---: | :---: | :--- |
| **Neutrino-2** | **4.8 GB** | **98.8%** | Identical Avg-9 suite (`11,689` prompts) |
| **Majorana-1** | 5.6 GB | 98.3% | Identical Avg-9 suite (`86.49%` avg) |
| **Bonsai 2.5 27B** | 6.0 GB | 97.4% | Vendor-reported (16-benchmark suite) |
| **Majorana-1S** | 4.9 GB | 96.9% | Vendor-reported |
| **LookAtMyQuant v4** | 4.7 GB | 93.6% | Identical Avg-9 suite (`82.37%` avg) |
| **Loyal Pack-of-Pups** | 11.6 GB\* | 92.0% | Vendor-reported |
| **Loyal-Puli 30B** | 7.0 GB | 85.0% | Vendor-reported |

*\*Note: See Section 7 for a minor source discrepancy regarding Loyal Pack-of-Pups' reported size (`11.6 GB` vs. `16.1 GB`).*

---

## 3. Intelligence Density & Punching Above Weight Class

To compare efficiency across orders of magnitude in model size, Fermion tracks **intelligence density** in **pts/GB** — defined as the average of **MMLU-Pro** (hard multitask academic reasoning) and **GPQA-Diamond** (graduate-level science) divided by model footprint in gigabytes.

| Model | Size | MMLU-Pro | GPQA-Diamond | Avg | Density (pts/GB) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Neutrino-2** | **4.8 GB** | **82.2%** | **78.8%** | **80.5%** | **16.8** |
| **LookAtMyQuant v4** | 4.7 GB | 79.2% | 75.0% | 77.1% | 16.3\* |
| **Majorana-1** | 5.6 GB | 82.0% | 77.8% | 79.9% | 14.3 |
| **Gemma 4 12B QAT** | 7.0 GB | 77.2% | 78.8% | 78.0% | 11.2 |
| **Qwen3.5-4B** | 9.3 GB | 79.1% | 76.2% | 77.7% | 8.3 |
| **Official release** | 19.5 GB | 84.1% | 85.6% | 84.8% | 4.3 |
| **Nemotron-3.5 30B NVFP4** | 21.6 GB | 81.9% | 75.4% | 78.7% | 3.6 |
| **Mistral-Small-4 119B FP8** | 120.9 GB | 78.0% | 71.2% | 74.6% | 0.6 |
| **Mistral-Large-3 675B FP8\*** | 681.5 GB | 80.9% | 64.1% | 72.5% | 0.1 |

*\*`Mistral-Large-3 675B FP8` is a **non-reasoning** model; its inclusion reflects raw knowledge-vs-size comparisons rather than equivalent test-time compute. See Section 7 for the `16.3` vs. `16.4` rounding note on `LookAtMyQuant v4`.*

<figure class="mfig">
  <img src="/images/neutrino-2/fig02-intelligence-density.svg" alt="Intelligence density chart in points per gigabyte across nine open models from Neutrino-2 at 16.8 pts/GB down to Mistral-Large-3 675B at 0.1 pts/GB" loading="lazy" />
  <figcaption>Figure 2 — Intelligence density (mean of MMLU-Pro and GPQA-Diamond divided by decimal GB footprint) across nine open-weight releases. Data source: <a href="https://www.fermionresearch.com/research/neutrino-2/" target="_blank" rel="noopener noreferrer">Fermion Research</a>.</figcaption>
</figure>

### Head-to-Head Leads vs. Much Larger Open Models

At 4.8 GB, Neutrino-2 outperforms models **5× to 142×** larger on targeted benchmarks:

- **vs. Mistral-Large-3 675B FP8\* (non-reasoning, 681.5 GB):** **+14.7 pp** on GPQA-Diamond (`78.8%` vs. `64.1%`).
- **vs. Mistral-Small-4 119B FP8 (120.9 GB):** **+7.6 pp** on GPQA-Diamond (`78.8%` vs. `71.2%`).
- **vs. Qwen4-35B-A3B (113.6 GB):** **+5.3 / +5.6 pp** on MBPP+ (`76.19%` vs. `70.6%`), **+9.7 pp** on IFEval strict (`89.65%` vs. `80.0%`), and higher Avg-9 overall (`86.97%` vs. `86.4%`).
- **vs. Nemotron-3.5 30B NVFP4 (21.6 GB):** **+3.4 pp** on GPQA-Diamond (`78.8%` vs. `75.4%`).
- **vs. GLM-4.7-Flash 31B:** **+3.6 pp** lead reported on the comparative suite.
- **vs. Gemma 4 26B:** **+2.7 pp** on MATH-500.
- **vs. Nemotron-3-Puzzle 75B:** **+0.8 pp** lead.
- **vs. Liquid LFM2.5 24B Q4:** **+4.4 pp** lead.

---

## 4. Speed on Real Silicon: Fanless M5 Air & Single H100

Small weights only matter if the inference runtime avoids dequantizing them into slow FP16 intermediates on every token. Fermion ships compiled **Metal 4** (Apple's latest GPU compute API), **ARM64 NEON** (SIMD vector instructions on Apple/Arm CPUs), **CUDA SM75–SM120** (NVIDIA Turing through Blackwell), and **Vulkan** (AMD/Intel GPU) kernels directly inside `fermion-research`.

### Single-Stream Decode on a Fanless 16 GB Apple M5 MacBook Air

Measured live on the same fanless 16 GB Apple M5 MacBook Air (10-core GPU, **12.71 GB** recommended Metal working set), with every rival running on its native Metal GPU runtime (`-fa 0` real Metal, no CPU fallbacks):

| Runtime / Mode | Throughput | Notes |
| :--- | :---: | :--- |
| **Neutrino-2 Peak (single step)** | **150.0 tok/s** | Metal 4 `M=1..16` speculative verification burst |
| **Neutrino-2 Sustained (structured)** | **102.1 tok/s** | With 131 MB draft head (default structured output) |
| **Neutrino-2 + Fermion-KV @ 32K** | **98.9 tok/s** | Minimal throughput drop at 32K context |
| **Neutrino-2 Sustained (math)** | **80.5 tok/s** | Lower draft acceptance on symbolic math derivations |
| **Neutrino-2 (no draft head)** | **44.4 tok/s** | Standard decode; still **1.7×** faster than fastest 25B+ rival |
| **Neutrino-2 CPU-only (0% GPU)** | **17.3 tok/s** | **ARM64 NEON**; faster than Bonsai/Gemma/Loyal on full GPU |
| **Bonsai 2.5 27B (`PTQ1_0`, 6.0 GB)** | 16.2 tok/s | PrismML official Metal fork `prism-b12389` |
| **Loyal-Puli 30B (7.0 GB)** | 8.6 tok/s | Official MLX runner |
| **Liquid LFM2.5 24B Q4** | **OOM** | Exceeds laptop memory envelope at target context |

In a 5-prompt live M5 qualitative check (arithmetic, algebraic proof, Python code, strict JSON, stop control; `T=0.0`, 1,024 max tokens), Neutrino-2 scored **5/5 (0 loops)** — ahead of `LookAtMyQuant v4` (`4/5`), `Unsloth 26B` (`4/5`), `AtomicChat 26B` (`3/5`), `Loyal-Puli 30B` (`3/5`, 1 loop), and `Gemma 4 12B` (`2/5`).

### Datacenter Throughput: 2,073 tok/s on One H100

On a single **NVIDIA H100 80 GB**, Neutrino-2's native CUDA kernels serve **2,073 tok/s batched** at **`B=288`** inside **78 GiB** of VRAM — turning a 26.4B reasoning model into a high-density serving target where a single GPU can handle hundreds of concurrent reasoning streams.

<figure class="mfig">
  <img src="/images/neutrino-2/fig03-edge-speed-memory.svg" alt="Edge decode throughput on Apple M5 MacBook Air and full 131K context unified memory footprint with Fermion-KV" loading="lazy" />
  <figcaption>Figure 3 — Live single-stream decode speed on a fanless 16 GB Apple M5 MacBook Air alongside total unified memory required at full 131,072-token context. Data source: <a href="https://www.fermionresearch.com/research/neutrino-2/" target="_blank" rel="noopener noreferrer">Fermion Research</a>.</figcaption>
</figure>

---

## 5. Fermion-KV: Full 131K Context in 6.3 GB of RAM

Even when model weights shrink to 4.8 GB, the **KV cache** (cached attention Key/Value tensors from earlier tokens) quickly dominates memory at long contexts. On a 16 GB MacBook Air, macOS caps the recommended Metal working set around **12.71 GB**, meaning a standard FP16 KV cache pushes most 25B-class models into out-of-memory (OOM) failure well before 131,072 tokens.

**Fermion-KV** is Fermion Research's compressed KV-cache engine shipped inside `fermion-research` (currently as a compiled binary, with a standalone open technical release promised shortly after launch).

### Total Unified Memory at Full 131K Context (16 GB MacBook Air)

| Configuration / Model | KV Cache Size | Total RAM @ 131K | Status |
| :--- | :---: | :---: | :---: |
| **Neutrino-2 + Fermion-KV (Compact)** | **0.85 GB** | **6.3 GB** | Default at 131K; ~9.7 GB free |
| **Neutrino-2 + Fermion-KV (Balanced)** | **1.01 GB** | **6.5 GB** | Default at 32K & 65K |
| **Neutrino-2 + Standard FP16 KV** | 4.48 GB | 9.9 GB | Fits, less OS headroom |
| **Bonsai 2.5 27B** | — | 14.7 GB | **OOM** (>12.7 GB Metal cap) |
| **Loyal-Puli 30B / Pack** | — | 14.9 GB | **OOM** (>12.7 GB Metal cap) |
| **Liquid LFM2.5 24B Q4** | — | 16.3 GB | **OOM** (>12.7 GB Metal cap) |
| **Ministral 3 14B/24B** | — | 23.5 GB | **OOM** |
| **Official Inkling-2-Mini (19.5 GB)** | — | 24.0 GB | **OOM** |

Across long-context retrieval tests, Neutrino-2 with Fermion-KV found **6/6 needles** placed at **10%–95% context depth**.

### Quality & Speed Beyond Neutrino-2

- **KL divergence** (a statistical measure of how closely a compressed cache's output probability distribution matches the uncompressed FP16 baseline — lower is better): **0.0021 average KL** across **40 held-out 16K documents** spanning 4 models (`Qwen3-8B`, `Qwen2.5-7B-Instruct`, `Llama-3.1-8B-Instruct`, `Mistral-7B-v0.2`), beating **SealKV** on **4/4** models.
- **Apple M5 Air (65K head-to-head vs. FP16):** **1.85× faster prefill** and **1.35× faster decode**.
- **NVIDIA H100 vLLM:** **1.1×–2.2× faster** over stock BF16 across **16/16** `Qwen3-8B` configurations, and **32/32** end-to-end wins over batched FlashAttention-3 **SealKV**.

---

## 6. Quickstart: Local CLI, OpenAI Server & Collider Agent

Installing `fermion-research` from PyPI brings the runtime, compiled Metal 4 / CUDA / Vulkan / NEON kernels, Fermion-KV, and **Fermion Collider** (`collider`, a zero-dependency **Apache-2.0** local agent interface supporting tool calling and **MCP** — Model Context Protocol):

```bash
pip install -U fermion-research
fermion doctor                             # verify GPU backend, Metal 4 / CUDA / Vulkan
fermion chat neutrino-2                    # interactive local reasoning in terminal
fermion serve neutrino-2 --kv auto         # OpenAI-compatible API on :8000 (auto|compact|fp16)
fermion studio neutrino-2                  # local browser Studio UI with 131K context
collider                                   # launch the Apache-2.0 local agent interface
```

Use `--effort high` for deeper thinking budgets, or point any OpenAI SDK client directly at `http://127.0.0.1:8000/v1`:

```python
from openai import OpenAI

client = OpenAI(
    base_url="http://127.0.0.1:8000/v1",
    api_key="fermion-local",
)
resp = client.chat.completions.create(
    model="neutrino-2",
    messages=[{"role": "user", "content": "Prove infinitely many primes are 4k+3."}],
)
print(resp.choices[0].message.content)
```

---

## 7. Limitations, License & Source Discrepancies

An objective engineering evaluation requires flagging what this release does *not* yet clarify or solve:

- **Quantization algorithm undisclosed:** The release post reports strong empirical fidelity and zero loops, but **does not disclose the exact quantization algorithm or publish a companion technical paper** detailing bit allocation, calibration data, or recovery training.
- **Licensing split:** Model weights ship under **Fermion Community License 1.1** — free for research, education, personal use, and organizations with **under US\$1M annual revenue AND under US\$1M funding** (register once); larger companies require a commercial license. By contrast, **Collider CLI** is **Apache-2.0**. **Fermion-KV** currently ships as a **compiled binary** inside `fermion-research` pending its standalone open release.
- **Accuracy drop pockets:** Compression is not literally lossless everywhere — **GPQA-Diamond** drops **−6.82 pp** (`85.61%` → `78.79%`) and **IFEval prompt-strict** drops **−3.33 pp** (`92.98%` → `89.65%`). Workloads dominated by dense graduate-level science recall or ultra-brittle formatting rules should benchmark directly.
- **Hardware specificity of `102.1 tok/s`:** That headline number reflects **sustained structured output on a 16 GB Apple M5 Air with the 131 MB draft head**. Math reasoning averages **80.5 tok/s** (lower speculative acceptance); without the draft head, decode is **44.4 tok/s**; older **M1/M2** chips are not yet saturated by the current Metal 4 kernel tuning.
- **Minor source discrepancies across published materials:**
  1. `LookAtMyQuant v4` intelligence density appears as **16.3 pts/GB** in the density table (`77.1 / 4.7 = 16.40`, rounding/decimal-size difference vs. **16.4** cited elsewhere).
  2. `Loyal Pack-of-Pups` appears as **11.6 GB** in the retention table vs. **16.1 GB** in secondary references.
  3. `Qwen4-35B-A3B` **MBPP+** margin appears as **+5.3 pp** in summary callouts vs. **+5.6 pp** in the head-to-head prose (`76.19% − 70.6% = +5.59 pp`).
- **Non-reasoning comparison footnote:** `Mistral-Large-3 675B FP8` (`*`) is a **non-reasoning** model; Neutrino-2's +14.7 pp lead on GPQA-Diamond compares a looped test-time-compute reasoner against a single-pass model.

---

## 8. Glossary & Terminology Reference

| Term | Meaning |
| :--- | :--- |
| **Looped reasoning model** | A transformer architecture that iteratively reuses shared layers across multiple passes to perform multi-step reasoning within compact weights. |
| **Sub-2-bit quantization** | Compressing neural network weights to fewer than 2 bits per parameter on average (e.g., 4.80 GB for 26.4B parameters ≈ 1.45 bits/param including overhead). |
| **Intelligence density (pts/GB)** | Efficiency metric defined by Fermion as `(MMLU-Pro + GPQA-Diamond) / 2 ÷ model size (GB)`. |
| **Speculative decoding / Draft head** | A tiny auxiliary network (`131 MB`) that proposes up to `M=16` candidate tokens so the main model verifies them in parallel, accelerating decode with mathematically equivalent sampling. |
| **KV cache / Fermion-KV** | Stored Key and Value attention tensors for past tokens in context; Fermion-KV compresses this cache so 131K tokens fit in `0.85–1.01 GB`. |
| **KL divergence** | Kullback–Leibler divergence measuring probability-distribution drift between compressed KV outputs and the uncompressed FP16 baseline (lower is better). |
| **Metal 4 / ARM64 NEON / CUDA SM75–SM120 / Vulkan** | Hardware compute backends bundled in `fermion-research` for Apple GPUs (Metal 4), Arm CPUs (NEON SIMD), NVIDIA GPUs Turing–Blackwell (SM75–SM120), and AMD/Intel GPUs (Vulkan). |
| **MCP** | Model Context Protocol — open standard allowing local agents like Collider to call external tools and data sources cleanly. |
| **MMLU-Pro / GPQA-Diamond** | Hard multitask academic reasoning (`2,000` prompts) and graduate-level PhD science QA (`396` prompts) benchmarks. |
| **MATH-500 / GSM8K / MGSM** | Competition math (`500`), grade-school math (`1,319`), and 11-language multilingual math (`2,750`) benchmarks. |
| **HumanEval+ / MBPP+** | Sandboxed Python code-generation benchmarks (`164` and `378` problems) with expanded edge-case test suites. |
| **IFEval (prompt-strict / loose)** | Instruction-following evaluation (`541` prompts) checking verifiable formatting constraints strictly or with minor tolerance. |
| **FP16 / BF16 / FP8 / NVFP4** | Floating-point weight/cache precision formats: 16-bit IEEE (`FP16`), 16-bit Brain Float (`BF16`), 8-bit (`FP8`), and NVIDIA's 4-bit format (`NVFP4`). |
| **QAT / PTQ1_0** | Quantization-Aware Training (`QAT`, trained to tolerate low precision) vs. 1-bit Post-Training Quantization (`PTQ1_0`, compressed after training). |
| **MoE / MTP** | Mixture-of-Experts (`MoE`, routing tokens to sparse sub-networks) and Multi-Token Prediction (`MTP`, auxiliary heads predicting extra tokens ahead). |
| **OOM** | Out-of-Memory failure when model weights plus KV cache exceed available GPU VRAM or macOS unified memory limits (`12.71 GB` Metal cap on 16 GB Air). |
| **MLX / vLLM / FlashAttention-3** | Apple's MLX array framework for Apple silicon, the vLLM high-throughput GPU serving engine, and the FlashAttention-3 IO-aware attention kernel. |
| **Prefill / Decode** | The two LLM inference phases: `prefill` processes the input prompt in parallel; `decode` generates output tokens autoregressively one step at a time. |
| **tok/s / pp / GiB vs. GB** | Tokens per second (`tok/s`), percentage points (`pp`, absolute difference between percentages), binary gibibytes (`GiB`, 2³⁰ B) vs. decimal gigabytes (`GB`, 10⁹ B). |
| **BFCL (FC)** | Berkeley Function Calling Leaderboard (`3,641` single-turn function-calling prompts) measuring tool/API call accuracy. |
| **Thinking-loop circuit breaker** | Runtime safeguard that detects and interrupts repetitive reasoning cycles before they exhaust the output token budget. |

---

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://www.fermionresearch.com/research/neutrino-2/" target="_blank" rel="noopener noreferrer">Neutrino-2: Frontier 26B Reasoning in 4.8 GB</a> · <a href="https://www.fermionresearch.com/research/neutrino-2.md" target="_blank" rel="noopener noreferrer">Markdown Mirror</a> · <a href="https://www.fermionresearch.com/models/neutrino-2/" target="_blank" rel="noopener noreferrer">Neutrino-2 Model Page</a> · <a href="https://huggingface.co/FermionResearch/Neutrino-2" target="_blank" rel="noopener noreferrer">Hugging Face Weights</a> · <a href="https://huggingface.co/FermionResearch/Neutrino-2-draft" target="_blank" rel="noopener noreferrer">Draft Head (131 MB)</a> · <a href="https://huggingface.co/thinkingmachines/Inkling-2-Mini" target="_blank" rel="noopener noreferrer">Base Model: Inkling-2-Mini</a> · <a href="https://github.com/fermionresearch/collider" target="_blank" rel="noopener noreferrer">Fermion Collider GitHub (Apache-2.0)</a> · <a href="https://www.fermionresearch.com/docs/collider/" target="_blank" rel="noopener noreferrer">Collider Docs</a> · <a href="https://pypi.org/project/fermion-research/" target="_blank" rel="noopener noreferrer">PyPI: fermion-research</a> · <a href="https://github.com/fermionresearch/llama.cpp" target="_blank" rel="noopener noreferrer">Fermion llama.cpp Fork</a> · <a href="https://www.fermionresearch.com/research/the-neutrino-engine/" target="_blank" rel="noopener noreferrer">Prior Post: The Neutrino Engine (Neutrino-1)</a>.</p>
