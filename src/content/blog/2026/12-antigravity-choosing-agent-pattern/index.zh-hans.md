---
title: "Google Antigravity 代理模式选择指南：Single Thread、Orchestrator、/boost、/swarm 与 /run-workflow"
description: "深入解析 Google Antigravity 官方代理模式选择策略：涵盖 Single Thread、Orchestrator、/boost、/swarm、/run-workflow、自定义子代理与 /teamwork，完整对比 App 与 CLI 启动方式、配额节省技巧与常见误区。"
pubDate: '2026-12-19'
category: "AI"
tags: ["Google Antigravity", "代理模式", "Orchestrator", "Boost", "Swarm", "Dynamic Workflows", "AI 代理", "多代理系统"]
keywords: ["Google Antigravity", "choosing an agent pattern", "代理模式选择", "Antigravity Orchestrator", "/boost", "/swarm", "/run-workflow", "Dynamic Workflows", "invoke_subagent", "/teamwork", "/grill-me", "/plan", "/goal", "/compact", "/effort", "/usage", "ANTIGRAVITY_PYTHON", "agent.beta.run_workflow", "Gemini 4 Neon", "Gemini 4 Hydrogen", "Gemini Carbon High"]
featured: false
author: "Alex.Hsiao"
readTime: "14 分钟阅读"
cardImage: './cover.webp'
cardImageAlt: "Google Antigravity 代理模式选择指南文章封面，呈现 Single Thread、Orchestrator、/boost、/swarm 与 /run-workflow 的分流架构"
---

使用 **Google Antigravity** 这类**人工智能（Artificial Intelligence，简称 `AI`）**开发环境时，选对模型只是成功的一半；另一半是选对**代理执行模式（Agent Pattern）**——也就是决定**大型语言模型（Large Language Model，简称 `LLM`）**如何规划、读文件、分派子任务与自我验证。拿重型多代理工作流去改一个错别字，只会浪费**配额（Quota，即方案可用额度）**与等待时间；反之，把跨模块重构塞进单一对话，则很容易引发**上下文膨胀（Context Bloat，指累积的工具输出与历史消息挤占关键指令，导致召回与推理质量下降）**。

<p class="mfig-source-note"><strong>原始资料来源：</strong> <a href="https://antigravity.google/docs/learn/choosing-an-agent-pattern/" target="_blank" rel="noopener noreferrer">Choosing an agent pattern | Google Antigravity Docs</a> · 繁体中文入口网址：<a href="https://antigravity.google/docs/learn/choosing-an-agent-pattern/?hl=zh-TW" target="_blank" rel="noopener noreferrer">?hl=zh-TW</a> <em>（注：目前 <code>?hl=zh-TW</code> 所返回的静态 <strong>超文本标记语言（HyperText Markup Language，简称 <code>HTML</code>）</strong>内容与英文页面相同）</em>。</p>

本文完整整理 Google Antigravity 的五大核心代理模式——**Single Thread（单一对话串）**、**Orchestrator（双模型编排器）**、**`/boost`**、**`/swarm`** 与 **`/run-workflow`**——以及两项相邻模式（通过 `invoke_subagent` 调用的**自定义子代理**与 **`/teamwork`**）。所有规则与参数皆严格依据官方文档，不虚构基准测试或未经验证的规格。

<figure class="mfig-figure"><img src="/images/antigravity-choosing-agent-pattern/agent-pattern-decision-tree.svg" alt="单色编辑风格决策树，按任务特性将开发工作分流至 Google Antigravity 的 Single Thread、Orchestrator、/boost、/swarm、/run-workflow、自定义子代理与 /teamwork" loading="eager" /><figcaption class="mfig-caption">FIG 01 // Google Antigravity 代理模式分流决策树：从最简单的单一循环出发，多步骤编辑搭配双模型 Orchestrator，单点难题升级为 /boost，跨模块互动并行使用 /swarm，可重复的程序化流程则交由 /run-workflow。</figcaption></figure>

---

## 1. 核心分流原则

Antigravity 的核心判断依据是**任务形状**，而非个人习惯。在加入更多代理之前，先问自己这项任务是小而独立、单点深奥、横跨多个互相影响的文件，还是可以用程序重复执行：

