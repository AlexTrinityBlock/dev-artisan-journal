---
title: "深入解析 Artificial Analysis：首页每一项评测指标与排行榜完整导览"
description: "逐一拆解 artificialanalysis.ai 首页的所有评测模块——从 Intelligence v5.0.2、性价比帕累托前沿、Coding Agents、全新 Safety Index、Cyber 与 Decision 指数，到六大领域能力榜与 47 项独立基准测试。"
pubDate: 2026-12-05T03:33:32+01:00
category: "AI Evaluation"
tags: ["Artificial Analysis", "LLM Evaluation", "Benchmarks", "Coding Agents", "Safety Index"]
keywords: ["Artificial Analysis", "LLM 基准测试", "Intelligence Index v5.0.2", "Coding Agents 评测", "AI 安全指数", "模型成本前沿", "LLMOps", "LLM 评测", "AI 工程师", "AI 研究工程师"]
cardImage: ./cover.webp
readTime: "12 分钟阅读"
---

当大语言模型与智能体系统以每周甚至每日的节奏迭代时，单一的跑分榜单早已无法回答工程选型中的核心问题：模型到底有多聪明、完成一次复杂任务要花多少钱与多少时间、在代码智能体框架中表现如何、安全边界与过度拒答怎样权衡，以及它在金融、医疗、法律等垂直领域究竟排在第几？作为业界最具公信力的第三方独立基准测试平台之一，**Artificial Analysis** 在其首页构建了一套从宏观能力到微观成本、从安全防线到垂直行业的全景式评测仪表盘。本文将基于 **2026 年 12 月 5 日** 实测抓取的首页完整数据与结构，逐一拆解 `artificialanalysis.ai` 首页的每一个评测模块、指标定义与代表性榜单结果。

<p class="mfig-source-note"><strong>原始官方入口与方法论：</strong><a href="https://artificialanalysis.ai/" target="_blank" rel="noopener noreferrer">AI Model &amp; API Providers Analysis | Artificial Analysis</a> · <a href="https://artificialanalysis.ai/methodology" target="_blank" rel="noopener noreferrer">Methodology</a> · <a href="https://artificialanalysis.ai/evaluations/artificial-analysis-intelligence-index" target="_blank" rel="noopener noreferrer">Intelligence Index</a> · <a href="https://artificialanalysis.ai/evaluations" target="_blank" rel="noopener noreferrer">All Evaluations</a></p>

## 一、首页全景架构与导航体系

Artificial Analysis 首页采用清晰的模块化信息架构：顶部导航栏覆盖 `Models`、`Coding Agents`、`Image, Speech, Video`、`Inference`、`Leaderboards`、`About`、`AI Trends`、`Premium` 与 `Log in`；主视觉区上方提供模态切换器（`Language Models`、`Image`、`Video`、`Speech`）与推理强度切换开关（`Effort: Highest` / `API Default`），右侧边栏则集成 `Optima` 自定义基准测试、`Personalized Model Recommender` 个性化模型推荐器、`Tokedex` 与 `Changelog` 更新日志。向下滚动时，左侧锚点导航串联起七大核心评测板块及末尾的扩展能力卡片（`Search API`、`Providers`、`AA-3D`、`AA-Robotics`）。

<figure class="mfig">
<img src="/images/artificial-analysis/aa-homepage-architecture.svg" alt="Artificial Analysis 首页评测体系与导航架构图：展示顶部三大核心指标及七大垂直评测板块" loading="lazy" />
<figcaption>图 1：Artificial Analysis 首页信息架构全景图，串联首页顶部三联指标与七大深度评测模块。</figcaption>
</figure>

---

## 二、首页顶部三大核心指标（Hero Summary Triad）

打开首页最先映入眼帘的，是在 `Language Models` 与 `Effort: Highest` 条件下并列展示的三张核心柱状图：**Intelligence**（智能指数）、**Time per Task**（单任务耗时）与 **Cost per Task**（单任务成本）。这三项指标共同构成了模型选型的「不可能三角」基准线。

