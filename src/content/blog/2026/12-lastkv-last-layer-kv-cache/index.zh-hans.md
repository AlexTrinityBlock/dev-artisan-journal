---
title: "LastKV：为什么只保留最后一层 KV Cache 就够了？六个反直觉的研究启发"
description: "深度解析 LastKV（COLM 2026 Workshop on Efficient Reasoning）：如何改从“深度维度”压缩 KV Cache 并逼近 1/L 内存比例、为何反而增加表达深度与梯度连通性，以及训练时间与 vLLM 部署的真实取舍。"
pubDate: 2026-12-27T06:30:00+01:00
category: "AI"
tags: ["KV Cache", "Transformers", "Long Context", "Efficiency", "Research"]
keywords: ["LastKV", "Last Layer Key-Value Cache is All You Need", "KV Cache 压缩", "深度冗余 Transformer", "跨深度递归", "分块递归注意力", "COLM 2026 Workshop on Efficient Reasoning", "Zefan Cai LastKV", "vLLM LastKV 8B GQA", "RULER 长上下文基准", "VJP 梯度流 Transformer", "SWA Hybrid KV Cache", "NVS PSNR Objaverse DL3DV", "VBench Wan 14B 1.3B", "Mamba-2 YOCO MoBA HySparse 对比"]
cardImage: "./cover.webp"
cardImageAlt: "LastKV 主题视觉图：已完成分块仅保留最后一层 Transformer KV Cache 并跨深度共享"
readTime: "12 分钟阅读"
featured: false
author: "Alex.Hsiao"
---

# LastKV：为什么只保留最后一层 KV Cache 就够了？六个反直觉的研究启发

标准 Transformer 在每一层都会独立保存一份 **Key-Value（KV）缓存（KV Cache）**。对于一个 $L$ 层、序列长度为 $T$、每个 token 的 KV 向量维度为 $d$ 的模型，长期 KV 内存会同时随序列长度与网络深度线性膨胀（$O(TLd)$）。过去大多数压缩研究都把刀挥向**“Token 维度”**——例如丢弃低注意力权重的历史 token，或是做低比特量化。**LastKV**（论文收录于 **COLM 2026** — *Conference on Language Modeling* 语言模型会议 — **Workshop on Efficient Reasoning**）则选择了一条截然不同的轴线：**深度（Depth）**。它把序列切成固定大小的**分块（Chunk，长度为 $C$）**，分块内维持标准并行因果注意力，一旦分块计算完成，就丢弃前面所有浅层的历史缓存，**只保留最后一层的 KV Cache**，供未来分块的所有层共同读取。

<p class="mfig-source-note"><strong>原文来源：</strong>论文论坛：<a href="https://openreview.net/forum?id=7EzHdJarRE" target="_blank" rel="noopener noreferrer">Last Layer Key-Value Cache is All You Need</a>（OpenReview, COLM 2026 Workshop on Efficient Reasoning） · 官方项目页：<a href="https://zefan-cai.github.io/LastKV.github.io/" target="_blank" rel="noopener noreferrer">LastKV Project Page</a> · 官方代码与 vLLM 后端：<a href="https://github.com/Zefan-Cai/LastKV" target="_blank" rel="noopener noreferrer">Zefan-Cai/LastKV (GitHub)</a>。</p>

这篇论文最有趣的地方，远不只是“KV 变小了”。当你把它的前向传播、反向梯度流、训练耗时、vLLM 实际内存布局，以及那些**不均匀的基准分数**摊开来看，会发现**六个相当反直觉的研究启发**——它们直接挑战了我们对长上下文压缩“省内存必然牺牲表达力”的既有直觉。

## 一条公式看懂 LastKV

LastKV 将长度 $T$ 的序列切分成多个大小为 $C$ 的分块（chunk）：

1. **分块内并行注意力（Intra-chunk parallel attention）：** 在当前处理的分块 $t$ 中，每一层仍使用自己的局部 KV 执行标准因果自注意力，完整保留分块内的并行训练与 prefill 效率。
2. **跨分块共享深层历史：** 对于更早的已完成分块（$1, \dots, t - 2$），所有层都改去读取**唯一一份共享的最后一层 KV Cache**，不再各自维护层专属历史。
3. **边界融合（Boundary blending，分块 $t - 1$）：** 针对紧邻前一个分块 $t - 1$，通过可学习的**逐头门控（per-head gate）**把该层局部 KV 与共享的最后一层 KV 加权混合（释放的 8B 实现中也包含针对传入深层 Value 的逐头缩放参数），用来平滑分块边界的表征跳变。

