---
title: "循环 Transformer：用同一组权重“三思而后行”"
description: "深度解析 David Louapre 的 Looped Transformers 实证研究：从 Inkling 2 Mini 与 GLM-5.4 切入，结合仅百万参数的可复现对照实验，揭示权重共享如何解耦参数量与推理深度、指针跳跃如何将推理能力翻倍、以及知识容量为何仍受限于 2 bits/param 上限。"
pubDate: 2026-12-03T22:12:15+01:00
category: "AI Research"
tags: ["Looped Transformers", "Test-Time Compute", "Weight Sharing", "Reasoning", "Scaling Laws"]
keywords: ["Looped Transformers", "循环 Transformer", "Test-Time Compute", "权重共享", "Inkling 2 Mini", "GLM-5.4", "LLM 推理架构", "AI 研究", "机器学习工程师", "AI 工程师"]
featured: false
author: "Alex Trinity"
readTime: "12 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "循环 Transformer 编辑封面：同一组核心权重在序列步进间循环往复，在不增加参数量的前提下延展测试时计算深度"
---

# 循环 Transformer：用同一组权重“三思而后行”

最近，Thinking Machines 与智谱（Z.ai）几乎在同一时间发布了两款架构颇为反直觉的语言模型：每处理一个词元（token），它们都会用**完全相同的权重**，连续多次运行网络中的同一段层。Thinking Machines 的 **Inkling 2 Mini** 将中间 12 层循环执行 3 次；智谱的 **GLM-5.4** 则将其中 28 层连续运行 2 次。反复复用同一组层既不会增加总参数量，也不会往权重里塞入新知识——那么，**为什么用同一组权重再算一遍，反而能让模型变聪明？** 第二遍计算究竟算出了什么第一遍算不出的东西？它又需要付出怎样的工程代价？

<p class="mfig-source-note"><strong>原文与交互式实验来源：</strong><a href="https://huggingface.co/spaces/dlouapre/looped-transformers" target="_blank" rel="noopener noreferrer">Looped Transformers: Thinking twice with the same weights</a>（David Louapre，Hugging Face Space）· <a href="https://dlouapre-looped-transformers.hf.space/" target="_blank" rel="noopener noreferrer">在线交互原文页面</a></p>

在这篇深度解析中，我们将沿着 David Louapre 在其 Hugging Face Space 中展开的双线脉络，先拆解 Inkling 2 Mini 与 GLM-5.4 这两款工业级模型的架构设计与权衡，再深入他用单个 A10G GPU、仅约 60 万至 200 万参数的微型模型亲手复现的一系列对照实验，从第一性原理看清**循环 Transformer（Looped Transformers）**究竟能做什么、不能做什么，以及为什么它正在成为后训练与端侧推理时代的重要技术路线。

<figure class="mfig-frame">
  <img src="/images/looped-transformers/official-banner.avif" alt="Looped Transformers: Thinking twice with the same weights 官方主题横幅" loading="lazy" />
  <figcaption>图 0：David Louapre 发布的交互式研究长文横幅，探讨循环 Transformer 如何以同一组权重实现测试时计算扩展。来源：Hugging Face Space（dlouapre/looped-transformers）。</figcaption>
</figure>

---

## 一、深度与规模的解耦：从标准架构到 Prelude–Core–Coda

在标准 Transformer 中，每个词元由一个残差流（residual stream）向量表示。每一层读取该向量（并通过注意力机制读取其他词元的向量），计算增量更新并加回残差流。一个 40 层的标准模型会依次施加 40 次更新（若将 Attention 与 MLP 分开计数则是 80 次）。这里其实隐藏着两个本应独立的物理量：

- **模型规模（Size）**：模型需要存储多少参数；
- **计算深度（Depth）**：每个词元在单次前向传播中经历多少个顺序计算步。

