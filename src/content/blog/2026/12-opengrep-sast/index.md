---
title: "Opengrep (LGPL-2.1) Deep Dive: Pure OCaml 5 SAST, Interfile Taint Analysis, and the Post-Semgrep Ecosystem"
description: "An engineering deep dive into Opengrep v2.2.0 (LGPL-2.1): its origin as a clean fork of Semgrep CE v1.100.0, complete Python removal in v2.0.0 via pure OCaml 5 multicore native binaries, --enable-interfile cross-file taint analysis, CLI and Agent Skill workflows, and Endor Labs benchmark analysis."
pubDate: 2026-12-29T06:30:00+01:00
category: "Security"
tags: ["Opengrep", "SAST", "AppSec", "SARIF", "Static Analysis", "Open Source"]
keywords: ["Opengrep", "Opengrep v2.2.0", "Opengrep SAST", "Semgrep fork", "LGPL-2.1 SAST", "OCaml 5 multicore", "interfile taint analysis", "--enable-interfile", "SARIF output", "AppSec", "Endor Labs benchmark", "Opengrep SKILL.md", "static analysis"]
featured: false
author: "Alex.Hsiao"
readTime: "10 min read"
cardImage: "./cover.webp"
cardImageAlt: "Opengrep LGPL-2.1 open-source SAST engine cover featuring the official Opengrep wordmark and cross-file static analysis architecture"
---

# Opengrep (LGPL-2.1) Deep Dive: Pure OCaml 5 SAST, Interfile Taint Analysis, and the Post-Semgrep Ecosystem

**Opengrep** is an open-source, **LGPL-2.1** (Lesser General Public License v2.1, a weak-copyleft license) static application security testing (SAST) engine born as a clean fork of **Semgrep CE (Community Edition) v1.100.0** after Semgrep introduced the Semgrep Rules License v1.0 in December 2024. If `grep` is like pressing **Ctrl+F** to scan raw text lines, a SAST engine works more like reading a sentence's **grammar diagram** (an abstract syntax tree, or AST) so it won't confuse a harmless comment or variable name with a real dangerous command. With **v2.0.0** (November 13, 2026) and **v2.2.0** (December 16, 2026), Opengrep crossed a major architectural threshold: it **completely removed the Python wrapper (`#827`)** to ship self-contained, **Cosign-signed native binaries built on OCaml 5 (a compiled, strongly typed functional language) multicore**, and unlocked **interfile (cross-file) taint analysis (`#779`)** behind `--enable-interfile`—all while preserving Semgrep YAML (a human-readable configuration format) rule compatibility across **37 named languages plus Generic**.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://www.opengrep.dev/" target="_blank" rel="noopener noreferrer">Opengrep Official Site</a> · <a href="https://www.opengrep.dev/about.html" target="_blank" rel="noopener noreferrer">About Opengrep</a> · <a href="https://www.opengrep.dev/examples.html" target="_blank" rel="noopener noreferrer">Opengrep Examples</a> · <a href="https://www.opengrep.dev/docs/index.html" target="_blank" rel="noopener noreferrer">Opengrep Documentation</a> · <a href="https://github.com/opengrep/opengrep" target="_blank" rel="noopener noreferrer">opengrep/opengrep (GitHub)</a> · <a href="https://github.com/opengrep/opengrep/releases/tag/v2.2.0" target="_blank" rel="noopener noreferrer">Opengrep v2.2.0 Release</a> · <a href="https://github.com/opengrep/opengrep/releases/tag/v2.0.0" target="_blank" rel="noopener noreferrer">Opengrep v2.0.0 Release</a> · <a href="https://github.com/opengrep/opengrep/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">Opengrep LICENSE (LGPL-2.1)</a> · <a href="https://github.com/opengrep/skills" target="_blank" rel="noopener noreferrer">opengrep/skills (GitHub)</a> · <a href="https://github.com/opengrep/skills/blob/main/skills/opengrep/SKILL.md" target="_blank" rel="noopener noreferrer">Opengrep SKILL.md</a> · <a href="https://github.com/opengrep/opengrep-playground" target="_blank" rel="noopener noreferrer">opengrep/opengrep-playground</a> · <a href="https://github.com/opengrep/opengrep-rules" target="_blank" rel="noopener noreferrer">opengrep/opengrep-rules</a> · <a href="https://www.aikido.dev/blog/opengrep-sast-one-year" target="_blank" rel="noopener noreferrer">One Year of Opengrep: How an Open-Source Fork Became a Real SAST Engine</a></p>

