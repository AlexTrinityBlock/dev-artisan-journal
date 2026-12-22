---
title: "Oxlint 与 Oxfmt 从零看懂：取代 ESLint 与 Prettier，迎接 Next.js + TypeScript 7 时代"
description: "从零懂 Oxlint 与 Oxfmt：用生活比喻看懂它们如何取代 ESLint 与 Prettier，含 Next.js 迁移步骤、基准与限制。"
pubDate: 2026-12-22T15:50:00+01:00
category: "Developer Tools"
featured: false
author: "Alex Trinity"
readTime: "8 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "编辑主视觉图，展示 Oxc、Oxlint、Oxfmt 与 TypeScript 7 在现代 Next.js 工作流中取代 ESLint 与 Prettier"
tags: ["Oxlint", "Oxfmt", "Oxc", "TypeScript 7", "Next.js", "ESLint", "Prettier", "Rust", "开发工具"]
keywords: ["Oxlint", "Oxfmt", "Oxc", "JavaScript Oxidation Compiler", "TypeScript 7", "tsgo", "oxlint-tsgolint", "tsrs", "取代 ESLint", "取代 Prettier", "Next.js TypeScript 7 迁移", "类型感知检查", "VoidZero", "Rust 前端工具", "sortImports", "printWidth", "next typegen", "typescript-eslint", "Biome 对比", "前端开发工具"]
---

# Oxlint 与 Oxfmt 从零看懂：取代 ESLint 与 Prettier，迎接 Next.js + TypeScript 7 时代

如果你曾经为了提交一个小小的修改，却得等好几秒让代码检查跑完，你肯定遇过传统 JavaScript 工具链的速度瓶颈。**Oxlint** 与 **Oxfmt** 是新一代的高速替代工具，用来接手 **ESLint** 与 **Prettier** 的工作——也就是开发者每天依赖的“抓虫工具”与“排版工具”。它们隶属 **Oxc**（*JavaScript Oxidation Compiler*）项目，以 **Rust** 编写，不仅快上一个量级，还能顺利衔接 **TypeScript 7**。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCE</span> 本文改写并延伸自 Dennis Gaidel 的实战迁移报告 <a href="https://evolved.io/articles/nextjs-typescript-7-oxlint-oxfmt" target="_blank" rel="noopener noreferrer">Next.js on TypeScript 7: From ESLint and Prettier to Oxlint and Oxfmt</a>（2026 年 11 月 9 日发布），并结合 <a href="https://oxc.rs/" target="_blank" rel="noopener noreferrer">Oxc 官方网站（oxc.rs）</a> 与 <a href="https://github.com/oxc-project/oxc" target="_blank" rel="noopener noreferrer">oxc-project/oxc</a> 仓库文档 — 所有原文链接均于 2026 年 12 月 22 日验证 HTTP 200。</p>

---

## 1. 用生活比喻秒懂：校对员、排版员与严格的审稿官

你完全不需要懂编译器原理，也能明白这几个工具的分工。想象一间杂志编辑部准备出刊，每篇文章在上线前都要经过三位专家检查：

- **Oxlint（取代 ESLint）＝ 校对员。** 它负责揪出真正的逻辑错误：没用到的变量、忘记加的 `await`、永远不会执行的代码，或是可能在用户端引发崩溃的危险写法。
- **Oxfmt（取代 Prettier）＝ 排版员。** 它不评判你的逻辑对错，只负责把缩进、换行、引号、import 顺序与 Tailwind CSS 类名排得整整齐齐，让整个团队写出来的代码像是出自同一人之手。
- **TypeScript 7（`tsc`）＝ 严格的事实核查官。** 它核对每一笔数据是否符合约定的蓝图，确保你不会把一段文字塞给预期接收数字的函数，也不会把链接指到根本不存在的页面。

