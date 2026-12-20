---
title: "Isaac Sim Container Setup Experience"
description: "A reproducible cloud GPU lab guide for running NVIDIA Isaac Sim 6.0.1 (nvcr.io/nvidia/isaac-sim:6.0.1) on a Vast.ai RTX 5090 ($0.562–$0.688/hr)—covering Docker template configuration, NAT port mapping (49100/tcp, 47998/udp), Isaac Sim WebRTC Streaming Client 2.0.0, security caveats, and a real-time 59.99 FPS 1X Neo humanoid viewport."
pubDate: 2026-12-21T01:30:00+08:00
category: "AI Systems"
tags: ["NVIDIA", "Isaac Sim", "Docker", "Vast.ai", "WebRTC", "RTX 5090", "Robotics", "Physical AI", "Simulation", "Headless"]
keywords: ["Isaac Sim container setup", "nvcr.io/nvidia/isaac-sim", "Vast.ai RTX 5090", "WebRTC Streaming Client 2.0.0", "49100/tcp", "47998/udp", "runheadless.sh", "Physical AI", "Omniverse", "1X Neo"]
featured: false
author: "Alex.Hsiao"
readTime: "12 min read"
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover for the Isaac Sim Container Setup Experience article, combining Vast.ai RTX 5090 NAT port mapping and the live 59.99 FPS 1X Neo humanoid WebRTC viewport"
---

# Isaac Sim Container Setup Experience

Running **NVIDIA Isaac Sim** locally requires a workstation GPU with substantial VRAM, up-to-date Linux or Windows drivers, and dedicated disk space for USD assets and shader caches. For short experiments, validation passes, or teams without an idle RTX box, renting a single **RTX 5090 (32 GB)** on **Vast.ai** at **&#36;0.562–&#36;0.688/hr** provides a fast, reproducible alternative—provided you get the Docker template, NAT port mapping, and WebRTC streaming flags right on the first try.

This field report documents the exact setup I used to launch `nvcr.io/nvidia/isaac-sim:6.0.1` headlessly on Vast.ai and connect from Windows using **Isaac Sim WebRTC Streaming Client 2.0.0**, reaching a steady **59.99 FPS (16.67 ms)** viewport with the **1X Neo** humanoid loaded inside `SimpleRoom`. If you are pairing simulation work with vision-language-action or world-model evaluation, see also my companion write-up, [NVIDIA Cosmos 3 World Model Field Notes](/blog/2026/12-nvidia-cosmos3-course-experience/).

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://docs.isaacsim.omniverse.nvidia.com/6.1.0/installation/download.html" target="_blank" rel="noopener noreferrer">Download Isaac Sim 6.1.0</a> · <a href="https://docs.isaacsim.omniverse.nvidia.com/6.0.1/installation/download.html" target="_blank" rel="noopener noreferrer">Download Isaac Sim 6.0.1</a> · <a href="https://docs.isaacsim.omniverse.nvidia.com/6.1.0/installation/install_container.html" target="_blank" rel="noopener noreferrer">Container Installation (6.1.0)</a> · <a href="https://docs.isaacsim.omniverse.nvidia.com/6.0.1/installation/install_container.html" target="_blank" rel="noopener noreferrer">Container Installation (6.0.1)</a> · <a href="https://docs.isaacsim.omniverse.nvidia.com/6.1.0/installation/manual_livestream_clients.html" target="_blank" rel="noopener noreferrer">Livestream Clients (6.1.0)</a> · <a href="https://docs.isaacsim.omniverse.nvidia.com/6.1.0/installation/requirements.html" target="_blank" rel="noopener noreferrer">System Requirements (6.1.0)</a> · <a href="https://docs.isaacsim.omniverse.nvidia.com/6.0.1/overview/release_notes.html" target="_blank" rel="noopener noreferrer">Isaac Sim 6.0.1 Release Notes</a> · <a href="https://docs.isaacsim.omniverse.nvidia.com/6.1.0/overview/release_notes.html" target="_blank" rel="noopener noreferrer">Isaac Sim 6.1.0 Release Notes</a> · <a href="https://catalog.ngc.nvidia.com/orgs/nvidia/containers/isaac-sim" target="_blank" rel="noopener noreferrer">NVIDIA NGC Catalog — Isaac Sim Container</a> · <a href="https://github.com/isaac-sim/IsaacSim" target="_blank" rel="noopener noreferrer">Isaac Sim GitHub Repository</a> · <a href="https://docs.vast.ai/guides/get-started" target="_blank" rel="noopener noreferrer">Vast.ai Documentation</a>.</p>

