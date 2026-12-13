---
title: "MFlashKV：LLM 模型与分布式 NVMe 存储协同设计，实现 HBM 级速度的稀疏注意力推理"
description: "深度解析 MFlashKV：通过 2 层前置 MoE 前瞻选择、4× Softmax Pool FP4 索引压缩、4 KiB 页对齐共享 KV、全局精确 LRU 缓存与 GPU 主导 RDMA-NVMe 异步 I/O，在 3T 参数 MiniMax-M4 上实现 HBM 级稀疏注意力推理。"
pubDate: 2026-12-07T13:27:01+01:00
category: "AI Research"
tags: ["MFlashKV", "Sparse Attention", "KV Cache", "NVMe SSD", "RDMA", "MiniMax M4", "LLM Inference"]
keywords: ["MFlashKV", "KV Cache", "稀疏注意力", "LLM 推理优化", "NVMe SSD 卸载", "GPU RDMA", "MiniMax M4", "FP4 索引压缩", "AI 系统工程师", "推理基础设施"]
featured: false
author: "Alex Trinity"
readTime: "15 min read"
cardImage: "./cover.webp"
cardImageAlt: "收录 MiniMax 官方标志、MFlashKV HBM-SSD 架构预览与推理加速指标的编辑封面"
---

随着大语言模型（LLM）从单轮问答迈向长程多轮智能体（Multi-Turn Agentic Workflows），推理系统的核心瓶颈已从算力转向 **KV 缓存的容量与跨节点访问延迟**。在推理、工具调用与追加预填充（Append Prefill）的循环往复中，单个智能体会话往往会累积数十万乃至上百万 Token 的上下文；尽管块稀疏注意力（Block Sparse Attention）在每一步仅读取固定数量的 Top-$k$ 历史块，但受限于每一步动态变化的检索需求，系统仍必须完整保留全量历史 KV。

在 MiniMax 的生产级 DeepSWE 编程智能体轨迹中，单个会话的中位 KV 占用达到 **`5.48 GB`**；按利特尔法则（Little's Law）估算，一个双节点服务单元需要同时承载 `1,700–4,000` 个因等待工具调用而挂起的会话，总 KV 需求高达 **`9.4–21.9 TB`**——相当于单台服务器 `4 TB` 主机 DRAM 上限的 **`2.4–5.5×`**。继续堆叠每 GB 成本高达 **`$10–34/GB`**（比 SSD 的 **`$1.25/GB`** 昂贵约 **`22×`**）的主机 DRAM 不仅难以扩展，更远低于 **`$220/GB`** 的 GPU HBM 之外的性价比平衡点。

为了打破这一困局，MiniMax 提出了 **MFlashKV**——一套面向高性能稀疏注意力推理的 **LLM 模型与分布式 NVMe 存储基础设施协同设计方案**，直接基于 **HBM–SSD 两级存储层次**提供 PB 级 KV 容量与 HBM 级推理速度，并正式开源了跨平台底层 I/O 引擎。

<p class="mfig-source-note"><strong>原始来源：</strong>本文技术细节、实验数据与系统实现均整理自 MiniMax 官方技术论文 <a href="https://github.com/MiniMax-AI/MFlashKV/blob/main/docs/MFlashKV-MiniMax.pdf" target="_blank" rel="noopener noreferrer">MFlashKV: LLM Model and Storage Infrastructure Co-Design for High-Performance Sparse Attention Serving</a> 及开源仓库 <a href="https://github.com/MiniMax-AI/MFlashKV" target="_blank" rel="noopener noreferrer">MiniMax-AI/MFlashKV</a>。</p>

<figure class="mfig-frame">
<img src="/images/mflashkv/fig01-design-comparison.avif" alt="不同稀疏注意力推理方案在单 Token 速度与 KV 存储容量及放置位置上的对比" loading="eager" decoding="async" />
<figcaption>图 1：All-HBM、HiSparse/ECHO（主机 DRAM）、Janus（本地 SSD）与 MFlashKV（分布式 SSD 池）在单 Token 生成速度与 KV 容量扩展性上的对比（来源：MFlashKV 论文 Figure 1）。</figcaption>
</figure>

---

## 1. 为什么“黑盒卸载”在分布式 SSD 上行不通？

