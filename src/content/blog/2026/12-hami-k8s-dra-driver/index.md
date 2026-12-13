---
title: "HAMi-DRA (Project-HAMi/k8s-dra-driver) Deep Dive: Fractional GPU Sharing on Kubernetes Native DRA"
description: "A plain-language and engineering deep dive into HAMi-DRA (Project-HAMi/k8s-dra-driver): how Kubernetes Dynamic Resource Allocation (DRA) with Consumable Capacity pairs with HAMi-core (libvgpu.so), CDI hooks, and the HAMi DRA mutating webhook to deliver fractional VRAM and SM compute isolation."
pubDate: 2026-12-13T03:40:35+01:00
category: "Kubernetes"
tags: ["Kubernetes", "HAMi", "DRA", "GPU", "vGPU", "CUDA", "CDI", "Cloud Native"]
keywords: ["HAMi-DRA", "Project-HAMi k8s-dra-driver", "Kubernetes Dynamic Resource Allocation", "DRA Consumable Capacity KEP-5075", "HAMi-core libvgpu.so", "hami-core-gpu.project-hami.io", "ResourceSlice", "ResourceClaim", "DeviceClass", "ResourceClaimTemplate", "Container Device Interface CDI", "HAMi DRA webhook", "fractional GPU sharing Kubernetes", "vGPU memory SM isolation", "NVIDIA MIG vs vGPU", "Kubernetes 1.34 DRA GPU", "vGPUMonitor Prometheus"]
featured: false
author: "Alex.Hsiao"
readTime: "13 min read"
cardImage: ./cover.webp
cardImageAlt: "Editorial cover for HAMi-DRA (Project-HAMi/k8s-dra-driver) deep dive on Kubernetes Dynamic Resource Allocation"
---

# HAMi-DRA (Project-HAMi/k8s-dra-driver) Deep Dive: Fractional GPU Sharing on Kubernetes Native DRA

For years, scheduling NVIDIA GPUs in Kubernetes felt like renting an entire banquet hall just to drink a single espresso. Under Kubernetes's legacy **Device Plugin** model, a container asking for `nvidia.com/gpu: 1` locks down an entire physical graphics card—even if an inference service only needs 20% of the compute cores and 4 GiB of video memory (VRAM). To solve that waste, **HAMi** (Heterogeneous AI Computing Virtualization Middleware) pioneered fractional GPU sharing using custom scheduler extenders and mutating webhooks. Now, with **HAMi-DRA (`Project-HAMi/k8s-dra-driver`)**, HAMi brings its in-container GPU controller (**HAMi-core**) directly onto Kubernetes's modern, native **Dynamic Resource Allocation (DRA)** framework.

If you are new to Kubernetes GPU infrastructure, terms like **DRA**, **Consumable Capacity**, **CDI**, **`ResourceSlice`**, and **`HAMi-core`** can sound intimidating. In plain terms, **DRA** is Kubernetes's next-generation hardware reservation system, **Consumable Capacity** (introduced via KEP-5075 in Kubernetes 1.34+) lets multiple workloads safely carve slices out of one shared GPU, and **`HAMi-core`** is the lightweight runtime guard inside each container that stops any workload from exceeding its promised VRAM or compute slice. Below, we unpack every concept in plain language first, then examine the exact architecture, installation steps, YAML manifests, and operational limits.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/Project-HAMi/k8s-dra-driver" target="_blank" rel="noopener noreferrer">HAMi DRA Driver (Project-HAMi/k8s-dra-driver)</a> · <a href="https://project-hami.io/docs/installation/how-to-use-hami-dra" target="_blank" rel="noopener noreferrer">HAMi DRA for Kubernetes | HAMi</a></p>

<figure class="mfig">
  <img src="/images/hami-k8s-dra-driver/fig01-hami-k8s-dra-repo.avif" alt="Official GitHub repository for Project-HAMi/k8s-dra-driver showing the HAMi DRA Driver overview and documentation" loading="lazy" />
  <figcaption>Figure 1 — The official <em>Project-HAMi/k8s-dra-driver</em> repository brings Kubernetes Dynamic Resource Allocation (DRA) with Consumable Capacity to HAMi-core GPU slicing. Source: <a href="https://github.com/Project-HAMi/k8s-dra-driver" target="_blank" rel="noopener noreferrer">github.com/Project-HAMi/k8s-dra-driver</a>.</figcaption>
