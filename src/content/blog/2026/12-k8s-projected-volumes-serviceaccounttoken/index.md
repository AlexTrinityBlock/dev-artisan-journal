---
title: "Kubernetes Projected Volumes & serviceAccountToken: How Bound, Auto-Rotating Pod Identity Actually Works"
description: "A deep dive into Kubernetes projected volumes and serviceAccountToken: the 6 volume sources, TokenRequest API rotation (80% TTL or 24h), JWT claims, control-plane flags, legacy Secret comparisons, real-world OIDC federation, and 4 production pitfalls."
pubDate: 2026-12-27T08:45:00+01:00
category: "Kubernetes"
tags: ["Kubernetes", "Security", "ServiceAccount", "Storage", "OIDC", "Cloud Native"]
keywords: ["Kubernetes", "projected volume", "serviceAccountToken", "TokenRequest API", "BoundServiceAccountTokenVolume", "KEP-1205", "expirationSeconds", "audience", "subPath", "kube-api-access", "OIDC Discovery", "IRSA", "Workload Identity", "clusterTrustBundle", "podCertificate", "0600", "LegacyServiceAccountTokenTracking", "kube-root-ca.crt", "automountServiceAccountToken", "HashiCorp Vault Kubernetes auth", "SPIFFE SPIRE mTLS", "JWT token rotation"]
cardImage: "./cover.webp"
cardImageAlt: "Editorial diagram cover summarizing Kubernetes projected volumes, serviceAccountToken binding, and automatic token rotation"
readTime: "10 min read"
featured: false
author: "Alex.Hsiao"
---

# Kubernetes Projected Volumes & `serviceAccountToken`: How Bound, Auto-Rotating Pod Identity Actually Works

For years, every Pod in Kubernetes proved who it was to the API server using a **static, non-expiring JWT (JSON Web Token)** stored inside a `Secret` object. Imagine giving someone an **untraceable spare house key copied onto sticky notes that never expires**—if it leaked from a debug log, a backup snapshot, or a compromised sidecar, anyone holding it could walk right in until someone manually deleted the Secret or rotated the cluster signing key.

Kubernetes replaced that fragile default with **projected volumes** and bound **`serviceAccountToken`** mounts. Think of it like upgrading to a **modern hotel keycard**: issued only to one guest, stamped for one specific door, expiring automatically after an hour, and quietly replaced by the front desk before it stops working—with zero container restarts.

<p class="mfig-source-note"><strong>Primary Sources:</strong> Official concept docs: <a href="https://kubernetes.io/docs/concepts/storage/projected-volumes/#serviceaccounttoken" target="_blank" rel="noopener noreferrer">Projected Volumes | Kubernetes</a> · Configuration guide: <a href="https://kubernetes.io/docs/tasks/configure-pod-container/configure-service-account/" target="_blank" rel="noopener noreferrer">Configure Service Accounts for Pods | Kubernetes</a> · Design proposal: <a href="https://github.com/kubernetes/enhancements/blob/master/keps/sig-auth/1205-bound-service-account-tokens/README.md" target="_blank" rel="noopener noreferrer">KEP-1205: Bound Service Account Tokens</a>.</p>

<figure class="mfig"><img src="/images/k8s-projected-volumes-serviceaccounttoken/kubernetes-logo.svg" alt="Official CNCF Kubernetes wheel emblem" width="96" height="96" loading="lazy" /><figcaption><strong>Kubernetes Pod Identity Architecture.</strong> All behaviors, field defaults, rotation rules, and version milestones in this guide follow official CNCF Kubernetes documentation and KEP-1205 (Kubernetes Enhancement Proposal).</figcaption></figure>

> **TL;DR in 15 seconds:**
> - **Projected Volume** = One slim **wallet/lanyard** carrying your ID card, room key, office map, and entry pass together—instead of juggling four separate folders.
> - **Bound `serviceAccountToken`** = A **hotel keycard** for one guest and one door that expires automatically (default 1 hour)—not a permanent spare house key on sticky notes.
> - **Auto-rotation** = The front desk slips a **fresh card into your pocket at minute 48** of a 60-minute stay, so your app keeps running—as long as it actually checks its pocket for the new card!