现有的稀疏注意力卸载系统（如基于主机 DRAM 的 HiSparse/ECHO，或基于本地 SSD 的 SolidAttention/Janus）大多将模型视为不可修改的“黑盒”。然而，在生产级 3 万亿（3T）参数模型 **MiniMax-M4**（68 层、16 路数据并行注意力 + 专家并行 MoE、4 节点共 32 块低延迟 NVMe SSD 组成 RoCEv2 分布式存储池）的实测中，黑盒卸载暴露出三个根本性矛盾：

### 观察 1：分布式 SSD 放大了小随机读延迟与处理器开销

跨节点访问分布式 SSD 池能够解耦计算与存储容量，但每一次 4 KiB 读请求都会引入一次网络往返，使 P50 延迟从本地 `fio` QD1 的 **`32.3 µs`** 翻倍至 RoCEv2 远端的 **`65.6 µs`**（P99 从 `37.1 µs` 增至 `82.4 µs`）。更棘手的是稀疏注意力的离散访问特征：

- **严重的读放大**：如果每个稀疏 KV 条目仅 `256 B`（每 Token），而 SSD 最小读取粒度为 `4 KiB` 页，单次随机读会造成高达 **`93.8%`** 的字节浪费。
- **串行与批量的天壤之别**：逐个串行读取 16 个 4 KiB 块在 P50 下需要 **`802.1 µs`**，几乎与整个解码层耗时（`812 µs`）相当；而以单批次发出 64 个块仅需 **`137.0 µs`**（P99 `155.7 µs`），单块均摊延迟从 `50.1 µs` 降至 **`2.1 µs`**。
- **CPU 瓶颈与传统 GPU 轮询缺陷**：在 8 块本地 SSD 上，`fio` 4 KiB 随机读（带中断合并）在每盘 4 个作业时即饱和于 **`20.6 MIOPS`**；继续增至每盘 8 个作业，CPU 消耗从 `27.8` 飙升至 **`42.4`** 个等效核心却毫无吞吐增益。相比之下，GPU 直接发起的 4 KiB 随机读单作业/盘即可达到 **`28.2 MIOPS`**（接近线性扩展，与 128 KiB 顺序读持平）。但类似 BaM 的同步锁步模型会让 GPU 线程持续空转轮询完成队列（CQ），在远端 SSD 的高延迟下白白占用宝贵的 GPU 算力。

### 观察 2：索引器（Indexer）成为新的计算与 HBM 容量瓶颈

尽管稀疏注意力将下游计算量从 $O(L^2)$ 降至 $O(Lk)$，但负责筛选 Top-$k$ 块的索引器仍需对全部历史序列打分（$O(L^2)$）。在 1M 上下文下：

- **算力占比失控**：解码阶段，索引器在单层耗时（排除 SSD I/O）中的占比从 Batch Size 2 时的 **`16%`** 暴涨至 Batch Size 64 的 **`56%`** 和 Batch Size 128 的 **`63%`**；16K 追加预填充在 64K 至 1M 间也呈相同趋势（从 **`17%`** 升至 **`66%`**），完全无法藏进前序计算窗口。
- **HBM 空间被索引吞噬**：即便将原生 FP16 索引键（256 B/Token/层）量化为未池化 FP4（含缩放因子共 72 B/Token/层），一旦主 KV 卸载到 SSD 而 HBM 仅保留 16K 工作集（每请求 `0.27 GiB`），索引键仍会随上下文线性膨胀（64K 时 `0.30 GiB`，1M 时高达 `4.78 GiB`），占据每请求 HBM KV 占用量的 **`53%–95%`**。
- **朴素池化导致精度崩塌**：若直接套用类似 Qwen3.8-Flash-Next 的 `4×` 均匀平均池化（`4× AvgPool`）压缩索引键而不做训练适配，会稀释关键 Token 信号，导致 MiniMax-M4 在 RULER-32K 多键检索（MK）上的准确率从 **`81.8%`** 暴跌至 **`28.2%`**。

### 观察 3：无训练前瞻在“纠偏延迟”与“精度损失”间进退两难

如果将未适配模型的索引器直接前移（如 Janus 方案）：使用第 $\ell-1$ 层注意力前状态（1-A）、第 $\ell-2$ 层 MoE 前状态（2-M）或第 $\ell-2$ 层注意力前状态（2-A），在 MiniMax-M4 的中位层会分别漏选 **`12.4%`**、**`16.0%`** 和 **`18.0%`** 的实际目标块，最差层漏选率高达 **`47–54%`**。若不经纠偏直接消费，RULER-32K MK 准确率会从 `81.8%` 降至 `74.8%`、`70.2%` 和 `70.0%`；若在目标层重算并做关键路径纠偏读，预取收益又会被完全吞噬。

