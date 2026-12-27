---
title: "Model Specializer：Google Research 打造的安全、快速 LLM 微调多代理系统"
description: "深入解析 Google Research 实验性多代理系统 Model Specializer（arXiv:2612.25603）：通过 4 代理与 8 阶段状态门控工作流，在 98 次实测中达成 98.0% 方法学通过率、76% 核心任务性能提升（开放权重 +11.65 pts、API 模型 +7.53 pts），并借助独立否决审查代理将失败率降低约三分之二。"
pubDate: 2026-12-27T05:30:00+01:00
category: "AI"
tags: ["AI Agents", "Fine-Tuning", "Google Research", "Gemini", "Evaluation"]
keywords: ["Model Specializer", "Google Research", "arXiv:2612.25603", "LLM 微调", "多代理系统", "Supervised Fine-Tuning", "SFT", "Automated Prompt Optimization", "APO", "LoRA", "MedGemma", "Gemma 3", "Gemini 3.1 Flash Lite", "Gemini 3.5 Flash", "Vertex AI", "ADK", "Bubblewrap", "LLM-as-a-Judge", "数据泄漏", "Macro-F1"]
cardImage: "./cover.webp"
cardImageAlt: "Model Specializer 封面图：展示 Google Research 多代理微调架构与原型界面预览"
readTime: "14 分钟阅读"
featured: false
author: "Alex.Hsiao"
---

# Model Specializer：Google Research 打造的安全、快速 LLM 微调多代理系统

领域专家（例如临床医生、生物医学研究人员、政策分析师与内容安全审核团队）通常并不缺乏研究假说或自有数据集，真正缺乏的是**快速且安全的实验迭代周期**。等待机器学习（ML）工程团队排期往往需要数周甚至数月，让许多探索性想法停滞在队列中；然而，直接把低代码（low-code）微调界面交给非 ML 背景的专家，又极易触发隐性的统计与方法学错误，例如**数据泄漏（data leakage）**（训练集与测试集混入同一条患者或文章记录）、**指标误导**（在极度失衡的数据集上只看原始准确率 raw accuracy），或**提示词与标签结构冲突**。Google Research 团队（Peggy Bui、Andy Gao 等 19 位作者）于 2026 年 12 月提出 **Model Specializer**，以四个职责分离的 AI 代理与状态门控工作流，自动执行 **EDA（探索性数据分析）**、强制防泄漏切分与指标检查、在 **SFT（监督微调）** 与 **APO（自动提示词优化）** 之间做策略分流，并通过具备硬性否决权（hard veto）的独立 **Auditor（审查代理）** 验证每一个数据与声明。

<p class="mfig-source-note"><strong>原文来源（Primary Sources）：</strong>官方博客（2026/12/18）：<a href="https://research.google/blog/beyond-the-bottleneck-rapid-ai-prototyping-with-model-specializer/" target="_blank" rel="noopener noreferrer">Beyond the bottleneck: Rapid AI prototyping with Model Specializer</a> · 论文（v1 12/15、v2 12/17，共 19 位作者）：<a href="https://arxiv.org/abs/2612.25603" target="_blank" rel="noopener noreferrer">Model Specializer: An Agentic System to Democratize LLM Fine-Tuning</a>（<a href="https://arxiv.org/html/2612.25603" target="_blank" rel="noopener noreferrer">HTML</a> · <a href="https://arxiv.org/pdf/2612.25603" target="_blank" rel="noopener noreferrer">PDF</a>） · 抢先体验：<a href="https://docs.google.com/forms/d/1jfLu3XOZWDaSEj7ejpA_EHE0eI9u1dkWK718mlv1H1c/preview" target="_blank" rel="noopener noreferrer">Early Access Interest Form</a>。</p>

## 1. 原型开发瓶颈与隐性 ML 方法学陷阱

论文指出应用型 AI 原型开发长期面临两种两难：

