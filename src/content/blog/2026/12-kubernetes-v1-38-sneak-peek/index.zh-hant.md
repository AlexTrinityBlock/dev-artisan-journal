---
title: "Kubernetes v1.38 搶先看與認證影響解析：CRI cgroupDriver 破壞性變更、棄用項目與 CKA/CKAD/CKS 備戰指南"
description: "兼顧白話導讀與工程細節的 Kubernetes v1.38（預計 2026 年 12 月 16 日發布）完整解析：KEP-4033 CRI RuntimeConfig 探索 cgroup 驅動、LimitedSwap Pod 層級記憶體行為、kubectl/kuberc 移除項目、DRA 可分割裝置與 Pod 層級資源轉正（GA），以及 CKA/CKAD/CKS 考場時程。"
pubDate: 2026-12-13T02:49:34+01:00
category: "Kubernetes"
tags: ["Kubernetes", "Kubernetes v1.38", "CKA", "CKAD", "CKS", "kubeadm", "kubelet", "kubectl", "kuberc", "DRA"]
keywords: ["Kubernetes v1.38 搶先看", "Kubernetes 1.38 破壞性變更", "KEP-4033 cgroupDriver CRI RuntimeConfig", "LegacyCgroupDriverFallback", "kuberc v1 credentialPluginAllowlist", "KUBECTL_REMOTE_COMMAND_WEBSOCKETS 移除", "KEP-2837 Pod 層級資源 LimitedSwap", "KEP-4815 DRA 可分割裝置", "KEP-4563 EvictionRequest API", "KEP-5573 cgroup v1 移除", "KEP-5793 ExcludeAdmissionWebhookVirtualResources", "Kubernetes 1.38 CKA CKAD CKS 考試", "Kubernetes v1.38 發布日期 2026 年 12 月 16 日"]
featured: false
author: "Alex.Hsiao"
readTime: "14 分鐘閱讀"
cardImage: ./cover.webp
cardImageAlt: "Kubernetes v1.38 搶先看與 CKA/CKAD/CKS 認證影響專題封面"
---

# Kubernetes v1.38 搶先看與認證影響解析：CRI cgroupDriver 破壞性變更、棄用項目與 CKA/CKAD/CKS 備戰指南

2026 年 11 月 23 日——距離預定發布日 **2026 年 12 月 16 日** 還有三週——Kubernetes 發布團隊正式發表 **Kubernetes v1.38 Sneak Peek**，說明 v1.38 預計納入的破壞性變更（Breaking Changes）、棄用與移除項目、持續推進的平台汰換，以及即將轉正（Stable / GA）的重點功能。隔日，CertDirectory 也發表專文，將這些上游異動轉譯為 **CKA、CKAD 與 CKS**（Kubernetes 官方管理員、開發者與資安認證）考生的實務備戰建議。

如果你不是專職的 Kubernetes 叢集管理員，看到滿篇的 **GA**、**KEP**、**CRI**、**cgroup** 與 **DRA** 可能會覺得霧裡看花。簡單來說，**Kubernetes** 是一套負責在多台伺服器上自動調度與管理「容器化應用程式」的開源系統；而 v1.38 改變了每台伺服器上的本地代理程式（`kubelet`）如何向容器引擎確認資源上限規範、清理了舊版指令列的過渡參數，並將 **Pod 層級資源**、**`kuberc`** 與 **DRA（動態資源分配）可分割裝置** 推進到 **GA（General Availability，正式穩定版）**。下文會先用白話拆解核心觀念，再逐一帶你掌握每個技術細節、確切參數、KEP 編號與考場影響。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://kubernetes.io/blog/2026/11/23/kubernetes-v1-38-sneak-peek/" target="_blank" rel="noopener noreferrer">Kubernetes v1.38 Sneak Peek</a> · <a href="https://certdirectory.io/blog/kubernetes-1-38-what-changes-for-cka-ckad-and-cks" target="_blank" rel="noopener noreferrer">Kubernetes 1.38: what changes for CKA, CKAD and CKS</a> · <a href="https://github.com/kubernetes/sig-release/blob/master/releases/release-1.38/README.md" target="_blank" rel="noopener noreferrer">Kubernetes 1.38 Release Schedule (SIG Release)</a></p>

