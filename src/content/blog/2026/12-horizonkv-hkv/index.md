---
title: "HorizonKV (HKV v0.9.0) Deep Dive: 1M-Token LLM Context on Consumer Hardware via Tiered NVMe KV Offloading"
description: "An engineering deep dive into HorizonKV (HKV v0.9.0, MIT): O(1) GPU VRAM and Host RAM via L0–L4 tiered KV cache offloading, certified Box-cap-Ball + Jensen bounds, fused FlashDecode with disk-streamed .mbox residuals, SIMD RHT/WHT quantization, pure-Zig AES-256-GCM core, official RULER 32K/64K and LongBench v2 benchmarks, 1,048,576-token Qwen4-35B-A3B scaling, and honest caveats."
pubDate: 2026-12-30T00:45:00+01:00
category: "AI Systems"
tags: ["HorizonKV", "KV Cache", "LLM Inference", "NVMe Offloading", "Long Context", "Zig", "Open Source"]
keywords: ["HorizonKV", "HKV v0.9.0", "KV cache offloading", "NVMe KV cache", "RULER 64K", "LongBench v2", "WHT quantization", "FlashDecode", "AES-256-GCM", "MLA", "GQA", "1M context", "SBOX-8", "Zig SIMD", "Qwen4-35B-A3B", "long-context LLM inference"]
featured: false
author: "Alex.Hsiao"
readTime: "12 min read"
cardImage: "./cover.webp"
cardImageAlt: "HorizonKV (HKV) cover featuring official receipted benchmark charts for 610K MLA cold queries, 131K live AES-256-GCM overhead, and 1M-token Qwen4-35B GPU memory scaling"
---

# HorizonKV (HKV v0.9.0) Deep Dive: 1M-Token LLM Context on Consumer Hardware via Tiered NVMe KV Offloading

When a large language model (LLM) writes a reply, it relies on a **KV Cache (Key-Value Cache)**—essentially a stack of **sticky-note bookmarks** from every earlier word so the model doesn't have to re-read an entire novel from page 1 for each new token it generates. Those bookmarks grow linearly ($O(T)$) with context length $T$, which is why million-token prompts quickly blow past consumer graphics cards. [**HorizonKV (`ashhart/HKV`, v0.9.0, MIT)**](https://github.com/ashhart/HKV) tackles this by treating inference like a physical office: your **GPU VRAM** (video memory) is a tiny **desk surface**, **Host RAM** (system memory) is a **rolling side cart**, and your **NVMe (Non-Volatile Memory Express) SSD** (solid-state drive) is a **giant filing warehouse**. Keeping only an **$O(1)$** (constant, independent of context length) active working set on the desk—and streaming compressed, mathematically bounded bookmark boxes from the warehouse—lets HorizonKV serve **`1,048,576` tokens** of `Qwen4-35B-A3B` in **`51.83 MiB`** of active full-attention GPU KV cache (`493.9×` smaller than Stock's `25.00 GiB`) with **`0.0000 GiB`** of persistent Host RAM and **`8/8` (`100.0%`)** needle recall.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/ashhart/HKV" target="_blank" rel="noopener noreferrer">ashhart/HKV (GitHub)</a> · <a href="https://github.com/ashhart/HKV/releases/tag/v0.9.0" target="_blank" rel="noopener noreferrer">HorizonKV v0.9.0 Release</a> · <a href="https://github.com/ashhart/HKV/blob/main/TECHNICAL_REPORT.md" target="_blank" rel="noopener noreferrer">TECHNICAL_REPORT.md</a> · <a href="https://github.com/ashhart/HKV/blob/main/SECURITY.md" target="_blank" rel="noopener noreferrer">SECURITY.md</a> · <a href="https://github.com/ashhart/HKV/blob/main/SESSION_FORMAT.md" target="_blank" rel="noopener noreferrer">SESSION_FORMAT.md</a> · <a href="https://github.com/ashhart/HKV/blob/main/WINDOWS.md" target="_blank" rel="noopener noreferrer">WINDOWS.md</a> · <a href="https://github.com/ashhart/TensorFold/pull/12429" target="_blank" rel="noopener noreferrer">ashhart/TensorFold PR #12429</a> · <a href="https://arxiv.org/abs/2404.06654" target="_blank" rel="noopener noreferrer">RULER: What's the Real Context Size of Your Long-Context Language Models?</a> · <a href="https://arxiv.org/abs/2412.15204" target="_blank" rel="noopener noreferrer">LongBench v2: Towards Deeper Understanding and Reasoning on Realistic Long-context Multitasks</a> · <a href="https://arxiv.org/abs/2504.19874" target="_blank" rel="noopener noreferrer">TurboQuant: Online Vector Quantization with Near-optimal Distortion Rate</a> · <a href="https://arxiv.org/abs/2406.03482" target="_blank" rel="noopener noreferrer">QJL: 1-Bit Quantized JL Transform for KV Cache Quantization with Zero Overhead</a> · <a href="https://arxiv.org/abs/2404.00456" target="_blank" rel="noopener noreferrer">QuaRot: Outlier-Free 4-Bit Inference in Rotated LLMs</a> · <a href="https://arxiv.org/abs/2401.18079" target="_blank" rel="noopener noreferrer">KVQuant: Towards 10 Million Context Length LLM Inference with KV Cache Quantization</a> · <a href="https://arxiv.org/abs/2511.11907" target="_blank" rel="noopener noreferrer">KVSwap: Disk-aware KV Cache Offloading for Long-Context On-device Inference</a></p>

<section class="mfig-lead">
  <div class="mfig-lead-head">
    <span class="card-tag">30-SECOND TL;DR // HORIZONKV (HKV v0.9.0 · MIT)</span>
    <p class="mfig-lead-kicker">Tiered L0–L4 KV cache offloading for frozen pretrained Transformers—keeping active GPU VRAM and Host RAM strictly O(1) while archiving cold blocks to NVMe with pure-Zig SIMD, fused FlashDecode, and optional AES-256-GCM encryption.</p>
    <h3 class="mfig-lead-title">Three engineering breakthroughs powering HKV v0.9.0.</h3>
    <p class="mfig-lead-sub">Zero retraining, receipt-verified benchmarks across Apple Silicon MLX, PyTorch CUDA/ROCm, and Windows 11.</p>
  </div>
  <div class="mfig-lead-grid">
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18"/><path d="M8 15h8"/></svg></div>
      <div class="mfig-tag">01 / O(1) MEMORY</div>
      <h4>493.9× smaller GPU KV at 1M</h4>
      <p>Qwen4-35B-A3B drops from 25.00 GiB Stock full-attention KV to 51.83 MiB active GPU KV with 0.0000 GiB Host RAM at block boundaries.</p>
      <div class="mfig-meta">1,048,576 TOK · 8/8 RECALL</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/></svg></div>
      <div class="mfig-tag">02 / FUSED FLASHDECODE</div>
      <h4>Up to 35.1× faster cold decode</h4>
      <p>Split-K Metal/HIP/CUDA kernels fuse Zero-Drop Moment Residuals and disk-streamed .mbox boxes, cutting GQA/MHA Host RAM 65.6×–65.8×.</p>
      <div class="mfig-meta">V0.8.0 · KL CUT UP TO 21.2×</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/></svg></div>
      <div class="mfig-tag">03 / ZIG CORE + AEAD</div>
      <h4>Zero-OpenSSL SIMD & AES-256-GCM</h4>
      <p>Optional pure-Zig native core delivers SBOX-8 4.81×–5.27× faster MLA cold queries and +12.20% live encrypted prefill overhead (down from +24.01%).</p>
      <div class="mfig-meta">V0.9.0 · 2026-12-29</div>
    </div>
  </div>
