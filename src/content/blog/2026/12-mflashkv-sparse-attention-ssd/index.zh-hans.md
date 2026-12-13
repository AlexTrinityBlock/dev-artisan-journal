---
title: "MFlashKV：MiniMax 如何绕过主机内存，让 GPU 直接从 NVMe SSD 流式读取 KV Cache"
description: "深入浅出解析 MiniMax 最新论文 MFlashKV：通过模型与存储架构协同设计（两层前瞻稀疏注意力、14.2 倍 Softmax-FP4 索引压缩、4 KiB 页对齐与无 CPU 参与的 GPU 直连 RDMA–NVMe 引擎），将长上下文推理吞吐推升至 53.8K tok/s。"
pubDate: 2026-12-10T23:31:35+01:00
category: "AI Systems"
tags: ["ai-systems", "kv-cache", "sparse-attention", "nvme", "rdma", "llm-inference"]
keywords: ["MFlashKV", "MiniMax", "KV Cache", "稀疏注意力", "LLM 推理优化", "NVMe SSD", "RDMA-NVMe", "长上下文推理", "AI 系统工程师", "GPU 优化"]
featured: false
author: "Alex Trinity"
readTime: "11 min read"
cardImage: "./cover.webp"
cardImageAlt: "MFlashKV 编辑封面图：面向高性能稀疏注意力推理的 LLM 模型与存储基础设施协同设计"
---

# MFlashKV：MiniMax 如何绕过主机内存，让 GPU 直接从 NVMe SSD 流式读取 KV Cache

想象一间爆满的高级餐厅厨房：主厨每次做到第 $i$ 道热菜时，都需要从几公里外的冷链仓库里调取第 $i$ 道菜的专属酱汁——如果等切配完再下单配送，整条出餐线就会原地干等。聪明的副厨想了个办法：**在炒第 $i$ 道菜的间隙，提前两道菜就锁定第 $i+2$ 道甜点的酱汁清单**；而且每张清单都被压缩成一张**放进口袋里的重点索引卡**，对应的原料则精准装进**刚好装满的 4 KiB 标准货箱**，由传送带直接送进灶台，全程不经过前台领班（CPU）转手。

<p class="mfig-source-note"><strong>原文来源：</strong> <a href="https://github.com/MiniMax-AI/MFlashKV/blob/main/docs/MFlashKV-MiniMax.pdf" target="_blank" rel="noopener noreferrer">MFlashKV: LLM Model and Storage Infrastructure Co-Design for High-Performance Sparse Attention Serving</a>（Weiqi Xu、Weiwei Chen、Xunhao Lai 等 — MiniMax，2026）· <a href="https://github.com/MiniMax-AI/MFlashKV" target="_blank" rel="noopener noreferrer">MiniMax-AI/MFlashKV 官方 GitHub 仓库</a></p>

这正是 MiniMax 在 **MFlashKV** 中交出的系统级答卷。随着多轮编程代理（Agent）与超长上下文推理走向常态，大模型的 KV Cache 容量早已突破单机 GPU 高带宽内存（HBM）乃至主机内存（Host DRAM）的物理与成本天花板。与其继续堆砌昂贵的内存条，MiniMax 选择了一条更彻底的路线：**将模型架构与存储基础设施协同重构**——让 GPU 绕过主机内存与 CPU 调度，直接通过 RDMA–NVMe 从分布式 SSD 池中流式拉取稀疏注意力所需的 KV Cache，并在 MiniMax-M4 上将推理吞吐量一举推升至 **53.8K tok/s**。

## 为什么多轮 Agent 负载会同时撑爆 HBM 与主机内存？

在传统单轮对话中，把 KV Cache 全量塞进 GPU HBM 是理所当然的选择；但在多轮软件工程 Agent（例如 DeepSWE 工作负载）的真实轨迹下，每个会话都要在数十轮工具调用、代码阅读与测试反馈之间反复累积长达数万甚至数十万 Token 的上下文。

