---
title: "ls-lint 完整实战指南：毫秒级守住项目目录与文件名命名规范"
description: "深入解析 ls-lint v2.3.2（MIT、Go）：8 大现行内置规则、v2.3.0 移除 pointcase 的重要变更、.ls-lint.yml 语法、CLI 参数与退出码、CI/CD 及 Monorepo 实务示例。"
pubDate: 2026-12-26T14:00:00+01:00
category: "Engineering"
tags: ["ls-lint", "Go", "Linter", "Monorepo", "CI-CD", "Developer Experience", "YAML", "Filesystem"]
keywords: ["ls-lint 教程", "ls-lint v2.3.2", "目录命名规范", "文件名检查工具", "ls-lint.yml 配置", "pointcase 移除 v2.3.0", "kebab-case 检查", "snake_case 检查", "exists 规则", "regex 目录代入", "lint-staged ls-lint", "GitHub Actions ls-lint", "Monorepo 命名规范", "Go 文件系统 Linter", "通配扩展名", "子扩展名规则"]
featured: false
author: "Alex.Hsiao"
readTime: "12 min read"
cardImage: "./cover.webp"
cardImageAlt: "ls-lint v2.3.2 专题封面，结合 Studio Ajot 官方标志、Go 文件系统检查特性与命名规则重点"
---

# ls-lint 完整实战指南：毫秒级守住项目目录与文件名命名规范

任何持续演进的代码库，最终都会出现同一种“安静的漂移”：一位工程师创建 `UserProfile.tsx`，另一位新增 `user-settings.tsx`，第三位又在同一目录放入 `account_helper.ts`。这些不一致往往要等到 Code Review 才会被发现，甚至从未被拦下来。**`ls-lint`** 用单一、零运行时依赖的 Go 静态二进制文件解决这个问题，在毫秒内检查整个项目的目录与文件名规范。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://ls-lint.org/" target="_blank" rel="noopener noreferrer">ls-lint Official Website</a> · <a href="https://github.com/loeffel-io/ls-lint" target="_blank" rel="noopener noreferrer">loeffel-io/ls-lint (GitHub)</a> · <a href="https://github.com/loeffel-io/ls-lint/releases/tag/v2.3.2" target="_blank" rel="noopener noreferrer">v2.3.2 Release Notes</a></p>

<figure class="mfig">
  <img src="/images/ls-lint-guide/official-ls-lint-logo.avif" alt="由 Studio Ajot 设计的 ls-lint 官方标志横幅" width="960" height="260" loading="lazy" />
  <figcaption>图 1 — <code>ls-lint</code> 官方视觉标志（设计：<a href="https://www.studio-ajot.de/" target="_blank" rel="noopener noreferrer">Studio Ajot</a>）。来源：<a href="https://github.com/loeffel-io/ls-lint" target="_blank" rel="noopener noreferrer">loeffel-io/ls-lint</a>。</figcaption>
</figure>

---

## 1. 核心术语与缩写速查

在深入规则语法之前，先用通俗语言整理本文用到的关键术语与缩写：

