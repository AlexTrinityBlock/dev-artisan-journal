---
title: "HAMi-DRA（Project-HAMi/k8s-dra-driver）深度解析：在 Kubernetes 原生 DRA 架构上实现精细 GPU 切分与共享"
description: "兼顾白话导读与工程细节的 HAMi-DRA（Project-HAMi/k8s-dra-driver）完整解析：Kubernetes 动态资源分配（DRA）与 Consumable Capacity 如何结合 HAMi-core（libvgpu.so）、CDI 注入与 HAMi DRA Webhook，实现细粒度显存（VRAM）与 SM 算力隔离。"
pubDate: 2026-12-13T03:40:35+01:00
category: "Kubernetes"
tags: ["Kubernetes", "HAMi", "DRA", "GPU", "vGPU", "CUDA", "CDI", "Cloud Native"]
keywords: ["HAMi-DRA", "Project-HAMi k8s-dra-driver", "Kubernetes 动态资源分配 DRA", "DRA Consumable Capacity KEP-5075", "HAMi-core libvgpu.so", "hami-core-gpu.project-hami.io", "ResourceSlice", "ResourceClaim", "DeviceClass", "ResourceClaimTemplate", "Container Device Interface CDI", "HAMi DRA webhook", "Kubernetes GPU 切分共享", "vGPU 显存与算力隔离", "NVIDIA MIG 与 vGPU 对比", "Kubernetes 1.34 DRA GPU", "vGPUMonitor Prometheus"]
featured: false
author: "Alex.Hsiao"
readTime: "13 分钟阅读"
cardImage: ./cover.webp
cardImageAlt: "HAMi-DRA（Project-HAMi/k8s-dra-driver）Kubernetes 原生动态资源分配深度解析专题封面"
---

# HAMi-DRA（Project-HAMi/k8s-dra-driver）深度解析：在 Kubernetes 原生 DRA 架构上实现精细 GPU 切分与共享

过去在 Kubernetes 中调度 NVIDIA GPU，往往像“为了喝一杯浓缩咖啡而包下整间餐厅”。在传统的 **Device Plugin（设备插件）** 模式下，只要容器请求 `nvidia.com/gpu: 1`，就会独占一整张物理显卡——即便推理服务实际上只需要 20% 算力和 4 GiB 显存（VRAM）也是如此。为了解决算力浪费，开源项目 **HAMi**（Heterogeneous AI Computing Virtualization Middleware）率先通过自定义调度扩展器（Scheduler Extender）与 Webhook 实现了细粒度 vGPU 切分。而现在，借助 **HAMi-DRA（`Project-HAMi/k8s-dra-driver`）**，HAMi 正式将容器内 GPU 资源控制器（**HAMi-core**）整合进 Kubernetes 原生的新一代 **DRA（Dynamic Resource Allocation，动态资源分配）** 框架。

如果你平时不是专职的 Kubernetes GPU 运维工程师，看到 **DRA**、**Consumable Capacity**、**CDI**、**`ResourceSlice`** 与 **`HAMi-core`** 可能会觉得有些抽象。通俗来说：**DRA** 是 Kubernetes 新一代的硬件预约制度；**Consumable Capacity（可消费容量，源自 KEP-5075）** 让多组工作负载能安全地从同一张 GPU 切出各自需要的额度；而 **`HAMi-core`** 则是进驻在每个容器内部的守门员，确保任何程序都不会超用自己分配到的显存或算力。下文会先用白话厘清核心概念，再深入拆解完整架构、安装步骤、YAML 示例与使用限制。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/Project-HAMi/k8s-dra-driver" target="_blank" rel="noopener noreferrer">HAMi DRA Driver (Project-HAMi/k8s-dra-driver)</a> · <a href="https://project-hami.io/docs/installation/how-to-use-hami-dra" target="_blank" rel="noopener noreferrer">HAMi DRA for Kubernetes | HAMi</a></p>

