---
title: "Adhara2-0.3B: Inside HoiLai's From-Scratch Continual-Learning Model with Titans Fast Weights and Guarded Sleep"
description: "An engineering deep dive into hoilai-ltd/Adhara2-0.3B: a 363.37M-parameter pure-PyTorch continual-learning model trained from scratch on 2× Huawei Ascend 910A, featuring Titans fast weights, SwiGLUMicroExpert neurogenesis, Evidence Ledger gating, guarded SimPO sleep consolidation, and full benchmark audits."
pubDate: 2026-12-19T10:30:00+01:00
category: "AI"
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover for Adhara2-0.3B featuring the official HoiLai and Adhara2 visual identity alongside the continual-learning architecture overview"
tags: ["Adhara2-0.3B", "HoiLai", "Continual Learning", "Titans", "Fast Weights", "SwiGLUMicroExpert", "SimPO", "ByteBPE", "YaRN", "GQA", "From Scratch", "PyTorch", "Ascend 910A", "Apache-2.0", "Small Language Models", "Open Weights", "Neural Memory", "LLM", "Chinese LLM", "Model Benchmark", "Edge AI", "Sleep Consolidation", "Evidence Ledger", "RoPE"]
author: "Alex.Hsiao"
featured: true
readTime: "14 min read"
---

# Adhara2-0.3B: Inside HoiLai's From-Scratch Continual-Learning Model with Titans Fast Weights and Guarded Sleep

Most open-weight language models are frozen the moment pretraining stops: adapting them to a new user, domain, or corrected fact usually means bolting on external retrieval pipelines or running offline fine-tuning jobs that risk catastrophic forgetting. **Adhara2-0.3B** (Chinese codename **弧矢七**), released on **December 16, 2026** by **HoiLai (`hoilai-ltd`)** under **Apache-2.0**, takes a markedly different architectural stance summed up by its tagline: *"When Training Ends, Growth Begins."* It is a **363.37M-parameter** continual-learning research model written **from scratch in pure PyTorch**, pairing a slow Transformer backbone with Video Random Access Memory (VRAM)-resident **Titans fast weights**, dynamically birthed **`SwiGLUMicroExpert`** modules, an **Evidence Ledger** write gate, and a **guarded offline sleep consolidation** loop verified by bilingual probes.

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://huggingface.co/hoilai-ltd/Adhara2-0.3B" target="_blank" rel="noopener noreferrer">hoilai-ltd/Adhara2-0.3B (Hugging Face Model Card)</a> · <a href="https://github.com/umr-xiaomai/Adhara2" target="_blank" rel="noopener noreferrer">umr-xiaomai/Adhara2 (GitHub Repository)</a> · <a href="https://huggingface.co/hoilai-ltd" target="_blank" rel="noopener noreferrer">hoilai-ltd (Hugging Face Organization)</a> · <a href="https://www.hoilai.com/news/63" target="_blank" rel="noopener noreferrer">HoiLai Official Release Announcement (/news/63)</a> (origin intermittently returns HTTP 522 connection timeout from EdgeOne) · Sibling models: <a href="https://huggingface.co/hoilai-ltd/Adhara2-WSV-Pulsar-12B" target="_blank" rel="noopener noreferrer">Adhara2-WSV-Pulsar-12B</a> · <a href="https://huggingface.co/hoilai-ltd/Adhara2-WSV-Horizon-27B-Preview" target="_blank" rel="noopener noreferrer">Adhara2-WSV-Horizon-27B-Preview</a> · <a href="https://huggingface.co/hoilai-ltd/StarLife-V1-WSV" target="_blank" rel="noopener noreferrer">StarLife-V1-WSV</a></p>

<figure class="mfig-figure"><img src="/images/adhara2-0-3b/starlife-logo.avif" alt="Official StarLife and HoiLai brand header banner representing the Adhara2 continual-learning research initiative" width="900" height="288" loading="lazy" /><figcaption class="mfig-caption">FIG 01 // Official StarLife / HoiLai visual identity associated with the Adhara2 and WSV model family. Source: <a href="https://huggingface.co/hoilai-ltd" target="_blank" rel="noopener noreferrer">huggingface.co/hoilai-ltd</a>.</figcaption></figure>

