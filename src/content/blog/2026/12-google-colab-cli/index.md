---
title: "Google Colab CLI: Running Background GPU & TPU Media Jobs from Your Terminal"
description: "A practical deep dive into googlecolab/google-colab-cli (v0.8.1): architecture, authentication, the bundled colab-operator Agent Skill, breaking changes, and three patterns for running background image and audio generation on remote Colab GPUs."
pubDate: 2026-12-26T14:20:00+01:00
category: "AI Agents"
tags: ["Google Colab", "CLI", "GPU", "Background Jobs", "Image Generation", "Audio Generation", "Agent Skills"]
featured: false
author: "Alex.Hsiao"
readTime: "10 min read"
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover for Google Colab CLI showing the official Google Colab logo and terminal workflow diagram for remote GPU background jobs"
---

# Google Colab CLI: Running Background GPU & TPU Media Jobs from Your Terminal

For years, using **Google Colab** meant keeping a browser tab open, babysitting notebook cells, and manually downloading artifacts before the runtime disconnected. **Google Colab CLI** (`googlecolab/google-colab-cli`, version `0.8.1`, Apache-2.0) removes the browser requirement entirely. Built as a Python **CLI** (Command-Line Interface), it lets developers, automation scripts, and AI coding agents provision remote **GPU** (Graphics Processing Unit) and **TPU** (Tensor Processing Unit) virtual machines (**VMs**), execute Python code against persistent Jupyter kernels, transfer files, and detach long-running background jobs—such as **image generation** (**SDXL** [Stable Diffusion XL] / **Flux** open-weight image models / **Diffusers**, Hugging Face's diffusion pipeline library) and **audio generation or transcription** (**MusicGen** text-to-music / **TTS** [Text-to-Speech] / **Whisper** speech-to-text)—directly from a terminal.

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://github.com/googlecolab/google-colab-cli" target="_blank" rel="noopener noreferrer">googlecolab/google-colab-cli (GitHub)</a> · <a href="https://github.com/googlecolab/google-colab-cli/blob/main/skills/colab-operator/SKILL.md" target="_blank" rel="noopener noreferrer">Bundled Agent Skill: skills/colab-operator/SKILL.md</a> · <a href="https://pypi.org/project/google-colab-cli/" target="_blank" rel="noopener noreferrer">google-colab-cli on PyPI</a> · <a href="https://research.google.com/colaboratory/faq.html" target="_blank" rel="noopener noreferrer">Google Colab FAQ</a> · <a href="https://colab.research.google.com/signup" target="_blank" rel="noopener noreferrer">Google Colab Pricing &amp; Signup</a></p>

<figure class="mfig-frame" style="text-align:center;">
<img src="/images/google-colab-cli/colab-official-icon.avif" alt="Official Google Colab 256px icon" width="256" height="256" loading="eager" style="width:112px;height:112px;margin:0 auto;" />
<figcaption>Official Google Colab brand emblem. Source: <a href="https://colab.research.google.com/img/colab_favicon_256px.png" target="_blank" rel="noopener noreferrer">colab.research.google.com</a>.</figcaption>
</figure>

## 1. What Is Google Colab CLI (and the Bundled `colab-operator` Skill)?

Maintained by the Google Colab team, `google-colab-cli` requires **Python 3.12+** and officially targets **Linux and macOS** (Windows is not officially supported in the README yet, though recent commits in `docs/06_ssh_access.md` indicate Windows **SSH** [Secure Shell] work is in progress). As of December 2026, the repository sits at **5,163 stars**, **589 forks**, and latest **PyPI** (Python Package Index) release **`0.8.1`**.

Crucially for AI-agent workflows, the repository ships a bundled **Agent Skill** (`colab-operator`)—a structured instruction file that teaches AI coding agents how to use a tool safely—whose exact canonical file is [`skills/colab-operator/SKILL.md`](https://github.com/googlecolab/google-colab-cli/blob/main/skills/colab-operator/SKILL.md). Agents can also inspect it offline at any time via `colab skill` or `colab readme`, or install it alongside the companion **MCP** (Model Context Protocol) server ([`googlecolab/colab-mcp`](https://github.com/googlecolab/colab-mcp)) inside **Google Antigravity** (`https://antigravity.google`):

```bash
# Recommended: install via uv
uv tool install google-colab-cli

# Standard pip installation
pip install google-colab-cli

# Install as a Google Antigravity plugin (bundles colab-operator skill + Colab MCP Server)
agy plugin install https://github.com/googlecolab/google-colab-cli
```

| Core Component | Role in `google-colab-cli` |
| --- | --- |
| `colab` entry point (`typer` + `click` + `rich`) | Command parser, formatted terminal output, and scriptable `stderr`/`stdout` separation |
| `jupyter-kernel-client==0.9.0` + `websocket-client` | Connects over WebSocket to a live remote Jupyter kernel for persistent state |
| `google-auth`, `google-auth-oauthlib`, `keyring` | Handles **OAuth2** (Open Authorization 2.0) and **ADC** (Application Default Credentials) with **OS native keyring** (encrypted credential store such as macOS Keychain or Linux Secret Service) token storage |
| `filelock` + `pydantic` | Protects local session state (`~/.config/colab-cli/sessions.json`) with file mode `0600` |
| `skills/colab-operator/SKILL.md` | Machine-readable Agent Skill guiding LLMs on safe session provisioning, execution, and cleanup |

## 2. Runtime Architecture & How It Connects

Every `colab` session corresponds to a **live Jupyter kernel running on a rented Colab VM**, with `/content` as the default working directory. Traffic flows through Colab's **TFE** (Tunnel Frontend) proxy layer (`colab.research.google.com/tun/m/...`)—or optionally the Colab Public API (`colaboratory.googleapis.com/v1beta/runtimes`) when you pass `--public-api` or set `COLAB_CLI_PUBLIC_API=1`.

<figure class="mfig-frame">
<img src="/images/google-colab-cli/fig01-cli-runtime-architecture.en.svg" alt="Vertical architecture diagram showing the local terminal and AI agent calling google-colab-cli with OAuth2/ADC authentication, connecting through Google Colab's Tunnel Frontend and optional Public API to a remote GPU/TPU VM containing a persistent Jupyter kernel, SSH-over-WebSocket endpoint, Jupyter Contents API for file transfers, and ephemeral /content storage" width="600" height="760" loading="lazy" />
<figcaption>Figure 1: End-to-end architecture of <code>google-colab-cli</code>. Each local command attaches to the remote VM over WebSocket or HTTPS, while the persistent Jupyter kernel keeps loaded models in VRAM between calls.</figcaption>
</figure>

Three architectural choices define day-to-day usage:

1. **Persistent kernel state across calls.** Each `colab exec` or **REPL** (Read-Eval-Print Loop, `colab repl`) call reattaches to the cached kernel ID over WebSocket and closes only the WebSocket on exit. Imports, variables, and multi-gigabyte models loaded into **VRAM** (Video Random Access Memory) stay alive between invocations.
2. **Fire-and-forget design (no local keep-alive daemon).** The CLI keeps no resident background daemon on your laptop. VM liveness is tracked by Colab's backend based on kernel and tunnel activity.
3. **File transfers via Jupyter Contents API (not SFTP by default).** `colab ls`, `colab upload`, `colab download`, `colab rm`, and `colab edit` talk to the remote `/api/contents/...` REST endpoint rather than **SFTP** (SSH File Transfer Protocol). Uploads handle text or base64 binary data; downloads use a `(connect, read)` timeout of `(30, 300)` seconds.

## 3. Authentication: OAuth2 vs. ADC (Headless & Agents)

Global flags **must appear before the subcommand**. Two authentication strategies are supported via `--auth {oauth2,adc}`:

- **`oauth2` (default):** Launches a remote copy-paste **OAuth2** (Open Authorization 2.0) browser consent flow (`token_usage=remote`, working even inside headless SSH sessions). Tokens are persisted in your **OS native keyring** via Python's `keyring` package.
- **`adc` (Application Default Credentials):** Ideal for **CI/CD** (Continuous Integration / Continuous Delivery), servers, and unattended AI agents. ADC (Google Cloud's standard credential lookup mechanism) requires all four scopes:

```bash
# Authenticate once for headless / AI-agent workflows
gcloud auth application-default login \
  --scopes=openid,https://www.googleapis.com/auth/cloud-platform,https://www.googleapis.com/auth/userinfo.email,https://www.googleapis.com/auth/colaboratory

# Place global flags BEFORE the subcommand
colab --auth=adc --config /tmp/agent-sessions.json new -s job-01 --gpu L4
```

Passing a dedicated `--config PATH` isolates session metadata JSON files so parallel agents never clobber one another's default `~/.config/colab-cli/sessions.json`. Note that the hidden `colab auth` subcommand does **not** authenticate the CLI itself—it injects *VM-side* Google Cloud credentials into the remote kernel (for example, to read BigQuery or Cloud Storage).

## 4. Notable Breaking Changes (If You Read Older Tutorials)

Because `google-colab-cli` evolved rapidly between `v0.6.0` and `v0.8.1`, several guides written earlier in 2026 contain outdated advice. Keep these four changes in mind:

| Change | Previous Behavior | Current Behavior (`v0.8.1`) |
| --- | --- | --- |
| **`colab console` removed** | Opened a raw interactive VM shell | Removed as a breaking change. Use **`colab ssh`** (interactive shell or `-- CMD`) or `!`-prefixed `colab exec`. |
| **Idle `--timeout` semantics** (2026-10-24) | Ambiguous wall-clock wording | `--timeout` (default `30s`) measures **silence** (seconds without output), **not** total runtime. Use `--timeout 0` for silent steps like downloading large model weights. |
| **Keep-alive daemon removed** (2026-09-25) | Local background daemon pinged the VM | Removed completely; the CLI is fire-and-forget and relies on Colab's backend activity tracking. |
| **OS native keyring storage** (2026-10-21) | Plaintext `token.json` on disk | OAuth tokens moved to the OS keyring via `keyring`; session/history/log files use mode `0600` with secret masking. |

Additionally, SSH access via `colab ssh` rejects legacy `ssh-rsa` keys—use `id_ed25519` or `id_ecdsa`. And `colab new` validates `--gpu` (`T4`, `L4`, `G4`, `A100`, `H100`) and `--tpu` (`v5e1`, `v6e1`) locally before requesting an allocation, rejecting typos with `BadParameter`.

## 5. Complete Verified CLI Command Reference

| Category | Command & Key Flags | Purpose |
| --- | --- | --- |
| **Sessions** | `colab new [-s NAME] [--gpu GPU] [--tpu TPU] [--high-mem]` | Provision a CPU, GPU, or TPU VM (`--high-mem` applies to `NONE`, `T4`, `A100` on Pro/Pro+). |
| | `colab sessions` / `colab status [-s NAME]` | List active server assignments (auto-pruning stale entries; orphans marked `[?]`) or inspect hardware & IDLE/BUSY state. |
| | `colab restart-kernel [-s NAME]` | Reset the Jupyter kernel without terminating the VM. |
| | `colab stop [-s NAME]` / `--all` | Terminate VM(s) to stop **CU** (Compute Unit) burn. Accepts raw endpoint IDs for `[?]` orphans. |
| | `colab url [-s NAME] [--open]` | Attach the Colab web UI to an existing CLI session. |
| **Execution** | `colab run [--gpu GPU] [--tpu TPU] [--high-mem] [--keep] [--timeout SEC] [--env K=V] SCRIPT [ARGS...]` | Ephemeral one-shot runner (`new` → `exec` → `stop`). Supports `#!/usr/bin/env -S colab run --gpu T4` shebangs. |
| | `colab exec [-s NAME] [-f FILE] [--output-image PATH] [--timeout SEC] [--env K=V]` | Run Python from stdin, `.py`, or `.ipynb` (writes `*_output.ipynb`). Captures rendered plots via `--output-image`. |
| | `colab repl [-s NAME] [--output-image PATH]` | Interactive Python shell against the remote kernel; exits cleanly on piped EOF. |
| | `colab ssh [-s NAME] [--proxy-mode] [-i KEY] [--rm] [-- CMD ...]` | SSH-over-WebSocket shell (`/colab/ssh`), one-shot remote command, or OpenSSH `ProxyCommand` bridge for VS Code / JetBrains. |
| **Files** | `colab ls` / `upload` / `download` / `rm` / `edit` | Manage files inside `/content` over the Jupyter Contents API (`edit` tracks changes via SHA-256). |
| **Automation** | `colab install [-s NAME] pkg...` / `-r req.txt` | Install packages preferring `uv pip install --system`, falling back to `pip`. |
| | `colab drivemount [-s NAME] [PATH]` | Mount Google Drive (default `/content/drive`; interactive **TTY** [terminal] required). |
| | `colab usage` / `colab log` / `colab skill` | Check CU balance and burn rate (`GET /tun/m/ccu-info`), export history (`.ipynb`, `.md`, `.txt`, `.jsonl`), or print bundled `SKILL.md`. |

A classic verification step from the official demo walkthroughs (`docs/demos.md`) is capturing visual output directly from a remote kernel using `--output-image`:

<figure class="mfig-frame" style="text-align:center;">
<img src="/images/google-colab-cli/colab-output-image-plot.avif" alt="Official Google Colab CLI demo plot generated on a remote runtime and saved locally via colab exec --output-image" width="568" height="435" loading="lazy" style="max-width:568px;width:100%;height:auto;margin:0 auto;" />
<figcaption>Figure 2: Official output artifact from <code>colab exec --output-image</code> in <code>googlecolab/google-colab-cli</code>. Source: <a href="https://github.com/googlecolab/google-colab-cli/blob/main/docs/demos.md" target="_blank" rel="noopener noreferrer">docs/demos.md</a>.</figcaption>
</figure>

## 6. Three Patterns for Background Image & Audio Generation

Media-generation workloads—batch **image generation** with Diffusers, SDXL, or Flux, and **audio generation or transcription** with MusicGen, TTS, or Whisper—spend most of their time downloading multi-gigabyte weights and saturating GPU VRAM. Choose one of these three verified CLI patterns depending on whether you want zero-leak cleanup, detached background execution, or rapid iteration.

<figure class="mfig-frame">
<img src="/images/google-colab-cli/fig02-background-media-workflows.en.svg" alt="Comparison diagram of three Google Colab CLI workflows for image and audio generation: Pattern A synchronous ephemeral colab run with --timeout 0, Pattern B detached background job using colab ssh with nohup, progress polling, download, and stop, and Pattern C persistent Jupyter kernel keeping models loaded in VRAM across colab exec calls" width="600" height="820" loading="lazy" />
<figcaption>Figure 3: Three operational patterns for running SDXL, Flux, MusicGen, TTS, or Whisper on remote Colab GPUs without leaving a browser open.</figcaption>
</figure>

### Pattern A: Ephemeral One-Shot Batch Runner (`colab run`)

Best for self-contained batch renders where automatic VM teardown prevents accidental CU leaks:

```bash
# Run a Diffusers/SDXL/Whisper batch script and automatically stop the VM on exit.
# --timeout 0 prevents the idle timeout from killing silent weight downloads.
colab run --gpu L4 --timeout 0 --env HF_TOKEN="$HF_TOKEN" \
  generate_images.py --prompts prompts.txt --out /content/outputs
```

Because `colab run` stops the VM immediately when the script exits, either upload outputs directly to Cloud Storage/S3/Drive before returning, or pass `--keep` so you can retrieve them with `colab download` and then manually run `colab stop`.

### Pattern B: Detached Background Job (`colab ssh` + `nohup` + Poll)

Best when you want to **close your terminal or free your local CLI** while a multi-minute image or audio batch renders on the remote GPU. Here **`nohup`** (*no hang up*, a POSIX utility that ignores hangup signals) detaches the process from your SSH connection:

```bash
# 1. Provision a named L4 GPU session (or A100 for heavier Flux/MusicGen batches)
colab new -s media-gen --gpu L4

# 2. Install media libraries quickly with uv under the hood
colab install -s media-gen diffusers transformers accelerate safetensors soundfile

# 3. Upload your generation script and prompts/inputs
colab upload -s media-gen ./batch_gen.py /content/batch_gen.py

# 4. Launch detached in the background; CLI returns immediately
colab ssh -s media-gen -- "nohup python3 -u /content/batch_gen.py > /content/gen.log 2>&1 & echo \$! > /content/gen.pid"

# 5. Later, poll logs and GPU utilization from any terminal
colab ssh -s media-gen -- "tail -n 20 /content/gen.log; nvidia-smi --query-gpu=utilization.gpu,memory.used --format=csv,noheader"

# 6. Download finished PNG/WAV/FLAC archive and stop the billable VM
colab download -s media-gen /content/outputs.zip ./outputs.zip
colab stop -s media-gen
```

If `colab ssh` hits a plan-level concurrency limit (HTTP `429` reporting `N of N` SSH sessions in use) or is unavailable, you can fall back to `colab exec -s media-gen` with a `%%bash` cell launching `nohup ... > /content/gen.log 2>&1 &`—while keeping untrusted user input out of shell strings.

### Pattern C: Persistent-Kernel Model-in-VRAM Iteration

Best for interactive creative iteration—tuning **CFG** (Classifier-Free Guidance) scales, prompts, or TTS speaker voices—without paying the 20–60 second cold-load penalty on every run:

```bash
# Call 1: Load SDXL or MusicGen into VRAM once (--timeout 0 for weight download)
colab exec -s media-gen --timeout 0 <<'EOF'
import torch
from diffusers import AutoPipelineForText2Image
pipe = AutoPipelineForText2Image.from_pretrained(
    "stabilityai/sdxl-turbo", torch_dtype=torch.float16, variant="fp16"
).to("cuda")
print("Model ready on GPU")
EOF

# Call 2+: Reuses `pipe` already in VRAM; writes quick preview locally
colab exec -s media-gen --output-image ./preview.png <<'EOF'
img = pipe("monochrome editorial blueprint of a server rack", num_inference_steps=4, guidance_scale=0.0).images[0]
display(img)
EOF
```

For full-resolution PNGs or uncompressed WAV/FLAC audio, save to `/content/` and pull them down with `colab download`.

## 7. Pricing, Quotas, & Practical Constraints (No Official CLI Benchmarks)

**Transparency note:** The `googlecolab/google-colab-cli` repository does **not** publish official CLI speed, latency, or GPU burn-rate benchmarks comparing CLI execution against the browser UI. Actual CU burn rates fluctuate dynamically with accelerator availability and demand; inspect your live rate at any time with `colab usage`.

| Tier | Price | Compute Units (CU) | Background Execution & Session Limits |
| --- | --- | --- | --- |
| **Free** | \$0/mo | Dynamic (unmetered, quota-limited) | Activity required; idle timeout ~90 min; max lifetime ~12 hrs. Baseline T4 GPU when available. |
| **Pay As You Go** | \$9.99 / 100 CU or \$49.99 / 500 CU | Expire after 90 days | Faster GPUs (L4, A100) by availability; no 24-hr browser-closed background guarantee. |
| **Colab Pro** | \$9.99/mo | 100 CU/mo (expire after 90 days) | High-RAM (`--high-mem`), L4/A100 access. ~12 hr max lifetime, ~90 min idle disconnect. |
| **Colab Pro+** | \$49.99/mo | 600 CU/mo (expire after 90 days) | Priority GPU access + **up to 24 hrs continuous background execution** (active code only). |
| **Colab Enterprise** | **GCP** (Google Cloud Platform) pay-per-use | Metered via Vertex AI / GCP | Managed idle shutdown, **IAM** (Identity and Access Management), and enterprise compliance controls. |

Keep four practical caveats front and center when running media jobs:

1. **Ephemeral `/content` filesystem:** Stopping or losing a VM wipes `/content`. Always `colab download` artifacts or sync them to Google Drive / **Google Cloud Storage (GCS)** **before** calling `colab stop`.
2. **Idle reclamation still kills finished `nohup` VMs:** Even on Colab Pro+, continuous background execution applies only to *active* workloads. Once a detached script exits and the VM sits idle, Colab will reclaim it and delete unsaved files.
3. **Secrets handling:** Pass credentials like `HF_TOKEN` using `--env HF_TOKEN="$HF_TOKEN"` on `colab exec` or `colab run`; never hardcode tokens into scripts, notebooks, or shell logs.
4. **Allocation errors (`400` / `412`):** Requesting an accelerator beyond your tier entitlement or quota (`TooManyAssignmentsError`) fails immediately. Fall back to `--gpu T4` or CPU, and run `colab sessions` followed by `colab stop` to clear any `[?]` orphaned VMs.

<p class="mfig-source-note"><strong>Verified Canonical Sources:</strong> <a href="https://github.com/googlecolab/google-colab-cli" target="_blank" rel="noopener noreferrer">googlecolab/google-colab-cli Repository</a> · <a href="https://github.com/googlecolab/google-colab-cli/blob/main/skills/colab-operator/SKILL.md" target="_blank" rel="noopener noreferrer">skills/colab-operator/SKILL.md</a> · <a href="https://github.com/googlecolab/google-colab-cli/blob/main/README.md" target="_blank" rel="noopener noreferrer">README.md</a> · <a href="https://github.com/googlecolab/google-colab-cli/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">Apache-2.0 License</a> · <a href="https://pypi.org/project/google-colab-cli/" target="_blank" rel="noopener noreferrer">PyPI: google-colab-cli</a> · <a href="https://github.com/googlecolab/google-colab-cli/blob/main/docs/01_session_management.md" target="_blank" rel="noopener noreferrer">01_session_management.md</a> · <a href="https://github.com/googlecolab/google-colab-cli/blob/main/docs/02_execution_and_interactive.md" target="_blank" rel="noopener noreferrer">02_execution_and_interactive.md</a> · <a href="https://github.com/googlecolab/google-colab-cli/blob/main/docs/05_run_command.md" target="_blank" rel="noopener noreferrer">05_run_command.md</a> · <a href="https://github.com/googlecolab/google-colab-cli/blob/main/docs/06_ssh_access.md" target="_blank" rel="noopener noreferrer">06_ssh_access.md</a> · <a href="https://github.com/googlecolab/google-colab-cli/blob/main/docs/demos.md" target="_blank" rel="noopener noreferrer">docs/demos.md</a> · <a href="https://github.com/googlecolab/colab-mcp" target="_blank" rel="noopener noreferrer">googlecolab/colab-mcp</a> · <a href="https://antigravity.google" target="_blank" rel="noopener noreferrer">Google Antigravity</a> · <a href="https://research.google.com/colaboratory/faq.html" target="_blank" rel="noopener noreferrer">Google Colab FAQ</a> · <a href="https://colab.research.google.com/signup" target="_blank" rel="noopener noreferrer">Google Colab Pricing &amp; Signup</a> · <a href="https://research.google.com/colaboratory/tos_v6.html" target="_blank" rel="noopener noreferrer">Google Colab ToS v6</a></p>
