---
title: "OpenAI Skydive & GPT-6.1 Terra: 26x Faster Computer Use, Continuous Video/Audio Streaming & Two-Tier Safety Architecture"
description: "OpenAI launches Skydive on macOS 26+ powered by GPT-6.1 Terra, replacing discrete screenshot loops with continuous desktop video and audio token streaming for 17x-26x faster actions and ~2-minute OSWorld 2.1 tasks under a two-tier safety monitor."
pubDate: 2026-12-17T01:10:00+08:00
category: "AI"
tags: ["OpenAI", "Skydive", "GPT-6.1 Terra", "Computer Use", "AI Agents", "AI Safety", "macOS"]
keywords: ["OpenAI Skydive", "GPT-6.1 Terra", "ChatGPT Skydive macOS", "Continuous Video Streaming", "Audio Token Streaming", "Screenshot Loop Bottleneck", "OSWorld 2.1 Benchmark", "Two-Tier Safeguards", "Reasoning Monitor", "First-Tier Probes", "Preparedness Framework", "ExploitBench", "Model Safety Parity", "Codex Harness", "Pro 500 Fastest", "macOS 26"]
featured: false
author: "Alex.Hsiao"
readTime: "11 min read"
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover illustrating OpenAI Skydive powered by GPT-6.1 Terra for real-time macOS computer use"
---

# OpenAI Skydive & GPT-6.1 Terra: 26x Faster Computer Use, Continuous Video/Audio Streaming & Two-Tier Safety Architecture

<figure class="mfig">
  <img src="/images/gpt-skydive/fig01-skydive-filmstrip.avif" alt="Official OpenAI diagram comparing Previous computer use (step-by-step screenshot request, upload, action, and new screenshot) against Skydive (continuous Live Video, Live Audio, and overlapping Model Action stream)" width="1400" height="843" loading="eager" />
  <figcaption>Figure 1 — Official OpenAI architecture comparison from <em>Meet Skydive</em>: legacy turn-based screenshot-action polling versus Skydive's continuous live video and audio token stream. Source: <a href="https://openai.com/index/meet-skydive/" target="_blank" rel="noopener noreferrer">Meet Skydive: Use your computer at the speed of thought</a>.</figcaption>
</figure>

On December 14, 2026, OpenAI introduced **Skydive**, a real-time **Computer Use** interface integrated directly into the ChatGPT desktop app for **macOS (`macOS 26+`)**, powered by **GPT-6.1 Terra** (with Windows support slated for a later release). Instead of forcing an AI agent to pause, request a static screenshot, wait for vision encoding, execute one click, and repeat, Skydive streams a **continuous live desktop video feed** and **direct audio token stream** into the model. The result is **17× faster** action response on the Default tier and **26× faster** on the Fastest tier compared to existing ChatGPT computer use—cutting average **OSWorld 2.1** task completion time from **11 minutes** down to **~2 minutes**—while introducing a redesigned synchronous **two-tier safety stack** to keep pace with real-time execution.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://openai.com/index/meet-skydive/" target="_blank" rel="noopener noreferrer">Meet Skydive: Use your computer at the speed of thought</a> · <a href="https://deploymentsafety.openai.com/gpt-6-1-terra/skydive" target="_blank" rel="noopener noreferrer">Addendum to GPT-6 Astra System Card: GPT-6.1 Terra (Section 10: Skydive)</a> · <a href="https://openai.com/index/introducing-gpt-6-1-terra/" target="_blank" rel="noopener noreferrer">Introducing GPT-6.1 Terra</a> · <a href="https://learn.chatgpt.com/docs/features/skydive" target="_blank" rel="noopener noreferrer">ChatGPT Learn Docs: Skydive</a> · <a href="https://help.openai.com/en/articles/20001745-using-skydive-on-your-mac" target="_blank" rel="noopener noreferrer">OpenAI Help Center: Using Skydive on your Mac</a> · <a href="https://osworld-v2.xlang.ai/" target="_blank" rel="noopener noreferrer">OSWorld 2.1 Benchmark</a></p>

---

## 1. Plain-Language Primer & Key Terms Cheat Sheet

