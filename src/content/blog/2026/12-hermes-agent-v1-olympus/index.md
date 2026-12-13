---
title: "Hermes Agent v1.0.0 — The Olympus Release: Always-On Resident Architecture, Self-Managing Prompt Cache & Unified Cloud"
description: "A comprehensive engineering deep-dive into Nous Research's Hermes Agent v1.0.0 (The Olympus Release): 22,110+ commits since v0.23.0, redesigned Desktop & Webapp, Hermes Cloud auto-discovery, reverse computer control, self-managing prompt caching (~15% API savings), crash-resilient subagents, unified MCP, and delta packaging."
pubDate: 2026-12-13T06:19:47+01:00
category: "AI Agents"
tags: ["Hermes Agent", "Nous Research", "AI Agents", "Prompt Caching", "MCP", "Subagents", "Desktop App", "Open Source"]
keywords: ["Hermes Agent v1.0.0", "Hermes Agent Olympus Release", "Nous Research Hermes Agent", "Hermes Desktop Webapp", "Hermes Cloud Machines", "prompt_caching cache_ttl auto", "Hermes subagent auto_resume", "Hermes Gateway daemon", "Model Context Protocol MCP", "Hermes Market plugin catalog", "Hermes reverse computer control", "MSIX delta updates Hermes", "Gemini 4 Neon GPT-6.2 Claude Mythos 5.2", "unattended AI agent guardrails", "cross-machine agent group chat", "open source autonomous agent 2026"]
featured: false
author: "Alex.Hsiao"
readTime: "12 min read"
cardImage: ./cover.webp
cardImageAlt: "Editorial cover for Hermes Agent v1.0.0 The Olympus Release showcasing the resident AI agent platform, unified cloud machines, and self-managing prompt cache"
---

# Hermes Agent v1.0.0 — The Olympus Release: Always-On Resident Architecture, Self-Managing Prompt Cache & Unified Cloud

Released on **December 8, 2026**, **Hermes Agent v1.0.0 ("The Olympus Release")** marks the moment Nous Research's open-source agent platform crosses from a promising terminal-first assistant into an **always-on, resident AI operating layer**. If `v0.22.0` got users through the door and `v0.23.0` built the hearth, `v1.0.0` is the summit: an agent you can leave running across laptops, SSH servers, and Hermes Cloud machines without babysitting restarts, broken MCP connections, or expiring prompt caches. The sheer engineering velocity behind this milestone is staggering—since `v0.23.0`, the repository logged **~22,110 commits**, **~5,345 merged PRs** (roughly half of them plugin-catalog entries), **~18,380 changed files**, **~1,562,000 insertions**, **~442,000 deletions**, **~3,340 closed issues**, and contributions from **more than 2,300 developers** (rolling up `v0.23.1` through `v0.23.6` along the way).

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/NousResearch/hermes-agent/releases/tag/v1.0.0" target="_blank" rel="noopener noreferrer">Hermes Agent v1.0.0 — The Olympus Release</a> · <a href="https://github.com/NousResearch/hermes-agent" target="_blank" rel="noopener noreferrer">NousResearch/hermes-agent</a> · <a href="https://hermesagent.com" target="_blank" rel="noopener noreferrer">hermesagent.com</a></p>

| Metric (Since v0.23.0) | Scale in v1.0.0 | Engineering Significance |
| :--- | :--- | :--- |
| **Commits** | ~22,110 | Continuous iteration across core runtime, UI, and gateway |
| **Merged PRs** | ~5,345 | ~50% core engineering, ~50% plugin catalog expansion |
| **Files Changed** | ~18,380 | +1,562,000 insertions / -442,000 deletions |
| **Issues Closed** | ~3,340 | Major reliability sweep across CLI, Desktop, Telegram & MCP |
| **Contributors** | ~2,300+ | Core Nous team + massive global open-source community |
| **Plugin Catalog** | 1,051 → 2,918 entries | Nearly 3x growth; Verified vendor tier expanded from 9 to 20 |

---

## 1. Plain-Language Primer: Six Core Concepts in v1.0.0

Before diving into the release changelog, it helps to demystify six architectural terms that define how Hermes v1.0.0 behaves in day-to-day use—especially if you are not a full-time systems engineer:

- **Gateway Daemon:** Think of the Gateway as the always-on engine room running silently in the background. Even when you close the Hermes Desktop window or shut your browser, the Gateway stays awake at login so your Telegram/Discord bots, scheduled routines, mobile notifications, and multi-bot group chats keep running.
- **Prompt Caching & `cache_ttl: auto`:** Model providers charge significantly less when they can reuse ("cache") the long conversation history you already sent. However, that cache expires after a timeout (typically 5 minutes or 1 hour). With `prompt_caching.cache_ttl: auto`, Hermes acts like a smart thermostat: it sends tiny keep-alive pings only while keeping the cache warm is cheaper than re-sending the whole prompt, and automatically summarizes ("compacts") an idle chat right before the cache expires—delivering roughly **15% API cost savings** in practice.
- **Subagent `auto_resume`:** When a main agent delegates a coding or research task to a background helper ("subagent") in its own git worktree, a crash, gateway restart, or API rate limit used to wipe that progress. With `delegation.auto_resume: true`, Hermes picks the helper back up in its exact folder and conversation state without starting over.
- **MCP (Model Context Protocol):** A universal plug standard that lets Hermes talk to external apps and data sources—like Gmail, Google Calendar, Microsoft Entra, monday.com, or local dev tools. Instead of configuring each server in scattered JSON files, v1.0.0 unifies every MCP server on one screen.
- **MSIX & AppImage Delta Updates:** Instead of re-downloading a full 300+ MB installer every time Hermes updates, delta updates download only the changed binary blocks (~50x faster future updates) and fetch Chromium on demand only when you first open a browser task.
- **Unattended Guardrails:** When an agent wakes up on its own (via a cron schedule, webhook, or Kanban board) with no human watching, v1.0.0 enforces a hard safety floor that blocks merging PRs, cutting releases, or pushing to `main`/`master`—no matter how the shell command is disguised.

| Concept | What It Solves | v1.0.0 Default Behavior |
| :--- | :--- | :--- |
| **Gateway Daemon** | Bots & routines dying when Desktop closes | Starts at login; hot-adds channels without restart |
| **Prompt Cache (`auto`)** | Paying full price after idle cache expiry | ~15% API savings; live status bar countdown |
| **Subagent `auto_resume`** | Lost work on crashes, restarts, or limits | Resumes in-place (`delegate_task(action="continue")`) |
| **Unified MCP** | Fragmented config & infinitely respawning servers | Single `/mcp` screen; exponential backoff; live toggles |
| **Delta Packaging** | Slow ~1 hr remote upgrades & 200 MiB bloat | MSIX/AppImage deltas; on-demand Chromium |
| **Unattended Guardrails** | Autonomous cron/webhook jobs shipping broken code | Blocks `main` push/merge/release; `/yolo` admin-only |

---

## 2. Redesigned Desktop & Webapp + Unified Local, SSH & Hermes Cloud

The most visible change in v1.0.0 is a **complete redesign of Hermes Desktop and the Webapp**, enabled by default. Both surfaces now share a clean, unified workspace built around a single left navigation rail—**Chats, Agents, Connections, Capabilities, Library, Routines, and Settings**—paired with a sidebar grouped by **machine, agent, and project**.

<figure class="mfig">
  <img src="/images/hermes-agent-v1-olympus/fig01-hermes-desktop-app.avif" alt="Redesigned Hermes Desktop application showing the left navigation rail, machine-grouped sidebar, per-agent Overview, and split view" loading="lazy" />
  <figcaption>Figure 1 — The redesigned Hermes Desktop workspace featuring the unified navigation rail, machine/agent/project sidebar, live subagent indicators, and split-view panes. Source: <a href="https://github.com/NousResearch/hermes-agent/releases/tag/v1.0.0" target="_blank" rel="noopener noreferrer">Hermes Agent v1.0.0 Release</a>.</figcaption>
</figure>

Every agent gets its own dedicated hub (**Overview**, **History**, and **Settings**) along with one of **256 synced agent orbs** that carry consistently across Desktop, Bot Mode, and the gateway. You can right-click any page to **Open in split**, switch between **Simple** and **Engineer** layouts, or flip back to the **Classic** layout in one click under `Settings → Appearance` without losing a single chat or setting.