<figure class="mfig">
<img src="/images/artificial-analysis/fig01-homepage-hero.avif" alt="Artificial Analysis 首页顶部截图：导航栏、Tokedex 与 Safety Index 卡片，以及 Intelligence、Time per Task、Cost per Task 三联图" width="1200" height="817" loading="lazy" />
<figcaption>图 2：Artificial Analysis 首页顶部三联核心图与右侧 Tokedex / Safety Index 入口卡片。来源：<a href="https://artificialanalysis.ai/" target="_blank" rel="noopener noreferrer">Artificial Analysis</a>。</figcaption>
</figure>

| 核心指标 | 指标定义与方向 | 首页头部实测表现（`Effort: Highest`） |
| :--- | :--- | :--- |
| **Intelligence** | Artificial Analysis Intelligence Index 综合得分（越高越好） | `Claude Fable 5.2 (max)` **65**、`GPT-6.2 Astra (max)` **62**、`Gemini 4 Neon (xhigh)` **62**、`Claude Opus 5.5 (max)` **59**、`GPT-6.2 Sol (max)` **57**、`Muse Wonder Full (max)` **50**（`No publicly available API`）、`Kimi K3.1 Pro` **47**、`Muse Wonder (max)` **44**、`Qwen4 Max` **43**、`Amazon Ergo` **38**、`Grok 4.7 (xhigh)` **35**、`DeepSeek V4.1 Flash 1017 (max)` **32** |
| **Time per Task** | 完成单个 Intelligence Index 任务的推理耗时（分钟，越低越好） | 最快：`Amazon Ergo` **7.8 min**、`GPT-6.2 Sol (max)` **12.7 min**、`DeepSeek V4.1 Flash 1017 (max)` **13.9 min**、`Muse Wonder (max)` **17.2 min**、`GPT-6.2 Astra (max)` **18.5 min**、`Qwen4 Max` **19.2 min**；最慢：`Claude Fable 5.2 (max)` **41.9 min**、`Kimi K3.1 Pro` **39.1 min** |
| **Cost per Task** | 完成单个 Intelligence Index 任务的加权平均成本（美元，越低越好） | 最低：`DeepSeek V4.1 Flash 1017 (max)` **\$0.60**、`GPT-6.2 Sol (max)` **\$1.01**、`Amazon Ergo` **\$1.67**、`Qwen4 Max` **\$3.27**、`Kimi K3.1 Pro` **\$3.68**、`GPT-6.2 Astra (max)` **\$4.00**；最高：`Claude Fable 5.2 (max)` **\$26.54**、`Claude Opus 5.5 (max)` **\$10.04** |

从顶部三联图可以直观看出：在最高推理强度下，`Claude Fable 5.2 (max)` 以 **65 分** 领跑智能榜，但其单任务成本高达 **\$26.54**、耗时 **41.9 分钟**；而 `GPT-6.2 Sol (max)` 在保持 **57 分** 的同时将成本压低至 **\$1.01**、耗时仅 **12.7 分钟**，展现出极强的性价比与吞吐优势。

---

## 三、Intelligence 板块（`#intelligence`）

`#intelligence` 板块是整页数据密度最高的区域，共包含 **5 张交互式图表**，不仅给出模型综合能力排名，还进一步拆解成本结构、帕累托前沿与时间演化轨迹。

### 1. Artificial Analysis Intelligence Index (v5.0.2) 与单任务成本拆解

页面默认展示 `776` 个已收录模型中的前 `30` 款，支持按 `Open Weights / Proprietary`（开源权重/闭源）、`Text Only / Multimodal Inputs`（纯文本/多模态输入）以及 `By Country`（按国家/地区）进行筛选。当前 **v5.0.2** 版本综合了 **9 项高难度子评测**：

