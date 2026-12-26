---
title: "NVIDIA-Labs Open Computer Agent (NOCA): Five Security Controls and Single-Attempt Benchmarks"
description: "A technical deep dive into NVIDIA/NOCA (Apache-2.0): its three-domain OpenShell architecture, Ed25519-signed target controllers, five deterministic security controls against TOCTOU and replay risks, and complete single-attempt benchmark results across OSWorld, WebArena-Verified, MyPCBench, and WeaveBench."
pubDate: 2026-12-26T15:10:00+01:00
category: "AI Agents"
tags: ["NVIDIA", "Computer Use", "AI Agents", "Security", "Sandboxing", "Benchmarks", "Open Source"]
featured: false
author: "Alex.Hsiao"
readTime: "12 min read"
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover for NVIDIA-Labs Open Computer Agent (NOCA) featuring the official three-domain architecture diagram"
---

# NVIDIA-Labs Open Computer Agent (NOCA): Five Security Controls and Single-Attempt Benchmarks

Most **computer-use agents (CUAs)**—software agents that operate graphical desktops, web browsers, and command-line shells like a human user—still collapse planning and permission into a single process. Give an agent process direct access to model API keys (Application Programming Interface keys), external service tokens, and an unguarded desktop Virtual Machine (VM), and one prompt injection or stale screenshot click can trigger unintended side effects. **NVIDIA-Labs Open Computer Agent (`NVIDIA/NOCA`)**, released under the Apache-2.0 license in December 2026 (`v0.0.1` on December 16, `v0.0.2` on December 23), takes a stricter systems approach: **separate proposal from authority**. Large language models (LLMs) propose plans, actions, and completion assessments inside an isolated **sandbox** (a restricted execution environment), while deterministic host and target code outside the model decides which credentials are used, which actions remain fresh enough to execute, and when a task may finish.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/NVIDIA/NOCA" target="_blank" rel="noopener noreferrer">NVIDIA/NOCA (GitHub)</a> · <a href="https://arxiv.org/abs/2612.29645" target="_blank" rel="noopener noreferrer">NVIDIA-Labs Open Computer Agent (NOCA): Secure, Scalable Computer Use (arXiv:2612.29645)</a> · <a href="https://research.nvidia.com/ai-security/five-controls-help-keep-computer-use-agents-within-scope" target="_blank" rel="noopener noreferrer">Five Controls That Help Keep Computer-Use Agents Within Scope (NVIDIA Research Blog)</a> · <a href="https://docs.nvidia.com/noca/docs/overview" target="_blank" rel="noopener noreferrer">NVIDIA NOCA Official Docs</a></p>

---

## 1. Repository Snapshot & Core Stack

As of December 26, 2026, `NVIDIA/NOCA` has reached **13,210 stars**, **1,158 forks**, and **121 open issues** under the Apache License 2.0. The codebase pairs a Python agent runtime (`agent/`, built on **Pydantic AI**, ~5.39 MB of Python) with a **Go/Cobra** command-line interface (CLI) and host router (`cmd/`, `internal/`, `main.go`, ~4.02 MB of Go requiring Go `1.26.12`), plus **MDX** documentation (`hosted_docs/`, ~1.07 MB—Markdown with embedded JSX components). Container images publish to `ghcr.io/nvidia/noca` on `nvcr.io/nvidia/base/ubuntu:24.04` with detached signatures at `ghcr.io/nvidia/noca/signatures`; no model weights are bundled.

