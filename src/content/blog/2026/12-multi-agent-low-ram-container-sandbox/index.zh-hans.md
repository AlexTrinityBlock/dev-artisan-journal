---
title: "多 Agent 超轻量沙箱：单一低内存 Linux 容器内的轻量隔离方案选型"
description: "当服务器只有 512 MB 内存、只能运行单一 Linux 容器时，如何让多个用户的 AI Agent 安全共存？本文用通俗比喻与内核机制解析 Landlock LSM、进程内 UID 降权与 PR_SET_NO_NEW_PRIVS 陷阱、bubblewrap/nsjail 嵌套限制，以及 cgroups v2 实战选型蓝图。"
pubDate: 2026-12-07T17:27:08+01:00
category: "Systems"
tags: ["AI Agents", "Linux", "Sandboxing", "Landlock", "Containers", "Security"]
keywords: ["Container Sandbox", "Linux 安全", "Landlock LSM", "多 Agent 隔离", "cgroups v2", "seccomp-BPF", "PR_SET_NO_NEW_PRIVS", "Agentic AI", "平台工程师", "AI 基础设施"]
featured: false
author: "Alex.Hsiao"
readTime: "10 min read"
cardImage: "./cover.webp"
cardImageAlt: "单一低内存 Linux 容器内多 Agent 超轻量沙箱隔离方案选型封面图，展示 Per-UID、Landlock、seccomp-BPF 与 cgroups v2 架构"
---

# 多 Agent 超轻量沙箱：单一低内存 Linux 容器内的轻量隔离方案选型

想象这样一个真实场景：你部署了一个 AI Agent 服务，服务器（或者 Serverless 容器实例）一共只有 **512 MB 内存**，平台上也只允许你启动 **一个 Linux 容器**。可同一时间，有好几位用户都在向你的服务发指令——用户的 Agent 需要在本地读写文件、跑 Python 脚本、调用命令行工具。

问题立刻就来了：**如果所有用户的 Agent 都挤在同一个容器里、用同一个用户身份跑，用户 A 的 Agent 只要执行一句 `cat /work/user_b/secret.txt` 或 `rm -rf /work/user_b`，就能轻松偷看甚至破坏用户 B 的数据。**

在内存充裕的云主机上，标准答案很简单：每个用户开一个独立容器或 MicroVM（微型虚拟机）。但在 512 MB 内存的“胶囊公寓”里，你根本租不起一人一栋独立别墅，只能研究如何在一套房子里**用最薄、最结实、几乎不占空间的隔断，把房间彻底锁死**。这篇文章就带你拆解 Linux 内核与用户态沙箱在“单一低内存容器”里的真实选型。

<p class="mfig-source-note"><span class="mfig-source-label">核心内核文档与工具源码</span> <a href="https://docs.kernel.org/userspace-api/landlock.html">Landlock: unprivileged access control — The Linux Kernel documentation</a> · <a href="https://docs.kernel.org/userspace-api/no_new_privs.html">No New Privileges Flag — The Linux Kernel documentation</a> · <a href="https://github.com/containers/bubblewrap">containers/bubblewrap</a> · <a href="https://github.com/google/nsjail">google/nsjail</a></p>

## 一、低内存单容器的多 Agent 难题：为什么不能“一人一个容器”？

很多人第一反应是：“Docker 不是号称轻量级吗？在容器里再给每个 Agent 开一个 Docker 容器或 MicroVM 不就行了？”

算一笔内存账就会发现行不通：

- **独立 MicroVM / 用户态内核（如 Firecracker、Kata Containers、gVisor）**：每个实例都要承载独立内核态或用户态模拟层、虚拟设备与运行时内存，哪怕高度裁剪，单个沙箱也会吃掉 **~20–120+ MB** 内存，而且 Firecracker/Kata 通常还依赖 `/dev/kvm` 硬件虚拟化。512 MB 总内存扣掉宿主进程和 AI Agent 运行时（Python/Node.js）本身，连 3 个实例都塞不下。
- **传统独立容器（Docker-in-Docker / 完整独立运行时）**：除了额外的守护进程与 cgroup/namespace 管理开销，更重要的是容器之间如果各自挂载独立文件系统与语言运行时镜像，会重复占用 Page Cache，很快把 512 MB 挤爆并触发 OOM Killer。

