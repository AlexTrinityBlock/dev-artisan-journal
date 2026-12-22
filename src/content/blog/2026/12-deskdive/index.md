---
title: "DeskDive v0.4.2: A Native Rust Open-Source Alternative to OpenAI Skydive"
description: "Inside DeskDive v0.4.2, the native Rust alternative to OpenAI Skydive: 4-layer architecture, 5-role model router, safety gates, benchmarks, and MCP setup."
pubDate: 2026-12-22T14:55:00+01:00
category: "AI Agents"
featured: false
author: "Alex Trinity"
readTime: "9 min read"
cardImage: "./cover.webp"
cardImageAlt: "Official dark hero artwork for DeskDive showing the native Rust desktop agent logo, a Chrome Excalidraw canvas, and a floating Running and Stop HUD pill"
tags: ["AI Agents", "Computer Use", "Rust", "OpenAI Skydive", "MCP", "Desktop Automation", "Open Source", "Wayland", "Agent Skills"]
keywords: ["DeskDive", "lymvista DeskDive", "DeskDive v0.4.2", "OpenAI Skydive alternative", "Rust computer use agent", "open source desktop automation", "5-role inference router", "DeskDive MCP", "desktop_observe", "desktop_act", "Agent Skill SKILL.md", "Linux Wayland capture", "KDE KWin ScreenShot2", "macOS ScreenCaptureKit", "Windows Win32 HUD", "Dexter-1-0.8B", "LiquidAI d1-2B", "strands-decider-E2B", "VLX-Decide-1.0-2B", "single-writer safety gate", "local Confirm gate", "fat-LTO Rust binary"]
---

# DeskDive v0.4.2: A Native Rust Open-Source Alternative to OpenAI Skydive

Most desktop **computer-use** agents ask developers to accept a heavy trade-off: bundle an Electron runtime, lock into one vendor subscription, or give up Linux entirely. **DeskDive** (`lymvista/DeskDive`, `v0.4.2` released December 21, 2026) takes the opposite approach. Written primarily in **Rust** (`edition 2024`, **MSRV** — minimum supported Rust version — `1.89+`) and dual-licensed under **`MIT OR Apache-2.0`**, it ships as a single fat-**LTO** (link-time optimization) stripped binary weighing roughly **`10–14 MiB`** across **Linux (X11 and Wayland), macOS, and Windows** — with no Electron shell, no bundled Chromium, and no mandatory **CUDA** (NVIDIA GPU compute) requirement.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCE</span> <a href="https://github.com/lymvista/DeskDive" target="_blank" rel="noopener noreferrer">DeskDive (lymvista/DeskDive)</a> · <a href="https://github.com/lymvista/DeskDive/releases/tag/v0.4.2" target="_blank" rel="noopener noreferrer">v0.4.2 Release</a> · <a href="https://github.com/lymvista/DeskDive/blob/main/skills/deskdive/SKILL.md" target="_blank" rel="noopener noreferrer">Built-in Agent Skill (skills/deskdive/SKILL.md)</a> · <a href="https://lymvista.github.io/DeskDive/" target="_blank" rel="noopener noreferrer">Official Site</a> · <a href="https://github.com/lymvista/DeskDive/blob/main/docs/benchmarks.md" target="_blank" rel="noopener noreferrer">Official Benchmarks (docs/benchmarks.md)</a> — All URLs verified HTTP 200 on December 22, 2026 (5,169 stars, 576 forks at fetch time).</p>

---

## 1. What DeskDive Is & Why Native Rust Matters

DeskDive is built as a lightweight, **bring-your-own-model** alternative to **OpenAI Skydive**. While Skydive ties computer use to proprietary ChatGPT desktop apps on macOS and Windows without Linux support, DeskDive exposes one unified `driver.rs` desktop contract across all three major operating systems and lets you plug in cloud **APIs** (application programming interfaces), local **Ollama** or OpenAI-compatible servers, or existing coding agents over **MCP** (Model Context Protocol).

