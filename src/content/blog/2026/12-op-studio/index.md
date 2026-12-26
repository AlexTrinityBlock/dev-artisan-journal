---
title: "OP Studio v0.11.0 Deep Dive: How a Pure-Rust, wgpu Design Editor Unifies 2D UI, Millimeter CAD, 3D Stages, and AI Agents"
description: "An engineering breakdown of OP Studio (formerly OpenPencil) v0.11.0 Clockwork: its pure-Rust Jian/wgpu architecture, canonical .op JSON format, four creative modalities, built-in MCP server and image-to-3d skill, CLI automation, and local headless wgpu probes."
pubDate: 2026-12-26T15:00:00+01:00
category: "Design"
tags: ["OP Studio", "OpenPencil", "Rust", "wgpu", "3D Design", "CAD", "AI Agents"]
featured: false
author: "Alex.Hsiao"
readTime: "9 min read"
cardImage: "./cover.webp"
cardImageAlt: "OP Studio cover artwork showing the unified canvas combining mobile UI prototyping, a motion timeline pill, and a floating 3D pagoda island"
---

# OP Studio v0.11.0 Deep Dive: How a Pure-Rust, wgpu Design Editor Unifies 2D UI, Millimeter CAD, 3D Stages, and AI Agents

Most creative software splits work across disconnected silos: vector UI lives in a browser-backed editor, millimeter mechanical drawings live in a **CAD (Computer-Aided Design)** package, editable 3D scenes live in a digital content creation suite, and motion edits live in a timeline app. **OP Studio** (formerly **OpenPencil**) takes the opposite bet. Released under the **MIT License** (a permissive open-source software license), it is an AI-native editor written in **Rust** on top of **Jian**, its vendored pure-Rust **`wgpu`** (a cross-platform Rust **GPU**, Graphics Processing Unit, API targeting Metal, Vulkan, DirectX 12, and **WebGPU**) UI framework. There is no Document Object Model (DOM), no JavaScript runtime, and no Electron shell—just one compiled engine targeting desktop, **WebAssembly (WASM)**, mobile, a **CLI (Command-Line Interface)**, and a built-in **MCP (Model Context Protocol)** server.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/ZSeven-W/op-studio" target="_blank" rel="noopener noreferrer">ZSeven-W/op-studio · GitHub</a> · <a href="https://op.zseven.tech" target="_blank" rel="noopener noreferrer">OP Studio Official Website</a> · <a href="https://github.com/ZSeven-W/op-studio/releases/tag/v0.11.0" target="_blank" rel="noopener noreferrer">v0.11.0 — Clockwork · 千机</a> · <a href="https://github.com/ZSeven-W/op-studio/blob/main/crates/op-ai-skills/skills/knowledge/image-to-3d.md" target="_blank" rel="noopener noreferrer">Built-in image-to-3d Skill</a></p>

<figure class="fig">
  <img src="/images/op-studio/official-op-icon.avif" alt="Official OP Studio app icon featuring a blue-to-purple gradient ribbon forming a stylized OP infinity loop" width="256" height="256" loading="lazy" />
  <figcaption>Figure 1 — Official OP Studio application icon (bundled at <code>crates/op-host-desktop/assets/icon.png</code>). Source: <a href="https://github.com/ZSeven-W/op-studio" target="_blank" rel="noopener noreferrer">ZSeven-W/op-studio</a>.</figcaption>
</figure>

---

## 1. Architecture: One Pure-Rust Core, Five Delivery Targets

OP Studio splits its design engine into platform-free Rust crates (`op-editor-core`, `op-editor-ui`, `op-editor-host-core`) that compile cleanly for native targets and `wasm32`. Rendering and layout run through **`vendor/jian`** (`github.com/ZSeven-W/jian`), windowing uses **`vendor/casement`** (a fork of `winit`), and the built-in **LLM (Large Language Model)** agent runtime runs on **`vendor/agent`** (`github.com/ZSeven-W/agent-rs`), a zero-`unsafe` pure-Rust async agent library shared across ZSeven-W products.