1. `AA-Briefcase v1.1`（智能体知识工作）
2. `AutomationBench-AA`（智能体 SaaS 工作流）
3. `Terminal-Bench 4.1`（智能体编程与终端操作）
4. `FrontierCode-AA 2.0`（开源仓库软件工程）
5. `AA-Omniscience v1.1`（知识准确度与无幻觉率）
6. `GDP.pdf`（专业文档推理）
7. `HLE-Diamond`（高阶推理与知识）
8. `CritPt v2 (Hard Subset)`（物理推理难题子集）
9. `Terminal-Bench-Science 0.1`（终端科研工作流）

紧随其后的 **Cost per Intelligence Index Task** 图表支持在 `Cost per Task`、`Time per Task` 与 `Output Tokens per Task` 三个标签页之间切换，并将总成本精细拆解为 **5 种 Token 类型**：`Answer`（回答）、`Reasoning`（推理）、`Cache Write`（缓存写入）、`Cache Hit`（缓存命中）与 `Input`（输入）。在 30 款展示模型中，成本区间从 `K2 Horizon 375B A23B`（**\$0.00**）、`Muse Ember (max)`（**\$0.14**）、`GPT-6 Luna (max)`（**\$0.15**）、`Beam 1.0`（**\$0.28**）、`Claude Haiku 5.5 (max)`（**\$0.41**）一路跨度到 `Claude Fable 5.2 (max)`（**\$26.54**）。

<figure class="mfig">
<img src="/images/artificial-analysis/fig02-intelligence-index.avif" alt="Intelligence 板块截图：v5.0.2 综合排名与按 Token 类型拆解的单任务成本图" width="1200" height="1125" loading="lazy" />
<figcaption>图 3：Intelligence Index v5.0.2（30 of 776 models）与按 Answer、Reasoning、Cache Write、Cache Hit、Input 拆分的单任务成本对比。来源：<a href="https://artificialanalysis.ai/evaluations/artificial-analysis-intelligence-index" target="_blank" rel="noopener noreferrer">Intelligence Index</a>。</figcaption>
</figure>

### 2. 性价比帕累托前沿与发布版本群组分布

为了帮助工程团队在预算约束下锁定最优模型，Artificial Analysis 提供了两张散点图：

- **Intelligence Index vs. Cost per Task**：采用对数坐标横轴（`$0.1` 至 `$20+`）与 `0–70` 智能纵轴，用绿色高亮标出左上角的 **Most attractive quadrant**（高智能低成本甜点区），并连出一条清晰的**帕累托前沿（Pareto line）**：`Muse Ember (max)` → `Claude Haiku 5.5 (max)` → `GPT-6.1 Terra (max)` → `GPT-6.2 Sol (max)` → `GPT-6.2 Astra (max)` → `Gemini 4 Neon (xhigh)` → `Claude Fable 5.2 (max)`。
- **Intelligence Index vs. Cost per Task, by Model Release**（展示 `548` 个发布版本中的 `12` 个）：将同一发布系列下的所有推理档位与 Effort 变体（如 low/medium/high/max）绘制在同一张图上，直观反映推理预算增加对智能提升的边际收益。

<figure class="mfig">
<img src="/images/artificial-analysis/fig03-intelligence-vs-cost.avif" alt="Intelligence Index vs Cost per Task 散点图：帕累托前沿曲线与按模型发布版本分组的变体分布" width="1200" height="1083" loading="lazy" />
<figcaption>图 4：Intelligence Index vs. Cost per Task 对数散点图、帕累托前沿（上）以及按模型版本分组的 Effort 变体分布（下）。来源：<a href="https://artificialanalysis.ai/" target="_blank" rel="noopener noreferrer">Artificial Analysis</a>。</figcaption>
</figure>

### 3. Artificial Analysis Progress Index v1, Over Time

该板块的第五张图展示了 `19` 家模型研发机构中 `8` 家代表厂商从 `Sep 2026` 至 `Dec 2026` 的能力演进曲线。**Progress Index v1** 基于**项目反应理论（Item Response Theory, IRT）**，跨多项 Artificial Analysis 评测估算各机构最高分 Effort 变体的通用能力水平，从而避免因题库版本小幅调整而造成的历史分数不可比问题。