<figure class="mfig">
  <img src="/images/kubernetes-v1-38-sneak-peek/fig01-k8s-v1-38-sneak-peek.avif" alt="2026 年 11 月 23 日於 kubernetes.io 發布的官方 Kubernetes v1.38 Sneak Peek 公告" loading="lazy" />
  <figcaption>圖 1 — 2026 年 11 月 23 日發布的官方 <em>Kubernetes v1.38 Sneak Peek</em>，在 12 月 16 日目標發布日前預先揭露破壞性變更、棄用項目與預計轉正的功能。來源：<a href="https://kubernetes.io/blog/2026/11/23/kubernetes-v1-38-sneak-peek/" target="_blank" rel="noopener noreferrer">kubernetes.io</a>。</figcaption>
</figure>

---

## 1. 發布時程、版本週期與核心術語白話指南

Kubernetes v1.38 已於 **2026 年 11 月 17 日** 進入 **Code Freeze**（程式碼凍結：鎖定新功能開發，專心修 Bug 穩定品質），隨後於 **11 月 23 日** 公開 Sneak Peek，並計畫於 **2026 年 12 月 16 日（星期三）** 正式釋出 **GA（正式穩定版）**（實際日期仍可能依發布團隊狀態微調）。相較於大規模刪除 API（應用程式介面，即 Kubernetes 對外提供的指令與設定格式）的版本，v1.38 的重心在於收緊節點啟動時的相依規範、清理舊版 `kubectl` 過渡參數，以及讓高價值的資源管理與排程功能正式定案。

| 里程碑 / 軌道 | 日期 / 狀態 | 核心影響 |
| :--- | :--- | :--- |
| **Code Freeze** | 2026 年 11 月 17 日 | v1.38 功能程式碼鎖定，進入穩定化階段 |
| **官方 Sneak Peek** | 2026 年 11 月 23 日 | 公布破壞性變更、棄用項目與預計轉正功能清單 |
| **預計 GA 發布日** | 2026 年 12 月 16 日 | 依 SIG Release（負責版本發布的特別興趣小組，即管理發布時程的志工團隊）規劃之目標發布日 |
| **認證考場版本對齊** | GA 後約 4–8 週 | CKA/CKAD/CKS 預計於 2027 年 1 月中旬至 2 月中旬從 v1.37 切換至 v1.38 |

### Kubernetes 功能如何成熟：Alpha → Beta → GA（以及「棄用」與「移除」的差別）

Kubernetes 的每項重要新功能都會走過固定的三個成熟階段，並由一份稱為 **KEP（Kubernetes Enhancement Proposal，Kubernetes 增強提案）** 的官方設計藍圖與審核文件來追蹤：

- **Alpha（實驗階段）：** 早期原型，預設關閉。管理員必須手動打開 **Feature Gate**（功能開關）才能試用，API 隨時可能大幅修改甚至取消。
- **Beta（公測階段）：** 已經過充分測試且通常預設開啟，但在正式定案前仍可能做小幅度調整。
- **GA — General Availability（正式穩定版 / Stable）：** 功能已達**生產環境可用**標準、永久預設開啟，並享有嚴格的向後相容保證。文章中提到的「轉正」或「晉升 Stable」，指的就是進入 GA 階段。
- **棄用（Deprecation）vs. 移除（Removal）：** **棄用**就像是「黃燈警告」——舊寫法或舊參數現在還能用，但系統會提醒你趕快換新寫法；**移除**則是「紅燈停用」——舊功能或欄位被徹底刪除，繼續使用會直接失效或報錯。

### 核心術語白話對照表

