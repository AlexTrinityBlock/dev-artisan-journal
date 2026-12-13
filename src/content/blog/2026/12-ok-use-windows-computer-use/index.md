---
title: "ok-use: Windows Computer Use for Coding Agents Without Token Burn or Focus Hijacking"
description: "How ok-use (v1.1.0, Apache-2.0) replaces screenshot-heavy Windows computer use with UI Automation, background Win32/MSAA control, a one-time UAC elevated MCP server, Playwright CDP sessions, and a Python scripting skill—cutting Codex and Claude Code cost by 3.9x and runtime by 1.7x."
pubDate: 2026-12-13T05:54:53+01:00
category: "AI Engineering"
tags: ["AI Agents", "Windows", "Computer Use", "MCP", "UI Automation", "Playwright", "Codex", "Claude Code"]
keywords: ["ok-use", "Windows computer use", "coding agents", "Model Context Protocol", "MCP server", "Windows UI Automation", "UIA", "MSAA", "accessibility tree", "UIPI", "User Interface Privilege Isolation", "UAC elevated server", "background window control", "Playwright CDP session", "ok_use.client", "Agent Skill", "Codex CLI", "Claude Code", "Antigravity"]
featured: false
author: "Alex.Hsiao"
readTime: "12 min read"
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover for ok-use Windows Computer Use showing accessibility-tree automation, background control, one-time UAC elevated MCP architecture, and 3.9x cost reduction"
---

Built-in computer use on Windows treats every desktop task like a blindfolded screenshot loop. A coding agent captures a full window or screen, burns **1,500–2,500 tokens** just to look at a dialog, hijacks your mouse cursor and foreground focus to click a button, and hits a brick wall the moment **Windows UIPI (User Interface Privilege Isolation)** blocks it from touching an elevated admin window. **`ok-oldking/ok-use`** (v1.1.0, Apache-2.0) flips that model on its head: it reads the Windows accessibility tree first, drives covered windows in the background via Win32 messages and MSAA, bridges a one-time UAC-approved elevated server over loopback HTTP, and teaches agents to script multi-step flows in Python.

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://github.com/ok-oldking/ok-use" target="_blank" rel="noopener noreferrer">ok-oldking/ok-use: Windows computer use for coding agents</a> · <a href="https://github.com/ok-oldking/ok-use/blob/main/ok_use/skill.py" target="_blank" rel="noopener noreferrer">ok_use/skill.py — ok-use Agent Skill</a> · <a href="https://github.com/ok-oldking/ok-use/blob/main/bench/RESULTS.md" target="_blank" rel="noopener noreferrer">bench/RESULTS.md — Agent use comparison: ok-use vs computer use</a> · <a href="https://pypi.org/project/ok-use/" target="_blank" rel="noopener noreferrer">ok-use on PyPI</a></p>

<figure class="mfig"><img src="/images/ok-use-windows-computer-use/fig01-compare-all.avif" alt="Benchmark comparison chart across Codex and Claude Code showing ok-use is 3.9x cheaper and 1.7x faster than built-in computer use" width="1200" height="630" loading="eager" /><figcaption>FIG 01 // Combined benchmark across Codex (gpt-6.2-sol) and Claude Code (Haiku 5.5): ok-use is 3.9x cheaper ($0.033 vs $0.131 per run) and 1.7x faster (54 s vs 92 s), passing 39/40 runs vs 36/36.</figcaption></figure>

---

## 1. Why Built-in Computer Use Struggles on Windows

For both general developers automating local workflows and senior engineers building agent harnesses, screenshot-only computer use breaks down on Windows for three structural reasons:

- **Screenshot token burn:** Every `screenshot` call injects roughly **1,500–2,500 vision tokens** into the model context, and those image tokens are re-sent on subsequent turns. Multi-step forms, menus, and verification loops quickly balloon into hundreds of thousands of tokens per task.
- **Foreground cursor and focus hijacking:** Standard computer-use runtimes move the physical mouse, bring target windows to the front, and type into whatever happens to hold OS focus. You cannot keep working in your IDE or terminal while the agent fills out a form or tests a desktop UI.
- **Windows UIPI blocks admin (UAC) apps:** Under **User Interface Privilege Isolation (UIPI)**, a standard-privilege process (like a coding agent launched from your terminal) cannot synthesize input or send window messages to an elevated (Administrator) process such as Device Manager, Services, Task Manager, or an elevated installer.

---

## 2. How `ok-use` Solves It

### What Is a Windows Accessibility Tree? (Text Before Screenshots)

