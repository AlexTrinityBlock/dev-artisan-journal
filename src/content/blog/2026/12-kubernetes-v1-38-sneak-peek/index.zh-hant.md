---
title: "Kubernetes v1.38 搶先看與認證影響解析：CRI cgroupDriver 破壞性變更、棄用項目與 CKA/CKAD/CKS 備戰指南"
description: "完整解析 Kubernetes v1.38（預計 2026 年 12 月 16 日發布）核心變動：KEP-4033 CRI RuntimeConfig 探索 cgroup 驅動、LimitedSwap Pod 層級記憶體行為、kubectl/kuberc 移除項目、DRA 與 Pod 層級資源轉正，以及 CKA/CKAD/CKS 考場時程。"
pubDate: 2026-12-13
category: "Kubernetes"
tags: ["Kubernetes", "Kubernetes v1.38", "CKA", "CKAD", "CKS", "kubeadm", "kubelet", "kubectl", "kuberc", "DRA"]
keywords: ["Kubernetes v1.38 搶先看", "Kubernetes 1.38 破壞性變更", "KEP-4033 cgroupDriver CRI RuntimeConfig", "LegacyCgroupDriverFallback", "kuberc v1 credentialPluginAllowlist", "KUBECTL_REMOTE_COMMAND_WEBSOCKETS 移除", "KEP-2837 Pod 層級資源 LimitedSwap", "KEP-4815 DRA 可分割裝置", "KEP-4563 EvictionRequest API", "KEP-5573 cgroup v1 移除", "KEP-5793 ExcludeAdmissionWebhookVirtualResources", "Kubernetes 1.38 CKA CKAD CKS 考試", "Kubernetes v1.38 發布日期 2026 年 12 月 16 日"]
featured: false
author: "Alex.Hsiao"
readTime: "10 分鐘閱讀"
cardImage: ./cover.webp
cardImageAlt: "Kubernetes v1.38 搶先看與 CKA/CKAD/CKS 認證影響專題封面"
---

# Kubernetes v1.38 搶先看與認證影響解析：CRI cgroupDriver 破壞性變更、棄用項目與 CKA/CKAD/CKS 備戰指南

2026 年 11 月 23 日——距離預定發布日 **2026 年 12 月 16 日** 還有三週——Kubernetes 發布團隊正式發表 **Kubernetes v1.38 Sneak Peek**，說明 v1.38 預計納入的破壞性變更（Breaking Changes）、棄用與移除項目、持續推進的平台汰換，以及即將轉正（Stable）的重點功能。隔日，CertDirectory 也發表專文，將這些上游異動轉譯為 **CKA、CKAD 與 CKS** 考生的實務備戰建議。由於 v1.38 改變了 `kubelet` 與 `kubeadm` 取得容器執行時期（Container Runtime）cgroup 驅動的方式，並將 `kuberc`、Pod 層級資源與 DRA 可分割裝置推進至 Stable，無論是叢集維運人員還是認證考生，都需要提前掌握這波更新。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://kubernetes.io/blog/2026/11/23/kubernetes-v1-38-sneak-peek/" target="_blank" rel="noopener noreferrer">Kubernetes v1.38 Sneak Peek</a> · <a href="https://certdirectory.io/blog/kubernetes-1-38-what-changes-for-cka-ckad-and-cks" target="_blank" rel="noopener noreferrer">Kubernetes 1.38: what changes for CKA, CKAD and CKS</a> · <a href="https://github.com/kubernetes/sig-release/blob/master/releases/release-1.38/README.md" target="_blank" rel="noopener noreferrer">Kubernetes 1.38 Release Schedule (SIG Release)</a></p>

<figure class="mfig">
  <img src="/images/kubernetes-v1-38-sneak-peek/fig01-k8s-v1-38-sneak-peek.avif" alt="2026 年 11 月 23 日於 kubernetes.io 發布的官方 Kubernetes v1.38 Sneak Peek 公告" loading="lazy" />
  <figcaption>圖 1 — 2026 年 11 月 23 日發布的官方 <em>Kubernetes v1.38 Sneak Peek</em>，在 12 月 16 日目標發布日前預先揭露破壞性變更、棄用項目與預計轉正的功能。來源：<a href="https://kubernetes.io/blog/2026/11/23/kubernetes-v1-38-sneak-peek/" target="_blank" rel="noopener noreferrer">kubernetes.io</a>。</figcaption>
