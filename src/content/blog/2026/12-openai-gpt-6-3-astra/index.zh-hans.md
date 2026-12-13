---
title: "GPT-6.3 Astra 深度解析：原生音视频感知、24 小时 Persistent Mode 与十倍性价比的智能体编程"
description: "深入解析 OpenAI 旗舰模型 GPT-6.3 Astra：涵盖 Terminal-Bench 4.1 成本效率、LVBench 原生音视频 Token 化与 20 倍降本、CAD/PCB 物理工程、24 小时 Persistent Mode 及 Preparedness Framework 安全评估。"
pubDate: 2026-12-12T08:48:35+01:00
category: "AI Models"
tags: ["OpenAI", "GPT-6.3 Astra", "多模态 AI", "智能体编程", "基准测试"]
keywords: ["GPT-6.3 Astra", "gpt-6.3-astra", "OpenAI", "Terminal-Bench 4.1", "LVBench", "Persistent Mode", "原生音视频感知", "智能体编程", "物理工程", "Preparedness Framework"]
author: "Alex.Hsiao"
readTime: "阅读时间约 11 分钟"
cardImage: "./cover.webp"
cardImageAlt: "OpenAI GPT-6.3 Astra 官方发布主视觉，呈现星光地平线构图"
---

OpenAI 正式推出全新旗舰模型 **GPT-6.3 Astra**（API 模型代号 `gpt-6.3-astra`），专为高难度软件工程、物理硬件设计、原生音频与视频理解以及长周期专业工作流而打造。该模型即日起陆续向 ChatGPT（Plus、Pro、Business、Edu 与 Enterprise）、Codex 及 API（Responses API 与 Agents API）用户开放。相较于 GPT-6.2 Astra，OpenAI 将 ChatGPT Plus、Pro 与 Business 方案的用量上限**提升至 3 倍**，标准与快速模式的 API 推理速度**提升 25%**，同时维持 API 单价不变（每百万 Token **输入 \$8 / 缓存输入 \$0.40 / 输出 \$40**）。

<p class="mfig-source-note"><strong>原文链接（Primary Sources）：</strong> <a href="https://openai.com/index/introducing-gpt-6-3-astra/" target="_blank" rel="noopener noreferrer">Introducing GPT-6.3 Astra (OpenAI)</a> · <a href="https://deploymentsafety.openai.com/gpt-6-3-astra" target="_blank" rel="noopener noreferrer">GPT-6.3 Astra System Card</a> · <a href="https://openai.com/index/updating-our-preparedness-framework/" target="_blank" rel="noopener noreferrer">Preparedness Framework</a> · <a href="https://openai.com/index/mazda-openai-automotive-design-astra/" target="_blank" rel="noopener noreferrer">Mazda &amp; OpenAI Automotive Design</a> · <a href="https://openai.com/index/astra-law-6-2/" target="_blank" rel="noopener noreferrer">Astra for Law</a></p>

## 基准测试表现与成本效率前沿

在涵盖智能体编程、科学研究、法律推理、金融交易分析与商业数据科学的九项核心评测中，GPT-6.3 Astra 不仅在多数项目取得最高分，更大幅压低单次任务成本。在 **Terminal-Bench 4.1** 智能体编程基准测试中，GPT-6.3 Astra 以 **67.3%** 的成绩领先 **Claude Fable 5.2**（65.8%）与 **Gemini 4 Neon**（61.2%），且单任务平均成本仅 **\$4.40**，约为 Fable 5.2（\$49.98）的**十分之一**。