<figure class="mfig"><div style="background:#0e1116;border-radius:6px;padding:24px 32px;display:flex;align-items:center;justify-content:center;"><img src="/images/opengrep-sast/official-opengrep-logo-dark.svg" alt="Opengrep official dark wordmark" width="420" height="72" loading="lazy" /></div><figcaption>Official Opengrep wordmark from the Opengrep consortium (LGPL-2.1 open-source SAST engine).</figcaption></figure>

<section class="mfig-lead">
  <div class="mfig-lead-head">
    <span class="card-tag">30-SECOND TL;DR // OPENGREP v2.2.0 (LGPL-2.1)</span>
    <p class="mfig-lead-kicker">A community-governed, drop-in successor to Semgrep CE that removes Python entirely, adds native cross-file taint tracking, and ships signed OCaml 5 multicore binaries.</p>
    <h3 class="mfig-lead-title">Three architectural shifts defining Opengrep in late 2026.</h3>
    <p class="mfig-lead-sub">Zero-Python native runtime, opt-in interfile taint analysis, and multi-vendor LGPL-2.1 stewardship.</p>
  </div>
  <div class="mfig-lead-grid">
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/></svg></div>
      <div class="mfig-tag">01 / PURE OCAML 5</div>
      <h4>Python removed (#827)</h4>
      <p>Since v2.0.0, Opengrep ships self-contained, Cosign-signed OCaml 5 multicore native binaries with zero pip or Python runtime dependency.</p>
      <div class="mfig-meta">V2.2.0 · 2026-12-16</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="3"/><circle cx="18" cy="18" r="3"/><path d="M8.6 8.6 15.4 15.4"/><circle cx="18" cy="6" r="3"/><path d="M15 6H9"/></svg></div>
      <div class="mfig-tag">02 / INTERFILE TAINT</div>
      <h4>Cross-file dataflow (#779)</h4>
      <p>Tracks untrusted inputs across module boundaries with --enable-interfile, emitting tree-based dataflow traces via --dataflow-traces.</p>
      <div class="mfig-meta">37 LANGUAGES + GENERIC</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg></div>
      <div class="mfig-tag">03 / OPEN STEWARDSHIP</div>
      <h4>LGPL-2.1 consortium</h4>
      <p>Backed by Aikido Security, Amplify Security, Endor Labs, Kodem, Orca Security, and others—keeping engine and YAML rule compatibility open.</p>
      <div class="mfig-meta">DROP-IN SEMGREP YAML</div>
    </div>
  </div>
</section>

---

## 1. Origin Story: Why Opengrep Forked Semgrep CE

The catalyst for Opengrep was licensing, not syntax. Think of an open-source project like a **public recipe book** anyone can cook from and share; on **December 13, 2024**, Semgrep introduced the **Semgrep Rules License v1.0**, which acted more like a **restaurant chain changing the rules on using its menu commercially**, restricting how commercial security vendors and downstream tools could redistribute and run Semgrep-authored rules. One day later, on **December 14, 2024**, maintainers created a clean fork of **Semgrep CE v1.100.0**—preserving the **LGPL-2.1** license of the analysis engine—and formally announced **Opengrep** on **January 23, 2025**.

Rather than belonging to a single commercial vendor, Opengrep is steered by a multi-company consortium listed on [`opengrep.dev`](https://www.opengrep.dev/about.html), including **Aikido Security**, **Amplify Security**, **Endor Labs**, **Kodem**, and **Orca Security** (alongside additional ecosystem sponsors). This multi-vendor model prevents unilateral relicensing of the core engine while pooling engineering investment into capabilities historically reserved for proprietary SAST tiers—most notably cross-file taint tracking and multicore performance.

---

## 2. The v2.0.0–v2.2.0 Milestone: Pure OCaml 5 and Interfile Taint

For its first year, Opengrep kept Semgrep's dual-runtime design: a Python CLI wrapper orchestrating an OCaml analysis core (`semgrep-core`). On **November 13, 2026**, [**Opengrep v2.0.0**](https://github.com/opengrep/opengrep/releases/tag/v2.0.0) ended that split, followed by the current stable release [**v2.2.0**](https://github.com/opengrep/opengrep/releases/tag/v2.2.0) on **December 16, 2026**:

- **Complete Python removal (`#827`):** The CLI (command-line interface), rule loader, output formatters, and LSP (Language Server Protocol, powering live editor diagnostics) server now run inside a single **pure OCaml 5 multicore** native binary. Think of it as a **self-contained toolbox** you can carry straight onto any job site instead of needing a separate power converter and Python interpreter installed first. Each release ships as a **Cosign-signed binary** (using Sigstore's cryptographic signing tool)—like a **tamper-evident factory seal** proving the tool wasn't swapped in transit—with zero `pip` (Python's package installer), virtualenv, or Python version conflicts in CI (continuous integration) containers.
- **Interfile (cross-file) taint analysis (`#779`):** Opengrep can now follow tainted sources across imported modules and helper files instead of resetting taint state at file boundaries. In everyday terms, **taint analysis** works like tracing a suspicious ingredient from the delivery dock (`source`), checking whether it gets properly washed (`sanitizer`), before it lands in the soup pot (`sink`). Crucially, cross-file analysis is **opt-in via `--enable-interfile`**—marking a rule with `interfile: true` alone does not activate the interfile engine.

<figure class="mfig"><img src="/images/opengrep-sast/fig01-opengrep-architecture.svg" alt="Opengrep v2.2.0 pure OCaml 5 multicore architecture diagram showing CLI input, rule loader, AST parser, intraprocedural/interprocedural/interfile analyzers, and SARIF/LSP/autofix outputs" width="960" height="440" loading="lazy" /><figcaption>Architecture of Opengrep v2.2.0 after Python removal (#827): a single Cosign-signed OCaml 5 multicore binary handles rule loading, AST parsing, taint/dataflow analysis, and output generation.</figcaption></figure>

---

## 3. Core Static Analysis Capabilities

Opengrep is designed as a drop-in engine for teams with existing Semgrep YAML rulebases while expanding semantic precision across **37 named programming languages plus Generic fallback**.

| Capability | What It Does | Key Flag / Mechanism |
| :--- | :--- | :--- |
| **Semgrep YAML compatibility** | Runs existing Semgrep rule syntax and community rulesets (`opengrep-rules`) | `--config p/default` or local `.yml` |
| **Semantic & type-aware matching** | Matches AST patterns with type inference instead of fragile regular expressions (regexes) | `-e '<pattern>'` / `-l <lang>` |
| **Constant & symbolic propagation** | Resolves aliases, assigned strings, and constant expressions before matching | Enabled by default in the core engine |
| **Field-sensitive taint** | Tags a dirty apple (`obj.user_input`) in a fruit basket without throwing away the clean orange (`obj.static_config`) next to it | `mode: taint` rules |
| **Higher-order functions & lambdas** | Propagates taint and callbacks through closures, map/filter chains, and lambdas (inline anonymous functions) | Built into taint engine |
| **Interfile taint analysis** | Tracks untrusted data across imports and helper modules (`#779`) | `--enable-interfile` + rule flag |
| **Tree-based dataflow traces** | Prints full source-to-sink propagation steps for rapid triage | `--dataflow-traces` |
| **Autofix & dry-run preview** | Applies safe rule-defined patches or previews diffs before editing | `--autofix --dryrun` |
| **Editor integration (LSP)** | Runs real-time diagnostics inside VS Code, Neovim, and JetBrains | `opengrep lsp` |
| **CI & PR (pull request) diff scanning** | Scans only newly introduced findings against a base git commit | `opengrep ci --baseline-commit` |

### Visualizing Taint Scopes: Intraprocedural vs. Interfile

Most free SAST scanners stop at single-function (intraprocedural) or single-file (interprocedural) analysis. Think of **taint analysis** (`source` → `sanitizer` → `sink`) like watching a suspicious ingredient enter the delivery dock, checking whether it gets washed, and seeing if it reaches the soup pot. Single-function analysis only watches **one kitchen counter**, and single-file (intrafile) analysis watches **the whole restaurant kitchen**—but in modern web apps where HTTP handlers live in `src/server.js` and shell or SQL helpers live in `src/utils.js`, you need **interfile taint** to trace deliveries across **two different buildings (files)**, or single-file scanning misses the bug entirely.

<figure class="mfig"><img src="/images/opengrep-sast/fig02-taint-analysis-scopes.svg" alt="Diagram comparing intraprocedural, interprocedural single-file, and interfile cross-file taint analysis scopes in Opengrep" width="960" height="420" loading="lazy" /><figcaption>Taint analysis scope comparison: intraprocedural (one function), interprocedural (one file), and Opengrep's interfile mode (#779, gated by --enable-interfile) across module boundaries.</figcaption></figure>

The official screenshot below demonstrates Opengrep tracing a command-injection vulnerability across files—from an untrusted request source in `src/server.js` through a helper wrapper in `src/utils.js` to the execution sink.

<figure class="mfig"><img src="/images/opengrep-sast/official-interfile-screenshot.avif" alt="Opengrep interfile command-injection trace from src/server.js through src/utils.js" width="1200" height="683" loading="lazy" /><figcaption>Opengrep interfile command-injection trace from <code>src/server.js</code> through <code>src/utils.js</code>, source: <a href="https://github.com/opengrep/opengrep" target="_blank" rel="noopener noreferrer">opengrep/opengrep</a>.</figcaption></figure>

---

## 4. Official CLI Installation, Scans, and Agent Skill Workflow

Because v2.x ships standalone native binaries, installing Opengrep takes a single command with no Python toolchain required.

### Install Native Binaries

```bash
# Linux / macOS (official installer)
curl -fsSL https://raw.githubusercontent.com/opengrep/opengrep/main/install.sh | bash

# Windows PowerShell
irm https://raw.githubusercontent.com/opengrep/opengrep/main/install.ps1 | iex
```

### Add the Official Agent Skill

For AI coding agents (Claude Code, Cursor, Codex, and compatible runners), Opengrep publishes an official Skill repository—structured instructions that teach AI agents how to invoke a tool correctly ([`opengrep/skills`](https://github.com/opengrep/skills) · [`SKILL.md`](https://github.com/opengrep/skills/blob/main/skills/opengrep/SKILL.md)):

```bash
npx skills add opengrep/skills
```

### Everyday CLI Workflows

```bash
# Standard scan exporting SARIF for GitHub Code Scanning or CI ingestion
opengrep scan --config p/default --sarif -o results.sarif .

# Enable cross-file (interfile) taint analysis with full dataflow traces
opengrep scan --config ./rules --enable-interfile --dataflow-traces .

# Quick ad-hoc semantic code search (no YAML file needed)
opengrep scan -l python -e 'eval($X)' .

# Preview rule-defined autofixes safely before modifying files
opengrep scan --config ./rules --autofix --dryrun .

# PR / CI diff scan against the main branch
opengrep ci --baseline-commit origin/main

# Start the built-in Language Server Protocol (LSP) daemon
opengrep lsp
```

When exporting `--sarif -o results.sarif`, Opengrep produces standard **SARIF v2.1.0** (Static Analysis Results Interchange Format) artifacts—think of SARIF as a **universal medical lab report form** that every hospital dashboard can read, no matter which machine ran the test—so results drop straight into GitHub Advanced Security, GitLab SAST, DefectDojo, or custom PR-annotation pipelines. It also attaches **fingerprints**: a **permanent fingerprint** on each issue so adding or renaming lines above it doesn't make an existing finding look like a brand-new stranger. For a full breakdown of SARIF's schema, fingerprints, and `codeFlows`, see our companion guide: [SARIF v2.1.0 Deep Dive: The Standard Format for Static Analysis Findings](/blog/2026/12-sarif-format/).

---

## 5. Performance Benchmarks: What Is Measured vs. Not Yet Published

The most widely cited third-party speed comparison comes from **Endor Labs**, testing **Opengrep 1.2.2 vs. Semgrep 1.122.0** across real-world repositories and rulesets:

- **Average speedup:** **3.15x faster** than Semgrep
- **Median speedup:** **3.22x faster**
- **Observed range:** **1.07x to 4.14x faster**
- **Primary driver:** Optimized rule loading and reduced startup/overhead before matching begins—which is like **opening the instruction manual quickly**, rather than a guarantee of how fast it reads every page of a huge novel.

<figure class="mfig"><img src="/images/opengrep-sast/fig03-endor-benchmark-chart.svg" alt="Endor Labs benchmark chart comparing Opengrep 1.2.2 vs Semgrep 1.122.0 speedup: 3.15x average, 3.22x median, and 1.07x to 4.14x range" width="960" height="380" loading="lazy" /><figcaption>Endor Labs speedup benchmark (Opengrep 1.2.2 vs. Semgrep 1.122.0): 3.15x average, 3.22x median, and 1.07x–4.14x range. Note: no official v2.x cross-file or OWASP Benchmark table is published yet.</figcaption></figure>

> **Transparency note on v2.x benchmarks:** As of **v2.2.0 (December 2026)**, there is **no officially published v2.x cross-file benchmark table or OWASP Benchmark (the Open Worldwide Application Security Project's standard SAST accuracy suite) score comparison** from the Opengrep project. Avoid extrapolating 1.2.2 rule-loading speedups to `--enable-interfile` scans on monorepos until you measure on your own target repository.

Also keep the practical guidance from Opengrep's official [`SKILL.md`](https://github.com/opengrep/skills/blob/main/skills/opengrep/SKILL.md) in mind: **for simple literal text searches, `grep` or `ripgrep` (a fast Rust-based text search tool) is 10–100x faster** because raw Ctrl+F text scanning doesn't have to parse every file into a full grammar diagram (AST) and run semantic propagation. Reserve Opengrep for structural, type-aware, or taint-flow queries where regexes break down.

---

## 6. Five Common Misconceptions Corrected

| Misconception | Reality (as of Opengrep v2.2.0) |
| :--- | :--- |
| **"Opengrep still requires Python and pip."** | **False for v2.x.** Python was completely removed in **v2.0.0 (`#827`)**; Opengrep ships self-contained, Cosign-signed OCaml 5 multicore native binaries. |
| **"Opengrep only supports single-file scanning."** | **False.** Interfile (cross-file) taint analysis landed in **v2.0.0 (`#779`)** and follows dataflow across module boundaries. |
| **"Setting `interfile: true` in a YAML rule is enough."** | **False.** Cross-file analysis is gated at runtime; you must pass **`--enable-interfile`** on the CLI to activate it. |
| **"LGPL-2.1 covers Semgrep's v1.0 rule registry."** | **False.** LGPL-2.1 governs the **Opengrep engine** and community rules under `opengrep-rules`; Semgrep's proprietary **Rules License v1.0** applies to Semgrep-authored rules. |
| **"Opengrep is slower than Semgrep CE."** | **False.** In the Endor Labs benchmark (Opengrep 1.2.2 vs. Semgrep 1.122.0), Opengrep was **3.15x faster on average** (median 3.22x, range 1.07x–4.14x). |

---

## 7. Quick Decision Guide: When to Pick Opengrep

- **Drop-in CI SAST without licensing risk:** You already have Semgrep YAML rules and want an LGPL-2.1 engine with Cosign-signed native binaries and zero Python image bloat.
- **Cross-file taint in open source:** You need `--enable-interfile` dataflow traces (`--dataflow-traces`) and SARIF output without upgrading to a proprietary enterprise tier.
- **AI-assisted code review:** You want agents to run deterministic AST checks via `npx skills add opengrep/skills` rather than relying on LLM (large language model) guesswork or brittle regexes.
- **When to use something else:** For literal string lookups (`TODO`, exact symbol names), use `ripgrep`. For full compiler-grade whole-program call graphs in compiled languages (e.g., C/C++/Java bytecode), consider pairing Opengrep with dedicated compiler-frontend analyzers.

<p class="mfig-source-note"><span class="mfig-source-label">ALL PRIMARY SOURCES</span> <a href="https://www.opengrep.dev/" target="_blank" rel="noopener noreferrer">Opengrep Official Site</a> · <a href="https://www.opengrep.dev/about.html" target="_blank" rel="noopener noreferrer">About Opengrep</a> · <a href="https://www.opengrep.dev/examples.html" target="_blank" rel="noopener noreferrer">Opengrep Examples</a> · <a href="https://www.opengrep.dev/docs/index.html" target="_blank" rel="noopener noreferrer">Opengrep Documentation</a> · <a href="https://github.com/opengrep/opengrep" target="_blank" rel="noopener noreferrer">opengrep/opengrep (GitHub)</a> · <a href="https://github.com/opengrep/opengrep/releases/tag/v2.2.0" target="_blank" rel="noopener noreferrer">Opengrep v2.2.0 Release</a> · <a href="https://github.com/opengrep/opengrep/releases/tag/v2.0.0" target="_blank" rel="noopener noreferrer">Opengrep v2.0.0 Release</a> · <a href="https://github.com/opengrep/opengrep/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">Opengrep LICENSE (LGPL-2.1)</a> · <a href="https://github.com/opengrep/skills" target="_blank" rel="noopener noreferrer">opengrep/skills (GitHub)</a> · <a href="https://github.com/opengrep/skills/blob/main/skills/opengrep/SKILL.md" target="_blank" rel="noopener noreferrer">Opengrep SKILL.md</a> · <a href="https://github.com/opengrep/opengrep-playground" target="_blank" rel="noopener noreferrer">opengrep/opengrep-playground</a> · <a href="https://github.com/opengrep/opengrep-rules" target="_blank" rel="noopener noreferrer">opengrep/opengrep-rules</a> · <a href="https://www.aikido.dev/blog/opengrep-sast-one-year" target="_blank" rel="noopener noreferrer">One Year of Opengrep: How an Open-Source Fork Became a Real SAST Engine</a> · <a href="/blog/2026/12-sarif-format/">Companion Guide: SARIF v2.1.0 Format</a></p>
