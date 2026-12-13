---
title: "pstack 深度解析：用 60 个 Agent Skill、22 套剧本与 24 条原则治好 AI 敷衍写码"
description: "深入拆解 backnotprop/pstack（将 Lauren Tan 原创 cursor/plugins/pstack 改造为跨工具中立镜像）：从 /poteto-mode 路由、/arena 跨模型嫁接、/interrogate 对抗验证到 Codex／Antigravity／Claude Code 适配层。"
pubDate: 2026-12-11T12:44:00+01:00
category: "Agent Engineering"
tags: ["pstack", "agent-skills", "claude-code", "codex", "antigravity", "multi-agent"]
keywords: ["pstack Agent Skills", "backnotprop/pstack", "Agent Skill 规范", "Claude Code 插件", "OpenAI Codex CLI", "Antigravity 多智能体", "AI 编码工作流", "AI 工程师", "Agentic AI", "多 Agent 协作"]
featured: false
author: "Alex Trinity"
readTime: "阅读时间 8 分钟"
cardImage: "./cover.webp"
cardImageAlt: "包含 pstack 官方标志与指南插画的编辑封面图"
---

几乎每位工程师都体验过 AI 编程助手“敷衍写码”的经典瞬间：明明要求重构鉴权模块，模型却顺手删掉边界校验、用宽泛的 `try/catch` 吞掉异常，并在最后自信地宣布“测试已通过”。问题通常不在于模型缺少语法知识，而在于单次自由对话缺少**工程纪律与验证闭环**。**pstack** 正是为了治好这种“差不多就行”的 AI 写码习惯而生的 Agent Skill 套件——由 Lauren Tan（`@poteto`）在 `cursor/plugins/pstack` 原创发布，并由 `backnotprop/pstack` 改造为工具中立的跨平台镜像（当前版本 `v0.15.51`、MIT 协议、GitHub 星标 `6,809`）。

<p class="mfig-source-note"><strong>原始一手来源：</strong>本文技术拆解基于跨工具中立镜像仓库 <a href="https://github.com/backnotprop/pstack">backnotprop/pstack</a>（核心入口技能 <a href="https://github.com/backnotprop/pstack/blob/main/skills/poteto-mode/SKILL.md">skills/poteto-mode/SKILL.md</a>）、Lauren Tan 原创插件目录 <a href="https://github.com/cursor/plugins/tree/main/pstack">cursor/plugins/pstack</a> 以及作者发布的说明长文 <a href="https://x.com/poteto/article/2094457600259842065?lang=en">See Pstack Blog (@poteto)</a>。</p>

<figure class="mfig-frame"><img src="/images/pstack/official-pstack-router.avif" alt="pstack 官方 /poteto-mode 路由与工作流总览插图" width="1200" height="800" loading="eager" /><figcaption>FIG 01 // pstack 官方视觉：以 /poteto-mode 作为统一入口路由器，将模糊的开发意图分发至结构化剧本、工程原则与验证链。</figcaption></figure>

---

## 一、从 `cursor/plugins/pstack` 到工具中立镜像 `backnotprop/pstack`

在 Agent Skill 生态早期，许多高质量工作流都强绑定于单一 IDE 的专有规则格式。Lauren Tan 最初在 `cursor/plugins/pstack` 中沉淀了一整套个人高频使用的工程约束、多模型评审与自动化交付技能；而 `backnotprop/pstack` 的核心价值在于**去 Cursor 化与规范统一**：

- **单一事实来源（Single Source of Truth）**：将原本分散的提示词与工作流抽离为标准的 Markdown + YAML 技能结构，不再依赖特定编辑器的专有扩展点。
- **规模与体量**：截至 `v0.15.51`（MIT 开源协议，GitHub `6,809` stars），仓库共包含 **60 个 Agent Skill**、**22 套端到端工作流剧本（Playbooks）**、归入 **5 大分组的 24 条工程原则（Principles）**，以及 **2 个专职子代理定义**（`poteto-agent.md` 与 `comment-sicko.md`）。
- **跨 Harness 适配**：通过独立的适配层文件（如 `antigravity.md`、`claude-code.md`）以及 Codex 策略脚本 `codex-policy.py`，让同一套技能库可以在 Claude Code、OpenAI Codex、Antigravity 与 Cursor 之间零漂移复用。

---

## 二、全局架构总览：`/poteto-mode`、22 套剧本与 24 条原则

如果把 60 个 Skill 直接丢进模型的上下文窗口，模型反而会因为工具过载而无所适从。`pstack` 的解法是设立一个极简但强约束的入口路由器——**`/poteto-mode`**。