Before looking at APIs, it helps to understand what an **accessibility tree** actually is. Originally built so screen readers like **Windows Narrator** and **NVDA** can read an interface aloud to visually impaired users, every well-behaved Windows application exposes a live, structured hierarchy of its UI controls—`button`, `edit`, `combobox`, `checkbox`, `tabitem`, and so on—complete with each control's role, label, screen bounding box, and current value.

Instead of taking a picture of a dialog and asking a vision model to guess where a button is, `ok-use` converts that live accessibility tree into a compact text API for AI agents:

- `find_elements` returns structured element handles (`e12 button "Save" @[x, y, w, h]`), costing **tens of tokens** for a filtered lookup (or a few hundred for an entire window) instead of 1,500–2,500 vision tokens per screenshot.
- `element_action` triggers `invoke`, `toggle`, `select`, `expand`, `collapse`, or `set_value` directly on the control by element ID—**no pixel coordinates required**.
- `element_text` reads field values, status labels, or page text directly so the agent can verify state changes without capturing an image.
- `batch` executes a fixed sequence of deterministic steps in a single MCP tool call, eliminating unnecessary LLM round trips.

### UIA vs. MSAA vs. Win32 Window Messages: Why `ok-use` Combines All Three

Windows actually has two overlapping accessibility frameworks plus classic Win32 messaging, and `ok-use` (`ok_use/uia.py`) deliberately separates **reading** from **acting** across them:

- **Windows UI Automation (UIA):** Microsoft's modern (2006+) accessibility framework (`UIAutomationCore.dll`, `IUIAutomation`), organized around structured **Control Patterns** (`Invoke`, `Value`, `Toggle`, `ExpandCollapse`, `SelectionItem`, `Text`). UIA is the best way to **read** the UI tree reliably across Win32, WinForms, WPF, WinUI, Qt 6, and Chromium.
- **MSAA (Microsoft Active Accessibility):** Microsoft's classic (1997) COM accessibility interface (`IAccessible`, bridged inside UIA via `LegacyIAccessiblePattern`). Even modern frameworks and Chromium/Electron apps still expose `IAccessible` actions such as `DoDefaultAction()` and `accSelect`.
- **Why `ok-use` reads with UIA but acts with Win32 messages & MSAA:** UI Automation's own native action methods frequently force Windows to **activate and bring the target window to the front**, stealing focus from whatever you are doing. To keep automation strictly in the background (`allow_focus_change=False`), `ok-use` reads the tree via UIA on a dedicated **COM MTA thread**—using property caching to minimize cross-process COM round trips and timeout thread recovery if a modal dialog blocks a provider—then dispatches **actions** through **Win32 window messages** (for classic Win32 controls) or **MSAA** (for modern frameworks, Electron, and Chromium pages). Only when neither background path works (`NoBackgroundPath`, such as certain UWP/WinUI list items in Calculator) does `element_action` fall back to UIA's native patterns, and only if `allow_focus_change=True` is explicitly permitted—otherwise it raises a `ToolError` so your cursor, keyboard, and active window stay yours.

| Automation Mechanism | Token Cost | Background Safety (`allow_focus_change=False`) | Supported Frameworks & Role in `ok-use` |
| --- | --- | --- | --- |
| **Screenshot Loop** | High (**1,500–2,500** vision tokens/turn) | Low (usually requires foreground focus & cursor) | Any rendered pixels (games, custom canvases, `no_tree` fallback) |
| **UIA (Read + Native Pattern)** | Low (**tens–hundreds** of text tokens) | Mixed (**Read** is background-safe; **Native Patterns** often steal focus) | Win32, WinForms, WPF, WinUI, Qt 6, Chromium (**used for tree reading**; fallback-only for actions) |
| **MSAA (`LegacyIAccessible`)** | Low (acts on UIA-discovered IDs) | High (executes `DoDefaultAction` / value edits in background) | Modern frameworks, Electron, Chromium (**primary background action path**) |
| **Win32 Window Messages** | Minimal (acts on `HWND` / control IDs) | High (posted messages do not steal focus) | Classic Win32 controls (`Button`, `Edit`, `ComboBox`, etc. — **primary Win32 action path**) |

### One-Time UAC & the Elevated Server Architecture

`ok-use` avoids prompting you with UAC dialogs on every agent session by splitting the MCP server into a lightweight stdio bridge and a shared elevated HTTP daemon:

1. During installation, `ok-use setup` requests **one UAC approval** to register the Windows Scheduled Task `OK Use MCP`.
2. When Claude Code, Codex, or Antigravity starts an MCP session, it launches a small stdio bridge (`ok_use/bridge.py`).
3. If the elevated server is not running, the bridge triggers the `OK Use MCP` scheduled task to start it as Administrator without another UAC prompt.
4. The bridge relays MCP JSON-RPC calls over loopback HTTP (`127.0.0.1:8791`) authenticated with a bearer token stored in `%APPDATA%\ok-use\settings.json` (while runtime connection metadata is written to `%APPDATA%\ok-use\server.json`).
5. One elevated server is shared across all active agent sessions and automatically exits after **30 minutes** of idle time.

