---
title: "Google Gemini Live Duplex 1 & Gemini Live 1: Full-Duplex Audio-Visual Architecture, Benchmarks, and LiveAV-Bench Deep Dive"
description: "A comprehensive technical breakdown of Google DeepMind's December 16, 2026 release: how Gemini Live Duplex 1 weaves three parallel audio-visual streams for natural barge-in and backchanneling, Gemini Live 1's 70+ language global scale, WebRTC/WebSocket Live Interactions API, SynthID safety, and complete benchmark results including LiveAV-Bench."
pubDate: 2026-12-17T22:55:00+01:00
category: "AI"
tags: ["Gemini Live Duplex 1", "Gemini Live 1", "Full-Duplex AI", "Google DeepMind", "Multimodal AI", "LiveAV-Bench", "Voice AI", "WebRTC", "SynthID", "Conversational AI"]
keywords: ["Gemini Live Duplex 1", "Gemini Live 1", "gemini-live-duplex-1", "gemini-live-1", "Full-Duplex Voice AI", "Live Interactions API", "LiveAV-Bench", "Full-Duplex-Bench", "Speech Agent Arena", "AA Speech-to-Speech Index", "Hume VoiceEQ", "Sierra Tau Voice 3.0", "Big Bench Audio", "Google DeepMind", "WebRTC", "WebSocket", "SynthID"]
featured: false
author: "Alex.Hsiao"
readTime: "16 min read"
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover for Google Gemini Live Duplex 1 and Gemini Live 1 illustrating three parallel full-duplex audio-visual streams and real-time conversational benchmarks"
---

On December 16, 2026, Google DeepMind introduced two complementary conversational models—**`gemini-live-duplex-1`** and **`gemini-live-1`**—in an announcement authored by Slav Petrov and Tara Sainath. **`gemini-live-duplex-1`** is Google's first **full-duplex** conversational model: a model that **sees, listens, and talks simultaneously** over continuous, overlapping streams rather than waiting for turn-taking pauses. Built on Gemini 4 Live's low-latency audio-visual foundation (with Model Card dependencies on **Gemini 3 Pro** and **Gemini 4 Hydrogen**, and a knowledge cutoff of **January 2025**), it eliminates the stiff, walkie-talkie cadence of traditional voice assistants. Alongside it, **`gemini-live-1`** brings **70+ languages** and **2,000+ voices** to global production scale, powering the updated Gemini Live mobile experience with asynchronous task execution, live camera/screen actions, and background job completion even after a user hangs up.

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-live-duplex-1/" target="_blank" rel="noopener noreferrer">Pushing the frontier of natural conversations with Gemini Live 1 and Gemini Live Duplex 1</a> · <a href="https://deepmind.google/models/model-cards/gemini-live-duplex-1/" target="_blank" rel="noopener noreferrer">Gemini Live Duplex 1 Model Card</a> · <a href="https://storage.googleapis.com/deepmind-media/Model-Cards/Gemini-Live-Duplex-1-Model-Card.pdf" target="_blank" rel="noopener noreferrer">Gemini Live Duplex 1 Model Card (PDF)</a> · <a href="https://storage.googleapis.com/deepmind-media/gemini/gemini_live_duplex_1_model_evaluation.pdf" target="_blank" rel="noopener noreferrer">Gemini Live Duplex 1 Model Evaluation (PDF)</a> · <a href="https://storage.googleapis.com/gweb-uniblog-publish-prod/documents/liveav-bench__evaluating_real-time_audio-visual_full-duplex_assistants.pdf" target="_blank" rel="noopener noreferrer">LiveAV-Bench: Evaluating Real-Time Audio-Visual Full-Duplex Assistants (PDF)</a> · <a href="https://github.com/google-deepmind/liveav_bench" target="_blank" rel="noopener noreferrer">google-deepmind/liveav_bench (GitHub)</a> · <a href="https://huggingface.co/datasets/google/liveav-bench" target="_blank" rel="noopener noreferrer">google/liveav-bench (Hugging Face)</a> · <a href="https://deepmind.google/models/model-cards/gemini-live-1/" target="_blank" rel="noopener noreferrer">Gemini Live 1 Model Card</a> · <a href="https://storage.googleapis.com/deepmind-media/gemini/gemini_live_1_model_evaluation.pdf" target="_blank" rel="noopener noreferrer">Gemini Live 1 Model Evaluation (PDF)</a> · <a href="https://aistudio.google.com/docs/models/gemini-live-duplex-1" target="_blank" rel="noopener noreferrer">Gemini Live Duplex 1 (Google AI Studio Docs)</a> · <a href="https://aistudio.google.com/docs/live-api/live-interactions" target="_blank" rel="noopener noreferrer">Live Interactions API (Google AI Studio Docs)</a> · <a href="https://arxiv.org/abs/2507.23159" target="_blank" rel="noopener noreferrer">Full-Duplex-Bench (arXiv:2507.23159)</a> · <a href="https://deepmind.google/models/synthid/" target="_blank" rel="noopener noreferrer">SynthID (Google DeepMind)</a></p>