</figure>

---

## 1. Plain-Language Primer & Key Terms Cheat Sheet

Before diving into YAML specs and Helm flags, it helps to separate **scheduling** (deciding *which* server and *which* GPU a Pod gets) from **runtime enforcement** (making sure the container actually stays inside its memory and compute budget once it starts).

- **Device Plugin (Legacy Model):** Kubernetes's older hardware plugin API. It only understands whole integers (`1`, `2`, `3` GPUs) and cannot natively express "give me 30% of a GPU's compute cores and 4 GiB of VRAM" without external scheduler extenders.
- **DRA (Dynamic Resource Allocation):** Kubernetes's modern, flexible API (`resource.k8s.io/v1`) for specialized hardware such as GPUs, FPGAs, and high-speed NICs. Instead of opaque integer counters, drivers publish structured device capabilities, and the Kubernetes scheduler matches Pods against those capabilities natively.
- **DRA Consumable Capacity (KEP-5075):** A DRA enhancement (available starting in Kubernetes 1.34 behind the `DRAConsumableCapacity` feature gate) that lets a single physical device advertise divisible capacities—such as `cores` and `memory`—so multiple independent claims can share one GPU.
- **CDI (Container Device Interface):** An open container-runtime standard (supported by `containerd` and `CRI-O`) that describes exactly which device nodes, shared libraries, mounts, and environment variables must be injected into a container before it starts.
- **VRAM vs. SM Compute Isolation:** GPU capacity has two main dimensions. **VRAM** is the high-bandwidth memory on the GPU card (analogous to RAM). **SM (Streaming Multiprocessor)** compute is the GPU's parallel processing engine (analogous to CPU cores). Isolating *both* prevents one noisy neighbor from either exhausting VRAM (causing Out-Of-Memory crashes) or hogging 100% of compute cycles.
- **MIG vs. vGPU (`HAMi-core`):** **NVIDIA MIG (Multi-Instance GPU)** is *hardware-level* partitioning available only on select datacenter GPUs (such as A100, H100, and B200) with fixed slice profiles. **vGPU via `HAMi-core`** is *software user-space* virtualization (`libvgpu.so`) that works across almost any NVIDIA GPU (driver >= 440) with flexible, arbitrary memory and SM core percentages.

### Key Terms Cheat Sheet

| Term | Plain-Language Meaning |
| :--- | :--- |
| **`ResourceSlice`** | The cluster-level "inventory card" published by a node's DRA driver (`hami-core-gpu.project-hami.io`), advertising each GPU's available `cores` and `memory`. |
| **`DeviceClass`** | A cluster-wide catalog category (for example, `hami-core-gpu.project-hami.io`) that uses a CEL filter expression to select matching devices. |
| **`ResourceClaim`** | A specific hardware reservation request (for example, "1 GPU slice with 50 cores and 10Gi memory") bound to a Pod. |
| **`ResourceClaimTemplate`** | A reusable blueprint that automatically mints a fresh `ResourceClaim` for every Pod created by a `Deployment` or `StatefulSet`. |
| **`HAMi-core` (`libvgpu.so`)** | HAMi's in-container CUDA/NVML interception library, preloaded via `/etc/ld.so.preload` to enforce hard VRAM limits and SM utilization caps. |
| **HAMi DRA Webhook** | An optional mutating admission webhook that translates traditional `nvidia.com/gpu` / `gpumem` / `gpucores` Pod requests into native DRA `ResourceClaim`s automatically. |

### Comparison: Legacy Device Plugin vs. NVIDIA MIG vs. HAMi-DRA