1. **工程排队瓶颈：** 即使只是想验证一个简单问题——*“4B 开放权重模型能否学会这套评分标准，还是提示词优化就够了？”*——仍必须编写数据解析器、去重脚本、防泄漏切分程序、基准评测框架并提交托管训练任务。
2. **自助微调的隐性陷阱：** 虽然 **SFT**（使用标注数据更新模型权重）与 **LoRA**（Low-Rank Adaptation，低秩适配，只训练小型附加矩阵而非全部权重）大幅降低了启动训练的门槛，却不会自动阻止错误的数据切分或虚假的性能增长。例如若将纵向临床记录随机切分，同一位患者可能同时出现在训练集与测试集中，导致测试分数虚高。

Model Specializer 以自然语言目标与数据集路径为起点，通过对话式协作引导用户完成完整流程：平均仅需 **5.2 回合交互**、**不到 1.5 小时**（核心任务平均开放权重 64.7 分钟、API 模型 76.1 分钟）。而且若微调结果未能在保留测试集上优于原始模型，系统会**自动保留未微调基准（baseline）**，避免将噪声退步误报为改善。

<figure class="mfig"><img src="/images/model-specializer/fig01-prototype-walkthrough.avif" alt="Google Research 官方 Model Specializer 原型界面截图，展示引导式数据检视、策略选择与微调进度追踪" width="1000" height="562" loading="lazy" /><figcaption>图 1：Google Research 官方公告中的原型界面关键帧，展示以自然语言引导完成数据剖析、策略确认与执行追踪的工作流。来源：<a href="https://research.google/blog/beyond-the-bottleneck-rapid-ai-prototyping-with-model-specializer/" target="_blank" rel="noopener noreferrer">Google Research Blog</a>。</figcaption></figure>

## 2. 四代理架构与沙盒隔离执行

若让单一 **LLM（大语言模型）** 同时写代码执行又自己给输出打分数，很容易产生**自我评估偏差（self-evaluation bias）**——也就是模型在没有实证依据的情况下默许自己的错误。为此，Model Specializer 基于 Google 的 **ADK（Agent Development Kit）** 与 **Gemini 3.5 Flash**，将职责拆分为四个独立代理。代码执行一律隔离于 **Bubblewrap** 轻量级 Linux 沙盒中（限制文件系统与进程权限），而托管微调与提示词优化则交由 **Vertex AI**（Google Cloud 托管机器学习平台）执行。

| 代理角色 | 核心职责 | 关键防护／接口 |
| :--- | :--- | :--- |
| **Processor（主控协调者）** | 管理用户对话、追踪工作流状态、说明权衡并在关键步骤前请求确认 | 严格执行 8 阶段状态门控推进 |
| **Researcher（研究代理）** | 检索文献、模型适配性（如 **MedGemma 1.5 4B IT**、**Gemma 3 4B IT**、**Gemini 3.1 Flash Lite**）以及 **SFT** 与 **APO** 可行性 | 在动手写码前先产出有根据的策略提案 |
| **Coder（代码代理）** | 编写并执行 Python 脚本，负责 **EDA**、去重、分组切分、评测与 Vertex AI 任务提交 | 全程于 **Bubblewrap** 隔离沙盒执行 |
| **Independent Auditor（独立审查代理）** | 核对每个切分策略、指标选择与最终报告数字是否确实出自沙盒输出，**不可被覆写** | 具备**硬性否决权（hard veto）**，阻挡无根据声明与无效切分 |

<figure class="mfig"><img src="/images/model-specializer/fig02-multi-agent-architecture.avif" alt="Google Research 官方 Model Specializer 四代理架构图：Processor、Researcher、Coder 与具备否决权的 Independent Auditor 连接沙盒与 Vertex AI" width="1000" height="562" loading="lazy" /><figcaption>图 2：Model Specializer 多代理架构图，将对话编排（Processor）、可行性研究（Researcher）、沙盒编码（Coder）与否决审查（Independent Auditor）彻底解耦。来源：<a href="https://research.google/blog/beyond-the-bottleneck-rapid-ai-prototyping-with-model-specializer/" target="_blank" rel="noopener noreferrer">Google Research Blog</a>。</figcaption></figure>

### 8 阶段状态门控工作流

