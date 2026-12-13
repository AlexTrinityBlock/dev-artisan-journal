---
title: "Google Antigravity Browser Use: Built-in Browser vs. Chrome DevTools MCP (/browser)"
description: "How Google Antigravity automates web verification across the App, CLI, IDE, and VS Code—comparing the zero-setup Built-in Browser (v2.30.0+) with local Chrome v144+ via Chrome DevTools MCP, remote debugging setup, and security policies."
pubDate: 2026-11-30T16:33:10+01:00
category: "AI"
tags: ["Antigravity", "Browser Use", "Chrome DevTools MCP", "MCP", "AI Agents"]
keywords: ["Google Antigravity", "Browser Use", "Chrome DevTools MCP", "Model Context Protocol", "AI Browser Automation", "Agentic AI", "E2E Verification", "Context Engineering", "AI Engineer", "Developer Tools"]
featured: false
author: "Alex.Hsiao"
readTime: "6 min read"
cardImage: "./cover.webp"
cardImageAlt: "Google Antigravity official Browser Docs preview card showing live browser subagent testing across parallel tabs and /browser Chrome DevTools for agents in CLI"
---

# Google Antigravity Browser Use: Built-in Browser vs. Chrome DevTools MCP (/browser)

A large share of software tasks only truly finish in a browser: confirming that a layout fix actually rendered, reproducing a client-side console error, stepping through a checkout flow, or verifying a signed-in state. In Google Antigravity, browser automation is delegated to a specialized **`browser` subagent** running in its own isolated context window—but the underlying execution engine depends on which Antigravity surface and account type you are using.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://antigravity.google/docs/browser">Antigravity Docs: Browser use</a> · <a href="https://antigravity.google/docs/commands/browser">Browser command (/browser)</a> · <a href="https://antigravity.google/docs/ide/browser">IDE browser overview</a></p>

## Two Engines, One `browser` Subagent

When you invoke `/browser`—or describe a web verification task in plain language on a supported desktop account—the main agent hands the work to the `browser` subagent so page snapshots, DOM states, and screenshots do not crowd your primary conversation context.

Under the hood, Google Antigravity routes that subagent to one of two distinct engines:

1. **Built-in Browser (`v2.30.0+`, personal Google Accounts)**: Available in the **Antigravity App** across macOS, Windows, and Linux for personal Google Accounts (Free, Plus, Google AI Pro, and Google AI Ultra plans). It runs inside the App's side-panel browser with zero external browser or Node.js setup.
2. **Chrome DevTools MCP (`chrome-devtools-mcp`)**: Used by the **Antigravity CLI**, **Antigravity IDE (`v2.6.0+`)**, the **Google Antigravity VS Code extension (`v1.9.0+`)**, and **business/enterprise accounts** in the Antigravity App (unless disabled by an administrator). It attaches to an already-running local **Google Chrome (`v144+`)** instance on the same machine.

