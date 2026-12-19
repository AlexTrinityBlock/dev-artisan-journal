---
title: "Adhara2-0.3B 深度解析：HoiLai 从零训练的持续学习模型，结合 Titans 快权重与受守护睡眠巩固"
description: "深入剖析 hoilai-ltd/Adhara2-0.3B：一款在 2× 华为 Ascend 910A 上以纯 PyTorch 从零训练的 363.37M 参数持续学习模型，完整解析 Titans 快权重、SwiGLUMicroExpert 神经新生、Evidence Ledger 写入闸门、SimPO 受守护睡眠巩固与所有官方基准审计。"
pubDate: 2026-12-19T10:30:00+01:00
category: "AI"
cardImage: "./cover.webp"
cardImageAlt: "Adhara2-0.3B 深度解析封面，结合 HoiLai 与 Adhara2 官方视觉标识与持续学习架构概览"
tags: ["Adhara2-0.3B", "HoiLai", "Continual Learning", "Titans", "Fast Weights", "SwiGLUMicroExpert", "SimPO", "ByteBPE", "YaRN", "GQA", "From Scratch", "PyTorch", "Ascend 910A", "Apache-2.0", "Small Language Models", "Open Weights", "Neural Memory", "LLM", "Chinese LLM", "Model Benchmark", "Edge AI", "Sleep Consolidation", "Evidence Ledger", "RoPE"]
author: "Alex.Hsiao"
featured: true
readTime: "阅读约 14 分钟"
---

# Adhara2-0.3B 深度解析：HoiLai 从零训练的持续学习模型，结合 Titans 快权重与受守护睡眠巩固

多数开源权重语言模型在预训练结束的那一刻就被“冻结”了：若想让模型适应新用户、新领域或被修正的事实，通常得外挂检索管线，或者执行容易引发灾难性遗忘（catastrophic forgetting）的离线微调。由 **HoiLai（`hoilai-ltd`）** 于 **2026 年 12 月 16 日** 按 **Apache-2.0** 许可发布的 **Adhara2-0.3B**（中文代号“**弧矢七**”），采取了截然不同的架构立场，正如其标语所示：*“When Training Ends, Growth Begins.”* 它是一款以**纯 PyTorch 从零实现**的 **363.37M 参数**持续学习研究模型，结合慢速 Transformer 骨干、驻留显存（Video Random Access Memory, `VRAM`）的 **Titans 快权重**、动态诞生的 **`SwiGLUMicroExpert`** 模块、**Evidence Ledger（证据账本）**写入闸门，以及通过双语探针验证的**受守护离线睡眠巩固（Guarded Sleep Consolidation）**循环。

<p class="mfig-source-note"><strong>原文与主要来源：</strong> <a href="https://huggingface.co/hoilai-ltd/Adhara2-0.3B" target="_blank" rel="noopener noreferrer">hoilai-ltd/Adhara2-0.3B (Hugging Face Model Card)</a> · <a href="https://github.com/umr-xiaomai/Adhara2" target="_blank" rel="noopener noreferrer">umr-xiaomai/Adhara2 (GitHub Repository)</a> · <a href="https://huggingface.co/hoilai-ltd" target="_blank" rel="noopener noreferrer">hoilai-ltd (Hugging Face Organization)</a> · <a href="https://www.hoilai.com/news/63" target="_blank" rel="noopener noreferrer">HoiLai Official Release Announcement (/news/63)</a>（源站经 EdgeOne 偶尔返回 HTTP 522 连接超时）· 同系列模型：<a href="https://huggingface.co/hoilai-ltd/Adhara2-WSV-Pulsar-12B" target="_blank" rel="noopener noreferrer">Adhara2-WSV-Pulsar-12B</a> · <a href="https://huggingface.co/hoilai-ltd/Adhara2-WSV-Horizon-27B-Preview" target="_blank" rel="noopener noreferrer">Adhara2-WSV-Horizon-27B-Preview</a> · <a href="https://huggingface.co/hoilai-ltd/StarLife-V1-WSV" target="_blank" rel="noopener noreferrer">StarLife-V1-WSV</a></p>

