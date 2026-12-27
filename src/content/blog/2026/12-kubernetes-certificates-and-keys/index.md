---
title: "Understanding Certificates and Private Keys in Kubernetes (kubeadm PKI Guide)"
description: "A complete, fact-checked guide to Kubernetes PKI in kubeadm: the three isolated CA trust domains, mTLS direction maps, an authoritative 17-entry certificate and key reference table (including super-admin.conf), rotation lifecycles, v1beta4 ML-DSA options, and ServiceAccount JWT signing keys."
pubDate: 2026-12-27T15:35:00+01:00
category: "Security"
tags: ["Kubernetes", "PKI", "TLS", "kubeadm", "mTLS", "Security"]
keywords: ["Kubernetes PKI", "kubeadm certs", "ca.crt", "ca.key", "apiserver.crt", "apiserver-kubelet-client", "apiserver-etcd-client", "etcd peer cert", "etcd server cert", "etcd ca.crt", "etcd healthcheck-client", "front-proxy-ca", "front-proxy-client", "super-admin.conf", "admin.conf", "controller-manager.conf", "scheduler.conf", "kubelet.conf", "kubelet-client-current.pem", "kubelet.crt", "ServiceAccount JWT", "sa.key", "sa.pub", "mTLS", "serverAuth", "clientAuth", "serverTLSBootstrap", "RotateKubeletServerCertificate", "kubeadm certs renew all", "kubeadm certs check-expiration", "External CA", "v1beta4", "ML-DSA", "Aggregation Layer", "RBAC", "X.509", "CSR"]
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover illustrating Kubernetes PKI certificates, private keys, and the three isolated CA trust domains in kubeadm"
readTime: "12 min read"
featured: false
author: "Alex.Hsiao"
---

# Understanding Certificates and Private Keys in Kubernetes (kubeadm PKI Guide)

The first time you run `ls -l /etc/kubernetes/pki/` on a `kubeadm` (the official Kubernetes cluster-bootstrapping CLI, or command-line interface, tool) control-plane node, it is completely normal to feel overwhelmed. More than a dozen `.crt`, `.key`, and `.conf` files stare back at you—some under `/etc/kubernetes/pki/`, some nested in `etcd/`, a few embedded inside `/etc/kubernetes/*.conf`, and another pair living over in `/var/lib/kubelet/pki/`. The good news is that the entire PKI (Public Key Infrastructure—the system managing digital certificates and keys) layout clicks immediately once you organize every file along two simple axes: **which of the three CA (Certificate Authority) trust domains signed it**, and **which direction the TLS (Transport Layer Security) handshake flows**.

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://kubernetes.io/docs/setup/best-practices/certificates/" target="_blank" rel="noopener noreferrer">PKI certificates and requirements | Kubernetes</a> · <a href="https://kubernetes.io/docs/tasks/administer-cluster/kubeadm/kubeadm-certs/" target="_blank" rel="noopener noreferrer">Certificate Management with kubeadm | Kubernetes</a> · <a href="https://kubernetes.io/docs/reference/setup-tools/kubeadm/kubeadm-certs/" target="_blank" rel="noopener noreferrer">kubeadm certs | Kubernetes</a> · <a href="https://kubernetes.io/docs/reference/access-authn-authz/kubelet-tls-bootstrapping/" target="_blank" rel="noopener noreferrer">TLS bootstrapping | Kubernetes</a> · <a href="https://kubernetes.io/docs/tasks/tls/certificate-rotation/" target="_blank" rel="noopener noreferrer">Configure Certificate Rotation for the Kubelet | Kubernetes</a> · <a href="https://kubernetes.io/docs/tasks/extend-kubernetes/configure-aggregation-layer/" target="_blank" rel="noopener noreferrer">Configure the Aggregation Layer | Kubernetes</a> · <a href="https://kubernetes.io/docs/concepts/security/service-accounts/" target="_blank" rel="noopener noreferrer">Service Accounts | Kubernetes</a> · <a href="https://kubernetes.io/docs/reference/config-api/kubeadm-config.v1beta4/" target="_blank" rel="noopener noreferrer">kubeadm Configuration (v1beta4) | Kubernetes</a> · <a href="https://kubernetes.io/docs/concepts/cluster-administration/certificates/" target="_blank" rel="noopener noreferrer">Certificates | Kubernetes</a> · <a href="https://kubernetes.io/docs/reference/access-authn-authz/authentication/" target="_blank" rel="noopener noreferrer">Authenticating | Kubernetes</a> · <a href="https://kubernetes.io/docs/reference/setup-tools/kubeadm/kubeadm-init/" target="_blank" rel="noopener noreferrer">kubeadm init | Kubernetes</a> · <a href="https://kubernetes.io/blog/2023/12/13/kubernetes-v1-29-release/" target="_blank" rel="noopener noreferrer">Kubernetes v1.29: Mandala | Kubernetes</a> · <a href="https://etcd.io/docs/v3.5/op-guide/security/" target="_blank" rel="noopener noreferrer">Transport security model | etcd</a> · <a href="https://raw.githubusercontent.com/kubernetes/kubernetes/master/cmd/kubeadm/app/phases/certs/certlist.go" target="_blank" rel="noopener noreferrer">kubeadm certlist.go (kubernetes/kubernetes)</a>.</p>

