---
title: "Free CIS Benchmark Scanners for Linux & Kubernetes: CIS-CAT Lite vs. OpenSCAP + ComplianceAsCode vs. kube-bench"
description: "A practical engineering guide to free CIS Benchmark auditing across Linux hosts and Kubernetes clusters—comparing CIS-CAT Lite, OpenSCAP with ComplianceAsCode (SSG), and Aqua Security kube-bench with plain-language SCAP/K8s definitions, copy-paste commands, and managed-cluster caveats."
pubDate: 2026-12-13T16:00:00+01:00
category: "Security"
tags: ["CIS Benchmarks", "OpenSCAP", "ComplianceAsCode", "kube-bench", "CIS-CAT Lite", "Linux Hardening", "Kubernetes Security", "SCAP"]
keywords: ["free CIS benchmark scanner", "CIS-CAT Lite vs OpenSCAP", "OpenSCAP ComplianceAsCode", "scap-security-guide", "kube-bench EKS GKE AKS", "CIS Level 1 vs Level 2", "oscap xccdf eval", "Kubernetes CIS benchmark", "Linux security hardening"]
featured: false
author: "Alex.Hsiao"
readTime: "9 min read"
cardImage: ./cover.webp
cardImageAlt: "Editorial cover comparing free CIS Benchmark scanners for Linux and Kubernetes: CIS-CAT Lite, OpenSCAP with ComplianceAsCode, and Aqua kube-bench"
---

# Free CIS Benchmark Scanners for Linux & Kubernetes: CIS-CAT Lite vs. OpenSCAP + ComplianceAsCode vs. kube-bench

Hardening production Linux servers and Kubernetes clusters against **CIS Benchmarks** (Center for Internet Security configuration baselines) does not require an enterprise vulnerability-management budget. However, choosing the right free tool depends heavily on **which layer** you are auditing and **whether you need CLI (Command-Line Interface—terminal commands for scripts and automation)** workflows. **CIS-CAT Lite** gives you an official **GUI** (Graphical User Interface—a point-and-click desktop window) score for a handful of desktop and single-host OS targets, **OpenSCAP (`oscap`)** paired with **ComplianceAsCode (`scap-security-guide`)** automates deep Linux OS compliance and remediation in **CI/CD** (Continuous Integration / Continuous Delivery—automated build, test, and deployment pipelines), and **Aqua Security's `kube-bench`** inspects Kubernetes control-plane components, `kubelet`, and worker nodes—including managed cloud Kubernetes services like **Amazon EKS** (Elastic Kubernetes Service), **Google GKE** (Google Kubernetes Engine), and **Azure AKS** (Azure Kubernetes Service) node pools.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://learn.cisecurity.org/cis-cat-lite" target="_blank" rel="noopener noreferrer">CIS-CAT Lite (Center for Internet Security)</a> · <a href="https://www.cisecurity.org/cybersecurity-tools/cis-cat-pro" target="_blank" rel="noopener noreferrer">CIS-CAT Pro Comparison</a> · <a href="https://www.open-scap.org/" target="_blank" rel="noopener noreferrer">OpenSCAP Portal</a> · <a href="https://github.com/OpenSCAP/openscap" target="_blank" rel="noopener noreferrer">OpenSCAP GitHub (<code>v1.4.6</code>)</a> · <a href="https://github.com/ComplianceAsCode/content" target="_blank" rel="noopener noreferrer">ComplianceAsCode / SSG (<code>v0.1.83</code>)</a> · <a href="https://github.com/aquasecurity/kube-bench" target="_blank" rel="noopener noreferrer">Aqua Security kube-bench (<code>v0.17.0</code>)</a> · <a href="https://aquasecurity.github.io/kube-bench/latest/" target="_blank" rel="noopener noreferrer">kube-bench Documentation</a></p>

<figure class="mfig">
  <img src="/images/cis-scanners/cis-linux-k8s-landscape.avif" alt="Architecture diagram showing how CIS-CAT Lite, OpenSCAP with ComplianceAsCode, and kube-bench map to workstations, Linux servers, and Kubernetes clusters" loading="lazy" />
  <figcaption>Figure 1 — Coverage map of free CIS Benchmark scanners across desktop workstations, Linux server fleets, and self-managed or managed Kubernetes clusters.</figcaption>
</figure>

---

## 1. Plain-Language Primer: CIS, SCAP & Kubernetes Terms