在传统 Transformer 里，这两个量被死死绑在一起：每多加一层，既增加一个计算步，也必须多存一套权重。想要更深的模型，就必须承受更大的显存占用。**循环 Transformer 通过权重共享（Weight Sharing）打破了这种绑定**——选取一段层块，将输出重新喂回输入，反复执行多次。以 12 层核心块循环 3 次为例，模型只需存储 12 层的权重，就能换取 36 层的顺序计算深度。

但在工程实践中，**研究者不会把整个网络都拿来循环**，而是普遍采用三段式布局：

1. **Prelude（前奏层）**：仅执行一次，负责将词元嵌入翻译为模型内部的抽象概念表示；
2. **Core（核心块）**：真正被反复循环执行的中间层块；
3. **Coda（尾声层）**：仅在最后执行一次，将内部表示重新映射回词表空间，输出下一个词元的预测。

<figure class="mfig-frame">
  <img src="/images/looped-transformers/official-fig1-architectures.avif" alt="标准 Transformer 与循环 Transformer 的层结构对比示意图" loading="lazy" />
  <figcaption>图 1：标准 Transformer（每层拥有独立权重并执行一次）与循环 Transformer（Prelude 与 Coda 各执行一次，Shared Core 以相同权重循环多次）的架构对比。来源：dlouapre/looped-transformers。</figcaption>
</figure>

正如 Thinking Machines 在发布说明中指出的直觉：**首尾两端的层负责在离散词元与内部概念之间做“翻译”，翻译只需做一次；而中间层负责高阶抽象推理，多迭代几轮往往大有裨益。**

