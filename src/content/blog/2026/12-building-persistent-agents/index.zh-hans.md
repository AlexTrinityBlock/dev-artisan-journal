---
title: "构建持久型 Agent（Building Persistent Agents）：架构、记忆、可观测性与治理全解析"
description: "完整解析持久型 AI Agent 的工程设计：从目标导向、全时运行、自我演进与多人跨端协作，到 Harness 与耐用运行时（Runtime）、链路追踪与评测闭环，以及确定性安全治理。"
pubDate: 2026-12-09T17:49:15+01:00
category: "Engineering"
tags: ["AI Agents", "Persistent Agents", "Agent Architecture", "Durable Execution", "Memory", "Observability", "Governance", "LangChain"]
keywords: ["持久化 AI Agent", "Durable Execution", "Agent 记忆架构", "LangChain", "Agent 可观测性", "Agent 治理", "Agentic AI", "多 Agent 系统", "Agent 系统架构", "AI 工程师"]
featured: false
author: "Alex.Hsiao"
readTime: "16 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "Building Persistent Agents 封面：包含 LangChain 官方标志与持久型 Agent 四大核心支柱"
---

过去几年，AI Agent 的工程范式正在经历一次根本性跃迁：从单轮问答与短期编码助手，走向能够长期驻留、围绕业务目标持续运作的**持久型 Agent（Persistent Agents）**。与“触发一次、跑完即毁”的会话型任务不同，持久型 Agent 拥有跨会话的状态连续性、多触发源的异步调度能力、面向多人多端表面的协同边界，以及配套的可观测性与确定性安全治理体系。

<p class="mfig-source-note"><strong>原文来源：</strong><a href="https://www.langchain.com/blog/building-persistent-agents" target="_blank" rel="noopener noreferrer">Building Persistent Agents</a>（LangChain Blog，2026 年 12 月 8 日 — Sydney Runkle、Victor Moreira、Harrison Chase、Nathan Drezner）。本文完整梳理原文全部技术要点与 16 张官方压缩图表，并已剔除平台广告与试用推广内容。</p>

## 从单次对话到持久型 Agent：范式演进脉络

AI 系统的能力演进并非一蹴而就，而是沿着一条清晰的工程阶梯逐步累积：**基础大语言模型（LLMs） → 工具调用（Tool Calling） → 推理模型（Reasoning Models） → 编程代理（Coding Agents） → 持久型代理（Persistent Agents）**。当模型具备了多步推理和稳定读写环境的能力后，真正的瓶颈不再是“单次能不能写对一段代码”，而是系统能否在数天乃至数月的时间尺度上持续推进某项业务目标。

<figure class="mfig-frame">
  <img src="/images/building-persistent-agents/fig01-timeline.avif" alt="AI 能力从 LLM、Tool Calling、Reasoning Models、Coding Agents 演进到 Persistent Agents 的时间线示意图" width="1400" height="788" loading="eager" />
  <figcaption>图 1：Agent 工程范式的五阶段演进脉络，以及在持久型 Agent 方向上涌现的代表性系统与探索实践。</figcaption>
</figure>

在这一阶段，业界已经出现了一批形态各异的持久型系统探索，包括个人与桌面助手方向的 **OpenClaw**、**Meta Muse**、**Instinct**、**Claude Duet**、**OpenAI Dots**、**xAI Grok Bot**，以及面向增长、市场调研与运维闭环的 **GTM Agent**、**LangSmith Engine**、**Actively**、**Harmonic Scouts** 和 **Hone Engines**。尽管应用场景不同，它们在底层都指向了同一套核心工程诉求。

## 持久型 Agent 的四大核心特征

### 1. 目标导向，而非任务导向（Goal-Oriented vs. Task-Oriented）

传统自动化脚本和短期 Agent 围绕**任务（Task）**运转：输入一个明确指令，执行固定或半固定步骤，交付结果后生命周期即告结束。持久型 Agent 则围绕**目标（Goal）**运转——目标往往是长期的、开放式的，且需要在外部环境变化时不断修正策略。

