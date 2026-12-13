---
title: "Qwen 4 深度解析：Qwen4-Max、Qwen4-35B-A3B 与 10×4 混合稀疏架构"
description: "全面剖析阿里 Qwen 4 两阶段发布路线：从 Qwen3.8-Flash-Next 架构预览、2.4T 参数 Qwen4-Max 到 Apache 2.0 开源的 Qwen4-35B-A3B 混合注意力与 N-gram PLE 卸载设计。"
pubDate: 2026-12-05T01:31:40+01:00
category: "AI Models"
tags: ["Qwen", "Qwen 4", "Qwen4-35B-A3B", "Qwen4-Max", "MoE", "Apache 2.0"]
keywords: ["Qwen 4", "Qwen4-35B-A3B", "Qwen4-Max", "混合线性稀疏注意力", "MoE 混合专家模型", "N-gram PLE 卸载", "1M 上下文窗口", "开源大语言模型", "AI 工程师", "LLM 推理架构"]
featured: false
author: "Alex Trinity"
readTime: "12 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "Qwen 4 系列（Qwen4-35B-A3B 与 Qwen4-Max）架构与基准测试封面"
---

2026 年 12 月 4 日，阿里巴巴通义千问团队正式推出首个开源权重的 Qwen 4 系列模型——**`Qwen4-35B-A3B`** 与 **`Qwen4-35B-A3B-FP8`**（均采用 **Apache 2.0** 协议）。这距离旗舰闭源 API 模型 **`Qwen4-Max`**（11 月 16 日）全面上线仅过去两周多，也标志着 8 月 26 日 **`Qwen3.8-Flash-Next`** 提出的混合线性注意力与 N-gram 嵌入架构正式迈入新一代产品化阶段。截至 **2026 年 12 月 5 日**，开源集合 `Qwen/qwen4` 中**仅发布了 `Qwen4-35B-A3B` 及其 FP8 版本**，其余更小或更大尺寸的开源模型尚未公开，官方模型卡提示 *"the Qwen4 open model series is now on its way"*。

<p class="mfig-source-note"><strong>原始官方资料：</strong><a href="https://github.com/QwenLM/Qwen4" target="_blank" rel="noopener noreferrer">QwenLM/Qwen4</a> · <a href="https://huggingface.co/blog/qwen4" target="_blank" rel="noopener noreferrer">Welcome Qwen 4: Cutting-edge intelligence on-device</a> · <a href="https://huggingface.co/collections/Qwen/qwen4" target="_blank" rel="noopener noreferrer">Qwen4 — Hugging Face Collection</a> · <a href="https://huggingface.co/Qwen/Qwen4-35B-A3B" target="_blank" rel="noopener noreferrer">Qwen/Qwen4-35B-A3B</a></p>

<figure class="fig">
<img src="/images/qwen-4/fig01-qwen4-hero.avif" alt="Hugging Face 与通义千问团队联合发布的 Qwen4-35B-A3B 官方主题横幅" width="1200" height="648" loading="lazy" />
<figcaption>图 1：Hugging Face 与通义千问团队发布的 Qwen 4 开源首秀官方横幅。来源：<a href="https://huggingface.co/blog/qwen4" target="_blank" rel="noopener noreferrer">Welcome Qwen 4: Cutting-edge intelligence on-device</a>。</figcaption>
</figure>

## 一、两阶段演进与产品线全览

Qwen 4 并非一次性的单点迭代，而是经历了从实验架构验证、超大规模闭源旗舰上线，再到端侧高性价比开源模型落地的清晰路线：

