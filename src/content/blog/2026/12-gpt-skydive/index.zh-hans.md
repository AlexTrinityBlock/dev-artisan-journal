---
title: "OpenAI Skydive 与 GPT-6.1 Terra 解析：26 倍速桌面操控、连续视音频流与双层安全监控架构"
description: "OpenAI 在 macOS 26+ 推出由 GPT-6.1 Terra 驱动的 Skydive，以连续桌面视频与音频 Token 流取代传统截图循环，实现 17 倍至 26 倍动作响应提速、OSWorld 2.1 任务耗时缩减至约 2 分钟，并引入双层同步安全监控。"
pubDate: 2026-12-17T01:10:00+08:00
category: "AI"
tags: ["OpenAI", "Skydive", "GPT-6.1 Terra", "Computer Use", "AI Agents", "AI 安全", "macOS"]
keywords: ["OpenAI Skydive", "GPT-6.1 Terra", "ChatGPT Skydive macOS", "连续视频流", "音频 Token 流", "截图循环瓶颈", "OSWorld 2.1 基准测试", "双层安全防护", "推理监控器", "第一层探针", "Preparedness Framework", "ExploitBench", "模型安全对等性", "Codex 环境", "Pro 500 Fastest", "macOS 26"]
featured: false
author: "Alex.Hsiao"
readTime: "11 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "OpenAI Skydive 与 GPT-6.1 Terra 驱动 macOS 实时电脑操控的技术封面图"
---

# OpenAI Skydive 与 GPT-6.1 Terra 解析：26 倍速桌面操控、连续视音频流与双层安全监控架构

<figure class="mfig">
  <img src="/images/gpt-skydive/fig01-skydive-filmstrip.avif" alt="OpenAI 官方架构对比图，上方为传统 Computer Use 逐帧请求截图、等待上传、执行单一动作并再次截图的循环，下方为 Skydive 连续实时视频、实时音频与重叠执行的模型动作流" width="1400" height="843" loading="eager" />
  <figcaption>图 1 — OpenAI 官方于 <em>Meet Skydive</em> 发布的架构对比：传统回合制截图轮询 vs. Skydive 的连续实时视频与音频 Token 流。来源：<a href="https://openai.com/index/meet-skydive/" target="_blank" rel="noopener noreferrer">Meet Skydive: Use your computer at the speed of thought</a>。</figcaption>
</figure>

2026 年 12 月 14 日，OpenAI 正式推出集成于 **macOS（`macOS 26+`）** ChatGPT 桌面应用中的实时 **Computer Use（电脑操控）**界面——**Skydive**，底层由 **GPT-6.1 Terra** 驱动（Windows 版本预计于后续推出）。过去的桌面 AI 智能体必须不断“暂停 → 截取静态截图 → 等待视觉编码 → 执行单次点击 → 再次截图”；Skydive 则将**连续实时桌面视频流**与**直接音频 Token 流**同步送入模型。相较既有 ChatGPT 电脑操控模式，Skydive 在默认（Default）档位下动作响应速度快了 **17 倍**，在极速（Fastest）档位更达到 **26 倍**，将 **OSWorld 2.1** 基准测试的平均任务完成时间从 **11 分钟**大幅压缩至**约 2 分钟**，并为此彻底重构了同步**双层安全监控架构**。

<p class="mfig-source-note"><span class="mfig-source-label">原文与一手来源</span> <a href="https://openai.com/index/meet-skydive/" target="_blank" rel="noopener noreferrer">Meet Skydive: Use your computer at the speed of thought</a> · <a href="https://deploymentsafety.openai.com/gpt-6-1-terra/skydive" target="_blank" rel="noopener noreferrer">Addendum to GPT-6 Astra System Card: GPT-6.1 Terra (Section 10: Skydive)</a> · <a href="https://openai.com/index/introducing-gpt-6-1-terra/" target="_blank" rel="noopener noreferrer">Introducing GPT-6.1 Terra</a> · <a href="https://learn.chatgpt.com/docs/features/skydive" target="_blank" rel="noopener noreferrer">ChatGPT Learn Docs: Skydive</a> · <a href="https://help.openai.com/en/articles/20001745-using-skydive-on-your-mac" target="_blank" rel="noopener noreferrer">OpenAI Help Center: Using Skydive on your Mac</a> · <a href="https://osworld-v2.xlang.ai/" target="_blank" rel="noopener noreferrer">OSWorld 2.1 Benchmark</a></p>

