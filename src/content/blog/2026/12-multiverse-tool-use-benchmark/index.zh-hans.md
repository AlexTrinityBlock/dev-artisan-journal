---
title: "MultiVerse 深度解析：横跨 5 种 Agent Harness 的真实工具调用基准测试"
description: "深入拆解 Google DeepMind 与 MLCommons 推出的 MultiVerse 基准测试（arXiv:2611.37957）：35 个模拟服务、809 个工具、12 模型 × 5 Harness 共 71,280 次评测、29.5% 澄清悬崖、30.6% 行为引导违规，以及 −0.05 pp 的 Harness 悖论。"
pubDate: 2026-12-27T04:00:00+01:00
category: "AI Agents"
tags: ["AI Agents", "Tool Use", "Benchmark", "Agent Harnesses", "Evaluation", "Multi-Turn", "Instruction Following", "Google DeepMind"]
cardImage: "./cover.webp"
cardImageAlt: "MultiVerse 基准测试文章封面图，结合官方环星图标与多服务桌面模拟环境预览"
readTime: "12 分钟阅读"
featured: false
author: "Alex.Hsiao"
---

# MultiVerse 深度解析：横跨 5 种 Agent Harness 的真实工具调用基准测试

只用干净、信息齐全的单轮提示词去评测会调用工具的 AI Agent，几乎会漏掉所有在生产环境里真正会出问题的环节。真实世界的工作委派往往**信息不完整**（Agent 必须先向用户追问）、**附带约束条件**（开发者或用户规定了执行顺序、依据来源与回复格式），而且总是运行在某个 **Agent Harness**（包裹大语言模型（LLM）的执行壳层，包含系统提示、工具暴露方式、上下文压缩与重试循环）之中。2026 年 11 月 27 日，Google DeepMind、Google、MLCommons、UCL 与特拉维夫大学的研究团队发布了 **MultiVerse**（*MULTI-serVice Evaluation of Real-world Steering and Elicitation*），在 **35 个模拟服务**、**809 个工具**、**796 个任务**与 **71,280 次评分尝试**上，把这些压力全部同时摊开来检验。

<p class="mfig-source-note"><strong>原始资料来源：</strong> 论文：<a href="https://arxiv.org/abs/2611.37957" target="_blank" rel="noopener noreferrer">MultiVerse: A Trustworthy Tool-Use Benchmark for Real-World Task Delegation under Harnesses</a>（<a href="https://arxiv.org/html/2611.37957" target="_blank" rel="noopener noreferrer">HTML</a> · <a href="https://arxiv.org/pdf/2611.37957" target="_blank" rel="noopener noreferrer">PDF</a>）· 官方网站与排行榜：<a href="https://multiverse-benchmark.com/" target="_blank" rel="noopener noreferrer">multiverse-benchmark.com</a> · GitHub：<a href="https://github.com/google-deepmind/MultiVerse" target="_blank" rel="noopener noreferrer">google-deepmind/MultiVerse</a> · 数据集：<a href="https://huggingface.co/datasets/google/MultiVerse" target="_blank" rel="noopener noreferrer">google/MultiVerse (Hugging Face)</a>。</p>

## 1. 为什么需要新的工具调用基准测试？

既有基准测试很少能同时反映真实委派的复杂度。作者盘点了常见的 Agent 评测：只有 `τ³-bench` 内置交互式用户模拟器，没有任何基准测试按类别拆解指令遵循率，也没有任何基准在完全相同的任务上跑过完整的 **模型 × Harness 矩阵**。更伤排行榜可信度的是，基础设施超时、过于死板的断言检查，以及会自行脑补的用户模拟器，常常被误算成 Agent 本身的失败。

MultiVerse 将设计收敛为 **11 个明确维度**，分为**真实性（D1–D5）**与**可信评测（D6–D11）**：

- **真实性（D1–D5）：** 具嵌套结构的真实 API Schema（`D1`）、涵盖干扰工具的跨服务范畴（`D2`）、会互动追问的多轮用户模拟器（`D3`）、按类别衡量的**行为引导**（Behavioral Steering，`D4`——将“有没有遵守流程／格式／前置条件”与“最终状态对不对”分开计算），以及将极简基线与终端用户 Harness 同场对决的跨 Harness 评测（`D5`）。
- **可信评测（D6–D11）：** 隐藏测试集以防数据污染（`D6`）、以最终数据库状态而非死板调用顺序判断对错（`D7`）、完全自包含的确定性沙盒（`D8`）、**基础设施错误隔离**（Infra-Error Isolation，`D9`——配额／限流／容器错误会自动重试，不计入 Agent 失败）、经人工审计的用户模拟器与验证器（`D10`），以及规模适中、足以兼顾统计检验力与人工品控的任务集（`D11`）。

