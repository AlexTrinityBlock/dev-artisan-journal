---
title: "oxc-project/tsrs v7.1.0：逐函式移植自 TypeScript 7 的 Rust 型別檢查器"
description: "深度解析 oxc-project/tsrs v7.1.0：將 TypeScript 7（tsgo）逐函式移植至 Rust 的架構設計、相容矩陣、實測基準與限制。"
pubDate: 2026-12-22T15:58:00+01:00
category: "Developer Tools"
featured: false
author: "Alex Trinity"
readTime: "9 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "tsrs 官方發布視覺圖，展示在 Oxc 工具鏈下以 Rust 移植 TypeScript 7 型別檢查器的設計"
tags: ["開發工具", "TypeScript", "Rust", "Oxc", "編譯器", "Linting", "WebAssembly", "開源專案"]
keywords: ["tsrs", "oxc-project tsrs", "tsrs v7.1.0", "TypeScript Rust 移植", "TypeScript 7", "tsgo", "Oxc 工具鏈", "Oxlint 型別感知檢查", "tsrs-lint", "tsgolint", "Cloudflare VoidZero", "Max Schwenk", "Rust 型別檢查器", "mimalloc", "PGO BOLT", "Fourslash LSP", "tsrs --fast", "tsrs wasm", "Apache-2.0", "TypeScript 相容性測試"]
---

# oxc-project/tsrs v7.1.0：逐函式移植自 TypeScript 7 的 Rust 型別檢查器

當微軟在 TypeScript 7 中以 Go 語言重寫編譯器（**tsgo**）時，它已經證明原生程式碼能大幅縮短型別檢查延遲。**`oxc-project/tsrs`** 則更進一步：它是 TypeScript 7 Go 實作的**逐函式 Rust 移植版本（function-by-function Rust port）**，於 2026 年 12 月 18 日發布首個穩定版 **`v7.1.0`**，鎖定 **`microsoft/TypeScript` `7.1.2`**（commit `715a8bf8d11b`）。專案採 **`Apache-2.0`** 授權、使用 **Rust Edition 2024**（**MSRV** `1.100`），可作為編譯器、**LSP** 伺服器（`--lsp -stdio`）、Node **API** 伺服器（`--api`）以及 Oxlint 型別感知檢查後端（`tsrs-lint`）的直接替代方案。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCE</span> <a href="https://github.com/oxc-project/tsrs" target="_blank" rel="noopener noreferrer">oxc-project/tsrs (GitHub)</a> · <a href="https://github.com/oxc-project/tsrs/releases/tag/v7.1.0" target="_blank" rel="noopener noreferrer">v7.1.0 Release</a> · <a href="https://oxc.rs/blog/2026-12-18-tsrs-7-1" target="_blank" rel="noopener noreferrer">tsrs 7.1: TypeScript in Rust (Oxc Blog)</a> · <a href="https://blog.cloudflare.com/typescript-rust-port/" target="_blank" rel="noopener noreferrer">Introducing tsrs: A port of TypeScript to Rust (Cloudflare Blog)</a> · <a href="https://tsrs-playground.void.app" target="_blank" rel="noopener noreferrer">tsrs Playground</a> — 以上原文連結均於 2026 年 12 月 22 日驗證 HTTP 200（3,800 stars、98 forks、122 open issues）。</p>

---

## 1. 起源、治理與為何「不是 Fork」

`tsrs` 最初由 **Max Schwenk**（`@maschwenk`，Owner.com）發起，並於 **2026 年 10 月 1 日** 建立 GitHub 儲存庫。目前專案在 **Oxc**（`oxc-project`）旗下孵化，由 **Cloudflare** 與 **VoidZero** 共同協作，並與 TypeScript 官方團隊保持協調。

Cloudflare 在 2026 年 10 月 20 日的公告與專案文件中都明確強調：**`tsrs` 並非語言分支（fork）**。微軟 TypeScript 團隊仍完全掌握語言設計與演進方向。`docs/COMPATIBILITY.md` 更立下了嚴格的行為準則：