这笔账在数据中心规模下很快变得算不过来：
- **GPU HBM（~100 GB，约 $220/GB）：** 带宽极高，但单卡容量极其有限，面对上千个并发长会话瞬间见底。
- **主机内存 Host DRAM（~4 TB，约 $10–34/GB）：** 即使把 KV Cache 卸载到主机内存池，在 DeepSWE 的并发压力下，**1,700 至 4,000 个活跃会话**就需要 **9.4 TB 至 21.9 TB** 的 KV Cache 存储空间——单靠主机内存同样会被轻易撑爆，或者迫使集群为了买内存而过度配置计算节点。
- **NVMe SSD 存储池：** 容量密度高出数个量级、单位 GB 成本低得多，是唯一在经济与物理上都能承接数十 TB 级 Agentic KV Cache 的存储层级。

<figure class="mfig-frame">
<img src="/images/mflashkv/fig01-storage-economics.zh-hans.svg" width="960" height="440" alt="存储经济学对比图：GPU HBM（约 100 GB、$220/GB）、主机 DRAM（约 4 TB、$10-34/GB）与 NVMe SSD 池在 DeepSWE 9.4-21.9 TB 多轮 Agent 负载下的容量与成本落差" loading="lazy" />
<figcaption>图 1 // 存储经济学与容量墙：在 1,700–4,000 个并发 DeepSWE Agent 会话下，KV Cache 需求高达 9.4–21.9 TB，远超单机 HBM（~100 GB）与主机 DRAM（~4 TB）的合理承载上限，NVMe SSD 成为必然选择。</figcaption>
</figure>

## 把稀疏注意力卸载到 SSD 的三大拦路虎

既然 NVMe SSD 如此诱人，为什么过去大家不直接把稀疏注意力的 KV Cache 放进 SSD？MiniMax 团队在论文中剖析了简单做 SSD 卸载会撞上的**三个致命瓶颈**：

1. **存储路径与 CPU 瓶颈：** 跨节点访问远端 SSD 的网络与存储延迟本来就高；如果按传统路径由 CPU 内核代理 I/O 请求、维护页表并在完成后通知 GPU，不仅 **CPU 核心会被迅速打满**，GPU 还会陷入漫长的轮询停顿（Polling Stalls）。更糟糕的是，若 KV 块大小没有与 NVMe 原生 **4 KiB** 页大小对齐，每次随机读取一个小块都会顺带读入大量无效数据，造成高达 **93.8% 的子页读取浪费（Sub-page Read Waste）**。
2. **索引器算力与 HBM 膨胀：** 稀疏注意力需要先计算 Query 与历史 Key 的相关性得分，才能挑出 Top-$k$ 个重要块。然而，随着上下文变长，$O(L^2)$ 复杂度的索引器计算最高会吞噬 **解码阶段单层耗时的 63%**；同时，若把完整精度的索引器 Key 常驻在 HBM 里，又会造成 **53%–95% 的 HBM 容量膨胀**，反而挤占了真正用来放活跃 KV Cache 的空间。
3. **前瞻与精度的两难困境（Lookahead–Accuracy Dilemma）：** 为了掩盖 SSD 读取延迟，系统很自然会想到“提前几层预测下一层要读哪些 KV 块”。但论文实测发现，如果直接拿当前层的隐藏状态去做朴素跨层猜测，会导致 **中位数 12.4%–18.0%**、**最差层高达 47%–54%** 的缓存未命中率（Cache Miss）——要么被迫发起昂贵的补救重读（Corrective Reads），要么硬着头皮用错的 KV 块导致模型生成质量崩塌。

## MFlashKV 的四重协同设计：从模型层到内核驱动的端到端重构

为了同时跨过这三道门槛，MFlashKV 没有在单一层面打补丁，而是把**稀疏注意力模型结构、索引压缩、内存布局、缓存淘汰与底层 RDMA–NVMe 引擎**拧成了一套紧密咬合的协同系统。