假设层数为 $L$、总长度为 $T$、分块大小为 $C$，在 KV 宽度相同、去重存储、且**不含**暂存缓冲区与训练激活值（activations）的前提下，**持久 KV 内存比例**为：

$$\frac{\text{Persistent KV}_{\text{LastKV}}}{\text{Persistent KV}_{\text{Transformer}}} = \frac{T + (L - 1)C}{LT} \xrightarrow{T \gg C} \frac{1}{L}$$

当 $C = T$ 时，比例等于 $1$，精确退回标准 Transformer。而在 **SWA Hybrid（滑动窗口注意力混合架构，每 3 层局部 SWA 搭配 1 层完整注意力）** 中，LastKV 支持两种模式：应用至 *all layers*（连 SWA 层在窗口 $W$ 内的历史也改读共享最后一层 KV），或是 *full layers only*（保留 SWA 层自己的窗口缓存）。

<figure class="mfig"><img src="/images/lastkv/fig01-architecture-ratio.svg" alt="LastKV 跨深度递归架构与持久 KV 比例公式 (T + (L-1)C)/(LT) 趋近 1/L 之示意图" width="920" height="420" loading="lazy" /><figcaption><strong>跨深度递归与持久 KV 缩放比例。</strong> 当前分块 $t$ 内维持并行因果注意力；更早的已完成分块仅对未来所有层暴露最后一层的 KV Cache。随着 $T/C$ 增长，持久 KV 逼近标准 Transformer 的 $1/L$（改绘自 LastKV 官方规格）。</figcaption></figure>

---

## 六个反直觉的研究启发

### 启发 1：深度冗余与 Token 冗余是正交的

主流的 KV 压缩技术——包含 token 驱逐（如保留高注意力权重 token 的 H2O，以及保留开头注意力汇聚点与近期窗口的 StreamingLLM）、稀疏块路由、或 INT4/FP8 量化——都假设冗余存在于 **Token 维度**或数值精度上。你不是丢掉某些旧 token，就是降低向量精度。

LastKV 则是**完整保留 100% 历史 token 的直接注意力寻址能力**，转而压缩**深度（Layer）维度**：它不在第 $1, 2, \dots, L$ 层各自存一份旧 token 快照，而是只留下经过 $L$ 层淬炼后的最后一层表征。这使它与 token 驱逐或量化完全**正交（orthogonal）**——理论上你仍可在单层共享缓存上再叠加量化或稀疏策略。

### 启发 2：压缩内存反而*增加*了表达深度

直觉上，砍掉缓存是一种有损妥协。但在 LastKV 中，强迫浅层读取过去分块的“最后一层 KV”，创造了**跨深度递归（Cross-depth recurrence）**：

$$\text{Chunk } 1 \xrightarrow{\text{Layers } 1 \to L} \text{KV}_L^{(1)} \xrightarrow{\text{供 Layers } 1 \dots L \text{ 读取}} \text{Chunk } 2 \xrightarrow{\text{Layers } 1 \to L} \text{KV}_L^{(2)} \longrightarrow \dots$$

在标准 Transformer 中，第 10,000 个 token 的第 1 层**只能**看到第 100 个 token 的第 1 层特征，架构上完全看不到模型曾在第 100 个 token 算出的深层推理结果。LastKV 则让未来分块的**每一层**都能直接访问历史分块的最深层表征。丢弃浅层历史缓存，反而让模型在时间轴上获得了额外的**有效深度**，同时保留分块内的并行计算优势。

### 启发 3：反向传播的意外发现（以及作者的克制提醒）

保留共享最后一层 KV 的计算图（computation graph），彻底改变了反向传播的结构。在 **VJP（Vector-Jacobian Product，向量-雅可比积）** 的反向梯度流中，较晚分块的 loss 可以直接穿透共享 KV，回传到更早分块的深层计算，再一路传回浅层。

根据官方项目页在随机初始化 6 层探测模型上的测量：

- 第 $\ell = 1$ 层的跨分块梯度连通路径从 **`0/35` 跃升至 `35/35`**。
- 第 $\ell = 3$ 层的跨分块梯度连通路径从 **`0/21` 跃升至 `21/21`**。
- 一旦将共享 KV **detach（截断梯度）**，这些路径数会立刻跌回 **`0`**。

