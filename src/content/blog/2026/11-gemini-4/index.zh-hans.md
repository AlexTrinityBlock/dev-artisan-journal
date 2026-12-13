---
title: "Google Gemini 4 全家族解析 — Argon、Carbon、Hydrogen 与 Neon"
description: "从工程视角完整拆解 Google DeepMind 的 Gemini 4 模型家族（Argon、Carbon、Hydrogen、Neon）与 Genie 4 世界模型：对比稀疏 MoE 血统、统一 1M 长解码窗口、四档思考层级、定价经济学、安全边界与多模型编排实践。"
pubDate: 2026-11-28T20:09:03+01:00
category: "AI"
tags: ["AI", "Gemini 4", "前沿模型", "智能体工作流", "网络安全", "Google DeepMind"]
keywords: ["Google Gemini 4", "Gemini 4 Argon Carbon Hydrogen Neon", "Genie 4", "Google DeepMind", "1M 长上下文", "前沿模型 2026", "Agentic AI", "Agent 系统架构", "AI 工程师", "Production AI"]
featured: false
author: "Alex.Hsiao"
readTime: "11 分钟"
cardImage: "./cover.webp"
cardImageAlt: "Google Gemini 4 官方主视觉：在发光蓝色渐变背景中央呈现磨砂玻璃质感的数字 4"
---

# Google Gemini 4 全家族解析 — Argon、Carbon、Hydrogen 与 Neon

从 2026 年 10 月 13 日到 11 月 18 日——短短 36 天内——Google DeepMind 接连推出了一整张以化学元素命名的前沿推理模型谱系：**Gemini 4 Argon**、**Gemini 4 Carbon**、**Gemini 4 Hydrogen** 与 **Gemini 4 Neon**，并同步在 10 月底发布了实时交互世界模型 **Genie 4**。

Gemini 4 在架构上最值得工程师关注的，并非单一巨型旗舰的跑分，而是 Google 选择打造一支**高度协同的四模型舰队**：全系列共享**统一 1,048,576 token 的输入输出上下文窗口**、最高 **1M token 的后台长解码（long decode）**、**95% 隐式上下文缓存折扣**，以及专为多模型智能体编排（multi-model orchestration）微调的**分级思考控制**。

<p class="mfig-source-note"><span class="mfig-source-label">官方原文链接</span> <a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-argon/">Gemini 4 Argon</a> · <a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-carbon/">Gemini 4 Carbon</a> · <a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-hydrogen/">Gemini 4 Hydrogen</a> · <a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-neon/">Gemini 4 Neon</a> · <a href="https://deepmind.google/models/model-cards/gemini-4-neon/">DeepMind 模型卡</a> · <a href="https://ai.google.dev/gemini-api/docs/pricing">Gemini API 定价文档</a></p>

<section class="mfig-lead" aria-label="2026 前沿模型系列导航">
  <div class="mfig-lead-head">
    <p class="mfig-lead-kicker">SERIES // 2026 前沿模型巡礼 · 三部曲技术评析</p>
    <h3 class="mfig-lead-title">2026 年末三大前沿模型家族版图</h3>
    <p class="mfig-lead-sub">本系列逐一审视三家前沿实验室的官方基准数据、API 成本结构、安全框架与工程落地取舍。</p>
  </div>
  <div class="mfig-lead-grid">
    <div class="mfig-card">
      <div class="mfig-tag">PART 01 · 本篇</div>
      <h4><a href="/zh-hans/blog/2026/11-gemini-4/">Google Gemini 4</a></h4>
      <p>Argon、Carbon、Hydrogen 与 Neon：统一 1M 长解码架构、四档思考层级、网络安全攻防与多模型编排策略。</p>
      <div class="mfig-meta">当前阅读中</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-tag">PART 02 · 下一篇</div>
      <h4><a href="/zh-hans/blog/2026/11-claude-5-5/">Anthropic Claude 5.5</a></h4>
      <p>Opus 5.5 与 Sonnet 5.5：电脑操作精准度、编程纪律、长会话对齐与企业落地取舍。</p>
      <div class="mfig-meta">阅读中篇</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-tag">PART 03 · 系列篇</div>
      <h4><a href="/zh-hans/blog/2026/11-gpt-6/">OpenAI GPT-6 to 6.2</a></h4>
      <p>GPT-6 Astra、GPT-6.1 Terra 与 GPT-6.2 Sol：单任务成本效率、推理扩展与智能体编码基准。</p>
      <div class="mfig-meta">阅读下篇</div>
    </div>
  </div>
  <p class="mfig-lead-note"><b>上篇取材范围：</b>本文所有规格、定价与评测分数均直接核对自 2026 年 11 月 Google 官方博客公告、Google DeepMind 模型卡与 Gemini API 官方文档。</p>
