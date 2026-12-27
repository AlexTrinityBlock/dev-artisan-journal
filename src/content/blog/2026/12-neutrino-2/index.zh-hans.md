---
title: "Neutrino-2 深度解析：4.8 GB 装下 26B 级别推理模型、MacBook Air 102 tok/s 与 131K 上下文"
description: "深入拆解 Fermion Research 发布的 Neutrino-2：将 26.4B 循环推理模型压缩 10.87 倍至 4.80 GB，在 9 项基准测试保留 98.82% 准确率、无风扇 M5 Air 达 102.1 tok/s、单张 H100 达 2,073 tok/s，并通过 Fermion-KV 在 6.3 GB 内存跑满 131K 上下文。"
pubDate: 2026-12-27T06:00:00+01:00
category: "AI"
tags: ["Quantization", "Local LLM", "Reasoning", "Speculative Decoding", "KV Cache", "Edge AI"]
keywords: ["Neutrino-2", "Fermion Research", "低于 2-bit 量化", "sub-2-bit quantization", "Inkling-2-Mini", "循环推理模型", "Fermion-KV", "Fermion Collider", "投机解码 draft head", "智能密度 pts/GB", "Apple M5 MacBook Air 本地 LLM", "Metal 4 推理", "H100 2073 tok/s", "131K 上下文 6.3 GB"]
featured: false
author: "Alex.Hsiao"
readTime: "13 分钟阅读"
cardImage: ./cover.webp
cardImageAlt: "Fermion Research Neutrino-2 编辑封面：将 26.4B 推理模型压缩至 4.8 GB"
---

# Neutrino-2 深度解析：4.8 GB 装下 26B 级别推理模型、MacBook Air 102 tok/s 与 131K 上下文

过去三年，想在个人笔记本本地运行强大的推理模型，开发者几乎被迫在两个极端之间取舍：要么下载动辄 20–120 GB 的权重让内存直接爆掉，要么硬压到 2-bit 以下，结果数学推导与代码生成陷入无限重复循环。2026 年 12 月 27 日，**Fermion Research** 发布 **Neutrino-2**，试图同时打通准确率、速度与长上下文三个瓶颈。它以 **Thinking Machines Lab** 的开源 **Inkling-2-Mini**（26.4B 参数，Apache-2.0）为基础，将这套“循环推理模型”压缩至服务器端 **4.80 GB**（Mac 端 **4.84 GB**）——比 16-bit 原始权重小 **10.87 倍**，也比官方发布版本（19.53 GB）小 **4.07 倍**——同时在横跨 9 项基准、共 11,689 题的测试中保留了 **98.82%** 的官方准确率，且达成 **0 次重复循环**。

<p class="mfig-source-note"><span class="mfig-source-label">原文来源</span> <a href="https://www.fermionresearch.com/research/neutrino-2/" target="_blank" rel="noopener noreferrer">Neutrino-2: Frontier 26B Reasoning in 4.8 GB</a> — Fermion Research 官方发布文（<a href="https://www.fermionresearch.com/research/neutrino-2.md" target="_blank" rel="noopener noreferrer">Markdown 镜像</a> · <a href="https://huggingface.co/FermionResearch/Neutrino-2" target="_blank" rel="noopener noreferrer">Hugging Face 权重</a> · <a href="https://huggingface.co/thinkingmachines/Inkling-2-Mini" target="_blank" rel="noopener noreferrer">Inkling-2-Mini 基座模型</a>）。</p>

<figure class="mfig">
  <img src="/images/neutrino-2/fermion-logo.svg" alt="Fermion Research 官方标志" width="220" height="44" style="max-width:220px;height:auto;margin:0 auto;display:block;" loading="lazy" />
  <figcaption>Fermion Research — Neutrino-2、Fermion-KV 与 Apache-2.0 授权代理界面 Collider 的开发团队。来源：<a href="https://www.fermionresearch.com/research/neutrino-2/" target="_blank" rel="noopener noreferrer">fermionresearch.com</a>。</figcaption>