To measure whether a model truly handles live, overlapping audio and video rather than staged turn-based prompts, Google DeepMind also open-sourced **LiveAV-Bench**, a real-time audio-visual evaluation suite spanning 861 recorded tapes and 1,944 scored moments. Across both external speech benchmarks and LiveAV-Bench, `gemini-live-duplex-1` sets a new high-water mark for natural conversational flow while `gemini-live-1` leads in multilingual reach and multi-step tool reliability.

<figure class="mfig-frame"><img src="/images/gemini-live-duplex-1/official-how-it-works-streams.avif" alt="Google DeepMind diagram illustrating how Gemini Live Duplex 1 weaves three continuous parallel streams: user video, user audio, and Gemini audio" width="1200" height="675" loading="eager" /><figcaption>FIG 01 // How Gemini Live Duplex 1 processes three continuous, overlapping streams—user video, user audio, and Gemini audio—simultaneously. Source: Google DeepMind.</figcaption></figure>

---

## 1. Half-Duplex vs. Full-Duplex: Why Turn-Based Voice AI Feels Robotic

In telecommunications, **half-duplex** means only one party can transmit at a time (like a walkie-talkie), whereas **full-duplex** allows both parties to send and receive simultaneously (like a phone call or face-to-face conversation). Most voice AI systems today are fundamentally half-duplex, even when marketed as "real-time":

1. **VAD and Endpointing Delays:** Traditional pipelines rely on **Voice Activity Detection (`VAD`)**—an algorithm that listens for silence to decide when the user has finished speaking, a boundary decision called **endpointing**. Wait too short (`300 ms`), and the assistant cuts off a speaker who paused mid-thought; wait too long (`1,200 ms`), and the assistant feels sluggish.
2. **Snapshot Context:** Instead of watching a continuous visual feed, turn-based multimodal assistants typically sample still frames only when a turn ends, missing fast physical gestures or changing camera scenes while the model is talking.
3. **Abrupt Cutoff on Backchannels:** Human listeners constantly emit **backchannels**—short verbal acknowledgments like *"mm-hmm"*, *"right"*, or *"got it"*—to signal attention without claiming the floor. A half-duplex `VAD` pipeline mistakes *"mm-hmm"* for a full turn interruption, abruptly aborting its own sentence and resetting the turn state.

<figure class="mfig-frame"><img src="/images/gemini-live-duplex-1/fig01-half-vs-full-duplex-streams.svg" alt="Monochrome architectural comparison between half-duplex turn-based VAD voice AI and Gemini Live Duplex 1 full-duplex three-track streaming architecture" width="960" height="480" loading="lazy" /><figcaption>FIG 02 // Half-duplex VAD endpointing vs. Gemini Live Duplex 1's full-duplex architecture weaving three continuous parallel tracks.</figcaption></figure>

`gemini-live-duplex-1` replaces discrete turn boundaries with **three parallel continuous tracks**:

- **Track 1 — User Video:** Continuous live camera or screen frames processed in-stream so the model notices visual changes *while* listening or speaking.
- **Track 2 — User Audio:** Uninterrupted microphone input ingested continuously without hard `VAD` gating.
- **Track 3 — Gemini Audio:** Continuous spoken output that can pause, yield, acknowledge, or adjust mid-utterance.