| 術語 | 白話解釋 |
| :--- | :--- |
| **Cluster / Node / Pod** | **Cluster（叢集）** 是由 Kubernetes 統一管理的整群伺服器；**Node（節點）** 是其中單一台實體機或虛擬機；**Pod** 則是 Kubernetes 調度的最小單位——你可以把它想成包著一個或多個應用程式容器的「豆莢」，裡面的容器共用網路與儲存空間。 |
| **`kubelet` / `kubectl` / `kubeadm` / `kuberc`** | **`kubelet`** 是駐守在每台伺服器上的「本地管理員」，負責啟動並看管 Pod；**`kubectl`** 是工程師用來對叢集下指令的命令列遙控器；**`kubeadm`** 是用來建置與升級叢集的安裝工具；**`kuberc`** 則是你個人的 `kubectl` 偏好設定檔（如指令別名、預設參數），與存放叢集登入鑰匙的 `kubeconfig` 分開管理。 |
| **CRI、`containerd` / `CRI-O` 與 RPC** | **CRI（Container Runtime Interface）** 是 Kubernetes 與容器執行時期（Container Runtime，即底層真正執行容器的引擎，如 **`containerd`** 或 **`CRI-O`**）之間的標準「插座介面」。**RPC（遠端程序呼叫）** 則是 `kubelet` 透過這個插座直接向容器引擎發問的溝通方式。 |
| **`cgroup`（`v1` vs. `v2`）與 `cgroupDriver`** | Linux 的 **cgroup（控制群組）** 就像是作業系統層級的「資源圍欄」，負責限制容器最多能用多少 CPU 與記憶體。**`cgroup v2`** 是取代舊版 `v1` 的新一代統一架構；**`cgroupDriver`**（常見為 `systemd`（Linux 常見的系統服務總管）或 `cgroupfs`（直接透過 Linux 檔案系統介面管理））則是負責管理這些圍欄的管家。 |
| **Swap 與 `LimitedSwap`** | **Swap（記憶體交換空間）** 是把硬碟空間當成記憶體不足時的「緊急備用區」，避免程式一爆記憶體就被系統因記憶體耗盡（OOM，Out-Of-Memory）強制砍掉。**`LimitedSwap`** 則是 Kubernetes 在 `cgroup v2` 上提供的受控模式，允許 Pod 使用有限度的 Swap 空間。 |
| **DRA 與可分割裝置（Partitionable Devices）** | **DRA（Dynamic Resource Allocation，動態資源分配）** 是 Kubernetes 用來分配高階硬體（如 AI GPU、FPGA（可程式化硬體晶片）、高速網卡（NICs））的新一代彈性機制；**可分割裝置**則讓一張實體 GPU 可以整張交付，也可以安全切分成多個小分區給不同任務共用，不浪費算力。 |

---

## 2. Kubernetes v1.38 破壞性變更（Breaking Changes）

### 2.1 容器執行時期必須主動回報 `cgroup` 驅動（`KEP-4033`）

你可以把 `cgroupDriver` 想成一張貼紙，上面寫著這台伺服器是由 `systemd` 還是 `cgroupfs` 來管理容器的資源圍欄。在 v1.37 及更早版本中，管理員必須自己在 `KubeletConfiguration` 設定檔裡手動填寫這張貼紙（`kubeadm` 預設會填上 `cgroupDriver: systemd`）。但萬一你手寫的貼紙和容器引擎（`containerd` 或 `CRI-O`）實際用的管家不一致，節點就會出現難以排查的異常。

