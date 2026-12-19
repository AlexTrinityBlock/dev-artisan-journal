---
title: "从零开始认识 npm：生态系统、申请账号到发布你的第一个包"
description: "专为初学者打造的 npm 完整入门指南：从白话理解 JavaScript 包生态系统、package.json、语义化版本（SemVer）、2026 最新账号安全（2FA、会话令牌、OIDC 可信发布），到手把手发布你的第一个包。"
pubDate: 2026-12-19T12:35:00+01:00
category: "Engineering"
tags: ["npm", "JavaScript", "Node.js", "Package Manager", "package.json", "Semantic Versioning", "CLI", "Open Source", "Web Development", "Two-Factor Authentication", "OIDC", "Trusted Publishing", "Tutorial", "Developer Tools", "Beginner Guide"]
featured: false
author: "Alex.Hsiao"
readTime: "10 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "npm 初学者完整入门指南封面，展示 npm 生态系统三大支柱、账号安全设置与首次发布包流程"
---

# 从零开始认识 npm：生态系统、申请账号到发布你的第一个包

每一位 JavaScript 开发者最终都会在终端输入 `npm install`。这行简短的命令背后，其实连接着全球规模最大的开源软件目录。这篇教程假设你完全没有包打包经验：我们会先用白话建立对 **npm** 生态系统的正确认知，接着带你以 **2026 年最新安全规范** 申请账号（避开网上早已过时的旧教程），最后亲手构建、测试并发布你的第一个可复用包。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://docs.npmjs.com/about-npm" target="_blank" rel="noopener noreferrer">About npm | npm Docs</a> · <a href="https://github.com/npm/cli" target="_blank" rel="noopener noreferrer">GitHub - npm/cli: the package manager for JavaScript</a> · <a href="https://docs.npmjs.com/creating-a-new-npm-user-account" target="_blank" rel="noopener noreferrer">Creating a new user account on the public registry | npm Docs</a> · <a href="https://github.blog/changelog/2025-12-09-npm-classic-tokens-revoked-session-based-auth-and-cli-token-management-now-available/" target="_blank" rel="noopener noreferrer">npm classic tokens revoked, session-based auth and CLI token management now available - GitHub Changelog</a> · <a href="https://docs.npmjs.com/trusted-publishers" target="_blank" rel="noopener noreferrer">Trusted publishing for npm packages | npm Docs</a></p>

---

## 第一部分：从零认识 npm 生态系统

你可以把 **npm** 想象成 **JavaScript 开发者的 App Store，或者是一座标准化零件仓库**。开发网页应用时，你不需要每次都重写日期格式化、HTTP 客户端或测试框架；相反，你可以直接从货架上取用经过验证的积木（“包”）。而当你写出一个实用的小工具时，也能把它放回货架上分享给全世界。

<figure class="mfig">
  <img src="/images/npm-beginner-guide/npm-brand-ecosystem.avif" alt="npm 官方品牌视觉，代表 JavaScript 包管理器生态系统" width="1200" height="420" loading="lazy" />
  <figcaption>图 1 — <code>npm</code> 官方品牌视觉，代表全球最大的 JavaScript 包生态系统。来源：<a href="https://github.com/npm/cli" target="_blank" rel="noopener noreferrer">GitHub - npm/cli: the package manager for JavaScript</a>。</figcaption>
</figure>

> **官方冷知识：** 虽然几乎所有人都以为 `npm` 是“Node Package Manager”的缩写，但它**官方上并不是缩写**。官方命令行工具（CLI）仓库（`npm/cli`）仅以 *"npm - a JavaScript package manager"* 来自我介绍。从历史上来看，项目刻意把小写的 `npm` 当作独立名称，而非任何缩写词的展开。

### npm 的三大支柱

你与 npm 的所有交互，都围绕着三个彼此相连的组件：

