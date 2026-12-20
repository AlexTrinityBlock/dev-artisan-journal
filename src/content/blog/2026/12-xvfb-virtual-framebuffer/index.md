---
title: "Xvfb (X Virtual Framebuffer): The Invisible Screen in Memory"
description: "Deep dive into Xvfb—how X.Org's virtual framebuffer X server runs GUI apps, browser tests, and AI agents inside RAM without a monitor or GPU."
pubDate: 2026-12-20T19:30:00+01:00
category: "Systems"
tags: ["Xvfb", "X11", "Linux", "Virtual Display", "Headless Testing", "CI-CD", "Docker", "Playwright", "AI Agents"]
keywords: ["Xvfb", "X Virtual Framebuffer", "X11", "X.Org", "xvfb-run", "virtual display server", "headless GUI testing", "framebuffer", "DISPLAY :99", "MIT-SHM", "llvmpipe", "GLX software rendering", "xauth", "MIT-MAGIC-COOKIE-1", "xwd", "x11vnc", "xdotool", "Playwright CI", "Cypress CI", "Docker shm-size", "Wayland headless", "Xwayland", "Chromium headless new", "computer-use AI agent"]
featured: false
author: "Alex Trinity"
readTime: "7 min read"
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover illustrating Xvfb (X Virtual Framebuffer) with the X.Org logo and a monochrome virtual framebuffer screen mapped inside Linux memory"
---

# Xvfb (X Virtual Framebuffer): The Invisible Screen in Memory

Spin up a fresh Linux container in **CI/CD** (Continuous Integration / Continuous Delivery) and try launching a desktop app, an Electron test runner, or a headed browser. Almost immediately, it aborts with a familiar line: `Cannot open display`. Cloud servers and build runners have no monitor cable, no graphics card output, and no mouse plugged in—yet decades of **GUI** (Graphical User Interface) software still expect a live **X11** (X Window System Version 11) display server to draw pixels onto.

That is where **Xvfb** (**X Virtual Framebuffer**) steps in. Built into the **X.Org** display server stack, Xvfb implements a complete X11 server whose screen lives entirely in virtual memory backed by **RAM** (Random Access Memory) rather than on a physical monitor. GUI applications talk to it exactly as if a real screen were attached, while CI pipelines, screenshot jobs, and computer-use AI agents inspect, record, or drive that invisible desktop behind the scenes.

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://www.x.org/releases/current/doc/man/man1/Xvfb.1.xhtml" target="_blank" rel="noopener noreferrer">Xvfb(1) — virtual framebuffer X server for X Version 11</a> · <a href="https://www.x.org/releases/current/doc/man/man1/Xserver.1.xhtml" target="_blank" rel="noopener noreferrer">Xserver(1) — X Window System display server</a> · <a href="https://manpages.debian.org/bookworm/xvfb/xvfb-run.1.en.html" target="_blank" rel="noopener noreferrer">xvfb-run(1) — xvfb — Debian bookworm — Debian Manpages</a> · <a href="https://gitlab.freedesktop.org/xorg/xserver/-/tree/master/hw/vfb" target="_blank" rel="noopener noreferrer">X.Org X Server GitLab — hw/vfb/</a></p>

## 1. What Is Xvfb?

In the official `Xvfb(1)` manual, **David P. Wiggins** (The Open Group, Inc.) authored Xvfb during the X Consortium era for **X11R6** (X11 Release 6, May 1994). It shipped alongside **Xnest** and now lives inside the upstream `xorg-server` repository under `hw/vfb/`. Its original goal was straightforward: let X server developers test unusual screen resolutions and color depths without hunting down exotic graphics hardware.

Over time, that testing utility became core Linux infrastructure. Because Xvfb runs on machines with **no display hardware and no physical input devices**, it emulates a simple **framebuffer** (a contiguous block of memory storing pixel color values for a screen). To any X11 client—whether Qt, GTK, Tkinter, Java Swing, Electron, or Chromium—Xvfb looks indistinguishable from a physical display server:

- **Windows, fonts, and events work normally.** Applications open windows, query screen dimensions, measure text, and receive keyboard or mouse events.
- **No physical monitor or GPU is required.** Every drawing operation writes into system memory instead of scanning out over a **GPU** (Graphics Processing Unit) via **HDMI** (High-Definition Multimedia Interface) or **DisplayPort (DP)**.
- **Modern workloads rely on it daily.** Beyond batch rendering and legacy desktop ports, Xvfb now powers headed browser verification in CI/CD and disposable virtual desktops for computer-use AI agents that click, type, and capture screenshots safely without touching a human operator's screen.

