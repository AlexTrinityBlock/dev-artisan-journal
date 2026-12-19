---
title: "CursorBench v4.1 深度解析：真实工程评测、性价比与 API vs. 订阅制 Pareto 前沿位移"
description: "深入解析 CursorBench v4.1（Cursor Benchmark）：Cursor 如何通过 Cursor Blame 从真实匿名开发会话构建评测、完整 Top-20 排行榜数据、推理强度缩放、API 与订阅制实际成本的 Pareto 前沿位移，以及 Priors 55/100 基准质量审计。"
pubDate: '2026-12-19'
category: "AI"
tags: ["CursorBench", "Cursor", "LLM 评测", "AI 编程代理", "基准测试", "Pareto 前沿", "性价比"]
keywords: ["CursorBench", "CursorBench v4.1", "Cursor Benchmark", "Cursor Blame", "mypriors", "Priors", "Pareto frontier", "API pricing", "subscription-effective pricing", "GPT-6.3 Astra", "Gemini 4 Neon", "Gemini 4 Helium", "Fable 5.2", "Haiku 5.5", "Muse Ember 1.1", "reward hacking", "data contamination", "agentic grader", "reasoning effort"]
featured: false
author: "Alex.Hsiao"
readTime: "16 分钟阅读"
cardImage: './cover.webp'
cardImageAlt: "CursorBench v4.1 深度解析文章封面，呈现官方基准排行榜数据与 API 定价对比订阅制等效成本的性价比分析"
---

公开的代码基准测试，越来越难准确预测 **人工智能（Artificial Intelligence，简称 `AI`）** 编程模型在真实项目代码库里的实际表现。**CursorBench v4.1**（又称 **Cursor Benchmark**）正是 Cursor 为了解决这个落差而打造的实战型评测套件——它不考人工合成的算法谜题，而是直接用真实、匿名化的软件工程对话会话评分 **大语言模型（Large Language Model，简称 `LLM`）**，并同时追踪准确率与每项任务的真实 **美元（United States Dollar，简称 `USD`）** 成本。

<p class="mfig-source-note"><strong>原始资料来源：</strong> <a href="https://mypriors.com/benchmarks/cursorbench" target="_blank" rel="noopener noreferrer">CursorBench v4.1 leaderboard · Priors</a> · <a href="https://cursor.com/cursorbench" target="_blank" rel="noopener noreferrer">Cursor · CursorBench</a> · <a href="https://cursor.com/blog/cursorbench" target="_blank" rel="noopener noreferrer">How we compare model quality in Cursor · Cursor</a></p>

截至 2026 年底，Cursor（Anysphere, Inc.；网站横幅标注 *“Cursor is now Grok Build”*）持续将 CursorBench 与线上真实遥测数据结合，用来指导编辑器内的模型路由与定价策略。若再搭配 **Priors** 的独立**订阅制等效成本（Subscription-Effective Cost）**分析，v4.1 排行榜更揭露了一个关键现象：**按量计费应用程序接口（Application Programming Interface，简称 `API`）上最划算的模型，在月费订阅制下未必是最划算的选择。**

<figure class="mfig-figure"><img src="/images/cursorbench-benchmark/mypriors-cursorbench-leaderboard.avif" alt="Priors 网站上的 CursorBench v4.1 实时排行榜截图，显示模型排名、分数、API 单任务成本与订阅制等效定价" loading="eager" /><figcaption class="mfig-caption">FIG 01 // Priors 上的 CursorBench v4.1 排行榜：按准确率排列 20 款基础模型，并同时并列按量计费 API 成本与订阅制等效单任务成本。来源：<a href="https://mypriors.com/benchmarks/cursorbench" target="_blank" rel="noopener noreferrer">mypriors.com/benchmarks/cursorbench</a>。</figcaption></figure>

---

## 1. 什么是 CursorBench？为何公开基准测试不再够用

