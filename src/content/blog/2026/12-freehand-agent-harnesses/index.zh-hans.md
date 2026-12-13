---
title: "Freehand 深度解析：当〈苦涩的教训〉来到 AI Agent 外壳（Harness）"
description: "微软亚洲研究院 Freehand（arXiv:2612.02442）深度解析：以 ~0.35K 静态提示前缀、单一 bash 原语与 transcript.json 记忆自我管理取代厚重预设规则，在五大前沿基准测试中实现平均 +5.1 pp 分数提升与 49% 成本下降。"
pubDate: 2026-12-05T11:40:58+01:00
category: "AI Agents & Systems"
tags: ["AI Agents", "Agent Harness", "Freehand", "The Bitter Lesson", "LLM Evaluation", "Microsoft Research"]
keywords: ["Freehand", "Agentic AI", "Agent Harness", "The Bitter Lesson", "微软亚洲研究院", "Context Engineering", "Bash Agent", "AI 工程师", "AI 智能体架构", "LLM 评测"]
cardImage: ./cover.webp
cardImageAlt: "Freehand 技术文章封面，展示 ~0.35K 静态提示前缀、单一 bash 工具与 +5.1 pp / -49% 前沿基准测试收益"
readTime: "11 分钟阅读"
---

过去两年里，LLM 智能体（Agent）的工程重心逐渐从模型本身外溢到了模型之外的那一层——**外壳（Harness）**。无论是多达数千词的行为规范、几十个精心封装的专用工具，还是阈值触发的自动压缩，业界默认了一条直觉：给模型配一套越详尽的“操作手册与脚手架”，它就越稳健。然而，微软亚洲研究院（Microsoft Research Asia）联合西安交通大学、浙江大学与复旦大学研究团队于 2026 年 12 月 1 日发表的论文指出：当底层推理模型跨过前沿能力阈值后，那些曾经防止弱模型失误的预设规则，正在反过来成为拖累前沿模型发挥的**牢笼（Cage）**。

<p class="mfig-source-note"><span class="mfig-source-label">原文出处</span> <a href="https://arxiv.org/abs/2612.02442" target="_blank" rel="noopener noreferrer">Freehand: The Bitter Lesson Comes to Agent Harnesses</a>（arXiv:2612.02442，Zezi Zeng 等著，Microsoft Research AgentOpt 系列）· <a href="https://github.com/microsoft/FreeHand" target="_blank" rel="noopener noreferrer">GitHub 开源仓库 (microsoft/FreeHand)</a> · <a href="https://microsoft.github.io/FreeHand/" target="_blank" rel="noopener noreferrer">官方项目主页</a> · <a href="https://pypi.org/project/freehand-ai/" target="_blank" rel="noopener noreferrer">PyPI (freehand-ai)</a> · <a href="http://www.incompleteideas.net/IncIdeas/BitterLesson.html" target="_blank" rel="noopener noreferrer">Rich Sutton: The Bitter Lesson (2019)</a></p>

## 一、〈苦涩的教训〉重演：从“拐杖”到“牢笼”

2019 年 3 月 13 日，强化学习先驱 Rich Sutton 在经典随笔 *The Bitter Lesson* 中提出一个令无数领域专家感到刺痛的观察：在人工智能的历史上，依靠人类手工注入领域知识与启发式规则的方法，短期内或许有效，但长期来看，能够随着算力扩展的通用方法终将大幅胜出。

Zezi Zeng、Yuke Zhao、Muzhao Tian、Yifan Yang、Qi Dai、Bei Liu、Kai Qiu、Bohan Zhuang、Jihua Zhu 与 Chong Luo 在 Freehand 论文中证明，这一规律如今正精确地重演于 **Agent Harness**——即负责构建上下文、调度模型调用、执行外部动作并回传观测结果的外层控制循环。

