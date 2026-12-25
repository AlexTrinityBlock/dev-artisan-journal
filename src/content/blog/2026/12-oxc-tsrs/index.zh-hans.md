---
title: "oxc-project/tsrs v7.1.0：逐函数移植自 TypeScript 7 的 Rust 类型检查器"
description: "深度解析 oxc-project/tsrs v7.1.0：将 TypeScript 7（tsgo）逐函数移植至 Rust 的架构设计、兼容矩阵、实测基准与限制。"
pubDate: 2026-12-22T15:58:00+01:00
category: "Developer Tools"
featured: false
author: "Alex Trinity"
readTime: "9 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "tsrs 官方发布视觉图，展示在 Oxc 工具链下以 Rust 移植 TypeScript 7 类型检查器的设计"
tags: ["开发工具", "TypeScript", "Rust", "Oxc", "编译器", "Linting", "WebAssembly", "开源项目"]
keywords: ["tsrs", "oxc-project tsrs", "tsrs v7.1.0", "TypeScript Rust 移植", "TypeScript 7", "tsgo", "Oxc 工具链", "Oxlint 类型感知检查", "tsrs-lint", "tsgolint", "Cloudflare VoidZero", "Max Schwenk", "Rust 类型检查器", "mimalloc", "PGO BOLT", "Fourslash LSP", "tsrs --fast", "tsrs wasm", "Apache-2.0", "TypeScript 兼容性测试"]
---

# oxc-project/tsrs v7.1.0：逐函数移植自 TypeScript 7 的 Rust 类型检查器

当微软在 TypeScript 7 中以 Go 语言重写编译器（**tsgo**）时，它已经证明原生代码能大幅缩短类型检查延迟。**`oxc-project/tsrs`** 则更进一步：它是 TypeScript 7 Go 实现的**逐函数 Rust 移植版本（function-by-function Rust port）**，于 2026 年 12 月 18 日发布首个稳定版 **`v7.1.0`**，锁定 **`microsoft/TypeScript` `7.1.2`**（commit `715a8bf8d11b`）。项目采用 **`Apache-2.0`** 许可、使用 **Rust Edition 2024**（**MSRV** `1.100`），可作为编译器、**LSP** 服务器（`--lsp -stdio`）、Node **API** 服务器（`--api`）以及 Oxlint 类型感知检查后端（`tsrs-lint`）的直接替代方案。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCE</span> <a href="https://github.com/oxc-project/tsrs" target="_blank" rel="noopener noreferrer">oxc-project/tsrs (GitHub)</a> · <a href="https://github.com/oxc-project/tsrs/releases/tag/v7.1.0" target="_blank" rel="noopener noreferrer">v7.1.0 Release</a> · <a href="https://oxc.rs/blog/2026-12-18-tsrs-7-1" target="_blank" rel="noopener noreferrer">tsrs 7.1: TypeScript in Rust (Oxc Blog)</a> · <a href="https://blog.cloudflare.com/typescript-rust-port/" target="_blank" rel="noopener noreferrer">Introducing tsrs: A port of TypeScript to Rust (Cloudflare Blog)</a> · <a href="https://tsrs-playground.void.app" target="_blank" rel="noopener noreferrer">tsrs Playground</a> — 以上原文链接均于 2026 年 12 月 22 日验证 HTTP 200（3,800 stars、98 forks、122 open issues）。</p>

---

## 1. 起源、治理与为何“不是 Fork”

`tsrs` 最初由 **Max Schwenk**（`@maschwenk`，Owner.com）发起，并于 **2026 年 10 月 1 日** 创建 GitHub 仓库。目前项目在 **Oxc**（`oxc-project`）旗下孵化，由 **Cloudflare** 与 **VoidZero** 共同协作，并与 TypeScript 官方团队保持协调。

Cloudflare 在 2026 年 10 月 20 日的公告与项目文档中都明确强调：**`tsrs` 并非语言分支（fork）**。微软 TypeScript 团队仍完全掌握语言设计与演进方向。`docs/COMPATIBILITY.md` 更立下了严格的行为准则：

