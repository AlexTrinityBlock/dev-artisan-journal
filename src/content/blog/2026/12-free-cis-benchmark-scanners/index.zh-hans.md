---
title: "Linux 与 Kubernetes 免费 CIS Benchmark 扫描方案对比：CIS-CAT Lite、OpenSCAP + ComplianceAsCode 与 kube-bench"
description: "全面对比 Linux 主机与 Kubernetes 集群三大免费 CIS Benchmark 审计工具：CIS-CAT Lite、OpenSCAP 配合 ComplianceAsCode (SSG) 与 Aqua Security kube-bench，包含通俗术语解析、实战命令、RWD 对比表及托管集群盲区说明。"
pubDate: 2026-12-13T16:00:00+01:00
category: "Security"
tags: ["CIS Benchmarks", "OpenSCAP", "ComplianceAsCode", "kube-bench", "CIS-CAT Lite", "Linux Hardening", "Kubernetes Security", "SCAP"]
keywords: ["免费 CIS 扫描工具", "CIS-CAT Lite OpenSCAP 对比", "OpenSCAP ComplianceAsCode", "scap-security-guide", "kube-bench EKS GKE AKS", "CIS Level 1 Level 2", "oscap xccdf eval", "Kubernetes CIS Benchmark", "Linux 安全加固"]
featured: false
author: "Alex.Hsiao"
readTime: "阅读时间约 9 分钟"
cardImage: ./cover.webp
cardImageAlt: "Linux 与 Kubernetes 免费 CIS Benchmark 扫描方案对比专题封面：CIS-CAT Lite、OpenSCAP 配合 ComplianceAsCode 与 Aqua kube-bench"
---

# Linux 与 Kubernetes 免费 CIS Benchmark 扫描方案对比：CIS-CAT Lite、OpenSCAP + ComplianceAsCode 与 kube-bench

按照 **CIS Benchmarks**（Center for Internet Security 安全配置基准）加固 Linux 服务器与 Kubernetes 集群，并不一定要采购昂贵的商业合规平台。不过，选择免费工具的关键在于先明确**“你要审计哪一层”**以及**“是否需要 CLI（Command-Line Interface，命令行界面，用于脚本和自动化流程）”**：**CIS-CAT Lite** 提供官方 **GUI**（Graphical User Interface，图形用户界面，即点选式桌面窗口）和 1–100 分数，适合单机桌面或入门学习；**OpenSCAP (`oscap`)** 配合 **ComplianceAsCode (`scap-security-guide`)** 专注于 Linux 操作系统层的自动化扫描与 **CI/CD**（Continuous Integration / Continuous Delivery，持续集成与持续交付，即自动化构建、测试与部署流水线）修复脚本生成；而 **Aqua Security 的 `kube-bench`** 则负责检查 Kubernetes Control Plane、`kubelet` 与 Worker Node——包括云端托管 Kubernetes 服务 **Amazon EKS**（Elastic Kubernetes Service）、**Google GKE**（Google Kubernetes Engine）和 **Azure AKS**（Azure Kubernetes Service）节点池。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://learn.cisecurity.org/cis-cat-lite" target="_blank" rel="noopener noreferrer">CIS-CAT Lite (Center for Internet Security)</a> · <a href="https://www.cisecurity.org/cybersecurity-tools/cis-cat-pro" target="_blank" rel="noopener noreferrer">CIS-CAT Pro 功能对比</a> · <a href="https://www.open-scap.org/" target="_blank" rel="noopener noreferrer">OpenSCAP 官方网站</a> · <a href="https://github.com/OpenSCAP/openscap" target="_blank" rel="noopener noreferrer">OpenSCAP GitHub (<code>v1.4.6</code>)</a> · <a href="https://github.com/ComplianceAsCode/content" target="_blank" rel="noopener noreferrer">ComplianceAsCode / SSG (<code>v0.1.83</code>)</a> · <a href="https://github.com/aquasecurity/kube-bench" target="_blank" rel="noopener noreferrer">Aqua Security kube-bench (<code>v0.17.0</code>)</a> · <a href="https://aquasecurity.github.io/kube-bench/latest/" target="_blank" rel="noopener noreferrer">kube-bench 官方文档</a></p>