因此，在**单容器、低内存（例如 512 MB）**的前提下，所有 Agent 必须**共享同一个 Linux 内核、同一份只读系统镜像（`/usr`、`/lib`）与 Page Cache**，把每增加一个并发 Agent 的额外隔离开销压到 **0 MB 到几 MB** 之间。

<figure class="fig">
  <img src="/images/multi-agent-low-ram-container-sandbox/svg01-low-ram-sandbox-spectrum.svg" width="960" height="480" alt="低内存单容器多 Agent 隔离方案光谱对比图：对比 Per-UID + Landlock + seccomp + cgroups v2（约 0 MB 额外内存）、bubblewrap/nsjail（约 1–5 MB）、chroot、以及 MicroVM/gVisor（约 20–120+ MB）的内存占用、内核权限需求与隔离边界" loading="eager" />
  <figcaption>单机隔离方案的成本与边界光谱：内存越紧张，越需要依赖内核原生机制（UID + Landlock + seccomp + cgroups v2）共享系统底座，而不是堆叠虚拟化层。</figcaption>
</figure>

## 二、方案一：Landlock LSM —— 不需 root 的内核级“隐形围栏”

如果只能选一个最轻量的文件系统隔离工具，**Landlock LSM（Linux Security Module，Linux 5.13 起合并入主线）**几乎是专为这种场景而生的。

你可以把 Landlock 想象成**“贴在进程身上的隐形电子围栏”**：传统权限检查好比“门卫看工牌”，只要你的工牌（UID）能进这扇门就能看里面的文件；而 Landlock 则是在进程出发前，由进程**自己给自己戴上一副单向生效的电子手铐**——明确声明“从现在起，我以及我生出来的所有子进程，只准读写 `/work/user_a`，只准读取 `/usr` 和 `/lib`，其他目录一律拒绝访问”。

### 1. 只需三个系统调用，完全不需要 `CAP_SYS_ADMIN`

Landlock 的最大优势在于**非特权（Unprivileged）可用**：进程不需要 `root`，也不需要危险的 `CAP_SYS_ADMIN`（挂载文件系统才需要它）。整个挂载围栏的过程只有短短三步：

1. `landlock_create_ruleset()`：向内核申请一张空白的“规则清单”（Ruleset），声明本次要拦截哪些操作（例如读文件、写文件、创建目录、执行文件）。
2. `landlock_add_rule()`：向清单里一条条填入允许通行的路径规则（最常用的是 `LANDLOCK_RULE_PATH_BENEATH`，即允许某个目录及其子目录）。
3. **先锁定特权位**：在正式生效前，必须调用 `prctl(PR_SET_NO_NEW_PRIVS, 1, 0, 0, 0)`，向内核保证“我以及我的子进程以后绝对不会通过 setuid 程序或文件能力提权”。如果不设这一步，`landlock_restrict_self()` 会直接报错拒绝执行——这是内核为了防止低权限进程“用围栏坑害高权限 setuid 程序”的安全铁律。
4. `landlock_restrict_self()`：将规则清单套在当前线程上。一旦生效，**不可撤销、无法放宽**，且所有 `fork()` / `execve()` 产生的子进程自动继承同一道围栏。

```c
/* 精简示意：在 fork() 后的子进程内套用 Landlock 路径白名单 */
prctl(PR_SET_NO_NEW_PRIVS, 1, 0, 0, 0);

int ruleset_fd = landlock_create_ruleset(&ruleset_attr, sizeof(ruleset_attr), 0);

// 1. 允许只读访问公共运行库 /usr
struct landlock_path_beneath_attr usr_rule = {
    .allowed_access = LANDLOCK_ACCESS_FS_READ_FILE | LANDLOCK_ACCESS_FS_READ_DIR,
    .parent_fd = open("/usr", O_PATH | O_CLOEXEC),
};
landlock_add_rule(ruleset_fd, LANDLOCK_RULE_PATH_BENEATH, &usr_rule, 0);

// 2. 允许读写专属工作区 /work/user_a
struct landlock_path_beneath_attr work_rule = {
    .allowed_access = LANDLOCK_ACCESS_FS_READ_FILE | LANDLOCK_ACCESS_FS_WRITE_FILE |
                      LANDLOCK_ACCESS_FS_READ_DIR | LANDLOCK_ACCESS_FS_MAKE_REG,
    .parent_fd = open("/work/user_a", O_PATH | O_CLOEXEC),
};
landlock_add_rule(ruleset_fd, LANDLOCK_RULE_PATH_BENEATH, &work_rule, 0);

landlock_restrict_self(ruleset_fd, 0); // 生效后不可逆，额外内存几乎为 0 MB
```

