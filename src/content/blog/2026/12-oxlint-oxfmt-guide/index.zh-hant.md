---
title: "Oxlint 與 Oxfmt 從零看懂：取代 ESLint 與 Prettier，迎接 Next.js + TypeScript 7 時代"
description: "從零懂 Oxlint 與 Oxfmt：用生活比喻看懂它們如何取代 ESLint 與 Prettier，含 Next.js 遷移步驟、基準與限制。"
pubDate: 2026-12-22T15:50:00+01:00
category: "Developer Tools"
featured: false
author: "Alex Trinity"
readTime: "8 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "編輯主視覺圖，展示 Oxc、Oxlint、Oxfmt 與 TypeScript 7 在現代 Next.js 工作流中取代 ESLint 與 Prettier"
tags: ["Oxlint", "Oxfmt", "Oxc", "TypeScript 7", "Next.js", "ESLint", "Prettier", "Rust", "開發工具"]
keywords: ["Oxlint", "Oxfmt", "Oxc", "JavaScript Oxidation Compiler", "TypeScript 7", "tsgo", "oxlint-tsgolint", "tsrs", "取代 ESLint", "取代 Prettier", "Next.js TypeScript 7 遷移", "型別感知檢查", "VoidZero", "Rust 前端工具", "sortImports", "printWidth", "next typegen", "typescript-eslint", "Biome 比較", "前端開發工具"]
---

# Oxlint 與 Oxfmt 從零看懂：取代 ESLint 與 Prettier，迎接 Next.js + TypeScript 7 時代

如果你曾經為了提交一個小小的修改，卻得等好幾秒讓程式碼檢查跑完，你肯定遇過傳統 JavaScript 工具鏈的速度瓶頸。**Oxlint** 與 **Oxfmt** 是新一代的高速替代工具，用來接手 **ESLint** 與 **Prettier** 的工作——也就是開發者每天依賴的「抓蟲工具」與「排版工具」。它們隸屬 **Oxc**（*JavaScript Oxidation Compiler*）專案，以 **Rust** 撰寫，不僅快上一個量級，還能順利銜接 **TypeScript 7**。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCE</span> 本文改寫並延伸自 Dennis Gaidel 的實戰遷移報告 <a href="https://evolved.io/articles/nextjs-typescript-7-oxlint-oxfmt" target="_blank" rel="noopener noreferrer">Next.js on TypeScript 7: From ESLint and Prettier to Oxlint and Oxfmt</a>（2026 年 11 月 9 日發布），並結合 <a href="https://oxc.rs/" target="_blank" rel="noopener noreferrer">Oxc 官方網站（oxc.rs）</a> 與 <a href="https://github.com/oxc-project/oxc" target="_blank" rel="noopener noreferrer">oxc-project/oxc</a> 倉庫文件 — 所有原文連結均於 2026 年 12 月 22 日驗證 HTTP 200。</p>

---

## 1. 用生活比喻秒懂：校對員、排版員與嚴格的審稿官

你完全不需要懂編譯器原理，也能明白這幾個工具的分工。想像一間雜誌編輯部準備出刊，每篇文章在上線前都要經過三位專家檢查：

- **Oxlint（取代 ESLint）＝ 校對員。** 它負責揪出真正的邏輯錯誤：沒用到的變數、忘記加的 `await`、永遠不會執行的程式，或是可能在使用者端引發當機的危險寫法。
- **Oxfmt（取代 Prettier）＝ 排版員。** 它不評斷你的邏輯對錯，只負責把縮排、換行、引號、import 順序與 Tailwind CSS 類別排得整整齊齊，讓整個團隊寫出來的程式碼像是出自同一人之手。
- **TypeScript 7（`tsc`）＝ 嚴格的事實查核官。** 它核對每一筆資料是否符合約定的藍圖，確保你不會把一段文字塞給預期接收數字的函式，也不會把連結指到根本不存在的頁面。