不过团队也发现了一个关键契机：**在目标层归一化下，早期隐状态与目标层输入仍保持 `0.85–0.90+` 的高余弦相似度**。这意味着只要将“选择时机”与“索引压缩”纳入模型协同训练，模型完全有能力直接从早期层产出最终且准确的读取集合。

---

## 2. MFlashKV 整体架构与 1.5 层时间预算

MFlashKV 彻底移除了主机 DRAM KV 层，仅由 **Serving GPU HBM** 与 **分布式 NVMe SSD 池**构成两级存储架构：

- **GPU HBM**：常驻模型权重、运行时缓冲区、活跃会话的**全量压缩 FP4 索引键**、固定的 Sink/Local KV 块，以及一个由所有卸载层和请求共享的**全局精确 LRU 缓存池**。
- **分布式 SSD 池**：以 4 KiB 为单位跨节点、跨 SSD 条带化（Striping）存储完整 KV 历史，通过统一的单边 RDMA（本地 SSD 走 RNIC 回环）直接访问，存储端 CPU 仅负责初始化注册，数据路径完全零 CPU 干预。

<figure class="mfig-frame">
<img src="/images/mflashkv/fig02-architecture-read-path.avif" alt="MFlashKV 整体架构与单层 KV 读取路径" loading="lazy" decoding="async" />
<figcaption>图 2：MFlashKV 整体架构与第 ℓ 层的 8 步异步 KV 读取流水线（来源：MFlashKV 论文 Figure 6）。</figcaption>
</figure>

在解码阶段，MFlashKV 利用 **2 层前置 MoE 前瞻（2-layer pre-MoE lookahead）**，在第 $\ell-2$ 层的 MoE 前残差状态 $x^{\text{pre}}_{\ell-2}$ 就绪时即触发第 $\ell$ 层的索引计算。此时主干路径还需依次执行第 $\ell-2$ 层的 MoE 块与完整的第 $\ell-1$ 层，从而为第 $\ell$ 层的索引选择与远程 KV 读取打开了一个高达 **1.5 层**的时间预算 $A_\ell$：

$$A_\ell = T^{\text{MoE}}_{\ell-2} + T^{\text{layer}}_{\ell-1}$$

其中选块与缓存规划耗时 $T^{\text{sel}}_\ell$（图 2 步骤 ❶–❸）和 SSD 读取完成耗时 $T^{\text{fetch}}_\ell$（步骤 ❹–❼）只要满足以下充分条件，第 $\ell$ 层的稀疏注意力（步骤 ❽）便能实现零等待执行：

$$T^{\text{sel}}_\ell \le T^{\text{MoE}}_{\ell-2}, \quad T^{\text{fetch}}_\ell \le T^{\text{layer}}_{\ell-1}$$

具体而言，第 0–1 层因没有前置两层，索引基于自身输入且 KV 常驻 HBM；第 2–5 层从 MiniMax-M4 的前 4 个稠密层提取前瞻状态；第 2 层起的所有 66 个稀疏层均由 SSD 卸载服务。

---

## 3. 模型–存储协同设计：前瞻选择、Softmax Pool 与页对齐 KV

为了将选块和读取稳稳装进上述两个窗口，MFlashKV 在模型注意力与表示层做了三项深度协同设计。

### 3.1 2 层前置 MoE 前瞻与两阶段继续训练

对于第 $\ell$ 层（$\ell \ge 2$），MFlashKV 将第 $\ell-2$ 层的注意力后、MoE 前残差状态通过停止梯度算子 $\text{sg}(x^{\text{pre}}_{\ell-2})$ 路由至第 $\ell$ 层的索引分支（Index Branch），经该层共享的注意力输入 RMSNorm 与索引投影生成查询 $q^{\text{idx}}_\ell$ 和键 $k^{\text{idx}}_\ell$（$H_I = 16$ 个查询头、$1$ 个共享键头、$d_{\text{idx}} = 128$），并通过无 `exp` 的最大点积相似度选出 Top-$k$（$k = 128$）个 16-Token 块 ID 集合 $\mathcal{I}_\ell$。