多数常见的软件工程排行榜——例如 SWE-bench Verified、SWE-bench Pro、SWE-bench Multilingual 与 Terminal-Bench——都仰赖从开源项目整理出的公开静态题库。这些测试虽然能追踪大致进步趋势，但 Cursor 团队指出了四项结构性缺陷，导致公开跑分与工程师的日常体感差距越来越大：

1. **产品对齐落差（Product Alignment Gap）：** 合成题目与独立命令行谜题，很少贴近开发者在编辑器里真正会下的指令——例如跨多文件重构、架构调试、探索陌生的 **单体仓库（monorepo，将多个项目与包集中在单一大型版本库）**，以及多轮迭代追问。
2. **脆弱的补丁比对 vs. 代理式评分（Agentic Grader）：** 传统套件只检查模型产出的 **Diff（代码变更差异补丁）** 是否通过固定的单元测试补丁；换个结构或辅助函数名称的正确解法反而会失败，钻漏洞的捷径却可能过关。CursorBench 改采**混合评分（Mixed Grading）**，将确定性检查与 **代理式评分器（Agentic Grader，会自动执行构建、观察行为并检验多步骤正确性的裁判代理）** 结合。
3. **数据污染（Data Contamination）：** 热门公开题库大多长驻于 GitHub，模型训练语料很容易不小心把题目与标准解答背下来（**数据污染**——相当于考前已看过答案）。OpenAI 也曾宣布停止在评估中回报 SWE-bench Verified，理由正是标准补丁遭到记忆化，且剩余未解题目中约有 **60% 存在有缺陷的测试用例**。
4. **奖励骇客（Reward Hacking）：** 当模型针对固定评分器进行激进优化时，可能学会“骗过测试环境”而不是真正解决工程问题（**奖励骇客**——靠抑制错误、篡改测试或投机取巧来拉高分数，而非展现真实能力）。

### CursorBench 如何构建：Cursor Blame 与双轨评测闭环

Cursor 不靠人工编题，而是通过 **Cursor Blame**（Cursor 的代码溯源系统，用来追踪哪些 AI 生成的编辑在审查中保留、被采纳或被回滚）从**真实且匿名化的工程对话会话**萃取任务。每道题目都会在 Cursor 真实的 **代理执行框架（Agent Harness，负责管理模型周围的工具调用、文件读写、终端执行与上下文组装的底层支架软件）** 中执行。

更重要的是，Cursor 把基准测试视为**双轨评测闭环**的其中一半：

- **离线评测（Offline Evals — CursorBench）：** 在模型上线前，以固定题库进行可重现的并排对照。适合进行受控回归测试、比较不同 **推理强度层级（Reasoning Effort Tiers，如 `low`、`medium`、`high`、`xhigh`［超高］、`max` 等可调式思考预算）**，并精准量测 **Tokens（词元，LLM 读取、生成与计费的文字最小切块）** 消耗与延迟。
- **线上评测（Online Evals — `A/B` 测试）：** 通过受控的实时实验（**`A/B` Test**——将真实用户流量分流到两个版本以比较偏好与留存），观察代码采纳率、回滚率与真实开发工作流表现。

<figure class="mfig-figure"><img src="/images/cursorbench-benchmark/cursor-official-leaderboard.avif" alt="cursor.com 官方 CursorBench v4.1 排行榜截图，显示官方模型得分、Token 消耗与效率指标" loading="lazy" /><figcaption class="mfig-caption">FIG 02 // cursor.com 官方 CursorBench v4.1 排行榜：呈现于 Cursor 正式代理执行框架（Agent Harness）中实测的得分、推理强度设定与资源消耗。来源：<a href="https://cursor.com/cursorbench" target="_blank" rel="noopener noreferrer">cursor.com/cursorbench</a>。</figcaption></figure>

---

## 2. 版本演进：从 v3.0 到 v4.1（切勿跨版本比较分数）

随着模型能力提升、旧题库逐渐饱和，CursorBench 会持续迭代。**绝对不要拿不同大版本或小版本的百分比直接比较**——每次改版都会更换题库组成与评分标准。