1. **Single Thread（单一对话串）：** 范围明确的小改动，单一循环就能干净完成读文件、修改与验证。
2. **Orchestrator（双模型编排器）：** 在**同一个对话窗口**里处理多步骤任务，由较强的**规划者（Planner）**模型负责架构与拆分，较快的**执行者（Executor）**模型负责日常修改与检查。
3. **`/boost`：** **单一难题的深度推理**——适合难缠的调试、隐蔽根因或复杂逻辑，通过反复挑战与重试提高正确率。
4. **`/swarm`：** **跨互动组件的广度并行**——让具备独立全新上下文的多位工作者通过共享任务板协作，并由 **`@verifier`** 专责验证。
5. **`/run-workflow`：** **可重复、可脚本化的批次扇出**——以 Python 脚本编排独立或分阶段的代理调用，不依赖共享任务板。

除此之外，还有两项常见的相邻模式：

- **自定义子代理（`invoke_subagent`）：** 从主对话派发单一背景子任务，非常适合将模块调查、批量转档等容易产生噪音的工作隔离开来。
- **`/teamwork`：** 针对更大规模、跨角色结构化协作项目所设计的**代理团队**工作流。

<figure class="mfig-figure"><img src="/images/antigravity-choosing-agent-pattern/agent-pattern-matrix.svg" alt="单色编辑风格二维定位图，按广度/并行度与深度/协调复杂度比较 Google Antigravity 各代理模式" loading="lazy" /><figcaption class="mfig-caption">FIG 02 // 代理模式二维定位矩阵：横轴为广度与并行度（单文件至全仓扇出），纵轴为深度与协调复杂度（直线执行至迭代验证与共享任务板协作）。</figcaption></figure>

---

## 2. 五大核心代理模式深度解析

### 2.1 Single Thread（默认单一对话循环）

在 **Single Thread** 中，单一模型于单一对话内执行经典循环：**`read → plan → edit → check → done`**。因为所有工具调用与文件内容都在同一条记录中，开销最低，也最容易追踪每一步决策。

若需调整**推理深度（Reasoning Depth，亦称思考等级 Thinking Level，即模型在回复前投入的内部思考量）**，可在**命令行界面（Command-Line Interface，简称 `CLI`）**使用 `/effort`，或于**用户界面（User Interface，简称 `UI`）**调整对应选项：

| 等级 | CLI 参数值 | 最适合的场景 |
| :--- | :--- | :--- |
| **Low** | `low` | 快速查询、格式调整、简单重命名 |
| **Medium** | `medium` | 日常错误修复、单一文件明确功能 |
| **High** | `high` | 多步骤推理、不熟悉的代码路径、谨慎重构 |
| **Extra** | `xhigh` | 单一对话下针对孤立难题投入最高推理深度 |

**何时该切换模式：** 一旦单一对话开始读取数十个无关文件、对同一个失败修复反复重试，或同时处理多个独立子系统，就会出现上下文膨胀，回复质量也会随之下降。

---

### 2.2 Orchestrator（双模型，单一对话）

**Orchestrator** 让你停留在**同一个对话窗口**内，并自动搭配两种分工明确的模型：

- **规划者模型（Planner）：** 负责高阶推理、架构判断、任务拆分，并在遇到阻碍时修正方向。
- **执行者模型（Executor）：** 负责范围明确的例行步骤——读文件、编辑与执行检查——以更快的响应速度与较低配额消耗完成工作。

在 **Pro** 与 **Ultra** 方案中，你可以于 **Settings（设置）**自由选择规划者与执行者配对（例如官方截图中的 **`Gemini 4 Neon Medium`** 规划者搭配 **`Gemini 4 Hydrogen Medium`** 执行者）。在 **Enterprise** 方案中，Orchestrator 则固定采用 **`Gemini Carbon High`**（规划者）搭配 **`Gemini Hydrogen High`**（执行者）。

