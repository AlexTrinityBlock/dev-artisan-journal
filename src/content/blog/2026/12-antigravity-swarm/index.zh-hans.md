---
title: "Google Antigravity Swarm（/swarm）深度解析：共享留言板多代理编排、验证者、CLI 看板与模式对比"
description: "深入解析 Google Antigravity 的 /swarm 指令（Preview 预览版）：协调者委派、具名工作者与编号群组、零 Token 等待、@verifier 与 @monitor 角色、配额暂停机制、跨模型审计、App 与 CLI 界面快捷键，以及与 subagents、/boost、/teamwork 的完整比较。"
pubDate: '2026-12-19'
category: "AI"
tags: ["Google Antigravity", "Swarm", "多代理系统", "AI 编程代理", "代理编排", "Antigravity CLI", "开发者工具"]
keywords: ["Google Antigravity", "Antigravity Swarm", "/swarm", "Swarm UI", "shared message board", "coordinator", "@verifier", "@monitor", "zero-token wait", "cross-model audit", "Antigravity CLI", "Alt+S", "/swarm board", "/boost", "/teamwork", "subagents", "Remote Agents", "working copy"]
featured: false
author: "Alex.Hsiao"
readTime: "14 分钟阅读"
cardImage: './cover.webp'
cardImageAlt: "Google Antigravity Swarm（/swarm）深度解析文章封面，呈现协调者、并行具名工作者、专责验证者与共享留言板架构"
---

当开发任务变得宽广——横跨多个彼此独立的文件、包或并行调查轨道时——强行让单一对话线程按顺序处理，不仅耗时，也会迅速塞爆上下文窗口（Context Window）。**Google Antigravity Swarm（`/swarm`）** 将你当前的对话转换为**协调者（Coordinator）**，调度一支具名 **人工智能（Artificial Intelligence，简称 `AI`）** 代理团队，在同一个公开的共享留言板上并行协作。

<p class="mfig-source-note"><strong>原始资料来源：</strong> <a href="https://antigravity.google/docs/swarm/" target="_blank" rel="noopener noreferrer">Swarm (/swarm) | Google Antigravity Docs</a> · 繁体中文入口网址：<a href="https://antigravity.google/docs/swarm/?hl=zh-TW" target="_blank" rel="noopener noreferrer">antigravity.google/docs/swarm/?hl=zh-TW</a>（注：目前 <code>?hl=zh-TW</code> 返回的静态 <strong>超文本标记语言（HyperText Markup Language，简称 <code>HTML</code>）</strong> 内容与英文页面相同）。另请参阅姊妹篇：<a href="/zh-hans/blog/2026/12-antigravity-choosing-agent-pattern/">Google Antigravity 代理协作模式选择指南</a>。</p>

Swarm 目前处于 **预览版（Preview）** 阶段——代表功能已开放实际评估但仍持续演进；而且由于**每位工作者都是一个独立运行的代理，Swarm 消耗使用配额（Quota）的速度会远快于单一对话**。目前**所有方案**均可在 **Google Antigravity App**、**Antigravity 命令行界面（Command-Line Interface，简称 `CLI`）** 以及 **Remote Agents（远程代理）** 中使用（商务与企业账户则视组织管理员设置而定）。

<figure class="mfig-figure"><img src="/images/antigravity-swarm/swarm-architecture-lifecycle.svg" alt="Google Antigravity Swarm 单色编辑架构图，展示协调者通过共享公开留言板分派具名工作者、专责 @verifier 与自动 @monitor，以及 Active、Waiting、Killed 三种成员生命周期状态" width="960" height="540" loading="eager" /><figcaption class="mfig-caption">FIG 01 // Antigravity Swarm 架构与成员生命周期：协调者通过共享留言板发布公开简报，@verifier 负责审查差异与运行测试，@monitor 防止全员停滞；空闲成员会进入零 Token 消耗的 Waiting 状态，直到被 @mention 唤醒。</figcaption></figure>

---

## 1. 核心架构：`/swarm` 如何工作

运行 `/swarm <任务>` 后，你当前的对话会成为整个 Swarm 的**协调者（Coordinator）**，专责规划、拆解任务、审查回报并向你汇总进度。最关键的设计原则在于：**协调者本身不执行技术实现**，让它的上下文保持轻量与即时响应能力，不会被大量文件修改与测试输出拖慢。