---

## 1. Project Identity and the Pure-PyTorch AST Firewall

Adhara2-0.3B is intentionally framed as a **research preview** rather than a drop-in replacement for 7B–700B general-purpose assistants. What makes the repository (`umr-xiaomai/Adhara2`) unusually interesting for systems engineers is its strict **from-scratch provenance** (`created_from_scratch: true`). Zero pretrained weights are loaded anywhere in the pipeline, and the repository enforces a pure-PyTorch **Abstract Syntax Tree (`AST`)** firewall that explicitly forbids importing high-level Large Language Model (`LLM`) or external wrapper libraries:

| Firewall Category | Blocked Packages | Engineering Rationale |
| :--- | :--- | :--- |
| **Model & Training Frameworks** | `transformers`, `huggingface_hub`, `peft`, `trl`, `vllm` | Guarantees every attention block, Rotary Position Embedding (RoPE) scaling path, fast-weight update, and serving loop is owned in-tree with zero hidden weight loaders. |
| **External Tokenizers & NLP (Natural Language Processing)** | `tiktoken`, `sentencepiece`, `jieba` | Enforces self-contained `ByteBPE` (Byte-level Byte Pair Encoding) tokenization with deterministic UTF-8 (Unicode Transformation Format – 8-bit) byte fallback across Chinese, English, and arbitrary Unicode. |
| **External APIs (Application Programming Interfaces) & Local DBs** | `openai`, `anthropic`, `ollama`, `sqlite3` | Prevents accidental delegation to cloud inference or hidden SQLite (embedded SQL database) memory stores outside the model's explicit tensor/JSON (JavaScript Object Notation) state files. |

This discipline comes at a real ecosystem cost (for instance, there is no out-of-the-box `vLLM` high-throughput LLM serving engine or `GGUF` quantized model file export today), but it makes every benchmark, rollback mechanism, and parameter count trivially auditable.

<figure class="mfig-figure"><img src="/images/adhara2-0-3b/hf-adhara2-model-card.avif" alt="Screenshot of the official hoilai-ltd/Adhara2-0.3B Hugging Face model card detailing its Apache-2.0 license, specifications, and release notes" width="1200" height="816" loading="lazy" /><figcaption class="mfig-caption">FIG 02 // Official Hugging Face model card for hoilai-ltd/Adhara2-0.3B documenting its Apache-2.0 license, zero-pretrained-weight provenance, and checkpoint layout. Source: <a href="https://huggingface.co/hoilai-ltd/Adhara2-0.3B" target="_blank" rel="noopener noreferrer">huggingface.co/hoilai-ltd/Adhara2-0.3B</a>.</figcaption></figure>

---

## 2. Exact Architecture of `Adhara2-0.3B` (`mid` Preset)

The shipped checkpoint corresponds to the **`mid`** preset in the Adhara2 family. Internally, its checkpoint file (`soul.pt`, `format_version: 4`, saved in **Brain Floating Point 16 (`BF16`)** at roughly **768.85 MB**) separates slow structural knowledge from fast session adaptation:

- **Total live parameters:** `363,373,680` (**363.37M**)
  - **Slow backbone:** `342.40M` parameters (updated only during guarded offline sleep consolidation)
  - **Titans fast weights:** `20.97M` VRAM-resident parameters (accompanied by a separate `20.97M` **momentum buffer**)

Here is the complete architectural specification:

| Component | Exact Specification | Technical Notes |
| :--- | :--- | :--- |
| **Transformer Depth & Attention** | `20` layers (`3:1` hybrid): `15` Local-4K sliding window + `5` Global **YaRN** **GQA** | Every 4th layer uses global attention to curb quadratic **Key-Value (`KV`)** memory growth while preserving long-range recall. |
| **Hidden & FFN (Feed-Forward Network) Dimensions** | `d_model = 1024`, `ffn_hidden = 2880` (**SwiGLU**) | **SwiGLU** (Swish-Gated Linear Unit) replaces standard two-matrix Multi-Layer Perceptrons (MLPs) for better parameter efficiency per FLOP (Floating Point Operation). |
| **Attention Heads & Embeddings** | `16Q : 4KV` (**Grouped-Query Attention (`GQA`)**, `head_dim = 64`), `tie_embeddings = true` | 4:1 query-to-KV sharing shrinks KV-cache footprint by 4× versus multi-head attention; input/output embeddings share weights. |
| **Positional Encoding** | **Rotary Position Embedding (`RoPE`)**, `rope_theta = 500000.0`, `max_seq_len = 4096` | Supports long-context extension via **Yet another RoPE extensioN (`YaRN`)** and **Dynamic NTK** (Neural Tangent Kernel-aware base scaling). |
| **Tokenizer (`ByteBPE`)** | `32,768` vocabulary, zero `<UNK>` (unknown) tokens | **Byte-level Byte Pair Encoding (`ByteBPE`)** with `8` fixed special tokens (`<PAD>` padding, `<BOS>` beginning-of-sequence, `<EOS>` end-of-sequence, through `<SEP>` separator) and lossless **Chinese, Japanese, and Korean (`CJK`)** + binary fallback. |
| **Latent Conditioning** | `16D` unlabeled latent state via **Adaptive Layer Normalization (`AdaLN`)** | Modulates layer normalization scale/shift dynamically from an internal 16-dimensional state vector without hardcoded emotion labels. |
| **Titans Fast Weights** | `memory_dim = 512`, `memory_hidden = 1024`, `memory_chunk_size = 512`, `memory_max_lr = 0.25`, `norm_cap = 12.0`, `grad_clip = 1.0`, `20` banks | Test-time neural memory inspired by **Titans** fast-weight architectures: updates occur online inside bounded norm/gradient envelopes. |
| **KV-Cache Memory (`BF16`)** | `0.68 GB @ 128K` · `5.06 GB @ 1M` · `10.06 GB @ 2M` | Hybrid `3:1` sliding-window + `16:4` GQA keeps theoretical KV-cache growth sub-linear compared to dense full attention. |
| **Inference Footprint** | `~1.1–1.4 GB` VRAM (**BF16**) or CPU (**FP32**) | Fits comfortably on modest consumer Graphics Processing Units (GPUs), edge workstations, or Central Processing Unit (CPU)-only containers. |
| **Pretraining Hardware** | **`2× Huawei Ascend 910A (32 GB)`** **Neural Processing Units (`NPU`)** | Trained using **CANN 8.0** (Compute Architecture for Neural Networks) + **PyTorch 2.1** + **Huawei Collective Communication Library (`HCCL`)** **Distributed Data Parallel (`DDP`)**. |

> **Acronym quick-check on precision:** **BF16** (16-bit brain float) retains the 8-bit exponent range of **FP32** (32-bit float) for numerical stability during training, whereas **FP16** (IEEE half-precision, Institute of Electrical and Electronics Engineers) trades exponent range for extra mantissa bits and is more prone to overflow without loss scaling.

### Model Family Presets

In the Adhara2 codebase, `Adhara2-0.3B` occupies the **`mid`** tier of a scalable preset ladder ranging from tiny CI (Continuous Integration)/smoke-test configs to planned multi-billion-parameter flagships:

| Preset | Role in the Adhara2 Family | Status |
| :--- | :--- | :--- |
| **`tiny`** | Minimal smoke-test / unit-test configuration for fast local debugging | Codebase preset |
| **`mini`** | Compact experiment tier for ablation runs | Codebase preset |
| **`base`** | Entry research tier below `mid` | Codebase preset |
| **`mid`** | **`Adhara2-0.3B`** (`363.37M` live params, `20` layers, `d_model=1024`, `16Q:4KV`) | **Released (`Apache-2.0`)** |
| **`pro`** | Larger intermediate preset above `mid` | Codebase preset |
| **`1b`** | Roadmap flagship tier (first step of the `1B → 4B → 8B` scaling plan) | Roadmap |
| **`xl`** | Top-end codebase scaling preset for multi-node training (e.g., **FSDP2** / **ZeRO-3** territory) | Codebase preset |