> *「Go 程式碼就是規格：在參考預設值下，任何診斷訊息、順序、文字內容或結束代碼的差異都是 tsrs 的 bug，即使 tsrs 的輸出看起來更好。」*

其版本號也嚴格呼應這項契約：主版本與次版本直接對應所移植的 TypeScript 版本，修訂號（patch）則保留給 `tsrs` 自身的修復或上游 TS 的小版本更新。例如 TypeScript `7.1.2` 對應 `tsrs 7.1.0`；之後的 `tsrs` 修復版為 `7.1.1`；若上游釋出 `7.1.3` 則升為 `7.1.2`。

| 專案快照欄位 | 驗證數值（2026/12/22） |
| :--- | :--- |
| **儲存庫與授權** | `oxc-project/tsrs` · `Apache-2.0` |
| **建立時間 / 最新穩定版** | `2026-10-01` / `v7.1.0`（`2026-12-18`） |
| **GitHub 指標** | `3,800` stars · `98` forks · `122` open issues |
| **上游鎖定 (`Cargo.toml`)** | `microsoft/TypeScript` `7.1.2`（`715a8bf8d11b`） |
| **工具鏈與工作區** | Rust Edition `2024` · MSRV `1.100` · Resolver `3` · **38 個 crates**（截至 `0.24.0` 已發布 34 個至 crates.io） |
| **主要語言組成** | Rust（`26.7 MB`）、TypeScript（`4.1 MB`）、JavaScript（`1.2 MB`）、Go（`127 KB`） |
| **貢獻政策** | 開放回報 bug（需附最小重現）；因審查能量有限，**目前關閉 PR** |

<figure class="mfig"><img src="/images/oxc-tsrs/official-tsrs-cloudflare-1.avif" alt="Cloudflare 官方公告視覺圖，介紹 tsrs 為 TypeScript 7 的 Rust 移植版本而非分支" width="1200" height="677" loading="eager" /><figcaption>FIG 01 // Cloudflare 官方公告視覺圖，說明 <code>tsrs</code> 是與官方團隊協調的 TypeScript 7 Rust 移植版本而非語言分支。來源：<a href="https://blog.cloudflare.com/typescript-rust-port/" target="_blank" rel="noopener noreferrer">Cloudflare Blog（2026/10/20）</a>。</figcaption></figure>

---

## 2. 架構設計：38 個 Workspace Crates 與系統級最佳化

`tsrs` 並未從零重寫型別系統，而是在 `crates/` 下以 **38 個 Cargo workspace crates** 對應 `tsgo` 的模組邊界。這種架構讓同步上游更新更具機械性，也方便下游工具只嵌入需要的層級。

<figure class="mfig"><img src="/images/oxc-tsrs/fig01-tsgo-to-tsrs-pipeline.zh-hant.svg" alt="單色管線圖，展示 microsoft/TypeScript 7.1.2（tsgo）如何透過 38 個 tsrs Rust crate 對應至 CLI、LSP、Node API、tsrs-lint 與 WASM 目標" width="600" height="1184" loading="lazy" /><figcaption>FIG 02 // 從 <code>tsgo</code> 行為規格到 <code>tsrs</code> 交付目標：38 個 Rust workspace crates 分層涵蓋前端、檢查、輸出、語言服務與工具鏈。</figcaption></figure>

