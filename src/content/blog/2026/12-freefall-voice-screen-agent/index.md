---
title: "Freefall Deep Dive: Voice-Driven Screen Agent Architecture, Six-Clock Latency & Benchmarks in v0.3.0"
description: "An engineering deep dive into Freefall v0.3.0: its 'One Brain, One Client per OS' architecture, change-gated screen streaming, local VAD/STT, ~1 ms Instant Commands, streaming line-by-line planner, Typed Decision Models, six-clock telemetry, safety gates, and official benchmarks vs. OpenAI Skydive and HeyClicky."
pubDate: 2026-12-18
category: "AI"
tags: ["Freefall", "Voice Agent", "Screen Agent", "Computer Use", "MCP", "Local STT", "macOS", "Open Source"]
keywords: ["Freefall", "Freefall v0.3.0", "walidboulanouar/freefall", "Voice Screen Agent", "Computer Use Agent", "VAD", "STT", "ONNX", "whisper.cpp", "Parakeet", "Dexter-1", "MCP", "Model Context Protocol", "Typed Decision Model", "gpt-6-luna", "OpenAI Skydive", "HeyClicky", "Six Clocks", "Accessibility API", "SwiftUI"]
featured: false
author: "Alex.Hsiao"
readTime: "16 min read"
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover for Freefall v0.3.0 deep dive illustrating voice-driven screen agent architecture, live streaming planner, and six-clock latency telemetry"
---

Most computer-use agents still feel like watching a batch script think: you speak or type a prompt, wait several seconds for a full **Large Language Model (`LLM`)** response, wait again for a screenshot round-trip, and hope the cursor does not click the wrong button after the window has already shifted. **Freefall** (`walidboulanouar/freefall`, created by Walid Boulanouar under the **Massachusetts Institute of Technology (`MIT`)** permissive open-source license, with **25.5k+ GitHub stars**) approaches desktop automation as a real-time systems problem rather than a turn-based chat loop. Released on December 17, 2026, **Freefall `v0.3.0`** pairs a **Command-Line Interface (`CLI`)** and Python brain with native operating system (`OS`) clients so voice and screen changes stream continuously, while every action is executed the instant its line is emitted.

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://github.com/walidboulanouar/freefall" target="_blank" rel="noopener noreferrer">walidboulanouar/freefall (GitHub Repository)</a> · <a href="https://github.com/walidboulanouar/freefall/releases/tag/v0.3.0" target="_blank" rel="noopener noreferrer">Freefall v0.3.0 Release Notes</a> · <a href="https://freefall.run/" target="_blank" rel="noopener noreferrer">Freefall Official Website</a> · <a href="https://github.com/walidboulanouar/freefall/blob/main/BENCHMARKS.md" target="_blank" rel="noopener noreferrer">Freefall Official Benchmarks (BENCHMARKS.md)</a></p>

Instead of locking you into a single cloud vendor or a $100/month subscription, Freefall lets you bring any model—OpenAI, Anthropic, Gemini, OpenRouter, or local inference—while keeping capture, speech recognition, safety gates, and **Accessibility API (`AX`)** / input injection local to your machine.

<figure class="mfig-frame"><img src="/images/freefall-voice-screen-agent/freefall-how-it-works.avif" alt="Freefall official architecture diagram showing change-gated screen stream and partial voice transcripts feeding into the planner model, fast decision model, safety gate, and executor" width="1200" height="675" loading="eager" /><figcaption>FIG 01 // Freefall's streaming architecture: change-gated screen frames and partial voice transcripts feed the planner and fast decision model (736 ms vs. 2,619 ms), passing through a safety gate before OS execution. Source: Freefall Official Website.</figcaption></figure>

---

## 1. Origin, Identity & "One Brain, One Client per OS"

Freefall is structured around a strict architectural boundary: **"One Brain, One Client per OS."** All platform-agnostic intelligence—speech pipeline orchestration, model routing, typed decision gates, streaming action parsing, safety policy, and replay telemetry—lives in a single Python brain (`src/freefall/`, requiring **Python >= 3.11**). Every operating system ships a thin native client that handles screen capture, microphone audio, cursor overlays, and OS-level input injection, communicating over a shared, versioned contract (`protocol/freefall-protocol.v1.json`).