</figure>

---

## 1. 发布总览：压缩“循环推理模型”为何特别困难

**Inkling-2-Mini** 属于**循环推理模型（Looped reasoning model）**——这类架构会让同一组共享权重在多次推理循环中反复运算，而非单纯堆叠更多独立层。正因权重会被重复套用，**低于 2-bit 量化（Sub-2-bit quantization）**所带来的数值误差不会停留在单层，而是会在每一次思维链循环中不断放大，这也是为何一般极限量化常让推理模型崩溃或卡死在重复语句中。

Neutrino-2 额外随附一个仅 **131 MB** 的定制化**草稿头（Draft head）**（只占模型体积的 **2.7%**），用于**投机解码（Speculative decoding）**：由极小的草稿网络先行预测多个候选 token，再由主模型一次并行验证。该草稿头以超过 **1.65 亿（>165M）个自我生成 token** 训练，单步最多可并行验证 **M=16** 个 token。

| 项目 | Neutrino-2 | 对照基准 |
| :--- | :--- | :--- |
| **基座模型** | Inkling-2-Mini（Thinking Machines Lab，Apache-2.0） | 26.4B 参数循环推理模型 |
| **服务器端权重大小** | **4.80 GB**（`4,795,427,584 B`） | 较 16-bit（`52.14 GB`）缩小 **10.87×** |
| **Mac 端权重大小** | **4.84 GB**（`4,841,920,896 B`） | 较官方发布版（`19.53 GB`）缩小 **4.07×** |
| **投机解码草稿头** | **131 MB**（占模型 `2.7%`） | >165M 自我生成 token 训练；最多并行验证 **M=16** |
| **9 项基准平均得分** | **86.97%**（`11,689` 题，`B=30,000` 思考预算） | 保留官方版（`88.01%`）的 **98.82%** |
| **重复循环次数** | **0 / 11,689** 题 | 内置**思考循环断路器（thinking-loop circuit breaker）** |
| **智能密度** | **16.8 pts/GB** | MMLU-Pro 与 GPQA-Diamond 平均值 ÷ GB 体积 |
| **边缘解码（M5 Air 16 GB）** | **102.1 tok/s** 结构化持续输出（数学 `80.5`、峰值 `150`） | 无草稿头 `44.4 tok/s`；纯 CPU **ARM64 NEON** `17.3 tok/s` |
| **数据中心（单张 H100 80 GB）** | **2,073 tok/s** 批次吞吐（`B=288`，`78 GiB`） | 原生 CUDA 内核（**SM75–SM120**） |
| **满载 131K 上下文内存** | **6.3 GB**（Compact）/ **6.5 GB**（Balanced） | 标准 FP16 KV 需 `9.9 GB`；竞品多于 `12.7 GB` Metal 上限 OOM |

---

## 2. 九项基准测试：4.8 GB 保留 98.82% 官方实力

Fermion 使用完全相同的 9 项基准测试套件（共 **11,689 题**、**B=30,000 思考预算**、代码题采用沙盒执行）对照 Neutrino-2 与 19.53 GB 官方发布版；同时也以同一套评测管线实测 16-bit 官方版 **Qwen4-35B-A3B**（总体积 113.6 GB：35B **MoE〔混合专家架构〕**骨干 + 20B n-gram embedding + 2B **MTP〔多 Token 预测〕**模块，体积为 Neutrino-2 的 **24 倍**）。