<figure class="mfig">
  <img src="/images/hami-k8s-dra-driver/fig01-hami-k8s-dra-repo.avif" alt="Project-HAMi/k8s-dra-driver 官方 GitHub 仓库首页与 HAMi DRA Driver 说明" loading="lazy" />
  <figcaption>图 1 — 官方 <em>Project-HAMi/k8s-dra-driver</em> 仓库将支持 Consumable Capacity 的 Kubernetes 动态资源分配（DRA）带入 HAMi-core GPU 切分架构。来源：<a href="https://github.com/Project-HAMi/k8s-dra-driver" target="_blank" rel="noopener noreferrer">github.com/Project-HAMi/k8s-dra-driver</a>。</figcaption>
</figure>

---

## 1. 核心观念白话导读与术语速查表

在阅读 YAML 配置与 Helm 参数之前，最关键的一步是把 **“调度分配”**（决定 Pod 要去哪台节点、拿哪张 GPU）与 **“运行时隔离”**（确保容器启动后真的不会超出显存与算力配额）区分开来：

- **Device Plugin（传统设备插件）：** Kubernetes 较早期的硬件插件接口。它只能理解整数（`1`、`2`、`3` 张 GPU），若不靠外部调度扩展器，就无法原生表达“我只要 30% 算力与 4 GiB 显存”。
- **DRA（Dynamic Resource Allocation，动态资源分配）：** Kubernetes 针对 GPU、FPGA 与高速网卡等特殊硬件打造的现代化 API（`resource.k8s.io/v1`）。驱动程序会把设备能力结构化地发布出来，让内置的 `kube-scheduler` 直接根据容量与属性进行配对。
- **DRA Consumable Capacity（KEP-5075）：** 从 Kubernetes 1.34 起提供（需启用 `DRAConsumableCapacity` Feature Gate）的 DRA 扩展能力，允许单一物理设备对外宣告可分割的容量（如 `cores` 与 `memory`），让多个彼此独立的请求共享同一张 GPU。
- **CDI（Container Device Interface，容器设备接口）：** 由 `containerd` 与 `CRI-O` 等容器运行时支持的开放标准，用来精确描述容器启动前必须挂载哪些设备节点、共享库与环境变量。
- **VRAM（显存）vs. SM（流式多处理器）算力隔离：** GPU 资源包含两个维度：**VRAM** 是显卡上的高速内存（类似系统 RAM）；**SM** 则是并行计算核心（类似 CPU 核心）。同时隔离这两者，才能防止“吵闹邻居效应”——避免单一容器把显存吃光（导致 OOM 崩溃）或占满 100% 计算周期。
- **NVIDIA MIG vs. vGPU（`HAMi-core`）：** **MIG（Multi-Instance GPU）** 是*硬件级别*的切分技术，仅支持 A100、H100、B200 等特定数据中心级 GPU，且切分比例固定；而通过 **`HAMi-core`** 实现的 **vGPU** 则是*用户空间（User-space）软件虚拟化*（`libvgpu.so`），支持几乎所有 NVIDIA GPU（驱动 >= 440），且显存与 SM 算力百分比都能灵活指定。

### 核心术语速查表

| 术语 | 白话说明 |
| :--- | :--- |
| **`ResourceSlice`** | 节点上 DRA 驱动程序（`hami-core-gpu.project-hami.io`）发布的集群“资源清单卡”，标明每张 GPU 可用的 `cores` 与 `memory`。 |
| **`DeviceClass`** | 集群级别的设备分类目录（例如 `hami-core-gpu.project-hami.io`），通过 CEL 表达式筛选符合条件的设备。 |
| **`ResourceClaim`** | 一份具体的硬件预约单（例如“申请 1 份 GPU 切分，包含 50 cores 与 10Gi 显存”），可绑定给特定 Pod 使用。 |
| **`ResourceClaimTemplate`** | 可重复使用的预约模板，能为 `Deployment` 或 `StatefulSet` 创建的每个 Pod 自动生成专属的 `ResourceClaim`。 |
| **`HAMi-core`（`libvgpu.so`）** | HAMi 的容器内 CUDA/NVML 拦截库，通过 `/etc/ld.so.preload` 预加载，强制执行显存上限与 SM 算力节流。 |
| **HAMi DRA Webhook** | 可选的变更型准入 Webhook（Mutating Webhook），可自动将传统 `nvidia.com/gpu` / `gpumem` / `gpucores` 请求转换为原生 DRA `ResourceClaim`。 |