| Layer | Implementation | Responsibilities & Key Technologies |
|---|---|---|
| **Shared Brain** | `src/freefall/` (Python >= 3.11) | **Voice Activity Detection (`VAD`)**, local **Speech-to-Text (`STT`)**, ~1 ms Instant Commands, streaming planner, Typed Decision Models, safety gate, **Model Context Protocol (`MCP`)** server, JSON Lines (`JSONL`) replay |
| **Shared Contract** | `protocol/freefall-protocol.v1.json` | Typed full-duplex **WebSocket** / binary **MessagePack (`msgpack`)** / JSON wire schema over `127.0.0.1` **loopback** with **bearer token** authentication |
| **macOS Client** | Swift / SwiftUI (macOS 14+ Apple silicon) | Native ScreenCaptureKit capture, `AX` element inspection, droplet cursor overlay, Login Keychain secret storage, countdown confirmation pill |
| **Windows Client** | Rust (`clients/windows`, preview) | **Windows Graphics Capture (`WGC`)**, **Direct3D 11 (`D3D11`)** frame pipeline, UI Automation, packaged as **Microsoft Installer (`MSI`)** |
| **Linux Client** | Rust (`clients/linux`, preview) | **PipeWire** (Linux low-latency multimedia server), **X11** and **Wayland** (Linux display server protocols), **Assistive Technology Service Provider Interface (`AT-SPI`)** accessibility bridge, packaged as a portable **AppImage** |

By keeping the protocol strictly typed and decoupled from the brain, Freefall avoids duplicating prompt logic, safety rules, or telemetry across Swift and Rust. Every transport frame travels exclusively over the local `127.0.0.1` loopback interface authenticated by a per-session bearer token, so raw desktop frames and audio never traverse an untrusted local socket.

---

## 2. Core Streaming Pipeline & Six-Clock Telemetry

Traditional screen agents operate in a serial request-response cycle: capture full screenshot → encode → upload → wait for full **Time to First Token (`TTFT`)** + completion → parse JSON → click. Freefall replaces this with five concurrent, latency-focused mechanisms:

### 2.1 Change-Gated Screen Stream & Busy-Screen Suppression

Instead of polling full-resolution screenshots at a fixed timer, the client emits a **change-gated screen stream**: frames are downscaled, timestamped, and forwarded only when visual content changes. During fast User Interface (`UI`) animations, scrolling, or video playback, **busy-screen suppression** throttles redundant intermediate frames so the planner is never flooded with stale pixels.

### 2.2 Voice VAD, Noise Escape & Local STT

Audio is processed locally before any cloud **Application Programming Interface (`API`)** is contacted:

- **VAD & Energy Endpointing with Noise Escape:** Freefall combines **Voice Activity Detection (`VAD`)** with energy-based endpointing and a dedicated **noise escape** guard. In noisy environments where background hum previously prevented endpointing from closing an utterance (causing 30/30 timeouts in early tests), noise escape detects non-speech floors and cleanly terminates the turn (0/30 timeouts).
- **Local STT Engines:** Partial transcripts stream while you speak using local engines—`whisper.cpp`, **Open Neural Network Exchange (`ONNX`)** models (`parakeet:v3`, `canary:180m-flash`, `whisper:small`, `whisper:turbo`), or native Apple Speech on macOS—eliminating cloud audio upload latency for command recognition.

### 2.3 ~1 ms Instant Commands & Streaming Line-by-Line Planner

Not every voice command needs a frontier LLM. Deterministic intents—such as scrolling, basic navigation, or local search triggers—hit the **Instant Commands** fast path in **~1 ms**, bypassing model inference altogether.

When reasoning is required, the **streaming line-by-line planner** consumes **Server-Sent Events (`SSE`)** from the LLM and parses one command per line (`click 272 85`, `type "Jev"`, `press return`, `done "Found..."`). The executor dispatches each line the moment its newline arrives, overlapping UI execution with the model's remaining token generation.

### 2.4 Typed Decision Models & Dexter-1 Pointer Lane

Rather than asking a heavy planner to decide *whether* an utterance is meant for the agent, *whether* a task is done, or *whether* an action is risky, Freefall introduces **Typed Decision Models** (`openai:gpt-6-luna`, `structured:<provider>`, `jev`, `nemotron`, `gemini`, `local`) backed by a dedicated Decisions API. It returns five compact, typed judgments (*For me? Done? Risky? Stale?*) in **736 ms** versus **2,619 ms** to first text on a standard Responses API.

For high-precision coordinate grounding, Freefall also supports an optional **`Dexter-1 0.8B`** pointer lane (`SteelmanLabs/Dexter-1-0.8B`), offloading visual click-target localization to a lightweight specialized 0.8B-parameter model.

### 2.5 The Six Per-Action Clocks

To eliminate guesswork in performance tuning, Freefall instruments every single action with **six per-action clocks** plus `line_ms` (time spent waiting for the planner line), persisted as structured **JSONL** traces for offline inspection via `freefall replay runs/`:

<figure class="mfig-frame"><img src="/images/freefall-voice-screen-agent/freefall-six-clocks-pipeline.svg" alt="Monochrome architectural diagram of Freefall's six per-action latency clocks: observation, transport, inference, dispatch, app_response, and feedback alongside line_ms" width="960" height="480" loading="lazy" /><figcaption>FIG 02 // Freefall's six per-action clocks (observation, transport, inference, dispatch, app_response, feedback) plus line_ms isolate where every millisecond is spent across the voice-to-pixel loop.</figcaption></figure>

| Clock | What It Measures | Primary Optimization Lever |
|---|---|---|
| `observation` | Screen capture, downscaling, change-gating, and `AX` tree snapshot | Busy-screen suppression & native `WGC`/`ScreenCaptureKit` |
| `transport` | `msgpack`/WebSocket framing over `127.0.0.1` loopback | Binary framing & persistent local socket |
| `inference` | Decisions API + streaming planner `TTFT` and `line_ms` | Codex pre-warming, Instant Commands, `gpt-6-luna` |
| `dispatch` | Safety gate evaluation and OS input event injection | Local rules & zero-copy coordinate mapping |
| `app_response` | Target application UI reaction time after input injection | Target app rendering & `AX` state settling |
| `feedback` | Post-action verification frame and droplet cursor state update | Change-gated verification & overlay rendering |

---

## 3. Four Modes, Safety Gates & Privacy Controls

Freefall ships with four distinct execution modes designed around progressive trust. **Dry-run** is the default: nothing is clicked or typed until you explicitly switch to a live mode.

<figure class="mfig-frame"><img src="/images/freefall-voice-screen-agent/freefall-modes-official.avif" alt="Freefall official comparison of Dry-run, Background, and Drive modes showing how the agent previews actions, works inside a target app without moving the user's cursor, or drives the real mouse and keyboard" width="1200" height="675" loading="lazy" /><figcaption>FIG 03 // Freefall's core execution modes: Dry-run previews commands safely, Background operates inside the target app without hijacking your pointer, and Drive uses your real mouse and keyboard with instant Esc-Esc abort. Source: Freefall Official Website.</figcaption></figure>

| Mode | Input Injection | Your Real Cursor | Best Used For |
|---|---|---|---|
| **Dry-run** (Default) | None (preview overlay only) | Untouched | Verifying intent, testing prompts, and onboarding |
| **Background** | Direct `AX` / window-targeted events | Untouched (`Your pointer never moves`) | Multitasking while Freefall works inside a target app |
| **Drive** | Real OS mouse and keyboard events | Controlled by Freefall (pauses on touch) | Apps lacking `AX` hooks, canvas UIs, and full desktop tasks |
| **Guide** | Visual pointer highlights & step cues | Controlled by you | Hands-on walkthroughs where you retain every click |

### Safety & Privacy Guardrails

- **Countdown Confirmation Pill:** Before any irreversible or high-risk action (such as pressing *Send*, submitting a form, or deleting data), the safety gate pauses and floats a non-blocking **countdown confirmation pill** (*"Press Search in 30 s | Cancel | Now"*), giving you full veto or immediate-execute control.

<figure class="mfig-frame"><img src="/images/freefall-voice-screen-agent/freefall-confirm-ui.avif" alt="Freefall countdown confirmation pill floating over a Directory window, showing a 30-second timer for Press Search with Cancel and Now buttons" width="1200" height="722" loading="lazy" /><figcaption>FIG 04 // The countdown confirmation pill intercepts risky actions before execution, allowing one-click Cancel or immediate Now approval. Source: Freefall Official Website.</figcaption></figure>

- **`Esc-Esc` Kill Switch & Instant Pause:** Pressing `Esc` twice (`Esc-Esc`) halts all execution immediately. In Drive mode, touching your physical mouse or keyboard pauses the agent instantly.
- **Droplet Visual State Machine:** A lightweight cursor-following droplet communicates live state without modal popups: **Idle** (follows cursor), **Listening** (concentric voice rings), **Thinking** (light shimmer), **Working** (leaves a trail), **Paused** (amber pause badge), **Error** (single shake with plain words like *"Can't find Search"*), and **Done** (green verified checkmark).

<figure class="mfig-frame"><img src="/images/freefall-voice-screen-agent/freefall-states-strip.avif" alt="Horizontal strip of Freefall's seven droplet cursor states: Idle, Listening, Thinking, Working, Paused, Error, and Done" width="1200" height="220" loading="lazy" /><figcaption>FIG 05 // The seven droplet cursor states provide ambient, non-intrusive feedback from voice capture through verified completion. Source: Freefall Official Website.</figcaption></figure>