| 基准测试（题数） | Neutrino-2 (4.8 GB) | 官方发布版 (19.53 GB) | 保留率 | Qwen4-35B-A3B (113.6 GB) |
| :--- | :---: | :---: | :---: | :---: |
| **MATH-500**（`500`） | **98.40%** | 98.40% | 100.00% | 97.6% |
| **GSM8K**（`1,319`） | **96.36%** | 96.44% | 99.92% | 96.5% |
| **HumanEval+**（`164`） | **93.29%** | 92.68% | 100.66% | 90.9% |
| **MGSM**（`2,750`，11 种语言） | **89.78%** | 89.38% | 100.45% | 90.3% |
| **IFEval strict**（`541`；loose `92.05%`） | **89.65%** | 92.98% | 96.42% | 80.0% |
| **MMLU-Pro**（`2,000`） | **82.20%** | 84.05% | 97.80% | 85.6% |
| **GPQA-Diamond**（`396`） | **78.79%** | 85.61% | 92.03% | 87.1% |
| **BFCL** 单轮函数调用（`3,641`） | **78.06%** | 76.13% | 102.54% | 79.0% |
| **MBPP+**（`378`） | **76.19%** | 76.46% | 99.65% | 70.6% |
| **9 项平均（Avg-9）** | **86.97%** | **88.01%** | **98.82%** | **86.4%** |

从数据可归纳四个重点：

- **数学与编程几乎零损耗：** **MATH-500**（竞赛数学）持平于 **98.40%**，**GSM8K**（小学应用数学）保留 **99.92%**，**MBPP+**（Python 编程任务）保留 **99.65%**，**HumanEval+**（含扩充边界测试的函数生成）甚至略胜官方版（**93.29%** vs. `92.68%`）。
- **工具调用能力逆势提升：** 在 **BFCL**（Berkeley Function Calling Leaderboard 单轮函数调用）上达到 **78.06%**，较 19.53 GB 官方版高出 **+1.93 个百分点**（`102.54%` 保留率）。
- **多语言推理稳固：** 横跨 11 种语言的 **MGSM** 拿下 **89.78%**（`100.45%` 保留率）。
- **极限量化真正的弱点：** 掉分最明显的是高难度博士级科学问答 **GPQA-Diamond**（**−6.82 pp**，保留率 `92.03%`），其次是严格指令格式限制 **IFEval prompt-strict**（**−3.33 pp**，不过宽松版 prompt-loose 仍维持 **92.05%**）。

<figure class="mfig">
  <img src="/images/neutrino-2/fig01-accuracy-retention.svg" alt="Neutrino-2 九项基准测试准确率保留率与官方版及 Qwen4-35B-A3B 对照图" loading="lazy" />
  <figcaption>图 1 — 4.8 GB Neutrino-2 相对于 19.53 GB 官方版与 113.6 GB Qwen4-35B-A3B 在九项基准测试（共 11,689 题，B=30,000 思考预算）的表现对照。数据来源：<a href="https://www.fermionresearch.com/research/neutrino-2/" target="_blank" rel="noopener noreferrer">Fermion Research</a>。</figcaption>
</figure>

### 低于 2-bit 量化保留率横向对比

在同级 Sub-2-bit 发布模型中，**Neutrino-2 保留率位居第一**。下表特别标注哪些是同一套 Avg-9 实测、哪些为各厂商自行报告：

| 模型 | 体积 | 保留率 | 评测依据 |
| :--- | :---: | :---: | :--- |
| **Neutrino-2** | **4.8 GB** | **98.8%** | 相同 Avg-9 套件（`11,689` 题） |
| **Majorana-1** | 5.6 GB | 98.3% | 相同 Avg-9 套件（平均 `86.49%`） |
| **Bonsai 2.5 27B** | 6.0 GB | 97.4% | 厂商自报（16 项基准套件） |
| **Majorana-1S** | 4.9 GB | 96.9% | 厂商自报 |
| **LookAtMyQuant v4** | 4.7 GB | 93.6% | 相同 Avg-9 套件（平均 `82.37%`） |
| **Loyal Pack-of-Pups** | 11.6 GB\* | 92.0% | 厂商自报 |
| **Loyal-Puli 30B** | 7.0 GB | 85.0% | 厂商自报 |

*\*注：关于 Loyal Pack-of-Pups 体积标示差异（`11.6 GB` vs. `16.1 GB`），请见第 7 节来源误差说明。*

---

## 3. 智能密度（pts/GB）与越级挑战