### 方案对比：传统 Device Plugin vs. NVIDIA MIG vs. HAMi-DRA

| 对比维度 | 传统 Device Plugin | NVIDIA MIG（硬件切分） | HAMi-DRA（`k8s-dra-driver` + `HAMi-core`） |
| :--- | :--- | :--- | :--- |
| **分配粒度** | 仅限整张 GPU（`1`、`2`...） | 固定硬件规格（如 `1g.10gb`） | 灵活指定 `cores`（如 `30`、`50`）与 `memory`（如 `4Gi`） |
| **支持 GPU 型号** | 所有 NVIDIA GPU | 仅限特定数据中心卡（A100、H100 等） | 广泛支持各类 NVIDIA GPU（驱动 `>= 440`） |
| **Kubernetes 调度方式** | 不透明的整数扩展资源计数器 | 原生或通过 NVIDIA DRA 驱动 | 原生 Kubernetes DRA + Consumable Capacity |
| **隔离机制** | 无（独占）或简易 MPS | 硬件级内存与 SM 故障隔离 | 用户空间 CUDA/NVML 拦截（`libvgpu.so`）+ CDI |
| **既有 Pod YAML 兼容性** | 原生兼容 | 需改写为 MIG 资源名称或 DRA | **同时支持**原生 DRA 与通过 Webhook 兼容旧版写法 |

---

## 2. 架构解析：`k8s-dra-driver`、`HAMi-core` 与 Webhook 如何协作

许多架构师常问：*“Kubernetes DRA 会取代 HAMi 吗？”* 答案是**不会——DRA 与 HAMi 是互补关系，而 HAMi-DRA 正是串联两者的桥梁。**

过去 Kubernetes 内置的 `kube-scheduler` 无法理解部分显存与算力配额，因此 HAMi 必须自行维护一套调度扩展器（Scheduler Extender）。引入 **DRA Consumable Capacity** 后，`kube-scheduler` 本身就能直接读取 `ResourceSlice` 中的 `cores` 与 `memory` 并完成调度，大幅减少了定制调度胶水代码。不过，DRA 本身只负责控制平面调度与设备准备，**并不负责**在容器启动后限制 CUDA 显存与算力——这部分依然由 **`HAMi-core`（`libvgpu.so`）** 在运行时把关。

<figure class="mfig">
  <img src="/images/hami-k8s-dra-driver/fig03-hami-dra-architecture-zh-hans.svg" alt="HAMi-DRA 架构图：呈现控制平面 ResourceSlice、DeviceClass、HAMi DRA Webhook、kube-scheduler，以及节点端 hami-kubelet-plugin 通过 CDI 注入 libvgpu.so 的完整关系" loading="lazy" />
  <figcaption>图 2 — HAMi-DRA 端到端架构：HAMi DRA Webhook 可选配转换旧版 Pod 请求，kube-scheduler 依据节点 ResourceSlice 进行原生配对，最后由 hami-kubelet-plugin 通过 CDI 将 HAMi-core（libvgpu.so）注入容器。来源：整理自 <a href="https://github.com/Project-HAMi/k8s-dra-driver" target="_blank" rel="noopener noreferrer">Project-HAMi/k8s-dra-driver</a> 与 <a href="https://project-hami.io/docs/installation/how-to-use-hami-dra" target="_blank" rel="noopener noreferrer">project-hami.io</a>。</figcaption>
