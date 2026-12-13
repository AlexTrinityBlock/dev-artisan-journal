---
title: "Wireshark 5.0.0 Deep Dive: Process-Aware Capturing, Theme Designer, HTTP/3 Overhaul, and Zstd Seekable Captures"
description: "An engineering breakdown of Wireshark 5.0.0 (released December 2, 2026): cross-platform process attribution in pcapng, centralized .jsonc theming, hierarchical profiles, built-in Lua debugging, 4 MiB seekable zstd captures, HTTP/3 reassembly, and Qt 6.12.1 breaking changes."
pubDate: 2026-12-05T01:18:23+01:00
category: "Networking"
tags: ["Wireshark", "Wireshark 5.0", "Networking", "Packet Analysis", "HTTP3", "Open Source"]
keywords: ["Wireshark 5.0.0", "Process-Aware Packet Capture", "pcapng Process Attribution", "HTTP/3 Reassembly", "Zstd Seekable Captures", "Wireshark Lua Debugger", "JSONC Theme Designer", "Network Engineering", "Security Operations", "Packet Analysis"]
featured: false
author: "Alex Trinity"
readTime: "12 min read"
cardImage: "./cover.webp"
cardImageAlt: "Wireshark 5.0.0 cover featuring the official Wireshark fin icon and capture-to-dissection pipeline"
---

# Wireshark 5.0.0 Deep Dive: Process-Aware Capturing, Theme Designer, HTTP/3 Overhaul, and Zstd Seekable Captures

On **December 2, 2026**, the Wireshark Foundation shipped **Wireshark 5.0.0**—the first stable release of the 5.0 branch following the `4.6.x` stable series and the `4.7.x` / `5.0.0rc1` / `5.0.0rc2` development cycle. Rather than a routine dissector rollup, Wireshark 5.0 rethinks how packet captures are attributed, styled, stored, and debugged: `dumpcap` and `tshark` can now record local process metadata natively across Windows, Linux, and macOS; scattered color settings are replaced by centralized `.jsonc` themes and an interactive Theme Designer; configuration profiles gain parent-child inheritance; capture files gain 4 MiB seekable **Zstandard (`zstd`)** frames; and the **HTTP/3** dissector finally gains full reassembly, decompression, Follow Stream, and Export Objects support.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://www.wireshark.org/news/20261202.html" target="_blank" rel="noopener noreferrer">Wireshark 5.0.0 Released</a> · <a href="https://www.wireshark.org/docs/relnotes/wireshark-5.0.0.html" target="_blank" rel="noopener noreferrer">Wireshark 5.0.0 Release Notes</a> · <a href="https://gitlab.com/wireshark/wireshark" target="_blank" rel="noopener noreferrer">Wireshark · GitLab</a></p>

<figure class="fig">
  <img src="/images/wireshark-5-0/fig01-main-window.avif" alt="Official Wireshark main window showing the packet list, protocol details tree, and packet bytes panes" width="1066" height="792" loading="lazy" />
  <figcaption>Figure 1 — Wireshark’s three-pane inspection layout (packet list, protocol tree, and packet bytes), which in 5.0 gains a default Delta time column, UTF-8 byte rendering, window-wide zoom, and process attribution fields. Source: <a href="https://www.wireshark.org/docs/wsug_html_chunked/ChUseMainWindowSection.html" target="_blank" rel="noopener noreferrer">Wireshark User’s Guide</a>.</figcaption>
</figure>

---

## 1. Architecture at a Glance: From OS Socket Tables to Dissection

Wireshark 5.0’s biggest structural additions sit at both ends of the packet pipeline. At capture time, `dumpcap` can now correlate NIC traffic with operating-system socket tables before writing `pcapng` blocks compressed with seekable `zstd` frames. At analysis time, the dissection engine feeds hierarchical profiles, a built-in Lua debugger, Shannon-entropy distribution statistics, and a `.jsonc` theme engine.