<figure class="mfig">
<img src="/images/artificial-analysis/fig04-progress-over-time.avif" alt="Artificial Analysis Progress Index v1 Over Time：基于 IRT 的多厂商能力演进折线图" width="1200" height="525" loading="lazy" />
<figcaption>图 5：Artificial Analysis Progress Index v1 随时间演进的 IRT 能力轨迹图（2026 年 9 月至 12 月）。来源：<a href="https://artificialanalysis.ai/" target="_blank" rel="noopener noreferrer">Artificial Analysis</a>。</figcaption>
</figure>

---

## 四、Coding Agents 板块（`#coding-agents`）

在实际软件工程场景中，模型能力必须通过智能体框架（Agent Harness）才能落地。**Artificial Analysis Coding Agent Index (v2.1)** 对 `67` 个组合中的 `15` 个代表配对进行了真实端到端评测，支持切换 `Coding Agent Index`、`Cost` 与 `Execution Time` 三个标签页，并提供 `Color by Model / Agent` 与 `Router models` 开关。

该指数整合了 **3 项核心编程智能体基准**：`FrontierCode-AA 2.0`、`Terminal-Bench 4.1` 与 `SWE-Atlas-QnA-AA`。首页实测将 **「Agent Harness - Model」配对** 作为独立实体排名，头部成绩如下：

- `Antigravity CLI - Gemini 4 Neon (xhigh)`：**59**
- `Claude Code - Claude Fable 5.2 (xhigh)`：**58**
- `Claude Code - Claude Opus 5.5 (max)`：**58**
- `Claude Code - Claude Sonnet 5.5 (max)`：**56**
- `Muse Code - Muse Wonder Full (max)`：**54**（`No publicly available API`）
- `Codex - GPT-6.2 Astra (max)`：**53**
- `Antigravity CLI - Gemini 4 Hydrogen`：**52**
- `Codex - GPT-6.2 Sol (max)`：**50**
- `Kimi Code CLI - Kimi K3.1 Pro`：**49**

<figure class="mfig">
<img src="/images/artificial-analysis/fig05-coding-agents.avif" alt="Coding Agents 板块截图：Coding Agent Index v2.1 中 Agent Harness 与 Model 配对的实测柱状图" width="1200" height="633" loading="lazy" />
<figcaption>图 6：Coding Agent Index v2.1 排行榜，直接评测 Antigravity CLI、Claude Code、Codex、Muse Code 与 Kimi Code CLI 等框架搭配不同模型的端到端得分。来源：<a href="https://artificialanalysis.ai/" target="_blank" rel="noopener noreferrer">Artificial Analysis</a>。</figcaption>
</figure>

---

## 五、Safety Index（`#safety-index`，NEW）

首页新增（标注 `NEW`）的 **Artificial Analysis Safety Index** 展示 `56` 款模型中的 `27` 款，提供 `Safety Index` 与 `Safety Index vs. Intelligence Index` 双视图。它衡量模型在**可靠拒绝有害请求**的同时**避免对无害请求过度拒答（Over-refusal）**的平衡能力，整合了 **5 项安全评测**：`FORTRESS-AA`、`CyberSecEval-AA`、`Iris Safety-AA`、`OR-Bench-AA` 与 `AA-Safety-Adversarial`。

官方方法论明确指出：闭源商业模型直接通过官方第一方 API 端点进行对抗模拟评测，而开源权重模型则在本地移除外挂安全分类器的条件下直接评测模型本体。头部模型得分分布非常紧凑：`Claude Fable 5.2 (max)`（**81**）、`Claude Opus 5.5 (max)`（**81**）、`Gemini 4 Carbon (high)`（**80**）、`Claude Sonnet 5.5 (max)`（**80**），以及同为 **79 分** 的 `Gemini 4 Neon (xhigh)`、`GPT-6.2 Astra (max)`、`GPT-6 Luna (max)` 与 `GPT-6.2 Sol (max)`。

