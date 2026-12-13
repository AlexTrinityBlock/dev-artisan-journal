---
title: "MiniMax M4 深度解析：2.74T MoE 架构、MSA2 前瞻稀疏注意力与 28 专家强化学习"
description: "全面拆解 MiniMax M4：2.74T 总参数 / 66B 激活参数原生多模态 MoE、1M 上下文窗口、MSA2 前瞻稀疏注意力与 MFlashKV 异步卸载、28 个领域 RL 专家经 MOPD 蒸馏，以及 27/30 开源基准 SOTA 表现。"
pubDate: 2026-12-03T00:06:34+01:00
category: "AI Research"
tags: ["LLM", "MiniMax M4", "MoE", "Sparse Attention", "Reinforcement Learning", "Inference"]
keywords: ["MiniMax M4", "MoE 混合专家", "MSA2 前瞻稀疏注意力", "MFlashKV", "多模态 AI", "强化学习 RL", "LLM 推理优化", "开源权重模型", "AI 工程师", "AI 研究员"]
featured: false
author: "Alex Trinity"
readTime: "14 min read"
cardImage: "./cover.webp"
cardImageAlt: "包含 MiniMax 官方标志、Figure 1 智能体基准与昇腾 950DT 推理效率及 M4 核心规格的文章封面"
---

2026 年 12 月 3 日，MiniMax 正式发布全新旗舰级开源权重（Open-Weight，权重即将开放下载）原生多模态混合专家模型 **MiniMax M4**（`MiniMax-M4`）。在总参数规模达到 **2.74 万亿（2.74T）**、单 Token 激活参数 **660 亿（66B）** 以及 **100 万（1M）Token** 上下文窗口的前提下，M4 在 30 项主流基准测试中斩获 **27 项开源权重 SOTA**，并在华为昇腾 950DT（Ascend 950DT）上实现 **100 tps/user 延迟下 1,589 tps/chip** 的推理吞吐，正面追平 NVIDIA GB300 同级集群并超越所有 GB200 基线。

<p class="mfig-source-note"><strong>原始来源：</strong>本文所有架构规格、基准数据与实验结果均整理自官方技术报告 <a href="https://github.com/MiniMax-AI/MiniMax-M4/blob/main/docs/MiniMax_M4_Technical_Report.pdf" target="_blank" rel="noopener noreferrer">MiniMax-M4: Scaling Model Intelligence Under Compute Constraints</a>、官方 GitHub 仓库 <a href="https://github.com/MiniMax-AI/MiniMax-M4" target="_blank" rel="noopener noreferrer">MiniMax-AI/MiniMax-M4</a>、官方发布日志 <a href="https://platform.minimax.io/docs/release-notes/models" target="_blank" rel="noopener noreferrer">Models - MiniMax API Docs</a> 以及 <a href="https://huggingface.co/MiniMaxAI" target="_blank" rel="noopener noreferrer">Hugging Face (MiniMaxAI)</a>。</p>

M4 的核心命题非常明确：**如何在有限的算力与硬件带宽约束下，持续扩展模型智能（Scaling Model Intelligence Under Compute Constraints）**。为此，MiniMax 团队没有单纯堆砌参数或依赖更高规格的 HBM 显存，而是在注意力机制、KV 缓存调度、优化器设计、后训练强化学习（RL）以及推理引擎五个层面同步重构。

<figure class="mfig-frame">
<img src="/images/minimax-m4/fig01-agentic-overview.avif" alt="MiniMax M4 六项核心智能体基准测试对比与华为昇腾 950DT 推理吞吐曲线" loading="lazy" decoding="async" />
<figcaption>图 1：MiniMax M4 在 SWE-Marathon、Frontier SWE-v2、Vibe Code Bench、Frontier Finance、OSWorld v2.1 与 FrontierCS 2 上的开源对比，以及在昇腾 950DT 上对比 GB300/GB200 的解码吞吐曲线（来源：MiniMax-M4 技术报告 Figure 1）。</figcaption>
</figure>

## 1. 骨干网络规格与 MSA2 前瞻稀疏注意力

MiniMax M4 采用原生多模态 MoE 架构，其骨干网络核心维度如下（技术报告 Section 4.2）：

