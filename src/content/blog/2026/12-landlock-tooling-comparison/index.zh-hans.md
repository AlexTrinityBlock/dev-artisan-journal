---
title: "Landlock 与轻量沙箱工具选型对比：landrun、PyPI landlock、sandboxer、Rust crate 与 minijail／nsjail"
description: "独立实战选型指南：横向对比 landrun（Go CLI）、PyPI landlock、内核示例 sandboxer.c、Rust landlock crate 与 minijail/nsjail 的 ABI 支持度、容器镜像体积、AppArmor userns 限制及 Python 团队落地决策。"
pubDate: 2026-12-07T17:45:04+01:00
category: "Systems"
tags: ["Landlock", "Linux", "Sandboxing", "Python", "Rust", "Containers"]
keywords: ["Landlock LSM", "Linux 安全", "Container Sandbox", "landrun", "nsjail", "minijail", "Python 沙箱", "AppArmor", "安全工程师", "平台工程师"]
featured: false
author: "Alex.Hsiao"
readTime: "8 min read"
cardImage: ./cover.webp
cardImageAlt: "Landlock 与轻量沙箱工具选型对比封面，展示 landrun、PyPI landlock、sandboxer、Rust crate 与 minijail/nsjail 的对比矩阵"
---

# Landlock 与轻量沙箱工具选型对比：landrun、PyPI landlock、sandboxer、Rust crate 与 minijail／nsjail

在容器内部或后端工作进程（Worker）中执行不可信子进程（例如文档解析器、Agent 工具调用或第三方 CLI）时，工程团队往往希望获得比单纯“非 root 用户”更细粒度的文件系统与网络约束，但又不想引入沉重的虚拟机或复杂的特权容器配置。**Landlock LSM**（Linux Security Module，自 Linux 5.13 起合入主线内核）为此提供了一条轻量路径：它允许**普通非特权进程**通过 `landlock_create_ruleset()`、`landlock_add_rule()` 与 `landlock_restrict_self()` 三个系统调用，为自身及后续 `execve()` 的子进程施加不可逆转（Ratchet）的目录与网络白名单，全程**无需 `CAP_SYS_ADMIN`、无需挂载命名空间、也无需创建用户命名空间（User Namespace）**。然而，围绕 Landlock 与传统沙箱的工具链形态各异——既有开箱即用的 CLI 包装器，也有语言绑定、内核测试示例和完整的命名空间沙箱。本文将这五类主流方案放在同一工程维度下做完整横向对比，并给出以 Python 为主栈的容器化落地建议。

<p class="mfig-source-note"><strong>原文与官方参考资料：</strong><a href="https://docs.kernel.org/userspace-api/landlock.html" target="_blank" rel="noopener noreferrer">Landlock: unprivileged access control — The Linux Kernel documentation</a> · <a href="https://github.com/Zouuup/landrun" target="_blank" rel="noopener noreferrer">Zouuup/landrun (GitHub)</a> · <a href="https://pypi.org/project/landlock/" target="_blank" rel="noopener noreferrer">landlock · PyPI</a> · <a href="https://git.kernel.org/pub/scm/linux/kernel/git/torvalds/linux.git/tree/samples/landlock/sandboxer.c" target="_blank" rel="noopener noreferrer">samples/landlock/sandboxer.c — Linux Kernel Source</a> · <a href="https://github.com/landlock-lsm/rust-landlock" target="_blank" rel="noopener noreferrer">landlock-lsm/rust-landlock (GitHub)</a> · <a href="https://google.github.io/minijail/" target="_blank" rel="noopener noreferrer">Minijail Documentation</a> · <a href="https://github.com/google/nsjail" target="_blank" rel="noopener noreferrer">google/nsjail (GitHub)</a></p>

## 1. 五种沙箱工具全景横向对比

在深入每个工具的细节之前，下表先从运行形态、ABI 与隔离能力、容器镜像额外开销、Ubuntu 24.04+ 等启用 AppArmor `userns` 限制时的兼容性，以及典型适用场景五个维度给出全景对照：

