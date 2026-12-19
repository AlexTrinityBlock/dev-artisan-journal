---
title: "How to Build an Installable Agent Skill and Claude Code Plugin Repository"
description: "A step-by-step guide using AlexTrinityBlock/know-your-artifact to package one GitHub repository that installs cleanly via npx skills add, -a claude-code, /plugin marketplace add, and /plugin install."
pubDate: 2026-12-19T15:50:00+01:00
category: "AI Engineering"
tags: ["Agent Skills", "Claude Code", "Plugins", "Developer Tools", "Open Source"]
keywords: ["Agent Skills", "Claude Code plugin", "npx skills add", "plugin marketplace", "SKILL.md", "marketplace.json", "plugin.json", "know-your-artifact", "AlexTrinityBlock", "skills.sh", "progressive disclosure", "YAML frontmatter", "GitHub Actions", "CI validation"]
featured: true
author: "Alex.Hsiao"
readTime: "10 min read"
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover illustrating how one Agent Skill repository serves both the npx skills CLI and the Claude Code plugin marketplace"
---

# How to Build an Installable Agent Skill and Claude Code Plugin Repository

Writing a good prompt is easy; turning that workflow into a versioned, shareable, one-command installable package that works across coding agents is where most teams stop. With the right repository layout and two tiny **JSON** (JavaScript Object Notation) manifest files, a single GitHub repository can serve both the cross-agent `skills` **CLI** (Command-Line Interface) and the native Claude Code plugin marketplace — no build step, no server, and no fragile copy-paste instructions. This tutorial walks through the exact blueprint used by [`AlexTrinityBlock/know-your-artifact`](https://github.com/AlexTrinityBlock/know-your-artifact) (`@alextrinityblock/know-your-artifact` v0.1.0, **MIT** — Massachusetts Institute of Technology — license © 2026 Wei-Chun, Hsiao), a comprehension-gate **Agent Skill** that requires an **LLM** (Large Language Model) to teach and quiz the human in their own language before work proceeds.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/AlexTrinityBlock/know-your-artifact" target="_blank" rel="noopener noreferrer">AlexTrinityBlock/know-your-artifact (GitHub)</a> · <a href="https://github.com/AlexTrinityBlock/know-your-artifact/blob/master/skills/know-your-artifact/SKILL.md" target="_blank" rel="noopener noreferrer">skills/know-your-artifact/SKILL.md</a> · <a href="https://github.com/vercel-labs/skills" target="_blank" rel="noopener noreferrer">vercel-labs/skills CLI</a> · <a href="https://www.skills.sh/" target="_blank" rel="noopener noreferrer">skills.sh Directory</a> · <a href="https://agentskills.io/home" target="_blank" rel="noopener noreferrer">Agent Skills Specification</a> · <a href="https://code.claude.com/docs/en/plugins/overview" target="_blank" rel="noopener noreferrer">Claude Code Plugins Overview</a> · <a href="https://code.claude.com/docs/en/plugins/create-marketplace" target="_blank" rel="noopener noreferrer">Create a Claude Code Plugin Marketplace</a></p>

<figure class="fig">
  <img src="/images/know-your-artifact/banner.avif" alt="Official banner artwork for know-your-artifact showing a comprehension gate workflow where the LLM teaches and quizzes the human before proceeding" width="1200" height="675" loading="eager" />
  <figcaption>Figure 1 — Official artwork from <code>assets/banner.webp</code> in <a href="https://github.com/AlexTrinityBlock/know-your-artifact" target="_blank" rel="noopener noreferrer">AlexTrinityBlock/know-your-artifact</a>. The repository packages an Agent Skill that enforces human comprehension before code or writing moves forward.</figcaption>
</figure>

## The Goal: Four Commands, One Repository

When you ship an **Agent Skill** (a portable directory centered on a `SKILL.md` instruction file with optional reference documents and scripts), readers should be able to install it using whichever ecosystem they already prefer. Replace `<owner>` with your GitHub username or organization, and `<repo>` with your repository name. Designing one repository around both conventions enables all four commands out of the box:

```bash
# 1. Cross-agent installation via the skills CLI (interactive agent selection)
npx skills add <owner>/<repo>

# 2. Targeted installation directly into Claude Code
npx skills add <owner>/<repo> -a claude-code

# 3. Register your GitHub repo as a Claude Code plugin marketplace
/plugin marketplace add <owner>/<repo>

# 4. Install the plugin from that marketplace
/plugin install <plugin>@<marketplace>
```

Using `AlexTrinityBlock/know-your-artifact` as the concrete example, those four commands become:

```bash
npx skills add AlexTrinityBlock/know-your-artifact
npx skills add AlexTrinityBlock/know-your-artifact -a claude-code
/plugin marketplace add AlexTrinityBlock/know-your-artifact
/plugin install know-your-artifact@know-your-artifact
```

### Side-by-Side Comparison of the Four Installation Commands

| Command | Where You Run It | What It Reads | Best For | Scope & Behavior |
| :--- | :--- | :--- | :--- | :--- |
| `npx skills add <owner>/<repo>` | System terminal | `skills/<name>/SKILL.md` | Cross-agent teams using multiple coding agents | Runs the [`vercel-labs/skills`](https://github.com/vercel-labs/skills) CLI via `npx` (Node Package Execute) and prompts you to pick target agents and scope |
| `npx skills add <owner>/<repo> -a claude-code` | System terminal | `skills/<name>/SKILL.md` | Scripted or CI (Continuous Integration) setups targeting only Claude Code | Same CLI as above, but `-a claude-code` skips the agent prompt and installs straight for Claude Code |
| `/plugin marketplace add <owner>/<repo>` | Inside Claude Code | `.claude-plugin/marketplace.json` | Registering a reusable catalog (a **Marketplace**) of one or more plugins | Adds the GitHub repository as a known plugin source inside Claude Code; does not install the plugin by itself |
| `/plugin install <plugin>@<marketplace>` | Inside Claude Code | `.claude-plugin/plugin.json` + `skills/` | Completing a native Claude Code plugin installation | Resolves `<plugin>` inside `<marketplace>` (using the `source` path, here `"./"`) and enables its packaged skills |

> **Why support both channels?** The `skills` CLI (indexed on [skills.sh](https://www.skills.sh/)) follows the open [Agent Skills specification](https://agentskills.io/home) and focuses purely on portable `SKILL.md` directories. Claude Code's native `/plugin` system wraps those same `skills/` directories with marketplace discovery, plugin metadata, and versioned updates. Supporting both costs only two small JSON files.

<figure class="fig">
  <img src="/images/know-your-artifact/fig01-dual-channel-architecture.svg" alt="Monochrome architecture diagram showing one GitHub repository feeding two installation channels: npx skills CLI reading skills/SKILL.md and Claude Code /plugin reading .claude-plugin/marketplace.json and plugin.json" width="960" height="440" loading="lazy" />
  <figcaption>Figure 2 — Dual-channel architecture of a single installable repository. Both distribution channels converge on the exact same <code>skills/&lt;skill-name&gt;/SKILL.md</code> payload, eliminating duplicate maintenance.</figcaption>
</figure>

## Anatomy of the Reference Repository (`know-your-artifact`)

Below is the exact directory layout of [`AlexTrinityBlock/know-your-artifact`](https://github.com/AlexTrinityBlock/know-your-artifact) v0.1.0. Notice how every top-level file has a single, well-defined job — distribution, discovery, documentation, legal clarity, or automated validation:

```text
know-your-artifact/
├── .claude-plugin/
│   ├── marketplace.json          # Declares the repo as a plugin Marketplace
│   └── plugin.json               # Declares plugin name, version, author, license
├── .github/
│   └── workflows/
│       └── validate.yml          # CI checks for JSON, frontmatter, READMEs, npm pack
├── assets/
│   └── banner.webp               # Repository artwork (also packaged via package.json)
├── skills/
│   └── know-your-artifact/
│       ├── SKILL.md              # Required entry point with YAML frontmatter
│       ├── scripts/
│       │   └── .gitkeep          # Reserved directory for optional helper scripts
│       └── references/
│           ├── INDEX.md          # Domain routing index (Progressive Disclosure)
│           ├── coding/           # 7 engineering guides
│           │   ├── api-design.md
│           │   ├── cicd-and-deployment.md
│           │   ├── database.md
│           │   ├── design-patterns.md
│           │   ├── security.md
│           │   ├── tech-stack-selection.md
│           │   └── testing-and-qa.md
│           ├── art/              # 2 visual & interface guides
│           │   ├── accessibility.md
│           │   └── web-ui.md
│           ├── writing/          # 3 prose & documentation guides
│           │   ├── academic-and-research.md
│           │   ├── copy-and-content.md
│           │   └── technical-docs.md
│           └── explanation-to-human/
│               └── guide.md      # 1 pedagogy guide for teaching & quizzing
├── CHANGELOG.md
├── CONTRIBUTING.md
├── LICENSE                       # MIT License © 2026 Wei-Chun, Hsiao
├── README.md                     # English documentation
├── README.zh-TW.md               # Traditional Chinese documentation
└── package.json                  # npm package metadata & file allowlist
```

That is **13 domain reference guides** across four folders (`coding/`, `art/`, `writing/`, and `explanation-to-human/`), plus `references/INDEX.md` acting as the router. Keeping those guides out of `SKILL.md` is deliberate — it implements **Progressive Disclosure**, a design pattern where the agent loads only the compact `SKILL.md` summary at startup and reads specific `references/*.md` files on demand once it knows what kind of artifact the human is building.

<figure class="fig">
  <img src="/images/know-your-artifact/fig02-progressive-disclosure-tree.svg" alt="Monochrome tree diagram showing Progressive Disclosure inside skills/know-your-artifact: SKILL.md loads first, routing via references/INDEX.md into coding (7 guides), writing (3 guides), art (2 guides), and explanation-to-human (1 guide)" width="960" height="460" loading="lazy" />
  <figcaption>Figure 3 — Progressive Disclosure inside <code>skills/know-your-artifact/</code>. Separating routing (<code>SKILL.md</code> and <code>INDEX.md</code>) from the 13 domain guides keeps baseline context usage small while preserving deep rubric coverage.</figcaption>
</figure>

## Step-by-Step Guide: Build Your Own in 10 Minutes

Replace `my-skill`, `<owner>`, and `<repo>` with your own values. Every file below is minimal, valid, and ready to copy-paste.

### Step 1 — Create the Directory Skeleton

Keep your skill inside `skills/<skill-name>/` even if your repository only ships one skill. Both the `skills` CLI and Claude Code plugins automatically discover nested `skills/*/SKILL.md` directories, and this layout lets you add a second skill later without breaking existing users.

```bash
mkdir -p my-skill-repo/.claude-plugin \
  my-skill-repo/.github/workflows \
  my-skill-repo/skills/my-skill/references \
  my-skill-repo/skills/my-skill/scripts
touch my-skill-repo/skills/my-skill/scripts/.gitkeep # Empty placeholder so Git tracks the folder
```

### Step 2 — Write `skills/<skill-name>/SKILL.md`

Every Agent Skill starts with **Frontmatter** — a block of **YAML** (YAML Ain't Markup Language) metadata fenced by `---` at the top of `SKILL.md`. Both `name` and `description` must be non-empty: agents read `description` to decide *when* to activate the skill, and humans see `name` in CLI pickers and plugin lists.

```markdown
---
name: my-skill
description: Brief third-person description of what this skill does and when an agent should invoke it.
---

# My Skill

State the goal in one short paragraph.

## Workflow
1. Identify the artifact or task domain.
2. Read the matching guide in `references/INDEX.md`.
3. Execute the steps and verify before finishing.
```

> **Authoring tip:** Treat `SKILL.md` like a router and checklist, not a textbook. Put detailed rubrics, edge cases, and examples under `references/` and link to them cleanly from `SKILL.md` or `references/INDEX.md`. You can inspect the real production file in [`skills/know-your-artifact/SKILL.md`](https://github.com/AlexTrinityBlock/know-your-artifact/blob/master/skills/know-your-artifact/SKILL.md).

### Step 3 — Add `.claude-plugin/plugin.json`

This manifest describes the plugin itself for Claude Code. Below is the exact structure from [`AlexTrinityBlock/know-your-artifact/.claude-plugin/plugin.json`](https://github.com/AlexTrinityBlock/know-your-artifact/blob/master/.claude-plugin/plugin.json):

```json
{
  "name": "know-your-artifact",
  "version": "0.1.0",
  "description": "An Agent Skill that requires the LLM to teach and quiz the human in their own language before work proceeds.",
  "author": {
    "name": "Wei-Chun, Hsiao"
  },
  "repository": "https://github.com/AlexTrinityBlock/know-your-artifact",
  "license": "MIT",
  "keywords": ["claude-code", "skill", "agent-skills"]
}
```

When creating your own plugin, keep `name` lowercase **kebab-case** (lowercase words separated by hyphens, e.g., `my-skill`) and keep `version` synchronized with `package.json` so release tags, **npm** (Node Package Manager) metadata, and Claude Code updates stay consistent.

### Step 4 — Add `.claude-plugin/marketplace.json`

This file turns your GitHub repository into a self-hosted **Marketplace** so users can run `/plugin marketplace add <owner>/<repo>` followed by `/plugin install <plugin>@<marketplace>`. Here is the exact structure from [`AlexTrinityBlock/know-your-artifact/.claude-plugin/marketplace.json`](https://github.com/AlexTrinityBlock/know-your-artifact/blob/master/.claude-plugin/marketplace.json):

```json
{
  "name": "know-your-artifact",
  "owner": {
    "name": "Wei-Chun, Hsiao"
  },
  "plugins": [
    {
      "name": "know-your-artifact",
      "description": "An Agent Skill that requires the LLM to teach and quiz the human in their own language before work proceeds.",
      "source": "./"
    }
  ]
}
```

The key field is `"source": "./"`. Because `plugin.json` and `skills/` live inside the same repository root, pointing `source` to `"./"` allows one repository to act as both the marketplace catalog and the plugin payload. Remember that the `/plugin install <plugin>@<marketplace>` syntax matches `plugins[].name` on the left of `@` and top-level `name` on the right.

### Step 5 — Add `package.json` (Optional, Recommended for Hygiene & npm)

Even if you distribute exclusively through GitHub, a clean `package.json` enforces a minimum **Node.js** (JavaScript runtime) version via `engines`, declares an explicit `files` allowlist so stray dev artifacts never leak into **tarballs** (compressed `.tgz` package archives), and enables `npm pack --dry-run` checks. The `@scope/name` format (`@alextrinityblock/know-your-artifact`) is a **scoped package**, and `publishConfig.access: "public"` allows publishing it publicly to npm. Here are the key fields from [`AlexTrinityBlock/know-your-artifact/package.json`](https://github.com/AlexTrinityBlock/know-your-artifact/blob/master/package.json):

```json
{
  "name": "@alextrinityblock/know-your-artifact",
  "version": "0.1.0",
  "license": "MIT",
  "publishConfig": {
    "access": "public"
  },
  "engines": {
    "node": ">=18"
  },
  "files": [
    "skills/",
    ".claude-plugin/",
    "assets/",
    "README.md",
    "README.zh-TW.md",
    "LICENSE"
  ]
}
```

### Step 6 — Add Automated Validation in `.github/workflows/validate.yml`

A broken comma in `marketplace.json` or a missing `description` in `SKILL.md` silently breaks installation for users. Using **CI/CD** (Continuous Integration / Continuous Delivery) via GitHub Actions catches packaging mistakes on every push and pull request. In `know-your-artifact`, `.github/workflows/validate.yml` performs four checks:

1. **JSON syntax validation** across `package.json`, `.claude-plugin/plugin.json`, and `.claude-plugin/marketplace.json`.
2. **YAML frontmatter validation** in `skills/know-your-artifact/SKILL.md`, verifying that both `name` and `description` exist and are non-empty.
3. **Documentation presence check**, confirming both `README.md` and `README.zh-TW.md` exist.
4. **Tarball inspection via `npm pack --dry-run`** — a **Dry-Run** simulates packaging without publishing or writing a tarball, verifying that the `files` allowlist contains everything intended and nothing extraneous.

<figure class="fig">
  <img src="/images/know-your-artifact/fig03-ci-validation-flow.svg" alt="Monochrome horizontal CI/CD validation pipeline diagram showing four automated checks: JSON syntax check, SKILL.md YAML frontmatter check, README existence check, and npm pack --dry-run" width="960" height="300" loading="lazy" />
  <figcaption>Figure 4 — The four-stage CI validation pipeline modeled on <code>.github/workflows/validate.yml</code>. Each gate catches a common silent installation failure before changes reach users.</figcaption>
</figure>

Here is a compact, copy-pasteable starter workflow implementing those exact four gates (swap `know-your-artifact` for your skill directory name and omit `README.zh-TW.md` if your repo is single-language):

```yaml
name: Validate
on: [push, pull_request]
jobs:
  validate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: "20"
      - name: Validate JSON manifests
        run: |
          node -e "
            for (const f of ['package.json', '.claude-plugin/plugin.json', '.claude-plugin/marketplace.json']) {
              JSON.parse(require('fs').readFileSync(f, 'utf8'));
              console.log('OK:', f);
            }
          "
      - name: Validate SKILL.md frontmatter
        run: |
          node -e "
            const fs = require('fs');
            const text = fs.readFileSync('skills/know-your-artifact/SKILL.md', 'utf8');
            const m = text.match(/^---\n([\s\S]*?)\n---/);
            if (!m) throw new Error('Missing YAML frontmatter');
            for (const key of ['name', 'description']) {
              const line = m[1].split('\n').find(l => l.startsWith(key + ':'));
              if (!line || !line.slice(key.length + 1).trim()) {
                throw new Error('Missing or empty frontmatter field: ' + key);
              }
            }
            console.log('OK: SKILL.md frontmatter');
          "
      - name: Check required documentation
        run: |
          test -f README.md && test -f README.zh-TW.md
      - name: Dry-run package tarball
        run: npm pack --dry-run
```

## Quick-Reference Glossary

| Term / Acronym | Full Name | Plain-Language Meaning in This Guide |
| :--- | :--- | :--- |
| **Agent Skill** | Agent Skill (`SKILL.md` package) | A portable folder of instructions, references, and optional scripts that teaches an AI coding agent a repeatable workflow. |
| **LLM** | Large Language Model | The underlying AI model that reads `SKILL.md` and executes or teaches the workflow. |
| **CLI** | Command-Line Interface | A text-based terminal program such as `npx skills` used to install and manage packages. |
| **npm** | Node Package Manager | The default package manager for Node.js, configured via `package.json` and used here for `npm pack --dry-run`. |
| **npx** | Node Package Execute | A runner bundled with npm that executes CLI packages (like `skills`) directly without a global install. |
| **Node.js** | Node.js JavaScript Runtime | The JavaScript runtime that executes `npx`, `npm`, and the inline validation scripts in GitHub Actions. |
| **Scoped Package** | Scoped npm Package (`@scope/name`) | A namespaced package identifier (e.g., `@alextrinityblock/know-your-artifact`) grouping packages under a user or org. |
| **JSON** | JavaScript Object Notation | Structured key-value text format used by `plugin.json`, `marketplace.json`, and `package.json`. |
| **YAML** | YAML Ain't Markup Language | Human-readable configuration format used in `SKILL.md` frontmatter and `.github/workflows/validate.yml`. |
| **Frontmatter** | YAML Frontmatter | The `---`-fenced metadata block at the top of `SKILL.md` containing `name` and `description`. |
| **Marketplace** | Claude Code Plugin Marketplace | A GitHub repository (or catalog) containing `.claude-plugin/marketplace.json` that lists installable Claude Code plugins. |
| **Progressive Disclosure** | Progressive Disclosure | Loading only a short index (`SKILL.md` / `INDEX.md`) up front and reading detailed `references/*.md` files only when needed. |
| **CI/CD** | Continuous Integration / Continuous Delivery | Automated checks (here GitHub Actions) that validate every push and pull request before release. |
| **Dry-Run** | Dry-Run (`npm pack --dry-run`) | Simulating a package build to inspect included files without publishing or writing an archive. |
| **MIT** | Massachusetts Institute of Technology License | A permissive open-source license allowing reuse, modification, and distribution with attribution. |
| **Repository** | Git / GitHub Repository | A version-controlled folder of files hosted on GitHub (`<owner>/<repo>`) that serves both install channels. |

## Pre-Release Checklist

Before announcing your repository, verify each item once:

- `skills/<skill-name>/SKILL.md` has non-empty `name` and `description` YAML frontmatter.
- `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` parse cleanly as JSON and use matching plugin/marketplace identifiers.
- `README.md` documents all four installation commands using your actual `<owner>/<repo>` and `<plugin>@<marketplace>`.
- `LICENSE` clearly states copyright and license terms (for example, MIT).
- GitHub Actions runs green, including `npm pack --dry-run`, with no unintended files inside the tarball listing.

<p class="mfig-source-note"><span class="mfig-source-label">VERIFIED SOURCES</span> <a href="https://github.com/AlexTrinityBlock/know-your-artifact" target="_blank" rel="noopener noreferrer">AlexTrinityBlock/know-your-artifact</a> · <a href="https://github.com/AlexTrinityBlock/know-your-artifact/blob/master/skills/know-your-artifact/SKILL.md" target="_blank" rel="noopener noreferrer">skills/know-your-artifact/SKILL.md</a> · <a href="https://github.com/AlexTrinityBlock/know-your-artifact/blob/master/.claude-plugin/marketplace.json" target="_blank" rel="noopener noreferrer">.claude-plugin/marketplace.json</a> · <a href="https://github.com/AlexTrinityBlock/know-your-artifact/blob/master/.claude-plugin/plugin.json" target="_blank" rel="noopener noreferrer">.claude-plugin/plugin.json</a> · <a href="https://github.com/AlexTrinityBlock/know-your-artifact/blob/master/package.json" target="_blank" rel="noopener noreferrer">package.json</a> · <a href="https://github.com/vercel-labs/skills" target="_blank" rel="noopener noreferrer">vercel-labs/skills</a> · <a href="https://www.skills.sh/" target="_blank" rel="noopener noreferrer">skills.sh</a> · <a href="https://agentskills.io/home" target="_blank" rel="noopener noreferrer">Agent Skills Specification</a> · <a href="https://code.claude.com/docs/en/plugins/overview" target="_blank" rel="noopener noreferrer">Claude Code Plugins Overview</a> · <a href="https://code.claude.com/docs/en/plugins/create-marketplace" target="_blank" rel="noopener noreferrer">Claude Code — Create a Plugin Marketplace</a></p>
