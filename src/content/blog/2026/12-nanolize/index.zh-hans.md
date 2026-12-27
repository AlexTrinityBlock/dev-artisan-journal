---
title: "NVlabs nanolize 深度解析：帮 AI 代码瘦身 45%–59%、还能从文字剧本拍出 3D 短片的 Harness 工具"
description: "深入解析 NVIDIA Research 开源项目 NVlabs/nanolize（v1.2）：它不是新模型，而是通过隔离 Worktree、冻结测试与 bubblewrap 沙箱的 Harness 工具，让 23 个开源仓库平均减少 45.3%–58.8% Token 且 1,318/1,318 检查全数通过，并将同一套纪律延伸至 Code2Video 3D 短片制作。"
pubDate: 2026-12-27T10:15:00+01:00
category: "AI Agents"
tags: ["NVIDIA", "AI Agents", "Code2Video", "Harness Engineering", "MCP", "Token Efficiency"]
keywords: ["NVlabs nanolize", "nanolize", "Nanolize Code with Agents", "arXiv 2612.10354", "AI coding harness", "Harness Engineering", "Start nano Stay nano", "Code2Video", "nano-coding", "nano-code2video", "SKILL.md", "MCP server", "Model Context Protocol", "tiktoken", "cl100k_base", "Token 效率", "代码瘦身", "detectron2 基准测试", "nerfstudio", "llama.cpp", "bubblewrap", "strace", "codegraph", "Slurm", "Blender Cycles CUDA", "FFmpeg", "shot contract", "冻结行为检查"]
cardImage: "./cover.webp"
cardImageAlt: "NVlabs nanolize 深度解析封面图：结合代码 Token 瘦身与 Code2Video 多代理 3D 短片生成"
readTime: "12 分钟阅读"
featured: false
author: "Alex.Hsiao"
---

# NVlabs `nanolize` 深度解析：帮 AI 代码瘦身 45%–59%、还能从文字剧本拍出 3D 短片的 Harness 工具

每次让 AI 编程代理（Coding Agent）打开一个臃肿的代码库，就像**仓库里堆满多年没用的旧纸箱，还找了一台“按箱计费”的搬家货车**：你先付了一次钱让 AI 把所有杂物搬进上下文 Token（语言模型计费与处理的基本词元单位）里读完；接着过时的包装函数、没清掉的旧草稿和冗长辅助文件，又容易让它拿错东西、改坏代码。**`NVlabs/nanolize`** 正是从外部把仓库理干净的工具。它秉持 *"Start nano. Stay nano."* 的理念——**它不是新的基础模型，而是一套开源的 Harness**（包覆在既有 AI 代理外围的工作流与检查护栏，负责隔离工作区、冻结基线测试、限制读写边界并执行客观验证）。实测显示它能帮真实项目减少约 **45%–59% 的 Token** 且不破坏行为，甚至能把这套“干净蓝图”的纪律延伸到从纯文字剧本拍出 3D 短片。

<p class="mfig-source-note"><strong>原文来源：</strong>论文：<a href="https://arxiv.org/abs/2612.10354" target="_blank" rel="noopener noreferrer">Nanolize Code with Agents</a> · 仓库：<a href="https://github.com/NVlabs/nanolize" target="_blank" rel="noopener noreferrer">NVlabs/nanolize</a> · 项目主页：<a href="https://nvlabs.github.io/nanolize/" target="_blank" rel="noopener noreferrer">nvlabs.github.io/nanolize</a> · 官方文档：<a href="https://nvlabs.github.io/nanolize/doc" target="_blank" rel="noopener noreferrer">Documentation</a> · Agent Skill <code>nano-coding</code>：<a href="https://github.com/NVlabs/nanolize/blob/main/nano-skill/SKILL.md" target="_blank" rel="noopener noreferrer">nano-skill/SKILL.md</a> · Agent Skill <code>nano-code2video</code>：<a href="https://github.com/NVlabs/nanolize/blob/main/nano-code2video/skill/SKILL.md" target="_blank" rel="noopener noreferrer">nano-code2video/skill/SKILL.md</a> · 伴随结果组织：<a href="https://github.com/nanolize" target="_blank" rel="noopener noreferrer">github.com/nanolize</a> · Code2Video 对比页：<a href="https://nanolize.github.io/nanolize-code2video-page/" target="_blank" rel="noopener noreferrer">nanolize-code2video-page</a>。</p>

