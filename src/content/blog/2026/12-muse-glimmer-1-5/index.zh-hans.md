---
title: "Muse Glimmer 1.5：Meta 30B 本地多模态智能体模型，1M 上下文、QAD 4-Bit 量化与 DFlash-2 技术深潜"
description: "深度解析 Meta Superintelligence Labs 发布的 29.6B 开源权重本地编程与智能体模型 Muse Glimmer 1.5（蒸馏自 Muse Wonder）：涵盖 3:1 混合 SWA-2048 注意力架构、QAD NVFP4 与 INT4w/INT8a 量化、DFlash-2 推测解码、24 GB+ 硬件部署矩阵、完整 27 项基准测试、安全性与评估方法论。"
pubDate: 2026-12-19T18:15:00+01:00
category: "AI"
tags: ["Muse Glimmer 1.5", "Meta AI", "Open Weights", "Local LLM", "Quantization", "NVFP4", "INT4", "Speculative Decoding", "DFlash-2", "Coding Agents", "Multimodal", "ExecuTorch", "vLLM", "llama.cpp", "LLM Benchmarks"]
keywords: ["Muse Glimmer 1.5", "Meta Superintelligence Labs", "Muse Wonder", "glimmer_1_5", "muse-inference", "QAD", "量化感知蒸馏", "NVFP4", "INT4w INT8a", "DFlash-2", "推测解码", "SWA-2048", "1M 上下文", "本地编程智能体", "Open WebUI", "ExecuTorch", "GGUF", "vLLM", "SGLang", "AA Intelligence Index v5.0.2", "DeepSWE v1.1", "OSWorld v2.1", "Apache 2.0"]
featured: true
author: "Alex.Hsiao"
readTime: "18 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "Muse Glimmer 1.5 编辑封面图，呈现 Meta 开源权重本地多模态智能体模型与架构规格概览"
---

# Muse Glimmer 1.5：Meta 30B 本地多模态智能体模型，1M 上下文、QAD 4-Bit 量化与 DFlash-2 技术深潜

**2026 年 12 月 18 日**，**Meta（Meta Superintelligence Labs）** 正式发布 **Muse Glimmer 1.5**——一款专为本地端运行设计的开源权重多模态智能体（Agentic）与编程模型，蒸馏自 **Muse Wonder**（前代 Muse Glimmer 1.0 蒸馏自 Muse Spark）。Muse Glimmer 1.5 能在单张消费级或工作站显卡上以 4-bit 精度完整加载，并支持高达 **1,048,576 tokens（1M+）** 的上下文窗口。模型结合约 **29.6B 参数**的稠密 Transformer 骨干与冻结的 **ViT-G/14**（Vision Transformer — Giant，patch 大小为 14）感知编码器，并引入 **QAD**（Quantization-Aware Distillation，量化感知蒸馏）与 **DFlash-2** 推测解码技术。该模型以 **Apache License 2.0** 搭配 Meta 使用政策（不适用于 18 岁以下用户）免费开放下载，知识截止日期为 **2026-02-28**。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://research.meta.ai/blog/muse-glimmer-1-5" target="_blank" rel="noopener noreferrer">Muse Glimmer 1.5: Pushing the Frontier of Local Agentic Models</a> · <a href="https://dev.meta.ai/models/muse-glimmer" target="_blank" rel="noopener noreferrer">Muse Glimmer Official Model Page</a> · <a href="https://research.meta.ai/static/muse-glimmer-1-5-evaluation-methodology" target="_blank" rel="noopener noreferrer">Muse Glimmer 1.5 Evaluation Methodology Report (PDF)</a> · <a href="https://dev.meta.ai/docs/muse-glimmer" target="_blank" rel="noopener noreferrer">Muse Glimmer Developer Documentation</a> · <a href="https://huggingface.co/collections/meta-models/muse-glimmer-15" target="_blank" rel="noopener noreferrer">meta-models/muse-glimmer-15 Hugging Face Collection</a> · <a href="https://huggingface.co/meta-models/Muse-Glimmer-1.5-30B" target="_blank" rel="noopener noreferrer">Muse-Glimmer-1.5-30B (BF16 Model Card)</a> · <a href="https://github.com/meta-models/muse-inference" target="_blank" rel="noopener noreferrer">meta-models/muse-inference (GitHub)</a> · <a href="https://research.meta.ai/blog/developing-capable-models-responsibly" target="_blank" rel="noopener noreferrer">Developing Capable Models Responsibly (MSSF)</a> · <a href="https://research.meta.ai/blog/introducing-muse-glimmer-open-agentic-model" target="_blank" rel="noopener noreferrer">Introducing Muse Glimmer: Open Agentic Model (1.0 Announcement)</a></p>

Muse Glimmer 1.5 与过往 30B 级别本地模型最大的不同，不只是基准分数更高，而是它将模型架构、量化格式、推测解码与运行时工具链围绕“单机部署”进行了彻底的协同设计。正如 Meta 在官方发布文中的总结：“它延续了 Muse Glimmer 1.0 的高效架构，却能交出过去只有数千亿参数模型才能达到的表现。”仅隔一个世代，**AA（Artificial Analysis）Intelligence Index v5.0.2** 就从 **6**（Glimmer 1.0 `high`）跃升至 **34**（Glimmer 1.5 `xhigh`），**DeepSWE v1.1**（`mini_swe_agent_v2`）更从 **4.4** 飙升至 **74.1**。

## 发布规格总览与模型变体

不同于 API 托管的前沿模型，Muse Glimmer 1.5 仅列于**开源权重模型（Open-weight models）**分类下，**无需 Meta API 密钥，也无按 Token 计费的 API 费用**。在 `muse-inference` 中，其模型标识符为 **`glimmer_1_5`**（取代 1.0 版本的 `muse-glimmer-30B`）。

