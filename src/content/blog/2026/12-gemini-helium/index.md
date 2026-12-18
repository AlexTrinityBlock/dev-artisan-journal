---
title: "Gemini Helium Deep Dive: 1M-Token Unified Context, Adaptive Thinking, Benchmarks & Production Pricing"
description: "An engineering deep dive into Google DeepMind's Gemini Helium (released Dec 18, 2026): its 1,048,576-token unified window, 5 thinking levels, 95% implicit caching, auto video & 288 DPI PDF pipelines, API pricing, safety evaluations, and frontier benchmarks."
pubDate: '2026-12-18'
category: "AI"
tags: ["Gemini Helium", "Google DeepMind", "Gemini 4", "Multimodal AI", "Agentic Coding", "LLM Benchmarks", "Context Caching", "Google AI Studio"]
keywords: ["Gemini Helium", "gemini-helium", "Gemini 4 Hydrogen", "gemini-4-neon", "gemini-4-carbon", "Google DeepMind", "Google AI Studio", "Interactions API", "1M context window", "thinking_level", "implicit caching", "SWE-sweep", "Agents Last Exam", "HLE-Diamond", "GraphWalks", "Video-MME-v2", "Frontier Safety Framework"]
featured: false
author: "Alex.Hsiao"
readTime: "15 min read"
cardImage: './cover.webp'
cardImageAlt: "Editorial cover for Gemini Helium deep dive illustrating its 1M-token unified context, five adaptive thinking levels, and frontier benchmark efficiency"
---

On December 18, 2026, Google DeepMind introduced **Gemini Helium** (`gemini-helium`), announced by Koray Kavukcuoglu (Senior Vice President [`SVP`], Google DeepMind & Chief Artificial Intelligence (`AI`) Architect, Google). Adapted from the flagship **Gemini 4 Hydrogen** (`gemini-4-hydrogen`) architecture with a **March 2026** knowledge cutoff, Gemini Helium is engineered to deliver frontier-grade reasoning, agentic coding, and native multimodal understanding at high throughput and low cost.

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-helium/" target="_blank" rel="noopener noreferrer">Introducing Gemini Helium</a> · <a href="https://deepmind.google/models/model-cards/gemini-helium/" target="_blank" rel="noopener noreferrer">Gemini Helium — Google DeepMind Model Card</a> · <a href="https://aistudio.google.com/docs/models/gemini-helium" target="_blank" rel="noopener noreferrer">Gemini Helium — Google AI Studio Model Specification</a></p>

Instead of forcing developers to choose between a fast lightweight model and a capable reasoning model, Gemini Helium unifies a **1,048,576-token** context window, five granular `thinking_level` settings, **95%-discounted implicit context caching**, and cost-optimized multimodal ingestion (`"auto"` video processing and **288 dots per inch (`DPI`)** document rendering) behind a single model identifier.

<figure class="mfig-figure"><img src="/images/gemini-helium/gemini-helium-architecture-pipeline.svg" alt="Gemini Helium architecture pipeline showing multimodal inputs entering a 1,048,576-token context window, implicit caching with 95% discount, five thinking levels, and output plus multi-model pairing" width="960" height="500" loading="eager" /><figcaption class="mfig-caption">FIG 01 // Gemini Helium's four-stage execution pipeline: unified 1M-token multimodal ingestion, automatic implicit prefix caching (95% discount), five adaptive thinking levels, and stateful multi-model handoff via previous_interaction_id.</figcaption></figure>

---

## 1. Core Architecture & Capabilities

Gemini Helium processes **Text**, **Image**, **Video**, **Audio**, and **Documents** (**Portable Document Format [`PDF`]**, Office, and OpenDocument) natively within a single **1,048,576-token** input context window and produces **Text** output.

### 1.1 Context Window & Output Token Limits

- **Input Context Window:** **1,048,576 tokens** unified across all supported modalities.
- **Synchronous Output Limit:** **65,536** default output tokens per request in the **Application Programming Interface (`API`)** documentation (the Model Card also notes support for up to **128K** default synchronous output depending on surface).
- **Asynchronous Long Decode:** Up to **1,048,576** shared tokens when executing asynchronously with `background=true` and `max_output_tokens > 65536`, enabling long-horizon code synthesis, repository-wide migrations, and exhaustive research reports in a single pass.

### 1.2 Five Adaptive Thinking Levels (`thinking_level`)

Gemini Helium reintroduces the `minimal` thinking tier for the Gemini 4 generation, giving engineering teams five explicit latency-versus-intelligence operating points:

| `thinking_level` | Target Workload | Efficiency & Latency Profile |
|---|---|---|
| `minimal` | Classification, routing, instant extraction, semantic checks | Lowest latency; minimal internal reasoning overhead |
| `low` | Fast verification, structured parsing, high-volume triage | Used by Continua AI at **1.5 s/call** (**0.975** Receiver Operating Characteristic Area Under the Curve (**`ROC-AUC`**)) |
| `medium` | Balanced coding, document Question Answering (`QA`), everyday agent loops | **20%–30% lower cost** vs. comparable baselines |
| `high` *(default)* | Multi-step reasoning, agentic tool use, complex synthesis | **40%+ fewer output tokens** than prior defaults |
| `xhigh` | Deepest frontier reasoning, hard **Software Engineering (`SWE`)** sweeps | **Up to 2× faster** completion on complex tasks |

### 1.3 Implicit-Only Context Caching (95% Discount)

Gemini Helium simplifies prompt-prefix economics by supporting **implicit context caching only**:

- **Automatic Trigger:** Any shared prefix of **`>= 4,096` tokens** (system instructions, tool schemas, repository trees, or reference manuals) is eligible automatically.
- **95% Discount:** Cache hits receive a **95% discount** on cached input tokens (`$0.075` vs. `$1.50` per 1M tokens on Standard tier).
- **No Explicit Cache Management:** Explicit `cachedContents` / `caches.create` endpoints are **not supported** on `gemini-helium`. Keeping static context at the front of your prompt array is sufficient to capture the discount.

### 1.4 Multimodal Defaults: `"auto"` Video & 288 DPI PDFs

To prevent multimodal workloads from burning context tokens unnecessarily, Gemini Helium introduces two opinionated defaults:

- **`"auto"` Video Processing:** On synchronous **Google GenAI Software Development Kit (`SDK`)** requests, video defaults to `"auto"`—sampling at **1 frame per second (`FPS`)** static for short clips and switching to **agentic** frame selection for long videos, achieving up to **88% token savings**. Note: asynchronous calls (`background=true`) fall back to `"static"` unless `"processing": "auto"` is passed explicitly.
- **Streamlined PDF Ingestion:** PDFs default to rendered **288 DPI** `page_image` vision layers only, eliminating redundant extracted-text duplication. If your workflow explicitly requires raw extracted text alongside visual layout, pass `content_layers: ["page_image", "page_text"]`.

### 1.5 Multi-Model Pairing & API Caveats

For large-scale agentic systems, Google recommends pairing frontier planners—**`gemini-4-neon`** or **`gemini-4-carbon`**—for architectural planning and root-cause debugging with **`gemini-helium`** for parallel subagent execution and code edits, passing stateful context via `previous_interaction_id` in the Interactions API.

Key API constraints to note before migrating:
- **No Audio or Image Generation:** Output modality is **Text** only; **Live API** real-time streaming is not supported.
- **Sampling Parameters:** Passing `top_k` in the Interactions API returns a **400 error**; in-range `temperature` and `top_p` values are accepted but **ignored by the server**.

---

## 2. Official Benchmarks & Frontier Model Comparison

Across general reasoning, agentic coding, knowledge work, multimodal understanding, and 1M-token long-context retrieval, Gemini Helium consistently outperforms **Gemini Hydrogen**, **GPT-6.1 Terra**, and **Claude Sonnet 5.5** on 10 of 11 tracked official evaluations.

<figure class="mfig-figure"><img src="/images/gemini-helium/gemini-helium-evals-table.avif" alt="Official Google DeepMind evaluation table comparing Gemini Helium, Gemini Hydrogen, GPT-6.1 Terra, and Claude Sonnet 5.5 across general capabilities, agentic coding, knowledge work, multimodal understanding, long context, and science" width="1200" height="664" loading="lazy" /><figcaption class="mfig-caption">FIG 02 // Official Google DeepMind evaluation summary table across 11 benchmarks. Source: Google DeepMind Gemini Helium announcement and evaluation report.</figcaption></figure>