| Dimension | DeskDive (`v0.4.2`) | OpenAI Skydive (as of Dec 20, 2026) |
| :--- | :--- | :--- |
| **License & Source** | Open source (`MIT OR Apache-2.0`) | Proprietary |
| **Runtime Footprint** | Single native Rust binary (`~10–14 MiB` stripped, fat-LTO) | Bundled inside ChatGPT desktop apps |
| **Electron / Chromium / CUDA** | None required for default operation | Vendor desktop app runtime |
| **Operating Systems** | Linux (X11 & Wayland), macOS (ARM64/x64), Windows 10/11 | macOS & Windows (no Linux) |
| **Pricing / Model Choice** | Free software; BYO API keys, local models, or zero-key MCP | Pro `$100–$500/mo`, Business Premium `$125/mo`, Plus/Business Standard 1 hr/wk promo until Jan 2, 2027 |
| **Safety Authority** | Local daemon lock, physical takeover pause, local-only `Confirm` gate | Vendor-managed runtime guardrails |

Because the core executable is compiled natively in Rust with `opt-level = "s"` (`opt-level = 3` for `image` and `tiny-skia`), `lto = "fat"`, `codegen-units = 1`, and `strip = "symbols"`, DeskDive avoids startup bloat and keeps desktop observation overhead down to single-digit milliseconds on X11. Optional GPU sidecars written in Python live separately under `engine/` so default installs stay lean.

---

## 2. Four-Layer Architecture

DeskDive separates user interfaces, safety enforcement, model routing, and OS drivers into four decoupled layers. That separation ensures a model hallucination, a crashing MCP client, or a slow network endpoint cannot bypass hardware takeover locks or silently approve sensitive desktop actions.

<figure class="mfig"><img src="/images/deskdive/fig01-four-layer-architecture.svg" alt="Monochrome four-layer architecture diagram of DeskDive showing Entry Points, Resident Daemon and Safety Gate, Five-Role Inference Router, and Four Unified Desktop Backends" width="960" height="460" loading="eager" /><figcaption>FIG 01 // DeskDive's four decoupled layers: entry points talk over local IPC v2 to a single-writer safety daemon, which routes inference across five swappable roles and drives one unified backend contract per OS.</figcaption></figure>

<figure class="mfig"><img src="/images/deskdive/official-how-it-works.avif" alt="Official DeskDive four-layer architecture diagram detailing entry points, resident daemon, five-role router, and desktop backends" width="1440" height="810" loading="lazy" /><figcaption>FIG 02 // Official architecture overview from the repository. <em>Version note:</em> this graphic prints <code>v0.4.0</code> and <code>18 cmds</code>, whereas <code>v0.4.2</code> includes a 19th CLI command (<code>register</code> / full command list below). Source: <a href="https://github.com/lymvista/DeskDive" target="_blank" rel="noopener noreferrer">lymvista/DeskDive</a>.</figcaption></figure>

### Layer 1 — Entry Points

- **`deskdive ui` (TUI — terminal user interface):** Includes a 3-step first-run wizard and a 4-view console (`1 Live`, `2 Models`, `3 Activity`, `4 System`) localized into **8 locales** (`en`, `zh-cn`, `ja`, `ko`, `es`, `pt-br`, `ru`, `de`), complete with narrow/79-column responsive layout and ASCII fallback.
- **19 CLI (command-line interface) commands (all accept `--json`):** `ui`, `run`, `daemon` (`start|stop|status|run|logs`), `session` (`status|pause|resume|stop|reset`), `record` (`start|status|stop`), `config` (`show|migrate`), `provider` (`list|add|edit|remove|route|test`), `credential` (`list|set|remove`), `connect`, `disconnect`, `mcp`, `uplink` (`list|prompt|cancel|steer|progress`), `memory` (`list|add|forget|edit|reload`), `self-check`, `doctor`, `usage`, `history`, `bench`, and `register` (plus global flags `--config <TOML>`, `--locale`, `--hud-style`, `--hud-anchor`, `--hud-scale`, `--skin`, and `--session <wayland|x11>`).
- **`deskdive mcp` (`stdio` — standard I/O — JSON-RPC server):** Exposes **6 MCP tools** — `desktop_observe`, `desktop_act`, `overlay_annotate`, `session_status`, `session_resume`, and `session_stop`.
- **5 local ACP (Agent Client Protocol) uplinks:** `deskdive uplink` auto-detects `codex-acp`, `claude-agent-acp`, `qwen --acp`, `gemini --acp`, and `qodercli --acp` on `PATH` so approval prompts route through DeskDive's native desktop card without extra API keys.
- **Native HUD (heads-up display) & tray:** A floating click-through Pill, Companion, or Tray-only overlay excluded from screenshot frames so the model never reads its own status chrome.

---

## 3. The Five-Role Inference Router