<figure class="mfig"><img src="/images/ok-use-windows-computer-use/fig03-architecture-en.svg" alt="ok-use architecture diagram showing coding agents connecting via stdio bridge to the loopback HTTP elevated server registered by the OK Use MCP scheduled task" width="960" height="480" loading="lazy" /><figcaption>FIG 02 // Split bridge-and-server architecture: agents spawn a lightweight stdio bridge that starts and authenticates to the shared elevated HTTP server on 127.0.0.1:8791 via a one-time UAC scheduled task.</figcaption></figure>

---

## 3. Adaptive Method Routing with `inspect_window`

Not every Windows application exposes a clean accessibility tree. `ok-use` instructs agents to call `inspect_window` once per new application so it can classify the window and return a tailored execution `plan`:

| Window Kind (`kind`) | Typical Applications | Recommended Automation Path |
| --- | --- | --- |
| `accessible_app` | Win32, WinForms, WPF, WinUI, Explorer, Office, Qt 6 | `find_elements` / `element_text` to read; `element_action` to act; screenshots only to check visuals |
| `chromium_app` | Electron and Chromium-based desktop apps | Accessibility tools first; `mode="foreground"` for coordinate clicks and typing when needed |
| `sparse_tree` | Apps exposing only a few UIA nodes | Try `find_elements` once; fall back to `screenshot` + coordinate input |
| `game` / `no_tree` | Games, GPU-rendered canvases, custom-drawn UIs, Qt 5 without accessibility | `screenshot` → `click` / `key` / `type_text` / `drag` → `screenshot`; `mode="foreground"` if posted input is ignored |
| `user_browser` | User's own Edge, Chrome, or Firefox (with existing tabs and logins) | `element_text`, `find_elements`, `element_action`, or screenshot + foreground clicks; **never** attach Playwright to it |
| `session_browser` | `ok-use`'s dedicated Playwright browser | Python Playwright scripts via `playwright_env` / `ok_use.browser.session()` |
| `elevated` | Admin window encountered while running without elevation | Run `ok-use setup` to enable the elevated server |

<figure class="mfig"><img src="/images/ok-use-windows-computer-use/fig04-method-routing-en.svg" alt="Decision routing diagram for inspect_window mapping Windows apps to UIA/MSAA, Playwright CDP, or screenshot fallback" width="960" height="440" loading="lazy" /><figcaption>FIG 03 // inspect_window method routing: matching each Windows app category to the lowest-token, background-safe automation path.</figcaption></figure>

---

## 4. Playwright Persistent CDP Sessions & the Agent Skill

Beyond native desktop controls, `ok-use` ships with **Playwright** and a persistent browser session helper (`ok_use.browser.session()`). Unlike ephemeral Playwright scripts that spin up a fresh browser and lose cookies on exit, `ok_use.browser.session()` keeps browser tabs and logins alive across separate Python runs over CDP—while keeping the user's personal browser strictly isolated.

Just as importantly, `ok-use setup` installs the **ok-use Agent Skill** (`ok_use/skill.py`) into Claude Code (`~/.claude/skills/ok-use/SKILL.md`), Codex (`~/.codex/skills/ok-use/SKILL.md`), and Antigravity (`~/.gemini/config/skills/ok-use/`). Instead of burning an entire LLM turn for every individual click or keystroke, the skill teaches the agent to write short Python scripts against `ok_use.client.connect()`:

```python
from ok_use.client import connect

ok = connect()  # Connects to the elevated ok-use server (or in-process fallback)
win = ok.list_windows(query="Order Form")["windows"][0]["hwnd"]
combo = ok.find_elements(window=win, name="Country", role="combobox")["elements"][0]
combo_id = combo.split()[0]
ok.element_action(element=combo_id, action="select", value="Norway")
```

This combination—**accessibility tree + `batch` + `ok_use.client` scripting**—eliminates the round-trip tax that normally makes desktop agents slow and expensive.

---

## 5. Verified Benchmark Results (`bench/RESULTS.md`)

In `bench/RESULTS.md`, the `ok-use` maintainers evaluated four Windows desktop tasks (**T1 Notepad**, **T2 Calculator**, **T3 Order form**, and **T6 Click targets**) across **Codex CLI** (`gpt-6.2-sol`, medium effort) and **Claude Code** (`Haiku 5.5`, medium effort), comparing `ok-use` (MCP + skill) against each agent's built-in computer use.

