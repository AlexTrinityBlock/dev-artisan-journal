---
title: "Antigravity CLI (agy) Complete Guide: Slash Commands, SubAgents, and Customizations"
description: "A practical, zero-to-power-user guide to Google Antigravity CLI (agy) featuring two interactive HTML/CSS/JS labs, architecture diagrams, and verified workflows for slash commands, reactive SubAgents, AGENTS.md, Skills, Hooks, and MCP."
pubDate: 2026-11-29T11:34:56+01:00
category: "AI"
tags: ["Antigravity", "CLI", "AI Agent", "SubAgent", "Developer Tools", "Automation"]
keywords: ["Antigravity CLI", "agy CLI", "Agentic AI", "SubAgent Architecture", "Model Context Protocol", "AGENTS.md", "Context Engineering", "AI Coding Agent", "AI Engineer", "Developer Productivity"]
featured: false
author: "Alex.Hsiao"
readTime: "12 min read"
cardImage: "./cover.webp"
cardImageAlt: "Official Google Antigravity CLI launch banner featuring the multicolored pixelated Antigravity A mark and Google Antigravity CLI wordmark against a dark blue orbital particle field"
---

# Antigravity CLI (agy) Complete Guide: Slash Commands, SubAgents, and Customizations

The first time most engineers run `agy` in a terminal, it is easy to mistake it for yet another chat window ported to the command line. After two weeks of real work, the difference becomes unmistakable: **Antigravity CLI (`agy`) is not a plain chatbot — it is an autonomous agentic harness anchored directly inside your repository.**

It reads and edits code, executes tests inside an OS-level terminal sandbox, switches cleanly between planning and execution via slash commands, delegates heavy work to parallel background **SubAgents** (with event-driven **Reactive Wakeup** and zero polling loops), and loads version-controlled project customizations — `AGENTS.md`, Rules, Skills, Hooks, and MCP servers — so team standards become automatic engineering discipline on every launch.

<p class="mfig-source-note"><span class="mfig-source-label">OFFICIAL DOCS</span> <a href="https://antigravity.google/blog/introducing-google-antigravity-cli">Antigravity CLI Announcement</a> · <a href="https://antigravity.google/docs/getting-started">Getting Started</a> · <a href="https://antigravity.google/docs/cli/reference">CLI Reference</a> · <a href="https://antigravity.google/docs/cli/modes">CLI Modes</a> · <a href="https://antigravity.google/docs/cli/best-practices">CLI Best Practices</a> · <a href="https://antigravity.google/docs/subagents">Subagents</a> · <a href="https://antigravity.google/docs/skills">Skills</a> &amp; <a href="https://antigravity.google/docs/rules">Rules</a></p>

Before walking through each layer step by step, try the **live interactive `agy` terminal simulator** below. Click any slash-command chip — or type `/plan`, `/learn`, `/compact`, `/diff`, `/rewind`, or `agy --help` into the prompt and press Enter — to inspect what `agy` triggers under the hood.

<section class="agy-lab" data-agy-terminal data-lang="en" aria-labelledby="agy-lab1-title">
  <div class="agy-lab-head">
    <div>
      <span class="agy-lab-kicker">LIVE INTERACTIVE LAB // 01 · SLASH COMMAND TERMINAL SIMULATOR</span>
      <h3 class="agy-lab-title" id="agy-lab1-title">Test-Drive Core agy Slash Commands</h3>
      <p class="agy-lab-sub">Click a command chip or type a command below (such as <code>/plan</code>, <code>/learn</code>, <code>/diff</code>, <code>agy --help</code>) and press Enter to see intent, tools, and context impact.</p>
    </div>
    <span class="agy-lab-badge">INTERACTIVE · HTML/CSS/JS</span>
  </div>
  <div class="agy-term-wrap">
    <div class="agy-term-bar">
      <span class="agy-term-dots" aria-hidden="true"><span class="agy-term-dot"></span><span class="agy-term-dot"></span><span class="agy-term-dot agy-term-dot--gold"></span></span>
      <span class="agy-term-session">agy — ~/workspace/dev-artisan-journal</span>
      <span class="agy-term-mode">AUTO · SANDBOX</span>
    </div>
    <div class="agy-chip-bar" role="group" aria-label="Quick slash commands">
      <button type="button" class="agy-chip" data-agy-cmd="/plan" aria-pressed="true">/plan</button>
      <button type="button" class="agy-chip" data-agy-cmd="/grill-me" aria-pressed="false">/grill-me</button>
      <button type="button" class="agy-chip" data-agy-cmd="/learn" aria-pressed="false">/learn</button>
      <button type="button" class="agy-chip" data-agy-cmd="/compact" aria-pressed="false">/compact</button>
      <button type="button" class="agy-chip" data-agy-cmd="/goal" aria-pressed="false">/goal</button>
      <button type="button" class="agy-chip" data-agy-cmd="/schedule" aria-pressed="false">/schedule</button>
      <button type="button" class="agy-chip" data-agy-cmd="/teamwork" aria-pressed="false">/teamwork</button>
      <button type="button" class="agy-chip" data-agy-cmd="/boost" aria-pressed="false">/boost</button>
      <button type="button" class="agy-chip" data-agy-cmd="/browser" aria-pressed="false">/browser</button>
      <button type="button" class="agy-chip" data-agy-cmd="agy --help" aria-pressed="false">agy --help</button>
    </div>
    <div class="agy-term-screen" data-agy-screen role="log" aria-live="polite" aria-label="Simulated terminal output"></div>
    <form class="agy-term-form" data-agy-form>
      <span class="agy-term-prompt" aria-hidden="true">&gt;</span>
      <input type="text" class="agy-term-input" data-agy-input value="/plan" placeholder="Type /plan, /learn, /compact, /diff, /rewind, /fork, or agy --help" aria-label="Type a simulated agy command" />
      <button type="submit" class="agy-term-run">RUN ENTER</button>
    </form>
  </div>
  <div class="agy-inspect-grid">
    <div class="agy-inspect-cell">
      <span class="agy-inspect-label">Triggered Tools / Mechanism</span>
      <p class="agy-inspect-val" data-agy-out="tools">—</p>
    </div>
    <div class="agy-inspect-cell">
      <span class="agy-inspect-label">Context Window Impact</span>
      <p class="agy-inspect-val" data-agy-out="context">—</p>
    </div>
    <div class="agy-inspect-cell">
      <span class="agy-inspect-label">Best Used When</span>
      <p class="agy-inspect-val" data-agy-out="when">—</p>
    </div>
  </div>
  <div class="agy-lab-foot">
    <span>LAB 01 · Behavior grounded in antigravity.google/docs/cli/reference</span>
    <span>Type clear to reset screen · Keyboard accessible</span>
  </div>