<figure class="mfig"><img src="/images/oxlint-oxfmt-guide/fig01-proofreader-typesetter.zh-hant.svg" alt="單色資訊圖表，比較 Oxlint（校對員）、Oxfmt（排版員）與 TypeScript 7（事實查核官）在現代網頁開發工作流中的分工" width="960" height="460" loading="eager" decoding="async" /><figcaption>圖 01 // 把現代 JavaScript 專案想像成新聞編輯部：Oxlint（校對員）抓邏輯錯誤、Oxfmt（排版員）統一版面風格，TypeScript 7（查核官）負責跨檔案核對資料型別。</figcaption></figure>

十多年來，**ESLint** 與 **Prettier** 靠著 JavaScript 在 Node.js 上執行，生態非常豐富，但在大型專案裡卻因為多半只能使用單一 CPU 核心而顯得遲緩。**Oxlint** 與 **Oxfmt** 來自 **Oxc**（MIT 授權，截至 2026 年 12 月 22 日約 23,974 GitHub stars），整套工具以編譯型系統語言 **Rust** 撰寫，可以直接調用多核心 CPU。（「oxidation」氧化正是產生鐵鏽 *rust* 的化學過程。）Oxc 背後由 **VoidZero**（現為 Cloudflare 旗下團隊，也是 Vite、Vitest 與 Rolldown 的推手）支援。

---

## 2. 為什麼現在要遷移？TypeScript 7 的轉捩點

即使 ESLint 與 Prettier 在小型網站上感覺「還夠快」，**TypeScript 7.0** 仍改變了整個局勢。微軟用 **Go** 語言將 TypeScript 編譯器整個重寫（先前代號 `tsgo`），在 VS Code、Playwright 等大型專案上跑出 **7.7 倍至 11.9 倍**的速度提升。

<figure class="mfig"><img src="/images/oxlint-oxfmt-guide/official-evolved-hero.avif" alt="evolved.io 文章的等距輸送帶插圖，描繪專案在 TypeScript 7 上從 ESLint 與 Prettier 遷移至 Oxlint 與 Oxfmt 的流程" width="1200" height="630" loading="lazy" decoding="async" /><figcaption>圖 02 // evolved.io 原文主視覺的等距輸送帶插圖，呈現專案從 ESLint 與 Prettier 切換至 Oxlint 與 Oxfmt 並銜接 TypeScript 7 的遷移脈絡。來源：<a href="https://evolved.io/articles/nextjs-typescript-7-oxlint-oxfmt" target="_blank" rel="noopener noreferrer">evolved.io</a>。</figcaption></figure>