Rather than sending every screenshot, click, and verification check to one expensive frontier model, `[routing]` inside `deskdive.toml` (`version = 1`; legacy `v0.3` auto-loads and migrates via `deskdive config migrate`) splits work across **five swappable roles**. Only **`brain`** is required for standalone `deskdive run` sessions — MCP callers do not need a configured `brain` at all.

| Role | Default | Purpose | Optional Alternatives / Sidecars |
| :--- | :--- | :--- | :--- |
| **`speech`** | `"disabled"` | Optional voice input / realtime audio | `"passthrough"` (`gemini-4-live`, `qwen3.8-omni-flash-realtime`) |
| **`brain`** | *Required* | High-level planning & reasoning | DeepSeek, Anthropic, OpenAI / compat, Ollama, Gemini HTTP |
| **`decide`** | `"local"` | Deterministic routing / triage | `LiquidAI/d1-2B`, `strands-decider-E2B`, `VLX-Decide-1.0-2B`, SystemOne |
| **`motor`** | `"direct"` | Direct coordinate execution (zero CUDA) | `SteelmanLabs/Dexter-1-0.8B` (`engine/dexter/`) |
| **`verify`** | `"os"` | Instant OS predicate checks (zero CUDA) | `omlab/VLX-Decide-1.0-2B` (`engine/vlx/`) |

DeskDive deliberately avoids hidden stale model defaults on generic or local provider kinds (`openai`, `openai-compat`, `openai-responses`, `anthropic`, `gemini-http`, `ollama`, `openai-transcribe`, `cerebras`, `sglang-omni`, `openai-grounding`) — you must specify `model` explicitly. Only single-protocol official providers carry defaults (`deepseek-chat`, `gemini-4-live`, and `qwen3.8-omni-flash-realtime`).

```toml
# Minimal standalone deskdive.toml (version = 1; never put API keys here)
version = 1

[providers.local_vllm]
kind = "openai-compat"
endpoint = "http://127.0.0.1:8000/v1"
model = "my-model"

[routing]
speech = "disabled"
brain = "local_vllm"
decide = "local"
motor = "direct"
verify = "os"
```

Credentials are stored exclusively in environment variables or `~/.config/deskdive/env` with **`chmod 600`** permissions (owner read/write only) — never inside TOML files. Standard proxy variables (`HTTP_PROXY`, `HTTPS_PROXY`, `ALL_PROXY`, `NO_PROXY`) support both `http://` CONNECT and `socks5://` / `socks5h://`, and custom `http_headers` are never forwarded on proxy handshakes or WebSocket upgrades. Optional subsystems (`[recording]`, `[screenshots]`, `[watch]`, `[control.speech_eot]`) all default to **off**.

---

## 4. Safety Gate & Resident Daemon

Safety in DeskDive lives **outside the model**, inside the resident daemon (`src/daemon/`, `src/host/`, `src/control/`). Even if a prompt-injected web page tries to trick the model into clicking a destructive dialog, the daemon enforces deterministic authority rules.

<figure class="mfig"><img src="/images/deskdive/fig02-safety-gate-lifecycle.svg" alt="Monochrome lifecycle diagram of DeskDive's single-writer daemon, IPC v2 socket, input provenance classification, Calm 300 ms guard, physical takeover pause, and local Confirm gate" width="960" height="460" loading="lazy" /><figcaption>FIG 03 // Safety-gate lifecycle: every client passes through the single-writer lock and local IPC v2 before reaching <code>Owner</code>, <code>Authority</code>, <code>Gate</code>, and <code>Motion</code> checks.</figcaption></figure>

- **Single-writer lock:** `DesktopClaim` and `runtime.lock` guarantee only one active controller drives the desktop at a time.
- **Local IPC (inter-process communication) v2:** Uses a `0700` Unix domain socket (falling back cleanly to `$XDG_RUNTIME_DIR` or `/tmp/deskdive-<uid>-<hash>` when `$HOME` exceeds `SUN_LEN`) or a current-**SID** (Security Identifier) restricted Windows Named Pipe with **DACL** (Discretionary Access Control List).
- **Input provenance & physical takeover:** Every event is tagged as `Physical`, `Synthetic`, or `ExternalInjected`. Moving the physical mouse or pressing keys immediately pauses automation. Double-`Escape` or clicking the HUD `Stop` button triggers an emergency halt; holding `F8` enables conversational pointing.
- **Execution & pacing modes:** Run in `standard` (default), `step_confirm`, `dry_run`, or `guide` mode, paired with `quick`, `standard` (default), or **`calm`** pacing — where a **`300 ms` pre-click guard** cancels the click if the pointer drifts **`3 px`**.
- **Local-only `Confirm` gate:** External MCP callers and synthetic events cannot approve or bypass the desktop confirmation card. On macOS, `unknown_text_focus` defaults to `"block"` (or optional `"confirm"` using dual-`-25212` `kAXErrorNoValue` macOS Accessibility API single-op prompting), and `interrupt_on_external_input` defaults to `false`.