</figure>

---

## 1. 發布時程與更新全覽

Kubernetes v1.38 已於 **2026 年 11 月 17 日** 進入 Code Freeze，隨後於 **11 月 23 日** 公開 Sneak Peek，並計畫於 **2026 年 12 月 16 日（星期三）** 正式釋出 GA（實際日期仍可能依發布團隊狀態微調）。相較於大規模刪除 API 的版本，v1.38 的重心在於收緊節點啟動時的相依規範、清理舊版 `kubectl` 過渡參數，以及讓高價值的資源管理與排程功能正式定案。

| 里程碑 / 軌道 | 日期 / 狀態 | 核心影響 |
| :--- | :--- | :--- |
| **Code Freeze** | 2026 年 11 月 17 日 | v1.38 功能程式碼鎖定，進入穩定化階段 |
| **官方 Sneak Peek** | 2026 年 11 月 23 日 | 公布破壞性變更、棄用項目與預計轉正功能清單 |
| **預計 GA 發布日** | 2026 年 12 月 16 日 | 依 SIG Release 時程規劃之目標發布日 |
| **認證考場版本對齊** | GA 後約 4–8 週 | CKA/CKAD/CKS 預計於 2027 年 1 月中旬至 2 月中旬從 v1.37 切換至 v1.38 |

---

## 2. Kubernetes v1.38 破壞性變更（Breaking Changes）

### 2.1 容器執行時期必須主動回報 `cgroup` 驅動（`KEP-4033`）