| Dimension | Legacy Device Plugin | NVIDIA MIG (Hardware) | HAMi-DRA (`k8s-dra-driver` + `HAMi-core`) |
| :--- | :--- | :--- | :--- |
| **Allocation Granularity** | Whole GPU only (`1`, `2`, ...) | Fixed hardware profiles (e.g., `1g.10gb`) | Arbitrary `cores` (e.g., `30`, `50`) & `memory` (e.g., `4Gi`) |
| **Supported NVIDIA GPUs** | All NVIDIA GPUs | Datacenter GPUs only (A100, H100, etc.) | Broad NVIDIA GPU support (Driver `>= 440`) |
| **Kubernetes Scheduling** | Opaque extended resource counter | Native or DRA (via NVIDIA DRA driver) | Native Kubernetes DRA with Consumable Capacity |
| **Isolation Mechanism** | None (exclusive GPU) or crude MPS | Hardware memory & SM fault isolation | User-space CUDA/NVML hook (`libvgpu.so`) + CDI |
| **Existing Pod YAML Compatibility** | Native | Requires MIG resource names or DRA | **Both** native DRA and DevicePlugin-compatible via Webhook |

---

## 2. Architecture: How `k8s-dra-driver`, `HAMi-core`, and the Webhook Fit Together

A common question from platform engineers is: *"Does Kubernetes DRA replace HAMi?"* The short answer is **no—DRA complements HAMi, and HAMi-DRA is the bridge between them.**

Historically, Kubernetes had no built-in way to track partial GPU memory and compute slices in `kube-scheduler`. HAMi had to maintain a custom scheduler extender alongside mutating webhooks and `HAMi-core`. With **DRA Consumable Capacity**, `kube-scheduler` itself can now understand `cores` and `memory` requests directly from `ResourceSlice` objects—meaning **less custom scheduler glue** and full alignment with upstream Kubernetes scheduling. However, DRA is strictly a control-plane and device-preparation framework; it does **not** enforce CUDA memory limits or SM time-slicing inside a running container. That runtime enforcement is still delivered by **`HAMi-core` (`libvgpu.so`)**.

<figure class="mfig">
  <img src="/images/hami-k8s-dra-driver/fig03-hami-dra-architecture-en.svg" alt="HAMi-DRA architecture diagram showing control plane ResourceSlice/DeviceClass/Webhook, kube-scheduler, hami-kubelet-plugin, and container runtime CDI injection of libvgpu.so" loading="lazy" />
  <figcaption>Figure 2 — End-to-end HAMi-DRA architecture: the HAMi DRA webhook translates legacy Pod requests if needed, kube-scheduler matches ResourceClaims against node ResourceSlices, and hami-kubelet-plugin injects HAMi-core (libvgpu.so) via CDI. Source: synthesized from <a href="https://github.com/Project-HAMi/k8s-dra-driver" target="_blank" rel="noopener noreferrer">Project-HAMi/k8s-dra-driver</a> and <a href="https://project-hami.io/docs/installation/how-to-use-hami-dra" target="_blank" rel="noopener noreferrer">project-hami.io</a>.</figcaption>
</figure>

### Core Components Under the Hood

