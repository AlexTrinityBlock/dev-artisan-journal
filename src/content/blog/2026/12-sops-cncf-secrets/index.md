---
title: "Ad-Hoc Secret Storage No More: Auditable, Git-Friendly Secrets with CNCF SOPS"
description: "A technical deep dive into CNCF Sandbox project SOPS (v3.13.3): value-only envelope encryption, SHA-512 tamper protection, age and cloud KMS backends, Shamir's Secret Sharing key groups, PostgreSQL auditing, and GitOps workflows."
pubDate: 2026-12-27T14:35:00+01:00
category: "Security"
tags: ["SOPS", "CNCF", "Secrets Management", "GitOps", "Kubernetes", "DevSecOps"]
keywords: ["SOPS", "Secrets OPerationS", "CNCF Sandbox", "getsops", "v3.13.3", "envelope encryption", "AES-256-GCM", "SHA-512 MAC", "age encryption", "post-quantum", "PGP", "GnuPG", "AWS KMS", "Google Cloud KMS", "Azure Key Vault", "HuaweiCloud KMS", "HashiCorp Vault", "OpenBao", "Shamir's Secret Sharing", "key_groups", "shamir_threshold", ".sops.yaml", "sops exec-env", "sops exec-file", "GitOps", "Flux CD", "helm-secrets", "Argo CD", "Kustomize", "Sealed Secrets", "External Secrets Operator", "ESO", "Cosign", "SLSA v0.2", "SPDX SBOM", "MPL-2.0"]
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover for CNCF SOPS showing auditable Git-friendly encrypted secrets and envelope encryption"
readTime: "11 min read"
featured: false
author: "Alex.Hsiao"
---

# Ad-Hoc Secret Storage No More: Auditable, Git-Friendly Secrets with CNCF SOPS

Sending production API keys over chat, pasting database passwords into private wikis, or committing a plaintext `.env` file "just for one quick test" is the software equivalent of **taping your house key under the doormat and telling the whole neighborhood which potted plant hides it**. Everyone means to clean it up later; almost nobody does.

**SOPS (Secrets OPerationS)**—a **CNCF Sandbox** (Cloud Native Computing Foundation early-stage hosted) project originally built at Mozilla—replaces ad-hoc secret sharing with an auditable, Git-friendly workflow. Think of it as swapping sticky-note passwords for a **smart-lock filing cabinet**: it encrypts the **values and comments** inside structured config files—YAML, JSON, ENV (DotEnv key-value files), and INI—while leaving **keys in plaintext**, so teams can keep secrets right alongside infrastructure code, review exact key changes in Pull Requests, and tie decryption to verifiable identities and access logs.

<p class="mfig-source-note"><strong>Primary Sources:</strong> Official Site: <a href="https://getsops.io/" target="_blank" rel="noopener noreferrer">getsops.io</a> · Documentation: <a href="https://getsops.io/docs/" target="_blank" rel="noopener noreferrer">SOPS Docs</a> · Repository: <a href="https://github.com/getsops/sops" target="_blank" rel="noopener noreferrer">getsops/sops</a> · Latest Release: <a href="https://github.com/getsops/sops/releases/tag/v3.13.3" target="_blank" rel="noopener noreferrer">v3.13.3</a> · CNCF Project: <a href="https://www.cncf.io/projects/sops/" target="_blank" rel="noopener noreferrer">cncf.io/projects/sops</a> · Security Model: <a href="https://getsops.io/docs/security/" target="_blank" rel="noopener noreferrer">SOPS Security Model</a>.</p>

<figure class="mfig"><div style="display:flex;align-items:center;justify-content:center;gap:2.5rem;flex-wrap:wrap;padding:1.5rem 1rem;"><img src="/images/sops/official-sops-logo.svg" alt="Official SOPS project icon" width="128" height="128" loading="lazy" /><img src="/images/sops/official-cncf-sandbox.svg" alt="Official CNCF Sandbox horizontal badge" width="359" height="86" loading="lazy" /></div><figcaption><strong>SOPS (CNCF Sandbox, MPL-2.0).</strong> Secrets OPerationS combines an open-source, editor-friendly CLI (command-line interface) with cloud-native governance under the Cloud Native Computing Foundation.</figcaption></figure>

