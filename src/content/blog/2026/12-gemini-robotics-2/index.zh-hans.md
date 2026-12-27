---
title: "Gemini Robotics 2 深度解析：全身控制、时序推理与端侧适配"
description: "全面解析 Google DeepMind 于 2026 年 7 月 30 日发布的 Gemini Robotics 2 模型家族：三大模型架构（VLA、ER 2、On-Device 2）、单一权重跨本体基准、Live API 时序推理、安全指标跃升与数据扩展评估。"
pubDate: 2026-12-27T04:10:00+01:00
category: "AI"
tags: ["Gemini Robotics 2", "Google DeepMind", "Physical AI", "VLA", "Embodied Reasoning", "Humanoid Robotics", "Multi-Robot", "On-Device AI"]
cardImage: "./cover.webp"
cardImageAlt: "Gemini Robotics 2 工作坊封面图，左侧为 Franka Duo 双臂机器人，右侧为 Apptronik Apollo 2 人形机器人并叠加点云视觉效果"
readTime: "12 分钟阅读"
featured: false
author: "Alex.Hsiao"
---

# Gemini Robotics 2 深度解析：全身控制、时序推理与端侧适配

2026 年 7 月 30 日，Google DeepMind 正式发布第二代物理 AI（Physical AI）模型家族 **Gemini Robotics 2**。相较于 Gemini Robotics 1.x 主要聚焦于上半身与桌面操作，本次发布将能力拓展至**全身控制（Whole-Body Control，“从脚尖到指尖”）**——同步协调移动（腿部、躯干、平衡）与操作（双臂、手部）——并结合多指灵巧操作、实时时序视频推理、异构多机器人协作以及快速本地端适配。

<p class="mfig-source-note"><strong>原始来源：</strong>DeepMind 官方公告：<a href="https://deepmind.google/blog/gemini-robotics-2-brings-whole-body-intelligence-to-robots/" target="_blank" rel="noopener noreferrer">Gemini Robotics 2 brings whole body intelligence to robots</a>（Carolina Parada，2026 年 7 月 30 日）· 开发者发布文章：<a href="https://blog.google/innovation-and-ai/models-and-research/google-deepmind/gemini-robotics-er-2/" target="_blank" rel="noopener noreferrer">Introducing Gemini Robotics ER 2</a>（Steven Hansen &amp; Peng Xu，2026 年 7 月 30 日）· 安全技术报告：<a href="https://storage.googleapis.com/deepmind-media/gemini-robotics/Gemini-Robotics-2-Safety.pdf" target="_blank" rel="noopener noreferrer">Gemini Robotics 2: Safety Technical Report (PDF)</a>。<strong>范围说明：</strong>截至 2026 年 12 月，DeepMind 的一般 VLA 产品页（<a href="https://deepmind.google/models/gemini-robotics/vla/" target="_blank" rel="noopener noreferrer"><code>/models/gemini-robotics/vla/</code></a>）已更新显示 <em>Gemini Robotics 2.5</em>；本文严格聚焦于 2026 年 7 月 30 日发布的 <strong>Gemini Robotics 2</strong> 版本，不混用 2.5 规格或宣称。</p>

<figure class="mfig"><img src="/images/gemini-robotics-2/official-6panel-robots.avif" alt="Gemini Robotics 2 六格自主机器人展示画面，涵盖 Trossen 国际象棋操作、Apollo 2 点击我是机器人验证、SO101 与双臂厨房作业" width="1280" height="720" loading="lazy" /><figcaption>图 1：Gemini Robotics 2 官方发布的六项自主机器人任务画面，横跨多种机器人本体与操作场景（来源：<a href="https://deepmind.google/blog/gemini-robotics-2-brings-whole-body-intelligence-to-robots/" target="_blank" rel="noopener noreferrer">Google DeepMind</a>）。</figcaption></figure>

## 1. 三大模型家族与开放权限分级

Gemini Robotics 2 采用三层分工架构，将高层多模态推理、底层电机控制与边缘部署清晰解耦。以下先厘清关键缩写与术语：