</figure>

### 核心组件拆解

1. **`hami-kubelet-plugin`（节点 DaemonSet）：** 部署于每台 GPU 节点，注册名为 `hami-core-gpu.project-hami.io` 的 DRA 驱动程序。它通过 NVML 探测物理 GPU（若环境不支持 NVML 显存查询，则依次回退至节点注解 `hami.io/default-device-memory` 或全局参数 `preConfiguredDeviceMemory`），并将每张卡以可消费的 `cores` 与 `memory` 发布成 `ResourceSlice`。
2. **CDI + `HAMi-core`（`libvgpu.so`）注入器：** 当 Pod 被调度到节点时，`kubelet` 会调用 `hami-kubelet-plugin`（`NodePrepareResources`）。插件会在 `--cdi-root`（二进制默认 `/etc/cdi`，Helm Chart 默认 `/var/run/cdi`）生成 **CDI 规范文件**，把 `libvgpu.so` 与 `/etc/ld.so.preload` 挂载进容器，同时注入关键环境变量：
   - `CUDA_DEVICE_MEMORY_SHARED_CACHE`（该 Claim 专属的共享显存追踪缓存文件）
   - `CUDA_DEVICE_MEMORY_LIMIT_<idx>`（例如 `4096m` 或 `10240m`）
   - `CUDA_DEVICE_SM_LIMIT_<idx>`（SM 算力上限百分比，未指定时默认为 `60`）
   此外，插件也会为预约 GPU 的 Pod 加上 `hami.io/vgpu-node` 标签，方便后续资源准备与监控追踪。
3. **HAMi DRA Webhook（变更型准入 Webhook）：** 通过 `cert-manager` 管理 TLS 证书。它让开发团队能继续使用传统 DevicePlugin 风格的 Pod YAML（`nvidia.com/gpu`、`nvidia.com/gpumem`、`nvidia.com/gpucores` 与设备/UUID 注解），Webhook 会在 Pod 创建瞬间自动移除旧版资源字段并补上对应的 DRA `ResourceClaim`。
4. **监控组件（`vGPUMonitor` / `hami-dra-monitor`）：** 可选的 Prometheus 指标导出器，负责监听 `ResourceSlice` 与 `ResourceClaim` 状态并于 `/metrics` 提供指标（独立版 `k8s-dra-driver` 通过 `--set monitor.enabled=true` 启用并监听 `9394` 端口；`hami-dra` Helm Chart 则默认启用，可通过 Service/NodePort 暴露）。

---

## 3. 端到端运行流程：从 `ResourceSlice` 发布到 CUDA 限制生效

将控制平面与运行时串联起来，一个 GPU 请求在 HAMi-DRA 中的完整生命周期如下：

<figure class="mfig">
  <img src="/images/hami-k8s-dra-driver/fig04-hami-dra-workflow-zh-hans.svg" alt="HAMi-DRA 运行流程图：从 ResourceSlice 发布、Webhook 转换、kube-scheduler 原生调度、CDI 生成到 libvgpu.so 运行时拦截的五个阶段" loading="lazy" />
  <figcaption>图 3 — HAMi-DRA 请求生命周期：从节点 ResourceSlice 注册与可选的 Webhook 转换，到 kube-scheduler 原生配对、CDI 注入与 HAMi-core 运行时强制隔离。来源：<a href="https://github.com/Project-HAMi/k8s-dra-driver" target="_blank" rel="noopener noreferrer">Project-HAMi/k8s-dra-driver</a> 与 <a href="https://project-hami.io/docs/installation/how-to-use-hami-dra" target="_blank" rel="noopener noreferrer">project-hami.io</a>。</figcaption>
</figure>

