---
title: "oxc-project/tsrs v7.1.0: A Function-by-Function Rust Port of TypeScript 7"
description: "Inside oxc-project/tsrs v7.1.0: a function-by-function Rust port of TypeScript 7 (tsgo), its conformance matrix, benchmarks, lint mode, and real limits."
pubDate: 2026-12-22T15:58:00+01:00
category: "Developer Tools"
featured: false
author: "Alex Trinity"
readTime: "9 min read"
cardImage: "./cover.webp"
cardImageAlt: "Official launch artwork for tsrs illustrating the Rust port of the TypeScript 7 type checker under the Oxc toolchain"
tags: ["Developer Tools", "TypeScript", "Rust", "Oxc", "Compiler", "Linting", "WebAssembly", "Open Source"]
keywords: ["tsrs", "oxc-project tsrs", "tsrs v7.1.0", "TypeScript Rust port", "TypeScript 7", "tsgo", "Oxc toolchain", "Oxlint type-aware linting", "tsrs-lint", "tsgolint", "Cloudflare VoidZero", "Max Schwenk", "Rust type checker", "mimalloc", "PGO BOLT", "Fourslash LSP", "tsrs --fast", "tsrs wasm", "Apache-2.0", "TypeScript conformance suite"]
---

# oxc-project/tsrs v7.1.0: A Function-by-Function Rust Port of TypeScript 7

When Microsoft rewrote the TypeScript compiler in Go (**tsgo**) for TypeScript 7, it proved that native code could drastically shrink type-checking latency. **`oxc-project/tsrs`** goes one step further: it is a **function-by-function Rust port** of TypeScript 7's Go implementation, released as stable **`v7.1.0`** on December 18, 2026 and pinned to **`microsoft/TypeScript` `7.1.2`** (commit `715a8bf8d11b`). Licensed under **`Apache-2.0`** and built on **Rust Edition 2024** (**MSRV** `1.100`), `tsrs` serves as a drop-in replacement for the compiler, **LSP** server (`--lsp -stdio`), Node **API** server (`--api`), and type-aware linter backend (`tsrs-lint` for Oxlint).

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCE</span> <a href="https://github.com/oxc-project/tsrs" target="_blank" rel="noopener noreferrer">oxc-project/tsrs (GitHub)</a> · <a href="https://github.com/oxc-project/tsrs/releases/tag/v7.1.0" target="_blank" rel="noopener noreferrer">v7.1.0 Release</a> · <a href="https://oxc.rs/blog/2026-12-18-tsrs-7-1" target="_blank" rel="noopener noreferrer">tsrs 7.1: TypeScript in Rust (Oxc Blog)</a> · <a href="https://blog.cloudflare.com/typescript-rust-port/" target="_blank" rel="noopener noreferrer">Introducing tsrs: A port of TypeScript to Rust (Cloudflare Blog)</a> · <a href="https://tsrs-playground.void.app" target="_blank" rel="noopener noreferrer">tsrs Playground</a> — All canonical URLs verified HTTP 200 on December 22, 2026 (3,800 stars, 98 forks, 122 open issues).</p>

---

## 1. Origin, Stewardship & Why It Is Not a Fork

`tsrs` was originally kickstarted by **Max Schwenk** (`@maschwenk`, Owner.com) and created on GitHub on **October 1, 2026**. It is now incubated under the **Oxc** umbrella (`oxc-project`) in collaboration with **Cloudflare** and **VoidZero**, coordinated alongside the official TypeScript team.

Crucially, both Cloudflare's October 20, 2026 announcement and the repository documentation emphasize that **`tsrs` is not a language fork**. Microsoft's TypeScript team retains full control over language design and semantics. Inside `docs/COMPATIBILITY.md`, the project enforces a strict behavioral rule:

> *"The Go code is the spec: any difference from it in diagnostics, their order, message text or exit code is a tsrs bug under the reference defaults, even when tsrs's output looks better."*

Its versioning scheme mirrors that contract: major and minor versions track the ported TypeScript release, while the patch number is reserved for `tsrs` fixes or upstream TypeScript patch releases. For example, TypeScript `7.1.2` maps directly to `tsrs 7.1.0`, a subsequent `tsrs`-only fix becomes `7.1.1`, and an upstream `7.1.3` release advances to `7.1.2`.