<figure class="mfig"><img src="/images/nanolize/official-banner.svg" alt="NVlabs nanolize 官方横幅与项目标识" width="838" height="335" loading="lazy" /><figcaption><strong>NVlabs/nanolize（Apache-2.0，v1.2）。</strong> 由 NVIDIA Research 开源的 Harness 与 Agent Skill 套件，专注于高 Token 效率、保留原始行为的代码精简，以及程序化 3D 短片制作。</figcaption></figure>

> **一分钟重点速览（`NVlabs/nanolize`）：**
> - **许可与版本：** Apache-2.0（宽松开源许可）· 核心 **CLI**（命令行界面）`v1.2` · Code2Video harness `v0.1.0`（研究预览版）· **3,885 GitHub Stars**
> - **运行环境：** Python `>=3.11` · `mcp>=2.3,<3`（**MCP**，Model Context Protocol 模型上下文协议，让 AI 客户端调用外部工具的标准接口）· `tiktoken==0.12.0`（OpenAI 的高速分词库）
> - **官方基准总计：** 9 个 Python 仓库平均 **−45.3% Token**（**715/715** 检查通过）＋ 14 个多语言仓库平均 **−58.8% 源码 Token**（**603/603** 通过）＝ 合计 **1,318/1,318** 全数通过
> - **Code2Video 延伸：** 23 组对比平均 **−51.4% 代码 Token**、**−68.7% Session Token**、**−53.2% 成本**，并附带 7 部完整展示短片

### 白话小抄：生活化比喻对照表

第一次接触 Harness 工具？先用日常经验对照，一秒就懂：

| 技术名词 | 生活化比喻 | 为什么重要 |
| :--- | :--- | :--- |
| **Token 膨胀** | 仓库塞满旧纸箱，还请“按箱计费”的搬家货车 | 多余代码不只多花钱，还会害 AI 看花眼、改错地方 |
| **Harness vs. 模型** | 整理好的厨房动线与出餐检查表——不是换一个更聪明的大厨 | 同一个 AI 配上好流程与护栏，表现就会稳定很多 |
| **冻结基线检查** | 考试前先把标准答案锁进保险箱，出题老师 ≠ 考生 | 避免 AI 为了及格而偷偷放水或改考卷 |
| **`core` vs. `all` 范围** | 清理用不到的空房间 vs. 重整同一间厨房 | 分清楚“是砍了功能”还是“功能不变、写得更干净” |
| **Product Mode（`bwrap` 沙箱 + `strace` 追踪）** | 把烘焙搬进上锁的测试厨房，记录动过哪些食材；看外观（`accept=visual`）或秤每粒面粉（`accept=exact`） | 当成品是视频或 3D 画面时，光靠文字测试不够用 |
| **`nano-code2video`** | 先画清楚分镜与 Blender 蓝图，而不是把道具全倒在舞台上 | 避免 3D 脚本越写越乱，让多代理拍片可控 |

---

## 1. `nanolize` 究竟是什么：四大组件、同一套哲学

在 AI Agent 工程中，**Harness（控制框架）**指的是包围大语言模型的护栏层。你可以把它想成**厨房的工作流程与出餐检查表，而不是换一个更聪明的大厨**：它先把工作台清理干净、记下原本的标准味道、划清动线边界，确定成品合格才放行。`nanolize` 在同一个仓库里提供**四个清晰分工的组件**，让你可以只装轻量 Skill，也可以启动集群级短片管线：

| 组件路径 | 在套件中的角色 | 成熟度 |
| :--- | :--- | :--- |
| **`nanolize/`** | 核心 Python CLI 与 **MCP** 服务器（`nanolize serve`），负责管理 Worktree、功能选择、冻结检查、隔离重写与验证修复。 | 正式版 **`v1.2`** |
| **`nano-skill/SKILL.md`** | **`nano-coding`** Agent Skill（**`SKILL.md`** 是一种可移植的 Markdown 指令文件，用于教导 Claude Code、Codex、Antigravity 等代理复用工作流）。引导代理在日常开发中直接写出精简、直白的代码。 | 正式版 **`v1.2`** |
| **`nano-code2video/skill/`** | **`nano-code2video`** Agent Skill（`SKILL.md`），引导代理从文字剧本构建紧凑的程序化 **Blender** 场景，避免生成冗长难维护的脚本。 | 正式版 **`v1.2`** |
| **`nano-code2video/harness/`** | 专为 **Slurm**（常见于 **GPU** 图形处理器集群的 **HPC** 高性能计算调度系统，常用命令如 `sbatch`／`squeue`）设计的多代理制作调度框架，协调建模、动画与渲染代理产出完整短片。 | **`v0.1.0` 研究预览版** |

