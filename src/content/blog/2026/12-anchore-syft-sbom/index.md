---
title: "Anchore Syft Deep Dive: Architecture, Catalogers, and Production SBOM Pipelines in v1.58.0"
description: "A practitioner's guide to Anchore Syft v1.58.0: how Stereoscope resolves container layers, how parallel OS and language catalogers extract PURLs and CPEs, CycloneDX vs. SPDX encoding, in-toto/Cosign attestations, and decoupled Syft + Grype CI/CD workflows."
pubDate: 2026-12-17T09:55:00+01:00
category: "Security"
tags: ["Syft", "SBOM", "Supply Chain Security", "CycloneDX", "SPDX", "Containers", "DevSecOps", "Anchore"]
keywords: ["Anchore Syft", "Syft v1.58.0", "SBOM", "Software Bill of Materials", "CycloneDX", "SPDX", "PURL", "Package URL", "CPE", "Common Platform Enumeration", "Stereoscope", "Grype", "Cosign", "in-toto", "DSSE", "OCI", "Supply Chain Security", "Container Security", "DevSecOps", "SLSA"]
featured: false
author: "Alex.Hsiao"
readTime: "14 min read"
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover for Anchore Syft v1.58.0 deep dive illustrating container layer inspection, SBOM generation, and CycloneDX/SPDX output"
---

When a zero-day vulnerability hits an upstream library or a regulated customer demands proof of every component inside your release artifact, guessing what is packaged in your container image is no longer acceptable. **Anchore Syft** (`anchore/syft`, Apache-2.0, written in Go, with over 10,000 GitHub stars) is an open-source Command-Line Interface (`CLI`) tool and Go library for generating a **Software Bill of Materials (`SBOM`)**—a structured, machine-readable inventory of every operating-system package, language dependency, binary, and AI model artifact inside container images, filesystems, and archives. Released on December 16, 2026, **Syft `v1.58.0`** pairs `stereoscope v0.4.3` image-layer resolution with a new `syft cataloger list` inspection interface, `arm64` Linux kernel cataloger fixes, and refined Go, Swift, and Node.js package detection.

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://github.com/anchore/syft" target="_blank" rel="noopener noreferrer">anchore/syft (GitHub Repository)</a> · <a href="https://github.com/anchore/syft/releases/tag/v1.58.0" target="_blank" rel="noopener noreferrer">Syft v1.58.0 Release Notes</a> · <a href="https://oss.anchore.com/docs/" target="_blank" rel="noopener noreferrer">Anchore OSS Documentation</a> · <a href="https://oss.anchore.com/docs/guides/sbom/getting-started/" target="_blank" rel="noopener noreferrer">Syft Getting Started Guide</a> · <a href="https://oss.anchore.com/docs/guides/sbom/scan-targets/" target="_blank" rel="noopener noreferrer">Syft Scan Targets</a> · <a href="https://oss.anchore.com/docs/guides/sbom/formats/" target="_blank" rel="noopener noreferrer">Syft Output Formats</a> · <a href="https://oss.anchore.com/docs/guides/sbom/conversion/" target="_blank" rel="noopener noreferrer">Syft Format Conversion</a> · <a href="https://oss.anchore.com/docs/capabilities/all-packages/" target="_blank" rel="noopener noreferrer">Syft Supported Packages</a> · <a href="https://oss.anchore.com/docs/reference/syft/cli/" target="_blank" rel="noopener noreferrer">Syft CLI Reference</a> · <a href="https://anchore.com/opensource/" target="_blank" rel="noopener noreferrer">Anchore Open Source</a></p>