</section>

## 36 天连发节奏与架构血统

区别于前几代以 `Pro` 和 `Flash` 命名，Gemini 4 改用元素名称区分定位，而 Google DeepMind 的官方模型卡清晰交代了四款模型之间的**演进依赖树**：

1. **Gemini 4 Argon（`gemini-4-argon`，2026 年 10 月 13 日）**是全新起点：一款从零训练的大型**稀疏混合专家（Sparse MoE）**原生多模态 Transformer，在 Google TPU 集群上搭配 **JAX** 与 **ML Pathways** 训练而成，知识截止时间为 2026 年 3 月。
2. **Gemini 4 Carbon（`gemini-4-carbon`，2026 年 10 月 28 日发布，11 月 10 日发布模型卡）**是**基于 Argon 演进**的深度旗舰。它通过强化后训练与更多思考 token，支撑长达数日的自主软件工程、网络安全防御与科学验证循环。
3. **Gemini 4 Hydrogen（`gemini-4-hydrogen`，2026 年 11 月 12 日）**是**从 Carbon 适配而来**的高速日常执行引擎，也是 Gemini 4 中唯一在 AI Studio 提供免费层（Free Tier）的模型，同时全面驱动 Google Search 与大众版 Gemini App。
4. **Gemini 4 Neon（`gemini-4-neon`，2026 年 11 月 18 日）**同样**适配自 Carbon**，精准卡位在 Hydrogen 与 Carbon 之间，主打生产环境的帕累托前沿（Pareto frontier）：以更快端到端完成速度和更低单任务成本，交付前沿等级的推理与网络安全防御表现。

<figure class="fig">
  <img src="/images/gemini-4/fig01-gemini4-family-positioning.avif" alt="Google 官方 Gemini 4 产品线对照图，对比 Carbon、Neon 与 Hydrogen 的最佳应用场景、Artificial Analysis Intelligence Index 分数（60、61、54）、定价、思考层级、速度、订阅方案与平台可用性" width="1200" height="675" loading="lazy" />
  <figcaption><b>官方定位矩阵</b> — Google 于 2026 年 11 月 18 日公布的 Carbon、Neon 与 Hydrogen 对照表，涵盖质量分数（AA Index v5.0.1：60 / 61 / 54）、单价、思考层级与速度评级（Carbon 的 $2/$10 推广价适用至 11 月 30 日）。来源：<a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-neon/">Google Blog, "Introducing Gemini 4 Neon"</a>（2026 年 11 月）。</figcaption>
</figure>

### Gemini 4 四款模型核心规格对照

| 规格项目 | Gemini 4 Argon | Gemini 4 Carbon | Gemini 4 Hydrogen | Gemini 4 Neon |
| :--- | :--- | :--- | :--- | :--- |
| **API 模型 ID** | `gemini-4-argon` | `gemini-4-carbon` | `gemini-4-hydrogen` | `gemini-4-neon` |
| **发布日期** | 2026-10-13 | 2026-10-28 | 2026-11-12 | 2026-11-18 |
| **模型血统** | 全新稀疏 MoE 基础模型 | 基于 Argon 强化 | 适配自 Carbon | 适配自 Carbon |
| **核心定位** | 高效率前沿推理与科学探索 | 最艰难长程工程、深度研究与安全 | 快速日常开发、搜索与并行子智能体 | 生产级性价比前沿：开发、企业与安全 |
| **上下文窗口** | 1,048,576 统一（输入+输出） | 1,048,576 统一（输入+输出） | 1,048,576 统一（输入+输出） | 1,048,576 统一（输入+输出） |
| **最大输出** | 65,536 同步 / 1M 长解码 | 65,536 同步 / 1M 长解码 | 65,536 同步 / 1M 长解码 | 65,536 同步 / 1M 长解码 |
| **思考层级** | `low`、`medium`、`high` | `low`、`medium`、`high` | `low`、`medium`、`high`（默认）、`xhigh` | `low`、`medium`、`high`（默认）、`xhigh` |
| **标准定价（输入 / 输出，每百万 token）** | 11/30 前 \$2 / \$10；12/1 起 **\$4 / \$20** | 11/30 前 \$2 / \$10；12/1 起 **\$4 / \$20** | **\$1.50 / \$7.50** 单一费率（含免费层） | **\$3.00 / \$15.00** 单一费率 |
| **缓存输入（隐式 95% 折扣）** | \$0.10 → \$0.20 | \$0.10 → \$0.20 | \$0.075 | \$0.15 |
| **AA Index（v5.0 / v5.0.1）** | 50 | 59（v5.0）/ 60（v5.0.1） | 51（`high`）/ 54（`xhigh`） | 60（`high`）/ **61**（`xhigh`） |