1. **网站（`npmjs.com`）** — 浏览器端的商店橱窗。你可以在这里搜索包、阅读说明文档、查看每周下载量、检查安全公告，并管理账号或组织设置。
2. **命令行界面 CLI（Command-Line Interface，`npm`）** — 你在终端里执行的命令工具。包括 `npm install`、`npm run test`、`npm login` 和 `npm publish`，都是由它替你与注册表通信。
3. **包注册表 Registry（`registry.npmjs.org`）** — 庞大的公共数据库，存放所有 JavaScript 包、历史版本、元数据与完整性校验和。

<figure class="mfig">
  <img src="/images/npm-beginner-guide/npm-three-pillars.zh-hans.svg" alt="说明 npm 三大支柱（网站 npmjs.com、CLI 工具 npm、包注册表 registry.npmjs.org）与本地 JavaScript 项目连接关系的架构图" width="960" height="400" loading="lazy" />
  <figcaption>图 2 — <code>npm</code> 三大支柱如何将本地项目文件夹（<code>package.json</code>、<code>package-lock.json</code> 与 <code>node_modules/</code>）连接至公共生态系统。来源：<a href="https://docs.npmjs.com/about-npm" target="_blank" rel="noopener noreferrer">About npm | npm Docs</a>。</figcaption>
</figure>

### 与 Node.js 的关系

**npm 随 Node.js（让你在浏览器之外的电脑或服务器上运行 JavaScript 的运行环境）一同内置安装。** 当你下载并安装 Node.js（对初学者而言，建议选择 **LTS** 长期支持版本），系统就会自动附上 `npm` CLI。打开终端输入以下命令确认两者的版本：

```bash
node -v
npm -v
```