## Why Container + WebRTC on Vast.ai Works Well

Headless Isaac Sim separates GPU rendering from your local display. Inside the container, Omniverse Kit renders the scene with RTX ray tracing and encodes the viewport stream using **NVENC**. Your workstation only needs a lightweight desktop client to send keyboard/mouse input and decode the incoming video feed.

Three constraints matter before picking a cloud GPU:

1. **RT Core + NVENC hardware encoding is required.** Choose **RTX 5090**, **RTX 4090**, **RTX 3090**, **RTX A6000**, or **L40S** (VRAM ≥ 24 GB). Data-center **A100 / H100** GPUs lack RT Cores and NVENC, and **L4** is non-RTX—avoid all three for interactive WebRTC livestreaming.
2. **Both TCP signaling and UDP media must be forwarded.** WebRTC negotiates the session over **`49100/tcp`** and pushes the low-latency video/input stream over **`47998/udp`**. Forgetting the UDP mapping is the most common reason a client connects and hangs on a black screen.
3. **Keep the container alive with an idle entrypoint.** Setting the on-start script to `tail -f /dev/null` lets you attach via SSH, inspect environment variables and public IP routing, and launch `./runheadless.sh` interactively rather than fighting restart loops if a flag needs adjustment.

## Step 1: Build the Vast.ai Template (`Isaac Sim 6.0.1`)

Create a reusable template in Vast.ai so the image tag, license environment variables, port bindings, disk allocation, and host filters are locked down before renting an instance.

<figure class="fig"><img src="/images/isaac-sim-container/01-vastai-template-config.avif" alt="Vast.ai template configuration form for Isaac Sim 6.0.1 showing nvcr.io/nvidia/isaac-sim:6.0.1, Docker options, ports 49100 and 47998, ACCEPT_EULA and PRIVACY_CONSENT variables, SSH launch mode, and 100 GB disk size" width="1552" height="890" loading="lazy" /><figcaption>FIG 01 — Vast.ai template configuration for <code>nvcr.io/nvidia/isaac-sim:6.0.1</code>: binding <code>49100/tcp</code> and <code>47998/udp</code>, passing required EULA/privacy variables, setting <code>tail -f /dev/null</code> as the on-start script, and reserving 100 GB of container disk.</figcaption></figure>

### Exact Template Parameters

| Field | Value |
| :--- | :--- |
| **Template Name / Description** | `Isaac Sim 6.0.1` |
| **Image Path:Tag** | `nvcr.io/nvidia/isaac-sim:6.0.1` (Version Tag `6.0.1`) |
| **Docker Repository Auth** | Leave blank (anonymous pull — no NGC API key required) |
| **Docker Options** | `-e ACCEPT_EULA=Y -e PRIVACY_CONSENT=Y -p 49100:49100/tcp -p 47998:47998/udp` |
| **Ports** | `49100` (TCP), `47998` (UDP) |
| **Environment Variables** | `ACCEPT_EULA=Y`, `PRIVACY_CONSENT=Y` |
| **Launch Mode** | Interactive shell server, SSH (`Use direct SSH connection`) |
| **On-start Script** | `tail -f /dev/null` |
| **Extra Filters** | `cpu_arch=amd64 cuda_max_good>=12.4 compute_cap>=750` |
| **Disk Space** | `100 GB` (required for the 20 GB+ container image, extraction overhead, and shader cache) |
| **Visibility** | `Private` |

### Changes vs. the Default Vast.ai Template

If you clone Vast.ai's default template instead of starting from scratch, apply these targeted diffs:

- **Removed unused generic ports and portal variables:** Dropped default ports (`1111`, `6006`, `8080`, `8384`, `10100`, `10200`, and invalid `72299`) along with `OPEN_BUTTON_*`, `JUPYTER_DIR`, `DATA_DIRECTORY`, and `PORTAL_CONFIG`.
- **Raised `Disk Space` from `16 GB` to `100 GB`:** Prevents out-of-disk failures while pulling and unpacking the 20 GB+ image and compiling RTX shader caches.
- **Switched `Launch Mode` from `Jupyter` to `Interactive shell server, SSH`:** Gives direct terminal access for verifying drivers, public IP routing, and console logs.
- **Switched `On-start Script` from `entrypoint.sh` to `tail -f /dev/null`:** Keeps the container running cleanly so `./runheadless.sh` can be started and retried manually without container restart loops.
- **Removed `arm64` from `Extra Filters`:** Locked `cpu_arch=amd64` because Isaac Sim livestreaming is unsupported on `aarch64`.

