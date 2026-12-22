---
title: "Google Antigravity Mobile: Mission Control for Autonomous Agents on Android and iOS"
description: "Hands-on breakdown of Google Antigravity Mobile: Remote Agents vs. WebRTC Remote Control, adaptive foldable layouts, plugin OAuth, OS limits, and caveats."
pubDate: 2026-12-22T01:10:00+01:00
category: "Engineering"
tags: ["Google Antigravity", "AI Agents", "Mobile Apps", "WebRTC", "Android", "iOS", "Cloud Sandboxes", "Developer Tools", "Remote Control"]
keywords: ["Google Antigravity Mobile", "Antigravity Android app", "Antigravity iOS app", "Remote Agents cloud sandbox", "Remote Control WebRTC", "autonomous AI coding agents", "mobile mission control", "Pixel 11 Pro Fold", "iPhone Duo split view", "iPad Pro developer app", "Jetpack PDF PDFKit", "live browser takeover", "Swarm multi-agent mobile", "Orchestrator preset", "Google AI Pro Ultra", "Gemini Team Workspace", "MCP prompts mobile", "Git worktree remote", "Chrome Custom Tabs OAuth", "ASWebAuthenticationSession", "EEA UK Switzerland exclusion", "Antigravity CLI agy"]
author: "Alex Trinity"
featured: false
readTime: "8 min read"
cardImage: "./cover.webp"
cardImageAlt: "Official dark hero artwork for Google Antigravity Mobile showing Android and iOS devices displaying a canary rollout preview and unified diff review"
---

# Google Antigravity Mobile: Mission Control for Autonomous Agents on Android and iOS

Most mobile AI apps still assume the phone is just a smaller keyboard for a single chat thread. On **December 21, 2026**, Google launched **Antigravity Mobile** across Android, iOS, and iPadOS—framing the native companion app around a different model: a live **mission control** dashboard for starting, monitoring, steering, and approving autonomous coding agents wherever they run.

Instead of forcing developers to choose between cloud compute and local workstations, the app unifies two execution backends inside a single switcher: **Remote Agents** (isolated, Google-managed cloud sandboxes that run even when your laptop is asleep) and **Remote Control** (direct encrypted pairing to an online Antigravity desktop App, Googlebook, or command-line host).

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCE</span> <a href="https://antigravity.google/blog/antigravity-mobile/" target="_blank" rel="noopener noreferrer">Introducing Google Antigravity on Android and iOS</a> — Published December 21, 2026 by The Antigravity Team on the Google Antigravity Blog, supplemented by official mobile, Remote Agents, Remote Control, Workspace, Teams, FAQ, and Pricing documentation (all HTTP 200).</p>

---

## 1. Mission Control, Not Another Blank Chat Box

Opening Antigravity Mobile drops you directly onto a unified dashboard rather than an empty prompt field. Runs are grouped by **Status** (`Pinned`, `Unread`, `Running`, `Idle`) or by **Project**, paired with a badged **View options** menu for `Needs you` and `Archived` filters plus client-side search by title or project.

That layout matters because autonomous agents do not block linearly on one reply at a time. When several tasks run in parallel—one migrating SQL schemas, another auditing pull requests, a third prototyping a dashboard—the real bottleneck on a phone is **triage**: spotting which agent is waiting for permission and which run just finished.

<figure class="mfig">
  <img src="/images/antigravity-mobile/mission-control-dashboard.avif" alt="iOS Needs you filter badge beside an Android one-hand approval card displaying Allow once, Allow for this conversation, Allow always, and Deny options" width="1440" height="810" loading="lazy" />
  <figcaption>Figure 1 — Triage-first dashboard: iOS surfaces blocked threads via the <code>Needs you</code> badge while Android presents one-hand permission cards for rapid approval. Source: <a href="https://antigravity.google/blog/antigravity-mobile/" target="_blank" rel="noopener noreferrer">Google Antigravity Blog</a>.</figcaption>
</figure>

A single switcher at the top of the Home screen lets you pivot between `All devices`, `Remote`, any paired computer, or `Connect a Computer…`—remembered independently per Google Account so personal and work contexts stay separated.