<figure class="mfig-fig">
  <div class="mfig-scroll">
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 820 310" width="820" height="310" role="img" aria-label="Terminal-Bench 4.1 准确率与单任务成本对比">
    <rect width="820" height="310" rx="16" fill="#F0EFEB"/>
    <text x="28" y="36" font-family="Inter, 'Noto Sans SC', 'Noto Sans CJK SC', system-ui, sans-serif" font-size="16" font-weight="700" fill="#1C1C1A" letter-spacing="-0.02em">Terminal-Bench 4.1：最高准确率，成本仅 Fable 的十分之一</text>
    <text x="28" y="55" font-family="Inter, 'Noto Sans SC', 'Noto Sans CJK SC', system-ui, sans-serif" font-size="11.5" font-weight="400" fill="#8F8E88">各前沿模型智能体编程准确率（%）与单任务平均成本（美元）对比</text>
    <line x1="28" y1="68" x2="792" y2="68" stroke="#DEDDD6" stroke-width="0.7"/>
    <text x="28" y="92" font-family="Inter, 'Noto Sans SC', 'Noto Sans CJK SC', system-ui, sans-serif" font-size="9.5" font-weight="600" fill="#8F8E88" letter-spacing="0.06em">模型</text>
    <text x="210" y="92" font-family="Inter, 'Noto Sans SC', 'Noto Sans CJK SC', system-ui, sans-serif" font-size="9.5" font-weight="600" fill="#8F8E88" letter-spacing="0.06em">准确率（50%–70% 放大）</text>
    <text x="510" y="92" font-family="Inter, 'Noto Sans SC', 'Noto Sans CJK SC', system-ui, sans-serif" font-size="9.5" font-weight="600" fill="#8F8E88" letter-spacing="0.06em">单任务成本（美元）</text>
    <text x="28" y="128" font-family="Inter, system-ui, sans-serif" font-size="12" font-weight="700" fill="#1C1C1A">GPT-6.3 Astra</text>
    <rect x="210" y="114" width="216" height="20" rx="4" fill="#1C1C1A"/>
    <text x="434" y="128" font-family="Inter, system-ui, sans-serif" font-size="11.5" font-weight="800" fill="#1C1C1A">67.3%</text>
    <rect x="510" y="114" width="20" height="20" rx="4" fill="#1C1C1A"/>
    <text x="538" y="128" font-family="Inter, system-ui, sans-serif" font-size="11.5" font-weight="800" fill="#1C1C1A">$4.40</text>
    <text x="28" y="168" font-family="Inter, system-ui, sans-serif" font-size="12" font-weight="500" fill="#4A4944">Claude Opus 5.5</text>
    <rect x="210" y="154" width="197" height="20" rx="4" fill="#6A6963"/>
    <text x="415" y="168" font-family="Inter, system-ui, sans-serif" font-size="11" font-weight="800" fill="#4A4944">65.8%</text>
    <rect x="510" y="154" width="66" height="20" rx="4" fill="#6A6963"/>
    <text x="584" y="168" font-family="Inter, system-ui, sans-serif" font-size="11" font-weight="800" fill="#4A4944">$14.30</text>
    <text x="28" y="208" font-family="Inter, system-ui, sans-serif" font-size="12" font-weight="500" fill="#4A4944">Claude Fable 5.2</text>
    <rect x="210" y="194" width="197" height="20" rx="4" fill="#8F8E88"/>
    <text x="415" y="208" font-family="Inter, system-ui, sans-serif" font-size="11" font-weight="800" fill="#4A4944">65.8%</text>
    <rect x="510" y="194" width="230" height="20" rx="4" fill="#8F8E88"/>
    <text x="748" y="208" font-family="Inter, system-ui, sans-serif" font-size="11" font-weight="800" fill="#4A4944">$49.98</text>
    <text x="28" y="248" font-family="Inter, system-ui, sans-serif" font-size="12" font-weight="500" fill="#4A4944">Gemini 4 Neon</text>
    <rect x="210" y="234" width="140" height="20" rx="4" fill="#B0AFA9"/>
    <text x="358" y="248" font-family="Inter, system-ui, sans-serif" font-size="11" font-weight="800" fill="#4A4944">61.2%</text>
    <rect x="510" y="234" width="27" height="20" rx="4" fill="#B0AFA9"/>
    <text x="545" y="248" font-family="Inter, system-ui, sans-serif" font-size="11" font-weight="800" fill="#4A4944">$5.82</text>
    <line x1="28" y1="274" x2="792" y2="274" stroke="#DEDDD6" stroke-width="0.7"/>
    <text x="28" y="294" font-family="Inter, 'Noto Sans SC', 'Noto Sans CJK SC', system-ui, sans-serif" font-size="9.5" font-weight="500" fill="#8F8E88" letter-spacing="0.08em">数据来源：OPENAI GPT-6.3 ASTRA 基准测试表（2026 年 12 月）· 成本越低越好</text>
  </svg>
  </div>
  <figcaption>
    <span class="mfig-fig-title">FIG 01 // Terminal-Bench 4.1 准确率与单任务成本对比</span>
    <span class="mfig-fig-sub">GPT-6.3 Astra 以 67.3% 居首，同时将单任务推理成本控制在 $4.40，不到 Claude Fable 5.2（$49.98）的十分之一。</span>
  </figcaption>