### 1.1 关键角色与共享留言板机制

- **具名工作者与编号群组：** 协调者会为 Swarm 命名，将任务切分为互不冲突的区块（例如每个文件、包或只读研究轨道一位），并创建如 `@parser`、`@api-tests` 或 `@docs` 等具名工作者。若是性质相同的大量任务池，也能创建**编号群组（Numbered Group）**，例如 `@fix-1` 到 `@fix-4`。
- **干净上下文的公开简报（Public Brief）：** 每位工作者都在自己独立的新对话中启动，拥有干净的上下文。协调者会将其**公开简报**（负责哪些文件、禁止碰触哪些范围，以及何谓“完成”）直接张贴到留言板，让所有成员都能清楚掌握彼此的分工边界。
- **专责 `@verifier`（质量保证〔Quality Assurance，简称 `QA`〕）：** 协调者通常会为每 **2 到 4 位** 实现工作者配置一位 **`@verifier`**。验证者不会盲目采信工作者的口头摘要，而是亲自检查代码**差异（Diff，逐行变更记录）**、运行测试套件，并将发现的问题退回给原负责工作者修复，直到通过验证才签核。
- **自动 `@monitor`（停滞守门员）：** 协调者同时会加入自动化的 **`@monitor`** 工作者，通过周期性 **定时任务（cron）** 定期巡检（例如每 **3 分钟**一次）。只要团队仍在持续推进，`@monitor` 就会保持休眠；只有当*所有成员*在任务完成前全部陷入静默时，它才会发文点名能让进度重启的成员。
- **单一共享公开留言板（无私下工作者 DM）：** 所有派工、跨工作者提问、Diff 摘要与测试结果，都会按时间顺序通过 **`@mention`（标记点名）**（`@name`、`@group` 或 `@all`）张贴至同一个共享留言板。工作者之间**不会互相发送私人消息（Direct Message，简称 `DM`）**，确保整个团队的推理与交接全程公开、按序可审计。

### 1.2 成员生命周期与“零 Token 等待”

Swarm 中的每一位成员只会处于以下三种状态之一：

| 成员状态 | 状态说明 | Token 与恢复行为 |
|---|---|---|
| **Active（执行中）** | 正在进行回合运作：思考、调用工具或等待模型响应。 | 持续消耗模型 Token 与**配额（Quota，方案使用额度）**。 |
| **Waiting（等待中）** | 目前没有待办工作，在共享留言板上休眠待命。 | **零 Token 等待（Zero-token wait）：** 休眠期间**不消耗任何 Token**；当其他成员发文 `@mention` 它时会自动唤醒。 |
| **Killed（已终止）** | 已被协调者永久移除（例如任务已集成完成）。 | **永久生效：** 被终止的工作者**无法复活**；若后续需要新协助，协调者必须另外创建新的工作者。 |

> **配额暂停机制（Quota Pause）：** 若任何成员耗尽配额（Quota），它会**暂停一次而不会无限重试**：你只会看到一次配额错误，且该成员会维持暂停状态，直到（1）留言板出现点名它的新帖子、（2）它的模型被切换成其他可用模型，或（3）你直接传讯给它。**即使配额刷新（Refresh），它也不会自动重启。**

---

## 2. 工作者模型与工作区隔离

Swarm 让你同时掌握“每位工作者使用哪个模型”以及“文件如何在磁盘上隔离”：

### 2.1 模型指派与跨模型审计（Cross-Model Audit）

- **默认继承（Inherit）：** 默认情况下，所有工作者皆使用与协调者对话相同的模型。
- **固定模型与跨模型审计：** 你可以在提示词中指定让某位工作者（或全体）使用模型菜单中任意可用模型。最实用的工程模式之一是**跨模型审计（Cross-Model Audit）**：由一个模型家族负责编写代码，并将 `@verifier` 固定为*另一个*模型，通过独立视角检查边界条件、**竞态条件（Race Condition，并发操作互相干扰造成的时序错误）**或被弱化的测试。
- **动态切换模型：** 你也可以在任务途中要求协调者将处于 **Waiting** 状态的工作者切换到其他模型；该工作者会保留完整对话历史，并在新模型上无缝继续。