</section>

---

## Step 1: Installation, Launch, Flags, and Keybindings

Installing `agy` takes a single official command and does not require a specific language runtime:

```bash
# macOS / Linux (installs to ~/.local/bin/agy by default)
curl -fsSL https://antigravity.google/cli/install.sh | bash

# Verify installation
agy --version
```

On Windows, run `irm https://antigravity.google/cli/install.ps1 | iex` in PowerShell (or use the CMD installer `install.cmd`). Once installed, `cd` into any project directory and run `agy` to launch the interactive TUI:

- **Authentication**: On local machines, `agy` checks your OS keyring (Apple Keychain, Linux Secret Service, or Windows Credential Manager) for silent sign-in, or opens your browser for Google OAuth / Enterprise SSO. Over SSH, it detects the remote session and prints an authorization URL you can complete locally.
- **Configuration file**: Preferences live at `~/.gemini/antigravity-cli/settings.json` (and share credentials and core settings across Antigravity surfaces).
- **Clean exit**: Press `Ctrl+C` twice when idle, `Ctrl+D` on an empty prompt, or type `/exit` (`/quit`).

### High-Leverage CLI Startup Flags

Beyond interactive sessions, startup flags make `agy` trivial to script inside shell pipelines, Git hooks, or CI workflows:

| Startup Flag | Purpose | Practical Example |
| :--- | :--- | :--- |
| `--mode <mode>` | Choose execution mode (`plan`, `accept-edits`, `auto`) | `agy --mode plan` (research & plan first) |
| `-p, --prompt <text>` | **Headless one-shot mode**: run non-interactively and exit | `agy -p "Review git diff and draft a commit message"` |
| `--output-format` | Pair with `-p` for `text`, `json`, or `stream-json` output | `agy -p "..." --output-format json` |
| `-c, --continue` | Resume the most recent conversation immediately | `agy -c` |
| `--add-dir <path>` | Mount an external directory into the active workspace (repeatable) | `agy --add-dir ../shared-docs` |
| `--sandbox` | Enforce OS-level terminal sandbox containment | `agy --mode auto --sandbox` |

### 8 Daily Keybindings and `@` Context Shortcuts

Internalize these shortcuts and the TUI starts feeling like a native extension of your editor:

| Shortcut / Syntax | Behavior | Why It Matters |
| :--- | :--- | :--- |
| `Shift + Tab` | Cycle modes (`default` → `accept-edits` → `auto` → `plan`) | Plan safely first, then switch to `auto` once aligned |
| `@path` / `@subagent` | Autocomplete file/directory paths or message a named subagent directly | Eliminates blind search and lowers token usage |
| `Ctrl + V` | Paste clipboard screenshots or screen recordings into the prompt | Instant visual bug reports for CSS or layout glitches |
| `Esc` | Halt a drifting turn immediately or dismiss active panels | Course-correct early instead of waiting for bad output |
| `Ctrl + R` | Open the Artifact Review panel (plans, reports, diffs) | Inspect details, then approve with `y` or `Shift + A` |
| `Ctrl + O` | Toggle expanded tool calls and reasoning trajectory | Verify exact shell commands when you want full transparency |
| `Alt + J` / `Ctrl + K` | `Alt+J` jumps to waiting subagents; `Ctrl+K` approves in place | Manage parallel workers without losing main-thread focus |
| `Shift + Enter` | Insert newline without submitting (or `Ctrl + G` for `$EDITOR`) | Draft structured multi-paragraph prompts cleanly |

> **Recommended Safety Baseline**: Set `"enableTerminalSandbox": true` and `"toolPermission": "proceed-in-sandbox"` in `~/.gemini/antigravity-cli/settings.json` (or use `"agentMode": "auto"` where supported). Reversible tests run autonomously inside the sandbox, while irreversible or outside-sandbox actions still pause for your confirmation.