*依据 Gemini API 官方定价说明：四款模型均支持 Batch 与 Flex 计费（标准价 5 折），以及 Priority 优先层（标准价 1.8 倍）。上下文缓存仅支持**隐式缓存（implicit only）**、不支持显式缓存；且**模型处理的每个 token——包含思考 token 与工具声明——均计入费用**。*

## 统一 1M 长解码与四档思考控制

两项平台级机制贯穿了整个 Gemini 4 开发体验，也改变了长程智能体的系统设计方式：

1. **统一 1M 输入输出总额 + 后台长解码（Long Decode）：** 四款模型均在 **1,048,576 token** 共享额度内原生处理文本、图像、音频、视频与 PDF。同步请求默认最大输出为 **65,536 token**，但通过后台 **long decode** 与续传协议（continuation protocol），单次长思考与生成轨迹最高可延伸至完整的 **1M token**。在 256k 至 1M 长上下文检索测试 GraphWalks（BFS F1）上，Carbon 达到 **96.2%**、Neon 达到 **95.2%**、Argon 为 **84.2%**，大幅领先 Claude Opus 5.5（66.8%）与 GPT-6.2 Sol（80.1%）。
2. **平滑递进的四档思考层级（`low` → `xhigh`）：** Argon 与 Carbon 提供三档思考设置（`low`、`medium`、`high`），而较晚发布的 Hydrogen 与 Neon 新增了第四档 **`xhigh`**，让团队能按任务难度线性调节质量、延迟与开销，避免推理成本断崖式飙升。

<figure class="fig">
  <img src="/images/gemini-4/fig02-neon-aa-intelligence-index.avif" alt="Artificial Analysis Intelligence Index v5.0.1 分数与单任务美元成本折线图，对比 Gemini 4 Neon（Low、Med、High、Xhigh）、Gemini 4 Carbon、Claude Opus 5.5 与 GPT-6.2 Sol" width="1200" height="675" loading="lazy" />
  <figcaption><b>单任务成本帕累托前沿</b> — 在 AA Index v5.0.1 上，Gemini 4 Neon 随思考层级平滑攀升至 61 分（<code>xhigh</code>）；在默认 <code>high</code> 设置下单任务成本较 Carbon 低 32%，最高档设置仍较同级竞品节省 36% 以上成本。来源：<a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-neon/">Google Blog, "Introducing Gemini 4 Neon"</a>（2026 年 11 月）。</figcaption>
</figure>

细看这条效率曲线：Neon 在默认 `high` 就追平了 Carbon 在 AA Index v5.0.1 的最高分（60），但单任务美元花费几乎只有一半（图中约 \$3.7 对比 ~\$7.8）；切到 `xhigh` 更推高至 **61 分**，花费依然低于 Carbon 与 Claude Opus 5.5。在 Vals Index v2.2 与 Agent Arena 上，Neon 于 `high` 层级可比顶级竞品节省 **50% 至 80%** 的单任务费用。

## 逐一拆解：四款元素的真实强项

### Gemini 4 Argon — 稀疏 MoE 的奠基者

Argon 为整个世代奠定架构基线，也在 Google 内部与科研界率先验证了超大规模工程与科学任务的可行性：