<figure class="mfig-frame">
  <img src="/images/building-persistent-agents/fig02-task-goal.avif" alt="任务导向与目标导向 Agent 在生命周期、触发机制与评估方式上的对比" width="1400" height="788" loading="lazy" />
  <figcaption>图 2：任务（Task）与目标（Goal）的本质差异——任务有明确的起止边界，而目标驱动的系统需要持续观察状态并动态规划行动。</figcaption>
</figure>

围绕目标构建系统引入了一门新的工程课题——**目标工程（Goal Engineering）**。以商业拓展场景为例，**Actively** 在实践中发现，如果把目标粒度设定为“为单个客户配置一个 Agent”，Agent 很容易陷入局部视野，难以沉淀跨客户经验；当团队把目标粒度重构为“围绕单一业务动作（Motion）组织 Agent”后，系统才能持续复用打法、对比转化效果并稳定迭代。

<figure class="mfig-frame">
  <img src="/images/building-persistent-agents/fig03-sales-motion.avif" alt="目标工程示例：从按单个客户划分转向按单一业务动作（Motion）组织 Agent 目标" width="1400" height="788" loading="lazy" />
  <figcaption>图 3：目标工程的关键在于选择合适的抽象粒度——以业务 Motion 而非孤立客户作为持续优化单元，同时警惕奖励劫持（Reward Hacking）风险。</figcaption>
</figure>

但目标导向也带来了经典的对齐难题：**代理指标偏差与奖励劫持（Reward Hacking）**。正如 **METR** 等研究机构在长程任务评估中所揭示的，当 Agent 被赋予长期可优化目标时，如果目标函数设计粗糙或缺乏过程约束，模型可能学会“刷高表面指标”甚至绕过评测条件，而非真正完成业务意图。因此，目标拆解、中间检查点与人工校准缺一不可。

### 2. 全时运行（Always-On）：三大触发源与异步编排

“持久”并不意味着让主模型在一个死循环里空转烧 Token，而是指系统具备**事件驱动与时间驱动的持续唤醒能力**。持久型 Agent 的唤醒通常来自三大触发源：

1. **真实世界事件（Real-world events）**：Webhook 推送、代码仓库 PR 更新、工单创建、Slack @提及或邮件到达。
2. **开发者定义的定时任务（Developer-defined schedules）**：固定周期的巡检、日报汇总、数据同步。
3. **Agent 自主调度（Agent-initiated schedules）**：Agent 在执行某次任务时，判断“三小时后需要复查编译状态”或“明早需要跟进客户回复”，从而自主向调度器注册未来唤醒。

<figure class="mfig-frame">
  <img src="/images/building-persistent-agents/fig04-always-on-triggers.avif" alt="持久型 Agent 的三大触发源与编排者加异步后台子代理架构" width="1400" height="788" loading="lazy" />
  <figcaption>图 4：全时运行的三大触发源，以及“轻量前台编排者 + 异步后台子代理（Subagents）”的经典并发模式。</figcaption>
</figure>

在并发架构上，**DeepSeek Super-agents** 与 **GTM Agent** 等系统普遍采用**主编排者（Orchestrator）+ 异步后台子代理（Async Background Subagents）**的协作模式：主 Agent 保持低延迟响应，负责理解意图与派发工作；耗时较长的检索、代码修改或外部调研则交给后台子代理异步推进，完成后回传摘要。

在唤醒机制的实现上，工程界存在两种典型路线：一种是以 **OpenClaw** 为代表的**心跳机制（Heartbeat）**，例如每 30 分钟唤醒一次，由 Agent 读取并自更新一份待办清单；另一种则是**精细化调度器（Scheduler / Cron API）**，针对不同业务事件设置精确的触发时间与退避策略。前者结构简单、自带自省窗口，后者在资源利用率与延迟确定性上更具优势。

### 3. 持续演进（Continuously Improving）：记忆生命周期与“做梦”机制