| 术语 / 缩写 | 通俗说明 |
| :--- | :--- |
| **Linter（静态检查工具）** | 根据既定规则自动检查代码或项目结构的工具。不同于 ESLint 或 Ruff，`ls-lint` 检查的是**目录名称、文件名与文件数量**，而不是文件内容。 |
| **命名规范（Naming Conventions）** | 常见的大小写与分隔风格，包括 `kebab-case`、`snake_case`、`SCREAMING_SNAKE_CASE`、`camelCase`、`PascalCase` 与 `lowercase`。 |
| **子扩展名（Sub-extensions）** | 由多段组成的扩展名，例如 `.d.ts`、`.spec.ts`、`.mock.ts`、`.umd.js`。`ls-lint` 会将它们与普通的 `.ts` / `.js` 分开匹配。 |
| **通配扩展名（Wildcard Extensions）** | 使用 `*` 的扩展名选择器（如 `.*`、`.*.js`、`.*.*.go`，于 `v2.3.0` 新增），无需逐一枚举即可应用到所有未明确指定的扩展名。 |
| **Glob Pattern（通配符路径模式）** | 用来匹配路径的简洁语法：`*` 匹配单层路径片段、`**` 跨越多层目录递归匹配、`{a,b}` 表示可选项。 |
| **Regex（Regular Expression，正则表达式）** | 形式化的字符串匹配语法。在 `ls-lint` 中，`regex:<pattern>` 会以 `^<pattern>$` 匹配不含扩展名的文件名或目录名。 |
| **否定语法（Negation `!`）** | 在正则表达式前加上 `!`（例如 `regex:![0-9]+`），表示“匹配该模式的名称反而判定违规”。 |
| **目录代入（Directory Substitution `${0}`）** | 在 `regex:` 中引用上层目录名称的占位符：`${0}` 为父目录名、`${1}` 为祖父目录名，适合检查同名组件与测试文件。 |
| **YAML（YAML Ain't Markup Language）** | 通过缩进表达结构的配置文件格式；`ls-lint` 默认读取 `.ls-lint.yml` 或 `.ls-lint.yaml`。 |
| **CLI（Command-Line Interface，命令行界面）** | 在终端执行 `ls-lint` 时传入的参数（如 `--config`、`--workdir`、`--warn`、`--error-output-format json`）。 |
| **退出码（Exit Code）** | 进程结束时返回给 Shell 或 CI 执行器的整数状态：`0` 表示通过，`1` 表示存在违规，非零致命错误表示配置文件或读写失败。 |
| **CI/CD（持续集成／持续交付）** | 在每次 Pull Request 或推送时自动运行 `ls-lint` 的流程（例如 GitHub Actions），防止违规名称合入主分支。 |
| **Pre-commit Hook（提交前钩子）** | 在本地执行 `git commit` 前触发的检查脚本（常配合 Husky 与 `lint-staged`）。 |
| **Monorepo（单体多包仓库）** | 将多个包、服务或应用放在同一个 Git 仓库的架构；缺乏自动化规则时最容易出现命名风格分歧。 |
| **静态二进制（Static Binary）** | 自包含执行所需的编译文件，无需预先安装 Node.js、Python 或其他运行时即可直接运行。 |
| **MIT License（MIT 许可证）** | 宽松的开源许可证，允许商用、修改与分发，只需保留版权与许可声明，无传染性开源义务。 |

---

## 2. 项目现状与核心定位

`ls-lint` 由柏林工程师 **Lucas Löffel（`loeffel-io`）** 于 2020 年 2 月创建，设计理念是“简单、极速、零依赖”。截至 **2026 年 12 月 26 日**，官方数据如下：

| 指标 / 属性 | 已核实信息 |
| :--- | :--- |
| **最新版本** | **`v2.3.2`**（发布于 **2026 年 10 月 17 日**） |
| **许可证** | **MIT License**（`Copyright © 2020 - 2026 Lucas Löffel`） |
| **开发语言与模块** | **Go**（`module github.com/loeffel-io/ls-lint/v2`，`master/go.mod` 指定 `go 1.27.2`） |
| **直接依赖** | **仅 3 个直接依赖：** `doublestar/v4`（`v4.10.2`）、`go.yaml.in/yaml/v3`（`v3.0.5`）、`golang.org/x/sync`（`v0.24.0`） |
| **构建系统** | **Bazel**（Google 开源构建系统；`//cmd/ls_lint:ls-lint`）+ GitHub Actions CI |
| **GitHub 数据** | **2,445 Stars**、**48 Forks**、**55 Open Issues**（2026-12-26） |
| **npm 下载量** | 官方 README 徽章显示累计 **`20M+`** 下载 *(注：`ls-lint.org` 首页徽章仍显示 `16M+`)* |
| **Unicode 支持** | 完整支持 Unicode 文件名与目录名 |
| **标志设计** | Studio Ajot |

不同于只能检查 JS/TS 的 ESLint 插件，`ls-lint` 只需一份 `.ls-lint.yml`，就能同时规范 Go、Rust、Python、Markdown、YAML、图片与 Bazel 文件。

<figure class="mfig">
  <img src="/images/ls-lint-guide/official-terminal-demo.avif" alt="ls-lint 官方 README 终端演示画面，呈现目录与文件名违规检测结果" width="1200" height="317" loading="lazy" />
  <figcaption>图 2 — <code>ls-lint</code> 官方 README 终端演示画面，展示规则检查与违规报告输出。来源：<a href="https://github.com/loeffel-io/ls-lint" target="_blank" rel="noopener noreferrer">loeffel-io/ls-lint</a>。</figcaption>
</figure>

---

## 3. 安装方式总览

可按本地开发环境或 CI Runner 选择最合适的安装方式：

