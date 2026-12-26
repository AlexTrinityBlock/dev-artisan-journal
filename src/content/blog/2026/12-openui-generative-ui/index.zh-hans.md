---
title: "OpenUI（Thesys）深度解析：专为生成式 UI 打造的轻量流式 DSL、双阶段架构与官方基准审计"
description: "深入剖析 thesysdev/openui（MIT）：OpenUI Lang 如何以行导向流式 DSL 取代冗长的 JSON Patch 树状结构、实现前端免 LLM 的响应式执行、跨平台渲染器与厂商公布的 Token 及稳定性基准数据。"
pubDate: 2026-12-26T14:10:00+01:00
category: "Frontend"
cardImage: "./cover.webp"
cardImageAlt: "OpenUI（Thesys）文章封面图：展示纯文本 LLM 输出转换为结构化交互式生成式 UI 组件的对比"
tags: ["Generative UI", "OpenUI", "LLM", "DSL", "Streaming", "React", "Benchmarks"]
author: "Alex.Hsiao"
featured: false
readTime: "10 分钟阅读"
---

# OpenUI（Thesys）深度解析：专为生成式 UI 打造的轻量流式 DSL、双阶段架构与官方基准审计

当**大语言模型（`LLM`，Large Language Model）**以一整段纯文本 Markdown 回复用户查询时，用户仍需自行阅读、解析并脑补对比表、图表或表单。**生成式用户界面（`GenUI`，Generative UI）**改变了这一边界，让模型能够直接输出表格、图表、表单与交互卡片到宿主应用的设计系统中。由 Thesys 推出的 **OpenUI**（`thesysdev/openui`，**MIT** 许可，约 26.4K GitHub Stars）并没有再发明一套冗长的 **JSON**（JavaScript Object Notation）Schema，而是定义了 **OpenUI Lang**——一种专为流式 **LLM** 输出、渐进式解析与免往返本地交互设计的轻量行导向**领域特定语言（`DSL`，Domain-Specific Language）**。

<p class="mfig-source-note"><strong>原文与一手来源：</strong> <a href="https://github.com/thesysdev/openui" target="_blank" rel="noopener noreferrer">thesysdev/openui (GitHub Repository)</a> · <a href="https://www.openui.com" target="_blank" rel="noopener noreferrer">OpenUI 官方网站与文档</a> · <a href="https://www.openui.com/blog/generative-ui-benchmark" target="_blank" rel="noopener noreferrer">Generative UI Reliability benchmark</a>（Thesys 官方厂商基准） · 官方 Agent Skill：<a href="https://github.com/thesysdev/skills/tree/main/skills/openui" target="_blank" rel="noopener noreferrer">thesysdev/skills/skills/openui</a>（<a href="https://github.com/thesysdev/skills/blob/main/skills/openui/SKILL.md" target="_blank" rel="noopener noreferrer">SKILL.md</a>）</p>

<figure class="mfig-figure"><img src="/images/openui/official-openui-banner.avif" alt="OpenUI 官方品牌横幅，展示吉祥物标志与 The Open Standard for Generative UI 标语" width="1200" height="571" loading="lazy" /><figcaption class="mfig-caption">图 01 // 取自 <code>thesysdev/openui</code> 仓库的 OpenUI 官方横幅。来源：<a href="https://github.com/thesysdev/openui" target="_blank" rel="noopener noreferrer">github.com/thesysdev/openui</a>。</figcaption></figure>

