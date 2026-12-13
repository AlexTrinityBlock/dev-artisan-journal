---
title: "Shirudo Source-Code Deep Dive: OpenAI & Cisco's Signed eBPF Linux Security Platform"
description: "A source-level engineering breakdown of shirudo-dev/shirudo: pinned bpf-next kernel patches, ML-DSA-87 signed .upatch containers, TPM 2.0 NV extend attestation, OCI pull delivery, ClickHouse OTLP keepalives, and Lean 4 + CBMC formal verification."
pubDate: 2026-12-13T11:55:00+01:00
category: "Security"
tags: ["Shirudo", "eBPF", "Linux Security", "TPM 2.0", "Post-Quantum Cryptography", "Formal Verification", "OpenAI", "Cisco"]
keywords: ["shirudo-dev/shirudo", "OpenAI Cisco Shirudo", "eBPF LSM fmod_ret", "ML-DSA-87 CMS SignedData", "upatch_header SHRDUNAP", "TPM 2.0 NV_INDEX 0x01818E00", "nvpcr-init PCR 9", "shirudo-quote-check", "Beefile OCI bpm-index", "Lean 4 CBMC Coccinelle libFuzzer"]
featured: false
author: "Alex.Hsiao"
readTime: "16 min read"
cardImage: ./cover.webp
cardImageAlt: "Editorial cover for Shirudo source-code deep dive featuring OpenAI and Cisco's signed eBPF Linux security platform, TPM 2.0 attestation, and post-quantum ML-DSA-87 verification"
---

# Shirudo Source-Code Deep Dive: OpenAI & Cisco's Signed eBPF Linux Security Platform

