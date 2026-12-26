---
title: "Google Stitch Loop 解析：合并 PR 后仍全天候运行的产品代理"
description: "深入拆解 Google Labs 实验性产品代理 Stitch Loop：常青循环、180+ 产品遥测集成、Gemini 4 Carbon 与 CodeMender 安全修复，以及它与开源 stitch-loop Skill 的区别。"
pubDate: 2026-12-26T13:10:00+01:00
category: "AI Agents"
tags: ["Google Stitch", "Google Labs", "AI Agents", "Product Engineering", "MCP", "CodeMender", "Gemini 4 Carbon", "GitHub PRs", "Accessibility", "Developer Tools"]
keywords: ["Google Stitch Loop 教程", "stitch.google.com/loop 简体中文", "全天候产品代理", "常青循环 Evergreen Loop", "Google Labs Stitch", "产品遥测 AI 代理", "Gemini 4 Carbon 网络安全", "CodeMender DeepMind", "Stitch CLI MCP", "云端沙盒 Pull Request", "人机协作 PR 审查", "Storybook 覆盖率指标", "Loop 4 Loop 工作区", "Google Antigravity 集成", "stitch-loop 开源 Skill", "google-labs-code stitch-skills", "Google AI Ultra 候补名单", "Slack @stitch 每日摘要", "无障碍延迟安全循环"]
author: "Alex.Hsiao"
featured: false
readTime: "9 min read"
cardImage: "./cover.webp"
cardImageAlt: "Google Labs 官方 Stitch Loop 主视觉：多层几何节点、Stitch 点阵 H 标记与 Security、Latency、Accessibility 三大循环标签"
---

# Google Stitch Loop 解析：合并 PR 后仍全天候运行的产品代理

大多数 AI 编程工具的工作，在 **PR**（Pull Request，拉取请求——GitHub 上将分支代码合并回主线前的审查单元）合并的那一刻就结束了。**2026 年 11 月 18 日**，Google Labs 正式发布实验性项目 **Stitch Loop**——这是一款 24/7 全天候运行的长期产品代理（always-on product agent），它不再等待开发者一次次发起单轮对话，而是直接连接 GitHub 代码库与实时的**产品遥测**（Product Telemetry，包括系统日志、用户行为分析、错误追踪与反馈），持续发现影响核心指标的机会、提出带视觉选项的方案、在隔离的**云端沙盒**（Cloud Sandbox，与生产环境及本机隔离的临时容器执行环境）中编写代码并提交附带截图／视频的 GitHub PR，合并后再继续监控指标变化。

过去 **Google Stitch** 帮助团队在产品上线前快速把想法转化为界面原型；如今 Stitch Loop 进一步将这套流程延伸到了“上线后的持续演进”。目前官方已开放全球**候补名单**（Waitlist，符合条件的 **Google AI Ultra** 订阅用户享有优先候补权）。

<p class="mfig-source-note"><span class="mfig-source-label">原文来源</span> <a href="https://stitch.google.com/loop/" target="_blank" rel="noopener noreferrer">Stitch Loop — Find what moves the needle. Loop until it does.</a> · <a href="https://blog.google/innovation-and-ai/models-and-research/google-labs/stitch-loop/" target="_blank" rel="noopener noreferrer">Introducing Stitch Loop: A new way to build and evolve products</a> — 由 Google Labs 产品管理总监 Justin Toupin 于 2026 年 11 月 18 日发表（11 月 20 日更新）。</p>

<figure class="mfig">
  <img src="/images/google-stitch-loop/official-stitch-loop-banner.avif" alt="Google Labs Stitch Loop 官方实验横幅：灰薄荷紫渐变背景、双圆点胶囊标志、Stitch Loop 字标、Experiment 标签与点阵 H 图腾" width="1200" height="630" loading="lazy" />
  <figcaption>图 1 — Google Labs 官方 Stitch Loop 实验识别横幅。来源：<a href="https://stitch.google.com/loop/" target="_blank" rel="noopener noreferrer">stitch.google.com/loop</a>。</figcaption>
</figure>

---

## 1. 先区分两个同名的“Stitch Loop”项目，切勿混淆