<figure class="mfig"><img src="/images/lastkv/fig03-gradients.avif" alt="LastKV 官方跨分块反向梯度流路径与各层连通性热力图" width="1200" height="687" loading="lazy" /><figcaption><strong>递归与梯度流连通性。</strong> 在随机初始化的 6 层模型中，保留共享 KV 计算图让后期 loss 能触达前期深层计算。来源：<a href="https://zefan-cai.github.io/LastKV.github.io/" target="_blank" rel="noopener noreferrer">Official LastKV Project Page</a>（<code>assets/figures/gradients.webp</code>）。</figcaption></figure>

作者在此展现了很值得敬佩的学术克制：他们明确强调**“更广泛的梯度连通性，本身并不能证明优化一定更好”**。有路可走不代表梯度条件数更好或收敛更快，但它清楚解释了为何跨深度递归在动力学上与传统分层独立的注意力完全不同。

### 启发 4：物理 KV 变小 ≠ 训练时间免费午餐

看到“KV Cache 缩小 10 倍”，很容易误以为“训练也快 10 倍、总显存省 10 倍”。但官方在 **A100-SXM4-80GB** 上的实测直接打破这两个迷思：

- **物理 KV 节省不等于总 GPU 显存节省**：模型权重、优化器状态、激活值与暂存工作区都未计入 KV 数据。
- **稠密注意力本质上仍是 $O(T^2)$**。
- **训练时间反而上升**：在匹配的 LLM 与视频任务上，分块递归带来额外开销，且**分块大小 $C$ 直接决定这笔税金**——使用 **`1K` 小分块**会让训练变慢 **`2.11×`**，但放大到 **`8K` 分块**后，额外开销会大幅收敛到 **`1.08×`**。

<figure class="mfig"><img src="/images/lastkv/fig02-efficiency.avif" alt="LastKV 官方四格效率图：分块大小消融、训练时间、Prefill KV 与 Decode KV 内存对比" width="1200" height="318" loading="lazy" /><figcaption><strong>A100-SXM4-80GB 跨领域效率实测与分块大小消融。</strong> 较大分块能显著压低训练额外开销，同时维持 NVS（新视角合成，Novel View Synthesis）、Video 1.3B 与各尺寸 LLM 的大幅 KV 缩减。来源：<a href="https://zefan-cai.github.io/LastKV.github.io/" target="_blank" rel="noopener noreferrer">Official LastKV Project Page</a>（<code>assets/figures/efficiency.webp</code>）。</figcaption></figure>

以下为匹配负载、精度与 A100-SXM4-80GB 硬件的实测数据（LLM 于 32K 训练，并以 128K prefix + 4K chunk 测量推理；Decode KV 为额外生成 128 token 后之数值；1.5B 与 3B 训练时间以匹配随机初始化测量）：

| 负载（Workload） | 训练时间：Transformer (s/step) ↓ | 训练时间：LastKV (s/step) ↓ | Prefill KV：Transformer (GiB) ↓ | Prefill KV：LastKV (GiB) ↓ | Decode KV：Transformer (GiB) ↓ | Decode KV：LastKV (GiB) ↓ |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **NVS** | 1.99 | **1.89** | 0.375 | **0.047** | 0.375 | **0.047** |
| **Video 1.3B** | **13.65** | 15.08 | 11.247 | **1.982** | 12.854 | **2.035** |
| **LLM 760M** | **2.91** | 3.28 | 18.000 | **1.875** | 18.035 | **1.876** |
| **LLM 1.5B** | **4.31** | 4.89 | 25.000 | **2.562** | 25.049 | **2.564** |
| **LLM 3B** | **7.12** | 7.81 | 36.000 | **3.750** | 36.070 | **3.753** |

*注：粗体标示每组较低（较佳）数值。内存数据仅统计一次共享物理自注意力 KV 分配（含保留的局部缓冲区），不含权重与暂存工作区。*

### 启发 5：8B GQA 在 vLLM 部署的真实面貌（Paged KV 缩小 32 倍）

放进真实推理引擎会是什么样子？官方仓库为 **`ZefanCai/LastKV-LLM-8B-Base`**（32 层 **GQA，Grouped-Query Attention** 架构、8.03B 参数，提供 BF16 的 `main` / `8k-step-059904` 与 `256k-step-001209` 两个 revision，分块大小 $C = 1{,}024$）提供了专用的 **vLLM 0.25**（高吞吐量开源 LLM 推理引擎）后端（`vllm/`）。

实际显存会拆成两块：