| Release | Date (UTC) | Key Additions |
| --- | --- | --- |
| **`v0.0.1`** | 2026-12-16 | Initial public release: CLI binaries (`linux_amd64`, `linux_arm64`, `darwin_amd64`, `darwin_arm64`), signed controller archives (Linux x86\_64/arm64, macOS arm64, Windows), `install.sh`, `install-agent-skill.sh`, `agent-image.json`, and **SPDX** (Software Package Data Exchange) **SBOMs** (Software Bills of Materials). |
| **`v0.0.2`** | 2026-12-23 | Automatic model compatibility settings (selected Qwen, DeepSeek, Kimi, GLM, Gemma, Nemotron, and Inkling releases), malformed-argument recovery, `noca sandbox config set / view / reset`, `noca task start --model-config <file>`, incremental polling (`noca task events --after <seq>`), in-repo Codex harness (`noca-codex:local`), X11 repaint and coordinate-mapping fixes (including Qwen3.5 35B A3B & Qwen3.6), Multipass cloud-init stdin fix, and controller runtime SBOMs. |

---

## 2. Three-Domain Architecture: Separating Proposal from Authority

NOCA splits execution across three distinct trust domains connected by explicit, authenticated channels rather than a shared filesystem or environment-variable bag.

<figure class="fig">
  <img src="/images/nvidia-noca/official-fig01-architecture.avif" alt="Official NVIDIA Research three-domain architecture diagram for NOCA showing Operator Host, Agent Sandbox via OpenShell, and Target VM controllers" width="1280" height="401" loading="lazy" />
  <figcaption>Figure 1 — Official three-domain architecture of NVIDIA-Labs Open Computer Agent (NOCA): Operator Host services mediate credentials and approvals, the OpenShell agent sandbox runs the model loop with zero host secrets, and the target VM exposes authenticated controllers. Source: <a href="https://research.nvidia.com/ai-security/five-controls-help-keep-computer-use-agents-within-scope" target="_blank" rel="noopener noreferrer">Five Controls That Help Keep Computer-Use Agents Within Scope</a>.</figcaption>
</figure>

### Domain 1: Operator Host (Holds All Credentials)

The operator host runs the Go/Cobra `noca` CLI, the **OpenShell** gateway (using **mTLS**—mutual Transport Layer Security—with an owned gateway Certificate Authority), and the host credential store (`~/.noca`, backed by OS Secret Service or headless `systemd-creds --user`). Three host-mediated services sit strictly outside the agent sandbox:

- **Model router:** The sandbox sends only a logical model alias (`noca/planning`, `noca/general`) and an allowed request path. The host attaches the provider API key and upstream model ID, with optional **NeMo Guardrails** input checks.
- **Tool relay:** For external **MCP** (Model Context Protocol) tools, the sandbox submits a signed call containing exact arguments. The host verifies the signature, nonce, peer process, scope, and single-use human approval before attaching upstream **OAuth** (Open Authorization) or auth headers. Uncertain outcomes are recorded as `unknown` and **never retried**.
- **Transfer broker:** The sandbox requests source and destination paths; the host enforces path confinement, manifests, size limits, and overwrite approvals before moving files over **SFTP** (SSH File Transfer Protocol) using host-held **SSH** (Secure Shell) credentials.

### Domain 2: Agent Sandbox (`NVIDIA/OpenShell`)

The sandbox runs `noca-agent` (`python -m noca_agent`, built on Pydantic AI) under **NVIDIA OpenShell** filesystem, process, and network egress-allowlist policies. It **never holds** model API keys, tool OAuth tokens, or target SSH credentials. Inside, NOCA executes a multi-role native agent loop:

1. **Planner:** Decomposes the user goal into a typed task graph with explicit requirements.
2. **Executors (three resource-isolated profiles):**
   - `computer_use` — reserves desktop, terminal, and workspace (screenshots, accessibility tree, pointer/keyboard input, file transfer).
   - `browser_use` — reserves desktop (Chromium navigation, tabs, page state, indexed elements, clipboard, downloads).
   - `terminal_use` — reserves terminal and workspace (shell commands, file operations, local task commands).
3. **Assessor:** Evaluates completion against each typed requirement using recorded evidence (shares the planner model configuration).

### Domain 3: Target Machine (Managed VM or BYOVM)