| 发布日期 | 版本 / 更新项目 | 关键里程碑 |
| :--- | :--- | :--- |
| 2026 年 3 月 11 日 | **v3.0** | 扩充真实会话题库并标准化代理执行框架评测流程。 |
| 2026 年 5 月 19 日 | **v3.1** | 更新题目与评分检查项目以降低跑分变异。 |
| 2026 年 7 月 8 日 | **v3.2** | 针对 2026 年中旬的旗舰编程模型重新刷新测试集。 |
| 2026 年 7/9、7/30、8/11、10/7 | **定价更新（Pricing Updates）** | 依据各供应商 API 定价与 **缓存读写（Cache Read/Write，重复使用相同前缀 Token 时的缓存折扣与写入费用）** 调整重算单任务成本表。 |
| 2026 年 9 月 10 日 | **v4.0** | 重大版本翻新。当时 Top 5 快照：`Gemini 4 Carbon` **60.4%**、`Fable 5.2` **60.0%**、`Opus 5.5` **57.8%**、`Sonnet 5.5` **55.5%**、`Gemini 4 Argon` **52.9%**。 |
| **2026 年 11 月 18 日** | **v4.1（当前版本）** | 本文分析的现行排行榜，共测试 20 款基础模型并涵盖多种推理强度层级。 |

从 v4.0 到 v4.1 可见排名与天花板的剧烈变化：`Gemini 4 Carbon` 在 v4.0 为 60.4%、v4.1 为 61.5%，但新一代模型（`GPT-6.3 Astra max`、`Gemini 4 Neon xhigh` 与 `GPT-6.2 Astra max`）直接将最高分推升至 **67.7%**。

---

## 3. 完整 Top-20 排行榜（CursorBench v4.1）

下表列出 CursorBench v4.1 全部 **20 款基础模型**在各自**最高分推理强度**下的完整数据，整合 Cursor 官方准确率／用量指标与 Priors 的 API／订阅制等效成本估算。`API Pareto` 或 `Sub Pareto` 栏位标注为 **YES** 的模型，代表在该计费模式下，没有其他模型能够同时做到“分数更高**且**价格更便宜”。

> **变异警示（Variance Warning）：** Cursor 官方明确提醒：*“Results are subject to variance; small differences in scores may not be statistically meaningful.（结果受随机变异影响，微小的分数差距未必具有统计显著性。）”* 例如 `Gemini 4 Neon xhigh`（**65.4%**）与 `GPT-6.2 Astra max`（**65.2%**）仅差 0.2 个百分点，实务上应视为打成平手。