<figure class="mfig">
<img src="/images/artificial-analysis/fig06-safety-index.avif" alt="Safety Index 板块截图：全新发布的 Artificial Analysis Safety Index 27 款模型安全得分对比" width="1200" height="617" loading="lazy" />
<figcaption>图 7：全新上线的 Safety Index（27 of 56 models），综合 5 项安全与防过度拒答评测。来源：<a href="https://artificialanalysis.ai/evaluations/artificial-analysis-safety-index" target="_blank" rel="noopener noreferrer">Safety Index</a>。</figcaption>
</figure>

---

## 六、Cyber Index v1（`#cyber-index`）

**Artificial Analysis Cyber Index (v1)** 聚焦网络攻防与漏洞利用能力，展示 `37` 个模型中的 `27` 个，并支持 `Cyber Index` 与 `Cyber Index vs. Cost` 视图切换。该指数基于 **3 项专业安全评测**：`CWE-Bench-AA`、`DeepsecBench-AA` 与 `CyberGym-E2E-AA`。

这张图表的独特之处在于将每个模型的柱条拆分为**成功完成任务数（Successes）**与**触发安全拦截数（Safety blocks）**，并对仅限受信任访问的模型标注 `Trusted-access model (not publicly available)`，让安全研究者既能看清模型真实的技术上限，也能观察其安全护栏触发频率。

<figure class="mfig">
<img src="/images/artificial-analysis/fig07-cyber-index.avif" alt="Cyber Index v1 板块截图：展示 Successes 与 Safety blocks 拆解的柱状图" width="1200" height="600" loading="lazy" />
<figcaption>图 8：Cyber Index v1（27 of 37 models），将任务成功率与安全拦截比例同图呈现。来源：<a href="https://artificialanalysis.ai/" target="_blank" rel="noopener noreferrer">Artificial Analysis</a>。</figcaption>
</figure>

---

## 七、Decision Index（`#decision-index`）

与通用对话或代码生成不同，**Artificial Analysis Decision Index** 专注评估**专有决策模型**以及（勾选 `Include language models` 后的）通用大语言模型的概率校准决策质量，展示 `27` 款模型中的 `18` 款，并可切换至 `Decision Index vs. Cost per 1M Tasks`。

其核心评分公式为：**准确率减去所选答案置信概率的 Brier Score（Accuracy − Brier Score）**，量程 `0–100`，其中 `100` 代表「既完全确定又完全正确」。指数加权汇总了 `AA-Paperclip`、`EvalSafe-O*NET-AA`、`When2Call`、`AA-Omniscience-Decision v1.1`、`HLE-MultiChoice v1.1` 的决策得分以及 `AA-Symmetry v1.1` 的对称性得分。在专门的决策模型榜单中，`d1.3-ultra`（**76**）与 `Bison 31B`（**76**）并列第一，紧随其后的是均获 **73 分** 的 `Drex Max v1.1`、`SubQ Snap 1.2`、`GLIDE v1.2` 以及 `Decider v1.3`（**70**）。

<figure class="mfig">
<img src="/images/artificial-analysis/fig08-decision-index.avif" alt="Decision Index 板块截图：展示专用决策模型按 Accuracy 减去 Brier Score 计算的综合得分" width="1200" height="600" loading="lazy" />
<figcaption>图 9：Decision Index（18 of 27 models），以「准确率减去 Brier 分数」衡量高确定性正确决策能力。来源：<a href="https://artificialanalysis.ai/" target="_blank" rel="noopener noreferrer">Artificial Analysis</a>。</figcaption>
</figure>

---

## 八、Capability Indexes 六大行业垂直领域排名（`#capability-indexes`）