贯穿四个组件的道理很生活化：**想让代码长期好读、好改，就不能只靠口头拜托“请写干净一点”，而要定期清掉堆积的杂物，并在每次新增功能时守住整洁。** `nanolize` 正是把这件事变成可检查、可重复的流程。

---

## 2. 六步骤 Nanolization 工作流全解析

为了避免 AI 代理一边偷看标准答案（你的测试文件）一边直接改你的正式代码，`nanolize` 把每一次重写拆成**六个彼此隔离的阶段**——概念就像让**出题老师与考生分开**：

<figure class="mfig"><img src="/images/nanolize/fig01-nanolize-workflow.zh-hans.svg" alt="NVlabs nanolize 六步骤工作流图解：从隔离 Git worktree、静态证据与功能选择，到冻结基线测试、隔离重写与独立验证修复" width="880" height="310" loading="lazy" /><figcaption><strong><code>nanolize</code> 六步骤工作流。</strong> 通过分离“证据盘点、功能范围、冻结基线、隔离重写”与“独立验证”，防止重写代理对测试作弊或在主分支留下未验证的修改。</figcaption></figure>

1. **隔离 Git Worktree（`nanolize/input-<id>`）：** 自动在独立分支 `nanolize/input-<id>` 通过 **git worktree**（Git 提供的多工作目录隔离机制）开一间干净的“练习室”，就算中途放弃或想回头对比，你的主目录与记录都完全不受影响。
2. **静态证据与可选 `codegraph`：** 框架会先盘点 import、入口点、文件大小与依赖关系，并可选配 **`codegraph`**（轻量级静态代码关系图索引）——就像一张室内平面图，让代理不必把每个纸箱打开，也能看懂文件怎么彼此连接。
3. **Capability（功能能力）选择器（`core` vs. `all`，保护 `required`）：** 在 `nanolize` 中，**Capability** 就是从仓库抽出来的一项项用户功能。规划界面让你选择保留 **`core`（核心功能，像清理不常用的空房间）** 或 **`all`（全部功能，像重整同一间厨房、不丢掉任何工具）**，并将不能少的关键契约标记为 **`required`**，免得瘦身时被误删。
4. **冻结基线测试（Frozen Behavior Checks）：** 在改写任何一行代码之前，先记录原版仓库的测试命令与预期结果并上锁为**冻结行为检查**——等于先把考卷与评分标准锁起来，后续重写代理无权修改或放水。
5. **隔离重写上下文：** 重写代理进到的是一间精简的工作室：**不挂载原始测试文件，也不给看 Git 历史记录**，避免它照抄旧架构或背答案硬过关；任何只读借阅（read-only lending）都会清楚记录在运行元数据中。每个目标同时会设置以 **`cl100k_base`**（**`tiktoken`** 内置的标准子词编码）计算的 **50% 建议性 Token 目标**。
6. **独立验证与修复：** 改完之后，由独立的验证阶段拿冻结检查来改考卷；没通过就进入受限修复循环，最后交出清楚的 diff 与精确的 Token 节省报告。

<figure class="mfig"><img src="/images/nanolize/official-capability-planner.avif" alt="NVlabs nanolize 官方 Capability Planner 界面截图，显示 core 与 all 功能选择及 required 锁定" width="960" height="1293" loading="lazy" /><figcaption><strong>Capability Planner 操作界面。</strong> 在冻结基线之前先决定保留 <code>core</code> 或 <code>all</code> 功能，并将 <code>required</code> 关键行为锁定保护。<em>来源：<a href="https://github.com/NVlabs/nanolize" target="_blank" rel="noopener noreferrer">NVlabs/nanolize</a>。</em></figcaption></figure>