<figure class="mfig-figure"><img src="/images/adhara2-0-3b/starlife-logo.avif" alt="代表 Adhara2 持续学习研究计划的 StarLife 与 HoiLai 官方品牌横幅" width="900" height="288" loading="lazy" /><figcaption class="mfig-caption">FIG 01 // 与 Adhara2 及 WSV 模型家族相关的 StarLife / HoiLai 官方视觉标识。来源：<a href="https://huggingface.co/hoilai-ltd" target="_blank" rel="noopener noreferrer">huggingface.co/hoilai-ltd</a>。</figcaption></figure>

---

## 1. 项目定位与纯 PyTorch AST 防火墙

Adhara2-0.3B 的定位非常清晰：它是**研究预览版（research preview）**，并非用来替代 7B–700B 规模的通用助手模型。对系统工程师而言，仓库（`umr-xiaomai/Adhara2`）最值得关注的是其严格的**从零血统（`created_from_scratch: true`）**：整个流程完全没有加载任何预训练权重，并且通过纯 PyTorch **抽象语法树（Abstract Syntax Tree, `AST`）**防火墙明确禁止导入高层大语言模型（Large Language Model, `LLM`）或外部封装库：

| 防火墙类别 | 禁止库 | 工程设计理由 |
| :--- | :--- | :--- |
| **模型与训练框架** | `transformers`、`huggingface_hub`、`peft`、`trl`、`vllm` | 确保每个注意力块、旋转位置编码（RoPE）缩放路径、快权重更新与推理循环都由项目自行掌控，没有隐藏的权重加载器。 |
| **外部分词器与自然语言处理（NLP）工具** | `tiktoken`、`sentencepiece`、`jieba` | 强制使用自包含的 `ByteBPE`（字节级 Byte Pair Encoding）分词器，在中英文与任意 Unicode 间提供确定性的 UTF-8（Unicode 8 位可变长度编码）字节回退。 |
| **外部 API（应用程序接口）与本地数据库** | `openai`、`anthropic`、`ollama`、`sqlite3` | 防止意外委派至云端推理，或在明确的张量／JSON（JavaScript Object Notation）状态文件之外隐藏 SQLite（嵌入式 SQL 数据库）记忆库。 |

这项纪律确实带来了生态代价（例如目前尚未提供开箱即用的 `vLLM` 高吞吐量 LLM 推理引擎或 `GGUF` 量化模型文件格式导出），但让每一项基准测试、回滚机制与参数计数都具备极高的可审计性。

<figure class="mfig-figure"><img src="/images/adhara2-0-3b/hf-adhara2-model-card.avif" alt="hoilai-ltd/Adhara2-0.3B 官方 Hugging Face 模型页面截图，展示 Apache-2.0 许可、规格与发布说明" width="1200" height="816" loading="lazy" /><figcaption class="mfig-caption">FIG 02 // hoilai-ltd/Adhara2-0.3B 官方 Hugging Face 模型卡，记录其 Apache-2.0 许可、零预训练权重血统与检查点结构。来源：<a href="https://huggingface.co/hoilai-ltd/Adhara2-0.3B" target="_blank" rel="noopener noreferrer">huggingface.co/hoilai-ltd/Adhara2-0.3B</a>。</figcaption></figure>

---

## 2. `Adhara2-0.3B`（`mid` 预设配置）完整架构规格

发布的检查点对应 Adhara2 家族中的 **`mid`** 预设配置。其权重文件（`soul.pt`，`format_version: 4`，以 **Brain Floating Point 16 (`BF16`)** 格式存储，文件约 **768.85 MB**）明确分离了慢速结构知识与快速对话适应：

- **活跃总参数量：** `363,373,680`（**363.37M**）
  - **慢速骨干（Slow Backbone）：** `342.40M` 参数（仅在受守护离线睡眠巩固期间更新）
  - **Titans 快权重（Fast Weights）：** `20.97M` 参数（驻留显存，另配有独立的 `20.97M` **动量缓冲区 momentum buffer**）

完整硬件与模型架构规格如下：