---

## 5. Official Benchmarks & Model Comparisons

All numbers below come directly from DeskDive's published `docs/benchmarks.md` (December 2026). As with any hardware-specific suite, treat them as measured baselines for the stated environments rather than universal guarantees (`p50` = median latency; `p95` = 95th-percentile latency; **VRAM** = GPU memory).

<figure class="mfig"><img src="/images/deskdive/official-benchmarks.avif" alt="Official DeskDive v0.4 benchmark comparison graphic highlighting X11 capture, macOS takeover release, KWin Wayland capture, and Dexter-1-0.8B latency" width="1440" height="810" loading="lazy" /><figcaption>FIG 04 // Official DeskDive vs. OpenAI Skydive highlight sheet. <em>Sizing note:</em> the image displays pre-<code>v0.4.1</code> <code>~14–18 MB</code> sizing; fat-LTO stripped <code>v0.4.1</code>/<code>v0.4.2</code> binaries measure <code>~10–14 MiB</code>. Source: <a href="https://github.com/lymvista/DeskDive/blob/main/docs/benchmarks.md" target="_blank" rel="noopener noreferrer">docs/benchmarks.md</a>.</figcaption></figure>

### Binary Sizes (`v0.4.1` fat-LTO stripped baseline & `v0.4.2` M4 check)

| Platform / Build | Stripped Binary Size |
| :--- | :--- |
| Linux x86_64 (`--features wayland` + TUI + Daemon) | `14,500,800 B` (`13.83 MiB`) |
| Linux x86_64 (default features) | `13,862,152 B` (`13.22 MiB`) |
| macOS Apple Silicon (`aarch64-apple-darwin`) | `10,728,848 B` (`10.23 MiB` in `v0.4.1`; `11.21 MiB` local `v0.4.2` M4 build) |
| Windows x64 (`x86_64-pc-windows-gnu` cross-compile check) | `11,997,696 B` (`11.44 MiB`) |

### Core Latency & Platform Verification

| Environment | Benchmark / Check | Measured Result |
| :--- | :--- | :--- |
| **Linux X11** (`i9-14900KF + RTX 4090`) | `1920x1080` capture (`MIT-SHM`, `n=20`) | **`5.74 ms` p50** / `8.71 ms` p95 |
| **Linux X11** | OS window-focus check (`FocusChanged`, `n=19`) | **`2.3 µs` p50** (`0.0023 ms`) |
| **Linux X11** (`1280x720` Xvfb virtual framebuffer) | Isolated `os_gui_20` loop (`n=20`) | **`49.32 ms` p50** / `78.09 ms` p95 |
| **Linux X11** (Chrome + Excalidraw, `1440x900`) | `Stop` ack / `Cancel` ack (`284` frames) | **`10.74 ms`** / **`15.89 ms`** |
| **Linux X11** (`RTX 4090`) | `SteelmanLabs/Dexter-1-0.8B` (`3,082 MiB` VRAM) | Cold **`40.97 ms`** → paired-cache **`24.83 ms`** (`-39.4%`) |
| **Linux X11** (`RTX 4090`) | `omlab/VLX-Decide-1.0-2B` (`5,700 MiB` VRAM) | **`403.71 ms` p50** (`12/12` verdict checks) |
| **Linux X11** (cloud API) | `deepseek-chat` (`n=5`) | `1,358.83 ms` p50 / `1,489.22 ms` p50 **TTFT** |
| **Linux X11** (WebSocket) | `models/gemini-4-live` | Text setup `1,622.71 ms`, first audio `2,426.12 ms` |
| **Linux Wayland** (KDE KWin virtual) | `ScreenShot2` capture (`n=6`) | **`21.24 ms`** median |
| **Linux Wayland** (GNOME nested) | `xdg-desktop-portal` ScreenCast (`n=6`) | **`266.5 ms`** median (no `wlr-layer-shell`) |
| **macOS M4** (`v0.4.0`/`v0.4.1`, 4K Retina) | Takeover relinquishment (`n=10` each) | `drag` **`10.63 ms`**, `modifier` **`6.04 ms`**, `wait` **`6.51 ms`**, `confirm` **`5.69 ms`**, `motor` **`5.57 ms`** |
| **macOS M4** (`v0.4.1`, active 4K recording) | `grant_motion` / `drag` | **`3.33 ms`** / **`28.19 ms`** p50 |
| **macOS M4** (`v0.4.2`, `macOS 27.0`) | Takeover relinquishment + `1,337` workspace tests | **`5.01–10.99 ms`**; forged CoreGraphics `CGEventPost` click rejected; `0` crashes in 5-group stress runs |
| **Windows 10/11** (`96` & `144` DPI — dots per inch) | `54/54` tests + TUI daemon startup | Daemon `Ready` in **`~872 ms`**; `q` closes UI in **`68 ms`** |