> **为什么要把原始测试对重写代理隐藏？** 道理跟考试不能把答案本放桌上是一样的：如果代理看得到精确的测试题目，它可能靠“硬背特例”蒙混过关，却忽略真正该做的事。把“重写者”与“冻结验证者”拆开，才能确认瘦身后的代码真的可靠。

---

## 3. 官方基准测试：Python、多语言与 `llama.cpp`

`NVlabs/nanolize` 官方仓库公布了横跨 **23 个开源仓库**的评测结果，涵盖 Python 与其他 7 种语言生态，合计 **1,318 / 1,318** 项冻结检查全数通过。

### 3.1 九个 Python 仓库（平均 −45.3% Token，715/715 通过）

<figure class="mfig"><img src="/images/nanolize/fig02-python-benchmarks.zh-hans.svg" alt="NVlabs nanolize 九个 Python 仓库 Token 缩减条形图，平均减少 45.3% 且 715/715 冻结检查全数通过" width="880" height="420" loading="lazy" /><figcaption><strong>官方 Python 基准测试（9 个仓库）。</strong> 以 <code>cl100k_base</code> 计算的 Token 缩减幅度落在 <strong>−36.0%</strong>（<code>detectron2</code>）至 <strong>−59.2%</strong>（<code>more-itertools</code>），平均 <strong>−45.3%</strong>，所有冻结检查全数通过（715/715）。</figcaption></figure>

| 仓库名称 | Token 缩减幅度 | 冻结检查 | 备注 |
| :--- | :--- | :--- | :--- |
| **`detectron2`** | **−36.0%**（`576,472` → `368,720`） | 222 / 222 | 套件中规模最大的计算机视觉库 |
| **`bidict`** | **−51.7%** | 53 / 53 | 双向映射数据结构库 |
| **`click`** | **−39.1%** | 102 / 102 | 可组合命令行框架 |
| **`more-itertools`** | **−59.2%** | 10 / 10 | Python 组缩减比例最高 |
| **`packaging`** | **−47.5%** | 123 / 123 | Python 包管理核心工具 |
| **`python-dotenv`** | **−48.2%** | 10 / 10 | `.env` 环境变量解析器 |
| **`requests`** | **−40.1%** | 101 / 101 | 经典 HTTP 客户端 |
| **`tomli`** | **−46.7%** | 17 / 17 | TOML 配置文件解析器 |
| **`tqdm`** | **−39.5%** | 77 / 77 | 进度条库 |
| **9 仓库平均／总计** | **−45.3%** | **715 / 715** | 冻结检查 100% 通过 |

### 3.2 多语言基准与下游代理 Token 节省

除了 Python，官方另外评测了 **7 种编程语言、共 14 个多语言仓库**，报告显示源码 Token 平均减少 **−58.8%**，**603 / 603** 项检查通过——合并 23 个仓库后达到 **1,318 / 1,318** 全数通过。

更贴近日常开发的是：**瘦身完成后，下一个 AI 代理接手这个项目到底省了多少？** 官方在 **`detectron2`** 上的下游代理实测数据如下：

| 下游代理任务（`detectron2`） | Token 节省幅度 |
| :--- | :--- |
| **理解（Understand）**——阅读与追踪代码 | **−36.5%** |
| **修改（Modify）**——规划与编写变更 | **−24.2%** |
| **执行（Execute）**——跑任务与检查 | **−35.1%** |

### 3.3 `ggml-org/llama.cpp` 的统计口径提醒（−94.8%）

当仓库中包含大量未被触动的文件时，单看百分比很容易产生误解。针对 **`ggml-org/llama.cpp`**，官方明确标注 **−94.8%**（`8,820,651` → `462,473` Token）这个数字**不含未修改的文件**，实际文件处理分布为：

- **64 个文件**被重写为 **63 个精简文件**
- **689 个文件**保持原样未修改
- **1,609 个文件**未纳入本次范围
- 验证涵盖 **80 个 C++ 测试文件**，**104 / 104** 项检查全数通过

这样的披露非常诚实：它比较像把**一张最常用的工作台**彻底整理干净，而不是把整间仓库搬空——代表 `nanolize` 在*锁定的目标表面*上达成极高压缩率，而非默默删除了 llama.cpp 95% 的后端代码。

### 3.4 视觉输出一致性：Detectron2 与 Nerfstudio

