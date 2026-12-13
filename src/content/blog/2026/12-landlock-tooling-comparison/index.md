---
title: "5 Landlock & Linux Sandboxing Tools Compared for Python and Container Workloads"
description: "A practical comparison of landrun, the landlock PyPI package, kernel sandboxer.c, rust-landlock, and minijail/nsjail—covering ABI coverage, container footprint, AppArmor userns restrictions, and what Python teams should pick in production."
pubDate: 2026-12-07T17:45:04+01:00
category: "Systems"
tags: ["Landlock", "Linux", "Sandboxing", "Python", "Rust", "Containers"]
keywords: ["Landlock LSM", "Linux Security", "Container Sandbox", "landrun", "nsjail", "minijail", "Python Sandboxing", "AppArmor", "Security Engineer", "Platform Engineer"]
featured: false
author: "Alex.Hsiao"
readTime: "8 min read"
cardImage: "./cover.webp"
cardImageAlt: "Editorial comparison matrix of five Landlock and Linux sandboxing tools for Python and container workloads"
---

When a Python service inside a Docker or Kubernetes container needs to run an untrusted subprocess—such as a document converter, archive extractor, or agent-generated script—standard container isolation is often too coarse. Every worker inside the same container shares the same filesystem mounts, environment variables, and loopback network unless you apply a per-process sandbox right before `execve()`.

Linux **Landlock** (`landlock_create_ruleset`, `landlock_add_rule`, `landlock_restrict_self`) solves this cleanly by letting an unprivileged process restrict its own future filesystem and network access with zero root privileges and zero new namespaces. The real question for engineering teams is not whether to use Landlock, but **which userspace tool or library to ship**. Below is a practical breakdown of the five options teams reach for most often—and how they behave inside real Python container stacks.

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://docs.kernel.org/userspace-api/landlock.html" target="_blank" rel="noopener noreferrer">Landlock: unprivileged access control — The Linux Kernel documentation</a> · <a href="https://github.com/Zouuup/landrun" target="_blank" rel="noopener noreferrer">Zouuup/landrun</a> · <a href="https://pypi.org/project/landlock/" target="_blank" rel="noopener noreferrer">landlock · PyPI</a> · <a href="https://git.kernel.org/pub/scm/linux/kernel/git/torvalds/linux.git/tree/samples/landlock/sandboxer.c" target="_blank" rel="noopener noreferrer">samples/landlock/sandboxer.c — Linux kernel source</a> · <a href="https://github.com/landlock-lsm/rust-landlock" target="_blank" rel="noopener noreferrer">landlock-lsm/rust-landlock</a> · <a href="https://google.github.io/minijail/" target="_blank" rel="noopener noreferrer">Minijail</a> · <a href="https://github.com/google/nsjail" target="_blank" rel="noopener noreferrer">google/nsjail</a></p>

---

## 1. Side-by-Side Comparison

Before diving into the nuances of each tool, here is how all five options compare across runtime model, Landlock ABI coverage, container image footprint, AppArmor user-namespace compatibility, and production fit.

| Tool | Type / Language | ABI / Scope | Extra Image Footprint | AppArmor `userns` Impact | Best Fit |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`landrun`** | CLI wrapper (Go) | Landlock ABI v1–v11 (via `go-landlock`) | ~6 MB static binary | **None** (no `CLONE_NEWUSER`) | Production Python/container services wrapping subprocesses |
| **`landlock` (PyPI)** | In-process Python library | ABI v1–v3, v5 (missing v4, v6, v7) | Negligible (~KB pure Python) | **None** | Quick prototypes or simple FS-only rules on older ABIs |
| **`sandboxer`** | C sample (`sandboxer.c`) | Tracks kernel tree sample (env-var driven) | Compiled C binary (manual build) | **None** | Verifying kernel Landlock support in CI or debugging |
| **`landlock` (Rust crate)** | In-process Rust crate (`0.4.8`) | ABI v1–v10 (`BestEffort` / `HardRequirement`) | Rust toolchain / PyO3 `.so` or helper bin | **None** | Rust services, or Python teams willing to ship a Rust helper |
| **`minijail` / `nsjail`** | Namespace & seccomp jail (C/C++) | `CLONE_NEW*` namespaces + seccomp-BPF | ~1–3 MB + shared libs / build deps | **Blocked (`EACCES`)** when unprivileged `userns` is restricted | Full VM-lite/namespace isolation on hosts permitting `userns` |

