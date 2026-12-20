---
title: "NVIDIA Cosmos 3 World Model Field Notes: $30 USD DLI Course Walkthrough & Architecture Primer"
description: "A structured engineering walkthrough of NVIDIA's $30 USD self-paced Cosmos 3 DLI course on dual H100 NVL GPUs—covering world reasoning, generation, and action modeling with 17 lab screenshots, 8 official GTC Berlin 2026 slides, and 15 official references."
pubDate: 2026-12-20T22:55:00+08:00
category: "AI Systems"
tags: ["NVIDIA", "Cosmos 3", "Physical AI", "World Model", "Embodied AI", "DLI", "H100", "Robotics", "Autonomous Driving", "VLM", "NIM", "Course Review"]
keywords: ["NVIDIA Cosmos 3", "From Perception to Prediction", "Developing Physical AI with Cosmos 3", "NVIDIA DLI course review", "embodied AI", "world model", "Physical AI tutorial", "omni-model", "Mixture-of-Transformers", "MoT", "Cosmos 3 Reasoner NIM", "Cosmos3-Nano-Policy-DROID", "H100 NVL", "inverse dynamics", "Canny edge to video", "autonomous driving trajectory prediction"]
featured: false
author: "Alex.Hsiao"
readTime: "16 min read"
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover for the NVIDIA DLI Cosmos 3 course experience, showing 01 Reasoning detection boxes, 02 cliff landslide video generation, and 03 autonomous right-turn 3D trajectory"
---

# NVIDIA Cosmos 3 World Model Field Notes: $30 USD DLI Course Walkthrough & Architecture Primer

At roughly **$30 USD** for a two-hour self-paced course, NVIDIA Deep Learning Institute's (DLI) **From Perception to Prediction - Developing Physical AI with Cosmos 3** provides notable practical value. Rather than presenting static slides and leaving environment setup to the learner, it provisions a live **2× NVIDIA H100 NVL** cloud lab (approximately 187 GiB of combined VRAM) preloaded with **Cosmos 3** models, client wrappers, and three Jupyter notebooks spanning the core capabilities of a modern **world model**. I ran through the session on the evening of December 20, 2026—starting Azure container provisioning at **19:40** and reaching **100% Completed** at **21:07**, roughly 87 minutes end to end. Overall, the course demonstrates how approachable and well-structured the Cosmos 3 workflow has become for practicing engineers.

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://research.nvidia.com/labs/cosmos-lab/cosmos3/" target="_blank" rel="noopener noreferrer">NVIDIA Cosmos 3 Research Lab</a> · <a href="https://research.nvidia.com/labs/cosmos-lab/cosmos3/technical-report.pdf" target="_blank" rel="noopener noreferrer">Cosmos 3 Technical Report (PDF)</a> · <a href="https://github.com/nvidia/cosmos" target="_blank" rel="noopener noreferrer">nvidia/cosmos GitHub Repository</a> · <a href="https://huggingface.co/collections/nvidia/cosmos3" target="_blank" rel="noopener noreferrer">NVIDIA Cosmos 3 Hugging Face Collection</a> · <a href="https://docs.nvidia.com/nim/vision-language-models/1.7.0/examples/cosmos-reason3/api.html" target="_blank" rel="noopener noreferrer">NVIDIA NIM Cosmos Reason 3 API Documentation</a>.</p>

If terms such as *Physical AI*, *World Model*, *Omni-Model*, or *Mixture-of-Transformers (MoT)* still feel abstract, this field report serves as a structured primer. Below is a screenshot-by-screenshot walkthrough of all three notebooks—paired with **8 official slides from the October 2026 GTC Berlin course deck**—with each technical concept explained clearly as it appears.

## What Is Cosmos 3?

Most language models operate strictly within text. A standard LLM can describe a falling coffee mug convincingly, yet it has no direct grounding in gravity, friction, or rigid-body collision. **Physical AI** addresses this gap: it encompasses AI systems—robots, autonomous vehicles, warehouse manipulators, and vision-equipped machines—that perceive how the 3D physical world behaves and act safely within it.

A **world model** serves as the internal simulator for Physical AI. In human cognition, placing a heavy object on a table involves an intuitive mental preview of balance, momentum, and material limits. **Cosmos 3** consolidates that capability into an **omni-model**—a unified architecture trained across multiple modalities (video, images, text, and physical actions) rather than chaining together separate, loosely coupled pipelines.

<figure class="mfig"><img src="/images/nvidia-cosmos3-course/fig01-cosmos3-three-pillars.svg" alt="Diagram showing the three pillars of NVIDIA Cosmos 3 covered in the course: 01 World Reasoning, 02 World Generation, and 03 Action Modeling" width="1200" height="540" loading="lazy" /><figcaption>FIG 01 — The three pillars of the Cosmos 3 course architecture: turning raw pixels and prompts into physical understanding (World Reasoning), simulated futures (World Generation), and concrete trajectories (Action Modeling).</figcaption></figure>

Before opening the code, here is how the evening session progressed from initial launch to completion—fitting comfortably within a single focus block, well ahead of the official `02:00` estimate.

