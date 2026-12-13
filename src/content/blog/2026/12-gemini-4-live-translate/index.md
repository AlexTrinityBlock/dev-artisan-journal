---
title: "Gemini 4 Live & Gemini 4 Live Translate: Sub-Second Voice, Proactive Video, and 70+ Language Speech Translation"
description: "A technical breakdown of Google's December 2, 2026 release—covering 0.39s Time to First Audio, adjustable thinking with 79.6% Tau Voice v2 accuracy, Proactive Video, 2,000+ voices, sub-2s Live Translate across 70+ languages, Search Live, Antigravity voice mode, and all 13 compressed AVIF figures."
pubDate: 2026-12-02T23:41:03+01:00
category: "AI"
tags: ["Gemini", "Google DeepMind", "Real-time Audio", "Live Translation", "Multimodal AI", "Voice Agents"]
keywords: ["Gemini 4 Live", "Gemini 4 Live Translate", "Google DeepMind", "Real-Time Voice AI", "Multimodal AI", "Speech Translation", "Proactive Video", "Tau Voice v2", "Voice Agent", "AI Engineer"]
featured: false
author: "Alex.Hsiao"
readTime: "10 min read"
cardImage: "./cover.webp"
cardImageAlt: "Official cover graphic for Introducing Gemini 4 Live and Gemini 4 Live Translate"
---

# Gemini 4 Live & Gemini 4 Live Translate: Sub-Second Voice, Proactive Video, and 70+ Language Speech Translation

On December 2, 2026, Bo Li and Evan Crew—writing on behalf of Google's Gemini Audio Team—introduced **Gemini 4 Live** and **Gemini 4 Live Translate**, two real-time audio models built to eliminate the awkward pauses, brittle tool handoffs, and cascaded translation delays that have long separated voice AI from natural human conversation. Gemini 4 Live drops Time to First Audio (TTFA) to **0.39 seconds**, pairs adjustable thinking with parallel tool execution, adds **Proactive Video** awareness, and unlocks **2,000+ voices**, while Gemini 4 Live Translate delivers direct speech-to-speech translation across **70+ languages** in **under 2 seconds**.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCE</span> <a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-4-live-gemini-4-live-translate/" target="_blank" rel="noopener noreferrer">Introducing Gemini 4 Live and Gemini 4 Live Translate</a> — published December 2, 2026 by Bo Li and Evan Crew (Gemini Audio Team).</p>

<section class="mfig-lead">
  <div class="mfig-lead-head">
    <span class="card-tag">REAL-TIME AUDIO // GEMINI 4</span>
    <p class="mfig-lead-kicker">Three architectural breakthroughs turn streaming audio into natural dialogue.</p>
    <h3 class="mfig-lead-title">Sub-second speech, proactive visual awareness, and direct 70+ language translation.</h3>
    <p class="mfig-lead-sub">Both models run end-to-end over streaming audio and video frames, embedding imperceptible SynthID watermarks on every output stream.</p>
  </div>
  <div class="mfig-lead-grid">
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg></div>
      <div class="mfig-tag">01 / GEMINI 4 LIVE</div>
      <h4>0.39s Time to First Audio</h4>
      <p>Cuts TTFA by more than 3x vs. Gemini 3.8 Live (&gt;1s) while reaching 79.6% accuracy on Tau Voice v2 at high thinking.</p>
      <div class="mfig-meta">PARALLEL TOOLS · 2,000+ VOICES</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg></div>
      <div class="mfig-tag">02 / PROACTIVE VIDEO</div>
      <h4>Unprompted Visual Turns</h4>
      <p>Monitors live camera and screen feeds and speaks up autonomously when critical visual changes occur, leading OmniInteract and ProactiveVideoQA.</p>
      <div class="mfig-meta">OMNIINTERACT · AIRA EXPLORER</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/></svg></div>
      <div class="mfig-tag">03 / LIVE TRANSLATE</div>
      <h4>&lt;2s Across 70+ Languages</h4>
      <p>Direct speech-to-speech translation cuts start offset from &gt;3s to under 2s while preserving speaker voice and suppressing self-echo.</p>
      <div class="mfig-meta">FLORAS · ACL 60/60 · MCIF</div>
    </div>
  </div>
</section>

## Streaming Architecture & Interactive Pipeline Simulator

