---
title: "Linux 與 Kubernetes 免費 CIS Benchmark 掃描方案比較：CIS-CAT Lite、OpenSCAP + ComplianceAsCode 與 kube-bench"
description: "完整比較 Linux 主機與 Kubernetes 叢集三大免費 CIS Benchmark 稽核工具：CIS-CAT Lite、OpenSCAP 搭配 ComplianceAsCode (SSG) 與 Aqua Security kube-bench，涵蓋白話名詞解析、實戰指令、RWD 對照表與託管叢集盲區說明。"
pubDate: 2026-12-13T16:00:00+01:00
category: "Security"
tags: ["CIS Benchmarks", "OpenSCAP", "ComplianceAsCode", "kube-bench", "CIS-CAT Lite", "Linux Hardening", "Kubernetes Security", "SCAP"]
keywords: ["免費 CIS 掃描工具", "CIS-CAT Lite OpenSCAP 比較", "OpenSCAP ComplianceAsCode", "scap-security-guide", "kube-bench EKS GKE AKS", "CIS Level 1 Level 2", "oscap xccdf eval", "Kubernetes CIS Benchmark", "Linux 資安強化"]
featured: false
author: "Alex.Hsiao"
readTime: "閱讀時間約 9 分鐘"
cardImage: ./cover.webp
cardImageAlt: "Linux 與 Kubernetes 免費 CIS Benchmark 掃描方案比較專題封面：CIS-CAT Lite、OpenSCAP 搭配 ComplianceAsCode 與 Aqua kube-bench"
---

# Linux 與 Kubernetes 免費 CIS Benchmark 掃描方案比較：CIS-CAT Lite、OpenSCAP + ComplianceAsCode 與 kube-bench

要依照 **CIS Benchmarks**（Center for Internet Security 安全組態基準）強化 Linux 伺服器與 Kubernetes 叢集，並不一定要採購昂貴的商業合規平台。然而，挑選免費工具的關鍵在於釐清**「你要稽核哪一層」**以及**「是否需要 CLI（Command-Line Interface，命令列介面，用於腳本與自動化作業）流程」**：**CIS-CAT Lite** 提供官方 **GUI**（Graphical User Interface，圖形使用者介面，即點選式桌面視窗）與 1–100 分數，適合單機桌機或入門學習；**OpenSCAP (`oscap`)** 搭配 **ComplianceAsCode (`scap-security-guide`)** 專精於 Linux 作業系統層的自動化掃描與 **CI/CD**（Continuous Integration / Continuous Delivery，持續整合與持續交付，即自動化建置、測試與部署管線）修復腳本生成；而 **Aqua Security 的 `kube-bench`** 則負責檢驗 Kubernetes Control Plane、`kubelet` 與 Worker Node——包含雲端託管 Kubernetes 服務 **Amazon EKS**（Elastic Kubernetes Service）、**Google GKE**（Google Kubernetes Engine）與 **Azure AKS**（Azure Kubernetes Service）節點池。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://learn.cisecurity.org/cis-cat-lite" target="_blank" rel="noopener noreferrer">CIS-CAT Lite (Center for Internet Security)</a> · <a href="https://www.cisecurity.org/cybersecurity-tools/cis-cat-pro" target="_blank" rel="noopener noreferrer">CIS-CAT Pro 功能對照</a> · <a href="https://www.open-scap.org/" target="_blank" rel="noopener noreferrer">OpenSCAP 官方網站</a> · <a href="https://github.com/OpenSCAP/openscap" target="_blank" rel="noopener noreferrer">OpenSCAP GitHub (<code>v1.4.6</code>)</a> · <a href="https://github.com/ComplianceAsCode/content" target="_blank" rel="noopener noreferrer">ComplianceAsCode / SSG (<code>v0.1.83</code>)</a> · <a href="https://github.com/aquasecurity/kube-bench" target="_blank" rel="noopener noreferrer">Aqua Security kube-bench (<code>v0.17.0</code>)</a> · <a href="https://aquasecurity.github.io/kube-bench/latest/" target="_blank" rel="noopener noreferrer">kube-bench 官方文件</a></p>