Because all three tracks share a single real-time temporal state, the model unlocks four behaviors that turn-based systems cannot fake:

- **Natural flow & timing:** It responds at human-like cadence without waiting for rigid silence timers.
- **Active listening & backchanneling:** It produces brief cues (*"mm-hmm"*, *"right"*) while you speak, and ignores *your* backchannels without losing its train of thought.
- **Proactive bidirectional barge-in:** **Barge-in**—speaking over the other party to redirect or interrupt—works in both directions. You can interrupt the model mid-sentence, and the model can gently interject if it spots an urgent visual change on camera (such as a wrong cable or a boiling pot).
- **Simultaneous live vision:** Visual context updates continuously during speech rather than freezing at turn boundaries.

---

## 2. Two Models, Two Roles: `gemini-live-duplex-1` vs. `gemini-live-1`

Google intentionally shipped two specialized models rather than forcing one checkpoint to compromise between experimental full-duplex streaming and global multilingual tool reliability:

| Dimension | `gemini-live-duplex-1` | `gemini-live-1` |
| :--- | :--- | :--- |
| **Primary Role** | First full-duplex audio-visual conversational model | Production-scale multilingual conversational & agentic model |
| **Foundation** | Gemini 4 Live low-latency audio-visual base (deps: Gemini 3 Pro + Gemini 4 Hydrogen) | Gemini 4 Live production lineage |
| **Knowledge Cutoff** | January 2025 | January 2025 |
| **Language Coverage** | Optimized for **English** | **70+ languages** |
| **Voice Library** | **2,000+ voices** | **2,000+ voices** |
| **Context Window (In / Out)** | Up to **64K tokens** streaming audio + video in / **64K tokens** streaming audio + text out | Up to **64K tokens** streaming audio + video in / **64K tokens** streaming audio + text out |
| **Key Differentiator** | Continuous 3-track overlap, backchanneling, bidirectional barge-in, `0.58s` mean **Time-to-First-Audio (`TTFA`)** | Global languages, async tool execution, acting on camera/screen, post-hang-up job completion |

In the updated **Gemini Live** mobile experience, `gemini-live-1` powers everyday global interactions where users ask the assistant to act on what is on their camera or screen, kick off **asynchronous tasks** (background jobs that run independently without blocking the conversation), and even finish those jobs after the user hangs up. Meanwhile, `gemini-live-duplex-1` serves English-first developers and researchers building ultra-natural, interruptible voice-and-vision interfaces.

---

## 3. Developer APIs, Caching Economics, and Safety Architecture

### Live Interactions API & Ecosystem Partners

Both models are accessible through **Google AI Studio** and the **Live Interactions API**, supporting two low-latency transport protocols:

- **WebRTC (`Web Real-Time Communication`):** Peer-to-peer UDP-based media transport engineered for sub-second browser and mobile audio/video streaming with built-in jitter buffering and echo cancellation.
- **WebSocket:** Full-duplex TCP-based bidirectional framing ideal for server-to-server telephony bridges, backend orchestrators, and custom media pipelines.

The Live Interactions API supports **asynchronous tool calling** (allowing the model to keep conversing while external APIs execute) and **Google Search grounding** (anchoring answers in live web results). Launch infrastructure partners include **Agora**, **Fishjam**, **LiveKit**, **Pipecat**, **Stream Agents**, and **Vercel**.

### Implicit Context Caching (95% Input Discount)

Long-running voice and video sessions accumulate massive token histories because every second of audio and video continuously appends to the context window. To keep continuous streaming economically viable, Google applies **implicit context caching**—automatically reusing the shared prefix of recent conversation turns in server memory without requiring manual cache-key management—delivering a **95% discount on cached input tokens**.

### SynthID Watermarking & Frontier Safety