| Snapshot Field | Verified Value (Dec 22, 2026) |
| :--- | :--- |
| **Repository & License** | `oxc-project/tsrs` · `Apache-2.0` |
| **Created / Latest Stable** | `2026-10-01` / `v7.1.0` (`2026-12-18`) |
| **GitHub Metrics** | `3,800` stars · `98` forks · `122` open issues |
| **Upstream Pin (`Cargo.toml`)** | `microsoft/TypeScript` `7.1.2` (`715a8bf8d11b`) |
| **Toolchain & Workspace** | Rust Edition `2024` · MSRV `1.100` · Resolver `3` · **38 crates** (34 on crates.io as of `0.24.0`) |
| **Primary Codebase Breakdown** | Rust (`26.7 MB`), TypeScript (`4.1 MB`), JavaScript (`1.2 MB`), Go (`127 KB`) |
| **Contribution Policy** | Bug reports open (minimal repro required); **PRs remain closed** due to review bandwidth |

<figure class="mfig"><img src="/images/oxc-tsrs/official-tsrs-cloudflare-1.avif" alt="Official Cloudflare announcement graphic introducing tsrs as a Rust port of TypeScript 7" width="1200" height="677" loading="eager" /><figcaption>FIG 01 // Official announcement visual from Cloudflare introducing <code>tsrs</code> as a coordinated Rust port of TypeScript 7 rather than a fork. Source: <a href="https://blog.cloudflare.com/typescript-rust-port/" target="_blank" rel="noopener noreferrer">Cloudflare Blog (Oct 20, 2026)</a>.</figcaption></figure>

---

## 2. Architecture: 38 Workspace Crates & Systems Choices

Rather than rewriting TypeScript's type system from scratch, `tsrs` mirrors `tsgo`'s module boundaries across **38 Cargo workspace crates** under `crates/`. That structure keeps upstream updates mechanical and lets downstream tools embed only the layers they need.

<figure class="mfig"><img src="/images/oxc-tsrs/fig01-tsgo-to-tsrs-pipeline.svg" alt="Monochrome pipeline diagram showing how microsoft/TypeScript 7.1.2 (tsgo) maps through the 38-crate tsrs Rust workspace into CLI, LSP, Node API, tsrs-lint, and WASM targets" width="600" height="1184" loading="lazy" /><figcaption>FIG 02 // From <code>tsgo</code> behavioral spec to <code>tsrs</code> delivery targets: 38 Rust workspace crates organized across frontend, checking, emit, language service, and tooling layers.</figcaption></figure>

| Layer | Representative Workspace Crates | Role |
| :--- | :--- | :--- |
| **Frontend & Core** | `tsrs_core`, `tsrs_diagnostics`, `tsrs_spanmap`, `tsrs_ast`, `tsrs_scanner`, `tsrs_parser`, `tsrs_binder`, `tsrs_vfs`, `tsrs_module`, `tsrs_tsoptions`, `tsrs_modulespecifiers` | Tokenizing, parsing, binding, virtual filesystem, module resolution, and `tsconfig` handling |
| **Checking** | `tsrs_checker`, `tsrs_pseudochecker` | Full type inference, constraint checking, and parallel worker coordination |
| **Emit & Transforms** | `tsrs_compiler`, `tsrs_printer`, `tsrs_transformers`, `tsrs_sourcemap`, `tsrs_declarations`, `tsrs_incremental`, `tsrs_execute` | JS/DTS emit, source maps, incremental build state, and `--build` execution |
| **Language Service & API** | `tsrs_astnav`, `tsrs_lsproto`, `tsrs_ls`, `tsrs_project`, `tsrs_projectutil`, `tsrs_lsp`, `tsrs_api`, `tsrs_api_transport`, `tsrs_api_codec`, `tsrs_ipc`, `tsrs_contentmapper`, `tsrs_fswatch` | Editor LSP (`--lsp -stdio`), Node API (`--api`), file watching, and `.vue`/`.svelte`/`.astro` content mappers |
| **Lint, CLI & WASM** | `tsrs_lint`, `tsrs_cli`, `tsrs_wasm`, `tsrs_bench`, `tsrs_testrunner`, `tsrs_contentmappertest` | Headless `tsrs-lint` binary (62 `tsgolint` rules), CLI, `@tsrs/wasm`, and conformance runners |

### Engineering Optimizations Under the Hood