<figure class="fig">
  <img src="/images/op-studio/fig01-unified-studio-architecture.en.svg" alt="Monochrome layered architecture diagram of OP Studio v0.11.0 showing the AI and agent layer, four unified studio modalities, canonical .op JSON format, pure-Rust engine, and delivery targets" width="600" height="840" loading="lazy" />
  <figcaption>Figure 2 — OP Studio v0.11.0 architecture stack: AI agents and MCP tools sit above four unified creative modalities persisted in canonical <code>.op</code> JSON, rendered by Jian (<code>wgpu</code>) without Electron, and shipped across desktop, WebAssembly/Docker, mobile, and CLI targets.</figcaption>
</figure>

The repository's **release profile** optimizes explicitly for interactive frame pacing rather than minimal binary size: `strip = true`, `lto = "thin"`, `codegen-units = 1`, and `opt-level = 3` (kept at level 3 instead of `"s"` or `"z"` to protect hot paint, layout, and hit-test loops).

| Crate / Package | Role | `wasm32` Clean |
| :--- | :--- | :--- |
| **`op-host-desktop`** | Native desktop binary `openpencil-desktop` (`winit` + `wgpu`) plus `--serve-web` daemon | No |
| **`op-host-web`** | Browser bundle entry (`wasm32` `cdylib`), rendering directly via `wgpu` | Yes |
| **`op-host-native`** | Shared native host library (`WidgetHostNative` + `wgpu` backend) for desktop and mobile | No |
| **`op-engine-ffi` / `op-engine-jni`** | **C ABI (Application Binary Interface)** and **JNI (Java Native Interface)** layers for iOS Metal, Android EGL, and host raster shells | No |
| **`op-host-services` / `op-host-web-server`** | Headless `serve-web` / MCP daemon library and thin GL-free web-server binary | No |
| **`op-cli`** | Standalone `op` command-line tool for headless automation and **CI (Continuous Integration)** pipelines | No |
| **`op-collab` / `op-git` / `op-opmerge`** | **P2P (Peer-to-Peer)** live editing over encrypted **Noise/TCP** transport, plus built-in Git clone/branch/pull/push and three-way per-node merge | Partial |

Around the core engine, `packages/` publishes read-only viewer **SDKs (Software Development Kits)** (`@zseven-w/op-studio-web-sdk`, React 19, Vue 3), a portable `op-embedded-canvas` WASM editor, a VS Code extension (`.vsix` for `.op` and `.fig`), a Chrome capture extension, and integrations for Codex, DeepSeek Harness (`op-dsh`), Qoder, and Doubao.

---

## 2. The OpenPencil → OP Studio Rebrand & Release Cadence

If you search for OP Studio today, you will notice references to **OpenPencil** in package names and release artifacts. The project formally rebranded from **OpenPencil** to **OP Studio** at **`v0.10.0 — Cloudspire · 云阙`** on **December 20, 2026**, followed four days later by **`v0.11.0 — Clockwork · 千机`** on **December 24, 2026** (root `Cargo.toml` is `0.11.0`, Rust edition `2021`, `rust-version = "1.94"`).

<figure class="fig">
  <img src="/images/op-studio/fig02-rebrand-and-release-timeline.en.svg" alt="Timeline from OpenPencil v0.9.4 through OP Studio v0.10.0 Cloudspire rebrand and v0.11.0 Clockwork release, paired with the two local headless wgpu frame probes" width="600" height="720" loading="lazy" />
  <figcaption>Figure 3 — Eight-day evolution from <code>v0.9.4</code> (OpenPencil) to <code>v0.11.0</code> (Clockwork · 千机), alongside the two local headless <code>wgpu</code> probes shipped in place of a published benchmark table.</figcaption>
</figure>

Two practical migration notes are worth flagging from the verified repository state as of December 26, 2026:

- **Format compatibility:** Existing `.op` files created under OpenPencil remain compatible with OP Studio `v0.10+`.
- **Legacy naming & README drift:** Some release binaries still begin with `OpenPencil-` (for example, `OpenPencil-0.11.0-arm64-mac.dmg`), and the top paragraph of the README still refers to `Cloudspire · 云阙` even though `releases/latest` and root `Cargo.toml` are already on **`v0.11.0 — Clockwork · 千机`**.

---

## 3. All Four Creative Modalities in One `.op` Document

