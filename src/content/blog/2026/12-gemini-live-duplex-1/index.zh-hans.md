---
title: "Google Gemini Live Duplex 1 与 Gemini Live 1 深度解析：全双工视听流式架构、基准测试与 LiveAV-Bench 评测全览"
description: "全面剖析 Google DeepMind 于 2026 年 12 月 16 日发布的 Gemini Live Duplex 1 与 Gemini Live 1：三轨并行全双工视听流如何实现自然插话与附和回应、70+ 语言全球规模、WebRTC/WebSocket Live Interactions API、SynthID 水印安全机制与 LiveAV-Bench 完整评测数据。"
pubDate: 2026-12-17T22:55:00+01:00
category: "AI"
tags: ["Gemini Live Duplex 1", "Gemini Live 1", "全双工语音 AI", "Google DeepMind", "多模态 AI", "LiveAV-Bench", "语音交互", "WebRTC", "SynthID", "对话式 AI"]
keywords: ["Gemini Live Duplex 1", "Gemini Live 1", "gemini-live-duplex-1", "gemini-live-1", "Full-Duplex Voice AI", "Live Interactions API", "LiveAV-Bench", "Full-Duplex-Bench", "Speech Agent Arena", "AA Speech-to-Speech Index", "Hume VoiceEQ", "Sierra Tau Voice 3.0", "Big Bench Audio", "Google DeepMind", "WebRTC", "WebSocket", "SynthID"]
featured: false
author: "Alex.Hsiao"
readTime: "16 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "Google Gemini Live Duplex 1 与 Gemini Live 1 深度解析文章封面，呈现三轨并行全双工视听流式架构与实时对话基准测试"
---

2026 年 12 月 16 日，Google DeepMind 由 Slav Petrov 与 Tara Sainath 领衔发布两款互补的实时对话模型——**`gemini-live-duplex-1`** 与 **`gemini-live-1`**。**`gemini-live-duplex-1`** 是 Google 首款**全双工（Full-Duplex）**对话模型，能够通过连续重叠的流式通道**同时看、同时听、同时说**，彻底摆脱传统语音助手如同对讲机般轮流等待的生硬节奏。该模型建立在 Gemini 4 Live 的低延迟视听基础之上（根据模型卡，依赖模型为 **Gemini 3 Pro** 与 **Gemini 4 Hydrogen**，知识截止日期为 **2025 年 1 月**）。与其并肩推出的 **`gemini-live-1`** 则专为全球生产级规模打造，支持 **70+ 种语言**与 **2,000+ 种语音**，驱动新版 Gemini Live 移动端体验，具备异步后台任务执行、针对摄像头与屏幕画面采取行动，以及在通话挂断后持续完成任务等能力。

<p class="mfig-source-note"><strong>原始资料来源：</strong> <a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-live-duplex-1/" target="_blank" rel="noopener noreferrer">Pushing the frontier of natural conversations with Gemini Live 1 and Gemini Live Duplex 1</a> · <a href="https://deepmind.google/models/model-cards/gemini-live-duplex-1/" target="_blank" rel="noopener noreferrer">Gemini Live Duplex 1 Model Card</a> · <a href="https://storage.googleapis.com/deepmind-media/Model-Cards/Gemini-Live-Duplex-1-Model-Card.pdf" target="_blank" rel="noopener noreferrer">Gemini Live Duplex 1 Model Card (PDF)</a> · <a href="https://storage.googleapis.com/deepmind-media/gemini/gemini_live_duplex_1_model_evaluation.pdf" target="_blank" rel="noopener noreferrer">Gemini Live Duplex 1 Model Evaluation (PDF)</a> · <a href="https://storage.googleapis.com/gweb-uniblog-publish-prod/documents/liveav-bench__evaluating_real-time_audio-visual_full-duplex_assistants.pdf" target="_blank" rel="noopener noreferrer">LiveAV-Bench: Evaluating Real-Time Audio-Visual Full-Duplex Assistants (PDF)</a> · <a href="https://github.com/google-deepmind/liveav_bench" target="_blank" rel="noopener noreferrer">google-deepmind/liveav_bench (GitHub)</a> · <a href="https://huggingface.co/datasets/google/liveav-bench" target="_blank" rel="noopener noreferrer">google/liveav-bench (Hugging Face)</a> · <a href="https://deepmind.google/models/model-cards/gemini-live-1/" target="_blank" rel="noopener noreferrer">Gemini Live 1 Model Card</a> · <a href="https://storage.googleapis.com/deepmind-media/gemini/gemini_live_1_model_evaluation.pdf" target="_blank" rel="noopener noreferrer">Gemini Live 1 Model Evaluation (PDF)</a> · <a href="https://aistudio.google.com/docs/models/gemini-live-duplex-1" target="_blank" rel="noopener noreferrer">Gemini Live Duplex 1 (Google AI Studio Docs)</a> · <a href="https://aistudio.google.com/docs/live-api/live-interactions" target="_blank" rel="noopener noreferrer">Live Interactions API (Google AI Studio Docs)</a> · <a href="https://arxiv.org/abs/2507.23159" target="_blank" rel="noopener noreferrer">Full-Duplex-Bench (arXiv:2507.23159)</a> · <a href="https://deepmind.google/models/synthid/" target="_blank" rel="noopener noreferrer">SynthID (Google DeepMind)</a></p>