1. **发布容量：** `hami-kubelet-plugin` 盘点节点上的 NVIDIA GPU，并以 `hami-core-gpu.project-hami.io` 驱动名称向 Kubernetes API Server 发布 `ResourceSlice`。
2. **提交请求（双路径）：** 用户可直接创建指定 `DeviceClass` `hami-core-gpu.project-hami.io` 的原生 `ResourceClaim` / `ResourceClaimTemplate`；或者沿用旧版 `nvidia.com/gpu`、`nvidia.com/gpumem` 与 `nvidia.com/gpucores` 写法，交由 **HAMi DRA Webhook** 实时转译成 `ResourceClaim`。
3. **原生调度：** `kube-scheduler` 执行 `DeviceClass` 中的 CEL 筛选条件，并依 `DRAConsumableCapacity` 扣减节点 `ResourceSlice` 上剩余的 `cores` 与 `memory`。只要容量足够，两个分别要求 `cores: 30, memory: 4Gi` 与 `cores: 60, memory: 8Gi` 的 Pod 就能安全地共享同一张物理 GPU。
4. **CDI 准备与注入：** 容器启动前，`kubelet` 调用 `hami-kubelet-plugin` 准备资源，产出包含 `libvgpu.so`、`/etc/ld.so.preload` 与 `CUDA_DEVICE_*` 环境变量的 CDI 描述文件。
5. **运行时强制隔离：** `containerd` 或 `CRI-O` 应用 CDI 配置后启动容器。容器内所有 CUDA 与 NVML 调用（如 `nvidia-smi`、PyTorch、vLLM、TensorRT）都会经过 `libvgpu.so` 拦截，只回报并允许使用配额内的 VRAM，同时按设定的 `cores` 比例节流 SM 计算。

---

## 4. 前置条件、安装步骤与验证方式

由于 HAMi-DRA 依赖 Kubernetes 较新的 DRA Consumable Capacity 机制，部署前请先确认集群与节点环境符合以下条件：

<figure class="mfig">
  <img src="/images/hami-k8s-dra-driver/fig02-hami-dra-docs.avif" alt="HAMi DRA for Kubernetes 官方文档页面，展示前置条件、cert-manager 安装与 Helm 部署命令" loading="lazy" />
  <figcaption>图 4 — 官方 <em>HAMi DRA for Kubernetes</em> 文档详列了 Kubernetes v1.34+ 前置条件、cert-manager 配置、Helm 安装命令与双模式用法。来源：<a href="https://project-hami.io/docs/installation/how-to-use-hami-dra" target="_blank" rel="noopener noreferrer">project-hami.io</a>。</figcaption>
</figure>

### 环境前置条件总览

| 项目 | 最低版本 / 必要配置 | 原因说明 |
| :--- | :--- | :--- |
| **Kubernetes 版本** | `>= 1.34` 且启用 `DRAConsumableCapacity` Feature Gate | 启用 DRA `ResourceSlice` 的可分割 `cores` 与 `memory` 容量（KEP-5075） |
| **容器运行时** | `containerd` 或 `CRI-O` 启用 **CDI**，且默认运行时设为 `nvidia` | 让 `hami-kubelet-plugin` 能通过 CDI 挂载 `libvgpu.so` 与 GPU 设备 |
| **NVIDIA Runtime 配置** | `/etc/nvidia-container-runtime/config.toml` 设置 `accept-nvidia-visible-devices-as-volume-mounts = true` | NVIDIA Container Runtime（`nvidia-docker > 2.0`）通过卷挂载选择设备的必要选项 |
| **NVIDIA GPU 驱动** | 版本 `>= 440` | `HAMi-core` 的最低驱动兼容版本 |
| **主机操作系统（`k8s-dra-driver`）** | `glibc >= 2.17` 且 `< 2.30`，Linux 内核 `>= 3.10` | `HAMi-core` 与 `hami-kubelet-plugin` 的运行时二进制兼容需求 |
| **TLS 证书管理（Webhook 模式）** | 集群已安装 `cert-manager` | 为 HAMi DRA Mutating Webhook 自动签发 TLS 证书 |

### 安装方式 A：完整 HAMi-DRA 套件（含驱动、Webhook 与监控）

