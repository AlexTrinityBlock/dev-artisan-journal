---
title: "Multi-Agent Sandboxing in a Single 512 MB Linux Container: Landlock, Multi-UID, and the No-New-Privileges Trap"
description: "How to isolate multiple users' AI Agents inside a single low-RAM Linux container without nested VMs—comparing Landlock LSM, in-process UID drops, bubblewrap/nsjail, chroot, and MicroVMs, plus a practical 512 MB blueprint."
pubDate: 2026-12-07T17:27:08+01:00
category: "Systems"
tags: ["AI Agents", "Linux", "Sandboxing", "Landlock", "Containers", "Security"]
keywords: ["Container Sandbox", "Linux Security", "Landlock LSM", "Multi-Agent Isolation", "cgroups v2", "seccomp-BPF", "PR_SET_NO_NEW_PRIVS", "Agentic AI", "Platform Engineer", "AI Infrastructure"]
featured: false
author: "Alex.Hsiao"
readTime: "10 min read"
cardImage: ./cover.webp
cardImageAlt: "Editorial diagram comparing low-RAM multi-agent sandboxing layers inside a single Linux container: cgroups v2, per-tenant UID drops, PR_SET_NO_NEW_PRIVS, Landlock LSM, and seccomp-BPF"
---

Imagine you are running an AI Agent platform on a lean 512 MB VPS—or inside a single PaaS container where you do not get nested Docker or `/dev/kvm`. Several users connect at the same time, and each user's AI Agent needs to run shell commands, inspect files, and write code. If you only have **one** Linux container and a few hundred megabytes of RAM, how do you stop User A's Agent from reading User B's workspace, snooping on environment variables, or fork-bombing the entire host?

<p class="mfig-source-note"><strong>Primary Kernel &amp; Tooling References:</strong> <a href="https://docs.kernel.org/userspace-api/landlock.html">Landlock: unprivileged access control — The Linux Kernel documentation</a> · <a href="https://docs.kernel.org/userspace-api/no_new_privs.html">No New Privileges Flag — The Linux Kernel documentation</a> · <a href="https://docs.kernel.org/admin-guide/cgroup-v2.html">Control Group v2 — The Linux Kernel documentation</a> · <a href="https://github.com/containers/bubblewrap">containers/bubblewrap</a> · <a href="https://github.com/google/nsjail">google/nsjail</a> · <a href="https://docs.docker.com/engine/security/seccomp/">Seccomp security profiles for Docker</a></p>

Most cloud tutorials answer this by saying *"just spin up a container or MicroVM per user."* That advice works great on a 64 GB bare-metal node, and falls apart immediately on a 512 MB single-container budget.

## 1. The Low-RAM Multi-Agent Dilemma

Think of a 512 MB container like a studio apartment with ten roommates. You cannot build ten separate brick houses inside a studio apartment—you would run out of floor space before the first wall went up. Instead, you need lightweight locks on drawers, clear room dividers, and house rules enforced by the building itself.

When you run multiple AI Agents inside a single Linux container:

- **One kernel, shared memory budget:** The container runtime (Docker, containerd, or Kubernetes) already gave you one PID namespace, one network namespace, and one memory ceiling. Every megabyte spent on sandbox overhead is a megabyte stolen from your Agent workers and language runtimes.
- **Per-user containers or MicroVMs do not fit:** A MicroVM (like Firecracker) or user-space kernel (like gVisor) typically costs **20 MB to 120+ MB of RAM per sandbox** before your Agent even runs `python` or `node`. On 512 MB of total RAM, three idle sandboxes can push you straight into the OOM killer—and `/dev/kvm` is rarely exposed inside an unprivileged PaaS container anyway.
- **Traditional `chroot` is not a lock:** Classic Unix `chroot` changes where `/` points for path lookups, not what the kernel lets a process touch. Worse, using `mount --bind` or `chroot` inside a container often requires `CAP_SYS_ADMIN` or `CAP_SYS_CHROOT`, which either fails in hardened containers or punches a hole straight out of the sandbox.

To solve this cleanly, we need kernel-enforced isolation that costs **close to 0 MB of extra RAM** and works *inside* a single container.