### Verbatim Vast.ai CLI Command

If you prefer provisioning from the terminal with the Vast.ai CLI, substitute your selected `<OFFER_ID>` into the generated command below:

```bash
vastai create instance <OFFER_ID> --image nvcr.io/nvidia/isaac-sim:6.0.1 --env '-e ACCEPT_EULA=Y -e PRIVACY_CONSENT=Y -p 49100:49100/tcp -p 47998:47998/udp' --onstart-cmd 'tail -f /dev/null' --disk 100 --ssh --direct
```

The diagram below shows how the local workstation, Vast.ai host NAT boundary, and headless Docker container tie together across all three mapped channels.

<figure class="fig"><img src="/images/isaac-sim-container/fig01-vastai-webrtc-port-flow.svg" alt="Topology diagram mapping local SSH terminal and WebRTC Streaming Client 2.0.0 through Vast.ai NAT host ports to container ports 22/tcp, 49100/tcp, and 47998/udp inside nvcr.io/nvidia/isaac-sim:6.0.1" width="1200" height="480" loading="lazy" /><figcaption>FIG 02 — End-to-end streaming topology: three host-mapped ports bridge your local SSH terminal and Isaac Sim WebRTC Streaming Client 2.0.0 to the headless RTX 5090 container.</figcaption></figure>

## Step 2: Select an RTX 5090 Host & Check Version Alignment

With the template selected, filter Vast.ai offers for a GPU with **RT Core + NVENC** and at least **24 GB VRAM** (`RTX 5090`, `RTX 4090`, `RTX 3090`, `RTX A6000`, or `L40S`), **100 GB** disk space, **CUDA >= 12.4**, and open ports for direct SSH and WebRTC forwarding. Avoid **A100 / H100** (no RT Core / NVENC) and **L4** (non-RTX). Aim for **≥ 200 Mbps** download speed so the 20 GB+ image pulls quickly, and stick to **Isaac Sim `5.0+`** (`4.5.0` is prone to blank white screens over public networks).

On the search snapshot below, a verified `1x RTX 5090` (32 GB VRAM, `1458.0 GB/s`, `107.6 TFLOPS`, `199.4 DLPerf`) listed at **&#36;0.562/hr**, while my active run on an `EPYC 9755` host billed **&#36;0.688/hr**—roughly **half the cost** of comparable 96 GB `RTX PRO 6000` listings (`&#36;1.335/hr` in Japan and `&#36;1.457/hr` in Czechia).

<figure class="fig"><img src="/images/isaac-sim-container/02-vastai-select-rtx5090.avif" alt="Vast.ai GPU search screen with Isaac Sim 6.0.1 template active, comparing RTX PRO 6000 listings at $1.457/hr and $1.335/hr against a verified 1x RTX 5090 offer at $0.562/hr" width="1600" height="791" loading="lazy" /><figcaption>FIG 03 — Vast.ai host selection with the <code>Isaac Sim 6.0.1</code> template active: a verified <code>1x RTX 5090</code> (32 GB VRAM, 1458.0 GB/s memory bandwidth) starts at <code>$0.562/hr</code> plus bandwidth.</figcaption></figure>

### Cost Comparison & `6.0.1` vs. `6.1.0` Release Alignment

When I spun up this lab, my container image was pinned to **`nvcr.io/nvidia/isaac-sim:6.0.1`** (`Kit SDK 110.1.2`, which delivered NuRec and MobilityGen updates along with asset converter improvements). Meanwhile, the latest documentation tracks **`Isaac Sim 6.1.0`** (released in **September 2026**), which adds container extension hot-reload, Newton hydroelastic/SDF contacts, experimental System Identification, and a Gains Tuner for MJWarp.

**Isaac Sim WebRTC Streaming Client 2.0.0** (released in **June 2026**) connects cleanly to `6.0.1` containers, though Isaac Sim displays a harmless **`NEW VERSION DETECTED`** banner in the upper-right corner because `6.1.0` is available.