| 工具 / 项目 | 类型 | ABI / 隔离范围 | 镜像额外负担 | AppArmor `userns` 影响 | 适用场景 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`landrun`** (`Zouuup/landrun`) | Go 静态 CLI 包装器 | 底层 `go-landlock`，支持至 **ABI v11**（含文件系统、`--best-effort` 等） | 约 **6 MB** 单一静态可执行文件，无额外运行时依赖 | **不受影响**（纯 Landlock，不调用 `CLONE_NEWUSER`） | 容器内零侵入包裹 Python/任意二进制子进程，生产首选 CLI |
| **`landlock`** (`Edward-Knight/landlock`) | PyPI 纯 Python 包 | 仅支持 **ABI v1–v3 与 v5**（缺 v4 TCP、v6 信号/抽象 Socket、v7 审计） | 无额外二进制，仅 `pip`/`uv` 安装轻量 Python 包 | **不受影响**（进程内直接走 `ctypes` 系统调用） | 只需基础文件读写白名单、且严格禁止镜像新增二进制的轻量 Python 脚本 |
| **`sandboxer`** (`samples/landlock/sandboxer.c`) | Linux 内核源码附带 C 示例 | 随对应内核源码同步，支持文件与 TCP 规则（通过环境变量下发） | 需自行编译 C 源码得到二进制 | **不受影响**（纯 Landlock 系统调用） | 在目标宿主机或容器内快速探测、验证内核 Landlock ABI 支持度；**不适合直接上线** |
| **`landlock` crate** (`landlock-lsm/rust-landlock`) | Rust 官方核心库（`0.4.8`） | 支持 **ABI v1–v10** 与 `CompatLevel::BestEffort` / `HardRequirement` | Rust 主栈零额外负担；Python 栈需编译 PyO3 扩展或独立 Rust 辅助二进制 | **不受影响**（纯 Landlock 系统调用） | Rust 服务端/CLI 进程内原生沙箱，或作为底层安全组件编译为专用辅助工具 |
| **`minijail` / `nsjail`** | C/C++ 全功能沙箱 CLI | 完整 Linux 命名空间（`CLONE_NEWUSER`、`CLONE_NEWNS`、`CLONE_NEWPID`）+ seccomp-BPF（并可叠加 Landlock） | 需在镜像安装 `minijail`/`nsjail` 及动态库依赖 | **极易受阻**：Ubuntu 24.04+ 默认开启 `kernel.apparmor_restrict_unprivileged_userns = 1`，非特权 `CLONE_NEWUSER` 会报 `EACCES` | 需要独立 PID/网络/挂载命名空间与强隔离，且能控制宿主机 AppArmor 配置的环境 |

<figure class="fig">
<img src="/images/landlock-tooling-comparison/svg01-landlock-ecosystem-matrix.svg" alt="Landlock 与 Linux 沙箱工具生态对比矩阵图，对比 landrun、PyPI landlock、sandboxer.c、Rust landlock crate 与 minijail/nsjail 的运行模型、ABI 覆盖、打包体积与 userns 要求" width="960" height="480" loading="lazy" />
<figcaption>FIG 01 // Landlock 与轻量 Linux 沙箱工具生态矩阵：对比五类方案的执行模型、ABI 支持范围、容器镜像开销、用户命名空间（userns）依赖与生产成熟度。</figcaption>
</figure>

## 2. 逐项深度拆解：特性、用法与工程取舍

### 2.1 `landrun`（Go CLI）：零侵入子进程隔离的实战甜点

