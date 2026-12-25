---
title: "我与你，一个模仿人类操作的Agent平台系统设计"
description: "“我与你”是一个模仿人类操作的 Agent 平台系统设计。结合双向透明、模仿原始操作历史、选择题优于申论题三大支柱，以及实时界面、极简 Agent Loop 与极简 Tool、透明工具反馈、Raw-RAG 渐进式披露与亚毫秒级 Code Mode 沙盒五大组件。"
pubDate: 2026-12-25T05:40:00+01:00
category: "AI Agents"
tags: ["ai-agents", "agent-workflow", "agent-harness", "rag", "human-in-the-loop", "monty", "system-design"]
keywords: ["我与你", "模仿人类操作", "Agent 平台系统设计", "可用性大于复杂性", "双向透明", "人机协作", "选择题工作流", "Agent Harness", "Freehand", "苦涩的教训", "极简 Tool", "极简 Agent Loop", "Raw-RAG", "渐进式披露", "Code Mode", "pydantic monty", "透明工具反馈", "模仿优先提示", "Agent 记忆", "LoCoMo", "LongMemEval"]
featured: false
author: "Alex.Hsiao"
readTime: "9 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "以低多边形几何切面描绘人与 AI Agent 对看协作的低调编辑风封面图"
---

**工程的本质在于可用性，而非复杂性。**

过去一年，Agent 系统设计越来越倾向繁复：多层编排图谱、数十个窄化工具 Schema、后台实体抽取管线，以及复杂的记忆覆写策略。然而当工程师真正坐下来与 AI Agent 并肩完成日常工作时，最好用的系统往往恰好相反——它们保持过程可视、直接向过去的真实记录学习、让决策维持轻量，并去掉所有横亘在模型与任务之间的冗余阻碍。

<p class="mfig-source-note"><strong>原始参考资料：</strong> <a href="https://arxiv.org/abs/2612.02442" target="_blank" rel="noopener noreferrer">Freehand: The Bitter Lesson Comes to Agent Harnesses</a> (arXiv:2612.02442) · <a href="https://arxiv.org/abs/2610.30755" target="_blank" rel="noopener noreferrer">Is Complex Agentic Memory Always Needed? Naive RAG Is Stronger Than We Thought</a> (arXiv:2610.30755) · <a href="http://www.incompleteideas.net/IncIdeas/BitterLesson.html" target="_blank" rel="noopener noreferrer">The Bitter Lesson</a> (Rich Sutton, 2019) · <a href="https://github.com/pydantic/monty" target="_blank" rel="noopener noreferrer">pydantic/monty</a> (GitHub)</p>

这篇文章记录一个我认为务实可行的 **Agent 自动化工作流** 构想。它的出发点很简单：系统不会因为架构图上多了十个方块而更强；它只有在人类与 AI 都看得见发生什么事、都能沿用已经证实有效的做法、并把注意力留在真正关键的判断上时，才会真正好用。

## 1. 三大核心设计支柱

底下所有的系统组件，都从这三个支柱长出来。如果某个新功能违反了其中任何一条，它通常带来的是摩擦力，而不是生产力。

<figure class="fig">
<img src="/images/agent-automation-workflow-vision/fig01-three-pillars.zh-hans.svg" alt="三大核心设计支柱架构图：双向透明、模仿原始人类操作历史、选择题大于申论题" width="600" height="720" loading="lazy" />
<figcaption>FIG 01 // 高可用性 Agent 自动化工作流的三大支柱：双方操作彼此可见、行动前先读原始历史并模仿、以及提出基于历史的具体选择题。</figcaption>
</figure>

### 支柱一：双向透明（Bidirectional Transparency）

只要有一方在黑箱里做事，协作就会失控。在真正顺手的自动化工作流里，**人类与 AI 都能操作同一个工作空间，而且双方的每一个操作都彼此可见**。

- 当 Agent 执行 Shell 命令、修改文件、查阅日志或重试错误时，人类不必去翻隐藏的后台 Daemon Log，就能直接看见确切动作与原始结果。
- 当人类手动介入重命名文件、调整参数或修正排版细节时，这些操作会写入**同一条共享时间线**，让 Agent 下一轮立刻看见人类的修正，而不是毫不知情地把它覆写回去。