<figure class="mfig"><img src="/images/oxlint-oxfmt-guide/fig01-proofreader-typesetter.zh-hans.svg" alt="单色信息图表，比较 Oxlint（校对员）、Oxfmt（排版员）与 TypeScript 7（事实核查官）在现代网页开发工作流中的分工" width="960" height="460" loading="eager" decoding="async" /><figcaption>图 01 // 把现代 JavaScript 项目想象成新闻编辑部：Oxlint（校对员）抓逻辑错误、Oxfmt（排版员）统一版面风格，TypeScript 7（核查官）负责跨文件核对数据类型。</figcaption></figure>

十多年来，**ESLint** 与 **Prettier** 靠着 JavaScript 在 Node.js 上运行，生态非常丰富，但在大型项目里却因为多半只能使用单一 CPU 核心而显得迟缓。**Oxlint** 与 **Oxfmt** 来自 **Oxc**（MIT 许可，截至 2026 年 12 月 22 日约 23,974 GitHub stars），整套工具以编译型系统语言 **Rust** 编写，可以直接调用多核心 CPU。（“oxidation”氧化正是产生铁锈 *rust* 的化学过程。）Oxc 背后由 **VoidZero**（现为 Cloudflare 旗下团队，也是 Vite、Vitest 与 Rolldown 的推手）支持。

---

## 2. 为什么现在要迁移？TypeScript 7 的转折点

即使 ESLint 与 Prettier 在小型网站上感觉“还够快”，**TypeScript 7.0** 仍改变了整个局势。微软用 **Go** 语言将 TypeScript 编译器整个重写（先前代号 `tsgo`），在 VS Code、Playwright 等大型项目上跑出 **7.7 倍至 11.9 倍**的速度提升。

<figure class="mfig"><img src="/images/oxlint-oxfmt-guide/official-evolved-hero.avif" alt="evolved.io 文章的等距输送带插图，描绘项目在 TypeScript 7 上从 ESLint 与 Prettier 迁移至 Oxlint 与 Oxfmt 的流程" width="1200" height="630" loading="lazy" decoding="async" /><figcaption>图 02 // evolved.io 原文主视觉的等距输送带插图，呈现项目从 ESLint 与 Prettier 切换至 Oxlint 与 Oxfmt 并衔接 TypeScript 7 的迁移脉络。来源：<a href="https://evolved.io/articles/nextjs-typescript-7-oxlint-oxfmt" target="_blank" rel="noopener noreferrer">evolved.io</a>。</figcaption></figure>

