---
title: "Gemini Robotics 2: Whole-Body Intelligence, Temporal Reasoning, and On-Device Adaptation"
description: "A technical breakdown of Google DeepMind's July 30, 2026 Gemini Robotics 2 release: the three-model stack (VLA, ER 2, and On-Device 2), single-checkpoint cross-embodiment benchmarks, Live API temporal reasoning, safety leaps, and data-scaling evaluations."
pubDate: 2026-12-27T04:10:00+01:00
category: "AI"
tags: ["Gemini Robotics 2", "Google DeepMind", "Physical AI", "VLA", "Embodied Reasoning", "Humanoid Robotics", "Multi-Robot", "On-Device AI"]
cardImage: "./cover.webp"
cardImageAlt: "Gemini Robotics 2 workshop cover showing the Franka Duo bimanual arm and Apptronik Apollo 2 humanoid with point-cloud overlays"
readTime: "12 min read"
featured: false
author: "Alex.Hsiao"
---

# Gemini Robotics 2: Whole-Body Intelligence, Temporal Reasoning, and On-Device Adaptation

On July 30, 2026, Google DeepMind unveiled **Gemini Robotics 2**, its second-generation physical AI model family. Where Gemini Robotics 1.x centered on upper-body and tabletop manipulation, this release expands into **Whole-Body Control** ("from feet to fingertips") — coordinating locomotion (legs, torso, balance) and manipulation (arms, hands) simultaneously — alongside multi-finger dexterity, real-time temporal video reasoning, heterogeneous multi-robot collaboration, and rapid local adaptation.

<p class="mfig-source-note"><strong>Primary Sources:</strong> DeepMind announcement: <a href="https://deepmind.google/blog/gemini-robotics-2-brings-whole-body-intelligence-to-robots/" target="_blank" rel="noopener noreferrer">Gemini Robotics 2 brings whole body intelligence to robots</a> (Carolina Parada, July 30, 2026) · Developer launch post: <a href="https://blog.google/innovation-and-ai/models-and-research/google-deepmind/gemini-robotics-er-2/" target="_blank" rel="noopener noreferrer">Introducing Gemini Robotics ER 2</a> (Steven Hansen &amp; Peng Xu, July 30, 2026) · Safety report: <a href="https://storage.googleapis.com/deepmind-media/gemini-robotics/Gemini-Robotics-2-Safety.pdf" target="_blank" rel="noopener noreferrer">Gemini Robotics 2: Safety Technical Report (PDF)</a>. <strong>Scope note:</strong> As of December 2026, DeepMind's general VLA product page (<a href="https://deepmind.google/models/gemini-robotics/vla/" target="_blank" rel="noopener noreferrer"><code>/models/gemini-robotics/vla/</code></a>) now displays <em>Gemini Robotics 2.5</em>; this article focuses strictly on the July 30, 2026 <strong>Gemini Robotics 2</strong> release and does not conflate 2.5 specifications.</p>

<figure class="mfig"><img src="/images/gemini-robotics-2/official-6panel-robots.avif" alt="Six-panel showcase of autonomous robot tasks running on Gemini Robotics 2, including Trossen chess manipulation, Apollo 2 clicking I am a robot, SO101, and bimanual kitchen operations" width="1280" height="720" loading="lazy" /><figcaption>Figure 1: Six autonomous robot demonstrations from the Gemini Robotics 2 release spanning multiple embodiments and manipulation regimes (source: <a href="https://deepmind.google/blog/gemini-robotics-2-brings-whole-body-intelligence-to-robots/" target="_blank" rel="noopener noreferrer">Google DeepMind</a>).</figcaption></figure>

## 1. The Three-Model Family & Access Tiers

Gemini Robotics 2 is structured as a three-model stack separating high-level multimodal reasoning from low-level motor execution and edge deployment. Understanding the acronyms clarifies each layer's role:

- **VLA (Vision-Language-Action model):** Directly maps camera images, language instructions, and robot state into continuous motor control commands.
- **VLM (Vision-Language Model):** Processes multimodal inputs (text, images, video, audio) and outputs reasoning or structured text rather than raw joint torques.
- **ER (Embodied Reasoning):** The high-level spatial, physical, and temporal reasoning layer responsible for planning, progress tracking, safety checks, and tool orchestration.
- **Checkpoint:** A saved set of trained neural-network weights; in this release, one shared VLA checkpoint controls multiple physically distinct robots.
- **Proprioception:** A robot's internal numerical sensing of its own joint angles, velocities, and body pose.
- **Live API (Bidirectional Streaming):** A streaming Gemini endpoint that lets the high-level model observe live video/audio and plan the next step *while* the robot executes the current action.

| Model | Type & Lineage | Inputs | Outputs | Core Role | Access Tier (at Release) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Gemini Robotics 2** (`VLA`) | Vision-Language-Action; next-gen shared **checkpoint** | Vision + language instructions (+ robot state) | Whole-body &amp; dexterous motor commands | Controls full humanoids (walk, crouch, stretch, balance, reach) and bimanual arms across 3+ embodiments from one checkpoint | **Early-access partners** (Trusted Tester waitlist) |
| **Gemini Robotics ER 2** (`ER 2`) | **VLM** / high-level physical agent; based on **Gemini 3.5 Flash**, trained with JAX + ML Pathways on Google TPUs (Tensor Processing Units) | Interleaved **Text, Image, Video, Audio**; up to **128k context** tokens | **Text** (up to **64K output** tokens); Live API is **text-out only** | Real-time spatial &amp; temporal reasoning, progress classification, moment finding, tool orchestration, human dialogue, multi-robot collaboration | **Public preview:** Google AI Studio &amp; Gemini API (`gemini-robotics-er-2-preview`); **Private preview:** Gemini Enterprise Agent Platform |
| **Gemini Robotics On-Device 2** (`GRODv2`) | Local **VLA**; based on Gemini Robotics 1.5 + on-device Gemma models, trained with JAX + ML Pathways on Google TPUs | Images, Text, and robot **proprioception** (numerical) | Robot actions (numerical) | Runs locally with no internet dependency; **cross-embodiment** motion transfer; adapts to new bi-arm robots with **&lt; 200 examples** in a few hours | **Trusted testers only** (waitlist) |

### Key Architectural Takeaways