1. **架构预览（2026 年 8 月 26 日）—— `Qwen3.8-Flash-Next`**：作为通向下一代极致的成本效率预览版，该模型采用 **125B 主参数 + 51B N-gram 嵌入**（每词元激活 **6B** 参数），首次在大规模长上下文场景中验证了混合线性注意力与大容量 N-gram 查找表相结合的可行性。
2. **第一阶段（2026 年 11 月 16 日）—— `Qwen4-Max`**：面向 QwenCloud 与 Model Studio 的专有闭源商业 API（11 月 11 日率先向 Token Plan 订阅用户开启预览）。它采用 **2.4T 参数稀疏 MoE 骨干**（每词元激活 **71B** 参数）外加 **328B N-gram 嵌入参数**，提供原生 **1M（1,048,576）** 上下文窗口以及文本、图像、视频原生多模态理解能力。API 定价为输入 `$1.50 / 1M tokens`（缓存输入低至 `$0.075 / 1M tokens`），输出 `$4.50 / 1M tokens`。
3. **第二阶段（2026 年 12 月 4 日）—— `Qwen4-35B-A3B` 与 `Qwen4-35B-A3B-FP8`**：首批 Apache 2.0 开源权重模型。主干约 **35B 参数**（每词元激活约 **3B–3.8B** 参数），搭配约 **20.5B** 第 2 层 Per-Layer N-gram Embedding（PLE）以及约 **2B** Multi-Token Prediction（MTP）投机解码头，Hugging Face 权重总参数量精确为 **56,823,261,843**，同样具备原生 **1,048,576（1M）** 上下文与文本/图像/视频多模态能力。

| 模型 | 发布日期 | 开源状态与协议 | 骨干 / 总参数量 | 激活参数 / 词元 | N-gram PLE + MTP | 上下文窗口 | 模态支持 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Qwen3.8-Flash-Next** *(预览版)* | 2026-08-26 | 开源权重预览 | 125B 主参数（+ 51B N-gram） | 6B | 51B N-gram | 长上下文 | 文本、图像、视频 → 文本 |
| **Qwen4-Max** *(旗舰版)* | 2026-11-16 | 专有闭源 API | 2.4T MoE（+ 328B N-gram） | 71B | 328B N-gram | 1M 原生 | 文本、图像、视频 → 文本 |
| **Qwen4-35B-A3B** | 2026-12-04 | 开源权重（**Apache 2.0**） | 35B 主参数（HF 总计 **56.8B**） | ~3B（HF 博客记 ~3.8B） | ~20.5B PLE + ~2B MTP | 1,048,576（1M）原生 | 文本、图像、视频 → 文本 |
| **Qwen4-35B-A3B-FP8** | 2026-12-04 | 开源权重（**Apache 2.0**，FP8） | 35B 主参数（总计 56.8B） | ~3B（~3.8B） | ~20.5B PLE + ~2B MTP | 1,048,576（1M）原生 | 文本、图像、视频 → 文本 |

---

## 二、`Qwen4-35B-A3B` 核心架构剖析

为了在仅 **~3.8B 激活参数** 的推理开销下支撑 **1M 上下文** 与复杂多步推理，通义千问团队对 Decoder 进行了系统级重构：用线性时间复杂度的状态压缩替代绝大多数全局注意力，同时通过内存可卸载的 N-gram 查找表补充静态知识容量。

<figure class="fig">
<img src="/images/qwen-4/fig02-qwen4-architecture.avif" alt="Qwen4-35B-A3B 官方架构图：展示 10x4 混合解码器、四流门控残差与第 2 层 N-gram PLE" width="1200" height="945" loading="lazy" />
<figcaption>图 2：Qwen4-35B-A3B 官方架构图，包含 10×(3×GDN + QSA) 混合层、4 路门控残差流、第 2 层 N-gram PLE 及 256 专家 MoE。来源：<a href="https://huggingface.co/blog/qwen4" target="_blank" rel="noopener noreferrer">Welcome Qwen 4: Cutting-edge intelligence on-device</a>。</figcaption>
</figure>

### 1. 40 层 `10 × 4` 混合解码器

整个语言模型骨干由 **40 层** 构成，按 `10 × (3 × (Gated DeltaNet → MoE) → 1 × (Qwen Sparse Attention → MoE))` 的固定节律重复堆叠：