屏幕上应该会输出两组版本号（例如 `v22.x.x` 和 `11.x.x`）。如果终端提示找不到命令，请先参考官方说明 [Downloading and installing Node.js and npm | npm Docs](https://docs.npmjs.com/downloading-and-installing-node-js-and-npm) 完成 Node.js 安装。

### 每个 npm 项目里的核心文件

当你执行 `npm init` 并安装几个库后，项目文件夹里会出现以下核心文件与字段：

| 文件／字段 | 白话比喻 | 实际作用 | 要提交到 Git 吗？ |
| :--- | :--- | :--- | :--- |
| **`package.json`** | **食谱卡片** | **JSON**（*JavaScript Object Notation*，纯文本结构化数据格式）文件，记录项目名称、版本、程序入口、脚本命令，以及所需的包版本*范围*。 | **要** |
| **`package-lock.json`** | **精确采购小票** | **锁文件（Lockfile）**：锁定每个包（含子依赖包）解析后的确切版本、下载来源与密码学完整性哈希，确保每位队友安装的结果完全一致。 | **要** |
| **`node_modules/`** | **塞满食材的储藏室** | 存放实际下载回来的包源代码。体积庞大，而且随时可以用 `npm install` 重新生成。 | **不要**（加入 `.gitignore`） |
| **`dependencies`** | **菜品本身**需要的食材 | 应用或包在生产运行期必须用到的库（例如 `chalk`、`express`、`react`）。 | 位于 `package.json` 内 |
| **`devDependencies`** | 做菜时用到的**厨房工具** | 仅在开发、测试、代码检查或打包阶段需要的工具（例如 `vitest`、`eslint`、`typescript`）。 | 位于 `package.json` 内 |

### 语义化版本（SemVer）

npm 上的包普遍遵循 **语义化版本（Semantic Versioning）** 格式 `MAJOR.MINOR.PATCH`，用三个数字告诉用户升级可能带来的风险：

- **`MAJOR`（主版本号）**：包含**破坏性变更（breaking changes）**，用户可能需要修改代码才能兼容。
- **`MINOR`（次版本号）**：新增**向下兼容的新功能**。
- **`PATCH`（修订版本号）**：修复**向下兼容的缺陷（bug fixes）**。

在 `package.json` 里，你常会看到版本号前面带着两种符号：

- **脱字符（`^1.2.3`）** — `npm install` 的默认值。允许更新**次版本与修订版本**，只要最左侧的非零数字不变即可（因此 `^1.2.3` 代表 `>=1.2.3 <2.0.0`）。
- **波浪号（`~1.2.3`）** — 相对保守。有指定次版本时，仅允许更新**修订版本**（因此 `~1.2.3` 代表 `>=1.2.3 <1.3.0`）。

<figure class="mfig">
  <img src="/images/npm-beginner-guide/npm-semver-anatomy.zh-hans.svg" alt="拆解语义化版本 MAJOR.MINOR.PATCH 数字含义并比较脱字符（^）与波浪号（~）更新范围的图解" width="960" height="360" loading="lazy" />
  <figcaption>图 3 — 语义化版本（<code>MAJOR.MINOR.PATCH</code>）结构拆解，以及脱字符（<code>^</code>）与波浪号（<code>~</code>）如何控制自动更新范围。来源：<a href="https://docs.npmjs.com/about-semantic-versioning" target="_blank" rel="noopener noreferrer">About semantic versioning | npm Docs</a>。</figcaption>
</figure>

### npm vs. Yarn vs. pnpm vs. Bun 对比

在其他教程中，你也会看到另外几款 JavaScript 包管理工具。好消息是：**这四款工具都读取 `package.json`，也都能从 npm 注册表下载包**。以下提供客观的横向对照：

| 工具 | 随 Node.js 内置？ | 锁文件（Lockfile） | 磁盘与安装策略 | 值得了解的重点 |
| :--- | :--- | :--- | :--- | :--- |
| **`npm`** | **是**（内置） | `package-lock.json` | 标准 `node_modules/` 树状结构 | 通用默认标准；初学者完全不需要额外安装。 |
| **`Yarn`** | 否 | `yarn.lock` | 传统 `node_modules/` 或 Plug'n'Play（PnP，无 `node_modules/` 文件夹） | 常见于大型 Monorepo（单个仓库管理多个项目）；工作区（Workspace）功能成熟。 |
| **`pnpm`** | 否 | `pnpm-lock.yaml` | 内容寻址全局存储 + 符号链接（symlink，指向共享文件的快捷方式） | 磁盘利用率极高；严格的依赖隔离可避免幽灵导入问题。 |
| **`Bun`** | 否（独立运行时） | `bun.lock` | 高速原生缓存 + 一体化运行时 | 将运行时、测试器、打包器与包管理器整合于单一二进制文件。 |

> **为什么本教程使用 `npm` 命令？** 因为 `npm` 直接随 Node.js 附带，也是官方发布流程文档的基准工具。先熟练 `package.json`、SemVer 与注册表运作原理之后，未来日常安装想切换到 `pnpm`、`Yarn` 或 `Bun` 都会非常轻松。

---

## 第二部分：申请 npm 账号与配置 2026 最新安全机制

你**不需要**账号就能安装公开包；只有当你打算**发布**自己的包、管理组织或配置发布权限时，才需要注册 npm 账号。

### 步骤 1：在浏览器注册账号

1. 打开浏览器前往 [https://www.npmjs.com/signup](https://www.npmjs.com/signup)。
2. 填写 **用户名（Username）**：
   - 必须**全部小写**且符合 URL 安全字符规定。
   - 请仔细检查拼写——这个名称可能会出现在你日后发布的每一个作用域包中（例如 `@alex-dev/hello-greet`）。
3. 填写 **电子邮箱（Email）**：
   - **公开隐私提醒：** 你的 npm 账号电子邮箱会**公开显示**在已发布包的元数据与公开记录里。若不想暴露个人主邮箱，建议使用专用的别名或公开开发者邮箱。
4. 设置一组**高强度且不重复的密码**（强烈建议配合密码管理器）。
5. 点击 **Create an Account**，并前往邮箱点击验证链接完成**邮箱验证**。**未验证邮箱前无法发布任何包。**

### 步骤 2：启用双因素认证（2FA）

在发布任何包之前，请先进入个人设置的 **Account Settings** 开启 **2FA（双因素认证）**。现代 npm 安全政策高度要求发布账号启用 2FA，避免密码一旦泄露就被用于供应链攻击。

你有两种主要选择：

- **安全密钥／WebAuthn／Passkey 通行密钥（推荐）：** 通过 **WebAuthn**（浏览器认证标准）使用硬件安全密钥（如 YubiKey）或设备内置生物识别（Touch ID、Face ID、Windows Hello），不仅操作快速，还具备抗钓鱼能力。
- **验证器 App（TOTP，基于时间的一次性密码）：** 使用 1Password、Authy、Google Authenticator 或 Bitwarden 等应用生成 6 位动态验证码。

> **千万别跳过恢复码（Recovery Codes）。** 启用 2FA 后，npm 会立即显示一组一次性恢复码。请马上存进密码管理器（或妥善打印保管）。万一手机或安全密钥丢失，这是你最快找回账号的渠道。

### 步骤 3：务必知道的 2025–2026 认证与令牌重大变更

如果你在旧文章里看到“去创建一组 Classic Publish Token，贴进 `.npmrc` 就能发布”的教程，**请立刻跳过那些过时做法**。npm 在 2025 年底至 2026 年全面翻新了认证机制：

1. **经典令牌（Classic Tokens）已全面退出历史：** npm 已于 **2025 年 11 月 5 日** 停用经典令牌的新增功能，并于 **2025 年 12 月永久撤销所有剩余的经典令牌**（详见 [GitHub Changelog 官方公告](https://github.blog/changelog/2025-12-09-npm-classic-tokens-revoked-session-based-auth-and-cli-token-management-now-available/)）。
2. **交互式 `npm login` 改发短效会话令牌：** 现在在终端执行 `npm login` 会启动浏览器／认证流程，并签发一组仅 **2 小时有效的会话令牌（session token）**，不再是永久凭证。你可以随时执行 `npm whoami` 确认当前登录身份。
3. **细粒度访问令牌（Granular Access Tokens）：** 若某些脚本或自动化 CI 环境尚未支持 **OpenID Connect（OIDC）** 而必须使用令牌，请改创建精确限制包范围的细粒度令牌。具备写入权限的细粒度令牌**最长有效期上限为 90 天**，且**默认强制启用 2FA**。
4. **OIDC 可信发布（Trusted Publishing，CI/CD 首选）：** 如果你通过 **CI/CD**（持续集成／持续交付）工具如 **GitHub Actions**、**GitLab CI/CD** 或 **CircleCI** 自动发布，建议直接配置**可信发布**。你完全不需要在仓库秘密变量里存放任何长期令牌，CI 运行器会在每次发布时直接通过短效 OIDC 令牌向 npm 证明身份。

---

## 第三部分：动手构建并发布你的第一个 npm 包

现在让我们创建一个简洁、现代化的 ES Module（ESM）包 `hello-greet`，完整走过从空文件夹到正式上线 `npmjs.com` 的每一步。

### 步骤 1：了解包命名规则

创建项目之前，先搞清楚两种命名方式：

- **无作用域包（Unscoped）**（例如 `hello-greet`）：所有人共用 `npmjs.com` 上同一个全局命名空间（共享的不重复名称池），简短常见的名字多半已被注册。
- **有作用域包（Scoped）**（例如 `@your-username/hello-greet`）：隶属于你的个人用户名（或组织）之下，不会与他人重名。**注意：** 在公共注册表上，有作用域包执行 `npm publish` 时**默认视为私有包**——首次免费公开发布时，必须加上 `--access public` 参数。

完整的命名限制（仅限小写、不可用点或下划线开头、须符合 URL 安全字符、上限 214 字符）可参考 [Package name guidelines | npm Docs](https://docs.npmjs.com/package-name-guidelines)。

### 步骤 2：初始化项目文件夹

创建新文件夹，并在你的作用域下初始化 `package.json`（请将 `your-username` 换成你自己的小写 npm 用户名）：

```bash
mkdir hello-greet && cd hello-greet
npm init --scope=@your-username
```

依照提示回答问题（也可以直接按 Enter 采用默认值，接下来我们会整理一份完整的 `package.json`）。

### 步骤 3：编写模块、元数据、README 与许可证

第一个包保持精简清晰最重要。你只需要准备这四个文件：

#### `index.js` — 最小可运行的 ESM 模块

```js
export function greet(name = "world") {
  const cleaned = String(name).trim() || "world";
  return `Hello, ${cleaned}! Welcome to npm.`;
}
```

#### `package.json` — 完整且对初学者友好的配置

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

几个特别值得记住的字段：

- **`type: "module"`**：告诉 Node.js 将 `.js` 文件视为标准 ES Modules（使用 `import` / `export`）。
- **`exports` 与 `main`**：定义用户执行 `import { greet } from "@your-username/hello-greet"` 时的正式入口。
- **`files`**：作为上传到 npm 的**白名单**，避免不小心把本地笔记、测试临时文件或 `.env` 机密一起打包上传。

#### `README.md` — 简洁的使用说明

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

#### `LICENSE` — 标准 MIT 许可证（宽松开源许可，保留版权声明即可自由复用）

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

### 步骤 4：发布前的本地预览与安全测试

千万不要盲目直接发布。先运行简易测试，再用 `npm pack --dry-run` 预览实际会被打包进压缩包（tarball，`.tgz` 格式）的文件清单，也可以用 `npm link` 在另一个测试文件夹模拟安装：

```bash
# 1. 运行测试脚本
npm test

# 2. 不实际上传，先预览会被打包进包的文件
npm pack --dry-run

# 3. 链接到全局，方便在其他文件夹进行本地测试
npm link
```

仔细确认 `npm pack --dry-run` 的输出内容，应该只包含 `package.json`、`index.js`、`README.md` 与 `LICENSE`，没有多余的机密或临时文件。接着到另一个目录模拟引用：

```bash
mkdir ../test-hello && cd ../test-hello
npm init -y
npm link @your-username/hello-greet
node --input-type=module -e "import { greet } from '@your-username/hello-greet'; console.log(greet('npm'));"
```

测试完成后，切回你的包文件夹（`cd ../hello-greet`）。

### 步骤 5：登录并正式发布

接着通过短效会话令牌登录、确认身份并执行发布：

```bash
npm login
npm whoami
npm publish --access public
```

- **有作用域包**（`@your-username/hello-greet`）：首次公开发布必须加上 `--access public`（否则 npm 会以为你要发布付费私有包）。
- **无作用域包**（`hello-greet`）：直接执行 `npm publish` 即可。

成功之后，打开浏览器访问 `https://www.npmjs.com/package/@your-username/hello-greet`，就能看到你刚上线的第一个包了！

<figure class="mfig">
  <img src="/images/npm-beginner-guide/npm-first-publish-flow.zh-hans.svg" alt="发布第一个 npm 包的 6 步骤流程图：初始化、编写模块、dry-run 与 link 测试、登录认证、公开发布、更新版本或升级为 OIDC 可信发布" width="960" height="440" loading="lazy" />
  <figcaption>图 4 — 发布第一个 <code>npm</code> 包的 6 步骤完整流程，以及推荐用于 CI/CD 自动化的 OIDC 可信发布升级路径。来源：<a href="https://docs.npmjs.com/creating-and-publishing-scoped-public-packages" target="_blank" rel="noopener noreferrer">Creating and publishing scoped public packages | npm Docs</a>。</figcaption>
</figure>

### 步骤 6：使用 `npm version` 发布新版本

之后只要修复 bug 或新增功能，都必须先递增版本号——npm 绝不允许覆盖已经发布过的 `name@version`：

```bash
# 缺陷修复：1.0.0 -> 1.0.1
npm version patch

# 向下兼容的新功能：1.0.1 -> 1.1.0
npm version minor

# 破坏性变更：1.1.0 -> 2.0.0
npm version major

# 发布新版本
npm publish
```

*（有作用域包在首次以公开方式发布后，后续再执行 `npm publish` 会自动维持公开状态。）*

### 取消发布（Unpublish）规则与 `npm deprecate`

不小心发布了有问题的版本吗？在尝试删除之前，先看清楚 npm 严格的取消发布政策：

- **发布后 72 小时内：** 只要没有其他包依赖它，通常可以取消发布。
- **超过 72 小时后：** 必须**同时满足**所有条件才允许取消发布：注册表内无其他包依赖它、**过去一周下载量少于 300 次**，且**仅有单一所有者／维护者**。
- **永久性限制：** 若取消发布整个包，该**包名称会被锁定 24 小时**；而且任何已删除的特定 `name@version` **版本号永久无法再次使用**。
- **优先改用 `npm deprecate`：** 若要标记有问题或已停更的版本，弃用（deprecate）会安全得多——它不会破坏既有用户的构建，又能在用户执行 `npm install` 时提示明确警告：

```bash
npm deprecate @your-username/hello-greet@1.0.0 "Fixed a bug in 1.0.1; please upgrade."
```

---

## 初学者发布前快速检查清单

- [ ] 已安装 Node.js LTS（`node -v` 与 `npm -v` 皆能正常输出版本）。
- [ ] 已于 `npmjs.com/signup` 完成注册并通过邮箱验证。
- [ ] 已启用 2FA（通行密钥／安全密钥或 TOTP）并妥善保存恢复码。
- [ ] `package.json` 已设置 `files`、`license`、`type: "module"` 与 `exports`。
- [ ] `npm pack --dry-run` 确认只打包了预期的文件，未夹带任何机密。
- [ ] 有作用域包首次发布时已加上 `npm publish --access public`。
- [ ] 未来的 CI/CD 自动发布规划采用 **OIDC 可信发布**，取代长期令牌。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://docs.npmjs.com/about-npm" target="_blank" rel="noopener noreferrer">About npm | npm Docs</a> · <a href="https://docs.npmjs.com/downloading-and-installing-node-js-and-npm" target="_blank" rel="noopener noreferrer">Downloading and installing Node.js and npm | npm Docs</a> · <a href="https://docs.npmjs.com/creating-a-new-npm-user-account" target="_blank" rel="noopener noreferrer">Creating a new user account on the public registry | npm Docs</a> · <a href="https://docs.npmjs.com/configuring-two-factor-authentication" target="_blank" rel="noopener noreferrer">Configuring two-factor authentication | npm Docs</a> · <a href="https://docs.npmjs.com/creating-and-viewing-access-tokens" target="_blank" rel="noopener noreferrer">Creating and viewing access tokens | npm Docs</a> · <a href="https://docs.npmjs.com/trusted-publishers" target="_blank" rel="noopener noreferrer">Trusted publishing for npm packages | npm Docs</a> · <a href="https://docs.npmjs.com/package-name-guidelines" target="_blank" rel="noopener noreferrer">Package name guidelines | npm Docs</a> · <a href="https://docs.npmjs.com/creating-and-publishing-scoped-public-packages" target="_blank" rel="noopener noreferrer">Creating and publishing scoped public packages | npm Docs</a> · <a href="https://docs.npmjs.com/about-semantic-versioning" target="_blank" rel="noopener noreferrer">About semantic versioning | npm Docs</a> · <a href="https://docs.npmjs.com/policies/unpublish" target="_blank" rel="noopener noreferrer">npm Unpublish Policy | npm Docs</a> · <a href="https://docs.npmjs.com/deprecating-and-undeprecating-packages-or-package-versions" target="_blank" rel="noopener noreferrer">Deprecating and undeprecating packages or package versions | npm Docs</a> · <a href="https://github.com/npm/cli" target="_blank" rel="noopener noreferrer">GitHub - npm/cli: the package manager for JavaScript</a> · <a href="https://github.blog/changelog/2025-12-09-npm-classic-tokens-revoked-session-based-auth-and-cli-token-management-now-available/" target="_blank" rel="noopener noreferrer">npm classic tokens revoked, session-based auth and CLI token management now available - GitHub Changelog</a></p>