为了跨越模型体积量级比较效率，Fermion 采用**智能密度（Intelligence density，单位：pts/GB）**：以 **MMLU-Pro** 与 **GPQA-Diamond** 两项高难度指标的平均值，除以模型权重体积（GB）。

| 模型 | 体积 | MMLU-Pro | GPQA-Diamond | 均值 | 智能密度（pts/GB） |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Neutrino-2** | **4.8 GB** | **82.2%** | **78.8%** | **80.5%** | **16.8** |
| **LookAtMyQuant v4** | 4.7 GB | 79.2% | 75.0% | 77.1% | 16.3\* |
| **Majorana-1** | 5.6 GB | 82.0% | 77.8% | 79.9% | 14.3 |
| **Gemma 4 12B QAT** | 7.0 GB | 77.2% | 78.8% | 78.0% | 11.2 |
| **Qwen3.5-4B** | 9.3 GB | 79.1% | 76.2% | 77.7% | 8.3 |
| **Official release** | 19.5 GB | 84.1% | 85.6% | 84.8% | 4.3 |
| **Nemotron-3.5 30B NVFP4** | 21.6 GB | 81.9% | 75.4% | 78.7% | 3.6 |
| **Mistral-Small-4 119B FP8** | 120.9 GB | 78.0% | 71.2% | 74.6% | 0.6 |
| **Mistral-Large-3 675B FP8\*** | 681.5 GB | 80.9% | 64.1% | 72.5% | 0.1 |

*\*`Mistral-Large-3 675B FP8` 为**非推理（non-reasoning）模型**；`LookAtMyQuant v4` 的 `16.3` vs. `16.4` 四舍五入差异见第 7 节。*

<figure class="mfig">
  <img src="/images/neutrino-2/fig02-intelligence-density.svg" alt="九款开源模型智能密度对比图（pts/GB），从 Neutrino-2 16.8 到 Mistral-Large-3 675B 0.1" loading="lazy" />
  <figcaption>图 2 — 九款开源模型的智能密度比较（MMLU-Pro 与 GPQA-Diamond 平均值除以十进制 GB 体积）。数据来源：<a href="https://www.fermionresearch.com/research/neutrino-2/" target="_blank" rel="noopener noreferrer">Fermion Research</a>。</figcaption>
</figure>

### 越级领先更大体积的开源模型

仅 4.8 GB 的 Neutrino-2，在特定基准上领先体积 **5× 至 142×** 的模型：

- **对 Mistral-Large-3 675B FP8\*（非推理，681.5 GB）：** GPQA-Diamond 领先 **+14.7 pp**（`78.8%` vs. `64.1%`）。
- **对 Mistral-Small-4 119B FP8（120.9 GB）：** GPQA-Diamond 领先 **+7.6 pp**（`78.8%` vs. `71.2%`）。
- **对 Qwen4-35B-A3B（113.6 GB）：** MBPP+ 领先 **+5.3 / +5.6 pp**（`76.19%` vs. `70.6%`）、IFEval strict 领先 **+9.7 pp**（`89.65%` vs. `80.0%`），且 Avg-9 总均分更高（`86.97%` vs. `86.4%`）。
- **对 Nemotron-3.5 30B NVFP4（21.6 GB）：** GPQA-Diamond 领先 **+3.4 pp**（`78.8%` vs. `75.4%`）。
- **对 GLM-4.7-Flash 31B：** 领先 **+3.6 pp**。
- **对 Gemma 4 26B：** MATH-500 领先 **+2.7 pp**。
- **对 Nemotron-3-Puzzle 75B：** 领先 **+0.8 pp**。
- **对 Liquid LFM2.5 24B Q4：** 领先 **+4.4 pp**。

---

## 4. 真实硬件实测：无风扇 M5 Air 与单张 H100