### 支柱二：模仿（Imitation Before Action）

许多团队试图用越来越长的 System Prompt 把个人习惯全部写成规则，但这几乎不可能维护。因为真实的工作习惯早就活在**原始操作历史**里：过去的 Commit、文件命名、回复语气、配置文件修改与调试轨迹。

Agent 应该**在采取行动之前先读取人类的原始操作历史**，直接模仿既有的模式——包含命名惯例、目录结构、验证命令与提问节奏。让 Agent 先读历史，等于把每一次过往操作都变成现成的示范，人类不必再为每个边界情况手写规格书。

### 支柱三：选择题大于申论题（Multiple-Choice Over Essay Questions）

问一个忙碌的人类开放式申论题（“这次版本整理你希望怎么架构？”），等于把所有思考负担丢回给用户。改问一个**基于历史记录的具体选择题**，则会反转工作分配：由 AI 负责回想与整理选项，人类只要花两秒钟选出最合适的答案或微调。

| 对比维度 | 申论题（高摩擦） | 基于历史的选择题（低摩擦） |
|---|---|---|
| **Agent 的提问方式** | “这些笔记应该怎么分类与摘要？” | “参考你过去 4 次季报格式，请选：**(A)** 按项目分组 + 三点风险摘要（*默认符合*）、**(B)** 按时间轴排列、**(C)** 仅列待办事项、**(D)** 其他微调。” |
| **人类认知成本** | 从零回想惯例、手动撰写指令、检查遗漏 | 扫视具体选项、辨认熟悉模式、点击或回复 `A` |
| **常见失败模式** | 回复模糊 → 产出不符预期 → 多轮返工 | 执行前明确对齐 → 一次命中预期格式 |
| **决策速度** | 每个检查点耗时数分钟打字 | 每个检查点只需数秒 |

## 2. 落地实现的五大系统组件

把三大支柱变成真的能跑的系统，不需要臃肿的微服务堆叠，而是需要**五个彼此咬合的核心组件**。

<figure class="fig">
<img src="/images/agent-automation-workflow-vision/fig02-five-components.zh-hans.svg" alt="五大系统组件架构图：实时界面、极简 Agent Loop 与极简 Tool、透明工具反馈、原始历史渐进记忆与 Code Mode、模仿优先提示词" width="600" height="840" loading="lazy" />
<figcaption>FIG 02 // 落实工作流的五大系统组件：实时可视与可介入的 UI、极简 Agent Loop 与极简 Tool、诚实完整的工具回报、原始历史渐进式记忆与模仿优先指令。</figcaption>
</figure>

### 1. 实时或近实时的用户界面（Real-Time / Near-Real-Time UI）

透明需要一个能如实反映当下状态的界面。每一个后台进程、排队任务与运行中的 Agent，都必须**实时（或近实时）可见**。

更重要的是，可视化必须伴随控制权：人类要能**随时暂停、中断并在中途直接修改**，而不是只能把整个任务杀掉重来。如果 Agent 在第 8/20 轮走偏了，在第 8 轮轻轻拉回正轨，就能保住前面 7 轮已经做对的所有工作。

### 2. 流畅且极简的 Agent Loop 与极简 Tool（`Freehand` 与《苦涩的教训》）

Rich Sutton 在 *The Bitter Lesson*（2019）中写道：*“从 70 年的 AI 研究中可以读出的最大教训是，能够善用计算资源的通用方法最终最为有效，而且领先幅度极大。”*

现代许多 Agent 外壳（Harness）恰好忘了这个教训。它们用冗长的 Prompt 预先规定流程、把基本操作包装成数十个死板工具，还在模型背后自动压缩上下文。*Freehand: The Bitter Lesson Comes to Agent Harnesses*（`arXiv:2612.02442v2`）测试了完全相反的极端：**只有约 200 字的描述性提示词（静态前缀约 0.35K Token，对比主流外壳的 ~5.2K–15.1K Token，缩减 93%–98%）、单一 `bash(command, timeout_s?)` 原语、可自行编辑的 `transcript.json`，以及一行成本与 Token 计量表。**