<figure class="mfig">
  <img src="/images/cis-scanners/cis-linux-k8s-landscape.zh-hans.avif" alt="CIS-CAT Lite、OpenSCAP 配合 ComplianceAsCode 与 kube-bench 在桌面主机、Linux 服务器与 Kubernetes 集群的覆盖范围架构图" loading="lazy" />
  <figcaption>图 1 — 三大免费 CIS Benchmark 扫描工具的架构覆盖地图：从单机工作站、Linux 服务器集群到自建与托管 Kubernetes 集群。</figcaption>
</figure>

---

## 1. 通俗术语速查：CIS、SCAP 与 Kubernetes 核心概念

合规与安全加固领域充满缩写。在运行第一条扫描命令之前，先把这些核心术语一次讲清楚：

### CIS Benchmark 与 Profile 术语

| 术语 / 缩写 | 通俗解释 |
| :--- | :--- |
| **CIS (Center for Internet Security)** | 非营利网络安全组织，发布跨平台、厂商中立的 **CIS Benchmarks**——针对操作系统、云平台、容器和 Kubernetes 的标准化安全配置检查清单。 |
| **Profile Level 1** | **实用基础基线**：在不影响正常生产业务运行与运维灵活性的前提下，有效收敛攻击面。绝大多数服务器和集群都应从 Level 1 起步。 |
| **Profile Level 2** | **纵深防御（更严格）基线**：适用于高敏感或强监管环境。Level 2 会禁用部分便利功能、收紧内核与网络 **sysctls**（Linux 内核运行时参数），未经测试直接套用可能影响现有业务。 |
| **Server vs. Workstation** | CIS 按主机角色区分基线：**Server** 面向无头（Headless）生产服务器（如 SSH 加固、最小化软件包、**`auditd`**——Linux 内核审计日志守护进程）；**Workstation** 面向交互式桌面电脑（锁屏策略、外接介质与浏览器管控）。 |

### SCAP 与 Linux 生态术语

| 术语 / 缩写 | 通俗解释 |
| :--- | :--- |
| **SCAP (Security Content Automation Protocol)** | 美国 **NIST**（National Institute of Standards and Technology，国家标准与技术研究院）制定的开放式安全自动化标准协议，使扫描器能够直接读取 XML 格式的安全检查清单并自动比对系统状态，取代人工逐条核对。 |
| **XCCDF (Extensible Configuration Checklist Description Format)** | SCAP 中的**检查清单结构格式**：定义了 Profile（如 Level 1 Server）、每条规则的描述、严重级别和修复建议。 |
| **OVAL (Open Vulnerability and Assessment Language)** | SCAP 中的**底层状态检查语言**：定义具体的机器检查逻辑（如文件权限、`/etc/sysctl.conf` 参数、已安装软件包、systemd 服务状态），返回 `pass` 或 `fail`。 |
| **CPE (Common Platform Enumeration)** | 标准化平台标识名称（如 `cpe:/o:redhat:enterprise_linux:9`），确保扫描器只对匹配的操作系统版本执行规则。 |
| **CCE (Common Configuration Enumeration)** | 赋予特定配置规则的唯一编号（如 `CCE-83400-2`），便于跨工具或接入 **SIEM**（Security Information and Event Management，安全信息与事件管理，即集中式安全日志与告警平台）进行长期合规追踪。 |
| **ARF (Asset Reporting Format)** | 标准化 XML 报告封装格式，将扫描输入、主机信息与完整评估结果打包归档，供后续审计留存。 |
| **ComplianceAsCode / SSG (`scap-security-guide`)** | 开源社区项目（`ComplianceAsCode/content`，`v0.1.83`，BSD-3-Clause 协议），将人工编写的 **YAML**（人类可读的结构化配置格式）安全规则编译成 **SCAP DataStream**（`*-ds.xml`，将 XCCDF 检查清单、OVAL 检测与 CPE 平台规则打包的单一独立 XML 封装文件）、**Ansible Playbook** 和 **Bash** 修复脚本。 |
| **JRE (Java Runtime Environment)** | 运行 Java 桌面应用程序所需的运行环境，**CIS-CAT Lite** 依赖 JRE 8 及以上版本。 |
| **RPM / DEB** | Linux 原生软件包格式：**RPM** 用于 RHEL、Rocky Linux、AlmaLinux、Fedora 与 SUSE；**DEB** 用于 Ubuntu 与 Debian。 |
| **Ansible Playbook** | **Ansible**（无代理的服务器配置管理工具）使用的**幂等性**（Idempotent，可重复运行多次而不破坏已配置状态）YAML 自动化剧本，可由 OpenSCAP 扫描结果直接导出，用于批量加固服务器配置。 |

