---
title: "Kubernetes v1.38 抢先看与认证影响解析：CRI cgroupDriver 破坏性变更、弃用项目与 CKA/CKAD/CKS 备战指南"
description: "兼顾白话导读与工程细节的 Kubernetes v1.38（预计 2026 年 12 月 16 日发布）完整解析：KEP-4033 CRI RuntimeConfig 探测 cgroup 驱动、LimitedSwap Pod 级别内存行为、kubectl/kuberc 移除项目、DRA 可分割设备与 Pod 级别资源转正（GA），以及 CKA/CKAD/CKS 考场时间线。"
pubDate: 2026-12-13T02:49:34+01:00
category: "Kubernetes"
tags: ["Kubernetes", "Kubernetes v1.38", "CKA", "CKAD", "CKS", "kubeadm", "kubelet", "kubectl", "kuberc", "DRA"]
keywords: ["Kubernetes v1.38 抢先看", "Kubernetes 1.38 破坏性变更", "KEP-4033 cgroupDriver CRI RuntimeConfig", "LegacyCgroupDriverFallback", "kuberc v1 credentialPluginAllowlist", "KUBECTL_REMOTE_COMMAND_WEBSOCKETS 移除", "KEP-2837 Pod 级别资源 LimitedSwap", "KEP-4815 DRA 可分割设备", "KEP-4563 EvictionRequest API", "KEP-5573 cgroup v1 移除", "KEP-5793 ExcludeAdmissionWebhookVirtualResources", "Kubernetes 1.38 CKA CKAD CKS 考试", "Kubernetes v1.38 发布日期 2026 年 12 月 16 日"]
featured: false
author: "Alex.Hsiao"
readTime: "14 分钟阅读"
cardImage: ./cover.webp
cardImageAlt: "Kubernetes v1.38 抢先看与 CKA/CKAD/CKS 认证影响专题封面"
---

# Kubernetes v1.38 抢先看与认证影响解析：CRI cgroupDriver 破坏性变更、弃用项目与 CKA/CKAD/CKS 备战指南

2026 年 11 月 23 日——距离预定发布日 **2026 年 12 月 16 日** 还有三周——Kubernetes 发布团队正式发表 **Kubernetes v1.38 Sneak Peek**，说明 v1.38 预计纳入的破坏性变更（Breaking Changes）、弃用与移除项目、持续推进的平台淘汰，以及即将转正（Stable / GA）的重点功能。次日，CertDirectory 也发表专文，将这些上游变动转译为 **CKA、CKAD 与 CKS**（Kubernetes 官方管理员、开发者与安全认证）考生的实务备战建议。

如果你不是专职的 Kubernetes 集群管理员，看到满篇的 **GA**、**KEP**、**CRI**、**cgroup** 与 **DRA** 可能会觉得雾里看花。简单来说，**Kubernetes** 是一套负责在多台服务器上自动调度与管理“容器化应用程序”的开源系统；而 v1.38 改变了每台服务器上的本地代理程序（`kubelet`）如何向容器引擎确认资源上限规范、清理了旧版命令行的过渡参数，并将 **Pod 级别资源**、**`kuberc`** 与 **DRA（动态资源分配）可分割设备** 推进到 **GA（General Availability，正式稳定版）**。下文会先用白话拆解核心观念，再逐一带你掌握每个技术细节、确切参数、KEP 编号与考场影响。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://kubernetes.io/blog/2026/11/23/kubernetes-v1-38-sneak-peek/" target="_blank" rel="noopener noreferrer">Kubernetes v1.38 Sneak Peek</a> · <a href="https://certdirectory.io/blog/kubernetes-1-38-what-changes-for-cka-ckad-and-cks" target="_blank" rel="noopener noreferrer">Kubernetes 1.38: what changes for CKA, CKAD and CKS</a> · <a href="https://github.com/kubernetes/sig-release/blob/master/releases/release-1.38/README.md" target="_blank" rel="noopener noreferrer">Kubernetes 1.38 Release Schedule (SIG Release)</a></p>