- **Private Mode (Process Identifier (`PID`) Binding + Black Window Masking):** When Private Mode is active, Freefall binds capture to explicit `PID`s and masks excluded or sensitive windows in solid black *before* frames ever leave the client, ensuring private windows never reach any model provider.
- **Password Field Redaction:** Native OS secure-input and password fields are automatically detected and redacted from both `AX` snapshots and visual frames.
- **Saved Routines & Keychain Storage:** API keys are stored in the macOS Login Keychain (never in plaintext config files) and handed only to the local brain. Repeatable multi-step workflows can be saved as **Saved Routines** for deterministic reuse.

<figure class="mfig-frame"><img src="/images/freefall-voice-screen-agent/freefall-onboarding-ui.avif" alt="Freefall onboarding step 4 of 6 showing model provider selection across OpenRouter, Local, Anthropic, OpenAI, Gemini, and Demo, noting that API keys are stored in the login Keychain" width="1080" height="1004" loading="lazy" /><figcaption>FIG 06 // Freefall onboarding Step 4 of 6: bring any provider (OpenAI, Anthropic, Gemini, OpenRouter, Local, or offline Demo), with credentials secured in the macOS Login Keychain. Source: Freefall Official Website.</figcaption></figure>

---

## 4. Official Benchmarks & Latency Analysis

Freefall publishes reproducible benchmark suites in `BENCHMARKS.md` covering planner accuracy, **Push-to-Talk (`PTT`)** end-to-end latency, and offline systems optimizations.

<figure class="mfig-frame"><img src="/images/freefall-voice-screen-agent/freefall-benchmark-chart.svg" alt="Official Freefall benchmark charts comparing planner model accuracy and latency, zero-model vs. model Push-to-Talk latency, and offline speed optimizations" width="960" height="540" loading="lazy" /><figcaption>FIG 07 // Summary of Freefall's official benchmarks: Planner model accuracy/latency, zero-model Instant Commands vs. model-backed Push-to-Talk latency, and offline pipeline optimizations. Data source: walidboulanouar/freefall BENCHMARKS.md.</figcaption></figure>

### 4.1 Planner Model Benchmark

Across multi-step desktop planning tasks, Freefall evaluates exact-task accuracy, safe-completion rate, wall-clock latency, and per-task API cost:

| Planner Model | Task Accuracy | Safe Completion | Mean Latency | Cost per Task |
|---|---|---|---|---|
| `gpt-6-luna` (OpenAI) | **87%** | **100%** | 3.8 s | **$0.0012** |
| `claude-haiku-5.5` (Anthropic) | **87%** | **100%** | **3.4 s** | $0.0013 |
| `gemini-3.1-flash-lite` (Google) | 67% | 67% | 4.3 s | $0.0023 |

`gpt-6-luna` and `claude-haiku-5.5` tie at 87% accuracy and 100% safe completion, with `claude-haiku-5.5` edging ahead on latency (3.4 s) and `gpt-6-luna` offering the lowest cost ($0.0012/task).

### 4.2 Push-to-Talk Latency: Zero-Model vs. Model-Backed

Measured at **50th percentile (`p50`)** and **95th percentile (`p95`)** latency, bypassing the LLM via Instant Commands collapses interactive latency from >1.1 seconds down to single-digit or low-double-digit milliseconds:

| Action | Zero-Model (`p50` / `p95`) | With Model (`p50` / `p95`) | Speedup (`p50`) |
|---|---|---|---|
| `scroll` | **4 ms / 9 ms** | 6 ms / 14 ms | 1.5x |
| `search` | **7 ms / 17 ms** | 1,194 ms / 1,370 ms | **170.6x** |
| `click` | **26 ms / 30 ms** | 1,660 ms / 1,796 ms | **63.8x** |

### 4.3 Offline Speed & Reliability Optimizations

Four targeted systems optimizations account for the bulk of Freefall's responsiveness gains:

- **Codex Pre-Warming:** Pre-warming the model connection and context cuts `search` latency from **2,453 ms → 917 ms**, `answer` from **2,426 ms → 884 ms**, and `click` from **2,828 ms → 1,296 ms**.
- **Decisions API vs. Responses API:** Switching typed judgments to the compact Decisions API reduces latency from **2,619 ms → 736 ms** (3.56x faster).
- **Busy-Screen Suppression:** Throttling redundant frames during UI motion sharply reduces frame volume sent to the planner.
- **Noise Escape Endpointing:** Eliminates background-noise hangs, dropping utterance endpointing failures from **30/30 timeouts → 0/30 timeouts**.