While the released `0.3B` model trained comfortably on two Ascend 910A NPUs via **DDP**, larger presets (`1B`, `4B`, `8B`) motivate sharded training backends such as PyTorch **Fully Sharded Data Parallel 2 (`FSDP2`)** or DeepSpeed **Zero Redundancy Optimizer Stage 3 (`ZeRO-3`)** to partition optimizer states, gradients, and parameters across devices.

---

## 3. Inside the Continual-Learning Pipeline

Rather than letting every incoming user prompt mutate the backbone weights directly, Adhara2-0.3B orchestrates **six defensive layers** between an incoming turn and any permanent weight change.

<figure class="mfig-figure"><img src="/images/adhara2-0-3b/adhara2-architecture-pipeline.svg" alt="Monochrome editorial architecture diagram of the Adhara2-0.3B continual-learning pipeline showing the Write Admission Gate, Evidence Ledger, Per-User State Pool, AdharaNeuralBrain with Titans fast weights and SwiGLUMicroExperts, and Guarded Offline Sleep Consolidation" width="960" height="520" loading="lazy" /><figcaption class="mfig-caption">FIG 03 // End-to-end continual-learning pipeline of Adhara2-0.3B: separating online admission gating, tenant-isolated Titans fast weights, and zero-init SwiGLUMicroExpert neurogenesis from atomic, probe-guarded offline sleep consolidation. Source: architecture synthesized from <a href="https://github.com/umr-xiaomai/Adhara2" target="_blank" rel="noopener noreferrer">umr-xiaomai/Adhara2</a>.</figcaption></figure>

### 3.1 Write Admission Gate & Sandbox Quarantine
Every turn or event passes through a **Write Admission Gate** before touching long-term state. Inputs with **`trust_score < 0.25`** are routed into a **sandbox quarantine**, blocking low-trust noise or prompt-injection attempts from polluting either the fast weights or the evidence store.

### 3.2 Evidence Ledger (`users/*.evidence.json`)
Verified facts and preference updates are recorded in a structured **Evidence Ledger** stored per tenant at `users/*.evidence.json`. Each ledger caps at **512 entries** and **128 knowledge gaps**, supports **`strict`** and **`auto`** verification modes, applies an **`ambiguity_margin = 0.04`** threshold to detect conflicting beliefs, and tracks temporal validity via **`as_of`** timestamps.

### 3.3 Titans Live Fast Weights & Structural Neurogenesis (`SwiGLUMicroExpert`)
Online adaptation happens in two ways without disturbing the `342.40M` slow backbone:

1. **Titans Live Fast Weights (`20.97M`):** `20` chunked memory banks (`memory_chunk_size = 512`) perform bounded test-time gradient updates (`memory_max_lr = 0.25`, `norm_cap = 12.0`, `grad_clip = 1.0`) directly in VRAM.
2. **Structural Neurogenesis (`SwiGLUMicroExpert`):** When existing capacity saturates on a new domain, the model spawns a **routed `SwiGLUMicroExpert`** module with **zero-init birth** (ensuring the forward pass output immediately after birth is mathematically identical to pre-birth), **Top-2 cosine routing**, and **`train_experts_only = True`** so gradient steps refine new expert capacity instead of overwriting general capabilities.

### 3.4 Autonomous `<MEM>` / `<AI>` Routing & Dissatisfaction Detection
During inference, Adhara2-0.3B autonomously distinguishes memory operations (`<MEM>`) from assistant reasoning/generation (`<AI>`), paired with **implicit dissatisfaction detection** that flags likely user corrections or failed recalls as high-priority candidates for future preference tuning.

### 3.5 Guarded Sleep Consolidation (Atomic Rollback in `nats`)
When the server enters offline consolidation ("sleep"):

