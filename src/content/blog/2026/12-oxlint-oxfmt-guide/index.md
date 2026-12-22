---
title: "Oxlint & Oxfmt Explained for Everyone: From ESLint and Prettier to a Faster Next.js + TypeScript 7 Stack"
description: "Oxlint and Oxfmt explained simply: why TypeScript 7 breaks ESLint, everyday analogies, Next.js migration steps, real benchmarks, and key caveats."
pubDate: 2026-12-22T15:50:00+01:00
category: "Developer Tools"
featured: false
author: "Alex Trinity"
readTime: "8 min read"
cardImage: "./cover.webp"
cardImageAlt: "Editorial artwork showcasing Oxc, Oxlint, Oxfmt, and TypeScript 7 replacing ESLint and Prettier in a modern Next.js workflow"
tags: ["Oxlint", "Oxfmt", "Oxc", "TypeScript 7", "Next.js", "ESLint", "Prettier", "Rust", "Developer Tools"]
keywords: ["Oxlint", "Oxfmt", "Oxc", "JavaScript Oxidation Compiler", "TypeScript 7", "tsgo", "oxlint-tsgolint", "tsrs", "ESLint replacement", "Prettier replacement", "Next.js TypeScript 7 migration", "type-aware linting", "VoidZero", "Rust JavaScript tooling", "sortImports", "printWidth", "next typegen", "typescript-eslint", "Biome vs Oxc", "web development tools"]
---

# Oxlint & Oxfmt Explained for Everyone: From ESLint and Prettier to a Faster Next.js + TypeScript 7 Stack

If you have ever waited several seconds for a code check to finish before committing a tiny fix, you have already met the classic JavaScript tooling bottleneck. **Oxlint** and **Oxfmt** are fast, modern replacements for **ESLint** and **Prettier**—the two everyday tools web developers rely on to catch bugs and keep code tidy. Built in **Rust** as part of the **Oxc** (*JavaScript Oxidation Compiler*) project, they do the same jobs dramatically faster while preparing projects for **TypeScript 7**.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCE</span> Based on Dennis Gaidel's migration report <a href="https://evolved.io/articles/nextjs-typescript-7-oxlint-oxfmt" target="_blank" rel="noopener noreferrer">Next.js on TypeScript 7: From ESLint and Prettier to Oxlint and Oxfmt</a> (published November 9, 2026), alongside official documentation from <a href="https://oxc.rs/" target="_blank" rel="noopener noreferrer">Oxc (oxc.rs)</a> and the <a href="https://github.com/oxc-project/oxc" target="_blank" rel="noopener noreferrer">oxc-project/oxc</a> repository — all URLs verified HTTP 200 on December 22, 2026.</p>

---

## 1. The Everyday Analogy: Proofreader, Typesetter, and Fact-Checker

You do not need to memorize compiler theory to understand what these tools do. Imagine a newsroom getting a magazine ready to print. Three specialists check every article before it goes out the door:

- **Oxlint (replacing ESLint) = The Proofreader.** It reads your code looking for real mistakes: unused variables, forgotten `await` keywords, unreachable logic, or risky patterns that could crash your app for real users.
- **Oxfmt (replacing Prettier) = The Typesetter.** It does not judge whether your logic is right or wrong. Instead, it neatly arranges indentation, line breaks, quotes, import order, and Tailwind CSS classes so every file looks like it was written by the same team.
- **TypeScript 7 (`tsc`) = The Strict Fact-Checker.** It verifies that every piece of data matches its promised blueprint—making sure you never hand a text string to a function expecting a number or point a link at a route that does not exist.

<figure class="mfig"><img src="/images/oxlint-oxfmt-guide/fig01-proofreader-typesetter.svg" alt="Monochrome editorial diagram comparing Oxlint as a proofreader, Oxfmt as a typesetter, and TypeScript 7 as a strict fact-checker in a web development workflow" width="960" height="460" loading="eager" decoding="async" /><figcaption>FIG 01 // Think of a modern JavaScript codebase like a newsroom: Oxlint (proofreader) catches logic bugs, Oxfmt (typesetter) unifies layout and style, and TypeScript 7 (fact-checker) verifies data types across files.</figcaption></figure>

