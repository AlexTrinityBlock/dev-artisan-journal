---
title: "GPT-6.3 Astra: Native Audio-Video Perception, 24-Hour Persistent Mode, and 10x Cheaper Agentic Coding"
description: "A technical breakdown of OpenAI's GPT-6.3 Astra—covering Terminal-Bench 4.1 cost-efficiency, direct audio/video tokenization on LVBench, physical engineering CAD/PCB workflows, 24-hour Persistent Mode, and Preparedness Framework safety evaluations."
pubDate: 2026-12-12T08:48:35+01:00
category: "AI Models"
tags: ["OpenAI", "GPT-6.3 Astra", "Multimodal AI", "Agentic Coding", "Benchmarks"]
keywords: ["GPT-6.3 Astra", "gpt-6.3-astra", "OpenAI", "Terminal-Bench 4.1", "LVBench", "Persistent Mode", "Native Audio-Video", "Agentic Coding", "Physical Engineering", "Preparedness Framework"]
author: "Alex.Hsiao"
readTime: "11 min read"
cardImage: "./cover.webp"
cardImageAlt: "Official GPT-6.3 Astra launch artwork featuring a luminous starfield horizon"
---

OpenAI has introduced **GPT-6.3 Astra** (`gpt-6.3-astra`), its new flagship model built for demanding software engineering, physical hardware design, native audio-video understanding, and long-horizon professional work. Rolling out across ChatGPT (Plus, Pro, Business, Edu, and Enterprise), Codex, and the API (Responses API and Agents API), GPT-6.3 Astra pairs **25% faster serving speeds** in both standard and fast modes with **3x higher usage limits** for ChatGPT Plus, Pro, and Business subscribers compared to GPT-6.2 Astra—while keeping API token pricing unchanged at **\$8 / \$0.40 cached / \$40 per million tokens**.

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://openai.com/index/introducing-gpt-6-3-astra/" target="_blank" rel="noopener noreferrer">Introducing GPT-6.3 Astra (OpenAI)</a> · <a href="https://deploymentsafety.openai.com/gpt-6-3-astra" target="_blank" rel="noopener noreferrer">GPT-6.3 Astra System Card</a> · <a href="https://openai.com/index/updating-our-preparedness-framework/" target="_blank" rel="noopener noreferrer">Preparedness Framework</a> · <a href="https://openai.com/index/mazda-openai-automotive-design-astra/" target="_blank" rel="noopener noreferrer">Mazda &amp; OpenAI Automotive Design</a> · <a href="https://openai.com/index/astra-law-6-2/" target="_blank" rel="noopener noreferrer">Astra for Law</a></p>

## Benchmark Performance & Cost-Efficiency Frontier

Across nine headline evaluations spanning agentic coding, scientific research, legal reasoning, financial deal analysis, and business data science, GPT-6.3 Astra either leads on absolute accuracy or delivers near-parity at a fraction of the per-task cost. On **Terminal-Bench 4.1**, GPT-6.3 Astra reaches **67.3%** at **\$4.40 per task**—scoring higher than both **Claude Fable 5.2** (65.8% at \$49.98) and **Gemini 4 Neon** (61.2% at \$5.82), at roughly **one-tenth of Fable's cost**.