<figure class="mfig">
  <img src="/images/cis-scanners/cis-linux-k8s-landscape.zh-hant.avif" alt="CIS-CAT Lite、OpenSCAP 搭配 ComplianceAsCode 與 kube-bench 在桌機、Linux 伺服器與 Kubernetes 叢集的覆蓋範圍架構圖" loading="lazy" />
  <figcaption>圖 1 — 三大免費 CIS Benchmark 掃描工具的架構覆蓋地圖：從單機工作站、Linux 伺服器機群到自建與託管 Kubernetes 叢集。</figcaption>
</figure>

---

## 1. 白話名詞速查：CIS、SCAP 與 Kubernetes 核心術語

合規與資安強化領域充滿縮寫。在執行第一條掃描指令前，先把這些核心名詞一次翻成白話：

### CIS Benchmark 與 Profile 術語

| 名詞 / 縮寫 | 白話解釋 |
| :--- | :--- |
| **CIS (Center for Internet Security)** | 非營利資安組織，負責發布跨平台、與廠商無關的 **CIS Benchmarks**——針對作業系統、雲端平台、容器與 Kubernetes 的標準化安全組態檢查清單。 |
| **Profile Level 1** | **務實基礎基準**：在不影響正常生產服務運作與維運彈性的前提下，有效縮小攻擊面。絕大多數伺服器與叢集都應從 Level 1 開始。 |
| **Profile Level 2** | **縱深防禦（更嚴格）基準**：適用於高機敏或受法規監管的環境。Level 2 會停用部分便利功能、收緊核心與網路 **sysctls**（Linux 核心執行期參數），若未經測試直接套用可能影響既有應用。 |
| **Server vs. Workstation** | CIS 依主機角色區分基準：**Server** 針對無頭（Headless）生產伺服器（如 SSH 強化、最小化套件、**`auditd`**——Linux 核心稽核日誌常駐程式）；**Workstation** 則針對互動式桌面電腦（螢幕鎖定、外接裝置與瀏覽器控管）。 |

### SCAP 與 Linux 生態系術語

| 名詞 / 縮寫 | 白話解釋 |
| :--- | :--- |
| **SCAP (Security Content Automation Protocol)** | 美國 **NIST**（National Institute of Standards and Technology，國家標準暨技術研究院）制定的開放式資安自動化標準協定，讓掃描器能直接讀取 XML 格式的安全檢查清單並自動比對系統狀態，取代人工逐條對表。 |
| **XCCDF (Extensible Configuration Checklist Description Format)** | SCAP 中的**檢查清單結構格式**：定義了 Profile（例如 Level 1 Server）、每條規則的說明、風險等級與修復指引。 |
| **OVAL (Open Vulnerability and Assessment Language)** | SCAP 中的**底層狀態檢查語言**：定義具體的機器檢查邏輯（如檔案權限、`/etc/sysctl.conf` 數值、已安裝套件、systemd 服務狀態），回傳 `pass` 或 `fail`。 |
| **CPE (Common Platform Enumeration)** | 標準化平台識別名稱（例如 `cpe:/o:redhat:enterprise_linux:9`），確保掃描器只針對相符的作業系統版本執行規則。 |
| **CCE (Common Configuration Enumeration)** | 賦予特定組態規則的唯一編號（例如 `CCE-83400-2`），方便跨工具或送入 **SIEM**（Security Information and Event Management，資安資訊與事件管理，即集中式資安日誌與告警平台）進行長期合規追蹤。 |
| **ARF (Asset Reporting Format)** | 標準化 XML 報告封裝格式，將掃描輸入、主機資訊與完整評估結果打包歸檔，供後續稽核留存。 |
| **ComplianceAsCode / SSG (`scap-security-guide`)** | 開源社群專案（`ComplianceAsCode/content`，`v0.1.83`，BSD-3-Clause 授權），將人工撰寫的 **YAML**（人類易讀的結構化組態格式）安全規則編譯成 **SCAP DataStream**（`*-ds.xml`，將 XCCDF 檢查清單、OVAL 檢測與 CPE 平台規則打包的單一獨立 XML 封裝檔）、**Ansible Playbook** 與 **Bash** 修復腳本。 |
| **JRE (Java Runtime Environment)** | 執行 Java 桌面應用程式所需的執行環境，**CIS-CAT Lite** 依賴 JRE 8 以上版本。 |
| **RPM / DEB** | Linux 原生套件格式：**RPM** 用於 RHEL、Rocky Linux、AlmaLinux、Fedora 與 SUSE；**DEB** 用於 Ubuntu 與 Debian。 |
| **Ansible Playbook** | **Ansible**（無代理程式的伺服器組態管理工具）使用的**冪等性**（Idempotent，可重複執行多次而不破壞已設定狀態）YAML 自動化腳本，可由 OpenSCAP 掃描結果直接匯出，用來批次強化伺服器組態。 |