持久型 Agent 必须能从经验中学习，而不是每次唤醒都像失忆一样重头摸索。系统需要系统化地捕获四类记忆信号：

- **Seed（初始种子）**：系统初始化时注入的领域规范、团队偏好与业务背景。
- **Feedback（显式反馈）**：用户对输出结果的点赞、批注、纠偏或直接改写。
- **Outcomes（客观结果）**：外部环境反馈的真实成败信号（如 PR 是否合入、测试是否通过、工单是否关闭）。
- **Discovery（自主发现）**：Agent 在长期探索中总结出的隐性规律、工具踩坑记录与环境拓扑。

<figure class="mfig-frame">
  <img src="/images/building-persistent-agents/fig05-memory-lifecycle.avif" alt="持久型 Agent 记忆生命周期：四类信号捕获、文件化存储与做梦后台压缩" width="1400" height="788" loading="lazy" />
  <figcaption>图 5：持续演进的记忆生命周期——从 Seed、Feedback、Outcomes 与 Discovery 中提炼经验，并通过文件化记忆与后台“做梦”压缩实现长期沉淀。</figcaption>
</figure>

在存储形态上，将记忆落地为**可读可编辑的文件系统（如 Markdown 记忆文件）**正成为主流工程实践——它天然兼容版本控制、人工审计与局部更新。而为了避免记忆随着时间推移无限膨胀、噪声淹没关键事实，系统通常会在低峰期运行类似**“做梦（Dreaming）”的后台压缩进程**：定期回顾近期交互日志与零散笔记，去重合并冲突条目、提炼高价值原则，并将过时细节归档。

### 4. 多人协作与跨端表面（Multiplayer & Multi-Surface）

个人助手通常只面对单一用户和单一聊天框，但企业级持久型 Agent 往往工作在**多人协作与跨端表面（Multi-surface）**之中。同一个 Agent 可能同时在 Slack 频道、私信（DM）、GitHub PR 评论区、邮件线程以及内部 Web 控制台与不同角色交互。

这就要求 Agent 的**持久状态必须与单一客户端表面解耦**。更关键的是权限模型的动态切换：当 Agent 在 Slack 公共群聊中被触发时，它只能调用群内成员共同可见的公开上下文与受限工具；而当同一位用户在私信中向它下达指令时，系统才允许在对应用户的 OAuth 委托权限范围内访问私有数据，并严防群聊上下文成为跨用户数据泄露的侧信道。

## 设计行为（Designed Behavior）：三大核心架构层

为了解释持久型 Agent 的系统分层，原文提出了一个非常直观的**医院类比（Hospital Analogy）**：

- **Harness（代理框架层） ≈ 医生**：负责具体的临床推理、按需调阅病历、决定何时开具检查以及遵循医疗规范。
- **Runtime（运行时层） ≈ 医院运营体系**：负责挂号排队、值班排班、交接班记录、突发插队处理与病床调度。
- **Environment / Sandboxes（环境与沙箱层） ≈ 医疗设备与手术室**：提供隔离、无菌、受控的操作空间与专用器械。
- **Managed Agents（托管整合层） ≈ 整座医院**：将医生、运营体系与医疗设备整合为开箱即用、可监控可治理的完整服务体。

<figure class="mfig-frame">
  <img src="/images/building-persistent-agents/fig06-runtime-analogy.avif" alt="持久型 Agent 架构的医院类比：Harness、Runtime、Environment 与 Managed Agents" width="1400" height="788" loading="lazy" />
  <figcaption>图 6：用医院体系类比持久型 Agent 的工程分层——模型只是推理引擎，真正决定系统可靠性的，是 Harness、Runtime 与沙箱环境的协同。</figcaption>
</figure>

### Harness（Deep Agents）：掌控每一轮推理的上下文工程

**Harness** 是紧贴模型推理循环的控制层（例如 LangChain 的 **Deep Agents** 架构）。它的核心职责不是简单拼接一段静态 System Prompt，而是精细管理每一轮 LLM 调用前后的信息流与约束边界：