- **Gated DeltaNet（GDN，占 30 层）**：线性注意力模块将历史上下文压缩为固定大小的状态矩阵，避免 KV 缓存随序列长度线性膨胀。配置为 `32` 个 Value 线性注意力头、`16` 个 QK 头，每头维度 `128`。
- **Qwen Sparse Attention（QSA，占 10 层）**：在每组 3 层 GDN 之后插入 1 层稀疏全局注意力（`16` 个 Query 头、`2` 个 KV 头的 GQA，头维度 `256`，RoPE 维度 `64`）。QSA 内置轻量级 **MQA Indexer**（`4` 个 Query 头、`1` 个共享 Key 头，头维度 `128`），先将前缀词元划分为每组 **4 个词元的分块（block）**，利用均值索引键计算相关性得分，再从中精选至多 **512 个分块（即 `2,048` 个词元）** 加上未完成尾部的至多 `3` 个词元参与精确注意力计算。

<figure class="fig">
<img src="/images/qwen-4/qwen4-hybrid-architecture.svg" alt="Qwen4-35B-A3B 10x4 混合解码器与内存分层架构示意图" width="960" height="400" loading="lazy" />
<figcaption>图 3：Qwen4-35B-A3B 的 10×4 混合解码器数据流与显存/内存分层示意——GDN 维持恒定状态，QSA Indexer 将 1M 上下文收敛至恒定 2,048 词元注意力预算，20.5B PLE 表支持向主机内存或 SSD 卸载。</figcaption>
</figure>

### 2. 四流门控残差与第 2 层 `20.5B` N-gram PLE

- **四流门控残差（Gated Residual, GR）**：模型将主隐藏状态维度（`2,048`）拓宽为 **4 条并行残差分支**，由可学习的动态门控（瓶颈秩 `256`）精确调控每个模块对各条支路的读取与写入权重，在不显著增加矩阵乘 FLOPs 的前提下提升深层信息复用率。
- **第 2 层 N-gram 嵌入（PLE）**：位于第 2 层的 **10,000,000 行** 巨大嵌入表（约 **20.5B 参数**）专门编码二元组（bigram）与三元组（trigram）局部模式。每输入一个词元，系统仅执行 **16 次稀疏查表**（最近 2 个词元查 8 次、最近 3 个词元查 8 次），随后门控注入 4 条残差流并经过短卷积混合。由于它只是一张稀疏查表而非密集矩阵运算，部署时可直接**卸载（offload）至主机内存（RAM）甚至高速 SSD**（如 `oMLX` 方案），大幅释放宝贵的 GPU 显存。

### 3. 256 专家 MoE 与内置 `2B` MTP 投机解码

- **精细粒度 MoE**：每个 MoE 层配备 **256 个路由专家**，每个词元仅激活 **8 个路由专家 + 1 个共享专家**，单个专家中间层维度为 `512`，兼顾知识容量与极低访存带宽。
- **Multi-Token Prediction（MTP）**：模型原生附带 1 层约 **2B 参数** 的多词元预测头，在预训练与微调阶段同步学习多步预测，使推理引擎（`vLLM`、`SGLang`、`llama.cpp`、`oMLX`）开箱即可启用高接受率的自投机解码（speculative decoding）。

### 4. 原生 `16×16` 视觉编码器与 `reasoning_effort` 思考控制

- **多模态视觉编码（ViT）**：采用原生 `16 × 16` 图像块划分与 `2 × 2` 空间合并；视频输入默认按 `2 fps` 采样并将相邻两帧成对打包处理（针对 224k 视频词元场景推荐设置 `longest_edge: 469,762,048`）。
- **细粒度思考预算**：通过 `reasoning_effort` 参数提供 `"xhigh"`、`"high"`（默认）、`"low"`、`"off"` 四档推理深度控制（传入 `enable_thinking=False` 会自动映射为 `"off"`），且默认开启 `preserve_thinking=True` 以保留多轮对话中的思考链状态。官方推荐的最大输出预算为 **262,144 词元（思考过程） + 131,072 词元（最终回复）**。