### Kubernetes 稽核術語

| 名詞 / 縮寫 | 白話解釋 |
| :--- | :--- |
| **Control Plane（控制平面）** | Kubernetes 叢集的大腦，包含 **API Server**（`kube-apiserver`，處理所有叢集請求）、**Controller Manager**（`kube-controller-manager`，持續協調叢集狀態）、**Scheduler**（`kube-scheduler`，將 Pod 指派至節點）與分散式鍵值資料庫 **`etcd`**。 |
| **Worker Node 與 `kubelet`** | **Worker Node** 是實際執行應用程式 Pod 的工作節點；每個節點上執行的 **`kubelet`** 則是負責向控制平面註冊、啟動容器並落實 Pod 規格的核心代理程式。 |
| **RBAC (Role-Based Access Control)** | Kubernetes 的權限控管機制，決定誰（`User`、`Group`、`ServiceAccount`）能對哪些資源執行何種操作（`get`、`list`、`create`、`delete`）。 |
| **DaemonSet vs. Job / CronJob** | **DaemonSet** 會在每個節點常駐執行一個 Pod；**Job** 則是執行一次任務後即結束（**CronJob** 為定時觸發）。`kube-bench` 通常以 **Job** 部署，避免長期佔用叢集運算資源。 |
| **`hostPID: true`** | 讓容器共享底層 Linux 主機的行程命名空間（Process Namespace），使 `kube-bench` 能檢查正在執行的 `kubelet` 與控制平面元件啟動參數。 |
| **託管式 Kubernetes 控制平面盲區** | 在 **Amazon EKS**、**Google GKE** 與 **Azure AKS** 等託管服務中，控制平面（`apiserver`、`etcd`、`scheduler`）由雲端廠商全權託管與隔離，使用者**無法 SSH 或讀取主節點檔案系統**——因此 `kube-bench` 只能針對你管理的 **Worker Nodes** 執行掃描（透過 `eks-1.8.0`、`gke-1.9.0`、`aks-1.8` 等專用基準）。 |

---

## 2. 方案一：CIS-CAT Lite（官方 CIS 圖形介面基準）

**CIS-CAT Lite** 是 CIS 官方推出的免費入門評估工具，透過 Java 桌面應用程式 **`Assessor-GUI`**（需安裝 **JRE 8+**）執行官方基準掃描。

### 優勢與明確限制

- **官方 1–100 合規分數**：直接輸出帶有 1–100 總分與詳細通過率的官方 HTML / CSV 報告。
- **零規則誤差**：由 CIS 官方直接打包，條文描述與計分邏輯與 CIS Benchmark PDF 完全一致。
- **與 CIS-CAT Pro 的關鍵落差**：
  - **支援標的極少且固定**：僅涵蓋少數指定標的（如 **Windows 10/11**、**macOS**、**Ubuntu** 與 **Google Chrome**）——不支援 RHEL、Rocky、AlmaLinux、Kubernetes 或雲端基準。
  - **僅限 GUI、無法自動化**：沒有 CLI 模式，無法排程定時掃描、整合 CI/CD 或透過 SSH 批次掃描遠端機群。
  - **無自動修復**：只會告訴你哪裡沒過，不會產生 Bash 或 Ansible 修復腳本。
  - **僅限非商業使用**：授權條款明確限定個人、教育或非商業評估使用；商業生產環境必須購買 **CIS-CAT Pro** 或 CIS SecureSuite 會籍。