> *“Go 代码就是规范：在参考默认值下，任何诊断信息、顺序、文本内容或退出代码的差异都是 tsrs 的 bug，即使 tsrs 的输出看起来更好。”*

其版本号也严格呼应这一契约：主版本与次版本直接对应所移植的 TypeScript 版本，修订号（patch）则保留给 `tsrs` 自身的修复或上游 TS 的小版本更新。例如 TypeScript `7.1.2` 对应 `tsrs 7.1.0`；之后的 `tsrs` 修复版为 `7.1.1`；若上游发布 `7.1.3` 则升为 `7.1.2`。

| 项目快照字段 | 验证数值（2026/12/22） |
| :--- | :--- |
| **仓库与许可** | `oxc-project/tsrs` · `Apache-2.0` |
| **创建时间 / 最新稳定版** | `2026-10-01` / `v7.1.0`（`2026-12-18`） |
| **GitHub 指标** | `3,800` stars · `98` forks · `122` open issues |
| **上游锁定 (`Cargo.toml`)** | `microsoft/TypeScript` `7.1.2`（`715a8bf8d11b`） |
| **工具链与工作区** | Rust Edition `2024` · MSRV `1.100` · Resolver `3` · **38 个 crates**（截至 `0.24.0` 已发布 34 个至 crates.io） |
| **主要语言组成** | Rust（`26.7 MB`）、TypeScript（`4.1 MB`）、JavaScript（`1.2 MB`）、Go（`127 KB`） |
| **贡献政策** | 开放报告 bug（需附最小复现）；因审查精力有限，**目前关闭 PR** |

<figure class="mfig"><img src="/images/oxc-tsrs/official-tsrs-cloudflare-1.avif" alt="Cloudflare 官方公告视觉图，介绍 tsrs 为 TypeScript 7 的 Rust 移植版本而非分支" width="1200" height="677" loading="eager" /><figcaption>FIG 01 // Cloudflare 官方公告视觉图，说明 <code>tsrs</code> 是与官方团队协调的 TypeScript 7 Rust 移植版本而非语言分支。来源：<a href="https://blog.cloudflare.com/typescript-rust-port/" target="_blank" rel="noopener noreferrer">Cloudflare Blog（2026/10/20）</a>。</figcaption></figure>

---

## 2. 架构设计：38 个 Workspace Crates 与系统级优化

`tsrs` 并未从零重写类型系统，而是在 `crates/` 下以 **38 个 Cargo workspace crates** 对应 `tsgo` 的模块边界。这种架构让同步上游更新更具机械性，也方便下游工具只嵌入需要的层级。

<figure class="mfig"><img src="/images/oxc-tsrs/fig01-tsgo-to-tsrs-pipeline.zh-hans.svg" alt="单色管线图，展示 microsoft/TypeScript 7.1.2（tsgo）如何通过 38 个 tsrs Rust crate 对应至 CLI、LSP、Node API、tsrs-lint 与 WASM 目标" width="600" height="1184" loading="lazy" /><figcaption>FIG 02 // 从 <code>tsgo</code> 行为规范到 <code>tsrs</code> 交付目标：38 个 Rust workspace crates 分层涵盖前端、检查、输出、语言服务与工具链。</figcaption></figure>