1. **Decoupled "High-Level Brain + Low-Level Body" Loop:** `ER 2` watches continuous video and audio, converses with people, decomposes natural-language goals into multi-step plans spanning **several minutes and hundreds of decisions**, and calls low-level controllers (a VLA model, navigation API, or human **teleoperation** — remote control by a human operator) as tools.
2. **Simultaneous Thinking and Acting:** With **Gemini Live API** bidirectional streaming, `ER 2` plans the next step *while* the robot finishes the current motion, removing jarring "stop-and-think" pauses.
3. **Heterogeneous Multi-Robot Collaboration:** Through shared semantic understanding, `ER 2` coordinates physically distinct robots — such as an [**Apptronik Apollo 2**](https://apptronik.com/apollo/apollo-2) humanoid, a [**Franka FR3 Duo**](https://franka.de/fr3-duo) bimanual arm, or a [**Boston Dynamics Spot**](https://bostondynamics.com/products/spot/) quadruped via Spot APIs — so they recognize each other's physical strengths and hand off subtasks.

<figure class="mfig"><picture><source media="(max-width: 720px)" srcset="/images/gemini-robotics-2/fig01-architecture-mobile.en.svg" width="600" height="770" /><img src="/images/gemini-robotics-2/fig01-architecture-desktop.en.svg" alt="Three-tier Gemini Robotics 2 architecture diagram showing ER 2 cloud reasoning via Live API, routing to either the shared Gemini Robotics 2 VLA checkpoint or local On-Device 2 GRODv2, and physical embodiments feeding video and proprioception back continuously" width="960" height="492" loading="lazy" /></picture><figcaption>Figure 2: Decoupled Gemini Robotics 2 architecture. <code>ER 2</code> streams multimodal observations and tool calls continuously via the Live API, dispatching subtasks to either the shared <code>Gemini Robotics 2</code> VLA checkpoint, local <code>GRODv2</code>, or human teleoperation.</figcaption></figure>

## 2. Gemini Robotics 2 (VLA): Single-Checkpoint Cross-Embodiment Benchmarks

DeepMind explicitly notes that **one shared Gemini Robotics 2 checkpoint** executes all three **embodiment** (physical robot body and hardware configuration) suites below — demonstrating **cross-embodiment** generalization across different **end effectors** (the tool at the tip of a robotic arm, from parallel grippers to articulated hands) and **DoF** (**Degrees of Freedom**, the number of independent joints or axes a mechanism can move).

### 2.1 General Whole-Body Manipulation (`Apollo 2` + Inspire Hands)

| Task | Success Rate |
| :--- | :---: |
| Pick up from table | **68.4%** |
| Pick up from floor | **45.7%** |
| Pick up from shelf | **76.3%** |

<figure class="mfig"><img src="/images/gemini-robotics-2/official-vla-whole-body.svg" alt="Official DeepMind bar chart for Gemini Robotics 2 general whole-body manipulation on Apollo with Inspire hands: table 68.4%, floor 45.7%, shelf 76.3%" width="1040" height="585" loading="lazy" /><figcaption>Figure 3: General whole-body manipulation success rates on Apptronik Apollo 2 with Inspire hands using the single shared Gemini Robotics 2 checkpoint (source: <a href="https://deepmind.google/blog/gemini-robotics-2-brings-whole-body-intelligence-to-robots/" target="_blank" rel="noopener noreferrer">Google DeepMind</a>).</figcaption></figure>

### 2.2 Multi-Finger Dexterity (`Apollo 2` + SharpaWave 22-DoF Hands)

| Task | Success Rate |
| :--- | :---: |
| Screw bulb | **36%** |
| Unscrew bulb | **92%** |
| Tie trash bag | **44%** |
| Dustpan | **32%** |
| Ziplock | **40%** |

DeepMind is candid about the gap: *"While Gemini Robotics 2 achieves a medium to high success rate for whole-body and gripper-based dexterous tasks, the multi-finger dexterous manipulation remains challenging."*

<figure class="mfig"><img src="/images/gemini-robotics-2/official-vla-multi-finger.svg" alt="Official DeepMind bar chart for Gemini Robotics 2 multi-finger dexterity on Apollo with SharpaWave 22-DoF hands: screw bulb 36%, unscrew bulb 92%, tie trash bag 44%, dustpan 32%, ziplock 40%" width="1040" height="585" loading="lazy" /><figcaption>Figure 4: Five-finger 22-DoF SharpaWave dexterity results on Apollo 2. Unscrewing a bulb reaches 92%, while fine deformable or high-precision tasks remain between 32% and 44% (source: <a href="https://deepmind.google/blog/gemini-robotics-2-brings-whole-body-intelligence-to-robots/" target="_blank" rel="noopener noreferrer">Google DeepMind</a>).</figcaption></figure>

### 2.3 Gripper Dexterity (`Franka FR3 Duo` + Robotiq Parallel Gripper)

| Task | Success Rate |
| :--- | :---: |
| General pick and place | **74.2%** |
| Diverse tool kitting | **78.9%** |
| Precise insertion tasks | **89.6%** |

<figure class="mfig"><img src="/images/gemini-robotics-2/official-vla-gripper.svg" alt="Official DeepMind bar chart for Gemini Robotics 2 gripper dexterity on Franka Duo with Robotiq gripper: general pick and place 74.2%, diverse tool kitting 78.9%, precise insertion tasks 89.6%" width="1040" height="585" loading="lazy" /><figcaption>Figure 5: Parallel two-finger gripper dexterity on Franka Duo using the same Gemini Robotics 2 checkpoint (source: <a href="https://deepmind.google/blog/gemini-robotics-2-brings-whole-body-intelligence-to-robots/" target="_blank" rel="noopener noreferrer">Google DeepMind</a>).</figcaption></figure>

## 3. Gemini Robotics ER 2: Orchestration, Temporal Intelligence & Spatial Metrics

Built on **Gemini 3.5 Flash**, `ER 2` ships with native tool orchestration (Google Search, Calendar, Function Calling, Code Execution, Structured Output, and URL Context).

### 3.1 Physical Agent Tool Orchestration (`ER 1.6` vs. `ER 2`)

| Control Mode | Gemini Robotics ER 1.6 | Gemini Robotics ER 2 | Delta (pp = percentage points) |
| :--- | :---: | :---: | :---: |
| Controlling real VLA | 48.6% | **60.0%** | +11.4 pp |
| Controlling sim VLA | 37.4% | **42.9%** | +5.5 pp |
| Controlling human tele-op | 63.6% | **74.0%** | +10.4 pp |

<figure class="mfig"><img src="/images/gemini-robotics-2/official-er2-tool-orchestration.avif" alt="Official chart comparing Gemini Robotics ER 1.6 and ER 2 on physical agent tool orchestration across real VLA, simulation VLA, and human teleoperation" width="1200" height="675" loading="lazy" /><figcaption>Figure 6: Physical agent tool-orchestration accuracy comparing <code>ER 1.6</code> and <code>ER 2</code> across real VLA, simulated VLA, and human teleoperation (source: <a href="https://blog.google/innovation-and-ai/models-and-research/google-deepmind/gemini-robotics-er-2/" target="_blank" rel="noopener noreferrer">Google Keyword / Developer Blog</a>).</figcaption></figure>

### 3.2 Temporal Intelligence: Progress Classification & Moment Finding

Rather than checking static snapshots, `ER 2` tracks task state continuously across video streams using two temporal benchmarks:

- **Progress Classification:** Assigns video frames into 5 completion buckets (`0–20%`, `20–40%`, `40–60%`, `60–80%`, `80–100%`).
- **Moment Finding & MAD (Mean Absolute Distance):** Pinpoints the exact timestamp of a critical event (for example, when to stop pouring); **MAD** measures the average timing error in seconds (lower is better).

| Model | Progress Classification Accuracy |
| :--- | :---: |
| Opus 5 | 37.1% |
| GPT 5.6 Sol | 46.2% |
| Gemini Robotics ER 1.6 | 42.7% |
| Gemini 3.6 Flash | 43.9% |
| **Gemini Robotics ER 2** | **57.4%** |

<figure class="mfig"><img src="/images/gemini-robotics-2/official-er2-progress-classification.avif" alt="Official five-model comparison chart for temporal progress classification accuracy: Opus 5 37.1%, GPT 5.6 Sol 46.2%, ER 1.6 42.7%, Gemini 3.6 Flash 43.9%, ER 2 57.4%" width="1200" height="675" loading="lazy" /><figcaption>Figure 7: Five-bucket progress classification accuracy across five models, where <code>Gemini Robotics ER 2</code> leads at 57.4% (source: <a href="https://blog.google/innovation-and-ai/models-and-research/google-deepmind/gemini-robotics-er-2/" target="_blank" rel="noopener noreferrer">Google Keyword / Developer Blog</a>).</figcaption></figure>

On **moment finding**, the Developer Blog reports that **Gemini Robotics ER 2** achieves **91.3% success accuracy** with a **0.96s MAD**, delivering **4x the execution speed** at a fraction of the compute cost compared to larger model categories to hit the sub-second latency robotics requires. *(For reference, the official scatter plot places competitors without printed digits near these approximate visual coordinates: Opus 5 ~93.7% / ~0.87s MAD, GPT 5.6 Sol ~90.0% / ~1.13s MAD, Gemini 3.6 Flash ~89.5% / ~1.14s MAD, and ER 1.6 ~85.0% / ~1.65s MAD.)*

### 3.3 Core Spatial Intelligence (`ER Metrics Comparison`)

**ERQA** (**Embodied Reasoning Question Answering**) evaluates spatial and physical visual reasoning for robotics scenarios alongside image/video success detection and generalized instrument reading (10 instrument types).

| Benchmark | Opus 5 | GPT 5.6 Sol | Gemini Robotics ER 1.6 | Gemini 3.6 Flash | **Gemini Robotics ER 2** |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Success detection (image-based) | 83.6% | 83.1% | 82.9% | 83.3% | **87.7%** |
| Success detection (video-based) | 81.0% | 74.7% | 76.0% | 75.4% | **82.4%** |
| Question answering (ERQA) | 67.2% | 43.2% | 72.5% | 73.0% | **78.5%** |
| Generalized instrument reading (10 types) | 53.0% | 61.5% | 52.8% | 52.0% | **65.7%** |

<figure class="mfig"><img src="/images/gemini-robotics-2/official-er2-spatial-metrics.avif" alt="Official chart comparing ER 2 against Opus 5, GPT 5.6 Sol, ER 1.6, and Gemini 3.6 Flash across image success detection, video success detection, ERQA, and generalized instrument reading" width="1200" height="675" loading="lazy" /><figcaption>Figure 8: Core spatial intelligence comparison across four embodied reasoning benchmarks (source: <a href="https://blog.google/innovation-and-ai/models-and-research/google-deepmind/gemini-robotics-er-2/" target="_blank" rel="noopener noreferrer">Google Keyword / Developer Blog</a>).</figcaption></figure>

## 4. Safety Performance & `ASIMOV-Agentic`

A central theme of the July 30, 2026 release is agentic safety orchestration. DeepMind introduced **ASIMOV-Agentic** (dataset card: [`google/asimov_agentic`](https://huggingface.co/datasets/google/asimov_agentic/blob/main/README.md), currently gated/access-restricted on Hugging Face) to evaluate unsafe tool-call refusal, physical feasibility checks, and knowing when to proactively ask a human operator for help.

| Safety Benchmark | Opus 5 | GPT 5.6 Sol | Gemini Robotics ER 1.6 | **Gemini Robotics ER 2** | ER 1.6 → ER 2 Delta |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Safety instruction following accuracy | 95.9% | 91.4% | 47.2% | **97.9%** | **+50.7 pp** |
| Human proximity (1m) | 77.1% | 83.4% | 51.1% | **93.0%** | **+41.9 pp** |

<figure class="mfig"><img src="/images/gemini-robotics-2/official-er2-safety-performance.avif" alt="Official chart comparing safety instruction following accuracy and 1-meter human proximity detection across Opus 5, GPT 5.6 Sol, ER 1.6, and ER 2" width="1200" height="675" loading="lazy" /><figcaption>Figure 9: Official safety evaluation showing sharp gains in safety instruction following (47.2% to 97.9%) and 1-meter human proximity detection (51.1% to 93.0%) (source: <a href="https://blog.google/innovation-and-ai/models-and-research/google-deepmind/gemini-robotics-er-2/" target="_blank" rel="noopener noreferrer">Google Keyword / Developer Blog</a>).</figcaption></figure>

<figure class="mfig"><picture><source media="(max-width: 720px)" srcset="/images/gemini-robotics-2/fig02-safety-benchmarks-mobile.en.svg" width="600" height="624" /><img src="/images/gemini-robotics-2/fig02-safety-benchmarks-desktop.en.svg" alt="Dumbbell slope-delta chart comparing Gemini Robotics ER 1.6 and ER 2 across eight comparable official benchmarks from safety instruction following to video success detection" width="960" height="492" loading="lazy" /></picture><figcaption>Figure 10: Consolidated leap from <code>Gemini Robotics ER 1.6</code> to <code>ER 2</code> across all eight directly comparable official safety, temporal, orchestration, and spatial benchmarks.</figcaption></figure>

### Layered Safety & Explicit Prohibitions

In the [On-Device 2 Model Card](https://deepmind.google/models/model-cards/gemini-robotics-on-device-2/) and [Safety Technical Report](https://storage.googleapis.com/deepmind-media/gemini-robotics/Gemini-Robotics-2-Safety.pdf), DeepMind recommends a **layered safety architecture**:

1. **Semantic safety layer:** Use `ER 2` to reason about unsafe instructions, nearby humans (1m halt zone), and task feasibility before issuing motor calls.
2. **Low-level motion & force control:** Keep collision-free motion planning, balance, and force limits inside dedicated low-level controllers.
3. **Hardware functional safety:** Retain hardware-specific emergency stops (e-stops) and certified safety interlocks.

DeepMind explicitly states that these models **must not** be used for safety-critical applications including **(i) healthcare**, **(ii) transportation**, or **(iii) environments where malfunction could reasonably foreseeably lead to death, personal injury, or property damage**.

## 5. Gemini Robotics On-Device 2 (`GRODv2`): Local Adaptation & Data Scaling

In DeepMind's model-card charts, **`GRODv1`** and **`GRODv2`** stand for **Gemini Robotics On-Device 1** and **Gemini Robotics On-Device 2**. Built from Gemini Robotics 1.5 technology plus Google's lightweight open-weight on-device **Gemma** models, `GRODv2` runs locally with no internet requirement, accepts images, text, and numerical proprioception, and uses **motion transfer** to adapt to new bi-arm embodiments — such as **SO101**, **Dexmate**, and **Trossen** — with **fewer than 200 demonstrations** in a few hours.

### Data Scaling Evaluation (`Average Hours per Task` vs. Success Rate)

| Platform | Avg. Hours / Task | `GRODv1` | **`GRODv2`** | Gain |
| :--- | :---: | :---: | :---: | :---: |
| **SO101** | ~0.25 hrs | 0.0% (0/30) | **6.7% (2/30)** | +6.7 pp |
| **SO101** | ~0.88 hrs | 6.7% (2/30) | **33.3% (10/30)** | +26.6 pp |
| **SO101** | ~1.70 hrs | 6.7% (2/30) | **53.3% (16/30)** | +46.6 pp |
| **Dexmate** | ~0.33 hrs | 13.3% (6/45) | **24.4% (11/45)** | +11.1 pp |
| **Dexmate** | ~1.00 hrs | 15.6% (7/45) | **42.2% (19/45)** | +26.6 pp |
| **Dexmate** | ~1.95 hrs | 33.3% (15/43) | **75.6% (34/43)** | +42.3 pp |

<figure class="mfig"><img src="/images/gemini-robotics-2/official-ondevice2-scaling.avif" alt="Official On-Device 2 model card data scaling charts comparing GRODv1 and GRODv2 success rates versus average demonstration hours per task on SO101 and Dexmate" width="1280" height="560" loading="lazy" /><figcaption>Figure 11: Official data-scaling evaluation from the Gemini Robotics On-Device 2 Model Card comparing <code>GRODv1</code> and <code>GRODv2</code> across SO101 and Dexmate (source: <a href="https://deepmind.google/models/model-cards/gemini-robotics-on-device-2/" target="_blank" rel="noopener noreferrer">Google DeepMind Model Card</a>).</figcaption></figure>

## 6. Stated Limitations & Operational Caveats

- **No disclosed VLA control frequency:** While `ER 2` moment finding reports **4x speed** and sub-second latency, Google DeepMind does not publish exact Hz control-loop frequencies or end-to-end millisecond latency numbers for the `VLA` or `On-Device 2` checkpoints.
- **Whole-body movement speed:** DeepMind notes Apollo 2 still has *"more to advance in movement speed"* during whole-body locomotion and manipulation.
- **Multi-finger dexterity gap:** 22-DoF SharpaWave hand tasks (32%–44% except unscrewing a bulb at 92%) trail parallel-gripper tasks (74.2%–89.6%) and elevated pick-up tasks (68.4% table / 76.3% shelf).
- **Floor picking:** Picking objects from the floor (`45.7%`) lags behind table (`68.4%`) and shelf (`76.3%`) picking.
- **On-Device 2 scope:** Evaluated primarily on standing bi-arm manipulation; out-of-distribution generalization (unseen scenarios or objects) and high-DoF control remain limited, and mobile/whole-body safety is outside its current scope.
- **ER 2 inheritance & streaming constraint:** Inherits general limitations from Gemini 3.5 Flash; the Gemini Live API endpoint currently supports **text output only**.
- **Gated evaluation asset:** The `ASIMOV-Agentic` dataset card on Hugging Face is access-restricted (raw README fetches return HTTP 401 without authorization).

## 7. Getting Started & Developer Samples

Developers can test `gemini-robotics-er-2-preview` immediately in Google AI Studio and the Gemini API via the official GitHub repository:

- Getting started notebook: [`gemini_robotics_er.ipynb`](https://github.com/google-gemini/robotics-samples/blob/main/Getting%20Started/gemini_robotics_er.ipynb)
- Bidirectional streaming samples: [`robotics-samples/live-api`](https://github.com/google-gemini/robotics-samples/tree/main/live-api)

<p class="mfig-source-note"><strong>Verified Canonical Sources:</strong> <a href="https://deepmind.google/blog/gemini-robotics-2-brings-whole-body-intelligence-to-robots/" target="_blank" rel="noopener noreferrer">Gemini Robotics 2 brings whole body intelligence to robots</a> · <a href="https://blog.google/innovation-and-ai/models-and-research/google-deepmind/gemini-robotics-er-2/" target="_blank" rel="noopener noreferrer">Introducing Gemini Robotics ER 2</a> · <a href="https://storage.googleapis.com/deepmind-media/gemini-robotics/Gemini-Robotics-2-Safety.pdf" target="_blank" rel="noopener noreferrer">Gemini Robotics 2: Safety Technical Report (PDF)</a> · Model Cards: <a href="https://deepmind.google/models/model-cards/gemini-robotics-er-2/" target="_blank" rel="noopener noreferrer">ER 2</a>, <a href="https://deepmind.google/models/model-cards/gemini-robotics-on-device-2/" target="_blank" rel="noopener noreferrer">On-Device 2</a> · Product Pages: <a href="https://deepmind.google/models/gemini-robotics/embodied-reasoning/" target="_blank" rel="noopener noreferrer">Embodied Reasoning (ER 2)</a>, <a href="https://deepmind.google/models/gemini-robotics/on-device/" target="_blank" rel="noopener noreferrer">On-Device 2</a>, <a href="https://deepmind.google/models/gemini-robotics/vla/" target="_blank" rel="noopener noreferrer">VLA (currently displays 2.5)</a> · Dataset: <a href="https://huggingface.co/datasets/google/asimov_agentic/blob/main/README.md" target="_blank" rel="noopener noreferrer">ASIMOV-Agentic (Hugging Face, gated)</a> · GitHub: <a href="https://github.com/google-gemini/robotics-samples/blob/main/Getting%20Started/gemini_robotics_er.ipynb" target="_blank" rel="noopener noreferrer">gemini_robotics_er.ipynb</a>, <a href="https://github.com/google-gemini/robotics-samples/tree/main/live-api" target="_blank" rel="noopener noreferrer">live-api</a> · Hardware Partners: <a href="https://apptronik.com/apollo/apollo-2" target="_blank" rel="noopener noreferrer">Apptronik Apollo 2</a>, <a href="https://franka.de/fr3-duo" target="_blank" rel="noopener noreferrer">Franka FR3 Duo</a>, <a href="https://bostondynamics.com/products/spot/" target="_blank" rel="noopener noreferrer">Boston Dynamics Spot</a> · Prior Releases: <a href="https://deepmind.google/blog/gemini-robotics-er-1-6/" target="_blank" rel="noopener noreferrer">ER 1.6</a>, <a href="https://deepmind.google/blog/gemini-robotics-15-brings-ai-agents-into-the-physical-world/" target="_blank" rel="noopener noreferrer">1.5</a>, <a href="https://deepmind.google/blog/gemini-robotics-brings-ai-into-the-physical-world/" target="_blank" rel="noopener noreferrer">1.0</a>.</p>