<figure class="fig">
  <img src="/images/wireshark-5-0/wireshark-5-0-pipeline.svg" alt="Monochrome architecture diagram of the Wireshark 5.0 capture-to-dissection pipeline from OS socket tables and NIC through dumpcap, pcapng with zstd, protocol dissection, and analysis UI" width="960" height="400" loading="lazy" />
  <figcaption>Figure 2 — Wireshark 5.0 end-to-end pipeline: OS socket lookup (<code>wsutil/process_lookup.h</code>) and NIC capture merge in <code>dumpcap --process-info</code>, persist into <code>pcapng</code> with 4 MiB seekable <code>zstd</code> frames, and flow into HTTP/3 reassembly, 35+ new dissectors, Lua debugging, and themed analysis views.</figcaption>
</figure>

---

## 2. Process-Aware Capturing & Forensics (`--process-info`)

For years, answering *"which process on this host actually sent that DNS query or TLS ClientHello?"* required running `ss`/`netstat`/`lsof` in parallel or relying on platform-specific hacks. Wireshark 5.0 brings native, cross-platform local process attribution to **Windows, Linux, and macOS** via a new `libwsutil` API (`wsutil/process_lookup.h`) that queries OS socket tables during capture.

### Capture Modes & `pcapng` Storage

Process attribution is controlled via `--process-info[=basic|full]` in `dumpcap` and `tshark`, or in the GUI under **Capture Options → Output** (backed by the `capture.process_info` preference, which records basic PIDs and process names by default in the GUI):

| Mode | Recorded Metadata | Typical Use Case |
| :--- | :--- | :--- |
| **`basic`** | Process ID (PID), process name, and process start time | Default GUI overhead-conscious attribution during live troubleshooting |
| **`full`** | Everything in `basic`, plus executable path, command line, parent PID (PPID), user ID/name, and executable UUID | Incident response, malware/EDR triage, and multi-tenant host forensics |

On disk, Wireshark stores this metadata using standard `pcapng` `epb_processid_threadid` packet options alongside Wireshark custom process information blocks (Private Enterprise Number `32622`, block entry type `3`) and Apple Darwin process information blocks—and preserves those blocks when captures are rewritten.

### Dissection, Built-in Profile & Privacy Sanitization

- **Protocol tree & columns:** Process metadata is exposed under **Process information** in the Frame tree as `frame.process.*` fields and populates the **User name** column. A new built-in **"Processes"** configuration profile adds `PID` and `Proc Name` columns out of the box.
- **Sanitizing before sharing:** Because command lines and usernames can leak credentials or internal host details, Wireshark 5.0 adds `editcap --discard-process-info` to strip all process metadata from a capture file before sending it to a vendor or public bug tracker.

---

## 3. Centralized `.jsonc` Themes & Built-in Theme Designer

Wireshark 5.0 retires its legacy patchwork of individual color preferences and moves the entire GUI—including graphs—to centralized **`.jsonc` theme files** configured under **Appearance → Theme** (supporting **Light**, **Dark**, and **System** modes plus **System**, **Standard**, and **High** contrast settings).

<figure class="fig">
  <img src="/images/wireshark-5-0/fig02-theme-designer.avif" alt="Wireshark 5.0 Theme Designer dialog showing bundled themes, color token editor, and live Welcome Page preview" width="1200" height="703" loading="lazy" />
  <figcaption>Figure 3 — Wireshark 5.0’s built-in Theme Designer (<code>View &gt; Internals &gt; Theme Designer…</code>), showing bundled themes, token customization, and live preview. Source: <a href="https://www.wireshark.org/docs/wsug_html_chunked/ChCustThemesSection.html" target="_blank" rel="noopener noreferrer">Wireshark User’s Guide</a>.</figcaption>
</figure>

Key theming and accessibility upgrades in 5.0:

- **10 bundled themes:** `Wireshark Default`, `High Contrast`, color-blind friendly palettes (`Protanopia & Deuteranopia` and `Tritanopia`), `Solarized`, `Catppuccin Frappé`, `Catppuccin Macchiato`, `Catppuccin Mocha`, `Tokyo Night`, and `Tokyo Night Storm`.
- **Interactive Theme Designer (`View > Internals > Theme Designer…`):** Lets you clone or create personal `.jsonc` themes, edit UI colors and graph palettes, inspect derived read-only colors, view a live JSONC diff against the base theme, preview changes on a mock Welcome Page and Packet List, and import/export validated `.jsonc` files.
- **One-time migration & accessibility:** Existing customized selection, marked, ignored, and Follow Stream colors in the `Default` profile are migrated once to a `Personal (Migrated)` theme. Expert information severity icons now differ by **shape** as well as color.
- **Coloring rules in JSONC:** Coloring rules are now stored in `coloring_rules.jsonc` (legacy `colorfilters` is converted only when no personal `coloring_rules.jsonc` exists). Disabled coloring rules can optionally appear dimmed and italicized in the Frame tree via `gui.coloring_rules_include_disabled` (`frame.coloring_rule.*`).

---

## 4. Hierarchical Configuration Profiles & Built-in Lua Debugger

### Nested Profiles with Parent Inheritance

Managing dozens of specialized profiles (e.g., `TLS Debug`, `VoIP`, `Kubernetes`) previously meant duplicating shared filter buttons, Decode As rules, and `hosts` files across every profile. Wireshark 5.0 introduces **hierarchical configuration profiles**: profiles can now be nested inside other profiles.

<figure class="fig">
  <img src="/images/wireshark-5-0/fig04-config-profiles.avif" alt="Wireshark Configuration Profiles dialog for managing and organizing profiles" width="970" height="664" loading="lazy" />
  <figcaption>Figure 4 — Wireshark’s Configuration Profiles manager, which in 5.0 supports nested profile hierarchies and parent rule inheritance. Source: <a href="https://www.wireshark.org/docs/wsug_html_chunked/ChCustConfigProfilesSection.html" target="_blank" rel="noopener noreferrer">Wireshark User’s Guide</a>.</figcaption>
</figure>

- **Selective inheritance:** Child profiles can inherit entries from parent profiles (and same-named global profiles) for coloring rules, tagging rules, Decode As entries, saved filters, filter macros, filter buttons, I/O Graphs, and Plots via an **Include parent** checkbox. Inherited rows display a lock icon and can be copied locally when an override is needed.
- **Name resolution cascading:** Name resolution files (`hosts`, `subnets`, `ethers`, `services`, etc.) are resolved from the active child profile upward to the `Default` profile (nearest match wins), controlled by **Include name resolution entries from parent profiles** (enabled by default).

### Built-in Lua Script Debugger

Custom dissector and tap authors no longer need `print()`-style debugging. Opened via **`Tools > Lua Debugger`**, the new built-in debugger provides **breakpoints**, **single-stepping**, **variable inspection**, **expression evaluation**, and **stack traces** directly inside the Wireshark process.

---

## 5. Interactive Explorer: Wireshark 5.0 CLI Builder & Theme/Profile Simulator

Use the interactive explorer below to assemble valid Wireshark 5.0 `dumpcap` / `tshark` / `editcap` commands (with `--process-info`, `--compress zstd`, `--json-compact`, and `-z distribution`) and preview how hierarchical profiles and `.jsonc` themes interact.

<div id="ws50-demo" data-lang="en"></div>
<script defer src="/js/wireshark-5-0-demo.js"></script>

---

## 6. Storage & Protocol Upgrades: Seekable `zstd`, HTTP/3 Overhaul & 35+ Dissectors

### 4 MiB Seekable Zstandard (`zstd`) Captures

Wireshark 5.0 adds **Zstandard (`zstd`)** compression to **Save Capture File As**, **Export Specified Packets**, and CLI tools (`--compress zstd`). Instead of compressing an entire capture as one monolithic stream, Wireshark writes **independent `zstd` frames of up to 4 MiB of uncompressed data each**. That framing allows fast random seeking when reopening or jumping inside multi-gigabyte captures. Compression aggressiveness is tuned via `capture.zstd_compression_level` (including negative fast-compression levels when built against Zstandard 1.4.0+).