| 分层 | 代表性 Workspace Crates | 职责 |
| :--- | :--- | :--- |
| **前端与核心** | `tsrs_core`, `tsrs_diagnostics`, `tsrs_spanmap`, `tsrs_ast`, `tsrs_scanner`, `tsrs_parser`, `tsrs_binder`, `tsrs_vfs`, `tsrs_module`, `tsrs_tsoptions`, `tsrs_modulespecifiers` | 词法分析、语法解析、绑定、虚拟文件系统、模块解析与 `tsconfig` 处理 |
| **类型检查** | `tsrs_checker`, `tsrs_pseudochecker` | 完整类型推断、约束验证与并行 worker 协调 |
| **输出与转换** | `tsrs_compiler`, `tsrs_printer`, `tsrs_transformers`, `tsrs_sourcemap`, `tsrs_declarations`, `tsrs_incremental`, `tsrs_execute` | JS/DTS 输出、source map、增量构建状态与 `--build` 执行 |
| **语言服务与 API** | `tsrs_astnav`, `tsrs_lsproto`, `tsrs_ls`, `tsrs_project`, `tsrs_projectutil`, `tsrs_lsp`, `tsrs_api`, `tsrs_api_transport`, `tsrs_api_codec`, `tsrs_ipc`, `tsrs_contentmapper`, `tsrs_fswatch` | 编辑器 LSP（`--lsp -stdio`）、Node API（`--api`）、文件监听与 `.vue`/`.svelte`/`.astro` 内容映射器 |
| **Lint、CLI 与 WASM** | `tsrs_lint`, `tsrs_cli`, `tsrs_wasm`, `tsrs_bench`, `tsrs_testrunner`, `tsrs_contentmappertest` | 无头 `tsrs-lint`（62 条 `tsgolint` 规则）、CLI、`@tsrs/wasm` 与兼容测试执行器 |

### 关键工程选择

- **内存分配器（`mimalloc-safe` v3）：** 默认采用 `no_thp` 策略以维持可预测的内存占用。在 Linux 上，运行 lint 时会通过 `MIMALLOC_ALLOW_THP=1` 视情况启用透明大页（可设 `TSRS_LINT_HUGE_PAGES=0` 关闭）。
- **并行解析（`rayon`）：** 默认线程池大小为 `min(可用核心数, 32)`，可通过 `RAYON_NUM_THREADS` 覆盖。
- **PGO 与 BOLT 发布优化：** CI 发布管线应用 **PGO**（Profile-Guided Optimization）与 LLVM 链接后 **BOLT** 布局优化（自 PR #976 起亦纳入 `--fast` 检查训练）。
- **精确 Unicode 与哈希：** 锁定 `unicode-id-start = "=1.1.2"`（对齐 TypeScript 使用的 Unicode 15.1.0）与 `icu_normalizer = "=2.3.0"`，搭配 `simdutf8`、`xxhash-rust`（`xxh3`）、`rustc-hash`、`hashbrown` 与 `smallvec`。
- **叶节点文件释放与 `--maxMemory`：** PR #1384、#1385、#1411 与 #1424 会在其他文件无法触及时，以每批 `4 MiB` 释放已完成检查的叶节点 **AST**，在 VS Code 检查中最高可降低 `13–15%` 峰值内存。可选的 `--maxMemory <size>` / `TSRS_MAX_MEMORY` 则可在 `--noEmit` 超过阈值时退休并替换最大的 `checker`。
- **预编译目标平台：** macOS `arm64`/`x64`、Linux `x64`/`arm64`（`glibc` 与 `musl`）、Windows `x64`/`arm64`（自 `0.25.0` 起支持 `aarch64-pc-windows-msvc`），以及 `@tsrs/wasm`（`wasm32-wasip1`，内置标准库与 `80 MiB` shadow stack）。

---

## 3. 默认模式与 `--fast` 模式

`tsrs` 之所以能同时兼顾严格一致与极致速度，关键在于将**参考默认模式**与**高性能预设集**清楚切分：

| 行为项目 | 默认模式（对齐 `tsgo`） | `--fast` / `TSRS_FAST=1` |
| :--- | :--- | :--- |
| **Worker Checkers 数量** | 4 个 checker（受文件数上限约束） | 动态调整：最高 16 核，超过后为 `max(16, cores/2)` 上限 32 |
| **文件分配策略** | 对齐 Go 版的文件分配与 checker 历史 | 局部性分配搭配工作窃取（work stealing） |
| **额外优化** | 仅保留参考基准行为 | 额外缓存、延迟成员绑定、延迟解析 `.d.ts`（搭配 `skipLibCheck`/`noCheck`） |
| **默认启用场景** | 编译与检查（`tsrs --noEmit`、`--build`） | **Lint 默认启用**（`TSRS_FAST=0` 可关闭） |
| **完全一致保证** | 参考默认下与 Go 版严格一致 | 存在文档记载的历史与深度限制副作用，不保证每个项目完全相同 |