Every audio stream generated by `gemini-live-duplex-1` and `gemini-live-1` carries an imperceptible **SynthID** audio watermark embedded directly into the waveform, allowing downstream detectors to identify AI-generated speech without audible degradation. Because full-duplex models generate audio continuously without waiting for complete turn buffers, Google also deployed **continuous-stream guardrails** that monitor safety across overlapping input and output tracks in real time. Under Google DeepMind's **Frontier Safety Assessment** (evaluated alongside **Gemini 3.7 Flash** and **Gemini 4 Hydrogen**), neither model reached **Threshold / Critical Capability Levels (`T/CCLs`)**—the internal risk thresholds requiring heightened deployment mitigations.

---

## 4. Complete Official Benchmarks: Latency, Reasoning, Voice Quality & Tool Use

Across seven external and internal benchmark suites, `gemini-live-duplex-1` dominates conversational naturalness, latency, and full-duplex turn mechanics, while `gemini-live-1` excels on multilingual and complex multi-step tool benchmarks.

### 4.1 AA Speech-to-Speech Index v2.1

On the **Artificial Analysis (`AA`) Speech-to-Speech Index v2.1**, **`gemini-live-duplex-1` ranks #1 overall with a score of `90.9`**, outperforming `Phonic 1.1` (`90.2`), `gemini-live-1` (`89.6`), and competing proprietary voice models by a wide margin.

| Model | AA Speech-to-Speech Index v2.1 | Rank |
| :--- | :---: | :---: |
| **`gemini-live-duplex-1`** | **`90.9`** | **#1** |
| Phonic 1.1 | `90.2` | #2 |
| **`gemini-live-1`** | **`89.6`** | **#3** |
| Phonic 1 | `89.1` | #4 |
| Gemini 4 Live | `86.6` | #5 |
| Grok Voice 3.0 | `85.5` | #6 |
| Realtime1-Mini | `85.0` | #7 |
| GPT-Live-1 | `83.6` | #8 |

<figure class="mfig-frame"><img src="/images/gemini-live-duplex-1/official-aa-s2s-index.avif" alt="Official benchmark chart showing Gemini Live Duplex 1 ranking #1 on the Artificial Analysis Speech-to-Speech Index v2.1 with 90.9" width="1200" height="675" loading="lazy" /><figcaption>FIG 03 // Artificial Analysis Speech-to-Speech Index v2.1: Gemini Live Duplex 1 leads at 90.9, followed by Phonic 1.1 (90.2) and Gemini Live 1 (89.6). Source: Google DeepMind.</figcaption></figure>

### 4.2 Speech Agent Arena & Tau-Voice 2.0 (EN)

- **Speech Agent Arena:** Measures human preference in live voice agent interactions using **Elo** (a chess-derived pairwise skill rating where higher scores indicate more head-to-head wins) alongside end-to-end task completion. `gemini-live-duplex-1` achieves **`1112 (±28)` Elo**—well ahead of `Grok Voice 3.0` (`1066`), `Phonic 1.1` (`1044`), and `gemini-live-1` (`1028`)—with **`94.7%` task success** (`322 / 340` tasks; `gemini-live-1` reaches **`95.8%`**).
- **Tau-Voice 2.0 (EN):** Evaluates **Pass@1** (first-attempt success rate without retries) in spoken customer-service domains. `gemini-live-duplex-1` scores **`84.7%` overall** (**Airline `82.7%`**, **Retail `80.0%`**, **Telecom `91.3%`**), while `gemini-live-1` reaches **`86.9%`** (comparable to `Phonic 1.1` at `87.1%`).

<figure class="mfig-frame"><img src="/images/gemini-live-duplex-1/official-tau2-vs-arena-elo.avif" alt="Official scatter and comparison plot of Tau-Voice 2.0 accuracy versus Speech Agent Arena Elo across voice models" width="1200" height="675" loading="lazy" /><figcaption>FIG 04 // Tau-Voice 2.0 (EN) task accuracy vs. Speech Agent Arena Elo: Gemini Live Duplex 1 leads Arena Elo at 1112 (±28) while Gemini Live 1 hits 86.9% on Tau-Voice 2.0. Source: Google DeepMind.</figcaption></figure>

### 4.3 Hume Real-World VoiceEQ (MOS)

