---
title: "InfoQ 2026 软件架构与设计趋势报告全解析：28 项技术采用阶段与 2025→2026 完整版图变迁"
description: "完整拆解 InfoQ Software Architecture and Design Trends Report - 2026 全部 28 项趋势：Agentic AI 一拆四、Dapr 并入 Durable Execution、AI 软件工厂、MCP／A2A 治理、后量子密码学威胁、主权云策略，以及与 2025 年图表的逐项对比。"
pubDate: 2026-12-26T13:50:00+01:00
category: "Architecture"
tags: ["Software Architecture", "InfoQ Trends", "Agentic AI", "Harness Engineering", "MCP", "Spec-Driven Development", "Durable Execution", "Cloud Sovereignty", "OpenTelemetry"]
keywords: ["InfoQ 2026 软件架构趋势", "InfoQ Software Architecture Trends 2026", "Agentic AI 架构", "Harness Engineering 驾驭工程", "AI Gateways", "持续 AI 评估", "AI 软件工厂", "FINOS CALM 架构即代码", "Model Context Protocol MCP", "Agent2Agent A2A", "Spec-Driven Development 规范驱动开发", "Durable Execution 持久执行", "Dapr", "Context and Knowledge Architecture", "后量子密码学 PQC", "主权云 Sovereign Cloud", "Crossing the Chasm 跨越鸿沟", "OpenTelemetry 晚期多数"]
featured: false
author: "Alex.Hsiao"
readTime: "15 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "InfoQ 2026 软件架构与设计趋势报告文章封面，呈现采用曲线图与年度关键结构转变"
---

# InfoQ 2026 软件架构与设计趋势报告全解析：28 项技术采用阶段与 2025→2026 完整版图变迁

2026 年 12 月 24 日，InfoQ 的六位架构编辑团队——Rafał Gancarz、Thomas Betts、Leela Kumili、Daniel Bryant、Eran Stiller 与 Matt Foster——发布了年度软件架构趋势报告。将 **2026 年趋势图（28 项）**与 **2025 年（29 项）**直接对比，可以看到明确的结构转折：2025 年统包式的 *Agentic AI* 已拆分为四门独立的工程学科，*Dapr* 被并入 *Durable Execution*，11 项成熟或失去动能的条目退场，而 *OpenTelemetry*、*Architecture Decision Records* 与 *Platform Architecture* 则正式进入 *Late Majority（晚期多数）*。本文按采用阶段完整解析全部 28 项趋势，并在首次提及时清楚定义每个专有名词与缩写，同时核查 2025→2026 的完整变化——包括 2026 年正文与 2025 年图表之间的两处细微差异。

<p class="mfig-source-note"><span class="mfig-source-label">原文来源</span> <a href="https://www.infoq.com/articles/architecture-trends-2026/" target="_blank" rel="noopener noreferrer">InfoQ Software Architecture and Design Trends Report - 2026</a> · 对比参考：<a href="https://www.infoq.com/articles/architecture-trends-2025/" target="_blank" rel="noopener noreferrer">InfoQ Software Architecture and Design Trends Report - 2025</a> · 方法论：<a href="https://en.wikipedia.org/wiki/Crossing_the_Chasm" target="_blank" rel="noopener noreferrer">Crossing the Chasm</a>（Geoffrey Moore《跨越鸿沟》）。</p>

---

## 1. 如何阅读趋势图：五大重点结论与“鸿沟”模型