- **隐藏层维度（Hidden Size）**：`7,168`
- **总层数**：`68` 层（前 `4` 层为稠密层 Dense Layers，其余 `64` 层为 MoE 层）
- **MoE 路由配置**：每层配备 `384` 个路由专家（每次激活 `top-4`）外加 `1` 个共享专家，FFN 中间层维度为 `5,120`
- **归一化设计**：零中心化 RMSNorm（zero-centered RMSNorm）配合逐头 QK-Norm（per-head QK-Norm）
- **上下文窗口**：原生支持 `1,000,000`（1M）Tokens

<figure class="mfig-frame">
<img src="/images/minimax-m4/fig03-m4-architecture.avif" alt="MiniMax M4 整体架构图：包含堆叠式 MSA2 前瞻稀疏注意力与模态分离 MoE 路由" loading="lazy" decoding="async" />
<figcaption>图 2：MiniMax M4 整体架构，展示 68 层骨干中的 MSA2 前瞻稀疏注意力（m=2 步长前瞻、4 倍压缩索引器、Shared-KV MQA）与文本/视觉模态分离 MoE 路由（来源：MiniMax-M4 技术报告 Figure 3）。</figcaption>
</figure>

### MSA2：为百万上下文与硬件带宽而生的稀疏注意力

为了在 1M 上下文下突破内存带宽与 KV 缓存容量瓶颈，M4 在全部 `68` 层注意力中部署了 **MiniMax Sparse Attention 2（MSA2）**（其中前 `2` 层省略索引器前瞻）：

1. **Shared-KV MQA（共享键值多查询注意力）**：每层设置 `H_q = 128` 个查询头，共同复用 `H_kv = 1` 个键值头（分组比率 `G = 128`），K 与 V 的头维度均为 `d_h = 256`。
2. **Rotary-Free Values（无旋转位置编码的 Value）**：仅对每个头的 `d_R = 64` 维度施加 RoPE 旋转位置编码（`k_j = [R_j c_j^R; c_j^N]`），而 Value 向量 `v_j = c_j^N` 仅使用剩余的 `192` 个非旋转维度。这一设计彻底消除了在 BF16 与 FP8 低精度下进行逆旋转变换所带来的舍入误差。
3. **细粒度块稀疏注意力（Fine-Grained Block-Sparse Attention）**：以 `B_k = 16` 个 Token 为一个块（Block），每个查询动态检索 `k = 128` 个最相关的块（即单次检索 `2,048` 个 Token）。关键在于，每个 8-bit 量化后的 KV 块（`16 × 256`）大小恰好为 `4,096` 字节，与现代 NVMe SSD 的 **`4 KiB` 物理页完美对齐**。
4. **4 倍压缩多头索引器（Compressed Multi-Head Indexer）**：索引分支（Index Branch）采用 `H_I = 16` 个索引查询头与 `1` 个索引键头（维度 `d_I = 128`，其中 `d_R = 64` 维使用 RoPE），并通过 `4×` 键序列压缩，使每个 16-Token 块仅需保留 4 个压缩键即可完成高精度相似度打分。
5. **跨层索引器前瞻（Indexer Lookahead, `m = 2`）**：对于第 `n >= 2` 层的注意力计算，其 Index Branch 并不等待第 `n-1` 层的输出，而是直接读取两层之前（第 `n-2` 层）的注意力后残差 `x'_{n-2}`。这使得索引打分与异步 SSD KV 预取可以与中间的 **2 个 MoE 块 + 1 个注意力块**的计算完全重叠。

<figure class="mfig-frame">
<img src="/images/minimax-m4/msa2-lookahead-pipeline.svg" alt="MSA2 m=2 前瞻流水线示意图：索引打分与 SSD KV 预取和两层计算重叠" loading="lazy" decoding="async" />
<figcaption>图 3：MSA2 <code>m = 2</code> 跨层前瞻流水线。第 n 层的索引计算与 MFlashKV 的 4 KiB 异步 SSD 预取在 n-2 层残差处提前触发，与后续 MoE 及注意力计算并行执行。</figcaption>
</figure>

得益于 Shared-KV MQA、无旋转 Value 与硬件对齐的块稀疏设计，MSA2 的算子计算效率相比上一代 MSA 实现了大幅跃升（技术报告 Figure 6）：

- **BF16 Forward**：相对算子 TFLOP/s 提升 **`3.98×`**
- **BF16 Backward**：相对算子 TFLOP/s 提升 **`1.54×`**
- **FP8 Prefill**：相对算子 TFLOP/s 提升 **`4.48×`**
- **FP8 Decode**：相对算子 TFLOP/s 提升 **`8.00×`**