1. A **CPU snapshot** of the current model weights is saved.
2. **Experience replay** combines newly accepted evidence with historical samples.
3. **Simple Preference Optimization (`SimPO`)** — a reference-free preference objective optimizing the length-normalized reward margin between chosen and rejected responses — updates either the targeted micro-experts or backbone.
4. **`64` bilingual verification probes** evaluate both the **`slow`** backbone path and the **`live`** fast-weight path.
5. **Atomic rollback:** Loss is measured in **natural units of information (`nats`)**, the natural-log equivalent of bits. If average probe drift exceeds **`0.05 nats`**, the candidate weights are discarded and the CPU snapshot is restored atomically.

### 3.6 Multi-Tenant `PerUserMemoryPool`
To serve multiple users safely from a single GPU, **`PerUserMemoryPool`** tiers per-user state across three storage levels: **active VRAM slot ↔ host RAM Least Recently Used (`LRU`) cache ↔ disk (`users/<hash>.pt`)**. A dedicated endpoint—**`DELETE /api/users/{user_id}/memory`**—provides deterministic per-user right-to-be-forgotten erasure across memory and ledger artifacts.

---

## 4. Three-Stage Training Recipe and Verified Benchmarks

The released `Adhara2-0.3B` checkpoint was trained from scratch on a bilingual-heavy corpus totaling **`434,095,483` unique tokens** across **`670,994` samples** (`70%` Chinese / `25%` English / `5%` other languages).

| Training Stage | Steps / Volume | Key Objective & Reported Metrics |
| :--- | :--- | :--- |
| **Stage 1: Base Pretraining** | `34,000` steps (`~2.23B` tokens seen) | Next-token prediction from random initialization on `2× Ascend 910A`; best **`val_loss = 1.5316`**. |
| **Stage 2: Continual Recall** | `+13,500` steps (`~3.11B` cumulative tokens) | Mixes general corpus with **`1,686` recall episodes**; `last_recall_loss = 1.3591`, best **`val_loss = 1.5370`** at step `46550`. |
| **Stage 3: SimPO Alignment** | `459` preference pairs, **`2 epochs`** | Reference-free SimPO tuning; reward margin shifts from **`-1.0240 → +5.3744`** with **`100.0%` training win rate**. |

<figure class="mfig-figure"><img src="/images/adhara2-0-3b/adhara2-benchmarks-chart.svg" alt="Static editorial chart summarizing Adhara2-0.3B counterfactual recall accuracy from eval_recall.json, guarded SimPO stability across 5 seeds in exp4, and EXP5 1,000-turn long-horizon continual learning metrics" width="960" height="470" loading="lazy" /><figcaption class="mfig-caption">FIG 04 // Verified repository evaluations for Adhara2-0.3B. Left: counterfactual recall accuracy (36 pairs) showing history-driven recall and the harder correction category. Right: 5-seed guarded SimPO stability (exp4) and EXP5 1,000-turn continual growth results. Source: <a href="https://github.com/umr-xiaomai/Adhara2" target="_blank" rel="noopener noreferrer">umr-xiaomai/Adhara2</a>.</figcaption></figure>

### 4.1 Benchmark 1: Counterfactual Recall (`eval_recall.json`, 36 Pairs / 72 Cases)

This evaluation tests whether the model picks the right user-specific counterfactual fact across three scenarios: `direct`, `distractor`, and `correction`.

| Evaluation Condition | Overall Accuracy | Key Observation |
| :--- | :--- | :--- |
| **`baseline`** | `50.00%` | Random-chance floor on balanced 2-way counterfactual pairs without history or memory. |
| **`memory_only`** | `50.00%` (`0.0%` exact match pre-sleep) | **Critical caveat:** un-consolidated live fast weights alone do not yet beat chance pre-sleep. |
| **`history_only`** | **`79.17%`** (shown as `79.2%` in Fig. 04) | Context history drives the gain: **`direct 87.50%`**, **`distractor 87.50%`**, **`correction 62.50%`**. |
| **`both` (history + memory)** | **`79.17%`** | Matches `history_only`; note that Stage 2 **pre-SimPO** reached **`86.11%`**, showing a clear alignment-vs-recall tradeoff. |

### 4.2 Benchmark 2: 6-Stage Lifetime Diagnosis (`eval_lifetime.json`, 12 Pairs / 36 Probes)

