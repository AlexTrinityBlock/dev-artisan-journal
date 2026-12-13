---
title: "Nano Banana 3 & Its Open-Source Ecosystem: From Native RGBA Layers to Zero-SDK Live2D"
description: "A complete guide to Google DeepMind's Nano Banana 3 (Dec 8, 2026), its benchmarks and API pricing, and standout GitHub apps like Misakago/langcore-live2d-studio, banana3-25d-parallax, and playbanana3."
pubDate: 2026-12-10T23:44:42+01:00
category: "AI Systems"
tags: ["nano-banana-3", "gemini", "live2d", "webgl2", "image-generation", "open-source"]
keywords: ["Nano Banana 3", "Google DeepMind", "Multimodal AI", "Native RGBA Layers", "Live2D", "WebGL2", "2.5D Parallax", "Image Generation", "AI Engineer", "Creative AI Engineering"]
featured: false
author: "Alex Trinity"
readTime: "12 min read"
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover for Nano Banana 3 and its open-source GitHub ecosystem"
---

# Nano Banana 3 & Its Open-Source Ecosystem: From Native RGBA Layers to Zero-SDK Live2D

For the past three years, generative image models shared an architectural blind spot: they produced flat RGB bitmaps. Turning a generated character, product shot, or UI illustration into a production asset meant running brittle post-processing pipelines—background matting, depth estimators, vector tracers, and manual PSD slicing—just to recover structure the diffusion or autoregressive pass had already reasoned about internally. On **December 8, 2026**, Google DeepMind released **Nano Banana 3** (`gemini-nano-banana-3`), shifting image generation from flat raster synthesis to structured, programmable visual primitives: native RGBA alpha channels, 3–6 layer scene decomposition, editable layered SVGs, promptable dense perception (segmentation, metric depth, and 3D surface normals), and 8K master output. Within days, an open-source ecosystem on GitHub wired those primitives directly into zero-SDK WebGL2 Live2D rigs, 60fps 2.5D parallax reels, 3D physics sandboxes, non-destructive `.psd` editors, and MCP automation pipelines.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://deepmind.google/models/nano-banana/nano-banana-3/" target="_blank" rel="noopener noreferrer">Google DeepMind: Nano Banana 3</a> · <a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/nano-banana-3/" target="_blank" rel="noopener noreferrer">Google Blog: Nano Banana 3 Launch Announcement</a> · <a href="https://ai.google.dev/gemini-api/docs/image-generation" target="_blank" rel="noopener noreferrer">Gemini API Image Generation Docs</a> · <a href="https://ai.google.dev/gemini-api/docs/pricing" target="_blank" rel="noopener noreferrer">Gemini API Pricing Docs</a> · <a href="https://github.com/Misakago/langcore-live2d-studio" target="_blank" rel="noopener noreferrer">Misakago/langcore-live2d-studio (GitHub)</a></p>

<figure class="mfig-frame"><img src="/images/nano-banana-3/official-blog-header.avif" alt="Google DeepMind Nano Banana 3 official launch header" width="1200" height="675" loading="eager" /><figcaption>FIG 01 // Google DeepMind's Nano Banana 3 launch visual (December 8, 2026), introducing native RGBA transparency, layer decomposition, and dense spatial perception under the gemini-nano-banana-3 model ID.</figcaption></figure>

---

## 1. Architecture & Core Primitives of Nano Banana 3

Available immediately across the Gemini API (`generateContent` and `Interactions API`), Google AI Studio, and Vertex AI under the model ID `gemini-nano-banana-3`, the release treats an image less like a single flattened photograph and more like a structured scene graph serialized into standard web and design formats.

<figure class="mfig-frame"><img src="/images/nano-banana-3/fig01-ecosystem-pipeline.svg" alt="Three-stage pipeline from inputs to Nano Banana 3 primitives and five open-source GitHub repositories" width="960" height="480" loading="lazy" /><figcaption>FIG 02 // End-to-end architecture: prompts, character sheets, and up to 14 brand references flow through Nano Banana 3's native primitives into five open-source GitHub applications.</figcaption></figure>

Rather than bolting on separate vision models after generation, Nano Banana 3 exposes seven core capabilities directly through API parameters and structured prompting:

1. **Tap-to-Isolate & Mask-Based Editing (`reference_type: "mask"`):** Users or frontend canvases can pass explicit binary or soft masks alongside natural-language instructions to isolate, replace, or restyle specific regions without disturbing surrounding lighting, grain, or geometry.
2. **Native RGBA Alpha (`background: "auto" | "opaque" | "transparent"`):** Instead of generating a solid white or checkerboard background and hoping a matting model cleans up hair strands or semi-transparent glass, setting `background: "transparent"` outputs true 4-channel RGBA PNG/WebP assets with clean anti-aliased edges.
3. **3–6 Layer Decomposition & Editable Layered SVG (`svg_layering`):** Complex scenes can be decomposed into 3 to 6 semantically separated foreground, midground, and background RGBA layers. For UI icons, logos, and editorial illustrations, `svg_layering` outputs clean, grouped, editable vector paths rather than a single flattened trace.
4. **Promptable Dense Perception:** Beyond synthesis, the model emits aligned spatial maps—**2D instance segmentation**, **monocular metric depth**, and **camera-space 3D surface normals**—giving downstream 3D engines and relighting shaders pixel-accurate geometry from a single pass.
5. **Precision Hex Color, Typography & Localization:** Prompts can lock exact brand palettes via hex codes and specify font styling, while multilingual text rendering handles crisp in-image copy and localization across scripts.
6. **Up to 14 Reference Images for Consistency:** Workflows can condition generation on up to 14 reference assets simultaneously—preserving character turnarounds, outfits, props, and brand guidelines across multi-shot storyboards.
7. **Resolution Scaling, Extreme Aspect Ratios & Grounding:** Native generation runs at **1K** and **2K**, with built-in upscaling to **4K** and **8K** (`8192×8192`). Aspect ratios span standard frames down to extreme banners (`1:4`, `4:1`, `1:8`, `8:1`). Additional controls include **Google Web/Image Search grounding**, configurable **Thinking levels** (`minimal`, `medium`, `high`), and dual provenance watermarking via **SynthID** and **C2PA** metadata.

<figure class="mfig-frame"><img src="/images/nano-banana-3/official-interactive-editing.avif" alt="Nano Banana 3 interactive mask editing and Tap-to-Isolate demonstration" width="1200" height="438" loading="lazy" /><figcaption>FIG 03 // Tap-to-Isolate and mask-based editing (reference_type: "mask") isolating foreground subjects for localized edits while preserving scene lighting. Source: Google DeepMind.</figcaption></figure>

<figure class="mfig-frame"><img src="/images/nano-banana-3/official-transparent-stickers.avif" alt="Nano Banana 3 native RGBA transparent sticker and asset generation" width="1200" height="494" loading="lazy" /><figcaption>FIG 04 // Native RGBA alpha generation (background: "transparent") producing clean die-cut stickers and semi-transparent assets without post-hoc matting. Source: Google DeepMind.</figcaption></figure>

<figure class="mfig-frame"><img src="/images/nano-banana-3/official-character-consistency.avif" alt="Nano Banana 3 multi-reference character consistency across poses and scenes" width="1200" height="675" loading="lazy" /><figcaption>FIG 05 // Multi-reference conditioning (supporting up to 14 reference images) maintaining facial identity, proportions, and costume details across camera angles. Source: Google DeepMind.</figcaption></figure>

<figure class="mfig-frame"><img src="/images/nano-banana-3/official-brand-hex.avif" alt="Nano Banana 3 exact hex color palette and brand typography control" width="1200" height="675" loading="lazy" /><figcaption>FIG 06 // Deterministic hex color matching and typographic layout control for brand-compliant marketing and packaging assets. Source: Google DeepMind.</figcaption></figure>

---

## 2. Benchmarks & Gemini API Pricing

In Google DeepMind's evaluation suite, **Nano Banana 3 (Thinking)** posts its largest gains in structural and multi-step editing tasks where spatial reasoning matters most. On the **Image Editing Elo** benchmark, Nano Banana 3 (Thinking) leads across four of five categories—most notably **Layer Decomposition (1109 Elo)**, **Mask/Ink-Based Editing (1072 Elo)**, **Character Consistency (1053 Elo)**, and **Product Consistency (1053 Elo)**—while **Nano Banana 2.1 (Thinking)** edges ahead on pure Stylization (1098 vs. 1040 Elo).

<figure class="mfig-frame"><img src="/images/nano-banana-3/official-bench-edit-elo.avif" alt="Image Editing Elo benchmark comparing Nano Banana 3 Thinking, Nano Banana 2.1 Thinking, and GPT-Image-2.5 Sunburst" width="1200" height="833" loading="lazy" /><figcaption>FIG 07 // Image Editing Elo results across Character Consistency, Mask/Ink-Based Editing, Layer Decomposition, Product Consistency, and Stylization. Source: Google DeepMind.</figcaption></figure>

On the **Precise Edit** benchmark—which measures strict adherence to localized spatial and semantic constraints without unintended drift—**Nano Banana 3 (Thinking)** scores **0.824**, ahead of **GPT-Image-2.5 Sunburst** (**0.794**) and **Nano Banana 2.1 (Thinking)** (**0.701**).