对于计算机视觉与 3D 渲染项目，光是通过单元测试还不够，最终画面也必须吻合。以下为官方提供的 **Detectron2** 实例分割掩码与 **Nerfstudio**（3D 高斯泼溅与 **NeRF** 神经辐射场渲染框架）并排对比：

<figure class="mfig"><img src="/images/nanolize/detectron2-orig-vs-nano.avif" alt="Detectron2 原版与 nanolize 精简版的实例分割掩码输出并排对比" width="1200" height="660" loading="lazy" /><figcaption><strong>Detectron2 视觉一致性验证。</strong> 源码从 576,472 缩减至 368,720 Token（−36.0%，222/222 检查通过）后，原版（左）与精简版（右）的分割掩码依然高度一致。<em>来源：<a href="https://nvlabs.github.io/nanolize/" target="_blank" rel="noopener noreferrer">NVlabs/nanolize</a>。</em></figcaption></figure>

<figure class="mfig"><img src="/images/nanolize/nerfstudio-orig-vs-nano.avif" alt="Nerfstudio 原版与 nanolize 精简版的 3D 高斯泼溅渲染输出并排对比" width="1200" height="660" loading="lazy" /><figcaption><strong>Nerfstudio 视觉一致性验证。</strong> 代码精简前后的 3D 场景渲染在几何结构与光影表现上保持一致。<em>来源：<a href="https://nvlabs.github.io/nanolize/" target="_blank" rel="noopener noreferrer">NVlabs/nanolize</a>。</em></figcaption></figure>

---

## 4. Product Mode（`product=video`）：用系统追踪与沙箱守护视觉管线

当产出物是一段视频或一张渲染图时，光看文字测试就不够用了。`nanolize` 为此提供 **Product Mode（`product=video`）**——就像把重写过程搬进一间**上锁的测试厨房**，最后端出蛋糕来验收成品，而不是只检查食谱文字：

<figure class="mfig"><img src="/images/nanolize/fig03-modes-comparison.zh-hans.svg" alt="nanolize 标准模式、Product Mode (product=video) 与 Code2Video 多代理框架的三栏对比图" width="880" height="300" loading="lazy" /><figcaption><strong><code>nanolize</code> 的三大运行模式。</strong> 标准模式验证冻结文本测试；Product Mode（<code>product=video</code>）加入 <code>strace</code> 追踪、<code>bubblewrap</code> 隔离与画面比对；Code2Video 则把相同纪律套用到程序化 3D 短片制作。</figcaption></figure>

- **执行追踪（`strace`）：** **`strace`** 是 Linux 上用来记录程序系统调用的工具（开了哪些文件、启动哪些子进程、加载哪些库），就像厨房记录表，帮 `nanolize` 看清楚渲染流程到底动过哪些材料。
- **文件系统隔离（`bubblewrap`／`bwrap`）：** **`bubblewrap`**（命令 `bwrap`）是轻量级非特权 Linux 容器沙箱，也就是那间上锁的测试厨房，确保重写后的脚本无法偷看隐藏的参考帧或未授权文件夹。
- **验收模式：**
  - **`accept=visual`**（默认）：像烘焙师看蛋糕的卖相与外观（视觉感知是否一致），而不是死板要求每个字节一模一样。
  - **`accept=exact`**：像把每一粒面粉都重新秤过——要求像素与输出完全精确一致。
  - **Tolerance（容差）模式**：先跑 **3 次基线渲染**（像先烤三颗试做蛋糕，看烤箱原本的正常波动），再判断这次差异是不是真的出问题。
- **分辨率范围：** **`sizes=one`** 只验证单一目标尺寸以节省时间；**`sizes=all`** 会验证所有声明的输出尺寸。
- **目前不兼容选项：** Product Mode（`product=video`）目前无法与 **`scope=`**、**`carry=`**、**`untested=`**、**`performance=on`** 或 **`pair=on`** 同时使用。

---

## 5. Code2Video：把精简代码当作 3D 电影引擎

`NVlabs/nanolize` 最吸睛的延伸莫过于 **`nano-code2video`**。它不是让扩散模型直接“幻想”视频像素，而是让代理编写程序化的 **Blender 4.5.17 LTS**（**LTS**，长期支持版）Python 脚本，交给 **Cycles CUDA**（Blender 内置、通过 **CUDA** 即 NVIDIA GPU 并行计算平台加速的物理光线追踪渲染器）出图，再由 **FFmpeg**（开源音视频转码工具）合成音画。