---

## 1. 白话入门与核心术语速查表

在深入流式管线、基准测试数据、订阅额度与 **System Card**（OpenAI 官方发布的系统安全与能力评估报告）安全评估之前，先用白话厘清本文涉及的所有技术名词与缩写：

| 术语 / 缩写 | 白话解释 |
| :--- | :--- |
| **GPT-6.1 Terra** | OpenAI 主打高效率、高吞吐专业工作与视觉推理的前沿模型家族，专为低延迟桌面 **Computer Use** 进行优化。 |
| **Computer Use（电脑操控）** | 让 AI 模型直接看懂图形化桌面（窗口、按钮、输入框），并通过鼠标点击、滚动与键盘快捷键操作电脑的能力。 |
| **Screenshot Loop（截图循环）** | 传统智能体采用的“停顿等待”模式：截取一张静态屏幕截图、上传服务器推理、执行一个动作，再拍下一张截图，累积极高的往返延迟。 |
| **Live Video / Audio Token Streaming（实时视频与音频 Token 流）** | 将压缩后的桌面连续视频画面与系统／麦克风音频直接转为模型 Token 实时输入，使模型能无缝观察动画变化、UI 状态与用户的口头修正。 |
| **On-screen Overlay（屏幕叠加标注）** | 直接绘制在 macOS 屏幕最上层的半透明高亮、箭头或视觉指引，让 Skydive 能用“画重点”的方式教导用户操作不熟悉的软件。 |
| **macOS 26** | 支持 Skydive 原生屏幕截取、音频流与辅助功能控制挂钩所需的最低苹果桌面操作系统版本（`macOS 26+`）。 |
| **OSWorld 2.1** | 一项开放的学术基准测试，在真实操作系统环境中评估 AI 智能体跨应用程序（电子表格、浏览器、终端、文件管理器）完成多步骤任务的能力。 |
| **Preparedness Framework（准备度框架）** | OpenAI 的正式风险治理协议，用于在模型部署前将前沿能力按网络安全、生物与化学等领域划分为不同风险等级（如 **High 高风险** 或 **Critical 极高风险**）。 |
| **Two-Tier Safeguards / Reasoning Monitor（双层安全防护／推理监控器）** | 两阶段同步安全架构：第一层轻量**探针（Probes）**实时扫描实时视音频流与内部激活值，一旦标记异常，立即同步升级至第二层**推理监控器**判定是否拦截动作。 |
| **Recall（召回率）** | 在安全监测中，代表“所有真实存在的风险案例里，监控系统成功抓出的比例”；召回率越高，代表漏网之鱼越少。 |
| **ExploitBench** | 用于大规模自动化对抗测试的安全基准，专门检验模型与安全监控器面对漏洞挖掘与攻击链时的鲁棒性。 |
| **Jailbreak（越狱攻击）** | 刻意设计的提示词、视觉注入或跨步骤诱导序列，企图诱使 AI 智能体绕过安全限制。 |
| **Red Teaming（红队演练）** | 由人类安全专家主动模拟攻击者，通过实战测试试图突破、劫持或滥用系统，以在发布前后找出潜在漏洞。 |
| **A100-equivalent GPU-hours（A100 等效 GPU 小时）** | 将评估所耗费的总算力标准化为“单张 NVIDIA A100 数据中心 GPU 运行一小时”的计量单位。 |
| **Codex** | OpenAI 的智能体软件工程与编程开发环境，在 **Model Safety Parity（模型安全对等性）**评估中作为基准，验证桌面操控环境不会削弱模型既有的安全防线。 |
| **API（应用程序接口）** | 供开发者通过代码调用模型的接口；Skydive 目前是以 ChatGPT macOS 桌面应用内置功能的形式推出，而非独立的原始 API 端点。 |
| **EEA（欧洲经济区）** | 欧盟成员国加上冰岛、列支敦士登与挪威（首发地区说明中与英国、瑞士并列为 Pro 方案暂缓开放区域）。 |

