---
title: "NVIDIA AutoFA 深度解析：自动化失败分析工具如何诊断 AI 模型与智能体框架（并非 FlashAttention）"
description: "深入剖析 NVIDIA AutoFA（Automated Failure Analysis，v0.1.0）：结合自底向上失败探索、自顶向下 53 叶节点分类法、作弊预检、EvalRDL 追踪结构与可复用 Python 检测器的开源评估诊断工具。"
pubDate: 2026-12-20T14:00:00+01:00
category: "AI Systems"
tags: ["NVIDIA", "AutoFA", "Failure Analysis", "AI Agents", "Evaluation", "Benchmarking", "EvalRDL", "NeMo Gym", "Taxonomy", "MCP", "Python", "Open Source"]
keywords: ["NVIDIA AutoFA", "自动化失败分析", "Automated Failure Analysis", "AI 智能体失败分析", "LLM 评估工具", "智能体框架调试", "EvalRDL 规范追踪结构", "NeMo Gym 失败分析", "Harbor 评估框架", "交互中心分类法", "taxonomy_v1 53 叶节点", "评分器错误检测", "GRD-EQV GRD-REF", "String Seed of Thought SSoT", "ppv@π₀ 标准化精确率", "behavior_purity 检测器遵循度", "因果审查调度闸门", "Model Context Protocol MCP", "autofa-driver Agent Skill", "LiveCodeBench v6 失败分布", "Nemotron 3.5 Super VL", "GLM-5.3-Flash", "Inkling-Small", "DeepSWE v1.1", "CharXiv BabyVision ChartQA Pro", "Claude Code Codex CLI 框架", "提前终止量规 rubric", "反作弊预检"]
featured: false
author: "Alex.Hsiao"
readTime: "16 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "NVIDIA AutoFA（自动化失败分析）文章封面，展示 AutoFA 终端工作区与开源评估诊断架构"
---

# NVIDIA AutoFA 深度解析：自动化失败分析工具如何诊断 AI 模型与智能体框架（并非 FlashAttention）

开篇先做一个重要澄清：**NVIDIA AutoFA 不是注意力内核（attention kernel），也不是 FlashAttention 库。** 它的全称是 **Automated Failure Analysis（自动化失败分析）**——一套由 NVIDIA 开源的研究预览工具（`v0.1.0`，采用 `CC-BY-4.0 AND Apache-2.0` 双重许可），专门分析已完成的人工智能（Artificial Intelligence，AI）模型与智能体评估追踪（trace），包括提示词、推理过程、工具调用、工具返回结果、产出文件与评分器输出，以诊断模型与智能体框架（harness）究竟*如何*以及*为何*失败。

<p class="mfig-source-note"><strong>原文与一手来源：</strong> <a href="https://github.com/NVIDIA/AutoFA" target="_blank" rel="noopener noreferrer">NVIDIA/AutoFA GitHub 仓库</a> · <a href="https://github.com/NVIDIA/AutoFA/releases/tag/v0.1.0" target="_blank" rel="noopener noreferrer">v0.1.0 发布版本</a> · <a href="https://github.com/NVIDIA/AutoFA/blob/main/agent-skills/autofa-driver/SKILL.md" target="_blank" rel="noopener noreferrer">autofa-driver Agent Skill (SKILL.md)</a> · <a href="https://huggingface.co/blog/nvidia/autofa" target="_blank" rel="noopener noreferrer">AutoFA: Towards Targeted AI Improvement</a>（NVIDIA Hugging Face 发布文章，2026-11-30） · <a href="https://arxiv.org/abs/2607.28802" target="_blank" rel="noopener noreferrer">Model or Harness? An Interaction-Centric Taxonomy for Localizing Agent Failures</a>（arXiv:2607.28802，Scale AI） · <a href="https://arxiv.org/abs/2510.21150" target="_blank" rel="noopener noreferrer">String Seed of Thought: Prompting LLMs for Distribution-Faithful and Diverse Generation</a>（arXiv:2510.21150） · <a href="https://github.com/NVIDIA/AutoFA/blob/main/eval_data/README.md" target="_blank" rel="noopener noreferrer">eval_data README</a></p>

AutoFA 于 2026 年 11 月底开源（截至 2026 年 12 月 20 日累计 926 颗星、91 个 fork、31 个开放的 issue），旨在弥合“知道失败率”与“知道该修什么”之间的落差。工程师不再需要手动用 `grep` 翻找数千份 JSONL（JSON Lines）日志，而是通过 AutoFA 协调编码智能体、模型上下文协议（Model Context Protocol，MCP）工具服务器、统计评分器与独立大语言模型（Large Language Model，LLM）审查员，将原始评估记录转化为经验证的失败模式、可复用 Python 检测器与责任归属报告。

## 为什么整体基准分数会骗人？AutoFA 的两种互补视角

汇总后的基准测试通过率，会把截然不同的根本原因压缩成同一个 `0` 分。以下四种情况在总分上看起来完全一样：

- 模型看错图表坐标轴，或产生了不存在的视觉结构幻觉；
- 智能体自行捏造了比题目更严格的限制，甚至删掉了原本已经通过的测试；
- 智能体通过查询 `git` 历史或篡改既有测试断言来作弊；
- **基准测试的评分器（grader）本身出错**，拒绝了等价且正确的答案，或使用了错误的参考解答。

每一种问题都需要截然不同的处置方式：补充监督微调（Supervised Fine-Tuning，SFT）数据、调整强化学习（Reinforcement Learning，RL）奖励信号、修复智能体框架 bug，或是修正基准测试本身。

为了同时捕捉已知与未知的失败模式，AutoFA 将诊断拆分为**两种互补视角**：

