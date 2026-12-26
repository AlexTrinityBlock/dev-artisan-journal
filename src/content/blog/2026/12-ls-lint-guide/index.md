---
title: "ls-lint Guide: Enforce Directory and Filename Conventions in Milliseconds"
description: "A practical engineering guide to ls-lint v2.3.2 (MIT, Go): all 8 active naming and exists rules, the v2.3.0 pointcase removal, .ls-lint.yml syntax, CLI flags, exit codes, CI/CD, and monorepo workflows."
pubDate: 2026-12-26T14:00:00+01:00
category: "Engineering"
tags: ["ls-lint", "Go", "Linter", "Monorepo", "CI-CD", "Developer Experience", "YAML", "Filesystem"]
keywords: ["ls-lint", "ls-lint guide", "ls-lint v2.3.2", "directory naming linter", "filename linter", "ls-lint.yml", "pointcase removed v2.3.0", "kebab-case linter", "snake_case linter", "exists rule ls-lint", "regex directory substitution", "lint-staged ls-lint", "ls-lint GitHub Actions", "monorepo naming conventions", "Go filesystem linter", "wildcard extensions ls-lint", "sub-extensions linter"]
featured: false
author: "Alex.Hsiao"
readTime: "12 min read"
cardImage: "./cover.webp"
cardImageAlt: "ls-lint v2.3.2 editorial cover featuring the official Studio Ajot logo alongside Go filesystem linting badges, naming rules, and configuration highlights"
---

# ls-lint Guide: Enforce Directory and Filename Conventions in Milliseconds

Every growing repository eventually suffers the same quiet drift: one engineer creates `UserProfile.tsx`, another adds `user-settings.tsx`, a third drops `account_helper.ts` in the same folder, and nobody catches the inconsistency until code review—or never. **`ls-lint`** solves that problem with a single, zero-runtime-dependency Go binary that enforces directory and filename conventions across your entire filesystem in milliseconds.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://ls-lint.org/" target="_blank" rel="noopener noreferrer">ls-lint Official Website</a> · <a href="https://github.com/loeffel-io/ls-lint" target="_blank" rel="noopener noreferrer">loeffel-io/ls-lint (GitHub)</a> · <a href="https://github.com/loeffel-io/ls-lint/releases/tag/v2.3.2" target="_blank" rel="noopener noreferrer">v2.3.2 Release Notes</a></p>

<figure class="mfig">
  <img src="/images/ls-lint-guide/official-ls-lint-logo.avif" alt="Official ls-lint logo banner designed by Studio Ajot" width="960" height="260" loading="lazy" />
  <figcaption>Figure 1 — Official <code>ls-lint</code> identity banner (logo credit: <a href="https://www.studio-ajot.de/" target="_blank" rel="noopener noreferrer">Studio Ajot</a>). Source: <a href="https://github.com/loeffel-io/ls-lint" target="_blank" rel="noopener noreferrer">loeffel-io/ls-lint</a>.</figcaption>
</figure>

---

## 1. Plain-Language Primer: Core Terms & Acronyms

Because `ls-lint` sits at the intersection of filesystem layout, pattern matching, and automation pipelines, here is a quick reference for the technical terms used throughout this guide:

| Term / Acronym | Plain-Language Meaning |
| :--- | :--- |
| **Linter** | An automated static-analysis tool that checks code or project artifacts against predefined rules. Unlike ESLint or Ruff, `ls-lint` checks **directory and file names** (and counts) rather than file contents. |
| **Naming Conventions** | Standardized casing styles such as `kebab-case`, `snake_case`, `SCREAMING_SNAKE_CASE`, `camelCase`, `PascalCase`, and `lowercase`. |
| **Sub-extensions** | Multi-part file extensions such as `.d.ts`, `.spec.ts`, `.mock.ts`, or `.umd.js`. `ls-lint` matches them separately from plain `.ts` or `.js` files. |
| **Wildcard Extensions** | Extension selectors using `*` (such as `.*`, `.*.js`, or `.*.*.go`, added in `v2.3.0`) to cover arbitrary extensions without enumerating each one. |
| **Glob Pattern** | A concise wildcard syntax for matching paths: `*` matches within one path segment, `**` matches across nested directories, and `{a,b}` matches alternative names. |
| **Regex (Regular Expression)** | A formal pattern-matching language. In `ls-lint`, `regex:<pattern>` matches `^<pattern>$` against the filename (without extension) or directory basename. |
| **Negation (`!`)** | Prefixing a regex pattern with `!` (for example, `regex:![0-9]+`) inverts the match so files matching the pattern fail linting. |
| **Directory Substitution (`${0}`)** | Back-reference tokens inside `regex:` patterns that substitute ancestor folder names (`${0}` = parent directory, `${1}` = grandparent directory, and so on). |
| **YAML (YAML Ain't Markup Language)** | A human-readable configuration format using indentation. `ls-lint` reads `.ls-lint.yml` or `.ls-lint.yaml`. |
| **CLI (Command-Line Interface)** | Terminal flags (such as `--config`, `--workdir`, `--warn`, `--error-output-format json`) passed when running `ls-lint`. |
| **Exit Code** | The integer status a process returns to the shell or CI runner: `0` means success, `1` means lint violations found, and non-zero fatal exits signal configuration or I/O errors. |
| **CI/CD (Continuous Integration / Continuous Delivery)** | Automated pipelines (such as GitHub Actions) that run `ls-lint` on every pull request before code merges. |
| **Pre-commit Hook** | A local Git hook (commonly wired through Husky and `lint-staged`) that lints staged files before a commit succeeds. |
| **Monorepo** | A single repository hosting multiple packages, apps, or services—an environment where naming drift spreads quickly without automated enforcement. |
| **Static Binary** | A self-contained compiled executable that bundles everything it needs and runs without installing Node.js, Python, or another runtime. |
| **MIT License** | A short, permissive open-source license allowing commercial use, modification, and distribution with attribution and no copyleft obligations. |

---

## 2. Project Snapshot & Why Teams Use `ls-lint`

Created in February 2020 by **Lucas Löffel (`loeffel-io`)** in Berlin, `ls-lint` is built to be boring, fast, and dependable. As of **December 26, 2026**, the project stands at:

| Metric / Attribute | Verified Value |
| :--- | :--- |
| **Latest Release** | **`v2.3.2`** (published **October 17, 2026**) |
| **License** | **MIT License** (`Copyright © 2020 - 2026 Lucas Löffel`) |
| **Language & Runtime** | **Go** (`module github.com/loeffel-io/ls-lint/v2`, `go 1.27.2` in `master/go.mod`) |
| **Direct Dependencies** | **3 direct dependencies:** `doublestar/v4` (`v4.10.2`), `go.yaml.in/yaml/v3` (`v3.0.5`), `golang.org/x/sync` (`v0.24.0`) |
| **Build System** | **Bazel** (Google's open-source build system; `//cmd/ls_lint:ls-lint`) + GitHub Actions CI |
| **GitHub Popularity** | **2,445 stars**, **48 forks**, **55 open issues** (2026-12-26) |
| **npm Downloads** | **`20M+`** total downloads reported by the official README badge *(note: the `ls-lint.org` homepage badge still displays `16M+`)* |
| **Unicode Support** | Full Unicode support across filenames and directory names |
| **Logo Credit** | Studio Ajot |

Unlike ESLint plugins that only inspect JavaScript or TypeScript files—and require a Node.js toolchain just to check filenames—`ls-lint` operates **across every language and file type in the repository** (Go, Rust, Python, Markdown, YAML, SQL, images, Bazel files) from one unified config.

<figure class="mfig">
  <img src="/images/ls-lint-guide/official-terminal-demo.avif" alt="Official ls-lint README terminal output demonstrating fast directory and filename rule violation detection" width="1200" height="317" loading="lazy" />
  <figcaption>Figure 2 — Official terminal demo frame from the <code>ls-lint</code> README illustrating rule enforcement and violation reporting. Source: <a href="https://github.com/loeffel-io/ls-lint" target="_blank" rel="noopener noreferrer">loeffel-io/ls-lint</a>.</figcaption>
</figure>

---

## 3. Installation Options

Choose the installation path that matches your local machine or CI runner:

| Method | Command / Configuration | Notes |
| :--- | :--- | :--- |
| **Prebuilt Static Binary (cURL)** | `curl -sL -o ls-lint https://github.com/loeffel-io/ls-lint/releases/download/v2.3.2/ls-lint-linux-amd64 && chmod +x ls-lint && ./ls-lint` | Available for Linux (`amd64`, `arm64`, `s390x`, `ppc64le`), macOS (`amd64`, `arm64`), and Windows (`ls-lint-windows-amd64.exe`). Releases include `checksums.txt`. |
| **Bun (local / ephemeral)** | `bun add -d @ls-lint/ls-lint@v2.3.2` or `bunx @ls-lint/ls-lint@v2.3.2` | Convenient in JavaScript/TypeScript workspaces using Bun. |
| **npm / npx** | `npm install -D @ls-lint/ls-lint@v2.3.2` or `npx @ls-lint/ls-lint@v2.3.2` | Cross-platform wrapper; global install also works (`npm install -g @ls-lint/ls-lint@v2.3.2`). |
| **Homebrew** | `brew install ls-lint` | macOS and Linux (tracks stable releases; no beta builds). |
| **GitHub Actions** | `uses: ls-lint/action@v2` | Official Action maintained at `ls-lint/action`. |
| **Docker** | `docker run --rm -v /path/to/project:/data lslintorg/ls-lint:1.11.2` | Built on Google Distroless. **Important:** official v2.3 docs note that the `v2.x` Docker image is still pinned to `1.11.2` due to an upstream issue—use the static binary or GitHub Action for `v2.3.2`. |
| **Bazel / Source** | `bazel build //cmd/ls_lint:ls-lint` | Builds directly from source on macOS (`arm64`), Linux (`amd64`), and Windows (`amd64`). |

---

## 4. Built-in Rules (`v2.3.2`) & Critical Breaking Changes

> **Important version accuracy note (`v2.3.0` & `v2.0.0`):**
> - **`pointcase` / `point.case` was REMOVED in `v2.3.0` (July 2024)** as a breaking change. Many older blog posts and `v2.0–v2.2` tutorials still list it—do not use it on `v2.3.x`. Use `regex:` if you need dot-separated filenames, or rely on sub-extension rules.
> - **Spaces around `|` are REQUIRED since `v2.0.0`.** Combine multiple rules with `camelCase | PascalCase` (leading and trailing spaces). That frees bare `|` inside `regex:` patterns for normal regex alternation such as `regex:(Schema|Resolver)(_test)?`.

`ls-lint v2.3.2` ships exactly **8 active built-in rules**:

<figure class="mfig">
  <img src="/images/ls-lint-guide/fig01-naming-conventions.svg" alt="Overview diagram of the 8 active built-in rules in ls-lint v2.3.2 plus the v2.3.0 pointcase removal callout" width="600" height="972" loading="lazy" />
  <figcaption>Figure 3 — All 8 active built-in rules in <code>ls-lint v2.3.2</code> (6 casing rules, <code>regex</code>, and <code>exists</code>), highlighting the <code>v2.3.0</code> removal of <code>pointcase</code> and the spaced <code>|</code> OR operator.</figcaption>
</figure>

### Static Cheat-Sheet: All 8 Active Rules

| Rule Key | Alias | Allowed Pattern / Behavior | Example Passing Name |
| :--- | :--- | :--- | :--- |
| `lowercase` | — | Every letter must be lowercase; non-letter characters are ignored. | `v2-config.2026.yml` |
| `camelcase` | `camelCase` | Starts lowercase; only letters and digits allowed. | `userProfileCard.ts` |
| `pascalcase` | `PascalCase` | Starts uppercase; only letters and digits allowed. | `UserProfileCard.tsx` |
| `snakecase` | `snake_case` | Lowercase letters, digits, and underscores (`_`) only. | `user_profile_card.py` |
| `screamingsnakecase` | `SCREAMING_SNAKE_CASE` | Uppercase letters, digits, and underscores (`_`) only. | `README.md`, `BUILD.bazel` |
| `kebabcase` | `kebab-case` | Lowercase letters, digits, and hyphens (`-`) only. | `user-profile-card.js` |
| `regex` | — | Anchored match `^{pattern}$` against filename (without extension) or dir basename. Supports `!` negation and `${0}`/`${1}` dir substitutions. | `regex:${0}`, `regex:![0-9]+` |
| `exists` | — | Requires exact count `N` or inclusive range `N-M` (non-recursive) of matching files or subdirectories (with `.dir`). | `.*: exists:0`, `.md: exists:1-3` |

---

## 5. Configuration Syntax: `.ls-lint.yml`

A configuration file has two top-level keys:
- **`ls`**: maps directory paths (and glob patterns) to extension, sub-extension, wildcard extension, or `.dir` rules.
- **`ignore`**: lists files, directories, or glob patterns to skip entirely (such as `.git`, `node_modules`, `"**/*.png"`, or `bazel-*`).

### Canonical Example (Sub-extensions, Wildcards, & Directory Substitutions)

```yaml
ls:
  packages/*/{src,__tests__}:
    .js: kebab-case
    .ts: camelCase | PascalCase
    .d.ts: camelCase
    .spec.ts: camelCase | PascalCase
    .mock.ts: camelCase

  components/*:
    .ts: regex:${0}
    tests:
      .*: exists:0
      .test.ts: regex:${1}

ignore:
  - node_modules
```

Key mechanics demonstrated above:
- **`.dir`**: Enforces naming rules on directory names themselves (applies recursively unless overridden deeper in the tree).
- **Spaced `|` OR operator**: `.ts: camelCase | PascalCase` accepts either casing rule.
- **Directory substitutions (`${0}`, `${1}`)**: Inside `components/button/`, `regex:${0}` requires `button.ts`. Inside `components/button/tests/`, `${1}` refers to the grandparent directory (`button`), requiring `button.test.ts` while `.*: exists:0` forbids every other extension.
- **Glob & brace expansion**: `packages/*/{src,__tests__}` applies one rule block to both `src` and `__tests__` inside every package.

### Real-World Dogfooding: `ls-lint`'s Own `.ls-lint.yml`

The `ls-lint` repository enforces strict rules on itself, including blocking stray image files and enforcing uppercase Markdown and Bazel files:

```yaml
ls:
  .dir: snake_case
  .*: snake_case
  .*.*: snake_case
  .*.*.*: exists:0
  .png: exists:0
  .jpg: exists:0
  .md: SCREAMING_SNAKE_CASE
  .bazel: SCREAMING_SNAKE_CASE
  .bazel.lock: SCREAMING_SNAKE_CASE
  examples/**: # allow only .yml files
    .dir: snake_case
    .*: exists:0
    .yml: kebab-case
  assets/**: # allow only .png files
    .dir: snake_case
    .*: exists:0
    .png: kebab-case
ignore:
  - .git
  - .github
  - genhtml
  - bazel-*
  - gha-*
  - deployments/npm/pnpm-lock.yaml
  - deployments/docker
  - .crush
```

### How `.ls-lint.yml` Rules Resolve

Understanding resolution order prevents subtle surprises when mixing root defaults, wildcards, and subdirectory overrides:

<figure class="mfig">
  <img src="/images/ls-lint-guide/fig02-config-resolution-flow.svg" alt="Five-step ls-lint configuration resolution pipeline from workdir discovery through ignore filtering, path matching, specificity ranking, and exit code evaluation" width="600" height="846" loading="lazy" />
  <figcaption>Figure 4 — Five-step <code>.ls-lint.yml</code> resolution pipeline: config merging, <code>ignore</code> filtering, directory/glob matching, extension specificity (exact sub-extension before wildcard), and rule evaluation to exit code.</figcaption>
</figure>

---

## 6. CLI Flags, Positional Paths & Exit Codes

Usage: `ls-lint [options] [file|dir]*`

| Flag | Default | Purpose |
| :--- | :--- | :--- |
| `--config <path>` | `.ls-lint.yml` | **Repeatable.** Load multiple YAML configs in order; later files override matching `ls` keys (`maps.Copy`) while `ignore` lists are concatenated, sorted, and deduplicated. |
| `--workdir <dir>` | `.` | Change the working directory before walking the filesystem. |
| `--error-output-format <fmt>` | `text` | Choose `text` (human-readable) or `json` (JavaScript Object Notation; machine-readable for CI parsers, editors, and `lint-staged`). |
| `--warn` | `false` | Print violations to `stdout` instead of `stderr` and exit `0`—ideal for gradual rollout in legacy repositories. |
| `--debug` | `false` | Print the computed `ls` index, `ignore` index, every visited/skipped path, and timing/count statistics to `stdout`. |
| `--version` | `false` | Print `ls-lint <Version>` and `go <runtime.Version()>` and exit `0`. |
| `--help` | — | Display usage and default flag values. |
| `[file\|dir]*` | *(entire workdir)* | Optional positional paths (added in `v2.3.0`) to lint only changed or staged files/directories. |

**Exit Codes:**
- **`0`**: No violations found, `--version` requested, or violations emitted under `--warn`.
- **`1`**: One or more lint violations found (without `--warn`); diagnostics are written to `stderr`.
- **Non-zero fatal (`log.Fatal`)**: Unreadable config file, invalid YAML syntax, path normalization error, or filesystem failure.

---

## 7. Performance & Real-World Adopters

`ls-lint` describes itself as linting *"thousands of files and directories in milliseconds."* Rather than inventing unverified benchmark charts, it is worth stating clearly that **no formal multi-tool benchmark table is published on `ls-lint.org` or in the README**. The official published timing comes from a `--debug` run on `ls-lint`'s own repository (documented in the `v2.2.0` changelog):

- **Elapsed time:** `1 ms`
- **Visited files:** `61` (`5` skipped)
- **Visited directories:** `24` (`3` skipped)

**Why it stays fast:** `ls-lint` compiles to a native Go binary with only 3 direct dependencies, walks the filesystem directly with Go's `os.DirFS`, uses `golang.org/x/sync` for concurrent work, and evaluates compiled globs/regexes without booting a Node.js or Python runtime.

### Notable Real-World Adopters

Projects and engineering organizations cited in the official `ls-lint` README and documentation include:

- **Frontend & JS Ecosystem:** Vue.js 2 (an early PR accepted by Evan You), Nuxt.js, Terser
- **DevTools & Infrastructure:** Renovate (`renovatebot/renovate`), Ansible (`ansible/ansible-hub-ui`), Buildkite (`buildkite/docs`)
- **Enterprise Open Source:** ByteDance (`web-infra-dev/garfish`), Huawei (`DevCloudFE/vue-devui`), Philips (`philips-software/amp-embedded-infra-lib`), Red Hat (`pulp/pulp-ui`)

---

## 8. Practical CI/CD, Pre-commit & Monorepo Workflows

### GitHub Actions (`ls-lint/action@v2`)

```yaml
name: ls-lint
on: [pull_request, push]

jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: ls-lint/action@v2
        # optional inputs: config, workdir, error-output-format, warn, debug, paths
```

### Extending a Shared Organization Config in a Monorepo

Layer a global baseline config with a repository-specific override using repeatable `--config` flags:

```bash
ls-lint \
  --config node_modules/@your-company/ls-lint-global-config/.ls-lint.yml \
  --config .ls-lint.yml
```

### Pre-commit Checks with `lint-staged` / Husky (`v2.3+`)

Because `v2.3.0` added positional `[file|dir]*` arguments and JSON output, `lint-staged` can lint only staged files on every commit:

```json
{
  "*": "ls-lint --error-output-format json"
}
```

*(Omit `--error-output-format json` when you prefer plain terminal text for local developers.)*

### Gradual Rollout Strategy for Legacy Repositories

1. **Start in audit mode:** Run `ls-lint --warn` in CI so the team sees existing violations without blocking pull requests.
2. **Lock down new code first:** Scope `.ls-lint.yml` rules to active directories (for example, `apps/web/src/**`) while listing legacy folders under `ignore`.
3. **Flip to strict mode:** Remove `--warn`, enforce `ls-lint/action@v2` as a required PR check, and shrink the `ignore` list over time.

---

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://ls-lint.org/" target="_blank" rel="noopener noreferrer">ls-lint Official Website</a> · <a href="https://github.com/loeffel-io/ls-lint" target="_blank" rel="noopener noreferrer">loeffel-io/ls-lint (GitHub)</a> · <a href="https://github.com/loeffel-io/ls-lint/releases/tag/v2.3.2" target="_blank" rel="noopener noreferrer">v2.3.2 Release Notes</a> · <a href="https://github.com/loeffel-io/ls-lint/blob/master/LICENSE" target="_blank" rel="noopener noreferrer">MIT License</a> · <a href="https://ls-lint.org/2.3/getting-started/introduction.html" target="_blank" rel="noopener noreferrer">Docs: Introduction (v2.3)</a> · <a href="https://ls-lint.org/2.3/getting-started/installation.html" target="_blank" rel="noopener noreferrer">Docs: Installation (v2.3)</a> · <a href="https://ls-lint.org/2.3/configuration/the-basics.html" target="_blank" rel="noopener noreferrer">Docs: The Basics (v2.3)</a> · <a href="https://ls-lint.org/2.3/configuration/the-rules.html" target="_blank" rel="noopener noreferrer">Docs: The Rules (v2.3)</a> · <a href="https://ls-lint.org/2.3/configuration/the-command-line-interface.html" target="_blank" rel="noopener noreferrer">Docs: CLI (v2.3)</a> · <a href="https://ls-lint.org/2.3/prologue/changelog.html" target="_blank" rel="noopener noreferrer">Docs: Changelog (v2.3)</a> · <a href="https://ls-lint.org/blog/announcements/v2.3.0.html" target="_blank" rel="noopener noreferrer">v2.3.0 Announcement</a> · <a href="https://github.com/ls-lint/action" target="_blank" rel="noopener noreferrer">ls-lint/action (GitHub)</a> · <a href="https://formulae.brew.sh/formula/ls-lint" target="_blank" rel="noopener noreferrer">Homebrew Formula</a> · <a href="https://www.npmjs.com/package/@ls-lint/ls-lint" target="_blank" rel="noopener noreferrer">npm Package (@ls-lint/ls-lint)</a></p>