---

## 1. What Is a Projected Volume?

A **`projected` volume** maps several existing volume sources into **one single directory** inside a Pod. In everyday terms, it is like **putting your ID card, room key, office map, and entry pass into one slim wallet or lanyard** instead of carrying four separate folders everywhere. Rather than scattering three or four `volumeMounts` across `/etc/` and `/var/run/`, you group related configuration, metadata, certificates, and credentials under a single mount path. All projected sources must belong to the **same namespace** as the Pod (except cluster-scoped trust bundles where applicable).

> **The real essence:** `projected` isn't about dumping everything into one messy junk drawer—it is the only safe assembly pattern when **the backend is forced to store things separately** (tokens, certs, configs, and metadata each have different owners and lifecycles), yet **the frontend expects to read them as one unified directory that keeps updating itself**.

Kubernetes supports **six** source types inside `spec.volumes[].projected.sources`:

| Source Type | Purpose | Maturity Status |
| :--- | :--- | :--- |
| **`secret`** | Projects selected keys from a Secret into the shared directory. | Stable (GA — General Availability) |
| **`downwardAPI`** | Exposes Pod/container metadata (such as `metadata.namespace` or labels) as files. | Stable (GA) |
| **`configMap`** | Projects selected keys from a ConfigMap (such as `kube-root-ca.crt`). | Stable (GA) |
| **`serviceAccountToken`** | Injects a short-lived, bound JWT obtained via the `TokenRequest` API. | Stable (GA, v1.20 / v1.22) |
| **`clusterTrustBundle`** | Projects X.509 trust bundles for TLS (Transport Layer Security) / mTLS (mutual TLS) verification across cluster workloads. | Alpha v1.29 → **Stable v1.37** |
| **`podCertificate`** | Projects Pod-specific X.509 client/server certificates signed by a cluster signer. | Alpha v1.34 → **Stable v1.37** |

<figure class="mfig"><img src="/images/k8s-projected-volumes-serviceaccounttoken/fig01-projected-volume-anatomy.svg" alt="Anatomy of a Kubernetes projected volume combining secret, downwardAPI, configMap, serviceAccountToken, and clusterTrustBundle/podCertificate sources into /var/run/secrets/tokens/" width="960" height="500" loading="lazy" /><figcaption><strong>Projected volume anatomy.</strong> Multiple sources—<code>secret</code>, <code>downwardAPI</code>, <code>configMap</code>, <code>serviceAccountToken</code>, and X.509 certificate sources—are merged into a single mount directory inside the Pod (e.g., <code>/var/run/secrets/tokens/</code>).</figcaption></figure>

A minimal combined example using `secret`, `downwardAPI`, and `configMap` looks like this:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: combined-projected-demo
spec:
  containers:
    - name: app
      image: busybox:1.36
      command: ["sleep", "3600"]
      volumeMounts:
        - name: all-in-one
          mountPath: /projected-volume
          readOnly: true
  volumes:
    - name: all-in-one
      projected:
        defaultMode: 0440
        sources:
          - secret:
              name: mysecret
              items:
                - key: username
                  path: my-group/my-username
          - downwardAPI:
              items:
                - path: labels
                  fieldRef:
                    fieldPath: metadata.labels
          - configMap:
              name: myconfigmap
              items:
                - key: config
                  path: my-group/my-config
                  mode: 0400