| 组件 | 确切规格 | 技术说明 |
| :--- | :--- | :--- |
| **Transformer 深度与注意力** | `20` 层（`3:1` 混合）：`15` 层 Local-4K 滑动窗口 + `5` 层全局 **YaRN** **GQA** | 每 4 层配置一层全局注意力，以抑制二次方增长的 **键值缓存（Key-Value, `KV`）** 显存需求，同时保留长距召回能力。 |
| **隐藏层与前馈网络（FFN）维度** | `d_model = 1024`、`ffn_hidden = 2880`（**SwiGLU**） | **SwiGLU**（Swish-Gated Linear Unit）取代传统双矩阵多层感知器（Multi-Layer Perceptron, MLP），在相同算力下提供更好的参数效率。 |
| **注意力头与词嵌入** | `16Q : 4KV`（**分组查询注意力 Grouped-Query Attention, `GQA`**，`head_dim = 64`）、`tie_embeddings = true` | 4:1 的 Q/KV 共享比例将 KV-cache 体积缩小为多头注意力的 1/4；输入与输出词嵌入共享权重。 |
| **位置编码** | **旋转位置编码（Rotary Position Embedding, `RoPE`）**，`rope_theta = 500000.0`、`max_seq_len = 4096` | 支持通过 **YaRN**（Yet another RoPE extensioN）与 **Dynamic NTK**（神经切线核感知基底缩放，Neural Tangent Kernel）进行长上下文外推。 |
| **分词器（`ByteBPE`）** | `32,768` 词表，零 `<UNK>` 未知词 | **字节级 BPE（Byte-level Byte Pair Encoding, `ByteBPE`）**，包含 `8` 个固定特殊 token（`<PAD>` 填充、`<BOS>` 句首、`<EOS>` 句尾至 `<SEP>` 分隔），完整支持 **中日韩（`CJK`）** 与二进制回退。 |
| **隐空间调节** | `16D` 无标签隐空间状态，通过 **自适应层归一化（Adaptive Layer Normalization, `AdaLN`）** | 以 16 维内部状态向量动态调节层归一化的缩放与偏移，不依赖写死的情绪标签。 |
| **Titans 快权重** | `memory_dim = 512`、`memory_hidden = 1024`、`memory_chunk_size = 512`、`memory_max_lr = 0.25`、`norm_cap = 12.0`、`grad_clip = 1.0`、`20` banks | 受 **Titans** 启发的测试期神经记忆：在严格的范数与梯度上限内进行在线更新。 |
| **KV-Cache 显存（`BF16`）** | `0.68 GB @ 128K` · `5.06 GB @ 1M` · `10.06 GB @ 2M` | `3:1` 滑动窗口与 `16:4` GQA 让理论 KV-cache 随上下文长度呈次线性增长。 |
| **推理显存占用** | 约 `1.1–1.4 GB` 显存（**BF16**）或纯 CPU（**FP32**） | 可轻松部署于消费级 GPU（图形处理器）、边缘工作站或纯 CPU（中央处理器）容器。 |
| **预训练硬件** | **`2× 华为 Ascend 910A (32 GB)`** **神经处理单元（`NPU`）** | 采用华为昇腾异构计算架构 **CANN 8.0**（Compute Architecture for Neural Networks）+ **PyTorch 2.1** + **华为集合通信库（`HCCL`）** **分布式数据并行（`DDP`）** 训练。 |

> **精度缩写速查：** **BF16** 保留了与 **FP32**（32 位单精度浮点数）相同的 8-bit 指数范围，训练时数值较稳定；**FP16**（IEEE 16 位半精度浮点数）则将比特留给尾数，缺乏损失缩放（loss scaling）时更容易溢出。

### 模型家族预设配置（Presets）

在 Adhara2 代码库中，`Adhara2-0.3B` 位于可扩展配置阶梯的 **`mid`** 层级：

| 预设配置 | 在 Adhara2 家族中的角色 | 状态 |
| :--- | :--- | :--- |
| **`tiny`** | 用于本地快速调试的最小冒烟测试／单元测试配置 | 代码库预设 |
| **`mini`** | 用于消融实验的紧凑层级 | 代码库预设 |
| **`base`** | 低于 `mid` 的入门研究层级 | 代码库预设 |
| **`mid`** | **`Adhara2-0.3B`**（`363.37M` 活跃参数、`20` 层、`d_model=1024`、`16Q:4KV`） | **已发布（`Apache-2.0`）** |
| **`pro`** | 高于 `mid` 的中型进阶配置 | 代码库预设 |
| **`1b`** | 路线图旗舰层级（`1B → 4B → 8B` 扩展计划第一站） | 路线图规划 |
| **`xl`** | 顶级多节点扩展预设（适合 **FSDP2** / **ZeRO-3** 等分片训练架构） | 代码库预设 |

