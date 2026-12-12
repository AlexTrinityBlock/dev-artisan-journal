## Package Manager & Runtime

This project uses **Bun** as its package manager and execution runtime. Never use `npm`, `pnpm`, or `yarn`.

- Install dependencies: `bun install`
- Add packages: `bun add <pkg>` (or `bun add -d <pkg>` for dev dependencies)
- Remove packages: `bun remove <pkg>`

## Development

- Build project: `bun run build`
- Preview build: `bun run preview`

When starting the dev server, use background mode:

```
bun x astro dev --background
```

Manage the background server with `bun x astro dev stop`, `bun x astro dev status`, and `bun x astro dev logs`.

## Deployment

Deployment is automatic. Pushing to `master` triggers the `Deploy to GitHub Pages` workflow (`.github/workflows/deploy.yml`), which builds the site with Bun and publishes `dist/` to GitHub Pages. Do not run a separate deploy command; wait for the workflow to finish and verify the live URLs.

## Delegation & SubAgents

Adopt a **SubAgent-first** workflow for non-trivial engineering and editorial work:

- **Delegate execution to SubAgents:** Prefer dispatching SubAgents for writing or rewriting articles across editions, editing multi-file content or code, building interactive HTML/CSS/JS demos or SVG diagrams, and running batch image conversions.
- **Keep the coordinator focused:** Reserve the main coordinator conversation for planning, strict file partitioning (so parallel SubAgents never edit the same file), visual and build verification (`bun run build`, `read_file` visual checks), and final git commit/deploy.
- **Direct work only for trivial actions:** Only perform trivial one-line lookups, `git push`, or quick live HTTP 200 checks directly in the coordinator.

## Content & Localization

Every article has three editions: `index.md` (English), `index.zh-hant.md` (Traditional Chinese), and `index.zh-hans.md` (Simplified Chinese). Any content change — title, description, body, figures, tags, or read time — must be applied to all three editions in the same commit. Do not ship a change to only one language.

Localized UI and CV strings follow the same rule: when changing `src/data/cv.ts` or `src/i18n`, update every locale in the same change.

## Illustrated Articles & Interactive Content Policy (圖文並茂與互動式內容規範)

Technical tutorials and deep-dive guides should be richly illustrated with authentic imagery, crisp monochrome editorial SVG diagrams, static statistical charts, and clear step-by-step prose:

- **No interactive content / simulators by default (預設不加互動模擬器):** Unless the user **explicitly requests** interactive content, do **not** add interactive HTML/CSS/JS widgets, simulators, or tab-gated demos (`public/js/*-demo.js`). Interactive simulators force readers to click through multiple controls before seeing the full comparison. Prefer **static, fully expanded RWD comparison grids/cards** (laying out all modes, options, and metrics simultaneously in a responsive layout), monochrome SVG diagrams, static statistical charts, tables, and code examples.
- **When interactive content is explicitly requested:** Pair clear step-by-step prose with authentic imagery, crisp monochrome editorial SVG diagrams, and interactive HTML/CSS/vanilla-JS demos (`public/js/<topic>-demo.js` + scoped styles in `src/styles/mfig.css`), scoping demo and figure styles under `.post-container .prose-inner .<prefix>-*` in `src/styles/mfig.css` so `PostLayout.astro` prose rules do not override interactive demo typography, spacing, or button states.
- **Visually verify every SVG diagram:** Rasterize custom SVG diagrams with `sharp` and inspect the rendered output via `read_file` to confirm zero overlapping boxes, arrows, or text labels before shipping.
- **CommonMark raw-HTML rule:** Never leave blank lines inside raw HTML blocks (`<section>`, `<div>`, `<figure>`, `<svg>`); a blank line terminates the HTML block in CommonMark and turns indented HTML into escaped `<pre><code>` blocks.

## Images & Visual Evidence

Whenever an article covers a model, product, paper, repository, tool, interactive Space, or architecture, **both article card covers (`cover.webp`) and inline preview/body figures must use compressed official images** (not just pure custom-drawn diagrams for the card), including authentic, non-duplicate official visuals (launch visuals, benchmark charts, architecture diagrams, UI/Space screenshots, or system-card graphics) with accurate captions and source attributions.