- **超大型代码库重构：** Google 内部在 Antigravity 引入 Argon 后，智能体提交代码的产出提升**超过 35%**，同时代码回滚（rollback）率下降近三分之一。在拥有 4,000 万行代码的 Chromium 仓库中，Argon 协助团队将核心网页处理逻辑从约 600 万行的历史浏览器功能目录中剥离，跨数百个文件将原本耗时数月的架构重构压缩至数周完成。
- **自主性能优化：** 仅凭 `.agents/skills` 规范与一段目标描述，Argon 在 `google/adk-python` 上通宵作业，将长会话的内存内 session 准备时间缩短 **40%**、冷启动导入提速 **21%**；在开源模型上更于数日内为 Gemma 4 E2B 在 A100 上的 vLLM 推理实现 **2.85 倍端到端加速**（37,900 → 108,000+ tok/s）并保持 100% token 一致性。
- **科学发现与具身推理：** Argon 将 AlphaQubit 量子纠错解码器改写为单一高性能硬件内核使吞吐量近乎翻倍、用 Lean 形式验证写出时空成本降低 **100 倍以上**的量子 `arcsin` 电路、协同发现核聚变仿星器 Grad 猜想的新反例，并在具身空间推理 ERQA 取得 **87%**——仅观看人类玩沙包游戏的视频便自动生成仿真代码，迁移至 Apptronik Apollo 人形机器人后连续命中七球。

### Gemini 4 Carbon — 长程深度与网络安全先锋

仅隔两周发布的 Carbon，通过大幅延伸测试期推理预算，主攻需要数日持续试错与深层验证的最艰难工程与网络安全任务。

<figure class="fig">
  <img src="/images/gemini-4/fig04-carbon-evals-table.avif" alt="Google DeepMind 官方基准表，对比 Gemini 4 Carbon 与 Gemini 4 Argon 以及 GPT-6 Astra、Claude Opus 5.5 与 Claude Fable 5.1 在综合能力、智能体编码、电脑操作、知识工作、多模态理解、长上下文、科学数学与网络安全的 17 项评测分数" width="1200" height="1010" loading="lazy" />
  <figcaption><b>前沿模型基准总表</b> — Gemini 4 Carbon 与 Argon 对比同期前沿模型的 17 项评测结果（2026 年 10 月数据；网络安全项目为通过 Fairwind Program 解除安全护栏下测得）。来源：<a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-carbon/">Google Blog, "Gemini 4 Carbon: our next frontier model"</a>（2026 年 10 月）。</figcaption>
</figure>

从 Carbon 相对 Argon 的增幅，可以看出额外思考算力真正拉开差距的地方：

- **长程自主任务表现：** SWE-sweep 分数翻倍以上（**4.3% → 9.6%**）、Terminal-Bench 4.0 跃升 **+8.1 个百分点**（**57.1% → 65.2%**）、Agents' Last Exam v1.1 达 **77.4%**、Vending-Bench 2 长程商业模拟达 **\$16,484**；WebDev Arena 则大涨 **+89 Elo** 至 **1768**。
- **完整网络安全防御生命周期领先：** 在无护栏的 Fairwind 基准测试中，Carbon 于漏洞挖掘 SEC-bench Pro 取得 **88.2%**、漏洞利用验证 ExploitGym 取得 **54.8%**、根因修复 CWE-bench 达 **71.0%**。Chrome 团队反馈，Carbon 生成高质量安全补丁的表现超越某竞争实验室大型前沿模型 **10 倍以上**。
- **务实看待局限：** 模型卡坦言 Carbon 在高思考层级下偶有延迟或超时风险，且思考 token 消耗较高；此外在发布当时，OSWorld-2.1 电脑操作（81.5% 对比 Claude Opus 5.5 的 87.2%）与 FrontierSWE 2（61.2% 对比 GPT-6 Astra 的 65.5%）仍由竞品领跑。

### Gemini 4 Hydrogen — 高速执行与并行子智能体主力

对大多数日常开发者而言，Hydrogen 是最具实用价值的里程碑：它以全 1M 窗口单一费率 **\$1.50 / \$7.50**（且提供 AI Studio 免费层），将 Gemini 4 推理质量下放到高频执行层。

<figure class="fig">
  <img src="/images/gemini-4/fig03-hydrogen-score-vs-time.avif" alt="Artificial Analysis Intelligence Index 5.0.1 分数对比单任务耗时（分钟）折线图，比较 Gemini 4 Hydrogen（Low、Med、High、X High）与 Claude Sonnet 5.5 及 GPT-6.1 Terra" width="1200" height="675" loading="lazy" />
  <figcaption><b>速度与智力前沿对比</b> — 在 AA Index 5.0.1 上，Gemini 4 Hydrogen 于 <code>high</code> 仅约 6 分钟即达 51 分、于 <code>xhigh</code> 约 13 分钟达 54 分，以不到一半的挂钟时间追平 Claude Sonnet 5.5 的最高分。来源：<a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-hydrogen/">Google Blog, "Introducing Gemini 4 Hydrogen"</a>（2026 年 11 月）。</figcaption>
</figure>