为了真正衡量模型在实时重叠视听流中的表现，而不仅仅是测试静态的轮流问答，Google DeepMind 同步开源了 **LiveAV-Bench**——一套涵盖 861 盘录像带、1,944 个评分时刻的实时视听评测基准。无论在外部语音基准测试还是 LiveAV-Bench 上，`gemini-live-duplex-1` 均创下自然对话流畅度的新纪录，而 `gemini-live-1` 则在多语种支持与多步骤工具调用可靠性上保持领先。

<figure class="mfig-frame"><img src="/images/gemini-live-duplex-1/official-how-it-works-streams.avif" alt="Google DeepMind 官方示意图，说明 Gemini Live Duplex 1 如何同时交织用户视频、用户音频与 Gemini 音频三条连续并行流" width="1200" height="675" loading="eager" /><figcaption>FIG 01 // Gemini Live Duplex 1 如何同时处理三条连续、重叠的流：用户视频、用户音频与 Gemini 音频。来源：Google DeepMind。</figcaption></figure>

---

## 1. 半双工与全双工架构：为什么轮流式语音 AI 听起来像机器人？

在通信工程中，**半双工（Half-Duplex）**指同一时间只能单向传输（如同对讲机），而**全双工（Full-Duplex）**则允许双方同时发送与接收信号（如同电话通话或面对面交谈）。目前绝大多数语音 AI 系统即使标榜“实时”，底层依然是半双工架构，并受限于三大瓶颈：

1. **VAD 与端点检测延迟：** 传统管线依赖**语音活动检测（Voice Activity Detection，简称 `VAD`）**，通过检测静音时长来判断用户何时说完，这一边界判定称为**端点检测（Endpointing）**。静音阈值设得太短（如 `300 ms`），用户思考停顿时就会被 AI 粗暴打断；设得太长（如 `1,200 ms`），整体响应又会显得迟钝。
2. **快照式视觉上下文：** 轮流式多模态助手通常只在用户回合结束时才截取静态画面快照，当模型正在说话时，往往会漏掉镜头前的快速手势或环境变化。
3. **附和回应触发误切：** 人类在倾听时会自然发出**附和回应（Backchanneling）**——例如“嗯哼（*mm-hmm*）”、“对（*right*）”或“明白”等简短确认信号，以此表示专注而无意抢话。半双工 `VAD` 管线会把“嗯哼”误判为正式打断，立刻中止自身输出并重置对话状态。

<figure class="mfig-frame"><img src="/images/gemini-live-duplex-1/fig01-half-vs-full-duplex-streams.svg" alt="单色架构对比图：传统半双工 VAD 轮流式语音 AI 与 Gemini Live Duplex 1 全双工三轨连续流式架构" width="960" height="480" loading="lazy" /><figcaption>FIG 02 // 半双工 VAD 端点检测架构与 Gemini Live Duplex 1 三轨并行全双工流式架构对比。</figcaption></figure>

`gemini-live-duplex-1` 以**三条连续并行轨道**取代离散的回合边界：

- **轨道 1 — 用户视频（User Video）：** 持续流式传输实时摄像头或屏幕画面，让模型在倾听或说话的*同时*就能察觉视觉变化。
- **轨道 2 — 用户音频（User Audio）：** 无间断持续接收麦克风输入，不再经过硬性 `VAD` 门控切分。
- **轨道 3 — Gemini 音频（Gemini Audio）：** 连续语音输出，可在说话中途按情境暂停、让步、轻声附和或实时调整语气。

