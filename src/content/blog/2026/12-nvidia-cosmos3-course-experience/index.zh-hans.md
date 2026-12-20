---
title: "花 $950 上完 NVIDIA Cosmos 3 世界模型课：2× H100 NVL 实战体验与超好懂入门笔记"
description: "从结账、漫长等待 Azure 机器启动，到在 2 张 H100 NVL 上跑完 3 份 Notebook：用最白话的比喻、17 张实测截图与 8 张 GTC Berlin 官方架构幻灯片，带你一次搞懂 NVIDIA Cosmos 3 的世界推理、世界生成与动作建模（附全 15 条官方参考链接）。"
pubDate: 2026-12-20T22:55:00+08:00
category: "AI Systems"
tags: ["NVIDIA", "Cosmos 3", "Physical AI", "World Model", "Embodied AI", "DLI", "H100", "Robotics", "Autonomous Driving", "VLM", "NIM", "Course Review"]
keywords: ["NVIDIA Cosmos 3", "From Perception to Prediction", "Developing Physical AI with Cosmos 3", "NVIDIA DLI 课程体验", "具身智能", "世界模型", "World Model", "Physical AI 入门", "omni-model", "Mixture-of-Transformers", "MoT", "Cosmos 3 Reasoner NIM", "Cosmos3-Nano-Policy-DROID", "H100 NVL", "逆向动力学", "Inverse Dynamics", "Canny 边缘转视频", "自动驾驶轨迹预测", "Step Distillation", "Unified Action Representation"]
featured: false
author: "Alex.Hsiao"
readTime: "16 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "NVIDIA DLI Cosmos 3 课程实战文章封面，展示 01 推理检测框、02 山体滑坡视频生成与 03 自动驾驶右转 3D 轨迹三栏视觉"
---

先说结论：**$950（美元）花下去，最值回票价的不只是“我上完了一门 NVIDIA 官方课”，而是它真的让我第一次觉得——原来 Physical AI（物理 AI）和世界模型（World Model）这么好懂、这么好玩！**

以前看到“具身智能”“世界模型”“Mixture-of-Transformers”“逆向动力学”这些词，大脑自动进入省电模式，感觉全是论文里的天书。结果 2026 年 12 月 20 日晚上，我咬牙刷下 NVIDIA Deep Learning Institute（DLI）这门官方自学课——**From Perception to Prediction - Developing Physical AI with Cosmos 3**，官方预计时长 `02:00`。从 **19:40** 开始截图到 **21:07** 拿到 100% 完成页面，不到一个半小时，我就亲手在 **2 张 H100 NVL** 上跑完了从“看懂视频”到“造出未来视频”，再到“反推方向盘该怎么打”的完整闭环。

这篇笔记除了 **17 张课程实测截图**，我还结合官方 **GTC Berlin（2026 年 10 月）32 页课程幻灯片（`S-OV-57-V1_GTCB26-Cosmos-DLI.pdf`）** 精选出 **8 张最关键的官方架构图**，把模型原理、显存需求、推理调参、蒸馏提速和统一动作表示法一次性讲透。

<p class="mfig-source-note"><strong>官方主要来源（Primary Sources）：</strong><a href="https://research.nvidia.com/labs/cosmos-lab/cosmos3/">Cosmos 3 Research Page</a> · <a href="https://research.nvidia.com/labs/cosmos-lab/cosmos3/technical-report.pdf">Cosmos 3 Technical Report (PDF)</a> · <a href="https://github.com/nvidia/cosmos">NVIDIA/cosmos GitHub</a> · <a href="https://huggingface.co/collections/nvidia/cosmos3">Cosmos 3 Collection on Hugging Face</a> · <a href="https://docs.nvidia.com/nim/vision-language-models/1.7.0/examples/cosmos-reason3/api.html">Cosmos Reason 3 NIM API Documentation</a></p>

## 一、先用人话搞懂：什么是 Physical AI 与 Cosmos 3？

聊实验之前，先用三个生活比喻把名词“去恐怖化”：