选择第 $\ell-2$ 层的 MoE 前状态（2-M）具有精妙的工程考量：在专家并行（EP）部署下，MoE 块包含大量 GPU 间的 All-to-All 通信间隙，计算单元原本处于空闲状态，索引器在旁路流上运行正好填满这一通信空档，同时把完整的第 $\ell-1$ 层留给跨节点 KV 读取。

**无需从头重训**：团队直接基于中间检查点进行两阶段平滑切换（保持原有优化器状态与学习率调度不变）：
1. **阶段一（启用 2-M 前瞻）**：通过梯度隔离（仅更新索引分支，不扰动主干与共享 RMSNorm 权重）及训练期 KL 散度对齐，RULER-32K MK 保持 `100.0%` 饱和，RULER-128K MK 仅微降后迅速恢复至 **`99.8%`**（切换前 `98.0%`、切换初始 `97.6%`）。
2. **阶段二（启用 4× Softmax Pool）**：在约 **`420B`** Token 的继续训练后，RULER-256K（`79.5% -> 76.8% -> 79.9%`）、RULER-512K（`78.5% -> 70.2% -> 78.2%`）及 LongBio-512K（`71.7% -> 64.6% -> 72.1%`）全部追平或超越切换前水平。在后续相同配方的 SFT 微调后，MFlashKV 在 AIME（`88.52%` vs 基线 `87.39%`）和 MMMU-Pro（`73.37%` vs `73.86%`）上保持持平，在长达 `294K / 440K`（P50/P95）上下文的 **DeepSWE** 基准上更以 **`43.48%`** 显著超越基线和纯前瞻版本的 **`40.22%`**（提升 `3.26` 个百分点）。

### 3.2 `4× Softmax Pool` + FP4 索引压缩（`14.2×` 缩减）

<figure class="mfig-frame">
<img src="/images/mflashkv/fig03-block-softmax-pool.avif" alt="读取路径上的 16-Token 块：4 倍 Softmax Pool FP4 索引压缩与 4 KiB 页对齐共享 FP8 KV" loading="lazy" decoding="async" />
<figcaption>图 3：单 16-Token 块在读取路径上的表示协同：上层为常驻 HBM 的 4× Softmax Pool FP4 压缩索引（4,096 B → 288 B），下层为按 4 KiB 页对齐的共享 FP8 KV（来源：MFlashKV 论文 Figure 9）。</figcaption>
</figure>

为避免 `4× AvgPool` 稀释高分键，MFlashKV 为每层引入一个可学习探针 $\hat{q}_\ell \in \mathbb{R}^{128}$（离线初始化为校准集索引查询的均值），对每 4 个连续索引键构成的非重叠窗口 $i$ 执行局部点积 Softmax 加权聚合：

$$\bar{k}_i = \sum_{j=0}^{3} w_{ij} k_{4i+j}, \quad w_{ij} = \text{softmax}_j\!\left(\frac{\hat{q}_\ell k_{4i+j}^\top}{\sqrt{d_{\text{idx}}}}\right)$$

每个 16-Token 块恰好生成 4 个池化键，既严格对齐块边界，又将索引扫描长度与键数量压缩为 **`1/4`**。再配合 FP4 量化（每个池化键含缩放因子共 `72 B`，均摊至每 Token 每层仅 **`18 B`**），单个 16-Token 块的索引存储空间从 FP16 的 **`4,096 B`** 锐减至 **`288 B`**（总体压缩 **`14.2×`**，相对未池化 FP4 压缩 **`4×`**）。训练时通过窗口级 KL 蒸馏（局部块排除以保持因果性）联合优化探针与索引分支。

### 3.3 4 KiB 页对齐的共享 KV MQA（1 个缺失块 = 1 次 SSD 页读）

在主干 KV 侧，MiniMax-M4 采用 **Shared-KV MQA** 架构：全部 `128` 个查询头共享单个 `256` 维存储向量/Token，其中前 `64` 维施加 RoPE 旋转位置编码作为 Key，后 `192` 维无旋转维度直接作为 Value 复用，无需单独存储 Value 或执行逆旋转。

采用 FP8 存储时，一个 16-Token 块的体积恰好为：

$$16 \times 256\text{ B} = 4,096\text{ B} = 4\text{ KiB}$$