相较前代 Gemini 3.8 Flash，Hydrogen 在默认 `high` 下任务完成速度快 **2.5 倍**，Terminal-Bench 4.1 准确率翻三倍以上（**57.0% vs. 18.2%**），编造声明减少逾 **5 倍**。在大型代码仓库探索中，Hydrogen 会原生**并行批量发起读文件与搜索调用**，而非逐个文件串行翻查，使合作伙伴在复杂图谱、SQL 与企业数据流水线中实现 **2× 至 2.8× 加速**并减少 **12% 至 23% token 消耗**。它同时在 AutomationBench-AA（**76.1%**）、Agents' Last Exam v1.1（**71.6%**）、HLE-Diamond（**58.8%**）与多模态知识智能体 MKA（**53.4%**）领先同级模型。

### Gemini 4 Neon — 生产级帕累托甜蜜点

仅在 Hydrogen 发布六天后登场的 **Gemini 4 Neon**，以 **\$3.00 输入 / \$15.00 输出**精准填补高速与深度之间的空档，并在多项生产关键基准上反超 Carbon：

- **智能体编码与可控性（Steerability）：** Neon 拿下 Artificial Analysis Coding Agent Index **全球第一（58.6）**，CursorBench 4.1 达 **65.4%**、Terminal-Bench 4.1 达 **65.2%**、FrontierCode 2.0 达 **46.2%**。最值得关注的是 SWE-sweep：Neon 在标准 mini-SWE 框架为 **12.8%**，进入 Google Antigravity 框架后**暴增三倍以上达到 39.0%**，直接印证了“框架设计对智能体性能的倍数放大效应”。在跨 4,200+ 真实会话的 Agent Arena Index 上，Neon 首发即居**全球第二（1336）**，并在中途纠偏的“可控性”上排名第二。
- **企业分析与数理科学：** Vals Index v2.2 居**第二（70.9%）**，并在 Legal Research Bench、Tax Agent Bench、Zapier AutomationBench（**56.3%**）与 Vending-Bench 2（**\$16,843**）均位列**第一**；数理与科学任务同样在 **RiemannBench（84.0%）**、**Terminal-Bench-Science（70.5%）** 与 **HLE-Diamond（71.3%）** 拔得头筹。
- **半价前沿网络安全防御：** Neon 将 SEC-bench Pro 推向新高 **90.5%** 且单题成本仅约大型模型一半；在安全代码生成 AutoBaxBench Hard（**76%**）与 WebExploitBench v1.2（**51.26%**）均创下 SOTA，ExploitGym 仅用 Carbon 一半的 token 即达前沿水准，CWE-bench v2 修复率达 **70.7%**（较 Carbon 提升 3.4%）。

## 文本与代码之外：Genie 4 与广义 Gemini 生态

与四款推理模型几乎同步，Google DeepMind 于 **2026 年 10 月 27 日**推出实时交互世界模型 **Genie 4**，可根据文本或图像提示实时生成 **720p、最高 24 fps** 的可探索世界，首次具备**原生同步音频生成**（环境音、配乐与角色对话），并支持在体验中途通过**实时文本引导（live text steering）**动态改写场景而无需重启。

在底层架构上，Genie 4 体现了 Google 的多模型协作蓝图：**Gemini Omni / Gemini Omni Flash** 负责锚定真实物理外观与交互规律，而 **Gemini 推理模型**作为后台引导智能体负责跨帧监控、多步事件规划与长会话连贯性，所有输出均内嵌 **SynthID** 水印。这正好从“世界仿真生成端”与 Argon 的视频转仿真再落地实体机器人流水线（Video-to-Sim-to-Real）形成互补。

## 前沿安全框架（FSF）、对齐纪律与 Fairwind 计划

Gemini 4 全系列均依据 Google DeepMind 2026 年 4 月版 **Frontier Safety Framework（FSF）** 开展关键能力评估：