<figure class="mfig"><div style="background:#0e1116;border-radius:6px;padding:18px 24px;display:flex;align-items:center;justify-content:center;gap:28px;flex-wrap:wrap;"><img src="/images/kubernetes-pki/official-kubernetes-logo.svg" alt="Official Kubernetes logo" width="56" height="56" loading="lazy" /><img src="/images/kubernetes-pki/official-cncf-logo.svg" alt="Official CNCF Graduated Project badge" width="210" height="42" loading="lazy" /></div><figcaption><strong>Kubernetes (CNCF Graduated Project).</strong> Official logos sourced from the Cloud Native Computing Foundation (CNCF Artwork, <code>cncf/artwork</code>)—<em>Graduated</em> is CNCF's highest maturity tier. Every control-plane and node-level hop in a standard <code>kubeadm</code> cluster is secured by X.509 (standard digital certificate format) certificates and asymmetric public/private keys.</figcaption></figure>

> **Quick Mental Model:**
> - **`.crt` (Certificate) vs `.key` (Private Key):** Think of `.crt` as a **stamped ID card** you happily show at the door, and `.key` as the **unique wax-seal stamp** locked in your pocket that proves the card is yours—never hand it over.
> - **3 Isolated CA Trust Domains:** Cluster CA (`ca.crt`), `etcd` (the distributed key-value database storing cluster state) CA (`etcd/ca.crt`), and Front-Proxy CA (`front-proxy-ca.crt`). Like a government's **master seal**, each CA lasts **10 years** by default in `kubeadm`.
> - **1 Standalone Key Pair (Not a Certificate):** `sa.pub` / `sa.key` acts like a **stamp machine and gate scanner** for `ServiceAccount` (`SA`—identity accounts for Pods) JWTs (JSON Web Tokens—temporary visitor wristbands). It has **no expiration date**.
> - **Default Leaf Lifespan:** Like an **annual employee badge**, `kubeadm`-managed serving/client certificates and kubeconfig (YAML files storing cluster address, CA, and client credentials) identities expire after **1 year (365 days)**.

---

## 1. Big Picture: Cluster Components & Why TLS Everywhere

