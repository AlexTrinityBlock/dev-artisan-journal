---
title: "Cloudflare 开源 Rust 推理引擎 Infire：从 Prefill/Decode 分离到 MoE/MLA 性能调优实战"
description: "深度解析 Cloudflare 开源的 Rust 2024 LLM 推理引擎 Infire：如何通过 AI Agent 闭环调优 CUDA Kernel、交错流水线并行与 Mooncake RDMA 分离式推理，在 8× H200 上实现比 SGLang 0.5.18 快 44% 的 Prefill 吞吐与更低 TTFT，以及为何最终转向 SGLang/vLLM 之上的 Agent 抽象层。"
pubDate: 2026-12-12T03:51:12+01:00
category: "AI Systems"
tags: ["ai-systems", "rust", "llm-inference", "cloudflare", "cuda", "open-source"]
keywords: ["Cloudflare Infire", "Rust 推理引擎", "Prefill Decode 分离架构", "LLM 推理优化", "Mooncake RDMA", "SGLang", "CUDA Kernel", "AI 系统工程", "MLOps", "AI Engineer"]
featured: false
author: "Alex Trinity"
readTime: "9 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "Cloudflare 开源 Rust LLM 推理引擎 Infire 架构与基准测试封面图：展示 TP4/PP2 Prefill、TP8/PP1 Decode 分离调度与 Mooncake RDMA 传输"
---

# Cloudflare 开源 Rust 推理引擎 Infire：从 Prefill/Decode 分离到 MoE/MLA 性能调优实战

在 Python 与 PyTorch 几乎一统大模型推理基础设施的今天，用纯 Rust 从零打造一套面向生产级 MoE（Mixture-of-Experts）与 MLA（Multi-Head Latent Attention）模型的 LLM 推理引擎，听起来像是一场硬核的工程实验——而 Cloudflare Research 真的在过去一年里把它跑通了。不仅如此，他们在 8× NVIDIA H200 集群上将核心工作负载（`kimi-2.7-code`）调优至 **Prefill 吞吐领先 SGLang 0.5.18 约 44%、Decode 吞吐领先约 14%**，并最终选择以 Apache-2.0 协议将 **Infire** 全盘开源，作为一份坦诚的工程复盘与参考实现。

<p class="mfig-source-note"><strong>原文来源：</strong> <a href="https://blog.cloudflare.com/open-sourcing-infire/" target="_blank" rel="noopener noreferrer">Open-sourcing Infire: Lessons from building an inference engine in Rust</a>（Cloudflare Research）· <strong>开源仓库：</strong> <a href="https://github.com/cloudflareresearch/infire" target="_blank" rel="noopener noreferrer">cloudflareresearch/infire (GitHub)</a></p>

## 为什么选择 Rust 2024？Omni、Unweight 与工程化初衷

Cloudflare 内部早已在基础网络与存储栈深度押注 Rust。在构建 Infire 之前，团队已经孵化出 **Omni**（分布式训练与推理底层框架）与 **Unweight**（轻量级权重加载与张量工具），Infire 正是在这套基础设施上采用 **Rust 2024 edition** 演进而来的推理引擎。

选择 Rust 而非继续堆叠 Python 胶水层，核心动机在于**消除控制面抖动与内存生命周期的不确定性**：

- **零 GIL 与低延迟调度**：面对高并发请求调度、连续批处理（Continuous Batching）与多节点流水线协调，`tokio 1.43` 与 `hyper 1.6` 驱动的异步控制面可以稳定维持微秒级开销，避免 Python 运行时 GC 或 GIL 带来的尾延迟毛刺。
- **类型安全与严格边界**：KV Cache 页表管理、FP8 张量布局校验以及跨节点 RDMA 缓冲区生命周期都在编译期与类型系统中显式约束，大幅减少了分布式推理中常见的静默内存越界或状态竞态。
- **全栈可控的 CUDA JIT 集成**：通过自研的 `cuda-jit` crate（要求 CUDA Toolkit >= 13.0），Rust 宿主程序可以直接在运行期编译并调度定制 CUDA Kernel，无需依赖庞大的 Python 生态链。

## 模型演进路线：从 Llama 3.1 8B 到 Kimi K2.7 Code

Infire 的架构并非一开始就为万亿级稀疏模型而设计，而是随着 Cloudflare Workers AI 的真实模型演进一路迭代：

