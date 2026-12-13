---
title: "HAMi-DRA（Project-HAMi/k8s-dra-driver）深度解析：在 Kubernetes 原生 DRA 架構上實現精細 GPU 切分與共享"
description: "兼顧白話導讀與工程細節的 HAMi-DRA（Project-HAMi/k8s-dra-driver）完整解析：Kubernetes 動態資源分配（DRA）與 Consumable Capacity 如何結合 HAMi-core（libvgpu.so）、CDI 注入與 HAMi DRA Webhook，實現細粒度顯存（VRAM）與 SM 算力隔離。"
pubDate: 2026-12-13T03:40:35+01:00
category: "Kubernetes"
tags: ["Kubernetes", "HAMi", "DRA", "GPU", "vGPU", "CUDA", "CDI", "Cloud Native"]
keywords: ["HAMi-DRA", "Project-HAMi k8s-dra-driver", "Kubernetes 動態資源分配 DRA", "DRA Consumable Capacity KEP-5075", "HAMi-core libvgpu.so", "hami-core-gpu.project-hami.io", "ResourceSlice", "ResourceClaim", "DeviceClass", "ResourceClaimTemplate", "Container Device Interface CDI", "HAMi DRA webhook", "Kubernetes GPU 切分共享", "vGPU 顯存與算力隔離", "NVIDIA MIG 與 vGPU 比較", "Kubernetes 1.34 DRA GPU", "vGPUMonitor Prometheus"]
featured: false
author: "Alex.Hsiao"
readTime: "13 分鐘閱讀"
cardImage: ./cover.webp
cardImageAlt: "HAMi-DRA（Project-HAMi/k8s-dra-driver）Kubernetes 原生動態資源分配深度解析專題封面"
---

# HAMi-DRA（Project-HAMi/k8s-dra-driver）深度解析：在 Kubernetes 原生 DRA 架構上實現精細 GPU 切分與共享

過去在 Kubernetes 中調度 NVIDIA GPU，往往像「為了喝一杯濃縮咖啡而包下整間餐廳」。在傳統的 **Device Plugin（裝置外掛）** 模式下，只要容器請求 `nvidia.com/gpu: 1`，就會獨佔一整張實體顯示卡——就算推論服務實際上只需要 20% 算力與 4 GiB 顯存（VRAM）也是如此。為了解決算力浪費，開源專案 **HAMi**（Heterogeneous AI Computing Virtualization Middleware）率先透過自訂排程擴充器（Scheduler Extender）與 Webhook 實現了細粒度 vGPU 切分。而現在，透過 **HAMi-DRA（`Project-HAMi/k8s-dra-driver`）**，HAMi 正式將容器內 GPU 資源控制器（**HAMi-core**）整合進 Kubernetes 原生的新一代 **DRA（Dynamic Resource Allocation，動態資源分配）** 框架。

如果你平時不是專職的 Kubernetes GPU 維運工程師，看到 **DRA**、**Consumable Capacity**、**CDI**、**`ResourceSlice`** 與 **`HAMi-core`** 可能會覺得有些抽象。白話來說：**DRA** 是 Kubernetes 新一代的硬體預約制度；**Consumable Capacity（可消費容量，源自 KEP-5075）** 讓多組工作負載能安全地從同一張 GPU 切出各自需要的額度；而 **`HAMi-core`** 則是進駐在每個容器內部的守門員，確保任何程式都不會超用自己分配到的顯存或算力。下文會先用白話釐清核心概念，再深入拆解完整架構、安裝步驟、YAML 範例與使用限制。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/Project-HAMi/k8s-dra-driver" target="_blank" rel="noopener noreferrer">HAMi DRA Driver (Project-HAMi/k8s-dra-driver)</a> · <a href="https://project-hami.io/docs/installation/how-to-use-hami-dra" target="_blank" rel="noopener noreferrer">HAMi DRA for Kubernetes | HAMi</a></p>

<figure class="mfig">
  <img src="/images/hami-k8s-dra-driver/fig01-hami-k8s-dra-repo.avif" alt="Project-HAMi/k8s-dra-driver 官方 GitHub 儲存庫首頁與 HAMi DRA Driver 說明" loading="lazy" />
  <figcaption>圖 1 — 官方 <em>Project-HAMi/k8s-dra-driver</em> 儲存庫將支援 Consumable Capacity 的 Kubernetes 動態資源分配（DRA）帶入 HAMi-core GPU 切分架構。來源：<a href="https://github.com/Project-HAMi/k8s-dra-driver" target="_blank" rel="noopener noreferrer">github.com/Project-HAMi/k8s-dra-driver</a>。</figcaption>
