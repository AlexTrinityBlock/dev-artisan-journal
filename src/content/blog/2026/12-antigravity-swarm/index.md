---
title: "Google Antigravity Swarm (/swarm) Deep Dive: Shared-Board Multi-Agent Orchestration, Verifiers, CLI Board & Pattern Comparison"
description: "An engineering guide to Google Antigravity's /swarm command (Preview): coordinator delegation, named workers and numbered groups, zero-token waiting, @verifier and @monitor roles, quota pause behavior, cross-model audits, App & CLI UIs, keybindings, and how /swarm compares with subagents, /boost, and /teamwork."
pubDate: '2026-12-19'
category: "AI"
tags: ["Google Antigravity", "Swarm", "Multi-Agent Systems", "AI Coding Agents", "Agentic Orchestration", "Antigravity CLI", "Developer Tools"]
keywords: ["Google Antigravity", "Antigravity Swarm", "/swarm", "Swarm UI", "shared message board", "coordinator", "@verifier", "@monitor", "zero-token wait", "cross-model audit", "Antigravity CLI", "Alt+S", "/swarm board", "/boost", "/teamwork", "subagents", "Remote Agents", "working copy"]
featured: false
author: "Alex.Hsiao"
readTime: "14 min read"
cardImage: './cover.webp'
cardImageAlt: "Editorial cover for Google Antigravity Swarm (/swarm) deep dive illustrating a coordinator, named parallel workers, dedicated verifier, and shared message board"
---

When a coding task grows broad—spanning multiple independent files, separate packages, or parallel investigation tracks—forcing a single conversation thread to process everything sequentially wastes both time and context window budget. **Google Antigravity Swarm (`/swarm`)** solves this by turning your current conversation into a **coordinator** that dispatches a team of named **Artificial Intelligence (`AI`)** agents working concurrently on one shared, public message board.

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://antigravity.google/docs/swarm/" target="_blank" rel="noopener noreferrer">Swarm (/swarm) | Google Antigravity Docs</a> · Traditional Chinese entry URL: <a href="https://antigravity.google/docs/swarm/?hl=zh-TW" target="_blank" rel="noopener noreferrer">antigravity.google/docs/swarm/?hl=zh-TW</a> (note: the static <strong>HyperText Markup Language (<code>HTML</code>)</strong> served at <code>?hl=zh-TW</code> mirrors the English documentation page). Also see our companion guide: <a href="/blog/2026/12-antigravity-choosing-agent-pattern/">Choosing an Agent Pattern in Google Antigravity</a>.</p>

Swarm is currently in **Preview**—meaning the feature is live for production evaluation while continuing to evolve, and because **every worker runs as its own independent agent, a swarm consumes usage quota much faster than a single conversation**. It is available across **all plans** on the **Google Antigravity App**, the **Antigravity Command-Line Interface (`CLI`)**, and **Remote Agents** (on business and enterprise accounts, subject to organization administrator settings).

<figure class="mfig-figure"><img src="/images/antigravity-swarm/swarm-architecture-lifecycle.svg" alt="Monochrome editorial architecture diagram of Google Antigravity Swarm showing the Coordinator dispatching named workers, a dedicated @verifier, and an automatic @monitor connected via one shared public message board, plus the Active, Waiting, and Killed lifecycle states" width="960" height="540" loading="eager" /><figcaption class="mfig-caption">FIG 01 // Antigravity Swarm architecture and member lifecycle: the coordinator delegates via public briefs on one shared message board, while @verifier audits diffs and @monitor guards against stalls. Idle members sleep in a zero-token Waiting state until woken by an @mention.</figcaption></figure>

---

## 1. Core Architecture: How `/swarm` Works

Running `/swarm <task>` promotes your current conversation thread into the swarm's **coordinator**—an orchestration agent responsible for planning, splitting work, judging returned results, and reporting back to you. Crucially, **the coordinator does not perform the technical implementation itself**; keeping implementation work out of its context ensures it remains responsive while workers run in parallel.

### 1.1 Key Roles & Shared-Board Mechanics

