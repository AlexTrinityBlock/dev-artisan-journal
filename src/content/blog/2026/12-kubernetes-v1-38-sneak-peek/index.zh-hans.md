---
title: "Kubernetes v1.38 抢先看与认证影响解析：CRI cgroupDriver 破坏性变更、弃用项目与 CKA/CKAD/CKS 备战指南"
description: "完整解析 Kubernetes v1.38（预计 2026 年 12 月 16 日发布）核心变动：KEP-4033 CRI RuntimeConfig 探测 cgroup 驱动、LimitedSwap Pod 级别内存行为、kubectl/kuberc 移除项目、DRA 与 Pod 级别资源转正，以及 CKA/CKAD/CKS 考场时间线。"
pubDate: 2026-12-13
category: "Kubernetes"
tags: ["Kubernetes", "Kubernetes v1.38", "CKA", "CKAD", "CKS", "kubeadm", "kubelet", "kubectl", "kuberc", "DRA"]
keywords: ["Kubernetes v1.38 抢先看", "Kubernetes 1.38 破坏性变更", "KEP-4033 cgroupDriver CRI RuntimeConfig", "LegacyCgroupDriverFallback", "kuberc v1 credentialPluginAllowlist", "KUBECTL_REMOTE_COMMAND_WEBSOCKETS 移除", "KEP-2837 Pod 级别资源 LimitedSwap", "KEP-4815 DRA 可分割设备", "KEP-4563 EvictionRequest API", "KEP-5573 cgroup v1 移除", "KEP-5793 ExcludeAdmissionWebhookVirtualResources", "Kubernetes 1.38 CKA CKAD CKS 考试", "Kubernetes v1.38 发布日期 2026 年 12 月 16 日"]
featured: false
author: "Alex.Hsiao"
readTime: "10 分钟阅读"
cardImage: ./cover.webp
cardImageAlt: "Kubernetes v1.38 抢先看与 CKA/CKAD/CKS 认证影响专题封面"
---

# Kubernetes v1.38 抢先看与认证影响解析：CRI cgroupDriver 破坏性变更、弃用项目与 CKA/CKAD/CKS 备战指南

2026 年 11 月 23 日——距离预定发布日 **2026 年 12 月 16 日** 还有三周——Kubernetes 发布团队正式发表 **Kubernetes v1.38 Sneak Peek**，说明 v1.38 预计纳入的破坏性变更（Breaking Changes）、弃用与移除项目、持续推进的平台淘汰，以及即将转正（Stable）的重点功能。次日，CertDirectory 也发表专文，将这些上游变动转译为 **CKA、CKAD 与 CKS** 考生的实务备战建议。由于 v1.38 改变了 `kubelet` 与 `kubeadm` 获取容器运行时（Container Runtime）cgroup 驱动的方式，并将 `kuberc`、Pod 级别资源与 DRA 可分割设备推进至 Stable，无论是集群运维人员还是认证考生，都需要提前掌握这波更新。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://kubernetes.io/blog/2026/11/23/kubernetes-v1-38-sneak-peek/" target="_blank" rel="noopener noreferrer">Kubernetes v1.38 Sneak Peek</a> · <a href="https://certdirectory.io/blog/kubernetes-1-38-what-changes-for-cka-ckad-and-cks" target="_blank" rel="noopener noreferrer">Kubernetes 1.38: what changes for CKA, CKAD and CKS</a> · <a href="https://github.com/kubernetes/sig-release/blob/master/releases/release-1.38/README.md" target="_blank" rel="noopener noreferrer">Kubernetes 1.38 Release Schedule (SIG Release)</a></p>

<figure class="mfig">
  <img src="/images/kubernetes-v1-38-sneak-peek/fig01-k8s-v1-38-sneak-peek.avif" alt="2026 年 11 月 23 日于 kubernetes.io 发布的官方 Kubernetes v1.38 Sneak Peek 公告" loading="lazy" />
  <figcaption>图 1 — 2026 年 11 月 23 日发布的官方 <em>Kubernetes v1.38 Sneak Peek</em>，在 12 月 16 日目标发布日前预先揭露破坏性变更、弃用项目与预计转正的功能。来源：<a href="https://kubernetes.io/blog/2026/11/23/kubernetes-v1-38-sneak-peek/" target="_blank" rel="noopener noreferrer">kubernetes.io</a>。</figcaption>