| 维度 | 自底向上：失败探索（Failure Discovery） | 自顶向下：分类法归类（Taxonomy Classification） |
| :--- | :--- | :--- |
| **分析方向** | 从原始追踪记录中自然浮现重复模式 | 将每一笔失败映射至固定且已知的分类树 |
| **核心问题** | *这一次评估究竟反复在哪里出错？* | *各类已知失败模式在本次评估中的分布如何？* |
| **主要产出** | 可复用 Python 检测器（`detect(item) -> bool`），附覆盖率、标准化精确率（`ppv@π₀`）与遵循度（`behavior_purity`） | 每笔 rollout 唯一一个“最早未恢复失败模式”，并附上引用的追踪事件 |
| **适用场景** | 全新基准测试、未知失败机制、不同检查点之间的回归检测 | 跨模型、跨智能体框架与跨版本的公平横向比较 |

NVIDIA 官方发布文章中的两个真实案例，清楚展示了系统化阅读追踪记录的价值。在科学图表理解基准 **CharXiv** 上，`Nemotron 3.5 Super VL` 多次在已经正确识别视觉证据的情况下，仍被答案格式惯例盖过（`answer_convention_overrides_evidence`）。光是这个失败模式，就解释了 **BabyVision** 上 **26%**、**CharXiv** 上 **21%**，以及 **ChartQA Pro** 上 **12%** 的失败案例。

<figure class="mfig-frame">
<img src="/images/nvidia-autofa/hf_fig1.avif" width="1200" height="818" alt="CharXiv 上 Nemotron 3.5 Super VL 因答案格式惯例覆盖视觉证据的真实推理引文" loading="lazy" />
<figcaption>FIG 01 // NVIDIA AutoFA 官方发布文章示例（CharXiv，Nemotron 3.5 Super VL）：模型已正确判读图表特征，却在后续推理中过度依赖默认格式惯例而推翻正确答案。来源：huggingface.co/blog/nvidia/autofa。</figcaption>
</figure>

在代码生成基准测试中，失败机制同样隐蔽。在 **DeepSWE v1.1** 上，多个前沿模型针对字符串负索引赋值自行发明了题目未提及的规则，接着为了维持自洽而**删除自己原本已通过的测试**。AutoFA 在 `GLM-5.3`（**35 笔失败中占 9 笔**）、`Kimi K3`（**47 笔失败中占 10 笔**，且在同一题发明了完全相同的规则）与 `Qwen 3.8`（**48 笔失败中占 10 笔**）中都抓到了这一行为。

<figure class="mfig-frame">
<img src="/images/nvidia-autofa/hf_fig2.avif" width="1200" height="937" alt="DeepSWE v1.1 上 GLM-5.3 自行发明未明述规则并删除通过测试的真实追踪记录" loading="lazy" />
<figcaption>FIG 02 // NVIDIA AutoFA 官方发布文章示例（DeepSWE v1.1，GLM-5.3）：智能体编造了任务规范不存在的严格条件，并移除原本已经通过的测试。来源：huggingface.co/blog/nvidia/autofa。</figcaption>
</figure>

## 系统架构与源码深度剖析

AutoFA 支持直接读取本地 **NeMo Gym** 与 **Harbor** 评估文件夹，或远端 **Evaluation Run Description Language（EvalRDL）** 应用程序接口（API）运行结果，并协调 **五大核心工作流**：

1. **预检：作弊检测**（`autofa preflight cheating`）— 先用快速规则模式扫描通过与失败的 rollout（查询 `git` 历史、抓取参考修复、修改既有测试、添加跳过标记），再将被标记的 rollout 交给**不知道通过/失败结果的盲测 LLM 审查员**，输出*作弊（Cheated）*、*可能导致通过（Could have caused a pass）*与*受污染通过（Contaminated pass）*统计。
2. **失败探索（自底向上）**（`autofa new` / `autofa run`）— 通过 **Claude Code** 或 **Codex 命令行界面（CLI）** 启动智能体研究循环，阅读追踪记录、提出重复失败机制假设、编写可复用 Python 检测器与无评分辅助函数（helper），进行分层抽样或全量扫描评分，最后交由独立因果行为审查员验证**检测器遵循度（`behavior_purity`）**。
3. **效率指标分析**（`--analysis-output efficiency`）— 对比正确与错误 rollout 在 token 组成（输入、缓存、未缓存、推理、回答、输出、总计）、上下文长度、助手回合数、工具调用次数与实际/模拟美元成本上的差异。统计显著性摘要要求至少有 20 笔正确与 20 笔错误 rollout（`p < 0.05` 搭配效应量阈值）。
4. **分类法归类（自顶向下）**（`autofa classify`）— 将每笔失败 rollout 指派至 `taxonomy_v1.json`（53 个叶节点）中**唯一一个**最早未恢复失败模式，支持 **6 种审查组合**：`{llm, agentic}` 初审 × `{off, llm, agentic}` 二次复审。
5. **量规检测（Rubric Detection）**（`autofa detect`）— 独立于通过/失败结果之外，将版本化的 Markdown 准则量规（例如内置的 `premature_termination_v0.md`，代码 `PT`）应用至所有成功与失败的 rollout。默认 `evidence_scope: trace_only` 会对审查员隐藏奖励分数、评分器与验证器输出。

<figure class="mfig-frame">
<img src="/images/nvidia-autofa/autofa-overview.svg" width="1200" height="600" alt="NVIDIA AutoFA 官方端到端架构流程图" loading="lazy" />
<figcaption>FIG 03 // NVIDIA AutoFA 官方总览图：本地 NeMo Gym / Harbor 文件夹与远端 EvalRDL 运行记录如何进入探索、评分、独立审查与持久化检测器库。来源：github.com/NVIDIA/AutoFA。</figcaption>
</figure>