</section>

<figure class="mfig"><img src="/images/horizonkv-hkv/official-v021-flat-kv.avif" alt="Official HorizonKV v0.2.1 benchmark banner showing flat 30.97 GiB GPU memory versus linear 57.59 GiB stock scaling up to 1,048,576 tokens" width="1200" height="675" loading="lazy" /><figcaption>Official HorizonKV v0.2.1 visual: flat GPU memory curve versus linear stock growth up to 1,048,576 tokens. Source: <a href="https://github.com/ashhart/HKV" target="_blank" rel="noopener noreferrer">ashhart/HKV</a>.</figcaption></figure>

---

## 1. Origin Story & Why Tiered KV Offloading Matters

**HorizonKV** (`ashhart/HKV`, Python package `horizonkv`, CLI entrypoint `hkv`) is an MIT-licensed research-to-systems library created by **Ash (`ashhart`)**. Its public git history begins at `v0.1.0` (`2026-12-26`) as a clean export from the author's private `PALIMPSEST-LM` R&D workspace (started July 2026). By **`v0.9.0`** (`2026-12-29`), the repository had reached **806 GitHub stars and 84 forks**, with a companion draft integration PR in [**TensorFold (`ashhart/TensorFold#12429`)**](https://github.com/ashhart/TensorFold/pull/12429) wiring its Zig radix cold tier via `--horizon-kv DIR`.

Why not simply compress or evict old tokens inside GPU memory? Because exact **causal self-attention** faces an **$\Omega(T)$** (at least linear lower bound) **communication-complexity lower bound**: if any arbitrary past detail—say, a secret passkey buried 674,085 tokens ago—might be requested later, a model cannot discard all past KV bookmarks without eventually forgetting facts. HorizonKV attaches directly to **frozen pretrained Transformers** (zero weight retraining or fine-tuning) and accepts that $O(T)$ storage must live *somewhere*—just not on your expensive GPU desk surface.

Under the hood, the runtime combines:
- **Python (`>=3.10`, tested up to `3.14.5`)** for orchestration, cache attachment, and MLX/PyTorch adapters.
- **Optional pure-Zig native core (`Zig 0.17+`)** with zero external C or OpenSSL dependencies (and automatic NumPy fallback via `HKV_DISABLE_NATIVE=1`), using **SIMD (Single Instruction, Multiple Data)** instructions to process multiple numbers in parallel.
- **Optional GPU kernels:** Metal **FlashDecode (Split-K)** (`palimpsest/mlx_x0/flash_decode.py`) and portable HIP/CUDA FlashDecode (`horizonkv/csrc/flash_decode_int8.cu`). FlashDecode (Split-K) splits long-context attention across GPU thread blocks/warps and merges partial outputs via online log-sum-exp so a single decode step stays fast and parallel.

---

## 2. Architecture: Desk Surface, Side Cart, and Filing Warehouse

HorizonKV organizes every Transformer's KV cache into four explicit memory tiers (**`L0` / `L1` / `L2` / `L4`**, intentionally omitting an `L3` tier):

- **`L0` (Attention Sinks):** The first few tokens of a sequence, pinned permanently in GPU VRAM. Many LLMs treat these opening tokens as numerical "anchors" for softmax stability.
- **`L1` (Hot Sliding Window):** The most recent tokens kept directly on the GPU so local grammar and immediate reasoning never wait on disk I/O.
- **`L2` (Active Working Set):** Cold tokens retrieved on demand from the warehouse and temporarily staged on the GPU desk surface.
- **`L4` (Cold NVMe Archive):** Strictly $O(T)$ packed quantized records living on NVMe SSD (or optionally Host RAM under `tier_policy="ram_first"` or `"auto"`), bypassed from OS page-cache bloat via `O_DIRECT` (Linux), `F_NOCACHE` (macOS), or `POSIX_FADV_DONTNEED`.

<figure class="mfig"><img src="/images/horizonkv-hkv/fig01-hkv-tier-architecture.svg" alt="HorizonKV L0/L1/L2/L4 tiered memory architecture diagram showing GPU VRAM O(1) sinks, hot window, and working set, Host RAM O(1) buffer, and NVMe SSD O(T) archive with .blk, .box, .sbox, .mbox, and .hkvnode files" width="920" height="420" loading="lazy" /><figcaption>HorizonKV L0–L4 tiered KV architecture: O(1) GPU VRAM and Host RAM paired with O(T) quantized cold NVMe storage (.blk, .box, .sbox, .mbox, and .hkvnode).</figcaption></figure>

### Decoding Attention Families (`MHA`, `GQA`, `MLA`, `SSM`)

Because modern LLMs store bookmarks differently, HorizonKV adapts its cold file layout per architecture:

- **MHA (Multi-Head Attention):** Every query head owns its own separate K and V head (e.g., `Phi-3.5-mini`, 32 KV heads, huge memory footprint).
- **GQA (Grouped-Query Attention):** Multiple query heads share one KV head (e.g., `Llama-3.1-8B`, `Qwen2.5-7B-1M`), shrinking KV size.
- **MLA (Multi-Head Latent Attention):** Used in `DeepSeek-V2/V3/R1` and `Kimi-K2`. Compresses K and V into a shared low-rank latent vector `c_KV` (latent dimension $d_c = 512$) plus a decoupled rotary position key `k_pe` (rotary position dimension $d_{\text{pe}} = 64$). In **Absorbed MLA**, the up-projection matrix $W_{UK}$ is folded into the query projection so attention runs directly against `c_KV`—avoiding KV expansion and unlocking **zero-byte extra-disk moment residuals**.
- **SSM (State-Space Model) Hybrids:** Models like `Qwen4-35B-A3B` combine 30 linear-attention `GatedDeltaNet` recurrent SSM layers (`61.55 MiB` fixed state) with 10 `full_attention` layers guided by a **`QSAIndexer`** (4-token sparse block selector). Note that SSM hidden states cannot be arbitrarily rewound to a mid-document edit point without re-prefilling.

### On-Disk File Formats