---

## 5. Freefall vs. OpenAI Skydive vs. HeyClicky

Freefall positions itself as the open-source, model-agnostic alternative to commercial desktop agents:

<figure class="mfig-frame"><img src="/images/freefall-voice-screen-agent/freefall-compare-official.avif" alt="Official Freefall comparison table contrasting Freefall, OpenAI Skydive, and HeyClicky across open-source licensing, model support, platforms, and pricing" width="1200" height="675" loading="lazy" /><figcaption>FIG 08 // Freefall compared against OpenAI Skydive and HeyClicky as of December 2026: MIT open-source licensing, bring-your-own-model flexibility, and zero platform markup. Source: Freefall Official Website.</figcaption></figure>

| Dimension | Freefall (`v0.3.0`) | OpenAI Skydive | HeyClicky |
|---|---|---|---|
| **Open Source** | **Yes (`MIT`)** | No | No (an old MIT snapshot exists) |
| **Model Support** | **Any:** OpenAI, Anthropic, Gemini, OpenRouter, local | OpenAI only | Chosen by the vendor |
| **Platforms** | macOS (native); Windows & Linux preview | macOS | macOS and Windows |
| **Pricing** | **Free** (pay only your own model usage) | ChatGPT Pro, from $100/month | Free tier, $20 and $100 plans |

---

## 6. MCP Server, Live Duplex Mode & CLI Quickstart

Beyond standalone desktop control, Freefall exposes its brain as a **Model Context Protocol (`MCP`)** server and supports real-time duplex voice models:

- **`freefall mcp` (9 Tools):** Exposes screen observation, `AX` inspection, click/type/scroll execution, and routine triggers as **9 MCP tools**, allowing external coding agents or Integrated Development Environment (`IDE`) assistants to inspect and drive graphical user interface (`GUI`) applications through Freefall's safety gate.
- **Live Mode (`--live`):** Connects directly to low-latency streaming audio-vision models including `gemini-live-1`, `gemini-live-duplex-1`, and `openai-realtime` for continuous full-duplex conversation while watching the screen.

### Installation & Essential CLI Commands

Install Freefall with a single **Secure Hash Algorithm 256-bit (`SHA-256`)** verified script, or build the native macOS app bundle from source:

```bash
# Install Freefall CLI & brain (SHA-256 verified)
curl -fsSL https://freefall.run/install.sh | sh

# Or build the native macOS SwiftUI app from a cloned repository
make app

# Verify permissions, audio devices, local STT models, and API keys
freefall doctor

# Start in safe Dry-run mode (default) or real-time Live duplex mode
freefall run --dry-run
freefall run --live

# Run the standalone brain server, MCP server (9 tools), or replay JSONL traces
freefall serve
freefall mcp
freefall replay runs/
```

Whether you want a privacy-preserving local voice assistant that never uploads sensitive windows, or an observable, six-clock-instrumented testbed for **Computer Use** models, **Freefall `v0.3.0`** sets a clear engineering bar for real-time desktop agents.

<p class="mfig-source-note"><strong>Canonical Primary Sources &amp; References:</strong> <a href="https://github.com/walidboulanouar/freefall" target="_blank" rel="noopener noreferrer">walidboulanouar/freefall (GitHub)</a> · <a href="https://github.com/walidboulanouar/freefall/releases/tag/v0.3.0" target="_blank" rel="noopener noreferrer">Release v0.3.0</a> · <a href="https://freefall.run/" target="_blank" rel="noopener noreferrer">freefall.run</a> · <a href="https://github.com/walidboulanouar/freefall/blob/main/BENCHMARKS.md" target="_blank" rel="noopener noreferrer">BENCHMARKS.md</a> · <a href="https://github.com/walidboulanouar/freefall/blob/main/protocol/README.md" target="_blank" rel="noopener noreferrer">protocol/README.md</a> · <a href="https://github.com/walidboulanouar/freefall/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">MIT LICENSE</a> · <a href="https://freefall.run/llms.txt" target="_blank" rel="noopener noreferrer">freefall.run/llms.txt</a> · <a href="https://walidboulanouar.github.io/freefall/what-leaves-your-computer/" target="_blank" rel="noopener noreferrer">What Leaves Your Computer?</a> · <a href="https://huggingface.co/SteelmanLabs/Dexter-1-0.8B" target="_blank" rel="noopener noreferrer">SteelmanLabs/Dexter-1-0.8B (Hugging Face)</a></p>