由于三条轨道共享同一套实时时间状态，模型得以解锁四项轮流式系统无法伪装的自然行为：

- **自然节奏与流畅度：** 以接近人类的对话节奏响应，无需等待生硬的静音计时器。
- **主动倾听与附和回应：** 在你说话时适时发出简短反馈（*“mm-hmm”*、*“right”*），同时也能忽略*你的*附和声而不打断自己的思路。
- **双向主动插话（Bidirectional Barge-in）：** **插话（Barge-in）**指对话中任一方开口打断并引导话题。用户可以随时在模型话说到一半时插话，模型若在镜头中发现紧急情况（例如插错电源线或锅快烧干），也能主动轻声介入提醒。
- **同步实时视觉理解：** 视觉上下文在对话过程中持续更新，而非冻结在回合切换点。

---

## 2. 双模型定位：`gemini-live-duplex-1` 与 `gemini-live-1`

Google 刻意推出两款专精分工的模型，而非强迫单一模型权重在“实验性全双工流式交互”与“全球多语种工具调用稳定性”之间妥协：

| 对比维度 | `gemini-live-duplex-1` | `gemini-live-1` |
| :--- | :--- | :--- |
| **核心定位** | 首款全双工视听实时对话模型 | 全球生产级多语种对话与智能体（Agent）模型 |
| **技术底座** | Gemini 4 Live 低延迟视听基座（依赖：Gemini 3 Pro + Gemini 4 Hydrogen） | Gemini 4 Live 生产级架构 |
| **知识截止日期** | 2025 年 1 月 | 2025 年 1 月 |
| **语言支持** | 针对**英语**优化 | 支持 **70+ 种语言** |
| **语音库** | **2,000+ 种语音** | **2,000+ 种语音** |
| **上下文窗口（输入 / 输出）** | 最高 **64K tokens** 流式音频 + 视频输入 / **64K tokens** 流式音频 + 文本输出 | 最高 **64K tokens** 流式音频 + 视频输入 / **64K tokens** 流式音频 + 文本输出 |
| **关键优势** | 三轨重叠流、附和回应、双向插话、`0.58s` 平均首字音频延迟 | 多语种覆盖、异步工具调用、摄像头/屏幕操作、挂断后持续完成任务 |

在新版 **Gemini Live** 移动端体验中，`gemini-live-1` 负责支撑日常全球交互——让用户请助手针对摄像头或屏幕内容采取行动、触发**异步任务（Asynchronous Tasks，即在后台独立执行而不阻塞对话的作业）**，甚至在用户挂断电话后仍持续把任务跑完。而 `gemini-live-duplex-1` 则面向以英语为主的开发者与研究团队，打造极致自然、可随时插话的视听交互界面。

---

## 3. 开发者 API、缓存计费经济性与安全防护

### Live Interactions API 与首发合作伙伴

两款模型均已接入 **Google AI Studio** 与 **Live Interactions API**，支持两种低延迟传输协议：

- **WebRTC（Web Real-Time Communication）：** 基于 UDP 的点对点媒体传输协议，专为浏览器与移动端的亚秒级音视频流设计，内置抖动缓冲（Jitter Buffering）与回声消除。
- **WebSocket：** 基于 TCP 的全双工双向帧协议，适合服务器对服务器的电话网关桥接、后端编排系统与自定义媒体管线。

Live Interactions API 支持**异步工具调用（Async Tool Calling）**（让模型在外部 API 执行期间仍能继续自然对话）以及 **Google Search 接地搜索（Grounding，将回答锚定于实时网页搜索结果）**。首发基础设施合作伙伴包括 **Agora**、**Fishjam**、**LiveKit**、**Pipecat**、**Stream Agents** 与 **Vercel**。

### 隐式上下文缓存（缓存输入 Token 享 95% 折扣）

长时间的视听流会迅速累积庞大的 Token 历史记录，因为每一秒的音频与视频都在持续写入上下文窗口。为确保连续流式交互具备商业可行性，Google 引入**隐式上下文缓存（Implicit Context Caching）**——由系统自动在服务器内存中复用近期对话的共享前缀，无需开发者手动管理缓存键——为**缓存输入 Token 提供高达 95% 的价格折扣**。

### SynthID 水印与前沿安全评估

