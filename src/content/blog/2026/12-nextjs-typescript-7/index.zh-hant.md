---
title: "Next.js Canary 切換至 TypeScript 7（Go 原生版）：Monorepo 建置提速 5 倍與告別 V8 開銷的底層原理"
description: "解析 Next.js PR #103313 如何將內部 27 個 Workspace 的 Monorepo 建置與型別檢查切換至 TypeScript 7.0.2（Go 原生版），讓本地 next 宣告檔建置從 27.15 秒降至 5.42 秒（約 5 倍提速），同時透過 tsc6 雙版本策略相容 ESLint 與 ncc。"
pubDate: 2026-12-15T17:10:00+01:00
category: "Frontend & Tooling"
tags: ["Next.js", "TypeScript 7", "Go", "V8", "Monorepo", "前端工具鏈"]
keywords: ["Next.js Canary", "Next.js PR 103313", "TypeScript 7", "TypeScript 7.0.2", "typescript-go", "tsc 與 tsc6 雙版本", "Monorepo 建置加速", "V8 JIT 預熱", "V8 Hidden Classes", "Go AOT 編譯", "Go Struct 記憶體佈局", "垃圾回收 GC 開銷", "Goroutine 共享記憶體平行化", "宣告檔 .d.ts 生成", "ESLint ncc 相容性", "前端工具鏈"]
featured: false
author: "Alex.Hsiao"
readTime: "10 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "Next.js Canary 將 27 個 Workspace Monorepo 切換至 Go 原生版 TypeScript 7.0.2 實現 5 倍建置提速的技術封面圖"
---

# Next.js Canary 切換至 TypeScript 7（Go 原生版）：Monorepo 建置提速 5 倍與告別 V8 開銷的底層原理

<figure class="mfig">
  <img src="/images/nextjs-typescript-7/fig01-ts7-official.avif" alt="微軟官方 TypeScript 7.0 基準測試圖表，標題為 Compile Times Between TypeScript 6 &amp; 7，比較 VS Code、Sentry、Bluesky、Playwright 與 tldraw 獲得 7.7 倍至 11.9 倍編譯提速" width="1200" height="602" loading="eager" />
  <figcaption>圖 1 — 微軟官方 TypeScript 7.0 基準測試圖表（<em>Compile Times Between TypeScript 6 &amp; 7</em>），展示 VS Code、Sentry、Bluesky、Playwright 與 tldraw 的編譯耗時縮減 7.7×–11.9×。來源：<a href="https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/" target="_blank" rel="noopener noreferrer">Announcing TypeScript 7.0</a>。</figcaption>
</figure>

2026 年 12 月 14 日，Next.js 合併了 **PR #103313（Pull Request，合併請求）**（*「Use TypeScript 7 for workspace builds and type checks」*，由 `timneutkens` 合併），將其內部 **27 個 Workspace 的 Monorepo** 中所有 `tsc` 指令——包含 **`.d.ts`（宣告檔）**生成、監聽建置（Watch Builds）與語意型別檢查——全面切換至 **TypeScript 7.0.2**（TypeScript 的原生 **Go** 移植版）。根據 PR 中回報的單次本地 `next` 建置實測，在開啟型別檢查的情況下生成宣告檔，耗時從 TypeScript 6 的 **27.15 秒**大幅縮短至 TypeScript 7.0.2 的 **5.42 秒**（約 **5 倍提速**）。需要特別釐清的是：這項更新僅升級 Next.js 自身的內部建置與檢查管線，並**不會**強制使用者的 Next.js 應用程式升級 TypeScript 版本。

