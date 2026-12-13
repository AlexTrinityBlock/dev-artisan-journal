---
title: "GitHub Dependabot Deep Dive: Architecture, dependabot.yml v2, Cooldowns, and Automated Supply-Chain Defense"
description: "A technical guide to GitHub Dependabot covering its three core pillars, dependabot-core's 4-stage sandboxed pipeline and Credentials Proxy, EPSS auto-triage rules, 3-day default cooldowns, grouped and multi-ecosystem updates, and GitHub Actions runner execution."
pubDate: 2026-12-06T17:38:27+01:00
category: "Security"
tags: ["Dependabot", "GitHub", "Supply Chain Security", "Dependency Management", "DevSecOps", "GitHub Actions", "EPSS"]
keywords: ["GitHub Dependabot", "dependabot-core", "dependabot.yml v2", "EPSS Auto-Triage", "Dependency Cooldown", "Software Supply Chain Security", "DevSecOps", "GitHub Actions", "Application Security", "Security Engineer"]
featured: false
author: "Alex.Hsiao"
readTime: "11 min read"
cardImage: ./cover.webp
cardImageAlt: "Editorial cover for GitHub Dependabot featuring the official Dependabot logo, 30 supported ecosystems, 4-stage dependabot-core pipeline, 3-day default cooldown, and EPSS auto-triage"
---

# GitHub Dependabot Deep Dive: Architecture, dependabot.yml v2, Cooldowns, and Automated Supply-Chain Defense

Modern repositories rarely break because of code you wrote yesterday; they break—or get compromised—because a transitive package three layers deep published a vulnerable release, shipped a malicious tarball, or drifted six major versions behind. **GitHub Dependabot** addresses this operational surface by combining continuous vulnerability detection, automated security patching, and scheduled version maintenance into a single platform-native workflow. Rather than treating dependency hygiene as an occasional manual chore, Dependabot turns manifest files, lockfiles, container base images, and infrastructure-as-code modules into an automated supply-chain defense loop.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://docs.github.com/en/code-security/how-tos/secure-your-supply-chain" target="_blank" rel="noopener noreferrer">GitHub Docs: Secure Your Supply Chain</a> · <a href="https://docs.github.com/en/code-security/reference/supply-chain-security/dependabot-options-reference" target="_blank" rel="noopener noreferrer">dependabot.yml Options Reference</a> · <a href="https://github.com/dependabot/dependabot-core" target="_blank" rel="noopener noreferrer">dependabot/dependabot-core</a></p>

---

## 1. The Three Pillars of Dependabot

Dependabot is not a single monolithic toggle; it is composed of three distinct capabilities that operate on different triggers and serve complementary roles in your repository's **Security → Dependabot** tab:

| Pillar | Trigger & Input | Primary Output | Configuration Required |
|---|---|---|---|
| **Dependabot alerts** | Dependency graph + GitHub Advisory Database + malware feeds | Vulnerability and malware alerts with severity, EPSS score, and reachability | Enable Dependency Graph & Dependabot alerts (no `dependabot.yml` needed) |
| **Dependabot security updates** | Open Dependabot alert on a supported manifest/lockfile | Automated PR bumping to the **lowest resolvable non-vulnerable version** | Enable Dependabot security updates (works out of the box without `dependabot.yml`) |
| **Dependabot version updates** | Scheduled cron (`daily`, `weekly`, `monthly`) | Automated PRs keeping dependencies current with latest releases | Requires `.github/dependabot.yml` (`version: 2`) |

### Dependabot Alerts: Dependency Graph, Advisory DB, Malware, Reachability, and EPSS

Every alert begins with GitHub's **Dependency Graph**, which parses repository manifests and lockfiles (as well as build-time submission snapshots) to build an inventory of direct and transitive packages. GitHub continuously correlates that graph against the **GitHub Advisory Database**—which aggregates CVEs, GHSA records, and curated **malware alerts**—so known compromised packages are flagged even before a traditional CVE is assigned.

