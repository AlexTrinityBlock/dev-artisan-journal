---
title: "如何打造可安装的 Agent Skill 与 Claude Code Plugin 仓库"
description: "以 AlexTrinityBlock/know-your-artifact 为实战范例，逐步演示如何用单一 GitHub 仓库同时支持 npx skills add、-a claude-code、/plugin marketplace add 与 /plugin install 四种安装方式。"
pubDate: 2026-12-19T15:50:00+01:00
category: "AI Engineering"
tags: ["Agent Skills", "Claude Code", "Plugins", "Developer Tools", "Open Source"]
keywords: ["Agent Skills", "Claude Code plugin", "npx skills add", "plugin marketplace", "SKILL.md", "marketplace.json", "plugin.json", "know-your-artifact", "AlexTrinityBlock", "skills.sh", "渐进式披露", "YAML frontmatter", "GitHub Actions", "CI 验证", "教程"]
featured: true
author: "Alex.Hsiao"
readTime: "10 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "编辑室风格封面图，呈现单一 Agent Skill 仓库如何同时服务 npx skills CLI 与 Claude Code Plugin Marketplace"
---

# 如何打造可安装的 Agent Skill 与 Claude Code Plugin 仓库

写出好用的提示词不难，难的是把工作流封装成有版本管理、可分享、一行命令就能安装到不同编程代理（Agent）的套件。只要搭配正确的目录结构与两个轻量的 **JSON**（JavaScript Object Notation，JavaScript 对象表示法）描述文件，单一 GitHub 仓库（Repository）就能同时支持跨代理的 `skills` **CLI**（Command-Line Interface，命令行界面）与原生的 Claude Code Plugin Marketplace——不需要构建步骤、不需要自建服务器，也不必再让用户手动复制粘贴。本文以 [`AlexTrinityBlock/know-your-artifact`](https://github.com/AlexTrinityBlock/know-your-artifact)（`@alextrinityblock/know-your-artifact` v0.1.0，**MIT** — Massachusetts Institute of Technology，麻省理工学院许可证 © 2026 Wei-Chun, Hsiao）为具体范例，这是一个“理解核验闸门（comprehension gate）”类型的 **Agent Skill**，要求 **LLM**（Large Language Model，大语言模型）在真正动工前，先以用户的母语教学并出题测验。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/AlexTrinityBlock/know-your-artifact" target="_blank" rel="noopener noreferrer">AlexTrinityBlock/know-your-artifact (GitHub)</a> · <a href="https://github.com/AlexTrinityBlock/know-your-artifact/blob/master/skills/know-your-artifact/SKILL.md" target="_blank" rel="noopener noreferrer">skills/know-your-artifact/SKILL.md</a> · <a href="https://github.com/vercel-labs/skills" target="_blank" rel="noopener noreferrer">vercel-labs/skills CLI</a> · <a href="https://www.skills.sh/" target="_blank" rel="noopener noreferrer">skills.sh Directory</a> · <a href="https://agentskills.io/home" target="_blank" rel="noopener noreferrer">Agent Skills Specification</a> · <a href="https://code.claude.com/docs/en/plugins/overview" target="_blank" rel="noopener noreferrer">Claude Code Plugins Overview</a> · <a href="https://code.claude.com/docs/en/plugins/create-marketplace" target="_blank" rel="noopener noreferrer">Create a Claude Code Plugin Marketplace</a></p>

<figure class="fig">
  <img src="/images/know-your-artifact/banner.avif" alt="know-your-artifact 官方横幅美术图，呈现 LLM 在执行工作前先向人类教学与测验的理解核验闸门流程" width="1200" height="675" loading="eager" />
  <figcaption>图 1 — 取自 <a href="https://github.com/AlexTrinityBlock/know-your-artifact" target="_blank" rel="noopener noreferrer">AlexTrinityBlock/know-your-artifact</a> 的官方横幅 <code>assets/banner.webp</code>。该仓库封装了一个在产出代码或文字前确保人类理解的 Agent Skill。</figcaption>
</figure>

## 目标：四条安装命令，一套仓库

发布 **Agent Skill**（以 `SKILL.md` 指令文件为核心、可搭配参考文档与脚本的可移植目录）时，最好让读者能用自己习惯的生态一键安装。请将 `<owner>` 换成你的 GitHub 账号或组织名称，`<repo>` 换成仓库名称。只要同时遵循两套约定，同一个仓库就能直接支持下列四条命令：

```bash
# 1. 通过 skills CLI 进行跨代理交互式安装
npx skills add <owner>/<repo>

# 2. 指定直接安装至 Claude Code
npx skills add <owner>/<repo> -a claude-code

# 3. 将 GitHub 仓库注册为 Claude Code Plugin Marketplace
/plugin marketplace add <owner>/<repo>

# 4. 从该 Marketplace 安装插件
/plugin install <plugin>@<marketplace>
```

以 `AlexTrinityBlock/know-your-artifact` 为实际范例，四条命令分别如下：

```bash
npx skills add AlexTrinityBlock/know-your-artifact
npx skills add AlexTrinityBlock/know-your-artifact -a claude-code
/plugin marketplace add AlexTrinityBlock/know-your-artifact
/plugin install know-your-artifact@know-your-artifact
```

### 四种安装命令对照表

| 命令 | 执行位置 | 读取的文件 | 适用场景 | 作用范围与行为 |
| :--- | :--- | :--- | :--- | :--- |
| `npx skills add <owner>/<repo>` | 系统终端 | `skills/<name>/SKILL.md` | 使用多种 AI 编程代理的跨平台团队 | 通过 `npx`（Node Package Execute）执行 [`vercel-labs/skills`](https://github.com/vercel-labs/skills) CLI，并交互式选择目标代理与安装范围 |
| `npx skills add <owner>/<repo> -a claude-code` | 系统终端 | `skills/<name>/SKILL.md` | 只需安装到 Claude Code 的脚本或 CI（持续集成）自动化流程 | 与上一条命令相同，但加上 `-a claude-code` 会跳过选择提示，直接针对 Claude Code 安装 |
| `/plugin marketplace add <owner>/<repo>` | Claude Code 内部 | `.claude-plugin/marketplace.json` | 注册可复用的插件目录（**Marketplace**，插件市场） | 将该 GitHub 仓库加入 Claude Code 的已知插件来源；本身尚未安装插件 |
| `/plugin install <plugin>@<marketplace>` | Claude Code 内部 | `.claude-plugin/plugin.json` 与 `skills/` | 完成 Claude Code 原生插件安装 | 依据 `<marketplace>` 内的 `source` 路径（此处为 `"./"`）解析 `<plugin>` 并启用其中的 Skill |

> **为什么同时支持双通道？** `skills` CLI（收录于 [skills.sh](https://www.skills.sh/)）遵循开放的 [Agent Skills 规范](https://agentskills.io/home)，专注于可移植的 `SKILL.md` 目录。Claude Code 原生的 `/plugin` 系统则在同一份 `skills/` 上层加上 Marketplace 发现、插件元数据与版本更新能力。同时支持两者只需要多维护两个极短的 JSON 文件。

<figure class="fig">
  <img src="/images/know-your-artifact/fig01-dual-channel-architecture.svg" alt="单色架构图，呈现单一 GitHub 仓库同时供应两条安装通道：npx skills CLI 读取 skills/SKILL.md，Claude Code /plugin 读取 .claude-plugin/marketplace.json 与 plugin.json" width="960" height="440" loading="lazy" />
  <figcaption>图 2 — 单一可安装仓库的双通道架构。两条分发路径最终都汇聚到同一份 <code>skills/&lt;skill-name&gt;/SKILL.md</code>，避免重复维护。</figcaption>
</figure>

## 参考仓库结构拆解（`know-your-artifact`）

以下为 [`AlexTrinityBlock/know-your-artifact`](https://github.com/AlexTrinityBlock/know-your-artifact) v0.1.0 的实际目录结构。每个文件的职责都很单纯，分别负责分发、发现、文档、许可或自动化验证：

```text
know-your-artifact/
├── .claude-plugin/
│   ├── marketplace.json          # 声明此仓库为 Plugin Marketplace
│   └── plugin.json               # 声明插件名称、版本、作者与许可
├── .github/
│   └── workflows/
│       └── validate.yml          # 自动验证 JSON、Frontmatter、README 与 npm pack
├── assets/
│   └── banner.webp               # 仓库主视觉（通过 package.json 一并打包）
├── skills/
│   └── know-your-artifact/
│       ├── SKILL.md              # 必备入口文件，含 YAML Frontmatter
│       ├── scripts/
│       │   └── .gitkeep          # 预留给可选辅助脚本的目录
│       └── references/
│           ├── INDEX.md          # 领域路由索引（Progressive Disclosure）
│           ├── coding/           # 7 份工程领域指南
│           │   ├── api-design.md
│           │   ├── cicd-and-deployment.md
│           │   ├── database.md
│           │   ├── design-patterns.md
│           │   ├── security.md
│           │   ├── tech-stack-selection.md
│           │   └── testing-and-qa.md
│           ├── art/              # 2 份视觉与界面指南
│           │   ├── accessibility.md
│           │   └── web-ui.md
│           ├── writing/          # 3 份写作与文档指南
│           │   ├── academic-and-research.md
│           │   ├── copy-and-content.md
│           │   └── technical-docs.md
│           └── explanation-to-human/
│               └── guide.md      # 1 份教学与测验引导指南
├── CHANGELOG.md
├── CONTRIBUTING.md
├── LICENSE                       # MIT 许可证 © 2026 Wei-Chun, Hsiao
├── README.md                     # 英文说明文档
├── README.zh-TW.md               # 繁体中文说明文档
└── package.json                  # npm 包元数据与打包文件白名单
```

这里在四个领域文件夹（`coding/`、`art/`、`writing/`、`explanation-to-human/`）下共有 **13 份参考指南**，并以 `references/INDEX.md` 作为分流索引。刻意不把所有内容塞进 `SKILL.md` 正是 **渐进式披露（Progressive Disclosure）** 的设计原则：代理在启动时只加载精简的 `SKILL.md` 摘要，确认用户的产出类型后，才按需读取对应的 `references/*.md`。

<figure class="fig">
  <img src="/images/know-your-artifact/fig02-progressive-disclosure-tree.svg" alt="单色树状图，呈现 skills/know-your-artifact 内的渐进式披露结构：先加载 SKILL.md，再通过 references/INDEX.md 分流至 coding（7 份）、writing（3 份）、art（2 份）与 explanation-to-human（1 份）" width="960" height="460" loading="lazy" />
  <figcaption>图 3 — <code>skills/know-your-artifact/</code> 的渐进式披露架构。将路由（<code>SKILL.md</code> 与 <code>INDEX.md</code>）和 13 份领域指南分离，既能压低常驻上下文消耗，又能维持完整的核验深度。</figcaption>
</figure>

## 十分钟动手做：六步骤建立自己的 Skill 仓库

将下列范例中的 `my-skill`、`<owner>` 与 `<repo>` 换成你自己的名称，即可直接复制使用。

### 步骤 1 — 建立目录骨架

即使仓库只有单一 Skill，也建议一律放在 `skills/<skill-name>/` 目录下。无论是 `skills` CLI 还是 Claude Code Plugin 都会自动发现这个嵌套路径，未来若要新增第二个 Skill 也不会破坏现有用户的安装路径。

```bash
mkdir -p my-skill-repo/.claude-plugin \
  my-skill-repo/.github/workflows \
  my-skill-repo/skills/my-skill/references \
  my-skill-repo/skills/my-skill/scripts
touch my-skill-repo/skills/my-skill/scripts/.gitkeep # 空白占位文件，让 Git 追踪空文件夹
```

### 步骤 2 — 编写 `skills/<skill-name>/SKILL.md`

每个 Agent Skill 都必须以 **Frontmatter（前置元数据）** 开头——那是文件最上方由 `---` 包裹的 **YAML**（YAML Ain't Markup Language）区块。`name` 与 `description` 都不可为空：代理会根据 `description` 判断*何时*启用该 Skill，而人类会在 CLI 菜单与插件列表中看到 `name`。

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

> **编写建议：** 把 `SKILL.md` 当作“路由器与检查清单”，而不是长篇教科书。将详细规范、边界条件与示例放进 `references/`，再由 `SKILL.md` 或 `references/INDEX.md` 链接过去。你可以直接参考实际上线的 [`skills/know-your-artifact/SKILL.md`](https://github.com/AlexTrinityBlock/know-your-artifact/blob/master/skills/know-your-artifact/SKILL.md)。

### 步骤 3 — 新增 `.claude-plugin/plugin.json`

这个描述文件专供 Claude Code 读取插件信息。以下为 [`AlexTrinityBlock/know-your-artifact/.claude-plugin/plugin.json`](https://github.com/AlexTrinityBlock/know-your-artifact/blob/master/.claude-plugin/plugin.json) 的完整内容：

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

建立自己的插件时，请让 `name` 保持小写 **kebab-case**（小写单词以连字符连接，例如 `my-skill`），并让 `version` 与 `package.json` 保持同步，以利管理版本标签、**npm**（Node Package Manager，Node 包管理器）元数据与更新。

### 步骤 4 — 新增 `.claude-plugin/marketplace.json`

这个文件让你的 GitHub 仓库成为自建 **Marketplace（插件市场）**，用户就能执行 `/plugin marketplace add <owner>/<repo>` 与 `/plugin install <plugin>@<marketplace>`。以下为 [`AlexTrinityBlock/know-your-artifact/.claude-plugin/marketplace.json`](https://github.com/AlexTrinityBlock/know-your-artifact/blob/master/.claude-plugin/marketplace.json) 的完整内容：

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

关键字段是 `"source": "./"`。因为 `plugin.json` 与 `skills/` 都位于同一个仓库根目录，将 `source` 指向 `"./"` 就能让单一仓库同时扮演市场目录与插件本体。请留意 `/plugin install <plugin>@<marketplace>` 的语法中，`@` 左侧对应 `plugins[].name`，右侧对应最外层的 `name`。

### 步骤 5 — 新增 `package.json`（可选，但强烈建议用于打包纪律与 npm）

即使你只通过 GitHub 分发，一份干净的 `package.json` 仍能通过 `engines` 规范最低 **Node.js**（JavaScript 运行环境）版本、以 `files` 白名单避免开发杂文件外泄进 **tarball**（`.tgz` 压缩封装包），并支持 `npm pack --dry-run` 检查。其中的 `@alextrinityblock/know-your-artifact` 采用 **Scoped Package（作用域包，`@scope/name`）** 格式，而 `publishConfig.access: "public"` 允许将其公开发布至 npm。以下摘自 [`AlexTrinityBlock/know-your-artifact/package.json`](https://github.com/AlexTrinityBlock/know-your-artifact/blob/master/package.json) 的核心字段：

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

### 步骤 6 — 在 `.github/workflows/validate.yml` 加入自动化验证

`marketplace.json` 里少一个逗号，或 `SKILL.md` 漏掉 `description`，都会让安装无声失败。通过 GitHub Actions 构建 **CI/CD**（Continuous Integration / Continuous Delivery，持续集成／持续交付）能在每次 push 与 pull request 时拦截打包错误。`know-your-artifact` 的 `.github/workflows/validate.yml` 执行四项检查：

1. **JSON 语法验证**：检查 `package.json`、`.claude-plugin/plugin.json` 与 `.claude-plugin/marketplace.json`。
2. **YAML Frontmatter 验证**：确认 `skills/know-your-artifact/SKILL.md` 内的 `name` 与 `description` 字段皆存在且非空。
3. **说明文档存在检查**：确认 `README.md` 与 `README.zh-TW.md` 皆存在。
4. **`npm pack --dry-run` 预演打包**：**Dry-Run（预演执行）**会模拟封装流程而不实际发布或生成压缩包，确保 `files` 白名单不多也不少。

<figure class="fig">
  <img src="/images/know-your-artifact/fig03-ci-validation-flow.svg" alt="单色水平 CI/CD 验证流水线图，呈现四项自动化检查：JSON 语法检查、SKILL.md YAML Frontmatter 检查、README 存在检查与 npm pack --dry-run" width="960" height="300" loading="lazy" />
  <figcaption>图 4 — 对应 <code>.github/workflows/validate.yml</code> 的四阶段 CI 验证流程，在变更推送给用户前先拦截常见的安装错误。</figcaption>
</figure>

以下为可直接复制使用的精简版 workflow（请将 `know-your-artifact` 换成你的 Skill 目录名；若只有单一语言可移除 `README.zh-TW.md` 检查）：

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

## 术语速查表（Glossary）

| 术语／缩写 | 全称 | 在本文中的白话含义 |
| :--- | :--- | :--- |
| **Agent Skill** | Agent Skill（`SKILL.md` 套件） | 以指令文件、参考指南与可选脚本组成的可移植文件夹，教导 AI 编程代理执行可重复的工作流。 |
| **LLM** | Large Language Model（大语言模型） | 负责阅读 `SKILL.md` 并执行或讲解工作流的底层 AI 模型。 |
| **CLI** | Command-Line Interface（命令行界面） | 如 `npx skills` 等在终端执行的文本界面工具。 |
| **npm** | Node Package Manager（Node 包管理器） | Node.js 默认的包管理器，通过 `package.json` 配置，本文用于执行 `npm pack --dry-run`。 |
| **npx** | Node Package Execute | 随 npm 附带的执行器，免全局安装即可直接执行 CLI 包（例如 `skills`）。 |
| **Node.js** | Node.js JavaScript Runtime（运行环境） | 负责执行 `npx`、`npm` 与 GitHub Actions 验证脚本的 JavaScript 运行环境。 |
| **Scoped Package** | Scoped npm Package（`@scope/name`） | 带有命名空间前缀的包名称（如 `@alextrinityblock/know-your-artifact`），便于归类于个人或组织之下。 |
| **JSON** | JavaScript Object Notation（JavaScript 对象表示法） | 用于 `plugin.json`、`marketplace.json` 与 `package.json` 的结构化键值文本格式。 |
| **YAML** | YAML Ain't Markup Language | 用于 `SKILL.md` Frontmatter 与 `.github/workflows/validate.yml` 的易读配置格式。 |
| **Frontmatter** | YAML Frontmatter（前置元数据） | 位于 `SKILL.md` 顶端、由 `---` 包裹的 `name` 与 `description` 区块。 |
| **Marketplace** | Claude Code Plugin Marketplace（插件市场） | 包含 `.claude-plugin/marketplace.json`、用来列出可安装插件的 GitHub 仓库。 |
| **Progressive Disclosure** | Progressive Disclosure（渐进式披露） | 启动时先加载精简索引（`SKILL.md`／`INDEX.md`），有需要才读取详细 `references/*.md` 的设计。 |
| **CI/CD** | Continuous Integration / Continuous Delivery（持续集成／持续交付） | 在每次 push 与 pull request 自动执行验证的流水线（本文使用 GitHub Actions）。 |
| **Dry-Run** | Dry-Run（预演执行，`npm pack --dry-run`） | 模拟打包以检视会纳入哪些文件，但不实际发布或生成压缩包。 |
| **MIT** | Massachusetts Institute of Technology License | 宽松的开源许可证，保留版权声明即可自由使用、修改与分发。 |
| **Repository** | Git／GitHub 仓库 | 托管于 GitHub（`<owner>/<repo>`）的版本控制文件夹，同时供应两种安装通道。 |

## 发布前检查清单

在对外公开你的仓库之前，请逐项确认：

- `skills/<skill-name>/SKILL.md` 具备非空的 `name` 与 `description` YAML Frontmatter。
- `.claude-plugin/plugin.json` 与 `.claude-plugin/marketplace.json` 皆为合法 JSON，且插件／市场名称一致。
- `README.md` 已列出四条实际可用的安装命令（填入真实的 `<owner>/<repo>` 与 `<plugin>@<marketplace>`）。
- `LICENSE` 清楚标示著作权与许可条款（例如 MIT）。
- GitHub Actions 全数绿灯通过，且 `npm pack --dry-run` 输出的文件清单干净无杂文件。

<p class="mfig-source-note"><span class="mfig-source-label">VERIFIED SOURCES</span> <a href="https://github.com/AlexTrinityBlock/know-your-artifact" target="_blank" rel="noopener noreferrer">AlexTrinityBlock/know-your-artifact</a> · <a href="https://github.com/AlexTrinityBlock/know-your-artifact/blob/master/skills/know-your-artifact/SKILL.md" target="_blank" rel="noopener noreferrer">skills/know-your-artifact/SKILL.md</a> · <a href="https://github.com/AlexTrinityBlock/know-your-artifact/blob/master/.claude-plugin/marketplace.json" target="_blank" rel="noopener noreferrer">.claude-plugin/marketplace.json</a> · <a href="https://github.com/AlexTrinityBlock/know-your-artifact/blob/master/.claude-plugin/plugin.json" target="_blank" rel="noopener noreferrer">.claude-plugin/plugin.json</a> · <a href="https://github.com/AlexTrinityBlock/know-your-artifact/blob/master/package.json" target="_blank" rel="noopener noreferrer">package.json</a> · <a href="https://github.com/vercel-labs/skills" target="_blank" rel="noopener noreferrer">vercel-labs/skills</a> · <a href="https://www.skills.sh/" target="_blank" rel="noopener noreferrer">skills.sh</a> · <a href="https://agentskills.io/home" target="_blank" rel="noopener noreferrer">Agent Skills Specification</a> · <a href="https://code.claude.com/docs/en/plugins/overview" target="_blank" rel="noopener noreferrer">Claude Code Plugins Overview</a> · <a href="https://code.claude.com/docs/en/plugins/create-marketplace" target="_blank" rel="noopener noreferrer">Claude Code — Create a Plugin Marketplace</a></p>
