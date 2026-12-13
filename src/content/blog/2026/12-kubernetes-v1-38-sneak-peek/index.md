---
title: "Kubernetes v1.38 Sneak Peek & Certification Impact: CRI cgroupDriver Breaking Changes, Deprecations, and CKA/CKAD/CKS Readiness"
description: "A complete engineering breakdown of Kubernetes v1.38 (planned December 16, 2026): KEP-4033 CRI RuntimeConfig cgroup driver discovery, LimitedSwap pod-level memory changes, kubectl/kuberc removals, DRA and Pod-level resources graduating to stable, and the CKA/CKAD/CKS exam timeline."
pubDate: 2026-12-13
category: "Kubernetes"
tags: ["Kubernetes", "Kubernetes v1.38", "CKA", "CKAD", "CKS", "kubeadm", "kubelet", "kubectl", "kuberc", "DRA"]
keywords: ["Kubernetes v1.38 Sneak Peek", "Kubernetes 1.38 breaking changes", "KEP-4033 cgroupDriver CRI RuntimeConfig", "LegacyCgroupDriverFallback", "kuberc v1 credentialPluginAllowlist", "KUBECTL_REMOTE_COMMAND_WEBSOCKETS removed", "KEP-2837 Pod-level resources LimitedSwap", "KEP-4815 DRA partitionable devices", "KEP-4563 EvictionRequest API", "KEP-5573 cgroup v1 removal", "KEP-5793 ExcludeAdmissionWebhookVirtualResources", "Kubernetes 1.38 CKA CKAD CKS exam", "Kubernetes v1.38 release date December 16 2026"]
featured: false
author: "Alex.Hsiao"
readTime: "10 min read"
cardImage: ./cover.webp
cardImageAlt: "Editorial cover for Kubernetes v1.38 Sneak Peek and CKA/CKAD/CKS certification impact"
---

# Kubernetes v1.38 Sneak Peek & Certification Impact: CRI cgroupDriver Breaking Changes, Deprecations, and CKA/CKAD/CKS Readiness

On November 23, 2026—three weeks ahead of the planned **December 16, 2026** release—the Kubernetes Release Team published its official **Kubernetes v1.38 Sneak Peek**, detailing the breaking changes, deprecations, ongoing platform migrations, and major graduations targeted for v1.38. One day later, CertDirectory published an analysis translating those upstream shifts into concrete guidance for **CKA, CKAD, and CKS** candidates. Because v1.38 alters how `kubelet` and `kubeadm` discover the container runtime's cgroup driver and graduates `kuberc`, Pod-level resources, and Dynamic Resource Allocation (DRA) partitionable devices to stable, both cluster operators and certification candidates need a clear action plan before the release lands.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://kubernetes.io/blog/2026/11/23/kubernetes-v1-38-sneak-peek/" target="_blank" rel="noopener noreferrer">Kubernetes v1.38 Sneak Peek</a> · <a href="https://certdirectory.io/blog/kubernetes-1-38-what-changes-for-cka-ckad-and-cks" target="_blank" rel="noopener noreferrer">Kubernetes 1.38: what changes for CKA, CKAD and CKS</a> · <a href="https://github.com/kubernetes/sig-release/blob/master/releases/release-1.38/README.md" target="_blank" rel="noopener noreferrer">Kubernetes 1.38 Release Schedule (SIG Release)</a></p>

<figure class="mfig">
  <img src="/images/kubernetes-v1-38-sneak-peek/fig01-k8s-v1-38-sneak-peek.avif" alt="Official Kubernetes v1.38 Sneak Peek announcement published on kubernetes.io on November 23, 2026" loading="lazy" />
  <figcaption>Figure 1 — The official <em>Kubernetes v1.38 Sneak Peek</em> published on November 23, 2026 outlines breaking changes, deprecations, and expected graduations ahead of the December 16 target release. Source: <a href="https://kubernetes.io/blog/2026/11/23/kubernetes-v1-38-sneak-peek/" target="_blank" rel="noopener noreferrer">kubernetes.io</a>.</figcaption>
</figure>

---

## 1. Release Timeline & Scope at a Glance

Kubernetes v1.38 entered code freeze on **November 17, 2026**, followed by the Sneak Peek on **November 23, 2026**, with General Availability (GA) planned for **Wednesday, December 16, 2026** (subject to last-minute release-team adjustments). Rather than introducing sweeping API removals, v1.38 focuses on tightening node-bootstrapping invariants, cleaning up legacy `kubectl` transition flags, and locking in high-value workload and scheduling capabilities.