Security compliance tooling is packed with acronyms. Before running a single scan, here is what every core term means in plain engineering language:

### CIS Benchmark & Profile Terms

| Term / Acronym | Plain-Language Meaning |
| :--- | :--- |
| **CIS (Center for Internet Security)** | A non-profit organization that publishes vendor-neutral cybersecurity best practices and **CIS Benchmarks**—step-by-step hardening checklists for operating systems, cloud providers, containers, and Kubernetes. |
| **Profile Level 1** | A **practical security baseline** designed to reduce attack surface without breaking normal production workloads or requiring heavy operational overhead. Start here for almost all servers and clusters. |
| **Profile Level 2** | A **defense-in-depth (stricter)** profile for high-security or regulated environments. Level 2 rules can disable convenience features, tighten kernel/network **sysctls** (Linux kernel runtime parameters), or impact legacy apps if applied blindly. |
| **Server vs. Workstation** | CIS separates OS benchmarks by role: **Server** profiles target headless production hosts (SSH hardening, minimal packages, **`auditd`**—the Linux kernel audit logging daemon), while **Workstation** profiles cover interactive desktops (screen locks, removable media, browser/GUI controls). |

### SCAP & Linux Ecosystem Terms

| Term / Acronym | Plain-Language Meaning |
| :--- | :--- |
| **SCAP (Security Content Automation Protocol)** | A U.S. **NIST** (National Institute of Standards and Technology) standardized suite of open XML formats that lets scanners read security checklists and evaluate machines automatically, rather than relying on manual spreadsheets. |
| **XCCDF (Extensible Configuration Checklist Description Format)** | The human- and machine-readable **checklist structure** inside SCAP: defines profiles (like Level 1 Server), rule descriptions, severity, and remediation guidance. |
| **OVAL (Open Vulnerability and Assessment Language)** | The **inspection engine language** inside SCAP: defines exact low-level checks (file permissions, `/etc/sysctl.conf` values, installed packages, systemd unit states) that return `pass` or `fail`. |
| **CPE (Common Platform Enumeration)** | Standardized platform naming (e.g., `cpe:/o:redhat:enterprise_linux:9`) so a scanner only runs rules applicable to the detected OS version. |
| **CCE (Common Configuration Enumeration)** | A unique ID (e.g., `CCE-83400-2`) assigned to a specific configuration rule so audit findings can be tracked consistently across tools and **SIEMs** (Security Information and Event Management—centralized security log and alert platforms). |
| **ARF (Asset Reporting Format)** | A standardized XML bundle combining the scan input, target metadata, and full evaluation results for downstream compliance archiving. |
| **ComplianceAsCode / SSG (`scap-security-guide`)** | The open-source community project (`ComplianceAsCode/content`, `v0.1.83`, BSD-3-Clause) that compiles human-authored **YAML** (a human-readable structured configuration format) security rules into **SCAP DataStreams** (`*-ds.xml`—single self-contained XML bundles packaging XCCDF checklists, OVAL checks, and CPE platform rules), **Ansible Playbooks**, and **Bash** remediation scripts. |
| **JRE (Java Runtime Environment)** | The Java virtual machine required to run Java desktop applications such as **CIS-CAT Lite**. |
| **RPM / DEB** | Native Linux package formats: **RPM** (Red Hat, Rocky Linux, AlmaLinux, Fedora, SUSE) and **DEB** (Ubuntu, Debian). |
| **Ansible Playbook** | An **idempotent** (safe to run repeatedly without breaking already-configured state) YAML automation script used by **Ansible** (an agentless server configuration-management tool) to configure servers consistently—often generated directly from OpenSCAP scan results. |

### Kubernetes Auditing Terms