### Kubernetes 审计术语

| 术语 / 缩写 | 通俗解释 |
| :--- | :--- |
| **Control Plane（控制平面）** | Kubernetes 集群的大脑，包括 **API Server**（`kube-apiserver`，处理所有集群请求）、**Controller Manager**（`kube-controller-manager`，持续协调集群状态）、**Scheduler**（`kube-scheduler`，将 Pod 调度到节点）和分布式键值数据库 **`etcd`**。 |
| **Worker Node 与 `kubelet`** | **Worker Node** 是实际运行业务 Pod 的工作节点；每个节点上运行的 **`kubelet`** 负责向控制平面注册、启动容器并落实 Pod 规约。 |
| **RBAC (Role-Based Access Control)** | Kubernetes 的权限控制机制，决定谁（`User`、`Group`、`ServiceAccount`）能对哪些资源执行何种操作（`get`、`list`、`create`、`delete`）。 |
| **DaemonSet vs. Job / CronJob** | **DaemonSet** 会在每个节点常驻运行一个 Pod；**Job** 则是运行一次任务后退出（**CronJob** 为定时触发）。`kube-bench` 通常以 **Job** 部署，避免长期占用集群算力与内存。 |
| **`hostPID: true`** | 让容器共享底层 Linux 主机的进程命名空间（Process Namespace），使 `kube-bench` 能够检查正在运行的 `kubelet` 和控制平面组件启动参数。 |
| **托管式 Kubernetes 控制平面盲区** | 在 **Amazon EKS**、**Google GKE** 和 **Azure AKS** 等托管服务中，控制平面（`apiserver`、`etcd`、`scheduler`）由云厂商全权托管并隔离，用户**无法 SSH 或读取主节点文件系统**——因此 `kube-bench` 只能审计你管理的 **Worker Nodes**（通过 `eks-1.8.0`、`gke-1.9.0`、`aks-1.8` 等专用基线）。 |

---

## 2. 方案一：CIS-CAT Lite（官方 CIS 图形界面基线）

**CIS-CAT Lite** 是 CIS 官方提供的免费入门评估工具，通过 Java 桌面应用 **`Assessor-GUI`**（需安装 **JRE 8+**）运行官方基线扫描。

### 优势与明确限制

- **官方 1–100 合规分数**：直接输出带 1–100 总分和详细通过率的官方 HTML / CSV 报告。
- **零规则偏差**：由 CIS 官方直接打包，条文描述和计分逻辑与 CIS Benchmark PDF 完全一致。
- **与 CIS-CAT Pro 的核心差距**：
  - **支持目标极少且固定**：仅覆盖少数指定目标（如 **Windows 10/11**、**macOS**、**Ubuntu** 和 **Google Chrome**）——不支持 RHEL、Rocky、AlmaLinux、Kubernetes 或云平台基线。
  - **仅限 GUI、无法自动化**：没有 CLI 模式，无法定时调度、集成 CI/CD 或通过 SSH 批量扫描远程主机群。
  - **无自动修复**：只报告哪项未通过，不会生成 Bash 或 Ansible 修复脚本。
  - **仅限非商业使用**：授权协议明确限定个人、教育或非商业评估使用；商业生产环境必须采购 **CIS-CAT Pro** 或 CIS SecureSuite 会员。