| Milestone / Track | Date / Status | Key Impact |
| :--- | :--- | :--- |
| **Code Freeze** | November 17, 2026 | Feature code locked for v1.38 stabilization |
| **Official Sneak Peek** | November 23, 2026 | Breaking changes, deprecations, and graduations published |
| **Planned GA Release** | December 16, 2026 | Target release date per SIG Release schedule |
| **Exam Environment Alignment** | ~4–8 weeks post-GA | CKA/CKAD/CKS expected to move from v1.37 to v1.38 around mid-Jan to mid-Feb 2027 |

---

## 2. Breaking Changes in Kubernetes v1.38

### 2.1 Container Runtimes Must Report the `cgroup` Driver (`KEP-4033`)

The single most consequential operational change in v1.38 is how the `kubelet` determines its cgroup driver. In v1.37 and earlier, administrators could explicitly set `cgroupDriver` in the `KubeletConfiguration` file, and `kubeadm` defaulted to setting `cgroupDriver: systemd`. The modern mechanism—introduced under [KEP-4033: Discover cgroup driver from CRI](https://kubernetes.dev/resources/keps/4033) and implemented via [kubernetes/kubernetes#136731](https://github.com/kubernetes/kubernetes/pull/136731)—queries the container runtime over the **CRI `RuntimeConfig` RPC**, allowing the runtime to report the cgroup driver it recommends.

In Kubernetes v1.38, this behavior becomes strict by default:

- **Legacy configuration is disabled by default:** The `cgroupDriver` field in `KubeletConfiguration` is **deprecated and rejected**. If the field is present, the `kubelet` will refuse to start unless you explicitly re-enable the temporary `LegacyCgroupDriverFallback` feature gate.
- **Startup ordering is enforced:** The container runtime **must be running before the `kubelet` starts**. If the `kubelet` cannot retrieve the cgroup driver from the runtime via `RuntimeConfig` even after retrying, it exits with an error **before registering the node**.
- **`kubeadm` behavior changes:** `kubeadm` no longer sets `cgroupDriver` to `systemd` by default, and `kubeadm` preflight checks fail with an error if the installed container runtime does not support the CRI `RuntimeConfig` RPC.

```yaml
# Pre-v1.38 pattern (REJECTED by default in v1.38)
apiVersion: kubelet.config.k8s.io/v1beta1
kind: KubeletConfiguration
cgroupDriver: systemd # Deprecated and rejected unless LegacyCgroupDriverFallback=true
```

**Operational takeaway:** Upgrade any older container runtimes that lack CRI `RuntimeConfig` support **before** upgrading nodes to v1.38, and remove hardcoded `cgroupDriver` overrides from `kubeadm` / `KubeletConfiguration` automation.

### 2.2 Pod-Level Resources & `LimitedSwap` Memory Behavior (`KEP-2837`)

Under [KEP-2837: Pod Level Resource Specifications](https://kubernetes.dev/resources/keps/2837), Kubernetes v1.38 changes how swap is allocated on Linux nodes running **cgroup v2** with **`LimitedSwap`** enabled:

- When a Pod defines **pod-level resource specifications** (`spec.resources`), the `kubelet` now computes swap limits using the **Pod-level memory settings** rather than container-level settings alone.
- Specifically, if a Pod's pod-level memory `request` equals its pod-level memory `limit`, the Pod receives **zero swap**—applying to both the Pod and **every container inside it**, even if an individual container configures a memory request lower than its limit.

Workloads that rely on `LimitedSwap` alongside pod-level `spec.resources` should be audited before upgrading to v1.38.

---

## 3. Deprecations, Removals, and Ongoing Platform Migrations

Beyond the two breaking changes above, v1.38 removes legacy `kubectl` transition knobs and continues two multi-release platform deprecations.

<figure class="mfig">
  <img src="/images/kubernetes-v1-38-sneak-peek/fig03-k8s-1-38-deprecations-en.svg" alt="Monochrome architectural diagram comparing Kubernetes v1.38 breaking changes, removals, and ongoing deprecations" loading="lazy" />
  <figcaption>Figure 2 — Summary of Kubernetes v1.38 breaking changes, removals, and ongoing platform deprecations mapped to their governing KEPs.</figcaption>
</figure>

### 3.1 `kubectl`: WebSocket Opt-Out Environment Variables Removed (`KEP-4006`)

`kubectl` has defaulted to WebSockets instead of SPDY for `kubectl exec`, `attach`, and `cp` since **v1.30**, and for `kubectl port-forward` since **v1.31** ([KEP-4006](https://kubernetes.dev/resources/keps/4006)). In v1.38, the two opt-out environment variables are **removed**:

- `KUBECTL_REMOTE_COMMAND_WEBSOCKETS`
- `KUBECTL_PORT_FORWARD_WEBSOCKETS`

`kubectl` now always attempts WebSockets first and falls back to SPDY when required (matching the prior default). If your CI pipelines, wrapper scripts, or developer dotfiles still export either variable, remove them—they will have no effect in v1.38.

### 3.2 `kubectl`: `name` Dropped from `kuberc` Allowlist Entries (`KEP-3104`)

The `kuberc` configuration file separates `kubectl` user preferences (aliases, default flags, and credential plugin policies) from cluster credentials in `kubeconfig` ([KEP-3104](https://kubernetes.dev/resources/keps/3104)). In the beta `kubectl.config.k8s.io/v1beta1` API, `credentialPluginAllowlist` accepted `name` as an alias for `command` (deprecated since v1.36).

With `kuberc` graduating to **stable** in v1.38, the new `kubectl.config.k8s.io/v1` API **drops `name`**. Update every allowlist entry to use `command`:

```yaml
apiVersion: kubectl.config.k8s.io/v1
kind: Preference
credentialPluginPolicy: Allowlist
credentialPluginAllowlist:
  - command: foo # Use 'command' — 'name: foo' is removed in v1
```

### 3.3 Ongoing: `cgroup v1` Phase-Out (`KEP-5573`)

Since **v1.35**, the `kubelet` fails to start on `cgroup v1` nodes unless `failCgroupV1: false` is set in `KubeletConfiguration` ([KEP-5573](https://kubernetes.dev/resources/keps/5573)). While `failCgroupV1: false` remains available in v1.38, the Release Team explicitly labels it a **short-term workaround**—full removal of `cgroup v1` support is planned for a future release, making migration to `cgroup v2` essential.

### 3.4 Ongoing: Admission Webhooks Excluded from Virtual Review Resources (`KEP-5793`)

Since **v1.37**, the `ExcludeAdmissionWebhookVirtualResources` feature gate has been enabled by default ([KEP-5793](https://kubernetes.dev/resources/keps/5793)). Validating and mutating admission webhooks no longer receive requests for virtual writes to:

- `TokenReview`
- `SelfSubjectReview`
- `SubjectAccessReview`
- `SelfSubjectAccessReview`
- `LocalSubjectAccessReview`
- `SelfSubjectRulesReview`

Creating or updating a webhook configuration targeting these resources triggers a deprecation warning, and the API server logs affected existing configurations at startup. Although the feature gate can still be disabled temporarily in v1.38, it is planned to be **locked on** when the feature graduates to stable.

---

## 4. Featured Enhancements Expected in Kubernetes v1.38

Four headline enhancements are slated to graduate or debut in v1.38:

<div class="mfig-lead">
  <div class="mfig-lead-head">
    <p class="mfig-lead-kicker">KUBERNETES v1.38 FEATURE PIPELINE</p>
    <h4 class="mfig-lead-title">Three Graduations to Stable &amp; One Coordinated Eviction Alpha</h4>
    <p class="mfig-lead-sub">All items remain subject to final release sign-off ahead of December 16, 2026.</p>
  </div>
  <div class="mfig-lead-grid">
    <div class="mfig-card">
      <div class="mfig-tag">STABLE · KEP-3104</div>
      <h4>kuberc User Preferences</h4>
      <p>Graduates <code>kubectl.config.k8s.io/v1</code> for separating aliases, defaults, and <code>credentialPluginAllowlist</code> from cluster kubeconfigs.</p>
      <div class="mfig-meta">USER PREFERENCES</div>
    </div>
    <div class="mfig-arrow">·</div>
    <div class="mfig-card">
      <div class="mfig-tag">STABLE · KEP-2837</div>
      <h4>Pod-Level Resources</h4>
      <p>Pod-wide <code>spec.resources</code> for CPU, memory, and hugepages requests/limits reaches GA (with updated <code>LimitedSwap</code> rules).</p>
      <div class="mfig-meta">RESOURCE MANAGEMENT</div>
    </div>
    <div class="mfig-arrow">·</div>
    <div class="mfig-card">
      <div class="mfig-tag">STABLE · KEP-4815</div>
      <h4>DRA Partitionable Devices</h4>
      <p>DRA drivers can expose a GPU whole or partitioned; scheduler packs valid combinations. <code>DRAPartitionableDevices</code> locks on.</p>
      <div class="mfig-meta">DYNAMIC ALLOCATION</div>
    </div>
  </div>
  <p class="mfig-lead-note"><b>Alpha Debut (KEP-4563):</b> The <code>EvictionRequest</code> API (<code>EvictionRequestAPI</code> gate) lets applications and responders prepare—migrating data or cleaning up—before Pod termination, complementing rather than replacing PodDisruptionBudgets (PDBs).</p>
</div>

1. **`kuberc` Graduating to Stable (`KEP-3104`):** Decouples personal `kubectl` ergonomics and plugin allowlists from shared cluster `kubeconfig` files ([kuberc docs](https://kubernetes.io/docs/reference/kubectl/kuberc/)).
2. **Pod-Level Resources Graduating to Stable (`KEP-2837`):** Lets workload authors declare aggregate CPU, memory, and hugepages budgets at `spec.resources` without micromanaging every sidecar container ([Pod-level resources docs](https://kubernetes.io/docs/tasks/configure-pod-container/assign-pod-level-resources/)).
3. **DRA Partitionable Devices Graduating to Stable (`KEP-4815`):** Enables Dynamic Resource Allocation drivers to advertise physical accelerators (such as GPUs) both as whole devices and as sub-partitions, with the scheduler enforcing physical fit constraints ([Partitionable devices docs](https://kubernetes.io/docs/concepts/resource-management/dynamic-resource-allocation/dra-features/#partitionable-devices)). The `DRAPartitionableDevices` feature gate will be locked on.
4. **`EvictionRequest` API in Alpha (`KEP-4563`):** Introduces a coordinated eviction workflow. When a node drain or rescheduling event occurs, a controller creates an `EvictionRequest` and coordinates with configured **responders** so the application can finish in-flight work, migrate state, or clean up resources before termination. If no responder is present or the responder times out, Kubernetes falls back to standard API-initiated eviction, continuing to honor **PodDisruptionBudgets (PDBs)**. Enabling it requires the `EvictionRequestAPI` feature gate and the alpha API group.

---

## 5. What Kubernetes v1.38 Means for CKA, CKAD, and CKS

According to CertDirectory's analysis and the Linux Foundation's certification FAQ, **CKA, CKAD, and CKS** exams currently run on **Kubernetes v1.37** and typically align with a new minor release within **4 to 8 weeks** of GA. With v1.38 targeted for **December 16, 2026**, exam environments are projected to transition to v1.38 roughly between **mid-January and mid-February 2027** (always verify the active version on the [Linux Foundation CKA/CKAD/CKS FAQ](https://docs.linuxfoundation.org/tc-docs/certification/faq-cka-ckad-cks) before booking).

<figure class="mfig">
  <img src="/images/kubernetes-v1-38-sneak-peek/fig02-certdirectory-v1-38-certs.avif" alt="CertDirectory analysis of Kubernetes 1.38 changes for CKA, CKAD, and CKS exams" loading="lazy" />
  <figcaption>Figure 3 — CertDirectory's breakdown of how Kubernetes v1.38 features and breaking changes map onto CKA, CKAD, and CKS exam environments. Source: <a href="https://certdirectory.io/blog/kubernetes-1-38-what-changes-for-cka-ckad-and-cks" target="_blank" rel="noopener noreferrer">certdirectory.io</a>.</figcaption>
</figure>

<figure class="mfig">
  <img src="/images/kubernetes-v1-38-sneak-peek/fig04-k8s-1-38-cert-impact-en.svg" alt="Timeline and exam impact matrix for CKA, CKAD, and CKS under Kubernetes v1.38" loading="lazy" />
  <figcaption>Figure 4 — Projected transition window from Kubernetes v1.37 to v1.38 across CKA, CKAD, and CKS exam domains.</figcaption>
</figure>

| Certification | v1.38 Topics That Directly Affect Your Prep | Practical Exam Guidance |
| :--- | :--- | :--- |
| **CKA** | `kubeadm` & `kubelet` cgroup driver discovery (`KEP-4033`), `cgroup v2` (`KEP-5573`), `kubectl` WebSocket cleanup (`KEP-4006`) | Do **not** hardcode `cgroupDriver` in `KubeletConfiguration` during `kubeadm` cluster-creation/upgrade labs; ensure your container runtime is running and supports CRI `RuntimeConfig`. |
| **CKAD** | Pod-level resources GA (`KEP-2837`), `EvictionRequest` API alpha (`KEP-4563`) | Practice writing `spec.resources` at the Pod level alongside container-level `resources`, and understand how `EvictionRequest` complements PDBs. |
| **CKS** | `kuberc` `v1` credential plugin allowlist (`KEP-3104`), `ExcludeAdmissionWebhookVirtualResources` (`KEP-5793`) | Use `command:` (never `name:`) in `kuberc` `credentialPluginAllowlist`, and remember that admission webhooks no longer receive `TokenReview` / `SubjectAccessReview` virtual writes by default. |

**Study-timing rule of thumb:** If your exam date falls in **December 2026 or early January 2027**, practice on **v1.37**. If you plan to sit the exam in **late January or February 2027**, build a v1.37 lab first and practice a live `kubeadm` upgrade to **v1.38** once the release lands.

---

## 6. Pre-Upgrade & Exam Readiness Checklist

Before upgrading production clusters—or spinning up a v1.38 study lab—run through this verification checklist:

- [ ] **Verify container runtime CRI `RuntimeConfig` support:** Confirm `containerd` or `CRI-O` is up to date and starts before `kubelet` so `RuntimeConfig` returns the expected cgroup driver (`KEP-4033`).
- [ ] **Strip `cgroupDriver` from `KubeletConfiguration`:** Remove explicit `cgroupDriver` fields from `kubeadm` config templates and node automation (unless temporarily using `LegacyCgroupDriverFallback`).
- [ ] **Audit `LimitedSwap` + Pod-level `spec.resources`:** On Linux `cgroup v2` nodes using `LimitedSwap`, check whether Pods with `requests.memory == limits.memory` at the Pod level unexpectedly lose swap (`KEP-2837`).
- [ ] **Clean up `kubectl` CI scripts:** Remove `KUBECTL_REMOTE_COMMAND_WEBSOCKETS` and `KUBECTL_PORT_FORWARD_WEBSOCKETS` (`KEP-4006`), and migrate `kuberc` allowlist `name:` entries to `command:` (`KEP-3104`).
- [ ] **Plan `cgroup v2` & webhook migrations:** Replace any `failCgroupV1: false` workarounds (`KEP-5573`) and ensure no security tooling depends on admission webhooks intercepting `TokenReview` or `SubjectAccessReview` (`KEP-5793`).

<p class="mfig-source-note"><span class="mfig-source-label">CANONICAL REFERENCES</span> <a href="https://kubernetes.io/blog/2026/11/23/kubernetes-v1-38-sneak-peek/" target="_blank" rel="noopener noreferrer">Kubernetes v1.38 Sneak Peek (kubernetes.io)</a> · <a href="https://certdirectory.io/blog/kubernetes-1-38-what-changes-for-cka-ckad-and-cks" target="_blank" rel="noopener noreferrer">Kubernetes 1.38: what changes for CKA, CKAD and CKS (certdirectory.io)</a> · <a href="https://github.com/kubernetes/sig-release/blob/master/releases/release-1.38/README.md" target="_blank" rel="noopener noreferrer">SIG Release 1.38 Schedule</a> · <a href="https://docs.linuxfoundation.org/tc-docs/certification/faq-cka-ckad-cks" target="_blank" rel="noopener noreferrer">Linux Foundation CKA/CKAD/CKS FAQ</a> · <a href="https://kubernetes.dev/resources/keps/4033" target="_blank" rel="noopener noreferrer">KEP-4033</a> · <a href="https://kubernetes.dev/resources/keps/2837" target="_blank" rel="noopener noreferrer">KEP-2837</a> · <a href="https://kubernetes.dev/resources/keps/3104" target="_blank" rel="noopener noreferrer">KEP-3104</a> · <a href="https://kubernetes.dev/resources/keps/4006" target="_blank" rel="noopener noreferrer">KEP-4006</a> · <a href="https://kubernetes.dev/resources/keps/5573" target="_blank" rel="noopener noreferrer">KEP-5573</a> · <a href="https://kubernetes.dev/resources/keps/5793" target="_blank" rel="noopener noreferrer">KEP-5793</a> · <a href="https://kubernetes.dev/resources/keps/4815" target="_blank" rel="noopener noreferrer">KEP-4815</a> · <a href="https://kubernetes.dev/resources/keps/4563" target="_blank" rel="noopener noreferrer">KEP-4563</a></p>