<figure class="mfig-frame"><img src="/images/landlock-tooling-comparison/svg01-landlock-ecosystem-matrix.svg" alt="Landlock and Linux jail tooling ecosystem matrix comparing landrun, landlock PyPI, sandboxer.c, rust-landlock, and minijail or nsjail" width="960" height="480" loading="eager" /><figcaption>FIG 01 // Ecosystem matrix comparing runtime model, Landlock ABI coverage, container footprint, user-namespace requirements, and production fit across the five sandboxing tools.</figcaption></figure>

---

## 2. The 5 Tools in Detail

### 1. `landrun` (Go CLI)

`landrun` (`Zouuup/landrun`) is a standalone Go CLI wrapper built on top of `go-landlock`, supporting Landlock up to **ABI v11** with automatic best-effort degradation when running on older host kernels. Instead of modifying your Python application's process state, you invoke `landrun` as a prefix command in `subprocess.run()`—making it work identically for Python scripts, shell pipelines, or arbitrary third-party binaries.

Its flag surface maps directly to real-world container workloads:
- **Filesystem access:** `--ro` (read-only), `--rw` (read-write), `--rox` (read-only + execute), `--rwx` (read-write + execute)
- **Dynamic linker & binary resolution:** `--add-exec` automatically grants execute/read access to the target binary, and `--ldd` inspects shared-library dependencies so dynamically linked tools work without manually hunting down `/lib` paths
- **Environment & networking:** `--env` passes explicit environment variables cleanly, while `--bind-tcp` and `--connect-tcp` enforce Landlock ABI v4+ TCP port rules
- **Kernel compatibility:** `--best-effort` gracefully downgrades unsupported ABI features on older LTS kernels instead of aborting

```sh
landrun --best-effort \
  --rox /usr --ro /lib --ro /lib64 --ro /etc/ld.so.cache \
  --rw /work/job-x \
  --env PATH --env HOME=/work/job-x \
  -- officecli convert /work/job-x/input.docx --to pdf
```

**Trade-off:** You add a single ~6 MB static Go binary to your container image (`COPY --from=... /usr/local/bin/landrun`), with zero runtime dependencies and zero changes to the sandboxed binary itself.

### 2. `landlock` (PyPI Python Package, `Edward-Knight/landlock`)

If you want to apply Landlock rules directly inside Python without shipping any external binary, the `landlock` package on PyPI provides a clean, high-level Pythonic API:

```python
from landlock import Ruleset

Ruleset().allow(".").apply()
```

Because `apply()` invokes `landlock_restrict_self` inside the current process (or inside a `preexec_fn` / forked worker before `execve`), there is **zero extra binary** to bundle in your Dockerfile.

**Trade-off:** The package has fewer maintainers and tracks kernel Landlock releases more slowly. It currently supports **ABI v1–v3 and v5**, which means it is **missing ABI v4 TCP networking** (`LANDLOCK_RULE_NET_PORT`), **ABI v6 signal and abstract UNIX socket scoping** (`LANDLOCK_SCOPE_SIGNAL`, `LANDLOCK_SCOPE_ABSTRACT_UNIX_SOCKET`), and **ABI v7 audit logging**. For Python teams that need TCP port restrictions, signal scoping against sibling processes, or newer ABI features without waiting on upstream bindings, the two practical paths are either shelling out via **`landrun` CLI** or writing a **~100-line `ctypes` syscall wrapper** around `syscall(SYS_landlock_create_ruleset, ...)` directly in your codebase.

### 3. `sandboxer` (`samples/landlock/sandboxer.c` in Linux Kernel Source)

`sandboxer.c` is the official reference C sample written by Landlock's creator, Mickaël Salaün, and maintained inside `samples/landlock/` in the Linux kernel tree. It is driven entirely by environment variables:

```sh
LL_FS_RO="/usr:/lib:/lib64:/etc" \
LL_FS_RW="/work/job-x" \
LL_TCP_BIND="" \
LL_TCP_CONNECT="443" \
./sandboxer /usr/bin/python3 /app/worker.py
```