<figure class="mfig-frame">
<img src="/images/minimax-m4/fig04-msa2-kernel-tflops.avif" alt="MSA2 与 QSA、GLM DSA、V4-Pro CSA、MSA 在 BF16 与 FP8 下的算子 TFLOP/s 对比" loading="lazy" decoding="async" />
<figcaption>图 4：多种稀疏注意力算子（QSA、GLM DSA、V4-Pro CSA、MSA 与 MSA2）在 BF16 前向/反向以及 FP8 Prefill/Decode 下的相对 TFLOP/s 性能对比（来源：MiniMax-M4 技术报告 Figure 6）。</figcaption>
</figure>

## 2. 原生多模态视觉通路、QAT 量化与 Muon 优化器

### 原生视觉编码与模态分离 MoE 路由

MiniMax M4 并非外挂视觉适配器，而是从头构建了原生多模态通路（Section 2.2 & 2.4.1）：

- **MiniMax ViT**：基于约 `631M` 参数的 ViT-H 骨干（`32` 层、GELU FFN），彻底移除绝对位置编码与 `[CLS]` Token，改用 **3D RoPE**（在 80 维注意力头中分别为时间 `t`、高度 `h`、宽度 `w` 分配 `26` 个旋转维度）。
- **时空压缩投影**：输入图像/视频按 `28` 像素的倍数缩放，经过 `2×14×14` 的时空切片嵌入（双帧时间合并）与 `2×2` 空间合并 MLP 投影器，实现**单张图像 `4×` Token 压缩**、**视频帧对 `8×` Token 压缩**。
- **模态分离负载均衡**：针对文本与视觉 Token 分布差异，MoE 路由在文本 Token 上采用带状态偏置更新的 **Token-Choice 路由**，而在视觉 Token 上采用 **Block-Wise Expert-Choice 路由**，防止多模态混合训练时的专家坍塌。

### 感知量化训练（QAT）、DSpark 草稿模型与 Muon

为了在不损失智能体长程推理精度的前提下实现极致低比特推理，M4 从 1M 上下文中期训练（Mid-training）阶段起便全程引入 **QAT** 与联合投机解码训练（Section 2.3 & 2.4.2–2.4.3）：

- **混合精度 QAT 策略**：MoE 路由专家采用 **1D 块缩放 FP4（1D block-scaled FP4）**；注意力投影与共享专家采用 **FP8**；稀疏注意力的 `qkv` 采用 **FP8 E4M3**；索引器的 Q/K 同样采用 **块缩放 FP4**。
- **DSpark 投机草稿模型**：一个 `5` 层稠密草稿模型（Draft Model）从 1M 阶段开始与主干模型联合训练（梯度不回传至主干），并在 RL 阶段配合在线 **Rollout Anchor Replay（RAR）** 保持高接受率。
- **Muon + AdamW 混合优化器**：骨干网络中的 2D 矩阵权重全面采用 **Muon** 优化器，其定制的 10 步 Newton-Schulz 迭代可将低至 `10^-5` 的奇异值稳定映射至接近 `1`（在 MOPD 蒸馏阶段动量设为 `beta = 0.80` 以避免过冲）；Embedding、LM Head、归一化层与 ViT 则继续使用 AdamW。

## 3. 交互式探索：M4 架构、MSA2 计算量与 API 估算器

你可以通过下方的交互式实验室，直观切换查看 MiniMax M4 的 2.74T MoE 参数拆解、MSA2 前瞻稀疏注意力在不同上下文长度下的 KV 检索与内存压缩比，以及不同推理深度（Reasoning Effort）下的 API 成本对比：

<div id="mm4-demo" data-lang="zh-hans"></div>
<script src="/js/minimax-m4-demo.js" defer></script>

## 4. 三阶段训练与 28 专家强化学习流水线

MiniMax M4 的训练管线清晰地划分为预训练、中期上下文扩展（占预训练算力的 `20%`）以及后训练强化学习（占预训练算力的 `21%`）：