`gemini-live-duplex-1` 与 `gemini-live-1` 输出的每一段音频流，均内嵌人耳无法察觉的 **SynthID** 音频水印，使下游检测器在不损伤音质的前提下识别 AI 生成语音。由于全双工模型会在没有完整回合缓冲的情况下连续输出音频，Google 同步部署了**连续流式护栏（Continuous-Stream Guardrails）**，实时监控重叠输入与输出轨道的安全性。在 Google DeepMind 的**前沿安全评估（Frontier Safety Assessment）**中（与 **Gemini 3.7 Flash** 及 **Gemini 4 Hydrogen** 共同受测），两款模型均未触及 **T/CCLs（Threshold / Critical Capability Levels，临界／关键能力阈值——即需要强化部署防护措施的内部风险阈值）**。

---

## 4. 完整官方基准测试：延迟、推理、语音质量与工具调用

横跨七项外部与内部基准测试，`gemini-live-duplex-1` 在对话自然度、延迟与全双工交互机制上全面领跑，而 `gemini-live-1` 则在多语种与复杂多步骤工具任务上表现突出。

### 4.1 AA Speech-to-Speech Index v2.1

在 **Artificial Analysis（`AA`）Speech-to-Speech Index v2.1** 评测中，**`gemini-live-duplex-1` 以 `90.9` 分夺得总排名第 1**，领先 `Phonic 1.1`（`90.2`）、`gemini-live-1`（`89.6`）及其他竞品语音模型。

| 模型 | AA Speech-to-Speech Index v2.1 | 排名 |
| :--- | :---: | :---: |
| **`gemini-live-duplex-1`** | **`90.9`** | **#1** |
| Phonic 1.1 | `90.2` | #2 |
| **`gemini-live-1`** | **`89.6`** | **#3** |
| Phonic 1 | `89.1` | #4 |
| Gemini 4 Live | `86.6` | #5 |
| Grok Voice 3.0 | `85.5` | #6 |
| Realtime1-Mini | `85.0` | #7 |
| GPT-Live-1 | `83.6` | #8 |

<figure class="mfig-frame"><img src="/images/gemini-live-duplex-1/official-aa-s2s-index.avif" alt="Artificial Analysis Speech-to-Speech Index v2.1 官方基准图表，显示 Gemini Live Duplex 1 以 90.9 分位居第一" width="1200" height="675" loading="lazy" /><figcaption>FIG 03 // Artificial Analysis Speech-to-Speech Index v2.1：Gemini Live Duplex 1 以 90.9 分夺冠，其次为 Phonic 1.1（90.2）与 Gemini Live 1（89.6）。来源：Google DeepMind。</figcaption></figure>

### 4.2 Speech Agent Arena 与 Tau-Voice 2.0 (EN)

- **Speech Agent Arena：** 通过 **Elo**（源于国际象棋的两两对战积分制度，分数越高代表实战胜率越高）与任务成功率衡量人类对实时语音智能体的偏好。`gemini-live-duplex-1` 取得 **`1112 (±28)` Elo**——大幅领先 `Grok Voice 3.0`（`1066`）、`Phonic 1.1`（`1044`）与 `gemini-live-1`（`1028`）——并达成 **`94.7%` 任务成功率**（`322 / 340` 项任务；`gemini-live-1` 更是达到 **`95.8%`**）。
- **Tau-Voice 2.0 (EN)：** 评测口语客服场景下的 **Pass@1**（无重试情况下的首次尝试成功率）。`gemini-live-duplex-1` 总分为 **`84.7%`**（**Airline `82.7%`**、**Retail `80.0%`**、**Telecom `91.3%`**），而 `gemini-live-1` 则拿下 **`86.9%`**（与 `Phonic 1.1` 的 `87.1%` 相当）。

<figure class="mfig-frame"><img src="/images/gemini-live-duplex-1/official-tau2-vs-arena-elo.avif" alt="Tau-Voice 2.0 准确率与 Speech Agent Arena Elo 对比官方图表" width="1200" height="675" loading="lazy" /><figcaption>FIG 04 // Tau-Voice 2.0 (EN) 任务准确率对比 Speech Agent Arena Elo：Gemini Live Duplex 1 以 1112 (±28) 领跑 Arena Elo，Gemini Live 1 在 Tau-Voice 2.0 达 86.9%。来源：Google DeepMind。</figcaption></figure>

