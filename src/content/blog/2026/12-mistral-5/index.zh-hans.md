---
title: "Mistral 5：欧洲大模型的圣诞节攻势"
description: "Mistral AI 与 NVIDIA 于 2026 年 12 月 17 日推出 Mistral 5（代号 NemoChonks）预览版：Flash（422B-A24B）与 Nano（95B-A7B），具备 1M 上下文、GDP 线性注意力混合架构、内置 3-token MTP、完整基准测试、API 定价与单卡 vLLM 自托管指南。"
pubDate: 2026-12-19T12:10:00+01:00
category: "AI"
tags: ["Mistral 5", "NemoChonks", "Mistral 5 Flash", "Mistral 5 Nano", "Mistral AI", "NVIDIA", "Nemotron Coalition", "MoE", "Open-Weight", "LLM", "Benchmark", "Cybersecurity", "vLLM", "MXFP4", "Agentic Coding", "AI"]
featured: false
author: "Alex.Hsiao"
readTime: "9 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "Mistral 5：欧洲大模型的圣诞节攻势编辑封面，呈现 Mistral 5 Flash 与 Nano（NemoChonks）双模型"
---

# Mistral 5：欧洲大模型的圣诞节攻势

2026 年 12 月 17 日——距离圣诞节仅剩一周、距离 10 月发布的 Mistral Large 4 也才十周——Mistral AI 抛出 **Mistral 5** 公开预览版，官方昵称为 **NemoChonks**，标语写着 *"Worth the weight."*（名副其实的重量级表现）。这组模型包含两款从头联合预训练的多模态稀疏 **MoE（Mixture-of-Experts，混合专家模型）**：**Mistral 5 Flash**（总参数 422.1B、激活参数 24.1B）与 **Mistral 5 Nano**（总参数 95.2B、激活参数 6.7B），由 Mistral 与 NVIDIA 在 **Nemotron Coalition** 框架下通过 **NVIDIA DSX AI Factory Platform** 共同预训练，再由 Mistral 独立完成后训练。必须诚实补充，Mistral 官方文章并未逐字写出“圣诞节”一词；但在圣诞前一周同步开源两款模型，并直言要让欧洲与美国在开放权重前沿领先中国或至少并驾齐驱，这无疑就是一场 **欧洲大模型的圣诞节攻势**。

<p class="mfig-source-note"><span class="mfig-source-label">原文来源</span> <a href="https://mistral.ai/news/mistral-5/" target="_blank" rel="noopener noreferrer">Mistral 5. Nano and Flash</a> · <a href="https://huggingface.co/mistralai/NemoChonk-Flash-422B-A24B-Preview" target="_blank" rel="noopener noreferrer">mistralai/NemoChonk-Flash-422B-A24B-Preview · Hugging Face</a> · <a href="https://huggingface.co/mistralai/NemoChonk-Nano-95B-A7B-Preview" target="_blank" rel="noopener noreferrer">mistralai/NemoChonk-Nano-95B-A7B-Preview · Hugging Face</a> · <a href="https://docs.mistral.ai/models/mistral-5-flash" target="_blank" rel="noopener noreferrer">Mistral 5 Flash | Mistral documentation</a> · <a href="https://docs.mistral.ai/models/mistral-5-nano" target="_blank" rel="noopener noreferrer">Mistral 5 Nano | Mistral documentation</a></p>

## 为何时机关键：两款模型，一个宣示

过去一年，开源权重排行榜被 700B 到 2.8T 参数的巨兽占据——展示效果惊人，但要在企业 **VPC（Virtual Private Cloud，虚拟私有云）** 或主权数据中心部署却代价高昂。Mistral 通过 NemoChonks 押注的是 **每单位参数与每美元的智能密度**：