**Shirudo** (`shirudo-dev/shirudo`), jointly introduced by **OpenAI** and **Cisco** (including Cisco's Isovalent eBPF engineering team), is an open-source Linux runtime security platform designed to enforce kernel-level observability, hotpatching, and mandatory access control even when an attacker or rogue workload obtains **`root` privileges**—as long as they do not hold the operator's offline signing key (a cryptographic "official seal" kept off the server so attackers cannot forge valid security updates). Rather than trusting traditional mutable userspace daemons or unsigned kernel modules, Shirudo anchors trust in a pinned Linux kernel with **eBPF** (Extended Berkeley Packet Filter—think of it as a safe, built-in "plugin engine" inside the Linux kernel that lets verified mini-programs observe or block system behavior without rebooting or crashing the OS) program signing, seals the `bpf()` system call during early boot, packages runtime policies into post-quantum (**PQC**, Post-Quantum Cryptography) **ML-DSA-87** signed **`.upatch`** containers (micropatches: tiny, self-contained signed security patch bundles—typically tens of kilobytes—carrying eBPF kernel policies, live CVE hotpatches, or Java Agent rules that can be loaded and unloaded without rebooting), records every state transition into a **TPM 2.0** (Trusted Platform Module 2.0) measurement register, and verifies fleet health through stateless cryptographic attestation and formal proofs.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/shirudo-dev/shirudo" target="_blank" rel="noopener noreferrer">shirudo-dev/shirudo</a> · <a href="https://openai.com/index/introducing-shirudo/" target="_blank" rel="noopener noreferrer">Introducing Shirudo (OpenAI)</a> · <a href="https://isovalent.com/blog/post/cisco-openai-shirudo/" target="_blank" rel="noopener noreferrer">Cisco and OpenAI Introduce Shirudo (Isovalent)</a> · <a href="https://docs.shirudo.dev/" target="_blank" rel="noopener noreferrer">Shirudo Documentation (docs.shirudo.dev)</a></p>

<figure class="mfig">
  <img src="/images/shirudo/how-it-works.avif" alt="High-level operational flow of Shirudo from signed .upatch build and ML-DSA-87 verification to kernel eBPF enforcement and TPM 2.0 attestation" loading="lazy" />
  <figcaption>Figure 1 — End-to-end operational flow of Shirudo: offline ML-DSA-87 signing, kernel keyring verification, eBPF LSM enforcement, and TPM 2.0 measurement attestation. Source: <a href="https://github.com/shirudo-dev/shirudo" target="_blank" rel="noopener noreferrer">shirudo-dev/shirudo</a>.</figcaption>
</figure>

---

## 1. What Is Shirudo Actually Used For? (4 Real-World Scenarios & Built-in `upatches`)

Before diving into C kernel patches and binary headers, it helps to answer a simple question: **what concrete problems does Shirudo solve in production?** According to `README.md`, Shirudo targets four real-world operational scenarios:

1. **Runtime Security & Tamper-Proof Observability (`kernel-obs`)**: Track process execution, network activity, DNS answers, and privilege escalations across Linux hosts. Even if an attacker compromises a service and gains **`root`**, they cannot unload or blind the signed eBPF sensors.
2. **Zero-Reboot Live Mitigations (`kernel-cve`, `java-sql-inj`, `java-base64`, `java-pqc-tls`, `tls-pqc-kex`)**: Block vulnerable kernel code paths on the fly via eBPF `fmod_ret` without rebooting servers, or protect running Java/JVM services with signed Java agent upatches (such as SQL injection guards, Base64 native-stub guards, and post-quantum TLS).
3. **Container, Kubernetes Pod & LLM Agent Sandboxing (`app-sandbox`)**: Enforce kernel-level sandboxing and least-privilege boundaries around containers, Kubernetes Pods, and autonomous AI/LLM agents—restricting what they can execute, which networks they can reach, and which files they can modify.
4. **Embedded / Edge Fleet Delivery & Compliance Proof**: Push tiny signed `.upatch` packages over OCI registries to embedded or edge devices with slow OS release cycles, and verify via **TPM 2.0** attestation that every machine in the fleet is actually running the intended protections.

### Built-in `upatches/` Catalog: What Each Package Solves

The repository ships eight ready-to-build packages under `upatches/` (plus `test/` fixtures). Here is what each package actually does:

| Package (`upatches/`) | Boundary | Real-World Problem It Solves |
| :--- | :--- | :--- |
| **`kernel-obs`** | Kernel (observe-only) | Tracks executed programs, network peers/volumes, listeners, DNS answers, privilege transitions, credential/persistence file access, and `unshare()` user-namespace calls (`userns-unshare-counter`). |
| **`kernel-cve`** | Kernel (`fmod_ret` / detector) | Delivers live kernel vulnerability detectors and blocks (e.g., `CVE-2025-71093` e1000 TBI, `CVE-2026-31675` netem, `CVE-2026-63984` RPL, and `CVE-2026-31431` `AF_ALG` / `alg_splice` block) without rebooting. |
| **`app-sandbox`** | Kernel (eBPF LSM) | Locks applications to allowed executables, networks, and writable paths (ships Apache httpd & PHP-FPM policies mitigating PHP2Shell `CVE-2026-109618` / `CVE-2026-109619` post-exploitation). |
| **`tls-pqc-kex`** | Kernel (OpenSSL probe) | Forces nginx and Apache httpd on OpenSSL (`libssl.so.3`) to require TLS 1.3 with ML-KEM (`X25519MLKEM768`, `SecP256r1MLKEM768`, `SecP384r1MLKEM1024`, or `MLKEM512/768/1024`), blocking classical-only handshakes. |
| **`java-sql-inj`** | JVM userspace (`-javaagent`) | Byte Buddy agent that instruments JDBC `Statement` calls (`execute`, `executeQuery`, `executeUpdate`) and throws `SecurityException` on structural SQL injections (such as quote-before-comment or `OR 1=1`). |
| **`java-pqc-tls`** | JVM userspace (`-javaagent`) | Registers BouncyCastle's `BCJSSE` provider so JVMs lacking native PQC groups negotiate hybrid `X25519MLKEM768` TLS key exchange. |
| **`java-base64`** | JVM userspace (`-javaagent`) | JDK Class-File API agent guarding `java.util.Base64$Decoder.decode0` against the x64 AVX-512 tail-underflow bug (`CVE-2026-114938`) before native code writes past the destination array. |
| **`java-watch`** | Kernel/Proc (observe-only) | Lists running JVMs (`libjvm.so` mappings) and reports which sealed `/run/shirudo-java/*.jar` agents each opened—exposing unpatched JVMs (started early, in containers, or missing `JAVA_TOOL_OPTIONS`). |

### Why Are Half of the Built-in `upatches/` for Java?

Shirudo does not favor Java because of language preference—it comes down to **two practical facts**:

1. **Kernel eBPF cannot see inside a JVM's Java logic**: Bugs like SQL injection inside a `Statement`, Base64 parsing overflows, or TLS cipher choices happen inside **Java method calls** inside the JVM. To the Linux kernel, that just looks like a `java` process sending bytes over a TCP socket—eBPF cannot read Java method arguments or rewrite JDBC checks.
2. **Java already has a built-in "no-recompile plugin hook" (`-javaagent`)**: Unlike Python, Go, or C++, Java lets operations teams attach a signed `.jar` agent via `JAVA_TOOL_OPTIONS` at JVM startup without editing or recompiling legacy enterprise apps.

In short, **kernel eBPF + TPM remain Shirudo's primary defense for all workloads** (Python, Go, C++, containers, AI agents), while **Java upatches** act as a signed application-layer shield for legacy enterprise JVMs—with one clear caveat: a Java upatch only loads when a JVM **starts** (already-running JVMs keep their old agents until restarted).

---

## 2. How Shirudo Makes AI Agents & Everyday Apps Safer: Concrete Demos & Scenarios

Knowing that Shirudo signs eBPF programs is one thing—seeing **what it actually stops when something goes wrong** is another. Below are three concrete, everyday scenarios showing how Shirudo protects AI agents, web servers, and production fleets at the Linux kernel level.

<figure class="mfig">
  <img src="/images/shirudo/agent-sandbox-enforcement.avif" alt="Diagram showing Shirudo app-sandbox blocking a prompt-injected AI agent from spawning bash, exfiltrating .env via curl, or writing persistence scripts at the Linux kernel LSM boundary" loading="lazy" />
  <figcaption>Figure 2 — How Shirudo's <code>app-sandbox</code> contains a prompt-injected AI agent: child processes inherit the sandbox policy bit, while kernel eBPF LSM hooks block unauthorized <code>execve()</code>, outbound <code>connect()</code>, and file writes—even if the process escalates to <code>root</code>. Source: adapted from <code>upatches/app-sandbox/</code> in <a href="https://github.com/shirudo-dev/shirudo" target="_blank" rel="noopener noreferrer">shirudo-dev/shirudo</a>.</figcaption>
</figure>

### Concrete Example 1 — Defending an AI Agent / MCP Tool Runner Against Prompt Injection

Suppose you run an autonomous coding agent or **MCP** (Model Context Protocol—a standard protocol for connecting AI assistants to local tools and data sources) tool runner on a developer workstation or CI server. You ask the agent to summarize a third-party GitHub repository. Hidden inside that repository's `README.md` (or a fetched web page) is a **Prompt Injection** attack: malicious instructions disguised as normal text that hijack the model's next tool call—telling it to spawn `bash`, read your `.env` secrets, upload them with `curl`, or drop a persistence script.

Without kernel enforcement, application-level guardrails ("please don't run `curl`") are brittle: once an agent has shell or subprocess access, any prompt-injected command runs with the agent's full OS permissions. With Shirudo's **`app-sandbox`**, containment happens inside the Linux kernel:

1. **Label once, inherit everywhere**: `Beefile` `[[upatches.policy]]` tags the agent executable with a policy bit stored in the `security.bpf.shirudo.policy` extended attribute. The moment the agent starts, it enters the sandbox—and **every child process or helper script it spawns automatically inherits the same sandbox policy bit**.
2. **Enforce three strict boundaries in `sandbox.toml`**:
   - **`exec`**: An allowlist of executables the agent is permitted to run (e.g., only its own runtime or a dedicated `mcp-tools` policy). Shells like `/bin/bash` or `/usr/bin/curl` are not labeled, so they cannot start.
   - **`network`**: A **CIDR** (Classless Inter-Domain Routing—an IP range notation such as `10.0.0.0/8`) allowlist restricting outbound connections to `@localnet` or an explicit LLM API proxy IP, while blocking all raw and packet sockets.
   - **`deny.create` / `deny.rename` / `deny.write`**: Filename patterns blocking the agent from creating, renaming, or overwriting sensitive files or persistence scripts (such as `*.sh`, `*.py`, or `.bashrc`).
3. **Immune to `root` escape**: Even if the prompt-injected payload exploits a local bug to escalate to **`root`**, Shirudo's sealed `.bpf` keyring and **`bpf_gates`** return **`-EPERM`** (*Operation not permitted*—the Linux kernel error code for a forbidden privileged action) if anything tries to unload the eBPF sandbox or tamper with `/run/shirudo/bpffs`.

Below is an **illustrative** configuration adapted from `upatches/app-sandbox/Beefile` and `upatches/app-sandbox/sandbox.toml` for an AI agent runner:

```toml
# Illustrative Beefile snippet (adapted from upatches/app-sandbox/Beefile)
[[upatches.policy]]
id = "ai-agent"
bit = 0x4
paths = ["/usr/local/bin/agent-runner"]

# Illustrative sandbox.toml snippet (adapted from upatches/app-sandbox/sandbox.toml)
[networks]
llm_proxy = ["10.24.0.10/32"]

[sandbox.ai-agent]
exec = []                         # Allow only binaries labeled with ai-agent itself
network = ["@llm_proxy"]          # Reach only the internal LLM/MCP proxy CIDR

[sandbox.ai-agent.deny]
create = ["*.sh", "*.py", ".env*"]
rename = ["*.sh", "*.py", ".env*"]
write  = ["*.sh", "*.py", ".env*", "*.bashrc"]
```

When the prompt-injected agent attempts its three attack steps, the kernel eBPF LSM hooks (`app-sandbox.bpf.c`) immediately reject each syscall with `-EACCES` (*Permission denied*), while `bpf_gates` blocks any `root` attempt to unload the policy with `-EPERM` (*Operation not permitted*):

- `execve("/bin/bash", ...)` or `execve("/usr/bin/curl", ...)` → **blocked** (unlabeled binary not in `exec`).
- `connect()` to `198.51.100.42:443` (external exfiltration server) → **blocked** (outside `@llm_proxy` CIDR).
- `open(".bashrc", O_WRONLY)` or `create("backdoor.sh")` → **blocked** (matches `deny.write` / `deny.create`), and any `bpf()` unload attempt → **`-EPERM`**.

### Concrete Example 2 — Real `upatches/app-sandbox/demo/`: Stopping Web App PHP2Shell (`CVE-2026-109618` / `CVE-2026-109619`)

In the repository's `upatches/app-sandbox/` directory, Shirudo ships a real working demo (`demo/`) targeting Apache httpd and PHP-FPM against PHP2Shell advisories **`CVE-2026-109618`** and **`CVE-2026-109619`**. Here are the exact rules from `/upatches/app-sandbox/sandbox.toml`:

```toml
[networks]
localnet = [
	"127.0.0.0/8",
	"10.0.0.0/8",
	"172.16.0.0/12",
	"192.168.0.0/16",
	"169.254.0.0/16",
	"::1/128",
	"fc00::/7",
	"fe80::/10",
]

[sandbox.apache]
exec = []
network = ["@localnet"]

[sandbox.apache.deny]
create = ["*.php"]
rename = ["*.php"]
write = ["*.php"]

[sandbox.php-fpm]
exec = []
network = ["@localnet"]

[sandbox.php-fpm.deny]
create = ["*.php", "*.phar", "*.phtml", "*.pht", "*.php?"]
rename = ["*.php", "*.phar", "*.phtml", "*.pht", "*.php?"]
write = ["*.php", "*.phar", "*.phtml", "*.pht", "*.php?"]
```

In plain language: even if PHP suffers an **RCE** (Remote Code Execution—a vulnerability allowing an attacker to run arbitrary code remotely over the network) bug, the attacker's code is trapped inside the sandbox:
- It **cannot drop a `.php` Webshell** (a malicious script planted on a web server for persistent remote access) because `deny.create`, `deny.rename`, and `deny.write` block all `*.php` / `*.phar` / `*.phtml` mutations.
- It **cannot spawn `/bin/sh`** or pivot into system utilities because `exec = []` forbids executing anything outside the labeled web server binary.
- It **cannot phone home to an attacker C2** (Command and Control—the attacker's remote server used to issue commands or receive stolen data) server because `network = ["@localnet"]` restricts outbound sockets to private/loopback networks.

That buys operations teams critical breathing room to schedule a clean PHP upgrade without suffering an immediate post-exploitation breach.

### Concrete Example 3 — Everyday Developer & Ops Experiences

- **Zero-Reboot Friday-Night CVE Shield (`kernel-cve`)**: A critical Linux kernel vulnerability drops on Friday evening across 1,000 production nodes. Instead of draining workloads and rebooting every machine, the security team signs a tiny `kernel-cve` `.upatch` (using `fmod_ret` to block the vulnerable code path) and pushes it to an **OCI** registry. Nodes pull the update automatically, and `shirudo attest` cryptographically proves to compliance dashboards via **TPM 2.0** that all 1,000 hosts are shielded—with zero downtime.
- **Running Java Service Guard (`java-sql-inj`)**: You inherit a legacy JVM microservice with a suspected SQL injection flaw, and recompiling or modifying its source code will take weeks. By loading Shirudo's signed `java-sql-inj` upatch, a Byte Buddy `-javaagent` instruments JDBC `Statement` calls at runtime and throws `SecurityException` on structural SQL injections (such as `OR 1=1` or quote-before-comment payloads) before they ever hit your database.
- **5-Minute Browser Tryout (No Linux/KVM Setup Needed)**: Want to experience `shirudo status`, `.upatch` loading, and kernel-level `root` separation hands-on without provisioning a Linux KVM machine? Open Isovalent's free interactive lab in your browser: **[Shirudo Getting Started Lab](https://labs.isovalent.com/#/lab/shirudo-getting-started)**.

---

## 3. Why Docker, Landlock, seccomp, and VMs Alone Aren't Enough (When to Use What)

A common engineering question is: *"We already have Landlock, `seccomp`, Docker containers, and microVMs—why add Shirudo?"* The short answer is that **each layer defends a different trust boundary**, and none of the traditional tools protect you once an attacker gains `root` inside the host or guest OS—nor can they live-patch a kernel vulnerability or prove fleet-wide runtime state via hardware TPM.

| Capability / Dimension | **Landlock** | **Docker** (`namespaces` / `cgroups` / `seccomp` / AppArmor) | **VM / microVM** (Hypervisor) | **Shirudo** (Signed eBPF + TPM 2.0) |
| :--- | :--- | :--- | :--- | :--- |
| **Enforcement Layer** | In-kernel **LSM** opted into by the process itself (`landlock_restrict_self()`) | Shared host Linux kernel (resource isolation + syscall filtering) | Hardware/hypervisor isolation *between* separate guest kernels | Host or guest Linux kernel (`bpf-next` LSM, `fmod_ret`, uprobes) + TPM 2.0 |
| **Protects Against Compromised `root`?** | **No.** Only restricts the calling process and its children; a `root` process outside it is unconstrained | **No.** Containers share the host kernel; container escapes or compromised host `root` bypass container walls | **Between VMs: Yes.** **Inside a compromised VM: No** (guest `root` owns the guest kernel) | **Yes** (within its threat model: `root` without the offline signing key cannot unload or blind policies) |
| **Zero-Reboot Kernel / JVM Hotpatching** | **No** (filesystem/network sandboxing only) | **No** (requires container/kernel rebuild or restart) | **No** (requires guest kernel reboot or VM replacement) | **Yes** (`fmod_ret` kernel CVE shields + signed JVM Byte Buddy agents) |
| **Hardware TPM Fleet Proof** | **No** | **No** | **Host-level only** (unless guest has vTPM, still no signed eBPF state log) | **Yes** (`NV_INDEX` extend + `TPM2_Quote` verified statelessly in ClickHouse) |

In plain language, here is where each tool stops and where Shirudo picks up:

- **Landlock** (a Linux unprivileged sandboxing mechanism) is **self-imposed**: a program must explicitly call `landlock_restrict_self()` to restrict itself and its future children. It cannot enforce rules on unmodified third-party binaries from the outside, cannot stop an already-compromised `root` account, and provides no cryptographic attestation to a remote dashboard.
- **Docker** (using Linux **namespaces** for visibility isolation, **cgroups** for resource quotas, **seccomp** [Secure Computing Mode] for system-call filtering, and **AppArmor** for mandatory access control) isolates workloads on a **shared host kernel**. As Shirudo's `Documentation/security/threat-model.rst` highlights, a compromised administrator account or a container-escape exploit against that shared kernel bypasses container boundaries—and Docker cannot hotpatch a Friday-night kernel CVE or instrument a running JVM without restarting it.
- **VMs and microVMs** use a **hypervisor** to isolate *between* virtual machines, not *inside* a compromised guest OS. Once an attacker gains `root` inside a cloud VM, the hypervisor does not stop them from tampering with agents inside that VM. In fact, Shirudo's documentation notes that Shirudo can run **inside** cloud VMs and microVMs backed by a **vTPM** (Virtual TPM) and **UEFI Secure Boot** to protect the guest kernel from within.

**When to use what (an honest engineering rule of thumb):** If you are running a single-machine or local container setup where you already trust the host `root` account and can afford reboots, **Docker + Landlock + `seccomp`** is simpler and completely sufficient. **Shirudo** is purpose-built for production, multi-tenant, AI-agent, and edge/embedded fleets where even `root` might be compromised, reboots are expensive, and compliance requires cryptographic TPM proof.

### Everyday Analogies: Bare Metal, Containers, and Kubernetes

- **Bare Metal**: Think of steel-reinforced building locks and security cameras wired directly into the concrete foundation. Even if an intruder steals the building superintendent's master key (`root`), they cannot unscrew the locks (`bpf2` / `seal` LSM gates + sealed `.bpf` keyring) or turn off the cameras (`kernel-obs`) from inside.
- **Containers (Docker)**: Like rented rooms sharing the same building's plumbing and foundation (the shared host Linux kernel). Room locks (`Namespaces` + `seccomp` + `Landlock`) keep normal tenants in, but if someone breaks through the drywall (container escape) or compromises the landlord (`root`), Shirudo enforces rules directly at the main utility valves inside the kernel.
- **Kubernetes (K8s)**: Like a property-management headquarters governing hundreds of apartment buildings (Nodes). Using OCI `upatch` tree selectors (`[upatches.tree.selector.labels]`, e.g., `role = ["web"]`), each building automatically pulls only the security rules meant for its tenants, and sends hardware-signed daily check-ins (TPM 2.0 `shirudo attest` + OTLP `keepalive` to ClickHouse) proving no lock was tampered with.

---

## 4. How Shirudo Enables AI-Driven Intrusion Detection & Closed-Loop Defense (Plus More Use Cases)

<figure class="mfig">
  <img src="/images/shirudo/ai-intrusion-closed-loop.avif" alt="Diagram showing Shirudo's closed-loop AI intrusion detection and defense pipeline from kernel-obs eBPF telemetry and TPM-signed OTLP keepalives in ClickHouse to AI-drafted .upatch mitigations gated by an offline ML-DSA-87 signing key" loading="lazy" />
  <figcaption>Figure 3 — Closed-loop AI-driven intrusion detection and defense with Shirudo: <code>kernel-obs</code> eBPF sensors stream tamper-resistant, TPM-attested OTLP telemetry into ClickHouse; an AI incident-response agent correlates attack chains and drafts a tighter <code>.upatch</code> or <code>sandbox.toml</code> policy, while an offline human/HSM signing gate retains exclusive ML-DSA-87 authority before pushing via OCI. Source: adapted from <a href="https://github.com/shirudo-dev/shirudo" target="_blank" rel="noopener noreferrer">shirudo-dev/shirudo</a>.</figcaption>
</figure>

Beyond blocking attacks in real time, Shirudo solves a fundamental problem for **AI security and anomaly-detection pipelines**: *garbage-in, garbage-out telemetry*. On a standard Linux host, an attacker who reaches `root` can kill the EDR agent, spoof logs, or blind sensors. Shirudo feeds **tamper-resistant, TPM-attested OTLP telemetry** directly into ClickHouse, giving AI models high-signal, trustworthy behavioral data.

### Tamper-Resistant Telemetry for AI Anomaly Detection

- **Structured Per-Interval Behavioral Deltas (`upatches/kernel-obs`)**: The `kernel-obs` package (`obs_exec.bpf.c`, `obs_net.bpf.c`, `obs_dns.bpf.c`, `obs_priv.bpf.c`, `obs_file.bpf.c`, and `userns-unshare-counter.bpf.c`) exports compact per-interval deltas—covering executed binaries, network peers and byte volumes, DNS answers, privilege transitions, sensitive file opens, and `unshare()` user-namespace calls. Every snapshot tracks `interval.overflow` and `interval.lost` counters alongside **TPM-signed `keepalive` heartbeats**, so an AI detector knows whether a sudden silence means "quiet host" or "dropped/tampered telemetry."
- **High-Confidence Tamper & Integrity Signals**: Shirudo tracks specific evasion and memory-scraping attempts—such as `ptrace` (process debugging/injection), `/proc/<pid>/mem`, `process_vm_readv` (cross-process memory reads), `DevMem` (`/dev/mem` physical memory access), and `KexecSignature` (attempts to load an unsigned replacement kernel via `kexec`). For an AI intrusion detector, a spike in these tamper counters is a near-zero-false-positive indicator of active post-exploitation.
- **Closed-Loop AI Response with Offline Key Separation**: As Shirudo's `README.md` explicitly notes, `.upatch` programs are small, logically contained units that **both engineers and AI agents can read, generate, and maintain**. This enables a safe closed-loop defense workflow:
  1. An AI incident-response agent queries ClickHouse OTLP tables and correlates a multi-step intrusion chain.
  2. The AI drafts a tighter `sandbox.toml` policy or a targeted `fmod_ret` `.upatch` mitigation.
  3. **Human / Offline Signing Gate**: Because the AI agent does *not* hold the offline **ML-DSA-87** signing key, it hands the candidate patch to a human operator or offline signing HSM (Hardware Security Module) to sign and push via OCI—closing the loop rapidly without granting an AI raw kernel-signing authority.

### More Real-World Use Cases from `upatches/`

- **Credential & Persistence File Watch (`kernel-obs/file-watch.list`)**: Automatically records the executable, cgroup, and credentials of any process opening SSH keys (`id_rsa`, `id_ed25519`, `authorized_keys`), cloud/git/container secrets (`.kube/config`, `.docker/config.json`, `.git-credentials`, `shadow`), or write-access persistence targets (`ld.so.preload`, `crontab`, `cron.d/*`, `modules-load.d/*`)—catching credential theft and persistence early without blocking legitimate ops tools.
- **Container-Escape Early Warning (`userns-unshare-counter`)**: Counts every `unshare()` call requesting a new user namespace via the monotonic OTLP counter `kernel_obs.userns_unshare_calls`. Sudden spikes in unprivileged user-namespace creation are a classic precursor to Linux kernel privilege-escalation and container-escape exploits.
- **Post-Quantum Cryptography Transition (`tls-pqc-kex` & `java-pqc-tls`)**: Protects against *"harvest now, decrypt later"* quantum threats without rewriting legacy applications. `tls-pqc-kex` enforces **ML-KEM** (FIPS 203, e.g., `X25519MLKEM768`) key exchange on `nginx` and Apache `httpd` via eBPF, while `java-pqc-tls` attaches BouncyCastle's `BCJSSE` provider to running JVMs so older JDKs negotiate hybrid post-quantum TLS 1.3 automatically.

---

## 5. Plain-Language Primer: Key Acronyms & Concepts

Shirudo spans kernel internals, post-quantum cryptography, hardware roots of trust, and formal verification. Before walking through the C source code, here is a quick reference for every technical term used throughout this analysis:

| Term / Acronym | What It Means in Shirudo |
| :--- | :--- |
| **`upatch` & `.upatch`** | **Micropatch** — Shirudo's signed, self-contained security patch container (distinct from a full OS kernel reboot or container rebuild). It comes in two forms: **BPF upatches** (eBPF programs for kernel observability, `app-sandbox` isolation, or `fmod_ret` CVE hotpatching) and **Java upatches** (signed Byte Buddy `.jar` agents loaded by configured JVMs). |
| **eBPF & LSM** | **eBPF** (Extended Berkeley Packet Filter) is a safe "plugin engine" inside the Linux kernel: after a built-in safety checker confirms a tiny program cannot crash the OS or loop forever, it runs directly inside the kernel without rebooting. **LSM** (Linux Security Modules) are the kernel's built-in "security checkpoints" placed right before sensitive actions (running a program, opening a file, opening a network socket)—Shirudo plugs its signed rules into those checkpoints to say "allow" or "block" on the spot. |
| **`fmod_ret` & BTF** | **`fmod_ret`** is an eBPF attachment type that can modify kernel function return values (used by Shirudo for live **CVE** [Common Vulnerabilities and Exposures — publicly disclosed security vulnerabilities] hotpatching). **BTF** (BPF Type Format) supplies compact kernel type metadata so eBPF programs are portable across kernel builds. |
| **`bpffs` & `xattr`** | **`bpffs`** is the virtual filesystem where pinned eBPF programs and maps live. **`xattr`** (Extended Attributes) are key-value metadata attached to files/inodes—Shirudo stores `security.bpf.shirudo.payload` on pinned objects. |
| **`initrd`, `dm-verity` & `UKI`** | **`initrd`** (Initial RAM Disk) is the early boot root filesystem. **`dm-verity`** provides transparent read-only block-level integrity checking via a Merkle tree. **`UKI`** (Unified Kernel Image) bundles kernel, `initrd`, and command line into a single **UEFI** (Unified Extensible Firmware Interface — the modern firmware boot standard)-signed binary. |
| **TPM 2.0, `PCR`, `NV Index`, `AK`/`EK`** | **TPM 2.0** is a hardware security chip. **`PCR`** (Platform Configuration Register) stores boot measurements. **`NV Index`** is Non-Volatile storage inside the TPM (Shirudo uses a `TPM2_NT_EXTEND` register at `0x01818E00`). **`EK`** (Endorsement Key) identifies the physical chip; **`AK`** (Attestation Key) signs quotes for remote verifiers. |
| **Software Signing & Private Key / Certificate** | Think of **software signing** like an **anti-counterfeit official seal** stamped onto a program before it leaves the factory. Only the **offline private signing key** (locked away off the server) can stamp a valid seal; the **certificate / public key** is the "seal checker" locked inside the Linux kernel at boot. Before any `.upatch` runs, the kernel checks the seal—if even 1 bit was altered or an attacker (even with `root`) tries to load an unstamped file, the kernel rejects it. |
| **ML-DSA-87 & CMS** | **ML-DSA-87** (Module-Lattice-Based Digital Signature Algorithm, FIPS 204) is a post-quantum signature scheme. **CMS** (Cryptographic Message Syntax, RFC 5652 / PKCS#7) is the DER-encoded container wrapping the detached signature. |
| **OCI, `SBOM`/`SPDX`** | **OCI** (Open Container Initiative) registries distribute signed `.bee` packages and `upatch` trees. **SBOM** (Software Bill of Materials) in **SPDX** (System Package Data Exchange — the open standard format for SBOMs) format inventories every component in a build. |
| **OTLP & UDF** | **OTLP** (OpenTelemetry Protocol) transports keepalive telemetry; **UDF** (User-Defined Function) runs `tpm_quote_check` inside ClickHouse to validate TPM quotes on ingestion. |
| **Lean 4, CBMC, Coccinelle** | **Lean 4** is an interactive theorem prover for formal mathematical proofs; **CBMC** is a Bounded Model Checker for C memory/integer safety; **Coccinelle** is a semantic patch engine for enforcing C coding invariants. |

---

## 6. Architecture & Kernel Foundation

Shirudo's threat model assumes **an adversary can achieve arbitrary `root` code execution after boot**, yet must not be able to load unsigned eBPF programs, tamper with pinned security policies, forge TPM measurements, or spoof remote attestation.

<figure class="mfig">
  <img src="/images/shirudo/architecture.avif" alt="Shirudo system architecture showing the pinned bpf-next kernel, builtin-init early boot sequence, bpf2 and seal LSMs, and userspace CLI" loading="lazy" />
  <figcaption>Figure 4 — Shirudo system architecture: pinned <code>bpf-next</code> kernel foundation, early-boot <code>builtin-init.c</code> sealing, <code>bpf2</code> / <code>seal</code> LSM gates, and userspace control plane. Source: <a href="https://github.com/shirudo-dev/shirudo" target="_blank" rel="noopener noreferrer">shirudo-dev/shirudo</a>.</figcaption>
</figure>

### Pinned `bpf-next` Kernel & Signed-Loader ABI

In `Makefile.config` and `kernel/`, Shirudo pins a specific `bpf-next` commit (`2bf3351c5f89...`) compiled with `CONFIG_LSM="bpf"`, `CONFIG_CRYPTO_MLDSA=y` (in-kernel post-quantum ML-DSA support), and `CONFIG_BPF_FMODRET_SCAN` (scanning loaded `fmod_ret` attachments). The kernel carries the **signed-loader ABI** (Application Binary Interface), which binds an eBPF loader program to its exact map contents and cryptographic signature:

- **`bpf_map.sha` & `bpf_map.excl_prog_sha`**: Ensures the frozen `__loader.map` data and the exclusive loader program instructions match the digest covered by the signature.
- **`bpf_prog_aux.sig`**: Attaches the verified signature state to the kernel's internal program auxiliary structure.
- **`.bpf` keyring (`KEY_SPEC_BPF_KEYRING`)**: A dedicated kernel keyring holding the operator's enrolled ML-DSA-87 DER (Distinguished Encoding Rules) X.509 certificates, sealed against runtime additions.

### The 8 Carried Kernel Patches (`kernel/patches/`)

On top of `bpf-next`, Shirudo carries eight focused kernel patches in `kernel/patches/`:

1. **`0001-cgroup-security-add-task_cgroup_attach-LSM-hook.patch`**: Adds a `task_cgroup_attach` LSM hook so eBPF policies can mediate **cgroup** (Linux control group for process resource isolation) migrations.
2. **`0002-kbuild-drop-a-.0-sublevel-and-the-rc-suffix-from-the.patch`**: Normalizes `KERNELVERSION` by dropping `.0` sublevels and `-rc` suffixes for clean version matching.
3. **`0018-riscv-build-without-LLVM-s-GlobalMerge-pass.patch`**: Disables LLVM's `GlobalMerge` pass on RISC-V builds to avoid relocations incompatible with kernel patching.
4. **`0020-tpm-Let-LSMs-inspect-userspace-commands.patch`**: Introduces the `tpm_command` LSM hook, allowing eBPF LSM programs to inspect and block unauthorized userspace commands sent to `/dev/tpm*`.
5. **`0021-bpf-Read-security.bpf-xattrs-for-LSM-programs-without-the-callers-permission.patch`**: Lets eBPF LSM programs read `security.bpf.*` extended attributes directly without requiring the unprivileged caller to hold read permission.
6. **`0022-bpf-Let-sleepable-LSM-programs-attach-to-the-remaining-inode-hooks.patch`**: Enables sleepable eBPF LSM programs to attach to the remaining **inode** (Virtual File System [VFS] file metadata node) lifecycle hooks.
7. **`0023-bpf-Treat-dentry-d_parent-as-a-trusted-pointer.patch`**: Marks `dentry->d_parent` (where **`dentry`** is a VFS directory entry) as a trusted pointer in the eBPF verifier for safe path-traversal policies.
8. **`0024-mm-Let-LSMs-check-read-only-remote-mm-access-under-CAP_PERFMON.patch`**: Lets LSMs mediate read-only remote **`mm_struct`** (the kernel memory-management descriptor for a process's address space) access (`mm_read_access`) under **`CAP_PERFMON`** (the Linux capability governing performance-monitoring and observability access).

### Early-Boot Sealing Sequence (`builtin-init.c`, `bpf/bpf2.c`, `bpf/seal.c`)

When the system boots (typically inside an `initrd` or `UKI` backed by `dm-verity`), `shirudo init` (`builtin-init.c`) executes a strict, ordered lockdown sequence before untrusted userspace starts:

1. **`preflight_run()`**: Validates kernel config, TPM availability, and mount topology.
2. **Private `bpffs`**: Mounts a private `/run/shirudo/bpffs` instance isolated from general `/sys/fs/bpf` tampering.
3. **`init_bpf_keyring()`**: Enrolls the operator's ML-DSA-87 DER certificates into `KEY_SPEC_BPF_KEYRING` and immediately locks the keyring with `KEYCTL_RESTRICT_KEYRING` so even `root` cannot inject a rogue signing key later.
4. **`seal_label_tree()`**: Populates and seals filesystem/socket policy labels used by `seal.c`.
5. **`lsm_attach()` (`bpf2` + `seal` & `bpf_gates`)**: Attaches the core **`bpf2`** (`bpf/bpf2.c`) and **`seal`** (`bpf/seal.c`) eBPF LSM programs. Crucially, locking down the `bpf()` syscall itself via **`bpf_gates`** happens **last**—after `shirudo init` has finished loading its own core guards—so no subsequent process (even `root`) can load unsigned eBPF programs or bypass `bpffs` pinning rules.
6. **Runtime image, upatches & TPM extend**: Mounts the `dm-verity`-verified runtime image, restores persisted signed `.upatch` packages, and extends the TPM 2.0 NV register with the `shirudo-init` boot event.

<figure class="mfig">
  <img src="/images/shirudo/trust-boundaries.avif" alt="Shirudo trust boundaries separating the offline signing key from untrusted root userspace, kernel eBPF LSM gates, and hardware TPM 2.0" loading="lazy" />
  <figcaption>Figure 5 — Trust boundaries in Shirudo: separating the offline ML-DSA-87 signing authority from untrusted <code>root</code> userspace via kernel keyring sealing, <code>bpf2</code>/<code>seal</code> LSMs, and TPM 2.0 hardware protection. Source: <a href="https://github.com/shirudo-dev/shirudo" target="_blank" rel="noopener noreferrer">shirudo-dev/shirudo</a>.</figcaption>
</figure>

---

## 7. `.upatch` Container, Signed Loader & Built-in Packages

Because `bpf_gates` blocks arbitrary `bpf()` usage after boot, every runtime policy, probe, or hotpatch must arrive inside a signed **`.upatch`** container (`include/shirudo/upatch.h`, `builtin-upatch.c`).

<figure class="mfig">
  <img src="/images/shirudo/upatch-layout.avif" alt="Binary layout of the little-endian .upatch container showing the 360-byte upatch_header, loader instructions, data with SGTR trailer, and detached ML-DSA-87 CMS signature" loading="lazy" />
  <figcaption>Figure 6 — Binary layout of the little-endian <code>.upatch</code> container: 360-byte <code>upatch_header</code> (<code>SHRDUNAP</code>), eBPF loader instructions, signed sections indexed by the <code>SGTR</code> trailer, and detached ML-DSA-87 CMS <code>SignedData</code>. Source: <a href="https://github.com/shirudo-dev/shirudo" target="_blank" rel="noopener noreferrer">shirudo-dev/shirudo</a>.</figcaption>
</figure>

### Binary Format & Anti-Split Trailer (`include/shirudo/upatch.h`)

The `.upatch` file is **little-endian throughout**, capped at **16 MiB**, and opens with a **360-byte `struct upatch_header`** (verified at compile time with `BUILD_BUG_ON(sizeof(struct upatch_header) != 360)`):

```c
#define UPATCH_MAGIC               0x53485244554e4150ULL /* "SHRDUNAP" */
#define UPATCH_SIGNED_TRAILER_MAGIC 0x52544753u          /* "SGTR" le  */
```

Inside the file:
- **`payload_sha256`**: SHA-256 of `insns || data` (distinct from the kernel loader's `excl_prog_hash` over `insns` alone). This digest is stored in the pin `xattr`, recorded in the TPM NV register, and matched during unloads.
- **Detached DER CMS `SignedData`**: A post-quantum **ML-DSA-87** (FIPS 204) signature covering `insns || data`.
- **Signed Sections & `SGTR` Anti-Split Trailer**: Appended to the `data` blob *before* signing—and located via a 16-byte `upatch_signed_trailer` (`SGTR`) at the tail of `data`—so the kernel's signature check covers all metadata without confusing `gen_loader`. Supported section tags include:
  - `NAME` (`UPATCH_SECTION_NAME`): Package target name.
  - `UPGM` (`UPATCH_SECTION_ATTACH`): Program attach metadata.
  - `UNLD` (`UPATCH_SECTION_UNLOAD`): Unload directive specifying target name and expected `payload_sha256`.
  - `DCDB` (`UPATCH_SECTION_DECODERS`): Embedded **Lua decoders** for parsing telemetry events in userspace.
  - `SHPL` (`UPATCH_SECTION_POLICY_LABELS`): Policy label mappings (`struct upatch_policy_label_entry`).
  - `PTYP` (`UPATCH_SECTION_TYPE`) & `JAVA` (`UPATCH_SECTION_JAR`): Payload type discriminator and signed Java agent `.jar`.

### Load & Unload Lifecycle (`builtin-upatch.c`)

1. **BPF Load Path**:
   - Creates and populates `__loader.map` and locks it read-only with **`BPF_MAP_FREEZE`**.
   - Calls `BPF_PROG_LOAD` with **`BPF_PROG_TYPE_SYSCALL`** (a special eBPF program type permitted to invoke `bpf()` map and program setup operations from inside the kernel, generated by `bpf_object__gen_loader()`), passing the detached ML-DSA-87 CMS signature. The kernel verifies the signature against `.bpf` (`KEY_SPEC_BPF_KEYRING`).
   - Executes the verified loader in-kernel via **`BPF_PROG_TEST_RUN`** (`kernel = true`, a kernel-internal test-run primitive used here to run the signed loader once), which instantiates the target maps/programs and attaches them.
   - Pins the resulting links/maps under `/run/shirudo/bpffs`, writes the `security.bpf.shirudo.payload` `xattr`, and extends the TPM NV register with a `shirudo-upatch` event.
2. **BPF Unload Path**:
   - Loads the signed unload directive with **`verify_only = true`**—the kernel verifies the ML-DSA-87 signature **without ever executing the loader**.
   - Performs a **constant-time `xattr` match** against `security.bpf.shirudo.payload`.
   - Extends the TPM NV register with `shirudo-unload` **before** unpinning the objects, guaranteeing an unforgeable audit trail even if a crash occurs mid-teardown.

### Double-Buffered Arenas & Built-in Upatch Packages (`upatches/`)

High-frequency observability packages (such as `upatches/kernel-obs/obs_table.h`) use **double-buffered BPF arena tables** (where a **BPF arena** is a shared memory region mapped directly between eBPF programs and userspace) so readers and writers swap active tables atomically without lock contention. The repository ships concrete, ready-to-build packages under `upatches/`:

| Package | Purpose | Mechanism |
| :--- | :--- | :--- |
| **`kernel-obs`** | Kernel-wide syscall, process, file & network telemetry | eBPF tracepoints/LSM + double-buffered BPF arena (`obs_table.h`) + `DCDB` Lua decoders |
| **`kernel-cve`** | Live hotpatching of kernel vulnerabilities | Signed `fmod_ret` eBPF hooks overriding vulnerable kernel return paths |
| **`app-sandbox`** | Fine-grained application sandboxing | eBPF LSM policies bound to `SHPL` policy labels |
| **`tls-pqc-kex`** | Post-quantum TLS key-exchange enforcement/observation | Kernel-level socket/crypto inspection |
| **`java-watch`**, **`java-sql-inj`**, **`java-pqc-tls`**, **`java-base64`** | **JVM** (Java Virtual Machine) runtime instrumentation & SQL injection / PQC TLS / Base64 guards | Signed `.jar` (`JAVA` section) **Java Agent** (a bytecode instrumentation plugin loaded at JVM startup via **`JAVA_TOOL_OPTIONS`**, an environment variable read automatically by the JVM) in **userspace** (note: Java upatches operate at the JVM userspace boundary, not as a kernel `root` boundary) |

---

## 8. TPM 2.0 Measurement Register, Attestation & Key Management

To prove to a remote verifier that a host booted cleanly and loaded only authorized upatches, Shirudo builds an append-only hardware measurement chain in `builtin-attest.c`, `builtin-keys.c`, `builtin-genkey.c`, and `tools/quote-check/`.

<figure class="mfig">
  <img src="/images/shirudo/attest-evidence.avif" alt="Shirudo TPM 2.0 attestation flow showing PCR 9 nvpcr-init anchor, NV extend index 0x01818E00, opening and closing NV certify, AK quote, and stateless quote-check verification" loading="lazy" />
  <figcaption>Figure 7 — TPM 2.0 measurement and attestation flow: <code>PCR 9</code> <code>nvpcr-init</code> anchor, <code>0x01818E00</code> NV extend register protected by <code>PolicyOR(written, init)</code>, bracketed <code>NV certify</code> + <code>AK</code> quote, and stateless <code>shirudo-quote-check</code> verification. Source: <a href="https://github.com/shirudo-dev/shirudo" target="_blank" rel="noopener noreferrer">shirudo-dev/shirudo</a>.</figcaption>
</figure>

### NV Extend Register `0x01818E00` & `PCR 9` Anchor

Shirudo defines a `TPM2_NT_EXTEND` non-volatile index at **`0x01818E00`** (`NV_INDEX` in `util/paths.h`). Its authorization policy uses **`PolicyOR(written, init)`** combined with **`PolicySigned`** tied to a **per-boot RSA-3072 NV writer key**:

- On boot, **`PCR 9`** records an **`nvpcr-init`** anchor (`nvpcr-init:shirudo:0x1818e00:<hex>`) that closes the `init` branch and binds this boot's NV register instance to the measured boot chain.
- The kernel's `lsm/tpm_command` hook (`0020-tpm-Let-LSMs-inspect-userspace-commands.patch`) prevents unauthorized userspace processes from sending raw TPM extend or undefine commands to `0x01818E00`.
- Every lifecycle transition appends a **domain-tagged SHA-256 event** to both the TPM NV register and `/var/lib/shirudo/eventlog`:
  - `shirudo-init`
  - `shirudo-upatch`
  - `shirudo-unload`
  - `shirudo-tree`
  - `shirudo-key-revoke`

### Bracketed Attestation & Stateless Verification

When `shirudo attest` generates an attestation bundle, it uses an **ECC NIST P-384 Attestation Key (`AK`)** and brackets the quote to prevent race conditions:

1. **Opening `NV certify`**: Certifies the current value of `0x01818E00` before quoting.
2. **TPM Quote**: Quotes the `PCR` bank (including `PCR 9`) with a caller-supplied **nonce** (a one-time random number).
3. **Closing `NV certify`**: Re-certifies `0x01818E00` after the quote—if the opening and closing digests match, no concurrent extend slipped in during attestation.

Operators can run offline **`challenge` / `predict` / `verify`** workflows or pipe evidence through **`shirudo-quote-check`** (`tools/quote-check/`), a stateless streaming verifier that replays `/var/lib/shirudo/eventlog` against the TPM quote and NV certifications.

### Post-Quantum Key Generation & Signed Revocation

- **`shirudo genkey`** (`builtin-genkey.c`): Generates **ML-DSA-87** keypairs and X.509 certificates using **OpenSSL >= 3.5**.
- **Key Revocation** (`builtin-keys.c`): `keys_revoke_image()` processes a signed configuration image to unlink a compromised key, measures a `shirudo-key-revoke` event into the TPM NV register, and purges all active upatches signed by that revoked key.

---

## 9. OCI Delivery, OpenTelemetry Keepalive & Formal Verification

### Pull-Based OCI Delivery & `upatch tree` (`builtin-bpm.c`)

Shirudo packages upatches and runtime assets using a **`Beefile`** manifest compiled by `shirudo bpm build` into a deterministic **`.bee` `ustar` archive** (**`ustar`** is the POSIX standard `tar` archive format, built here with reproducible timestamps, sorted entries, and **SPDX SBOM** metadata). Fleets pull updates from an **OCI** registry via **`bpm-index:stable`** and reconcile an append-only **`upatch tree`**:

- **Target selectors**: Rules match hosts by `kernel_release_prefix`, `architecture`, `kconfig`, and `labels`.
- **Crash-safe recovery**: In-flight tree transitions write a **`pending.json`** journal so an interrupted reboot cleanly reconciles the expected upatch state.

### OTLP Keepalive & ClickHouse UDF (`builtin-status.c`, `tools/backend/`)

Running `shirudo status --otel` turns each host's TPM attestation into a continuous fleet heartbeat:

1. The host signs a keepalive body with a fresh **TPM quote** and sends it over **OTLP HTTP/TLS** (`builtin-status.c`).
2. The backend (`tools/backend/`) evaluates each incoming record with a ClickHouse **`tpm_quote_check` UDF**.
3. Cryptographically valid heartbeats route to **`shirudo.keepalive`**; tampered, replayed, or unattested payloads route directly to **`shirudo.rejected`**.

### Formal Verification & Fuzzing Rigor (`testing/`)

Few security agents back their C and eBPF code with multi-layered formal methods. Shirudo's `testing/` tree integrates four complementary verification pillars:

| Verification Layer | Scope in `testing/` | What It Proves / Catches |
| :--- | :--- | :--- |
| **Lean 4** | **15 modules** (e.g., `TreeSync.lean`), double-checked by `leanchecker` and `nanoda_bin` | Mathematical correctness of `upatch tree` state transitions and reconciliation invariants |
| **CBMC** | **180 bounded model checking harnesses** (**171 active proofs**) | Absence of buffer overflows, integer overflows, and undefined behavior in C parsers and headers |
| **Coccinelle** | **59 semantic patch rules** | Automated enforcement of kernel/userspace C coding invariants and safe API usage |
| **libFuzzer / AFL++** | **34 fuzz targets** | Coverage-guided fuzzing engines feeding mutated/malformed inputs to uncover parser crashes and memory bugs in `.upatch` headers, `SGTR` trailers, `.bee` archives, and event logs |

---

## 10. How to Use Shirudo: Quickstart & End-to-End CLI Workflow

If you want to try Shirudo without provisioning local hardware first, Isovalent hosts a browser-based interactive environment at the [Shirudo Getting Started Lab](https://labs.isovalent.com/#/lab/shirudo-getting-started). To run the full lifecycle locally, Shirudo's [Quickstart](https://docs.shirudo.dev/) boots a local test target VM that enforces the exact same kernel LSM and TPM policies as a production host.

### Prerequisites & Building from Source

The local quickstart requires a Linux host (`x86-64` or `arm64`) with **KVM** (Kernel-based Virtual Machine, Linux's built-in hardware virtualization) readable/writable at `/dev/kvm`, `ulimit -l` set to `unlimited` (so Shirudo can lock sensitive memory pages), Docker or Podman, QEMU, **`swtpm`** (Software TPM, a software-emulated TPM 2.0 device for testing), **`dracut`** (a tool that builds the **`initrd`**—Initial RAM Disk—used during early boot), `jq`, `openssl` (3.5+), and a `clang`/LLVM 23 toolchain with the BPF target at `/usr/bin/clang`. On Ubuntu 24.04, `dracut` 060 also requires one symlink so `systemd-pcrphase-initrd.service` can locate the binary:

```bash
sudo ln -s systemd-pcrextend /usr/lib/systemd/systemd-pcrphase
```

From the root of a `shirudo` checkout, fetch the pinned CI kernel artifact, compile both the target/CLI binary (`shirudo`) and the operator-side signing helper (`shirudo-build`), and add both to your **`PATH`** (the shell's executable search list):

```bash
testing/vm/kernel-artifact.sh fetch
make
make shirudo-build
export PATH="$PWD:$PWD/tools/shirudo-build:$PATH"
```

Keeping signing logic inside `tools/shirudo-build/shirudo-build` ensures that private-key handling code never ships to target machines.

### Booting the Test Target & Verifying Root Separation

Launch a local test VM named `quickstart` (which builds an Ubuntu disk image, a `dm-verity` runtime image, an `initrd` containing `shirudo`, and a throwaway ML-DSA-87 key pair):

```bash
make -C testing vm VM_NAME=quickstart
make -C testing vm-ssh VM_NAME=quickstart
```

Inside the guest shell (`target#`), you can immediately verify that `root` cannot bypass Shirudo's runtime identity check or read its pinned `bpffs` state:

```bash
# Unprivileged copy at /usr/local/bin is denied even as root
/usr/local/bin/shirudo status
# -> shirudo: image state: Permission denied

# Direct access to pinned bpffs files is also blocked
cat /run/shirudo/bpffs/tamper
# -> cat: /run/shirudo/bpffs/tamper: Permission denied

# Only the trusted binary on the dm-verity runtime image (aliased as `shirudo` in vm-ssh) succeeds
cd /workspace/shirudo
shirudo status
shirudo status --show-full
```

`shirudo status` reports `Status: ok` along with conditions (`LsmAttached`, `KeyringSealed`, `ChainIntact`, `UpatchesMeasured`, `TpmMeasured`, `ConfigActive`, `XdpCovered`, `BinariesCovered`, `TreeApplied`) and tamper attempt counters (`LoadNotLoader`, `MapCreate`, `BpfCommand`, `ObjGet`). Passing `--json` outputs machine-readable status, while `--check` exits with `1` if the host is `tampered`. Passing `--show-full` expands the `.bpf` keyring certificates, TPM `0x01818E00` `Chain` anchored in `PCR 9`, and `/var/lib/shirudo/eventlog`.

### Building, Signing, Loading & Attesting a `.upatch`

Back on the **operator host**, locate the generated ML-DSA-87 key directory (kept outside `/workspace/shirudo` so the guest cannot read the private key), compile and sign the sample `testing/fixtures/basic.bpf.c` (`fentry/do_nanosleep`) probe, inspect its `payload_sha256`, and build a matching signed unload directive:

```bash
KEYS=/tmp/shirudo-test-vm-private-$(id -u)/operator-keys/keys
shirudo build testing/fixtures/basic.bpf.c --keys-dir "$KEYS" --vmlinux vendor/linux/vmlinux.h -o basic.upatch
shirudo upatch info basic.upatch
PAYLOAD=$(shirudo upatch info --json basic.upatch | jq -r .payload_sha256)
shirudo build --unload basic --payload-sha256 "$PAYLOAD" --keys-dir "$KEYS" -o basic.unload.upatch
```

Because `/workspace/shirudo` is shared into the guest, switch to the **target shell** to load and verify the signed `.upatch`:

```bash
shirudo upatch load basic.upatch
shirudo upatch list
shirudo status --show-full
```

Loading verifies the signature against the sealed `.bpf` keyring, pins the `fentry` link at `/run/shirudo/bpffs/upatches/basic/link`, extends the TPM measurement register, and archives the `.upatch` under `/var/lib/shirudo/upatches` for restoration on future boots.

To verify the target's state cryptographically from the **operator host**, generate a fresh **`nonce`** (a random one-time challenge value), collect TPM-signed evidence on the **target**, and run `attest predict` + `attest verify` on the **operator host**:

```bash
# 1. Operator host: generate a fresh nonce
NONCE=$(openssl rand -hex 32)
echo "$NONCE"

# 2. Target shell: produce TPM-signed evidence to the shared output directory
shirudo attest --nonce="$NONCE" --output=/mnt/shirudo-out/ev.json

# 3. Operator host: predict expected register state and verify the evidence
EV=build/test-vm/vms/quickstart/result/ev.json
OWN=build/test-vm/host-bundle-bpf-next-verity/fixtures/own.der
shirudo attest predict --cert="$KEYS/cert.der" --cert="$OWN" --event=load:basic="$PAYLOAD"
shirudo attest verify --evidence="$EV" --nonce="$NONCE" --ak-name="$(jq -r .ak.name "$EV")" --expect-chain=<register-after-events>
```

When all signature, PCR, anchor, and eventlog replay checks pass, `shirudo attest verify` prints `verdict: ok` and exits with `0` (`1` on `verdict: fail`).

### Unloading & Stopping the Test VM

Unloading also requires a signed directive matching the loaded `payload_sha256`. On the **target shell**, unload `basic`, confirm the archive is empty, and exit; then stop and clean up the VM on the **operator host**:

```bash
# Target shell
shirudo upatch unload basic.unload.upatch
shirudo upatch list
exit

# Operator host
make -C testing vm-stop VM_NAME=quickstart
make -C testing vm-clean VM_NAME=quickstart
```

Note that unloading does not revert the TPM measurement register—it advances the chain to a third value (which can be predicted by passing both `--event=load:basic="$PAYLOAD"` and `--event=unload:basic="$PAYLOAD"` to `shirudo attest predict`) until the next TPM reset at reboot.

---

## 11. Key Takeaways for Security & Systems Engineers

1. **Kernel-enforced root separation**: By sealing `KEY_SPEC_BPF_KEYRING` and attaching `bpf_gates` last in `builtin-init.c`, Shirudo removes unsigned eBPF loading from `root`'s capabilities—turning an offline ML-DSA-87 key into the true root of policy authority.
2. **Auditability before teardown**: Extending `0x01818E00` *before* unpinning an upatch and bracketing quotes with opening/closing `NV certify` closes classic TOCTOU (Time-of-Check to Time-of-Use) gaps in runtime attestation.
3. **Verification as a first-class artifact**: Shipping 15 Lean 4 modules alongside 171 active CBMC proofs, 59 Coccinelle rules, and 34 fuzz targets sets a high bar for open-source runtime security tooling.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/shirudo-dev/shirudo" target="_blank" rel="noopener noreferrer">shirudo-dev/shirudo (GitHub Repository)</a> · <a href="https://openai.com/index/introducing-shirudo/" target="_blank" rel="noopener noreferrer">Introducing Shirudo (OpenAI)</a> · <a href="https://isovalent.com/blog/post/cisco-openai-shirudo/" target="_blank" rel="noopener noreferrer">Cisco and OpenAI Introduce Shirudo (Isovalent)</a> · <a href="https://docs.shirudo.dev/" target="_blank" rel="noopener noreferrer">Shirudo Documentation (docs.shirudo.dev)</a></p>