<figure class="mfig">
  <img src="/images/hermes-agent-v1-olympus/fig02-hermes-webapp.avif" alt="Hermes Webapp interface displaying unified Machines discovery, saved SSH connections, and browser-based chat management" loading="lazy" />
  <figcaption>Figure 2 — The Hermes Webapp mirrors Desktop's navigation rail and Saved Connections list, letting you pop relayed machine chats into browser tabs and manage remote SSH or Cloud agents seamlessly. Source: <a href="https://hermesagent.com" target="_blank" rel="noopener noreferrer">hermesagent.com</a>.</figcaption>
</figure>

### Unified Local, Remote SSH & Hermes Cloud (`Machines`)

Managing agents across multiple computers used to mean juggling URLs, gateway tokens, and SSH tunnels. In v1.0.0:

- **Zero-Config Hermes Cloud Discovery:** Sign in to your Nous account and every **Hermes Cloud** machine on your account automatically appears on the **Machines** page in both Desktop and the Webapp. Sleeping cloud machines stay asleep during background polls and wake only when you open one.
- **Shared SSH Gateways:** When Desktop connects to a remote box over SSH, it now attaches directly to the gateway already running on that host instead of spawning a duplicate one (opt out with `--no-ssh-gateway-attach`).
- **1-File Backup & 2-Click Transfer:** Under `Settings → Backup & Transfer`, you can export an entire agent—profiles, memory, skills, schedules, and chat history—into a single archive file, or migrate it onto a Hermes Cloud agent in two clicks (with an **Undo** safety net). On headless servers, `hermes cloud transfer` performs the exact same migration over SSH.

### Reverse Control: "Your Computer" (Opt-In)

When your agent is running remotely—on a Hermes Cloud machine, an SSH server, or a remote URL—it can now reach back to run terminal commands, read/edit files, and drive the screen on the local machine where Desktop is open. Saying *"check my Downloads folder"* or *"run this on my laptop"* just works. Because reverse control crosses machine boundaries, it is **off by default**: enable it under `Settings → Machines → Your computer`, and choose **Ask every time** (rendering an *Allow once / Allow for this chat / Deny* card inline) or **Always allow**. Dangerous-command approvals still apply, and API keys are automatically stripped from execution environments.

---

## 3. Always-On Gateway, Cross-Machine Group Chats & Routine Inbox

Underneath the new UI, Hermes v1.0.0 behaves like a true resident daemon rather than a transient CLI script.

<figure class="mfig">
  <img src="/images/hermes-agent-v1-olympus/fig03-architecture-en.svg" alt="Hermes Agent v1.0.0 Always-On Gateway and Cross-Machine Architecture Diagram" loading="lazy" />
  <figcaption>Figure 3 — Hermes v1.0.0 architecture: the Always-On Gateway daemon bridges Desktop/Webapp, cross-machine Bot Group Chats, hot-swapped messaging adapters, Routine Inbox, and local or remote execution targets.</figcaption>
</figure>

### Always-On Gateway & Polite Restarts

- **Starts at Login:** New installs automatically configure Hermes to run in the background at login (`Settings → System → Startup` or `hermes gateway install`), keeping messaging bots, routines, and mobile connectors alive across reboots.
- **Live Channel Hot-Swap:** Adding a bot token, toggling a channel in Desktop, or installing a messaging plugin now connects just that adapter within seconds—no full gateway restart required.
- **Polite Restarts (Graceful Drain):** Previously, a restart request refused new messages for up to 30 minutes and killed in-flight work. Now, the gateway keeps serving active turns and restarts cleanly the moment work settles. Desktop and the Webapp list the exact chats an update is waiting on; if you genuinely want an immediate kill, `hermes update --force` is available.
- **Process & Housekeeping Isolation:** On Linux, foreground commands run inside their own `systemd` scope so a memory-hungry build cannot OOM-kill the gateway. Scratch folders prune hourly, and headless gateways warn their home channel before a Nous Portal sign-in expires.

### Cross-Machine Group Chats & Routine Inbox

Every **Group Chat** now runs directly on a gateway, meaning multi-bot rooms keep collaborating even when Desktop is closed—and can seat bots (including named profiles) hosted on *other computers' gateways*. You can add or remove bots mid-conversation without losing room history, inspect which tools each bot invoked and how long they took, and monitor a **"Waiting on teammates"** card showing queued, working, or blocked teammates.

