---
title: "Amazon Ergo 深度解析：1.1T 开源权重编码 MoE、3:1 混合注意力与 Trainium3SR 2,200 tok/s 推理"
description: "深入解析 Amazon Frontier Model Research 推出的 1.1T 总参数（55B 激活）开源权重模型 Amazon Ergo：1M 上下文、3:1 SWA-512 + Global NoPE 混合注意力、ReLU² MoE 专家、3.24B Ergo-dspark 投机解码草稿模型，以及 Trainium3 / SGLang / vLLM 部署指南。"
pubDate: 2026-12-06T23:15:36+01:00
category: "AI Research"
tags: ["LLM", "Amazon Ergo", "MoE", "Speculative Decoding", "Coding Agents", "Trainium3", "SGLang", "vLLM"]
keywords: ["Amazon Ergo", "Mixture of Experts (MoE)", "投机解码", "Trainium3", "SGLang", "vLLM", "Coding Agents", "1M 上下文", "LLM 推理架构", "AI 工程师"]
featured: false
author: "Alex Trinity"
readTime: "10 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "收录 AWS 官方 Introducing Amazon Ergo 视觉图与模型规格的编辑封面"
---

2026 年 12 月 1 日，Amazon Frontier Model Research（Amazon FMR）正式发布首个开源权重前沿推理与编码模型 **Amazon Ergo**（`Amazon-FMR/Ergo`）。这是一款总参数达 **1.1T（1.1 万亿）**、每 token 仅激活 **55B** 参数的纯文本（text-only）混合专家模型（MoE），原生支持 **1M（1,048,576）tokens** 上下文与 **128K（131,072）tokens** 最大输出长度，知识截止时间为 2026 年 6 月。模型在 **Amazon Ergo Open-Weights License** 协议下免费开放，允许在遵守可接受使用政策（Acceptable Use Policy）的前提下用于商业用途。

<p class="mfig-source-note"><span class="mfig-source-label">主要参考来源</span> <a href="https://www.aboutamazon.com/amazon-ergo" target="_blank" rel="noopener noreferrer">Introducing Amazon Ergo</a> · <a href="https://huggingface.co/Amazon-FMR/Ergo" target="_blank" rel="noopener noreferrer">Amazon-FMR/Ergo</a> · <a href="https://huggingface.co/Amazon-FMR/Ergo-dspark" target="_blank" rel="noopener noreferrer">Amazon-FMR/Ergo-dspark</a> · <a href="https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-ergo-1-0.html" target="_blank" rel="noopener noreferrer">Amazon Ergo Model Card</a> · <a href="https://docs.sglang.io/cookbook/autoregressive/Amazon/Ergo" target="_blank" rel="noopener noreferrer">SGLang Ergo Cookbook</a> · <a href="https://recipes.vllm.ai/Amazon-FMR/Ergo" target="_blank" rel="noopener noreferrer">vLLM Ergo Recipe</a></p>

<figure class="mfig-frame">
<img src="/images/amazon-ergo/fig01-launch-banner.avif" alt="Amazon Frontier Model Research 发布的 Introducing Amazon Ergo 官方视觉图" width="1200" height="600" loading="eager" />
<figcaption>Amazon Frontier Model Research 发布的 Amazon Ergo 官方发布视觉图。来源：<a href="https://www.aboutamazon.com/amazon-ergo" target="_blank" rel="noopener noreferrer">Introducing Amazon Ergo</a>。</figcaption>
</figure>

与只公布参数规模的常规开源发布不同，Amazon FMR 本次同步公开了完整的 `config.json` 架构细节、多种量化精度权重（MXFP4 / MXFP8 / BF16）、配套的 3.24B 投机解码草稿模型 **Ergo-dspark**，以及首发当日即就绪的 Amazon Bedrock、SGLang 和 vLLM 推理方案——其中在 AWS 自研 **Trainium3SR Turbo** 模式下，输出吞吐可达 **2,200 tokens/s**（有限预览）。

## 模型架构：64 层 3:1 混合注意力与 ReLU² MoE

根据 `Amazon-FMR/Ergo` 仓库的 `config.json` 与 Model Card，Amazon Ergo 在架构设计上围绕「超长上下文低 KV Cache 开销」与「高稀疏度推理效率」进行了深度取舍。