v1.38 對維運影響最大的一項改動，在於 `kubelet` 取得 cgroup 驅動的方式。在 v1.37 及更早版本中，管理員可在 `KubeletConfiguration` 檔案中手動設定 `cgroupDriver`，而 `kubeadm` 預設也會將 `cgroupDriver` 設為 `systemd`。現代化的做法則是透過 [KEP-4033: Discover cgroup driver from CRI](https://kubernetes.dev/resources/keps/4033)（實作 PR 為 [kubernetes/kubernetes#136731](https://github.com/kubernetes/kubernetes/pull/136731)），由 `kubelet` 呼叫 **CRI `RuntimeConfig` RPC**，直接向容器執行時期查詢其建議使用的 cgroup 驅動。

在 Kubernetes v1.38 中，此機制將成為預設的嚴格規範：

- **預設停用並拒絕舊版設定：** `KubeletConfiguration` 中的 `cgroupDriver` 欄位**正式棄用且會被 `kubelet` 拒絕**。若設定檔中仍保留該欄位，`kubelet` 將無法啟動，除非你明確開啟暫時性的 `LegacyCgroupDriverFallback` Feature Gate。
- **強制啟動順序：** 容器執行時期**必須在 `kubelet` 啟動前就緒**。若 `kubelet` 在重試後仍無法透過 `RuntimeConfig` 取得 cgroup 驅動，它會在**尚未向叢集註冊節點前**直接報錯退出。
- **`kubeadm` 行為調整：** `kubeadm` 不再預設將 `cgroupDriver` 設為 `systemd`，且若容器執行時期不支援 CRI `RuntimeConfig` RPC，`kubeadm` 的 preflight 檢查會直接回報錯誤。

```yaml
# v1.37 及更早版本寫法（v1.38 預設直接拒絕）
apiVersion: kubelet.config.k8s.io/v1beta1
kind: KubeletConfiguration
cgroupDriver: systemd # 已棄用，除非開啟 LegacyCgroupDriverFallback=true 否則啟動失敗
```

**維運建議：** 在將節點升級至 v1.38 之前，務必先確認並升級不支援 CRI `RuntimeConfig` 的舊版容器執行時期，並從 `kubeadm` 與節點自動化腳本中移除寫死的 `cgroupDriver` 設定。

### 2.2 Pod 層級資源與 `LimitedSwap` 記憶體行為變更（`KEP-2837`）

依據 [KEP-2837: Pod Level Resource Specifications](https://kubernetes.dev/resources/keps/2837)，在採用 **cgroup v2** 且啟用 **`LimitedSwap`** 的 Linux 節點上，v1.38 的 `kubelet` 將調整 Swap 配額計算方式：

- 當 Pod 使用 **Pod 層級資源設定（`spec.resources`）** 時，`kubelet` 會依據 **Pod 層級的記憶體設定**來套用 Swap 限制。
- 若 Pod 層級的記憶體 `request` **等於** `limit`，該 Pod（包含**其中每一個容器**）將**完全分配不到任何 Swap**——即使個別容器將自身的記憶體 request 設得比 limit 低亦然。

若線上工作負載同時使用 `LimitedSwap` 與 Pod 層級 `spec.resources`，升級 v1.38 前請務必先行盤點測試。

---

## 3. 棄用、移除與持續推進的平台異動

除了上述兩項破壞性變更，v1.38 也移除了過渡期的 `kubectl` 環境變數，並持續推進兩項跨版本的平台汰換。

<figure class="mfig">
  <img src="/images/kubernetes-v1-38-sneak-peek/fig03-k8s-1-38-deprecations-zh-hant.svg" alt="Kubernetes v1.38 破壞性變更、移除項目與持續推進之平台棄用項目架構對照圖" loading="lazy" />
  <figcaption>圖 2 — Kubernetes v1.38 破壞性變更、移除項目與持續汰換機制對照總覽（含對應 KEP 編號）。</figcaption>
</figure>

### 3.1 `kubectl`：移除 WebSocket 停用環境變數（`KEP-4006`）

`kubectl` 自 **v1.30** 起已將 `exec`、`attach`、`cp` 的預設傳輸協定從 SPDY 改為 WebSockets，並自 **v1.31** 起將 `port-forward` 預設改為 WebSockets（[KEP-4006](https://kubernetes.dev/resources/keps/4006)）。v1.38 將正式**移除**以下兩個用來退回舊行為的環境變數：

- `KUBECTL_REMOTE_COMMAND_WEBSOCKETS`
- `KUBECTL_PORT_FORWARD_WEBSOCKETS`

往後 `kubectl` 一律優先嘗試 WebSockets，僅在必要時自動降級為 SPDY（與現有預設行為相同）。若 CI 管線或本機腳本仍設定了這兩個變數，請直接移除。

### 3.2 `kubectl`：`kuberc` 憑證外掛白名單移除 `name` 欄位（`KEP-3104`）

`kuberc` 負責將 `kubectl` 使用者偏好（別名、預設參數與憑證外掛政策）與 `kubeconfig` 中的叢集憑證分離（[KEP-3104](https://kubernetes.dev/resources/keps/3104)）。在 Beta 版 `kubectl.config.k8s.io/v1beta1` API 中，`credentialPluginAllowlist` 曾允許以 `name` 作為 `command` 的別名（該欄位已自 v1.36 起標記為棄用）。

隨著 `kuberc` 預計於 v1.38 轉正為 **Stable**，全新的 `kubectl.config.k8s.io/v1` API 將**不再包含 `name`**。請立即將白名單項目改寫為 `command`：

```yaml
apiVersion: kubectl.config.k8s.io/v1
kind: Preference
credentialPluginPolicy: Allowlist
credentialPluginAllowlist:
  - command: foo # 請使用 command — v1 已移除 name: foo
```

### 3.3 持續推進：`cgroup v1` 支援退場規劃（`KEP-5573`）

自 **v1.35** 起，除非在 `KubeletConfiguration` 中設定 `failCgroupV1: false`，否則 `kubelet` 無法在 `cgroup v1` 節點啟動（[KEP-5573](https://kubernetes.dev/resources/keps/5573)）。v1.38 雖仍保留 `failCgroupV1: false`，但官方明確指出這僅是**短期權宜之計**，`cgroup v1` 將於未來版本徹底移除，尚未遷移的環境應儘速規劃升級至 `cgroup v2`。

### 3.4 持續推進：Admission Webhook 不再接收虛擬驗證／授權審查請求（`KEP-5793`）

自 **v1.37** 起，`ExcludeAdmissionWebhookVirtualResources` Feature Gate 已預設開啟（[KEP-5793](https://kubernetes.dev/resources/keps/5793)）。Validating 與 Mutating Admission Webhook 不再收到針對以下虛擬寫入資源的請求：

- `TokenReview`
- `SelfSubjectReview`
- `SubjectAccessReview`
- `SelfSubjectAccessReview`
- `LocalSubjectAccessReview`
- `SelfSubjectRulesReview`

建立或更新規則中包含上述資源的 Webhook 設定時，系統會回傳棄用警告，API Server 啟動時也會記錄受影響的既有設定。雖然在 v1.38 仍可暫時關閉此 Feature Gate，但未來該功能轉正為 Stable 時將會**強制鎖定開啟（locked on）**。

---

## 4. Kubernetes v1.38 預計轉正與新登場重點功能

v1.38 預計有三項關鍵能力晉升 Stable，並迎來一項協調式驅逐（Eviction）Alpha API：

<div class="mfig-lead">
  <div class="mfig-lead-head">
    <p class="mfig-lead-kicker">KUBERNETES v1.38 功能演進藍圖</p>
    <h4 class="mfig-lead-title">三大功能預計轉正（Stable）與一項協調式驅逐 Alpha API</h4>
    <p class="mfig-lead-sub">所有項目仍以 2026 年 12 月 16 日最終發布簽核結果為準。</p>
  </div>
  <div class="mfig-lead-grid">
    <div class="mfig-card">
      <div class="mfig-tag">STABLE · KEP-3104</div>
      <h4>kuberc 使用者偏好設定</h4>
      <p>正式定案 <code>kubectl.config.k8s.io/v1</code>，將命令別名、預設參數與 <code>credentialPluginAllowlist</code> 與叢集 kubeconfig 分離。</p>
      <div class="mfig-meta">USER PREFERENCES</div>
    </div>
    <div class="mfig-arrow">·</div>
    <div class="mfig-card">
      <div class="mfig-tag">STABLE · KEP-2837</div>
      <h4>Pod 層級資源規格</h4>
      <p>透過 Pod 層級 <code>spec.resources</code> 統一宣告 CPU、記憶體與 HugePages 的 requests/limits（須留意 <code>LimitedSwap</code> 規則）。</p>
      <div class="mfig-meta">RESOURCE MANAGEMENT</div>
    </div>
    <div class="mfig-arrow">·</div>
    <div class="mfig-card">
      <div class="mfig-tag">STABLE · KEP-4815</div>
      <h4>DRA 可分割裝置支援</h4>
      <p>DRA 驅動程式可同時將 GPU 以整張或切割分區形式公開，排程器確保不超出實體資源；<code>DRAPartitionableDevices</code> 將鎖定開啟。</p>
      <div class="mfig-meta">DYNAMIC ALLOCATION</div>
    </div>
  </div>
  <p class="mfig-lead-note"><b>Alpha 新登場（KEP-4563）：</b><code>EvictionRequest</code> API（須啟用 <code>EvictionRequestAPI</code> Gate）讓應用程式與 Responder 在 Pod 被驅逐前能先完成資料遷移或清理，與 PodDisruptionBudgets（PDB）相輔相成而非取代 PDB。</p>
</div>

1. **`kuberc` 晉升 Stable（`KEP-3104`）：** 正式確立個人 `kubectl` 操作偏好與外掛白名單的標準設定介面（[kuberc 官方文件](https://kubernetes.io/docs/reference/kubectl/kuberc/)）。
2. **Pod 層級資源晉升 Stable（`KEP-2837`）：** 讓開發者能直接在 `spec.resources` 層級設定整個 Pod 的 CPU、記憶體與 HugePages 配額，不必為每個 Sidecar 容器逐一微調（[Pod-level resources 文件](https://kubernetes.io/docs/tasks/configure-pod-container/assign-pod-level-resources/)）。
3. **DRA 可分割裝置支援晉升 Stable（`KEP-4815`）：** 允許 Dynamic Resource Allocation 驅動程式將實體裝置（如 GPU）同時以完整裝置與切分後的小分區呈現，由排程器確保分配組合不超過實體裝置上限（[Partitionable devices 文件](https://kubernetes.io/docs/concepts/resource-management/dynamic-resource-allocation/dra-features/#partitionable-devices)）。轉正後 `DRAPartitionableDevices` Feature Gate 將鎖定開啟。
4. **`EvictionRequest` API 進入 Alpha（`KEP-4563`）：** 為 Pod 驅逐提供更具協調性的流程。當節點需要排空（drain）或 Pod 需遷移時，控制器可建立 `EvictionRequest`，並由 eviction request controller 與為該 Pod 設定的 **Responder** 協調，讓應用程式有機會先完成進行中的任務、遷移資料或清理資源再終止。若無可用 Responder 或逾時未完成，Kubernetes 會退回既有的 API 驅逐機制，並繼續遵守 **PodDisruptionBudgets（PDB）**。需開啟 `EvictionRequestAPI` Feature Gate 與對應的 Alpha API 群組方可使用。

---

## 5. 對 CKA、CKAD 與 CKS 認證考生的實質影響

根據 CertDirectory 的分析與 Linux Foundation 官方考試 FAQ，目前 **CKA、CKAD 與 CKS** 考場均採用 **Kubernetes v1.37**，且依慣例會在新的次要版本（Minor Release）正式發布後 **4 至 8 週內** 完成考場環境對齊。若 v1.38 如期於 **2026 年 12 月 16 日** 釋出，考場環境預計將於 **2027 年 1 月中旬至 2 月中旬** 左右切換至 v1.38（報名前仍請以 [Linux Foundation CKA/CKAD/CKS FAQ](https://docs.linuxfoundation.org/tc-docs/certification/faq-cka-ckad-cks) 當下公告為準）。

<figure class="mfig">
  <img src="/images/kubernetes-v1-38-sneak-peek/fig02-certdirectory-v1-38-certs.avif" alt="CertDirectory 針對 Kubernetes 1.38 對 CKA、CKAD 與 CKS 認證影響的解析文章" loading="lazy" />
  <figcaption>圖 3 — CertDirectory 解析 Kubernetes v1.38 功能演進與破壞性變更對 CKA、CKAD 與 CKS 考場環境的具體影響。來源：<a href="https://certdirectory.io/blog/kubernetes-1-38-what-changes-for-cka-ckad-and-cks" target="_blank" rel="noopener noreferrer">certdirectory.io</a>。</figcaption>
</figure>

<figure class="mfig">
  <img src="/images/kubernetes-v1-38-sneak-peek/fig04-k8s-1-38-cert-impact-zh-hant.svg" alt="Kubernetes v1.38 發布至 CKA、CKAD、CKS 考場切換時程與考科重點對照圖" loading="lazy" />
  <figcaption>圖 4 — Kubernetes v1.37 切換至 v1.38 的考場預估時程視窗，以及 CKA、CKAD、CKS 各科對應重點。</figcaption>
</figure>

| 認證科目 | 直接影響備考的 v1.38 變動 | 實務應考建議 |
| :--- | :--- | :--- |
| **CKA** | `kubeadm` 與 `kubelet` cgroup 驅動探索（`KEP-4033`）、`cgroup v2`（`KEP-5573`）、`kubectl` WebSocket 清理（`KEP-4006`） | 在本機練習 `kubeadm` 建置與升級叢集時，**不要**再在 `KubeletConfiguration` 中寫死 `cgroupDriver`，並確認容器執行時期已啟動且支援 CRI `RuntimeConfig`。 |
| **CKAD** | Pod 層級資源轉正（`KEP-2837`）、`EvictionRequest` API Alpha（`KEP-4563`） | 熟悉 Pod 層級 `spec.resources` 與容器層級 `resources` 的差異與互動方式（參考考場允許查閱的官方文件），並理解 `EvictionRequest` 與 PDB 的互補定位。 |
| **CKS** | `kuberc` `v1` 憑證外掛白名單（`KEP-3104`）、`ExcludeAdmissionWebhookVirtualResources`（`KEP-5793`） | 在 `kuberc` `credentialPluginAllowlist` 中務必使用 `command:`（而非已移除的 `name:`），並牢記 Admission Webhook 預設不會攔截 `TokenReview` / `SubjectAccessReview` 等虛擬資源請求。 |

**備考節奏建議：** 若你的考試預約在 **2026 年 12 月或 2027 年 1 月初**，請直接以 **v1.37** 環境練習；若預計在 **2027 年 1 月下旬或 2 月** 應考，建議先以預約當下 FAQ 公告的版本建立練習叢集，並在 v1.38 正式釋出後親手做一次 `kubeadm` 升級演練。

---

## 6. 升級前與考前檢核清單

無論是準備將生產叢集升級至 v1.38，還是建置下一階段的認證練習環境，建議逐項確認以下檢核點：

- [ ] **確認容器執行時期支援 CRI `RuntimeConfig`：** 確保 `containerd` 或 `CRI-O` 版本相容且先於 `kubelet` 啟動，讓 `kubelet` 能正確取得建議的 cgroup 驅動（`KEP-4033`）。
- [ ] **移除 `KubeletConfiguration` 中的 `cgroupDriver`：** 從 `kubeadm` 設定範本與節點自動化腳本移除寫死的 `cgroupDriver`（除非暫時啟用 `LegacyCgroupDriverFallback`）。
- [ ] **盤點 `LimitedSwap` 與 Pod 層級 `spec.resources`：** 在啟用 `LimitedSwap` 的 Linux `cgroup v2` 節點上，確認是否存在 Pod 層級 `requests.memory == limits.memory` 導致整組 Pod 失去 Swap 的工作負載（`KEP-2837`）。
- [ ] **清理 `kubectl` CI 腳本與 `kuberc`：** 移除 `KUBECTL_REMOTE_COMMAND_WEBSOCKETS` 與 `KUBECTL_PORT_FORWARD_WEBSOCKETS`（`KEP-4006`），並將 `kuberc` 白名單的 `name:` 改為 `command:`（`KEP-3104`）。
- [ ] **推進 `cgroup v2` 與 Webhook 盤點：** 汰換 `failCgroupV1: false` 暫時設定（`KEP-5573`），並確認沒有安全稽核機制依賴 Admission Webhook 攔截 `TokenReview` 或 `SubjectAccessReview`（`KEP-5793`）。

<p class="mfig-source-note"><span class="mfig-source-label">CANONICAL REFERENCES</span> <a href="https://kubernetes.io/blog/2026/11/23/kubernetes-v1-38-sneak-peek/" target="_blank" rel="noopener noreferrer">Kubernetes v1.38 Sneak Peek (kubernetes.io)</a> · <a href="https://certdirectory.io/blog/kubernetes-1-38-what-changes-for-cka-ckad-and-cks" target="_blank" rel="noopener noreferrer">Kubernetes 1.38: what changes for CKA, CKAD and CKS (certdirectory.io)</a> · <a href="https://github.com/kubernetes/sig-release/blob/master/releases/release-1.38/README.md" target="_blank" rel="noopener noreferrer">SIG Release 1.38 Schedule</a> · <a href="https://docs.linuxfoundation.org/tc-docs/certification/faq-cka-ckad-cks" target="_blank" rel="noopener noreferrer">Linux Foundation CKA/CKAD/CKS FAQ</a> · <a href="https://kubernetes.dev/resources/keps/4033" target="_blank" rel="noopener noreferrer">KEP-4033</a> · <a href="https://kubernetes.dev/resources/keps/2837" target="_blank" rel="noopener noreferrer">KEP-2837</a> · <a href="https://kubernetes.dev/resources/keps/3104" target="_blank" rel="noopener noreferrer">KEP-3104</a> · <a href="https://kubernetes.dev/resources/keps/4006" target="_blank" rel="noopener noreferrer">KEP-4006</a> · <a href="https://kubernetes.dev/resources/keps/5573" target="_blank" rel="noopener noreferrer">KEP-5573</a> · <a href="https://kubernetes.dev/resources/keps/5793" target="_blank" rel="noopener noreferrer">KEP-5793</a> · <a href="https://kubernetes.dev/resources/keps/4815" target="_blank" rel="noopener noreferrer">KEP-4815</a> · <a href="https://kubernetes.dev/resources/keps/4563" target="_blank" rel="noopener noreferrer">KEP-4563</a></p>