The target is either a managed Multipass Ubuntu 24.04 clone (`noca-vm-base`, a stopped golden image cloned per VM with rotated SSH, **VNC**—Virtual Network Computing, and service credentials) or a **BYOVM** (Bring Your Own VM—an operator-supplied machine registered over SSH). Controller binaries are distributed as **Ed25519**-signed service packages (`noca-service-package-manifest+jws`, using Ed25519 elliptic-curve signatures and JSON Web Signatures) and installed to `/opt/noca/services` on Linux (`~/.noca/services` on macOS, `<TEMP>/noca-services` on Windows):

- **Computer controller (`:8000`):** Binds actions to a retained `state_id` plus visual/semantic target; checks generation/epoch counters at admission and lease time and runs a live preflight (window focus, geometry, and occlusion) before dispatch.
- **Browser controller (`:8001`):** Binds actions to `session_id`, selected tab, and element index; rejects unresolvable indexes. *(Paper note: the underlying web page **DOM**—Document Object Model—itself is not versioned.)*
- **Terminal controller (`:8002`):** Binds commands/file parameters and an `operation_id` for asynchronous work. *(No staleness check; executes against the live shell state.)*

---

## 3. Five Deterministic Security Controls

The NVIDIA Research blog and arXiv paper formalize five concrete controls designed assuming the **agent sandbox could be fully compromised** by prompt injection or malicious content.

<figure class="fig">
  <img src="/images/nvidia-noca/fig01-five-controls.en.svg" alt="Diagram mapping NOCA's five deterministic security controls across Operator Host, OpenShell Sandbox, and Target VM domains" width="600" height="840" loading="lazy" />
  <figcaption>Figure 2 — Mapping of NOCA's five security controls across the three trust domains: Separation of Authority and Exact-Call Approvals on the Operator Host, Reconciliation and Evidence-Gated Completion in the OpenShell Sandbox, and Observation-Bound Actions on the Target VM.</figcaption>
</figure>

1. **Separation of Authority:** Host secrets never enter the sandbox. Relayed tool calls and approvals are cryptographically bound to exact arguments, and the sandbox can reach only its linked target's controllers and declared egress allowlist.
2. **Observation-Bound Actions:** Mitigates **TOCTOU** (Time-of-Check to Time-of-Use) race conditions using **optimistic concurrency control**—a versioning pattern borrowed from databases where an update proceeds only if the observed state version still matches. Every desktop observation carries a `state_id`, generation, and epoch; if window focus, geometry, or occlusion changes before dispatch, `:8000` refuses the action and forces re-observation.
3. **Reconciliation Instead of Replay:** Before dispatching any batch step, NOCA checkpoints it in the database. Rather than guaranteeing blind **idempotency** (safe repeatability—often impossible for clicks, payments, or emails), after an interruption the runtime marks uncertain effects as unresolved and reconciles via fresh observations or human review instead of replaying side-effecting actions.
4. **Exact-Call Approvals:** Human approvals bind to the exact tool call and arguments—including the observed `state_id` for desktop actions. Pending approvals automatically invalidate if target state drifts on resume, and host-relayed tool approvals are single-use.
5. **Evidence-Gated Completion:** The runtime accepts task completion only when every satisfied requirement cites an eligible recorded observation (screenshot, page state, or command output) and zero actions remain unresolved.

### Security Measurement Setup & Honest Caveats

<figure class="fig">
  <img src="/images/nvidia-noca/official-fig02-measurement.avif" alt="Official NVIDIA Research security measurement setup diagram illustrating NOCA control verification across host, sandbox, and target" width="1200" height="331" loading="lazy" />
  <figcaption>Figure 3 — Official security measurement setup diagram from NVIDIA Research evaluating NOCA's enforcement boundaries between sandboxed agent proposals and target execution. Source: <a href="https://research.nvidia.com/ai-security/five-controls-help-keep-computer-use-agents-within-scope" target="_blank" rel="noopener noreferrer">Five Controls That Help Keep Computer-Use Agents Within Scope</a>.</figcaption>
</figure>

NVIDIA is explicit about what deterministic code checks versus what remains probabilistic or unversioned:

- **Citation eligibility vs. semantic proof:** Under Control 5, runtime code verifies that each cited observation ID is eligible and recorded, whereas deciding whether that screenshot *semantically proves* the requirement remains the LLM assessor's judgment.
- **Controller-specific versioning:** Optimistic concurrency checks (`state_id`, generation, epoch, and focus/geometry/occlusion preflight) protect desktop actions on `:8000`. Browser actions (`:8001`) verify element index resolution rather than full page versioning, and terminal commands (`:8002`) run against current shell state without staleness checks.
- **Entry-point guarantees vary (Paper Table 8):** Only the **Native** agent loop enforces all eight security properties and native human approvals. **Lite** mode (direct controller invocation without a model loop), the **Codex** harness, and direct HTTPS requests trade off properties such as relay integrity, reconciliation, and evidence-gated completion.

| Property (Paper Table 8) | Native | Lite | Codex | Direct Request |
| --- | :---: | :---: | :---: | :---: |
| P1. Host credentials stay out | Yes | Yes | Yes (no tool relay) | — |
| P2. Relay integrity | Yes | — | — | — |
| P3. Linked target only | Yes | Yes | Yes | — |
| P4. Egress allowlist | Yes | Yes | Yes | — |
| P5. Peer authentication | Yes | Yes | Bearer token | Bearer token |
| P6. Verified artifacts | Image & controllers | Image & controllers | Controllers only | Controllers (if CLI) |
| P7. Stale actions refused / no replay | Both | Stale refused; uncertain reported | Stale refused | Stale refused |
| P8. Evidence-gated completion | Yes | No | No | No |
| Native approvals | Yes | None | None | None |

*Note:* A **Bearer token** is a credential that grants access to any caller presenting it, without binding the request to a specific peer certificate.

---

## 4. Platform Support & Official Quickstart Workflow

NOCA supports **Linux** (`amd64` / `arm64`), **Apple Silicon macOS** (Colima + Multipass + Cosign), and **Windows via WSL2** (Windows Subsystem for Linux 2 with `systemd` and a Linux Docker engine, registering an existing external Ubuntu X11 desktop over SSH via `byovm`). Target controllers build for Linux (`amd64`, `arm64`), macOS (`arm64`), and Windows (`amd64`). Host prerequisites include Docker, Cosign (for image signature verification), Multipass (managed VMs on Linux/macOS), `lsof`, `curl`, `tar`, and `sha256sum`.

```bash
# 1. Install CLI (replace tag with matching release, e.g. v0.0.1 or v0.0.2)
NOCA_TAG=v0.0.2
curl -fsSL "https://github.com/NVIDIA/NOCA/releases/download/$NOCA_TAG/install.sh" | NOCA_INSTALL_VERSION="$NOCA_TAG" sh
export PATH="$HOME/.local/bin:$PATH"
noca version

# 2. Configure Linux credentials (skip on macOS) & start OpenShell gateway
noca credentials configure --backend secret-service
noca credentials doctor
noca gateway start
noca gateway status

# 3. Configure model provider & logical routes
noca router provider create --name docs-nvidia --type nvidia \
  --base-url https://integrate.api.nvidia.com --from-existing
noca router route add --alias noca/planning --provider docs-nvidia --model "$PLANNING_MODEL" --timeout 600
noca router route add --alias noca/general --provider docs-nvidia --model "$GENERAL_MODEL" --timeout 600
noca router start

# 4. Provision Ubuntu 24.04 desktop target (or `noca vm add --service-tag "$NOCA_TAG"` for BYOVM/WSL2)
noca vm create --service-tag "$NOCA_TAG"
noca vm list

# 5. Create & link OpenShell agent sandbox
noca sandbox create --name docs-native --base-tag "$NOCA_TAG" --pull-policy always
noca sandbox link docs-native "$TARGET_VM"
noca router probe docs-native

# 6. Run & inspect persisted task
noca task start docs-native --task-id docs-screenshot-1 \
  --query 'Take a screenshot of the current desktop and describe what is visible.'
noca task status docs-native --task-id docs-screenshot-1
noca task events docs-native --task-id docs-screenshot-1 --after 0
```