研究团队的核心假说简洁而锋利：
- **对较弱 / 低层级模型而言，预设外壳是一根“拐杖（Crutch）”**：它能替模型兜底，防止规划跑偏、工具误用或上下文溢出。
- **对前沿模型（Frontier Models）而言，预设外壳会反转为“牢笼（Cage）”**：固定规则会强行覆盖模型基于实时任务证据做出的更优运行时判断，同时在每一轮对话中持续征收高昂的静态前缀 Token 税。

<figure class="mfig">
  <img src="/images/freehand/readme-header-benchmarks.avif" alt="Freehand 与主流及第一方外壳在五大基准测试上的平均表现对比图" width="1200" height="675" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">图 1 · Freehand 与主流及第一方外壳在五大基准测试上的综合对比</span>
    <span class="mfig-fig-sub">基于 GPT-6-astra 与 Claude Opus 5.5 在 5 个基准测试（共 10 组前沿配置）上的平均值：Freehand 取得最高平均分（63.2%）、最低单任务成本（`$3.23`）以及最快归一化净耗时（31.7 分钟）。</span>
    <span class="mfig-fig-src">图片来源：<a href="https://github.com/microsoft/FreeHand" target="_blank" rel="noopener noreferrer">microsoft/FreeHand 官方仓库</a></span>
  </figcaption>
</figure>

## 二、三轴审计（A1 / A2 / A3）：主流外壳究竟替模型决定了什么？

在模型真正看到用户的任务之前，主流外壳通常会在三个维度（**A1 策略、A2 执行、A3 记忆**）上预先替模型做出大量不可更改的决定。研究团队系统审计了 7 个主流与实验性外壳，结果如下表所示：

| 外壳（Harness） | 静态前缀开销 | A1：代表性策略规则 | A2：默认工具数 | A3：默认上下文管理 |
|---|---:|---|---:|---|
| **Codex CLI** | ~15.1K tokens | 并行批处理、`rg` 搜索、测试规范等（约 3.3K 词提示词） | 23 | 达到 90% 上下文窗口时自动摘要 |
| **Gemini CLI** | ~9.5K tokens | Research -> Strategy -> Execution 与验证（约 3.9K 词提示词；第 30 轮起启用循环检查器） | 16 | 阈值压缩 + 大输出遮罩（>256 KiB） |
| **Claude Code** | ~8.5K tokens | 先读后改（read-before-edit）、工具优先级与周期性 `<system-reminder>` 注入 | 22 | 自动摘要（约 `window - 33K`）+ 输出清理 |
| **DeepSeek Harness** | ~6.5K tokens | 并发子代理、先读后改，以及连续 3/5/8 次相同调用后触发提醒 | 34 | 8,192 字符输出裁剪 + 80% 自动摘要（保留 16% 尾部） |
| **OpenCode** | ~5.2K tokens | 专用工具优先、批量读取、`apply_patch`、验证规则（约 1.5K 词提示词） | 10 | 溢出摘要 + 保留近期尾部 |
| **Pi** | ~1.2K tokens | 显式 `read` / `edit` / `write` 工具调用规则 | 4 | 达到 `window - 16,384` 时自动摘要 |
| **Freehand** | **~0.35K tokens** | **无预设行为规则（仅约 200 词描述性提示词）** | **1 (`bash`)** | **模型端直接进行上下文自我管理（`transcript.json`）** |

<figure class="mfig">
  <img src="/images/freehand/harness-overview.avif" alt="主流外壳与 Freehand 在 A1、A2、A3 三个维度上的架构对比" width="1200" height="416" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">图 2 · 主流外壳与 Freehand 的三轴架构对比</span>
    <span class="mfig-fig-sub">主流外壳在策略（A1）、执行（A2）与记忆（A3）层叠加了厚重的人工先验；Freehand 则只保留宿主层安全边界，将三轴决策权完整交还给模型。</span>
    <span class="mfig-fig-src">图片来源：<a href="https://microsoft.github.io/FreeHand/" target="_blank" rel="noopener noreferrer">Freehand 官方项目主页</a></span>
  </figcaption>
</figure>

## 三、Freehand 的极简设计：一个 Shell、一份记忆、一块仪表盘