<figure class="mfig-frame">
<img src="/images/xvfb-virtual-framebuffer/fig01-xvfb-architecture.svg" alt="Architecture diagram showing X11 GUI applications, browsers, and AI agents communicating over the local Unix socket /tmp/.X11-unix/X99 with the Xvfb server, which renders into an in-memory virtual framebuffer accessed by capture and input tools like xwd, ffmpeg, x11vnc, and xdotool" loading="eager" />
<figcaption>Figure 1: Xvfb's core mental model—GUI clients connect through <code>DISPLAY=:99</code> to a full X11 server backed by an invisible framebuffer in memory, with optional inspection and synthetic input tools attached.</figcaption>
</figure>

## 2. How It Works Under the Hood

When you start Xvfb with a **display number** such as `:99`, clients locate it using the `DISPLAY` environment variable (`DISPLAY=:99`). Under the hood, X.Org exposes a local **Unix domain socket** (local inter-process communication socket) at `/tmp/.X11-unix/X99` and records ownership in a lock file at `/tmp/.X99-lock`. If **TCP** (Transmission Control Protocol) transport is explicitly enabled (`-listen tcp`), the server listens on port `6000 + display` (port `6099` for `:99`); modern distributions and `xvfb-run` keep TCP disabled by default (`-nolisten tcp`) so only local processes can connect.

### Default Resolution vs. Modern TrueColor

Upstream X.Org's `Xvfb(1)` default creates **only screen `0` at `1280x1024x8`**—meaning 1280 pixels wide, 1024 pixels tall, and an **8-bit** color depth (256 indexed colors). While that default made sense in 1994, modern applications like Chromium, Electron, and Qt expect **24-bit TrueColor** RGB visuals. Always pass `-screen 0 1920x1080x24` (or `1280x720x24`) explicitly; note that some Linux distributions patch packaging defaults or recommend 24-bit in docs, so spelling it out removes ambiguity across environments.

### Three Framebuffer Backing Modes

Per `Xvfb(1)`, Xvfb supports three ways to back its virtual screen in memory:

| Backing Mode | CLI Flag | How Memory Is Allocated | Snapshot Format & Notes |
| :--- | :--- | :--- | :--- |
| **Process Memory (Default)** | *(none)* | Allocated in process virtual memory via `malloc()` | Fastest default; lives and dies with the `Xvfb` process. |
| **Memory-Mapped File** | `-fbdir <dir>` | Creates `<dir>/Xvfb_screen<n>` using **`mmap`/`msync`** (POSIX file mapping syscalls) | Stored in **`xwd`** (X Window Dump) format—copy the file directly and inspect with `xwud`. Includes cursor image. |
| **System V Shared Memory** | `-shmem` | Allocates a SysV shared-memory segment and prints its ID per screen | Also stored in **`xwd`** format for direct external reads. |

Additional Xvfb-specific flags include `-pixdepths <list>` (extra supported pixmap depths from `1` to `32`), `-blackpixel` / `-whitepixel`, and `-linebias` (a Bresenham tie-breaking bitmask for server developers).

### 3D, OpenGL, and Software Rendering