<p class="mfig-source-note"><span class="mfig-source-label">原文與一手來源</span> <a href="https://github.com/vercel/next.js/pull/103313" target="_blank" rel="noopener noreferrer">Use TypeScript 7 for workspace builds and type checks (Next.js PR #103313)</a> · <a href="https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/" target="_blank" rel="noopener noreferrer">Announcing TypeScript 7.0</a> · <a href="https://github.com/microsoft/typescript-go" target="_blank" rel="noopener noreferrer">microsoft/typescript-go</a></p>

---

## 1. 白話入門與核心術語速查表

在深入 `package.json` 的雙版本設定與編譯器底層差異之前，先用白話釐清這次升級涉及的所有關鍵名詞與縮寫：

| 術語 / 縮寫 | 白話工程解釋 |
| :--- | :--- |
| **Canary（金絲雀版）** | 最前沿的預覽發布通道，新提交的程式碼會先在此通道釋出供早期測試，之後才進入穩定版（Stable）。 |
| **Monorepo 與 Workspace** | **Monorepo** 是把多個相關套件或應用放在同一個 Git 儲存庫中管理；其中每一個獨立套件（Next.js 共有 **27 個 Workspace**）就是一個 **Workspace**，可統一建置與檢查型別。 |
| **`tsc` 與 `.d.ts`（宣告檔）** | **`tsc`** 是 TypeScript 編譯器命令列工具。建置函式庫時會輸出 **`.d.ts` 宣告檔**——就像只寫了函式簽名與介面的「型別藍圖」，不含實際執行程式碼。 |
| **V8 引擎與 JIT（即時編譯）** | **V8** 是驅動 Node.js 與 Chrome 的 JavaScript 引擎。它不事先把所有程式碼編成機器碼，而是採用 **JIT（Just-In-Time Compilation）**：先用直譯器執行，觀察到熱點函式後再即時編譯成高效能機器碼。 |
| **Hidden Classes（V8 Maps）** | 由於 JavaScript 物件可以隨時增減屬性，V8 會為每個物件掛上稱為 **Hidden Class**（內部實作為 `Map` 描述符）的結構追蹤表。可以把它想像成倉庫裡每個箱子都貼了一張便利貼索引卡，標註裡面東西擺在哪裡——雖然彈性高，但比起「固定格位、直接沖壓成形的金屬托盤」，會多出額外中繼資料與指標查詢成本。 |
| **GC（Garbage Collection，垃圾回收）** | 自動掃描堆積記憶體（Heap）並釋放不再使用物件的機制。當編譯器產生數百萬個短生命週期的 AST 與型別物件時，會頻繁觸發 GC 停頓，拖慢編譯速度。 |
| **AOT（Ahead-Of-Time，預先編譯）** | 在程式執行*之前*就直接把原始碼編譯為原生 CPU 機器碼（如 Go 的編譯方式），程式一啟動即達全速，無需等待執行期預熱。 |
| **AST（Abstract Syntax Tree，抽象語法樹）** | 原始碼經過解析後生成的樹狀資料結構，完整表達程式的語法層級，是型別檢查器遍歷與推導的核心輸入。 |
| **JS API vs. CLI** | 以 **CLI（命令列介面）**呼叫 `tsc` 會啟動獨立編譯器行程；而 **JS API** 則是 **ESLint**（JavaScript／TypeScript 程式碼靜態檢查工具）、**`ncc`**（Vercel 的 Node.js 打包工具）或 **IDE（整合開發環境）**語言服務外掛在 Node.js 內部直接 `import` TypeScript 當作函式庫呼叫——這正是它們目前仍需依賴 **`tsc6`** 的原因。 |
| **Goroutine 與共享記憶體平行化** | **Goroutine** 是 Go 執行期管理的輕量級執行緒。因為它們共享同一個記憶體位址空間，多顆 CPU 核心能直接平行解析與檢查檔案，不需要把資料序列化後跨行程傳遞。 |

---

## 2. Next.js PR #103313 實際改了什麼（又沒改什麼）

Next.js 的儲存庫包含 **27 個內部 Workspace**。每次開發者執行 Workspace 建置、Watch 模式編譯或語意型別檢查時，`tsc` 都必須處理龐大的 TypeScript 相依圖。PR #103313（合併時間：`2026-12-14T20:23:20Z`）將這些內部 `tsc` 呼叫遷移至 **TypeScript 7.0.2**，同時保留對舊版 JavaScript 編譯器 API 工具的相容性。

| 比較項目 | TypeScript 6（先前版本） | TypeScript 7.0.2（PR #103313） |
| :--- | :--- | :--- |
| **編譯器執行環境** | Node.js + V8（直譯 + JIT） | 原生 Go 二進位檔（AOT 機器碼） |
| **本地 `next` 建置（`.d.ts` + 檢查）** | **27.15 秒** | **5.42 秒**（約 5 倍提速） |
| **並行處理模型** | 單執行緒事件迴圈（Event Loop） | 共享記憶體多核心 Goroutine |
| **在 Next.js Monorepo 中的角色** | 供舊版 JS API 工具使用（`tsc6`） | 27 個 Workspace 的預設 `tsc` CLI |
| **對使用者 Next.js 應用的影響** | 無 | **不強制要求使用者應用升級 TypeScript** |

### `package.json` 的雙套件相容策略（`tsc` 與 `tsc6`）

大型 Monorepo 無法一夕之間完全捨棄 TypeScript 6，因為周邊生態系工具仍依賴傳統的 **JS API**——特別是 **ESLint**、**`ncc`**（Vercel 的 Node.js 打包工具）以及**語言服務外掛（Language-Service Plugin）**。

為了解決這個問題，PR #103313 在 `package.json` 中採用了雙套件並存策略：

1. **`"typescript"` → `@typescript/typescript6@6.0.2`**：維持標準 `"typescript"` 套件名稱安裝 TypeScript 6，提供 **`tsc6`** 指令與 ESLint、`ncc`、語言服務外掛所需的 JS API。
2. **`"typescript7"` → `"npm:typescript@7.0.2"`**：同時安裝 TypeScript 7.0.2，並讓 27 個 Workspace 的 `tsc` 指令直接呼叫原生 Go 編譯器。

此外，切換至更嚴格的新版編譯器也暴露出兩處細節問題，PR #103313 一併完成修正：

- **升級 TypeBox（`0.27.8` → `0.27.12`）**：更新 `@sinclair/typebox`（執行期結構驗證函式庫）版本，避免觸發 TypeScript 7 的型別遞迴錯誤。
- **調整 Server Actions 測試型別**：微調 `crates/next-custom-transforms/tests/fixture/server-actions/next.d.ts` 中的 `registerServerReference` 型別定義。

<figure class="mfig">
  <img src="/images/nextjs-typescript-7/fig03-monorepo-dual-tsc.svg" alt="架構圖展示 Next.js 27 個 Workspace Monorepo 如何將 CLI 建置與型別檢查導向 TypeScript 7.0.2，同時讓 ESLint、ncc 與語言服務外掛繼續使用 tsc6" width="880" height="450" loading="lazy" />
  <figcaption>圖 2 — Next.js PR #103313 的雙套件分流架構：27 個 Workspace 的 <code>tsc</code> CLI 建置與語意檢查導向原生 Go 版 TypeScript 7.0.2，而依賴 JS API 的 ESLint、<code>ncc</code> 與語言服務外掛則繼續使用 <code>@typescript/typescript6@6.0.2</code>（<code>tsc6</code>）。</figcaption>
</figure>

---

## 3. 為什麼原生 Go 能徹底消除 V8 虛擬機與記憶體佈局開銷

本地單次 `next` 建置從 **27.15 秒縮短至 5.42 秒**（約 5 倍提速），並非靠微調幾個函式就能達成，而是從根本移除了在 JavaScript 虛擬機上執行編譯器的三大結構性瓶頸。

<figure class="mfig">
  <img src="/images/nextjs-typescript-7/fig02-v8-vs-go-memory.svg" alt="對比圖展示 V8 動態物件 Hidden Classes、指標裝箱與 GC 停頓，對比 Go 連續 Struct 記憶體佈局與共享記憶體 Goroutine 平行化" width="880" height="470" loading="lazy" />
  <figcaption>圖 3 — 執行期與記憶體架構對比：V8 在單執行緒事件迴圈上需負擔 JIT 預熱、Hidden Class（<code>Map</code>）中繼資料、指標裝箱與 GC 停頓成本；原生 Go AOT 則將 AST 與型別檢查器 Struct 連續配置於記憶體中，並透過 Goroutine 跨核心平行處理。</figcaption>
</figure>

### 1. 消除 Node.js 啟動與 V8 JIT 預熱時間

執行傳統 `tsc` 時，作業系統必須先啟動 **Node.js**、初始化 **V8** 虛擬機、解析編譯器龐大的 JavaScript 套件，再進入 V8 直譯器執行。唯有當熱點函式反覆執行後，V8 的 **JIT（即時編譯）**管線才會將其編譯為最佳化機器碼。對於單一套件宣告檔建置這類中短時間的 CLI 任務，光啟動 VM 與預熱 JIT 就佔去了可觀的牆鐘時間（Wall-Clock Time）。

**TypeScript 7.0.2** 由 Go 編譯器 **AOT（預先編譯）**為原生機器碼。作業系統載入二進位檔的瞬間即可直接執行最佳化 CPU 指令——零 VM 啟動、零位元組碼解析、也無須等待 JIT 預熱。

### 2. 連續的 Go Struct 佈局 vs. V8 Hidden Classes 與 GC 壓力

在 JavaScript 中，物件本質上是可動態增減屬性的字典。為了加速屬性存取，V8 必須維護 **Hidden Classes**（內部 `Map` 描述符），並對堆積配置（Heap-Allocated）的物件進行**指標裝箱（Pointer Boxing）**。回到前面的倉庫比喻：這就像每個貨箱都必須貼一張動態便利貼索引卡（`Map`），執行時得先看卡、再沿指標去堆積記憶體找資料，而不是使用格位位置在編譯期就固定好的「沖壓金屬托盤」。

當編譯器在 27 個 Workspace 中遍歷數十萬個 **AST（抽象語法樹）**節點與型別描述符時，大量 Hidden Class 中繼資料與指標裝箱會推高記憶體峰值，並迫使 V8 的 **GC（垃圾回收器）**頻繁介入清理，造成明顯的停頓開銷。

Go 在編譯期就解決了這個問題：

- **固定記憶體偏移量**：Go 的 `struct` 欄位在記憶體中呈**連續佈局（Contiguous Layout）**，偏移量在編譯期即已確定，完全不需要 Hidden Class 描述符或動態形狀轉換。
- **值語意與更低的 Heap 擾動**：將小型結構直接以值（Value）嵌入，能減少指標間接定址、提升 CPU 快取命中率，大幅降低 GC 壓力與峰值記憶體用量。

### 3. 以 Goroutine 實現共享記憶體的多核心平行化

Node.js 的 JavaScript 執行模型是**單執行緒事件迴圈**。雖然 Node.js 提供 Worker Threads，但各執行緒無法直接共享任意的 AST 物件圖——若要跨核心分擔型別檢查，必須付出高昂的序列化或獨立堆積成本。

Go 的 **Goroutine** 是共享同一記憶體位址空間的輕量級執行單元。TypeScript 7 能將解析（Parsing）、繫結（Binding）與型別檢查直接分散到所有可用 CPU 核心上平行執行，共享唯讀 AST 與同步的型別結構，徹底省去跨行程序列化的額外開銷。

---

## 4. 給 Next.js 與 TypeScript 團隊的實務啟示

- **你的 Next.js 應用不會被強制升級**：PR #103313 改變的是 Next.js *自身* 27 個內部 Workspace 的建置與檢查方式，現有 Next.js 專案的 TypeScript 版本完全不受影響。
- **雙 `tsc` 分流是可落地的過渡範本**：如果你的 Monorepo 同樣依賴 ESLint、`ncc` 或客製化 TypeScript JS-API 外掛，可以參考 `"typescript"`（`@typescript/typescript6` 供 JS-API 工具使用）搭配 `"typescript7"`（`npm:typescript@7.0.2` 供 CLI `tsc` 建置使用）的策略，先享受 ~5 倍的建置提速。
- **提早排查深度遞迴型別**：如同 Next.js 在這次 PR 中將 TypeBox 從 `0.27.8` 升至 `0.27.12` 並調整 `registerServerReference` 型別，在 **CI（Continuous Integration，持續整合）**管線提早測試 TypeScript 7 有助於及早發現遞迴深度或 `.d.ts` 的邊界相容問題。

<p class="mfig-source-note"><span class="mfig-source-label">原文與一手來源</span> <a href="https://github.com/vercel/next.js/pull/103313" target="_blank" rel="noopener noreferrer">Use TypeScript 7 for workspace builds and type checks (Next.js PR #103313)</a> · <a href="https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/" target="_blank" rel="noopener noreferrer">Announcing TypeScript 7.0</a> · <a href="https://github.com/microsoft/typescript-go" target="_blank" rel="noopener noreferrer">microsoft/typescript-go</a></p>