<figure class="mfig">
  <img src="/images/cis-scanners/cis-cat-comparison.avif" alt="CIS 官方發布的 CIS-CAT Lite 與 CIS-CAT Pro 功能比較表" loading="lazy" />
  <figcaption>圖 2 — CIS 官方公布的 CIS-CAT Lite（非商業單機 GUI、有限基準）與 CIS-CAT Pro（支援 CLI 自動化、完整基準庫與遠端掃描）功能對照表。來源：<a href="https://www.cisecurity.org/cybersecurity-tools/cis-cat-pro" target="_blank" rel="noopener noreferrer">CIS-CAT Pro — Center for Internet Security</a>。</figcaption>
</figure>

---

## 3. 方案二：OpenSCAP (`oscap`) + ComplianceAsCode (`scap-security-guide`)

針對 Linux 伺服器、虛擬機與不可變黃金映像檔（Golden Images），業界最主流的免費自動化組合是 **OpenSCAP**（`oscap`，`v1.4.6`，2026-10-22 發布，`LGPL-2.1-or-later`）搭配 **ComplianceAsCode / SCAP Security Guide**（`scap-security-guide`，`v0.1.83`，2026-11-27 發布，`BSD-3-Clause`）。

與 CIS-CAT Lite 不同，**`oscap` 是原生 C 語言執行檔，完全不需要 Java**，可直接透過各發行版的 **RPM** 或 **DEB** 套件庫安裝，支援 **RHEL、Rocky Linux、AlmaLinux、Ubuntu、Debian 與 SUSE**。

<figure class="mfig">
  <img src="/images/cis-scanners/complianceascode-build-schema.avif" alt="ComplianceAsCode 建置管線架構圖：將 YAML 安全規則編譯為 SCAP DataStream、Ansible Playbook 與 Bash 腳本" loading="lazy" />
  <figcaption>圖 3 — ComplianceAsCode / SCAP Security Guide 建置管線：將社群維護的 YAML 規則與 OVAL 檢查編譯為 SCAP DataStream（<code>*-ds.xml</code>）、Ansible Playbook 與 Bash 修復腳本。來源：<a href="https://github.com/ComplianceAsCode/content" target="_blank" rel="noopener noreferrer">ComplianceAsCode/content</a>。</figcaption>
</figure>

### 步驟 1：安裝 `openscap` 與 `scap-security-guide`

```bash
# RHEL 9 / Rocky Linux 9 / AlmaLinux 9
sudo dnf install -y openscap-scanner scap-security-guide

# Ubuntu / Debian
sudo apt-get update && sudo apt-get install -y libopenscap8 ssg-base ssg-debderived
```

### 步驟 2：查詢 DataStream 內建的 CIS Profile

```bash
oscap info /usr/share/xml/scap/ssg/content/ssg-rhel9-ds.xml
```

從輸出中找出對應的 Profile ID，例如 `xccdf_org.ssgproject.content_profile_cis_level1_server` 或 `xccdf_org.ssgproject.content_profile_cis`。（Ubuntu 22.04/24.04 請改用 `/usr/share/xml/scap/ssg/content/ssg-ubuntu2204-ds.xml` 或 `ssg-ubuntu2404-ds.xml`。）

### 步驟 3：執行唯讀稽核並匯出 HTML 報告

```bash
sudo oscap xccdf eval \
  --profile xccdf_org.ssgproject.content_profile_cis_level1_server \
  --results scan-results.xml \
  --report report.html \
  /usr/share/xml/scap/ssg/content/ssg-rhel9-ds.xml
```

<figure class="mfig">
  <img src="/images/cis-scanners/openscap-report-sample.avif" alt="OpenSCAP HTML 評估報告範例，顯示合規分數、規則通過與失敗統計及風險等級篩選" loading="lazy" />
  <figcaption>圖 4 — 透過 <code>oscap xccdf eval --report report.html</code> 產出的 OpenSCAP HTML 評估報告範例，清楚呈現總體通過率、嚴重度分布與單條規則修復說明。來源：<a href="https://www.open-scap.org/" target="_blank" rel="noopener noreferrer">OpenSCAP</a>。</figcaption>
</figure>

### 步驟 4：產生修復腳本（先審查、再套用）