这一尺寸让**模型稀疏块粒度、HBM 缓存槽位与 NVMe SSD 物理页**实现完美 1:1 对齐：每个缺失块严格对应一次 4 KiB SSD 读取，彻底消除亚页读放大浪费；同时在执行稀疏注意力算子时，全部 128 个查询头在片上内存中共享复用加载进来的每一个块，兼顾了访存效率与计算密度。

---

## 4. 全局精确 LRU 缓存规划器与 Prefill 尾段预热

在 1.5 层时间窗口内，实际读取窗口 $T^{\text{layer}}_{\ell-1}$ 不随上下文长度变化，因此必须严格控制每个批次的缓存未命中数（Miss Count），特别是避免“最差层”因集中未命中而拖慢整批解码。

### 4.1 跨请求、跨层的单一全局精确 LRU 池

基于对 1,533 条生产解码轨迹（64K–512K+ 上下文）的回放分析，MiniMax 发现：
- **工作集高度局部且慢变**：8 个投机解码查询 Token（每 Token 选 128 块）虽然产生 1,024 次选块，但去重后平均仅落在 **`294–311`** 个不同块上，且下一步会重复选中约三分之二的块。
- **跨层与跨请求极度不均**：若采用独立分区，在配额 $Q = 32\text{K}$ Token/请求/层下，最差层（如 L5–L8 与 L64）的未命中率是平均层的 2 倍、最冷层的 6 倍；同时短请求会闲置大量槽位，长请求却在频繁抖动。

MFlashKV 将解码 GPU 扣除权重、缓冲区、压缩索引和 0–1 层 KV 后的全部剩余 HBM 统一划归为**单一全局精确 LRU 池（Global Exact-LRU Pool）**，无任何固定分区。为避免百万级槽位的链表指针追逐，规划器将槽位组织为按“冷到热”排列的 **256-slot 描述符列表**，并通过 **Resolve（跨投机 Token 与共享前缀去重）→ Access（命中移至热端、未命中从冷端并行分配槽位）→ Emit（生成块表与按目标 SSD 归类的 Miss 列表）** 三个 GPU 并行阶段完成单层规划。利用历史代际计数器（Generation Counter），释放会话历史只需递增计数器即可在 $O(1)$ 内使旧块失效。

在 64 并发混合长度请求回放中（$Q = 32\text{K}$）：
- **全局精确 LRU** 将最差层命中率从隔离分区的 **`85.2%`** 提升至 **`89.3%`**（整体均值达 `93.8%`，接近无限缓存的 `95.2%`）；
- 全批次最繁忙层的单步读取量平均降至 `3.1K` 块（P99 `4.3K`），比隔离分区减少 **`30%`**，甚至优于翻倍 HBM 下的隔离分区；
- 极佳的容量弹性：将配额 $Q$ 从 `64K` 缩减至 `12K`（压缩逾 `5×`），单步耗时最多仅增加 **`1.7%`**。

### 4.2 Prefill 尾段最佳实践预热（Best-Effort Tail Warm-up）

新请求从 Prefill 节点迁移至 Decode 节点时面临严重的“冷启动”问题：第一步解码会全部未命中，读取量高达稳态的 **`12×`**，拉低整个短轮次对话的平均命中率（仅 `81.6%` vs 稳态 `91.5%`）。

MFlashKV 利用 Prefill 本身就将完整历史驻留在 HBM 的特点，记录 Prefill 阶段最后 $\min(L_{\text{ext}}, 512)$ 个新计算 Token 选中的 Top-$k$ 块并集（通过 `atomicMax` 追踪最新选中位置，每层上限 `2,048` 块即 `8 MiB`，68 层共 `512–544 MiB`），在请求加入解码批之前通过 GPU-to-GPU RDMA 直接写入解码池冷端借出的槽位中。

这一“随手预热”策略几乎不增加前缀缓存的额外存储开销，却将首步解码命中率从 `0%` 一举推高至 **`84%`**（第 2 步达 `90%`），使整轮请求的平均命中率从 **`81.6%`** 跃升至 **`90.5%`**，并将解码期 SSD 读取总量削减 **`25%`**。

---

## 5. GPU 主导的跨节点 RDMA-NVMe 异步 I/O 引擎