| Term / Acronym | Plain-Language Meaning |
| :--- | :--- |
| **Control Plane** | The brain of a Kubernetes cluster, consisting of the **API Server** (`kube-apiserver`, which handles all cluster requests), **Controller Manager** (`kube-controller-manager`, which reconciles cluster state), **Scheduler** (`kube-scheduler`, which assigns pods to nodes), and **`etcd`** (the distributed key-value store holding all cluster state). |
| **Worker Node & `kubelet`** | **Worker Nodes** run your application pods. Each node runs **`kubelet`**, the primary node agent that registers the node, starts containers, and enforces pod specs. |
| **RBAC (Role-Based Access Control)** | Kubernetes' authorization system controlling who (`User`, `Group`, `ServiceAccount`) can perform which actions (`get`, `list`, `create`, `delete`) on cluster resources. |
| **DaemonSet vs. Job / CronJob** | A **DaemonSet** runs one pod on every node continuously; a **Job** runs a finite task once to completion (and a **CronJob** runs it on a schedule). `kube-bench` typically runs as a **Job** so it does not consume cluster RAM/CPU permanently. |
| **`hostPID: true`** | A pod security setting that shares the underlying Linux host's process namespace with the container, allowing `kube-bench` to inspect running `kubelet` and control-plane process flags. |
| **Managed K8s Control Plane Blind Spot** | On managed services like **Amazon EKS**, **Google GKE**, and **Azure AKS**, the cloud provider owns and isolates the Control Plane (`apiserver`, `etcd`, `scheduler`). You have **no SSH or host filesystem access** to those master nodes—so `kube-bench` can only audit your **Worker Nodes** (using provider-specific benchmarks like `eks-1.8.0`, `gke-1.9.0`, or `aks-1.8`). |

---

## 2. Solution 1: CIS-CAT Lite (Official CIS GUI Baseline)

**CIS-CAT Lite** is the Center for Internet Security's free entry-level assessment tool. It packages CIS's own official benchmark content inside **`Assessor-GUI`**, a Java-based desktop application (**JRE 8+** required).

### What It Does Well—and Where It Stops

- **Official 1–100 Conformance Score**: Produces an authoritative HTML/CSV report showing exact CIS pass/fail percentages on a 1–100 scale.
- **Zero Content Guesswork**: Because it ships directly from CIS, rule wording and scoring match CIS Benchmark PDFs verbatim.
- **Strict Limitations vs. CIS-CAT Pro**:
  - **Small, fixed OS/app subset**: Only covers a limited set of targets (such as **Windows 10/11**, **macOS**, **Ubuntu**, and **Google Chrome**)—no RHEL, Rocky, AlmaLinux, Kubernetes, or cloud benchmarks.
  - **GUI-only, no CLI automation**: You cannot schedule headless cron scans, integrate into GitHub Actions/GitLab CI, or scan remote fleets over SSH.
  - **No auto-remediation**: Reports what failed, but does not generate Bash or Ansible fixes.
  - **Non-commercial use only**: Licensed strictly for personal, educational, or non-commercial evaluation. Commercial environments must license **CIS-CAT Pro** (or a CIS SecureSuite membership).

<figure class="mfig">
  <img src="/images/cis-scanners/cis-cat-comparison.avif" alt="Official CIS-CAT Lite vs CIS-CAT Pro feature comparison table from Center for Internet Security" loading="lazy" />
  <figcaption>Figure 2 — Official feature comparison between CIS-CAT Lite (non-commercial GUI for a limited subset of benchmarks) and CIS-CAT Pro (CLI automation, full benchmark catalog, and remote scanning). Source: <a href="https://www.cisecurity.org/cybersecurity-tools/cis-cat-pro" target="_blank" rel="noopener noreferrer">CIS-CAT Pro — Center for Internet Security</a>.</figcaption>
</figure>

---

## 3. Solution 2: OpenSCAP (`oscap`) + ComplianceAsCode (`scap-security-guide`)

For Linux servers, virtual machines, and immutable golden images, the gold-standard free stack is **OpenSCAP** (`oscap`, `v1.4.6`, released `2026-10-22`, `LGPL-2.1-or-later`) paired with **ComplianceAsCode / SCAP Security Guide** (`scap-security-guide`, `v0.1.83`, released `2026-11-27`, `BSD-3-Clause`).

Unlike CIS-CAT Lite, **`oscap` is a native C binary with zero Java dependency**, installs directly from distribution **RPM** or **DEB** repositories, and supports **RHEL, Rocky Linux, AlmaLinux, Ubuntu, Debian, and SUSE**.

<figure class="mfig">
  <img src="/images/cis-scanners/complianceascode-build-schema.avif" alt="Official ComplianceAsCode build pipeline schema transforming YAML rules into SCAP DataStreams, Ansible Playbooks, and Bash scripts" loading="lazy" />
  <figcaption>Figure 3 — ComplianceAsCode / SCAP Security Guide build pipeline: compiling community-maintained YAML rules and OVAL checks into SCAP DataStreams (<code>*-ds.xml</code>), Ansible Playbooks, and Bash remediation scripts. Source: <a href="https://github.com/ComplianceAsCode/content" target="_blank" rel="noopener noreferrer">ComplianceAsCode/content</a>.</figcaption>