<figure class="mfig">
<img src="/images/multi-agent-low-ram-container-sandbox/svg01-low-ram-sandbox-spectrum.svg" alt="Comparison table of single-host isolation mechanisms for low-RAM containers, comparing Per-UID plus Landlock plus seccomp plus cgroups v2, bubblewrap or nsjail, chroot plus mount bind, and Firecracker or gVisor or Kata across RAM overhead, kernel requirements, and filesystem or process isolation" width="960" height="480" loading="lazy" />
<figcaption>FIG 01 // Single-host isolation spectrum for low-RAM containers: kernel-enforced Landlock + Per-UID + seccomp + cgroups v2 adds ~0 MB per agent, whereas MicroVMs require 20–120+ MB and host virtualization.</figcaption>
</figure>

## 2. Mechanism 1 — Landlock LSM (The Kernel's Unprivileged "Invisible Fence")

If `chroot` is a painted line on the floor, **Landlock** (introduced in Linux 5.13) is an invisible laser fence enforced directly by the Linux Security Modules (LSM) hook layer inside the kernel.

The magic of Landlock is that **any unprivileged process can sandbox itself**—no `root`, no `CAP_SYS_ADMIN`, no mount namespaces, and **~0 MB of extra memory overhead**. Once a process activates a Landlock ruleset, that ruleset is inherited by every child process it spawns (`fork`/`execve`) and **cannot be removed or relaxed** for the lifetime of those processes.

### How Landlock Works in Three Syscalls

Landlock follows a simple, strict allowlist model using three syscalls:

1. **`landlock_create_ruleset()`**: Declare which access rights your sandbox will restrict (for example, `LANDLOCK_ACCESS_FS_READ_FILE`, `LANDLOCK_ACCESS_FS_WRITE_FILE`, `LANDLOCK_ACCESS_FS_EXECUTE`). Any right you declare in `handled_access_fs` is **denied by default** unless explicitly allowed by a rule.
2. **`landlock_add_rule()`**: Attach `LANDLOCK_RULE_PATH_BENEATH` rules to open directory file descriptors—for example, allowing read-only access to `/usr` and `/lib`, and read-write access *only* to `/work/user_a`.
3. **`landlock_restrict_self()`**: Lock the ruleset onto the current thread (and all future children). Before calling this, the process **must** set `prctl(PR_SET_NO_NEW_PRIVS, 1, 0, 0, 0)` so it cannot gain privileges later via a setuid binary.

```c
// Minimal Landlock self-sandbox pattern (error checks omitted for brevity)
prctl(PR_SET_NO_NEW_PRIVS, 1, 0, 0, 0);

struct landlock_ruleset_attr attr = {
    .handled_access_fs = LANDLOCK_ACCESS_FS_READ_FILE |
                         LANDLOCK_ACCESS_FS_READ_DIR  |
                         LANDLOCK_ACCESS_FS_WRITE_FILE |
                         LANDLOCK_ACCESS_FS_MAKE_REG  |
                         LANDLOCK_ACCESS_FS_EXECUTE,
};
int ruleset_fd = landlock_create_ruleset(&attr, sizeof(attr), 0);

// Allow read-write only inside the tenant's workspace; read-only for /usr
add_path_rule(ruleset_fd, "/work/user_a", LANDLOCK_ACCESS_FS_READ_FILE |
              LANDLOCK_ACCESS_FS_READ_DIR | LANDLOCK_ACCESS_FS_WRITE_FILE |
              LANDLOCK_ACCESS_FS_MAKE_REG | LANDLOCK_ACCESS_FS_EXECUTE);
add_path_rule(ruleset_fd, "/usr", LANDLOCK_ACCESS_FS_READ_FILE |
              LANDLOCK_ACCESS_FS_READ_DIR | LANDLOCK_ACCESS_FS_EXECUTE);

landlock_restrict_self(ruleset_fd, 0);
close(ruleset_fd);
execve("/bin/sh", argv, envp);
```

### Landlock ABI Evolution (v1 to v7)

Because Landlock is versioned by kernel ABI, a well-written supervisor queries the running kernel's ABI version (`LANDLOCK_CREATE_RULESET_VERSION`) and gracefully enables the features available:

- **ABI v1 (Linux 5.13):** Core filesystem path-beneath access control.
- **ABI v4 (Linux 6.7):** Adds **TCP network sandboxing** (`LANDLOCK_ACCESS_NET_BIND_TCP` and `LANDLOCK_ACCESS_NET_CONNECT_TCP`), letting you block an Agent from opening arbitrary outbound TCP connections or binding local ports without needing network namespaces.
- **ABI v6 (Linux 6.12) & v7 (Linux 6.15+):** Adds **IPC scoping** (`LANDLOCK_SCOPE_SIGNAL` and `LANDLOCK_SCOPE_ABSTRACT_UNIX_SOCKET`), preventing a sandboxed Agent from sending signals to or connecting to abstract Unix sockets owned by processes *outside* its Landlock domain—and newer audit/logging refinements in v7.

