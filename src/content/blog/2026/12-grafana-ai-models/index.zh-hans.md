---
title: "Grafana 开源权重 AI 模型深度解析：O11y-1 Flash 与 Gavel-1 决策裁判家族"
description: "深入剖析 Grafana Labs 推出的开源权重 AI 模型：专为可观测性 Agent 打造的 27B 视觉语言模型 O11y-1 Flash（o11y-bench 1.1 达 81.3% Pass^3），以及免生成文本的非因果决策裁判家族 Gavel-1（含 Gavel-1、Gavel-1 Flash 5B、Gavel-1 Nano 2B），涵盖 LoRA/KL 训练配方、FP8 区块量化与 vLLM + mcp-grafana 部署实战。"
pubDate: 2026-12-12T08:48:34+01:00
category: "AI Engineering"
tags: ["Grafana", "Open-Weight Models", "Observability", "AI Agents", "vLLM", "MCP"]
author: "Alex.Hsiao"
readTime: "11 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "Grafana AI 模型官方主视觉，呈现 O11y-1 Flash 与 Gavel-1 可观测性拓扑结构"
---

2026 年 12 月 10 日，Grafana Labs 正式发布第一代专为可观测性与 AI Agent 评估打造的模型家族，分为两条互补路线：**O11y-1 Flash** 是采用 Apache 2.0 授权的 27B 开源权重视觉语言模型，让开发者在自有基础设施上执行可观测性任务；**Gavel-1** 则是专为“审查 AI Agent 会话记录”设计的非因果（noncausal）决策模型家族，不生成任何多余文字即可判断 Agent 是否真正完成用户交付的任务。这两套模型共同解决了生产级 Agentic 工程的两大核心难题：**稳定执行复杂工具调用**，以及**低成本、不外泄数据地验证执行质量**。

<p class="mfig-source-note"><strong>原始资料来源：</strong> <a href="https://grafana.com/ai/models/" target="_blank" rel="noopener noreferrer">Grafana AI Models Hub</a> · <a href="https://grafana.com/blog/introducing-grafana-o11y-1-flash/" target="_blank" rel="noopener noreferrer">Introducing Grafana O11y-1 Flash: an open weight model for OSS observability</a> · <a href="https://grafana.com/blog/introducing-gavel-1/" target="_blank" rel="noopener noreferrer">Introducing Grafana Gavel-1: a decision model for observing your AI agents in Grafana Cloud and beyond</a> · <a href="https://huggingface.co/grafanalabs/o11y-1-flash" target="_blank" rel="noopener noreferrer">grafanalabs/o11y-1-flash (Hugging Face)</a> · <a href="https://huggingface.co/grafanalabs/gavel-1-flash" target="_blank" rel="noopener noreferrer">grafanalabs/gavel-1-flash (Hugging Face)</a></p>

## 双循环架构：执行（Action）与裁判（Judgement）

多数团队在构建可观测性 Agent 时，往往同时依赖通用型商业前沿模型 API 来处理**任务执行**（编写 PromQL/LogQL、创建仪表盘、关联 Tempo Trace）与**质量评估**（以 LLM-as-a-judge 审查会话记录）。这种做法很快会遇到双重瓶颈：较小的通用模型在多步骤 Grafana 工具链中容易出错，而用商业前沿模型全面审查 100% 的生产会话记录，不仅成本高昂，还会把包含系统拓扑与日志的敏感遥测数据传送至第三方环境。

Grafana Labs 将问题拆解为两个专精的模型家族，构成完整的闭环运作架构：