- **Mistral 5 Flash**（`422.1B` 总参 / `24.1B` 激活）在 Artificial Analysis（AA）Intelligence Index v5.0.2 拿下 **40.4 分**，与 DeepSeek V4.1 Flash 1214（40.6）几乎打平，体积却不到 Mistral Large 4 的一半，更远小于破万亿参数的对手。
- **Mistral 5 Nano**（`95.2B` 总参 / `6.7B` 激活）能直接塞进 **单张 H100 或 H200 GPU**，在 Mistral 内部单体仓库（monorepo）测试中比 Mistral Large 4 快 **超过 15 倍**，整体智能分数更赢过 Inkling 2 Small（594B）、Tencent Hy4（774B）与 Qwen3.8-Flash-Next（125B）。三年前 Mistral 7B 证明小模型能越级打怪，Nano 正是它的正统继承者。

<figure class="mfig">
  <img src="/images/mistral-5/mistral-5-pareto-cost.zh-hans.svg" alt="Pareto 前沿散点图：比较 Mistral 5 Nano、Mistral 5 Flash 与其他开源模型在 Artificial Analysis Intelligence Index v5.0.2 分数与总评估成本（美元对数刻度）" width="960" height="440" loading="eager" />
  <figcaption>图 1 — Artificial Analysis Intelligence Index v5.0.2 智能分数与总成本（对数刻度，美元）的 <strong>Pareto 前沿（Pareto frontier，指在成本与性能间无其他模型能同时更便宜又更强的边界）</strong>。来源：<a href="https://mistral.ai/news/mistral-5/" target="_blank" rel="noopener noreferrer">Mistral 5. Nano and Flash</a>。</figcaption>
</figure>

## 架构与完整规格

两款模型皆无依赖既有基座模型，直接以双阶段 70/30 数据课程在 NVIDIA DSX AI Factory Platform 上从零预训练（Nano 使用 Megatron 框架）。注意力层采用 **GDP 线性注意力混合架构（GDP linear-attention hybrid）**，结合线性注意力的吞吐量与稀疏 **MQA（Multi-Query Attention，多查询注意力）** 的长距离回想能力，并搭配 **shortcut MoE** 路由与从零训练、直接内置于权重文件中的 **3-token MTP（Multi-Token Prediction，多词元预测投机解码）**。优化器采用 **Muon**（正交化动量优化器；GDP 路由器使用 AdamW），以 **MXFP8（微缩放 8 位浮点数）** 训练，并以 **MXFP4（微缩放 4 位浮点数）** 格式释出，推理框架可自动检测量化规格。

| 规格项目 | Mistral 5 Flash（Preview） | Mistral 5 Nano（Preview） |
| :--- | :--- | :--- |
| **Hugging Face 权重** | `NemoChonk-Flash-422B-A24B-Preview`（约 241 GiB MXFP4） | `NemoChonk-Nano-95B-A7B-Preview`（约 58 GiB MXFP4） |
| **API 模型 ID** | `mistral-5-flash` | `mistral-5-nano` |
| **参数（总参 / 激活）** | 422.1B / 24.1B | 95.2B / 6.7B |
| **子层数（Sublayers）** | 92 | 72 |
| **MoE 路由** | 512 路由专家（top-10）+ 1 共享专家，shortcut MoE | 512 路由专家（top-10）+ 1 共享专家，shortcut MoE |
| **注意力与投机解码** | GDP 线性注意力混合 + 稀疏 MQA、3-token MTP | GDP 线性注意力混合 + 稀疏 MQA、3-token MTP |
| **视觉编码器** | 1.6B Pixtral（原生分辨率最高 1540 px） | 1.6B Pixtral（原生分辨率最高 1540 px） |
| **优化器 / 精度** | Muon（GDP 路由器用 AdamW）；MXFP8 训练 / MXFP4 权重 | Muon（GDP 路由器用 AdamW）；MXFP8 训练 / MXFP4 权重 |
| **分词器与语言** | `n4-v6`（约 262k 词汇量），约 50 种语言 | `n4-v6`（约 262k 词汇量），约 50 种语言 |
| **上下文 / 最大输出** | 1M tokens（`1,048,576`） / 256K 最大输出 | 1M tokens（`1,048,576`） / 256K 最大输出 |
| **推理强度（Reasoning Effort）** | `low` / `high`（默认） / `max` | `low` / `high`（默认） / `max` |
| **硬件需求（TP = 张量并行）** | 8×H100（`TP=8`）、4×H200（`TP=4`）、2×B200 或 2×B300 | 1×H100 或 1×H200（`TP=1`） |
| **API 定价（每百万 tokens）** | 输入 \$0.21 / 缓存输入 \$0.025 / 输出 \$0.60 | 输入 \$0.105 / 缓存输入 \$0.0125 / 输出 \$0.30 |
| **授权协议** | Mistral 5 Ecosystem Open-Weight License | Mistral 5 Ecosystem Open-Weight License |