| Category | Benchmark & Metric | Gemini Helium | Gemini Hydrogen | GPT-6.1 Terra | Claude Sonnet 5.5 |
|---|---|---|---|---|---|
| **General** | **Artificial Analysis (`AA`) Index v5.1** | **55** | 50 | 47 | 52 |
| **Agentic Coding** | **SWE-sweep** (`mini-SWE`) | **9.1%** | 5.3% | 6.2% | 6.1% |
| **Agentic Coding** | **SWE-sweep** (**Antigravity Command-Line Interface [`CLI`]**) | **18.9%** | 13.5% | — | — |
| **Agentic Coding** | **Terminal-Bench 4.1** *(cheating adjusted)* | 60.0% | 59.7% | 53.3% | **63.9%** |
| **Knowledge Work** | **Agents' Last Exam (`ALE`) v1.1** (`ALE Claw`) | **74.3%** | 67.3% | 65.0% | 68.8% |
| **Knowledge Work** | **AutomationBench v1.5** (`Pass^5`) | **52.0%** | 44.0% | 24.0% | 35.0% |
| **Multimodal** | **Multimodal Knowledge Assessment (`MKA`)** (`Climb WSR`) | **53.8%** | 53.4% | 43.8% | 52.0% |
| **Multimodal** | **Video Multimodal Evaluation v2 (`Video-MME-v2`)** *(Group score)* | **64.6%** | 64.1% | 56.7% | 49.0% |
| **Long Context** | **GraphWalks** (`256k–1M`, **Breadth-First Search [`BFS`] `F1`**) | **86.8%** | 58.5% | 76.0% | 77.9% |
| **Science** | **Terminal-Bench Science** *(Native harness)* | **61.0%** | 52.9% | 58.3% | 59.9% |
| **Science** | **Humanity's Last Exam Diamond (`HLE-Diamond`)** | **64.7%** | 58.8% | 47.3% | 53.3% |

*Notes on benchmark metrics:* **`Pass^5`** measures whether an agent succeeds across all 5 independent trials (capturing reliability rather than lucky single runs); **`WSR`** (**Weighted Success Rate**) measures weighted task completion in `MKA`; **`BFS F1`** evaluates the harmonic mean of precision and recall (`F1` score) on Breadth-First Search graph traversal over 256K–1M token contexts—where Helium jumps **+28.3 percentage points (`pp`)** over Hydrogen (**86.8%** vs. **58.5%**).

<figure class="mfig-figure"><img src="/images/gemini-helium/gemini-helium-benchmark-comparison.svg" alt="Monochrome horizontal grouped bar chart comparing Gemini Helium, Gemini Hydrogen, Claude Sonnet 5.5, and GPT-6.1 Terra across seven benchmarks" width="960" height="540" loading="lazy" /><figcaption class="mfig-caption">FIG 03 // Visual comparison across seven core benchmarks (0–100 scale): Gemini Helium leads in AA Index v5.1, Agents' Last Exam v1.1, AutomationBench v1.5, GraphWalks 256k–1M, HLE-Diamond, and Video-MME-v2.</figcaption></figure>

---

## 3. Cost-Efficiency, Agentic Reliability & Arena Telemetry

Raw accuracy only tells half the story; in production agent loops, token verbosity and wall-clock latency dictate unit economics.

### 3.1 Score vs. Cost per Task Across Thinking Levels

<figure class="mfig-figure"><img src="/images/gemini-helium/gemini-helium-swe-sweep-cost.avif" alt="SWE-sweep score versus cost per task chart comparing Gemini Helium across minimal, low, medium, high, and xhigh thinking levels against Gemini Hydrogen, GPT-6.1 Terra, and Claude Sonnet 5.5" width="1075" height="605" loading="lazy" /><figcaption class="mfig-caption">FIG 04 // SWE-sweep score vs. cost per task ($): Gemini Helium's Pareto frontier from minimal to xhigh outperforms peers at a fraction of the per-task cost. Source: Google DeepMind.</figcaption></figure>

<figure class="mfig-figure"><img src="/images/gemini-helium/gemini-helium-agents-last-exam-cost.avif" alt="Agents' Last Exam v1.1 score versus cost per task chart comparing Gemini Helium thinking levels against Gemini Hydrogen, GPT-6.1 Terra, and Claude Sonnet 5.5" width="1075" height="605" loading="lazy" /><figcaption class="mfig-caption">FIG 05 // Agents' Last Exam v1.1 score vs. cost per task ($): Gemini Helium reaches 74.3% at xhigh while remaining well below the $4–$14+ cost range of competing models. Source: Google DeepMind.</figcaption></figure>

### 3.2 Coding Discipline, Arena & Benchmark Telemetry

Beyond headline evals, Google DeepMind reported substantial behavioral improvements in real-world coding and web-agent harnesses:

- **Token & Latency Efficiency:** **40%+ fewer output tokens** at `high` thinking, **20%–30% lower cost** at `medium`, and **up to 2× faster** execution at `xhigh`.
- **Developer Coding Discipline:** **40% fewer** developer cancellations or reverts, **54% fewer** repeat file reads, **>50% fewer** unrequested actions, and **nearly 50% fewer** fabricated claims.
- **Code Arena (WebDev):** **1,755** vs. **1,699** (prior baseline).
- **Agent Arena Index:** **1,284** vs. **1,265**, with **43% less median time**, **17% lower median cost**, and **$1.25** vs. **$2.42** average cost per task.
- **TrustyWebBench v1.8:** **7.5%** vs. **1.5%**.
- **Brasswork Bastion:** **-36.1% time** and **-56.7% input tokens**.
- **Parking Bench:** **-15.9% time** and **-30.2% total tokens**.

---

## 4. Production Case Studies & Availability

Early enterprise deployments validate Gemini Helium across semantic verification, document due diligence, and multimodal video pipelines:

<figure class="mfig-figure"><img src="/images/gemini-helium/gemini-helium-continua-testimonial.avif" alt="Continua AI testimonial highlighting 0.975 ROC-AUC on disputed review adjudication at 1.5 seconds per call across 1,400+ real-world software verification and code review cases" width="1075" height="605" loading="lazy" /><figcaption class="mfig-caption">FIG 06 // Continua AI production benchmark: 0.975 ROC-AUC and 1.5 s/call at low thinking across 1,400+ code review cases. Source: Google DeepMind.</figcaption></figure>

<figure class="mfig-figure"><img src="/images/gemini-helium/gemini-helium-box-testimonial.avif" alt="Box testimonial reporting Gemini Helium catches easy-to-miss details and finishes tasks 33% faster compared to Gemini Hydrogen for legal, public sector, and life sciences" width="1075" height="605" loading="lazy" /><figcaption class="mfig-caption">FIG 07 // Box enterprise evaluation: 33% faster task completion than Gemini Hydrogen on high-stakes due diligence workflows. Source: Google DeepMind.</figcaption></figure>

<figure class="mfig-figure"><img src="/images/gemini-helium/gemini-helium-zingroll-testimonial.avif" alt="Zingroll testimonial reporting 8x more clean passes and over 80% richer shot, camera, and action chronology in video-understanding benchmarks" width="1075" height="605" loading="lazy" /><figcaption class="mfig-caption">FIG 08 // Zingroll multimodal video pipeline: 8x more clean passes and >80% richer shot, camera, and action chronology. Source: Google DeepMind.</figcaption></figure>

### Platform Availability

Gemini Helium is rolling out simultaneously across Google's developer and consumer ecosystem:
- **Developer & Agentic Platforms:** **Gemini API**, **Google AI Studio**, and **Google Antigravity**.
- **Consumer & Enterprise Surfaces:** **Gemini app** (default model for the Gemini agent), **AI Mode in Google Search** (Pro / Ultra tiers), and **Google Workspace**.

---

## 5. API Pricing & Grounding Quotas

All API pricing below is listed per **1,000,000 tokens** (United States Dollars [`USD`]):

| Service Tier | Input (Text / Image / Video / Audio) | Output (Text + Thinking) | Context Caching (Hits) | Notes |
|---|---|---|---|---|
| **Standard** | **$1.50** | **$7.50** | **$0.075** *(95% off)* | Free Tier available |
| **Batch** | **$0.75** | **$3.75** | **$0.0375** *(95% off)* | Asynchronous 24h Service-Level Agreement (`SLA`) |
| **Flex** | **$0.75** | **$3.75** | **$0.0375** *(95% off)* | Cost-optimized flexible capacity |
| **Priority** | **$2.70** | **$13.50** | **$0.135** *(95% off)* | Free Tier available; guaranteed low-latency capacity |

- **Grounding with Google Search / Google Maps:** **5,000 free requests/month**, then **$14 per 1,000 requests** (subject to a **1,500 requests/day** cap).

---

## 6. Safety, Security & Frontier Alignment

Gemini Helium's Model Card documents measurable gains in both robustness and alignment compared to prior releases and peer models:

- **Image-to-Text Safety & Tone (vs. Gemini 3.8 Flash):** Safety **+3.50 pp**, Tone **-2.00 pp**, and Unjustified Refusals **-6.00 pp**.
- **Gray Swan Biological Red-Teaming:** **~3× reduction** in successful attacks, with **3.9%** benign refusals vs. **6.3%** previously.
- **Gray Swan Indirect Prompt Injection 2.0:** **1.3%** attack success rate, outperforming **Gemini Hydrogen (3.7%)** and peer frontier models (**3.1%–9.0%**).
- **Alignment & Honesty:** Works around impossible restrictions **half as often**, exhibits **1.2%** vs. **3.2%** coding shortcuts, and records **<1 in 1,000** misaligned multi-step agent runs.
- **Frontier Safety Framework (`FSF`):** Remains below the **Minimal Capability Change (`MCC`)** threshold relative to **Gemini Argon**; however, **Biological** and **Cybersecurity** **Critical Capability Levels (`CCL`)** cannot be ruled out and continue to be governed under FSF mitigations.