<figure class="mfig-frame"><img src="/images/pstack/fig01-pstack-architecture.zh-hans.svg" alt="pstack 架构总览图：展示 /poteto-mode 路由器、22 套剧本、24 条工程原则与跨平台镜像结构" width="960" height="480" loading="lazy" /><figcaption>FIG 02 // pstack 架构总览：/poteto-mode 负责意图分类与调度，将任务路由至 22 套剧本、5 大分组 24 条原则以及 60 项专职技能。</figcaption></figure>

### 1. `/poteto-mode` 的核心工作机制

`/poteto-mode` 并不亲自包揽所有代码修改，而是扮演“总控调度器（Router）”的角色，遵循**提问 → 路由 → 验证**三段式纪律：

1. **意图分类与澄清**：当需求存在边界模糊、假设未对齐或验收标准缺失时，先收窄范围再动手，避免模型沿着错误方向一口气生成数百行废代码。
2. **匹配剧本（Playbooks）**：根据任务类型（例如从零设计、缺陷排查、大规模重构或代码审查），从 **22 套工作流剧本**中挑选对应的阶段编排。
3. **注入原则与调度技能链**：将 **24 条工程原则**作为硬性护栏挂载到执行上下文中，并按需唤起具体的专职 Skill 或子代理。

### 2. 5 大分组与 24 条原则：给 AI 套上“工程常识”

为什么 AI 写出来的代码常常“能跑但不敢上线”？因为模型默认优化的是“尽快给出看起来完整的答案”，而不是长期可维护性。`pstack` 将 **24 条原则**划分为 **5 大分组**，覆盖从架构理解、设计取舍、实现克制、测试验证到代码注释与收尾的全周期。例如：

- **禁止静默降级与假通过**：不允许为了消除报错而删除断言、跳过测试或用空 `catch` 掩盖异常。
- **最小改动面与可逆性**：拒绝顺手重构无关文件，要求每个变更都有清晰的因果边界。
- **子代理专职约束**：借助 `poteto-agent.md` 与 `comment-sicko.md` 两份子代理定义，把通用执行与极端严格的注释／代码洁癖审查拆分开来，避免“自己写、自己夸”的确认偏误。

<figure class="mfig-frame"><img src="/images/pstack/official-pstack-design.avif" alt="pstack 官方工程设计原则与规范插图" width="1200" height="800" loading="lazy" /><figcaption>FIG 03 // pstack 官方视觉：24 条原则（分为 5 大分组）在规划与编码阶段约束模型的实现路径，减少过度设计与静默降级。</figcaption></figure>

---

## 三、多代理执行引擎：`/arena`、`/interrogate` 与 `/swarm`

当单模型单会话已经不足以应对高风险架构决策或大型并行任务时，`pstack` 提供了三套分工明确的协同引擎，在代码库中分别对应不同的多代理编排形态。

<figure class="mfig-frame"><img src="/images/pstack/fig02-arena-interrogate-flow.zh-hans.svg" alt="多代理执行引擎对比图：/arena 六阶段跨模型嫁接、/interrogate 对抗式实证审查与 /swarm 并行切片流程" width="960" height="460" loading="lazy" /><figcaption>FIG 04 // 三种专职多代理编排模式：/arena 的六阶段跨模型嫁接、/interrogate 的对抗式实证审查，以及 /swarm 的并行调度。</figcaption></figure>

### 1. `/arena`：六阶段跨模型“选优 + 嫁接”

不同前沿模型往往各有偏科——有的擅长架构抽象，有的边界条件考虑得更周全。`/arena` 不是简单地让模型投票，而是执行一套严谨的**六阶段合成流水线**：

1. **Frame（锁定规格）**：先固定问题边界、约束与评估标准，确保所有参赛模型面对完全一致的输入。
2. **Fan out（多模型并行）**：将同一任务同时派发给多个异构模型独立求解。
3. **Cross-judge（盲测互评）**：隐藏模型身份进行交叉评审，逐项拆解各方案的架构缺陷、边界遗漏与复杂度代价。
4. **Pick base（选定主干）**：选出整体结构最稳健的方案作为基础骨架。
5. **Graft（嫁接优点）**：将落选方案中更优雅的边界处理、数据结构或性能优化精确“嫁接”到主干方案上，而不是生硬拼凑。
6. **Verify（实测验证）**：对最终合成的代码执行真实测试与静态检查，验证嫁接后不存在隐性冲突。

### 2. `/interrogate`：对抗式实证审查

在常规流程中，让同一个会话去“检查一下自己写的代码有没有问题”往往流于形式。`/interrogate` 引入**对抗式审查（Adversarial Verification）**机制：审讯者角色默认怀疑一切未经实证的结论，要求针对每一条核心断言提供可追溯的文件路径、行号、命令输出或实际测试结果。凡是无法在当前工作区复现或佐证的“已完成”声明，都会被直接打回重做。