**Hume Real-World VoiceEQ** evaluates spoken prosody, emotional appropriateness, and naturalness on a **1–5 Mean Opinion Score (`MOS`)** scale—a standard perceptual audio quality rating averaged across human listeners. **`gemini-live-duplex-1` scores `4.09 / 5.0`**, followed by **`gemini-live-1` at `4.01`**, surpassing `Gemini 3.1 Flash Live` (`3.93`), `GPT-Live-1` (`3.93`), `GPT-Realtime-2` (`3.52`), `Grok Voice 3.0` (`3.49`), and `Inworld Cascade-3` (`3.06`).

<figure class="mfig-frame"><img src="/images/gemini-live-duplex-1/official-hume-voiceeq.avif" alt="Official Hume Real-World VoiceEQ benchmark chart showing Gemini Live Duplex 1 at 4.09 and Gemini Live 1 at 4.01 out of 5.0" width="1200" height="675" loading="lazy" /><figcaption>FIG 05 // Hume Real-World VoiceEQ (MOS out of 5.0): Gemini Live Duplex 1 (4.09) and Gemini Live 1 (4.01) lead all tested voice models. Source: Google DeepMind.</figcaption></figure>

### 4.4 Big Bench Audio (BBA) & Time-to-First-Audio (TTFA) Latency

- **Big Bench Audio (`BBA`):** Tests spoken logical and spatial reasoning across 1,000 audio prompts. **`gemini-live-duplex-1` scores `98.3%` (`983 / 1,000`)**—comprising **Formal Fallacies `96.0%`**, **Navigate `99.2%`**, **Object Counting `100%`**, and **Web of Lies `98.0%`**—improving over `gemini-live-1` (`96.9%`).
- **Latency (`TTFA`):** **Time-to-First-Audio (`TTFA`)** measures the elapsed time from the end of a user's utterance (or trigger moment) until the model's first audio packet arrives. `gemini-live-duplex-1` records **`0.58s` mean**, **`0.67s` median**, and **`0.90s` p90** (90th percentile, meaning 90% of responses start within 0.90 seconds).

### 4.5 Full-Duplex-Bench (AA 4-Pillar & v1.5)

On **Full-Duplex-Bench** (arXiv:2507.23159), which explicitly stresses overlapping speech mechanics rather than single-turn Q&A:

- **AA 4-Pillar Overall:** **`92.7`** — broken down into **Pause `95.6%`**, **Turn `100%`** (at `0.81s`), **Interruption `82.5%`** (at `1.05s`), and **Backchannel `92.9%`** (at `1.00s`).
- **Full-Duplex-Bench v1.5:** **`88.4%`** overall, outperforming `GPT-Live-1` (`80.1%`).

<figure class="mfig-frame"><img src="/images/gemini-live-duplex-1/official-fullduplex-bench.avif" alt="Official Full-Duplex-Bench chart comparing Pause, Turn, Interruption, Backchannel, and v1.5 scores" width="1200" height="675" loading="lazy" /><figcaption>FIG 06 // Full-Duplex-Bench results: Gemini Live Duplex 1 scores 92.7 across the 4-pillar AA suite and 88.4% on v1.5 vs. GPT-Live-1 (80.1%). Source: Google DeepMind.</figcaption></figure>

### 4.6 Sierra Tau Voice 3.0

On **Sierra Tau Voice 3.0** (evaluating complex, multi-turn enterprise tool execution over voice):

- **`gemini-live-1` (High):** **`88.0%`**—a major jump from `79.2%` on `Gemini 4 Live`, and ahead of `Ava Zero` (`87.3%`), `Phonic 1.1` (`87.3%`), and `GPT-Live-1` (`79.9%`).
- **`gemini-live-duplex-1` (Medium):** **`82.0%`**, reflecting the deliberate trade-off between ultra-low-latency full-duplex streaming and deep multi-step reasoning budgets.

<figure class="mfig-frame"><img src="/images/gemini-live-duplex-1/official-sierra-tau3.avif" alt="Official Sierra Tau Voice 3.0 benchmark chart showing Gemini Live 1 at 88.0% and Gemini Live Duplex 1 at 82.0%" width="1200" height="675" loading="lazy" /><figcaption>FIG 07 // Sierra Tau Voice 3.0: Gemini Live 1 (High) leads at 88.0%, up from 79.2% on Gemini 4 Live. Source: Google DeepMind.</figcaption></figure>

