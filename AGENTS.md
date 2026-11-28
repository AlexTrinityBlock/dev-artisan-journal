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

Every article covering an external skill, model, paper, repository, tool, or announcement **must include direct clickable links to the original primary sources** (such as the official announcement post, model/system card, paper page, GitHub repository, or exact `SKILL.md` file URL).

- Place the primary source link early in the article (so readers can jump straight to the original source) and summarize all primary links in a closing source note (`<p class="mfig-source-note">`) across all three language editions.
- Always link directly to canonical primary URLs — never leave redirect wrappers or unattributed claims.

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)