When invoked, `sandboxer` parses `LL_FS_RO`, `LL_FS_RW`, `LL_TCP_BIND`, and `LL_TCP_CONNECT`, constructs the Landlock ruleset, calls `prctl(PR_SET_NO_NEW_PRIVS, 1, 0, 0, 0)` and `landlock_restrict_self()`, and `execve()`s the target command.

**Trade-off:** `sandboxer` is invaluable for **testing and verifying kernel Landlock behavior**—for instance, confirming whether a cloud VM or Kubernetes node kernel supports ABI v4 TCP rules or ABI v6 scoping. However, it is explicitly a **kernel sample, not a production-ready sandboxer**: it is not packaged as a versioned release binary, lacks ergonomic flags like `--ldd` or `--env` filtering, and does not provide production CLI ergonomics.

### 4. `landlock` (Rust Crate, `landlock-lsm/rust-landlock`)

Maintained directly by the Landlock LSM maintainers (`crates.io/crates/landlock`, version `0.4.8`), the Rust `landlock` crate is the gold standard for in-process Landlock enforcement. It supports **ABI v1 through v10** and provides explicit, type-safe compatibility modes via `CompatLevel::BestEffort` and `CompatLevel::HardRequirement`, plus ergonomic helpers like `path_beneath_rules()` and `AccessFs::from_all(abi)`.

**Trade-off:** It is the most mature, rigorously tested Landlock library in the ecosystem—**but if your stack is Python**, adopting it is not free. You must either build and maintain a **PyO3 native extension** (adding Rust cross-compilation and wheel packaging to your Python CI pipeline) or compile a **separate Rust helper binary** that your Python service invokes over `subprocess`—at which point `landrun` already gives you a maintained, ready-to-run static CLI out of the box.

### 5. `minijail` / `nsjail` (CLI)

`minijail` (ChromeOS/Android) and `nsjail` (Google) are battle-tested Linux sandboxes that go well beyond Landlock. They combine **mount namespaces (`CLONE_NEWNS`)**, **PID namespaces (`CLONE_NEWPID`)**, **network namespaces (`CLONE_NEWNET`)**, **user namespaces (`CLONE_NEWUSER`)**, `pivot_root`, resource limits, and **seccomp-BPF** syscall filtering.

**Trade-off:** Inside unprivileged containers—where your Python process runs as a non-root UID without `CAP_SYS_ADMIN`—creating new mount, PID, or network namespaces requires **`CLONE_NEWUSER`**. On modern Linux distributions where AppArmor restricts unprivileged user namespaces (for example, Ubuntu 24.04+ with `kernel.apparmor_restrict_unprivileged_userns = 1`), `clone(CLONE_NEWUSER)` fails immediately with **`EACCES` (`Permission denied`)** unless a host administrator installs a custom AppArmor profile or relaxes the sysctl.

---

## 3. Execution Models and Why Pure Landlock Bypasses the `userns` Block

Understanding *where* each tool hooks into the kernel explains both the ergonomics gap and the container compatibility gap.

<figure class="mfig-frame"><img src="/images/landlock-tooling-comparison/svg02-cli-wrapper-vs-in-process-api.svg" alt="Execution models comparing CLI wrapper landrun, in-process API rust-landlock or PyPI, and namespace jail minijail or nsjail" width="960" height="480" loading="lazy" /><figcaption>FIG 02 // Execution models: CLI wrappers (landrun) and in-process APIs apply Landlock right before execve() without creating namespaces, whereas minijail and nsjail require CLONE_NEWUSER when unprivileged.</figcaption></figure>

Why do pure Landlock tools (`landrun`, `rust-landlock`, `landlock` PyPI, and `sandboxer.c`) succeed on Ubuntu 24.04+ and locked-down Kubernetes nodes where `minijail` and `nsjail` fail?