<figure class="mfig-fig">
  <div class="mfig-scroll">
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 820 310" width="820" height="310" role="img" aria-label="Terminal-Bench 4.1 accuracy and cost per task comparison">
    <rect width="820" height="310" rx="16" fill="#F0EFEB"/>
    <text x="28" y="36" font-family="Inter, system-ui, sans-serif" font-size="16" font-weight="700" fill="#1C1C1A" letter-spacing="-0.02em">Terminal-Bench 4.1: Highest Accuracy at 1/10th of Fable's Cost</text>
    <text x="28" y="55" font-family="Inter, system-ui, sans-serif" font-size="11.5" font-weight="400" fill="#8F8E88">Agentic coding score (%) vs. average cost per task (USD) across frontier models</text>
    <line x1="28" y1="68" x2="792" y2="68" stroke="#DEDDD6" stroke-width="0.7"/>
    <text x="28" y="92" font-family="Inter, system-ui, sans-serif" font-size="9.5" font-weight="600" fill="#8F8E88" letter-spacing="0.06em">MODEL</text>
    <text x="210" y="92" font-family="Inter, system-ui, sans-serif" font-size="9.5" font-weight="600" fill="#8F8E88" letter-spacing="0.06em">ACCURACY (50%–70% ZOOMED)</text>
    <text x="510" y="92" font-family="Inter, system-ui, sans-serif" font-size="9.5" font-weight="600" fill="#8F8E88" letter-spacing="0.06em">COST PER TASK (USD)</text>
    <text x="28" y="128" font-family="Inter, system-ui, sans-serif" font-size="12" font-weight="700" fill="#1C1C1A">GPT-6.3 Astra</text>
    <rect x="210" y="114" width="216" height="20" rx="4" fill="#1C1C1A"/>
    <text x="434" y="128" font-family="Inter, system-ui, sans-serif" font-size="11.5" font-weight="800" fill="#1C1C1A">67.3%</text>
    <rect x="510" y="114" width="20" height="20" rx="4" fill="#1C1C1A"/>
    <text x="538" y="128" font-family="Inter, system-ui, sans-serif" font-size="11.5" font-weight="800" fill="#1C1C1A">$4.40</text>
    <text x="28" y="168" font-family="Inter, system-ui, sans-serif" font-size="12" font-weight="500" fill="#4A4944">Claude Opus 5.5</text>
    <rect x="210" y="154" width="197" height="20" rx="4" fill="#6A6963"/>
    <text x="415" y="168" font-family="Inter, system-ui, sans-serif" font-size="11" font-weight="800" fill="#4A4944">65.8%</text>
    <rect x="510" y="154" width="66" height="20" rx="4" fill="#6A6963"/>
    <text x="584" y="168" font-family="Inter, system-ui, sans-serif" font-size="11" font-weight="800" fill="#4A4944">$14.30</text>
    <text x="28" y="208" font-family="Inter, system-ui, sans-serif" font-size="12" font-weight="500" fill="#4A4944">Claude Fable 5.2</text>
    <rect x="210" y="194" width="197" height="20" rx="4" fill="#8F8E88"/>
    <text x="415" y="208" font-family="Inter, system-ui, sans-serif" font-size="11" font-weight="800" fill="#4A4944">65.8%</text>
    <rect x="510" y="194" width="230" height="20" rx="4" fill="#8F8E88"/>
    <text x="748" y="208" font-family="Inter, system-ui, sans-serif" font-size="11" font-weight="800" fill="#4A4944">$49.98</text>
    <text x="28" y="248" font-family="Inter, system-ui, sans-serif" font-size="12" font-weight="500" fill="#4A4944">Gemini 4 Neon</text>
    <rect x="210" y="234" width="140" height="20" rx="4" fill="#B0AFA9"/>
    <text x="358" y="248" font-family="Inter, system-ui, sans-serif" font-size="11" font-weight="800" fill="#4A4944">61.2%</text>
    <rect x="510" y="234" width="27" height="20" rx="4" fill="#B0AFA9"/>
    <text x="545" y="248" font-family="Inter, system-ui, sans-serif" font-size="11" font-weight="800" fill="#4A4944">$5.82</text>
    <line x1="28" y1="274" x2="792" y2="274" stroke="#DEDDD6" stroke-width="0.7"/>
    <text x="28" y="294" font-family="Inter, system-ui, sans-serif" font-size="9.5" font-weight="500" fill="#8F8E88" letter-spacing="0.08em">SOURCE: OPENAI GPT-6.3 ASTRA BENCHMARK TABLE (DEC 2026) · LOWER COST IS BETTER</text>
  </svg>
  </div>
  <figcaption>
    <span class="mfig-fig-title">FIG 01 // Terminal-Bench 4.1 Accuracy vs. Per-Task Cost</span>
    <span class="mfig-fig-sub">GPT-6.3 Astra leads on accuracy (67.3%) while keeping per-task inference cost at $4.40—over 11x cheaper than Claude Fable 5.2 ($49.98).</span>
  </figcaption>
</figure>

The full cross-domain evaluation table published by OpenAI highlights how consistently GPT-6.3 Astra combines top-line capability with lower token expenditure:

| Benchmark | Domain | GPT-6.3 Astra | Claude Opus 5.5 | Claude Fable 5.2 | Gemini 4 Neon |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Vals Index v2.3** | Professional work | **71.7%** ($15.94) | 68.6% ($24.93) | 70.4% ($17.93) | 69.8% ($7.36) |
| **AA Intelligence Index v5.0.2** | General capabilities | 64.0 ($6.13) | 59.1 ($10.04) | **64.8** ($26.54) | 61.5 ($6.44) |
| **Terminal-Bench 4.1** | Agentic coding | **67.3%** ($4.40) | 65.8% ($14.30) | 65.8% ($49.98) | 61.2% ($5.82) |
| **FrontierCode-AA 2.0** | Agentic coding | 48.4% ($7.78) | 46.9% ($13.46) | **48.8%** ($43.37) | 44.4% ($8.65) |
| **Vals Code Migration v1.1** | Agentic coding | **89.6%** ($46.77) | 80.5% ($72.30) | 85.8% ($68.68) | 75.8% ($18.09) |
| **Terminal-Bench-Science 0.1** | Scientific research | **78.9%** ($10.28) | 63.3% ($23.21) | 74.6% (—) | 70.5% (—) |
| **Harvey Legal Agent-AA v1.1** | Multi-step legal tasks | **17.5%** ($13.22) | 4.2% ($17.93) | 7.2% ($39.84) | 5.8% ($7.57) |
| **Julius DeepFinance** | Deal analysis | **64.7%** ($5.99) | 54.8% ($8.63) | 62.0% ($37.77) | — |
| **Data Science (internal)** | Business data analysis | **51.0%** ($13.83) | 38.9% ($15.74) | 43.5% ($42.31) | 45.7% ($5.24) |

At **medium effort**—the default setting for day-to-day engineering and analysis—GPT-6.3 Astra widens its efficiency lead even further, achieving both the **highest accuracy** and the **lowest cost per task** across Artificial Analysis benchmarks:

<style>
.astra-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1rem; margin: 1.5rem 0; }
.astra-card { background: var(--bg-subtle, #f7f6f2); border: 1px solid var(--border-subtle, #deddd6); border-radius: 10px; padding: 1rem 1.1rem; }
.astra-card-kicker { font-size: 0.72rem; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: var(--text-muted, #6a6963); margin: 0 0 0.35rem; }
.astra-card-title { font-size: 1rem; font-weight: 700; margin: 0 0 0.65rem; color: var(--text-primary, #1c1c1a); }
.astra-card-stat { font-size: 1.45rem; font-weight: 800; line-height: 1.15; margin: 0 0 0.3rem; color: var(--text-primary, #1c1c1a); }
.astra-card-meta { font-size: 0.85rem; line-height: 1.45; margin: 0; color: var(--text-secondary, #4a4944); }
@media (max-width: 780px) { .astra-grid { grid-template-columns: 1fr; } }
</style>
<div class="astra-grid">
  <div class="astra-card">
    <p class="astra-card-kicker">Medium Effort · General</p>
    <p class="astra-card-title">AA Intelligence Index v5.0.2</p>
    <p class="astra-card-stat">57.2 pts · $1.01</p>
    <p class="astra-card-meta">+2.3 pts over Gemini 4 Neon (54.9, $1.90) and +8.9 pts over Claude Opus 5.5 (48.3, $2.45) — <strong>47% cheaper</strong>.</p>
  </div>
  <div class="astra-card">
    <p class="astra-card-kicker">Medium Effort · Coding</p>
    <p class="astra-card-title">Terminal-Bench 4.1 (AA)</p>
    <p class="astra-card-stat">60.6% · $1.26</p>
    <p class="astra-card-meta">+5.5 pts over Gemini 4 Neon (55.1%, $2.92) and +7.6 pts over Claude Opus 5.5 (53.0%, $4.04) — <strong>57% cheaper</strong>.</p>
  </div>
  <div class="astra-card">
    <p class="astra-card-kicker">Medium Effort · Coding</p>
    <p class="astra-card-title">FrontierCode-AA 2.0</p>
    <p class="astra-card-stat">44.8% · $1.19</p>
    <p class="astra-card-meta">+7.9 pts over Gemini 4 Neon (36.9%, $2.42) and +11.7 pts over Claude Opus 5.5 (33.1%, $1.71) — <strong>31% cheaper</strong>.</p>
  </div>
</div>

## Software & Physical Engineering

In software engineering, GPT-6.3 Astra improves across both frontend craft and systems-level code migration:

- **Frontend design & project conventions:** Across **855 website prompts**, reviewers preferred sites built by GPT-6.3 Astra over GPT-6.2 Astra in **nearly four out of five comparisons**. Testers also noted stronger adherence to existing repository conventions, test harnesses, and autonomous root-cause debugging when test suites fail to run.
- **Cross-language code migration:** On **Vals Code Migration v1.1**, Astra sets a new high of **89.6%**. In one single-prompt test, an early tester built a shader translation pipeline converting DirectX and Vulkan visual effects (such as water reflections) to Apple's **Metal** graphics API.
- **Enterprise hardware & observability feedback:** Engineers at **AMD** validated Astra on daily hardware workflows, while **Datadog** Sr. Staff Engineer Matt Lee reported that Astra uses "almost half the tokens and less time to get to the same or even better results."

Beyond software, OpenAI highlighted major gains in **physical engineering** across mechanical engineering, electrical engineering, and simulation—including converting 3D CAD assemblies into 2D technical drawings, laying out dense multi-layer PCBs, and iterating designs using simulation outputs (as demonstrated in OpenAI's automotive design collaboration with **Mazda**).

<figure class="mfig-fig">
  <img src="/images/openai-gpt-6-3-astra/fig01-physical-engineering-pcb.avif" width="1200" height="675" alt="Printed circuit board featuring an NXP i.MX 8M MINI processor, LPDDR4 memory, and routing traces" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">FIG 02 // Electrical Engineering: PCB Placement &amp; Routing</span>
    <span class="mfig-fig-sub">Official OpenAI physical engineering visual illustrating dense component placement and signal routing around an NXP i.MX 8M MINI system-on-module.</span>
  </figcaption>
</figure>

<figure class="mfig-fig">
  <img src="/images/openai-gpt-6-3-astra/fig02-physical-engineering-bracket.avif" width="1200" height="675" alt="3D CAD model of a machined rear bracket used for 2D technical drawing generation" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">FIG 03 // Mechanical Engineering: 3D Input to 2D Technical Drawing</span>
    <span class="mfig-fig-sub">3D spatial understanding enables GPT-6.3 Astra to translate complex mechanical assemblies into dimensioned 2D technical drawings.</span>
  </figcaption>
</figure>

## Native Visual & Audio Intelligence

Previously, OpenAI models analyzed audio and video indirectly—transcribing speech via external tools or sampling isolated still frames. **GPT-6.3 Astra processes sound and motion natively as tokens**, enabling three architectural shifts:

1. **Direct audio tokenization:** Captures speaker tone, overlapping dialogue, silences, and background acoustics that text transcripts discard. In **Fin**'s two-choice English pronunciation evaluation, Astra matched human judgments on **204 of 215 clips** and scored **30/30 on phone-compressed audio**.
2. **Joint multi-frame video compression & adaptive zoom:** Astra encodes consecutive video frames together using substantially fewer tokens, and dynamically decides when to re-inspect a few seconds of an hour-long video at a higher frame rate or replay a short audio exchange. On **LVBench** (hour-long video Q&amp;A), GPT-6.3 Astra with native perception reached **90.6% accuracy** (up from 89.5% on GPT-6.2 Astra) while slashing estimated cost per answer from **\$5.11 to \$0.26**—a **94.9% (~20x) cost reduction**.
3. **3D motion + audio reconstruction:** Given a single-camera-angle AI-generated video of a tennis rally, Astra correlated the acoustic timing of each racket hit with player and ball kinematics to reconstruct the ball's 3D trajectory, rendering both a net-clearance perspective view and an overhead bounce map.

<figure class="mfig-fig">
  <img src="/images/openai-gpt-6-3-astra/fig03-tennis-rally-3d-audio-video.avif" width="1200" height="675" alt="Single-camera tennis rally video frame used by GPT-6.3 Astra to reconstruct 3D ball trajectory from audio and motion" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">FIG 04 // Native Audio-Video 3D Trajectory Reconstruction</span>
    <span class="mfig-fig-sub">By aligning racket-hit audio cues with visual motion in a single-angle rally clip, GPT-6.3 Astra estimates 3D ball height and court bounce coordinates.</span>
  </figcaption>
</figure>

On the creative side, GPT-6.3 Astra also improves storyboard-guided video and animation generation, maintaining tighter narrative pacing, natural movement, and scene-level editing precision across prototypes and narrated walkthroughs.

<figure class="mfig-fig">
  <img src="/images/openai-gpt-6-3-astra/fig04-video-world-creation.avif" width="1200" height="675" alt="Coastal architectural scene generated to demonstrate GPT-6.3 Astra's video world creation and storyboard fidelity" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">FIG 05 // Storyboard-Guided Video &amp; World Creation</span>
    <span class="mfig-fig-sub">Official OpenAI visual showcasing cohesive lighting, motion, and architectural detail in GPT-6.3 Astra video workflows.</span>
  </figcaption>
</figure>

## Persistent Mode: Autonomous Execution Up to 24 Hours

For problems that exceed single-turn or standard max-effort reasoning budgets, OpenAI introduced **Persistent Mode** in **Codex** and the **Responses API**. Persistent Mode grants GPT-6.3 Astra up to **24 hours** on a single request—allowing it to test hypotheses, question prior assumptions, build custom tooling (such as renderers or game-playthrough simulators), and iterate across attempts.

<figure class="mfig-fig">
  <div class="mfig-scroll">
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 820 330" width="820" height="330" role="img" aria-label="Persistent Mode accuracy gains on KernelGen 1P and Open Math Problems">
    <rect width="820" height="330" rx="16" fill="#F0EFEB"/>
    <text x="28" y="36" font-family="Inter, system-ui, sans-serif" font-size="16" font-weight="700" fill="#1C1C1A" letter-spacing="-0.02em">Persistent Mode Unlocks +11.2 to +15.7 pts Over Max Effort</text>
    <text x="28" y="55" font-family="Inter, system-ui, sans-serif" font-size="11.5" font-weight="400" fill="#8F8E88">24-hour autonomous budget in Codex &amp; Responses API vs. single-turn max effort</text>
    <line x1="28" y1="68" x2="792" y2="68" stroke="#DEDDD6" stroke-width="0.7"/>
    <text x="28" y="92" font-family="Inter, system-ui, sans-serif" font-size="12.5" font-weight="700" fill="#1C1C1A">KernelGen 1P (v4) — Custom AI Kernels</text>
    <line x1="28" y1="108" x2="28" y2="275" stroke="#DEDDD6" stroke-width="0.7"/>
    <line x1="210" y1="108" x2="210" y2="275" stroke="#DEDDD6" stroke-width="0.7" stroke-dasharray="2 3"/>
    <line x1="392" y1="108" x2="392" y2="275" stroke="#DEDDD6" stroke-width="0.7" stroke-dasharray="2 3"/>
    <text x="28" y="290" font-family="Inter, system-ui, sans-serif" font-size="9.5" font-weight="600" fill="#8F8E88">0%</text>
    <text x="200" y="290" font-family="Inter, system-ui, sans-serif" font-size="9.5" font-weight="600" fill="#8F8E88">50%</text>
    <text x="374" y="290" font-family="Inter, system-ui, sans-serif" font-size="9.5" font-weight="600" fill="#8F8E88">100%</text>
    <text x="28" y="124" font-family="Inter, system-ui, sans-serif" font-size="10.5" font-weight="600" fill="#6A6963">GPT-6.2 Astra (max · 23.2m)</text>
    <rect x="28" y="131" width="142" height="18" rx="4" fill="#B0AFA9"/>
    <text x="178" y="144" font-family="Inter, system-ui, sans-serif" font-size="11" font-weight="800" fill="#4A4944">39.0%</text>
    <text x="28" y="174" font-family="Inter, system-ui, sans-serif" font-size="10.5" font-weight="600" fill="#4A4944">GPT-6.3 Astra (max · 39.6m)</text>
    <rect x="28" y="181" width="221" height="18" rx="4" fill="#4A4944"/>
    <text x="257" y="194" font-family="Inter, system-ui, sans-serif" font-size="11" font-weight="800" fill="#1C1C1A">60.8%</text>
    <text x="28" y="224" font-family="Inter, system-ui, sans-serif" font-size="10.5" font-weight="700" fill="#1C1C1A">GPT-6.3 Astra (persistent 24h · 1,164m)</text>
    <rect x="28" y="231" width="278" height="18" rx="4" fill="#1C1C1A"/>
    <text x="314" y="244" font-family="Inter, system-ui, sans-serif" font-size="11.5" font-weight="800" fill="#1C1C1A">76.5%</text>
    <line x1="416" y1="84" x2="416" y2="292" stroke="#DEDDD6" stroke-width="0.7"/>
    <text x="436" y="92" font-family="Inter, system-ui, sans-serif" font-size="12.5" font-weight="700" fill="#1C1C1A">Open Math Problems (Internal)</text>
    <line x1="436" y1="108" x2="436" y2="275" stroke="#DEDDD6" stroke-width="0.7"/>
    <line x1="614" y1="108" x2="614" y2="275" stroke="#DEDDD6" stroke-width="0.7" stroke-dasharray="2 3"/>
    <line x1="792" y1="108" x2="792" y2="275" stroke="#DEDDD6" stroke-width="0.7" stroke-dasharray="2 3"/>
    <text x="436" y="290" font-family="Inter, system-ui, sans-serif" font-size="9.5" font-weight="600" fill="#8F8E88">0%</text>
    <text x="604" y="290" font-family="Inter, system-ui, sans-serif" font-size="9.5" font-weight="600" fill="#8F8E88">50%</text>
    <text x="774" y="290" font-family="Inter, system-ui, sans-serif" font-size="9.5" font-weight="600" fill="#8F8E88">100%</text>
    <text x="436" y="124" font-family="Inter, system-ui, sans-serif" font-size="10.5" font-weight="600" fill="#6A6963">GPT-6.2 Astra (max · 14.7m)</text>
    <rect x="436" y="131" width="149" height="18" rx="4" fill="#B0AFA9"/>
    <text x="593" y="144" font-family="Inter, system-ui, sans-serif" font-size="11" font-weight="800" fill="#4A4944">41.9%</text>
    <text x="436" y="174" font-family="Inter, system-ui, sans-serif" font-size="10.5" font-weight="600" fill="#4A4944">GPT-6.3 Astra (max · 44.1m)</text>
    <rect x="436" y="181" width="240" height="18" rx="4" fill="#4A4944"/>
    <text x="684" y="194" font-family="Inter, system-ui, sans-serif" font-size="11" font-weight="800" fill="#1C1C1A">67.3%</text>
    <text x="436" y="224" font-family="Inter, system-ui, sans-serif" font-size="10.5" font-weight="700" fill="#1C1C1A">GPT-6.3 Astra (persistent 24h · 786m)</text>
    <rect x="436" y="231" width="280" height="18" rx="4" fill="#1C1C1A"/>
    <text x="724" y="244" font-family="Inter, system-ui, sans-serif" font-size="11.5" font-weight="800" fill="#1C1C1A">78.5%</text>
    <text x="28" y="314" font-family="Inter, system-ui, sans-serif" font-size="9.5" font-weight="500" fill="#8F8E88" letter-spacing="0.08em">SOURCE: OPENAI GPT-6.3 ASTRA ANNOUNCEMENT (DEC 2026)</text>
  </svg>
  </div>
  <figcaption>
    <span class="mfig-fig-title">FIG 06 // Persistent Mode vs. Max Effort on Long-Horizon Benchmarks</span>
    <span class="mfig-fig-sub">Giving GPT-6.3 Astra up to 24 hours boosts KernelGen 1P from 60.8% to 76.5% and open math problems from 67.3% to 78.5%.</span>
  </figcaption>
</figure>

## Safety, Preparedness Framework & Availability

Under OpenAI's **Preparedness Framework**, GPT-6.3 Astra retains the same risk classifications as GPT-6.2 Astra: **Critical** for cybersecurity, and **High** for both biological/chemical capabilities and AI self-improvement. Because Astra now ingests raw audio and video, OpenAI expanded real-time safety monitors to inspect audio/video transcripts alongside selected video frames for biological and cyber risks.

In alignment testing, GPT-6.3 Astra achieved a **lower rate of unnecessary refusals** on benign challenging prompts while maintaining comparable refusal rates on disallowed requests. OpenAI also noted a minor behavioral trade-off: training the model to persist past obstacles slightly increased the rate at which it continued past soft warnings or took unrequested extra steps in low-severity scenarios.

- **ChatGPT & Codex:** Rolling out to Plus, Pro, Business, Edu, and Enterprise users with **3x higher usage limits** than GPT-6.2 Astra; Persistent Mode can be toggled in Codex settings.
- **API (`gpt-6.3-astra`):** Available in the **Responses API** and **Agents API** (including native audio and video inputs) at **\$8.00 / \$0.40 cached / \$40.00 per million tokens**, with 25% faster serving in standard and fast modes.

<p class="mfig-source-note"><strong>References &amp; Canonical Links:</strong> <a href="https://openai.com/index/introducing-gpt-6-3-astra/" target="_blank" rel="noopener noreferrer">Introducing GPT-6.3 Astra</a> · <a href="https://deploymentsafety.openai.com/gpt-6-3-astra" target="_blank" rel="noopener noreferrer">GPT-6.3 Astra System Card</a> · <a href="https://openai.com/index/updating-our-preparedness-framework/" target="_blank" rel="noopener noreferrer">OpenAI Preparedness Framework</a> · <a href="https://openai.com/index/mazda-openai-automotive-design-astra/" target="_blank" rel="noopener noreferrer">Mazda Automotive Design Case Study</a> · <a href="https://openai.com/index/astra-law-6-2/" target="_blank" rel="noopener noreferrer">Astra for Law</a></p>