<figure class="mfig">
  <img src="/images/antigravity-mobile/mobile-devices-toggle.avif" alt="iPhone 18 Pro and Pixel 11 Pro displaying the unified Devices switcher with All devices, Remote, MacBook Pro, Mac Studio, and Office Mini" width="1440" height="810" loading="lazy" />
  <figcaption>Figure 2 — The unified device switcher brings cloud sandboxes (<code>Remote</code>) and paired workstations (<code>MacBook Pro</code>, <code>Mac Studio</code>, <code>Office Mini</code>) into one mobile view. Source: <a href="https://antigravity.google/docs/mobile/overview/" target="_blank" rel="noopener noreferrer">Antigravity Mobile Docs</a>.</figcaption>
</figure>

---

## 2. Two Execution Modes: Remote Agents vs. Remote Control

Understanding the architectural split between **Remote Agents** and **Remote Control** is the key to using Antigravity Mobile effectively. Both live inside the same UI, yet they differ sharply in hosting, transport, repository access, and permission defaults.

<figure class="mfig">
  <img src="/images/antigravity-mobile/fig01-remote-modes-architecture.svg" alt="Architecture diagram comparing Remote Agents running inside isolated Google-managed cloud sandboxes against Remote Control paired to local workstations over encrypted WebRTC" width="960" height="460" loading="lazy" />
  <figcaption>Figure 3 — Dual-backend architecture of Antigravity Mobile: isolated Google-managed cloud sandboxes (<strong>Remote Agents</strong>) versus encrypted peer-to-peer or relayed workstation pairing (<strong>Remote Control</strong>). Diagram synthesized from official documentation.</figcaption>
</figure>

| Dimension | Remote Agents (Cloud Sandboxes) | Remote Control (Local Workstation Pairing) |
| :--- | :--- | :--- |
| **Execution Host** | Isolated, Google-managed cloud environment | Online Antigravity Desktop App, Googlebook, or CLI (command-line interface, `agy`) |
| **Laptop Needed?** | No — keeps running when device is locked or offline | Yes — host workstation must stay powered on and online |
| **Transport Protocol** | HTTPS / Google-managed cloud session | Encrypted **WebRTC** (Web Real-Time Communication; `Connected · Direct` or `Connected · Relayed`) |
| **Project / Repo Access** | `No project` / `Empty project` or connected GitHub repos (**personal accounts only**) | Local folders, `Open Folder…` (`New Folder`), `Clone from GitHub…`, isolated **Git worktrees** (separate working directories sharing one repo) |
| **Slash Commands & MCP** | Standard built-in tools & eligible Remote plugins | Installed Skills, workflows, `/` slash commands, and **MCP** (Model Context Protocol) prompts |
| **Default Permissions** | Defaults to `Turbo` unless explicitly changed | Supports `Auto` preset plus granular action-scoped approvals |
| **Attachment Limits** | Up to 10 files/turn · `8 MiB`/file · `80 MiB` total (no audio/video/archives) | Up to 10 files/turn · `20 MiB`/file · `80 MiB` total |
| **Interactive Browser** | `Watch live` frame streaming | `Watch live` streaming plus interactive `Take control` / `Hand back` |

### How Remote Control Pairing Works

**WebRTC** connects your phone directly to a paired host on the same **LAN** (local area network, `Connected · Direct`) or traverses a relay when you are away (`Connected · Relayed`). To pair a machine, you can scan an in-app **QR code** (Quick Response code) or open a handoff link (`antigravity.google.com/r/...` or `/remote/...`) routed directly into the app via **Android App Links** or **iOS Universal Links** (native deep-linking mechanisms; iOS also accepts `antigravity.google` links and the `antigravity://` scheme).

On the host side, running `/remote-control` (or `/remote-control on`) inside an active Antigravity CLI (`agy`) session exposes the machine to your phone. When more than **two** computers are active simultaneously, additional online hosts enter an on-demand standby badge (`Available`) rather than holding idle connections open. Live status pills also surface `Connecting…`, `Reconnecting…`, `Locked`, and `Offline`.

<figure class="mfig">
  <img src="/images/antigravity-mobile/mobile-remote-control-devices.avif" alt="Three-up comparison showing iOS Devices list in Dark mode, iOS Devices list in Light mode, and the Android Devices sheet with live host statuses" width="1440" height="810" loading="lazy" />
  <figcaption>Figure 4 — Cross-platform host management sheet across iOS (dark and light themes) and Android, displaying paired workstation connectivity states. Source: <a href="https://antigravity.google/docs/remote-control/" target="_blank" rel="noopener noreferrer">Antigravity Remote Control Docs</a>.</figcaption>
</figure>