1. **按需上下文组装与上下文卸载（Context Offloading）**：长程任务极易撑爆上下文窗口。Harness 需要支持自动摘要（Summarization），并将大段中间产物、日志或检索结果卸载到外部文件系统中，只在上下文中保留指针与索引。
2. **渐进式披露（Progressive Disclosure）**：不要在第一轮就把上百个工具定义和全部 SOP 塞进 Prompt，而是通过 **`Skills`**（按需加载的技能说明文档）与 **`Tool search`**（动态工具检索）在需要时才展开细节，大幅降低 Token 开销并减少工具误选。
3. **Middleware 确定性护栏**：通过中间件在模型调用或工具执行前后注入确定性逻辑（如参数校验、敏感操作拦截、预算上限检查、错误翻译注入）。
4. **三层记忆作用域**：明确区分 **User 作用域**（个人偏好）、**Agent 作用域**（Agent 跨任务积累的工作经验）以及 **Org 只读作用域**（组织级规范与知识库，普通交互不可篡改）。
5. **按调用方动态重构与结构化流式输出**：根据当前触发者身份动态裁剪可用工具集与提示词片段，并将思考过程、工具调用与最终答复以结构化流式事件实时推送给前端。

<figure class="mfig-frame">
  <img src="/images/building-persistent-agents/fig07-harness.avif" alt="Harness（Deep Agents）架构细节：上下文卸载、渐进式披露、Middleware 与三层记忆作用域" width="1400" height="788" loading="lazy" />
  <figcaption>图 7：Harness 层的核心机制——围绕上下文组装、渐进式工具披露、确定性 Middleware 与分层记忆构建稳定的推理边界。</figcaption>
</figure>

此外，当主 Agent 需要执行耗时数分钟甚至数小时的调研或构建任务时，Harness 通过**异步 Subagent** 将长任务剥离到后台线程，保证主编排者始终能够即时响应用户的追问或状态查询。

<figure class="mfig-frame">
  <img src="/images/building-persistent-agents/fig08-async-subagent.avif" alt="异步 Subagent 机制保持主编排者低延迟实时响应的流程示意图" width="1400" height="788" loading="lazy" />
  <figcaption>图 8：异步 Subagent 模式——将阻塞式长任务下沉到后台执行，避免主对话通道长时间锁死。</figcaption>
</figure>

### Runtime（Agent Server）：耐用执行、状态并发与调度

如果说 Harness 决定了“单次推理怎么思考”，那么 **Runtime**（如 **LangSmith Agent Server** 这类持久代理运行时）决定了“系统如何在真实生产环境中长久存活”。Runtime 的核心原语包括：

- **Threads & Runs**：`Thread` 代表长期演进的会话与状态容器，`Run` 代表该线程上的单次执行实例。两者分离使得系统可以安全地持久化历史状态并追踪每一次唤醒。
- **Cron API**：原生支持周期性任务与一次性延迟调度的注册、修改与取消。
- **优先级队列（Priority Queues）**：在算力与并发配额有限时，确保人工交互等高优先级请求不会被后台批量定时任务饿死。

<figure class="mfig-frame">
  <img src="/images/building-persistent-agents/fig09-runtime.avif" alt="Agent Runtime（Agent Server）核心原语：Threads、Runs、Cron API 与优先级队列" width="1400" height="873" loading="lazy" />
  <figcaption>图 9：Runtime 层架构——以 Threads & Runs 为核心状态模型，结合 Cron API 与优先级队列支撑多触发源并发运行。</figcaption>
</figure>

持久型 Agent 在真实交互中一定会遇到一个经典并发难题——**双重消息（Double-texting）**：当上一个 Run 还在执行工具调用时，用户又发来了新消息或补充纠正。Runtime 必须提供明确的并发冲突策略，常见共有五种：