<figure class="mfig-figure"><img src="/images/antigravity-choosing-agent-pattern/orchestrator-settings.avif" alt="Google Antigravity 官方 Orchestrator 设置界面截图，显示规划者为 Gemini 4 Neon Medium、执行者为 Gemini 4 Hydrogen Medium" loading="lazy" /><figcaption class="mfig-caption">FIG 03 // Google Antigravity 官方 Orchestrator 设置界面：在单一对话内将较强的规划者模型（Gemini 4 Neon Medium）与较快的执行者模型（Gemini 4 Hydrogen Medium）配对。来源：Google Antigravity Docs。</figcaption></figure>

**核心取舍：**
- **对比单独使用顶级模型：** 降低配额消耗并加速例行编辑，同时在多步骤任务上维持相近的规划品质。
- **对比单独使用快速模型：** 架构决策更稳健、减少走入死胡同的编辑，成本仅略高于纯轻量模型。
- **对比多代理模式（`/swarm`、`/run-workflow`）：** 心智负担最小、无跨代理协调开销，但仍共用一条线性对话记录，因此不提供跨隔离上下文的真正并行执行。

---

### 2.3 Boost（`/boost` —— 专攻单一难题的深度）

当任务的挑战在于**“深”而不是“广”**——例如难以复现的竞态条件、隐蔽的性能退化，或一般修复反复失败的复杂算法——就应该调用 **`/boost`**。

`/boost` 会将深度推理集中在**单一难题**上，通过结构化的**挑战与重试（Challenge-and-Retry）**循环自我检验假设、检查边界条件、修正失败路径并进行更严格的验证。需注意：**`/boost` 仅限付费方案使用**。

<figure class="mfig-figure"><img src="/images/antigravity-choosing-agent-pattern/boost-app-walkthrough.avif" alt="Google Antigravity App 官方 /boost 深度推理操作示范截图" loading="lazy" /><figcaption class="mfig-caption">FIG 04 // Google Antigravity App 官方 /boost 操作流程：以挑战与重试的深度推理循环集中解决单一高难度工程问题。来源：Google Antigravity Docs。</figcaption></figure>

**最适合：** 单一棘手 Bug、深层根因调查、关键函数的安全性或正确性审计，以及任何“一个正确答案比并行速度更重要”的场景。

---

### 2.4 Swarm（`/swarm` —— 跨互动组件的广度）

**`/swarm`** *（目前为 Preview 预览功能）* 专为**跨多个互相影响组件的广度任务**设计——例如同时更新**应用程序接口（Application Programming Interface，简称 `API`）**、前端界面与测试套件，且三者之间需要协调接口规范。

Swarm 中的每位工作者都会以**全新的上下文**启动（避免先前探索造成的上下文膨胀），并通过**共享任务板（Shared Task Board）**协作。团队可配置 **`@verifier`** 专责检查差异、执行验证并在整合前指出问题。关键优势在于：**闲置（Waiting）中的工作者不消耗任何配额与费用**，只有在被提及或指派新工作时才会唤醒。若多个工作者需同时编辑同一个仓库，也可使用独立的 **Git worktree**（共享底层仓库、但工作目录彼此隔离）避免文件冲突。

<figure class="mfig-figure"><img src="/images/antigravity-choosing-agent-pattern/swarm-app-ui.avif" alt="Google Antigravity App 官方 /swarm 界面截图，呈现多位工作者于共享任务板上并行协作" loading="lazy" /><figcaption class="mfig-caption">FIG 05 // Google Antigravity App 官方 /swarm 界面：多位拥有全新上下文的代理于共享任务板协作，闲置状态不耗费配额。来源：Google Antigravity Docs。</figcaption></figure>

若想深入了解 `/swarm` 的角色编制、任务板规范与工作区隔离机制，请参阅配套专文：[Google Antigravity `/swarm` 深度解析](/zh-hans/blog/2026/12-antigravity-swarm/)。

---

### 2.5 Dynamic Workflows（`/run-workflow` —— 可重复的 Python 编排）

**`/run-workflow`** 将“代理编排逻辑”本身写成**可重复执行的 Python 脚本**。不同于 `/swarm` 依赖自然语言在任务板上沟通，Dynamic Workflows 由 Python 代码明确控制扇出、阶段顺序与结果汇总（例如审计数十个文件、多角度平行审查或整合结构化数据）。