Traditional voice assistants stitch together three separate models—Automatic Speech Recognition (ASR), a text LLM, and Text-to-Speech (TTS)—which compounds latency at every stage and strips out prosody, speaker identity, and visual timing. Both **Gemini 4 Live** and **Gemini 4 Live Translate** process streaming audio and video frames directly, dispatching parallel tool calls or speech-to-speech translation chunks without waiting for a full turn boundary.

<figure class="mfig-fig">
  <img src="/images/gemini-4-live-translate/live-pipeline-architecture.svg" alt="Architecture diagram comparing Gemini 4 Live multimodal dialog pipeline and Gemini 4 Live Translate direct speech-to-speech pipeline" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">FIG 01 // Gemini 4 Live &amp; Live Translate Streaming Architecture</span>
    <span class="mfig-fig-sub">End-to-end audio/video streaming with adjustable thinking, parallel tool execution, Proactive Video triggers, direct S2S translation, and SynthID watermarking.</span>
  </figcaption>
</figure>

Use the interactive simulator below to switch between **Gemini 4 Live** and **Gemini 4 Live Translate**, adjust thinking levels (`Low`, `Medium`, `High`), toggle **Proactive Video** or **Automatic Echo Handling**, and inspect the resulting latency and turn-by-turn streaming trace:

<div class="g4l-demo" data-g4l-demo data-lang="en"></div>
<script src="/js/gemini-4-live-demo.js" defer></script>

## 1. Gemini 4 Live: Sub-Second Latency & Adjustable Thinking

Building on **Gemini 3.8 Live**, Gemini 4 Live cuts **Time to First Audio (TTFA)** by more than **3x**, bringing initial spoken response latency down from **over 1 second** to **0.39 seconds**. That reduction crosses the conversational threshold where interruptions, quick follow-ups, and back-channel confirmations feel immediate rather than turn-based.

<figure class="mfig-fig">
  <img src="/images/gemini-4-live-translate/benchmark-ttfa.avif" alt="Benchmark chart showing Gemini 4 Live cutting Time to First Audio by over 3x to 0.39 seconds compared to Gemini 3.8 Live" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">FIG 02 // Time to First Audio (TTFA): 0.39s vs. &gt;1s on Gemini 3.8 Live</span>
    <span class="mfig-fig-sub">Official Gemini Audio Team benchmark comparing initial audio response latency across generations.</span>
  </figcaption>
</figure>

Low latency alone is not enough if a model stalls whenever it needs external data or multi-step reasoning. Gemini 4 Live introduces **adjustable thinking levels** paired with **parallel tool execution**:

- **Immediate verbal acknowledgment:** When a request requires a tool call (such as checking inventory, querying a calendar, or inspecting a repository), Gemini 4 Live can respond verbally right away while executing the underlying tool calls asynchronously in the background.
- **Configurable reasoning depth:** Developers can dial thinking up or down per session or use case—keeping casual chat at `0.39s` TTFA on low thinking, or scaling up to high thinking for complex agentic workflows.

<figure class="mfig-fig">
  <img src="/images/gemini-4-live-translate/benchmark-reasoning-speed.avif" alt="Benchmark comparing adjustable thinking levels and reasoning speed tradeoffs in Gemini 4 Live" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">FIG 03 // Adjustable Thinking Levels &amp; Reasoning Speed</span>
    <span class="mfig-fig-sub">Developers can balance sub-second responsiveness against deeper multi-step reasoning within the same streaming model.</span>
  </figcaption>
</figure>

On **Tau Voice v2**—a benchmark evaluating real-world conversational tool use and multi-turn task completion over voice—Gemini 4 Live at high thinking reaches **79.6% accuracy**, a **+14.5 percentage point** jump over Gemini 3.8 Live's **65.1%**.

<figure class="mfig-fig">
  <img src="/images/gemini-4-live-translate/benchmark-tau-voice-v2.avif" alt="Tau Voice v2 benchmark showing Gemini 4 Live at 79.6% accuracy versus 65.1% for Gemini 3.8 Live" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">FIG 04 // Tau Voice v2 Accuracy: 79.6% vs. 65.1%</span>
    <span class="mfig-fig-sub">High thinking mode drives a +14.5-point gain on complex voice-driven tool execution tasks.</span>
  </figcaption>
</figure>

## 2. 2,000+ Voices, Custom Voice Replication & Regional Accents