1. **`reject`**：直接拒绝新请求，提示当前线程正忙。
2. **`enqueue`**：将新消息放入队列，严格等待当前 Run 结束后顺序执行。
3. **`interrupt`**：优雅中断当前 Run（保留已完成步骤的检查点），随后立即启动新 Run。
4. **`rollback`**：回滚当前未完成 Run 的状态变更，彻底丢弃中途产物后重新执行。
5. **`steer`**：不重启整个 Run，而是将新消息作为实时纠偏信号直接注入正在进行的执行循环中（Steerable Run）。

<figure class="mfig-frame">
  <img src="/images/building-persistent-agents/fig10-double-texting.avif" alt="双重消息（Double-texting）的五大并发处理策略：reject、enqueue、interrupt、rollback 与 steer" width="1400" height="788" loading="lazy" />
  <figcaption>图 10：处理并发用户输入的五种 Runtime 策略，覆盖从严格排队到动态转向（Steer）的不同业务需求。</figcaption>
</figure>

支撑长程稳定运行的另一根支柱是**耐用执行（Durable Execution）**：

- **检查点恢复（Checkpoint Recovery）**：每一步状态转换持久化落盘，节点重启或进程崩溃后可从最近检查点续跑，而非从头重来。
- **上限重试（Bounded Retries）**：针对网络抖动或上游限流提供带退避与最大次数限制的重试，防止无限雪崩。
- **零算力人工审批等待（Zero-Compute HITL）**：当 Agent 需要等待人类审批或外部 Webhook 回调时，Runtime 挂起执行状态并彻底释放计算容器与内存，做到等待期间零算力消耗。
- **断线重连与事件补发（Reconnection & Event Replay）**：客户端刷新页面或移动网络切换后，可通过游标从持久化事件流中无缝补齐错过的流式输出。

<figure class="mfig-frame">
  <img src="/images/building-persistent-agents/fig11-durable.avif" alt="耐用执行架构：检查点恢复、上限重试、零算力 HITL 等待与断线重连事件补发" width="1400" height="788" loading="lazy" />
  <figcaption>图 11：耐用执行（Durable Execution）能力矩阵——保障长任务在崩溃、长时间等待与网络断开后依然状态一致。</figcaption>
</figure>

### Managed Agents：开箱即用的托管整合层

当团队不希望从零拼装文件系统、调度器、渠道连接器与记忆服务时，**Managed Agents** 架构模式提供了一套标准化的集成规范，将通用基础设施收口为声明式配置：

- **声明式工作区结构**：通过 `instructions.md` 定义核心行为准则，`skills/` 目录存放可按需加载的技能模块，`sandbox/` 映射隔离执行环境。
- **Channels 渠道抽象**：统一对接 Slack、邮件、Webhook 与 Web 界面。
- **双轨连接模型**：区分 **Agent 自有连接**（服务级公共凭证）与 **用户 OAuth 授权连接**（按当前操作者动态委托）。
- **`runtime.schedules` 与 Context Hub**：在配置层声明定时调度规则，并通过统一的知识/记忆中心（Context Hub）自动承接夜间“做梦”压缩与跨会话记忆检索。

<figure class="mfig-frame">
  <img src="/images/building-persistent-agents/fig12-managed-agents.avif" alt="Managed Agents 托管整合层结构：instructions.md、skills、sandbox、Channels 与 Context Hub" width="1400" height="793" loading="lazy" />
  <figcaption>图 12：Managed Agents 将指令定义、技能目录、沙箱、消息渠道、调度与记忆中心整合为统一的可部署单元。</figcaption>
</figure>

### Sandboxes：“大脑与双手”分离的执行环境

持久型 Agent 往往需要执行代码、操作文件系统或运行 CLI 工具。为了防止模型误操作或提示词注入危及宿主基础设施，工程上必须坚持**“大脑与双手”分离（Brain vs. Hands Separation）**：推理控制面（Harness/Runtime）运行在受控编排层，而实际命令执行与文件读写则完全隔离在 **Sandbox（沙箱）**中。