事实上，“复用层权重”并非全新发明：早期的 [Universal Transformers（arXiv:1807.03819）](https://arxiv.org/abs/1807.03819) 就已反复迭代同一层并引入动态停机机制；[ALBERT（arXiv:1909.11942）](https://arxiv.org/abs/1909.11942) 则通过全层权重共享压缩 BERT 体积；后续理论研究进一步证明，循环 Transformer 原则上可以模拟可编程计算机（[Giannou et al., arXiv:2301.13196](https://arxiv.org/abs/2301.13196)），且少量层数经多次循环即可在推理任务上匹敌深层模型（[Saunshi et al., arXiv:2502.17416](https://arxiv.org/abs/2502.17416)）。到 2025 年，[Huginn（arXiv:2502.05171）](https://arxiv.org/abs/2502.05171) 确立了 Prelude / Core / Coda 的术语体系，而字节跳动的 [Ouro（arXiv:2510.25741）](https://arxiv.org/abs/2510.25741) 更将循环预训练推向数万亿词元规模。

近期这一架构之所以再度集中爆发，背后有两股明确推力：第一，实验室迫切需要**更强的推理能力**，而多步推理依赖的是“顺序计算步数”而非“静态存储容量”——除了思维链（CoT），循环也是一种**测试时计算扩展（Test-Time Compute Scaling）**的路径；第二，端侧与单卡部署场景日益普及，**内存稀缺而算力相对充裕**，在显存中常驻的同一组权重上多跑几遍前向传播，硬件边际成本远低于把模型撑大两倍。

<figure class="mfig-frame">
  <img src="/images/looped-transformers/looped-architecture-flow.svg" alt="标准深层 Transformer 与门控可变循环 Transformer 对比架构图" loading="lazy" />
  <figcaption>图 2：标准深层架构与门控可变循环架构（Prelude → Shared Core × p → Coda）的数据流与参数缩放特性对比，突出展示抑制残差范数膨胀的标量门控 g_t。制图：Dev Artisan Journal。</figcaption>
</figure>

---

## 二、工业级双雄：Inkling 2 Mini 与 GLM-5.4

两家实验室虽然都采用了“核心层循环”，但工程起点与设计取舍截然不同：

### 1. Inkling 2 Mini：原生为循环而设计

Thinking Machines 的 [Inkling 2 Mini](https://thinkingmachines.ai/news/inkling-2-mini/) 共 24 层，分为 4 组每组 6 层：第 1 组（Prelude）跑 1 次，中间两组（12 层 Core）循环跑 3 次，最后一组（Coda）跑 1 次——用 24 层的权重实现了每词元 **48 次层计算**。模型采用 MoE 架构，总参数 26.4B（每层 128 专家选 8），单次前向激活 3.4B 参数，每多循环一次 Core 约增加 1B 激活计算量，因此 3 轮循环相当于以 26B 的权重体积（检查点约 20 GB，可装进 32 GB 笔记本）输出了 5.4B 激活参数的计算密度。

值得注意的三个工程细节：
- **每轮从 Prelude 输出重启**：第 2、3 轮不仅接收上一轮通过学习门控传来的“消息”，还会重新叠加 Prelude 的原始输出；
- **渐进式开闸**：门控在训练初期完全关闭（相当于先当普通非循环模型训），随后逐步打开，避免破坏训练稳定性；
- **独立的 KV Cache**：48 次层应用各自保留一份键值缓存，意味着注意力显存开销仍会随循环次数线性增长。

消融实验显示，循环中间 12 层在 28 项评测中的 27 项上击败了循环最后 12 层；与同系列非循环基线相比，非循环模型虽然训练算力省了 7.5%，但在长程智能体轨迹上达到相同损失却需要多出 140% 的推理算力。此外，团队还放出了支持 1–5 次随机循环训练的研究变体 [TML-d24-varloop-research](https://huggingface.co/thinkingmachines/TML-d24-varloop-research)，允许加载时自由指定循环次数。

### 2. GLM-5.4：由超大基座“改造”而来的循环模型

智谱的 [GLM-5.4](https://docs.z.ai/guides/llm/glm-5.4) 则是另一条路线：它是一个约 750B 参数的庞然大物，并未从零按循环架构训练，而是**直接从预训练好的 GLM-5 基座出发，通过继续训练将其改造为“中间 28 层运行两次”的模型**。智谱给出的理由很直接：*“在相同预训练算力预算下，从零训练的循环模型仍落后于非共享权重的标准模型。”*

但把原本没打算循环的模型硬改造成循环模型，会立刻撞上一堵工程高墙：如果第二轮直接把隐藏状态叠加上去，**激活范数会在迭代间急剧膨胀（activation norms blow up across iterations）**，下游层会收到从未见过的超大尺度向量。智谱的解法是引入**逐词元、逐轮次的门控（per-token, per-pass gate）**，决定每一轮的更新有多少比例被写回残差流。训练收敛后，模型自发学会了在第一轮“谨慎写入”（较小的门控值，且难题的写入幅度更大），在第二轮大开门控。同时，第二轮直接复用第一轮选出的注意力缓存并仅维护一个短滑动窗口，大幅压低了额外 KV Cache 成本。在 30B 对照实验上，等参数量改造后的循环版本仅多耗费约 10% 训练算力，便在数学、科学推理与长上下文任务上取得了显著增益。

| 维度 | Inkling 2 Mini | GLM-5.4 |
| :--- | :--- | :--- |
| **总参数量** | 26.4B（MoE，激活 3.4B + 1B/轮） | ~750B |
| **循环区域** | 24 层中的中间 12 层 | GLM-5 基座中的 28 层 |
| **循环次数** | 3 次（研究变体支持 1–5 次） | 2 次 |
| **轮间状态传递** | 从 Prelude 重启 + 门控融合上一轮信息 | 逐词元、逐轮次更新门控 |
| **训练策略** | 训练中途渐进引入循环 | 从已预训练的非循环基座继续训练改造 |
| **注意力缓存** | 每次层应用保留独立 KV Cache | 第二轮复用第一轮缓存 + 短滑动窗口 |

---

## 三、百万参数微型实验室：指针跳跃与 2 bits/param 定律

为了绕开百亿参数实验的算力门槛，直接验证“深度 vs. 规模”“推理 vs. 记忆”的第一性原理，David Louapre 设计了一套精巧的合成任务，并在单个 A10G GPU 上用 3 到 30 分钟训练了数十个 60 万至 200 万参数的微型模型（128 维隐藏层、4 个注意力头、1 层 Prelude、1 层 Coda，以及可循环或堆叠的 Core）。

### 实验设计：无序有向图上的“寻宝游戏”

想象一场寻宝游戏：图中有 64 个符号节点，输入是一组以随机顺序打乱的边 `a → b`（构成若干条互不相交的有向链），且**没有任何位置编码**（模型面对的是真正的无序集合）。最后一个词元是查询节点 `query`，模型必须找出该节点所在链条的终点。

<figure class="mfig-frame">
  <img src="/images/looped-transformers/official-fig2-task-model.avif" alt="有向图链条追踪任务与循环/深层模型结构示意" loading="lazy" />
  <figcaption>图 3：实验采用的合成“寻宝”任务示例（左）与对照模型架构（右）。输入为 49 条随机打乱的有向边加 1 个查询词元，通过调节目标链跳数即可精确控制推理步数需求。来源：dlouapre/looped-transformers。</figcaption>
</figure>

这套任务有两个绝佳性质：第一，正确回答所需的推理步数（跳数 hops）是一个可以精确旋钮调节的变量；第二，所有信息都在上下文中，**完全不需要记忆任何先验知识**——它就像“在代码里追踪变量赋值”或“查找 Alice 的经理的经理”的极简抽象版，也与 Inkling 评测中的长上下文图游走（GraphWalks）高度同构。

### 发现一：追踪链条靠的是“执行的层数”，而非“存储的层数”

作者对比了两大家族在最高 48 跳链条上的表现（均采用由短到长的课程学习，否则模型直接学不会）：
- **循环家族（Looped）**：Core 仅有 1 层，循环 1 至 4 次，总执行层数 `L ∈ {3, 4, 5, 6}`，但参数量始终锁定在 **0.63M**；
- **深层家族（Deep）**：Core 包含 1 至 4 个独立层，各跑 1 次，总执行层数同样为 `L ∈ {3, 4, 5, 6}`，参数量从 **0.63M 线性涨到 1.22M**。

在并行计算中，注意力机制天然支持一种名为**指针跳跃（Pointer Jumping / Doubling）**的经典算法：第一层中每条边 `a → b` 同时查询“b 指向谁”，一轮后每个节点都知道两步之外的节点；下一轮再查两步之外的节点，便得知四步之外的节点。理论上，`L` 层注意力最多可追踪约 `2^L - 1` 跳（3 层为 7 跳，4 层 15 跳，5 层 31 跳，6 层 63 跳）。

<figure class="mfig-frame">
  <img src="/images/looped-transformers/official-fig3-law-accuracy.avif" alt="不同执行层数 L 下循环模型与深层模型随跳数变化的准确率曲线" loading="lazy" />
  <figcaption>图 4：执行 3 至 6 层的循环模型（左）与标准深层模型（右）在不同跳数上的准确率。虚线标注了指针倍增的理论上限 2^L - 1；超长链末端的微弱回升源于图内剩余可选节点减少带来的“排除法伪影”。来源：dlouapre/looped-transformers。</figcaption>
</figure>

<figure class="mfig-frame">
  <img src="/images/looped-transformers/official-fig4-law-summary.avif" alt="最大可解链长与执行层数及参数量的关系汇总图" loading="lazy" />
  <figcaption>图 5：最大可解链长（准确率 ≥ 90%）随执行层数（左）与存储参数量（右）的变化。循环模型在不增加哪怕 1 个参数的情况下，将可解链长从 7 跳推升至 48 跳。来源：dlouapre/looped-transformers。</figcaption>
</figure>

实验结果干净利落：按“执行层数”对齐，循环模型与深层模型几乎并驾齐驱（甚至在 `L=5` 时循环模型以 16–19 跳小胜深层的 15 跳）；按“参数量”对齐，**循环模型用 0.63M 参数原地完成了从 7 跳到 48 跳的跨越**。在链式推理上，真正决定上限的是**跑了多少层**，而不是**存了多少层**。

### 发现二：事实记忆是参数的领地，循环帮不上忙

接下来是反向对照实验：既然大语言模型里的事实知识（如“秘鲁的首都是利马”）都存储在权重里，循环还能帮忙吗？作者准备了一张包含 **100 万条完全随机事实** 的表（4 个符号的主语映射到 1 个 64 选 1 的随机答案，毫无规律可循，只能死记硬背），对比三个基于 2 层 Core 的模型：
- `shallow`：Core 跑 1 次（执行 4 层，0.83M 参数）；
- `looped`：Core 跑 4 次（执行 10 层，0.83M 参数）；
- `deep`：8 个独立 Core 层（执行 10 层，2.0M 参数）。

<figure class="mfig-frame">
  <img src="/images/looped-transformers/official-fig5-facts.avif" alt="浅层、循环与深层三种模型记忆一百万条随机事实的数量对比" loading="lazy" />
  <figcaption>图 6：三种模型在 100 万条随机事实表上的记忆容量。循环模型虽然多跑了 2.5 倍层数，记忆量（29.4 万条）却与浅层模型（29.9 万条）几乎毫无二致；只有增加真实参数的深层模型跃升至 66.2 万条。来源：dlouapre/looped-transformers。</figcaption>
</figure>

结果正如预期：`shallow` 记住了 29.9 万条，`looped` 记住了 29.4 万条——**多跑 2.5 倍的计算深度对死记硬背没有任何加成**；而参数量扩大 2.4 倍的 `deep` 模型记住了 66.2 万条。按每条答案 6 bits 折算，三者的信息存储效率分别落在 **2.17、2.13 与 1.97 bits/param**，精确吻合 [Allen-Zhu & Li（2024, arXiv:2404.05405）](https://arxiv.org/abs/2404.05405) 测得的语言模型 **约 2 bits/param 知识容量缩放定律**。知识住在参数里，多跑几遍循环并不会凭空变出新参数。

---

## 四、测试时扩展、透视循环内部与残差稳定性

### 1. 可变循环训练：把“测试时算力”变成可调节旋钮

效仿 Inkling 的研究变体，作者训练了一个支持**可变循环次数（Variable-Loop）**的模型：在训练阶段每次随机抽取 `1` 到 `6` 次循环，且训练链长**严格不超过 16 跳**；测试阶段则把链长拉到 48 跳，循环次数推到 1 至 16 次。

<figure class="mfig-frame">
  <img src="/images/looped-transformers/official-fig6-varloop-accuracy.avif" alt="可变循环模型在测试时不同循环次数 p 下的链长泛化准确率" loading="lazy" />
  <figcaption>图 7：训练时仅见过 p ∈ [1, 6] 且链长 ≤ 16 跳的可变循环模型，在测试时外推至更高循环次数与更长链条的表现。点线为同架构固定训练 4 轮的对照组（在 18 跳处崩溃，远逊于可变循环在 p=4 时的 29 跳）。来源：dlouapre/looped-transformers。</figcaption>
</figure>

曲线揭示了两个关键规律：
1. **外推泛化能力**：从 `p=1` 到 `p=7`，模型最大可解链长依次从 7 跳攀升至 16、24、29、34、36 与 38 跳——**从第 3 轮开始，模型就在稳定解决比训练集中任何样本都长一倍以上的难题**；
2. **不只是多花算力**：同架构、固定按 `p=4` 训练的对照组在 4 轮测试时耗费完全相同的算力，却在 18 跳处崩溃；而随机循环训练逼迫模型学出了一种**可重复迭代的通用算法**。不过，外推并非无限：超过 `p=7` 后增益停滞甚至回落（第一次运行在 `p=16` 时跌回 25 跳）。

### 2. 透视循环内部：肉眼可见的“指针跳跃”

由于可变循环模型在每一轮结束后都能直接输出答案，我们可以像做 CT 一样逐轮窥探它到底在想什么：

<figure class="mfig-frame">
  <img src="/images/looped-transformers/official-fig7-inside-loop.avif" alt="可变循环模型在 16、24、32 跳链条上每一轮迭代后的概率分布热力图" loading="lazy" />
  <figcaption>图 8：在 16、24、32 跳链条上，模型每完成一轮循环后对链上各节点的概率分布。在首次运行中，第 1 轮精确锁定第 8 跳，第 2 轮锁定第 16 跳，第 3–4 轮直达 24 与 32 跳终点，直观呈现自发涌现的指针跳跃算法。来源：dlouapre/looped-transformers。</figcaption>
</figure>

没有任何人教过模型什么是指针跳跃，但它自发把每一轮 Core 循环都变成了一次“跳跃距离翻倍”的运算——第 1 轮跳到第 8 个节点，第 2 轮跳到第 16 个节点，第 3 轮覆盖 24 跳，第 4 轮攻克 32 跳。并且链条终点天然构成一个不动点：一旦指到终点，后续循环便无处可跳，答案得以暂时保持稳定。

### 3. 稳住循环：残差范数膨胀与自发涌现的“自适应门控”

那么，为什么超过 7 轮后准确率会开始下滑？作者对比了三种轮间状态传递机制（均以 `p ∈ [1, 6]` 随机训练）：
- **Plain（纯迭代）**：上一轮输出直接作为下一轮输入；
- **Inject（重注 Prelude）**：每轮进入 Core 前重新加上 Prelude 输出（前文实验与 Inkling 的做法）；
- **Gated（门控更新）**：模仿 GLM-5.4 的标量门控 `g_t ∈ [0, 1]`（但在所有轮次间共享参数，以支持任意测试轮数）。

<figure class="mfig-frame">
  <img src="/images/looped-transformers/official-fig8-carry-variants.avif" alt="三种轮间连接变体在最大可解链长、残差范数与门控值上的对比" loading="lazy" />
  <figcaption>图 9：三种连接变体的可解链长（左）、16 跳链条上查询词元的残差范数演化（中）与门控值变化（右）。无门控模型的残差范数随轮数线性爆炸至初始值的 17–27 倍；门控模型不仅将范数牢牢锁死，还自发学会了“短链早停、长链晚停”的自适应计算。来源：dlouapre/looped-transformers。</figcaption>
</figure>

中图完美复现了智谱在 GLM-5.4 中报告的**残差范数膨胀（Residual Norm Blow-up）**：在没有门控的情况下，每轮输出不断叠加在残差流上，16 轮后向量范数飙升至初始值的 **17 到 27 倍**（约每轮增长 50），最终把向量推入训练从未见过的分布区间，导致性能衰退。而加入门控后，范数始终保持平稳，准确率直到 `p=16` 也不曾退化（代价是峰值略低：28 跳 vs. 38 跳）。

更令人惊叹的是右图揭示的现象：**没有任何损失函数要求模型早停，但门控值在 4 跳链的第 3 轮、8 跳链的第 4 轮、16 跳以上链的第 6 轮分别跌破 0.1**。模型完全自发地学会了**自适应计算（Adaptive Computation）**——答案还没找到就敞开门控继续算，一旦算完就关门停笔。这正是 GLM-5.4 在文末列出的核心开放问题之一。

---

## 五、交互式实验台：亲手探查实证数据

下面这个交互式实验台直接载入了 David Louapre 仓库中 `varloop.json`、`law.json` 与 `facts.json` 的真实实验轨迹。你可以切换两种模式：
1. **可变循环与门控**：调节测试时循环次数 `p = 1..16` 与链长，对比 `Gated`、`Inject` 与 `Plain` 三种变体的准确率、残差范数爆炸与门控自发关闭曲线；
2. **深度 vs. 事实容量**：对比 `shallow-2`、`looped-2x4` 与 `deep-8` 的参数量、执行层数、链长覆盖与 `bits/param` 记忆天花板。

<section id="lt-demo" class="lt-demo" data-lang="zh-hans" aria-label="Looped Transformer 交互实验台"></section>
<script defer src="/js/looped-transformers-demo.js"></script>

---

## 六、小模型映射大模型：结论与开放问题

把百万参数微型实验的结论与 Inkling 2 Mini、GLM-5.4 的真实基准测试放在一起，两者呈现出惊人的一致性：

1. **额外循环显著提升多步推理**：在 Inkling 变体上，将循环次数从 1 次增至 3 次，长上下文图游走（GraphWalks）得分从 `5.7` 飙升至 `52.1`，BrowseComp 从 `29.4` 升至 `65.7`，Humanity's Last Exam 从 `10.5` 升至 `24.9`；
2. **额外循环几乎不增加事实知识**：同一模型在需要死记硬背的 SimpleQA Verified 上，从 1 轮到 3 轮仅从 `6.3` 微升至 `7.3`；GLM-5.4 的收益也主要集中在数学与科学推理；
3. **收益存在边界**：Inkling 虽经 1–5 轮训练，但后训练采用 3 轮，因此 3 轮之后分数几乎停滞（HLE 在 3/4/5 轮分别为 `24.9 / 25.4 / 25.9`）；
4. **等算力下没有免费午餐**：同执行层数下，非循环模型既能同样做好推理，又能多存一倍以上的事实。循环的真正价值不在“省总算力”，而在**当显存与内存才是瓶颈时（如端侧部署），用已有权重换取更深推理与更短的显式思维链**（Inkling 3 轮在 GPQA 上的推理词元从 3,703 降至 1,731；GLM-5.4 输出缩短 10–14%）。

至于未来仍待解答的四大开放问题——如何让大模型真正学会逐词元自适应早停、隐式循环推理是否会削弱思维链的可监控性（Monitorability）、为何从零训练的循环大模型仍略逊于非共享基线，以及收益如何随模型规模继续演化——这场关于“用同一组权重三思而后行”的探索，才刚刚拉开序幕。

<p class="mfig-source-note"><strong>参考资料与原始链接汇总：</strong>原文交互研究 <a href="https://huggingface.co/spaces/dlouapre/looped-transformers" target="_blank" rel="noopener noreferrer">Looped Transformers: Thinking twice with the same weights</a>（<a href="https://dlouapre-looped-transformers.hf.space/" target="_blank" rel="noopener noreferrer">Live Space</a>）· 模型与发布 <a href="https://thinkingmachines.ai/news/inkling-2-mini/" target="_blank" rel="noopener noreferrer">Inkling 2 Mini</a> · <a href="https://huggingface.co/thinkingmachines/TML-d24-varloop-research" target="_blank" rel="noopener noreferrer">TML-d24-varloop-research</a> · <a href="https://docs.z.ai/guides/llm/glm-5.4" target="_blank" rel="noopener noreferrer">GLM-5.4</a> · 相关论文 <a href="https://arxiv.org/abs/1807.03819" target="_blank" rel="noopener noreferrer">Universal Transformers (1807.03819)</a> · <a href="https://arxiv.org/abs/1909.11942" target="_blank" rel="noopener noreferrer">ALBERT (1909.11942)</a> · <a href="https://arxiv.org/abs/2301.13196" target="_blank" rel="noopener noreferrer">Giannou et al. (2301.13196)</a> · <a href="https://arxiv.org/abs/2502.17416" target="_blank" rel="noopener noreferrer">Saunshi et al. (2502.17416)</a> · <a href="https://arxiv.org/abs/2502.05171" target="_blank" rel="noopener noreferrer">Huginn (2502.05171)</a> · <a href="https://arxiv.org/abs/2510.25741" target="_blank" rel="noopener noreferrer">Ouro (2510.25741)</a> · <a href="https://arxiv.org/abs/2404.05405" target="_blank" rel="noopener noreferrer">Allen-Zhu &amp; Li (2404.05405)</a></p>