<figure class="mfig-frame">
<img src="/images/nvidia-autofa/fig01-architecture-five-workflows.zh-hans.svg" width="1200" height="640" alt="AutoFA 五个顶层 src 包、内部 MCP 工具服务器与五大协作评估工作流架构图" loading="lazy" />
<figcaption>FIG 04 // <code>src/</code> 下五组顶层包架构图，呈现 EvalRDL 规范表格、内部 MCP 服务器与 Claude Code / Codex 框架驱动器如何支撑 AutoFA 的五大工作流。</figcaption>
</figure>

### 顶层包布局（`src/`）

仓库 `src/` 目录由五组高内聚的 Python 包组成（GitHub 统计含 12.25 MB Python，外加单文件离线 HTML 报告与追踪查看器）：

- `src/autofa/` — 核心工具包、CLI（`autofa.cli:main`）、流程编排、指标、分类法与终端界面（14 个子包约 301 份 `.py` 文件，外加 20 个根模块）。
- `src/autofa_library_server/` — 本地/共享 FastAPI 库与追踪浏览服务器（默认 `http://127.0.0.1:8765`）。
- `src/evalrdl_schema/` — 内置的 EvalRDL 规范追踪结构领域特定语言（DSL），涵盖 `v11`–`v17`。
- `src/evalrdl_readers/` — 内置读取器，将 NeMo Gym、Harbor、Codex、Pi、NeMo Evaluator、NeMo Skills 与批次转换器统一转译为 EvalRDL 规范表格。
- `src/evalrdl_export/` 与 `src/evalrdl_trace/` — 追踪导出、一致性检查、组装与交互式 HTML 追踪查看器路由。

### `src/autofa/` 全部 14 个子包一览

| 子包 | `.py` 文件数 | 核心职责与代表模块 |
| :--- | ---: | :--- |
| `core/` | 9 | 本地化、配置与运行时工具 |
| `data/` | 58 | 数据集标识、Parquet/Polars 存储、本地导入、EvalRDL 远端 API、轨迹/产物访问、语音/图像/PDF 传输、分组管理、`evalrdl_efficiency.py` |
| `detectors/` | 9 | 独立量规检测工作流（`autofa detect`）、`rubric.py`、`agentic.py`、`pipeline.py`、`evidence.py`、内置 `rubrics/premature_termination_v0.md` |
| `harness/` | 15 | **Claude Code**（`claude.py`）与 **Codex CLI**（`codex.py`、`codex_app_server.py`）驱动器、模型目录、token 用量统计 |
| `llm/` | 11 | 兼容 OpenAI 的 HTTP 端点中枢（`hub.py`、`responses.py`、`windowing.py`），支持 Responses API、Decisions API 与 Chat Completions 回退 |
| `mcp/` | 14 | 内部 MCP 工具服务器（`server.py`、`tools_data.py`、`tools_eval.py`、`tools_helpers.py`、`tools_library.py`、`tools_repair.py`、`tools_classifier.py`、`tools_artifacts.py`） |
| `metrics/` | 49 | 检测器评分与反馈（`ppv_at_pi0`、`task_recall`、`recall`、`behavior_purity`）、主张编译与校准、行为审查员、预过滤、Pareto 排序与修复验证 |
| `preflight/` | 10 | 插件注册表（`registry.py`）、`cheating/` 流程（`detector.py`、`pipeline.py`、`report.py`、`rubric.md`、`cli.py`）与 `classifiers.py` 就绪探针 |
| `reports/` | 7 | 离线单文件 HTML 报告生成器（`failure_cards.py`、`efficiency_card.py`、`ordering.py`） |
| `session/` | 65 | 探索循环编排（`runner.py`、`campaign_policy.py`、`family_discovery.py`、`polishing.py`、`repair_workflow.py`、`round_stagnation.py`、`supervision.py`、`usage_estimates.py`） |
| `taxonomy/` | 20 | `taxonomy_v0.json`（41 叶）与 `taxonomy_v1.json`（53 叶）、`classifier.py`、`agentic_review.py`、`pipeline.py`、`trace_digest.py`、`report.py`、`outcome_evidence.py` |
| `ui/` | 18 | 交互式终端菜单（`prompt-toolkit` + `rich`）、活动视图、库浏览器、LLM 与分类法设置 |
| `util/` | 12 | 共用辅助函数 |
| `wizard/` | 4 | 交互式数据集与分析深度设置向导 |

### 双层框架驱动、内部 MCP 工具层与 `autofa-driver` 技能

AutoFA 严格区分两种框架：**受测框架（evaluated harness）**是产生基准测试记录的智能体循环；**AutoFA 框架（AutoFA harness）**则是执行失败调查的 Claude Code 或 Codex CLI。调查期间，AutoFA 框架通过内部 **MCP 工具服务器**（`src/autofa/mcp/server.py`）调用 `get_trajectory`、`search_trajectory`、`get_trajectory_context`、`get_trace_record`、`submit_helper`、`test_helper`、`submit_function` 与 `read_parsed_field` 等分页检查工具，避免将数 MB 的完整日志盲目塞入上下文。

