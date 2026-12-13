---
title: "Introducing Chronos-3: Steering Time Series Forecasts with Natural Language"
description: "Amazon's Chronos-3 pairs an encoder-only time series foundation model (25M to 1.5B parameters, 32K context) with a frozen Qwen3-Embedding-0.6B text encoder and restricted-vocabulary LLM translation, cutting forecast error by ~30% on fev-text while running 12x faster and 98% cheaper than direct LLM forecasting."
pubDate: 2026-12-08T16:47:14+01:00
category: "AI"
tags: ["Time Series", "Chronos-3", "Foundation Models", "Forecasting", "Amazon Science", "LLM"]
keywords: ["Chronos-3", "Time Series Foundation Model", "Qwen3-Embedding-0.6B", "fev-text Benchmark", "Natural Language Forecasting", "Amazon Science", "Multimodal AI", "Machine Learning Engineer", "Applied Scientist", "LLMOps"]
featured: false
author: "Alex.Hsiao"
readTime: "8 min read"
cardImage: "./cover.webp"
cardImageAlt: "Chronos-3 forecast steering on Austria national electricity load for Easter Monday, showing text context cutting forecast error by 53% compared to numerical history alone"
---

Time series foundation models excel at extrapolating historical patterns, yet real-world forecasting routinely depends on context that has not yet appeared in the numbers—a national holiday, a retail soft opening, or a planned infrastructure migration. Amazon Science's **Chronos-3** bridges this gap by combining an upgraded encoder-only time series backbone (`25M` to `1.5B` parameters, `32,768`-step context) with a frozen **Qwen3-Embedding-0.6B** text encoder and a restricted-vocabulary LLM translation layer. Building on a Chronos family with **1.3B+ Hugging Face downloads**, Chronos-3 ranks #1 across **fev-bench**, **GIFT-Eval**, and **TIME**, cuts forecast error by roughly **30%** on text-informed tasks (`fev-text`), and runs **12x faster** at **98% lower cost** than direct LLM forecasting.

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://www.amazon.science/blog/introducing-chronos-3-steering-forecasts-with-natural-language" target="_blank" rel="noopener noreferrer">Introducing Chronos-3: Steering forecasts with natural language</a> · <a href="https://huggingface.co/amazon/chronos-3-base" target="_blank" rel="noopener noreferrer">amazon/chronos-3-base (Hugging Face)</a> · <a href="https://github.com/amazon-science/chronos-forecasting" target="_blank" rel="noopener noreferrer">amazon-science/chronos-forecasting (GitHub)</a> · <a href="https://github.com/autogluon/fev/tree/main/benchmarks/fev_text" target="_blank" rel="noopener noreferrer">fev-text Benchmark</a></p>

## 1. Five Apache 2.0 Checkpoints & Core Architecture

Chronos-3 is released as an open-weights family under the **Apache 2.0** license across five model sizes, spanning lightweight edge deployments to high-accuracy server inference:

| Model | Parameters | Checkpoint Size | License |
|---|---|---|---|
| `amazon/chronos-3-tiny` | `25M` | `49.5 MB` | Apache 2.0 |
| `amazon/chronos-3-mini` | `46M` | `92.9 MB` | Apache 2.0 |
| `amazon/chronos-3-small` | `156M` | `311 MB` | Apache 2.0 |
| `amazon/chronos-3-base` | `473M` | `947 MB` | Apache 2.0 |
| `amazon/chronos-3-large` | `1.5B` | `3.02 GB` | Apache 2.0 |

Across all five checkpoints, Chronos-3 introduces three foundational upgrades over Chronos-2:

- **32,768-step context length:** Expanded from shorter fixed windows to `32,768` time steps, enabling multi-year hourly or sub-hourly histories to remain in context without truncation.
- **103 non-crossing quantiles (`0.001`–`0.999`):** Direct quantile prediction across `103` probability levels—including extreme tails at `0.001` and `0.999`—with structural monotonicity guarantees that prevent quantile crossing.
- **In-context multivariate & covariate support:** Like Chronos-2, the encoder-only backbone processes target series alongside known future covariates and related multivariate channels in a single forward pass.

## 2. Numerical Forecasting: #1 on fev-bench, GIFT-Eval, and TIME

Before introducing natural-language context, Chronos-3 establishes a clear lead on standard numerical forecasting benchmarks. It achieves **#1** overall rankings on **fev-bench** (`53.5%` win/skill score), **GIFT-Eval** (`56.9%`), and **TIME** (`48.5%`).