为什么这时候需要 `nanolize`？因为复杂 3D 场景的脚本很容易像**把一堆道具全倒在舞台上**，瞬间变成没人看得懂的大杂烩。`nano-code2video` 改用**清楚的分镜脚本与 Blender 蓝图**来管理：每个镜头都要照着 **`shot contract`（镜头契约）**拍——先写明运镜、时序、主体与交付规格——再用 **`lock`（锁定点）**把已经拍好验收的镜头固定起来，避免后面修改时不小心碰歪已经搞定的画面。

在伴随对比页公布的 **23 组 Code2Video 对比**中，精简写法带来了显著节省：

| Code2Video 指标（23 组对比） | 官方报告缩减幅度 |
| :--- | :--- |
| **代码 Token（Code tokens）** | **−51.4%** |
| **会话 Token（Session tokens）** | **−68.7%** |
| **总成本（USD）** | **−53.2%** *（部分数值为估算）* |

### 7 部官方展示短片数据

仓库同时记录了通过 **`nano-code2video/harness/`** 多代理预览版（`v0.1.0`）制作的 7 部完整短片：

| 短片名称 | 片长 | 代理运行次数 | 总 Token | 成本（USD） | GPU 小时 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Apollo 11** | 232 秒 | 14,271 | 23,381M | \$14,660.39 | 500.43 |
| **Rally in the Rain** | 40 秒 | 515 | 6,281M | \$4,518.60 | 731.30 |
| **Space Elevator** | 28 秒 | 1,103 | 1,833M | \$1,211.43 | 39.44 |
| **Nano Interstellar** | 30 秒 | 761 | 1,039M | \$703.72 | 25.40 |
| **The Last Bowl** | 30 秒 | 364 | 1,088M | \$691.30 | 41.18 |
| **Relay Station** | 15 秒 | 172 | 598M | \$376.60 | 22.81 |
| **The Watchmaker** | 15 秒 | 181 | 548M | \$358.44 | 25.08 |

> **成本计算口径说明：** 根据官方备注，上表为**完整制作总量**，且 **GPU 小时包含已分配但空闲等待的集群时间**，并非纯粹的渲染核心计算时间。建议将它视为研究规模的实务预算参考。

---

## 6. 安装、CLI 命令、MCP 与 Agent Skill 集成

`nanolize` 需要 **Python `>=3.11`**，推荐通过 **`uv`**（Astral 打造的 Rust 高速 Python 包管理工具）或 **`pipx`**（将 Python CLI 工具安装在隔离虚拟环境中的工具）进行安装：

```bash
# 使用 uv（推荐）或 pipx 安装核心 CLI
uv tool install "git+https://github.com/NVlabs/nanolize.git"
# 或：
pipx install "git+https://github.com/NVlabs/nanolize.git"

# 检查版本并规划目标仓库
nanolize --version
nanolize plan /path/to/repo

# 停止进行中任务前，务必先用 --dry-run 预览影响范围
nanolize stop --dry-run
```

> **安全提醒：** 把 **`nanolize stop --dry-run`** 当成按下关闭键前的“确认清单”：管理长时间运行的任务时先预览一次，确认将被停掉的 Worktree 或 Slurm／渲染进程都没问题，再执行真正的停止命令。

### 接入 Claude Code、Codex、Antigravity 或 MCP

想在支持 **MCP** 的代理客户端中直接调用 `nanolize`，只需启动 `stdio`（标准输入／输出）服务器：

```bash
nanolize serve
```

MCP 配置文件示例：

```json
{
  "mcpServers": {
    "nanolize": {
      "command": "nanolize",
      "args": ["serve"]
    }
  }
}
```

如果你只想在日常开发中引入精简纪律，也可以直接挂载这两个独立的 **`SKILL.md`**：