<figure class="mfig">
  <img src="/images/kubernetes-v1-38-sneak-peek/fig01-k8s-v1-38-sneak-peek.avif" alt="2026 年 11 月 23 日于 kubernetes.io 发布的官方 Kubernetes v1.38 Sneak Peek 公告" loading="lazy" />
  <figcaption>图 1 — 2026 年 11 月 23 日发布的官方 <em>Kubernetes v1.38 Sneak Peek</em>，在 12 月 16 日目标发布日前预先揭露破坏性变更、弃用项目与预计转正的功能。来源：<a href="https://kubernetes.io/blog/2026/11/23/kubernetes-v1-38-sneak-peek/" target="_blank" rel="noopener noreferrer">kubernetes.io</a>。</figcaption>
</figure>

---

## 1. 发布时间线、版本周期与核心术语白话指南

Kubernetes v1.38 已于 **2026 年 11 月 17 日** 进入 **Code Freeze**（代码冻结：锁定新功能开发，专心修 Bug 稳定质量），随后于 **11 月 23 日** 公开 Sneak Peek，并计划于 **2026 年 12 月 16 日（星期三）** 正式发布 **GA（正式稳定版）**（实际日期仍可能依发布团队状态微调）。相较于大规模删除 API（应用程序接口，即 Kubernetes 对外提供的指令与配置格式）的版本，v1.38 的重心在于收紧节点启动时的依赖规范、清理旧版 `kubectl` 过渡参数，以及让高价值的资源管理与调度功能正式定案。

| 里程碑 / 轨道 | 日期 / 状态 | 核心影响 |
| :--- | :--- | :--- |
| **Code Freeze** | 2026 年 11 月 17 日 | v1.38 功能代码锁定，进入稳定化阶段 |
| **官方 Sneak Peek** | 2026 年 11 月 23 日 | 公布破坏性变更、弃用项目与预计转正功能清单 |
| **预计 GA 发布日** | 2026 年 12 月 16 日 | 依 SIG Release（负责版本发布的特别兴趣小组，即管理发布日程的志愿者团队）规划的目标发布日 |
| **认证考场版本对齐** | GA 后约 4–8 周 | CKA/CKAD/CKS 预计于 2027 年 1 月中旬至 2 月中旬从 v1.37 切换至 v1.38 |

### Kubernetes 功能如何成熟：Alpha → Beta → GA（以及“弃用”与“移除”的差别）

Kubernetes 的每项重要新功能都会走过固定的三个成熟阶段，并由一份称为 **KEP（Kubernetes Enhancement Proposal，Kubernetes 增强提案）** 的官方设计蓝图与审核文档来追踪：

- **Alpha（实验阶段）：** 早期原型，默认关闭。管理员必须手动打开 **Feature Gate**（功能开关）才能试用，API 随时可能大幅修改甚至取消。
- **Beta（公测阶段）：** 已经过充分测试且通常默认开启，但在正式定案前仍可能做小幅度调整。
- **GA — General Availability（正式稳定版 / Stable）：** 功能已达**生产环境可用**标准、永久默认开启，并享有严格的向后兼容保证。文章中提到的“转正”或“晋升 Stable”，指的就是进入 GA 阶段。
- **弃用（Deprecation）vs. 移除（Removal）：** **弃用**就像是“黄灯警告”——旧写法或旧参数现在还能用，但系统会提醒你赶紧换新写法；**移除**则是“红灯停用”——旧功能或字段被彻底删除，继续使用会直接失效或报错。

### 核心术语白话对照表

