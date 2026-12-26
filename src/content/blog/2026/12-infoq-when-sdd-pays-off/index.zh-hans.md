---
title: "规格驱动开发（SDD）何时才划算？InfoQ 实证研究解析：召回率、归因率与 AI 代码治理"
description: "深入解析 Nitin Garg 发表于 InfoQ 的实证研究：为什么规格基准线无法提高缺陷召回率，却能让归因率从 0% 跃升至 81%，并多花 21.7 分钟审查时间；以及何时思维链（CoT）就能替代规格流程。"
pubDate: 2026-12-26T13:30:00+01:00
category: "Engineering"
tags: ["spec-driven-development", "ai-coding", "software-governance", "code-review", "llm-evaluation", "software-architecture"]
keywords: ["规格驱动开发", "Spec-Driven Development", "SDD", "When Spec-Driven Development Pays off", "Nitin Garg", "InfoQ", "IEEE GAISS 2026", "AI 生成代码治理", "行为漂移", "召回率与归因率", "Wilcoxon 符号秩检验", "Mann-Whitney U 检验", "思维链", "Chain-of-Thought", "CoT", "二次推理混淆因子", "SPEC.md", "RACI 责任矩阵", "NIST AI RMF", "软件不变量"]
featured: false
author: "Alex.Hsiao"
readTime: "12 min read"
cardImage: "./cover.webp"
cardImageAlt: "InfoQ 文章 When Spec-Driven Development Pays off 官方主视觉封面，探讨 AI 生成代码的治理与实证效益"
---

# 规格驱动开发（SDD）何时才划算？InfoQ 实证研究解析：召回率、归因率与 AI 代码治理