Freehand 的核心设计信条只有一句话：

> “给模型一个 Shell、它自己的记忆，以及一块计价仪表盘——剩下的全部交由它自己决定。”

在将容器 / 虚拟机隔离、操作系统权限以及总预算上限等**硬性安全边界**保留在宿主环境层之后，Freehand 只保留了最纯粹的“观察—推理—行动（observe–reason–act）”循环，并将 A1、A2、A3 彻底归还给模型：

1. **A1 — 约 200 词的纯描述性运行时提示（~0.35K 静态前缀）：**
   系统提示词只客观说明循环如何运转、唯一的工具签名、`transcript.json` 的路径与状态页脚的含义，并明确告知模型：*“除此之外没有任何事是替你决定的。你如何推进任务、如何管理上下文，全部由你自己掌控。”* 零行为规则、零固定工作流阶段、零中途 `<system-reminder>` 注入。
2. **A2 — 单一 `bash` 原语与模型自控超时：**
   工具接口只有一个：`bash(command: string, timeout_s?: integer)`，在当前工作目录下通过 `bash -lc` 执行并返回合并的 stdout/stderr 与退出码。默认超时为 `120` 秒，但模型可以根据任务需要自由指定 `1` 到 `86,400` 秒之间的任意时长（例如为大型编译或科学仿真直接设置 `timeout_s: 1800`），彻底告别被迫拆分的轮询死循环。当模型在某轮不调用 `bash` 而直接回复文本时，循环干净终止。
3. **A3 — 可编辑的原生记忆 `transcript.json` 与每轮计量表（Meter）：**
   对话历史以底层模型提供商的**原生 API 消息格式**（OpenAI Responses、Anthropic 或 Chat Completions）保存在 `` `$FREEHAND_SESSION/transcript.json` ``（默认路径为 `/freehand/transcript.json`）。每当第 `t+1` 轮 `bash` 调用结束，Freehand 会检查该文件是否被修改；若 JSON 结构合法，便直接采纳模型编辑后的消息数组（若格式损坏则自动回滚并返回错误提示）。这意味着模型可以自主删减冗余日志、压缩已完成的子任务，甚至将 Base64 编码的截图直接写入原生图像块（`input_image` / `image` / `image_url`），无需任何专用视觉工具即可完成多模态检查。
   同时，每一轮观察结果末尾都会附带一行轻量计量仪表盘：
   `[harness] turn <t> | context <c> tokens | total in <i> (cached <k>) out <o> | $<d> | <m> min elapsed`
   （配置中也保留了移植自 `pi` 的可选自动压缩开关，但**默认关闭**。）

<figure class="mfig">
  <img src="/images/freehand/freehand-loop-diagram.svg" alt="Freehand 单一 bash 原语与 transcript.json 自我管理运行时循环示意图" width="960" height="400" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">图 3 · Freehand 运行时控制循环与记忆自我管理机制</span>
    <span class="mfig-fig-sub">模型通过单一 `bash` 原语在工作区执行任意脚本或读写 `$FREEHAND_SESSION/transcript.json`；外壳在每轮调用后校验并热加载更新后的对话状态，同时回传精确的 Token、缓存命中与费用仪表盘。</span>
    <span class="mfig-fig-src">架构图整理：基于 <a href="https://arxiv.org/abs/2612.02442" target="_blank" rel="noopener noreferrer">Freehand 论文 (§3)</a></span>
  </figcaption>
</figure>

### 交互式对比演示：主流外壳 vs. Freehand

你可以通过下方的交互式模拟器，直观对比传统多工具、重提示外壳与 Freehand 在 A1/A2/A3 架构、前沿 vs. 低层级模型反转以及四大典型案例中的运行轨迹差异：

<div id="freehand-interactive-demo" data-locale="zh-hans"></div>
<script src="/js/freehand-demo.js" defer></script>

## 四、五大前沿基准测试：全面领跑与 49% 成本降幅