当规划器输出每层的 4 KiB Miss 列表后，MFlashKV 的 I/O 引擎需要在不占用 CPU 核、不阻塞设备执行图（Device Execution Graph）、且不与第 $\ell-1$ 层争夺 GPU 算力的前提下完成跨节点读取。

<figure class="mfig-frame">
<img src="/images/mflashkv/fig04-async-rdma-nvme.avif" alt="服务 GPU 与远端 SSD 之间的异步 RDMA-NVMe I/O 流程：issue 与 finish 双阶段内核" loading="lazy" decoding="async" />
<figcaption>图 4：服务 GPU 与远端 SSD 之间的异步 I/O 流程。<code>issue</code> 内核通过单条有序 RDMA 链提交 NVMe 命令并敲响 SQ 门铃后立即释放 GPU；<code>finish</code> 内核在注意力消费前批量取回 CQE 与 4 KiB KV 页（来源：MFlashKV 论文 Figure 12）。</figcaption>
</figure>

### 无 CPU 旁路、两阶段分离的 `issue` / `finish` 协议

存储侧内核模块为每对 NVMe 队列（SQ/CQ）暴露五个 RDMA 区域：SQ、CQ、4 KiB 对齐的暂存缓冲区（Staging Buffer，深度 256 仅需 `1 MiB` 负载 + `20 KiB` 队列），以及各占 4 字节的 SQ-tail 与 CQ-head 门铃寄存器。整个数据路径完全绕过双方 CPU：

1. **`issue` 阶段（有序链式提交）**：GPU 线程按目标 SSD 队列分组构建 64 字节 NVMe 读命令，随后发送一条**单链有序 RDMA 工作请求**——向远端 SQ 写入命令、执行 8 字节 SQ 读回、再通过 fenced 写敲响 SQ-tail 门铃（通过读回与内存屏障保证 SQ 可见性先于门铃）。链式提交将 `issue` 耗时从基线的 `55.26 µs` 压缩至 **`16.22 µs`**（提速 **`3.4×`**），随后内核立即退出，**不留任何常驻轮询线程**，让 SSD 自主读取数据的同时将全部 GPU 计算单元还给第 $\ell-1$ 层。
2. **`finish` 阶段（延迟批量收割）**：临近第 $\ell$ 层注意力执行前，`finish` 内核发起第二条 RDMA 链，一次性读回 CQ 完成条目（CQE）并将就绪的 4 KiB 页从 Staging 搬运至预留的 HBM 槽位，最后写入一次 CQ-head 门铃回收批次。由于延迟到使用前调用，大部分 SSD 读取已在后台完成，8 块远端 SSD 150 次读取的微基准测试显示：`finish` 若在 `issue` 后延迟 `500 µs` 调用，耗时仅 **`43.01 µs`**（占零间隔全批基准 `110.11 µs` 的 `39%`），远低于立即调用的 `91.52 µs`（`83%`）；在真实解码中延迟调用每步可额外节省 **`1.1–5.0 ms`**（占步骤总耗时的 `2.7–4.4%`）。
3. **原生融入执行图与异步写回**：由于缺失块 ID、LBA 与目标槽位均由规划器直接写入设备内存，`issue` 与 `finish` 无需主机传递启动参数，可完整捕获进同一张 CUDA Graph / 执行图中，彻底消除每层 GPU-Host 同步。新生成的完整 16-Token 块也通过低优先级独立队列复用相同链路加上 FUA（Force Unit Access）标志异步落盘。

### 开源实现：CUDA SM90+ 与 Ascend 950 AIV 双后端