已发布的 `0.3B` 模型可通过 **DDP** 在两张 Ascend 910A 上完成训练；若进一步扩展至 `1B`、`4B`、`8B`，则需要 PyTorch **完全分片数据并行 2（`FSDP2`）** 或 DeepSpeed **零冗余优化器第 3 阶段（`ZeRO-3`）** 等方案将参数、梯度与优化器状态分散至多张计算卡。

---

## 3. 持续学习管线内部机制

Adhara2-0.3B 不允许用户的每句输入直接改写骨干权重，而是在对话输入与永久权重更新之间设置了**六道防线**。

<figure class="mfig-figure"><img src="/images/adhara2-0-3b/adhara2-architecture-pipeline.zh-hans.svg" alt="Adhara2-0.3B 持续学习管线的单色编辑风格架构图，涵盖写入闸门、证据账本、多租户状态池、Titans 快权重与 SwiGLUMicroExpert 以及受守护离线睡眠巩固" width="960" height="520" loading="lazy" /><figcaption class="mfig-caption">FIG 03 // Adhara2-0.3B 端到端持续学习管线：将在线写入闸门、租户隔离的 Titans 快权重与零初始化 SwiGLUMicroExpert 神经新生，与具备原子回滚的离线睡眠巩固完全解耦。来源：依据 <a href="https://github.com/umr-xiaomai/Adhara2" target="_blank" rel="noopener noreferrer">umr-xiaomai/Adhara2</a> 架构整理。</figcaption></figure>

### 3.1 写入准入闸门（Write Admission Gate）与沙箱隔离
每笔对话或事件在接触长期状态前，都必须通过 **Write Admission Gate**。当 **`trust_score < 0.25`** 时，该输入会被导入**沙箱隔离区（sandbox quarantine）**，防止低信任噪声或提示词注入污染快权重与证据存储。

### 3.2 证据账本（Evidence Ledger, `users/*.evidence.json`）
通过验证的事实与偏好更新会写入各租户专属的 `users/*.evidence.json`。每份账本上限为 **512 条记录**与 **128 个知识缺口（gaps）**，支持 **`strict`** 与 **`auto`** 两种验证模式，通过 **`ambiguity_margin = 0.04`** 检测冲突信念，并以 **`as_of`** 时间戳追踪有效期。

### 3.3 Titans 在线快权重与结构性神经新生（`SwiGLUMicroExpert`）
在不扰动 `342.40M` 慢速骨干的前提下，在线适应通过两条路径完成：

1. **Titans 在线快权重（`20.97M`）：** `20` 个分块记忆库（`memory_chunk_size = 512`）直接在显存内执行有界测试期梯度更新（`memory_max_lr = 0.25`、`norm_cap = 12.0`、`grad_clip = 1.0`）。
2. **结构性神经新生（`SwiGLUMicroExpert`）：** 当现有容量面对新领域趋于饱和时，模型会生成路由式的 **`SwiGLUMicroExpert`** 模块，采用**零初始化诞生（zero-init birth）**（确保诞生当下的前向输出在数学上与诞生前一致）、**Top-2 余弦路由（cosine routing）**，并锁定 **`train_experts_only = True`**，让梯度仅微调新专家而非覆盖既有通用能力。

### 3.4 自主 `<MEM>` / `<AI>` 路由与隐性不满检测
推理期间，模型会自主区分记忆操作（`<MEM>`）与助手推理／生成（`<AI>`），并搭配**隐性不满检测**，将可能的用户纠正或召回失败标记为后续偏好对齐的候选样本。

### 3.5 受守护睡眠巩固（以 `nats` 为单位的原子回滚）
当服务进入离线巩固（“睡眠”）流程时：