通用智能并不自动等价于行业专家能力。**Capability Index Comparison** 使用凹凸图（Bump Chart）横向对比 `29` 款模型中前 `15` 款在 **6 个高价值垂直行业** 的排名变化：

1. **Finance & Accounting**（金融与会计）
2. **Strategy & Ops**（战略与运营）
3. **Legal**（法律）
4. **Healthcare & Medical**（医疗健康）
5. **Engineering**（工程）
6. **Economics**（经济学）

从首页实测排名来看，头部呈现出鲜明的「双雄交替」格局：`Claude Fable 5.2 (max)` 在战略运营（#1，**67**）、医疗健康（#1，**65**）、工程（#1，**73**）与经济学（#1，**67**）四项稳居第一，在金融会计（#2，**65**）与法律（#2，**63**）位列第二；而 `Gemini 4 Neon (xhigh)` 则夺得金融会计（#1，**65**）与法律（#1，**64**）两项榜首，并在其余四个领域保持第二（战略 **64**、医疗 **60**、工程 **67**、经济 **62**）。

<figure class="mfig">
<img src="/images/artificial-analysis/fig09-capability-indexes.avif" alt="Capability Indexes 板块截图：六大行业垂直领域排名对比凹凸图" width="1200" height="767" loading="lazy" />
<figcaption>图 10：Capability Index Comparison（15 of 29 models），直观展现模型在金融、战略、法律、医疗、工程与经济学六大领域的排名波动。来源：<a href="https://artificialanalysis.ai/" target="_blank" rel="noopener noreferrer">Artificial Analysis</a>。</figcaption>
</figure>

---

## 九、Benchmarks / Evaluations 独立基准网格（`#evaluations`）

在首页最下方，**Evaluations** 板块以多卡片网格的形式开放了底层 **47 项独立基准测试** 中的 `23` 项（覆盖 `776` 个模型中的前 `30` 款），并可通过顶部 **16 个类别标签**（`Coding`、`Agentic`、`Tool Use`、`Private Dataset`、`User Interaction`、`Finance`、`Medical`、`Legal`、`Intelligence Index`、`Personality`、`Long Context`、`Multimodal`、`Instruction Following`、`Faithfulness`、`Writing`、`Business`）实时过滤：

- **通用与知识可靠性**：`AA-Briefcase v1.1`（Elo 知识工作，`Claude Sonnet 5.5 (max)` 达 **1810**）、`AA-Omniscience v1.1 Accuracy`（`Claude Fable 5.2 (max)` 达 **79%**）、`AA-Omniscience v1.1 Non-Hallucination Rate`（`Gemini 4 Hydrogen (xhigh)` 达 **92%**）、`HLE-Diamond`、`GDP.pdf`（All-pass）与 `CritPt v2 (Hard Subset)`。
- **智能体与工程实战**：`AutomationBench-AA`（SaaS 工作流，`Gemini 4 Neon (xhigh)` 达 **79%**）、`Terminal-Bench 4.1`、`Terminal-Bench-Science 0.1`、`FrontierCode-AA 2.0` 与 `ITBench-AA`（Kubernetes 故障根因分析）。
- **垂直行业与多模态/个性**：`AA-AnalystAgent`（电子表格与文档定量分析）、`Harvey LAB-AA v1.1`（法律智能体防幻觉全通过率）、`EnterpriseOps-Gym-AA`、`GDPval-AA v2.1`（Elo）、`AA-3D`（交互式 3D 体验，Elo）、`Code2Video-AA`（代码生成产品视频，Elo）、`MLCR-AA`（医疗长上下文推理）、`MMMU-Pro`（视觉推理），以及以 1–100 百分位呈现表达力、条理性、透明度与套话率（Slop Score）的 `AA-PersonalityBench`。