<figure class="mfig">
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 380" width="840" height="380" style="font-family:'DejaVu Sans',sans-serif;">
  <rect x="0.5" y="0.5" width="839" height="379" rx="12" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="1"/>
  <text x="28" y="36" font-size="15" font-weight="700" fill="#1C1C1A" letter-spacing="0.3">ANTIGRAVITY BROWSER SUBAGENT: TWO EXECUTION ENGINES</text>
  <text x="28" y="55" font-size="11.5" font-weight="400" fill="#6A6963">How /browser routes between the zero-setup Built-in Browser and local Chrome DevTools MCP</text>
  <line x1="28" y1="68" x2="812" y2="68" stroke="#DEDDD6" stroke-width="0.8"/>
  <!-- Left Column: Engine A -->
  <rect x="28" y="82" width="382" height="230" rx="6" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="0.8"/>
  <rect x="28" y="82" width="382" height="34" rx="6" fill="#D8D7D1"/>
  <rect x="28" y="108" width="382" height="8" fill="#D8D7D1"/>
  <rect x="28" y="82" width="4" height="34" fill="#1C1C1A"/>
  <line x1="28" y1="116" x2="410" y2="116" stroke="#C6C5BF" stroke-width="0.8"/>
  <text x="44" y="103" font-family="'DejaVu Sans Mono',monospace" font-size="11" font-weight="700" fill="#1C1C1A" letter-spacing="0.6">ENGINE A · BUILT-IN BROWSER</text>
  <text x="44" y="138" font-family="'DejaVu Sans Mono',monospace" font-size="9" font-weight="700" fill="#6A6963" letter-spacing="0.5">SURFACE</text>
  <text x="116" y="138" font-size="10.5" font-weight="600" fill="#1C1C1A">Antigravity App v2.30.0+</text>
  <text x="116" y="153" font-size="10" font-weight="400" fill="#4A4944">(Personal Accounts)</text>
  <line x1="44" y1="164" x2="394" y2="164" stroke="#C6C5BF" stroke-width="0.7"/>
  <text x="44" y="185" font-family="'DejaVu Sans Mono',monospace" font-size="9" font-weight="700" fill="#6A6963" letter-spacing="0.5">TRIGGER</text>
  <text x="116" y="185" font-size="10.5" font-weight="600" fill="#1C1C1A">Plain language or /browser</text>
  <line x1="44" y1="199" x2="394" y2="199" stroke="#C6C5BF" stroke-width="0.7"/>
  <text x="44" y="220" font-family="'DejaVu Sans Mono',monospace" font-size="9" font-weight="700" fill="#6A6963" letter-spacing="0.5">FEATURES</text>
  <text x="116" y="220" font-size="10.5" font-weight="500" fill="#1C1C1A">Side-panel tabs · Parallel subagents</text>
  <text x="116" y="236" font-size="10.5" font-weight="500" fill="#1C1C1A">Live cursor · Stop &amp; Sign-in handoff</text>
  <line x1="44" y1="250" x2="394" y2="250" stroke="#C6C5BF" stroke-width="0.7"/>
  <text x="44" y="272" font-family="'DejaVu Sans Mono',monospace" font-size="9" font-weight="700" fill="#6A6963" letter-spacing="0.5">SETUP</text>
  <text x="116" y="272" font-size="10.5" font-weight="600" fill="#1C1C1A">Zero setup</text>
  <text x="116" y="288" font-size="10" font-weight="400" fill="#4A4944">(no Chrome or Node.js required)</text>
  <!-- Right Column: Engine B -->
  <rect x="430" y="82" width="382" height="230" rx="6" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="0.8"/>
  <rect x="430" y="82" width="382" height="34" rx="6" fill="#D8D7D1"/>
  <rect x="430" y="108" width="382" height="8" fill="#D8D7D1"/>
  <rect x="430" y="82" width="4" height="34" fill="#4A4944"/>
  <line x1="430" y1="116" x2="812" y2="116" stroke="#C6C5BF" stroke-width="0.8"/>
  <text x="446" y="103" font-family="'DejaVu Sans Mono',monospace" font-size="11" font-weight="700" fill="#1C1C1A" letter-spacing="0.6">ENGINE B · CHROME DEVTOOLS MCP</text>
  <text x="446" y="138" font-family="'DejaVu Sans Mono',monospace" font-size="9" font-weight="700" fill="#6A6963" letter-spacing="0.5">SURFACE</text>
  <text x="518" y="138" font-size="10.5" font-weight="600" fill="#1C1C1A">Antigravity CLI · IDE v2.6.0+</text>
  <text x="518" y="153" font-size="10" font-weight="400" fill="#4A4944">VS Code v1.9.0+ · Enterprise</text>
  <line x1="446" y1="164" x2="796" y2="164" stroke="#C6C5BF" stroke-width="0.7"/>
  <text x="446" y="185" font-family="'DejaVu Sans Mono',monospace" font-size="9" font-weight="700" fill="#6A6963" letter-spacing="0.5">TRIGGER</text>
  <text x="518" y="185" font-size="10.5" font-weight="600" fill="#1C1C1A">/browser &lt;task&gt; + 60s Allow prompt</text>
  <line x1="446" y1="199" x2="796" y2="199" stroke="#C6C5BF" stroke-width="0.7"/>
  <text x="446" y="220" font-family="'DejaVu Sans Mono',monospace" font-size="9" font-weight="700" fill="#6A6963" letter-spacing="0.5">FEATURES</text>
  <text x="518" y="220" font-size="10.5" font-weight="500" fill="#1C1C1A">DevTools Traces · Lighthouse · Heap</text>
  <text x="518" y="236" font-size="10.5" font-weight="500" fill="#1C1C1A">Snapshots · evaluate_script · MP4/WebM</text>
  <line x1="446" y1="250" x2="796" y2="250" stroke="#C6C5BF" stroke-width="0.7"/>
  <text x="446" y="272" font-family="'DejaVu Sans Mono',monospace" font-size="9" font-weight="700" fill="#6A6963" letter-spacing="0.5">SETUP</text>
  <text x="518" y="272" font-size="10.5" font-weight="600" fill="#1C1C1A">Local Chrome v144+ + npx</text>
  <text x="518" y="288" font-family="'DejaVu Sans Mono',monospace" font-size="9.5" font-weight="400" fill="#4A4944">chrome://inspect/#remote-debugging</text>
  <!-- Bottom Dark Bar -->
  <rect x="28" y="326" width="784" height="38" rx="6" fill="#1C1C1A"/>
  <text x="420" y="349" text-anchor="middle" font-size="10.5" font-weight="600" fill="#F0EFEB" letter-spacing="0.2">ISOLATED CONTEXT WINDOW — Runs on Gemini Flash by default; page snapshots stay out of main chat</text>