> **At a Glance (`getsops/sops` snapshot, 2026-12-27):**
> - **GitHub Stats:** **24,160 stars** · **1,156 forks** · **475 open issues**
> - **License & Stack:** **MPL-2.0** (Mozilla Public License 2.0) · **Go** (`go 1.26.0` in `go.mod`)
> - **Latest Release:** **`v3.13.3`** (published `2026-07-23`) with **Cosign-signed** checksums/images, **SLSA v0.2** provenance, and **SPDX SBOMs**
> - **Governance:** Created at **Mozilla** in August 2015 · Accepted into **CNCF Sandbox** on **May 17, 2023**

### Plain-Language Cheat Sheet

| Term | Everyday Analogy | Why It Matters |
| :--- | :--- | :--- |
| **Value-only encryption** | Locking every drawer in a labeled filing cabinet | Reviewers see *which* secret changed in Git without seeing the secret itself |
| **Envelope encryption (DEK, Data Encryption Key)** | Locking valuables in a safe, then putting the safe key in a few sealed envelopes | Lets one file be decrypted by multiple teams or cloud KMS (Key Management Service) keys quickly |
| **SHA-512 MAC (Message Authentication Code)** | A tamper-evident wax seal across the entire document | Detects if someone secretly edits, swaps, or deletes an entry in the file |
| **Key Groups & Shamir's Secret Sharing** | A bank vault requiring 2 of 3 managers to turn their keys together | Prevents a single compromised laptop or cloud account from exposing production |
| **`sops exec-env` / `exec-file`** | Whispering a password straight into a running app's ear instead of writing it on a notepad | Avoids leaving plaintext secrets sitting on disk after a command finishes |

---

## 1. From Mozilla Internal Tool to CNCF Sandbox

SOPS began at **Mozilla** on **August 13, 2015**, created by **Adrian Utrilla (`@autrilla`)** and **Julien Vehent (`@jvehent`)**, and was long maintained by **AJ Bahnken (`@ajvb`)**. Drawing inspiration from earlier tools such as `hiera-eyaml`, `credstash`, `sneaker`, and `password store`, the goal was straightforward: give operations teams a single, format-aware editor and CLI for secrets without forcing everyone to deploy a brand-new secrets server first.