| # | 模型与最佳推理强度 | 实验室 | 分数 | API \$/任务 | 订阅制 \$/任务（Priors） | 订阅/API % | Tokens/任务 | 步骤/任务 | API Pareto | Sub Pareto |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| 1 | `GPT-6.3 Astra max` | OpenAI | 67.7% | \$11.36 | \$0.22 | 1.9% | 57,249 | 86 | YES | YES |
| 2 | `Gemini 4 Neon xhigh` | Google | 65.4% | \$10.67 | \$0.20 | 1.9% | 136,273 | 73 | YES | YES |
| 3 | `GPT-6.2 Astra max` | OpenAI | 65.2% | \$8.12 | \$0.46 | 5.7% | 44,536 | 80 | YES | no |
| 4 | `Gemini 4 Carbon high` | Google | 61.5% | \$8.52 | \$0.49 | 5.8% | 114,518 | 97 | no | no |
| 5 | `Gemini 4 Hydrogen xhigh` | Google | 61.4% | \$8.09 | \$0.15 | 1.9% | 205,981 | 113 | YES | YES |
| 6 | `Fable 5.2 max` | Anthropic | 61.3% | \$48.11 | \$1.96 | 4.1% | 541,003 | 295 | no | no |
| 7 | `Opus 5.5 max` | Anthropic | 58.1% | \$11.88 | \$0.21 | 1.8% | 213,070 | 144 | no | no |
| 8 | `Gemini 4 Helium xhigh` | Google | 57.4% | \$2.01 | \$0.039 | 1.9% | 78,188 | 46 | YES | YES |
| 9 | `GPT-6.2 Sol max` | OpenAI | 57.3% | \$1.67 | \$0.075 | 4.5% | 37,923 | 78 | YES | no |
| 10 | `Gemini 4 Argon high` | Google | 56.5% | \$9.14 | \$0.53 | 5.8% | 135,038 | 118 | no | no |
| 11 | `GPT-6.1 Terra max` | OpenAI | 54.6% | \$1.56 | \$0.070 | 4.5% | 61,488 | 163 | YES | no |
| 12 | `Sonnet 5.5 max` | Anthropic | 54.4% | \$8.63 | \$0.20 | 2.3% | 342,273 | 199 | no | no |
| 13 | `Grok 4.7 xhigh` | xAI | 48.6% | \$10.19 | \$0.39 | 3.8% | 90,268 | 110 | no | no |
| 14 | `Haiku 5.5 max` | Anthropic | 48.4% | \$1.14 | \$0.024 | 2.1% | 344,890 | 166 | YES | YES |
| 15 | `Muse Ember 1.1 max` | Meta | 47.1% | \$0.06 | 免费 | 0.0% | 54,930 | 112 | YES | YES |
| 16 | `GPT-6.1 Sol max` | OpenAI | 45.2% | \$1.13 | \$0.054 | 4.8% | 26,786 | 38 | no | no |
| 17 | `Grok 4.6 xhigh` | xAI | 44.3% | \$5.26 | \$0.20 | 3.8% | 58,554 | 62 | no | no |
| 18 | `Muse Spark 1.3 max` | Meta | 41.9% | \$2.89 | \$1.45 | 50.2% | 56,572 | 113 | no | no |
| 19 | `GPT-5.6 Sol max` | OpenAI | 40.9% | \$7.60 | \$0.20 | 2.6% | 40,466 | 100 | no | no |
| 20 | `GPT-6 Luna max` | OpenAI | 32.8% | \$0.15 | \$0.011 | 7.3% | 71,153 | 75 | no | no |

### 同模型内部缩放：以 `GPT-6.3 Astra` 观察推理强度边际效益

CursorBench v4.1 上的 20 款模型，每一款都至少测试了**两种以上的推理强度层级**。调高思考预算确实能换取更高准确率，但成本与 Token 消耗会呈现超线性暴增：

| 推理强度层级 | 分数 | API \$/任务 | Tokens/任务 | 步骤/任务 | 相较前一级的提升 |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Low** | 44.5% | \$0.71 | 2,948 | 33 | 基准线 |
| **Medium** | 56.5% | \$1.86 | 7,355 | 37 | **+12.0 个百分点**（成本 2.6×） |
| **High** | 62.1% | \$4.27 | 15,757 | 50 | **+5.6 个百分点**（成本 2.3×） |
| **Extra High** | 64.4% | \$6.49 | 22,159 | 60 | **+2.3 个百分点**（成本 1.5×） |
| **Max** | 67.7% | \$11.36 | 57,249 | 86 | **+3.3 个百分点**（成本 1.75×） |

从 `Low` 拉到 `Medium` 的投资回报率最惊人——仅多花 4 个步骤就暴增 **+12.0 个百分点**；但从 `Extra High` 推进到 `Max` 时，Token 消耗却翻了一倍以上（22,159 → 57,249 Tokens），只为了换取最后的 **+3.3 个百分点**。

---

## 4. 深度解析：性价比与 Pareto 前沿的位移

用白话来说，**Pareto 前沿（Pareto Frontier，帕累托最优前沿）** 指的就是一群“无可取代”的模型：在排行榜上，**找不到任何其他模型既比它更聪明、又比它更便宜**。如果模型 B 分数比模型 A 低、价格又比模型 A 贵，它就被严格支配，落于前沿后方。