Additional lifecycle commands (Paper Table 23) cover `noca task pause`, `noca task stop`, `noca task respond` (answer or approve a request ID), `noca task inject` (supply guidance mid-run), and `noca task result`.

---

## 5. Official Single-Attempt Benchmark Results

All published NOCA benchmarks ran **one attempt per task with no Best-of-N selection** (where Best-of-N generates multiple rollouts and picks the best score, inflating pass rates relative to real single-shot deployment).

<figure class="fig">
  <img src="/images/nvidia-noca/fig02-official-benchmarks.en.svg" alt="Horizontal bar chart summarizing NOCA single-attempt benchmark results across OSWorld 1.0, OSWorld 2.1, WebArena-Verified, MyPCBench, and WeaveBench" width="600" height="716" loading="lazy" />
  <figcaption>Figure 4 — Summary of official single-attempt NOCA evaluation scores across five computer-use and agentic benchmark suites compared against published baselines (Paper Tables 11–17). Dark bars show NOCA primary metrics; light gray shows mean partial credit; mid gray shows published baselines.</figcaption>
</figure>

### Headline Summary Across All Five Suites

| Benchmark | Model | Tasks | Metric | Result |
| --- | --- | ---: | --- | ---: |
| **OSWorld 1.0** | Claude Opus 5.5 | 360 | Full success (mean partial credit) | **88.1% (90.8%)** |
| **OSWorld 2.1** | Claude Opus 5.5 | 108 | Full success (mean partial credit) | **44.4% (83.0%)** |
| **WebArena-Verified** | Claude Opus 5.5 | 678 of 812 | Pass rate | **76.4%** |
| **MyPCBench** | Claude Opus 4.8 | 184 | Perfect tasks | **63.6%** (117/184) |
| **MyPCBench** | GPT-5.6-sol | 184 | Perfect tasks | **60.3%** (111/184) |
| **WeaveBench** | Claude Opus 4.7 | 114 | Pass rate (score >= 0.80) | **42.1%** (mean 0.666) |

### OSWorld 1.0 Breakdown by Domain (Paper Table 11 — Claude Opus 5.5, 360 Tasks)

| Domain | Tasks | Full Successes | Mean Partial Credit |
| --- | ---: | ---: | ---: |
| Chrome | 45 | 37 | 84.3% |
| GIMP | 26 | 26 | **100.0%** |
| LibreOffice Calc | 47 | 46 | 97.9% |
| LibreOffice Impress | 47 | 41 | 89.3% |
| LibreOffice Writer | 23 | 21 | 95.6% |
| Multiple applications | 93 | 74 | 86.1% |
| Operating system | 24 | 23 | 95.8% |
| Thunderbird | 15 | 12 | 80.0% |
| VLC | 17 | 16 | 99.9% |
| VS Code | 23 | 21 | 91.3% |
| **Total** | **360** | **317** | **90.8%** |

### OSWorld 2.1 Breakdown by Category (Paper Table 12 — Claude Opus 5.5, 108 Tasks; Multi-Label)

Because OSWorld 2.1 tasks carry multiple labels, the category rows sum above 108. Notice the steep gap between **mean partial credit (83.0%)** and **full success (44.4%)**, reflecting stricter multi-step verification in long-horizon workflows such as tutorial following and human-in-the-loop coordination.

| Category | Tasks | Full Successes | Mean Partial Credit |
| --- | ---: | ---: | ---: |
| Streaming interaction | 6 | 4 | 76.4% |
| Implicit state inference | 43 | 21 | 83.4% |
| Dynamic environment | 10 | 5 | 78.1% |
| Visual or spatial precision | 45 | 22 | 83.5% |
| Multi-item state tracking | 43 | 19 | 85.5% |
| Conflict disambiguation | 39 | 16 | 78.8% |
| Multimodal editing | 30 | 13 | 85.8% |
| Cross-source reasoning | 46 | 16 | 81.3% |
| Tutorial following | 22 | 7 | 69.3% |
| Human in the loop | 6 | 1 | 78.7% |