官方文档明确记载的关键特性：
- **Python 运行环境：** 默认使用 Antigravity 内置的 Python，也可通过 **`ANTIGRAVITY_PYTHON`** **环境变量（`env var`，即传递给运行环境的系统配置值）**指定自定义解释器（版本须 **`>= 3.8`**）。
- **安全确认门槛：** 执行脚本前会弹出**批准提示（Approval Prompt）**。
- **无共享任务板：** `/run-workflow` 中的代理不会在共享任务板上彼此对话，全由 Python 脚本掌握输入与流程。
- **SDK 一致性：** 若需在聊天界面之外进行自动化集成，Google Antigravity **软件开发套件（Software Development Kit，简称 `SDK`）** 亦于 Python 提供 `agent.beta.run_workflow`。

<figure class="mfig-figure"><img src="/images/antigravity-choosing-agent-pattern/dynamic-workflows-app.avif" alt="Google Antigravity App 官方 /run-workflow 截图，展示 Python 脚本编排与批准提示" loading="lazy" /><figcaption class="mfig-caption">FIG 06 // Google Antigravity App 官方 /run-workflow 界面：由 Python 驱动的可重复代理编排，执行前提供明确批准门槛。来源：Google Antigravity Docs。</figcaption></figure>

<figure class="mfig-figure"><img src="/images/antigravity-choosing-agent-pattern/dynamic-workflows-cli.avif" alt="Google Antigravity CLI 官方 /run-workflow 截图，呈现终端执行状态与 Ctrl+O 查看方式" loading="lazy" /><figcaption class="mfig-caption">FIG 07 // Google Antigravity CLI 官方 /run-workflow 画面：可通过 Ctrl+O 或 /tasks 实时查看后台任务进度。来源：Google Antigravity Docs。</figcaption></figure>

---

## 3. 快速决策平手决胜点（Tie-Breakers）

当两种模式看起来都合理时，可用以下三条规则快速决定：

- **Orchestrator vs. `/boost`：** 两者都聚焦在单一主流程。若是稳步推进的多步骤功能开发，选 **Orchestrator**（把例行编辑交给较快执行者更省配额）；若卡在一个真正难解的 Bug 需要反复挑战假设，选 **`/boost`**。
- **`/boost` vs. `/swarm`：** 追求**深度**（单一纠结问题需要反复检验）选 **`/boost`**；追求**广度**（多个互相影响的模块适合独立上下文并行处理）选 **`/swarm`**。
- **`/run-workflow` vs. `/swarm`：** 若工作者需要**互相沟通、协调接口或依中途发现调整方向**，选 **`/swarm`**；若扇出逻辑**确定且需要重复执行**（能直接写成 Python 脚本并重复套用），选 **`/run-workflow`**。

---

## 4. 一览比较表

| 模式 | 核心优势 | 上下文模型 | 协调机制 | 最适合场景 | 可用性 / 运行环境备注 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Single Thread** | 开销最低、流程最透明 | 单一连续对话 | 无（线性循环） | 小改动、问答、局部修复 | 可用 `/effort`（`low` / `medium` / `high` / `xhigh`）调整深度 |
| **Orchestrator** | 单一对话兼顾规划与执行效率 | 单一连续对话 | 自动双模型交接 | 日常多步骤功能开发 | Pro/Ultra 自定义配对；Enterprise 固定 `Gemini Carbon High` + `Gemini Hydrogen High` |
| **`/boost`** | 挑战与重试的深度推理 | 聚焦深度会话 | 自我挑战循环 | 单一难题调试或复杂设计 | 需付费方案 |
| **`/swarm`** | 跨互动组件的并行广度 | 每位工作者全新上下文 | 共享任务板（`@verifier`） | 跨文件重构、多角色协作 | Preview；闲置工作者不耗费配额 |
| **`/run-workflow`** | 可重复、脚本化扇出 | 依脚本调用彼此隔离 | Python 脚本（无共享板） | 批量审计、分阶段管线 | 内置 Python 或 `ANTIGRAVITY_PYTHON` `>= 3.8`；批准提示；SDK `agent.beta.run_workflow` |
| **子代理（`invoke_subagent`）** | 专注的后台委派 | 隔离的子上下文 | 消息回报父代理 | 分离易产生噪音的单一调查或转档 | 避免主对话上下文膨胀 |
| **`/teamwork`** | 结构化多角色团队工作流 | 多代理角色 | 团队协调 | 较大规模的项目交付 | 与 `/swarm` 互补 |

