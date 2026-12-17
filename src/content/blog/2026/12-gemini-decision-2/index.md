---
title: "Gemini Decision 2: Non-Generative Multimodal Classification at 120–170 ms with Zero Output Tokens"
description: "Google DeepMind's Gemini Decision 2 evaluates 1 to 1,000 typed questions (noul, choice, score) over 256K multimodal context in a single prefill pass—scoring 79 on the Artificial Analysis Decision Index at $0.10 per 1M input tokens and 0 output tokens."
pubDate: 2026-12-17T01:00:00+08:00
category: "AI & Models"
tags: ["Gemini Decision 2", "Decisions API", "Google DeepMind", "Classification", "Multimodal AI", "Benchmarks"]
keywords: ["Gemini Decision 2", "gemini-decision-2", "Google DeepMind", "Decisions API", "Single Prefill Pass", "Non-Generative Model", "Discriminative AI", "Calibrated Probabilities", "noul choice score", "Artificial Analysis Decision Index", "Google AI Studio", "Google Cloud Gemini", "Multimodal Classification", "Zero Output Tokens", "PayGo Pricing", "AI Guardrails"]
featured: false
author: "Alex.Hsiao"
readTime: "11 min read"
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover illustrating Gemini Decision 2 evaluating multimodal inputs in a single prefill pass with calibrated noul, choice, and score probability outputs"
---

# Gemini Decision 2: Non-Generative Multimodal Classification at 120–170 ms with Zero Output Tokens

<figure class="mfig">
  <img src="/images/gemini-decision-2/fig01-official-comparison-table.avif" alt="Google DeepMind official benchmark comparison table showing Gemini Decision 2 leading with an AA Decision Index of 79 and AA-Omniscience Decision score of 79 against Liquid d1.3-ultra, Perplexity Decider v1.3, TypeSafe Jev 1.14, and Gemini Decision 1" width="1400" height="788" loading="eager" />
  <figcaption>Figure 1 — Google DeepMind's official benchmark comparison for Gemini Decision 2 across Artificial Analysis, Text, and Multimodal evaluations. Source: <a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-decision-2/" target="_blank" rel="noopener noreferrer">Gemini Decision 2 Launch Announcement</a>.</figcaption>
</figure>

On December 15, 2026, Google DeepMind (Felix Yu and Sarah McCarthy) announced **Gemini Decision 2** (`gemini-decision-2`), a specialized **non-generative** decision and classification model built for high-throughput routing, policy guardrails, ranking, and multimodal verification. Instead of generating text token by token, Gemini Decision 2 evaluates **1 to 1,000 typed questions** against a shared **256K-token** multimodal input in a **single prefill pass**—returning calibrated probability distributions and confidence scores with **0 output tokens** at **120–170 ms** end-to-end API latency and **\$0.10 per 1M input tokens**. It is available now in **Google AI Studio** (free prototyping tier) and in **Public Preview** on the **Google Cloud Gemini platform** via the **Decisions API** (`v1beta` / `v1beta1`).

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-decision-2/" target="_blank" rel="noopener noreferrer">Introducing Gemini Decision 2 (Google Blog)</a> · <a href="https://aistudio.google.com/docs/models/gemini-decision-2" target="_blank" rel="noopener noreferrer">Gemini Decision 2 (Google AI Studio)</a> · <a href="https://aistudio.google.com/docs/decisions-api" target="_blank" rel="noopener noreferrer">Decisions API Docs (Google AI Studio)</a> · <a href="https://docs.cloud.google.com/gemini/platform/models/gemini/decision" target="_blank" rel="noopener noreferrer">Gemini Decision 2 (Google Cloud)</a> · <a href="https://docs.cloud.google.com/gemini/platform/models/capabilities/decisions" target="_blank" rel="noopener noreferrer">Decisions Overview (Google Cloud)</a> · <a href="https://artificialanalysis.ai/decision-models/gemini-decision-2" target="_blank" rel="noopener noreferrer">Gemini Decision 2 (Artificial Analysis)</a></p>