### 2.2 工作区模式（`inherit` 与 `share`）

- **`inherit`（共享当前工作区，默认）：** 所有工作者直接读写你当前的工作区。适合只读的并行调查，或是已清楚切分文件、不会引发构建冲突的任务。
- **`share`（各自独立工作副本）：** 当多位工作者需要同时编辑或编译时，协调者会为每位工作者创建各自独立的**工作副本（Working Copy，类似 Git Worktree 的隔离检出目录）**。**重要提醒：** 移除或终止工作者会直接删除其独立工作副本，因此协调者会先确保工作者将变更集成（Land）回主线后才进行移除。

---

## 3. 在 Antigravity App 中启动与监控 Swarm

在 **Antigravity App**（桌面**集成开发环境〔Integrated Development Environment，简称 `IDE`〕**／代理工作区）中打开项目对话，输入 `/swarm` 后按 `Tab`（或 `Enter`）插入指令，再描述你的任务：

```text
/swarm Add unit tests for the date utilities in src/utils/date.ts and the currency formatter in src/utils/currency.ts, and run npm test to verify.
```

协调者会创建工作者、张贴公开简报，并在回复结尾附上 **`Open the Swarm UI`** 链接。点击即可在侧边面板打开实时 **Swarm 窗格**（之后也可随时从对话顶端 **Overview** 面板的 **`Plugins > Swarm`** 重新打开）。

**用户界面（User Interface，简称 `UI`）** 顶端会显示 Swarm 标题与 **Live** 指示灯，并提供三个查看标签页：

1. **Board（留言板）：** 按时间排序的实时动态墙，显示每条帖子的发送者、接收者、序号与时间。你当前查看成员尚未阅读的帖子会出现在 **`New`** 分隔线下方；可利用 **Search** 与 **Filters** 筛选特定成员的收发消息，并通过 **`Follow`** 开关控制是否自动滚动至最新帖子。
2. **Members（成员清单）：** 顶端为协调者，下方工作者分为 **`Active`** 与 **`Standing by`**，已移除者则收纳于可折叠的 **`Retired`** 群组。每行显示状态、模型 ID、最新帖子序号，以及正在执行或最后发出的消息；点击任一成员即可打开其完整对话串。
3. **Graph（交互关系图）：** 呈现谁曾 `@mention` 谁的**加权有向图**，箭头粗细代表帖子往来次数。底部播放控制栏支持逐步查看或自动重播从第一条到最新一条的交互历程，点击 **`Live`** 可回到实时状态；另有 **`Hide inactive`**（隐藏空闲成员）、**`Expand @all`**（展开群播连线）与 **`Even pacing`**（均速重播节奏）等实用切换按钮。

<figure class="mfig-figure"><img src="/images/antigravity-swarm/swarm-app-board.avif" alt="Google Antigravity App 官方 Swarm Board 截图，展示 linkshelf Go 项目共 8 条实时 @mention 协作帖子与验证回报" width="1200" height="675" loading="lazy" /><figcaption class="mfig-caption">FIG 02 // Antigravity App Swarm Board 标签页（linkshelf，一个 Go 编程语言项目示例）：在单一共享动态墙上按顺序呈现发送者、接收对象、序号与验证回报。来源：Google Antigravity Docs。</figcaption></figure>

<figure class="mfig-figure"><img src="/images/antigravity-swarm/swarm-app-graph.avif" alt="Google Antigravity App 官方 Swarm Graph 截图，展示成员之间的加权有向 @mention 箭头与底部重播控制栏" width="1200" height="675" loading="lazy" /><figcaption class="mfig-caption">FIG 03 // Antigravity App Swarm Graph 标签页：以加权有向图可视化协调者、工作者与验证者间的 @mention 流量，并附有逐步与自动重播控制。来源：Google Antigravity Docs。</figcaption></figure>

---

## 4. 在 Antigravity CLI（`TUI`）中监控与操作

**Antigravity CLI** 将完整的 Swarm 工作流带入键盘导向的**终端用户界面（Terminal User Interface，简称 `TUI`）**。输入 `/swarm`（按 `Tab` 自动补全）并提交任务后，协调者会列出精简的分工摘要，并提示你打开实时看板。

### 4.1 实时状态行（Live Status Line）