</figure>

---

## 1. 核心觀念白話導讀與術語速查表

在閱讀 YAML 設定與 Helm 參數之前，最關鍵的一步是把 **「排程分配」**（決定 Pod 要去哪台節點、拿哪張 GPU）與 **「執行期隔離」**（確保容器啟動後真的不會超出顯存與算力配額）分開來看：

- **Device Plugin（傳統裝置外掛）：** Kubernetes 較早期的硬體外掛介面。它只能理解整數（`1`、`2`、`3` 張 GPU），若不靠外部排程擴充器，就無法原生表達「我只要 30% 算力與 4 GiB 顯存」。
- **DRA（Dynamic Resource Allocation，動態資源分配）：** Kubernetes 針對 GPU、FPGA 與高速網卡等特殊硬體打造的現代化 API（`resource.k8s.io/v1`）。驅動程式會把裝置能力結構化地發布出來，讓內建的 `kube-scheduler` 直接根據容量與屬性進行配對。
- **DRA Consumable Capacity（KEP-5075）：** 從 Kubernetes 1.34 起提供（需啟用 `DRAConsumableCapacity` Feature Gate）的 DRA 擴充能力，允許單一實體裝置對外宣告可分割的容量（如 `cores` 與 `memory`），讓多個彼此獨立的請求共享同一張 GPU。
- **CDI（Container Device Interface，容器裝置介面）：** 由 `containerd` 與 `CRI-O` 等容器執行時期支援的開放標準，用來精確描述容器啟動前必須掛載哪些裝置節點、共享函式庫與環境變數。
- **VRAM（顯存）vs. SM（串流多處理器）算力隔離：** GPU 資源包含兩個維度：**VRAM** 是顯示卡上的高速記憶體（類似系統 RAM）；**SM** 則是平行運算核心（類似 CPU 核心）。同時隔離這兩者，才能防止「惡鄰居效應」——避免單一容器把顯存吃光（導致 OOM 崩潰）或佔滿 100% 運算週期。
- **NVIDIA MIG vs. vGPU（`HAMi-core`）：** **MIG（Multi-Instance GPU）** 是*硬體層級*的切割技術，僅支援 A100、H100、B200 等特定資料中心級 GPU，且切分比例固定；而透過 **`HAMi-core`** 實現的 **vGPU** 則是*使用者空間（User-space）軟體虛擬化*（`libvgpu.so`），支援幾乎所有 NVIDIA GPU（驅動程式 >= 440），且顯存與 SM 算力百分比都能彈性指定。

### 核心術語速查表

| 術語 | 白話說明 |
| :--- | :--- |
| **`ResourceSlice`** | 節點上 DRA 驅動程式（`hami-core-gpu.project-hami.io`）發布的叢集「資源清單卡」，標明每張 GPU 可用的 `cores` 與 `memory`。 |
| **`DeviceClass`** | 叢集層級的裝置分類目錄（例如 `hami-core-gpu.project-hami.io`），透過 CEL 表達式篩選符合條件的裝置。 |
| **`ResourceClaim`** | 一份具體的硬體預約單（例如「申請 1 份 GPU 切分，包含 50 cores 與 10Gi 顯存」），可綁定給特定 Pod 使用。 |
| **`ResourceClaimTemplate`** | 可重複使用的預約範本，能為 `Deployment` 或 `StatefulSet` 建立的每個 Pod 自動產生專屬的 `ResourceClaim`。 |
| **`HAMi-core`（`libvgpu.so`）** | HAMi 的容器內 CUDA/NVML 攔截函式庫，透過 `/etc/ld.so.preload` 預先載入，強制執行顯存上限與 SM 算力節流。 |
| **HAMi DRA Webhook** | 選配的變異型准入 Webhook（Mutating Webhook），可自動將傳統 `nvidia.com/gpu` / `gpumem` / `gpucores` 請求轉換為原生 DRA `ResourceClaim`。 |

### 方案比較：傳統 Device Plugin vs. NVIDIA MIG vs. HAMi-DRA

