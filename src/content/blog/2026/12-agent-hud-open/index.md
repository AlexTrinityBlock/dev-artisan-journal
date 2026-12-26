---
title: "Designing Unified Multi-Account Management for AI Coding Agents: Lessons from agent-hud-open"
description: "An architectural walkthrough of jazzenchen/agent-hud-open—a local-first Rust and Tauri 2 workspace that tracks quotas, tokens, and sessions across 29 AI coding agents without overwriting active logins or locking its UI."
pubDate: 2026-12-26T14:30:00+01:00
category: "Architecture"
tags: ["AI Agents", "Multi-Account", "Rust", "Tauri", "Security", "Local-First", "Architecture"]
cardImage: "./cover.webp"
cardImageAlt: "agent-hud-open local browser workbench showing project-grouped sessions for Claude Code, Codex, Antigravity, and DeepSeek alongside quota rings and a live tool-call approval card."
readTime: "10 min read"
featured: false
author: "Alex.Hsiao"
---

# Designing Unified Multi-Account Management for AI Coding Agents: Lessons from agent-hud-open

Once a developer runs more than two AI coding agents—say Claude Code on a work subscription, Codex on a personal seat, Cursor alongside a SuperGrok bundle, and Antigravity for experiments—account visibility breaks down quickly. Each client stores credentials in a different directory, enforces incompatible rate-limit windows, and rotates tokens in ways that punish naive polling. **[agent-hud-open](https://github.com/jazzenchen/agent-hud-open)** (Apache-2.0, `v0.7.21` as of December 25, 2026) is a local-first **HUD (Heads-Up Display)**—an always-on-top, low-profile screen overlay surfacing live status, quotas, and approvals without switching windows—that solves this problem across **29 coding agents**. Rather than treating it only as a desktop utility, it is worth studying as a clean blueprint for **unified multi-account management**.

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://github.com/jazzenchen/agent-hud-open">jazzenchen/agent-hud-open</a> (GitHub, Apache-2.0, latest release <a href="https://github.com/jazzenchen/agent-hud-open/releases/tag/v0.7.21">v0.7.21</a>) · <a href="https://github.com/jazzenchen/agent-hud-open/blob/main/docs/accounts.md">Account Usage Ownership (<code>docs/accounts.md</code>)</a> · <a href="https://github.com/jazzenchen/agent-hud-open/blob/main/docs/platform-architecture.md">Platform Architecture</a> · <a href="https://github.com/jazzenchen/agent-hud-open/blob/main/docs/performance.md">Performance &amp; Footprint</a> · <a href="https://github.com/jazzenchen/agent-hud-open/blob/main/docs/data.md">Data &amp; Privacy</a> · <a href="https://github.com/jazzenchen/agent-hud-open/blob/main/docs/local-network.md">Local Network Protocol</a> · <a href="https://agenthud.app">agenthud.app</a></p>

<figure class="fig">
<img src="/images/agent-hud-open/workbench.avif" alt="agent-hud-open local browser workbench showing project-grouped sessions, active tool-call Deny/Allow card, branching cross-agent timeline, and lower-left quota rings" width="1200" height="879" loading="lazy" decoding="async" />
<figcaption>The local browser workbench (served from <code>127.0.0.1</code>) groups Claude Code, Codex, Antigravity, and DeepSeek sessions by project, renders a live tool-call Deny/Allow card, and shows quota rings in the bottom-left corner. Source: <a href="https://github.com/jazzenchen/agent-hud-open/blob/main/docs/art/workbench.png"><code>docs/art/workbench.png</code></a>.</figcaption>
</figure>

## Why Multi-Account Management Is Harder Than It Looks

A naive multi-account dashboard usually fails in three predictable ways:

1. **Global lock contention:** When a single collector fetches remote quotas while scanning local transcript logs, one slow vendor endpoint or stalled **CLI (Command-Line Interface)** subprocess freezes every session indicator in the UI.
2. **Destructive credential handling:** Calling **OAuth** (open authorization) refresh endpoints or rewriting auth files on behalf of a CLI client can silently rotate refresh tokens and sign the developer out of the tool they are actively using.
3. **Duplicate counting and mixed currencies:** The same subscription often surfaces through multiple clients (for example, a desktop app, a CLI, and an **IDE — Integrated Development Environment** extension), while usage costs arrive in both USD and CNY from direct plans and third-party relays.

`agent-hud-open` tackles these failure modes at the architecture level using **Tauri 2**—a cross-platform desktop framework pairing a Rust backend with native OS webviews (WebKit on macOS/Linux, WebView2 on Windows) instead of bundling Chromium like Electron—and a strict 11-crate Rust workspace.

## Layered Rust Workspace and Strict OS Boundaries

Under `src/crates/`, the workspace separates pure accounting logic from operating-system adapters and window management:

- **`core`:** Local log ingestion, **SQLite** (embedded relational database via bundled `rusqlite` 0.40.2) ledger, quota math, pricing, and projections.
- **`platform`:** Provider-specific account protocols plus OS-specific adapters (`macos`, `windows`, `linux`).
- **`runtime`:** The single composition owner coordinating ingestion, account snapshots, and projections.
- **`host` & `hud`:** Tauri 2 window host, layout rules, **MCP (Model Context Protocol)**—an open standard enabling AI agents to discover tools and communicate with external systems—embedded server (`@modelcontextprotocol/server` v2.3.1, `2026-07-28` spec), and bot rules.
- **Supporting crates:** `agents`, `engine`, `l10n`, `lan`, `messaging`, and `share`.
- **Isolated ACP workspace:** `src/apps/acp` implements **ACP (Agent Client Protocol)** support (used by clients such as Devin Local) in a separate Cargo workspace because its dependencies enable `serde_json/preserve_order`.

Two engineering guardrails stand out. First, `pnpm run check:platform` enforces in **CI (Continuous Integration)** that shared code never branches on the OS: outside `macos`/`windows`/`linux`/`unix` modules, `#[cfg]` may only select `mod` or `use` lines, and `cfg!()` OS checks are rejected outright. Second, the project maintains a minimal patch on `tao` (`dfa92ebb8c8400e4d9a404a7bdd5a78cdfdcc890`) so macOS HUD panels are selected before allocation and Windows/Linux window counts remain atomic. On the visual side, the rim glow uses **WGSL (WebGPU Shading Language)** via **WebGPU** for hardware-accelerated animations with a static fallback.

<figure class="fig">
<img src="/images/agent-hud-open/fig01-multi-account-architecture.en.svg" alt="Vertical architecture diagram showing how platform::accounts isolates CODEX_HOME, CLAUDE_CONFIG_DIR, and Antigravity settings.json into non-overlapping per-provider background jobs that feed a serial Arc<Value> snapshot publisher and SQLite ledger" width="600" height="900" loading="lazy" decoding="async" />
<figcaption>Unified multi-account data flow in <code>agent-hud-open</code>: read-only multi-home isolation feeds non-overlapping per-provider jobs decoupled from the <code>Runtime</code> lock, converging on a single serial snapshot publisher and SQLite ledger.</figcaption>
</figure>

## The Core Blueprint: `platform::accounts`

The centerpiece of `docs/accounts.md` is decoupling **account quota collection** from **transcript log ingestion** and **UI rendering**. Every design decision below is directly reusable if you are building your own multi-account agent orchestrator or dashboard:

### 1. Non-Overlapping Jobs Decoupled from the `Runtime` Lock

Each provider receives **one non-overlapping background job** inside `platform::accounts`. Network calls and child-process waits **never hold the `Runtime` or log collector lock**. If one vendor times out or hangs, local session tracking and every other provider's quota keep updating. Completed readings write to a shared cache and wake a single serial snapshot publisher that broadcasts **`Arc<Value>`**—a Rust atomically reference-counted immutable JSON value shared across threads without deep copying—to every native window. No webview owns its own polling timer or duplicate runtime.

### 2. Read-Only Multi-Home Isolation (No Login Overwrites)

Instead of switching the client's active account, `agent-hud-open` scopes environment variables **only to short-lived child processes**:

| Provider | Configuration Setting | Isolation Strategy & Deduplication Rule |
| :--- | :--- | :--- |
| **Codex** | `settings.codexHomes` | Accepts multiple `CODEX_HOME` paths (one per line). Reads sequentially with `CODEX_HOME` scoped to the child process. Deduplicates directories and merges repeated subscription identities (including Pi's ChatGPT sign-in), while keeping the same email in different workspaces separate. |
| **Claude Code** | `settings.claudeHomes` | Accepts multiple `CLAUDE_CONFIG_DIR` folders. Deduplicates accounts by the identity inside `.claude.json` (keying by folder when absent). Reads the Claude desktop app sign-in alongside and merges by account—standing in only for the default folder, never added folders. |
| **Antigravity** | `settings.antigravityCliSettings` | Attaches to the CLI's official status-line callback across multiple `settings.json` files (macOS/Linux; Windows unsupported for callbacks). Each reported email becomes a distinct account; switching accounts retains the prior observation (stale after 5 min, expired after 30 days). |

Crucially, additional homes and folders are **read-only quota sources**: they never switch the active client login, install hooks, or inject extra transcript directories into token statistics.

### 3. Cross-Client Identity Merging (`readBy`)

When the same subscription is visible through multiple clients—such as `claude`, `claude-desktop`, `codex`, `codex-desktop`, `pi`, `antigravity`, `antigravity-ide`, `antigravity-cli`, `cursor`, or `grok-bot`—the `readBy` field records every reader so the account renders **once** and shows as merged in Settings. Notably, this handles xAI folding Cursor accounts into SuperGrok so shared weekly quotas are never double-counted.

## Adaptive Polling, Backoff, and Stale Semantics

Unbounded polling gets accounts rate-limited. `agent-hud-open` pairs adaptive scheduling with careful failure presentation:

- **Active vs. idle cadence with Jitter:** It polls every **2 minutes** while a spending turn is active and every **3 minutes** when idle—each plus **0–60 s of random Jitter** (randomized timing offset re-drawn after every read to prevent synchronized API spikes across clients or accounts).
- **Post-turn Debounce and floor:** After a turn finishes, it waits **5–15 s** (**Debounce**—deferring execution if another turn completes so bursts coalesce into one read) while enforcing a **60 s minimum floor** between reads of the same provider.
- **Cache reuse under 60 seconds:** For Claude Code, if `.claude.json`'s `cachedUsageUtilization` is less than 60 seconds old, the reader consumes it directly without spawning the engine, matching the engine's own internal cache **TTL (Time-To-Live)**.
- **Exponential Backoff and `Retry-After`:** Failed reads enter **Exponential Backoff** (starting at 60 s and doubling up to 15 min on consecutive failures). When a vendor sends an HTTP **`Retry-After`** header (a standard server directive specifying how long to wait before retrying), the reader honors it—capped at 1 hour—even on manual refreshes.
- **Graceful `Unread` semantics:** Transient misses (offline, timeout, busy) leave the UI unchanged while the last good reading is under 10 minutes old. Permanent failures appear immediately with the last reading marked stale. Failed readings may attach cached last-known windows (`Reading::failure`) stamped with their original time (up to 30 days old for `.claude.json`).

<figure class="fig">
<img src="/images/agent-hud-open/fig02-polling-backoff-security.en.svg" alt="Vertical diagram illustrating adaptive polling cadence, jitter, post-turn debounce, 60-second cache reuse, exponential backoff with Retry-After, and the local-first security and LAN certificate-pinning boundary" width="600" height="940" loading="lazy" decoding="async" />
<figcaption>Polling state machine and local-first security boundary: adaptive intervals, random jitter, post-turn debounce, and <code>Retry-After</code> backoff protect upstream APIs, while credential isolation and certificate pinning guard local and LAN boundaries.</figcaption>
</figure>

## SQLite Ledger, Incremental Ingestion, and Currency Separation

In `core`, quota observations (`quota_sample` with `plan`), keyed usage events, and numeric model buckets live separately from the 128-entry UI session tail. **Conversation text is never persisted in SQLite checkpoints**; turn messages and desktop question prompts stay in memory. For SQLite journaling modes—**WAL / SHM (Write-Ahead Logging / Shared Memory)**—the reader inspects existing snapshots read-only without initializing missing WAL/SHM files.

To stay fast across thousands of logs, the ingestion pipeline keeps a **31-day incremental retention window**: only changed or unfinished files modified within 31 days enter the queue. File events share 2 s spacing, supplemented by a 3 s stat-only check on up to 64 active logs (a pragmatic workaround for delayed macOS filesystem notifications on long-lived descriptors) and a 300 s full reconciliation.

On the billing side, **USD and CNY are strictly never mixed** or implicitly converted (`metering::ListCost` stores explicit `currency` and `amounts` fields). Third-party relays such as OpenRouter, New API (`one-api`/`new-api`), Sub2API, and custom endpoints are auto-discovered from client configs, disabled by default until toggled on per host, and priced independently.

<figure class="fig">
<img src="/images/agent-hud-open/statistics.avif" alt="agent-hud-open Statistics window showing 4.7 billion tokens, dual-currency API list-price equivalent of &#36;39,192+ plus ¥138, 8.0x plan ROI, 1-year daily heatmap, stacked model bar chart, and agent share donut" width="1200" height="673" loading="lazy" decoding="async" />
<figcaption>The Statistics view tracks 4.7B tokens with dual-currency separation (<code>&#36;39,192+ +¥138</code> API list-price equivalent), an <code>8.0×</code> subscription <strong>ROI (Return on Investment)</strong>, a 1-year daily heatmap, stacked model bars, and an agent share donut. Source: <a href="https://github.com/jazzenchen/agent-hud-open/blob/main/docs/art/statistics.png"><code>docs/art/statistics.png</code></a>.</figcaption>
</figure>

## 29 Supported AI Coding Agents (and Documented Caveats)

The README matrix lists **29 coding agents** split between four Tier-1 integrations and 25 additional clients, plus coding-plan quotas for GLM Coding Plan, OpenCode Go, MiniMax / MiniMax Code, and Volcengine Ark (`arkcli`).

### Tier-1 Agents (Full Feature Set)

| Agent | Quota | Live Status | Approvals | Questions | Replies | One Click Back | Agent Messages |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Claude Code** | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| **Codex** | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| **Antigravity** | ✓ | ✓ | Opt-in | Opt-in | Opt-in | App | Opt-in |
| **DeepSeek Harness** | Balance | ✓ | ✓ | ✓ | ✓ | Window | ✓ |

> **Antigravity Caveats Explicitly Documented by the Repository:** Both Antigravity routes are **off by default** and require explicit opt-in after warning notices:
> 1. **`agy` CLI route (recommended):** Permitted under Google's terms, but affected by upstream bug `antigravity-cli#1884` (since `1.5.17`), where starting a new `agy` instance can hijack another running `agy` conversation. Accordingly, `agent-hud-open` only runs `agy -p "/usage" --output-format json` on *manual refresh*, never on a timer.
> 2. **Local Language Server route:** Unlocks desktop approvals, questions, and replies, but Google support stated third-party apps should never invoke this internal interface (`antigravity-cli#2053`), carrying potential account-suspension risk under Google's terms.

### The Other 25 Supported Agents (Grouped)

- **IDE & desktop assistants:** **Cursor** (tokens 3.27+, quota, SuperGrok merge), **Gemini Desktop** (macOS; manual quota via Accessibility opt-in, encrypted titles/messages), **TRAE** / **TRAE CN** (sessions only—no tokens reported, quota via web sign-in/local), **Qoder** / **Qoder CN** / **QoderWork** (tokens, quota, approvals, turns & calls), **ZCode** (AES-256-GCM decrypted in memory), **CodeBuddy** / **CodeBuddy CN** / **WorkBuddy**, and **Devin** (CLI & Desktop).
- **Terminal & protocol-native agents:** **Grok CLI**, **Grok Bot**, **GitHub Copilot CLI** (opt-in), **OpenCode**, **Kilo Code**, **MiMo Code**, **Kimi** (cross-agent messaging via **KAP — Kimi Agent Protocol**, Kimi Code's documented session-delivery protocol), **Pi**, **Oh My Pi**, **OpenClaw**, **Hermes Agent** (Nous Portal quota), **Factory Droid** (`FACTORY_API_KEY` quota), **Qwen Code**, **Cline** (ClinePass quota), **Roo Code**, **Goose**, and **Alma**.

Cross-agent messaging works through the built-in MCP server: one agent (such as Claude Code) can ask another (such as Codex) to review a diff or start a new session, sending only the prompt message rather than the entire conversation history.

## Security, Privacy, and the LAN Listener Nuance

Because a multi-account manager touches sensitive credentials across dozens of tools, `agent-hud-open` enforces strict **local-first** defaults:

- **Zero telemetry in open builds:** Nothing is uploaded; usage history stays in local SQLite.
- **IPC (Inter-Process Communication) credential isolation:** Auth tokens, headers, raw vendor responses, and credential files **never cross the Rust-to-React IPC boundary** and never appear in error messages. Only projected identities, plans, percentages, reset times, balances, and fixed diagnostics reach the UI.
- **Read-only auth hygiene (never rotates refresh tokens):** To avoid logging users out of real CLIs, it explicitly refuses to call refresh endpoints or rewrite auth files for **Nous Portal (Hermes)**, **Grok CLI** (`~/.grok/auth.json`), **Kimi Code** (delegates renewal to Kimi's own local lock), **Qoder / TRAE / MiniMax Code**, and **Antigravity** (reads only `id_token_email` for label matching when the CLI is stopped).
- **Strict HTTP & TLS defaults:** HTTP redirects are disabled on account readers, and external calls keep full **TLS (Transport Layer Security)** verification. Only the opt-in Antigravity loopback client bypasses system proxies and accepts a self-signed certificate strictly on `127.0.0.1`.
- **Isolated web sign-in:** For web-only quotas (Qoder, WorkBuddy, TRAE), an ephemeral HTTPS-only window blocks all Agent HUD IPC commands (`foreign`) and persists cookies plus browser identity only after a successful read to owner-only `account-credentials/web/<provider>@<host>.json`.
- **OS Keychain / Credential Manager:** Sealed Electron/IDE secrets (such as Cursor Safe Storage and ZCode `enc:v2` keys) and **LAN (Local Area Network)** secrets live in the OS credential store.
- **LAN pairing and companion security:** In `src/crates/lan`, LAN sharing is HTTPS using a self-signed cert verified with **Certificate Pinning (`certificateSHA256`)**—trusting only the exact DER SHA-256 fingerprint encoded inside a 5-minute single-use pairing invitation (`agenthud://pair?payload=...`). Subsequent requests require a revocable **`Authorization: Bearer <token>`** (**Bearer Token**—a secret opaque credential sent in the request header) and support `ETag`/`304`, gzip, **SSE (Server-Sent Events)** on `/v1/events` for unidirectional incremental updates, and multiplexed bidirectional WebSocket `/v1/link` with `"scope": "light"` (stripping conversation text). The commercial App Store companion (`Agent HUD Remote`) syncs via the user's own iCloud with **E2EE (End-to-End Encryption)**, keeping keys in iCloud Keychain; only push-notification alert text sits outside E2EE so iOS can display it.

> **Important Version Nuance (`docs/local-network.md`):** Open-source builds keep LAN sharing **off by default** until enabled in Settings. By contrast, distributed desktop releases **`0.7.16` and `0.7.17`** started phone and local web listeners automatically without a toggle. Newer distributed builds add **Settings → Remote → Allow local network access** (enabled by default). Always verify listener settings when running on shared or untrusted Wi-Fi.

<figure class="fig">
<img src="/images/agent-hud-open/phone.avif" alt="Three iPhone companion screens showing Home weekly limit forecast and Bash approval, multi-computer Sessions list with dual currency, and Conversation detail tabs" width="1200" height="623" loading="lazy" decoding="async" />
<figcaption>The companion iOS app (Home weekly limit forecast and Bash approval, multi-computer Sessions with dual currency, and Conversation/Timeline/Tasks/Changes tabs) receives state via certificate-pinned LAN HTTPS or E2EE iCloud sync. Source: <a href="https://github.com/jazzenchen/agent-hud-open/blob/main/docs/art/phone.png"><code>docs/art/phone.png</code></a>.</figcaption>
</figure>

<figure class="fig">
<img src="/images/agent-hud-open/watch.avif" alt="Four Apple Watch screens illustrating voice note capture, iPhone transcription, sending to Claude or Codex, and reply confirmation" width="1200" height="364" loading="lazy" decoding="async" />
<figcaption>Apple Watch companion workflow: capture a voice note, transcribe on iPhone, dispatch directly to Claude Code or Codex, and confirm delivery on the wrist. Source: <a href="https://github.com/jazzenchen/agent-hud-open/blob/main/docs/art/watch.png"><code>docs/art/watch.png</code></a>.</figcaption>
</figure>

## Real-World Footprint (Apple M1 Max, No Synthetic Benchmarks)

The repository does **not** publish synthetic throughput or model benchmarks. Instead, `docs/performance.md` reports real idle and busy resource footprints measured on an **Apple M1 Max (macOS 26, ~8,000 session logs, 2026-10-22)** by sampling `proc_pid_rusage` every 10 seconds over 10 minutes:

| Scenario | CPU (% of 1 core) | Physical Memory (`ri_phys_footprint`) | Mean Power |
| :--- | :---: | :---: | :---: |
| One display, Simple mode, idle | **6.9%** (app 6.1, HUD 0.5, GPU 0.1, net 0.1) | **308 MiB** (app 213, HUD 78, GPU 10, net 7) | **11 mW** (~0.09 Wh / 8 h) |
| One display, Simple mode, busy (45/60 intervals) | **7.1%** (app 6.6, HUD 0.4, GPU 0.1, net 0.1) | **297 MiB** (app 207, HUD 72, GPU 10, net 7) | **12 mW** |
| Two displays, busy (58/60 intervals) | **27.7%** (app 11.2, HUDs 4.3 & 7.1, GPU 5.1, net 0.1) | **589–645 MiB** (app 231–261, HUDs 158 & 141–169, GPU 51, net 7) | **282 mW** |

Headline figures on a single display come out to roughly **7% of one CPU core**, **~240 MB** for the app process (308 MiB total across app/HUD/GPU/net), and **~0.1 Wh over an 8-hour workday**. Platform maturity varies: macOS and Windows are shipping, while Linux remains in preview (Wayland edge HUD relies on `wlr-layer-shell` and is refused on GNOME; X11 edge drag is not yet implemented).

## Architectural Takeaways for Your Own Multi-Account Tooling

Whether you adopt `agent-hud-open` directly (`brew install --cask jazzenchen/tap/agent-hud` or `npx @agenthud/install`) or design an internal multi-account manager for your engineering team, five patterns are worth borrowing verbatim:

1. **Decouple provider polling from your core state lock:** One non-overlapping worker per provider plus a single serial `Arc<Value>` publisher eliminates UI freezes without complex lock hierarchies.
2. **Scope multi-home environment variables to child processes:** Passing `CODEX_HOME` or `CLAUDE_CONFIG_DIR` strictly to read-only subprocesses lets you monitor arbitrary accounts without mutating the developer's active login.
3. **Treat `readBy` identity merging as a first-class schema field:** Multi-client overlap (IDE + CLI + desktop + merged bundles like Cursor/SuperGrok) is the norm, not an edge case.
4. **Never rotate another tool's refresh tokens:** Respect existing auth ownership, reuse fresh local caches (`< 60 s`), add jitter and `Retry-After` backoff, and preserve stale readings with explicit timestamps during transient outages.
5. **Enforce strict IPC and currency boundaries:** Keep raw secrets out of your frontend completely, and never sum USD and CNY into a single ambiguous total.

<p class="mfig-source-note"><strong>Complete Verified Sources:</strong> <a href="https://github.com/jazzenchen/agent-hud-open">GitHub Repository</a> · <a href="https://github.com/jazzenchen/agent-hud-open/blob/main/README.md">README</a> · <a href="https://github.com/jazzenchen/agent-hud-open/blob/main/LICENSE">Apache-2.0 License</a> · <a href="https://github.com/jazzenchen/agent-hud-open/releases/tag/v0.7.21">Release v0.7.21</a> · <a href="https://github.com/jazzenchen/agent-hud-open/releases">Releases Index</a> · <a href="https://github.com/jazzenchen/agent-hud-open/blob/main/docs/accounts.md"><code>docs/accounts.md</code></a> · <a href="https://github.com/jazzenchen/agent-hud-open/blob/main/docs/platform-architecture.md"><code>docs/platform-architecture.md</code></a> · <a href="https://github.com/jazzenchen/agent-hud-open/blob/main/docs/performance.md"><code>docs/performance.md</code></a> · <a href="https://github.com/jazzenchen/agent-hud-open/blob/main/docs/data.md"><code>docs/data.md</code></a> · <a href="https://github.com/jazzenchen/agent-hud-open/blob/main/docs/local-network.md"><code>docs/local-network.md</code></a> · <a href="https://github.com/jazzenchen/agent-hud-open/blob/main/docs/agent-messages.md"><code>docs/agent-messages.md</code></a> · <a href="https://github.com/jazzenchen/agent-hud-open/blob/main/docs/third-party.md"><code>docs/third-party.md</code></a> · <a href="https://agenthud.app">Official Website</a> · <a href="https://agenthud.app/mac">macOS Download</a> · <a href="https://agenthud.app/docs/en/mcp/messaging/">Agent Messaging Docs</a> · <a href="https://agenthud.app/guides/token-usage-and-cost">Token Usage &amp; Cost Guide</a> · <a href="https://apps.apple.com/app/id6812113619">iOS / watchOS App Store</a></p>
