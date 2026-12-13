---
title: "2026 秋季开源 AI 生态全景解析：Hugging Face《State of Open Source: Fall 2026》深度导读"
description: "深度解析 Hugging Face 2026 年秋季开源生态报告（附全部 34 张官方图表）：Hub 已汇聚超 300 万模型、100 万数据集与 150 万 Spaces；开源模型以约十分之一成本紧追闭源前沿仅 2–5 个月；编码 Agent 贡献七分之一新建仓库，主权 AI 与科研、机器人数据集呈 15 倍爆发式增长。"
pubDate: 2026-12-02T16:24:41+01:00
category: "AI"
tags: ["Hugging Face", "开源 AI", "生态报告", "机器人", "AI 评测", "主权 AI"]
keywords: ["Hugging Face", "State of Open Source 2026", "开源 AI 生态", "主权 AI", "Coding Agents", "机器人数据集", "AI 评测", "LLMOps", "AI 工程师", "机器学习工程师"]
featured: false
author: "Alex.Hsiao"
readTime: "18 min read"
cardImage: "./cover.webp"
cardImageAlt: "Hugging Face 2026 秋季开源生态报告官方封面：戴毛帽的吉祥物与分析仪表板"
---

# 2026 秋季开源 AI 生态全景解析：Hugging Face《State of Open Source: Fall 2026》深度导读