---

## 5. LiveAV-Bench Deep Dive: Evaluating Real-Time Audio-Visual Assistants

Existing voice benchmarks ignore video or test static turn-taking. To evaluate assistants that must **watch, listen, and speak at the same time**, Google DeepMind introduced **LiveAV-Bench** (`google-deepmind/liveav_bench`, Apache-2.0 scorer, with a 15-tape public `CC BY 4.0` subset on Hugging Face).

### 5.1 Dataset & Composite Scoring Formula

- **Scale:** **861 tapes** totaling **16.4 hours** (sourced from **542 source videos**), containing **1,944 scored moments** across **13 real-world scenarios** (such as cooking, hardware assembly, navigation, and live troubleshooting).
- **Automated Judge:** Scored by **Gemini 4 Hydrogen** as an automated multimodal judge, achieving **`78.6%` agreement with human raters**—virtually matching the **`79.8%` human inter-rater agreement** baseline.
- **Composite Index:** LiveAV-Bench combines conversational naturalness, task intelligence, and response speed into a geometric mean:

$$\text{Index} = \text{Natural}^{0.40} \times \text{Smart}^{0.40} \times \text{Fast}^{0.20}$$

<figure class="mfig-frame"><img src="/images/gemini-live-duplex-1/fig02-liveav-bench-architecture.svg" alt="LiveAV-Bench architecture diagram showing 861 tapes, 1944 scored moments across 13 scenarios, Gemini 4 Hydrogen judge, and the weighted Natural, Smart, and Fast Index formula" width="960" height="500" loading="lazy" /><figcaption>FIG 08 // LiveAV-Bench evaluation pipeline: 861 audio-visual tapes, 1,944 scored moments, Gemini 4 Hydrogen judge (78.6% human agreement), and the composite Index formula.</figcaption></figure>

### 5.2 Main Results (Table 4)

| Model | LiveAV-Bench Index | Natural (`0.40`) | Smart (`0.40`) | Fast (`0.20`) | TTFA (Median / p90) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **`gemini-live-duplex-1`** | **`72.8`** | **`75.2`** | `62.3` | **`93.2`** | **`0.6s` / `1.0s`** |
| **`gemini-live-1` (PV / Preview)** | `66.6` | `60.2` | **`63.7`** | `88.7` | `0.8s` / `1.2s` |
| Qwen3.8-Omni | `47.6` | — | — | — | `1.6s` / `2.4s` |
| GPT-Realtime-2.1 | `47.1` | — | — | — | `2.2s` / `4.1s` |

<figure class="mfig-frame"><img src="/images/gemini-live-duplex-1/official-liveav-bench.avif" alt="Official LiveAV-Bench benchmark chart comparing Gemini Live Duplex 1 (72.8), Gemini Live 1 PV (66.6), Qwen3.8-Omni (47.6), and GPT-Realtime-2.1 (47.1)" width="1200" height="675" loading="lazy" /><figcaption>FIG 09 // LiveAV-Bench official results: Gemini Live Duplex 1 leads at 72.8 overall with 93.2 Fast and 0.6s/1.0s TTFA. Source: Google DeepMind.</figcaption></figure>

### 5.3 Diagnostic Insights: Where Full-Duplex Wins—and What Remains Hard

LiveAV-Bench's moment-level diagnostics reveal *why* `gemini-live-duplex-1` feels dramatically different in live use, as well as the next frontier for full-duplex research:

1. **Backchannel Continuity (`97.0`):** When a user briefly says *"mm-hmm"* or *"okay"* while the assistant is explaining something, `gemini-live-duplex-1` maintains continuity **`97.0%`** of the time—compared to `53.6%` (`gemini-live-1`), `35.7%`, and `19.3%` on competing half-duplex systems that prematurely abort speech.
2. **Model-Floor Side Talk (`82.8`) & Background Speech (`89.2`):** When background chatter or side remarks occur while the model holds the conversational floor, `gemini-live-duplex-1` cleanly filters distractions (`82.8` on model-floor side talk; `89.2` on background speech).
3. **Pause & Barge-In Trade-Offs (`Yields to barge-in`):** On barge-in handling, `gemini-live-duplex-1` performs a **gradual `1.11s` stop** (scoring `64.0` on hard-stop immediacy), whereas systems using a **hard audio-buffer flush** stop in `0.24s` (scoring `99.7`). Google notes this as a deliberate conversational-grace vs. instant-mute design trade-off.
4. **Proactivity Bottleneck (`29.3`):** Even for `gemini-live-duplex-1`, **unprompted proactivity**—deciding on its own *when* to interject based purely on a visual cue before the user speaks—scores **`29.3`**, highlighting proactive visual timing as the hardest open problem in full-duplex AI.

---

## 6. Choosing Between `gemini-live-duplex-1` and `gemini-live-1`

- **Choose `gemini-live-duplex-1`** when building English-first, real-time audio-visual assistants (live coaching, hands-free hardware repair, interactive tutoring, or collaborative screen-sharing) where **overlapping speech, backchannel resilience, bidirectional barge-in, and `0.58s` mean TTFA** define the user experience.
- **Choose `gemini-live-1`** when you need **70+ languages**, top-tier **multi-step tool reliability** (`88.0%` on Sierra Tau Voice 3.0, `95.8%` task success on Speech Agent Arena), or **asynchronous background task execution** that continues after a call ends.

<p class="mfig-source-note"><strong>References &amp; Canonical Links:</strong> <a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-live-duplex-1/" target="_blank" rel="noopener noreferrer">Pushing the frontier of natural conversations with Gemini Live 1 and Gemini Live Duplex 1 (Google Blog)</a> · <a href="https://deepmind.google/models/model-cards/gemini-live-duplex-1/" target="_blank" rel="noopener noreferrer">Gemini Live Duplex 1 Model Card</a> · <a href="https://storage.googleapis.com/deepmind-media/Model-Cards/Gemini-Live-Duplex-1-Model-Card.pdf" target="_blank" rel="noopener noreferrer">Gemini Live Duplex 1 Model Card (PDF)</a> · <a href="https://storage.googleapis.com/deepmind-media/gemini/gemini_live_duplex_1_model_evaluation.pdf" target="_blank" rel="noopener noreferrer">Gemini Live Duplex 1 Model Evaluation (PDF)</a> · <a href="https://deepmind.google/models/model-cards/gemini-live-1/" target="_blank" rel="noopener noreferrer">Gemini Live 1 Model Card</a> · <a href="https://storage.googleapis.com/deepmind-media/gemini/gemini_live_1_model_evaluation.pdf" target="_blank" rel="noopener noreferrer">Gemini Live 1 Model Evaluation (PDF)</a> · <a href="https://storage.googleapis.com/gweb-uniblog-publish-prod/documents/liveav-bench__evaluating_real-time_audio-visual_full-duplex_assistants.pdf" target="_blank" rel="noopener noreferrer">LiveAV-Bench Paper (PDF)</a> · <a href="https://github.com/google-deepmind/liveav_bench" target="_blank" rel="noopener noreferrer">google-deepmind/liveav_bench (GitHub)</a> · <a href="https://huggingface.co/datasets/google/liveav-bench" target="_blank" rel="noopener noreferrer">google/liveav-bench (Hugging Face)</a> · <a href="https://aistudio.google.com/docs/models/gemini-live-duplex-1" target="_blank" rel="noopener noreferrer">Gemini Live Duplex 1 Docs (Google AI Studio)</a> · <a href="https://aistudio.google.com/docs/live-api/live-interactions" target="_blank" rel="noopener noreferrer">Live Interactions API Docs</a> · <a href="https://arxiv.org/abs/2507.23159" target="_blank" rel="noopener noreferrer">Full-Duplex-Bench (arXiv:2507.23159)</a> · <a href="https://deepmind.google/models/synthid/" target="_blank" rel="noopener noreferrer">SynthID Audio Watermarking</a></p>