如果推理内核每次解码都要把压缩权重还原成慢速 FP16 中间值，模型再小也跑不快。`fermion-research` 直接内置编译好的 **Metal 4**（Apple 最新 GPU 计算 API）、**ARM64 NEON**（Arm CPU SIMD 向量指令）、**CUDA SM75–SM120**（NVIDIA Turing 至 Blackwell）与 **Vulkan**（AMD/Intel GPU）原生内核。

### 无风扇 16 GB Apple M5 MacBook Air 单流解码

在同一台无风扇 16 GB Apple M5 MacBook Air（10 核 GPU、Metal 建议工作集 **12.71 GB**）上以原生 Metal GPU 实测（`-fa 0`，无 CPU fallback）：

| 运行环境 / 模式 | 吞吐速度 | 备注 |
| :--- | :---: | :--- |
| **Neutrino-2 单步峰值** | **150.0 tok/s** | Metal 4 `M=1..16` 投机验证突发速度 |
| **Neutrino-2 持续输出（结构化）** | **102.1 tok/s** | 启用 131 MB 草稿头（结构化输出默认） |
| **Neutrino-2 + Fermion-KV @ 32K** | **98.9 tok/s** | 32K 上下文下几乎无明显掉速 |
| **Neutrino-2 持续输出（数学）** | **80.5 tok/s** | 符号数学推导草稿接受率较低 |
| **Neutrino-2（无草稿头）** | **44.4 tok/s** | 标准解码，仍比最快 25B+ 竞品快 **1.7×** |
| **Neutrino-2 纯 CPU（0% GPU）** | **17.3 tok/s** | **ARM64 NEON**，胜过满载 GPU 的 Bonsai/Gemma/Loyal |
| **Bonsai 2.5 27B（`PTQ1_0`，6.0 GB）** | 16.2 tok/s | PrismML 官方 Metal 分支 `prism-b12389` |
| **Loyal-Puli 30B（7.0 GB）** | 8.6 tok/s | 官方 MLX 运行环境 |
| **Liquid LFM2.5 24B Q4** | **OOM** | 超出笔记本目标上下文内存上限 |

在 5 题 M5 现场定性测试（算术、代数证明、Python 代码、严格 JSON、停止控制；`T=0.0`，上限 1,024 tokens）中，Neutrino-2 拿到 **5/5（0 循环）**，优于 `LookAtMyQuant v4`（`4/5`）、`Unsloth 26B`（`4/5`）、`AtomicChat 26B`（`3/5`）、`Loyal-Puli 30B`（`3/5`，1 循环）与 `Gemma 4 12B`（`2/5`）。

### 数据中心吞吐：单张 H100 达 2,073 tok/s

在单张 **NVIDIA H100 80 GB** 上，Neutrino-2 原生 CUDA 内核可在 **`B=288`** 批次与 **78 GiB** 显存内达成 **2,073 tok/s** 批次输出，让单张 GPU 就能同时支撑数百条高并发推理流。

<figure class="mfig">
  <img src="/images/neutrino-2/fig03-edge-speed-memory.svg" alt="Apple M5 MacBook Air 边缘解码速度与 Fermion-KV 满载 131K 上下文内存占用对照图" loading="lazy" />
  <figcaption>图 3 — 无风扇 16 GB Apple M5 MacBook Air 单流解码速度，以及满载 131,072-token 上下文时所需的统一内存对照。数据来源：<a href="https://www.fermionresearch.com/research/neutrino-2/" target="_blank" rel="noopener noreferrer">Fermion Research</a>。</figcaption>
</figure>

---

## 5. Fermion-KV：在 6.3 GB 内存跑满 131K 上下文

即使模型权重缩至 4.8 GB，只要拉长上下文，**KV Cache**（缓存历史 token 的注意力 Key/Value 张量）就会迅速反客为主吃光内存。16 GB MacBook Air 的 Metal 建议上限约 **12.71 GB**，标准 FP16 KV 很快就会让多数 25B 级模型在到达 131K 前触发**内存不足（OOM，Out-of-Memory）**。

**Fermion-KV** 是随 `fermion-research` 一起发布的 KV 缓存压缩引擎（目前以编译二进制形式提供，官方预计随后发布独立开源技术版本）。