研究团队在 **5 个高难度领域**（共 191 轮完整评测，所有前沿模型均开启 `high` 推理强度）上进行了系统评测：
- **Terminal-Bench 4**（63 项任务，5 轮重复）：系统工程与安全攻防
- **Terminal-Bench Science (TB-Science)**（70 项任务，3 轮重复）：科学计算
- **Agents' Last Exam (ALE)**（105 项任务，3 轮重复）：前沿科研与复杂工程
- **OSWorld 2.1**（108 项任务，3 轮重复）：Ubuntu 桌面 GUI 任务（Freehand **仅使用 `bash`**，未接入任何 GUI MCP 服务器）
- **AutomationBench**（600 项任务，2 轮重复）：企业级自动化工作流

### 宏观结果与五路同步对照实验（Lockstep）

- **11 组前沿配置全胜：** 在 GPT-6-astra、Claude Opus 5.5 跨全部 5 个基准测试以及 Gemini 4 Carbon 在 Terminal-Bench 4 的共计 **11 组前沿配置**中，Freehand 在**每一组配置中都同时拿下了最高分与最低单任务成本**。
- **对比第一方官方外壳（Codex、Claude Code、Gemini CLI）：** 平均分数高出 **+5.1 pp**（其中 OSWorld 2.1 Astra 高出 +7.9 pp、TB4 Carbon 高出 +7.6 pp、TB4 Opus 高出 +7.0 pp）；平均单任务成本下降 **49%**（从 `` `$7.34` `` 降至 `` `$3.73` ``，单组降幅区间为 `-30%` 至 `-74%`）。
- **10 组前沿均值（GPT-6-astra 与 Claude Opus 5.5 跨 5 项基准）：**
  - **Freehand：** **63.2%** 分数 | **`` `$3.23` ``** 单任务成本 | **31.7 分钟** 归一化净耗时
  - **Pi：** 59.3% | `` `$4.49` `` | 36.5 分钟
  - **第一方外壳（Codex / Claude Code）：** 58.4% | `` `$6.70` `` | 33.0 分钟
  - **DeepSeek Harness：** 57.4% | `` `$12.76` `` | 35.1 分钟
  - **OpenCode：** 56.8% | `` `$5.16` `` | 32.0 分钟
- **严格控制变量的 5 路同步验证（Lockstep，44 项公共任务、440 次试验、同机器/同 API/同时间窗口）：**
  Freehand 以 **6.25 分钟**（1.00x）跑出 **69.1%** 平均分；而 Pi（7.24 分钟，**1.17x**，59.3%）、Codex / Claude Code（7.18 分钟，**1.22x**，59.3%）、DeepSeek Harness（6.89 分钟，**1.28x**，61.2%）与 OpenCode（8.70 分钟，**1.62x**，68.6%）的耗时分别高出 **17% 至 62%**。

### 11 组前沿配置逐项成绩表（Table 2）

| 基准测试 | 模型 | Freehand（分数 / 成本 / 耗时） | 第一方官方外壳（分数 / 成本 / 耗时） |
|---|---|---:|---:|
| **Terminal-Bench 4**（63 题） | GPT-6-astra | **57.1%** · **`` `$3.12` ``** · 18.7m | Codex 54.6% · `` `$5.88` `` · 19.0m |
| | Claude Opus 5.5 | **61.9%** · **`` `$3.38` ``** · 39.3m | Claude Code 54.9% · `` `$4.91` `` · 43.6m |
| | Gemini 4 Carbon | **57.1%** · **`` `$8.76` ``** · 107.9m | Gemini CLI 49.5% · `` `$13.72` `` · 108.1m |
| **TB-Science**（70 题） | GPT-6-astra | **63.8%** · **`` `$7.71` ``** · 58.9m | Codex 58.1% · `` `$12.99` `` · 35.3m |
| | Claude Opus 5.5 | **55.2%** · **`` `$8.16` ``** · 129.7m | Claude Code 54.3% · `` `$12.86` `` · 132.9m |
| **Agents' Last Exam**（105 题） | GPT-6-astra | **67.5%** · **`` `$1.92` ``** · 14.3m | Codex 63.6% · `` `$4.45` `` · 13.4m |
| | Claude Opus 5.5 | **66.5%** · **`` `$1.16` ``** · 25.6m | Claude Code 62.2% · `` `$2.29` `` · 31.2m |
| **OSWorld 2.1**（108 题） | GPT-6-astra | **76.2%** · **`` `$3.96` ``** · 12.0m | Codex 68.3% · `` `$14.94` `` · 23.2m |
| | Claude Opus 5.5 | **80.1%** · **`` `$2.09` ``** · 15.5m | Claude Code 74.9% · `` `$7.49` `` · 28.2m |
| **AutomationBench**（600 题） | GPT-6-astra | **49.5%** · **`` `$0.56` ``** · 2.0m | Codex 44.8% · `` `$0.89` `` · 2.2m |
| | Claude Opus 5.5 | **54.4%** · **`` `$0.19` ``** · 0.9m | Claude Code 47.9% · `` `$0.27` `` · 1.0m |