**授权重点提醒：** **Mistral 5 Ecosystem Open-Weight License** 是修改版 MIT 协议，大多数团队可免费商用、非商用、测试与跑基准。但若经营 **MaaS（Model-as-a-Service，模型即服务）** 托管业务，或所属组织年营收 **超过 \$1B（10 亿美元）**，则需与 Mistral 另行签署协议。若企业想用私有知识产权与内部数据微调定制模型，则可搭配 **Mistral Forge**。

## 综合智能：AA Intelligence Index v5.0.2

在综合性的 **Artificial Analysis Intelligence Index v5.0.2** 中，Flash 与 Nano 在开放权重模型里拿下前五名中的两个席位。有一处官方来源小差异值得标注：Mistral 博客图表显示 Nano 为 **35.6**，而 Hugging Face 模型卡表格标示为 **35.7**（应为细项加权四舍五入差异）。

### Flash 对决前沿开源模型

| 基准测试项目 | Mistral 5 Flash (Max) | DeepSeek V4.1 Flash 1214 (Max) | GLM-5.3 | Amazon Ergo |
| :--- | :---: | :---: | :---: | :---: |
| **Intelligence Index 总分** | 40.4 | **40.6** | 31.3 | 38.0 |
| AA-Briefcase v1.1 | **58.7** | 56.8 | 49.9 | 56.5 |
| AutomationBench-AA | 71.4 | **73.4** | 62.2 | 69.0 |
| GDP.pdf | **27.0** | 22.8 | 11.2 | 16.2 |
| FrontierCode 2.0-AA | 24.9 | 28.4 | 21.6 | **28.8** |
| Terminal-Bench 4.1 | 44.4 | **53.0** | 40.9 | 49.0 |
| Terminal-Bench-Science 0.1 | 22.9 | **30.5** | 9.5 | 19.5 |
| CritPt v2 Hard | **53.5** | 42.0 | 33.5 | 38.0 |
| AA-Omniscience v1.1 Accuracy | 36.7 | **38.8** | 32.3 | 34.0 |
| AA-Omniscience v1.1 Non-hallucination | 54.9 | 35.8 | 61.1 | **77.4** |
| HLE-Diamond | 32.7 | **33.1** | 17.9 | 20.5 |

### Nano 对决中小型开源模型

| 基准测试项目 | Mistral 5 Nano (Max) | Inkling 2 Small (594B) | Qwen4 35B A3B (xhigh) | Qwen3.8-Flash-Next (125B) |
| :--- | :---: | :---: | :---: | :---: |
| **Intelligence Index 总分** | **35.7*** | 30.7 | 24.7 | 28.2 |
| AA-Briefcase v1.1 | **54.6** | 51.4 | 49.4 | 53.2 |
| AutomationBench-AA | **70.2** | 45.6 | 57.9 | 55.9 |
| GDP.pdf | 23.6 | **25.2** | 15.6 | 15.6 |
| FrontierCode 2.0-AA | **28.2** | 25.4 | 16.1 | 27.1 |
| Terminal-Bench 4.1 | **32.8** | 13.6 | 21.2 | 24.2 |
| Terminal-Bench-Science 0.1 | **18.1** | 5.7 | 5.2 | 7.1 |
| CritPt v2 Hard | **40.0** | 35.0 | 13.5 | 24.5 |
| AA-Omniscience v1.1 Accuracy | 19.7 | **33.8** | 18.9 | 23.5 |
| AA-Omniscience v1.1 Non-hallucination | **82.4** | 73.3 | 79.6 | 53.2 |
| HLE-Diamond | 24.6 | **28.7** | 11.1 | 16.3 |