On the **Remote Agents** side, tasks survive phone locks and offline commutes. For scheduled cloud tasks, the app displays an inline one-time offline access consent prompt (`Connect and Retry`) so runs can resume cleanly without dropping credentials.

---

## 3. Core Mobile Workflows: Approvals, Diffs, Artifacts & Live Browser

Rather than cramming a full desktop **IDE** (Integrated Development Environment) onto a 6-inch screen, Antigravity Mobile strips the workflow down to the decisions humans actually need to make away from a desk.

<figure class="mfig">
  <img src="/images/antigravity-mobile/fig02-mobile-workflow-lifecycle.svg" alt="Lifecycle diagram showing the five-stage mobile agent loop: Launch and Assign, Monitor and Notify, Approve and Steer, Review Diffs and Artifacts, and Take Control or Ship" width="960" height="460" loading="lazy" />
  <figcaption>Figure 5 — End-to-end mobile supervision loop from task launch and redacted notifications to artifact review and live browser takeover. Diagram synthesized from official workflow documentation.</figcaption>
</figure>

### Approvals, Guardrails & Private Push Channels

When an agent attempts a terminal command, file read/write, tool call, or external browser URL navigation, the app emits an action-scoped approval card with explicit boundaries: `Allow` / `Allow once`, `Allow for this conversation`, confirmed `Always allow` / `Allow always`, `Deny`, or `Deny with instructions…`. Clarifying questions render as inline multi-choice cards, and Android plan cards expose a one-tap `Proceed` action.

Push notifications split into two separate channels—`Needs you` and `Finished runs`—and **redact sensitive details on locked screens** so internal code snippets or command payloads never leak on a nightstand. On Android, notifications bundle cleanly into a group with inline replies, floating **Android Bubbles**, and `New run` / `Voice run` Quick Settings tiles.

### Diffs, Sandboxed Artifacts & Native Media

- **Code review:** `Review Changes` opens a syntax-highlighted unified diff (line-by-line code change) viewer covering the current turn, while `View File` inspects full workspace files.
- **Interactive artifacts:** Self-contained `.html` and `.svg` artifacts (agent-generated previewable outputs) render inside a state-preserving sandboxed viewer with `Preview` and `Code` toggles.
- **Rich documents:** Native PDF rendering (`Jetpack PDF` on Android; `PDFKit` on iOS), inline video playback, zoomable images, **LaTeX** math (typeset mathematical notation), carousels, and OS-native `Save` / `Share`.
- **Feedback loops:** Inline numbered comments on **Markdown artifacts** can be queued or dispatched immediately (`Send right away`), alongside `Quote` replies on agent messages.

<figure class="mfig">
  <img src="/images/antigravity-mobile/review-artifacts-dec6.avif" alt="Square side-by-side preview of iOS and Android All devices dashboards listing Unread and Idle threads across Remote, MacBook Pro, and Mac Studio" width="1200" height="1200" loading="lazy" />
  <figcaption>Figure 6 — Consistent <code>All devices</code> thread overview on iOS and Android, keeping cloud and local artifact runs scannable side by side. Source: <a href="https://antigravity.google/product/antigravity-mobile/" target="_blank" rel="noopener noreferrer">Antigravity Mobile Product Page</a>.</figcaption>
</figure>

### Live Browser Streaming & Localhost Previews

Running browser subagent cards offer a `Watch live` button that streams frames in real time. On **Remote Control** hosts, tapping `Take control` / `Hand back` (Android) or `Take Control` / `Hand Back` (iOS and iPadOS) gives you direct touch interaction to tap UI elements, navigate pages, or complete a sign-in flow before returning control to the agent. Links pointing to `http://localhost:<port>` open inside an isolated in-app preview—ideal for quick sanity checks, though without persistent sockets.

<figure class="mfig">
  <img src="/images/antigravity-mobile/live-browser-takeover.avif" alt="iOS showing localhost:3000/dashboard with Hand Back button beside Android showing You're in control during live browser takeover" width="1200" height="1200" loading="lazy" />
  <figcaption>Figure 7 — Live browser takeover on a paired Remote Control host: sign in or interact directly inside <code>localhost:3000/dashboard</code>, then hand control back to the agent. Source: <a href="https://antigravity.google/product/antigravity-mobile/" target="_blank" rel="noopener noreferrer">Antigravity Mobile Product Page</a>.</figcaption>
</figure>

### Subagents, Swarm & the Mobile Composer