<figure class="mfig-frame"><img src="/images/pstack/official-pstack-verification.avif" alt="pstack 官方对抗验证与实证检查插图" width="1200" height="800" loading="lazy" /><figcaption>FIG 05 // pstack 官方视觉：/interrogate 强制要求以真实命令输出、测试结果与代码证据取代模型的口头保证。</figcaption></figure>

### 3. `/swarm` 与 `worker.md`：并行切片与长时间自主推进

对于可以拆分为多个独立模块或批量文件改造的任务，`/swarm` 会依据标准化的 **`worker.md`** 契约派生多个并行工作代理。每个 Worker 仅认领明确划分的文件切片与验收条件，避免并行修改同一文件产生覆盖冲突，使整套工程流程适合长周期或过夜（Overnight）批量推进。

<figure class="mfig-frame"><img src="/images/pstack/official-pstack-overnight.avif" alt="pstack 官方长时间自主运行与交付插图" width="1200" height="800" loading="lazy" /><figcaption>FIG 06 // pstack 官方视觉：借助 /swarm 与 worker.md 的清晰任务边界，支持长周期与多代理并发交付。</figcaption></figure>

---

## 四、跨工具适配层：Codex 策略、Antigravity 与 Claude Code

`backnotprop/pstack` 之所以能在多个 AI 编程工具间保持行为一致，关键在于它没有把“跨平台”停留在口号上，而是针对不同 Harness 的底层机制做了工程化对齐：

| 适配组件 / 目标平台 | 核心文件或机制 | 解决的工程问题 |
| :--- | :--- | :--- |
| **OpenAI Codex** | `codex-policy.py` | 自动为 **59 个显式触发 Skill** 生成 `openai.yaml` 策略配置，防止模型在普通对话中误触发高成本或破坏性技能 |
| **Antigravity** | `antigravity.md` | 将 `pstack` 的子代理路由、工作区隔离与验证规范映射到 Antigravity 编排原语 |
| **Claude Code** | `claude-code.md` | 对齐 Claude Code 的斜杠命令、子代理调用与插件目录约定 |
| **模型角色映射** | `/setup-pstack` | 检测当前运行时可用的模型标识，将批评者、Worker、评审团等不同角色绑定到最合适的模型档位，并持久化配置（如 `pstack-models.md`） |

其中，`codex-policy.py` 的设计非常值得借鉴：60 个 Skill 中除了入口路由器外，其余 **59 个专职 Skill 均被标记为显式触发（explicit-only）**，由脚本统一生成对应的 `openai.yaml`。这从根源上避免了“技能越多、模型越容易乱调工具”的上下文污染问题。

---

## 五、安装与初始化：快速接入 `backnotprop/pstack`

根据你使用的编程代理，可以通过 `skills` CLI 或 Claude Code 插件市场完成安装：

```bash
# 1. 交互式安装（选择需要接入的 Skill 与目标 Agent）
npx skills add backnotprop/pstack

# 2. 直接安装到指定 Agent（例如 Claude Code）
npx skills add backnotprop/pstack -a claude-code
```

如果你希望在 Claude Code 中通过官方插件市场直接安装原始 `cursor/plugins` 中的版本，也可以在会话内执行：

```bash
/plugin marketplace add cursor/plugins
/plugin install pstack@cursor-plugins
```

安装完成后，建议第一时间在对话中运行初始化向导：

```text
/setup-pstack
```

`/setup-pstack` 会扫描当前运行时环境可用的模型列表，引导你为不同子代理角色（例如执行 Worker、代码审查者与 `/arena` 评委）分配对应的模型预算与档位，并将映射结果持久化到工作区规则文件中。随后，只需输入 `/poteto-mode` 描述你的开发目标，即可启动整套由剧本、原则与对抗验证驱动的工程工作流。

<p class="mfig-source-note"><strong>参考与延伸阅读：</strong>完整源码与 60 项 Skill 定义见 <a href="https://github.com/backnotprop/pstack">backnotprop/pstack</a>（入口技能 <a href="https://github.com/backnotprop/pstack/blob/main/skills/poteto-mode/SKILL.md">skills/poteto-mode/SKILL.md</a>）；原始插件仓库见 <a href="https://github.com/cursor/plugins/tree/main/pstack">cursor/plugins/pstack</a>；设计背景与作者阐述见 <a href="https://x.com/poteto/article/2094457600259842065?lang=en">See Pstack Blog (@poteto)</a>。</p>