| 分層 | 代表性 Workspace Crates | 職責 |
| :--- | :--- | :--- |
| **前端與核心** | `tsrs_core`, `tsrs_diagnostics`, `tsrs_spanmap`, `tsrs_ast`, `tsrs_scanner`, `tsrs_parser`, `tsrs_binder`, `tsrs_vfs`, `tsrs_module`, `tsrs_tsoptions`, `tsrs_modulespecifiers` | 詞法分析、語法解析、繫結、虛擬檔案系統、模組解析與 `tsconfig` 處理 |
| **型別檢查** | `tsrs_checker`, `tsrs_pseudochecker` | 完整型別推論、約束驗證與平行 worker 協調 |
| **輸出與轉換** | `tsrs_compiler`, `tsrs_printer`, `tsrs_transformers`, `tsrs_sourcemap`, `tsrs_declarations`, `tsrs_incremental`, `tsrs_execute` | JS/DTS 輸出、source map、增量建置狀態與 `--build` 執行 |
| **語言服務與 API** | `tsrs_astnav`, `tsrs_lsproto`, `tsrs_ls`, `tsrs_project`, `tsrs_projectutil`, `tsrs_lsp`, `tsrs_api`, `tsrs_api_transport`, `tsrs_api_codec`, `tsrs_ipc`, `tsrs_contentmapper`, `tsrs_fswatch` | 編輯器 LSP（`--lsp -stdio`）、Node API（`--api`）、檔案監聽與 `.vue`/`.svelte`/`.astro` 內容映射器 |
| **Lint、CLI 與 WASM** | `tsrs_lint`, `tsrs_cli`, `tsrs_wasm`, `tsrs_bench`, `tsrs_testrunner`, `tsrs_contentmappertest` | 無頭 `tsrs-lint`（62 條 `tsgolint` 規則）、CLI、`@tsrs/wasm` 與相容測試執行器 |

### 關鍵工程選擇

- **記憶體配置器（`mimalloc-safe` v3）：** 預設採 `no_thp` 政策以維持可預測的記憶體佔用。在 Linux 上，執行 lint 時會透過 `MIMALLOC_ALLOW_THP=1` 視情況啟用透明大頁（可設 `TSRS_LINT_HUGE_PAGES=0` 關閉）。
- **平行解析（`rayon`）：** 預設執行緒池大小為 `min(可用核心數, 32)`，可透過 `RAYON_NUM_THREADS` 覆寫。
- **PGO 與 BOLT 發布最佳化：** CI 發布管線套用 **PGO**（Profile-Guided Optimization）與 LLVM 連結後 **BOLT** 佈局最佳化（自 PR #976 起亦納入 `--fast` 檢查訓練）。
- **精確 Unicode 與雜湊：** 鎖定 `unicode-id-start = "=1.1.2"`（對齊 TypeScript 使用的 Unicode 15.1.0）與 `icu_normalizer = "=2.3.0"`，搭配 `simdutf8`、`xxhash-rust`（`xxh3`）、`rustc-hash`、`hashbrown` 與 `smallvec`。
- **葉節點檔案釋放與 `--maxMemory`：** PR #1384、#1385、#1411 與 #1424 會在其他檔案無法觸及時，以每批 `4 MiB` 釋放已完成檢查的葉節點 **AST**，在 VS Code 檢查中最高可降低 `13–15%` 峰值記憶體。選用的 `--maxMemory <size>` / `TSRS_MAX_MEMORY` 則可在 `--noEmit` 超過門檻時退休並替換最大的 `checker`。
- **預編譯目標平台：** macOS `arm64`/`x64`、Linux `x64`/`arm64`（`glibc` 與 `musl`）、Windows `x64`/`arm64`（自 `0.25.0` 起支援 `aarch64-pc-windows-msvc`），以及 `@tsrs/wasm`（`wasm32-wasip1`，內建標準函式庫與 `80 MiB` shadow stack）。

---

## 3. 預設模式與 `--fast` 模式

`tsrs` 之所以能同時兼顧嚴格一致與極致速度，關鍵在於將**參考預設模式**與**高效能預設集**清楚切分：

| 行為項目 | 預設模式（對齊 `tsgo`） | `--fast` / `TSRS_FAST=1` |
| :--- | :--- | :--- |
| **Worker Checkers 數量** | 4 個 checker（受檔案數上限約束） | 動態調整：最高 16 核，超過後為 `max(16, cores/2)` 上限 32 |
| **檔案分配策略** | 對齊 Go 版的檔案分配與 checker 歷史 | 區域性分配搭配工作竊取（work stealing） |
| **額外最佳化** | 僅保留參考基準行為 | 額外快取、延遲成員繫結、延遲解析 `.d.ts`（搭配 `skipLibCheck`/`noCheck`） |
| **預設啟用場景** | 編譯與檢查（`tsrs --noEmit`、`--build`） | **Lint 預設啟用**（`TSRS_FAST=0` 可關閉） |
| **完全一致保證** | 參考預設下與 Go 版嚴格一致 | 存在文件記載的歷史與深度限制副作用，不保證每個專案完全相同 |