适合多数希望**同时拥有**原生 DRA 能力与 DevicePlugin 兼容自动转换的生产环境：

```bash
# 1. 安装 cert-manager（HAMi DRA Webhook 需要 TLS 证书）
helm repo add jetstack https://charts.jetstack.io
helm repo update
helm install cert-manager jetstack/cert-manager \
  --namespace cert-manager \
  --create-namespace \
  --set crds.enabled=true

# 2. 添加并更新 HAMi-DRA Helm 仓库
helm repo add hami-dra https://project-hami.github.io/HAMi-DRA
helm repo update

# 3. 安装 HAMi-DRA（若主机已预先安装 GPU 驱动而非使用 GPU Operator 容器驱动，请加上 --set drivers.nvidia.containerDriver=false）
helm install hami-dra hami-dra/hami-dra \
  --namespace hami-system \
  --create-namespace
```

### 安装方式 B：独立安装 `k8s-dra-driver` OCI Chart

若只需要纯粹的 `hami-kubelet-plugin` DRA 驱动程序（例如在全原生 DRA 集群或 `kind` 实验环境中），可直接从 `Project-HAMi/k8s-dra-driver` 安装 OCI Chart：

```bash
helm install hami-dra-driver oci://registry-1.docker.io/projecthami/hami-dra-driver \
  --version <version> \
  --namespace hami-dra-driver \
  --create-namespace
```

在 `k8s-dra-driver` 的 `chart/values.yaml` 中，常用参数包括 `nvidiaDriverRoot`（主机安装驱动填 `/`，NVIDIA GPU Driver Container 填 `/run/nvidia/driver`）、`driver.cdiRoot`（`/var/run/cdi`）、`driver.preConfiguredDeviceMemory`（NVML 无法回报显存时的备选值）、`featureGates`（如 `HAMiCoreSupport`、`DynamicMIG`）以及 `monitor.enabled`（设为 `true` 可启用 `9394` 端口的 Prometheus `vGPUMonitor`）。

### 验证部署状态

```bash
# 1. 确认 kubelet plugin、webhook 与 monitor Pod 均为 Running
kubectl get pods -n hami-system

# 2. 确认节点 GPU 已发布为 DRA ResourceSlice
kubectl get resourceslices
```

在 `kubectl get resourceslices` 输出中，应该能看到 `DRIVER` 字段为 `hami-core-gpu.project-hami.io` 的节点资源记录。

---

## 5. 两种使用模式、YAML 示例与 `ResourceClaim` 限制

HAMi-DRA 允许在同一个集群内并存使用以下两种写法，让团队能平滑渐进地迁移：

### 模式一：DRA 原生模式（`DeviceClass`、`ResourceClaim` 与 `Pod`）

首先确认集群中已创建 `hami-core-gpu.project-hami.io` `DeviceClass`（通过 CEL 筛选 HAMi-core GPU 设备）：

```yaml
apiVersion: resource.k8s.io/v1
kind: DeviceClass
metadata:
  name: hami-core-gpu.project-hami.io
spec:
  selectors:
  - cel:
      expression: |-
        device.driver == "hami-core-gpu.project-hami.io" && device.attributes["hami-core-gpu.project-hami.io"].type == "hami-gpu"
```

接着创建指定 `cores` 百分比与 `memory` 大小的 `ResourceClaim`，并将其挂载至 `Pod`：

```yaml
apiVersion: resource.k8s.io/v1
kind: ResourceClaim
metadata:
  name: gpu-half-claim
spec:
  devices:
    requests:
    - name: gpu
      exactly:
        deviceClassName: hami-core-gpu.project-hami.io
        allocationMode: ExactCount
        count: 1
        capacity:
          requests:
            cores: 50
            memory: "10Gi"
---
apiVersion: v1
kind: Pod
metadata:
  name: gpu-test-dra
spec:
  containers:
  - name: cuda
    image: nvidia/cuda:13.0.1-base-ubi9
    command: ["sleep", "3600"]
    resources:
      claims:
      - name: gpu
  resourceClaims:
  - name: gpu
    resourceClaimName: gpu-half-claim
  restartPolicy: Never
```