<figure class="mfig">
  <img src="/images/cis-scanners/cis-cat-comparison.avif" alt="CIS 官方发布的 CIS-CAT Lite 与 CIS-CAT Pro 功能对比表" loading="lazy" />
  <figcaption>图 2 — CIS 官方公布的 CIS-CAT Lite（非商业单机 GUI、有限基线）与 CIS-CAT Pro（支持 CLI 自动化、完整基线库与远程扫描）功能对比表。来源：<a href="https://www.cisecurity.org/cybersecurity-tools/cis-cat-pro" target="_blank" rel="noopener noreferrer">CIS-CAT Pro — Center for Internet Security</a>。</figcaption>
</figure>

---

## 3. 方案二：OpenSCAP (`oscap`) + ComplianceAsCode (`scap-security-guide`)

针对 Linux 服务器、虚拟机以及不可变黄金镜像（Golden Images），业界最主流的免费自动化组合是 **OpenSCAP**（`oscap`，`v1.4.6`，2026-10-22 发布，`LGPL-2.1-or-later`）配合 **ComplianceAsCode / SCAP Security Guide**（`scap-security-guide`，`v0.1.83`，2026-11-27 发布，`BSD-3-Clause`）。

与 CIS-CAT Lite 不同，**`oscap` 是原生 C 语言可执行文件，完全不依赖 Java**，可直接通过各发行版的 **RPM** 或 **DEB** 软件源安装，支持 **RHEL、Rocky Linux、AlmaLinux、Ubuntu、Debian 与 SUSE**。

<figure class="mfig">
  <img src="/images/cis-scanners/complianceascode-build-schema.avif" alt="ComplianceAsCode 构建流水线架构图：将 YAML 安全规则编译为 SCAP DataStream、Ansible Playbook 与 Bash 脚本" loading="lazy" />
  <figcaption>图 3 — ComplianceAsCode / SCAP Security Guide 构建流水线：将社区维护的 YAML 规则与 OVAL 检查编译为 SCAP DataStream（<code>*-ds.xml</code>）、Ansible Playbook 与 Bash 修复脚本。来源：<a href="https://github.com/ComplianceAsCode/content" target="_blank" rel="noopener noreferrer">ComplianceAsCode/content</a>。</figcaption>
</figure>

### 步骤 1：安装 `openscap` 与 `scap-security-guide`

```bash
# RHEL 9 / Rocky Linux 9 / AlmaLinux 9
sudo dnf install -y openscap-scanner scap-security-guide

# Ubuntu / Debian
sudo apt-get update && sudo apt-get install -y libopenscap8 ssg-base ssg-debderived
```

### 步骤 2：查看 DataStream 内置的 CIS Profile

```bash
oscap info /usr/share/xml/scap/ssg/content/ssg-rhel9-ds.xml
```

从输出中找到对应的 Profile ID，例如 `xccdf_org.ssgproject.content_profile_cis_level1_server` 或 `xccdf_org.ssgproject.content_profile_cis`。（Ubuntu 22.04/24.04 请改用 `/usr/share/xml/scap/ssg/content/ssg-ubuntu2204-ds.xml` 或 `ssg-ubuntu2404-ds.xml`。）

### 步骤 3：执行只读审计并导出 HTML 报告

```bash
sudo oscap xccdf eval \
  --profile xccdf_org.ssgproject.content_profile_cis_level1_server \
  --results scan-results.xml \
  --report report.html \
  /usr/share/xml/scap/ssg/content/ssg-rhel9-ds.xml
```

<figure class="mfig">
  <img src="/images/cis-scanners/openscap-report-sample.avif" alt="OpenSCAP HTML 评估报告示例，展示合规分数、规则通过与失败统计及风险级别筛选" loading="lazy" />
  <figcaption>图 4 — 通过 <code>oscap xccdf eval --report report.html</code> 生成的 OpenSCAP HTML 评估报告示例，清晰展示总体通过率、严重程度分布与单条规则修复说明。来源：<a href="https://www.open-scap.org/" target="_blank" rel="noopener noreferrer">OpenSCAP</a>。</figcaption>
</figure>

### 步骤 4：生成修复脚本（先评审、再应用）