OP Studio's canonical file format is **`.op`**, a human-readable, Git-friendly **JSON (JavaScript Object Notation)** document. Rather than bolting separate binary blobs onto a project folder, OP Studio embeds every modality cleanly inside the document schema—including native 3D stages, which live inside an ordinary `.op` rectangle layer whose `explain` field begins with `op:3d ` followed by structured JSON.

### 3.1 2D Vector UI Design & Prototyping

The original OpenPencil core remains a full-featured UI canvas: pen and boolean operations (union, subtract, intersect), auto layout, frames, constraints, alignment guides, snapping, multi-page documents, variable bindings (color, number, string), theme axes, component overrides, Iconify icons, and `DESIGN.md` style guide import. It also imports **Figma `.fig`** files and HTML/browser snapshots, supports interactive screen connections and hotspot previews, and exports frontend code for **React + Tailwind**, **HTML + CSS**, **Vue**, **Svelte**, **Flutter**, **SwiftUI**, **Jetpack Compose**, and **React Native**.

### 3.2 Native 3D Stage (Part-by-Part Editable)

OP Studio's 3D Stage supports six solid primitives (`box`, `sphere`, `cylinder`, `cone`, `torus`, `capsule`) alongside custom procedural surfaces (`surface.loft` with 2–128 stacked elliptical cross-section rows, `surface.sweeps`, and relief panels). Schema validation enforces predictable limits per stage:

- **256 parts maximum** per 3D stage with unique IDs
- **65,536 triangles maximum** per custom surface
- **1,600,000 custom triangles** and **32 MiB** maximum per scene
- **Scale convention:** `100` stage units equal `1 meter` (`1` unit = `10 mm`) when exporting **GLB (glTF 2.0 binary format)**

<figure class="fig">
  <img src="/images/op-studio/official-3d-stage.avif" alt="Dark-mode OP Studio desktop screenshot of the native 3D Stage editing Demon-Sealing Tower.op with part hierarchy tree and XYZ, FOV, light, and Timber material inspector" width="1280" height="720" loading="lazy" />
  <figcaption>Figure 4 — Native 3D Stage editing <code>Demon-Sealing Tower.op</code> (part <code>137/210</code>, <code>Lacquered doors</code> selected). The right inspector exposes XYZ transforms, camera <strong>FOV (Field of View)</strong>, lighting controls, and Timber material tuning. Source: <a href="https://github.com/ZSeven-W/op-studio/blob/main/docs/3d-stage.md" target="_blank" rel="noopener noreferrer">OP Studio 3D Stage Guide</a>.</figcaption>
</figure>

On the `main` branch, the 3D Stage also supports **skeletal animation** (joint hierarchies, skin weights, keyframes, blend editing, and animated GLB export), **12 material finishes** (including stone, gold, timber, glaze, silk, fur, and pearl), and full **PBR (Physically Based Rendering)** controls (`roughness`, `metallic`, `opacity`, `specular`, `clearcoat`, `coat_roughness`, `sheen`, `sheen_roughness`, `anisotropy`, texture scale, and openwork). Editing helpers include hierarchy groups, Move/Rotate/Scale gizmos, **Pat** local deformation preview, and a two-point **Measure distance** ruler with Vertex, Edge midpoint, and Circle center snaps.

### 3.3 Millimeter 2D CAD with Linked 3D Solids (`v0.11.0`)

Introduced in `v0.11.0 — Clockwork · 千机`, OP Studio's 2D CAD mode operates in real millimeters with precision coordinate entry (`25<30`, `@0,25`), snaps (`F3`), ortho lock (`F8`), grid (`G`), and layers (`Y`). Precision edits cover Move, Copy, Rotate, Mirror, Offset (validated up to `4,096` polyline segments), Trim, Extend, Fillet, and Chamfer.