</figure>

### Step 1: Install `openscap` and `scap-security-guide`

```bash
# RHEL 9 / Rocky Linux 9 / AlmaLinux 9
sudo dnf install -y openscap-scanner scap-security-guide

# Ubuntu / Debian
sudo apt-get update && sudo apt-get install -y libopenscap8 ssg-base ssg-debderived
```

### Step 2: Inspect Available CIS Profiles in a DataStream

```bash
oscap info /usr/share/xml/scap/ssg/content/ssg-rhel9-ds.xml
```

Look for profile IDs such as `xccdf_org.ssgproject.content_profile_cis_level1_server` or `xccdf_org.ssgproject.content_profile_cis`. (On Ubuntu 22.04/24.04, check `/usr/share/xml/scap/ssg/content/ssg-ubuntu2204-ds.xml` or `ssg-ubuntu2404-ds.xml`.)

### Step 3: Run a Non-Destructive Audit & Export an HTML Report

```bash
sudo oscap xccdf eval \
  --profile xccdf_org.ssgproject.content_profile_cis_level1_server \
  --results scan-results.xml \
  --report report.html \
  /usr/share/xml/scap/ssg/content/ssg-rhel9-ds.xml
```

<figure class="mfig">
  <img src="/images/cis-scanners/openscap-report-sample.avif" alt="Sample OpenSCAP HTML evaluation report showing compliance score, rule pass/fail breakdown, and severity filters" loading="lazy" />
  <figcaption>Figure 4 — Sample OpenSCAP HTML evaluation report generated via <code>oscap xccdf eval --report report.html</code>, displaying overall rule pass rates, severity breakdown, and per-rule remediation notes. Source: <a href="https://www.open-scap.org/" target="_blank" rel="noopener noreferrer">OpenSCAP</a>.</figcaption>
</figure>

### Step 4: Generate Safe Remediation Artifacts (Review Before Applying!)

Instead of mutating a live server blindly with `--remediate`, generate an **Ansible Playbook** or **Bash** script from your exact `scan-results.xml` so your team can review diffs in Git first:

```bash
# Generate an Ansible Playbook from failed rules in scan-results.xml
oscap xccdf generate fix \
  --fix-type ansible \
  --result-id "" \
  --output cis-remediation.yml \
  scan-results.xml

# Or generate a standalone Bash script
oscap xccdf generate fix \
  --fix-type bash \
  --result-id "" \
  --output cis-remediation.sh \
  scan-results.xml
```

> [!WARNING]
> **Community-Maintained CIS Mapping Caveat**: ComplianceAsCode (`scap-security-guide`) is community-maintained under BSD-3-Clause—it is **not** an officially CIS-certified product. While its CIS profiles track official CIS Benchmarks closely, rule coverage can lag behind the newest CIS PDF point releases, and some rules may not map 1:1 on every distribution derivative. Always review generated remediation scripts in staging before production rollout.

---

## 4. Solution 3: Aqua Security `kube-bench` (Kubernetes CIS Auditing)

**`kube-bench`** (`v0.17.0`, released `2026-11-30`, `Apache-2.0`) is Aqua Security's open-source **Go** binary and container tool built specifically for the **CIS Kubernetes Benchmark**.

Why can't OpenSCAP replace `kube-bench`? Because OpenSCAP inspects **Linux OS files and packages**, whereas `kube-bench` inspects **Kubernetes-specific runtime flags, manifest permissions, `kubelet` configurations, and `etcd` settings**—and automatically detects your cluster's Kubernetes version and node role (Control Plane vs. Worker).

### Running `kube-bench` in Self-Managed Clusters (Kubernetes `Job`)

```bash
# Deploy the standard kube-bench Job (runs once and exits)
kubectl apply -f https://raw.githubusercontent.com/aquasecurity/kube-bench/main/job.yaml

# Wait for completion and inspect the report
kubectl get pods -l app=kube-bench
kubectl logs job/kube-bench
```

### Running Directly on a Host via Docker / `containerd`

```bash
docker run --pid=host \
  -v /etc:/etc:ro \
  -v /var:/var:ro \
  -t docker.io/aquasec/kube-bench:latest
```

Notice `--pid=host` (equivalent to `hostPID: true` in Kubernetes) and read-only mounts of `/etc` and `/var`: when running via Docker or **`containerd`** (the industry-standard container runtime), `kube-bench` needs to see running daemon flags (`kube-apiserver`, `kubelet`) and read **static pod manifests** (static YAML files on a node that `kubelet` runs directly) and certificates.