Voice applications rarely fit a single persona. Google expanded the voice library across **Google AI Studio** and the **Gemini Live API** to **more than 2,000 preset voices**, giving developers fine-grained control over tone, pacing, and character across customer support, tutoring, gaming, and accessibility products.

For **Tier 3 projects**, the Gemini Live API also introduces **custom voice replication** with built-in safeguards, including **verbal consent verification** before a voice profile can be cloned and deployed. Meanwhile, consumer users in the **Gemini app** gain new **regional accents** in the voice picker—covering the **U.S., U.K., India, Indonesia, South Korea, and Brazil**.

<figure class="mfig-fig">
  <img src="/images/gemini-4-live-translate/demo-ai-studio-voices.avif" alt="Google AI Studio interface showcasing the 2,000+ preset voice library and custom voice controls for Gemini 4 Live" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">FIG 05 // 2,000+ Voices in Google AI Studio &amp; Gemini Live API</span>
    <span class="mfig-fig-sub">Preset voice catalog alongside Tier 3 custom voice replication with verbal consent verification and safety guardrails.</span>
  </figcaption>
</figure>

## 3. Proactive Video & Real-World Accessibility

Most multimodal assistants remain reactive: they only analyze a camera frame or screen share after the user explicitly asks a question. **Proactive Video** flips that interaction model so Gemini 4 Live can **speak up unprompted** when something important changes in a live camera or screen feed—available as a toggle in **Google AI Studio** and in preview via the **Gemini Live API**.

Google highlighted early accessibility testing with **Aira Explorer**, where blind and low-vision testers used a Proactive Video prototype to receive timely, unprompted spoken cues while navigating real-world environments without having to repeatedly trigger the assistant by voice.

<figure class="mfig-fig">
  <img src="/images/gemini-4-live-translate/demo-aira-proactive-video.avif" alt="Aira Explorer prototype using Gemini 4 Live Proactive Video to provide unprompted spoken navigation cues for blind and low-vision testers" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">FIG 06 // Aira Explorer Prototype with Proactive Video</span>
    <span class="mfig-fig-sub">Unprompted visual alerts assist blind and low-vision users as environmental context changes in real time.</span>
  </figcaption>
</figure>

To measure when a model should speak—and when it should stay quiet—Google evaluated Gemini 4 Live against two streaming video benchmarks:

- **OmniInteract** (`arXiv:2605.26485`): Evaluates full-duplex, real-time multimodal interaction where audio and video arrive continuously. Gemini 4 Live leads all streaming-capable systems tested.
- **ProactiveVideoQA** (`arXiv:2507.09313`): Evaluates proactive turn-taking across **WEB** and **EGO** (egocentric) video subsets, which together cover **82.7% of turns**. Gemini 4 Live again sets the top mark among streaming-capable models.

<figure class="mfig-fig">
  <img src="/images/gemini-4-live-translate/benchmark-omniinteract.avif" alt="OmniInteract benchmark results showing Gemini 4 Live leading streaming-capable multimodal systems" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">FIG 07 // OmniInteract Streaming Interaction Benchmark</span>
    <span class="mfig-fig-sub">Gemini 4 Live leads streaming-capable systems on continuous audio-visual turn management (arXiv:2605.26485).</span>
  </figcaption>
</figure>

<figure class="mfig-fig">
  <img src="/images/gemini-4-live-translate/benchmark-proactive-video-qa.avif" alt="ProactiveVideoQA benchmark results on WEB and EGO subsets covering 82.7% of turns" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">FIG 08 // ProactiveVideoQA (WEB &amp; EGO Subsets — 82.7% of Turns)</span>
    <span class="mfig-fig-sub">Evaluates timing accuracy for unprompted responses across web and egocentric video streams (arXiv:2507.09313).</span>
  </figcaption>
</figure>

## 4. Gemini 4 Live Translate: Sub-2s Speech-to-Speech Across 70+ Languages

**Gemini 4 Live Translate** advances the direct speech-to-speech architecture introduced in **Gemini 3.5 Live Translate**, cutting **start offset** from **over 3 seconds** down to **under 2 seconds** while expanding coverage to **70+ languages**. Like Gemini 4 Live, it also supports the **2,000+ preset voices** in Google AI Studio and the Gemini Live API.

A key practical upgrade for real-world hardware is **improved automatic echo handling**: when running on a phone speaker or intelligent eyewear without headphones, the model avoids picking up and re-translating its own synthesized voice output.