---

## 4. TypeScript `7.1.2` 兼容性矩阵

由于所有差异都会以 `tsgo` 为基准判定，`docs/COMPATIBILITY.md` 直接公开各项测试通过率。在 **`7.1.2`** 锁定点上，核心编译器兼容测试达成零非预期差异：

<figure class="mfig"><img src="/images/oxc-tsrs/fig02-tsrs-conformance-matrix.zh-hans.svg" alt="单色兼容性矩阵图，呈现 tsrs 7.1.2 在编译器变体、Fourslash LSP、Node API SDK、tsbuild、tsc 场景、tsgolint 规则与内容映射器的通过率" width="600" height="902" loading="lazy" /><figcaption>FIG 03 // <code>tsrs</code> 对齐 TypeScript <code>7.1.2</code> 的兼容性快照（不含文档记载的跳过项目与已知差异）。来源：<a href="https://github.com/oxc-project/tsrs/blob/main/docs/COMPATIBILITY.md" target="_blank" rel="noopener noreferrer">docs/COMPATIBILITY.md</a>。</figcaption></figure>

| 测试套件 | `7.1.2` 锁定结果 | 备注 |
| :--- | :--- | :--- |
| **编译器兼容测试（Go 历史）** | **15,854 variants / 0 diffs** | `14,133` error、`13,380` `.types`/`.symbols`、`14,057` `.js`、`153` `.js.map`、`160` `.sourcemap.txt`；0 崩溃、0 超时 |
| **编译器兼容测试（`--fast`）** | **15,854 variants / 0 diffs** | `14,122` error、`13,369` `.types`/`.symbols`、`14,046` `.js` 基准 |
| **Fourslash LSP（`--lsp -stdio`）** | **4,243 / 4,651** | 经由 Go 子进程运行器验证（`0` 失败、`408` 跳过） |
| **Node API SDK（`--api`）** | **1,254 / 1,254** | `7.1.2` 锁定点下完整通过 SDK 测试 |
| **项目引用（`tsbuild`）** | **297 / 300** | `--build` 场景基准测试 |
| **项目引用（`tsc`）** | **342 / 365** | `--build` 场景基准测试 |
| **类型感知 Lint（`tsrs-lint`）** | **62 / 62 规则** | 对齐锁定的 `tsgolint` 规则集，支持 **Oxlint `1.92.0+`** |
| **内容映射器（Content Mappers）** | **53 / 53 variants** | `.vue`、`.svelte`、`.astro`（Oxlint 下需设 `TSRS_LINT_RUN_EXTERNAL_CODE=1`） |

---

## 5. 实测基准与版本注意事项

`tsrs` 的性能在 2026 年底多个 beta 版本间持续演进，解读数据时务必搭配对应的版本标签、硬件环境与参数说明。

*（背景补充：Cloudflare 2026 年 10 月 20 日的公告曾引用早期数据，指在相同 worker 数量下较 TypeScript 7.0“最高快 8 倍且省下 70% 内存”。以下则为仓库内可复现的结构化基准测试。）*

### A. 独立类型检查（`bench/RESULTS.md`）

> **版本注意事项：** 测量日期为 **2026 年 10 月 28 日**，受测版本为 **`tsrs 0.20.1-ts7.1.0-beta`** 对比 `TypeScript 7.1.0-beta`（`microsoft/TypeScript@3e9236361fa9`），**并非**最终的 `v7.1.0` 正式版。硬件为 **Apple M3 Max**（14 核心、36 GB、Darwin arm64），使用 Hyperfine 2.0.0 执行 `-p <project> --noEmit --incremental false --pretty false`，取 10 次交错运行中位数（TypeScript 为 5 次），19 个项目诊断输出完全一致。