### 4.3 Hume Real-World VoiceEQ (MOS)

**Hume Real-World VoiceEQ** 以 **1–5 分平均意见分数（Mean Opinion Score，简称 `MOS`）** 评估语音韵律、情感契合度与自然度（由人类听众盲测评分并取平均值）。**`gemini-live-duplex-1` 获得 `4.09 / 5.0`**，**`gemini-live-1` 获得 `4.01`**，双双超越 `Gemini 3.1 Flash Live`（`3.93`）、`GPT-Live-1`（`3.93`）、`GPT-Realtime-2`（`3.52`）、`Grok Voice 3.0`（`3.49`）与 `Inworld Cascade-3`（`3.06`）。

<figure class="mfig-frame"><img src="/images/gemini-live-duplex-1/official-hume-voiceeq.avif" alt="Hume Real-World VoiceEQ 官方基准图表，Gemini Live Duplex 1 获得 4.09 分、Gemini Live 1 获得 4.01 分（满分 5.0）" width="1200" height="675" loading="lazy" /><figcaption>FIG 05 // Hume Real-World VoiceEQ（MOS 满分 5.0）：Gemini Live Duplex 1（4.09）与 Gemini Live 1（4.01）领先所有受测语音模型。来源：Google DeepMind。</figcaption></figure>

### 4.4 Big Bench Audio (BBA) 与首字音频延迟（TTFA）

- **Big Bench Audio (`BBA`)：** 测试 1,000 题口语逻辑与空间推理任务。**`gemini-live-duplex-1` 拿下 `98.3%`（`983 / 1,000`）**——分项包括 **Formal Fallacies `96.0%`**、**Navigate `99.2%`**、**Object Counting `100%`** 与 **Web of Lies `98.0%`**——超越 `gemini-live-1` 的 `96.9%`。
- **延迟表现（`TTFA`）：** **首字音频延迟（Time-to-First-Audio，简称 `TTFA`）**衡量从用户话语结束（或触发瞬间）到模型第一个音频数据包到达的时间。`gemini-live-duplex-1` 录得 **均值 `0.58s`**、**中位数 `0.67s`**、**p90 `0.90s`**（第 90 百分位数，代表 90% 的响应均在 0.90 秒内开始发声）。

### 4.5 Full-Duplex-Bench (AA 四大支柱与 v1.5)

在专门压力测试重叠语音机制的 **Full-Duplex-Bench**（arXiv:2507.23159）中：

- **AA 4-Pillar 总分：** **`92.7`** —— 细分为 **Pause `95.6%`**、**Turn `100%`**（`0.81s`）、**Interruption `82.5%`**（`1.05s`）与 **Backchannel `92.9%`**（`1.00s`）。
- **Full-Duplex-Bench v1.5：** 总分 **`88.4%`**，大幅领先 `GPT-Live-1`（`80.1%`）。

<figure class="mfig-frame"><img src="/images/gemini-live-duplex-1/official-fullduplex-bench.avif" alt="Full-Duplex-Bench 官方图表，呈现 Pause、Turn、Interruption、Backchannel 与 v1.5 成绩" width="1200" height="675" loading="lazy" /><figcaption>FIG 06 // Full-Duplex-Bench 测试结果：Gemini Live Duplex 1 在 AA 四大支柱取得 92.7 分，并在 v1.5 以 88.4% 领先 GPT-Live-1（80.1%）。来源：Google DeepMind。</figcaption></figure>

### 4.6 Sierra Tau Voice 3.0

在评估复杂多轮企业工具调用的 **Sierra Tau Voice 3.0** 基准中：

- **`gemini-live-1` (High)：** 取得 **`88.0%`**——较 `Gemini 4 Live` 的 `79.2%` 大幅跃升，并领先 `Ava Zero`（`87.3%`）、`Phonic 1.1`（`87.3%`）与 `GPT-Live-1`（`79.9%`）。
- **`gemini-live-duplex-1` (Medium)：** 取得 **`82.0%`**，体现出超低延迟全双工流式交互与深度多步骤推理计算预算之间的刻意权衡。