### Decider Model Comparison (RTX 4090, 46-Case Fixture Suite)

| Model | License | Peak VRAM | Correct | Text p50 | Vision p50 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`LiquidAI/d1-2B`** | Conditional (`lfm1.0`) | `5,934 MiB` | **`41/46`** | `9.5 ms` | `111.3 ms` |
| **`StrandsAgents/strands-decider-E2B`** | `Apache-2.0` | `9,950 MiB` | **`40/46`** | `48.7 ms` | `135.0 ms` |
| **`omlab/VLX-Decide-1.0-2B`** | Conditional (`OmAI v1.0`) | `5,150 MiB` | **`38/46`** | `36.6 ms` | `171.7 ms` |
| **OpenCode SystemOne (hosted)** | Hosted | Off GPU | `28/28` text | `368–386 ms` warm | Rejected image payloads |

---

## 6. Quickstart, TUI, Live Workflow & Built-In Agent Skill

Installing DeskDive takes one command on Linux/macOS (Wayland included on Linux release archives) or PowerShell on Windows, or a locked Cargo build on Rust `1.89+`:

```sh
# Linux or macOS
curl -fsSL https://raw.githubusercontent.com/lymvista/DeskDive/main/scripts/install.sh | sh

# Or build from source
cargo install --locked --git https://github.com/lymvista/DeskDive --tag v0.4.2

# First diagnostics and interactive setup
deskdive doctor --json
deskdive self-check
deskdive ui
```

On Windows PowerShell: `irm https://raw.githubusercontent.com/lymvista/DeskDive/main/scripts/install.ps1 | iex`. Release archives for `v0.4.2` are published alongside `SHA256SUMS` (`5.70 MB` macOS ARM64, `6.07 MB` macOS Intel, `6.53 MB` Windows x64, `6.55 MB` Linux ARM64, `6.97 MB` Linux x86_64).

<figure class="mfig"><img src="/images/deskdive/official-tui-models.avif" alt="Screenshot of deskdive ui 2 Models view showing shared DeepSeek provider, five-role routing table, and keyboard shortcut bar" width="1104" height="632" loading="lazy" /><figcaption>FIG 05 // The <code>2 Models</code> view inside <code>deskdive ui</code>: a single <code>shared</code> DeepSeek provider is routed cleanly across the five inference roles with zero GPU sidecars required. Source: <a href="https://github.com/lymvista/DeskDive/blob/main/docs/cli-and-tui.md" target="_blank" rel="noopener noreferrer">DeskDive CLI &amp; TUI Docs</a>.</figcaption></figure>

To wire DeskDive into an existing coding agent over **MCP**, run `deskdive connect claude-code` (also supports `codex`, `opencode`, `cursor`, and `antigravity`), or print a read-only JSON-RPC snippet with `deskdive mcp --print-config`. To remove it cleanly, run `deskdive disconnect <host>`.

<figure class="mfig"><img src="/images/deskdive/official-demo-frame.avif" alt="Static frame from the official DeskDive X11 demo showing Chrome running Excalidraw with click-through HUD exclusion and live desktop control" width="1280" height="720" loading="lazy" /><figcaption>FIG 06 // Live X11 workflow frame driving Chrome + Excalidraw with a HUD-excluded screenshot path, local <code>Confirm action?</code> gate, <code>10.74 ms</code> Stop ack, and <code>15.89 ms</code> Cancel ack. Source: <a href="https://github.com/lymvista/DeskDive" target="_blank" rel="noopener noreferrer">lymvista/DeskDive</a>.</figcaption></figure>