### 2. ABI v1–v7 演进：从管文件到管网络、信号与抽象 Socket

Landlock 从诞生起就采用向后兼容的 ABI 版本号设计（调用时可先查询当前内核支持的最高 ABI，优雅降级）。随着内核升级，它的能力已经远远不止“管文件路径”：

- **ABI v1–v3（Linux 5.13–6.2）**：覆盖核心文件系统访问控制（读写、目录遍历、创建/删除、重命名、符号链接、文件截断 `truncate` 等）。
- **ABI v4（Linux 6.7）**：新增 **TCP 网络端口限制**（`LANDLOCK_ACCESS_NET_BIND_TCP` 与 `LANDLOCK_ACCESS_NET_CONNECT_TCP`），可以直接在内核层禁止 Agent 绑定监听端口或外连内网敏感端口。
- **ABI v6（Linux 6.12）**：引入 **IPC 范围隔离（Scoped IPC）**，能够阻止沙箱内的进程向沙箱外进程发送信号（`kill`）或连接**抽象 Unix Domain Socket（Abstract Unix Socket）**，补上了多租户同机通信的一大死角。
- **ABI v7（Linux 6.15+）**：进一步细化与审计能力增强（如更清晰的拒绝审计与设备控制支持）。

最重要的是，Landlock 规则只是内核中极小的结构体链表，**每个 Agent 增加的额外内存几乎为 0 MB**。

### 3. 诚实面对边界：Landlock“单独做不到”的三件事

Landlock 很强，但**绝不能只靠 Landlock 单独撑起多租户沙箱**。它天生不负责以下三件事：

1. **看不到目录外的文件内容，但如果没有 `hidepid=2` 仍看得到 `/proc` 里的其他进程 PID**：如果多个 Agent 跑在同一个 PID Namespace 且挂载着默认 `/proc`，用户 A 依然能通过 `ls /proc` 或 `ps` 看到用户 B 正在跑什么命令行参数（如果命令行里带了 Token 就糟了）。
2. **没有内存（RAM）与进程数（fork-bomb）上限**：Landlock 只管“能不能访问”，不管“吃多少资源”。一个恶意或死循环的 Agent 如果执行 `:(){ :|:& };:`（Fork 炸弹）或申请 1 GB 内存，会直接把整个 512 MB 容器拖垮。这必须交给 **cgroups v2** 或 `rlimit`。
3. **不挡非 TCP 的系统调用攻击面**：Landlock 不负责拦截 `ptrace`、`bpf`、`io_uring`、UDP/ICMP 原始套接字或冷门内核系统调用漏洞，这部分必须交给 **seccomp-BPF**。

## 三、方案二：多 UID（`CAP_SETUID`/`CAP_SETGID`）与去掉 `no-new-privileges` 的致命陷阱

既然单一 UID 容易在 `/proc` 和临时文件上互相窥探，那么给每个用户分配一个独立 Linux UID（例如用户 A 是 `10001`，用户 B 是 `10002`），把工作目录设为 `0700`（仅所有者可读写执行），听起来是不是既省内存又稳妥？

思路是对的，但在工程落地时，**90% 的人都会踩进一个极其危险的陷阱**：为了在容器里切换 UID，跑去调用 `su`、`sudo` 或 `runuser`，结果因为套了 `no-new-privileges` 导致 `su` 报错失败，于是索性在容器启动参数里**把 `--security-opt=no-new-privileges` 给关掉了**！

### 为什么去掉 `no-new-privileges` 会让整座防线崩塌？