For more than a decade, **ESLint** and **Prettier** handled the first two jobs—written in JavaScript running on Node.js. That made them flexible and popular, but relatively slow on large projects because they parse code largely on a single CPU thread. **Oxlint** and **Oxfmt** come from **Oxc** (MIT license, ~23,974 GitHub stars as of December 22, 2026), a suite of JavaScript and TypeScript tools written in **Rust**—a compiled systems language that uses multiple CPU cores directly. (The name "oxidation" is a playful nod to the chemical process that creates *rust*.) Oxc is backed by **VoidZero**, now part of Cloudflare, the team behind Vite, Vitest, and Rolldown.

---

## 2. Why Migrate Now? The TypeScript 7 Turning Point

Even if ESLint and Prettier felt "fast enough" on a small website, **TypeScript 7.0** changed the equation. Microsoft rewrote the TypeScript compiler natively in **Go** (formerly nicknamed `tsgo`), delivering **7.7x to 11.9x faster** type checking on large projects such as VS Code and Playwright.

<figure class="mfig"><img src="/images/oxlint-oxfmt-guide/official-evolved-hero.avif" alt="Isometric conveyor-belt illustration from the evolved.io article depicting the migration pipeline from ESLint and Prettier to Oxlint and Oxfmt on TypeScript 7" width="1200" height="630" loading="lazy" decoding="async" /><figcaption>FIG 02 // Isometric conveyor-belt hero illustration from the original evolved.io migration report depicting the shift from ESLint and Prettier to Oxlint and Oxfmt on TypeScript 7. Source: <a href="https://evolved.io/articles/nextjs-typescript-7-oxlint-oxfmt" target="_blank" rel="noopener noreferrer">evolved.io</a>.</figcaption></figure>

