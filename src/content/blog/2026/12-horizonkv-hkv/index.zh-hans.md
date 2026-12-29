---
title: "HorizonKV（HKV v0.9.0）深度解析：通过分层 NVMe KV 卸载在消费级硬件上跑出百万 Token 长上下文"
description: "深入解析 HorizonKV（HKV v0.9.0，MIT）：以 L0–L4 分层 KV Cache 卸载实现 O(1) GPU 显存与主内存占用、Box-cap-Ball + Jensen 数学界线、融合 FlashDecode 与磁盘流式 .mbox 残差、Zig SIMD RHT/WHT 量化与 AES-256-GCM 加密，以及 RULER 32K/64K、LongBench v2、百万 Token Qwen4-35B-A3B 基准实测与诚实限制。"
pubDate: 2026-12-30T00:45:00+01:00
category: "AI Systems"
tags: ["HorizonKV", "KV Cache", "LLM Inference", "NVMe Offloading", "Long Context", "Zig", "Open Source"]
keywords: ["HorizonKV", "HKV v0.9.0", "KV cache offloading", "NVMe KV cache", "长上下文推理", "RULER 64K", "LongBench v2", "WHT quantization", "FlashDecode", "AES-256-GCM", "MLA", "GQA", "1M context", "SBOX-8", "Zig SIMD", "Qwen4-35B-A3B"]
featured: false
author: "Alex.Hsiao"
readTime: "12 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "HorizonKV（HKV）封面图：呈现 610K MLA 冷查询、131K 实时 AES-256-GCM 加密开销与百万 Token Qwen4-35B GPU 内存缩放的官方基准图表"
---

# HorizonKV（HKV v0.9.0）深度解析：通过分层 NVMe KV 卸载在消费级硬件上跑出百万 Token 长上下文