<figure class="mfig-fig">
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 340" width="800" height="340" role="img" aria-label="连接 O11y-1 Flash 执行循环与 Gavel-1 评估循环的双循环架构图" style="background:#F0EFEB;font-family:Inter,system-ui,-apple-system,sans-serif;width:100%;height:auto;display:block">
    <defs>
      <marker id="gfm-arr" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M1,1.5 L7,4 L1,6.5" fill="none" stroke="#1C1C1A" stroke-width="1.2" stroke-linejoin="round"/>
      </marker>
    </defs>
    <rect x="16" y="16" width="768" height="308" fill="none" stroke="#DEDDD6" stroke-width="0.8"/>
    <text x="32" y="40" font-size="10" font-weight="700" letter-spacing="0.1em" fill="#1C1C1A">01 // ACTION LOOP: O11Y-1 FLASH (27B VLM · APACHE 2.0)</text>
    <line x1="32" y1="48" x2="768" y2="48" stroke="#DEDDD6" stroke-width="0.7"/>
    <rect x="32" y="66" width="136" height="68" fill="#F0EFEB" stroke="#4A4944" stroke-width="0.9"/>
    <text x="44" y="86" font-size="8.5" font-weight="600" letter-spacing="0.08em" fill="#8F8E88">TRIGGER</text>
    <text x="44" y="103" font-size="11.5" font-weight="700" fill="#1C1C1A">Alert / Prompt</text>
    <text x="44" y="120" font-size="9.5" fill="#4A4944">Dashboard or RCA</text>
    <line x1="168" y1="100" x2="204" y2="100" stroke="#1C1C1A" stroke-width="1.1" marker-end="url(#gfm-arr)"/>
    <rect x="206" y="62" width="176" height="76" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="1.0"/>
    <text x="218" y="82" font-size="8.5" font-weight="600" letter-spacing="0.08em" fill="#8F8E88">OPEN-WEIGHT AGENT</text>
    <text x="218" y="100" font-size="12" font-weight="700" fill="#F0EFEB">O11y-1 Flash (27B)</text>
    <text x="218" y="117" font-size="9.5" fill="#C6C5BF">vLLM · BF16 or FP8 (30.9 GB)</text>
    <text x="218" y="130" font-size="8.5" fill="#8F8E88">81.3% Pass^3 · o11y-bench 1.1</text>
    <line x1="382" y1="100" x2="418" y2="100" stroke="#1C1C1A" stroke-width="1.1" marker-end="url(#gfm-arr)"/>
    <rect x="420" y="66" width="150" height="68" fill="#F0EFEB" stroke="#4A4944" stroke-width="0.9"/>
    <text x="432" y="86" font-size="8.5" font-weight="600" letter-spacing="0.08em" fill="#8F8E88">TOOL PROTOCOL</text>
    <text x="432" y="103" font-size="11.5" font-weight="700" fill="#1C1C1A">mcp-grafana</text>
    <text x="432" y="120" font-size="9.5" fill="#4A4944">PromQL · LogQL · Tempo</text>
    <line x1="570" y1="100" x2="606" y2="100" stroke="#1C1C1A" stroke-width="1.1" marker-end="url(#gfm-arr)"/>
    <rect x="608" y="66" width="160" height="68" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1.1"/>
    <text x="620" y="86" font-size="8.5" font-weight="600" letter-spacing="0.08em" fill="#8F8E88">ARTIFACT</text>
    <text x="620" y="103" font-size="11.5" font-weight="700" fill="#1C1C1A">Session Trace</text>
    <text x="620" y="120" font-size="9.5" fill="#4A4944">User / Agent / Tool log</text>
    <path d="M688,134 L688,158 L545,158 L545,202 L138,202 L138,211" fill="none" stroke="#1C1C1A" stroke-width="1.1" stroke-dasharray="4 3" marker-end="url(#gfm-arr)"/>
    <rect x="556" y="148" width="124" height="18" fill="#F0EFEB"/>
    <text x="618" y="161" text-anchor="middle" font-size="8.5" font-weight="600" letter-spacing="0.06em" fill="#4A4944">SESSION TRACE INPUT</text>
    <text x="32" y="182" font-size="10" font-weight="700" letter-spacing="0.1em" fill="#1C1C1A">02 // EVALUATION LOOP: GAVEL-1 DECISION MODELS (NO TEXT GENERATION)</text>
    <line x1="32" y1="190" x2="532" y2="190" stroke="#DEDDD6" stroke-width="0.7"/>
    <rect x="32" y="212" width="212" height="76" fill="#F0EFEB" stroke="#4A4944" stroke-width="0.9"/>
    <text x="44" y="231" font-size="8.5" font-weight="600" letter-spacing="0.08em" fill="#8F8E88">TIERED DECISION JUDGES</text>
    <text x="44" y="248" font-size="11" font-weight="700" fill="#1C1C1A">Gavel-1 Nano (2B) · 37.7</text>
    <text x="44" y="264" font-size="11" font-weight="700" fill="#1C1C1A">Gavel-1 Flash (5B) · 64.2</text>
    <text x="44" y="280" font-size="9.5" fill="#4A4944">Gavel-1 (27B Cloud) · 88.2</text>
    <line x1="244" y1="250" x2="284" y2="250" stroke="#1C1C1A" stroke-width="1.1" marker-end="url(#gfm-arr)"/>
    <rect x="286" y="216" width="188" height="68" fill="#F0EFEB" stroke="#4A4944" stroke-width="0.9"/>
    <text x="298" y="236" font-size="8.5" font-weight="600" letter-spacing="0.08em" fill="#8F8E88">SINGLE FORWARD PASS</text>
    <text x="298" y="253" font-size="11.5" font-weight="700" fill="#1C1C1A">3-Class Readout Head</text>
    <text x="298" y="270" font-size="9.5" fill="#4A4944">P(fail) · P(partial) · P(pass)</text>
    <line x1="474" y1="250" x2="514" y2="250" stroke="#1C1C1A" stroke-width="1.1" marker-end="url(#gfm-arr)"/>
    <rect x="516" y="212" width="252" height="76" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1.1"/>
    <text x="528" y="231" font-size="8.5" font-weight="600" letter-spacing="0.08em" fill="#8F8E88">QUALITY GATE · P(PASS) &gt;= 0.5</text>
    <text x="528" y="249" font-size="11" font-weight="700" fill="#1C1C1A">Pass → Auto-Cleared</text>
    <text x="528" y="266" font-size="11" font-weight="700" fill="#4A4944">Fail / Partial → Human Review</text>
    <text x="528" y="281" font-size="8.5" fill="#8F8E88">338 ms median (Flash, 11k tok, B200)</text>
    <text x="32" y="312" font-size="8.5" font-weight="500" letter-spacing="0.08em" fill="#8F8E88">ARCHITECTURE // GRAFANA OPEN-WEIGHT OBSERVABILITY + AGENT EVALUATION PIPELINE</text>
  </svg>
  <figcaption>
    <span class="mfig-fig-title">FIG 01 // 双循环可观测性与 Agent 评估管线</span>
    <span class="mfig-fig-sub">O11y-1 Flash 通过 mcp-grafana 执行工具导向的遥测任务，Gavel-1 家族则以单次非因果前向传播为完整会话记录评分。</span>
  </figcaption>