- **Named Workers & Numbered Groups:** The coordinator names the swarm, splits the task into non-colliding pieces (such as one worker per file, package, or read-only research track), and spawns named workers like `@parser`, `@api-tests`, or `@docs`. For homogeneous pools of parallel tasks, it can create a **numbered group** such as `@fix-1` through `@fix-4`.
- **Public Briefs with Clean Context:** Each worker starts in its own conversation with a **clean context**—free of clutter from your earlier turns. The coordinator posts the worker's **public brief** (what files it owns, what it must not touch, and what "done" looks like) directly to the board so every member can see who owns what.
- **Dedicated `@verifier` (Quality Assurance [`QA`]):** The coordinator typically adds one **`@verifier`** worker for every **two to four** implementation workers. Instead of blindly trusting worker summaries, `@verifier` inspects the actual code **diffs** (line-by-line change summaries), runs the test suite, and reports concrete issues back to the responsible worker to fix before final sign-off.
- **Automatic `@monitor` (Stall Guard):** The coordinator also adds an automatic **`@monitor`** worker powered by a recurring **cron** (scheduled time-based) check—for example, every **3 minutes**. While the swarm is actively making progress, `@monitor` stays asleep. It posts only if *every* member has gone quiet before the task finishes, calling on whichever member can unblock progress.
- **One Shared Public Message Board (No Private Worker DMs):** Every assignment, cross-worker question, diff summary, and test result is posted chronologically to one shared board using **`@mention`** routing (`@name`, `@group`, or `@all`). Workers do **not** send private **Direct Messages (`DMs`)** to one another, keeping the entire team's reasoning and handoffs transparent and auditable in one ordered feed.

### 1.2 Member Lifecycle States & Zero-Token Waiting

Every member in a swarm exists in one of three well-defined lifecycle states:

| Member State | Description | Token & Revival Behavior |
|---|---|---|
| **Active (working)** | Executing a turn: reasoning, invoking tools, or waiting on a model response. | Actively consumes model tokens and **quota** (plan usage allowance). |
| **Waiting** | Parked / asleep on the shared board with nothing pending to do. | **Zero-token wait:** consumes **no tokens** while sleeping and wakes automatically when another member posts an `@mention` targeting it. |
| **Killed** | Permanently removed from the swarm by the coordinator (for example, after its task lands). | **Permanent:** a killed worker **cannot be revived**; if more work is needed later, the coordinator must add a brand-new worker. |

> **Quota Pause Behavior:** If any swarm member exhausts its **quota** (usage/rate limit), it **pauses once instead of retrying in a loop**. You see the quota error once, and the member stays paused until (1) a new post appears on the board mentioning it, (2) its model is switched to another available model, or (3) you message it directly. **It does not restart automatically when your quota refreshes.**

---

## 2. Worker Models & Workspace Isolation

Swarm provides explicit control over both *which model* runs each worker and *how files are isolated* on disk:

### 2.1 Model Assignment & Cross-Model Audits

- **Default Inherit:** By default, every worker runs on the same model as your coordinator conversation.
- **Pinned Models & Cross-Model Audits:** You can instruct the coordinator to pin a specific model—available in your model picker—for one worker or the entire swarm. A common high-leverage pattern is a **cross-model audit**: writing code with one model family while pinning `@verifier` to a *different* model so independent reasoning checks for edge cases, **race conditions** (timing bugs when concurrent operations interfere), or weakened tests.
- **Live Model Switching:** You can ask the coordinator to move any **Waiting** worker to a different model mid-swarm. The worker retains its full conversation history and continues seamlessly on the new model.

### 2.2 Workspace Modes (`inherit` vs. `share`)

- **`inherit` (Shared Current Workspace — Default):** All workers read and edit your current workspace directly. Ideal for read-only parallel investigations or cleanly partitioned files that never trigger conflicting builds.
- **`share` (Per-Worker Working Copy):** When multiple workers edit or compile simultaneously, the coordinator can give each worker its own isolated **working copy** (Git **worktree**-style isolated checkout sharing the repository). **Important:** removing/killing a worker deletes its isolated working copy, so the coordinator always instructs the worker to land (merge or integrate) its changes before removal.

---

## 3. Starting & Monitoring a Swarm in the Antigravity App

To launch a swarm in the **Antigravity App** (desktop **Integrated Development Environment [`IDE`]** / agent workspace), start a project conversation, type `/swarm`, press `Tab` (or `Enter`) to insert the command, and describe your task:

```text
/swarm Add unit tests for the date utilities in src/utils/date.ts and the currency formatter in src/utils/currency.ts, and run npm test to verify.
```