- **No namespace creation:** Landlock is a stackable **Linux Security Module (LSM)** designed from day one for unprivileged processes. Calling `landlock_create_ruleset()`, `landlock_add_rule()`, and `landlock_restrict_self()` requires only `PR_SET_NO_NEW_PRIVS`—it **never calls `clone(CLONE_NEWUSER)`** and never mounts a new `procfs` or `tmpfs`.
- **Zero capability escalation:** Because Landlock cannot grant new privileges and only *monotonically restricts* the calling thread and its future children, host AppArmor policies that block unprivileged `userns` (to prevent kernel attack-surface exposure via `netfilter`/`overlayfs` inside user namespaces) do not block Landlock at all.
- **Process-tree inheritance:** Once `landlock_restrict_self()` runs in the pre-`execve` child process, the Python parent remains unrestricted to accept HTTP requests or write logs, while the sandboxed child—and every subprocess it spawns—inherits the exact filesystem and TCP restrictions.

---

## 4. Practical Decision Guide for Python Teams in Containers

If you are deploying a Python service inside Docker or Kubernetes and need to sandbox subprocesses reliably, follow this decision path:

<figure class="mfig-frame"><img src="/images/landlock-tooling-comparison/svg03-python-stack-decision-tree.svg" alt="Decision tree for Python-centric container stacks choosing between landrun, ctypes wrapper, rust-landlock, and nsjail" width="960" height="480" loading="lazy" /><figcaption>FIG 03 // Decision tree for Python-centric container stacks: start with userns availability and subprocess isolation requirements to pick the right sandboxing layer.</figcaption></figure>

1. **Default choice for Python + containers (`landrun`):** If your goal is to run external binaries (`ffmpeg`, `pandoc`, `officecli`, `git`, or untrusted Python scripts) inside a standard unprivileged container, drop the ~6 MB `landrun` binary into your image and wrap `subprocess.run(["landrun", ...])`. You get **ABI v1–v11**, `--best-effort` fallback, `--ldd` shared-library resolution, and TCP port filtering with zero Python C-extensions or AppArmor headaches.
2. **Need zero extra binaries + newer ABIs (in-process `ctypes` wrapper):** If your security or packaging policy forbids adding a Go binary to the container image and the PyPI `landlock` package lacks ABI v4 TCP or ABI v6 signal scoping you need, write a ~100-line `ctypes` wrapper around the three Landlock syscalls and invoke it inside a forked worker before `execve()`.
3. **Simple FS-only prototyping (`landlock` PyPI):** Use `Edward-Knight/landlock` when you only need basic ABI v1–v3/v5 filesystem rules inside a pure-Python prototype and do not require TCP or signal scoping.
4. **Already writing Rust (`landlock` crate):** If your worker or sidecar is already written in Rust, use `landlock-lsm/rust-landlock` directly—it is the upstream reference library. Only wrap it in PyO3 for Python if you already maintain Rust extensions in your build pipeline.
5. **Need full PID/mount/network namespaces (`nsjail` / `minijail`):** Use `nsjail` or `minijail` only when you control the host kernel configuration (or run with an explicit AppArmor profile / privileged init) and genuinely need `pivot_root`, `CLONE_NEWPID`, and `CLONE_NEWNET` rather than Landlock's path- and port-based restrictions.
6. **Kernel smoke-testing (`sandboxer.c`):** Keep `samples/landlock/sandboxer.c` in your toolbox strictly as a diagnostic binary to verify what Landlock ABI version and ruleset behaviors a target node kernel supports.

<p class="mfig-source-note"><strong>References &amp; Canonical Sources:</strong> <a href="https://github.com/Zouuup/landrun" target="_blank" rel="noopener noreferrer">Zouuup/landrun</a> · <a href="https://pypi.org/project/landlock/" target="_blank" rel="noopener noreferrer">landlock · PyPI (Edward-Knight/landlock)</a> · <a href="https://git.kernel.org/pub/scm/linux/kernel/git/torvalds/linux.git/tree/samples/landlock/sandboxer.c" target="_blank" rel="noopener noreferrer">samples/landlock/sandboxer.c — Linux kernel source</a> · <a href="https://github.com/landlock-lsm/rust-landlock" target="_blank" rel="noopener noreferrer">landlock-lsm/rust-landlock</a> · <a href="https://google.github.io/minijail/" target="_blank" rel="noopener noreferrer">Minijail</a> · <a href="https://github.com/google/nsjail" target="_blank" rel="noopener noreferrer">google/nsjail</a> · <a href="https://docs.kernel.org/userspace-api/landlock.html" target="_blank" rel="noopener noreferrer">Landlock: unprivileged access control — The Linux Kernel documentation</a></p>