若使用 `Deployment` 或 `StatefulSet`，请改用 `ResourceClaimTemplate`，让 Kubernetes 自动为每个 Pod 副本创建独立的 `ResourceClaim`。

### 模式二：DevicePlugin 兼容模式（免改现有 Pod YAML）

如果现有的 CI/CD 流程已经采用传统 HAMi 资源写法，**HAMi DRA Webhook** 会在后台自动将其转译为 DRA `ResourceClaim`：

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: gpu-test-compatible
spec:
  containers:
  - name: cuda
    image: nvidia/cuda:13.0.1-base-ubi9
    command: ["sleep", "3600"]
    resources:
      limits:
        nvidia.com/gpu: 1
        nvidia.com/gpumem: 10240
        nvidia.com/gpucores: 50
  restartPolicy: Never
```

### 上线前必读的 `ResourceClaim` 限制

根据 `Project-HAMi/k8s-dra-driver` 官方文档，设计多容器 Pod 时请务必遵守以下规范：

- **禁止跨 Pod 或跨容器共享同一份 Claim：** 不支持将单一 `hami-gpu` `ResourceClaim` 同时指派给多个 Pod，或同一个 Pod 内的多个容器（包含 `initContainers`）。
- **每个容器最多使用一份 Claim：** 单一容器至多只能引用一份 HAMi-Core Claim（若需要多张切分 GPU，请在*同一份* `ResourceClaim` 中声明多笔 `requests`，如同 `demo/yaml/setup.yaml` 中的 `double-gpu-0` 示例）。
- **模板生成的 Claim 适用相同限制：** 通过 `ResourceClaimTemplate` 自动生成的 Claim 也必须遵守上述单容器原则。
- **独立 Claim 仍可共享同一张物理 GPU：** 只要每个容器各自拥有独立的 `ResourceClaim`，它们依然可以被调度到同一张物理 GPU 上共享容量。

---

## 6. 监控集成与总结

在 `hami-dra` Helm Chart 中，监控服务默认即为启用状态（可通过 NodePort 如 `31995` 或 Prometheus 抓取配置访问 `/metrics`）；若采用独立版 `k8s-dra-driver` Chart，则可加上 `--set monitor.enabled=true` 开启监听 `9394` 端口的 `vGPUMonitor` Sidecar（需搭配 NVIDIA Container Runtime 库注入）。

对已经升级至 Kubernetes 1.34+ 并启用 `DRAConsumableCapacity` 的团队而言，**HAMi-DRA** 提供了一条极具吸引力的演进路线：既能拥抱上游原生的 DRA 调度与 `ResourceSlice` 可观测性，又能完整保留 `HAMi-core` 的灵活显存／算力隔离能力，同时通过 Webhook 无痛衔接既有的 `nvidia.com/gpu` 工作负载。

<p class="mfig-source-note"><span class="mfig-source-label">CANONICAL PRIMARY SOURCES</span> <a href="https://github.com/Project-HAMi/k8s-dra-driver" target="_blank" rel="noopener noreferrer">Project-HAMi/k8s-dra-driver (GitHub)</a> · <a href="https://project-hami.io/docs/installation/how-to-use-hami-dra" target="_blank" rel="noopener noreferrer">HAMi DRA for Kubernetes | HAMi</a> · <a href="https://github.com/Project-HAMi/HAMi-core" target="_blank" rel="noopener noreferrer">Project-HAMi/HAMi-core</a> · <a href="https://github.com/kubernetes/enhancements/tree/master/keps/sig-scheduling/5075-dra-consumable-capacity" target="_blank" rel="noopener noreferrer">KEP-5075: DRA Consumable Capacity</a></p>