1. **每条序列固定的双分块环形缓冲区（2-chunk ring buffer）：** 在 8B 模型上，每个并发序列槽位会预先保留 **`256 MiB`** 的逐层 K/V 环形缓冲区，因此 `--max-num-seqs` 会决定固定的显存预留量（例如 32 条序列即固定占用 8 GiB）。
2. **分页式最后一层历史池（Paged KV blocks）：** 更早的已完成分块在 vLLM 的 16-token paged blocks 中**只存最后一层的 K/V**，每 token 仅 **`4 KiB`**；同形状标准 Transformer 则需 **`128 KiB/token`**——**每 token 分页 KV 缩小整整 32 倍**。

`vllm/README.md` 也诚实揭露了一项 H100（SM90）上的**数值误差提醒**：相较 `llm/` 的 Transformers 参考实现，在 1.5K 与 5K prompt 下，`--eager` 参考路径与默认 32 条序列的快速路径（`RMARIN_FAST=1`，含 FlashAttention 3、fused norm、CUDA graphs），平均 $|\Delta\text{logprob}|$ 约 **`0.004–0.007`**，top-1 一致率 **`99.3–99.7%`**；但当拉高至 `--max-num-seqs 64` 时，5K prompt 的平均误差升至 **`0.011`**（top-1 **`99.2%`**），且**官方明确注明原因尚未查明**。

### 启发 6：收益并不均匀——哪里暴冲、哪里持平

LastKV **不是**每个指标都全面碾压，细看数字反而更能看清它到底擅长什么：

- **124M 与 760M 的反转现象：** 在 124M 规模，LastKV 的 **Tail loss**（30K+ 后段验证损失）其实略*差*于 Transformer（`3.1067` vs `3.0869`），但 **RULER** 长上下文检索平均却跳升 **`+3.53` 个百分点**（`16.52% → 20.05%`）；到了 760M 则反过来，Tail loss 变*更好*（`2.556` vs `2.598`），RULER 则几乎持平（`34.3%` vs `34.2%`）。
- **状态追踪与关联回忆大爆发：** 在 2K 上下文的合成状态追踪任务中，**Multi-Query Associative Recall** 从 **`68.4%` 直冲 `100.0%`**，**Mode Switch** 也从 **`78.8%` 跃升至 `92.6%`**。

---

## 四大领域完整基准结果

### 1. 长上下文语言模型（32K Context）

于 32K 上下文预训练；**Tail loss** 衡量 30K+ 区段损失，**RULER** 为 4K、8K、16K、32K 四个长度之平均准确率（%）。节录自官方项目页：

| 模型 | 124M Tail Loss ↓ | 124M RULER (%) ↑ | 760M Tail Loss ↓ | 760M RULER (%) ↑ |
| :--- | :---: | :---: | :---: | :---: |
| Transformer | 3.0869 | 16.52 | 2.598 | 34.2 |
| Mamba-2 | 3.085 | 13.0 | 2.586 | 23.5 |
| Kimi Delta Attention | **3.057** | 12.1 | 2.571 | 22.8 |
| MoBA | 3.0872 | 14.70 | 2.563 | 34.2 |
| LaCT | 3.123 | 8.5 | 2.579 | 23.2 |
| YOCO | 3.0672 | 15.14 | 2.575 | 26.4 |
| HySparse | 3.0835 | 18.74 | 2.636 | 30.2 |
| **LastKV** | 3.1067 | **20.05** | **2.556** | **34.3** |

<figure class="mfig"><img src="/images/lastkv/fig04-language-loss.avif" alt="LastKV 官方 32K 序列各位置验证损失曲线（对数位置轴）" width="1200" height="340" loading="lazy" /><figcaption><strong>32K 序列的逐 Token 验证损失。</strong> 横轴采用对数刻度且省略 2K 以下位置，越低越好。来源：<a href="https://zefan-cai.github.io/LastKV.github.io/" target="_blank" rel="noopener noreferrer">Official LastKV Project Page</a>（<code>assets/figures/language-loss.webp</code>）。</figcaption></figure>

### 2. 状态追踪与记忆保持（2K Context，7 大任务家族）

在论文完整对比中，LastKV 于 7 项合成任务家族中的 5 项拿下最佳或并列最佳。以下为 2K 上下文之配对 token 准确率（%）：

