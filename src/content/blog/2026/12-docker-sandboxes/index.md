---
title: "Docker Sandboxes (sbx v0.57.0) Deep Dive: MicroVM Isolation, Credential Proxies, Built-in Inference, and Real Trade-offs"
description: "An engineering deep dive into Docker Sandboxes (sbx v0.57.0): native microVM isolation vs. containers, platform hypervisors, host-side credential injection, experimental nerdbox GPU passthrough, cloud pricing, built-in inference rates, and verified documentation caveats."
pubDate: 2026-12-30T18:15:00+01:00
category: "AI Infrastructure"
tags: ["Docker", "Sandboxes", "MicroVM", "AI Agents", "Security", "Virtualization", "CLI"]
keywords: ["Docker Sandboxes", "sbx CLI v0.57.0", "microVM isolation", "AI coding agent sandbox", "Docker Hardened Images", "credential injection proxy", "sentinel token", "nerdbox GPU passthrough", "Hypervisor.framework", "Windows Hypervisor Platform", "KVM", "Docker AI Models", "sbx flex", "sbx+", "MCP Gateway", "Docker Sandboxes pricing"]
featured: false
author: "Alex.Hsiao"
readTime: "13 min read"
cardImage: "./cover.webp"
cardImageAlt: "Official Docker Sandboxes architectural artwork illustrating microVM isolation for autonomous AI coding agents with a private Docker Engine"
---

# Docker Sandboxes (sbx v0.57.0) Deep Dive: MicroVM Isolation, Credential Proxies, Built-in Inference, and Real Trade-offs