---

## 5. 按任务对号入座（6 个具体范例）

| 具体任务范例 | 建议模式 | 选择原因 |
| :--- | :--- | :--- |
| **1. 修正错别字、重命名变量或补上小型单元测试** | **Single Thread**（`low` / `medium`） | 单次读取、修改、检查即可完成，完全不需要协调开销。 |
| **2. 逐步实现标准 CRUD（新增、读取、更新、删除）API 与前端表单** | **Orchestrator** | 规划者设计数据流与边界条件，快速执行者高效率完成样板修改。 |
| **3. 追查普通修法反复失效的罕见并发死锁（Deadlock，指多个任务互相等待而卡死）** | **`/boost`** | 挑战与重试循环能针对单一难题反复验证假设。 |
| **4. 同时重构鉴权中间件、客户端 SDK 与集成测试** | **`/swarm`** | 多位全新上下文工作者通过共享任务板协调接口，并由 `@verifier` 审查。 |
| **5. 批量审计 40 篇 Markdown 文章的失效链接并汇总报告** | **`/run-workflow`** | 可重复执行的 Python 脚本对每个文件套用相同检查，无需任务板对话。 |
| **6. 调查遗留子系统，但不想弄脏当前的功能开发对话** | **子代理（`invoke_subagent`）** | 在独立上下文执行只读研究，只把精简结论回报回主对话。 |

---

## 6. 加入更多代理之前先规划：`/grill-me` → `/plan` → `/goal`

更多代理会同时放大“好计划”与“模糊提示词”。在启动 `/swarm` 或大型 `/run-workflow` 之前，官方建议先走完三个轻量步骤：

1. **`/grill-me`：** 让代理先反向访谈你，在动手写代码前挖出隐藏限制、边界条件与设计取舍。
   - *范例提示词：* `"/grill-me 关于将我们的 session 存储机制从 cookies 迁移至 signed tokens。"`
2. **`/plan`：** 将确切的文件范围、接口契约、修改顺序与验证步骤锁定成可审查的计划。
   - *范例提示词：* `"/plan 根据刚刚达成的共识列出迁移计划，包含确切文件与回滚检查。"`
3. **`/goal`：** 将批准的计划交给代理彻底执行，直到所有验收条件皆通过。
   - *范例提示词：* `"/goal 执行批准的迁移计划，跑完完整测试套件并确认无回归问题。"`

---

## 7. 如何在 App 与 CLI 启动各模式

Antigravity 在桌面**集成开发环境（Integrated Development Environment，简称 `IDE`）/ App** 与终端 **CLI** 上提供一致的核心模式，但操作入口略有不同：

| 模式 | 在 Antigravity App / IDE | 在 Antigravity CLI |
| :--- | :--- | :--- |
| **Single Thread** | 直接于对话框输入；从界面调整推理等级 | 直接输入；通过 `/effort` 切换（`low` / `medium` / `high` / `xhigh`） |
| **Orchestrator** | 在模型菜单选择 **Orchestrator**，于 **Settings** 配置规划者与执行者 | 执行 **`/model`** 选择 Orchestrator 配对 |
| **`/boost`** | 于输入框执行 **`/boost <任务>`** | 于 CLI 会话执行 **`/boost <任务>`** |
| **`/swarm`** | 执行 **`/swarm <任务>`** 并于 Swarm 面板追踪进度 | 执行 **`/swarm <任务>`**；用 **`/swarm board`** 查看任务板 |
| **`/run-workflow`** | 执行 **`/run-workflow`** 并批准脚本提示 | 执行 **`/run-workflow`**；按 **`Ctrl + O`** 或输入 **`/tasks`** 查看后台运行状态 |