千萬別在線上主機直接盲目加上 `--remediate` 修改系統設定。建議根據 `scan-results.xml` 匯出 **Ansible Playbook** 或 **Bash** 腳本，交由團隊在 Git 審查差異後再執行：

```bash
# 依據失敗項目產生 Ansible Playbook
oscap xccdf generate fix \
  --fix-type ansible \
  --result-id "" \
  --output cis-remediation.yml \
  scan-results.xml

# 或產生獨立 Bash 修復腳本
oscap xccdf generate fix \
  --fix-type bash \
  --result-id "" \
  --output cis-remediation.sh \
  scan-results.xml
```

> [!WARNING]
> **社群維護 CIS 對應注意事項**：ComplianceAsCode（`scap-security-guide`）是由社群以 BSD-3-Clause 維護的開源專案，**並非** CIS 官方認證產品。雖然其 CIS Profile 高度貼近官方基準，但規則覆蓋率有時會略微落後最新一版的 CIS PDF 小改版，且在部分衍生發行版上可能非 1:1 完全對應。套用修復腳本前務必在測試環境驗證。

---

## 4. 方案三：Aqua Security `kube-bench`（Kubernetes CIS 稽核）

**`kube-bench`**（`v0.17.0`，2026-11-30 發布，`Apache-2.0`）是 Aqua Security 專為 **CIS Kubernetes Benchmark** 打造的開源 **Go** 工具與容器映像檔。

為什麼 OpenSCAP 無法取代 `kube-bench`？因為 OpenSCAP 檢查的是**底層 Linux 檔案與套件**，而 `kube-bench` 檢查的是 **Kubernetes 元件啟動參數、Static Pod Manifest 權限、`kubelet` 設定與 `etcd` 組態**——且能自動偵測叢集的 Kubernetes 版本與節點角色（Control Plane 或 Worker）。

### 在自建叢集以 Kubernetes `Job` 執行

```bash
# 部署標準 kube-bench Job（執行完畢即退出）
kubectl apply -f https://raw.githubusercontent.com/aquasecurity/kube-bench/main/job.yaml

# 等待 Pod 完成並檢視稽核報告
kubectl get pods -l app=kube-bench
kubectl logs job/kube-bench
```

### 直接透過 Docker / `containerd` 在節點執行

```bash
docker run --pid=host \
  -v /etc:/etc:ro \
  -v /var:/var:ro \
  -t docker.io/aquasec/kube-bench:latest
```

請留意 `--pid=host`（對應 Kubernetes 的 `hostPID: true`）以及唯讀掛載 `/etc` 與 `/var`：無論透過 Docker 或 **`containerd`**（業界標準容器執行時期）執行，`kube-bench` 都需要讀取主機行程表上的 `kube-apiserver` / `kubelet` 啟動參數，並檢查 **Static Pod Manifest**（節點上由 `kubelet` 直接執行的靜態 YAML 設定檔）與憑證權限。

### 託管式 Kubernetes：EKS、GKE 與 AKS

在託管式叢集上，雲端廠商隔離了控制平面，因此 `kube-bench` 提供專屬 Job Manifest 與 `--benchmark` 參數，專門稽核 **Worker Nodes** 與雲端供應商特定項目：

```bash
# Amazon EKS（套用 EKS 專用 Job）
kubectl apply -f https://raw.githubusercontent.com/aquasecurity/kube-bench/main/job-eks.yaml

# 或於 CLI 明確指定雲端供應商基準：
kube-bench run --benchmark eks-1.8.0   # Amazon EKS
kube-bench run --benchmark gke-1.9.0   # Google GKE
kube-bench run --benchmark aks-1.8     # Azure AKS
```

<figure class="mfig">
  <img src="/images/cis-scanners/kube-bench-output.avif" alt="kube-bench 終端機輸出畫面截圖，呈現 Kubernetes CIS Benchmark 的 PASS、FAIL、WARN 與 INFO 檢查結果" loading="lazy" />
  <figcaption>圖 5 — <code>kube-bench</code> 官方終端機輸出範例，條列 <code>[PASS]</code>、<code>[FAIL]</code>、<code>[WARN]</code> 與 <code>[INFO]</code> 檢查結果及對應修復指令。來源：<a href="https://github.com/aquasecurity/kube-bench" target="_blank" rel="noopener noreferrer">aquasecurity/kube-bench</a>。</figcaption>