<figure class="mfig-fig">
  <img src="/images/gemini-4-live-translate/benchmark-translate-overview.avif" alt="Multi-metric evaluation overview for Gemini 4 Live Translate across 1,500 speech segments and 12 language pairs" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">FIG 09 // Gemini 4 Live Translate Multi-Metric Evaluation Overview</span>
    <span class="mfig-fig-sub">Evaluated on 1,500 speech segments across 12 language pairs from FLORAS, ACL 60/60, and MCIF.</span>
  </figcaption>
</figure>

Google evaluated Gemini 4 Live Translate across **1,500 speech segments** spanning **12 language pairs** drawn from three established speech translation benchmarks—**FLORAS**, **ACL 60/60**, and **MCIF**—tracking six metrics:

| Metric | What It Measures |
| :--- | :--- |
| **S2S AutoMQM** | End-to-end speech-to-speech translation accuracy and semantic fidelity |
| **UTMOSv2** | Naturalness and acoustic quality of the generated speech |
| **WavLM Similarity** | How closely translated speech preserves the original speaker's voice characteristics |
| **WavLM Consistency** | Voice stability across turns and longer utterances |
| **Start Offset** | Delay from speaker onset to the first translated audio output (`<2s`, down from `>3s`) |
| **S2S YAAL** | Yet Another Average Lagging adapted for streaming speech-to-speech translation |

<figure class="mfig-fig">
  <img src="/images/gemini-4-live-translate/benchmark-translate-start-offset.avif" alt="Start Offset benchmark showing Gemini 4 Live Translate under 2 seconds compared to over 3 seconds on Gemini 3.5 Live Translate" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">FIG 10 // Translation Start Offset: Cut from &gt;3s to &lt;2s</span>
    <span class="mfig-fig-sub">Direct streaming speech-to-speech eliminates cascaded ASR-MT-TTS handoff delays across 70+ languages.</span>
  </figcaption>
</figure>

<figure class="mfig-fig">
  <img src="/images/gemini-4-live-translate/benchmark-translate-yaal.avif" alt="S2S YAAL lagging benchmark for Gemini 4 Live Translate across 12 language pairs" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">FIG 11 // S2S YAAL Streaming Lag Comparison</span>
    <span class="mfig-fig-sub">Sustained low lagging across typologically diverse language pairs in FLORAS, ACL 60/60, and MCIF.</span>
  </figcaption>
</figure>

## 5. Product Rollout: Search Live, Antigravity, Eyewear, Meet & Ecosystem

Rather than keeping Gemini 4 Live confined to an API endpoint, Google is rolling the models out simultaneously across consumer surfaces, developer tools, wearable hardware, and real-time communications partners:

- **Search Live:** Expanding globally with **glanceable visual cards** rendered alongside real-time spoken answers so users can inspect links, prices, or directions without breaking voice flow.
- **Google Antigravity Voice Mode:** Launching in preview on **Antigravity Desktop and CLI**, enabling hands-free multi-file coding sessions where developers can verbally approve routine steps while reserving explicit click confirmations for high-impact actions.
- **Intelligent Eyewear:** Google's Intelligent Eyewear collection is available for **pre-order now** and hits **shelves on December 10**, with **Live Translate** launching initially in the **U.S. and South Korea** using automatic echo handling to prevent feedback loops.
- **Google Translate & Google Meet:** Real-time speech-to-speech translation works with **any headphones** in the Google Translate app and powers live translated conversations inside **Google Meet**.
- **Telephony & Ecosystem Partners:** WebRTC and real-time voice infrastructure partners **LiveKit, Agora, and Stream** already integrate Gemini 4 Live, alongside early partner deployments and feedback from **Aira, CUCU AI, Replicate, Zoho, Soulnests, Zee Entertainment, and Fodda**.

<figure class="mfig-fig">
  <img src="/images/gemini-4-live-translate/demo-search-live.avif" alt="Search Live global rollout showing glanceable visual cards paired with spoken Gemini 4 Live responses" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">FIG 12 // Search Live with Glanceable Visual Cards</span>
    <span class="mfig-fig-sub">Real-time spoken answers paired with scannable on-screen cards as Search Live rolls out globally.</span>
  </figcaption>
</figure>

