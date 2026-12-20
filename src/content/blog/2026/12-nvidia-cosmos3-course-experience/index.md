---
title: "I Spent $950 on NVIDIA's Cosmos 3 World Model Course: 2× H100 NVL Lab Notes & Beginner Guide"
description: "From checkout and waiting on Azure spin-up to running all 3 notebooks on dual H100 NVL GPUs: a beginner-friendly walkthrough of NVIDIA Cosmos 3 reasoning, generation, and action modeling with 17 real lab screenshots, 8 official GTC Berlin 2026 slides, and all 15 official links."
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

# I Spent $950 on NVIDIA's Cosmos 3 World Model Course: 2× H100 NVL Lab Notes & Beginner Guide

Spending **$950** on a two-hour self-paced online course sounds slightly unhinged—until you notice what you are actually buying. NVIDIA Deep Learning Institute's (DLI) **From Perception to Prediction - Developing Physical AI with Cosmos 3** does not hand you a dusty slide deck and tell you to rent your own cluster. It drops you straight into a live **2× NVIDIA H100 NVL** cloud lab (roughly 187 GiB of combined VRAM!), preloaded with **Cosmos 3** models, API clients, and three hands-on Jupyter notebooks covering every major pillar of a modern **world model**. I sat down on the evening of December 20, 2026, clicked *Start*, and went from staring at an Azure loading spinner at **19:40** to hitting **100% Completed** at **21:07**—about 87 minutes total. And my honest takeaway? *Wait—Physical AI and World Models are actually THIS easy to learn and genuinely fun to run.*

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://research.nvidia.com/labs/cosmos-lab/cosmos3/" target="_blank" rel="noopener noreferrer">NVIDIA Cosmos 3 Research Lab</a> · <a href="https://research.nvidia.com/labs/cosmos-lab/cosmos3/technical-report.pdf" target="_blank" rel="noopener noreferrer">Cosmos 3 Technical Report (PDF)</a> · <a href="https://github.com/nvidia/cosmos" target="_blank" rel="noopener noreferrer">nvidia/cosmos GitHub Repository</a> · <a href="https://huggingface.co/collections/nvidia/cosmos3" target="_blank" rel="noopener noreferrer">NVIDIA Cosmos 3 Hugging Face Collection</a> · <a href="https://docs.nvidia.com/nim/vision-language-models/1.7.0/examples/cosmos-reason3/api.html" target="_blank" rel="noopener noreferrer">NVIDIA NIM Cosmos Reason 3 API Documentation</a>.</p>

If terms like *Physical AI*, *World Model*, *Omni-Model*, or *Mixture-of-Transformers (MoT)* have sounded like intimidating research-paper jargon, this walkthrough is for you. Below is a candid, screenshot-by-screenshot tour of what happens inside all three notebooks—paired with **8 official slides from the October 2026 GTC Berlin course deck**—with every technical term translated into plain everyday English the moment it shows up.

## What Is Cosmos 3, in Plain English?

Most AI chatbots live strictly inside a text box. You can ask a standard language model to write a poem about dropping a coffee mug, and it will nail the metaphor—yet it has never actually *seen* gravity, friction, or a ceramic handle shatter on tile. **Physical AI** bridges that gap: it refers to AI systems (robots, self-driving cars, warehouse arms, smart cameras) that understand how the physical 3D world behaves and can act inside it safely.

A **world model** is the mental simulator inside Physical AI. Humans use one constantly without thinking about it: before you toss keys onto a glass table, your brain quietly previews the arc, the bounce, and whether the table will hold. **Cosmos 3** packs that intuition into an **omni-model**—a single AI architecture trained to handle multiple input and output types (video, images, text, and physical actions) instead of gluing together five fragile separate tools.

<figure class="mfig"><img src="/images/nvidia-cosmos3-course/fig01-cosmos3-three-pillars.svg" alt="Diagram showing the three pillars of NVIDIA Cosmos 3 covered in the course: 01 World Reasoning, 02 World Generation, and 03 Action Modeling" width="1200" height="540" loading="lazy" /><figcaption>FIG 01 — The three pillars of the Cosmos 3 course architecture: turning raw pixels and prompts into physical understanding (World Reasoning), simulated futures (World Generation), and concrete trajectories (Action Modeling).</figcaption></figure>