1. **预训练（Pre-training）**：在 `24K` 上下文长度下采用 WSD 学习率调度（峰值学习率 `2e-5`，权重衰减 `0.1`）。
2. **中期训练与冷启动（Mid-training）**：Stage 1 通过 YaRN 将上下文扩展至 `192K`；Stage 2 进一步扩展至 `1M` Tokens 并开启 QAT 与 DSpark 联合训练；Stage 3 使用 ChatML 格式进行 SFT 冷启动，显式注入五档推理深度：`low`、`medium`、`high`、`xhigh` 与 `max`。
3. **后训练强化学习（RL）—— Scale-Out 与 Scale-In**：
   - **MSynth + Mill 环境合成**：自动生成 Harbor 格式的 `(Query, World, Verifier)` 可验证任务，并通过 `Author -> Solver -> Reviewer` 闭环持续过滤和精炼高质量轨迹。
   - **Scale-Out（28 个领域专家 RL，Table 1）**：团队在 7 大以上垂直领域并行训练了 **28 个专用 RL 专家**——涵盖编程（`9` 个）、终端与智能体（`6` 个）、计算机操作 Computer Use（`4` 个）、设计与制品生成（`2` 个）、科学研究（`2` 个）、网络安全（`1` 个）、金融（`2` 个）以及其他专业领域（`2` 个，含法律/咨询与电路工程）。训练采用 **CISPO** 算法，并引入推理长度与交互轮次联合惩罚项。
   - **Scale-In（MOPD 多教师在策略蒸馏）**：通过 **Multi-Teacher On-Policy Distillation（MOPD）** 将全部 28 个领域专家的能力蒸馏回单一模型，配合分阶段视野扩展（staged horizon expansion），仅用 `10%–15%` 的 GPU 小时便在前缀阶段抹平了 `>=80%` 的能力差距。

<figure class="mfig-frame">
<img src="/images/minimax-m4/fig02-rl-scaling-mopd.avif" alt="MiniMax M4 后训练 RL 扩展范式：28 专家 Scale-Out 到 MOPD Scale-In 与无饱和 Scale-Up" loading="lazy" decoding="async" />
<figcaption>图 5：MiniMax M4 后训练 RL 范式演进：从 28 个领域 RL 专家并行扩展（Scale-Out），经多教师在策略蒸馏（MOPD Scale-In）融合为统一模型，并实现持续不饱和的 RL 算力扩展（Scale-Up）（来源：MiniMax-M4 技术报告 Figure 2）。</figcaption>
</figure>

## 5. 推理与 RL 基础设施：MFlashKV、昇腾 950DT 与 Forge

在系统工程层面，MiniMax M4 将算法特性与硬件 I/O、集群调度深度耦合（Section 3.3 & 6.4）：