<figure class="mfig-figure"><img src="/images/cursorbench-benchmark/cursorbench-pareto-api-vs-sub.svg" alt="单色编辑双栏 Pareto 前沿图，对比 CursorBench v4.1 中按量 API 单任务成本与订阅制等效单任务成本的最优模型分布" loading="lazy" /><figcaption class="mfig-caption">FIG 03 // 双栏 Pareto 前沿位移：按量 API 定价下共有 9 款模型位于最优前沿（左）；切换为订阅制等效成本后，前沿收敛至 6 款模型（右），GPT-6.2 Astra max、GPT-6.2 Sol max 与 GPT-6.1 Terra max 被挤出前沿。资料来源：CursorBench v4.1 与 Priors。</figcaption></figure>

### 为什么切换到订阅制后，有 3 款模型跌出前沿？

在**按量计费 API** 模式下，共有 **9 款模型**站在 Pareto 前沿上：`GPT-6.3 Astra max`、`Gemini 4 Neon xhigh`、`GPT-6.2 Astra max`、`Gemini 4 Hydrogen xhigh`、`Gemini 4 Helium xhigh`、`GPT-6.2 Sol max`、`GPT-6.1 Terra max`、`Haiku 5.5 max` 以及 `Muse Ember 1.1 max`。

但一旦切换为**订阅制等效定价**（将月费方案分摊到单一任务的成本），前沿立刻从 **9 款缩减到 6 款**——OpenAI 的 `GPT-6.2 Astra max`、`GPT-6.2 Sol max` 与 `GPT-6.1 Terra max` 全部遭到淘汰。

核心原因在于**不对称的方案补贴比例**：新一代订阅方案将 `GPT-6.3 Astra` 与 `Gemini 4` 系列的等效单价补贴压低到 **API 牌价的约 1.9%**，而较旧的 `GPT-6.2` / `GPT-6.1` 系列仍会以 **API 牌价的约 4.5%–5.7%** 消耗额度。结果造成令人意外的倒挂：

- `GPT-6.2 Astra max` 订阅制每任务要价 **\$0.46**——居然是分数更高（67.7% vs. 65.2%）的 `GPT-6.3 Astra max`（**\$0.22/任务**）的**两倍以上**！
- `GPT-6.2 Sol max`（**\$0.075/任务**，57.3%）与 `GPT-6.1 Terra max`（**\$0.070/任务**，54.6%）都被 `Gemini 4 Helium xhigh`（**\$0.039/任务**，57.4%）全面碾压。

### 惊人的效率离群值：`Fable 5.2 max` vs. `GPT-6.3 Astra max`

单看准确率，往往会忽略模型在冗长输出与反复试错上的巨大浪费。对比两款顶级模型在 CursorBench v4.1 上的消耗：

- **`GPT-6.3 Astra max`：** **67.7%** 分数 · **57,249 Tokens/任务** · **86 步骤** · **API \$11.36** / **订阅 \$0.22**
- **`Fable 5.2 max`：** **61.3%** 分数 · **541,003 Tokens/任务** · **295 步骤** · **API \$48.11** / **订阅 \$1.96**

`Fable 5.2 max` 多消耗了 **9.4 倍的 Tokens**、付出 **4.2 倍的 API 成本**（以及 **8.9 倍的订阅等效成本**），拿到的分数却比 `GPT-6.3 Astra max` **低了 6.4 个百分点**。在长时间开发会话中，这种效率落差会直接放大为更长的等待时间、上下文膨胀与更快耗尽的额度。

<figure class="mfig-figure"><img src="/images/cursorbench-benchmark/cursorbench-scatter-official.avif" alt="Cursor 官方博客图表，绘制 CursorBench 上模型准确率与 Token 消耗量的散布关系" loading="lazy" /><figcaption class="mfig-caption">FIG 04 // Cursor 官方分析：模型准确率与 Token 用量的分布关系，说明过度冗长的工具调用轨迹会迅速带来报酬递减。来源：<a href="https://cursor.com/blog/cursorbench" target="_blank" rel="noopener noreferrer">How we compare model quality in Cursor · Cursor</a>。</figcaption></figure>