| 安装方式 | 命令 / 配置 | 说明 |
| :--- | :--- | :--- |
| **预编译静态二进制（cURL）** | `curl -sL -o ls-lint https://github.com/loeffel-io/ls-lint/releases/download/v2.3.2/ls-lint-linux-amd64 && chmod +x ls-lint && ./ls-lint` | 支持 Linux（`amd64`、`arm64`、`s390x`、`ppc64le`）、macOS（`amd64`、`arm64`）与 Windows（`ls-lint-windows-amd64.exe`），Release 附带 `checksums.txt`。 |
| **Bun（本地／免安装）** | `bun add -d @ls-lint/ls-lint@v2.3.2` 或 `bunx @ls-lint/ls-lint@v2.3.2` | 适合使用 Bun 的前端与全栈项目。 |
| **npm / npx** | `npm install -D @ls-lint/ls-lint@v2.3.2` 或 `npx @ls-lint/ls-lint@v2.3.2` | 跨平台包封装，也可用 `npm install -g` 全局安装。 |
| **Homebrew** | `brew install ls-lint` | 支持 macOS 与 Linux（仅跟踪稳定版）。 |
| **GitHub Actions** | `uses: ls-lint/action@v2` | 官方维护的 Action（`ls-lint/action`）。 |
| **Docker** | `docker run --rm -v /path/to/project:/data lslintorg/ls-lint:1.11.2` | 基于 Google Distroless。**注意：**官方 v2.3 文档明确说明 `v2.x` Docker 镜像仍受上游问题阻塞，当前停留在 `1.11.2`；如需 `v2.3.2`，建议改用静态二进制或 GitHub Action。 |
| **Bazel / 源码编译** | `bazel build //cmd/ls_lint:ls-lint` | 可在 macOS（`arm64`）、Linux（`amd64`）、Windows（`amd64`）直接构建。 |

---

## 4. `v2.3.2` 内置规则与重要破坏性变更

> **版本准确性提醒（`v2.3.0` 与 `v2.0.0`）：**
> - **`pointcase` / `point.case` 已于 `v2.3.0`（2024 年 7 月）正式移除。** 许多旧文章与 `v2.0–v2.2` 教程仍会提到该规则，但它在 `v2.3.x` 中已不存在。如需点号分隔文件名校验，请改用 `regex:` 或子扩展名规则。
> - **自 `v2.0.0` 起，OR 运算符 `|` 前后必须加空格。** 例如 `camelCase | PascalCase`。这使得 `regex:` 内部的裸 `|` 可以正常作为正则表达式的“或”选项使用（例如 `regex:(Schema|Resolver)(_test)?`）。

`ls-lint v2.3.2` 当前共有 **8 条现行内置规则**：

<figure class="mfig">
  <img src="/images/ls-lint-guide/fig01-naming-conventions.zh-hans.svg" alt="ls-lint v2.3.2 八大现行内置规则与 v2.3.0 移除 pointcase 说明图" width="600" height="972" loading="lazy" />
  <figcaption>图 3 — <code>ls-lint v2.3.2</code> 全部 8 条现行内置规则（6 条命名规则、<code>regex</code> 与 <code>exists</code>），并标注 <code>v2.3.0</code> 移除 <code>pointcase</code> 与 <code>|</code> 需留白的规则。</figcaption>
</figure>

### 静态速查表：8 条现行内置规则

| 规则名称 | 别名 | 规则说明 | 合法示例 |
| :--- | :--- | :--- | :--- |
| `lowercase` | — | 所有英文字母必须小写；忽略非字母字符。 | `v2-config.2026.yml` |
| `camelcase` | `camelCase` | 小驼峰命名，仅允许英文字母与数字。 | `userProfileCard.ts` |
| `pascalcase` | `PascalCase` | 大驼峰命名，仅允许英文字母与数字。 | `UserProfileCard.tsx` |
| `snakecase` | `snake_case` | 蛇形命名，仅允许小写字母、数字与下划线（`_`）。 | `user_profile_card.py` |
| `screamingsnakecase` | `SCREAMING_SNAKE_CASE` | 全大写蛇形命名，仅允许大写字母、数字与下划线（`_`）。 | `README.md`、`BUILD.bazel` |
| `kebabcase` | `kebab-case` | 短横线命名，仅允许小写字母、数字与连字符（`-`）。 | `user-profile-card.js` |
| `regex` | — | 以 `^{pattern}$` 匹配不含扩展名的文件名或目录名。支持 `!` 否定与 `${0}`/`${1}` 目录代入。 | `regex:${0}`、`regex:![0-9]+` |
| `exists` | — | 限制单层目录内（非递归）符合条件的文件或子目录（配合 `.dir`）数量须为 `N` 或 `N-M`。 | `.*: exists:0`、`.md: exists:1-3` |

---