<figure class="agy-avif-fig">
  <img src="/images/antigravity-cli/official-cli-plan-mode.avif" alt="Official Google Antigravity CLI screenshot showing Plan mode presenting an implementation_plan.md artifact for inline review with keyboard controls y/n to approve or reject, Shift+A to approve all, p to preview, and Ctrl+G to open in an editor" width="896" height="599" loading="lazy" />
  <figcaption><strong>Official CLI Screenshot — Plan Mode &amp; Artifact Review (AVIF, 23.9 KB):</strong> In <code>plan</code> mode, <code>agy</code> drafts an <code>implementation_plan.md</code> artifact and pauses for review with inline keyboard actions (<code>y/n</code>, <code>Shift+A</code>, <code>p</code>, <code>Ctrl+G</code>) before touching code. Source: <a href="https://antigravity.google/docs/cli/modes">Google Antigravity CLI Modes Documentation</a>.</figcaption>
</figure>

---

## Step 2: Slash Command Field Guide (Which One Should You Run?)

Typing `/` inside `agy` opens a live typeahead picker. While over thirty slash commands exist, **9 primary workflows** plus **3 safety commands** deliver 90% of the daily leverage:

| Slash Command | Category | What It Actually Does | Best Used When |
| :--- | :--- | :--- | :--- |
| `/plan [task]` | Planning | Explores the repo, clarifies scope, and drafts a reviewable Implementation Plan artifact | Multi-file refactors or features where you want sign-off before edits |
| `/grill-me [task]` | Planning | Interviews you one question at a time with recommended defaults before starting | Requirements are still ambiguous and you want edge cases surfaced early |
| `/learn [rule]` | Memory | Turns session corrections into a reviewable `AGENTS.md` or `SKILL.md` proposal | You just corrected a habit or solved a tricky setup once and for all |
| `/compact [next]` | Context | Summarizes prior turns into a crisp checkpoint and optionally runs `<next>` | Finishing exploration, completing a milestone, or when `/context` fills up |
| `/goal <objective>` | Autonomous | Runs an autonomous edit → test → fix loop until the objective is verified | You have an objective pass/fail check (`bun test`, build) and want hands-free completion |
| `/schedule <when>` | Automation | Registers a one-shot timer or recurring cron trigger (never use shell `sleep`) | Watching deployments, polling long CI runs, or running periodic checks |
| `/teamwork <task>` | Multi-Agent | Spins up a collaborative multi-agent team for long-horizon projects (paid plans) | Cross-cutting milestones spanning backend, frontend, tests, and docs |
| `/boost <task>` | Deep Reasoning | Launches an on-demand multi-agent deep reasoning loop (paid plans) | Hard architecture trade-offs, subtle race conditions, or stubborn bugs |
| `/browser <task>` | UI Verification | Delegates live Chrome testing via Chrome DevTools MCP to the `browser` subagent | Catching layout regressions, console/network errors, and responsive screenshots |

Keep these **3 session recovery commands** on speed dial as well:

- **`/diff`**: Opens the interactive diff viewer across files, turns, and commits.
- **`/rewind` (alias `/undo`)**: Rolls the conversation back to a previous healthy checkpoint if a multi-step edit went sideways.
- **`/fork` (alias `/branch`)**: Clones a stable thread into an experimental parallel session — test risky ideas freely, then `/resume` back to main if needed.

---

## Step 3: SubAgent Delegation and Reactive Wakeup

The fastest way to degrade an AI coding session is stuffing codebase exploration, multi-file edits, build logs, and visual checks into a single conversation thread. Before long, the context window fills with stale terminal output and early rules fade into the noise.

`agy` solves this by treating your main session as a **Coordinator** that delegates heavy work to background **SubAgents**. Every SubAgent starts with a **fresh, isolated context window** and returns only a concise summary of its deliverables.

### Why Reactive Wakeup Changes Everything

Traditional scripts burn tokens and pollute logs with polling loops (`while true; sleep 5; check_status; done`). In Antigravity, the coordinator, SubAgents, background commands, and scheduled timers communicate over an **event-driven messaging bus**: once the coordinator dispatches work, it simply continues other tasks or ends its turn. **The moment a SubAgent sends a message, a background job completes, or a timer fires, the harness automatically wakes the coordinator with the full result already injected.**

### Three Workspace Isolation Modes

Before fanning out parallel SubAgents, enforce one golden rule — **never let two SubAgents edit the same file concurrently** — and pick the right workspace mode:

1. **`inherit` (shared working tree)**: Uses the parent directory directly. Ideal for read-only exploration (the built-in `research` SubAgent), verification checks, or strictly partitioned non-overlapping file edits.
2. **`share` (independent working copy sharing `.git`)**: Behaves like `git worktree` — zero duplicated Git storage, yet each writer edits and builds in its own clean working tree.
3. **`branch` (fully isolated clone)**: Best for speculative rewrites or risky experiments you may want to discard cleanly.

> **When to graduate to `run_workflow` (Dynamic Workflows):** When your task scales beyond a handful of SubAgents — for example, reviewing 20 changed modules in parallel or running a staged `research → implement → verify → aggregate` pipeline — run `/run-workflow`. The agent writes a compact Python orchestration script using `agent`, `parallel`, and `pipeline` primitives that you can approve, watch live, and reuse.