切勿在线上主机直接盲目加上 `--remediate` 修改系统配置。建议根据 `scan-results.xml` 导出 **Ansible Playbook** 或 **Bash** 脚本，经团队在 Git 中评审变更后再执行：

```bash
# 基于失败项生成 Ansible Playbook
oscap xccdf generate fix \
  --fix-type ansible \
  --result-id "" \
  --output cis-remediation.yml \
  scan-results.xml

# 或生成独立 Bash 修复脚本
oscap xccdf generate fix \
  --fix-type bash \
  --result-id "" \
  --output cis-remediation.sh \
  scan-results.xml
```

> [!WARNING]
> **社区维护 CIS 映射注意事项**：ComplianceAsCode（`scap-security-guide`）是由社区以 BSD-3-Clause 协议维护的开源项目，**并非** CIS 官方认证产品。尽管其 CIS Profile 高度贴近官方基线，但规则覆盖率有时会略微滞后于最新一版的 CIS PDF 小版本更新，且在部分衍生发行版上可能并非 1:1 完全对应。应用修复脚本前务必在测试环境验证。

---

## 4. 方案三：Aqua Security `kube-bench`（Kubernetes CIS 审计）

**`kube-bench`**（`v0.17.0`，2026-11-30 发布，`Apache-2.0`）是 Aqua Security 专为 **CIS Kubernetes Benchmark** 打造的开源 **Go** 工具与容器镜像。

为什么 OpenSCAP 无法替代 `kube-bench`？因为 OpenSCAP 检查的是**底层 Linux 文件与软件包**，而 `kube-bench` 检查的是 **Kubernetes 组件启动参数、Static Pod Manifest 权限、`kubelet` 配置与 `etcd` 状态**——并能自动识别集群的 Kubernetes 版本和节点角色（Control Plane 或 Worker）。

### 在自建集群以 Kubernetes `Job` 运行

```bash
# 部署标准 kube-bench Job（运行完成后即退出）
kubectl apply -f https://raw.githubusercontent.com/aquasecurity/kube-bench/main/job.yaml

# 等待 Pod 完成并查看审计报告
kubectl get pods -l app=kube-bench
kubectl logs job/kube-bench
```

### 直接通过 Docker / `containerd` 在节点运行

```bash
docker run --pid=host \
  -v /etc:/etc:ro \
  -v /var:/var:ro \
  -t docker.io/aquasec/kube-bench:latest
```

注意 `--pid=host`（对应 Kubernetes 的 `hostPID: true`）以及只读挂载 `/etc` 和 `/var`：无论通过 Docker 还是 **`containerd`**（行业标准容器运行时）执行，`kube-bench` 都需要读取宿主机进程列表上的 `kube-apiserver` / `kubelet` 启动参数，并检查 **Static Pod Manifest**（节点上由 `kubelet` 直接运行的静态 YAML 配置文件）和证书权限。

### 托管式 Kubernetes：EKS、GKE 与 AKS

在托管式集群上，云厂商隔离了控制平面，因此 `kube-bench` 提供了专用 Job Manifest 与 `--benchmark` 参数，专门审计 **Worker Nodes** 及云厂商特定项：

```bash
# Amazon EKS（应用 EKS 专用 Job）
kubectl apply -f https://raw.githubusercontent.com/aquasecurity/kube-bench/main/job-eks.yaml

# 或在 CLI 中显式指定云厂商基线：
kube-bench run --benchmark eks-1.8.0   # Amazon EKS
kube-bench run --benchmark gke-1.9.0   # Google GKE
kube-bench run --benchmark aks-1.8     # Azure AKS
```

<figure class="mfig">
  <img src="/images/cis-scanners/kube-bench-output.avif" alt="kube-bench 终端输出截图，展示 Kubernetes CIS Benchmark 的 PASS、FAIL、WARN 与 INFO 检查结果" loading="lazy" />
  <figcaption>图 5 — <code>kube-bench</code> 官方终端输出示例，列出 <code>[PASS]</code>、<code>[FAIL]</code>、<code>[WARN]</code> 与 <code>[INFO]</code> 检查结果及对应修复命令。来源：<a href="https://github.com/aquasecurity/kube-bench" target="_blank" rel="noopener noreferrer">aquasecurity/kube-bench</a>。</figcaption>