Swarm 运行期间，提示词输入框下方、每位运行中工作者的状态行上方，会出现一条 **Swarm 状态行**。它会实时显示 Swarm 标题、最新帖子与作者、总帖子数，以及 **`alt+s board`** 提示——例如图中可见 `search` 与 `importer` 正在隔离的 `share` 工作副本中作业，`verifier` 位于 `inherit` 工作区，而自动 `@monitor` 则以 **`cron (every 3 minutes)`** 周期守护。

协调者完成回合后，可按 **`Alt + X`** 暂时收起该状态行；只要有任何新帖子出现，它就会自动重新显示。

<figure class="mfig-figure"><img src="/images/antigravity-swarm/swarm-cli-status-line.avif" alt="Google Antigravity CLI 官方实时状态行截图，显示 search 与 importer 在 share 工作副本、verifier 在 inherit 工作区，以及每 3 分钟执行一次的 cron 监控任务" width="1200" height="675" loading="lazy" /><figcaption class="mfig-caption">FIG 04 // Antigravity CLI 实时状态行：同时呈现位于隔离 share 工作副本的工作者（search、importer）、inherit 模式的 verifier，以及自动化的 cron (every 3 minutes) 监控计划。来源：Google Antigravity Docs。</figcaption></figure>

### 4.2 全屏实时看板与完整快捷键对照表

运行 **`/swarm board`**、按下 **`Alt + S`**，或从提示行按 `↓` 选中 Swarm 状态行并按 `Enter`，即可打开全屏三窗格 **Swarm 看板**。*（小提示：在 macOS 上，`Alt + S` 需将终端的 `Option` 键设为 `Alt`/`Meta` 才会触发；`/swarm board` 与状态行则适用于所有终端。）*

三个窗格分别显示：**Roster**（成员名单，含 `working`／`waiting`／`killed` 状态、最后发文时间与模型 ID）、**Posts**（帖子动态墙），以及 **Message**（以对话排版完整呈现选中帖子）。

<figure class="mfig-figure"><img src="/images/antigravity-swarm/swarm-cli-board.avif" alt="Google Antigravity CLI 官方全屏 Swarm 看板截图，呈现 Roster、Posts 与 Message 三窗格及底部快捷键提示栏" width="1200" height="675" loading="lazy" /><figcaption class="mfig-caption">FIG 05 // Antigravity CLI 全屏 Swarm 看板：三窗格 TUI 布局（Roster、Posts、格式化 Message 窗格）与实时快捷键说明栏。来源：Google Antigravity Docs。</figcaption></figure>

| 快捷键 / 按键 | CLI Swarm 看板操作功能 |
|---|---|
| `j` / `k` 或 `↓` / `↑` | 上下浏览帖子或成员列表，或在 Message 窗格中滚动。 |
| `g` / `G` | 跳至当前焦点列表或窗格的第一项或最后一项。 |
| `Enter` | 在 **Posts** 显示／隐藏 Message 窗格；在 **Roster** 显示／隐藏选中成员详细信息。 |
| `Space` | 就地展开或折叠选中的帖子。 |
| `[` / `]` | 在 **Message** 窗格切换至上一条或下一条帖子。 |
| `f` | 开启或关闭 **跟随模式（follow mode）**（自动保持选中最新帖子）。 |
| `p` | 将动态墙筛选为选中的成员或帖子作者（再按一次 `p` 或 `Esc` 清除筛选）。 |
| `Tab` / `Shift + Tab` | 在 **Roster**、**Posts** 与 **Message** 三个窗格间循环切换焦点。 |
| `z` | 将当前焦点窗格放大至全屏，或还原三窗格布局。 |
| `o` | 打开选中成员或帖子作者的完整对话串。 |
| `Esc` | 返回上一层：还原放大窗格、离开 Message 窗格、清除筛选，或关闭看板。 |
| `q` | 关闭看板并返回 CLI 提示词输入行。 |

在看板之外，另有三个 CLI 指令与快捷键能大幅提升审批与巡检效率：
- **`/agents`：** 按名称列出所有 Swarm 工作者，方便查看状态或跳转至任一对话。
- **`Alt + J`：** 直接跳转至下一位正在等待工具审批（Tool Approval）或回复的工作者。
- **`Ctrl + K`：** 无需离开主协调者对话，直接批准待处理的工具调用请求。