`su` 和 `sudo` 之所以能切换用户，是因为它们二进制文件上带有 **SUID-root 权限位**（谁运行它，内核就暂时把它变成 `UID 0` 的 `root`）。如果你为了运行 `su`/`sudo` 而关闭了容器的 `no-new-privileges`，就相当于把**“提权闸门”对容器里的每一个子进程都敞开了**——不仅 `su` 能提权，容器镜像里任何残留的 SUID 二进制文件或带 File Capabilities 的工具，都能被失控的 AI Agent 用来跳回 `root`，瞬间穿透所有租户的 `0700` 目录隔离。更糟的是，前面提到的 Landlock 和 seccomp 在没有 `PR_SET_NO_NEW_PRIVS` 时也无法以非特权方式正常启用。

<figure class="fig">
  <img src="/images/multi-agent-low-ram-container-sandbox/svg02-uid-no-new-privs-trap.svg" width="960" height="480" alt="su/sudo 包装程序导致去掉 PR_SET_NO_NEW_PRIVS 的提权陷阱 vs. Supervisor 进程内降权并重设保护位（In-Process Drop + Re-arm）安全流程对比图" loading="eager" />
  <figcaption>左图：为了用 su/sudo 切换 UID 而关闭 no-new-privileges，会把 SUID 提权漏洞留给沙箱内的 Agent；右图：Supervisor 进程内直接降权并立即锁死 PR_SET_NO_NEW_PRIVS=1，彻底封死提权路径。</figcaption>
</figure>

### 正确做法：Supervisor 进程内降权＋重设保护位（In-Process Drop + Re-arm）

要做到既能切换多 UID、又绝不放开 SUID 提权，关键在于**彻底抛弃 `su`/`sudo` 等外部包装程序**，改由你的容器主控进程（Supervisor）自己在内存里完成降权与上锁：

1. **Supervisor 启动**：容器内的 Supervisor（如 Go/Rust/Python 编写的轻量调度器）只保留 `CAP_SETUID` 和 `CAP_SETGID` 两个能力（不需要 `CAP_SYS_ADMIN`，也不需要镜像里有任何 SUID 文件）。
2. **`fork()` 后进程内直接降权**：每当要为用户 A（`10001`）启动一个 Agent 时，Supervisor `fork()` 出子进程，在子进程里直接调用系统调用 `setgroups(0, NULL)`、`setgid(10001)` 与 `setuid(10001)`。此时进程身份已经不可逆地变成了普通用户 `10001`。
3. **立刻重设保护位（Re-arm）**：降权完成后，子进程**立刻**调用 `prctl(PR_SET_NO_NEW_PRIVS, 1, 0, 0, 0)` 把“禁止获取新特权”的不可逆锁扣死。
4. **套用 Landlock + seccomp 并执行 Agent**：紧接着加载该用户的 Landlock 目录白名单和 seccomp 系统调用过滤器，最后调用 `execve()` 启动只属于 `10001`、工作在 `0700` 目录里的 AI Agent。

这样一来，Agent 既拥有了独立的 UID 隔离（`0700` 目录、独立进程属主、配合 `/proc` 的 `hidepid=2` 甚至彼此连进程都看不见），又带着不可撤销的 `PR_SET_NO_NEW_PRIVS=1` 锁运行，彻底杜绝通过 SUID 提权的可能。

## 四、方案三：`bubblewrap`（`bwrap`）与 `nsjail` —— 轻量但常在容器内“撞墙”

如果宿主环境条件允许，很多人也会考虑 **bubblewrap（`bwrap`）** 或 Google 开源的 **`nsjail`**。

它们都是**无守护进程（Daemonless）**的轻量级沙箱启动器：每次启动一个 Agent，就在它外面包一层独立的 Linux Namespace——包括 `CLONE_NEWUSER`（独立 User Namespace，进程在沙箱里看起来像 root，在外面其实是普通用户）、`CLONE_NEWNS`（独立挂载点视图，只能看到绑定挂载进来的目录）和 `CLONE_NEWPID`（独立进程树，天然看不见其他用户的进程）。每多开一个沙箱，额外内存大约只有 **~1–5 MB**，非常适合低内存环境。

但现实往往很骨感：**当你兴冲冲地把 `bwrap` 或 `nsjail` 放进 Docker 或 Kubernetes 容器里运行时，极容易直接报错 `Operation not permitted`（`EPERM`）！**

为什么会“嵌套撞墙”？主要卡在三道常见防线上：