</figure>

### 解读 `kube-bench` 输出标签

- **`[PASS]`**：自动化检查通过，符合 CIS Kubernetes Benchmark 要求。
- **`[FAIL]`**：自动化检查失败——报告下方会给出具体的修复步骤与参数建议。
- **`[WARN]`**：无法仅靠脚本自动判定，需**人工复核**（例如 RBAC 权限设计或 **NetworkPolicy**——Pod 间网络防火墙规则——覆盖范围）。
- **`[INFO]`**：纯信息提示或架构说明（常见于非计分项或云托管环境的说明）。

---

## 5. 全展开规格对比：CIS-CAT Lite vs. OpenSCAP + SSG vs. kube-bench

<div class="mfig-lead">
  <div class="mfig-lead-head">
    <p class="mfig-lead-kicker">AT-A-GLANCE ARCHITECTURE MATRIX</p>
    <h3 class="mfig-lead-title">三大免费 CIS 工具的定位分工</h3>
    <p class="mfig-lead-sub">三套工具各自守护不同的基础设施层级，彼此互补而非互相替代。</p>
  </div>
  <div class="mfig-lead-grid">
    <div class="mfig-card">
      <div class="mfig-tag">单机桌面 / 入门</div>
      <h4>CIS-CAT Lite</h4>
      <p>官方 Java GUI（<code>Assessor-GUI</code>，JRE 8+），提供少数固定目标的 1–100 分数。无 CLI、无修复功能，仅限非商业使用。</p>
      <div class="mfig-meta">目标：WIN / MAC / UBUNTU / CHROME</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-tag">LINUX OS 与 CI/CD</div>
      <h4>OpenSCAP + SSG</h4>
      <p>原生 C 扫描器（<code>oscap</code>）+ <code>scap-security-guide</code>。自动化扫描 RHEL、Rocky、Alma、Ubuntu、Debian 与 SUSE，并生成 Ansible/Bash 修复文件。</p>
      <div class="mfig-meta">目标：LINUX VM 与黄金镜像</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-tag">KUBERNETES 集群</div>
      <h4>Aqua kube-bench</h4>
      <p>Go 可执行文件 / K8s <code>Job</code>，专职审计 Control Plane、<code>etcd</code>、<code>kubelet</code> 与 Worker Node，支持 EKS、GKE 与 AKS 节点基线。</p>
      <div class="mfig-meta">目标：自建与云托管 K8S</div>
    </div>
  </div>
  <p class="mfig-lead-note"><b>全栈防御原则：</b>在生产环境的 Kubernetes 集群中，应使用 <b>OpenSCAP</b> 加固底层 Linux 节点镜像，再使用 <b>kube-bench</b> 持续审计 Kubernetes 编排层。</p>
</div>

| 对比维度 | CIS-CAT Lite | OpenSCAP (`oscap`) + ComplianceAsCode (`SSG`) | Aqua `kube-bench` |
| :--- | :--- | :--- | :--- |
| **目标层级** | 桌面与少数固定 OS（Windows、macOS、Ubuntu、Chrome） | Linux 操作系统层（RHEL、Rocky、Alma、Ubuntu、Debian、SUSE） | Kubernetes 层（Control Plane、`etcd`、`kubelet`、Worker Node） |
| **协议与商业使用** | 专有协议；**仅限非商业用途** | 开源（`LGPL-2.1-or-later` + `BSD-3-Clause`）；**可商业使用** | 开源（`Apache-2.0`）；**可商业使用** |
| **运行环境与安装** | Java **JRE 8+** GUI（`Assessor-GUI`） | 通过 `dnf` / `apt` 安装原生 C 可执行文件（免 Java） | 单一 **Go** 二进制文件、容器镜像或 K8s `Job` |
| **自动化与 CI/CD** | 无（仅限 GUI；CLI 需购买 CIS-CAT Pro） | 完整 CLI（`oscap xccdf eval`），支持 XML/ARF/HTML 导出 | 完整 CLI 与 K8s `Job` / `CronJob`，支持 JSON / **JUnit**（CI 流水线常用的 XML 测试报告格式） / **ASFF**（AWS Security Finding Format，AWS 安全发现格式）导出 |
| **自动修复能力** | 无 | 可生成 **Ansible Playbook** 与 **Bash** 脚本（亦支持 `--remediate`） | 输出修复命令建议，不主动修改节点配置 |
| **托管 K8s 支持** | 不支持 | 仅能审计底层 Linux 节点 OS | 内置 **EKS**、**GKE**、**AKS** Worker Node 专用 `--benchmark` |
| **最佳适用场景** | 在单台工作站体验官方 CIS 计分机制 | Linux 机群、黄金 **AMI**（Amazon Machine Image，AWS 虚拟机镜像模板格式）与 CI/CD 镜像加固 | 自建 Kubernetes 与云托管 K8s 节点池合规审计 |