## 5. `.ls-lint.yml` 配置语法

配置文件只有两个顶层键：
- **`ls`**：定义目录路径（支持 Glob）与扩展名、子扩展名、通配扩展名或 `.dir` 的对应规则。
- **`ignore`**：列出要直接忽略的文件、目录或 Glob 模式（如 `.git`、`node_modules`、`"**/*.png"`、`bazel-*`）。

### 官方经典示例（子扩展名、通配扩展名与目录代入）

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

语法要点解析：
- **`.dir`**：规范目录本身名称，并应用到子目录（除非在更深层覆盖）。
- **前后留白的 `|`**：`.ts: camelCase | PascalCase` 表示满足其中任意一条即通过。
- **目录代入（`${0}`、`${1}`）**：在 `components/button/` 内，`regex:${0}` 要求文件名匹配 `button.ts`；进入 `components/button/tests/` 后，`${1}` 指向祖父目录 `button`，因此 `.test.ts` 须命名为 `button.test.ts`，而 `.*: exists:0` 则禁止其他任何扩展名。
- **大括号展开**：`packages/*/{src,__tests__}` 可一次为每个包的 `src` 与 `__tests__` 应用相同规则。

### 官方自举示例（`ls-lint` 自身的 `.ls-lint.yml`）

`ls-lint` 本身也用 `.ls-lint.yml` 严格管控自身仓库，例如禁止多余的 `.png` / `.jpg` 并强制 Markdown 与 Bazel 文件使用全大写：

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

### 配置解析流程

理解解析顺序可以避免根目录默认规则、通配扩展名与子目录覆盖互相冲突：

<figure class="mfig">
  <img src="/images/ls-lint-guide/fig02-config-resolution-flow.zh-hans.svg" alt="ls-lint 五步骤 .ls-lint.yml 配置解析流程图" width="600" height="846" loading="lazy" />
  <figcaption>图 4 — <code>.ls-lint.yml</code> 五步骤解析管线：配置文件加载合并、<code>ignore</code> 过滤、目录／Glob 匹配、扩展名特异度排序，最后评估规则并返回退出码。</figcaption>
</figure>

---

## 6. CLI 参数、位置参数与退出码

命令格式：`ls-lint [options] [file|dir]*`

| 参数 | 默认值 | 用途说明 |
| :--- | :--- | :--- |
| `--config <path>` | `.ls-lint.yml` | **可重复指定。** 按顺序加载多份 YAML 配置；后加载的配置通过 `maps.Copy` 覆盖相同 `ls` 键，`ignore` 列表会合并、排序并去重。 |
| `--workdir <dir>` | `.` | 在遍历文件系统前切换工作目录。 |
| `--error-output-format <fmt>` | `text` | 指定错误输出格式：`text`（人类易读）或 `json`（JavaScript Object Notation，便于 CI 解析、编辑器集成或 `lint-staged`）。 |
| `--warn` | `false` | 将违规信息输出到 `stdout` 而非 `stderr`，且退出码保持 `0`，适合旧项目渐进接入。 |
| `--debug` | `false` | 将计算后的 `ls` 索引、`ignore` 索引、所有已扫描／跳过的文件与目录，以及耗时统计输出到 `stdout`。 |
| `--version` | `false` | 输出 `ls-lint <Version>` 与 `go <runtime.Version()>` 并以 `0` 退出。 |
| `--help` | — | 显示用法与默认参数值。 |
| `[file\|dir]*` | *（整个 workdir）* | 可选的位置参数（`v2.3.0` 新增），仅检查指定的变更文件或暂存目录。 |

**退出码（Exit Codes）：**
- **`0`**：无违规、查询 `--version`，或加上 `--warn` 时。
- **`1`**：发现一项以上违规（未加 `--warn`）；错误信息输出到 `stderr`。
- **非零致命错误（`log.Fatal`）**：配置文件不可读、YAML 语法错误、路径规范化失败或文件系统错误。

---

## 7. 性能表现与实际采用案例

官方文档强调 `ls-lint` 能“在毫秒内检查数千个文件与目录”。但需要如实说明：**`ls-lint.org` 与 README 并未发布正式的多工具性能基准对比表**，因此本文不杜撰对比数字。官方公开的实际运行记录来自 `v2.2.0` 更新日志中对自身仓库执行 `--debug` 的输出：

- **耗时：** `1 ms`
- **检查文件数：** `61`（跳过 `5`）
- **检查目录数：** `24`（跳过 `3`）