| Extension | Role in the Filing Warehouse | Key Detail |
| :--- | :--- | :--- |
| **`.blk`** | Packed quantized cold KV blocks (`B=16` tokens) | Stored in `int8`, `wht4`, or `wht3` format |
| **`.box` / `.mla.box`** | Per-block bounding-box index records | Holds `k_min`, `k_max`, `k_mu`, `v_bar`, scales, and radii (`4d + 10` bytes) |
| **`.sbox` / `.mla.sbox`** | **SBOX-8** Level-2 Super-Boxes | Groups 8 cold blocks together to cut cold NVMe index I/O by `5.59×–14.39×` |
| **`.mbox`** | Disk-streamed **Value Moment Residual** boxes | Stores GQA/MHA pruned-tail summaries on NVMe, slashing Host RAM `65.6×–65.8×` |
| **`.hkvnode`** | Immutable radix-tree prefix-sharing node | `160`-byte header with chained SHA-256 keys (used in TensorFold integration) |

---

## 3. Core Algorithmic & Systems Innovations

### 3.1 Certified Box-cap-Ball + Jensen Bounds & Zero-Drop Moment Residuals

Think of searching a huge filing warehouse using a **two-part folder label** before pulling heavy boxes off the shelf. HorizonKV's **DC-Box (Dual-Channel Box-Midpoint Pruning)** scores cold blocks using both outward-rounded coordinate upper bounds (**`UB`** = worst-case ceiling) and block midpoint estimates (**`Midpoint`** = quick average guess).

In `horizonkv/eps_attention.py` and `horizonkv/_native/hkv_eps.zig`, **Theorem 1** intersects a coordinate-box upper bound (`UB_box`, extending Quest ICML 2024 and ArkVale NeurIPS 2024) with a Euclidean-ball upper bound (`UB_ball`) plus a Higham float32 rounding safety margin $c_d = (d + 4) \cdot 2^{-22}$, paired with an exact **Jensen lower bound** $L_b^J(q)$ on the softmax denominator $Z_b = \sum_{i \in b} \exp(s q^\top k_i)$. **Theorem 2b** (Self-Normalized Convex-Hull Certificate) further tightens deterministic L2 output-error certificates from a mean of `124.6` down to **`12.9112`** with **`24/24` (`0.0%` violation)** holds (`mean_actual_l2 = 0.058732`).

Even more important in practice is the **Zero-Drop Value Moment Residual**—think of it as a **one-line tally card for all the boxes you *didn't* pull off the shelf** so unread blocks still count in softmax. Instead of dropping unretrieved ("cold") blocks to zero—which distorts both the numerator and denominator of softmax—HorizonKV merges every pruned block into a single virtual summary pair $(\bar{v}_{\text{res}}, \log \tilde{Z}_P)$ via a 4-line online log-sum-exp update.

### 3.2 Zero-Byte MLA Residuals & RoPE-Invariant Gibbs Calibration

In **Absorbed MLA**, `c_KV` doubles as both key and pre-projection value. That means `.mla.box` midpoints already contain everything needed for pruned-tail residuals at **`0 B` extra disk** and **`0.00 MiB` Host RAM**, merged before multiplying by **$W_{UV}$** (the value up-projection matrix).

To avoid hitting NVMe on every single output token, HorizonKV refreshes the retrieved cold set once every `refresh_interval` steps (e.g., `ri=16` or `ri=32`). Between refreshes, **Proposition 1 (Gibbs Variational Identity)** recalibrates the residual mass on-GPU with `0 B` NVMe reads. In **`v0.8.0`**, HorizonKV fixed a subtle rotary phase bug: **RoPE (Rotary Position Embedding)** behaves like **clock hands that rotate as you turn pages**, rotating queries and keys by an angle proportional to token position. Reusing an old summary 16 tokens later drifts because those clock hands have rotated. By anchoring Gibbs effective log-count strictly on the **RoPE-free content channel** $q_{\text{abs}}^\top c_{\text{res}}$ (where `q_abs` is the unrotated content query and `c_res` is the residual latent centroid) instead of $(q_{\text{abs}}, q_{\text{pe}})$, `v0.8.0` eliminated rotary phase interference on decoupled-RoPE MLA.

### 3.3 Streaming Mean-Centered RHT/WHT + Lloyd-Max + QJL

Extreme "outlier" numbers in Transformer keys make naive low-bit compression collapse. HorizonKV applies **RHT (Randomized Hadamard Transform) / WHT (Walsh-Hadamard Transform; `FWHT` = Fast WHT)**—think of it like **thoroughly shuffling a messy deck before packing** so energy spreads evenly across every coordinate—followed by **Lloyd-Max** optimal Gaussian scalar codebooks (`2/3/4-bit`) and an optional 1-bit **QJL (Quantized Johnson-Lindenstrauss)** sign-projection residual.

Before rotating, HorizonKV freezes a per-group mean vector (from the first 64 cold tokens on GQA, or the first cold flush on MLA) to remove persistent post-RoPE **DC** (direct-current / constant mean key bias) offsets—measured up to **`39.49×`** ($\|\mu_K\| / \|K - \mu_K\|$) on `Qwen2.5-7B-Instruct-1M-4bit` layers 0 and 27—using exact softmax shift-invariance. **Zero-padding chunking** decomposes non-power-of-2 head dimensions into Zig SIMD blocks (e.g., `Phi-3.5` `96 → (64, 32)`). Stage-2 scoring also rotates queries once via `rht_forward_any()` and scores directly in rotated space (`rotated_wht_max_err = 2.48e-05`), cutting `ri=1` WHT-4/3 decode overhead by `1.40×–1.45×`.

| Architecture / Head Dim | `fp16` | `int8` | `wht4` | `wht3` | `wht4` vs `fp16` | `wht3` vs `fp16` |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| GQA `head_dim=128` (K+V) | `512 B` | `264 B` | `132 B` | `100 B` | **`3.88×`** | **`5.12×`** |
| Phi-3.5 `head_dim=96=(64,32)` (K+V) | `384 B` | `200 B` | `104 B` | `80 B` | **`3.69×`** | **`4.80×`** |
| DeepSeek MLA `d_c=512, d_pe=64` | `1,152 B` | `584 B` | `296 B` | `224 B` | **`3.89×`** | **`5.14×`** |

### 3.4 Pure-Zig Native Core, `O_DIRECT`, Encryption & Ecosystem Hooks