</figure>

### 解讀 `kube-bench` 輸出標籤

- **`[PASS]`**：自動化檢查通過，符合 CIS Kubernetes Benchmark 要求。
- **`[FAIL]`**：自動化檢查失敗——報告下方會附上具體的修復步驟與參數建議。
- **`[WARN]`**：無法單靠腳本自動判定，需**人工複核**（例如 RBAC 權限設計或 **NetworkPolicy**——Pod 對 Pod 的網路防火牆規則——涵蓋範圍）。
- **`[INFO]`**：純資訊提示或架構備註（常見於非計分項目或雲端託管環境的說明）。

---

## 5. 全展開規格對照：CIS-CAT Lite vs. OpenSCAP + SSG vs. kube-bench

<div class="mfig-lead">
  <div class="mfig-lead-head">
    <p class="mfig-lead-kicker">AT-A-GLANCE ARCHITECTURE MATRIX</p>
    <h3 class="mfig-lead-title">三大免費 CIS 工具的定位分工</h3>
    <p class="mfig-lead-sub">三套工具各自守護不同基礎設施層級，彼此互補而非互相取代。</p>
  </div>
  <div class="mfig-lead-grid">
    <div class="mfig-card">
      <div class="mfig-tag">單機桌面 / 入門</div>
      <h4>CIS-CAT Lite</h4>
      <p>官方 Java GUI（<code>Assessor-GUI</code>，JRE 8+），提供少數固定標的之 1–100 分數。無 CLI、無修復功能，僅限非商業使用。</p>
      <div class="mfig-meta">標的：WIN / MAC / UBUNTU / CHROME</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-tag">LINUX OS 與 CI/CD</div>
      <h4>OpenSCAP + SSG</h4>
      <p>原生 C 掃描器（<code>oscap</code>）+ <code>scap-security-guide</code>。自動化掃描 RHEL、Rocky、Alma、Ubuntu、Debian 與 SUSE，並產生 Ansible/Bash 修復檔。</p>
      <div class="mfig-meta">標的：LINUX VM 與黃金映像檔</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-tag">KUBERNETES 叢集</div>
      <h4>Aqua kube-bench</h4>
      <p>Go 執行檔 / K8s <code>Job</code>，專責稽核 Control Plane、<code>etcd</code>、<code>kubelet</code> 與 Worker Node，並支援 EKS、GKE 與 AKS 節點基準。</p>
      <div class="mfig-meta">標的：自建與雲端託管 K8S</div>
    </div>
  </div>
  <p class="mfig-lead-note"><b>全棧防禦原則：</b>在生產環境的 Kubernetes 叢集中，應以 <b>OpenSCAP</b> 強化底層 Linux 節點映像檔，再以 <b>kube-bench</b> 持續稽核 Kubernetes 編排層。</p>
</div>

| 比較維度 | CIS-CAT Lite | OpenSCAP (`oscap`) + ComplianceAsCode (`SSG`) | Aqua `kube-bench` |
| :--- | :--- | :--- | :--- |
| **目標層級** | 桌面與少數固定 OS（Windows、macOS、Ubuntu、Chrome） | Linux 作業系統層（RHEL、Rocky、Alma、Ubuntu、Debian、SUSE） | Kubernetes 層（Control Plane、`etcd`、`kubelet`、Worker Node） |
| **授權與商業使用** | 專有授權；**僅限非商業用途** | 開源（`LGPL-2.1-or-later` + `BSD-3-Clause`）；**可商業使用** | 開源（`Apache-2.0`）；**可商業使用** |
| **執行環境與安裝** | Java **JRE 8+** GUI（`Assessor-GUI`） | 透過 `dnf` / `apt` 安裝原生 C 執行檔（免 Java） | 單一 **Go** 執行檔、容器映像或 K8s `Job` |
| **自動化與 CI/CD** | 無（僅限 GUI；CLI 需購買 CIS-CAT Pro） | 完整 CLI（`oscap xccdf eval`），支援 XML/ARF/HTML 匯出 | 完整 CLI 與 K8s `Job` / `CronJob`，支援 JSON / **JUnit**（CI 管線常用的 XML 測試報告格式） / **ASFF**（AWS Security Finding Format，AWS 安全發現格式）匯出 |
| **自動修復能力** | 無 | 可產生 **Ansible Playbook** 與 **Bash** 腳本（亦支援 `--remediate`） | 提供修復指令建議，不主動修改節點設定 |
| **託管 K8s 支援** | 不支援 | 僅能稽核底層 Linux 節點 OS | 內建 **EKS**、**GKE**、**AKS** Worker Node 專用 `--benchmark` |
| **最佳適用場景** | 在單一工作站體驗官方 CIS 計分機制 | Linux 機群、黃金 **AMI**（Amazon Machine Image，AWS 的虛擬機映像範本格式）與 CI/CD 映像檔強化 | 自建 Kubernetes 與雲端託管 K8s 節點池合規稽核 |