Meanwhile, scheduled jobs created from Desktop or the Webapp no longer clutter the originating chat thread. Instead, finished runs land in a dedicated **Inbox** in the sidebar with unread badges and system notifications; replying to any Inbox item promotes it into a full interactive chat with the complete Desktop toolset.

---

## 4. Self-Managing Prompt Caching, Leaner Context & Crash-Resilient Subagents

Token efficiency and long-running durability received a ground-up overhaul in v1.0.0.

<figure class="mfig">
  <img src="/images/hermes-agent-v1-olympus/fig04-cache-lifecycle-en.svg" alt="Hermes Agent v1.0.0 Self-Managing Prompt Cache Lifecycle Diagram" loading="lazy" />
  <figcaption>Figure 4 — Self-managing prompt cache lifecycle (<code>prompt_caching.cache_ttl: auto</code>): Hermes tracks provider cache TTLs, fires cheap keep-alives only while cost-effective, and compacts idle chats before expiry.</figcaption>
</figure>

### Self-Managing Prompt Caching (`cache_ttl: auto`)

A single unified clock now tracks what each request asked the provider to cache and what was actually retained. Enabled by default via `prompt_caching.cache_ttl: auto` (using a **1-hour TTL** for interactive human chats and a **5-minute TTL** for subagents, cron jobs, and one-shot runs):

1. **Smart Keep-Alives vs. Idle Compaction:** Hermes keeps a chat's cache warm with lightweight keep-alives *only* while doing so is cheaper than re-sending the uncached prompt (including while a long reply is still streaming). Once keep-alives stop paying off, Hermes compacts the idle chat right before the cache expires—yielding roughly **15% API cost savings**.
2. **Live Visibility:** Both the Desktop status bar (`Cache live · 4m`) and CLI commands (`/usage`, `/context`) display a live countdown so you know exactly when stepping away will incur a cache miss.
3. **Sibling Subagent Sharing & Archived Output:** Subagents spawned by the same parent now share cached prefixes on OpenAI models (where they previously shared nothing) and share nearly their entire prompt on Claude. Furthermore, old tool outputs dropped during compaction on the local terminal backend are archived byte-for-byte on disk with a `read_file` pointer—nothing is ever permanently lost.

### Leaner Tool Payloads & Faster Checks

Every single request now sends **~2,600 fewer prompt tokens** thanks to three tool-schema trims and moving `manage_connections` and text-to-speech behind on-demand **Tool Search**. Code edits are type-checked in **~20 ms** on warm runs using `ty` (Python) and `tsrs` (TypeScript), with `pyright`/`tsserver` as fallbacks, while mistyped tool names are rejected outright instead of silently executing a different tool.

### Crash-Resilient Subagents

Subagents in v1.0.0 no longer die permanently when a gateway restarts, a worker crashes, or a provider hits a usage cap:

- **`delegation.auto_resume: true` & `delegate_task(action="continue")`:** Interrupted subagents resume inside their own conversation and git worktree, and with `auto_resume` enabled the gateway recovers them automatically without waking the parent until a real answer is ready.
- **No 250-Step Cap & Worktree Visibility:** Subagents no longer hit a hardcoded 250-iteration ceiling (set `delegation.max_iterations` if you want one back). When multiple helpers work in parallel git worktrees, the composer displays an **"N branches"** list showing each branch, its owner, and its live PR state.

---

## 5. Unified MCP, 1-Question Setup, Plugin Ecosystem & Frontier Models

### Unified `/mcp` & Self-Healing Connections

Typing `/mcp` in chat or `hermes mcp` in the terminal—or opening **Connections** in Desktop—now presents a single unified control plane for every MCP server, including servers bundled inside plugins. You can toggle individual tools on and off **live without reconnecting**, sign in or out, and inspect status in one place.

Reliability got just as much attention: restarted MCP servers reconnect automatically (queuing in-flight calls until ready), permanently broken servers back off exponentially from **5 minutes up to hourly** instead of respawning endlessly, and OAuth flows now support **Google (Gmail & Calendar)**, **Microsoft Entra multi-tenant**, and **monday.com**. Servers marked `trust: untrusted` require explicit approval even for tools claiming to be read-only.

### 1-Question `hermes setup` & Tripled Plugin Catalog

First-run onboarding (`hermes setup`) has been distilled from five screens down to **one question**: *how do you want to power Hermes?* Pick the built-in **free model** and you are chatting immediately with **no account, no API key, and no unrequested background service**.