To help teams prioritize beyond raw CVSS severity, Dependabot alerts enrich findings with two high-signal dimensions:

- **Reachability indicators:** For supported ecosystems, GitHub analyzes whether your codebase actually imports or calls the vulnerable symbol, separating latent transitive exposure from reachable execution paths.
- **EPSS (Exploit Prediction Scoring System):** Alerts surface FIRST EPSS probability and percentile data, estimating the likelihood that a vulnerability will be exploited in the wild over the next 30 days.

<figure class="mfig">
  <img src="/images/dependabot/fig01-dependabot-tab-official.avif" alt="GitHub repository Security tab showing the Dependabot alerts list with severity filters, ecosystem breakdown, and alert triage status" loading="lazy" />
  <figcaption>Figure 1 — The GitHub repository Dependabot alerts view, surfacing package ecosystem, severity, and remediation status directly from the dependency graph. Source: GitHub Docs.</figcaption>
</figure>

### Dependabot Security Updates vs. Version Updates

When **Dependabot security updates** are enabled, GitHub does not wait for your next scheduled maintenance window. Upon detecting a vulnerable dependency, Dependabot attempts to open a pull request targeting the **lowest resolvable non-vulnerable version**—minimizing the risk of breaking API changes while still satisfying lockfile constraints and peer dependencies.

By contrast, **Dependabot version updates** are proactive rather than reactive. Configured via `.github/dependabot.yml`, version updates run on a defined cadence (`daily`, `weekly`, or `monthly`) to keep dependencies fresh, reduce future upgrade leaps, and ensure that when an emergency security patch arrives, your repository is not five major versions behind.

<figure class="mfig">
  <img src="/images/dependabot/fig02-alerts-reachability-official.avif" alt="Dependabot alert detail view displaying vulnerability metadata, EPSS score, and reachability analysis indicators" loading="lazy" />
  <figcaption>Figure 2 — Dependabot alert detail view highlighting advisory context, EPSS exploitability probability, and code-level reachability signals. Source: GitHub Docs.</figcaption>
</figure>

---

## 2. Inside `dependabot-core`: 4-Stage Pipeline & Credentials Proxy