<figure class="fig">
  <img src="/images/op-studio/official-cad-linked-panel.avif" alt="Light-mode OP Studio CAD screenshot of linked-panel.op showing an 80 by 50 by 3 mm mounting plate with four 3.2 mm holes and its linked 3D solid preview reporting 11903.49 cubic millimeters" width="1280" height="800" loading="lazy" />
  <figcaption>Figure 5 — Linked flat-part preview on the bundled <code>linked-panel.op</code> sample (<code>80 × 50 × 3 mm</code>, four <code>Ø3.2 mm</code> holes at <code>68 × 38 mm</code> spacing). The right panel updates the closed solid volume (<code>11903.49 mm³</code>) and minimum wall gap (<code>4.4 mm</code>) immediately. Source: <a href="https://github.com/ZSeven-W/op-studio/blob/main/docs/CAD_2D.md" target="_blank" rel="noopener noreferrer">OP Studio 2D CAD Docs</a>.</figcaption>
</figure>

CAD drawings export directly to **DXF (Drawing Exchange Format)**, **scaled PDF (Portable Document Format)**, and **STL (Stereolithography mesh)** for 3D printing or **CAM (Computer-Aided Manufacturing)** review. More complex bundled samples demonstrate hole-spacing and clearance verification:

<figure class="fig">
  <img src="/images/op-studio/official-cad-gear.avif" alt="Light-mode OP Studio CAD screenshot of cad-gear.op showing a 24-tooth spur gear with a 6 mm keyway, 13 openings, and linked 3D solid preview showing 53240.746 cubic millimeters" width="1280" height="800" loading="lazy" />
  <figcaption>Figure 6 — Bundled <code>cad-gear.op</code> sample: a 24-tooth spur gear (<code>104 × 104 × 12 mm</code>, <code>6 mm</code> keyway, 13 openings) with closed solid volume <code>53240.746 mm³</code> and minimum gap <code>1.545 mm</code>. Note: sample gear profiles use straight segments—verify tolerances, materials, and loads before manufacturing. Source: <a href="https://github.com/ZSeven-W/op-studio/blob/main/docs/CAD_2D.md" target="_blank" rel="noopener noreferrer">OP Studio 2D CAD Docs</a>.</figcaption>
</figure>

### 3.4 Motion Graphics, Audio, Video Editing & Decks (`v0.11.0`)

Pressing `M` opens the motion timeline, which in `v0.11.0` adds video clip import, playhead splitting, two-sided trimming, independent clip reordering, and per-segment mute/volume controls. It ships with three native procedural shader presets (`candlesticks_3d`, `spark_burst`, `iridescent_glass`) and exports **MP4** (finite clips up to 10 minutes), **GIF**, **APNG (Animated PNG)**, **PNG sequences**, and supported **Lottie** animations. Presentation decks live in the same workspace with slide templates, rail reordering, in-editor presenting, and exports to **PDF**, **standalone HTML**, **editable PPTX (PowerPoint Open XML)**, or **video**.

---

## 4. AI-Native Workflows: `agent-rs`, `op-mcp`, and the Built-in `image-to-3d` Skill

OP Studio treats AI agents as first-class operators rather than an external chat sidebar. On the **desktop app**, users can choose between the built-in pure-Rust **`agent-rs`** runtime (direct API providers) or local CLI / **ACP (Agent Client Protocol)** coding agents including **Claude Code**, **Codex**, **OpenCode**, and **Copilot**. On the **browser editor and Docker image**, only built-in API-key providers are available (CLI and ACP agents are native-only; credentials stay in same-origin `localStorage` unless `OPENPENCIL_PERSIST_WEB_CREDENTIALS_SERVER=true`).

The built-in **MCP server** (`op-mcp`) exposes tools over HTTP or `stdio` in two catalogs (**full** vs. **lean**):

- **Design planning:** `get_guidelines` (supports `{"topic":"image-to-3d"}`), `get_style_guide_tags`, `get_style_guide`
- **Layered page generation:** `design_skeleton`, `design_content`, `design_refine`
- **3D modeling (full catalog only; omitted in lean):** `create_3d_scene`, `get_3d_scene`, `update_3d_scene`
- **Export:** `export_item`, `export_nodes`