在深入架构之前，必须先厘清 Google Labs 目前旗下**两个完全不同**但都叫“Stitch Loop”的项目：一个是**云端托管的 24/7 产品代理**，另一个则是**开源的前端多页构建循环 Skill**。

<div class="mfig-lead">
  <div class="mfig-lead-head">
    <p class="mfig-lead-kicker">生态厘清 · 三种运行模式对比</p>
    <h3 class="mfig-lead-title">传统编程代理 vs. <code>stitch-loop</code> Skill vs. 托管版 Stitch Loop</h3>
    <p class="mfig-lead-sub">三者负责的生命周期完全不同：从单次提示词、多页界面接力构建，一路延伸至上线后的全天候指标循环。</p>
  </div>
  <div class="mfig-lead-grid">
    <div class="mfig-card">
      <div class="mfig-tag">01 · 单轮触发</div>
      <h4>传统编程代理</h4>
      <p>由开发者主动下达提示词触发。完成修补并提交 PR、合并后即彻底结束，对上线后的日志与用户指标没有持续记忆。</p>
      <div class="mfig-meta">范围：单一任务／对话</div>
    </div>
    <div class="mfig-arrow">→</div>
    <div class="mfig-card">
      <div class="mfig-tag">02 · 开源 SKILL</div>
      <h4><code>stitch-loop</code> Agent Skill</h4>
      <p>收录于 <code>google-labs-code/stitch-skills</code>，通过接力文件 <code>.stitch/next-prompt.md</code>、<code>DESIGN.md</code>、<code>SITE.md</code> 与 Stitch MCP（Model Context Protocol）工具反复构建多页网站。</p>
      <div class="mfig-meta">范围：上线前 UI 构建</div>
    </div>
    <div class="mfig-arrow">→</div>
    <div class="mfig-card">
      <div class="mfig-tag">03 · 云端 24/7 代理</div>
      <h4>Stitch Loop（Google Labs）</h4>
      <p>连接 GitHub 与 180+ 遥测来源的常驻云端代理。运行常青循环、在沙盒内产出附带截图／视频的 PR，并在合并后持续追踪指标成效。</p>
      <div class="mfig-meta">范围：上线后持续演进</div>
    </div>
  </div>
</div>