### 16 GB MacBook Air 满载 131K 上下文总内存

| 配置 / 模型 | KV 缓存大小 | 131K 总内存 | 状态 |
| :--- | :---: | :---: | :---: |
| **Neutrino-2 + Fermion-KV（Compact）** | **0.85 GB** | **6.3 GB** | 131K 默认；保留约 9.7 GB 余量 |
| **Neutrino-2 + Fermion-KV（Balanced）** | **1.01 GB** | **6.5 GB** | 32K 与 65K 默认 |
| **Neutrino-2 + 标准 FP16 KV** | 4.48 GB | 9.9 GB | 可运行，但系统余量明显缩小 |
| **Bonsai 2.5 27B** | — | 14.7 GB | **OOM**（超过 12.7 GB Metal 上限） |
| **Loyal-Puli 30B / Pack** | — | 14.9 GB | **OOM**（超过 12.7 GB Metal 上限） |
| **Liquid LFM2.5 24B Q4** | — | 16.3 GB | **OOM**（超过 12.7 GB Metal 上限） |
| **Ministral 3 14B/24B** | — | 23.5 GB | **OOM** |
| **官方 Inkling-2-Mini（19.5 GB）** | — | 24.0 GB | **OOM** |

在长文本大海捞针测试中，Neutrino-2 搭配 Fermion-KV 成功找回 **10%–95% 深度**的全部 **6/6** 根针。

### 跨模型质量与服务器加速表现

- **KL 散度（KL divergence，衡量压缩后输出概率分布相对于 FP16 基准的偏差，越低越好）：** 在 4 款模型（`Qwen3-8B`、`Qwen2.5-7B-Instruct`、`Llama-3.1-8B-Instruct`、`Mistral-7B-v0.2`）共 **40 份保留测试 16K 文档**上平均仅 **0.0021**，**4/4** 胜过 **SealKV**。
- **Apple M5 Air（65K 对照 FP16）：** Prefill 快 **1.85×**，Decode 快 **1.35×**。
- **NVIDIA H100 vLLM：** 在 `Qwen3-8B` 的 **16/16** 组配置上较原生 BF16 快 **1.1×–2.2×**，并以 **32/32** 全胜批次 FlashAttention-3 **SealKV**。

---

## 6. 快速上手：本地 CLI、OpenAI API 与 Collider 代理界面

通过 PyPI 安装 `fermion-research`，即可一次取得运行时、Metal 4 / CUDA / Vulkan / NEON 编译内核、Fermion-KV，以及零依赖的 **Apache-2.0** 本地代理界面 **Fermion Collider**（`collider`，支持工具调用与 **MCP** 模型上下文协议）：

```bash
pip install -U fermion-research
fermion doctor                             # 检查 GPU 后端（Metal 4 / CUDA / Vulkan）
fermion chat neutrino-2                    # 终端交互式本地推理
fermion serve neutrino-2 --kv auto         # 在 :8000 启动 OpenAI 兼容 API（auto|compact|fp16）
fermion studio neutrino-2                  # 启动支持 131K 的本地浏览器 Studio UI
collider                                   # 启动 Apache-2.0 本地代理界面
```

需要更深思考预算可加上 `--effort high`；任何 OpenAI SDK 客户端也能直接连接 `http://127.0.0.1:8000/v1`：

```python
from openai import OpenAI

client = OpenAI(
    base_url="http://127.0.0.1:8000/v1",
    api_key="fermion-local",
)
resp = client.chat.completions.create(
    model="neutrino-2",
    messages=[{"role": "user", "content": "Prove infinitely many primes are 4k+3."}],
)
print(resp.choices[0].message.content)
```

---

## 7. 限制、授权条款与来源数据差异

从工程审慎角度，以下是这份发布仍需留意的边界条件：

