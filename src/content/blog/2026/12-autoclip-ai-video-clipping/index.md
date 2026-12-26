---
title: "AutoClip (v1.8.3): Local-First AI Video Clipping, Zero-API-Key MCP Workflow, and Single-Process Architecture"
description: "An engineering breakdown of zhouxiaoka/autoclip v1.8.3: Tauri v2 + Python/FastAPI/SQLite single-process design, AutoMotion Beta, local Whisper and SenseVoice ASR, two official Agent Skills, the zero-API-key MCP split workflow, and empirical cost-per-video records."
pubDate: 2026-12-26T14:50:00+01:00
category: "AI Agents"
tags: ["AutoClip", "Video Editing", "MCP", "Agent Skills", "FFmpeg", "Whisper", "Local-First"]
featured: false
author: "Alex.Hsiao"
readTime: "10 min read"
cardImage: "./cover.webp"
cardImageAlt: "AutoClip v1.8.3 editorial cover featuring the official app icon and Studio editor showing 9:16 vertical speaker framing and caption templates"
---

# AutoClip (v1.8.3): Local-First AI Video Clipping, Zero-API-Key MCP Workflow, and Single-Process Architecture

Released on **December 25, 2026**, **`AutoClip` `v1.8.3`** (`zhouxiaoka/autoclip`, `25,144` stars and `3,095` forks on GitHub as of December 26, 2026) is an open-source, MIT-licensed desktop application, Dockerized web stack, **CLI** (Command-Line Interface), and **MCP** (Model Context Protocol) server designed to turn long-form videos, podcasts, and live stream replays into publish-ready short-form clips. Positioned as an open-source, subscription-free alternative to OpusClip, AutoClip runs video decoding, speaker reframing, caption burning, and rendering **locally on your machine** while giving developers and AI coding agents two official **Agent Skills** and a **zero-API-key split workflow** that reuses an existing Claude Code, Cursor, or Codex subscription for highlight selection.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/zhouxiaoka/autoclip" target="_blank" rel="noopener noreferrer">zhouxiaoka/autoclip Repository</a> · <a href="https://github.com/zhouxiaoka/autoclip/releases/tag/v1.8.3" target="_blank" rel="noopener noreferrer">AutoClip Desktop v1.8.3 Release</a> · <a href="https://github.com/zhouxiaoka/autoclip/blob/main/skills/autoclip/SKILL.md" target="_blank" rel="noopener noreferrer">Skill: autoclip (SKILL.md)</a> · <a href="https://github.com/zhouxiaoka/autoclip/blob/main/skills/template-cloner/SKILL.md" target="_blank" rel="noopener noreferrer">Skill: template-cloner (SKILL.md)</a> · <a href="https://pypi.org/project/autoclip-mcp/" target="_blank" rel="noopener noreferrer">PyPI: autoclip-mcp</a></p>

<figure class="mfig">
  <img src="/images/autoclip/official-autoclip-icon.avif" alt="Official AutoClip desktop application icon featuring a monochrome serif A monogram on a black rounded square" width="256" height="256" loading="lazy" />
  <figcaption>Figure 1 — Official AutoClip application icon (<code>src-tauri/icons/icon.png</code>). While AutoClip itself is MIT-licensed, optional third-party speech-recognition model weights such as <a href="https://huggingface.co/FunAudioLLM/SenseVoiceSmall" target="_blank" rel="noopener noreferrer">SenseVoiceSmall</a> carry their own licenses. Source: <a href="https://github.com/zhouxiaoka/autoclip" target="_blank" rel="noopener noreferrer">zhouxiaoka/autoclip</a>.</figcaption>
</figure>

---

## 1. Plain-Language Primer: Key Terms & Acronyms

Because AutoClip combines desktop packaging, media encoding, speech recognition, and agentic tool orchestration, here is a quick reference for the technical terms used in this guide:

| Term / Acronym | Plain-Language Meaning in AutoClip |
| :--- | :--- |
| **API** (Application Programming Interface) | A programmatic interface that lets software components communicate; AutoClip exposes local HTTP endpoints so the UI, CLI, and agents can trigger jobs. |
| **ASR** (Automatic Speech Recognition) | Speech-to-text transcription that turns spoken audio into timestamped text using Whisper, SenseVoiceSmall, or cloud models. |
| **SRT** (SubRip Subtitle) | A plain-text subtitle format storing numbered cues and `HH:MM:SS,mmm` timestamps; AutoClip accepts existing SRTs as a fast path to skip ASR. |
| **LLM** (Large Language Model) | The language model that scores transcript segments, extracts 2–3 second hooks, and writes post titles, captions, and tags. |
| **MCP** (Model Context Protocol) | An open standard allowing AI coding agents (Claude Code, Cursor, Codex, OpenCode) to call local tools such as `prepare_media` and `render_from_plan`. |
| **FFmpeg / `ffprobe`** | Open-source command-line media engine bundled statically inside AutoClip for decoding, cropping, subtitle burning, and hardware-accelerated encoding. |
| **Tauri v2** | A lightweight Rust-based desktop shell that wraps a React/Vite web frontend and supervises the bundled Python backend without shipping Chromium. |
| **FastAPI & SQLite** | Python's asynchronous HTTP API framework paired with an embedded single-file relational database (`autoclip.db`), eliminating external queue brokers. |
| **SAR 1:1** (Sample Aspect Ratio 1:1) | Square-pixel video metadata that guarantees exact `1080×1920` vertical exports without unintended stretching across social platforms. |
| **DMG** (Apple Disk Image) | Standard macOS installer archive format distributed for Apple Silicon Macs (`AutoClip.Desktop_1.8.3_aarch64.dmg`). |
| **SmartScreen** | Microsoft Defender's Windows reputation warning triggered when running unsigned installers (`x64-setup.exe`). |
| **PyPI & `uvx`** | **PyPI** is the Python Package Index hosting `autoclip-mcp`; **`uvx`** runs a PyPI package in an isolated temporary environment without global installation. |
| **VAD** (Voice Activity Detection) | Algorithms (`webrtcvad` / FSMN-VAD) that detect speech boundaries versus silence to improve transcription timing and cut points. |
| **ONNX** (Open Neural Network Exchange) | Portable inference format used for AutoClip's bundled local vision/segmentation models powering 3-layer depth caption templates. |
| **Docker** | A container runtime used to package AutoClip's web stack (frontend, backend, and FFmpeg) for self-hosted Linux and Intel Mac deployments. |

---

## 2. Positioning & What's New in `v1.8.3`

AutoClip accepts three input classes—**local video files** (`.mp4`, `.mkv`, etc.), **HTTPS links** (YouTube and Bilibili via `yt-dlp`), and **live stream replays** (**OBS** [Open Broadcaster Software] local recordings, Twitch, YouTube, Kick, and Discord)—and targets **seven platform output IDs**: `tiktok`, `youtube_shorts`, `instagram_reels`, `youtube_long` (requires clips `>= 180s`), `douyin`, `xiaohongshu`, and `bilibili`. Each generated clip ships with reframed video (`9:16` vertical or original `16:9`), burned-in or translated captions, a cover image (free local layout by default or optional AI image generation), post copy/tags, and exportable ZIP publish kits.

The project is currently **solo-maintained** with async community support via GitHub Issues and Discussions, and its README lists **21 UI languages** (including English, Traditional Chinese, Simplified Chinese, Japanese, Korean, Spanish, French, and German).

### Release `v1.8.3` Highlights (December 25, 2026)

- **AutoMotion Beta (first release):** Adds background dynamic visual enhancement that defaults to **`top1`** (switchable across `Top 1 / All / Off` in Preferences). It supports one-click in-place optional `framing/packaging` component installation, preserves the 1.8-second brand outro, leaves the original clip untouched, and exports/publishes whichever variant is currently active (**WYSIWYG** — What You See Is What You Get).
- **Publishability P0/P1 updates:** Switches the Chinese default template to clean full-bleed `classic` / `interview_zh` cropping (**SAR 1:1**, exact `1080×1920`), adds Simplified Chinese punctuation injection for Whisper `auto`, introduces subtitle-reusing **`POST /rescreen`** (**Refresh Batch** plus 5 angle quick-picks), brings Editorial v2 **2–3s hook-first ranking**, and improves `cinema` English phrase splitting.
- **Targeted feedback fixes:** Resolves a headline input space bug (`#1375`), fixes Editorial v2 wrapped `payoff_quote` truncation (`#1388`), and separates YouTube `source_blocked` anti-bot errors from AI provider errors with a one-click local upload fallback (`#1399`).