Before diving into the code, here is how my actual evening paced out from first click to completion badge—notice how comfortably the whole course fits inside a single focus block, well under the official `02:00` estimate.

<figure class="mfig"><img src="/images/nvidia-cosmos3-course/fig02-course-timeline-journey.svg" alt="Timeline chart of the course completion journey from 19:40 Azure lab loading through all three notebooks to 21:07 completion badge" width="1200" height="420" loading="lazy" /><figcaption>FIG 02 — Actual lab session timeline on December 20, 2026 (19:40–21:07): spinning up the Azure environment, walking through all three Jupyter notebooks, checking dual H100 NVL usage in nvtop, and hitting 100% completion.</figcaption></figure>

## Cosmos 3 Primer: The Official GTC Berlin 2026 Big Picture

Before we launch the Jupyter notebooks, four slides from the official 32-page GTC Berlin (October 2026) course deck make the entire Cosmos 3 ecosystem click immediately—especially the question beginners always ask first: *"Wait, why do some pages say 16B/64B and others say 8B/32B, and can any of this run on a single GPU?"*

### 1. The Model Family & Open-Source Stack

Cosmos 3 ships as a complete open stack—models, an open-source **Data Factory**, and an open-source **Training Framework**—in three sizes: **Edge 4B**, **Nano 16B**, and **Super 64B**. Notice the subtle naming trap that trips up almost every newcomer: the **full omni-model stack** is **Edge 4B / Nano 16B / Super 64B**, whereas Notebook 1's Reasoner-only intro mentions **Nano 8B / Super 32B**. Why the factor-of-two difference? Because the Reasoner is just the **understanding/VLM tower** on its own—half of the full two-tower omni-model!

<figure class="mfig"><img src="/images/nvidia-cosmos3-course/slide-05-cosmos-stack.avif" alt="Official GTC Berlin 2026 slide titled Opening The Cosmos Stack To World Model Builders showing Edge 4B, Nano 16B, Super 64B, open-source Data Factory, and open-source Training Framework" width="1280" height="720" loading="lazy" /><figcaption>FIG 03 — Official GTC Berlin 2026 slide: the open Cosmos 3 stack—Edge 4B, Nano 16B, and Super 64B full omni-models (plus open-source Data Factory and Training Framework). Contrast with the Reasoner-only VLM tower sizes mentioned in Notebook 1 (Nano 8B / Super 32B).</figcaption></figure>

### 2. Mixture-of-Transformers (MoT) Architecture in Plain English

Under the hood, Cosmos 3 uses a **Mixture-of-Transformers (MoT)** design. Instead of forcing one neural network layer to speak text, paint video frames, and output robot joint angles simultaneously, it pairs two specialized "towers" side by side:

- **Left tower (Autoregressive Causal Self-Attention):** Think of it as the *reader and thinker*. It takes Vision + Text and generates Text one token at a time (causal attention means each token only looks backward at what came before).
- **Right tower (Diffusion Full Attention):** Think of it as the *imagination engine*. It processes Vision + Audio + Action using full bidirectional attention to denoise future video frames and motion trajectories.
- **Shared Multimodal Attention:** A bridge linking both towers through an attention mask matrix, so what the left tower *understands* directly guides what the right tower *simulates and moves*.

<figure class="mfig"><img src="/images/nvidia-cosmos3-course/slide-06-omnimodel-architecture.avif" alt="Official GTC Berlin 2026 slide showing Cosmos 3 omni-model Mixture-of-Transformers architecture with autoregressive left tower, diffusion right tower, shared multimodal attention, and attention mask matrix" width="1280" height="720" loading="lazy" /><figcaption>FIG 04 — Cosmos 3 omni-model architecture: the Autoregressive Causal Self-Attention tower (Vision + Text → Text) paired with the Diffusion Full Attention tower (Vision + Audio + Action), connected via Shared Multimodal Attention.</figcaption></figure>

### 3. The New Cosmos Framework: Train → Distill → Serve