| 比較維度 | 傳統 Device Plugin | NVIDIA MIG（硬體切分） | HAMi-DRA（`k8s-dra-driver` + `HAMi-core`） |
| :--- | :--- | :--- | :--- |
| **分配粒度** | 僅限整張 GPU（`1`、`2`...） | 固定硬體規格（如 `1g.10gb`） | 彈性指定 `cores`（如 `30`、`50`）與 `memory`（如 `4Gi`） |
| **支援 GPU 型號** | 所有 NVIDIA GPU | 僅限特定資料中心卡（A100、H100 等） | 廣泛支援各類 NVIDIA GPU（驅動 `>= 440`） |
| **Kubernetes 排程方式** | 不透明的整數擴充資源計數器 | 原生或透過 NVIDIA DRA 驅動 | 原生 Kubernetes DRA + Consumable Capacity |
| **隔離機制** | 無（獨佔）或簡易 MPS | 硬體層級記憶體與 SM 故障隔離 | 使用者空間 CUDA/NVML 攔截（`libvgpu.so`）+ CDI |
| **既有 Pod YAML 相容性** | 原生相容 | 需改寫為 MIG 資源名稱或 DRA | **同時支援**原生 DRA 與透過 Webhook 相容舊版寫法 |

---

## 2. 架構解析：`k8s-dra-driver`、`HAMi-core` 與 Webhook 如何協作

許多架構師常問：*「Kubernetes DRA 會取代 HAMi 嗎？」* 答案是**不會——DRA 與 HAMi 是互補關係，而 HAMi-DRA 正是串聯兩者的橋樑。**

過去 Kubernetes 內建的 `kube-scheduler` 無法理解部分顯存與算力配額，因此 HAMi 必須自行維護一套排程擴充器（Scheduler Extender）。導入 **DRA Consumable Capacity** 後，`kube-scheduler` 本身就能直接讀取 `ResourceSlice` 中的 `cores` 與 `memory` 並完成排程，大幅減少了客製化排程膠水程式碼。不過，DRA 本身只負責控制平面排程與裝置準備，**並不負責**在容器啟動後限制 CUDA 顯存與算力——這部分依然由 **`HAMi-core`（`libvgpu.so`）** 在執行期把關。

<figure class="mfig">
  <img src="/images/hami-k8s-dra-driver/fig03-hami-dra-architecture-zh-hant.svg" alt="HAMi-DRA 架構圖：呈現控制平面 ResourceSlice、DeviceClass、HAMi DRA Webhook、kube-scheduler，以及節點端 hami-kubelet-plugin 透過 CDI 注入 libvgpu.so 的完整關係" loading="lazy" />
  <figcaption>圖 2 — HAMi-DRA 端到端架構：HAMi DRA Webhook 可選配轉換舊版 Pod 請求，kube-scheduler 依據節點 ResourceSlice 進行原生配對，最後由 hami-kubelet-plugin 透過 CDI 將 HAMi-core（libvgpu.so）注入容器。來源：整理自 <a href="https://github.com/Project-HAMi/k8s-dra-driver" target="_blank" rel="noopener noreferrer">Project-HAMi/k8s-dra-driver</a> 與 <a href="https://project-hami.io/docs/installation/how-to-use-hami-dra" target="_blank" rel="noopener noreferrer">project-hami.io</a>。</figcaption>
</figure>

### 核心元件拆解

1. **`hami-kubelet-plugin`（節點 DaemonSet）：** 部署於每台 GPU 節點，註冊名為 `hami-core-gpu.project-hami.io` 的 DRA 驅動程式。它透過 NVML 偵測實體 GPU（若環境不支援 NVML 顯存查詢，則依序回退至節點註解 `hami.io/default-device-memory` 或全域參數 `preConfiguredDeviceMemory`），並將每張卡以可消費的 `cores` 與 `memory` 發布成 `ResourceSlice`。
2. **CDI + `HAMi-core`（`libvgpu.so`）注入器：** 當 Pod 被排程到節點時，`kubelet` 會呼叫 `hami-kubelet-plugin`（`NodePrepareResources`）。外掛程式會在 `--cdi-root`（執行檔預設 `/etc/cdi`，Helm Chart 預設 `/var/run/cdi`）產生 **CDI 規格檔**，把 `libvgpu.so` 與 `/etc/ld.so.preload` 掛載進容器，同時注入關鍵環境變數：
   - `CUDA_DEVICE_MEMORY_SHARED_CACHE`（該 Claim 專屬的共享顯存追蹤快取檔）
   - `CUDA_DEVICE_MEMORY_LIMIT_<idx>`（例如 `4096m` 或 `10240m`）
   - `CUDA_DEVICE_SM_LIMIT_<idx>`（SM 算力上限百分比，未指定時預設為 `60`）
   此外，外掛程式也會為預約 GPU 的 Pod 加上 `hami.io/vgpu-node` 標籤，方便後續資源準備與監控追蹤。