<figure class="agy-avif-fig">
  <img src="/images/antigravity-cli/official-cli-workflow-tree.avif" alt="Official Google Antigravity CLI screenshot running /run-workflow to fan out four parallel research SubAgents across Python modules in src/bookstore with live Discover and Review phase tree status" width="1200" height="678" loading="lazy" />
  <figcaption><strong>Official CLI Screenshot — Parallel SubAgents via <code>/run-workflow</code> (AVIF, 45.6 KB):</strong> A live Antigravity CLI session fanning out 4 parallel <code>research</code> SubAgents across <code>src/bookstore</code> with an expandable <code>Discover → Review</code> phase tree and background task indicator (<code>3/4 agents running</code>). Source: <a href="https://antigravity.google/docs/dynamic-workflows">Google Antigravity Dynamic Workflows Documentation</a>.</figcaption>
</figure>

<figure class="mfig-fig mfig-fig-arch">
  <figcaption>
    <span class="card-tag">FIG 01 // SUBAGENT ORCHESTRATION &amp; REACTIVE WAKEUP</span>
    <p class="mfig-fig-title">Coordinator, Workspace Isolation Modes, and Reactive Wakeup</p>
    <p class="mfig-fig-sub">Keep the coordinator context lean by delegating disjoint tasks to isolated SubAgents; the event bus wakes the coordinator automatically with zero polling.</p>
  </figcaption>
  <div class="mfig-scroll">
    <svg class="mfig-svg" viewBox="0 0 760 320" role="img" aria-label="Antigravity CLI SubAgent delegation and reactive wakeup architecture diagram">
      <rect x="6" y="6" width="748" height="308" fill="#F5F4F0" stroke="#DEDDD6" stroke-width="0.9"/>
      <text x="218" y="24" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="9.5" font-weight="700" fill="#65645E">invoke_subagent (NO POLLING)</text>
      <text x="504" y="24" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="9.5" font-weight="700" fill="#65645E">send_message</text>
      <rect x="22" y="64" width="166" height="192" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1"/>
      <rect x="22" y="64" width="166" height="30" fill="#1C1C1A"/>
      <text x="105" y="83" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="10.5" font-weight="700" fill="#D6B25E">COORDINATOR</text>
      <text x="105" y="118" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="12" font-weight="700" fill="#1C1C1A">Main Session (agy)</text>
      <text x="105" y="140" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="10.5" fill="#4A4944">Clean Context Window</text>
      <line x1="36" y1="156" x2="174" y2="156" stroke="#DEDDD6" stroke-width="0.8"/>
      <text x="36" y="176" font-family="DejaVu Sans Mono, monospace" font-size="9.5" fill="#4A4944">• /plan &amp; partition</text>
      <text x="36" y="196" font-family="DejaVu Sans Mono, monospace" font-size="9.5" fill="#4A4944">• Disjoint file scope</text>
      <text x="36" y="216" font-family="DejaVu Sans Mono, monospace" font-size="9.5" fill="#4A4944">• Alt+J / Ctrl+K</text>
      <text x="36" y="238" font-family="DejaVu Sans Mono, monospace" font-size="9.5" font-weight="700" fill="#1C1C1A">Sleeps until wakeup</text>
      <path d="M 188 160 L 216 160 M 216 74 L 216 246 M 216 74 L 244 74 M 216 160 L 244 160 M 216 246 L 244 246" fill="none" stroke="#1C1C1A" stroke-width="1"/>
      <polygon points="248,74 241,70 241,78" fill="#1C1C1A"/>
      <polygon points="248,160 241,156 241,164" fill="#1C1C1A"/>
      <polygon points="248,246 241,242 241,250" fill="#1C1C1A"/>
      <rect x="250" y="38" width="222" height="72" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="264" y="58" font-family="DejaVu Sans Mono, monospace" font-size="10.5" font-weight="700" fill="#1C1C1A">SubAgent A · research</text>
      <rect x="404" y="45" width="58" height="18" fill="#E8E7E1" stroke="#65645E" stroke-width="0.7"/>
      <text x="433" y="57" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="700" fill="#1C1C1A">inherit</text>
      <text x="264" y="79" font-family="DejaVu Sans, sans-serif" font-size="10.5" fill="#4A4944">Read-only repo &amp; doc scan</text>
      <text x="264" y="97" font-family="DejaVu Sans Mono, monospace" font-size="9.5" fill="#65645E">Clean context · Fast lookup</text>
      <rect x="250" y="124" width="222" height="72" fill="#F0EFEB" stroke="#9A7420" stroke-width="1"/>
      <text x="264" y="144" font-family="DejaVu Sans Mono, monospace" font-size="10.5" font-weight="700" fill="#1C1C1A">SubAgent B · worker</text>
      <rect x="404" y="131" width="58" height="18" fill="#EDE4CC" stroke="#9A7420" stroke-width="0.7"/>
      <text x="433" y="143" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="700" fill="#1C1C1A">share</text>
      <text x="264" y="165" font-family="DejaVu Sans, sans-serif" font-size="10.5" fill="#4A4944">Own working copy (worktree)</text>
      <text x="264" y="183" font-family="DejaVu Sans Mono, monospace" font-size="9.5" fill="#65645E">Parallel edits · Shared .git</text>
      <rect x="250" y="210" width="222" height="72" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="264" y="230" font-family="DejaVu Sans Mono, monospace" font-size="10.5" font-weight="700" fill="#1C1C1A">SubAgent C · sandbox</text>
      <rect x="404" y="217" width="58" height="18" fill="#E8E7E1" stroke="#65645E" stroke-width="0.7"/>
      <text x="433" y="229" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="700" fill="#1C1C1A">branch</text>
      <text x="264" y="251" font-family="DejaVu Sans, sans-serif" font-size="10.5" fill="#4A4944">Isolated clone for risky tests</text>
      <text x="264" y="269" font-family="DejaVu Sans Mono, monospace" font-size="9.5" fill="#65645E">Safe rollback · Clean merge</text>
      <path d="M 472 74 L 502 74 M 472 160 L 502 160 M 472 246 L 502 246 M 502 74 L 502 246 M 502 94 L 534 94" fill="none" stroke="#1C1C1A" stroke-width="1" stroke-dasharray="3 2"/>
      <polygon points="538,94 531,90 531,98" fill="#1C1C1A"/>
      <rect x="540" y="48" width="198" height="92" fill="#EDE4CC" stroke="#9A7420" stroke-width="1"/>
      <text x="639" y="70" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="10" font-weight="700" fill="#1C1C1A">REACTIVE WAKEUP</text>
      <text x="639" y="92" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="11.5" font-weight="700" fill="#1C1C1A">Event-Driven Resume</text>
      <text x="639" y="112" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="10" fill="#4A4944">Auto-wakes on reply or exit</text>
      <text x="639" y="129" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="9" fill="#4A4944">Zero polling · Zero sleep loop</text>
      <line x1="639" y1="140" x2="639" y2="168" stroke="#1C1C1A" stroke-width="1"/>
      <polygon points="639,172 635,165 643,165" fill="#1C1C1A"/>
      <rect x="540" y="174" width="198" height="100" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1"/>
      <rect x="540" y="174" width="198" height="26" fill="#1C1C1A"/>
      <text x="639" y="191" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="10" font-weight="700" fill="#F0EFEB">VERIFY &amp; SHIP</text>
      <text x="554" y="218" font-family="DejaVu Sans Mono, monospace" font-size="9.5" fill="#1C1C1A">1. /diff line-by-line review</text>
      <text x="554" y="237" font-family="DejaVu Sans Mono, monospace" font-size="9.5" fill="#1C1C1A">2. bun run build / test</text>
      <text x="554" y="256" font-family="DejaVu Sans Mono, monospace" font-size="9.5" fill="#1C1C1A">3. /browser audit &amp; commit</text>
    </svg>
  </div>
  <div class="mfig-fig-src">SOURCE · ANTIGRAVITY OFFICIAL SUBAGENTS &amp; WORKSPACE MODES ARCHITECTURE</div>