<figure class="fig">
<img src="/images/chronos-3-steering-forecasts/chronos3-benchmarks.avif" alt="Official Amazon Science benchmark chart showing Chronos-3 ranking first on fev-bench (53.5%), GIFT-Eval (56.9%), and TIME (48.5%)" width="960" height="2165" loading="eager" />
<figcaption>FIG 01 // Chronos-3 numerical forecasting performance across fev-bench (53.5%), GIFT-Eval (56.9%), and TIME (48.5%). Source: Amazon Science.</figcaption>
</figure>

Scaling efficiency improved sharply across the generation jump: `chronos-3-base` (`473M`) outperforms Chronos-2 on **90% of evaluated tasks**, and even the smallest `chronos-3-tiny` (`25M`, `49.5 MB`) checkpoint surpasses the larger Chronos-2 baseline overall.

## 3. Steering Forecasts with Natural Language

Purely numerical models fail when an upcoming event has no precedent in the recent window or occurs on a shifting calendar. Amazon Science illustrates three production scenarios where natural-language steering directly resolves structural misses:

1. **Austria national electricity load on Easter Monday (`-53%` error):** Because Easter moves across March and April, a purely numerical model projects a standard Monday morning industrial ramp. Conditioning Chronos-3 on the holiday context lowers forecast error by **53%**.
2. **New supermarket soft opening (`-79%` error):** A newly launched retail location has almost no historical baseline, while operational notes specify opening hours and promotional schedules. Text steering cuts forecast error by **79%**.
3. **Shadow-to-production traffic cutover (`-92%` error):** During a planned infrastructure migration where production traffic shifts off a shadow cluster, numerical history predicts continued baseline load. Adding the cutover window description reduces forecast error by **92%**.

<figure class="fig">
<img src="/images/chronos-3-steering-forecasts/chronos3-model-migration.avif" alt="Chronos-3 forecast steering during a shadow-to-production traffic cutover, reducing forecast error by 92% compared to numerical history alone" width="960" height="540" loading="lazy" />
<figcaption>FIG 02 // Shadow-to-production traffic cutover forecast: text-steered Chronos-3 anticipates the step change and reduces error by 92%. Source: Amazon Science.</figcaption>
</figure>

## 4. Architecture: Restricted-Vocabulary LLM Translation + Frozen Qwen3-Embedding-0.6B

Rather than feeding raw time series patches into an autoregressive LLM—which is slow, expensive, and prone to hallucinating digits—Chronos-3 separates **semantic interpretation** from **probabilistic forecasting** through a two-stage pipeline:

<figure class="fig">
<img src="/images/chronos-3-steering-forecasts/chronos3-architecture.avif" alt="Chronos-3 architecture diagram showing restricted-vocabulary LLM translation, frozen Qwen3-Embedding-0.6B prefix tokens, binary 0/1 event markers, and the encoder-only Chronos-3 backbone" width="1024" height="348" loading="lazy" />
<figcaption>FIG 03 // Chronos-3 multimodal pipeline: an optional LLM translator maps free-form text into a restricted vocabulary and binary 0/1 event markers, which condition the encoder-only backbone alongside frozen Qwen3-Embedding-0.6B prefix tokens. Source: Amazon Science.</figcaption>
</figure>

- **Restricted-vocabulary synthetic training & LLM translation:** During pretraining, Chronos-3 is trained on synthetic time series paired with structured, restricted-vocabulary text descriptions and temporal event flags. At inference time, an external LLM (or `BedrockTranslator` in the SDK) translates messy real-world documents—incident tickets, release notes, or holiday calendars—into that concise canonical vocabulary.
- **Frozen `Qwen3-Embedding-0.6B` prefix tokens:** The translated description is encoded by a frozen **Qwen3-Embedding-0.6B** model and projected as prefix tokens prepended to the Chronos-3 encoder sequence.
- **Binary `0`/`1` event markers:** Exact timestamps for scheduled events (such as the start and end of a migration or store promotion) are passed as binary `0`/`1` indicator covariates aligned with the forecast horizon, giving the attention layers crisp temporal localization without requiring the text encoder to count steps.

## 5. Native Horizon Aggregation (`sum`, `max`, `min`)

Many downstream decisions do not care about individual hourly points—they depend on **aggregate** quantities over the horizon, such as total weekly energy demand (`sum`), peak CPU utilization for capacity provisioning (`max`), or minimum reservoir levels (`min`).

Summing or taking the maximum of marginal point quantiles is statistically invalid because it ignores temporal correlation across steps. Chronos-3 solves this natively inside the forward pass by supporting `aggregation="sum"`, `"max"`, or `"min"` directly in its prediction head, cutting **fev-bench** aggregation error by up to **30%**.