<figure class="mfig"><img src="/images/nvidia-cosmos3-course/fig02-course-timeline-journey.svg" alt="Timeline chart of the course completion journey from 19:40 Azure lab loading through all three notebooks to 21:07 completion badge" width="1200" height="420" loading="lazy" /><figcaption>FIG 02 — Actual lab session timeline on December 20, 2026 (19:40–21:07): spinning up the Azure environment, walking through all three Jupyter notebooks, checking dual H100 NVL usage in nvtop, and hitting 100% completion.</figcaption></figure>

## Cosmos 3 Primer: Architecture & Ecosystem (GTC Berlin 2026)

Before stepping into the notebooks, four slides from the official 32-page GTC Berlin (October 2026) course deck clarify the broader Cosmos 3 ecosystem—including a frequent point of confusion regarding model sizes (16B/64B vs. 8B/32B) and practical single-GPU deployment requirements.

### 1. The Model Family & Open-Source Stack

Cosmos 3 is released as an open stack—comprising model weights, an open-source **Data Factory**, and an open-source **Training Framework**—across three parameter tiers: **Edge 4B**, **Nano 16B**, and **Super 64B**. Note an important naming distinction: the **full omni-model stack** spans **Edge 4B / Nano 16B / Super 64B**, whereas Notebook 1's Reasoner-only introduction cites **Nano 8B / Super 32B**. The factor-of-two difference arises because the Reasoner represents the **understanding/VLM tower** on its own—one half of the complete two-tower omni-model.

<figure class="mfig"><img src="/images/nvidia-cosmos3-course/slide-05-cosmos-stack.avif" alt="Official GTC Berlin 2026 slide titled Opening The Cosmos Stack To World Model Builders showing Edge 4B, Nano 16B, Super 64B, open-source Data Factory, and open-source Training Framework" width="1280" height="720" loading="lazy" /><figcaption>FIG 03 — Official GTC Berlin 2026 slide: the open Cosmos 3 stack—Edge 4B, Nano 16B, and Super 64B full omni-models (plus open-source Data Factory and Training Framework). Contrast with the Reasoner-only VLM tower sizes mentioned in Notebook 1 (Nano 8B / Super 32B).</figcaption></figure>

### 2. Mixture-of-Transformers (MoT) Architecture

Internally, Cosmos 3 adopts a **Mixture-of-Transformers (MoT)** architecture. Rather than tasking a single stack of layers with text reasoning, video synthesis, and robot action control simultaneously, it pairs two specialized towers:

- **Left tower (Autoregressive Causal Self-Attention):** Handles perception and reasoning. It processes Vision + Text and generates Text autoregressively (causal attention ensures each token attends only to preceding tokens).
- **Right tower (Diffusion Full Attention):** Handles generation and prediction. It processes Vision + Audio + Action using full bidirectional attention to denoise future video frames and motion trajectories.
- **Shared Multimodal Attention:** Connects both towers through an attention mask matrix so the reasoning state in the left tower directly informs the video and action generation in the right tower.

<figure class="mfig"><img src="/images/nvidia-cosmos3-course/slide-06-omnimodel-architecture.avif" alt="Official GTC Berlin 2026 slide showing Cosmos 3 omni-model Mixture-of-Transformers architecture with autoregressive left tower, diffusion right tower, shared multimodal attention, and attention mask matrix" width="1280" height="720" loading="lazy" /><figcaption>FIG 04 — Cosmos 3 omni-model architecture: the Autoregressive Causal Self-Attention tower (Vision + Text → Text) paired with the Diffusion Full Attention tower (Vision + Audio + Action), connected via Shared Multimodal Attention.</figcaption></figure>

### 3. The New Cosmos Framework: Train → Distill → Serve

Training a foundation world model is only the initial phase. The **New Cosmos Framework** structures the deployment lifecycle into three stages: **Train & adapt** (fine-tuning and post-training), **Distillation / Quantization** (reducing inference cost for **up to 25× faster** generation), and **Serve at scale** across widely used serving runtimes (**HF Diffusers**, **vLLM**, **vLLM-Omni**, **SGLang**, and **Cosmos NIM**). Notably, the framework is model-agnostic beyond Cosmos 3, also supporting **Alpamayo**, **GR00T**, **Qwen**, and **Pi 0.5**.

<figure class="mfig"><img src="/images/nvidia-cosmos3-course/slide-08-cosmos-framework.avif" alt="Official GTC Berlin 2026 slide showing New Cosmos Framework 3 stages: Train and adapt, Distillation and Quantization up to 25x faster, and Serve at scale with HF Diffusers, vLLM, vLLM-Omni, SGLang, Cosmos NIM" width="1280" height="720" loading="lazy" /><figcaption>FIG 05 — The New Cosmos Framework spans three stages: train &amp; adapt, distill/quantize for up to 25× speedups, and serve at scale—supporting Cosmos 3 alongside Alpamayo, GR00T, Qwen, and Pi 0.5.</figcaption></figure>

### 4. Why Use Cosmos NIMs? (VRAM & Throughput)