- **Pure-Zig Native Core (`horizonkv/_native/`):** Compiles without OpenSSL or external C libraries; exposes 23 C99 symbols (`hkv_native.h`, CI-checked with `-Wall -Wextra -Werror`). Includes `hkv_native.zig` (multi-threaded `Aes256Gcm` with `secureZero` on failure + 16-thread `4 KiB`-striped POSIX `pread()` + `@Vector(4, f32)` SIMD), `hkv_eps.zig`, `hkv_wht.zig`, and `hkv_radix.zig` (`132 B/key` `.xq` SIMD screening).
- **Linux `O_DIRECT` Bounce-Buffer Pool (`horizonkv/direct_io.py`, PR `#45`):** Think of **`O_DIRECT`** as carrying boxes straight to the desk without making a duplicate copy in the OS page-cache hallway. Thread-local aligned `mmap` buffers deliver **`1.89×` to `2.87×`** cold NVMe I/O speedup while preventing OS page-cache bloat.
- **AEAD Security & Persistence (`SECURITY.md`, `horizonkv/crypto.py`):** Optional per-session **AES-256-GCM** (**AEAD**, Authenticated Encryption with Associated Data) with **HKDF-SHA256** subkeys per `(layer_idx, file_kind)`, HMAC-SHA256 manifest signing, `write_epoch` / `epoch_floors` anti-replay, and **crypto-shredding**—like locking the archive with a one-time padlock and melting the key on `close()`, overwriting the ephemeral key in RAM so leftover NAND flash bytes become unrecoverable ciphertext. Atomic `gen_<id>/` generation directories and `_L4FDPool` (default 256 max open file descriptors) keep 1,024-group models like `Phi-3.5` inside OS limits.
- **Agent KV Folding & vLLM v1 Connector:** `horizonkv/kv_folding.py` supports online log-mass folding and span supersession (`file:*`, `think:*`, `tool:*`), reaching **`12.41×`** compression vs `fp16` on a 5-file multi-edit + closed-`<think>` trace. An experimental vLLM v1 `KVConnectorBase_V1` adapter (`horizonkv/vllm_connector.py`) was verified live on `vLLM 0.36.0` (A40 48 GB, `DeepSeek-V2-Lite-Chat` bf16, `16K` cold reload in `894–902 ms`).

---

## 4. Standardized External Benchmarks (`v0.9.0`: RULER & LongBench v2)

All Apple Silicon MLX and MPS receipts were measured on **Apple M5 Max (`128 GiB` unified memory)** (`Python 3.14.5`, `MLX 0.33.0`, `PyTorch 2.15.0`, `Zig 0.17.0`). Every README table is cross-checked cell-by-cell against JSON files in `reports/` via `python -O scripts/verify_receipts.py`.

To measure real-world long-context fidelity rather than easy single-needle checks, `v0.9.0` adds **5 official RULER tasks** (`niah_multikey_2` [MK-2], `niah_multivalue` [MV], `niah_multiquery` [MQ]—all variants of **NIAH [Needle-in-a-Haystack]**—plus 4-hop variable tracking [`VT`] and common word extraction [`CWE`]) plus a stratified 11-item, 6-domain subset of **`THUDM/LongBench-v2`** (`10K–48K` tokens).

<figure class="mfig"><img src="/images/horizonkv-hkv/fig02-ruler-longbench-benchmark.svg" alt="Chart comparing HorizonKV v0.9.0 RULER 32K/64K and LongBench v2 scores versus Stock Full KV and StreamingLLM across Qwen4-35B-A3B, DeepSeek-V2-Lite MLA, and Qwen2.5-7B-1M GQA" width="920" height="400" loading="lazy" /><figcaption>Official HorizonKV v0.9.0 standardized benchmarks: RULER 32K/64K accuracy and LongBench v2 scores alongside GPU KV reduction.</figcaption></figure>

| Model & Arm | Ctx | RULER | MK-2 / MV / MQ / VT / CWE (%) | LongBench v2 | GPU KV (MiB) | Host L4 (MiB) | NVMe L4 (MiB) | Prefill (tok/s) | Decode (tok/s) | Peak GPU (GiB) |
| :--- | ---: | ---: | :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| `Qwen4-35B-A3B · stock_full_kv` | 32K | 100.0% | 100.0/100.0/100.0/100.0/100.0 | 6/11 (54.55%) | 803.75 | 0.00 | 0.00 | 2,799.3 | 68.35 | 31.63 |
| **`Qwen4-35B-A3B · hkv_qwen4_l4`** | 32K | **90.0%** | 50.0/100.0/100.0/100.0/100.0 | **6/11 (54.55%)** | **51.52** | 0.03 | 342.30 | 2,509.5 | 60.57 | 31.17 |
| `Qwen4-35B-A3B · stock_full_kv` | 64K | 87.5% | 50.0/100.0/100.0/87.5/100.0 | 6/11 (54.55%) | 1,614.38 | 0.00 | 0.00 | 2,320.6 | 63.62 | 32.82 |
| **`Qwen4-35B-A3B · hkv_qwen4_l4`** | 64K | **86.5%** | 50.0/100.0/100.0/87.5/95.0 | **6/11 (54.55%)** | **51.30** (`31.5×`) | 0.04 | 689.83 | **2,371.0** | 55.43 | 32.73 |
| `DeepSeek-V2-Lite MLA · stock_full_kv` | 32K | 62.5% | 50.0/100.0/100.0/62.5/0.0 | 1/11 (9.09%) | 8,694.00 | 0.00 | 0.00 | 1,066.0 | 24.91 | 25.70 |
| `DeepSeek-V2-Lite MLA · hkv_drop_int8` | 32K | 52.5% | 50.0/87.5/100.0/25.0/0.0 | 2/11 (18.18%) | 45.21 | 0.00 | 544.95 | 788.3 | 18.99 | 13.75 |
| **`DeepSeek-V2-Lite MLA · hkv_v08_res_wht4`** | 32K | **55.0%** | 50.0/87.5/100.0/37.5/0.0 | **2/11 (18.18%)** | **44.45** (`195.6×`) | **0.00** | **305.81** (`1.78×`) | 889.6 | 20.73 | **11.64** |
| `Qwen2.5-7B-1M GQA · stock_full_kv` | 32K | 72.0% | 100.0/100.0/100.0/50.0/10.0 | 3/11 (27.27%) | 1,803.20 | 0.00 | 0.00 | 1,817.1 | 68.93 | 7.83 |
| `Qwen2.5-7B-1M GQA · streaming_llm (L4-off)` | 32K | 25.0% | 0.0/75.0/50.0/0.0/0.0 | 3/11 (27.27%) | 41.32 | 0.00 | 0.00 | 2,328.2 | 80.42 | 5.08 |
| `Qwen2.5-7B-1M GQA · hkv_drop_int8` | 32K | 55.0% | 100.0/75.0/75.0/25.0/0.0 | 3/11 (27.27%) | 44.83 | 0.19 | 963.59 | 1,844.9 | 23.14 | 4.84 |
| `Qwen2.5-7B-1M GQA · hkv_v08_res_wht4` | 32K | 53.5% | 100.0/62.5/75.0/25.0/5.0 | 3/11 (27.27%) | 45.58 | 0.30 | 637.38 | 1,162.3 | 11.54 | 4.83 |
| `Qwen2.5-7B-1M GQA · stock_full_kv` | 64K | 63.5% | 100.0/87.5/100.0/25.0/5.0 | 3/11 (27.27%) | 3,627.40 | 0.00 | 0.00 | 1,152.2 | 52.98 | 11.34 |
| `Qwen2.5-7B-1M GQA · streaming_llm (L4-off)` | 64K | 35.0% | 0.0/62.5/87.5/25.0/0.0 | 3/11 (27.27%) | 41.32 | 0.00 | 0.00 | 2,308.9 | 78.53 | 5.08 |
| **`Qwen2.5-7B-1M GQA · hkv_drop_int8`** | 64K | **63.5%** | 100.0/87.5/100.0/25.0/5.0 | **3/11 (27.27%)** | **44.90** (`80.8×`) | 0.21 | 1,964.72 | 1,148.7 | 12.03 | 5.59 |
| `Qwen2.5-7B-1M GQA · hkv_v08_res_wht4` | 64K | 47.5% | 50.0/75.0/87.5/25.0/0.0 | 3/11 (27.27%) | 45.62 | 0.32 | 1,299.59 (`1.51×`) | 936.9 | 10.23 | 5.44 |