### HTTP/3 Dissector Overhaul

Modern web and API captures increasingly ride over QUIC. Wireshark 5.0 brings the **HTTP/3** dissector to parity with HTTP/1.1 and HTTP/2:

- Full **stream reassembly** across QUIC frames.
- Payload **decompression** for `gzip`/`deflate`, `brotli`, and `zstd`.
- Automatic dispatch to media-type dissectors based on `Content-Type`.
- **Follow Stream**, **Export Objects**, and **request/response tracking**.

### New File Formats, `etwdump` Providers & 35+ New Protocols

- **New file formats:** Bachmann M-Module and Xiph.org Ogg Stream.
- **Selected new dissectors (from 35+ additions):** Ultra Ethernet Transport (**UET**), Media over QUIC Lite (**`moq-lite`**), RTP over QUIC (**`RoQ`**), **NATS**, MySQL X Protocol (**`MySQLX`**), Generic UDP Encapsulation (**`GUE`**), Linux Open vSwitch Netlink (**`OVS`**), Linux `mac80211_hwsim` Netlink, Apple Darwin Metadata, CoAP-EAP, DECT NR+, SMPTE ST2110-40, OPC UA PubSub UADP (with UANodeSet XML custom datatype decoding), NMEA 2000, Mikrotik RoMON, MCTP over SMBus/I2C, Perforce P4RPC, Qualcomm Diagnostic (`QCDIAG`), RDP `CONCTRL` & `RDPECAM`, Real-Time Tracking Protocol (`RTTrP`), UDX, and ZigBee ZCL Generic Tunnel.
- **Windows ETW (`etwdump`):** Adds capture providers for unencrypted LDAP, SMB client/server, WinInet/WinHTTP HTTPS, and raw Bluetooth HCI events.
- **Filter alias update:** `"ike"` is now the preferred display filter name over `"isakmp"` for IKEv1/IKEv2 (with `"isakmp"` kept as an alias).

---

## 7. Analysis Dialogs, Taps & Everyday Ergonomics

Wireshark 5.0 packs several high-utility statistics and quality-of-life improvements for daily triage:

<figure class="fig">
  <img src="/images/wireshark-5-0/fig03-distribution-stats.avif" alt="Wireshark 5.0 Distribution Statistics dialog showing frequency counts for ip.src and ip.ttl with bar chart and normalized Shannon entropy" width="608" height="412" loading="lazy" />
  <figcaption>Figure 5 — The new Distribution Statistics dialog (<code>Statistics &gt; Distribution</code> / <code>tshark -z distribution,&lt;fields&gt;</code>) counting multi-field frequencies with a live bar chart and normalized Shannon entropy readout. Source: <a href="https://www.wireshark.org/docs/wsug_html_chunked/ChStatDistribution.html" target="_blank" rel="noopener noreferrer">Wireshark User’s Guide</a>.</figcaption>
</figure>