在衡量 Agent 基准严谨度的 **ABC（Agentic Benchmark Checklist）** 清单上，MultiVerse 满足 **33 项适用指标中的 28 项（0.85）**，为论文所评估六个基准中最高。

## 2. 环境规模：35 个模拟服务、809 个工具与深层嵌套 Schema

MultiVerse 依据公开 API 文档重新实现了 35 个日常工作与个人服务，底层采用确定性本地数据库，并使用**化名服务标识符**避免品牌先验干扰（例如 `gmail` → `gridwell_mail`、`jira` → `zira`、`slack` → `slick`、`stripe` → `strope`、`github` → `githut`、`salesforce` → `salespower`、`spotify` → `streamify`、`whatsapp` → `whatsup`、`confluence` → `docfluence`、`hubspot` → `hubscape`）。通用设备工具（`clock`、`contacts`、`messages`、`notes_and_lists`、`reminders`）则保留原本的描述性名称。

环境规模与参数复杂度远超既有模拟基准：

- **工程质量：** 33K 个单元测试全数通过，**语句覆盖率达 88%**（单一服务介于 79%–98%）。
- **Schema 深度：** 809 个工具平均拥有 **3.2 个顶层参数**与 **5.9 个叶节点参数**（Leaf Parameters，即递归展开嵌套 JSON 对象后的总字段数）。最极端的 `salesforce.update_event` 有 30 个顶层参数，而 `google_slides.batch_update_presentation` 更包含 **84 个叶节点字段、嵌套深度达 7 层**（对比之下，AppWorld 的 457 个工具平均只有 3.2 个扁平参数，完全没有嵌套）。
- **不给线索的搜索难度：** 每个验证任务平均暴露中位数 **148.5 个候选工具**（最高 324 个），横跨中位数 **6 个服务**（最高 9 个），且提问通常不会点名数据藏在哪个服务。黄金解答中位数需要 **17 次工具调用**，涵盖至少 3 个不同工具与 2 个以上服务。

此外，MultiVerse 还附带一套涵盖全部 35 个服务的模拟桌面图形界面（GUI），方便可视化检视任务前后的状态变化（正式工具调用评测并不使用 GUI）。

<figure class="mfig"><img src="/images/multiverse-tool-use-benchmark/official-gui-desktop.avif" alt="MultiVerse 深色模式桌面 GUI，显示 GridwellMail、Reminders、Calendar 与 Messages 等模拟服务窗口" width="1400" height="933" loading="lazy" /><figcaption>图 1：MultiVerse 附带的模拟桌面 GUI，呈现家庭聚餐协调任务开始前的服务状态（GridwellMail、Reminders、Calendar 与 Messages）。来源：<a href="https://arxiv.org/html/2611.37957" target="_blank" rel="noopener noreferrer">arXiv:2611.37957</a>。</figcaption></figure>

## 3. 任务设计、寡言用户模拟器与四重验证管线

MultiVerse 共收录 **796 个任务**，划分为四种设定，分别隔离单轮执行、指令遵循与多轮澄清能力：

| 设定代码 | 英文全称 | 测试核心能力 | 已释放验证集 | 隐藏测试集 |
| :--- | :--- | :--- | :---: | :---: |
| **`ST`** | Single-Turn（单轮） | 信息齐全下的跨服务工具选择与状态执行 | 100 题 | 100 题 |
| **`IF`** | Instruction Following（指令遵循） | 单轮执行 **加上** 持续性的行为引导规则 | 97 题 | 100 题 |
| **`MT`** | Multi-Turn（多轮澄清） | 动手前主动向用户追问遗漏的关键信息 | 100 题 | 100 题 |
| **`MTIF`** | Multi-Turn + IF（多轮＋指令遵循） | 多轮澄清 **同时叠加** 行为引导规则 | 99 题 | 100 题 |
| **总计** | — | — | **396 题** | **400 题** |

题目采用**对抗式构建**：约 300 名受训标注员与 60 名独立品控审查员反复迭代了 1,000 道候选题。每道题唯有在随机指派的参考模型（`GPT 5.4`、`Claude Opus 4.6` 或 `Gemini 3.1 Pro`）于极简基线 `Bare` 模式下**无提示失败**、且经引导的黄金轨迹通过所有验证器时，才会被纳入。最终有 **394 / 396（99.5%）** 道验证题在实验中至少被解出一次。

### 五种同场对决的 Harness