Handing an autonomous AI coding assistant direct access to your laptop is a bit like **giving a contractor the master keys to your entire house** just to repaint one bedroom. Even if they mean well, a single mistaken command can wipe a home folder, read a saved **API** (Application Programming Interface) key, or tamper with another running project. [**Docker Sandboxes**](https://www.docker.com/products/docker-sandboxes/) tackles that problem by giving each AI agent session its own **locked, rented studio apartment**—complete with its own plumbing, electricity, and locked front door—instead of sharing your living room. Delivered via the standalone **`sbx`** **CLI** (Command-Line Interface) tool (**no Docker Desktop required**) and a web console at [`sandboxes.docker.com`](https://sandboxes.docker.com/), it wraps coding agents like Claude Code, Codex, Copilot, Cursor, and OpenCode inside a dedicated **microVM** (a lightweight virtual machine running its own Linux kernel). As of **`2026-12-30`**, the latest stable release is **`v0.57.0`** (published `2026-12-16`), with nightly builds running through `2026-12-29`.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://www.docker.com/products/docker-sandboxes/" target="_blank" rel="noopener noreferrer">Docker Sandboxes Product Page</a> · <a href="https://docs.docker.com/sandboxes/" target="_blank" rel="noopener noreferrer">Docker Sandboxes Docs (canonical)</a> · <a href="https://github.com/docker/sbx-releases" target="_blank" rel="noopener noreferrer">docker/sbx-releases (GitHub)</a> · <a href="https://docs.docker.com/sandboxes/architecture/" target="_blank" rel="noopener noreferrer">Architecture</a> · <a href="https://docs.docker.com/sandboxes/security/isolation/" target="_blank" rel="noopener noreferrer">Security &amp; Isolation</a> · <a href="https://docs.docker.com/sandboxes/network-access/" target="_blank" rel="noopener noreferrer">Network Access</a> · <a href="https://docs.docker.com/subscription-billing/plans/docker-sandboxes/" target="_blank" rel="noopener noreferrer">Billing &amp; Plans</a> · <a href="https://www.usenix.org/conference/nsdi20/presentation/agache" target="_blank" rel="noopener noreferrer">Firecracker: Lightweight Virtualization for Serverless Applications</a></p>

<section class="mfig-lead">
  <div class="mfig-lead-head">
    <span class="card-tag">30-SECOND TL;DR // DOCKER SANDBOXES · sbx v0.57.0</span>
    <p class="mfig-lead-kicker">One dedicated microVM per AI coding agent session, paired with a private Docker Engine, host-side credential proxy, local-to-cloud movement, and optional prepaid open-weight model inference.</p>
    <h3 class="mfig-lead-title">Three design choices that set it apart from ordinary containers.</h3>
    <p class="mfig-lead-sub">Verified against official Docker docs, release notes, and pricing pages on 2026-12-30 (latest stable: v0.57.0 · 2026-12-16).</p>
  </div>
  <div class="mfig-lead-grid">
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 12h6"/><path d="M12 9v6"/></svg></div>
      <div class="mfig-tag">01 / MICROVM PER AGENT</div>
      <h4>Own kernel &amp; private Docker</h4>
      <p>Runs directly on Apple Hypervisor.framework, Windows Hypervisor Platform (WHP), or Linux KVM (Kernel-based Virtual Machine)—native hypervisors that keep VMs isolated. Agents get sudo (admin rights inside the VM) and a private Docker Engine without touching your host daemon (background service).</p>
      <div class="mfig-meta">NO DOCKER DESKTOP NEEDED</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg></div>
      <div class="mfig-tag">02 / SENTINEL PROXY</div>
      <h4>Real keys stay on the host</h4>
      <p>Agents only see fake placeholder tokens. A host-side forward proxy (outbound gatekeeper) checks network policy and swaps in real credentials after traffic leaves the microVM.</p>
      <div class="mfig-meta">DENY-ALL OUTBOUND TCP (LOCAL CLI)</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/></svg></div>
      <div class="mfig-tag">03 / LOCAL TO CLOUD</div>
      <h4>&#36;0.07/vCPU-hr + built-in models</h4>
      <p>Free locally; metered cloud compute from micro (1 vCPU, virtual CPU core) to xl (16 vCPU), plus opt-in prepaid inference for GLM-5.3, GLM-5.3 Flash, Kimi K3.1 Pro, and DeepSeek V4.1 Flash.</p>
      <div class="mfig-meta">sbx flex · sbx+ (&#36;20/mo)</div>
    </div>
  </div>
</section>

---

## 1. Why Containers Aren't Enough for Autonomous Agents

Standard Linux containers share the host computer's **operating system kernel** (the central traffic cop that talks to hardware and memory). That works wonderfully for trusted web apps you wrote yourself, because all you need is tidy separation between services. Give an autonomous AI agent a container that mounts your host **Docker socket** (control pipe to your host Docker), however, and it effectively gains keys to the whole building—it can spin up **privileged containers** (near-host access) and reach right back onto your machine.

<figure class="mfig"><img src="/images/docker-sandboxes/official-container-diagram.avif" alt="Official Docker diagram showing an AI agent running inside a standard Linux container that shares the host kernel with other app and database containers" width="1200" height="630" loading="lazy" /><figcaption>Official Docker comparison diagram: an agent in a standard container shares the host Linux kernel alongside neighboring app and database containers. Source: <a href="https://www.docker.com/blog/docker-sandboxes-vs-containers/" target="_blank" rel="noopener noreferrer">Docker Sandboxes vs. Containers</a>.</figcaption></figure>

Docker Sandboxes moves the security wall down to the **hypervisor** (the thin layer of software or firmware that keeps separate virtual machines apart at the hardware level). Each agent runs inside its own microVM with a private Linux kernel, isolated filesystem, isolated network stack, and private Docker Engine. Inside the VM, the agent runs as a non-root `agent` user with **`sudo`** (administrator privilege inside that guest VM) so it can install packages, build Docker images, and run tests freely—without endangering the host machine.

<figure class="mfig"><img src="/images/docker-sandboxes/official-microvm-diagram.avif" alt="Official Docker diagram showing an AI agent running inside a Docker Sandbox microVM with its own guest kernel, private Docker Engine, and native hypervisor boundary" width="1200" height="630" loading="lazy" /><figcaption>Official Docker Sandboxes microVM diagram: the agent holds <code>sudo</code> privileges and a private Docker Engine inside the guest VM, while the native hypervisor forms the true security boundary. Source: <a href="https://www.docker.com/blog/docker-sandboxes-vs-containers/" target="_blank" rel="noopener noreferrer">Docker Sandboxes vs. Containers</a>.</figcaption></figure>

| Approach | Isolation Boundary | Docker Access | Primary Use Case |
| --- | --- | --- | --- |
| **Docker Sandboxes (microVMs)** | Hardware-backed VM (native hypervisor, own kernel) | Private isolated Docker Engine per VM | Autonomous AI coding agents |
| **Container + socket mount** | Partial (Linux namespaces — OS-level fences sharing one kernel) | Shared host Docker daemon | Trusted internal tooling |
| **Docker-in-Docker (DinD)** | Partial (privileged container, shared kernel) | Nested daemon inside container | CI/CD (Continuous Integration / Continuous Delivery) build pipelines |
| **Direct host execution** | None | Host daemon and full filesystem | Manual human development |

Built-in sandboxes boot from **Debian 13 DHI** (Docker Hardened Images—minimal, security-hardened base images) preloaded with Git, GitHub CLI (`gh`), Docker Engine/CLI/Compose/Buildx, `curl`, `jq`, `ripgrep`, `make`, **SSH** (Secure Shell), and language runtimes such as Python, `pip`, and `uv`.

---

## 2. Under the Hood: `sbx` CLI, Platform Hypervisors & GPU (Graphics Processing Unit) Passthrough

Unlike older tutorials that show `docker sandbox ...` as a Docker Desktop plugin, the current product ships as the **standalone `sbx` binary**. You do **not** need Docker Desktop or a host Docker Engine to run it locally. Cloud sandboxes require **`sbx >= 0.45.0`** and communicate with `https://api.sandboxes-cloud.docker.com` (see the [REST API Reference](https://docs.docker.com/reference/api/sandboxes/latest/)).

<figure class="mfig"><img src="/images/docker-sandboxes/fig01-microvm-isolation-architecture.svg" alt="Monochrome editorial architecture diagram of Docker Sandboxes sbx v0.57.0 showing native host hypervisors (Apple Hypervisor.framework, WHP, KVM), guest microVM with private Docker Engine and Debian 13 DHI, host-side forward proxy, and the local stdio MCP server running outside the microVM" width="920" height="440" loading="lazy" /><figcaption>Architecture overview of <code>sbx</code> (v0.57.0): native host hypervisors isolate each agent's guest kernel and private Docker Engine, while the forward proxy and MCP (Model Context Protocol) gateway stay on the host. Crucially, local <code>stdio</code> (standard input/output) MCP servers run <strong>on the host outside the microVM</strong>.</figcaption></figure>

| OS | Minimum Version &amp; CPU | Native Hypervisor Backend | Install Command |
| --- | --- | --- | --- |
| **macOS** | macOS Sonoma 14+, **Apple Silicon** only | Apple `Hypervisor.framework` | `brew trust docker/tap && brew install docker/tap/sbx` |
| **Windows** | Windows 11, 64-bit Intel/AMD | **WHP** (Windows Hypervisor Platform) | `winget install -h Docker.sbx` *(or `DockerSandboxesMachine.msi`)* |
| **Linux** | Ubuntu 24.04+, `x86_64` or `arm64` *(Mint/Pop!_OS untested/unsupported)* | **KVM** (Kernel-based Virtual Machine, `/dev/kvm`) | `curl -fsSL https://get.docker.com \| sudo SBX=1 sh` |

If your corporate laptop sits behind a strict firewall, Docker lists nine domains required for local operation: `login.docker.com`, `hub.docker.com`, `api.docker.com`, `marlin-2.docker.com`, `marlin-api.docker.com`, `registry-1.docker.io`, `auth.docker.io`, `dhi.io`, and `sbx-diagnostics.s3.us-east-1.amazonaws.com`.

### Experimental NVIDIA GPU Passthrough (`nerdbox`)

On the virtual machine manager side, Docker's [GPU Passthrough docs](https://docs.docker.com/sandboxes-cli/configuration/gpu-passthrough/) point to **`nerdbox`** (`nerdbox-nvidia-bundle.erofs`), matching the open-source Apache-2.0 [`containerd/nerdbox`](https://github.com/containerd/nerdbox) project. Here is what each piece means in plain language:
- **VFIO** (Virtual Function I/O) lets a host computer hand an entire physical graphics card directly to one microVM instead of sharing it.
- **EROFS** (Enhanced Read-Only File System) is a compact, read-only Linux image format used to mount the matching NVIDIA driver bundle inside the guest VM.

Experimental GPU passthrough works on **`x86_64` Linux hosts only** (no Arm, no macOS, no Windows) and requires a dedicated, **unbound NVIDIA GPU** (not in use by the host) plus **BIOS** (firmware settings) **IOMMU** (*Input–Output Memory Management Unit*) enabled:

```bash
# Enable experimental GPU passthrough flags (x86_64 Linux + dedicated NVIDIA GPU only)
sbx settings set platform.allowExperimentalFeatures true
sbx settings set feature.sandbox-gpu true
```

You must also build `/usr/libexec/nerdbox-nvidia-bundle.erofs` from the `nerdbox-nvidia-modules-x86_64.zip` release archive matching the exact guest kernel—and **rebuild it after every `sbx` upgrade**.

---

## 3. Workspace Modes, Network Policy & Credential Injection

### Three Ways to Connect Your Code

1. **Mountless** (`sbx create --name scratch claude`): No host folder is attached; the agent works inside `/home/agent/workspace`. Files persist across stop/restart and disappear when you run `sbx rm`.
2. **Direct mount** (`sbx run claude` or an explicit directory): Your host folder is mounted read-write at the same absolute path using **Virtiofs** (fast shared VM folder driver) read caching. Hard links pointing outside the workspace can be followed (symlinks outside workspace scope cannot). Avoid slow **SMB/NFS** (network file sharing / network drives) or cloud-synced folders.
3. **Clone mode** (`--clone` with a Git repo path): Your host repo is mounted **read-only** at `/run/sandbox/source`. The agent works on a private writable clone inside the VM, and your host receives a `sandbox-<name>` Git remote to fetch commits back. **Important caveat:** a read-only mount still lets the agent *read* untracked or gitignored files such as `.env` or `.git/config`.

Starting in **`v0.57.0`**, local sandboxes also tightened **sensitive state mount blocking**: new mounts (including read-only mounts and parent folders like `~/.config`) that overlap `~/.config/sbx` or credential directories are rejected unless `mounts.allowSensitiveState` is explicitly turned on.

### The Concierge Desk: Sentinel-to-Secret Credential Injection

Think of Docker's **forward proxy** (a host-side gatekeeper that all outbound web traffic must pass through) like a **hotel concierge desk**. You never hand the courier your real room key; you give them a fake plastic passkey called a **sentinel token**. When the courier brings an approved package to the lobby, the concierge checks the destination list, swaps the fake passkey for the real credential, and sends the request onward.

<figure class="mfig"><img src="/images/docker-sandboxes/fig02-network-credential-flow.svg" alt="Editorial diagram illustrating the 6-step sentinel-to-secret credential injection flow through the host-side forward proxy alongside the default network policy asymmetry between local CLI (deny-all outbound TCP) and cloud web console (Open)" width="920" height="420" loading="lazy" /><figcaption>Left: the 6-step sentinel-to-secret flow ensures real API keys never enter the microVM. Right: a critical default asymmetry—local CLI sandboxes block all outbound TCP by default, whereas web console cloud sandboxes default to <code>Open</code>.</figcaption></figure>

Key networking and boundary defaults to remember:
- **Outbound traffic rules:** Under Docker's [Security Defaults](https://docs.docker.com/sandboxes/security/defaults/) and [Network Access](https://docs.docker.com/sandboxes/network-access/) policies, local CLI sandboxes deny all outbound **TCP** (Transmission Control Protocol—used for HTTP, HTTPS, and SSH) and **egress** (traffic leaving the VM) **by default** unless allowed by policy. Outbound **UDP** (*User Datagram Protocol*, e.g., streaming/DNS) is disabled by default (experimental opt-in), **ICMP** (*Internet Control Message Protocol*, used by `ping`) is blocked, and direct sandbox-to-sandbox networking is blocked.
- **Policy presets:** `Locked Down` (no allow rules), `Balanced` (common developer services), and `Open` (all outbound TCP). **Watch out:** cloud sandboxes launched from the web console default to **`Open`**.
- **SSH agent & clipboard:** SSH agent forwarding is enabled by default when a recognized host SSH socket exists (private keys remain on the host, though the sandbox can request signing). Writing to the host clipboard (`clipboard.textCopy`) is **off by default**.
- **MCP Gateway caveat:** **MCP** (Model Context Protocol—a standard way for AI tools to call external helpers) runs a gateway on the host. While remote MCP servers talk over the network, **local `stdio` (standard input/output) MCP servers run directly on the host machine, outside the microVM**—and if they launch containers, they use your host Docker daemon. As of `v0.57.0`, the gateway supports MCP protocol version `2026-07-28`.

---

## 4. Built-in Inference & Cloud Pricing (Verified `2026-12-30`)

Docker Sandboxes supports a **"remocal" (remote + local)** workflow ([Local & Cloud docs](https://docs.docker.com/sandboxes/local-and-cloud/), [Blog: Local vs. Cloud](https://www.docker.com/blog/docker-sandboxes-local-vs-cloud/)): run free on your own machine when coding interactively, or spin up metered cloud sandboxes via `sbx --cloud`. You can also opt into **Docker AI Models** (announced `2026-12-17`; see [Models & Inference](https://docs.docker.com/sandboxes/models/) and [Billing & Plans](https://docs.docker.com/subscription-billing/plans/docker-sandboxes/))—a prepaid gateway serving open-weight coding models directly to `Claude Code`, `Codex`, `Hermes`, and `OpenCode` without juggling separate provider billing accounts.

<figure class="mfig"><img src="/images/docker-sandboxes/official-inference-models.avif" alt="Official Docker Sandboxes visual displaying monochrome DeepSeek, Kimi, and Z.ai logos over a dark terminal log background" width="1180" height="576" loading="lazy" /><figcaption>Official Docker Sandboxes built-in inference visual highlighting supported open-weight model providers (DeepSeek, Kimi, and Z.ai). Source: <a href="https://www.docker.com/blog/docker-sandboxes-built-in-inference/" target="_blank" rel="noopener noreferrer">Docker Sandboxes Built-in Inference</a>.</figcaption></figure>

<figure class="mfig"><img src="/images/docker-sandboxes/official-inference-credits.avif" alt="Official Docker Sandboxes inference credits UI card showing GLM-5.3, GLM-5.3 Flash, Kimi K3.1 Pro, and DeepSeek V4.1 Flash usage bars against a $30 monthly allowance" width="1180" height="576" loading="lazy" /><figcaption>Official inference credits UI card showing the <code>sbx+</code> &#36;30 monthly allowance resetting every 31 days across GLM-5.3, GLM-5.3 Flash, Kimi K3.1 Pro, and DeepSeek V4.1 Flash. Source: <a href="https://www.docker.com/blog/docker-sandboxes-built-in-inference/" target="_blank" rel="noopener noreferrer">Docker Sandboxes Built-in Inference</a>.</figcaption></figure>

### Plans & Cloud Compute Tiers

| Plan | Monthly Fee | Included Cloud Sandbox | Monthly Inference Allowance | Promotional Compute Credit |
| --- | --- | --- | --- | --- |
| **Local only** | Free *(commercial use allowed)* | Uses your host machine | Bring your own key or prepaid credits | N/A |
| **`sbx flex`** | \$0/mo *(pay-as-you-go)* | None *(metered per second)* | None *(prepaid top-ups)* | \$50 one-time *(expires after 6 months)* |
| **`sbx+`** | **\$20/mo** *(limited-time)* | 1 always-on cloud sandbox | **\$30/mo** *(resets every 31 days; unused allowance expires)* | \$250 *(redeemable through end of Jan 2027, valid 6 months)* |

Prepaid inference top-ups stay valid for **365 days** with **no surprise overage charges**—inference simply pauses when your balance hits zero. Cloud compute is billed per second at **`$0.07/vCPU-hr`** (**vCPU** = virtual CPU core):

| Size (`--type`) | vCPUs | Memory | Hourly Price |
| --- | :---: | :---: | :---: |
| `micro` | 1 | 2 GB | **\$0.07** |
| `small` | 2 | 4 GB | **\$0.14** |
| `medium` | 4 | 8 GB | **\$0.28** |
| `large` | 8 | 16 GB | **\$0.56** |
| `xl` | 16 | 32 GB | **\$1.12** |

### Built-in Inference Rate Card (per 1M Tokens)

| Model | Input | Cached Input | Output |
| --- | :---: | :---: | :---: |
| **GLM-5.3** | \$1.40 | \$0.14 | \$4.40 |
| **GLM-5.3 Flash** | \$0.15 | \$0.03 | \$0.50 |
| **Kimi K3.1 Pro** | \$2.00 | \$0.20 | \$10.00 |
| **DeepSeek V4.1 Flash** | \$0.30 | \$0.007 | \$1.20 |

*(The product page also notes `GLM-5.4` as "coming soon.")*

<figure class="mfig"><img src="/images/docker-sandboxes/fig03-cloud-pricing-comparison.svg" alt="Static monochrome comparison chart showing Docker Sandboxes cloud compute hourly rates from micro ($0.07/hr) to xl ($1.12/hr) and built-in inference pricing per 1M tokens for GLM-5.3, GLM-5.3 Flash, Kimi K3.1 Pro, and DeepSeek V4.1 Flash" width="920" height="400" loading="lazy" /><figcaption>Official Docker Sandboxes rate comparison: linear cloud compute scaling at <code>$0.07/vCPU-hr</code> (top) and per-1M-token pricing for built-in inference models (bottom), verified <code>2026-12-30</code>.</figcaption></figure>

---

## 5. Benchmarks, Release Velocity & Firecracker Context

**Transparency note on benchmarks:** As of `2026-12-30`, Docker publishes **no official boot-time, latency, or memory-overhead benchmarks** on its product page, architecture docs, or blog posts. Documentation describes startup qualitatively as *"starts in seconds"*, notes that Virtiofs read caching speeds up `git status`, and mentions in the `v0.57.0` release notes that interactive cloud terminals reconnect *"usually within about 30 seconds"*.

If you are looking for foundational academic data on how lightweight microVMs behave in general, see Agache et al., [*Firecracker: Lightweight Virtualization for Serverless Applications*](https://www.usenix.org/conference/nsdi20/presentation/agache) (USENIX **NSDI** — *Networked Systems Design and Implementation* 2020; [PDF](https://files.usenix.org/s3fs-public/cdn/nsdi20-paper-agache.pdf)). However, **do not attribute Firecracker's published numbers to Docker Sandboxes**—Docker Sandboxes uses native platform hypervisors and `nerdbox` rather than Firecracker.

Recent release velocity in [`docker/sbx-releases`](https://github.com/docker/sbx-releases) (`602` stars as of `2026-12-30`; [CLI Release Notes](https://docs.docker.com/sandboxes-cli/release-notes/)) has been weekly (note that **GA** — *General Availability* — applies to the core `sbx` runtime, while flags like GPU passthrough remain experimental):
- **`v0.57.0` (`2026-12-16`):** Added `--type` presets, `--ttl none`, retired `SBX_NO_TELEMETRY`, tightened `~/.config/sbx` mount rejection, deprecated **Kit** (reusable sandbox configuration/packaging templates) formats v1/v2 in favor of v3, and updated MCP to `2026-07-28`.
- **`v0.56.0` (`2026-12-09`):** Deprecated `sbx kit add`, added a Windows/**WSL** (*Windows Subsystem for Linux*) boundary warning, introduced `secret.allowPlaintextHTTP`, and added `X-SBX-Sandbox-ID` / `Name` MCP headers.
- **`v0.55.2` (`2026-12-08`):** Patch release following `v0.55.x` credential header binding tightening. *(Note: secondary web searches mention `CVE-2026-136998` regarding third-party kit credential binding in `v0.55.0`; treat this as unverified until confirmed directly via GitHub Security Advisories or **CVE** — Common Vulnerabilities and Exposures — records on **NVD**, the National Vulnerability Database.)*

---

## 6. Verified Discrepancies & Real-World Caveats

Before adopting Docker Sandboxes across a team, keep these seven verified discrepancies and practical caveats in mind:

1. **Docs URL redirect:** Marketing links point to `docs.docker.com/ai/sandboxes/`, which redirects to the canonical root [`docs.docker.com/sandboxes/`](https://docs.docker.com/sandboxes/).
2. **Agent list mismatch (FAQ vs. CLI docs):** The product page [FAQ](https://docs.docker.com/sandboxes/faq/) claims support for **Gemini**, **Warp**, and **NanoClaw** alongside Cursor, Copilot, Claude Code, Codex, and Kiro. Meanwhile, [`docs.docker.com/sandboxes-cli/agents/`](https://docs.docker.com/sandboxes-cli/agents/) lists **Antigravity, Claude Code, Codex, Copilot, Cursor, Devin, Docker Agent, Droid, Kiro, OpenCode, and Shell**—omitting Gemini, Warp, and NanoClaw.
3. **Default network policy asymmetry:** Local CLI sandboxes default to **deny-all outbound TCP**, whereas **cloud sandboxes created in the web console default to `Open`**. Always audit cloud policies explicitly if running sensitive repos.
4. **Legacy `docker sandbox` vs. standalone `sbx`:** Older articles reference `docker sandbox ...` (the retired Docker Desktop plugin). Current workflows use standalone `sbx`; kit formats v1/v2 and `sbx kit add` are deprecated in `v0.56`–`v0.57`.
5. **`sbx move` copies disk only, not memory:** Running `sbx move <name> --to cloud` transfers the **filesystem only**. Active processes stop and must be restarted at the destination.
6. **Local `stdio` MCP servers bypass the microVM:** Unlike the agent and its private Docker Engine, local `stdio` MCP servers run directly on your host machine.
7. **Pricing & promotional copy mismatch:** The product page footnote emphasizes *"Bring your own key"*, while the adjacent section markets prepaid built-in inference (billing docs confirm both work). Similarly, the `2026-12-17` blog highlights the **\$250 `sbx+` compute credit**, whereas the product FAQ highlights the **\$50 `sbx flex` credit**. *(As a minor visual note, Docker's marketing `og:image` still uses generic `docker-og-default.png` rather than product-specific artwork.)*

---

## 7. Quick Start

Once installed via Homebrew (`macOS`), `winget` (`Windows`), or the install script (`Ubuntu 24.04+`)—see [CLI Install](https://docs.docker.com/sandboxes-cli/install/) and [How to Sandbox Claude Code](https://www.docker.com/blog/how-to-sandbox-claude-code/)—launch an isolated Claude Code session in seconds:

```bash
# Start a local microVM sandbox in your current project (no Docker Desktop needed)
sbx run claude

# Or create an isolated scratch workspace with no host folder mounted
sbx create --name scratch claude

# Move a sandbox filesystem to a cloud VM (stops running processes)
sbx move scratch --to cloud
```

---

## 8. Glossary of Key Terms & Acronyms

| Term / Acronym | Plain-Language Meaning |
| --- | --- |
| **API / CLI** | Application Programming Interface (remote service endpoint) / Command-Line Interface (terminal tool). |
| **DHI** | Docker Hardened Images — minimal, security-hardened Debian 13 base images used by built-in sandboxes. |
| **Egress / TCP** | Outbound network traffic leaving the VM / Transmission Control Protocol used by HTTP, HTTPS, and SSH. |
| **EROFS** | Enhanced Read-Only File System — compact Linux image format used to bundle NVIDIA drivers in `nerdbox`. |
| **Forward Proxy** | Host-side gatekeeper that checks outbound requests against network policy and injects real API keys. |
| **GA** | General Availability — production-ready release status (as opposed to preview or experimental flags). |
| **Hypervisor** | Low-level layer (`Hypervisor.framework`, WHP, KVM) separating virtual machines with hardware support. |
| **KVM / WHP** | Kernel-based Virtual Machine (Linux) / Windows Hypervisor Platform — native OS virtualization backends. |
| **MCP / `stdio`** | Model Context Protocol (tool-calling standard) / standard input-output streams used by local host servers. |
| **microVM** | Lightweight virtual machine with its own Linux kernel, smaller and faster to launch than a traditional VM. |
| **Sentinel Token** | Fake placeholder key shown to the agent inside the VM and swapped for the real key on the host proxy. |
| **`sudo`** | Command granting administrator privileges inside the guest microVM (still contained by the hypervisor). |
| **vCPU** | Virtual CPU core allocated to a cloud sandbox (`micro` = 1 vCPU up to `xl` = 16 vCPUs). |
| **VFIO** | Virtual Function I/O — Linux mechanism for passing a dedicated physical GPU directly into a microVM. |

<p class="mfig-source-note"><span class="mfig-source-label">ALL PRIMARY SOURCES</span> <a href="https://www.docker.com/products/docker-sandboxes/" target="_blank" rel="noopener noreferrer">Docker Sandboxes Product Page</a> · <a href="https://sandboxes.docker.com/" target="_blank" rel="noopener noreferrer">Docker Sandboxes Web Console</a> · <a href="https://docs.docker.com/sandboxes/" target="_blank" rel="noopener noreferrer">Docker Sandboxes Docs</a> · <a href="https://docs.docker.com/sandboxes/architecture/" target="_blank" rel="noopener noreferrer">Architecture</a> · <a href="https://docs.docker.com/sandboxes/security/isolation/" target="_blank" rel="noopener noreferrer">Security &amp; Isolation</a> · <a href="https://docs.docker.com/sandboxes/security/defaults/" target="_blank" rel="noopener noreferrer">Security Defaults</a> · <a href="https://docs.docker.com/sandboxes/models/" target="_blank" rel="noopener noreferrer">Models &amp; Inference</a> · <a href="https://docs.docker.com/sandboxes/network-access/" target="_blank" rel="noopener noreferrer">Network Access</a> · <a href="https://docs.docker.com/sandboxes/local-and-cloud/" target="_blank" rel="noopener noreferrer">Local &amp; Cloud</a> · <a href="https://docs.docker.com/sandboxes/faq/" target="_blank" rel="noopener noreferrer">FAQ</a> · <a href="https://docs.docker.com/sandboxes-cli/install/" target="_blank" rel="noopener noreferrer">CLI Install</a> · <a href="https://docs.docker.com/sandboxes-cli/agents/" target="_blank" rel="noopener noreferrer">CLI Supported Agents</a> · <a href="https://docs.docker.com/sandboxes-cli/release-notes/" target="_blank" rel="noopener noreferrer">CLI Release Notes</a> · <a href="https://docs.docker.com/sandboxes-cli/configuration/gpu-passthrough/" target="_blank" rel="noopener noreferrer">GPU Passthrough</a> · <a href="https://docs.docker.com/subscription-billing/plans/docker-sandboxes/" target="_blank" rel="noopener noreferrer">Billing &amp; Plans</a> · <a href="https://docs.docker.com/reference/api/sandboxes/latest/" target="_blank" rel="noopener noreferrer">REST API Reference</a> · <a href="https://github.com/docker/sbx-releases" target="_blank" rel="noopener noreferrer">docker/sbx-releases (GitHub)</a> · <a href="https://github.com/containerd/nerdbox" target="_blank" rel="noopener noreferrer">containerd/nerdbox (GitHub)</a> · <a href="https://www.docker.com/blog/docker-sandboxes-built-in-inference/" target="_blank" rel="noopener noreferrer">Blog: Built-in Inference</a> · <a href="https://www.docker.com/blog/docker-sandboxes-local-vs-cloud/" target="_blank" rel="noopener noreferrer">Blog: Local vs. Cloud</a> · <a href="https://www.docker.com/blog/docker-sandboxes-vs-containers/" target="_blank" rel="noopener noreferrer">Blog: Sandboxes vs. Containers</a> · <a href="https://www.docker.com/blog/how-to-sandbox-claude-code/" target="_blank" rel="noopener noreferrer">Blog: How to Sandbox Claude Code</a> · <a href="https://www.usenix.org/conference/nsdi20/presentation/agache" target="_blank" rel="noopener noreferrer">Firecracker: Lightweight Virtualization for Serverless Applications</a> (<a href="https://files.usenix.org/s3fs-public/cdn/nsdi20-paper-agache.pdf" target="_blank" rel="noopener noreferrer">PDF</a>)</p>