MiniMax 已在 GitHub 开源了这一轻量级底层 I/O 引擎 [`MiniMax-AI/MFlashKV`](https://github.com/MiniMax-AI/MFlashKV)（MIT 协议），核心抽象为共享描述符（`include/mflashkv/batch.hpp`）与双硬件后端：

| 发起端（Initiator） | 数据路径与底层传输 | 关键硬件与软件栈依赖 |
| :--- | :--- | :--- |
| **NVIDIA CUDA (`mflashkv::cuda`)** | GPU Warp 通过 **DOCA GPUNetIO** 驱动 RoCEv2 RC 队列对，配合 GPUDirect RDMA 访问远端目标 | Hopper（SM90+）及以上 GPU、DOCA 3.4、OFED/verbs、`libibverbs`/`libmlx5` |
| **Huawei Ascend (`mflashkv::ascend`)** | 昇腾 **Ascend 950 AIV** 驱动专用 **UDMA** 队列访问本地 CPU **URMA** 端点导出的存储段 | Ascend 950 AIV、CANN 9.2.0（Bisheng）、ACLSHMEM、HCCP（hcomm 9.2.2）、`liburma` |

构建与部署非常直接（以 CUDA 发起端与 verbs 目标端为例）：

```sh
# 1. 在发起端编译 CUDA 库与读写示例（默认 sm_90，队列深度 256）
make -j cuda DEPTH=256

# 2. 在 SSD 宿主机编译并加载接管离线 NVMe 控制器的内核模块
make target TRANSPORT=verbs
sudo insmod target/mflashkv_target.ko bdfs="$SSD_BDF" serials="$SSD_SERIAL" \
    hca="$TARGET_HCA" gid_index="$TARGET_GID_INDEX" queue_count=1 queue_depth=256
target/target_ctl prepare 0 1 "$RUN_DIRECTORY/target.bin"
```

---

## 6. 端到端评估：在 3T MiniMax-M4 上跑出 HBM 级速度

团队在 3T 参数级别的 **MiniMax-M4**（3 个流水线并行 Prefill 实例 + 1 个 16 路 DP 注意力/EP MoE 解码实例，4 节点共 32 块 NVMe SSD 组成分布式池，队列深度 1,024）上，回放了 429 个真实 DeepSWE 编程智能体闭环会话（共 51,225 次请求，平均每请求历史 `113.8K` + 新输入 `0.65K` Token，输出 `0.77K` Token，模拟投机解码每步平均接受 `4.16` Token）。

<figure class="mfig-frame">
<img src="/images/mflashkv/fig05-e2e-performance.avif" alt="768、1152、1536 与 1920 并发会话下的端到端吞吐、TPOT 延迟、读停顿与请求完成率对比" loading="lazy" decoding="async" />
<figcaption>图 5：并发会话数从 768 逐步增至 1,920 时，All-HBM、MFlashKV (SSD)、MFlashKV (DRAM)、Janus (SSD) 与 HiCache 的端到端指标对比（来源：MFlashKV 论文 Figure 13）。</figcaption>
</figure>

### 6.1 跨越 HBM 与 DRAM 容量墙的吞吐跃升

随着并发会话数不断突破 HBM（768 会话）与主机 DRAM（1,152 会话）容量上限，各系统的表现呈现出鲜明分化：

- **768 会话（KV 尚可装入 HBM）**：MFlashKV（SSD）达到 **`38.5K tok/s`**，实现 All-HBM（`38.8K tok/s`）的 **`99.3%`** 吞吐，读停顿占比仅 **`1.7%`**。相同 SSD 上，Janus 因纠偏读落在关键路径导致 `23.4%` 的时间都在等待读取，吞吐仅 `22.6K tok/s`——MFlashKV 实现 **`1.71×`** 吞吐与 **`48.9%`** 更低的中位 TPOT。
- **1,152 会话（超出 HBM）**：All-HBM 因驱逐重算导致 Prefill 过载、吞吐崩塌至 **`2.1K tok/s`**；HiCache 需从主机 DRAM 频繁恢复历史（600 秒内拷贝 `29.9 TB`），吞吐停滞在 `38.6K tok/s`；MFlashKV (DRAM) 虽达 `42.9K tok/s`，但因节点间 DRAM 无法池化导致前缀重复缓存、调度受限；MFlashKV（SSD）凭借跨节点共享池与工作集缓存，吞吐攀升至 **`47.6K tok/s`**（中位 TPOT 仅 `17.1 ms`，读停顿降至 **`0.8%`**）。
- **1,536–1,920 会话（超出主机 DRAM）**：仅有 SSD 方案能继续扩展，MFlashKV 吞吐进一步提升至 **`53.8K tok/s`**（读停顿仅 **`0.2%–0.3%`**），在 1,920 会话下的请求完成率达到 **`70.0 req/s`**（Janus 为 `42.9 req/s`，提升 **`1.63×`**）。

在 **$\le 25\text{ ms}$ 中位 TPOT** 服务等级目标下，MFlashKV 的最高可持续吞吐（`53.8K tok/s`）分别领先 **MFlashKV (DRAM)（`42.9K`）`1.25×`**、**HiCache（`38.6K`）`1.39×`** 与 **All-HBM（`38.8K`）`1.39×`**；全面对比 Janus，则在各种负载下稳定提供 **`1.5–1.8×`** 输出吞吐与 **`48–52%`** 更低的中位 TPOT。

### 6.2 单步耗时拆解与 8-SSD 线性扩展验证

<figure class="mfig-frame">
<img src="/images/mflashkv/fig06-step-breakdown.avif" alt="64K 与 8K 缓存配额下的解码单步耗时拆解与暴露的 KV 读取时间" loading="lazy" decoding="async" />
<figcaption>图 6：64K 与 8K 缓存配额下的解码单步耗时拆解。MFlashKV 每步隐藏 28–31 ms 的选块、规划与读取开销，仅暴露 0.6–0.9 ms 的 KV 读取等待（来源：MFlashKV 论文 Figure 15）。</figcaption>
</figure>

单步耗时拆解（图 6）直观揭示了协同设计的威力：MFlashKV 每步成功将 **`28–31 ms`** 的索引、规划与远端 SSD 读取全部隐藏在模型计算背后，仅暴露 **`2.2–2.4 ms`**（其中 KV 读取等待仅 **`0.59–0.86 ms`**），使模型计算与通信占比高达 **`97.1%–97.2%`**。相比之下，无前瞻方案在 64K/8K 下分别慢 `1.30×`/`1.59×`；Janus（$d=1, 2$）则因纠偏读与并发读取挤占内核资源（注意力慢 `1.5×`、MoE 慢 `1.3×`），整体慢 `1.37×`/`1.64×`。

在纯存储扩展性测试中，单节点内每个 GPU 通过亲和网卡访问专用目标网卡上的 SSD（每对 4 个 QP、双在途批次），随着 SSD 数量从 1 块增至 8 块，聚合读带宽实现了 **`7.92×`** 扩展，达到理想线性扩展的 **`99.0%`**。而在 1 到 32 组 GPU/SSD 对的跨节点并发压测中（每步读 512 个 4 KiB 块即 2 MiB），P50 与 P99 批次服务延迟仅分别微增 **`6.6%`** 与 **`4.4%`**，全程 522 万次测量调用零 I/O 错误、零数据校验错误，且无任何一次服务耗时超过 `5 ms`。

---

## 7. 总结与硬件演进展望

MFlashKV 证明了当不再把大语言模型当作黑盒时，分布式 NVMe SSD 完全能够摆脱“廉价冷备”的标签，直接作为长程多轮智能体推理的一等内存层（First-Class Memory Tier）：**2 层前置 MoE 前瞻**打开了 1.5 层隐藏窗口，**`4× Softmax Pool` + FP4 压缩**让索引常驻 HBM 且算得极快，**4 KiB 页对齐共享 KV** 消除了读放大，**Prefill 预热 + 全局精确 LRU** 稳住了最差层命中率，而 **GPU 主导的 RDMA-NVMe 异步引擎**则彻底踢掉了路径上的 CPU 瓶颈。

针对当前八卡服务器中“主机挂接 SSD 共享 32 条 PCIe 通道（仅为 GPU 128 条主机通道的四分之一）且需绕行 CPU Root Complex”的物理限制，论文在最后还提出了一种前瞻性的硬件拓扑：**将每组 4 块 $\times 4$ NVMe SSD 直接挂接在每张 GPU 配对网卡（Paired NIC）的 PCIe 交换芯片下游**（8 组共 32 块 SSD），通过片上与机内 PCIe Peer Routing 直达 GPU，进一步释放分布式闪存池的带宽天花板。

<p class="mfig-source-note"><strong>主要参考资料与官方链接：</strong>
1. 官方技术论文：<a href="https://github.com/MiniMax-AI/MFlashKV/blob/main/docs/MFlashKV-MiniMax.pdf" target="_blank" rel="noopener noreferrer">MFlashKV: LLM Model and Storage Infrastructure Co-Design for High-Performance Sparse Attention Serving</a>；
2. 官方开源仓库：<a href="https://github.com/MiniMax-AI/MFlashKV" target="_blank" rel="noopener noreferrer">MiniMax-AI/MFlashKV</a>；
3. 关联模型深度解析：<a href="/zh-hans/blog/2026/12-minimax-m4">MiniMax M4 深度解析：2.74T MoE 架构、MSA2 前瞻稀疏注意力与 28 专家强化学习</a>。</p>