| 任务（Task） | Transformer (%) ↑ | LastKV (%) ↑ | 差值 (pp) |
| :--- | :---: | :---: | :---: |
| Fixed finite-state automaton（固定有限状态机） | 40.7 | **43.2** | +2.5 |
| Mode switch（模式切换） | 78.8 | **92.6** | **+13.8** |
| Generalized modular sum（广义模数累加） | 11.4 | **21.3** | +9.9 |
| Group word（群字运算） | 25.3 | **27.6** | +2.3 |
| Permutation composition（置换复合） | 57.7 | **59.8** | +2.1 |
| Multi-query associative recall（多查询关联回忆） | 68.4 | **100.0** | **+31.6** |
| Selective copy（选择性复制） | 99.9 | **100.0** | +0.1 |

### 3. 新视角合成（NVS, Novel View Synthesis）

以**峰值信噪比（PSNR，单位：分贝 dB）**衡量重建质量，越高越好：

| 模型 | Objaverse PSNR (dB) ↑ | DL3DV PSNR (dB) ↑ |
| :--- | :---: | :---: |
| Transformer | 25.36 | 17.41 |
| DeltaNet | 23.94 | 15.82 |
| Gated DeltaNet | 24.32 | 16.05 |
| LaCT | 23.99 | 16.14 |
| **LastKV** | **25.94†** | **17.80** |

*注意（`†`）：Objaverse 上的 LastKV 分数（`25.94 dB`）来自训练过程中记录的**随机视角抽样评估**；其余所有 NVS 结果均为固定视角完整测试集评估。*

<figure class="mfig"><img src="/images/lastkv/fig05-nvs.avif" alt="LastKV 官方 NVS 重建 PSNR 随观测视角数量增长曲线" width="1200" height="408" loading="lazy" /><figcaption><strong>随观测视角增加的重建质量（PSNR）。</strong> 越高越好。Objaverse 的 LastKV 曲线使用训练期间随机视角抽样记录。来源：<a href="https://zefan-cai.github.io/LastKV.github.io/" target="_blank" rel="noopener noreferrer">Official LastKV Project Page</a>（<code>assets/figures/nvs.webp</code>）。</figcaption></figure>

### 4. 自回归视频生成（VBench）

对 Wan 系列因果文生视频模型进行 teacher-forced 微调后，以 **VBench** 评测 **4,730 段生成视频**（946 个 prompt × 5 次抽样）：

| 模型 | Quality (%) ↑ | Semantic (%) ↑ | Total (%) ↑ |
| :--- | :---: | :---: | :---: |
| Transformer 1.3B | 83.1 | 76.5 | 81.8 |
| **LastKV 1.3B** | **83.5** | **78.0** | **82.4** |
| Transformer 14B | 82.2 | 72.7 | 80.3 |
| **LastKV 14B** | **83.0** | **76.4** | **81.6** |

可以看到 14B 规模下 **Semantic（语义一致性）** 进步幅度明显大于 Quality（`72.7 → 76.4`，`+3.7 pp`），呼应了将深层历史反馈给所有层能改善指令遵循与长程连贯性的观点。

---

## 限制与工程实务提醒

1. **无法直接塞进原厂 Llama / Transformers `DynamicCache`：** 权重依赖分块递归、逐头边界融合与深层 Value 缩放，需使用官方 `llm/` 或 `vllm/` 自定义实现。
2. **分块太小会拖慢训练：** 选用分块大小 $C$ 时必须权衡——`1K` 分块训练慢 `2.11×`，`8K` 分块能压回 `1.08×`，但代价是保留较大的局部缓冲区 $(L - 1)C$。
3. **正视评估条件差异：** 124M Tail loss 略退步、760M RULER 几乎持平、Objaverse 随机视角评估注记（`†`），以及 vLLM `--max-num-seqs 64` 原因未明的数值偏移（平均 $|\Delta\text{logprob}|$ `0.011`），都提醒我们别把它神话成无条件全面取代。
4. **注意力 FLOPs 仍是 $O(T^2)$：** LastKV 解决的是历史 KV *容量*（并带来跨深度递归），并未消除稠密注意力的平方计算复杂度。

---

## 术语与缩写对照表（Glossary）