This diagnostic tracks what happens to previously learned (`retained`) and updated (`corrected`) facts across a **standalone raw unprotected** sleep cycle (`standalone_raw_unprotected`):

| Stage | Key Metric Trajectory (`eval_lifetime.json`) | Diagnostic Reading |
| :--- | :--- | :--- |
| **1. `baseline`** | Initial state · `retained 33.33%` · `corrected 41.67%` · `loss 5.0194` | Untuned reference before online exposure and consolidation. |
| **2. `after_online_write`** | Fast-weight ingest prior to sleep | Live memory buffers absorb the new turn stream while slow weights remain frozen. |
| **3. `before_sleep`** | Pre-consolidation checkpoint | Measures online stability before any offline gradient update executes. |
| **4. `after_sleep_raw`** | Unprotected sleep gradient pass | Demonstrates why unguarded consolidation needs rollback checks and expert isolation. |
| **5. `after_save`** | Disk serialization (`soul.pt`) | Verifies that fast weights, slow backbone, and metadata serialize consistently. |
| **6. `after_reload`** | **`retained 66.67%`** · **`corrected 25.00%`** · **`loss 2.1932`** | Sharp drop in loss (`5.0194 → 2.1932`) and doubled retention (`33.33% → 66.67%`), but **`corrected` fell (`41.67% → 25.00%`)** under raw unprotected sleep—precisely motivating the v1.0.1 guarded sleep audit below. |

### 4.3 Continual Growth Audit Suite (`v101_continual_growth_audit.json`)

To validate the v1.0.1 fixes, the repository publishes a comprehensive audit suite run on an **NVIDIA RTX 4090** with **PyTorch `2.13.0+cu132`**.

#### `exp1_lifetime_4way` — Comparing 5 Consolidation Strategies

| Strategy Variant | Protection & Update Scope | Architectural Role |
| :--- | :--- | :--- |
| **`no_sleep`** | No offline weight update | Lower-bound stability control (zero backbone drift, zero consolidation). |
| **`raw_unprotected_sleep`** | No Evidence Ledger reconciliation, no probe rollback | Reproduces the vulnerability seen in `eval_lifetime.json`. |
| **`reconciled_unprotected_sleep`** | Evidence Ledger reconciled, no probe guard | Isolates the benefit of structured fact reconciliation prior to sleep. |
| **`reconciled_guarded_full_bb`** | Reconciled + `0.05 nats` probe guard, full backbone updates | Tests whether rollback gating alone tames full-backbone SimPO drift. |
| **`reconciled_guarded_micro_expert`** | Reconciled + `0.05 nats` probe guard, `train_experts_only=True` | Target v1.0.1 architecture confining updates to zero-init `SwiGLUMicroExpert` capacity. |

#### `exp3_v100_vs_v101_audit` — Numerical Integrity Fixes

| Audit Check | v1.0.0 (Before Fix) | v1.0.1 (After Fix) | Why It Matters |
| :--- | :--- | :--- | :--- |
| **Micro-Expert Zero-Init Birth Diff** | `1.9390` / `2.5909` | **`8.34e-6`** | Adding a new expert no longer shocks the forward pass at birth. |
| **Attention Prefix Leak** | `0.1383` | **`0.0`** | Eliminates causal leakage across cached prefix boundaries. |
| **KV-Cache Consistency Diff** | `0.2264` | **`1.91e-5`** | Ensures incremental cached decoding matches full-sequence logits to near-floating-point precision. |

#### `exp4_multiseed_simpo` — 5-Seed Stability Under the `0.05 nats` Guard