<figure class="mfig-fig">
  <img src="/images/gemini-4-live-translate/demo-antigravity-voice.avif" alt="Google Antigravity voice mode preview in desktop and CLI for hands-free multi-file coding" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">FIG 13 // Google Antigravity Voice Mode (Desktop &amp; CLI Preview)</span>
    <span class="mfig-fig-sub">Hands-free multi-file coding with verbal approvals for routine steps and explicit clicks for high-impact actions.</span>
  </figcaption>
</figure>

<figure class="mfig-fig">
  <img src="/images/gemini-4-live-translate/demo-eyewear-translate.avif" alt="Google Intelligent Eyewear running Gemini 4 Live Translate in real-time conversation" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">FIG 14 // Intelligent Eyewear with Live Translate</span>
    <span class="mfig-fig-sub">Pre-orders open with retail availability starting December 10; Live Translate launches first in the U.S. and South Korea.</span>
  </figcaption>
</figure>

## 6. Safety, SynthID & Availability Matrix

Every audio stream generated by Gemini 4 Live and Gemini 4 Live Translate is embedded with an imperceptible **SynthID** watermark so downstream detectors can verify synthetic audio provenance without degrading speech quality. Full safety evaluations, red-teaming notes, and capability disclosures are documented in the **Gemini 4 Audio Model Card**.

| Audience | Surface / Platform | What Is Available |
| :--- | :--- | :--- |
| **Everyone** | Gemini app, Search Live, Google Translate, Google Meet, Intelligent Eyewear | Gemini 4 Live with regional accents (U.S., U.K., India, Indonesia, South Korea, Brazil); Search Live global rollout; Live Translate on any headphones in Translate, in Meet, and on Intelligent Eyewear (pre-order now, shelves Dec 10; U.S. &amp; South Korea at launch) |
| **Developers** | Google AI Studio, Gemini Live API, Google Antigravity (Desktop &amp; CLI), LiveKit / Agora / Stream | `0.39s` TTFA, adjustable thinking + parallel tool calls, `2,000+` preset voices, Proactive Video (AI Studio toggle &amp; Live API preview), Tier 3 custom voice replication with verbal consent, Antigravity voice mode preview |
| **Enterprises** | Gemini Live API, Google Meet, Google Cloud / Partner Integrations | Production S2S translation across `70+` languages (`<2s` start offset), automatic echo handling, SynthID watermarking on all output streams, Gemini 4 Audio Model Card governance documentation |

<p class="mfig-source-note"><span class="mfig-source-label">CANONICAL SOURCES</span> <a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-4-live-gemini-4-live-translate/" target="_blank" rel="noopener noreferrer">Introducing Gemini 4 Live and Gemini 4 Live Translate</a> · <a href="https://deepmind.google/models/model-cards/gemini-4-audio/" target="_blank" rel="noopener noreferrer">Gemini 4 Audio Model Card</a> · <a href="https://ai.google.dev/gemini-api/docs/live-api" target="_blank" rel="noopener noreferrer">Gemini Live API Documentation</a> · <a href="https://deepmind.google/science/synthid/" target="_blank" rel="noopener noreferrer">SynthID</a> · <a href="https://arxiv.org/abs/2605.26485" target="_blank" rel="noopener noreferrer">OmniInteract (arXiv:2605.26485)</a> · <a href="https://arxiv.org/abs/2507.09313" target="_blank" rel="noopener noreferrer">ProactiveVideoQA (arXiv:2507.09313)</a> · <a href="https://arxiv.org/abs/2507.19634" target="_blank" rel="noopener noreferrer">MCIF (arXiv:2507.19634)</a> · <a href="https://aclanthology.org/2023.iwslt-1.2/" target="_blank" rel="noopener noreferrer">ACL 60/60</a> · <a href="https://doi.org/10.1109/SLT61566.2024.10832167" target="_blank" rel="noopener noreferrer">FLORAS</a> · <a href="https://antigravity.google/" target="_blank" rel="noopener noreferrer">Google Antigravity</a> · <a href="https://blog.google/products-and-platforms/products/search/search-live-global-expansion/" target="_blank" rel="noopener noreferrer">Search Live Global Expansion</a> · <a href="https://blog.google/innovation-and-ai/technology/xr-ar/google-intelligent-eyewear-collections-pre-order/" target="_blank" rel="noopener noreferrer">Google Intelligent Eyewear Pre-Order</a></p>