### Managed Kubernetes: EKS, GKE & AKS

On managed clusters, you cannot audit the cloud provider's Control Plane, so `kube-bench` provides dedicated manifests and `--benchmark` flags targeting **worker nodes** and provider-specific policies:

```bash
# Amazon EKS (apply the EKS-specific Job manifest)
kubectl apply -f https://raw.githubusercontent.com/aquasecurity/kube-bench/main/job-eks.yaml

# Or specify provider benchmark flags explicitly:
kube-bench run --benchmark eks-1.8.0   # Amazon EKS
kube-bench run --benchmark gke-1.9.0   # Google GKE
kube-bench run --benchmark aks-1.8     # Azure AKS
```

<figure class="mfig">
  <img src="/images/cis-scanners/kube-bench-output.avif" alt="Terminal output screenshot of kube-bench showing PASS, FAIL, WARN, and INFO checks for Kubernetes CIS Benchmark" loading="lazy" />
  <figcaption>Figure 5 — Official <code>kube-bench</code> terminal output showing categorized <code>[PASS]</code>, <code>[FAIL]</code>, <code>[WARN]</code>, and <code>[INFO]</code> checks along with remediation commands. Source: <a href="https://github.com/aquasecurity/kube-bench" target="_blank" rel="noopener noreferrer">aquasecurity/kube-bench</a>.</figcaption>
</figure>

### Interpreting `kube-bench` Output Tags

- **`[PASS]`**: Automated check succeeded and meets the CIS Kubernetes Benchmark requirement.
- **`[FAIL]`**: Automated check failed—`kube-bench` prints the exact remediation steps below the summary.
- **`[WARN]`**: Check requires **manual verification** or depends on external architecture (e.g., RBAC design or **NetworkPolicy**—pod-to-pod network firewall rules—scope).
- **`[INFO]`**: Informational context or an architectural note (common when a check is informational rather than scored).

---

## 5. Static Comparison: CIS-CAT Lite vs. OpenSCAP + SSG vs. kube-bench

<div class="mfig-lead">
  <div class="mfig-lead-head">
    <p class="mfig-lead-kicker">AT-A-GLANCE ARCHITECTURE MATRIX</p>
    <h3 class="mfig-lead-title">Three Free CIS Tools, Three Distinct Layers</h3>
    <p class="mfig-lead-sub">Each scanner solves a different piece of the compliance puzzle—none is a universal drop-in replacement for the others.</p>
  </div>
  <div class="mfig-lead-grid">
    <div class="mfig-card">
      <div class="mfig-tag">DESKTOP / SINGLE HOST</div>
      <h4>CIS-CAT Lite</h4>
      <p>Official CIS GUI (<code>Assessor-GUI</code>, JRE 8+) with 1–100 scoring for a small fixed set of desktop/single-host targets. No CLI, no remediation, non-commercial only.</p>
      <div class="mfig-meta">TARGET: WIN / MAC / UBUNTU / CHROME</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-tag">LINUX OS & CI/CD</div>
      <h4>OpenSCAP + SSG</h4>
      <p>Native C scanner (<code>oscap</code>) + <code>scap-security-guide</code>. Automates RHEL, Rocky, Alma, Ubuntu, Debian, and SUSE audits with Ansible/Bash fix generation.</p>
      <div class="mfig-meta">TARGET: LINUX VMS & GOLDEN IMAGES</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-tag">KUBERNETES CLUSTER</div>
      <h4>Aqua kube-bench</h4>
      <p>Go binary / K8s <code>Job</code> auditing Control Plane, <code>etcd</code>, <code>kubelet</code>, and worker nodes—including EKS, GKE, and AKS node-pool benchmarks.</p>
      <div class="mfig-meta">TARGET: SELF-MANAGED & CLOUD K8S</div>
    </div>
  </div>
  <p class="mfig-lead-note"><b>Full-Stack Rule:</b> In production Kubernetes, run <b>OpenSCAP</b> on the underlying Linux node images and <b>kube-bench</b> on the Kubernetes layer.</p>
</div>