1. **Docker 默认 seccomp 配置挡掉 `clone` / `unshare`**：为了防止容器逃逸（过去不少内核提权漏洞出在 User Namespace 上），Docker 默认的 seccomp profile 会拦截带 `CLONE_NEWUSER` 等标志的 `clone()` 和 `unshare()` 系统调用。
2. **Ubuntu 24.04+ 的 AppArmor 策略 `restrict_unprivileged_userns`**：从 Ubuntu 23.10 / 24.04 LTS 开始，系统默认启用了 `kernel.apparmor_restrict_unprivileged_userns=1`，禁止没有特定 AppArmor Profile 授权的普通进程创建 User Namespace。
3. **被遮罩的 `/proc`（Masked `/proc`）**：容器运行时为了安全，常常会把 `/proc/acpi`、`/proc/kcore` 等路径覆盖挂载为只读或空目录；而 `bwrap`/`nsjail` 在新建 PID Namespace 并尝试重新挂载干净的 `/proc` 时，内核会因为原 `/proc` 存在遮罩挂载而拒绝非特权重新挂载。

因此，`bwrap` 和 `nsjail` 确实是极其优秀的轻量沙箱，但前提是你**控制得了宿主机内核与容器运行时配置**（例如在专用 VM/裸金属节点上放行 `userns` 与自定义 seccomp）；如果部署在受限的标准 PaaS、Serverless 或不可改配置的 K8s Pod 里，它们往往根本跑不起来。

## 五、其他方案横向对比：`chroot`、`mount --bind` vs. `Firecracker`、`gVisor`、`Kata`

为了避免在选型时踩坑，我们把另外两类常见方案也放进同一张表里做个横向体检：

- **为什么不能用 `chroot` 或 `mount --bind`？** `chroot` 从设计之初就不是安全边界——它只改了路径解析的根目录，既不隔离进程、网络、IPC，在有权限的情况下也容易通过目录句柄逃逸；而要在容器里做 `mount --bind`，进程必须拥有 **`CAP_SYS_ADMIN`**。在安全领域，`CAP_SYS_ADMIN` 几乎等同于“准 root”，一旦容器内的某个环节拿到这个能力，容器自身的隔离就形同虚设。
- **为什么不能用 `Firecracker` / `gVisor` / `Kata`？** 它们提供的强隔离（独立内核或系统调用拦截层）毋庸置疑，但在“512 MB 单容器”的硬约束下，每实例 **~20–120+ MB** 的内存起步价和 `/dev/kvm` 依赖，直接把它们排除在了候选名单之外。

| 隔离方案 | 额外内存 / Agent | 权限与内核要求 | 文件系统与进程隔离能力 | 在受限 Docker/K8s 容器内可用性 | 适用结论 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Per-UID + Landlock + seccomp + cgroups v2** | **~0 MB** | `CAP_SETUID`/`CAP_SETGID`（或单 UID 下完全无特权）；Linux 5.13+ | 强（`0700` DAC + 内核路径白名单 + 系统调用过滤 + RAM/PID 封顶） | **极高**（不依赖 `userns` 或 `CAP_SYS_ADMIN`） | **低内存单容器首选** |
| **`bubblewrap` (`bwrap`) / `nsjail`** | **~1–5 MB** | `CLONE_NEWUSER`（非特权 User Namespace） | 极强（独立 Mount / PID / User / Net Namespace） | **中低**（常被默认 seccomp、AppArmor 或遮罩 `/proc` 拦截） | **宿主允许 `userns` 时的升级方案** |
| **`chroot` / `mount --bind`** | ~0 MB | `CAP_SYS_ADMIN`（高危） | 弱（`chroot` 非安全边界，且 `CAP_SYS_ADMIN` 破坏容器隔离） | 不推荐（需放开高危特权） | **不推荐用于安全隔离** |
| **`Firecracker` / `Kata` / `gVisor`** | **~20–120+ MB** | `/dev/kvm`（MicroVM）或独立运行时守护进程 | 极强（独立内核或用户态内核拦截） | 极低（无法在 512 MB 单容器内多开） | **超出低内存单容器预算** |

## 六、实战选型蓝图：512 MB 单容器内的默认推荐架构