| Configuration | Update Scope & Steps | Guard Acceptance (5 Seeds) | Probe Drift (`nats`) | Key Result |
| :--- | :--- | :--- | :--- | :--- |
| **`FB-Aggressive-12st`** | Full backbone, 12 steps, aggressive LR | **`0/5`** | **`6.50`** | Catastrophically rejected on every seed by the `0.05 nats` guard. |
| **`FB-Gentle-8st`** | Full backbone, 8 steps, gentle LR | **`3/5`** | **`0.041`** | Barely clears threshold on 3 of 5 seeds; fragile to random initialization. |
| **`ME-HighLR-12st`** | Micro-expert only, 12 steps, high LR | Stress-test config | Bounded by guard | Probes micro-expert LR tolerance versus full-backbone updates. |
| **`ME-Gentle-8st`** | Micro-expert only, 8 steps, gentle LR | **`5/5`** | **`+0.0005`** | 100% seed acceptance with virtually zero drift on bilingual probes. |
| **`ME-MultiStep-24st`** | Micro-expert only, 24 steps | **`5/5`** | **`−0.0007`** | **Best overall:** 100% acceptance, negative drift (slight probe improvement), and **`97.5%` train win rate**. |

#### `exp5_long_horizon_continual` — 5 Domains, 1,000 Turns, 50 Sleeps

| Long-Horizon Metric | Measured Value | Significance |
| :--- | :--- | :--- |
| **Workload** | `5` sequential domains · `1,000` turns · `50` sleep cycles | Exercises repeated real-world accumulation rather than single-shot tuning. |
| **Parameter Growth** | **`363.87M → 365.83M`** (`+1.96M` params) | Controlled, sparse structural neurogenesis adding `< 0.6%` parameter overhead. |
| **Sleep Acceptance Rate** | **`48.0 / 50`** (`96%`) | Only 2 candidate cycles tripped the guard and rolled back atomically. |
| **Seen-Domain Win Rate** | **`0.767`** | Retains strong preference accuracy across encountered domains. |
| **Old-Domain Forgetting Win Rate** | **`0.0`** | Zero observed forgetting regressions on earlier domains under the audit suite. |
| **Slow Backbone Probe Drift** | **`0.0055 nats`** | Roughly 9× below the `0.05 nats` rollback ceiling after 50 consecutive sleeps. |

---

## 5. Quickstart, APIs, and Built-in Web UIs

Because the repository obeys a zero-external-framework AST firewall, running Adhara2-0.3B locally requires only Python, PyTorch, and the cloned repository (`umr-xiaomai/Adhara2`).

<figure class="mfig-figure"><img src="/images/adhara2-0-3b/github-adhara2-repo.avif" alt="Screenshot of the official umr-xiaomai/Adhara2 GitHub repository displaying the pure-PyTorch codebase layout and documentation" width="1200" height="816" loading="lazy" /><figcaption class="mfig-caption">FIG 05 // Official umr-xiaomai/Adhara2 repository containing the pure-PyTorch architecture, Evidence Ledger, continual-growth audit scripts, and built-in web server. Source: <a href="https://github.com/umr-xiaomai/Adhara2" target="_blank" rel="noopener noreferrer">github.com/umr-xiaomai/Adhara2</a>.</figcaption></figure>

```bash
# 1. Clone the repository
git clone https://github.com/umr-xiaomai/Adhara2.git
cd Adhara2

# 2. Download the BF16 checkpoint (~768.85 MB soul.pt) from Hugging Face
#    via browser or curl/git-lfs from:
#    https://huggingface.co/hoilai-ltd/Adhara2-0.3B

# 3. Inspect the built-in server routes after launching the repo server:
#    - /       : Overview & runtime status
#    - /chat   : Interactive multi-turn chat interface
#    - /brain  : Internal memory banks, latent state & sleep diagnostics
```

For multi-tenant backends, HoiLai exposes explicit memory erasure over HTTP:

```bash
# Deterministically wipe a tenant's fast-weight state and Evidence Ledger files
curl -X DELETE "http://localhost:8000/api/users/{user_id}/memory"
```

---

## 6. Honest Limitations, Roadmap, and Sibling `hoilai-ltd` Models

A credible engineering review must separate genuinely novel mechanisms from current practical limits:

- **Research preview scale (`0.3B`):** Adhara2-0.3B is **not** intended to replace 7B–700B models for broad world knowledge, complex coding, or multi-step reasoning.
- **Pre-sleep `memory_only` gap:** In `eval_recall.json`, `memory_only` sits at **`50.0%` (`0.0%` exact match pre-sleep)**—meaning real counterfactual gains currently rely on context history plus post-sleep consolidation rather than raw fast weights alone.
- **Chinese-skewed training mix:** With a **`70% ZH / 25% EN / 5% other`** corpus, non-Chinese fluency and domain coverage are inherently narrower.
- **Ecosystem & ops gaps:** There is currently **no `GGUF` or `vLLM` support**, and the built-in Hypertext Transfer Protocol (HTTP) server ships with **no built-in authentication layer** (place it behind a reverse proxy with Transport Layer Security (TLS) and auth before any network exposure).
- **Scaling roadmap:** HoiLai outlines a progressive scale-up path of **`1B → 4B → 8B`** to test whether Titans fast weights and guarded micro-expert neurogenesis stay equally stable at larger parameter counts.

### Sibling Models in `hoilai-ltd`

Alongside the from-scratch Adhara2-0.3B research line, the `hoilai-ltd` Hugging Face organization hosts larger **WSV** series model releases aimed at heavier workloads:

- **`Adhara2-WSV-Pulsar-12B`** — 12B-class sibling in the Adhara2-WSV line
- **`Adhara2-WSV-Horizon-27B-Preview`** — 27B-class preview release in the Adhara2-WSV line
- **`StarLife-V1-WSV`** — companion WSV release under the StarLife initiative

<figure class="mfig-figure"><img src="/images/adhara2-0-3b/hf-hoilai-org.avif" alt="Screenshot of the hoilai-ltd Hugging Face organization page showing Adhara2-0.3B and sibling WSV models" width="1200" height="506" loading="lazy" /><figcaption class="mfig-caption">FIG 06 // The hoilai-ltd Hugging Face organization listing Adhara2-0.3B alongside sibling releases Adhara2-WSV-Pulsar-12B, Adhara2-WSV-Horizon-27B-Preview, and StarLife-V1-WSV. Source: <a href="https://huggingface.co/hoilai-ltd" target="_blank" rel="noopener noreferrer">huggingface.co/hoilai-ltd</a>.</figcaption></figure>

---

## Closing Takeaway

Even if you never deploy a `363.37M`-parameter model in production, **Adhara2-0.3B** is well worth reading as a clean, auditable blueprint for **safe continual learning**. Its most transferable engineering lesson is not a headline benchmark score—it is the combination of **write admission gating**, **zero-init sparse expert birth** (`8.34e-6` output diff), and **atomic rollback in `nats`** (`0.05` ceiling), which empirically turned a brittle `0/5` full-backbone SimPO update (`6.50 nats` drift) into a **`5/5` accepted, `−0.0007 nats` micro-expert sleep cycle** across five random seeds and **`48/50` accepted sleeps** across a 1,000-turn continual stream.

<p class="mfig-source-note"><strong>Canonical Primary Sources &amp; Links:</strong> <a href="https://huggingface.co/hoilai-ltd/Adhara2-0.3B" target="_blank" rel="noopener noreferrer">hoilai-ltd/Adhara2-0.3B (Hugging Face)</a> · <a href="https://github.com/umr-xiaomai/Adhara2" target="_blank" rel="noopener noreferrer">umr-xiaomai/Adhara2 (GitHub)</a> · <a href="https://huggingface.co/hoilai-ltd" target="_blank" rel="noopener noreferrer">hoilai-ltd Organization</a> · <a href="https://www.hoilai.com/news/63" target="_blank" rel="noopener noreferrer">HoiLai Official Release Announcement (/news/63)</a> (intermittent HTTP 522 from EdgeOne) · <a href="https://huggingface.co/hoilai-ltd/Adhara2-WSV-Pulsar-12B" target="_blank" rel="noopener noreferrer">Adhara2-WSV-Pulsar-12B</a> · <a href="https://huggingface.co/hoilai-ltd/Adhara2-WSV-Horizon-27B-Preview" target="_blank" rel="noopener noreferrer">Adhara2-WSV-Horizon-27B-Preview</a> · <a href="https://huggingface.co/hoilai-ltd/StarLife-V1-WSV" target="_blank" rel="noopener noreferrer">StarLife-V1-WSV</a></p>