<figure class="mfig-frame"><img src="/images/gemini-live-duplex-1/official-sierra-tau3.avif" alt="Sierra Tau Voice 3.0 官方基准图表，显示 Gemini Live 1 达 88.0%、Gemini Live Duplex 1 达 82.0%" width="1200" height="675" loading="lazy" /><figcaption>FIG 07 // Sierra Tau Voice 3.0：Gemini Live 1 (High) 以 88.0% 居首，较 Gemini 4 Live 的 79.2% 显著提升。来源：Google DeepMind。</figcaption></figure>

---

## 5. LiveAV-Bench 深度剖析：实时视听助手的评测新标准

现有语音基准测试大多忽略视频流或仅测试静态轮流问答。为了评测必须**同时看、同时听、同时说**的视听助手，Google DeepMind 推出并开源了 **LiveAV-Bench**（`google-deepmind/liveav_bench`，评分器采用 Apache-2.0 授权，并在 Hugging Face 释放 15 盘 `CC BY 4.0` 公开子集）。

### 5.1 数据集规模与复合评分公式

- **数据集规模：** 收录 **861 盘录像带**，总时长 **16.4 小时**（源自 **542 部原始视频**），涵盖 **1,944 个评分时刻**与 **13 种真实世界场景**（如烹饪指导、硬件组装、导航与实时故障排查）。
- **自动化裁判：** 采用 **Gemini 4 Hydrogen** 担任自动化多模态裁判，与人类评审的一致率达 **`78.6%`**——几乎追平人类评审员彼此之间 **`79.8%`** 的基准一致率。
- **复合指标公式：** LiveAV-Bench 以几何加权平均整合对话自然度（Natural）、任务智能度（Smart）与响应速度（Fast）：

$$\text{Index} = \text{Natural}^{0.40} \times \text{Smart}^{0.40} \times \text{Fast}^{0.20}$$

<figure class="mfig-frame"><img src="/images/gemini-live-duplex-1/fig02-liveav-bench-architecture.svg" alt="LiveAV-Bench 评测架构图，呈现 861 盘录像带、13 种场景 1,944 个评分时刻、Gemini 4 Hydrogen 裁判与 Natural/Smart/Fast 加权公式" width="960" height="500" loading="lazy" /><figcaption>FIG 08 // LiveAV-Bench 评测管线：861 盘视听录像带、1,944 个评分时刻、Gemini 4 Hydrogen 裁判（78.6% 人类一致率）与复合指数公式。</figcaption></figure>

### 5.2 主要评测结果（Table 4）

| 模型 | LiveAV-Bench 总指数 | Natural (`0.40`) | Smart (`0.40`) | Fast (`0.20`) | TTFA（中位数 / p90） |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **`gemini-live-duplex-1`** | **`72.8`** | **`75.2`** | `62.3` | **`93.2`** | **`0.6s` / `1.0s`** |
| **`gemini-live-1` (PV，预览版)** | `66.6` | `60.2` | **`63.7`** | `88.7` | `0.8s` / `1.2s` |
| Qwen3.8-Omni | `47.6` | — | — | — | `1.6s` / `2.4s` |
| GPT-Realtime-2.1 | `47.1` | — | — | — | `2.2s` / `4.1s` |

<figure class="mfig-frame"><img src="/images/gemini-live-duplex-1/official-liveav-bench.avif" alt="LiveAV-Bench 官方评测结果图表，对比 Gemini Live Duplex 1 (72.8)、Gemini Live 1 PV (66.6)、Qwen3.8-Omni (47.6) 与 GPT-Realtime-2.1 (47.1)" width="1200" height="675" loading="lazy" /><figcaption>FIG 09 // LiveAV-Bench 官方结果：Gemini Live Duplex 1 以 72.8 总分领先，Fast 达 93.2，TTFA 为 0.6s / 1.0s。来源：Google DeepMind。</figcaption></figure>

### 5.3 诊断洞察：全双工的优势与尚未攻克的瓶颈

LiveAV-Bench 的时刻级诊断指标揭示了 `gemini-live-duplex-1` 在实战中听起来截然不同的原因，也点出全双工 AI 下一步的研究方向：