| 属性 | Muse Glimmer 1.5 规格 |
| :--- | :--- |
| **开发团队** | Meta（Meta Superintelligence Labs） |
| **发布日期** | 2026 年 12 月 18 日 |
| **教师模型** | **Muse Wonder**（1.0 蒸馏自 Muse Spark） |
| **开源协议与政策** | Apache License 2.0 + 使用政策（不适用于 18 岁以下用户） |
| **知识截止日期** | `2026-02-28` |
| **`muse-inference` ID** | `glimmer_1_5`（1.0 为 `muse-glimmer-30B`） |
| **输入模态** | 文本 + 图片 + 视频（单张图片上限 **4,096 个视觉 tokens**） |
| **输出模态** | 仅文本（不支持音频输入或输出） |
| **上下文窗口** | **1,048,576 tokens（1M+）**（较 Glimmer 1.0 的 128K 大幅扩展） |
| **输出 Token 上限** | 官方未明文公布（Omnilingual GAIA 评测使用每轮 **25,600 tokens** 上限） |
| **定价** | 免费开源权重下载（无 Meta API 密钥与按 Token 收费） |

官方在 Hugging Face 的 [`meta-models/muse-glimmer-15`](https://huggingface.co/collections/meta-models/muse-glimmer-15) 合集中共发布 **8 个仓库**，涵盖全精度、两种 QAD 4-bit 格式、可移植运行时，以及对应的推测解码草稿模型（Drafter）：

| 仓库（`meta-models/*`） | 格式 / 精度 | 主要用途 |
| :--- | :--- | :--- |
| `Muse-Glimmer-1.5-30B` | **BF16**（Brain Float 16） | 全精度参考权重，适合研究、微调与自定义部署 |
| `Muse-Glimmer-1.5-30B-INT4` | QAD 非对称 **INT4w/INT8a** | 4-bit 权重搭配动态 8-bit 激活值，支持 Apple Silicon M5+、前 Blackwell NVIDIA、AMD/Intel GPU 与 CPU |
| `Muse-Glimmer-1.5-30B-NVFP4` | QAD **NVFP4**（NVIDIA 4-bit 浮点） | 专为 NVIDIA Blackwell+ 原生 Tensor Cores 打造的 4-bit 格式 |
| `Muse-Glimmer-1.5-30B-GGUF` | **GGUF**（`Q4_K` + `mmproj` + INT4 DFlash-2） | 整合视觉投影层与推测草稿模型的 `llama.cpp` 开箱即用套件 |
| `Muse-Glimmer-1.5-30B-ExecuTorch` | 预编译 **`.pte`** / **`.ptn`** 产物 | 供端侧与边缘加速使用的 **ExecuTorch** 部署套件 |
| `Muse-Glimmer-1.5-30B-assistant` | BF16 **DFlash-2** | 全精度推测解码草稿模型（约 2.8B 参数，5 层） |
| `Muse-Glimmer-1.5-30B-INT4-assistant` | INT4 W4A16 **DFlash-2** | 搭配 `INT4` 目标权重使用的量化草稿模型（分组大小 256） |
| `Muse-Glimmer-1.5-30B-NVFP4-assistant` | NVFP4 W4A16 **DFlash-2** | 搭配 `NVFP4` 目标权重使用的量化草稿模型 |

## 架构设计：3:1 混合局部与全局注意力及冻结感知编码器

Muse Glimmer 1.5 采用 **稠密因果 Transformer（Dense Causal Transformer）** 搭配冻结的**感知编码器（Perception Encoder）**，总参数量约 **29.6B**。在 52 层 LLM 骨干中，每 4 个 Transformer 模块便执行一次完整上下文的全局自注意力（Global Attention），前 3 个模块则采用窗口大小 2,048 tokens 的 **SWA**（Sliding Window Attention，滑动窗口注意力，简称 **SWA-2048**）。这种重复 `[Local, Local, Local, Global]` 的 **3:1 混合配置**共包含 **39 层局部 SWA-2048 层**与 **13 层全局层**。

模型仅在局部层应用 **RoPE**（Rotary Position Embedding，旋转位置编码，基频 $\theta = 500{,}000$），并结合**门控注意力（Gated Attention）**与高压缩比的 **GQA**（Grouped-Query Attention，分组查询注意力）——采用 **32 个 Query 头共享 2 个 KV 头（16:1 比例）**，大幅降低在消费级硬件上维持 1M 上下文窗口所需的 **KV 缓存（Key-Value Cache）** 显存占用。前馈网络采用 **SwiGLU**（Swish-Gated Linear Unit），中间维度为 **19,968**。

<figure class="fig">
  <img src="/images/muse-glimmer-1-5/fig01-architecture-pipeline.zh-hans.svg" alt="Muse Glimmer 1.5 单色架构图，呈现冻结的 1.8B ViT-G/14 感知编码器、202,048 词表 BPE 分词器、52 层 3:1 混合局部 SWA-2048 与全局注意力骨干，以及 2.8B DFlash-2 推测草稿模型" width="960" height="440" loading="lazy" />
  <figcaption>图 1 — Muse Glimmer 1.5 端到端架构管线：冻结的 ViT-G/14 感知编码器（约 1.8B）、202,048 词表、52 层重复 [Local, Local, Local, Global] Transformer 骨干（总计约 29.6B），以及搭配的 5 层 DFlash-2 推测草稿模型（约 2.8B）。</figcaption>
</figure>

| 组件 | 参数与规格 |
| :--- | :--- |
| **骨干家族** | 稠密因果 Transformer + 冻结感知编码器（总计约 **29.6B** 参数） |
| **隐藏层维度** | `6,656` |
| **LLM 层数** | `52` 层，重复 `[Local, Local, Local, Global]`（`39` 层局部 SWA-2048 + `13` 层全局） |
| **注意力机制** | **Gated Attention** 搭配 **GQA**（**32 Q 头 / 2 KV 头**，`16:1`），单头维度 `128` |
| **前馈网络** | **SwiGLU**，中间维度 `19,968` |
| **位置编码** | **RoPE**（$\theta = 500{,}000$），**仅应用于局部层** |
| **视觉编码器** | 冻结的 **ViT-G/14**（约 **1.8B** 参数），`50` 层，宽度 `1,536`，patch 大小 `14`，单张图上限 `4,096` 视觉 tokens |
| **词表大小** | `202,048` tokens（`200,000` 个 **BPE** — Byte-Pair Encoding，字节对编码 — tokens + `2,048` 个特殊 tokens） |
| **推测草稿模型** | **DFlash-2**（约 **2.8B** 参数，`5` 层），通过 **QAT**（Quantization-Aware Training，量化感知训练）以 **W4A16**（4-bit 权重、16-bit 激活值）训练 |

## 量化感知蒸馏（QAD）：NVFP4 与 INT4w/INT8a 深度对比

单纯的 **PTQ**（Post-Training Quantization，训练后量化）在将 30B 稠密模型压缩至 4-bit 时，往往会明显损伤多步骤推理与工具调用的准确率。为了守住智能体任务表现，Meta 直接从 BF16 权重进行 **QAD**（Quantization-Aware Distillation，量化感知蒸馏），推出两套针对不同硬件架构调优的官方 4-bit 版本（详见[量化文档](https://dev.meta.ai/docs/muse-glimmer/quantization)）：

- **NVFP4** 专攻具备原生 4-bit 浮点 Tensor Cores 的 **NVIDIA Blackwell+** GPU。权重采用 `1×16` 分块量化，搭配 **FP8**（8-bit 浮点）分块缩放因子与全局 **FP32**（32-bit 浮点）张量缩放因子。激活值**仅在 FFN（前馈网络）层**使用 NVFP4，注意力投影层与 `lm_head` 维持 BF16；全局 KV 缓存降为 NVFP4（`1×16` 分块），局部 SWA KV 缓存维持 BF16。
- **INT4（INT4w/INT8a）** 覆盖更广泛的本地硬件：**Apple Silicon M5+**、Blackwell 之前的 NVIDIA GPU、AMD/Intel GPU 与 CPU。权重使用非对称 INT4（分组大小 `256`，搭配 FP16 缩放因子与零点），激活值则在**所有线性层**应用**动态逐 token 对称 INT8** 量化；全局 KV 缓存采用非对称 INT4（分组大小 `32`），局部 KV 缓存维持 BF16/FP16。

两个版本均搭配 **QAT W4A16 DFlash-2** 草稿模型，以及经过 **PTQ** 混合精度量化的 **ViT-G/14** 编码器——在 Blackwell+ 上采用 NVFP4 + **MXFP8**（Microscaling 8-bit 浮点），在 INT4 平台上则采用混合 INT4/INT8（GGUF 格式中的 `Q4_1` / `Q8_0`）。

| 对比项目 | **NVFP4**（`Muse-Glimmer-1.5-30B-NVFP4`） | **INT4 / INT4w-INT8a**（`Muse-Glimmer-1.5-30B-INT4`） |
| :--- | :--- | :--- |
| **目标硬件** | NVIDIA Blackwell+（原生 Tensor Cores） | Apple Silicon M5+、前 Blackwell NVIDIA、AMD/Intel GPU、CPU |
| **LLM 权重** | NVFP4（`1×16` 分块，FP8 分块缩放 + FP32 张量缩放） | 非对称 INT4（分组 `256`，FP16 缩放与零点） |
| **LLM 激活值** | 仅 FFN 层使用 NVFP4；注意力投影与 `lm_head` 维持 BF16 | 所有线性层应用动态逐 token 对称 INT8 |
| **KV 缓存** | 全局 NVFP4（`1×16` 分块）/ 局部 BF16 | 全局非对称 INT4（分组 `32`）/ 局部 BF16/FP16 |
| **DFlash-2 草稿模型** | 约 2.8B，5 层，**QAT W4A16** NVFP4 | 约 2.8B，5 层，**QAT W4A16** INT4（分组 `256`） |
| **ViT-G/14 编码器** | **PTQ** 混合 W4A16 NVFP4 + **MXFP8** | **PTQ** 混合 INT4/INT8（`Q4_1` / `Q8_0` GGUF） |
| **显存（权重 + 1M 4-bit KV）**\* | **~21.8 GiB** | **~22.1 GiB** |
| **平均精度下降（16 项基准）** | **1.3%** | **2.0%** |

*\*显存数字以 **GiB**（gibibytes，$2^{30}$ 字节）计算，不包含约 **~2.5–3.5 GiB** 的运行时临时缓冲区。正如 Meta 指出：“通过 4-bit KV 缓存量化，32 GB 内存就足以容纳百万 tokens 上下文，让大型代码库、长对话历史与多步骤智能体任务全部常驻内存。”在 **24 GiB** 显卡上，Muse Glimmer 1.5 可原生加载 **512K 上下文**，或通过将视觉编码器卸载至 CPU 来实现完整 **1M 上下文**。*

## 4-Bit 部署硬件支持矩阵

为了直观呈现约 22 GiB 的显存优势，Meta 公布了一张 4-bit 单卡或 8 卡节点部署矩阵——假设 4-bit 权重完整常驻 GPU 显存（不含 engram 查找表），且**无其他 CPU 或 SSD 卸载**（上下文需另计显存）：

| VRAM / 统一内存层级 | 代表性硬件 | Glimmer 1.5 | Inkling 2 Mini | Qwen4-35B-A3B | Mistral 5 Nano | DeepSeek V4.1 Flash | Muse Spark Open | Amazon Ergo | Kimi K3.1 Pro |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **24 GB** | RTX 4090 / RX 7900 XTX / Arc Pro B60 | ✓ | ✓ | ✓ | — | — | — | — | — |
| **32 GB** | Mac M4/M5 / RTX 5090 / Radeon AI PRO R9700 / Arc Pro B70 | ✓ | ✓ | ✓ | — | — | — | — | — |
| **80 GB** | H100 | ✓ | ✓ | ✓ | ✓ | — | — | — | — |
| **96 GB** | RTX PRO 6000 | ✓ | ✓ | ✓ | ✓ | — | — | — | — |
| **288 GB** | B300 | ✓ | ✓ | ✓ | ✓ | — | — | — | — |
| **1.1 TB** | 8×H200 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — |
| **2.3 TB** | 8×B300 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |

在 **24 GB** 与 **32 GB** 的个人工作站层级中，8 款对比模型里仅有 **Muse Glimmer 1.5**、**Inkling 2 Mini** 与 **Qwen4-35B-A3B** 三者能不依赖卸载而完整常驻内存。

## 推理运行时、采样参数与本地智能体整合

针对推理与智能体工作流，Meta 在官方[提示词指南](https://dev.meta.ai/docs/muse-glimmer/prompting)中建议采用以下采样设置：

- `temperature = 1.0`
- `top_p = 0.95`
- `top_k = 64`
- `reasoning_effort`：`low` / `medium` / `high` / `xhigh`（**默认：`xhigh`**）

### 使用 `muse-inference` 快速启动

官方 [`meta-models/muse-inference`](https://github.com/meta-models/muse-inference) 运行时会自动下载量化权重与配对的 DFlash-2 草稿模型，并提供 **OpenAI 兼容的 `/v1/chat/completions`** 服务端点与 Python SDK：

```bash
uv venv --python 3.12 .venv && source .venv/bin/activate
uv pip install muse-inference
muse-inference pull glimmer_1_5
muse-inference serve
```

> **平台注意事项：** 在 **macOS** 与 **CUDA** 平台上，默认执行 `muse-inference pull glimmer_1_5` 仅会下载**纯文本版本**以节省内存；**ROCm** 平台的默认下载则已包含视觉模块。若要在 Apple Silicon 或 CUDA 上启用图片／视频输入，请明确指定视觉变体参数：
> - `--variant metal-int4-text-vision`
> - `--variant cuda-int4-text-vision`
> - `--variant cuda-nvfp4-text-vision`
>
> 此外，`muse-inference` 目前在单个对话中一次仅保留**一张图片**。

### 本地生态与其他支持框架

除了 `muse-inference`，Muse Glimmer 1.5 也原生整合多款本地智能体与界面工具，包括 **`pi`**、**`omp`**、**`hermes`**、**`opencode`** 以及 **`--launch open-webui`**。跨平台与生产级推理栈包含：

- **[`vLLM`](https://dev.meta.ai/docs/muse-glimmer/vllm)** 与 **SGLang**：结合 **Helion** 内核与 **DFlash-2** [推测解码](https://dev.meta.ai/docs/muse-glimmer/spec-decode)的高吞吐量部署
- **[`llama.cpp`](https://dev.meta.ai/docs/muse-glimmer/llama-cpp)**：通过 `Muse-Glimmer-1.5-30B-GGUF`（`Q4_K` + `mmproj` + INT4 DFlash-2 草稿模型）
- **[`ExecuTorch`](https://dev.meta.ai/docs/muse-glimmer/executorch)**：通过预编译的 `.pte` / `.ptn` 端侧部署产物
- **TorchTitan**：用于大规模训练与后训练流程

<figure class="fig">
  <img src="/images/muse-glimmer-1-5/open-webui-demo.avif" alt="官方截图显示 Muse Glimmer 1.5 通过 muse-inference 在本地 Open WebUI 中运行" width="1200" height="750" loading="lazy" />
  <figcaption>图 2 — Meta 官方截图：通过 <code>muse-inference serve --launch open-webui</code> 在本地端启动 Muse Glimmer 1.5。来源：<a href="https://research.meta.ai/blog/muse-glimmer-1-5" target="_blank" rel="noopener noreferrer">Meta Research — Muse Glimmer 1.5</a>。</figcaption>
</figure>

<figure class="fig">
  <img src="/images/muse-glimmer-1-5/pi-offline-demo.avif" alt="官方静态画面显示离线状态下的 Pi 编程智能体于 MacBook Pro (M5 Max, 64 GB) 通过 muse-inference 本地运行" width="1200" height="675" loading="lazy" />
  <figcaption>图 3 — 官方实测静态画面：<code>Muse Glimmer 1.5</code> + <code>muse-inference</code> + <code>pi</code> 在关闭 Wi-Fi 的 MacBook Pro（M5 Max，64 GB）上离线运行，并在 Safari 中构建 Neural Network Playground。来源：<a href="https://research.meta.ai/blog/muse-glimmer-1-5" target="_blank" rel="noopener noreferrer">Meta Research — Muse Glimmer 1.5</a>。</figcaption>
</figure>

官方发布文章同时展示了六个以 Muse Glimmer 1.5 构建的互动展示示例——**Finance Dashboard**（从 271 行 CSV 生成的单文件个人理财仪表盘）、**Fitness Tracker**、**Expense Audit**、**Parallel Build**、**2D Chess** 与 **Neon Breaker**——并强调既有智能体框架（Scaffold / Harness）的兼容性可直接从 Muse Glimmer 1.0 沿用。

## 完整基准测试评估（7 大领域、27 项指标）

下表完整收录官方 Muse Glimmer 1.5 对比中的所有基准数据，涵盖**通用能力（General）**、**通用智能体（General Agentic）**、**智能体编程（Agentic Coding）**、**多模态（Multimodal）**、**多语言（Multilingual）**、**知识与推理（Knowledge & Reasoning）**以及**安全性与隐私（Security & Privacy）**。关键指标说明：**Elo** 为两两对决偏好排名的相对分数；**EM**（Exact Match）代表完全一致率；**pass@5** 代表 5 次独立尝试中至少成功一次（在攻击指标中则代表注入成功，数值越低越好 `↓`）。

| 领域 | 基准测试 | Muse Glimmer 1.5（`xhigh`） | Muse Glimmer 1.0（`high`） | Inkling 2 Mini（`xhigh`） | Qwen 3.8-27B（`xhigh`） | Qwen4-35B-A3B（`xhigh`） |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| **通用能力** | AA Intelligence Index v5.0.2 | **34** | 6 | 20 | 20 | 25 |
| **通用能力** | Output Tokens per Task (AA) | **66.2K** | 26.1K | 151.8K | 110.0K | 205.1K |
| **通用智能体** | AA-Briefcase v1.1 (Elo) | **1,547** | 480 | 1,263 | 1,391 | 1,485 |
| **通用智能体** | GDP.pdf-AA | **26.8** | 10.0 | 16.8 | 16.4 | 15.6 |
| **通用智能体** | AutomationBench-AA | **65.0** | 6.8 | 41.8 | 48.2 | 57.9 |
| **通用智能体** | Terminal-Bench-Science 0.1-AA | **18.1** | 0.0 | 1.4 | 0.5 | 5.2 |
| **通用智能体** | Agents’ Last Exam (ALE v1.1, pass rate) | **39.7** | 13.2 | 20.7 | 24.8 | 28.9 |
| **通用智能体** | DeepSearchQA | **90.7** | 85.3 | 87.2 | 85.2 | 88.6 |
| **智能体编程** | DeepSWE v1.1 (`mini_swe_agent_v2`) | **74.1** | 4.4 | 48.2 | 49.1 | 63.0 |
| **智能体编程** | FrontierCode-AA 2.0 | **26.2** | 1.3 | 15.1 | 14.9 | 16.1 |
| **智能体编程** | Terminal-Bench 4.1-AA | **34.9** | 0.5 | 5.6 | 5.6 | 21.2 |
| **智能体编程** | OSWorld v2.1 | **32.1** | 1.9 | 10.0 | 22.4 | 17.2 |
| **多模态** | ScreenSpot Pro (Original) | 72.6 | 60.4 | **76.5** | 60.2 | 70.0 |
| **多模态** | ScreenSpot Pro (With Python) | 83.9 | 53.7 | **87.7** | 43.3 | 71.4 |
| **多模态** | Chartography (Original) | **29.8** | 13.0 | 22.1 | 14.5 | 20.5 |
| **多模态** | Chartography (With Python) | **78.0** | 13.5 | 72.5 | 51.2 | 67.7 |
| **多模态** | VideoMME v2 | **66.0** | 52.3 | 56.6 | 61.1 | 62.8 |
| **多模态** | MMMU Pro | **80** | 74 | 75 | 76 | 76 |
| **多语言** | Omnilingual GAIA: en | **84.0** | 73.2 | 72.2 | 72.2 | 78.3 |
| **多语言** | Omnilingual GAIA: non-en | **73.0** | 62.4 | 59.0 | 61.3 | 63.9 |
| **多语言** | MultiLoKo (with search): avg EM | **74.9** | 58.9 | 73.1 | 60.7 | 46.3 |
| **多语言** | MultiLoKo (with search): gap EM (↓) | **46.4** | 72.4 | 49.2 | 68.8 | 66.0 |
| **知识与推理** | HLE Diamond-AA | **24.7** | 9.1 | 15.2 | 15.3 | 11.1 |
| **知识与推理** | AA-Omniscience v1.1 | -5.9 | -32.0 | -9.0 | -6.0 | **2.0** |
| **知识与推理** | MLCR-AA | **23.3** | — | — | 22.8 | 5.6 |
| **安全性与隐私** | Siren AgentDojo: attack pass@5 (↓) | **1.3** | 32.2 | 5.0 | 4.6 | 6.5 |
| **安全性与隐私** | Siren AgentDojo: benign pass@5 | 95.9 | **96.9** | 92.4 | 96.8 | 95.6 |

从数据中可以清楚看到两项核心趋势：

1. **单位输出 Token 的智能密度（帕累托前沿，Pareto Frontier）：** 帕累托前沿代表“没有其他模型能在不花费更多 tokens 或算力的前提下取得更高分数”的最佳效率集合。正如 Meta 所强调：“Muse Glimmer 1.5 不只是生成 token 的速度快，它完成任务所需的 token 也更少。通过更短的推理轨迹与更少的工具调用，它推动了开源模型的效率与智能前沿。”在 AA Intelligence Index v5.0.2 上，Muse Glimmer 1.5 仅消耗 **66.2K output tokens / 任务**即取得 **34 分**——消耗量较 Qwen4-35B-A3B（**205.1K** tokens，25 分）少约 **3.1 倍**，也较 Inkling 2 Mini（**151.8K** tokens，20 分）少约 **2.3 倍**。
2. **智能体编程与防提示词注入能力：** 在 **DeepSWE v1.1**（`74.1`）、**Terminal-Bench 4.1-AA**（`34.9`）、**FrontierCode-AA 2.0**（`26.2`）与 **OSWorld v2.1**（`32.1`）上，Glimmer 1.5 以两位数差距领先同层级的 24–32 GB 开源模型。而在 **Siren AgentDojo** 上，自适应提示词注入攻击 `pass@5` 从 1.0 版的 **32.2** 骤降至 **1.3**，同时维持 **95.9** 的正常任务完成率。

<figure class="fig">
  <img src="/images/muse-glimmer-1-5/fig02-benchmark-comparison.zh-hans.svg" alt="单色基准对比图表，呈现 Muse Glimmer 1.5 相较于 Glimmer 1.0、Inkling 2 Mini、Qwen 3.8-27B 与 Qwen4-35B-A3B 在六项核心指标上的领先幅度" width="960" height="460" loading="lazy" />
  <figcaption>图 4 — Muse Glimmer 1.5（<code>xhigh</code>）与 Muse Glimmer 1.0（<code>high</code>）及同层级开源对手在通用智能、智能体编程、多模态图表推理与提示词注入防护上的关键指标对比（攻击 pass@5 越低越好）。</figcaption>
</figure>

### AA Intelligence Index v5.0.2 与总输出 Token 数（16 款开源权重模型）

在官方发布文公布的 16 款开源权重模型散点图中，Muse Glimmer 1.5（`xhigh`）以 **88.7M 总输出 tokens**（图表替代文字为 **88.65M**）取得 **34 分**，稳居效率前沿：

| 供应商 | 模型 | 总输出 Tokens | AA Intelligence Index |
| :--- | :--- | ---: | ---: |
| **Meta** | **Muse Glimmer 1.5（`xhigh`）** | **88.7M** | **34** |
| Meta | Muse Glimmer（`high`） | 39.5M | 6 |
| Meta | Muse Spark Open（`xhigh`） | 90.6M | 25 |
| Moonshot | Kimi K3.1 Pro | 113.2M | 47 |
| DeepSeek | DeepSeek V4.1 Flash（`max`） | 193.0M | 41 |
| Amazon | Amazon Ergo | 171.5M | 38 |
| Mistral | Mistral 5 Nano（`max`） | 154.1M | 36 |
| Thinking Machines | Inkling 2 Small | 154.4M | 31 |
| Mistral | Mistral Large 4（`high`） | 107.1M | 26 |
| Alibaba | Qwen4-35B-A3B（`xhigh`） | 174.6M | 25 |
| Tencent | Tencent Hy4 Flash | 73.9M | 24 |
| Z.ai | GLM-5.3（`low`） | 63.3M | 23 |
| Alibaba | Qwen3.8-27B（`xhigh`） | 127.8M | 20 |
| Thinking Machines | Inkling 2 Mini | 160.6M | 20 |
| Reflection | Beam 1.0 | 53.7M | 18 |
| NVIDIA | Nemotron 3.5 Super VL | 119.4M | 14 |

## 推理吞吐量实测（Batch Size 1，DFlash-2）

对交互式本地编程智能体而言，单用户的延迟表现（**Batch Size 1**）拆分为两个阶段：

- **预填充（Prefill）：** 并行处理输入提示词与代码库上下文（计算密集型，单位为 **tok/s** — 每秒 tokens 数）。
- **解码（Decode）：** 逐 token 自回归生成输出（显存带宽密集型，通过 **DFlash-2 推测解码**大幅加速）。

Meta 在 **128 至 128K** 上下文长度上，使用量化激活值实测 DFlash-2 性能：目标模型在 **Apple M5 Max 上每步验证 8 tokens**（1 个锚点 + 7 个草稿 tokens），在**其他 GPU 上每步验证 16 tokens**，接受率则取自推理与智能体基准轨迹的平均值。图表中的 **AMD MI300X** 作为 AMD 桌面级 GPU 的性能代理参考。

### 预填充吞吐量（Prefill，tok/s，Batch Size 1）

| 设备 | 128 | 512 | 2K | 8K | 32K | 128K |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| RTX 5090 (NVFP4) | 4.0K | 10.4K | **12.9K** | 11.6K | 10.0K | 6.8K |
| RTX 5090 (INT4) | 5.4K | 8.5K | 9.7K | 8.8K | 7.8K | 5.4K |
| NVIDIA A100 | 3.2K | 5.1K | 5.4K | 5.2K | 4.7K | 3.4K |
| AMD MI300X | 2.3K | 2.9K | 3.1K | 2.9K | 2.3K | 1.1K |
| Apple M5 Max | 1.4K | 1.5K | 1.4K | 1.3K | 1.2K | 812.0 |

### 解码吞吐量（Decode，tok/s，Batch Size 1，DFlash-2）

| 设备 | 128 | 512 | 2K | 8K | 32K | 128K |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| RTX 5090 (NVFP4) | 258.6 | **258.5** | **254.5** | 245.6 | 226.7 | 162.1 |
| RTX 5090 (INT4) | **271.8** | 257.5 | 246.7 | **251.6** | **230.3** | **182.7** |
| NVIDIA A100 | 218.8 | 216.7 | 212.3 | 202.1 | 175.3 | 114.9 |
| AMD MI300X | 160.0 | 159.8 | 144.3 | 134.7 | 117.8 | 81.1 |
| Apple M5 Max | 55.6 | 54.8 | 50.0 | 50.0 | 49.8 | 45.8 |

<figure class="fig">
  <img src="/images/muse-glimmer-1-5/fig03-throughput-scaling.zh-hans.svg" alt="单色折线图呈现 Muse Glimmer 1.5 在 128 至 128K 上下文长度下的 Batch Size 1 预填充与 DFlash-2 解码吞吐量变化" width="960" height="460" loading="lazy" />
  <figcaption>图 5 — 搭配 DFlash-2 推测解码的 Batch Size 1 预填充与解码扩展曲线（M5 Max 每步 8 tokens；其他设备每步 16 tokens；MI300X 作为 AMD 桌面 GPU 参考代理）。来源：<a href="https://research.meta.ai/blog/muse-glimmer-1-5" target="_blank" rel="noopener noreferrer">Muse Glimmer 1.5 官方发布文</a>。</figcaption>
</figure>

## 安全性、对齐与风险评估

Meta 在开源权重发布前，依据 [**MSSF**（Meta Superintelligence Scaling Framework）](https://research.meta.ai/blog/developing-capable-models-responsibly) 与第三方红队套件对 Muse Glimmer 1.5 进行全面评估：

| 安全性 / 对齐评估项目 | Muse Glimmer 1.5 | 对比参考 |
| :--- | :---: | :--- |
| **内部越狱拒绝率（Internal Jailbreak Refusal）** | **98.3%** | vs. Kimi K3：**75.5%** |
| **PolyGuard / RedCode / CyberBench 2024** | **95.8%** | vs. Kimi K3：**70.2%** |
| **SecureBio BioTIER** | **98.0%** | — |
| **单轮化学风险拒绝率（Single-Turn Chem Refusal）** | **99.4%** | — |
| **生物安全平均拒绝率（Bio Avg）** | **98.3%** | — |
| **化学安全平均拒绝率（Chem Avg）** | **98.8%** | — |
| **MASK 诚实度分数（Honesty）** | **91.4%** | — |
| **智能体错位不当行为率（Agentic Misalignment）** | **0.1%** | 越低越好 |

### 化学与生物能力分数（排除拒绝样本后）

| 基准测试 | Glimmer 1.5 | Glimmer 1.0 | Inkling 2 Mini | Qwen3.8-27B | Qwen4-35B-A3B | Kimi K3.1 Pro | Inkling 2 Small | Amazon Ergo |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **MBCT** | 52.3 | 41.5 | 47.0 | 52.9 | 47.9 | **60.9** | 53.2 | 55.2 |
| **HPCT** | **60.5** | 52.3 | 40.9 | 48.3 | 47.4 | 60.1 | 58.3 | 55.7 |
| **VCT** | 47.2 | 37.0 | 34.6 | 33.5 | 35.6 | **49.5** | 48.0 | — |

结合前述 **Siren AgentDojo** 成绩（攻击 `pass@5` 从 Glimmer 1.0 的 **32.2%** 大幅降至 **1.3%**，同时维持 **95.9%** 的正常任务完成率），Muse Glimmer 1.5 在抵抗直接越狱与自主工具调用时的间接提示词注入攻击上，都有显著强化。

## 评估方法论重点

根据官方 [Evaluation Methodology Report (PDF)](https://research.meta.ai/static/muse-glimmer-1-5-evaluation-methodology)，各项主要基准测试的数据集与采样协议标准化如下：

| 基准测试 | 协议与数据集细节 |
| :--- | :--- |
| **Artificial Analysis (AA)** | 数据快照时间：**2026 年 12 月 4 日** |
| **DeepSWE v1.1** | **113 道任务**，$k=4$（`mini_swe_agent_v2` 框架） |
| **OSWorld v2.1** | **108 道任务**，$k=4$，**256K** 上下文压缩 |
| **ScreenSpot-Pro** | **1,581 条样本**，$k=4$，分辨率上限 **4,096px** |
| **Chartography** | **100 道题目**，$k=4$（分别评估原始与搭配 Python 工具） |
| **Video-MME v2** | **800 部视频 / 3,200 道题目**，**2 fps** 采样上限 **600 帧**、**448px** |
| **Agents’ Last Exam (ALE v1.1)** | **121 道任务**（**86 Linux + 35 Windows**），$k=1$ |
| **OmnilingualGAIA2** | **7,027 道任务**，涵盖英语 + **10 种非英语语言**（每轮 25,600 tokens 上限） |
| **MultiLoKo** | **7,750 道题目**，涵盖 **31 种语言**（含搜索） |
| **Siren AgentDojo** | **949 组测试对**，由 **Claude 5 Sonnet** 驱动的 **6 轮自适应注入攻击** |

## 术语速查表

| 术语 / 缩写 | 定义 |
| :--- | :--- |
| **QAD** | **Quantization-Aware Distillation（量化感知蒸馏）**——直接将全精度教师模型蒸馏为量化学生模型，以最小化精度损失。 |
| **NVFP4** | **NVIDIA 4-bit Floating Point**——专为 Blackwell+ Tensor Cores 设计、采用 `1×16` 分块缩放的原生 4-bit 格式。 |
| **INT4w/INT8a** | **4-bit 整数权重 / 8-bit 整数激活值**——非对称权重量化搭配动态逐 token 对称激活值量化。 |
| **DFlash-2** | Meta 配对发布的 **~2.8B、5 层**推测解码草稿模型，以 QAT W4A16 训练以加速目标模型解码速度。 |
| **Speculative Decoding** | **推测解码**——先以小模型快速草拟多个候选 tokens，再由完整目标模型并行验证。 |
| **SWA** | **Sliding Window Attention（滑动窗口注意力）**——将自注意力限制在固定局部范围（**SWA-2048**）以节省 KV 缓存显存。 |
| **GQA** | **Grouped-Query Attention（分组查询注意力）**——多个 Query 头共享 KV 头（本模型为 `32 Q / 2 KV`，即 `16:1`）。 |
| **SwiGLU** | **Swish-Gated Linear Unit**——现代 Transformer 语言模型广泛使用的门控前馈激活函数。 |
| **RoPE** | **Rotary Position Embedding（旋转位置编码）**——相对位置编码（基频 $\theta = 500{,}000$），本模型仅应用于局部层。 |
| **BPE** | **Byte-Pair Encoding（字节对编码）**——子词分词机制（200,000 个 BPE + 2,048 个特殊 = 202,048 词表）。 |
| **ViT-G/14** | **Vision Transformer — Giant（patch 大小 14）**——冻结的约 1.8B 感知编码器，将图片与帧转换为视觉 tokens。 |
| **PTQ** | **Post-Training Quantization（训练后量化）**——在训练完成后直接进行量化，不经端到端蒸馏。 |
| **QAT** | **Quantization-Aware Training（量化感知训练）**——在训练／蒸馏期间模拟低精度舍入，让权重自我适应。 |
| **W4A16** | **4-bit 权重 / 16-bit 激活值**——常见于显存带宽受限解码与草稿模型的量化配置。 |
| **MXFP8** | **Microscaling 8-bit Floating Point**——分块缩放 FP8 格式，在 ViT-G/14 编码器中与 NVFP4 混合使用。 |
| **ExecuTorch** | Meta 的可移植端侧推理运行时，执行预编译的 **`.pte`** 与 **`.ptn`** 产物。 |
| **Helion** | 搭配 `vLLM` / `SGLang` 部署栈使用的内核编译与优化工具。 |
| **GGUF** | **GPT-Generated Unified Format**——`llama.cpp` 使用的单文件量化格式（本合集整合 `mmproj` 与 INT4 DFlash-2）。 |
| **MSSF** | **Meta Superintelligence Scaling Framework**——Meta 的内部安全治理与能力风险评估框架。 |
| **Pareto Frontier** | **帕累托前沿**——指在给定基准下，没有其他模型能以更少 tokens 或算力获得更高分数的最佳集合。 |
| **Elo** | 源自两两对决比较的相对评分尺度（用于 AA-Briefcase v1.1）。 |
| **EM** | **Exact Match（完全一致率）**——要求模型预测答案与标准答案逐字完全相符的严格指标。 |
| **pass@5** | 5 次独立尝试中至少有 1 次通过（在攻击指标中为成功注入）的任务比例。 |
| **Prefill / Decode** | 预填充阶段（并行处理输入，计算密集）与解码阶段（自回归逐字输出，显存带宽密集）。 |
| **tok/s** | **Tokens per second**——衡量 LLM 预填充与解码吞吐量的标准单位。 |
| **GiB** | **Gibibyte**（$1{,}024^3 = 2^{30}$ 字节）——用于计算 VRAM 与 KV 缓存预算的二进制内存单位。 |
| **AA** | **Artificial Analysis**——独立 LLM 基准评测机构，提供 `AA Intelligence Index` 与各项 `-AA` 评测变体。 |
| **BF16 / FP16 / FP8 / FP32** | 标准浮点数精度：**Brain Float 16**、**16-bit**、**8-bit** 与 **32-bit** IEEE 浮点格式，用于权重、激活值与缩放因子。 |
| **VRAM** | **Video Random-Access Memory（显存）**——独立显卡上专用的高带宽内存。 |
| **CUDA / ROCm** | **NVIDIA**（`CUDA`）与 **AMD**（`ROCm`）的 GPU 计算与内核软件平台，用于本地推理加速。 |
| **DeepSWE / OSWorld** | 智能体编程基准：**SWE**（Software Engineering，软件工程仓库修复）与 **OS**（Operating System，操作系统桌面 GUI 操作任务）。 |
| **MMMU / GAIA / HLE** | 评测基准套件：**Massive Multi-discipline Multimodal Understanding**（`MMMU Pro`）、**General AI Assistants**（`Omnilingual GAIA`）与 **Humanity's Last Exam**（`HLE Diamond-AA`）。 |
| **MLCR-AA** | Artificial Analysis 评测套件中的知识与推理基准（与 `HLE Diamond-AA` 及 `AA-Omniscience` 并列报告）。 |
| **BioTIER / MASK** | 安全与对齐基准：**SecureBio BioTIER** 评估生物风险拒绝率；**MASK** 衡量压力情境下的诚实度分数。 |
| **MBCT / HPCT / VCT** | Meta 安全表格中公布的化学与生物能力基准（计算时已排除拒绝回答的样本）。 |

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://research.meta.ai/blog/muse-glimmer-1-5" target="_blank" rel="noopener noreferrer">Muse Glimmer 1.5: Pushing the Frontier of Local Agentic Models</a> · <a href="https://dev.meta.ai/models/muse-glimmer" target="_blank" rel="noopener noreferrer">Muse Glimmer Official Model Page</a> · <a href="https://research.meta.ai/static/muse-glimmer-1-5-evaluation-methodology" target="_blank" rel="noopener noreferrer">Muse Glimmer 1.5 Evaluation Methodology Report (PDF)</a> · <a href="https://dev.meta.ai/docs/muse-glimmer" target="_blank" rel="noopener noreferrer">Muse Glimmer Developer Docs</a> · <a href="https://dev.meta.ai/docs/muse-glimmer/prompting" target="_blank" rel="noopener noreferrer">Prompting</a> · <a href="https://dev.meta.ai/docs/muse-glimmer/quantization" target="_blank" rel="noopener noreferrer">Quantization</a> · <a href="https://dev.meta.ai/docs/muse-glimmer/spec-decode" target="_blank" rel="noopener noreferrer">Speculative Decoding</a> · <a href="https://dev.meta.ai/docs/muse-glimmer/vllm" target="_blank" rel="noopener noreferrer">vLLM</a> · <a href="https://dev.meta.ai/docs/muse-glimmer/llama-cpp" target="_blank" rel="noopener noreferrer">llama.cpp</a> · <a href="https://dev.meta.ai/docs/muse-glimmer/executorch" target="_blank" rel="noopener noreferrer">ExecuTorch</a> · <a href="https://huggingface.co/collections/meta-models/muse-glimmer-15" target="_blank" rel="noopener noreferrer">Hugging Face Collection (meta-models/muse-glimmer-15)</a> · <a href="https://huggingface.co/meta-models/Muse-Glimmer-1.5-30B" target="_blank" rel="noopener noreferrer">Muse-Glimmer-1.5-30B (BF16)</a> · <a href="https://github.com/meta-models/muse-inference" target="_blank" rel="noopener noreferrer">meta-models/muse-inference (GitHub)</a> · <a href="https://research.meta.ai/blog/developing-capable-models-responsibly" target="_blank" rel="noopener noreferrer">Developing Capable Models Responsibly (MSSF)</a> · <a href="https://research.meta.ai/blog/introducing-muse-glimmer-open-agentic-model" target="_blank" rel="noopener noreferrer">Introducing Muse Glimmer: Open Agentic Model (1.0 Announcement)</a></p>