1. 先建立当前权重的 **CPU 快照（snapshot）**。
2. 通过**经验重放（experience replay）**混合新接受的证据与历史样本。
3. 执行 **简单偏好优化（Simple Preference Optimization, `SimPO`）**——一种无需额外参考模型（reference-free）的偏好目标函数，直接优化偏好与拒绝回复间的长度归一化奖励边际。
4. 使用 **`64` 道双语验证探针**同时评估 **`slow`**（慢速骨干）与 **`live`**（实时快权重）两条路径。
5. **原子回滚：** 损失以自然对数信息单位 **`nats`**（与以 2 为底的 bit 对应）衡量。只要平均探针漂移超过 **`0.05 nats`**，候选权重就会被丢弃并原子性地还原至 CPU 快照。

### 3.6 多租户 `PerUserMemoryPool`
为了在单一 GPU 上安全服务多位用户，**`PerUserMemoryPool`** 建立了三层状态层级：**活跃显存插槽 ↔ 主机 RAM 最近最少使用（Least Recently Used, `LRU`）缓存 ↔ 磁盘 `users/<hash>.pt`**，并提供 **`DELETE /api/users/{user_id}/memory`** API 以确定性地清除特定用户的记忆与证据账本。

---

## 4. 三阶段训练配方与官方基准测试审计

发布的 `Adhara2-0.3B` 在总计 **`434,095,483` 个独立 token**、**`670,994` 条样本**的双语偏重语料上从零训练（语言比例为 **`70%` 中文 / `25%` 英文 / `5%` 其他语言**）。

| 训练阶段 | 步数／数据量 | 核心目标与官方指标 |
| :--- | :--- | :--- |
| **Stage 1：基础预训练** | `34,000` 步（约 `2.23B` tokens） | 在 `2× Ascend 910A` 从随机初始化预测下一个 token；最佳 **`val_loss = 1.5316`**。 |
| **Stage 2：持续召回训练** | `+13,500` 步（累计约 `3.11B` tokens） | 混合一般语料与 **`1,686` 段召回事件（recall episodes）**；`last_recall_loss = 1.3591`，第 `46550` 步达最佳 **`val_loss = 1.5370`**。 |
| **Stage 3：SimPO 偏好对齐** | `459` 组偏好对、**`2 epochs`** | 无参考模型 SimPO 微调；奖励边际由 **`-1.0240 → +5.3744`**，**训练胜率 `100.0%`**。 |

<figure class="mfig-figure"><img src="/images/adhara2-0-3b/adhara2-benchmarks-chart.zh-hans.svg" alt="静态编辑图表，汇总 Adhara2-0.3B 在 eval_recall.json 的反事实召回准确率、exp4 五随机种子受守护 SimPO 稳定性，以及 EXP5 千轮持续学习关键指标" width="960" height="470" loading="lazy" /><figcaption class="mfig-caption">FIG 04 // Adhara2-0.3B 官方仓库验证数据。左：反事实召回准确率（36 组）显示目前增益由历史上下文驱动，修正题型仍具挑战；右：exp4 五随机种子受守护 SimPO 稳定性与 EXP5 千轮持续成长结果。来源：<a href="https://github.com/umr-xiaomai/Adhara2" target="_blank" rel="noopener noreferrer">umr-xiaomai/Adhara2</a>。</figcaption></figure>

### 4.1 基准 1：反事实召回（`eval_recall.json`，36 组 / 72 案例）

这项评测检验模型能否在 `direct`、`distractor` 与 `correction` 三类情境中选出正确的用户反事实偏好。

| 评测条件 | 整体准确率 | 关键观察 |
| :--- | :--- | :--- |
| **`baseline`** | `50.00%` | 无历史与记忆时，二选一平衡数据集的随机基准。 |
| **`memory_only`** | `50.00%`（睡眠前 exact match 为 `0.0%`） | **重要限制：** 尚未经过睡眠巩固的在线快权重，单独使用时仍未超过随机概率。 |
| **`history_only`** | **`79.17%`**（图 04 显示为 `79.2%`） | 上下文历史带动主要增益：**`direct 87.50%`**、**`distractor 87.50%`**、**`correction 62.50%`**。 |
| **`both`（历史 + 记忆）** | **`79.17%`** | 与 `history_only` 持平；另需留意 Stage 2 **SimPO 之前**曾达 **`86.11%`**，反映对齐与召回间的取舍。 |