1. **Llama 3.1 8B（稠密模型起点）**：验证基础 Transformer 推理、Paged KV Cache、张量并行（TP）与 OpenAI 兼容 HTTP 服务链路。
2. **Llama 4 Scout（多模态与早期稀疏探索）**：引入更复杂的注意力变体与动态路由负载，迫使调度器从简单的静态批处理升级为细粒度 Token 预算调度（`INFIRE_MAX_BATCH_TOKENS`）。
3. **Kimi K2.5 / Kimi K2.7 Code（MoE + MLA 架构决战）**：面向代码生成的超长上下文与高并发需求，引擎全面适配 **MLA（多头潜在注意力）** 与 **MoE 专家路由**，并针对 8× H200 的 NVLink 与 InfiniBand 拓扑做了深度算子融合与 FP8（`fp8_e4m3`）KV Cache 压缩。

<figure class="mfig-frame">
<img src="/images/cloudflare-infire/infire-architecture.svg" width="960" height="460" alt="Infire Rust 推理引擎与 Prefill/Decode 分离架构图：展示 HTTP/infire-py 入口、infire-server-router 协调器、TP4/PP2 Prefill 与 TP8/PP1 Decode 节点、Mooncake RDMA 传输及 6 个 Rust Workspace Crate" loading="lazy" />
<figcaption>图 1 // Infire 整体架构（基于 Cloudflare Research 开源实现绘制）：上层由 <code>infire-server-router</code> 统一接管请求与流式响应，下层将计算密集型 Prefill（TP4/PP2）与访存密集型 Decode（TP8/PP1）物理隔离，并通过 <code>mooncake-rs</code> 经由 8× 400 Gb/s InfiniBand 完成零 CPU 干预的 GPU-to-GPU RDMA KV Cache 传输。</figcaption>
</figure>

## AI Agent 闭环调优与交错流水线并行

Infire 之所以能在核心工作负载上跑出超越成熟 Python 引擎的成绩，背后有两个关键工程杠杆：**AI Agent 驱动的 CUDA Kernel 调优闭环**与**交错式 Prefill 流水线并行（Interleaved Pipeline Parallelism）**。

在 CUDA Kernel 层面，手写并调优针对特定 GPU（如 H200 Hopper 架构）和特定矩阵维度（MLA 投影、MoE Top-K 路由与量化 GEMM）的 Kernel 耗时极长。Cloudflare 团队搭建了一套 **AI Agent edit-benchmark 循环**：由 Agent 读取当前 `cuda-jit` Kernel 代码与 Nsight / 微基准剖析数据，自动提出指令重排、共享内存分块（Tiling）或寄存器复用改写，随后在真实 H200 节点上编译、校验数值精度并跑分，将有效优化保留下来。这种自动化微调显著压低了 MLA 与 MoE 层的算子启动与访存开销。

而在调度层面，针对长 Prompt（例如 8k tokens）的 Prefill 阶段，单一流水线阶段往往会导致跨节点气泡（Pipeline Bubble）。Infire 在 **TP4/PP2** 的 Prefill 拓扑上引入了**交错式流水线并行**，把大批量输入拆分成微批次交错推进，配合 `INFIRE_MAX_BATCH_TOKENS=16384` 的动态窗口，让计算单元持续处于高饱和状态。

## 8× H200 基准测试：对比 SGLang 0.5.18

Cloudflare 团队在双机 8× H200 节点上，使用内部代码模型 `@cf/moonshotai/kimi-2.7-code`（KV Cache 统一采用 `fp8_e4m3`），与 **SGLang 0.5.18** 进行了严格对比测试：

<figure class="mfig-frame">
<img src="/images/cloudflare-infire/fig01-prefill-tps.avif" width="1200" height="350" alt="Prefill 吞吐基准测试对比：8k 输入 / 50 输出、TP4/PP2 配置下 Infire 与 SGLang 的单请求输入 TPS（p50）及相对差异" loading="lazy" />
<figcaption>图 2 // Prefill 性能对比（来源：Cloudflare Blog）：在 8k 输入、50 输出、TP4/PP2 与 <code>fp8_e4m3</code> KV Cache 配置下，低并发（1–2）时 SGLang 单请求吞吐略高，但从并发 4 起 Infire 反超，并在中高并发（16–32）实现约 44%+ 的相对吞吐领先。</figcaption>
</figure>

<figure class="mfig-frame">
<img src="/images/cloudflare-infire/fig02-decode-tps.avif" width="1200" height="350" alt="Decode 吞吐基准测试对比：50 输入 / 4096 输出、TP8/PP1 配置下 Infire 与 SGLang 的单请求输出 TPS（p50）及相对差异" loading="lazy" />
<figcaption>图 3 // Decode 性能对比（来源：Cloudflare Blog）：在 50 输入、4096 长输出、TP8/PP1 配置下，Infire 在高并发区间（64–512）持续保持约 14% 以上的输出 TPS 优势，并在并发 128 时达到约 24% 的峰值领先。</figcaption>
</figure>