</figure>

## 模型总览矩阵

Grafana Labs 在 Hugging Face 上以 **Apache 2.0** 授权释放了四个开源权重版本，同时在 Grafana Cloud Agent Observability 中提供私人预览（Private Preview）的 27B 云端旗舰裁判模型：

<style>
.gfm-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px;margin:1.5rem 0}
.gfm-card{background:var(--mono-card-bg,#F0EFEB);border:1px solid var(--mono-grid,#DEDDD6);padding:16px 18px;border-radius:6px}
.gfm-card--dark{background:#1C1C1A;color:#F0EFEB;border-color:#1C1C1A}
.gfm-tag{font-family:var(--mono-mono-font,monospace);font-size:10px;font-weight:700;letter-spacing:.1em;color:var(--mono-muted,#8F8E88);text-transform:uppercase;margin-bottom:6px}
.gfm-card--dark .gfm-tag{color:#B0AFA9}
.gfm-title{font-size:16px;font-weight:700;margin:0 0 6px;letter-spacing:-.01em}
.gfm-meta{font-size:13px;line-height:1.55;margin:0;color:var(--mono-l2,#4A4944)}
.gfm-card--dark .gfm-meta{color:#C6C5BF}
.gfm-kpi{font-family:var(--mono-mono-font,monospace);font-size:12px;font-weight:700;margin-top:10px;padding-top:8px;border-top:1px solid var(--mono-grid,#DEDDD6)}
.gfm-card--dark .gfm-kpi{border-top-color:#2E2D29;color:#F0EFEB}
</style>
<div class="gfm-grid">
  <div class="gfm-card gfm-card--dark">
    <div class="gfm-tag">执行型 VLM · Apache 2.0</div>
    <div class="gfm-title">O11y-1 Flash (BF16 &amp; FP8)</div>
    <p class="gfm-meta">基于 <code>Qwen3.8-27B</code> 微调的 27B 视觉语言模型，可通过 <code>mcp-grafana</code> 创建仪表盘、编写 PromQL/LogQL/TraceQL 并调查事件。FP8 版本体积缩减至约 30.9 GB，支持单卡部署。</p>
    <div class="gfm-kpi">81.3% Pass^3 (o11y-bench 1.1) · 262k 上下文</div>
  </div>
  <div class="gfm-card">
    <div class="gfm-tag">裁判模型 · Private Preview (Cloud)</div>
    <div class="gfm-title">Gavel-1 (27B)</div>
    <p class="gfm-meta">Gavel-1 家族中最大的非因果决策模型，托管于 Grafana Cloud Agent Observability，专注于捕捉隐蔽的幻觉与无根据的结论，且不生成多余文本。</p>
    <div class="gfm-kpi">88.2 JudgeBench · 1.1 秒/次 · 1/4 Haiku 5.5 成本</div>
  </div>
  <div class="gfm-card">
    <div class="gfm-tag">裁判模型 · Apache 2.0</div>
    <div class="gfm-title">Gavel-1 Flash (4.67B)</div>
    <p class="gfm-meta">基于 <code>perplexity-ai/pplx-decider-flash-v1.3</code>（<code>Qwen3.5-4B</code> 骨干）微调。在完整 32,768 token 上下文的 BF16 推理仅需约 18 GiB 显存，单张 24 GB GPU 即可运行。</p>
    <div class="gfm-kpi">64.2 JudgeBench · 中位数 338 ms (11k tok, B200)</div>
  </div>
  <div class="gfm-card">
    <div class="gfm-tag">分流裁判 · Apache 2.0</div>
    <div class="gfm-title">Gavel-1 Nano (2.21B)</div>
    <p class="gfm-meta">基于 <code>vllm-sr/d3-nano</code>（<code>Qwen3.5-2B</code> 骨干）微调，锁定 12 GB GPU 的高吞吐量初筛场景；不可单独作为通过闸门（会放行 45% 的失败会话）。</p>
    <div class="gfm-kpi">37.7 JudgeBench · 最低 12 GB GPU</div>
  </div>
</div>

---

## 第一部分：O11y-1 Flash — 27B 开源可观测性 Agent 模型

**O11y-1 Flash** 是基于阿里巴巴 `Qwen/Qwen3.8-27B` 微调的 270 亿参数视觉语言条件生成模型。Grafana Labs 并非只拿静态文档微调，而是从 **Grafana Assistant** 在合成可观测性环境中跑完的真实评估轨迹（trajectories）中，精选出高质量的 Agent 工作流程进行蒸馏训练。

<figure class="mfig-fig">
  <img src="/images/grafana-ai-models/fig01-o11y-1-flash-summary.avif" width="1200" height="675" alt="Grafana O11y-1 Flash 基准测试摘要：在 o11y-bench 1.1 达到 81.3% Pass^3，参数规模比 Kimi-K3 少约 100 倍" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">FIG 02 // Grafana O11y-1 Flash 基准测试总览</span>
    <span class="mfig-fig-sub">在 o11y-bench 1.1 上取得 81.3% Pass^3（64 项任务中有 52 项在三次尝试中全部通过），以少 104 倍的总参数量追平 Kimi-K3（2.8T 总参数 / 104B 活跃参数）。来源：Grafana Labs。</span>
  </figcaption>
</figure>

### 训练数据与轨迹筛选

监督式数据集包含 **11,976 笔训练样本**（11,568 笔纯文本 + 408 笔含图像输入）与 **790 笔验证样本**（760 笔纯文本 + 30 笔含图像），涵盖 **65 个独立保留的场景**。关键在于训练与验证是以“完整场景”而非“单一对话轮次”切分，确保模型无法跨切分记忆多步骤流程。

每笔样本都包含完整的前置对话、工具定义、工具调用与返回结果，以及可视化工具输出，并完整保留 **Thinking 模式的推理过程**。超过 131,072 token 或格式不符的样本会直接剔除，绝不静默截断。

### LoRA + 双重前向 KL 正则化配方

为了在不破坏 `Qwen3.8-27B` 通用推理与视觉理解能力的前提下强化 Grafana 工具使用能力，Grafana Labs 冻结了视觉编码器，并针对语言模型中的全注意力投影层（`q_proj`, `k_proj`, `v_proj`, `o_proj`）与 Gated DeltaNet 线性注意力投影层（`in_proj_qkv`, `in_proj_z`, `out_proj`）套用 **LoRA（`r=16`, `alpha=32`, `dropout=0.05`）**。训练使用 Axolotl 与 DeepSpeed ZeRO-3（搭配 CPU 参数卸载），在 **6 张 NVIDIA B200** 上以 131,072 token 上下文长度训练 **1 个 Epoch（499 次优化更新）**。

此训练配方最值得借鉴的设计，是针对冻结基底模型加入**双重前向 KL 散度正则化**：

```text
loss = completion cross-entropy
     + 0.05 × mean prefix KL(Base || fine-tuned model)
     + 0.10 × mean response KL(Base || fine-tuned model)
```

其中 *prefix* 为模型在给出最终答案或工具调用前的内部推理区段，*response* 则为实际的回答或工具调用载荷。对 response 施加较强的 KL 惩罚（`0.10` 对比 `0.05`）可防止输出格式漂移。在通用能力回归测试中，O11y-1 Flash 在 **IFBench 取得 79.0**（基底模型为 79.5）、在 **HLE 取得 30.2**（基底模型为 30.8），差异完全落在评估误差范围内。

### o11y-bench 1.1 实测表现与推理强度权衡

在 [o11y-bench 1.1](https://o11ybench.ai/leaderboard/)（共 64 项任务，每项执行 3 次，每组配置共 192 次试验，由 `claude-haiku-5-5@high` 评分）上，严格指标 **Pass^3** 要求任务必须在**三次尝试中全部拿到满分 1.0** 才算通过：

| 模型 | 推理强度 | Pass^3 | Pass@3 | 单次通过率 | 平均得分 | 超时次数 |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Qwen3.8-27B | Low | 41/64 (64.1%) | 61/64 (95.3%) | 155/192 (80.7%) | 0.9087 | 5 |
| Qwen3.8-27B | High | 39/64 (60.9%) | 56/64 (87.5%) | 147/192 (76.6%) | 0.8597 | 9 |
| O11y-1 Flash | Medium | 47/64 (73.4%) | **64/64 (100%)** | 169/192 (88.0%) | 0.9500 | **0** |
| **O11y-1 Flash** | **High** | **52/64 (81.3%)** | 63/64 (98.4%) | **176/192 (91.7%)** | **0.9721** | **0** |

从分类细项中可以观察到几个关键工程现象：

- **零超时（0 Timeouts）：** 基底 `Qwen3.8-27B` 在 Low 与 High 强度分别发生 5 次与 9 次超时；O11y-1 Flash 在 Medium 与 High 强度皆保持 **0 次超时**。
- **推理强度并非全面线性提升：** High 强度在 **事件调查（10/11）**、**Tempo Traces（10/13，基底的 2 倍）** 与 **Prometheus Metrics（14/17）** 表现最强；但 Medium 强度在 **仪表盘构建（5/7 对比 3/7）** 反而更佳，且达成 **100% Pass@3（64/64）**。
- **排行榜定位：** 对照 2026 年 12 月 4 日的 o11y-bench 1.1 快照，81.3% Pass^3 位居**总排名第 24 名**与**开源权重第 2 名**（仅次于 Muse Spark Open 的 85.9%），并追平 **Kimi K3 (max)**、**Mistral Large 4.0 (high)**、**GLM-5.3 (max)** 与 **DeepSeek V4.1 Flash 1017 (max)**（且以 98.4% Pass@3 在同分排序中领先）。

### 无校准数据的 FP8 区块量化（`o11y-1-flash-fp8`）

针对单卡部署需求，Grafana Labs 同步释放 `grafanalabs/o11y-1-flash-fp8`，采用**无校准数据的区块式 FP8 量化（`float8_e4m3fn`、`128 × 128` 区块、动态激活值缩放）**，将检查点大小压缩至约 **30.9 GB**（BF16 的 55.6%），配置格式与官方 `Qwen/Qwen3.8-27B-FP8` 完全一致。

量化仅针对 **407 个线性层权重**（Gated DeltaNet、全注意力与 MLP 投影层）搭配 BF16 的 `weight_scale_inv` 张量；其余 **792 个关键张量维持与 BF16 位元级完全一致**，包括完整的视觉编码器、词嵌入层、`lm_head`、RMSNorm、DeltaNet 门控状态参数以及 MTP 推测解码头（`mtp.fc`）。在 55,108 个真实 o11y-bench 1.1 响应 token 的 Teacher-Forced 评估中，FP8 与 BF16 的 **Top-1 一致率达 98.5%**（工具调用轮次达 98.6%），每 token NLL 仅增加 `+0.0019`。

### 使用 vLLM 与 `mcp-grafana` 部署

在单张 96 GB GPU（如 RTX PRO 6000 Blackwell）上运行 FP8 版本时，权重仅占约 29 GiB，在完整的 262,144 token 上下文下仍可保留约 54 GiB 供 KV Cache 使用：

```sh
vllm serve grafanalabs/o11y-1-flash-fp8 \
  --tensor-parallel-size 1 \
  --reasoning-parser qwen3 \
  --enable-auto-tool-choice --tool-call-parser qwen3_xml \
  --speculative-config '{"method": "qwen3_next_mtp", "num_speculative_tokens": 3}' \
  --max-model-len 262144 --enable-prefix-caching
```

接着搭配官方 [Grafana MCP Server](https://github.com/grafana/mcp-grafana)（`uvx mcp-grafana`）并配置最小权限的 `GRAFANA_SERVICE_ACCOUNT_TOKEN`，即可让 Agent 安全地查询 Prometheus、Loki、Tempo 并操作仪表盘与事件管理。

---

## 第二部分：Gavel-1 — 免生成文本的非因果 Agent 裁判家族

即使是最优秀的 Agent 也会出现“静默失败”：例如引用查询结果中不存在的数值、捏造 Span 耗时，或在面板空白时回报完成。若在生产环境中全面调用商业前沿 LLM 作为裁判，不仅延迟高、成本惊人，还会将内部运维会话传送至外部 API。

**Grafana Gavel-1** 采用截然不同的思路：将生成式 LLM-as-a-judge 替换为**非因果决策模型（Noncausal Decision Models）**。Gavel-1 基于 Perplexity 的 `pplx-decider` 架构（以及 vLLM Semantic Router 团队的 `d3-nano`），**没有语言模型输出头（LM Head），也不会生成任何文字**。骨干网络会以**非因果全注意力（noncausal full attention）**在单次前向传播中读取整份会话记录，再由轻量级 Readout Head 直接输出三个类别的校准概率：`0: Fail`、`1: Partial` 与 `2: Pass`。

<figure class="mfig-fig">
  <img src="/images/grafana-ai-models/fig02-gavel-1-summary.avif" width="1200" height="675" alt="Grafana Gavel-1 基准测试摘要：JudgeBench 达 88.2 分，比 Claude Haiku 5.5 快 4 倍且更具成本效益" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">FIG 03 // Grafana Gavel-1 与 Claude Haiku 5.5 性能对比</span>
    <span class="mfig-fig-sub">Gavel-1（27B，Grafana Cloud 私人预览）在 JudgeBench 取得 88.2 分，单次判断仅需 1.1 秒，比 Claude Haiku 5.5（66.0 分、4.5 秒）快 4 倍且节省高达 75% 评估成本。来源：Grafana Labs。</span>
  </figcaption>
</figure>

### JudgeBench 评测与成本效益曲线

Grafana Labs 在 **Grafana JudgeBench** 保留测试集上评估了整个家族——包含 **94 个未见过任务的 538 笔合成会话**（354 笔失败或部分完成会话 + 184 笔成功会话）。评分公式定义为 `(成功会话通过率 %) − (失败会话通过率 %)`，0 分等同随机猜测，100 分代表完全精准：

| 裁判模型 | 参数量 | 获取方式 | JudgeBench 分数 (90% CI) | 实测特性 |
| --- | ---: | --- | ---: | --- |
| **Gavel-1** | 27B | Grafana Cloud (私人预览) | **88.2** [84.9, 91.3] | 1.1 秒延迟；预估可节省约 75% 评估支出 |
| Claude Haiku 5.5 | — | 商业 API | 66.0 [61.4, 70.7] | 4.5 秒延迟；100% 基准成本 |
| **Gavel-1 Flash** | 4.67B | **开源权重 (Apache 2.0)** | **64.2** [58.7, 69.1] | 与 Haiku 5.5 统计平手 (−1.8 [−8.8, +4.9])；中位数 338 ms |
| Jev 1.14 | — | 商业 API | 60.6 [55.4, 65.9] | — |
| **Gavel-1 Nano** | 2.21B | **开源权重 (Apache 2.0)** | **37.7** [32.7, 42.0] | 仅适合高速初筛；会放行 45% 的失败会话 |
| `pplx-decider-flash-v1.3` (基底) | 5B | 开源权重 | 32.0 [28.0, 36.0] | 微调前会放行 67% 的失败会话 |

<figure class="mfig-fig">
  <img src="/images/grafana-ai-models/fig03-gavel-1-cost-vs-score.avif" width="1200" height="675" alt="Grafana JudgeBench 538 笔会话的成本与准确率散点图，比较 Gavel-1 Nano、Gavel-1 Flash、Gavel-1 与 Haiku 5.5" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">FIG 04 // Grafana JudgeBench 成本与准确率分布（538 笔会话）</span>
    <span class="mfig-fig-sub">微调使 Gavel-1 Flash 较基底 Decider Flash 1.3 跃升 +32.2 分，以约 4% 的相对成本追平 Claude Haiku 5.5；Gavel-1 (27B) 则以 Haiku 5.5 四分之一的成本达到 88.2 分。来源：Grafana Labs。</span>
  </figcaption>
</figure>

### 训练配方：交叉熵 + Brier Score + 权重混合

Gavel-1 Flash（`perplexity-ai/pplx-decider-flash-v1.3` / `Qwen3.5-4B` 骨干）仅使用 **61 个任务的 337 笔合成会话**（含不同截断长度与格式共 1,126 笔训练样本），在单张 NVIDIA B200 上以 LoRA（`r=16, alpha=32`）与 255 列 Readout Head 训练 **50 个优化步骤**。

配方中有两项关键技巧值得工程团队关注：

1. **重视概率校准的损失函数：** `loss = cross-entropy (label smoothing 0.05) + 0.5 × Brier score`。Brier Score 直接惩罚过度自信的误判，使模型输出的概率值更适合用来排序人工复核队列。
2. **权重混合（Weight Blending）：** Grafana 并未直接套用 100% 的微调权重差值，而是将 Flash 权重混合至训练后权重的 **60%**（Nano 为 **50%**）。这让 Gavel-1 Flash 在 **S1MB（135 项公开裁判基准测试）** 上维持了 **63.6** 的成绩（基底模型为 63.0），完全保留通用判断能力。

### 本地推理需求与使用限制

由于 Gavel-1 Flash 仅执行单次前向传播、不做自回归生成，推理时**完全不需要配置 KV Cache**。在 32,768 token 满载长度下以 BF16 运行仅需约 **18 GiB 显存**（权重占 8.6 GiB），可轻松部署于单张 **24 GB GPU**，并在 B200 上以 **338 ms** 完成 11,000 token 会话的评分。

```python
import sys
from pathlib import Path
from huggingface_hub import snapshot_download

checkpoint = Path(snapshot_download("grafanalabs/gavel-1-flash"))
sys.path.insert(0, str(checkpoint / "source" / "src"))
from pplx_decider import Decider

judge = Decider.from_pretrained(checkpoint, device="cuda", locate=False)
response = judge.decide({"state": session_transcript, "questions": {"outcome": OUTCOME}})
probs = response["answers"]["outcome"]["probabilities"]  # "0": fail, "1": partial, "2": pass
flag_for_review = probs["2"] < 0.5
```

使用前仍须留意官方模型卡明确列出的实务限制：

- **非独立通过闸门：** Gavel-1 Flash 仍会放行 **27% 的失败会话**（在 42 个“表面完整但无证据支撑”的陷阱案例中会放行 13 个），并误杀 **9% 的成功会话**；Gavel-1 Nano 则会放行 **45% 的失败会话**。请将其用于**排序与筛选人工复核队列**，并依据自身标注数据校准 `P(pass)` 阈值。
- **不进行外部事实核查：** 模型仅依据记录中的 `User:`、`Agent: Call` 与 `Tool: Result` 进行判断，不会重新向 Prometheus 或 Tempo 发起查询。
- **非安全边界：** 虽然训练时已教导模型将会话内容视为不可信证据而非指令，但模型卡明确指出这**不是安全边界**，权限管控与数据隔离仍须在外部系统落实。

## 结语

通过 **O11y-1 Flash** 与 **Gavel-1**，Grafana Labs 展现了垂直领域 AI 工程的务实范本：以强大的开源骨干模型（`Qwen3.8-27B`、`Qwen3.5-4B`、`Qwen3.5-2B`）为基础，结合真实的工具调用与评估轨迹，通过 KL 散度与权重混合保留通用能力，并将 **Apache 2.0** 权重连同完整的 `vLLM`、FP8 与 `mcp-grafana` 部署配方一并开源释放。

<p class="mfig-source-note"><strong>完整官方参考链接：</strong> <a href="https://grafana.com/ai/models/" target="_blank" rel="noopener noreferrer">Grafana AI Models</a> · <a href="https://grafana.com/blog/introducing-grafana-o11y-1-flash/" target="_blank" rel="noopener noreferrer">Introducing Grafana O11y-1 Flash</a> · <a href="https://grafana.com/blog/introducing-gavel-1/" target="_blank" rel="noopener noreferrer">Introducing Grafana Gavel-1</a> · <a href="https://huggingface.co/grafanalabs/o11y-1-flash" target="_blank" rel="noopener noreferrer">HF: o11y-1-flash (BF16)</a> · <a href="https://huggingface.co/grafanalabs/o11y-1-flash-fp8" target="_blank" rel="noopener noreferrer">HF: o11y-1-flash-fp8</a> · <a href="https://huggingface.co/grafanalabs/gavel-1-flash" target="_blank" rel="noopener noreferrer">HF: gavel-1-flash</a> · <a href="https://huggingface.co/grafanalabs/gavel-1-nano" target="_blank" rel="noopener noreferrer">HF: gavel-1-nano</a> · <a href="https://github.com/grafana/mcp-grafana" target="_blank" rel="noopener noreferrer">GitHub: grafana/mcp-grafana</a> · <a href="https://o11ybench.ai/leaderboard/" target="_blank" rel="noopener noreferrer">o11y-bench 1.1 Leaderboard</a> · <a href="https://grafana.com/docs/grafana/latest/ai-tools/o11y-1-flash/" target="_blank" rel="noopener noreferrer">Grafana Docs: O11y-1 Flash</a> · <a href="https://grafana.com/docs/grafana-cloud/observe-and-act/agent-observability/evaluate-and-improve/judge-task-completion-with-gavel-1/" target="_blank" rel="noopener noreferrer">Grafana Docs: Judge Task Completion with Gavel-1</a></p>