---

## 1. Plain-Language Primer & Key Terms Cheat Sheet

Decision models use a distinct vocabulary from standard chat LLMs. Here is a plain-language guide to every technical term and acronym used throughout this article:

| Term / Acronym | Plain-Language Meaning |
| :--- | :--- |
| **Non-Generative / Discriminative Model** | Unlike a generative chatbot that writes sentences word by word, a **discriminative** model only scores and classifies fixed outcomes (Yes/No, categories, or ratings). It cannot hallucinate free-form prose because it never generates text. |
| **Autoregressive Decoding** | The standard LLM generation loop: predicting token 1, feeding it back in to predict token 2, and repeating sequentially. Every extra output token adds latency and compute cost. |
| **Single Prefill Pass** | Processing the entire input prompt (text, images, PDFs, audio, or video) in one parallel forward pass through the neural network—no sequential decoding loop required. |
| **Calibrated Probability** | A numerical score in `[0, 1]` that reflects true empirical likelihood rather than unscaled raw logits—so a `0.85` prediction is genuinely right roughly 85% of the time. |
| **Confidence Score** | A summary metric indicating how decisive the model's probability distribution is (for example, `0.98` vs. `0.02` is high confidence; `0.51` vs. `0.49` is low confidence). |
| **Spread-Aware Confidence** | Used for ordered `score` questions: a confidence calculation that considers not only the top-ranked bucket, but how tightly or widely probability mass is spread across neighboring rubric levels. |
| **`noul` / `choice` / `score`** | The three typed question primitives in the Decisions API: `noul` for binary Yes/No, `choice` for picking among 2–255 discrete options, and `score` for rating along 2–255 ordered levels. |
| **Rubric** | An explicit, ordered grading scale (for example, `1 = Irrelevant` through `5 = Exact Match`) used by `score` questions to turn qualitative criteria into consistent numeric ratings. |
| **Multimodal** | Supporting multiple media formats in a single request—Gemini Decision 2 accepts text, images, audio, video, and PDF documents together. |
| **MIME Type** | *Multipurpose Internet Mail Extensions* type—a standard format label (such as `application/pdf` or `image/webp`) telling the API how to decode attached binary media. |
| **Decisions API** | Google's dedicated REST and SDK endpoint (`decisions`) built specifically for non-generative evaluation requests, separate from `GenerateContent` or chat APIs. |
| **PayGo (Pay-As-You-Go)** | On-demand per-token cloud billing without reserving fixed throughput capacity; Google Cloud offers both **Standard** and **Priority** PayGo tiers. |
| **Data Residency** | Guarantees over where customer data is processed and stored—for example, pinning Decisions API traffic to `us` or `eu` endpoints instead of `global`. |
| **Context Caching** | Storing tokenized prompt prefixes in memory across multiple sequential API calls; **not supported** on Gemini Decision 2 because a single call already evaluates up to 1,000 questions over one shared context. |
| **RAG (Retrieval-Augmented Generation)** | Fetching external documents from a vector database at query time; Google Cloud's managed **RAG Engine** is not supported directly inside the Decisions API. |
| **SDK (Software Development Kit)** | Official client libraries—specifically `google-genai`—providing typed helpers like `client.decisions.create(...)`. |
| **Artificial Analysis Decision Index** | An independent composite benchmark suite measuring accuracy, calibration, tool-calling judgment, and robustness across decision-focused evaluations. |

---

## 2. Why Single-Prefill Classification Beats Autoregressive JSON

When engineering teams need an LLM to act as a router, content moderator, or structured evaluator, they typically force a generative model to output JSON (`{"safe": true, "category": "billing"}`). That pattern carries three structural penalties:

1. **Sequential decoding overhead:** Even a 20-token JSON response requires 20 sequential autoregressive decoding steps after the prompt is prefilled.
2. **Repeated context tax:** Asking 50 independent questions often forces either 50 separate calls (re-paying for the same document context 50 times) or a massive JSON schema where early answers bias later ones.
3. **Uncalibrated confidence:** Token probabilities on `"true"` vs. `"false"` inside a JSON string are distorted by formatting tokens, whitespace, and schema syntax.

<figure class="mfig">
  <img src="/images/gemini-decision-2/fig02-single-prefill-vs-autoregressive.svg" alt="Architecture diagram comparing traditional autoregressive LLM decoding with N prompt calls and token-by-token KV-cache generation against Gemini Decision 2 single-prefill pass evaluating 1 to 1,000 typed questions in parallel with zero output tokens" width="880" height="430" loading="lazy" />
  <figcaption>Figure 2 — Architectural contrast between sequential autoregressive JSON generation and Gemini Decision 2's single-prefill evaluation over 1–1,000 typed questions with zero output tokens.</figcaption>
</figure>

Gemini Decision 2 eliminates the decoding loop entirely. You send **one shared multimodal context** (up to **262,144 input tokens**) alongside an array of **1 to 1,000 typed questions**. In a single prefill pass, specialized classification heads evaluate every question in parallel and return calibrated probabilities directly—producing **0 output tokens** and achieving **120–170 ms** end-to-end API latency.

---

## 3. Three Typed Question Primitives (`noul`, `choice`, `score`)

Every question in a Decisions API request is identified by a unique key (`1–64` characters matching `^[A-Za-z0-9_-]+$`) and uses one of three typed primitives:

<figure class="mfig">
  <img src="/images/gemini-decision-2/fig03-three-question-types.svg" alt="Diagram of the three Decisions API typed question primitives: noul for binary Yes/No in [0,1], choice for 2 to 255 discrete options summing to 1.0, and score for 2 to 255 ordered rubric levels with expected score and spread-aware confidence" width="880" height="400" loading="lazy" />
  <figcaption>Figure 3 — The three typed question primitives in the Decisions API: binary <code>noul</code>, multi-class <code>choice</code>, and ordinal rubric <code>score</code>.</figcaption>
</figure>

| Primitive | Cardinality | Output Values | Confidence Calculation | Typical Use Cases |
| :--- | :--- | :--- | :--- | :--- |
| **`noul`** | Binary (Yes / No) | Continuous scalar in `[0.0, 1.0]` representing `P(Yes)`. Supports optional `true_description` and `false_description` hints. | `confidence = max(noul, 1 - noul)` (always in `[0.5, 1.0]`). | Policy guardrails, signature verification, factuality checks, safety gates. |
| **`choice`** | `2–255` discrete option IDs (each up to `128` chars) | Probability map across all options summing to `1.0`. | `confidence = max(probabilities)`. | Intent routing, multi-class categorization, tool selection, language/topic tagging. |
| **`score`** | `2–255` ordered rubric levels | Probability-weighted expected `score` plus full level distribution. | **Spread-aware confidence** accounting for how concentrated the probability mass is around the expected level. | Search relevance grading, quality scoring, customer satisfaction, offer ranking. |

---

## 4. Technical Specifications, Input Modalities & API Scope

Because `gemini-decision-2` is a dedicated discriminative engine rather than a chat model, its API surface is intentionally narrow and predictable:

| Specification | Details |
| :--- | :--- |
| **Model ID** | `gemini-decision-2` |
| **Release & Status** | Announced December 15, 2026; **Google AI Studio** (free prototyping tier) & **Google Cloud Public Preview** |
| **Context & Output Limits** | **262,144** input tokens (**256K**); **0** output tokens; **1–1,000** questions per request |
| **Supported Input Modalities** | **Text**, **Image** (`png`, `jpeg`, `webp`, `heic`, `heif`), **Audio** (`x-aac`, `flac`, `mp3`, `m4a`, `mpeg`, `mpga`, `mp4`, `ogg`, `pcm`, `wav`, `webm`), **Video** (`x-flv`, `quicktime`, `mpeg`, `mpegs`, `mpg`, `mp4`, `webm`, `wmv`, `3gpp`), **Documents** (`application/pdf`) |
| **Supported Endpoints** | Decisions API only (`v1beta` / `v1beta1`): `POST https://aiplatform.googleapis.com/v1beta1/projects/PROJECT_ID/locations/global/decisions` or `google-genai` SDK `client.decisions.create(...)` |
| **Unsupported Features** | Does **not** support `GenerateContent`, `Interactions`, `Live`, `Count Tokens`, `Chat Completions`, Thinking, System Instructions, Structured Output, Context Caching, RAG Engine, Tuning, or Tools |
| **Cloud Regions & Tiers** | `global`, `us`, and `eu` endpoints; **Standard** and **Priority PayGo** |
| **Pricing** | **\$0.10 per 1M input tokens**, **\$0 output tokens** (shared context billed once per request regardless of question count; question tokens included in input count) |
| **Ecosystem Integrations** | OpenRouter, LangChain, Vercel (AI SDK), LiteLLM, Pydantic AI, Pipecat, LiveKit, OpenCode |

### Calling the Decisions API (`google-genai` SDK & REST)

Using the official `google-genai` Python SDK, you pass your shared context alongside up to 1,000 typed questions in a single `client.decisions.create` call:

```python
from google import genai

client = genai.Client()

response = client.decisions.create(
    model="gemini-decision-2",
    contents=[
        "Customer ticket: 'I was double-charged for my annual plan yesterday. Please refund invoice #8841.'",
    ],
    questions={
        "is_billing_refund": {
            "type": "noul",
            "prompt": "Is the customer requesting a billing refund?",
            "true_description": "Explicitly asks for a refund or reversal of a charge.",
            "false_description": "General inquiry, cancellation without refund, or technical support.",
        },
        "route_queue": {
            "type": "choice",
            "prompt": "Which support queue should handle this ticket?",
            "options": ["billing_refunds", "account_access", "bug_report", "general"],
        },
        "urgency_level": {
            "type": "score",
            "prompt": "Rate ticket urgency from 1 (low) to 5 (critical).",
            "levels": ["1", "2", "3", "4", "5"],
        },
    },
)
```

For Google Cloud Vertex AI / Gemini platform deployments with regional data residency (`global`, `us`, or `eu`), requests target the `v1beta1` Decisions endpoint directly:

```bash
curl -X POST \
  -H "Authorization: Bearer $(gcloud auth print-access-token)" \
  -H "Content-Type: application/json" \
  "https://aiplatform.googleapis.com/v1beta1/projects/PROJECT_ID/locations/global/decisions" \
  -d '{
    "model": "gemini-decision-2",
    "contents": [{"role": "user", "parts": [{"text": "Document text or multimodal part..."}]}],
    "questions": {
      "is_signed": {"type": "noul", "prompt": "Does this agreement contain a valid signature?"}
    }
  }'
```

---

## 5. Benchmarks, Latency & Production Adoption

