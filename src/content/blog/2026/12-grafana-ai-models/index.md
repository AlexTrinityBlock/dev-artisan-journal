---
title: "Grafana Open-Weight AI Models: Inside O11y-1 Flash and the Gavel-1 Decision Judge Family"
description: "A deep-dive technical teardown of Grafana Labs' open-weight AI models—the 27B O11y-1 Flash observability VLM (81.3% Pass^3 on o11y-bench 1.1) and the Gavel-1 noncausal decision judge family (Gavel-1, Gavel-1 Flash 5B, Gavel-1 Nano 2B)—including LoRA/KL training recipes, FP8 block quantization, JudgeBench evaluation, and vLLM + mcp-grafana deployment."
pubDate: 2026-12-12T08:48:34+01:00
category: "AI Engineering"
tags: ["Grafana", "Open-Weight Models", "Observability", "AI Agents", "vLLM", "MCP"]
author: "Alex.Hsiao"
readTime: "11 min read"
cardImage: "./cover.webp"
cardImageAlt: "Grafana AI models official hero visual featuring O11y-1 Flash and Gavel-1 observability topology"
---

On December 10, 2026, Grafana Labs released its first generation of purpose-built AI models under two complementary tracks: **O11y-1 Flash**, an open-weight 27B vision-language model (Apache 2.0) built to execute observability workflows on your own infrastructure, and **Gavel-1**, a family of noncausal decision models built to grade AI agent sessions without generating a single token of prose. Together, they address the two halves of production agentic engineering: **doing the work reliably** across metrics, logs, traces, and dashboards, and **verifying that the agent actually did what the user asked**—affordably and privately.

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://grafana.com/ai/models/" target="_blank" rel="noopener noreferrer">Grafana AI Models Hub</a> · <a href="https://grafana.com/blog/introducing-grafana-o11y-1-flash/" target="_blank" rel="noopener noreferrer">Introducing Grafana O11y-1 Flash: an open weight model for OSS observability</a> · <a href="https://grafana.com/blog/introducing-gavel-1/" target="_blank" rel="noopener noreferrer">Introducing Grafana Gavel-1: a decision model for observing your AI agents in Grafana Cloud and beyond</a> · <a href="https://huggingface.co/grafanalabs/o11y-1-flash" target="_blank" rel="noopener noreferrer">grafanalabs/o11y-1-flash (Hugging Face)</a> · <a href="https://huggingface.co/grafanalabs/gavel-1-flash" target="_blank" rel="noopener noreferrer">grafanalabs/gavel-1-flash (Hugging Face)</a></p>

## The Dual-Loop Architecture: Action + Judgement

Most teams deploying observability agents rely on general-purpose frontier APIs for both **execution** (writing PromQL/LogQL, building dashboards, correlating Tempo traces) and **evaluation** (LLM-as-a-judge checks on agent transcripts). That pairing creates two bottlenecks: general models struggle with multi-step Grafana tool schemas at smaller parameter counts, while commercial frontier judges cost too much and leak sensitive telemetry transcripts outside the VPC when scoring 100% of production sessions.

Grafana Labs splits the problem into two specialized model families that form a closed operational loop:

<figure class="mfig-fig">
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 340" width="800" height="340" role="img" aria-label="Dual-loop architecture connecting O11y-1 Flash action loop and Gavel-1 evaluation loop" style="background:#F0EFEB;font-family:Inter,system-ui,-apple-system,sans-serif;width:100%;height:auto;display:block">
    <defs>
      <marker id="gfm-arr" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M1,1.5 L7,4 L1,6.5" fill="none" stroke="#1C1C1A" stroke-width="1.2" stroke-linejoin="round"/>
      </marker>
    </defs>
    <rect x="16" y="16" width="768" height="308" fill="none" stroke="#DEDDD6" stroke-width="0.8"/>
    <text x="32" y="40" font-size="10" font-weight="700" letter-spacing="0.1em" fill="#1C1C1A">01 // ACTION LOOP: O11Y-1 FLASH (27B VLM · APACHE 2.0)</text>
    <line x1="32" y1="48" x2="768" y2="48" stroke="#DEDDD6" stroke-width="0.7"/>
    <rect x="32" y="66" width="136" height="68" fill="#F0EFEB" stroke="#4A4944" stroke-width="0.9"/>
    <text x="44" y="86" font-size="8.5" font-weight="600" letter-spacing="0.08em" fill="#8F8E88">TRIGGER</text>
    <text x="44" y="103" font-size="11.5" font-weight="700" fill="#1C1C1A">Alert / Prompt</text>
    <text x="44" y="120" font-size="9.5" fill="#4A4944">Dashboard or RCA</text>
    <line x1="168" y1="100" x2="204" y2="100" stroke="#1C1C1A" stroke-width="1.1" marker-end="url(#gfm-arr)"/>
    <rect x="206" y="62" width="176" height="76" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="1.0"/>
    <text x="218" y="82" font-size="8.5" font-weight="600" letter-spacing="0.08em" fill="#8F8E88">OPEN-WEIGHT AGENT</text>
    <text x="218" y="100" font-size="12" font-weight="700" fill="#F0EFEB">O11y-1 Flash (27B)</text>
    <text x="218" y="117" font-size="9.5" fill="#C6C5BF">vLLM · BF16 or FP8 (30.9 GB)</text>
    <text x="218" y="130" font-size="8.5" fill="#8F8E88">81.3% Pass^3 · o11y-bench 1.1</text>
    <line x1="382" y1="100" x2="418" y2="100" stroke="#1C1C1A" stroke-width="1.1" marker-end="url(#gfm-arr)"/>
    <rect x="420" y="66" width="150" height="68" fill="#F0EFEB" stroke="#4A4944" stroke-width="0.9"/>
    <text x="432" y="86" font-size="8.5" font-weight="600" letter-spacing="0.08em" fill="#8F8E88">TOOL PROTOCOL</text>
    <text x="432" y="103" font-size="11.5" font-weight="700" fill="#1C1C1A">mcp-grafana</text>
    <text x="432" y="120" font-size="9.5" fill="#4A4944">PromQL · LogQL · Tempo</text>
    <line x1="570" y1="100" x2="606" y2="100" stroke="#1C1C1A" stroke-width="1.1" marker-end="url(#gfm-arr)"/>
    <rect x="608" y="66" width="160" height="68" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1.1"/>
    <text x="620" y="86" font-size="8.5" font-weight="600" letter-spacing="0.08em" fill="#8F8E88">ARTIFACT</text>
    <text x="620" y="103" font-size="11.5" font-weight="700" fill="#1C1C1A">Session Trace</text>
    <text x="620" y="120" font-size="9.5" fill="#4A4944">User / Agent / Tool log</text>
    <path d="M688,134 L688,158 L545,158 L545,202 L138,202 L138,211" fill="none" stroke="#1C1C1A" stroke-width="1.1" stroke-dasharray="4 3" marker-end="url(#gfm-arr)"/>
    <rect x="556" y="148" width="124" height="18" fill="#F0EFEB"/>
    <text x="618" y="161" text-anchor="middle" font-size="8.5" font-weight="600" letter-spacing="0.06em" fill="#4A4944">SESSION TRACE INPUT</text>
    <text x="32" y="182" font-size="10" font-weight="700" letter-spacing="0.1em" fill="#1C1C1A">02 // EVALUATION LOOP: GAVEL-1 DECISION MODELS (NO TEXT GENERATION)</text>
    <line x1="32" y1="190" x2="532" y2="190" stroke="#DEDDD6" stroke-width="0.7"/>
    <rect x="32" y="212" width="212" height="76" fill="#F0EFEB" stroke="#4A4944" stroke-width="0.9"/>
    <text x="44" y="231" font-size="8.5" font-weight="600" letter-spacing="0.08em" fill="#8F8E88">TIERED DECISION JUDGES</text>
    <text x="44" y="248" font-size="11" font-weight="700" fill="#1C1C1A">Gavel-1 Nano (2B) · 37.7</text>
    <text x="44" y="264" font-size="11" font-weight="700" fill="#1C1C1A">Gavel-1 Flash (5B) · 64.2</text>
    <text x="44" y="280" font-size="9.5" fill="#4A4944">Gavel-1 (27B Cloud) · 88.2</text>
    <line x1="244" y1="250" x2="284" y2="250" stroke="#1C1C1A" stroke-width="1.1" marker-end="url(#gfm-arr)"/>
    <rect x="286" y="216" width="188" height="68" fill="#F0EFEB" stroke="#4A4944" stroke-width="0.9"/>
    <text x="298" y="236" font-size="8.5" font-weight="600" letter-spacing="0.08em" fill="#8F8E88">SINGLE FORWARD PASS</text>
    <text x="298" y="253" font-size="11.5" font-weight="700" fill="#1C1C1A">3-Class Readout Head</text>
    <text x="298" y="270" font-size="9.5" fill="#4A4944">P(fail) · P(partial) · P(pass)</text>
    <line x1="474" y1="250" x2="514" y2="250" stroke="#1C1C1A" stroke-width="1.1" marker-end="url(#gfm-arr)"/>
    <rect x="516" y="212" width="252" height="76" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1.1"/>
    <text x="528" y="231" font-size="8.5" font-weight="600" letter-spacing="0.08em" fill="#8F8E88">QUALITY GATE · P(PASS) &gt;= 0.5</text>
    <text x="528" y="249" font-size="11" font-weight="700" fill="#1C1C1A">Pass → Auto-Cleared</text>
    <text x="528" y="266" font-size="11" font-weight="700" fill="#4A4944">Fail / Partial → Human Review</text>
    <text x="528" y="281" font-size="8.5" fill="#8F8E88">338 ms median (Flash, 11k tok, B200)</text>
    <text x="32" y="312" font-size="8.5" font-weight="500" letter-spacing="0.08em" fill="#8F8E88">ARCHITECTURE // GRAFANA OPEN-WEIGHT OBSERVABILITY + AGENT EVALUATION PIPELINE</text>
  </svg>
  <figcaption>
    <span class="mfig-fig-title">FIG 01 // Dual-Loop Observability &amp; Agent Evaluation Pipeline</span>
    <span class="mfig-fig-sub">O11y-1 Flash executes tool-based telemetry workflows via mcp-grafana, while the Gavel-1 family scores captured session traces in a single noncausal forward pass.</span>
  </figcaption>
