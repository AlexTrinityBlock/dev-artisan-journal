---
title: "uv 0.13.15 Release Notes: Managed CPython 3.14.11 & 3.15.3, Weak ETag Caching, and Scoped Trusted Publishing"
description: "An engineering breakdown of Astral's uv 0.13.15 release (2026-12-12): CPython 3.14.11 & 3.15.3, PyPy 3.12.15 build 8.1.1, single-OpenSSL managed builds with pip 26.3.1, longer macOS install paths, scoped --allow-insecure-host in uv publish, and weak ETag revalidation vs. Range-resume safety."
pubDate: 2026-12-13T13:20:00+01:00
category: "Python"
tags: ["uv", "Python", "CPython", "PyPy", "HTTP Caching", "Trusted Publishing", "Release Notes"]
keywords: ["uv 0.13.15", "astral-sh/uv", "CPython 3.14.11", "CPython 3.15.3", "PyPy 3.12.15 8.1.1", "pip 26.3.1", "OpenSSL", "weak ETag", "uv publish", "allow-insecure-host"]
featured: false
author: "Alex.Hsiao"
readTime: "9 min read"
cardImage: ./cover.webp
cardImageAlt: "Editorial cover for uv 0.13.15 release notes highlighting CPython 3.14.11 and 3.15.3 builds, weak ETag HTTP caching, and scoped uv publish security"
---

# uv 0.13.15 Release Notes: Managed CPython 3.14.11 & 3.15.3, Weak ETag Caching, and Scoped Trusted Publishing

Released on **December 12, 2026**, **`uv` 0.13.15**—the latest release of Astral's Rust-powered Python package and project manager (**`uv`**, designed as a single high-speed replacement for `pip`, `pip-tools`, `pipx`, `poetry`, and `pyenv`)—delivers a focused set of managed Python toolchain updates and three subtle but high-impact correctness and security fixes. Following directly on the heels of `0.13.14` (which introduced PyPI attestation generation via `pypi-attestations`), `0.13.15` adds **CPython 3.14.11** and **3.15.3**, updates **PyPy 3.12.15** to **build 8.1.1**, consolidates **OpenSSL** inside managed **CPython 3.11–3.16** builds alongside **pip 26.3.1**, lifts **macOS** path-length constraints, scopes `--allow-insecure-host` strictly to matching hosts in `uv publish`, and separates **weak ETag** HTTP cache revalidation from byte-range **wheel** download resumption.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/astral-sh/uv/releases/tag/0.13.15" target="_blank" rel="noopener noreferrer">uv 0.13.15 Release Notes</a> · <a href="https://github.com/astral-sh/uv/releases" target="_blank" rel="noopener noreferrer">astral-sh/uv Releases (v0.13.15)</a> · <a href="https://github.com/astral-sh/uv" target="_blank" rel="noopener noreferrer">astral-sh/uv Repository</a></p>

<figure class="mfig">
  <img src="/images/uv-0-13-15-release/uv-official-banner.avif" alt="Official Astral uv project banner representing the Rust-based Python package and project manager" loading="lazy" />
  <figcaption>Figure 1 — Official Astral <code>uv</code> project visual. Release <code>0.13.15</code> shipped on 2026-12-12 with managed Python updates and HTTP/publishing hardening. Source: <a href="https://github.com/astral-sh/uv/releases/tag/0.13.15" target="_blank" rel="noopener noreferrer">astral-sh/uv Releases (v0.13.15)</a>.</figcaption>
</figure>

---

## 1. Plain-Language Primer: Key Terms & Acronyms

Because `uv` 0.13.15 touches Python runtime packaging, dynamic linking on macOS, HTTP caching semantics, and Continuous Integration / Continuous Delivery (**CI/CD**) publishing security, here is a quick reference for every technical term used in this release:

| Term / Acronym | Plain-Language Meaning in `uv` 0.13.15 |
| :--- | :--- |
| **`uv`** | Astral's unified Python package, virtual-environment, and toolchain manager written in Rust. |
| **CPython vs. PyPy** | **CPython** is the reference Python implementation written in C. **PyPy** is an alternative Python runtime with a **JIT** (Just-In-Time) compiler that accelerates long-running pure-Python workloads. |
| **OpenSSL** | The standard open-source cryptography and **TLS** (Transport Layer Security) library backing Python's `ssl` and `hashlib` modules. |
| **`pip` (`26.3.1`)** | Python's traditional package installer; managed CPython builds bundle `pip` for tools or scripts that still invoke `python -m pip`. |
| **Wheel (`.whl`)** | Python's standard pre-built binary package format (a ZIP archive defined by **PEP** [Python Enhancement Proposal] 427) that installs without compiling C extensions from source. |
| **ETag & Weak ETag (`W/"..."`)** | An HTTP **Entity Tag** (`ETag`, defined in **RFC** [Request for Comments] 9110) fingerprinting a cached response. A **strong ETag** (`"abc"`) guarantees byte-for-byte identity; a **weak ETag** (`W/"abc"`) signals semantic equivalence without guaranteeing identical bytes. |
| **HTTP `304` & `Range` Resume** | Sending `If-None-Match` lets a server reply **`304 Not Modified`** so `uv` reuses its cache. Sending **`Range: bytes=<n>-`** resumes an interrupted download from byte `n` (`206 Partial Content`), which is only safe when a strong ETag guarantees identical bytes. |
| **Trusted Publishing & OIDC** | Publishing packages to **PyPI** (Python Package Index) from CI/CD without long-lived secrets, using short-lived **OIDC** (OpenID Connect) identity tokens. |
| **Attestation Signing** | Cryptographically signing build provenance metadata (such as PEP 740, **Sigstore** [an open-source cryptographic signing service and standard for verifying software artifacts], or GitHub Artifact Attestations) during `uv publish` to prove where a package was built. |
| **`--allow-insecure-host`** | A `uv` CLI flag permitting plaintext HTTP or unverified TLS certificates for a specified host (such as an internal corporate package mirror). |
| **`RPATH` / macOS Install Paths** | On macOS (`Mach-O` binaries), **`RPATH`** (Run-time Search Path) and install-name headers store fixed-width dynamic library paths; deep install directories require enough header space to rewrite paths cleanly. |

---

## 2. Managed Python Toolchain Updates (`#23535`, `#23696`, `#23707`)

Four of the seven items in `uv` 0.13.15 update the standalone, relocatable Python distributions (`python-build-standalone`) that `uv python install` fetches and manages across platforms.

<figure class="mfig">
  <img src="/images/uv-0-13-15-release/python-builds-timeline.avif" alt="Managed Python toolchain updates in uv 0.13.15 covering CPython 3.14.11, CPython 3.15.3, PyPy 3.12.15 build 8.1.1, single-copy OpenSSL, pip 26.3.1, and longer macOS install paths" loading="lazy" />
  <figcaption>Figure 2 — Summary of managed Python distribution updates in <code>uv 0.13.15</code> across CPython 3.11–3.16 and PyPy 3.12.15. Source: <a href="https://github.com/astral-sh/uv/releases/tag/0.13.15" target="_blank" rel="noopener noreferrer">uv 0.13.15 Release Notes</a>.</figcaption>
</figure>

### At-a-Glance Comparison of Runtime Changes