### 1. `2-M` Pre-MoE 训练期前瞻：提前两道菜锁定甜点，实现零补救重读

与其在推理时“盲猜”未来几层需要什么 KV 块，不如让模型在训练阶段就学会**稳定地提前预告**。MFlashKV 提出了 **`2-M` Pre-MoE 前瞻机制**：

- 在第 $i$ 层的 MoE 计算之前（Pre-MoE），轻量级索引器直接为 **第 $i+2$ 层** 计算稀疏注意力所需的 Top-$k$ KV 块清单。
- 由于模型在训练时就端到端适应了这种两层前瞻信号，第 $i+2$ 层的真实需求与第 $i$ 层发出的预取清单高度一致，从而**彻底消除了补救重读（Zero Corrective Reads）**。
- 在执行时间线上，第 $i+2$ 层的远端 RDMA–NVMe 读取正好与**第 $i$ 层的 MoE 计算以及第 $i+1$ 层的计算重叠**，形成了稳定的 **1.5 层计算-通信掩盖窗口（1.5-Layer Overlap）**，把原本暴露在关键路径上的 SSD 延迟几乎完全藏进算力背后。

<figure class="mfig-frame">
<img src="/images/mflashkv/fig02-lookahead-timeline.zh-hans.svg" width="960" height="480" alt="2-M Pre-MoE 两层前瞻执行时间线对比图：展示第 i 层 Pre-MoE 发起第 i+2 层 KV 预取，实现 1.5 层计算重叠与零补救重读" loading="lazy" />
<figcaption>图 2 // 两层前瞻时间线（`2-M` Pre-MoE）：第 $i$ 层的 Pre-MoE 索引器提前两层锁定第 $i+2$ 层的 Top-$k$ 块清单，让 RDMA–NVMe 异步拉取与 1.5 层的 MoE/注意力计算充分重叠，告别补救重读。</figcaption>
</figure>

### 2. 口袋里的重点索引卡 + 刚好装满的 4 KiB 标准货箱

解决了“什么时候读”之后，接下来要解决“索引占多少 HBM”以及“SSD 每次读多少才不浪费”。MFlashKV 用一对极其精妙的数据布局完成了对齐：

- **14.2 倍压缩的“重点索引卡”（`4× Softmax Pool + FP4`）：** MFlashKV 不再逐 Token 保留冗余的索引 Key，而是每 4 个连续 Token 通过 **Softmax 加权池化（`4× Softmax Pool`）** 聚合成一个块级摘要，再量化为 **FP4** 精度。这一步实现了 **14.2 倍压缩**，将每个块的索引开销压低到仅 **288 字节（288 B/block）**——小到可以像口袋索引卡一样轻松常驻 HBM，同时大幅削减索引器计算开销。
- **严丝合缝的 4 KiB 标准货箱（Shared-KV FP8 页对齐）：** 在实际存放于 NVMe SSD 的 KV 数据侧，MFlashKV 采用共享 KV（Shared-KV）结构，并将每个块精确设计为 **`16 × 256` 的 FP8 布局（16 个 Token × 256 维 FP8 = 4,096 字节）**。`4,096 B` 恰好等于 **4 KiB**——也就是 NVMe SSD 的原生最小物理页大小。每一次 RDMA–NVMe 读取都刚好装满一整箱有效数据，**将此前高达 93.8% 的子页读取浪费直接归零**。