</figure>

---

## Step 4: The Customization System (`AGENTS.md`, Rules, Skills, Hooks, MCP)

Turning a general-purpose model into a specialist who knows your repository does not require pasting a 1,000-word prompt every morning. Antigravity provides **five composable customization primitives**:

| Customization Type | Config Path | Scope | Best Used For |
| :--- | :--- | :--- | :--- |
| **Rules** | `AGENTS.md`, `GEMINI.md`, `.agents/rules/*.md` | Hierarchical (walks CWD → `.git` root) | Package managers, coding standards, guardrails, verification gates |
| **Skills** | `.agents/skills/<name>/SKILL.md` | **Progressive Disclosure (on demand)** | Multi-step runbooks, release procedures, bundled `scripts/` & `references/` |
| **Plugins** | `plugins/<name>/plugin.json` | Shareable bundle | Packaging related Skills, Rules, SubAgents, and MCP configs together |
| **Hooks** | `hooks.json` | Agent lifecycle events | Pre-flight checks, auto-formatting, or audit logging around tool calls |
| **MCP Servers** | `mcp_config.json` | External tool integration | Databases, Chrome DevTools, internal APIs, and observability systems |

### Loading Precedence and Context Budgets

When customizations exist in multiple locations, Antigravity resolves them in **strict priority order (1 = highest, 5 = lowest)**. On naming conflicts, higher priority wins — and every rule file is **deduplicated by its resolved filesystem path** so it is never injected twice in one turn:

1. **Workspace Project (Highest)**: Hierarchical discovery walking up from your current working directory to the repository root (`AGENTS.md`, `GEMINI.md`, and `.agents/` — also recognizes `.agent/`, `_agents/`, `_agent/`).
2. **Declared Configurations**: Items explicitly registered in workspace `skills.json` or `plugins.json`.
3. **Global Discovery**: Machine-local `~/.gemini/config/` (applies across all workspaces on your machine).
4. **Built-in Customizations**: Default skills bundled with the application (mounted by name, e.g., `antigravity-guide`, `agy-customizations`); built-in plugin rules are **exempt** from the rules token budget.
5. **Global Declared Configurations (Lowest)**: Entries listed in global JSON manifests.

Two built-in safeguards keep your context window crisp even in large monorepos:
- **Progressive Disclosure**: Skills are **not** loaded in full at startup — only their `name` and `description` are injected. Full `SKILL.md` contents load only when activated.
- **Rules Budget Guardrail**: Individual rule files cap at **24 KB (24,000 bytes)**, and always-on/global rules share a dedicated **20,000-token** budget. Over-budget rules gracefully demote to file-path pointers so the agent reads them on demand instead of crowding out your code.