---

## 4. TypeScript `7.1.2` 相容性矩陣

由於所有差異都會以 `tsgo` 為基準判定，`docs/COMPATIBILITY.md` 直接公開各項測試通過率。在 **`7.1.2`** 鎖定點上，核心編譯器相容測試達成零非預期差異：

<figure class="mfig"><img src="/images/oxc-tsrs/fig02-tsrs-conformance-matrix.zh-hant.svg" alt="單色相容性矩陣圖，呈現 tsrs 7.1.2 在編譯器變體、Fourslash LSP、Node API SDK、tsbuild、tsc 情境、tsgolint 規則與內容映射器的通過率" width="600" height="902" loading="lazy" /><figcaption>FIG 03 // <code>tsrs</code> 對齊 TypeScript <code>7.1.2</code> 的相容性快照（不含文件記載的略過項目與已知差異）。來源：<a href="https://github.com/oxc-project/tsrs/blob/main/docs/COMPATIBILITY.md" target="_blank" rel="noopener noreferrer">docs/COMPATIBILITY.md</a>。</figcaption></figure>

| 測試套件 | `7.1.2` 鎖定結果 | 備註 |
| :--- | :--- | :--- |
| **編譯器相容測試（Go 歷史）** | **15,854 variants / 0 diffs** | `14,133` error、`13,380` `.types`/`.symbols`、`14,057` `.js`、`153` `.js.map`、`160` `.sourcemap.txt`；0 崩潰、0 逾時 |
| **編譯器相容測試（`--fast`）** | **15,854 variants / 0 diffs** | `14,122` error、`13,369` `.types`/`.symbols`、`14,046` `.js` 基準 |
| **Fourslash LSP（`--lsp -stdio`）** | **4,243 / 4,651** | 經由 Go 子行程執行器驗證（`0` 失敗、`408` 略過） |
| **Node API SDK（`--api`）** | **1,254 / 1,254** | `7.1.2` 鎖定點下完整通過 SDK 測試 |
| **專案參考（`tsbuild`）** | **297 / 300** | `--build` 情境基準測試 |
| **專案參考（`tsc`）** | **342 / 365** | `--build` 情境基準測試 |
| **型別感知 Lint（`tsrs-lint`）** | **62 / 62 規則** | 對齊鎖定的 `tsgolint` 規則集，支援 **Oxlint `1.92.0+`** |
| **內容映射器（Content Mappers）** | **53 / 53 variants** | `.vue`、`.svelte`、`.astro`（Oxlint 下需設 `TSRS_LINT_RUN_EXTERNAL_CODE=1`） |

---

## 5. 實測基準與版本注意事項

`tsrs` 的效能在 2026 年底多個 beta 版本間持續演進，解讀數據時務必搭配對應的版本標籤、硬體環境與旗標說明。

*（背景補充：Cloudflare 2026 年 10 月 20 日的公告曾引用早期數據，指在相同 worker 數量下較 TypeScript 7.0「最高快 8 倍且省下 70% 記憶體」。以下則為儲存庫內可重現的結構化基準測試。）*

### A. 獨立型別檢查（`bench/RESULTS.md`）

> **版本注意事項：** 測量日期為 **2026 年 10 月 28 日**，受測版本為 **`tsrs 0.20.1-ts7.1.0-beta`** 對比 `TypeScript 7.1.0-beta`（`microsoft/TypeScript@3e9236361fa9`），**並非**最終的 `v7.1.0` 正式版。硬體為 **Apple M3 Max**（14 核心、36 GB、Darwin arm64），使用 Hyperfine 2.0.0 執行 `-p <project> --noEmit --incremental false --pretty false`，取 10 次交錯執行中位數（TypeScript 為 5 次），19 個專案診斷輸出完全一致。