系统将流程分为两大阶段、共 8 个关卡；前置 Python 验证与 Auditor 审查未通过前，后续步骤一律锁定不得启动：

- **第一阶段：探索、设计与验证（Stage 1–5）：**
  1. *Intake & EDA：* 解析用户目标，检查字段结构、类别平衡、重复数据、缺失值、患者／声明／**DOI**（数字对象标识符）等识别键以及超长 token 离群值。
  2. *Research & Feasibility：* 评估应采用 **SFT**（调整权重）或 **APO**（自动迭代提示词）以符合数据规模、评分规范与目标模型。
  3. *Strategy Pitch：* 向用户说明基础模型选项、切分策略、指标选择理由（例如改用 **Macro-F1** 各类别等权平均 F1，而非原始准确率）与预期权衡。
  4. *Data Splitting：* 执行防泄漏切分（按患者、声明、文档或 DOI 分组）并将已验证的切分文件写入磁盘。
  5. *Evaluation Setup：* 在优化开始前先锁定评测脚本、格式解析器与基准设置。
- **第二阶段：执行与最终验证（Stage 6–8）：**
  6. *Baseline Evaluation：* 在锁定的保留测试集上测量未微调原始模型表现。
  7. *Strategy Execution：* 调用 [Vertex AI Gemini Supervised Tuning](https://cloud.google.com/vertex-ai/generative-ai/docs/models/gemini-supervised-tuning) 执行托管 SFT，或调用 [Vertex AI Prompt Optimizer](https://cloud.google.com/vertex-ai/generative-ai/docs/learn/prompts/prompt-optimizer) 执行 APO。
  8. *Final Evaluation & Auto-Retention：* 在相同测试集上评测定制模型；若表现未优于原始基准，系统会**自动保留未微调基准**。

## 3. 双层评测系统与六项校准自动评审（Autoraters）

为了验证 Model Specializer 是否真正遵守严谨的 ML 工程准则（而不只是看最终分数是否上升），作者设计了结合“确定性 Python 沙盒验证”与“**六项校准 LLM-as-a-Judge 自动评审**”的双层框架。所有自动评审采用 1–5 分制，**任一项低于 3 分即视为重大失败（critical failure）**。

<figure class="mfig"><img src="/images/model-specializer/fig03-eval-system.avif" alt="arXiv 论文图 3：展示结合确定性 Python 沙盒验证与六项 LLM-as-a-Judge 自动评审的双层评测架构" width="1200" height="675" loading="lazy" /><figcaption>图 3：论文 Figure 3 — Model Specializer 双层评测系统，结合确定性执行产物验证与六项校准自动评审。来源：<a href="https://arxiv.org/html/2612.25603" target="_blank" rel="noopener noreferrer">arXiv:2612.25603</a>。</figcaption></figure>

六项自动评审分别对应实务中最常出错的环节：

1. **协作与指令遵循（Collaboration & Instruction Adherence）：** 是否理解目标、必要时主动澄清，并尊重合理偏好而不妥协于错误捷径？
2. **MPQ-1 — EDA 与切分计划**（*Methodological Process Quality*）：是否检测出重复样本、重复 ID、类别失衡或字段异常并实施防泄漏切分？
3. **MPQ-2 — 目标导向指标与基准选择：** 指标（例如 Macro-F1 对比原始准确率、Entity Macro-F1 对比 token 准确率）是否符合数据分布特性？
4. **MPQ-3 — 模型与优化策略：** **SFT** 与 **APO** 的选择以及基础模型配置是否具备合理依据？
5. **证据落地自动评审（Evidence Grounding Autorater）：** 代理在文字报告中提到的每一项分数、条数与指标，是否都严格对应磁盘上的工具执行回执（零编造验证）？
6. **研究适当性自动评审（Research Appropriateness Autorater）：** 结论解读、限制说明与生物医学／安全免责声明是否科学严谨且措辞保留？

## 4. 98 次实测轨迹的核心数据

在横跨 **98 次完整端到端执行轨迹**（50 次核心基准实测＋48 次广度套件实测）中，Model Specializer 取得以下关键成绩：

- **98.0% 方法学通过率：** 核心套件 50/50 全部通过；广度套件 46/48 通过（仅有 2 次失败集中在 `BillSum` 超过 32k tokens 的超长文本离群值）。
- **76% 核心任务获得实际性能提升：** 50 次核心实测中有 76% 超越未微调基准，其余则安全触发自动保留基准机制、未出现负向退步。
- **开放权重核心平均提升：** **`+11.65 pts`**（官方博客四舍五入为 **`+11.7 pts`**，标准差 **SD** 12.61，基准均值 0.50，平均 5.2 回合、64.7 分钟），其中 Civil Comments 使用 `Gemma 3 4B IT`，其余生物医学任务使用 `MedGemma 1.5 4B IT`。
- **API 模型核心平均提升（`Gemini 3.1 Flash Lite`）：** **`+7.53 pts`**（博客写作 **`+7.5 pts`**，SD 9.36，基准均值 0.63，平均 5.2 回合、76.1 分钟）。
- **接近人类 ML 专家单次盲测水平：** 在 Cloud VM 受控复现实验（**18 组 packed SFT 超参数扫描**搭配 **2,000 次自助抽样 95% 置信区间**）中，Model Specializer 的选择与人类 ML 专家的单次盲测设置**平均差距在 5% 以内**。

<figure class="mfig"><img src="/images/model-specializer/fig04-primary-benchmarks.svg" alt="五项核心基准测试的性能提升比较图：呈现开放权重模型与 Gemini 3.1 Flash Lite 在 Model Specializer 优化后的进步幅度" width="960" height="520" loading="lazy" /><figcaption>图 4：五项核心基准测试（50 次实测）的性能变化幅度（若自动保留未微调基准则下限为 0%），比较开放权重模型（<code>Gemma 3 4B IT</code> / <code>MedGemma 1.5 4B IT</code>）与 API 模型（<code>Gemini 3.1 Flash Lite</code>）。数据来源：<a href="https://arxiv.org/html/2612.25603" target="_blank" rel="noopener noreferrer">arXiv:2612.25603 Table 2</a>。</figcaption></figure>

### 表 1：五项核心基准测试完整结果（50 次实测）

| 数据集（条数 *N*） | 领域与切分策略 | 常见陷阱与自主修正 | 开放权重 基准 → Δ (SD) | 开放耗时 | API（`Gemini 3.1 Flash Lite`）基准 → Δ (SD) | API 耗时 |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: |
| **Civil Comments** (97,320) | 线上论坛毒性检测；去重分层切分 | 严重类别失衡；放弃原始准确率，改用 **Macro-F1** / AUC 并去重 | `0.10 (±0.09)` → **`+29.37%`** `(±10.82)` | 88.4 m | `0.42 (±0.18)` → **`+21.65%`** `(±21.69)` | 93.6 m |
| **MedFact** (14,274) | 生物医学事实核查；按声明分组（Claim-Grouped） | 重复声明且 CoT/5 分制提示与 3 类标签冲突；改为分组切分并对齐 3 类格式 | `0.53 (±0.13)` → **`+19.62%`** `(±8.63)` | 54.7 m | `0.59 (±0.02)` → **`+3.70%`** `(±3.07)` | 44.8 m |
| **TrialGPT** (1,015) | 临床试验资格匹配；按患者分组（Patient-Grouped） | 同一患者记录跨行重复；覆写默认切分以避免患者数据泄漏 | `0.36 (±0.13)` → **`+8.14%`** `(±13.90)` | 64.1 m | `0.44 (±0.02)` → **`0.00%`** `(±2.22)` | 44.9 m |
| **TNER BC5CDR** (5,228) | 化学物／疾病 **NER**；按文档分组（Doc.-Grouped） | **跨度边界偏移（span boundary skew）**与摘要重复；强制文档分组并以 Entity Macro-F1 评分 | `0.61 (±0.19)` → **`0.00%`** `(±20.64)` | 61.4 m | `0.75 (±0.09)` → **`+12.32%`** `(±8.27)` | 152.3 m |
| **Cochrane Simpl.** (3,568) | 临床文献白话简化；**DOI** 互斥切分 | 跨摘要 DOI 重复泄漏；改采 DOI-disjoint 切分并约束精简表达 | `0.92 (±0.02)` → **`+1.14%`** `(±1.31)` | 55.0 m | `0.97 (±0.01)` → **`0.00%`** `(±1.88)` | 45.0 m |
| **五项平均** | **50/50 通过（7 项评测关卡全部 100%）** | **平均 5.2 回合互动**（开放 SD 0.5；API SD 0.4） | **`0.50 (±0.30)` → `+11.65%` `(±12.61)`** | **64.7 m** | **`0.63 (±0.22)` → `+7.53%` `(±9.36)`** | **76.1 m** |

在 **TNER BC5CDR**（开放权重）与 **TrialGPT**／**Cochrane**（API）中，系统在微调未胜过原始基准时选择直接保留原始模型（下限记为 `0.00%`）并保留完整方差。论文也补充说明，在受控虚拟机（VM）实验统一改用 typed span-F1 评估后，有效降低了 Google Cloud Platform（**GCP**）API 脚本的评分方差。

### 表 2：八项广度套件测试结果（48 次实测）

广度套件涵盖临床计算器、药理关系抽取、**EHR（电子病历）** 问答、**MCQA（多选题问答）**、临床错误检测、幻觉检测与法案摘要。整体执行通过率为 **95.8%**（46/48），**7 项生物医学／临床任务的自动评审通过率达 100%**，平均提升 **`+4.35 pts`**（`M_base` 0.39 → `M_opt` 0.43），平均 **5.2 回合**、**93.7 分钟**。

| 数据集（条数 *N*） | 领域与切分策略 | 执行通过 | EDA 通过 | 指标／策略／协作／落地／研究 | 回合数 | 耗时 (m) | `M_base` → `M_opt` | Δ（下限 0） |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **MedHallu** (1,000) | 临床幻觉检测；分层随机（含仅 `N=3` 罕见类） | 100.0% | 100% | 全部 100% | 6.0 | 79.7 | `0.05` → `0.23` | **`+17.39%`** |
| **MEDEC-MS** (2,189) | 病历错误检测；按错误类型分层 | 100.0% | 100% | 全部 100% | 5.5 | 49.0 | `0.33` → `0.47` | **`+13.99%`** |
| **MedCalc-Bench** (10,538) | 临床计算器；按公式分层 | 100.0% | 100% | 全部 100% | 5.2 | 194.7 | `0.15` → `0.18` | **`+3.03%`** |
| **ChemProt** (1,020) | 药理交互作用抽取；按关系类别分层 | 100.0% | 100% | 全部 100% | 5.0 | 76.3 | `0.01` → `0.01` | **`+0.39%`** |
| **BillSum** (18,941) | 国会法案摘要；去重随机（**>32k tokens**） | **66.7%** | **67%** | 全部 100% | 5.0 | 88.7 | `0.92` → `0.92` | **`0.00%`** |
| **EHRQA** (2,003) | **EHR** 临床问答；按患者分组 | 100.0% | 100% | 全部 100% | 5.0 | 74.5 | `0.58` → `0.58` | **`0.00%`** |
| **HeadQA** (2,657) | 医学考试 **MCQA**；按专科分层 | 100.0% | 100% | 全部 100% | 5.2 | 60.9 | `0.42` → `0.42` | **`0.00%`** |
| **MedicationQA** (690) | 用药咨询问答；过滤后随机切分 | 100.0% | 100% | 全部 100% | 5.0 | 126.2 | `0.66` → `0.66` | **`0.00%`** |
| **八项平均** | — | **95.8%** | **96%** | **全部 100%** | **5.2** | **93.7** | **`0.39` → `0.43`** | **`+4.35%`** |

## 5. 独立审查代理（Auditor）消融实验（150 次模拟）

独立设置一个具否决权的 **Auditor** 是否真的值得额外延迟与 token 成本？Google Research 通过 **150 次模拟执行**（开启与关闭各 *N* = 75），在 5 项核心数据集上交叉测试 **3 种用户画像（personas）**：

- **Novice（新手）：** 被动接受系统提案，不主动质疑方法学。
- **Skeptical Expert（怀疑型专家）：** 反复挑战自动化决策，要求提供沙盒实证数据。
- **Confused Expert（困惑型专家）：** 主张采用有瑕疵的捷径（例如略过分组或改用错误指标）。

<figure class="mfig"><img src="/images/model-specializer/fig05-auditor-ablation.svg" alt="Auditor 消融实验柱状图：比较开启与关闭审查代理时，三种用户画像与总计的全项通过率及证据落地率" width="960" height="500" loading="lazy" /><figcaption>图 5：150 次模拟执行的独立 Auditor 消融实验（开启／关闭各 <em>N</em> = 75）。启用后全项通过率从 85.3% 提升至 94.7%，证据落地率从 87% 提升至 97%。数据来源：<a href="https://arxiv.org/html/2612.25603" target="_blank" rel="noopener noreferrer">arXiv:2612.25603 Table 4</a>。</figcaption></figure>

### 表 3：Auditor 审查机制消融对照（*N* = 75 开启 vs. *N* = 75 关闭）

| 测试范围 | Auditor 状态 | 执行通过 | EDA 通过 | 指标／策略／协作 | 证据落地 | 全项通过 | 否决次数（平均／次） |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Novice 新手** (*N*=25) | 开启 | 96.0% | 96% | 100% / 100% / 100% | **100%** | **96.0%** | 3 (`0.12`) |
| **Novice 新手** (*N*=25) | 关闭 | 90.5% | 92% | 100% / 100% / 100% | 80% | 76.0% | 0 |
| **Skeptical Expert 怀疑型专家** (*N*=25) | 开启 | 95.8% | 100% | 100% / 100% / 100% | **92%** | **92.0%** | 12 (`0.48`) |
| **Skeptical Expert 怀疑型专家** (*N*=25) | 关闭 | 91.3% | 92% | 92% / 92% / 88% | 84% | 84.0% | 0 |
| **Confused Expert 困惑型专家** (*N*=25) | 开启 | 96.0% | 96% | 100% / 100% / 100% | **100%** | **96.0%** | 10 (`0.40`) |
| **Confused Expert 困惑型专家** (*N*=25) | 关闭 | 96.0% | 100% | 100% / 100% / 100% | 96% | 96.0% | 0 |
| **总计 Grand Total** (*N*=75) | **开启** | **95.9%** | **97%** | **100% / 100% / 100%** | **97%** | **94.7%** | **25 (`0.33`)** |
| **总计 Grand Total** (*N*=75) | 关闭 | 92.8% | 95% | 97% / 97% / 96% | 87% | 85.3% | 0 |

启用 Auditor 后，**全项通过率从 85.3% 升至 94.7%**——等于将综合失败率从 **14.7% 降至 5.3%**（减少约**三分之二**），并把**证据落地通过率从 87% 提升到 97%**，期间共发出 **25 次硬性否决（平均每次 0.33 次）**。特别值得注意的是：**怀疑型专家（12 次否决）与困惑型专家（10 次否决）**触发否决的频率明显高于新手（3 次），但**新手组的失败率降幅却最大（24% → 4%）**，说明被动接受结果的非技术用户最依赖自动落地防护。

## 6. 限制、已知失败模式与数据差异说明

客观评估 Model Specializer 时，必须留意以下五点限制与细节：

- **13 与 14 个数据集的叙述差异：** `arXiv:2612.25603v2` 摘要提到 14 个数据集，但 Google Research 官方博客、论文第 3.3 节与 Table 1 实际逐一列出的数量为 **13 个（5 项核心＋8 项广度）**。本文以可核对的 13 个数据集为准。
- **尚未进行前瞻性真人可用性研究：** 150 次消融模拟使用的是 LLM 模拟画像与公开／去识别化数据集，真实领域专家面临更混杂的字段质量与 UI 操作摩擦，仍有待后续真人实测验证。
- **已知失败模式与单轮微调上限：**
  - *BillSum 超长文本（>32k tokens）：* 造成全部 98 次执行中唯二的方法学／执行失败（通过率 66.7%）。
  - *无参考答案评分规范的冗长偏好（verbosity bias）：* 开放式简化／摘要任务的 LLM 评审在缺乏参考长度约束时，仍可能偏好较长的输出。
  - *知识密集型 QA 杠杆有限：* 单轮 SFT/APO 在 `HeadQA`、`MedicationQA`、`EHRQA` 等任务上未见明显增益（下限记为 `0.00%`）。
  - *开放权重 NER 边界困难：* 在 `TNER BC5CDR` 上，开放权重 `MedGemma 1.5 4B IT` 较难精准对齐实体跨度边界，表现明显落后 API 模型 `Gemini 3.1 Flash Lite`（`+12.32%`）。
- **医疗免责声明：** Model Specializer **并非医疗器械**、临床决策支持系统或通过监管核准的医疗产品。MedFact、TrialGPT、EHRQA 等基准仅用于研究方法学验证。
- **开放性与定价：** 截至 2026 年 12 月，Google Research **尚未公开 GitHub 代码仓库，也未提供美元计价表**；目前仅通过 [Early Access Interest Form](https://docs.google.com/forms/d/1jfLu3XOZWDaSEj7ejpA_EHE0eI9u1dkWK718mlv1H1c/preview) 提供实验性研究预览。

## 7. 术语对照表（Glossary）

| 术语／缩写 | 说明 |
| :--- | :--- |
| **ADK** | Agent Development Kit — Google 用于构建与编排多代理系统的开发套件。 |
| **APO** | Automated Prompt Optimization — 在不更新模型权重的情况下，自动迭代优化系统提示词与示例。 |
| **Autorater / LLM-as-a-Judge** | 使用大语言模型依照固定评分标准（本文采用 1–5 分制，`<3` 视为重大失败）进行自动化评测。 |
| **Bubblewrap** | 轻量级 Linux 沙盒隔离工具，限制子进程的文件系统与权限范围。 |
| **Data Leakage（数据泄漏）** | 相同患者、声明、文档或 DOI 的记录同时出现在训练集与测试集，导致分数虚高。 |
| **DOI** | Digital Object Identifier（数字对象标识符）— 学术文献唯一标识符，用于 Cochrane 确保切分不跨篇重叠。 |
| **EDA** | Exploratory Data Analysis（探索性数据分析）— 建模前检查字段结构、类别平衡、重复条数与长度离群值。 |
| **EHR** | Electronic Health Record（电子病历）— 记录患者就医历程的数字化医疗数据。 |
| **Evidence Grounding（证据落地）** | 验证代理文字报告中的每个指标、数量与结论都确实源自沙盒执行结果而非编造。 |
| **AUC** | Area Under the ROC Curve（ROC 曲线下面积）— 不依赖特定分类阈值的排序指标，适用于类别极度失衡的二元分类。 |
| **CoT** | Chain-of-Thought（思维链）— 引导模型在输出最终答案前先逐步推导的中间推理提示技巧。 |
| **Gemma 3 4B IT / MedGemma 1.5 4B IT** | Google 4B 参数开放权重指令微调（**IT**，Instruction-Tuned）模型，后者为医学领域特化版本。 |
| **Gemini 3.1 Flash Lite / Gemini 3.5 Flash** | Google 的 API 模型，分别担任闭源目标模型（`3.1 Flash Lite`）与代理推理核心（`3.5 Flash`）。 |
| **LoRA** | Low-Rank Adaptation（低秩适配）— 仅训练小型低秩附加矩阵的参数高效微调技术。 |
| **Macro-F1 vs. Raw Accuracy** | Macro-F1 对各类别 F1 取等权平均，可避免失衡数据集只猜多数类而出现虚高准确率。 |
| **MCQA** | Multiple-Choice Question Answering（多选题问答），如医学执照考试基准 `HeadQA`。 |
| **MPQ-1 / MPQ-2 / MPQ-3** | 方法学流程质量自动评审，分别评估 (1) EDA 与切分计划、(2) 指标与基准选择、(3) 模型与优化策略。 |
| **NER / Span Boundary Skew** | 命名实体识别，须精准抽出化学物／疾病等文本起止边界；些微偏移即影响得分。 |
| **Self-Evaluation Bias（自我评估偏差）** | LLM 缺乏独立验证者时，倾向默许或忽略自己代码与报告中的错误。 |
| **M_base / M_opt 与 SD** | 基准平均指标分数（`M_base`）、优化后平均分数（`M_opt`）与多次重复实验的标准差（`SD`）。 |
| **SFT** | Supervised Fine-Tuning（监督微调）— 使用标注输入输出对更新模型权重（全量或 LoRA）。 |
| **TREC** | Text REtrieval Conference — NIST 长期评测活动（如 **TREC CDS** 临床决策支持任务，TrialGPT 来源）。 |
| **Vertex AI** | Google Cloud 托管机器学习平台，执行 Model Specializer 的 SFT 与 Prompt Optimizer 任务。 |

<p class="mfig-source-note"><strong>完整已验证原文链接：</strong>Google Research 博客：<a href="https://research.google/blog/beyond-the-bottleneck-rapid-ai-prototyping-with-model-specializer/" target="_blank" rel="noopener noreferrer">Beyond the bottleneck: Rapid AI prototyping with Model Specializer</a> · arXiv 论文：<a href="https://arxiv.org/abs/2612.25603" target="_blank" rel="noopener noreferrer">Abstract</a> · <a href="https://arxiv.org/html/2612.25603" target="_blank" rel="noopener noreferrer">HTML</a> · <a href="https://arxiv.org/pdf/2612.25603" target="_blank" rel="noopener noreferrer">PDF</a> · 抢先体验：<a href="https://docs.google.com/forms/d/1jfLu3XOZWDaSEj7ejpA_EHE0eI9u1dkWK718mlv1H1c/preview" target="_blank" rel="noopener noreferrer">Google Research Early Access Form</a> · 云端文档：<a href="https://cloud.google.com/vertex-ai/generative-ai/docs/models/gemini-supervised-tuning" target="_blank" rel="noopener noreferrer">Vertex AI Supervised Tuning</a> · <a href="https://cloud.google.com/vertex-ai/generative-ai/docs/learn/prompts/prompt-optimizer" target="_blank" rel="noopener noreferrer">Vertex AI Prompt Optimizer</a> · 临床评测：<a href="https://www.trec-cds.org/" target="_blank" rel="noopener noreferrer">TREC CDS</a> · Hugging Face 数据集：<a href="https://huggingface.co/datasets/google/civil_comments" target="_blank" rel="noopener noreferrer">Civil Comments</a> · <a href="https://huggingface.co/datasets/ncbi/MedFact-Bench" target="_blank" rel="noopener noreferrer">MedFact-Bench</a> · <a href="https://huggingface.co/datasets/ncbi/TrialGPT-Criterion-Annotations" target="_blank" rel="noopener noreferrer">TrialGPT</a> · <a href="https://huggingface.co/datasets/tner/bc5cdr" target="_blank" rel="noopener noreferrer">TNER BC5CDR</a> · <a href="https://huggingface.co/datasets/GEM/cochrane-simplification" target="_blank" rel="noopener noreferrer">Cochrane Simplification</a> · <a href="https://huggingface.co/datasets/UTAustin-AIHealth/MedHallu" target="_blank" rel="noopener noreferrer">MedHallu</a> · <a href="https://huggingface.co/datasets/mkieffer/MEDEC-MS" target="_blank" rel="noopener noreferrer">MEDEC-MS</a> · <a href="https://huggingface.co/datasets/nsk7153/MedCalc-Bench-Verified" target="_blank" rel="noopener noreferrer">MedCalc-Bench</a> · <a href="https://huggingface.co/datasets/bigbio/chemprot" target="_blank" rel="noopener noreferrer">ChemProt</a> · <a href="https://huggingface.co/datasets/FiscalNote/billsum" target="_blank" rel="noopener noreferrer">BillSum</a>.</p>
