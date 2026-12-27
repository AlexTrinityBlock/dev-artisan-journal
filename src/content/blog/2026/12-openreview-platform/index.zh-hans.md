---
title: "OpenReview 完整解析：平台架构、同行评审流程、API v2 数据模型与开源生态指南"
description: "从 2013 年 UMass Amherst 起源与七大开放科学支柱出发，深入解析 OpenReview 的 874 个顶级会议宿主群组、五阶段评审工作流程、六大 API v2 数据对象、全部 12 个官方 GitHub 仓库、openreview-py 实战示例与完整术语词汇表。"
pubDate: 2026-12-27T07:00:00+01:00
category: "AI"
tags: ["OpenReview", "Peer Review", "Academic Publishing", "Open Science", "API"]
keywords: ["OpenReview", "openreview-py", "OpenReview API v2", "api2.openreview.net", "开放同行评审", "open peer review", "ICLR", "NeurIPS", "ICML", "TMLR", "学术出版", "双盲评审", "meta-review", "rebuttal", "openreview-mcp", "AGPL-3.0", "MIT license", "openreview-expertise", "openreview-web", "Andrew McCallum", "UMass Amherst IESL"]
cardImage: "./cover.webp"
cardImageAlt: "OpenReview 平台总览封面，呈现官方论文讨论区界面与开放同行评审流程架构"
readTime: "15 分钟阅读"
featured: false
author: "Alex.Hsiao"
---

# OpenReview 完整解析：平台架构、同行评审流程、API v2 数据模型与开源生态指南

只要你长期关注现代机器学习、计算机视觉、自然语言处理或机器人领域的顶尖研究，**OpenReview** 几乎就是阅读论文“真实诞生过程”的核心入口——这里不仅有排版精美的最终版 PDF（camera-ready PDF），还完整记录审稿人的犀利提问、作者的答辩（**rebuttal**）、补充实验的修订版本，以及领域主席汇总评审共识后撰写的最终总评（**meta-review**）。作为一套开源、API 优先的学术出版与同行评审基础设施，OpenReview 已从 2013 年的研讨会原型成长为支撑 **874 个顶级会议／期刊宿主群组（host groups）** 的关键骨干（实时查询 **API v2** **RESTful JSON** 端点 `api2.openreview.net/groups?id=host`）。本文将从研究与工程双视角，完整拆解它的起源与治理、七大开放科学支柱、各旗舰会议的开放政策差异、五阶段评审工作流程、六大 API v2 数据对象、全部 12 个官方 GitHub 仓库、`openreview-py` 实战代码示例，以及完整的学术与平台术语对照表。

<p class="mfig-source-note"><strong>原始资料来源（Primary Sources）：</strong> 官方平台：<a href="https://openreview.net/" target="_blank" rel="noopener noreferrer">OpenReview.net</a> · 使命与团队：<a href="https://openreview.net/about" target="_blank" rel="noopener noreferrer">OpenReview About &amp; Mission</a> · 开源组织：<a href="https://github.com/openreview" target="_blank" rel="noopener noreferrer">OpenReview GitHub</a>。</p>

## 1. 平台使命、历史起源与七大支柱

OpenReview 的官方核心理念是 *“promoting openness in scientific communication, particularly the peer review process”*（促进科学传播，尤其是同行评审流程的开放性）。不同于传统封闭式编辑系统——审稿意见往往消失在私人邮件往来中——OpenReview 将每一篇投稿、每一则评审报告、每一条讨论留言、每一次决定与版本修订，都建模为具有权限控制与完整版本记录的结构化图（graph）对象。

### 历史起源与非营利治理