InfoQ 采用改编自 Geoffrey Moore **[Crossing the Chasm](https://en.wikipedia.org/wiki/Crossing_the_Chasm)**（跨越鸿沟）的技术采用曲线，用来区分早期实验性导入与主流企业应用。从左至右分为四个可见阶段：**Innovators（创新者）**（最早期的探索）、**Early Adopters（早期采用者）**（具前瞻性团队在真实生产环境验证）、**Chasm（鸿沟）**（炒作是否能转化为可复制实践的关键断层）、**Early Majority（早期多数）**（务实企业开始规模化导入），以及 **Late Majority（晚期多数）**（已定型、成为业界默认实践的技术）。图表刻意省略最右侧的 *Laggards（落后者）*，将已饱和或退烧的技术直接移出图面。

<figure class="fig">
  <img src="/images/infoq-architecture-trends-2026/official-2026-trends-graph.avif" alt="InfoQ 官方 2026 软件架构与设计趋势图，展示横跨创新者、早期采用者、早期多数与晚期多数的 28 项趋势" width="1200" height="635" loading="lazy" />
  <figcaption>图 1 — 官方 2026 软件架构与设计趋势图（四个采用阶段共 28 项，省略 Laggards）。来源：<a href="https://www.infoq.com/articles/architecture-trends-2026/" target="_blank" rel="noopener noreferrer">InfoQ Software Architecture and Design Trends Report - 2026</a>。</figcaption>
</figure>

进入各阶段细节前，InfoQ 提出 2026 年的**五大核心观察**：

1. **AI 正在重塑整个软件生命周期：** AI 导入不再只是单一功能的实验，而是全面影响软件交付、架构设计与日常运维。
2. **从 RAG 演进到 Harness Engineering：** 智能体 AI（Agentic AI）需要在大语言模型（**LLM**，Large Language Model，基于大量文本与代码训练的基础模型）周围构建越来越复杂的控制逻辑。相对单纯的检索增强生成（**RAG**，Retrieval-Augmented Generation，查询时先检索外部文档再喂给模型生成）已逐步演进为 *Context Engineering（上下文工程）*，近期更进一步发展出 *Harness Engineering（驾驭工程）*。
3. **AI 软件工厂即将改写交付方式：** 自动化且可重复执行的智能体驱动交付管线，承诺带来更高的敏捷性与生产力，同时也迫使团队重新思考需求规范、审查与验证的瓶颈。
4. **AI 与量子计算带来新安全威胁：** AI 加速漏洞挖掘与攻击速度，而量子计算对传统密码学的潜在威胁，迫使组织必须主动强化安全态势。
5. **企业重新评估云战略：** 在地缘政治紧张、隐私与法规合规压力，以及技术自主需求之下，许多企业开始检讨对单一超大规模云厂商的依赖。

<figure class="fig">
  <img src="/images/infoq-architecture-trends-2026/fig01-2026-trends-by-stage.zh-hans.svg" alt="2026 年 InfoQ 全部 28 项软件架构趋势按采用阶段分类：创新者（7 项）、早期采用者（9 项）、早期多数（7 项）、晚期多数（5 项）" width="600" height="1420" loading="lazy" />
  <figcaption>图 2 — 2026 年 InfoQ 趋势图全部 28 项技术的完整索引，按采用阶段分组并标注相对 2025 年的变动状态（新增、拆分、合并、晋升或留任）。</figcaption>
</figure>

---

## 2. Innovators 创新者（7 项 — 鸿沟左侧，最早期阶段）

2026 年 *Innovators* 栏中的所有项目均为**新增**至本区。它们共同指出架构师正在积极发明控制平面、验证回路、安全防御与机器可读的治理格式。

### 2.1 AI Gateways（AI 网关）*（新增）*

**AI Gateway** 是一种出站代理（可视为“反向 API 网关”；**API** 为 Application Programming Interface，应用程序接口），实时拦截并管制 AI 智能体调用 LLM、其他智能体或第三方工具时发出的流量。它将安全检查、成本归因、负载均衡、可观测性，以及**基于载荷的模型路由（payload-based model routing）**集中治理——将较简单的请求导向低成本或开放权重模型，仅将复杂任务交给前沿大模型。

**OpenRouter** 与 **LiteLLM** 等工具在 KubeCon NA 与 QCon SF 上引发高度讨论，团队借此追踪与压低推理成本，并反制 2026 年初出现的 **“tokenmaxxing”**（无节制消耗 token 导致推理账单暴增的现象）。编辑 Daniel Bryant 指出，AI 网关本质上是针对开放权重与前沿模型间路由及成本问题而重新定位的特化 API 网关。延伸阅读：[The Missing Layer in AI Infrastructure: Aggregating Agentic Traffic](https://www.infoq.com/articles/ai-infrastructure-aggregating-agentic-traffic/)。

### 2.2 Harness Engineering（驾驭工程）*（新增 — 自 2025“Agentic AI”拆分）*

**Harness Engineering** 关注的是围绕 LLM 或智能体构建持久的执行环境：上下文组装、智能体记忆、工具编排、验证回路、自动化评估、成本管控与可观测性。它结合了分布式系统工程、SRE（站点可靠性工程）与核心 AI 工程实践。

Daniel Bryant 点出核心的架构取舍：

> “架构师面临的关键挑战，在于区分哪些脚手架只是为了弥补当前模型的限制，哪些能力则是在处理长期的架构议题（如安全性、可靠性与治理）。前者应设计成随模型进步即可轻松移除；后者则应视为一级架构构建块。”

相关主题汇总见 [InfoQ AI Harness Engineering Topic](https://www.infoq.com/ai-harness/)。

### 2.3 Continuous AI Evaluation and Assurance（持续 AI 评估与保障）*（新增 — 自 2025“Agentic AI”拆分）*

在传统软件中，系统行为通常只在代码修改时改变；但在 AI 系统里，更换模型版本、调整提示词、更新检索索引或变更工具定义，即使一行应用代码都没动，也足以改变输出质量。**持续 AI 评估与保障**将测试用例、行为回归检查与线上生产环境反馈直接纳入发布流程。

Eran Stiller 解释它为何仍停留在 *Innovators*：尽管离线评估已相当普遍，但要决定哪些失败必须阻断发布、哪些需要人工审查，以及较高的离线分数是否真能转化为较好的线上结果，这条闭环目前仍未完全解决。InfoQ 引用的代表案例为 Spotify 的多智能体离线评估分享：[Multi-Agent Patterns from Spotify's AI-Powered Advertising Platform](https://www.infoq.com/presentations/spotify-multi-agent-ai-architecture/)。

### 2.4 AI and Quantum Computing Security Threats（AI 与量子计算安全威胁）*（新增）*

此趋势并列两项正在汇聚的密码学与安全风险：

- **AI 驱动的攻击：** 攻击者利用 AI 加速漏洞挖掘与利用程序开发，压缩漏洞披露至实际遭攻击的时间窗，并协助进行密码分析。
- **量子计算威胁与 PQC：** 未来具备密码学能力的量子计算机将威胁 **RSA**（Rivest–Shamir–Adleman）与 **ECC**（Elliptic Curve Cryptography，椭圆曲线密码学）等传统非对称算法。**后量子密码学（PQC，Post-Quantum Cryptography）**推动抗量子算法与*密码学敏捷性*（在不重写应用的前提下平滑替换算法的能力），并防御 **“先收集、后解密”（harvest now, decrypt later）** 攻击——即攻击者现在先截获加密流量，待量子硬件成熟后再解密。

参考资料：[Post-Quantum Cryptography in Spring Boot: Four Patterns You Can Ship This Sprint](https://www.infoq.com/articles/pqc-in-spring-boot/) 与 [InfoQ AI Security Topic](https://www.infoq.com/ai-security/)。

### 2.5 AI Software Factories（Agentic Software Delivery）（AI 软件工厂／智能体软件交付）*（新增）*

InfoQ 明确区分三个层次：

- **AI 辅助开发（AI-assisted development）** 协助工程师更快完成手边工作。
- **智能体软件交付（Agentic software delivery）** 让智能体自行认领工作项、检查代码库、进行修改、运行测试并开启 Pull Request。
- **AI 软件工厂（AI software factory）** 让这条端到端工作流在整个 **SDLC**（软件开发生命周期，涵盖规划、规范、开发、测试、审查、发布到运维）中可重复执行，明确定义输入、权限、必要检查与人工交接点。

生成代码更快并不保证交付更快，瓶颈可能只是移往需求规范定义与变更审查。InfoQ 举出 [AWS Strands Team's open-source Factory Agents (Rust preview)](https://www.infoq.com/news/2026/12/aws-strands-rust-preview/) 作为早期案例。Rafał Gancarz 更直言，AI 软件工厂是“我认为将从根本上改变 IT 行业面貌的关键新兴趋势”，会把 AI 推进至完整 SDLC 并重塑社会技术团队动态。

### 2.6 Sovereign Cloud/Digital Strategy（主权云／数字主权策略）*（新增）*

此项与 [2026 InfoQ Cloud and DevOps Trends Report](https://www.infoq.com/articles/cloud-devops-trends-2026/) 交叉参照。**主权云（Sovereign Cloud）**反映出企业（尤其在欧洲）对地缘政治不确定性、法规要求，以及过度集中于少数全球超大规模云厂商的风险评估。范畴远超单纯的数据驻留，还涵盖运维控制权、加密密钥持有权、对托管服务与 AI 模型的依赖度、混合云架构，以及选择性的**工作负载回迁（workload repatriation）**（出于控制权、合规或成本考量，将部分工作负载从公有云迁回主权云、私有云或混合基础设施）。持续追踪：[InfoQ Cloud Sovereignty Topic](https://www.infoq.com/sovereignty/)。

### 2.7 CALM (Architecture as Code)（CALM 架构即代码）*（新增）*

**CALM（Common Architecture Language Model）**——官方站点为 [FINOS CALM](https://calm.finos.org/)（**FINOS**：Fintech Open Source Foundation，金融科技开源基金会）——是由金融业发起的开源**架构即代码（Architecture as Code）**规范。通过标准化、受版本控制、且同时适合人类与机器阅读的架构定义（搭配 **CLI** 命令行界面与 **IDE** 集成开发环境工具链），团队得以维护与代码同步演进的“活文档”。

机器可读性在 2026 年带来双重价值：一方面简化高度监管行业的合规审查，另一方面能为 AI 编程智能体提供精确的系统边界、架构决策与安全政策上下文。代表案例包括 [Architecture as Code for the Agentic AI Era: Lessons from FINOS CALM](https://www.infoq.com/articles/architecture-as-code-finos-calm/) 与 Morgan Stanley 的 Jim Gough 与 Andreea Niculcea 在 QCon London 的演讲 [APIs for Agents: Rethinking API Programs in the MCP Era](https://www.infoq.com/presentations/mcp-calm-api-architecture/)。

---

## 3. Early Adopters 早期采用者（9 项 — 鸿沟左侧，主流化前哨）

*Early Adopters* 是 2026 年趋势图中项目最多的区段，共有 **9 项**：2 项自 2025 年 *Agentic AI* 拆分而来、2 项新增的协议与开发实践、1 项重构能力（*Durable Execution*）、3 项自 *Innovators* 晋升，以及 1 项留任。

### 3.1 Context and Knowledge Architecture（上下文与知识架构）*（新增 — 自 2025“Agentic AI”拆分）*

*（注：2026 年报告前言将此项称为“Context and Knowledge Engineering”，正式趋势图上则标示为“Context and Knowledge Architecture”。）*

单靠拉大上下文窗口（context window），无法解决数据来源冲突、信息过期或权限错误。**上下文与知识架构**聚焦于智能体在每一步需要知道什么、以及可以信任哪些来源——在组织知识、工具结果与工作记忆之间治理来源可信度（provenance）、新鲜度、权限与保留策略。当实体之间的关联性至关重要时，结构化的**知识图谱（knowledge graphs）**能有效互补向量检索。

Thomas Betts 强调，智能体需要合适的上下文、可复用的技能／工具与结构化知识图谱，而团队在使用 AI 构建软件时同样需要上下文工程能力。延伸阅读：[Systemic Approach to Memory, Knowledge, and Context in Agentic AI Architectures](https://www.infoq.com/articles/agentic-ai-context-memory-knowledge/)、[How Slack Manages Context in Long-Running Multi-Agent Systems](https://www.infoq.com/news/2026/04/slack-agent-context-management/) 与 [InfoQ Context Engineering Topic](https://www.infoq.com/context-engineering/)。

### 3.2 Production Agentic AI Architectures（生产级智能体 AI 架构）*（新增 — 自 2025“Agentic AI”拆分）*

*（前言文字简称为“Production Agent Architectures”。）* 取代去年笼统的 *Agentic AI* 标签，**生产级智能体 AI 架构**聚焦于**受限工作流（bounded workflows）**：明确划分哪些部分由智能体自主决定、哪些控制必须由应用强制执行——例如工具权限、对外不可逆操作前的人工审批，以及可审计的中断／恢复状态。

Eran Stiller 精准划分它与 *Harness Engineering* 的界线：

> “Harness engineering 是赋能智能体的一组能力；Production agent architecture 则关乎这些能力应该部署在哪里、哪些控制必须在模型之外强制执行，以及万一出错时谁该负最终责任。”

企业级规模示例可见 InfoQ 报道：[Uber Builds MCP Gateway to govern access to 800+ servers and 5,000+ AI agent tools](https://www.infoq.com/news/2026/11/uber-mcp-gateway-ai-agents/)。

### 3.3 Agent Interoperability Protocols (MCP, A2A)（智能体互操作协议）*（新增）*

两大开放协议构成 2026 年的智能体互操作基础：

- **MCP（Model Context Protocol）：** 标准化**智能体对工具（agent-to-tool）**与智能体对数据的集成方式。
- **A2A（Agent2Agent）：** 标准化各自独立开发的智能体之间的**协作与任务委派**。

随着基础连接能力趋于成熟，挑战正转向能力发现、身份认证、授权、治理、可扩展性与集中式网关／注册表。Leela Kumili 指出：

> “真正的架构挑战已经不再是如何把 AI 智能体连上工具，而是如何管理数百个智能体与工具彼此发现、建立信任与交互，同时避免制造出另一层紧耦合的集成。”

生态动态见 [InfoQ Model Context Protocol (MCP) Topic](https://www.infoq.com/model-context-protocol/)。

### 3.4 Spec-Driven Development (SDD)（规范驱动开发）*（新增）*

当 AI 编程工具能在数秒内产出代码，真正的交付瓶颈便上移到“定义系统应该做什么”。**规范驱动开发（SDD）**以结构化、受版本控制的产品需求与实现指引取代随性的 *vibe coding*（适合小型应用或原型开发的边写边改模式），避免智能体在缺乏上下文的情况下擅自做出错误的产品决策。

Leela Kumili 总结：“当代码变得很便宜，规范就是工程判断力的所在。规范的质量与周围的验证机制，对结果的影响程度可能不亚于模型的选择。”延伸资料：[InfoQ Spec-Driven Development Topic](https://www.infoq.com/spec-driven-development/) 与 [Spec Driven Development: When Architecture Becomes Executable](https://www.infoq.com/articles/spec-driven-development)。

### 3.5 Durable Execution（持久执行）*（重构 — 并入 2025“Dapr”）*

**持久执行（Durable Execution）**是一种工作流可靠性模式，通过持久化执行状态，让长时间运行的流程能在重启后接续执行、等待外部事件或人工审批时暂停，并在步骤失败时重试而不必从头再来。架构师仍须妥善处理**幂等性（idempotency）**、一致性，以及对外副作用的补偿事务。

InfoQ 将 2025 年的 **Dapr**（Distributed Application Runtime，提供状态管理、发布／订阅与工作流等组件的开源分布式运行时）并入 *Durable Execution*，借此追踪跨实现的架构能力而非单一开源项目。Daniel Bryant 预期持久执行将成为 **IDP**（Internal Developer Platform，内部开发者平台——为产品团队提供标准化自助“黄金路径”的平台层）的核心基础能力。延伸阅读：[Runtime-Agnostic AI Workflows: a Pattern for Production Durability and Fast Eval Iteration](https://www.infoq.com/articles/ai-workflow-pattern/) 与 [InfoQ Durable Execution Topic](https://www.infoq.com/durable-execution/)。

### 3.6 Small Language Models（小语言模型）*（自 2025 Innovators 晋升）*

**小语言模型（SLMs）**指体积更小、延迟更低、推理成本更经济的模型（常为领域微调或开放权重模型），在不需要前沿大模型全方位推理能力的场景下，经常通过 AI 网关与大型 LLM 并存路由。

### 3.7 Green Software（绿色软件）*（自 2025 Innovators 晋升）*

**绿色软件**将能源消耗、硬件效率与碳排强度纳入可度量的架构质量属性，涵盖计算资源精简配置、碳感知调度，以及对 AI 推理能耗的审慎管控。

### 3.8 Cell-Based Architecture（单元式架构）*（留任 Early Adopters）*

**单元式架构（Cell-Based Architecture）**将应用与数据切分为彼此隔离、自给自足的“单元（cell）”，借此限制故障爆炸半径并简化水平扩展。由于运维复杂度较高且适用场景偏特定，采用速度依然缓慢。

### 3.9 Privacy Engineering（隐私工程）*（自 2025 Innovators 晋升）*

**隐私工程**将数据最小化、目的限制、同意追踪、去标识化与法规合规直接嵌入系统设计与自动化管线，在 AI 数据治理与区域主权法规推动下持续升温。

---

## 4. Early Majority 早期多数（7 项 — 鸿沟右侧）

跨越鸿沟进入 *Early Majority*，代表这些模式已从实验性试点转为企业可复制的主流实践。

1. **Micro Frontends（微前端）*（留任）*：** 将单体式 Web 前端界面拆解为可独立开发、测试与部署的子应用区块，由不同产品团队分头维护，适合规模化组织协作，但需留意包体积膨胀与设计系统一致性。
2. **Socio-Technical Architecture（社会技术架构）*（自 2025 Early Adopters 晋升）*：** 将系统架构边界与团队拓扑**共同设计**（呼应康威定律），承认组织沟通结构、责任归属与认知负荷对架构的塑造力不下于技术选型。
3. **Data-Driven Architecture（数据驱动架构）*（自 2025 Early Adopters 晋升）*：** 将分析与运营数据流、数据契约及质量保证视为一级架构元素，而非系统建成后才补上的附属工程。
4. **Edge Computing（边缘计算）*（自 2025 Early Adopters 晋升）*：** 将计算、数据过滤、缓存与轻量推理推向更贴近用户或物理设备的端点，以降低延迟、节省回传带宽并强化间歇性连接下的韧性。
5. **Retrieval-Augmented Generation (RAG)（检索增强生成）*（自 2025 Early Adopters 晋升）*：** 通过在查询当下检索外部文档与企业知识片段来锚定 LLM 回复，无须重新训练模型权重即可降低幻觉并纳入最新信息。
6. **AI-Assisted Development（AI 辅助开发）*（图表留任 — 见下方一致性注记）*：** 将 AI 编程助手集成进 IDE 与代码审查流程，加速起草、重构、测试编写与代码库理解。
7. **Modular Monolith（模块化单体）*（留任）*：** 在单一可部署单元内维持严格边界与清晰接口的模块划分，兼顾领域分离与开发速度，避免过早拆分为微服务而背负分布式系统税。

---

## 5. Late Majority 晚期多数（5 项 — 成熟主流）

位于 *Late Majority* 的技术已广为人知，属于业界普遍采纳的默认实践。

1. **Architecture Decision Records（架构决策记录）*（自 2025 Early Majority 晋升）*：** **ADR** 是精简且受版本控制的记录文件，记载关键架构决策的背景、评估过的替代方案与权衡结果——如今不仅服务人类团队，也成为 AI 智能体极具价值的长期上下文。
2. **GraphQL *（留任）*：** 具备强类型 Schema 的 API 查询语言与运行时，让客户端能在单次往返中精准获取所需嵌套数据，在数据聚合层与前端 API 层已趋于稳定。
3. **Large Language Models（大语言模型）*（图表留任 — 见下方一致性注记）*：** **LLM** 已从前沿研究演变为软件产品中随处可见的标准基础设施组件。
4. **OpenTelemetry *（自 2025 Early Majority 晋升）*：** 常简称 **OTel**，是 **CNCF**（Cloud Native Computing Foundation，云原生计算基金会）旗下厂商中立的可观测性开放标准，统一分布式追踪（traces）、指标（metrics）与日志（logs）的埋点与导出，已成为云原生与 AI 技术栈的默认基底。
5. **Platform Architecture（平台架构）*（自 2025 Early Majority 晋升）*：** 设计可复用的内部平台层与自助式黄金路径，标准化安全、可靠性与部署流程，同时降低产品研发团队的认知负荷。

---

## 6. 年度对比：2025（29 项）vs. 2026（28 项）完整变迁

并排检视官方 2025 年与 2026 年趋势图，可以清楚看见架构词汇的演进脉络：宽泛的热词拆解成可落地的子学科、单一项目名称抽象为架构模式，而成熟或失去热度的条目则逐步退场。

<figure class="fig">
  <img src="/images/infoq-architecture-trends-2026/official-2025-trends-graph.avif" alt="InfoQ 官方 2025 软件架构与设计趋势图，展示四个采用阶段共 29 项趋势供年度对比" width="1280" height="678" loading="lazy" />
  <figcaption>图 3 — 官方 2025 软件架构与设计趋势图（共 29 项），用于与 2026 年图表直接比对验证。来源：<a href="https://www.infoq.com/articles/architecture-trends-2026/" target="_blank" rel="noopener noreferrer">InfoQ Software Architecture and Design Trends Report - 2026</a>。</figcaption>
</figure>

<figure class="fig">
  <img src="/images/infoq-architecture-trends-2026/fig02-2025-vs-2026-shifts.zh-hans.svg" alt="2025 至 2026 InfoQ 架构趋势结构变迁图：Agentic AI 一拆四、Dapr 并入 Durable Execution、10 项晋升与 11 项移除或未再出现" width="600" height="1090" loading="lazy" />
  <figcaption>图 4 — 2025（29 项）与 2026（28 项）InfoQ 趋势图之间的结构转变对照：拆分、合并、晋升、退场与未在正文提及的消失项目。</figcaption>
</figure>

### 2025 → 2026 完整变动清单

| 变动类型 | 数量 | 项目 |
| :--- | :---: | :--- |
| **Agentic AI 一拆四** | 1 → 4 | *Agentic AI*（2025 Innovators）拆分为 **Harness Engineering**（Innovators）、**Continuous AI Evaluation and Assurance**（Innovators）、**Context and Knowledge Architecture**（Early Adopters）与 **Production Agentic AI Architectures**（Early Adopters） |
| **合并／重构** | 1 → 1 | **Dapr**（2025 Early Adopters）并入 **Durable Execution**（2026 Early Adopters） |
| **新增独立项（Innovators）** | 5 | AI Gateways；AI and Quantum Computing Security Threats；AI Software Factories (Agentic Software Delivery)；Sovereign Cloud/Digital Strategy；CALM (Architecture as Code) |
| **新增独立项（Early Adopters）** | 2 | Agent Interoperability Protocols (MCP, A2A)；Spec-Driven Development (SDD) |
| **晋升：Innovators → Early Adopters** | 3 | Small Language Models；Green Software；Privacy Engineering |
| **晋升：Early Adopters → Early Majority** | 4 | Socio-Technical Architecture；Data-Driven Architecture；Edge Computing；Retrieval-Augmented Generation (RAG) |
| **晋升：Early Majority → Late Majority** | 3 | Architecture Decision Records；OpenTelemetry；Platform Architecture |
| **移除（已饱和／移入 Laggards）** | 5 | Functional programming；Serverless；Reactive programming；HTTP/2 and gRPC；Event sourcing |
| **剔除（缺乏足够关注度）** | 3 | dApps *（原 Innovators）*；WebAssembly *（原 Early Adopters）*；AsyncAPI——2026 原文误拼为 *"AsynchAPI"* *（原 Early Adopters）* |
| **2026 图表消失但原文未提及** | 3 | **HTTP/3** *（2025 Innovators）*；**Actor model** *（2025 Late Majority）*；**Service mesh** *（2025 Late Majority）* |
| **原地留任** | 6 | Cell-Based Architecture（EA）；Micro Frontends（EM）；Modular Monolith（EM）；AI-Assisted Development（EM\*）；GraphQL（LM）；Large Language Models（LM\*） |

*阶段与协议简称说明：**EA** = Early Adopters（早期采用者）、**EM** = Early Majority（早期多数）、**LM** = Late Majority（晚期多数）；**gRPC** = Google Remote Procedure Call 框架（常搭配 **HTTP/2**）；**HTTP/3** = 基于 QUIC 的第三代 HTTP 协议；**dApps** = 去中心化应用（decentralized applications）。*

### 图表与正文一致性注记

直接将 2026 年报告正文与 2025 年官方图表交叉核对，可发现 InfoQ 原文中有 **两处细微的自相矛盾**：

1. **`AI-Assisted Development`** 在 2025 年官方图表上早已位于 *Early Majority*，但 2026 年正文仍将其列于“移往 Early Majority”的描述中。
2. **`Large Language Models`** 在 2025 年官方图表上早已位于 *Late Majority*，但 2026 年正文同时在“留任”与“移动”段落提及它。
3. 此外，2025 年图表上的 **HTTP/3**（Innovators）、**Actor model**（Late Majority）与 **Service mesh**（Late Majority）三项在 2026 年图表上消失，原文并未明确列于移除清单，合计共有 **11 项** 退出（5 项饱和 + 3 项关注度不足 + 3 项未提及）。

---

## 7. 给架构师与工程团队的实践建议

如果正着手规划 2027 年的架构蓝图，这份报告给出三个相当务实的方向：

- **在规模化导入智能体前，先标准化“无聊但可靠的控制平面”：** 及早导入 AI 网关、OpenTelemetry 观测埋点、ADR 记录与明确的 MCP／A2A 权限边界。即使底层模型每季更换，这些基础设施依然具备长期价值。
- **明确区隔暂时性脚手架与永久性架构：** 采纳 Daniel Bryant 对 Harness Engineering 的判断原则——把针对当前模型缺陷的提示词补丁与胶水代码隔离在可替换的边界后方，同时把真正的工程投资放在持久执行、数据来源治理、安全与评估回路上。
- **把严谨度前移到规范与活架构文档：** 无论采用轻量化的 SDD 检查清单，还是正式的 FINOS CALM 架构定义，清晰的规范与机器可读的系统边界，都能同时帮助人类审查者与编程智能体将更快的产码速度转化为安全可靠的交付。

<p class="mfig-source-note"><span class="mfig-source-label">已验证原文来源清单</span> <a href="https://www.infoq.com/articles/architecture-trends-2026/" target="_blank" rel="noopener noreferrer">InfoQ Software Architecture and Design Trends Report - 2026</a> · <a href="https://www.infoq.com/articles/architecture-trends-2025/" target="_blank" rel="noopener noreferrer">InfoQ Software Architecture and Design Trends Report - 2025</a> · <a href="https://www.infoq.com/articles/ai-infrastructure-aggregating-agentic-traffic/" target="_blank" rel="noopener noreferrer">The Missing Layer in AI Infrastructure: Aggregating Agentic Traffic</a> · <a href="https://www.infoq.com/ai-harness/" target="_blank" rel="noopener noreferrer">InfoQ AI Harness Engineering Topic</a> · <a href="https://www.infoq.com/presentations/spotify-multi-agent-ai-architecture/" target="_blank" rel="noopener noreferrer">Multi-Agent Patterns from Spotify's AI-Powered Advertising Platform</a> · <a href="https://www.infoq.com/articles/pqc-in-spring-boot/" target="_blank" rel="noopener noreferrer">Post-Quantum Cryptography in Spring Boot: Four Patterns You Can Ship This Sprint</a> · <a href="https://www.infoq.com/ai-security/" target="_blank" rel="noopener noreferrer">InfoQ AI Security Topic</a> · <a href="https://www.infoq.com/news/2026/12/aws-strands-rust-preview/" target="_blank" rel="noopener noreferrer">AWS Strands Team's open-source Factory Agents (Rust preview)</a> · <a href="https://www.infoq.com/articles/cloud-devops-trends-2026/" target="_blank" rel="noopener noreferrer">2026 InfoQ Cloud and DevOps Trends Report</a> · <a href="https://www.infoq.com/sovereignty/" target="_blank" rel="noopener noreferrer">InfoQ Cloud Sovereignty Topic</a> · <a href="https://calm.finos.org/" target="_blank" rel="noopener noreferrer">FINOS CALM Official Site</a> · <a href="https://www.infoq.com/articles/architecture-as-code-finos-calm/" target="_blank" rel="noopener noreferrer">Architecture as Code for the Agentic AI Era: Lessons from FINOS CALM</a> · <a href="https://www.infoq.com/presentations/mcp-calm-api-architecture/" target="_blank" rel="noopener noreferrer">APIs for Agents: Rethinking API Programs in the MCP Era (Morgan Stanley)</a> · <a href="https://www.infoq.com/articles/agentic-ai-context-memory-knowledge/" target="_blank" rel="noopener noreferrer">Systemic Approach to Memory, Knowledge, and Context in Agentic AI Architectures</a> · <a href="https://www.infoq.com/news/2026/04/slack-agent-context-management/" target="_blank" rel="noopener noreferrer">How Slack Manages Context in Long-Running Multi-Agent Systems</a> · <a href="https://www.infoq.com/context-engineering/" target="_blank" rel="noopener noreferrer">InfoQ Context Engineering Topic</a> · <a href="https://www.infoq.com/news/2026/11/uber-mcp-gateway-ai-agents/" target="_blank" rel="noopener noreferrer">Uber Builds MCP Gateway to govern access to 800+ servers and 5,000+ AI agent tools</a> · <a href="https://www.infoq.com/model-context-protocol/" target="_blank" rel="noopener noreferrer">InfoQ Model Context Protocol (MCP) Topic</a> · <a href="https://www.infoq.com/spec-driven-development/" target="_blank" rel="noopener noreferrer">InfoQ Spec-Driven Development Topic</a> · <a href="https://www.infoq.com/articles/spec-driven-development" target="_blank" rel="noopener noreferrer">Spec Driven Development: When Architecture Becomes Executable</a> · <a href="https://www.infoq.com/articles/ai-workflow-pattern/" target="_blank" rel="noopener noreferrer">Runtime-Agnostic AI Workflows: a Pattern for Production Durability and Fast Eval Iteration</a> · <a href="https://www.infoq.com/durable-execution/" target="_blank" rel="noopener noreferrer">InfoQ Durable Execution Topic</a> · <a href="https://en.wikipedia.org/wiki/Crossing_the_Chasm" target="_blank" rel="noopener noreferrer">Crossing the Chasm (Wikipedia)</a></p>