<figure class="mfig-frame">
<img src="/images/cloudflare-infire/fig03-ttft.avif" width="1200" height="350" alt="首字延迟 TTFT 基准测试对比：8k 输入 / 50 输出、TP4/PP2 配置下 Infire 与 SGLang 的 p50 首字延迟及相对差异" loading="lazy" />
<figcaption>图 4 // 首字延迟 TTFT 对比（来源：Cloudflare Blog）：随着并发数上升至 8–32，Infire 凭借交错流水线与低调度开销将 p50 TTFT 压低了约 27%–33%，显著改善了高负载下的交互响应体验。</figcaption>
</figure>

从三组图表可以清晰看出，Infire 并非在“单并发极速”上取胜（并发 1–2 时 SGLang 的 Prefill 延迟反而略低），它的优势集中体现在**真实多租户高并发场景**：当并发请求达到 8 以上时，Rust 控制面的确定性调度与交错流水线开始释放红利，在 Prefill 吞吐、Decode 吞吐与 TTFT 三个核心维度全面拉开差距。

## 分离式 Prefill / Decode（Disaggregated PD）深度拆解

传统共置（Colocated）推理中，重计算、吃算力的 Prefill 阶段与重访存、看带宽的 Decode 阶段挤在同一组 GPU 上，长上下文请求一进来就会抢占正在流式输出的 Decode 请求，造成严重的 ITL（Inter-Token Latency）抖动。

Infire 原生实现了**分离式 Prefill / Decode（Disaggregated PD）架构**，将两类负载拆到不同物理拓扑的节点上独立扩缩容：
- **Prefill 节点（计算密集型）**：采用 **TP4 / PP2**（4 路张量并行 × 2 路流水线并行），最大化长 Prompt 的矩阵计算吞吐与多机流水线利用率。
- **Decode 节点（访存密集型）**：采用 **TP8 / PP1**（8 路全节点张量并行 × 无流水线切分），把单步自回归生成的通信与访存延迟压到最低，避免跨机流水线等待。

<figure class="mfig-frame">
<img src="/images/cloudflare-infire/fig04-disagg-pd-sequence.avif" width="1200" height="623" alt="Infire 分离式 Prefill/Decode 时序图：Client、Router、Prefill 节点与 Decode 节点之间的请求分发、destination 握手与 KV Cache RDMA 传输流程" loading="lazy" />
<figcaption>图 5 // 分离式 PD 调度时序（来源：Cloudflare Blog / docs/disagg-pd.md）：Router 同步向 Prefill 与 Decode 节点派发任务，Decode 预先分配 KV 分页并回传目标地址，Prefill 计算完成后直接经由 RDMA 推送 KV Cache 与首字 <code>y₀</code>。</figcaption>
</figure>

整条分布式协作链路的工程细节非常严谨：