For structured 3D generation from reference imagery, OP Studio embeds its **built-in `image-to-3d` skill** directly in the repository at [`crates/op-ai-skills/skills/knowledge/image-to-3d.md`](https://github.com/ZSeven-W/op-studio/blob/main/crates/op-ai-skills/skills/knowledge/image-to-3d.md) (exportable with `op skill:export image-to-3d --out ./skills`). It instructs vision-capable agents to convert orthographic front, side, and back views into explicit `surface.loft` and `surface.sweeps` JSON recipes—it does not magically auto-reconstruct meshes from a single image, and unseen backs or depths are inferred. A companion repository, [`ZSeven-W/openpencil-skill`](https://github.com/ZSeven-W/openpencil-skill), is also hosted on GitHub under MIT (last pushed August 11, 2026).

---

## 5. Installation, Docker & Headless CLI Automation

On **macOS** (Homebrew cask) and **Windows** (Scoop), OP Studio installs cleanly alongside a bundled CLI:

```bash
# macOS (Homebrew cask)
brew install --cask op-studio
# Use the bundled path to avoid colliding with 1Password's `op` CLI
"/Applications/OP Studio.app/Contents/MacOS/op" --version
```

```powershell
# Windows (Scoop)
scoop bucket add op-studio https://github.com/zseven-w/scoop-op-studio
scoop install op-studio/op-studio
```

To run the WebAssembly web host in **Docker** (`linux/amd64` and `linux/arm64`, `v0.11.0` digest `sha256:ff08abb7d077b0bca9a9aed663de1b789816c64b42a984a9a2e0abac1a8dc781`):

```bash
docker run -d -p 127.0.0.1:3100:3100 ghcr.io/zseven-w/op-studio-web:v0.11.0
```

> **Security caveat:** Binding the Docker web host to a local area network (LAN) or Tailscale IP exposes port `3100` with **no authentication**—anyone who can reach it can read and edit the document. Keep it bound to `127.0.0.1` or place it inside a trusted private network.

For scripted 3D and 2D automation, the `op` CLI drives a headless local daemon:

```sh
cargo build --locked -p op-cli -p op-host-desktop
studio_cli() {
  OPENPENCIL_DESKTOP_BIN="$PWD/target/debug/openpencil-desktop" ./target/debug/op --port 43121 "$@"
}
studio_cli start --headless --file study.op
studio_cli 3d create @docs/examples/pendant.json
studio_cli 3d update n1 '{"part":{"id":"drop","clearcoat":0.65,"coat_roughness":0.18},"view":{"yaw":45,"spin":false}}'
studio_cli 3d export n1 --output pendant.glb
studio_cli stop
```

Common 2D workflows work the same way: `op import:figma dashboard.fig --out dashboard.op`, `op design @page.json`, `op design:lint`, `op codegen:export --framework react-tailwind --out ./ui`, and `op export-deck --output slides.pptx`.

---

## 6. Performance Verification: No Published Benchmarks, Two Local `wgpu` Probes

To keep this assessment grounded in verified facts: **OP Studio publishes no official benchmark numbers** in its README, documentation, or `v0.11.0` release notes. Instead, the repository provides **two reproducible local GPU frame-time probes** that run against the real headless `wgpu` renderer with pixel readback so you can measure your own hardware:

| Probe Test | Workload | Metrics Reported |
| :--- | :--- | :--- |
| **`large_doc_frame_probe.rs`** | Generates `100` boards containing `10,100` total nodes | `mean`, `p50`, `p90`, and `max` frame time (ms) |
| **`model3d_frame_probe.rs`** | Orbits camera and rotates an unlocked visible part inside a saved `.op` model | Frame timing for 3D orbit and part rotation |

```sh
# 1. Dense 2D canvas probe (100 boards, 10,100 nodes)
cargo test --release -p op-host-native --features desktop-host --test large_doc_frame_probe dense_board_ -- --ignored --nocapture --test-threads=1

# 2. 3D orbit & part rotation probe
OP_PERF_3D=docs/examples/native-3d.op cargo test --release -p op-host-native --features desktop-host --test model3d_frame_probe -- --ignored --nocapture
```

Qualitatively, the `v0.11.0` release notes highlight three GPU optimizations: directional color capture scenes reuse mesh data and blend neighboring views on the GPU, picking skips parts outside the pointer ray, and unchanged boards stay cached during drag while edge pixels are reused during zoom.

---

## 7. Practical Caveats Before Adopting

- **`op` binary collision:** On macOS and Linux, the standalone `op` CLI shares its name with the **1Password CLI**. Invoke `"/Applications/OP Studio.app/Contents/MacOS/op"` explicitly if both are installed.
- **Unsigned Windows heuristics:** Low-prevalence Windows installers can trigger antivirus false positives; verify artifacts with `gh attestation verify <file> --repo ZSeven-W/op-studio` and check `SHA256SUMS.txt`.
- **CAD sample tolerances:** Bundled gear profiles use straight segments; verify clearances, materials, and structural loads before sending parts to fabrication.
- **Unfinished roadmap items:** The **plugin system** remains unchecked on the repository roadmap.
- **Web host AI boundary:** Docker and browser builds support built-in API-key providers only—no local Claude Code, Codex, OpenCode, or Copilot CLI/ACP integration.

<p class="mfig-source-note"><span class="mfig-source-label">REFERENCES &amp; PRIMARY LINKS</span> <a href="https://github.com/ZSeven-W/op-studio" target="_blank" rel="noopener noreferrer">ZSeven-W/op-studio</a> · <a href="https://op.zseven.tech" target="_blank" rel="noopener noreferrer">op.zseven.tech</a> · <a href="https://github.com/ZSeven-W/op-studio/releases/tag/v0.11.0" target="_blank" rel="noopener noreferrer">v0.11.0 Clockwork</a> · <a href="https://github.com/ZSeven-W/op-studio/releases/tag/v0.10.0" target="_blank" rel="noopener noreferrer">v0.10.0 Cloudspire</a> · <a href="https://github.com/ZSeven-W/op-studio/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">MIT License</a> · <a href="https://formulae.brew.sh/cask/op-studio" target="_blank" rel="noopener noreferrer">Homebrew Cask</a> · <a href="https://github.com/ZSeven-W/op-studio/blob/main/crates/op-ai-skills/skills/knowledge/image-to-3d.md" target="_blank" rel="noopener noreferrer">image-to-3d Skill</a> · <a href="https://github.com/ZSeven-W/openpencil-skill" target="_blank" rel="noopener noreferrer">openpencil-skill Repo</a> · <a href="https://github.com/ZSeven-W/jian" target="_blank" rel="noopener noreferrer">Jian UI Framework</a> · <a href="https://github.com/ZSeven-W/agent-rs" target="_blank" rel="noopener noreferrer">agent-rs Runtime</a> · <a href="https://github.com/ZSeven-W/op-studio/blob/main/docs/NATIVE_3D.md" target="_blank" rel="noopener noreferrer">NATIVE_3D.md</a> · <a href="https://github.com/ZSeven-W/op-studio/blob/main/docs/3d-stage.md" target="_blank" rel="noopener noreferrer">3d-stage.md</a> · <a href="https://github.com/ZSeven-W/op-studio/blob/main/docs/CAD_2D.md" target="_blank" rel="noopener noreferrer">CAD_2D.md</a> · <a href="https://github.com/ZSeven-W/op-studio/blob/main/docs/MOTION_GRAPHICS.md" target="_blank" rel="noopener noreferrer">MOTION_GRAPHICS.md</a> · <a href="https://github.com/ZSeven-W/op-studio/blob/main/crates/op-cli/src/usage.txt" target="_blank" rel="noopener noreferrer">CLI usage.txt</a> · <a href="https://github.com/ZSeven-W/op-studio/blob/main/crates/op-host-native/tests/large_doc_frame_probe.rs" target="_blank" rel="noopener noreferrer">large_doc_frame_probe.rs</a> · <a href="https://github.com/ZSeven-W/op-studio/blob/main/crates/op-host-native/tests/model3d_frame_probe.rs" target="_blank" rel="noopener noreferrer">model3d_frame_probe.rs</a> · <a href="https://github.com/ZSeven-W/op-studio/blob/main/docs/security/antivirus-false-positives.md" target="_blank" rel="noopener noreferrer">Antivirus False-Positive Guide</a> · <a href="https://github.com/ZSeven-W/op-studio/blob/main/docs/security/p2p-collaboration-threat-model.md" target="_blank" rel="noopener noreferrer">P2P Threat Model</a></p>