Two practical takeaways stand out immediately:
1. **`Qwen4-35B-A3B` matches Stock's LongBench v2 choices `11/11`** (`50.46` vs `478.98 MiB` GPU KV) and stays within 1 percentage point on RULER `64K` (`86.5%` vs `87.5%`) while slashing GPU KV **`31.5×`**.
2. **GPU-only eviction collapses on retrieval:** `streaming_llm` (L4 off) falls to `25.0%` at `32K` and `35.0%` at `64K` on `Qwen2.5-7B-1M`, whereas `hkv_drop_int8` **matches Stock `63.5%`** at `64K` using `80.8×` less GPU KV (`44.90 MiB` vs `3,627.40 MiB`). On `DeepSeek-V2-Lite` MLA, `hkv_v08_res_wht4` cuts GPU KV **`195.6×`**, shrinks NVMe storage **`1.78×`**, and beats `hkv_drop_int8` on RULER (`55.0%` vs `52.5%`).

---

## 5. One Million Tokens (`1,048,576`) on Apple Silicon

On **`Qwen4-35B-A3B`** at **`1,048,576` tokens**, the difference between flat $O(1)$ desk-surface memory and linear $O(T)$ growth becomes dramatic.

<figure class="mfig"><img src="/images/horizonkv-hkv/official-v030-1m-scaling.avif" alt="Official HorizonKV v0.3.0 1M-token Apple Silicon benchmark banner comparing peak GPU memory scaling and sync 83 ms spikes versus async 15.6 ms p99 decode latency" width="1200" height="581" loading="lazy" /><figcaption>Official HorizonKV v0.3.0 benchmark: 1,048,576-token GPU memory scaling and decode step latency (sync 82.96 ms p99 spikes vs. async staggered 15.60 ms p99). Source: <a href="https://github.com/ashhart/HKV" target="_blank" rel="noopener noreferrer">ashhart/HKV</a>.</figcaption></figure>

| Metric (`Qwen4-35B-A3B` @ `1,048,576` Tokens) | Stock Full KV | HorizonKV (`L4` NVMe) | Change / Factor |
| :--- | ---: | ---: | :--- |
| Active full-attention GPU KV | `25.00 GiB` | **`51.83 MiB`** | **`493.9×` smaller** |
| Total GPU cache state (incl. 30 SSM layers `61.55 MiB`) | `25.06 GiB` | **`113.38 MiB`** | Strictly bounded |
| Peak MLX GPU memory (prefill / post-probes) | `57.59 GiB` | **`31.31 / 32.19 GiB`** | **`-45.6%` / `-44.1%` (`-25.40 GiB`)** |
| Persistent Host RAM at block boundary | `0.00 GiB` | **`0.0000 GiB`** | $O(1)$ warehouse offload |
| Cold NVMe archive (`L4`) | `0.00 GiB` | `10.71 GiB` | Packed quantized blocks |
| 8-needle recall (`5%..95%`) / 2-hop (`674,085` tok apart) | — | **`8/8 (100.0%)` / `True`** | Absent-fact guard = `True` |
| Prefill throughput (`chunk=1024`) | `554.3 tok/s` | `436.4 tok/s` (`40m 03s`) | `78.7%` of Stock |
| Decode (`ri=32`, sync unstaggered) | `36.4 tok/s` (`ri=1`) | `76.31 tok/s`, `p50=10.75 ms`, `p99=82.96 ms` | Spikes on layer refreshes |
| **Decode (`ri=32`, async staggered double-buffer)** | `36.4 tok/s` (`ri=1`) | **`82.98 tok/s`**, `p50=11.60 ms`, **`p99=15.60 ms`** | **`2.28×` faster, `5.32×` lower p99** |
| Decode (`ri=16`, async staggered, 160 refreshes) | `36.4 tok/s` (`ri=1`) | **`80.27 tok/s`**, **`p99=15.71 ms`** | **`5.37×` lower p99 vs sync `84.43 ms`** |
| Decode (`ri=1`, sync every-step cadence) | `36.4 tok/s` | `12.7 tok/s` | Slower than Stock GPU |
| 1M cold session save / open / TTFT | ~`31m 32s` re-prefill | `8.81 s` / `14.94 ms` / **`859.1 ms`** | **`874.1 ms` total resume** |

By **staggering** async double-buffered NVMe prefetches—like a **warehouse runner fetching 1 layer per decode step ahead of time** so layers don't stampede the warehouse at once—HorizonKV achieves `80/80` prefetch hits (`0.003 ms` average wait) and erases the `83 ms` stop-the-world `p99` tail-latency spikes seen under naive synchronous refreshes.

---

## 6. `v0.8.0` FlashDecode, Zig `SBOX-8`, Encryption, Layerwise Prefill & Community Receipts

<figure class="mfig"><img src="/images/horizonkv-hkv/fig03-1m-context-and-speedups.svg" alt="Chart summarizing HorizonKV v0.8.0 fused FlashDecode speedups (8.47x to 35.1x), 65.6x to 65.8x Host RAM cuts, SBOX-8 4.81x to 5.27x cold query speedups, and AES-256-GCM Zig prefill overhead reduction" width="920" height="380" loading="lazy" /><figcaption>HorizonKV v0.8.0 and v0.4.0 systems speedups: fused Metal FlashDecode, disk-streamed .mbox Host RAM cuts, SBOX-8 cold query acceleration, and Zig AES-256-GCM overhead.</figcaption></figure>

### 6.1 `v0.8.0` Fused FlashDecode & Disk-Streamed `.mbox`
*(Measured on 113 unique repo Python/Zig code files, 0 wraps [no corpus looping], 32 unseen eval tokens, **`l4_frac=1.0`** [fraction of KV groups archived to L4; `1.0` = zero drops], `dropped_kv_tokens=0`)*

