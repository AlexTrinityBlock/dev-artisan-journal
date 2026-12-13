---
title: "Claude Code Auto-Compact Drops to 400K on 1M Models: Why -p, SDK Runs, and Telemetry-Off Environments Got It First"
description: "Breaking down Claude Code v2.1.334's shift from 1M to a 400K per-model auto-compact default (~367K trigger): why Anthropic lowered it, how -p and Agent SDK runs behave, why 3rd-party/telemetry-off environments get it immediately, and how to opt out with /autocompact 1m."
pubDate: 2026-12-02T17:58:49+01:00
category: "Engineering"
tags: ["Claude Code", "AI Agents", "Context Management", "Auto-Compact", "Agent SDK", "CLI"]
keywords: ["Claude Code", "Auto-Compact 400K", "Claude Agent SDK", "Context Management", "Context Engineering", "Token Optimization", "Coding Agents", "Agentic AI", "AI Engineer", "Developer Productivity"]
featured: false
author: "Alex.Hsiao"
readTime: "5 min read"
cardImage: "./cover.webp"
cardImageAlt: "Monochrome editorial cover comparing Claude Code auto-compact at 1M (~967K trigger) versus the new 400K default (~367K trigger)"
---

# Claude Code Auto-Compact Drops to 400K on 1M Models: Why `-p`, SDK Runs, and Telemetry-Off Environments Got It First

If your Claude Code session suddenly started compacting around **37%** on the status line instead of running all the way past 95%, you did not hit a bug—and your model did not quietly shrink to a smaller context window. Starting with **Claude Code v2.1.334** (December 1, 2026), Anthropic changed the default `auto` auto-compact window on native 1M-context models from **1M** down to **400K**. Because `used_percentage` in the status line still divides by the full 1M native window, compaction now fires at roughly **~367K tokens** (`~37%`), leaving a **~33K** compaction buffer.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://code.claude.com/docs/en/changelog" target="_blank" rel="noopener noreferrer">Claude Code Changelog v2.1.334</a> · <a href="https://code.claude.com/docs/en/model-config" target="_blank" rel="noopener noreferrer">Model Configuration — Compaction near 400K on a 1M model</a> · <a href="https://code.claude.com/docs/en/env-vars" target="_blank" rel="noopener noreferrer">Environment Variables — Features that need feature-flag fetching</a> · Related: <a href="/blog/2026/12-dense-agent-compaction/">Dense Agent Compaction</a> · <a href="/blog/2026/12-agent-tool-awareness/">Agent Tool Awareness</a></p>

The changelog note also carried a curious parenthetical: **`(rolling out; on now with third-party providers or telemetry off)`**. That single line explains why Bedrock, Vertex AI, Foundry, and privacy-hardened CI runners saw the 400K threshold on day one while standard first-party CLI users saw a gradual rollout—and why `-p` (headless print) and Agent SDK runs behave the same way under the hood.

<figure class="mfig-fig">
<figcaption>
<div class="mfig-fig-title">FIG 01 // Auto-Compact Shift on 1M Native Models (v2.1.334)</div>
<p class="mfig-fig-sub">Comparing the legacy 1M ceiling (~967K trigger) against the new 400K default (~367K trigger, 37% on the 1M status line) while preserving the ~33K compaction buffer.</p>
</figcaption>
<img src="/images/claude-code-autocompact-400k/autocompact-400k-shift.svg" alt="Comparison diagram showing Claude Code 1M native context window before and after v2.1.334: legacy ~967K trigger vs new 400K default with ~367K trigger and ~33K buffer" loading="lazy" />
<div class="mfig-fig-src">SOURCE: CLAUDE CODE CHANGELOG v2.1.334 &amp; MODEL CONFIGURATION DOCS</div>
</figure>

## 1. What Changed in v2.1.334

In Claude Code v2.1.334, the per-model auto-compact setting (`auto`) on native 1M-context models—including **Fable**, **Sonnet 5+**, **Haiku 5.5**, and **Opus 4.7+**—moved from a 1M compaction ceiling to **400K**:

| Setting on 1M Model | Effective Window | Compact Buffer | Compaction Trigger | Status-Line `used_percentage` |
| --- | --- | --- | --- | --- |
| Previous `auto` (pre-v2.1.334) | `1,000K` | `~33K` | `~967K` | `~97%` |
| New `auto` (v2.1.334+) | `400K` | `~33K` | `~367K` | `~37%` |
| Explicit `/autocompact 1m` | `1,000K` | `~33K` | `~967K` | `~97%` |

Two details trip people up immediately:

1. **The status line denominator did not change.** `used_percentage` still reports utilization against the model's full **1M** native window. Seeing compaction fire at `37%` feels abrupt until you remember that `367K / 1,000K = 36.7%`.
2. **The buffer is still ~33K.** Compaction triggers at `effective_window - ~33K`, so a 400K window yields ~367K of active prompt + history before summarization runs.