## 五、能力反转与可控消融：为什么强弱模型表现截然相反？

为了验证“拐杖变牢笼”的核心假说，研究团队在 Terminal-Bench 4（5 轮重复）上对三款较弱 / 中端模型进行了对照测试，结果出现了**完全相反的反转**：
- **GPT-6 Sol：** Codex **34.9%** vs. Freehand 29.2%（`-5.7 pp`）
- **Claude Sonnet 5.5：** Claude Code **41.6%** vs. Freehand 34.9%（`-6.7 pp`）
- **DeepSeek V4.1 Flash：** DeepSeek Harness **28.9%** vs. Freehand 23.8%（`-5.1 pp`）

值得注意的是，**完全相同的 DeepSeek Harness (`0.2.2rc2`)** 在 DeepSeek V4.1 Flash 上能带来 `+5.1 pp` 的增益，但换到 GPT-6-astra 与 Claude Opus 5.5 上时，却分别落后 Freehand `-6.0 pp` 与 `-4.4 pp`。当模型本身规划与上下文管理能力不足时，详尽的预设流程是救命的拐杖；一旦模型能力越过前沿门槛，同一套规则立刻变成束手束脚的牢笼。

此外，在 GPT-6-astra 上进行的**可控消融实验**进一步拆解了 Freehand 收益的来源：
1. **移除记忆自我管理（`w/o Self-Management`，改回 90% 自动摘要）：** 准确率几乎不变（ALE 67.7% vs. 67.5%；TB4 56.8% vs. 57.1%），但单任务成本在 ALE 上飙升 **+19%**（`` `$2.28` `` vs. `` `$1.92` ``），在 TB4 上上升 **+7%**（`` `$3.35` `` vs. `` `$3.12` ``）。
2. **将 Codex 的提示词与专用工具装回 Freehand 循环（`+Codex Prompt+Tools`）：** 准确率立即滑坡——ALE 下降 **-3.8 pp**（67.5% -> 63.7%）且成本暴增 **+68%**（`` `$1.92` `` -> `` `$3.23` ``）；TB4 下降 **-2.5 pp**（57.1% -> 54.6%）且成本上升 **+53%**（`` `$3.12` `` -> `` `$4.78` ``）。
3. **对比固定超时的纯 Bash 外壳（`mini-swe-agent` v2.4.6，6 步检查清单 + 硬编码 30 秒超时）：** 在 TB4 上落后 Freehand **-3.5 pp**（53.7% vs. 57.1%），成本高出 **+35%**（`` `$4.21` `` vs. `` `$3.12` ``），根本原因在于 30 秒硬超时打断了 **60%（38/63）** 的 TB4 任务。

## 六、四大典型案例：看清“预设外壳”是如何制造摩擦的

论文从真实执行轨迹中挑选了四个极具代表性的案例，直观揭示了过度设计的外壳在运行期引发的四类典型故障：