如果你要找的是可安装到本地编程代理中的开源 Skill，请直接查看官方仓库 [`google-labs-code/stitch-skills`](https://github.com/google-labs-code/stitch-skills) 以及 [`stitch-loop/SKILL.md`](https://github.com/google-labs-code/stitch-skills/blob/main/plugins/stitch-utilities/skills/stitch-loop/SKILL.md)（配合定义设计规范的 [`design-md/SKILL.md`](https://github.com/google-labs-code/stitch-skills/blob/main/plugins/stitch-utilities/skills/design-md/SKILL.md)）。本文以下内容重点聚焦于 2026 年 11 月 18 日发布的 **`stitch.google.com/loop/` 云端托管产品代理**。

---

## 2. 四阶段常青循环与人机协作审查关卡

Stitch Loop 的核心单位是**常青循环**（Evergreen Loop）——这是一种以可量化目标为导向、永远不会“永久关闭”的优化循环。即使目标指标已经达标，它仍会继续守在线上，防范可能出现的**回归**（Regression，指新版本上线后性能、稳定性、安全或体验指标出现倒退）。

<figure class="mfig">
  <img src="/images/google-stitch-loop/fig01-four-stage-loop.zh-hans.svg" alt="Google Stitch Loop 四阶段循环图：Suggestions 建议、Solutions 方案、在隔离云端沙盒中执行的 Build 构建，以及监控实时遥测的 Reflect 反思，并设有必须由人类批准的 PR 审查关卡" width="600" height="780" loading="lazy" />
  <figcaption>图 2 — Stitch Loop 四阶段循环（<code>Suggestions</code> → <code>Solutions</code> → <code>Build</code> → <code>Reflect</code>）与强制性人机协作 PR 批准关卡。依据 Google Labs 官方发布资料绘制。</figcaption>
</figure>

每一轮迭代都会经过四个明确阶段：

1. **Suggestions（建议）** — 结合 GitHub 代码与实时产品遥测数据，整理出排好优先级、且附带具体证据的改进机会。
2. **Solutions（方案）** — 每项建议都会附上**一个或多个候选方案**，说明各自的权衡与范围，并在涉及界面修改时提供视觉设计选项。
3. **Build（构建）** — 由人类选定方向后，Stitch Loop 会在隔离的**云端沙盒**内编写代码并创建 **GitHub PR**；视变更内容附上**截图与操作视频**，让审查者无需先切换分支跑本地就能看懂实际效果。
4. **Reflect（反思）** — PR 合并上线后持续监控实时产品数据，从正向与负向结果中学习，进而校准下一轮的建议质量并提前察觉指标回归。

最重要的是，Stitch Loop 严格执行 **HITL**（Human-in-the-Loop，人机协作治理模式：AI 负责产出方案、代码与验证素材，人类保留最终合并决定权）。官方明确声明：“最终决定权永远在你手上，没有经过你审查 PR，什么都不会合并。”

---

## 3. 上下文接入渠道、三大默认常青循环与生态集成

要让常驻型产品代理真正提出有价值的改进，关键在于它能看见多少真实上下文。Stitch Loop 将**上下文接入**、**常青循环**与**团队／代理协作输出**拆成清晰的三层。

<figure class="mfig">
  <img src="/images/google-stitch-loop/fig02-evergreen-loops-and-inputs.zh-hans.svg" alt="Stitch Loop 架构图：左侧三大输入渠道（180+ 内置集成、自定义 MCP 服务器、本地 Stitch CLI 上传），中央三大默认常青循环（结合 Gemini 4 Carbon 与 CodeMender 的安全循环、延迟、无障碍）与自定义目标循环，右侧输出至 GitHub PR、Slack @stitch 摘要及 Google Antigravity 等外部编程代理" width="600" height="820" loading="lazy" />
  <figcaption>图 3 — 上下文接入渠道、三大默认常青循环、自定义目标循环与开发者生态输出。依据 Google Labs 官方发布资料绘制。</figcaption>
</figure>

### 三条上下文接入渠道

- **180+ 内置集成** — 除了 GitHub 代码库外，也通过原生连接器接入问题追踪、可观测性日志、数据分析与用户反馈。（外媒报道举例常见工具包括 Jira、Linear、Datadog、Sentry、Notion 与 Figma。）
- **自定义 MCP 服务器** — 可通过 **MCP**（Model Context Protocol，模型上下文协议——让 AI 代理以统一标准安全读取外部数据并调用工具的开放协议）对接内部系统。
- **本地 CLI 上传** — 通过 **Stitch CLI**（Command-Line Interface，命令行界面工具），工程师可以从本地或脚本上传项目上下文，无需将内部服务直接暴露至公网。

### 三大默认常青循环（支持随时新增自定义循环）

| 常青循环 | 监控目标 | 官方披露技术栈与重点 |
| :--- | :--- | :--- |
| **Cybersecurity（安全）** | 在漏洞演变成事故前主动扫描代码、附上证据并提交修补 PR。 | 结合 **Gemini 4 Carbon**（Google 2026 年 11 月 10 日发布的模型，具备增强网络安全能力）与 **CodeMender**（Google DeepMind 自主代码安全代理）。 |
| **Latency（延迟）** | 找出拖慢系统响应速度的性能瓶颈与代码热点，降低**延迟**（Latency，从用户操作到系统响应之间的等待时间）。 | 持续追踪性能遥测并提出针对性修复 PR。 |
| **Accessibility（无障碍）** | 持续审计并修复**无障碍（Accessibility／a11y）**问题，确保键盘操作、屏幕阅读器与视觉对比符合规范。 | 对 UI 界面进行常态化可用性与合规检查。 |
| **Custom Loops（自定义循环）** | 任何可量化的产品结果指标，团队可随时新增。 | 官方博客示例：*提升结账转化率*；官方 UI 截图示例：*重新设计任务与目标工作区界面*。 |

### 与 Slack 及外部编程代理打通

Stitch Loop 同时扮演整个开发团队的“持久产品上下文服务层”：

- **Slack（`@stitch`）** — 团队成员可在 Slack 提及 `@stitch`，直接接收**每日洞察摘要**或从对话中创建**新的循环**。
- **Google Antigravity 与其他编程代理** — **Google Antigravity**（Google 的代理式开发平台）与其他编程代理，可通过 **Stitch CLI** 与 **MCP** 拉取 Stitch Loop 维护的长期产品上下文，配合混合模型与现有工作流运行。

---

## 4. 解读官方 `Loop 4 Loop` 内部实测截图

Google Labs 在发布文章中附上了一张名为 **`Loop 4 Loop`** 的真实内部工作区截图，展示了团队如何用 Stitch Loop 持续打磨 Stitch Loop 自身的界面。

<figure class="mfig">
  <img src="/images/google-stitch-loop/official-stitch-loop-ui.avif" alt="Google Labs 官方 Stitch Loop 内部工作区截图 Loop 4 Loop：显示侧边栏导航、目标标题 Redesign task and goal workspace surfaces、Storybook 覆盖率 58.06% 与 5 个专用状态界面的折线图卡片，以及 14 项任务清单" width="1280" height="892" loading="lazy" />
  <figcaption>图 4 — Google Labs 官方内部实测截图（<code>Loop 4 Loop</code> 工作区），呈现实时折线目标卡、任务状态与 PR 关联条目。来源：<a href="https://blog.google/innovation-and-ai/models-and-research/google-labs/stitch-loop/" target="_blank" rel="noopener noreferrer">Google Labs 官方博客</a>。</figcaption>
</figure>

这张截图展示了以下具体数字（请注意：这是**单个官方 UI 界面示例**，并非对外发布的标准基准测试）：

- **目标标题**：`Redesign task and goal workspace surfaces`
- **Storybook 覆盖率**：**`58.06%`**（较启动时 **`+10.06%`**，目标 **`100% ↑`**，时间区间 `4d ago` → `22h ago`）。**Storybook** 是一种前端组件开发与测试工具，用来将 UI 组件的各种状态独立出来进行视觉检视与文档化。
- **工作区专用状态界面数**：**`5`**（较启动时 **`+1 (+25%)`**，目标 **`10 ↑`**，时间区间 `4d ago` → `22h ago`）。
- **任务数量**：共 **`14` Tasks**（`Active 12`、`Completed 2`、`Skills 0`），画面中可见具体任务如“*就绪的循环任务隐藏了 Pull Request 链接*”与“*解锁桌面工作区的自适应多窗格布局*”。
- **界面结构**：左侧导航栏区分 `Loops`、`Context`、`Skills` 与 `Search`，将目标、遥测来源与技能分层管理。

---

## 5. 候补开放现状、定价与基准测试的诚实盘点

截至 **2026 年 12 月 26 日**，Stitch Loop 仍处于 **Google Labs 实验阶段**，评估引入前请留意以下已确认与尚未公开的信息：

| 项目 | 官方状态（截至 2026-12-26） |
| :--- | :--- |
| **开放方式** | 全球**候补名单**开放申请中（`stitch.google.com/loop/waitlist`，2026 年 11 月 18 日启动）。 |
| **优先资格** | 符合条件的 **Google AI Ultra** 订阅用户享有候补优先权。 |
| **独立定价与配额上限** | **尚未公布。** 官方尚未公告商业方案定价、云端沙盒时长上限或正式上线（GA）时间表。 |
| **正式基准测试数据** | **尚未公布。** 官方着陆页与博客均未发布准确率、漏洞召回率或延迟改善百分比等基准表。 |
| **官方已披露量化数字** | `24/7` 常驻运行 · `180+` 内置集成 · `3` 个默认常青循环 · `4` 个执行阶段 · `Loop 4 Loop` 示例截图指标（`58.06%` Storybook 覆盖率、`5` 个专用状态界面、`14` 项任务）。 |

### 实践引入风险与限制

1. **PR 审查瓶颈**：因为所有合并都强制经过人类审查（HITL），若团队规模精简却同时开启过多常青循环，大量产出的改进 PR 反而可能成为审查负担。
2. **遥测数据质量依赖**：代理的判断高度取决于接入的日志、工单与分析事件；若原始监控信号杂乱或过期，生成的建议质量也会随之下降。
3. **实验阶段不确定性**：在官方尚未公布定价、SLA（服务级别协议）与配额之前，建议将 Stitch Loop 视为前瞻试点工具，而非关键生产流程的唯一依赖。

---

## 6. 关键术语速查表

| 术语／缩写 | 通俗说明 |
| :--- | :--- |
| **Evergreen Loop（常青循环）** | 以量化目标为核心、达标后仍持续监控防止回归的长期优化循环。 |
| **Product Telemetry（产品遥测）** | 上线产品持续产生的日志、错误追踪、分析事件、用户行为与反馈数据。 |
| **MCP（Model Context Protocol）** | 模型上下文协议，让 AI 代理安全连接外部数据源与工具的开放标准。 |
| **CLI（Command-Line Interface）** | 命令行界面工具（此处指 Stitch CLI），用于上传本地上下文并供外部代理查询。 |
| **Cloud Sandbox（云端沙盒）** | 与生产环境及本机隔离的临时执行环境，代理在此改代码、测试并抓取截图／视频。 |
| **PR（Pull Request）** | GitHub 的代码审查单元，提出分支变更供团队审核后合并。 |
| **HITL（Human-in-the-Loop）** | 人机协作机制：AI 准备代码与证据，最终合并决定权仍由人类掌握。 |
| **Regression（回归）** | 新版本上线后，性能、安全、无障碍或产品指标出现倒退的现象。 |
| **Storybook** | 前端组件工作坊工具，用来独立检视、文档化与测试 UI 组件的各种状态。 |
| **Accessibility（a11y，无障碍）** | 确保界面可被键盘、屏幕阅读器与辅助技术顺畅使用的设计与工程规范。 |
| **Latency（延迟）** | 用户发出操作或请求到系统给出响应之间经过的时间。 |
| **Gemini 4 Carbon** | Google 于 2026 年 11 月 10 日发布的 Gemini 模型，其安全能力支撑 Stitch Loop 默认安全循环。 |
| **CodeMender** | Google DeepMind 开发的自主代码安全 AI 代理，专注于发现并修补漏洞。 |
| **Google Antigravity** | Google 的代理式开发平台，可通过 Stitch CLI 与 MCP 读取 Stitch Loop 的产品上下文。 |
| **Waitlist（候补名单）** | 实验产品的预约排队机制（`stitch.google.com/loop/waitlist`），Google AI Ultra 用户优先。 |

<p class="mfig-source-note"><span class="mfig-source-label">原始官方来源</span> <a href="https://stitch.google.com/loop/" target="_blank" rel="noopener noreferrer">Stitch Loop Landing Page</a> · <a href="https://stitch.google.com/loop/waitlist" target="_blank" rel="noopener noreferrer">Stitch Loop Waitlist</a> · <a href="https://blog.google/innovation-and-ai/models-and-research/google-labs/stitch-loop/" target="_blank" rel="noopener noreferrer">Introducing Stitch Loop: A new way to build and evolve products</a> · <a href="https://stitch.google.com/" target="_blank" rel="noopener noreferrer">Google Stitch</a> · <a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-4-carbon-now-available/" target="_blank" rel="noopener noreferrer">Gemini 4 Carbon is now available</a> · <a href="https://deepmind.google/blog/introducing-codemender-an-ai-agent-for-code-security/" target="_blank" rel="noopener noreferrer">Introducing CodeMender: an AI agent for code security</a> · <a href="https://github.com/google-labs-code/stitch-skills" target="_blank" rel="noopener noreferrer">google-labs-code/stitch-skills（开源仓库）</a> · <a href="https://github.com/google-labs-code/stitch-skills/blob/main/plugins/stitch-utilities/skills/stitch-loop/SKILL.md" target="_blank" rel="noopener noreferrer">stitch-loop/SKILL.md（接力式构建循环 Skill）</a> · <a href="https://github.com/google-labs-code/stitch-skills/blob/main/plugins/stitch-utilities/skills/design-md/SKILL.md" target="_blank" rel="noopener noreferrer">design-md/SKILL.md（配合 DESIGN.md 的 Skill）</a></p>