[`Zouuup/landrun`](https://github.com/Zouuup/landrun) 是一个基于 Go 语言编写的轻量级命令行包装器，底层封装了 `go-landlock`（支持至最新 **Landlock ABI v11**）。它的工作方式非常直观：在 `execve()` 启动目标命令之前，先在当前子进程上完成规则集创建与 `landlock_restrict_self()` 锁定，随后直接替换为目标程序运行。

它的 CLI 参数设计极其贴近日常运维与容器场景：

- `--rox <path>` / `--ro <path>` / `--rw <path>` / `--rwx <path>`：分别授予只读可执行、只读、读写、读写可执行权限；
- `--add-exec`：自动放行目标命令自身路径的可执行权限；
- `--ldd`：自动解析动态链接库依赖（如 `ld-linux` 与 `.so` 路径）并加入只读可执行白名单，省去手动排查共享库的繁琐；
- `--env <KEY=VAL>`（或清理环境变量）：精确控制透传给受限子进程的环境变量；
- `--best-effort`：当宿主机内核版本较老、不支持规则中的高版本 ABI 特性时自动降级兼容，避免在线上异构内核集群中直接启动失败。

```bash
# 在容器内用 landrun 包裹不可信子进程（如文档转换工具 officecli）
# 主进程（如 Python Worker）无需任何 Landlock 代码，保持零侵入
landrun --best-effort \
  --ldd \
  --rox /usr \
  --ro /etc/ld.so.cache \
  --rw /work/job-x \
  --env PATH=/usr/bin:/bin \
  -- officecli convert /work/job-x/input.docx /work/job-x/out.pdf
```

**工程取舍：** 对 Python、Node.js 或任何闭源二进制而言，`landrun` 完全零侵入、参数语义清晰，调试成本极低。唯一的代价是容器镜像需要多拷贝一个约 **6 MB** 的静态编译可执行文件。在绝大多数现代容器场景中，这 6 MB 换来的安全边界与开发效率几乎是稳赚不赔的。

---

### 2.2 `landlock`（PyPI Python 包）：免二进制，但 ABI 跟进滞后

[`Edward-Knight/landlock`](https://pypi.org/project/landlock/) 是 PyPI 上最常见的纯 Python Landlock 封装库。它通过 Python 标准库 `ctypes` 直接调用底层系统调用，提供链式风格的 Python API：

```python
from landlock import Ruleset

# 仅允许当前进程及后续子进程读写当前工作目录，并锁定自身
Ruleset().allow(".").apply()
```

**工程取舍：** 它的最大优势是**不往容器镜像里塞任何额外可执行文件**，只需 `pip install landlock` 或写入 `pyproject.toml` 即可使用。但另一方面，该项目的活跃维护者较少，对内核 Landlock ABI 新特性的跟进明显偏慢——目前仅覆盖 **ABI v1–v3 与 v5**，**缺失 v4（TCP 端口绑定与连接限制）、v6（跨沙箱信号发送与抽象 Unix Socket 隔离）以及 v7（审计日志支持）**。

此外，由于 `apply()` 是在当前 Python 解释器进程内生效且不可逆，如果你需要为每个任务（Job）分配不同的 `/work/job-x` 目录，就必须在 `fork()` 出子进程后再调用 `apply()`，否则整个长驻 Worker 进程都会被永久锁死在第一个任务的目录上。因此，**Python 团队一旦需要 ABI v4+ 的网络/信号隔离，或希望彻底规避进程内状态污染，通常会直接改用 `landrun` CLI，或者干脆自己维护约 100 行 `ctypes` 胶水代码**直接调用 `landlock_create_ruleset`、`landlock_add_rule` 和 `landlock_restrict_self`。

---

### 2.3 `sandboxer`（内核源码 `samples/landlock/sandboxer.c`）：测内核的标尺，而非上线工具

[`samples/landlock/sandboxer.c`](https://git.kernel.org/pub/scm/linux/kernel/git/torvalds/linux.git/tree/samples/landlock/sandboxer.c) 是 Landlock 内核作者 Mickaël Salaün 随 Linux 内核源码树一并维护的 C 语言参考示例。它不接收复杂的 CLI 开关，而是通过环境变量来下发策略：

```bash
# 使用内核示例 sandboxer 验证当前宿主机内核对文件与 TCP 规则的 ABI 支持度
LL_FS_RO="/usr:/lib:/lib64:/etc" \
LL_FS_RW="/work/job-x" \
LL_TCP_BIND="8080" \
LL_TCP_CONNECT="443" \
./sandboxer /usr/bin/python3 /work/job-x/task.py
```

**工程取舍：** `sandboxer` 非常适合作为**环境探针**——当你拿到一台新的云主机或 Kubernetes 节点，不确定其内核版本究竟支持到哪一版 Landlock ABI 时，用它跑一遍就能直观验证。但它**不适合直接用于生产上线**：作为教学与测试示例，它缺少生产级沙箱必需的精细错误处理、命令行参数解析、环境变量清理（类似 `landrun --env`），也没有与 `seccomp` 或 `cgroup` 资源限制集成。

---

### 2.4 `landlock`（Rust crate）：最权威的核心库，但跨栈有集成门槛

[`landlock-lsm/rust-landlock`](https://github.com/landlock-lsm/rust-landlock)（发布于 `crates.io/crates/landlock`，`0.4.8`）由 Landlock LSM 核心维护者亲自维护，是目前整个生态中最成熟、最权威的编程接口。它完整覆盖 **ABI v1–v10**，并内置了类型安全的 `CompatLevel::BestEffort` 与 `CompatLevel::HardRequirement` 降级策略：

```rust
use landlock::{
    Access, AccessFs, CompatLevel, Compatible, PathBeneath, PathFd, Ruleset, RulesetAttr,
    RulesetCreatedAttr, ABI,
};

fn restrict_workdir(workdir: &str) -> Result<(), Box<dyn std::error::Error>> {
    let abi = ABI::V5;
    let status = Ruleset::default()
        .set_compatibility(CompatLevel::BestEffort)
        .handle_access(AccessFs::from_all(abi))?
        .create()?
        .add_rule(PathBeneath::new(PathFd::new("/usr")?, AccessFs::from_read(abi)))?
        .add_rule(PathBeneath::new(PathFd::new(workdir)?, AccessFs::from_all(abi)))?
        .restrict_self()?;
    println!("Landlock status: {:?}", status.ruleset);
    Ok(())
}
```

**工程取舍：** 如果你的服务本身就是 Rust 编写，`rust-landlock` 是毫无疑问的首选。但如果团队的主技术栈是 Python，想要复用 `rust-landlock` 的完整 ABI 能力，就必须承担额外的构建与维护成本：要么将其封装为 **PyO3 原生扩展**（带来跨平台 wheel 编译与 ABI 打包复杂度），要么自己编译成一个**独立的 Rust 辅助可执行文件**供 Python `subprocess` 调用——而走到这一步，往往不如直接选用现成的 `landrun`。

<figure class="fig">
<img src="/images/landlock-tooling-comparison/svg02-cli-wrapper-vs-in-process-api.svg" alt="CLI 包装器、进程内 API 与命名空间沙箱三种执行模型对比图，展示 pre-execve 子进程锁定、不可逆的进程内规则收紧与 CLONE_NEWUSER 在容器中的行为差异" width="960" height="480" loading="lazy" />
<figcaption>FIG 02 // 三种沙箱执行模型对比：CLI 包装器（如 landrun）在 execve 前锁定子进程，保持父进程不受限制；进程内 API（Rust/PyPI）会不可逆地锁定当前进程；命名空间沙箱（minijail/nsjail）依赖 CLONE_NEWUSER。</figcaption>
</figure>

---

### 2.5 `minijail` 与 `nsjail`：全能命名空间沙箱，但会撞上 Ubuntu AppArmor `userns` 墙

[`minijail`](https://google.github.io/minijail/)（ChromeOS / Android 广泛使用）与 [`nsjail`](https://github.com/google/nsjail)（Google 开源）属于功能极其丰富的传统 Linux 隔离工具。它们以 Linux 命名空间为核心——通过 `CLONE_NEWUSER`（用户命名空间）、`CLONE_NEWNS`（挂载命名空间）、`CLONE_NEWPID`（进程命名空间）配合 `seccomp-BPF` 系统调用过滤与 `rlimit`/`cgroup`，能够构建接近完整容器的强隔离环境（新版也开始支持叠加 Landlock）。

```bash
# nsjail 典型调用：尝试创建 user/pid/mount 命名空间并挂载只读根目录
nsjail -Mo --user 99999 --group 99999 -R /usr -R /lib -B /work/job-x -- /usr/bin/officecli ...
```

**关键踩坑点（AppArmor 封锁非特权 `userns`）：** 在默认安全基线不断收紧的现代 Linux 发行版上（例如 **Ubuntu 24.04 LTS+** 默认启用 `kernel.apparmor_restrict_unprivileged_userns = 1`），普通非特权容器或非特权用户调用 `CLONE_NEWUSER` 会**直接被内核 AppArmor 策略拦截并返回 `EACCES`（Permission denied）**。在无权修改宿主机 `sysctl` 或配置专用 AppArmor Profile 的标准容器平台（如共享 Kubernetes 集群或 Serverless Worker）中，`minijail` 与 `nsjail` 往往会直接启动失败。

反观 **`landrun`、PyPI `landlock`、`sandboxer` 与 `rust-landlock` 等纯 Landlock 工具**，它们全程**完全不需要用户命名空间**，只依赖非特权进程自身的 LSM 规则收紧，因此能够**直接绕过 `apparmor_restrict_unprivileged_userns` 限制**稳定运行。

## 3. Python 团队容器内选型决策指南

如果你的核心业务跑在 Python 容器（如 FastAPI Worker、Celery 任务队列或 AI Agent 执行器）中，需要安全地运行不可信命令或隔离任务目录，可以按以下四步快速拍板：

<figure class="fig">
<img src="/images/landlock-tooling-comparison/svg03-python-stack-decision-tree.svg" alt="Python 容器栈 Landlock 与沙箱工具选型决策树，依据是否接受 6 MB 静态二进制、是否需要 PID/Net 命名空间、宿主机 userns 策略与最新 ABI 需求给出推荐方案" width="960" height="480" loading="lazy" />
<figcaption>FIG 03 // Python 团队容器内沙箱选型决策树：按镜像二进制预算、命名空间需求、宿主机 AppArmor userns 策略与 Landlock ABI 版本要求快速定位最优工具。</figcaption>
</figure>

1. **绝大多数 Python 容器团队（首选 `landrun`）：** 只要镜像允许增加约 **6 MB** 的静态二进制文件，直接将 `landrun` 打入 Dockerfile，在 Python 中通过 `subprocess.run(["landrun", "--best-effort", "--ldd", "--rox", "/usr", "--rw", job_dir, "--", ...])` 隔离每个子进程。零侵入、支持至 ABI v11、不依赖 `userns`，且主 Worker 进程永远保持干净。
2. **需要独立 PID/网络命名空间且可控宿主机（选 `minijail` / `nsjail`）：** 若你的威胁模型必须隐藏宿主机/容器内其他进程（`CLONE_NEWPID`）或彻底断网/虚拟网卡（`CLONE_NEWNET`），且你能控制宿主机关闭 `apparmor_restrict_unprivileged_userns` 或下发对应 AppArmor Profile，再选用 `minijail` 或 `nsjail`。
3. **严禁新增任何可执行文件、仅需基础文件白名单（选 PyPI `landlock` 或自写 `ctypes`）：** 若受限于严格的无额外二进制镜像规范，仅需 ABI v1–v3/v5 文件读写控制时可用 `Edward-Knight/landlock`（务必在 `fork` 后的子进程中调用 `apply()`）；若同时需要 ABI v4+ TCP 端口限制或 v6 信号隔离，则建议用约 100 行 Python `ctypes` 直接封装三个 Landlock 系统调用。
4. **追求极致安全组件化或已有 Rust 团队（选 `rust-landlock`）：** 由 Rust 团队维护一个定制的轻量级沙箱 Runner 二进制或 PyO3 扩展，享受官方核心维护者提供的完整 ABI v1–v10 与严谨类型保障。
5. **仅用于排查集群内核能力（选 `sandboxer.c`）：** 把内核自带的 `sandboxer` 当作一次性诊断工具，用来确认生产节点内核实际开启了哪一版 Landlock ABI，切勿直接将其作为线上沙箱组件部署。

<p class="mfig-source-note"><strong>全部参考链接汇总：</strong><a href="https://docs.kernel.org/userspace-api/landlock.html" target="_blank" rel="noopener noreferrer">Landlock: unprivileged access control — The Linux Kernel documentation</a> · <a href="https://github.com/Zouuup/landrun" target="_blank" rel="noopener noreferrer">Zouuup/landrun (GitHub)</a> · <a href="https://pypi.org/project/landlock/" target="_blank" rel="noopener noreferrer">landlock · PyPI</a> · <a href="https://git.kernel.org/pub/scm/linux/kernel/git/torvalds/linux.git/tree/samples/landlock/sandboxer.c" target="_blank" rel="noopener noreferrer">samples/landlock/sandboxer.c — Linux Kernel Source</a> · <a href="https://github.com/landlock-lsm/rust-landlock" target="_blank" rel="noopener noreferrer">landlock-lsm/rust-landlock (GitHub)</a> · <a href="https://google.github.io/minijail/" target="_blank" rel="noopener noreferrer">Minijail Documentation</a> · <a href="https://github.com/google/nsjail" target="_blank" rel="noopener noreferrer">google/nsjail (GitHub)</a></p>