---

## 2. Skydive 工作原理：如何从“截图循环”进化为连续流式传输

传统 AI 电脑操控智能体受限于结构性的**离散回合制轮询（Discrete Turn-Based Polling）**瓶颈：每点击一次鼠标，就必须重新截图、编码、等待模型输出单一坐标指令、执行点击，再拍一次截图确认结果。即使单次推理不慢，只要任务需要 30 到 60 个步骤，整个流程就会拖成 11 分钟的漫长等待。

<figure class="mfig">
  <img src="/images/gpt-skydive/fig04-streaming-vs-screenshot-loop.zh-hans.svg" alt="黑白极简架构对比图，比较传统截图循环 Computer Use（OSWorld 2.1 平均耗时约 11 分钟，1x 基准）与 OpenAI Skydive 连续视频与音频 Token 流（OSWorld 2.1 平均耗时约 2 分钟，动作提速 17 倍至 26 倍）" width="880" height="440" loading="lazy" />
  <figcaption>图 2 — 传统“停顿等待式截图轮询”与 GPT-6.1 Terra“连续视音频 Token 流＋双层同步安全闸门”之架构对比。</figcaption>
</figure>

Skydive 用统一的感知—行动流取代了这套轮询循环：

- **连续实时视频与直接音频 Token 流：** ChatGPT macOS 桌面版会将桌面实时视频与音频 Token 持续流式传输给 **GPT-6.1 Terra**，让模型能实时看见加载转圈、滚动惯性与界面状态变化，并在过程中直接听见用户的语音修正。
- **语音、打字与快速启动（`Command + D`）：** 用户可从 ChatGPT 侧边栏入口或 macOS Dock 图标启动 Skydive，并通过自然语音或按下 `Command + D` 输入文字下达指令。
- **屏幕叠加标注（On-screen Overlays）：** Skydive 不一定非得亲自接管鼠标；当你想学习陌生软件时，它可以直接在屏幕上绘制图形与标注，指出应该点击哪个按钮或菜单。
- **实时转向与人类最高优先级：** 操作权永远在用户手中。你的实体鼠标与键盘输入**永远优先于智能体**；你可以在任务执行中直接开口纠正方向、按下 `Control + Space` 实时介入或暂停，或在 1 秒内连按两下 `Esc` 立即终止会话。遇到发送消息或永久删除文件等敏感动作时，Skydive 也会自动暂停等待人类确认。

<figure class="mfig">
  <img src="/images/gpt-skydive/fig02-chatgpt-entry-point.avif" alt="ChatGPT macOS 桌面应用程序侧边栏画面，显示 OpenAI 标志旁的 Open Skydive 悬浮启动按钮" width="1400" height="788" loading="lazy" />
  <figcaption>图 3 — 从 ChatGPT macOS 桌面版侧边栏入口直接开启 Skydive。来源：<a href="https://learn.chatgpt.com/docs/features/skydive" target="_blank" rel="noopener noreferrer">ChatGPT Learn Docs: Skydive</a>。</figcaption>
</figure>

<figure class="mfig">
  <img src="/images/gpt-skydive/fig03-macos-dock-hover.avif" alt="macOS Dock 工具栏画面，显示位于 ChatGPT 与计算器之间的 Skydive 专属应用程序图标" width="1400" height="788" loading="lazy" />
  <figcaption>图 4 — 位于 macOS Dock 上的 Skydive 专属图标，方便与 ChatGPT 并排快速唤起。来源：<a href="https://help.openai.com/en/articles/20001745-using-skydive-on-your-mac" target="_blank" rel="noopener noreferrer">OpenAI Help Center: Using Skydive on your Mac</a>。</figcaption>