Training a giant world model is only step one. The **New Cosmos Framework** organizes the real-world engineering lifecycle into three practical stages: **Train & adapt** (fine-tuning and post-training), **Distillation / Quantization** (shrinking and speeding up generation by **up to 25× faster**), and **Serve at scale** via standard tools you may already know (**HF Diffusers**, **vLLM**, **vLLM-Omni**, **SGLang**, and **Cosmos NIM**). Even better, it is not locked strictly to Cosmos 3—the framework also supports **Alpamayo**, **GR00T**, **Qwen**, and **Pi 0.5**.

<figure class="mfig"><img src="/images/nvidia-cosmos3-course/slide-08-cosmos-framework.avif" alt="Official GTC Berlin 2026 slide showing New Cosmos Framework 3 stages: Train and adapt, Distillation and Quantization up to 25x faster, and Serve at scale with HF Diffusers, vLLM, vLLM-Omni, SGLang, Cosmos NIM" width="1280" height="720" loading="lazy" /><figcaption>FIG 05 — The New Cosmos Framework spans three stages: train &amp; adapt, distill/quantize for up to 25× speedups, and serve at scale—supporting Cosmos 3 alongside Alpamayo, GR00T, Qwen, and Pi 0.5.</figcaption></figure>

### 4. Why Use Cosmos NIMs? (And What VRAM Do You Actually Need?)