1. **附和连续性（`97.0`）：** 当模型正在解说、用户简短插一句“嗯哼”或“好”时，`gemini-live-duplex-1` 能在 **`97.0%`** 的情境下自然接续语句——相比之下，`gemini-live-1` 为 `53.6%`，其他半双工竞品更只有 `35.7%` 与 `19.3%`，经常因此误触发中断。
2. **模型说话时的旁白干扰（`82.8`）与背景人声（`89.2`）：** 当模型掌握话语权时遇到旁人插嘴或环境背景人声，`gemini-live-duplex-1` 能有效过滤干扰（旁白干扰 `82.8` 分、背景人声 `89.2` 分）。
3. **暂停与插话让步的权衡（`Yields to barge-in`）：** 面对用户插话时，`gemini-live-duplex-1` 采取**渐进式 `1.11s` 收尾**（在即时硬切指标得分 `64.0`），而采用**强制清空音频缓冲（Hard Flush）**的系统虽可在 `0.24s` 内瞬间闭嘴（得分 `99.7`），却容易显得生硬。这是对话优雅度与即时静音之间的刻意设计权衡。
4. **主动性瓶颈（`29.3`）：** 即便强如 `gemini-live-duplex-1`，在**无提示主动介入（Proactivity）**——即在用户尚未开口前，单凭镜头画面变化就主动判断何时该出声提醒——仅拿到 **`29.3` 分**，显示“主动视觉时机判断”仍是全双工 AI 最具挑战性的未解难题。

---

## 6. 选型建议：何时选择 `gemini-live-duplex-1` 或 `gemini-live-1`？

- **选择 `gemini-live-duplex-1`：** 适合英语优先的实时视听交互应用（如实时运动／烹饪教练、免持硬件维修指导、互动教学或协作屏幕共享），当**重叠对话、附和耐受度、双向插话与 `0.58s` 平均首字延迟**是产品体验核心时，它是首选。
- **选择 `gemini-live-1`：** 适合需要**支持 70+ 种语言**、极致**多步骤工具调用可靠度**（Sierra Tau Voice 3.0 达 `88.0%`、Speech Agent Arena 任务成功率 `95.8%`），或需要**通话结束后仍在后台完成的异步任务**之全球生产级应用。

<p class="mfig-source-note"><strong>参考文献与官方链接：</strong> <a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-live-duplex-1/" target="_blank" rel="noopener noreferrer">Pushing the frontier of natural conversations with Gemini Live 1 and Gemini Live Duplex 1 (Google Blog)</a> · <a href="https://deepmind.google/models/model-cards/gemini-live-duplex-1/" target="_blank" rel="noopener noreferrer">Gemini Live Duplex 1 Model Card</a> · <a href="https://storage.googleapis.com/deepmind-media/Model-Cards/Gemini-Live-Duplex-1-Model-Card.pdf" target="_blank" rel="noopener noreferrer">Gemini Live Duplex 1 Model Card (PDF)</a> · <a href="https://storage.googleapis.com/deepmind-media/gemini/gemini_live_duplex_1_model_evaluation.pdf" target="_blank" rel="noopener noreferrer">Gemini Live Duplex 1 Model Evaluation (PDF)</a> · <a href="https://deepmind.google/models/model-cards/gemini-live-1/" target="_blank" rel="noopener noreferrer">Gemini Live 1 Model Card</a> · <a href="https://storage.googleapis.com/deepmind-media/gemini/gemini_live_1_model_evaluation.pdf" target="_blank" rel="noopener noreferrer">Gemini Live 1 Model Evaluation (PDF)</a> · <a href="https://storage.googleapis.com/gweb-uniblog-publish-prod/documents/liveav-bench__evaluating_real-time_audio-visual_full-duplex_assistants.pdf" target="_blank" rel="noopener noreferrer">LiveAV-Bench Paper (PDF)</a> · <a href="https://github.com/google-deepmind/liveav_bench" target="_blank" rel="noopener noreferrer">google-deepmind/liveav_bench (GitHub)</a> · <a href="https://huggingface.co/datasets/google/liveav-bench" target="_blank" rel="noopener noreferrer">google/liveav-bench (Hugging Face)</a> · <a href="https://aistudio.google.com/docs/models/gemini-live-duplex-1" target="_blank" rel="noopener noreferrer">Gemini Live Duplex 1 Docs (Google AI Studio)</a> · <a href="https://aistudio.google.com/docs/live-api/live-interactions" target="_blank" rel="noopener noreferrer">Live Interactions API Docs</a> · <a href="https://arxiv.org/abs/2507.23159" target="_blank" rel="noopener noreferrer">Full-Duplex-Bench (arXiv:2507.23159)</a> · <a href="https://deepmind.google/models/synthid/" target="_blank" rel="noopener noreferrer">SynthID Audio Watermarking</a></p>