### 4.2 基准 2：六阶段生命周期诊断（`eval_lifetime.json`，12 组 / 36 探针）

此诊断追踪在**独立、原始且未受保护的睡眠周期**（`standalone_raw_unprotected`）下，保留知识（`retained`）与修正知识（`corrected`）的变化：

| 阶段 | 关键指标轨迹（`eval_lifetime.json`） | 诊断解读 |
| :--- | :--- | :--- |
| **1. `baseline`** | 初始状态 · `retained 33.33%` · `corrected 41.67%` · `loss 5.0194` | 在线暴露与巩固前的基准表现。 |
| **2. `after_online_write`** | 睡眠前快权重写入 | 实时记忆缓冲区吸收新对话，慢速骨干保持冻结。 |
| **3. `before_sleep`** | 巩固前检查点 | 记录任何离线梯度更新前的在线稳定度。 |
| **4. `after_sleep_raw`** | 未受保护的原始睡眠更新 | 凸显缺乏回滚闸门与专家隔离时的潜在风险。 |
| **5. `after_save`** | 磁盘序列化（`soul.pt`） | 验证快权重、骨干与元数据能一致写出。 |
| **6. `after_reload`** | **`retained 66.67%`** · **`corrected 25.00%`** · **`loss 2.1932`** | 损失大幅下降（`5.0194 → 2.1932`）且保留率倍增（`33.33% → 66.67%`），但 **`corrected` 下滑（`41.67% → 25.00%`）**——这正是催生下方 v1.0.1 受守护审计的直接原因。 |

### 4.3 持续成长审计套件（`v101_continual_growth_audit.json`）

为验证 v1.0.1 的修复效果，官方在 **NVIDIA RTX 4090** 与 **PyTorch `2.13.0+cu132`** 上公开了完整审计结果。

#### `exp1_lifetime_4way` — 五种巩固策略对比

| 策略变体 | 保护与更新范围 | 架构角色 |
| :--- | :--- | :--- |
| **`no_sleep`** | 不执行离线更新 | 稳定度下界对照组（零骨干漂移、零巩固增益）。 |
| **`raw_unprotected_sleep`** | 无账本对账、无探针回滚 | 重现 `eval_lifetime.json` 中的未保护脆弱性。 |
| **`reconciled_unprotected_sleep`** | 仅执行 Evidence Ledger 对账，无探针保护 | 独立检验结构化事实对账的单独效益。 |
| **`reconciled_guarded_full_bb`** | 对账 + `0.05 nats` 探针保护，更新全骨干 | 测试单靠回滚闸门能否驯服全骨干 SimPO 漂移。 |
| **`reconciled_guarded_micro_expert`** | 对账 + `0.05 nats` 探针保护，`train_experts_only=True` | v1.0.1 目标架构，将更新严格限制于零初始化微专家。 |

#### `exp3_v100_vs_v101_audit` — 数值正确性修复

| 审计项目 | v1.0.0（修复前） | v1.0.1（修复后） | 工程意义 |
| :--- | :--- | :--- | :--- |
| **微专家零初始化诞生差异** | `1.9390` / `2.5909` | **`8.34e-6`** | 新增微专家不再于诞生瞬间冲击前向输出。 |
| **注意力前缀泄漏（Prefix Leak）** | `0.1383` | **`0.0`** | 彻底消除缓存前缀边界上的因果泄漏。 |
| **KV-Cache 一致性误差** | `0.2264` | **`1.91e-5`** | 确保增量缓存解码与完整序列 logits 近乎完全一致。 |

#### `exp4_multiseed_simpo` — `0.05 nats` 闸门下的 5 随机种子稳定性