1. **统一协调器 `infire-server-router`**：接收客户端 `/v1/chat/completions` 请求后，Router 分配全局唯一的 `request_id` 与采样 `seed`，同时向 Prefill 节点与 Decode 节点发起异步请求。
2. **目标地址注册与握手（`PUT /prefills/<request-id>/destination`）**：Decode 节点收到请求后，先在本地显存分配好所需的 KV Cache 物理页，并通过 `PUT /prefills/<request-id>/destination` 接口将自身 RDMA 接收端点、内存地址与偏移量发送给 Prefill 节点（如超时或失败，Prefill 节点最多保留该请求的缓存 **300 秒**）。
3. **安全性与一致性双重校验**：在真正触发 RDMA 传输前，系统会对 Token 序列的 **SHA-256 摘要（digest）** 与张量布局/数据类型（如 `fp8_e4m3`）执行严格核验，杜绝因路由错乱或量化格式不匹配导致静默算错。
4. **基于 `mooncake-rs` 的零 CPU RDMA 传输**：Prefill 节点完成 Prompt 计算并产出首个 Token $y_0$ 后，通过 Cloudflare 维护的 [`mooncake-rs`](https://docs.rs/mooncake-rs/)（Mooncake Transfer Engine 的 Rust 绑定）经由 **8× 400 Gb/s InfiniBand** 直接发起 GPU-to-GPU RDMA 写入，全程绕过 CPU 内存拷贝。
5. **FP8 减半的带宽压力**：以长上下文单请求为例，在 **BF16** 精度下单次传输的 KV Cache 体积约为 **4.50 GB**（占用 144 GB HBM 的可观比例）；而启用 **`fp8_e4m3`** 后传输载荷直接**减半**，使跨节点 KV 迁移延迟几乎被计算流水线完全掩盖。Decode 节点在收到完整 KV Cache 后立即吐出 Prefill 传来的 $y_0$，并从 $y_1$ 开始接管后续自回归生成，经由 Router 流式返回客户端。

## Rust Workspace 模块划分与 CLI / Python 接入

`cloudflareresearch/infire` 仓库采用清晰的 Cargo Workspace 组织，包含 **6 个核心 Rust Crate**：

| Crate 名称 | 核心职责 |
| :--- | :--- |
| `infire` | 核心推理引擎、MLA / MoE 算子调度、Paged KV Cache 与连续批处理状态机 |
| `cuda-jit` | 运行期 CUDA Kernel 编译与加载封装（依赖 CUDA Toolkit >= 13.0） |
| `infire-server` | 提供单机推理服务端与 `infire-server-router` 分布式路由二进制文件 |
| `infire-model-bundle` | 模型权重解析、Safetensors 加载与分片打包工具 |
| `infire-py` | 基于 PyO3 构建的 **Python 3.13+** 原生绑定（支持 `poll()` 异步迭代集成） |
| `tensor-layout` | 多维张量分片（TP/PP）与 KV Cache 内存布局辅助校验工具 |

在部署与调用方式上，既可以直接通过 Rust 编译的 `infire-server` 启动 OpenAI 兼容 HTTP 服务与 `infire-server-router` 网关，也能在 Python 3.13+ 环境中引入 `infire-py`，通过非阻塞 `poll()` 接口将 Rust 推理引擎无缝嵌入现有的 Python 评测或调度脚本中。

## 为什么开源并战略转向 SGLang / vLLM 之上？

既然 Infire 已经在 8× H200 上跑出了领先 SGLang 0.5.18 约 44% Prefill 与 14% Decode 的亮眼成绩，为什么 Cloudflare 没有继续把它作为唯一的生产主力引擎，而是选择在此时将其开源？

Cloudflare 在复盘中给出了非常务实且清醒的答案——**AI 推理引擎的“模型追赶税”远高于预期**：

- **新模型与新硬件的迭代速度是指数级的**：每隔几周就有新的注意力变体、MoE 门控机制、原生 FP4/FP8 量化格式或推理硬件特性发布。一个核心团队要同时维护从底层 `cuda-jit` Kernel、分布式通信原语到上层调度器的全栈代码，边际维护成本极高。
- **社区生态的合力效应**：SGLang 与 vLLM 拥有庞大的开源社区与硬件厂商官方一线支持，能够以更快的速度第一时间适配最新开源模型与底层优化。
- **更高杠杆率的战场在 Agent 层**：对于 Cloudflare Workers AI 而言，真正的差异化护城河在于**基于 SGLang / vLLM 构建更上层的 Agent 编排、状态路由与多租户隔离抽象**，而不是在每一个新模型发布时重复造轮子重写底层算子。

因此，Cloudflare 决定将 **Infire** 以 **Apache-2.0** 协议完整开源，把它定位为一份**面向系统工程师的 Rust 推理引擎参考实现**——无论你是想研究如何在 Rust 2024 中构建高性能 CUDA JIT 运行时、排查分离式 PD 下的 RDMA KV 传输竞态，还是借鉴 `mooncake-rs` 与交错流水线的工程实践，Infire 的代码库与基准测试经验都是一份不可多得的一手教材。

<p class="mfig-source-note"><strong>参考与延伸链接：</strong> <a href="https://blog.cloudflare.com/open-sourcing-infire/" target="_blank" rel="noopener noreferrer">Cloudflare 官方博客原文</a> · <a href="https://github.com/cloudflareresearch/infire" target="_blank" rel="noopener noreferrer">cloudflareresearch/infire (GitHub)</a> · <a href="https://github.com/cloudflareresearch/infire/blob/main/docs/disagg-pd.md" target="_blank" rel="noopener noreferrer">Infire 分离式 PD 架构文档 (disagg-pd.md)</a> · <a href="https://docs.rs/mooncake-rs/" target="_blank" rel="noopener noreferrer">mooncake-rs (docs.rs)</a> · <a href="https://github.com/kvcache-ai/Mooncake" target="_blank" rel="noopener noreferrer">kvcache-ai/Mooncake (GitHub)</a></p>