For teams evaluating local or self-hosted deployment of Cosmos 3 Reasoner, **Cosmos NIM** (NVIDIA's packaged inference microservice with optimized engines) provides **up to 2× faster** throughput compared to open-source vLLM BF16—with relatively modest single-GPU VRAM requirements: **Nano requires 31 GiB (fitting a single 32GB RTX 5090)**, while **Super requires 38 GiB (fitting an 80GB H100)**.

| Model Tier (Reasoner NIM) | VRAM Footprint | Target Single-GPU Hardware | Speed vs. OSS vLLM BF16 |
| :--- | :--- | :--- | :--- |
| **Nano** | `31 GiB` | Fits 32GB **RTX 5090** | Up to **2× faster** |
| **Super** | `38 GiB` | Fits 80GB **H100** | Up to **2× faster** |

<figure class="mfig"><img src="/images/nvidia-cosmos3-course/slide-11-why-cosmos-nims.avif" alt="Official GTC Berlin 2026 slide titled Why use Cosmos NIMs showing up to 2x faster vs OSS vLLM BF16, Nano 31 GiB fitting 32GB RTX 5090, and Super 38 GiB fitting 80GB H100" width="1280" height="720" loading="lazy" /><figcaption>FIG 06 — Why Cosmos NIMs exist: up to 2× faster inference than OSS vLLM BF16, with Nano at 31 GiB (fits a 32GB RTX 5090) and Super at 38 GiB (fits an 80GB H100).</figcaption></figure>

## Step 0: Enrollment (~$30 USD), Azure Provisioning & JupyterLab

Initial environment setup is often the most time-consuming part of GPU-intensive coursework. Here, selecting **Start** inside the DLI course sidebar—organized into **Introduction**, **World Reasoning**, **World Generation**, **Action Modeling**, and **Feedback**—triggers automated provisioning of an Azure-hosted GPU container.

<figure class="mfig"><img src="/images/nvidia-cosmos3-course/01-azure-lab-loading.avif" alt="NVIDIA DLI course interface showing sidebar modules and the Azure cloud lab LOADING banner" width="1280" height="565" loading="lazy" /><figcaption>FIG 07 — The waiting room: DLI's left sidebar maps out the five sections (Introduction, World Reasoning, World Generation, Action Modeling, Feedback) while Azure provisions the GPU lab instance.</figcaption></figure>

Once provisioning completes, the workspace opens directly into a preconfigured JupyterLab environment:

- `01_world_reasoning.ipynb` — video comprehension, chain-of-thought planning, physical common sense, and 2D bounding-box detection.
- `02_world_generation.ipynb` — future video synthesis from text prompts, reference images, and structural edge maps.
- `03_action_generation.ipynb` — inverse dynamics inference and language-conditioned 3D driving trajectory prediction.
- `nim_client.py` — a lightweight client wrapper communicating with **NVIDIA NIM**, abstracting away raw model-loading boilerplate.

As outlined above, the welcome notes reference the Reasoner-only VLM tower sizes (**Nano 8B** single-GPU vs. **Super 32B**), corresponding to the understanding side of the **Nano 16B / Super 64B** full omni-model stack.

<figure class="mfig"><img src="/images/nvidia-cosmos3-course/02-jupyter-welcome.avif" alt="JupyterLab workspace showing the three course notebooks, nim_client.py, and notes comparing Nano 8B single-GPU vs Super 32B" width="1280" height="632" loading="lazy" /><figcaption>FIG 08 — Inside the live JupyterLab environment: three sequential notebooks (<code>01_world_reasoning.ipynb</code>, <code>02_world_generation.ipynb</code>, <code>03_action_generation.ipynb</code>), the <code>nim_client.py</code> client wrapper, and notes introducing Nano (8B) single-GPU vs. Super (32B).</figcaption></figure>

## Notebook 1: World Reasoning — Video Understanding, Planning & Grounding

Notebook 1 focuses on visual perception and physical reasoning. It leverages a **VLM (Vision-Language Model)** that jointly processes video frames and text prompts, returning either natural-language explanations or structured JSON outputs.

### Reasoner Prompting Parameters (Direct vs. Reasoning)

Before executing notebook cells, the official GTC Berlin prompting guide outlines recommended sampling configurations—distinguishing between concise **Direct Answer** mode and step-by-step **With Reasoning** (`<think>...</think>`) mode—along with two defaults seen throughout the lab: **4 FPS video sampling** and **normalized `0–1000` 2D bounding-box coordinates**.

| Sampling Setting | Direct Answer | With Reasoning (`<think>`) |
| :--- | :--- | :--- |
| `temperature` | `0.7` | `0.6` |
| `top_p` | `0.8` | `0.95` |
| `presence_penalty` | `1.5` | `0.0` |
| `top_k` | `20` | `20` |
| `repetition_penalty` | `1.0` | `1.0` |

<figure class="mfig"><img src="/images/nvidia-cosmos3-course/slide-15-reasoner-prompting-guide.avif" alt="Official GTC Berlin 2026 slide titled Cosmos 3 Reasoner Prompting Guide showing Direct vs Reasoning sampling settings, 4 FPS sampling, and normalized 0-1000 2D bbox coordinates" width="1280" height="720" loading="lazy" /><figcaption>FIG 09 — Official Cosmos 3 Reasoner prompting guide: tuned sampling parameters for direct answers vs. chain-of-thought reasoning, 4 FPS video sampling, and normalized 0–1000 2D bounding-box coordinates.</figcaption></figure>

### 1a. Describing a Video at 4 FPS

The opening experiment passes a **6-second video** of dual robotic arms packing a box into `run_inference("Describe the video in detail.", videos=[input_media], fps=4, max_tokens=4096)`. Sampling at `fps=4` extracts 4 frames per second (24 frames total), capturing rapid gripper transitions while keeping context consumption manageable.

<figure class="mfig"><img src="/images/nvidia-cosmos3-course/03-video-description.avif" alt="Notebook 1 showing run_inference call describing a 6-second dual-arm robot box-packing video at 4 fps" width="1280" height="739" loading="lazy" /><figcaption>FIG 10 — First API call in Notebook 1: passing a 6-second dual-arm box-packing video at <code>fps=4</code> with <code>max_tokens=4096</code> into <code>run_inference()</code> to generate a detailed scene description.</figcaption></figure>

### 1b. Chain-of-Thought Reasoning (`<think>...</think>`)

The next task evaluates next-action prediction. Instead of outputting a bare label, Cosmos 3 emits its intermediate reasoning inside `<think>...</think>` tags before stating the conclusion—tracking arm trajectories and specifically analyzing **Robot Arm 2 moving the white box into the cardboard box**. Inspecting these explicit spatial traces makes debugging physical reasoning considerably more transparent.

<figure class="mfig"><img src="/images/nvidia-cosmos3-course/04-next-action-reasoning.avif" alt="Notebook 1 output displaying think tags reasoning about Robot Arm 2 moving a white box into a cardboard box" width="1192" height="760" loading="lazy" /><figcaption>FIG 11 — Transparent physical reasoning: the model wraps its step-by-step deduction inside <code>&lt;think&gt;...&lt;/think&gt;</code> tags while analyzing Robot Arm 2 placing the white box into the cardboard box.</figcaption></figure>

### 1c. Robot Planning & Physical Common Sense

Subsequent cells exercise task decomposition. In section **2b. Robot planning**, the prompt asks how to place a flower into a red bottle, and the model returns a structured **4-step subtask plan**. Immediately afterward, a **physical common sense** check asks: *"Can the countertop support the weight of the toaster?"* The model evaluates real-world material properties—comparing quartz, laminate, and Corian surfaces against a typical toaster weight of **2–5 lbs (1–2.3 kg)**—and justifies its affirmative conclusion.

<figure class="mfig"><img src="/images/nvidia-cosmos3-course/05-robot-planning.avif" alt="Notebook 1 section 2b Robot planning generating a 4-step subtask plan to put a flower into a red bottle" width="1262" height="710" loading="lazy" /><figcaption>FIG 12 — Section <code>2b. Robot planning</code>: decomposing a high-level instruction ("put flower into red bottle") into a structured 4-step subtask plan a robot controller can execute.</figcaption></figure>

<figure class="mfig"><img src="/images/nvidia-cosmos3-course/06-physical-commonsense.avif" alt="Notebook 1 physical common sense query asking whether a countertop can support a toaster weighing 2 to 5 pounds" width="1280" height="838" loading="lazy" /><figcaption>FIG 13 — Physical common sense in action: reasoning about quartz, laminate, and Corian countertop durability versus a typical 2–5 lb (1–2.3 kg) toaster.</figcaption></figure>

### 1d. Object Detection & Multi-Object JSON Grounding

Downstream robotics systems require spatial coordinates rather than prose alone. The final section of Notebook 1 queries for `"cameras"` and receives structured JSON `bbox_2d` (2D bounding box) arrays in the normalized `0–1000` coordinate space—`[857, 340, 932, 470]` and `[30, 301, 161, 437]`—which the notebook overlays directly onto the image. It then extends to **4-subject grounded detection**, emitting per-subject JSON captions for two robot hands, a red object, and a person within the same frame.

<figure class="mfig"><img src="/images/nvidia-cosmos3-course/07-object-detection-bbox.avif" alt="Red bounding boxes drawn on an image from JSON bbox_2d coordinates detecting cameras" width="752" height="857" loading="lazy" /><figcaption>FIG 14 — Grounded object detection: JSON <code>bbox_2d</code> coordinates <code>[857, 340, 932, 470]</code> and <code>[30, 301, 161, 437]</code> (normalized 0–1000) locating <code>"cameras"</code>, rendered directly as red bounding boxes.</figcaption></figure>

<figure class="mfig"><img src="/images/nvidia-cosmos3-course/08-multi-object-caption.avif" alt="Notebook 1 displaying 4-subject grounded detection and per-subject JSON captions for two robot hands, a red object, and a person" width="1155" height="782" loading="lazy" /><figcaption>FIG 15 — Multi-object grounding: identifying and captioning four distinct subjects—two robot hands, a red object, and a person—each as its own structured JSON entry.</figcaption></figure>

## Lab Hardware Snapshot: Checking GPU Utilization (`nvtop`)

Before running video generation in Notebook 2, I opened a terminal and inspected the allocated hardware with `nvtop`. The instance provided **2× NVIDIA H100 NVL** GPUs, each with **93.584 GiB VRAM**, **400W TDP**, over **PCIe Gen 5 x16**. Under load, **GPU 0** held **86.28 GiB (91% VRAM)**, while **GPU 1** used **42.86 GiB VRAM** at **100% compute utilization**, drawing **397W** and running at **81°C**.

<figure class="mfig"><img src="/images/nvidia-cosmos3-course/09-two-h100-nvl-nvtop.avif" alt="nvtop terminal screenshot showing 2 NVIDIA H100 NVL GPUs with 93.584 GiB VRAM each, GPU 0 at 91% VRAM and GPU 1 at 100% compute and 397W" width="1280" height="618" loading="lazy" /><figcaption>FIG 16 — Live <code>nvtop</code> snapshot inside the lab: 2× NVIDIA H100 NVL (93.584 GiB VRAM each, 400W TDP, PCIe Gen 5 x16). GPU 0 is at 86.28 GiB (91% VRAM); GPU 1 is at 42.86 GiB, 100% compute, 397W, and 81°C.</figcaption></figure>

## Notebook 2: World Generation — Simulating Physical Futures

While Notebook 1 centers on *comprehending* observed scenes, Notebook 2 focuses on *synthesizing* plausible futures. In robotics and autonomous driving, collecting real-world data for rare hazards or destructive edge cases is costly and unsafe. A physics-aware world model enables teams to generate diverse synthetic scenarios programmatically.

### 2a. Text-to-Video (T2V): A Robot Wiping a Plate

The first workflow demonstrates **Text-to-Video**: invoking `run_video(t2v_request, "t2v_robot_kitchen.mp4")` with a text prompt generates a **1280×720, 16:9, 7-second, 24 fps** clip of a robot wiping a plate in a kitchen.

<figure class="mfig"><img src="/images/nvidia-cosmos3-course/10-t2v-robot-kitchen.avif" alt="Notebook 2 text-to-video generation output t2v_robot_kitchen.mp4 at 1280x720 24fps showing a robot wiping a plate" width="1227" height="847" loading="lazy" /><figcaption>FIG 17 — Text-to-Video (T2V): <code>run_video(t2v_request, "t2v_robot_kitchen.mp4")</code> producing a 1280×720, 16:9, 7-second, 24 fps video of a robot wiping a plate.</figcaption></figure>

### 2b. Image-to-Video (I2V): Coastal Cliff Landslide Simulation

Next is **Image-to-Video (I2V)**, which conditions synthesis on an initial reference frame and a motion prompt. Calling `run_video(i2v_request, "i2v_car_driving.mp4")` extends a calm coastal highway image into a **7-second cliff landslide simulation**—a representative example of the long-tail hazards autonomous driving validation teams prioritize in simulation.

<figure class="mfig"><img src="/images/nvidia-cosmos3-course/11-i2v-cliff-landslide.avif" alt="Notebook 2 image-to-video simulation i2v_car_driving.mp4 generating a 7-second coastal road cliff landslide" width="1077" height="860" loading="lazy" /><figcaption>FIG 18 — Image-to-Video (I2V): <code>run_video(i2v_request, "i2v_car_driving.mp4")</code> turning a still coastal highway frame into a 7-second cliff landslide simulation.</figcaption></figure>

### 2c. World Augmentation & Canny Edge-to-Video Transfer

A particularly practical capability in Notebook 2 is structurally controlled generation—using intermediate visual representations to help bridge the **Sim2Real gap** between synthetic renders and real camera footage. The official **Cosmos 3 World Augmentation** pipeline supports **4 control modalities**:

- **GroundingDINO + SAM2 → `seg`** (semantic segmentation masks)
- **DepthAnything v2 → `depth`** (3D depth maps)
- **Blur → `vis`** (appearance/blur-guided visual structure)
- **Canny Edge → `edge`** (high-contrast structural outlines)

<figure class="mfig"><img src="/images/nvidia-cosmos3-course/slide-23-world-augmentation-pipeline.avif" alt="Official GTC Berlin 2026 slide titled Cosmos 3 World Augmentation showing 4 control modalities: GroundingDINO+SAM2 seg, DepthAnything v2 depth, Blur vis, and Canny Edge edge closing the Sim2Real gap" width="1280" height="720" loading="lazy" /><figcaption>FIG 19 — Official Cosmos 3 World Augmentation pipeline: four control modalities (<code>seg</code>, <code>depth</code>, <code>vis</code>, and <code>edge</code>) that turn synthetic or stripped-down inputs into photorealistic scenes to close the Sim2Real gap.</figcaption></figure>

In the lab exercise, passing a **4-second Canny edge-line video** to `run_video(transfer_request, "transfer_edge.mp4", timeout=3600)` produces a photorealistic studio walking video aligned closely to the input contours. This pattern preserves exact geometry and motion timing while delegating lighting, texture, and visual realism to the model.

<figure class="mfig"><img src="/images/nvidia-cosmos3-course/12-edge-to-video-transfer.avif" alt="Notebook 2 Canny edge-line video converted into a photorealistic studio walking video transfer_edge.mp4" width="950" height="897" loading="lazy" /><figcaption>FIG 20 — Structural video transfer: feeding a 4-second Canny edge-line skeleton into <code>run_video(transfer_request, "transfer_edge.mp4", timeout=3600)</code> to synthesize a photorealistic studio walking clip.</figcaption></figure>

### 2d. Accelerating Video Generation via Step Distillation (Up to 25×)

In production pipelines, long denoising loops (`timeout=3600` for unaccelerated calls) are rarely practical. The GTC Berlin deck highlights **step distillation** as the primary optimization: compressing a standard **50-step** denoising schedule down to **4 steps** yields **up to 25× faster** generation, with dedicated checkpoints such as `Cosmos 3 Super-Text2Image-4Step` and `Super-Image2Video-4Step`.

<figure class="mfig"><img src="/images/nvidia-cosmos3-course/slide-24-step-distillation-25x.avif" alt="Official GTC Berlin 2026 slide on Step Distillation compressing 50 steps down to 4 steps for up to 25x speed gains with Cosmos 3 Super-Text2Image-4Step and Super-Image2Video-4Step" width="1280" height="720" loading="lazy" /><figcaption>FIG 21 — Step distillation in practice: cutting inference from 50 steps down to 4 steps yields up to 25× faster generation with <code>Cosmos 3 Super-Text2Image-4Step</code> and <code>Super-Image2Video-4Step</code>.</figcaption></figure>

## Notebook 3: Action Modeling — From Pixels to 3D Trajectories

Notebook 3 connects world modeling directly to control and planning. Downstream robotics and autonomous driving stacks require numerical state trajectories rather than video outputs alone.

### Why Is the Autonomous Driving Action Shape `[60, 9]`?

An accompanying slide from the GTC Berlin deck explains this tensor layout. Cosmos 3 defines a **Unified Action Representation** across six embodiment types—**Camera Motion**, **Autonomous Vehicles (AV)**, **Single-Arm**, **Dual-Arm**, **Humanoid**, and **Egocentric**—composed from four standardized components:

- **9D Ego Pose** (translation and orientation of the vehicle or camera base)
- **9D Effector Pose** (pose of a robot arm's end-effector/wrist)
- **15D Grasp State** (multi-finger hand articulation)
- **1D Grasp State** (binary or scalar open/close gripper value)

Because an autonomous vehicle operates without articulated manipulators, it uses only the **9D Ego Pose** slice—yielding an action tensor of shape **`[60, 9]`** for a 6-second rollout sampled at 10 FPS.

<figure class="mfig"><img src="/images/nvidia-cosmos3-course/slide-27-unified-action-representation.avif" alt="Official GTC Berlin 2026 slide titled Unified Action Representation Across Embodiments showing 9D Ego Pose, 9D Effector Pose, 15D Grasp State, and 1D Grasp State across Camera Motion, AV, Single-Arm, Dual-Arm, Humanoid, and Egocentric" width="1280" height="720" loading="lazy" /><figcaption>FIG 22 — Unified action representation across embodiments: AV driving relies on the 9D Ego Pose slice (hence shape <code>[60, 9]</code> for 60 steps), while manipulators and humanoids layer on 9D Effector Pose plus 1D/15D Grasp State.</figcaption></figure>

### 3a. Inverse Dynamics: Inferring Actions from Video

The notebook begins with **inverse dynamics**. Whereas *forward dynamics* predicts future visual states from a given action, *inverse dynamics* infers the **underlying motion actions that produced an observed video**. Calling `run_action(inverse_request, "av_inverse_0")` returns an action tensor of shape **`[60, 9]`** (`domain: 1`)—60 time steps of 9D ego-pose values—and exports the result to `av_inverse_0.json`.

<figure class="mfig"><img src="/images/nvidia-cosmos3-course/13-inverse-dynamics-action.avif" alt="Notebook 3 run_action inverse dynamics call outputting shape [60, 9] with domain 1 saved to av_inverse_0.json" width="1052" height="881" loading="lazy" /><figcaption>FIG 23 — Inverse dynamics: <code>run_action(inverse_request, "av_inverse_0")</code> infers 60 frames of 9-dimensional actions (shape <code>[60, 9]</code>, <code>domain: 1</code>) and exports them to <code>av_inverse_0.json</code>.</figcaption></figure>

To inspect these values geometrically, `visualize_pose(inverse_poses, ...)` converts the `(60, 9)` actions into **`(61, 4, 4)` camera pose matrices** (tracking 3D position and orientation per frame) and renders both 3D perspective and bird's-eye plots—showing a smooth **~6.7 m forward curve**.

<figure class="mfig"><img src="/images/nvidia-cosmos3-course/14-inverse-trajectory-plot.avif" alt="3D and bird's-eye view trajectory plot converted from (60, 9) actions to (61, 4, 4) camera pose matrices showing an approximately 6.7 meter forward curve" width="1280" height="572" loading="lazy" /><figcaption>FIG 24 — Visualizing the math: <code>visualize_pose(inverse_poses, ...)</code> maps <code>(60, 9)</code> actions into <code>(61, 4, 4)</code> camera pose matrices, plotting an ~6.7 m forward curve in 3D and top-down views.</figcaption></figure>

### 3b. Language-Conditioned Driving Policy: "Turn Right"

The final exercise implements a **language-conditioned policy**, conditioning the model on a natural-language maneuver instruction to jointly generate both the future video rollout and the corresponding trajectory. Below is the parameter configuration used for `av_policy_right.mp4`:

| Parameter | Value | Plain-English Meaning |
| :--- | :--- | :--- |
| `action_chunk_size` | `60` | Predicts 60 future action steps in one shot |
| `raw_action_dim` | `9` | 9 numerical values describing each step (9D Ego Pose) |
| `action_space` | `"joint_pos"` | Action representation label in the API schema |
| `image_size` | `"480"` | Resolution tier for the generated rollout video |
| `action_fps` | `10.0` | 10 steps per second (so 60 steps = 6 seconds of motion) |
| `num_inference_steps` | `30` | Denoising/refinement iterations for generation |
| `guidance_scale` | `1.0` | How strongly the generation follows the prompt |
| `flow_shift` | `10.0` | Timing schedule shift for flow-based generation |
| `seed` | `0` | Fixed random seed for reproducibility |

<figure class="mfig"><img src="/images/nvidia-cosmos3-course/15-policy-rollout-video.avif" alt="Notebook 3 language-conditioned right-turn policy configuration and generated av_policy_right.mp4 rollout video" width="787" height="897" loading="lazy" /><figcaption>FIG 25 — Language-conditioned right-turn policy: generating <code>av_policy_right.mp4</code> with <code>action_chunk_size: 60</code>, <code>action_fps: 10.0</code>, <code>num_inference_steps: 30</code>, <code>flow_shift: 10.0</code>, and <code>seed: 0</code>.</figcaption></figure>

Plotting the 61 resulting frames in 3D and top-down views shows a continuous right-turn arc spanning approximately **~28 m in X and ~8 m in Z**, synthesized from the visual context and text instruction.

<figure class="mfig"><img src="/images/nvidia-cosmos3-course/16-policy-trajectory-plot.avif" alt="3D and top-down trajectory plot of the 61-frame right-turn arc spanning approximately 28m in X and 8m in Z" width="1280" height="557" loading="lazy" /><figcaption>FIG 26 — Checking the rollout geometry: the 61-frame right-turn arc sweeps roughly 28 m along X and 8 m along Z in both 3D perspective and bird's-eye plots.</figcaption></figure>

## Conclusion: Evaluating the $30 USD Course

At **21:07**, the course dashboard recorded **100% Completed** (against the official `02:00` self-paced estimate).

<figure class="mfig"><img src="/images/nvidia-cosmos3-course/17-course-completed.avif" alt="NVIDIA DLI Certificates and Completed Courses page showing Self-paced, 100% Completed, 02:00" width="592" height="472" loading="lazy" /><figcaption>FIG 27 — Mission accomplished: NVIDIA DLI Certificates and Completed Courses confirming 100% completion (Self-paced · 02:00 est.).</figcaption></figure>

For engineers deciding whether the **$30 USD** enrollment fee makes sense:

- **Recommended if** you are a software engineer, robotics practitioner, or ML developer seeking a fast, zero-setup introduction to **reasoning, generation, and action modeling** on live **2× H100 NVL** hardware with working notebooks and client wrappers.
- **Optional if** you already have access to a 32GB RTX 5090 or multi-GPU workstation and prefer exploring the open-source repositories, technical report, and Hugging Face checkpoints directly. All primary references—weights, Diffusers pipelines, NIM documentation, and synthetic Physical AI datasets—are cataloged below.

The main takeaway from the session is architectural clarity: *Physical AI* and *World Models* reduce cleanly into three composable operations exposed through consistent APIs—**reason**, **simulate**, and **act**.

## All 15 Official Cosmos 3 Links & Datasets

The complete reference set for the Cosmos 3 ecosystem—spanning research documentation, repositories, API references, model cards, and five synthetic Physical AI datasets:

1. **Research Hub:** [NVIDIA Cosmos 3 Research Lab](https://research.nvidia.com/labs/cosmos-lab/cosmos3/)
2. **Main Repository:** [nvidia/cosmos on GitHub](https://github.com/nvidia/cosmos)
3. **Model Collection:** [NVIDIA Cosmos 3 Hugging Face Collection](https://huggingface.co/collections/nvidia/cosmos3)
4. **Prompt Engineering Docs:** [Cosmos Framework — Prompt Upsampling Guide](https://github.com/NVIDIA/cosmos-framework/blob/main/docs/prompt_upsampling.md)
5. **Technical Paper:** [Cosmos 3 Technical Report (PDF)](https://research.nvidia.com/labs/cosmos-lab/cosmos3/technical-report.pdf)
6. **Concept Glossary:** [NVIDIA Glossary — Omni-Model](https://www.nvidia.com/en-us/glossary/omni-model/)
7. **Architecture Glossary:** [NVIDIA Glossary — Mixture-of-Transformers (MoT)](https://www.nvidia.com/en-us/glossary/mixture-of-transformers/)
8. **Diffusers Integration:** [Hugging Face Diffusers — Cosmos 3 Pipelines](https://huggingface.co/docs/diffusers/main/en/api/pipelines/cosmos3)
9. **NIM API Docs:** [NVIDIA NIM — Cosmos Reason 3 API Reference](https://docs.nvidia.com/nim/vision-language-models/1.7.0/examples/cosmos-reason3/api.html)
10. **Policy Model Card:** [Cosmos3-Nano-Policy-DROID on Hugging Face](https://huggingface.co/nvidia/Cosmos3-Nano-Policy-DROID)
11. **Synthetic Dataset (Robotics):** [PhysicalAI-WorldModel-Synthetic-Embodied-Robot-Scenes](https://huggingface.co/datasets/nvidia/PhysicalAI-WorldModel-Synthetic-Embodied-Robot-Scenes)
12. **Synthetic Dataset (Physics):** [PhysicalAI-WorldModel-Synthetic-Physical-Interaction-Scenes](https://huggingface.co/datasets/nvidia/PhysicalAI-WorldModel-Synthetic-Physical-Interaction-Scenes)
13. **Synthetic Dataset (Digital Humans):** [PhysicalAI-WorldModel-Synthetic-Digital-Human-Scenes](https://huggingface.co/datasets/nvidia/PhysicalAI-WorldModel-Synthetic-Digital-Human-Scenes)
14. **Synthetic Dataset (Autonomous Driving):** [PhysicalAI-WorldModel-Synthetic-Autonomous-Driving-Scenarios](https://huggingface.co/datasets/nvidia/PhysicalAI-WorldModel-Synthetic-Autonomous-Driving-Scenarios)
15. **Synthetic Dataset (Warehouses):** [PhysicalAI-WorldModel-Synthetic-Warehouse-Operations-Scenes](https://huggingface.co/datasets/nvidia/PhysicalAI-WorldModel-Synthetic-Warehouse-Operations-Scenes)

<p class="mfig-source-note"><strong>References &amp; Official Sources:</strong> <a href="https://research.nvidia.com/labs/cosmos-lab/cosmos3/" target="_blank" rel="noopener noreferrer">NVIDIA Cosmos 3 Research Lab</a> · <a href="https://research.nvidia.com/labs/cosmos-lab/cosmos3/technical-report.pdf" target="_blank" rel="noopener noreferrer">Cosmos 3 Technical Report (PDF)</a> · <a href="https://github.com/nvidia/cosmos" target="_blank" rel="noopener noreferrer">nvidia/cosmos</a> · <a href="https://huggingface.co/collections/nvidia/cosmos3" target="_blank" rel="noopener noreferrer">Cosmos 3 Collection</a> · <a href="https://github.com/NVIDIA/cosmos-framework/blob/main/docs/prompt_upsampling.md" target="_blank" rel="noopener noreferrer">Prompt Upsampling Docs</a> · <a href="https://www.nvidia.com/en-us/glossary/omni-model/" target="_blank" rel="noopener noreferrer">Omni-Model Glossary</a> · <a href="https://www.nvidia.com/en-us/glossary/mixture-of-transformers/" target="_blank" rel="noopener noreferrer">Mixture-of-Transformers Glossary</a> · <a href="https://huggingface.co/docs/diffusers/main/en/api/pipelines/cosmos3" target="_blank" rel="noopener noreferrer">Diffusers Cosmos 3 Pipelines</a> · <a href="https://docs.nvidia.com/nim/vision-language-models/1.7.0/examples/cosmos-reason3/api.html" target="_blank" rel="noopener noreferrer">Cosmos Reason 3 NIM API</a> · <a href="https://huggingface.co/nvidia/Cosmos3-Nano-Policy-DROID" target="_blank" rel="noopener noreferrer">Cosmos3-Nano-Policy-DROID</a> · Datasets: <a href="https://huggingface.co/datasets/nvidia/PhysicalAI-WorldModel-Synthetic-Embodied-Robot-Scenes" target="_blank" rel="noopener noreferrer">Embodied Robot Scenes</a> · <a href="https://huggingface.co/datasets/nvidia/PhysicalAI-WorldModel-Synthetic-Physical-Interaction-Scenes" target="_blank" rel="noopener noreferrer">Physical Interaction Scenes</a> · <a href="https://huggingface.co/datasets/nvidia/PhysicalAI-WorldModel-Synthetic-Digital-Human-Scenes" target="_blank" rel="noopener noreferrer">Digital Human Scenes</a> · <a href="https://huggingface.co/datasets/nvidia/PhysicalAI-WorldModel-Synthetic-Autonomous-Driving-Scenarios" target="_blank" rel="noopener noreferrer">Autonomous Driving Scenarios</a> · <a href="https://huggingface.co/datasets/nvidia/PhysicalAI-WorldModel-Synthetic-Warehouse-Operations-Scenes" target="_blank" rel="noopener noreferrer">Warehouse Operations Scenes</a>.</p>