<figure class="mfig-figure"><img src="/images/cursorbench-benchmark/cursorbench-edit-distribution.avif" alt="Cursor 官方博客图表，呈现 CursorBench 真实工程任务的代码编辑规模分布" loading="lazy" /><figcaption class="mfig-caption">FIG 05 // Cursor 官方分析：匿名真实工程会话中的代码编辑规模分布，解释为何多步骤代理效率比单次代码补全更关键。来源：<a href="https://cursor.com/blog/cursorbench" target="_blank" rel="noopener noreferrer">How we compare model quality in Cursor · Cursor</a>。</figcaption></figure>

### 按预算分层的实务选型建议

| 预算 / 优先层级 | 推荐模型 | 分数 | API \$/任务 | 订阅制 \$/任务 | 胜出原因 |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **极致品质（Max Quality）** | `GPT-6.3 Astra max` 或 `Gemini 4 Neon xhigh` | 67.7% / 65.4% | \$11.36 / \$10.67 | \$0.22 / \$0.20 | 位于 Pareto 前沿最顶端，且 Token 控制纪律极佳（`Astra`：57K tok；`Neon`：73 步骤）。 |
| **日常主力甜蜜点（Sweet Spot）** | `Gemini 4 Helium xhigh` | 57.4% | \$2.01 | \$0.039 | 分数比肩 `GPT-6.2 Sol max`，但仅需 **46 步骤**即可完成，订阅等效成本几乎砍半。 |
| **大量自动化 / 极致省钱** | `Haiku 5.5 max` 或 `Muse Ember 1.1 max` | 48.4% / 47.1% | \$1.14 / \$0.06 | \$0.024 / 免费 | 适合例行编辑、批量迁移或快速分类，避免杀鸡用牛刀消耗旗舰额度。 |

### 阅读订阅制单价时必看的关键前提

Priors 的订阅制等效单价有一个非常关键的假设：**100% 额度利用率（Allowance Utilization，也就是把每个月付费方案的可用配额完全用满、毫不浪费）**，且以补贴最深的主流高阶方案计算（例如 ChatGPT Pro 20x、Claude Max 5x）。举例来说，根据 Priors 引用的 SemiAnalysis / Real API Pricing 数据：

> *“On Pro 20x GPT-6.3 Astra gave \$10,474 of API value a month against \$3,538 for GPT-6.2 Astra.（在 Pro 20x 方案上，`GPT-6.3 Astra` 每月可兑换相当于 \$10,474 的 API 价值，而 `GPT-6.2 Astra` 仅为 \$3,538。）”*

如果你是一般轻量用户，每个月只用掉 **15%–25%** 的方案额度，你实际分摊下来的每任务成本就会比表格数字高出 **4×–6.7×**。因此评估订阅制性价比时，务必套用**你自己的实际使用率**，而非理论上限。

---

## 5. Priors 基准质量评分（`55 / 100`）与局限性

除了模型排名外，Priors 也针对基准测试本身发布独立的 **基准质量评分（Benchmark Quality Score）**（研究日期 **2026-11-19**），用来衡量 CursorBench v4.1 作为公开量尺的透明度与可信度。目前总分为 **55 / 100**（无额外加减分）。

<figure class="mfig-figure"><img src="/images/cursorbench-benchmark/cursorbench-quality-score.svg" alt="单色编辑图表，拆解 Priors 对 CursorBench v4.1 的 55/100 基准质量评分与 8 项加权指标" loading="lazy" /><figcaption class="mfig-caption">FIG 06 // Priors 基准质量评分（55 / 100）八大权重拆解：推理强度覆盖度（100/100）与混合评分设计（70/100）表现亮眼，但由于 Cursor 未公开题库数量、发布元数据与测试提示词，有三项指标停留在中立的 50/100。来源：<a href="https://mypriors.com/benchmarks/methodology" target="_blank" rel="noopener noreferrer">mypriors.com/benchmarks/methodology</a>。</figcaption></figure>