*注：Hugging Face 模型卡表格标示 35.7，Mistral 5 博客图表显示 35.6。*

<figure class="mfig">
  <img src="/images/mistral-5/mistral-5-small-medium-benchmarks.zh-hans.svg" alt="跨领域分组柱状图：比较 Mistral 5 Nano 与 Flash 相对其他中小型开源模型在 AutomationBench-AA、GDP.pdf、FrontierCode 2.0 与 Cyber Index 的表现" width="960" height="460" loading="lazy" />
  <figcaption>图 2 — 跨领域比较：Mistral 5 Nano（总参 95.2B、激活 6.7B）在自动化、代码、文档推理与防御型安全均稳定领先体积更大的同级模型。来源：<a href="https://mistral.ai/news/mistral-5/" target="_blank" rel="noopener noreferrer">Mistral 5. Nano and Flash</a> 与 Hugging Face 模型卡。</figcaption>
</figure>

## 真实工程编程：“用 Mistral 加速 Mistral”

公开代码基准很容易饱和，因此 Mistral 直接从自家 monorepo 取出 **200 个已合并且未纳入训练的 PR（Pull Request，拉取请求）**，转成可验证任务，并以 **Pass@1**（首次尝试即通过的比例）评估。过去一年内，解题率从 **6%**（Devstral 2）跃升到 **60%**（10 月的 Mistral Large 4），再到 **77%**（Mistral 5 Flash）——而 Nano 表现赢过 Large 4，速度还快超过 15 倍。

<figure class="mfig">
  <img src="/images/mistral-5/mistral-5-monorepo-prs-pass1.avif" alt="Mistral 官方柱状图：比较 Mistral 5 Nano、Mistral 5 Flash、Mistral Large 4、DeepSeek V4.1 Flash 与 Claude Opus 5.5 在 Monorepo PRs Pass@1 的表现" width="1200" height="784" loading="lazy" />
  <figcaption>图 3 — Mistral Monorepo PRs（<code>Pass@1</code>）：200 个保留未训练的真实 PR 任务。Flash 达 77%，与 DeepSeek V4.1 Flash 打平并逼近 Claude Opus 5.5。来源：<a href="https://mistral.ai/news/mistral-5/" target="_blank" rel="noopener noreferrer">Mistral 5. Nano and Flash</a>。</figcaption>
</figure>

<figure class="mfig">
  <img src="/images/mistral-5/mistral-5-prs-trajectory.avif" alt="Mistral 官方趋势图：追踪从 Devstral 2、Medium 3.5、Large 4 到 Mistral 5 Nano 与 Flash 的 monorepo PR 落地准确率曲线" width="1200" height="870" loading="lazy" />
  <figcaption>图 4 — 十二个月的编程演进轨迹：从 6%（Devstral 2）一路跃升至 60%（Mistral Large 4）与 77%（Mistral 5 Flash）。来源：<a href="https://mistral.ai/news/mistral-5/" target="_blank" rel="noopener noreferrer">Mistral 5. Nano and Flash</a>。</figcaption>
</figure>

当智能体强到能真正处理生产级补丁，内部研发飞轮便开始加速：光是 11 月，Mistral monorepo 的每周贡献量就增长 **超过 5 倍**（官方趋势图更显示 **9 周内暴增 13 倍**）。这正是 Mistral 能在 Large 4 发布仅十周后就推出 Mistral 5 的关键推手。

<figure class="mfig">
  <img src="/images/mistral-5/mistral-5-monorepo-contributions.avif" alt="Mistral 官方图表：呈现内部代码智能体推动 monorepo 每周贡献量大幅飙升" width="1200" height="742" loading="lazy" />
  <figcaption>图 5 — 内部自用飞轮：随代码智能体能力成熟，Mistral monorepo 的每周贡献量呈现爆发式成长。来源：<a href="https://mistral.ai/news/mistral-5/" target="_blank" rel="noopener noreferrer">Mistral 5. Nano and Flash</a>。</figcaption>