3. **HAMi DRA Webhook（變異型准入 Webhook）：** 透過 `cert-manager` 管理 TLS 憑證。它讓開發團隊能繼續使用傳統 DevicePlugin 風格的 Pod YAML（`nvidia.com/gpu`、`nvidia.com/gpumem`、`nvidia.com/gpucores` 與裝置/UUID 註解），Webhook 會在 Pod 建立瞬間自動移除舊版資源欄位並補上對應的 DRA `ResourceClaim`。
4. **監控元件（`vGPUMonitor` / `hami-dra-monitor`）：** 選配的 Prometheus 指標匯出器，負責監看 `ResourceSlice` 與 `ResourceClaim` 狀態並於 `/metrics` 提供指標（獨立版 `k8s-dra-driver` 透過 `--set monitor.enabled=true` 啟用並監聽 `9394` 埠；`hami-dra` Helm Chart 則預設啟用，可透過 Service/NodePort 曝露）。

---

## 3. 端到端運作流程：從 `ResourceSlice` 發布到 CUDA 限制生效

將控制平面與執行期串聯起來，一個 GPU 請求在 HAMi-DRA 中的完整生命週期如下：

<figure class="mfig">
  <img src="/images/hami-k8s-dra-driver/fig04-hami-dra-workflow-zh-hant.svg" alt="HAMi-DRA 運作流程圖：從 ResourceSlice 發布、Webhook 轉換、kube-scheduler 原生排程、CDI 產生到 libvgpu.so 執行期攔截的五個階段" loading="lazy" />
  <figcaption>圖 3 — HAMi-DRA 請求生命週期：從節點 ResourceSlice 註冊與選配的 Webhook 轉換，到 kube-scheduler 原生配對、CDI 注入與 HAMi-core 執行期強制隔離。來源：<a href="https://github.com/Project-HAMi/k8s-dra-driver" target="_blank" rel="noopener noreferrer">Project-HAMi/k8s-dra-driver</a> 與 <a href="https://project-hami.io/docs/installation/how-to-use-hami-dra" target="_blank" rel="noopener noreferrer">project-hami.io</a>。</figcaption>
</figure>

1. **發布容量：** `hami-kubelet-plugin` 盤點節點上的 NVIDIA GPU，並以 `hami-core-gpu.project-hami.io` 驅動名稱向 Kubernetes API Server 發布 `ResourceSlice`。
2. **提交請求（雙路徑）：** 使用者可直接建立指定 `DeviceClass` `hami-core-gpu.project-hami.io` 的原生 `ResourceClaim` / `ResourceClaimTemplate`；或者沿用舊版 `nvidia.com/gpu`、`nvidia.com/gpumem` 與 `nvidia.com/gpucores` 寫法，交由 **HAMi DRA Webhook** 即時轉譯成 `ResourceClaim`。
3. **原生排程：** `kube-scheduler` 執行 `DeviceClass` 中的 CEL 篩選條件，並依 `DRAConsumableCapacity` 扣減節點 `ResourceSlice` 上剩餘的 `cores` 與 `memory`。只要容量足夠，兩個分別要求 `cores: 30, memory: 4Gi` 與 `cores: 60, memory: 8Gi` 的 Pod 就能安全地共享同一張實體 GPU。
4. **CDI 準備與注入：** 容器啟動前，`kubelet` 呼叫 `hami-kubelet-plugin` 準備資源，產出包含 `libvgpu.so`、`/etc/ld.so.preload` 與 `CUDA_DEVICE_*` 環境變數的 CDI 描述檔。
5. **執行期強制隔離：** `containerd` 或 `CRI-O` 套用 CDI 設定後啟動容器。容器內所有 CUDA 與 NVML 呼叫（如 `nvidia-smi`、PyTorch、vLLM、TensorRT）都會經過 `libvgpu.so` 攔截，只回報並允許使用配額內的 VRAM，同時依設定的 `cores` 比例節流 SM 運算。

---

## 4. 前置需求、安裝步驟與驗證方式