- **Distribution Dialog (`Statistics > Distribution` / `tshark -z distribution,<fields>`):** Counts frequencies across up to four comma-separated fields with display-filter scoping, live capture updates, a bar chart, **normalized Shannon entropy**, and right-click **Copy as Filter** / **Show in I/O Graph** actions.
- **IMSI List & UDX Tables:** `Telephony > IMSI List` (`tshark -z imsi`) summarizes unique IMSIs in mobile captures with packet counts, first/last frame numbers, and protocols. `Statistics > Conversations` / `Endpoints` add UDX stream tables (`tshark -z conv,udx` / `endpoints,udx`).
- **I/O Graphs EWMA & Packet Tagging:** I/O Graphs add **Exponential Weighted Moving Average (EWMA)** alongside Simple Moving Average (SMA). Packets can now be tagged with **emojis, text, or URLs** using rules similar to coloring rules.
- **CLI & Export Polish:** `tshark --json-compact` strips whitespace from `-T json` / `-T jsonraw` output; `editcap --sctp-split` splits SCTP packets with bundled `DATA` chunks into individual packets annotated with original-frame comments; Packet Bytes renders multi-byte **UTF-8** characters cleanly; and Export Packet Dissections CSV defaults to UTF-8 (with optional BOM).
- **UI & Filter Ergonomics:** `View > Zoom In/Out` scales the entire window (including filter bars) for presentations; the **Welcome Screen** gains a side-by-side Open/Capture layout, persistent interface sparklines (showing dropped-packet lines and capture-interval breaks), and persistent hidden interfaces; the default profile adds a **`Delta`** column; display filters accept case-insensitive `and`/`or` operators and directional ("smart") double quotes; and initial **nDPI TCP fingerprint** support is included.

---

## 8. Breaking Changes, Removals & Platform Requirements

Before upgrading automated capture nodes, CI pipelines, or custom C/Lua dissectors to Wireshark 5.0.0, verify these breaking changes:

| Area | Change in Wireshark 5.0.0 | Migration / Action Required |
| :--- | :--- | :--- |
| **Qt Toolkit** | **Qt 5 dropped**; Windows & macOS installers ship with **Qt 6.12.1** (up from 6.9.3) | Update Linux/BSD build environments to Qt 6 |
| **Windows** | Minimum **Windows 10 21H2** (build 19044) or **Windows Server 2022**; bundled **Npcap 1.89**; WiX 7.0 MSIs no longer bundle VC++ Redistributable | Install Microsoft Visual C++ Redistributable separately when deploying MSI packages |
| **macOS & Linux** | macOS DMGs/apps signed with Apple Developer ID **G2**; Linux adds optional PackageKit-over-D-Bus distro update check | PackageKit check never contacts `wireshark.org` and skips self-compiled, Flatpak, Snap, and AppImage builds |
| **Remote Pipes** | `dumpcap` **`TCP@host:port`** capture source **removed** | Use `socat`, `ncat`, or `netcat` piped into FIFOs/named pipes (which also supports TLS) |
| **`sharkd`** | Unix domain sockets supported on Windows 10 1803+ / Server 2019+; TCP binding restricted to loopback (deprecated); Linux abstract sockets reject mismatched effective UIDs | Migrate `sharkd` integrations from TCP to Unix domain sockets |
| **Colors & Kerberos** | Individual color preferences **removed**; **Heimdal Kerberos** linking deprecated | Use `.jsonc` themes; build against MIT Kerberos |
| **Dissector / `tvb` / `extcap` APIs** | `tvb_new_subset` / `tvb_length_remaining` now take unsigned offsets/lengths (negative offsets and `-1` length removed); Darwin PIBs generalized to `WTAP_BLOCK_PROCESS_INFORMATION`; UN*X `extcap` searches `libexec` (`WIRESHARK_EXTCAP_DIR`) and supports `"Q"` graceful quit over `{control=N}` | Replace `-1` length calls with `tvb_new_subset_remaining`; update `extcap` paths/quit handlers |

---

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES &amp; REFERENCES</span> <a href="https://www.wireshark.org/news/20261202.html" target="_blank" rel="noopener noreferrer">Wireshark 5.0.0 Released</a> · <a href="https://www.wireshark.org/docs/relnotes/wireshark-5.0.0.html" target="_blank" rel="noopener noreferrer">Wireshark 5.0.0 Release Notes</a> · <a href="https://www.wireshark.org/download.html" target="_blank" rel="noopener noreferrer">Wireshark · Download</a> · <a href="https://gitlab.com/wireshark/wireshark" target="_blank" rel="noopener noreferrer">Wireshark · GitLab</a> · <a href="https://www.wireshark.org/docs/wsug_html_chunked/" target="_blank" rel="noopener noreferrer">Wireshark User’s Guide</a></p>