</figure>

---

## 3. 性能与基准测试：17×–26× 动作提速与 OSWorld 2.1

OpenAI 在官方公告中强调“超过 10 倍速（over 10× faster）”的电脑操控体验，背后由单步动作响应速度与 **OSWorld 2.1** 端到端任务表现两组实测支撑：

| 指标 / 基准测试 | 既有 ChatGPT Computer Use | Skydive（Default 默认档位） | Skydive（Fastest 极速档位） | 人类基准 |
| :--- | :--- | :--- | :--- | :--- |
| **动作响应速度** | 1× 基准（`GPT-6.1 Terra` Fast 循环） | **17× 提速** | **26× 提速** | — |
| **OSWorld 2.1 平均完成时间** | **11 分钟** | **约 2 分钟**（**>5× 提速**） | — | **1.6 小时**（中位数） |
| **OSWorld 2.1 任务准确率** | 基准线 | **与既有模式相近** | — | — |

理解“动作响应 17×–26× 提速”与“整段任务 >5× 提速”之间的差异至关重要：通过消除截图等待与回合往返，模型的决策延迟缩减了一个数量级以上；但端到端墙上时钟时间（约 2 分钟 vs. 11 分钟）仍包含应用程序本身的启动加载、网络请求与系统动画，这些物理耗时无法靠模型推理加速来省去。

---

## 4. 订阅方案、每周额度与首发地区限制

Skydive 与 **ChatGPT Work** 及 **Codex** 共用每周使用额度。需要特别注意的是，只要处于启用状态，**后台聆听（Background Listening）也会计入每周额度**，因此暂时不用时应养成暂停或关闭会话的习惯。

| 方案等级 | 每周 Skydive 可用额度 | 支持速度档位 | 首发开放地区 |
| :--- | :--- | :--- | :--- |
| **Plus** | 不包含（Excluded） | — | — |
| **Business Standard** | 不包含（Excluded） | — | — |
| **Pro 100** | **每周 5 小时** | Default | 支持地区（首发不含 EEA、英国、瑞士） |
| **Pro 200** | **每周 10 小时** | Default | 支持地区（首发不含 EEA、英国、瑞士） |
| **Pro 500** | **每周 25 小时**（Default）/ **每周 2.7 小时**（Fastest） | Default ＋ **Fastest**（Pro 500 独享） | 支持地区（首发不含 EEA、英国、瑞士） |
| **Business Premium** | **每周 5 小时** | Default | **全球开放**（含 EEA、英国与瑞士） |

---

## 5. 隐私保障、准备度分级与双层安全监控（System Card 第 10 节）

由于 Skydive 以过去 **17×–26×** 的动作速率持续接收桌面视频与麦克风音频，OpenAI 在《*GPT-6 Astra System Card 增补文件：GPT-6.1 Terra*》第 10 节（*Section 10: Skydive*）中专门披露了其隐私与安全防护设计。

### 数据留存与隐私原则

- **默认不留存原始音视频：** OpenAI 明确指出，Skydive **不会存储或留存**原始屏幕截图、桌面视频流或麦克风音频。
- **安全警示例外：** 仅当自动化安全检查标记出潜在风险时，系统才会保留相关音视频证据；一般正常使用下，仅保留**逐字稿、文字摘要与动作日志（Action Log）**。

### Preparedness Framework 分级与双层同步防线

在 OpenAI 的 **Preparedness Framework** 下，**GPT-6.1 Terra** 在**网络安全（Cybersecurity）**领域被评为 **Critical（极高风险）**，在**生物与化学（Biological & Chemical）**领域被评为 **High（高风险）**。传统的离线审查或慢速推理监控无法跟上实时视音频流，因此 OpenAI 打造了**双层同步安全监控架构**：