If you are wondering whether you need a pair of H100s at home just to try Cosmos 3 Reasoner, the official deployment slide has refreshing news. **Cosmos NIM** (NVIDIA's pre-packaged, TensorRT/engine-optimized inference microservice) delivers **up to 2× faster** inference than open-source vLLM BF16—and fits comfortably on surprisingly approachable hardware: **Nano needs 31 GiB (fits a single 32GB RTX 5090)**, while **Super needs 38 GiB (fits an 80GB H100)**.

| Model Tier (Reasoner NIM) | VRAM Footprint | Target Single-GPU Hardware | Speed vs. OSS vLLM BF16 |
| :--- | :--- | :--- | :--- |
| **Nano** | `31 GiB` | Fits 32GB **RTX 5090** | Up to **2× faster** |
| **Super** | `38 GiB` | Fits 80GB **H100** | Up to **2× faster** |

<figure class="mfig"><img src="/images/nvidia-cosmos3-course/slide-11-why-cosmos-nims.avif" alt="Official GTC Berlin 2026 slide titled Why use Cosmos NIMs showing up to 2x faster vs OSS vLLM BF16, Nano 31 GiB fitting 32GB RTX 5090, and Super 38 GiB fitting 80GB H100" width="1280" height="720" loading="lazy" /><figcaption>FIG 06 — Why Cosmos NIMs exist: up to 2× faster inference than OSS vLLM BF16, with Nano at 31 GiB (fits a 32GB RTX 5090) and Super at 38 GiB (fits an 80GB H100).</figcaption></figure>

## Step 0: Paying $950, Spinning Up Azure & Opening JupyterLab

The hardest part of any GPU course is usually the 30 minutes spent fighting CUDA versions and driver mismatches. Here, clicking **Start** inside DLI's course sidebar—neatly split into **Introduction**, **World Reasoning**, **World Generation**, **Action Modeling**, and **Feedback**—immediately kicks off an Azure-hosted container launch.

<figure class="mfig"><img src="/images/nvidia-cosmos3-course/01-azure-lab-loading.avif" alt="NVIDIA DLI course interface showing sidebar modules and the Azure cloud lab LOADING banner" width="1280" height="565" loading="lazy" /><figcaption>FIG 07 — The waiting room: DLI's left sidebar maps out the five sections (Introduction, World Reasoning, World Generation, Action Modeling, Feedback) while Azure provisions the GPU lab instance.</figcaption></figure>

Once the loading bar clears, you land in a clean JupyterLab workspace with everything already wired up:

- `01_world_reasoning.ipynb` — understanding videos, chain-of-thought planning, physical common sense, and 2D bounding-box detection.
- `02_world_generation.ipynb` — creating future videos from text, a single image, or structural edge maps.
- `03_action_generation.ipynb` — inferring and predicting real driving actions and 3D trajectories.
- `nim_client.py` — a lightweight helper script talking to **NVIDIA NIM** (so you call clean functions instead of wrestling with raw model loading code).

As noted earlier, the welcome notes call out the Reasoner-only VLM tower sizes (**Nano 8B** single-GPU vs. **Super 32B**), which correspond to the understanding side of the **Nano 16B / Super 64B** full omni-model stack.

<figure class="mfig"><img src="/images/nvidia-cosmos3-course/02-jupyter-welcome.avif" alt="JupyterLab workspace showing the three course notebooks, nim_client.py, and notes comparing Nano 8B single-GPU vs Super 32B" width="1280" height="632" loading="lazy" /><figcaption>FIG 08 — Inside the live JupyterLab environment: three sequential notebooks (<code>01_world_reasoning.ipynb</code>, <code>02_world_generation.ipynb</code>, <code>03_action_generation.ipynb</code>), the <code>nim_client.py</code> client wrapper, and notes introducing Nano (8B) single-GPU vs. Super (32B).</figcaption></figure>

## Notebook 1: World Reasoning — Teaching AI to Watch, Think & Spot Objects

Notebook 1 feels like handing a very observant co-pilot a pair of glasses and asking, *"What is actually happening in this clip—and what happens next?"* It uses a **VLM (Vision-Language Model)**, which is simply an AI that reads video frames and text together and replies in natural language (or structured JSON).

### Reasoner Prompting Cheat Sheet (Direct vs. Reasoning)

Before firing off prompts, the official GTC Berlin slide gives a goldmine of practical tuning defaults—including the exact sampling difference between quick **Direct Answer** mode and step-by-step **With Reasoning** (`<think>...</think>`) mode, plus two rules you will see immediately in our screenshots: **4 FPS sampling** and **normalized `0–1000` 2D bounding-box coordinates**:

| Sampling Setting | Direct Answer | With Reasoning (`<think>`) |
| :--- | :--- | :--- |
| `temperature` | `0.7` | `0.6` |
| `top_p` | `0.8` | `0.95` |
| `presence_penalty` | `1.5` | `0.0` |
| `top_k` | `20` | `20` |
| `repetition_penalty` | `1.0` | `1.0` |

<figure class="mfig"><img src="/images/nvidia-cosmos3-course/slide-15-reasoner-prompting-guide.avif" alt="Official GTC Berlin 2026 slide titled Cosmos 3 Reasoner Prompting Guide showing Direct vs Reasoning sampling settings, 4 FPS sampling, and normalized 0-1000 2D bbox coordinates" width="1280" height="720" loading="lazy" /><figcaption>FIG 09 — Official Cosmos 3 Reasoner prompting guide: tuned sampling parameters for direct answers vs. chain-of-thought reasoning, 4 FPS video sampling, and normalized 0–1000 2D bounding-box coordinates.</figcaption></figure>

### 1a. Describing a Video at 4 FPS

The very first experiment feeds a **6-second video** of dual robotic arms packing a box into `run_inference("Describe the video in detail.", videos=[input_media], fps=4, max_tokens=4096)`. Sampling at `fps=4` means the model grabs 4 snapshots per second—24 frames total—which is plenty to catch fast gripper movements without choking the context window.

<figure class="mfig"><img src="/images/nvidia-cosmos3-course/03-video-description.avif" alt="Notebook 1 showing run_inference call describing a 6-second dual-arm robot box-packing video at 4 fps" width="1280" height="739" loading="lazy" /><figcaption>FIG 10 — First API call in Notebook 1: passing a 6-second dual-arm box-packing video at <code>fps=4</code> with <code>max_tokens=4096</code> into <code>run_inference()</code> to generate a detailed scene description.</figcaption></figure>

### 1b. Chain-of-Thought Reasoning (`<think>...</think>`)

Next comes next-action reasoning. Instead of blurting out a guess, Cosmos 3 writes out its internal scratchpad inside `<think>...</think>` tags before giving a final answer—tracking which arm is moving where, specifically analyzing **Robot Arm 2 moving the white box into the cardboard box**. Watching a model verbally double-check spatial relationships makes debugging physical AI feel surprisingly human.

<figure class="mfig"><img src="/images/nvidia-cosmos3-course/04-next-action-reasoning.avif" alt="Notebook 1 output displaying think tags reasoning about Robot Arm 2 moving a white box into a cardboard box" width="1192" height="760" loading="lazy" /><figcaption>FIG 11 — Transparent physical reasoning: the model wraps its step-by-step deduction inside <code>&lt;think&gt;...&lt;/think&gt;</code> tags while analyzing Robot Arm 2 placing the white box into the cardboard box.</figcaption></figure>

### 1c. Robot Planning & Physical Common Sense

Then the notebook turns the model into a mini task planner. In section **2b. Robot planning**, you ask it how to put a flower into a red bottle, and it breaks the goal down into a clean **4-step subtask plan**. Immediately after, a **physical common sense** check asks: *"Can the countertop support the weight of the toaster?"* Instead of shrugging, it reasons about real-world materials—comparing quartz, laminate, and Corian surfaces against a typical toaster's weight of **2–5 lbs (1–2.3 kg)**—and explains why the answer is yes.

<figure class="mfig"><img src="/images/nvidia-cosmos3-course/05-robot-planning.avif" alt="Notebook 1 section 2b Robot planning generating a 4-step subtask plan to put a flower into a red bottle" width="1262" height="710" loading="lazy" /><figcaption>FIG 12 — Section <code>2b. Robot planning</code>: decomposing a high-level instruction ("put flower into red bottle") into a structured 4-step subtask plan a robot controller can execute.</figcaption></figure>

<figure class="mfig"><img src="/images/nvidia-cosmos3-course/06-physical-commonsense.avif" alt="Notebook 1 physical common sense query asking whether a countertop can support a toaster weighing 2 to 5 pounds" width="1280" height="838" loading="lazy" /><figcaption>FIG 13 — Physical common sense in action: reasoning about quartz, laminate, and Corian countertop durability versus a typical 2–5 lb (1–2.3 kg) toaster.</figcaption></figure>

### 1d. Object Detection & Multi-Object JSON Grounding

Language is nice, but robots need coordinates. The last part of Notebook 1 asks for `"cameras"` and gets back structured JSON `bbox_2d` (2D bounding box) arrays in the normalized `0–1000` coordinate space—`[857, 340, 932, 470]` and `[30, 301, 161, 437]`—which the notebook immediately draws as crisp red rectangles over the image. Then it scales up to **4-subject grounded detection**, returning separate per-subject JSON captions for two robot hands, a red object, and a person in the same frame.

<figure class="mfig"><img src="/images/nvidia-cosmos3-course/07-object-detection-bbox.avif" alt="Red bounding boxes drawn on an image from JSON bbox_2d coordinates detecting cameras" width="752" height="857" loading="lazy" /><figcaption>FIG 14 — Grounded object detection: JSON <code>bbox_2d</code> coordinates <code>[857, 340, 932, 470]</code> and <code>[30, 301, 161, 437]</code> (normalized 0–1000) locating <code>"cameras"</code>, rendered directly as red bounding boxes.</figcaption></figure>

<figure class="mfig"><img src="/images/nvidia-cosmos3-course/08-multi-object-caption.avif" alt="Notebook 1 displaying 4-subject grounded detection and per-subject JSON captions for two robot hands, a red object, and a person" width="1155" height="782" loading="lazy" /><figcaption>FIG 15 — Multi-object grounding: identifying and captioning four distinct subjects—two robot hands, a red object, and a person—each as its own structured JSON entry.</figcaption></figure>

## Quick Detour: Checking the Horsepower Under the Hood (`nvtop`)

Before kicking off heavy video generation in Notebook 2, I opened a terminal and ran `nvtop`—basically Task Manager for NVIDIA GPUs—just to see what $950 was actually renting me. The readout made me grin: **2× NVIDIA H100 NVL** GPUs, each packing **93.584 GiB VRAM**, **400W TDP**, connected over **PCIe Gen 5 x16**. And they were not sitting idle: **GPU 0** was holding **86.28 GiB (91% VRAM)**, while **GPU 1** sat at **42.86 GiB VRAM**, pinned at **100% compute**, drawing **397W**, and running a toasty **81°C**.

<figure class="mfig"><img src="/images/nvidia-cosmos3-course/09-two-h100-nvl-nvtop.avif" alt="nvtop terminal screenshot showing 2 NVIDIA H100 NVL GPUs with 93.584 GiB VRAM each, GPU 0 at 91% VRAM and GPU 1 at 100% compute and 397W" width="1280" height="618" loading="lazy" /><figcaption>FIG 16 — Live <code>nvtop</code> snapshot inside the lab: 2× NVIDIA H100 NVL (93.584 GiB VRAM each, 400W TDP, PCIe Gen 5 x16). GPU 0 is at 86.28 GiB (91% VRAM); GPU 1 is at 42.86 GiB, 100% compute, 397W, and 81°C.</figcaption></figure>

## Notebook 2: World Generation — Simulating Futures You Don't Want to Test IRL

If Notebook 1 teaches AI to *read* the physical world, Notebook 2 teaches it to *imagine* new ones. Why does that matter? Because you cannot ethically send a self-driving car into a hundred cliff landslides or break twenty kitchen robots just to collect training data. Instead, you generate realistic synthetic videos with a world model.

### 2a. Text-to-Video (T2V): A Robot Wiping a Plate

First up is pure **Text-to-Video**: type a prompt, call `run_video(t2v_request, "t2v_robot_kitchen.mp4")`, and out comes a **1280×720, 16:9, 7-second, 24 fps** clip of a robot wiping a plate in a kitchen.

<figure class="mfig"><img src="/images/nvidia-cosmos3-course/10-t2v-robot-kitchen.avif" alt="Notebook 2 text-to-video generation output t2v_robot_kitchen.mp4 at 1280x720 24fps showing a robot wiping a plate" width="1227" height="847" loading="lazy" /><figcaption>FIG 17 — Text-to-Video (T2V): <code>run_video(t2v_request, "t2v_robot_kitchen.mp4")</code> producing a 1280×720, 16:9, 7-second, 24 fps video of a robot wiping a plate.</figcaption></figure>

### 2b. Image-to-Video (I2V): Coastal Cliff Landslide Simulation

Next is **Image-to-Video (I2V)**—hand the model a single starting frame and tell it how the scene should evolve. Here, `run_video(i2v_request, "i2v_car_driving.mp4")` takes a calm coastal road scene and turns it into a **7-second cliff landslide simulation**. That is the textbook "long-tail edge case" autonomous driving teams obsess over: rare, dangerous, and trivial to simulate once you have a physics-aware video generator.

<figure class="mfig"><img src="/images/nvidia-cosmos3-course/11-i2v-cliff-landslide.avif" alt="Notebook 2 image-to-video simulation i2v_car_driving.mp4 generating a 7-second coastal road cliff landslide" width="1077" height="860" loading="lazy" /><figcaption>FIG 18 — Image-to-Video (I2V): <code>run_video(i2v_request, "i2v_car_driving.mp4")</code> turning a still coastal highway frame into a 7-second cliff landslide simulation.</figcaption></figure>

### 2c. World Augmentation & Canny Edge-to-Video Transfer

The coolest trick in Notebook 2 is structural control—using stripped-down visual "blueprints" to close the **Sim2Real gap** (the mismatch between sterile simulator graphics and messy real-world camera footage). The official **Cosmos 3 World Augmentation** pipeline supports **4 control modalities**:

- **GroundingDINO + SAM2 → `seg`** (semantic segmentation masks)
- **DepthAnything v2 → `depth`** (3D depth maps)
- **Blur → `vis`** (appearance/blur-guided visual structure)
- **Canny Edge → `edge`** (crisp black-and-white wireframe outlines)

<figure class="mfig"><img src="/images/nvidia-cosmos3-course/slide-23-world-augmentation-pipeline.avif" alt="Official GTC Berlin 2026 slide titled Cosmos 3 World Augmentation showing 4 control modalities: GroundingDINO+SAM2 seg, DepthAnything v2 depth, Blur vis, and Canny Edge edge closing the Sim2Real gap" width="1280" height="720" loading="lazy" /><figcaption>FIG 19 — Official Cosmos 3 World Augmentation pipeline: four control modalities (<code>seg</code>, <code>depth</code>, <code>vis</code>, and <code>edge</code>) that turn synthetic or stripped-down inputs into photorealistic scenes to close the Sim2Real gap.</figcaption></figure>

In our lab run, we feed a **4-second Canny edge-line video** into `run_video(transfer_request, "transfer_edge.mp4", timeout=3600)` and Cosmos 3 paints a photorealistic studio walking video directly inside those moving outlines. Think of it as an AI rotoscope: you control the exact geometry and choreography, while the model supplies lighting, texture, and realism.

<figure class="mfig"><img src="/images/nvidia-cosmos3-course/12-edge-to-video-transfer.avif" alt="Notebook 2 Canny edge-line video converted into a photorealistic studio walking video transfer_edge.mp4" width="950" height="897" loading="lazy" /><figcaption>FIG 20 — Structural video transfer: feeding a 4-second Canny edge-line skeleton into <code>run_video(transfer_request, "transfer_edge.mp4", timeout=3600)</code> to synthesize a photorealistic studio walking clip.</figcaption></figure>

### 2d. How to Make Video Generation Up to 25× Faster (Step Distillation)

If that `timeout=3600` made you wonder how anyone uses diffusion models in production pipelines, the GTC Berlin deck has the answer: **step distillation**. By compressing a standard **50-step** denoising loop down to just **4 steps**, NVIDIA reports **up to 25× speed gains**—shipping ready-to-use checkpoints like `Cosmos 3 Super-Text2Image-4Step` and `Super-Image2Video-4Step`.

<figure class="mfig"><img src="/images/nvidia-cosmos3-course/slide-24-step-distillation-25x.avif" alt="Official GTC Berlin 2026 slide on Step Distillation compressing 50 steps down to 4 steps for up to 25x speed gains with Cosmos 3 Super-Text2Image-4Step and Super-Image2Video-4Step" width="1280" height="720" loading="lazy" /><figcaption>FIG 21 — Step distillation in practice: cutting inference from 50 steps down to 4 steps yields up to 25× faster generation with <code>Cosmos 3 Super-Text2Image-4Step</code> and <code>Super-Image2Video-4Step</code>.</figcaption></figure>

## Notebook 3: Action Modeling — Turning Pixels into Real 3D Trajectories

Notebook 3 is where everything clicks for robotics and autonomous driving. Watching pretty videos is fun, but a car cannot steer using adjectives—it needs numbers.

### Why Is the Autonomous Driving Action Shape `[60, 9]`?

Before running our first action call, one slide from the GTC Berlin deck clears up a huge mystery. Cosmos 3 uses a **Unified Action Representation** across completely different physical bodies—**Camera Motion**, **Autonomous Vehicles (AV)**, **Single-Arm**, **Dual-Arm**, **Humanoid**, and **Egocentric** setups—built from four standardized building blocks:

- **9D Ego Pose** (how the whole vehicle or camera base moves and rotates)
- **9D Effector Pose** (where a robot arm's end-effector/wrist goes)
- **15D Grasp State** (multi-finger hand articulation)
- **1D Grasp State** (simple open/close gripper value)

An autonomous car does not have robot fingers or grippers—it only needs the **9D Ego Pose** slice! That is why every 6-second rollout at 10 FPS produces an action tensor shaped **`[60, 9]`**.

<figure class="mfig"><img src="/images/nvidia-cosmos3-course/slide-27-unified-action-representation.avif" alt="Official GTC Berlin 2026 slide titled Unified Action Representation Across Embodiments showing 9D Ego Pose, 9D Effector Pose, 15D Grasp State, and 1D Grasp State across Camera Motion, AV, Single-Arm, Dual-Arm, Humanoid, and Egocentric" width="1280" height="720" loading="lazy" /><figcaption>FIG 22 — Unified action representation across embodiments: AV driving relies on the 9D Ego Pose slice (hence shape <code>[60, 9]</code> for 60 steps), while manipulators and humanoids layer on 9D Effector Pose plus 1D/15D Grasp State.</figcaption></figure>

### 3a. Inverse Dynamics: Guessing the Actions Behind a Video

First, the notebook runs **inverse dynamics**. In plain English: if *forward dynamics* asks "Given my steering input, what will the video look like next?", *inverse dynamics* flips the question: **"Given this video, what steering/motion actions must have happened to produce it?"** Calling `run_action(inverse_request, "av_inverse_0")` outputs an action tensor of shape **`[60, 9]`** (`domain: 1`)—60 time steps, 9D ego-pose values per step—and saves it cleanly to `av_inverse_0.json`.

<figure class="mfig"><img src="/images/nvidia-cosmos3-course/13-inverse-dynamics-action.avif" alt="Notebook 3 run_action inverse dynamics call outputting shape [60, 9] with domain 1 saved to av_inverse_0.json" width="1052" height="881" loading="lazy" /><figcaption>FIG 23 — Inverse dynamics: <code>run_action(inverse_request, "av_inverse_0")</code> infers 60 frames of 9-dimensional actions (shape <code>[60, 9]</code>, <code>domain: 1</code>) and exports them to <code>av_inverse_0.json</code>.</figcaption></figure>

To make those numbers readable to human eyes, `visualize_pose(inverse_poses, ...)` converts the `(60, 9)` actions into **`(61, 4, 4)` camera pose matrices** (standard 3D math snapshots tracking position + orientation at each frame) and renders both a 3D path and a bird's-eye view—revealing a smooth **~6.7 m forward curve**.

<figure class="mfig"><img src="/images/nvidia-cosmos3-course/14-inverse-trajectory-plot.avif" alt="3D and bird's-eye view trajectory plot converted from (60, 9) actions to (61, 4, 4) camera pose matrices showing an approximately 6.7 meter forward curve" width="1280" height="572" loading="lazy" /><figcaption>FIG 24 — Visualizing the math: <code>visualize_pose(inverse_poses, ...)</code> maps <code>(60, 9)</code> actions into <code>(61, 4, 4)</code> camera pose matrices, plotting an ~6.7 m forward curve in 3D and top-down views.</figcaption></figure>

### 3b. Language-Conditioned Driving Policy: "Turn Right"

The grand finale pairs natural language with motion generation—a **language-conditioned policy** (telling the model *what* maneuver you want and letting it jointly predict the future video *and* the exact trajectory). Here is the exact parameter config that drove `av_policy_right.mp4`:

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

And when you plot those 61 resulting frames in 3D and top-down view, the trajectory sweeps cleanly across **~28 m in X and ~8 m in Z**—an unmistakable, smooth right-turn arc generated purely from a prompt and visual context.

<figure class="mfig"><img src="/images/nvidia-cosmos3-course/16-policy-trajectory-plot.avif" alt="3D and top-down trajectory plot of the 61-frame right-turn arc spanning approximately 28m in X and 8m in Z" width="1280" height="557" loading="lazy" /><figcaption>FIG 26 — Checking the rollout geometry: the 61-frame right-turn arc sweeps roughly 28 m along X and 8 m along Z in both 3D perspective and bird's-eye plots.</figcaption></figure>

## Finish Line: Is the $950 Worth It?

At **21:07**, the dashboard flipped to **100% Completed** (against the official `02:00` self-paced estimate).

<figure class="mfig"><img src="/images/nvidia-cosmos3-course/17-course-completed.avif" alt="NVIDIA DLI Certificates and Completed Courses page showing Self-paced, 100% Completed, 02:00" width="592" height="472" loading="lazy" /><figcaption>FIG 27 — Mission accomplished: NVIDIA DLI Certificates and Completed Courses confirming 100% completion (Self-paced · 02:00 est.).</figcaption></figure>

So, should *you* drop $950 on it?

- **YES, if** you are a software engineer, robotics builder, or ML practitioner who wants the fastest, zero-setup hands-on tour of **reasoning + generation + action modeling** on real **2× H100 NVL** hardware—and you learn best by actually running working notebooks and tweaking prompts.
- **Maybe WAIT, if** you already run your own 32GB RTX 5090 / multi-GPU rig and are comfortable digging straight into open-source repositories, technical reports, and Hugging Face checkpoints. Every core piece—weights, diffusers pipelines, NIM docs, and synthetic Physical AI datasets—is linked right below so you can explore at your own pace.

Either way, the biggest surprise of my evening wasn't the GPU bill or the 81°C H100 fans humming in an Azure data center. It was how quickly the intimidating buzzword soup of *Physical AI* collapsed into three clean, hackable API calls: **ask**, **simulate**, and **act**.

## All 15 Official Cosmos 3 Links & Datasets

Here is the complete curated link pack from the Cosmos 3 ecosystem—covering research, code, APIs, model cards, and five synthetic Physical AI datasets:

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