<figure class="mfig-frame"><img src="/images/nano-banana-3/official-bench-precise-edit.avif" alt="Precise Edit benchmark score comparing Nano Banana 3 Thinking at 0.824 against GPT-Image-2.5 Sunburst and Nano Banana 2.1 Thinking" width="1200" height="818" loading="lazy" /><figcaption>FIG 08 // Precise Edit score: Nano Banana 3 (Thinking) reaches 0.824 versus 0.794 for GPT-Image-2.5 Sunburst and 0.701 for Nano Banana 2.1 (Thinking). Source: Google DeepMind.</figcaption></figure>

From an engineering budget standpoint, Gemini API pricing scales with output resolution, with a 50% discount for asynchronous Batch API workloads at 1K:

| Resolution / Tier | Standard API Price (per image) | Batch API / Notes |
| --- | --- | --- |
| **1K (Native)** | `$0.0336` | `$0.0168` via Batch API (50% off) |
| **2K (Native)** | `$0.0504` | Higher native detail before upscaling |
| **4K (Upscaled)** | `$0.113` | Production print & high-DPI web masters |
| **8K (`8192×8192`)** | `$0.3402` | Ultra-high-resolution master output |

---

## 3. Deep Dive: `Misakago/langcore-live2d-studio` (Zero-SDK 47-Layer Live2D)