| Model / Architecture | Key `v0.8.0` vs. `v0.7.0` Jump | Quality (**KL Divergence** / **PPL** / Top-1) | Host RAM & Extra Disk |
| :--- | :--- | :--- | :--- |
| **`DeepSeek-Coder-V2-Lite` 16K MLA** (`stock_ppl=1.6115`, `4,387.50 MiB` Stock KV) | Direct rotated-space WHT scoring: `ri=1` `wht4` **`1.40×`** (`3.16 → 4.42 tok/s`), `wht3` **`1.45×`** (`3.25 → 4.71 tok/s`); `mla_res_wht4_ri16` hits `25.85 tok/s` | `mla_res_wht4_ri16`: KL cut **`21.2×`** (`0.048122 → 0.002270`), top-1 `31/32 → 32/32`; `mla_res_int8` (`ri=1`): KL cut **`3.40×`** (`0.001418 → 0.000417`) | **`0.00 MiB` Host RAM**, **`0 B` extra disk** |
| **`Qwen2.5-7B` 8K GQA** (`stock_ppl=20.1794`, `462.00 MiB` Stock KV) | Fused FlashDecode: `int8` **`8.47×`** (`3.30 → 27.96 tok/s`), `wht4` **`23.4×`** (`0.99 → 23.19 tok/s`), `wht3` **`24.6×`** (`0.96 → 23.57 tok/s`) | Matched `ri=1`: KL cut **`28.9%`** (`0.021208 → 0.015072`); `ri=16`: `0.137992 → 0.132169` (`4.2%`) | `.mbox` Host RAM **`65.6×` lower** (`27.54 → 0.42 MiB`) |
| **`Phi-3.5-mini` 8K 32-Head MHA** (`head_dim=96=(64,32)`, `1,024` groups, `stock_ppl=1.8715`, `3,168.00 MiB`) | Fused FlashDecode: `int8` **`15.5×`** (`0.44 → 6.83 tok/s`), `wht4` **`35.1×`** (`0.16 → 5.61 tok/s`), `wht3` `0.16 → 5.49 tok/s` | Matched `ri=1`: KL cut **`2.96×`** (`0.022502 → 0.007599`, `32/32` vs `30/32` top-1); **`ri=16` negative result:** pure-RoPE MHA drifts (`KL 0.173227` vs `0.115284` drop) | `.mbox` Host RAM **`65.8×` lower** (`190.94 → 2.90 MiB`) |