```

> **Mode rule:** `defaultMode` is set **only at the `projected` level**, not on individual sources. If a specific file needs tighter permissions, override it per entry with `items[].mode`.

---

## 2. Inside `serviceAccountToken`: Fields, YAML, and JWT Anatomy

If a projected volume is your wallet, **`serviceAccountToken`** is the **modern hotel keycard** inside it. Unlike a legacy static Secret token (an untraceable spare house key copied onto sticky notes that never expires), this card is issued for one specific guest, stamped for one specific door, and set to expire automatically.

When you declare a `serviceAccountToken` source inside a projected volume, three fields govern the issued token:

| Field | Required | Default | Behavior & Constraints |
| :--- | :--- | :--- | :--- |
| **`path`** | Yes | — | Relative file path inside the volume mount point (for example, `token`). |
| **`audience`** | No | API server identifier | Sets the JWT `aud` claim to the intended recipient (matches the first `--api-audiences` / `--service-account-issuer` value when omitted). Think of it as a badge stamped **"Lobby Gym Only"** or **"Pool Only"**: if someone tries to swipe the gym pass at the vault door, the door reader rejects it immediately. Recipients **must** verify their identifier appears in `aud`. |
| **`expirationSeconds`** | No | `3600` (1 hour) | Desired lifetime in seconds—how long the keycard stays valid. Minimum is **`600`** (10 minutes). Capped cluster-wide by `--service-account-max-token-expiration` on `kube-apiserver` (the cluster API server). |

### Explicit `serviceAccountToken` Volume

Here is a canonical Pod spec requesting a scoped token for an audience named `api` with a 1-hour lifetime:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: sa-token-test
spec:
  containers:
    - name: nginx
      image: nginx:1.27
      volumeMounts:
        - mountPath: /var/run/secrets/tokens
          name: vault-token
  serviceAccountName: build-robot
  volumes:
    - name: vault-token
      projected:
        sources:
          - serviceAccountToken:
              audience: api
              expirationSeconds: 3600
              path: token
```

### Auto-Injected `kube-api-access-<random-suffix>`

When `automountServiceAccountToken` is not disabled, the API server's `ServiceAccount` admission controller automatically injects a projected volume named `kube-api-access-<random-suffix>` mounted at `/var/run/secrets/kubernetes.io/serviceaccount`. It bundles **three** sources together:

```yaml
volumes:
  - name: kube-api-access-xxxxx
    projected:
      defaultMode: 420 # octal 0644
      sources:
        - serviceAccountToken:
            expirationSeconds: 3607
            path: token
        - configMap:
            items:
              - key: ca.crt
                path: ca.crt
            name: kube-root-ca.crt
        - downwardAPI:
            items:
              - fieldRef:
                  apiVersion: v1
                  fieldPath: metadata.namespace
                path: namespace
```

Notice the three files your in-cluster client libraries expect: `token`, `ca.crt` (the Certificate Authority public certificate from the automatically managed `kube-root-ca.crt` ConfigMap), and `namespace`.

### Decoded JWT Payload

Unlike legacy Secret tokens, a bound `serviceAccountToken` carries rich binding claims under `kubernetes.io`, plus standard RFC 7519 timing and audience fields:

```json
{
  "aud": [
    "api"
  ],
  "exp": 1700003600,
  "iat": 1700000000,
  "iss": "https://kubernetes.default.svc.cluster.local",
  "jti": "c8f1a2b3-4d5e-6f7a-8b9c-0d1e2f3a4b5c",
  "kubernetes.io": {
    "namespace": "default",
    "node": {
      "name": "worker-node-01",
      "uid": "11111111-2222-3333-4444-555555555555"
    },
    "pod": {
      "name": "sa-token-test",
      "uid": "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee"
    },
    "serviceaccount": {
      "name": "build-robot",
      "uid": "99999999-8888-7777-6666-555555555555"
    },
    "warnafter": 1700003607
  },
  "nbf": 1700000000,
  "sub": "system:serviceaccount:default:build-robot"
}
```