但這次升級有一個重大斷層：**TypeScript 7.0 並未內建舊的 JavaScript 編譯器 API。** 過去依賴這個 JavaScript 插槽的外部工具——最知名的就是 **`typescript-eslint`**——無法直接在 TypeScript 7.0 上運作。截至 `typescript-eslint 8.72.2`，其 `peerDependencies` 仍將 TypeScript 限制在 `>=4.8.4 <6.1.0`。雖然開啟中的 PR [`typescript-eslint#12803`](https://github.com/typescript-eslint/typescript-eslint/pull/12803) 正為 TypeScript 7.1（自 2026 年 10 月 20 日進入 beta）開發實驗性 IPC 後端，但依賴 `@typescript-eslint/utils` 的外掛（如 `@eslint-react/eslint-plugin`）目前仍被卡住。

| 升級路線 | 保留的好處 | 需要付出的代價 |
| :--- | :--- | :--- |
| **1. 停留在 TypeScript 6** | ESLint、Prettier 與 Next.js 編輯器外掛全部照常運作。 | 完全享不到 TypeScript 7 的加速。 |
| **2. 並存 TS 6 + TS 7**（`@typescript/typescript6` 別名） | ESLint 與 Prettier 可繼續執行，避免相依性衝突。 | 需要維護兩套編譯器，且 `next build` 會退回使用 `tsc6`。 |
| **3. TS 7 + Oxlint + Oxfmt** | 完整取得原生加速，並在 TS 7 上繼續跑型別感知檢查。 | 需要遷移設定檔，並替換僅支援 ESLint 的外掛。 |

**Oxlint** 之所以能直接解套，是因為它改用原生的型別感知後端：

- **`oxlint-tsgolint`**（以 Go 開發、奠基於 TypeScript 7.0）：根據目前 Oxc 官方文件，已支援 `typescript-eslint` 62 條型別感知規則中的 **60 條**。*（evolved.io 文章引用 2026 年 7 月公告時，當時數據為 61 條中的 59 條。）*
- **`tsrs`**（較新的 Rust 後端、奠基於 TypeScript 7.1，2026 年 11 月 17 日公告）：只要安裝並加上 `--type-aware`，Oxlint 就會自動切換使用。

<figure class="mfig"><img src="/images/oxlint-oxfmt-guide/official-ts7-speedup.avif" alt="微軟官方 TypeScript 7.0 加速基準圖表，比較多個大型專案的編譯時間" width="1200" height="602" loading="lazy" decoding="async" /><figcaption>圖 03 // 微軟官方 TypeScript 7.0 速度基準，在 VS Code 與 Playwright 等大型專案上達成 7.7x–11.9x 加速。來源：<a href="https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/" target="_blank" rel="noopener noreferrer">Announcing TypeScript 7.0</a>。</figcaption></figure>

<figure class="mfig"><img src="/images/oxlint-oxfmt-guide/official-ts7-memory.avif" alt="微軟官方 TypeScript 7.0 記憶體用量基準圖表，比較 Go 原生版與 TypeScript 6 的 RAM 消耗" width="1200" height="602" loading="lazy" decoding="async" /><figcaption>圖 04 // 微軟官方 TypeScript 7.0 記憶體使用量對比，顯示原生 Go 執行較舊版 JavaScript 編譯器大幅降低負擔。來源：<a href="https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/" target="_blank" rel="noopener noreferrer">Announcing TypeScript 7.0</a>。</figcaption></figure>

---

## 3. Oxlint 做了哪些事？（不再需要龐大的 `node_modules`）

傳統 ESLint 環境往往要裝十幾個獨立套件，才能同時檢查 React、Next.js、TypeScript、無障礙與循環引用。**Oxlint** 直接把最常用的外掛家族內建進核心：

- **內建外掛：** `eslint`、`typescript`、`react`、`nextjs`、`jsx-a11y`、`unicorn`、`promise`、`import`、`jest` 與 `vitest`。
- **預設「正確性優先」：** 開箱即專注抓出明顯錯誤、不安全或無意義的程式（`correctness`），不會用大量排版雜訊淹沒新手。團隊也能視需要開啟 `suspicious`、`pedantic`、`perf`、`style`、`restriction` 與 `nursery` 分類。
- **支援檔案類型：** `.js`、`.mjs`、`.cjs`、`.ts`、`.mts`、`.cts`、`.jsx`、`.tsx`，以及 `.vue`、`.svelte`、`.astro` 中的 `<script>` 區塊。
- **跨檔案分析：** 內建專案級模組依賴圖，處理 `import/no-cycle` 這類規則不再拖垮效能。
- **選配 `--type-check`：** 可在 lint 時一併回報 TypeScript 型別錯誤（僅針對 Oxlint 檢查到的檔案；完整專案檢查仍建議保留 `tsc --noEmit`）。
- **漸進式導入：** 大型專案可安裝 `eslint-plugin-oxlint` 關閉重疊的 ESLint 規則，讓兩者並存、逐步遷移。
- **自訂 JS 外掛（alpha）：** 透過 `@oxlint/plugins` 可執行相容 ESLint 的 JavaScript 外掛。evolved.io 作者便以幾乎未改動的邏輯遷入自訂規則 `match-exported`。

---

## 4. Oxfmt 做了哪些事？（高度相容 Prettier，常用功能開箱即用）

**Oxfmt** 主打極速且無痛的排版體驗。在 Oxc 的真實世界一致性測試集（涵蓋 Vue、Angular、Svelte、Astro、HTML、CSS、Markdown、YAML 等）中，**約 96% 的檔案輸出與 Prettier 完全一致**，而其餘超過 300 個差異案例都在 *Beyond Prettier* 文件中公開紀錄。

為什麼不強求 100%？因為 Oxfmt 僅在能提升**正確性**（例如避免 Prettier 弄丟 Angular i18n 翻譯、在 `semi: false` 下破壞 Vue 事件處理器，或把 CSS linter 的停用註解移錯行）或**一致性**（如 Vitest `.concurrent` 測試排版、`this.sql` 與 `db.sql`、CSS `-apple-system` 字型列表與 `@layer` 清單）時才選擇偏離。

同時，過去需要額外安裝外掛的功能，Oxfmt 直接內建：

- **`sortImports`：** 內建 import 行排序。
- **`sortTailwindcss`：** 內建 Tailwind CSS 類別排序。
- **`package.json` 欄位排序**開箱即用。
- **內嵌語法排版：** 支援 CSS-in-JS、GraphQL、HTML 樣板字串與 Markdown 程式碼區塊。
- **廣泛語言支援：** 原生支援 TOML、YAML、JSON/JSONC/JSON5、HTML、Angular、Vue、Svelte、CSS/SCSS/Less、Markdown、MDX、GraphQL、Ember 與 Handlebars。
- **編輯器與 CI 整合：** 透過 `oxfmt --lsp` 在 VS Code、Zed、JetBrains、Neovim 中存檔即排版；CI 使用 `oxfmt --check` 檢查。

---

## 5. 基準測試：小型實戰專案 vs. 官方大型數據

談速度一定要看清楚**測試母體**。我們把 **evolved.io 的小型專案實測**與**官方大型基準測試**嚴格分開呈現，避免誤導。

### A. 小型實戰專案（evolved.io 遷移實測）

Dennis Gaidel 在配備 **M1 Pro 的 MacBook Pro**（Node.js `24.21.0`）上測試自己的 Next.js `16.4.5` 網站（**72 個檔案、約 4,300 行 TypeScript**）。所有時間皆直接從 `node_modules/.bin` 執行（排除 `npx` 啟動開銷），取 **7 次執行的中位數**。

- **遷移前：** TypeScript `6.0.3`、ESLint `10.11`、Prettier `3.9.9`
- **遷移後：** TypeScript `7.0.2`、Oxlint `1.93.0`、Oxfmt `0.78.0`

| 檢查項目 / 指標 | 遷移前（TS 6 / ESLint / Prettier） | 遷移後（TS 7 / Oxlint / Oxfmt） | 差異 |
| :--- | :--- | :--- | :--- |
| `tsc --noEmit`（無增量快取） | `1.43 s` | `0.20 s` | **快 7.2 倍** |
| `tsc --noEmit`（有增量快取） | `0.98 s` | `0.16 s` | **快 6.1 倍** |
| Lint（**不含**型別感知規則） | `2.67 s` | `0.16 s` | **快 17 倍** |
| Lint（**含**型別感知規則） | *原本無此項目* | `0.33 s` | 較舊版無型別 lint **快約 8 倍** |
| 整站排版檢查 | `1.43 s` | `0.24 s` | **快 6 倍** |
| `next build` 中的 TypeScript 步驟 | `1.1–1.8 s` | `0.27–0.36 s` | **快約 4–5 倍** |
| `package-lock.json` 總套件數 | `525` | `391` | **−134 個套件** |
| 直接 devDependencies 變更 | 移除 **15** 個 | 新增 **4** 個（`oxlint`、`oxlint-tsgolint`、`oxfmt`、`@oxlint/plugins`） | **−11 個直接相依** |

<figure class="mfig"><img src="/images/oxlint-oxfmt-guide/fig02-evolved-migration-bench.zh-hant.svg" alt="水平長條圖呈現 evolved.io Next.js 16 專案從 TypeScript 6、ESLint 與 Prettier 遷移至 TypeScript 7、Oxlint 與 Oxfmt 前後的執行時間對比" width="960" height="460" loading="lazy" decoding="async" /><figcaption>圖 05 // evolved.io 小型專案實測（M1 Pro，7 次中位數，72 檔約 4,300 行 TS）。即使在小型網站上，加上型別感知規則後的 Oxlint 仍比舊版無型別 ESLint 快約 8 倍，並從 <code>package-lock.json</code> 減掉 134 個套件。</figcaption></figure>

> **務實觀點：** 在 4,300 行的網站上，每個指令省下 1–2 秒在*百分比*上很驚人，但體感差距不算巨大；真正能把 CI 從好幾分鐘壓回數秒鐘的，是大型應用與 Monorepo。

### B. 官方大型基準測試（獨立來源）

- **TypeScript 7.0（微軟官方）：** 在 VS Code 與 Playwright 等大型專案上快 **7.7 倍至 11.9 倍**。
- **Oxlint vs. ESLint（Oxc 官方 `bench-linter`）：** 依 CPU 核心數不同快 **50 倍至 100 倍**，且比 Biome **快約 2 倍**。
- **Oxlint 型別感知（`oxlint-tsgolint`）vs. ESLint + `typescript-eslint`（evolved.io 引述 Oxc 團隊報告）：** 快 **12 倍至 18 倍**。
- **Oxfmt vs. Prettier（Oxc 官方文件）：** 官方 `formatter.md` 標示約 **30 倍**、`benchmarks.md` 標示 **35 倍**；並比 Biome **快 2 倍至 3 倍**（`bench-formatter`）。實際倍率取決於測試語料與硬體。

---

## 6. Next.js + TypeScript 7 實戰遷移五步驟

把一般的 Next.js 專案搬過去只需五步：

1. **將 TypeScript 升級至 v7：** 安裝 `typescript@^7`。Next.js `16.4+` 會透過實驗性的 `useTypeScriptCli` 自動呼叫專案內的 `tsc` CLI，無需額外設定，且仍會檢查 `.next/types`，斷鏈一樣會讓建置失敗。
2. **安裝開發相依套件：** 加入 `oxlint`、`oxlint-tsgolint` 與 `oxfmt`（若有自訂 JS 規則再加 `@oxlint/plugins`）。
3. **自動轉換既有設定檔：**
   ```bash
   npx @oxlint/migrate eslint.config.mjs
   npx oxfmt --migrate=prettier
   ```
   在 evolved.io 的專案裡，`@oxlint/migrate` 成功轉換了 **332 條規則**，並略過 **23 條**且清楚列出原因（例如 `dot-notation` 需改用型別感知規則）。`oxfmt --migrate=prettier` 則自動對應 4 款常見外掛（含 `prettier-plugin-tailwindcss`），其餘則發出警告後略過。
4. **補上 `sortImports` 缺口：** Oxfmt 的 `sortImports` 只會排列 import **整行順序**，**不會**排序大括號 `{ ... }` 裡面的具名項目。建議在 `.oxlintrc.json` 開啟 Oxlint 內建的 ESLint 核心 `sort-imports` 規則並設定 `ignoreDeclarationSort: true`：
   ```json
   {
     "rules": {
       "sort-imports": ["error", { "ignoreDeclarationSort": true, "ignoreCase": true }]
     }
   }
   ```
5. **用正確順序執行 CI（Next.js 必看）：** 在跑型別感知 Oxlint 之前，務必先執行 `next typegen` 產生型別，否則圖片匯入會缺少型別定義並跳出假的 `no-unsafe-assignment` 錯誤（evolved.io 實測遇過 5 筆）：
   ```bash
   npx oxfmt --check
   npx next typegen
   npx oxlint .
   npx tsc --noEmit
   ```

*（設定檔名稱：Oxlint 讀取 `.oxlintrc.json` 或 `oxlint.config.ts`；Oxfmt 讀取 `.oxfmtrc.json`、`.oxfmtrc.jsonc` 或 `oxfmt.config.ts`。）*

---

## 7. 動手前的誠實提醒與限制

沒有任何遷移是零成本的，切換前請留意以下六個實際踩雷點：

1. **`printWidth` 預設值不同：** Oxfmt 預設為 **`100`**，Prettier 預設為 **`80`**。若 Prettier 沒明寫該值，`oxfmt --migrate=prettier` 會自動寫入 `"printWidth": 80`；建議檢查後再格式化全站，避免 diff 暴增。
2. **會忽略 `.prettierrc`：** Oxfmt 不會直接讀取 `.prettierrc`，也不支援任意第三方 Prettier 外掛（僅內建 4 款熱門外掛的功能）。
3. **import 排序小陷阱：** 除了前述大括號 `{ ... }` 內不排序外，evolved.io 實測發現 `@**` glob 無法匹配 `@next/mdx` 這類 scoped 套件，必須改寫為 **`@*/**`**。
4. **Oxlint JS 外掛仍屬 alpha：** 冷門的 ESLint 外掛（如 `eslint-plugin-compat`）可能暫無內建替代品。若專案重度依賴，可先讓 ESLint 與 Oxlint 並存，或等待 `typescript-eslint#12803` 搭配 TypeScript 7.1。
5. **Next.js + TS 7 錯誤訊息較原始：** 由於 CLI 模式不會改寫訊息與加上友善的 Next.js 程式碼框架，拼錯 `<Link href="/artcles">` 時會直接印出原始的 `TS2322: Type '"/artcles"' is not assignable to type 'UrlObject | RouteImpl<"/artcles">'`。
6. **TS 7 LSP 尚未載入 Next.js 編輯器外掛：** TypeScript 7 語言伺服器（`tsc --lsp`）目前不載入 `"plugins": [{ "name": "next" }]`，因此像 `export const foo = 1` 這類無效頁面匯出在編輯器內暫不會提示。VS Code 使用者可開啟 **「Disable TypeScript 7 Language Server」**，讓編輯器維持 TS 6、建置流程繼續吃 TS 7。

**那跟 Biome 比起來呢？** Biome 也是優秀的 Rust 一體化工具，但 evolved.io 與 Oxc 指出兩個從 ESLint 遷移時的關鍵差異：
- **使用真正的 TypeScript 型別系統：** Oxlint 直接呼叫 TypeScript 自家型別檢查（`tsgolint` / `tsrs`），而 Biome 是自建推論引擎（Biome v2 部落格曾指出 `noFloatingPromises` 在初步測試中捕捉到約 75% 的 `typescript-eslint` 案例）。
- **相容 ESLint 外掛生態：** Oxlint 的 JS 外掛可讓既有 ESLint 規則幾乎原封不動運作；Biome 使用自有語法樹，自訂規則必須重寫。

---

## 8. 白話名詞小辭典

| 專有名詞 / 縮寫 | 白話說明 |
| :--- | :--- |
| **AST（抽象語法樹）** | 工具讀懂程式碼後建立的「文法結構樹」，用來精準理解程式語意而非死板比對文字。 |
| **Linter（`ESLint`、`Oxlint`）** | 自動化程式校對員，專門抓 bug、沒用到的變數與危險寫法。 |
| **Formatter（`Prettier`、`Oxfmt`）** | 自動化程式排版員，負責統一縮排、換行、引號與排序。 |
| **Rust / Go** | 編譯型系統語言，可直接吃滿多核心 CPU 硬體資源，速度遠勝單執行緒 JS 工具。 |
| **Oxc** | *JavaScript Oxidation Compiler*——承載 Oxlint 與 Oxfmt 的開源 Rust 工具鏈。 |
| **VoidZero** | 支援 Oxc、Vite、Vitest 與 Rolldown 的公司（現屬 Cloudflare）。 |
| **TypeScript（`tsc`）** | 為 JavaScript 加上嚴格資料型別藍圖的語言與檢查工具。 |
| **Compiler API（編譯器 API）** | 讓 `typescript-eslint` 等外掛向 TypeScript 查詢變數型別的「插槽」。TS 7.0 移除了舊的 JS 插槽。 |
| **Type-Aware Linting（型別感知檢查）** | 聰明到能跨檔案看懂變數*型別*的檢查規則（例如抓出忘記寫 `await` 的 Promise）。 |
| **`oxlint-tsgolint`** | 基於 TypeScript 7.0 的 Go 型別感知檢查後端。 |
| **`tsrs`** | 較新的 Rust 型別感知檢查後端，基於 TypeScript 7.1。 |
| **LSP（語言伺服器協定）** | 讓編輯器（VS Code、Zed、Neovim、JetBrains）即時畫紅線與存檔排版的橋樑。 |
| **CI（持續整合）** | 每次推送程式碼時自動執行 lint、排版與型別檢查的機器人流程。 |
| **`peerDependencies`** | 宣告某外掛需要搭配哪個版本主程式（如 TypeScript）的相依條件。 |
| **`next typegen`** | Next.js 指令，用來產生路由與靜態資源的型別定義檔。 |
| **LoC** | *Lines of Code*（程式碼行數），衡量專案規模的常見指標。 |
| **Monorepo** | 把多個應用程式與共用套件放在同一個大型倉庫裡，最能感受到高速工具的價值。 |

---

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES &amp; REFERENCES</span> <a href="https://evolved.io/articles/nextjs-typescript-7-oxlint-oxfmt" target="_blank" rel="noopener noreferrer">Next.js on TypeScript 7: From ESLint and Prettier to Oxlint and Oxfmt</a> · <a href="https://oxc.rs/" target="_blank" rel="noopener noreferrer">Oxc 官方網站</a> · <a href="https://oxc.rs/docs/guide/usage/linter" target="_blank" rel="noopener noreferrer">Oxlint 文件</a> · <a href="https://oxc.rs/docs/guide/usage/linter/type-aware" target="_blank" rel="noopener noreferrer">Oxlint 型別感知文件</a> · <a href="https://oxc.rs/docs/guide/usage/linter/migrate-from-eslint" target="_blank" rel="noopener noreferrer">從 ESLint 遷移</a> · <a href="https://oxc.rs/docs/guide/usage/formatter" target="_blank" rel="noopener noreferrer">Oxfmt 文件</a> · <a href="https://oxc.rs/docs/guide/usage/formatter/migrate-from-prettier" target="_blank" rel="noopener noreferrer">從 Prettier 遷移</a> · <a href="https://oxc.rs/docs/guide/usage/formatter/beyond-prettier" target="_blank" rel="noopener noreferrer">Beyond Prettier</a> · <a href="https://oxc.rs/blog/2026-07-22-type-aware-linting-stable" target="_blank" rel="noopener noreferrer">Oxlint 型別感知穩定版公告</a> · <a href="https://oxc.rs/blog/2026-11-17-faster-type-aware-linting-with-tsrs" target="_blank" rel="noopener noreferrer">Faster Type-Aware Linting with tsrs</a> · <a href="https://github.com/oxc-project/oxc" target="_blank" rel="noopener noreferrer">oxc-project/oxc</a> · <a href="https://github.com/oxc-project/tsgolint" target="_blank" rel="noopener noreferrer">oxc-project/tsgolint</a> · <a href="https://github.com/oxc-project/bench-linter" target="_blank" rel="noopener noreferrer">bench-linter</a> · <a href="https://github.com/oxc-project/bench-formatter" target="_blank" rel="noopener noreferrer">bench-formatter</a> · <a href="https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/" target="_blank" rel="noopener noreferrer">Announcing TypeScript 7.0</a> · <a href="https://nextjs.org/docs/app/api-reference/config/typescript" target="_blank" rel="noopener noreferrer">Next.js TypeScript 文件</a> · <a href="https://nextjs.org/docs/app/api-reference/config/next-config-js/useTypeScriptCli" target="_blank" rel="noopener noreferrer">Next.js useTypeScriptCli</a> · <a href="https://github.com/typescript-eslint/typescript-eslint/pull/12803" target="_blank" rel="noopener noreferrer">typescript-eslint PR #12803</a> · <a href="https://biomejs.dev/blog/biome-v2/" target="_blank" rel="noopener noreferrer">Biome v2 部落格</a> — 以上所有權威連結均於 2026 年 12 月 22 日驗證 HTTP 200。</p>