<figure class="mfig"><img src="/images/oxc-tsrs/official-tsrs-bench.svg" alt="tsrs 官方基准测试图表，比较 TypeScript 7.1 beta、tsrs 默认模式与 tsrs --fast 在真实项目上的耗时与峰值内存" width="1200" height="688" loading="lazy" /><figcaption>FIG 04 // <code>bench/RESULTS.md</code> 官方耗时与峰值内存对比图（<code>tsrs 0.20.1-ts7.1.0-beta</code>，Apple M3 Max 14 核）。来源：<a href="https://github.com/oxc-project/tsrs/blob/main/bench/RESULTS.md" target="_blank" rel="noopener noreferrer">oxc-project/tsrs bench/RESULTS.md</a>。</figcaption></figure>

| 项目 | TS 7.1 beta | `tsrs` 默认 | `tsrs --fast` | `--fast` 加速比 | TS 7.1 beta 内存 | `tsrs --fast` 内存 | 内存缩减 |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `mikro-orm` | 4.63 s | 1.38 s | **0.70 s** | **6.62× 更快** | 4.20 GiB | 1.81 GiB | 减少 2.33× |
| `t3code-server` | 7.20 s | 1.73 s | **1.19 s** | **6.05× 更快** | 4.36 GiB | 1.95 GiB | 减少 2.24× |
| `next-packages-next` | 1.47 s | 0.53 s | **0.25 s** | **5.98× 更快** | 1.36 GiB | 635 MiB | 减少 2.20× |
| `vscode` | 5.27 s | 2.01 s | **0.91 s** | **5.80× 更快** | 5.46 GiB | 1.99 GiB | 减少 2.75× |
| `supabase-studio` | 4.01 s | 1.47 s | **0.79 s** | **5.05× 更快** | 3.20 GiB | 1.54 GiB | 减少 2.08× |
| `webpack` | 0.74 s | 0.28 s | **0.16 s** | **4.69× 更快** | 844 MiB | 478 MiB | 减少 1.77× |

在全部 19 个测试项目中，`--fast` 加速范围落在 **`1.71×`**（`Compiler`：`0.16 s → 0.09 s`）至 **`6.62×`**（`mikro-orm`）之间；峰值内存于 `--fast` 模式减少 **`1.70×–2.75×`**（默认模式减少 `1.81×–2.64×`）。

### B. 类型感知 Lint + 类型检查（`bench/lint-typecheck/RESULTS.md`）

> **0.25 后的重要行为变更：** 测量日期为 **2026 年 11 月 10 日**，使用 **`tsrs 0.24.0-ts7.1.0-beta`**、`oxlint 1.93.0`、`oxlint-tsgolint 7.0.2006`、`typescript 7.0.2` / `6.0.3`、`eslint 10.14.0` 与 `typescript-eslint 8.72.2`，硬件为 AWS **`m8g.4xlarge`**（16 Graviton4 vCPU、64 GiB、Ubuntu 24.04、Node 24、8 核）。在 `0.23.0–0.25.0` 期间，`oxlint --type-aware --type-check` 会检查**整个 tsconfig 项目**；但 **`0.25` 之后的版本（含 `v7.1.0`，PR #998）已改回仅检查 Oxlint 扫描到的文件**，以对齐 `tsgolint`。因此若需全项目类型检查，**请在 CI 保留独立的 `tsrs --noEmit` 指令**。

<figure class="mfig"><img src="/images/oxc-tsrs/official-tsrs-lint-typecheck.svg" alt="8 核心环境下的 Lint 与类型检查基准测试图表，比较 Oxlint 搭配 tsrs、Oxlint 搭配 tsgolint 与 ESLint 搭配 tsc" width="1200" height="559" loading="lazy" /><figcaption>FIG 05 // <code>bench/lint-typecheck/RESULTS.md</code> 官方 8 核 Lint + 类型检查对比图（<code>tsrs 0.24.0-ts7.1.0-beta</code>，AWS <code>m8g.4xlarge</code>）。来源：<a href="https://github.com/oxc-project/tsrs/blob/main/bench/lint-typecheck/RESULTS.md" target="_blank" rel="noopener noreferrer">oxc-project/tsrs bench/lint-typecheck/RESULTS.md</a>。</figcaption></figure>