The `kubernetes.io.pod.uid` and `kubernetes.io.node.uid` claims (using each object's `UID`, or Unique Identifier) are what make the token **object-bound**: think of it as a pass **magnetically tied to one specific room check-in**. The moment you check out—meaning the referenced Pod, ServiceAccount, or Node is deleted—the door reader (API server) rejects that token immediately.

> **Quick claim legend:** `aud` = audience (who the token is for) · `iss` = issuer (who signed it) · `sub` = subject (who it represents) · `iat` = issued at · `nbf` = not valid before · `exp` = expiration time · `jti` = unique token ID · `warnafter` = timestamp after which the API server logs a warning if the client is still presenting an unrefreshed token.

---

## 3. How Kubelet Rotates Tokens (`TokenRequest` API)

Behind the scenes, the kubelet (the Kubernetes node agent running on each worker machine) acts like a **quiet, punctual hotel front desk**. It manages the entire lifecycle of every `serviceAccountToken` source by calling the **`TokenRequest` API** (`authentication.k8s.io/v1`) on `kube-apiserver`:

1. **Initial issuance:** Before starting the container, the kubelet requests a token for the Pod's ServiceAccount, binding it to the Pod's name and UID, and places it inside the projected volume directory.
2. **Proactive refresh trigger:** The kubelet automatically slips a freshly printed keycard into your pocket before the old one stops working—specifically when a token becomes **older than 80% of its TTL (Time-to-Live), OR older than 24 hours**, whichever comes first.
   - For a `3600s` (60 min) token, rotation triggers around **minute 48**, leaving a **12-minute grace overlap** before the old pass stops working.
   - For a very long TTL such as `864000s` (10 days), the kubelet **still rotates it every 24 hours** because the 24-hour cap hits first.
3. **Atomic swap without restarts:** The kubelet writes the new token and atomically updates the projected volume symlink—just like swapping cards without making you move rooms. Your container does **not** restart.
4. **Application reload obligation:** Here is the catch that trips up many teams—**even if the front desk slips a fresh card into your pocket, if you keep swiping the old card you memorized or taped to your hand, the door will still lock you out.** Because the file contents change on disk, your application must re-read the token file periodically instead of caching it once at startup. Official Kubernetes docs note that reloading every **~5 minutes** is often sufficient for default TTLs.

<figure class="mfig"><img src="/images/k8s-projected-volumes-serviceaccounttoken/fig02-token-rotation-lifecycle.svg" alt="Four-step kubelet TokenRequest rotation lifecycle and 0m to 72m timeline showing 80 percent TTL refresh at 48m and 12m grace overlap" width="960" height="450" loading="lazy" /><figcaption><strong>Automatic token rotation lifecycle.</strong> With a default <code>expirationSeconds: 3600</code>, kubelet refreshes the token via <code>TokenRequest</code> at ~48 minutes (80% TTL), leaving a 12-minute overlap window before the old JWT expires at 60 minutes.</figcaption></figure>

Two additional security details matter in production:

- **No per-token revocation API:** Kubernetes does not expose a button to cancel a single bound JWT early. Just like a pass tied to a room check-in, to cancel it immediately you **check the guest out—delete the Pod** (or delete the ServiceAccount or Node it is bound to).
- **File permissions (`0600` on Linux):** On Linux, if **every container in the Pod runs with the same `runAsUser`**, the kubelet sets ownership of the projected token file to that UID with mode **`0600`** (owner read/write only). Any ephemeral container added later must match that `runAsUser` to read it. On Windows, projected token files receive default ACLs (Access Control Lists) granting access to `BUILTIN\Administrators`, `NT AUTHORITY\SYSTEM`, and `BUILTIN\Users`.

---

## 4. Control-Plane Flags & OIDC Verification

How does another building (or cloud service) know your keycard is legit? Bound tokens rely on asymmetric signing and **OIDC (OpenID Connect)** issuer metadata configured on `kube-apiserver`:

| `kube-apiserver` Flag | Role |
| :--- | :--- |
| **`--service-account-issuer`** | Sets the `iss` claim and OIDC Discovery URL. Accepts **multiple values** since Kubernetes **v1.22** to support non-disruptive issuer URL rotation (first value is used when signing new tokens). |
| **`--service-account-key-file`** | Path to PEM-encoded (text-based cryptographic format) public key(s) used to verify presented ServiceAccount tokens. Supports multiple files for key rotation. |
| **`--service-account-signing-key-file`** | Path to the private key used to sign newly issued ServiceAccount tokens. |
| **`--api-audiences`** | Identifiers that the API server itself accepts in the `aud` claim. Defaults to the first `--service-account-issuer` when not explicitly set. |
| **`--service-account-max-token-expiration`** | Hard upper bound on `expirationSeconds` accepted by the `TokenRequest` API cluster-wide. |

When an external system (such as AWS STS — Security Token Service, GCP IAM — Identity and Access Management, or HashiCorp Vault) receives a projected token, it verifies the signature against the cluster's published **OIDC Discovery JWKS (JSON Web Key Set)** endpoint and checks that the token's `aud` claim matches its own expected audience—preventing a token meant for one service from being replayed against another.

---

## 5. Legacy Secret Tokens vs. Projected `serviceAccountToken`

Put side by side, this is the difference between a **spare house key scribbled on sticky notes** and a **modern hotel keycard**:

<figure class="mfig"><img src="/images/k8s-projected-volumes-serviceaccounttoken/fig03-legacy-vs-projected-security.svg" alt="Side-by-side security comparison between legacy Secret tokens and projected serviceAccountToken across lifetime, audience, binding, storage, and rotation" width="960" height="476" loading="lazy" /><figcaption><strong>Legacy Secret tokens vs. projected <code>serviceAccountToken</code>.</strong> Bound projected tokens shrink blast radius across all five dimensions: finite lifetime, explicit audience scoping, Pod/Node object binding, ephemeral tmpfs storage, and automatic kubelet rotation.</figcaption></figure>

| Dimension | Legacy `Secret` Token (`kubernetes.io/service-account-token`) | Projected `serviceAccountToken` (`TokenRequest` API) |
| :--- | :--- | :--- |
| **Storage** | Persisted in **etcd** (Kubernetes' cluster database) inside a `Secret` object. | Stored in memory-backed **tmpfs** on the node; never persisted in etcd. |
| **Lifetime** | **Never expires** until manually deleted or signing key rotates. | **Time-bound** (default `3600s`, min `600s`, capped by cluster max). |
| **Rotation** | Manual only. | **Automatic** via kubelet at 80% TTL or 24h (whichever is earlier). |
| **Audience (`aud`)** | None (implicitly valid everywhere trusting the cluster key). | **Explicit `aud` claim** scoped to the intended recipient. |
| **Object Binding** | Bound only to the `ServiceAccount`. | Bound to **Pod, ServiceAccount, and Node** UIDs. |
| **Invalidation** | Delete the `Secret` (or rotate cluster signing keys). | **Delete the Pod** (or ServiceAccount / Node); wait for short `exp`. |
| **Default Injection** | Mounted from the auto-generated Secret. | Auto-injected via **`kube-api-access-<random-suffix>`**. |
| **Auto-Creation** | **Stopped in Kubernetes v1.24.** | Standard default for all Pods. |
| **Legacy Cleanup** | `LegacyServiceAccountTokenTracking` annotates unused Secrets and cleans them up every **24 hours** (configurable). | No orphaned Secret objects left behind when Pods terminate. |

---

## 6. Kubernetes Version Timeline

| Release | Milestone |
| :--- | :--- |
| **v1.20** | Projected `serviceAccountToken` volumes reach **GA**. |
| **v1.21** | Service Account **OIDC issuer discovery** reaches **GA**. |
| **v1.22** | **`BoundServiceAccountTokenVolume`** becomes **GA** by default; `--service-account-issuer` gains multi-issuer support. |
| **v1.24** | Kubernetes **stops auto-creating** Secret-based ServiceAccount tokens. |
| **v1.29** | `clusterTrustBundle` projected volume source introduced as **Alpha**. |
| **v1.34** | `podCertificate` projected volume source introduced as **Alpha**. |
| **v1.37** | Both **`clusterTrustBundle`** and **`podCertificate`** graduate to **Stable (GA)**. |

---

## 7. Real-World Ecosystem Use Cases

In practice, projected `serviceAccountToken` volumes are how modern cloud-native apps stop keeping permanent master passwords lying around. Instead, your Pod walks up to AWS, GCP, Azure, or Vault and flashes a short-lived, audience-stamped keycard:

| Ecosystem Pattern | How It Uses Projected `serviceAccountToken` |
| :--- | :--- |
| **AWS EKS IRSA** | EKS (Elastic Kubernetes Service) **IRSA** (IAM Roles for Service Accounts) mounts a token with `audience: sts.amazonaws.com`; AWS SDK calls `AssumeRoleWithWebIdentity` to exchange the JWT for temporary IAM credentials. |
| **GCP GKE Workload Identity** | GKE (Google Kubernetes Engine) federates the Kubernetes Pod identity via OIDC so workloads exchange short-lived tokens for Google Cloud IAM access tokens without JSON service keys. |
| **Azure Workload Identity** | Exchanges the projected OIDC token for Microsoft Entra ID tokens using federated identity credentials. |
| **HashiCorp Vault K8s Auth** | Mounts a dedicated token with `audience: vault` (commonly `expirationSeconds: 7200`) so Vault validates both the signature and audience before issuing dynamic secrets. |
| **SPIFFE / SPIRE & mTLS** | Combines projected identity with **`clusterTrustBundle`** and **`podCertificate`** (Stable in v1.37) to deliver short-lived X.509 **SVIDs** (SPIFFE Verifiable Identity Documents) and trust roots for mutual TLS via SPIFFE (workload identity standard) and its runtime, SPIRE. |
| **Dual-Token Least Privilege** | Sets `automountServiceAccountToken: false` on the Pod, disabling the default API-server token, and explicitly mounts only a narrowly scoped projected token for the single downstream service the container calls. |

---

## 8. When Things Break: 4 Common Pitfalls

1. **Mounting with `subPath` silently freezes token rotation.**
   This is like **photocopying your keycard once at check-in and laminating it**—you stopped looking inside the wallet where the fresh card arrives. The official Kubernetes documentation warns explicitly: *"A container using a projected volume source as a `subPath` volume mount will not receive updates for those volume sources."* Always mount the **directory** (e.g., `/var/run/secrets/tokens`), never an individual file via `subPath: token`.
2. **Reading the token once at startup causes delayed `401 Unauthorized` outages.**
   Everything looks green right after deploy—until minute 60, when the initial keycard expires. If your HTTP client or SDK memorized the first token at startup (like taping the old card to your hand instead of checking your pocket), every call suddenly fails with `401`. Use a modern Kubernetes client library that automatically reloads from disk, or add a lightweight periodic refresh (every ~5 minutes is typically plenty).
3. **Mismatched `audience` or missing `aud` verification.**
   Handing a **"Gym Only"** badge (`audience: api`) to a Vault door expecting **"Vault Only"** (`audience: vault`) gets rejected as expected. The sneakier bug is custom middleware that checks the signature and expiration date while **ignoring `aud`**—like a door guard who only checks that a badge came from the right building, letting any token from anywhere in the cluster walk straight into the vault.
4. **Mixed `runAsUser` values break `0600` ownership.**
   On Linux, kubelet only locks the wallet down with strict `0600` ownership when **all containers in the Pod share the same `runAsUser`**. Mixing a root init container with a non-root app container—or attaching an ephemeral debug container with a different UID—either weakens file permissions or triggers `permission denied` errors.

---

## Key Takeaway

Projected volumes turn Pod credentials from static, cluster-wide secrets into **ephemeral, least-privilege, automatically rotated identities**. When migrating legacy workloads or integrating external systems like AWS IRSA, GCP/Azure Workload Identity, or Vault, three checks cover most production failures: mount the full directory (never `subPath`), scope `audience` explicitly, and verify your application actually re-reads the token from disk before it expires.

---

<p class="mfig-source-note"><strong>Verified Primary Sources:</strong> <a href="https://kubernetes.io/docs/concepts/storage/projected-volumes/" target="_blank" rel="noopener noreferrer">Projected Volumes | Kubernetes</a> · <a href="https://kubernetes.io/docs/tasks/configure-pod-container/configure-service-account/" target="_blank" rel="noopener noreferrer">Configure Service Accounts for Pods | Kubernetes</a> · <a href="https://kubernetes.io/docs/reference/access-authn-authz/service-accounts-admin/" target="_blank" rel="noopener noreferrer">Managing Service Accounts | Kubernetes</a> · <a href="https://kubernetes.io/docs/reference/kubernetes-api/authentication-resources/token-request-v1/" target="_blank" rel="noopener noreferrer">TokenRequest | Kubernetes</a> · <a href="https://kubernetes.io/docs/concepts/security/service-accounts/" target="_blank" rel="noopener noreferrer">Service Accounts | Kubernetes</a> · <a href="https://github.com/kubernetes/enhancements/blob/master/keps/sig-auth/1205-bound-service-account-tokens/README.md" target="_blank" rel="noopener noreferrer">KEP-1205: Bound Service Account Tokens</a>.</p>