## 6. `fev-text` Pareto Frontier: 12x Faster and 98% Cheaper Than Direct LLMs

On the **fev-text** benchmark—which evaluates forecasting tasks where natural-language context is essential—the Chronos-3 hybrid architecture dominates direct LLM forecasters on both accuracy and unit economics:

<figure class="fig">
<img src="/images/chronos-3-steering-forecasts/chronos3-fev-text-pareto.avif" alt="fev-text Pareto frontier comparing Chronos-3 with Opus 5.5 and Haiku 5.5 translators against direct LLM forecasting on error, latency, and cost" width="1024" height="887" loading="lazy" />
<figcaption>FIG 04 // fev-text Pareto frontier: Chronos-3 paired with lightweight or frontier translators outperforms direct LLM forecasting on error, latency, and cost per 1,000 forecasts. Source: Amazon Science.</figcaption>
</figure>

- **Chronos-3 + Opus 5.5 translator:** Cuts forecast error by **~30%** on `fev-text` while running **~12x faster** (`<10s` vs. `~100s` per batch) and **~98% cheaper** (`$27` vs. `$1,120` per `1,000` forecasts) compared to direct LLM forecasting.
- **Chronos-3 + Haiku 5.5 translator:** Delivers **32–33x faster** inference while still outperforming direct frontier LLM forecasting on accuracy.

Because the heavy numerical inference stays inside the `473M`-parameter Chronos-3 encoder (and the LLM only emits a short restricted-vocabulary summary once per series), cost scales with short prompt translation rather than multi-step numerical token generation.

## 7. Python Usage: `Chronos3Pipeline`, Aggregation, and `BedrockTranslator`

The `chronos-forecasting` package exposes Chronos-3 through `Chronos3Pipeline`, supporting standard numerical forecasting, native horizon aggregation, and optional LLM translation via `BedrockTranslator`:

```python
import pandas as pd
import torch
from chronos import Chronos3Pipeline
from chronos.translators import BedrockTranslator

pipeline = Chronos3Pipeline.from_pretrained(
    "amazon/chronos-3-base",
    device_map="cuda",
    torch_dtype=torch.bfloat16,
)

# 1. Standard probabilistic forecast (103 quantiles, 0.001–0.999)
context_df = pd.DataFrame({
    "id": "austria_load",
    "timestamp": pd.date_range("2026-01-01", periods=720, freq="h"),
    "target": [...],  # historical load values
})

quantiles, mean = pipeline.predict_df(
    context_df,
    prediction_length=24,
    quantile_levels=[0.1, 0.5, 0.9],
)

# 2. Native horizon aggregation (sum / max / min)
peak_quantiles, peak_mean = pipeline.predict_df(
    context_df,
    prediction_length=24,
    aggregation="max",
)

# 3. Text-steered forecasting with BedrockTranslator
translator = BedrockTranslator(model_id="anthropic.claude-haiku-5-5-v1:0")
steered_quantiles, steered_mean = pipeline.predict_df(
    context_df,
    prediction_length=24,
    text_context="Easter Monday national holiday; industrial load drops 35%.",
    translator=translator,
)
```

For environments without external LLM access, callers can pass pre-formatted restricted-vocabulary descriptions and binary `0`/`1` event indicator columns directly as future covariates, keeping inference `100%` local on GPU or CPU.

<p class="mfig-source-note"><strong>Primary &amp; Reference Links:</strong> <a href="https://www.amazon.science/blog/introducing-chronos-3-steering-forecasts-with-natural-language" target="_blank" rel="noopener noreferrer">Introducing Chronos-3: Steering forecasts with natural language</a> · <a href="https://huggingface.co/amazon/chronos-3-base" target="_blank" rel="noopener noreferrer">amazon/chronos-3-base (Hugging Face)</a> · <a href="https://github.com/amazon-science/chronos-forecasting" target="_blank" rel="noopener noreferrer">amazon-science/chronos-forecasting (GitHub)</a> · <a href="https://github.com/autogluon/fev/tree/main/benchmarks/fev_text" target="_blank" rel="noopener noreferrer">fev-text Benchmark</a> · <a href="https://huggingface.co/Qwen/Qwen3-Embedding-0.6B" target="_blank" rel="noopener noreferrer">Qwen/Qwen3-Embedding-0.6B (Hugging Face)</a> · <a href="https://arxiv.org/abs/2510.15821" target="_blank" rel="noopener noreferrer">Chronos-2 Technical Report (arXiv:2510.15821)</a></p>