</figure>

---

## 1. 发布时间线与更新全览

Kubernetes v1.38 已于 **2026 年 11 月 17 日** 进入 Code Freeze，随后于 **11 月 23 日** 公开 Sneak Peek，并计划于 **2026 年 12 月 16 日（星期三）** 正式发布 GA（实际日期仍可能依发布团队状态微调）。相较于大规模删除 API 的版本，v1.38 的重心在于收紧节点启动时的依赖规范、清理旧版 `kubectl` 过渡参数，以及让高价值的资源管理与调度功能正式定案。

| 里程碑 / 轨道 | 日期 / 状态 | 核心影响 |
| :--- | :--- | :--- |
| **Code Freeze** | 2026 年 11 月 17 日 | v1.38 功能代码锁定，进入稳定化阶段 |
| **官方 Sneak Peek** | 2026 年 11 月 23 日 | 公布破坏性变更、弃用项目与预计转正功能清单 |
| **预计 GA 发布日** | 2026 年 12 月 16 日 | 依 SIG Release 日程规划的目标发布日 |
| **认证考场版本对齐** | GA 后约 4–8 周 | CKA/CKAD/CKS 预计于 2027 年 1 月中旬至 2 月中旬从 v1.37 切换至 v1.38 |

---

## 2. Kubernetes v1.38 破坏性变更（Breaking Changes）

### 2.1 容器运行时必须主动上报 `cgroup` 驱动（`KEP-4033`）