<figure class="mfig-frame">
<img src="/images/amazon-ergo/fig03-ergo-architecture.svg" alt="Amazon Ergo 架构图：64 层网络、3:1 SWA-512 与 Global NoPE 混合注意力、256 路由 ReLU² MoE 专家及 3.24B Ergo-dspark 草稿模型" width="1120" height="560" loading="lazy" />
<figcaption>Amazon Ergo 核心架构与 Ergo-dspark 投机解码协同流程：1 层稠密热身层 + 63 层 MoE 层，每 4 层插入 1 层全局无位置编码注意力（Global NoPE），配合 3.24B 草稿模型实现多 token 并行验证。</figcaption>
</figure>

### 1. 3:1 混合注意力（SWA-512 + Global NoPE）

在长达 1M tokens 的上下文窗口下，全层标准全局注意力会迅速耗尽显存与带宽。Ergo 在 **64 个隐藏层**中采用了 **3:1 混合注意力配比**（`global_attention_every_n_layers = 4`）：

- **48 个局部滑动窗口注意力层（SWA-512）**：窗口大小仅为 **512 tokens**，采用 **GPT-J 风格旋转位置编码（GPT-J RoPE）**，基频 `rope_theta = 1,000,000`。
- **16 个全局无位置编码层（Global NoPE）**：每隔 3 个局部层插入 1 个全局注意力层（无显式 RoPE 位置编码），负责跨百万 token 长度的远距离信息聚合与检索。
- **分组查询注意力（GQA）与 QK-Norm**：全部注意力层均使用 **64 个 Query 头**与 **8 个 KV 头**（`head_dim = 128`），并启用 **QK-Norm** 以稳定超大规模 MoE 训练与长上下文推理时的注意力分数分布。

### 2. ReLU² 稀疏混合专家（MoE）与稠密热身层

Ergo 的前馈网络层由「1 层稠密热身层 + 63 层稀疏 MoE 层」构成（`hidden_size = 8,192`）：

- **第 0 层（Dense Warmup Layer）**：使用 **ReLU²（Squared ReLU）** 激活的稠密 MLP，`first_dense_intermediate_size = 32,768`，用于在进入稀疏路由前充分提取底层词元特征。
- **第 1–63 层（MoE Layers）**：每层包含 **256 个路由专家（Routed Experts）** 与 **1 个共享专家（Shared Expert）**，两者均采用 **ReLU²** 激活函数：
  - 路由专家单专家中间维度 `moe_intermediate_size = 4,096`，每个 token 通过 **`sigmoid_topk`** 路由激活 **top-8** 专家；
  - 采用 **`deepseek` 负载均衡策略**，设置 `moe_routed_scaling_factor = 2.8284`（$\approx 2\sqrt{2}$），并启用 `moe_expert_output_rms_norm = true` 对专家输出做 RMS 归一化；
  - 共享专家中间维度 `shared_intermediate_size = 8,192`，对所有 token 恒定激活。

### 3. 分词器与推理格式

Ergo 使用基于 SentencePiece 的 **`ErgoTokenizer`**，词表大小 **`vocab_size = 262,144`**，并通过专用的 **CONTROL-token** 帧结构来边界化推理过程（Reasoning）与工具调用（Tool Calls），使其在多轮编码智能体（Coding Agents）工作流中能够清晰隔离内部思考与外部工具执行。

| 规格维度 | 参数值 / 配置 |
| :--- | :--- |
| 总参数量 / 每 token 激活参数量 | **1.1T** / **55B** |
| 隐藏层数与维度 | **64 层**（1 层稠密 + 63 层 MoE），`hidden_size = 8,192` |
| 注意力机制 | **3:1 混合注意力**：48 层 SWA-512（GPT-J RoPE, `rope_theta = 1,000,000`）+ 16 层 Global NoPE |
| GQA 配置 | **64 Q-heads / 8 KV-heads**，`head_dim = 128`，启用 QK-Norm |
| MoE 配置 | 256 个 ReLU² 路由专家（top-8，`4,096`）+ 1 个 ReLU² 共享专家（`8,192`），`sigmoid_topk` |
| 上下文窗口 / 最大输出 | **1,048,576（1M）** tokens / **131,072（128K）** tokens |
| 词表与分词器 | SentencePiece `ErgoTokenizer`（`vocab_size = 262,144`） |
| 模态与推理模式 | 纯文本（Text-only），固定推理模式（Always-on Reasoning） |