| Dimension | CIS-CAT Lite | OpenSCAP (`oscap`) + ComplianceAsCode (`SSG`) | Aqua `kube-bench` |
| :--- | :--- | :--- | :--- |
| **Target Layer** | Desktop & small OS subset (Windows, macOS, Ubuntu, Chrome) | Linux OS layer (RHEL, Rocky, Alma, Ubuntu, Debian, SUSE) | Kubernetes layer (Control Plane, `etcd`, `kubelet`, Worker Nodes) |
| **License / Commercial Use** | Proprietary; **non-commercial use only** | Open-source (`LGPL-2.1-or-later` + `BSD-3-Clause`); **commercial-friendly** | Open-source (`Apache-2.0`); **commercial-friendly** |
| **Runtime / Install** | Java **JRE 8+** GUI (`Assessor-GUI`) | Native C binary via `dnf` / `apt` (zero Java) | Single **Go** binary, container image, or K8s `Job` |
| **Automation & CI/CD** | None (GUI-only; CLI requires CIS-CAT Pro) | Full CLI (`oscap xccdf eval`), XML/ARF/HTML export | Full CLI & K8s `Job` / `CronJob`, JSON / **JUnit** (XML test-report format used by CI pipelines) / **ASFF** (AWS Security Finding Format) export |
| **Auto-Remediation** | None | Generates **Ansible Playbooks** & **Bash** scripts (`--remediate` supported) | Prints remediation guidance; does not auto-mutate nodes |
| **Managed K8s Support** | Not supported | Audits underlying Linux node OS only | Dedicated `--benchmark` for **EKS**, **GKE**, **AKS** worker nodes |
| **Best Use Case** | Learning official CIS scoring on a single workstation | Hardening Linux fleets, golden **AMIs** (Amazon Machine Images—AWS's VM template format), and CI/CD pipelines | Auditing self-managed K8s and managed K8s worker pools |

---

## 6. Which Should You Pick? (Real-World Selection Guide)

<figure class="mfig">
  <img src="/images/cis-scanners/openscap-kubebench-workflow.avif" alt="Decision and full-stack defense workflow combining OpenSCAP for Linux node OS hardening and kube-bench for Kubernetes cluster auditing" loading="lazy" />
  <figcaption>Figure 6 — Practical decision workflow and full-stack defense architecture: pairing OpenSCAP (Linux host layer) with kube-bench (Kubernetes orchestration layer).</figcaption>
</figure>

1. **Single workstation or learning official CIS scoring → Pick CIS-CAT Lite.**
   If you want to see how CIS itself scores a Windows 11, macOS, or Ubuntu laptop without writing any YAML or CLI commands, `Assessor-GUI` is the fastest non-commercial starting point.
2. **Linux VMs, bare-metal servers, golden images, or CI/CD OS hardening → Pick OpenSCAP + ComplianceAsCode.**
   Install `openscap-scanner` and `scap-security-guide`, run `oscap xccdf eval` against `cis_level1_server` in **Packer** (an automated VM and golden-image builder) or CI pipelines, archive `report.html`, and export `cis-remediation.yml` for Git-reviewed Ansible rollout.
3. **Self-managed Kubernetes or EKS / GKE / AKS node pools → Pick `kube-bench` (paired with OpenSCAP).**
   Use `kube-bench` as a Kubernetes `Job` (or `CronJob`) to continuously verify `kubelet` and cluster settings—and remember that on managed clusters, `kube-bench` covers the **Kubernetes layer** on your worker nodes while **OpenSCAP** covers the **underlying Linux OS**. Together, they give you complete, zero-license-cost CIS visibility from kernel to cluster.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://learn.cisecurity.org/cis-cat-lite" target="_blank" rel="noopener noreferrer">CIS-CAT Lite</a> · <a href="https://www.cisecurity.org/cybersecurity-tools/cis-cat-pro" target="_blank" rel="noopener noreferrer">CIS-CAT Pro</a> · <a href="https://www.open-scap.org/" target="_blank" rel="noopener noreferrer">OpenSCAP</a> · <a href="https://github.com/OpenSCAP/openscap" target="_blank" rel="noopener noreferrer">OpenSCAP GitHub (<code>v1.4.6</code>)</a> · <a href="https://github.com/ComplianceAsCode/content" target="_blank" rel="noopener noreferrer">ComplianceAsCode/content (<code>v0.1.83</code>)</a> · <a href="https://github.com/aquasecurity/kube-bench" target="_blank" rel="noopener noreferrer">aquasecurity/kube-bench (<code>v0.17.0</code>)</a> · <a href="https://aquasecurity.github.io/kube-bench/latest/" target="_blank" rel="noopener noreferrer">kube-bench Docs</a></p>