---

## 6. 實戰選型指南：「我該選哪一套？」

<figure class="mfig">
  <img src="/images/cis-scanners/openscap-kubebench-workflow.zh-hant.avif" alt="實戰選型決策與全棧防禦工作流程圖：結合 OpenSCAP 強化 Linux 節點作業系統與 kube-bench 稽核 Kubernetes 叢集" loading="lazy" />
  <figcaption>圖 6 — 實戰選型決策與全棧防禦工作流程：將 OpenSCAP（Linux 主機層）與 kube-bench（Kubernetes 編排層）組合成完整防線。</figcaption>
</figure>

1. **單一工作站或想學習官方 CIS 計分方式 → 選 CIS-CAT Lite。**
   如果你只想在 Windows 11、macOS 或 Ubuntu 筆電上體驗 CIS 官方的評分邏輯，不想撰寫任何 YAML 或 CLI 指令，`Assessor-GUI` 是最快的非商業起點。
2. **Linux 虛擬機、實體機、黃金映像檔或 CI/CD 強化 → 選 OpenSCAP + ComplianceAsCode。**
   安裝 `openscap-scanner` 與 `scap-security-guide`，在 **Packer**（自動化虛擬機與黃金映像檔建置工具）或 CI 管線中針對 `cis_level1_server` 執行 `oscap xccdf eval`，保留 `report.html` 作為稽核證據，並匯出 `cis-remediation.yml` 交由 Git 審查後透過 Ansible 推進生產環境。
3. **自建 Kubernetes 或 EKS / GKE / AKS 節點池 → 選 `kube-bench`（並搭配 OpenSCAP）。**
   以 Kubernetes `Job`（或定時 `CronJob`）執行 `kube-bench` 持續驗證 `kubelet` 與叢集設定；同時別忘了在託管叢集中，`kube-bench` 負責**工作節點的 Kubernetes 層**，而底層的 **Linux 作業系統層** 仍須交給 **OpenSCAP** 把關，兩者並用才能達成從核心到叢集的零授權費全棧合規。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://learn.cisecurity.org/cis-cat-lite" target="_blank" rel="noopener noreferrer">CIS-CAT Lite</a> · <a href="https://www.cisecurity.org/cybersecurity-tools/cis-cat-pro" target="_blank" rel="noopener noreferrer">CIS-CAT Pro</a> · <a href="https://www.open-scap.org/" target="_blank" rel="noopener noreferrer">OpenSCAP</a> · <a href="https://github.com/OpenSCAP/openscap" target="_blank" rel="noopener noreferrer">OpenSCAP GitHub (<code>v1.4.6</code>)</a> · <a href="https://github.com/ComplianceAsCode/content" target="_blank" rel="noopener noreferrer">ComplianceAsCode/content (<code>v0.1.83</code>)</a> · <a href="https://github.com/aquasecurity/kube-bench" target="_blank" rel="noopener noreferrer">aquasecurity/kube-bench (<code>v0.17.0</code>)</a> · <a href="https://aquasecurity.github.io/kube-bench/latest/" target="_blank" rel="noopener noreferrer">kube-bench 文件</a></p>