<figure class="mfig"><img src="/images/oxc-tsrs/official-tsrs-bench.svg" alt="tsrs 官方基準測試圖表，比較 TypeScript 7.1 beta、tsrs 預設模式與 tsrs --fast 在真實專案上的耗時與峰值記憶體" width="1200" height="688" loading="lazy" /><figcaption>FIG 04 // <code>bench/RESULTS.md</code> 官方耗時與峰值記憶體對比圖（<code>tsrs 0.20.1-ts7.1.0-beta</code>，Apple M3 Max 14 核）。來源：<a href="https://github.com/oxc-project/tsrs/blob/main/bench/RESULTS.md" target="_blank" rel="noopener noreferrer">oxc-project/tsrs bench/RESULTS.md</a>。</figcaption></figure>

| 專案 | TS 7.1 beta | `tsrs` 預設 | `tsrs --fast` | `--fast` 加速比 | TS 7.1 beta 記憶體 | `tsrs --fast` 記憶體 | 記憶體縮減 |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `mikro-orm` | 4.63 s | 1.38 s | **0.70 s** | **6.62× 更快** | 4.20 GiB | 1.81 GiB | 減少 2.33× |
| `t3code-server` | 7.20 s | 1.73 s | **1.19 s** | **6.05× 更快** | 4.36 GiB | 1.95 GiB | 減少 2.24× |
| `next-packages-next` | 1.47 s | 0.53 s | **0.25 s** | **5.98× 更快** | 1.36 GiB | 635 MiB | 減少 2.20× |
| `vscode` | 5.27 s | 2.01 s | **0.91 s** | **5.80× 更快** | 5.46 GiB | 1.99 GiB | 減少 2.75× |
| `supabase-studio` | 4.01 s | 1.47 s | **0.79 s** | **5.05× 更快** | 3.20 GiB | 1.54 GiB | 減少 2.08× |
| `webpack` | 0.74 s | 0.28 s | **0.16 s** | **4.69× 更快** | 844 MiB | 478 MiB | 減少 1.77× |

在全部 19 個測試專案中，`--fast` 加速範圍落在 **`1.71×`**（`Compiler`：`0.16 s → 0.09 s`）至 **`6.62×`**（`mikro-orm`）之間；峰值記憶體於 `--fast` 模式減少 **`1.70×–2.75×`**（預設模式減少 `1.81×–2.64×`）。

### B. 型別感知 Lint + 型別檢查（`bench/lint-typecheck/RESULTS.md`）

> **0.25 後的重要行為變更：** 測量日期為 **2026 年 11 月 10 日**，使用 **`tsrs 0.24.0-ts7.1.0-beta`**、`oxlint 1.93.0`、`oxlint-tsgolint 7.0.2006`、`typescript 7.0.2` / `6.0.3`、`eslint 10.14.0` 與 `typescript-eslint 8.72.2`，硬體為 AWS **`m8g.4xlarge`**（16 Graviton4 vCPU、64 GiB、Ubuntu 24.04、Node 24、8 核）。在 `0.23.0–0.25.0` 期間，`oxlint --type-aware --type-check` 會檢查**整個 tsconfig 專案**；但 **`0.25` 之後的版本（含 `v7.1.0`，PR #998）已改回僅檢查 Oxlint 掃描到的檔案**，以對齊 `tsgolint`。因此若需全專案型別檢查，**請在 CI 保留獨立的 `tsrs --noEmit` 指令**。

<figure class="mfig"><img src="/images/oxc-tsrs/official-tsrs-lint-typecheck.svg" alt="8 核心環境下的 Lint 與型別檢查基準測試圖表，比較 Oxlint 搭配 tsrs、Oxlint 搭配 tsgolint 與 ESLint 搭配 tsc" width="1200" height="559" loading="lazy" /><figcaption>FIG 05 // <code>bench/lint-typecheck/RESULTS.md</code> 官方 8 核 Lint + 型別檢查比較圖（<code>tsrs 0.24.0-ts7.1.0-beta</code>，AWS <code>m8g.4xlarge</code>）。來源：<a href="https://github.com/oxc-project/tsrs/blob/main/bench/lint-typecheck/RESULTS.md" target="_blank" rel="noopener noreferrer">oxc-project/tsrs bench/lint-typecheck/RESULTS.md</a>。</figcaption></figure>