Under the hood, both security updates and version updates are powered by the open-source Ruby engine [`dependabot/dependabot-core`](https://github.com/dependabot/dependabot-core). Rather than relying on brittle regex replacements over lockfiles, `dependabot-core` invokes native package-manager tooling and executes every update job through a deterministic **4-stage pipeline**:

1. **`FileFetcher`:** Connects to the repository at the target branch/commit and retrieves manifest files, lockfiles, and supporting configuration (such as `.npmrc`, `pyproject.toml`, or `Dockerfile`) without cloning unnecessary history.
2. **`FileParser`:** Parses the fetched manifests and lockfiles into normalized `Dependabot::Dependency` structs, capturing current versions, requirement constraints, and dependency groups (`production` vs. `development`).
3. **`UpdateChecker`:** Queries upstream registries (or Git/OCI tags), evaluates version constraints, applies `ignore` and `cooldown` rules, and invokes native resolvers (such as `npm`, `pip`, `bundler`, `cargo`, or `go`) to determine the target version and updated dependency tree.
4. **`FileUpdater`:** Regenerates both the manifest and lockfile cleanly—preserving formatting where possible—and returns the exact file diff used to open or rebase the pull request.

<figure class="mfig">
  <img src="/images/dependabot/fig03-dependabot-core-arch-official.avif" alt="Official dependabot-core architecture diagram illustrating the isolated update container communicating through the Credentials Proxy to private registries and GitHub" loading="lazy" />
  <figcaption>Figure 3 — High-level <code>dependabot-core</code> execution architecture: untrusted package-manager resolution runs inside an isolated container while private registry credentials stay behind the Credentials Proxy. Source: <code>dependabot/dependabot-core</code>.</figcaption>
</figure>

### Why Sandboxing and the Credentials Proxy Matter

Evaluating dependency manifests is **not** a pure read-only operation. Legacy and dynamic ecosystems routinely execute arbitrary code during metadata inspection or dependency resolution: Python's `setup.py` runs arbitrary Python, Ruby's `.gemspec` evaluates Ruby code, and `npm` lifecycle scripts or custom plugins can invoke shell commands. If registry tokens or GitHub credentials lived inside the same container as the package manager, a malicious or compromised upstream package could exfiltrate secrets during `UpdateChecker` resolution.

To eliminate that blast radius, Dependabot separates execution into two boundaries:

- **Throwaway Update Sandbox Container:** Runs `dependabot-core` and native package-manager CLIs in an ephemeral, isolated container with no direct access to raw secrets.
- **Credentials Proxy:** Intercepts outbound HTTP/HTTPS requests from the update container, inspects the destination host and path, and injects the configured private registry credentials (npm tokens, PyPI credentials, Maven/NuGet auth, Docker registry tokens, or GitHub tokens) *only* for authorized upstream endpoints. Private tokens never enter the update container's environment variables or filesystem.

<figure class="mfig">
  <img src="/images/dependabot/fig04-three-pillars-and-pipeline.svg" alt="Diagram combining Dependabot's three pillars with the 4-stage dependabot-core pipeline (FileFetcher, FileParser, UpdateChecker, FileUpdater) and the Credentials Proxy boundary" loading="lazy" />
  <figcaption>Figure 4 — End-to-end architecture connecting Dependabot's three operational pillars to the 4-stage <code>dependabot-core</code> pipeline and Credentials Proxy isolation boundary.</figcaption>
</figure>

---

## 3. Supported Ecosystems & Execution on GitHub Actions Runners

Dependabot supports **34 package-manager entries** mapped across **30 unique `package-ecosystem` values** in `dependabot.yml` (because several `package-ecosystem` keys handle multiple package managers or lockfile formats under one umbrella).

| Category | `package-ecosystem` Key | Covered Tooling & Formats |
|---|---|---|
| **JavaScript / TypeScript** | `npm`, `bun` | `npm` covers `npm`, `pnpm`, and `yarn` (`package-lock.json`, `pnpm-lock.yaml`, `yarn.lock`); `bun` handles `bun.lock` / `bun.lockb` |
| **Python** | `pip`, `uv` | `pip` covers `pip`, `pipenv`, `pip-compile`, and `poetry`; `uv` supports `uv.lock` and `pyproject.toml` |
| **Systems & Backend** | `cargo`, `gomod`, `maven`, `gradle`, `nuget`, `composer`, `bundler`, `mix`, `pub`, `swift`, `elm` | Rust, Go modules, Java/JVM, .NET, PHP, Ruby, Elixir, Dart, Swift, Elm |
| **Containers & IaC** | `docker`, `docker-compose`, `helm`, `terraform`, `opentofu` | Container base images, Compose files, Helm charts, Terraform providers/modules, OpenTofu |
| **CI/CD & Tooling** | `github-actions`, `devcontainers`, `nix`, `gitsubmodule`, `bazel`, `conda`, `rust-toolchain`, `vcpkg`, `julia`, `pre-commit`, `dotnet-sdk` | Workflow action pins, devcontainer features, Nix flakes, submodules, Bazel, Conda, pre-commit hooks |

### Execution on GitHub Actions Runners

Modern Dependabot update jobs run on **GitHub Actions infrastructure** via the dynamic workflow `dynamic/dependabot/dependabot-updates`. Two operational details make this runner architecture especially important for platform teams:

1. **Resilience when Actions are disabled:** Even if a repository or organization restricts or disables standard GitHub Actions workflows, GitHub allows the internal `dynamic/dependabot/dependabot-updates` workflow to execute security updates so critical vulnerability patches are not silently blocked.
2. **Runner tiers and billing:**
   - **Standard GitHub-hosted runners:** Dependabot jobs running on standard GitHub-hosted runners are **free** and do **not** consume your organization's GitHub Actions minutes quota.
   - **Larger GitHub-hosted runners:** Teams with heavy monorepos or memory-intensive lockfile resolutions can route Dependabot jobs to larger runners (billed per normal Actions runner policies).
   - **Self-hosted runners:** Required when Dependabot must reach private registries behind a corporate firewall or VPN. Self-hosted Dependabot runners must be **Linux x64** machines with **Docker** installed (to spin up the isolated `dependabot-core` sandbox containers), and for security reasons, self-hosted Dependabot execution is **disabled on public repositories**.

---

## 4. Production `dependabot.yml` v2 Configuration

A well-tuned `.github/dependabot.yml` prevents PR storms while keeping supply-chain risk low. In `version: 2`, four features do most of the heavy lifting in production monorepos:

- **`directories` with globs:** Instead of duplicating identical `directory` blocks for dozens of microservices or packages, `directories` accepts glob patterns such as `"/services/*"` or `"/apps/**"`.
- **`cooldown` (3-day default on version updates):** Wait before opening version-update PRs for newly published releases so upstream registries have time to detect and yank compromised or broken packages. **GitHub enforces a 3-day default cooldown** on Dependabot version updates even when you do not explicitly specify a `cooldown` block, and you can tune `default-days` alongside `semver-major-days`, `semver-minor-days`, and `semver-patch-days`. Crucially, **Dependabot security updates bypass cooldowns** so CVE and malware fixes ship immediately.
- **`groups`:** Consolidate noisy single-package PRs into batched PRs filtered by `dependency-type` (`production` vs. `development`), `applies-to` (`version-updates` vs. `security-updates`), and `update-types` (`major`, `minor`, `patch`).
- **`multi-ecosystem-groups`:** Coordinate updates across *different* ecosystems—such as bumping a Python base image in `docker`, a `pip` dependency, and a `terraform` module together in a single synchronized pull request.

```yaml
# .github/dependabot.yml
version: 2

multi-ecosystem-groups:
  runtime-stack:
    schedule:
      interval: "weekly"
      day: "monday"
      time: "06:00"
      timezone: "UTC"

updates:
  # 1. Node / TypeScript monorepo services using globbed directories
  - package-ecosystem: "npm"
    directories:
      - "/apps/*"
      - "/packages/*"
    schedule:
      interval: "weekly"
      day: "monday"
      time: "06:00"
      timezone: "UTC"
    open-pull-requests-limit: 10
    cooldown:
      default-days: 3
      semver-major-days: 14
      semver-minor-days: 7
      semver-patch-days: 3
      exclude:
        - "@my-org/*"
    groups:
      dev-dependencies:
        applies-to: version-updates
        dependency-type: "development"
        update-types:
          - "minor"
          - "patch"
      prod-patches:
        applies-to: version-updates
        dependency-type: "production"
        update-types:
          - "patch"

  # 2. Python services synchronized with Docker & Terraform via multi-ecosystem-groups
  - package-ecosystem: "pip"
    directory: "/services/ml-api"
    multi-ecosystem-group: "runtime-stack"
    cooldown:
      default-days: 5
    ignore:
      - dependency-name: "torch"
        update-types: ["version-update:semver-major"]

  - package-ecosystem: "docker"
    directory: "/services/ml-api"
    multi-ecosystem-group: "runtime-stack"

  - package-ecosystem: "terraform"
    directory: "/infra/envs/prod"
    multi-ecosystem-group: "runtime-stack"

  # 3. GitHub Actions workflow pins
  - package-ecosystem: "github-actions"
    directory: "/"
    schedule:
      interval: "weekly"
      day: "monday"
    cooldown:
      default-days: 7
    groups:
      actions-minor-patch:
        update-types:
          - "minor"
          - "patch"
```

<figure class="mfig">
  <img src="/images/dependabot/fig05-cooldown-and-grouping-timeline.svg" alt="Timeline comparing Dependabot version updates subject to the 3-day default cooldown and batched into grouped PRs versus Dependabot security updates bypassing cooldown for immediate CVE patching" loading="lazy" />
  <figcaption>Figure 5 — Cooldown and grouping timeline: version updates wait through the configured cooldown window (3-day default) and batch into grouped or multi-ecosystem PRs, while security updates bypass cooldowns immediately.</figcaption>
</figure>

---

## 5. Reducing Alert Fatigue: EPSS & Auto-Triage Rules

Turning on Dependabot across an organization with hundreds of repositories often surfaces thousands of alerts—many of which sit in test runners, linters, or unexploited transitive packages. Rather than disabling alerts (which blinds your security posture), GitHub provides **Dependabot auto-triage rules** to filter noise before notifications or security-update PRs fire.

Auto-triage rules operate in two modes:

1. **GitHub-managed preset rules:** Ready-to-enable curated rulesets—such as dismissing low-impact alerts in `development`-scoped dependencies—that immediately cut noise without manual query authoring.
2. **Custom auto-triage rules:** Repository or organization-level rules combining metadata predicates:
   - **EPSS probability / percentile:** Suppress or deprioritize alerts with negligible real-world exploitation probability while keeping high-EPSS vulnerabilities active.
   - **Reachability:** Focus triage on reachable vulnerable calls rather than dead code paths.
   - **Dependency scope (`development` vs. `runtime`):** Auto-dismiss non-critical alerts in build/test-only tooling while enforcing strict SLAs on production runtime dependencies.
   - **Severity, CWE, and ecosystem:** Tailor exceptions for specific ecosystems or advisory classes, with full auditability in the alert's dismissal history.

Combined with **cooldowns** (which prevent supply-chain compromises from landing in PRs minutes after a malicious publish) and **grouped / multi-ecosystem updates** (which collapse dozens of PRs into reviewable batches), EPSS-backed auto-triage rules turn Dependabot from a noisy alert generator into a sustainable, high-signal engineering workflow.

---

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://docs.github.com/en/code-security/how-tos/secure-your-supply-chain" target="_blank" rel="noopener noreferrer">Secure Your Supply Chain</a> · <a href="https://docs.github.com/en/code-security/concepts/supply-chain-security/dependabot-alerts" target="_blank" rel="noopener noreferrer">About Dependabot Alerts</a> · <a href="https://docs.github.com/en/code-security/concepts/supply-chain-security/dependabot-security-updates" target="_blank" rel="noopener noreferrer">About Dependabot Security Updates</a> · <a href="https://docs.github.com/en/code-security/concepts/supply-chain-security/dependabot-version-updates" target="_blank" rel="noopener noreferrer">About Dependabot Version Updates</a> · <a href="https://docs.github.com/en/code-security/reference/supply-chain-security/dependabot-options-reference" target="_blank" rel="noopener noreferrer">dependabot.yml Options Reference</a> · <a href="https://docs.github.com/en/code-security/reference/supply-chain-security/supported-ecosystems-and-repositories" target="_blank" rel="noopener noreferrer">Supported Ecosystems and Repositories</a> · <a href="https://docs.github.com/en/code-security/concepts/supply-chain-security/dependabot-auto-triage-rules" target="_blank" rel="noopener noreferrer">About Dependabot Auto-Triage Rules</a> · <a href="https://docs.github.com/en/code-security/concepts/supply-chain-security/multi-ecosystem-updates" target="_blank" rel="noopener noreferrer">About Multi-Ecosystem Updates</a> · <a href="https://docs.github.com/en/code-security/concepts/supply-chain-security/dependabot-on-actions" target="_blank" rel="noopener noreferrer">Dependabot on GitHub Actions Runners</a> · <a href="https://github.com/dependabot/dependabot-core" target="_blank" rel="noopener noreferrer">dependabot/dependabot-core</a></p>