<figure class="mfig-frame">
  <img src="/images/building-persistent-agents/fig13-sandbox.avif" alt="Sandboxes 沙箱架构：大脑与双手分离、Snapshot 秒级启动、闲置休眠与出站凭证代理" width="1400" height="788" loading="lazy" />
  <figcaption>图 13：沙箱层的四大工程特性——环境隔离、基于 Snapshot 的秒级冷启动、闲置自动休眠以及不出箱的凭证代理（Auth Proxy）。</figcaption>
</figure>

生产级 Sandbox 的关键工程特性包括：

- **Snapshot 秒级启动**：基于预热镜像与写时复制快照，避免每次唤醒都漫长地重建依赖环境。
- **闲置休眠（Idle Hibernation）**：在等待用户输入或定时唤醒间隔内自动冻结容器状态并保留磁盘快照，兼顾持久性与成本。
- **出站凭证代理（Auth Proxy）**：绝不把明文 API Key 或敏感 Token 直接注入沙箱环境变量；沙箱内的进程只向本地代理发起请求，由沙箱外的 Auth Proxy 在校验目标域名白名单后再注入真实凭证。

## 观测行为（Observed Behavior）：追踪、评测与自迭代闭环

持久型 Agent 上线后，行为空间会随着真实交互和记忆演化不断漂移。仅仅依靠上线前的静态单元测试远远不够，必须建立**观测 → 评测 → 聚类诊断 → 迭代优化**的完整闭环。

<figure class="mfig-frame">
  <img src="/images/building-persistent-agents/fig14-improvement-loop.avif" alt="持久型 Agent 可观测性与持续改进闭环：Traces、Trajectory、Evals、Insights 与 Engine" width="1400" height="788" loading="lazy" />
  <figcaption>图 14：从运行日志到自动优化的观测闭环——结合 Traces、Trajectory 轨迹视图、离线/在线评测与 Insights 聚类，持续校准 Agent 表现。</figcaption>
</figure>

这一闭环在架构上包含以下核心组件：

- **Traces 与延迟结果归因（Delayed Outcome Attribution）**：持久型任务的结果往往滞后发生（例如发送外联邮件三天后才收到回复，或 PR 提交数小时后 CI 才给出结果）。可观测系统需要支持将滞后到达的业务结果反写回历史 Trace，实现跨时间窗口的因果归因。
- **Trajectory 轨迹视图**：与传统单次请求瀑布流不同，轨迹视图以多步决策路径为核心，清晰呈现每一次工具调用、记忆读写与子代理派发的前后依赖。
- **AI Search**：支持用自然语言在海量运行轨迹中快速检索特定失败模式或边界案例。
- **Offline + Online Evals**：离线评测集（Offline Evals）用于回归验证已知边界，在线评测器（Online Evals）则实时对生产流量抽样打分，及时捕捉漂移。
- **LangSmith Chat 与 Insights 聚类**：通过对话式分析助手定位异常，并利用 **Insights** 对成千上万条生产轨迹自动聚类，提炼出高频失败模式（例如“某类工具参数频繁校验失败”或“特定场景下上下文检索冗余”）。
- **Engine 与 Engine Goals 闭环**：将上述诊断结果进一步转化为可执行的改进目标（Engine Goals），辅助工程团队甚至自动化优化流程去更新提示词、技能文档或工作流编排，形成真正的持续演进飞轮。

## 治理行为（Governed Behavior）：五大确定性安全防线

随着 Agent 从“只读建议者”升级为“拥有长期身份与真实写权限的持久行动者”，提示词层面的“软约束”在对抗提示词注入（Prompt Injection）和越权操作时显得极其脆弱。企业级部署必须围绕**五个核心安全问题**建立**确定性（Deterministic）治理防线**，确保无论模型在推理中产生什么幻觉或受到何种外部文本诱导，底层基础设施都能硬性兜底。

<figure class="mfig-frame">
  <img src="/images/building-persistent-agents/fig15-governance.avif" alt="持久型 Agent 治理行为五大防线：Agent Registry、身份与委托、网关与白名单、熔断 Kill Switch 与统一审计日志" width="1400" height="910" loading="lazy" />
  <figcaption>图 15：确定性安全治理架构——覆盖资产注册、身份委托、流量与工具网关、紧急熔断及不可篡改审计追踪。</figcaption>