虽然 *Freehand* 论文特别以单一 `bash(command, timeout_s?)` 原语进行实验（并与 Codex、Claude Code、Gemini CLI 比较），但我们的平台将这个洞察推广为 **极简 Tool（Minimal Tool）** 原则：尽可能只暴露最小且可组合的工具界面，而不是数十个死板的窄化 Schema。

| 实验发现（`arXiv:2612.02442v2`） | 已验证数据 | 工程启示 |
|---|---|---|
| **前沿模型总成绩（11/11 设置）** | 在 **全部 11 项设置** 击败原厂外壳（Codex、Claude Code、Gemini CLI），平均领先 **+5.1 pp**，成本降低 **45%**（区间 **30%–71%**） | 过度预设的外壳对前沿推理模型来说已成为**牢笼（cage）** |
| **同机同步延迟测试（Lockstep）** | 其他外壳在相同机器与 API 端点下耗时比 Freehand 长 **17%–62%** | 减少工具与提示开销，直接换算成更流畅的执行循环 |
| **上下文自我管理（`transcript.json`）** | 短任务中 **97.8%–99.8%** 保持不动；长科学任务 **59%–64%** 主动编辑；GUI 任务 **78%–92%** 主动编辑 | 前沿模型自己知道什么时候该精简、什么时候不必动 |
| **较弱模型反转现象（Table 8，Terminal-Bench 4）** | 原厂外壳在较弱/中阶模型仍领先：GPT-6 Sol（`34.9%` vs. `29.2%`）、Claude Sonnet 5.5（`41.6%` vs. `34.9%`）、DeepSeek V4.1 Flash（`28.9%` vs. `23.8%`） | 极简不是万灵丹：虽分别省下 **58%**、**22%** 成本与 **25%** 输入 Token，但对较弱模型而言，预设护栏仍是必要的**拐杖（crutch）** |

这份诚实的权衡对实务非常重要：在前沿模型上，保持 Agent Loop 极简流畅，别让外壳去干涉模型推理；在较小、成本敏感的子任务模型上，则保留适度护栏以守住正确率。

### 3. 透明且完整的工具调用反馈（Transparent Tool-Call Feedback）

Agent 之所以会陷入盲目重试的死循环，往往不是它笨，而是外壳隐藏了真相。**每一次工具调用，无论成功或失败，都应该返回完整且具描述性的报告**——包含退出码、实际变动的文件路径、行数、字节大小、截断警告，以及撞到平台限制时翻译过的白话错误说明。

当工具静默失败或只丢出晦涩的供应商代码（例如 `API_ERR_400`）时，Agent 只能用原本坏掉的计划再撞一次墙。一旦外壳把真实原因翻译成可执行的提示并放进 `Tool message` 频道，Agent 下一轮就能自行修正策略。我在[给 Agent 透明有效的环境反馈](/zh-hans/blog/2026/12-transparent-agent-error-feedback/)一文中记录过一次真实的 384k Token 爆上限案例。

### 4. 以原始历史、渐进式披露与 Code Mode 构成的记忆系统

如果你希望 Agent 准确模仿人类习惯，**千万不要用有损的 LLM 摘要或臆测性的图谱覆写来破坏原始历史**。把原始记录完整留存，并用干净的检索方式取用它。

<figure class="fig">
<img src="/images/agent-automation-workflow-vision/fig03-progressive-memory.zh-hans.svg" alt="Raw-RAG 与渐进式披露记忆流程图：原始不可变历史切片索引、通过 Code Mode 沙盒先搜索标题与短片段、需要时再展开完整记录" width="600" height="760" loading="lazy" />
<figcaption>FIG 03 // 结合不可变原始历史、渐进式披露（先看标题与短摘要，按需展开原文）与 pydantic/monty 亚毫秒级 Code Mode 筛选的记忆管线。</figcaption>
</figure>