<figure class="fig"><img src="/images/isaac-sim-container/fig02-version-and-cost-comparison.svg" alt="Dual-panel chart comparing Vast.ai hourly GPU rates ($0.562/hr RTX 5090 search low, $0.688/hr active run, $1.335/hr JP and $1.457/hr CZ RTX PRO 6000) alongside version alignment between Isaac Sim 6.0.1 container, WebRTC Client 2.0.0, and Isaac Sim 6.1.0 docs" width="1200" height="420" loading="lazy" /><figcaption>FIG 04 — Vast.ai on-demand GPU hourly rate comparison and release alignment between the <code>6.0.1</code> container image, <code>WebRTC Streaming Client 2.0.0</code>, and <code>6.1.0</code> documentation.</figcaption></figure>

| Release / Component | Date / SDK | Notable Capabilities |
| :--- | :--- | :--- |
| **`isaac-sim:6.0.1`** | `Kit SDK 110.1.2` | NuRec & MobilityGen updates, updated asset converters, stable baseline for this run |
| **WebRTC Streaming Client `2.0.0`** | June 2026 | Cross-platform desktop client (Windows, Linux, macOS) compatible with `6.0.x` / `6.1.x` |
| **`Isaac Sim 6.1.0`** | September 2026 | Container extension hot-reload, Newton hydroelastic/SDF contacts, experimental System Identification, Gains Tuner for MJWarp |

## Step 3: Record Your Instance NAT Port Mappings

Once the instance boots, click the instance port badge in Vast.ai to read the exact host-side ports assigned to your container. In this run, Vast.ai assigned public IP `192.234.50.233` with ports in the range `2909–2962`:

- `192.234.50.233:2909` → **`22/tcp`** (SSH control)
- `192.234.50.233:2957` → **`47998/udp`** (WebRTC media stream)
- `192.234.50.233:2962` → **`49100/tcp`** (WebRTC signaling)

> **Important:** Vast.ai assigns a unique public IP and randomized external port range per instance. Always substitute **your own** assigned IP and mapped ports when connecting over SSH or configuring the WebRTC client.

<figure class="fig"><img src="/images/isaac-sim-container/03-vastai-port-mapping.avif" alt="Vast.ai IP port info modal displaying 192.234.50.233:2909 mapped to 22/tcp, :2957 mapped to 47998/udp, and :2962 mapped to 49100/tcp" width="1600" height="787" loading="lazy" /><figcaption>FIG 05 — Vast.ai <em>IP Port Info</em> dialog for the running RTX 5090 instance: note the external ports mapped to <code>22/tcp</code> (SSH), <code>47998/udp</code> (WebRTC media), and <code>49100/tcp</code> (WebRTC signaling).</figcaption></figure>

## Step 4: Launch Headless Isaac Sim with Remote WebRTC Flags

Attach to the container over direct SSH using your mapped SSH port, verify the GPU driver with `nvidia-smi` (driver ≥ 550 recommended), resolve the host's public IP address, and launch `./runheadless.sh` from `/isaac-sim` with explicit EULA variables and livestream endpoint parameters so Kit advertises the reachable NAT address during ICE negotiation:

```bash
nvidia-smi   # confirm driver >= 550
cd /isaac-sim
PUBLIC_IP=$(curl -s ifconfig.me)
ACCEPT_EULA=Y PRIVACY_CONSENT=Y ./runheadless.sh \
  --/app/livestream/publicEndpointAddress=$PUBLIC_IP \
  --/app/livestream/port=49100 \
  --allow-root
```

Because Vast.ai's SSH and default `tmux` login shells do not always inherit Docker `-e` environment variables, prefixing `ACCEPT_EULA=Y PRIVACY_CONSENT=Y` inline guarantees the launch does not abort waiting for license acceptance. If an older host running driver `535.255+` emits a driver-version warning, append `--/rtx/verifyDriverVersion/enabled=false`. On the first run, shader compilation takes roughly **3–5 minutes**—wait until the console prints `Isaac Sim Full Streaming App is loaded.` before connecting from your desktop client.

> **Environment variable tip for newer container setups:** Depending on your deployment wrapper or custom port layout, NVIDIA's container docs also expose `ISAACSIM_SIGNAL_PORT`, `ISAACSIM_STREAM_PORT`, and `WEB_VIEWER_PORT` for overriding default signaling, streaming, and browser-based viewer ports. When using Vast.ai's NAT forwarding with `./runheadless.sh`, make sure the container-internal port matches your `-p` mapping (`49100/tcp` and `47998/udp`).

### Security & Cost Hygiene

By default, Isaac Sim's headless WebRTC livestreaming endpoints **do not enforce built-in authentication or transport encryption**. Anyone who discovers the open IP and port pair can potentially view or interact with the running session.