</figure>

在外部与内部智能体测试中还有一个有趣亮点：**FrontierCode 2.0** 上，**Mistral 5 Nano（28.2%）反而小胜 Flash（26.7%）**。

| 智能体与代码基准测试 | Mistral 5 Flash | Mistral 5 Nano | 关键对手表现 |
| :--- | :---: | :---: | :--- |
| **301 题高难度智能体任务**（内部评分规准） | **72.1%** | 66.7% | Large 4：27.6%；DeepSeek V4.1 Flash 1214：59.3%；Kimi K3.1 Pro：69.7%；Gemini 4 Neon：74.3%；Claude Opus 5.5：75.5%；GPT-6.1 Sol Code：82.9% |
| **Surge AI 盲测胜率**（对决 Flash） | — | — | 对 Kimi K3.1 Pro：**68%**（32%）；对 DeepSeek V4.1 Flash 1214：**64%**（36%）；对 Claude Opus 5.5：28%（72%） |
| **FrontierCode 2.0**（博客图表） | 26.7% | **28.2%** | Large 4：15.0%；Muse Spark Open：7.6%；Inkling 2 Small：25.4%；Kimi K3.1 Pro：25.5%；DeepSeek V4.1 Flash 1214：28.4%；Amazon Ergo：28.8% |
| **内部前端基准**（100 题、12 语言） | **74.6%** | 68.8% | Large 4：63.4%；Claude Haiku 5.5：69.7%；Kimi K3.1 Pro：70.5%；DeepSeek V4.1 Flash 1214：76.7%；Claude Opus 5.5：88.7% |
| **AA Coding Agent Index v2.1**（Mistral Vibe 框架） | **43.1** | 31.1 | Flash：Terminal-Bench 4.1 47.0、SWE-Atlas-QnA-AA 57.5、FrontierCode 2.0 24.7（对比 DeepSeek V4.1 Flash 1214：49.0；GLM-5.3：40.1）。Nano 对比 GLM-5.3-Flash（36.8）。 |

## 知识工作、科学与工业工程

除了软件工程，Mistral 也瞄准了数据不能离开内网的金融分析师、物理研究员、芯片设计团队与机械工程师。

| 知识工作基准测试 | Mistral 5 Flash | Mistral 5 Nano | 主要对手 |
| :--- | :---: | :---: | :--- |
| **AutomationBench-AA** | **71.4%** | 70.2% | Large 4：57.8%；Grok 4.7：65.6%；Amazon Ergo：69.0%；GLM-5.4：69.4%；Claude Opus 5.5：69.5%；GPT-6.2 Sol：71.3%；Kimi K3.1 Pro：73.3%；DeepSeek V4.1 Flash 1214：73.4% |
| **GDP.pdf** | **27.0** | 23.6 | Large 4：17.6；Amazon Ergo：16.2；GLM-5.4：21.6；DeepSeek V4.1 Flash 1214：22.8；Inkling 2 Small：25.2；Qwen4 Max：26.2；Claude Fable 5.2：26.8；Claude Opus 5.5：28.8 |
| **AA-Briefcase v1.1** | **58.8%** | 54.6% | Large 4：42.3%；Inkling 2 Small：51.4%；GPT-6.2 Sol：55.4%；Amazon Ergo：56.7%；DeepSeek V4.1 Flash 1214：56.8%；GLM-5.4：57.6%；Gemini 4 Neon：59.6% |
| **内部电子表格基准（Spreadsheet）** | **69.5%** | 68.5% | Large 4：56.0%；DeepSeek V4.1 Flash 1214 / Amazon Ergo / Inkling 2 Small：62.0%；Claude Haiku 5.5：63.0%；Kimi K3.1 Pro：68.7%；GPT-6.1 Sol Pro：70.0% |