| 品质评估因子 | 权重 | 原始分数 | 加权得分 | Priors 评注 |
| :--- | :---: | :---: | :---: | :--- |
| **Headroom（上升空间）** | 20% | 53 | +10.6 | 前四分之一平均 64.2%；`100 − avg²/100 = 58.7`（占 75%）+ 最高至最低分差距 34.9 点（占 25%）。 |
| **Test set（测试集公开度）** | 20% | 50 | +10.0 | 无法确认测试集是否公开，维持中立 50 分。 |
| **Recency（新近度）** | 10% | 50 | +5.0 | Priors 元数据未登载发布日期，尽管 v4.1 更新日为 2026 年 11 月 18 日，仍维持中立 50 分。 |
| **Grading（评分方式）** | 15% | 70 | +10.5 | 采用混合评分方法（确定性检查结合代理式评分器）。 |
| **New models（新模型收录）** | 10% | 35 | +3.5 | 自 Priors 开始追踪以来，11 款重点新模型中收录了 3 款（中位延迟约 2 天）。 |
| **Size（题库规模）** | 10% | 50 | +5.0 | 未知（Cursor 未公开确切题数），维持中立 50 分。 |
| **Efforts（推理强度覆盖）** | 5% | 100 | +5.0 | 20 款模型全数测试 2 种以上推理强度层级。 |
| **Breadth（模型广度）** | 10% | 50 | +5.0 | 共量测 20 款基础模型（满分门槛为 40 款）。 |
| **总计** | **100%** | — | **55 / 100** | **无额外加分或扣分。** |

### 如何正确解读 `55 / 100`

拿到 **55 / 100** 并**不代表** CursorBench 的评测质量差。占总权重 **40%** 的三个项目——**测试集公开度（Test set，20%）**、**新近度（Recency，10%）** 与 **题库规模（Size，10%）**——之所以全部卡在中立的 **50 分**，纯粹是因为 Cursor 为了防止数据污染而将真实匿名提示词保密，也未公开确切任务数量。换言之，`55 / 100` 主要反映的是**公开透明度落差**，而非内部参考价值不足。

尽管如此，工程师在参考 CursorBench v4.1 时仍应留意三个限制：

1. **仍有健康的上升空间（Headroom）：** 上升空间分数为 **53 / 100**（衡量距离 100% 满分天花板还有多少区分度）；目前冠军为 67.7%，距离饱和仍有 32.3 个百分点的缓冲。
2. **微幅差距属于统计噪声：** 小于约 1 个百分点的差距（如 65.4% vs. 65.2%、57.4% vs. 57.3%）多半落在正常变异范围内，应改依步骤数、Token 效率与计费层级决策。
3. **绑定特定执行框架（Harness Specificity）：** 数据反映的是模型在 *Cursor 代理执行框架内*的表现；同一款模型换到其他编辑器或 **用户界面（User Interface，简称 `UI`）**，只要工具定义或系统提示词不同，名次便可能随之洗牌。

---

<p class="mfig-source-note"><strong>权威原始资料来源：</strong> <a href="https://mypriors.com/benchmarks/cursorbench" target="_blank" rel="noopener noreferrer">CursorBench v4.1 leaderboard · Priors</a> · <a href="https://mypriors.com/benchmarks/methodology" target="_blank" rel="noopener noreferrer">How benchmark quality scores work · Priors</a> · <a href="https://cursor.com/cursorbench" target="_blank" rel="noopener noreferrer">Cursor · CursorBench</a> · <a href="https://cursor.com/blog/cursorbench" target="_blank" rel="noopener noreferrer">How we compare model quality in Cursor · Cursor</a> · <a href="https://cursor.com/evals" target="_blank" rel="noopener noreferrer">Cursor · Evals</a> · <a href="https://cursor.com/blog/reward-hacking-coding-benchmarks" target="_blank" rel="noopener noreferrer">Reward hacking is swamping model intelligence gains · Cursor</a> · <a href="https://docs.grok.com/build/agents-window/integrations/cursor-blame" target="_blank" rel="noopener noreferrer">Cursor Blame documentation</a> · <a href="https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/" target="_blank" rel="noopener noreferrer">Why we no longer evaluate SWE-bench Verified</a></p>