> **同名项目辨析 — `thesysdev/openui` 与 `wandb/openui`：** 请勿将 **Thesys 的 OpenUI** 与较早期由 Weights &amp; Biases 开源的 **OpenUI**（[`wandb/openui`](https://github.com/wandb/openui)）混淆，两者是完全不同的项目：
> - **`thesysdev/openui`**（**MIT**，TypeScript／Kotlin／Swift／Python，最后推送 `2026-12-25`）是一套**生成式 UI 运行时与流式 DSL（OpenUI Lang）**，可在 Web、iOS、Android、Email 与即时通讯机器人上渲染强类型组件库。
> - **`wandb/openui`**（**Apache-2.0**，约 23.1K Stars）则是一款**文本转 HTML／Tailwind／React 原型工具**（*“describe UI using your imagination, then see it rendered live”*）。
> - 官方 README 亦明确声明：OpenUI 并**没有任何官方加密货币、代币（token）或币种**。

---

## 1. 为什么纯文本与冗长 JSON 难以胜任流式 UI

在构建 AI 助手的实际团队中，将模型输出转为界面时常见两种瓶颈：

1. **纯 Markdown 回复**会使用户面对密集的列表与文本表格，缺乏可直接筛选或操作的控件与**关键绩效指标（`KPI`，Key Performance Indicator）**图表。
2. **深层嵌套 JSON 或 RFC 6902 JSON Patch 流**虽然解决了结构化问题，却带来高昂的 Token 开销。**RFC 6902（JSON Patch）**以冗长的操作对象描述增改（例如 `{"op":"add","path":"/elements/...","value":{...}}`），通常搭配每行一个完整 JSON 对象的 **JSON Lines（`JSONL`）**流。每个重复出现的属性名、括号与转义字符都在消耗输出 Token、拖慢**首字延迟（`TTFT`，Time To First Token）**与整体解码时间，只要出现一个悬空 ID（dangling ID）就可能导致整页空白。

<figure class="mfig-figure"><img src="/images/openui/official-openui-compare.avif" alt="纯 Markdown 广告支出分析与具备 KPI 卡片及分组柱状图的 OpenUI 交互仪表板左右对比" width="1280" height="689" loading="lazy" /><figcaption class="mfig-caption">图 02 // 纯 Markdown 文本（“Ad Spend vs Sales”）与等价的 OpenUI 结构化仪表板（含 KPI 卡片与分组柱状图）对比。来源：<a href="https://www.openui.com" target="_blank" rel="noopener noreferrer">openui.com</a>。</figcaption></figure>

OpenUI Lang 通过**位置参数（positional arguments）**与**具名提升引用（hoisted references）**省去传输线路上的重复键名，让 UI 生成更接近一段简洁且具容错能力的声明式脚本：

```openui-lang
root = Card([header, chart])
header = Header("Monthly Revenue", "Last 6 months")
chart = BarChart(labels, [series])
labels = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"]
series = Series("Revenue", [12000, 15000, 14000, 18000, 21000, 25000])
```

每一行绑定一个标识符。由于组件库已经在 TypeScript 中通过 **Zod**（类型模式校验库）定义了参数顺序，模型完全不需要在每次回复中重复写出 `"title":`、`"subtitle":`、`"xAxis":` 或 `"data":`。

---

## 2. 双阶段架构：生成一次，本地持续执行

不同于每次拖动滑块、切换标签页或调整筛选条件都得再次调用 **LLM**，OpenUI 将生命周期拆分为两个明确阶段：

1. **GENERATE（一次性生成）：** 应用将由组件库生成的系统提示词与工具规格发送给任意 **LLM**，模型流式返回 `openui-lang` 程序，描述布局、数据绑定与交互动作。
2. **EXECUTE（持续执行，无需 LLM）：** 前端**流式解析器（Streaming Parser）**会在每个 chunk 到达时自动补全未闭合的括号与字符串、编译为**抽象语法树（`AST`，Abstract Syntax Tree）**，并在本地即时计算表达式与响应式状态，在用户交互时直接调用宿主工具。

<figure class="mfig-figure"><img src="/images/openui/official-openui-architecture.avif" alt="OpenUI 官方双阶段架构图，区分一次性 Generate 阶段与免 LLM 往返的本地 Execute 阶段" width="1280" height="527" loading="lazy" /><figcaption class="mfig-caption">图 03 // OpenUI 双阶段架构：LLM 仅在生成 OpenUI Lang 时运行一次，后续筛选、状态更新与查询均在客户端本地完成。来源：<a href="https://github.com/thesysdev/openui/blob/main/spec/overview.md" target="_blank" rel="noopener noreferrer">spec/overview.md</a>。</figcaption></figure>

### 规范核心机制（`v1.0` 总览／`v1.1` 语法）

[`spec/overview.md`](https://github.com/thesysdev/openui/blob/main/spec/overview.md) 与 [`spec/language.md`](https://github.com/thesysdev/openui/blob/main/spec/language.md) 定义了多项务实的工程设计：

| 机制 | 工作方式 | 生产环境价值 |
| :--- | :--- | :--- |
| **提升引用（Hoisted Reference）** | `root = Card([header, chart])` 可在 `header` 与 `chart` 实际定义前先引用其名称。 | 模型可先输出整体布局，再逐步输出数据数组；流式期间尚未定义的名称代表“尚未到达”，而非错误。 |
| **渐进式流式解析器** | 每个 chunk 到达时会隐式补全未闭合的括号、圆括号与字符串。 | 任何不完整的片段都能实时渲染，且最终流式结果与批处理解析逐字节（byte-for-byte）一致。 |
| **增量语句补丁（Patch）** | 更新既有画布时，模型只需输出有变更的语句，由 `mergeStatements` 按名称合并；赋值 `chart = null` 即可删除节点。 | 修改单个图表或副标题时，无需整页重新生成。 |
| **表达式与 `@` 内置函数** | 支持四则运算、比较、三元运算符、数组字段提取（`sales.rows.amount`），以及纯函数 `@Count`、`@Sum`、`@Avg`、`@Min`、`@Max`、`@First`、`@Last`、`@Filter`、`@Sort`、`@Round`、`@Abs`、`@Floor`、`@Ceil` 与 `@Each(list, name, template)`。 | 将轻量聚合与列表渲染留在客户端，免去要求 **LLM** 预先计算所有加总；并可用 `defineFunction(...)` 注册同步自定义函数。 |
| **响应式状态（`$` 前缀）** | 以 `$` 开头的变量（例如 `$query`、`$tab`、`$days`、`$title`）与输入组件双向绑定，并通过 `@Set`／`@Reset` 更新。 | 依赖语句会直接在浏览器端重新求值，实现零 **LLM** 延迟。 |
| **查询与变更（Query / Mutation）** | `Query("analytics", { days: $days }, { rows: [] })` 会在 `$days` 改变时自动向宿主工具重取数据（可选第 4 参数为自动刷新秒数）；`Mutation("create_ticket", { title: $title })` 仅在触发 `@Run` 时执行。 | 清晰区分安全的声明式读取与需要用户明确触发的写入操作。 |
| **内置动作（Actions）** | 支持 `@ToAssistant(msg, context?)`、`@OpenUrl(url)`、`@Set`、`@Reset`、`@Run`，并可用 `Action([...])` 串联多个动作。 | 只有在真正需要自然语言推理时，才将控制权交回助手。 |
| **容错错误恢复** | 由于每条语句独立一行，语法或未知组件错误只会移除最小出错片段，并输出结构化诊断（`source`、`code`、`statementId`、`message`、`hint`）。 | 以局部降级渲染取代整页白屏崩溃，保留可用区块。 |
| **位置参数向后兼容规则** | 因为传输上省略属性名称，组件库作者必须：（1）只在末尾新增属性；（2）不可重排或删除旧属性；（3）为新的必填属性提供默认值。 | 避免组件库升级后，聊天记录中存储的历史 OpenUI 消息静默损坏。 |
| **消息封装标记（`]]>openui:`）** | 以纯文本标记分隔 `]]>openui:content?library=support%401.2.0`、`]]>openui:context`（表单与点击状态 JSON）及 `]]>openui:end`；回传对话历史给 **LLM** 前会剥离这些标记。 | 让存储内容保持人类可读，同时将 UI 运行时数据隔离于模型上下文之外。 |

---

## 3. Monorepo 生态、跨平台渲染器与官方 Agent Skill

`thesysdev/openui` 采用多语言 Monorepo 结构，涵盖 **TypeScript**（8.41 MB）、**Kotlin**（2.10 MB）、**Swift**（2.09 MB）、**SCSS**（398 KB）、**Python**（311 KB）以及 **Svelte**、**Vue** 与 **Java** 绑定。2026 年 12 月的主要发布版本包括 `@openuidev/lang-core@1.4.2`、`@openuidev/react-lang@1.4.2`、`@openuidev/vue-lang@1.3.2`、`@openuidev/svelte-lang@1.3.2`、`@openuidev/angular-lang@1.3.2` 与 `@openuidev/react-ui@0.20.8`。

| 层级 | 包 | 用途 |
| :--- | :--- | :--- |
| **核心与 Web 运行时** | `@openuidev/lang-core`、`@openuidev/react-lang`、`@openuidev/vue-lang`、`@openuidev/svelte-lang`、`@openuidev/angular-lang`、`@openuidev/browser-bundle` | 与框架无关的解析器／求值器，以及 React、Vue 3、Svelte 5、Angular 与免构建 **CDN**（内容分发网络）／iframe 嵌入包。 |
| **现成 UI 与无头聊天** | `@openuidev/react-ui`、`@openuidev/react-headless`、`@openuidev/react-email` | 内置聊天布局、预设组件库、流式适配器，以及模型生成的 HTML 邮件组件。 |
| **原生移动端与通讯渠道** | `OpenUI`（iOS／macOS SwiftUI 宏）、`com.openui:openui-compose`（Android Jetpack Compose + **KSP**，Kotlin Symbol Processing）、`@openuidev/channels` | 将 OpenUI Lang 编译为原生移动界面，或 Slack Block Kit、Microsoft Teams Adaptive Cards、Discord Components V2、Telegram 与 WhatsApp 交互卡片。 |
| **Agent 协议与工具链** | `@openuidev/langchain`、`@openuidev/assistant-ui`、`@openuidev/a2ui`、`@openuidev/server`、`openui-server`（**PyPI**，Python 包索引）、`@openuidev/devtools`、`@openuidev/cli` | 集成 **AG-UI**（Agent-User Interaction 协议）后端（如 LangGraph）、**A2UI**（Agent-to-UI 声明式协议，`v1.0`）客户端、Python／TypeScript 服务端、开发检查工具与脚手架 **CLI**（命令行界面）。 |

### 快速安装与官方 Agent Skill

开发者可通过 `npm` 或 `pip`（或等价的 Bun／pnpm 命令）快速创建或接入项目：

```bash
# 创建全栈生成式 UI 聊天应用
npx @openuidev/cli@latest create --name genui-chat-app

# React 运行时与预设组件库
npm install @openuidev/react-lang @openuidev/react-ui

# 框架无关核心解析器与提示词生成器
npm install @openuidev/lang-core

# 通讯软件交互卡片与 Python 服务端工具
npm install @openuidev/channels
pip install openui-server

# 官方 OpenUI Agent Skill（适用于 Claude Code、Codex、Cursor 等）
npx skills add thesysdev/skills --skill openui
```

Thesys 亦官方维护了一套 **Agent Skill**，帮助编程代理准确集成 OpenUI 组件库、提示词与渲染器：

- **Skill 仓库：** [github.com/thesysdev/skills/tree/main/skills/openui](https://github.com/thesysdev/skills/tree/main/skills/openui)
- **原始 `SKILL.md`：** [github.com/thesysdev/skills/blob/main/skills/openui/SKILL.md](https://github.com/thesysdev/skills/blob/main/skills/openui/SKILL.md)

根据 [`ADOPTERS.md`](https://github.com/thesysdev/openui/blob/main/ADOPTERS.md)，目前有 13 家组织与项目列出采用记录，包括 **Standard Metrics**、**Entelligence.AI**、**GAIA**、**&facts**、**Oodle**、**prox**、**Productboard**、**Automatio AI**、**Learnify**、**Bub**、**Qredence**、**Commonly** 与 **Nuxt UI GenUI**。

---

## 4. 厂商公布基准测试：Token 效率与稳定性

> **来源标注与限制：** 以下所有基准数据均为 **Thesys（OpenUI 开发商）自行公布**，出自 [`benchmarks/README.md`](https://github.com/thesysdev/openui/blob/main/benchmarks/README.md) 与官方博客文章 [*Generative UI Reliability benchmark*](https://www.openui.com/blog/generative-ui-benchmark)（`2026-08-17`）。本次调研未发现独立第三方团队的完整复现结果。

### A. 七大场景 Token 效率基准（`benchmarks/README.md`）

该测试以 `gpt-5.2`（`temperature: 0`）针对 7 个真实 UI 场景各生成一次 OpenUI Lang，经 `createParser(schema)` 解析后，再从**同一棵 AST 机械转换**为 **YAML**（人类可读的数据序列化格式）、**Vercel JSON-Render**（**RFC 6902** **JSONL** patch）与 **Thesys C1 JSON**，并以 **`tiktoken`**（OpenAI 分词库，`gpt-5` 编码器）统计 Token 数。

*方法论提醒：* 由于只有 OpenUI Lang 是由 **LLM** 直接生成、其余三种格式由同一份 **AST** 转换而来，本基准衡量的是**等价 UI 语义下的传输格式密度**，而非各格式的独立生成稳定性（独立生成表现见下方基准 B）。

| 场景 | YAML | Vercel JSON-Render | Thesys C1 JSON | OpenUI Lang | 对比 YAML | 对比 Vercel | 对比 C1 |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `simple-table` | 316 | 340 | 357 | **148** | -53.2% | -56.5% | -58.5% |
| `chart-with-data` | 464 | 520 | 516 | **231** | -50.2% | -55.6% | -55.2% |
| `contact-form` | 762 | 893 | 849 | **294** | -61.4% | **-67.1%** | -65.4% |
| `dashboard` | 2,128 | 2,247 | 2,261 | **1,226** | -42.4% | -45.4% | -45.8% |
| `pricing-page` | 2,230 | 2,487 | 2,379 | **1,195** | -46.4% | -52.0% | -49.8% |
| `settings-panel` | 1,077 | 1,244 | 1,205 | **540** | -49.9% | -56.6% | -55.2% |
| `e-commerce-product` | 2,145 | 2,449 | 2,381 | **1,166** | -45.6% | -52.4% | -51.0% |
| **总计** | **9,122** | **10,180** | **9,948** | **4,800** | **-47.4%** | **-52.8%** | **-51.7%** |

宣传标题中“**最高减少 67% Token**”即来自 `contact-form` 场景对比 **Vercel JSON-Render**（`-67.1%`）；七项场景总计则为 **4,800** 对比 **10,180**（**-52.8%**），亦较 C1 JSON（9,948）少 **-51.7%**、较 YAML（9,122）少 **-47.4%**。若假设恒定 **60 Tokens Per Second（`TPS`）** 解码速率（不含 **TTFT** 与网络延迟），`contact-form` 在 OpenUI Lang 仅需 **4.90 秒**，相较 Vercel JSON-Render 的 **14.88 秒**快了 **3.04×**（C1 JSON 为 14.15 秒、YAML 为 12.70 秒）。

<figure class="mfig-figure"><img src="/images/openui/fig01-token-efficiency-benchmark.zh-hans.svg" alt="对比 OpenUI Lang、YAML、Thesys C1 JSON 与 Vercel JSON-Render 在 7 大 UI 场景下总 Token 消耗量的纵向单色图表" width="600" height="580" loading="lazy" /><figcaption class="mfig-caption">图 04 // 厂商公布的 7 场景 Token 对比（<code>tiktoken</code> <code>gpt-5</code> 编码器，由相同 AST 投影）。来源：<a href="https://github.com/thesysdev/openui/blob/main/benchmarks/README.md" target="_blank" rel="noopener noreferrer">benchmarks/README.md</a>。</figcaption></figure>

### B. 1,104 次运行稳定性基准（`generative-ui-benchmark.mdx`）

为了评估**独立 LLM 生成**表现，Thesys 使用相同的 70 组件目录与各框架官方 **SDK**（软件开发工具包）的提示词生成器与解析器，针对 **46 个真实提示 × 6 款前沿模型 × 4 次运行 = 每种格式 1,104 次运行**，对比 **OpenUI**、**Google A2UI** 与 **Vercel `json-render`**：

| 指标（厂商公布，每格式 1,104 次运行） | OpenUI Lang | Google A2UI | Vercel `json-render` |
| :--- | ---: | ---: | ---: |
| **结构有效率（Structural Validity）** | **96.5%** | 95.7% | 80.2% |
| **完全空白画面数（共 1,104 次）** | **1** | 35 | 4 |
| **系统提示词 Token** | **5,031** | 12,610 | 7,651 |
| **每画面平均输出 Token** | **1,362** | 2,823 | 3,258 |
| **每轮 46 画面成本（Claude Opus 4.8 官方定价）** | **\$2.27** | \$5.85 | — |

报告中两项关键细节值得留意：

- **引用图错误主导了 JSON Patch 失败率：** 在 `json-render` 的 959 次扣分错误中，有 **929 次**属于引用图失效（悬空或孤立 ID）。
- **官方文档内部数据差异：** 较详细的博客文章 [`generative-ui-benchmark`](https://www.openui.com/blog/generative-ui-benchmark)（`2026-08-17`）公布 **96.5% 结构有效率**与 **1 次空白画面**，而仓库内较精简的 `docs/content/docs/openui-lang/reliability.mdx` 页面则标示 **92.9%** 与 **2 次空白画面**（同为 1,104 次运行）。团队在进行技术选型时，建议以自身提示词与目标模型进行内部实测验证。

<figure class="mfig-figure"><img src="/images/openui/fig02-reliability-comparison.zh-hans.svg" alt="对比 OpenUI、Google A2UI 与 Vercel json-render 在结构有效率、空白画面数与平均输出 Token 的纵向单色图表" width="600" height="620" loading="lazy" /><figcaption class="mfig-caption">图 05 // 厂商公布的 1,104 次稳定性基准（横跨 6 款前沿模型）。注：<code>reliability.mdx</code> 另载 OpenUI 为 92.9% 与 2 次空白。来源：<a href="https://www.openui.com/blog/generative-ui-benchmark" target="_blank" rel="noopener noreferrer">Generative UI Reliability benchmark</a>。</figcaption></figure>

### C. 生产流量失败分布与可观测性

在同一篇基准文章中，Thesys 也披露了某周生产环境 OpenUI Lang 流式流量中，约 **7%** 在首次校验时触发错误的类别分布：

- **缺乏有效 `root` 节点（多与截断相关）：** `44%`
- **引用图错误（悬空或孤立 ID）：** `36%`
- **枚举值、类型与参数错误：** `16%`
- **直接截断（Truncation）：** `4%`

<figure class="mfig-figure"><img src="/images/openui/official-reliability-dashboard.avif" alt="OpenUI Cloud Reliability 监控仪表板截图，显示校验通过率与流式错误分类" width="1200" height="928" loading="lazy" /><figcaption class="mfig-caption">图 06 // OpenUI Cloud Reliability 可观测性仪表板，追踪流式校验状态与错误分类。来源：<a href="https://www.openui.com/blog/generative-ui-benchmark" target="_blank" rel="noopener noreferrer">Generative UI Reliability benchmark</a>。</figcaption></figure>

---

## 5. 框架功能对照表

整理自 [`openui.com/docs/openui-lang/comparison`](https://www.openui.com/docs/openui-lang/comparison)（官方厂商对比）：

| 特性 | OpenUI（`thesysdev/openui`） | Vercel `json-render` | Google `A2UI` | CopilotKit `OpenGenUI` |
| :--- | :--- | :--- | :--- | :--- |
| **流式支持** | 是 | 是 | 是 | 部分 |
| **输出一致性** | 是 | 是 | 是 | 否 |
| **设计系统** | 是 | 是 | 是 | 否 |
| **组件来源** | 内置库 + 自定义 | 内置库 + 自定义 | 仅自定义 | 无 |
| **内置数据获取** | 是（`Query` / `Mutation`） | 否 | 否 | 否 |
| **附带聊天界面** | 是 | 否 | 否 | 是 |
| **跨平台支持** | Web、iOS、Android、Email、通讯应用 | Web、Mobile、PDF、Email、Video | Web、iOS、Android | Web |
| **安全风险** | 极低 | 极低 | 极低 | 中 |
| **开源协议** | MIT | Apache-2.0 | Apache-2.0 | MIT |

---

## 6. 落地前的实务权衡

OpenUI Lang 的核心取舍非常清晰：**它以严格的位置参数契约与一套轻量自定义 DSL，换取传输线上更少的 Token 消耗与更高的流式韧性。**

- **最适合的场景：** 高频率对话式数据分析、内部运维仪表板、需要同时输出到 Web／Slack／Teams／移动端的跨渠道助手，以及对响应延迟敏感的交互界面。
- **落地时需注意：**
  - **模式演进纪律：** 位置参数意味着如果聊天记录中存有历史 UI，就不能随意重排或删除组件属性。
  - **自定义 DSL 提示词成本：** 虽然在 Thesys 的 70 组件测试中 OpenUI 系统提示词（`5,031` Token）明显短于 `json-render`（`7,651`）与 `A2UI`（`12,610`），但接入较小或微调过的本地模型时仍需配合清晰的示例与一致性测试（Conformance Fixtures）。
  - **独立实测验证：** 请将上述厂商基准视为有参考价值的方向性证据（尤其是在格式密度层面），在正式上线前仍建议用自身的 **LLM**、组件目录与截断率进行压测。

<p class="mfig-source-note"><strong>全部已验证一手来源：</strong> <a href="https://github.com/thesysdev/openui" target="_blank" rel="noopener noreferrer">thesysdev/openui</a> · <a href="https://www.openui.com" target="_blank" rel="noopener noreferrer">openui.com</a> · <a href="https://www.thesys.dev" target="_blank" rel="noopener noreferrer">thesys.dev</a> · <a href="https://github.com/thesysdev/openui/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">MIT LICENSE</a> · <a href="https://github.com/thesysdev/openui/blob/main/spec/overview.md" target="_blank" rel="noopener noreferrer">spec/overview.md</a> · <a href="https://github.com/thesysdev/openui/blob/main/spec/language.md" target="_blank" rel="noopener noreferrer">spec/language.md</a> · <a href="https://github.com/thesysdev/openui/blob/main/spec/prompt.md" target="_blank" rel="noopener noreferrer">spec/prompt.md</a> · <a href="https://github.com/thesysdev/openui/tree/main/benchmarks" target="_blank" rel="noopener noreferrer">benchmarks/</a> · <a href="https://github.com/thesysdev/openui/blob/main/benchmarks/README.md" target="_blank" rel="noopener noreferrer">benchmarks/README.md</a> · <a href="https://github.com/thesysdev/openui/blob/main/ADOPTERS.md" target="_blank" rel="noopener noreferrer">ADOPTERS.md</a> · <a href="https://www.openui.com/docs/openui-lang/comparison" target="_blank" rel="noopener noreferrer">Comparison Docs</a> · <a href="https://www.openui.com/docs/openui-lang/quickstart" target="_blank" rel="noopener noreferrer">OpenUI Lang Quickstart</a> · <a href="https://www.openui.com/docs/agent/getting-started/quickstart" target="_blank" rel="noopener noreferrer">Agent Quickstart</a> · <a href="https://www.openui.com/docs/surfaces" target="_blank" rel="noopener noreferrer">Multi-Surface Docs</a> · <a href="https://www.openui.com/docs/surfaces/channels" target="_blank" rel="noopener noreferrer">Channels Docs</a> · <a href="https://www.openui.com/cookbooks/conversational-analytics" target="_blank" rel="noopener noreferrer">Conversational Analytics Cookbook</a> · <a href="https://www.openui.com/blog/generative-ui-benchmark" target="_blank" rel="noopener noreferrer">Generative UI Reliability benchmark</a> · <a href="https://github.com/thesysdev/skills/tree/main/skills/openui" target="_blank" rel="noopener noreferrer">官方 Agent Skill 仓库</a> · <a href="https://github.com/thesysdev/skills/blob/main/skills/openui/SKILL.md" target="_blank" rel="noopener noreferrer">官方 Agent Skill SKILL.md</a> · <a href="https://discord.com/invite/Pbv5PsqUSv" target="_blank" rel="noopener noreferrer">OpenUI Discord</a> · 同名项目辨析：<a href="https://github.com/wandb/openui" target="_blank" rel="noopener noreferrer">wandb/openui</a></p>