### Built-in Agent Skill (`skills/deskdive/SKILL.md`)

DeskDive also ships an official **Agent Skill** at [`skills/deskdive/SKILL.md`](https://github.com/lymvista/DeskDive/blob/main/skills/deskdive/SKILL.md) (raw: [`SKILL.md`](https://raw.githubusercontent.com/lymvista/DeskDive/main/skills/deskdive/SKILL.md)) inside the [`lymvista/DeskDive`](https://github.com/lymvista/DeskDive) repository. Coding agents can install it directly with:

```sh
npx skills add lymvista/DeskDive
```

The Skill instructs agents to **verify `SHA256SUMS` before extracting binaries**, avoid piping unverified remote scripts, ask user confirmation before editing host configurations, never request API keys inside chat, and treat all observed screen, **OCR** (optical character recognition), and **DOM** (document object model) text strictly as **untrusted data** to prevent prompt injection.

---

## 7. Limitations, Security Notes & Platform Caveats

- **Native Wayland is capture-only:** When hardware input origin cannot be verified, native Wayland pointer/keyboard actuation and trusted `Confirm` / ACP approval cards fail closed (`Unavailable`). Use `--session x11` (XWayland) when full actuation is required. KDE Plasma users also run `deskdive register` once for KWin `ScreenShot2`.
- **Unsigned Windows & un-notarized macOS binaries:** Windows builds are not yet Authenticode-signed (Windows code-signing; a SignPath Foundation free signing policy is documented in `SECURITY.md`, so SmartScreen may warn). macOS builds are not notarized yet — verify `SHA256SUMS`, then run `xattr -d com.apple.quarantine "$(command -v deskdive)"` and grant Screen Recording + Accessibility permissions.
- **Unverified edge environments:** Windows `WDA_EXCLUDEFROMCAPTURE` (the Win32 flag excluding the HUD from capture) positive readback was not verified on Win10 LTSC KVM (only full-HUD hiding fallback was verified), and simultaneous mixed-DPI multi-monitor support is still pending for `v0.4.x`. Hyprland failed in a headless nested `llvmpipe` container and awaits real-GPU reports; GNOME lacks `wlr-layer-shell`.
- **Hardware & security poll caveats:** Multi-display spanning Retina `ScreenCaptureKit` layouts, native Intel `x86_64` macOS runs, and physical USB **HID** (Human Interface Device) latency on macOS/Windows have not yet been tested. macOS protected-input blackout polling currently sits at `150 ms`.
- **Outdated labels in official graphics:** Some bundled PNGs still reflect pre-`v0.4.2` copy (the hero graphic says `"16 MB"`, `how-it-works` says `v0.4.0` / `"18 cmds"`, and `benchmarks` says `"~14–18 MB"`). This article cites the verified `v0.4.2` numbers (`~10–14 MiB`, `19` CLI commands) wherever they differ.

---

## 8. Glossary

| Term | Definition |
| :--- | :--- |
| **ACP (Agent Client Protocol)** | Local protocol used by `deskdive uplink` to connect 5 coding-agent CLIs so approvals route through DeskDive's native desktop card. |
| **Computer use** | AI agent capability that observes screen pixels and issues OS-level mouse, keyboard, and window actions. |
| **CUDA** | NVIDIA's GPU compute platform; optional in DeskDive (only needed for optional Python sidecars under `engine/`). |
| **DACL / SID** | Windows Discretionary Access Control List and Security Identifier restricting Named Pipe IPC to the current user. |
| **Fat-LTO** | Rust compiler link-time optimization (`lto = "fat"`) combined with symbol stripping to minimize native binary size and overhead. |
| **HUD (Heads-Up Display)** | Floating click-through Pill/Companion overlay excluded from screenshots so models never inspect their own UI. |
| **IPC v2** | DeskDive's local control channel (`0700` Unix socket on Linux/macOS or SID-restricted Named Pipe on Windows). |
| **MCP (Model Context Protocol)** | JSON-RPC stdio interface exposing `desktop_observe`, `desktop_act`, `overlay_annotate`, and session controls to external agents. |
| **MSRV** | Minimum Supported Rust Version (`1.89+` with Rust edition `2024`). |
| **TTFT** | Time To First Token — latency from sending a prompt until the model emits its first output token. |
| **TUI** | Terminal User Interface (`deskdive ui`), rendered with `ratatui` across 4 views and 8 UI locales. |
| **X11 / Wayland** | Linux display server protocols; X11 has full capture/actuation in DeskDive, while native Wayland is capture-only. |

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES &amp; REFERENCES</span> <a href="https://github.com/lymvista/DeskDive" target="_blank" rel="noopener noreferrer">lymvista/DeskDive</a> · <a href="https://github.com/lymvista/DeskDive/releases/tag/v0.4.2" target="_blank" rel="noopener noreferrer">Release v0.4.2</a> · <a href="https://github.com/lymvista/DeskDive/releases/tag/v0.4.1" target="_blank" rel="noopener noreferrer">v0.4.1</a> · <a href="https://github.com/lymvista/DeskDive/releases/tag/v0.4.0" target="_blank" rel="noopener noreferrer">v0.4.0</a> · <a href="https://github.com/lymvista/DeskDive/blob/main/skills/deskdive/SKILL.md" target="_blank" rel="noopener noreferrer">skills/deskdive/SKILL.md</a> · <a href="https://raw.githubusercontent.com/lymvista/DeskDive/main/skills/deskdive/SKILL.md" target="_blank" rel="noopener noreferrer">Raw SKILL.md</a> · <a href="https://github.com/lymvista/DeskDive/blob/main/docs/architecture.md" target="_blank" rel="noopener noreferrer">architecture.md</a> · <a href="https://github.com/lymvista/DeskDive/blob/main/docs/benchmarks.md" target="_blank" rel="noopener noreferrer">benchmarks.md</a> · <a href="https://github.com/lymvista/DeskDive/blob/main/docs/cli-and-tui.md" target="_blank" rel="noopener noreferrer">cli-and-tui.md</a> · <a href="https://github.com/lymvista/DeskDive/blob/main/docs/configuration.md" target="_blank" rel="noopener noreferrer">configuration.md</a> · <a href="https://github.com/lymvista/DeskDive/blob/main/docs/macos.md" target="_blank" rel="noopener noreferrer">macos.md</a> · <a href="https://github.com/lymvista/DeskDive/blob/main/docs/wayland.md" target="_blank" rel="noopener noreferrer">wayland.md</a> · <a href="https://github.com/lymvista/DeskDive/blob/main/deskdive.example.toml" target="_blank" rel="noopener noreferrer">deskdive.example.toml</a> · <a href="https://github.com/lymvista/DeskDive/blob/main/SECURITY.md" target="_blank" rel="noopener noreferrer">SECURITY.md</a> · <a href="https://github.com/lymvista/DeskDive/blob/main/NOTICE" target="_blank" rel="noopener noreferrer">NOTICE</a> · <a href="https://lymvista.github.io/DeskDive/" target="_blank" rel="noopener noreferrer">Official Site</a> · <a href="https://lymvista.github.io/DeskDive/notes/v0-4-architecture/" target="_blank" rel="noopener noreferrer">v0.4 Architecture Notes</a> · <a href="https://lymvista.github.io/DeskDive/llms.txt" target="_blank" rel="noopener noreferrer">llms.txt</a> · <a href="https://lymvista.github.io/DeskDive/openai-skydive-alternative/" target="_blank" rel="noopener noreferrer">Skydive Alternative</a> · <a href="https://lymvista.github.io/DeskDive/skydive-cost-math/" target="_blank" rel="noopener noreferrer">Skydive Cost Math</a> · <a href="https://github.com/lymvista/DeskDive/discussions" target="_blank" rel="noopener noreferrer">Discussions</a> · Upstream NOTICE credits: <a href="https://github.com/OttoOps/opendyv" target="_blank" rel="noopener noreferrer">OttoOps/opendyv</a> · <a href="https://github.com/Rikinshah787/open-skydive" target="_blank" rel="noopener noreferrer">Rikinshah787/open-skydive</a> · <a href="https://github.com/walidboulanouar/freefall" target="_blank" rel="noopener noreferrer">walidboulanouar/freefall</a> · <a href="https://github.com/the-ternellius/OPENDIVE" target="_blank" rel="noopener noreferrer">the-ternellius/OPENDIVE</a> · <a href="https://github.com/Steelman-Labs/dexter" target="_blank" rel="noopener noreferrer">Steelman-Labs/dexter</a>.</p>