There is one big catch: **TypeScript 7.0 shipped without the old JavaScript compiler API.** Tools that plugged into that JavaScript socket—most famously **`typescript-eslint`**—cannot run directly on TypeScript 7.0. As of `typescript-eslint 8.72.2`, its `peerDependencies` still restrict TypeScript to `>=4.8.4 <6.1.0`. While open PR [`typescript-eslint#12803`](https://github.com/typescript-eslint/typescript-eslint/pull/12803) works toward experimental IPC support for TypeScript 7.1 (in beta since October 20, 2026), plugins built on `@typescript-eslint/utils` (such as `@eslint-react/eslint-plugin`) face the same block today.

| Upgrade Path | What You Keep | What You Give Up |
| :--- | :--- | :--- |
| **1. Stay on TypeScript 6** | ESLint, Prettier, and Next.js editor plugin all keep working. | Zero TypeScript 7 speedup. |
| **2. Side-by-side TS 6 + TS 7** (`@typescript/typescript6` alias) | ESLint and Prettier continue running without peer dependency conflicts. | Two compilers to maintain, and `next build` falls back to `tsc6`. |
| **3. TS 7 + Oxlint + Oxfmt** | Full native speedup plus type-aware lint rules running directly on TS 7. | Requires migrating configs and replacing ESLint-only plugins. |

In short, **Oxlint** solves the TypeScript 7 gap because it talks to native type-aware backends directly:

- **`oxlint-tsgolint`** (Go backend built on TypeScript 7.0): supports **60 of the 62** type-aware rules from `typescript-eslint` according to current official Oxc docs. *(When evolved.io cited the earlier July 2026 announcement, it reported 59 of 61 rules.)*
- **`tsrs`** (newer Rust backend built on TypeScript 7.1, announced November 17, 2026): automatically picked up by Oxlint when installed alongside `--type-aware`.

<figure class="mfig"><img src="/images/oxlint-oxfmt-guide/official-ts7-speedup.avif" alt="Official Microsoft TypeScript 7.0 speedup benchmark chart comparing compilation times across large repositories" width="1200" height="602" loading="lazy" decoding="async" /><figcaption>FIG 03 // Official Microsoft TypeScript 7.0 speedup benchmarks showing 7.7x–11.9x faster full checks on large real-world projects like VS Code and Playwright. Source: <a href="https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/" target="_blank" rel="noopener noreferrer">Announcing TypeScript 7.0</a>.</figcaption></figure>

<figure class="mfig"><img src="/images/oxlint-oxfmt-guide/official-ts7-memory.avif" alt="Official Microsoft TypeScript 7.0 memory usage benchmark chart showing reduced RAM consumption compared to TypeScript 6" width="1200" height="602" loading="lazy" decoding="async" /><figcaption>FIG 04 // Official Microsoft TypeScript 7.0 memory usage chart comparing native Go execution against the previous JavaScript compiler. Source: <a href="https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/" target="_blank" rel="noopener noreferrer">Announcing TypeScript 7.0</a>.</figcaption></figure>

---

## 3. What Oxlint Does (Without the Giant `node_modules` Tree)

Traditional ESLint setups often require installing a dozen separate plugin packages just to lint React, Next.js, TypeScript, accessibility, and import cycles. **Oxlint** bundles the most common plugin families natively:

- **Built-in plugins:** `eslint`, `typescript`, `react`, `nextjs`, `jsx-a11y`, `unicorn`, `promise`, `import`, `jest`, and `vitest`.
- **Correctness-first defaults:** Out of the box, it focuses on flagging code that is outright wrong, unsafe, or useless (`correctness`) without burying beginners in stylistic nitpicks. You can opt into `suspicious`, `pedantic`, `perf`, `style`, `restriction`, and `nursery` categories as your team matures.
- **Supported files:** `.js`, `.mjs`, `.cjs`, `.ts`, `.mts`, `.cts`, `.jsx`, `.tsx`, plus `<script>` blocks inside `.vue`, `.svelte`, and `.astro`.
- **Multi-file analysis:** Checks project-wide import graphs for rules like `import/no-cycle` without ESLint's usual slowdown.
- **Optional `--type-check`:** Reports TypeScript type errors alongside lint results (only for the files Oxlint lints—keep `tsc --noEmit` for whole-project checking).
- **Gradual adoption:** Teams with huge repositories can install `eslint-plugin-oxlint` to disable overlapping ESLint rules and migrate incrementally.
- **Custom JS plugins (alpha):** Via `@oxlint/plugins`, Oxlint can run ESLint-compatible JavaScript plugins. In the evolved.io migration, a custom `match-exported` rule carried over with almost unchanged logic.

---

## 4. What Oxfmt Does (Prettier Compatibility, Batteries Included)

**Oxfmt** focuses on making formatting effortless and blazing fast. On Oxc's real-world conformance suite (covering Vue, Angular, Svelte, Astro, HTML, CSS, Markdown, YAML, and more), **about 96% of files match Prettier's output byte-for-byte**, with over 300 intentional or tracked divergences documented publicly in *Beyond Prettier*.

Why not aim for 100%? Because Oxfmt diverges only when it improves **correctness** (for example, avoiding Prettier bugs that drop Angular i18n translations, break Vue event handlers under `semi: false`, or move CSS linter disable comments onto the wrong line) or **consistency** (such as Vitest `.concurrent` formatting, `this.sql` vs `db.sql`, CSS `-apple-system` font stacks, and `@layer` lists).

And instead of chasing extra Prettier plugins, Oxfmt ships popular extras built in:

- **`sortImports`:** Built-in import line sorting.
- **`sortTailwindcss`:** Built-in Tailwind CSS class sorting.
- **`package.json` field sorting** out of the box.
- **Embedded formatting:** Formats CSS-in-JS, GraphQL, HTML template literals, and Markdown code blocks.
- **Broad language coverage:** Native TOML, YAML, JSON/JSONC/JSON5, HTML, Angular, Vue, Svelte, CSS/SCSS/Less, Markdown, MDX, GraphQL, Ember, and Handlebars.
- **Editor & CI support:** Run `oxfmt --lsp` for format-on-save in VS Code, Zed, JetBrains, or Neovim; run `oxfmt` to format files or `oxfmt --check` in CI.

---

## 5. Benchmarks: Real Small Repo vs. Official Large-Scale Claims

Numbers only make sense when you know **what** was measured. We keep **evolved.io's real-world small-repo benchmark** strictly separate from **official large-scale benchmarks** so readers get an honest picture.

### A. Real-World Small Repo (evolved.io Migration)

Dennis Gaidel tested his own Next.js `16.4.5` site (~**4,300 lines of TypeScript across 72 files**) on a **MacBook Pro (M1 Pro)** running Node.js `24.21.0`. Every timing is the **median of 7 runs** executed directly from `node_modules/.bin` (excluding `npx` startup overhead).

- **Before:** TypeScript `6.0.3`, ESLint `10.11`, Prettier `3.9.9`
- **After:** TypeScript `7.0.2`, Oxlint `1.93.0`, Oxfmt `0.78.0`

| Check / Metric | Before (TS 6 / ESLint / Prettier) | After (TS 7 / Oxlint / Oxfmt) | Difference |
| :--- | :--- | :--- | :--- |
| `tsc --noEmit` (no incremental cache) | `1.43 s` | `0.20 s` | **7.2x faster** |
| `tsc --noEmit` (incremental cache) | `0.98 s` | `0.16 s` | **6.1x faster** |
| Lint **without** type-aware rules | `2.67 s` | `0.16 s` | **17x faster** |
| Lint **with** type-aware rules | *None before* | `0.33 s` | ~**8x faster** than old non-typed lint |
| Format check (whole project) | `1.43 s` | `0.24 s` | **6x faster** |
| TypeScript step inside `next build` | `1.1–1.8 s` | `0.27–0.36 s` | **~4–5x faster** |
| Total packages in `package-lock.json` | `525` | `391` | **−134 packages** |
| Direct devDependencies | Removed **15** | Added **4** (`oxlint`, `oxlint-tsgolint`, `oxfmt`, `@oxlint/plugins`) | **−11 direct devDeps** |

<figure class="mfig"><img src="/images/oxlint-oxfmt-guide/fig02-evolved-migration-bench.svg" alt="Horizontal bar chart showing evolved.io Next.js 16 migration timings before and after moving from TypeScript 6, ESLint, and Prettier to TypeScript 7, Oxlint, and Oxfmt" width="960" height="460" loading="lazy" decoding="async" /><figcaption>FIG 05 // Evolved.io's small-repo migration timings (median of 7 runs on M1 Pro, ~4,300 LoC TS across 72 files). Even on a small blog, lint with type-aware rules ran ~8x faster than the old non-typed ESLint pass—and dropped 134 packages from <code>package-lock.json</code>.</figcaption></figure>

> **Honest perspective:** On a 4,300-line site, saving 1–2 seconds per command is a huge *percentage* win, though modest in wall-clock time. Where these multipliers truly shine is in large apps and monorepos, where slow tooling costs minutes on every CI run.

### B. Official Large-Scale Benchmarks (Separate Sources)

- **TypeScript 7.0 (Microsoft official):** **7.7x to 11.9x faster** on large projects like VS Code and Playwright.
- **Oxlint vs. ESLint (Oxc official `bench-linter`):** **50x to 100x faster** depending on CPU core count, and **~2x faster than Biome**.
- **Oxlint type-aware (`oxlint-tsgolint`) vs. ESLint + `typescript-eslint` (Oxc team report cited in evolved.io):** **12x to 18x faster**.
- **Oxfmt vs. Prettier (Oxc official docs):** **~30x** (`formatter.md`) to **35x** (`benchmarks.md`) faster than Prettier, and **2x to 3x faster than Biome** (`bench-formatter`). Exact figures depend on corpus and hardware.

---

## 6. Practical Next.js + TypeScript 7 Migration Steps

Moving a standard Next.js project follows five straightforward steps:

1. **Upgrade TypeScript to v7:** Install `typescript@^7`. Next.js `16.4+` detects it and runs the project-local `tsc` CLI automatically via experimental `useTypeScriptCli` without extra config, still checking `.next/types` so broken links fail the build.
2. **Install Oxlint and Oxfmt dev dependencies:** Add `oxlint`, `oxlint-tsgolint`, and `oxfmt` (plus `@oxlint/plugins` if migrating custom JS rules).
3. **Auto-migrate existing configs:**
   ```bash
   npx @oxlint/migrate eslint.config.mjs
   npx oxfmt --migrate=prettier
   ```
   In evolved.io's project, `@oxlint/migrate` converted **332 rules** and skipped **23** with explicit reasons (for instance, `dot-notation` requires type-aware TypeScript rules). `oxfmt --migrate=prettier` maps 4 popular plugins (including `prettier-plugin-tailwindcss`) and warns about any others it skips.
4. **Patch the `sortImports` gap:** Oxfmt's `sortImports` sorts import lines, *not* the named items inside `{ ... }`. Add Oxlint's built-in ESLint-core `sort-imports` rule with `ignoreDeclarationSort: true` in `.oxlintrc.json`:
   ```json
   {
     "rules": {
       "sort-imports": ["error", { "ignoreDeclarationSort": true, "ignoreCase": true }]
     }
   }
   ```
5. **Run CI in the right order (crucial for Next.js):** Always generate Next.js types **before** running type-aware Oxlint, otherwise image imports lack types and trigger false `no-unsafe-assignment` errors (5 in evolved.io's repo):
   ```bash
   npx oxfmt --check
   npx next typegen
   npx oxlint .
   npx tsc --noEmit
   ```

*(Config filenames: Oxlint reads `.oxlintrc.json` or `oxlint.config.ts`; Oxfmt reads `.oxfmtrc.json`, `.oxfmtrc.jsonc`, or `oxfmt.config.ts`.)*

---

## 7. Honest Gotchas & Limitations Before You Switch

No migration is completely frictionless. Keep these real-world caveats in mind:

1. **`printWidth` defaults differ:** Oxfmt defaults to **`100`**, whereas Prettier defaults to **`80`**. Running `oxfmt --migrate=prettier` explicitly writes `"printWidth": 80` when Prettier had no explicit value—double-check this if your diff suddenly explodes.
2. **`.prettierrc` is ignored:** Oxfmt does not read `.prettierrc` directly and cannot run arbitrary Prettier plugins (only 4 popular plugins' features are built in).
3. **Import sorting caveats:** As noted above, `sortImports` does not sort specifiers inside `{ ... }`. Also, in evolved.io's tests, the glob `@**` failed to match scoped packages like `@next/mdx`—use **`@*/**`** instead.
4. **Oxlint JS plugins are still alpha:** Niche ESLint plugins (such as `eslint-plugin-compat`) may lack built-in equivalents today. If you depend heavily on one, you may need to run ESLint alongside Oxlint or wait for `typescript-eslint#12803` + TypeScript 7.1.
5. **Next.js + TS 7 raw error messages:** Because Next.js runs `tsc` directly in CLI mode, it does not rewrite error messages with friendly Next.js code frames. A typo like `<Link href="/artcles">` produces a raw `TS2322: Type '"/artcles"' is not assignable to type 'UrlObject | RouteImpl<"/artcles">'`.
6. **Next.js editor plugin missing on TS 7 LSP:** The TypeScript 7 language server (`tsc --lsp`) does not yet load `"plugins": [{ "name": "next" }]`, so invalid page exports (like `export const foo = 1`) are not flagged inside the editor. In VS Code, toggling **"Disable TypeScript 7 Language Server"** keeps your editor on TS 6 while your CLI builds use TS 7.

**What about Biome?** Biome is a great all-in-one Rust alternative, but evolved.io and Oxc highlight two practical reasons to pick Oxc when migrating from ESLint:
- **Real TypeScript type system:** Oxlint delegates type-aware checks to TypeScript's own type checker (`tsgolint` / `tsrs`), whereas Biome builds its own inference engine (Biome's v2 blog noted `noFloatingPromises` caught ~75% of `typescript-eslint` cases in preliminary testing).
- **ESLint plugin ecosystem:** Oxlint's JS plugins run most existing ESLint rules nearly unchanged; Biome uses its own syntax tree, requiring custom rules to be rewritten.

---

## 8. Plain-Language Glossary

| Term / Acronym | Everyday Meaning |
| :--- | :--- |
| **AST (Abstract Syntax Tree)** | The structured "grammar tree" a tool builds when reading code so it understands meaning rather than plain text. |
| **Linter (`ESLint`, `Oxlint`)** | Automated code proofreader that catches bugs, unused code, and risky patterns. |
| **Formatter (`Prettier`, `Oxfmt`)** | Automated code typesetter that standardizes spacing, line breaks, quotes, and ordering. |
| **Rust / Go** | Compiled native languages that run directly on machine hardware and use multiple CPU cores. |
| **Oxc** | *JavaScript Oxidation Compiler*—the open-source Rust toolchain housing Oxlint and Oxfmt. |
| **VoidZero** | The company (now part of Cloudflare) backing Oxc, Vite, Vitest, and Rolldown. |
| **TypeScript (`tsc`)** | JavaScript with strict data-type blueprints checked before your app runs. |
| **Compiler API** | The software "socket" plugins like `typescript-eslint` plug into to ask TypeScript about variable types. TS 7.0 removed the old JS socket. |
| **Type-Aware Linting** | Lint rules smart enough to inspect variable types across files (e.g., catching a forgotten `await` on a Promise). |
| **`oxlint-tsgolint`** | Go-based type-aware lint backend built on TypeScript 7.0. |
| **`tsrs`** | Newer Rust-based type-aware lint backend built on TypeScript 7.1. |
| **LSP (Language Server Protocol)** | The bridge letting editors (VS Code, Zed, Neovim, JetBrains) show live errors and format on save. |
| **CI (Continuous Integration)** | Automated checks that run lint, format, and type verification whenever code is pushed. |
| **`peerDependencies`** | Package rules declaring which version of another tool (like TypeScript) a plugin requires. |
| **`next typegen`** | Next.js command that generates route and asset type definitions before linting or type checking. |
| **LoC** | *Lines of Code*—a rough measure of project size. |
| **Monorepo** | One large repository holding multiple apps and shared libraries, where slow tools hurt the most. |

---

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES &amp; REFERENCES</span> <a href="https://evolved.io/articles/nextjs-typescript-7-oxlint-oxfmt" target="_blank" rel="noopener noreferrer">Next.js on TypeScript 7: From ESLint and Prettier to Oxlint and Oxfmt</a> · <a href="https://oxc.rs/" target="_blank" rel="noopener noreferrer">Oxc Official Website</a> · <a href="https://oxc.rs/docs/guide/usage/linter" target="_blank" rel="noopener noreferrer">Oxlint Docs</a> · <a href="https://oxc.rs/docs/guide/usage/linter/type-aware" target="_blank" rel="noopener noreferrer">Oxlint Type-Aware Docs</a> · <a href="https://oxc.rs/docs/guide/usage/linter/migrate-from-eslint" target="_blank" rel="noopener noreferrer">Migrate from ESLint</a> · <a href="https://oxc.rs/docs/guide/usage/formatter" target="_blank" rel="noopener noreferrer">Oxfmt Docs</a> · <a href="https://oxc.rs/docs/guide/usage/formatter/migrate-from-prettier" target="_blank" rel="noopener noreferrer">Migrate from Prettier</a> · <a href="https://oxc.rs/docs/guide/usage/formatter/beyond-prettier" target="_blank" rel="noopener noreferrer">Beyond Prettier</a> · <a href="https://oxc.rs/blog/2026-07-22-type-aware-linting-stable" target="_blank" rel="noopener noreferrer">Oxlint Type-Aware Stable Blog</a> · <a href="https://oxc.rs/blog/2026-11-17-faster-type-aware-linting-with-tsrs" target="_blank" rel="noopener noreferrer">Faster Type-Aware Linting with tsrs</a> · <a href="https://github.com/oxc-project/oxc" target="_blank" rel="noopener noreferrer">oxc-project/oxc</a> · <a href="https://github.com/oxc-project/tsgolint" target="_blank" rel="noopener noreferrer">oxc-project/tsgolint</a> · <a href="https://github.com/oxc-project/bench-linter" target="_blank" rel="noopener noreferrer">bench-linter</a> · <a href="https://github.com/oxc-project/bench-formatter" target="_blank" rel="noopener noreferrer">bench-formatter</a> · <a href="https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/" target="_blank" rel="noopener noreferrer">Announcing TypeScript 7.0</a> · <a href="https://nextjs.org/docs/app/api-reference/config/typescript" target="_blank" rel="noopener noreferrer">Next.js TypeScript Docs</a> · <a href="https://nextjs.org/docs/app/api-reference/config/next-config-js/useTypeScriptCli" target="_blank" rel="noopener noreferrer">Next.js useTypeScriptCli</a> · <a href="https://github.com/typescript-eslint/typescript-eslint/pull/12803" target="_blank" rel="noopener noreferrer">typescript-eslint PR #12803</a> · <a href="https://biomejs.dev/blog/biome-v2/" target="_blank" rel="noopener noreferrer">Biome v2 Blog</a> — All canonical URLs verified HTTP 200 on December 22, 2026.</p>