到了 2026 年，AI 编程助手早已不是新鲜事物，而是日常开发的基础设施。虽然团队通过大语言模型（LLM）产出的生产代码比例持续攀升（参见 [Faros AI](https://www.faros.ai/blog/ai-acceleration-whiplash-takeaways) 的统计观察），但对代码是否正确、安全且符合业务意图的信心，却没有等比例跟上（[Veracode 2025 GenAI Code Security Report](https://www.veracode.com/resources/analyst-reports/2025-genai-code-security-report/) 亦指出相同隐忧）。软件工程的瓶颈已经从**代码生成**转移到**验证与治理**。GEICO 资深工程师（Staff Software Engineer）[Nitin Garg](https://www.infoq.com/profile/Nitin-Garg/) 于 2026 年 9 月在 InfoQ 发表的实证文章，正面检验了**规格驱动开发（Spec-Driven Development，简称 SDD）**——也就是在要求模型写代码前，先撰写并由人类审核一份明确、具版本控制的规格契约——究竟能否真正解决验证难题。

<p class="mfig-source-note"><strong>原文来源：</strong><a href="https://www.infoq.com/articles/when-spec-driven-development-pays-off/" target="_blank" rel="noopener noreferrer">When Spec-Driven Development Pays off</a>（Nitin Garg，InfoQ，2026 年 9 月 10 日）· 延伸阅读：<a href="https://www.infoq.com/articles/spec-driven-development/" target="_blank" rel="noopener noreferrer">Spec Driven Development: When Architecture Becomes Executable</a>（InfoQ）· 论文发表会议：<a href="https://gaiss.info/" target="_blank" rel="noopener noreferrer">IEEE GAISS 2026</a></p>

这项研究源自 Garg 入选 **2026 IEEE 安全系统生成式 AI 研讨会（IEEE Conference on Generative AI for Secure Systems，简称 IEEE GAISS 2026）**的论文 *Specifications as Governance Artifacts: Human–AI Collaboration and Oversight for AI-Generated Code*。它最难得的地方在于没有复述工具厂商的口号，而是用实验数据划出一道清晰的界线：**规格基准线并不会让人更会找 Bug，但能彻底改变问题的“可归因性”与“可审计性”**——同时也诚实披露小样本与实验设计的局限。

## 为什么治理成了 AI 编程的新瓶颈

在随性的**氛围编程（Vibe Coding）**模式中——也就是靠聊天窗口不断提示、快速浏览差异、跑几个测试就直接接受结果——开发者在**绿地项目（Greenfield，从零打造的新系统）**或一次性脚本里能享受极高效率。但在金融、保险、医疗等受监管、生命周期长的**棕地项目（Brownfield，既有且持续演进的系统）**中，单凭一句“我们有仔细看过 diff”根本无法构成可审计的证据。

文章点出三个驱动企业重视 AI 治理的法规与框架：

- **欧盟人工智能法案（EU AI Act）**（纯文本注记：Regulation (EU) 2024/1689）：针对高风险 AI 系统，要求具备风险管理、记录保存与实质性人类监督（meaningful human oversight）。
- **ISO/IEC 42001**（纯文本注记）：要求组织建立文档化的 AI 管理系统，并落实可重复的控制措施与审计轨迹。
- **NIST 人工智能风险管理框架（[NIST AI RMF](https://www.nist.gov/itl/ai-risk-management-framework)）**：以四大核心职能——*Govern（治理）、Map（识别）、Measure（衡量）、Manage（管理）*——组织风险管控期望。

这正是为什么 Garg 不把 SDD 视为提示词技巧，而是将它重新定位为一套**生命周期治理架构**。

## 三层规格基准线与五大生命周期控制点

在生成任何一行代码之前，Garg 的架构会把系统意图收敛成一份**具版本控制的 Markdown 基准线**，由三个层次组成：

1. **规格层（Specification，业务需求与规则）：** 用清晰的自然语言定义核心保证，例如：“转账必须具原子性地在账户间移动资金，每个幂等键最多套用一次，且绝不能凭空创造或销毁资金。”
2. **高层设计层（High-Level Design，HLD）：** 界定系统边界、组件与公开接口，例如将 `transfer(from_id, to_id, amount, idempotency_key)` 放在 `Bank` 组件（`TransferService`）上，并将校验、转账与有序审计历史分离。
3. **底层设计层（Low-Level Design，LLD）：** 将方法契约具体化为可测试的**具名不变量（Named Invariants）**——也就是无论执行路径如何都必须恒成立的条件。银行服务实验中的不变量包含 `transfer_idempotent`、`transfer_atomic_on_fail`、`transfer_moves_funds` 与 `assets_conserved`（涵盖转账、计息、每日提现上限、对账单与账户生命周期，共 20 项）。

整套流程建立在三个治理原则之上：**先治理输入再治理输出**（修订规格远比修改生成后的代码便宜）、**让基准线明确且可审计**（以单一版本整合 Spec、HLD 与 LLD），以及**让人负责判断而非消化大量代码**（由自动化标记差异，再由具名人类决定如何处理）。

<figure class="mfig-frame">
<img src="/images/infoq-when-sdd-pays-off/official-governance-loop.avif" width="1280" height="533" alt="InfoQ 官方图 1：AI 生成代码的规格驱动治理闭环，涵盖撰写、审查关卡、引导生成、漂移检测与对账调解五个控制点" loading="lazy" />
<figcaption>FIG 01 // 官方治理架构图（来源：Nitin Garg / InfoQ，<a href="https://www.infoq.com/articles/when-spec-driven-development-pays-off/" target="_blank" rel="noopener noreferrer">When Spec-Driven Development Pays off</a>）：这是一个包含五个控制点的闭环——设计变更会退回审查关卡，代码缺陷则回到引导生成阶段，使审计轨迹成为工程流程的自然副产品。</figcaption>
</figure>

闭环中的**五大生命周期控制点**如下：

| # | 控制点 | 执行内容 | 产出工件（Artifact） |
| :--- | :--- | :--- | :--- |
| 1 | **规格撰写（Specification authoring）** | 在生成任何代码前完成 Spec、HLD 与 LLD | 基准线草稿 |
| 2 | **规格审查关卡（Specification review gate）** | 审查者核准完整性、接口、约束条件与可测试性 | 核准基准线（含核准人与时间戳） |
| 3 | **引导生成（Guided generation）** | 由 AI 模型依据核准文档生成代码 | 生成记录（基准线版本＋模型） |
| 4 | **漂移检测（Drift detection）** | 将生成代码与基准线比对，标记所有偏离处 | 漂移日志（偏离内容＋违反条款） |
| 5 | **对账调解（Reconciliation）** | 由具名人类逐一解决漂移：修正代码或更新设计 | 调解记录（改了什么、谁改的、为何改） |

为了让“实质性人类监督”真正落地，流程引入 **RACI 责任矩阵**（Responsible 负责执行、Accountable 最终担责、Consulted 咨询、Informed 告知）：AI 模型只**负责（R）**生成代码，**永远不担责（A）**。最终责任始终落在具名人类身上——由作者撰写规格、审查者核准规格，再由调解者处理**行为漂移（Behavioral Drift，即 AI 生成代码的实际行为与核准规格之间的静默偏离）**。

## 实验设计：被试内 2×2 平衡漂移审查研究

为了验证基准线是否真的能改善代码审查，Garg 采用了受控的**被试内平衡 2×2 设计（Within-Subject, Counterbalanced 2×2 Design）**——每位审查者都会在平衡顺序下评估*两种*实验条件与不同实现版本，借此抵消个人审查能力与代码本身难度的差异。

- **受测系统：** 一套多账户银行服务（刻意选用范围小、但具监管性质的金融领域），包含 11 个公开 API：`open_account`、`deposit`、`withdraw`、`balance`、`transfer`、`history`、`set_daily_withdraw_limit`、`accrue_interest`、`statement`、`total_assets` 与 `close_account`。
- **实现与测试框架：** 两份由 AI 独立生成的实现（**Service A** 与 **Service B**），使用 **Java** 与 **Python**，搭配 **JUnit** 与 **Mockito**。
- **标准答案（裁定漂移，Adjudicated Drift）：** 通过人工逐行审阅源码并对照 20 项不变量建立——结果确认 **Service A 有 11 处裁定漂移、Service B 有 10 处**（若只靠可执行的单元测试，会漏掉审查者成功抓出的真实缺陷）。
- **人类审查者：** `n = 5` 位具备 **3–10 年经验**的工程师，独立作业，过程中不得运行代码、不得使用 AI 助手，也不得联网查询。
- **两种对照条件：**
  - **基准线组（Baseline）：** 审查者同时取得核准的 Spec + HLD + LLD 与代码。
  - **纯代码组（Code-only）：** 审查者只取得公开 API 签名列表（反映当今多数团队审查 AI 代码的默认模式）。
- **生成与自动化复现使用的模型：** Anthropic **Claude Opus 4.8**、OpenAI **GPT-5.2**、**DeepSeek V4** 与 Google **Gemini 3.1**。

研究用两个关键指标把“找错能力”和“治理能力”拆开衡量：

- **召回率（Recall）：** 审查者抓出的真实裁定漂移比例（`找到的漂移数 / 裁定漂移总数`）。
- **归因率（Attribution）：** 回报的发现之中，能够直接指向具体具名不变量或条款的比例，而非模糊地怀疑“这里看起来不对劲”。

统计分析使用 Python 标准库中的非参数检验：**Wilcoxon 符号秩检验（Wilcoxon Signed-Rank Test）**用于小样本 `n = 5` 人类配对比较；**Mann-Whitney U 检验（Mann-Whitney U Test）**用于独立样本的 90 次自动化 LLM 审查比较；并以 **Fleiss' kappa** 评估多位评分者间的一致性。其中的 **p 值（p-value）**衡量的是：假设两组条件其实毫无差异，纯粹靠运气出现当前观测差距的概率有多高。

<figure class="mfig-frame">
<img src="/images/infoq-when-sdd-pays-off/fig01-drift-review-study.zh-hans.svg" width="600" height="860" alt="单色编辑风统计图：人类漂移审查（n=5）与自动化 LLM 复现（90 次审查）对比，显示召回率保持持平，而归因率分别从 0% 跃升至 81%（人类）与 67%（LLM）" loading="lazy" />
<figcaption>FIG 02 // 漂移审查实证结果（数据来源：Nitin Garg，InfoQ 2026）：无论是人类审查者（n = 5，配对 Wilcoxon 检验）还是 90 次自动化 LLM 审查（Mann-Whitney U 检验），加入规格基准线都没有显著提高缺陷召回率，却彻底消除了缺乏基准线时的 0% 归因崩塌。</figcaption>
</figure>

## 发现一：召回率没有提升，但归因率彻底改观

以下是**人类审查（n = 5，配对 Wilcoxon 符号秩检验）**的实测数据：

| 指标 | 基准线组（Spec + 代码） | 纯代码组 | 差异（Δ） | p 值（`p`） |
| :--- | :---: | :---: | :---: | :---: |
| **平均召回率（Recall）** | `0.525` | `0.518` | `+0.007` | `0.69`（不显著） |
| **平均归因率（Attribution）** | `0.81`（81%） | `0.00`（0%） | `+0.81`（+81 个百分点） | `0.043` |
| **平均发现漂移数** | `5.6` | `5.4` | `+0.2` | N/A |
| **平均审查时间（分钟）** | `48.4` | `26.7` | `+21.7`（+81%） | `0.043` |
| **平均信心分数（1–5）** | `4.2` | `3.4` | `+0.8` | `0.068`（具方向性） |

最出人意料的结论非常清晰：**规格基准线并不会让工程师变得更会找 Bug。** 召回率仅从 `0.518` 微幅移到 `0.525`，统计上几乎没有差别（`p = 0.69`）。真正产生质变的是**归因率**：缺乏基准线时，归因率直接归零（`0.00`），审查者不断在备注中犹豫表示自己*“无法判断这个行为是不是预期设计”*；有基准线后，**81% 的发现**能直接对应到特定违反的不变量（`p = 0.043`），审查信心也从 `3.4` 升至 `4.2`（`p = 0.068`，属具方向性的信号）。

当然，这份可担责性是有明确成本的：平均审查时间从 **`26.7 分钟`**拉长到 **`48.4 分钟`**，每次审查多出 **`+21.7 分钟`（+81%）**（`p = 0.043`），且会随着不变量数量线性增长。

为了确认“0% 归因崩塌”不只是人类的习惯问题，Garg 额外在 3 个模型上执行了 **90 次自动化 LLM 审查复现**（使用 **Mann-Whitney U 检验**）：

| 指标 | 基准线组（Spec + 代码） | 纯代码组 | 差异（Δ） | p 值（`p`） |
| :--- | :---: | :---: | :---: | :---: |
| **召回率（Recall）** | `0.376` | `0.377` | `−0.001` | `0.95`（不显著） |
| **归因率（Attribution）** | `0.67`（67%） | `0.00`（0%） | `+0.67`（+67 个百分点） | `< 10⁻⁴` |

这组独立样本的角色是**收敛复现（convergent replication）**，而非用来放大原本人类样本的统计检验力。它揭示了一个结构性事实：**没有治理基准线的 LLM 代码审查工具同样会掉到 0% 归因率**——它们适合当作初筛器，但无法产出可审计的责任轨迹。

## 发现二：交付方式胜过存在感，简单任务的收益多半只是 CoT

在代码生成端，Garg 检验了两个流传甚广的 SDD 说法：把“先写规格再写代码”塞进同一个提示词是否有效？以及在简单任务上，“规格优先”究竟是不是真的赢过单纯先推理？

<figure class="mfig-frame">
<img src="/images/infoq-when-sdd-pays-off/fig02-delivery-vs-cot-matrix.zh-hans.svg" width="600" height="830" alt="单色编辑风对照矩阵：比较 20 项不变量银行服务上直接生成、单次行内规格提示、分阶段 SPEC.md 的通过率，以及 10 组简单单一函数上直接生成、思维链（CoT）与规格优先的表现" loading="lazy" />
<figcaption>FIG 03 // 生成端对照实验（数据来源：Nitin Garg，InfoQ 2026）：在高难度 20 项不变量服务中，分阶段先产出 SPEC.md 再开新步骤实现，让较弱模型的通过率从 23.8% 升至 45%（文中已明确注记 n = 4 的二次推理混淆因子）；而在简单单一函数任务上，纯思维链（95%）已与规格优先（92%）打平。</figcaption>
</figure>

### 实验 A：行内提示 vs. 分阶段 `SPEC.md`（高难度 20 项不变量银行服务）

- **直接生成（无规格，较弱模型）：** 通过率 **`23.8%`**。
- **单次行内提示（“先写规格再写代码”，较弱模型）：** 通过率同样是 **`23.8%`**，与直接生成毫无差别。
- **分阶段工件（先撰写独立 `SPEC.md`，再于全新生成步骤中依它实现）：** 通过率跃升至 **`45%`**（接近两倍，**`+~21 个百分点`**），且构建与组装失败率**减半**。
- **较强模型执行同一任务：** 本身已能通过绝大多数不变量，加入规格纪律后仅增加约 **`+2 个百分点`**。

作者在这里特别点出了**二次推理混淆因子（Second-Pass Confound）**：所谓**混淆因子（Confound）**，是指另一个可能同时解释实验结果的隐藏变量。由于分阶段实验调用了模型*两次*（一次写 `SPEC.md`、一次实现），加上样本数小（`n = 4`，**`p ≈ 0.18`**），因此目前无法完全拆解这份提升有多少来自“独立规格工件本身”，又有多少来自“多跑一次推理”。但单次行内提示只拿到 `23.8%` 的事实，已足够提醒开发者：**把规格和代码挤在同一个提示词里，几乎得不到分阶段治理的好处。**

### 实验 B：思维链对照组 vs. 规格优先（10 组简单单一函数）

为了验证“规格优先”在日常函数上是不是假象，Garg 加入了**思维链（Chain-of-Thought，简称 CoT）**对照组——不给任何规格文档，只要求模型在写代码前先逐步推理边界条件（技术脉络源自 Wei 等人的经典论文 [arXiv:2201.11903](https://arxiv.org/abs/2201.11903)）：

| 提示策略（2 款强力助手） | 通过率 | 解读 |
| :--- | :---: | :--- |
| **直接生成（Direct）**（“直接写代码”） | `59%` | 没有前置推理的基准线 |
| **思维链（CoT）**（“先推理边界条件，不写规格”） | `95%` | 几乎吃下全部准确率增幅 |
| **规格优先（Spec-first）** | `92%` | 与 CoT 差异**不显著** |

结论相当直白：在简单的单一函数任务上，那些看起来很惊人的“规格优先”效益，**大多数只是披着规格外衣的推理效果**。只要请强模型先想清楚边界条件，就能拿到几乎一样的通过率（`95%` 对比 `92%`），完全不必负担维护版本化规格基准线的成本。

## 成本与诚实的证据边界

Garg 在这篇文章里最值得工程团队借鉴的，是他对**研究局限**的坦承：

- **人类先导样本小（`n = 5`）：** 实验仅涵盖单一领域的两套银行服务；在 `n = 5` 下，Wilcoxon 符号秩检验的最小 p 值就是 `0.043`，这能证实**方向一致**，但还不足以精确校准效果大小。
- **信心提升仅具方向性：** `+0.8` 的信心增幅（`p = 0.068`）尚未跨过常见的 `0.05` 显著门槛。
- **二次推理混淆因子（`n = 4`、`p ≈ 0.18`）：** 分阶段 `SPEC.md` 的提升是有价值的方向性信号，并非已完全排除干扰的因果证明。
- **持续同步成本（最大导入障碍）：** 撰写一次 Spec、HLD 与 LLD 并不难；真正的长期负担是在持续演进的棕地项目中，让规格基准线与实际代码保持同步。
- **重复审查时间税（每次多 `+21.7 分钟`）：** 人工逐条核对不变量比单看代码多花 81% 时间，这让 **LLM 漂移初筛（pre-screen triage）**成为最值得优先自动化的环节。

## 实务选用原则与五阶段落地路径

如果把 SDD 套用到每一个脚本与简单重构，团队只会付出高额维护税却毫无回报。Garg 给出的选用原则非常精准：**规格驱动治理最划算的角落，是“高难度、多重约束、由能力强但仍会犯错的模型所构建”，且属于受监管、高风险、需长期维护并向标准或监管机构交代审计轨迹的系统。**

符合上述条件的团队，可以依循以下五个阶段逐步落地：

| 阶段 | 核心焦点 | 具体行动 | 可观察的成果 |
| :--- | :--- | :--- | :--- |
| **1** | **选对战场** | 只把治理套用在风险最高、约束最复杂的核心服务 | 把精力花在真正有回报的地方 |
| **2** | **建立关卡** | 在生成前设立规格审查关卡（完整性、接口、约束、可测试性） | 模糊地带在纸上就先修正，不变成代码缺陷 |
| **3** | **基准线显性化** | 将 Spec + HLD + LLD 核准并版本化为单一可审计基准线 | 所有发现都能归因到具名不变量 |
| **4** | **引入漂移检测** | 比对生成代码与基准线，将每个标记分派给具名调解者 | 每次构建都留下漂移与调解记录 |
| **5** | **自动化走查** | 引入 LLM 初筛机制，在人类审查前先过滤可能的漂移 | 让 `48.4 分钟` 的审查时间成本开始下降 |

若想进一步搭配可执行规格的架构背景，建议一并阅读 InfoQ 的姐妹文章 [Spec Driven Development: When Architecture Becomes Executable](https://www.infoq.com/articles/spec-driven-development/)，以及 [InfoQ 规格驱动开发专题页](https://www.infoq.com/spec-driven-development/)。

<p class="mfig-source-note"><strong>参考资料与已验证原始链接：</strong><a href="https://www.infoq.com/articles/when-spec-driven-development-pays-off/" target="_blank" rel="noopener noreferrer">When Spec-Driven Development Pays off</a>（InfoQ）· <a href="https://www.infoq.com/profile/Nitin-Garg/" target="_blank" rel="noopener noreferrer">Nitin Garg 个人页</a>（InfoQ）· <a href="https://www.infoq.com/articles/spec-driven-development/" target="_blank" rel="noopener noreferrer">Spec Driven Development: When Architecture Becomes Executable</a>（InfoQ）· <a href="https://www.infoq.com/spec-driven-development/" target="_blank" rel="noopener noreferrer">InfoQ Spec-Driven Development 专题</a> · <a href="https://gaiss.info/" target="_blank" rel="noopener noreferrer">IEEE GAISS 2026</a> · <a href="https://www.faros.ai/blog/ai-acceleration-whiplash-takeaways" target="_blank" rel="noopener noreferrer">Faros AI: AI Acceleration Whiplash</a> · <a href="https://www.veracode.com/resources/analyst-reports/2025-genai-code-security-report/" target="_blank" rel="noopener noreferrer">Veracode 2025 GenAI Code Security Report</a> · <a href="https://www.nist.gov/itl/ai-risk-management-framework" target="_blank" rel="noopener noreferrer">NIST AI Risk Management Framework (AI RMF)</a> · <a href="https://arxiv.org/abs/2201.11903" target="_blank" rel="noopener noreferrer">Chain-of-Thought Prompting Elicits Reasoning in Large Language Models</a>（Wei et al., arXiv:2201.11903）。内文提及之法规框架（纯文本注记）：EU AI Act（Regulation (EU) 2024/1689）与 ISO/IEC 42001。</p>