但这次升级有一个重大断层：**TypeScript 7.0 并未内置旧的 JavaScript 编译器 API。** 过去依赖这个 JavaScript 插槽的外部工具——最知名的就是 **`typescript-eslint`**——无法直接在 TypeScript 7.0 上运行。截至 `typescript-eslint 8.72.2`，其 `peerDependencies` 仍将 TypeScript 限制在 `>=4.8.4 <6.1.0`。虽然开启中的 PR [`typescript-eslint#12803`](https://github.com/typescript-eslint/typescript-eslint/pull/12803) 正为 TypeScript 7.1（自 2026 年 10 月 20 日进入 beta）开发实验性 IPC 后端，但依赖 `@typescript-eslint/utils` 的插件（如 `@eslint-react/eslint-plugin`）目前仍被卡住。

| 升级路线 | 保留的好处 | 需要付出的代价 |
| :--- | :--- | :--- |
| **1. 停留在 TypeScript 6** | ESLint、Prettier 与 Next.js 编辑器插件全部照常运行。 | 完全享不到 TypeScript 7 的加速。 |
| **2. 并存 TS 6 + TS 7**（`@typescript/typescript6` 别名） | ESLint 与 Prettier 可继续执行，避免依赖冲突。 | 需要维护两套编译器，且 `next build` 会退回使用 `tsc6`。 |
| **3. TS 7 + Oxlint + Oxfmt** | 完整获得原生加速，并在 TS 7 上继续跑类型感知检查。 | 需要迁移配置文件，并替换仅支持 ESLint 的插件。 |

**Oxlint** 之所以能直接解套，是因为它改用原生的类型感知后端：

- **`oxlint-tsgolint`**（以 Go 开发、奠基于 TypeScript 7.0）：根据目前 Oxc 官方文档，已支持 `typescript-eslint` 62 条类型感知规则中的 **60 条**。*（evolved.io 文章引用 2026 年 7 月公告时，当时数据为 61 条中的 59 条。）*
- **`tsrs`**（较新的 Rust 后端、奠基于 TypeScript 7.1，2026 年 11 月 17 日公告）：只要安装并加上 `--type-aware`，Oxlint 就会自动切换使用。

<figure class="mfig"><img src="/images/oxlint-oxfmt-guide/official-ts7-speedup.avif" alt="微软官方 TypeScript 7.0 加速基准图表，比较多个大型项目的编译时间" width="1200" height="602" loading="lazy" decoding="async" /><figcaption>图 03 // 微软官方 TypeScript 7.0 速度基准，在 VS Code 与 Playwright 等大型项目上达成 7.7x–11.9x 加速。来源：<a href="https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/" target="_blank" rel="noopener noreferrer">Announcing TypeScript 7.0</a>。</figcaption></figure>

<figure class="mfig"><img src="/images/oxlint-oxfmt-guide/official-ts7-memory.avif" alt="微软官方 TypeScript 7.0 内存用量基准图表，比较 Go 原生版与 TypeScript 6 的 RAM 消耗" width="1200" height="602" loading="lazy" decoding="async" /><figcaption>图 04 // 微软官方 TypeScript 7.0 内存使用量对比，显示原生 Go 执行较旧版 JavaScript 编译器大幅降低负担。来源：<a href="https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/" target="_blank" rel="noopener noreferrer">Announcing TypeScript 7.0</a>。</figcaption></figure>

---

## 3. Oxlint 做了哪些事？（不再需要庞大的 `node_modules`）

传统 ESLint 环境往往要装十几个独立包，才能同时检查 React、Next.js、TypeScript、无障碍与循环引用。**Oxlint** 直接把最常用的插件家族内置进核心：

- **内置插件：** `eslint`、`typescript`、`react`、`nextjs`、`jsx-a11y`、`unicorn`、`promise`、`import`、`jest` 与 `vitest`。
- **默认“正确性优先”：** 开箱即专注抓出明显错误、不安全或无意义的代码（`correctness`），不会用大量排版噪声淹没新手。团队也能视需要开启 `suspicious`、`pedantic`、`perf`、`style`、`restriction` 与 `nursery` 分类。
- **支持文件类型：** `.js`、`.mjs`、`.cjs`、`.ts`、`.mts`、`.cts`、`.jsx`、`.tsx`，以及 `.vue`、`.svelte`、`.astro` 中的 `<script>` 区块。
- **跨文件分析：** 内置项目级模块依赖图，处理 `import/no-cycle` 这类规则不再拖垮性能。
- **选配 `--type-check`：** 可在 lint 时一并回报 TypeScript 类型错误（仅针对 Oxlint 检查到的文件；完整项目检查仍建议保留 `tsc --noEmit`）。
- **渐进式导入：** 大型项目可安装 `eslint-plugin-oxlint` 关闭重叠的 ESLint 规则，让两者并存、逐步迁移。
- **自定义 JS 插件（alpha）：** 通过 `@oxlint/plugins` 可运行兼容 ESLint 的 JavaScript 插件。evolved.io 作者便以几乎未改动的逻辑迁入自定义规则 `match-exported`。

---

## 4. Oxfmt 做了哪些事？（高度兼容 Prettier，常用功能开箱即用）

**Oxfmt** 主打极速且无痛的排版体验。在 Oxc 的真实世界一致性测试集（涵盖 Vue、Angular、Svelte、Astro、HTML、CSS、Markdown、YAML 等）中，**约 96% 的文件输出与 Prettier 完全一致**，而其余超过 300 个差异案例都在 *Beyond Prettier* 文档中公开记录。

为什么不强求 100%？因为 Oxfmt 仅在能提升**正确性**（例如避免 Prettier 弄丢 Angular i18n 翻译、在 `semi: false` 下破坏 Vue 事件处理器，或把 CSS linter 的禁用注释移错行）或**一致性**（如 Vitest `.concurrent` 测试排版、`this.sql` 与 `db.sql`、CSS `-apple-system` 字体列表与 `@layer` 清单）时才选择偏离。

同时，过去需要额外安装插件的功能，Oxfmt 直接内置：

- **`sortImports`：** 内置 import 行排序。
- **`sortTailwindcss`：** 内置 Tailwind CSS 类名排序。
- **`package.json` 字段排序**开箱即用。
- **内嵌语法排版：** 支持 CSS-in-JS、GraphQL、HTML 模板字符串与 Markdown 代码块。
- **广泛语言支持：** 原生支持 TOML、YAML、JSON/JSONC/JSON5、HTML、Angular、Vue、Svelte、CSS/SCSS/Less、Markdown、MDX、GraphQL、Ember 与 Handlebars。
- **编辑器与 CI 集成：** 通过 `oxfmt --lsp` 在 VS Code、Zed、JetBrains、Neovim 中保存即排版；CI 使用 `oxfmt --check` 检查。

---

## 5. 基准测试：小型实战项目 vs. 官方大型数据

谈速度一定要看清楚**测试样本**。我们把 **evolved.io 的小型项目实测**与**官方大型基准测试**严格分开呈现，避免误导。

### A. 小型实战项目（evolved.io 迁移实测）

Dennis Gaidel 在配备 **M1 Pro 的 MacBook Pro**（Node.js `24.21.0`）上测试自己的 Next.js `16.4.5` 网站（**72 个文件、约 4,300 行 TypeScript**）。所有时间皆直接从 `node_modules/.bin` 执行（排除 `npx` 启动开销），取 **7 次运行的中位数**。

- **迁移前：** TypeScript `6.0.3`、ESLint `10.11`、Prettier `3.9.9`
- **迁移后：** TypeScript `7.0.2`、Oxlint `1.93.0`、Oxfmt `0.78.0`

| 检查项目 / 指标 | 迁移前（TS 6 / ESLint / Prettier） | 迁移后（TS 7 / Oxlint / Oxfmt） | 差异 |
| :--- | :--- | :--- | :--- |
| `tsc --noEmit`（无增量缓存） | `1.43 s` | `0.20 s` | **快 7.2 倍** |
| `tsc --noEmit`（有增量缓存） | `0.98 s` | `0.16 s` | **快 6.1 倍** |
| Lint（**不含**类型感知规则） | `2.67 s` | `0.16 s` | **快 17 倍** |
| Lint（**含**类型感知规则） | *原本无此项目* | `0.33 s` | 较旧版无类型 lint **快约 8 倍** |
| 整站排版检查 | `1.43 s` | `0.24 s` | **快 6 倍** |
| `next build` 中的 TypeScript 步骤 | `1.1–1.8 s` | `0.27–0.36 s` | **快约 4–5 倍** |
| `package-lock.json` 总包数 | `525` | `391` | **−134 个包** |
| 直接 devDependencies 变更 | 移除 **15** 个 | 新增 **4** 个（`oxlint`、`oxlint-tsgolint`、`oxfmt`、`@oxlint/plugins`） | **−11 个直接依赖** |

<figure class="mfig"><img src="/images/oxlint-oxfmt-guide/fig02-evolved-migration-bench.zh-hans.svg" alt="水平条形图呈现 evolved.io Next.js 16 项目从 TypeScript 6、ESLint 与 Prettier 迁移至 TypeScript 7、Oxlint 与 Oxfmt 前后的运行时间对比" width="960" height="460" loading="lazy" decoding="async" /><figcaption>图 05 // evolved.io 小型项目实测（M1 Pro，7 次中位数，72 文件约 4,300 行 TS）。即使在小型网站上，加上类型感知规则后的 Oxlint 仍比旧版无类型 ESLint 快约 8 倍，并从 <code>package-lock.json</code> 减掉 134 个包。</figcaption></figure>

> **务实观点：** 在 4,300 行的网站上，每个命令省下 1–2 秒在*百分比*上很惊人，但体感差距不算巨大；真正能把 CI 从好几分钟压回几秒钟的，是大型应用与 Monorepo。

### B. 官方大型基准测试（独立来源）

- **TypeScript 7.0（微软官方）：** 在 VS Code 与 Playwright 等大型项目上快 **7.7 倍至 11.9 倍**。
- **Oxlint vs. ESLint（Oxc 官方 `bench-linter`）：** 依 CPU 核心数不同快 **50 倍至 100 倍**，且比 Biome **快约 2 倍**。
- **Oxlint 类型感知（`oxlint-tsgolint`）vs. ESLint + `typescript-eslint`（evolved.io 引述 Oxc 团队报告）：** 快 **12 倍至 18 倍**。
- **Oxfmt vs. Prettier（Oxc 官方文档）：** 官方 `formatter.md` 标示约 **30 倍**、`benchmarks.md` 标示 **35 倍**；并比 Biome **快 2 倍至 3 倍**（`bench-formatter`）。实际倍率取决于测试语料与硬件。

---

## 6. Next.js + TypeScript 7 实战迁移五步骤

把一般的 Next.js 项目搬过去只需五步：

1. **将 TypeScript 升级至 v7：** 安装 `typescript@^7`。Next.js `16.4+` 会通过实验性的 `useTypeScriptCli` 自动调用项目内的 `tsc` CLI，无需额外配置，且仍会检查 `.next/types`，断链一样会让构建失败。
2. **安装开发依赖包：** 加入 `oxlint`、`oxlint-tsgolint` 与 `oxfmt`（若有自定义 JS 规则再加 `@oxlint/plugins`）。
3. **自动转换既有配置文件：**
   ```bash
   npx @oxlint/migrate eslint.config.mjs
   npx oxfmt --migrate=prettier
   ```
   在 evolved.io 的项目里，`@oxlint/migrate` 成功转换了 **332 条规则**，并跳过 **23 条**且清楚列出原因（例如 `dot-notation` 需改用类型感知规则）。`oxfmt --migrate=prettier` 则自动映射 4 款常见插件（含 `prettier-plugin-tailwindcss`），其余则发出警告后跳过。
4. **补上 `sortImports` 缺口：** Oxfmt 的 `sortImports` 只会排列 import **整行顺序**，**不会**排序大括号 `{ ... }` 里面的具名项目。建议在 `.oxlintrc.json` 开启 Oxlint 内置的 ESLint 核心 `sort-imports` 规则并设置 `ignoreDeclarationSort: true`：
   ```json
   {
     "rules": {
       "sort-imports": ["error", { "ignoreDeclarationSort": true, "ignoreCase": true }]
     }
   }
   ```
5. **用正确顺序执行 CI（Next.js 必看）：** 在跑类型感知 Oxlint 之前，务必先执行 `next typegen` 生成类型，否则图片导入会缺少类型定义并跳出假的 `no-unsafe-assignment` 错误（evolved.io 实测遇过 5 笔）：
   ```bash
   npx oxfmt --check
   npx next typegen
   npx oxlint .
   npx tsc --noEmit
   ```

*（配置文件名：Oxlint 读取 `.oxlintrc.json` 或 `oxlint.config.ts`；Oxfmt 读取 `.oxfmtrc.json`、`.oxfmtrc.jsonc` 或 `oxfmt.config.ts`。）*

---

## 7. 动手前的诚实提醒与限制

没有任何迁移是零成本的，切换前请留意以下六个实际踩坑点：

1. **`printWidth` 默认值不同：** Oxfmt 默认为 **`100`**，Prettier 默认为 **`80`**。若 Prettier 没明写该值，`oxfmt --migrate=prettier` 会自动写入 `"printWidth": 80`；建议检查后再格式化全站，避免 diff 暴增。
2. **会忽略 `.prettierrc`：** Oxfmt 不会直接读取 `.prettierrc`，也不支持任意第三方 Prettier 插件（仅内置 4 款热门插件的功能）。
3. **import 排序小陷阱：** 除了前述大括号 `{ ... }` 内不排序外，evolved.io 实测发现 `@**` glob 无法匹配 `@next/mdx` 这类 scoped 包，必须改写为 **`@*/**`**。
4. **Oxlint JS 插件仍属 alpha：** 冷门的 ESLint 插件（如 `eslint-plugin-compat`）可能暂无内置替代品。若项目重度依赖，可先让 ESLint 与 Oxlint 并存，或等待 `typescript-eslint#12803` 搭配 TypeScript 7.1。
5. **Next.js + TS 7 错误信息较原始：** 由于 CLI 模式不会改写信息与加上友好的 Next.js 代码框架，拼错 `<Link href="/artcles">` 时会直接打印原始的 `TS2322: Type '"/artcles"' is not assignable to type 'UrlObject | RouteImpl<"/artcles">'`。
6. **TS 7 LSP 尚未加载 Next.js 编辑器插件：** TypeScript 7 语言服务器（`tsc --lsp`）目前不加载 `"plugins": [{ "name": "next" }]`，因此像 `export const foo = 1` 这类无效页面导出在编辑器内暂不会提示。VS Code 用户可开启 **“Disable TypeScript 7 Language Server”**，让编辑器维持 TS 6、构建流程继续吃 TS 7。

**那跟 Biome 比起来呢？** Biome 也是优秀的 Rust 一体化工具，但 evolved.io 与 Oxc 指出两个从 ESLint 迁移时的关键差异：
- **使用真正的 TypeScript 类型系统：** Oxlint 直接调用 TypeScript 自家类型检查（`tsgolint` / `tsrs`），而 Biome 是自建推断引擎（Biome v2 博客曾指出 `noFloatingPromises` 在初步测试中捕捉到约 75% 的 `typescript-eslint` 案例）。
- **兼容 ESLint 插件生态：** Oxlint 的 JS 插件可让既有 ESLint 规则几乎原封不动运行；Biome 使用自有语法树，自定义规则必须重写。

---

## 8. 白话名词小词典

| 专有名词 / 缩写 | 白话说明 |
| :--- | :--- |
| **AST（抽象语法树）** | 工具读懂代码后建立的“文法结构树”，用来精准理解程序语义而非死板比对文字。 |
| **Linter（`ESLint`、`Oxlint`）** | 自动化代码校对员，专门抓 bug、没用到的变量与危险写法。 |
| **Formatter（`Prettier`、`Oxfmt`）** | 自动化代码排版员，负责统一缩进、换行、引号与排序。 |
| **Rust / Go** | 编译型系统语言，可直接吃满多核心 CPU 硬件资源，速度远胜单线程 JS 工具。 |
| **Oxc** | *JavaScript Oxidation Compiler*——承载 Oxlint 与 Oxfmt 的开源 Rust 工具链。 |
| **VoidZero** | 支持 Oxc、Vite、Vitest 与 Rolldown 的公司（现属 Cloudflare）。 |
| **TypeScript（`tsc`）** | 为 JavaScript 加上严格数据类型蓝图的语言与检查工具。 |
| **Compiler API（编译器 API）** | 让 `typescript-eslint` 等插件向 TypeScript 查询变量类型的“插槽”。TS 7.0 移除了旧的 JS 插槽。 |
| **Type-Aware Linting（类型感知检查）** | 聪明到能跨文件看懂变量*类型*的检查规则（例如抓出忘记写 `await` 的 Promise）。 |
| **`oxlint-tsgolint`** | 基于 TypeScript 7.0 的 Go 类型感知检查后端。 |
| **`tsrs`** | 较新的 Rust 类型感知检查后端，基于 TypeScript 7.1。 |
| **LSP（语言服务器协议）** | 让编辑器（VS Code、Zed、Neovim、JetBrains）实时画红线与保存排版的桥梁。 |
| **CI（持续集成）** | 每次推送代码时自动执行 lint、排版与类型检查的机器人流程。 |
| **`peerDependencies`** | 声明某插件需要搭配哪个版本主程序（如 TypeScript）的依赖条件。 |
| **`next typegen`** | Next.js 命令，用来生成路由与静态资源的类型定义文件。 |
| **LoC** | *Lines of Code*（代码行数），衡量项目规模的常见指标。 |
| **Monorepo** | 把多个应用与共享包放在同一个大型仓库里，最能感受到高速工具的价值。 |

---

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES &amp; REFERENCES</span> <a href="https://evolved.io/articles/nextjs-typescript-7-oxlint-oxfmt" target="_blank" rel="noopener noreferrer">Next.js on TypeScript 7: From ESLint and Prettier to Oxlint and Oxfmt</a> · <a href="https://oxc.rs/" target="_blank" rel="noopener noreferrer">Oxc 官方网站</a> · <a href="https://oxc.rs/docs/guide/usage/linter" target="_blank" rel="noopener noreferrer">Oxlint 文档</a> · <a href="https://oxc.rs/docs/guide/usage/linter/type-aware" target="_blank" rel="noopener noreferrer">Oxlint 类型感知文档</a> · <a href="https://oxc.rs/docs/guide/usage/linter/migrate-from-eslint" target="_blank" rel="noopener noreferrer">从 ESLint 迁移</a> · <a href="https://oxc.rs/docs/guide/usage/formatter" target="_blank" rel="noopener noreferrer">Oxfmt 文档</a> · <a href="https://oxc.rs/docs/guide/usage/formatter/migrate-from-prettier" target="_blank" rel="noopener noreferrer">从 Prettier 迁移</a> · <a href="https://oxc.rs/docs/guide/usage/formatter/beyond-prettier" target="_blank" rel="noopener noreferrer">Beyond Prettier</a> · <a href="https://oxc.rs/blog/2026-07-22-type-aware-linting-stable" target="_blank" rel="noopener noreferrer">Oxlint 类型感知稳定版公告</a> · <a href="https://oxc.rs/blog/2026-11-17-faster-type-aware-linting-with-tsrs" target="_blank" rel="noopener noreferrer">Faster Type-Aware Linting with tsrs</a> · <a href="https://github.com/oxc-project/oxc" target="_blank" rel="noopener noreferrer">oxc-project/oxc</a> · <a href="https://github.com/oxc-project/tsgolint" target="_blank" rel="noopener noreferrer">oxc-project/tsgolint</a> · <a href="https://github.com/oxc-project/bench-linter" target="_blank" rel="noopener noreferrer">bench-linter</a> · <a href="https://github.com/oxc-project/bench-formatter" target="_blank" rel="noopener noreferrer">bench-formatter</a> · <a href="https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/" target="_blank" rel="noopener noreferrer">Announcing TypeScript 7.0</a> · <a href="https://nextjs.org/docs/app/api-reference/config/typescript" target="_blank" rel="noopener noreferrer">Next.js TypeScript 文档</a> · <a href="https://nextjs.org/docs/app/api-reference/config/next-config-js/useTypeScriptCli" target="_blank" rel="noopener noreferrer">Next.js useTypeScriptCli</a> · <a href="https://github.com/typescript-eslint/typescript-eslint/pull/12803" target="_blank" rel="noopener noreferrer">typescript-eslint PR #12803</a> · <a href="https://biomejs.dev/blog/biome-v2/" target="_blank" rel="noopener noreferrer">Biome v2 博客</a> — 以上所有权威链接均于 2026 年 12 月 22 日验证 HTTP 200。</p>
