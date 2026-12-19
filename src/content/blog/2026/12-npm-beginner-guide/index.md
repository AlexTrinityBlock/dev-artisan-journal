---
title: "From Zero to Your First npm Package: Ecosystem, Account Setup, and Publishing"
description: "A complete beginner's guide to npm: understand the JavaScript package ecosystem, package.json, SemVer, 2026 account security (2FA, session tokens, OIDC Trusted Publishing), and publish your first package step by step."
pubDate: 2026-12-19T12:35:00+01:00
category: "Engineering"
tags: ["npm", "JavaScript", "Node.js", "Package Manager", "package.json", "Semantic Versioning", "CLI", "Open Source", "Web Development", "Two-Factor Authentication", "OIDC", "Trusted Publishing", "Tutorial", "Developer Tools", "Beginner Guide"]
featured: false
author: "Alex.Hsiao"
readTime: "10 min read"
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover for the npm beginner guide showing the three pillars of the npm ecosystem, account security setup, and the first package publishing workflow"
---

# From Zero to Your First npm Package: Ecosystem, Account Setup, and Publishing

Every JavaScript developer eventually runs a command like `npm install`. Behind that short line sits the largest open-source software catalog in the world. This step-by-step tutorial assumes zero prior packaging experience: we will build a clear mental model of the **npm** ecosystem, register an account with up-to-date **2026 security settings** (so you do not get tripped up by outdated blog posts), and build, test, and publish your very first reusable package.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://docs.npmjs.com/about-npm" target="_blank" rel="noopener noreferrer">About npm | npm Docs</a> · <a href="https://github.com/npm/cli" target="_blank" rel="noopener noreferrer">GitHub - npm/cli: the package manager for JavaScript</a> · <a href="https://docs.npmjs.com/creating-a-new-npm-user-account" target="_blank" rel="noopener noreferrer">Creating a new user account on the public registry | npm Docs</a> · <a href="https://github.blog/changelog/2025-12-09-npm-classic-tokens-revoked-session-based-auth-and-cli-token-management-now-available/" target="_blank" rel="noopener noreferrer">npm classic tokens revoked, session-based auth and CLI token management now available - GitHub Changelog</a> · <a href="https://docs.npmjs.com/trusted-publishers" target="_blank" rel="noopener noreferrer">Trusted publishing for npm packages | npm Docs</a></p>

---

## Part 1 — Understanding the npm Ecosystem

Think of **npm** as an **App Store—or a standardized parts warehouse—for JavaScript developers**. When you build a web app, you do not need to write your own date formatter, HTTP client, or testing framework from scratch. Instead, you pull well-tested building blocks ("packages") off the shelf, and when you write a helpful utility of your own, you can put it back on the shelf for others to use.

<figure class="mfig">
  <img src="/images/npm-beginner-guide/npm-brand-ecosystem.avif" alt="Official npm brand visual representing the JavaScript package manager ecosystem" width="1200" height="420" loading="lazy" />
  <figcaption>Figure 1 — The <code>npm</code> brand visual representing the world's largest JavaScript package ecosystem. Source: <a href="https://github.com/npm/cli" target="_blank" rel="noopener noreferrer">GitHub - npm/cli: the package manager for JavaScript</a>.</figcaption>
</figure>

> **Fun official fact:** Even though almost everyone guesses that `npm` stands for "Node Package Manager," it is **not** officially an acronym. The official command-line (CLI) repository (`npm/cli`) describes itself simply as *"npm - a JavaScript package manager."* Historically, the project deliberately treated the lowercase name `npm` as a standalone word rather than expanding it.

### The Three Pillars of npm

Everything you do with npm revolves around three connected components:

1. **The Website (`npmjs.com`)** — Your browser storefront. You use it to search for packages, read documentation, inspect weekly download stats, check security notices, and manage your account or organization settings.
2. **The CLI — Command-Line Interface (`npm`)** — The text-based tool you run in your terminal. Commands like `npm install`, `npm run test`, `npm login`, and `npm publish` all talk to the registry for you.
3. **The Registry (`registry.npmjs.org`)** — A massive public database that stores JavaScript packages, their version histories, metadata, and integrity checksums.

<figure class="mfig">
  <img src="/images/npm-beginner-guide/npm-three-pillars.svg" alt="Diagram illustrating the three pillars of npm: Website (npmjs.com), CLI (npm), and Registry (registry.npmjs.org), connected to a local JavaScript project" width="960" height="400" loading="lazy" />
  <figcaption>Figure 2 — How the three pillars of <code>npm</code> connect your local project folder (<code>package.json</code>, <code>package-lock.json</code>, and <code>node_modules/</code>) to the public ecosystem. Source: <a href="https://docs.npmjs.com/about-npm" target="_blank" rel="noopener noreferrer">About npm | npm Docs</a>.</figcaption>