保留原始证据的实证优势非常惊人。在 *Is Complex Agentic Memory Always Needed? Naive RAG Is Stronger Than We Thought*（`arXiv:2610.30755v1`）中，一个极为单纯的 **`Raw-RAG`** 基线——直接对附带时间戳的原始对话以 **256 Token 窗口（32 Token 重叠）** 建立扁平索引，先以余弦相似度取出 **top 128**，再用 Cross-Encoder Reranker 重排取 **top 15**——在多项基准测试中胜过许多复杂的 Agent 记忆系统：

| 基准测试 / 指标（`arXiv:2610.30755v1`） | `Raw-RAG` 结果 | 对比与脉络 |
|---|---|---|
| **总体排名** | **7 项设置中拿下 6 项第一** | 领先最强对比 Agent 记忆系统 **+0.13 至 +5.53 分** |
| **LoCoMo（GPT-4o-mini）** | **89.07%** | 胜过 MemMachine（`88.12%`）、EverMemOS（`86.76%`）、Full-context（`72.30%`）、Mem0（`66.88%`） |
| **LoCoMo（GPT-4.1-mini）** | **93.70%** | 胜过 EverMemOS（`93.05%`）、MemMachine（`91.69%`）、Full-context（`80.60%`）、Mem0（`64.20%`） |
| **LongMemEval（GPT-4.1-mini）** | **87.53%** | 胜过 Memora（`87.40%`）、EMem（`83.00%`）、EverMemOS（`83.00%`）、Full-context（`65.60%`） |
| **Mem0 记忆覆写审计（LoCoMo）** | **69.42%**（关闭覆写） vs. **67.36%**（完整策略） | 关闭记忆覆写反而让正确率提升 **+2.06 分**（开放领域 `+6.94`、时序 `+3.32`） |
| **证据覆盖率（Evidence Coverage）** | **45.29%**（MemoryAgentBench）/ **76.35%**（MEME） | 为所有受测系统最高；原始证据完整保留答案值与推导路径 |
| **MEME 切片速度（10 回合、110 题）** | **305.91 秒** | 比次快系统快 **5.1×**，比 EverMemOS 快 **30.4×** |
| **MemoryAgentBench（11 个来源）** | **12 分钟** | 对比复杂记忆系统的 **2.9–8.8 小时** 与 **21.6–109.3M LLM Token** |
| **BEAM-1M 索引构建（近 1M Token）** | **0.33 小时**（约 20 分钟） | 对比 MemOS（**3.25 小时**）与 Memora（**26.95 小时**） |

在日常实务里，有两个技巧能让原始历史更好用：