</figure>

## Complete Model Matrix at a Glance

Grafana Labs ships four open-weight artifacts on Hugging Face under **Apache 2.0**, alongside a larger 27B cloud-hosted judge in Private Preview on Grafana Cloud Agent Observability:

<style>
.gfm-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px;margin:1.5rem 0}
.gfm-card{background:var(--mono-card-bg,#F0EFEB);border:1px solid var(--mono-grid,#DEDDD6);padding:16px 18px;border-radius:6px}
.gfm-card--dark{background:#1C1C1A;color:#F0EFEB;border-color:#1C1C1A}
.gfm-tag{font-family:var(--mono-mono-font,monospace);font-size:10px;font-weight:700;letter-spacing:.1em;color:var(--mono-muted,#8F8E88);text-transform:uppercase;margin-bottom:6px}
.gfm-card--dark .gfm-tag{color:#B0AFA9}
.gfm-title{font-size:16px;font-weight:700;margin:0 0 6px;letter-spacing:-.01em}
.gfm-meta{font-size:13px;line-height:1.55;margin:0;color:var(--mono-l2,#4A4944)}
.gfm-card--dark .gfm-meta{color:#C6C5BF}
.gfm-kpi{font-family:var(--mono-mono-font,monospace);font-size:12px;font-weight:700;margin-top:10px;padding-top:8px;border-top:1px solid var(--mono-grid,#DEDDD6)}
.gfm-card--dark .gfm-kpi{border-top-color:#2E2D29;color:#F0EFEB}
</style>
<div class="gfm-grid">
  <div class="gfm-card gfm-card--dark">
    <div class="gfm-tag">Action VLM · Apache 2.0</div>
    <div class="gfm-title">O11y-1 Flash (BF16 &amp; FP8)</div>
    <p class="gfm-meta">27B vision-language model fine-tuned from <code>Qwen3.8-27B</code>. Builds dashboards, writes PromQL/LogQL/TraceQL, and investigates incidents via <code>mcp-grafana</code>. FP8 checkpoint shrinks footprint to ~30.9 GB for single-GPU serving.</p>
    <div class="gfm-kpi">81.3% Pass^3 (o11y-bench 1.1) · 262k ctx</div>
  </div>
  <div class="gfm-card">
    <div class="gfm-tag">Judge · Private Preview (Cloud)</div>
    <div class="gfm-title">Gavel-1 (27B)</div>
    <p class="gfm-meta">Largest noncausal decision model, hosted in Grafana Cloud Agent Observability. Trained to catch subtle hallucinations and unsupported claims without generating text.</p>
    <div class="gfm-kpi">88.2 JudgeBench · 1.1 s / judgement · 1/4 Haiku 5.5 cost</div>
  </div>
  <div class="gfm-card">
    <div class="gfm-tag">Judge · Apache 2.0</div>
    <div class="gfm-title">Gavel-1 Flash (4.67B)</div>
    <p class="gfm-meta">Fine-tuned from <code>perplexity-ai/pplx-decider-flash-v1.3</code> (<code>Qwen3.5-4B</code> backbone). Fits in ~18 GiB BF16 at full 32,768-token context on a single 24 GB GPU.</p>
    <div class="gfm-kpi">64.2 JudgeBench · 338 ms median (11k tok, B200)</div>
  </div>
  <div class="gfm-card">
    <div class="gfm-tag">Triage Judge · Apache 2.0</div>
    <div class="gfm-title">Gavel-1 Nano (2.21B)</div>
    <p class="gfm-meta">Fine-tuned from <code>vllm-sr/d3-nano</code> (<code>Qwen3.5-2B</code> backbone). Built for high-throughput triage on a 12 GB GPU; not a standalone gate (passes 45% of bad sessions).</p>
    <div class="gfm-kpi">37.7 JudgeBench · 12 GB GPU minimum</div>
  </div>
</div>

---

## Part 1: O11y-1 Flash — 27B Open-Weight Observability Agent

**O11y-1 Flash** is a 27-billion-parameter vision-language conditional generation model fine-tuned from Alibaba's `Qwen/Qwen3.8-27B`. Rather than training a model from scratch on raw documentation, Grafana Labs distilled working agent trajectories from internal runs of **Grafana Assistant** over synthetic observability environments.

<figure class="mfig-fig">
  <img src="/images/grafana-ai-models/fig01-o11y-1-flash-summary.avif" width="1200" height="675" alt="Grafana O11y-1 Flash benchmark summary showing 81.3% Pass^3 on o11y-bench 1.1 and 104x fewer parameters than Kimi-K3" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">FIG 02 // Grafana O11y-1 Flash Benchmark Summary</span>
    <span class="mfig-fig-sub">81.3% Pass^3 (52/64 tasks solved across all 3 attempts) on o11y-bench 1.1, matching Kimi-K3 (2.8T total / 104B active) with 104x fewer total parameters. Source: Grafana Labs.</span>
  </figcaption>
</figure>

### Training Data & Trajectory Curation

The supervised dataset comprises **11,976 training examples** (11,568 text-only + 408 multimodal with image inputs) and **790 validation examples** (760 text-only + 30 with images) across **65 held-out scenarios**. Crucially, training and validation are partitioned by **entire scenario** rather than individual turns so the model cannot memorize multi-step workflows across splits.

Every example pairs the full preceding conversation, tool definitions, tool calls/results, and visual tool outputs with one target assistant turn—with **thinking-mode reasoning preserved**. Unsupported or overlength examples (exceeding 131,072 tokens) are rejected outright rather than silently truncated.

### LoRA + Dual Forward-KL Regularization

To adapt `Qwen3.8-27B` for multi-step Grafana tool use without destroying its general reasoning or vision capabilities, Grafana Labs froze the vision encoder and applied **LoRA (`r=16`, `alpha=32`, `dropout=0.05`)** across both full-attention projections (`q_proj`, `k_proj`, `v_proj`, `o_proj`) and Gated DeltaNet linear-attention projections (`in_proj_qkv`, `in_proj_z`, `out_proj`). Training ran for **1 epoch (499 optimizer updates)** on **6 × NVIDIA B200** GPUs using Axolotl and DeepSpeed ZeRO-3 with CPU parameter offload at 131,072-token context length.

What makes the recipe stand out is its **dual forward-KL regularization** against the frozen base model:

```text
loss = completion cross-entropy
     + 0.05 × mean prefix KL(Base || fine-tuned model)
     + 0.10 × mean response KL(Base || fine-tuned model)
```

Here, the *prefix* is the model's internal reasoning block before the terminal answer or tool call, while the *response* is the actual answer or tool-call payload. Applying a stronger KL penalty (`0.10` vs `0.05`) on the response keeps tool-call formatting and general capability anchored to `Qwen3.8-27B`. On general benchmarks, O11y-1 Flash scores **79.0 on IFBench** (vs. 79.5 base) and **30.2 on HLE** (vs. 30.8 base)—virtually zero regression.

### o11y-bench 1.1 Performance & Effort Trade-offs

On [o11y-bench 1.1](https://o11ybench.ai/leaderboard/) (64 tasks × 3 attempts = 192 trials per configuration, graded by `claude-haiku-5-5@high`), the strict metric **Pass^3** requires a task to pass **all three attempts** with a perfect 1.0 reward:

| Model | Effort | Pass^3 | Pass@3 | Passing Attempts | Mean Reward | Timeouts |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Qwen3.8-27B | Low | 41/64 (64.1%) | 61/64 (95.3%) | 155/192 (80.7%) | 0.9087 | 5 |
| Qwen3.8-27B | High | 39/64 (60.9%) | 56/64 (87.5%) | 147/192 (76.6%) | 0.8597 | 9 |
| O11y-1 Flash | Medium | 47/64 (73.4%) | **64/64 (100%)** | 169/192 (88.0%) | 0.9500 | **0** |
| **O11y-1 Flash** | **High** | **52/64 (81.3%)** | 63/64 (98.4%) | **176/192 (91.7%)** | **0.9721** | **0** |

Notice two subtle engineering details in the category breakdown:

- **Zero timeouts:** Base `Qwen3.8-27B` suffered 5 timeouts at low effort and 9 at high effort; O11y-1 Flash hit **0 timeouts** at both medium and high effort.
- **Effort isn't monotonic:** High effort dominates **Investigation (10/11)**, **Traces/Tempo (10/13, 2× base)**, and **Metrics/Prometheus (14/17)**, whereas Medium effort actually wins on **Dashboards (5/7 vs. 3/7)** and achieves **100% Pass@3 (64/64)**.
- **Leaderboard standing:** Against the December 4, 2026 o11y-bench 1.1 snapshot, 81.3% Pass^3 places O11y-1 Flash at **#24 overall** and **#2 among open-weight configurations** (behind Muse Spark Open at 85.9%), tying **Kimi K3 (max)**, **Mistral Large 4.0 (high)**, **GLM-5.3 (max)**, and **DeepSeek V4.1 Flash 1017 (max)** while ranking ahead of them on Pass@3 tie-breaking (98.4%).

### Data-Free FP8 Block Quantization (`o11y-1-flash-fp8`)

For single-GPU deployment, Grafana Labs released `grafanalabs/o11y-1-flash-fp8`, which compresses the checkpoint to **~30.9 GB** (55.6% of BF16) using **data-free block-wise FP8 (`float8_e4m3fn`, `128 × 128` blocks, dynamic activations)**—reproducing the exact `quantization_config` of `Qwen/Qwen3.8-27B-FP8`.

Crucially, **407 linear weights** (Gated DeltaNet, full attention, and MLP layers) are quantized to FP8 with BF16 `weight_scale_inv` tensors, while **792 sensitive tensors remain byte-identical in BF16**: the entire vision tower, embeddings, `lm_head`, RMSNorm weights, Gated DeltaNet gating/state parameters, and the MTP speculative decoding head (`mtp.fc`). Across 55,108 teacher-forced response tokens from o11y-bench 1.1, FP8 achieves **98.5% Top-1 agreement** with BF16 (98.6% on tool-call turns) with only `+0.0019` per-token NLL delta.

### Serving O11y-1 Flash with vLLM and `mcp-grafana`

To run O11y-1 Flash FP8 on a single 96 GB GPU (e.g., RTX PRO 6000 Blackwell—weights occupy ~29 GiB, leaving ~54 GiB for KV cache at full 262,144-token context):

```sh
vllm serve grafanalabs/o11y-1-flash-fp8 \
  --tensor-parallel-size 1 \
  --reasoning-parser qwen3 \
  --enable-auto-tool-choice --tool-call-parser qwen3_xml \
  --speculative-config '{"method": "qwen3_next_mtp", "num_speculative_tokens": 3}' \
  --max-model-len 262144 --enable-prefix-caching
```

Pair it with the official [Grafana MCP server](https://github.com/grafana/mcp-grafana) (`uvx mcp-grafana`) using a narrowly scoped `GRAFANA_SERVICE_ACCOUNT_TOKEN` to expose dashboards, Prometheus, Loki, Tempo, and Grafana Incident tools to your agent runtime.

---

## Part 2: Gavel-1 — Noncausal Decision Models for Agent Evaluation

Even strong agents fail quietly: they cite a metric that wasn't returned, hallucinate a span duration, or declare a task complete when a dashboard panel is empty. Running a commercial frontier LLM to grade every production agent trace is slow and expensive—and sends internal operational data to third-party APIs.

**Grafana Gavel-1** solves this by replacing generative LLM-as-a-judge prompts with **noncausal decision models**. Built on Perplexity's `pplx-decider` architecture (and `d3-nano` from the vLLM Semantic Router team), Gavel-1 has **no language-model head and generates zero text**. Instead, the backbone reads the entire session transcript with **noncausal full attention** in a single forward pass, and a lightweight readout head outputs calibrated probabilities for three outcomes: `0: Fail`, `1: Partial`, and `2: Pass`.

<figure class="mfig-fig">
  <img src="/images/grafana-ai-models/fig02-gavel-1-summary.avif" width="1200" height="675" alt="Grafana Gavel-1 benchmark summary showing 88.2 JudgeBench score, up to 4x cost-effectiveness, and 4x faster judgement than Haiku 5.5" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">FIG 03 // Grafana Gavel-1 Performance vs. Claude Haiku 5.5</span>
    <span class="mfig-fig-sub">Gavel-1 (27B, Grafana Cloud Private Preview) reaches 88.2 on JudgeBench at 1.1 s per judgement—4x faster and up to 4x more cost-effective than Claude Haiku 5.5 (66.0 at 4.5 s). Source: Grafana Labs.</span>
  </figcaption>
</figure>

### JudgeBench Results & Cost-Efficiency Curve

Grafana evaluated the Gavel-1 family on **Grafana JudgeBench**, a held-out internal test set of **538 synthetic agent sessions across 94 unseen tasks** (354 bad sessions + 184 good sessions). Score is defined as `(good sessions passed %) − (bad sessions passed %)`, where 0 is random guessing and 100 is perfection:

| Judge Model | Size | Availability | JudgeBench Score (90% CI) | Notes |
| --- | ---: | --- | ---: | --- |
| **Gavel-1** | 27B | Grafana Cloud (Private Preview) | **88.2** [84.9, 91.3] | 1.1 s latency; ~75% evaluation spend savings |
| Claude Haiku 5.5 | — | Commercial API | 66.0 [61.4, 70.7] | 4.5 s latency; 100% baseline cost |
| **Gavel-1 Flash** | 4.67B | **Open Weight (Apache 2.0)** | **64.2** [58.7, 69.1] | Statistically tied with Haiku 5.5 (−1.8 [−8.8, +4.9]); 338 ms median |
| Jev 1.14 | — | Commercial API | 60.6 [55.4, 65.9] | — |
| **Gavel-1 Nano** | 2.21B | **Open Weight (Apache 2.0)** | **37.7** [32.7, 42.0] | High-speed triage only; passes 45% of bad sessions |
| `pplx-decider-flash-v1.3` (base) | 5B | Open Weight | 32.0 [28.0, 36.0] | Passes 67% of bad sessions before Grafana fine-tuning |

<figure class="mfig-fig">
  <img src="/images/grafana-ai-models/fig03-gavel-1-cost-vs-score.avif" width="1200" height="675" alt="Scatter plot comparing JudgeBench test score against relative cost per 1,000 judgements for Gavel-1 Nano, Gavel-1 Flash, Gavel-1, Jev 1.14, and Haiku 5.5" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">FIG 04 // Cost vs. Accuracy on Grafana JudgeBench (538 Sessions)</span>
    <span class="mfig-fig-sub">Fine-tuning boosts Gavel-1 Flash by +32.2 points over Decider Flash 1.3 to match Claude Haiku 5.5 at ~4% relative cost, while Gavel-1 (27B) reaches 88.2 at 1/4 the cost of Haiku 5.5. Source: Grafana Labs.</span>
  </figcaption>
</figure>

### Training Recipe: Cross-Entropy + Brier Score + Weight Blending

Gavel-1 Flash (`perplexity-ai/pplx-decider-flash-v1.3` / `Qwen3.5-4B` backbone) was trained on just **337 synthetic sessions from 61 tasks** (1,126 examples across truncation lengths and answer formats), using LoRA (`r=16, alpha=32`) plus the 255-row readout head on a single NVIDIA B200 for **50 optimizer steps**.

Two design choices stand out in both Gavel-1 Flash and Gavel-1 Nano:

1. **Calibration-aware loss:** `loss = cross-entropy (label smoothing 0.05) + 0.5 × Brier score`. Adding the Brier score directly penalizes overconfident misclassifications, improving probability ranking for human-review queues.
2. **Weight blending:** Instead of deploying 100% of the fine-tuned delta, Grafana blends the merged weights **60% of the way** from the base model to the trained model for Flash (and **50%** for Nano). As a result, Gavel-1 Flash retains its general judging capability on **S1MB (135 public judging benchmarks)**: **63.6** vs. 63.0 for the base model.

### Running Gavel-1 Flash Locally

Because Gavel-1 Flash runs a single forward pass with no autoregressive decoding, there is **no KV cache to size** at inference time. At full 32,768-token context in BF16, it requires **~18 GiB VRAM** (weights are 8.6 GiB), fitting comfortably on a **24 GB GPU** and scoring an 11,000-token session in **338 ms** on a B200.

```python
import sys
from pathlib import Path
from huggingface_hub import snapshot_download

checkpoint = Path(snapshot_download("grafanalabs/gavel-1-flash"))
sys.path.insert(0, str(checkpoint / "source" / "src"))
from pplx_decider import Decider

judge = Decider.from_pretrained(checkpoint, device="cuda", locate=False)
response = judge.decide({"state": session_transcript, "questions": {"outcome": OUTCOME}})
probs = response["answers"]["outcome"]["probabilities"]  # "0": fail, "1": partial, "2": pass
flag_for_review = probs["2"] < 0.5
```

### Practical Caveats from the Model Cards

Grafana Labs is refreshingly transparent about limitations:

- **Not a standalone gate:** Gavel-1 Flash still passes **27% of bad sessions** (and 13 of 42 "looks-complete-but-unsupported" trap sessions) while failing **9% of good sessions**. Gavel-1 Nano passes **45% of bad sessions**. Use them to **prioritize human review queues**, and calibrate your `P(pass)` threshold on your own labeled traffic.
- **No external fact-checking:** Gavel-1 judges *only* the captured session transcript (`User:`, `Agent: Call`, `Tool: Result`). It does not re-execute queries against Prometheus or Tempo.
- **Security boundary:** Although trained to treat session text as untrusted evidence rather than instructions, the model card explicitly notes this is **not a security boundary**—keep authorization and data-handling controls outside the model.

## Conclusion

With **O11y-1 Flash** and **Gavel-1**, Grafana Labs demonstrates a pragmatic blueprint for vertical AI engineering: start from strong open backbones (`Qwen3.8-27B`, `Qwen3.5-4B`, `Qwen3.5-2B`), curate domain-specific tool-use and evaluation trajectories, regularize with KL/weight-blending so general skills stay intact, and ship **Apache 2.0** weights alongside production deployment recipes (`vLLM`, FP8, `mcp-grafana`).

<p class="mfig-source-note"><strong>All Canonical Sources:</strong> <a href="https://grafana.com/ai/models/" target="_blank" rel="noopener noreferrer">Grafana AI Models</a> · <a href="https://grafana.com/blog/introducing-grafana-o11y-1-flash/" target="_blank" rel="noopener noreferrer">Introducing Grafana O11y-1 Flash</a> · <a href="https://grafana.com/blog/introducing-gavel-1/" target="_blank" rel="noopener noreferrer">Introducing Grafana Gavel-1</a> · <a href="https://huggingface.co/grafanalabs/o11y-1-flash" target="_blank" rel="noopener noreferrer">HF: o11y-1-flash (BF16)</a> · <a href="https://huggingface.co/grafanalabs/o11y-1-flash-fp8" target="_blank" rel="noopener noreferrer">HF: o11y-1-flash-fp8</a> · <a href="https://huggingface.co/grafanalabs/gavel-1-flash" target="_blank" rel="noopener noreferrer">HF: gavel-1-flash</a> · <a href="https://huggingface.co/grafanalabs/gavel-1-nano" target="_blank" rel="noopener noreferrer">HF: gavel-1-nano</a> · <a href="https://github.com/grafana/mcp-grafana" target="_blank" rel="noopener noreferrer">GitHub: grafana/mcp-grafana</a> · <a href="https://o11ybench.ai/leaderboard/" target="_blank" rel="noopener noreferrer">o11y-bench 1.1 Leaderboard</a> · <a href="https://grafana.com/docs/grafana/latest/ai-tools/o11y-1-flash/" target="_blank" rel="noopener noreferrer">Grafana Docs: O11y-1 Flash</a> · <a href="https://grafana.com/docs/grafana-cloud/observe-and-act/agent-observability/evaluate-and-improve/judge-task-completion-with-gavel-1/" target="_blank" rel="noopener noreferrer">Grafana Docs: Judge Task Completion with Gavel-1</a></p>