Among the first wave of open-source repositories built around Nano Banana 3, **[`Misakago/langcore-live2d-studio`](https://github.com/Misakago/langcore-live2d-studio)** (1,581 GitHub stars; **AGPL-3.0** for code and **CC BY-NC-ND 4.0** for bundled sample assets) demonstrates why native RGBA output changes downstream graphics pipelines. Traditionally, building a Live2D VTuber model requires manually painting dozens of separated body parts in Photoshop, exporting a PSD, and rigging deformers inside proprietary Cubism SDK tooling.

<figure class="mfig-frame"><img src="/images/nano-banana-3/github-langcore-studio-desktop.avif" alt="Misakago langcore-live2d-studio desktop rigging and preview interface" width="1200" height="750" loading="lazy" /><figcaption>FIG 09 // Misakago/langcore-live2d-studio desktop studio running a 47-layer character rig in a zero-SDK WebGL2 viewport. Source: Misakago/langcore-live2d-studio.</figcaption></figure>

`langcore-live2d-studio` replaces that workflow with an automated **6-phase `nb3-live2d-studio` Agent Skill** and a custom browser/desktop runtime:

1. **47 Pixel-Aligned RGBA Layers from One Sheet:** Starting from a single `864×1152` character sheet, the 6-phase `nb3-live2d-studio` skill orchestrates Nano Banana 3 to decompose the character into **47 pixel-aligned RGBA layers** (hair strands, bangs, iris, sclera, upper/lower eyelids, mouth interior, torso, limbs, and accessories). Every generated layer is validated programmatically for `hasNativeAlpha`, `!detectFakeCheckerboard`, and `alphaBounds` alignment within **1–2 px** of the master reference.
2. **Rig Compilation via `scripts/process_rig.mjs`:** A Node/Bun asset processor built on `pngjs` inspects alpha bounding boxes, computes anchor pivots, packs texture atlases, and emits a declarative `rig.json` manifest—with zero proprietary `.moc3` binary dependencies.
3. **Zero-SDK WebGL2 Rendering Engine:** Instead of loading the proprietary Live2D Cubism SDK, the studio renders directly on **WebGL2** using **4×4 Cubic Bézier Free-Form Deformation (FFD)** meshes for facial expressions and head turns, **WebGL2 stencil masking** for clean eye-iris clipping inside eyelids, and a **`16×36` torso/neck Forward Kinematics (FK)** grid.
4. **10 Coupled Physics3 Pendulums & Local Privacy Face Tracking:** Hair, ribbons, and clothing react to head velocity through **10 Physics3-style coupled spring pendulums**. Real-time tracking runs **100% locally** in the browser or desktop app via **MediaPipe ARKit 52** blendshapes smoothed with a **One-Euro filter**—no webcam frames ever leave the machine.
5. **Electron 35 Desktop Pet Mode:** Beyond the browser studio, an **Electron 35** wrapper strips away the editor chrome and pins the WebGL2 character as a transparent, click-through desktop pet overlay.

<figure class="mfig-frame"><img src="/images/nano-banana-3/github-langcore-desktop-pet.avif" alt="Misakago langcore-live2d-studio running in Electron 35 transparent desktop pet mode" width="1024" height="639" loading="lazy" /><figcaption>FIG 10 // Electron 35 transparent desktop pet mode driven by local MediaPipe ARKit 52 face tracking and One-Euro smoothing. Source: Misakago/langcore-live2d-studio.</figcaption></figure>

---

## 4. Five More Standout Open-Source Nano Banana 3 Apps

The same model primitives—RGBA layers, depth/normals, 14-image conditioning, and layered SVG—have already spawned specialized tools across motion design, 3D prototyping, CLI automation, and PSD editing:

<figure class="mfig-frame"><img src="/images/nano-banana-3/github-banana3-25d-layers.avif" alt="banana3-25d-parallax multi-layer RGBA decomposition for 60fps 2.5D parallax reels" width="1200" height="381" loading="lazy" /><figcaption>FIG 11 // maobao-ai/banana3-25d-parallax splitting a single Nano Banana 3 scene into 3–6 clean RGBA depth planes for 60fps camera parallax. Source: maobao-ai/banana3-25d-parallax.</figcaption></figure>

| Repository | Stars | Core Nano Banana 3 Primitive Used | What It Builds |
| --- | --- | --- | --- |
| [`ffroliva/gflow-cli`](https://github.com/ffroliva/gflow-cli) | 1,994 | `nano3` + up to 14 reference images | MCP server and CLI for Google Flow batch pipelines, automating multi-reference asset generation from agent workflows. |
| [`Misakago/langcore-live2d-studio`](https://github.com/Misakago/langcore-live2d-studio) | 1,581 | Native RGBA + 6-phase `nb3-live2d-studio` Skill | 47-layer zero-SDK WebGL2 Live2D rigging, 10 Physics3 pendulums, local MediaPipe ARKit 52 tracking, and Electron 35 desktop pet. |
| [`bunnymarcus/nano-banana-3-api`](https://github.com/bunnymarcus/nano-banana-3-api) | 803 | `gemini-nano-banana-3` API surface | Lightweight SDK wrapper and side-by-side model comparison harness for benchmarking Thinking levels, resolutions, and latency. |
| [`maobao-ai/banana3-25d-parallax`](https://github.com/maobao-ai/banana3-25d-parallax) | 499 | 3–6 layer RGBA decomposition | Interactive 60fps 2.5D parallax reel generator that maps separated foreground, midground, and background planes to pointer/scroll depth. |
| [`xikhar/playbanana3`](https://github.com/xikhar/playbanana3) | 321 | Metric depth, 3D normals, 2D segmentation | Interactive 3D physics sandbox that turns promptable dense perception maps into collidable meshes with `.glb` export. |
| [`scumble-app/scumble`](https://github.com/scumble-app/scumble) | 196 | Native RGBA + mask editing + layer separation | Non-destructive layered AI image editor with mask brushes and native `.psd` export for traditional design handoff. |

---

## 5. Practical Takeaways for Builders

Nano Banana 3's biggest shift is not just higher Elo scores on static benchmarks—it is **eliminating the impedance mismatch between generative models and deterministic rendering engines**. If you are building creative tooling, game pipelines, or agentic design workflows on `gemini-nano-banana-3`:

- **Use `background: "transparent"` and 3–6 layer decomposition** instead of chaining external background-removal models; validate alpha bounds programmatically as `langcore-live2d-studio` does (`hasNativeAlpha`, `!detectFakeCheckerboard`).
- **Pair `1K` (`$0.0336`, or `$0.0168` batch) for iterative mask/reference exploration** and reserve `4K` (`$0.113`) or `8K` (`$0.3402`) for final approved masters.
- **Exploit dense perception outputs** (depth, surface normals, instance segmentation) when your target runtime is WebGL2, Three.js, or a `.glb` exporter—you get 3D geometry and relighting cues directly from the generation pass.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES &amp; REPOSITORIES</span> <a href="https://deepmind.google/models/nano-banana/nano-banana-3/" target="_blank" rel="noopener noreferrer">Google DeepMind: Nano Banana 3</a> · <a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/nano-banana-3/" target="_blank" rel="noopener noreferrer">Google Blog: Nano Banana 3 Launch Announcement</a> · <a href="https://ai.google.dev/gemini-api/docs/image-generation" target="_blank" rel="noopener noreferrer">Gemini API Image Generation Docs</a> · <a href="https://ai.google.dev/gemini-api/docs/pricing" target="_blank" rel="noopener noreferrer">Gemini API Pricing Docs</a> · <a href="https://github.com/Misakago/langcore-live2d-studio" target="_blank" rel="noopener noreferrer">Misakago/langcore-live2d-studio</a> · <a href="https://github.com/maobao-ai/banana3-25d-parallax" target="_blank" rel="noopener noreferrer">maobao-ai/banana3-25d-parallax</a> · <a href="https://github.com/xikhar/playbanana3" target="_blank" rel="noopener noreferrer">xikhar/playbanana3</a> · <a href="https://github.com/ffroliva/gflow-cli" target="_blank" rel="noopener noreferrer">ffroliva/gflow-cli</a> · <a href="https://github.com/bunnymarcus/nano-banana-3-api" target="_blank" rel="noopener noreferrer">bunnymarcus/nano-banana-3-api</a> · <a href="https://github.com/scumble-app/scumble" target="_blank" rel="noopener noreferrer">scumble-app/scumble</a></p>