- **MFlashKV 异步卸载**：由 GPU 驱动的异步 SSD I/O 引擎，将冷 KV 历史以 `4 KiB` 页粒度卸载至本地或远端 SSD，并借由 MSA2 的 `m = 2` 前瞻信号提前触发预取，使 SSD 读取延迟几乎完全隐匿于计算流中。
- **Fast MegaEngine**：采用持久化超级内核（Persistent Megakernels）与 8 路张量并行（TP），并专门指派 `1` 个独立 GPU Rank（`Rank 0`）专职运行 Index Branch。
- **昇腾 950DT 高能效推理（Figure 1b）**：相比 NVIDIA GB300，华为昇腾 950DT 的 HBM 容量仅为 `0.50×`（144 GB vs 288 GB）、HBM 带宽为 `0.50×`（4 TB/s vs 8 TB/s）、FP8 算力为 `0.20×`（1 PF vs 5 PF）、FP4 算力为 `0.13×`（2 PF vs 15 PF）。但依托 MSA2 与 FP4 QAT，2.74T 的 M4 在昇腾 950DT 上仍跑出了 **`1,589 tps/chip`（@ `100 tps/user`）** 的成绩，与 GB300 同级对手持平，并领先所有 GB200 基线。
- **Forge 与 AFlow 平台**：支持共置 EPD（Encode/Prefill/Decode）与训练池的 `5–10` 秒原位 P/D 热切换；预测式 Rollout 调度相比固定 P/D 提升 **`+51%`** 吞吐（相比响应式提升 `+13%`）；基于差量的专家权重热切换可在 `<10` 秒内完成（仅传输 `1%–10%` 检查点体积）；配合 Tree-MSA、Rollout 驱动的 EPLB 负载均衡以及零侵入的 AFlow 工具网关（[agent.minimax.io](https://agent.minimax.io/)）。

<figure class="mfig-frame">
<img src="/images/minimax-m4/fig05-mflashkv-timeline.avif" alt="MFlashKV 执行时间线：n-2 前瞻索引与异步 SSD KV 读取同中间层计算重叠" loading="lazy" decoding="async" />
<figcaption>图 6：MFlashKV 执行时间线示意图，展示如何利用 <code>n-2</code> 层前瞻索引发起异步 SSD KV 读取，并与后续 MoE 与注意力计算完全重叠（来源：MiniMax-M4 技术报告 Figure 11）。</figcaption>
</figure>

<figure class="mfig-frame">
<img src="/images/minimax-m4/fig06-forge-architecture.avif" alt="Forge 后训练与 AFlow 架构图：EPD 分离、Fast MegaEngine、专家节点与检查点服务" loading="lazy" decoding="async" />
<figcaption>图 7：Forge 后训练框架与 AFlow 网关架构，包含 EPD 推理/训练池、Fast MegaEngine、28 专家节点与差量检查点服务（来源：MiniMax-M4 技术报告 Figure 20）。</figcaption>
</figure>

## 6. 基准测试全景：30 项评测拿下 27 项开源 SOTA

在技术报告 Table 2（Page 55，统一开启 `max` 推理深度）中，MiniMax M4 与 Kimi K3.1 Pro、DeepSeek-V4.1-Flash-1017、GLM-5.3 等开源权重模型及闭源旗舰进行了全面对比，在 **30 项基准测试中取得 27 项开源第一**。

### 智能体编程（Agentic Coding：10/11 开源 SOTA）

| 基准测试 | MiniMax-M4 | Kimi K3.1 Pro | DeepSeek-V4.1-Flash-1017 | GLM-5.3 | Claude Opus 5.5 | Claude Fable 5.2 | Gemini 4 Neon |
|---|---:|---:|---:|---:|---:|---:|---:|
| FrontierCode-AA 2.0 | **33.0** | 25.5 | 28.2 | 21.6 | 46.9 | 48.8 | 44.4 |
| Terminal Bench 4.1 | 56.6 | **68.2** | 32.3 | 40.9 | 59.1 | 61.6 | 65.2 |
| SWE-Marathon v1.2 | **44.0** | 39.2 | 29.2 | 32.9 | 72.5 | 73.3 | 58.3 |
| SWE-SWEEP | **3.9** | 2.9 | 1.6 | 1.0 | 3.6 | 12.3 | 12.8 |
| Frontier SWE-v2 | **38.8** | 34.4 | 33.9 | 30.2 | 62.3 | 69.9 | 62.4 |
| ProgramBench | **40.0** | 31.5 | 29.1 | 19.0 | 65.0 | 63.5 | — |
| NL2Repo-Pro Bench | **44.3** | 40.3 | 37.7 | 30.6 | 61.7 | — | — |
| Vibe Code Bench v1.1.1 | **76.4** | 71.5 | 74.6 | 66.3 | 78.5 | 83.5 | 80.2 |
| Code++ (Internal) | **50.3** | 46.5 | 38.3 | 26.8 | 86.5 | — | 82.3 |
| Code Arena (WebDev Overall) | **1725.0** | 1682.0 | 1661.0 | 1623.0 | 1818.0 | 1819.0 | 1759.0 |
| DesignArena (HTML) | **1440.0** | 1402.0 | 1361.0 | 1335.0 | 1445.0 | 1460.0 | 1437.0 |

### 科研与系统工程（Research & Systems Engineering：5/6 开源 SOTA）

| 基准测试 | MiniMax-M4 | Kimi K3.1 Pro | DeepSeek-V4.1-Flash-1017 | GLM-5.3 | Claude Opus 5.5 | Gemini 4 Neon |
|---|---:|---:|---:|---:|---:|---:|
| PMPP-Hard | 85.5 | **86.9** | 85.5 | 81.1 | 86.9 | 85.5 |
| Terminal Bench Science | **42.9** | 38.1 | 12.9 | 8.1 | 58.7 | 70.5 |
| FrontierCS 2 (FCI) | **46.6** | 32.0 | 26.1 | 34.0 | 53.0 | 56.3 |
| FrontierRSI v1.1 | **15.8** | 13.7 | — | — | 31.1 | 32.5 |
| Posttrain Bench v1.2 | **38.2** | 36.5 | 30.5 | 34.5 | 43.8 | 40.6 |
| RSI-Infra Bench | **22.5** | 10.0 | 14.2 | 13.8 | 40.0 | 43.2 |

### 通用智能体、芯片工程与金融商业

- **通用智能体（General Agent）**：Agent Arena 达到 `1194.0`（开源 SOTA）、Vals Index v2.2 达到 `61.7`（开源 SOTA）、OSWorld v2.1 达到 `80.0`（开源 SOTA）；GDPx v1.0 为 `5.3`（Kimi K3.1 Pro 为 `6.3`）。
- **芯片工程（Chip Engineering）**：Analog Design Bench 取得 `88.7`（开源 SOTA）；Razavi-Bench 取得 `94.3`（开源 SOTA，超越 GPT-6.2 Sol 的 `92.7`）。
- **金融与商业（Finance & Business：7/7 全胜开源 SOTA）**：Finance Agent v2 `66.7`、Vals Finance Index `63.7`、Frontier Finance `64.1`（超越 Claude Opus 5.5 的 `57.2` 与 GPT-6.2 Sol 的 `47.0`）、Banker Tool Bench `75.5`、EMB `72.8`、Tax Agent Bench `44.5`，以及 YC-Bench `$2.9M`（追平 Claude Opus 5.5 的 `$2.9M`）。

## 7. API 接入、推理深度控制与定价

开发者目前已可通过 MiniMax 官方平台直接调用 `MiniMax-M4`，支持双协议兼容端点与五档可控推理深度（`output_config: {"effort": "max"}`，可选 `low`、`medium`、`high`、`xhigh`、`max`）：

- **模型标识（Model ID）**：`MiniMax-M4`
- **Anthropic 兼容端点**：`https://api.minimax.io/anthropic`
- **OpenAI 兼容端点**：`https://api.minimax.io/v1`
- **API 定价（每百万 Tokens）**：
  - **输入（Input）**：`$0.80 / M`
  - **输出（Output）**：`$3.10 / M`
  - **提示词缓存读取（Prompt Caching Read）**：`$0.05 / M`
  - *(对比参考：`MiniMax-M3.1-Flash` 为 `$0.15` 输入 / `$0.60` 输出 / `$0.015` 缓存读取)*

<figure class="mfig-frame">
<img src="/images/minimax-m4/fig07-reasoning-effort-scaling.avif" alt="MiniMax M4 五档推理深度（low 到 max）在 Code++、OSWorld V2.1 与 Frontier Finance 上的得分与输出 Token 扩展曲线" loading="lazy" decoding="async" />
<figcaption>图 8：五档推理深度（<code>low</code> 至 <code>max</code>）在 Code++、OSWorld V2.1 与 Frontier Finance 上的准确率随输出 Token 增长的扩展曲线（来源：MiniMax-M4 技术报告 Figure 28）。</figcaption>
</figure>

<p class="mfig-source-note"><strong>主要参考资料与官方链接：</strong>
1. 官方技术报告：<a href="https://github.com/MiniMax-AI/MiniMax-M4/blob/main/docs/MiniMax_M4_Technical_Report.pdf" target="_blank" rel="noopener noreferrer">MiniMax-M4: Scaling Model Intelligence Under Compute Constraints</a>；
2. 官方 GitHub 仓库：<a href="https://github.com/MiniMax-AI/MiniMax-M4" target="_blank" rel="noopener noreferrer">MiniMax-AI/MiniMax-M4</a>；
3. 模型发布日志：<a href="https://platform.minimax.io/docs/release-notes/models" target="_blank" rel="noopener noreferrer">Models - MiniMax API Docs</a>；
4. 文本生成与推理深度文档：<a href="https://platform.minimax.io/docs/guides/text-generation" target="_blank" rel="noopener noreferrer">Text Generation - MiniMax API Docs</a>；
5. 官方 API 定价：<a href="https://platform.minimax.io/docs/pricing/overview" target="_blank" rel="noopener noreferrer">Pricing Overview - MiniMax API Docs</a>；
6. MiniMax Code 智能体平台：<a href="https://agent.minimax.io/" target="_blank" rel="noopener noreferrer">MiniMax Code (agent.minimax.io)</a>；
7. 安全验证脚本仓库：<a href="https://github.com/MiniMax-AI/Research" target="_blank" rel="noopener noreferrer">MiniMax-AI/Research</a>；
8. 开源权重组织主页：<a href="https://huggingface.co/MiniMaxAI" target="_blank" rel="noopener noreferrer">Hugging Face (MiniMaxAI)</a>。</p>