| 术语 | 白话解释 |
| :--- | :--- |
| **Cluster / Node / Pod** | **Cluster（集群）** 是由 Kubernetes 统一管理的整群服务器；**Node（节点）** 是其中单一台物理机或虚拟机；**Pod** 则是 Kubernetes 调度的最小单位——你可以把它想成包着一个或多个应用容器的“豆荚”，里面的容器共用网络与存储空间。 |
| **`kubelet` / `kubectl` / `kubeadm` / `kuberc`** | **`kubelet`** 是驻守在每台服务器上的“本地管理员”，负责启动并看管 Pod；**`kubectl`** 是工程师用来对集群下指令的命令行遥控器；**`kubeadm`** 是用来搭建与升级集群的安装工具；**`kuberc`** 则是你个人的 `kubectl` 偏好配置文件（如命令别名、默认参数），与存放集群登录钥匙的 `kubeconfig` 分开管理。 |
| **CRI、`containerd` / `CRI-O` 与 RPC** | **CRI（Container Runtime Interface）** 是 Kubernetes 与容器运行时（Container Runtime，即底层真正运行容器的引擎，如 **`containerd`** 或 **`CRI-O`**）之间的标准“插座接口”。**RPC（远程过程调用）** 则是 `kubelet` 通过这个插座直接向容器引擎发问的沟通方式。 |
| **`cgroup`（`v1` vs. `v2`）与 `cgroupDriver`** | Linux 的 **cgroup（控制组）** 就像是操作系统层面的“资源围栏”，负责限制容器最多能用多少 CPU 与内存。**`cgroup v2`** 是取代旧版 `v1` 的新一代统一架构；**`cgroupDriver`**（常见为 `systemd`（Linux 常见的系统服务总管）或 `cgroupfs`（直接通过 Linux 文件系统接口管理））则是负责管理这些围栏的管家。 |
| **Swap 与 `LimitedSwap`** | **Swap（内存交换空间）** 是把硬盘空间当成内存不足时的“紧急备用区”，避免程序一爆内存就被系统因内存耗尽（OOM，Out-Of-Memory）强制杀掉。**`LimitedSwap`** 则是 Kubernetes 在 `cgroup v2` 上提供的受控模式，允许 Pod 使用有限度的 Swap 空间。 |
| **DRA 与可分割设备（Partitionable Devices）** | **DRA（Dynamic Resource Allocation，动态资源分配）** 是 Kubernetes 用来分配高端硬件（如 AI GPU、FPGA（可编程硬件芯片）、高速网卡（NICs））的新一代弹性机制；**可分割设备**则让一张物理 GPU 可以整张交付，也可以安全切分成多个小分区给不同任务共用，不浪费算力。 |

---

## 2. Kubernetes v1.38 破坏性变更（Breaking Changes）

### 2.1 容器运行时必须主动上报 `cgroup` 驱动（`KEP-4033`）

你可以把 `cgroupDriver` 想成一张贴纸，上面写着这台服务器是由 `systemd` 还是 `cgroupfs` 来管理容器的资源围栏。在 v1.37 及更早版本中，管理员必须自己在 `KubeletConfiguration` 配置文件里手动填写这张贴纸（`kubeadm` 默认会填上 `cgroupDriver: systemd`）。但万一你手写的贴纸和容器引擎（`containerd` 或 `CRI-O`）实际用的管家不一致，节点就会出现难以排查的异常。