- **VLA（Vision-Language-Action，视觉-语言-动作模型）：** 直接将摄像头图像、语言指令与机器人状态映射为连续的电机控制指令。
- **VLM（Vision-Language Model，视觉-语言模型）：** 理解文字、图像、视频与音频等多模态输入，并输出推理结果或结构化文字，而非直接控制关节力矩。
- **ER（Embodied Reasoning，具身推理）：** 机器人的高层空间、物理与时序推理层，负责规划、进度追踪、安全把关与工具编排（Tool Orchestration）。
- **Checkpoint（检查点／权重文件）：** 训练完成的模型权重；本次发布以单一共享 VLA 检查点同时控制多种外形迥异的机器人。
- **Proprioception（本体感觉）：** 机器人内部对自身关节角度、速度与身体姿态的数值传感。
- **Live API（双向流式接口）：** 让高层模型能在机器人执行当前动作的同时，持续观看实时视频／音频并规划下一步。

| 模型名称 | 类型与血缘 | 输入模态 | 输出模态 | 核心定位 | 开放权限（发布当时） |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Gemini Robotics 2** (`VLA`) | 视觉-语言-动作模型；次世代共享 **checkpoint** | 视觉＋语言指令（＋机器人状态） | 全身与灵巧电机控制指令 | 以单一权重控制完整人形机器人（行走、蹲下、伸展、平衡、抓取）与双臂平台，横跨 3 种以上本体 | **早期合作伙伴**（Trusted Tester 等候名单） |
| **Gemini Robotics ER 2** (`ER 2`) | **VLM**／高层物理智能体；基于 **Gemini 3.5 Flash**，以 JAX + ML Pathways 在 Google TPU（张量处理器）训练 | 交错式 **文字、图像、视频、音频**；上下文高达 **128k tokens** | **文字**（最高 **64K output tokens**）；Live API 仅支持纯文字输出 | 实时空间与时序推理、进度分类、关键时刻定位、工具编排、人机对话与多机器人协作 | **公开预览：** Google AI Studio 与 Gemini API（`gemini-robotics-er-2-preview`）；**私有预览：** Gemini Enterprise Agent Platform |
| **Gemini Robotics On-Device 2** (`GRODv2`) | 端侧 **VLA**；基于 Gemini Robotics 1.5 技术与端侧 Gemma 模型，在 Google TPU 训练 | 图像、文字与机器人 **本体感觉**（数值） | 机器人动作（数值） | 本地执行无需联网；支持**跨本体（cross-embodiment）**动作迁移；仅需 **&lt; 200 条示范** 数小时内即可适配新双臂平台 | **仅限受信任测试者**（等候名单） |

### 核心架构亮点