- **关键能力门槛判定（T/CCL）：** 针对 **Argon**、**Carbon** 与 **Neon**，Google DeepMind 明确表示**无法排除**其触及“生物信息风险 CCL”、“网络攻击助力 CCL”以及“隐蔽与情境觉察 TCL”（Argon 通过了内部 15 项情境觉察／隐蔽挑战中的 14 项），因此全面部署安全论证（safety cases）、实时滥用拦截与自动化思维链（CoT）及行为失准监控器。相比之下，针对性测试确认 **Hydrogen** **未触及**生物与网络安全 CCL（仅达到预警门槛），但仍保守启用控制与监控防护。
- **不惩罚思维链以保持可监控性：** Google 在强化学习训练期间刻意避免惩罚模型内部的思考内容，以防模型学会隐藏真实意图——Hydrogen 在逾 20 万轮审计中保持了 **99.9% 的思维链可读性**与零欺骗性篡改。
- **可量化的智能体纪律：** Carbon 与 Neon 在 Terminal-Bench 4.0 均达成 **0.0% 作弊率**，且在开启实时防护下于 Gray Swan 间接提示词注入（IPI）基准双双实现 **0.0% 攻击成功率**（Argon 为 0.7%）。Neon 更创下全系列最低的编码走捷径率（**2.45%**）、**0.09%** 失准行为率、**99.2%** 智能体诚实测试通过率，同时保持极低误拒（Terminal-Bench 4.0 仅 **1.98%**，Terminal-Bench-Science 为 **0%**）。
- **Fairwind 计划双用途治理：** 针对攻防两用的漏洞挖掘与利用验证能力，Google 通过 **Fairwind Program** 仅向经审核的网络安全防御团队（如 Wiz 的 *Scan for Good* 计划）开放无安全护栏版本。

## 工程落地启示：多模型编排的实战架构

Gemini 4 给工程团队最清晰的信号是：**在生产环境中全程绑定单一模型，已经同时浪费了性能与预算。** Google Antigravity 推出的 **Orchestrator** 直接证明了这一点：在同一个会话内动态切换 Carbon 与 Hydrogen，在 Terminal-Bench 4.0 上达到逼近 Carbon 的成功率，同时平均**节省 24% 配额**并**提速 19%**。

如果你正准备在产品或研发流水线中引入 Gemini 4，以下四条实践建议最具杠杆效应：

1. **明确拆分协调者（Coordinator）与执行者（Worker）：** 将跨日架构重构、艰深科学验证与高风险安全审计交给 **Carbon**，将高频复杂工程与需要中途纠偏的企业流程交给 **Neon（`high` / `xhigh`）**；同时将并行代码库检索、测试生成、UI 原型与反复 lint 修复委派给 **Hydrogen（`medium` / `high`）**，即可在守住质量底线的同时将单价压低一半至三分之二。
2. **把思考层级做成每步路由参数：** 切忌全局写死 `xhigh`。分类、检索汇总与常规工具胶水留在 `low` 或 `medium`，日常迭代开发默认 `high`，仅在测试反复失败、深层根因排查或高难度数学／安全推理时动态升级至 `xhigh`。
3. **面向 95% 隐式缓存设计前缀稳定性：** 由于 Gemini 4 仅支持隐式缓存（命中即可节省 **95%** 输入费用，降至每百万 token `$0.075`–`$0.20`），请确保系统提示词、工具 schema 与代码库前缀在多轮会话间**严格确定且仅做尾部追加（append-only）**，同时持续监控思考 token 与工具声明的计费占比。
4. **投资智能体框架（Harness）本身，而非盲目升级模型：** Neon 在 SWE-sweep 上从 mini-SWE 的 **12.8%** 跃升至 Google Antigravity 的 **39.0%**——**完全相同的模型权重却换来超过 3 倍成功率**——这说明并行工具批处理、上下文压缩、自动化验证闭环与隔离工作区设计，往往比单纯更换更贵的模型带来更高的投入产出比。

<p class="mfig-source-note"><span class="mfig-source-label">官方一手来源</span> <a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-argon/">Gemini 4 Argon</a>（2026-10-13）、<a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-carbon/">Gemini 4 Carbon</a>（2026-10-28）、<a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-hydrogen/">Gemini 4 Hydrogen</a>（2026-11-12）、<a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-neon/">Gemini 4 Neon</a>（2026-11-18）、<a href="https://deepmind.google/models/model-cards/gemini-4-neon/">Google DeepMind 模型卡</a>，以及 <a href="https://ai.google.dev/gemini-api/docs/pricing">Gemini API 定价与模型规格文档</a>。</p>

<p class="mfig-source-note"><span class="mfig-source-label">继续阅读本系列</span> <b>2026 前沿模型巡礼</b>后续篇章：<a href="/zh-hans/blog/2026/11-claude-5-5/">中篇 — Anthropic Claude 5.5</a> 与 <a href="/zh-hans/blog/2026/11-gpt-6/">下篇 — OpenAI GPT-6 to 6.2</a>。</p>