<figure class="mfig"><img src="/images/ok-use-windows-computer-use/fig02-compare-codex.avif" alt="Codex CLI benchmark chart comparing ok-use vs built-in computer use across API cost and wall-clock time" width="1200" height="630" loading="lazy" /><figcaption>FIG 04 // Codex CLI (gpt-6.2-sol, 20 runs per arm): ok-use cut API cost by 3.7x ($0.0555 vs $0.2032) and wall-clock time by 2.2x (53 s vs 114 s) while reducing tokens by 5.9x.</figcaption></figure>

| Benchmark Arm | Passed | Avg API Cost / Run | Avg Time / Run | Avg Tokens / Run | Key Takeaway |
| --- | --- | --- | --- | --- | --- |
| **Combined Average** (`ok-use` vs built-in) | **39/40** vs 36/36 | **\$0.033** vs \$0.131 | **54 s** vs 92 s | — | **3.9x cheaper**, **1.7x faster** overall |
| **Codex CLI** (`gpt-6.2-sol`, `ok-use` vs built-in) | **20/20** vs 20/20 | **\$0.0555** vs \$0.2032 | **53 s** vs 114 s | **157k** vs 928k | **3.7x cheaper**, **2.2x faster**, **5.9x fewer tokens** |
| **Claude Code CLI** (`Haiku 5.5`, `ok-use` vs saved Desktop) | **19/20** vs 16/16 | **\$0.0115** vs \$0.0580 | **55.3 s** vs 70.8 s | **690k** vs 1,523k | **80% lower cost**, **22% faster**, **55% fewer tokens** |
| **Antigravity** (`Gemini 4 Hydrogen`, reference arm G) | **20/20** (no baseline) | — | 87 s (T3 Order form) | ~307k (T3) | Used `ok_use.client` Python scripts exclusively |

Notice how much the **Agent Skill** matters: in a secondary Codex arm using `ok-use` MCP tools *without* the skill (`A1`, one tool call per action on `0.1.2`), average cost was \$0.1260 and `490k` tokens (`1.6x` cheaper than built-in computer use), whereas adding the `ok_use.client` skill (`A2`, commit `c740c17`) dropped Codex down to \$0.0555, `157k` tokens, and `6.3` model calls per run.

---

## 6. Installation, CLI & Security Trade-offs

Installing `ok-use` via `uv` takes two commands in PowerShell:

```powershell
uv tool install --force ok-use
ok-use setup --auto-update fixes --auto-approve yes
```

Key CLI flags and lifecycle commands let you tailor the security posture to your environment:

- **`--no-admin`**: Skips registering the `OK Use MCP` scheduled task (no UAC prompt); `ok-use` runs with the agent's own privileges and will not control elevated admin windows.
- **`--auto-approve yes|no`**: Controls whether Claude Code (`~/.claude/settings.json`) and Codex (`~/.codex/config.toml`) can invoke `ok-use` tools (including `run_command`, which runs as Administrator when elevated) without prompting on every action. Non-interactive `codex exec` runs require `yes`.
- **`--keep-builtin`**: Keeps the agent's built-in computer-use tools enabled alongside `ok-use` (by default, `setup` disables them so the agent routes to `ok-use`).
- **`ok-use stop`**: Stops the elevated HTTP server and any active bridges/scripts—required before upgrading with `uv tool install --force ok-use` because Windows locks running Python binaries.
- **`ok-use uninstall`**: Removes the `OK Use MCP` scheduled task, strips the skill and MCP config entries, and re-enables any built-in computer-use tools that `setup` turned off.

### Security Trade-off to Keep in Mind

Granting an elevated MCP server `--auto-approve yes` gives the coding agent **unprompted Administrator execution** (`run_command` and elevated UI control). That is ideal for dedicated dev/test VMs or supervised workflows where UIPI and UAC would otherwise stall automation, whereas on sensitive workstations you should pair `ok-use` with `--auto-approve no` or `--no-admin`.

<p class="mfig-source-note"><strong>References &amp; Primary Links:</strong> <a href="https://github.com/ok-oldking/ok-use" target="_blank" rel="noopener noreferrer">ok-oldking/ok-use: Windows computer use for coding agents</a> · <a href="https://github.com/ok-oldking/ok-use/blob/main/ok_use/skill.py" target="_blank" rel="noopener noreferrer">ok_use/skill.py — ok-use Agent Skill</a> · <a href="https://github.com/ok-oldking/ok-use/blob/main/bench/RESULTS.md" target="_blank" rel="noopener noreferrer">bench/RESULTS.md — Agent use comparison: ok-use vs computer use</a> · <a href="https://pypi.org/project/ok-use/" target="_blank" rel="noopener noreferrer">ok-use on PyPI</a></p>