Without a physical GPU, X11 applications requesting **GLX** (OpenGL Extension to the X Window System) or WebGL fall back to **CPU** (Central Processing Unit) software rendering through [**Mesa `llvmpipe`**](https://docs.mesa3d.org/drivers/llvmpipe.html)—an LLVM **JIT** (Just-In-Time) compiled rasterizer that runs graphics pipelines on CPU threads. It guarantees functional compatibility, but heavy WebGL scenes or CSS 3D animations will noticeably spike CPU usage compared with GPU-accelerated rendering.

<figure class="mfig-frame">
<img src="/images/xvfb-virtual-framebuffer/fig02-x11-display-pipeline.svg" alt="Technical pipeline diagram illustrating how DISPLAY=:99 routes through /tmp/.X11-unix/X99 (or optional TCP 6099) into Xvfb, showing malloc(), -fbdir mmap/msync xwd file, and -shmem backing modes alongside Mesa llvmpipe CPU software rendering for GLX" loading="lazy" />
<figcaption>Figure 2: Inside the Xvfb display pipeline—Unix socket vs. optional TCP <code>6000 + n</code>, the three framebuffer backing modes (<code>malloc()</code>, <code>-fbdir</code>, <code>-shmem</code>), and the <code>llvmpipe</code> CPU fallback path for GLX.</figcaption>
</figure>

## 3. Hands-On Commands & Tooling

### Starting Xvfb Directly

For long-lived containers or virtual desktops where you manage the server lifecycle yourself, start Xvfb explicitly with a 24-bit screen and keep network TCP disabled:

```bash
# Start virtual display :99 at 1920x1080, 24-bit TrueColor, local socket only
Xvfb :99 -screen 0 1920x1080x24 -nolisten tcp -dpi 96 -noreset &
export DISPLAY=:99
```

Key flags from `Xserver(1)`: `-nolisten tcp` blocks remote TCP connections, `-dpi 96` defines **DPI** (Dots Per Inch) when no physical monitor dimensions exist, and `-noreset` prevents the server from resetting whenever the last client disconnects. **Security warning:** you will often see old tutorials add `-ac` to silence authorization errors. `-ac` disables host-based access control completely—the `Xserver(1)` man page explicitly warns *"Use with extreme caution."* Avoid `-ac` on shared or multi-tenant hosts; prefer `xauth` cookie authentication instead.

### The Preferred CI Wrapper: `xvfb-run`

For single commands and CI jobs, use `xvfb-run`. Note that **`xvfb-run` is a Debian/Ubuntu-originated wrapper script** (packaged with `xvfb` on Debian, Ubuntu, and Arch), not part of the upstream X.Org `xorg-server` tarball—on minimal Alpine images you may need to install it separately or start `Xvfb` directly. It requires **`xauth`** and automates the full lifecycle:

1. Creates a temporary `Xauthority` file with a **`MIT-MAGIC-COOKIE-1`** token (default protocol `.`).
2. Launches `Xvfb` in the background and records its **PID** (Process ID).
3. Executes your command with `DISPLAY` and `XAUTHORITY` exported.
4. Saves the command's exit code, terminates `Xvfb`, removes the temporary cookie file, and returns that exit code.

```bash
# Auto-pick a free display number starting at 99 and run a command cleanly
xvfb-run -a --server-args="-screen 0 1920x1080x24" python3 gui_test.py

# Run headed Playwright tests in Linux CI
xvfb-run --auto-servernum -- npx playwright test --headed
```

Two small `xvfb-run` quirks to remember: do not put `:1` inside `--server-args` (use `-n 1` instead), and specifying `-nolisten tcp` inside `-s` overrides `-l`.

### Inspecting, Recording, and Controlling `:99`

Because there is no monitor, you attach standard X11 tools to observe or interact with the virtual screen:

```bash
# 1. Native X Window Dump (or simply copy Xvfb_screen0 when using -fbdir)
xwd -display :99 -root -out screen.xwd
xwud -in screen.xwd

# 2. Capture a PNG screenshot or MP4 video with FFmpeg x11grab
ffmpeg -f x11grab -video_size 1920x1080 -i :99 -frames:v 1 screenshot.png
ffmpeg -f x11grab -video_size 1920x1080 -r 30 -i :99 session.mp4

# 3. Send synthetic mouse/keyboard input (uses the XTEST extension)
DISPLAY=:99 xdotool mousemove 640 360 click 1 type "Hello Xvfb"

# 4. Attach a live VNC (Virtual Network Computing) viewer over localhost for debugging
x11vnc -display :99 -localhost
```

> **Maintenance caveat on `x11vnc`:** The upstream [`LibVNC/x11vnc`](https://github.com/LibVNC/x11vnc) repository currently displays a banner marking the project as **unmaintained and seeking a new maintainer**. It remains useful for quick local debugging over `-localhost` or an SSH tunnel, but avoid exposing it directly to untrusted networks.

### Playwright, Cypress, and Docker `--shm-size`

Both [**Playwright**](https://playwright.dev/docs/ci) and [**Cypress**](https://docs.cypress.io/app/continuous-integration/overview) rely on Xvfb when running headed Chromium or Electron tests on headless Linux runners. In Docker, remember that the default `/dev/shm` **`tmpfs`** (in-memory temporary filesystem) mount is only **64 MB**. Chromium and Electron transfer large frames via **`MIT-SHM`** (X11 Shared Memory Extension) and **IPC** (Inter-Process Communication); exhausting 64 MB triggers abrupt tab crashes (`SIGTRAP`). Allocate more shared memory when launching your container:

```bash
docker run --rm --shm-size=2g my-ci-runner \
  xvfb-run -a --server-args="-screen 0 1920x1080x24" npx cypress run
```

If your container orchestrator cannot adjust `--shm-size`, pass `--disable-dev-shm-usage` to Chromium so it falls back to `/tmp` (at a slight I/O speed trade-off).

## 4. Xvfb vs. Headless Browsers vs. Wayland

Xvfb is not the only way to run graphics without a monitor. Compare the four main approaches—plus **VNC** (**Virtual Network Computing**) streaming—before picking one for your pipeline:

| Approach | Display Protocol | Graphics Path | Monitor Needed? | Best Fit |
| :--- | :--- | :--- | :--- | :--- |
| **Physical X11 (`:0`)** | X11 | Real GPU + hardware accel | Yes | Local developer workstations and physical kiosks. |
| **Xvfb (`:99`)** | X11 | RAM framebuffer + `llvmpipe` CPU | No | Legacy X11 apps (Qt, GTK, Swing), Cypress/Electron, headed CI, AI agent desktops. |
| **Chromium `--headless=new`** | None (browser-native) | Built-in browser renderer | No | Pure web automation with lower overhead when no desktop/WM is needed. |
| **Wayland Headless (`Weston` + `Xwayland`)** | **Wayland** (+ X11 compat) | Headless compositor backend (`Weston` reference compositor) | No | Modern Wayland-native stacks, tighter window isolation; legacy X11 apps still require `Xwayland`. |

Note that adding **RFB** (**Remote Framebuffer**) streaming—either via `Xvfb` + `x11vnc` or an integrated server like `Xvnc`—layers live human viewing on top of a virtual display without changing how X11 clients render.

<figure class="mfig-frame">
<img src="/images/xvfb-virtual-framebuffer/fig03-headless-vs-xvfb.svg" alt="Four-column comparison diagram contrasting Physical X11 (:0 with real GPU and monitor), Xvfb (:99 RAM framebuffer with llvmpipe), Chromium --headless=new (no X server), and Wayland Headless (Weston headless backend with Xwayland compatibility)" loading="lazy" />
<figcaption>Figure 3: Static comparison of Physical X11, Xvfb, Chromium <code>--headless=new</code>, and Wayland Headless (Weston + <code>Xwayland</code>) across display stack, rendering backend, and ideal workloads.</figcaption>
</figure>

## 5. Common Pitfalls & Security Checklist

1. **Stale `/tmp/.X99-lock` after a crash:** If `Xvfb` dies via `SIGKILL`, the lock file remains and the next `Xvfb :99` fails with `Server is already active for display 99`. Confirm no process is running, delete `/tmp/.X99-lock` (and `/tmp/.X11-unix/X99`), or use `xvfb-run -a`.
2. **8-bit default color artifacts:** Forgetting `-screen 0 1920x1080x24` leaves upstream's `1280x1024x8` default, causing palette banding, missing alpha visuals, or immediate crashes in modern GUI toolkits.
3. **Docker 64 MB `/dev/shm` crashes:** Increase shared memory with `--shm-size=2g` (or pass `--disable-dev-shm-usage` to Chromium) to stop mysterious `SIGTRAP` failures.
4. **Parallel CI race conditions:** Multiple jobs hardcoding `:99` collide on the same lock and socket. Use `xvfb-run -a`—and under extreme parallel bursts, remember `xvfb-run -a` can still hit rare check-then-start races, so per-job container isolation or explicit display allocation is safest.
5. **Avoid `-ac` on shared hosts:** Disabling access control lets any local or (with TCP enabled) remote user inject keystrokes and capture screenshots. Keep `xauth` / `MIT-MAGIC-COOKIE-1` enabled.
6. **Keep `-nolisten tcp` enabled:** Unless you have a specific remote-display requirement over a secured network, restrict Xvfb strictly to its local Unix domain socket `/tmp/.X11-unix/X<n>`.

## 6. Quick-Reference Glossary

| Term / Acronym | Definition |
| :--- | :--- |
| **Xvfb** | X Virtual Framebuffer—an X11 display server that renders into virtual memory instead of physical display hardware. |
| **X11** | X Window System Version 11, the classic Unix/Linux network-transparent windowing protocol maintained by X.Org. |
| **Framebuffer** | A contiguous region of memory holding pixel color values for a display screen. |
| **DISPLAY** | Environment variable (e.g., `:99`) telling X11 clients which Unix socket (`/tmp/.X11-unix/X99`) or TCP port (`6000 + n`) to contact. |
| **MIT-SHM** | X11 Shared Memory Extension enabling fast local image transfers between clients and the X server via shared memory. |
| **XTEST** | X11 extension used by tools like `xdotool` to inject synthetic keyboard and mouse events. |
| **GLX** | OpenGL Extension to the X Window System, bridging OpenGL rendering contexts with X11 windows. |
| **llvmpipe** | Mesa's LLVM-based CPU software rasterizer used to execute GLX/OpenGL when no physical GPU is present. |
| **xauth** | Command-line utility managing X11 authorization cookies stored in an `Xauthority` file. |
| **MIT-MAGIC-COOKIE-1** | Token-based X11 authentication protocol verifying that clients hold a shared secret before connecting. |
| **xwd** | X Window Dump—native X11 screenshot format (paired with `xwud`) and the raw layout used by `-fbdir` and `-shmem`. |
| **RFB / VNC** | Remote Framebuffer protocol powering Virtual Network Computing tools such as `x11vnc` and `Xvnc`. |
| **Wayland / Xwayland** | Modern Linux display protocol replacing X11, paired with a compatibility X server (`Xwayland`) for legacy X11 apps. |
| **CI/CD** | Continuous Integration and Continuous Delivery pipelines where automated tests run on headless build runners. |
| **`/dev/shm`** | Linux tmpfs shared-memory mount (defaulting to 64 MB inside Docker containers) used for fast IPC and `MIT-SHM`. |

<p class="mfig-source-note"><strong>Verified Canonical Sources:</strong> <a href="https://www.x.org/releases/current/doc/man/man1/Xvfb.1.xhtml" target="_blank" rel="noopener noreferrer">Xvfb(1) — virtual framebuffer X server for X Version 11</a> · <a href="https://www.x.org/releases/current/doc/man/man1/Xserver.1.xhtml" target="_blank" rel="noopener noreferrer">Xserver(1) — X Window System display server</a> · <a href="https://gitlab.freedesktop.org/xorg/xserver/-/tree/master/hw/vfb" target="_blank" rel="noopener noreferrer">X.Org X Server GitLab — hw/vfb/</a> · <a href="https://manpages.debian.org/bookworm/xvfb/xvfb-run.1.en.html" target="_blank" rel="noopener noreferrer">xvfb-run(1) — xvfb — Debian bookworm — Debian Manpages</a> · <a href="https://manpages.debian.org/bookworm/xvfb/Xvfb.1.en.html" target="_blank" rel="noopener noreferrer">Xvfb(1) — xvfb — Debian bookworm — Debian Manpages</a> · <a href="https://man.archlinux.org/man/Xvfb.1.en" target="_blank" rel="noopener noreferrer">Arch manual pages — Xvfb(1)</a> · <a href="https://man.archlinux.org/man/xvfb-run.1.en" target="_blank" rel="noopener noreferrer">Arch manual pages — xvfb-run(1)</a> · <a href="https://docs.mesa3d.org/drivers/llvmpipe.html" target="_blank" rel="noopener noreferrer">LLVMpipe — The Mesa 3D Graphics Library latest documentation</a> · <a href="https://developer.chrome.com/docs/chromium/new-headless" target="_blank" rel="noopener noreferrer">Chrome Headless mode | Automation and testing | Chrome for Developers</a> · <a href="https://playwright.dev/docs/ci" target="_blank" rel="noopener noreferrer">Playwright — Continuous Integration</a> · <a href="https://docs.cypress.io/app/continuous-integration/overview" target="_blank" rel="noopener noreferrer">Cypress — Continuous Integration Overview</a> · <a href="https://wayland.pages.freedesktop.org/weston/toc/running-weston.html" target="_blank" rel="noopener noreferrer">Running Weston — weston 16.0.93 documentation</a> · <a href="https://github.com/LibVNC/x11vnc" target="_blank" rel="noopener noreferrer">GitHub - LibVNC/x11vnc: a VNC server for real X displays</a> · <a href="https://docs.docker.com/engine/containers/run/#runtime-constraints-on-resources" target="_blank" rel="noopener noreferrer">Docker — Runtime constraints on resources</a> · <a href="https://www.x.org/wiki/Releases/History/" target="_blank" rel="noopener noreferrer">X.Org — Releases History</a></p>