| 專案（Outline 7 條規則，8 核） | 指標 | Oxlint + `tsrs`（單次執行） | Oxlint + `tsrs`（分開檢查） | Oxlint + `tsgolint` + `tsgo` | ESLint + `tsc` |
| :--- | :--- | ---: | ---: | ---: | ---: |
| **VS Code** | 牆鐘時間 | **4.8 s** | 5.8 s (1.21×) | 21.3 s (4.44×) | 293 s (61×) |
| **VS Code** | CPU 時間 | **24.4 s** | 35.7 s (1.47×) | 139 s (5.70×) | 656 s (27×) |
| **VS Code** | 峰值記憶體 | **3.6 GiB** | 4.9 GiB (1.36×) | 16.3 GiB (4.57×) | 28.7 GiB (8.04×) |
| **Outline** | 牆鐘時間 | **2.3 s** | 2.3 s (same) | 9.4 s (4.09×) | 53.6 s (23×) |
| **Outline** | 峰值記憶體 | **1.2 GiB** | 1.7 GiB (1.48×) | 4.9 GiB (4.19×) | 8.3 GiB (7.03×) |
| **Vue core** | 牆鐘時間 | **0.36 s** | 0.37 s (1.03×) | 1.4 s (3.97×) | 12.1 s (34×) |
| **Vue core** | 峰值記憶體 | **406 MiB** | 486 MiB (1.20×) | 1.1 GiB (2.76×) | 2.7 GiB (6.89×) |

---

## 6. 快速上手與誠實限制