### 1. GUI 批处理（OSWorld 2.1 任务 065：铁路订票）
在需要多步界面点击与表单填写的桌面任务中，Codex 受限于 20 多个细粒度 GUI 工具，被迫以“点击/按键 -> 截图 -> 看图”的碎片化节奏运行（每 3 个动作就要消耗 9 次调用），总计执行 **430 次调用**、耗时 **76 分钟**、消耗 **50.7M tokens**（`` `$57.45` ``），最终仍以失败告终。反观 Freehand，模型直接在 `bash` 中编写 Python / `pyautogui` 批处理脚本（单次调用最多串联 14 个动作，同时清理历史过期截图），仅用 **139 次调用**、**21 分钟**、**2.86M tokens**（**`` `$9.95` ``**）便成功完成订票。

<figure class="mfig">
  <img src="/images/freehand/case-gui.avif" alt="OSWorld 2.1 任务 065 铁路订票轨迹对比：Codex 430 次调用失败 vs. Freehand 139 次 bash 调用成功" width="1200" height="270" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">图 4 · OSWorld 2.1 案例：模型自写脚本批处理取代碎片化 GUI 工具</span>
    <span class="mfig-fig-sub">Codex 使用 20+ 专用 GUI 工具耗时 76 分钟、花费 `$57.45` 仍失败；Freehand 在 bash 中批处理 316 个 GUI 动作并清理旧截图，21 分钟、`$9.95` 通过任务。</span>
    <span class="mfig-fig-src">图片来源：<a href="https://microsoft.github.io/FreeHand/" target="_blank" rel="noopener noreferrer">Freehand 官方项目主页</a></span>
  </figcaption>
</figure>

### 2. 大体积 PDF 解析（ALE `sec_10k_financial_parsing`）
当任务涉及一份 78 页的财报 PDF 时，OpenCode 的预设 `read` 工具在第 3 轮就将整份 PDF（**+138K tokens**）完整塞入上下文，并在随后的每一轮对话中反复重传（44 次调用，上下文膨胀至 260K，总计 **9.09M tokens**，`` `$13.09` ``）。Freehand 则在磁盘上先用 `pdftotext` 将 PDF 转为纯文本，再用 `grep` 精准提取匹配行，仅用 **27 次调用**、峰值上下文 73K、**1.16M tokens**（**`` `$2.66` ``**）就拿到了几乎一致的评测得分（0.915 vs. 0.914）。

<figure class="mfig">
  <img src="/images/freehand/case-pdf.avif" alt="ALE sec_10k_financial_parsing 上下文体积轨迹对比" width="1200" height="301" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">图 5 · ALE 案例：磁盘流式过滤 vs. 全量 PDF 塞入上下文</span>
    <span class="mfig-fig-sub">OpenCode 的 `read` 工具在第 3 轮引入 +138K tokens 并持续重传；Freehand 通过 `pdftotext` 与 `grep` 将总 Token 消耗压低近 8 倍。</span>
    <span class="mfig-fig-src">图片来源：<a href="https://microsoft.github.io/FreeHand/" target="_blank" rel="noopener noreferrer">Freehand 官方项目主页</a></span>
  </figcaption>
</figure>

### 3. 硬编码超时引发的轮询死循环（TB4 `ctr-optimization`）
`mini-swe-agent` 虽然同样只用 `bash`，但它写死了 **30 秒命令超时**。面对需要长时间运行的优化求解任务，模型被迫在 403 次调用里插入了 **334 次 `sleep 29s` + 进度检查**的无效轮询（消耗 **60.32M tokens**，`` `$70.77` ``）。而 Freehand 允许模型自己将 `timeout_s` 设为 24 分钟，一次调用等待计算完成，总共仅 **42 次调用**（**0.72M tokens**，**`` `$2.28` ``**）即告收敛。