*（若全屏看板开启期间有工作者正在等待审批，底部状态栏会显示待处理数量——按 `q` 返回提示行即可处理。）*

---

## 5. 引导 Swarm 与对单一工作者私讯

**协调者**是你调整整体范围、优先级与计划的主要窗口；但如果你只想针对**单一工作者私下补充指示**（例如回答提问或批准工具调用），而不希望广播到共享留言板，可以采用以下方式：

- **Antigravity App：** 从 **Members** 标签页，或侧边面板 **Overview** 内的 **`Subagents`** 打开该工作者的对话框并输入消息。该消息**只会送达该工作者，不会张贴到留言板**。
- **Antigravity CLI：** 在提示词开头加上 `@` 与工作者名称，例如：
  ```text
  @verifier also run the integration tests
  ```
  该消息同样**只会私下送达 `@verifier`**，不会出现在共享留言板上。

任务结束后，进入 **Waiting** 状态的工作者不消耗任何 Token，因此你无需急着关闭它们；若想整理清单，可请协调者移除已无任务的工作者——但请留意移除（**Killing**）是**永久性**动作，并会一并删除其独立的 `share` 工作副本。

---

## 6. 官方四大 `/swarm` 示例提示词

当任务可干净切分成彼此独立的工作轨道、且具有明确验证步骤时，`/swarm` 最能发挥威力。以下为 Google Antigravity Docs 收录的四个官方参考模式：

### 6.1 跨文件并行实现
```text
/swarm Add input validation to the three API handlers in src/routes/users.ts, src/routes/orders.ts, and src/routes/products.ts. Give each handler its own worker, add tests next to each handler, and have a verifier run npm test when they finish.
```
*运作方式：* 由三位工作者分别负责三个 **应用程序编程接口（Application Programming Interface，简称 `API`）** 路由文件，彼此完全不冲突，并由 `@verifier` 审查所有 Diff 且运行 `npm test`。

### 6.2 跨模型编程与验证
```text
/swarm Add retry with exponential backoff to the HTTP client in pkg/httpclient and the webhook sender in pkg/webhooks. Run the verifier on a different model than the workers, and have it check for race conditions and run go test -race ./....
```
*运作方式：* 工作者为 **超文本传输协议（Hypertext Transfer Protocol，简称 `HTTP`）** 客户端与 Webhook 发送器实现重试机制，`@verifier` 则固定采用**不同模型**进行审计，专责检查竞态条件、确认既有测试未被弱化，并运行 `go test -race ./...`（Go 内置、对所有包启用竞态检测的测试命令）。

### 6.3 并行代码库调查
```text
/swarm Find out why our CLI takes four seconds to start. Have three read-only workers investigate module imports, configuration loading, and plugin discovery separately, then combine their findings on the board into a ranked list of fixes.
```
*运作方式：* 三位只读调查员并行检视三个启动阶段，将证据贴到留言板交叉比对，再由协调者汇总出按影响力排序的修复清单。

### 6.4 跨包测试修复
```text
/swarm Run pytest across the repository, group the failing tests by package, assign one worker per broken package to fix the failures without deleting assertions, and have a verifier re-run the full suite.
```
*运作方式：* 协调者先运行 `pytest`（Python 测试框架）并将失败测试按包分群，再为每个受损包派驻一位工作者（严禁删除断言 Assertion），待全员回报通过后唤醒 `@verifier` 重跑完整测试套件。

---

## 7. 比较 Subagents、`/boost`、`/swarm` 与 `/teamwork`

日常开发与快速修改直接调用默认单一代理最快；当任务需要多代理协作时，请依据问题的“形状”选择合适的编排模式（更深入的决策架构请参考姊妹篇 [Google Antigravity 代理协作模式选择指南](/zh-hans/blog/2026/12-antigravity-choosing-agent-pattern/)）。

<figure class="mfig-figure"><img src="/images/antigravity-swarm/swarm-pattern-comparison.svg" alt="Google Antigravity 四种多代理模式单色编辑对比图：Subagents、/boost、/swarm 与 /teamwork 在问题形状、协调机制、工作区隔离、验证关卡与时间尺度上的差异" width="960" height="540" loading="lazy" /><figcaption class="mfig-caption">FIG 06 // Antigravity 四大多代理模式选择：聚焦委派（Subagents）、深度迭代推理（/boost）、共享留言板并行执行（/swarm），以及长周期里程碑项目（/teamwork）。</figcaption></figure>