- **Restrict exposure:** Place the endpoint behind a firewall allowlist, VPN, SSH tunnel, or TLS-terminating reverse proxy whenever running beyond a brief sandbox test.
- **Avoid sensitive assets on public hosts:** Do not store proprietary credentials, API keys, or confidential CAD/USD assets on rented community-cloud instances.
- **Destroy idle instances promptly:** GPU billing continues until the instance is destroyed (stopping only halts GPU usage while storage continues to bill). Use this teardown sequence every time: **`File → Exit`** inside the Isaac Sim stream → close the local WebRTC client → click **Destroy** on Vast.ai (not just **Stop**).

## Step 5: Install Isaac Sim WebRTC Streaming Client 2.0.0

Download the official **Isaac Sim WebRTC Streaming Client** (`2.0.0` at the time of writing) from NVIDIA's download documentation—packages are provided for **Linux**, **Windows**, and **macOS**.

<figure class="fig"><img src="/images/isaac-sim-container/04-webrtc-client-download.avif" alt="Official NVIDIA Isaac Sim documentation page showing Isaac Sim WebRTC Streaming Client 2.0.0 download options for Linux, Windows, and macOS" width="1600" height="805" loading="lazy" /><figcaption>FIG 06 — Official NVIDIA documentation for downloading <strong>Isaac Sim WebRTC Streaming Client 2.0.0</strong> across Linux, Windows, and macOS.</figcaption></figure>

Launch the client and point it at your instance's **public IP** and **mapped signaling port** (in this session, `192.234.50.233` with the mapped signaling port `2962` forwarding to `49100/tcp`, and `2957` forwarding to `47998/udp` for media).

## Step 6: Verify Real-Time Performance with the 1X Neo Humanoid

After the WebRTC handshake completes, the full Isaac Sim editor renders smoothly inside the streaming client window. To sanity-check asset loading, physics hierarchy inspection, and frame pacing on the RTX 5090, I loaded the **1X `Neo.usd`** humanoid asset inside `SimpleRoom` (`/SimpleRoom/Towel_Room01_floor_bottom_218`) and opened the **Robot Inspector** panel in tree view.

<figure class="fig"><img src="/images/isaac-sim-container/05-isaac-sim-webrtc-neo.avif" alt="Isaac Sim WebRTC Streaming Client running RTX - Real-Time 2.0 at 1280x720 and 59.99 FPS (16.67 ms) on NVIDIA GeForce RTX 5090 with 1X Neo.usd loaded in SimpleRoom and Robot Inspector open" width="1600" height="941" loading="lazy" /><figcaption>FIG 07 — Live viewport inside <strong>Isaac Sim WebRTC Streaming Client 2.0.0</strong>: <code>RTX - Real-Time 2.0</code> rendering <code>1X/Neo/Neo.usd</code> in <code>SimpleRoom</code> at a locked <code>59.99 FPS</code> with <code>Robot Inspector</code> open (note the harmless <code>NEW VERSION DETECTED</code> banner).</figcaption></figure>

### Observed Viewport & Memory Metrics

| Metric | Observed Value |
| :--- | :--- |
| **Renderer Mode** | `RTX - Real-Time 2.0` (`Perspective`, `PhysX`) |
| **Stream Resolution** | `1280×720` |
| **Frame Rate / Frame Time** | **`59.99 FPS`** (`16.67 ms`) |
| **GPU VRAM (RTX 5090)** | `1.3 GiB` used, `26.3 GiB` available |
| **Process Memory** | `6.8 GiB` used, `97.6 GiB` available |
| **Loaded Scene & Asset** | `/SimpleRoom/Towel_Room01_floor_bottom_218` with `1X/Neo/Neo.usd` (`Robot Inspector` Tree view) |

With only `1.3 GiB` of VRAM consumed for the base scene and humanoid articulation, the 32 GB RTX 5090 leaves ample headroom for larger factory stages, RTX camera/LiDAR sensors, parallel RL environments, or local inference sidecars.

## Field Troubleshooting Log (2026-12-21)

Before reaching the clean `6.0.1` run documented above, I tested an earlier instance **`66981751`** (Host **`584534`**: `1x RTX 5090` with `32,607 MiB` VRAM, Driver `595.91.07` / CUDA `13.2`, Xeon Gold 6530 with 16 vCPU, `32.2 GB` RAM, `100 GB` disk, public IP `113.207.71.11`, 125 open ports, `3077 Mbps` download) and hit four practical gotchas worth recording:

- **SSH timing during `Loading...`:** While Vast.ai is still installing `openssh-server` inside the container (logs showing e.g. `#7 Selecting previously unselected package libgdbm6t64:amd64`), SSH returns `Connection refused`. Wait until the instance status flips to **`Running`**. Once connected, the SSH session drops into `tmux` by default.
- **EULA environment variables not inherited:** Running `./runheadless.sh` directly inside the SSH/`tmux` shell failed with `Please accept the EULA above by setting the ACCEPT_EULA environment variable.` even though `-e ACCEPT_EULA=Y` was set in the template. Prefixing `ACCEPT_EULA=Y PRIVACY_CONSENT=Y` inline fixes it immediately.
- **Client version & download location:** The `5.1.0` container paired with **`Isaac Sim WebRTC Streaming Client 1.1.5`** (~168–215 MB lightweight player hosted on `5.1.0/installation/download.html`, not `manual_livestream_clients.html`). Upgrading the container to `6.0.1` pairs directly with **`2.0.0`**.
- **`5.1.0` + Driver `595.91.07` segfault (resolved via `6.0.1`):** Launching `5.1.0` on the RTX 5090 host with Driver `595.91.07` immediately triggered a **`Segmentation fault`** (backtrace including `libomni.hydra.rtx.plugin.so!+0x4459` and `librtx.scenedb.plugin.so`) because `5.1.0` officially validated **`580.x`** drivers. Switching the template tag to `nvcr.io/nvidia/isaac-sim:6.0.1` eliminated the crash and delivered the steady **`59.99 FPS`** live viewport shown above.

## Practical Checklist Before You Launch

- Confirm your rented GPU supports **NVENC** (avoid A100 for WebRTC streaming).
- Allocate at least **100 GB** disk space for container layers, shader caches, and USD asset pulls.
- Verify **both** `49100/tcp` (signaling) and `47998/udp` (media) are mapped in the Vast.ai template and recorded from the instance's *IP Port Info* modal.
- Pass `--/app/livestream/publicEndpointAddress=$PUBLIC_IP --/app/livestream/port=49100` to `./runheadless.sh`.
- Consider upgrading the template tag from `6.0.1` to `6.1.0` if you want container extension hot-reload, Newton hydroelastic/SDF contacts, or the MJWarp Gains Tuner.
- Destroy the Vast.ai instance immediately after finishing your session.

<p class="mfig-source-note"><strong>References &amp; Canonical Links:</strong> <a href="https://docs.isaacsim.omniverse.nvidia.com/6.1.0/installation/download.html" target="_blank" rel="noopener noreferrer">Download Isaac Sim 6.1.0</a> · <a href="https://docs.isaacsim.omniverse.nvidia.com/6.0.1/installation/download.html" target="_blank" rel="noopener noreferrer">Download Isaac Sim 6.0.1</a> · <a href="https://docs.isaacsim.omniverse.nvidia.com/6.1.0/installation/install_container.html" target="_blank" rel="noopener noreferrer">Container Installation (6.1.0)</a> · <a href="https://docs.isaacsim.omniverse.nvidia.com/6.0.1/installation/install_container.html" target="_blank" rel="noopener noreferrer">Container Installation (6.0.1)</a> · <a href="https://docs.isaacsim.omniverse.nvidia.com/6.1.0/installation/manual_livestream_clients.html" target="_blank" rel="noopener noreferrer">Livestream Clients (6.1.0)</a> · <a href="https://docs.isaacsim.omniverse.nvidia.com/6.1.0/installation/requirements.html" target="_blank" rel="noopener noreferrer">System Requirements (6.1.0)</a> · <a href="https://docs.isaacsim.omniverse.nvidia.com/6.0.1/overview/release_notes.html" target="_blank" rel="noopener noreferrer">Isaac Sim 6.0.1 Release Notes</a> · <a href="https://docs.isaacsim.omniverse.nvidia.com/6.1.0/overview/release_notes.html" target="_blank" rel="noopener noreferrer">Isaac Sim 6.1.0 Release Notes</a> · <a href="https://catalog.ngc.nvidia.com/orgs/nvidia/containers/isaac-sim" target="_blank" rel="noopener noreferrer">NVIDIA NGC Catalog — Isaac Sim Container</a> · <a href="https://github.com/isaac-sim/IsaacSim" target="_blank" rel="noopener noreferrer">Isaac Sim GitHub Repository</a> · <a href="https://docs.vast.ai/guides/get-started" target="_blank" rel="noopener noreferrer">Vast.ai Documentation</a>.</p>