Use the interactive calculator below to simulate how session mode, telemetry environment, `/autocompact` overrides, and base prompt size interact:

<div id="ac400-demo" data-lang="en"></div>
<script src="/js/autocompact-400k-demo.js" defer></script>

## 2. Why Anthropic Lowered the Default to 400K

LLM APIs are stateless: **every single turn resends the entire conversation history**. In a long agentic session filled with file reads, grep results, and test logs, letting context grow to 967K means every subsequent tool call pays input-token latency and cost on nearly a million tokens of accumulated history—even when most of those earlier tool outputs are stale.

Compacting earlier at **~367K** keeps subsequent turns smaller, cuts cumulative long-session token spend, and reduces the latency drag of giant prompt prefixes. Of course, compacting earlier only helps if the summary preserves exact task state rather than vague prose—a failure mode we examined in [Dense Agent Compaction](/blog/2026/12-dense-agent-compaction/).

## 3. Why `-p`, Agent SDK, and Telemetry-Off Environments Got It First

Understanding the rollout note requires separating **code path** from **feature-flag delivery**:

- **`-p` (print/headless) and Agent SDK share the same auto-compact window logic.** Non-interactive `-p` runs and Agent SDK sessions do not run a separate compaction formula; they resolve `auto` through the same per-model window logic as the interactive CLI, including the 400K default once enabled in that environment.
- **Why 3rd-party providers and telemetry-off got it immediately:** First-party Claude Code sessions with telemetry enabled fetch remote feature flags, allowing Anthropic to roll out the 400K default gradually across cohorts. By contrast, **third-party providers** (Amazon Bedrock, Google Vertex AI / Agent Platform, and Microsoft Foundry) and **telemetry-off environments** skip feature-flag fetching altogether. Without a remote flag gate, v2.1.334 falls back directly to its new built-in default: **400K on now**.

Any of the following environment variables disables feature-flag fetching and puts your CLI, `-p`, or SDK run straight onto the 400K built-in default in v2.1.334+:

- `DISABLE_TELEMETRY=1`
- `DO_NOT_TRACK=1`
- `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC=1`
- `CLAUDE_CODE_DISABLE_FEATURE_FLAGS=1`

## 4. The 4 Cases That Still Pass 400K (and How to Opt Out)

Even on v2.1.334, Anthropic documented **four situations** where a 1M session still crosses 400K without manual intervention:

1. **Large base prompt + tools (`>~180K`):** If your system prompt, `CLAUDE.md` files, and MCP tool definitions already exceed `~180K` tokens at session start, Claude Code automatically raises the auto-compact window above 400K so you are not trapped in immediate compaction loops. (See [Agent Tool Awareness](/blog/2026/12-agent-tool-awareness/) for keeping tool schemas lean.)
2. **Resuming an older `>400K` session (`--resume`):** Sessions already past 400K on disk are allowed to continue rather than forcibly truncating on resume.
3. **Scheduled tasks:** Desktop, Cloud, and self-hosted scheduled tasks retain the larger window behavior by default.
4. **Pre-v2.1.334 builds:** Any pinned binary or container image older than v2.1.334 keeps the legacy 1M `auto` ceiling.

If you intentionally want the full 1M runway—for example, during a large cross-repo refactor where early summarization loses file coordinates—you have four ways to override the 400K default:

- **In-session slash command:** Run `/autocompact 1m` (or pick a custom ceiling like `/autocompact 500k`, or reset with `/autocompact auto`).
- **Interactive settings UI:** Open `/config` and adjust the **Auto-compact window** row.
- **CLI flag (great for `-p` and CI scripts):** Pass `--autocompact 1m` on launch.
- **Environment variable (great for Agent SDK and containers):** Set `CLAUDE_CODE_AUTO_COMPACT_WINDOW=1m` (or a specific token ceiling like `250k` for tighter cost control).

<p class="mfig-source-note"><span class="mfig-source-label">CANONICAL REFERENCES</span> <a href="https://code.claude.com/docs/en/changelog" target="_blank" rel="noopener noreferrer">Changelog (v2.1.334)</a> · <a href="https://code.claude.com/docs/en/model-config" target="_blank" rel="noopener noreferrer">Model Configuration</a> · <a href="https://code.claude.com/docs/en/env-vars" target="_blank" rel="noopener noreferrer">Environment Variables</a> · <a href="https://code.claude.com/docs/en/commands" target="_blank" rel="noopener noreferrer">Slash Commands (/autocompact, /config)</a> · <a href="https://code.claude.com/docs/en/headless" target="_blank" rel="noopener noreferrer">Headless Mode (-p)</a> · <a href="https://github.com/anthropics/claude-code/blob/main/CHANGELOG.md" target="_blank" rel="noopener noreferrer">GitHub CHANGELOG.md</a></p>
