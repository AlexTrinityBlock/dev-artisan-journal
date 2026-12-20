---
title: "NVIDIA Cosmos 3 世界模型实战笔记：从 DLI 课程体验（约 30 美元）到双 H100 NVL 完整架构科普"
description: "记录从启动 Azure 云端实验环境到在 2× H100 NVL 上完成三份核心 Notebook 的全过程：结合清晰的直觉类比、17 张实测截图与 8 张 GTC Berlin 官方架构幻灯片，系统梳理 NVIDIA Cosmos 3 的世界推理、世界生成与动作建模（附完整 15 条官方参考链接）。"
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

先说结论：**约 30 美元（$30 USD）的课程投入，最有价值的收获不仅在于完成了一门 NVIDIA 官方实验课，更在于它以清晰的工程脉络，将 Physical AI（物理 AI）与世界模型（World Model）拆解成了直观且可复现的实践路径。**

过去接触“具身智能”“世界模型”“Mixture-of-Transformers”“逆向动力学”等概念时，往往容易停留在论文定义层面，难以建立具体的工程体感。2026 年 12 月 20 日晚，我报名并完成了 NVIDIA Deep Learning Institute（DLI）的官方自学课程——**From Perception to Prediction - Developing Physical AI with Cosmos 3**（官方预计时长 `02:00`）。从 **19:40** 开始记录到 **21:07** 显示 100% 完成，在不到一个半小时的时间里，我在 **2 张 H100 NVL** 上完整走通了从“理解视频”到“生成未来视频”，再到“反推车辆动作轨迹”的闭环。

这篇笔记除整理了 **17 张课程实测截图**外，还结合官方 **GTC Berlin（2026 年 10 月）32 页课程幻灯片（`S-OV-57-V1_GTCB26-Cosmos-DLI.pdf`）** 精选出 **8 张关键官方架构图**，系统梳理模型原理、显存需求、推理参数、蒸馏提速与统一动作表示法。

<p class="mfig-source-note"><strong>官方主要来源（Primary Sources）：</strong><a href="https://research.nvidia.com/labs/cosmos-lab/cosmos3/">Cosmos 3 Research Page</a> · <a href="https://research.nvidia.com/labs/cosmos-lab/cosmos3/technical-report.pdf">Cosmos 3 Technical Report (PDF)</a> · <a href="https://github.com/nvidia/cosmos">NVIDIA/cosmos GitHub</a> · <a href="https://huggingface.co/collections/nvidia/cosmos3">Cosmos 3 Collection on Hugging Face</a> · <a href="https://docs.nvidia.com/nim/vision-language-models/1.7.0/examples/cosmos-reason3/api.html">Cosmos Reason 3 NIM API Documentation</a></p>

## 一、核心概念导读：什么是 Physical AI 与 Cosmos 3？

在进入实验之前，先用三个直观类比理清核心术语：