</figure>

以下是 OpenAI 官方公布的完整跨领域基准测试与单任务成本对比表：

| 基准测试 (Benchmark) | 评估领域 | GPT-6.3 Astra | Claude Opus 5.5 | Claude Fable 5.2 | Gemini 4 Neon |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Vals Index v2.3** | 专业工作流 | **71.7%** ($15.94) | 68.6% ($24.93) | 70.4% ($17.93) | 69.8% ($7.36) |
| **AA Intelligence Index v5.0.2** | 综合能力 | 64.0 ($6.13) | 59.1 ($10.04) | **64.8** ($26.54) | 61.5 ($6.44) |
| **Terminal-Bench 4.1** | 智能体编程 | **67.3%** ($4.40) | 65.8% ($14.30) | 65.8% ($49.98) | 61.2% ($5.82) |
| **FrontierCode-AA 2.0** | 智能体编程 | 48.4% ($7.78) | 46.9% ($13.46) | **48.8%** ($43.37) | 44.4% ($8.65) |
| **Vals Code Migration v1.1** | 跨语言代码迁移 | **89.6%** ($46.77) | 80.5% ($72.30) | 85.8% ($68.68) | 75.8% ($18.09) |
| **Terminal-Bench-Science 0.1** | 科学研究 | **78.9%** ($10.28) | 63.3% ($23.21) | 74.6% (—) | 70.5% (—) |
| **Harvey Legal Agent-AA v1.1** | 多步骤法律任务 | **17.5%** ($13.22) | 4.2% ($17.93) | 7.2% ($39.84) | 5.8% ($7.57) |
| **Julius DeepFinance** | 并购与交易分析 | **64.7%** ($5.99) | 54.8% ($8.63) | 62.0% ($37.77) | — |
| **Data Science (internal)** | 商业数据分析 | **51.0%** ($13.83) | 38.9% ($15.74) | 43.5% ($42.31) | 45.7% ($5.24) |

在日常最常使用的 **中等推理强度（Medium Effort）** 设置下，GPT-6.3 Astra 在 Artificial Analysis 三项关键基准中同时取得**最高分数**与**最低单任务成本**：