A persistent status pill above the composer tracks background delegation (`1 subagent running`, `1 subagent waiting` / `needs approval`). Tapping in opens read-only subagent transcripts with a `Stop` button, while the **Swarm** sheet surfaces multi-agent board posts so you can jump straight into individual worker threads.

Inside the composer, developers can switch frontier models, adjust thinking effort (`Low`, `Medium`, `High`, `Extra`, `Max` where supported), pick preset **Orchestrator** variants (Antigravity's planner/executor coordination mode), insert `@` mentions (files, folders, past conversations, rules), invoke `/` commands, Skills, workflows, and **MCP** prompts on Remote Control, attach up to **10 files or photos per turn**, or use built-in microphone **voice dictation**.

---

## 4. Plugin Marketplace & Secure OAuth Architecture

Antigravity Mobile includes a mobile **Plugin Marketplace** to browse, toggle, and authorize integrations spanning **Google Workspace** (Gmail, Google Docs, Sheets, Slides, Drive, Calendar), **GitHub**, **Build with Google** (including the **Google Cloud: Antigravity Apps** plugin on Remote for Google AI Pro and Ultra personal plans), and partner services such as **Linear**, **Notion**, and **Sentry**.

<figure class="mfig">
  <img src="/images/antigravity-mobile/plugins-dec6.avif" alt="iOS and Android Remote plugins marketplace screens listing Google Docs, Drive, Sheets, Slides, Calendar, Gmail, and Figma integrations" width="1200" height="1200" loading="lazy" />
  <figcaption>Figure 8 — Mobile plugin marketplace on iOS and Android for authorizing Workspace, cloud, and partner integrations directly from the phone. Source: <a href="https://antigravity.google/product/antigravity-mobile/" target="_blank" rel="noopener noreferrer">Antigravity Mobile Product Page</a>.</figcaption>
</figure>

Every credential flow uses **OAuth** (Open Authorization, a delegated token-based sign-in protocol) inside hardened system browser sheets—`Chrome Custom Tabs` on Android and `ASWebAuthenticationSession` on iOS—keeping passwords out of embedded WebViews. Plugins that do not use standard redirect OAuth fall back to paste-code OAuth, **API** (Application Programming Interface) keys, or HTTP Basic auth.

Remote Control sessions are **locked behind device authentication by default** (Android biometrics or screen lock; `Face ID`, `Touch ID` on iPhone Duo, or device passcode on iOS/iPadOS). Users can manage this per Google Account under `Settings > Connected machines` / `Connected Machines` (`Require authentication`), and disabling the gate requires a fresh biometric or passcode check.

---

## 5. Adaptive Form Factors: Phones, Foldables, iPhone Duo & iPad Pro

Google built Antigravity Mobile with native platform toolkits rather than wrapping a cross-platform web view—allowing the layout to scale cleanly from one-handed triage to side-by-side code review.

On **Android**, **Material 3** (Google's adaptive design system) scales from compact phones (such as Pixel 11 Pro) into a **hinge-aware two-pane workspace** with a draggable divider on unfolded foldables at the **`600dp+`** (density-independent pixels) logical width breakpoint (such as Pixel 11 Pro Fold).

<figure class="mfig">
  <img src="/images/antigravity-mobile/android-foldable-diff.avif" alt="Pixel 11 Pro displaying single-pane Review Changes diff for rate-limiter.mjs next to an unfolded Pixel 11 Pro Fold two-pane workspace showing chat and diff side by side" width="1440" height="810" loading="lazy" />
  <figcaption>Figure 9 — Android Material 3 adaptive layout: single-pane diff inspection on Pixel 11 Pro expanding into a hinge-aware split view on Pixel 11 Pro Fold (<code>600dp+</code>). Source: <a href="https://antigravity.google/blog/antigravity-mobile/" target="_blank" rel="noopener noreferrer">Google Antigravity Blog</a>.</figcaption>
</figure>

On **iOS and iPadOS**, native **SwiftUI** (Apple's native UI framework) scales from single-hand phone views (such as iPhone 18 Pro) to a **native two-pane split view** on the unfolded **iPhone Duo** (`7.6-inch` inner display) and landscape **iPad Pro**. Both platforms ship system, light, and dark themes alongside three selectable app-logo finishes: `Full color`, `Zenith`, and `Graphite`.

<figure class="mfig">
  <img src="/images/antigravity-mobile/form-factors-ios.avif" alt="iPhone 18 Pro single-hand preview alongside unfolded iPhone Duo split view showing Pulse API Status Monitor and landscape iPad Pro two-pane workspace" width="1440" height="810" loading="lazy" />
  <figcaption>Figure 10 — Native SwiftUI scaling across iPhone 18 Pro, the unfolded 7.6-inch iPhone Duo, and iPad Pro. Source: <a href="https://antigravity.google/product/antigravity-mobile/" target="_blank" rel="noopener noreferrer">Antigravity Mobile Product Page</a>.</figcaption>
</figure>

---

## 6. System Requirements, Accounts, Pricing & Regional Availability

Antigravity Mobile launched with **no waitlist** on December 21, 2026 via Google Play and the Apple App Store. Before installing, check both OS floors and host version requirements:

| Platform / Host | Minimum Version | Distribution & Notes |
| :--- | :--- | :--- |
| **Android** | Android 14 (`API 34`) or later | Google Play (`com.google.android.apps.antigravity`) — phones, foldables (`600dp+`), and Googlebook desktop. **Android Wi-Fi tablets are NOT supported.** |
| **iOS & iPadOS** | iOS 26 / iPadOS 26 or later | Apple App Store (`id6825611661`) — iPhone, iPhone Duo, and iPad. |
| **Antigravity Desktop App** | `2.11.0+` (`2.40.0+` work accounts) | macOS, Windows, or Linux host for Remote Control. |
| **Googlebook Host** | `2026.11.30+` | Supported host for Remote Control. |
| **Antigravity CLI (`agy`)** | `1.1.18+` (`1.5.28+` work accounts) | Run `/remote-control` (or `/remote-control on`) in an active session. |

### Eligible Accounts & Work Admin Rules

| Account Type | Mobile Sign-In | Key Notes & Restrictions |
| :--- | :--- | :--- |
| **Personal Google Account** (`@gmail.com`) | Supported | Covers **Free**, **Google AI Plus**, **Google AI Pro**, and **Google AI Ultra** (higher usage limits and expanded model access on Pro and Ultra). Supports GitHub repo connections and OAuth Marketplace plugins on Remote Agents. |
| **Gemini Team & Google Workspace pay-as-you-go (PAYG)** | Supported (opt-in) | Admins must explicitly enable remote features in the **Gemini Admin Console** (off by default). GitHub repo connections and OAuth Marketplace plugins on Remote Agents are unavailable on Workspace accounts. |
| **Gemini Enterprise** | **NOT supported** | Cannot sign in on mobile; continue using desktop Antigravity App, CLI, or IDE extensions. |

**Regional availability:** Antigravity Mobile is available in all countries and territories where Google Antigravity is supported, **except the European Economic Area (EEA), the United Kingdom (UK), and Switzerland** (including associated territories).

**Benchmarks & quantitative metrics:** Google did **not** publish performance benchmarks, latency numbers, or evaluation scores on the official announcement page. The only concrete quantitative specs in the official documentation are the operational thresholds summarized above: `API 34+` / `iOS 26+`, `600dp+` foldable breakpoint, `7.6-inch` iPhone Duo inner display, standby after `2` active paired computers, and attachment caps (`10` files/turn, `8 MiB` Remote / `20 MiB` Remote Control, `80 MiB` total/turn).

---

## 7. Known Limitations & When to Stay on Desktop

Official documentation is unusually transparent about what Antigravity Mobile intentionally omits at launch. Keep these **11 constraints** in mind before leaving your laptop behind:

1. **No Android Wi-Fi tablets** — Android distribution covers phones, foldables, and Googlebook desktop only.
2. **No Gemini Enterprise accounts** — enterprise sign-in remains restricted to desktop, CLI, and IDE extensions.
3. **Excluded regions** — unavailable in the **EEA** (European Economic Area), the **UK** (United Kingdom), and **Switzerland** (and associated territories).
4. **No file tree, terminal, or Git UI** — inspect diffs and reply/quote to instruct the agent to make edits.
5. **No inline diff line comments** — inline comments work on **Markdown artifacts** only; line-level diff review still requires the desktop App.
6. **No two-way Live Voice mode** — real-time Gemini Live conversation is absent; only composer microphone dictation is included.
7. **No editing rules, MCP configs, hooks, or conversation forks** — installed skills and commands can be invoked, but configuration edits belong on desktop or CLI.
8. **No WebSockets or SSE in localhost previews** — **SSE** (Server-Sent Events) and WebSockets (persistent real-time streaming protocols) are not proxied in `http://localhost:<port>` in-app previews, so live hot-reload requires manual refresh or the host browser.
9. **Remote attachment caps** — up to `10` files/turn, `8 MiB`/file on Remote (`20 MiB`/file on Remote Control), `80 MiB` total/turn; audio, video, and archive files are excluded on Remote.
10. **Orchestrator & permission controls** — custom Orchestrator planner/effort controls and the `Auto` permission preset require a paired Remote Control host (Remote Agents default to `Turbo` unless changed).
11. **Drive pickers & persistent project uploads** — Google Drive file pickers and persistent project file uploads must still be configured on desktop or web.

---

## 8. Glossary

| Term | Meaning |
| :--- | :--- |
| **Remote Agents** | Isolated, Google-managed cloud sandboxes running autonomous agent tasks without keeping a local machine online. |
| **Remote Control** | Direct encrypted pairing from Antigravity Mobile to a local Antigravity Desktop App, Googlebook, or CLI (`agy`) host. |
| **WebRTC** | Web Real-Time Communication — encrypted transport protocol powering direct (`LAN`) and relayed Remote Control sessions. |
| **OAuth** | Open Authorization — delegated sign-in flow executed via `Chrome Custom Tabs` (Android) or `ASWebAuthenticationSession` (iOS). |
| **MCP** | Model Context Protocol — standard interface for exposing external tools, prompts, and data sources to agents. |
| **Git Worktree** | Git feature attaching multiple isolated working directories to one repository so agents never collide with your primary checkout. |
| **SSE / WebSockets** | Persistent streaming protocols unsupported inside Antigravity Mobile's isolated `http://localhost:<port>` preview. |
| **EEA** | European Economic Area — currently excluded from mobile availability alongside the UK and Switzerland. |
| **API 34 / Material 3 / 600dp+** | Android 14 SDK baseline, Google's adaptive design system, and the logical width breakpoint for two-pane foldable layouts. |
| **App Links / Universal Links** | Deep-linking standards routing `antigravity.google.com/r/...` and `/remote/...` handoff URLs directly into the native app. |
| **Orchestrator** | Planner/executor preset mode coordinating agent work (custom controls require Remote Control). |
| **Swarm** | Multi-agent coordination sheet linking coordinator board posts directly to worker threads. |
| **Gemini Admin Console** | Administrator console where Workspace/Team remote features must be explicitly enabled (off by default). |
| **Google AI Plus / Pro / Ultra** | Consumer Google AI tiers governing Remote Agents usage limits and expanded model access. |

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://antigravity.google/blog/antigravity-mobile/" target="_blank" rel="noopener noreferrer">Introducing Google Antigravity on Android and iOS</a> · <a href="https://antigravity.google/product/antigravity-mobile/" target="_blank" rel="noopener noreferrer">Antigravity Mobile Product Page</a> · <a href="https://antigravity.google/docs/mobile/overview/" target="_blank" rel="noopener noreferrer">Mobile Overview</a> · <a href="https://antigravity.google/docs/mobile/getting-started/" target="_blank" rel="noopener noreferrer">Get Started</a> · <a href="https://antigravity.google/docs/mobile/workflows/" target="_blank" rel="noopener noreferrer">Mobile Workflows &amp; UI</a> · <a href="https://antigravity.google/docs/remote-agents/" target="_blank" rel="noopener noreferrer">Remote Agents</a> · <a href="https://antigravity.google/docs/remote-control/" target="_blank" rel="noopener noreferrer">Remote Control</a> · <a href="https://antigravity.google/docs/plugins/" target="_blank" rel="noopener noreferrer">Plugins</a> · <a href="https://antigravity.google/docs/workspace/" target="_blank" rel="noopener noreferrer">Google Workspace Accounts</a> · <a href="https://antigravity.google/docs/teams/" target="_blank" rel="noopener noreferrer">Gemini Team Plans</a> · <a href="https://antigravity.google/docs/faq/" target="_blank" rel="noopener noreferrer">FAQ (Regional Availability)</a> · <a href="https://antigravity.google/pricing/" target="_blank" rel="noopener noreferrer">Pricing</a> · <a href="https://play.google.com/store/apps/details?id=com.google.android.apps.antigravity" target="_blank" rel="noopener noreferrer">Google Play</a> · <a href="https://apps.apple.com/app/google-antigravity/id6825611661" target="_blank" rel="noopener noreferrer">Apple App Store</a></p>