## 权重发布矩阵与 Ergo-dspark 投机解码

为了让不同硬件规模的团队都能顺利部署，Amazon FMR 在 Hugging Face 上同步发布了 4 个官方检查点（Checkpoints）：

| Hugging Face 仓库 | 精度格式 | 权重体积 | 适用场景 |
| :--- | :--- | :--- | :--- |
| [`Amazon-FMR/Ergo`](https://huggingface.co/Amazon-FMR/Ergo) | **MXFP4** | **626 GB** | 推荐默认生产部署格式（单机 8× H200 / B200 或 Trainium3） |
| `Amazon-FMR/Ergo-mxfp8` | **MXFP8** | **1.17 TB** | 更高数值精度需求的自托管推理 |
| `Amazon-FMR/Ergo-bf16` | **BF16** | **2.22 TB** | 全精度参考基线与二次微调 |
| [`Amazon-FMR/Ergo-dspark`](https://huggingface.co/Amazon-FMR/Ergo-dspark) | **BF16** | **6.48 GB** | 配套投机解码（Speculative Decoding）草稿模型 |

### Ergo-dspark：面向 1.1T MoE 的 3.24B 投机解码草稿模型

对于 55B 激活参数的超大型 MoE 模型而言，自回归解码阶段受限于显存带宽，单步生成延迟往往偏高。为此，Amazon FMR 专门训练并开源了 **3.24B** 参数的草稿模型 **`Ergo-dspark`**（`DSparkDraftModel`）：

- **轻量主干**：仅包含 **5 个解码器层**，保持与主模型一致的 `hidden_size = 8,192` 与 `64Q / 8KV` GQA 结构，MLP 中间维度为 `16,384`，注意力窗口采用 **32,768 tokens** 滑动窗口；
- **多层隐藏状态融合**：草稿模型直接从主模型第 **`[1, 16, 31, 46, 61]`** 层提取隐藏状态特征；
- **块状草稿生成与置信度门控**：每次前向传播生成 **`block_size = 8`** 个候选草稿 token，并配备一个 **Rank-256 Markov 置信度头（Confidence Head）**，在不损失目标模型输出分布的前提下显著提升多 token 一次验证通过率。

## 基准评测表现：聚焦长程编码智能体与终端任务

Amazon Ergo 的核心定位非常明确——面向**长程软件工程（Long-Horizon SWE）、终端自动化（Terminal Agents）与复杂推理工作流**。

<figure class="mfig-frame">
<img src="/images/amazon-ergo/fig02-benchmarks.avif" alt="Amazon Ergo 在软件工程、终端智能体与综合推理基准上的官方评测对比图" width="1200" height="645" loading="lazy" />
<figcaption>Amazon Ergo 官方基准评测结果。来源：<a href="https://www.aboutamazon.com/amazon-ergo" target="_blank" rel="noopener noreferrer">Introducing Amazon Ergo</a>。</figcaption>
</figure>

以下为 `Amazon-FMR/Ergo` 官方 README 公布的完整基准测试成绩：

| 评测基准（Benchmark） | Amazon Ergo 成绩 | 任务领域 |
| :--- | :--- | :--- |
| **FMR-Bench AI SWE** | **65.4** | 智能体软件工程 |
| **FMR-Bench Ultra Long Horizon** | **20.5** | 超长程多步骤开发任务 |
| **FMR-Bench Code Quality** | **32.1** | 生成代码工程质量 |
| **DeepSWE** | **74.2** | 深度代码库修复与理解 |
| **FrontierSWE v2** | **31.5** | 前沿复杂软件工程基准 |
| **Terminal-Bench 4.0** | **46.2** | 终端命令行与系统操作智能体 |
| **ProgramBench** | **23.5** | 程序合成与算法实现 |
| **Terminal-Bench Science 0.1** | **21.3** | 科学计算与终端科研工作流 |
| **FrontierML** | **24.5** | 机器学习工程与实验任务 |
| **AutomationBench-AA** | **70.0** | 自动化智能体工作流 |
| **GDPval-AA 1.0** | **86.2** | 经济价值导向智能体评估 |
| **Briefcase-AA 1.1** | **1615 Elo** | 专业办公与分析任务对抗评分 |

## 推理部署、Trainium3SR 加速与定价

Amazon Ergo 在发布当日即提供了托管 API 与主流开源推理引擎的双轨支持：

### 1. Amazon Bedrock（Trainium3 与 Trainium3SR Turbo）

- **标准托管性能与定价**：运行于 AWS Trainium3 集群，标准模式输出速度 **>400 output tok/s**；定价为每百万输入 tokens **\$1**、缓存输入 **\$0.03**、输出 **\$3**，并基于 **AWS Nitro System** 提供零数据留存（Zero Data Retention）保障。
- **Trainium3SR Turbo 模式**：在有限预览（Limited Preview）中，借助 AWS 下一代推理优化硬件 **Trainium3SR**，Ergo 的单请求输出吞吐可冲上 **2,200 output tok/s**，将长程编码智能体的多轮等待时间压缩到亚秒级响应体感。

### 2. SGLang 与 vLLM 开源自托管

- **SGLang**：官方提供原生支持镜像 `lmsysorg/sglang:ergo`（GPU 集群）以及面向 AWS `trn3.48xlarge` 实例的 `sglang-neuron` 后端，完整启动参数可参考 [SGLang Ergo Cookbook](https://docs.sglang.io/cookbook/autoregressive/Amazon/Ergo)。
- **vLLM**：可通过 [vLLM Ergo Recipe](https://recipes.vllm.ai/Amazon-FMR/Ergo) 直接拉起 MXFP4 / MXFP8 推理服务并启用 `Ergo-dspark` 投机解码。
- **官方推荐采样参数**：`temperature = 1.0`、`top_p = 0.99`，`max_tokens` 最高可设为 `131,072`。

## 局限性、工程实践建议与安全评估

在将 Amazon Ergo 接入生产编码流水线之前，工程团队需要注意 Model Card 中明确列出的几项边界条件：

1. **纯文本且固定推理模式**：Ergo 不支持图像或多模态输入，且推理强度不可关闭（Always-on Reasoning），不适合对极低首字延迟（TTFT）敏感的简单闲聊场景。
2. **首轮一次通过率与闭源旗舰的差距**：Model Card 坦承，在部分基准的首次尝试准确率（First-Attempt Accuracy）上，Ergo 仍落后于顶级闭源前沿模型。因此在实际编码智能体中，**务必将 Ergo 置于「生成 → 运行单元测试 / Lint → 读取报错并迭代修复」的闭环（Agentic Loop）中**，利用其高吞吐与低成本优势通过多轮验证收敛结果。
3. **安全与合规**：该模型已通过 Amazon **Frontier Model Safety Framework** 的系统性安全评估，并随发布公开了符合 **EU AI Act** 要求的训练数据摘要 PDF。

<p class="mfig-source-note"><span class="mfig-source-label">延伸阅读与官方资源</span> <a href="https://www.aboutamazon.com/amazon-ergo" target="_blank" rel="noopener noreferrer">Introducing Amazon Ergo</a> · <a href="https://huggingface.co/Amazon-FMR/Ergo" target="_blank" rel="noopener noreferrer">Amazon-FMR/Ergo</a> · <a href="https://huggingface.co/Amazon-FMR/Ergo-dspark" target="_blank" rel="noopener noreferrer">Amazon-FMR/Ergo-dspark</a> · <a href="https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-ergo-1-0.html" target="_blank" rel="noopener noreferrer">Amazon Ergo Model Card</a> · <a href="https://docs.sglang.io/cookbook/autoregressive/Amazon/Ergo" target="_blank" rel="noopener noreferrer">SGLang Ergo Cookbook</a> · <a href="https://recipes.vllm.ai/Amazon-FMR/Ergo" target="_blank" rel="noopener noreferrer">vLLM Ergo Recipe</a></p>