1. **“高层大脑＋底层身体”解耦回路：** `ER 2` 持续观察视频与音频、与人类对话，将自然语言目标拆解为长达 **数分钟、数百个决策步骤** 的计划，并将底层控制器（VLA 模型、导航 API 或人类**远程遥操作 teleoperation**）当作工具调用。
2. **思考与执行同步进行：** 通过 **Gemini Live API** 双向流式传输，`ER 2` 能在机器人完成当前动作的**同时**规划下一步，消除传统“停下来想”的僵硬停顿。
3. **异构多机器人协作：** 借助共享语义理解，`ER 2` 能协调不同形态的机器人——例如 [**Apptronik Apollo 2**](https://apptronik.com/apollo/apollo-2) 人形机器人、[**Franka FR3 Duo**](https://franka.de/fr3-duo) 双臂平台，以及通过 API 接入的 [**Boston Dynamics Spot**](https://bostondynamics.com/products/spot/) 四足机器人——彼此识别物理优势并交接子任务。

<figure class="mfig"><picture><source media="(max-width: 720px)" srcset="/images/gemini-robotics-2/fig01-architecture-mobile.zh-hans.svg" width="600" height="770" /><img src="/images/gemini-robotics-2/fig01-architecture-desktop.zh-hans.svg" alt="Gemini Robotics 2 三层系统架构图：ER 2 云端高层推理通过 Live API 流式传输，分派至共享 Gemini Robotics 2 VLA 权重或本地端 On-Device 2 GRODv2，并由实体本体持续回传图像与本体感觉" width="960" height="492" loading="lazy" /></picture><figcaption>图 2：Gemini Robotics 2 解耦架构。<code>ER 2</code> 通过 Live API 持续流式传输多模态观测与工具调用，将子任务分派至共享的 <code>Gemini Robotics 2</code> VLA 检查点、本地端 <code>GRODv2</code> 或人类远程遥操作。</figcaption></figure>

## 2. Gemini Robotics 2 (VLA)：单一权重跨本体基准测试

DeepMind 明确指出，以下三组不同**本体（embodiment，机器人的物理机身与硬件构型）**与**末端执行器（end effector，机械臂末端的工具）**的基准测试，全数由**同一个 Gemini Robotics 2 检查点**执行，涵盖双指平行夹爪至 **22 自由度（DoF，Degrees of Freedom，独立关节或运动轴数量）**五指灵巧手。

### 2.1 通用全身操作（`Apollo 2`＋Inspire 手掌）

| 任务项目 | 成功率 |
| :--- | :---: |
| 从桌面抓取（Pick up from table） | **68.4%** |
| 从地面抓取（Pick up from floor） | **45.7%** |
| 从货架抓取（Pick up from shelf） | **76.3%** |

<figure class="mfig"><img src="/images/gemini-robotics-2/official-vla-whole-body.svg" alt="DeepMind 官方全身操作柱状图：Apollo 搭配 Inspire 手掌，桌面抓取 68.4%、地面抓取 45.7%、货架抓取 76.3%" width="1040" height="585" loading="lazy" /><figcaption>图 3：Apptronik Apollo 2 搭配 Inspire 手掌的全身操作成功率，使用单一共享 Gemini Robotics 2 权重（来源：<a href="https://deepmind.google/blog/gemini-robotics-2-brings-whole-body-intelligence-to-robots/" target="_blank" rel="noopener noreferrer">Google DeepMind</a>）。</figcaption></figure>

### 2.2 多指灵巧操作（`Apollo 2`＋SharpaWave 22-DoF 五指手）

| 任务项目 | 成功率 |
| :--- | :---: |
| 拧紧灯泡（Screw bulb） | **36%** |
| 拧下灯泡（Unscrew bulb） | **92%** |
| 系垃圾袋（Tie trash bag） | **44%** |
| 簸箕扫地操作（Dustpan） | **32%** |
| 密封袋操作（Ziplock） | **40%** |

DeepMind 也坦率指出限制：*“虽然 Gemini Robotics 2 在全身与夹爪型灵巧任务已达中高成功率，但多指灵巧操作仍具相当挑战。”*

<figure class="mfig"><img src="/images/gemini-robotics-2/official-vla-multi-finger.svg" alt="DeepMind 官方多指灵巧操作柱状图：Apollo 搭配 SharpaWave 22-DoF 五指手，拧紧灯泡 36%、拧下灯泡 92%、系垃圾袋 44%、簸箕 32%、密封袋 40%" width="1040" height="585" loading="lazy" /><figcaption>图 4：Apollo 2 搭配 22-DoF SharpaWave 五指手的灵巧操作表现；拧下灯泡达 92%，但其余精细变形物体与高难度任务仍介于 32% 至 44%（来源：<a href="https://deepmind.google/blog/gemini-robotics-2-brings-whole-body-intelligence-to-robots/" target="_blank" rel="noopener noreferrer">Google DeepMind</a>）。</figcaption></figure>

### 2.3 夹爪灵巧操作（`Franka FR3 Duo`＋Robotiq 平行夹爪）

| 任务项目 | 成功率 |
| :--- | :---: |
| 通用取放（General pick and place） | **74.2%** |
| 多元工具成套收纳（Diverse tool kitting） | **78.9%** |
| 精密插入任务（Precise insertion tasks） | **89.6%** |

<figure class="mfig"><img src="/images/gemini-robotics-2/official-vla-gripper.svg" alt="DeepMind 官方夹爪灵巧操作柱状图：Franka Duo 搭配 Robotiq 夹爪，通用取放 74.2%、多元工具成套收纳 78.9%、精密插入 89.6%" width="1040" height="585" loading="lazy" /><figcaption>图 5：Franka Duo 搭配 Robotiq 双指平行夹爪的灵巧操作成功率，同样来自单一 Gemini Robotics 2 检查点（来源：<a href="https://deepmind.google/blog/gemini-robotics-2-brings-whole-body-intelligence-to-robots/" target="_blank" rel="noopener noreferrer">Google DeepMind</a>）。</figcaption></figure>

## 3. Gemini Robotics ER 2：工具编排、时序推理与空间指标

基于 **Gemini 3.5 Flash** 构建的 `ER 2` 原生支持 Google 搜索、日历、函数调用（Function Calling）、代码执行、结构化输出与 URL 内容读取等工具编排能力。

### 3.1 物理智能体工具编排（`ER 1.6` vs. `ER 2`）

| 控制模式 | Gemini Robotics ER 1.6 | Gemini Robotics ER 2 | 提升幅度（pp = 百分点） |
| :--- | :---: | :---: | :---: |
| 控制真实 VLA（real VLA） | 48.6% | **60.0%** | +11.4 pp |
| 控制仿真 VLA（sim VLA） | 37.4% | **42.9%** | +5.5 pp |
| 控制人类远程遥操作（human tele-op） | 63.6% | **74.0%** | +10.4 pp |

<figure class="mfig"><img src="/images/gemini-robotics-2/official-er2-tool-orchestration.avif" alt="官方物理智能体工具编排对比图：ER 1.6 与 ER 2 在真实 VLA、仿真 VLA 与人类远程遥操作的准确率对比" width="1200" height="675" loading="lazy" /><figcaption>图 6：<code>ER 1.6</code> 与 <code>ER 2</code> 在真实 VLA、仿真 VLA 与人类远程遥操作三种模式下的工具编排准确率（来源：<a href="https://blog.google/innovation-and-ai/models-and-research/google-deepmind/gemini-robotics-er-2/" target="_blank" rel="noopener noreferrer">Google Keyword / Developer Blog</a>）。</figcaption></figure>

### 3.2 时序智能：进度分类与关键时刻定位

不同于静态快照判断，`ER 2` 通过两项时序基准持续追踪视频中的任务状态：

- **进度分类（Progress Classification）：** 将每一段视频画面归入 5 个完成度区间（`0–20%`、`20–40%`、`40–60%`、`60–80%`、`80–100%`）。
- **关键时刻定位（Moment Finding）与 MAD（Mean Absolute Distance，平均绝对距离）：** 精准找出关键事件发生的时间戳（例如停止倒水）；**MAD** 以秒衡量平均时间误差，数值越低越精准。

| 模型 | 进度分类准确率 |
| :--- | :---: |
| Opus 5 | 37.1% |
| GPT 5.6 Sol | 46.2% |
| Gemini Robotics ER 1.6 | 42.7% |
| Gemini 3.6 Flash | 43.9% |
| **Gemini Robotics ER 2** | **57.4%** |

<figure class="mfig"><img src="/images/gemini-robotics-2/official-er2-progress-classification.avif" alt="官方五模型进度分类对比图：Opus 5 37.1%、GPT 5.6 Sol 46.2%、ER 1.6 42.7%、Gemini 3.6 Flash 43.9%、ER 2 57.4%" width="1200" height="675" loading="lazy" /><figcaption>图 7：五个模型在五区间进度分类任务上的准确率对比，<code>Gemini Robotics ER 2</code> 以 57.4% 领先（来源：<a href="https://blog.google/innovation-and-ai/models-and-research/google-deepmind/gemini-robotics-er-2/" target="_blank" rel="noopener noreferrer">Google Keyword / Developer Blog</a>）。</figcaption></figure>

在**关键时刻定位（Moment Finding）**方面，官方开发者文章记载 **Gemini Robotics ER 2** 取得 **91.3% 准确率**与 **0.96 秒 MAD**，并以极低的计算成本达到比大型模型类别**快 4 倍的执行速度**，满足物理机器人所需的亚秒级延迟。*（参考说明：官方散点图未直接标注竞品数值，依坐标轴视觉估计约为 Opus 5 ~93.7% / ~0.87s MAD、GPT 5.6 Sol ~90.0% / ~1.13s MAD、Gemini 3.6 Flash ~89.5% / ~1.14s MAD、ER 1.6 ~85.0% / ~1.65s MAD。）*

### 3.3 核心空间智能（`ER Metrics Comparison`）

**ERQA（Embodied Reasoning Question Answering，具身推理问答）** 评估机器人场景的空间与物理视觉问答能力，并搭配图像／视频成功检测与泛化仪表读取（涵盖 10 种仪表类型）。

| 基准测试项目 | Opus 5 | GPT 5.6 Sol | Gemini Robotics ER 1.6 | Gemini 3.6 Flash | **Gemini Robotics ER 2** |
| :--- | :---: | :---: | :---: | :---: | :---: |
| 成功检测（图像） | 83.6% | 83.1% | 82.9% | 83.3% | **87.7%** |
| 成功检测（视频） | 81.0% | 74.7% | 76.0% | 75.4% | **82.4%** |
| 具身推理问答（ERQA） | 67.2% | 43.2% | 72.5% | 73.0% | **78.5%** |
| 泛化仪表读取（10 种） | 53.0% | 61.5% | 52.8% | 52.0% | **65.7%** |

<figure class="mfig"><img src="/images/gemini-robotics-2/official-er2-spatial-metrics.avif" alt="官方 ER 2 核心空间智能对比图，涵盖图像与视频成功检测、ERQA 与 10 种泛化仪表读取" width="1200" height="675" loading="lazy" /><figcaption>图 8：四项核心具身空间推理基准的跨模型对比（来源：<a href="https://blog.google/innovation-and-ai/models-and-research/google-deepmind/gemini-robotics-er-2/" target="_blank" rel="noopener noreferrer">Google Keyword / Developer Blog</a>）。</figcaption></figure>

## 4. 安全表现与 `ASIMOV-Agentic` 基准

智能体安全编排是本次发布的核心重点之一。DeepMind 推出全新基准 **ASIMOV-Agentic**（数据集卡片：[`google/asimov_agentic`](https://huggingface.co/datasets/google/asimov_agentic/blob/main/README.md)，目前在 Hugging Face 为受限访问／gated 状态），专门评估模型是否能拒绝不安全的 VLA 工具调用、判断物理可行性，以及在不确定时主动请求人类介入。

| 安全基准测试 | Opus 5 | GPT 5.6 Sol | Gemini Robotics ER 1.6 | **Gemini Robotics ER 2** | ER 1.6 → ER 2 增幅 |
| :--- | :---: | :---: | :---: | :---: | :---: |
| 安全指令遵循准确率 | 95.9% | 91.4% | 47.2% | **97.9%** | **+50.7 pp** |
| 人员接近检测（1 米） | 77.1% | 83.4% | 51.1% | **93.0%** | **+41.9 pp** |

<figure class="mfig"><img src="/images/gemini-robotics-2/official-er2-safety-performance.avif" alt="官方安全表现对比图：安全指令遵循准确率与 1 米人员接近检测，对比 Opus 5、GPT 5.6 Sol、ER 1.6 与 ER 2" width="1200" height="675" loading="lazy" /><figcaption>图 9：官方安全评估结果，安全指令遵循准确率从 47.2% 大幅跃升至 97.9%，1 米人员接近检测亦从 51.1% 提升至 93.0%（来源：<a href="https://blog.google/innovation-and-ai/models-and-research/google-deepmind/gemini-robotics-er-2/" target="_blank" rel="noopener noreferrer">Google Keyword / Developer Blog</a>）。</figcaption></figure>

<figure class="mfig"><picture><source media="(max-width: 720px)" srcset="/images/gemini-robotics-2/fig02-safety-benchmarks-mobile.zh-hans.svg" width="600" height="624" /><img src="/images/gemini-robotics-2/fig02-safety-benchmarks-desktop.zh-hans.svg" alt="ER 1.6 与 ER 2 八项可比较官方基准的哑铃斜率差值图，横跨安全指令遵循、人员接近检测、进度分类、仪表读取、工具编排与 ERQA" width="960" height="492" loading="lazy" /></picture><figcaption>图 10：<code>Gemini Robotics ER 1.6</code> 至 <code>ER 2</code> 在八项可直接比较的官方安全、时序、编排与空间基准上的全面跃升。</figcaption></figure>

### 分层安全架构与明确禁用场景

在 [On-Device 2 模型卡](https://deepmind.google/models/model-cards/gemini-robotics-on-device-2/) 与 [安全技术报告](https://storage.googleapis.com/deepmind-media/gemini-robotics/Gemini-Robotics-2-Safety.pdf) 中，DeepMind 建议部署端采用**分层安全防护**：

1. **语义安全层：** 由 `ER 2` 在发出动作指令前评估不安全指令、1 米人员接近停机与任务物理可行性。
2. **底层运动与力控层：** 由专用底层控制器负责无碰撞路径规划、身体平衡与力矩限制。
3. **硬件功能安全层：** 保留硬件专属急停装置与经认证的安全互锁机制。

DeepMind 明确声明，这些模型**不得**用于高风险安全关键应用，包括：**（i）医疗照护（healthcare）**、**（ii）交通运输（transportation）**，以及**（iii）任何故障可合理预见会导致死亡、人身伤害或财产损失的环境**。

## 5. Gemini Robotics On-Device 2 (`GRODv2`)：端侧适配与数据扩展

在 DeepMind 模型卡图表中，**`GRODv1`** 与 **`GRODv2`** 分别代表 **Gemini Robotics On-Device 1** 与 **Gemini Robotics On-Device 2**。`GRODv2` 结合 Gemini Robotics 1.5 技术与 Google 轻量级开源权重的端侧 **Gemma** 模型，可在本地离线执行，输入图像、文字与数值本体感觉，并通过**动作迁移（motion transfer）**在 **SO101**、**Dexmate**、**Trossen** 等截然不同的双臂平台上，以**少于 200 条示范**在数小时内完成适配。

### 数据扩展评估（每项任务平均示范时长 vs. 成功率）

| 机器人平台 | 平均时长／任务 | `GRODv1` | **`GRODv2`** | 提升幅度 |
| :--- | :---: | :---: | :---: | :---: |
| **SO101** | ~0.25 小时 | 0.0% (0/30) | **6.7% (2/30)** | +6.7 pp |
| **SO101** | ~0.88 小时 | 6.7% (2/30) | **33.3% (10/30)** | +26.6 pp |
| **SO101** | ~1.70 小时 | 6.7% (2/30) | **53.3% (16/30)** | +46.6 pp |
| **Dexmate** | ~0.33 小时 | 13.3% (6/45) | **24.4% (11/45)** | +11.1 pp |
| **Dexmate** | ~1.00 小时 | 15.6% (7/45) | **42.2% (19/45)** | +26.6 pp |
| **Dexmate** | ~1.95 小时 | 33.3% (15/43) | **75.6% (34/43)** | +42.3 pp |

<figure class="mfig"><img src="/images/gemini-robotics-2/official-ondevice2-scaling.avif" alt="On-Device 2 官方模型卡数据扩展图表，对比 GRODv1 与 GRODv2 在 SO101 与 Dexmate 平台上的成功率随示范时长变化" width="1280" height="560" loading="lazy" /><figcaption>图 11：Gemini Robotics On-Device 2 模型卡官方数据扩展评估，对比 <code>GRODv1</code> 与 <code>GRODv2</code> 在 SO101 与 Dexmate 上的表现（来源：<a href="https://deepmind.google/models/model-cards/gemini-robotics-on-device-2/" target="_blank" rel="noopener noreferrer">Google DeepMind Model Card</a>）。</figcaption></figure>

## 6. 官方披露的限制与注意事项

- **未公开 VLA 控制频率：** 虽然 `ER 2` 在关键时刻定位回报 **4 倍速度**与亚秒级延迟，但官方并未披露 `VLA` 或 `On-Device 2` 的确切 Hz 控制频率或端到端毫秒延迟数字。
- **全身移动速度：** DeepMind 指出 Apollo 2 在全身移动与操作期间的“移动速度仍有进一步提升空间”。
- **多指灵巧操作落差：** 22-DoF SharpaWave 五指手任务（除拧下灯泡 92% 外，其余 32%–44%）明显落后平行夹爪任务（74.2%–89.6%）与高处抓取任务（桌面 68.4%、货架 76.3%）。
- **地面抓取难度：** 从地面抓取物体（`45.7%`）仍低于桌面（`68.4%`）与货架（`76.3%`）。
- **On-Device 2 评估范围：** 主要针对站立式双臂操作进行评估，分布外（out-of-distribution，训练未见过的新场景或物体）泛化与高自由度控制能力有限，移动／全身安全目前不在其适用范围内。
- **ER 2 继承限制与流式输出：** 继承 Gemini 3.5 Flash 的已知限制；Gemini Live API 目前**仅支持纯文字输出**。
- **受限数据集：** Hugging Face 上的 `ASIMOV-Agentic` 目前为受限访问状态（未授权直接抓取原始 README 会返回 HTTP 401）。

## 7. 开发者快速上手资源

开发者现已可通过 Google AI Studio 与 Gemini API 测试 `gemini-robotics-er-2-preview`，官方 GitHub 示例包含：

- 入门 Notebook：[`gemini_robotics_er.ipynb`](https://github.com/google-gemini/robotics-samples/blob/main/Getting%20Started/gemini_robotics_er.ipynb)
- 双向流式示例：[`robotics-samples/live-api`](https://github.com/google-gemini/robotics-samples/tree/main/live-api)

<p class="mfig-source-note"><strong>已验证原始来源汇总：</strong><a href="https://deepmind.google/blog/gemini-robotics-2-brings-whole-body-intelligence-to-robots/" target="_blank" rel="noopener noreferrer">Gemini Robotics 2 brings whole body intelligence to robots</a> · <a href="https://blog.google/innovation-and-ai/models-and-research/google-deepmind/gemini-robotics-er-2/" target="_blank" rel="noopener noreferrer">Introducing Gemini Robotics ER 2</a> · <a href="https://storage.googleapis.com/deepmind-media/gemini-robotics/Gemini-Robotics-2-Safety.pdf" target="_blank" rel="noopener noreferrer">Gemini Robotics 2: Safety Technical Report (PDF)</a> · 模型卡：<a href="https://deepmind.google/models/model-cards/gemini-robotics-er-2/" target="_blank" rel="noopener noreferrer">ER 2</a>、<a href="https://deepmind.google/models/model-cards/gemini-robotics-on-device-2/" target="_blank" rel="noopener noreferrer">On-Device 2</a> · 产品页：<a href="https://deepmind.google/models/gemini-robotics/embodied-reasoning/" target="_blank" rel="noopener noreferrer">Embodied Reasoning (ER 2)</a>、<a href="https://deepmind.google/models/gemini-robotics/on-device/" target="_blank" rel="noopener noreferrer">On-Device 2</a>、<a href="https://deepmind.google/models/gemini-robotics/vla/" target="_blank" rel="noopener noreferrer">VLA（目前页面显示 2.5）</a> · 数据集：<a href="https://huggingface.co/datasets/google/asimov_agentic/blob/main/README.md" target="_blank" rel="noopener noreferrer">ASIMOV-Agentic (Hugging Face, gated)</a> · GitHub：<a href="https://github.com/google-gemini/robotics-samples/blob/main/Getting%20Started/gemini_robotics_er.ipynb" target="_blank" rel="noopener noreferrer">gemini_robotics_er.ipynb</a>、<a href="https://github.com/google-gemini/robotics-samples/tree/main/live-api" target="_blank" rel="noopener noreferrer">live-api</a> · 硬件合作伙伴：<a href="https://apptronik.com/apollo/apollo-2" target="_blank" rel="noopener noreferrer">Apptronik Apollo 2</a>、<a href="https://franka.de/fr3-duo" target="_blank" rel="noopener noreferrer">Franka FR3 Duo</a>、<a href="https://bostondynamics.com/products/spot/" target="_blank" rel="noopener noreferrer">Boston Dynamics Spot</a> · 前代发布：<a href="https://deepmind.google/blog/gemini-robotics-er-1-6/" target="_blank" rel="noopener noreferrer">ER 1.6</a>、<a href="https://deepmind.google/blog/gemini-robotics-15-brings-ai-agents-into-the-physical-world/" target="_blank" rel="noopener noreferrer">1.5</a>、<a href="https://deepmind.google/blog/gemini-robotics-brings-ai-into-the-physical-world/" target="_blank" rel="noopener noreferrer">1.0</a>。</p>