On the **Artificial Analysis Decision Index**, Gemini Decision 2 scores **79**—a **+13 point** jump over Gemini Decision 1 (`66`), tying for the top spot overall (listed **#2 / 34** on the Artificial Analysis leaderboard, where the median score is `68`). Its evaluation suite spans **AA-Paperclip**, **EvalSafe-O*NET-AA**, **When2Call**, **AA-Omniscience-Decision v1.1**, **HLE-MultiChoice v1.1**, and **AA-Symmetry v1.1**.

| Metric / Benchmark | Gemini Decision 2 | Comparison / Leaderboard Context |
| :--- | :--- | :--- |
| **AA Decision Index** | **79** | +13 vs. Gemini Decision 1 (`66`); ties for top spot (#2 / 34 on AA, median `68`) |
| **AA-Omniscience Decision** | **79** | Leads Liquid d1.3-ultra (`66`), Gemini Decision 1 (`66`), TypeSafe Jev 1.14 (`60`), Perplexity Decider v1.3 (`59`) |
| **MMLU-Pro (Text)** | **82.8%** | Ahead of TypeSafe Jev 1.14 (`82.2%`) and Liquid d1.3-ultra (`79.2%`) |
| **LongBench v2** | **64.0%** | +8.5 pts over Gemini Decision 1 (`55.5%`) |
| **Global-MMLU-Lite (Non-English)** | **89.4%** | Leads all compared decision models |
| **MMMU-Pro (Multimodal)** | **70.9%** | +9.1 pts over Liquid d1.3-ultra (`61.8%`) |
| **Video-MME (No subtitles)** | **84.0%** | +4.3 pts over Gemini Decision 1 (`79.7%`); competing models not evaluated (`—`) |
| **End-to-End API Latency** | **120–170 ms** | Official Google Blog benchmark; **123 ms** median per task on AA (#7 / 34, median `199 ms`, vs. `211 ms` for Decision 1) |
| **Cost per 1M Tasks (AA)** | **\$341** | Ranked #29 / 34 on AA task-cost index; API rate is **\$0.10 / 1M input tokens** and **\$0 output** |

### Real-World Production Scale & Multimodal Demos

Since the Decision series launched in November 2026, Google reports **30+ billion decisions scored** in production:

- **YouTube:** Evaluates content quality signals at scale across uploads.
- **Google Shopping:** Scores offer quality and total-price preference ranking.
- **Batch PDF Verification Demo:** Scanned **100 PDF agreements in under 1 second**, identifying **97 signed** and **3 unsigned** documents in a single pass.
- **Parallel Video Guardrails Demo:** Evaluated **10 parallel yes/no checks** over video streams, scoring **2,330 decisions in 9.7 seconds**.

---

## 6. When to Choose Gemini Decision 2 (and When Not To)

Choose **Gemini Decision 2** when your workload is **evaluation, routing, moderation, or ranking**:
- You need calibrated probabilities (`0.0–1.0`) to tune precision/recall thresholds instead of brittle binary text parsing.
- You evaluate **dozens or hundreds of checks** against the same long document, image, audio clip, or video—where paying **\$0.10 / 1M input tokens** once with **0 output tokens** beats repeated generative calls by an order of magnitude.
- You require predictable **120–170 ms** latency for real-time voice agents (via Pipecat or LiveKit), search re-ranking, or guardrail gates.

Do **not** choose `gemini-decision-2` if you need open-ended prose generation, multi-step chain-of-thought reasoning (`Thinking`), tool execution, or stateful `Context Caching` / `RAG Engine` pipelines—those remain the domain of standard generative Gemini models via `GenerateContent`.

<p class="mfig-source-note"><span class="mfig-source-label">CANONICAL REFERENCES</span> <a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-decision-2/" target="_blank" rel="noopener noreferrer">Introducing Gemini Decision 2 (Google Blog)</a> · <a href="https://aistudio.google.com/docs/models/gemini-decision-2" target="_blank" rel="noopener noreferrer">Gemini Decision 2 (Google AI Studio)</a> · <a href="https://aistudio.google.com/docs/decisions-api" target="_blank" rel="noopener noreferrer">Decisions API Documentation</a> · <a href="https://docs.cloud.google.com/gemini/platform/models/gemini/decision" target="_blank" rel="noopener noreferrer">Gemini Decision 2 (Google Cloud)</a> · <a href="https://docs.cloud.google.com/gemini/platform/models/capabilities/decisions" target="_blank" rel="noopener noreferrer">Decisions Capabilities Overview (Google Cloud)</a> · <a href="https://artificialanalysis.ai/decision-models/gemini-decision-2" target="_blank" rel="noopener noreferrer">Artificial Analysis: Gemini Decision 2</a></p>