现代化的做法则是通过 [KEP-4033: Discover cgroup driver from CRI](https://kubernetes.dev/resources/keps/4033)（实现 PR 为 [kubernetes/kubernetes#136731](https://github.com/kubernetes/kubernetes/pull/136731)），彻底省去人工填写：改由 `kubelet` 直接调用 **CRI `RuntimeConfig` RPC**，当面问容器运行时：“你现在用的是哪一个 cgroup 驱动？”

在 Kubernetes v1.38 中，此机制将成为默认的严格规范：

- **默认停用并拒绝旧版配置：** `KubeletConfiguration` 中的 `cgroupDriver` 字段**正式弃用且会被 `kubelet` 拒绝**。若配置文件中仍保留该字段，`kubelet` 将无法启动，除非你明确开启临时性的 `LegacyCgroupDriverFallback` Feature Gate。
- **强制启动顺序：** 容器运行时**必须在 `kubelet` 启动前就绪**。若 `kubelet` 在重试后仍无法通过 `RuntimeConfig` 获取 cgroup 驱动，它会在**尚未向集群注册节点前**直接报错退出。
- **`kubeadm` 行为调整：** `kubeadm` 不再默认将 `cgroupDriver` 设为 `systemd`，且若容器运行时不支持 CRI `RuntimeConfig` RPC，`kubeadm` 的安装前预检（preflight checks）会直接报错。

```yaml
# v1.37 及更早版本写法（v1.38 默认直接拒绝）
apiVersion: kubelet.config.k8s.io/v1beta1
kind: KubeletConfiguration
cgroupDriver: systemd # 已弃用，除非开启 LegacyCgroupDriverFallback=true 否则启动失败
```

**运维建议：** 在将节点升级至 v1.38 之前，务必先确认并升级不支持 CRI `RuntimeConfig` 的旧版容器运行时，并从 `kubeadm` 与节点自动化脚本中移除硬编码的 `cgroupDriver` 配置。

### 2.2 Pod 级别资源与 `LimitedSwap` 内存行为变更（`KEP-2837`）

一般情况下，如果一个 Pod 里面装了多个容器（例如主程序加上一个帮忙收日志的 Sidecar 辅助容器），工程师得为每个容器分别配置 CPU 与内存上限。**Pod 级别资源规格（`spec.resources`）** 则允许你直接帮整个 Pod 设定一个“共用总预算”，不必逐一微调。

依据 [KEP-2837: Pod Level Resource Specifications](https://kubernetes.dev/resources/keps/2837)，在采用 **cgroup v2** 且启用 **`LimitedSwap`**（受限内存交换空间）的 Linux 节点上，v1.38 的 `kubelet` 将调整 Swap 配额计算方式：

- 当 Pod 使用 **Pod 级别资源配置（`spec.resources`）** 时，`kubelet` 会依据 **Pod 级别的内存设置**来应用 Swap 限制，而不是只看个别容器的设置。
- 若 Pod 级别的内存 `request`（保证保留的内存）**等于** `limit`（最高上限），该 Pod（包含**其中每一个容器**）将**完全分配不到任何 Swap**——即使个别容器将自身的内存 request 设得比 limit 低亦然。

若线上工作负载同时使用 `LimitedSwap` 与 Pod 级别 `spec.resources`，升级 v1.38 前请务必先行盘点测试，避免服务意外失去 Swap 缓冲空间。

---

## 3. 弃用、移除与持续推进的平台变动

除了上述两项破坏性变更，v1.38 也移除了过渡期的 `kubectl` 环境变量，并持续推进两项跨版本的平台淘汰。

<figure class="mfig">
  <img src="/images/kubernetes-v1-38-sneak-peek/fig03-k8s-1-38-deprecations-zh-hans.svg" alt="Kubernetes v1.38 破坏性变更、移除项目与持续推进的平台弃用项目架构对照图" loading="lazy" />
  <figcaption>图 2 — Kubernetes v1.38 破坏性变更、移除项目与持续淘汰机制对照总览（含对应 KEP 编号）。</figcaption>
</figure>

### 3.1 `kubectl`：移除 WebSocket 停用环境变量（`KEP-4006`）

当你执行 `kubectl exec`（进到运行中的容器里开终端）或 `kubectl port-forward`（把本地网络端口转发到 Pod）时，`kubectl` 需要一条实时、双向的流式连接。早期 Kubernetes 使用的是 Google 时代的旧协议 **SPDY**（如今网页生态已淘汰）；自 **v1.30**（`exec`、`attach`、`cp`）与 **v1.31**（`port-forward`）起，`kubectl` 已改以现代网页标准 **WebSockets** 作为默认传输协议（[KEP-4006](https://kubernetes.dev/resources/keps/4006)）。

v1.38 将正式**移除**以下两个用来退回旧行为的环境变量：

- `KUBECTL_REMOTE_COMMAND_WEBSOCKETS`
- `KUBECTL_PORT_FORWARD_WEBSOCKETS`

往后 `kubectl` 一律优先尝试 WebSockets，仅在必要时自动降级为 SPDY（与现有默认行为相同）。若 CI（持续集成自动化）流水线、包装脚本或个人终端环境配置文件（dotfiles）仍设置了这两个变量，请直接移除——在 v1.38 中它们将不再有任何作用。

### 3.2 `kubectl`：`kuberc` 凭证插件白名单移除 `name` 字段（`KEP-3104`）

`kubeconfig` 文件存放的是敏感的集群地址与登录凭证；而 **`kuberc`** 则是专门存放个人 `kubectl` 操作偏好的独立配置文件——包含命令别名、默认参数，以及规范 `kubectl` 可以运行哪些外部登录验证插件的安全白名单（[KEP-3104](https://kubernetes.dev/resources/keps/3104)）。

在 Beta 版 `kubectl.config.k8s.io/v1beta1` API 中，`credentialPluginAllowlist` 曾允许以 `name` 作为 `command` 的别名（该字段已自 v1.36 起标记为弃用）。随着 `kuberc` 预计于 v1.38 转正为 **Stable（GA）**，全新的 `kubectl.config.k8s.io/v1` API 将**不再包含 `name`**。请立即将白名单项目改写为 `command`：

```yaml
apiVersion: kubectl.config.k8s.io/v1
kind: Preference
credentialPluginPolicy: Allowlist
credentialPluginAllowlist:
  - command: foo # 请使用 command — v1 已移除 name: foo
```

### 3.3 持续推进：`cgroup v1` 支持退场规划（`KEP-5573`）

`cgroup v1` 是较旧一代的 Linux 资源管控架构，现代 Linux 发行版与 Kubernetes 新功能（例如 `LimitedSwap`）都已建立在更统一、干净的 `cgroup v2` 之上。自 **v1.35** 起，除非在 `KubeletConfiguration` 中设置 `failCgroupV1: false`，否则 `kubelet` 无法在 `cgroup v1` 节点启动（[KEP-5573](https://kubernetes.dev/resources/keps/5573)）。v1.38 虽仍保留 `failCgroupV1: false`，但官方明确指出这仅是**短期权宜之计**，`cgroup v1` 将于未来版本彻底移除，尚未迁移的环境应尽速规划升级至 `cgroup v2`。

### 3.4 持续推进：Admission Webhook 不再接收虚拟鉴权审查请求（`KEP-5793`）

所有送进 Kubernetes 的请求都会经过 **API Server**（集群的总大门）。**Admission Webhook** 就像是门口的安检站，在资源真正写入数据库前进行自定义的合规检查或自动补全字段。但下面这六种资源属于“**虚拟审查资源**”——它们并不会真的存进数据库，而是用来实时询问“这张凭证有效吗？”或“这位用户有权限做这件事吗？”的查询请求：

- `TokenReview`
- `SelfSubjectReview`
- `SubjectAccessReview`
- `SelfSubjectAccessReview`
- `LocalSubjectAccessReview`
- `SelfSubjectRulesReview`

把高频率的权限查询也送进 Admission Webhook 不仅拖慢速度，还可能引发循环卡死。因此自 **v1.37** 起，`ExcludeAdmissionWebhookVirtualResources` Feature Gate 已默认开启（[KEP-5793](https://kubernetes.dev/resources/keps/5793)），负责验证检查（Validating）与自动修改（Mutating）的 Admission Webhook 不再收到针对上述虚拟写入请求（客户端通过“创建”请求触发实时检查，但实际不写入数据库）的内容。创建或更新规则中包含上述资源的 Webhook 配置时，系统会返回弃用警告，API Server 启动时也会记录受影响的既有配置。虽然在 v1.38 仍可暂时关闭此 Feature Gate，但未来该功能转正为 Stable 时将会**强制锁定开启（locked on）**。

---

## 4. Kubernetes v1.38 预计转正与新登场重点功能

v1.38 预计有三项关键能力晋升 **GA（Stable）**，并迎来一项协调式驱逐（Eviction）**Alpha** API：

<div class="mfig-lead">
  <div class="mfig-lead-head">
    <p class="mfig-lead-kicker">KUBERNETES v1.38 功能演进蓝图</p>
    <h4 class="mfig-lead-title">三大功能预计转正（Stable）与一项协调式驱逐 Alpha API</h4>
    <p class="mfig-lead-sub">所有项目仍以 2026 年 12 月 16 日最终发布签核结果为准。</p>
  </div>
  <div class="mfig-lead-grid">
    <div class="mfig-card">
      <div class="mfig-tag">STABLE · KEP-3104</div>
      <h4>kuberc 用户偏好配置</h4>
      <p>正式定案 <code>kubectl.config.k8s.io/v1</code>，将命令别名、默认参数与 <code>credentialPluginAllowlist</code> 与集群 kubeconfig 分离。</p>
      <div class="mfig-meta">USER PREFERENCES</div>
    </div>
    <div class="mfig-arrow">·</div>
    <div class="mfig-card">
      <div class="mfig-tag">STABLE · KEP-2837</div>
      <h4>Pod 级别资源规格</h4>
      <p>通过 Pod 级别 <code>spec.resources</code> 统一声明 CPU、内存与 HugePages（大型预先配置内存分页）的 requests/limits（须留意 <code>LimitedSwap</code> 规则）。</p>
      <div class="mfig-meta">RESOURCE MANAGEMENT</div>
    </div>
    <div class="mfig-arrow">·</div>
    <div class="mfig-card">
      <div class="mfig-tag">STABLE · KEP-4815</div>
      <h4>DRA 可分割设备支持</h4>
      <p>DRA 驱动可同时将 GPU 以整卡或切分分区形式暴露，调度器确保不超出物理资源；<code>DRAPartitionableDevices</code> 将锁定开启。</p>
      <div class="mfig-meta">DYNAMIC ALLOCATION</div>
    </div>
  </div>
  <p class="mfig-lead-note"><b>Alpha 新登场（KEP-4563）：</b><code>EvictionRequest</code> API（须启用 <code>EvictionRequestAPI</code> Gate）让应用程序与 Responder（已注册的清理协调处理程序）在 Pod 被驱逐前能先完成数据迁移或清理，与 PodDisruptionBudgets（PDB，最低可用副本数规范）相辅相成而非取代 PDB。</p>
</div>

1. **`kuberc` 晋升 Stable / GA（`KEP-3104`）：** 正式确立个人 `kubectl` 操作偏好与插件白名单的标准配置接口（[kuberc 官方文档](https://kubernetes.io/docs/reference/kubectl/kuberc/)）。
2. **Pod 级别资源晋升 Stable / GA（`KEP-2837`）：** 让开发者能在 `spec.resources` 级别直接设置整个 Pod 的 CPU、内存与 HugePages（供数据库等高性能程序使用的大型内存分页）配额，不必为每个 Sidecar 容器逐一微调（[Pod-level resources 文档](https://kubernetes.io/docs/tasks/configure-pod-container/assign-pod-level-resources/)）。
3. **DRA 可分割设备支持晋升 Stable / GA（`KEP-4815`）：**
   - **为什么 DRA 很重要：** 传统 Kubernetes 调度器只看得懂“2 核 CPU、4 GiB 内存”这种简单数字，早期插件也往往只能把“一整张物理 GPU”锁给单个 Pod——就算某个轻量 AI 推理任务只用得到四分之一张卡，剩下的算力也只能闲置。**DRA（Dynamic Resource Allocation，动态资源分配）** 正是为了解决 GPU、FPGA、高速网卡等复杂硬件的弹性申请与配置而生的现代化架构。
   - **“可分割设备”在做什么：** 你可以把一张高端 AI GPU 想成一个可以切成 8 片的披萨。通过即将转正为 GA 的 **Partitionable Devices**，DRA 驱动可以将同一张物理加速器**同时以“完整整卡”与“切分后的小分区”（例如 1/2 或 1/4）**暴露给集群，再由调度器（决定每个 Pod 要放到哪台 Node 运行的组件）精确检查物理资源上限，让多个 Pod 干净地共享一张卡而不互相超卖（[Partitionable devices 文档](https://kubernetes.io/docs/concepts/resource-management/dynamic-resource-allocation/dra-features/#partitionable-devices)）。转正后 `DRAPartitionableDevices` Feature Gate 将锁定开启。
4. **`EvictionRequest` API 进入 Alpha（`KEP-4563`）：**
   - **白话解决的问题：** 当某台服务器需要停机维护（node drain）或重新调度时，Kubernetes 必须把上面的 Pod 移走。过去的 **PodDisruptionBudgets（PDB）** 比较像是“最低留守人力规定”（例如：同时最多只能下线 1 个副本），而驱逐动作本身则是直接通知 Pod 关机。
   - **`EvictionRequest` 如何运作：** 这项 Alpha API 加入了“先敲门打招呼”的协调流程。控制器（controller，即自动化控制循环）可创建 `EvictionRequest`，并由驱逐请求控制器（eviction request controller）与为该 Pod 注册配置的 **Responder**（专属清理协作程序）协调，让应用程序有机会先完成手头进行中的任务、迁移内存状态或清理资源再终止。若无可用 Responder 或超时未完成，Kubernetes 会退回既有的 API 驱逐机制，并继续遵守 **PDB**。需开启 `EvictionRequestAPI` Feature Gate 与对应的 Alpha API 组（须手动开启的实验性 API 端点组）方可使用。

---

## 5. 对 CKA、CKAD 与 CKS 认证考生的实质影响

**Linux Foundation（Linux 基金会）** 负责主导三项最具代表性的 Kubernetes 实操认证：**CKA**（集群管理员，侧重搭建与运维集群）、**CKAD**（应用开发者，侧重部署与配置应用程序）与 **CKS**（安全专家，侧重强化集群安全防护）。

根据 CertDirectory 的分析与 Linux Foundation 官方考试 FAQ，目前 **CKA、CKAD 与 CKS** 考场均采用 **Kubernetes v1.37**，且依惯例会在新的次要版本（Minor Release）正式发布后 **4 至 8 周内** 完成考场环境对齐。若 v1.38 如期于 **2026 年 12 月 16 日** 发布，考场环境预计将于 **2027 年 1 月中旬至 2 月中旬** 左右切换至 v1.38（报名前仍请以 [Linux Foundation CKA/CKAD/CKS FAQ](https://docs.linuxfoundation.org/tc-docs/certification/faq-cka-ckad-cks) 当下公告为准）。

<figure class="mfig">
  <img src="/images/kubernetes-v1-38-sneak-peek/fig02-certdirectory-v1-38-certs.avif" alt="CertDirectory 针对 Kubernetes 1.38 对 CKA、CKAD 与 CKS 认证影响的解析文章" loading="lazy" />
  <figcaption>图 3 — CertDirectory 解析 Kubernetes v1.38 功能演进与破坏性变更对 CKA、CKAD 与 CKS 考场环境的具体影响。来源：<a href="https://certdirectory.io/blog/kubernetes-1-38-what-changes-for-cka-ckad-and-cks" target="_blank" rel="noopener noreferrer">certdirectory.io</a>。</figcaption>
</figure>

<figure class="mfig">
  <img src="/images/kubernetes-v1-38-sneak-peek/fig04-k8s-1-38-cert-impact-zh-hans.svg" alt="Kubernetes v1.38 发布至 CKA、CKAD、CKS 考场切换时间线与考科重点对照图" loading="lazy" />
  <figcaption>图 4 — Kubernetes v1.37 切换至 v1.38 的考场预估时间窗口，以及 CKA、CKAD、CKS 各科对应重点。</figcaption>
</figure>

| 认证科目 | 直接影响备考的 v1.38 变动 | 实务应考建议 |
| :--- | :--- | :--- |
| **CKA** | `kubeadm` 与 `kubelet` cgroup 驱动探测（`KEP-4033`）、`cgroup v2`（`KEP-5573`）、`kubectl` WebSocket 清理（`KEP-4006`） | 在本地练习 `kubeadm` 搭建与升级集群时，**不要**再在 `KubeletConfiguration` 中硬编码 `cgroupDriver`，并确认容器运行时已启动且支持 CRI `RuntimeConfig`。 |
| **CKAD** | Pod 级别资源转正（`KEP-2837`）、`EvictionRequest` API Alpha（`KEP-4563`） | 熟悉 Pod 级别 `spec.resources` 与容器级别 `resources` 的差异与交互方式（参考考场允许查阅的官方文档），并理解 `EvictionRequest` 与 PDB 的互补定位。 |
| **CKS** | `kuberc` `v1` 凭证插件白名单（`KEP-3104`）、`ExcludeAdmissionWebhookVirtualResources`（`KEP-5793`） | 在 `kuberc` `credentialPluginAllowlist` 中务必使用 `command:`（而非已移除的 `name:`），并牢记 Admission Webhook 默认不会拦截 `TokenReview` / `SubjectAccessReview` 等虚拟写入请求（以创建请求触发的实时检查）。 |

**备考节奏建议：** 若你的考试预约在 **2026 年 12 月或 2027 年 1 月初**，请直接以 **v1.37** 环境练习；若预计在 **2027 年 1 月下旬或 2 月** 应考，建议先以预约当下 FAQ 公告的版本建立练习集群，并在 v1.38 正式发布后亲手做一次 `kubeadm` 升级演练。

---

## 6. 升级前与考前检核清单

无论是准备将生产集群升级至 v1.38，还是搭建下一阶段的认证练习环境，建议逐项确认以下检核点：

- [ ] **确认容器运行时支持 CRI `RuntimeConfig`：** 确保 `containerd` 或 `CRI-O` 版本兼容且先于 `kubelet` 启动，让 `kubelet` 能正确获取建议的 cgroup 驱动（`KEP-4033`）。
- [ ] **移除 `KubeletConfiguration` 中的 `cgroupDriver`：** 从 `kubeadm` 配置模板与节点自动化脚本移除硬编码的 `cgroupDriver`（除非暂时启用 `LegacyCgroupDriverFallback`）。
- [ ] **盘点 `LimitedSwap` 与 Pod 级别 `spec.resources`：** 在启用 `LimitedSwap` 的 Linux `cgroup v2` 节点上，确认是否存在 Pod 级别 `requests.memory == limits.memory` 导致整组 Pod 失去 Swap 的工作负载（`KEP-2837`）。
- [ ] **清理 `kubectl` CI 脚本与 `kuberc`：** 移除 `KUBECTL_REMOTE_COMMAND_WEBSOCKETS` 与 `KUBECTL_PORT_FORWARD_WEBSOCKETS`（`KEP-4006`），并将 `kuberc` 白名单的 `name:` 改为 `command:`（`KEP-3104`）。
- [ ] **推进 `cgroup v2` 与 Webhook 盘点：** 替换 `failCgroupV1: false` 临时配置（`KEP-5573`），并确认没有安全审计机制依赖 Admission Webhook 拦截 `TokenReview` 或 `SubjectAccessReview`（`KEP-5793`）。

<p class="mfig-source-note"><span class="mfig-source-label">CANONICAL REFERENCES</span> <a href="https://kubernetes.io/blog/2026/11/23/kubernetes-v1-38-sneak-peek/" target="_blank" rel="noopener noreferrer">Kubernetes v1.38 Sneak Peek (kubernetes.io)</a> · <a href="https://certdirectory.io/blog/kubernetes-1-38-what-changes-for-cka-ckad-and-cks" target="_blank" rel="noopener noreferrer">Kubernetes 1.38: what changes for CKA, CKAD and CKS (certdirectory.io)</a> · <a href="https://github.com/kubernetes/sig-release/blob/master/releases/release-1.38/README.md" target="_blank" rel="noopener noreferrer">SIG Release 1.38 Schedule</a> · <a href="https://docs.linuxfoundation.org/tc-docs/certification/faq-cka-ckad-cks" target="_blank" rel="noopener noreferrer">Linux Foundation CKA/CKAD/CKS FAQ</a> · <a href="https://kubernetes.dev/resources/keps/4033" target="_blank" rel="noopener noreferrer">KEP-4033</a> · <a href="https://kubernetes.dev/resources/keps/2837" target="_blank" rel="noopener noreferrer">KEP-2837</a> · <a href="https://kubernetes.dev/resources/keps/3104" target="_blank" rel="noopener noreferrer">KEP-3104</a> · <a href="https://kubernetes.dev/resources/keps/4006" target="_blank" rel="noopener noreferrer">KEP-4006</a> · <a href="https://kubernetes.dev/resources/keps/5573" target="_blank" rel="noopener noreferrer">KEP-5573</a> · <a href="https://kubernetes.dev/resources/keps/5793" target="_blank" rel="noopener noreferrer">KEP-5793</a> · <a href="https://kubernetes.dev/resources/keps/4815" target="_blank" rel="noopener noreferrer">KEP-4815</a> · <a href="https://kubernetes.dev/resources/keps/4563" target="_blank" rel="noopener noreferrer">KEP-4563</a></p>