| 项目（Outline 7 条规则，8 核） | 指标 | Oxlint + `tsrs`（单次运行） | Oxlint + `tsrs`（分开检查） | Oxlint + `tsgolint` + `tsgo` | ESLint + `tsc` |
| :--- | :--- | ---: | ---: | ---: | ---: |
| **VS Code** | 墙钟时间 | **4.8 s** | 5.8 s (1.21×) | 21.3 s (4.44×) | 293 s (61×) |
| **VS Code** | CPU 时间 | **24.4 s** | 35.7 s (1.47×) | 139 s (5.70×) | 656 s (27×) |
| **VS Code** | 峰值内存 | **3.6 GiB** | 4.9 GiB (1.36×) | 16.3 GiB (4.57×) | 28.7 GiB (8.04×) |
| **Outline** | 墙钟时间 | **2.3 s** | 2.3 s (same) | 9.4 s (4.09×) | 53.6 s (23×) |
| **Outline** | 峰值内存 | **1.2 GiB** | 1.7 GiB (1.48×) | 4.9 GiB (4.19×) | 8.3 GiB (7.03×) |
| **Vue core** | 墙钟时间 | **0.36 s** | 0.37 s (1.03×) | 1.4 s (3.97×) | 12.1 s (34×) |
| **Vue core** | 峰值内存 | **406 MiB** | 486 MiB (1.20×) | 1.1 GiB (2.76×) | 2.7 GiB (6.89×) |

---

## 6. 快速上手与诚实限制