<figure class="mfig">
  <img src="/images/autoclip/official-studio-editor.avif" alt="AutoClip Studio editor screenshot showing a 9:16 reframed vertical clip preview alongside Classic, Editorial, and Street template selectors" width="1280" height="800" loading="lazy" />
  <figcaption>Figure 2 — Official AutoClip Studio editor UI (v1.7 series screenshot) illustrating 9:16 vertical speaker framing, timeline trimming, and template switching between <code>Classic</code>, <code>Editorial</code>, and <code>Street</code>. Source: <a href="https://github.com/zhouxiaoka/autoclip" target="_blank" rel="noopener noreferrer">zhouxiaoka/autoclip</a> (<code>docs/images/v1.7/en-studio.webp</code>).</figcaption>
</figure>

---

## 3. Local-First Single-Process Architecture

Many self-hosted video pipelines force users to run **Redis** (in-memory message broker), **Celery** (distributed task queue), **Flower** (queue monitor UI), PostgreSQL, and a separate media worker before clipping a single file. AutoClip takes the opposite approach: a **single-process local-first architecture** that keeps operational overhead minimal while still supporting durable background job queues and crash recovery.

<figure class="mfig">
  <img src="/images/autoclip/fig01-pipeline-and-mcp.en.svg" alt="Architecture diagram of AutoClip comparing its single-process local-first stack (Tauri v2, React, FastAPI, SQLite, FFmpeg, ONNX) against the zero-API-key MCP split workflow" width="600" height="840" loading="lazy" />
  <figcaption>Figure 3 — AutoClip's single-process local-first architecture (Tauri v2 desktop shell or Docker stack with FastAPI, SQLite, portable Python, and static FFmpeg) alongside the zero-API-key MCP split workflow (<code>prepare_media</code> → host agent plans from SRT → <code>render_from_plan</code>). Diagram compiled from <a href="https://github.com/zhouxiaoka/autoclip/blob/main/docs/MCP.en.md" target="_blank" rel="noopener noreferrer">docs/MCP.en.md</a> and <a href="https://github.com/zhouxiaoka/autoclip" target="_blank" rel="noopener noreferrer">zhouxiaoka/autoclip</a>.</figcaption>
</figure>

### Layer-by-Layer Breakdown

| Layer | Technologies Used | Design Role |
| :--- | :--- | :--- |
| **Desktop Shell** (`src-tauri/`) | **Tauri v2** (Rust), deep-link `autoclip://`, minisign auto-updater | Bundles portable Python and static FFmpeg so macOS and Windows users need zero runtime prerequisites. |
| **Frontend** (`frontend/`) | React `18.2`, TypeScript `5.2`, Vite `5`, Ant Design `5.12`, Tailwind CSS `4.1`, Zustand `4.4`, React Router `7.18` | Studio editor, live replay scanner, weekly publishing calendar, template gallery, and 21-language `i18next` UI. |
| **Backend API** (`backend/`) | Python `>=3.11`, **FastAPI** `0.141.1`, Uvicorn `0.52.4`, SQLAlchemy `2.0.52`, Alembic `1.19.2`, Pydantic `2.13.5` | Serves REST + WebSocket APIs, manages pipeline stages, and exposes both CLI (`cli.py`) and MCP server (`mcp_server.py`). |
| **Database & Queue** | **SQLite** (`sqlite:///./data/autoclip.db`) | Durable batch queueing, crash recovery, and bounded thread-pool execution — **zero Redis, Celery, or Flower required**. |
| **Media & Local ML** | Static **FFmpeg / `ffprobe`** (Apple Silicon HW encode), `yt-dlp`, `pysrt`, `webrtcvad-wheels`, Pillow, ONNX models | Video download, audio/VAD slicing, speaker reframing, depth-layer compositing, and `SAR 1:1` MP4 rendering. |

### Platform Distribution & Code-Signing Caveat