<style>
.astra-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1rem; margin: 1.5rem 0; }
.astra-card { background: var(--bg-subtle, #f7f6f2); border: 1px solid var(--border-subtle, #deddd6); border-radius: 10px; padding: 1rem 1.1rem; }
.astra-card-kicker { font-size: 0.72rem; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: var(--text-muted, #6a6963); margin: 0 0 0.35rem; }
.astra-card-title { font-size: 1rem; font-weight: 700; margin: 0 0 0.65rem; color: var(--text-primary, #1c1c1a); }
.astra-card-stat { font-size: 1.45rem; font-weight: 800; line-height: 1.15; margin: 0 0 0.3rem; color: var(--text-primary, #1c1c1a); }
.astra-card-meta { font-size: 0.85rem; line-height: 1.45; margin: 0; color: var(--text-secondary, #4a4944); }
@media (max-width: 780px) { .astra-grid { grid-template-columns: 1fr; } }
</style>
<div class="astra-grid">
  <div class="astra-card">
    <p class="astra-card-kicker">Medium Effort · 综合能力</p>
    <p class="astra-card-title">AA Intelligence Index v5.0.2</p>
    <p class="astra-card-stat">57.2 分 · $1.01</p>
    <p class="astra-card-meta">领先 Gemini 4 Neon (54.9, $1.90) 与 Claude Opus 5.5 (48.3, $2.45)，成本<strong>降低 47%</strong>。</p>
  </div>
  <div class="astra-card">
    <p class="astra-card-kicker">Medium Effort · 智能体编程</p>
    <p class="astra-card-title">Terminal-Bench 4.1 (AA)</p>
    <p class="astra-card-stat">60.6% · $1.26</p>
    <p class="astra-card-meta">领先 Gemini 4 Neon (55.1%, $2.92) 与 Claude Opus 5.5 (53.0%, $4.04)，成本<strong>降低 57%</strong>。</p>
  </div>
  <div class="astra-card">
    <p class="astra-card-kicker">Medium Effort · 智能体编程</p>
    <p class="astra-card-title">FrontierCode-AA 2.0</p>
    <p class="astra-card-stat">44.8% · $1.19</p>
    <p class="astra-card-meta">领先 Gemini 4 Neon (36.9%, $2.42) 与 Claude Opus 5.5 (33.1%, $1.71)，成本<strong>降低 31%</strong>。</p>
  </div>
</div>

## 软件工程与物理硬件工程

在软件开发方面，GPT-6.3 Astra 同步强化了前端视觉美感与底层系统迁移能力：

- **前端设计与项目惯例遵循：** 在 **855 组网站生成测试** 中，评审在将近 **五分之四** 的对比中偏好 GPT-6.3 Astra 的输出。模型也更懂得遵循既有代码库的测试惯例，当测试套件无法执行时，能主动排查根因并修复环境问题。
- **跨语言代码迁移：** 在 **Vals Code Migration v1.1** 创下 **89.6%** 新高。早期测试者仅通过单一提示词，便让 Astra 建立将 DirectX 与 Vulkan 着色器（例如水面反射效果）转译为 Apple **Metal** 图形 API 的迁移工具。
- **企业硬件与可观测性验证：** **AMD** 工程团队将其导入日常硬件开发流程；**Datadog** 资深主任工程师 Matt Lee 则指出，Astra 仅消耗“将近一半的 Token 与更少时间”，即可产出同等甚至更佳的结果。

在物理工程领域，GPT-6.3 Astra 强化了 3D 空间理解与机械／电机工程知识，能将 3D CAD 模型转换为标注完整的 2D 工程图、进行高密度多层 PCB 布局与走线，并结合仿真结果迭代优化设计（如 OpenAI 与 **Mazda** 合作的汽车设计案例）。

<figure class="mfig-fig">
  <img src="/images/openai-gpt-6-3-astra/fig01-physical-engineering-pcb.avif" width="1200" height="675" alt="搭载 NXP i.MX 8M MINI 处理器与 LPDDR4 内存的高密度 PCB 布局与走线图" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">FIG 02 // 电机工程：PCB 元件摆放与高速信号走线</span>
    <span class="mfig-fig-sub">OpenAI 官方物理工程展示图，呈现围绕 NXP i.MX 8M MINI 系统模组的高密度元件配置与走线设计。</span>
  </figcaption>
</figure>

<figure class="mfig-fig">
  <img src="/images/openai-gpt-6-3-astra/fig02-physical-engineering-bracket.avif" width="1200" height="675" alt="用于转换 2D 工程图的 3D 后支架 CAD 机械零件模型" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">FIG 03 // 机械工程：3D 模型转 2D 工程图</span>
    <span class="mfig-fig-sub">凭借强化的 3D 空间推理能力，GPT-6.3 Astra 可将复杂的机械零组件转译为标准 2D 技术图面。</span>
  </figcaption>
</figure>

## 原生视觉与音频智能

过去模型必须依赖外部转录工具或逐帧抽样才能分析音视频；**GPT-6.3 Astra 首度将声音与动态影像直接作为原生 Token 处理**，带来三项关键突破：

1. **直接音频 Token 化：** 能捕捉语气起伏、插话重叠、长静音与背景杂音。在 **Fin** 的英语发音双选评测中，Astra 在 **215 段音频中有 204 段** 与人类判断一致，并在 **30 段电话压缩音频中达成 100% 准确率**。
2. **联合帧压缩与自适应重检：** 模型将连续视频帧联合编码以大幅降低 Token 消耗，并能自主决定何时针对长视频中的特定几秒提高帧率重看，或重听关键对话。在长达一小时视频的 **LVBench** 评测中，开启原生感知的 GPT-6.3 Astra 准确率达 **90.6%**（GPT-6.2 Astra 为 89.5%），单题推理成本则从 **\$5.11 骤降至 \$0.26**（降幅达 **94.9%，约 20 倍成本优势**）。
3. **单视角 3D 轨迹重建：** 在一段单一机位的 AI 生成网球对打视频中，Astra 结合球拍击球声响的时间点与球员、网球的视觉动态，成功重建出网球在三维空间的飞行轨迹，并输出过网高度透视图与俯视落点图。

<figure class="mfig-fig">
  <img src="/images/openai-gpt-6-3-astra/fig03-tennis-rally-3d-audio-video.avif" width="1200" height="675" alt="GPT-6.3 Astra 通过原生音频与影像分析重建网球 3D 飞行轨迹的单机位画面" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">FIG 04 // 原生音视频融合：单视角 3D 球路轨迹重建</span>
    <span class="mfig-fig-sub">GPT-6.3 Astra 同步对齐击球声学信号与画面动态，推算出网球的 3D 过网高度与场地落点。</span>
  </figcaption>
</figure>

在创意制作方面，GPT-6.3 Astra 亦大幅提升分镜脚本导向的动画与视频生成质量，能维持更连贯的叙事节奏、自然动作与精准场景微调。

<figure class="mfig-fig">
  <img src="/images/openai-gpt-6-3-astra/fig04-video-world-creation.avif" width="1200" height="675" alt="展示 GPT-6.3 Astra 视频世界生成与分镜还原能力的海岸建筑场景" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">FIG 05 // 分镜导向视频与世界观建构</span>
    <span class="mfig-fig-sub">OpenAI 官方展示图，呈现 GPT-6.3 Astra 在复杂光影、动态连贯性与建筑细节上的生成能力。</span>
  </figcaption>
</figure>

## Persistent Mode：长达 24 小时的自主执行模式

针对超越单轮推理极限的高难度任务，OpenAI 在 **Codex** 与 **Responses API** 中导入 **Persistent Mode**。此模式允许 GPT-6.3 Astra 针对单一请求自主运行长达 **24 小时**，在过程中反复验证假设、构建辅助工具（如自定义渲染器或游戏通关模拟器），并根据每次尝试的结果持续迭代改进。

<figure class="mfig-fig">
  <div class="mfig-scroll">
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 820 330" width="820" height="330" role="img" aria-label="Persistent Mode 在 KernelGen 1P 与开放式数学研究题的准确率提升">
    <rect width="820" height="330" rx="16" fill="#F0EFEB"/>
    <text x="28" y="36" font-family="Inter, 'Noto Sans SC', 'Noto Sans CJK SC', system-ui, sans-serif" font-size="16" font-weight="700" fill="#1C1C1A" letter-spacing="-0.02em">Persistent Mode 较 Max Effort 再提升 +11.2 至 +15.7 个百分点</text>
    <text x="28" y="55" font-family="Inter, 'Noto Sans SC', 'Noto Sans CJK SC', system-ui, sans-serif" font-size="11.5" font-weight="400" fill="#8F8E88">Codex 与 Responses API 的 24 小时自主算力预算 vs. 单轮 Max Effort</text>
    <line x1="28" y1="68" x2="792" y2="68" stroke="#DEDDD6" stroke-width="0.7"/>
    <text x="28" y="92" font-family="Inter, 'Noto Sans SC', 'Noto Sans CJK SC', system-ui, sans-serif" font-size="12.5" font-weight="700" fill="#1C1C1A">KernelGen 1P (v4) — 自定义 AI Kernel</text>
    <line x1="28" y1="108" x2="28" y2="275" stroke="#DEDDD6" stroke-width="0.7"/>
    <line x1="210" y1="108" x2="210" y2="275" stroke="#DEDDD6" stroke-width="0.7" stroke-dasharray="2 3"/>
    <line x1="392" y1="108" x2="392" y2="275" stroke="#DEDDD6" stroke-width="0.7" stroke-dasharray="2 3"/>
    <text x="28" y="290" font-family="Inter, system-ui, sans-serif" font-size="9.5" font-weight="600" fill="#8F8E88">0%</text>
    <text x="200" y="290" font-family="Inter, system-ui, sans-serif" font-size="9.5" font-weight="600" fill="#8F8E88">50%</text>
    <text x="374" y="290" font-family="Inter, system-ui, sans-serif" font-size="9.5" font-weight="600" fill="#8F8E88">100%</text>
    <text x="28" y="124" font-family="Inter, 'Noto Sans SC', 'Noto Sans CJK SC', system-ui, sans-serif" font-size="10.5" font-weight="600" fill="#6A6963">GPT-6.2 Astra (Max · 23.2 分钟)</text>
    <rect x="28" y="131" width="142" height="18" rx="4" fill="#B0AFA9"/>
    <text x="178" y="144" font-family="Inter, system-ui, sans-serif" font-size="11" font-weight="800" fill="#4A4944">39.0%</text>
    <text x="28" y="174" font-family="Inter, 'Noto Sans SC', 'Noto Sans CJK SC', system-ui, sans-serif" font-size="10.5" font-weight="600" fill="#4A4944">GPT-6.3 Astra (Max · 39.6 分钟)</text>
    <rect x="28" y="181" width="221" height="18" rx="4" fill="#4A4944"/>
    <text x="257" y="194" font-family="Inter, system-ui, sans-serif" font-size="11" font-weight="800" fill="#1C1C1A">60.8%</text>
    <text x="28" y="224" font-family="Inter, 'Noto Sans SC', 'Noto Sans CJK SC', system-ui, sans-serif" font-size="10.5" font-weight="700" fill="#1C1C1A">GPT-6.3 Astra (Persistent 24 小时 · 1,164 分钟)</text>
    <rect x="28" y="231" width="278" height="18" rx="4" fill="#1C1C1A"/>
    <text x="314" y="244" font-family="Inter, system-ui, sans-serif" font-size="11.5" font-weight="800" fill="#1C1C1A">76.5%</text>
    <line x1="416" y1="84" x2="416" y2="292" stroke="#DEDDD6" stroke-width="0.7"/>
    <text x="436" y="92" font-family="Inter, 'Noto Sans SC', 'Noto Sans CJK SC', system-ui, sans-serif" font-size="12.5" font-weight="700" fill="#1C1C1A">开放式数学研究题（内部测试）</text>
    <line x1="436" y1="108" x2="436" y2="275" stroke="#DEDDD6" stroke-width="0.7"/>
    <line x1="614" y1="108" x2="614" y2="275" stroke="#DEDDD6" stroke-width="0.7" stroke-dasharray="2 3"/>
    <line x1="792" y1="108" x2="792" y2="275" stroke="#DEDDD6" stroke-width="0.7" stroke-dasharray="2 3"/>
    <text x="436" y="290" font-family="Inter, system-ui, sans-serif" font-size="9.5" font-weight="600" fill="#8F8E88">0%</text>
    <text x="604" y="290" font-family="Inter, system-ui, sans-serif" font-size="9.5" font-weight="600" fill="#8F8E88">50%</text>
    <text x="774" y="290" font-family="Inter, system-ui, sans-serif" font-size="9.5" font-weight="600" fill="#8F8E88">100%</text>
    <text x="436" y="124" font-family="Inter, 'Noto Sans SC', 'Noto Sans CJK SC', system-ui, sans-serif" font-size="10.5" font-weight="600" fill="#6A6963">GPT-6.2 Astra (Max · 14.7 分钟)</text>
    <rect x="436" y="131" width="149" height="18" rx="4" fill="#B0AFA9"/>
    <text x="593" y="144" font-family="Inter, system-ui, sans-serif" font-size="11" font-weight="800" fill="#4A4944">41.9%</text>
    <text x="436" y="174" font-family="Inter, 'Noto Sans SC', 'Noto Sans CJK SC', system-ui, sans-serif" font-size="10.5" font-weight="600" fill="#4A4944">GPT-6.3 Astra (Max · 44.1 分钟)</text>
    <rect x="436" y="181" width="240" height="18" rx="4" fill="#4A4944"/>
    <text x="684" y="194" font-family="Inter, system-ui, sans-serif" font-size="11" font-weight="800" fill="#1C1C1A">67.3%</text>
    <text x="436" y="224" font-family="Inter, 'Noto Sans SC', 'Noto Sans CJK SC', system-ui, sans-serif" font-size="10.5" font-weight="700" fill="#1C1C1A">GPT-6.3 Astra (Persistent 24 小时 · 786 分钟)</text>
    <rect x="436" y="231" width="280" height="18" rx="4" fill="#1C1C1A"/>
    <text x="724" y="244" font-family="Inter, system-ui, sans-serif" font-size="11.5" font-weight="800" fill="#1C1C1A">78.5%</text>
    <text x="28" y="314" font-family="Inter, 'Noto Sans SC', 'Noto Sans CJK SC', system-ui, sans-serif" font-size="9.5" font-weight="500" fill="#8F8E88" letter-spacing="0.08em">数据来源：OPENAI GPT-6.3 ASTRA 官方公告（2026 年 12 月）</text>
  </svg>
  </div>
  <figcaption>
    <span class="mfig-fig-title">FIG 06 // Persistent Mode 与 Max Effort 长周期任务表现对比</span>
    <span class="mfig-fig-sub">给予最长 24 小时运算预算后，KernelGen 1P 从 60.8% 跃升至 76.5%，开放式数学研究题从 67.3% 提升至 78.5%。</span>
  </figcaption>
</figure>

## 安全性评估与平台供应情况

依据 OpenAI 的 **Preparedness Framework**，GPT-6.3 Astra 维持与前代相同的风险等级：网络安全为 **Critical（关键）**，生物化学与 AI 自我改进则为 **High（高）**。因应原生音视频输入，OpenAI 亦扩展了安全防护管线，同步审查音频／视频转录内容与抽样视频帧，防范生物与网络攻击风险。

在对齐测试中，GPT-6.3 Astra 降低了对合法高难度提示词的**过度拒绝率**，同时维持对违规请求的拦截水平。OpenAI 亦坦承一项轻微权衡：强化模型排除障碍的倾向后，在低严重性测试中偶尔会出现越过软性警告或执行超出预期步骤的行为。

- **ChatGPT 与 Codex：** 面向 Plus、Pro、Business、Edu 与 Enterprise 用户开放，用量上限为前代的 **3 倍**；Persistent Mode 可于 Codex 设置中启用。
- **API（`gpt-6.3-astra`）：** 通过 **Responses API** 与 **Agents API** 提供（支持原生音频与视频输入），定价为每百万 Token **\$8.00 输入 / \$0.40 缓存输入 / \$40.00 输出**，推理速度提升 25%。

<p class="mfig-source-note"><strong>参考资料与官方链接：</strong> <a href="https://openai.com/index/introducing-gpt-6-3-astra/" target="_blank" rel="noopener noreferrer">Introducing GPT-6.3 Astra</a> · <a href="https://deploymentsafety.openai.com/gpt-6-3-astra" target="_blank" rel="noopener noreferrer">GPT-6.3 Astra System Card</a> · <a href="https://openai.com/index/updating-our-preparedness-framework/" target="_blank" rel="noopener noreferrer">OpenAI Preparedness Framework</a> · <a href="https://openai.com/index/mazda-openai-automotive-design-astra/" target="_blank" rel="noopener noreferrer">Mazda Automotive Design Case Study</a> · <a href="https://openai.com/index/astra-law-6-2/" target="_blank" rel="noopener noreferrer">Astra for Law</a></p>