- **尚未公开量化算法细节：** 官方发布文展示了出色的实测数据与零循环表现，但**并未披露确切的量化算法或随附技术论文**（位分配、校准数据与恢复训练流程均未公开）。
- **授权拆分：** 模型权重采用 **Fermion Community License 1.1**——研究、教育、个人，以及**年营收低于 US\$1M 且总融资额低于 US\$1M** 的组织可免费使用（需注册一次）；超过门槛的企业须购买商业授权。**Collider CLI** 则采用 **Apache-2.0** 开源；**Fermion-KV** 目前随套件以**编译二进制文件**形式发行。
- **局部掉分明显：** **GPQA-Diamond** 下滑 **−6.82 pp**（`85.61%` → `78.79%`），**IFEval prompt-strict** 下滑 **−3.33 pp**（`92.98%` → `89.65%`）。高度依赖冷门博士级科学知识或极端严格格式限制的任务，建议自行重跑验证。
- **`102.1 tok/s` 的硬件与工作负载前提：** 此数据来自 **16 GB Apple M5 Air 搭配 131 MB 草稿头执行结构化输出**。数学推导平均为 **80.5 tok/s**；关闭草稿头为 **44.4 tok/s**；旧款 **M1/M2** 芯片目前尚未被现有 Metal 4 内核完全吃满。
- **公开数据中的细微数字出入：**
  1. `LookAtMyQuant v4` 智能密度在表格中列为 **16.3 pts/GB**（其他段落因进位差异偶尔引用 **16.4**）。
  2. `Loyal Pack-of-Pups` 在保留率表中为 **11.6 GB**，部分次要资料则记载为 **16.1 GB**。
  3. `Qwen4-35B-A3B` 的 **MBPP+** 领先幅度在摘要中写为 **+5.3 pp**，但在对战正文中为 **+5.6 pp**（`76.19% − 70.6% = +5.59 pp`）。
- **非推理模型对照注记：** `Mistral-Large-3 675B FP8`（`*`）为**非推理模型**，Neutrino-2 在 GPQA-Diamond 领先 +14.7 pp，反映的是“具备测试期循环计算的推理模型”与“单次前向传递模型”的本质差异。

---

## 8. 专有名词与缩写速查表

