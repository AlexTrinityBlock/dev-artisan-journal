---
title: "NeuML Atto 超白话完全解析：840 个参数、4.7 KB 如何实现语义搜索？"
description: "一篇连非 ML 背景也能秒懂的 NeuML Atto 深度实战指南：从 840 参数（4.7 KB）到 28M 参数的 36 款 Apache-2.0 紧凑嵌入模型家族，完整拆解 Dense、Sparse 与 ColBERT 架构、互动实验室、BEIR 基准与可直接运行的代码。"
pubDate: 2026-11-30T01:03:37+01:00
category: "AI"
tags: ["NeuML", "Atto", "Embeddings", "RAG", "ColBERT", "txtai", "Information Retrieval"]
keywords: ["NeuML Atto", "轻量级嵌入模型", "ColBERT", "txtai", "BEIR 基准测试", "语义搜索", "RAG", "信息检索", "AI 工程师", "Production AI"]
featured: false
author: "Alex.Hsiao"
readTime: "11 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "NeuML Atto 官方发布主视觉：深色网络背景上展示模型规模从 840p、90K 一路扩展至 1M+ 节点，搭配 ATTO 字样"
---

# NeuML Atto 超白话完全解析：840 个参数、4.7 KB 如何实现语义搜索？

几乎每一篇 RAG 与向量检索教程，开头都暗含同一个前提：想让程序“看懂文本语义”，你至少得加载一个 23M 到 500M 参数的 Transformer 模型。2026 年 11 月，开源语义检索框架 [`txtai`](https://github.com/neuml/txtai) 背后的 **NeuML** 团队提出了一个非常反直觉的问题：**如果我们从第一性原理重新设计紧凑型嵌入模型，一个真正能做语义检索的模型，究竟能小到什么程度？**

他们给出的答案叫 **Atto**（取自国际单位制前缀 $10^{-18}$，延续 NeuML 先前 `Nano` → `Pico` → `Femto` 的超小模型命名序列）：一整套采用 **Apache-2.0** 开源协议、共 **36 个模型**的 Hugging Face 家族。规模从**仅有 840 个参数、磁盘只占 `4.7 KB`（比一封短邮件还小！）的 ColBERT 模型**，一直覆盖到在 BEIR 基准上**正面超越 `all-MiniLM-L6-v2` 的 17M～28M 稠密与稀疏模型**。

<p class="mfig-source-note"><span class="mfig-source-label">官方原文与源码</span> <a href="https://huggingface.co/blog/neuml/introducing-atto">Atto: Rethinking Compact Embedding Models（Hugging Face 官方博客）</a> · <a href="https://huggingface.co/collections/NeuML/atto-models">NeuML Atto 模型合集（共 36 个权重）</a> · <a href="https://huggingface.co/NeuML/atto-90k-2048d-embeddings/blob/main/modeling_atto.py">Atto 架构源码（<code>modeling_atto.py</code>）</a> · <a href="https://github.com/neuml/txtai"><code>neuml/txtai</code></a> · <a href="https://github.com/neuml/txtai/blob/master/examples/benchmarks.py">BEIR 评测脚本</a></p>

## 30 秒秒懂：用“小书桌、大档案柜”看穿 Atto 的核心秘密

哪怕你从未训练过嵌入模型，只要记住这一个生活类比，就能瞬间看懂 NeuML Atto 最关键的架构突破：

想象你请了一位记忆力超强的图书管理员，负责给整间图书馆建索引：
- **传统嵌入模型**坚持给管理员配一张体育馆大小的巨型书桌（`hidden_size = 768` 或 `1024`），从头到尾都在高维空间反复做 Attention 计算，参数动辄几千万到上亿。
- **NeuML Atto 直接把布局反过来：**它只给管理员一张**极窄、高效率的小书桌**（90K 模型内部 `hidden_size = 32`、1M～2M 模型 `128`，而 840 参数的 ColBERT 甚至只有 **`4` 维**！）用来阅读短语、理解上下文；等读懂之后，在出口处才接上一排**超宽的多抽屉档案柜**（`embedding_size = 2048` 或 `8192`），每个抽屉只负责留住整篇文档里最响亮、最鲜明的关键信号（**Max Pooling 最大池化**）。

由于最消耗参数的上下文计算被压进极窄的隐藏空间，只在最后一层线性展开，Atto 在 BEIR 三大数据集（`ArguAna`、`NFCorpus`、`SciFact` 平均 `nDCG@10`）交出了三个令人惊叹的成绩：

1. **`colbert-atto-840-8d`**（**840 个参数**，`4.7 KB` safetensors）：拿到 **0.3139**，以 **少 526 倍的参数**反超 442K 参数的 `bert-hash-pico`（`0.2947`）。
2. **`atto-90k-2048d`**（**90K 参数**，`357 KB` safetensors）：拿到 **0.4257**——体积比 23M 的 `all-MiniLM-L6-v2`（`0.4802`）**小约 256 倍**，却保留了 **88.7%** 的检索表现！
3. **`atto-17m-8192d`**（**17M 参数**，`67.8 MB`）：拿到 **0.5109**，用更少的参数直接击败 23M 参数的经典基线 `all-MiniLM-L6-v2`（`0.4802`）。

在拆解架构之前，先动手体验下方的 **互动实验室 01**：你可以按 Dense / Sparse / ColBERT 筛选或点击场景推荐，实时查看每个验证模型的真实磁盘体积、BEIR 得分、1 万篇文档的向量索引空间估算，并获取可直接复制运行的 Python 代码！

<section class="atto-lab" data-atto-explorer data-lang="zh-hans" aria-labelledby="atto-lab1-title">
  <div class="atto-lab-head">
    <div>
      <span class="atto-lab-kicker">LIVE INTERACTIVE LAB // 01 · 模型选型探索器与索引容量试算</span>
      <h3 class="atto-lab-title" id="atto-lab1-title">一次对比全部 26 款官方验证 Atto 与基线模型</h3>
      <p class="atto-lab-sub">点击上方分类或场景快捷按钮，并点击任意一行，即可实时查看真实磁盘权重大小、内部隐藏层与输出维度、BEIR 各项得分、索引空间权衡及对应 Python 代码。</p>
    </div>
    <span class="atto-lab-badge">交互工具 · HTML/CSS/JS</span>
  </div>
  <div class="atto-controls">
    <div class="atto-pill-group" role="group" aria-label="按模型类型筛选">
      <button type="button" class="atto-pill" data-atto-filter="all" aria-pressed="true">全部 (26)</button>
      <button type="button" class="atto-pill" data-atto-filter="dense" aria-pressed="false">Dense 稠密 (10)</button>
      <button type="button" class="atto-pill" data-atto-filter="sparse" aria-pressed="false">Sparse 稀疏 (2)</button>
      <button type="button" class="atto-pill" data-atto-filter="colbert" aria-pressed="false">ColBERT (7)</button>
      <button type="button" class="atto-pill" data-atto-filter="baseline" aria-pressed="false">基线对照 (7)</button>
    </div>
  </div>
  <div class="atto-preset-bar" role="group" aria-label="场景快速选型">
    <span class="atto-preset-label">快速推荐：</span>
    <button type="button" class="atto-preset-btn" data-atto-preset="colbert-atto-840-8d" aria-pressed="false">840 参数极限 (4.7 KB)</button>
    <button type="button" class="atto-preset-btn" data-atto-preset="atto-90k-2048d" aria-pressed="true">90K 明星稠密模型 (357 KB)</button>
    <button type="button" class="atto-preset-btn" data-atto-preset="colbert-atto-950k-128d" aria-pressed="false">950K 打平 4M ColBERT</button>
    <button type="button" class="atto-preset-btn" data-atto-preset="atto-2m-8192d" aria-pressed="false">2M 甜蜜点 (8.1 MB)</button>
    <button type="button" class="atto-preset-btn" data-atto-preset="atto-17m-8192d" aria-pressed="false">17M 超越 MiniLM</button>
    <button type="button" class="atto-preset-btn" data-atto-preset="atto-17m-8192d-sparse" aria-pressed="false">17M 潜在空间稀疏</button>
  </div>
  <div class="atto-table-wrap">
    <table class="atto-table">
      <thead>
        <tr>
          <th>模型名称</th>
          <th class="atto-num">参数量</th>
          <th class="atto-num">权重文件</th>
          <th class="atto-num">内部→输出维度</th>
          <th class="atto-num">词表</th>
          <th class="atto-num">BEIR 平均</th>
        </tr>
      </thead>
      <tbody data-atto-tbody></tbody>
    </table>
  </div>
  <div class="atto-inspector">
    <div class="atto-insp-top">
      <h4 class="atto-insp-name" data-atto-insp="name">NeuML/atto-90k-2048d-embeddings</h4>
      <a class="atto-insp-link" data-atto-insp-link href="https://huggingface.co/NeuML/atto-90k-2048d-embeddings" target="_blank" rel="noopener">打开 HF 模型卡 ↗</a>
    </div>
    <div class="atto-kpi-grid">
      <div class="atto-kpi">
        <span class="atto-kpi-label">参数量 / 磁盘体积</span>
        <span class="atto-kpi-val" data-atto-insp="params">90K</span>
        <span class="atto-kpi-sub" data-atto-insp="size">357 KB</span>
      </div>
      <div class="atto-kpi">
        <span class="atto-kpi-label">思考维度 → 存储维度</span>
        <span class="atto-kpi-val" data-atto-insp="arch">32d → 2048d</span>
        <span class="atto-kpi-sub" data-atto-insp="archSub">1层 · 词表 1K · Max</span>
      </div>
      <div class="atto-kpi">
        <span class="atto-kpi-label">BEIR 平均 nDCG@10</span>
        <span class="atto-kpi-val" data-atto-insp="beir">0.4257</span>
        <span class="atto-kpi-sub" data-atto-insp="beirSub">A:0.402 · N:0.268 · S:0.607</span>
      </div>
      <div class="atto-kpi">
        <span class="atto-kpi-label">相对 MiniLM (23M)</span>
        <span class="atto-kpi-val" data-atto-insp="ratio">88.7%</span>
        <span class="atto-kpi-sub" data-atto-insp="ratioSub">参数小 256×</span>
      </div>
    </div>
    <div class="atto-storage-bar">
      <label class="atto-slider-wrap">
        <span>文档库规模：</span>
        <input type="range" class="atto-slider" data-atto-docs min="1000" max="100000" step="1000" value="10000" />
        <span data-atto-docs-val>10,000 篇文档</span>
      </label>
      <span class="atto-storage-out" data-atto-storage>—</span>
    </div>
    <pre class="atto-snippet-box" data-atto-code></pre>
    <p class="atto-insp-note" data-atto-note></p>
  </div>
  <div class="atto-lab-foot">
    <span>LAB 01 · 数据核对自 huggingface.co/blog/neuml/introducing-atto 与各模型 config.json</span>
    <span>点击表格行或按 Enter 切换 · Apache-2.0 开源权重</span>
  </div>
</section>

---

## Atto 如何把模型压到极致还不丢智商？四个大白话核心设计

传统 BERT 类模型不断堆叠“全局 Self-Attention + 宽 MLP”，且从输入到输出维度始终绑定一致。一旦把这种结构硬缩到 36K～90K 参数，立刻会遇到两个硬瓶颈：第一，**光是词嵌入表（Embedding Table）就把参数预算吃光了**；第二，**被迫变窄的最终向量装不下多主题细节**。

NeuML 直接重写了底层积木。先看官方博客发布的高层架构图：

<figure class="atto-avif-fig">
  <img src="/images/neuml-atto/fig-official-architecture.avif" alt="NeuML Atto 官方架构图：Input Token Embeddings 经过 GatedConvAttentionMixer、PhaseGatedMoE、残差连接与 LayerNorm 堆叠层，再通过 Learned Dimensional Expansion 接入 Dense、Sparse 与 ColBERT 输出头" width="791" height="570" loading="lazy" />
  <figcaption><strong>NeuML Atto 官方架构图（已压缩原生 AVIF，9.5 KB）：</strong>每一层 Atto 组合 <code>GatedConvAttentionMixer</code> 与 <code>PhaseGatedMoE</code> 两大核心模块，最后通过单层 <em>Learned Dimensional Expansion</em> 同时赋能 Dense、Sparse 与 ColBERT 三种检索形态。来源：<a href="https://huggingface.co/blog/neuml/introducing-atto">NeuML on Hugging Face</a>。</figcaption>
</figure>

为了看清张量（Tensor）内部的真实路径，我们逐行核对了 [`modeling_atto.py`](https://huggingface.co/NeuML/atto-90k-2048d-embeddings/blob/main/modeling_atto.py) 以及每个检查点的 `config.json`，把完整数据流绘成下面这张一眼看懂的架构蓝图：

<figure class="mfig-fig mfig-fig-arch">
  <figcaption>
    <span class="mfig-tag">FIG 01 // 源码核对架构蓝图</span>
    <div class="mfig-fig-title">小空间思考、宽空间存储：Atto 单层内部与维度展开全图</div>
    <p class="mfig-fig-sub">逐行核对自 <code>modeling_atto.py</code> · 低秩输入瓶颈 → Pre-RMSNorm 残差 Atto 层 → 输出端一次性线性展开。</p>
  </figcaption>
  <div class="mfig-svg-wrap">
    <svg class="mfig-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 364" width="760" height="364" role="img" aria-label="NeuML Atto 内部架构蓝图：展示低秩词嵌入投影、GatedConvAttentionMixer、无路由 PhaseGatedMoE 与输出端线性展开至 Dense、Sparse、ColBERT 三种检索头">
      <rect x="0" y="0" width="760" height="364" fill="#F5F4F0"/>
      <rect x="8" y="8" width="744" height="348" fill="none" stroke="#DEDDD6" stroke-width="0.8"/>
      <rect x="18" y="20" width="138" height="296" fill="#F0EFEB" stroke="#C6C5BF" stroke-width="0.8"/>
      <text x="28" y="38" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="700" letter-spacing="0.7" fill="#4A4944">01 · INPUT</text>
      <rect x="28" y="50" width="118" height="58" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="87" y="70" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="11" font-weight="700" fill="#1C1C1A">Token IDs</text>
      <text x="87" y="86" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8.5" fill="#4A4944">vocab: 250–30K</text>
      <text x="87" y="100" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#6A6963">90K model: 1K</text>
      <line x1="87" y1="108" x2="87" y2="128" stroke="#1C1C1A" stroke-width="1"/>
      <polygon points="87,132 83,125 91,125" fill="#1C1C1A"/>
      <rect x="28" y="134" width="118" height="62" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="87" y="154" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="10.5" font-weight="700" fill="#1C1C1A">Low-Rank Emb</text>
      <text x="87" y="170" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8.5" fill="#4A4944">proj: 2d–128d</text>
      <text x="87" y="185" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#6A6963">90K: 10d table</text>
      <line x1="87" y1="196" x2="87" y2="216" stroke="#1C1C1A" stroke-width="1"/>
      <polygon points="87,220 83,213 91,213" fill="#1C1C1A"/>
      <rect x="28" y="222" width="118" height="78" fill="#E8E7E1" stroke="#4A4944" stroke-width="0.9"/>
      <text x="87" y="244" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="10.5" font-weight="700" fill="#1C1C1A">Linear + SiLU</text>
      <text x="87" y="261" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8.5" fill="#1C1C1A">hidden d:</text>
      <text x="87" y="276" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8.5" font-weight="700" fill="#1C1C1A">4 / 32 / 128 / 384</text>
      <text x="87" y="291" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="7.8" fill="#6A6963">stays compact!</text>
      <line x1="156" y1="168" x2="176" y2="168" stroke="#1C1C1A" stroke-width="1.2"/>
      <polygon points="180,168 173,164 173,172" fill="#1C1C1A"/>
      <rect x="182" y="20" width="298" height="296" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1"/>
      <text x="194" y="38" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="700" letter-spacing="0.6" fill="#1C1C1A">02 · ATTO LAYER × L (COMPACT THINKING)</text>
      <rect x="194" y="50" width="274" height="108" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="204" y="67" font-family="DejaVu Sans, sans-serif" font-size="11" font-weight="700" fill="#1C1C1A">GatedConvAttentionMixer</text>
      <text x="458" y="67" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#6A6963">Pre-RMSNorm</text>
      <text x="204" y="81" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#4A4944">Depthwise Conv1d (k=5) → Fused 5×d Proj</text>
      <rect x="204" y="90" width="112" height="58" fill="#F0EFEB" stroke="#4A4944" stroke-width="0.8"/>
      <text x="260" y="108" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="9.5" font-weight="700" fill="#1C1C1A">Local Track</text>
      <text x="260" y="123" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#4A4944">tanh(a)·sig(b)</text>
      <text x="260" y="138" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#6A6963">× SiLU · val</text>
      <line x1="316" y1="119" x2="342" y2="119" stroke="#1C1C1A" stroke-width="1"/>
      <polygon points="346,119 339,115 339,123" fill="#1C1C1A"/>
      <text x="330" y="112" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="7.5" font-weight="700" fill="#1C1C1A">gate</text>
      <rect x="348" y="90" width="110" height="58" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="403" y="108" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="9.5" font-weight="700" fill="#1C1C1A">Global Attn</text>
      <text x="403" y="123" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#4A4944">Modulates Q,K,V</text>
      <text x="403" y="138" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#6A6963">local + global</text>
      <line x1="331" y1="158" x2="331" y2="176" stroke="#1C1C1A" stroke-width="1"/>
      <polygon points="331,180 327,173 335,173" fill="#1C1C1A"/>
      <text x="342" y="172" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#4A4944">+ residual (x)</text>
      <rect x="194" y="182" width="274" height="122" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="204" y="199" font-family="DejaVu Sans, sans-serif" font-size="11" font-weight="700" fill="#1C1C1A">PhaseGatedMoE</text>
      <text x="458" y="199" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#6A6963">Zero-Router Cross-Scale</text>
      <text x="204" y="213" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#4A4944">Pre-RMSNorm → Gate &amp; Value Tracks (2×d)</text>
      <rect x="204" y="222" width="110" height="40" fill="#F0EFEB" stroke="#4A4944" stroke-width="0.8"/>
      <text x="259" y="239" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="9.5" font-weight="700" fill="#1C1C1A">Local Expert</text>
      <text x="259" y="254" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#4A4944">Conv1d k=3</text>
      <line x1="348" y1="242" x2="319" y2="242" stroke="#1C1C1A" stroke-width="1" stroke-dasharray="3 2"/>
      <polygon points="315,242 322,238 322,246" fill="#1C1C1A"/>
      <text x="331" y="235" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="7.5" fill="#1C1C1A">mod</text>
      <rect x="348" y="222" width="110" height="40" fill="#F0EFEB" stroke="#4A4944" stroke-width="0.8"/>
      <text x="403" y="239" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="9.5" font-weight="700" fill="#1C1C1A">Dilated Expert</text>
      <text x="403" y="254" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#4A4944">Conv1d k=3, d=2</text>
      <rect x="204" y="270" width="254" height="24" fill="#1C1C1A"/>
      <text x="331" y="285" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8.2" font-weight="700" fill="#F0EFEB">local·(1+tanh(dilated)) → LN → sig·SiLU(val)</text>
      <line x1="480" y1="168" x2="500" y2="168" stroke="#1C1C1A" stroke-width="1.2"/>
      <polygon points="504,168 497,164 497,172" fill="#1C1C1A"/>
      <rect x="506" y="20" width="236" height="296" fill="#F0EFEB" stroke="#C6C5BF" stroke-width="0.8"/>
      <text x="518" y="38" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="700" letter-spacing="0.7" fill="#4A4944">03 · WIDE OUTPUT SPACE</text>
      <rect x="518" y="50" width="212" height="64" fill="#1C1C1A"/>
      <text x="624" y="70" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="11" font-weight="700" fill="#F0EFEB">Learned Linear Expansion</text>
      <text x="624" y="88" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8.5" fill="#DCDAD2">32d → 2048d  (64× wider)</text>
      <text x="624" y="103" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8.5" fill="#B3B0A4">384d → 8192d (21.3× wider)</text>
      <line x1="624" y1="114" x2="624" y2="134" stroke="#1C1C1A" stroke-width="1"/>
      <polygon points="624,138 620,131 628,131" fill="#1C1C1A"/>
      <rect x="518" y="140" width="212" height="48" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="528" y="158" font-family="DejaVu Sans, sans-serif" font-size="10.5" font-weight="700" fill="#1C1C1A">Dense</text>
      <text x="720" y="158" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="8" font-weight="700" fill="#4A4944">384d – 8192d</text>
      <text x="528" y="176" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#6A6963">Max Pool (Mean for 14M/25M 384d)</text>
      <rect x="518" y="196" width="212" height="48" fill="#F5F4F0" stroke="#4A4944" stroke-width="0.9"/>
      <text x="528" y="214" font-family="DejaVu Sans, sans-serif" font-size="10.5" font-weight="700" fill="#1C1C1A">Sparse</text>
      <text x="720" y="214" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="8" font-weight="700" fill="#4A4944">8192d Latent</text>
      <text x="528" y="232" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#6A6963">SpladePooling (Max + ReLU)</text>
      <rect x="518" y="252" width="212" height="48" fill="#F5F4F0" stroke="#4A4944" stroke-width="0.9" stroke-dasharray="4 2"/>
      <text x="528" y="270" font-family="DejaVu Sans, sans-serif" font-size="10.5" font-weight="700" fill="#1C1C1A">ColBERT</text>
      <text x="720" y="270" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="8" font-weight="700" fill="#4A4944">8d – 384d / tok</text>
      <text x="528" y="288" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#6A6963">Token-level late interaction (MaxSim)</text>
      <line x1="18" y1="328" x2="742" y2="328" stroke="#DEDDD6" stroke-width="0.8"/>
      <text x="18" y="344" font-family="DejaVu Sans Mono, monospace" font-size="8.5" font-weight="600" letter-spacing="0.5" fill="#6A6963">ARCHITECTURAL PRINCIPLE: THINK COMPACT IN HIDDEN SPACE · EXPAND WIDE ONLY AT OUTPUT</text>
      <text x="742" y="344" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="8.5" font-weight="600" fill="#4A4944">MODELING_ATTO.PY</text>
    </svg>
  </div>
  <div class="mfig-fig-src">SOURCE · 逐行核对自 NEUML/ATTO-90K-2048D-EMBEDDINGS/MODELING_ATTO.PY</div>
</figure>

### 四个设计巧思，用大白话拆开来看

1. **瘦身词表 + 低秩词嵌入瓶颈（Low-Rank Projections）**
   标准 BERT 光是词嵌入查表矩阵（`30,522 × 768`）还没进第一层 Attention 就吃掉了 **2,340 万个参数**！Atto 一方面在超小配置上把词表精简到 `4K`、`1K` 甚至 `250` 个 token，另一方面将词嵌入拆成两步：先查一张极窄的低秩表（840 参数版仅 `2d`、90K 版仅 `10d`、14M～28M 版为 `128d`），再经 `Linear + SiLU` 升回 `hidden_size`。同时 NeuML 指出，Atto 延续了 BERT Hash 系列的词元哈希（Token Hashing）思路，可将大词表映射到更小空间进一步压缩参数。
2. **`GatedConvAttentionMixer`：先读懂左右邻居，再决定全局该盯哪儿**
   在全局 Self-Attention 之前，Atto 先跑一层极轻量的 **Depthwise 1D 卷积（`kernel_size=5`）**，让每个词立刻感知前后 5 词的短语语境；再通过单个融合线性层拆出 `local_gate`、`local_val` 与 `Q / K / V`。方向性门控（`tanh(a) * sigmoid(b)`）算出 `local_features` 后，再用 `sigmoid(local_features)` 直接**调制 `Q`、`K`、`V`**，最后进入双向多头注意力并将 `local_features + global_out` 加回残差主干。就像先拿荧光笔勾出关键短语，再去通读整段上下文。
3. **`PhaseGatedMoE`：两位卷积专家协作，但完全不花参数养“路由器”**
   传统 MoE（混合专家）必须额外训练路由网络，在小模型上得不偿失。Atto 的 `PhaseGatedMoE` 内置两位轻量深度卷积专家：
   - **局部短语专家（Local Expert）**：`Conv1d (kernel_size=3)`，捕捉紧邻 3 词的短语。
   - **空洞子句专家（Dilated Expert）**：`Conv1d (kernel_size=3, dilation=2)`，跨步覆盖更宽的 5 词子句范围。
   更巧妙的是：由视野更宽的专家生成有界调制信号 `tanh(dilated)`，直接缩放局部专家——`local * (1 + tanh(dilated))`——**零额外路由参数**就实现了跨尺度特征交互！随后经 `LayerNorm` 稳定方差并乘以 `SiLU(value)` 门控后投影输出。
4. **小脑思考 + 宽向量存储（`nn.Linear(hidden, embedding_size)`）**
   以明星模型 `atto-90k-2048d` 为例：整个内部推理空间只有 **`hidden_size = 32`**，但最后一层线性投影一次性把每个词元放大 **64 倍到 `2048` 维**，再执行 **逐维度 Max Pooling**！这个展开矩阵仅花掉 `32 × 2048 = 65,536` 个参数，却瞬间赋予这颗 90K 超小模型 2,048 个独立特征槽位，把整篇文档里最关键的语义信号牢牢锁住！

---

## 为什么“宽维度 + Max Pooling”这么能打？（动手点点看秒懂！）

初学者最常问：*为什么把 32 维展开到 2048 维再做 Max Pooling，能赢过 384 维 Mean Pooling？它跟 Sparse、ColBERT 又差在哪？*

直接点开下方 **互动实验室 02**：切换“偏头痛与咖啡因”或“PostgreSQL VACUUM”文档，对比四种检索输出头面对多主题段落时，关键词信号是被“平均稀释”还是被“峰值保留”：

<section class="atto-lab" data-atto-pooling data-lang="zh-hans" aria-labelledby="atto-lab2-title">
  <div class="atto-lab-head">
    <div>
      <span class="atto-lab-kicker">LIVE INTERACTIVE LAB // 02 · 池化与表征机制模拟器</span>
      <h3 class="atto-lab-title" id="atto-lab2-title">一眼看懂：为什么 Atto 宽维度 Max Pooling 不怕长段落稀释关键词</h3>
      <p class="atto-lab-sub">切换两篇混合多个主题的示例文档，再点击四种检索输出头，观察关键语义信号在向量维度中的保留效果。</p>
    </div>
    <span class="atto-lab-badge">概念可视化模拟</span>
  </div>
  <div class="atto-controls">
    <div class="atto-pill-group" role="group" aria-label="选择检索表征模式">
      <button type="button" class="atto-pill" data-atto-mode="mean" aria-pressed="false">1. 传统 Mean Pool (384d)</button>
      <button type="button" class="atto-pill" data-atto-mode="max" aria-pressed="true">2. Atto 宽维度 Max (2048d/8192d)</button>
      <button type="button" class="atto-pill" data-atto-mode="sparse" aria-pressed="false">3. Atto 潜在稀疏 (8192d)</button>
      <button type="button" class="atto-pill" data-atto-mode="colbert" aria-pressed="false">4. ColBERT 词元 MaxSim</button>
    </div>
    <div class="atto-pill-group" role="group" aria-label="选择示例文档">
      <button type="button" class="atto-preset-btn" data-atto-case="medical" aria-pressed="true">文档 A：偏头痛与咖啡因</button>
      <button type="button" class="atto-preset-btn" data-atto-case="code" aria-pressed="false">文档 B：PostgreSQL VACUUM</button>
    </div>
  </div>
  <div class="atto-sim-query">
    <span class="atto-sim-tag">查询 QUERY</span>
    <span data-atto-sim-query>咖啡因有助于缓解偏头痛吗？</span>
  </div>
  <div class="atto-doc-tokens" data-atto-sim-tokens aria-label="文档词元显著度"></div>
  <div class="atto-sim-grid">
    <div class="atto-vec-panel">
      <h4 class="atto-panel-head">输出向量维度 / 匹配峰值（概念示意）</h4>
      <div data-atto-sim-vecs></div>
    </div>
    <div class="atto-explain-panel">
      <h4 class="atto-panel-head" data-atto-sim-title>Atto 宽维度 Max Pooling</h4>
      <p class="atto-score-big" data-atto-sim-score>局部峰值保留度：强</p>
      <p class="atto-explain-copy" data-atto-sim-copy></p>
      <div class="atto-explain-meta" data-atto-sim-meta></div>
    </div>
  </div>
  <div class="atto-lab-foot">
    <span>LAB 02 · 看懂 Max Pooling 宽向量与 ColBERT 延迟交互之间的概念桥梁</span>
    <span>Max Pooling 就像在“编码阶段”提前完成逐维度特征精选</span>
  </div>
</section>

NeuML 在原文中专门点出了一个精彩联系：**ColBERT** 保留每个词元向量，在**查询时**执行词元对词元的最大相似度匹配（MaxSim）；而 **Atto 的宽维度 Max Pooling 稠密模型**，则是在**编码时**就先对每个维度挑出全段最强的词元峰值。二者虽然并不等价，却巧妙地在“单向量平均池化”与“完整多向量延迟交互”之间走出了一条极具性价比的新路线！

---

## BEIR 实测成绩：四个惊喜数字，以及上线前必须看清的工程权衡

NeuML 使用 `txtai` 开源的 [`benchmarks.py`](https://github.com/neuml/txtai/blob/master/examples/benchmarks.py)，在三个 BEIR 数据集（**ArguAna**、**NFCorpus**、**SciFact**）上以 `nDCG@10` 评测全系列模型。把全部 26 款模型的“参数量（对数坐标）”对“BEIR 平均分”画成散点图，效率边界左移的幅度一目了然：

<figure class="mfig-fig mfig-fig-arch">
  <figcaption>
    <span class="mfig-tag">FIG 02 // 效率边界对数坐标图</span>
    <div class="mfig-fig-title">Atto 将语义检索的效率边界向左推进了两个数量级</div>
    <p class="mfig-fig-sub">实心圆：Dense Atto · 空心菱形：ColBERT Atto · 灰方块：Sparse Atto · 叉号：BERT Hash / MiniLM / LightOn 基线 · 水平虚线：<code>all-MiniLM-L6-v2</code>（23M，0.4802）。</p>
  </figcaption>
  <div class="mfig-svg-wrap">
    <svg class="mfig-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 404" width="760" height="404" role="img" aria-label="对数参数量与 BEIR 平均 nDCG@10 效率边界散点图，对比 Dense Atto、Sparse Atto、ColBERT Atto 与 BERT Hash、MiniLM、LightOn 基线模型">
      <rect x="0" y="0" width="760" height="404" fill="#F5F4F0"/>
      <rect x="8" y="8" width="744" height="388" fill="none" stroke="#DEDDD6" stroke-width="0.8"/>
      <circle cx="84" cy="30" r="4" fill="#1C1C1A"/>
      <text x="94" y="34" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="700" fill="#1C1C1A">Dense Atto</text>
      <path d="M182,25.5 L186.5,30 L182,34.5 L177.5,30 Z" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="1.4"/>
      <text x="193" y="34" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="700" fill="#4A4944">ColBERT Atto</text>
      <rect x="292" y="26" width="8" height="8" fill="#6A6963"/>
      <text x="306" y="34" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="700" fill="#4A4944">Sparse Atto</text>
      <line x1="398" y1="26" x2="406" y2="34" stroke="#6A6963" stroke-width="1.4"/><line x1="406" y1="26" x2="398" y2="34" stroke="#6A6963" stroke-width="1.4"/>
      <text x="412" y="34" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="700" fill="#6A6963">Baselines (BERT Hash / MiniLM / LightOn)</text>
      <line x1="78" y1="311.2" x2="720" y2="311.2" stroke="#DEDDD6" stroke-width="0.7"/>
      <text x="68" y="314.2" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="600" fill="#6A6963">0.20</text>
      <line x1="78" y1="247.4" x2="720" y2="247.4" stroke="#DEDDD6" stroke-width="0.7"/>
      <text x="68" y="250.4" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="600" fill="#6A6963">0.30</text>
      <line x1="78" y1="183.6" x2="720" y2="183.6" stroke="#DEDDD6" stroke-width="0.7"/>
      <text x="68" y="186.6" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="600" fill="#6A6963">0.40</text>
      <line x1="78" y1="119.8" x2="720" y2="119.8" stroke="#DEDDD6" stroke-width="0.7"/>
      <text x="68" y="122.8" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="600" fill="#6A6963">0.50</text>
      <line x1="78" y1="56" x2="720" y2="56" stroke="#DEDDD6" stroke-width="0.7"/>
      <text x="68" y="59" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="600" fill="#6A6963">0.60</text>
      <line x1="111.9" y1="56" x2="111.9" y2="324" stroke="#DEDDD6" stroke-width="0.7" stroke-dasharray="2 3"/>
      <text x="111.9" y="341" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="600" fill="#6A6963">1K</text>
      <line x1="224.6" y1="56" x2="224.6" y2="324" stroke="#DEDDD6" stroke-width="0.7" stroke-dasharray="2 3"/>
      <text x="224.6" y="341" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="600" fill="#6A6963">10K</text>
      <line x1="337.2" y1="56" x2="337.2" y2="324" stroke="#DEDDD6" stroke-width="0.7" stroke-dasharray="2 3"/>
      <text x="337.2" y="341" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="600" fill="#6A6963">100K</text>
      <line x1="449.9" y1="56" x2="449.9" y2="324" stroke="#DEDDD6" stroke-width="0.7" stroke-dasharray="2 3"/>
      <text x="449.9" y="341" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="600" fill="#6A6963">1M</text>
      <line x1="562.5" y1="56" x2="562.5" y2="324" stroke="#DEDDD6" stroke-width="0.7" stroke-dasharray="2 3"/>
      <text x="562.5" y="341" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="600" fill="#6A6963">10M</text>
      <line x1="675.2" y1="56" x2="675.2" y2="324" stroke="#DEDDD6" stroke-width="0.7" stroke-dasharray="2 3"/>
      <text x="675.2" y="341" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="600" fill="#6A6963">100M</text>
      <line x1="78" y1="324" x2="720" y2="324" stroke="#1C1C1A" stroke-width="0.9"/>
      <line x1="78" y1="56" x2="78" y2="324" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="399" y="360" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="9.5" font-weight="700" letter-spacing="0.5" fill="#4A4944">MODEL PARAMETERS (LOG SCALE · 840 TO 174M)</text>
      <text x="24" y="190" text-anchor="middle" transform="rotate(-90 24 190)" font-family="DejaVu Sans Mono, monospace" font-size="9.5" font-weight="700" letter-spacing="0.5" fill="#4A4944">BEIR AVG nDCG@10</text>
      <line x1="78" y1="132.4" x2="720" y2="132.4" stroke="#8F8E88" stroke-width="0.9" stroke-dasharray="4 3"/>
      <text x="84" y="145.4" font-family="DejaVu Sans Mono, monospace" font-size="8" font-weight="600" fill="#6A6963">all-MiniLM-L6-v2 (0.4802 · 23M)</text>
      <polyline points="103.4,238.6 219.4,205.6 332.1,154.6 447.4,131.6 517.7,131.4 579,124.3 607.3,120.1" fill="none" stroke="#6A6963" stroke-width="1" stroke-dasharray="4 3"/>
      <polyline points="287.2,216.5 303.3,204.3 332.1,167.2 449.9,154.7 449.9,147.8 483.8,138.5 579,126.7 588.5,112.9 612.9,111" fill="none" stroke="#1C1C1A" stroke-width="1.3"/>
      <line x1="376.7" y1="303.1" x2="384.7" y2="311.1" stroke="#6A6963" stroke-width="1.4"/><line x1="384.7" y1="303.1" x2="376.7" y2="311.1" stroke="#6A6963" stroke-width="1.4"/>
      <line x1="405.9" y1="246.8" x2="413.9" y2="254.8" stroke="#6A6963" stroke-width="1.4"/><line x1="413.9" y1="246.8" x2="405.9" y2="254.8" stroke="#6A6963" stroke-width="1.4"/>
      <line x1="443.5" y1="191.9" x2="451.5" y2="199.9" stroke="#6A6963" stroke-width="1.4"/><line x1="451.5" y1="191.9" x2="443.5" y2="199.9" stroke="#6A6963" stroke-width="1.4"/>
      <line x1="599.3" y1="128.4" x2="607.3" y2="136.4" stroke="#6A6963" stroke-width="1.4"/><line x1="607.3" y1="128.4" x2="599.3" y2="136.4" stroke="#6A6963" stroke-width="1.4"/>
      <line x1="675.8" y1="75.1" x2="683.8" y2="83.1" stroke="#6A6963" stroke-width="1.4"/><line x1="683.8" y1="75.1" x2="675.8" y2="83.1" stroke="#6A6963" stroke-width="1.4"/>
      <line x1="675.8" y1="86.3" x2="683.8" y2="94.3" stroke="#6A6963" stroke-width="1.4"/><line x1="683.8" y1="86.3" x2="675.8" y2="94.3" stroke="#6A6963" stroke-width="1.4"/>
      <line x1="698.3" y1="93.5" x2="706.3" y2="101.5" stroke="#6A6963" stroke-width="1.4"/><line x1="706.3" y1="93.5" x2="698.3" y2="101.5" stroke="#6A6963" stroke-width="1.4"/>
      <rect x="584.5" y="141.6" width="8" height="8" fill="#6A6963"/>
      <rect x="608.9" y="146.4" width="8" height="8" fill="#6A6963"/>
      <path d="M103.4,234 L108,238.6 L103.4,243.2 L98.8,238.6 Z" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="1.4"/>
      <path d="M219.4,201 L224,205.6 L219.4,210.2 L214.8,205.6 Z" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="1.4"/>
      <path d="M332.1,150 L336.7,154.6 L332.1,159.2 L327.5,154.6 Z" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="1.4"/>
      <path d="M447.4,127 L452,131.6 L447.4,136.2 L442.8,131.6 Z" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="1.4"/>
      <path d="M517.7,126.8 L522.3,131.4 L517.7,136 L513.1,131.4 Z" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="1.4"/>
      <path d="M579,119.7 L583.6,124.3 L579,128.9 L574.4,124.3 Z" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="1.4"/>
      <path d="M607.3,115.5 L611.9,120.1 L607.3,124.7 L602.7,120.1 Z" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="1.4"/>
      <circle cx="287.2" cy="216.5" r="3.4" fill="#1C1C1A"/>
      <circle cx="303.3" cy="204.3" r="3.4" fill="#1C1C1A"/>
      <circle cx="332.1" cy="167.2" r="8.5" fill="none" stroke="#1C1C1A" stroke-width="1"/><circle cx="332.1" cy="167.2" r="4.6" fill="#1C1C1A"/>
      <circle cx="449.9" cy="154.7" r="3.4" fill="#1C1C1A"/>
      <circle cx="449.9" cy="147.8" r="3.4" fill="#1C1C1A"/>
      <circle cx="483.8" cy="138.5" r="3.4" fill="#1C1C1A"/>
      <circle cx="579" cy="126.7" r="3.4" fill="#1C1C1A"/>
      <circle cx="588.5" cy="112.9" r="3.4" fill="#1C1C1A"/>
      <circle cx="607.3" cy="121.9" r="3.4" fill="#1C1C1A"/>
      <circle cx="612.9" cy="111" r="3.4" fill="#1C1C1A"/>
      <line x1="103.4" y1="245.6" x2="115.4" y2="270" stroke="#4A4944" stroke-width="0.7"/>
      <text x="90" y="284" font-family="DejaVu Sans, sans-serif" font-size="9.2" font-weight="700" fill="#1C1C1A">colbert-atto-840-8d</text>
      <text x="90" y="296" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#4A4944">840 params (4.7 KB) · 0.3139</text>
      <line x1="326.1" y1="160.2" x2="246" y2="104" stroke="#1C1C1A" stroke-width="0.8"/>
      <text x="244" y="88" text-anchor="end" font-family="DejaVu Sans, sans-serif" font-size="9.5" font-weight="700" fill="#1C1C1A">atto-90k-2048d (HERO)</text>
      <text x="244" y="100" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#4A4944">0.4257 · 256× fewer params</text>
      <line x1="447.4" y1="124.6" x2="416" y2="104" stroke="#4A4944" stroke-width="0.7"/>
      <text x="418" y="88" text-anchor="end" font-family="DejaVu Sans, sans-serif" font-size="9.2" font-weight="700" fill="#1C1C1A">colbert-950k (0.4816)</text>
      <text x="418" y="100" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#4A4944">Ties 4M ColBERT &amp; MiniLM</text>
      <line x1="588.5" y1="106.9" x2="584" y2="98" stroke="#1C1C1A" stroke-width="0.8"/>
      <text x="604" y="82" text-anchor="end" font-family="DejaVu Sans, sans-serif" font-size="9.2" font-weight="700" fill="#1C1C1A">atto-17m / 28m-8192d</text>
      <text x="604" y="94" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#4A4944">0.5109 / 0.5138 (beats MiniLM)</text>
      <line x1="675.8" y1="75.1" x2="668" y2="66" stroke="#6A6963" stroke-width="0.7"/>
      <text x="718" y="65" text-anchor="end" font-family="DejaVu Sans, sans-serif" font-size="8.8" font-weight="700" fill="#4A4944">DenseOn 110M (0.5638)</text>
      <line x1="485.8" y1="144.5" x2="508" y2="188" stroke="#4A4944" stroke-width="0.7"/>
      <text x="510" y="198" font-family="DejaVu Sans, sans-serif" font-size="8.8" font-weight="700" fill="#1C1C1A">atto-2m-8192d</text>
      <text x="510" y="210" font-family="DejaVu Sans Mono, monospace" font-size="7.8" fill="#4A4944">0.4707 (8.1 MB)</text>
      <line x1="593.5" y1="150.6" x2="626" y2="210" stroke="#6A6963" stroke-width="0.7"/>
      <text x="628" y="218" font-family="DejaVu Sans, sans-serif" font-size="8.8" font-weight="700" fill="#4A4944">sparse-17m</text>
      <text x="628" y="230" font-family="DejaVu Sans Mono, monospace" font-size="7.8" fill="#6A6963">0.4596 (~90% dense)</text>
      <text x="390.7" y="310.1" font-family="DejaVu Sans Mono, monospace" font-size="7.8" fill="#6A6963">BERT Hash Femto (243K · 0.2065)</text>
      <text x="419.9" y="253.8" font-family="DejaVu Sans Mono, monospace" font-size="7.8" fill="#6A6963">BERT Hash Pico (442K · 0.2947)</text>
      <line x1="18" y1="376" x2="742" y2="376" stroke="#DEDDD6" stroke-width="0.8"/>
      <text x="18" y="391" font-family="DejaVu Sans Mono, monospace" font-size="8.2" font-weight="600" letter-spacing="0.4" fill="#6A6963">BEIR SUBSET: ARGUANA · NFCORPUS · SCIFACT (nDCG@10) · SCORED WITH TXTAI BENCHMARKS.PY</text>
    </svg>
  </div>
  <div class="mfig-fig-src">SOURCE · NEUML ATTO 官方 BEIR 评测数据（HUGGINGFACE.CO/BLOG/NEUML/INTRODUCING-ATTO）</div>
</figure>

### 核心明星模型速查表

| 亮点模型 | 类型 | 参数量（权重大小） | 内部 → 输出维度 | BEIR 平均 (`nDCG@10`) | 亮眼原因 |
| :--- | :--- | ---: | :--- | ---: | :--- |
| [`colbert-atto-840-8d`](https://huggingface.co/NeuML/colbert-atto-840-8d) | ColBERT | **840** (`4.7 KB`) | `4d → 8d`（1 层、250 词表） | **0.3139** | 参数比 `bert-hash-pico`（442K、0.2947）少 526 倍反而分数更高 |
| [`atto-90k-2048d`](https://huggingface.co/NeuML/atto-90k-2048d-embeddings) | Dense | **90K** (`357 KB`) | `32d → 2048d`（1 层、1K 词表） | **0.4257** | 参数比 MiniLM 小约 **256 倍**，仍达到 88.7% 检索表现 |
| [`colbert-atto-950k-128d`](https://huggingface.co/NeuML/colbert-atto-950k-128d) | ColBERT | **950K** (`3.6 MB`) | `128d → 128d`（4 层、4K 词表） | **0.4816** | 几乎打平 4M `colbert-atto-4m-384d`（0.4818）与 23M MiniLM！ |
| [`atto-2m-8192d`](https://huggingface.co/NeuML/atto-2m-8192d-embeddings) | Dense | **2M** (`8.1 MB`) | `128d → 8192d`（4 层、4K 词表） | **0.4707** | 仅 `8.1 MB` 权重文件，追到 MiniLM 分数的 98.0% |
| [`atto-17m-8192d-sparse`](https://huggingface.co/NeuML/atto-17m-8192d-sparse-embeddings) | Sparse | **17M** (`67.8 MB`) | `384d → 8192d`（`SpladePooling`） | **0.4596** | 保留稠密版约 90% 分数，无需 30K–50K 词表大输出头 |
| [`atto-17m-8192d`](https://huggingface.co/NeuML/atto-17m-8192d-embeddings) | Dense | **17M** (`67.8 MB`) | `384d → 8192d`（6 层、30K 词表） | **0.5109** | **直接超越 23M `all-MiniLM-L6-v2`**（0.4802）达 `+0.0307` |
| [`atto-28m-8192d`](https://huggingface.co/NeuML/atto-28m-8192d-embeddings) | Dense | **28M** (`108.5 MB`) | `384d → 8192d`（12 层、30K 词表） | **0.5138** | 稠密版最强型号，逼近 110M 教师模型 `DenseOn`（0.5638） |

特别留意 **`colbert-atto-950k-128d`（0.4816）对比 `colbert-atto-4m-384d`（0.4818）**：为什么不到 100 万参数竟然打平 400 万参数？答案在于预算分配——950K 版采用 **4K 精简词表 + 4 层深度**，而 4M 版把大量参数耗在了 **30K 词表** 上、深度只有 **2 层**。**在紧凑参数预算下，把预算投入“更深的上下文推理”远比堆一张大字典划算！**

### 上线前必须诚实面对的 5 个工程权衡

NeuML 原文非常坦诚，从未把 840 参数吹嘘成“能直接替代所有大模型”。工程落地前务必看清以下五点：

1. **参数量小 ≠ 系统总成本低：** `colbert-atto-840-8d` 权重文件只有 `4.7 KB`，但 ColBERT 要为文档中的**每一个词元**存储 8d 向量并执行 MaxSim 评分。因此它最适合作为 **RAG 第二阶段高速重排器（Reranker）**，而不是直接替代海量单向量主索引。
2. **8192 维稠密向量会放大索引内存：** 未量化的 FP32 `8192d` 向量每篇占 `32 KB`（是 `384d` 1.5 KB 的约 21 倍）。超大语料库请在 `txtai` 中配合 **INT8 / 二值量化**，或直接选用标准宽度且同样胜过 MiniLM 的 **`atto-14m-384d`**（`0.4892`）！
3. **超小词表会让生僻词切得更碎：** 250 或 1K 词表能让模型极度轻量，但遇到罕见专业词时会拆成更多子词，略微拉长输入序列。
4. **当前权重仅针对英文：** 公开检查点均在英文维基百科上预训练（`language: en`）并在英文 MS MARCO 上蒸馏，中文或多语场景需结合自有语料微调或重训词表。
5. **需要开启 `trust_remote_code=True`：** 由于 `AttoModel` 属于全新自定义架构（`modeling_atto.py`），通过 `txtai`、`transformers` 或 `sentence-transformers` 加载时必须传入 `trust_remote_code=True`（Sparse 与 ColBERT 还需 `txtai 9.0+` 或 `sentence-transformers 6.0+`）。

---

## 训练配方：两阶段“先学语言，再拜师学检索”

Atto 有意把“掌握英文语言规律”和“学会检索相关性排序”拆成清晰的两阶段：

<figure class="atto-avif-fig">
  <img src="/images/neuml-atto/fig-official-training.avif" alt="NeuML Atto 官方两阶段训练流程图：第一阶段在英文维基百科执行掩码语言模型（MLM）预训练产出 Base Atto Models，第二阶段由 DenseOn（MS MARCO 500K）蒸馏出 Dense 与 Sparse 模型，或由 BGE-Gemma（MS MARCO）蒸馏出 ColBERT 模型" width="784" height="368" loading="lazy" />
  <figcaption><strong>NeuML Atto 官方两阶段训练与知识蒸馏流程（已压缩原生 AVIF，5.3 KB）：</strong>先在英文 Wikipedia 上做 MLM 预训练，再从 LightOn AI 的 <code>DenseOn</code>（Dense / Sparse）或 <code>BGE-Gemma</code>（ColBERT，配合 PyLate）蒸馏检索能力。来源：<a href="https://huggingface.co/blog/neuml/introducing-atto">NeuML on Hugging Face</a>。</figcaption>
</figure>

1. **第一阶段 — 英文 Wikipedia 掩码语言模型（MLM）预训练：** 全部 16 个底座模型（如 `NeuML/atto-90k-2048d`、`NeuML/atto-17m-8192d`）先通过完形填空掌握词汇关联、语法与基础语义。
2. **第二阶段 — 面向三类检索架构分别蒸馏：**
   - **Dense 与 Sparse：** 以 LightOn AI 的 110M 教师模型 [**DenseOn**](https://huggingface.co/lightonai/denseon) 为师，在 [**MS MARCO 500K Triplets**](https://huggingface.co/datasets/bclavie/msmarco-500k-triplets) 上蒸馏 25 个 epoch（使用 `query: ` / `document: ` 提示前缀）；Sparse 版将最后池化层替换为 `SpladePooling(max, relu)`，直接在 8192 维潜在空间输出稀疏表征。
   - **ColBERT：** 借助 [**PyLate**](https://github.com/lightonai/pylate) 在 LightOn AI 的 [**MS MARCO BGE-Gemma**](https://huggingface.co/datasets/lightonai/ms-marco-en-bge-gemma) 数据集上蒸馏出细粒度词元级表征。

---

## 更深远的愿景：不是“为了小而小”，而是让“领域专用模型”真正落地

如果整篇官方博客你只带走一句话，那一定是这句：

> *“Atto 不仅仅是为了做出更小的嵌入模型，而是为了让‘领域专用模型’在工程上真正可行。”*

绝大多数业务团队并不需要一颗什么都略懂一点的庞大通用模型。医院需要临床病历与药品术语；律所需要法规条文与判例；研发团队需要自家 API 与错误码。当底座模型只有 **357 KB 到 68 MB** 且采用 **Apache-2.0** 协议时，企业完全可以为**法务合同、内部文档、科研论文、代码仓库各自训练并部署一颗专属小模型**——告别“一刀切”的大模型妥协，也不必动辄租用多卡 GPU 集群。

更值得一提的是，[`modeling_atto.py`](https://huggingface.co/NeuML/atto-90k-2048d-embeddings/blob/main/modeling_atto.py) 中已经原生实现了 `AttoForMaskedLM` 与 `AttoForSequenceClassification`，意味着这套精简底座同样可以延伸到**意图识别、查询路由与超低延迟专用决策模型**！

---

## 30 秒上手：经官方模型卡核验的 Python 代码

先安装最新版依赖（要求 `txtai >= 9.0` 或 `sentence-transformers >= 6.0`）：

```bash
pip install -U txtai sentence-transformers
```

### 1. 稠密向量语义检索（`atto-90k-2048d` 或超越 MiniLM 的 `atto-17m-8192d`）

```python
import txtai

# 可按需替换为 "neuml/atto-17m-8192d-embeddings"（超越 MiniLM）或 "neuml/atto-14m-384d-embeddings"（紧凑 384d）
model = "neuml/atto-90k-2048d-embeddings"

embeddings = txtai.Embeddings(
    path=model,
    content=True,
    vectors={"trust_remote_code": True},
)

docs = [
    "Moderate caffeine intake can help constrict dilated blood vessels during acute migraines.",
    "PostgreSQL VACUUM reclaims storage occupied by dead tuples under MVCC.",
    "NeuML Atto separates compact internal contextual processing from wide output expansion.",
]
embeddings.index(docs)

for hit in embeddings.search("How does Atto stay small yet accurate?", limit=2):
    print(hit)
```

也可以直接用 **Sentence-Transformers**：

```python
from sentence_transformers import SentenceTransformer

model = SentenceTransformer("neuml/atto-90k-2048d-embeddings", trust_remote_code=True)
vecs = model.encode(["query: compact semantic search", "document: NeuML Atto uses wide max pooling"])
print(vecs.shape)  # (2, 2048)
```

### 2. 潜在空间稀疏检索（`atto-17m-8192d-sparse`，需 `txtai 9.0+`）

```python
import txtai

embeddings = txtai.Embeddings(
    sparse="neuml/atto-17m-8192d-sparse-embeddings",
    content=True,
    vectors={"trust_remote_code": True},
)
embeddings.index(["Sparse retrieval in an 8192d learned latent space without a 30K vocab head."])
print(embeddings.search("latent sparse retrieval"))
```

### 3. ColBERT 词元级延迟交互与重排（`colbert-atto-840-8d` / `colbert-atto-950k-128d`）

```python
from sentence_transformers import MultiVectorEncoder

# 需 sentence-transformers >= 6.0.0；若追求 MiniLM 级精度可替换为 "neuml/colbert-atto-950k-128d"
model = MultiVectorEncoder("neuml/colbert-atto-840-8d", trust_remote_code=True)

q_emb = model.encode_query("What is the capital of France?")
d_emb = model.encode_document([
    "Paris is the capital and largest city of France.",
    "Berlin is the capital of Germany.",
])
print(q_emb.shape, d_emb[0].shape)
print(model.similarity(q_emb, d_emb))  # MaxSim 词元级延迟交互打分
```

---

### 官方原始来源与核验链接

<p class="mfig-source-note"><span class="mfig-source-label">核验来源</span> 本文所有参数量、内部张量维度、safetensors 权重体积、BEIR nDCG@10 得分与代码示例，均直接核验自官方一级来源：<a href="https://huggingface.co/blog/neuml/introducing-atto">Atto: Rethinking Compact Embedding Models（NeuML HF 官方博客）</a> · <a href="https://huggingface.co/collections/NeuML/atto-models">NeuML Atto 模型合集（36 个权重）</a> · <a href="https://huggingface.co/NeuML/atto-90k-2048d-embeddings"><code>atto-90k-2048d-embeddings</code></a> · <a href="https://huggingface.co/NeuML/atto-17m-8192d-embeddings"><code>atto-17m-8192d-embeddings</code></a> · <a href="https://huggingface.co/NeuML/atto-17m-8192d-sparse-embeddings"><code>atto-17m-8192d-sparse-embeddings</code></a> · <a href="https://huggingface.co/NeuML/colbert-atto-840-8d"><code>colbert-atto-840-8d</code></a> · <a href="https://huggingface.co/NeuML/colbert-atto-950k-128d"><code>colbert-atto-950k-128d</code></a> · <a href="https://huggingface.co/NeuML/atto-90k-2048d-embeddings/blob/main/modeling_atto.py"><code>modeling_atto.py</code></a> · <a href="https://github.com/neuml/txtai"><code>neuml/txtai</code></a> · <a href="https://github.com/neuml/txtai/blob/master/examples/benchmarks.py"><code>txtai/examples/benchmarks.py</code></a> · <a href="https://github.com/lightonai/pylate">PyLate</a> · <a href="https://huggingface.co/lightonai/denseon">LightOn DenseOn</a> · <a href="https://huggingface.co/datasets/bclavie/msmarco-500k-triplets">MS MARCO 500K Triplets</a> · <a href="https://huggingface.co/datasets/lightonai/ms-marco-en-bge-gemma">MS MARCO BGE-Gemma</a> · BEIR（<a href="https://huggingface.co/datasets/BeIR/arguana">ArguAna</a>、<a href="https://huggingface.co/datasets/BeIR/nfcorpus">NFCorpus</a>、<a href="https://huggingface.co/datasets/BeIR/scifact">SciFact</a>）。</p>

<script defer src="/js/neuml-atto-demo.js"></script>