| Platform | Distribution | Signing / Installation Note |
| :--- | :--- | :--- |
| **macOS (Apple Silicon)** | `brew install --cask autoclip` or `AutoClip.Desktop_1.8.3_aarch64.dmg` | **Signed and notarized** with an Apple Developer ID (`v1.7.3+`); opens cleanly without Gatekeeper overrides. |
| **Windows 10/11 (x64)** | `AutoClip.Desktop_1.8.3_x64-setup.exe` | **Currently unsigned** — triggers a **Windows SmartScreen** warning (*More info → Run anyway*). Tracked upstream in issue `#119` (see [`CODE_SIGNING.md`](https://github.com/zhouxiaoka/autoclip/blob/main/docs/CODE_SIGNING.md)). |
| **Intel Mac & Linux** | Docker Compose or CLI / MCP (`uvx autoclip-mcp`) | No native desktop installer is published; use the self-hosted web stack or headless agent integration. |

---

## 4. Pipeline, Templates, and Supported AI / ASR Providers

AutoClip separates **connection credentials** from **task bindings** (`analysis`, `vision`, `cover`, and `ASR`) inside `<data_dir>/ai-model-settings.json` using atomic writes. It supports dynamic model discovery (`POST /settings/ai-models/discover`) and capability lookups via `models.dev` (cached 24 hours) and Ollama's `/api/show`.

### Supported Model & Speech-to-Text Providers

| Category | Options Supported | Notes & Trade-Offs |
| :--- | :--- | :--- |
| **Cloud LLM Providers** | `dashscope` (Alibaba Qwen, CN & intl), `openai` (or any OpenAI-compatible base URL), `gemini`, `deepseek`, `seed` (Volcengine Ark), `kimi`, `glm`, `grok`, `infistar`, `api88`, `apimart` | Used for single-pass highlight scoring, hook selection, translation, and post copy generation. |
| **Local LLM Providers** | **`ollama`** (`http://localhost:11434/v1`) and **`lmstudio`** | Keeps transcript text entirely on-device; quality depends on the local model size and context window. |
| **Existing Subtitles (Fast Path)** | Author-uploaded `.srt` or platform captions | **0 min ASR time** — skips transcription completely and proceeds directly to highlight scoring. |
| **Local ASR: `faster-whisper`** | Downloaded to `whisper-models/hub` (`huggingface.co` with automatic `hf-mirror.com` fallback) | Zero audio leaves the machine; `AUTOCLIP_WHISPER_MODEL_SOURCE` controls the download mirror. |
| **Local ASR: `SenseVoiceSmall`** | Optional **FunASR `1.3.14`** + **FSMN-VAD** in an isolated Python subprocess (`sensevoice/runtime`) | Strict word-level timestamps (`.words.json`) across ZH, Yue, EN, JA, KO, and auto-detect. Runs on 2 CPU threads; **~5.8 GB installed on Windows** (`>=8 GB` disk recommended). |
| **Cloud ASR** | e.g., Alibaba DashScope `qwen-audio-3.1-asr-flash` | 8-way parallel upload in official benchmark notes; fastest on 2–3 hour videos, though audio leaves the machine. |
| **Direct Publishing** | Bilibili or **[Upload-Post](https://www.upload-post.com)** (`UPLOAD_POST_API_KEY` / `UPLOAD_POST_USER`) | Supports TikTok, Instagram, YouTube Shorts, X, and scheduled weekly calendars. |

### Built-In Styles, Depth Templates & Style Cloner

AutoClip ships **five built-in styles** (`editorial`, `street`, `news`, `cinema`, and `classic`) plus a hot-updatable **template catalog** (the README links `100+ Free Styles` on [`autoclip.tv/en/templates/`](https://autoclip.tv/en/templates/), while `skills/autoclip/SKILL.md` references **370+** dynamic templates including local 3-layer ONNX depth templates such as `depth_billboard`, `depth_zen`, `depth_chapter_num`, `depth_neon_glow`, and `depth_card_peek`). For multi-speaker podcasts and interviews, vertical reframing combines speaker tracking (`crop` / `podcast` / `interview`) with a `fit` fallback for duo wide shots (`blur` or `bars` backgrounds).

With **Style Cloner** (`TemplateSpec v2`), users can feed a reference video or screenshot and reverse-engineer its visual layout, typography, and color framing into a portable `.autoclip-style.zip` template pack.

<figure class="mfig">
  <img src="/images/autoclip/official-clip-results.avif" alt="AutoClip finished clip results gallery displaying three rendered vertical short-form videos with Download, Publish, and Edit actions" width="1280" height="800" loading="lazy" />
  <figcaption>Figure 4 — Official AutoClip results gallery (v1.7 series screenshot) showing three completed vertical Shorts ready for local download, editing, or direct publishing. Source: <a href="https://github.com/zhouxiaoka/autoclip" target="_blank" rel="noopener noreferrer">zhouxiaoka/autoclip</a> (<code>docs/images/v1.7/en-results.webp</code>).</figcaption>
</figure>

---

## 5. First-Class MCP Server & Two Official Agent Skills

Rather than treating AI agents as an afterthought, AutoClip publishes a PyPI package ([`autoclip-mcp`](https://pypi.org/project/autoclip-mcp/)), a **Claude Code plugin manifest** ([`.claude-plugin/plugin.json`](https://github.com/zhouxiaoka/autoclip/blob/main/.claude-plugin/plugin.json)), an **MCP config** ([`.mcp.json`](https://github.com/zhouxiaoka/autoclip/blob/main/.mcp.json) running `uvx autoclip-mcp` and forwarding `AUTOCLIP_API_KEY` from the environment rather than tool arguments), and **two official Agent Skills**:

| Official Agent Skill | Direct Links | What It Automates |
| :--- | :--- | :--- |
| **`autoclip`** | [Repository](https://github.com/zhouxiaoka/autoclip) · [`skills/autoclip/SKILL.md`](https://github.com/zhouxiaoka/autoclip/blob/main/skills/autoclip/SKILL.md) | End-to-end URL or local video clipping → reframed videos, covers, post copy, and ZIP publish kits, including the **zero-API-key split workflow**. |
| **`template-cloner`** | [Repository](https://github.com/zhouxiaoka/autoclip) · [`skills/template-cloner/SKILL.md`](https://github.com/zhouxiaoka/autoclip/blob/main/skills/template-cloner/SKILL.md) | 5-step loop extracting reference frames (`scripts/template_cloner.py extract-ref`), analyzing 7 visual dimensions into `TemplateSpec v2`, validating safety contracts, and hot-installing locally. |

### The Zero-API-Key Split Workflow

Normally, an AI video clipper requires a separate LLM API key for highlight detection. AutoClip's `autoclip` Skill and MCP server expose a **two-step split workflow** that delegates highlight reasoning directly to your host coding agent (Claude Code, Cursor, Codex, or OpenCode):

1. **Ingest (`prepare_media` / `autoclip ingest`):** Downloads or reads the video and produces a timestamped `.srt` transcript locally (reusing existing captions or running local Whisper / SenseVoice).
2. **Plan (Host Agent):** Your agent reads the SRT directly inside your existing subscription context and writes a structured `plan.json` containing clip boundaries, hooks, titles, and chosen styles.
3. **Render (`render_from_plan` / `autoclip render --plan plan.json`):** AutoClip executes local FFmpeg reframing, caption burning, cover layout, and ZIP publish-kit export — **with zero external LLM API key required**.

Alongside `prepare_media`, `render_from_plan`, and `check_environment`, the MCP server exposes `get_version`, `list_styles`, `start_quick_output`, `list_recordings`, `get_quick_output_status`, and `cancel_job`, plus five built-in MCP prompt recipes: `clip_obs_gaming_highlights`, `clip_podcast_to_shorts`, `clip_zero_api_key`, `clone_viral_style`, and `batch_repurpose_folder`.

---

## 6. Quickstart: Desktop, MCP/CLI, and Docker

### Agent Skill, MCP Server, and CLI

```bash
# Add the MCP server to Claude Code
claude mcp add autoclip -- uvx autoclip-mcp

# Install the Agent Skills (Claude Code / Cursor / Codex / OpenCode)
npx skills add zhouxiaoka/autoclip

# Or run the CLI directly via PyPI / uvx
pip install autoclip-mcp
autoclip --version
autoclip produce talk.mp4 --srt talk.srt --platform tiktok --portrait-style podcast --json
autoclip outputs PROJECT_ID --export-kits
```

### Self-Hosted Docker Stack (Linux / Intel Mac)

```bash
git clone https://github.com/zhouxiaoka/autoclip.git
cd autoclip
cp env.example .env
mkdir -p data logs uploads
docker compose build
docker compose run --rm --no-deps --user root --entrypoint sh autoclip -c 'chown -R autoclip:autoclip /app/data /app/logs /app/uploads'
docker compose up -d
```

Once running, the Web UI listens on `http://localhost:3000`, the API docs on `http://localhost:8000/docs`, and the health endpoint on `http://localhost:8000/api/v1/health/`. By default, Docker binds strictly to **`127.0.0.1`** (`${AUTOCLIP_BIND_HOST:-127.0.0.1}`). If you expose the stack on a LAN or public network, set `AUTOCLIP_BIND_HOST=0.0.0.0`, configure `AUTOCLIP_ALLOWED_HOSTS` (for DNS-rebinding protection), and define a strong `AUTOCLIP_API_TOKEN` — without it, non-loopback requests to `/api/v1/settings/*` return HTTP `403`.

---

## 7. Empirical Timing & LLM Cost Records (`docs/COST_PER_VIDEO.md`)

AutoClip publishes empirical single-run operational records in [`docs/COST_PER_VIDEO.md`](https://github.com/zhouxiaoka/autoclip/blob/main/docs/COST_PER_VIDEO.md), recorded on **October 1, 2026** on an **Apple Silicon Mac** using text LLM `qwen-plus` (estimated at `¥0.8/M` input tokens and `¥2/M` output tokens).

> **Important methodological caveat:** These figures are **non-standardized historical single-run operational records**, *not* a controlled cross-tool benchmark against OpusClip or other competitors. Different videos, clip counts, and pipeline settings were used, and the **estimated LLM cost excludes cloud ASR, vision models, AI cover image generation, and publishing services**. No standardized precision/recall benchmark for highlight quality is published.

<figure class="mfig">
  <img src="/images/autoclip/fig02-cost-per-video-records.en.svg" alt="Chart of AutoClip empirical single-run timing and estimated text-LLM cost records across four long-form videos from docs/COST_PER_VIDEO.md" width="600" height="650" loading="lazy" />
  <figcaption>Figure 5 — Non-standardized single-run operational records from <code>docs/COST_PER_VIDEO.md</code> (measured 2026-10-01 on Apple Silicon with <code>qwen-plus</code>). Note that reported LLM costs exclude cloud ASR, vision models, AI cover generation, and publishing services. Source: <a href="https://github.com/zhouxiaoka/autoclip/blob/main/docs/COST_PER_VIDEO.md" target="_blank" rel="noopener noreferrer">docs/COST_PER_VIDEO.md</a>.</figcaption>
</figure>

### Pipeline Evolution (4 Real Videos, Local Whisper `base`)

| Video | Duration | Pipeline | Total Time | Clips → Auto-Made | LLM Calls | Tokens (in / out) | Est. LLM Cost |
| :--- | :--- | :--- | ---: | :--- | ---: | :--- | ---: |
| MrBeast (EN → TikTok) | 2h 06m | Old | **65 min** | 33 → 33 | 194 | 531K / 106K | ¥0.64 |
| Karpathy (EN → Douyin) | 2h 26m | Transitional | 34 min | 25 → 25 | 53 | 143K / 25K | ¥0.16 |
| Jensen Huang (EN → Xiaohongshu) | 1h 43m | **New** (author subs) | **7.5 min** | 21 → 10 | 34 | 77K / 12K | **¥0.09** |
| TIM × Luo Yonghao (ZH → Douyin) | 2h 52m | New (no subs, Whisper) | 29.5 min | 18 → 10 | 32 | 222K / 11K | ¥0.20 |

Two practical takeaways stand out from the stage breakdown in `docs/COST_PER_VIDEO.md`:

- **Existing subtitles eliminate the biggest bottleneck:** On the 1h 43m Jensen Huang video with author subtitles, download took ~1 min, **ASR took 0 min**, highlight picking took 25s (2 LLM calls), refine/framing/packaging took ~2.5 min, and hardware-accelerated rendering (10 clips) took 3 min (**7.5 min total**).
- **Local Whisper dominates uncaptioned long-form runs:** On the 2h 52m TIM × Luo Yonghao video without subtitles, **local Whisper ASR consumed 23 min** out of the 29.5 min total. In a separate 9-video cloud ASR regression set (`qwen-audio-3.1-asr-flash`, 8-way parallel upload), typical 2–3 hour cloud ASR dropped to 2.5–4 min (bringing TIM × Luo Yonghao's ASR step down to **3.6 min**), with total end-to-end times spanning **4.5 min** (Stallone × NYT, 1h 17m, 5 clips, ¥0.02 LLM) to **22.4 min** (Neumann × DOAC, 2h 15m, 20 clips, ¥0.17 LLM — an outlier due to an 889s ASR wait). Each platform auto-produces up to the top **10** eligible clips, keeping the rest as on-demand candidates.

---

## 8. When AutoClip Fits — and When to Be Careful

AutoClip is a compelling engineering choice if you want **local-first video processing**, predictable **zero-subscription** ownership, **Docker or Tauri v2 simplicity** (no Redis/Celery stack), or tight **Claude Code / Cursor / Codex automation** via MCP and `SKILL.md`. On the other hand, keep three operational realities in mind before rolling it out to a team:

1. **Windows installer signing:** Windows x64 (`x64-setup.exe`) is still unsigned and displays a SmartScreen warning (issue `#119`), whereas Apple Silicon macOS builds are notarized.
2. **Solo maintenance & third-party weights:** The repository is maintained by a single author with async issue support, and optional local ASR weights (like `SenseVoiceSmall`) carry separate licenses and substantial disk footprints (`~5.8 GB` installed on Windows).
3. **Platform anti-bot friction:** Downloading directly from YouTube can hit `source_blocked` challenges (which `v1.8.3` now separates cleanly from AI provider errors with a one-click local upload fallback).

<p class="mfig-source-note"><span class="mfig-source-label">VERIFIED PRIMARY SOURCES</span> <a href="https://github.com/zhouxiaoka/autoclip" target="_blank" rel="noopener noreferrer">zhouxiaoka/autoclip</a> · <a href="https://github.com/zhouxiaoka/autoclip/releases/tag/v1.8.3" target="_blank" rel="noopener noreferrer">v1.8.3 Release Notes</a> · <a href="https://github.com/zhouxiaoka/autoclip/blob/main/skills/autoclip/SKILL.md" target="_blank" rel="noopener noreferrer">skills/autoclip/SKILL.md</a> · <a href="https://github.com/zhouxiaoka/autoclip/blob/main/skills/template-cloner/SKILL.md" target="_blank" rel="noopener noreferrer">skills/template-cloner/SKILL.md</a> · <a href="https://github.com/zhouxiaoka/autoclip/blob/main/.claude-plugin/plugin.json" target="_blank" rel="noopener noreferrer">.claude-plugin/plugin.json</a> · <a href="https://github.com/zhouxiaoka/autoclip/blob/main/.mcp.json" target="_blank" rel="noopener noreferrer">.mcp.json</a> · <a href="https://github.com/zhouxiaoka/autoclip/blob/main/docs/MCP.en.md" target="_blank" rel="noopener noreferrer">docs/MCP.en.md</a> · <a href="https://github.com/zhouxiaoka/autoclip/blob/main/docs/DOCKER.en.md" target="_blank" rel="noopener noreferrer">docs/DOCKER.en.md</a> · <a href="https://github.com/zhouxiaoka/autoclip/blob/main/docs/AI_MODEL_CONFIGURATION.md" target="_blank" rel="noopener noreferrer">docs/AI_MODEL_CONFIGURATION.md</a> · <a href="https://github.com/zhouxiaoka/autoclip/blob/main/docs/COST_PER_VIDEO.md" target="_blank" rel="noopener noreferrer">docs/COST_PER_VIDEO.md</a> · <a href="https://github.com/zhouxiaoka/autoclip/blob/main/docs/CODE_SIGNING.md" target="_blank" rel="noopener noreferrer">docs/CODE_SIGNING.md</a> · <a href="https://github.com/zhouxiaoka/autoclip/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">MIT LICENSE</a> · <a href="https://pypi.org/project/autoclip-mcp/" target="_blank" rel="noopener noreferrer">PyPI: autoclip-mcp</a> · <a href="https://autoclip.tv/en/" target="_blank" rel="noopener noreferrer">autoclip.tv/en/</a> · <a href="https://autoclip.tv/en/templates/" target="_blank" rel="noopener noreferrer">Free Styles Gallery</a> · <a href="https://huggingface.co/FunAudioLLM/SenseVoiceSmall" target="_blank" rel="noopener noreferrer">SenseVoiceSmall Model Card</a> · <a href="https://www.upload-post.com" target="_blank" rel="noopener noreferrer">Upload-Post</a></p>