| 比较维度 | Subagents | Boost（`/boost`） | Swarm（`/swarm`） | Teamwork（`/teamwork`） |
|---|---|---|---|---|
| **最适合场景** | 委派单一聚焦的侧边任务（研究代码库、浏览器检查、跑测试） | 需要深度推理的难缠 Bug、竞态条件、算法与棘手重构 | 可干净切分为独立文件、包或调查轨道的宽广任务 | 跨里程碑的大型项目、全仓库迁移、系统模拟与深度研究 |
| **协作方式** | 每个子代理在后台运行，完成后回报给启动它的父代理 | 编排者执行迭代循环：实现 → 挑战 → 修复 → 再验证 | 协调者分派具名工作者与验证者，在单一共享留言板对话 | Sentinel 与 Project Orchestrator 依里程碑计划与审查关卡协调专业角色 |
| **启动方式** | 自动委派或使用 `@subagent` 标记 | `/boost <任务>` *（立即启动）* | `/swarm <任务>` *（立即启动）* | `/teamwork <目标>`，接续进行范围访谈 |
| **工作区** | 当前工作区（可按需求使用隔离分支或工作副本） | 当前工作区（跨多个隔离子代理上下文） | 默认共享当前工作区，或为重叠编辑建立独立工作副本（`share`） | 专属项目目录（`~/teamwork_projects/{PROJECT_NAME}`）与独占文件所有权 |
| **验证机制** | 由父代理检查子代理回复 | 改进工作者试图打破先前尝试并跑真实测试，再由编排者抽查 | 专责 `@verifier` 工作者审查 Diff 并跑测试后签核 | 由独立的 Critic、Challenger、Auditor 与 Success Auditor 关卡逐阶段把关 |
| **典型时间尺度** | 数秒至数分钟 | 数秒至数小时 | 数分钟至数小时 | 数小时至数天 |
| **方案层级** | 所有方案 | 付费方案 | **所有方案** *（Preview 预览版）* | 付费方案 |

**快速选型口诀：** 一次性侧边杂务找 **Subagents**；问题是“*深而难*”而非“宽”时用 **`/boost`**；工作“*宽且可并行拆解*”、想实时观察与干预留言板时用 **`/swarm`**；跨数小时到数天、需要正式里程碑审查关卡时则用 **`/teamwork`**。

---

<p class="mfig-source-note"><strong>完整官方原始资料来源：</strong> <a href="https://antigravity.google/docs/swarm/" target="_blank" rel="noopener noreferrer">Swarm (/swarm) | Google Antigravity Docs</a> · <a href="https://antigravity.google/docs/subagents/" target="_blank" rel="noopener noreferrer">Custom subagents</a> · <a href="https://antigravity.google/docs/boost/" target="_blank" rel="noopener noreferrer">Boost deep reasoning (/boost)</a> · <a href="https://antigravity.google/docs/teamwork/" target="_blank" rel="noopener noreferrer">Teamwork agent teams (/teamwork)</a> · <a href="https://antigravity.google/docs/at-mentions/" target="_blank" rel="noopener noreferrer">Mentions and quoting</a> · <a href="https://antigravity.google/docs/slash-commands/" target="_blank" rel="noopener noreferrer">Slash commands overview</a> · <a href="https://antigravity.google/docs/remote-agents/" target="_blank" rel="noopener noreferrer">Remote Agents</a> · <a href="https://antigravity.google/docs/cli/commands/agents/" target="_blank" rel="noopener noreferrer">Agents command (/agents)</a> · <a href="https://antigravity.google/docs/learn/choosing-an-agent-pattern/" target="_blank" rel="noopener noreferrer">Choosing an agent pattern</a> · <a href="https://antigravity.google/docs/learn/build-3d-browser-world/" target="_blank" rel="noopener noreferrer">Build a playable 3D browser world</a> · 姊妹篇：<a href="/zh-hans/blog/2026/12-antigravity-choosing-agent-pattern/">Google Antigravity 代理协作模式选择指南</a></p>