<figure class="mfig">
  <img src="/images/freehand/case-timeout.avif" alt="Terminal-Bench 4 ctr-optimization 超时轮询对比" width="1200" height="211" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">图 6 · Terminal-Bench 4 案例：模型自控 `timeout_s` 消除 334 次轮询</span>
    <span class="mfig-fig-sub">硬编码 30 秒超时迫使模型陷入 334 轮 `sleep 29s` 轮询；Freehand 允许按需设置 24 分钟超时，费用从 `$70.77` 降至 `$2.28`。</span>
    <span class="mfig-fig-src">图片来源：<a href="https://microsoft.github.io/FreeHand/" target="_blank" rel="noopener noreferrer">Freehand 官方项目主页</a></span>
  </figcaption>
</figure>

### 4. 提示词诱发的虚假拒答（ALE `zdock`）
最具警醒意义的发现来自单变量可控消融：在完全不改变代码与工具的前提下，仅仅把 Codex 那套 **3,000+ 词的系统提示词**（其中**不包含任何生物安全条款**）替换进 Freehand，模型在一个完全无害的蛋白质结构 `1HVR` 分子对接打分任务上，竟然在 **10/10 次运行中全部于第 1 轮发生虚假拒答**；而未修改的 Freehand（约 200 词提示词）则在 **10/10 次运行中全部于 5 次调用内顺利通过**。厚重的静态指令在长上下文交互中会隐蔽地扭曲模型的安全边界判断。

<figure class="mfig">
  <img src="/images/freehand/case-refusal.avif" alt="ALE zdock 提示词单变量消融：Codex 提示词诱发 10/10 虚假拒答" width="1200" height="172" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">图 7 · ALE 案例：长系统提示词诱发第 1 轮虚假拒答</span>
    <span class="mfig-fig-sub">单变量替换实验显示，仅引入 Codex 的 3,000+ 词系统提示词就会导致无害的 PDB `1HVR` 对接任务出现 10/10 虚假拒答。</span>
    <span class="mfig-fig-src">图片来源：<a href="https://microsoft.github.io/FreeHand/" target="_blank" rel="noopener noreferrer">Freehand 官方项目主页</a></span>
  </figcaption>
</figure>

## 七、工程启示：如何设计面向前沿模型的新一代 Harness

Freehand 并非否定一切工程约束——它恰恰清晰地划定了**宿主层**与**模型层**的职责边界：
- **把“安全”留在宿主与环境层：** 容器/沙箱隔离、文件系统与网络权限、硬性预算上限与审计日志，应当由确定性的基础设施保障，而不是靠几千词的祈使句提示词去“劝说”模型。
- **把“策略、工具编排与记忆管理”还给模型：** 前沿模型已经具备自己写脚本批处理 GUI、用 Unix 管道过滤大文件、动态估算任务超时以及主动修剪对话上下文的能力。

当底层模型每隔几个月就跨越一次能力台阶时，最昂贵的技术债往往不是缺少某一个精巧的提示词技巧，而是忘记拆除那些曾经用来扶助弱模型的“拐杖”。

<p class="mfig-source-note"><span class="mfig-source-label">规范原始链接汇总</span> <a href="https://arxiv.org/abs/2612.02442" target="_blank" rel="noopener noreferrer">arXiv:2612.02442 论文摘要</a> · <a href="https://arxiv.org/html/2612.02442v1" target="_blank" rel="noopener noreferrer">arXiv HTML 全文</a> · <a href="https://arxiv.org/pdf/2612.02442" target="_blank" rel="noopener noreferrer">arXiv PDF 下载</a> · <a href="https://github.com/microsoft/FreeHand" target="_blank" rel="noopener noreferrer">GitHub (microsoft/FreeHand)</a> · <a href="https://microsoft.github.io/FreeHand/" target="_blank" rel="noopener noreferrer">Freehand 项目主页</a> · <a href="https://pypi.org/project/freehand-ai/" target="_blank" rel="noopener noreferrer">PyPI (freehand-ai)</a> · <a href="https://microsoft.github.io/SkillOpt/agentopt/" target="_blank" rel="noopener noreferrer">Microsoft Research AgentOpt 系列</a> · <a href="http://www.incompleteideas.net/IncIdeas/BitterLesson.html" target="_blank" rel="noopener noreferrer">Rich Sutton: The Bitter Lesson (2019)</a></p>