*(Here, **KL divergence** measures how closely the compressed model's next-token probability distribution matches Stock Full KV—lower is better—while **PPL [perplexity]** tracks overall prediction uncertainty.)*

### 6.2 Zig Native Core (`v0.4.0`), `SBOX-8`, 3-Tier Pareto & Live `AES-256-GCM`

| Experiment | Mode / Variant | Latency / Overhead | NVMe Index Read / Footprint | RAM / Accuracy |
| :--- | :--- | ---: | ---: | :--- |
| **`32L × 610K` MLA Cold Resume** (`20.94 GiB` fp16 eq., synthetic CPU lookup) | Flat `.mla.box` Python v0.3 | `1,849.5 ms` first | `1,343.82 MiB` read | — |
| | Flat `.mla.box` Zig `pread`+SIMD | `1,080.5 ms` (**`1.71×`**) | — | — |
| | **`SBOX-8` disk mode (Zig)** | **`384.3 ms`** (**`4.81×`**) | **`240.35 MiB`** (**`5.59×`**) | `0.00 MiB` RAM, **`256/256`** |
| | **`SBOX-8` RAM-index (Zig)** | **`381.1 / 339.2 ms`** (**`5.27×`**) | **`93.39 MiB`** (**`14.39×`**) | `167.96 MiB` RAM |
| **3-Tier Pareto** (`32L × 610K`, `SBOX-8`) | `nvme` / `auto (512 MiB)` / `ram_first (16 GiB)` | `450.3` / `419.3` / `282.1 ms` (`1.60×`) | `240.35` / `93.39` / `0.00 MiB` read | `0.00` / `167.96` / `12,373.95 MiB` RAM |
| **131K Live `AES-256-GCM`** (`Qwen4-35B-A3B`) | Python/OpenSSL → **Zig native** | Prefill **`+24.01% → +12.20% ± 1.02%`**; save **`2,031.1 → 744.6 ms` (`2.73×`)** | `+0.47%` NVMe footprint | Decode `p50` `13.03` vs `13.02 ms` (`+0.01 ms`), `75.85 tok/s`, `p99=17.19 ms`, `0/384` diffs, `5/5` tamper pass |

### 6.3 Zero-Calibration `layerwise` Prefill (`v0.5.0`) & DeepSeek-V3 `60L × 1M` (`v0.7.0`)

- **Layerwise Flash L4 Prefill (`horizonkv.prefill(..., mode="layerwise")`):**
  - `Qwen2.5-7B-Instruct-1M-4bit` (`32K` GQA, `l4_frac=1.0`): **`2,301.7 tok/s`** (**`114.5×`** vs streaming `20.1 tok/s`, **`1.09×`** vs Stock `2,105.1 tok/s`), `8/8` recall, `41.32 MiB` GPU KV (`43.4×` smaller than `1,792.00 MiB`), `0` dropped tokens, `0.34 MiB` Host RAM.
  - `DeepSeek-Coder-V2-Lite-4bit` (`16K` MLA): **`1,579.1 tok/s`** (**`30.1×`** vs streaming `52.4 tok/s`), `7/8` vs Stock `6/8`, `15.71 MiB` GPU KV (`275.0×` smaller than `4,320.00 MiB`), `0.00 MiB` Host RAM.
- **Projected `DeepSeek-V3` `60L × 1M` Cold Storage (`v0.7.0`):** Baseline `fp16` cold blocks take **`64.37 GiB`**. `int8` (`584 B/tok`, `1.97×`) drops `.blk` to `32.63 GiB` (`37.17 GiB` total); **`wht4`** (`296 B/tok`, `3.89×`) drops `.blk` to **`16.54 GiB`** (`21.08 GiB` total); **`wht3`** (`224 B/tok`, `5.14×`) drops `.blk` to **`12.52 GiB`** (`17.06 GiB` total)—all with `8/8` recall.
- **Anti-Saturation `N=500` Facts @ `64K` (`Meta-Llama-3.1-8B-Instruct`, legacy):** *(a harder 500-fact test designed so easy benchmarks don't all tie at 100%)* Teacher full-KV (`8,192 MiB`) scored `95.0%` (`19/20`, `19.37 s` / 20 probes). `HKV+L4-NVMe` (`56.6 MiB` GPU KV, `2,231.1 MiB` NVMe, `0.000 MiB` Host) matched **`95.0%` (`19/20`)** in `139.84 s` (`7.2×` slower). GPU-only eviction (`HKV` w/o L4, `H2O-int8`, `Stream-PyramidKV-int8`) collapsed to **`0.0%` (`0/20`)**.

### 6.4 Cross-Platform Community Receipts (Pre-`SBOX-8` Flat `.mla.box`, Synthetic MLA Lookup)

| Hardware / OS | Workload | GPU KV (Reduction) | Result / Notable Observation |
| :--- | :--- | ---: | :--- |
| **AMD Radeon RX 9070 XT `gfx1201`** (ROCm 7.2) | `610K × 60L` | `50.297 MiB` (`799.5×`) | `480/480` needles/spans, `0 B` Host RAM, `7,337.69 ms` mean query |
| **NVIDIA RTX 5070 12 GB** (Windows 11, `torch 2.11.0+cu128`) | `610K × 60L` | `50.228 MiB` (`800.6×`) | `480/480` needles/spans, `0 B` Host RAM, `6,853.23 ms` mean query; `v0.8.0` Windows suite: `198 passed, 56 skipped, 0 failed`, `16/16` native FlashDecode (`sm_120`, `21.4×` @ `16K`) |
| **NVIDIA Tesla T4** (Kaggle CUDA 13.0) | `128K × 32L` | `26.784 MiB` (`172.0×`) | Staggering cuts lookup `p99` **`10.48×`** (`3,089.06 → 294.63 ms`) |

---

## 7. Methodological Corrections, Known Discrepancies & Honest Caveats

One of the strongest signs of trustworthy systems engineering is documenting what *broke* or *didn't work*. HorizonKV's repository explicitly surfaces several caveats worth knowing before deploying:

1. **`v0.7.0 → v0.8.0` `can_flash` Bug Fix:** In `v0.7.0`, excluding `value_residual=True` from `can_flash` silently forced GQA/MHA residual arms to bypass `refresh_interval=16` and run at effective `ri=1`. `v0.8.0` fused residual merges into `palimpsest_flash_decode_int8_v4`, placing `ri=16` and `ri=1` on identical cadences—honestly exposing rotary centroid drift on pure-RoPE MHA (`Phi-3.5`) at `ri=16` (`KL 0.173227` vs `0.115284` drop) while confirming genuine `ri=1` wins (`2.96×` on `Phi-3.5`, `28.9%` on `Qwen2.5-7B`, `3.40×` on MLA) and the `21.2×` `ri=16` win on decoupled-RoPE MLA.
2. **Minor `README.md` Table-Count Drift:** The benchmark header states *"All 24 benchmark tables ... checked cell-by-cell by `scripts/verify_receipts.py`"* (matching `v0.9.0`), while the reproduction block lower down still says *"Verify all 22 README benchmark tables"* (stale text from an earlier release).
3. **`ClusteredBallBoxIndex` Exact Pruning Negative Result:** Real `Qwen4-35B-A3B` `QSAIndexer` keys exhibit high spectral effective rank—meaning keys spread their information across almost every direction (`56.09–73.22` out of `128`), so geometric boxes can't rule much out. Exact branch-and-bound prunes only **`0.02%–0.04%`** (`<0.5%`, `0.00%` temporal **QBox** [query-window bounding box]), despite `0` Higham UB violations and `>70%` pruning on low-rank synthetic data. Production paths therefore use approximate Dual-Channel fixed-budget selection plus Zero-Drop Moment Residuals.
4. **`wht4` Verbatim-Digit Tradeoff on Pure-RoPE GQA:** On `Qwen2.5-7B-1M` RULER `64K`, `hkv_v08_res_wht4` drops to **`47.5%`** versus `hkv_drop_int8`'s **`63.5%`** (Stock parity) because 4-bit quantization can occasionally swap a single digit in random 7-digit strings—even though it saves `1.51×` NVMe disk and matches Stock on LongBench v2 (`3/11`).
5. **External CUDA Hardware Scope:** Live `DeepseekV3ForCausalLM` parity on Apple Silicon `mps` used **synthetic random weights** in `float32`. End-to-end pretrained multi-billion-parameter CUDA LLM runs and multi-GPU vLLM cluster benchmarks remain external-hardware work.
6. **Security Boundaries (`SECURITY.md`):** `encrypt_l4=False` is the default. Per-record `epoch_floors` do **not** prevent whole-snapshot rollback attacks (that requires an external KMS monotonic counter or key rotation). CPython immutable buffers, active GPU KV tensors, and OS swap cannot be guaranteed physically zeroed from Python alone. Finally, the vLLM connector and `hkv tf` wrapper do **not** support encryption (they **fail closed**—refusing to run unencrypted rather than silently downgrading).
7. **Default `l4_frac=0.50` Trap on GQA:** Unless you explicitly pass **`l4_frac=1.0`**, half of `(layer, KV group)` pairs are unarchived and permanently discard evicted non-sink tokens (`dropped_kv_tokens`). Also note that unordered streaming GQA `L2 → L4` eviction allocates an `8 B/tok` $O(T)$ position map, which chronological `prefill(mode="layerwise")` avoids.
8. **Legacy Pre-`v0.2.1` Receipts:** Older reports (`phase9_deepseek_mla_receipt.json`, `phase8_qwen3_30b_moe_receipt.json`, and `phase7_*`) predate `v0.2.1` / `v0.4.0` / `v0.8.0` fixes and use precomputed **tomography** (precomputed offline key/value probing)—always separate them from current `v0.8.0`/`v0.9.0` measurements.

---

## Glossary of Terms & Acronyms

| Category | Term / Acronym | Plain-Language Meaning |
| :--- | :--- | :--- |
| **Units & Metrics** | **`MiB` / `GiB` / `KiB`** | Binary memory units ($2^{20}$ / $2^{30}$ / $2^{10}$ bytes). |
| | **`tok/s`** | Tokens processed or generated per second. |
| | **`TTFT`** | Time to First Token — wait before the first reply token appears. |
| | **`p50` / `p99`** | Median (`p50`) and 99th-percentile (`p99`) tail latency per decode step. |
| | **`top-1`** | Whether the single highest-probability predicted token matches the baseline. |
| | **`KL` / `PPL`** | **Kullback-Leibler divergence** (probability drift vs. Stock; lower is better) and **Perplexity** (prediction uncertainty). |
| **Formats & Quantization** | **`fp16` / `bf16` / `int8`** | 16-bit float, Brain Float 16, and 8-bit integer storage formats. |
| | **`wht4` / `wht3`** | 4-bit / 3-bit quantized KV formats after Walsh-Hadamard rotation. |
| | **`RHT` / `WHT` / `FWHT`** | Randomized / Fast Walsh-Hadamard Transform (orthogonal rotation to spread outliers). |
| | **`SIMD`** | Single Instruction, Multiple Data — parallel CPU vector math. |
| | **`.xq`** | Compact `132 B/key` SIMD-friendly screening index file used by Zig radix search. |
| **Compute & Backends** | **`CUDA` / `ROCm` / `HIP`** | GPU compute platforms for NVIDIA (`CUDA`) and AMD (`ROCm` / `HIP`). |
| | **`MLX` / `MPS`** | Apple Silicon ML array framework (`MLX`) and PyTorch Metal backend (`MPS`). |
| | **`sm_120` / `gfx1201`** | GPU shader architectures: NVIDIA Blackwell (`RTX 5070`) and AMD RDNA 4 (`RX 9070 XT`). |
| | **`FlashDecode` / `Split-K`** | Attention kernel splitting long contexts across GPU blocks/warps and merging via online log-sum-exp. |
| **Security & Systems** | **`NVMe`** | Non-Volatile Memory Express — high-speed SSD interface. |
| | **`AEAD` / `AES-256-GCM`** | Authenticated Encryption with Associated Data using 256-bit AES-GCM (confidentiality + tamper check). |
| | **`HKDF-SHA256` / `HMAC-SHA256`** | Cryptographic key-derivation function and message authentication code based on SHA-256. |
| | **`KMS`** | Key Management Service (external service for monotonic counters or key rotation). |
| | **`POSIX` / `pread` / `mmap`** | Standard OS I/O APIs: positional disk reads (`pread`) and memory-mapped files (`mmap`). |
| | **`CLI` / `PR` / `CI` / `C99`** | Command-Line Interface, Pull Request, Continuous Integration, and the C99 ABI standard. |

---

## 8. Quickstart: Install, Python API & CLI

```bash
# Standard installation (or latest git main)
pip install horizonkv
# pip install git+https://github.com/ashhart/HKV.git

# Optional extras: Apple Silicon dev + crypto, or CUDA FlashDecode
pip install -c constraints-apple-silicon.txt -e ".[dev,crypto]"
pip install -e ".[cuda]"
```

```python
import horizonkv

horizonkv.attach(
    model,
    nvme_dir="/tmp/hkv_l4",
    l4_frac=1.0,           # IMPORTANT: default is 0.50 on GQA; set 1.0 to avoid dropped_kv_tokens
    value_residual=True,   # opt-in Zero-Drop Value Moment Residual
    cold_quant="wht4",     # "int8" (default, best verbatim digits), "wht4", or "wht3"
    encrypt_l4=True,       # optional AES-256-GCM AEAD + crypto-shredding on close()
    sector_align=True,     # O_DIRECT / aligned NVMe I/O
)

# Zero-calibration chronological prefill (eliminates O(T) GQA position map)
horizonkv.prefill(model, doc_ids, cache, mode="auto")
```

Common CLI commands (`hkv`):

```bash
hkv info                                         # Inspect backend, native Zig core & GPU support
hkv run                                          # Run single-prompt inference with L4 offload
hkv chat                                         # Interactive long-context chat session
hkv serve                                        # Local API server
hkv wrap                                         # Wrap an existing CLI workload
hkv tf                                           # TensorFold cold-tier wrapper (unencrypted)
hkv verify-handoff <dir> --reference <ref_dir>   # Verify cross-engine session SHA-256 integrity
```

<p class="mfig-source-note"><span class="mfig-source-label">ALL PRIMARY SOURCES</span> <a href="https://github.com/ashhart/HKV" target="_blank" rel="noopener noreferrer">ashhart/HKV (GitHub)</a> · <a href="https://github.com/ashhart/HKV/releases/tag/v0.9.0" target="_blank" rel="noopener noreferrer">HorizonKV v0.9.0 Release</a> · <a href="https://github.com/ashhart/HKV/blob/main/TECHNICAL_REPORT.md" target="_blank" rel="noopener noreferrer">TECHNICAL_REPORT.md</a> · <a href="https://github.com/ashhart/HKV/blob/main/SECURITY.md" target="_blank" rel="noopener noreferrer">SECURITY.md</a> · <a href="https://github.com/ashhart/HKV/blob/main/SESSION_FORMAT.md" target="_blank" rel="noopener noreferrer">SESSION_FORMAT.md</a> · <a href="https://github.com/ashhart/HKV/blob/main/WINDOWS.md" target="_blank" rel="noopener noreferrer">WINDOWS.md</a> · <a href="https://github.com/ashhart/TensorFold/pull/12429" target="_blank" rel="noopener noreferrer">ashhart/TensorFold PR #12429</a> · <a href="https://arxiv.org/abs/2404.06654" target="_blank" rel="noopener noreferrer">RULER: What's the Real Context Size of Your Long-Context Language Models?</a> · <a href="https://arxiv.org/abs/2412.15204" target="_blank" rel="noopener noreferrer">LongBench v2: Towards Deeper Understanding and Reasoning on Realistic Long-context Multitasks</a> · <a href="https://arxiv.org/abs/2504.19874" target="_blank" rel="noopener noreferrer">TurboQuant: Online Vector Quantization with Near-optimal Distortion Rate</a> · <a href="https://arxiv.org/abs/2406.03482" target="_blank" rel="noopener noreferrer">QJL: 1-Bit Quantized JL Transform for KV Cache Quantization with Zero Overhead</a> · <a href="https://arxiv.org/abs/2404.00456" target="_blank" rel="noopener noreferrer">QuaRot: Outlier-Free 4-Bit Inference in Rotated LLMs</a> · <a href="https://arxiv.org/abs/2401.18079" target="_blank" rel="noopener noreferrer">KVQuant: Towards 10 Million Context Length LLM Inference with KV Cache Quantization</a> · <a href="https://arxiv.org/abs/2409.10516" target="_blank" rel="noopener noreferrer">RetrievalAttention: Accelerating Long-Context LLM Inference via Vector Retrieval</a> · <a href="https://arxiv.org/abs/2410.16179" target="_blank" rel="noopener noreferrer">MagicPIG: LSH Sampling for Efficient LLM Generation</a> · <a href="https://arxiv.org/abs/2410.05076" target="_blank" rel="noopener noreferrer">TidalDecode: Fast and Accurate LLM Decoding with Position Persistent Sparse Attention</a> · <a href="https://arxiv.org/abs/2407.00079" target="_blank" rel="noopener noreferrer">Mooncake: A KVCache-centric Disaggregated Architecture for LLM Serving</a> · <a href="https://arxiv.org/abs/2504.09936" target="_blank" rel="noopener noreferrer">KeepKV: Eliminating Output Perturbation in KV Cache Compression for Efficient LLMs Inference</a> · <a href="https://arxiv.org/abs/2511.11907" target="_blank" rel="noopener noreferrer">KVSwap: Disk-aware KV Cache Offloading for Long-Context On-device Inference</a> · <a href="https://www.alphaxiv.org/abs/2612.qcc" target="_blank" rel="noopener noreferrer">QCC-Transformer: bounded KV caching for long-context inference</a> · <a href="https://github.com/Marchematics/qcc-transformer" target="_blank" rel="noopener noreferrer">Marchematics/qcc-transformer</a></p>