- **Physical AI（物理 AI）**：普通的聊天大模型活在“文字世界”里，写诗、改代码一流，但不知道杯子掉地上会碎。Physical AI 是准备走进“真实物理世界”的 AI——机器人手臂、自动驾驶汽车、仓库分拣机——它得懂重力、摩擦、遮挡和先后顺序。
- **World Model（世界模型）**：你可以把它想成 AI 脑子里的“物理沙盘”。人伸手端热汤之前，脑子里会先预演“太斜了会洒出来”；世界模型就是让 AI 在真正动马达之前，先在脑海里推演“我这么做，接下来几秒世界会变成什么样”。
- **Omni-model（全模态统一模型）与 Mixture-of-Transformers（MoT，混合 Transformer）**：[Omni-model](https://www.nvidia.com/en-us/glossary/omni-model/) 就是别再养一堆“只看图的”“只聊天的”“只画视频的”小模型，而是用一个大脑同时吃进文字、图像、视频和动作信号；而 [Mixture-of-Transformers](https://www.nvidia.com/en-us/glossary/mixture-of-transformers/) 可以理解成“同一个大脑里的不同专业小组”——理解文字归语言组管，画高清画面归视觉组管，各自算各自最擅长的活，最后又能互相通气。

整门课围绕 Cosmos 3 的三大能力展开，正好对应三份 Jupyter Notebook：

1. **World Reasoning（世界推理）**：看懂视频里发生了什么、推理下一步该干嘛、拆解机器人步骤、懂物理常识、还能精准框出物体。
2. **World Generation（世界生成）**：给你一段文字、一张图或几根黑白线条，直接“脑补”并生成符合真实物理规律的未来视频。
3. **Action Modeling（动作建模）**：反推视频里相机/车辆到底怎么移动（逆向动力学），甚至只靠一句“右转”指令，就同时规划未来 6 秒的 3D 轨迹和第一视角视频。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/fig01-cosmos3-three-pillars.zh-hans.svg" alt="Cosmos 3 三大支柱架构概念图：世界推理、世界生成与动作建模，以及对应的三份课程 Notebook" width="1200" height="540" loading="lazy" />
  <figcaption><b>FIG 01</b> — Cosmos 3 三大核心支柱与课程三份 Notebook 的对应关系：从“看懂现在（感知与推理）”一路走到“预演未来（生成）”与“算出动作（控制）”。</figcaption>
</figure>

下面这张时间轴是我当天晚上真实的闯关记录（**19:40–21:07**，含等机器开机、边跑代码边截图发呆、还有疯狂看 `nvtop` 烧卡的快乐时刻）：

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/fig02-course-timeline-journey.zh-hans.svg" alt="19:40 到 21:07 的 NVIDIA DLI Cosmos 3 课程实战时间轴" width="1200" height="420" loading="lazy" />
  <figcaption><b>FIG 02</b> — 2026 年 12 月 20 日当晚真实进度时间轴：19:40 启动 Azure 云端实验环境，21:07 完成全部三个模块并点亮 100% Completed。</figcaption>
</figure>

## 二、Cosmos 3 完整科普：从原理、模型家族到动作表示法

正式打开云端 Notebook 之前，我们先花 3 分钟把 GTC Berlin 2026 官方幻灯片里的核心底牌一次看清。看懂这几张图，后面跑实验时你会觉得每一行参数都“秒懂”。

### 2.1 开源全家桶与模型尺寸：8B/32B 和 16B/64B 到底差在哪？

Cosmos 3 不是单一一个“黑盒模型”，而是一整套向世界模型开发者开放的栈（Open Stack）：包含三种规模的基座模型——**Edge（4B）**、**Nano（16B）** 与 **Super（64B）**，外加**开源数据工厂（Open-source Data Factory）**和**开源训练框架（Open-source Training Framework）**。

> **新人最容易看懵的细节（一次说清楚）**：为什么后面 Notebook 1 的欢迎页里写的是 **Nano (8B)** 和 **Super (32B)**，而官方架构图里写的是 **Nano (16B)** 和 **Super (64B)**？答案很简单——**16B / 64B 是完整的双塔 omni-model 总参数量**；而 Notebook 1 只在做“看懂并推理”的活，所以只提及了其中负责理解与推理的 **Reasoner VLM 单塔部分（8B / 32B）**。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/slide-05-cosmos-stack.avif" alt="GTC Berlin 2026 官方幻灯片：Opening The Cosmos Stack To World Model Builders，展示 Edge 4B / Nano 16B / Super 64B 模型家族与开源数据工厂、训练框架" width="1280" height="720" loading="lazy" />
  <figcaption><b>FIG 03</b> — GTC Berlin 2026 官方幻灯片（Slide 5）：Cosmos 3 完整开源技术栈。完整 omni-model 分为 Edge 4B、Nano 16B、Super 64B（对比 Notebook 1 仅涉及的 Reasoner 推理塔 Nano 8B / Super 32B），并配套开源数据工厂与训练框架。</figcaption>
</figure>

### 2.2 大脑内部长什么样：Mixture-of-Transformers（MoT）双塔结构

为什么 Cosmos 3 能同时做到“像聊天大模型一样聪明推理”和“像视频生成器一样画高清画面”？秘密就在 **Mixture-of-Transformers（MoT）**：

- **左塔（推理专家）**：采用 **Autoregressive Causal Self-Attention（自回归因果自注意力）**——就像写文章一样，一个字一个字往后接。它负责吃进**视觉 + 文字（Vision + Text）**，吐出**文字推理结果（Text）**。
- **右塔（生成与动作专家）**：采用 **Diffusion Full Attention（扩散全注意力）**——就像画师一遍遍把模糊色块修成高清画作。它负责处理**视觉 + 音频 + 动作（Vision + Audio + Action）**，生成连贯的未来画面和物理动作。
- **中间的桥梁**：两座塔通过 **Shared Multimodal Attention（共享多模态注意力）** 互通情报——所以右塔在生成“右转视频”和“汽车轨迹”时，真的能听懂左塔刚分析完的语义指令！

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/slide-06-omnimodel-architecture.avif" alt="GTC Berlin 2026 官方幻灯片：Cosmos 3 omni-model Mixture-of-Transformers 双塔架构图" width="1280" height="720" loading="lazy" />
  <figcaption><b>FIG 04</b> — GTC Berlin 2026 官方幻灯片（Slide 6）：Cosmos 3 omni-model 架构。左侧自回归塔负责 Vision+Text→Text 推理，右侧扩散全注意力塔负责 Vision+Audio+Action 生成，两塔通过 Shared Multimodal Attention 协同工作。</figcaption>
</figure>

### 2.3 从训练、蒸馏到部署：新 Cosmos Framework

模型买回来（或下载下来）不可能一直原地不动。官方推出的 **New Cosmos Framework** 把工程生命周期切成了清爽的三段式：

1. **Train & adapt（训练与微调）**：针对你的工厂、仓库或车型数据做后训练适配。
2. **Distillation / Quantization（蒸馏与量化）**：把笨重的生成步数和精度压瘦，最高能**提速 25 倍**（后面 6.4 节会专门展示 `50 → 4 步` 怎么做到）。
3. **Serve at scale（大规模部署）**：直接对接大家熟悉的 **HF Diffusers**、**vLLM**、**vLLM-Omni**、**SGLang** 以及 **Cosmos NIM**。而且这套框架不只管 Cosmos 3，还兼容 **Alpamayo、GR00T、Qwen、Pi 0.5** 等热门模型家族！

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/slide-08-cosmos-framework.avif" alt="GTC Berlin 2026 官方幻灯片：New Cosmos Framework 三阶段工程流水线" width="1280" height="720" loading="lazy" />
  <figcaption><b>FIG 05</b> — GTC Berlin 2026 官方幻灯片（Slide 8）：New Cosmos Framework 三阶段流程（训练适配 → 蒸馏/量化最高 25× 提速 → 通过 HF Diffusers / vLLM / vLLM-Omni / SGLang / Cosmos NIM 规模化服务），同时支持 Cosmos 3、Alpamayo、GR00T、Qwen 与 Pi 0.5。</figcaption>
</figure>

### 2.4 为什么官方推荐 Cosmos NIM？显存账本直接摊开

大家最现实的问题永远是：**“我家显卡能跑得动吗？”** 官方幻灯片直接把账本摊在桌面上：

- 相比开源 **vLLM BF16**，**Cosmos NIM** 推理速度最高快 **2×**。
- **Nano 显存需求：31 GiB**——也就是说，一张 **32GB 显存的 RTX 5090** 就能塞下！
- **Super 显存需求：38 GiB**——一张 **80GB 显存的 H100** 轻松拿下还有富裕。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/slide-11-why-cosmos-nims.avif" alt="GTC Berlin 2026 官方幻灯片：Why use Cosmos NIMs 性能与显存对比" width="1280" height="720" loading="lazy" />
  <figcaption><b>FIG 06</b> — GTC Berlin 2026 官方幻灯片（Slide 11）：Cosmos NIM 对比开源 vLLM BF16 最高提速 2×；显存占用方面，Nano 约 31 GiB（可塞进 32GB RTX 5090），Super 约 38 GiB（可流畅运行在 80GB H100 上）。</figcaption>
</figure>

## 三、开课仪式感：花 $950 先看一会儿 “LOADING”

科普完底牌，正式回到当晚的实操现场！交完钱点进 DLI 课程页面，左侧目录清爽得很：

- **Introduction**
- **World Reasoning**
- **World Generation**
- **Action Modeling**
- **Feedback**

然后我满怀期待地点下启动云端实验机，迎面而来的是一个非常诚实的 Azure `LOADING` 横幅——那一刻的心理活动非常朴素：**“我花的是 $950，这台机器里装的应该不是普通笔记本显卡吧，行，我等你。”**

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/01-azure-lab-loading.avif" alt="NVIDIA DLI 课程左侧目录与 Azure 云端实验环境 LOADING 加载画面" width="1280" height="565" loading="lazy" />
  <figcaption><b>FIG 07</b> — 课程开场实拍：左侧是清晰的五大章节导航（Introduction / World Reasoning / World Generation / Action Modeling / Feedback），中央则是需要耐心等待的 Azure 云端实验环境 <code>LOADING</code> 横幅。</figcaption>
</figure>

等机器终于就绪、JupyterLab 打开的那一瞬间，心情立刻从“是不是卡住了”变成“哇，值了”。工作区里整整齐齐躺着四个核心文件：

- `01_world_reasoning.ipynb`（世界推理）
- `02_world_generation.ipynb`（世界生成）
- `03_action_generation.ipynb`（动作生成与策略）
- `nim_client.py`（封装好调用 NIM 推理服务的辅助客户端）

课程在这里也贴心地介绍了 Reasoner 推理模型侧的两个主力体型：**Nano（8B 参数）** 主打单张显卡就能轻松跑起来、响应快；**Super（32B 参数）** 体量更大、推理上限更高（再次提醒：加上右侧生成塔才是前面说的 16B / 64B 全模态 omni-model）。顺带一提，这里用到的 **NIM（NVIDIA Inference Microservice）**，说白了就是“官方帮你打包好的 AI 接口集装箱”——不用自己折腾半天环境依赖和权重加载，像调普通函数一样发个请求就行。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/02-jupyter-welcome.avif" alt="JupyterLab 欢迎页面，展示三份核心 Notebook 与 nim_client.py，以及 Nano 8B 与 Super 32B 说明" width="1280" height="632" loading="lazy" />
  <figcaption><b>FIG 08</b> — JupyterLab 就绪画面：包含 <code>01_world_reasoning.ipynb</code>、<code>02_world_generation.ipynb</code>、<code>03_action_generation.ipynb</code> 与 <code>nim_client.py</code>，并对比了单卡友好的 Nano (8B) 与更大规模的 Super (32B)。</figcaption>
</figure>

## 四、第一关：World Reasoning（让 AI 像监工一样看懂物理世界）

第一份 Notebook `01_world_reasoning.ipynb` 简直是为新手量身定制的“信心建立器”。它的核心调用长得特别平易近人，一点都不吓人：

```python
run_inference(
    "Describe the video in detail.",
    videos=[input_media],
    fps=4,
    max_tokens=4096,
)
```

把参数翻译成大白话：`fps=4` 就是“每秒抽 4 帧给 AI 看”（不用每秒塞满 30 帧，既省算力又能看清动作变化），`max_tokens=4096` 就是“允许它最多写这么长的小作文来回答”。

### 4.1 看懂双臂机器人装箱视频

第一道题是让模型详细描述一段 **6 秒的双臂机器人装箱视频**。它不光认出了两只机械臂、白色盒子和纸箱，还顺滑地把整个操作流程从头到尾讲清楚——谁拿起来、往哪移动、怎么放进去，读起来就像旁边站着个眼神极好的解说员。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/03-video-description.avif" alt="调用 run_inference 对 6 秒双臂机器人装箱视频进行详细描述的 Jupyter 输出截图" width="1280" height="739" loading="lazy" />
  <figcaption><b>FIG 09</b> — 实验 1a：调用 <code>run_inference("Describe the video in detail.", videos=[input_media], fps=4, max_tokens=4096)</code>，模型准确拆解 6 秒双臂装箱视频中的协作过程。</figcaption>
</figure>

### 4.2 偷看 AI 的“内心戏”：`<think>...</think>` 推理下一步动作

接下来更好玩：让它猜下一步动作。输出里出现了一段 `<think>...</think>` 标签——这就是模型的**思维链（Chain-of-Thought，先打草稿再给答案）**。你能直接看到它像侦探一样分析当前画面，推理出 **Robot Arm 2（2 号机械臂）** 接下来要把**白色盒子**放进**纸箱**里。

这种“把推理过程摊开给你看”的设计非常舒服：答对了你知道它不是瞎蒙的，答错了你也知道它卡在哪个假设上。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/04-next-action-reasoning.avif" alt="展示 think 标签推理过程，判断 Robot Arm 2 将白色盒子移入纸箱" width="1192" height="760" loading="lazy" />
  <figcaption><b>FIG 10</b> — 实验 1b：模型在 <code>&lt;think&gt;...&lt;/think&gt;</code> 中先做状态推演，再得出结论——下一步将由 Robot Arm 2 把白色盒子放进纸箱里。</figcaption>
</figure>

### 4.3 机器人任务规划（2b. Robot planning）

看懂之后，能不能当“小队长”派活？在 **`2b. Robot planning`** 这节，任务很简单：**把一朵花插进红色瓶子里（put flower into red bottle）**。模型没有含糊地说“加油放进去”，而是拆解成了一套有先后依赖的 **4 步子任务计划（4-step subtask plan）**——先接近目标、抓取花朵、对准瓶口、再平稳插入。对机器人控制来说，这种结构化拆解正是把“人类一句话指令”翻译成“代码能执行的动作序列”的关键桥梁。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/05-robot-planning.avif" alt="2b. Robot planning 输出把花插进红色瓶子的 4 步子任务规划" width="1262" height="710" loading="lazy" />
  <figcaption><b>FIG 11</b> — 实验 2b（Robot planning）：围绕“把花插进红色瓶子”的目标，模型输出了清晰的 4 步子任务执行计划。</figcaption>
</figure>

### 4.4 物理常识测试：台面撑得住烤面包机吗？

这一题我特别喜欢，因为它直击 Physical AI 的灵魂：**“Can the countertop support the weight of the toaster?”（这个台面能撑住烤面包机的重量吗？）**

模型不仅回答了“能”，还非常接地气地给出了材质判断（石英石 `quartz` / 防火板层压板 `laminate` / 人造石 `Corian`）以及烤面包机的典型重量估算（**2–5 lbs / 1–2.3 kg**）。你会突然意识到，这已经不是在“看图说话”，而是在调用真实的材料强度与质量常识来做安全判断。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/06-physical-commonsense.avif" alt="物理常识问答：判断厨房台面是否能承受烤面包机重量，含材质与重量估算" width="1280" height="838" loading="lazy" />
  <figcaption><b>FIG 12</b> — 物理常识问答：针对“台面能否承受烤面包机重量”，模型结合台面常见材质（quartz / laminate / Corian）与烤面包机重量（2–5 lbs / 1–2.3 kg）给出了可靠判断。</figcaption>
</figure>

### 4.5 精准定位与多目标描述（JSON `bbox_2d`）

做机器人和自动驾驶，光说“画面里有相机”没用，系统必须知道**相机到底在像素坐标的哪一块**。这就是 **Grounded Detection（接地气地说：把文字描述钉死在画面坐标上）**。

在检测实验里，模型直接吐出标准 JSON 的 `bbox_2d`（二维检测框坐标）：`[857, 340, 932, 470]` 和 `[30, 301, 161, 437]`，准确框出了画面里的两个 `"cameras"`，然后 Notebook 用醒目的红框直接画出来验证。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/07-object-detection-bbox.avif" alt="JSON 格式 bbox_2d 坐标定位两个 cameras 并在图中渲染红框" width="752" height="857" loading="lazy" />
  <figcaption><b>FIG 13</b> — 物体检测实测：模型输出 <code>"cameras"</code> 的 JSON <code>bbox_2d</code> 坐标 <code>[857, 340, 932, 470]</code> 与 <code>[30, 301, 161, 437]</code>，页面渲染出两个精准的红色边界框。</figcaption>
</figure>

接着把难度再升半级：同时识别 **4 个主体（4-subject grounded detection）**——两只机械手、一个红色物体和一个人——不仅每人一个框，还各自配一段独立的 JSON 描述（per-subject JSON captions）。这种输出格式非常讨工程师喜欢，因为下游程序可以直接 `json.loads()` 拿去用，不用再写一堆痛苦的正则去抠文字。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/08-multi-object-caption.avif" alt="4 个主体的检测框与逐目标 JSON 描述（两只机械手、红色物体、人物）" width="1155" height="782" loading="lazy" />
  <figcaption><b>FIG 14</b> — 多目标接地检测与描述：同时定位两只机械手、红色物体与人物共 4 个目标，并输出逐目标结构化 JSON caption。</figcaption>
</figure>

### 4.6 调参小抄：Cosmos 3 Reasoner 官方提示与采样指南

顺手把 GTC Berlin 官方幻灯片里最实用的调参速查表也抄给你！原来前面的 `bbox_2d` 坐标 `[857, 340, 932, 470]` 不是像素值，而是**归一化到 `0–1000` 的相对坐标**；而且视频默认推荐按 **4 FPS** 抽帧采样：

| 采样参数 | 直接回答（Direct answer） | 开启思维链推理（With reasoning） |
| :--- | :--- | :--- |
| **`temperature`** | `0.7` | `0.6` |
| **`top_p`** | `0.8` | `0.95` |
| **`presence_penalty`** | `1.5` | `0.0` |
| **`top_k`** | `20` | `20` |
| **`repetition_penalty`** | `1.0` | `1.0` |

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/slide-15-reasoner-prompting-guide.avif" alt="GTC Berlin 2026 官方幻灯片：Cosmos 3 Reasoner Prompting Guide 采样参数与 0-1000 坐标规范" width="1280" height="720" loading="lazy" />
  <figcaption><b>FIG 15</b> — GTC Berlin 2026 官方幻灯片（Slide 15）：Cosmos 3 Reasoner 提示与采样官方指南。明确对比 Direct answer 与 With reasoning 的推荐参数，并标注 4 FPS 采样与 <code>0–1000</code> 归一化 2D bbox 坐标。</figcaption>
</figure>

## 五、中场彩蛋：忍不住打开 `nvtop`，原来是 2× H100 NVL 在帮我打工！

跑到视频生成之前，我实在按捺不住工程师的本能，切到终端敲了一声 `nvtop`。看到屏幕那一刻，我瞬间理解了前面的 Azure `LOADING` 为啥要等那么久，也觉得那 $950 的“算力租金”真是挺实在的——

| 指标 | GPU 0 | GPU 1 |
| :--- | :--- | :--- |
| **型号** | NVIDIA H100 NVL | NVIDIA H100 NVL |
| **显存容量** | 93.584 GiB | 93.584 GiB |
| **TDP 功耗上限** | 400W | 400W |
| **总线接口** | PCIe Gen 5 x16 | PCIe Gen 5 x16 |
| **实时显存占用** | 86.28 GiB (91%) | 42.86 GiB |
| **实时算力 / 功耗 / 温度** | 常驻服务中 | **100% 满载** / **397W** / **81°C** |

两张 **93.584 GiB 显存**的 **H100 NVL**，加起来接近 **187 GiB 显存**！截图时 GPU 0 已经稳稳吃掉 **86.28 GiB（91%）** 显存，GPU 1 正在 **100% 满载狂飙、功耗直逼 397W、温度 81°C**。看着显卡替我辛勤打工，莫名有一种“老板在后台巡视机房”的微妙快乐。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/09-two-h100-nvl-nvtop.avif" alt="nvtop 终端监控截图，显示 2 张 NVIDIA H100 NVL（各 93.584 GiB 显存、400W TDP）实时负载" width="1280" height="618" loading="lazy" />
  <figcaption><b>FIG 16</b> — <code>nvtop</code> 实测后台豪华配置：<strong>2× NVIDIA H100 NVL</strong>（每张 93.584 GiB VRAM、400W TDP、PCIe Gen 5 x16）。GPU 0 显存占用 86.28 GiB（91%），GPU 1 占用 42.86 GiB 且算力拉满至 100%、397W、81°C。</figcaption>
</figure>

## 六、第二关：World Generation（在 AI 脑海里预演未来视频）

进到 `02_world_generation.ipynb`，核心玩法变成了“生成物理世界”。这里连跑了三种最常用的世界生成模式，对应的是机器人训练和自动驾驶仿真里天天都要用的看家本领。

### 6.1 T2V（文生视频）：机器人厨房擦盘子

**T2V（Text-to-Video）** 就是纯靠文字提示词生成视频。调用代码 `run_video(t2v_request, "t2v_robot_kitchen.mp4")`，直接输出了一段 **1280×720、16:9、7 秒、24fps** 的厨房视频——机器人老老实实在擦盘子。

顺便安利一个小技巧：写视频提示词别怕太短，Cosmos 官方框架还专门有 **Prompt Upsampling（提示词扩写）** 文档（文末第 4 条链接），会把你干巴巴的“机器人在擦盘子”扩写成镜头运动、光照、材质细节都丰富的“导演剧本”。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/10-t2v-robot-kitchen.avif" alt="T2V 文生视频实测：t2v_robot_kitchen.mp4，1280x720 16:9 7 秒 24fps 机器人厨房擦盘子" width="1227" height="847" loading="lazy" />
  <figcaption><b>FIG 17</b> — T2V（文生视频）实验：调用 <code>run_video(t2v_request, "t2v_robot_kitchen.mp4")</code>，生成 1280×720、16:9、7 秒、24fps 的机器人厨房擦盘子视频。</figcaption>
</figure>

### 6.2 I2V（图生视频）：海岸公路山体滑坡仿真

**I2V（Image-to-Video）** 在现实工程里太有用了！比如你想测试自动驾驶系统遇到“海岸公路突然山体滑坡”会怎么反应——你不可能真的跑去炸座山拍素材对吧？给模型一张起始公路照片，再告诉它“发生滑坡”，它就通过 `run_video(i2v_request, "i2v_car_driving.mp4")` 帮你脑补出一段 **7 秒的海岸公路悬崖滑坡仿真视频**。这就是合成数据（Synthetic Data）能大大加速安全测试的原因：稀有、危险、昂贵的边缘场景，全都能先在沙盘里批量演练。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/11-i2v-cliff-landslide.avif" alt="I2V 图生视频实测：i2v_car_driving.mp4，模拟 7 秒海岸公路悬崖山体滑坡" width="1077" height="860" loading="lazy" />
  <figcaption><b>FIG 18</b> — I2V（图生视频）实验：调用 <code>run_video(i2v_request, "i2v_car_driving.mp4")</code>，基于首帧模拟 7 秒海岸公路悬崖山体滑坡场景。</figcaption>
</figure>

### 6.3 Transfer（Canny 边缘线转视频）：跨越 Sim2Real 鸿沟

在跑边缘转视频之前，先看一张超直观的官方流水线图：**Cosmos 3 World Augmentation**。它专门用来解决机器人/自动驾驶里的老大难问题——**Sim2Real gap（仿真画面和真实世界长得不像）**。做法是把源视频拆成 4 种可控模态：

- **GroundingDINO + SAM2 → `seg`（语义分割掩码）**
- **DepthAnything v2 → `depth`（深度图）**
- **Blur → `vis`（模糊视觉引导）**
- **Canny Edge → `edge`（黑白轮廓边缘线）**

只要骨架（位置、动作、遮挡）卡死在这些控制信号上，模型就能自由更换天气、光照、材质和环境纹理，一批仿真素材瞬间变出成百上千个逼真变体！

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/slide-23-world-augmentation-pipeline.avif" alt="GTC Berlin 2026 官方幻灯片：Cosmos 3 World Augmentation 4 种控制模态流水线（seg/depth/vis/edge）" width="1280" height="720" loading="lazy" />
  <figcaption><b>FIG 19</b> — GTC Berlin 2026 官方幻灯片（Slide 23）：Cosmos 3 World Augmentation 流水线。通过 GroundingDINO+SAM2（<code>seg</code>）、DepthAnything v2（<code>depth</code>）、Blur（<code>vis</code>）与 Canny Edge（<code>edge</code>）四种控制模态缩小 Sim2Real 差距。</figcaption>
</figure>

紧接着就是实操版魔法：先拿到 **4 秒的 Canny 边缘线稿视频**（只有黑白线条没有颜色和材质），调用 `run_video(transfer_request, "transfer_edge.mp4", timeout=3600)`，模型就把它“重新上妆”成了一段**逼真的摄影棚人物行走视频**——光影、衣服质感、地面反光全对得上，走路姿态还严丝合缝地卡在线稿上。

为什么这里代码特地加了 `timeout=3600`？因为视频条件迁移确实是重活儿，给足 1 小时超时预算很稳妥（别让网络超时白等了）。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/12-edge-to-video-transfer.avif" alt="Canny 边缘线视频转写实摄影棚人物行走视频，transfer_edge.mp4，4 秒，timeout=3600" width="950" height="897" loading="lazy" />
  <figcaption><b>FIG 20</b> — Transfer（边缘转视频）实验：调用 <code>run_video(transfer_request, "transfer_edge.mp4", timeout=3600)</code>，将 4 秒 Canny 边缘线稿视频迁移为写实的摄影棚行走视频。</figcaption>
</figure>

### 6.4 为什么能这么快？步数蒸馏（Step Distillation）：50 步砍到 4 步，最高提速 25×

做视频生成最怕等得花儿都谢了。官方在幻灯片里展示了 **Step Distillation（步数蒸馏）** 这招绝活：把原本需要迭代 **50 步** 的扩散采样过程，蒸馏压缩成只要 **4 步**——比如 **`Cosmos 3 Super-Text2Image-4Step`** 和 **`Super-Image2Video-4Step`**，速度直接起飞，**最高提速 25 倍**！用生活的话说，就是老师傅手把手教徒弟，以前画一幅画要打 50 遍草稿，现在看 4 眼就能精准落笔成画。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/slide-24-step-distillation-25x.avif" alt="GTC Berlin 2026 官方幻灯片：Step Distillation 从 50 步蒸馏至 4 步，最高提速 25 倍" width="1280" height="720" loading="lazy" />
  <figcaption><b>FIG 21</b> — GTC Berlin 2026 官方幻灯片（Slide 24）：Step Distillation（步数蒸馏）。将 50 步压缩至 4 步（如 <code>Cosmos 3 Super-Text2Image-4Step</code> / <code>Super-Image2Video-4Step</code>），带来最高 25× 的生成加速。</figcaption>
</figure>

## 七、第三关：Action Modeling（真正把“看视频”变成“会开车”）

压轴的 `03_action_generation.ipynb` 是整门课最硬核也最让人拍大腿的部分。如果说前两关是“眼力”和“想象力”，这一关就是**“手脚和方向盘”**。

### 7.1 先解谜：为什么自动驾驶动作的形状是 `[60, 9]`？统一动作表示法

很多人第一次看到自动驾驶输出数组形状 `[60, 9]` 时都会愣一下：60 我懂（时间步），**这个 `9` 到底代表啥？** GTC Berlin 官方幻灯片这张 **Unified Action Representation Across Embodiments（跨具身统一动作表示法）** 一图破谜：

Cosmos 3 用一套统一的“动作词典”横跨 **相机运动（Camera Motion）、自动驾驶（AV）、单臂机器人（Single-Arm）、双臂机器人（Dual-Arm）、人形机器人（Humanoid）和第一视角（Egocentric）** 6 类本体，核心字段拆成四块：

- **9D Ego Pose（9 维自身位姿）**：车体或相机自己怎么平移、怎么旋转——自动驾驶最关心的就是这一块，所以 AV 的单步维度正好是 **`9`**！
- **9D Effector Pose（9 维末端执行器位姿）**：机械手掌/夹爪怎么动。
- **15D Grasp State（15 维抓取状态）**：多指灵巧手怎么抓握。
- **1D Grasp State（1 维抓取状态）**：最简单的二指夹爪“开/合”。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/slide-27-unified-action-representation.avif" alt="GTC Berlin 2026 官方幻灯片：Unified Action Representation Across Embodiments 跨本体统一动作表示法" width="1280" height="720" loading="lazy" />
  <figcaption><b>FIG 22</b> — GTC Berlin 2026 官方幻灯片（Slide 27）：跨具身统一动作表示法。以 9D Ego Pose、9D Effector Pose、15D Grasp State 与 1D Grasp State 统一覆盖相机运动、自动驾驶、单臂/双臂、人形与第一视角场景，解释了 AV 动作输出为何是 <code>[60, 9]</code>。</figcaption>
</figure>

### 7.2 逆向动力学（Inverse Dynamics）：从视频反推怎么开的

再顺手解释一下 **逆向动力学（Inverse Dynamics）** 这个听起来很学术的词：

- **正向动力学**：“我把方向盘往右打 15 度、踩油门 3 秒，车会开到哪？”
- **逆向动力学**：“我看到视频里车从 A 点弯到了 B 点，那司机刚刚到底怎么打的方向盘、怎么踩的油门？”

调用 `run_action(inverse_request, "av_inverse_0")` 后，模型直接给出了动作数组，形状是 **`[60, 9]`**（`domain: 1`），并存成 `av_inverse_0.json`。现在你秒懂了吧：**连续 60 个时间步，每一步输出 9 维自身位姿（Ego Pose）动作向量**。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/13-inverse-dynamics-action.avif" alt="逆向动力学推理输出：action shape [60, 9]，domain: 1，保存为 av_inverse_0.json" width="1052" height="881" loading="lazy" />
  <figcaption><b>FIG 23</b> — 逆向动力学（Inverse Dynamics）：调用 <code>run_action(inverse_request, "av_inverse_0")</code>，从视频中反推出 shape 为 <code>[60, 9]</code>、<code>domain: 1</code> 的动作序列并保存为 <code>av_inverse_0.json</code>。</figcaption>
</figure>

光看数字有点抽象，下一步调用 `visualize_pose(inverse_poses, ...)` 把 `(60, 9)` 的相对动作累乘转换成 **`(61, 4, 4)`** 的**相机位姿矩阵**（为啥是 61？因为起点算第 0 帧，加上 60 步动作正好 61 个位置；而 `4×4` 矩阵是三维空间里同时表达“旋转方向 + 平移位置”的标准数学盒子）。画出来的 3D 图和俯视图非常直观：一条平滑往前弯的 **约 6.7 米弧线**。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/14-inverse-trajectory-plot.avif" alt="visualize_pose 可视化：将 (60, 9) 动作转为 (61, 4, 4) 相机位姿矩阵，展示约 6.7 米前向弧线 3D 图与俯视图" width="1280" height="572" loading="lazy" />
  <figcaption><b>FIG 24</b> — 轨迹可视化：<code>visualize_pose(inverse_poses, ...)</code> 将 <code>(60, 9)</code> 动作转换为 <code>(61, 4, 4)</code> 相机位姿矩阵，在 3D 与俯视图中呈现约 6.7 米的前向弯曲轨迹。</figcaption>
</figure>

### 7.3 语言条件策略（Policy Rollout）：一句话“右转”，同时算出未来 6 秒的视频与路线

最后一个实验直接把整门课推向高潮：只给模型语言指令让它**右转**，模型采用以下关键配置，同时吐出预测视频 `av_policy_right.mp4` 和对应的动作轨迹：

```json
{
  "action_chunk_size": 60,
  "raw_action_dim": 9,
  "action_space": "joint_pos",
  "image_size": "480",
  "action_fps": 10.0,
  "num_inference_steps": 30,
  "guidance_scale": 1.0,
  "flow_shift": 10.0,
  "seed": 0
}
```

把这堆参数顺手翻成人话：`action_chunk_size: 60` 搭配 `action_fps: 10.0`，意思是“**一次打包规划未来 60 ÷ 10 = 6 秒的动作**”；`num_inference_steps: 30` 就是生成扩散/流匹配时精细打磨 30 步；`seed: 0` 固定随机种子，方便大家复现同一条路线。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/15-policy-rollout-video.avif" alt="语言条件右转策略参数配置与生成的 av_policy_right.mp4 预览截图" width="787" height="897" loading="lazy" />
  <figcaption><b>FIG 25</b> — 语言条件右转策略（Policy Rollout）：在 <code>action_chunk_size: 60</code>、<code>action_fps: 10.0</code>、<code>raw_action_dim: 9</code> 等参数下生成 <code>av_policy_right.mp4</code>。</figcaption>
</figure>

把这 61 帧的位姿同样画成 3D 图和俯视图（Top-down view）——一条干净利落的**大右转弧线**跃然屏上，向前延伸 **X 约 28 米**、横向偏移 **Z 约 8 米**！看到这一刻真的忍不住点头：它不只是“画出了一个看起来像右转的视频”，而是视频画面与物理空间轨迹**严丝合缝地对上了**。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/16-policy-trajectory-plot.avif" alt="右转策略 61 帧 3D 与俯视轨迹图，X 方向约 28 米，Z 方向约 8 米" width="1280" height="557" loading="lazy" />
  <figcaption><b>FIG 26</b> — 右转策略轨迹可视化：61 帧构成一条平滑的右转弧线，覆盖约 28 米 X 轴与约 8 米 Z 轴范围（含 3D 视角与俯视图）。</figcaption>
</figure>

## 八、21:07 收工：100% Completed，值不值得这 $950？

**21:07**，课程进度条稳稳停在 **Self-paced · 100% Completed · 02:00**。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/17-course-completed.avif" alt="NVIDIA DLI Certificates and Completed Courses 页面，显示 Self-paced、100% Completed、02:00" width="592" height="472" loading="lazy" />
  <figcaption><b>FIG 27</b> — 21:07 收工打卡：Certificates and Completed Courses 页面显示本课程（Self-paced，官方时长 02:00）已达到 100% Completed。</figcaption>
</figure>

用一句话总结值不值这 **$950**：

- **如果你只是想免费学概念**：完全不需要掏这笔钱！把本文 8 张官方幻灯片科普和下面整理的 **15 条官方免费参考链接**（论文、代码、模型、数据集、API 文档全都有）读一遍，概念就八九不离十了。
- **如果你没有双卡 H100 环境，又想在最短时间里把“推理 → 生成 → 动作建模”整条链路亲手跑通一遍、建立扎实的手感**：这门课的封装确实极其省心，节奏明快，而且没有多余的废话。它最打动我的地方，是把曾经高高在上的 Physical AI 拆成了三份让人一看就懂、一跑就能出结果的 Notebook，真正让人体会到：**原来世界模型，也没那么遥不可及。**

## 九、官方参考链接与延伸阅读（全 15 条）

以下 15 条均为 NVIDIA / Hugging Face 官方原始链接，按“核心入口 / 技术概念与文档 / 开源合成数据集”分类整理，方便收藏查表：

### 1. 核心入口、代码与技术报告
1. **Cosmos 3 Research Page**：[https://research.nvidia.com/labs/cosmos-lab/cosmos3/](https://research.nvidia.com/labs/cosmos-lab/cosmos3/)
2. **NVIDIA/cosmos GitHub**：[https://github.com/nvidia/cosmos](https://github.com/nvidia/cosmos)
3. **Cosmos 3 Collection (Hugging Face)**：[https://huggingface.co/collections/nvidia/cosmos3](https://huggingface.co/collections/nvidia/cosmos3)
4. **Prompt Upsampling Docs**：[https://github.com/NVIDIA/cosmos-framework/blob/main/docs/prompt_upsampling.md](https://github.com/NVIDIA/cosmos-framework/blob/main/docs/prompt_upsampling.md)
5. **Cosmos 3 Technical Report (PDF)**：[https://research.nvidia.com/labs/cosmos-lab/cosmos3/technical-report.pdf](https://research.nvidia.com/labs/cosmos-lab/cosmos3/technical-report.pdf)

### 2. 核心概念、模型与推理 API 文档
6. **NVIDIA Glossary — Omni-Model**：[https://www.nvidia.com/en-us/glossary/omni-model/](https://www.nvidia.com/en-us/glossary/omni-model/)
7. **NVIDIA Glossary — Mixture-of-Transformers**：[https://www.nvidia.com/en-us/glossary/mixture-of-transformers/](https://www.nvidia.com/en-us/glossary/mixture-of-transformers/)
8. **Diffusers API — Cosmos 3 Pipelines**：[https://huggingface.co/docs/diffusers/main/en/api/pipelines/cosmos3](https://huggingface.co/docs/diffusers/main/en/api/pipelines/cosmos3)
9. **Cosmos Reason 3 NIM API Documentation**：[https://docs.nvidia.com/nim/vision-language-models/1.7.0/examples/cosmos-reason3/api.html](https://docs.nvidia.com/nim/vision-language-models/1.7.0/examples/cosmos-reason3/api.html)
10. **Cosmos3-Nano-Policy-DROID (Hugging Face)**：[https://huggingface.co/nvidia/Cosmos3-Nano-Policy-DROID](https://huggingface.co/nvidia/Cosmos3-Nano-Policy-DROID)

### 3. PhysicalAI-WorldModel 合成数据集全家桶
11. **Embodied Robot Scenes**：[https://huggingface.co/datasets/nvidia/PhysicalAI-WorldModel-Synthetic-Embodied-Robot-Scenes](https://huggingface.co/datasets/nvidia/PhysicalAI-WorldModel-Synthetic-Embodied-Robot-Scenes)
12. **Physical Interaction Scenes**：[https://huggingface.co/datasets/nvidia/PhysicalAI-WorldModel-Synthetic-Physical-Interaction-Scenes](https://huggingface.co/datasets/nvidia/PhysicalAI-WorldModel-Synthetic-Physical-Interaction-Scenes)
13. **Digital Human Scenes**：[https://huggingface.co/datasets/nvidia/PhysicalAI-WorldModel-Synthetic-Digital-Human-Scenes](https://huggingface.co/datasets/nvidia/PhysicalAI-WorldModel-Synthetic-Digital-Human-Scenes)
14. **Autonomous Driving Scenarios**：[https://huggingface.co/datasets/nvidia/PhysicalAI-WorldModel-Synthetic-Autonomous-Driving-Scenarios](https://huggingface.co/datasets/nvidia/PhysicalAI-WorldModel-Synthetic-Autonomous-Driving-Scenarios)
15. **Warehouse Operations Scenes**：[https://huggingface.co/datasets/nvidia/PhysicalAI-WorldModel-Synthetic-Warehouse-Operations-Scenes](https://huggingface.co/datasets/nvidia/PhysicalAI-WorldModel-Synthetic-Warehouse-Operations-Scenes)

<p class="mfig-source-note"><strong>全部官方参考来源汇总（All 15 Canonical Links）：</strong><a href="https://research.nvidia.com/labs/cosmos-lab/cosmos3/">Cosmos 3 Research Page</a> · <a href="https://github.com/nvidia/cosmos">NVIDIA/cosmos</a> · <a href="https://huggingface.co/collections/nvidia/cosmos3">Cosmos 3 Collection</a> · <a href="https://github.com/NVIDIA/cosmos-framework/blob/main/docs/prompt_upsampling.md">Prompt Upsampling</a> · <a href="https://research.nvidia.com/labs/cosmos-lab/cosmos3/technical-report.pdf">Technical Report (PDF)</a> · <a href="https://www.nvidia.com/en-us/glossary/omni-model/">Omni-Model Glossary</a> · <a href="https://www.nvidia.com/en-us/glossary/mixture-of-transformers/">Mixture-of-Transformers Glossary</a> · <a href="https://huggingface.co/docs/diffusers/main/en/api/pipelines/cosmos3">Diffusers Cosmos 3 API</a> · <a href="https://docs.nvidia.com/nim/vision-language-models/1.7.0/examples/cosmos-reason3/api.html">Cosmos Reason 3 NIM API</a> · <a href="https://huggingface.co/nvidia/Cosmos3-Nano-Policy-DROID">Cosmos3-Nano-Policy-DROID</a> · <a href="https://huggingface.co/datasets/nvidia/PhysicalAI-WorldModel-Synthetic-Embodied-Robot-Scenes">Embodied Robot Scenes</a> · <a href="https://huggingface.co/datasets/nvidia/PhysicalAI-WorldModel-Synthetic-Physical-Interaction-Scenes">Physical Interaction Scenes</a> · <a href="https://huggingface.co/datasets/nvidia/PhysicalAI-WorldModel-Synthetic-Digital-Human-Scenes">Digital Human Scenes</a> · <a href="https://huggingface.co/datasets/nvidia/PhysicalAI-WorldModel-Synthetic-Autonomous-Driving-Scenarios">Autonomous Driving Scenarios</a> · <a href="https://huggingface.co/datasets/nvidia/PhysicalAI-WorldModel-Synthetic-Warehouse-Operations-Scenes">Warehouse Operations Scenes</a></p>