| 配置名称 | 更新范围与步数 | 闸门通过率（5 种子） | 探针漂移（`nats`） | 关键结果 |
| :--- | :--- | :--- | :--- | :--- |
| **`FB-Aggressive-12st`** | 全骨干、12 步、激进学习率 | **`0/5`** | **`6.50`** | 所有种子均发生严重漂移并被 `0.05 nats` 闸门拦截。 |
| **`FB-Gentle-8st`** | 全骨干、8 步、温和学习率 | **`3/5`** | **`0.041`** | 仅 3/5 种子勉强过关，对随机初始化相当敏感。 |
| **`ME-HighLR-12st`** | 仅微专家、12 步、高学习率 | 压力测试配置 | 受闸门约束 | 测试微专家对高学习率的容忍边界。 |
| **`ME-Gentle-8st`** | 仅微专家、8 步、温和学习率 | **`5/5`** | **`+0.0005`** | 100% 通过率，双语探针几乎零漂移。 |
| **`ME-MultiStep-24st`** | 仅微专家、24 步 | **`5/5`** | **`−0.0007`** | **综合最佳：** 100% 通过率、负漂移（探针略微改善），**训练胜率 `97.5%`**。 |

#### `exp5_long_horizon_continual` — 5 领域、1,000 轮对话、50 次睡眠

| 长期持续学习指标 | 实测数值 | 意义 |
| :--- | :--- | :--- |
| **测试负载** | `5` 个连续领域 · `1,000` 轮 · `50` 次睡眠 | 检验长时间反复累积下的稳定度。 |
| **参数成长** | **`363.87M → 365.83M`**（`+1.96M` 参数） | 受控的稀疏神经新生，总体膨胀 `< 0.6%`。 |
| **睡眠接受率** | **`48.0 / 50`**（`96%`） | 仅 2 次触发闸门并执行原子回滚。 |
| **已见领域胜率（Seen WR）** | **`0.767`** | 对学习过的领域偏好维持良好表现。 |
| **旧领域遗忘胜率（Forgetting WR）** | **`0.0`** | 审计测试中未观察到旧领域退化回归。 |
| **慢速骨干探针漂移** | **`0.0055 nats`** | 历经 50 次连续睡眠后，仍低于 `0.05 nats` 上限约 9 倍。 |

---

## 5. 快速上手、HTTP API 与内置 Web 界面

得益于纯 PyTorch AST 防火墙，本地运行 Adhara2-0.3B 仅需 Python、PyTorch 与官方仓库。

<figure class="mfig-figure"><img src="/images/adhara2-0-3b/github-adhara2-repo.avif" alt="umr-xiaomai/Adhara2 官方 GitHub 仓库截图，显示纯 PyTorch 代码结构与文档" width="1200" height="816" loading="lazy" /><figcaption class="mfig-caption">FIG 05 // umr-xiaomai/Adhara2 官方仓库，包含纯 PyTorch 架构、Evidence Ledger、持续成长审计脚本与内置 Web 服务器。来源：<a href="https://github.com/umr-xiaomai/Adhara2" target="_blank" rel="noopener noreferrer">github.com/umr-xiaomai/Adhara2</a>。</figcaption></figure>

```bash
# 1. 克隆代码库
git clone https://github.com/umr-xiaomai/Adhara2.git
cd Adhara2

# 2. 从 Hugging Face 下载 BF16 权重文件（约 768.85 MB soul.pt）：
#    https://huggingface.co/hoilai-ltd/Adhara2-0.3B

# 3. 启动内置服务器后可访问三个路由界面：
#    - /       : 总览与运行状态
#    - /chat   : 交互式多轮对话界面
#    - /brain  : 记忆库、16D 隐空间状态与睡眠诊断面板
```

针对多租户后端合规需求，亦提供确定性的记忆清除端点：

```bash
# 彻底清除特定租户的快权重状态与 Evidence Ledger 文件
curl -X DELETE "http://localhost:8000/api/users/{user_id}/memory"
```

---

## 6. 诚实的限制、路线图与 `hoilai-ltd` 同系列模型

严谨的工程评测必须同时呈现亮点与当前的边界条件：