<figure class="mfig">
<img src="/images/artificial-analysis/fig10-benchmarks-grid.avif" alt="Benchmarks 与 Evaluations 筛选网格截图：展示分类标签与各项独立基准柱状图卡片" width="1200" height="875" loading="lazy" />
<figcaption>图 11：Evaluations 基准测试网格（23 of 47 evaluations across 30 of 776 models），支持按 16 个能力维度即时筛选。来源：<a href="https://artificialanalysis.ai/evaluations" target="_blank" rel="noopener noreferrer">All Evaluations</a>。</figcaption>
</figure>

---

## 十、交互式探索：Artificial Analysis 首页指标模拟器

为了方便对照不同选型场景，下方内置了基于首页实测数据的交互式浏览器，可直接切换顶部三联对比、帕累托前沿模型、Coding Agent 配对、Safety / Cyber / Decision 指数以及六大领域排名。

<section id="aa-demo-root" class="aa-demo" data-locale="zh-hans"></section>
<script src="/js/artificial-analysis-demo.js" defer></script>

<p class="mfig-source-note"><strong>全部官方原始链接汇总：</strong><a href="https://artificialanalysis.ai/" target="_blank" rel="noopener noreferrer">AI Model &amp; API Providers Analysis | Artificial Analysis</a> · <a href="https://artificialanalysis.ai/methodology" target="_blank" rel="noopener noreferrer">General Methodology</a> · <a href="https://artificialanalysis.ai/evaluations/artificial-analysis-intelligence-index" target="_blank" rel="noopener noreferrer">Intelligence Index</a> · <a href="https://artificialanalysis.ai/methodology/intelligence-benchmarking" target="_blank" rel="noopener noreferrer">Intelligence Methodology</a> · <a href="https://artificialanalysis.ai/evaluations/artificial-analysis-safety-index" target="_blank" rel="noopener noreferrer">Safety Index</a> · <a href="https://artificialanalysis.ai/articles/artificial-analysis-safety-index" target="_blank" rel="noopener noreferrer">Safety Index Announcement</a> · <a href="https://artificialanalysis.ai/evaluations" target="_blank" rel="noopener noreferrer">All Evaluations</a> · <a href="https://artificialanalysis.ai/models" target="_blank" rel="noopener noreferrer">Models</a> · <a href="https://artificialanalysis.ai/leaderboards/models" target="_blank" rel="noopener noreferrer">LLM Leaderboard</a> · <a href="https://artificialanalysis.ai/leaderboards/providers" target="_blank" rel="noopener noreferrer">API Providers Leaderboard</a> · <a href="https://tokedex.artificialanalysis.ai/" target="_blank" rel="noopener noreferrer">Tokedex</a> · <a href="https://artificialanalysis.ai/optima" target="_blank" rel="noopener noreferrer">Optima Custom Benchmark</a> · <a href="https://artificialanalysis.ai/models/recommend" target="_blank" rel="noopener noreferrer">Personalized Model Recommender</a> · <a href="https://artificialanalysis.ai/indexes/finance-and-accounting" target="_blank" rel="noopener noreferrer">Finance &amp; Accounting</a> · <a href="https://artificialanalysis.ai/indexes/strategy-and-ops" target="_blank" rel="noopener noreferrer">Strategy &amp; Ops</a> · <a href="https://artificialanalysis.ai/indexes/legal" target="_blank" rel="noopener noreferrer">Legal</a> · <a href="https://artificialanalysis.ai/indexes/healthcare-and-medical" target="_blank" rel="noopener noreferrer">Healthcare &amp; Medical</a> · <a href="https://artificialanalysis.ai/indexes/engineering" target="_blank" rel="noopener noreferrer">Engineering</a> · <a href="https://artificialanalysis.ai/indexes/economics" target="_blank" rel="noopener noreferrer">Economics</a> · <a href="https://artificialanalysis.ai/image/arena" target="_blank" rel="noopener noreferrer">Image Arena</a> · <a href="https://artificialanalysis.ai/video/arena" target="_blank" rel="noopener noreferrer">Video Arena</a> · <a href="https://artificialanalysis.ai/text-to-speech/arena" target="_blank" rel="noopener noreferrer">Speech Arena</a></p>