<figure class="agy-avif-fig">
  <img src="/images/antigravity-cli/official-cli-agents-panel.avif" alt="Official Google Antigravity CLI /agents panel screenshot showing Workspace customization path .agents/agents/{agent_name}/agent.md alongside Global path ~/.gemini/config/agents/{agent_name}/agent.md and available subagents" width="896" height="599" loading="lazy" />
  <figcaption><strong>Official CLI Screenshot — Workspace vs. Global Discovery in <code>/agents</code> (AVIF, 14.0 KB):</strong> Inside the interactive <code>/agents</code> panel, <code>agy</code> displays both Workspace-scoped (<code>.agents/</code>) and Global-scoped (<code>~/.gemini/config/</code>) definitions alongside live subagent controls. Source: <a href="https://antigravity.google/docs/cli/commands/agents">Google Antigravity CLI <code>/agents</code> Reference</a>.</figcaption>
</figure>

Toggle the six sources in **Interactive Lab #2** below to see how the effective precedence stack, conflict winner, resolved paths, and token budget bar update live.

<section class="agy-lab" data-agy-precedence data-lang="en" aria-labelledby="agy-lab2-title">
  <div class="agy-lab-head">
    <div>
      <span class="agy-lab-kicker">LIVE INTERACTIVE LAB // 02 · CUSTOMIZATION PRECEDENCE INSPECTOR</span>
      <h3 class="agy-lab-title" id="agy-lab2-title">Inspect Live Loading Order, Overrides, and Rules Budget</h3>
      <p class="agy-lab-sub">Toggle any of the 6 customization layers on the left to recalculate effective precedence, resolved paths, and the 20,000-token rules budget footprint.</p>
    </div>
    <span class="agy-lab-badge">PRECEDENCE ENGINE · LIVE</span>
  </div>
  <div class="agy-prec-grid">
    <div class="agy-prec-controls">
      <div class="agy-prec-actions">
        <button type="button" class="agy-btn" data-agy-preset="full">Full Team Stack</button>
        <button type="button" class="agy-btn" data-agy-preset="solo">Minimal Solo Setup</button>
      </div>
      <div class="agy-toggle-list">
        <label class="agy-toggle-row is-active"><input type="checkbox" data-agy-layer="agentsMd" checked /><span class="agy-toggle-text"><span class="agy-toggle-name">Workspace AGENTS.md / GEMINI.md</span><span class="agy-toggle-path">./AGENTS.md → walks up to .git root</span></span></label>
        <label class="agy-toggle-row is-active"><input type="checkbox" data-agy-layer="workspaceRules" checked /><span class="agy-toggle-text"><span class="agy-toggle-name">Workspace Rules</span><span class="agy-toggle-path">.agents/rules/*.md · .agents/rules.json</span></span></label>
        <label class="agy-toggle-row is-active"><input type="checkbox" data-agy-layer="projectSkills" checked /><span class="agy-toggle-text"><span class="agy-toggle-name">Project Skills (Progressive Disclosure)</span><span class="agy-toggle-path">.agents/skills/&lt;name&gt;/SKILL.md · skills.json</span></span></label>
        <label class="agy-toggle-row is-active"><input type="checkbox" data-agy-layer="globalConfig" checked /><span class="agy-toggle-text"><span class="agy-toggle-name">User Global Config</span><span class="agy-toggle-path">~/.gemini/config/ · settings.json</span></span></label>
        <label class="agy-toggle-row is-active"><input type="checkbox" data-agy-layer="builtinSkills" checked /><span class="agy-toggle-text"><span class="agy-toggle-name">Built-in Skills &amp; Plugins</span><span class="agy-toggle-path">builtin:antigravity-guide · agy-customizations</span></span></label>
        <label class="agy-toggle-row is-active"><input type="checkbox" data-agy-layer="mcpServers" checked /><span class="agy-toggle-text"><span class="agy-toggle-name">MCP Servers</span><span class="agy-toggle-path">.agents/mcp_config.json (external tool providers)</span></span></label>
      </div>
    </div>
    <div class="agy-prec-preview">
      <div class="agy-stack-box">
        <div class="agy-stack-head">
          <span>Effective Precedence Stack (High → Low)</span>
          <span data-agy-winner>HIGHEST · WINS CONFLICTS</span>
        </div>
        <div class="agy-stack-items" data-agy-stack></div>
      </div>
      <div>
        <div class="agy-budget-row">
          <span data-agy-budget-text>Estimated Context Footprint</span>
        </div>
        <div class="agy-budget-track"><div class="agy-budget-fill" data-agy-budget-fill></div></div>
      </div>
      <pre class="agy-resolved-pre" data-agy-paths></pre>
    </div>
  </div>
  <div class="agy-lab-foot">
    <span>LAB 02 · Grounded in official agy-customizations precedence &amp; dedup spec</span>
    <span>24 KB per file · 20,000-token rules budget · Built-in rules exempt</span>
  </div>
</section>

<figure class="mfig-fig mfig-fig-arch">
  <figcaption>
    <span class="card-tag">FIG 02 // CUSTOMIZATION PRECEDENCE &amp; PROGRESSIVE DISCLOSURE</span>
    <p class="mfig-fig-title">5-Tier Loading Precedence and Progressive Disclosure Budget</p>
    <p class="mfig-fig-sub">Workspace rules always override global and built-in defaults; Skills inject metadata only until triggered, and resolved paths deduplicate automatically.</p>
  </figcaption>
  <div class="mfig-scroll">
    <svg class="mfig-svg" viewBox="0 0 760 300" role="img" aria-label="Antigravity 5-tier customization precedence and progressive disclosure diagram">
      <rect x="6" y="6" width="748" height="288" fill="#F5F4F0" stroke="#DEDDD6" stroke-width="0.9"/>
      <rect x="22" y="22" width="430" height="256" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="36" y="42" font-family="DejaVu Sans Mono, monospace" font-size="10" font-weight="700" letter-spacing="0.8" fill="#1C1C1A">LOADING PRIORITY (HIGHEST #1 → LOWEST #5)</text>
      <rect x="36" y="54" width="402" height="36" fill="#EDE4CC" stroke="#9A7420" stroke-width="1"/>
      <text x="48" y="76" font-family="DejaVu Sans Mono, monospace" font-size="10.5" font-weight="700" fill="#1C1C1A">#1  Workspace Project</text>
      <text x="426" y="76" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="9.5" fill="#4A4944">AGENTS.md · .agents/ (CWD → root)</text>
      <rect x="36" y="98" width="402" height="36" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="48" y="120" font-family="DejaVu Sans Mono, monospace" font-size="10.5" font-weight="700" fill="#1C1C1A">#2  Declared Configs</text>
      <text x="426" y="120" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="9.5" fill="#4A4944">skills.json · plugins.json</text>
      <rect x="36" y="142" width="402" height="36" fill="#F5F4F0" stroke="#4A4944" stroke-width="0.9"/>
      <text x="48" y="164" font-family="DejaVu Sans Mono, monospace" font-size="10.5" font-weight="700" fill="#1C1C1A">#3  Global Discovery</text>
      <text x="426" y="164" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="9.5" fill="#4A4944">~/.gemini/config/ (machine-local)</text>
      <rect x="36" y="186" width="402" height="36" fill="#E8E7E1" stroke="#65645E" stroke-width="0.8"/>
      <text x="48" y="208" font-family="DejaVu Sans Mono, monospace" font-size="10.5" font-weight="700" fill="#1C1C1A">#4  Built-in Mounted</text>
      <text x="426" y="208" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="9.5" fill="#4A4944">Bundled skills · budget-exempt</text>
      <rect x="36" y="230" width="402" height="36" fill="#E8E7E1" stroke="#8F8E88" stroke-width="0.8"/>
      <text x="48" y="252" font-family="DejaVu Sans Mono, monospace" font-size="10.5" font-weight="700" fill="#4A4944">#5  Global Declared</text>
      <text x="426" y="252" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="9.5" fill="#65645E">Global JSON manifest entries</text>
      <line x1="452" y1="150" x2="480" y2="150" stroke="#1C1C1A" stroke-width="1.1"/>
      <polygon points="484,150 477,146 477,154" fill="#1C1C1A"/>
      <rect x="486" y="22" width="252" height="256" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="500" y="42" font-family="DejaVu Sans Mono, monospace" font-size="10" font-weight="700" letter-spacing="0.8" fill="#1C1C1A">CONTEXT &amp; DISCLOSURE</text>
      <rect x="500" y="56" width="224" height="64" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="512" y="76" font-family="DejaVu Sans, sans-serif" font-size="11.5" font-weight="700" fill="#1C1C1A">Always-On Rules</text>
      <text x="512" y="95" font-family="DejaVu Sans Mono, monospace" font-size="9.5" fill="#4A4944">24 KB/file cap · 20k budget</text>
      <text x="512" y="111" font-family="DejaVu Sans, sans-serif" font-size="9.5" fill="#65645E">Over-budget rules demote cleanly</text>
      <rect x="500" y="130" width="224" height="64" fill="#EDE4CC" stroke="#9A7420" stroke-width="0.9"/>
      <text x="512" y="150" font-family="DejaVu Sans, sans-serif" font-size="11.5" font-weight="700" fill="#1C1C1A">Skills (Progressive)</text>
      <text x="512" y="169" font-family="DejaVu Sans Mono, monospace" font-size="9.5" fill="#1C1C1A">Injects name + description only</text>
      <text x="512" y="185" font-family="DejaVu Sans, sans-serif" font-size="9.5" fill="#4A4944">Full SKILL.md loads on demand</text>
      <rect x="500" y="204" width="224" height="62" fill="#181816" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="512" y="224" font-family="DejaVu Sans Mono, monospace" font-size="10" font-weight="700" fill="#D6B25E">DEDUP + HOOKS + MCP</text>
      <text x="512" y="242" font-family="DejaVu Sans, sans-serif" font-size="10" fill="#F0EFEB">Deduplicated by resolved path</text>
      <text x="512" y="258" font-family="DejaVu Sans Mono, monospace" font-size="9" fill="#C9C7BD">hooks.json · mcp_config.json</text>
    </svg>
  </div>
  <div class="mfig-fig-src">SOURCE · ANTIGRAVITY CUSTOMIZATION SYSTEM SPECIFICATION</div>
</figure>

### Copy-Paste Starter Templates

**1. Repository root `AGENTS.md` (no frontmatter needed; always active for its directory scope):**

```markdown
## Package Manager & Verification
- Always use Bun (`bun install`, `bun run build`, `bun test`). Never use npm or yarn.
- Run `bun run build` and verify zero errors before finishing any code edit.

## Localization & Assets
- Keep `index.md`, `index.zh-hant.md`, and `index.zh-hans.md` in sync in the same commit.
- Compress new inline raster assets to lightweight AVIF or WebP before committing.
```

**2. Project Skill `.agents/skills/release-check/SKILL.md` (loaded progressively on demand):**

```markdown
---
name: release-check
description: >-
  Run pre-release checks before merging or deploying. Use when the user asks
  to verify a build, check broken links, or prepare a release commit.
---

# Release Check Runbook

1. Run `bun run build` and confirm exit code 0.
2. Verify modified external URLs return HTTP 200.
3. Inspect `git status` to ensure no scratch files are staged.
```

---

## Step 5: Turning a Real Repository Into a Self-Maintaining System

Theory clicks fastest when you look at a production repository running this exact stack — **the very Astro blog you are reading right now**:

1. **Always-on guardrails (`AGENTS.md`)**: Pins `Bun` as the sole runtime, enforces trilingual parity (`index.md`, `index.zh-hant.md`, `index.zh-hans.md`), mandates lightweight compressed images, and requires verified HTTP 200 primary source links.
2. **On-demand playbooks (`.agents/skills/`)**: Stores Astro authoring conventions in `dev-guide/SKILL.md` and editorial design tokens in `alex-trinity-block-style/SKILL.md` — costing almost zero tokens until needed.
3. **Parallel SubAgents**: When shipping multiple articles or asset upgrades, the coordinator partitions disjoint file scopes across parallel workers, inspects rendered visuals directly via `read_file`, and wakes automatically to run a unified `bun run build`.
4. **Compounding habits (`/learn` + `/compact` + `/schedule`)**: Any newly discovered edge case (such as avoiding blank lines inside raw HTML blocks in Markdown) gets persisted immediately via `/learn`; finished milestones get checkpointed with `/compact`; recurring checks run hands-free with `/schedule`.

<figure class="agy-avif-fig">
  <img src="/images/antigravity-cli/agy-workflow-blueprint.avif" alt="Antigravity CLI end-to-end production workflow blueprint (AVIF): 01 Bootstrap guardrails, 02 Align plan, 03 Parallel fan-out, 04 Proof before ship, and 05 Compound via /learn" width="1200" height="500" loading="lazy" />
  <figcaption><strong>End-to-End Production Blueprint (native AVIF, 23.2 KB):</strong> Connect <code>AGENTS.md</code>, <code>/plan</code>, parallel SubAgents, <code>/diff</code> / <code>/browser</code> verification, and <code>/learn</code> into one compounding loop.</figcaption>
</figure>

### 6-Point Onboarding Checklist

Drop this checklist into your team handbook so any engineer can dial in `agy` in ten minutes:

- [ ] **Commit a root `AGENTS.md`**: Document your runtime, build/test commands, and non-negotiable conventions.
- [ ] **Enable the terminal sandbox**: Set `enableTerminalSandbox: true` in `~/.gemini/antigravity-cli/settings.json`.
- [ ] **Plan before editing**: Run `/grill-me` or `/plan` on multi-file tasks and review via `Ctrl+R`.
- [ ] **Isolate heavy work**: Delegate research to `research` and partition parallel writers across disjoint files or `share`/`branch` workspaces.
- [ ] **Close the verification loop**: Always inspect `/diff`, run local builds/tests, and verify UI changes with `/browser`.
- [ ] **Compound every session**: Capture durable lessons with `/learn` and checkpoint long threads with `/compact`.

### Official References & Further Reading

- [Google Antigravity Home](https://antigravity.google/) & [Official Documentation Hub (`/llms.txt` index)](https://antigravity.google/docs)
- [Antigravity CLI Commands, Keybindings & `settings.json` Reference](https://antigravity.google/docs/cli/reference)
- [Antigravity CLI Best Practices](https://antigravity.google/docs/cli/best-practices)
- [Subagents Guide](https://antigravity.google/docs/subagents) & [Dynamic Workflows](https://antigravity.google/docs/dynamic-workflows)
- [Customization Docs: Skills](https://antigravity.google/docs/skills) · [Rules](https://antigravity.google/docs/rules) · [Hooks](https://antigravity.google/docs/hooks) · [Plugins](https://antigravity.google/docs/plugins) · [MCP](https://antigravity.google/docs/mcp) · [Terminal Sandbox](https://antigravity.google/docs/sandbox)

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> All commands, keybindings, settings keys, customization precedence rules, and official visuals are verified against Google Antigravity official publications: <a href="https://antigravity.google/blog/introducing-google-antigravity-cli">Introducing Google Antigravity CLI</a>, <a href="https://antigravity.google/docs/getting-started">Getting Started</a>, <a href="https://antigravity.google/docs/cli/reference">CLI Reference</a>, <a href="https://antigravity.google/docs/cli/modes">CLI Modes</a>, <a href="https://antigravity.google/docs/cli/commands/agents">CLI <code>/agents</code></a>, <a href="https://antigravity.google/docs/cli/best-practices">CLI Best Practices</a>, <a href="https://antigravity.google/docs/dynamic-workflows">Dynamic Workflows</a>, <a href="https://antigravity.google/docs/subagents">Subagents</a>, <a href="https://antigravity.google/docs/skills">Skills</a>, <a href="https://antigravity.google/docs/rules">Rules</a>, and <a href="https://antigravity.google/llms.txt">antigravity.google/llms.txt</a>.</p>

<script src="/js/antigravity-cli-demo.js" defer></script>