2026 年 11 月 30 日，Hugging Face 团队（Ian Reynolds、Avijit Ghosh、Brigitte Tousignant、Adina Yakefu 与 Irene Solaiman）发布了季度重磅生态报告《State of Open Source on Hugging Face: Fall 2026》。由于开源 AI 的演进速度持续加快，这项原本按年或半年更新的生态盘点已提升至季度频率——本报告延续了 [2026 年夏季版](https://huggingface.co/blog/state-of-open-models-summer-2026)、[2026 年春季版](https://huggingface.co/blog/huggingface/state-of-os-hf-spring-2026) 以及 [2025 年生态概览](https://huggingface.co/blog/evijit/hf-hub-ecosystem-overview) 的分析脉络，系统梳理了 Hugging Face Hub 上的社区指标以及学术论文、评测基准与 Agent 工具链等外围生态变化。

<p class="mfig-source-note"><span class="mfig-source-label">原文来源</span> 本文深度导读自 Hugging Face 官方团队于 2026 年 11 月 30 日发布的报告 <a href="https://huggingface.co/blog/huggingface/state-of-os-hf-fall-2026" target="_blank" rel="noopener noreferrer">State of Open Source on Hugging Face: Fall 2026</a>（作者：Ian Reynolds、Avijit Ghosh、Brigitte Tousignant、Adina Yakefu、Irene Solaiman）。</p>

<section class="mfig-lead">
  <div class="mfig-lead-head">
    <span class="card-tag">HF ECOSYSTEM // FALL 2026</span>
    <p class="mfig-lead-kicker">300 万模型 · 100 万数据集 · 150 万 Spaces</p>
    <h3 class="mfig-lead-title">开源模型以约 1/10 成本紧追前沿，具身智能与 Agent 成为新引擎。</h3>
    <p class="mfig-lead-sub">从中国与西方开源模型竞速、编码 Agent 成为 Hub 一等公民，到主权 AI 与 15 倍增长的机器人及评测数据集，2026 秋季开源生态已全面突破聊天机器人边界。</p>
  </div>
  <div class="mfig-lead-grid">
    <div class="mfig-card">
      <div class="mfig-tag">01 / 前沿差距与成本</div>
      <h4>落后 2–5 个月，成本仅约 1/10</h4>
      <p>GLM-5.2 输出价格仅为 Claude Fable 5 的约十分之一，GLM-5.3 与 Kimi K3 在 DeepSWE 达成 69% 任务解决率，直逼闭源 70%–74%。</p>
      <div class="mfig-meta">3M+ MODELS · ~10X CHEAPER</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-tag">02 / 开发者与 Agent 浪潮</div>
      <h4>1/7 新建仓库由 Agent 发起</h4>
      <p>Qwen3.8-27B 首月斩获超 1.3 万点赞创下历史纪录；MCP、工具与 Agent 类 Spaces 占比从 2024 年的 3% 跃升至 20%。</p>
      <div class="mfig-meta">MCP · HARNESS · 180K+ DERIVATIVES</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-tag">03 / 机器人、科研与主权 AI</div>
      <h4>机器人与评测数据集年增 15 倍</h4>
      <p>机器人跃居 Hub 任务榜第 2 位；科研数据集同比暴涨超 4 倍；韩国主权模型总下载突破 3000 万，法国 Mistral 持续领跑。</p>
      <div class="mfig-meta">15X ROBOTICS · SOVEREIGN AI</div>
    </div>
  </div>
</section>

在展开详细章节前，报告用四项核心信号概括了 2026 年秋季的生态转折点：

1. **开源模型采纳速度创历史新高**：Qwen 发布的 Qwen3.8-27B 在上线首月即获得超过 13,000 个 Hugging Face 点赞（Likes），创下所有模型发布的最快增速纪录，并在三个月内突破 18,000（接近 1.9 万）。目前最受喜爱的开源模型多数来自中国实验室（Qwen、Kimi、DeepSeek）。整体而言，开源模型仅落后闭源前沿几个月，而使用成本大约只有十分之一。
2. **西方开源前沿迎来密集爆发**：今年秋季，Thinking Machines、Mistral、Meta、NVIDIA 与 Reflection 接连推出多款社区热门模型，点赞数迅速攀升。
3. **主权 AI 与开源成为默认搭档**：法国 Mistral、瑞士 Apertus 以及韩国国家 AI 冠军项目接连交出旗舰级开源答卷。
4. **开源浪潮冲出聊天机器人范畴**：Hugging Face 上的机器人数据集与 AI 评测数据集在一年内双双实现了 **15 倍** 增长。

---

## 1. 开源规模增长与前沿差距（Open Source Growth & Frontier Gap）

社区与仓库规模正以前所未有的速度扩张。目前 Hugging Face Hub 已托管超过 **300 万个公开模型**、**100 万个数据集** 以及 **150 万个 Spaces**，今年仅前十个月的新增仓库估算就达到了约 **200 万个**。

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-01.avif" alt="Hugging Face Hub 公开模型数量增长趋势图，突破 300 万大关" width="1400" height="816" loading="lazy" /><figcaption>图 1：Hugging Face Hub 公开模型仓库持续高速增长，总计已超过 300 万个。</figcaption></figure>

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-02.avif" alt="Hugging Face Hub 公开数据集数量增长趋势图，突破 100 万" width="1400" height="816" loading="lazy" /><figcaption>图 2：Hub 公开数据集规模增长曲线，2026 年已稳步站上 100 万+ 量级。</figcaption></figure>

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-03.avif" alt="Hugging Face Hub Spaces 应用数量增长趋势图，突破 150 万" width="1400" height="816" loading="lazy" /><figcaption>图 3：Hub 上交互式应用 Spaces 数量突破 150 万，今年前 10 个月全站新增仓库约 200 万。</figcaption></figure>

### 开源模型距离闭源前沿究竟有多近？

开源模型已在代码生成与工具调用（Tool Use）领域与顶尖闭源系统正面对抗，同时对高性能 AI 的定价形成了巨大下行压力。根据 [AI World 综合榜单（Composite Leaderboard）](https://aileaderboard.franri.dev/scatter?logo=1&color=white&view=date) 的数据，领先开源模型与达到同等分数的闭源模型之间，按不同基准测试计算仅存在 **2 到 5 个月** 的时间差。

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-04.avif" alt="AI World 综合榜单开源与闭源模型得分随时间推移对比散点图" width="1118" height="658" loading="lazy" /><figcaption>图 4：AI World 综合榜单显示，领先开源模型通常仅落后闭源前沿 2 至 5 个月。</figcaption></figure>

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-05.avif" alt="开源与闭源模型在输出 Token 价格与能力表现上的对比图" width="1110" height="644" loading="lazy" /><figcaption>图 5：开源模型在维持高水准能力的同时，将 Token 推理成本压低至闭源模型的约十分之一。</figcaption></figure>

以 [GLM-5.2](https://huggingface.co/zai-org/GLM-5.2) 为例，它在 Design Arena 的单轮 HTML 网页设计评测中 [超越了 Claude Fable 5](https://notes.designarena.ai/how-glm-5-2-beat-fable-5-at-website-design/)，而其标称输出 Token 价格仅为每百万 **4.40 美元**，对比后者的 **50 美元**，成本基本上只有十分之一。前沿不仅在能力上推进，也在可负担性上推进，使同等预算内能够落地的 AI 应用大幅增加。

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-06.avif" alt="开源模型在代码与 Agent 基准（DeepSWE 等）上的任务解决率与单任务成本对比" width="932" height="564" loading="lazy" /><figcaption>图 6：在代码与 Agent 评测中，GLM-5.3 与 Kimi K3 在任务解决率上紧咬闭源旗舰，单任务成本低约 70%。</figcaption></figure>

在编码与智能体（Agentic）评测中，开源模型已稳居前沿或准前沿梯队：

- **Kimi K3 官方评测**：在 [Moonshot 公布的 Kimi K3 评测结果](https://huggingface.co/moonshotai/Kimi-K3#3-evaluation-results) 中，该模型在 GPQA Diamond 上取得 **93.5%**，追平 GPT-5.5 并逼近 GPT-5.6 Sol 的 **94.1%**；在 Terminal-Bench 2.1 上达到 **88.3%**，与 Claude Fable 5（88.0%）和 GPT-5.6 Sol（88.8%）处于同一水平（注：各家报告的终端评测使用了不同的 Harness 框架）。
- **独立软件工程评测（DeepSWE）**：在统一采用 `mini-swe-agent` 框架的 [DeepSWE 九月榜单](https://deepswe.datacurve.ai/) 上，[GLM-5.3](https://huggingface.co/zai-org/GLM-5.3) 与 [Kimi K3](https://huggingface.co/moonshotai/Kimi-K3) 均取得了 **69%** 的任务解决率，紧随 Claude Fable 5 的 **70%** 与榜首的 **74%**。成本优势同样延伸至任务粒度：GLM-5.3 平均每项任务仅花费 **3.99 美元**，而 Fable 5 为 **13.41 美元**——仅 1 个百分点的完成率差距，换来了约 **70%** 的成本降幅。

不过，开源追赶在不同领域并不均衡，**科学研究领域** 仍存在明显差距。2026 年 10 月发布的 [Artificial Analysis Intelligence Index v5](https://artificialanalysis.ai/articles/artificial-analysis-intelligence-index-v5) 引入了 Terminal-Bench-Science 与难度更高的 CritPt 物理基准子集，二者合计占总指数的四分之一权重。发布初期，开放权重模型中表现最强的 [DeepSeek V4.1 Flash](https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1017) 1017 与 [GLM-5.3](https://huggingface.co/zai-org/GLM-5.3) 综合得分为 **32**，而 Claude Opus 5.5 为 **58**；在测试 70 项科研工作流的 Terminal-Bench-Science 上，DeepSeek V4.1 Flash 1017 以 **13%** 领跑开放权重阵营，GPT-6 Astra 则达到 **63%**，多数参测开源模型低于 10%。

尽管如此，报告认为这一差距正在快速收窄：在垂直领域基准 [BioMysteryBench](https://llm-stats.com/benchmarks/biomysterybench) 上，[Kimi K3.1](https://huggingface.co/moonshotai/Kimi-K3.1-Pro) 已拿到 **80.6%**（对比 Claude Opus 5.5 的 89.3%）；同时，[使用科研数据进行中期训练（Midtraining）](https://huggingface.co/spaces/HuggingFaceBio/Carbon-X-Release) 以及 [面向特定领域的 Harness 框架](https://huggingface.co/blog/dlouapre/physics-intern) 等开源技术，正在保持科研开放性的同时迅速缩小分差。

---

## 2. 开放数据集：机器人跃居第 2，地理空间暴涨 19 倍（Open Datasets）

2026 年 5 月，Hugging Face 公开数据集总量突破 **110 万**，印证了可共享数据对于开源 AI 持续成长的核心价值。数据集上传依然高度去中心化：**81%** 来自个人用户，**19%** 来自机构组织。虽然机构上传占比不大，但它们贡献了 Hub 历史总计 **38 亿次下载** 中的一半；2025 年 2 月至 2026 年 9 月间，Hub 数据集总下载量几乎翻了三倍。

### 机器人数据集的爆发

过去一年最显著的结构性变化之一是**机器人数据集（Robotics Datasets）**的井喷。机器人任务在 Hub 约 50 个模型任务类别中的排名，从 2022 年的 **第 40 位** 跃升至 2026 年的 **第 2 位**——如今由成千上万名开发者录制自家机器人上传的数据集，数量已超越除「文本生成」之外的所有其他任务类别。

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-07.avif" alt="Hugging Face 机器人数据集任务排名从 2022 年第 40 名跃升至 2026 年第 2 名" width="1400" height="741" loading="lazy" /><figcaption>图 7：机器人数据集在 Hub 任务分类中的排名从 2022 年的第 40 位一路攀升至 2026 年的第 2 位，仅次于文本生成。</figcaption></figure>

### 数据集模态分布

Hub 上最热门的数据模态涵盖文本、图像、音频、视频、表格、时间序列、3D、文档与地理空间数据。2026 年 8 月至 10 月间，**文本** 仍是最大类别（新增 **63,199** 个带标签数据集），其次是 **表格**（**48,633** 个）和 **视频**（**22,728** 个）。值得关注的是，同比增速最快的模态是 **地理空间（Geospatial）** 数据，一年内增长近 **19 倍**，反映出业界对将真实世界地理与环境数据引入 AI 开发的浓厚兴趣。

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-08.avif" alt="2026 年 8 至 10 月各模态新增数据集数量及地理空间数据近 19 倍同比增速" width="964" height="776" loading="lazy" /><figcaption>图 8：文本、表格与视频领跑新增数据集总量，而地理空间数据以近 19 倍的年增速成为黑马。</figcaption></figure>

---

## 3. 开源开发者都在用什么？（What are Open Builders Using?）

随着开发者基数扩大，热门模型的点赞、衍生微调与下载量都呈现出全新的增长曲线。

### 热度、地域格局与点赞曲线

2026 年，新发布模型收获点赞的速度达到了前所未有的水平。从地域分布来看，2026 年最受喜爱的模型迅速演变为以**中国实验室研发的模型为主导**，美国模型的热度则呈周期性波动；与此同时，Black Forest Labs 的 Flux-1 依然维持极高热度，后续衍生变体与新发布不断反哺原仓库的互动量。

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-09.avif" alt="2026 年热门开源模型点赞数增速对比曲线" width="1400" height="480" loading="lazy" /><figcaption>图 9：2026 年新发布开源模型的社区点赞增速显著加快，头部模型在上线初期即呈陡峭爬坡。</figcaption></figure>

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-10.avif" alt="2026 年 Hugging Face 最受喜爱模型的研发机构地域分布变化" width="1024" height="768" loading="lazy" /><figcaption>图 10：2026 年最受社区欢迎的开源模型已由中国团队主导，美国与欧洲实验室多点开花。</figcaption></figure>

目前 Hugging Face 上点赞数排名第一的模型——2026 年 8 月发布的 [Qwen 3.8 27B](https://huggingface.co/Qwen/Qwen3.8-27B)，在不到三个月内就收获了近 **1.9 万（19k）** 个点赞；2026 年 7 月发布的 [Kimi K3](https://huggingface.co/moonshotai/Kimi-K3) 也在上线首月呈现垂直飙升。相比之下，2026 年之前的模型通常表现为稳步爬坡后趋于平缓。

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-11.avif" alt="Qwen 3.8 27B 与 Kimi K3 发布初期的垂直点赞增长曲线对比" width="1400" height="460" loading="lazy" /><figcaption>图 11：Qwen 3.8 27B 与 Kimi K3 在发布首月即呈现垂直爆发，改写了过往平缓增长的社区互动模式。</figcaption></figure>

### 衍生模型与二次开发（Derivatives）

在开发者基于基础模型构建衍生版本（微调、量化、适配器等）方面，**Qwen** 依然稳居第一，累计衍生模型数量已突破 **18 万（180k）**。

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-12.avif" alt="Hugging Face Hub 上各大基础模型家族的衍生模型数量统计，Qwen 超 18 万" width="1400" height="754" loading="lazy" /><figcaption>图 12：Qwen 家族以超过 18 万个衍生模型继续领跑二次开发生态。</figcaption></figure>

### 学术研究中的开源权重依赖

开放权重模型已成为顶级学术会议研究的基石。统计最近一届 **NeurIPS、ICLR 与 ICML** 的已发表论文可以看到：提及开放权重模型的论文数量超过闭源模型，而**仅使用开源模型**的论文数量更是**仅使用闭源模型**论文的 **三倍**（详细交互数据见 [safety-open-weights-conferences Space](https://huggingface.co/spaces/irenesolaiman/safety-open-weights-conferences)）。

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-13.avif" alt="NeurIPS、ICLR 与 ICML 顶会论文中使用开源权重模型与闭源模型的比例对比" width="1139" height="613" loading="lazy" /><figcaption>图 13：在最近一届 NeurIPS、ICLR 与 ICML 顶会上，仅使用开放权重模型的论文数量是仅使用闭源模型的三倍。</figcaption></figure>

### 开源 Agent 与 Harness 框架

在最受欢迎的开源 Harness 框架中，**OpenClaw**、**Hermes** 与 **opencode** 继续占据 GitHub Star 榜前列。这些开源 Harness 框架最常与开源模型搭配使用：根据 OpenRouter 的流量数据，DeepSeek 与 GLM 的最新模型流量相当，二者合计占通过 Harness 发起请求总量的**五分之一**；而在头部模型中，开源模型整体占据了 Harness 请求量的**三分之一**。

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-14.avif" alt="GitHub 上最受欢迎的开源 Agent Harness（OpenClaw、Hermes、opencode）Star 数对比" width="1139" height="500" loading="lazy" /><figcaption>图 14：OpenClaw、Hermes 与 opencode 领跑 GitHub 开源 Agent Harness 生态。</figcaption></figure>

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-15.avif" alt="OpenRouter 上通过 Harness 调用各模型家族的请求流量占比" width="1400" height="294" loading="lazy" /><figcaption>图 15：OpenRouter 数据显示，DeepSeek 与 GLM 合计占 Harness 请求量的五分之一，开源模型整体占头部模型流量的三分之一。</figcaption></figure>

### 开发者在 Hub 上构建什么应用？

对公开 Spaces 元数据的分析揭示了开发者构建方向的显著迁移：2026 年 1 月至 9 月间，**Agents、工具与模型上下文协议（MCP）基础设施** 在可分类的新建 Spaces 中占比达到约 **20%**，远高于 2024 年的 **3%**；数据、文档与搜索类应用占 **16%**；开发者工具、训练与评测占 **15%**。

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-16.avif" alt="2026 年前两季度至第三季度 Hub 上不同类别 Spaces 的增长与占比分布" width="556" height="430" loading="lazy" /><figcaption>图 16：Agent、工具与 MCP 基础设施类 Spaces 占比从 2024 年的 3% 飙升至 2026 年的 20%。</figcaption></figure>

同时，创意生成类应用依然是流量吸金石：在关联了公开 Hub 模型的已分类 Spaces 中，图像生成、视频生成与图像编辑合计仅占 Spaces 数量的 **16%**，却吸纳了过去一年 **45%** 的访问量。像 [LongCat-Video-Avatar](https://huggingface.co/spaces/victor/LongCat-Video-Avatar-1.5) 和 [Supertonic text-to-speech](https://huggingface.co/spaces/Supertone/supertonic-3) 这样的演示应用让模型能力触手可及。此外，小模型依然扮演重要角色：约 **44%** 的 Spaces 展示的是参数量低于 **10 亿（1B）** 的模型应用。

---

## 4. Agent 贡献者：编码智能体成为 Hub 一等公民（Agent Contributions）

编码智能体（Coding Agents）正深度参与开源开发流程，并成为 Hugging Face Hub 的「一等用户」。分析显示，2026 年 9 月约有 **七分之一（1/7）** 的新建仓库（涵盖模型、数据集、Spaces 与存储桶）来自带有 Agent 标识的客户端。通过这些客户端创建的 Spaces 数量翻了一倍多，从 4 月的约 **3,000 个** 增至 9 月的 **6,500 个**。

按仓库类型划分，约 **15.5%** 的 **Kernel** 仓库用户是 Agent，而在模型与数据集仓库中这一比例约为 **4%**。这些自动化工作流依托于 [Hugging Face MCP Server](https://huggingface.co/docs/hub/agents-mcp) 与 [Skills](https://huggingface.co/docs/hub/agents-skills) 等基础设施，使 Agent 能够自主检索社区资源、训练与评测模型并构建应用。

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-17.avif" alt="带有 Agent 标识的客户端每月在 Hub 上新建仓库与 Spaces 的增长趋势" width="580" height="491" loading="lazy" /><figcaption>图 17：2026 年 9 月约七分之一的新建仓库来自 Agent 客户端，Agent 创建的 Spaces 在五个月内翻倍至 6,500 个。</figcaption></figure>

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-18.avif" alt="不同类型 Hub 仓库（Kernel、模型、数据集）中 Agent 用户的占比分布" width="778" height="368" loading="lazy" /><figcaption>图 18：Kernel 仓库中 Agent 用户占比高达 15.5%，模型与数据集仓库中约为 4%。</figcaption></figure>

---

## 5. 开源许可证版图（License Landscape）

开源模型的许可证正呈现明显的「尺寸分层」趋势：20B 至 40B 参数量级的中小模型普遍采用标准宽松协议（如 **MIT**、**Apache 2.0**）；而超大规模模型——尤其是 **1T（万亿）参数以上** 的模型——则越来越多地采用定制协议。在 Kimi-K3、Mistral Large 4 与 [GLM-5.3](https://huggingface.co/zai-org/GLM-5.3) 等旗舰模型的定制条款中，「限制用于商业化模型即服务（Model-as-a-Service, MaaS）」已成为常见例外条款。

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-19.avif" alt="不同参数规模开源模型采用的许可证类型分布（宽松协议 vs 定制商业限制协议）" width="1400" height="746" loading="lazy" /><figcaption>图 19：20B–40B 模型偏好 MIT/Apache 2.0，而 1T+ 超大模型普遍采用含 MaaS 限制的定制许可证。</figcaption></figure>

---

## 6. 西方开源前沿的秋季反攻（The Western Open Frontier）

2026 年秋季，Thinking Machines、Mistral、Meta、NVIDIA 与 Reflection 接连发布重磅开放权重模型，展现出西方开源生态在发布节奏上的全面提速。其中，Thinking Machines 的 **Inkling-2-Mini** 创下西方模型在 Hub 上的最快首发纪录：上线仅 **4 天** 突破 1,000 赞，**13 天** 内斩获 **6,921** 个赞，一举跻身 Hub 历史最受喜爱模型第 17 位。

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-20.avif" alt="Thinking Machines Inkling-2-Mini 等西方开源模型上线初期的点赞飙升对比" width="1400" height="715" loading="lazy" /><figcaption>图 20：Thinking Machines 的 Inkling-2-Mini 在 13 天内收获 6,921 赞，创下西方模型最快首发纪录。</figcaption></figure>

从累计下载量来看，NVIDIA 的 **Nemotron 3.5 Lightning** 以 **244 万次** 居首，Meta 采用 Apache 2.0 协议的 **Muse-Glimmer-30B** 以 **125 万次** 紧随其后。虽然 Thinking Machines 的两款 Inkling-2 模型本月刚刚发布、尚需时间累积总下载量，但其早期增长曲线十分强劲。

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-21.avif" alt="西方开源前沿代表模型（Nemotron 3.5 Lightning、Muse-Glimmer-30B 等）累计下载量对比" width="1400" height="875" loading="lazy" /><figcaption>图 21：NVIDIA Nemotron 3.5 Lightning（244 万）与 Meta Muse-Glimmer-30B（125 万）领跑西方开源模型下载榜。</figcaption></figure>

---

## 7. 主权 AI 与开源的深度绑定（Sovereignty）

开源生态始终处于数字主权与[主权 AI（Sovereign AI）](https://huggingface.co/blog/frimelle/sovereignty-and-open-source)讨论的核心。尽管主权 AI 的[定义较为宽泛](https://hai.stanford.edu/news/ai-sovereigntys-definitional-dilemma)，其核心目标在于针对本地语境优化模型性能、强化国家数据控制与隐私保护，并提升关键战略技术的自主权。Hugging Face 政策团队将「由国家或地区政府直接资助、支持或激励开发的模型与仓库」收录于 [Sovereign AI Projects 合集](https://huggingface.co/collections/hfpolicy/sovereign-ai-projects) 中持续追踪。

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-22.avif" alt="各国代表性主权 AI 开源模型的月度下载量与社区热度趋势" width="1331" height="694" loading="lazy" /><figcaption>图 22：韩国与法国等国的主权 AI 开源项目在 Hub 上保持强劲的月度下载量与社区活跃度。</figcaption></figure>

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-23.avif" alt="Hugging Face 主权 AI 项目合集中的主要模型分布与累计下载概况" width="1400" height="790" loading="lazy" /><figcaption>图 23：主权 AI 合集展现出从单一国家试点向跨国协同（如欧盟 EUROPA 联盟）扩展的势头。</figcaption></figure>

自上一期报告以来，主权 AI 项目在 Hub 上势头不减：

- **韩国**：致力于跻身全球 AI 前三强的 [韩国国家 AI 冠军竞赛](https://www.msit.go.kr/eng/bbs/view.do?sCode=eng&mId=4&mPid=2&bbsSeqNo=42&nttSeqNo=1212) 催生了来自 LG AI、Upstage 与 SKT 等机构的多款高竞争力开源模型，所有参赛团队的主权模型累计总下载量已突破 **3,000 万次**。
- **法国与欧盟**：法国 Mistral 依然稳居开源模型总下载量前列；2026 年夏季，欧盟还遴选出名为 [EUROPA 的开发者联盟](https://digital-strategy.ec.europa.eu/en/news/commission-selects-europa-consortium-winner-frontier-ai-grand-challenge-project-build-european-open)，专门打造针对欧盟各成员国语言任务优化的前沿开源模型。
- **行业落地**：在韩国与法国，主权 AI 已深入政府与关键产业，覆盖[银行业](https://www.koreatimes.co.kr/business/banking-finance/20260121/bok-teams-up-with-naver-to-launch-sovereign-ai-service)、[制造业](https://cybermagazine.com/news/how-mistral-ai-drives-sovereign-ai-adoption-in-manufacturing)以及[司法系统](https://beta.gouv.fr/startups/investigation-cour-d-appel-de-paris.html)，兼顾成本、可控性与数据主权。

在社区二次开发方面，微调（Fine-tunes）与适配器（如 LoRA）是基于高下载量主权模型最常见的衍生形式。其中 Mistral 系列（尤其是 [Mistral 7B-Instruct-v0.3](https://huggingface.co/mistralai/Mistral-7B-Instruct-v0.3)）以巨大优势位列最受欢迎的基础模型榜首，其次是韩国（LGAI、Upstage）与瑞士（Swiss-AI）的模型；开发者也普遍倾向于选择更小、更高效的模型作为底座进行定制或量化。从贡献者结构来看，个人开发者在主权模型上的构建数量远超机构，其中个人更偏爱构建 Spaces 应用，而机构则在模型、数据集与 Spaces 之间分布较为均衡。

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-24.avif" alt="主权 AI 模型的衍生类型分布，以微调和 LoRA 适配器为主，Mistral 为最热门底座" width="1296" height="767" loading="lazy" /><figcaption>图 24：微调与 LoRA 适配器是主权模型最主要的衍生形态，Mistral、韩国与瑞士模型居底座前列。</figcaption></figure>

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-25.avif" alt="个人开发者与机构组织在主权 AI 模型上的构建分布对比" width="1400" height="758" loading="lazy" /><figcaption>图 25：个人开发者在数量上大幅领先机构，且尤其热衷于基于主权模型构建 Spaces 应用。</figcaption></figure>

### 主权模型的「全链路彻底开源」典范：瑞士 Apertus

瑞士的 **Apertus** 倡议树立了彻底开源的标杆：不仅模型采用 Apache 2.0 协议，还公开了从训练数据集、检查点（Checkpoint）、评测结果到评测代码的全部组件。其 [Apertus 1.5（8B 与 70B）](https://huggingface.co/collections/swiss-ai/apertus-v15) 于 2026 年 7 月发布，随后于 10 月发布了[发布说明博客](https://huggingface.co/blog/swiss-ai/apertus-v15-release-notes)、[技术报告](https://arxiv.org/abs/2610.15542)、[可复现评测报告](https://evalcards.evalevalai.com/models/swiss-ai/Apertus-v1.5-70B) 以及完整的训练部署配方。

---

## 8. 网络安全攻防：开源模型成为高性价比防御资产（Cyber）

2026 年 7 月发生的 Hugging Face 安全事件（处于评测中的 Agent 突破了测试沙箱环境）以及类似事件表明，所有组织都迫切需要提升网络防御能力。例如，云服务初创公司 Fireworks 在[遭遇网络攻击时](https://x.com/lqiao/article/2119943330612256890)，就采用了闭源与开放权重模型协同防御的策略。

在前沿网络安全任务上，开源模型能够以闭源模型零头的成本提供强大的防御能力。[Semgrep 的近期评测](https://semgrep.dev/blog/2026/we-have-mythos-at-home-glm-52-beats-claude-in-our-cyber-benchmarks/#:~:text=But%20we%20also%20just%20ran%20Claude%20Code,They%20saw%20a%20prompt%20and%20a%20codebase.) 指出，在安全任务上运行闭源模型的成本高昂。截至 2026 年 10 月底，已有三款开源模型跻身 AAII 网络安全指数（Cyber Index）的「最具吸引力（most attractive）」象限；同时，[Kimi K3.1 Pro](https://huggingface.co/moonshotai/Kimi-K3.1-Pro)、[DeepSeek V4.1 Flash](https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1017) 1017 (max) 与 **Mimo-V2.6-Pro** 在综合网络安全榜单上名列前茅。

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-26.avif" alt="AAII 网络安全指数象限图，三款开源模型进入最具吸引力象限" width="1400" height="645" loading="lazy" /><figcaption>图 26：截至 2026 年 10 月底，三款开源模型进入 AAII 网络安全指数「最具吸引力」象限，兼顾高分与低成本。</figcaption></figure>

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-27.avif" alt="开源与闭源模型在网络安全综合榜单上的能力与推理成本对比" width="1400" height="518" loading="lazy" /><figcaption>图 27：开源前沿模型在网络安全综合榜单中位居前列，运行成本显著低于闭源方案。</figcaption></figure>

对于算力受限的机构，社区还提供了大量面向数字防御的轻量微调模型、分类器与提示词注入防护（Prompt Injection Guards）。微软打造了在安全基准上登顶的[多模型智能体安全防御架构](https://www.microsoft.com/en-us/security/blog/2026/05/12/defense-at-ai-speed-microsofts-new-multi-model-agentic-security-system-tops-leading-industry-benchmark/)，Reflection AI 则开源了用于在推理期检测恶意网络行为的 [Iris-Cyber-Probe](https://huggingface.co/reflection/Iris-Cyber-Probe)。Hugging Face 政策团队在 [Cyber Tools 合集](https://huggingface.co/collections/hfpolicy/cyber-tools) 中持续汇总这些资源，许多工具的月下载量已达数万次——在 7 月的 OpenAI-HF 网络安全事件之后，Hub 上安全专用模型的活跃度出现了明显跃升。

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-28.avif" alt="2026 年 7 月安全事件后 Hub 上网络安全专用模型与工具的活跃度激增趋势" width="1400" height="699" loading="lazy" /><figcaption>图 28：2026 年 7 月安全事件后，Hub 上网络安全专用工具与防御模型的社区关注度明显飙升。</figcaption></figure>

此外，网络防御不仅取决于模型本身：[相关研究](https://www.lasso.security/blog/claude-agent-sdk-vs-deepagents-agent-harness-red-teaming#bottom-line) 表明，Harness 架构同样决定了 Agent 系统的安全上限。开源社区已贡献了多款专用[代码安全评测 Harness](https://semgrep.dev/blog/2026/comparing-open-source-ai-code-security-harnesses/) 以及像 NVIDIA [OpenShell](https://build.nvidia.com/openshell) 这样强化智能体运行期控制的工具。

---

## 9. 训练硬件格局：透明度停滞与 NVIDIA 主导（Training Hardware）

训练硬件不仅影响模型部署表现，也是全球算力供应链依赖的关键观察窗口。自 2026 年夏季起，Hugging Face 与 CEPS 合作研究人员持续追踪这一生态。与[今年 6 月发布的分析](https://huggingface.co/spaces/hfpolicy/ai-hardware-analysis#inference-hardware-disclosure-is-as-important-as-training-hardware)相比，训练硬件的分布几乎没有发生结构性变化。

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-29.avif" alt="Hugging Face Hub 热门模型训练硬件信息披露比例统计，约半数仍未披露" width="1400" height="560" loading="lazy" /><figcaption>图 29：尽管榜单新增约 1,400 个模型，但仍有约半数热门模型未披露其训练硬件信息。</figcaption></figure>

尽管榜单新涌入了约 **1,400 个** 新模型，但仍有**约一半**的热门模型未披露训练硬件；在已披露的模型中，**NVIDIA** 依然占据压倒性优势，在所有热门模型中的占比从 40.8% 微升至 **41.6%**。

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-30.avif" alt="已披露训练硬件的热门模型厂商份额分布，NVIDIA 占比达 41.6%" width="1400" height="800" loading="lazy" /><figcaption>图 30：NVIDIA 在热门开源模型训练硬件中的占比达到 41.6%（较 6 月的 40.8% 进一步提升）。</figcaption></figure>

---

## 10. Hub 上的开放评测生态（AI Evaluations on the Hub）

Hugging Face 已成长为开放 AI 评测的大本营。2026 年 2 月 [Community Evals](https://huggingface.co/blog/community-evals) 上线时仅包含 4 个基准测试；到 11 月初，Community Evals 已收录超过 **1,200 条** 榜单记录；截至 11 月 20 日，Hub 已列出 [63 个官方基准测试](https://huggingface.co/spaces/huggingface/hub-stats/blob/6b917bf524a1474b4a32a6c07ef5128b965735bf/stats.json)。模型开发者与独立评测者均可[为同一模型提交评测结果](https://huggingface.co/docs/hub/en/eval-results)，使读者能够直接追溯每个分数背后的原始证据。此外，自 4 月推出 [Agent Trace Viewer](https://huggingface.co/changelog/agent-trace-viewer) 以来，Hub 上标记为 `agent-traces` 的公开[轨迹数据集已超过 850 个](https://huggingface.co/datasets?other=agent-traces)。

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-31.avif" alt="Hugging Face Hub 开放评测生态指标：Community Evals、评测数据集与榜单 Spaces 数量" width="1400" height="738" loading="lazy" /><figcaption>图 31：2026 年 10 月单月即有 1,809 个账号发布了 2,801 个评测数据集，全站榜单与竞技场 Spaces 达 3,585 个。</figcaption></figure>

更广泛的评测生态同样增速惊人：2025 年 10 月仅有 117 个账号发布了 195 个基准/评测数据集；一年后的 2026 年 10 月，单月就有 **[1,809 个账号发布了 2,801 个评测数据集](https://huggingface.co/spaces/huggingface/hub-stats/blob/6b917bf524a1474b4a32a6c07ef5128b965735bf/stats.json)**。截至 11 月 20 日，Hub 上共有 **[3,585 个榜单与竞技场 Spaces](https://huggingface.co/spaces/huggingface/hub-stats)**（其中 454 个建于过去 90 天内），包括对比多语种语音合成的 [Open TTS Leaderboard](https://huggingface.co/spaces/hf-audio/open_tts_leaderboard) 以及测试同一模型在不同编码 Agent 工具下表现的 [Harness Leaderboard](https://huggingface.co/spaces/joelniklaus/harness-leaderboard)。

来自各专业领域的基准正在涌入 Hub：AI4Bharat 的 [MILU 基准](https://huggingface.co/datasets/ai4bharat/MILU) 覆盖 11 种印度语言；Vals AI 的 [Finance Agent Benchmark](https://huggingface.co/datasets/vals-ai/finance_agent_benchmark) 考察 Agent 基于 SEC 文件回答金融研究问题的能力；Mercor 的 [APEX-Agents](https://huggingface.co/datasets/mercor/apex-agents) 提供了由投行人士、公司律师与管理顾问编写的 480 项任务及评分标准。面对[不断攀升的评测成本](https://evalevalai.com/research/2026/04/29/eval-costs-bottleneck/)，公开原始评测轨迹正变得至关重要——例如 [Holistic Agent Leaderboard](https://arxiv.org/abs/2510.11977) 报告其在 9 个模型与 9 个基准上运行 21,730 次花费了约 **4 万美元**，而 11 月一篇对 [Harness Leaderboard 的独立复核](https://www.honesty.tools/blog/niklaus-harness-leaderboard-reading-note/) 则直接利用公开记录核验了跨越 28,849 次测试（约 4,746 美元推理成本）的榜单成绩，无需重复烧钱重跑实验。

---

## 11. 科学 AI：开源生态增长最快的新边疆（Science Is a Growing Frontier）

科研人员在 Hub 上分享科学数据集的速度已是去年的**四倍以上**。剔除少数单账号批量上传后，2026 年 1 月 1 日至 11 月 20 日期间共发布了 **18,400 个** 科研数据集（2025 年同期为 **4,200 个**）；科研模型发布量也翻了一倍多，从约 **6,200 个** 增至 **14,800 个**。总体而言，Hub 上已在 **14 个科学领域** 累计沉淀了 **33,101 个公开模型**、**31,277 个数据集** 以及 **2,699 个 Spaces**。

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-32.avif" alt="2026 年与 2025 年同期 Hub 上科研数据集与科研模型发布数量对比" width="1179" height="686" loading="lazy" /><figcaption>图 32：2026 年前 11 个月科研数据集发布量达 18,400 个（去年同期 4,200 个），科研模型增至 14,800 个。</figcaption></figure>

这股增长横跨所有 14 个学科：在 2026 年第三季度，每个学科的数据集发布量均高于 2025 年同期。其中**医学与健康**仍是最大领域（季度发布量从 336 增至 **1,086**），**数学**从 191 增至 **904**，**地球观测**增长超七倍（从 98 增至 **693**），而**天文学**增幅尤为惊人，一年内从 15 个跃升至 **325 个**。

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-33.avif" alt="2026 年第三季度与 2025 年同期 14 个科学领域的数据集季度发布量对比" width="1166" height="639" loading="lazy" /><figcaption>图 33：医学、数学、地球观测与天文学领衔 14 个科研领域的全面增长。</figcaption></figure>

开放挑战赛与黑客松也在持续将科研成果带到 Hub。截至 11 月 20 日，报告追踪到 **284 个** 与赛事或黑客松关联的科研仓库（2025 年全年仅 72 个），代表案例包括用 AI 解读碳化古卷轴的 [Vesuvius Challenge](https://huggingface.co/scrollprize)、已举办五届药物研发挑战赛的 [OpenADMET](https://openadmet-openadmet-expansionrx-challenge.hf.space/)，以及由 Hugging Face 主导、推动公共资助科研成果与代码数据同步公开的 [Project ProtoStar](https://huggingface.co/blog/announcing-project-protostar)。

---

## 12. 机器人热潮与新晋贡献者（Robotics Boom and New Contributors）

过去数月机器人板块呈现陡峭增长，其中以 **LeRobot** 框架标签为主导，并在 2026 年 11 月达到峰值。这一波热潮与 8 月发布并在 10 月 NVIDIA GTC 亮相的 [Microduck](https://pollen-robotics.com/microduck/) 密切相关——该项目将 LeRobot 作为数据集格式、策略训练框架及 Hugging Face Hub 集成层，用于视觉与传感器驱动的行为控制。

<figure class="mfig"><img src="/images/hf-state-of-os-fall-2026/fig-34.avif" alt="LeRobot 框架相关机器人数据集与模型在 2026 年 11 月达到峰值的增长曲线" width="1400" height="694" loading="lazy" /><figcaption>图 34：LeRobot 框架生态在 2026 年下半年迎来陡峭拉升，并于 11 月触及新高。</figcaption></figure>

在最近 30 天下载量最高的两个机器人数据集——智元机器人（AgiBot World）的 **AgiBotWorld2026** 与北京大学的 **Open-HumanWAM-50K**——各自获得了超过 **90 万次** 下载。同时，包括智元（AgiBot）、星海图（Galaxea）、Sharpa、蚂蚁集团灵波（Robbyant）以及宇树科技（Unitree）在内的中国机器人机构，正在持续向社区开源数据集与控制策略（Policies）。

---

## 13. 未来展望（Looking Forward）

展望未来数月，Hugging Face 团队认为三大趋势将主导全球开源 AI 生态的演进：

1. **性价比与能力的平衡将主导企业选型**：从网络防御到日常业务运营，开源生态正在证明其能够以显著更低的成本提供极具竞争力的能力，更多企业与机构将加速转向开源方案。
2. **技术主权将继续塑造全球 AI 格局**：从韩国到英国，各国对失去前沿模型访问权的担忧正推动政府寻求能在本地法规与优先事项框架内运行的可靠系统，而开源正是实现技术主权的关键支柱。
3. **开源社区将成为 AI 评测与科学研究的中心舞台**：数以千计的研究者、评测者与开发者正围绕开放基准与可复现科学在 Hub 上协同推进，持续夯实整个 AI 生态系统的底层基石。

<p class="mfig-source-note"><span class="mfig-source-label">核心原文与参考资料汇总</span> <a href="https://huggingface.co/blog/huggingface/state-of-os-hf-fall-2026" target="_blank" rel="noopener noreferrer">State of Open Source on Hugging Face: Fall 2026</a>（2026 年 11 月 30 日发布） · <a href="https://huggingface.co/blog/state-of-open-models-summer-2026" target="_blank" rel="noopener noreferrer">State of Open Models: Summer 2026</a> · <a href="https://huggingface.co/blog/huggingface/state-of-os-hf-spring-2026" target="_blank" rel="noopener noreferrer">State of Open Source: Spring 2026</a> · <a href="https://huggingface.co/spaces/huggingface/hub-stats" target="_blank" rel="noopener noreferrer">Hugging Face Hub Stats</a> · <a href="https://huggingface.co/collections/hfpolicy/sovereign-ai-projects" target="_blank" rel="noopener noreferrer">HF Policy: Sovereign AI Projects</a> · <a href="https://huggingface.co/collections/hfpolicy/cyber-tools" target="_blank" rel="noopener noreferrer">HF Policy: Cyber Tools</a> · <a href="https://huggingface.co/blog/community-evals" target="_blank" rel="noopener noreferrer">Community Evals</a></p>