- **研究预览规模（`0.3B`）：** Adhara2-0.3B **并非**用来替代 7B–700B 模型处理广域知识、复杂代码开发或多步推理。
- **睡眠前 `memory_only` 落差：** 在 `eval_recall.json` 中，`memory_only` 为 **`50.0%`（睡眠前 exact match 为 `0.0%`）**，显示目前的反事实召回仍高度依赖对话历史与睡眠后的巩固结果。
- **语料明显偏重中文：** 训练数据为 **`70%` 中文 / `25%` 英文 / `5%` 其他**，非中文流畅度与领域覆盖度相对受限。
- **生态与运维缺口：** 目前**尚未支持 `GGUF` 或 `vLLM`**，且内置 HTTP（超文本传输协议）服务器**没有内置认证机制**（对外暴露前请务必置于带 TLS（传输层安全协议）与身份认证的反向代理后方）。
- **扩展路线图：** 官方规划沿着 **`1B → 4B → 8B`** 路线逐步放大规模，以验证 Titans 快权重与微专家神经新生在更大参数下是否同样稳定。

### `hoilai-ltd` 同系列模型

除了从零训练的 Adhara2-0.3B 研究线，`hoilai-ltd` 组织下也维护了数款较大规模的 **WSV** 系列模型：

- **`Adhara2-WSV-Pulsar-12B`** — Adhara2-WSV 路线的 12B 级别模型
- **`Adhara2-WSV-Horizon-27B-Preview`** — Adhara2-WSV 路线的 27B 级别预览版
- **`StarLife-V1-WSV`** — StarLife 计划下的 WSV 伴随版本

<figure class="mfig-figure"><img src="/images/adhara2-0-3b/hf-hoilai-org.avif" alt="hoilai-ltd Hugging Face 组织页面截图，列出 Adhara2-0.3B 与同系列 WSV 模型" width="1200" height="506" loading="lazy" /><figcaption class="mfig-caption">FIG 06 // hoilai-ltd Hugging Face 组织页面，同时展示 Adhara2-0.3B 以及同系列 Adhara2-WSV-Pulsar-12B、Adhara2-WSV-Horizon-27B-Preview 与 StarLife-V1-WSV。来源：<a href="https://huggingface.co/hoilai-ltd" target="_blank" rel="noopener noreferrer">huggingface.co/hoilai-ltd</a>。</figcaption></figure>

---

## 结语

即使你短期内不会把 `363.37M` 参数的模型放上生产环境，**Adhara2-0.3B** 仍是一份极具参考价值的**安全持续学习蓝图**。它最可迁移的工程启发并非单一跑分，而是**写入准入闸门**、**零初始化微专家诞生（误差仅 `8.34e-6`）**与**以 `nats` 为单位的原子回滚（上限 `0.05`）**这组设计——这套机制实证上将脆弱的全骨干 SimPO（`0/5` 通过、`6.50 nats` 漂移）转化为 5 个随机种子皆 **`5/5` 通过、`−0.0007 nats` 负漂移**的微专家睡眠周期，并在千轮持续对话中达成 **`48/50` 次成功接受**。

<p class="mfig-source-note"><strong>原文与权威链接总整理：</strong> <a href="https://huggingface.co/hoilai-ltd/Adhara2-0.3B" target="_blank" rel="noopener noreferrer">hoilai-ltd/Adhara2-0.3B (Hugging Face)</a> · <a href="https://github.com/umr-xiaomai/Adhara2" target="_blank" rel="noopener noreferrer">umr-xiaomai/Adhara2 (GitHub)</a> · <a href="https://huggingface.co/hoilai-ltd" target="_blank" rel="noopener noreferrer">hoilai-ltd Organization</a> · <a href="https://www.hoilai.com/news/63" target="_blank" rel="noopener noreferrer">HoiLai Official Release Announcement (/news/63)</a>（EdgeOne 源站偶发 HTTP 522）· <a href="https://huggingface.co/hoilai-ltd/Adhara2-WSV-Pulsar-12B" target="_blank" rel="noopener noreferrer">Adhara2-WSV-Pulsar-12B</a> · <a href="https://huggingface.co/hoilai-ltd/Adhara2-WSV-Horizon-27B-Preview" target="_blank" rel="noopener noreferrer">Adhara2-WSV-Horizon-27B-Preview</a> · <a href="https://huggingface.co/hoilai-ltd/StarLife-V1-WSV" target="_blank" rel="noopener noreferrer">StarLife-V1-WSV</a></p>