| 术语 / 缩写 | 说明 |
| :--- | :--- |
| **Looped reasoning model（循环推理模型）** | 在多次推理步中重复使用同一组共享权重的 Transformer 架构，能以较小参数量完成多步推理。 |
| **Sub-2-bit quantization（低于 2-bit 量化）** | 将神经网络权重压缩至平均每参数低于 2 bits（26.4B 参数压至 4.80 GB，含开销约 1.45 bits/param）。 |
| **Intelligence density（智能密度，pts/GB）** | Fermion 采用的效率指标：`(MMLU-Pro + GPQA-Diamond) / 2 ÷ 模型体积 (GB)`。 |
| **Speculative decoding / Draft head** | 由极小草稿网络（`131 MB`）预测最多 `M=16` 个候选 token，再交给主模型并行验证以加速解码且不改变采样分布。 |
| **KV cache / Fermion-KV** | 缓存过去 token 注意力 Key/Value 张量的内存区；Fermion-KV 可将 131K 上下文压缩至 `0.85–1.01 GB`。 |
| **KL divergence（KL 散度）** | 衡量压缩后输出概率分布相对于未压缩 FP16 基准的偏差，数值越低越好。 |
| **Metal 4 / ARM64 NEON / CUDA SM75–SM120 / Vulkan** | 内置于 `fermion-research` 的跨平台计算后端：Apple GPU、Arm CPU SIMD、NVIDIA Turing–Blackwell GPU、AMD/Intel GPU。 |
| **MCP（Model Context Protocol）** | 开放协议，让 Collider 等本地代理能安全且标准化地调用外部工具与数据源。 |
| **MMLU-Pro / GPQA-Diamond** | 高难度多领域学术推理（`2,000` 题）与博士级科学问答（`396` 题）基准。 |
| **MATH-500 / GSM8K / MGSM** | 竞赛数学（`500`）、小学应用数学（`1,319`）与 11 语言多语数学（`2,750`）基准。 |
| **HumanEval+ / MBPP+** | 附带扩充边界测试用例的沙盒 Python 代码生成基准（`164` 与 `378` 题）。 |
| **IFEval（prompt-strict / loose）** | 可验证指令格式遵循基准（`541` 题），区分严格与宽松判定。 |
| **FP16 / BF16 / FP8 / NVFP4** | 浮点数权重与缓存精度格式：16-bit IEEE（`FP16`）、16-bit Brain Float（`BF16`）、8-bit（`FP8`）及 NVIDIA 4-bit 格式（`NVFP4`）。 |
| **QAT / PTQ1_0** | 量化感知训练（`QAT`，训练期纳入低精度模拟）与 1-bit 训练后量化（`PTQ1_0`，训练完成后直接压缩）。 |
| **MoE / MTP** | 混合专家架构（`MoE`，动态将 token 路由至稀疏子网络）与多 Token 预测（`MTP`，辅助头同步预测多个后续 token）。 |
| **OOM** | Out-of-Memory（内存不足错误），当模型权重加上 KV 缓存超出显存或系统建议上限（16 GB Air 为 `12.71 GB` Metal 上限）时发生。 |
| **MLX / vLLM / FlashAttention-3** | Apple 推出的 Apple Silicon 机器学习框架（MLX）、高吞吐 GPU 推理引擎（vLLM）与高速注意力内核（FlashAttention-3）。 |
| **Prefill / Decode** | LLM 推理两阶段：`prefill` 为并行处理输入提示词（首字延迟），`decode` 为逐步自回归生成输出 token。 |
| **tok/s / pp / GiB vs. GB** | 每秒生成 token 数（`tok/s`）、百分点差值（`pp`）、二进制 GiB（2³⁰ B）与十进制 GB（10⁹ B）。 |
| **BFCL（FC）** | Berkeley Function Calling Leaderboard（`3,641` 题单轮函数调用），衡量工具与 API 调用准确率。 |
| **Thinking-loop circuit breaker** | 思考循环断路器，用于检测并中断无止境的重复推理循环。 |

---

<p class="mfig-source-note"><span class="mfig-source-label">主要数据来源</span> <a href="https://www.fermionresearch.com/research/neutrino-2/" target="_blank" rel="noopener noreferrer">Neutrino-2: Frontier 26B Reasoning in 4.8 GB</a> · <a href="https://www.fermionresearch.com/research/neutrino-2.md" target="_blank" rel="noopener noreferrer">Markdown 镜像</a> · <a href="https://www.fermionresearch.com/models/neutrino-2/" target="_blank" rel="noopener noreferrer">Neutrino-2 模型页</a> · <a href="https://huggingface.co/FermionResearch/Neutrino-2" target="_blank" rel="noopener noreferrer">Hugging Face 权重</a> · <a href="https://huggingface.co/FermionResearch/Neutrino-2-draft" target="_blank" rel="noopener noreferrer">草稿头（131 MB）</a> · <a href="https://huggingface.co/thinkingmachines/Inkling-2-Mini" target="_blank" rel="noopener noreferrer">基座模型：Inkling-2-Mini</a> · <a href="https://github.com/fermionresearch/collider" target="_blank" rel="noopener noreferrer">Fermion Collider GitHub（Apache-2.0）</a> · <a href="https://www.fermionresearch.com/docs/collider/" target="_blank" rel="noopener noreferrer">Collider 文档</a> · <a href="https://pypi.org/project/fermion-research/" target="_blank" rel="noopener noreferrer">PyPI: fermion-research</a> · <a href="https://github.com/fermionresearch/llama.cpp" target="_blank" rel="noopener noreferrer">Fermion llama.cpp 分支</a> · <a href="https://www.fermionresearch.com/research/the-neutrino-engine/" target="_blank" rel="noopener noreferrer">前作：The Neutrino Engine（Neutrino-1）</a>。</p>