- **`nano-coding`：** [`nano-skill/SKILL.md`](https://github.com/NVlabs/nanolize/blob/main/nano-skill/SKILL.md)——让新功能开发保持短小直接。
- **`nano-code2video`：** [`nano-code2video/skill/SKILL.md`](https://github.com/NVlabs/nanolize/blob/main/nano-code2video/skill/SKILL.md)——规范程序化 Blender／Cycles／FFmpeg 场景编写。

<figure class="mfig"><img src="/images/nanolize/official-tutorial-poster.avif" alt="NVlabs nanolize 官方教学视频预览封面，展示 CLI 规划与工作流操作" width="1280" height="720" loading="lazy" /><figcaption><strong>官方教学预览。</strong> 取自 <code>NVlabs/nanolize</code> 官方文档的操作导览画面，示范 CLI 规划、功能锁定与验证瘦身流程。<em>来源：<a href="https://nvlabs.github.io/nanolize/doc" target="_blank" rel="noopener noreferrer">nvlabs.github.io/nanolize/doc</a>。</em></figcaption></figure>

---

## 7. 诚实的限制与落地前该注意的事

值得肯定的是，`LIMITATIONS.md` 与官方文档相当坦白地列出了边界条件：

1. **它是 Harness，不是万灵丹：** 重写质量仍高度取决于背后搭配的 AI 模型。此外，官方 23 个仓库的基准表**未披露确切模型名称与墙钟运行时间（wall-clock runtime）**，接入 **CI**（持续集成）前建议先在自家项目实测。
2. **Product Mode 高度依赖 Linux：** `strace` 追踪与 `bubblewrap`（`bwrap`）隔离锁定 Linux 环境；macOS 或 Windows 开发者需要通过 Linux 容器或 **VM**（虚拟机）使用 `product=video`。
3. **Code2Video 集群门槛：** `nano-code2video` 的 Skill 本身很轻量，但完整的 `nano-code2video/harness/`（`v0.1.0` 预览版）默认环境包含 **Slurm**、**Blender 4.5.17 LTS**、**FFmpeg**，以及最少 **4 张 CUDA GPU**（官方生产示例上限为 **80 张 GPU**）。
4. **看清楚统计范围：** 正如 `llama.cpp` 的例子所示，阅读任何瘦身百分比时都要确认它涵盖“整个仓库”还是“被选中的目标文件”。
5. **50% 只是建议目标：** `cl100k_base` 计算的 50% 目标属于引导而非硬性删除，因此 `detectron2` 落在 −36.0% 而 `more-itertools` 达到 −59.2%。

---

## 总结

`NVlabs/nanolize` 清楚示范了一件事：**在 AI 时代，Harness 工程远比反复叮嘱提示词可靠。** 它把功能选择、冻结基准验证、隔离重写与视觉／产品验收拆成明确阶段，既能替真实仓库稳定瘦身约 **45%–59%**，也能把同样的纪律扩展到程序化 3D 短片制作。如果你的 AI 协作仓库正逐月变得臃肿难读，不妨先从 `nano-skill/SKILL.md` 开始约束新功能，再拿一个隔离 Worktree 搭配冻结检查实测 `nanolize`。

---

<p class="mfig-source-note"><strong>已验证原始来源：</strong>论文：<a href="https://arxiv.org/abs/2612.10354" target="_blank" rel="noopener noreferrer">Nanolize Code with Agents</a> · 仓库：<a href="https://github.com/NVlabs/nanolize" target="_blank" rel="noopener noreferrer">NVlabs/nanolize</a> · 项目主页：<a href="https://nvlabs.github.io/nanolize/" target="_blank" rel="noopener noreferrer">nvlabs.github.io/nanolize</a> · 官方文档：<a href="https://nvlabs.github.io/nanolize/doc" target="_blank" rel="noopener noreferrer">nvlabs.github.io/nanolize/doc</a> · Agent Skill <code>nano-coding</code>：<a href="https://github.com/NVlabs/nanolize/blob/main/nano-skill/SKILL.md" target="_blank" rel="noopener noreferrer">nano-skill/SKILL.md</a> · Agent Skill <code>nano-code2video</code>：<a href="https://github.com/NVlabs/nanolize/blob/main/nano-code2video/skill/SKILL.md" target="_blank" rel="noopener noreferrer">nano-code2video/skill/SKILL.md</a> · 伴随结果组织：<a href="https://github.com/nanolize" target="_blank" rel="noopener noreferrer">github.com/nanolize</a> · Code2Video 对比页：<a href="https://nanolize.github.io/nanolize-code2video-page/" target="_blank" rel="noopener noreferrer">nanolize.github.io/nanolize-code2video-page</a>。</p>