---

## 8. 官方配额节省技巧

多代理协作非常流畅，但也更容易触及额度上限。善用以下官方建议可大幅延长可用配额：

- **将执行密集步骤交给 `Gemini 4 Hydrogen`：** 让速度更快、成本更低的模型处理例行编辑、文件搜索与格式化，将高阶模型保留给规划与难题调试。
- **`/swarm` 从小规模起步（2–3 位帮手）：** 仅建立范围真正独立的工作者；记住闲置帮手不耗费配额，避免发送不必要的唤醒消息。
- **在 `/run-workflow` 扇出时选用轻量模型：** 当 Python 脚本对数十个文件执行同样的窄范围检查时，轻量模型即可提供稳定结果并大幅节省额度。
- **定期用 `/compact` 精简上下文：** 当长对话累积大量旧 diff 与工具日志时，执行 `/compact` 摘要历史以防上下文膨胀。
- **主动监控用量：** 在 CLI 执行 **`/usage`** 查看消耗状况，并于大型并行任务前确认 **Settings** 与 **Plan** 方案上限。

---

## 9. 四个常见误区与警告

1. **拿 `/swarm` 去解单一棘手 Bug：** 多位并行工作者无法取代针对单一紧耦合根因的深度连续推理；请改用 **`/boost`** 或高 `/effort` 的单一对话。
2. **尚未 `/grill-me` 与 `/plan` 就急着并行扇出：** 模糊的需求规格会在每位工作者身上倍增放大，导致相互冲突的修改与额度浪费。
3. **把 `/run-workflow` 当成聊天室：** Dynamic Workflows **没有共享任务板**；如果工作者需要中途协调共享类型或回应彼此的新发现，请改用 **`/swarm`**。
4. **放任单一对话无限累积上下文膨胀：** 任务早已拆成多个子系统后仍硬塞在同一个对话中，会迫使模型不断重读过期记录，成本与出错率双双飙升。适时重开对话、`/compact` 或用 `invoke_subagent` 委派子任务。

---

<p class="mfig-source-note"><strong>官方主要参考来源：</strong> <a href="https://antigravity.google/docs/learn/choosing-an-agent-pattern/" target="_blank" rel="noopener noreferrer">Choosing an agent pattern</a> · <a href="https://antigravity.google/docs/learn/how-agents-work/" target="_blank" rel="noopener noreferrer">How AI agents work</a> · <a href="https://antigravity.google/docs/models/" target="_blank" rel="noopener noreferrer">Choose a model</a> · <a href="https://antigravity.google/docs/boost/" target="_blank" rel="noopener noreferrer">Boost deep reasoning (/boost)</a> · <a href="https://antigravity.google/docs/swarm/" target="_blank" rel="noopener noreferrer">Swarm (/swarm)</a> · <a href="https://antigravity.google/docs/dynamic-workflows/" target="_blank" rel="noopener noreferrer">Dynamic Workflows (/run-workflow)</a> · <a href="https://antigravity.google/docs/subagents/" target="_blank" rel="noopener noreferrer">Custom subagents</a> · <a href="https://antigravity.google/docs/teamwork/" target="_blank" rel="noopener noreferrer">Teamwork agent teams (/teamwork)</a> · <a href="https://antigravity.google/docs/commands/grill-me/" target="_blank" rel="noopener noreferrer">/grill-me</a> · <a href="https://antigravity.google/docs/plan/" target="_blank" rel="noopener noreferrer">/plan</a> · <a href="https://antigravity.google/docs/commands/goal/" target="_blank" rel="noopener noreferrer">/goal</a> · <a href="https://antigravity.google/docs/commands/compact/" target="_blank" rel="noopener noreferrer">/compact</a> · <a href="https://antigravity.google/docs/cli/commands/effort/" target="_blank" rel="noopener noreferrer">/effort</a> · <a href="https://antigravity.google/docs/cli/commands/usage/" target="_blank" rel="noopener noreferrer">/usage</a> · <a href="https://antigravity.google/docs/sdk/workflows/" target="_blank" rel="noopener noreferrer">Python SDK Workflows</a></p>