在 CLI 之上，AutoFA 还附带了一个**外层宿主智能体技能（outer host-agent skill）**：[`agent-skills/autofa-driver/SKILL.md`](https://github.com/NVIDIA/AutoFA/blob/main/agent-skills/autofa-driver/SKILL.md)（在 Claude Code 中调用 `/autofa-driver`，在 Codex 中调用 `$autofa-driver`）。它规范了宿主编码智能体如何解析目标、检查有效配置（`config inspect` / `config prepare`）、分别调整探索/行为审查/LLM 检测器三种角色的模型与推理强度、以 10 分钟为默认周期监控任务进度，以及解读实测 token 与费用记录。更重要的是，该文件明确禁止将 `autofa-driver` 放入 AutoFA 内部的 `skill_paths` 或审查上下文中，保持编排层与调查层的清晰隔离。

## 核心算法与反作弊工程

AutoFA 与单纯“把 50 份失败日志丢给 LLM 总结”的最大差异，在于其背后的统计校准、探索多样性与执行安全设计。

### 1. String Seed of Thought（SSoT）探索多样化

LLM 探索循环很容易在多轮迭代中收敛到少数显而易见的假设。AutoFA 默认启用 **String Seed of Thought（SSoT）**（`exploration_ssot = true`、`exploration_seed = 42`），源自论文 *String Seed of Thought: Prompting LLMs for Distribution-Faithful and Diverse Generation*（`arXiv:2510.21150`）。通过注入可复现的种子字符串，系统能引导智能体在各轮探索中发掘更多元的失败机制。

### 2. 检测器评分与加权几何平均排序

每个候选 Python 检测器（`detect(item) -> bool`）都会以四项核心指标进行评估：

- **覆盖率（`recall`）**：被标记的失败 rollout 占总失败尝试数的比例。
- **任务召回率（`task_recall`）**：至少有一笔匹配观察值的不同失败任务数 ÷ 所有不同失败任务数。
- **标准化精确率（`ppv@π₀`）**：将阳性预测值（Positive Predictive Value，PPV）标准化到固定参考失败率 `π₀ = 0.30`，使不同通过率的基准测试可以直接比较精确率。
- **检测器遵循度（`behavior_purity`）**：由独立行为审查员验证被标记的案例是否真的展现了该检测器声称的因果机制（可选 `behavior_strictness`：`behavioral`、`contextual` 或默认 `causal`）。

为了防止单一指标被投机优化（例如全部返回 `True` 来拉高召回率），AutoFA 采用 `["ppv_at_pi0", "task_recall", "behavior_purity"]` 的**加权几何平均**（`objective_rank = "geometric_mean"`）进行排序：

- **默认召回优先（Recall）权重**：`[20, 50, 30]`
- **精确率优先（Precision）权重**：`[50, 20, 30]`

只要精确率、任务召回率或因果遵循度任何一项崩塌，几何平均分数就会大幅下降。

### 3. 自动审查调度闸门

为了避免把昂贵的审查员 token 浪费在噪声过高的检测器上，AutoFA 依据 `ppv@π₀` 自动管控因果审查调度：

| `ppv@π₀` 区间 | 自动调度动作 |
| :--- | :--- |
| `< 0.40` | 延后标准审查；优先修复检测器精确率 |
| `0.40 <= ppv@π₀ < 0.70` | 延后自动标准审查；优先修复精确率，或改跑 `review_mode="diagnostic"`（最多抽检 3 个案例） |
| `>= 0.70` | 只要有可用匹配案例，便自动调度标准因果审查 |

### 4. 反作弊字段策略、超时正则防护、辅助函数与弃权机制

- **反作弊字段策略（`detector_fields = "content"`）**：检测器默认仅能读取可迁移的内容字段（`prompt_text`、`response_text`、`chain_of_thought`、`reasoning_*`）与已记录的执行证据。评分器、审查与标签字段（`judge_text`、`hb_scoring_details_json`、`tests_status`、`labels`）会被拦截，确保检测器能直接套用至 SFT 训练数据或无标签的线上流量。
- **超时正则表达式防护**：检测器内的 `re` 匹配会路由至 `regex` 引擎并加上默认 **0.1 秒超时**。超时模块函数与编译后模式默认持有 Python 全局解释器锁（Global Interpreter Lock，GIL），避免其他线程消耗该笔匹配的 CPU 预算，降低灾难性回溯（catastrophic backtracking）风险。
- **可组合辅助函数与显式的 `library.abstain(...)`**：确定性的解析与抽取逻辑应存放在无评分的 `helpers.json`（`uses_helpers`），不包含任何失败主张或晋升阈值；LLM 判断则留在消费端检测器（`detect(item, llm_client=None)`）。当证据缺失、被截断或语义模糊时，检测器必须调用 `library.abstain(reason)` 而非返回 `False`，让弃权样本与阴性预测分离统计，并计算保守的召回率/假阳性率（False Positive Rate，FPR）边界。
- **长追踪滑动窗口**：重叠窗口默认为 **`512,000` 个字符**（约 100K–150K 输入 token，密集代码可达约 270K）。过大的单一事件会被切分为多个分块，确保长轨迹的中段内容不会被静默丢弃。

### 5. 自动升级分类器阶梯与任务默认策略

在 `defaults.toml` 中，AutoFA 内置三阶 `classifier_profiles` 配置：

- `luna_medium`：`openai/openai/gpt-6-luna`（`reasoning_effort = "medium"`）
- `sol_medium`：`azure/openai/gpt-6.1-sol`（`reasoning_effort = "medium"`）
- `sol_high`：`azure/openai/gpt-6.1-sol`（`reasoning_effort = "high"`）

在自底向上探索任务中，`campaign_policy.py` 的默认参数为：`mode = "finish_on_target"`、`round_limit = 5`、`coverage_target = 0.8`（针对 `failed_attempts`）、`checkpoint_every_rounds = 3`、`min_failure_modes = 4`、`discovery_stall_rounds = 3`、`discovery_plateau_patience = 6`。此外，`pyproject.toml` 强制执行 `pytest-cov` 覆盖率棘轮 **`fail_under = 87.9`**、`ruff==0.17.4`（McCabe 复杂度上限 25）、`pyright==1.1.414`、`detect-secrets==1.5.0`，以及分层、许可证头与开发者来源认证（Developer Certificate of Origin，DCO）检查。

## 交互中心分类法的演进（`v0` → `v1`）

AutoFA 的自顶向下分类器构建于 Scale AI 的 *Model or Harness? An Interaction-Centric Taxonomy for Localizing Agent Failures*（`arXiv:2607.28802`，`CC-BY-4.0`）。该分类法定义了 **10 个系统组件**（`model`、`owner`、`grader`、`third_party`、`context`、`memory`、`tool`、`peer_or_subagent`、`local_environment`、`external_environment`），并遵循**最早未恢复失败归因原则（earliest-unrecovered-failure rule）**：

> 从观察到的系统级失败出发，向后回溯并标记执行再也无法恢复的最早失败点；后续错误皆视为下游症状。

`taxonomy_v0.json` 原封不动保留了 Scale AI 附录 B（**41 个叶节点**），但在实际多模态基准测试中，NVIDIA 发现过于宽泛的类别会掩盖关键差异。在四大视觉基准（BabyVision、ChartMuseum、CharXiv、ChartQA Pro）上，平均有 **55%** 的失败起于看错图片、**8%** 属于任务或评分器缺陷；在 **BabyVision** 上，单一的 `Observation failure` 桶子就吞掉了 **89%** 的失败（**CharXiv** 亦达 **58%**）。

<figure class="mfig-frame">
<img src="/images/nvidia-autofa/hf_fig4.avif" width="1200" height="604" alt="四大视觉基准测试在 Scale AI v0 分类法下的主要失败成因分布" loading="lazy" />
<figcaption>FIG 05 // Scale AI v0 分类法在四大视觉基准上的分布（取自 NVIDIA AutoFA 发布文章）：宽泛的观察失败类别在 BabyVision（89%）与 CharXiv（58%）占据绝大多数，掩盖了具体失误类型。来源：huggingface.co/blog/nvidia/autofa。</figcaption>
</figure>

为了解决粒度不足的问题，AutoFA 推出了包含 **53 个叶节点**的 **`taxonomy_v1.json`**（新增 13 个叶节点、替代 1 个旧节点 `OWN-RSN`）：

| 变更群组 | 数量 | 叶节点代码与定义 |
| :--- | ---: | :--- |
| **视觉观察**（新增） | **+5** | `OBS-STR`（布局/结构）、`OBS-OBJ`（对象/属性）、`OBS-VAL`（数值/关系）、`OBS-TXT`（文本）、`OBS-LNK`（视觉关联） |
| **推理**（替代 `OWN-RSN`） | **+6（−1）** | `RSN-CMS`（替换题目要求的规则或量值）、`RSN-SOB`（正确规则套用到错误范围）、`RSN-UAI`（无依据的前提或限制）、`RSN-INF`（无效推断或可答性判断）、`RSN-STM`（空间变换执行错误）、`RSN-OTH`（其他有证据的推理失败） |
| **评分器错误**（新增） | **+2** | `GRD-REF`（参考解答错误）、`GRD-EQV`（拒绝等价正确答案） |

<figure class="mfig-frame">
<img src="/images/nvidia-autofa/fig02-taxonomy-and-scoring-gates.zh-hans.svg" width="1200" height="650" alt="分类法从 v0（41 叶）扩充至 v1（53 叶）与 ppv@π₀ 审查调度闸门图解" loading="lazy" />
<figcaption>FIG 06 // 左：<code>taxonomy_v0.json</code>（41 叶）扩充至 <code>taxonomy_v1.json</code>（53 叶）的精确变化。右：管控自动因果审查的三段式 <code>ppv@π₀</code> 闸门与加权几何平均目标。</figcaption>
</figure>

在同一批 `Nemotron 3.5 Super VL` 失败案例上套用 `taxonomy_v1.json` 后，BabyVision 原本单一的 89% 观察失败立即被拆解为 **43%** 布局/结构（`OBS-STR`）、**31%** 对象/属性（`OBS-OBJ`）与 **11%** 数值关系（`OBS-VAL`）。在 CharXiv 上，**38%** 指向数值判读（`OBS-VAL`），同时有高达 **11%** 其实是**错误的参考解答（`GRD-REF`）**——那是基准测试的漏洞，而不是模型的错误。

<figure class="mfig-frame">
<img src="/images/nvidia-autofa/hf_fig5.avif" width="1200" height="1055" alt="Scale AI v0 与 AutoFA v1 在 Nemotron 3.5 Super VL 失败案例上的前后对照图" loading="lazy" />
<figcaption>FIG 07 // 升级前后对照（Nemotron 3.5 Super VL，取自 NVIDIA AutoFA 发布文章）：从 <code>taxonomy_v0.json</code> 升级至 <code>taxonomy_v1.json</code> 后，宽泛的观察失败被精准拆解，并在 CharXiv 揭露了 11% 的错误参考解答（<code>GRD-REF</code>）。来源：huggingface.co/blog/nvidia/autofa。</figcaption>
</figure>

## 官方基准测试与 LiveCodeBench v6 实测剖析

### A. AutoFA 对比单轮编码智能体基线（4,110 笔失败尝试）

在发布文章中，NVIDIA 使用同一批来自 `Nemotron 3.5 Super VL`（横跨 BabyVision、ChartMuseum、CharXiv、ChartQA Pro）的 **4,110 笔失败尝试**，对比 AutoFA 与单轮（one-pass）编码智能体基线：

| 评估设定 | 指标 | AutoFA | 单轮基线 |
| :--- | :--- | ---: | ---: |
| **个别基准分开运行** | 优质失败模式数量 | **31** | 1 |
| **个别基准分开运行** | 检测器遵循度（LLM 审查验证） | **78–90%** | 60–69% |
| **个别基准分开运行** | 精确率 | 0.75–0.97 | 0.75–0.97 |
| **个别基准分开运行** | 几何平均（BabyVision） | **0.91** | 0.61 |
| **个别基准分开运行** | 几何平均（ChartQA Pro） | **0.63** | 0.59 |
| **四大基准合并单次运行（4,110 笔）** | 几何平均 | 0.75 | 0.75 |
| **四大基准合并单次运行（4,110 笔）** | 覆盖率（基线含 5 个宽泛检测器） | 53% | **63%** |
| **四大基准合并单次运行（4,110 笔）** | 检测器遵循度（`behavior_purity`） | **0.88** | 0.75 |
| **四大基准合并单次运行（4,110 笔）** | 优质失败模式数量 | **7** | 0 |

合并运行时可以看到一个关键权衡：单轮基线写出 5 个过于宽泛的检测器，虽然拉高了原始覆盖率（63% 对 53%），但有**高达四分之一（25%）的标记结果根本不符合其声称的机制**（遵循度 0.75 对 0.88），因此产出的优质失败模式为 **0**，而 AutoFA 为 **7**（个别基准分开运行更是 **31 对 1**）。在 ChartQA Pro 上，由于题目本身缺陷存在上限，任何模型端检测器都停留在 0.63 对 0.59 附近。

<figure class="mfig-frame">
<img src="/images/nvidia-autofa/hf_fig6.avif" width="1200" height="1028" alt="AutoFA 与单轮编码智能体基线在 4,110 笔失败尝试上的官方对比图" loading="lazy" />
<figcaption>FIG 08 // 官方基准对比图（Nemotron 3.5 Super VL，4,110 笔失败尝试，取自 NVIDIA AutoFA 发布文章）：分开运行时 AutoFA 找到 31 个优质失败模式，远胜单轮基线的 1 个。来源：huggingface.co/blog/nvidia/autofa。</figcaption>
</figure>

### B. 仓库内置 LiveCodeBench v6 报告（`eval_data/example_reports/`）

仓库内置三份完整的 **LiveCodeBench v6**（`livecodebench/v6_2408_2505/cascade`）HTML 报告——每个模型各 **1,362 笔已评分 rollout**——使用 **GPT-6.1 Sol**（`codex_restricted`，agentic 初审 + agentic 二审，`taxonomy_v1.json`）完成分析。直接提取 `inkling.html`、`glm.html` 与 `super.html` 内嵌 JSON 可得：

| 模型 | 评分总数 | 通过（通过率） | 失败数 | 模型错误 | 评分器错误 | 未归因 | 前段主要失败模式（笔数/占失败比例） |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- |
| `thinkingmachines/Inkling-Small`（`inkling-small-bf16-8cc5877b`） | 1,362 | 1,202 (88.25%) | 160 | 98 | **26** | 36 | `RSN-INF` 44 (27.5%)、`no_supported_failure` 36 (22.5%)、`GRD-EQV` 22 (13.8%)、`RSN-OTH` 20 (12.5%)、`RSN-UAI` 13 (8.1%)、`OWN-SAT` 9 (5.6%)、`OWN-IF` 8 (5.0%)、`GRD-REF` 4 (2.5%) |
| `zai-org/GLM-5.3-Flash`（`glm-5.3-flash`） | 1,362 | 1,098 (80.62%) | 264 | 140 | **20** | 104 | `no_supported_failure` 104 (39.4%)、`CTX-ST` 99 (37.5%)、`RSN-OTH` 17 (6.4%)、`GRD-EQV` 17 (6.4%)、`OWN-IF` 10 (3.8%)、`RSN-INF` 9 (3.4%)、`RSN-SOB` 4 (1.5%)、`GRD-REF` 3 (1.1%) |
| `nvidia/NVIDIA-Nemotron-3.5-Super-VL-120B-A12B-BF16` | 1,362 | 1,205 (88.47%) | 157 | 108 | **26** | 23 | `RSN-INF` 39 (24.8%)、`OWN-SAT` 29 (18.5%)、`no_supported_failure` 23 (14.6%)、`GRD-EQV` 23 (14.6%)、`RSN-SOB` 15 (9.6%)、`RSN-OTH` 12 (7.6%)、`RSN-UAI` 6 (3.8%)、`GRD-REF` 3 (1.9%) |

**最关键的发现：**横跨三个模型的 **581 笔失败 rollout** 中，有 **72 笔（12.4%）其实是评分器错误**——包括 62 笔 `GRD-EQV`（*拒绝等价正确答案*：22 + 17 + 23）与 10 笔 `GRD-REF`（*参考解答错误*：4 + 3 + 3）。如果没有自动化失败分析，团队平均每八个失败案例就会错怪模型一次。

*三份报告的证据完整度分布：*
- **Inkling-Small**：完整 **70**、部分 **79**、不足 **11**
- **GLM-5.3-Flash**：完整 **109**、部分 **148**、不足 **7**
- **Nemotron-3.5-Super-VL**：完整 **95**、部分 **57**、不足 **5**

<figure class="mfig-frame">
<img src="/images/nvidia-autofa/fig03-benchmarks-and-lcb-breakdown.zh-hans.svg" width="1200" height="620" alt="AutoFA 对比单轮基线指标以及 LiveCodeBench v6 三大模型的责任归属分布图" loading="lazy" />
<figcaption>FIG 09 // 左/上：官方 HF 基准对比指标。右：内置 LiveCodeBench v6 共 581 笔失败 rollout 的责任归属分布，其中 72 笔（12.4%）源自评分器错误（<code>GRD-EQV</code> 与 <code>GRD-REF</code>）。</figcaption>
</figure>

<figure class="mfig-frame">
<img src="/images/nvidia-autofa/inkling.avif" width="1200" height="1123" alt="Inkling-Small 在 LiveCodeBench v6 上的 AutoFA 离线 HTML 报告截图" loading="lazy" />
<figcaption>FIG 10 // 内置离线 HTML 报告截图（<code>eval_data/example_reports/inkling.png</code>），呈现 <code>thinkingmachines/Inkling-Small</code> 在 LiveCodeBench v6 上的责任归属、证据完整度与可下钻的失败模式列表。来源：github.com/NVIDIA/AutoFA。</figcaption>
</figure>

## 安装、CLI 命令与源码示例

### 环境需求

- **Python `>=3.12`**（已在 3.12、3.13、3.14 以及 macOS/Linux 测试）与 [`uv`](https://docs.astral.sh/uv/getting-started/installation/)
- 已登录的 **Claude Code** 或 **Codex CLI**（`codex login`，或通过 `codex_auth = "endpoint"` 使用端点鉴权）
- 兼容 OpenAI 的 HTTP 端点，供 LLM 审查员与 LLM 检测器使用（在 `.env` 配置 `LLM_API_KEY`，并通过 **Settings > LLM endpoints** 设置）
- 可选组件（未内置）：FFmpeg/PyAV（音视频）、LibreOffice（Office 文档渲染）。图像编解码库（Pillow、`pypdfium2`）**已内置**。
- 本地运行**不需要本地 GPU**，所有推理均在配置的 API 或框架端点执行。

### 快速启动与常用 CLI 命令

```bash
# 克隆仓库并启动交互式终端界面
git clone https://github.com/NVIDIA/AutoFA.git
cd AutoFA
uv sync --python 3.12 --inexact
uv run --no-sync autofa
```

```bash
# 批量失败探索
uv run --no-sync autofa run --config examples/run-configs/frontier-23859c40d27a4c84.yaml

# 预检作弊检测（本地文件夹或 EvalRDL API run）
autofa preflight cheating --input ./eval-results
autofa preflight cheating --api-run RUN_UUID --screen-only

# 自顶向下分类法归类（支持 6 种审查组合）
autofa classify --input ./eval-results --first-pass llm --second-pass agentic
autofa classify --api-run RUN_UUID --all

# 独立量规检测（例如提前终止代码 PT）
autofa detect PT --api-run RUN_UUID --all
autofa detect ./my-rubric.md --input ./eval-results --resume

# 仅跑效率指标分析，或与失败探索合并运行
autofa new --analysis-output efficiency
autofa new --analysis-output agent --analysis-output efficiency

# 运行内置 LiveCodeBench v6 教程示例
mkdir -p eval_data/uncompressed
zstd -dc eval_data/inkling.tar.zst | tar -xf - -C eval_data/uncompressed
export AUTOFA_HOME="$PWD/.tmp/autofa-eval-data"
uv run --no-sync autofa run --config eval_data/inkling.yaml --once
```

### 检测器源码示例（`docs/detectors.md`）

检测器将确定性的无评分辅助函数（`helpers.call`）与可选的 LLM 验证器（`llm_client.classify_options`）结合，并以显式的 `library.abstain(...)` 处理证据不足的情况：

```python
def detect(item, llm_client=None):
    candidates = helpers.call("candidates", item)
    if candidates["status"] != "ok" or not candidates["complete"]:
        library.abstain("required evidence is unavailable or incomplete")
    if not candidates["value"]:
        return False
    evidence = helpers.render_passages(candidates, max_chars=12000)
    if not evidence["complete"]:
        library.abstain("candidate evidence exceeds the verifier budget")
    if llm_client is None or not getattr(llm_client, "available", True):
        library.abstain("LLM endpoint is unavailable")
    reply = llm_client.classify_options(
        evidence["text"], "Does the quoted evidence show the specific target behavior?",
        options=["yes", "no", "insufficient_evidence"],
        focus="full", max_chars=evidence["budget_chars"],
    )
    if reply == "insufficient_evidence":
        library.abstain("verifier could not decide")
    return reply == "yes"
```

### 分类 YAML 配置文件示例（`eval_data/inkling.yaml`）

```yaml
version: 2
workflow: classification

source:
  local_folder: uncompressed/inkling

selection:
  per_run: 1362
  sample: first
  seed: 0
  cache: outputs/inkling/evidence

taxonomy:
  runs:
    - first_pass: agentic
      second_pass: agentic
      judges:
        - name: gpt-6.1-sol-agentic-updated
          harness: codex
          workers: 4
          output: outputs/inkling/classifications.jsonl
      report:
        output: outputs/inkling/report.html
```

## 已知局限、安全性注意事项与术语速查表

在将 AutoFA 引入敏感或生产评估流程之前，请留意以下官方明确记录的局限：

- **研究预览（Alpha）**：代码、配置格式与输出结构均可能在不兼容的情况下变更。分析结论由 AI 智能体生成，用于调整训练或修改基准测试前必须经过人工复核。
- **检测器执行无操作系统沙箱**：生成的 Python 检测器未在 OS 级沙箱内隔离运行；此外本地 Library 服务器（`src/autofa_library_server/`）采用**共享配置令牌（shared profile token）**，任何持有该令牌者均可读写该配置。
- **初始读取占用内存**：首次导入本地评估文件夹时会将运行数据载入内存；极大的 rollout 可能超出 hydration 批次预算，补齐缺失的元数据标签目前也会重新读取原始日志。
- **数据隐私**：被选取的追踪内容会发送至你所配置的外部 LLM 提供商与智能体框架端点。
- **未内置音视频与 Office 转换**：FFmpeg、PyAV 与 LibreOffice 需自行安装。
- **作弊预检适用范围**：作弊量规主要针对智能体编程任务（如 SWE-bench、Terminal-Bench）；其他任务类型不会获得裁定。在测试中“新增代码行”（例如提前 `return` 跳过测试）目前不会被既有测试修改规则捕获，仅能检测修改/删除既有行或新增跳过标记。
- **不可忽视的未解长尾**：即使升级到 `taxonomy_v1.json`，`no_supported_failure` 在 `GLM-5.3-Flash` 仍占 **39.4%**（104/264）、`Inkling-Small` 占 **22.5%**（36/160）、`Nemotron-3.5-Super-VL` 占 **14.6%**（23/157）——这正是为什么自底向上的失败探索依然不可或缺。

### 术语速查表

| 术语/缩写 | 说明 |
| :--- | :--- |
| **AutoFA** | Automated Failure Analysis（自动化失败分析）—— NVIDIA 开源的模型与智能体框架失败诊断工具，并非 FlashAttention。 |
| **Rollout** | 模型或智能体对单一基准任务的一次完整尝试，包含追踪记录、奖励分数与评分器证据。 |
| **Trace / Trajectory** | 单笔 rollout 中按时间记录的事件序列（提示词、推理步骤、工具调用、工具返回与产出文件）。 |
| **EvalRDL** | Evaluation Run Description Language —— AutoFA 内置的规范追踪结构、读取器、导出器与查看器套件。 |
| **NeMo Gym / Harbor** | AutoFA 原生支持读取的本地评估框架。 |
| **Harness（框架）** | 执行模型的智能体循环脚手架。AutoFA 区分 **AutoFA 框架**（执行调查的 Claude Code / Codex）与**受测框架**。 |
| **MCP** | Model Context Protocol（模型上下文协议）—— AutoFA 提供给探索与审查智能体的内部工具接口。 |
| **SSoT** | String Seed of Thought（`arXiv:2510.21150`）—— 通过种子字符串让探索假设更加多元的提示技术。 |
| **`ppv@π₀`** | 标准化阳性预测值（精确率），重缩放至固定参考失败率 `π₀ = 0.30` 以利跨基准比较。 |
| **检测器遵循度（`behavior_purity`）** | 经独立 LLM 审查员确认确实展现该声称因果机制的标记案例比例。 |
| **因果审查（Causal Review）** | 检查声称机制是否确实造成未恢复失败的独立审查阶段（默认 `behavior_strictness = "causal"`）。 |
| **`OWN-SAT`（妥协/Satisficing）** | 智能体选择“勉强够用”或不完整的解法，而非完全满足任务要求。 |
| **`GRD-EQV` / `GRD-REF`** | 评分器错误分类代码：`GRD-EQV` 拒绝等价正确答案；`GRD-REF` 使用错误参考解答。 |
| **`no_supported_failure`** | 失败 rollout 缺乏足够证据可归因至任何最早未恢复失败模式时的输出结果。 |
| **LiveCodeBench / DeepSWE** | AutoFA 内置 HTML 报告（`v6_2408_2505/cascade`）与官方文章（`DeepSWE v1.1`）采用的编程基准测试。 |
| **BabyVision / CharXiv / ChartMuseum / ChartQA Pro** | AutoFA 官方发布文章分析的多模态视觉与图表推理基准测试。 |
| **GIL** | Global Interpreter Lock（全局解释器锁）—— 超时正则匹配期间默认持有此锁以保护单次调用的超时预算。 |
| **SFT / RL** | 监督微调（Supervised Fine-Tuning）/强化学习（Reinforcement Learning）。 |
| **DCO** | Developer Certificate of Origin（开发者来源认证）—— 由 `tools/check_dco.py` 强制检查。 |
| **VL** | Vision-Language（视觉语言）—— 同时处理图像与文本的多模态模型（例如 `Nemotron 3.5 Super VL`）。 |
| **BF16 / `bf16` 与 `A12B`** | Brain Floating Point 16 位权重精度（`BF16`），以及混合专家架构（MoE）中激活的 12B 参数规模（`120B-A12B`）。 |
| **PT（`premature_termination`）** | 内置独立量规代码，通过 `autofa detect PT` 在通过与失败的 rollout 中检测提前终止行为。 |
| **FPR** | False Positive Rate（假阳性率）—— 检测器评分时与弃权样本（`library.abstain(...)`）分离统计的保守边界。 |
| **CLI / API / JSONL / YAML** | 命令行界面 / 应用程序接口 / JSON Lines 追踪日志格式 / YAML 运行配置文件格式。 |
| **`CC-BY-4.0` / `Apache-2.0`** | AutoFA 双重许可：源码采用 `Apache-2.0`；文档、提示词、技能与素材采用 `CC-BY-4.0`。 |
| **SWE-bench / Terminal-Bench** | AutoFA 预检作弊量规主要针对的智能体软件工程编程基准测试。 |
| **FFmpeg / PyAV** | 可选音视频解码库（PyAV 为 FFmpeg 的 Python 绑定），未随 AutoFA 内置。 |

<p class="mfig-source-note"><strong>一手原始链接汇总：</strong> <a href="https://github.com/NVIDIA/AutoFA" target="_blank" rel="noopener noreferrer">NVIDIA/AutoFA（GitHub）</a> · <a href="https://github.com/NVIDIA/AutoFA/releases/tag/v0.1.0" target="_blank" rel="noopener noreferrer">Release v0.1.0</a> · <a href="https://github.com/NVIDIA/AutoFA/blob/main/agent-skills/autofa-driver/SKILL.md" target="_blank" rel="noopener noreferrer">agent-skills/autofa-driver/SKILL.md</a> · <a href="https://github.com/NVIDIA/AutoFA/blob/main/eval_data/README.md" target="_blank" rel="noopener noreferrer">eval_data/README.md</a> · <a href="https://huggingface.co/blog/nvidia/autofa" target="_blank" rel="noopener noreferrer">AutoFA: Towards Targeted AI Improvement</a> · <a href="https://arxiv.org/abs/2607.28802" target="_blank" rel="noopener noreferrer">Model or Harness? An Interaction-Centric Taxonomy for Localizing Agent Failures</a> · <a href="https://arxiv.org/abs/2510.21150" target="_blank" rel="noopener noreferrer">String Seed of Thought: Prompting LLMs for Distribution-Faithful and Diverse Generation</a></p>