由於 HAMi-DRA 仰賴 Kubernetes 較新的 DRA Consumable Capacity 機制，部署前請先確認叢集與節點環境符合以下條件：

<figure class="mfig">
  <img src="/images/hami-k8s-dra-driver/fig02-hami-dra-docs.avif" alt="HAMi DRA for Kubernetes 官方文件頁面，展示前置需求、cert-manager 安裝與 Helm 部署指令" loading="lazy" />
  <figcaption>圖 4 — 官方 <em>HAMi DRA for Kubernetes</em> 文件詳列了 Kubernetes v1.34+ 前置條件、cert-manager 設定、Helm 安裝指令與雙模式用法。來源：<a href="https://project-hami.io/docs/installation/how-to-use-hami-dra" target="_blank" rel="noopener noreferrer">project-hami.io</a>。</figcaption>
</figure>

### 環境前置條件總覽

| 項目 | 最低版本 / 必要設定 | 原因說明 |
| :--- | :--- | :--- |
| **Kubernetes 版本** | `>= 1.34` 且啟用 `DRAConsumableCapacity` Feature Gate | 啟用 DRA `ResourceSlice` 的可分割 `cores` 與 `memory` 容量（KEP-5075） |
| **容器執行時期** | `containerd` 或 `CRI-O` 啟用 **CDI**，且預設執行時期設為 `nvidia` | 讓 `hami-kubelet-plugin` 能透過 CDI 掛載 `libvgpu.so` 與 GPU 裝置 |
| **NVIDIA Runtime 設定** | `/etc/nvidia-container-runtime/config.toml` 設定 `accept-nvidia-visible-devices-as-volume-mounts = true` | NVIDIA Container Runtime（`nvidia-docker > 2.0`）透過磁碟區掛載選擇裝置的必要選項 |
| **NVIDIA GPU 驅動程式** | 版本 `>= 440` | `HAMi-core` 的最低驅動相容版本 |
| **主機作業系統（`k8s-dra-driver`）** | `glibc >= 2.17` 且 `< 2.30`，Linux 核心 `>= 3.10` | `HAMi-core` 與 `hami-kubelet-plugin` 的執行期二進位相容需求 |
| **TLS 憑證管理（Webhook 模式）** | 叢集已安裝 `cert-manager` | 為 HAMi DRA Mutating Webhook 自動簽發 TLS 憑證 |

### 安裝方式 A：完整 HAMi-DRA 套件（含驅動、Webhook 與監控）

適合多數希望**同時擁有**原生 DRA 能力與 DevicePlugin 相容自動轉換的生產環境：

```bash
# 1. 安裝 cert-manager（HAMi DRA Webhook 需要 TLS 憑證）
helm repo add jetstack https://charts.jetstack.io
helm repo update
helm install cert-manager jetstack/cert-manager \
  --namespace cert-manager \
  --create-namespace \
  --set crds.enabled=true

# 2. 新增並更新 HAMi-DRA Helm 儲存庫
helm repo add hami-dra https://project-hami.github.io/HAMi-DRA
helm repo update

# 3. 安裝 HAMi-DRA（若主機已預先安裝 GPU 驅動而非使用 GPU Operator 容器驅動，請加上 --set drivers.nvidia.containerDriver=false）
helm install hami-dra hami-dra/hami-dra \
  --namespace hami-system \
  --create-namespace
```

### 安裝方式 B：獨立安裝 `k8s-dra-driver` OCI Chart

若只需要純粹的 `hami-kubelet-plugin` DRA 驅動程式（例如在全原生 DRA 叢集或 `kind` 實驗環境中），可直接從 `Project-HAMi/k8s-dra-driver` 安裝 OCI Chart：

```bash
helm install hami-dra-driver oci://registry-1.docker.io/projecthami/hami-dra-driver \
  --version <version> \
  --namespace hami-dra-driver \
  --create-namespace
```

在 `k8s-dra-driver` 的 `chart/values.yaml` 中，常用參數包括 `nvidiaDriverRoot`（主機安裝驅動填 `/`，NVIDIA GPU Driver Container 填 `/run/nvidia/driver`）、`driver.cdiRoot`（`/var/run/cdi`）、`driver.preConfiguredDeviceMemory`（NVML 無法回報顯存時的備援值）、`featureGates`（如 `HAMiCoreSupport`、`DynamicMIG`）以及 `monitor.enabled`（設為 `true` 可啟用 `9394` 埠的 Prometheus `vGPUMonitor`）。

### 驗證部署狀態