可直接透過 npm 安裝 `tsrs`（已發布 `7.1.0`），或前往 [`tsrs-playground.void.app`](https://tsrs-playground.void.app) 在瀏覽器中體驗：

```bash
# 使用參考預設值進行型別檢查（對齊 Go 版行為）
npx tsrs --noEmit -p tsconfig.json

# 啟用 --fast（動態 worker、延遲解析 .d.ts 與工作竊取）
npx tsrs --fast --noEmit -p tsconfig.json

# 在受限的 CI 執行器中限制記憶體上限（退休並替換最大 checker）
npx tsrs --noEmit --maxMemory 4G -p tsconfig.json
```

在導入正式 CI 或編輯器流程前，請留意以下**已知限制**：

- **`--watch` / `-b --watch`：** 僅支援 Linux 與 macOS；**Windows 會回報 `"not supported"` 並結束**。
- **`--init`：** 不支援（回報 `"not supported"` 並結束）。
- **`--locale`：** 忽略此旗標，僅輸出英文診斷訊息。
- **`--generateTrace`：** 尚未移植（印出警告後繼續執行）。
- **ATA 與 LS 效能分析：** 自動型別獲取（ATA）與語言伺服器 profiling 尚未移植。
- **無內建 VS Code 擴充套件：** 僅提供 LSP 伺服器與 `tsrs/vscode` 載入器，未隨附 VS Code 擴充套件或回應中介層 API。
- **`@tsrs/wasm` 為單執行緒：** 即使傳入 `--fast`，`wasm32-wasip1` 版本仍維持單執行緒執行。
- **尚未移植的上游測試：** 模組解析追蹤基準、transpile 執行器、部分變體的聯集順序與父節點指標檢查，以及部分 Go 單元測試。
- **暫停接受 PR：** 因審查資源有限，Pull Request 維持關閉，歡迎附最小重現步驟提交 GitHub Issue。

---

## 7. 術語表（Glossary）

| 術語 | 白話定義 |
| :--- | :--- |
| **TSGO (`tsgo`)** | 微軟在 TypeScript 7 推出的原生 Go 語言編譯器重寫版本。 |
| **TSRS (`tsrs`)** | `oxc-project/tsrs`，逐函式將 `tsgo` 移植至 Rust 的版本，可作為編譯器、LSP、API 與 lint 後端。 |
| **Oxc** | Oxidation Compiler 專案（`oxc-project`），以 Rust 打造的高效能 JavaScript/TypeScript 工具鏈（含 Oxlint）。 |
| **Fork vs. Port** | *Fork*（分支）會自行演化語言設計與功能；*Port*（移植）則是使用另一種語言（`Go → Rust`）精確重現同一份規格。 |
| **Behavioral Spec（行為規格）** | 決定正確行為的最終依據；在 `tsrs` 中，`tsgo` 的 Go 原始碼定義了診斷、順序、文字與結束代碼。 |
| **Conformance Suite（相容性測試套件）** | 自動比對 `tsgo` 與 `tsrs` 在診斷訊息、`.types`、`.symbols`、`.js` 與 source map 輸出的基準測試。 |
| **Fourslash** | TypeScript 的語言服務測試格式，涵蓋自動完成、懸停資訊、快速修復與導覽等模擬編輯情境。 |
| **LSP** | Language Server Protocol（語言伺服器協定），編輯器查詢編譯器診斷與補全的 JSON-RPC 協定（`--lsp -stdio`）。 |
| **MSRV** | Minimum Supported Rust Version，編譯專案所需的最低 Rust 版本（`tsrs` 為 `1.100`）。 |
| **`tsc` / `tsbuild`** | TypeScript 的獨立編譯器指令（`tsc`）與專案參考增量建置模式（`tsc --build` / `tsbuild`）。 |
| **`tsgolint`** | 搭配 Oxlint 的 Go 型別感知 lint 規則引擎；`tsrs-lint` 以 Rust 實作了其全部 62 條鎖定規則。 |
| **WASM** | WebAssembly；在此特指 `wasm32-wasip1`，讓 `@tsrs/wasm` 能於瀏覽器與 Node 單執行緒執行。 |
| **`checker`** | 編譯器中負責解析型別、驗證約束並產生診斷訊息的核心模組。 |
| **AST** | Abstract Syntax Tree（抽象語法樹），解析程式碼後的樹狀結構；`tsrs` 會提早釋放已完成檢查的葉節點 AST。 |

<p class="mfig-source-note"><span class="mfig-source-label">REFERENCES</span> <a href="https://github.com/oxc-project/tsrs" target="_blank" rel="noopener noreferrer">oxc-project/tsrs</a> · <a href="https://github.com/oxc-project/tsrs/releases/tag/v7.1.0" target="_blank" rel="noopener noreferrer">v7.1.0 Release</a> · <a href="https://oxc.rs/blog/2026-12-18-tsrs-7-1" target="_blank" rel="noopener noreferrer">tsrs 7.1: TypeScript in Rust</a> · <a href="https://oxc.rs/blog/2026-11-17-faster-type-aware-linting-with-tsrs" target="_blank" rel="noopener noreferrer">Faster type-aware linting with tsrs</a> · <a href="https://blog.cloudflare.com/typescript-rust-port/" target="_blank" rel="noopener noreferrer">Introducing tsrs: A port of TypeScript to Rust</a> · <a href="https://github.com/oxc-project/tsrs/blob/main/docs/COMPATIBILITY.md" target="_blank" rel="noopener noreferrer">docs/COMPATIBILITY.md</a> · <a href="https://github.com/oxc-project/tsrs/blob/main/docs/DEFAULTS.md" target="_blank" rel="noopener noreferrer">docs/DEFAULTS.md</a> · <a href="https://github.com/oxc-project/tsrs/blob/main/bench/RESULTS.md" target="_blank" rel="noopener noreferrer">bench/RESULTS.md</a> · <a href="https://github.com/oxc-project/tsrs/blob/main/bench/lint-typecheck/RESULTS.md" target="_blank" rel="noopener noreferrer">bench/lint-typecheck/RESULTS.md</a> · <a href="https://github.com/oxc-project/tsrs/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">Apache-2.0 License</a> · <a href="https://github.com/microsoft/TypeScript" target="_blank" rel="noopener noreferrer">microsoft/TypeScript</a> · <a href="https://github.com/oxc-project/oxc" target="_blank" rel="noopener noreferrer">oxc-project/oxc</a> · <a href="https://tsrs-playground.void.app" target="_blank" rel="noopener noreferrer">tsrs Playground</a>.</p>