Before diving into streaming pipelines, benchmarks, weekly allowances, and **System Card** (OpenAI's official safety and capability evaluation report) safety evaluations, here is a plain-language cheat sheet for every technical term and acronym covered in this guide:

| Term / Acronym | Plain-Language Meaning |
| :--- | :--- |
| **GPT-6.1 Terra** | OpenAI's fast, work-oriented frontier model family optimized for visual reasoning, high-volume professional tasks, and low-latency desktop **Computer Use**. |
| **Computer Use** | An AI capability where a model perceives a graphical desktop (windows, buttons, text fields) and operates it directly using mouse clicks, scrolling, and keyboard shortcuts. |
| **Screenshot Loop** | The legacy stop-and-wait cycle where an agent captures a single static image of the screen, sends it to the server, waits for an inference pass, performs one action, and repeats—accumulating heavy round-trip latency. |
| **Live Video / Audio Token Streaming** | Continuously feeding compressed desktop video frames and system/microphone audio directly as model tokens in real time, allowing the model to observe animations, UI state changes, and spoken corrections without stopping between turns. |
| **On-screen Overlay** | Translucent visual highlights, arrows, or annotations drawn directly on top of your macOS screen so Skydive can show you where to click or guide you through unfamiliar software. |
| **macOS 26** | The minimum Apple desktop operating system version (`macOS 26+`) required to run Skydive's native screen-capture, audio-streaming, and accessibility-control hooks inside the ChatGPT desktop app. |
| **OSWorld 2.1** | An open academic benchmark that tests AI agents on realistic, multi-step tasks across real desktop applications (spreadsheets, browsers, terminals, file managers) inside a live OS environment. |
| **Preparedness Framework** | OpenAI's formal risk-governance protocol that classifies frontier capabilities into severity tiers (such as **High** or **Critical**) across domains like Cybersecurity and Biological & Chemical risks before deployment. |
| **Two-Tier Safeguards / Reasoning Monitor** | A synchronized, two-stage safety architecture: lightweight **first-tier probes** scan live streams and model activations instantly, escalating flagged actions to a deeper **second-tier reasoning monitor** that decides whether to block the action before it executes. |
| **Recall** | In safety monitoring, the percentage of truly harmful or concerning cases that a detector successfully catches (higher recall means fewer missed risks). |
| **ExploitBench** | An automated adversarial robustness benchmark used to stress-test models and safety monitors against large-scale vulnerability discovery and exploit attempts. |
| **Jailbreak** | A crafted prompt, visual injection, or multi-step sequence designed to trick an AI agent into bypassing its safety rules. |
| **Red Teaming** | Structured adversarial testing where human security researchers actively try to break, hijack, or misuse the system to uncover failure modes before or alongside release. |
| **A100-equivalent GPU-hours** | A standardized measure of total compute spent on an evaluation, normalized to the runtime of one NVIDIA A100 data-center GPU for one hour. |
| **Codex** | OpenAI's agentic software-engineering harness and coding environment, used as a baseline in **Model Safety Parity** evaluations to verify that Skydive's desktop harness does not weaken safety behavior. |
| **API (Application Programming Interface)** | A programmatic interface allowing developers to call models from code; Skydive ships as a consumer/business desktop interface in the ChatGPT macOS app rather than a raw API endpoint. |
| **EEA** | **European Economic Area**—the EU member states plus Iceland, Liechtenstein, and Norway (noted separately in Skydive's regional launch availability alongside the UK and Switzerland). |

---

## 2. How Skydive Works: From Screenshot Loops to Continuous Streaming

Traditional AI computer-use agents suffer from a structural bottleneck: **discrete turn-based polling**. Every click requires capturing a fresh screenshot, encoding it, waiting for the model to generate a single coordinate action, executing that action, and capturing another screenshot to verify what happened. Even when each individual inference call is fast, chaining 30 to 60 steps turns a routine two-minute workflow into an 11-minute wait.

<figure class="mfig">
  <img src="/images/gpt-skydive/fig04-streaming-vs-screenshot-loop.svg" alt="Monochrome architecture comparison showing Legacy Screenshot-Loop Computer Use (~11 min OSWorld 2.1 avg task time, 1x baseline) versus OpenAI Skydive Continuous Video and Audio Token Stream (~2 min OSWorld 2.1 avg task time, 17x-26x faster actions)" width="880" height="440" loading="lazy" />
  <figcaption>Figure 2 — Architectural contrast between legacy stop-and-wait screenshot polling and GPT-6.1 Terra's continuous video + audio token stream with synchronous two-tier safety gating.</figcaption>
</figure>

Skydive replaces that stop-and-wait loop with a unified perception-action stream:

- **Continuous Live Video & Direct Audio Token Streaming:** The ChatGPT macOS app streams a live video feed of the desktop alongside direct audio tokens. Because **GPT-6.1 Terra** sees continuous motion and hears audio context in real time, it can react to loading spinners, scrolling inertia, and spoken user corrections mid-flight.
- **Voice, Typing & Quick Launch (`Command + D`):** Users can invoke Skydive from the ChatGPT sidebar entry point or the macOS Dock icon, then instruct it by speaking naturally or typing via `Command + D`.
- **On-Screen Overlays & Annotations:** Rather than always taking the wheel, Skydive can draw **on-screen overlays** and visual annotations directly on your display—pointing out buttons, menus, or settings when you want guidance inside unfamiliar software.
- **Real-Time Steering & Instant Human Priority:** You never surrender control of your Mac. Your physical mouse and keyboard **always take priority** over the agent. You can talk over Skydive mid-task to redirect it, press `Control + Space` to steer or pause, or press `Esc` twice within 1 second (`Esc` × 2) to stop execution immediately. For sensitive actions—such as sending a message or permanently deleting files—Skydive automatically pauses for explicit human confirmation.

<figure class="mfig">
  <img src="/images/gpt-skydive/fig02-chatgpt-entry-point.avif" alt="ChatGPT desktop app for macOS sidebar showing the Open Skydive hover button next to the OpenAI logo" width="1400" height="788" loading="lazy" />
  <figcaption>Figure 3 — Launching Skydive directly from the ChatGPT macOS desktop app sidebar entry point. Source: <a href="https://learn.chatgpt.com/docs/features/skydive" target="_blank" rel="noopener noreferrer">ChatGPT Learn Docs: Skydive</a>.</figcaption>
</figure>

<figure class="mfig">
  <img src="/images/gpt-skydive/fig03-macos-dock-hover.avif" alt="macOS Dock showing the dedicated Skydive app icon next to ChatGPT and Calculator" width="1400" height="788" loading="lazy" />
  <figcaption>Figure 4 — Skydive's dedicated macOS Dock icon for rapid invocation alongside ChatGPT. Source: <a href="https://help.openai.com/en/articles/20001745-using-skydive-on-your-mac" target="_blank" rel="noopener noreferrer">OpenAI Help Center: Using Skydive on your Mac</a>.</figcaption>
</figure>

---

## 3. Benchmarks & Speed: 17×–26× Faster Actions & OSWorld 2.1

OpenAI's headline claim of *"over 10× faster"* computer use comes from measuring both per-action response latency and end-to-end multi-step task completion on **OSWorld 2.1**:

| Metric / Benchmark | Legacy ChatGPT Computer Use | Skydive (Default Tier) | Skydive (Fastest Tier) | Human Baseline |
| :--- | :--- | :--- | :--- | :--- |
| **Action Response Speed** | 1× baseline (`GPT-6.1 Terra` Fast tier loop) | **17× faster** | **26× faster** | — |
| **OSWorld 2.1 Avg. Task Time** | **11 minutes** | **~2 minutes** (**>5× faster**) | — | **1.6 hours** (median) |
| **OSWorld 2.1 Task Accuracy** | Baseline | **Comparable accuracy** | — | — |

The distinction between **17×–26× action speed** and **>5× end-to-end task speedup** is an important engineering detail: action latency drops by more than an order of magnitude because the model no longer blocks on discrete screenshot round trips, while total wall-clock task time (~2 minutes vs. 11 minutes) also includes real application load times, network fetches, and OS animations that cannot be accelerated by inference speed alone.

---

## 4. Plans, Weekly Allowances & Regional Availability

Skydive draws from a **shared weekly usage allowance** alongside **ChatGPT Work** and **Codex**. Notably, **background listening counts toward your weekly allowance** whenever a live session is active, so closing or pausing idle sessions preserves quota.

| Plan Tier | Weekly Skydive Allowance | Speed Tiers Available | Regional Availability at Launch |
| :--- | :--- | :--- | :--- |
| **Plus** | Excluded (not included) | — | — |
| **Business Standard** | Excluded (not included) | — | — |
| **Pro 100** | **5 hours / week** | Default | Supported regions (excludes EEA, UK, Switzerland) |
| **Pro 200** | **10 hours / week** | Default | Supported regions (excludes EEA, UK, Switzerland) |
| **Pro 500** | **25 hours / week** (Default) / **2.7 hours / week** (Fastest) | Default + **Fastest** (Pro 500 exclusive) | Supported regions (excludes EEA, UK, Switzerland) |
| **Business Premium** | **5 hours / week** | Default | **Global** (includes EEA, UK, and Switzerland) |

---

## 5. Privacy, Preparedness & Two-Tier Safety Architecture (System Card Section 10)

Because Skydive continuously streams desktop video and microphone audio at **17×–26×** the action rate of older agents, OpenAI documented a dedicated safety architecture in **Section 10 (*Skydive*)** of the *Addendum to GPT-6 Astra System Card: GPT-6.1 Terra*.

### Data Retention & Privacy Guarantees

- **No raw media retention by default:** OpenAI states that Skydive **does not save or retain** raw screen images, desktop video streams, or microphone audio.
- **Safety-flag exception:** Raw media is only retained if an automated safety check flags a concern; in normal operation, only the **transcript, text summary, and action log** are kept.

### Preparedness Framework & Two-Tier Synchronous Safeguards

Under OpenAI's **Preparedness Framework**, **GPT-6.1 Terra** carries a **Critical** classification in **Cybersecurity** and a **High** classification in **Biological & Chemical** capabilities. Legacy offline or slow reasoning monitors could not keep up with continuous video/audio streaming without reintroducing the exact latency Skydive eliminated. OpenAI therefore deployed a **two-tier synchronous safeguard stack**:

1. **First-Tier Real-Time Probes:** Lightweight, low-latency probes run directly on live activations and streams to flag potential Misalignment or Biological risks instantaneously.
   - **Misalignment probe recall:** **82.1%** (up from 80.7% baseline).
   - **Biological risk probe recall:** **90.3%**.
2. **Second-Tier Reasoning Monitor:** Any trajectory flagged by the first tier is escalated synchronously to a faster reasoning monitor that evaluates intent and blocks unsafe actions *before* they execute on the user's Mac.
   - **Misalignment reasoning monitor recall:** **99.6%** (up from 99.5%).
   - **Biological risk reasoning monitor recall:** **95.3%** (up from 80.0%).
   - **Cybersecurity reasoning monitor recall:** **90.3%** (up from 77.3%).

### Model Safety Parity, ExploitBench & Human Red Teaming

- **Model Safety Parity vs. Codex:** OpenAI evaluated whether giving `GPT-6.1 Terra` a live macOS desktop harness degraded its safety adherence compared to its coding harness (**Codex**). Evaluations confirmed **Model Safety Parity** (~98%–100% parity ratings across hazard-resistance and safety instruction-following checks).
- **ExploitBench Automated Robustness:** OpenAI invested **~130,000 A100-equivalent GPU-hours** running automated adversarial stress tests against **4,598 candidate jailbreaks** to harden the streaming monitor against prompt injections and multi-step exploit chains.
- **Human Red Teaming:** **18 human red teamers** spent **~400 hours** probing Skydive's live macOS execution environment, surfacing **31 initial findings**. After mitigations, **24 findings were retested**: **16/24 did not reproduce**, **2/24 partially reproduced**, and **6/24 reproduced**—highlighting both the effectiveness of the synchronous two-tier stack and the ongoing challenge of securing real-time desktop agents.

---

## 6. Key Takeaways for Builders & Power Users

1. **Streaming beats polling for Graphical User Interface (GUI) agents:** Moving from discrete screenshot loops to continuous video + audio token streams is what unlocks both **17×–26×** action responsiveness and natural mid-task voice steering.
2. **Safety monitors must match execution speed:** High-speed computer use is impossible to govern with slow post-hoc checks; pairing fast **first-tier activation probes** (82.1%–90.3% recall) with a synchronous **second-tier reasoning monitor** (90.3%–99.6% recall) is the blueprint for real-time agentic safety.
3. **Human-in-the-loop ergonomics matter:** Instant hardware priority (mouse/keyboard override), `Control + Space`, `Esc` × 2, and automatic pauses before destructive actions make high-speed desktop autonomy practical for daily macOS workflows.

<p class="mfig-source-note"><span class="mfig-source-label">CANONICAL SOURCES</span> <a href="https://openai.com/index/meet-skydive/" target="_blank" rel="noopener noreferrer">Meet Skydive: Use your computer at the speed of thought</a> · <a href="https://deploymentsafety.openai.com/gpt-6-1-terra/skydive" target="_blank" rel="noopener noreferrer">Addendum to GPT-6 Astra System Card: GPT-6.1 Terra (Section 10: Skydive)</a> · <a href="https://openai.com/index/introducing-gpt-6-1-terra/" target="_blank" rel="noopener noreferrer">Introducing GPT-6.1 Terra</a> · <a href="https://learn.chatgpt.com/docs/features/skydive" target="_blank" rel="noopener noreferrer">ChatGPT Learn Docs: Skydive</a> · <a href="https://help.openai.com/en/articles/20001745-using-skydive-on-your-mac" target="_blank" rel="noopener noreferrer">OpenAI Help Center: Using Skydive on your Mac</a> · <a href="https://osworld-v2.xlang.ai/" target="_blank" rel="noopener noreferrer">OSWorld 2.1 Benchmark</a></p>