<figure class="mfig-frame">
<img src="/images/mflashkv/fig03-index-and-page-layout.zh-hans.svg" width="960" height="460" alt="索引压缩与 4 KiB 页对齐数据布局图：左侧为 4× Softmax Pool + FP4 实现 14.2 倍压缩至 288 B/block，右侧为 16×256 FP8 刚好对齐 4,096 B (4 KiB) NVMe 页" loading="lazy" />
<figcaption>图 3 // 索引压缩与 4 KiB 页对齐布局：`4× Softmax Pool + FP4` 将常驻 HBM 的索引卡压缩 14.2 倍至 288 B/block；SSD 端的共享 KV 则以 `16 × 256` FP8 精确凑满 4,096 B（4 KiB）原生页，消除读取放大。</figcaption>
</figure>

### 3. 全局精确 LRU（`Resolve → Access → Emit`）与 512-Token 尾部预热

面对成千上万个并发会话的动态块访问，如果每个请求各自为政，很容易出现重复拉取或抖动淘汰。MFlashKV 在 GPU 端维护了一套**全局精确 LRU（Global Exact-LRU）** 缓存控制器，将每次块查询拆解为清晰的流水线三步曲：

1. **`Resolve`（地址解析）：** 将逻辑块 ID 映射为物理槽位，即时判断目标块目前在本地 HBM 还是远端 NVMe SSD。
2. **`Access`（精确更新）：** 在命中与替换时原子更新全局精确 LRU 状态，避免近似算法在多轮 Agent 反复回看旧文件时误踢热块。
3. **`Emit`（按需下发）：** 仅针对未命中的块批量生成异步传输描述符并推入发送队列。

此外，MFlashKV 还会将上下文最后 **512 个 Token 保留在 HBM 中作为尾部预热区（512-Token Tail Warm-Up）**——因为最近生成的局部窗口几乎每一层都会被高频访问，让它常驻 HBM 可以省去大量毫无必要的往返 I/O。

### 4. 无 CPU 参与的 GPU 直连 RDMA–NVMe 引擎与开源栈

最后一块拼图，是把“前台领班（CPU）”彻底请出数据面。MFlashKV 在 GPU 内核中直接集成了两个核心原语：**`issue`** 与 **`finish`**。

- 当需要从 SSD 读取缺失的 4 KiB KV 块时，GPU 线程直接调用 `issue` 构造工作请求并通过 RDMA 网卡发往远端存储节点；
- 当计算流走到真正需要使用该 KV 块的时刻，GPU 再调用 `finish` 直接轮询完成队列（CQ）确认数据已落入 HBM。