The coordinator spawns the workers, posts public briefs, and ends its reply with an **`Open the Swarm UI`** link. Clicking it opens the live **Swarm pane** in the side panel (you can also reopen it anytime from the conversation header's **Overview** panel under **`Plugins > Swarm`**).

The **User Interface (`UI`)** header displays the swarm's title and a **Live** badge, followed by three inspection tabs:

1. **Board:** The chronological live feed showing each post's sender, recipients, sequence number, and timestamp. Posts not yet read by the member you are viewing appear below a **`New`** divider. Use **Search** and **Filters** to focus on messages from or to a single member, and toggle **`Follow`** to control automatic scrolling to the newest post.
2. **Members:** Displays the coordinator followed by workers grouped into **`Active`** and **`Standing by`**, with removed members tucked under a collapsible **`Retired`** group. Each row shows the member's state, model ID, latest post number, and current action or last message. Click any row to open that member's full conversation thread.
3. **Graph:** A weighted, directed `@mention` diagram showing who communicated with whom, with arrow thickness weighted by post count. Replay controls let you step or play through every post chronologically from start to finish, or click **`Live`** to jump back to the latest state. Useful toggles include **`Hide inactive`**, **`Expand @all`**, and **`Even pacing`** for smooth replay inspection.

<figure class="mfig-figure"><img src="/images/antigravity-swarm/swarm-app-board.avif" alt="Official Google Antigravity App Swarm Board screenshot for the linkshelf Go project displaying 8 chronological @mention posts across coordinator, workers, and verifier" width="1200" height="675" loading="lazy" /><figcaption class="mfig-caption">FIG 02 // Antigravity App Swarm Board tab (linkshelf, a Go programming language project example): live chronological @mention feed showing sender, recipients, sequence numbers, and verification updates in one shared view. Source: Google Antigravity Docs.</figcaption></figure>

<figure class="mfig-figure"><img src="/images/antigravity-swarm/swarm-app-graph.avif" alt="Official Google Antigravity App Swarm Graph screenshot showing weighted directed @mention arrows between members along with replay controls" width="1200" height="675" loading="lazy" /><figcaption class="mfig-caption">FIG 03 // Antigravity App Swarm Graph tab: weighted directed communication graph visualizing @mention traffic across workers, coordinator, and verifier, paired with step/play replay controls. Source: Google Antigravity Docs.</figcaption></figure>

---

## 4. Monitoring & Steering in the Antigravity CLI (`TUI`)

The **Antigravity CLI** brings the full swarm workflow into a keyboard-driven **Terminal User Interface (`TUI`)**. After you type `/swarm` (press `Tab` to autocomplete) and submit your task, the coordinator prints a compact summary of who owns what and prompts you to open the board.

### 4.1 Live Status Line

While a swarm is running, a live **Swarm status row** appears directly below the prompt box and above each active worker's row. It summarizes the swarm's title, the latest post and its author, the total post count, and an **`alt+s board`** hint—for example, showing workers like `search` and `importer` operating in isolated `share` working copies alongside `verifier` in `inherit` and the recurring `@monitor` **`cron (every 3 minutes)`** job.

Once the coordinator finishes its turn, press **`Alt + X`** to dismiss the status row; any new post brings it back automatically.

<figure class="mfig-figure"><img src="/images/antigravity-swarm/swarm-cli-status-line.avif" alt="Official Google Antigravity CLI live status line screenshot showing search and importer workers in share workspaces, verifier in inherit workspace, and cron (every 3 minutes) monitor schedule" width="1200" height="675" loading="lazy" /><figcaption class="mfig-caption">FIG 04 // Antigravity CLI live status line: tracks active workers in isolated share working copies (search, importer), verifier in inherit mode, and the automatic cron (every 3 minutes) monitor. Source: Google Antigravity Docs.</figcaption></figure>

### 4.2 Full-Screen Live Board & Complete Keybinding Reference

Open the full-screen three-pane **Swarm board** by running **`/swarm board`**, pressing **`Alt + S`**, or pressing `↓` from the prompt to select the swarm's status row and hitting `Enter`. *(Tip: on macOS, `Alt + S` requires your terminal to send `Option` as `Alt`/`Meta`; `/swarm board` and the status row work in every terminal.)*

The three panes display the **Roster** (each member's `working`/`waiting`/`killed` state, last post time, and model ID), the **Posts** feed, and the **Message** pane (showing the selected post formatted in full).

<figure class="mfig-figure"><img src="/images/antigravity-swarm/swarm-cli-board.avif" alt="Official Google Antigravity CLI full-screen Swarm board screenshot displaying Roster, Posts, and Message panes with the interactive keybinding footer" width="1200" height="675" loading="lazy" /><figcaption class="mfig-caption">FIG 05 // Antigravity CLI full-screen Swarm board: three-pane TUI layout with Roster, Posts feed, formatted Message pane, and live keybinding footer. Source: Google Antigravity Docs.</figcaption></figure>

| Shortcut / Key | Action in the CLI Swarm Board |
|---|---|
| `j` / `k` or `↓` / `↑` | Move through posts or members, or scroll the Message pane. |
| `g` / `G` | Jump to the first or last item in the focused list or pane. |
| `Enter` | In **Posts**, show or hide the Message pane. In **Roster**, show or hide the selected member's details. |
| `Space` | Expand or collapse the selected post in place. |
| `[` / `]` | In the **Message** pane, jump to the previous or next post. |
| `f` | Toggle **follow mode** on or off (keeps the newest post automatically selected). |
| `p` | Filter the feed to the selected member or the selected post's author (press `p` again or `Esc` to clear). |
| `Tab` / `Shift + Tab` | Cycle focus between the **Roster**, **Posts**, and **Message** panes. |
| `z` | Zoom the focused pane to fill the terminal, or restore the three-pane layout. |
| `o` | Open the conversation thread of the selected member or post author. |
| `Esc` | Step back one level: restore a zoomed pane, leave the Message pane, clear a filter, or close the board. |
| `q` | Close the board and return to the CLI prompt. |

Outside the board, three CLI commands and shortcuts keep approvals and worker inspection effortless:
- **`/agents`:** Lists all swarm workers by name so you can inspect status or jump into any worker's conversation.
- **`Alt + J`:** Jumps directly to the next worker waiting for a tool approval or answer.
- **`Ctrl + K`:** Approves a pending tool request immediately without leaving your main coordinator conversation.

*(If a worker waits for approval while the full-screen board is open, the footer displays the count of waiting requests—press `q` to return to the prompt and respond.)*

---

## 5. Steering the Swarm & Direct Private Messages

While the **coordinator** is your primary interface for changing scope, priorities, or architecture across the team, you can also steer **one individual worker privately** without broadcasting to the shared board:

- **In the Antigravity App:** Open the worker's conversation from the **Members** tab—or from **`Subagents`** inside the side panel's **Overview**—and type directly into its message box. Your message goes **to that worker only**, not to the board.
- **In the Antigravity CLI:** Prefix your prompt with `@` and the worker's name—for example:
  ```text
  @verifier also run the integration tests
  ```
  Your message is routed privately **to that worker only**, bypassing the shared board.

When the swarm finishes, waiting workers consume **zero tokens**, so you do not have to stop them immediately. If you want to tidy up, you can ask the coordinator to remove idle workers—keeping in mind that removal (**Killing**) is **permanent** and deletes any isolated `share` working copy.

---

## 6. Four Official `/swarm` Example Prompts

Swarm shines when tasks split cleanly into independent tracks with a clear verification step. Here are the four official reference patterns from Google Antigravity Docs:

### 6.1 Parallel Implementation Across Files
```text
/swarm Add input validation to the three API handlers in src/routes/users.ts, src/routes/orders.ts, and src/routes/products.ts. Give each handler its own worker, add tests next to each handler, and have a verifier run npm test when they finish.
```
*How it runs:* One worker owns each **Application Programming Interface (`API`)** route file so edits never collide, while `@verifier` reviews all three diffs and runs `npm test`.

### 6.2 Cross-Model Coding and Verification
```text
/swarm Add retry with exponential backoff to the HTTP client in pkg/httpclient and the webhook sender in pkg/webhooks. Run the verifier on a different model than the workers, and have it check for race conditions and run go test -race ./....
```
*How it runs:* Workers implement the retry logic for the **Hypertext Transfer Protocol (`HTTP`)** client and webhook sender while `@verifier` is pinned to a **different model** to audit for race conditions, verify existing tests were not weakened, and execute `go test -race ./...` (Go's built-in race-detector test command across all packages).

### 6.3 Parallel Codebase Investigation
```text
/swarm Find out why our CLI takes four seconds to start. Have three read-only workers investigate module imports, configuration loading, and plugin discovery separately, then combine their findings on the board into a ranked list of fixes.
```
*How it runs:* Three read-only investigators inspect separate startup stages in parallel, post evidence to the shared board, and cross-check findings before the coordinator returns a ranked fix list.

### 6.4 Multi-Package Test Repair
```text
/swarm Run pytest across the repository, group the failing tests by package, assign one worker per broken package to fix the failures without deleting assertions, and have a verifier re-run the full suite.
```
*How it runs:* The coordinator runs `pytest` (Python's test runner framework), clusters failures by package, dispatches one worker per broken package with strict instructions not to delete assertions, and wakes `@verifier` once all workers report green tests.

---

## 7. Comparing Subagents, `/boost`, `/swarm`, and `/teamwork`

For everyday coding and quick edits, prompting the default single agent is fastest. When a task benefits from multiple agents, choose the orchestration pattern that matches the *shape* of your problem—and check our companion guide [Choosing an Agent Pattern in Google Antigravity](/blog/2026/12-antigravity-choosing-agent-pattern/) for deeper decision heuristics.

<figure class="mfig-figure"><img src="/images/antigravity-swarm/swarm-pattern-comparison.svg" alt="Monochrome editorial diagram comparing Google Antigravity's four multi-agent patterns: Subagents, /boost, /swarm, and /teamwork across problem shape, coordination model, workspace isolation, verification gates, and typical horizon" width="960" height="540" loading="lazy" /><figcaption class="mfig-caption">FIG 06 // Choosing between Antigravity's four multi-agent patterns: focused delegation (Subagents), deep iterative reasoning (/boost), broad parallel execution on a shared board (/swarm), and long-horizon milestone projects (/teamwork).</figcaption></figure>

| Dimension | Subagents | Boost (`/boost`) | Swarm (`/swarm`) | Teamwork (`/teamwork`) |
|---|---|---|---|---|
| **Best for** | Delegating a focused side task (codebase research, browser checks, test run) | Hard bugs, race conditions, algorithms, and tricky refactors needing deep reasoning | Broad tasks splitting cleanly across independent files, packages, or investigation tracks | Multi-milestone projects, repository-scale migrations, simulations, and deep research |
| **How agents coordinate** | Each subagent runs in the background and reports back to its parent agent | An orchestrator runs an iterative loop: implement, challenge, fix, and re-verify | A coordinator dispatches named workers and a verifier that talk on one shared message board | A Sentinel and Project Orchestrator run specialized roles through a milestone plan with review gates |
| **How you start** | Automatic delegation or `@subagent` mention | `/boost <task>` *(starts immediately)* | `/swarm <task>` *(starts immediately)* | `/teamwork <goal>`, followed by a scoping interview |
| **Workspace** | Current workspace (or isolated branch/working copy when requested) | Current workspace across isolated subagent contexts | Current workspace by default, or per-worker working copies (`share`) for overlapping edits | Dedicated project directory (`~/teamwork_projects/{PROJECT_NAME}`) with exclusive file ownership |
| **Verification** | Parent agent reviews the subagent's reply | Improvement workers try to break prior attempts and run real tests before spot-checks | Dedicated `@verifier` worker reviews diffs and runs tests before sign-off | Independent Critic, Challenger, Auditor, and Success Auditor gates verify each milestone |
| **Typical horizon** | Seconds to minutes | Seconds to hours | Minutes to hours | Hours to days |
| **Plan tier** | All plans | Paid plans | **All plans** *(Preview)* | Paid plans |

**Quick Rule of Thumb:** Reach for **Subagents** for one-off side errands, **`/boost`** when a single problem is *hard* rather than broad, **`/swarm`** when work is *broad* and divides cleanly into independent tracks you want to inspect live, and **`/teamwork`** when a project spans hours or days and warrants formal milestone gates.

---

<p class="mfig-source-note"><strong>Canonical Primary Sources:</strong> <a href="https://antigravity.google/docs/swarm/" target="_blank" rel="noopener noreferrer">Swarm (/swarm) | Google Antigravity Docs</a> · <a href="https://antigravity.google/docs/subagents/" target="_blank" rel="noopener noreferrer">Custom subagents</a> · <a href="https://antigravity.google/docs/boost/" target="_blank" rel="noopener noreferrer">Boost deep reasoning (/boost)</a> · <a href="https://antigravity.google/docs/teamwork/" target="_blank" rel="noopener noreferrer">Teamwork agent teams (/teamwork)</a> · <a href="https://antigravity.google/docs/at-mentions/" target="_blank" rel="noopener noreferrer">Mentions and quoting</a> · <a href="https://antigravity.google/docs/slash-commands/" target="_blank" rel="noopener noreferrer">Slash commands overview</a> · <a href="https://antigravity.google/docs/remote-agents/" target="_blank" rel="noopener noreferrer">Remote Agents</a> · <a href="https://antigravity.google/docs/cli/commands/agents/" target="_blank" rel="noopener noreferrer">Agents command (/agents)</a> · <a href="https://antigravity.google/docs/learn/choosing-an-agent-pattern/" target="_blank" rel="noopener noreferrer">Choosing an agent pattern</a> · <a href="https://antigravity.google/docs/learn/build-3d-browser-world/" target="_blank" rel="noopener noreferrer">Build a playable 3D browser world</a> · Companion guide: <a href="/blog/2026/12-antigravity-choosing-agent-pattern/">Choosing an Agent Pattern in Google Antigravity</a></p>