| Component | Version / Scope in `0.13.15` | Pull Request (PR) | Practical Impact |
| :--- | :--- | :--- | :--- |
| **New CPython Releases** | **CPython 3.14.11** and **CPython 3.15.3** | [`#23535`](https://github.com/astral-sh/uv/pull/23535) | Immediate access to the latest upstream CPython 3.14 and 3.15 patch releases via `uv python install`. |
| **PyPy Build Update** | **PyPy 3.12.15** updated to **build 8.1.1** | [`#23535`](https://github.com/astral-sh/uv/pull/23535) | Refreshes the managed PyPy 3.12 toolchain with updated runtime packaging fixes. |
| **Single OpenSSL + `pip`** | **CPython 3.11–3.16** (Linux & macOS) bundle **pip 26.3.1** & **single OpenSSL** | [`#23696`](https://github.com/astral-sh/uv/pull/23696) | Eliminates duplicate OpenSSL copies inside managed builds (building on `0.13.12`'s OpenSSL 3.5.10 upgrade in `#23494`) and updates bundled `pip` to `26.3.1`. |
| **macOS Path Lengths** | Longer installation paths supported for managed CPython on **macOS** | [`#23707`](https://github.com/astral-sh/uv/pull/23707) | Prevents `Mach-O` install-name / `RPATH` rewriting failures when `uv` installs Python under deeply nested CI runner, **Nix** (a declarative package manager known for deep store paths), or home directories. |

### Why Single-Copy OpenSSL & Longer macOS Paths Matter

1. **Single-Copy OpenSSL on Linux and macOS (`#23696`)**: Previously, certain managed CPython builds could end up shipping redundant OpenSSL shared objects or static copies across extension modules, increasing archive size and risking symbol or certificate-store mismatches. Consolidating onto a single copy of OpenSSL—paired with the `pip 26.3.1` bump across **CPython 3.11 through 3.16**—shrinks managed runtimes and ensures consistent TLS behavior across `ssl`, `hashlib`, and native wheels.
2. **Longer Installation Paths on macOS (`#23707`)**: On macOS, relocating pre-built CPython binaries requires rewriting `Mach-O` dynamic library install names (`LC_ID_DYLIB` / `LC_LOAD_DYLIB`). When `uv` or a CI workspace lives in a deep directory tree, short header padding can cause path rewriting to fail. Extending supported installation path lengths removes that friction on Apple Silicon and Intel macOS runners.

---

## 3. HTTP Caching vs. Range Resume: Weak ETag Semantics (`#23695`)

Two of the three bug fixes in `0.13.15` come from PR [`#23695`](https://github.com/astral-sh/uv/pull/23695), which resolves a classic HTTP specification subtlety between **cache revalidation** and **partial download resumption**.

<figure class="mfig">
  <img src="/images/uv-0-13-15-release/weak-etag-resume-flow.avif" alt="Decision flow comparing weak ETag HTTP 304 cache revalidation versus strong ETag Range-resume safety for interrupted wheel downloads in uv 0.13.15" loading="lazy" />
  <figcaption>Figure 3 — How <code>uv 0.13.15</code> (<code>#23695</code>) separates weak ETag cache revalidation (allowing <code>304 Not Modified</code>) from interrupted wheel download resumption (requiring a strong, matching ETag for <code>Range</code> requests). Source: <a href="https://github.com/astral-sh/uv/releases/tag/0.13.15" target="_blank" rel="noopener noreferrer">uv 0.13.15 Release Notes</a>.</figcaption>
</figure>

Under **RFC 9110 (HTTP Semantics)**, servers and **Content Delivery Networks (CDNs)** often emit **weak ETags** prefixed with `W/` (for example, `W/"5f8a-18c3"`). Weak ETags are valid for **cache revalidation**, yet dangerous for **byte-range splicing**:

| Scenario | ETag Type | Behavior in `uv 0.13.15` (`#23695`) | Why It Matters |
| :--- | :--- | :--- | :--- |
| **Cache Revalidation** (`If-None-Match`) | **Strong** or **Weak** (`W/"..."`) | **Reuses cached response** on `304 Not Modified` without re-downloading unchanged metadata or packages. | Saves bandwidth and latency behind CDNs, reverse proxies, and enterprise artifact mirrors that emit weak ETags. |
| **Interrupted Wheel Download** (`Range: bytes=...`) | **Strong** (unchanged) | **Resumes** from the last downloaded byte offset (`206 Partial Content`). | Avoids restarting multi-hundred-megabyte wheels (e.g., PyTorch / **CUDA** [NVIDIA's GPU computing platform] wheels) on transient network drops. |
| **Interrupted Wheel Download** (`Range: bytes=...`) | **Weak**, **missing**, or **changed** | **Restarts download from byte 0** (`GET` without `Range`). | Prevents silent archive corruption from splicing bytes across two semantically equivalent—but not byte-identical—responses. |

In short: weak ETags are now trusted to say *"nothing meaningful changed, keep your full cached copy"*, while never trusted to say *"byte 10,485,760 of this new response matches byte 10,485,760 of your partial file"*.

---

## 4. Scoped `--allow-insecure-host` in `uv publish` (`#23693`)

In `uv` 0.13.14, Astral introduced the `pypi-attestations` preview feature (`#23422`–`#23431`, `#23428`), enabling `uv publish` to generate and upload **PyPI Publish attestations** during **Trusted Publishing** (OIDC-based authentication). That workflow communicates with multiple distinct endpoints—not just the target package index, but also OIDC token issuers and attestation/signing services.

In [`#23693`](https://github.com/astral-sh/uv/pull/23693), `uv 0.13.15` fixes a security boundary bug:

- **Before `0.13.15`**: Passing `--allow-insecure-host` during `uv publish` could weaken TLS verification beyond the intended host during trusted publishing and attestation signing steps.
- **In `0.13.15`**: `uv publish` applies `--allow-insecure-host` **strictly to matching hosts**, ensuring that OIDC identity exchanges and attestation signing endpoints always enforce full TLS certificate validation even when publishing to an internal or self-signed registry.

---

## 5. Recent Release-Line Context (`0.13.13` → `0.13.15`)

Viewing `0.13.15` alongside the preceding two releases shows a clear focus on **publishing security**, **proxy/CDN interoperability**, and **managed Python hygiene**:

| Release | Date | Key Highlights |
| :--- | :--- | :--- |
| **`0.13.13`** | `2026-12-04` | Added `wasm32-pyemscripten_2026_0` (the WebAssembly / Emscripten target for running Python inside web browsers, `#23504`), `UV_PROXY_INDEX` env config (`#23463`), and prevented registries from requesting Sigstore signing credentials during trusted publishing (`#23419`). |
| **`0.13.14`** | `2026-12-10` | Shipped `pypi-attestations` preview (`#23422`–`#23431`), `uv init` / `uv tool install` diagnostic hints (`#23580`, `#23594`), and clearer error messages on failed resumed wheel downloads (`#23578`). |
| **`0.13.15`** | `2026-12-12` | Added **CPython 3.14.11 & 3.15.3** (`#23535`), **PyPy 3.12.15 build 8.1.1** (`#23535`), **pip 26.3.1 + single OpenSSL** (`#23696`), **longer macOS paths** (`#23707`), **weak ETag revalidation & safe wheel resume** (`#23695`), and **host-scoped `--allow-insecure-host`** (`#23693`). |

---

## 6. Upgrading & Verifying `uv 0.13.15`

If you installed `uv` via the standalone installer, upgrade directly in place:

```sh
uv self update
```

Or install `0.13.15` cleanly using Astral's official shell or PowerShell installers:

```sh
# macOS and Linux
curl --proto '=https' --tlsv1.2 -LsSf https://releases.astral.sh/github/uv/releases/download/0.13.15/uv-installer.sh | sh

# Windows (PowerShell)
powershell -ExecutionPolicy Bypass -c "irm https://releases.astral.sh/github/uv/releases/download/0.13.15/uv-installer.ps1 | iex"
```

After updating, you can pull the new managed runtimes and verify downloaded release binaries against either the published **SHA-256** (Secure Hash Algorithm 256-bit) checksum files (`sha256.sum` / `*.sha256`) or GitHub Artifact Attestations via the GitHub CLI:

```sh
uv python install 3.14.11 3.15.3
gh attestation verify <downloaded-uv-archive> --repo astral-sh/uv
```

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/astral-sh/uv/releases/tag/0.13.15" target="_blank" rel="noopener noreferrer">uv 0.13.15 Release Notes</a> · <a href="https://github.com/astral-sh/uv/releases" target="_blank" rel="noopener noreferrer">astral-sh/uv Releases (v0.13.15)</a> · <a href="https://github.com/astral-sh/uv/pull/23535" target="_blank" rel="noopener noreferrer">PR #23535 (CPython 3.14.11, 3.15.3 &amp; PyPy 3.12.15 8.1.1)</a> · <a href="https://github.com/astral-sh/uv/pull/23696" target="_blank" rel="noopener noreferrer">PR #23696 (pip 26.3.1 &amp; single OpenSSL)</a> · <a href="https://github.com/astral-sh/uv/pull/23707" target="_blank" rel="noopener noreferrer">PR #23707 (macOS install paths)</a> · <a href="https://github.com/astral-sh/uv/pull/23693" target="_blank" rel="noopener noreferrer">PR #23693 (--allow-insecure-host scoping)</a> · <a href="https://github.com/astral-sh/uv/pull/23695" target="_blank" rel="noopener noreferrer">PR #23695 (weak ETag &amp; wheel resume)</a></p>