整个过程**零 CPU 线程唤醒、零主机内存拷贝**。目前 MiniMax 已在 [`MiniMax-AI/MFlashKV`](https://github.com/MiniMax-AI/MFlashKV) 开源了这套基础设施的核心实现，包含内核态目标端驱动 **`mflashkv_target.ko`**、面向 NVIDIA GPU 的 **CUDA 本地与 RoCEv2 `verbs` 后端**，以及面向昇腾生态的 **Ascend 950 `urma` 后端**。

<figure class="mfig-frame">
<img src="/images/mflashkv/fig04-gpu-rdma-nvme-path.zh-hans.svg" width="960" height="480" alt="无 CPU 参与的 GPU 直连 RDMA-NVMe 数据通路图：展示 GPU 通过 issue/finish 原语、Global Exact-LRU (Resolve-Access-Emit) 经 RoCEv2 verbs 或 Ascend 950 urma 直连 mflashkv_target.ko 与 NVMe SSD" loading="lazy" />
<figcaption>图 4 // 无 CPU 参与的 GPU 直连通路：GPU 内的 Global Exact-LRU 经 `Resolve → Access → Emit` 后由 `issue` / `finish` 原语直接驱动 RoCEv2 `verbs`（或 Ascend 950 `urma`）对接远端 `mflashkv_target.ko`，绕过 CPU 与主机 DRAM 直达 NVMe SSD。</figcaption>
</figure>

## 性能实测与模型质量：比全 HBM 方案跑得更快？

在 MiniMax-M4 生产级模型与长上下文评测中，MFlashKV 展现出反直觉却完全符合系统规律的结果——**把冷/温 KV Cache 放到 NVMe SSD，反而比“全 HBM”和“主机 DRAM 分层”跑出了更高的总吞吐量**：

| 推理服务方案 | MiniMax-M4 实测吞吐量 | 相对表现与核心观察 |
| :--- | :---: | :--- |
| **MFlashKV（SSD 直连分层）** | **53.8K tok/s** | **最高吞吐**；14.2× 索引压缩 + 1.5 层前瞻掩盖彻底释放 HBM 并发度 |
| **DRAM-tier（主机内存分层）** | 42.9K tok/s | 受限于主机内存带宽、CPU 调度开销与较大批次下的容量瓶颈 |
| **All-HBM（全 HBM 基准）** | 38.8K tok/s | HBM 被未压缩索引与历史 KV 占满，并发批次受限，吞吐反而落后 |
| **HiCache** | 38.6K tok/s | 传统层次化缓存路径受 CPU 中转与子页放大拖累 |
| **vs. Janus 基线** | **1.5–1.8× 加速** | 端到端长上下文服务吞吐实现 1.5 至 1.8 倍提升 |

为什么“带 SSD 的方案”能跑赢 **All-HBM（38.8K tok/s）**？答案就在资源利用率：All-HBM 虽然没有外部 I/O 延迟，但昂贵的 HBM 被海量历史 KV 与膨胀的索引器死死占满，导致系统只能跑很小的并发 Batch Size；而 MFlashKV 用 **288 B/block** 的极简索引卡和 **512-token 尾部预热** 腾出了宝贵的 HBM 空间来扩大并发批次，同时把真正的存储重担交给高密度 NVMe SSD 并在 1.5 层前瞻窗口内无声消化。

更重要的是，在 **RULER** 长上下文检索推理与 **DeepSWE** 多轮软件工程代理基准测试中，得益于 `2-M` Pre-MoE 的训练期协同适配，MFlashKV 成功恢复了与完整注意力基线几乎一致的任务精度，没有因为“两层前瞻”或“FP4 索引压缩”而牺牲长程记忆的准确性。

## 工程落地启示与现实约束

对正在构建长上下文推理平台与多轮 Agent 基础设施的团队而言，MFlashKV 带来了三个非常务实的启发，同时也附带了清晰的适用边界：

- **打破“KV Cache 只能呆在内存里”的思维定式：** 只要做到**页面物理对齐（4 KiB）+ 索引极致压缩 + GPU 直连异步引擎**，NVMe SSD 完全可以承担主存储池角色，而不是只能当冷备份。
- **系统优化的上限往往藏在模型协同设计里：** 纯系统团队在推理引擎里硬做跨层猜测，永远绕不开 12%–54% 的预测失误率；只有让训练侧配合引入 `2-M` Pre-MoE 前瞻与共享 KV 布局，才能换来零补救重读的确定性。
- **硬件与生态前置条件：** 这套架构依赖支持 **RDMA（RoCEv2 `verbs` 或 Ascend `urma`）** 的高速网络、内核级 NVMe-oF 目标端模块（`mflashkv_target.ko`），以及模型本身对稀疏注意力与前瞻结构的支持；对于短文本、低并发或无 RDMA 网络环境的小型部署，传统 HBM/DRAM 方案依然更简单直接。

<p class="mfig-source-note"><strong>参考文献与开源代码：</strong> <a href="https://github.com/MiniMax-AI/MFlashKV/blob/main/docs/MFlashKV-MiniMax.pdf" target="_blank" rel="noopener noreferrer">MFlashKV: LLM Model and Storage Infrastructure Co-Design for High-Performance Sparse Attention Serving</a>（Weiqi Xu、Weiwei Chen、Xunhao Lai 等 — MiniMax，2026）· <a href="https://github.com/MiniMax-AI/MFlashKV" target="_blank" rel="noopener noreferrer">MiniMax-AI/MFlashKV 官方 GitHub 仓库</a></p>
