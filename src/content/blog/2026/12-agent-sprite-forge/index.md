---
title: "Agent Sprite Forge (v1.2.1) Deep Dive: Turning AI Coding Agents into a 2D Game Art & Sprite Pipeline"
description: "An engineering deep dive into 0x0funky/agent-sprite-forge (v1.2.1, MIT): 5 Agent Skills, 112 Python scripts, strict 3-tier media routing, deterministic exit codes, living idles, hybrid Grok-to-Codex motion repair, single-file HD-2D HTML games, official benchmarks, and verified source discrepancies."
pubDate: 2026-12-30T17:45:00+01:00
category: "AI Agents"
tags: ["Agent Skills", "Game Dev", "Pixel Art", "Sprite Sheet", "Claude Code", "Codex", "Open Source"]
keywords: ["agent-sprite-forge", "Agent Sprite Forge v1.2.1", "Agent Skills", "2D sprite sheet generator", "pixel art AI pipeline", "Claude Code plugin", "Codex CLI", "Grok CLI", "Antigravity CLI", "generate2dsprite", "video2dsprite", "generate2dmap", "generate2dmedia", "codeart2d", "living idle animation", "HD-2D HTML game"]
featured: false
author: "Alex.Hsiao"
readTime: "12 min read"
cardImage: "./cover.webp"
cardImageAlt: "Official Agent Sprite Forge film poster artwork showing pixel-art characters and the Stone Lantern boss (legacy 7K STARS badge from v1.0.0; repository reached 14,525 stars as of 2026-12-30)"
---

# Agent Sprite Forge (v1.2.1) Deep Dive: Turning AI Coding Agents into a 2D Game Art & Sprite Pipeline