Meanwhile, the plugin ecosystem—now branded **Hermes Market**—nearly tripled from **1,051 to 2,918 entries**, with the **Verified** vendor tier growing from **9 to 20** (including Adaption, Apify, Fish Audio, NVIDIA Compass/NVFLARE/Switchyard, Obsidian, OpenShell, Stream, Together, and Tripo3D). New CLI tooling (`hermes plugins config <name>`, `hermes plugins validate`) and the default-installed **Hermes Mobile** connector (quiet until paired) round out the ecosystem, while six messaging platforms (Feishu/Lark, Weixin, QQ Bot as official plugins; DingTalk, WeCom, Yuanbao as Hermes Labs plugins) moved out of core to keep the base runtime lean.

### Frontier Models Ready Out of the Box

v1.0.0 ships with updated model pickers featuring **Gemini 4 Neon, Hydrogen, and Carbon** (Nous Portal, OpenRouter, Vertex), **GPT-6.2 Astra and Sol** (+ Pro, including a `-900k` large-context option on Codex subscriptions), **Claude Mythos 5.2** (with `/fast` mode and **1M context**), **Claude Fable 5.2**, **MiniMax-M4 / M3.1-Flash**, **Amazon Ergo 1.0**, and **Qwen4 35B-A3B** in the local catalog.

---

## 6. Packaging Overhaul, Security Hardening & Upgrade Checklist

### ~50x Faster Future Updates (One-Time Reinstall Note)

Hermes v1.0.0 overhauls desktop and CLI packaging:
- **Delta & Background Staging:** Linux **AppImages** now support in-app delta downloads, and Windows **MSIX** (`.msixbundle`) updates stage silently in the background while Hermes runs—cutting update downtime to **~20 seconds** and slashing remote Windows upgrades from **over an hour to ~5 minutes** (~50x faster future updates).
- **200 MiB Smaller Downloads:** Desktop bundles no longer ship Chromium; the browser tool downloads it on first use, saving ~200 MiB per platform download.
- **Important for Existing Users:** Because the new delta updater lives inside the v1.0.0 package architecture, **existing users should perform a clean reinstall once** to unlock the ~50x faster delta updates going forward.

### Security & Quality-of-Life Highlights

| Area | What Changed in v1.0.0 | Practical Impact |
| :--- | :--- | :--- |
| **Unattended Guardrails** | Autonomous turns (cron, Kanban, webhooks) block `main`/`master` pushes, merges & releases | Prevents unsupervised bots from shipping broken code; `/yolo` is admin-only in private chat |
| **In-App Browser & OTP** | Vault, Bitwarden, 1Password autofill + "Use My Real Browser Profile" | Private Slack/Discord "Enter code" modal keeps 2FA/OTP codes completely hidden from the model |
| **Rewind (`Esc Esc`)** | Double-press `Esc` to browse transcript inline (`←/→` + `Enter` to edit, `f` to fork) | Replaces modal picker; nothing is deleted until you resend |
| **Terminal Speed & Secrets** | Secrets stay in memory instead of on-disk shell snapshots | Trivial local commands run ~2x faster (~30 ms → ~15 ms) with zero secret disk leaks |
| **Webhook Auth** | Body-only `X-Webhook-Signature` rejected with `401` | Generic senders must migrate to `X-Webhook-Signature-V2` + `X-Webhook-Timestamp` |
| **Slash Commands** | `/reload mcp`, `/reload skills`, `/verbose`, `/resume`, `/loop` | Replaces `/reload-mcp`, `/reload-skills`, `/heartbeat` (old names hint the new spelling) |

Whether you are running a single local coding assistant or orchestrating a fleet of cross-machine bots across SSH and Hermes Cloud, **Hermes Agent v1.0.0** delivers the reliability, cost-awareness, and safety boundaries required to finally leave an agent running 24/7.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/NousResearch/hermes-agent/releases/tag/v1.0.0" target="_blank" rel="noopener noreferrer">Hermes Agent v1.0.0 — The Olympus Release (GitHub Release)</a> · <a href="https://github.com/NousResearch/hermes-agent" target="_blank" rel="noopener noreferrer">NousResearch/hermes-agent Repository</a> · <a href="https://hermesagent.com" target="_blank" rel="noopener noreferrer">Hermes Agent Official Site</a></p>