On **May 17, 2023**, SOPS was accepted into the **CNCF Sandbox** ([CNCF Project Page](https://www.cncf.io/projects/sops/) · [CNCF Landscape](https://landscape.cncf.io/?item=provisioning--key-management--sops)). Today the project is stewarded by maintainers listed in [`getsops/community/MAINTAINERS.md`](https://github.com/getsops/community/blob/main/MAINTAINERS.md): **Hidde Beydals (`@hiddeco`)**, **Andrew Block (`@sabre1041`, Red Hat)**, **Devin Buhl (`@onedr0p`)**, **Felix Fontein (`@felixfontein`)**, and **Devin Stein (`@devstein`)**.

### Supply-Chain Security in `v3.13.3`

For a tool that protects production credentials, verifying the binary itself matters as much as encrypting the config file. The [`v3.13.3` release](https://github.com/getsops/sops/releases/tag/v3.13.3) (published `2026-07-23`) ships with verifiable supply-chain metadata:

- **Cosign-signed** (Sigstore's signing tool) checksums and container images using GitHub **OIDC** (OpenID Connect short-lived identity tokens) keyless signing—like checking the unbroken factory seal on a charger before plugging it in.
- **SLSA** (Supply-chain Levels for Software Artifacts) **v0.2 in-toto** provenance (standardized build-attestation format), verifiable with `slsa-verifier`—a build-time birth certificate proving *which* assembly line compiled the release.
- **SPDX** (Software Package Data Exchange) **SBOMs** (Software Bills of Materials) published alongside release binaries (`<binary>.spdx.sbom.json`)—an ingredient label listing every software component tucked inside.
- **Multi-arch container images** (Debian slim and Alpine variants) for `linux/amd64` and `linux/arm64`:
  - `ghcr.io/getsops/sops:v3.13.3`
  - `quay.io/getsops/sops:v3.13.3`

---

## 2. Why Value-Only Encryption Changes Git Workflows

Whole-file encryption (like encrypting an entire `.env.gpg` blob) solves storage confidentiality, but it breaks Git collaboration. It is like **sealing an entire moving box in black tape with no label**: every time something changes, you get an opaque binary diff where nobody can tell whether a teammate rotated a staging webhook token or accidentally deleted a production database URL.

SOPS switches to a **labeled filing cabinet with locked drawers** across **YAML**, **JSON**, **ENV**, and **INI**:

- **Keys stay plaintext** so `git diff` and Pull Request reviews remain readable.
- **Values and comments are encrypted**, ensuring commented-out old passwords or debug notes never leak into repository history.
- **Selective controls** let you fine-tune what gets encrypted via `unencrypted_suffix` and regular expression (`regex`) pattern rules (`encrypted_regex`, `unencrypted_regex`).
- **BINARY mode** encrypts an arbitrary file (such as a TLS/HTTPS certificate or license blob) as a single payload when structured parsing does not apply.
- **Backward compatibility** preserves support for the **1.0 file format**, keeping long-lived repositories decryptable across upgrades.

<figure class="mfig"><img src="/images/sops/official-sops-cli.avif" alt="Official SOPS CLI demo showing vim editing example.yaml with plaintext keys and AES-256-GCM encrypted values" width="800" height="450" loading="lazy" /><figcaption><strong>SOPS in action.</strong> Keys remain human-readable in YAML while values are stored as <code>ENC[AES256_GCM,...]</code> envelopes. <em>Source: <a href="https://github.com/getsops/sops" target="_blank" rel="noopener noreferrer">getsops/sops</a>.</em></figcaption></figure>

<figure class="mfig"><img src="/images/sops/fig02-git-diff-and-audit-flow.svg" alt="Comparison diagram contrasting ad-hoc plaintext .env sharing with SOPS encrypted GitOps Pull Request diffs and audit logs" width="960" height="460" loading="lazy" /><figcaption><strong>Ad-hoc <code>.env</code> sharing vs. SOPS + GitOps.</strong> Moving secrets into version control with value-only encryption replaces untracked chat handoffs with reviewable Pull Requests, Git blame history, and verifiable KMS/database audit trails.</figcaption></figure>

---

## 3. Envelope Encryption & Tamper Protection (MAC)

Rather than asking a cloud KMS or hardware key to encrypt every single line of a YAML file individually, SOPS uses **envelope encryption**:

<figure class="mfig"><img src="/images/sops/fig01-sops-envelope-encryption.svg" alt="SOPS envelope encryption architecture showing a 256-bit DEK encrypting values with AES-256-GCM, computing a SHA-512 MAC, and storing encrypted DEK copies in sops metadata" width="960" height="480" loading="lazy" /><figcaption><strong>SOPS envelope encryption and MAC pipeline.</strong> One random 256-bit DEK encrypts every value and comment via AES-256-GCM. The DEK itself is wrapped by each configured master key and stored in the file's <code>sops</code> metadata block.</figcaption></figure>

1. **Per-file 256-bit DEK:** SOPS generates a random 256-bit symmetric **Data Encryption Key (DEK)** for each file—think of it as one sturdy padlock key dedicated to that single safe.
2. **AES-256-GCM per value:** Each value (and comment) is locked with that DEK using **AES-256-GCM** (a standard authenticated encryption cipher that both locks data and verifies integrity), producing structured strings like `ENC[AES256_GCM,data:...,iv:...,tag:...,type:...]`.
3. **Minimal Git diffs via stashed IVs:** When you decrypt, edit a single field, and re-encrypt, SOPS stashes the original initialization vectors (IVs) in memory. It is like leaving every untouched drawer's lock undisturbed so **unchanged values keep identical ciphertexts** in `git diff`.
4. **Master key wrapping:** Copies of the DEK are sealed inside separate "envelopes"—encrypted by each configured master key (for example, an `age` key, a PGP key, or a cloud KMS key)—and saved in the file's `sops` metadata block.
5. **SHA-512 MAC tamper protection:** SOPS stamps a **tamper-evident wax seal** across the file by computing a **SHA-512** cryptographic fingerprint as a **Message Authentication Code (MAC)** over all keys and values (or only encrypted values when `MACOnlyEncrypted` is enabled), encrypting that MAC with the DEK, and storing it in `sops.mac`. On decryption, if anyone secretly edits, swaps, or deletes an entry, the seal breaks and SOPS throws a **`MacMismatch`** error.

---

## 4. Key Backends, Key Groups & Shamir's Secret Sharing

SOPS separates **file encryption** from **master key storage**. In everyday terms, **offline keys** (`age`, PGP) are like carrying a brass key in your pocket—fast, simple, and usable without Wi-Fi—while **online KMS backends** work like a bank counter that checks your ID and records every visit in a ledger:

| Category | Supported Backends | Practical Notes |
| :--- | :--- | :--- |
| **Offline** | **`age`** | Modern, lightweight encryption supporting **X25519** elliptic-curve keys, **SSH** (Secure Shell: `ssh-ed25519` / `ssh-rsa`) recipients, and hybrid post-quantum encryption (designed to resist future quantum computers; noted on [`getsops.io`](https://getsops.io/)) |
| **Offline** | **PGP / GnuPG** | Traditional PGP (Pretty Good Privacy) / GnuPG (GNU Privacy Guard) keyring workflow; avoid weak asymmetric **RSA** keys (`<2048-bit`) |
| **Online KMS** | **AWS KMS** | Integrates with **IAM** (Identity and Access Management) roles and records every DEK decrypt in AWS CloudTrail |
| **Online KMS** | **Google Cloud KMS** | Integrates with **GCP** (Google Cloud Platform) IAM and logs usage in Cloud Audit Logs |
| **Online KMS** | **Azure Key Vault** | Managed keys with Azure **RBAC** (role-based access control) and diagnostic logging |
| **Online KMS** | **HuaweiCloud KMS** | Cloud-managed KMS key wrapping |
| **Secret Engine** | **HashiCorp Vault / OpenBao** | Uses the **Transit** encryption-as-a-service engine over `hc_vault_transit_uri` (OpenBao is the open-source fork of Vault) |

### Key Groups & Shamir's Secret Sharing

By default, **any single master key** listed in a file's `sops` metadata can decrypt the DEK. For high-sensitivity production secrets, that single-key convenience can become a single point of failure.

With **`key_groups`** and **`shamir_threshold`** (managed via `sops groups add` / `sops groups delete`), SOPS switches to a **bank-vault rule** powered by **Shamir's Secret Sharing**: it splits the DEK across multiple groups so **at least `shamir_threshold` distinct branch managers** must turn their keys together before the vault opens.

<figure class="mfig"><img src="/images/sops/fig03-key-groups-shamir.svg" alt="Diagram of SOPS key groups and Shamir's Secret Sharing with shamir_threshold set to 2 out of 3 groups" width="960" height="470" loading="lazy" /><figcaption><strong>Quorum decryption with <code>key_groups</code> and <code>shamir_threshold: 2</code>.</strong> Splitting the DEK across independent groups (such as Cloud KMS, Security Team <code>age</code> keys, and Hardware/PGP escrow) ensures no single compromised account can unlock production secrets alone.</figcaption></figure>

### Declarative `.sops.yaml` Creation Rules

Think of `.sops.yaml` at your repository root as the **office SOP taped to the filing cabinet**: whenever a developer creates a new secret file, SOPS automatically picks the right locks so nobody has to memorize long key flags:

```yaml
creation_rules:
  - path_regex: secrets/prod/.*\.yaml$
    encrypted_regex: ^(data|stringData)$
    shamir_threshold: 2
    key_groups:
      - kms:
          - arn: arn:aws:kms:us-east-1:123456789012:key/prod-primary
        gcp_kms:
          - resource_id: projects/my-org/locations/global/keyRings/sops/cryptoKeys/prod
      - azure_kv:
          - vault_url: https://my-prod-vault.vault.azure.net
            name: sops-prod-key
            version: 0123456789abcdef
        hc_vault_transit_uri: https://vault.example.com/v1/transit/keys/sops-prod
      - age:
          - age1ql3z7hjy54pw3hyww5ayyfg7zqgvc7w3j2elw8zmrj2kg5sfn9aqmcac8p

  - path_regex: secrets/dev/.*\.yaml$
    age:
      - age1ql3z7hjy54pw3hyww5ayyfg7zqgvc7w3j2elw8zmrj2kg5sfn9aqmcac8p
```

The same file schema cleanly covers `path_regex`, `encrypted_regex`, `age`, `kms`, `gcp_kms`, `azure_kv`, `hc_vault_transit_uri`, `key_groups`, and `shamir_threshold`.

---

## 5. Essential CLI Workflow & In-Memory Execution

Day-to-day work with SOPS revolves around seven core commands:

| Command | Purpose |
| :--- | :--- |
| **`sops edit <file>`** | Decrypts to a temporary buffer in your `$EDITOR`, re-encrypts changed values on save, and preserves unchanged ciphertexts |
| **`sops encrypt <file>`** | Encrypts a plaintext file (matching `.sops.yaml` rules) for storage in Git |
| **`sops decrypt <file>`** | Decrypts an encrypted file to stdout (standard output) or a target output |
| **`sops updatekeys <file>`** | Re-wraps the file's DEK after you add or remove master keys in `.sops.yaml` |
| **`sops rotate <file>`** | Generates a brand-new 256-bit DEK and re-encrypts all values (required after revoking access) |
| **`sops exec-env <file> '<cmd>'`** | Injects decrypted key/value pairs directly into the child process's environment variables |
| **`sops exec-file <file> '<cmd>'`** | Passes the decrypted file to a child process via an in-memory **FIFO** (named pipe) by default |

For **`sops exec-file`**, SOPS acts like **whispering a password straight into a running app's ear instead of writing it on a notepad**: it streams the decrypted file through a **FIFO in memory** by default so nothing sits on disk. If a target tool insists on a regular seekable file, you can fall back with `--no-fifo`, and you can drop privileges before executing the child command with `--user`.

> **Quick mental model — `updatekeys` vs. `rotate`:** Running `sops updatekeys` is like **slipping a copy of the safe key into a new roommate's envelope**. Running `sops rotate` is **changing the actual lock cylinder** inside the safe—essential whenever someone leaves the house.

```bash
# Edit an encrypted Kubernetes secret using $EDITOR
sops edit secrets/prod/database.yaml

# Re-wrap DEKs after updating .sops.yaml recipients
sops updatekeys secrets/prod/database.yaml

# Rotate the DEK and re-encrypt every value inside the file
sops rotate -i secrets/prod/database.yaml

# Run a command with secrets injected into memory (no plaintext file on disk)
sops exec-env secrets/prod/app.env 'node server.js'

# Pass a decrypted config via FIFO in memory (use --no-fifo only if required)
sops exec-file secrets/prod/kubeconfig.yaml 'kubectl --kubeconfig={} get nodes'
```

---

## 6. Auditing & GitOps Integration

Ad-hoc password sharing is like passing around a house key on a sticky note—nobody knows who made a copy or when it was last used. SOPS upgrades that to a **smart-lock access log** across three layers:

1. **Built-in PostgreSQL audit logger:** For central hosts or bastion servers, SOPS includes a built-in PostgreSQL relational-database audit logger configured at the hardcoded path **`/etc/sops/audit.yaml`** (which should be root-owned and read-only). Think of it as the **front-desk sign-in sheet**: using an append-only `sops` database role, it logs **`timestamp`**, **`action`**, **`username`**, and **`file`** for every audited operation.
2. **Git history:** Because keys remain plaintext and edits happen through Pull Requests, Git acts as the **versioned memo log** recording who changed which key, when it changed, and who approved the merge.
3. **Cloud KMS API logs:** When using AWS KMS or Google Cloud KMS, every DEK `Decrypt` call is automatically captured in **AWS CloudTrail** or **GCP Cloud Audit Logs**—an **external bank ledger** stored safely outside your repository.

### GitOps Ecosystem Integration

In Kubernetes delivery pipelines, SOPS integrates directly with widely adopted **GitOps** (using Git as the single source of truth to sync infrastructure and app configs) controllers and tooling:

- **Flux CD:** Native built-in decryption support for Kustomizations via the official [Flux Mozilla SOPS guide](https://fluxcd.io/flux/guides/mozilla-sops/).
- **`helm-secrets`:** Seamless encryption/decryption wrapper for Helm values files via [`jkroepke/helm-secrets`](https://github.com/jkroepke/helm-secrets).
- **Argo CD / Kustomize:** Works through plugins and Kustomize generator/transformer workflows (such as KSOPS) so encrypted manifests stay encrypted in Git and are decrypted only at render/sync time.

---

## 7. Comparison: Plain `.env` vs. SOPS vs. Sealed Secrets vs. ESO

Think of the four common approaches as: a **sticky note on your desk** (plain `.env`), a **labeled, lockable filing cabinet** (**SOPS**), a **mailbox only one Kubernetes cluster can open** (Sealed Secrets), and a **hotel concierge fetching keys from an outside vault** (External Secrets Operator, **ESO**). The table below compares them across the dimensions that matter most day to day:

| Dimension | Plain `.env` | **SOPS** | Bitnami Sealed Secrets | External Secrets Operator (ESO) |
| :--- | :--- | :--- | :--- | :--- |
| **Canonical Source** | Local disk / ad-hoc chat | [`getsops/sops`](https://github.com/getsops/sops) | [`bitnami-labs/sealed-secrets`](https://github.com/bitnami-labs/sealed-secrets) | [`external-secrets.io`](https://external-secrets.io/latest/) |
| **What Lives in Git** | Nothing (or leaked plaintext) | Value-encrypted YAML/JSON/ENV/INI | Encrypted `SealedSecret` CRD (Custom Resource Definition, bound to cluster) | `ExternalSecret` reference (no secret payload) |
| **PR Diff Readability** | N/A or leaks values | **High** (keys plaintext, unchanged values keep ciphertext) | Low (opaque encrypted blob per value) | High (shows metadata/key mappings only) |
| **Key / Backend Model** | None | `age`, PGP, AWS/GCP/Azure/HuaweiCloud KMS, Vault/OpenBao | Cluster controller's asymmetric key pair | External secret stores (AWS Secrets Manager, Vault, GCP Secret Manager, etc.) |
| **Audit Trail** | None | Git history + KMS logs + optional PostgreSQL audit log | Git history + Kubernetes RBAC/controller logs | External secret store audit logs + Kubernetes (K8s) logs |
| **Non-Kubernetes Use** | Manual | **First-class** (CLI, CI/Continuous Integration, Terraform, Docker, apps) | Kubernetes-only | Kubernetes-only |
| **Runtime Dependency** | None | **None** for offline `age`/PGP; KMS API only at decrypt | In-cluster Sealed Secrets controller | In-cluster ESO operator + live external store |

> **A Note on Performance & Benchmarks:** The official SOPS documentation does not publish standardized latency or throughput benchmark suites, so we will not invent numbers here. Architecturally, however, the tradeoffs are clear: offline **`age`** decryption runs purely locally with **zero network round-trips**, while **envelope encryption** ensures online backends (AWS KMS, GCP KMS, Azure Key Vault, Vault/OpenBao) require only **1 API call per file DEK** rather than 1 call per secret key inside the file.

---

## 8. Threat Model & Operational Caveats

SOPS dramatically improves secret hygiene, but its [official security model](https://getsops.io/docs/security/) is explicit about its boundaries:

- **Only as strong as the weakest master key:** Without `key_groups` and `shamir_threshold`, if *any* single recipient key or KMS role is compromised, the entire file's DEK is exposed.
- **IAM and KMS credential compromises:** SOPS trusts the underlying cloud provider's identity layer. Overly broad IAM policies or leaked CI tokens allow attackers to call `Decrypt` just like your pipeline.
- **Avoid weak RSA keys:** Any PGP/RSA key shorter than **2048 bits** falls below safe cryptographic baselines. Prefer modern `age` (X25519) or strong cloud-managed KMS keys.
- **Key names are public metadata:** Plaintext drawer labels make diffs useful, which also means you should never write sensitive info on the label itself (for example, avoid embedding account numbers or customer names in key names).
- **Revoking access requires rotation—not just removal:** Removing a departing engineer's key with `sops updatekeys` stops them from decrypting *future* versions, but it cannot erase a copy they already saw. Always follow up with **`sops rotate`** and **rotate the underlying secret credentials themselves**, just as you would change the locks after a roommate moves out.

---

## Conclusion

Getting rid of ad-hoc secret storage does not require deploying a heavy secrets platform on day one. With **SOPS**, a single `.sops.yaml` file and a standard Git repository give your team readable Pull Request diffs, AES-256-GCM envelope encryption, SHA-512 tamper protection, optional multi-party Shamir quorums, and clean paths into Flux CD, Helm, or Argo CD. Start small—move one environment's `.env` or Kubernetes manifest behind `age` or your cloud KMS—and leave chat-message passwords behind for good.

<p class="mfig-source-note"><strong>Verified Primary Sources & References:</strong> Official Site: <a href="https://getsops.io/" target="_blank" rel="noopener noreferrer">getsops.io</a> · Documentation: <a href="https://getsops.io/docs/" target="_blank" rel="noopener noreferrer">getsops.io/docs</a> · Security Model: <a href="https://getsops.io/docs/security/" target="_blank" rel="noopener noreferrer">getsops.io/docs/security</a> · GitHub Repository: <a href="https://github.com/getsops/sops" target="_blank" rel="noopener noreferrer">getsops/sops</a> · Release <code>v3.13.3</code>: <a href="https://github.com/getsops/sops/releases/tag/v3.13.3" target="_blank" rel="noopener noreferrer">v3.13.3</a> · Maintainers: <a href="https://github.com/getsops/community/blob/main/MAINTAINERS.md" target="_blank" rel="noopener noreferrer">getsops/community/MAINTAINERS.md</a> · CNCF Project: <a href="https://www.cncf.io/projects/sops/" target="_blank" rel="noopener noreferrer">cncf.io/projects/sops</a> · CNCF Landscape: <a href="https://landscape.cncf.io/?item=provisioning--key-management--sops" target="_blank" rel="noopener noreferrer">CNCF Landscape</a> · Flux CD Guide: <a href="https://fluxcd.io/flux/guides/mozilla-sops/" target="_blank" rel="noopener noreferrer">fluxcd.io/flux/guides/mozilla-sops</a> · <code>helm-secrets</code>: <a href="https://github.com/jkroepke/helm-secrets" target="_blank" rel="noopener noreferrer">jkroepke/helm-secrets</a> · Sealed Secrets: <a href="https://github.com/bitnami-labs/sealed-secrets" target="_blank" rel="noopener noreferrer">bitnami-labs/sealed-secrets</a> · External Secrets Operator: <a href="https://external-secrets.io/latest/" target="_blank" rel="noopener noreferrer">external-secrets.io</a>.</p>