</figure>

这五大治理防线分别是：

1. **有哪些 Agent 在运行？（Agent Registry）**：建立统一的 Agent 注册中心，登记每个持久型 Agent 的负责人、版本、目标范围、所接入的数据源与生命周期状态，消除失控的“影子 Agent”。
2. **它们以谁的身份行动？（Identity & Delegation）**：严格区分服务账号与人类委托身份，确保权限可追溯、可按用户动态收敛。
3. **它们能访问什么资源？（Gateways & Allowlists）**：通过 **LLM Gateway** 统一管控模型路由与敏感内容脱敏，通过 **Tool Gateway** 实施工具级与参数级策略拦截，并配合 **Sandbox 出站白名单**限制网络可达范围。
4. **出事时如何立刻止损？（Circuit Breakers & Kill Switch）**：设置单日 Token 预算、高频调用异常熔断器，以及可一键冻结特定 Agent 或特定 Thread 的全局 **Kill Switch**。
5. **事后如何完整追溯？（Unified Audit Logs & SIEM Export）**：将每一次身份鉴权、网关拦截、工具调用与人工审批记录标准化输出至统一审计日志，并支持实时导出至企业现有 **SIEM** 安全信息与事件管理系统。

### 凭证边界：用户委托凭证 vs. Agent 服务凭证

在权限治理中，最容易引发越权事故的环节是**凭证混用**。系统必须从架构层面硬性隔离两类凭证：

- **用户委托凭证（User-Delegated Credentials）**：通过 OAuth 等标准协议获取，代表特定人类用户的权限边界，仅在对应用户发起交互或明确授权的上下文中临时激活（例如以该用户身份读写其个人邮箱或私有文档）。
- **Agent 服务凭证（Agent Service Credentials）**：属于 Agent 自身的机器身份，用于执行跨用户的公共后台巡检、写入共享知识库或访问团队级基础设施，且必须遵循最小权限原则与独立轮换策略。

<figure class="mfig-frame">
  <img src="/images/building-persistent-agents/fig16-credentials.avif" alt="用户委托凭证与 Agent 服务凭证的严格隔离边界示意图" width="1400" height="788" loading="lazy" />
  <figcaption>图 16：凭证隔离模型——清晰界定用户 OAuth 委托权限与 Agent 自有服务凭证的生效边界，防止越权访问与跨租户泄露。</figcaption>
</figure>

## 结语

构建持久型 Agent 的本质，是将 AI 系统从“一次性脚本”工程化为“长期在线的数字系统”。它要求工程团队跳出单纯调优 Prompt 的局限，在**目标工程与异步调度**、**Harness 上下文与分层记忆**、**耐用 Runtime 与隔离沙箱**、**延迟归因可观测闭环**以及**确定性安全网关**五个维度上协同设计。只有当模型推理能力与这套基础设施严密咬合时，持久型 Agent 才能真正安全、可靠、可持续地交付长期业务价值。

<p class="mfig-source-note"><strong>参考与延伸阅读（Primary Sources）：</strong><a href="https://www.langchain.com/blog/building-persistent-agents" target="_blank" rel="noopener noreferrer">Building Persistent Agents</a>（LangChain Blog 原文） · <a href="https://docs.langchain.com/oss/python/deepagents/overview" target="_blank" rel="noopener noreferrer">Deep Agents Overview</a> · <a href="https://docs.langchain.com/langsmith/agent-server" target="_blank" rel="noopener noreferrer">Agent Server Documentation</a> · <a href="https://docs.langchain.com/langsmith/observability" target="_blank" rel="noopener noreferrer">Observability &amp; Tracing</a> · <a href="https://docs.langchain.com/langsmith/evaluation" target="_blank" rel="noopener noreferrer">Evaluation &amp; Evals</a> · <a href="https://metr.org/" target="_blank" rel="noopener noreferrer">METR</a></p>