### WebArena-Verified Comparison (Paper Table 13)

| System | Tasks | Success |
| --- | ---: | ---: |
| **NOCA with Opus 5.5** | 678 | **76.4%** |
| NorthCUA-Pro | 812 | 73.9% |
| Kimi-K3 | 812 | 71.6% |
| GPT-6 Astra | 812 | 71.6% |
| Claude Opus 5.5 | 812 | 70.3% |

*Evaluation note:* NOCA ran **678 of the 812** WebArena-Verified tasks rather than the full 812-task set; baseline scores are drawn from the NorthCUA technical report, so direct percentage comparisons should account for that coverage difference.

### MyPCBench Comparison & Task-Set Breakdown (Paper Tables 14 & 15 — 184 Tasks)

| System | Perfect Tasks | Perfect Rate |
| --- | ---: | ---: |
| **NOCA with Opus 4.8** | **117** | **63.6%** |
| Self-reported Opus 4.8 entry | 114 | 62.0% |
| **NOCA with GPT-5.6-sol** | **111** | **60.3%** |
| OpenAI computer-use agent with GPT-5.6-sol | 102 | 55.4% |

| Task Set | Tasks | GPT-5.6-sol | Opus 4.8 |
| --- | ---: | ---: | ---: |
| Aggregation | 20 | 12 | 15 |
| Contradiction | 16 | 7 | 6 |
| Counterfactual | 9 | 3 | 1 |
| Computer use only | 20 | 19 | 13 |
| Hard applications | 22 | 11 | 14 |
| Long horizon | 41 | 17 | 22 |
| Preference inference | 11 | 5 | 7 |
| Retrieval | 14 | 11 | 9 |
| Situated action | 31 | 26 | 30 |
| **Total** | **184** | **111** | **117** |

### WeaveBench Comparison & Domain Breakdown (Paper Tables 16 & 17 — 114 Tasks)

Pass threshold on WeaveBench is **score >= 0.80**. While NOCA's pass rate edges out Claude Code on the same Opus 4.7 model (42.1% vs. 41.2%), its **mean score (0.666 vs. 0.532)** is substantially higher (+0.134), driven by strong gains in Design (60.0% vs. 40.0%), Spatial & 3D (41.7% vs. 33.3%), and Documents (52.9% vs. 47.1%). Claude Code leads on Web development (53.3% vs. 40.0%) and DevOps (50.0% vs. 41.7%).

| System | Pass Rate | Mean Score |
| --- | ---: | ---: |
| **NOCA with Opus 4.7** | **42.1%** | **0.666** |
| Claude Code with Opus 4.7 | 41.2% | 0.532 |
| OpenClaw with Opus 4.7 | 35.1% | 0.482 |
| Hermes Agent with Opus 4.7 | 28.1% | 0.516 |
| Codex CLI with Opus 4.7 | 13.2% | 0.378 |
| Codex CLI with GPT-5.5 | 35.1% | 0.499 |

| Domain | Tasks | NOCA | Claude Code |
| --- | ---: | ---: | ---: |
| Desktop | 18 | 55.6% | 55.6% |
| Documents | 17 | 52.9% | 47.1% |
| Games | 17 | 23.5% | 23.5% |
| Web development | 15 | 40.0% | 53.3% |
| Data analysis | 13 | 23.1% | 23.1% |
| DevOps | 12 | 41.7% | 50.0% |
| Spatial and 3D | 12 | 41.7% | 33.3% |
| Design | 10 | 60.0% | 40.0% |
| **Total** | **114** | **42.1%** | **41.2%** |

### Key Run Configurations (Paper Table 24)