v1.38 对运维影响最大的一项改动，在于 `kubelet` 获取 cgroup 驱动的方式。在 v1.37 及更早版本中，管理员可在 `KubeletConfiguration` 文件中手动配置 `cgroupDriver`，而 `kubeadm` 默认也会将 `cgroupDriver` 设为 `systemd`。现代化的做法则是通过 [KEP-4033: Discover cgroup driver from CRI](https://kubernetes.dev/resources/keps/4033)（实现 PR 为 [kubernetes/kubernetes#136731](https://github.com/kubernetes/kubernetes/pull/136731)），由 `kubelet` 调用 **CRI `RuntimeConfig` RPC**，直接向容器运行时查询其建议使用的 cgroup 驱动。

在 Kubernetes v1.38 中，此机制将成为默认的严格规范：

- **默认停用并拒绝旧版配置：** `KubeletConfiguration` 中的 `cgroupDriver` 字段**正式弃用且会被 `kubelet` 拒绝**。若配置文件中仍保留该字段，`kubelet` 将无法启动，除非你明确开启临时性的 `LegacyCgroupDriverFallback` Feature Gate。
- **强制启动顺序：** 容器运行时**必须在 `kubelet` 启动前就绪**。若 `kubelet` 在重试后仍无法通过 `RuntimeConfig` 获取 cgroup 驱动，它会在**尚未向集群注册节点前**直接报错退出。
- **`kubeadm` 行为调整：** `kubeadm` 不再默认将 `cgroupDriver` 设为 `systemd`，且若容器运行时不支持 CRI `RuntimeConfig` RPC，`kubeadm` 的 preflight 检查会直接报错。

```yaml
# v1.37 及更早版本写法（v1.38 默认直接拒绝）
apiVersion: kubelet.config.k8s.io/v1beta1
kind: KubeletConfiguration
cgroupDriver: systemd # 已弃用，除非开启 LegacyCgroupDriverFallback=true 否则启动失败
```

**运维建议：** 在将节点升级至 v1.38 之前，务必先确认并升级不支持 CRI `RuntimeConfig` 的旧版容器运行时，并从 `kubeadm` 与节点自动化脚本中移除硬编码的 `cgroupDriver` 配置。

### 2.2 Pod 级别资源与 `LimitedSwap` 内存行为变更（`KEP-2837`）

依据 [KEP-2837: Pod Level Resource Specifications](https://kubernetes.dev/resources/keps/2837)，在采用 **cgroup v2** 且启用 **`LimitedSwap`** 的 Linux 节点上，v1.38 的 `kubelet` 将调整 Swap 配额计算方式：

- 当 Pod 使用 **Pod 级别资源配置（`spec.resources`）** 时，`kubelet` 会依据 **Pod 级别的内存设置**来应用 Swap 限制。
- 若 Pod 级别的内存 `request` **等于** `limit`，该 Pod（包含**其中每一个容器**）将**完全分配不到任何 Swap**——即使个别容器将自身的内存 request 设得比 limit 低亦然。

若线上工作负载同时使用 `LimitedSwap` 与 Pod 级别 `spec.resources`，升级 v1.38 前请务必先行盘点测试。

---

## 3. 弃用、移除与持续推进的平台变动

除了上述两项破坏性变更，v1.38 也移除了过渡期的 `kubectl` 环境变量，并持续推进两项跨版本的平台淘汰。

<figure class="mfig">
  <img src="/images/kubernetes-v1-38-sneak-peek/fig03-k8s-1-38-deprecations-zh-hans.svg" alt="Kubernetes v1.38 破坏性变更、移除项目与持续推进的平台弃用项目架构对照图" loading="lazy" />
  <figcaption>图 2 — Kubernetes v1.38 破坏性变更、移除项目与持续淘汰机制对照总览（含对应 KEP 编号）。</figcaption>
</figure>

### 3.1 `kubectl`：移除 WebSocket 停用环境变量（`KEP-4006`）

`kubectl` 自 **v1.30** 起已将 `exec`、`attach`、`cp` 的默认传输协议从 SPDY 改为 WebSockets，并自 **v1.31** 起将 `port-forward` 默认改为 WebSockets（[KEP-4006](https://kubernetes.dev/resources/keps/4006)）。v1.38 将正式**移除**以下两个用来退回旧行为的环境变量：

- `KUBECTL_REMOTE_COMMAND_WEBSOCKETS`
- `KUBECTL_PORT_FORWARD_WEBSOCKETS`

往后 `kubectl` 一律优先尝试 WebSockets，仅在必要时自动降级为 SPDY（与现有默认行为相同）。若 CI 流水线或本地脚本仍设置了这两个变量，请直接移除。

### 3.2 `kubectl`：`kuberc` 凭证插件白名单移除 `name` 字段（`KEP-3104`）

`kuberc` 负责将 `kubectl` 用户偏好（别名、默认参数与凭证插件策略）与 `kubeconfig` 中的集群凭证分离（[KEP-3104](https://kubernetes.dev/resources/keps/3104)）。在 Beta 版 `kubectl.config.k8s.io/v1beta1` API 中，`credentialPluginAllowlist` 曾允许以 `name` 作为 `command` 的别名（该字段已自 v1.36 起标记为弃用）。

随着 `kuberc` 预计于 v1.38 转正为 **Stable**，全新的 `kubectl.config.k8s.io/v1` API 将**不再包含 `name`**。请立即将白名单项目改写为 `command`：

```yaml
apiVersion: kubectl.config.k8s.io/v1
kind: Preference
credentialPluginPolicy: Allowlist
credentialPluginAllowlist:
  - command: foo # 请使用 command — v1 已移除 name: foo
```

### 3.3 持续推进：`cgroup v1` 支持退场规划（`KEP-5573`）

自 **v1.35** 起，除非在 `KubeletConfiguration` 中设置 `failCgroupV1: false`，否则 `kubelet` 无法在 `cgroup v1` 节点启动（[KEP-5573](https://kubernetes.dev/resources/keps/5573)）。v1.38 虽仍保留 `failCgroupV1: false`，但官方明确指出这仅是**短期权宜之计**，`cgroup v1` 将于未来版本彻底移除，尚未迁移的环境应尽速规划升级至 `cgroup v2`。

### 3.4 持续推进：Admission Webhook 不再接收虚拟鉴权审查请求（`KEP-5793`）

自 **v1.37** 起，`ExcludeAdmissionWebhookVirtualResources` Feature Gate 已默认开启（[KEP-5793](https://kubernetes.dev/resources/keps/5793)）。Validating 与 Mutating Admission Webhook 不再收到针对以下虚拟写入资源的请求：

- `TokenReview`
- `SelfSubjectReview`
- `SubjectAccessReview`
- `SelfSubjectAccessReview`
- `LocalSubjectAccessReview`
- `SelfSubjectRulesReview`

创建或更新规则中包含上述资源的 Webhook 配置时，系统会返回弃用警告，API Server 启动时也会记录受影响的既有配置。虽然在 v1.38 仍可暂时关闭此 Feature Gate，但未来该功能转正为 Stable 时将会**强制锁定开启（locked on）**。

---

## 4. Kubernetes v1.38 预计转正与新登场重点功能

v1.38 预计有三项关键能力晋升 Stable，并迎来一项协调式驱逐（Eviction）Alpha API：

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
      <p>通过 Pod 级别 <code>spec.resources</code> 统一声明 CPU、内存与 HugePages 的 requests/limits（须留意 <code>LimitedSwap</code> 规则）。</p>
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
  <p class="mfig-lead-note"><b>Alpha 新登场（KEP-4563）：</b><code>EvictionRequest</code> API（须启用 <code>EvictionRequestAPI</code> Gate）让应用程序与 Responder 在 Pod 被驱逐前能先完成数据迁移或清理，与 PodDisruptionBudgets（PDB）相辅相成而非取代 PDB。</p>
</div>

1. **`kuberc` 晋升 Stable（`KEP-3104`）：** 正式确立个人 `kubectl` 操作偏好与插件白名单的标准配置接口（[kuberc 官方文档](https://kubernetes.io/docs/reference/kubectl/kuberc/)）。
2. **Pod 级别资源晋升 Stable（`KEP-2837`）：** 让开发者能直接在 `spec.resources` 级别设置整个 Pod 的 CPU、内存与 HugePages 配额，不必为每个 Sidecar 容器逐一微调（[Pod-level resources 文档](https://kubernetes.io/docs/tasks/configure-pod-container/assign-pod-level-resources/)）。
3. **DRA 可分割设备支持晋升 Stable（`KEP-4815`）：** 允许 Dynamic Resource Allocation 驱动将物理设备（如 GPU）同时以完整设备与切分后的小分区呈现，由调度器确保分配组合不超过物理设备上限（[Partitionable devices 文档](https://kubernetes.io/docs/concepts/resource-management/dynamic-resource-allocation/dra-features/#partitionable-devices)）。转正后 `DRAPartitionableDevices` Feature Gate 将锁定开启。
4. **`EvictionRequest` API 进入 Alpha（`KEP-4563`）：** 为 Pod 驱逐提供更具协调性的流程。当节点需要排空（drain）或 Pod 需迁移时，控制器可创建 `EvictionRequest`，并由 eviction request controller 与为该 Pod 配置的 **Responder** 协调，让应用程序有机会先完成进行中的任务、迁移数据或清理资源再终止。若无可用 Responder 或超时未完成，Kubernetes 会退回既有的 API 驱逐机制，并继续遵守 **PodDisruptionBudgets（PDB）**。需开启 `EvictionRequestAPI` Feature Gate 与对应的 Alpha API 组方可使用。

---

## 5. 对 CKA、CKAD 与 CKS 认证考生的实质影响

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
| **CKS** | `kuberc` `v1` 凭证插件白名单（`KEP-3104`）、`ExcludeAdmissionWebhookVirtualResources`（`KEP-5793`） | 在 `kuberc` `credentialPluginAllowlist` 中务必使用 `command:`（而非已移除的 `name:`），并牢记 Admission Webhook 默认不会拦截 `TokenReview` / `SubjectAccessReview` 等虚拟资源请求。 |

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