Instead of coupling inventory discovery to a constantly mutating vulnerability database, Syft separates **what is inside the artifact** from **which vulnerabilities apply right now**. That decoupled design makes SBOM generation fast, deterministic, and completely offline-capable—while letting downstream tools like **Grype** (Anchore's open-source vulnerability scanner) evaluate **Common Vulnerabilities and Exposures (`CVE`)** against the saved SBOM at any point in the future.

<figure class="mfig-frame"><img src="/images/anchore-syft-sbom/official-gen-sbom.avif" alt="Anchore official visual illustrating SBOM generation from container images, filesystems, and archives into standardized CycloneDX and SPDX formats" width="1368" height="768" loading="eager" /><figcaption>FIG 01 // Generating a Software Bill of Materials (SBOM) from container images and build artifacts into standardized, machine-readable formats. Source: Anchore Open Source documentation.</figcaption></figure>

---

## 1. Why Syft Exists: Decoupled Inventory & Compliance

Software supply-chain security mandates—including **U.S. Executive Order 14028 (`EO 14028`)** and the **National Telecommunications and Information Administration (`NTIA`)** minimum elements for an SBOM—require producers to ship verifiable component manifests alongside software releases.

In practice, teams run into two recurring operational problems:

1. **Multi-layer container opacity:** A production container image often stacks a base OS (`FROM alpine` or `debian`), a language runtime, compiled binaries, and deleted build-time caches across dozens of **Open Container Initiative (`OCI`)** layers. Inspecting only the final running container misses historical layers or build-stage leftovers.
2. **Stale vulnerability scans:** If your Continuous Integration (`CI`) pipeline only runs a vulnerability scanner at build time and discards the underlying inventory, you cannot answer *"Are we affected by today's new CVE?"* six months later without re-pulling and re-scanning every historical image.

Syft solves both by producing a canonical, portable SBOM that records:

- **Package URL (`PURL`)**: A standardized URI-like identifier (`pkg:golang/github.com/gin-gonic/gin@v1.10.0`) that uniquely names a software package across ecosystems.
- **Common Platform Enumeration (`CPE`)**: A structured naming scheme (`cpe:2.3:a:...`) used by the National Vulnerability Database (`NVD`) to match packages against known CVEs.
- **File digests, licenses, and dependency relationships**: Cryptographic hashes (`SHA-256`), **System Package Data Exchange (`SPDX`)** license expressions, and parent-child graphs linking manifests to transitive dependencies.

---

## 2. Inside the Syft Pipeline: Sources, Stereoscope, Catalogers & Encoders

Understanding how Syft processes an artifact explains both its speed and why certain flags (`--scope`, `--enrich`, `--platform`) dramatically alter output completeness.

<figure class="mfig-frame"><img src="/images/anchore-syft-sbom/fig01-syft-pipeline-architecture.svg" alt="Syft internal architecture pipeline showing Sources feeding into Stereoscope and FileResolver, parallel OS and Language Catalogers, Relationship synthesis, and CycloneDX/SPDX/Syft-JSON Encoders" width="960" height="520" loading="lazy" /><figcaption>FIG 02 // Syft's four-stage pipeline: Source ingestion, Stereoscope/FileResolver filesystem abstraction, parallel Catalogers, Relationship synthesis, and multi-format Encoders.</figcaption></figure>

### Stage 1: Scan Targets & Source Schemes

Syft accepts explicit URI schemes so you never have to guess whether it is talking to a local daemon, a remote registry, or an archive on disk:

| Scheme | Target Type | Common Use Case |
|---|---|---|
| `docker:` / `podman:` / `containerd:` | Local container daemon socket | Scanning locally built images before `push` |
| `containers-storage:` | Podman / Buildah local storage | Rootless container builds in CI runners |
| `registry:` | Remote OCI / Docker registry | Auditing production images without pulling to daemon |
| `docker-archive:` / `oci-archive:` | Tarball archives (`.tar`) | Air-gapped transfers and `docker save` artifacts |
| `oci-dir:` | Unpacked OCI image layout directory | Inspecting `skopeo` or BuildKit OCI outputs |
| `singularity:` | **Singularity Image Format (`SIF`)** | High-performance computing (`HPC`) workloads |
| `oci-model-registry:` | OCI-packaged AI/ML model artifacts | Cataloging model weights alongside container images |
| `dir:` / `file:` | Local directory or single binary/archive | Source repos, rootfs trees, `.whl`/`.jar`/`.deb` files |

For multi-architecture registries, pass `--platform` (for example, `--platform linux/arm64`) to resolve the exact manifest digest rather than defaulting to the host CPU architecture.

### Stage 2: `stereoscope` & `FileResolver`

When the target is a container image, Syft delegates layer extraction and filesystem reconstruction to **`stereoscope`** (`v0.4.3` in Syft `v1.58.0`), Anchore's Go library for inspecting OCI and Docker image tarballs. `stereoscope` builds an indexed virtual filesystem tree without executing the container or mounting kernel filesystems—meaning Syft never runs untrusted entrypoints.

During filesystem traversal, `FileResolver` intentionally skips virtual kernel mount points such as `/proc`, `/sys` (`sysfs`), and `/dev` (`devfs`). This prevents infinite recursion, permission errors, and wasted I/O when scanning live host directories (`syft scan dir:/`).

### Stage 3: Parallel Catalogers

A **Cataloger** is a specialized parser responsible for recognizing package metadata or binary headers in a specific ecosystem. Syft executes catalogers concurrently against the `FileResolver` index:

- **Operating System Package Databases:** **Alpine Package Keeper (`APK`)** (`/lib/apk/db/installed`), **Debian Package (`DPKG`)** (`/var/lib/dpkg/status`), **RPM Package Manager (`RPM`)** (SQLite, BerkeleyDB, and NDB databases), **Arch Linux Package Manager (`ALPM`)**, **Gentoo (`Portage`)**, **Nix**, **Snap**, **Homebrew**, and **Linux Kernel** images/modules.
- **Language & Build Ecosystems:**
  - **Go:** `go.mod`, `go.sum`, and compiled Go binary build-info (`runtime/debug.BuildInfo`).
  - **JavaScript / TypeScript:** `package-lock.json`, `yarn.lock`, `pnpm-lock.yaml`, **Bun** (`bun.lock` / `bun.lockb`), and **Deno**.
  - **Python:** `uv.lock`, **Poetry** (`poetry.lock`), **PDM** (`pdm.lock`), `Pipfile.lock`, `requirements.txt`, `.dist-info`, and `.egg-info`.
  - **Rust:** `Cargo.lock` and **`cargo-auditable`** embedded dependency metadata inside compiled binaries.
  - **JVM, .NET, PHP, Ruby & More:** Java/GraalVM (`.jar`, `.war`, `.ear`, `pom.xml`, Gradle), `.NET` (`*.deps.json`, `packages.lock.json`), PHP (`composer.lock`), Ruby (`Gemfile.lock`, `.gemspec`), C/C++ (Conan), Dart (`pubspec.lock`), Elixir (`mix.lock`), Erlang, Haskell (`stack.yaml.lock`), Swift (`Package.resolved`), R (`DESCRIPTION`), Conda, Terraform (`.terraform.lock.hcl`), and GitHub Actions workflows.
  - **AI / ML Artifacts:** **`GGUF`** quantized model files and **`safetensors`** weight headers.
- **Binary Classifiers:** Inspects **Executable and Linkable Format (`ELF`)** on Linux, **Portable Executable (`PE`)** on Windows, and **Mach Object (`Mach-O`)** on macOS to identify embedded runtimes, shared libraries, and statically linked components even when manifest files were stripped.

### Stage 4: Relationships & Encoders

After discovery, Syft synthesizes directed **Relationships** between artifacts:
- `contains`: An image layer or archive contains a package.
- `dependency-of`: Package A declares a dependency on Package B.
- `described-by`: A package is described by a specific lockfile or manifest.
- `evident-by`: A package's existence is proven by specific files on disk.
- `ownership-by-file-overlap`: Links a language package to OS-managed files when paths overlap.

Finally, **Encoders** serialize the internal SBOM model into one or more output formats simultaneously via multiple `-o` flags:
- **Native & Human-Readable:** `syft-json` (lossless canonical model), `syft-table`, `syft-text`, `purls` (one PURL per line), `github-json` (GitHub Dependency Submission API), and `template` (custom Go templates).
- **CycloneDX:** `cyclonedx-json` (versions `1.2`–`1.7`) and `cyclonedx-xml` (versions `1.0`–`1.7`), supporting rich component hierarchies and **Vulnerability Exploitability eXchange (`VEX`)** linkage.
- **SPDX (System Package Data Exchange):** `spdx-json` (versions `2.2`–`3.0`) and `spdx-tag-value` (versions `2.1`–`2.3`), widely required in enterprise license compliance.

---

## 3. What's New in Syft `v1.58.0` (Released December 16, 2026)

Syft `v1.58.0` introduces both developer ergonomics and critical platform-specific accuracy fixes:

1. **New `syft cataloger list` Interface (PR #5046):** Teams debugging why a package was or was not detected can now inspect all registered catalogers, their capabilities, and default selection rules directly from the CLI (`syft cataloger list`) instead of reading Go source code.
2. **Image Resolution Upgrade (`stereoscope v0.4.3`):** Improves container layer handling and archive parsing reliability across modern OCI layouts.
3. **`arm64` Linux Kernel Cataloger Fix (PR #5145):** Resolves kernel version and module detection inaccuracies on `linux/arm64` images, crucial for AWS Graviton and Apple Silicon CI runners.
4. **`go-module-file-cataloger` Exclude Fix (PR #5638):** Fixes exclusion pattern handling so `--exclude` rules consistently filter out vendored or test Go module files as expected.
5. **Swift `Package.resolved` Identity Fix (PR #5617):** Corrects package identity normalization for Swift dependencies, improving PURL accuracy for iOS/macOS builds.
6. **Node.js macOS Shared-Library Detection (PR #5584):** Enhances native addon and shared-library detection for Node.js binaries on macOS.

---

## 4. Layer Scope Deep Dive: `--scope squashed` vs. `all-layers` vs. `deep-squashed`

Choosing the wrong `--scope` is the single most common configuration mistake in container SBOM pipelines.

<figure class="mfig-frame"><img src="/images/anchore-syft-sbom/fig02-squashed-vs-all-layers.svg" alt="Comparison diagram of Syft scan scopes: squashed final filesystem view versus all-layers historical layer view including deleted files" width="960" height="480" loading="lazy" /><figcaption>FIG 03 // Container layer visibility across Syft scan scopes: <code>squashed</code> inspects only the final merged filesystem, whereas <code>all-layers</code> retains packages from intermediate layers even if deleted later.</figcaption></figure>

- **`--scope squashed` (Default):** Merges all OCI layers (applying whiteout files that delete earlier files) and catalogs only what exists in the **final container filesystem**. Use this for runtime risk assessment—if `curl` was installed in Layer 2 and `apk del curl` removed it in Layer 3, `squashed` accurately omits it.
- **`--scope all-layers`:** Catalogs every layer independently, **including files deleted by later layers**. Use this for forensic auditing, license compliance (verifying whether a GPL artifact ever entered the build), or detecting secrets/tooling that were `rm`-ed in a later `RUN` step without multi-stage builds.
- **`--scope deep-squashed`:** Combines the squashed final filesystem view with deep inspection of nested archives inside the final image.

---

## 5. Essential CLI Workflows & Production Commands

Here are the core Syft `v1.58.0` commands used in daily engineering and **CI/CD (Continuous Integration / Continuous Delivery)** pipelines:

```sh
# 1. Scan a multi-arch container image and emit multiple SBOM formats in one pass
syft scan registry:ghcr.io/example/api:v2.4.0 \
  --platform linux/amd64 \
  -o syft-json=api.syft.json \
  -o cyclonedx-json=api.cdx.json \
  -o spdx-json=api.spdx.json

# 2. Scan with online metadata enrichment (licenses, upstream hashes) and all layers
syft scan docker:my-app:latest \
  --scope all-layers \
  --enrich all \
  -o cyclonedx-json=my-app-full.cdx.json

# 3. Inspect active and available catalogers (new in v1.58.0)
syft cataloger list

# 4. Convert an existing lossless Syft JSON SBOM into SPDX 2.3 without re-scanning
syft convert api.syft.json -o spdx-json@2.3=api.spdx23.json

# 5. Generate an in-toto DSSE attestation signed with Cosign and verify with Grype
syft attest --output cyclonedx-json registry:ghcr.io/example/api:v2.4.0

# 6. Authenticate to a private registry and inspect effective configuration
syft login ghcr.io -u "$REGISTRY_USER" --password-stdin <<< "$REGISTRY_TOKEN"
syft config

# 7. Scan a local project directory with --exclude and -o <format>=<file> syntax
# Save as SPDX JSON (widely adopted SBOM standard)
syft dir:. --exclude ./frontend/node_modules --exclude ./backend/.venv -o spdx-json=sbom.spdx.json

# Save as CycloneDX JSON (widely consumed by security platforms)
syft dir:. -o cyclonedx-json=sbom.cdx.json

# Multi-output in a single pass: print table to terminal while writing SPDX JSON to disk
syft dir:. -o table -o spdx-json=sbom.spdx.json
```

### Local Directory Scanning, `--exclude`, and Multi-Output (`-o <format>=<file>`)

When scanning source repositories locally with `dir:.`, you can pass `-o <format>=<file>` to write directly to disk, and chain multiple `-o` flags in a single scan pass (for example, `-o table -o spdx-json=sbom.spdx.json` prints a human-readable summary to your terminal while writing the machine-readable SPDX file simultaneously). Pairing `--exclude ./frontend/node_modules --exclude ./backend/.venv` tells Syft to skip bulky dependency trees so it focuses cleanly on lockfiles and manifests.

### Why `syft-json` + `syft convert` Matters

Always store **`syft-json`** as your archival "source of truth" SBOM in CI. Unlike CycloneDX or SPDX—which have different field models and occasional lossy mappings between versions—`syft-json` preserves every file path, layer digest, cataloger name, and metadata field. Whenever a customer asks for `cyclonedx-json@1.6` or `spdx-json@2.3` months later, run `syft convert` locally in milliseconds without touching the original image.

<figure class="mfig-frame"><img src="/images/anchore-syft-sbom/official-anchore-sbom-diagram.avif" alt="Anchore official SBOM workflow diagram showing artifact ingestion, package cataloging, standardized SBOM output, and downstream vulnerability matching" width="1400" height="788" loading="lazy" /><figcaption>FIG 04 // Anchore's decoupled SBOM architecture: Syft captures a durable component inventory once, enabling continuous downstream analysis. Source: Anchore Open Source documentation.</figcaption></figure>

---

## 6. Attestations & Decoupled Vulnerability Scanning (`Cosign` + `in-toto` + `Grype`)

An unsigned JSON file is easy to tamper with. To meet **Supply-chain Levels for Software Artifacts (`SLSA`)** provenance and integrity goals, Syft integrates directly with **`in-toto`** (a framework for securing software supply-chain steps), **Dead Simple Signing Envelope (`DSSE`)**, and **Sigstore `Cosign`** (a keyless or key-based container signing tool).

<figure class="mfig-frame"><img src="/images/anchore-syft-sbom/fig03-sbom-attestation-grype-workflow.svg" alt="End-to-end CI/CD workflow showing Syft generating a CycloneDX/SPDX SBOM, wrapping it in an in-toto DSSE attestation signed by Cosign, pushing to an OCI registry, and Grype scanning the SBOM offline" width="960" height="500" loading="lazy" /><figcaption>FIG 05 // Production DevSecOps pipeline: <code>syft attest</code> binds a Cosign-signed in-toto DSSE SBOM attestation to the OCI image digest, while <code>grype sbom:</code> decouples CVE matching from image scanning.</figcaption></figure>

1. **Build & Attest:** `syft attest` generates the SBOM, wraps it in an `in-toto` Statement inside a `DSSE` envelope, signs it using `Cosign`, and attaches the **Attestation** directly to the image digest in the OCI registry.
2. **Continuous Vulnerability Matching with `Grype`:** Instead of re-scanning the 800 MB container image every night when new CVEs are published, your security pipeline feeds the saved SBOM directly into **Grype**:

```sh
# Evaluate vulnerabilities against a stored SBOM (no container pull required)
grype sbom:./api.syft.json --fail-on high

# Containerized directory scan without installing host binaries
docker run --rm -v "${PWD}:/src:ro" anchore/grype:latest dir:/src --exclude ./frontend/node_modules --exclude ./backend/.venv --only-fixed
```

In this containerized workflow:
- Mounting `${PWD}:/src:ro` (read-only) with `dir:/src` runs Anchore's official container image without installing any binaries on the host or CI runner.
- `--exclude ./frontend/node_modules --exclude ./backend/.venv` skips noisy or vendored dependency directories when you want to scan lockfiles/manifests or exclude specific subtrees (Syft supports `--exclude` with the exact same glob/path semantics, and `grype` embeds Syft under the hood to catalog `dir:/src`).
- `--only-fixed` filters Grype's vulnerability output to CVEs that already have an upstream fix version available, reducing alert fatigue in CI/CD.

When you want to generate an SBOM file directly with `anchore/syft:latest` on Windows PowerShell without installing Syft locally, there are two practical mount patterns:

```powershell
# Option A: Write sbom.cdx.json directly to the project root (PowerShell)
docker run --rm -v "${PWD}:/src" -w /src anchore/syft:latest dir:. --exclude ./frontend/node_modules --exclude ./backend/.venv --exclude ./.mypy_cache -o cyclonedx-json=sbom.cdx.json

# Option B: Keep the repository read-only (:ro) and write to $env:TEMP (/out)
docker run --rm -v "${PWD}:/src:ro" -v "$env:TEMP:/out" -w /src anchore/syft:latest dir:. --exclude ./frontend/node_modules --exclude ./backend/.venv --exclude ./.mypy_cache -o cyclonedx-json=/out/sbom.cdx.json
```

Notice the two key differences from the read-only `anchore/grype` command:
- **Writable mount (`-v "${PWD}:/src"`):** Option A omits `:ro` because Syft needs write permission to output `sbom.cdx.json` into the workspace.
- **Working directory (`-w /src`):** Setting the container's working directory to `/src` ensures both `dir:.` and relative output paths (`sbom.cdx.json`) map directly to your project root.
- **Isolated temp output (`-v "$env:TEMP:/out"`):** Option B keeps the repository mounted read-only (`:ro`) to prevent accidental `git add` commits of generated SBOMs, writing instead to `$env:TEMP\sbom.cdx.json` (openable via `explorer $env:TEMP`; on Linux/macOS, swap `$env:TEMP:/out` for `/tmp:/out`).

### More Ephemeral (`docker run --rm` + `:ro`) Zero-Footprint Output Variants

You can combine read-only (`:ro`) mounts, `/out` staging directories, stdout redirection, and multi-`-o` flags to cover common cross-platform workflows without polluting your working tree:

```powershell
# 1. SPDX JSON to $env:TEMP:/out (PowerShell, repo :ro)
docker run --rm -v "${PWD}:/src:ro" -v "$env:TEMP:/out" -w /src anchore/syft:latest dir:. --exclude ./frontend/node_modules --exclude ./backend/.venv --exclude ./.mypy_cache -o spdx-json=/out/sbom.spdx.json

# 2. Multi-output in one pass: table on terminal + both SPDX & CycloneDX files in /out
docker run --rm -v "${PWD}:/src:ro" -v "$env:TEMP:/out" -w /src anchore/syft:latest dir:. --exclude ./frontend/node_modules --exclude ./backend/.venv --exclude ./.mypy_cache -o table -o spdx-json=/out/sbom.spdx.json -o cyclonedx-json=/out/sbom.cdx.json

# 4. Stdout redirection without an /out mount (-o cyclonedx-json piped on host)
docker run --rm -v "${PWD}:/src:ro" -w /src anchore/syft:latest dir:. --exclude ./frontend/node_modules --exclude ./backend/.venv --exclude ./.mypy_cache -o cyclonedx-json | Out-File -Encoding utf8 "$env:TEMP\sbom.cdx.json"

# 5. Remote OCI registry image scan directly to /out (no source mount at all)
docker run --rm -v "$env:TEMP:/out" anchore/syft:latest registry:alpine:3.21 -o cyclonedx-json=/out/alpine.cdx.json
```

```bash
# 3. Linux / macOS (bash/zsh) with /tmp:/out (Syft JSON + PURL list)
docker run --rm -v "${PWD}:/src:ro" -v "/tmp:/out" -w /src anchore/syft:latest dir:. --exclude ./frontend/node_modules --exclude ./backend/.venv --exclude ./.mypy_cache -o syft-json=/out/sbom.syft.json -o purls=/out/purls.txt
```

Because `grype sbom:` only downloads the lightweight vulnerability database and matches against already-extracted PURLs and CPEs, nightly fleet-wide CVE re-evaluations finish in seconds rather than hours.

---

## 7. Architecture Comparison & Benchmarks: Syft vs. Trivy vs. `cdxgen` vs. Tern

**Benchmark Disclosure:** Anchore does not publish a standing quantitative benchmark suite comparing Syft's runtime or recall against Trivy, `cdxgen`, or Tern across standardized image corpora. Rather than citing unverified third-party numbers, the engineering comparison below focuses on **verifiable architectural differences** that govern speed, memory footprint, and offline reliability:

| Capability / Dimension | Anchore Syft (`v1.58.0`) | Aqua Trivy | OWASP `cdxgen` | Tern |
|---|---|---|---|---|
| **Primary Design** | Dedicated SBOM generator (`syft` -> `grype sbom:`) | All-in-one scanner (CVE + SBOM + IaC (Infrastructure as Code) + secrets) | CycloneDX-native BOM generator | Container layer & Dockerfile inspector |
| **Offline SBOM Generation** | Zero vulnerability DB download required | Requires DB or explicit `--scanners` / offline flags | Works offline for lockfiles; rich enrichment optional | Local image/Dockerfile analysis |
| **Memory & Cache Footprint** | Low; streams OCI layers via `stereoscope` & skips `proc`/`sysfs`/`devfs` | Higher when vulnerability DB + Rego/IaC caches are loaded | Node.js runtime; scales with deep dependency tree resolution | Python runtime; heavier on large multi-layer images |
| **Windows / Large Binary Trees** | Includes certificate-validation bypass optimization for large Windows PE/DLL trees | General PE binary inspection | Focuses on language manifests & build plugins | Linux container focus |
| **Output Formats** | `syft-json`, CycloneDX 1.2–1.7, SPDX 2.2–3.0, GitHub JSON, PURLs | CycloneDX, SPDX, Trivy JSON, SARIF | CycloneDX (primary), limited SPDX | SPDX, JSON, YAML |
| **Attestation** | Built-in `syft attest` (`in-toto` + `DSSE` + `Cosign`) | `trivy image` + Cosign integration | External signing via Cosign/BOM-Link | External tooling |

### Why Decoupling Matters in Practice

In air-gapped environments or ephemeral CI runners, all-in-one scanners often stall or fail when they cannot fetch a multi-hundred-megabyte vulnerability database just to list installed packages. Syft's strict separation of concerns means **SBOM generation has zero network dependency** when scanning local archives or directories. Furthermore, Syft's `FileResolver` optimizations—skipping virtual filesystems (`proc`, `sysfs`, `devfs`) and bypassing expensive Authenticode certificate chain validation on massive Windows DLL directories—keep scan latency predictable across both Linux containers and Windows workloads.

---

## 8. Common Pitfalls & Best Practices

1. **Ignoring `--scope` on multi-stage vs. single-stage images:** Default `squashed` is right for runtime CVE triage; switch to `all-layers` when auditors ask for full build-layer provenance.
2. **Discarding `syft-json`:** Always archive `syft-json` alongside `cyclonedx-json` or `spdx-json` so you can re-convert formats later with `syft convert` without re-scanning.
3. **Forgetting `--platform` on Apple Silicon (`arm64`) laptops:** Scanning a multi-arch `registry:` image from an M-series Mac defaults to `linux/arm64`, which may differ from your `linux/amd64` production cluster. Always pin `--platform` in CI.
4. **Assuming an SBOM replaces VEX:** Syft tells you *what is present*. Pair your CycloneDX SBOM with **CycloneDX VEX** or Grype's VEX/ignore rules to suppress non-exploitable alerts.

<p class="mfig-source-note"><strong>Canonical References:</strong> <a href="https://github.com/anchore/syft" target="_blank" rel="noopener noreferrer">anchore/syft (GitHub)</a> · <a href="https://github.com/anchore/syft/releases/tag/v1.58.0" target="_blank" rel="noopener noreferrer">Syft v1.58.0 Release</a> · <a href="https://oss.anchore.com/docs/" target="_blank" rel="noopener noreferrer">Anchore OSS Docs</a> · <a href="https://oss.anchore.com/docs/guides/sbom/getting-started/" target="_blank" rel="noopener noreferrer">Getting Started</a> · <a href="https://oss.anchore.com/docs/guides/sbom/scan-targets/" target="_blank" rel="noopener noreferrer">Scan Targets</a> · <a href="https://oss.anchore.com/docs/guides/sbom/formats/" target="_blank" rel="noopener noreferrer">Output Formats</a> · <a href="https://oss.anchore.com/docs/guides/sbom/conversion/" target="_blank" rel="noopener noreferrer">Format Conversion</a> · <a href="https://oss.anchore.com/docs/capabilities/all-packages/" target="_blank" rel="noopener noreferrer">Supported Packages</a> · <a href="https://oss.anchore.com/docs/reference/syft/cli/" target="_blank" rel="noopener noreferrer">CLI Reference</a> · <a href="https://anchore.com/opensource/" target="_blank" rel="noopener noreferrer">Anchore Open Source</a></p>