- **Physical AI（物理 AI）**：常规文本大模型运行在“符号与文字世界”中，擅长写作与编程，但缺乏对真实物理规律的建模。Physical AI 面向机器人手臂、自动驾驶汽车、仓库分拣机等物理载体，需要理解重力、摩擦、遮挡与动作因果顺序。
- **World Model（世界模型）**：可以将其理解为 AI 内部的“物理沙盘”。人在端起热汤前会预先判断倾斜可能洒出；世界模型同样用于在真正执行控制指令前，推演不同动作在未来数秒内引发的环境变化。
- **Omni-model（全模态统一模型）与 Mixture-of-Transformers（MoT，混合 Transformer）**：[Omni-model](https://www.nvidia.com/en-us/glossary/omni-model/) 的目标是不再维护彼此孤立的单模态小模型（分别负责看图、对话或视频生成），而是由统一模型同时处理文字、图像、视频与动作信号；[Mixture-of-Transformers](https://www.nvidia.com/en-us/glossary/mixture-of-transformers/) 则类似于同一大脑中的专业分工模块——语言组负责理解与推理，视觉组负责生成与控制，各自采用适配的注意力结构并彼此协同。

整门课程围绕 Cosmos 3 的三大能力展开，正好对应三份 Jupyter Notebook：

1. **World Reasoning（世界推理）**：理解视频内容、推理下一步动作、拆解机器人子任务、判断物理常识并输出目标检测框。
2. **World Generation（世界生成）**：基于文字提示、首帧图像或边缘轮廓，生成符合基本物理规律的未来视频。
3. **Action Modeling（动作建模）**：从视频中反推相机或车辆的运动（逆向动力学），或根据“右转”等语言指令同步预测未来 6 秒的 3D 轨迹与第一视角视频。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/fig01-cosmos3-three-pillars.zh-hans.svg" alt="Cosmos 3 三大支柱架构概念图：世界推理、世界生成与动作建模，以及对应的三份课程 Notebook" width="1200" height="540" loading="lazy" />
  <figcaption><b>FIG 01</b> — Cosmos 3 三大核心支柱与课程三份 Notebook 的对应关系：从“看懂现在（感知与推理）”一路走到“预演未来（生成）”与“算出动作（控制）”。</figcaption>
</figure>

下面这张时间轴记录了当晚的实际实验进度（**19:40–21:07**，涵盖等待云端实例启动、逐个运行模块、记录截图以及通过 `nvtop` 查看双卡算力负载的完整过程）：

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/fig02-course-timeline-journey.zh-hans.svg" alt="19:40 到 21:07 的 NVIDIA DLI Cosmos 3 课程实战时间轴" width="1200" height="420" loading="lazy" />
  <figcaption><b>FIG 02</b> — 2026 年 12 月 20 日当晚真实进度时间轴：19:40 启动 Azure 云端实验环境，21:07 完成全部三个模块并点亮 100% Completed。</figcaption>
</figure>

## 二、Cosmos 3 完整科普：从原理、模型家族到动作表示法

打开云端 Notebook 之前，可以先借助 GTC Berlin 2026 官方幻灯片梳理整体架构。先建立全局认知，后续阅读实验参数会更加直观。

### 2.1 开源技术栈与模型规模：8B/32B 与 16B/64B 的区别

Cosmos 3 并非单一的黑盒模型，而是面向世界模型开发者的完整开放技术栈（Open Stack）：包含三种规模的基座模型——**Edge（4B）**、**Nano（16B）** 与 **Super（64B）**，并配套**开源数据工厂（Open-source Data Factory）**和**开源训练框架（Open-source Training Framework）**。

> **容易混淆的参数细节**：为什么后续 Notebook 1 欢迎页标注的是 **Nano (8B)** 和 **Super (32B)**，而官方架构图标注的是 **Nano (16B)** 和 **Super (64B)**？原因在于：**16B / 64B 是完整双塔 omni-model 的总参数量**；而 Notebook 1 仅涉及“理解与推理”任务，因此只提及其中负责推理的 **Reasoner VLM 单塔部分（8B / 32B）**。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/slide-05-cosmos-stack.avif" alt="GTC Berlin 2026 官方幻灯片：Opening The Cosmos Stack To World Model Builders，展示 Edge 4B / Nano 16B / Super 64B 模型家族与开源数据工厂、训练框架" width="1280" height="720" loading="lazy" />
  <figcaption><b>FIG 03</b> — GTC Berlin 2026 官方幻灯片（Slide 5）：Cosmos 3 完整开源技术栈。完整 omni-model 分为 Edge 4B、Nano 16B、Super 64B（对比 Notebook 1 仅涉及的 Reasoner 推理塔 Nano 8B / Super 32B），并配套开源数据工厂与训练框架。</figcaption>
</figure>

### 2.2 核心结构：Mixture-of-Transformers（MoT）双塔架构

Cosmos 3 能够同时兼顾“语义推理”与“高清视频生成”，核心设计在于 **Mixture-of-Transformers（MoT）**：

- **左塔（推理专家）**：采用 **Autoregressive Causal Self-Attention（自回归因果自注意力）**，按顺序逐 token 生成输出，负责接收**视觉 + 文字（Vision + Text）**并输出**文字推理结果（Text）**。
- **右塔（生成与动作专家）**：采用 **Diffusion Full Attention（扩散全注意力）**，通过多步去噪迭代优化画面与动作，负责处理**视觉 + 音频 + 动作（Vision + Audio + Action）**，生成连贯的未来视频与物理动作。
- **跨塔协同**：两座塔通过 **Shared Multimodal Attention（共享多模态注意力）** 交换信息，因此右塔在生成“右转视频”与“车辆轨迹”时，能够直接受控于左塔的语义理解结果。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/slide-06-omnimodel-architecture.avif" alt="GTC Berlin 2026 官方幻灯片：Cosmos 3 omni-model Mixture-of-Transformers 双塔架构图" width="1280" height="720" loading="lazy" />
  <figcaption><b>FIG 04</b> — GTC Berlin 2026 官方幻灯片（Slide 6）：Cosmos 3 omni-model 架构。左侧自回归塔负责 Vision+Text→Text 推理，右侧扩散全注意力塔负责 Vision+Audio+Action 生成，两塔通过 Shared Multimodal Attention 协同工作。</figcaption>
</figure>

### 2.3 从训练、蒸馏到部署：新 Cosmos Framework

在工程落地中，模型通常需要经历完整的适配与优化流程。官方推出的 **New Cosmos Framework** 将这一生命周期划分为清晰的三个阶段：

1. **Train & adapt（训练与微调）**：面向具体工厂、仓库或车型数据进行后训练适配。
2. **Distillation / Quantization（蒸馏与量化）**：压缩生成步数与数值精度，最高可**提速 25 倍**（后文 6.4 节会专门介绍 `50 → 4 步` 的实现）。
3. **Serve at scale（大规模部署）**：直接对接主流推理与部署工具链，包括 **HF Diffusers**、**vLLM**、**vLLM-Omni**、**SGLang** 以及 **Cosmos NIM**。该框架不仅服务于 Cosmos 3，同时兼容 **Alpamayo、GR00T、Qwen、Pi 0.5** 等模型家族。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/slide-08-cosmos-framework.avif" alt="GTC Berlin 2026 官方幻灯片：New Cosmos Framework 三阶段工程流水线" width="1280" height="720" loading="lazy" />
  <figcaption><b>FIG 05</b> — GTC Berlin 2026 官方幻灯片（Slide 8）：New Cosmos Framework 三阶段流程（训练适配 → 蒸馏/量化最高 25× 提速 → 通过 HF Diffusers / vLLM / vLLM-Omni / SGLang / Cosmos NIM 规模化服务），同时支持 Cosmos 3、Alpamayo、GR00T、Qwen 与 Pi 0.5。</figcaption>
</figure>

### 2.4 为什么官方推荐 Cosmos NIM？性能与显存参考

评估部署成本时，最核心的指标往往是推理速度与显卡显存占用。官方幻灯片给出了明确的数据参考：

- 相比开源 **vLLM BF16**，**Cosmos NIM** 推理速度最高可提升 **2×**。
- **Nano 显存需求：31 GiB**——单张 **32GB 显存的 RTX 5090** 即可容纳。
- **Super 显存需求：38 GiB**——单张 **80GB 显存的 H100** 可流畅运行且仍有充足余量。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/slide-11-why-cosmos-nims.avif" alt="GTC Berlin 2026 官方幻灯片：Why use Cosmos NIMs 性能与显存对比" width="1280" height="720" loading="lazy" />
  <figcaption><b>FIG 06</b> — GTC Berlin 2026 官方幻灯片（Slide 11）：Cosmos NIM 对比开源 vLLM BF16 最高提速 2×；显存占用方面，Nano 约 31 GiB（可塞进 32GB RTX 5090），Super 约 38 GiB（可流畅运行在 80GB H100 上）。</figcaption>
</figure>

## 三、实验环境准备：启动 Azure 云端实验机（约 30 美元）

理清架构之后，回到当晚的实操环节。进入 DLI 课程页面，左侧目录清晰列出五个部分：

- **Introduction**
- **World Reasoning**
- **World Generation**
- **Action Modeling**
- **Feedback**

点击启动云端实验环境后，页面会先显示一段 Azure `LOADING` 加载提示。等待时间略长，但考虑到后端需要为约 30 美元的实验环境预分配高性能 GPU 实例，这一启动耗时在预期之内。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/01-azure-lab-loading.avif" alt="NVIDIA DLI 课程左侧目录与 Azure 云端实验环境 LOADING 加载画面" width="1280" height="565" loading="lazy" />
  <figcaption><b>FIG 07</b> — 课程开场实拍：左侧是清晰的五大章节导航（Introduction / World Reasoning / World Generation / Action Modeling / Feedback），中央则是需要耐心等待的 Azure 云端实验环境 <code>LOADING</code> 横幅。</figcaption>
</figure>

实例就绪、JupyterLab 打开后，工作区结构十分简洁，核心文件共四个：

- `01_world_reasoning.ipynb`（世界推理）
- `02_world_generation.ipynb`（世界生成）
- `03_action_generation.ipynb`（动作生成与策略）
- `nim_client.py`（封装调用 NIM 推理服务的辅助客户端）

欢迎页同时介绍了 Reasoner 推理侧的两个主力规格：**Nano（8B 参数）** 主打单卡部署与更低延迟；**Super（32B 参数）** 体量更大、推理能力上限更高（叠加右侧生成塔后，即前文所述的 16B / 64B 全模态 omni-model）。这里使用的 **NIM（NVIDIA Inference Microservice）** 是官方封装好的推理微服务容器，省去了手动配置依赖与加载权重的环节，可直接通过标准接口调用。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/02-jupyter-welcome.avif" alt="JupyterLab 欢迎页面，展示三份核心 Notebook 与 nim_client.py，以及 Nano 8B 与 Super 32B 说明" width="1280" height="632" loading="lazy" />
  <figcaption><b>FIG 08</b> — JupyterLab 就绪画面：包含 <code>01_world_reasoning.ipynb</code>、<code>02_world_generation.ipynb</code>、<code>03_action_generation.ipynb</code> 与 <code>nim_client.py</code>，并对比了单卡友好的 Nano (8B) 与更大规模的 Super (32B)。</figcaption>
</figure>

## 四、模块一：World Reasoning（物理世界的感知与推理）

第一份 Notebook `01_world_reasoning.ipynb` 侧重建立对多模态推理能力的直观认识。核心调用接口非常简洁：

```python
run_inference(
    "Describe the video in detail.",
    videos=[input_media],
    fps=4,
    max_tokens=4096,
)
```

参数含义很明确：`fps=4` 表示每秒抽取 4 帧送入模型（无需输入完整 30 帧，在保留动作变化信息的同时降低算力开销），`max_tokens=4096` 则限定单次回答的最大输出长度。

### 4.1 视频内容描述：双臂机器人装箱

首个练习要求模型详细描述一段 **6 秒的双臂机器人装箱视频**。模型不仅准确识别出两只机械臂、白色盒子与纸箱，还顺畅地梳理了操作时序——由哪只机械臂抓取、如何移动、以及最终放入纸箱的完整过程。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/03-video-description.avif" alt="调用 run_inference 对 6 秒双臂机器人装箱视频进行详细描述的 Jupyter 输出截图" width="1280" height="739" loading="lazy" />
  <figcaption><b>FIG 09</b> — 实验 1a：调用 <code>run_inference("Describe the video in detail.", videos=[input_media], fps=4, max_tokens=4096)</code>，模型准确拆解 6 秒双臂装箱视频中的协作过程。</figcaption>
</figure>

### 4.2 观察思维链推理：`<think>...</think>` 预测下一步动作

随后的练习要求模型预测下一步操作。输出中包含一段 `<think>...</think>` 标签，展示模型的**思维链（Chain-of-Thought）**推理过程。可以看到模型先分析当前场景状态，再推导出 **Robot Arm 2（2 号机械臂）** 接下来将把**白色盒子**放入**纸箱**中。

这种将中间推理显式输出的设计非常便于工程排错：当结论正确时，可以验证其依据是否合理；当结论偏差时，也更容易定位问题出在哪个假设环节。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/04-next-action-reasoning.avif" alt="展示 think 标签推理过程，判断 Robot Arm 2 将白色盒子移入纸箱" width="1192" height="760" loading="lazy" />
  <figcaption><b>FIG 10</b> — 实验 1b：模型在 <code>&lt;think&gt;...&lt;/think&gt;</code> 中先做状态推演，再得出结论——下一步将由 Robot Arm 2 把白色盒子放进纸箱里。</figcaption>
</figure>

### 4.3 机器人任务规划（2b. Robot planning）

在具备基本理解后，实验进一步转向任务拆解。在 **`2b. Robot planning`** 一节中，目标是**把一朵花插进红色瓶子里（put flower into red bottle）**。模型没有给出笼统建议，而是输出了一套具备先后依赖关系的 **4 步子任务计划（4-step subtask plan）**——依次接近目标、抓取花朵、对准瓶口并平稳插入。在机器人控制链路中，这类结构化拆解正是将自然语言指令转化为可执行动作序列的关键环节。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/05-robot-planning.avif" alt="2b. Robot planning 输出把花插进红色瓶子的 4 步子任务规划" width="1262" height="710" loading="lazy" />
  <figcaption><b>FIG 11</b> — 实验 2b（Robot planning）：围绕“把花插进红色瓶子”的目标，模型输出了清晰的 4 步子任务执行计划。</figcaption>
</figure>

### 4.4 物理常识判断：台面能否承受烤面包机重量

这一题直接考察 Physical AI 对物理属性的建模能力：**“Can the countertop support the weight of the toaster?”（这个台面能承受烤面包机的重量吗？）**

模型不仅给出了肯定判断，还进一步列举了常见台面材质（石英石 `quartz` / 防火板层压板 `laminate` / 人造石 `Corian`）以及烤面包机的典型重量区间（**2–5 lbs / 1–2.3 kg**）。这一输出表明模型并非单纯匹配画面词汇，而是结合材料强度与质量常识进行推理。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/06-physical-commonsense.avif" alt="物理常识问答：判断厨房台面是否能承受烤面包机重量，含材质与重量估算" width="1280" height="838" loading="lazy" />
  <figcaption><b>FIG 12</b> — 物理常识问答：针对“台面能否承受烤面包机重量”，模型结合台面常见材质（quartz / laminate / Corian）与烤面包机重量（2–5 lbs / 1–2.3 kg）给出了可靠判断。</figcaption>
</figure>

### 4.5 精准定位与多目标描述（JSON `bbox_2d`）

在机器人与自动驾驶系统中，仅识别出目标类别并不够，下游模块还需要知道**目标在图像中的具体位置**，这就是 **Grounded Detection（接地目标检测）**。

在检测实验中，模型输出了标准 JSON 格式的 `bbox_2d`（二维检测框坐标）：`[857, 340, 932, 470]` 与 `[30, 301, 161, 437]`，准确框出画面中的两个 `"cameras"`，随后由 Notebook 绘制红框进行可视化验证。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/07-object-detection-bbox.avif" alt="JSON 格式 bbox_2d 坐标定位两个 cameras 并在图中渲染红框" width="752" height="857" loading="lazy" />
  <figcaption><b>FIG 13</b> — 物体检测实测：模型输出 <code>"cameras"</code> 的 JSON <code>bbox_2d</code> 坐标 <code>[857, 340, 932, 470]</code> 与 <code>[30, 301, 161, 437]</code>，页面渲染出两个精准的红色边界框。</figcaption>
</figure>

随后难度进一步提升：同时识别 **4 个主体（4-subject grounded detection）**——两只机械手、一个红色物体和一个人——不仅分别给出边界框，还各自输出独立的 JSON 描述（per-subject JSON captions）。这种结构化格式对工程集成非常友好，下游代码可直接通过 `json.loads()` 解析使用，无需依赖脆弱的正则提取。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/08-multi-object-caption.avif" alt="4 个主体的检测框与逐目标 JSON 描述（两只机械手、红色物体、人物）" width="1155" height="782" loading="lazy" />
  <figcaption><b>FIG 14</b> — 多目标接地检测与描述：同时定位两只机械手、红色物体与人物共 4 个目标，并输出逐目标结构化 JSON caption。</figcaption>
</figure>

### 4.6 推理参数速查：Cosmos 3 Reasoner 官方提示与采样指南

结合 GTC Berlin 官方幻灯片，这里整理出 Cosmos 3 Reasoner 最常用的官方采样参数配置。值得注意的是，前文的 `bbox_2d` 坐标 `[857, 340, 932, 470]` 并非绝对像素值，而是**归一化到 `0–1000` 的相对坐标**；视频输入默认推荐按 **4 FPS** 采样：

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

## 五、后台硬件实测：查看 `nvtop` 确认 2× H100 NVL 配置

进入视频生成实验前，我切换至终端执行 `nvtop` 查看当前实验机的 GPU 配置与实时负载。结果也印证了前文 Azure `LOADING` 等待较久的原因——后台分配的是双卡数据中心级算力：

| 指标 | GPU 0 | GPU 1 |
| :--- | :--- | :--- |
| **型号** | NVIDIA H100 NVL | NVIDIA H100 NVL |
| **显存容量** | 93.584 GiB | 93.584 GiB |
| **TDP 功耗上限** | 400W | 400W |
| **总线接口** | PCIe Gen 5 x16 | PCIe Gen 5 x16 |
| **实时显存占用** | 86.28 GiB (91%) | 42.86 GiB |
| **实时算力 / 功耗 / 温度** | 常驻服务中 | **100% 满载** / **397W** / **81°C** |

两张 **93.584 GiB 显存**的 **H100 NVL** 合计提供接近 **187 GiB 总显存**。截图时刻，GPU 0 常驻占用 **86.28 GiB（91%）** 显存，GPU 1 处于 **100% 计算满载状态，功耗达 397W、温度 81°C**。以约 30 美元的课程费用获得这样的云端实验资源，性价比确实突出。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/09-two-h100-nvl-nvtop.avif" alt="nvtop 终端监控截图，显示 2 张 NVIDIA H100 NVL（各 93.584 GiB 显存、400W TDP）实时负载" width="1280" height="618" loading="lazy" />
  <figcaption><b>FIG 16</b> — <code>nvtop</code> 实测后台豪华配置：<strong>2× NVIDIA H100 NVL</strong>（每张 93.584 GiB VRAM、400W TDP、PCIe Gen 5 x16）。GPU 0 显存占用 86.28 GiB（91%），GPU 1 占用 42.86 GiB 且算力拉满至 100%、397W、81°C。</figcaption>
</figure>

## 六、模块二：World Generation（物理世界模拟与视频生成）

进入 `02_world_generation.ipynb` 后，核心主题转向“生成物理世界”。本模块演示了三种典型的世界生成模式，均广泛用于机器人训练与自动驾驶仿真管线。

### 6.1 T2V（文生视频）：机器人厨房擦盘子

**T2V（Text-to-Video）** 基于纯文本提示词生成视频。调用 `run_video(t2v_request, "t2v_robot_kitchen.mp4")` 后，模型输出一段 **1280×720、16:9、7 秒、24fps** 的厨房场景视频，画面中机器人正在擦拭盘子。

工程实践中若输入提示词较为简略，可以参考 Cosmos 官方框架提供的 **Prompt Upsampling（提示词扩写）** 文档（文末第 4 条链接），将简短描述自动扩展为包含镜头运动、光照条件与材质细节的完整提示。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/10-t2v-robot-kitchen.avif" alt="T2V 文生视频实测：t2v_robot_kitchen.mp4，1280x720 16:9 7 秒 24fps 机器人厨房擦盘子" width="1227" height="847" loading="lazy" />
  <figcaption><b>FIG 17</b> — T2V（文生视频）实验：调用 <code>run_video(t2v_request, "t2v_robot_kitchen.mp4")</code>，生成 1280×720、16:9、7 秒、24fps 的机器人厨房擦盘子视频。</figcaption>
</figure>

### 6.2 I2V（图生视频）：海岸公路山体滑坡仿真

**I2V（Image-to-Video）** 在安全关键场景测试中具有很高的实用价值。例如在评估自动驾驶系统面对“海岸公路突发山体滑坡”的应对能力时，现实世界中难以批量采集此类极端样本。只需提供一张起始公路图像并给出相应事件提示，即可通过 `run_video(i2v_request, "i2v_car_driving.mp4")` 合成一段 **7 秒的海岸公路悬崖滑坡仿真视频**。这正是合成数据（Synthetic Data）的价值所在：让低频、高危、高成本的长尾场景得以在虚拟沙盘中规模化验证。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/11-i2v-cliff-landslide.avif" alt="I2V 图生视频实测：i2v_car_driving.mp4，模拟 7 秒海岸公路悬崖山体滑坡" width="1077" height="860" loading="lazy" />
  <figcaption><b>FIG 18</b> — I2V（图生视频）实验：调用 <code>run_video(i2v_request, "i2v_car_driving.mp4")</code>，基于首帧模拟 7 秒海岸公路悬崖山体滑坡场景。</figcaption>
</figure>

### 6.3 Transfer（Canny 边缘线转视频）：跨越 Sim2Real 鸿沟

在运行边缘转视频实验前，可以先了解官方提供的 **Cosmos 3 World Augmentation** 流水线。该流程专门针对机器人与自动驾驶中常见的 **Sim2Real gap（仿真渲染与真实场景之间的视觉差异）**，通过将源视频拆解为 4 种可控模态进行条件引导：

- **GroundingDINO + SAM2 → `seg`（语义分割掩码）**
- **DepthAnything v2 → `depth`（深度图）**
- **Blur → `vis`（模糊视觉引导）**
- **Canny Edge → `edge`（黑白轮廓边缘线）**

只要空间结构（位置、动作、遮挡关系）由这些控制信号严格约束，模型即可自由变化天气、光照、材质与环境纹理，将单一仿真序列扩增出大量逼真变体。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/slide-23-world-augmentation-pipeline.avif" alt="GTC Berlin 2026 官方幻灯片：Cosmos 3 World Augmentation 4 种控制模态流水线（seg/depth/vis/edge）" width="1280" height="720" loading="lazy" />
  <figcaption><b>FIG 19</b> — GTC Berlin 2026 官方幻灯片（Slide 23）：Cosmos 3 World Augmentation 流水线。通过 GroundingDINO+SAM2（<code>seg</code>）、DepthAnything v2（<code>depth</code>）、Blur（<code>vis</code>）与 Canny Edge（<code>edge</code>）四种控制模态缩小 Sim2Real 差距。</figcaption>
</figure>

在随后的实操环节中，输入是一段 **4 秒的 Canny 边缘线稿视频**（仅保留黑白轮廓而不含色彩与材质信息）。调用 `run_video(transfer_request, "transfer_edge.mp4", timeout=3600)` 后，模型将其迁移为一段**写实的摄影棚人物行走视频**——光照、服装质感与地面反光自然协调，且人物姿态严格贴合原始轮廓。

此处代码中显式设置了 `timeout=3600`，是因为视频条件迁移属于较重的计算任务，预留充足的 1 小时超时预算有助于避免因等待过久而触发请求中断。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/12-edge-to-video-transfer.avif" alt="Canny 边缘线视频转写实摄影棚人物行走视频，transfer_edge.mp4，4 秒，timeout=3600" width="950" height="897" loading="lazy" />
  <figcaption><b>FIG 20</b> — Transfer（边缘转视频）实验：调用 <code>run_video(transfer_request, "transfer_edge.mp4", timeout=3600)</code>，将 4 秒 Canny 边缘线稿视频迁移为写实的摄影棚行走视频。</figcaption>
</figure>

### 6.4 步数蒸馏（Step Distillation）：50 步压缩至 4 步，最高提速 25×

扩散视频生成的主要瓶颈之一在于迭代步数较多导致的推理延迟。官方幻灯片展示了 **Step Distillation（步数蒸馏）** 的优化路径：将原本需要 **50 步** 的扩散采样过程蒸馏压缩至仅需 **4 步**——代表模型包括 **`Cosmos 3 Super-Text2Image-4Step`** 与 **`Super-Image2Video-4Step`**，整体推理速度**最高可提升 25 倍**。如果以绘画作比，原本需要反复修改 50 轮草稿，经过蒸馏后仅用 4 步即可收敛到接近的成图质量。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/slide-24-step-distillation-25x.avif" alt="GTC Berlin 2026 官方幻灯片：Step Distillation 从 50 步蒸馏至 4 步，最高提速 25 倍" width="1280" height="720" loading="lazy" />
  <figcaption><b>FIG 21</b> — GTC Berlin 2026 官方幻灯片（Slide 24）：Step Distillation（步数蒸馏）。将 50 步压缩至 4 步（如 <code>Cosmos 3 Super-Text2Image-4Step</code> / <code>Super-Image2Video-4Step</code>），带来最高 25× 的生成加速。</figcaption>
</figure>

## 七、模块三：Action Modeling（逆向动力学与动作策略建模）

第三份 Notebook `03_action_generation.ipynb` 是整门课程技术密度最高的模块。如果前两模块分别对应“感知理解”与“环境推演”，这一模块则直接衔接“动作控制与轨迹规划”。

### 7.1 理解 `[60, 9]` 输出形状：跨具身统一动作表示法

初次查看自动驾驶动作数组形状 `[60, 9]` 时，容易对维度 `9` 的含义产生疑问。GTC Berlin 官方幻灯片中的 **Unified Action Representation Across Embodiments（跨具身统一动作表示法）** 清晰解答了这一设计：

Cosmos 3 采用统一的动作字段定义，覆盖 **相机运动（Camera Motion）、自动驾驶（AV）、单臂机器人（Single-Arm）、双臂机器人（Dual-Arm）、人形机器人（Humanoid）和第一视角（Egocentric）** 共 6 类本体，核心由四部分组成：

- **9D Ego Pose（9 维自身位姿）**：描述车体或相机自身的平移与旋转——自动驾驶任务的核心自由度即在于此，因此 AV 单步动作维度正好为 **`9`**。
- **9D Effector Pose（9 维末端执行器位姿）**：描述机械手或夹爪的空间运动。
- **15D Grasp State（15 维抓取状态）**：描述多指灵巧手的抓取状态。
- **1D Grasp State（1 维抓取状态）**：描述二指夹爪的开合状态。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/slide-27-unified-action-representation.avif" alt="GTC Berlin 2026 官方幻灯片：Unified Action Representation Across Embodiments 跨本体统一动作表示法" width="1280" height="720" loading="lazy" />
  <figcaption><b>FIG 22</b> — GTC Berlin 2026 官方幻灯片（Slide 27）：跨具身统一动作表示法。以 9D Ego Pose、9D Effector Pose、15D Grasp State 与 1D Grasp State 统一覆盖相机运动、自动驾驶、单臂/双臂、人形与第一视角场景，解释了 AV 动作输出为何是 <code>[60, 9]</code>。</figcaption>
</figure>

### 7.2 逆向动力学（Inverse Dynamics）：从视频反推运动动作

可以用一组对比快速理解 **逆向动力学（Inverse Dynamics）**：

- **正向动力学**：已知控制输入（转向角与油门时长），预测车辆最终会到达什么位置。
- **逆向动力学**：已知视频中车辆从 A 点驶向 B 点的观测结果，反推这一过程中施加了怎样的运动动作。

调用 `run_action(inverse_request, "av_inverse_0")` 后，模型返回形状为 **`[60, 9]`**（`domain: 1`）的动作数组，并保存为 `av_inverse_0.json`——即**连续 60 个时间步，每一步对应 9 维自身位姿（Ego Pose）动作向量**。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/13-inverse-dynamics-action.avif" alt="逆向动力学推理输出：action shape [60, 9]，domain: 1，保存为 av_inverse_0.json" width="1052" height="881" loading="lazy" />
  <figcaption><b>FIG 23</b> — 逆向动力学（Inverse Dynamics）：调用 <code>run_action(inverse_request, "av_inverse_0")</code>，从视频中反推出 shape 为 <code>[60, 9]</code>、<code>domain: 1</code> 的动作序列并保存为 <code>av_inverse_0.json</code>。</figcaption>
</figure>

为了更直观地验证结果，下一步调用 `visualize_pose(inverse_poses, ...)`，将 `(60, 9)` 的相对动作累乘转换为 **`(61, 4, 4)`** 的**相机位姿矩阵**（其中 61 帧由初始帧加上 60 步动作构成，`4×4` 齐次变换矩阵用于同时表示三维空间中的旋转与平移）。在生成的 3D 图与俯视图中，可以看到一条平滑向前弯曲、长度**约 6.7 米**的轨迹弧线。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/14-inverse-trajectory-plot.avif" alt="visualize_pose 可视化：将 (60, 9) 动作转为 (61, 4, 4) 相机位姿矩阵，展示约 6.7 米前向弧线 3D 图与俯视图" width="1280" height="572" loading="lazy" />
  <figcaption><b>FIG 24</b> — 轨迹可视化：<code>visualize_pose(inverse_poses, ...)</code> 将 <code>(60, 9)</code> 动作转换为 <code>(61, 4, 4)</code> 相机位姿矩阵，在 3D 与俯视图中呈现约 6.7 米的前向弯曲轨迹。</figcaption>
</figure>

### 7.3 语言条件策略（Policy Rollout）：同步预测未来 6 秒的视频与轨迹

最后一个实验体现了联合建模的完整能力：仅输入**右转**这一语言指令，模型在以下配置下同步输出预测视频 `av_policy_right.mp4` 及对应的动作轨迹：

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

其中几个关键参数的含义为：`action_chunk_size: 60` 搭配 `action_fps: 10.0` 表示**单次规划未来 60 ÷ 10 = 6 秒的动作序列**；`num_inference_steps: 30` 控制扩散/流匹配的采样步数；`seed: 0` 用于固定随机种子以便结果复现。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/15-policy-rollout-video.avif" alt="语言条件右转策略参数配置与生成的 av_policy_right.mp4 预览截图" width="787" height="897" loading="lazy" />
  <figcaption><b>FIG 25</b> — 语言条件右转策略（Policy Rollout）：在 <code>action_chunk_size: 60</code>、<code>action_fps: 10.0</code>、<code>raw_action_dim: 9</code> 等参数下生成 <code>av_policy_right.mp4</code>。</figcaption>
</figure>

将这 61 帧位姿同样绘制为 3D 图与俯视图（Top-down view）后，可以看到一条连贯的**右转弧线**，向前延伸 **X 约 28 米**、横向偏移 **Z 约 8 米**。值得注意的是，这并非单纯生成一个“视觉上像右转”的视频片段，而是视觉画面与三维物理轨迹保持了良好的一致性。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/16-policy-trajectory-plot.avif" alt="右转策略 61 帧 3D 与俯视轨迹图，X 方向约 28 米，Z 方向约 8 米" width="1280" height="557" loading="lazy" />
  <figcaption><b>FIG 26</b> — 右转策略轨迹可视化：61 帧构成一条平滑的右转弧线，覆盖约 28 米 X 轴与约 8 米 Z 轴范围（含 3D 视角与俯视图）。</figcaption>
</figure>

## 八、结课总结（21:07）：约 30 美元的课程是否值得投入？

**21:07**，课程状态更新为 **Self-paced · 100% Completed · 02:00**。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/17-course-completed.avif" alt="NVIDIA DLI Certificates and Completed Courses 页面，显示 Self-paced、100% Completed、02:00" width="592" height="472" loading="lazy" />
  <figcaption><b>FIG 27</b> — 21:07 收工打卡：Certificates and Completed Courses 页面显示本课程（Self-paced，官方时长 02:00）已达到 100% Completed。</figcaption>
</figure>

关于这门课 **约 30 美元（$30 USD）** 的投入，可以从学习目标出发做客观评估：

- **如果仅希望了解概念与架构**：无需付费。结合本文整理的 8 张官方幻灯片与文末 **15 条官方免费参考链接**（涵盖论文、代码、模型、数据集与 API 文档），即可系统掌握 Cosmos 3 的核心设计。
- **如果本地缺乏双卡 H100 环境，且希望快速亲手跑通“推理 → 生成 → 动作建模”全流程**：这门课的实验封装度很高，节奏紧凑、重点清晰，能够帮助开发者在短时间内建立扎实的工程直觉。它将原本显得抽象的 Physical AI 拆解为三份结构明晰、开箱可运行的 Notebook，有效降低了世界模型的入门门槛。

## 九、官方参考链接与延伸阅读（全 15 条）

以下 15 条均为 NVIDIA / Hugging Face 官方原始链接，按“核心入口 / 技术概念与文档 / 开源合成数据集”分类整理，便于后续查阅：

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

### 3. PhysicalAI-WorldModel 合成数据集合集
11. **Embodied Robot Scenes**：[https://huggingface.co/datasets/nvidia/PhysicalAI-WorldModel-Synthetic-Embodied-Robot-Scenes](https://huggingface.co/datasets/nvidia/PhysicalAI-WorldModel-Synthetic-Embodied-Robot-Scenes)
12. **Physical Interaction Scenes**：[https://huggingface.co/datasets/nvidia/PhysicalAI-WorldModel-Synthetic-Physical-Interaction-Scenes](https://huggingface.co/datasets/nvidia/PhysicalAI-WorldModel-Synthetic-Physical-Interaction-Scenes)
13. **Digital Human Scenes**：[https://huggingface.co/datasets/nvidia/PhysicalAI-WorldModel-Synthetic-Digital-Human-Scenes](https://huggingface.co/datasets/nvidia/PhysicalAI-WorldModel-Synthetic-Digital-Human-Scenes)
14. **Autonomous Driving Scenarios**：[https://huggingface.co/datasets/nvidia/PhysicalAI-WorldModel-Synthetic-Autonomous-Driving-Scenarios](https://huggingface.co/datasets/nvidia/PhysicalAI-WorldModel-Synthetic-Autonomous-Driving-Scenarios)
15. **Warehouse Operations Scenes**：[https://huggingface.co/datasets/nvidia/PhysicalAI-WorldModel-Synthetic-Warehouse-Operations-Scenes](https://huggingface.co/datasets/nvidia/PhysicalAI-WorldModel-Synthetic-Warehouse-Operations-Scenes)

<p class="mfig-source-note"><strong>全部官方参考来源汇总（All 15 Canonical Links）：</strong><a href="https://research.nvidia.com/labs/cosmos-lab/cosmos3/">Cosmos 3 Research Page</a> · <a href="https://github.com/nvidia/cosmos">NVIDIA/cosmos</a> · <a href="https://huggingface.co/collections/nvidia/cosmos3">Cosmos 3 Collection</a> · <a href="https://github.com/NVIDIA/cosmos-framework/blob/main/docs/prompt_upsampling.md">Prompt Upsampling</a> · <a href="https://research.nvidia.com/labs/cosmos-lab/cosmos3/technical-report.pdf">Technical Report (PDF)</a> · <a href="https://www.nvidia.com/en-us/glossary/omni-model/">Omni-Model Glossary</a> · <a href="https://www.nvidia.com/en-us/glossary/mixture-of-transformers/">Mixture-of-Transformers Glossary</a> · <a href="https://huggingface.co/docs/diffusers/main/en/api/pipelines/cosmos3">Diffusers Cosmos 3 API</a> · <a href="https://docs.nvidia.com/nim/vision-language-models/1.7.0/examples/cosmos-reason3/api.html">Cosmos Reason 3 NIM API</a> · <a href="https://huggingface.co/nvidia/Cosmos3-Nano-Policy-DROID">Cosmos3-Nano-Policy-DROID</a> · <a href="https://huggingface.co/datasets/nvidia/PhysicalAI-WorldModel-Synthetic-Embodied-Robot-Scenes">Embodied Robot Scenes</a> · <a href="https://huggingface.co/datasets/nvidia/PhysicalAI-WorldModel-Synthetic-Physical-Interaction-Scenes">Physical Interaction Scenes</a> · <a href="https://huggingface.co/datasets/nvidia/PhysicalAI-WorldModel-Synthetic-Digital-Human-Scenes">Digital Human Scenes</a> · <a href="https://huggingface.co/datasets/nvidia/PhysicalAI-WorldModel-Synthetic-Autonomous-Driving-Scenarios">Autonomous Driving Scenarios</a> · <a href="https://huggingface.co/datasets/nvidia/PhysicalAI-WorldModel-Synthetic-Warehouse-Operations-Scenes">Warehouse Operations Scenes</a></p>