综合内存开销、内核安全边界与容器环境兼容性，如果你的目标是在**一个 512 MB 内存的 Linux 容器里安全托管多个用户的 AI Agent**，可以直接落地下面这套“四件套”组合蓝图：

<figure class="fig">
  <img src="/images/multi-agent-low-ram-container-sandbox/svg03-single-container-blueprint.svg" width="960" height="480" alt="512 MB 单一 Linux 容器内多租户 AI Agent 隔离实战蓝图：展示 PID 1 Supervisor（CAP_SETUID/CAP_SETGID）结合 cgroups v2（memory.max、pids.max）、每租户独立 UID（10001/10002）与 0700 工作区、PR_SET_NO_NEW_PRIVS=1、Landlock 与 seccomp-BPF 协同工作的完整架构" loading="eager" />
  <figcaption>512 MB 单容器多 Agent 实战选型蓝图：用 Supervisor 进程内降权切分租户身份，用 Landlock 锁死文件与 TCP 边界，用 seccomp-BPF 收窄系统调用，并用 cgroups v2 守住内存与进程数底线。</figcaption>
</figure>

1. **资源防爆层 —— cgroups v2（`memory.max`、`pids.max`）**：为每个用户工作单元划定独立的 cgroup 子组，设死例如 `memory.max = 128M` 和 `pids.max = 32`。哪怕某个用户的 Agent 写出了内存泄漏或 Fork 炸弹，内核也会第一时间把它精确掐死在自己的配额内，绝不波及同容器的其他用户。
2. **身份与存储层 —— 每租户独立 UID + `0700` 目录 + 进程内降权**：Supervisor 持有 `CAP_SETUID`/`CAP_SETGID`，`fork()` 后直接在进程内 `setgid()`/`setuid()` 切换到该租户专属 UID（如 `10001`），工作区权限严格设为 `0700`；随后立刻锁上 `PR_SET_NO_NEW_PRIVS=1`（若宿主机允许，配合 `/proc` 的 `hidepid=2` 挂载选项隐藏其他用户的进程目录）。
3. **路径与网络围栏 —— Landlock LSM**：在 `execve()` 前套用 Landlock 规则：只开放 `/usr`、`/lib` 等公共运行时的只读权限，只开放当前租户 `/work/u1` 的读写权限；若内核版本在 Linux 6.7+（ABI v4+）及 6.12+（ABI v6+），一并收紧 TCP 端口与信号/抽象 Socket 范围。
4. **系统调用兜底 —— seccomp-BPF**：在最内层挂上 seccomp-BPF 白名单，明确禁止 `ptrace`、`mount`、`bpf`、`kexec_load`、`io_uring_setup` 等高危系统调用，把内核提权攻击面缩到最小。

**什么时候升级到 `bubblewrap` / `nsjail`？** 如果你的部署环境由自己完全掌控（例如自建节点允许 `CLONE_NEWUSER` 且已放行 AppArmor 与 seccomp），那么可以在上述架构的基础上，或者直接用 `bwrap` / `nsjail` 为每个 Agent 套上独立的 Mount 与 PID Namespace——只需付出每实例 **~1–5 MB** 的轻量代价，就能把进程视图和文件系统挂载树隔离得更加彻底。但在受限的通用低内存容器里，**cgroups v2 + 每租户 UID（进程内降权）+ `PR_SET_NO_NEW_PRIVS` + Landlock + seccomp-BPF** 就是兼顾零额外内存、零高危特权与真正内核级隔离的最优解。

<p class="mfig-source-note"><span class="mfig-source-label">参考文献与官方规范</span> <a href="https://docs.kernel.org/userspace-api/landlock.html">Landlock: unprivileged access control — The Linux Kernel documentation</a> · <a href="https://docs.kernel.org/userspace-api/no_new_privs.html">No New Privileges Flag — The Linux Kernel documentation</a> · <a href="https://github.com/containers/bubblewrap">containers/bubblewrap</a> · <a href="https://github.com/google/nsjail">google/nsjail</a> · <a href="https://docs.docker.com/engine/security/seccomp/">Seccomp security profiles for Docker</a> · <a href="https://docs.kernel.org/admin-guide/cgroup-v2.html">Control Group v2 — The Linux Kernel documentation</a></p>