</svg>
<figcaption>Google Antigravity routes browser tasks either to the zero-setup Built-in Browser (Antigravity App v2.30.0+, personal accounts) or to local Google Chrome v144+ via Chrome DevTools MCP.</figcaption>
</figure>

The table below summarizes how the two engines compare across setup, concurrency, session state, and DevTools profiling:

| Dimension | Built-in Browser (App `v2.30.0+`, personal accounts) | Chrome DevTools MCP (CLI, IDE `v2.6.0+`, VS Code `v1.9.0+`, Enterprise App) |
| --- | --- | --- |
| **Browser engine & setup** | Built-in side-panel browser; no external Chrome or Node.js required | Local Google Chrome (`v144+`) via `chrome-devtools-mcp` (`npx` in CLI/IDE; bundled Node.js runtime in App) |
| **How to start** | Plain-language prompts (auto-invoked) or `/browser <task>` | Explicit `/browser <task>` |
| **Parallelism** | Multiple `browser` subagents run concurrently in isolated tabs | Single active Chrome remote-debugging connection at a time |
| **Cookie & sign-in profile** | Isolated persistent cookie profile per Antigravity account, with pause-and-resume login handoff | Your active Google Chrome profile |
| **Playback & recordings** | Live animated cursor in the side panel, one-click **Stop** takeover, and artifact screenshots | Screenshots and optional interaction recordings (MP4 in CLI `v1.5.9+`; WebM in IDE and earlier CLI versions) |
| **DevTools & JS evaluation** | Console messages, sanitized network requests, viewport resize; no arbitrary in-page JS evaluation | Performance traces, Lighthouse audits, heap snapshots, CPU/network throttling, and `evaluate_script` |

To quickly check which engine and setup steps apply to your environment, use the interactive **Surface & Mode Advisor** below:

<div class="agb-lab" data-agb-lab data-lang="en"></div>
<script defer src="/js/antigravity-browser-demo.js"></script>

## Setting Up Local Chrome (`v144+`) for `/browser`

If you are using the **Antigravity CLI**, **Antigravity IDE (`v2.6.0+`)**, the **Google Antigravity VS Code extension (`v1.9.0+`)**, or a **business/enterprise account** in the Antigravity App, `/browser` connects to Google Chrome on the same machine rather than launching a built-in browser.

Follow these four steps before invoking `/browser`:

1. **Install Node.js (`npx` on `PATH`)**: In the CLI and IDE, Antigravity starts the `chrome-devtools-mcp` server via `npx`. Make sure Node.js is installed and `npx` is available on your `PATH`. (The desktop Antigravity App uses its own bundled runtime.)
2. **Enable Remote Debugging in Chrome `v144+`**: Open Google Chrome (version 144 or later) on the **same machine** as your workspace, navigate to `chrome://inspect/#remote-debugging`, and turn on **Allow remote debugging for this browser instance**.
3. **Run `/browser <task>`**: Type `/browser` followed by a clear task and completion condition—for example, `/browser Open http://localhost:3000/dashboard, verify that the analytics charts render, and report any console errors`.
4. **Click Allow within 60 seconds**: When Chrome prompts you to allow the remote debugging connection, click **Allow** within 60 seconds so the subagent can attach.

> **Workspace boundary note (Local, SSH, and Dev Containers):** In the Antigravity IDE and VS Code extension, `/browser` requires a **local workspace** where the IDE and Chrome run on the same computer—Remote-SSH, Dev Containers, and cloud workstation sessions cannot attach to Chrome on your local machine. In an Antigravity **SSH window**, `/browser` connects to Chrome running on the remote SSH host instead.

Because Chrome DevTools MCP shares one live debugging connection and your active Chrome profile, run one `/browser` session at a time. In the CLI, you can press `Alt + J` (or run `/agents`) to watch the subagent's conversation directly, or `Ctrl + K` to approve a pending site request from your main conversation.

## Built-in Browser Highlights (Antigravity App `v2.30.0+`)

For personal Google Accounts on desktop (`v2.30.0+`), the Antigravity App removes external browser setup entirely and integrates browsing directly into the side panel:

- **Plain-language auto-invocation**: You do not have to type `/browser` unless you want to force a browser run. Asking the agent to playtest a local checkout page or verify a responsive layout automatically dispatches a `browser` subagent, while static documentation lookups are read directly without opening a tab.
- **Parallel isolated tabs**: For multi-page audits or documentation sweeps, the agent can launch multiple `browser` subagents concurrently. Each subagent owns its dedicated tab and cannot inspect, navigate, or close another subagent's tab or your manual tabs.
- **Animated cursor without focus theft**: Agent-controlled tabs display a cursor icon on the tab and a live animated cursor with a status pill (**Thinking…** or the current step) on the page. Subagents run in the background without stealing keyboard focus from your prompt box or interrupting a manual tab you are actively reading.
- **Pause-and-resume sign-in handoff**: The built-in browser maintains an isolated, persistent cookie profile per Antigravity account. When a task encounters Google Sign-In, third-party OAuth/SSO (Microsoft, Apple, Okta, Auth0), MFA, a passkey prompt, or a CAPTCHA, the subagent pauses and leaves the tab open for you to sign in manually—then reclaims the authenticated tab as soon as you reply (e.g., `Signed in, continue`). You can also click the red **Stop** button at any time to take over manually.
- **Gemini Flash default model**: Browser subagents default to **Gemini Flash** to keep UI interactions fast and conserve higher-tier model quota. If Gemini Flash quota runs out, the agent stops and asks how you want to proceed rather than silently switching models.

## Permissions, JavaScript Policy & Official Settings

Whether you use the Built-in Browser or Chrome DevTools MCP, browser subagents combine your Antigravity permission preset with explicit site, download, and script guardrails.

<figure class="mfig"><img src="/images/antigravity-browser/fig01-official-browser-settings.avif" alt="Official Antigravity App Browser Settings showing Built-in Browser preferences and Browser Actuation Rules" width="1200" height="760" loading="lazy" /><figcaption>Official Antigravity App Browser settings page showing Built-in Browser preferences and Browser Actuation Rules (source: antigravity.google/docs/browser).</figcaption></figure>

In the Antigravity App, open **Settings** > **Browser** (or in the IDE, **Antigravity** in the status bar > **Open Settings** > **Browser**) to configure:

- **Browser Actuation Rules**: Click **Edit** to manage **Allow**, **Ask**, or **Deny** rules for **Execute URLs** (sites the subagent can open) and **Download files** (sites it can download from). Loopback addresses (`localhost`, `127.0.0.1`, `[::1]`) are isolated by port—approving `localhost:3000` does not grant access to `localhost:8080` unless you add `localhost` without a port—and sensitive Google subdomains (`mail.google.com`, `docs.google.com`, `drive.google.com`, `calendar.google.com`, `chat.google.com`, `console.cloud.google.com`) always require their own explicit rule.
- **Browser Javascript Execution Policy** *(Chrome DevTools MCP only)*: Controls whether the Chrome-based `/browser` subagent can run custom in-page JavaScript via `evaluate_script`:
  - **Request Review** *(default)*: Asks for your approval before running custom scripts.
  - **Always Proceed**: Runs `evaluate_script` without prompting.
  - **Disabled**: Blocks custom in-page JavaScript execution.
  *(When the Built-in Browser agent is active, arbitrary in-page JavaScript evaluation is not used, so this setting is hidden.)*

Even under the **Turbo** preset, file uploads, `data:`/`blob:` downloads, identity provider sign-in pages, payment processors (Stripe, PayPal, Adyen, Braintree, Google Pay), and executable/active markup downloads (`.exe`, `.dmg`, `.pkg`, `.msi`, `.sh`, `.html`, `.svg`, `.xml`, `.wasm`, etc.) remain gated or blocked, and network diagnostics strip cookies, `Authorization` headers, and OAuth/JWT tokens.

## High-Signal `/browser` Prompt Patterns

Because the `browser` subagent runs in an isolated context window, prompts work best when they specify the exact URL, the user action or condition to test, and a clear return artifact:

1. **Verify a UI fix after editing code**:
   ```text
   /browser Reload http://localhost:5173/settings and confirm the save button is no longer disabled after editing the display name
   ```
2. **Reproduce a console error with full stack details**:
   ```text
   /browser Go to http://localhost:3000/checkout, add any item to the cart, and report the full text and stack of any console errors
   ```
3. **Check responsive layout under Slow 3G throttling** *(Chrome DevTools MCP)*:
   ```text
   /browser Load http://localhost:3000 with a Slow 3G network profile and a 375px viewport, then screenshot the hero section once it finishes loading
   ```

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://antigravity.google/docs/browser">Antigravity Docs: Browser use</a> · <a href="https://antigravity.google/docs/commands/browser">Browser command (/browser)</a> · <a href="https://antigravity.google/docs/ide/browser">IDE browser overview</a></p>