1. **第一层实时探针（First-Tier Probes）：** 轻量级、极低延迟的探针直接监看模型激活值与实时流媒体，瞬间拦截可疑轨迹。
   - **Misalignment（目标错位）探针召回率：** **82.1%**（基准线为 80.7%）。
   - **Biological（生物风险）探针召回率：** **90.3%**。
2. **第二层推理监控器（Second-Tier Reasoning Monitor）：** 任何被第一层标记的行为，会同步升级给更深层、但经低延迟优化的推理监控器进行意图判断，在动作真正落实到用户 Mac 之前完成阻断。
   - **Misalignment 推理监控器召回率：** **99.6%**（高于前代的 99.5%）。
   - **Biological 推理监控器召回率：** **95.3%**（大幅高于前代的 80.0%）。
   - **Cybersecurity 推理监控器召回率：** **90.3%**（大幅高于前代的 77.3%）。

### 模型安全对等性、ExploitBench 与人类红队演练

- **Model Safety Parity（相较 Codex 的模型安全对等性）：** OpenAI 测试了将 `GPT-6.1 Terra` 放入实时 macOS 桌面操控环境后，其安全遵从度是否会低于编程开发环境（**Codex**）。评估结果证实具备**模型安全对等性**，在各类危害防御与安全指令遵循测试中维持约 98%–100% 的对等水准。
- **ExploitBench 自动化鲁棒性测试：** OpenAI 投入约 **130,000 A100 等效 GPU 小时**，针对 **4,598 个候选越狱攻击（Candidate Jailbreaks）**进行自动化压力测试，强化流式监控器对提示注入与多步骤漏洞利用链的防御。
- **人类红队演练（Human Red Teaming）：** 由 **18 位红队研究员**投入约 **400 小时**实测 Skydive 的 macOS 实时执行环境，共回报 **31 项发现**。在修复与缓解措施落地后，团队针对其中 **24 项进行复测**：**16/24 未再重现**、**2/24 部分重现**、**6/24 仍可重现**——既展现了双层同步架构的拦截成效，也反映实时桌面智能体安全防护仍须持续迭代。

---

## 6. 给开发者与进阶用户的核心启示

1. **流式架构正在取代截图轮询：** 从“拍一张照动一下”转向连续视音频 Token 流，才是让图形用户界面（GUI）智能体同时取得 **17×–26×** 响应速度与自然语音实时介入能力的关键。
2. **安全监控必须与执行速度同频：** 高速电脑操控无法依赖事后审计；将高吞吐的**第一层探针**（82.1%–90.3% 召回率）与同步**第二层推理监控器**（90.3%–99.6% 召回率）串接，是实时智能体安全的标准蓝图。
3. **人机协作的刹车机制决定可用性：** 实体键鼠永远优先、`Control + Space`、`Esc` 连按两下以及危险操作自动暂停，让高速桌面自动化真正能安心融入日常 macOS 工作流。

<p class="mfig-source-note"><span class="mfig-source-label">权威一手来源总览</span> <a href="https://openai.com/index/meet-skydive/" target="_blank" rel="noopener noreferrer">Meet Skydive: Use your computer at the speed of thought</a> · <a href="https://deploymentsafety.openai.com/gpt-6-1-terra/skydive" target="_blank" rel="noopener noreferrer">Addendum to GPT-6 Astra System Card: GPT-6.1 Terra (Section 10: Skydive)</a> · <a href="https://openai.com/index/introducing-gpt-6-1-terra/" target="_blank" rel="noopener noreferrer">Introducing GPT-6.1 Terra</a> · <a href="https://learn.chatgpt.com/docs/features/skydive" target="_blank" rel="noopener noreferrer">ChatGPT Learn Docs: Skydive</a> · <a href="https://help.openai.com/en/articles/20001745-using-skydive-on-your-mac" target="_blank" rel="noopener noreferrer">OpenAI Help Center: Using Skydive on your Mac</a> · <a href="https://osworld-v2.xlang.ai/" target="_blank" rel="noopener noreferrer">OSWorld 2.1 Benchmark</a></p>
