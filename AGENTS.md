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

## Content & Localization

Every article has three editions: `index.md` (English), `index.zh-hant.md` (Traditional Chinese), and `index.zh-hans.md` (Simplified Chinese). Any content change — title, description, body, figures, tags, or read time — must be applied to all three editions in the same commit. Do not ship a change to only one language.

Localized UI and CV strings follow the same rule: when changing `src/data/cv.ts` or `src/i18n`, update every locale in the same change.

## Images & Visual Evidence

Whenever an article covers a model, product, paper, tool, or architecture, **make every effort to include authentic, non-duplicate official images or figures** (launch visuals, benchmark charts, architecture diagrams, or system-card graphics) with accurate captions and source attributions.

- **No duplicate images on the same page:** Do not repeat the exact same image in multiple places inside a single article; keep `cardImage` (`cover.webp`) and inline `<figure>` assets distinct unless an article explicitly reuses a single hero figure once.
- **Compress every image to lightweight WebP:** Always resize and compress downloaded or generated raster images to `.webp` before committing so the repository and pages stay fast. Follow the Bun + `sharp` compression workflow documented in `.agents/skills/dev-guide/SKILL.md`.
- **Store inline assets under `public/images/<topic>/`** (shared across all three language editions) and place the 16:9 card thumbnail at `src/content/blog/<year>/<MM>-<topic>/cover.webp`.

## Sources & Primary Links

Every article referencing or covering an external **Agent Skill**, model, paper, tool, library, repository, or announcement **must attach direct clickable original source links (原文連結)**.

- **Agent Skills (required):** Whenever an article introduces, reviews, or demonstrates an external Agent Skill, always include direct clickable links to both the **original Skill GitHub repository** and the **exact `SKILL.md` file URL** (plus official documentation or launch announcement if available).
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