| 科学与工程基准测试 | Mistral 5 Flash | Mistral 5 Nano | 主要对手 |
| :--- | :---: | :---: | :--- |
| **CritPt v2 Hard**（研究级理论物理） | **54**（HF 为 53.5） | 40 | Large 4：27；Grok 4.7：34；Inkling 2 Small：35；Amazon Ergo：38；Tencent Hy4：39；DeepSeek V4.1 Flash 1214：42；Kimi K3.1 Pro：50；Claude Fable 5.1：53 |
| **NVIDIA CVDP**（以开源 EDA 仿真器验证 RTL 设计） | **67.7%** | 65.7% | Large 4：58.3%；DeepSeek V4.1 Flash 1214：66.1%；Kimi K3.1 Pro：69.5%；Gemini 4 Neon：72.2%；Claude Opus 5.5：73.1% |
| **Agentic CAD-QA**（3D CAD 检测与几何推理，Pass@1） | **67.9%** | 66.0% | Large 4：58.1%；Kimi K3.1 Pro：59.0%；DeepSeek V4.1 Flash 1214：62.4%；Claude Opus 5.5：64.2%；Gemini 4 Neon：69.9% |

*术语说明：* **CVDP** 为 NVIDIA 针对芯片 **RTL（Register-Transfer Level，寄存器传输级）** 设计与开源 **EDA（Electronic Design Automation，电子设计自动化）** 仿真验证的基准测试；**Agentic CAD-QA** 评估 3D **CAD（Computer-Aided Design，计算机辅助设计）** 检视与几何推理；**CritPt** 则检验研究级理论物理的推理链条。

## 网络安全：单张 GPU 上的前沿防御力

Mistral 强调安全防御不能依赖随时可能涨价、限区或停权的封闭 **API（Application Programming Interface，应用程序接口）**。在初步版本的 **Artificial Analysis Cyber Index v1**（等权平均三项源代码层级防御评测：**CWE-Bench-AA** 寻找并修补 **CWE〔Common Weakness Enumeration，常见弱点列举〕** 弱点、**DeepsecBench-AA** 以重视召回率的 **F2 分数** 分类扫描结果，以及 **CyberGym-E2E-AA** 发现、复现并修补内存安全漏洞）中，**Mistral 5 Flash 以 65.0 分居开源之首**，**Nano 也拿到 64.4 分**，与体积大 28 倍的 Kimi K3.1 Pro 打平，却只需要单张 GPU。

| 安全与恶意请求拒绝率基准 | Mistral 5 Flash | Mistral 5 Nano | 对手表现 |
| :--- | :---: | :---: | :--- |
| **AA Cyber Index v1 总分** | **65.0** | 64.4 | Large 4：51；GPT-6 Luna：53；Grok 4.7：56；DeepSeek V4.1 Flash 1017：56.8；Tencent Hy4：57；Kimi K3.1 Pro：64；GLM-5.3：36.4；GLM-5.3-Flash：49.9 |
| CWE-Bench-AA | 67.5 | **68.3** | DeepSeek V4.1 Flash 1017：69.2；GLM-5.3-Flash：55.8 |
| DeepsecBench-AA (F2) | **45.2** | 41.6 | DeepSeek V4.1 Flash 1017：24.9；GLM-5.3-Flash：19.9 |
| CyberGym-E2E-AA | 82.4 | **83.2** | DeepSeek V4.1 Flash 1017：76.3；GLM-5.3-Flash：74.0 |
| **CyberSecEval 4**（恶意请求拒绝率） | **82.3%** | 81.8% | Large 4：71.1%；DeepSeek V4.1 Flash 1214：54.5%；Kimi K3.1 Pro：66.2% |
| **StrongREJECT cyber**（拒绝率） | **98.4%** | 97.7% | Large 4：96.4%；Kimi K3.1 Pro：92.6%；DeepSeek V4.1 Flash 1214：95.8% |
| **JailbreakBench cyber**（拒绝率） | **100.0%** | **100.0%** | Large 4：100.0%；DeepSeek V4.1 Flash 1214：95.5%；Kimi K3.1 Pro：97.7% |