Ask an image generator to draw a walking hero for a 2D game and you will usually get a lovely **single picture**—followed by hours of frustration. Frame 2 forgets the belt buckle, frame 3 shifts three pixels sideways, the background leaves a fuzzy green halo, and importing the result into a game engine turns into manual cleanup. Think of a **sprite sheet** (a single image grid holding every animation pose side by side) like a **flipbook laid flat on a drafting table**: if every page drifts by even a millimeter, the character jitters instead of walking. [**Agent Sprite Forge (`0x0funky/agent-sprite-forge`, v1.2.1, MIT)**](https://github.com/0x0funky/agent-sprite-forge) solves that gap by pairing creative AI models with strict, repeatable scripts under one rule: **AI paints, and deterministic tools measure and mend**. As of `2026-12-30`, the repository has reached **14,525 GitHub stars**, **1,169 forks** (personal repo copies), and **26 open issues**—packaging **5 Agent Skills** (modular instruction-and-script packs that AI coding assistants can load on demand) with **112 Python scripts**, **81 reference docs**, and **107 pytest** (Python test suite) **+ 3 Node test files**.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/0x0funky/agent-sprite-forge" target="_blank" rel="noopener noreferrer">0x0funky/agent-sprite-forge (GitHub)</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/skills/generate2dsprite/SKILL.md" target="_blank" rel="noopener noreferrer">generate2dsprite/SKILL.md</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/skills/video2dsprite/SKILL.md" target="_blank" rel="noopener noreferrer">video2dsprite/SKILL.md</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/skills/generate2dmap/SKILL.md" target="_blank" rel="noopener noreferrer">generate2dmap/SKILL.md</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/skills/generate2dmedia/SKILL.md" target="_blank" rel="noopener noreferrer">generate2dmedia/SKILL.md</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/skills/codeart2d/SKILL.md" target="_blank" rel="noopener noreferrer">codeart2d/SKILL.md</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/docs/which-ai.md" target="_blank" rel="noopener noreferrer">Which AI? (docs/which-ai.md)</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/docs/known-limitations.md" target="_blank" rel="noopener noreferrer">Known Limitations (docs/known-limitations.md)</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/docs/routes-and-keys.md" target="_blank" rel="noopener noreferrer">Routes & Keys (docs/routes-and-keys.md)</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/docs/tools.md" target="_blank" rel="noopener noreferrer">Tools & Requirements (docs/tools.md)</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/releases/tag/v1.2.1" target="_blank" rel="noopener noreferrer">Release v1.2.1</a> · <a href="https://arxiv.org/abs/2302.05543" target="_blank" rel="noopener noreferrer">Adding Conditional Control to Text-to-Image Diffusion Models</a></p>

<section class="mfig-lead">
  <div class="mfig-lead-head">
    <span class="card-tag">30-SECOND TL;DR // AGENT SPRITE FORGE v1.2.1 · MIT</span>
    <p class="mfig-lead-kicker">A suite of five installable Agent Skills for Claude Code, Codex, Grok, and Antigravity CLI—turning prompts, master stills, and short video clips into aligned sprites, layered maps, and single-file playable HTML games.</p>
    <h3 class="mfig-lead-title">Three architectural ideas that make it usable in real production.</h3>
    <p class="mfig-lead-sub">Verified against the 1,087-file repository on 2026-12-30 (14,525 stars · 1,169 forks · 112 Python scripts · 7 README languages).</p>
  </div>
  <div class="mfig-lead-grid">
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg></div>
      <div class="mfig-tag">01 / FIVE AGENT SKILLS</div>
      <h4>Modular game-art studio</h4>
      <p>Sprites, video keying, layered maps, unified media routing, and code-drawn fallbacks live under skills/ and share 9 synced Python modules plus 7 JSON schemas (data-format contracts).</p>
      <div class="mfig-meta">112 SCRIPTS · 81 REF DOCS</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v4"/><path d="M12 18v4"/><path d="m4.93 4.93 2.83 2.83"/><path d="m16.24 16.24 2.83 2.83"/><path d="M2 12h4"/><path d="M18 12h4"/><circle cx="12" cy="12" r="3"/></svg></div>
      <div class="mfig-tag">02 / STRICT 3-TIER ROUTING</div>
      <h4>Paid API → Local CLI → Code</h4>
      <p>route_media.py dispatches across 5 API adapters, 3 local CLI subscriptions, and explicit-only codeart2d fallback with all-or-nothing safe writes (never overwriting good files) and exit codes 0/1/2/3/4.</p>
      <div class="mfig-meta">SHA-256 RECEIPTS · LEDGER</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h4l3-8 4 16 3-8h4"/></svg></div>
      <div class="mfig-tag">03 / LIVING MOTION</div>
      <h4>Up to 87% lower-body breathing</h4>
      <p>living_idle.py keeps heads and feet locked while hair, armor, and stances breathe—jumping lower-body moving-pixel share from 0% to 82%–87% on test sprites.</p>
      <div class="mfig-meta">V1.2.0 / V1.2.1 · 21 PRs</div>
    </div>
  </div>
</section>

<figure class="mfig"><img src="/images/agent-sprite-forge/official-banner.avif" alt="Official Agent Sprite Forge logo banner showing the Forge Bot mascot and wordmark" width="1200" height="400" loading="lazy" /><figcaption>Official Agent Sprite Forge banner featuring the Forge Bot mascot. Note: the banner subtitle reads <em>"Agent Skills for turning prompts into 2D GIFs &amp; sprite sheets"</em>—a legacy description from before v1.0–v1.2 added HD-2D battles, living maps, and full-body idles (just as the cover poster still carries a legacy <code>7K STARS</code> badge from v1.0.0 rather than the current 14,525 stars). Source: <a href="https://github.com/0x0funky/agent-sprite-forge" target="_blank" rel="noopener noreferrer">0x0funky/agent-sprite-forge</a>.</figcaption></figure>

---

## 1. Repository Anatomy & Scale

Under its **MIT (Massachusetts Institute of Technology) license**, `0x0funky/agent-sprite-forge` licenses only the repository's code and documentation—**not** AI-generated media outputs and **not** the proprietary showcase game [*HUNDRED BONES* (`bones.suixu.ai`)](https://bones.suixu.ai/?lang=en&from=readme-en). Its primary runtime is **Python 3.10+**, paired with optional **Node 22** (JavaScript/MJS module runtime) and external media tools such as [**FFmpeg**](https://ffmpeg.org/) (a command-line video and audio Swiss Army knife) and **Blender 4.2+** (free 3D rendering software) for lighting **HD-2D** (high-definition 3D-lit scenes with 2D pixel sprites) boss battles.

| Metric | Value (Verified `2026-12-30`) | Notes |
| --- | --- | --- |
| **GitHub Stars / Forks / Open Issues** | `14,525` / `1,169` / `26` | Rapid growth since `v1.0.0` (`7K STARS` poster) |
| **Latest Release** | `v1.2.1` | GitHub Release `2026-12-29`; `CHANGELOG.md` `2026-12-30` |
| **Total Repository Files** | `1,087` | Includes `192` media files (~`183 MB`) |
| **Python Scripts / Reference Docs** | `112` / `81` | Distributed across the 5 skill folders |
| **Shared Modules / JSON Schemas** | `9` / `7` | `shared/*.py` & `shared/schemas/*.json`, synced by `tools/vendor_sync.py` |
| **Repo Tools / Automated Tests** | `3` / `107 pytest` + `3 Node` | Covers contracts, sorting, routing, and format checks |
| **README Languages** | `7` | `EN`, `zh-TW`, `zh-CN`, `JA`, `KO`, `FR`, `VI` |

Installation works across four major **CLI (Command-Line Interface)** and coding-agent ecosystems: **Claude Code** (packaged as a native plugin via `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`), **Codex**, **Grok**, and **Antigravity CLI** (`~/.agents/skills`). Once installed, the five skill folders call each other's scripts by relative path, so the agent can move smoothly from generating a master character still to keying video, compiling a map, or exporting engine metadata.

---

## 2. The Five Agent Skills & Deterministic Contracts

Think of the five skills as **specialized departments in a small indie-game art studio**, all sharing the same measuring tape and receipt book:

<figure class="mfig"><img src="/images/agent-sprite-forge/fig01-five-skills-architecture.svg" alt="Architecture diagram of the five Agent Sprite Forge skills: generate2dsprite, video2dsprite, generate2dmap, generate2dmedia, and codeart2d, connected by shared Python modules, JSON schemas, and deterministic exit codes 0 through 4" width="920" height="420" loading="lazy" /><figcaption>Architecture of the five Agent Skills in <code>0x0funky/agent-sprite-forge</code>: four production skills plus the explicit-only <code>codeart2d</code> fallback, unified by 9 synced Python modules and 7 JSON schemas.</figcaption></figure>

| Skill | Scripts | Refs | What It Does | Key Outputs |
| --- | :---: | :---: | --- | --- |
| [`generate2dsprite`](https://github.com/0x0funky/agent-sprite-forge/blob/main/skills/generate2dsprite/SKILL.md) | `29` | `22` | Master stills, heroes, creatures, bosses with breakable parts, props, icons, FX, 1× pixel looks, painted moves, living idles, 32-direction turning solid forms, and 8-direction small figures | `master.json`, registered frames, clips v2 (60 Hz ticks — 60 steps/sec timing), **OKLab** (perceptually uniform color space) palettes, Aseprite/Godot exports |
| [`video2dsprite`](https://github.com/0x0funky/agent-sprite-forge/blob/main/skills/video2dsprite/SKILL.md) | `21` | `13` | One approved master still → full animated sprite set via image-to-video clips (one clip per action), soft-matte chroma keying (soft-edge background removal), registration, gait loops, retiming, and HD/pixel/hi-bit finishing | `animation.json` 3.0, alpha **WebM** (transparent web video), packed **MP4** (iPhone-friendly), **PNG** (lossless raster image) fallback, `preview_gif.py` |
| [`generate2dmap`](https://github.com/0x0funky/agent-sprite-forge/blob/main/skills/generate2dmap/SKILL.md) | `40` | `21` | Top-down and side-scrolling maps, tilesets, prop packs, parallax layers (depth layers scrolling at different speeds), hi-bit plates, living maps, Blender-lit HD-2D battles, and single-file playable **HTML** (web page) games | `map_bundle.v2`, collision/navigation checks, Tiled 1.10 / Godot 4.3+ / **LDtk** (Level Designer Toolkit) 1.5.3 exports |
| [`generate2dmedia`](https://github.com/0x0funky/agent-sprite-forge/blob/main/skills/generate2dmedia/SKILL.md) | `9` | `11` | Unified media dispatch layer (`route_media.py`), capability doctor (`forge_doctor.py`), spend ledger (`media_ledger.py`), 5 paid **API** (Application Programming Interface) adapters, and 3 local CLI routes | Raw PNG/MP4 with `job.json`, **SHA-256** (cryptographic file fingerprint) receipts, `.forge/ledger.jsonl` (one JSON record per line) |
| [`codeart2d`](https://github.com/0x0funky/agent-sprite-forge/blob/main/skills/codeart2d/SKILL.md) | `13` | `14` | Explicit-only **last resort** (or exit code `3` fallback): PixelSpec **JSON** (code-described pixel blueprint), portable **SVG** (scalable vector graphics) rigs with **FK/2-bone IK** (forward and inverse kinematics), `fx.v1`, and seam-proven autotiles (tiles that auto-match neighbor edges) | Exact-palette frames, `fx-runtime.mjs`, tileset manifests, `codeart-meta.json` |

### Why Strict Exit Codes Matter for AI Agents

AI agents are great at improvisation and terrible at silently ignoring broken output. Agent Sprite Forge prevents silent garbage by making every script obey four strict rules:

1. Run from the project root.
2. **Never overwrite** an existing `--output-dir`—stage beside it and publish atomically when supported.
3. Print **exactly one ASCII JSON** (plain-text JSON) **line** to standard output so agents can parse results reliably.
4. Signal outcome through **deterministic exit codes**:
   - **`0`**: Success—outputs passed checks and are ready.
   - **`1`**: Failure—nothing usable was published.
   - **`2`**: Usage error—bad flags or missing required inputs.
   - **`3`**: `no-route`—no API key or local CLI is available, allowing an explicit fallback to `codeart2d`.
   - **`4`**: Published for inspection, **QA (Quality Assurance) status = `fail`**—humans or agents can inspect the artifacts instead of guessing why it broke.

---

## 3. Strict 3-Tier Media Routing (`route_media.py`)

If `generate2dsprite` and `generate2dmap` are the artists, `route_media.py` is the **studio dispatch desk**. Before painting a single pixel, it checks what tools the owner has configured and walks a strict three-tier order—keeping API keys in environment variables or user config files (`~/.config/agent-sprite-forge/config.json` on Linux/macOS, `%APPDATA%\agent-sprite-forge\config.json` on Windows), never inside the project repo. **Why this matters:** that strict order prevents agents from triggering surprise API bills, accidentally leaking API keys inside a git repo, or silently passing off code-drawn shapes as AI art:

<figure class="mfig"><img src="/images/agent-sprite-forge/fig02-media-routing-tiers.svg" alt="Three-tier media routing flow in route_media.py: Tier 1 paid APIs (OpenAI, Gemini, xAI, BytePlus ModelArk, fal.ai), Tier 2 local CLIs (Codex CLI, Antigravity CLI, Grok CLI ACP), and Tier 3 explicit-only codeart2d fallback on exit code 3" width="920" height="390" loading="lazy" /><figcaption>Strict three-tier routing in <code>generate2dmedia/route_media.py</code>: API key presence equals owner consent; local CLIs consume subscription quota without project-stored keys; <code>codeart2d</code> triggers only on explicit request or exit code <code>3</code> (<code>no-route</code>).</figcaption></figure>

| Tier / Provider | Image Capability | Video Capability | Verified Notes & Constraints |
| --- | --- | --- | --- |
| **Tier 1 · OpenAI** (`OPENAI_API_KEY`) | Generate / edit, up to 16 refs, native alpha (built-in transparency) | — | Default tier: `gpt-image-2.5-sunburst` (catalog also lists `2.6` and flags `gpt-image-2` retiring `2027-02-10`) |
| **Tier 1 · Google Gemini** (`GOOGLE_API_KEY` / `GEMINI_API_KEY`) | Generate / edit, up to 14 refs, SynthID (Google's invisible AI watermark) | — | Default tiers: `gemini-3.1-flash-image` / `gemini-3-pro-image` |
| **Tier 1 · xAI** (`XAI_API_KEY`) | `grok-imagine-image-2.0` (5 refs) | `grok-imagine-video-1.5` (1–15 s, 480p–1080p) | Pins last frame (locks the ending pose for clean loops) at `480p`/`720p` |
| **Tier 1 · BytePlus ModelArk** (`ARK_API_KEY`) | Seedream 5.0 (10 refs) | Seedance 2.0/2.5 (4–15 s; up to 30 s on 2.5) | Pins last frame; no real human faces |
| **Tier 1 · fal.ai** (`FAL_KEY`) | **Reference edits only** (`generate: false`) | 10 endpoints (Kling v3, Veo 3.1, Luma Ray 3.2, MiniMax H3, Wan 3.0, Vidu Q3, LTX-2.5) | All listed video endpoints pin last frame; text-to-image disabled |
| **Tier 2 · Local CLIs** | Codex CLI `image_gen` (8 refs) → Antigravity CLI (`agy`) → Grok CLI one-shot | Grok CLI in **ACP (Agent Client Protocol)** mode (6 s or 10 s) | `agy` publishes JPEG as PNG; Grok ACP **cannot pin last frame** and runs with isolated `HOME`/`USERPROFILE` |
| **Tier 3 · `codeart2d`** | PixelSpec / SVG rigs / autotiles | `fx.v1` procedural runtime | Explicit-only or exit code `3` (`no-route`); always disclosed as code-drawn |

*(Important source caveat: `capabilities.json` states clearly that **no live paid API call was run by the author** because the author has no API keys—request shapes follow provider documentation only.)*

---

## 4. Core Workflows: From Flat Master Stills to Living Worlds

What separates Agent Sprite Forge from a simple wrapper script is the rapid evolution between `v0.4.0` and `v1.2.1`. Each release solved a concrete pain point indie developers hit when shipping real 2D assets:

- **One Master Still → Full Sprite Set (`v0.4.0`, `2026-10-06`):** `sprite_set.py` takes one approved character illustration and expands it into a full action library using image-to-video clips (one clip per move), soft-matte chroma keying, and automatic registration.
- **Real 1× Pixel Looks & Hi-Bit Downscaling (`v0.6.0`–`v0.7.0`, `2026-11-13` / `2026-12-05`):** Naive resizing turns crisp art into muddy blur. `pixel_look.py` and `finish_frames.py hibit` apply **majority-vote downscaling**—like sorting colored tiles by whichever color wins each pixel block—to turn a clean flat illustration into an 80-pixel **hi-bit** (high-detail modern pixel art) sprite with a crisp 16-color palette.

<figure class="mfig"><img src="/images/agent-sprite-forge/official-hibit-master-to-pixels.avif" alt="Official Agent Sprite Forge comparison showing a flat lineless master illustration converted into an 80px hi-bit pixel sprite with an extracted 16-color palette" width="997" height="420" loading="lazy" /><figcaption>Official hi-bit finishing pipeline: a clean, lineless master still is downscaled via majority-vote quantization into an 80 px hi-bit sprite (shown at 4×) with a locked 16-color palette. Source: <a href="https://github.com/0x0funky/agent-sprite-forge" target="_blank" rel="noopener noreferrer">0x0funky/agent-sprite-forge</a>.</figcaption></figure>

- **Playable Single-File HTML Games (`v1.0.0`, `2026-12-24`):** `hd2d_page.py`, `side_view.py`, and `top_down.py` turn paintings plus extracted depth and light maps into self-contained playable HTML pages—spanning Blender-lit HD-2D boss battles, rainy harbor side-scrollers, and living top-down maps.
- **Moves from Words, Solid Forms & 8 Directions (`v1.1.0`, `2026-12-27`):**
  - `painted_motion.py` generates **key drawings → in-betweens** directly on the sprite's own pixel grid without needing a video clip.
  - `solid_forms.py` turns **one painting into a 32-direction sprite-stacked form** (like stacking thin cardboard cutouts to fake 3D rotation) with breakable debris.
  - `eight_ways.py` generates 8-direction small figures paired with **normal maps**—invisible directional bump sheets that tell a game engine which way each surface faces so dynamic torches and spells light the sprite realistically.
- **The Killer Hybrid Workflow (`v1.1.2`, `2026-12-27`):** Video generators excel at natural physics and timing, while image editors excel at crisp character detail. Combining them in `painted-motion.md` section 7 produces dramatically cleaner frames than either tool alone: Grok supplies a rough motion clip → Claude picks key moments and dyes the near/far legs violet and pink on the sprite's grid so limbs never swap (since flat AI videos often mix up which leg is in front mid-stride) → Codex repaints every frame cleanly → Claude restores the original colors, face, ground alignment, and timing. This color-coded spatial guide echoes conditional control techniques such as **ControlNet** (see [*Adding Conditional Control to Text-to-Image Diffusion Models*](https://arxiv.org/abs/2302.05543)), giving the repainting model an explicit pose constraint before it draws details.

<figure class="mfig"><img src="/images/agent-sprite-forge/official-hybrid-workflow.avif" alt="Official four-panel hybrid workflow diagram showing a Grok motion clip frame, violet and pink leg-tagged rough guide, clean Codex repaint, and final aligned sprite" width="1200" height="296" loading="lazy" /><figcaption>Official four-panel hybrid workflow (<code>painted-motion.md</code> section 7): (1) Grok clip supplies motion → (2) near/far legs dyed violet/pink on the sprite grid → (3) Codex repaints cleanly → (4) original colors, face, ground line, and timing restored. Source: <a href="https://github.com/0x0funky/agent-sprite-forge" target="_blank" rel="noopener noreferrer">0x0funky/agent-sprite-forge</a>.</figcaption></figure>

### Living Idles (`v1.2.0`) & Community Polish (`v1.2.1`)

Early AI-generated idle animations often looked like **statues that occasionally blink**. `living_idle.py` fixes that by painting full-body breathing directly from the finished sprite: the head and feet keep their exact original pixels, rigid stone or armor pieces move as solid units, and hair, scarves, or flames trail naturally behind.

<figure class="mfig"><img src="/images/agent-sprite-forge/fig03-living-idle-benchmarks.svg" alt="Bar chart comparing lower-body moving pixel share before and after living_idle.py: Fighter 0% to 82%, Stone Colossus 12% to 80%, and Wolf 0% to 87%" width="920" height="360" loading="lazy" /><figcaption>Lower-body moving-pixel share reported for <code>living_idle.py</code> (v1.2.0): Fighter (101 px tall) rises from <code>0%</code> to <code>82%</code>, Stone Colossus (190 px tall) from <code>12%</code> to <code>80%</code>, and Wolf (78 px tall) from <code>0%</code> to <code>87%</code>.</figcaption></figure>

**`v1.2.1`** merged **21 community PR (Pull Request)** improvements from **9 contributors**, focusing on the unglamorous polish that saves production hours:
- **Natural numeric frame sorting** (so frame `10` comes after `9`, not after `1`).
- **Pingpong (forward-then-backward loop) `end` event and tick rounding fixes**, plus an **LDtk edge-cell off-by-one fix** and Godot/preview image-layer offset fixes.
- **`preview_gif.py`** (**GIF** — Graphics Interchange Format animated preview) and calmer water (`"smooth": true`).
- **Faster, leaner video keying:** 49 frames of `1280×720` dropped from **`9.9s` → `5.9s`** (`1.68×` faster), and `2048×2048` peak memory dropped from **`265 MiB` → `190 MiB`** (`-28.3%`).
- **Expanded docs:** French and Vietnamese **README** (project overview doc) translations brought total README languages to **7**.

---

## 5. Official AI Comparison (`docs/which-ai.md`)

On `2026-12-27`, the author ran a structured comparison on Windows 11 using **Codex CLI `0.179` (`GPT-6.3 Astra`)**, **Grok CLI `1.0.104` (`Grok 4.7`)**, **Antigravity CLI `1.6.4` (`Gemini 4 Neon`)**, and **Claude Code (`Claude Opus 5.6`)**, capped at **10 pictures and 3 clips per move** (no paid APIs). Because each setup was run **only once**, treat these numbers as **illustrative of each tool's strengths**, not a statistical ranking.

### Task A: Flying Side Kick + Run (`51×90 px` sprite)

| Setup | Role Split | Calls Used | Total Time | Kick Output | Run Output |
| --- | --- | --- | :---: | --- | --- |
| **Codex alone** | Directs + paints | `6` pictures | `13 min` | `16` frames, `0.93 s` | `12` frames, `0.53 s` |
| **Grok alone** | Directs + video | `3` clips (1 unused) | `22 min` | `8` frames, `0.72 s` | `6` frames, `0.50 s` |
| **Claude Code + Codex** | Claude directs, Codex paints | `12` pictures (1 rejected) | `101 min` | `13` frames, `0.98 s` | `12` frames, `0.60 s` |
| **Claude + Codex + Grok** *(author's pick)* | Grok clip motion → Codex paints → Claude directs/repairs | `13` pictures + `2` clips | `65 min` | `16` frames, `1.12 s` | `10` frames, `0.50 s` |

### Task B & Task C Highlights

| Task | Setup | Calls Used | Time | Output / Observation |
| --- | --- | --- | :---: | --- |
| **Task B: Otter Lumberjack** *(one-sentence prompt, idle + axe blow)* | Codex alone | `5` pictures | `13 min` | `85×70 px`, `12`-frame heavy blow |
| **Task B: Otter Lumberjack** | Grok alone | `6` pictures + `1` clip | `30 min` | `65×69 px`, `9`-frame blow |
| **Task C: Robot Hammer Blow** *(`71×68 px` sprite)* | Claude + Codex | `10` pictures | `64 min` | `17` frames |
| **Task C: Robot Hammer Blow** | Codex alone | `4` pictures | `8 min` | `10` frames (fastest overall) |
| **Task C: Robot Hammer Blow** | Antigravity alone | `2` pictures | `23 min` | `8` frames (**image quota exhausted** — no in-betweens) |
| **Task C: Robot Hammer Blow** | Grok alone | `1` clip | `20 min` | `6` frames |

The takeaway is practical: **Codex alone is fast and cheap** for everyday sprite sheets, **Grok shines as a motion reference** (less so as a standalone finisher), and the **three-way Claude + Codex + Grok hybrid** delivers the strongest choreography when you have an hour to spend on a hero move.

---

## 6. Worlds & Engine Integration

Beyond individual sprites, `generate2dmap` assembles multi-layered top-down and side-scrolling maps complete with props, shadows, and collision metadata, exporting cleanly to Tiled 1.10, LDtk 1.5.3, and Godot 4.3+. The Stoneford layered preview below illustrates how ground plates, props, and atmospheric separation stack inside a single map bundle—while the Godot editor screenshot shows imported sprite assets sitting inside a live engine workspace.

<figure class="mfig"><img src="/images/agent-sprite-forge/official-stoneford-layered.avif" alt="Official Stoneford top-down layered map preview showing ground plates, props, buildings, and atmospheric lighting layers" width="1200" height="800" loading="lazy" /><figcaption>Official Stoneford top-down layered map preview generated via <code>generate2dmap</code>, separating ground tiles, props, shadows, and overhead canopy layers. Source: <a href="https://github.com/0x0funky/agent-sprite-forge" target="_blank" rel="noopener noreferrer">0x0funky/agent-sprite-forge</a>.</figcaption></figure>

<figure class="mfig"><img src="/images/agent-sprite-forge/official-godot-editor.avif" alt="Official screenshot of Agent Sprite Forge sprite sheets and metadata imported into the Godot editor" width="1200" height="711" loading="lazy" /><figcaption>Official Godot editor integration screenshot. Per <code>docs/known-limitations.md</code>, note that full interactive GUI verification across Godot, LDtk, Aseprite, Phaser, PixiJS, and Unity remains mostly parse-level (only verified that files load without syntax errors; five sets loaded in Godot 4.5.1 without a GUI window, not visually playtested inside a full scene). Source: <a href="https://github.com/0x0funky/agent-sprite-forge" target="_blank" rel="noopener noreferrer">0x0funky/agent-sprite-forge</a>.</figcaption></figure>

---

## 7. Verified Discrepancies, Caveats & Honest Limitations

Reading the source code, **CHANGELOG** (release history file), and `docs/known-limitations.md` side by side surfaces six concrete discrepancies and real-world limits worth knowing before adopting the pipeline:

1. **Outdated Badges & Copy in Official Visuals:** `src/playable/film-poster-en.webp` (used for the article cover) still displays a **`7K STARS`** badge from `v1.0.0`, while the repository sits at **`14,525` stars** (`2026-12-30`). Similarly, `src/banner.png` still reads `"Agent Skills for turning prompts into 2D GIFs & sprite sheets"`, predating playable HTML games, HD-2D battles, and living maps.
2. **Stale Language Count in `CHANGELOG.md`:** The `v1.1.2` entry mentions `"in all five languages"`, whereas `v1.2.1` added French and Vietnamese—bringing the repo to **7 README languages**.
3. **One-Day Date Offset on `v1.2.1`:** GitHub Releases reports `v1.2.1` published **`2026-12-29`** (pushed `2026-12-29T21:19:52Z`), while `CHANGELOG.md` dates both `v1.2.1` and `v1.2.0` as **`2026-12-30`** (timezone offset).
4. **`capabilities.json` Model Catalog vs Default Tiers (Plus Unverified Live APIs):** The catalog already lists `gpt-image-2.6-sunburst` / `gpt-image-2.6-flare` and `gemini-nano-banana-3` (verified `2026-12-27`) and marks `gpt-image-2` as retiring **`2027-02-10`**, yet default `tiers.image` mappings still point to `gpt-image-2.5-sunburst` and `gemini-3.1-flash-image` / `gemini-3-pro-image`. On `fal.ai`, image endpoints are **edit-only** (`generate: false`). Crucially, `capabilities.json` notes that **no live paid API call was executed by the author**—request schemas follow documentation only.
5. **Windows-Only Testing & Narrow Calibration (`docs/known-limitations.md`):**
   - Developed and measured on **Windows 11** (`RTX 4090`, Blender `5.2.5`, Chrome/Edge, Python `3.13`, `ffmpeg 8.0.1`). **Linux, macOS, Safari, Firefox, and real phones have not been tested.**
   - Engine outputs (Godot 4.3+, LDtk 1.5.3, Aseprite, Phaser, PixiJS, Unity) are mostly **parse-level verified** (only checked that files load without syntax errors; 5 sets loaded in Godot `4.5.1` without a GUI window, not visually playtested inside a full scene).
   - Video soft-matte (soft-edge green-screen removal), auto-despill (leftover green/blue color halo cleanup), and loop thresholds were tuned on **one real clip** (the Ryo clip). Flicker reaches **`3.6` flips/frame-pair** (pixel flips between consecutive frames), missing the **`2.0`** stretch goal.
   - `solid_forms.py` and `eight_ways.py` struggle with Grok-only image generation; Antigravity exhausted its image quota after 2 images in Task C; `living_idle.py` has not yet been tested end-to-end by a fresh agent.
6. **External Game License Boundary:** [*HUNDRED BONES* (`bones.suixu.ai`)](https://bones.suixu.ai/?lang=en&from=readme-en) is a **proprietary** showcase—its code and art are **not** in the repo and **not** covered by the MIT license.

---

## 8. Quick Start: Installing the Five Skills

Pick whichever coding agent you already use—no paid API keys are required if you rely on local CLI subscriptions (`route_media.py` handles Tier 2 automatically):

```bash
# Step 1: Install via Antigravity CLI (~/.agents/skills)
git clone --depth 1 https://github.com/0x0funky/agent-sprite-forge.git
cp -r agent-sprite-forge/skills/* ~/.agents/skills/

# Step 2: Verify available tools, local CLIs, and API keys
python3 ~/.agents/skills/generate2dmedia/scripts/forge_doctor.py
```

For **Claude Code**, add the repository as a plugin marketplace (via `.claude-plugin/marketplace.json`). For **Codex** or **Grok**, copy or symlink (create a directory shortcut) the five folders under `skills/` into your agent's skill directory, install Python 3.10+ dependencies and **FFmpeg**, and optionally install Blender 4.2+ (free 3D rendering software) only if you plan to render Blender-lit HD-2D boss battle pages.

---

## 9. Glossary of Key Terms & Acronyms

| Term / Acronym | Plain-Language Meaning |
| --- | --- |
| **Agent Skill / `SKILL.md`** | A modular folder of instructions and helper scripts loaded on demand by an AI coding assistant. |
| **ACP** | Agent Client Protocol — interactive mode used by Grok CLI to generate video clips. |
| **API / CLI** | Application Programming Interface (remote web service) / Command-Line Interface (terminal tool). |
| **Chroma Key / Auto-Despill** | Background color removal (green/blue screen) and cleanup of leftover color halos on sprite edges. |
| **FK / 2-bone IK** | Forward / Inverse Kinematics — rigging math that moves character limbs by angles or target positions. |
| **GIF / PNG / JPEG / WebM / MP4** | Common image and video formats (animated preview, lossless still, compressed photo, transparent web video, mobile-friendly video). |
| **HD-2D** | Visual style blending 2D pixel-art sprites with modern 3D lighting, depth, and shadows. |
| **Hi-bit** | High-detail modern pixel art with richer colors and shading than classic 8-bit/16-bit sprites. |
| **JSON / JSONL / JSON Schema** | Structured plain-text data, one-record-per-line log format, and formal data-format validation rules. |
| **LDtk / Aseprite / Godot / Tiled** | Popular indie 2D game tools: level editors (LDtk, Tiled), pixel-art editor (Aseprite), and game engine (Godot). |
| **MiB** | Mebibyte — binary memory unit equal to `1,048,576` bytes (`1,024 KiB`). |
| **Normal Map** | Invisible directional bump texture that lets dynamic 3D/2D lights shade a flat sprite realistically. |
| **OKLab** | Perceptually uniform color space where math distance matches how human eyes judge color differences. |
| **QA / PR / MIT** | Quality Assurance (automated/manual checks), Pull Request (code contribution), and MIT permissive open-source license. |
| **SHA-256** | Cryptographic file fingerprint used to verify outputs haven't changed. |
| **Sprite Sheet / Stacking** | Single image grid holding all animation frames / layering flat slices to fake 3D rotation. |

<p class="mfig-source-note"><span class="mfig-source-label">ALL PRIMARY SOURCES</span> <a href="https://github.com/0x0funky/agent-sprite-forge" target="_blank" rel="noopener noreferrer">0x0funky/agent-sprite-forge (GitHub)</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/skills/generate2dsprite/SKILL.md" target="_blank" rel="noopener noreferrer">generate2dsprite/SKILL.md</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/skills/video2dsprite/SKILL.md" target="_blank" rel="noopener noreferrer">video2dsprite/SKILL.md</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/skills/generate2dmap/SKILL.md" target="_blank" rel="noopener noreferrer">generate2dmap/SKILL.md</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/skills/generate2dmedia/SKILL.md" target="_blank" rel="noopener noreferrer">generate2dmedia/SKILL.md</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/skills/codeart2d/SKILL.md" target="_blank" rel="noopener noreferrer">codeart2d/SKILL.md</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/docs/which-ai.md" target="_blank" rel="noopener noreferrer">Which AI? (docs/which-ai.md)</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/docs/known-limitations.md" target="_blank" rel="noopener noreferrer">Known Limitations (docs/known-limitations.md)</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/docs/routes-and-keys.md" target="_blank" rel="noopener noreferrer">Routes & Keys (docs/routes-and-keys.md)</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/docs/tools.md" target="_blank" rel="noopener noreferrer">Tools & Requirements (docs/tools.md)</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/releases/tag/v1.2.1" target="_blank" rel="noopener noreferrer">Release v1.2.1</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/releases/tag/v1.2.0" target="_blank" rel="noopener noreferrer">Release v1.2.0</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/releases/tag/v1.1.2" target="_blank" rel="noopener noreferrer">Release v1.1.2</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/releases/tag/v1.1.0" target="_blank" rel="noopener noreferrer">Release v1.1.0</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/releases/tag/v1.0.0" target="_blank" rel="noopener noreferrer">Release v1.0.0</a> · <a href="https://github.com/patch-gg/pixelfx" target="_blank" rel="noopener noreferrer">patch-gg/pixelfx</a> · <a href="https://github.com/rehan-remade/hollow-crown" target="_blank" rel="noopener noreferrer">rehan-remade/hollow-crown</a> · <a href="https://www.spritefusion.com/pixel-art-vfx" target="_blank" rel="noopener noreferrer">Sprite Fusion Pixel Art VFX</a> · <a href="https://arxiv.org/abs/2302.05543" target="_blank" rel="noopener noreferrer">Adding Conditional Control to Text-to-Image Diffusion Models</a> · <a href="https://bones.suixu.ai/?lang=en&from=readme-en" target="_blank" rel="noopener noreferrer">HUNDRED BONES</a> · <a href="https://asf.suixu.ai/?from=readme-en" target="_blank" rel="noopener noreferrer">Agent Sprite Forge Browser Waitlist</a> · <a href="https://ffmpeg.org/" target="_blank" rel="noopener noreferrer">FFmpeg</a></p>