Kubernetes is designed around a zero-trust control plane where **every component authenticates its caller over TLS** rather than relying on network location alone. There are no shared static passwords between `kube-apiserver` (Kubernetes' central API—Application Programming Interface—server), `etcd`, `kube-controller-manager`, `kube-scheduler`, and `kubelet`. Instead, each component carries an X.509 certificate—think of it like a workplace badge whose **Subject `CN` (Common Name)** is your name (Kubernetes user) and whose **`O` (Organization)** is your department (Kubernetes group), mapping directly to RBAC (Role-Based Access Control) permissions.

<figure class="mfig"><img src="/images/kubernetes-pki/official-k8s-components.avif" alt="Official Kubernetes cluster components architecture diagram showing control plane and worker nodes" width="1200" height="576" loading="lazy" /><figcaption><strong>Official Kubernetes Architecture.</strong> Control-plane components (<code>kube-apiserver</code>, <code>etcd</code>, <code>kube-controller-manager</code>, <code>kube-scheduler</code>) communicate with node agents (<code>kubelet</code>, <code>kube-proxy</code>) and optional extension API servers. Source: <a href="https://kubernetes.io/docs/concepts/overview/components/" target="_blank" rel="noopener noreferrer">kubernetes.io</a>.</figcaption></figure>

From a security standpoint, stealing a `.key` file from `/etc/kubernetes/pki/` is like stealing someone's wax-seal stamp—it lets an attacker impersonate that component:

- **Server certificates (`serverAuth`)** are like a **bank or clinic displaying its business license** at the front desk: they prove *who is listening* on a TCP port (`kube-apiserver` on `:6443`, `etcd` on `:2379`/`:2380`, `kubelet` on `:10250`) and encrypt the conversation.
- **Client certificates (`clientAuth`)** are like **showing your employee badge to get in**: they prove *who is calling* with cryptographic proof tied to a Kubernetes user (`CN`) and group (`O`).
- **Mutual TLS (mTLS)** is like a **secure backstage door where both sides check each other's badge before talking**, combining both checks in one handshake.

---

## 2. The Three Isolated CA Trust Domains

Rather than using a single root CA for everything, `kubeadm` intentionally creates **three separate Certificate Authorities**—like **three independent government bureaus** (City Hall, the National Bank Vault, and a Customs Annex). Even if someone forges or leaks a badge from one office, it can never unlock the vault next door. Alongside them sits one non-X.509 key pair dedicated to ServiceAccount tokens.

<figure class="mfig"><img src="/images/kubernetes-pki/fig01-three-ca-trust-domains.svg" alt="Diagram of the three isolated CA trust domains in kubeadm (Cluster CA, etcd CA, Front-Proxy CA) plus the standalone ServiceAccount signing key pair" width="960" height="520" loading="lazy" /><figcaption><strong>Three Isolated CA Trust Domains in <code>kubeadm</code>.</strong> Cluster CA, etcd CA, and Front-Proxy CA sign distinct sets of leaf certificates, while <code>sa.key</code> / <code>sa.pub</code> operates outside X.509 entirely for ServiceAccount JWT signing and verification.</figcaption></figure>

1. **Cluster CA (`/etc/kubernetes/pki/ca.{crt,key}`)** — `CN = kubernetes` in `kubeadm`.
   *The City Hall:* the primary trust root for the Kubernetes API. It signs the `kube-apiserver` serving certificate, the API server's client certificate to `kubelet`, control-plane kubeconfigs (`controller-manager.conf`, `scheduler.conf`), operator kubeconfigs (`admin.conf`, `super-admin.conf`), and every worker node's `kubelet` client certificate (via the CSR—Certificate Signing Request—API).
2. **etcd CA (`/etc/kubernetes/pki/etcd/ca.{crt,key}`)** — `CN = etcd-ca` in `kubeadm`.
   *The National Bank Vault:* strictly isolated to the backing key-value store. Only clients holding certificates signed by `etcd/ca.crt` can talk directly to `etcd`—most notably `kube-apiserver` (`apiserver-etcd-client.crt`) and liveness probes (automated health checks verifying a component is alive, `etcd/healthcheck-client.crt`), plus `etcd` members replicating with each other (`etcd/peer.crt`).
3. **Front-Proxy CA (`/etc/kubernetes/pki/front-proxy-ca.{crt,key}`)** — `CN = front-proxy-ca` in `kubeadm`.
   *The Customs Annex / Partner Desk:* dedicated exclusively to the [Aggregation Layer](https://kubernetes.io/docs/tasks/extend-kubernetes/configure-aggregation-layer/) (the mechanism for plugging extension API servers into `kube-apiserver`). When you install an extension API server (such as `metrics-server`, the cluster resource-metrics collector), `kube-apiserver` proxies requests to it using `front-proxy-client.crt`. The extension server verifies that `front-proxy-client.crt` was signed by `front-proxy-ca.crt` before trusting the `X-Remote-User` and `X-Remote-Group` headers.
4. **Standalone ServiceAccount Key Pair (`/etc/kubernetes/pki/sa.{pub,key}`)**.
   Not a CA and not an X.509 passport—it is a **stamp machine (`sa.key`)** and a **gate scanner (`sa.pub`)**. `kube-controller-manager` uses `sa.key` to stamp ServiceAccount JWTs, and `kube-apiserver` uses `sa.pub` to verify them when Pods call the API.

> **External etcd Caveat:** If you run an **external etcd** cluster instead of stacked control-plane etcd, `kubeadm` does **not** generate `etcd/ca`, `etcd/server`, `etcd/peer`, or `etcd/healthcheck-client` locally—you supply your own CA and client cert/key for `kube-apiserver` to connect.

---

## 3. Server vs. Client vs. mTLS Direction Map

Most confusion around Kubernetes PKI vanishes when you draw the arrow from **caller (client cert)** to **listener (server cert)**. Each arrow below shows which certificate validates the connection and where `mTLS` requires certificates on **both** ends.

<figure class="mfig"><img src="/images/kubernetes-pki/fig02-tls-direction-map.svg" alt="TLS direction map showing serverAuth, clientAuth, and mutual TLS relationships across kubectl, kube-apiserver, etcd, kubelet, and aggregated API servers" width="960" height="500" loading="lazy" /><figcaption><strong>TLS Handshake Direction Map.</strong> Solid arrows indicate client-to-server connections; bidirectional pairs highlight mTLS endpoints where both <code>serverAuth</code> and <code>clientAuth</code> are enforced.</figcaption></figure>

- **`kubectl` / control-plane clients → `kube-apiserver` (`:6443`)**: `kube-apiserver` presents `apiserver.crt` (`serverAuth`); the caller presents the client certificate embedded in `admin.conf`, `super-admin.conf`, `controller-manager.conf`, `scheduler.conf`, or `kubelet.conf` (`clientAuth`).
- **`kube-apiserver` → `etcd` (`:2379`)**: `etcd` presents `etcd/server.crt` (signed by `etcd/ca.crt`; its EKU—Extended Key Usage, declaring permitted certificate roles—includes both `serverAuth` and `clientAuth`); `kube-apiserver` presents `apiserver-etcd-client.crt` (`clientAuth`, also signed by `etcd/ca.crt`).
- **`etcd` node ↔ `etcd` node (`:2380`)**: Think of two branch warehouses transferring cash trucks—each truck is both sender and receiver, so both sides must hold both badges. Raft (`etcd`'s consensus algorithm for keeping cluster members in sync) replication uses **true mTLS** with `etcd/peer.crt` carrying both `serverAuth` and `clientAuth`.
- **`kube-apiserver` → `kubelet` (`:10250`)**: Used for `kubectl logs`, `kubectl exec`, and port-forwarding. `kube-apiserver` authenticates itself with `apiserver-kubelet-client.crt`; `kubelet` serves `kubelet.crt` (self-signed by default—like a new hire writing their own name on a sticky-note badge until HR prints an official ID via `serverTLSBootstrap: true`, the `kubelet` setting that requests a CA-signed serving cert via CSR approval).
- **`kube-apiserver` → Aggregated API Server**: `kube-apiserver` authenticates as the trusted proxy using `front-proxy-client.crt` (signed by `front-proxy-ca.crt`).

---

## 4. Complete Authoritative `kubeadm` Certificate & Key Reference Table

This table compiles **all 17 certificates, keys, and kubeconfig identities** present in a modern stacked-etcd (`etcd` co-located on control-plane nodes) `kubeadm` cluster (cross-checked against `kubernetes.io` and `cmd/kubeadm/app/phases/certs/certlist.go`). Here `keyCertSign` grants permission to sign other certificates, and **TTL** means *Time To Live* (validity period).

| # | File / Path | Signed By | Subject `CN` | `O` (Group) | Key Usage / EKU | Default TTL (Validity) | Primary Role |
| :- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `/etc/kubernetes/pki/ca.{crt,key}` | Self-signed | `kubernetes` | — | CA (`keyCertSign`) | **10 yr** | Cluster Root CA; trusts API server & node/user clients |
| 2 | `/etc/kubernetes/pki/apiserver.{crt,key}` | `ca` | `kube-apiserver` | — | `serverAuth` | **1 yr** | `kube-apiserver` TLS serving cert on `:6443` |
| 3 | `/etc/kubernetes/pki/apiserver-kubelet-client.{crt,key}` | `ca` | `kube-apiserver-kubelet-client` | `kubeadm:cluster-admins` *(see note #6)* | `clientAuth` | **1 yr** | `kube-apiserver` → `kubelet` (`logs`, `exec`, proxy) |
| 4 | `/etc/kubernetes/pki/apiserver-etcd-client.{crt,key}` | `etcd/ca` | `kube-apiserver-etcd-client` | `system:masters` | `clientAuth` | **1 yr** | `kube-apiserver` → `etcd` client identity |
| 5 | `/etc/kubernetes/pki/etcd/ca.{crt,key}` | Self-signed | `etcd-ca` | — | CA (`keyCertSign`) | **10 yr** | Isolated etcd Root CA |
| 6 | `/etc/kubernetes/pki/etcd/server.{crt,key}` | `etcd/ca` | `<node-hostname>` | — | `serverAuth`, `clientAuth` | **1 yr** | `etcd` client-facing listener on `:2379` (API server & `etcdctl`) |
| 7 | `/etc/kubernetes/pki/etcd/peer.{crt,key}` | `etcd/ca` | `<node-hostname>` | — | `serverAuth`, `clientAuth` | **1 yr** | `etcd` member-to-member mTLS sync on `:2380` |
| 8 | `/etc/kubernetes/pki/etcd/healthcheck-client.{crt,key}` | `etcd/ca` | `kube-etcd-healthcheck-client` | `system:masters` | `clientAuth` | **1 yr** | Liveness probes querying `etcd` health |
| 9 | `/etc/kubernetes/pki/front-proxy-ca.{crt,key}` | Self-signed | `front-proxy-ca` | — | CA (`keyCertSign`) | **10 yr** | Aggregation Layer proxy CA |
| 10 | `/etc/kubernetes/pki/front-proxy-client.{crt,key}` | `front-proxy-ca` | `front-proxy-client` | — | `clientAuth` | **1 yr** | `kube-apiserver` identity when proxying to extension API servers |
| 11 | `/etc/kubernetes/pki/sa.{pub,key}` | N/A (raw key pair) | N/A | N/A | JWT sign / verify | **None** | ServiceAccount token signing (`sa.key`) & validation (`sa.pub`) |
| 12 | `/etc/kubernetes/admin.conf` | `ca` | `kubernetes-admin` | `kubeadm:cluster-admins` | `clientAuth` | **1 yr** | RBAC-bound cluster admin kubeconfig (all control-plane nodes) |
| 13 | `/etc/kubernetes/super-admin.conf` | `ca` | `kubernetes-super-admin` | `system:masters` | `clientAuth` | **1 yr** | Break-glass kubeconfig (v1.29+, bypasses RBAC, `init` node only) |
| 14 | `/etc/kubernetes/controller-manager.conf` | `ca` | `system:kube-controller-manager` | — | `clientAuth` | **1 yr** | `kube-controller-manager` → `kube-apiserver` |
| 15 | `/etc/kubernetes/scheduler.conf` | `ca` | `system:kube-scheduler` | — | `clientAuth` | **1 yr** | `kube-scheduler` → `kube-apiserver` |
| 16 | `/etc/kubernetes/kubelet.conf` → `/var/lib/kubelet/pki/kubelet-client-current.pem` | `ca` (via CSR) | `system:node:<nodeName>` | `system:nodes` | `clientAuth` | **1 yr** (auto) | `kubelet` → `kube-apiserver` client identity (symlink—symbolic link—rotated automatically) |
| 17 | `/var/lib/kubelet/pki/kubelet.{crt,key}` | Self-signed *(default)* | `<nodeName>@...` | — | `serverAuth` | **1 yr** | `kubelet` HTTPS serving cert on `:10250` *(CA-signed only with `serverTLSBootstrap: true`)* |

---

## 5. Important Corrections & Nuances Verified Against Official Docs

Many popular diagrams circulating online—including older study notes—carry subtle inaccuracies that trip engineers up during outages or CKA/CKS (Kubernetes administrator/security certification) exams. Here are the **10 verified corrections** cross-checked directly against `kubernetes.io`, `etcd.io`, and `certlist.go`:

1. **Four server/peer certs, not three:** Earlier diagrams often carried a leftover label like *"Server certificates (the 3 shown)"*. Counting `apiserver.crt`, `etcd/server.crt`, `etcd/peer.crt`, and `kubelet.crt`, there are **4 distinct server/peer certificates** in a stacked `kubeadm` cluster.
2. **`etcd/peer.crt` is both `serverAuth` and `clientAuth`:** Like two warehouses transferring cash trucks, every `etcd` member both listens for peer connections and initiates them over `:2380` using mutual TLS.
3. **`etcd/server.crt` is also both `serverAuth` and `clientAuth`:** Official `kubeadm` `certlist.go` sets both extended key usages, and `:2379` serves not only `kube-apiserver` but also administrative `etcdctl` (`etcd`'s CLI client) connections.
4. **Missing `super-admin.conf` (added in Kubernetes v1.29):** Starting with [Kubernetes v1.29](https://kubernetes.io/blog/2023/12/13/kubernetes-v1-29-release/), `kubeadm` split admin privileges into two files: `admin.conf` is the **everyday master office key** (`O = kubeadm:cluster-admins`, RBAC-bound and audited, on **all** control-plane nodes), while `super-admin.conf` is the **break-glass fire-axe key kept in the locked safe** (`O = system:masters`, bypasses RBAC entirely, generated **only** on the initial `kubeadm init` node).
5. **`kubelet.crt` / `kubelet.key` (`:10250`) is self-signed by default:** Like a new employee writing their own name on a sticky-note badge, `kubeadm` does not issue CA-signed kubelet serving certificates out of the box. That is why `metrics-server` commonly requires `--kubelet-insecure-tls` unless you ask HR (`serverTLSBootstrap: true` + `RotateKubeletServerCertificate`, the feature gate enabling automatic serving-cert renewal, + CSR approval) to print an official company ID.
6. **`apiserver-kubelet-client.crt` `O` nuance:** Manual PKI documentation shows `O = system:masters`, whereas `kubeadm` favors least privilege by issuing `O = kubeadm:cluster-admins` bound to the `cluster-admin` ClusterRole (cluster-wide RBAC role).
7. **`kubelet-client-current.pem` rotation & `check-expiration` omission:** Modern `kubeadm` clusters point `kubelet.conf` at the symlink `kubelet-client-current.pem`—an auto-renewing badge holder that `kubelet` swaps automatically when `rotateCertificates: true`. (Clusters created before **v1.17** embedded cert data directly inside `kubelet.conf` until migrated.) Because `kubelet` manages it independently, **`kubeadm certs check-expiration` intentionally omits `kubelet.conf`**.
8. **`sa.key` / `sa.pub` is not an X.509 certificate:** It is a raw stamp-and-scanner key pair, not a dated passport—no CA signature, no `CN`, and no expiry date. Default generation uses **RSA-2048**; under `kubeadm.k8s.io/v1beta4`, supported `encryptionAlgorithm` values include `RSA-2048`/`3072`/`4096` (Rivest–Shamir–Adleman, classic asymmetric signature algorithm), `ECDSA-P256`/`P384` (Elliptic Curve Digital Signature Algorithm), and post-quantum **`ML-DSA-44`/`65`/`87`** (Module-Lattice-Based Digital Signature Algorithm, standardized as FIPS 204).
9. **CA Common Name (`CN`) nuance:** Manual setup guides suggest names like `kubernetes-ca` or `kubernetes-front-proxy-ca`, whereas `kubeadm` actually generates `CN = kubernetes`, `CN = front-proxy-ca`, and `CN = etcd-ca`.
10. **External etcd caveat:** In external etcd topologies, `kubeadm` never creates `etcd/server`, `etcd/peer`, or `etcd/healthcheck-client` on the control-plane nodes.

---

## 6. Lifespan, Checking Expiration & Safe Renewal

Because a root CA is like a government's **master seal (10 years)** while leaf certificates are like **annual employee badges (1 year)**, routine certificate renewal is almost always about swapping the badges without replacing the master seals.

<figure class="mfig"><img src="/images/kubernetes-pki/fig03-cert-lifecycle-kubeadm.svg" alt="Timeline comparing default 10-year CA lifespans, 1-year leaf certificates, kubelet automatic rotation, and non-expiring ServiceAccount keys" width="960" height="420" loading="lazy" /><figcaption><strong>Default <code>kubeadm</code> Lifespans &amp; Rotation Mechanisms.</strong> Run <code>kubeadm certs check-expiration</code> periodically for control-plane leaves, while keeping in mind that <code>kubelet-client-current.pem</code> rotates automatically and <code>sa.key</code> never expires on a clock.</figcaption></figure>

### Checking Expiration

On each control-plane node, inspect control-plane certificates and kubeconfigs:

```bash
sudo kubeadm certs check-expiration
```

Remember that `kubelet.conf` is intentionally omitted from this output. Verify the kubelet client cert symlink directly with `openssl`:

```bash
sudo openssl x509 -in /var/lib/kubelet/pki/kubelet-client-current.pem -noout -dates -subject
```

### Renewing Control-Plane Certificates

`kubeadm` automatically renews control-plane certificates during `kubeadm upgrade apply`. If you need to renew them manually before expiry:

```bash
sudo kubeadm certs renew all
```

> **Important:** Renewing files on disk does **not** automatically reload already-running control-plane static Pods (Pods managed directly by `kubelet` from YAML manifests in `/etc/kubernetes/manifests/`)—just like picking up a new badge at HR doesn't change the old one already clipped on your shirt until you **step out and walk back in**. After running `kubeadm certs renew all`, restart `kube-apiserver`, `kube-controller-manager`, `kube-scheduler`, and `etcd` (for example, by moving their manifests out of `/etc/kubernetes/manifests/` briefly and moving them back, or using `crictl`, the container runtime CLI, to stop those containers so `kubelet` recreates them).

### External CA Mode & `v1beta4` Customization

- **External CA mode:** If your organization already runs an internal root CA, you can supply your own CA certificates in `/etc/kubernetes/pki/` without storing `ca.key` on control-plane nodes. In that setup, `kubeadm` cannot self-sign renewals on demand, so you manage leaf issuance through your external PKI pipeline.
- **`kubeadm.k8s.io/v1beta4` options:** In addition to customizing `certificateValidityPeriod` and `caCertificateValidityPeriod`, `v1beta4` lets you select modern or post-quantum `encryptionAlgorithm` choices (`RSA-2048/3072/4096`, `ECDSA-P256/P384`, `ML-DSA-44/65/87`) across generated PKI keys.

---

## 7. `ServiceAccount` Signing Keys (`sa.pub` & `sa.key`)

It is easy to lump `sa.pub` and `sa.key` in with the rest of `/etc/kubernetes/pki/`, yet they serve a completely different purpose: **minting and checking temporary visitor wristbands (JWTs)**, not TLS transport.

1. When a Pod needs a ServiceAccount token (projected via the `TokenRequest` API), **`kube-apiserver`** or **`kube-controller-manager`** uses the **stamp machine (`sa.key`)** to issue a compact JSON Web Token.
2. When that Pod calls `https://<apiserver>:6443`, **`kube-apiserver`** checks the wristband with the matching **gate scanner (`sa.pub`)**.
3. Because there is **no X.509 passport wrapper** around `sa.pub`, there is **no expiration date** on the key pair itself—only on each short-lived wristband (JWT) handed to a Pod.
4. Rotate `sa.key` carefully by supplying multiple verification keys (`--service-account-key-file` accepts repeated flags on `kube-apiserver`) so existing Pods continue validating cleanly while new tokens are signed with the new `--service-account-signing-key-file`.

---

## Summary

Every file inside `/etc/kubernetes/pki/` and `/etc/kubernetes/*.conf` belongs to a clean, intentional design:

- **Three isolated CA trust domains** (`ca`, `etcd/ca`, `front-proxy-ca`) limit blast radius between the API server, etcd storage, and extension API servers.
- **One direction rule** separates `serverAuth` listeners from `clientAuth` callers, with `etcd/peer.crt` and `etcd/server.crt` enforcing both roles for mutual authentication.
- **One non-X.509 key pair** (`sa.key` / `sa.pub`) handles ServiceAccount JWT signing without an expiration clock.
- **Two operational habits** prevent surprises: know that `super-admin.conf` exists on v1.29+ `init` nodes, and remember to restart static Pods after running `kubeadm certs renew all` while checking `kubelet-client-current.pem` separately.

<p class="mfig-source-note"><strong>Primary Sources (Canonical References):</strong> <a href="https://kubernetes.io/docs/setup/best-practices/certificates/" target="_blank" rel="noopener noreferrer">PKI certificates and requirements | Kubernetes</a> · <a href="https://kubernetes.io/docs/tasks/administer-cluster/kubeadm/kubeadm-certs/" target="_blank" rel="noopener noreferrer">Certificate Management with kubeadm | Kubernetes</a> · <a href="https://kubernetes.io/docs/reference/setup-tools/kubeadm/kubeadm-certs/" target="_blank" rel="noopener noreferrer">kubeadm certs | Kubernetes</a> · <a href="https://kubernetes.io/docs/reference/access-authn-authz/kubelet-tls-bootstrapping/" target="_blank" rel="noopener noreferrer">TLS bootstrapping | Kubernetes</a> · <a href="https://kubernetes.io/docs/tasks/tls/certificate-rotation/" target="_blank" rel="noopener noreferrer">Configure Certificate Rotation for the Kubelet | Kubernetes</a> · <a href="https://kubernetes.io/docs/tasks/extend-kubernetes/configure-aggregation-layer/" target="_blank" rel="noopener noreferrer">Configure the Aggregation Layer | Kubernetes</a> · <a href="https://kubernetes.io/docs/concepts/security/service-accounts/" target="_blank" rel="noopener noreferrer">Service Accounts | Kubernetes</a> · <a href="https://kubernetes.io/docs/reference/config-api/kubeadm-config.v1beta4/" target="_blank" rel="noopener noreferrer">kubeadm Configuration (v1beta4) | Kubernetes</a> · <a href="https://kubernetes.io/docs/concepts/cluster-administration/certificates/" target="_blank" rel="noopener noreferrer">Certificates | Kubernetes</a> · <a href="https://kubernetes.io/docs/reference/access-authn-authz/authentication/" target="_blank" rel="noopener noreferrer">Authenticating | Kubernetes</a> · <a href="https://kubernetes.io/docs/reference/setup-tools/kubeadm/kubeadm-init/" target="_blank" rel="noopener noreferrer">kubeadm init | Kubernetes</a> · <a href="https://kubernetes.io/blog/2023/12/13/kubernetes-v1-29-release/" target="_blank" rel="noopener noreferrer">Kubernetes v1.29: Mandala | Kubernetes</a> · <a href="https://etcd.io/docs/v3.5/op-guide/security/" target="_blank" rel="noopener noreferrer">Transport security model | etcd</a> · <a href="https://raw.githubusercontent.com/kubernetes/kubernetes/master/cmd/kubeadm/app/phases/certs/certlist.go" target="_blank" rel="noopener noreferrer">kubeadm certlist.go (kubernetes/kubernetes)</a>.</p>