```bash
# 1. 確認 kubelet plugin、webhook 與 monitor Pod 皆為 Running
kubectl get pods -n hami-system

# 2. 確認節點 GPU 已發布為 DRA ResourceSlice
kubectl get resourceslices
```

在 `kubectl get resourceslices` 輸出中，應該能看到 `DRIVER` 欄位為 `hami-core-gpu.project-hami.io` 的節點資源紀錄。

---

## 5. 兩種使用模式、YAML 範例與 `ResourceClaim` 限制

HAMi-DRA 允許在同一個叢集內並存使用以下兩種寫法，讓團隊能平滑漸進地遷移：

### 模式一：DRA 原生模式（`DeviceClass`、`ResourceClaim` 與 `Pod`）

首先確認叢集中已建立 `hami-core-gpu.project-hami.io` `DeviceClass`（透過 CEL 篩選 HAMi-core GPU 裝置）：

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

接著建立指定 `cores` 百分比與 `memory` 大小的 `ResourceClaim`，並將其掛載至 `Pod`：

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

若使用 `Deployment` 或 `StatefulSet`，請改用 `ResourceClaimTemplate`，讓 Kubernetes 自動為每個 Pod 副本建立獨立的 `ResourceClaim`。

### 模式二：DevicePlugin 相容模式（免改現有 Pod YAML）

如果現有的 CI/CD 流程已經採用傳統 HAMi 資源寫法，**HAMi DRA Webhook** 會在背景自動將其轉譯為 DRA `ResourceClaim`：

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

### 上線前必讀的 `ResourceClaim` 限制

根據 `Project-HAMi/k8s-dra-driver` 官方文件，設計多容器 Pod 時請務必遵守以下規範：

- **禁止跨 Pod 或跨容器共享同一份 Claim：** 不支援將單一 `hami-gpu` `ResourceClaim` 同時指派給多個 Pod，或同一個 Pod 內的多個容器（包含 `initContainers`）。
- **每個容器最多使用一份 Claim：** 單一容器至多只能引用一份 HAMi-Core Claim（若需要多張切分 GPU，請在*同一份* `ResourceClaim` 中宣告多筆 `requests`，如同 `demo/yaml/setup.yaml` 中的 `double-gpu-0` 範例）。
- **範本產生的 Claim 適用相同限制：** 透過 `ResourceClaimTemplate` 自動生成的 Claim 也必須遵守上述單容器原則。
- **獨立 Claim 仍可共享同一張實體 GPU：** 只要每個容器各自擁有獨立的 `ResourceClaim`，它們依然可以被排程到同一張實體 GPU 上共享容量。

---

## 6. 監控整合與總結

在 `hami-dra` Helm Chart 中，監控服務預設即為啟用狀態（可透過 NodePort 如 `31995` 或 Prometheus 抓取設定存取 `/metrics`）；若採用獨立版 `k8s-dra-driver` Chart，則可加上 `--set monitor.enabled=true` 開啟監聽 `9394` 埠的 `vGPUMonitor` Sidecar（需搭配 NVIDIA Container Runtime 函式庫注入）。

對已經升級至 Kubernetes 1.34+ 並啟用 `DRAConsumableCapacity` 的團隊而言，**HAMi-DRA** 提供了一條極具吸引力的演進路線：既能擁抱上游原生的 DRA 排程與 `ResourceSlice` 可觀測性，又能完整保留 `HAMi-core` 的彈性顯存／算力隔離能力，同時透過 Webhook 無痛銜接既有的 `nvidia.com/gpu` 工作負載。

<p class="mfig-source-note"><span class="mfig-source-label">CANONICAL PRIMARY SOURCES</span> <a href="https://github.com/Project-HAMi/k8s-dra-driver" target="_blank" rel="noopener noreferrer">Project-HAMi/k8s-dra-driver (GitHub)</a> · <a href="https://project-hami.io/docs/installation/how-to-use-hami-dra" target="_blank" rel="noopener noreferrer">HAMi DRA for Kubernetes | HAMi</a> · <a href="https://github.com/Project-HAMi/HAMi-core" target="_blank" rel="noopener noreferrer">Project-HAMi/HAMi-core</a> · <a href="https://github.com/kubernetes/enhancements/tree/master/keps/sig-scheduling/5075-dra-consumable-capacity" target="_blank" rel="noopener noreferrer">KEP-5075: DRA Consumable Capacity</a></p>