---

## 7. Practical SDK & Interactions API Recipes

Below are production-ready **Python** snippets using the Google GenAI SDK (`google-genai`) demonstrating `thinking_level`, stateful `previous_interaction_id` handoff, `background=true` 1M-token decoding, `"auto"` video processing, and `content_layers` PDF control.

### 7.1 Adaptive Thinking & Stateful Multi-Model Handoff

```python
from google import genai
from google.genai import types

client = genai.Client()

# Step 1: Plan with gemini-4-neon (or gemini-4-carbon)
plan = client.interactions.create(
    model="gemini-4-neon",
    input="Design a migration plan for moving our auth middleware to Ed25519.",
)

# Step 2: Hand off stateful context to gemini-helium for fast code execution
impl = client.interactions.create(
    model="gemini-helium",
    previous_interaction_id=plan.id,
    input="Implement Step 1 and Step 2 in src/auth/middleware.ts.",
    config=types.GenerateContentConfig(
        thinking_config=types.ThinkingConfig(thinking_level="high")
    ),
)
print(impl.outputs[-1].text)
```

### 7.2 Asynchronous 1M-Token Decode (`background=true`) & `"auto"` Video

```python
from google import genai
from google.genai import types

client = genai.Client()

# Explicit "processing": "auto" is required when background=true,
# otherwise background jobs fall back to "static" video sampling.
job = client.interactions.create(
    model="gemini-helium",
    background=True,
    input=[
        {
            "type": "video",
            "uri": "gs://my-bucket/incident-recording.mp4",
            "processing": "auto",
        },
        {
            "type": "text",
            "text": "Produce a full timeline of UI regressions and console errors.",
        },
    ],
    config=types.GenerateContentConfig(
        max_output_tokens=131072,  # > 65,536 unlocks shared 1,048,576-token decode
        thinking_config=types.ThinkingConfig(thinking_level="xhigh"),
    ),
)
```

### 7.3 PDF Ingestion with Explicit `content_layers`

```python
from google import genai
from google.genai import types

client = genai.Client()

# By default, PDFs render as 288 DPI page_image only.
# Request both visual pages and extracted text when exact string matching is needed.
response = client.models.generate_content(
    model="gemini-helium",
    contents=[
        types.Part.from_uri(
            file_uri="gs://my-bucket/contract.pdf",
            mime_type="application/pdf",
        ),
        "Extract every indemnification clause verbatim in JSON.",
    ],
    config=types.GenerateContentConfig(
        thinking_config=types.ThinkingConfig(thinking_level="medium"),
        media_resolution="media_resolution_high",
        # Pass content_layers=["page_image", "page_text"] when raw PDF text is required
    ),
)
print(response.text)
```

*(Note: Output format is Text; parse structured **JavaScript Object Notation [`JSON`]** from the text response or configure response schema in `GenerateContentConfig`; the same `"auto"` video pipeline also applies to **User Interface [`UI`]** screen-recording analysis.)*

---

<p class="mfig-source-note"><strong>Canonical Primary Sources:</strong> <a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-helium/" target="_blank" rel="noopener noreferrer">Introducing Gemini Helium</a> · <a href="https://aistudio.google.com/docs/whats-new-gemini-helium" target="_blank" rel="noopener noreferrer">What's new in Gemini Helium</a> · <a href="https://aistudio.google.com/docs/models/gemini-helium" target="_blank" rel="noopener noreferrer">Gemini Helium — Google AI Studio Model Specification</a> · <a href="https://deepmind.google/models/model-cards/gemini-helium/" target="_blank" rel="noopener noreferrer">Gemini Helium — Google DeepMind Model Card</a> · <a href="https://storage.googleapis.com/deepmind-media/Model-Cards/Gemini-Helium-Model-Card.pdf" target="_blank" rel="noopener noreferrer">Gemini-Helium-Model-Card.pdf</a> · <a href="https://storage.googleapis.com/deepmind-media/gemini/gemini_helium_model_evaluation.pdf" target="_blank" rel="noopener noreferrer">Gemini Helium Model evaluation: Approach, methodology &amp; results</a> · <a href="https://aistudio.google.com/docs/choosing-a-model" target="_blank" rel="noopener noreferrer">Choosing a model</a></p>