大语言模型（LLM）在生成每个新词时，依赖 **KV Cache（Key-Value 缓存）**来记住前面读过的上下文——你可以把它想象成夹在厚重小说里的**便利贴书签**，让模型不必每写一个字就从第 1 页重头读起。然而这些书签会随上下文长度 $T$ 线性膨胀（$O(T)$），这也是百万 Token 提示词会迅速撑爆消费级显卡的原因。[**HorizonKV（`ashhart/HKV`，v0.9.0，MIT）**](https://github.com/ashhart/HKV) 把推理环境比喻成一间实体办公室：**GPU VRAM（显存）**是空间有限的**桌面**，**Host RAM（主机内存）**是旁边的**活动推车**，而 **NVMe（非易失性内存高速接口）SSD（固态硬盘）**则是**大型档案仓库**。通过将活跃书签严格限制在 **$O(1)$**（常数大小，不随上下文长度增长）的桌面上，并以压缩且具数学界线保证的箱子从仓库按需取用，HorizonKV 能在 `Qwen4-35B-A3B` 上以 **`51.83 MiB`** 的活跃 full-attention GPU KV 缓存（较原厂 `25.00 GiB` 缩小 **`493.9×`**）撑住 **`1,048,576` 个 Token**，且块边界常驻 Host RAM 为 **`0.0000 GiB`**，并维持 **`8/8`（`100.0%`）** 的大海捞针召回率。

<p class="mfig-source-note"><span class="mfig-source-label">官方原文来源</span> <a href="https://github.com/ashhart/HKV" target="_blank" rel="noopener noreferrer">ashhart/HKV (GitHub)</a> · <a href="https://github.com/ashhart/HKV/releases/tag/v0.9.0" target="_blank" rel="noopener noreferrer">HorizonKV v0.9.0 Release</a> · <a href="https://github.com/ashhart/HKV/blob/main/TECHNICAL_REPORT.md" target="_blank" rel="noopener noreferrer">TECHNICAL_REPORT.md</a> · <a href="https://github.com/ashhart/HKV/blob/main/SECURITY.md" target="_blank" rel="noopener noreferrer">SECURITY.md</a> · <a href="https://github.com/ashhart/HKV/blob/main/SESSION_FORMAT.md" target="_blank" rel="noopener noreferrer">SESSION_FORMAT.md</a> · <a href="https://github.com/ashhart/HKV/blob/main/WINDOWS.md" target="_blank" rel="noopener noreferrer">WINDOWS.md</a> · <a href="https://github.com/ashhart/TensorFold/pull/12429" target="_blank" rel="noopener noreferrer">ashhart/TensorFold PR #12429</a> · <a href="https://arxiv.org/abs/2404.06654" target="_blank" rel="noopener noreferrer">RULER: What's the Real Context Size of Your Long-Context Language Models?</a> · <a href="https://arxiv.org/abs/2412.15204" target="_blank" rel="noopener noreferrer">LongBench v2: Towards Deeper Understanding and Reasoning on Realistic Long-context Multitasks</a> · <a href="https://arxiv.org/abs/2504.19874" target="_blank" rel="noopener noreferrer">TurboQuant: Online Vector Quantization with Near-optimal Distortion Rate</a> · <a href="https://arxiv.org/abs/2406.03482" target="_blank" rel="noopener noreferrer">QJL: 1-Bit Quantized JL Transform for KV Cache Quantization with Zero Overhead</a> · <a href="https://arxiv.org/abs/2404.00456" target="_blank" rel="noopener noreferrer">QuaRot: Outlier-Free 4-Bit Inference in Rotated LLMs</a> · <a href="https://arxiv.org/abs/2401.18079" target="_blank" rel="noopener noreferrer">KVQuant: Towards 10 Million Context Length LLM Inference with KV Cache Quantization</a> · <a href="https://arxiv.org/abs/2511.11907" target="_blank" rel="noopener noreferrer">KVSwap: Disk-aware KV Cache Offloading for Long-Context On-device Inference</a></p>

<section class="mfig-lead">
  <div class="mfig-lead-head">
    <span class="card-tag">30 秒重点总览 // HORIZONKV (HKV v0.9.0 · MIT)</span>
    <p class="mfig-lead-kicker">专为冻结权重预训练 Transformer 设计的 L0–L4 分层 KV 缓存卸载系统：将活跃 GPU VRAM 与 Host RAM 严格控制在 O(1)，冷数据以纯 Zig SIMD、融合 FlashDecode 与可选 AES-256-GCM 加密归档至 NVMe。</p>
    <h3 class="mfig-lead-title">驱动 HKV v0.9.0 的三大工程突破。</h3>
    <p class="mfig-lead-sub">免重训练、可复现验证的实测验证记录，横跨 Apple Silicon MLX、PyTorch CUDA/ROCm 与 Windows 11。</p>
  </div>
  <div class="mfig-lead-grid">
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18"/><path d="M8 15h8"/></svg></div>
      <div class="mfig-tag">01 / O(1) 内存占用</div>
      <h4>百万 Token 下缩减 493.9× GPU KV</h4>
      <p>Qwen4-35B-A3B 由原厂 25.00 GiB full-attention KV 降至 51.83 MiB 活跃 GPU KV，块边界 Host RAM 为 0.0000 GiB。</p>
      <div class="mfig-meta">1,048,576 TOK · 8/8 召回</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/></svg></div>
      <div class="mfig-tag">02 / 融合 FLASHDECODE</div>
      <h4>冷解码最高加速 35.1×</h4>
      <p>Split-K Metal/HIP/CUDA 内核融合零丢弃矩量残差与磁盘流式 .mbox，让 GQA/MHA Host RAM 骤降 65.6×–65.8×。</p>
      <div class="mfig-meta">V0.8.0 · KL 最高降低 21.2×</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/></svg></div>
      <div class="mfig-tag">03 / ZIG 核心 + AEAD</div>
      <h4>零 OpenSSL SIMD 与 AES-256-GCM</h4>
      <p>可选纯 Zig 原生核心带来 SBOX-8 4.81×–5.27× MLA 冷查询加速，实时加密预填充开销由 +24.01% 降至 +12.20%。</p>
      <div class="mfig-meta">V0.9.0 · 2026-12-29</div>
    </div>
  </div>
</section>

<figure class="mfig"><img src="/images/horizonkv-hkv/official-v021-flat-kv.avif" alt="HorizonKV v0.2.1 官方基准横幅，展示至 1,048,576 Token 时保持平坦的 30.97 GiB GPU 内存与线性飙升至 57.59 GiB 的原厂对比" width="1200" height="675" loading="lazy" /><figcaption>HorizonKV v0.2.1 官方视觉：百万 Token 上下文下的平坦 GPU 内存曲线与原厂线性增长对比。来源：<a href="https://github.com/ashhart/HKV" target="_blank" rel="noopener noreferrer">ashhart/HKV</a>。</figcaption></figure>

---

## 1. 起源背景与为何需要分层 KV 卸载

**HorizonKV**（`ashhart/HKV`，Python 包名 `horizonkv`，CLI 命令 `hkv`）是由开发者 **Ash（`ashhart`）** 打造的 MIT 许可系统库，公开 git 历史自 `v0.1.0`（`2026-12-26`）开始，从作者私有研发工作区 `PALIMPSEST-LM`（2026 年 7 月启动）整理导出。截至 **`v0.9.0`**（`2026-12-29`），项目已累计 **806 颗星、84 次 Fork**，并通过 [**TensorFold Draft PR `#12429`**](https://github.com/ashhart/TensorFold/pull/12429) 将其 Zig radix 冷层集成至 `--horizon-kv DIR`。

为什么不直接把旧 Token 丢弃或压缩在 GPU 里面就好？因为精确的**因果自注意力（causal self-attention）**面临 **$\Omega(T)$**（至少线性增长的下界）的**通信复杂度下界**：只要任何一个过去的细节——例如埋藏在 674,085 个 Token 之前的密码——未来可能被问到，单纯删掉书签终究会导致模型遗忘事实。HorizonKV 直接挂载于**冻结权重的预训练 Transformer**（免重训、免微调），承认 $O(T)$ 数据一定得存在某个地方——只是不该霸占昂贵的 GPU 桌面。

整体技术栈包含：
- **Python（`>=3.10`，最高测至 `3.14.5`）**：负责缓存挂载、调度与 MLX／PyTorch 适配层。
- **可选纯 Zig 原生核心（`Zig 0.17+`）**：零外部 C 或 OpenSSL 依赖（可通过 `HKV_DISABLE_NATIVE=1` 自动回退至 NumPy），并运用 **SIMD（单指令多数据）** 向量运算加速并行处理。
- **可选 GPU 内核**：Metal **FlashDecode（Split-K）**（`palimpsest/mlx_x0/flash_decode.py`）与跨平台 HIP/CUDA FlashDecode（`horizonkv/csrc/flash_decode_int8.cu`）。FlashDecode（Split-K）会将长上下文注意力切分至多个 GPU 线程块／warp，再通过在线 log-sum-exp 合并部分结果，保持单步解码的高并行效率。

---

## 2. 架构设计：桌面、推车与大型档案仓库

HorizonKV 将 Transformer 的 KV 缓存划分为四个明确层级（**`L0` / `L1` / `L2` / `L4`**，刻意省略 `L3` 层）：

- **`L0`（Attention Sinks，注意力锚点）：** 序列最开头的少数 Token，永久固定在 GPU VRAM 中，确保 Softmax 数值稳定。
- **`L1`（Hot Sliding Window，热滑动窗口）：** 最近的 Token 直接留在 GPU 上，让局部语法与即时推理无需等待磁盘 I/O。
- **`L2`（Active Working Set，活跃工作集）：** 按需从冷仓库调阅回 GPU 桌面的相关历史 Token。
- **`L4`（Cold NVMe Archive，冷归档层）：** 严格 $O(T)$ 的量化压缩块，存于 NVMe SSD（或在 `tier_policy="ram_first"` / `"auto"` 时使用 Host RAM），并通过 `O_DIRECT`（Linux）、`F_NOCACHE`（macOS）或 `POSIX_FADV_DONTNEED` 绕过操作系统页缓存，避免隐性塞爆主内存。

<figure class="mfig"><img src="/images/horizonkv-hkv/fig01-hkv-tier-architecture.svg" alt="HorizonKV L0/L1/L2/L4 分层内存架构图，展示 O(1) GPU VRAM 锚点／热窗口／工作集、O(1) Host RAM 缓冲区与 O(T) NVMe SSD 归档文件（.blk、.box、.sbox、.mbox、.hkvnode）" width="920" height="420" loading="lazy" /><figcaption>HorizonKV L0–L4 分层 KV 架构：以 O(1) 的 GPU VRAM 与 Host RAM 搭配 O(T) 的量化冷 NVMe 归档层（.blk、.box、.sbox、.mbox 与 .hkvnode）。</figcaption></figure>

### 读懂注意力架构家族（`MHA`、`GQA`、`MLA`、`SSM`）

不同 LLM 家族存放“书签”的方式不同，HorizonKV 因此为各自设计对应的冷归档格式：

- **MHA（Multi-Head Attention，多头注意力）：** 每个 Query 头都拥有独立的 K/V 头（例如 `Phi-3.5-mini`，共 32 个 KV 头，缓存非常庞大）。
- **GQA（Grouped-Query Attention，分组查询注意力）：** 多个 Query 头共用一组 KV 头（如 `Llama-3.1-8B`、`Qwen2.5-7B-1M`），可显著缩小 KV 体积。
- **MLA（Multi-Head Latent Attention，多头潜在注意力）：** 见于 `DeepSeek-V2/V3/R1` 与 `Kimi-K2`。将 K 与 V 压缩成共用的低秩潜在向量 `c_KV`（潜在维度 $d_c = 512$），再加上解耦的旋转位置键 `k_pe`（旋转位置维度 $d_{\text{pe}} = 64$）。在 **Absorbed MLA（吸收式 MLA）** 中，投影矩阵 $W_{UK}$ 会被并入 Query 投影，让注意力直接作用于 `c_KV`——不仅避免展开 KV，更解锁了 **0 字节额外磁盘开销的矩量残差**。
- **SSM（State-Space Model，状态空间模型）混合架构：** 例如 `Qwen4-35B-A3B` 结合了 30 层线性注意力 `GatedDeltaNet` 循环层（固定状态仅 `61.55 MiB`）与 10 层配备 **`QSAIndexer`**（4-token 稀疏块选择器）的 `full_attention` 层。需留意 SSM 隐藏状态无法任意回退至文档中段的修改点，否则仍需重新预填充。

### 磁盘归档文件格式一览

| 扩展名 | 在档案仓库中的角色 | 关键技术细节 |
| :--- | :--- | :--- |
| **`.blk`** | 压缩打包的冷 KV 块（`B=16` 个 Token） | 支持 `int8`、`wht4` 或 `wht3` 格式 |
| **`.box` / `.mla.box`** | 块层级边界框索引记录 | 记录 `k_min`、`k_max`、`k_mu`、`v_bar`、缩放与半径（`4d + 10` 字节） |
| **`.sbox` / `.mla.sbox`** | **SBOX-8** 第二层超级边界框 | 每 8 个冷块汇总为一组，让冷 NVMe 索引读取量降低 `5.59×–14.39×` |
| **`.mbox`** | 磁盘流式 **Value Moment Residual（数值矩量残差）** 框 | 将 GQA/MHA 被修剪尾段的摘要存于 NVMe，Host RAM 大降 `65.6×–65.8×` |
| **`.hkvnode`** | 不可变前缀树共享节点 | 160 字节头 + 链式 SHA-256 键（用于 TensorFold 集成） |

---

## 3. 核心算法与系统创新

### 3.1 Box-cap-Ball + Jensen 数学界线与零丢弃矩量残差

在庞大档案仓库里找资料，聪明的做法是先看**两段式文件夹标签**再决定要不要搬箱子。HorizonKV 的 **DC-Box（Dual-Channel Box-Midpoint Pruning，双通道边界框中点修剪）** 同时利用向外舍入的坐标上界（**`UB`**＝最坏情况上限）与块中点估计值（**`Midpoint`**＝快速平均估值）排序冷块。

在 `horizonkv/eps_attention.py` 与 `horizonkv/_native/hkv_eps.zig` 中，**定理 1** 将坐标框上界（`UB_box`，延伸自 Quest ICML 2024 与 ArkVale NeurIPS 2024）与欧氏球上界（`UB_ball`）取交集，并加上 Higham float32 累积舍入安全边际 $c_d = (d + 4) \cdot 2^{-22}$，搭配 Softmax 分母 $Z_b = \sum_{i \in b} \exp(s q^\top k_i)$ 的精确 **Jensen 下界** $L_b^J(q)$。**定理 2b**（自归一化凸包凭证）进一步把平均 L2 输出误差上界凭证由 `124.6` 收紧至 **`12.9112`**，达成 **`24/24`（`0.0%` 违规）**（`mean_actual_l2 = 0.058732`）。

实务上更关键的是 **Zero-Drop Value Moment Residual（零丢弃数值矩量残差）**——你可以把它想象成一张**给所有“没从书架抽出来”的箱子准备的单行统计卡**，让未读取的块依然在 Softmax 里占有一席之地。传统做法把未被挑选的冷块直接归零丢弃，容易扭曲 Softmax 的分子与分母；HorizonKV 则通过 4 行在线 log-sum-exp 更新，把所有被修剪的冷块合并成一组虚拟键值对 $(\bar{v}_{\text{res}}, \log \tilde{Z}_P)$。

### 3.2 Absorbed MLA 的零字节残差与 RoPE 不变 Gibbs 校准

在 **Absorbed MLA** 中，`c_KV` 同时扮演键与投影前的值，因此 `.mla.box` 中点天生就足以构造被修剪尾段的残差——**额外磁盘占用为 `0 B`、Host RAM 占用为 `0.00 MiB`**，并在乘以 **$W_{UV}$**（数值升维投影矩阵）之前完成合并。

为避免每个输出 Token 都访问 NVMe，HorizonKV 每隔 `refresh_interval` 步（如 `ri=16` 或 `ri=32`）才更新一次活跃冷集合。两次更新之间，通过 **命题 1（Gibbs 变分恒等式）** 直接在 GPU 上重新校准残差权重（读取 NVMe `0 B`）。**`v0.8.0`** 修正了一项关键相位问题：**RoPE（旋转位置编码）**就像**翻页时会跟着转动的时钟指针**，会随 Token 位置旋转查询与键向量，因此 16 个 Token 后重复使用旧摘要会产生漂移；通过将 Gibbs 有效对数计数严格锚定在**无 RoPE 的内容通道** $q_{\text{abs}}^\top c_{\text{res}}$（`q_abs` 为未旋转内容查询、`c_res` 为残差潜在中心点）上，彻底消除了 `ri=16` 下的旋转相位干扰。

### 3.3 流式均值置中 RHT/WHT + Lloyd-Max + QJL

Transformer Key 向量中的极端离群值（outliers）会让低位元量化失真。HorizonKV 先扣除每组冻结的平均值（GQA 取前 64 个冷 Token，MLA 取首次冷写入），利用 Softmax 平移不变性消除强烈的 post-RoPE **DC**（直流／常数键均值偏置）偏移（在 `Qwen2.5-7B-Instruct-1M-4bit` 第 0 与 27 层实测 $\|\mu_K\| / \|K - \mu_K\|$ 高达 **`39.49×`**）；接着套用 **RHT（Randomized Hadamard Transform，随机化 Hadamard 变换）／WHT（Walsh-Hadamard 变换；`FWHT` 为快速 WHT）**——就像**装箱前把杂乱扑克牌彻底洗匀**——再搭配高斯优化 **Lloyd-Max** 量化码本（`2/3/4-bit`）与可选 1-bit **QJL（Quantized Johnson-Lindenstrauss）** 符号投影残差。

对于非 2 的幂次维度（如 `Phi-3.5` 的 `96`），**零填充切块**会拆解为 `(64, 32)` 以利 Zig SIMD 加速。Stage-2 评分亦直接在旋转空间完成（`rotated_wht_max_err = 2.48e-05`），让 `ri=1` WHT-4/3 解码提速 `1.40×–1.45×`。

| 模型架构／维度 | `fp16` | `int8` | `wht4` | `wht3` | `wht4` 相较 `fp16` | `wht3` 相较 `fp16` |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| GQA `head_dim=128` (K+V) | `512 B` | `264 B` | `132 B` | `100 B` | **`3.88×`** | **`5.12×`** |
| Phi-3.5 `head_dim=96=(64,32)` (K+V) | `384 B` | `200 B` | `104 B` | `80 B` | **`3.69×`** | **`4.80×`** |
| DeepSeek MLA `d_c=512, d_pe=64` | `1,152 B` | `584 B` | `296 B` | `224 B` | **`3.89×`** | **`5.14×`** |

### 3.4 纯 Zig 原生核心、`O_DIRECT`、加密与生态集成

- **纯 Zig 原生核心（`horizonkv/_native/`）：** 零 OpenSSL／外部 C 依赖，通过 `hkv_native.h` 导出 23 个 C99 接口（CI 以 `-Wall -Wextra -Werror` 严格检查）。内含多线程 `Aes256Gcm`（失败时调用 `secureZero`）、16 线程 `4 KiB` 分条 POSIX `pread()` 与 `@Vector(4, f32)` SIMD 运算。
- **Linux `O_DIRECT` 弹跳缓冲池（PR `#45`）：** 把 **`O_DIRECT`** 想象成把箱子直接搬到桌上，不在操作系统的页缓存走廊里多印一份副本。通过线程本地对齐 `mmap` 缓冲区，冷 NVMe I/O 加速 **`1.89×–2.87×`**。
- **AEAD 加密与持久化（`SECURITY.md`）：** 支持会话级 **AES-256-GCM**（**AEAD** 认证加密）+ **HKDF-SHA256** 子密钥 + HMAC-SHA256 清单签名 + `write_epoch` / `epoch_floors` 防重放，并在 `close()` 时执行 **Crypto-Shredding（密码学销毁）**——就像用一次性挂锁锁上档案柜，关闭时立刻把钥匙融化，覆写内存中的临时密钥，使残留在 NAND 闪存上的密文无法复原。原子化 `gen_<id>/` 目录与 `_L4FDPool`（默认最多 256 个打开文件描述符）让 `Phi-3.5`（1,024 组）也能稳定运行。
- **Agent KV 折叠与 vLLM v1 连接器：** `horizonkv/kv_folding.py` 支持 `file:*`、`think:*`、`tool:*` 区段取代与对数质量折叠，在 5 文件多重编辑加已关闭 `<think>` 轨迹上达成 **`12.41×`** 压缩率（相对 `fp16`）。实验性 vLLM v1 `KVConnectorBase_V1` 已于 `vLLM 0.36.0`（A40 48 GB、`DeepSeek-V2-Lite-Chat` bf16、`16K` 冷加载 `894–902 ms`）通过实测。

---

## 4. 标准外部基准测试（`v0.9.0`：RULER 与 LongBench v2）

所有 Apple Silicon MLX 与 MPS 数据均于 **Apple M5 Max（`128 GiB` 统一内存）** 实测（`Python 3.14.5`、`MLX 0.33.0`、`PyTorch 2.15.0`、`Zig 0.17.0`），并由 `python -O scripts/verify_receipts.py` 逐格核对 `reports/` 内的 JSON 验证记录。

`v0.9.0` 新增 **5 项官方 RULER 任务**（`niah_multikey_2` [MK-2]、`niah_multivalue` [MV]、`niah_multiquery` [MQ]——皆属 **NIAH［Needle-in-a-Haystack，大海捞针］** 变体——以及 4 跳变量追踪 [`VT`]、常见词抽取 [`CWE`]）以及分层抽样的 11 题 6 领域 **`THUDM/LongBench-v2`**（`10K–48K` Token）。

<figure class="mfig"><img src="/images/horizonkv-hkv/fig02-ruler-longbench-benchmark.svg" alt="比较 HorizonKV v0.9.0 与原厂 Full KV 及 StreamingLLM 在 Qwen4-35B-A3B、DeepSeek-V2-Lite MLA 与 Qwen2.5-7B-1M GQA 上的 RULER 32K/64K 与 LongBench v2 成绩图表" width="920" height="400" loading="lazy" /><figcaption>HorizonKV v0.9.0 官方标准基准：RULER 32K/64K 准确率、LongBench v2 表现与 GPU KV 内存缩减幅度。</figcaption></figure>

| 模型与组别 | 上下文 | RULER | MK-2 / MV / MQ / VT / CWE (%) | LongBench v2 | GPU KV (MiB) | Host L4 (MiB) | NVMe L4 (MiB) | Prefill (tok/s) | Decode (tok/s) | Peak GPU (GiB) |
| :--- | ---: | ---: | :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| `Qwen4-35B-A3B · stock_full_kv` | 32K | 100.0% | 100.0/100.0/100.0/100.0/100.0 | 6/11 (54.55%) | 803.75 | 0.00 | 0.00 | 2,799.3 | 68.35 | 31.63 |
| **`Qwen4-35B-A3B · hkv_qwen4_l4`** | 32K | **90.0%** | 50.0/100.0/100.0/100.0/100.0 | **6/11 (54.55%)** | **51.52** | 0.03 | 342.30 | 2,509.5 | 60.57 | 31.17 |
| `Qwen4-35B-A3B · stock_full_kv` | 64K | 87.5% | 50.0/100.0/100.0/87.5/100.0 | 6/11 (54.55%) | 1,614.38 | 0.00 | 0.00 | 2,320.6 | 63.62 | 32.82 |
| **`Qwen4-35B-A3B · hkv_qwen4_l4`** | 64K | **86.5%** | 50.0/100.0/100.0/87.5/95.0 | **6/11 (54.55%)** | **51.30** (`31.5×`) | 0.04 | 689.83 | **2,371.0** | 55.43 | 32.73 |
| `DeepSeek-V2-Lite MLA · stock_full_kv` | 32K | 62.5% | 50.0/100.0/100.0/62.5/0.0 | 1/11 (9.09%) | 8,694.00 | 0.00 | 0.00 | 1,066.0 | 24.91 | 25.70 |
| `DeepSeek-V2-Lite MLA · hkv_drop_int8` | 32K | 52.5% | 50.0/87.5/100.0/25.0/0.0 | 2/11 (18.18%) | 45.21 | 0.00 | 544.95 | 788.3 | 18.99 | 13.75 |
| **`DeepSeek-V2-Lite MLA · hkv_v08_res_wht4`** | 32K | **55.0%** | 50.0/87.5/100.0/37.5/0.0 | **2/11 (18.18%)** | **44.45** (`195.6×`) | **0.00** | **305.81** (`1.78×`) | 889.6 | 20.73 | **11.64** |
| `Qwen2.5-7B-1M GQA · stock_full_kv` | 32K | 72.0% | 100.0/100.0/100.0/50.0/10.0 | 3/11 (27.27%) | 1,803.20 | 0.00 | 0.00 | 1,817.1 | 68.93 | 7.83 |
| `Qwen2.5-7B-1M GQA · streaming_llm (L4-off)` | 32K | 25.0% | 0.0/75.0/50.0/0.0/0.0 | 3/11 (27.27%) | 41.32 | 0.00 | 0.00 | 2,328.2 | 80.42 | 5.08 |
| `Qwen2.5-7B-1M GQA · hkv_drop_int8` | 32K | 55.0% | 100.0/75.0/75.0/25.0/0.0 | 3/11 (27.27%) | 44.83 | 0.19 | 963.59 | 1,844.9 | 23.14 | 4.84 |
| `Qwen2.5-7B-1M GQA · hkv_v08_res_wht4` | 32K | 53.5% | 100.0/62.5/75.0/25.0/5.0 | 3/11 (27.27%) | 45.58 | 0.30 | 637.38 | 1,162.3 | 11.54 | 4.83 |
| `Qwen2.5-7B-1M GQA · stock_full_kv` | 64K | 63.5% | 100.0/87.5/100.0/25.0/5.0 | 3/11 (27.27%) | 3,627.40 | 0.00 | 0.00 | 1,152.2 | 52.98 | 11.34 |
| `Qwen2.5-7B-1M GQA · streaming_llm (L4-off)` | 64K | 35.0% | 0.0/62.5/87.5/25.0/0.0 | 3/11 (27.27%) | 41.32 | 0.00 | 0.00 | 2,308.9 | 78.53 | 5.08 |
| **`Qwen2.5-7B-1M GQA · hkv_drop_int8`** | 64K | **63.5%** | 100.0/87.5/100.0/25.0/5.0 | **3/11 (27.27%)** | **44.90** (`80.8×`) | 0.21 | 1,964.72 | 1,148.7 | 12.03 | 5.59 |
| `Qwen2.5-7B-1M GQA · hkv_v08_res_wht4` | 64K | 47.5% | 50.0/75.0/87.5/25.0/0.0 | 3/11 (27.27%) | 45.62 | 0.32 | 1,299.59 (`1.51×`) | 936.9 | 10.23 | 5.44 |

结果清楚揭示两项结论：
1. **`Qwen4-35B-A3B` 在 LongBench v2 上 `11/11` 与原厂完全一致**（GPU KV `50.46` vs `478.98 MiB`），RULER `64K` 仅差 1 个百分点（`86.5%` vs `87.5%`），GPU KV 却缩小 **`31.5×`**。
2. **纯 GPU 逐出会摧毁检索能力：** `streaming_llm` 在 `Qwen2.5-7B-1M` 的 RULER `32K/64K` 跌至 `25.0%/35.0%`；反观 `hkv_drop_int8` 以少 **`80.8×`** 的 GPU KV（`44.90 MiB`）完全持平原厂 **`63.5%`**。在 `DeepSeek-V2-Lite` MLA 上，`hkv_v08_res_wht4` 将 GPU KV 压缩 **`195.6×`**、NVMe 空间缩减 **`1.78×`**，RULER 表现亦优于 `hkv_drop_int8`（`55.0%` vs `52.5%`）。

---

## 5. 百万 Token（`1,048,576`）Apple Silicon 实测

在 **`Qwen4-35B-A3B`** 推进至 **`1,048,576` Token** 时，平坦 $O(1)$ 与线性 $O(T)$ 内存的差距一目了然。

<figure class="mfig"><img src="/images/horizonkv-hkv/official-v030-1m-scaling.avif" alt="HorizonKV v0.3.0 官方百万 Token Apple Silicon 基准图，展示 GPU 内存缩放与同步 83 ms 尖峰 vs 异步交错 15.6 ms p99 解码延迟" width="1200" height="581" loading="lazy" /><figcaption>HorizonKV v0.3.0 官方基准：1,048,576 Token GPU 内存缩放与解码延迟（同步 82.96 ms p99 尖峰 vs. 异步交错 15.60 ms p99）。来源：<a href="https://github.com/ashhart/HKV" target="_blank" rel="noopener noreferrer">ashhart/HKV</a>。</figcaption></figure>

| 指标（`Qwen4-35B-A3B` @ `1,048,576` Token） | 原厂 Full KV | HorizonKV（`L4` NVMe） | 变化／倍率 |
| :--- | ---: | ---: | :--- |
| 活跃 full-attention GPU KV | `25.00 GiB` | **`51.83 MiB`** | **`493.9×` 更小** |
| 总 GPU 缓存状态（含 30 层 SSM `61.55 MiB`） | `25.06 GiB` | **`113.38 MiB`** | 严格有界 |
| 峰值 MLX GPU 内存（预填充／探针后） | `57.59 GiB` | **`31.31 / 32.19 GiB`** | **`-45.6%` / `-44.1%`（`-25.40 GiB`）** |
| 块边界常驻 Host RAM | `0.00 GiB` | **`0.0000 GiB`** | $O(1)$ 仓库卸载 |
| 冷 NVMe 归档容量（`L4`） | `0.00 GiB` | `10.71 GiB` | 量化归档块 |
| 8 针召回率（`5%..95%`）／2 跳推理（相隔 `674,085` tok） | — | **`8/8 (100.0%)` / `True`** | 不存在事实防卫 = `True` |
| 预填充吞吐量（`chunk=1024`） | `554.3 tok/s` | `436.4 tok/s`（`40m 03s`） | 原厂之 `78.7%` |
| 解码（`ri=32`，同步无交错） | `36.4 tok/s` (`ri=1`) | `76.31 tok/s`, `p50=10.75 ms`, `p99=82.96 ms` | 刷新时出现尖峰 |
| **解码（`ri=32`，异步交错双缓冲）** | `36.4 tok/s` (`ri=1`) | **`82.98 tok/s`**, `p50=11.60 ms`, **`p99=15.60 ms`** | **`2.28×` 更快，`p99` 降 `5.32×`** |
| 解码（`ri=16`，异步交错，160 次刷新） | `36.4 tok/s` (`ri=1`) | **`80.27 tok/s`**, **`p99=15.71 ms`** | **较同步 `84.43 ms` 降 `5.37×`** |
| 解码（`ri=1`，同步每步更新） | `36.4 tok/s` | `12.7 tok/s` | 慢于原厂 GPU `36.4 tok/s` |
| 百万 Token 冷会话保存／打开／TTFT | 约 `31m 32s` 重算 | `8.81 s` / `14.94 ms` / **`859.1 ms`** | **总计 `874.1 ms` 恢复** |

通过**交错调度**异步双缓冲 NVMe 预取——就像**仓库跑腿员每个解码步骤提前只搬 1 层数据**，避免所有层同时涌进仓库——HorizonKV 达成 **`80/80` 次预取命中**（平均等待仅 **`0.003 ms`**），并彻底消除单纯同步刷新时出现的 `83 ms` 停顿 `p99` 尾端延迟尖峰。

---

## 6. `v0.8.0` 融合 FlashDecode、Zig `SBOX-8`、加密、逐层预填充与社区实测记录

<figure class="mfig"><img src="/images/horizonkv-hkv/fig03-1m-context-and-speedups.svg" alt="汇总 HorizonKV v0.8.0 融合 FlashDecode 加速（8.47x–35.1x）、65.6x–65.8x Host RAM 缩减、SBOX-8 冷查询加速（4.81x–5.27x）与 Zig AES-256-GCM 预填充开销图表" width="920" height="380" loading="lazy" /><figcaption>HorizonKV v0.8.0 与 v0.4.0 系统性能突破：融合 Metal FlashDecode、磁盘流式 .mbox、SBOX-8 冷查询与 Zig AES-256-GCM。</figcaption></figure>

### 6.1 `v0.8.0` 融合 FlashDecode 与磁盘流式 `.mbox`
*(113 个独立 Python/Zig 代码文件，无循环重复拼接，32 个未见过评估 Token，**`l4_frac=1.0`**［归档至 L4 的 KV 组比例；`1.0` 代表零丢弃］，`dropped_kv_tokens=0`)*

| 模型／架构 | 相较 `v0.7.0` 关键加速 | 质量（**KL 散度**／**PPL 困惑度**／Top-1） | Host RAM 与额外磁盘 |
| :--- | :--- | :--- | :--- |
| **`DeepSeek-Coder-V2-Lite` 16K MLA**（`stock_ppl=1.6115`，`4,387.50 MiB`） | 旋转空间直接评分：`ri=1` `wht4` **`1.40×`**（`3.16 → 4.42 tok/s`）、`wht3` **`1.45×`**（`3.25 → 4.71 tok/s`）；`mla_res_wht4_ri16` 达 `25.85 tok/s` | `mla_res_wht4_ri16`：KL 降 **`21.2×`**（`0.048122 → 0.002270`），top-1 `31/32 → 32/32`；`mla_res_int8`（`ri=1`）：KL 降 **`3.40×`**（`0.001418 → 0.000417`） | **`0.00 MiB` Host RAM**、**`0 B` 额外磁盘** |
| **`Qwen2.5-7B` 8K GQA**（`stock_ppl=20.1794`，`462.00 MiB`） | 融合 FlashDecode：`int8` **`8.47×`**（`3.30 → 27.96`）、`wht4` **`23.4×`**（`0.99 → 23.19`）、`wht3` **`24.6×`**（`0.96 → 23.57 tok/s`） | 同频 `ri=1`：KL 降 **`28.9%`**（`0.021208 → 0.015072`）；`ri=16`：`0.137992 → 0.132169`（`4.2%`） | `.mbox` Host RAM 降 **`65.6×`**（`27.54 → 0.42 MiB`） |
| **`Phi-3.5-mini` 8K 32 头 MHA**（`head_dim=96=(64,32)`，`1,024` 组，`stock_ppl=1.8715`，`3,168.00 MiB`） | 融合 FlashDecode：`int8` **`15.5×`**（`0.44 → 6.83`）、`wht4` **`35.1×`**（`0.16 → 5.61`）、`wht3` `0.16 → 5.49 tok/s` | 同频 `ri=1`：KL 降 **`2.96×`**（`0.022502 → 0.007599`，top-1 `32/32` vs `30/32`）；**`ri=16` 负结果：** 纯 RoPE MHA 漂移（`KL 0.173227` vs `0.115284`） | `.mbox` Host RAM 降 **`65.8×`**（`190.94 → 2.90 MiB`） |

*(注：**KL 散度［Kullback-Leibler divergence］** 衡量压缩模型的下一个 Token 概率分布与原厂 Full KV 的差距，越低代表越贴近原厂；**PPL［Perplexity，困惑度］** 则反映模型整体预测的不确定性。)*

### 6.2 Zig 原生核心（`v0.4.0`）、`SBOX-8`、三层帕累托权衡与实时 `AES-256-GCM`

| 实验项目 | 模式／变体 | 延迟／开销 | NVMe 索引读取／体积 | 内存与正确率 |
| :--- | :--- | ---: | ---: | :--- |
| **`32L × 610K` MLA 冷恢复**（`20.94 GiB` fp16 等效，合成 CPU 查询） | 平面 `.mla.box` Python v0.3 | 首次 `1,849.5 ms` | 读取 `1,343.82 MiB` | — |
| | 平面 `.mla.box` Zig `pread`+SIMD | `1,080.5 ms`（**`1.71×`**） | — | — |
| | **`SBOX-8` 磁盘模式（Zig）** | **`384.3 ms`**（**`4.81×`**） | **`240.35 MiB`**（**`5.59×`**） | `0.00 MiB` RAM，**`256/256`** |
| | **`SBOX-8` RAM 索引（Zig）** | **`381.1 / 339.2 ms`**（**`5.27×`**） | **`93.39 MiB`**（**`14.39×`**） | `167.96 MiB` RAM |
| **三层内存权衡**（`32L × 610K`，`SBOX-8`） | `nvme` / `auto (512 MiB)` / `ram_first (16 GiB)` | `450.3` / `419.3` / `282.1 ms`（`1.60×`） | 读取 `240.35` / `93.39` / `0.00 MiB` | RAM `0.00` / `167.96` / `12,373.95 MiB` |
| **131K 实时 `AES-256-GCM`**（`Qwen4-35B-A3B`） | Python/OpenSSL → **Zig 原生** | 预填充 **`+24.01% → +12.20% ± 1.02%`**；保存 **`2,031.1 → 744.6 ms`（`2.73×`）** | NVMe 仅增 `+0.47%` | 解码 `p50` `13.03` vs `13.02 ms`（`+0.01 ms`），`75.85 tok/s`，`p99=17.19 ms`，`0/384` 差异，`5/5` 防篡改通过 |

### 6.3 免校准 `layerwise` 预填充（`v0.5.0`）、DeepSeek-V3 `60L × 1M`（`v0.7.0`）与社区实测记录

- **逐层预填充（`horizonkv.prefill(..., mode="layerwise")`）：** `Qwen2.5-7B-Instruct-1M-4bit`（`32K` GQA，`l4_frac=1.0`）达 **`2,301.7 tok/s`**（较流式 `20.1` 快 **`114.5×`**、较原厂 `2,105.1` 快 **`1.09×`**），`8/8` 召回、GPU KV 仅 `41.32 MiB`（缩小 `43.4×`）、`0` 丢失 Token；`DeepSeek-Coder-V2-Lite-4bit`（`16K` MLA）达 **`1,579.1 tok/s`**（较流式快 **`30.1×`**），`7/8` vs 原厂 `6/8`，`15.71 MiB` GPU KV（缩小 `275.0×`）。
- **DeepSeek-V3 `60L × 1M` 预估冷存容量（`v0.7.0`）：** `fp16` 基准 `.blk` 为 **`64.37 GiB`**；`int8`（`1.97×`）降至 `32.63 GiB`（总计 `37.17 GiB`）；**`wht4`**（`3.89×`）降至 **`16.54 GiB`**（总计 `21.08 GiB`）；**`wht3`**（`5.14×`）降至 **`12.52 GiB`**（总计 `17.06 GiB`），三者皆 `8/8` 召回。
- **反饱和 `N=500` 事实 @ `64K`（`Meta-Llama-3.1-8B-Instruct`，旧版记录）：** *（专为避免简单基准全部拿满分而设计的高难度 500 条事实测试）* 原厂（`8,192 MiB`）`95.0%`（`19/20`，`19.37 s`）；`HKV+L4-NVMe`（`56.6 MiB` GPU KV、`2,231.1 MiB` NVMe）同为 **`95.0%`（`19/20`）**，耗时 `139.84 s`（慢 `7.2×`）；纯 GPU 逐出（无 L4、`H2O-int8`、`Stream-PyramidKV-int8`）全数跌至 **`0.0%`（`0/20`）**。

| 社区硬件／系统（`SBOX-8` 前平面 `.mla.box` 合成查询） | 工作负载 | GPU KV（缩减倍率） | 结果与观察 |
| :--- | :--- | ---: | :--- |
| **AMD Radeon RX 9070 XT `gfx1201`**（ROCm 7.2） | `610K × 60L` | `50.297 MiB`（`799.5×`） | `480/480` 召回、`0 B` Host RAM、平均 `7,337.69 ms` |
| **NVIDIA RTX 5070 12 GB**（Windows 11，`torch 2.11.0+cu128`） | `610K × 60L` | `50.228 MiB`（`800.6×`） | `480/480` 召回、`0 B` Host RAM、平均 `6,853.23 ms`；`v0.8.0` 测试 `198 passed, 56 skipped, 0 failed`，`16/16` 原生 FlashDecode（`sm_120`，`16K` 加速 `21.4×`） |
| **NVIDIA Tesla T4**（Kaggle CUDA 13.0） | `128K × 32L` | `26.784 MiB`（`172.0×`） | 交错更新将查询 `p99` 压低 **`10.48×`**（`3,089.06 → 294.63 ms`） |

---

## 7. 方法论修正、已知文档落差与诚实限制

1. **`v0.7.0 → v0.8.0` `can_flash` 错误修正：** `v0.7.0` 曾因将 `value_residual=True` 排除于 `can_flash` 之外，导致 GQA/MHA 残差组静默略过 `refresh_interval=16` 而以等效 `ri=1` 运行。`v0.8.0` 将残差合并融合进 `palimpsest_flash_decode_int8_v4`，让 `ri=16` 与 `ri=1` 站在公平基准线上——诚实暴露纯 RoPE MHA（`Phi-3.5`）在 `ri=16` 的旋转中心漂移（`KL 0.173227` vs `0.115284`），同时确认 `ri=1` 的真实优势与解耦 RoPE MLA 在 `ri=16` 下的 `21.2×` 改善。
2. **`README.md` 表格数量细微落差：** 基准区开头写着“All 24 benchmark tables ... checked by `scripts/verify_receipts.py`”（符合 `v0.9.0`），但下方复现指令仍写着“Verify all 22 README benchmark tables”（旧版残留文字）。
3. **`ClusteredBallBoxIndex` 精确修剪负结果：** 真实 `Qwen4-35B-A3B` `QSAIndexer` 键向量有效秩极高——代表信息几乎分散在每个维度方向上（`56.09–73.22 / 128`），几何边界框几乎无法排除任何块。因此精确分支定界仅能修剪 **`0.02%–0.04%`**（`<0.5%`，时间轴 **QBox**［查询窗口边界框］为 `0.00%`），尽管在低秩合成数据上超过 `70%`。正式环境因此改采双通道固定预算近似选取搭配零丢弃矩量残差。
4. **`wht4` 在纯 RoPE GQA 逐字数字上的取舍：** 在 `Qwen2.5-7B-1M` RULER `64K` 上，`hkv_v08_res_wht4` 由 `hkv_drop_int8` 的 `63.5%` 降至 **`47.5%`**——4-bit 量化虽省下 `1.51×` NVMe 空间且 LongBench v2 持平（`3/11`），但在随机 7 位数逐字精确比对上偶尔会出现单一数字舍入误差。
5. **外部 CUDA 硬件涵盖范围：** Apple Silicon `mps` 上的 `DeepseekV3ForCausalLM` 等价验证使用的是 **`float32` 合成随机权重**；多十亿参数预训练模型在 CUDA 上的端到端实测与多 GPU vLLM 集群基准仍属待测外部硬件范围。
6. **安全性边界（`SECURITY.md`）：** `encrypt_l4=False` 为默认值；逐笔 `epoch_floors` **无法**防止整份快照回滚攻击（需外部 KMS 单调计数器或密钥轮换）。CPython 不可变缓冲区、GPU 活跃 KV 与操作系统 swap 无法仅靠 Python 保证物理清零；此外 vLLM 连接器与 `hkv tf` 包装器皆**不支持**加密（采用 **fail-closed** 机制，直接拒绝运行而非静默降级为未加密）。
7. **GQA 默认 `l4_frac=0.50` 陷阱：** 若未明确传入 **`l4_frac=1.0`**，一半的 `(layer, KV group)` 不会被归档，被逐出的非锚点 Token 将永久丢失（`dropped_kv_tokens`）。此外非顺序流式 GQA `L2 → L4` 逐出会配置 `8 B/tok` 的 $O(T)$ 位置映射表，建议改用 `prefill(mode="layerwise")`。
8. **旧版 `v0.2.1` 之前的记录：** `phase9_deepseek_mla_receipt.json`、`phase8_qwen3_30b_moe_receipt.json` 与 `phase7_*` 早于 `v0.2.1`／`v0.4.0`／`v0.8.0` 修正且使用预计算的 **tomography（离线键值探测）** 结果，引用时请与新版数据明确区分。

---

## 专有名词与缩写速查表

| 类别 | 术语／缩写 | 白话说明 |
| :--- | :--- | :--- |
| **单位与指标** | **`MiB` / `GiB` / `KiB`** | 二进制内存单位（$2^{20}$ / $2^{30}$ / $2^{10}$ 字节）。 |
| | **`tok/s`** | 每秒处理或生成的 Token 数。 |
| | **`TTFT`** | Time to First Token（首字延迟）— 等待第一个回复 Token 出现的时间。 |
| | **`p50` / `p99`** | 单步解码延迟的中位数（`p50`）与第 99 百分位尾端延迟（`p99`）。 |
| | **`top-1`** | 预测概率最高的单一 Token 是否与基准组完全一致。 |
| | **`KL` / `PPL`** | **Kullback-Leibler 散度**（相对原厂的概率分布偏移，越低越好）与 **Perplexity 困惑度**（预测不确定性）。 |
| **格式与量化** | **`fp16` / `bf16` / `int8`** | 16 位浮点、Brain Float 16 与 8 位整数存储格式。 |
| | **`wht4` / `wht3`** | 经 Walsh-Hadamard 旋转后的 4-bit / 3-bit KV 量化格式。 |
| | **`RHT` / `WHT` / `FWHT`** | 随机／快速 Walsh-Hadamard 变换（通过正交旋转均匀分散离群值）。 |
| | **`SIMD`** | 单指令多数据（Single Instruction, Multiple Data）CPU 向量并行运算。 |
| | **`.xq`** | Zig radix 搜索使用的 `132 B/key` 精简 SIMD 筛选索引文件。 |
| **计算与后端** | **`CUDA` / `ROCm` / `HIP`** | 分别对应 NVIDIA（`CUDA`）与 AMD（`ROCm` / `HIP`）的 GPU 计算平台。 |
| | **`MLX` / `MPS`** | Apple Silicon 机器学习框架（`MLX`）与 PyTorch Metal 后端（`MPS`）。 |
| | **`sm_120` / `gfx1201`** | GPU 架构代号：NVIDIA Blackwell（`RTX 5070`）与 AMD RDNA 4（`RX 9070 XT`）。 |
| | **`FlashDecode` / `Split-K`** | 将长上下文注意力切分至多个 GPU 线程块，再以在线 log-sum-exp 合并的加速内核。 |
| **安全与系统** | **`NVMe`** | 非易失性内存高速接口（高速 SSD 协议）。 |
| | **`AEAD` / `AES-256-GCM`** | 认证加密与 256 位 AES-GCM 算法（兼具机密性与防篡改验证）。 |
| | **`HKDF-SHA256` / `HMAC-SHA256`** | 基于 SHA-256 的密钥派生函数与消息认证码。 |
| | **`KMS`** | 密钥管理服务（提供单调计数器或密钥轮替的外部服务）。 |
| | **`POSIX` / `pread` / `mmap`** | 标准操作系统 I/O 接口：指定偏移读取（`pread`）与内存映射（`mmap`）。 |
| | **`CLI` / `PR` / `CI` / `C99`** | 命令行界面、Pull Request、持续集成与 C99 ABI 标准。 |

---

## 8. 快速上手：安装、Python API 与 CLI

```bash
# 标准安装（或直接安装 GitHub main）
pip install horizonkv
# pip install git+https://github.com/ashhart/HKV.git

# 可选套件：Apple Silicon 开发 + 加密，或 CUDA FlashDecode
pip install -c constraints-apple-silicon.txt -e ".[dev,crypto]"
pip install -e ".[cuda]"
```

```python
import horizonkv

horizonkv.attach(
    model,
    nvme_dir="/tmp/hkv_l4",
    l4_frac=1.0,           # 重要：GQA 默认为 0.50，传入 1.0 以避免 dropped_kv_tokens
    value_residual=True,   # 启用零丢弃数值矩量残差
    cold_quant="wht4",     # "int8"（默认，逐字数字最准）、"wht4" 或 "wht3"
    encrypt_l4=True,       # 可选 AES-256-GCM AEAD 加密与 close() 密码学销毁
    sector_align=True,     # O_DIRECT／对齐 NVMe I/O
)

# 免校准顺序逐层预填充（消除 O(T) GQA 位置映射表）
horizonkv.prefill(model, doc_ids, cache, mode="auto")
```

常用 CLI 命令（`hkv`）：

```bash
hkv info                                         # 查看后端、Zig 原生核心与 GPU 支持状态
hkv run                                          # 运行单次 L4 卸载推理
hkv chat                                         # 交互式长上下文对话
hkv serve                                        # 启动本地 API 服务器
hkv wrap                                         # 包装既有 CLI 工作负载
hkv tf                                           # TensorFold 冷层包装器（不支持加密）
hkv verify-handoff <dir> --reference <ref_dir>   # 验证跨引擎会话 SHA-256 完整性
```

<p class="mfig-source-note"><span class="mfig-source-label">全部官方原文来源</span> <a href="https://github.com/ashhart/HKV" target="_blank" rel="noopener noreferrer">ashhart/HKV (GitHub)</a> · <a href="https://github.com/ashhart/HKV/releases/tag/v0.9.0" target="_blank" rel="noopener noreferrer">HorizonKV v0.9.0 Release</a> · <a href="https://github.com/ashhart/HKV/blob/main/TECHNICAL_REPORT.md" target="_blank" rel="noopener noreferrer">TECHNICAL_REPORT.md</a> · <a href="https://github.com/ashhart/HKV/blob/main/SECURITY.md" target="_blank" rel="noopener noreferrer">SECURITY.md</a> · <a href="https://github.com/ashhart/HKV/blob/main/SESSION_FORMAT.md" target="_blank" rel="noopener noreferrer">SESSION_FORMAT.md</a> · <a href="https://github.com/ashhart/HKV/blob/main/WINDOWS.md" target="_blank" rel="noopener noreferrer">WINDOWS.md</a> · <a href="https://github.com/ashhart/TensorFold/pull/12429" target="_blank" rel="noopener noreferrer">ashhart/TensorFold PR #12429</a> · <a href="https://arxiv.org/abs/2404.06654" target="_blank" rel="noopener noreferrer">RULER: What's the Real Context Size of Your Long-Context Language Models?</a> · <a href="https://arxiv.org/abs/2412.15204" target="_blank" rel="noopener noreferrer">LongBench v2: Towards Deeper Understanding and Reasoning on Realistic Long-context Multitasks</a> · <a href="https://arxiv.org/abs/2504.19874" target="_blank" rel="noopener noreferrer">TurboQuant: Online Vector Quantization with Near-optimal Distortion Rate</a> · <a href="https://arxiv.org/abs/2406.03482" target="_blank" rel="noopener noreferrer">QJL: 1-Bit Quantized JL Transform for KV Cache Quantization with Zero Overhead</a> · <a href="https://arxiv.org/abs/2404.00456" target="_blank" rel="noopener noreferrer">QuaRot: Outlier-Free 4-Bit Inference in Rotated LLMs</a> · <a href="https://arxiv.org/abs/2401.18079" target="_blank" rel="noopener noreferrer">KVQuant: Towards 10 Million Context Length LLM Inference with KV Cache Quantization</a> · <a href="https://arxiv.org/abs/2409.10516" target="_blank" rel="noopener noreferrer">RetrievalAttention: Accelerating Long-Context LLM Inference via Vector Retrieval</a> · <a href="https://arxiv.org/abs/2410.16179" target="_blank" rel="noopener noreferrer">MagicPIG: LSH Sampling for Efficient LLM Generation</a> · <a href="https://arxiv.org/abs/2410.05076" target="_blank" rel="noopener noreferrer">TidalDecode: Fast and Accurate LLM Decoding with Position Persistent Sparse Attention</a> · <a href="https://arxiv.org/abs/2407.00079" target="_blank" rel="noopener noreferrer">Mooncake: A KVCache-centric Disaggregated Architecture for LLM Serving</a> · <a href="https://arxiv.org/abs/2504.09936" target="_blank" rel="noopener noreferrer">KeepKV: Eliminating Output Perturbation in KV Cache Compression for Efficient LLMs Inference</a> · <a href="https://arxiv.org/abs/2511.11907" target="_blank" rel="noopener noreferrer">KVSwap: Disk-aware KV Cache Offloading for Long-Context On-device Inference</a> · <a href="https://www.alphaxiv.org/abs/2612.qcc" target="_blank" rel="noopener noreferrer">QCC-Transformer: bounded KV caching for long-context inference</a> · <a href="https://github.com/Marchematics/qcc-transformer" target="_blank" rel="noopener noreferrer">Marchematics/qcc-transformer</a></p>