- **Memory Allocator (`mimalloc-safe` v3):** Configured with `no_thp` by default to keep RSS (resident memory) predictable. On Linux, lint runs optionally enable Transparent Huge Pages via `MIMALLOC_ALLOW_THP=1` unless `TSRS_LINT_HUGE_PAGES=0` is set.
- **Parallel Parsing (`rayon`):** Defaults to `min(available parallelism, 32)` threads and can be tuned with `RAYON_NUM_THREADS`.
- **PGO & BOLT Release Pipeline:** CI release builds apply both **Profile-Guided Optimization (PGO)** and LLVM's post-link **BOLT** layout optimizer — trained on `--fast` checks too since PR #976.
- **Exact Unicode & Hashing:** Pins `unicode-id-start = "=1.1.2"` (Unicode 15.1.0 matching TypeScript's tables) and `icu_normalizer = "=2.3.0"`, alongside `simdutf8`, `xxhash-rust` (`xxh3`), `rustc-hash`, `hashbrown`, and `smallvec`.
- **Leaf-File Freeing & `--maxMemory`:** PRs #1384, #1385, #1411, and #1424 release checked leaf **AST** trees unreachable from other files (returning pages in `4 MiB` batches), cutting peak memory by up to `13–15%` in VS Code checks. Opt-in `--maxMemory <size>` / `TSRS_MAX_MEMORY` retires and replaces the largest checker once `--noEmit` crosses the target ceiling.
- **Prebuilt Targets:** macOS `arm64`/`x64`, Linux `x64`/`arm64` (`glibc` and `musl`), Windows `x64`/`arm64` (`aarch64-pc-windows-msvc` since `0.25.0`), plus `@tsrs/wasm` (`wasm32-wasip1` with bundled standard libs and an `80 MiB` shadow stack).

---

## 3. Default Mode vs. `--fast` Mode

A key reason `tsrs` achieves both strict parity and aggressive speedups is separating its **reference default** from its **opt-in fast preset**:

| Behavior | Default Mode (matches `tsgo`) | `--fast` / `TSRS_FAST=1` |
| :--- | :--- | :--- |
| **Worker Checkers** | 4 checkers (capped by file count) | Adaptive up to 16 cores, then `max(16, cores/2)` capped at 32 |
| **File Assignment** | Matches Go's file assignment and checker history | Locality-based assignment + work stealing |
| **Extra Optimizations** | Reference baseline only | Extra caches, lazy member binding, lazy `.d.ts` parsing (when `skipLibCheck`/`noCheck`) |
| **Default Usage** | Compilation (`tsrs --noEmit`, `--build`) | **Default for linting** (`TSRS_FAST=0` disables it) |
| **Exact Parity Guarantee** | Strict Go parity under reference defaults | Documented history/depth-limit side effects; not guaranteed identical for every program |

---

## 4. TypeScript `7.1.2` Conformance Matrix

Because every bug report is judged against `tsgo`, conformance coverage is tracked directly in `docs/COMPATIBILITY.md`. At the **`7.1.2`** pin, `tsrs` reports zero unexpected differences across its core compiler conformance sweep:

<figure class="mfig"><img src="/images/oxc-tsrs/fig02-tsrs-conformance-matrix.svg" alt="Monochrome conformance matrix chart displaying tsrs 7.1.2 pass rates across compiler variants, Fourslash LSP, Node API SDK, tsbuild, tsc scenarios, tsgolint rules, and content mappers" width="600" height="902" loading="lazy" /><figcaption>FIG 03 // <code>tsrs</code> conformance snapshot against TypeScript <code>7.1.2</code> (excluding documented skips and known differences). Source: <a href="https://github.com/oxc-project/tsrs/blob/main/docs/COMPATIBILITY.md" target="_blank" rel="noopener noreferrer">docs/COMPATIBILITY.md</a>.</figcaption></figure>

| Suite | Result at `7.1.2` Pin | Notes |
| :--- | :--- | :--- |
| **Compiler Conformance (Go history)** | **15,854 variants / 0 diffs** | `14,133` error, `13,380` `.types` & `.symbols`, `14,057` `.js`, `153` `.js.map`, `160` `.sourcemap.txt`; 0 crashes, 0 timeouts |
| **Compiler Conformance (`--fast`)** | **15,854 variants / 0 diffs** | `14,122` error, `13,369` `.types`/`.symbols`, `14,046` `.js` baselines |
| **Fourslash LSP (`--lsp -stdio`)** | **4,243 / 4,651** | Verified via Go subprocess runner (`0` failures, `408` skipped) |
| **Node API SDK (`--api`)** | **1,254 / 1,254** | Full SDK suite pass at `7.1.2` pin |
| **Project References (`tsbuild`)** | **297 / 300** | Scenario baselines under `--build` |
| **Project References (`tsc`)** | **342 / 365** | Scenario baselines under `--build` |
| **Type-Aware Lint (`tsrs-lint`)** | **62 / 62 rules** | Matches pinned `tsgolint` rule set for **Oxlint `1.92.0+`** |
| **Content Mappers** | **53 / 53 variants** | `.vue`, `.svelte`, `.astro` (requires `TSRS_LINT_RUN_EXTERNAL_CODE=1` under Oxlint) |

---

## 5. Benchmarks — With Exact Version Caveats

Performance numbers in `tsrs` evolved rapidly across late-2026 betas. To stay accurate, always read each benchmark together with its exact release tag, hardware, and flag configuration.

*(Context note: Cloudflare's October 20, 2026 launch blog cited early results of "up to 8× faster and 70% less memory" compared to TypeScript 7.0 at equal worker counts. The structured repository benchmarks below capture controlled, repeatable runs.)*

### A. Standalone Type Checking (`bench/RESULTS.md`)

> **Version Caveat:** Measured on **October 28, 2026** comparing **`tsrs 0.20.1-ts7.1.0-beta`** against `TypeScript 7.1.0-beta` (`microsoft/TypeScript@3e9236361fa9`) — **not** the final `v7.1.0` release. Hardware: **Apple M3 Max** (14 cores, 36 GB, Darwin arm64), Hyperfine 2.0.0, `-p <project> --noEmit --incremental false --pretty false`, medians of 10 interleaved runs (5 for TypeScript), with **identical diagnostics** across all 19 projects.

<figure class="mfig"><img src="/images/oxc-tsrs/official-tsrs-bench.svg" alt="Official tsrs benchmark chart comparing wall time and peak memory of TypeScript 7.1 beta, tsrs default, and tsrs --fast across real-world repositories" width="1200" height="688" loading="lazy" /><figcaption>FIG 04 // Official check time and peak memory chart from <code>bench/RESULTS.md</code> (<code>tsrs 0.20.1-ts7.1.0-beta</code> on Apple M3 Max, 14 cores). Source: <a href="https://github.com/oxc-project/tsrs/blob/main/bench/RESULTS.md" target="_blank" rel="noopener noreferrer">oxc-project/tsrs bench/RESULTS.md</a>.</figcaption></figure>

| Project | TS 7.1 beta | `tsrs` default | `tsrs --fast` | `--fast` Speedup | TS 7.1 beta RAM | `tsrs --fast` RAM | RAM Reduction |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `mikro-orm` | 4.63 s | 1.38 s | **0.70 s** | **6.62× faster** | 4.20 GiB | 1.81 GiB | 2.33× less |
| `t3code-server` | 7.20 s | 1.73 s | **1.19 s** | **6.05× faster** | 4.36 GiB | 1.95 GiB | 2.24× less |
| `next-packages-next` | 1.47 s | 0.53 s | **0.25 s** | **5.98× faster** | 1.36 GiB | 635 MiB | 2.20× less |
| `vscode` | 5.27 s | 2.01 s | **0.91 s** | **5.80× faster** | 5.46 GiB | 1.99 GiB | 2.75× less |
| `supabase-studio` | 4.01 s | 1.47 s | **0.79 s** | **5.05× faster** | 3.20 GiB | 1.54 GiB | 2.08× less |
| `webpack` | 0.74 s | 0.28 s | **0.16 s** | **4.69× faster** | 844 MiB | 478 MiB | 1.77× less |

Across all 19 benchmarked repositories, `--fast` ranges from **`1.71×`** (`Compiler`: `0.16 s → 0.09 s`) to **`6.62×`** faster (`mikro-orm`), while peak memory drops **`1.70×–2.75×`** in `--fast` mode (`1.81×–2.64×` less in default mode).

### B. Type-Aware Lint + Type Check (`bench/lint-typecheck/RESULTS.md`)

> **CRITICAL Post-0.25 Caveat:** Measured on **November 10, 2026** with **`tsrs 0.24.0-ts7.1.0-beta`**, `oxlint 1.93.0`, `oxlint-tsgolint 7.0.2006`, `typescript 7.0.2` / `6.0.3`, `eslint 10.14.0`, and `typescript-eslint 8.72.2` on AWS **`m8g.4xlarge`** (16 Graviton4 vCPUs, 64 GiB, Ubuntu 24.04, Node 24, 8 cores). In `tsrs 0.23.0–0.25.0`, `oxlint --type-aware --type-check` checked **whole tsconfig programs**. **Releases after `0.25` (including `v7.1.0`, PR #998) reverted to checking only the files Oxlint lints**, matching `tsgolint`. **Keep a separate `tsrs --noEmit` step in CI** for whole-program type checking.

<figure class="mfig"><img src="/images/oxc-tsrs/official-tsrs-lint-typecheck.svg" alt="Official 8-core lint and type-check benchmark chart comparing Oxlint with tsrs against Oxlint with tsgolint and ESLint with tsc" width="1200" height="559" loading="lazy" /><figcaption>FIG 05 // Official 8-core lint + type-check comparison from <code>bench/lint-typecheck/RESULTS.md</code> (<code>tsrs 0.24.0-ts7.1.0-beta</code>, AWS <code>m8g.4xlarge</code>). Source: <a href="https://github.com/oxc-project/tsrs/blob/main/bench/lint-typecheck/RESULTS.md" target="_blank" rel="noopener noreferrer">oxc-project/tsrs bench/lint-typecheck/RESULTS.md</a>.</figcaption></figure>

| Project (Outline's 7 rules, 8 cores) | Metric | Oxlint + `tsrs` (one run) | Oxlint + `tsrs` (separate check) | Oxlint + `tsgolint` + `tsgo` | ESLint + `tsc` |
| :--- | :--- | ---: | ---: | ---: | ---: |
| **VS Code** | Wall time | **4.8 s** | 5.8 s (1.21×) | 21.3 s (4.44×) | 293 s (61×) |
| **VS Code** | CPU time | **24.4 s** | 35.7 s (1.47×) | 139 s (5.70×) | 656 s (27×) |
| **VS Code** | Peak mem | **3.6 GiB** | 4.9 GiB (1.36×) | 16.3 GiB (4.57×) | 28.7 GiB (8.04×) |
| **Outline** | Wall time | **2.3 s** | 2.3 s (same) | 9.4 s (4.09×) | 53.6 s (23×) |
| **Outline** | Peak mem | **1.2 GiB** | 1.7 GiB (1.48×) | 4.9 GiB (4.19×) | 8.3 GiB (7.03×) |
| **Vue core** | Wall time | **0.36 s** | 0.37 s (1.03×) | 1.4 s (3.97×) | 12.1 s (34×) |
| **Vue core** | Peak mem | **406 MiB** | 486 MiB (1.20×) | 1.1 GiB (2.76×) | 2.7 GiB (6.89×) |

---

## 6. Quick Start & Honest Limitations

Install `tsrs` from npm (published as `7.1.0`) or try it directly in the browser at [`tsrs-playground.void.app`](https://tsrs-playground.void.app):

```bash
# Type check a project with reference Go parity
npx tsrs --noEmit -p tsconfig.json

# Opt into adaptive workers, lazy .d.ts parsing, and work stealing
npx tsrs --fast --noEmit -p tsconfig.json

# Cap memory usage in constrained CI runners (retires largest checker)
npx tsrs --noEmit --maxMemory 4G -p tsconfig.json
```

Before adopting `tsrs` in production CI or editor workflows, weigh its **documented limitations**:

- **`--watch` / `-b --watch`:** Supported on Linux and macOS only; **Windows exits with `"not supported"`**.
- **`--init`:** Not supported (exits with `"not supported"`).
- **`--locale`:** Ignored — diagnostics are emitted in English only.
- **`--generateTrace`:** Not ported (warns and continues).
- **ATA & LS Profiling:** Automatic Type Acquisition and language-server profiling are not ported.
- **No Bundled VS Code Extension:** `tsrs` ships the LSP server and `tsrs/vscode` loader, without a bundled VS Code extension or response middleware API.
- **`@tsrs/wasm` Single-Threaded:** Even when `--fast` is passed, the `wasm32-wasip1` build runs strictly single-threaded.
- **Unported Upstream Checks:** Module-resolution trace baselines, the transpile runner, per-variant union-ordering and parent-pointer checks, and certain Go unit tests are still unported.
- **Closed PRs:** Pull requests remain closed due to review bandwidth; file minimal-reproduction bug reports in GitHub Issues instead.

---

## 7. Glossary

| Term | Plain-Language Definition |
| :--- | :--- |
| **TSGO (`tsgo`)** | Microsoft's native Go rewrite of the TypeScript compiler introduced for TypeScript 7. |
| **TSRS (`tsrs`)** | `oxc-project/tsrs` — a function-by-function Rust port of `tsgo`, designed as a drop-in compiler, LSP, API, and lint backend. |
| **Oxc** | The Oxidation Compiler project (`oxc-project`), an umbrella of high-performance JavaScript/TypeScript tooling written in Rust (including Oxlint). |
| **Fork vs. Port** | A *fork* diverges in language design or features; a *port* re-implements the exact same specification in another systems language (`Go → Rust`). |
| **Behavioral Spec** | The authoritative source of truth for behavior — in `tsrs`, `tsgo`'s Go source defines exact diagnostics, ordering, text, and exit codes. |
| **Conformance Suite** | Automated baseline tests comparing diagnostics, `.types`, `.symbols`, `.js`, and source maps between `tsgo` and `tsrs`. |
| **Fourslash** | TypeScript's language-service test harness covering completions, hovers, quick fixes, and navigation over simulated editor sessions. |
| **LSP** | Language Server Protocol — the JSON-RPC protocol editors use to query compilers for diagnostics and completions (`--lsp -stdio`). |
| **MSRV** | Minimum Supported Rust Version required to compile a crate (`1.100` for `tsrs`). |
| **`tsc` / `tsbuild`** | TypeScript's standalone compiler (`tsc`) and incremental project-references build mode (`tsc --build` / `tsbuild`). |
| **`tsgolint`** | The Go-based type-aware lint rule engine used with Oxlint; `tsrs-lint` implements all 62 of its pinned rules in Rust. |
| **WASM** | WebAssembly — here specifically `wasm32-wasip1`, enabling `@tsrs/wasm` to run single-threaded inside browsers and Node. |
| **`checker`** | The type-checking component inside a compiler that resolves types, validates constraints, and emits diagnostics. |
| **AST** | Abstract Syntax Tree — the structured tree representation of parsed source code that `tsrs` checks and frees early in leaf files. |

<p class="mfig-source-note"><span class="mfig-source-label">REFERENCES</span> <a href="https://github.com/oxc-project/tsrs" target="_blank" rel="noopener noreferrer">oxc-project/tsrs</a> · <a href="https://github.com/oxc-project/tsrs/releases/tag/v7.1.0" target="_blank" rel="noopener noreferrer">v7.1.0 Release</a> · <a href="https://oxc.rs/blog/2026-12-18-tsrs-7-1" target="_blank" rel="noopener noreferrer">tsrs 7.1: TypeScript in Rust</a> · <a href="https://oxc.rs/blog/2026-11-17-faster-type-aware-linting-with-tsrs" target="_blank" rel="noopener noreferrer">Faster type-aware linting with tsrs</a> · <a href="https://blog.cloudflare.com/typescript-rust-port/" target="_blank" rel="noopener noreferrer">Introducing tsrs: A port of TypeScript to Rust</a> · <a href="https://github.com/oxc-project/tsrs/blob/main/docs/COMPATIBILITY.md" target="_blank" rel="noopener noreferrer">docs/COMPATIBILITY.md</a> · <a href="https://github.com/oxc-project/tsrs/blob/main/docs/DEFAULTS.md" target="_blank" rel="noopener noreferrer">docs/DEFAULTS.md</a> · <a href="https://github.com/oxc-project/tsrs/blob/main/bench/RESULTS.md" target="_blank" rel="noopener noreferrer">bench/RESULTS.md</a> · <a href="https://github.com/oxc-project/tsrs/blob/main/bench/lint-typecheck/RESULTS.md" target="_blank" rel="noopener noreferrer">bench/lint-typecheck/RESULTS.md</a> · <a href="https://github.com/oxc-project/tsrs/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">Apache-2.0 License</a> · <a href="https://github.com/microsoft/TypeScript" target="_blank" rel="noopener noreferrer">microsoft/TypeScript</a> · <a href="https://github.com/oxc-project/oxc" target="_blank" rel="noopener noreferrer">oxc-project/oxc</a> · <a href="https://tsrs-playground.void.app" target="_blank" rel="noopener noreferrer">tsrs Playground</a>.</p>