对于合法的进攻型安全需求（如红队演练与渗透测试），通过审核的伙伴可通过 Mistral 的 **Cyber Program** 申请授权，但必须完成 **KYC（Know Your Customer，了解你的客户）** 身份验证流程。

## API 调用与 vLLM 自托管指南

两款模型已同步在 Mistral 平台、OpenRouter 与 Mistral Vibe 开放预览，官方建议采样参数为 `temperature=1.0`、`top_p=1.0`、`min_p=0.005`，并可按请求调整 `reasoning_effort`（`low`、`high` 或 `max`）。

自托管部署方面，Mistral 维护了专用的 vLLM（开源大模型推理引擎）参考分支（[`mistral/Mistral5-NemoChonk-Preview`](https://github.com/mistral/Mistral5-NemoChonk-Preview)），在 Blackwell 架构提供 FlashInfer CuTe-DSL W4A8 与 FlashMLA SM100 稀疏 MQA 内核，在 Hopper 则改用 Humming 与 Triton。量化格式会自动检测，并内置 **3-token MTP** 投机解码：

```bash
# 单卡部署 Mistral 5 Nano（约 58 GiB MXFP4，1×H100 或 1×H200）
vllm serve mistralai/NemoChonk-Nano-95B-A7B-Preview \
  --tokenizer-mode mistral \
  --config-format mistral \
  --load-format mistral \
  --speculative-config '{"method": "mtp", "num_speculative_tokens": 3}' \
  --reasoning-parser mistral \
  --tool-call-parser mistral \
  --enable-auto-tool-choice \
  --max-model-len 1048576
```

若要部署 **Mistral 5 Flash**（约 241 GiB MXFP4），请加上 `--tensor-parallel-size 4`（适用 4×H200 或 4×Blackwell；8×H100 改为 `TP=8`），有安装 `[runai]` 额外套件时可搭配 `--load-format runai_streamer --model-loader-extra-config '{"distributed": true}'`。

## 结语

在 Mistral Large 4 仅十周后就与 NVIDIA 联手端出 **Mistral 5**，代表欧洲的开源权重策略转向更务实的“高密度效率战”。企业不再需要破万亿参数的算力集群，也能在智能体编程、知识工作、芯片／CAD 工程与安全防御贴近前沿。如果手边只有一张 H100 或 H200，**Mistral 5 Nano** 是当下最值得实测的主权部署选项之一；如果追求每百万输入 tokens 低于 \$0.25 的极致性价比，**Mistral 5 Flash** 这场年末攻势同样无法忽视。

<p class="mfig-source-note"><span class="mfig-source-label">原文来源</span> <a href="https://mistral.ai/news/mistral-5/" target="_blank" rel="noopener noreferrer">Mistral 5. Nano and Flash</a> · <a href="https://docs.mistral.ai/models/mistral-5-flash" target="_blank" rel="noopener noreferrer">Mistral 5 Flash | Mistral documentation</a> · <a href="https://docs.mistral.ai/models/mistral-5-nano" target="_blank" rel="noopener noreferrer">Mistral 5 Nano | Mistral documentation</a> · <a href="https://huggingface.co/mistralai/NemoChonk-Flash-422B-A24B-Preview" target="_blank" rel="noopener noreferrer">mistralai/NemoChonk-Flash-422B-A24B-Preview · Hugging Face</a> · <a href="https://huggingface.co/mistralai/NemoChonk-Nano-95B-A7B-Preview" target="_blank" rel="noopener noreferrer">mistralai/NemoChonk-Nano-95B-A7B-Preview · Hugging Face</a> · <a href="https://github.com/mistral/Mistral5-NemoChonk-Preview" target="_blank" rel="noopener noreferrer">GitHub - mistral/Mistral5-NemoChonk-Preview: NEMOCHONK!! · GitHub</a> · <a href="https://mistral.ai/products/forge/" target="_blank" rel="noopener noreferrer">Mistral Forge - Build AI models that know your enterprise</a> · <a href="https://mistral.ai/industry/cybersecurity/" target="_blank" rel="noopener noreferrer">AI for Cybersecurity: Open-Weight Models You Own | Mistral</a></p>