---

## 三、交互式架构与基准探索器

你可以在下方交互面板中切换对比 `Qwen4-Max`、`Qwen4-35B-A3B` 与 `Qwen3.8-Flash-Next` 的参数解剖结构，按类别筛选 12 项官方基准测试成绩，并实时模拟不同 `reasoning_effort` 档位与 `1M` 上下文长度下的 QSA 注意力预算变化：

<div id="qwen4-demo" data-lang="zh-hans"></div>
<script defer src="/js/qwen-4-demo.js"></script>

---

## 四、官方基准测试表现

尽管 `Qwen4-35B-A3B` 的总参数量和单步激活参数量均显著小于前代预览版 `Qwen3.8-Flash-Next`（125B 主参数 / 6B 激活），但它在软件工程（DeepSWE v1.1、NL2Repo）、任务自动化（AutomationBench-AA）、医疗专业推理（HealthBench Professional）以及图表/视频理解（Chartography、VideoIndex）上实现了反超。

<figure class="fig">
<img src="/images/qwen-4/fig03-qwen4-35b-a3b-benchmarks.avif" alt="通义千问官方 12 项基准测试对比柱状图" width="1200" height="800" loading="lazy" />
<figcaption>图 4：通义千问团队公布的 Qwen4-35B-A3B 与 Qwen3.8-Flash-Next、Qwen3.8-27B 及 Inkling2 Mini 在 12 项基准上的官方对比。来源：<a href="https://huggingface.co/Qwen/Qwen4-35B-A3B" target="_blank" rel="noopener noreferrer">Qwen/Qwen4-35B-A3B</a>。</figcaption>
</figure>

以下为官方图表转录的 12 项基准完整数据：

| 基准测试（Benchmark） | 评估类别 | Qwen4-35B-A3B | Qwen3.8-Flash-Next (125B-A6B) | Qwen3.8-27B | Inkling2 Mini |
| :--- | :--- | :---: | :---: | :---: | :---: |
| **DeepSWE v1.1** | 软件工程 | **61.8** | 58.7 | 42.2 | 48.2 |
| **Terminal Bench 4.1** | 终端智能体 | 21.2 | **24.2** | 5.6 | 5.6 |
| **FrontierCode-AA 2.0** | 软件工程 | 16.1 | **27.1** | 14.9 | 15.1 |
| **NL2Repo** | 仓库级开发 | **51.7** | 48.1 | 42.3 | 41.8 |
| **Work360** | 专业办公 | 42.9 | **43.7** | 37.1 | 30.4 |
| **APEX Agents v1.1** | 专业智能体任务 | 59.0 | **61.0** | 47.5 | 50.9 |
| **AA-Briefcase v1.1 (Elo)** | 专业办公 | 1486 | **1567** | 1391 | 1263 |
| **AutomationBench-AA** | 任务自动化 | **57.9** | 55.9 | 48.2 | 41.8 |
| **HealthBench Professional** | 医疗推理 | **47.4** | 34.8 | 29.8 | 45.7 |
| **GPQA** | 研究生级科学推理 | 86.9 | **91.7** | 89.2 | 86.9 |
| **Chartography** | 图表理解 | **27.8** | 24.6 | **27.8** | 22.1 |
| **VideoIndex** | 视频理解 | **52.9** | 51.4 | 51.9 | 44.0 |

在 Hugging Face 官方发布的 Frontier List 8 项横向评测对比中，`Qwen4-35B-A3B` 同样在同量级端侧/轻量级开源模型中保持强劲竞争力：

<figure class="fig">
<img src="/images/qwen-4/fig04-qwen4-hf-benchmarks.avif" alt="Hugging Face Frontier List 8 项基准测试横向对比图" width="1200" height="585" loading="lazy" />
<figcaption>图 5：Hugging Face 发布的 Frontier List 8 项基准横向对比图。来源：<a href="https://huggingface.co/blog/qwen4" target="_blank" rel="noopener noreferrer">Welcome Qwen 4: Cutting-edge intelligence on-device</a>。</figcaption>
</figure>