- **学术起点（2013）：** OpenReview 诞生于美国马萨诸塞大学阿默斯特分校（**UMass Amherst**）的 **IESL**（Information Extraction and Synthesis Laboratory，信息抽取与合成实验室），由 **Andrew McCallum** 教授团队主导。其核心设计首次发表于 **ICML 2013 Peer Review Workshop** 论文 [OpenReview: An Open Peer Review System](https://openreview.net/forum?id=xf0zSBd2iufMg)（讨论区 ID：`xf0zSBd2iufMg`）。
- **超过十年的开源演进：** 官方 [OpenReview GitHub 组织](https://github.com/openreview)创建于 **2013 年 6 月 16 日**（`2013-06-16`），积累了十余年的持续工程开发。
- **非营利架构与多元资金：** OpenReview 采用任务导向的非营利运作模式，结合 **CS&S**（Code for Science & Society）等财政托管与治理架构，并通过 **OpenReview Foundation** 及多元赞助维持运营。根据 [OpenReview Sponsors](https://openreview.net/sponsors) 页面，其资金来源涵盖大型基金会（如陈扎克伯格倡议 **CZI**、阿尔弗雷德·P·斯隆基金会 Alfred P. Sloan Foundation）以及各大会议与机构赞助。

### OpenReview 七大开放科学支柱

平台将核心能力归纳为七个彼此串联的**开放科学（open science）**支柱，目标是让研究成果、数据与评审流程更加透明且可重用：

| 支柱名称 | 实务上的核心功能 |
| :--- | :--- |
| **1. Open Peer Review（开放同行评审）** | 支持高度可配置的评审透明度——从完全公开的具名评审，到评审期间维持**双盲（double-blind）**、结果公布后再公开意见 |
| **2. Open Publishing（开放出版）** | 永久且可引用地托管会议论文、工作坊稿件、滚动式期刊（如 **TMLR**）与定稿 PDF，兼容 **DOI**（数字对象标识符）与 **CC BY 4.0**（知识共享署名 4.0）许可 |
| **3. Open Discussion（开放讨论）** | 结构化的论文讨论串（forum），让作者、指定审稿人、领域主席，以及（依会议规定）一般社区公开交流与答辩 |
| **4. Open Directory（开放学者名录）** | 持久性的研究者档案（**Profile**），串联所属机构、发表历程、**ORCID**（开放研究者与贡献者标识符）与 **DBLP** 计算机科学书目记录 |
| **5. Open Recommendations（开放推荐与配对）** | 通过 `openreview-expertise` 与 `openreview-matcher` 进行专业领域建模与匹配度（affinity）计算，降低随机指派造成的评审质量落差 |
| **6. Open API（开放应用程序接口）** | 提供 API v2（`api2.openreview.net`）**REST**（Representational State Transfer，表述性状态转移）接口并返回结构化 **JSON**（JavaScript Object Notation）数据，方便会议系统自动化、研究分析与外部工具整合 |
| **7. Open Source（开放源代码）** | 于 `openreview` GitHub 组织公开客户端库、前端界面、专业度模型、验证工具与 **MCP**（Model Context Protocol，模型上下文协议）服务器实现 |

<figure class="mfig"><img src="/images/openreview-platform/fig01-paper-forum.avif" alt="OpenReview 桌面版 TMLR 论文讨论区界面截图，显示论文标题、作者、摘要、PDF 下载与结构化同行评审讨论串" width="1200" height="675" loading="lazy" /><figcaption>图 1：OpenReview 桌面版论文讨论区（<strong>TMLR</strong> — Transactions on Machine Learning Research），集中呈现论文元数据、PDF 链接与分层评审讨论记录。来源：<a href="https://openreview.net/group?id=TMLR" target="_blank" rel="noopener noreferrer">OpenReview TMLR</a>。</figcaption></figure>

## 2. 平台规模、旗舰会议与开放政策差异

直接查询实时 API v2 宿主群组清单（`https://api2.openreview.net/groups?id=host`），目前共有 **874 个顶级会议／期刊宿主群组**，涵盖顶尖 AI 会议、滚动式期刊、专题工作坊与大学研讨课。必须特别注意的是：**OpenReview 并不会强制所有会议采用同一种公开政策**，而是由各会议自行设定匿名层级、可见权限与公开时机。

### 托管于 OpenReview 的旗舰会议与期刊

| 会议／期刊 | 全名与领域 | 常见开放与匿名模式 | 规模参考（社区背景数据）* |
| :--- | :--- | :--- | :--- |
| **[ICLR](https://openreview.net/group?id=ICLR.cc)** | International Conference on Learning Representations（深度学习） | **全面开放同行评审：** 所有投稿、审稿意见、答辩与最终决定皆公开（含被拒或撤稿论文）；审稿人维持匿名 | ICLR 2024：约 7,300 篇投稿（录用率约 31%）；ICLR 2025：8,500+ 篇投稿 |
| **[NeurIPS](https://openreview.net/group?id=NeurIPS.cc)** | Neural Information Processing Systems（机器学习／AI） | **选择性开放：** 采用双盲评审；录用论文与其审稿意见公开，被拒论文默认保密（除非作者选择公开） | NeurIPS 2024：约 15,671 篇投稿（录用率约 25.8%） |
| **[ICML](https://openreview.net/group?id=ICML.cc)** | International Conference on Machine Learning（机器学习） | **选择性开放：** 采用双盲评审；录用论文与其审稿意见公开（并依年度规则管理修订版可见性） | ICML 2024：9,653 篇投稿（录用率约 30.5%） |
| **[TMLR](https://openreview.net/group?id=TMLR)** | Transactions on Machine Learning Research（滚动式期刊） | **全年开放滚动评审：** 投稿、评审报告与行动编辑（Action Editor）决定全公开；强调技术严谨度而非话题热度 | 全年滚动式投稿，无单一截稿日 |
| **AAAI** | Association for the Advancement of Artificial Intelligence | 采用 OpenReview 进行双盲评审与会议工作流程管理 | 大型多轨道综合 AI 会议 |
| **ACL / NAACL / EMNLP** | **ACL**（计算语言学协会）、**NAACL**（ACL 北美分会）与 **EMNLP**（自然语言处理经验方法）等 NLP 旗舰会议 | 依年度用于主轨、工作坊与／或 ARR（ACL Rolling Review）流程整合 | 每年数千篇 NLP 论文投稿 |
| **CVPR** | Conference on Computer Vision and Pattern Recognition | 部分专轨、工作坊与评审工具链托管于 OpenReview 生态 | 计算机视觉领域旗舰会议 |
| **CoRL** | Conference on Robot Learning（机器人学习） | **开放同行评审：** 公开评审报告、答辩与最终决定 | 机器人学习代表性会议 |
| **COLM** | Conference on Language Modeling（语言模型） | **开放同行评审：** 专注语言模型研究并提供公开讨论区 | 快速成长的 LLM 领域会议 |
| **RSS** | Robotics: Science and Systems（机器人理论与系统） | 双盲／依会议设定之同行评审流程 | 机器人学核心理论与系统会议 |
| **KDD** | Knowledge Discovery and Data Mining（数据挖掘） | 多轨道数据挖掘会议流程管理 | 数据科学与挖掘旗舰会议 |
| **UAI** | Uncertainty in Artificial Intelligence（AI 不确定性） | 概率机器学习与因果推断会议，采用 OpenReview 托管 | 机器学习理论与统计核心会议 |
| **AISTATS** | Artificial Intelligence and Statistics（AI 与统计） | 统计机器学习会议，使用 OpenReview 进行投稿与评审管理 | AI 与统计交叉领域核心会议 |

*\*社区背景数据说明：上表列出之 ICLR 2024/2025、NeurIPS 2024 与 ICML 2024 投稿量与录用率为学界广泛引用的**背景统计数字**，用来呈现平台承载规模，并非 API v2 的实时动态计数。特定年度的精确数字请以 [OpenReview Venues](https://openreview.net/venues) 的该届官方页面为准。*

<figure class="mfig"><img src="/images/openreview-platform/fig02-mobile-forum.avif" alt="OpenReview 手机版响应式论文讨论区界面截图，呈现精简排版、操作按钮与垂直评审讨论串" width="430" height="932" loading="lazy" /><figcaption>图 2：OpenReview 论文讨论区的移动端响应式排版，展示论文元数据、PDF 按钮与嵌套评审讨论串如何在窄屏幕上维持可读性。来源：<a href="https://openreview.net/" target="_blank" rel="noopener noreferrer">OpenReview.net</a>。</figcaption></figure>

### 为何不同会议的开放政策差异这么大？

许多初学者误以为“只要论文放在 OpenReview，就一定看得到所有被拒稿件的审稿意见”。事实上，**公开范围完全由各会议自行决定**：

- **全面透明模式（例如 ICLR、TMLR、CoRL）：** 即便论文最终被拒或撤稿，只要过了会议规定的公开时点，原本的投稿与审稿意见、**meta-review** 仍会保留在公开讨论区。这种设计能降低未修正瑕疵就重复转投的现象，也让整个评审档案成为研究社区的教材。
- **仅公开录用论文模式（例如 NeurIPS、ICML）：** 评审期间维持严格的**双盲**保密；结果公布后，录用论文及其审稿意见会公开，而被拒论文通常默认维持不公开，以保护作者后续改投其他会议的隐私。

## 3. 会议五阶段同行评审工作流程

每一个大型会议入口背后，其实都是一套由**程序主席（PC, Program Chair）**、**资深领域主席（SAC, Senior Area Chair）**、**领域主席（AC, Area Chair）**、**审稿人（Reviewers）**与**作者（Authors）**共同协作的状态机。面对动辄 7,000 到 15,000+ 篇的投稿与约半年的紧凑时程，OpenReview 通过以下五个阶段自动化权限管控、利益冲突过滤与截止时间闸门。

<figure class="mfig"><img src="/images/openreview-platform/fig03-review-workflow.svg" alt="单色五阶段 OpenReview 会议同行评审工作流程图：投稿与利益冲突过滤、专业度计算与竞标、独立同行评审、作者答辩与讨论、总评与最终决定" width="840" height="300" loading="lazy" /><figcaption>图 3：OpenReview 五阶段会议同行评审工作流程——从双盲投稿与利益冲突（COI）排除，到专业度配对与竞标、结构化评审、作者答辩，以及最终总评与录用决定。制图：Dev Artisan Journal。</figcaption></figure>

1. **投稿与利益冲突（COI）过滤：** 作者上传 PDF、摘要与补充材料，并确认个人 **Profile** 信息。系统会自动比对**利益冲突（COI, Conflict of Interest）**——包含相同机构域名邮箱、近期合著记录（来自 DBLP / OpenReview 档案）以及主动申报的师生或合作关系——确保有冲突的审稿人绝对无法看到或评审该篇论文。
2. **专业度建模、匹配分数与竞标（Bidding）：** 系统通过 `openreview-expertise` 计算**匹配分数（affinity score）**，以文本表征与关键词衡量论文主题与审稿人过去发表的契合度。接着审稿人进行**竞标（bidding）**（标记 *非常想审*、*愿意审* 或 *不愿审*），最后由 `openreview-matcher` 在满足审稿负载上限、多样性规则与零 COI 的前提下，解出最优化配对。
3. **独立同行评审：** 指定审稿人依会议表单撰写结构化报告，涵盖论文摘要、优缺点、提问、严谨度（soundness）、表达清晰度、贡献度、总分与信心分数（confidence）。在**双盲**规则下，审稿人看不到作者身份，作者与大众也看不到审稿人姓名。
4. **作者答辩（Rebuttal）与互动讨论：** 作者阅读初审意见后提交 **rebuttal**，澄清误解、补充额外实验（ablation study），并在会议允许时更新修订版 PDF。审稿人与 AC 接着于讨论串交流，并视新证据调整评分。
5. **总评（Meta-review）、校准与最终决定：** 由 **AC** 汇总各份评审报告与答辩证据撰写 **meta-review**，提出录用（Oral / Spotlight / Poster）或拒稿建议。随后由 **SAC** 与 **PC** 跨轨道校准评审尺度，最后发布结果通知与定稿 PDF。

## 4. API v2 六大核心数据对象模型

OpenReview 之所以能同时支持 20 篇论文的小型工作坊与 15,000 篇规模的顶尖 AI 会议，而不必为每个会议写死独立的数据表，关键在于 **API v2（`https://api2.openreview.net`）** 抽象出的**六大图数据对象（6-object data model）**。

<figure class="mfig"><img src="/images/openreview-platform/fig04-api-v2-data-model.svg" alt="单色 OpenReview API v2 六大核心数据对象架构图，展示 Groups、Invitations、Notes、Edits、Edges 与 Profiles 之间的关联" width="840" height="310" loading="lazy" /><figcaption>图 4：OpenReview API v2（<code>api2.openreview.net</code>）六大核心数据对象：Groups（角色与权限容器）、Invitations（表单结构与规则）、Notes（论文与评论）、Edits（版本审计记录）、Edges（指派与分数连线）与 Profiles（研究者身份）。制图：Dev Artisan Journal。</figcaption></figure>

| API v2 对象 | 在数据图中的角色 | 实际会议情境示例 |
| :--- | :--- | :--- |
| **`Note`** | 核心内容文件，内含结构化 JSON `content` 字段以及 `readers`、`writers`、`signatures` 权限管控 | 一篇投稿论文、一份正式评审报告、一则答辩留言、一份 meta-review 或录用决定 |
| **`Invitation`** | 定义*谁*可以在*什么时间*创建或修改对象，并强制规定必须符合的 JSON 字段结构（schema） | `ICLR.cc/2025/Conference/-/Submission` 或 `.../Submission123/-/Official_Review` |
| **`Group`** | 层级式的身份与权限群组容器，记录 `members`、`readers`、`writers` 与 `signatories` | `ICLR.cc/2025/Conference/Reviewers`、`.../Submission123/Authors`，以及拥有 874 个成员的顶级 `host` 群组 |
| **`Edge`** | 具类型、权重与方向的关联边，将 `head`（例如论文 ID）连到 `tail`（例如审稿人 ID），而不必反复修改 `Note` 本体 | 审稿人的 `Affinity_Score`（`weight: 0.87`）、`Bid`（`label: "Very High"`）或 `Conflict` |
| **`Edit`** | 仅可追加（append-only）的修订历史记录，完整保存对 `Note`、`Group` 或 `Invitation` 的每一次变更以供审计 | 答辩期间上传新版 PDF，或在阅读作者回复后更新评审分数 |
| **`Profile`** | 研究者的唯一身份识别（如 `~First_Last1`），存储已验证邮箱、姓名、机构、经历、ORCID 与 DBLP 链接 | 提供 `openreview-expertise` 抓取过去发表论文来计算审稿匹配度 |

## 5. 官方 GitHub 开源生态（全部 12 个仓库）

在 [OpenReview GitHub 组织](https://github.com/openreview)底下的每一个公开仓库都负责出版、配对或开发工具链中的特定环节。以下是通过 GitHub API 实时验证的**全部 12 个官方仓库**完整清单：

| 仓库名称 | Stars | 主要语言 | 许可证 | 用途说明 |
| :--- | ---: | :--- | :--- | :--- |
| **[openreview-py](https://github.com/openreview/openreview-py)** | 279 | Python | MIT | 官方 Python 客户端库，支持 OpenReview API v1 与 v2（读取投稿、自动化会议建置、导出审稿数据） |
| **[openreview-web](https://github.com/openreview/openreview-web)** | 73 | JavaScript | AGPL-3.0 | 驱动 OpenReview.net 的官方网页前端界面 |
| **[openreview-expertise](https://github.com/openreview/openreview-expertise)** | 51 | Python | MIT | 论文与审稿人专业领域建模及匹配分数（affinity score）生成工具 |
| **[openreview](https://github.com/openreview/openreview)** | 39 | — | 未标示 | 最新版的 OpenReview 官方文档源代码仓库 |
| **openreview-matcher** | 23 | Python | 未标示 | 基于条件优化的论文－审稿人指派求解器 |
| **openreview-scripts** | 13 | Python | 未标示 | 运营与会议管理自动化辅助脚本 |
| **[openreview-mcp](https://github.com/openreview/openreview-mcp)** | 9 | Python | 未标示 | 官方 **MCP**（Model Context Protocol）服务器实现，供 AI Agent 工作流调用（2025 年 9 月创建） |
| **[openreview-js](https://github.com/openreview/openreview-js)** | 5 | JavaScript | MIT | 官方 Node.js / JavaScript API 客户端库 |
| **open-meta-extraction** | 2 | HTML | 未标示 | 论文元数据抽取工具与模板 |
| **pdf-ref-resolver** | 2 | TypeScript | 未标示 | 上传 PDF 的引用文献自动化解析器 |
| **dblp-rdf-service** | 1 | Python | 未标示 | DBLP 书目数据库 **RDF**（Resource Description Framework，资源描述框架／链接数据图格式）整合服务 |
| **latex-validation** | 0 | TypeScript | 未标示 | LaTeX 投稿压缩包的结构验证工具 |

许可证的差异对企业与研究机构的再利用非常关键：

- **客户端库与算法工具（`openreview-py`、`openreview-js`、`openreview-expertise`）采用宽松的 `MIT` 许可证**：只要保留版权声明，即可自由整合进内部研究管线、仪表盘或商业产品中。
- **网页前端（`openreview-web`）采用 `AGPL-3.0`（GNU Affero General Public License v3.0）许可证**：属于强著作权（copyleft）条款，如果你修改源代码并以网络服务形式对外提供，也必须以相同许可证公开修改后的源代码。

## 6. 实战快速上手：使用 `openreview-py` 读取公开投稿

读取 OpenReview API v2（`https://api2.openreview.net`）上的公开论文、审稿报告与会议清单**完全不需要账号或 API Key**。只需安装官方包（`pip install openreview-py` 或 `uv add openreview-py`），就能直接查询如 `TMLR` 等公开期刊：

```python
import openreview

# 匿名连接至 OpenReview API v2（读取公开数据无需账密）
client = openreview.api.OpenReviewClient(
    baseurl="https://api2.openreview.net"
)

# 1) 查询当前注册的顶级会议／期刊宿主群组数量
host_group = client.get_group("host")
print(f"已注册的顶级宿主群组数量：{len(host_group.members)}")

# 2) 抓取 5 篇最新的公开 TMLR 投稿论文
submissions = client.get_notes(
    invitation="TMLR/-/Submission",
    limit=5,
)

for note in submissions:
    title = note.content.get("title", {}).get("value", "Untitled")
    authors = ", ".join(note.content.get("authors", {}).get("value", []))
    print(f"- [{note.id}] {title} — {authors}")
```

### 实务提醒与诚实注意事项

- **API v2 的 `content` 嵌套结构：** 不同于旧版 API v1（`note.content["title"]` 直接是字符串），API v2 将字段包成 `{"value": "..."}` 字典结构，方便独立追踪字段层级的元数据与权限。
- **访问频率与缓存：** 若需大量分析数千篇历史论文，请善用 `client.get_all_notes(...)` 并搭配本地端缓存，避免高频率无节制轮询造成服务器负担。
- **官方文档访问限制提醒：** 截至撰文当下，独立的 `docs.openreview.net` 子域名对自动化请求启用了防机器人验证闸门。建议直接收藏两个经实测可直接访问（HTTP 200）的官方主要来源：[openreview 文档 GitHub 仓库](https://github.com/openreview/openreview)与 [openreview-py ReadTheDocs 说明文档](https://openreview-py.readthedocs.io/en/latest/)。
- **AI Agent 整合（MCP）：** 若希望让 LLM 编码助理或文献回顾 Agent 通过工具调用查询论文与评审记录，可以直接参考官方 [openreview-mcp 仓库](https://github.com/openreview/openreview-mcp)。
- **先确认会议政策：** 在假设某会议的被拒论文或评审分数为公开数据前，请务必先确认该届会议的 `invitation` 命名与公开规则。

## 7. 术语与缩写完整词汇表（Glossary）

| 术语／缩写 | 定义与在 OpenReview 中的角色 |
| :--- | :--- |
| **Open Peer Review（开放同行评审）** | 将评审报告、作者答辩与最终决定对公众开放的评审模式（依会议设定，审稿人可能是匿名或具名） |
| **Double-blind / Single-blind / Open identity** | **双盲（Double-blind）：** 作者与审稿人彼此看不到对方姓名。**单盲（Single-blind）：** 审稿人知道作者是谁，但作者不知道审稿人身份。**公开身份（Open identity）：** 双方姓名皆公开 |
| **Rebuttal（作者答辩）** | 作者在收到初审报告后提交的结构化回复，用来澄清误解、补充实验数据，并在最终决定前回应评审意见 |
| **Meta-review（领域主席总评）** | 由领域主席（AC）撰写的综合评估，统整多位审稿人的共识、评估答辩说服力，并说明最终录用或拒稿的理由 |
| **PC / SAC / AC** | **PC（Program Chair）** 程序主席（统筹整体会议）、**SAC（Senior Area Chair）** 资深领域主席（负责跨小组标准校准）、**AC（Area Chair）** 领域主席（管理一批论文的评审质量并撰写总评） |
| **COI（Conflict of Interest，利益冲突）** | 同机构、近期合著、指导师生或私人关系等会影响公正判断的关联；系统会自动禁止有 COI 的审稿人接触该篇论文 |
| **Affinity Score &amp; Bidding（匹配分数与竞标）** | **匹配分数：** 由系统计算审稿人专业领域与论文主题的文本相似度分数。**竞标：** 审稿人手动标记偏好评审或婉拒评审的论文清单 |
| **API v2 / REST / JSON** | OpenReview 现行应用程序接口（`api2.openreview.net`），通过 HTTP **REST**（表述性状态转移）端点交换结构化 **JSON**（JavaScript 对象标记法）数据 |
| **DOI（数字对象标识符）** | Digital Object Identifier——赋予学术论文的永久唯一标识符，确保即使网址变更也不会造成引用失效 |
| **CC BY 4.0** | 知识共享署名 4.0 许可（Creative Commons Attribution 4.0），只要标明原作者，允许自由分享与改编学术内容 |
| **Note / Invitation / Edge / Group / Profile / Edit** | OpenReview API v2 的六大核心图数据对象，分别负责文件内容、表单结构与规则、加权关联边、角色权限容器、研究者身份档案与不可变修订记录 |
| **MCP（Model Context Protocol）** | 模型上下文协议——让 AI 助理与 Agent 框架以标准化方式连接外部数据源与工具的开放协议（由 `openreview-mcp` 实现） |
| **AGPL-3.0 vs. MIT** | **MIT：** 宽松许可，保留版权声明即可自由重用（`openreview-py`、`openreview-js`、`openreview-expertise`）。**AGPL-3.0：** 强著作权许可，若修改并以网络服务部署，须公开修改后的源代码（`openreview-web`） |
| **DBLP / ORCID** | **DBLP：** 开放计算机科学书目数据库。**ORCID：** 跨平台的永久研究者数字标识符，避免同名同姓研究人员混淆 |

<p class="mfig-source-note"><strong>完整已验证官方主要来源（HTTP 200）：</strong> 平台首页与资讯：<a href="https://openreview.net/" target="_blank" rel="noopener noreferrer">OpenReview.net</a> · <a href="https://openreview.net/about" target="_blank" rel="noopener noreferrer">About &amp; Mission</a> · <a href="https://openreview.net/venues" target="_blank" rel="noopener noreferrer">Venues Directory</a> · <a href="https://openreview.net/sponsors" target="_blank" rel="noopener noreferrer">Sponsors</a> · 2013 起源论文：<a href="https://openreview.net/forum?id=xf0zSBd2iufMg" target="_blank" rel="noopener noreferrer">OpenReview: An Open Peer Review System</a> · 旗舰会议／期刊页面：<a href="https://openreview.net/group?id=TMLR" target="_blank" rel="noopener noreferrer">TMLR</a> · <a href="https://openreview.net/group?id=ICLR.cc" target="_blank" rel="noopener noreferrer">ICLR.cc</a> · <a href="https://openreview.net/group?id=NeurIPS.cc" target="_blank" rel="noopener noreferrer">NeurIPS.cc</a> · <a href="https://openreview.net/group?id=ICML.cc" target="_blank" rel="noopener noreferrer">ICML.cc</a> · 代码与官方文档：<a href="https://github.com/openreview" target="_blank" rel="noopener noreferrer">OpenReview GitHub Org</a> · <a href="https://github.com/openreview/openreview" target="_blank" rel="noopener noreferrer">openreview (文档仓库)</a> · <a href="https://github.com/openreview/openreview-py" target="_blank" rel="noopener noreferrer">openreview-py</a>（<a href="https://openreview-py.readthedocs.io/en/latest/" target="_blank" rel="noopener noreferrer">ReadTheDocs</a>） · <a href="https://github.com/openreview/openreview-web" target="_blank" rel="noopener noreferrer">openreview-web</a> · <a href="https://github.com/openreview/openreview-expertise" target="_blank" rel="noopener noreferrer">openreview-expertise</a> · <a href="https://github.com/openreview/openreview-mcp" target="_blank" rel="noopener noreferrer">openreview-mcp</a> · <a href="https://github.com/openreview/openreview-js" target="_blank" rel="noopener noreferrer">openreview-js</a>。</p>