### What Landlock *Cannot* Isolate Alone

Landlock is a surgical filesystem (and, on newer kernels, TCP/IPC) access-control layer—not a full container:

- **No `/proc` PID hiding by itself:** If `/proc` is mounted normally without `hidepid=2`, an Agent can still *list* process directories if `/proc` is in its read allowlist (though DAC permissions and Landlock still block reading another UID's private files, and ABI v6 scopes signals).
- **No RAM or fork-bomb limits:** Landlock does not stop `while true; do : & done` or a 2 GB `malloc()`. You still need **cgroups v2** (`memory.max`, `pids.max`).
- **No general syscall filtering:** Landlock does not block dangerous non-filesystem syscalls like `ptrace`, `bpf`, or `io_uring`—that is **seccomp-BPF**'s job.

## 3. Mechanism 2 — Multi-UID (`CAP_SETUID`/`CAP_SETGID`) & The `no-new-privileges` Trap

Assigning a dedicated Linux UID/GID to each user (`10001` for User A, `10002` for User B) with `0700` home directories gives you rock-solid Discretionary Access Control (DAC) at **0 MB RAM cost**. The kernel already enforces UID boundaries on files, signals, `ptrace`, and `/proc/<pid>` ownership.

Here is where many teams accidentally shoot themselves in the foot: **how they switch to that UID.**

### The Trap: Using `su` or `sudo` Inside the Container

Suppose your supervisor process runs as an unprivileged user—or you run `su -s /bin/sh user_a -c "..."` or `sudo -u user_a` to launch an Agent.

To let `su` or `sudo` switch UIDs, the binary relies on the **setuid-root** bit. That only works if the container allows privilege escalation—meaning you had to *disable* `--security-opt=no-new-privileges` in Docker/Kubernetes.

Once `no-new-privileges` is off:

1. Your Agent spawns with `PR_SET_NO_NEW_PRIVS = 0`.
2. Any leftover setuid binary or file capability anywhere in the container image (think `su`, `mount`, `chsh`, or a misconfigured utility) becomes a live privilege-escalation target.
3. If a prompt-injected Agent exploits a setuid binary back to `UID 0`, **every tenant's `0700` directory in the container is wide open**.

<figure class="mfig">
<img src="/images/multi-agent-low-ram-container-sandbox/svg02-uid-no-new-privs-trap.svg" alt="Side-by-side diagram contrasting the setuid wrapper trap using su or sudo with PR_SET_NO_NEW_PRIVS disabled versus the safe In-Process Supervisor Drop and Re-arm pattern using CAP_SETUID, fork, setgid, setuid, PR_SET_NO_NEW_PRIVS equals 1, Landlock, and seccomp" width="960" height="480" loading="lazy" />
<figcaption>FIG 02 // The no-new-privileges trap: external setuid wrappers force you to leave the escalation gate open, whereas an in-process supervisor drop seals PR_SET_NO_NEW_PRIVS=1 before execve().</figcaption>
</figure>

### The Safe Pattern: In-Process Supervisor Drop + Re-arm

Instead of shelling out to `su` or `sudo`, let your **Supervisor process** hold `CAP_SETUID` and `CAP_SETGID` (or start as container `root` and drop everything else) and perform the UID transition **in-process** after `fork()`:

```python
# Conceptual supervisor worker launch (Python / C-style syscalls)
pid = os.fork()
if pid == 0:
    # 1. Drop group & user identity inside the forked child
    os.setgid(tenant_gid)
    os.setuid(tenant_uid)

    # 2. Permanently lock down privilege escalation BEFORE execve()
    prctl(PR_SET_NO_NEW_PRIVS, 1, 0, 0, 0)

    # 3. Install Landlock FS/net ruleset + seccomp-BPF syscall filter
    install_landlock(tenant_workdir)
    install_seccomp_filter()

    # 4. Replace process image with the Agent command inside 0700 workdir
    os.chdir(tenant_workdir)
    os.execve("/bin/sh", ["sh", "-c", agent_cmd], clean_env)
```

Notice why this order matters:

- `setgid()` and `setuid()` happen **before** `PR_SET_NO_NEW_PRIVS` is armed, so the supervisor needs no external `su`/`sudo` binary at all.
- Once `PR_SET_NO_NEW_PRIVS=1` is set, **neither the Agent nor any child it spawns can ever regain `UID 0`**, even if a setuid binary exists on disk.
- Landlock and seccomp-BPF are applied *after* dropping UID and *before* `execve()`, locking the Agent inside its `0700` directory with zero ambient capabilities.

## 4. Mechanism 3 — `bubblewrap` (`bwrap`) & `nsjail`

What if you *do* want each Agent to see its own clean root filesystem (`/`), its own `/tmp`, and its own PID 1 tree—without running a heavy container daemon?

That is what **`bubblewrap` (`bwrap`)** and **`nsjail`** were built for. Both are daemonless, single-binary Linux sandboxes that combine user namespaces (`CLONE_NEWUSER`), mount namespaces (`CLONE_NEWNS`), PID namespaces (`CLONE_NEWPID`), and seccomp-BPF at roughly **1–5 MB of RAM per invocation**.

```sh
# Example: running an Agent command inside bubblewrap on a permissive host
bwrap \
  --ro-bind /usr /usr \
  --ro-bind /lib /lib \
  --ro-bind /lib64 /lib64 \
  --bind /work/user_a /work \
  --tmpfs /tmp \
  --proc /proc \
  --dev /dev \
  --unshare-pid --unshare-uts --unshare-ipc \
  --die-with-parent \
  --chdir /work \
  /bin/sh -c "python3 agent_task.py"
```

### Why `bwrap` and `nsjail` Often Fail Inside Docker / Kubernetes

If you drop `bwrap` or `nsjail` into a standard cloud container, there is a high chance you will immediately hit:

```text
bwrap: Creating new namespace failed: Operation not permitted
```

Three layers inside modern container platforms routinely block nested user/mount namespaces:

1. **Docker / containerd's default seccomp profile:** Without `CAP_SYS_ADMIN`, creating a mount or PID namespace requires `CLONE_NEWUSER`, and default container seccomp profiles or `unshare`/`clone` restrictions frequently block nested namespace creation in unprivileged containers.
2. **Ubuntu 24.04+ AppArmor `restrict_unprivileged_userns`:** Modern Ubuntu hosts enable `kernel.apparmor_restrict_unprivileged_userns=1` by default, blocking unprivileged processes from creating user namespaces unless explicitly exempted by an AppArmor profile.
3. **Masked `/proc` paths:** Container runtimes mask `/proc/kcore`, `/proc/acpi`, and `/proc/sysrq-trigger` with read-only mounts; `bwrap` attempting to remount `/proc` inside a nested mount namespace can trip over overmount restrictions.

**Takeaway:** `bwrap` and `nsjail` are fantastic *if* you control the host kernel/AppArmor/seccomp policy (or run directly on a bare-metal/VM Linux host). If your code must run inside a locked-down PaaS or Kubernetes pod where `CLONE_NEWUSER` is denied, **Per-UID + Landlock + seccomp-BPF** works without needing nested namespaces at all.

## 5. Other Schemes Compared (`chroot` / `mount --bind` vs. MicroVMs)

Let's put the rest of the ecosystem side-by-side so you can see exactly where each approach breaks down or shines:

| Mechanism | Extra RAM / Agent | Root / Kernel Needs | FS & PID Isolation | Why It Fits or Fails on a 512 MB Single Container |
| :--- | :--- | :--- | :--- | :--- |
| **Per-UID + Landlock + seccomp + cgroups v2** | **~0 MB** | `CAP_SETUID`/`GID` (or unprivileged Landlock); Linux 5.13+ | Strong (`0700` DAC + FS allowlist + syscall filter + RAM/PID cap) | **Best fit.** Shared kernel & page cache; works inside locked-down containers without nested namespaces. |
| **`bubblewrap` / `nsjail`** | **~1–5 MB** | `CLONE_NEWUSER` (often blocked in Docker/K8s/Ubuntu 24.04+) | Full (private mount/PID/IPC namespaces + seccomp) | **Great on permissive hosts;** frequently hits `EPERM` inside managed containers. |
| **`chroot` + `mount --bind`** | **~0 MB** | `CAP_SYS_CHROOT` + `CAP_SYS_ADMIN` | Weak (breakable without userns/pivot_root) | **Avoid.** Not a security boundary; `CAP_SYS_ADMIN` weakens container isolation. |
| **gVisor (`runsc`)** | **~15–40 MB** | Container runtime integration (`runsc`) | Strong (user-space kernel syscall interception) | **Too heavy** for per-user nesting inside one 512 MB container; meant as a pod/container runtime. |
| **Firecracker / Kata Containers** | **~20–120+ MB** | `/dev/kvm` hardware virtualization | Strongest (dedicated guest kernel per VM) | **Wrong tier.** Requires KVM and dedicated guest RAM; cannot nest inside a standard container. |

Notice the pattern: **`chroot` is too weak**, **MicroVMs and gVisor are too heavy (and need host runtime/KVM access)**, and **`bwrap`/`nsjail` sit right in the middle**—awesome when user namespaces are allowed, blocked when they aren't.

## 6. The Practical Blueprint: Defense in Depth on 512 MB

If you are building a multi-user AI Agent runner inside a single 512 MB Linux container, combine **five lightweight kernel primitives** into one clean stack:

<figure class="mfig">
<img src="/images/multi-agent-low-ram-container-sandbox/svg03-single-container-blueprint.svg" alt="Architecture blueprint of a single 512 MB Linux container hosting isolated User A and User B AI Agent cells under a PID 1 Supervisor with cgroups v2 memory.max and pids.max, per-tenant UID 0700 workspaces, PR_SET_NO_NEW_PRIVS=1, Landlock FS allowlists, and seccomp-BPF syscall filtering" width="960" height="480" loading="lazy" />
<figcaption>FIG 03 // Single-container multi-user Agent blueprint: cgroups v2 caps total RAM and PIDs, while the Supervisor isolates each tenant cell via UID, PR_SET_NO_NEW_PRIVS=1, Landlock, and seccomp-BPF.</figcaption>
</figure>

1. **cgroups v2 Resource Ceilings (`memory.max`, `pids.max`):** Put each tenant's worker subtree in its own cgroup (e.g., `memory.max = 128M`, `pids.max = 32`). One runaway Agent hits its own ceiling instead of OOM-killing every other user in the 512 MB container.
2. **Per-Tenant UID/GID + `0700` Workspace:** Create `/work/u_<id>` owned by `uid:gid` with mode `0700`. Even before Landlock runs, the kernel's DAC layer blocks cross-tenant file reads, `ptrace`, and signals.
3. **In-Process `setgid()`/`setuid()` + `PR_SET_NO_NEW_PRIVS=1`:** Never shell out to `su` or `sudo`. Drop identity inside the forked child and immediately arm `PR_SET_NO_NEW_PRIVS` so leftover setuid binaries become harmless.
4. **Landlock LSM Allowlist:** Restrict each Agent to read-write inside `/work/u_<id>` and read-only on `/usr`, `/lib`, and `/bin` (plus ABI v4 TCP rules and ABI v6 IPC scoping if your kernel supports them).
5. **seccomp-BPF Syscall Filter:** Apply a tight seccomp profile blocking high-risk syscalls (`ptrace`, `mount`, `bpf`, `kexec_load`, `init_module`, `io_uring_setup`) so an Agent cannot probe kernel attack surface. *(And if your host permits `CLONE_NEWUSER`, you can optionally wrap step 4–5 in `bwrap` or `nsjail` for a private `/proc` and mount view too.)*

You do not need 4 GB of RAM or nested VMs to run multi-user AI Agents safely. With cgroups v2, in-process UID drops, `PR_SET_NO_NEW_PRIVS`, Landlock, and seccomp-BPF, the Linux kernel already gives you a **~0 MB sandbox** that fits comfortably inside a single 512 MB container.

<p class="mfig-source-note"><strong>Canonical References:</strong> <a href="https://docs.kernel.org/userspace-api/landlock.html">Landlock: unprivileged access control — The Linux Kernel documentation</a> · <a href="https://docs.kernel.org/userspace-api/no_new_privs.html">No New Privileges Flag — The Linux Kernel documentation</a> · <a href="https://docs.kernel.org/admin-guide/cgroup-v2.html">Control Group v2 — The Linux Kernel documentation</a> · <a href="https://github.com/containers/bubblewrap">containers/bubblewrap</a> · <a href="https://github.com/google/nsjail">google/nsjail</a> · <a href="https://docs.docker.com/engine/security/seccomp/">Seccomp security profiles for Docker</a></p>