1. **`hami-kubelet-plugin` (Node DaemonSet):** Runs on every GPU node and registers the DRA driver named `hami-core-gpu.project-hami.io`. It discovers physical NVIDIA GPUs via NVML (falling back to `preConfiguredDeviceMemory` or the node's `hami.io/default-device-memory` annotation if NVML memory reporting is unavailable) and publishes them as `ResourceSlice` objects with consumable `cores` and `memory`.
2. **CDI + `HAMi-core` (`libvgpu.so`) Injector:** When a Pod is scheduled to a node, `kubelet` invokes `hami-kubelet-plugin` (`NodePrepareResources`). The plugin generates a **CDI specification** in `--cdi-root` (`/etc/cdi` by default in the binary; `/var/run/cdi` in the Helm chart) that mounts `libvgpu.so` and `/etc/ld.so.preload` into the container, along with environment variables such as:
   - `CUDA_DEVICE_MEMORY_SHARED_CACHE` (shared memory tracking file per claim)
   - `CUDA_DEVICE_MEMORY_LIMIT_<idx>` (for example, `4096m` or `10240m`)
   - `CUDA_DEVICE_SM_LIMIT_<idx>` (compute percentage, defaulting to `60` if unspecified)
   It also patches the reserving Pod with the `hami.io/vgpu-node` label so HAMi's preparation and monitoring pipeline can track it cleanly.
3. **HAMi DRA Webhook (Mutating Admission Webhook):** Deployed with TLS certificates managed by `cert-manager`, this webhook lets teams keep traditional DevicePlugin-style Pod manifests (`nvidia.com/gpu`, `nvidia.com/gpumem`, `nvidia.com/gpucores`, plus UUID/device-type annotations). When a Pod is submitted, the webhook strips the legacy extended resources and injects the corresponding DRA `ResourceClaim`s automatically.
4. **Monitor Component (`vGPUMonitor` / `hami-dra-monitor`):** An optional Prometheus exporter that watches `ResourceSlice` and `ResourceClaim` state and exposes GPU allocation/utilization metrics at `/metrics` (port `9394` on the standalone `k8s-dra-driver` sidecar when `--set monitor.enabled=true`, or exposed via Service/NodePort in the `hami-dra` Helm chart where monitoring is enabled by default).

---

## 3. End-to-End Workflow: From `ResourceSlice` to Enforced CUDA Limits

To see how all these pieces click together at runtime, trace what happens when a developer submits a GPU workload:

<figure class="mfig">
  <img src="/images/hami-k8s-dra-driver/fig04-hami-dra-workflow-en.svg" alt="Step-by-step workflow of HAMi-DRA from ResourceSlice publication and webhook conversion through kube-scheduler allocation, CDI generation, and libvgpu.so enforcement" loading="lazy" />
  <figcaption>Figure 3 — Runtime lifecycle of a GPU request in HAMi-DRA: from node ResourceSlice registration and optional webhook translation to native kube-scheduler allocation, CDI hook injection, and HAMi-core runtime enforcement. Source: <a href="https://github.com/Project-HAMi/k8s-dra-driver" target="_blank" rel="noopener noreferrer">Project-HAMi/k8s-dra-driver</a> &amp; <a href="https://project-hami.io/docs/installation/how-to-use-hami-dra" target="_blank" rel="noopener noreferrer">project-hami.io</a>.</figcaption>
</figure>

1. **Advertise Capacity:** `hami-kubelet-plugin` inspects the node's NVIDIA GPUs and writes `ResourceSlice` objects into the Kubernetes API server under `hami-core-gpu.project-hami.io`.
2. **Submit Request (Two Paths):** Either a user creates a native `ResourceClaim` / `ResourceClaimTemplate` referencing `DeviceClass` `hami-core-gpu.project-hami.io`, **or** a user submits a legacy Pod with `nvidia.com/gpu`, `nvidia.com/gpumem`, and `nvidia.com/gpucores`, which the **HAMi DRA Webhook** converts into a `ResourceClaim` on the fly.
3. **Native Scheduling:** `kube-scheduler` evaluates the `DeviceClass` CEL selector and checks whether a node's `ResourceSlice` still has enough unallocated `cores` and `memory` (thanks to `DRAConsumableCapacity`). If two separate Pods each ask for `cores: 30, memory: 4Gi` and `cores: 60, memory: 8Gi`, both can land on the **same** physical GPU.
4. **Prepare & Inject via CDI:** Before starting the container, `kubelet` calls `hami-kubelet-plugin` to prepare the claim. The plugin writes the CDI JSON spec mounting `libvgpu.so`, `/etc/ld.so.preload`, and the `CUDA_DEVICE_*` limit variables.
5. **Enforce at Runtime:** `containerd` or `CRI-O` applies the CDI edits. Inside the container, any CUDA or NVML call (`nvidia-smi`, PyTorch, vLLM, TensorRT) passes through `libvgpu.so`, which reports only the allocated VRAM and throttles SM kernels when they exceed the assigned `cores` budget.

---

## 4. Prerequisites, Installation & Verification

Because HAMi-DRA builds on Kubernetes's newest DRA Consumable Capacity APIs, your cluster and container runtime must meet a specific baseline before installation.

<figure class="mfig">
  <img src="/images/hami-k8s-dra-driver/fig02-hami-dra-docs.avif" alt="Official HAMi DRA for Kubernetes documentation page showing prerequisites, cert-manager setup, and Helm installation commands" loading="lazy" />
  <figcaption>Figure 4 — The official <em>HAMi DRA for Kubernetes</em> documentation detailing Kubernetes v1.34+ prerequisites, cert-manager setup, Helm installation, and dual usage modes. Source: <a href="https://project-hami.io/docs/installation/how-to-use-hami-dra" target="_blank" rel="noopener noreferrer">project-hami.io</a>.</figcaption>
</figure>

### Prerequisites Checklist

| Requirement | Minimum / Exact Setting | Why It Matters |
| :--- | :--- | :--- |
| **Kubernetes Version** | `>= 1.34` with `DRAConsumableCapacity` feature gate enabled | Enables divisible `cores` and `memory` capacity on DRA `ResourceSlice`s (KEP-5075) |
| **Container Runtime** | `containerd` or `CRI-O` with **CDI enabled**, default runtime set to `nvidia` | Allows `hami-kubelet-plugin` to inject `libvgpu.so` and GPU devices via CDI |
| **NVIDIA Runtime Config** | `accept-nvidia-visible-devices-as-volume-mounts = true` in `/etc/nvidia-container-runtime/config.toml` | Required by NVIDIA Container Runtime (`nvidia-docker > 2.0`) for volume-mount device selection |
| **NVIDIA GPU Driver** | Version `>= 440` | Baseline driver compatibility for `HAMi-core` |
| **Host OS (for `k8s-dra-driver`)** | `glibc >= 2.17` & `< 2.30`, Linux kernel `>= 3.10` | Binary compatibility for `HAMi-core` / `hami-kubelet-plugin` |
| **TLS Manager (Webhook mode)** | `cert-manager` installed in cluster | Issues TLS certificates required by the HAMi DRA mutating webhook |

### Installation Path A: Full HAMi-DRA Stack (Driver + Webhook + Monitor)

Recommended for most teams who want **both** native DRA and DevicePlugin-compatible Pod support (`nvidia.com/gpu` automatic conversion):

```bash
# 1. Install cert-manager (required for the HAMi DRA webhook TLS certificates)
helm repo add jetstack https://charts.jetstack.io
helm repo update
helm install cert-manager jetstack/cert-manager \
  --namespace cert-manager \
  --create-namespace \
  --set crds.enabled=true

# 2. Add and update the HAMi-DRA Helm repository
helm repo add hami-dra https://project-hami.github.io/HAMi-DRA
helm repo update

# 3. Install HAMi-DRA (use --set drivers.nvidia.containerDriver=false if GPU drivers are pre-installed on the host)
helm install hami-dra hami-dra/hami-dra \
  --namespace hami-system \
  --create-namespace
```

### Installation Path B: Standalone `k8s-dra-driver` OCI Chart

If you only want the pure `hami-kubelet-plugin` DRA driver without the mutating webhook (for example, in a strict native-DRA cluster or custom `kind` testbed), install the OCI chart directly from `Project-HAMi/k8s-dra-driver`:

```bash
helm install hami-dra-driver oci://registry-1.docker.io/projecthami/hami-dra-driver \
  --version <version> \
  --namespace hami-dra-driver \
  --create-namespace
```

Useful `chart/values.yaml` knobs in `k8s-dra-driver` include `nvidiaDriverRoot` (`/` for host-installed drivers vs. `/run/nvidia/driver` for NVIDIA GPU Driver Containers), `driver.cdiRoot` (`/var/run/cdi`), `driver.preConfiguredDeviceMemory` (global fallback if NVML memory queries are unsupported), `featureGates` (such as `HAMiCoreSupport` and `DynamicMIG`), and `monitor.enabled` (`true` to enable the port `9394` Prometheus `vGPUMonitor` sidecar).

### Verify the Installation

```bash
# 1. Confirm kubelet plugin, webhook, and monitor pods are Running
kubectl get pods -n hami-system

# 2. Confirm node GPUs are published as DRA ResourceSlices
kubectl get resourceslices
```

In `kubectl get resourceslices`, you should see entries whose `DRIVER` column reads `hami-core-gpu.project-hami.io` for each GPU node.

---

## 5. Usage Modes, YAML Manifests & `ResourceClaim` Limitations

HAMi-DRA supports **two usage modes** side by side, so teams can migrate workloads at their own pace.

### Mode 1: Native DRA Mode (`DeviceClass`, `ResourceClaim`, and `Pod`)

First, ensure the `DeviceClass` (`hami-core-gpu.project-hami.io`) is present (installed by the chart or `demo/yaml/setup.yaml`). It uses a CEL selector to match HAMi-core GPU devices:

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

Next, create a `ResourceClaim` requesting an exact `cores` percentage and `memory` slice, and bind it to a `Pod`:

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

For `Deployment`s or `StatefulSet`s, use a `ResourceClaimTemplate` instead of a static `ResourceClaim` so Kubernetes automatically creates one unique claim per Pod replica.

### Mode 2: DevicePlugin-Compatible Mode (Zero YAML Rewrites)

If your CI/CD pipelines already generate traditional HAMi/DevicePlugin Pod specs, the **HAMi DRA Webhook** automatically converts them into DRA `ResourceClaim`s behind the scenes:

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

### Critical `ResourceClaim` Limitations (Read Before Production)

Per the official `Project-HAMi/k8s-dra-driver` documentation, keep these rules in mind when designing multi-container Pods:

- **No cross-Pod or cross-container claim sharing:** Sharing a single `hami-gpu` `ResourceClaim` across multiple Pods or multiple containers inside the same Pod (including `initContainers`) is **unsupported**.
- **One claim per container:** Each container may reference at most **one** HAMi-Core claim (if a container needs two GPU slices, put two device requests inside *one* `ResourceClaim`, as shown in `double-gpu-0` in `demo/yaml/setup.yaml`).
- **Templates obey the same rule:** These restrictions also apply to claims generated from a `ResourceClaimTemplate`.
- **Separate claims still share physical GPUs:** As long as each container has its own distinct `ResourceClaim`, multiple claims can still be scheduled onto the **same physical GPU** and share its capacity safely.

---

## 6. Monitoring & Next Steps

When using the `hami-dra` Helm chart, monitoring is enabled by default (and can be exposed via a NodePort such as `31995` or scraped directly by Prometheus). When running the standalone `k8s-dra-driver` chart, pass `--set monitor.enabled=true` to enable the `vGPUMonitor` sidecar on port `9394` at `/metrics` (requires NVIDIA Container Runtime library injection).

For teams already running Kubernetes 1.34+ with `DRAConsumableCapacity` enabled, **HAMi-DRA** offers the cleanest path forward: you gain upstream Kubernetes DRA scheduling and `ResourceSlice` visibility without giving up `HAMi-core`'s flexible fractional VRAM/SM isolation or breaking existing `nvidia.com/gpu` workloads.

<p class="mfig-source-note"><span class="mfig-source-label">CANONICAL PRIMARY SOURCES</span> <a href="https://github.com/Project-HAMi/k8s-dra-driver" target="_blank" rel="noopener noreferrer">Project-HAMi/k8s-dra-driver (GitHub)</a> · <a href="https://project-hami.io/docs/installation/how-to-use-hami-dra" target="_blank" rel="noopener noreferrer">HAMi DRA for Kubernetes | HAMi</a> · <a href="https://github.com/Project-HAMi/HAMi-core" target="_blank" rel="noopener noreferrer">Project-HAMi/HAMi-core</a> · <a href="https://github.com/kubernetes/enhancements/tree/master/keps/sig-scheduling/5075-dra-consumable-capacity" target="_blank" rel="noopener noreferrer">KEP-5075: DRA Consumable Capacity</a></p>