- **渐进式披露（Progressive Disclosure）：** 不要在第一次查询就把 50,000 Token 的原始日志倒进 Context Window。先搜索并呈现**标题与短摘要片段**，让 Agent 判断相关性后，再**按需展开完整原始记录**。这能保持活跃窗口清爽，同时在磁盘上保有 100% 的证据。
- **通过 `pydantic/monty` 实现广泛可筛选的 Code Mode 搜索：** 不要把检索锁死在僵化的单次关键字工具里，而是让 Agent 在安全沙盒中撰写简短的 Python 脚本直接过滤、聚合原始历史。[`pydantic/monty`](https://github.com/pydantic/monty) 是以 Rust 撰写、MIT 授权的极简 Python 沙盒，专为 AI 生成的代码设计。在官方基准测试（创建新沙盒＋执行 10 次 REPL 命令）中，OSS Monty 综合延迟仅 **1.20 ms**（启动 `0.80 ms` + 执行 `0.40 ms`），远快于远程 Agent Sandboxes（**150 ms**）、本地 WASI `wasmtime`（**200 ms**）、本地 Docker（**900 ms**）、远程沙盒服务（**1,900 ms**）与 Deno 中的 Pyodide（**2,700 ms**）。在接近 1 毫秒的循环里，跨日期关联、正则表达式扫描与频率统计都几乎零等待。

### 5. 模仿优先的提示策略（Imitation-First Prompting）

System Prompt 不该试图用文字穷举所有边界情况，而应确立清楚的**模仿优先规范**：

- 明确要求 Agent 在提案或执行修改前，**先参考过往范例与人类惯例**。
- 当遇到模糊地带或找不到完全一致的前例时，要求 Agent **根据最接近的历史范例做出合理逼近**（并在选择题提案或摘要中标明假设），而不是留下空白缺口或卡在空泛的反问里。

## 3. 系统架构总览

| 设计支柱 | 系统组件 | 避免的失败模式 | 主要证据与参考 |
|---|---|---|---|
| **双向透明** | 实时／近实时 UI + 暂停／中断／编辑控制 | 黑箱后台执行；人类的修正被过期的 Agent 状态静默覆盖 | 人机协作（HITL）实时控制 |
| **双向透明** | 透明的工具调用反馈 | 遇到晦涩供应商错误（`API_ERR_400`、Token 上限）后的盲目重试死循环 | [给 Agent 透明有效的环境反馈](/zh-hans/blog/2026/12-transparent-agent-error-feedback/) |
| **模仿优于猜测** | 原始历史 + 渐进式披露 + Code Mode（`pydantic/monty`） | 有损 LLM 摘要；记忆覆写导致信息流失；索引过慢；上下文膨胀 | [`arXiv:2610.30755`](https://arxiv.org/abs/2610.30755)；[`pydantic/monty`](https://github.com/pydantic/monty) |
| **模仿优于猜测** | 模仿优先的系统提示词 | 忽略团队命名、语气与惯例的罐头式“AI 默认输出” | 以人类历史操作作为即时 Few-shot 示范 |
| **选择题大于申论题** | 流畅极简的 Agent Loop 与极简 Tool（`Freehand` 风格） | 过度设计的外壳框架束缚前沿推理；高昂慢速的多工具开销 | [`arXiv:2612.02442`](https://arxiv.org/abs/2612.02442)；[*The Bitter Lesson*](http://www.incompleteideas.net/IncIdeas/BitterLesson.html) |

## 4. 本站相关延伸阅读

如果你想深入了解这套架构中个别组件的实验与基准数据，可以继续阅读以下文章：

- [Freehand 深度解析：当《苦涩的教训》降临 AI Agent 外壳（Harness）](/zh-hans/blog/2026/12-freehand-agent-harnesses/) — 剖析单一 `bash` 外壳设计与不同模型级距的权衡。
- [Raw History Is the Memory System：极简 RAG 基线揭示的记忆真相](/zh-hans/blog/2026/11-raw-rag-memory-baseline/) — 深入检视为何保留原始证据能击败复杂记忆管线。
- [Agent 对话记忆与线性历史](/zh-hans/blog/2026/12-linear-agent-memory-history/) — 为何 `Message` 与 `Tool Message` 的线性时间轴更贴合模型直觉。
- [给 Agent 透明有效的环境反馈](/zh-hans/blog/2026/12-transparent-agent-error-feedback/) — 如何用翻译后的工具消息打破 384k Token 盲目重试死循环。
- [Pydantic Monty 与 Code Mode 深度解析](/zh-hans/blog/2026/12-pydantic-monty-code-mode/) — 亚毫秒级 Rust Python 沙盒与 1-Tool `run_code` 设计评测。
- [Apsor Archive：为家族记忆而生的自架私有图书馆](/zh-hans/blog/2026/12-apsor-archive/) — 围绕可读历史与人机协作整理的真实自架项目。
- [工具只要一个，就能涵盖所有功能](/zh-hans/blog/2026/12-one-tool-agent-design/) — Apsor Archive 中极简统一工具界面的实战经验。

## 5. 关键术语与缩写名词表

- **Agent Loop：** 模型观察上下文、决定动作（或工具调用）、执行、读取结果并决定下一步的循环流程，直到任务完成。
- **Agent Harness（Agent 外壳）：** 包裹在 LLM 外层的执行环境，包含系统提示词、工具定义、执行沙盒、超时规则、上下文压缩与错误处理。
- **Minimal Tool（极简 Tool）：** 只向 Agent 暴露最小且可组合的工具界面（例如单一 `run_code` 或统一执行原语），而非数十个死板的窄化 JSON Schema，借此降低提示开销并保留模型推理自由。
- **CLI（Command-Line Interface，命令行界面）：** 通过文字指令（如 `bash`）执行程序、查看文件并用管道与脚本串联工具的界面。
- **UI（User Interface，用户界面）/ GUI（Graphical User Interface，图形用户界面）：** 让人类查看状态、阅读日志并发出控制指令（如暂停、中断、修改）的操作层；GUI 以窗口、按钮与面板呈现，而非仅靠纯文字指令。
- **LLM（Large Language Model，大语言模型）：** 经过大量语料训练的基础模型，能理解指令、进行上下文推理并生成文字或工具调用。
- **API（Application Programming Interface，应用程序接口）：** 让不同软件组件（例如 Agent 外壳与模型供应商端点）交换请求、响应与错误代码的结构化接口。
- **RAG / `Raw-RAG`：** *Retrieval-Augmented Generation*（检索增强生成）。`Raw-RAG` 直接索引未经改写的原始记录（不做 LLM 摘要或图谱覆写），在查询时检索最相关片段。
- **Cross-Encoder Reranker：** 一种重排模型，能同时读取“问题”与“候选片段”来精准计算相关度，通常用于快速向量搜索之后的第二阶段精排。
- **Progressive Disclosure（渐进式披露）：** 分阶段呈现信息的做法——先显示轻量的标题与短摘要，待 Agent 确认需要后才加载完整原始记录。
- **Code Mode：** 让 Agent 直接撰写并执行简短代码（例如 Python 过滤脚本）来操作数据与工具，而非受限于数十个死板的 JSON Tool Schema。
- **REPL（Read-Eval-Print Loop）：** 交互式读取－求值－输出循环；可保留变量与执行状态，避免每次命令都重新启动环境。
- **WASI（WebAssembly System Interface）：** 一种可携且基于权限能力的 WebAssembly 系统沙盒界面（例如 `wasmtime`）。
- **Human-in-the-Loop（HITL，人机协作）：** 让开发者或用户在关键节点持续能观察、批准、中断、修正与引导自动化 AI 行为的工作流设计。
- **Bitter Lesson（苦涩的教训）：** Rich Sutton 于 2019 年提出的经典论点：长期来看，能随算力扩展的通用方法，表现会大幅胜过人类手工编码的领域规则。
- **LoCoMo：** 评估长周期多回合对话记忆的基准测试，涵盖单跳、多跳、时序与开放领域问题。
- **LongMemEval：** 测试超长交互对话历史记忆能力的基准测试，包含信息抽取、状态更新与时序推理。
- **MEME：** 同时量测“证据覆盖率（是否找回原始依据）”与“条件利用率（找到后能否答对）”的记忆基准测试。
- **MemoryAgentBench：** 横跨多种真实任务与无冲突数据来源，评估 Agent 记忆准确率、覆盖率与执行耗时的综合基准测试。
- **BEAM-1M：** 包含 1,710 则消息、规模接近 100 万 Token 的长距离对话测试集，用于衡量记忆索引构建速度。
- **`pp`（percentage points，百分点）：** 两个百分比之间的算术差值（例如从 `50.0%` 升至 `55.1%` 为 `+5.1 pp`，而非相对增幅 `+5.1%`）。
- **JSON（JavaScript Object Notation）：** 轻量且易读的结构化文字数据交换格式，常用于 `transcript.json` 与工具负载。

<p class="mfig-source-note"><strong>完整原始来源链接：</strong> <a href="https://arxiv.org/abs/2612.02442" target="_blank" rel="noopener noreferrer">Freehand: The Bitter Lesson Comes to Agent Harnesses (arXiv:2612.02442)</a> · <a href="https://arxiv.org/abs/2610.30755" target="_blank" rel="noopener noreferrer">Is Complex Agentic Memory Always Needed? Naive RAG Is Stronger Than We Thought (arXiv:2610.30755)</a> · <a href="http://www.incompleteideas.net/IncIdeas/BitterLesson.html" target="_blank" rel="noopener noreferrer">The Bitter Lesson (Rich Sutton, 2019)</a> · <a href="https://github.com/pydantic/monty" target="_blank" rel="noopener noreferrer">pydantic/monty (GitHub)</a> · <a href="https://pydantic.dev/docs/monty/get-started/" target="_blank" rel="noopener noreferrer">Pydantic Monty Get Started Docs</a></p>
