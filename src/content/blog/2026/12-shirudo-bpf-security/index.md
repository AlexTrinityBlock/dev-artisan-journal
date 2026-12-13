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

**Shirudo** (`shirudo-dev/shirudo`), jointly introduced by **OpenAI** and **Cisco** (including Cisco's Isovalent eBPF engineering team), is an open-source Linux runtime security platform designed to enforce kernel-level observability, hotpatching, and mandatory access control even when an attacker or rogue workload obtains **`root` privileges**—as long as they do not hold the operator's offline signing key (a cryptographic "official seal" kept off the server so attackers cannot forge valid security updates). Rather than trusting traditional mutable userspace daemons (normal background processes like a Python/FastAPI server) or unsigned kernel modules, Shirudo anchors trust in a pinned Linux kernel (the OS's privileged core referee) with **eBPF** (Extended Berkeley Packet Filter—think of it as a safe, built-in "plugin engine" inside the Linux kernel that lets verified mini-programs observe or block system behavior without rebooting or crashing the OS) program signing, seals the `bpf()` system call during early boot, packages runtime policies into post-quantum (**PQC**, Post-Quantum Cryptography) **ML-DSA-87** signed **`.upatch`** containers (micropatches: tiny, self-contained signed security patch bundles—typically tens of kilobytes—carrying eBPF kernel policies, live CVE hotpatches, or Java Agent rules that can be loaded and unloaded without rebooting), records every state transition into a **TPM 2.0** (Trusted Platform Module 2.0—a hardware notary chip soldered onto the motherboard) measurement register, and verifies fleet health through stateless cryptographic attestation and formal proofs.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/shirudo-dev/shirudo" target="_blank" rel="noopener noreferrer">shirudo-dev/shirudo</a> · <a href="https://openai.com/index/introducing-shirudo/" target="_blank" rel="noopener noreferrer">Introducing Shirudo (OpenAI)</a> · <a href="https://isovalent.com/blog/post/cisco-openai-shirudo/" target="_blank" rel="noopener noreferrer">Cisco and OpenAI Introduce Shirudo (Isovalent)</a> · <a href="https://docs.shirudo.dev/" target="_blank" rel="noopener noreferrer">Shirudo Documentation (docs.shirudo.dev)</a></p>

<figure class="mfig">
  <img src="/images/shirudo/how-it-works.avif" alt="High-level operational flow of Shirudo from signed .upatch build and ML-DSA-87 verification to kernel eBPF enforcement and TPM 2.0 attestation" loading="lazy" />
  <figcaption>Figure 1 — End-to-end operational flow of Shirudo: offline ML-DSA-87 signing, kernel keyring verification, eBPF LSM enforcement, and TPM 2.0 measurement attestation. Source: <a href="https://github.com/shirudo-dev/shirudo" target="_blank" rel="noopener noreferrer">shirudo-dev/shirudo</a>.</figcaption>
</figure>

> **30-Second Plain-Language Primer (Before You Dive In):**
> 1. **What are eBPF & LSM?** Think of the Linux kernel as an **airport control tower**. **eBPF** is a hot-swappable, Verifier-checked safety microchip that runs inside the kernel without rebooting or crashing the OS, and **LSM** (Linux Security Modules) are standardized security turnstiles at sensitive kernel doorways (`execve`, `open`, `connect`) where eBPF chips decide *Allow* or *Deny*. *(Details in Section 5.)*
> 2. **What is a `.upatch` "container"? (Not Docker!)** It is **not** a Docker runtime container (a running process/filesystem sandbox). It is a **sealed, tamper-evident armored courier parcel**—a static single binary file (≤ 16 MiB, like a `.zip` or `.mp4` file container) bundling the patch payload and its ML-DSA-87 cryptographic seal. *(Details in Section 7.)*
> 3. **If even `root` can't load unsigned eBPF, who loads the first one—and why can't a virus?** Normal users cannot load eBPF (`CAP_BPF` required), though on traditional Linux a compromised `root` *can* load malicious eBPF freely. In Shirudo, **`shirudo init` (PID 1)** runs *first* from a read-only, hardware-verified boot image (`UEFI Secure Boot` + `dm-verity`), enrolls the public keyring, attaches `bpf2`/`seal` guards, and **locks `bpf_gates` as the final step** before any app or `root` shell starts—so afterward, even `root` (or a virus holding `root`) cannot load unsigned eBPF (`-EPERM`). *(Details in Section 6.)*

---

## 1. What Is Shirudo Actually Used For? (4 Real-World Scenarios & Built-in `upatches`)

Before diving into C kernel patches and binary headers, it helps to answer a simple question: **what concrete problems does Shirudo solve in production?** According to `README.md`, Shirudo targets four real-world operational scenarios:

1. **Runtime Security & Tamper-Proof Observability (`kernel-obs`)**: Track process execution, network activity, DNS answers, and privilege escalations across Linux hosts. Even if an attacker compromises a service and gains **`root`**, they cannot unload or blind the signed eBPF sensors.
2. **Zero-Reboot Live Mitigations (`kernel-cve`, `java-sql-inj`, `java-base64`, `java-pqc-tls`, `tls-pqc-kex`)**: Block vulnerable kernel code paths on the fly via eBPF `fmod_ret` (an eBPF hook that acts like `@unittest.mock.patch`, returning an error before a buggy kernel function executes) without rebooting servers, or protect running Java/JVM services with signed Java agent upatches (such as SQL injection guards, Base64 native-stub guards, and post-quantum TLS).
3. **Container, Kubernetes Pod & LLM Agent Sandboxing (`app-sandbox`)**: Enforce kernel-level sandboxing and least-privilege boundaries around containers, Kubernetes Pods, and autonomous AI/LLM agents—restricting what they can execute, which networks they can reach, and which files they can modify.
4. **Embedded / Edge Fleet Delivery & Compliance Proof**: Push tiny signed `.upatch` packages over OCI registries to embedded or edge devices with slow OS release cycles, and verify via **TPM 2.0** attestation that every machine in the fleet is actually running the intended protections.

### Built-in `upatches/` Catalog: What Each Package Solves

The repository ships eight ready-to-build packages under `upatches/` (plus `test/` fixtures). Here is what each package actually does:

| Package (`upatches/`) | Boundary | Real-World Problem It Solves |
| :--- | :--- | :--- |
| **`kernel-obs`** | Kernel (observe-only) | Tracks executed programs, network peers/volumes, listeners, DNS answers, privilege transitions, credential/persistence file access, and `unshare()` user-namespace calls (`userns-unshare-counter`, tracking isolated UID sandboxes—like Linux's `venv` for user permissions). |
| **`kernel-cve`** | Kernel (`fmod_ret` / detector) | Delivers live kernel vulnerability detectors and blocks (e.g., `CVE-2025-71093` e1000 TBI, `CVE-2026-31675` netem, `CVE-2026-63984` RPL, and `CVE-2026-31431` `AF_ALG` / `alg_splice` block—where `AF_ALG` is Linux's socket-based kernel crypto interface) without rebooting. |
| **`app-sandbox`** | Kernel (eBPF LSM) | Locks applications to allowed executables, networks, and writable paths (ships Apache httpd & PHP-FPM policies mitigating PHP2Shell `CVE-2026-109618` / `CVE-2026-109619` post-exploitation). |
| **`tls-pqc-kex`** | Kernel (OpenSSL probe) | Attaches a **`uprobe`** (a userspace function hook) to OpenSSL's C engine (`libssl.so.3`, the shared library underneath Python's `ssl` module) so nginx and Apache httpd require TLS 1.3 with **ML-KEM** (post-quantum key exchange, e.g., `X25519MLKEM768`, `SecP256r1MLKEM768`, `SecP384r1MLKEM1024`, or `MLKEM512/768/1024`), blocking classical-only handshakes. |
| **`java-sql-inj`** | JVM userspace (`-javaagent`) | **Byte Buddy** agent (runtime bytecode rewriting, like monkey-patching or AST import hooks in Python) that instruments **JDBC `Statement`** calls (`execute`, `executeQuery`, `executeUpdate`—Java's equivalent of `cursor.execute(sql)`) and throws `SecurityException` on structural SQL injections (such as quote-before-comment or `OR 1=1`). |
| **`java-pqc-tls`** | JVM userspace (`-javaagent`) | Registers BouncyCastle's **`BCJSSE`** TLS provider (analogous to swapping Python's built-in `ssl` module for `cryptography`/OpenSSL) so **JVMs** (Java Virtual Machines—Java's runtime, like CPython) lacking native PQC groups negotiate hybrid `X25519MLKEM768` TLS key exchange. |
| **`java-base64`** | JVM userspace (`-javaagent`) | **JDK Class-File API** agent guarding `java.util.Base64$Decoder.decode0` against the **x64 AVX-512 tail-underflow** bug (`CVE-2026-114938`)—where a CPU vector instruction writes past the end of a destination buffer, like a C extension overflowing a `bytearray`. |
| **`java-watch`** | Kernel/Proc (observe-only) | Lists running JVMs (`libjvm.so` mappings—the JVM's core C engine, like `libpython.so`) and reports which sealed `/run/shirudo-java/*.jar` agents each opened—exposing unpatched JVMs (started early, in containers, or missing `JAVA_TOOL_OPTIONS`). |

### Why Are Half of the Built-in `upatches/` for Java?

Shirudo does not favor Java because of language preference—it comes down to **two practical facts**:

1. **Kernel eBPF cannot see inside a JVM's Java logic**: Bugs like SQL injection inside a `Statement`, Base64 parsing overflows, or TLS cipher choices happen inside **Java method calls** inside the JVM. To the Linux kernel, that just looks like a `java` process sending bytes over a TCP socket—eBPF cannot read Java method arguments or rewrite JDBC checks.
2. **Java already has a built-in "no-recompile plugin hook" (`-javaagent`)**: Unlike Python, Go, or C++, Java lets operations teams attach a signed `.jar` agent via `JAVA_TOOL_OPTIONS` at JVM startup (conceptually similar to setting `PYTHONPATH` + `sitecustomize.py` to auto-run a hook before `main()`) without editing or recompiling legacy enterprise apps.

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

1. **Label once, inherit everywhere**: `Beefile` `[[upatches.policy]]` tags the agent executable with a **policy bit** (an `enum.IntFlag`-style bitmask like `0x4`) stored in the `security.bpf.shirudo.policy` **extended attribute** (`xattr`—extra key-value metadata attached directly to a file, like `file.__dict__`). The moment the agent starts, it enters the sandbox—and **every child process or helper script it spawns automatically inherits the same sandbox policy bit**.
2. **Enforce three strict boundaries in `sandbox.toml`**:
   - **`exec`**: An allowlist of executables the agent is permitted to run (e.g., only its own runtime or a dedicated `mcp-tools` policy). Shells like `/bin/bash` or `/usr/bin/curl` are not labeled, so they cannot start.
   - **`network`**: A **CIDR** (Classless Inter-Domain Routing—an IP range notation such as `10.0.0.0/8`) allowlist restricting outbound connections to `@localnet` or an explicit LLM API proxy IP, while blocking all **raw and packet sockets** (low-level sockets that bypass normal TCP/UDP, akin to crafting raw packets instead of using `urllib` or `socket.SOCK_STREAM`).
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

When the prompt-injected agent attempts its three attack steps, the kernel eBPF LSM hooks (`app-sandbox.bpf.c`) immediately intercept each **syscall** (the userspace-to-kernel border crossed by Python calls) and reject it with `-EACCES` (*Permission denied*—which Python surfaces as `PermissionError`), while `bpf_gates` blocks any `root` attempt to unload the policy with `-EPERM` (*Operation not permitted*):

- `execve("/bin/bash", ...)` (what `subprocess.run()` calls under the hood) or `execve("/usr/bin/curl", ...)` → **blocked** (unlabeled binary not in `exec`).
- `connect()` to `198.51.100.42:443` (what `socket.connect()` calls) → **blocked** (outside `@llm_proxy` CIDR).
- `open(".bashrc", O_WRONLY)` (what `open(".bashrc", "w")` calls) or `create("backdoor.sh")` → **blocked** (matches `deny.write` / `deny.create`), and any `bpf()` unload attempt → **`-EPERM`**.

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
- **High-Confidence Tamper & Integrity Signals**: Shirudo tracks specific evasion and memory-scraping attempts—such as `ptrace` (process debugging/injection, like attaching `pdb` to another running process), `/proc/<pid>/mem` and `process_vm_readv` (reading another process's RAM directly), `DevMem` (`/dev/mem` raw physical memory access), and `KexecSignature` (attempts to hot-swap the running Linux kernel via `kexec` without a full reboot). For an AI intrusion detector, a spike in these tamper counters is a near-zero-false-positive indicator of active post-exploitation.
- **Closed-Loop AI Response with Offline Key Separation**: As Shirudo's `README.md` explicitly notes, `.upatch` programs are small, logically contained units that **both engineers and AI agents can read, generate, and maintain**. This enables a safe closed-loop defense workflow:
  1. An AI incident-response agent queries ClickHouse OTLP tables and correlates a multi-step intrusion chain.
  2. The AI drafts a tighter `sandbox.toml` policy or a targeted `fmod_ret` `.upatch` mitigation.
  3. **Human / Offline Signing Gate**: Because the AI agent does *not* hold the offline **ML-DSA-87** signing key, it hands the candidate patch to a human operator or offline signing **HSM** (Hardware Security Module—like a tamper-resistant, server-grade YubiKey locked in a vault) to sign and push via OCI—closing the loop rapidly without granting an AI raw kernel-signing authority.

### More Real-World Use Cases from `upatches/`

- **Credential & Persistence File Watch (`kernel-obs/file-watch.list`)**: Automatically records the executable, cgroup, and credentials of any process opening SSH keys (`id_rsa`, `id_ed25519`, `authorized_keys`), cloud/git/container secrets (`.kube/config`, `.docker/config.json`, `.git-credentials`, `shadow`), or write-access persistence targets (`ld.so.preload`—the C dynamic linker's equivalent of `sitecustomize.py` that preloads code into every process—plus `crontab`, `cron.d/*`, `modules-load.d/*`)—catching credential theft and persistence early without blocking legitimate ops tools.
- **Container-Escape Early Warning (`userns-unshare-counter`)**: Counts every `unshare()` call requesting a new **user namespace** (an isolated UID sandbox, like a `venv` for Linux user permissions) via the monotonic OTLP counter `kernel_obs.userns_unshare_calls`. Sudden spikes in unprivileged user-namespace creation are a classic precursor to Linux kernel privilege-escalation and container-escape exploits.
- **Post-Quantum Cryptography Transition (`tls-pqc-kex` & `java-pqc-tls`)**: Protects against *"harvest now, decrypt later"* quantum threats without rewriting legacy applications. `tls-pqc-kex` enforces **ML-KEM** (FIPS 203, e.g., `X25519MLKEM768`—post-quantum key exchange for TLS handshakes, distinct from ML-DSA-87 signatures) on `nginx` and Apache `httpd` via eBPF `uprobe`, while `java-pqc-tls` attaches BouncyCastle's `BCJSSE` provider to running JVMs so older JDKs negotiate hybrid post-quantum TLS 1.3 automatically.

---

## 5. Plain-Language Primer: Key Acronyms & Python Mental Models

Shirudo spans kernel internals, Java/JVM instrumentation, post-quantum cryptography, hardware roots of trust, and formal verification. If you primarily write Python, the diagram and reference table below map every technical term to a familiar Python or everyday mental model before we dive into the C source code:

<figure class="mfig">
  <img src="/images/shirudo/userspace-kernel-border.avif" alt="Mental-model diagram for Python developers showing userspace (Python, root, JVM -javaagent) separated by the syscall border from the Linux kernel (LSM, bpf_gates, bpffs) and hardware TPM 2.0" loading="lazy" />
  <figcaption>Figure 4 — Mental-model map for Python developers: where Python apps, <code>root</code>, and JVM <code>-javaagent</code> live in userspace, what happens at the <code>syscall</code> border, and how kernel eBPF LSM gates, <code>bpffs</code>, and hardware TPM 2.0 sit below <code>root</code>. Source: <a href="https://github.com/shirudo-dev/shirudo" target="_blank" rel="noopener noreferrer">shirudo-dev/shirudo</a>.</figcaption>
</figure>

### Everyday Analogy: What Are eBPF and LSM, Really?

If you haven't worked on OS internals, **eBPF** and **LSM** can sound like opaque kernel jargon. Here is an everyday airport analogy that makes both crystal clear:

- **Why the kernel needs a safe plugin mechanism**: Think of the Linux kernel as an **airport's central security & air-traffic control tower**. In the past, adding a new security check meant either shutting down and rebuilding the entire airport (recompiling and rebooting the kernel) or plugging in an unverified raw kernel module where a single buggy line crashes the entire OS (**Kernel Panic**).
- **What eBPF is (*Extended Berkeley Packet Filter*)**: Think of **eBPF** as a **hot-swappable, safety-inspected microchip** for that control tower. Before the kernel accepts an eBPF program, an internal **Verifier** (a strict QA inspector) checks every instruction to guarantee **no infinite loops** and **no out-of-bounds memory access**—so it can observe or block actions inside the kernel at native speed **without rebooting and without crashing the machine**. *(Historically, it started as a simple network "Packet Filter" and was later "Extended" to watch processes, files, syscalls, and functions.)*
- **What LSM is (*Linux Security Modules*)**: Think of **LSM** as **standardized security checkpoints / turnstiles** already built into every sensitive doorway inside the kernel ("about to run a program," "about to open a file," "about to open a network socket"). Traditionally, only monolithic rule engines (like SELinux or AppArmor) plugged into those turnstiles. **eBPF LSM** lets Shirudo snap signed eBPF microchips directly onto those turnstiles—so the instant an attacker or hijacked AI Agent tries to open `.env` or spawn `bash`, the turnstile freezes the action and asks the eBPF chip *"Allow or Deny?"*, blocking it on the spot even if the caller holds `root`.

| Term / Acronym | Python / Everyday Mental Model & Role in Shirudo |
| :--- | :--- |
| **Userspace vs. Kernel & `syscall` border** | **Userspace** is where your `FastAPI` app, Python scripts, and even `root` shells run; the **Linux kernel** is the OS's privileged referee. Every OS action crosses the **`syscall` border**: `subprocess.run()` → `execve()`, `socket.connect()` → `connect()`, `open(..., "w")` → `open(..., O_WRONLY)`. Kernel rejections (`-EACCES` / `-EPERM`) surface in Python as `PermissionError`. |
| **`upatch` & `.upatch`** | **Micropatch** — Shirudo's signed, self-contained security patch **file container** (*not* a Docker/OCI runtime container with isolated processes/namespaces—think of a `.zip` or `.mp4` file container, or a **sealed armored courier parcel**). Simply a static binary file (max 16 MiB) bundling **BPF upatches** (kernel eBPF rules/hotpatches) or **Java upatches** (signed Byte Buddy `.jar` agents loaded by JVMs) with their ML-DSA-87 seal, applied without OS reboots or container rebuilds. |
| **eBPF & LSM** | **eBPF** (originating from network *Packet Filter*) is a **hot-swappable, safety-inspected microchip** for the kernel's control tower—its built-in **Verifier** proves no infinite loops or out-of-bounds memory access before loading, so it never crashes the OS. **LSM** (Linux Security Modules) are the **standardized security turnstiles** at sensitive kernel doorways (exec, file open, socket). **eBPF LSM** snaps signed eBPF chips onto those turnstiles to allow or deny actions on the spot, even against `root`. |
| **`fmod_ret`, `fentry`, `uprobe` & BTF** | **`fmod_ret`** acts like `@unittest.mock.patch` inside the kernel, returning an error before a buggy kernel function runs (for live **CVE** hotpatching). **`fentry`** hooks right at kernel function entry; **`uprobe`** hooks userspace C functions (e.g., `libssl.so.3`, the C engine under Python's `ssl`). **BTF** provides `.pyi`-like type stubs for kernel structs so eBPF code stays portable across kernel builds. |
| **`bpffs` pinning, `xattr`, `inode`, `dentry` & policy bit** | **`bpffs`** is the virtual filesystem where eBPF programs/maps are **pinned** so they aren't garbage-collected when the CLI exits. **`xattr`** is `file.__dict__`-style key-value metadata attached to a file's **`inode`** (its unique OS file record), while **`dentry`** is the directory entry (like `pathlib.Path`). A **policy bit** (like `enum.IntFlag`, e.g., `0x4`) is inherited by all child processes. |
| **`unshare()`, `userns`, `BPF_MAP_FREEZE` & `BPF Arena`** | **`unshare()` / `userns`** creates an isolated Linux UID namespace—like a `venv` for user permissions. **`BPF_MAP_FREEZE`** locks a loaded eBPF map read-only (like `types.MappingProxyType`). A **double-buffered `BPF Arena`** is a lockless `mmap` A/B buffer swap between kernel and userspace. |
| **JVM, `-javaagent`, `Byte Buddy` & `BCJSSE`** | **JVM / `libjvm.so`** is Java's runtime engine (analogous to CPython / `libpython.so`). **`-javaagent` + `JAVA_TOOL_OPTIONS`** works like `PYTHONPATH` + `sitecustomize.py`, auto-loading a plugin at startup. **Byte Buddy / JDK Class-File API** rewrites bytecode at load time (like monkey-patching or AST import hooks), **`JDBC Statement`** is Java's `cursor.execute(sql)`, and **`BCJSSE`/`JSSE`** are TLS providers (like `cryptography` vs. built-in `ssl`). |
| **`initrd`, `dm-verity`, `Merkle tree` & `UKI`** | **`initrd`** is the tiny temporary root filesystem loaded into RAM at early boot. **`dm-verity`** verifies every read-only disk block against a **Merkle tree** (a hash tree like Git's commit/tree hashes). **`UKI`** bundles kernel, `initrd`, and cmdline into a single **UEFI Secure Boot** firmware-signed binary. |
| **TPM 2.0, `PCR`, `NV Index`, `EK`/`AK`, `Nonce` & `TOCTOU`** | **TPM 2.0** is a hardware notary chip soldered onto the motherboard. **`PCR`** and **`NV Index`** (`0x01818E00`) are append-only hash chains (you can only hash-extend forward, never erase). **`EK`** is the chip's factory passport; **`AK`** signs a **`Quote`** (notarized state snapshot) with a **`Nonce`** (`secrets.token_hex(32)`). **Bracketed Attestation** checks the NV register before and after the quote—like a notarized balance check preventing **`TOCTOU`** (Time-of-Check to Time-of-Use) race conditions. |
| **Software Signing, `ML-DSA-87`, `ML-KEM`, `DER`, `CMS` & `HSM`** | **Software signing** is an anti-counterfeit official seal stamped by an offline private key (guarded in an **HSM**, a server-grade YubiKey) and checked by a boot-locked kernel certificate. **ML-DSA-87** (FIPS 204) is a post-quantum *signature* (wrapped in binary **`DER`** / **`CMS SignedData`**, vs. `.pem` text); **ML-KEM** (FIPS 203) is post-quantum *TLS key exchange*. Constant-time checks (`hmac.compare_digest()`) prevent timing leaks. |
| **OCI, `ustar`, `SBOM`/`SPDX`, `OTLP` & `UDF`** | **OCI** is a generic artifact registry (like PyPI/Docker Hub for signed bundles); **`ustar`** is standard `tar` (`tarfile`), packed deterministically with an **SPDX SBOM** (standardized dependency manifest like `uv.lock`). **`OTLP`** (`opentelemetry-python` wire protocol) streams heartbeats to ClickHouse, where a **`UDF`** runs `tpm_quote_check` on ingest. |
| **Lean 4, CBMC, Coccinelle & `libFuzzer`** | **Lean 4** proves state-machine math; **CBMC** checks C code for memory/integer overflows; **Coccinelle** is an AST-like semantic linter/rewriter for C; **`libFuzzer` / AFL++** hammers parsers with mutated inputs (like Hypothesis on steroids) to catch crashes. |

---

## 6. Architecture & Kernel Foundation

Shirudo's threat model assumes **an adversary can achieve arbitrary `root` code execution after boot**, yet must not be able to load unsigned eBPF programs, tamper with pinned security policies, forge TPM measurements, or spoof remote attestation.

<figure class="mfig">
  <img src="/images/shirudo/architecture.avif" alt="Shirudo system architecture showing the pinned bpf-next kernel, builtin-init early boot sequence, bpf2 and seal LSMs, and userspace CLI" loading="lazy" />
  <figcaption>Figure 5 — Shirudo system architecture: pinned <code>bpf-next</code> kernel foundation, early-boot <code>builtin-init.c</code> sealing, <code>bpf2</code> / <code>seal</code> LSM gates, and userspace control plane. Source: <a href="https://github.com/shirudo-dev/shirudo" target="_blank" rel="noopener noreferrer">shirudo-dev/shirudo</a>.</figcaption>
</figure>

### Pinned `bpf-next` Kernel & Signed-Loader ABI

In `Makefile.config` and `kernel/`, Shirudo pins a specific `bpf-next` commit (`2bf3351c5f89...`) compiled with `CONFIG_LSM="bpf"`, `CONFIG_CRYPTO_MLDSA=y` (in-kernel post-quantum ML-DSA support), and `CONFIG_BPF_FMODRET_SCAN` (scanning loaded `fmod_ret` attachments). The kernel carries the **signed-loader ABI** (Application Binary Interface—the exact binary-level struct contract between compiled eBPF loaders and the kernel, akin to C-extension binary compatibility), which binds an eBPF loader program to its exact map contents and cryptographic signature:

- **`bpf_map.sha` & `bpf_map.excl_prog_sha`**: Ensures the frozen `__loader.map` data and the exclusive loader program instructions match the digest covered by the signature.
- **`bpf_prog_aux.sig`**: Attaches the verified signature state to the kernel's internal program auxiliary structure.
- **`.bpf` keyring (`KEY_SPEC_BPF_KEYRING`)**: A dedicated kernel keyring holding the operator's enrolled ML-DSA-87 **DER** (Distinguished Encoding Rules—compact binary certificate format, as opposed to Base64 `.pem` text) X.509 certificates, sealed against runtime additions.

### The 8 Carried Kernel Patches (`kernel/patches/`)

On top of `bpf-next`, Shirudo carries eight focused kernel patches in `kernel/patches/`:

1. **`0001-cgroup-security-add-task_cgroup_attach-LSM-hook.patch`**: Adds a `task_cgroup_attach` LSM hook so eBPF policies can mediate **cgroup** (Linux control group for process resource isolation) migrations.
2. **`0002-kbuild-drop-a-.0-sublevel-and-the-rc-suffix-from-the.patch`**: Normalizes `KERNELVERSION` by dropping `.0` sublevels and `-rc` suffixes for clean version matching.
3. **`0018-riscv-build-without-LLVM-s-GlobalMerge-pass.patch`**: Disables LLVM's `GlobalMerge` pass on RISC-V builds to avoid relocations incompatible with kernel patching.
4. **`0020-tpm-Let-LSMs-inspect-userspace-commands.patch`**: Introduces the `tpm_command` LSM hook, allowing eBPF LSM programs to inspect and block unauthorized userspace commands sent to `/dev/tpm*`.
5. **`0021-bpf-Read-security.bpf-xattrs-for-LSM-programs-without-the-callers-permission.patch`**: Lets eBPF LSM programs read `security.bpf.*` extended attributes directly without requiring the unprivileged caller to hold read permission.
6. **`0022-bpf-Let-sleepable-LSM-programs-attach-to-the-remaining-inode-hooks.patch`**: Enables **sleepable** eBPF LSM programs (analogous to `async` hooks that are allowed to pause/wait for memory allocation or I/O) to attach to the remaining **inode** (Virtual File System [VFS] unique file metadata record) lifecycle hooks.
7. **`0023-bpf-Treat-dentry-d_parent-as-a-trusted-pointer.patch`**: Marks `dentry->d_parent` (where **`dentry`** is a VFS directory entry, analogous to `pathlib.Path` mapping a name to an inode) as a trusted pointer in the eBPF verifier for safe path-traversal policies.
8. **`0024-mm-Let-LSMs-check-read-only-remote-mm-access-under-CAP_PERFMON.patch`**: Lets LSMs mediate read-only remote **`mm_struct`** (the kernel memory-map object for a process's address space) access (`mm_read_access`) under **`CAP_PERFMON`** (the Linux capability granting performance-monitoring/profiling access without full `root`).

### Early-Boot Sealing Sequence (`builtin-init.c`, `bpf/bpf2.c`, `bpf/seal.c`)

When the system boots (typically inside an `initrd` or `UKI` backed by `dm-verity`), `shirudo init` (`builtin-init.c`) executes a strict, ordered lockdown sequence before untrusted userspace starts:

1. **`preflight_run()`**: Validates kernel config, TPM availability, and mount topology.
2. **Private `bpffs`**: Mounts a private `/run/shirudo/bpffs` instance isolated from general `/sys/fs/bpf` tampering (pinning eBPF objects here keeps them alive after the CLI exits, preventing automatic garbage collection).
3. **`init_bpf_keyring()`**: Enrolls the operator's ML-DSA-87 DER certificates into `KEY_SPEC_BPF_KEYRING` and immediately locks the keyring with `KEYCTL_RESTRICT_KEYRING` so even `root` cannot inject a rogue signing key later.
4. **`seal_label_tree()`**: Populates and seals filesystem/socket policy labels used by `seal.c`.
5. **`lsm_attach()` (`bpf2` + `seal` & `bpf_gates`)**: Attaches the core **`bpf2`** (`bpf/bpf2.c`) and **`seal`** (`bpf/seal.c`) eBPF LSM programs. Crucially, locking down the `bpf()` syscall itself via **`bpf_gates`** happens **last**—after `shirudo init` has finished loading its own core guards—so no subsequent process (even `root`) can load unsigned eBPF programs or bypass `bpffs` pinning rules.
6. **Runtime image, upatches & TPM extend**: Mounts the `dm-verity`-verified runtime image, restores persisted signed `.upatch` packages, and extends the TPM 2.0 NV register with the `shirudo-init` boot event.

<figure class="mfig">
  <img src="/images/shirudo/trust-boundaries.avif" alt="Shirudo trust boundaries separating the offline signing key from untrusted root userspace, kernel eBPF LSM gates, and hardware TPM 2.0" loading="lazy" />
  <figcaption>Figure 6 — Trust boundaries in Shirudo: separating the offline ML-DSA-87 signing authority from untrusted <code>root</code> userspace via kernel keyring sealing, <code>bpf2</code>/<code>seal</code> LSMs, and TPM 2.0 hardware protection. Source: <a href="https://github.com/shirudo-dev/shirudo" target="_blank" rel="noopener noreferrer">shirudo-dev/shirudo</a>.</figcaption>
</figure>

> **The Chicken-and-Egg Q&A — "If even `root` cannot load unsigned eBPF, who loads the very first eBPF—and why can't a virus just load eBPF whenever it wants?"**
> 1. **Can a virus load eBPF anytime on normal Linux?** Ordinary users cannot (`kernel.unprivileged_bpf_disabled=1`; loading requires `CAP_BPF` or `root`). **However**, on traditional Linux, once a virus or attacker escalates to `root`, they *can* load malicious eBPF freely.
> 2. **Who loads the very first eBPF in Shirudo?** Not a post-boot `root` shell—it is `shirudo init` (`builtin-init.c`), running as **PID 1** from a **read-only, hardware-verified boot image** (`UEFI Secure Boot` + `dm-verity`-checked `initrd`/`UKI`) *before* any app, network service, or `root` login ever starts. It enrolls the `.bpf` keyring, attaches the `bpf2` & `seal` LSM guards, and **locks the `bpf_gates` door behind it as the very last step**.
> 3. **How do admins update eBPF afterward?** Post-boot, `bpf_gates` rejects unsigned `bpf()` calls even from `root` (`-EPERM`). Admins must sign a `.upatch` parcel with the offline ML-DSA-87 private key—the kernel verifies the cryptographic seal against the boot-locked public keyring, so a virus holding `root` still cannot forge or load malicious eBPF.

---

## 7. `.upatch` Container, Signed Loader & Built-in Packages

Because `bpf_gates` blocks arbitrary `bpf()` usage after boot, every runtime policy, probe, or hotpatch must arrive inside a signed **`.upatch`** container (`include/shirudo/upatch.h`, `builtin-upatch.c`).

> **Clarification — `.upatch` is NOT a Docker Container:** Don't confuse the word *"container"* here with a **Docker/OCI runtime container** (an isolated Linux process and filesystem sandbox built on namespaces and `cgroups`).
> - **Docker Container** = a **running, furnished studio apartment (or shipping container)** with its own isolated processes, filesystem, and CPU/RAM limits.
> - **`.upatch` Container** = a **sealed, tamper-evident armored courier parcel** (a *file container*, just like `.zip` or `.mp4`): it is simply a static single binary file (max 16 MiB) that bundles eBPF bytecode or a Java `.jar`, metadata sections, and a detached ML-DSA-87 cryptographic seal. Even when distributed via an OCI registry (like Docker Hub or GHCR), it is only using those warehouse shelves to ship the parcel—the kernel opens the seal, verifies the signature, and applies the patch directly without ever spinning up a Docker container.

<figure class="mfig">
  <img src="/images/shirudo/upatch-layout.avif" alt="Binary layout of the little-endian .upatch container showing the 360-byte upatch_header, loader instructions, data with SGTR trailer, and detached ML-DSA-87 CMS signature" loading="lazy" />
  <figcaption>Figure 7 — Binary layout of the little-endian <code>.upatch</code> container: 360-byte <code>upatch_header</code> (<code>SHRDUNAP</code>), eBPF loader instructions, signed sections indexed by the <code>SGTR</code> trailer, and detached ML-DSA-87 CMS <code>SignedData</code>. Source: <a href="https://github.com/shirudo-dev/shirudo" target="_blank" rel="noopener noreferrer">shirudo-dev/shirudo</a>.</figcaption>
</figure>

### Binary Format & Anti-Split Trailer (`include/shirudo/upatch.h`)

The `.upatch` file is **little-endian throughout** (least-significant byte first, like `struct.pack("<Q", ...)` in Python), capped at **16 MiB**, and opens with a **360-byte `struct upatch_header`** (verified at compile time with `BUILD_BUG_ON(sizeof(struct upatch_header) != 360)`—a compile-time `assert` that fails the build if the struct size drifts):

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

<figure class="mfig">
  <img src="/images/shirudo/upatch-signed-lifecycle.avif" alt="Lifecycle diagram of a signed .upatch showing BPF_MAP_FREEZE, BPF_PROG_TYPE_SYSCALL verification, BPF_PROG_TEST_RUN execution, bpffs pinning, TPM NV extend, and bracketed attestation" loading="lazy" />
  <figcaption>Figure 8 — Signed <code>.upatch</code> load, unload, and bracketed attestation lifecycle: freezing <code>__loader.map</code>, verifying ML-DSA-87 in-kernel, running via <code>BPF_PROG_TEST_RUN</code>, pinning in <code>bpffs</code>, and extending TPM <code>0x01818E00</code> before unpinning. Source: <a href="https://github.com/shirudo-dev/shirudo" target="_blank" rel="noopener noreferrer">shirudo-dev/shirudo</a>.</figcaption>
</figure>

1. **BPF Load Path**:
   - Creates and populates `__loader.map` and locks it read-only with **`BPF_MAP_FREEZE`** (like wrapping a Python `dict` in `types.MappingProxyType` so it cannot be mutated after loading).
   - Calls `BPF_PROG_LOAD` with **`BPF_PROG_TYPE_SYSCALL`** (a special eBPF program type permitted to invoke `bpf()` map and program setup operations from inside the kernel, generated by `bpf_object__gen_loader()`), passing the detached ML-DSA-87 **CMS `SignedData`** signature. The kernel verifies the signature against `.bpf` (`KEY_SPEC_BPF_KEYRING`).
   - Executes the verified loader in-kernel via **`BPF_PROG_TEST_RUN`** (`kernel = true`, a kernel-internal test-run primitive repurposed here to run the signed loader once), which instantiates the target maps/programs and attaches them.
   - Pins the resulting links/maps under `/run/shirudo/bpffs` (preventing GC when the CLI exits), writes the `security.bpf.shirudo.payload` `xattr`, and extends the TPM NV register with a `shirudo-upatch` event.
2. **BPF Unload Path**:
   - Loads the signed unload directive with **`verify_only = true`**—the kernel verifies the ML-DSA-87 signature **without ever executing the loader**.
   - Performs a **constant-time `xattr` match** (like `hmac.compare_digest()`, preventing timing side-channels) against `security.bpf.shirudo.payload`.
   - Extends the TPM NV register with `shirudo-unload` **before** unpinning the objects, guaranteeing an unforgeable audit trail even if a crash occurs mid-teardown.

### Double-Buffered Arenas & Built-in Upatch Packages (`upatches/`)

High-frequency observability packages (such as `upatches/kernel-obs/obs_table.h`) use **lockless double-buffered BPF arena tables** (where a **BPF arena** is a shared memory region mapped directly between eBPF programs and userspace—like an `mmap` A/B buffer swap where the kernel writes to buffer A while userspace reads buffer B, then swaps atomically with zero lock contention). The repository ships concrete, ready-to-build packages under `upatches/`:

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
  <figcaption>Figure 9 — TPM 2.0 measurement and attestation flow: <code>PCR 9</code> <code>nvpcr-init</code> anchor, <code>0x01818E00</code> NV extend register protected by <code>PolicyOR(written, init)</code>, bracketed <code>NV certify</code> + <code>AK</code> quote, and stateless <code>shirudo-quote-check</code> verification. Source: <a href="https://github.com/shirudo-dev/shirudo" target="_blank" rel="noopener noreferrer">shirudo-dev/shirudo</a>.</figcaption>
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

When `shirudo attest` generates an attestation bundle, it uses an **ECC NIST P-384 Attestation Key (`AK`)** and **brackets** the quote (like a before-and-after notarized bank balance check) to prevent **TOCTOU** race conditions:

1. **Opening `NV certify`**: Certifies the current value of `0x01818E00` before quoting.
2. **TPM Quote**: Quotes the `PCR` bank (including `PCR 9`) with a caller-supplied **nonce** (a one-time random number, like `secrets.token_hex(32)`).
3. **Closing `NV certify`**: Re-certifies `0x01818E00` after the quote—if the opening and closing digests match, no concurrent extend slipped in during attestation.

Operators can run offline **`challenge` / `predict` / `verify`** workflows or pipe evidence through **`shirudo-quote-check`** (`tools/quote-check/`), a **stateless streaming verifier** (it verifies the quote and replays `/var/lib/shirudo/eventlog` from scratch using only the bundle, without needing a database of past host state).

### Post-Quantum Key Generation & Signed Revocation

- **`shirudo genkey`** (`builtin-genkey.c`): Generates **ML-DSA-87** keypairs and X.509 certificates using **OpenSSL >= 3.5**.
- **Key Revocation** (`builtin-keys.c`): `keys_revoke_image()` processes a signed configuration image to unlink a compromised key, measures a `shirudo-key-revoke` event into the TPM NV register, and purges all active upatches signed by that revoked key.

---

## 9. OCI Delivery, OpenTelemetry Keepalive & Formal Verification

### Pull-Based OCI Delivery & `upatch tree` (`builtin-bpm.c`)

Shirudo packages upatches and runtime assets using a **`Beefile`** manifest compiled by `shirudo bpm build` into a **deterministic `.bee` `ustar` archive** (**`ustar`** is the POSIX standard `tar` archive format—like Python's `tarfile` module—built deterministically for byte-for-byte identical output with reproducible timestamps, sorted entries, and **SPDX SBOM** metadata, analogous to a standardized `uv.lock`). Fleets pull updates from an **OCI** registry (a generic artifact store, like PyPI or Docker Hub for signed bundles) via **`bpm-index:stable`** and reconcile an append-only **`upatch tree`**:

- **Target selectors**: Rules match hosts by `kernel_release_prefix`, `architecture`, `kconfig`, and `labels`.
- **Crash-safe recovery**: In-flight tree transitions write a **`pending.json`** journal (a write-ahead log / WAL) so an interrupted reboot cleanly reconciles the expected upatch state.

### OTLP Keepalive & ClickHouse UDF (`builtin-status.c`, `tools/backend/`)

Running `shirudo status --otel` turns each host's TPM attestation into a continuous fleet heartbeat:

1. The host signs a keepalive body with a fresh **TPM quote** and sends it over **OTLP HTTP/TLS** (`builtin-status.c`, the same wire protocol used by `opentelemetry-python`).
2. The backend (`tools/backend/`) evaluates each incoming record with a ClickHouse **`tpm_quote_check` UDF** (a custom verification function running inside the ClickHouse analytics DB on ingest).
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

The local quickstart requires a Linux host (`x86-64` or `arm64`) with **KVM** (Kernel-based Virtual Machine, Linux's built-in hardware virtualization) readable/writable at `/dev/kvm`, `ulimit -l` set to `unlimited` (so Shirudo can lock sensitive RAM pages and prevent them from swapping to disk), Docker or Podman, **QEMU** (the open-source VM emulator), **`swtpm`** (Software TPM—a mock software TPM 2.0 device for testing, like `moto` mocking AWS in Python tests), **`dracut`** (a tool that packs the **`initrd`**—Initial RAM Disk—used during early boot), `jq`, `openssl` (3.5+), and a `clang`/LLVM 23 toolchain with the BPF target at `/usr/bin/clang`. On Ubuntu 24.04, `dracut` 060 also requires one symlink so `systemd-pcrphase-initrd.service` can locate the binary:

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