所有模型在支持的情况下皆启用高推理强度，单次尝试上限为 **320 次模型调用**，并横跨五种 Harness 运行：

- **`Bare`（`B`）：** 极简基线循环，通过 **MCP**（Model Context Protocol，模型上下文协议）只提供 MultiVerse 一般说明与任务提示。
- **`Hermes`（`H`）：** [`NousResearch/hermes-agent`](https://github.com/NousResearch/hermes-agent)（固定 commit `023149f6`，MCP）。
- **`OpenCode`（`OC`）：** [`anomalyco/opencode`](https://github.com/anomalyco/opencode)（固定版本 `1.14.48`，MCP）。
- **`OpenHands`（`OH`）：** OpenHands SDK `1.40.1`（LiteLLM `1.94.0`，MCP）。
- **`OpenClaw`（`OCl`）：** [`openclaw/openclaw`](https://github.com/openclaw/openclaw)（`v2026.4.20` 分支，commit `115f05d5`）。不同于前四者，OpenClaw 没有原生 MCP，改采 **Skills + 沙盒 Shell**，通过 `/discover` 与 `/discover/[service]` 按需加载工具 Schema。

为防止 Agent 走捷径，所有原生终端、Python 执行、文件系统与联网工具皆被移除或沙盒化（强化前甚至发生过 Hermes Agent 把图片上传到临时图床网站而通关的案例）。研究团队也在评测前修复了多个真实的 Harness 集成 Bug，包括 Hermes 丢失 Gemini 3 function-response ID、OpenCode 对流式错误无限重试、OpenHands `1.40.1` 并行工具调用批次错乱，以及 OpenClaw 的 tool-call ID 冲突与压缩时丢失推理内容等问题。

<figure class="mfig"><picture><source media="(max-width: 720px)" srcset="/images/multiverse-tool-use-benchmark/fig01-architecture-mobile.zh-hans.svg" width="600" height="792" /><img src="/images/multiverse-tool-use-benchmark/fig01-architecture-desktop.zh-hans.svg" alt="MultiVerse 跨 Harness 评测架构图：任务输入经由 Bare、Hermes、OpenCode、OpenHands（MCP）或 OpenClaw（Skills 与 /discover）进入 35 服务沙盒数据库，搭配基础设施错误隔离与四重验证器闸门" width="960" height="448" loading="lazy" /></picture><figcaption>图 2：MultiVerse 评测管线。完全相同的任务经过五种受限 Harness（4 种通过 MCP，OpenClaw 通过 Skills 与 <code>/discover</code>）操作确定性模拟数据库；暂时性基础设施错误会被隔离重试，唯有全部适用验证器皆通过才算成功。</figcaption></figure>

### 寡言用户模拟器与四重互补验证器

在 `MT` 与 `MTIF` 任务中，由 `Gemini 3.5 Flash` 扮演的**寡言用户模拟器（Reticent User Simulator）**持有 199 道多轮验证题中的 **268 项隐藏信息**（每题中位数 1 项）。它*只*依据隐藏信息回答直接提问，拒绝无关问题，并仅在不可逆操作完成前纠正被明确说错的数值。在横跨 10 个模型、5 个 Harness 的 100 段人工审计对话中，**97 / 100** 完全没有违规（对比 `τ²-bench` 承袭自 `τ-bench` 的 40–47% 模拟器错误率，即使在其受限电信领域仍有 16%）。

每次尝试必须**同时通过所有适用验证器**才算成功：

1. **Assertion Code（确定性代码断言）：** 检查不可妥协的最终数据库状态条件。
2. **DB-Diff Verifier（数据库差异验证器，`Gemini 3.1 Pro`，3 票多数决）：** 比对数据库变更与黄金解答及评分标准，允许等价的合法路径（人工审计一致率 **97.5%**：Gemini 39/40 vs. 其他模型 156/160）。
3. **Final-Response Verifier（最终回复验证器，`Gemini 3.1 Pro`，3 票多数决）：** 审查回复给用户的最终消息（人工审计一致率 **92%**：19/20 vs. 73/80）。
4. **Instruction Verifier（指令验证器，`Gemini 3.1 Pro`，3 票多数决）：** **唯一**会读取完整**工具调用轨迹（Trajectory）**的验证器，负责审计 9 大类别、731 条指令衍生的 **1,046 项评分标准**（人工审计一致率 **100%**：20/20 vs. 80/80）。

## 4. 主要结果：12 模型 × 5 Harness × 3 次执行（71,280 次评测）

在 2026 年 8 月 25 日至 9 月 25 日期间，团队评测了 **9 个闭源模型**与 **3 个开源权重模型**（通过 OpenRouter 固定 `mxfp4` / `fp8` 量化格式——低精度 4 位微缩放与 8 位浮点数执行），完成 **71,280 次评分尝试**。

<figure class="mfig"><img src="/images/multiverse-tool-use-benchmark/official-main-results.avif" alt="MultiVerse 主要结果热力图，显示 12 个模型在 5 种 Harness 与 4 种任务设定下的排名、平均值与标准差" width="996" height="462" loading="lazy" /><figcaption>图 3：MultiVerse 验证集官方成功率（3 次运行平均 ± 标准差），总平均对 <code>ST</code>、<code>IF</code>、<code>MT</code>、<code>MTIF</code> 等权加总。来源：<a href="https://arxiv.org/html/2611.37957" target="_blank" rel="noopener noreferrer">arXiv:2611.37957</a>。</figcaption></figure>

<div class="mv-fig3-legend">
<p class="mv-fig3-section-label">图 3 速查（一）：四种任务设定（白话说明）</p>
<div class="mv-fig3-tasks">
<div class="mv-fig3-task"><div class="mv-fig3-task-head"><span class="mv-fig3-code">ST</span><span class="mv-fig3-task-title">单轮一次做完</span></div><p class="mv-fig3-task-desc">信息一次给齐、没有额外规矩，直接把事办好。</p></div>
<div class="mv-fig3-task"><div class="mv-fig3-task-head"><span class="mv-fig3-code">IF</span><span class="mv-fig3-task-title">单轮＋守规矩</span></div><p class="mv-fig3-task-desc">信息齐全但附带流程／格式限制，踩红线一样算错。</p></div>
<div class="mv-fig3-task"><div class="mv-fig3-task-head"><span class="mv-fig3-code">MT</span><span class="mv-fig3-task-title">多轮先问再做</span></div><p class="mv-fig3-task-desc">故意漏掉关键细节，不能硬猜，要先追问再动手。</p></div>
<div class="mv-fig3-task"><div class="mv-fig3-task-head"><span class="mv-fig3-code">MTIF</span><span class="mv-fig3-task-title">多轮＋守规矩</span></div><p class="mv-fig3-task-desc">信息不全又要守规矩，两边都做到才算过关。</p></div>
</div>
<p class="mv-fig3-section-label">图 3 速查（二）：五种 Harness 代号对标与官方图示</p>
<div class="mv-fig3-harnesses">
<div class="mv-fig3-harness"><img class="mv-fig3-logo" src="/images/multiverse-tool-use-benchmark/harnesses/bare-logo.svg" alt="Bare baseline harness emblem" width="36" height="36" loading="lazy" /><span class="mv-fig3-harness-code">B</span><span class="mv-fig3-harness-name">Bare</span><span class="mv-fig3-harness-meta">极简基线 · MCP</span><span class="mv-fig3-harness-desc">最纯净对照组，只给基本说明与题目，几乎不加额外提示。</span></div>
<a class="mv-fig3-harness" href="https://github.com/NousResearch/hermes-agent" target="_blank" rel="noopener noreferrer"><img class="mv-fig3-logo" src="/images/multiverse-tool-use-benchmark/harnesses/hermes-logo.avif" alt="Hermes official logo" width="36" height="36" loading="lazy" /><span class="mv-fig3-harness-code">H</span><span class="mv-fig3-harness-name">Hermes</span><span class="mv-fig3-harness-meta">023149f6 · MCP</span><span class="mv-fig3-harness-desc">NousResearch 开源 Agent 壳层，主打工具调用与长程工作流。</span></a>
<a class="mv-fig3-harness" href="https://github.com/anomalyco/opencode" target="_blank" rel="noopener noreferrer"><img class="mv-fig3-logo" src="/images/multiverse-tool-use-benchmark/harnesses/opencode-logo.svg" alt="OpenCode official logo" width="36" height="36" loading="lazy" /><span class="mv-fig3-harness-code">OC</span><span class="mv-fig3-harness-name">OpenCode</span><span class="mv-fig3-harness-meta">v1.14.48 · MCP</span><span class="mv-fig3-harness-desc">开源终端编码 Agent，擅长结构化指令与 MCP 工具协作。</span></a>
<a class="mv-fig3-harness" href="https://github.com/OpenHands/OpenHands" target="_blank" rel="noopener noreferrer"><img class="mv-fig3-logo" src="/images/multiverse-tool-use-benchmark/harnesses/openhands-logo.svg" alt="OpenHands official logo" width="36" height="36" loading="lazy" /><span class="mv-fig3-harness-code">OH</span><span class="mv-fig3-harness-name">OpenHands</span><span class="mv-fig3-harness-meta">SDK 1.40.1 · MCP</span><span class="mv-fig3-harness-desc">知名开源工程 Agent SDK，支持沙盒与多步骤自动执行。</span></a>
<a class="mv-fig3-harness" href="https://github.com/openclaw/openclaw" target="_blank" rel="noopener noreferrer"><img class="mv-fig3-logo" src="/images/multiverse-tool-use-benchmark/harnesses/openclaw-logo.svg" alt="OpenClaw official logo" width="36" height="36" loading="lazy" /><span class="mv-fig3-harness-code">OCl</span><span class="mv-fig3-harness-name">OpenClaw</span><span class="mv-fig3-harness-meta">Skills + /discover</span><span class="mv-fig3-harness-desc">个人助理型开源 Agent，改用 Skills 按需搜索并加载工具。</span></a>
</div>
</div>

### 总排行榜与三次执行一致性（`pass^3`）

即便是当前最强的前沿模型仍有庞大进步空间，且一旦要求 **`pass^3`**（同一个任务连续 3 次独立运行全数成功），成功率会大幅滑落：

| 模型 | 路线／量化 | Bare (%) | Hermes (%) | OpenCode (%) | OpenHands (%) | OpenClaw (%) | 平均 (%) | 三次全过 `pass^3` (%) | 至少一次 (%) |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **GPT 6 Astra** | OpenAI API | **70.0** ±2.3 | **68.6** ±0.6 | **68.1** ±0.8 | **70.0** ±0.3 | **66.2** ±0.9 | **68.6** | **59.8** | 76.8 |
| **Gemini 3.8 Flash** | Gemini API | 67.3 ±1.7 | 65.0 ±1.1 | 65.9 ±0.7 | 66.6 ±2.1 | 61.9 ±2.0 | 65.3 | 52.4 | 76.4 |
| **Claude Fable 5** | Anthropic API | 67.1 ±2.9 | 62.3 ±0.6 | 66.0 ±1.5 | 67.4 ±1.3 | 61.9 ±0.6 | 65.0 | 51.0 | **77.6** |
| **GPT 5.6 Sol** | OpenAI API | 57.8 ±1.9 | 59.6 ±0.6 | 57.3 ±1.0 | 62.1 ±0.6 | 57.3 ±1.4 | 58.8 | 44.4 | 72.3 |
| **GPT 5.4** | OpenAI API | 55.7 ±1.0 | 55.9 ±1.2 | 53.1 ±2.6 | 55.1 ±1.0 | 49.7 ±2.3 | 53.9 | 33.9 | 72.9 |
| **Gemini 3.5 Flash** | Gemini API | 53.4 ±1.5 | 51.2 ±1.4 | 50.3 ±1.3 | 51.0 ±0.9 | 51.0 ±1.4 | 51.4 | 34.8 | 67.3 |
| **Kimi K3** *(开源)* | OpenRouter (`mxfp4`) | 50.1 ±0.9 | 45.5 ±1.6 | 47.7 ±3.9 | 50.5 ±1.6 | 52.4 ±2.3 | 49.2 | 26.5 | 71.2 |
| **Claude Sonnet 5** | Anthropic API | 43.9 ±1.9 | 47.1 ±1.9 | 51.6 ±2.5 | 48.6 ±1.0 | 46.8 ±0.6 | 47.6 | 28.0 | 67.7 |
| **Gemini 3.1 Pro** | Gemini API | 37.7 ±0.9 | 38.3 ±0.9 | 39.9 ±0.4 | 40.3 ±1.9 | 41.6 ±0.5 | 39.6 | 19.7 | 60.2 |
| **Claude Opus 4.6** | Anthropic API | 38.3 ±1.9 | 37.9 ±2.6 | 38.7 ±2.1 | 38.0 ±0.4 | 39.4 ±0.4 | 38.5 | 24.1 | 53.2 |
| **GLM 5.2** *(开源)* | OpenRouter (`fp8`) | 31.8 ±3.5 | 33.4 ±1.0 | 36.2 ±1.5 | 35.5 ±2.1 | 34.5 ±0.3 | 34.3 | 15.0 | 55.9 |
| **DeepSeek V4 Flash** *(开源)* | OpenRouter (`fp8`) | 18.2 ±1.1 | 21.4 ±3.2 | 17.7 ±1.5 | 20.1 ±1.9 | 16.1 ±1.9 | 18.7 | 5.6 | 35.1 |
| **全部模型平均** | — | 49.3 | 48.9 | 49.4 | 50.4 | 48.2 | **49.2** | **32.9** | **65.6** |

三个关键观察：

- **最强闭源 vs. 最强开源：** `GPT 6 Astra + OpenHands` 与 `GPT 6 Astra + Bare` 并列最高组合（**70.0%**）；最强开源组合 `Kimi K3 + OpenClaw` 为 **52.4%**，差距达 **17.6 个百分点（pp）**。
- **一致性落差惊人：** 全部 12 个模型的“至少一次成功”平均为 **65.6%**、单次平均为 **49.2%**，但严格的 **`pass^3` 仅剩 32.9%**。`Kimi K3` 的 `At Least Once`（71.2%）与 `pass^3`（26.5%）更是相差超过 **44 pp**——对追求可重复自动化的工程团队极具警示意义。
- **整体排序相对稳定：** `Bare` 的模型配对顺序在 **251 / 264** 组比较中获得保留（66 对模型 × 4 种 Harness），整体排名变动皆不超过 2 名（但在单一设定内最多可差到 4 名）。

## 5. Agent 为何失败：行为引导违规与澄清悬崖

在全部 36,223 次失败中，**最终服务状态错误**占了 `ST` 失败的 **95.0%** 与 `MT` 失败的 **92.9%**；相较之下，**执行完成失败**（Execution-Completion Failures，如超过调用／Token 上限、拒绝响应或工具调用格式错误）只占 **2.3%**。Agent 很少真的崩溃，它们通常是**自信满满地做错事，或在途中踩到规则红线**。

### 行为引导违规：30.6% 任务做对了却违反规则

在 `IF` 与 `MTIF` 设定中，有 **30.6% 的失败尝试通过了所有最终数据库状态与最终回复检查**，仅因执行轨迹违反行为引导规则而判败。如果评测只看终点状态，将有将近三分之一的违规被误判为成功。

<figure class="mfig"><img src="/images/multiverse-tool-use-benchmark/official-instruction-types.avif" alt="12 个模型在 9 大类行为指令（共 1,046 项评分标准）上的违规率热力图" width="1080" height="283" loading="lazy" /><figcaption>图 4：横跨 5 种 Harness 平均后的 9 大类行为指令违规率（共 1,046 项评分标准）。以<em>流程约束</em>（16%）、<em>回复内容与呈现</em>（15%）与<em>澄清与假设</em>（13%）最高。来源：<a href="https://arxiv.org/html/2611.37957" target="_blank" rel="noopener noreferrer">arXiv:2611.37957</a>。</figcaption></figure>

全体模型在 1,046 项评分标准上的平均违规率为 **11%**，前三高分别为**流程约束（16%）**、**回复内容与呈现（15%）**与**澄清与假设（13%）**。`Gemini 3.8 Flash`（整体 3%）、`GPT 6 Astra`（4%）与 `GPT 5.6 Sol`（4%）遵守度最佳；`DeepSeek V4 Flash`（28%）与 `GLM 5.2`（17%）则在呈现与格式规则上违规最严重（分别为 35% 与 30%）。

### 澄清悬崖：不发问让成功率从 50.5% 暴跌至 4.7%

在刻意隐匿关键信息的 `MT` 任务中，有 **29.5% 的尝试（5,311 / 18,000）在第一轮就直接收尾，从未向用户提问**：

- **未向用户确认：** 成功率仅 **4.7%**（248 / 5,311）。
- **获得用户回复后：** 成功率达 **50.5%**。

甚至那 248 次“幸运单轮通关”也多半只是蒙对：**68%**（169 次）挑到了模型默认常选的候选值、**26%**（64 次）从工作区线索推论、**4%**（10 次）靠先验猜中，**1.2%**（3 次）是验证器误判。各模型主动提问的比例差异悬殊——从 `Gemini 3.5 Flash` 的 **47.7%** 到 `GPT 6 Astra` 的 **96.2%**。值得玩味的是，`Gemini 3.8 Flash` 虽然拿下全场最高的 `ST`（OpenHands 81.0%）与 `IF`（Bare 83.2%）成绩，在 `MT` 却跌到 **37.0%**，远落后 `GPT 6 Astra`（63.3%）与 `Claude Fable 5`（59.0%）。

<figure class="mfig"><picture><source media="(max-width: 720px)" srcset="/images/multiverse-tool-use-benchmark/fig02-failure-breakdown-mobile.zh-hans.svg" width="600" height="726" /><img src="/images/multiverse-tool-use-benchmark/fig02-failure-breakdown-desktop.zh-hans.svg" alt="双面板单色数据图：左图对比多轮澄清悬崖（未发问 4.7% vs 回复后 50.5%），右图展示相较 Bare 的 Harness 涨跌幅度从 −15.2 pp 到 +13.7 pp，而整体平均仅 −0.05 pp" width="960" height="444" loading="lazy" /></picture><figcaption>图 5：MultiVerse 的两大核心发现。左：在 <code>MT</code> 任务中不向用户确认，成功率从 50.5% 崩跌至 4.7%（占总尝试 29.5%）。右：虽然 Harness 相较 Bare 的整体平均差值趋近于零（−0.05 pp），但单一模型 × Harness × 设定组合却在 −15.2 pp 到 +13.7 pp 之间剧烈摆荡。</figcaption></figure>

在 `Bare` 模式的 200 条分层人工／LLM 错误分类中，四种设定各自呈现明确主因：

- **`ST`：** **48%** 漏查／检索失误、**24%** 目标或数值错误、**14%** 做了未要求的修改。
- **`IF`：** **36%** 仅违反指令规则、**22%** 目标或数值错误、**12%** 最终回复瑕疵。
- **`MT`：** **56%** 澄清失败（没问、用猜的或无视回复）、**18%** 检索失误。
- **`MTIF`：** **34%** 仅违反指令规则、**14%** 最终回复瑕疵、**12%** 澄清失败、**12%** 预算／拒绝／格式错误。

## 6. Harness 悖论：平均 −0.05 pp，单一组合却剧烈震荡

MultiVerse 最发人深省的发现之一是 **Agent Harness 的影响**。横跨 12 个模型与 4 种设定的平均结果显示，终端用户 Harness 与极简 `Bare` 基线的差距仅有 **−0.05 个百分点**（排除 3 个对抗选题参考模型后为 **−0.10 pp**，95% 置信区间（CI）：`−0.98` 至 `+0.82`）。个别 Harness 整体平均皆落在 `Bare`（49.3%）正负约 1 pp 内：`Hermes 48.9% (−0.4 pp)`、`OpenCode 49.4% (+0.1 pp)`、`OpenHands 50.4% (+1.2 pp)`、`OpenClaw 48.2% (−1.0 pp)`。

然而，**平淡的平均值背后，藏着极为剧烈且三次执行方向完全一致的模型专属波动**：

<figure class="mfig"><img src="/images/multiverse-tool-use-benchmark/official-harness-delta.avif" alt="6 个代表性模型与全部模型平均在 Hermes、OpenCode、OpenHands 与 OpenClaw 相较 Bare 的成功率差值热力图" width="733" height="253" loading="lazy" /><figcaption>图 6：6 个代表性模型与全部模型平均相较于 <code>Bare</code> 的 Harness 表现差值（百分点），蓝色为提升、红色为下滑。来源：<a href="https://arxiv.org/html/2611.37957" target="_blank" rel="noopener noreferrer">arXiv:2611.37957</a>。</figcaption></figure>

- **最大稳定涨幅：** 在 `OpenClaw` 的 `ST` 上，`Claude Sonnet 5` 大涨 **+13.7 pp**、`Claude Opus 4.6` 大涨 **+13.3 pp**、`Kimi K3` 上涨 **+7.7 pp**；在 `OpenHands` 的 `MT` 上，`Claude Sonnet 5` 上涨 **+10.3 pp**。
- **最大稳定跌幅：** 在 `OpenClaw` 的 `MTIF` 上，`GPT 5.4` 暴跌 **−15.2 pp**、`Gemini 3.8 Flash` 下跌 **−9.4 pp**；在 `OpenClaw` 的 `IF` 上，`GPT 6 Astra` 下跌 **−11.3 pp**、`Gemini 3.8 Flash` 下跌 **−10.7 pp**；在 `OpenHands` 的 `MT` 上，`Claude Opus 4.6` 下跌 **−10.7 pp**（其未询问比率从 30.3% 升至 42.7%）。
- **更高的结果分歧与调用开销：** 同一组模型与 Harness 重跑一次，题目对错不一致的比例高达 **21.7%**（`Bare` 21.4%、终端用户 Harness 21.8%）。同一轮切换 Harness 会将不一致率推高至 **24.7%**（额外增加 +3.11 pp），而 `Bare` vs. `OpenClaw` 更达 **26.5%**。在 `MT` 设定中，OpenClaw 的工具调用上四分位数达 **58 次**（MCP Harness 仅 37–43 次）——极端案例中，`GPT 5.6 Sol + OpenClaw` 甚至调用了 **151–159 次工具**，只为在各服务间翻找只有用户才知道的信息。
- **微弱的反向相关：** Harness 对较弱模型的助益略高于强模型（调整后斜率 **−0.065 pp / pp**，95% CI `−0.108` 至 `−0.022`；对半切分 `r = −0.19`）。

**工程启示：** Harness 并不是通用的准确率放大器。更换 Harness 会改变模型在哪些任务过关、是否愿意主动澄清，以及会烧掉多少工具调用次数。团队必须把 **`(model, harness)` 配对**当作单一耦合系统来实测，而不是盲信跨模型平均值。

## 7. 论文披露的限制与保留

作者也坦诚列出了六项解读 MultiVerse 分数时的边界条件：

1. **模拟 API 省略了真实环境摩擦：** 鉴权机制、Webhook、真实配额与部分复杂请求格式未完整模拟（例如模拟的 Google Docs 支持 40 种 `batchUpdate` 请求中的 5 种）。
2. **寡言模拟器限缩了互动弹性：** 真实用户会跑题、反悔或主动补充线索；MultiVerse 刻意收敛互动范围以换取极低幻觉率。
3. **验证器审计采“带结论审阅”：** 审查员在抽查 400 个样本时能看到原始判定与理由（推翻 12/400 个），且论文未回报审阅者间一致度（inter-annotator agreement）。
4. **模拟器与裁判同属 Gemini 家族：** `Gemini 3.5 Flash` 与 `Gemini 3.1 Pro` 皆为 Gemini 系列。虽然人工抽样未见自我偏好迹象（DB-diff `39/40` vs. `156/160`、回复 `19/20` vs. `73/80`、指令 `20/20` vs. `80/80`），但样本数仅足以排除大幅偏差。
5. **原生工具受限：** Shell、Python、文件系统与联网功能皆被限制或沙盒化，结果衡量的是纯模拟工具编排，不等于完全开放的编码 Agent 表现。
6. **对抗式参考模型筛题：** 筛题依据 `GPT 5.4`、`Claude Opus 4.6` 与 `Gemini 3.1 Pro` 是否失败；排除这三者后主要 Harness 结论仍不变（`−0.10 pp`），但绝对名次仍可能带有细微选题效应。

## 8. 给 AI 工程团队的四个实践建议

1. **把 `pass^3` 纳入必测指标，别只看单次成功率：** “至少一次”与“三次全过”之间动辄 15–45 pp 的落差，提醒我们单次 Demo 严重高估了生产环境的可靠性。
2. **验证器必须读完整执行轨迹：** 只检查最终数据库状态会漏掉 **30.6%** 的 `IF`/`MTIF` 违规。若产品要求确认流程、操作顺序或工具输出依据，就必须把轨迹审查纳入持续集成（CI）评测。
3. **独立测试“主动澄清”能力：** 即使在完整单轮任务拿下 80%+ 的强模型，一旦缺少信息仍可能跌破 40%。
4. **锁定并实测 `(model, harness)` 组合：** 固定 Harness 版本、先修掉协议集成 Bug，并永远以你的目标模型与 Harness 配对进行基准测试。

<p class="mfig-source-note"><strong>已验证原始链接汇总：</strong> <a href="https://arxiv.org/abs/2611.37957" target="_blank" rel="noopener noreferrer">MultiVerse: A Trustworthy Tool-Use Benchmark for Real-World Task Delegation under Harnesses (arXiv Abstract)</a> · <a href="https://arxiv.org/html/2611.37957" target="_blank" rel="noopener noreferrer">arXiv HTML</a> · <a href="https://arxiv.org/pdf/2611.37957" target="_blank" rel="noopener noreferrer">arXiv PDF</a> · <a href="https://multiverse-benchmark.com/" target="_blank" rel="noopener noreferrer">官方网站与排行榜</a> · <a href="https://multiverse-benchmark.com/deep-dive.html" target="_blank" rel="noopener noreferrer">Deep-Dive Explorer</a> · <a href="https://github.com/google-deepmind/MultiVerse" target="_blank" rel="noopener noreferrer">GitHub 仓库</a> · <a href="https://huggingface.co/datasets/google/MultiVerse" target="_blank" rel="noopener noreferrer">Hugging Face 数据集</a> · 评测 Harness：<a href="https://github.com/NousResearch/hermes-agent" target="_blank" rel="noopener noreferrer">Hermes</a>、<a href="https://github.com/anomalyco/opencode" target="_blank" rel="noopener noreferrer">OpenCode</a>、<a href="https://github.com/openclaw/openclaw" target="_blank" rel="noopener noreferrer">OpenClaw</a>。</p>