| Benchmark | Run Date (2026) | Commit / Profile | Skills & Observations | Evaluator / Judge | Step / Time Limit |
| --- | --- | --- | --- | --- | --- |
| **OSWorld 1.0** | Nov 10 | `agent_2.0_thinking` (`eecbee7`) | 17 skills; Opus 5.5 (1M context, max planner/assessor, high executor) | Rule-based evaluators | 100 predictions / 15h (conc. 12) |
| **OSWorld 2.1** | Nov 19 | `agent_updates_skills` (`b0b5351`) | 17 skills; Opus 5.5 | Judge Opus 4.5, sim user GPT-4.1 | 500 predictions / 15h (conc. 12) |
| **WebArena-Verified** | Dec 1 | `ac367dc` | No skills; browser + screenshots + accessibility (a11y) tree | No LLM judge | 500 predictions |
| **MyPCBench** | Dec 4–5 | `fd8af29` / `33db2c4` | No skills; no accessibility tree | Judge Gemini 3.1 Flash-Lite | 300 steps |
| **WeaveBench** | Dec 7 | `33db2c4` | No skills; Opus 4.7 | Judge GPT-5 | 200 steps / 1h |

---

## 6. Key Engineering Takeaways

1. **Security belongs in the runtime boundary, not the system prompt.** Treating the OpenShell sandbox as potentially compromised and moving credentials, approvals, and tool execution to the operator host eliminates entire classes of secret-exfiltration bugs regardless of model compliance.
2. **Stale GUI (graphical user interface) actions are a concurrency bug.** Borrowing optimistic concurrency control (`state_id`, generation, epoch) from databases makes desktop TOCTOU races explicit and recoverable—though engineers should remember `:8001` browser and `:8002` terminal controllers do not yet carry identical state-versioning guarantees.
3. **Read benchmark splits alongside headline numbers.** NOCA delivers strong single-attempt results without Best-of-N selection, including 88.1% full success on OSWorld 1.0 and +0.134 mean score over Claude Code on WeaveBench. At the same time, note that WebArena-Verified evaluated 678/812 tasks, OSWorld 1.0/2.1 runs included 17 skills (whereas later suites used none), and OSWorld 2.1 shows how wide the gap remains between partial progress (83.0%) and exact end-to-end completion (44.4%).

<p class="mfig-source-note"><span class="mfig-source-label">CANONICAL REFERENCES</span> <a href="https://github.com/NVIDIA/NOCA" target="_blank" rel="noopener noreferrer">NVIDIA/NOCA (GitHub)</a> · <a href="https://github.com/NVIDIA/NOCA/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">Apache-2.0 License</a> · <a href="https://arxiv.org/abs/2612.29645" target="_blank" rel="noopener noreferrer">NVIDIA-Labs Open Computer Agent (NOCA): Secure, Scalable Computer Use (arXiv Abstract)</a> · <a href="https://arxiv.org/html/2612.29645v1" target="_blank" rel="noopener noreferrer">arXiv HTML (2612.29645v1)</a> · <a href="https://arxiv.org/pdf/2612.29645" target="_blank" rel="noopener noreferrer">arXiv PDF</a> · <a href="https://research.nvidia.com/ai-security/five-controls-help-keep-computer-use-agents-within-scope" target="_blank" rel="noopener noreferrer">Five Controls That Help Keep Computer-Use Agents Within Scope</a> · <a href="https://docs.nvidia.com/noca/docs/overview" target="_blank" rel="noopener noreferrer">Official Docs Overview</a> · <a href="https://docs.nvidia.com/noca/docs/quickstart" target="_blank" rel="noopener noreferrer">Official Quickstart</a> · <a href="https://nvidia-noca.docs.buildwithfern.com/noca/docs/overview" target="_blank" rel="noopener noreferrer">Fern Docs Mirror</a> · <a href="https://github.com/NVIDIA/OpenShell" target="_blank" rel="noopener noreferrer">NVIDIA/OpenShell (GitHub)</a></p>