| 术语／缩写 | 定义与在本文中的角色 |
| :--- | :--- |
| **KV Cache** | 键值缓存，储存历史 token 的 Key 与 Value 张量，避免自回归解码重复计算。 |
| **LastKV** | *Last Layer Key-Value Cache is All You Need*，让所有层共享已完成分块的最后一层 KV Cache。 |
| **Chunk ($C$)** | 每次递归步骤中并行处理的连续 token 区块大小（如释放的 8B 模型为 $C = 1{,}024$，A100 128K 测量为 $C = 4{,}096$）。 |
| **Cross-depth recurrence（跨深度递归）** | 前一分块最深层（第 $L$ 层）的 KV 状态反馈至后续分块的*所有*层（包含浅层）。 |
| **Per-head gate / blending（逐头门控融合）** | 可学习的逐头参数，用来混合紧邻前一分块（$t - 1$）的局部 KV 与共享最后一层 KV，平滑边界跳变。 |
| **SWA Hybrid** | 滑动窗口注意力混合架构，例如每 3 层局部窗口 $W$ 的 SWA 层搭配 1 层完整注意力层。 |
| **GQA** | Grouped-Query Attention（分组查询注意力），多个 Query 头共享较少组的 K/V 头以缩小缓存。 |
| **RULER** | 长上下文检索与推理基准，此处报告 4K、8K、16K、32K 四长度平均准确率。 |
| **VJP** | Vector-Jacobian Product（向量-雅可比积），反向传播自动微分的核心运算。 |
| **Tail loss** | 针对长序列后段（32K 基准中的 30K+ 区段）所计算的交叉熵验证损失。 |
| **NVS** | Novel View Synthesis（新视角合成），根据已知视角图像与相机姿态生成未见视角。 |
| **PSNR** | Peak Signal-to-Noise Ratio（峰值信噪比，dB），衡量重建图像质量，越高越好。 |
| **VBench** | 视频生成综合评测基准，包含 Quality、Semantic 与 Total 分数。 |
| **EMA** | Exponential Moving Average（指数移动平均），视频／扩散模型推理常用的平滑权重。 |
| **MiB / KiB / GiB** | 二进制内存单位（1,024 进位）：$1\text{ KiB} = 1{,}024\text{ B}$，$1\text{ MiB} = 1{,}024\text{ KiB}$，$1\text{ GiB} = 1{,}024\text{ MiB}$。 |
| **YOCO** | *You Only Cache Once*，只计算一次 KV 缓存并供上层交叉注意力重用的解码器架构。 |
| **MoBA** | *Mixture of Block Attention*，动态将 query 路由至相关 KV 区块的稀疏注意力基线。 |
| **Mamba-2** | 以状态空间模型（**SSM**，采用状态空间对偶 SSD 架构）取代 softmax 注意力的线性时间序列架构。 |
| **DeltaNet** | 应用 delta rule 更新快速权重关联记忆的线性注意力架构（含 Gated DeltaNet、Kimi Delta Attention 变体）。 |
| **LaCT** | *Large Chunk Test-Time Training*，在测试期间以大分块更新快速权重的基线方法。 |
| **HySparse** | 本研究一同对比的混合稀疏注意力长上下文基线。 |

---

<p class="mfig-source-note"><strong>已验证原文链接与透明声明：</strong>OpenReview 论文页：<a href="https://openreview.net/forum?id=7EzHdJarRE" target="_blank" rel="noopener noreferrer">Last Layer Key-Value Cache is All You Need</a> · 官方项目页：<a href="https://zefan-cai.github.io/LastKV.github.io/" target="_blank" rel="noopener noreferrer">zefan-cai.github.io/LastKV.github.io</a> · 官方 BibTeX：<a href="https://zefan-cai.github.io/LastKV.github.io/citation.bib" target="_blank" rel="noopener noreferrer">citation.bib</a> · GitHub 代码库：<a href="https://github.com/Zefan-Cai/LastKV" target="_blank" rel="noopener noreferrer">Zefan-Cai/LastKV</a> · Hugging Face 合集：<a href="https://huggingface.co/collections/ZefanCai/lastkv" target="_blank" rel="noopener noreferrer">ZefanCai/lastkv</a> · 公开 8B 权重：<a href="https://huggingface.co/ZefanCai/LastKV-LLM-8B-Base" target="_blank" rel="noopener noreferrer">ZefanCai/LastKV-LLM-8B-Base</a>（仓库另提及 Wan 视频权重 <code>ZefanCai/LastKV-Wan-1.3B</code> 与 <code>ZefanCai/LastKV-Wan-14B</code>）。<em>透明声明：</em>因 OpenReview API／论坛页面位于验证闸道后方，本文所有架构细节、基准表格、部署数据与限制皆直接核对自作者官方项目页、BibTeX、GitHub 代码库（<code>README.md</code>、<code>llm/README.md</code>、<code>vllm/README.md</code>）与官方图表，未直接访问 OpenReview 审稿人评论。</p>