**为何如此迅速？** 它编译为原生 Go 二进制、仅包含 3 个直接依赖、直接通过 `os.DirFS` 遍历目录、利用 `golang.org/x/sync` 处理并发，且完全无需启动 Node.js 或 Python 运行时。

### 知名实际采用项目与组织

官方 README 与文档列出的代表性用户包括：

- **前端与 JS 生态：** Vue.js 2（早期由 Evan You 合并的 PR）、Nuxt.js、Terser
- **开发工具与基础设施：** Renovate（`renovatebot/renovate`）、Ansible（`ansible/ansible-hub-ui`）、Buildkite（`buildkite/docs`）
- **大型企业开源项目：** ByteDance（`web-infra-dev/garfish`）、Huawei（`DevCloudFE/vue-devui`）、Philips（`philips-software/amp-embedded-infra-lib`）、Red Hat（`pulp/pulp-ui`）

---

## 8. CI/CD、Pre-commit 与 Monorepo 实务示例

### GitHub Actions（`ls-lint/action@v2`）

```yaml
name: ls-lint
on: [pull_request, push]

jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: ls-lint/action@v2
        # 可选输入参数: config, workdir, error-output-format, warn, debug, paths
```

### 在 Monorepo 中扩展共享组织配置

通过可重复的 `--config` 参数，将团队共享基线与单项目覆盖叠加使用：

```bash
ls-lint \
  --config node_modules/@your-company/ls-lint-global-config/.ls-lint.yml \
  --config .ls-lint.yml
```

### 搭配 `lint-staged` / Husky（`v2.3+`）

得益于 `v2.3.0` 新增的位置参数 `[file|dir]*` 与 JSON 输出，`lint-staged` 可以只对本次暂存文件执行检查：

```json
{
  "*": "ls-lint --error-output-format json"
}
```

*（如果更喜欢在本地终端直接阅读文本输出，去掉 `--error-output-format json` 即可。）*

### 旧项目渐进式接入三步法

1. **先观测不拦 PR：** 在 CI 中添加 `ls-lint --warn`，让团队看到既有命名债而不阻塞合并。
2. **先锁新目录：** 在 `.ls-lint.yml` 针对活跃开发目录（如 `apps/web/src/**`）启用规则，旧目录先放入 `ignore`。
3. **切换严格模式：** 移除 `--warn`，把 `ls-lint/action@v2` 设为必过检查，并随重构逐步缩小 `ignore` 列表。

---

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://ls-lint.org/" target="_blank" rel="noopener noreferrer">ls-lint Official Website</a> · <a href="https://github.com/loeffel-io/ls-lint" target="_blank" rel="noopener noreferrer">loeffel-io/ls-lint (GitHub)</a> · <a href="https://github.com/loeffel-io/ls-lint/releases/tag/v2.3.2" target="_blank" rel="noopener noreferrer">v2.3.2 Release Notes</a> · <a href="https://github.com/loeffel-io/ls-lint/blob/master/LICENSE" target="_blank" rel="noopener noreferrer">MIT License</a> · <a href="https://ls-lint.org/2.3/getting-started/introduction.html" target="_blank" rel="noopener noreferrer">Docs: Introduction (v2.3)</a> · <a href="https://ls-lint.org/2.3/getting-started/installation.html" target="_blank" rel="noopener noreferrer">Docs: Installation (v2.3)</a> · <a href="https://ls-lint.org/2.3/configuration/the-basics.html" target="_blank" rel="noopener noreferrer">Docs: The Basics (v2.3)</a> · <a href="https://ls-lint.org/2.3/configuration/the-rules.html" target="_blank" rel="noopener noreferrer">Docs: The Rules (v2.3)</a> · <a href="https://ls-lint.org/2.3/configuration/the-command-line-interface.html" target="_blank" rel="noopener noreferrer">Docs: CLI (v2.3)</a> · <a href="https://ls-lint.org/2.3/prologue/changelog.html" target="_blank" rel="noopener noreferrer">Docs: Changelog (v2.3)</a> · <a href="https://ls-lint.org/blog/announcements/v2.3.0.html" target="_blank" rel="noopener noreferrer">v2.3.0 Announcement</a> · <a href="https://github.com/ls-lint/action" target="_blank" rel="noopener noreferrer">ls-lint/action (GitHub)</a> · <a href="https://formulae.brew.sh/formula/ls-lint" target="_blank" rel="noopener noreferrer">Homebrew Formula</a> · <a href="https://www.npmjs.com/package/@ls-lint/ls-lint" target="_blank" rel="noopener noreferrer">npm Package (@ls-lint/ls-lint)</a></p>