可直接通过 npm 安装 `tsrs`（已发布 `7.1.0`），或前往 [`tsrs-playground.void.app`](https://tsrs-playground.void.app) 在浏览器中体验：

```bash
# 使用参考默认值进行类型检查（对齐 Go 版行为）
npx tsrs --noEmit -p tsconfig.json

# 启用 --fast（动态 worker、延迟解析 .d.ts 与工作窃取）
npx tsrs --fast --noEmit -p tsconfig.json

# 在受限的 CI 运行器中限制内存上限（退休并替换最大 checker）
npx tsrs --noEmit --maxMemory 4G -p tsconfig.json
```

在接入正式 CI 或编辑器流程前，请留意以下**已知限制**：

- **`--watch` / `-b --watch`：** 仅支持 Linux 与 macOS；**Windows 会返回 `"not supported"` 并退出**。
- **`--init`：** 不支持（返回 `"not supported"` 并退出）。
- **`--locale`：** 忽略此参数，仅输出英文诊断信息。
- **`--generateTrace`：** 尚未移植（打印警告后继续运行）。
- **ATA 与 LS 性能分析：** 自动类型获取（ATA）与语言服务器 profiling 尚未移植。
- **无内置 VS Code 扩展：** 仅提供 LSP 服务器与 `tsrs/vscode` 加载器，未随附 VS Code 扩展或响应中间件 API。
- **`@tsrs/wasm` 为单线程：** 即使传入 `--fast`，`wasm32-wasip1` 版本仍维持单线程运行。
- **尚未移植的上游测试：** 模块解析跟踪基准、transpile 运行器、部分变体的联合顺序与父节点指针检查，以及部分 Go 单元测试。
- **暂停接受 PR：** 因审查资源有限，Pull Request 维持关闭，欢迎附最小复现步骤提交 GitHub Issue。

---

## 7. 术语表（Glossary）

| 术语 | 通俗定义 |
| :--- | :--- |
| **TSGO (`tsgo`)** | 微软在 TypeScript 7 推出的原生 Go 语言编译器重写版本。 |
| **TSRS (`tsrs`)** | `oxc-project/tsrs`，逐函数将 `tsgo` 移植至 Rust 的版本，可作为编译器、LSP、API 与 lint 后端。 |
| **Oxc** | Oxidation Compiler 项目（`oxc-project`），以 Rust 打造的高性能 JavaScript/TypeScript 工具链（含 Oxlint）。 |
| **Fork vs. Port** | *Fork*（分支）会自行演化语言设计与功能；*Port*（移植）则是使用另一种语言（`Go → Rust`）精确复现同一份规范。 |
| **Behavioral Spec（行为规范）** | 决定正确行为的最终依据；在 `tsrs` 中，`tsgo` 的 Go 源码定义了诊断、顺序、文本与退出代码。 |
| **Conformance Suite（兼容性测试套件）** | 自动比对 `tsgo` 与 `tsrs` 在诊断信息、`.types`、`.symbols`、`.js` 与 source map 输出的基准测试。 |
| **Fourslash** | TypeScript 的语言服务测试格式，涵盖自动补全、悬停提示、快速修复与导航等模拟编辑场景。 |
| **LSP** | Language Server Protocol（语言服务器协议），编辑器查询编译器诊断与补全的 JSON-RPC 协议（`--lsp -stdio`）。 |
| **MSRV** | Minimum Supported Rust Version，编译项目所需的最低 Rust 版本（`tsrs` 为 `1.100`）。 |
| **`tsc` / `tsbuild`** | TypeScript 的独立编译器命令（`tsc`）与项目引用增量构建模式（`tsc --build` / `tsbuild`）。 |
| **`tsgolint`** | 搭配 Oxlint 的 Go 类型感知 lint 规则引擎；`tsrs-lint` 以 Rust 实现了其全部 62 条锁定规则。 |
| **WASM** | WebAssembly；在此特指 `wasm32-wasip1`，让 `@tsrs/wasm` 能于浏览器与 Node 单线程运行。 |
| **`checker`** | 编译器中负责解析类型、验证约束并产生诊断信息的核心模块。 |
| **AST** | Abstract Syntax Tree（抽象语法树），解析代码后的树状结构；`tsrs` 会提早释放已完成检查的叶节点 AST。 |

<p class="mfig-source-note"><span class="mfig-source-label">REFERENCES</span> <a href="https://github.com/oxc-project/tsrs" target="_blank" rel="noopener noreferrer">oxc-project/tsrs</a> · <a href="https://github.com/oxc-project/tsrs/releases/tag/v7.1.0" target="_blank" rel="noopener noreferrer">v7.1.0 Release</a> · <a href="https://oxc.rs/blog/2026-12-18-tsrs-7-1" target="_blank" rel="noopener noreferrer">tsrs 7.1: TypeScript in Rust</a> · <a href="https://oxc.rs/blog/2026-11-17-faster-type-aware-linting-with-tsrs" target="_blank" rel="noopener noreferrer">Faster type-aware linting with tsrs</a> · <a href="https://blog.cloudflare.com/typescript-rust-port/" target="_blank" rel="noopener noreferrer">Introducing tsrs: A port of TypeScript to Rust</a> · <a href="https://github.com/oxc-project/tsrs/blob/main/docs/COMPATIBILITY.md" target="_blank" rel="noopener noreferrer">docs/COMPATIBILITY.md</a> · <a href="https://github.com/oxc-project/tsrs/blob/main/docs/DEFAULTS.md" target="_blank" rel="noopener noreferrer">docs/DEFAULTS.md</a> · <a href="https://github.com/oxc-project/tsrs/blob/main/bench/RESULTS.md" target="_blank" rel="noopener noreferrer">bench/RESULTS.md</a> · <a href="https://github.com/oxc-project/tsrs/blob/main/bench/lint-typecheck/RESULTS.md" target="_blank" rel="noopener noreferrer">bench/lint-typecheck/RESULTS.md</a> · <a href="https://github.com/oxc-project/tsrs/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">Apache-2.0 License</a> · <a href="https://github.com/microsoft/TypeScript" target="_blank" rel="noopener noreferrer">microsoft/TypeScript</a> · <a href="https://github.com/oxc-project/oxc" target="_blank" rel="noopener noreferrer">oxc-project/oxc</a> · <a href="https://tsrs-playground.void.app" target="_blank" rel="noopener noreferrer">tsrs Playground</a>.</p>