---

## 五、Day-0 部署生态与实测吞吐

得益于与推理社区的同步适配，`Qwen4-35B-A3B` 在发布首日即获得了主流服务端与本地端引擎的支持。在 **单张 NVIDIA H200 (141GB)**、BF16 精度并开启 **MTP（2 个草稿词元）** 的条件下，Hugging Face 博客披露的实测吞吐如下：

- **vLLM（`vllm/vllm-openai:qwen4`）**：单请求生成速度约 **330 tok/s**（首词元延迟 TTFT 约 **90 ms**），在 64 并发请求下总输出吞吐可达约 **2,660 tok/s**。
- **SGLang（`lmsysorg/sglang:qwen4`）**：单请求生成速度约 **260 tok/s**（TTFT 约 **80 ms**），64 并发下总输出吞吐约 **2,180 tok/s**。
- **llama.cpp（`ggml-org/Qwen4-35B-A3B-GGUF`）**：官方同步提供 `Q4_K_M`、`Q6_K` 与 `Q8_0` 量化权重；配合 MTP 参数 `--spec-type draft-mtp --spec-draft-n-max 3`，在 Apple Silicon M5（Q4 量化）上可带来 **+22%** 的生成速度提升。
- **生态配套**：`Ollama`（`ollama.com/library/qwen4`）、`Unsloth` 微调指南、魔搭社区（ModelScope）及 Qwen Cloud 均已在发布当日同步上线对应条目。

<p class="mfig-source-note"><strong>参考与延伸阅读（全部核验为 HTTP 200）：</strong><a href="https://github.com/QwenLM/Qwen4" target="_blank" rel="noopener noreferrer">QwenLM/Qwen4</a> · <a href="https://huggingface.co/blog/qwen4" target="_blank" rel="noopener noreferrer">Welcome Qwen 4: Cutting-edge intelligence on-device</a> · <a href="https://huggingface.co/collections/Qwen/qwen4" target="_blank" rel="noopener noreferrer">Qwen4 — Hugging Face Collection</a> · <a href="https://huggingface.co/Qwen/Qwen4-35B-A3B" target="_blank" rel="noopener noreferrer">Qwen/Qwen4-35B-A3B</a> · <a href="https://huggingface.co/Qwen/Qwen4-35B-A3B-FP8" target="_blank" rel="noopener noreferrer">Qwen/Qwen4-35B-A3B-FP8</a> · <a href="https://qwen.ai/blog?id=qwen4-max" target="_blank" rel="noopener noreferrer">Qwen4-Max：新同事，已就位</a> · <a href="https://qwen.ai/blog?id=qwen3.8-flash-next" target="_blank" rel="noopener noreferrer">Qwen3.8-Flash-Next: A New Architecture, Towards Ultimate Cost-Efficiency</a> · <a href="https://www.modelscope.cn/collections/Qwen/Qwen4" target="_blank" rel="noopener noreferrer">Qwen/Qwen4 on ModelScope</a> · <a href="https://www.qwencloud.com/models/qwen4-35b-a3b" target="_blank" rel="noopener noreferrer">Qwen4-35B-A3B on Qwen Cloud</a> · <a href="https://recipes.vllm.ai/Qwen/Qwen4-35B-A3B" target="_blank" rel="noopener noreferrer">Qwen4-35B-A3B — vLLM Recipes</a> · <a href="https://docs.sglang.io/cookbook/autoregressive/Qwen/Qwen4-35B-A3B" target="_blank" rel="noopener noreferrer">Qwen4-35B-A3B — SGLang Cookbook</a> · <a href="https://ollama.com/library/qwen4" target="_blank" rel="noopener noreferrer">qwen4 — Ollama Library</a> · <a href="https://unsloth.ai/docs/models/qwen4" target="_blank" rel="noopener noreferrer">Qwen4 — Unsloth Documentation</a></p>