現代化的做法是透過 [KEP-4033: Discover cgroup driver from CRI](https://kubernetes.dev/resources/keps/4033)（實作 PR 為 [kubernetes/kubernetes#136731](https://github.com/kubernetes/kubernetes/pull/136731)），徹底省去人工填寫：改由 `kubelet` 直接呼叫 **CRI `RuntimeConfig` RPC**，當面問容器執行時期：「你現在用的是哪一個 cgroup 驅動？」

在 Kubernetes v1.38 中，此機制將成為預設的嚴格規範：

- **預設停用並拒絕舊版設定：** `KubeletConfiguration` 中的 `cgroupDriver` 欄位**正式棄用且會被 `kubelet` 拒絕**。若設定檔中仍保留該欄位，`kubelet` 將無法啟動，除非你明確開啟暫時性的 `LegacyCgroupDriverFallback` Feature Gate。
- **強制啟動順序：** 容器執行時期**必須在 `kubelet` 啟動前就緒**。若 `kubelet` 在重試後仍無法透過 `RuntimeConfig` 取得 cgroup 驅動，它會在**尚未向叢集註冊節點前**直接報錯退出。
- **`kubeadm` 行為調整：** `kubeadm` 不再預設將 `cgroupDriver` 設為 `systemd`，且若容器執行時期不支援 CRI `RuntimeConfig` RPC，`kubeadm` 的安裝前預檢（preflight checks）會直接回報錯誤。

```yaml
# v1.37 及更早版本寫法（v1.38 預設直接拒絕）
apiVersion: kubelet.config.k8s.io/v1beta1
kind: KubeletConfiguration
cgroupDriver: systemd # 已棄用，除非開啟 LegacyCgroupDriverFallback=true 否則啟動失敗
```

**維運建議：** 在將節點升級至 v1.38 之前，務必先確認並升級不支援 CRI `RuntimeConfig` 的舊版容器執行時期，並從 `kubeadm` 與節點自動化腳本中移除寫死的 `cgroupDriver` 設定。

### 2.2 Pod 層級資源與 `LimitedSwap` 記憶體行為變更（`KEP-2837`）

一般情況下，如果一個 Pod 裡面裝了多個容器（例如主程式加上一個幫忙收 Log 的 Sidecar 輔助容器），工程師得為每個容器分別設定 CPU 與記憶體上限。**Pod 層級資源規格（`spec.resources`）** 則允許你直接幫整個 Pod 設定一個「共用總預算」，不必逐一微調。

依據 [KEP-2837: Pod Level Resource Specifications](https://kubernetes.dev/resources/keps/2837)，在採用 **cgroup v2** 且啟用 **`LimitedSwap`**（受限記憶體交換空間）的 Linux 節點上，v1.38 的 `kubelet` 將調整 Swap 配額計算方式：

- 當 Pod 使用 **Pod 層級資源設定（`spec.resources`）** 時，`kubelet` 會依據 **Pod 層級的記憶體設定**來套用 Swap 限制，而不是只看個別容器的設定。
- 若 Pod 層級的記憶體 `request`（保證保留的記憶體）**等於** `limit`（最高上限），該 Pod（包含**其中每一個容器**）將**完全分配不到任何 Swap**——即使個別容器將自身的記憶體 request 設得比 limit 低亦然。

若線上工作負載同時使用 `LimitedSwap` 與 Pod 層級 `spec.resources`，升級 v1.38 前請務必先行盤點測試，避免服務意外失去 Swap 緩衝空間。

---

## 3. 棄用、移除與持續推進的平台異動

除了上述兩項破壞性變更，v1.38 也移除了過渡期的 `kubectl` 環境變數，並持續推進兩項跨版本的平台汰換。

<figure class="mfig">
  <img src="/images/kubernetes-v1-38-sneak-peek/fig03-k8s-1-38-deprecations-zh-hant.svg" alt="Kubernetes v1.38 破壞性變更、移除項目與持續推進之平台棄用項目架構對照圖" loading="lazy" />
  <figcaption>圖 2 — Kubernetes v1.38 破壞性變更、移除項目與持續汰換機制對照總覽（含對應 KEP 編號）。</figcaption>
</figure>

### 3.1 `kubectl`：移除 WebSocket 停用環境變數（`KEP-4006`）

當你執行 `kubectl exec`（進到執行中的容器裡開終端機）或 `kubectl port-forward`（把本機網路埠轉發到 Pod）時，`kubectl` 需要一條即時、雙向的串流連線。早期 Kubernetes 使用的是 Google 時代的舊協定 **SPDY**（現今網頁生態已淘汰）；自 **v1.30**（`exec`、`attach`、`cp`）與 **v1.31**（`port-forward`）起，`kubectl` 已改以現代網頁標準 **WebSockets** 作為預設連線協定（[KEP-4006](https://kubernetes.dev/resources/keps/4006)）。

v1.38 將正式**移除**以下兩個用來退回舊行為的環境變數：

- `KUBECTL_REMOTE_COMMAND_WEBSOCKETS`
- `KUBECTL_PORT_FORWARD_WEBSOCKETS`

往後 `kubectl` 一律優先嘗試 WebSockets，僅在必要時自動降級為 SPDY（與現有預設行為相同）。若 CI（持續整合自動化）管線、包裝腳本或個人終端環境設定檔（dotfiles）仍設定了這兩個變數，請直接移除——在 v1.38 中它們將不再有任何作用。

### 3.2 `kubectl`：`kuberc` 憑證外掛白名單移除 `name` 欄位（`KEP-3104`）

`kubeconfig` 檔案存放的是敏感的叢集位址與登入憑證；而 **`kuberc`** 則是專門存放個人 `kubectl` 操作偏好的獨立設定檔——包含指令別名、預設參數，以及規範 `kubectl` 可以執行哪些外部登入驗證外掛程式的安全白名單（[KEP-3104](https://kubernetes.dev/resources/keps/3104)）。

在 Beta 版 `kubectl.config.k8s.io/v1beta1` API 中，`credentialPluginAllowlist` 曾允許以 `name` 作為 `command` 的別名（該欄位已自 v1.36 起標記為棄用）。隨著 `kuberc` 預計於 v1.38 轉正為 **Stable（GA）**，全新的 `kubectl.config.k8s.io/v1` API 將**不再包含 `name`**。請立即將白名單項目改寫為 `command`：

```yaml
apiVersion: kubectl.config.k8s.io/v1
kind: Preference
credentialPluginPolicy: Allowlist
credentialPluginAllowlist:
  - command: foo # 請使用 command — v1 已移除 name: foo
```

### 3.3 持續推進：`cgroup v1` 支援退場規劃（`KEP-5573`）

`cgroup v1` 是較舊一代的 Linux 資源控管架構，現代 Linux 發行版與 Kubernetes 新功能（例如 `LimitedSwap`）都已建立在更統一、乾淨的 `cgroup v2` 之上。自 **v1.35** 起，除非在 `KubeletConfiguration` 中設定 `failCgroupV1: false`，否則 `kubelet` 無法在 `cgroup v1` 節點啟動（[KEP-5573](https://kubernetes.dev/resources/keps/5573)）。v1.38 雖仍保留 `failCgroupV1: false`，但官方明確指出這僅是**短期權宜之計**，`cgroup v1` 將於未來版本徹底移除，尚未遷移的環境應儘速規劃升級至 `cgroup v2`。

### 3.4 持續推進：Admission Webhook 不再接收虛擬驗證／授權審查請求（`KEP-5793`）

所有送進 Kubernetes 的請求都會經過 **API Server**（叢集的總大門）。**Admission Webhook** 就像是門口的安檢站，在資源真正寫入資料庫前進行自訂的合規檢查或自動補齊欄位。但底下這六種資源屬於「**虛擬審查資源**」——它們並不會真的存進資料庫，而是用來即時詢問「這張憑證有效嗎？」或「這位使用者有權限做這件事嗎？」的查詢請求：

- `TokenReview`
- `SelfSubjectReview`
- `SubjectAccessReview`
- `SelfSubjectAccessReview`
- `LocalSubjectAccessReview`
- `SelfSubjectRulesReview`

把高頻率的權限查詢也送進 Admission Webhook 不僅拖慢速度，還可能引發循環卡死。因此自 **v1.37** 起，`ExcludeAdmissionWebhookVirtualResources` Feature Gate 已預設開啟（[KEP-5793](https://kubernetes.dev/resources/keps/5793)），負責驗證檢查（Validating）與自動修改（Mutating）的 Admission Webhook 不再收到針對上述虛擬寫入請求（客戶端透過「建立」請求觸發即時檢查，但實際不寫入資料庫）的內容。建立或更新規則中包含上述資源的 Webhook 設定時，系統會回傳棄用警告，API Server 啟動時也會記錄受影響的既有設定。雖然在 v1.38 仍可暫時關閉此 Feature Gate，但未來該功能轉正為 Stable 時將會**強制鎖定開啟（locked on）**。

---

## 4. Kubernetes v1.38 預計轉正與新登場重點功能

v1.38 預計有三項關鍵能力晉升 **GA（Stable）**，並迎來一項協調式驅逐（Eviction）**Alpha** API：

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
      <p>透過 Pod 層級 <code>spec.resources</code> 統一宣告 CPU、記憶體與 HugePages（大型預先配置記憶體分頁）的 requests/limits（須留意 <code>LimitedSwap</code> 規則）。</p>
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
  <p class="mfig-lead-note"><b>Alpha 新登場（KEP-4563）：</b><code>EvictionRequest</code> API（須啟用 <code>EvictionRequestAPI</code> Gate）讓應用程式與 Responder（已註冊的清理協調處理程式）在 Pod 被驅逐前能先完成資料遷移或清理，與 PodDisruptionBudgets（PDB，最低可用副本數規範）相輔相成而非取代 PDB。</p>
</div>

1. **`kuberc` 晉升 Stable / GA（`KEP-3104`）：** 正式確立個人 `kubectl` 操作偏好與外掛白名單的標準設定介面（[kuberc 官方文件](https://kubernetes.io/docs/reference/kubectl/kuberc/)）。
2. **Pod 層級資源晉升 Stable / GA（`KEP-2837`）：** 讓開發者能直接在 `spec.resources` 層級設定整個 Pod 的 CPU、記憶體與 HugePages（供資料庫等高效能程式使用的大型記憶體分頁）配額，不必為每個 Sidecar 容器逐一微調（[Pod-level resources 文件](https://kubernetes.io/docs/tasks/configure-pod-container/assign-pod-level-resources/)）。
3. **DRA 可分割裝置支援晉升 Stable / GA（`KEP-4815`）：**
   - **為什麼 DRA 很重要：** 傳統 Kubernetes 排程器只看得懂「2 顆 CPU、4 GiB 記憶體」這種簡單數字，早期外掛也往往只能把「一整張實體 GPU」鎖給單一個 Pod——就算某個輕量 AI 推論任務只用得到四分之一張卡，剩下的算力也只能閒置。**DRA（Dynamic Resource Allocation，動態資源分配）** 正是為了解決 GPU、FPGA、高速網卡等複雜硬體的彈性申請與設定而生的現代化架構。
   - **「可分割裝置」在做什麼：** 你可以把一張高階 AI GPU 想成一個可以切成 8 片的披薩。透過即將轉正為 GA 的 **Partitionable Devices**，DRA 驅動程式可以將同一張實體加速器**同時以「完整整張」與「切分後的小分區」（例如 1/2 或 1/4）**公開給叢集，再由排程器（決定每個 Pod 要放到哪台 Node 執行的元件）精確檢查實體資源上限，讓多個 Pod 乾淨地共享一張卡而不互相超賣（[Partitionable devices 文件](https://kubernetes.io/docs/concepts/resource-management/dynamic-resource-allocation/dra-features/#partitionable-devices)）。轉正後 `DRAPartitionableDevices` Feature Gate 將鎖定開啟。
4. **`EvictionRequest` API 進入 Alpha（`KEP-4563`）：**
   - **白話解決的問題：** 當某台伺服器需要停機維護（node drain）或重新排程時，Kubernetes 必須把上面的 Pod 移走。過去的 **PodDisruptionBudgets（PDB）** 比較像是「最低留守人力規定」（例如：同時最多只能下線 1 個副本），而驅逐動作本身則是直接通知 Pod 關機。
   - **`EvictionRequest` 如何運作：** 這項 Alpha API 加入了「先敲門打招呼」的協調流程。控制器（controller，即自動化控制迴圈）可建立 `EvictionRequest`，並由驅逐請求控制器（eviction request controller）與為該 Pod 註冊設定的 **Responder**（專屬清理協作程式）協調，讓應用程式有機會先完成手邊進行中的任務、遷移記憶體狀態或清理資源再終止。若無可用 Responder 或逾時未完成，Kubernetes 會退回既有的 API 驅逐機制，並繼續遵守 **PDB**。需開啟 `EvictionRequestAPI` Feature Gate 與對應的 Alpha API 群組（須手動開啟的實驗性 API 端點群組）方可使用。

---

## 5. 對 CKA、CKAD 與 CKS 認證考生的實質影響

**Linux Foundation（Linux 基金會）** 負責主導三項最具代表性的 Kubernetes 實作認證：**CKA**（叢集管理員，側重架設與維運叢集）、**CKAD**（應用開發者，側重部署與設定應用程式）與 **CKS**（安全專家，側重強化叢集資安防護）。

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
| **CKS** | `kuberc` `v1` 憑證外掛白名單（`KEP-3104`）、`ExcludeAdmissionWebhookVirtualResources`（`KEP-5793`） | 在 `kuberc` `credentialPluginAllowlist` 中務必使用 `command:`（而非已移除的 `name:`），並牢記 Admission Webhook 預設不會攔截 `TokenReview` / `SubjectAccessReview` 等虛擬寫入請求（以建立請求觸發之即時檢查）。 |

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