---

## 6. 实战选型指南：“我该选哪一套？”

<figure class="mfig">
  <img src="/images/cis-scanners/openscap-kubebench-workflow.zh-hans.avif" alt="实战选型决策与全栈防御工作流程图：结合 OpenSCAP 加固 Linux 节点操作系统与 kube-bench 审计 Kubernetes 集群" loading="lazy" />
  <figcaption>图 6 — 实战选型决策与全栈防御工作流程：将 OpenSCAP（Linux 主机层）与 kube-bench（Kubernetes 编排层）组合成完整防线。</figcaption>
</figure>

1. **单台工作站或想学习官方 CIS 计分方式 → 选 CIS-CAT Lite。**
   如果你只想在 Windows 11、macOS 或 Ubuntu 笔记本上体验 CIS 官方的评分逻辑，不想编写任何 YAML 或 CLI 命令，`Assessor-GUI` 是最快的非商业起点。
2. **Linux 虚拟机、物理机、黄金镜像或 CI/CD 加固 → 选 OpenSCAP + ComplianceAsCode。**
   安装 `openscap-scanner` 与 `scap-security-guide`，在 **Packer**（自动化虚拟机与黄金镜像构建工具）或 CI 流水线中针对 `cis_level1_server` 运行 `oscap xccdf eval`，保留 `report.html` 作为审计留痕，并导出 `cis-remediation.yml` 交由 Git 评审后通过 Ansible 推进生产环境。
3. **自建 Kubernetes 或 EKS / GKE / AKS 节点池 → 选 `kube-bench`（并配合 OpenSCAP）。**
   以 Kubernetes `Job`（或定时 `CronJob`）运行 `kube-bench` 持续验证 `kubelet` 与集群配置；同时别忘了在托管集群中，`kube-bench` 负责**工作节点的 Kubernetes 层**，而底层的 **Linux 操作系统层** 仍需交给 **OpenSCAP** 把关，两者并用才能实现从内核到集群的零授权费全栈合规。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://learn.cisecurity.org/cis-cat-lite" target="_blank" rel="noopener noreferrer">CIS-CAT Lite</a> · <a href="https://www.cisecurity.org/cybersecurity-tools/cis-cat-pro" target="_blank" rel="noopener noreferrer">CIS-CAT Pro</a> · <a href="https://www.open-scap.org/" target="_blank" rel="noopener noreferrer">OpenSCAP</a> · <a href="https://github.com/OpenSCAP/openscap" target="_blank" rel="noopener noreferrer">OpenSCAP GitHub (<code>v1.4.6</code>)</a> · <a href="https://github.com/ComplianceAsCode/content" target="_blank" rel="noopener noreferrer">ComplianceAsCode/content (<code>v0.1.83</code>)</a> · <a href="https://github.com/aquasecurity/kube-bench" target="_blank" rel="noopener noreferrer">aquasecurity/kube-bench (<code>v0.17.0</code>)</a> · <a href="https://aquasecurity.github.io/kube-bench/latest/" target="_blank" rel="noopener noreferrer">kube-bench 文档</a></p>