- **No duplicate images on the same page:** Do not repeat the exact same standalone image in multiple places inside a single article; keep `cardImage` (`cover.webp`) and inline `<figure>` assets distinct unless an article explicitly reuses a single hero figure once.
- **AVIF-first for inline web images:** Always convert and compress downloaded or generated inline raster images to **lightweight `.avif`** (`sharp().avif({ quality: 58–62, effort: 6 })`) under `public/images/<topic>/` (shared across all three language editions) before committing so pages load as fast as possible. Follow the Bun + `sharp` workflow in `.agents/skills/dev-guide/SKILL.md`.
- **Article card thumbnails (`cover.webp`) & `<Picture>` delivery:** Place the 16:9 card thumbnail at `src/content/blog/<year>/<MM>-<topic>/cover.webp` (lightweight WebP source, also compatible with social `og:image` crawlers), and let `src/components/ArticleCard.astro`'s `<Picture formats={['avif', 'webp']} />` automatically serve AVIF with WebP fallback on the web. Whenever covering a model, product, paper, repository, or interactive Space, `cover.webp` must embed the official logo/icon and/or a framed official compressed visual rather than relying solely on custom-drawn diagrams.
- **No text-only `og:image` / docs cards for `cover.webp` (縮圖須使用官方美術圖，禁止純文字白底圖):** Never use plain text-only documentation `og.png` cards (e.g., a white or flat background containing only a title and tiny logo) as `cover.webp`. Always use authentic **official artwork, hero illustrations, launch visuals, or product/architecture graphics** for `cover.webp` so article preview cards are visually expressive.
- **Official project icons & compressed official visuals in cover and body:** Whenever an article covers a specific model, product, paper, repository, interactive Space, software project, or tool (single-project deep dives as well as multi-project comparisons), include its **official logo/icon** and/or a **framed official compressed visual** in `cover.webp` AND embed **compressed official images** as lightweight `.avif` under `public/images/<topic>/` inside the article body (covering every key official figure—such as an opening official logo header banner, architecture diagrams, UI/Space/console screenshots, or benchmark charts—with accurate captions and source links, without duplicating the exact same standalone image).
- **Low-poly SVG thumbnails for personal insight articles (無官方圖個人領悟文章規範):** When an article is an original personal reflection, engineering insight, or conceptual note with **no external official imagery** (i.e., not covering a specific external model, product, paper, repository, or tool), generate a **site-styled Low-poly SVG** composition (matching the site's editorial monochrome/slate aesthetic with crisp faceted geometry) and rasterize it to `src/content/blog/<year>/<MM>-<topic>/cover.webp` (`1200x675`). Keep a clean SVG-to-WebP pipeline and visually inspect the rendered cover via `read_file`.
- **Format exceptions:** Keep vector icons and diagrams as `.svg`, keep social `og:image` / default avatar fallbacks in widely supported `.jpg`/`.png`/`.webp`, and keep intentional format-benchmark fixtures (such as `public/images/png-webp-avif/`) in their respective formats.

## Sources & Primary Links

Every article referencing or covering an external **Agent Skill**, model, paper, tool, library, repository, or announcement **must attach direct clickable original source links (原文連結)**.

- **Agent Skills (required):** Whenever an article introduces, reviews, or demonstrates an external Agent Skill, always include direct clickable links to both the **original Skill GitHub repository** and the **exact `SKILL.md` file URL** (plus official documentation or launch announcement if available).
- **Papers & External Articles (required):** Whenever an article cites, reviews, or summarizes an academic paper (e.g., arXiv) or external technical article, include the **original English title verbatim as the clickable link text** pointing to the canonical source URL (e.g., `<p class="mfig-source-note">`) at the opening of **all three language editions** (`index.md`, `index.zh-hant.md`, and `index.zh-hans.md`) — Chinese editions must also include the English title on the opening link, never just a translated label or bare ID.
- **Opening & closing source notes across all three editions:** Place a prominent clickable primary-source link block (`<p class="mfig-source-note">`) **near the opening of the article** (right after the intro paragraph so readers can jump straight to the original source) AND summarize all canonical primary links in a **closing `<p class="mfig-source-note">`** across `index.md`, `index.zh-hant.md`, and `index.zh-hans.md`.
- **Canonical, verified URLs only:** Always link directly to verified canonical primary URLs (HTTP 200) — never leave redirect wrappers, dead links, or unattributed claims.

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)