</figure>

### Relationship with Node.js

**npm comes bundled with Node.js** (the runtime that lets you run JavaScript outside a web browser, on your computer or a server). When you download and install Node.js (the recommended **LTS** — Long-Term Support — release is best for beginners), you automatically get the `npm` CLI at the same time. Open your terminal and verify both versions:

```bash
node -v
npm -v
```

You should see two version numbers printed (for example, `v22.x.x` and `11.x.x`). If your terminal says "command not found," install Node.js first by following the official guide in [Downloading and installing Node.js and npm | npm Docs](https://docs.npmjs.com/downloading-and-installing-node-js-and-npm).

### Core Files Inside Every npm Project

When you run `npm init` and install a few libraries, three main artifacts appear in your project folder:

| File / Field | Analogy | What It Actually Does | Commit to Git? |
| :--- | :--- | :--- | :--- |
| **`package.json`** | The **recipe card** | A **JSON** (*JavaScript Object Notation*, plain-text structured data) file listing your project's name, version, entry point, scripts, and the *ranges* of packages it needs. | **Yes** |
| **`package-lock.json`** | The **exact shopping receipt** | The **lockfile**: records the exact resolved version, download URL, and cryptographic integrity hash of every package (including sub-dependencies) so every teammate gets the same install. | **Yes** |
| **`node_modules/`** | The **full pantry** | Holds the actual downloaded source code of all installed packages. It is huge and easily recreated with `npm install`. | **No** (add to `.gitignore`) |
| **`dependencies`** | Ingredients **for the finished dish** | Libraries required when your app or package actually runs in production (e.g., `chalk`, `express`, `react`). | Inside `package.json` |
| **`devDependencies`** | **Kitchen tools** used while cooking | Tools needed only during development, testing, linting, or bundling (e.g., `vitest`, `eslint`, `typescript`). | Inside `package.json` |

### Semantic Versioning (SemVer)

Packages on npm follow **Semantic Versioning** (`MAJOR.MINOR.PATCH`), a three-number contract that tells users how risky an upgrade might be:

- **`MAJOR`** (first number): Incremented for **breaking changes** that might require users to update their code.
- **`MINOR`** (second number): Incremented for **new features** added in a backward-compatible way.
- **`PATCH`** (third number): Incremented for **backward-compatible bug fixes**.

Inside `package.json`, you will frequently see two symbols in front of a version number:

- **Caret (`^1.2.3`)** — The default when you run `npm install`. Allows **minor and patch** updates that keep the leftmost non-zero digit unchanged (so `^1.2.3` matches `>=1.2.3 <2.0.0`).
- **Tilde (`~1.2.3`)** — More conservative. Allows **patch** updates only when a minor version is specified (so `~1.2.3` matches `>=1.2.3 <1.3.0`).

<figure class="mfig">
  <img src="/images/npm-beginner-guide/npm-semver-anatomy.svg" alt="Diagram breaking down Semantic Versioning MAJOR.MINOR.PATCH numbers and comparing caret (^) versus tilde (~) version ranges" width="960" height="360" loading="lazy" />
  <figcaption>Figure 3 — Anatomy of a Semantic Versioning (<code>MAJOR.MINOR.PATCH</code>) number and how caret (<code>^</code>) and tilde (<code>~</code>) ranges control automatic updates. Source: <a href="https://docs.npmjs.com/about-semantic-versioning" target="_blank" rel="noopener noreferrer">About semantic versioning | npm Docs</a>.</figcaption>
</figure>

### npm vs. Yarn vs. pnpm vs. Bun

You will see other JavaScript package managers mentioned in tutorials. The good news is that **all four read `package.json` and download packages from the npm registry**. Here is a neutral, side-by-side overview:

| Tool | Bundled With Node.js? | Lockfile | Disk / Install Strategy | Good to Know |
| :--- | :--- | :--- | :--- | :--- |
| **`npm`** | **Yes** (built-in) | `package-lock.json` | Standard `node_modules/` tree | Universal default; zero extra setup required for beginners. |
| **`Yarn`** | No | `yarn.lock` | Classic `node_modules/` or Plug'n'Play (PnP, no `node_modules/` folder) | Popular in large monorepos (one repo holding multiple projects); strong workspace tooling. |
| **`pnpm`** | No | `pnpm-lock.yaml` | Content-addressable global store + symlinks (shortcuts to shared files) | Very disk-efficient; strict dependency isolation prevents phantom imports. |
| **`Bun`** | No (separate runtime) | `bun.lock` | Fast native cache + all-in-one runtime | Bundles a runtime, test runner, bundler, and package manager in one binary. |

> **Why this tutorial uses `npm` commands:** Because `npm` ships directly with Node.js and powers the official publishing documentation, learning `npm` first gives you the universal baseline. Once you are comfortable with `package.json`, SemVer, and the registry, switching to `pnpm`, `Yarn`, or `Bun` for daily installs is straightforward.

---

## Part 2 — Registering an npm Account & Configuring 2026 Security

You do **not** need an account to install public packages. You only need an account when you want to **publish** your own packages, manage organizations, or configure publishing permissions.

### Step 1: Sign Up in Your Browser

1. Open [https://www.npmjs.com/signup](https://www.npmjs.com/signup) in your browser.
2. Choose a **username**:
   - Must be **all lowercase** and URL-safe.
   - Avoid typos—your username can appear in every scoped package you publish (for example, `@alex-dev/hello-greet`).
3. Enter your **email address**:
   - **Privacy warning:** Your npm account email address is **publicly visible** on published package metadata and profile records. If you do not want to expose your personal inbox, use a dedicated alias or public-facing developer email.
4. Set a **strong, unique password** (a password manager is strongly recommended).
5. Click **Create an Account** and complete **email verification** by clicking the link npm sends to your inbox. **You cannot publish packages until your email is verified.**

### Step 2: Enable Two-Factor Authentication (2FA)

Before publishing anything, turn on **2FA** under your profile's **Account Settings**. Modern npm security strongly expects 2FA on publishing accounts, and it protects your users from supply-chain hijacking if your password ever leaks.

You have two main options:

- **Security keys / WebAuthn / Passkeys (Recommended):** Use a hardware key (such as a YubiKey) or your device's built-in biometrics (Touch ID, Face ID, Windows Hello) via **WebAuthn** (the browser security standard). It is phishing-resistant and fast.
- **Authenticator app (TOTP — Time-Based One-Time Password):** Use an app like 1Password, Authy, Google Authenticator, or Bitwarden to generate 6-digit rotating codes.

> **Do not skip your recovery codes.** Immediately after enabling 2FA, npm displays a set of one-time recovery codes. Save them in your password manager (or print and store them safely). If you lose your phone or security key, those codes are the only quick way back into your account.

### Step 3: Important 2025–2026 Auth & Token Changes

If you read an older tutorial telling you to "create a Classic Publish token and paste it into `.npmrc`," **stop and skip that advice**. npm overhauled authentication across late 2025 and 2026:

1. **Classic tokens are gone:** npm disabled creation of classic tokens on **November 5, 2025** and **permanently revoked all remaining classic tokens in December 2025** (see the [GitHub Changelog announcement](https://github.blog/changelog/2025-12-09-npm-classic-tokens-revoked-session-based-auth-and-cli-token-management-now-available/)).
2. **Interactive `npm login` uses short-lived session tokens:** Running `npm login` in your terminal now opens a browser/auth flow that issues a **2-hour session token** rather than a permanent credential. You can verify who is currently signed in with `npm whoami`.
3. **Granular Access Tokens (when you truly need a token):** For scripts or automated CI providers that do not yet support **OpenID Connect (OIDC)**, create a **Granular Access Token** scoped to the exact packages it needs. Write-enabled granular tokens are **capped at a maximum 90-day lifetime** and have **2FA enforced by default** (unless you explicitly opt into bypass-2FA only where unavoidable).
4. **Trusted Publishing via OIDC (recommended for CI/CD):** If you automate releases with **CI/CD** (Continuous Integration / Continuous Delivery) tools like **GitHub Actions**, **GitLab CI/CD**, or **CircleCI**, configure **Trusted Publishing**. Instead of storing a long-lived secret token in your repository settings, the CI runner proves its identity directly to npm using a short-lived OIDC token for each publish job.

---

## Part 3 — Build and Publish Your First npm Package

Now let's create a tiny, clean, modern ES Module (ESM) package called `hello-greet` and walk through the full lifecycle from empty folder to live release on `npmjs.com`.

### Step 1: Understand Package Naming Rules

Before creating your folder, choose between the two naming styles:

- **Unscoped package** (e.g., `hello-greet`): Shares one giant global namespace (a shared pool of unique names) on `npmjs.com`. Short, common names are usually already taken.
- **Scoped package** (e.g., `@your-username/hello-greet`): Lives under your own username (or organization) namespace, so you never collide with strangers. **Note:** On the public registry, scoped packages are treated as **private by default** when you run `npm publish`—to publish one for free as open source, pass the `--access public` flag on your first publish.

For all naming restrictions (lowercase only, no leading dots or underscores, URL-safe characters, 214-character limit), see [Package name guidelines | npm Docs](https://docs.npmjs.com/package-name-guidelines).

### Step 2: Initialize the Project Folder

Create a new directory and initialize `package.json` under your scope (replace `your-username` with your actual lowercase npm username):

```bash
mkdir hello-greet && cd hello-greet
npm init --scope=@your-username
```

Answer the prompts (or press Enter to accept defaults; we will refine `package.json` in a moment).

### Step 3: Write Your Module, Metadata, README, and License

Keep your first package intentionally small and readable. Here are the four files you need:

#### `index.js` — A minimal ESM module

```js
export function greet(name = "world") {
  const cleaned = String(name).trim() || "world";
  return `Hello, ${cleaned}! Welcome to npm.`;
}
```

#### `package.json` — Complete, beginner-friendly metadata

```json
{
  "name": "@your-username/hello-greet",
  "version": "1.0.0",
  "description": "A tiny beginner-friendly greeting helper published to npm.",
  "type": "module",
  "exports": "./index.js",
  "main": "./index.js",
  "files": [
    "index.js",
    "README.md",
    "LICENSE"
  ],
  "scripts": {
    "test": "node -e \"import('./index.js').then(m => { if (!m.greet('Ada').includes('Ada')) process.exit(1); console.log(m.greet('Ada')); })\""
  },
  "keywords": [
    "greeting",
    "hello",
    "beginner",
    "esm"
  ],
  "author": "Your Name <public-email@example.com>",
  "license": "MIT",
  "repository": {
    "type": "git",
    "url": "git+https://github.com/your-username/hello-greet.git"
  }
}
```

Key fields worth understanding:

- **`type: "module"`**: Tells Node.js to treat `.js` files as standard ES Modules (`import` / `export`).
- **`exports` & `main`**: Defines the official entry point when someone runs `import { greet } from "@your-username/hello-greet"`.
- **`files`**: Acts as an **allowlist** of what actually gets uploaded to npm, preventing accidental leaks of local notes, test fixtures, or `.env` files.

#### `README.md` — Short usage documentation

````markdown
# @your-username/hello-greet

A tiny greeting helper built as a first npm package.

## Install

```bash
npm install @your-username/hello-greet
```

## Usage

```js
import { greet } from "@your-username/hello-greet";

console.log(greet("Ada"));
// Hello, Ada! Welcome to npm.
```
````

#### `LICENSE` — Standard MIT license (permissive open-source license allowing reuse with attribution)

```text
MIT License

Copyright (c) 2026 Your Name

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

### Step 4: Preview and Test Locally Before Publishing

Never publish blindly. First run your quick smoke test, inspect the exact tarball (the compressed `.tgz` archive) contents without uploading anything, and optionally test it inside a throwaway folder using `npm link`:

```bash
# 1. Run your test script
npm test

# 2. Preview exactly which files will be packed and uploaded
npm pack --dry-run

# 3. Link globally for local testing from another folder
npm link
```

Check the output of `npm pack --dry-run` carefully. You should only see `package.json`, `index.js`, `README.md`, and `LICENSE`—no stray secrets or temporary files. To test it in another directory:

```bash
mkdir ../test-hello && cd ../test-hello
npm init -y
npm link @your-username/hello-greet
node --input-type=module -e "import { greet } from '@your-username/hello-greet'; console.log(greet('npm'));"
```

When finished testing, return to your package folder (`cd ../hello-greet`).

### Step 5: Log In and Publish

Now authenticate with your short-lived session token, verify your identity, and publish:

```bash
npm login
npm whoami
npm publish --access public
```

- For a **scoped package** (`@your-username/hello-greet`), `--access public` is required on the first publish (otherwise npm assumes you want a paid private package).
- For an **unscoped package** (`hello-greet`), plain `npm publish` is enough.

If everything succeeds, open `https://www.npmjs.com/package/@your-username/hello-greet` in your browser—your package is live!

<figure class="mfig">
  <img src="/images/npm-beginner-guide/npm-first-publish-flow.svg" alt="Six-step workflow diagram for publishing a first npm package: init, write module, dry-run and link test, login, publish public, and update or automate with OIDC Trusted Publishing" width="960" height="440" loading="lazy" />
  <figcaption>Figure 4 — End-to-end 6-step workflow for publishing your first <code>npm</code> package, including the recommended CI/CD upgrade path using OIDC Trusted Publishing. Source: <a href="https://docs.npmjs.com/creating-and-publishing-scoped-public-packages" target="_blank" rel="noopener noreferrer">Creating and publishing scoped public packages | npm Docs</a>.</figcaption>
</figure>

### Step 6: Release Updates with `npm version`

Whenever you fix a bug or add a feature, update the version number first—npm never lets you overwrite an already-published `name@version`:

```bash
# Bug fix: 1.0.0 -> 1.0.1
npm version patch

# New backward-compatible feature: 1.0.1 -> 1.1.0
npm version minor

# Breaking change: 1.1.0 -> 2.0.0
npm version major

# Publish the new version
npm publish
```

*(Once a scoped package is published as public, future `npm publish` calls keep it public automatically.)*

### Unpublish Rules vs. `npm deprecate`

Made a mistake? Understand npm's strict unpublish policy before deleting anything:

- **Within 72 hours of publishing:** You can generally unpublish a version if it is not depended on by other packages.
- **After 72 hours:** Unpublishing is only allowed when **all** of these conditions are met: no other packages in the registry depend on it, it has **fewer than 300 downloads in the last week**, and it has a **single owner/maintainer**.
- **Permanent side effects:** If you unpublish an entire package, its **name is locked for 24 hours** before anyone can publish it again. And even after deleting a specific `name@version`, **that exact version number can never be reused**.
- **Prefer `npm deprecate`:** For broken or retired releases, deprecation is safer and kinder to users because it keeps existing builds from breaking while showing a clear warning during `npm install`:

```bash
npm deprecate @your-username/hello-greet@1.0.0 "Fixed a bug in 1.0.1; please upgrade."
```

---

## Quick Beginner Checklist

- [ ] Node.js LTS installed (`node -v` and `npm -v` both respond).
- [ ] Account registered at `npmjs.com/signup` with a verified email address.
- [ ] 2FA enabled (passkey/security key or TOTP) and recovery codes saved safely.
- [ ] `package.json` includes `files`, `license`, `type: "module"`, and `exports`.
- [ ] `npm pack --dry-run` shows only intended files—zero secrets.
- [ ] First scoped publish run with `npm publish --access public`.
- [ ] Future CI/CD releases planned with **OIDC Trusted Publishing** instead of long-lived tokens.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://docs.npmjs.com/about-npm" target="_blank" rel="noopener noreferrer">About npm | npm Docs</a> · <a href="https://docs.npmjs.com/downloading-and-installing-node-js-and-npm" target="_blank" rel="noopener noreferrer">Downloading and installing Node.js and npm | npm Docs</a> · <a href="https://docs.npmjs.com/creating-a-new-npm-user-account" target="_blank" rel="noopener noreferrer">Creating a new user account on the public registry | npm Docs</a> · <a href="https://docs.npmjs.com/configuring-two-factor-authentication" target="_blank" rel="noopener noreferrer">Configuring two-factor authentication | npm Docs</a> · <a href="https://docs.npmjs.com/creating-and-viewing-access-tokens" target="_blank" rel="noopener noreferrer">Creating and viewing access tokens | npm Docs</a> · <a href="https://docs.npmjs.com/trusted-publishers" target="_blank" rel="noopener noreferrer">Trusted publishing for npm packages | npm Docs</a> · <a href="https://docs.npmjs.com/package-name-guidelines" target="_blank" rel="noopener noreferrer">Package name guidelines | npm Docs</a> · <a href="https://docs.npmjs.com/creating-and-publishing-scoped-public-packages" target="_blank" rel="noopener noreferrer">Creating and publishing scoped public packages | npm Docs</a> · <a href="https://docs.npmjs.com/about-semantic-versioning" target="_blank" rel="noopener noreferrer">About semantic versioning | npm Docs</a> · <a href="https://docs.npmjs.com/policies/unpublish" target="_blank" rel="noopener noreferrer">npm Unpublish Policy | npm Docs</a> · <a href="https://docs.npmjs.com/deprecating-and-undeprecating-packages-or-package-versions" target="_blank" rel="noopener noreferrer">Deprecating and undeprecating packages or package versions | npm Docs</a> · <a href="https://github.com/npm/cli" target="_blank" rel="noopener noreferrer">GitHub - npm/cli: the package manager for JavaScript</a> · <a href="https://github.blog/changelog/2025-12-09-npm-classic-tokens-revoked-session-based-auth-and-cli-token-management-now-available/" target="_blank" rel="noopener noreferrer">npm classic tokens revoked, session-based auth and CLI token management now available - GitHub Changelog</a></p>
