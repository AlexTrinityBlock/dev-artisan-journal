---
title: "Freefall 深度解析：v0.3.0 语音驱动屏幕代理架构、六时钟延迟遥测与基准测试"
description: "深入剖析 Freefall v0.3.0 的核心工程架构：“单一大脑、各操作系统单一客户端”设计、变更门控屏幕流、本地端 VAD/STT、~1 ms 即时指令、逐行流式规划器、类型化决策模型、六时钟延迟遥测、安全门控，以及对比 OpenAI Skydive 与 HeyClicky 的官方基准测试。"
pubDate: 2026-12-18
category: "AI"
tags: ["Freefall", "语音代理", "屏幕代理", "Computer Use", "MCP", "本地语音识别", "macOS", "开源项目"]
keywords: ["Freefall", "Freefall v0.3.0", "walidboulanouar/freefall", "Voice Screen Agent", "Computer Use Agent", "VAD", "STT", "ONNX", "whisper.cpp", "Parakeet", "Dexter-1", "MCP", "Model Context Protocol", "Typed Decision Model", "gpt-6-luna", "OpenAI Skydive", "HeyClicky", "Six Clocks", "Accessibility API", "SwiftUI"]
featured: false
author: "Alex.Hsiao"
readTime: "16 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "Freefall v0.3.0 深度解析文章封面，呈现语音驱动屏幕代理架构、实时流式规划器与六时钟延迟遥测"
---

多数桌面自动化代理（Computer Use Agent）给人的体感仍像在看批处理脚本思考：你说出或输入指令后，得等上好几秒让**大型语言模型（Large Language Model，简称 `LLM`）**生成完整响应，再等待截图往返传输，最后祈祷鼠标点击时窗口位置还没跑掉。由 Walid Boulanouar 创建、采用**麻省理工学院宽松开源许可证（Massachusetts Institute of Technology，简称 `MIT`）**、在 GitHub 拥有超过 **25.5k 颗星**的 **Freefall**（`walidboulanouar/freefall`），选择将桌面自动化当成实时系统工程问题来解，而非回合制对话循环。于 2026 年 12 月 17 日发布的 **Freefall `v0.3.0`**，结合**命令行界面（Command-Line Interface，简称 `CLI`）**、Python 大脑与原生操作系统客户端，让语音与屏幕画面变更持续流式输入，并在规划器输出每一行指令的瞬间立即执行。

<p class="mfig-source-note"><strong>原始资料来源：</strong> <a href="https://github.com/walidboulanouar/freefall" target="_blank" rel="noopener noreferrer">walidboulanouar/freefall (GitHub Repository)</a> · <a href="https://github.com/walidboulanouar/freefall/releases/tag/v0.3.0" target="_blank" rel="noopener noreferrer">Freefall v0.3.0 Release Notes</a> · <a href="https://freefall.run/" target="_blank" rel="noopener noreferrer">Freefall Official Website</a> · <a href="https://github.com/walidboulanouar/freefall/blob/main/BENCHMARKS.md" target="_blank" rel="noopener noreferrer">Freefall Official Benchmarks (BENCHMARKS.md)</a></p>

Freefall 不会将你绑定在单一云端供应商或每月 100 美元的订阅方案上，你可以自由接入任何模型——OpenAI、Anthropic、Gemini、OpenRouter 或本地推理——同时将画面捕获、语音识别、安全门控与**辅助功能接口（Accessibility API，简称 `AX`）**/输入注入完全留在你的本机设备执行。

<figure class="mfig-frame"><img src="/images/freefall-voice-screen-agent/freefall-how-it-works.avif" alt="Freefall 官方架构图，展示变更门控屏幕流与实时语音转录如何送入规划器模型、快速决策模型、安全门控与执行器" width="1200" height="675" loading="eager" /><figcaption>FIG 01 // Freefall 流式架构：变更门控的屏幕帧与实时语音转录送入规划器与快速决策模型（736 ms 对比 2,619 ms），经安全门控验证后再由操作系统执行器操作。来源：Freefall 官方网站。</figcaption></figure>

---

## 1. 缘起、定位与“单一大脑、各操作系统单一客户端”架构

Freefall 建立在一条严格的架构边界之上：**“One Brain, One Client per OS（单一大脑、各操作系统单一客户端）”**。所有与平台无关的核心智能——语音流水线编排、模型路由、类型化决策门控、流式动作解析、安全策略与回放遥测——全数集中于单一 Python 大脑（`src/freefall/`，需 **Python >= 3.11**）。每个操作系统则提供轻量原生客户端，专责屏幕捕获、麦克风收音、光标覆盖层与系统级输入注入，并通过共享且版本化的契约文件（`protocol/freefall-protocol.v1.json`）通信。

| 层级 | 实现技术 | 核心职责与关键组件 |
|---|---|---|
| **共享大脑** | `src/freefall/`（Python >= 3.11） | **语音活动检测（Voice Activity Detection，简称 `VAD`）**、本地**语音转文本（Speech-to-Text，简称 `STT`）**、~1 ms 即时指令、流式规划器、类型化决策模型、安全门控、**模型上下文协议（Model Context Protocol，简称 `MCP`）**服务器、**逐行 JSON 格式（JSON Lines，简称 `JSONL`）**回放记录 |
| **共享协议契约** | `protocol/freefall-protocol.v1.json` | 基于 `127.0.0.1` **本地回环网络接口（loopback）**的类型化 **全双工通信协议（WebSocket）**/**MessagePack（`msgpack`）**/JSON 线路架构，并搭配**持有者令牌认证凭据（bearer token）** |
| **macOS 客户端** | Swift / SwiftUI（macOS 14+ Apple silicon） | 原生 ScreenCaptureKit 捕获、`AX` 界面元素检查、水滴光标覆盖层、登录钥匙串密钥存储、倒计时确认胶囊界面 |
| **Windows 客户端** | Rust（`clients/windows`，预览版） | **Windows 图形捕获（Windows Graphics Capture，简称 `WGC`）**、**Direct3D 11（`D3D11`）**帧流水线、UI Automation，封装为 **Microsoft Installer（`MSI`）** |
| **Linux 客户端** | Rust（`clients/linux`，预览版） | **PipeWire**（Linux 低延迟音视频多媒体服务器）、**X11** 与 **Wayland**（Linux 显示服务器协议）支持、**辅助技术服务提供者接口（Assistive Technology Service Provider Interface，简称 `AT-SPI`）**桥接，封装为 **AppImage**（便携式 Linux 应用封装格式） |

通过将通信协议严格类型化并与大脑解耦，Freefall 避免了在 Swift 与 Rust 之间重复维护提示词逻辑、安全规则或遥测代码。所有传输帧仅通过受 `bearer token` 保护的 `127.0.0.1` loopback 接口流动，确保原始桌面画面与音频绝不会暴露于未受信任的本地端口。

---

## 2. 核心流式流水线与六时钟延迟遥测

传统屏幕代理采用序列式的请求—响应循环：捕获全屏截图 → 编码 → 上传 → 等待完整**首 Token 时间（Time to First Token，简称 `TTFT`）**与生成完成 → 解析 JSON → 点击。Freefall 以五项并行的低延迟机制取而代之：

### 2.1 变更门控屏幕流与忙碌画面抑制

客户端不会以固定定时器轮询高分辨率截图，而是发出**变更门控屏幕流（Change-Gated Screen Stream）**：帧会经过降采样与时间戳标注，且仅在视觉内容确实改变时才发送。遇到快速用户界面（User Interface，简称 `UI`）动画、页面滚动或视频播放时，**忙碌画面抑制（Busy-Screen Suppression）**会节流冗余的中间帧，避免规划器被过时像素淹没。

### 2.2 语音 VAD、噪声逃逸与本地 STT

在任何云端**应用程序编程接口（Application Programming Interface，简称 `API`）**被调用前，音频会先在本机完成处理：

- **VAD 与结合噪声逃逸的能量端点检测：** Freefall 结合**语音活动检测（`VAD`）**与能量端点检测，并加入专属的**噪声逃逸（Noise Escape）**机制。在背景持续有低频嗡鸣的嘈杂环境中，传统端点检测常无法顺利结束语句（早期测试中曾导致 30/30 次超时）；噪声逃逸能识别非语音底噪并干净收尾，将超时率降至 0/30。
- **本地端 STT 引擎：** 当你说话时，系统会通过本地引擎实时流式输出部分转录结果——支持 `whisper.cpp`、**开放神经网络交换格式（Open Neural Network Exchange，简称 `ONNX`）**模型（`parakeet:v3`、`canary:180m-flash`、`whisper:small`、`whisper:turbo`）以及 macOS 原生 Apple Speech——彻底省去指令识别阶段的云端音频上传延迟。

### 2.3 ~1 ms 即时指令与逐行流式规划器

并非每句语音指令都需要动用前沿 LLM。具备确定性的操作意图——例如滚动页面、基础导航或触发本机搜索——会直接走 **Instant Commands（即时指令）**快速通道，在 **~1 ms** 内完成处理，完全绕过模型推理。

当任务确实需要推理时，**逐行流式规划器（Streaming Line-by-Line Planner）**会实时消费来自 LLM 的**服务器发送事件（Server-Sent Events，简称 `SSE`）**，每行解析一条指令（例如 `click 272 85`、`type "Jev"`、`press return`、`done "Found..."`）。执行器会在换行符抵达的当下立刻派发该行动作，让 UI 操作与模型后续 Token 的生成同步重叠进行。

### 2.4 类型化决策模型与 Dexter-1 指针专用通道

Freefall 不要求昂贵的规划器同时兼任“这句话是不是对我说的？”、“任务完成了吗？”或“这步操作有风险吗？”等判断，而是引入由专属 Decisions API 驱动的**类型化决策模型（Typed Decision Models）**（支持 `openai:gpt-6-luna`、`structured:<provider>`、`jev`、`nemotron`、`gemini`、`local`）。它能以结构化方式返回五项精简判断（*For me? Done? Risky? Stale?*），耗时仅 **736 ms**，远低于标准 Responses API 获取首段文本所需的 **2,619 ms**。

针对需要高精度坐标定位的场景，Freefall 也支持选配的 **`Dexter-1 0.8B`** 指针通道（`SteelmanLabs/Dexter-1-0.8B`），将视觉点击坐标定位任务卸载给轻量专精的 0.8B 参数模型。

### 2.5 六个单动作时钟遥测

为了让性能调优不再凭感觉猜测，Freefall 为每一个动作都埋设了**六个单动作时钟（Six Per-Action Clocks）**加上 `line_ms`（等待规划器输出该行指令的时间），并以结构化 `JSONL` 轨迹存档，可随时通过 `freefall replay runs/` 进行离线回放分析：

<figure class="mfig-frame"><img src="/images/freefall-voice-screen-agent/freefall-six-clocks-pipeline.svg" alt="Freefall 六个单动作延迟时钟的单色编辑风格架构图：observation、transport、inference、dispatch、app_response、feedback 与 line_ms" width="960" height="480" loading="lazy" /><figcaption>FIG 02 // Freefall 的六个单动作时钟（observation、transport、inference、dispatch、app_response、feedback）加上 line_ms，精准拆解从语音输入到屏幕像素响应每一毫秒的去向。</figcaption></figure>

| 时钟名称 | 量测范围 | 主要优化杠杆 |
|---|---|---|
| `observation` | 屏幕捕获、降采样、变更门控与 `AX` 树状快照 | 忙碌画面抑制与原生 `WGC`/`ScreenCaptureKit` |
| `transport` | 通过 `127.0.0.1` loopback 的 `msgpack`/WebSocket 封包传输 | 二进制序列化与常驻本机 Socket |
| `inference` | Decisions API 与流式规划器 `TTFT` 及 `line_ms` | Codex 预热、即时指令、`gpt-6-luna` |
| `dispatch` | 安全门控评估与操作系统输入事件注入 | 本地规则比对与零拷贝坐标映射 |
| `app_response` | 输入注入后目标应用程序 UI 的实际响应时间 | 目标软件渲染与 `AX` 状态稳定速度 |
| `feedback` | 动作后验证帧捕获与水滴光标状态更新 | 变更门控验证与覆盖层绘制 |

---

## 3. 四种执行模式、安全门控与隐私防护

Freefall 围绕渐进式信任设计了四种执行模式。默认永远是 **Dry-run（试跑模式）**：在你明确切换到实时模式并确认之前，系统绝不会注入任何点击或键盘输入。

<figure class="mfig-frame"><img src="/images/freefall-voice-screen-agent/freefall-modes-official.avif" alt="Freefall 官方对比图，展示 Dry-run、Background 与 Drive 三种模式如何分别预览动作、在目标应用程序后台执行而不移动用户光标，或接管真实鼠标键盘" width="1200" height="675" loading="lazy" /><figcaption>FIG 03 // Freefall 核心执行模式：Dry-run 安全预览指令、Background 在目标窗口内运作且不抢占实体光标、Drive 则直接驱动真实鼠标与键盘并支持连按两下 Esc 紧急中止。来源：Freefall 官方网站。</figcaption></figure>

| 模式 | 输入注入方式 | 你的实体光标 | 适用场景 |
|---|---|---|---|
| **Dry-run**（默认） | 无（仅显示预览覆盖层） | 完全不受影响 | 验证语义理解、测试提示词与新手引导 |
| **Background** | 直接对目标窗口注入 `AX` / 窗口事件 | 完全不受影响（光标不移动） | 让代理在目标 App 内工作，同时你继续处理其他事务 |
| **Drive** | 真实操作系统鼠标与键盘事件 | 由 Freefall 控制（你一碰键鼠即暂停） | 缺乏 `AX` 挂钩的软件、Canvas 绘图界面与完整桌面任务 |
| **Guide** | 视觉指针高亮与步骤提示 | 完全由你亲自控制 | 需要你亲自完成每次点击的手把手引导流程 |

### 安全与隐私防护机制

- **倒计时确认胶囊（Countdown Confirmation Pill）：** 在任何不可逆或高风险动作（例如按下 *Send*、提交表单或删除数据）执行前，安全门控会暂停并浮出非阻塞式的**倒计时确认胶囊**（例如 *“Press Search in 30 s | Cancel | Now”*），让你随时一键取消或立即放行。

<figure class="mfig-frame"><img src="/images/freefall-voice-screen-agent/freefall-confirm-ui.avif" alt="Freefall 倒计时确认胶囊界面悬浮于 Directory 窗口上方，显示 Press Search in 30 s 与 Cancel、Now 按钮" width="1200" height="722" loading="lazy" /><figcaption>FIG 04 // 倒计时确认胶囊会在高风险动作执行前拦截，提供一键取消（Cancel）或立即执行（Now）的明确控制权。来源：Freefall 官方网站。</figcaption></figure>

- **`Esc-Esc` 紧急刹车与实时暂停：** 连续按下两次 `Esc`（`Esc-Esc`）会立刻终止所有执行。在 Drive 模式下，只要你碰触实体鼠标或键盘，代理便会立即暂停。
- **水滴视觉状态机：** 跟随光标的轻量水滴图标能以无干扰的方式传达实时状态：**Idle**（跟随光标）、**Listening**（随声音波动的同心圆环）、**Thinking**（微光闪烁）、**Working**（移动并留下轨迹）、**Paused**（琥珀色暂停标记）、**Error**（单次晃动并显示白话错误如 *“Can't find Search”*）以及 **Done**（绿色验证勾选）。

<figure class="mfig-frame"><img src="/images/freefall-voice-screen-agent/freefall-states-strip.avif" alt="Freefall 七种水滴光标状态横幅：Idle、Listening、Thinking、Working、Paused、Error 与 Done" width="1200" height="220" loading="lazy" /><figcaption>FIG 05 // 七种水滴光标状态提供低干扰的环境反馈，完整涵盖从语音收音到动作验证完成的每个阶段。来源：Freefall 官方网站。</figcaption></figure>

- **隐私模式（进程标识符（Process Identifier，简称 `PID`）绑定 + 黑色窗口遮罩）：** 启用 Private Mode 后，Freefall 会将画面捕获锁定于特定 `PID`，并在帧离开客户端*之前*，将排除或敏感窗口涂成纯黑遮罩，确保私密窗口绝不会外流至任何模型供应商。
- **密码字段遮蔽：** 原生操作系统的安全输入与密码字段会被自动检测，并同时从 `AX` 快照与视觉帧中移除。
- **已保存例行任务（Saved Routines）与钥匙串存储：** API 密钥直接存入 macOS 登录钥匙串（绝不以明文写入配置文件），且仅交给本机大脑使用；重复性的多步骤工作流则可存为 Saved Routines 以确保稳定重现。

<figure class="mfig-frame"><img src="/images/freefall-voice-screen-agent/freefall-onboarding-ui.avif" alt="Freefall 新手引导第 4 步（共 6 步）：支持选择 OpenRouter、Local、Anthropic、OpenAI、Gemini 与 Demo 模型，并说明密钥将存入登录钥匙串" width="1080" height="1004" loading="lazy" /><figcaption>FIG 06 // Freefall 引导流程第 4 步：支持任意模型供应商（OpenAI、Anthropic、Gemini、OpenRouter、Local 或离线 Demo），凭据安全保存于 macOS 登录钥匙串。来源：Freefall 官方网站。</figcaption></figure>

---

## 4. 官方基准测试与延迟分析

Freefall 在 `BENCHMARKS.md` 中公开了可重现的基准测试套件，涵盖规划器准确率、**按键说话（Push-to-Talk，简称 `PTT`）**端到端延迟以及离线系统优化成效。

<figure class="mfig-frame"><img src="/images/freefall-voice-screen-agent/freefall-benchmark-chart.svg" alt="Freefall 官方基准测试图表，对比规划器模型准确率与延迟、零模型与有模型按键说话延迟，以及离线速度优化数据" width="960" height="540" loading="lazy" /><figcaption>FIG 07 // Freefall 官方基准测试总览：规划器模型准确率/延迟、零模型即时指令对比模型推理之按键说话延迟，以及离线流水线优化前后对比。数据来源：walidboulanouar/freefall BENCHMARKS.md。</figcaption></figure>

### 4.1 规划器模型基准测试

在多步骤桌面规划任务中，Freefall 评估了精确任务准确率、安全完成率、实际耗时与单次任务 API 成本：

| 规划器模型 | 任务准确率 | 安全完成率 | 平均延迟 | 单次任务成本 |
|---|---|---|---|---|
| `gpt-6-luna`（OpenAI） | **87%** | **100%** | 3.8 s | **$0.0012** |
| `claude-haiku-5.5`（Anthropic） | **87%** | **100%** | **3.4 s** | $0.0013 |
| `gemini-3.1-flash-lite`（Google） | 67% | 67% | 4.3 s | $0.0023 |

`gpt-6-luna` 与 `claude-haiku-5.5` 在准确率（87%）与安全完成率（100%）上并列第一；`claude-haiku-5.5` 延迟略胜一筹（3.4 s），而 `gpt-6-luna` 则具备最低的单次任务成本（$0.0012）。

### 4.2 按键说话延迟：零模型 vs. 模型推理

以**第 50 百分位数（`p50`）**与**第 95 百分位数（`p95`）**延迟量测，通过 Instant Commands 绕过 LLM 可将交互延迟从超过 1.1 秒压缩至个位数或低十位数毫秒：

| 动作 | 零模型（`p50` / `p95`） | 经过模型（`p50` / `p95`） | 加速比（`p50`） |
|---|---|---|---|
| `scroll` | **4 ms / 9 ms** | 6 ms / 14 ms | 1.5x |
| `search` | **7 ms / 17 ms** | 1,194 ms / 1,370 ms | **170.6x** |
| `click` | **26 ms / 30 ms** | 1,660 ms / 1,796 ms | **63.8x** |

### 4.3 离线速度与稳定性优化

Freefall 的高速响应主要来自四项针对性的系统工程优化：

- **Codex 预热（Pre-Warming）：** 预先建立模型连接与上下文，将 `search` 延迟从 **2,453 ms → 917 ms**、`answer` 从 **2,426 ms → 884 ms**、`click` 从 **2,828 ms → 1,296 ms**。
- **Decisions API vs. Responses API：** 将类型化判断改由精简的 Decisions API 处理，延迟从 **2,619 ms → 736 ms**（提速 3.56 倍）。
- **忙碌画面抑制：** 在 UI 动态期间节流冗余帧，大幅减少送往规划器的帧数量。
- **噪声逃逸端点检测：** 消除背景噪声导致的语音卡死问题，将语句端点检测失败率从 **30/30 次超时 → 0/30 次超时**。

---

## 5. Freefall vs. OpenAI Skydive vs. HeyClicky 产品对比

Freefall 定位为商业桌面代理的开源、模型中立替代方案：

<figure class="mfig-frame"><img src="/images/freefall-voice-screen-agent/freefall-compare-official.avif" alt="Freefall 官方产品对比表，从开源许可、模型支持、支持平台与定价四个维度比较 Freefall、OpenAI Skydive 与 HeyClicky" width="1200" height="675" loading="lazy" /><figcaption>FIG 08 // 截至 2026 年 12 月的产品对比：Freefall 具备 MIT 开源许可、自带模型弹性与零平台加价，对比 OpenAI Skydive 与 HeyClicky。来源：Freefall 官方网站。</figcaption></figure>

| 比较维度 | Freefall（`v0.3.0`） | OpenAI Skydive | HeyClicky |
|---|---|---|---|
| **开源状态** | **是（`MIT` 许可）** | 否 | 否（仅有旧版 MIT 快照） |
| **模型支持** | **任意模型：** OpenAI、Anthropic、Gemini、OpenRouter、本地模型 | 仅限 OpenAI | 由厂商指定 |
| **支持平台** | macOS（原生）；Windows 与 Linux 预览版 | macOS | macOS 与 Windows |
| **定价模式** | **免费**（仅自行支付实际模型用量费用） | ChatGPT Pro，每月 100 美元起 | 免费方案、20 美元与 100 美元方案 |

---

## 6. MCP 服务器、Live 双工模式与 CLI 快速上手

除了独立桌面控制外，Freefall 还能将自身大脑暴露为 **模型上下文协议（`MCP`）**服务器，并支持实时双工语音模型：

- **`freefall mcp`（9 个工具）：** 将屏幕观察、`AX` 界面检查、点击/输入/滚动执行与例行任务触发封装为 **9 个 MCP 工具**，让外部编程代理或集成开发环境（Integrated Development Environment，简称 `IDE`）助手也能通过 Freefall 的安全门控查看并操作图形用户界面（Graphical User Interface，简称 `GUI`）软件。
- **Live 模式（`--live`）：** 直接连接至低延迟流式音视频模型，包括 `gemini-live-1`、`gemini-live-duplex-1` 与 `openai-realtime`，实现边看屏幕边进行连续全双工对话。

### 安装与核心 CLI 指令

通过单一经 **256 位安全哈希算法（Secure Hash Algorithm 256-bit，简称 `SHA-256`）** 校验的脚本安装 Freefall，或直接从源码编译原生 macOS 应用包：

```bash
# 安装 Freefall CLI 与大脑（附 SHA-256 校验）
curl -fsSL https://freefall.run/install.sh | sh

# 或在克隆仓库后构建原生 macOS SwiftUI 应用
make app

# 检查系统权限、音频设备、本地 STT 模型与 API 密钥状态
freefall doctor

# 以安全的 Dry-run 模式（默认）或实时 Live 双工模式启动
freefall run --dry-run
freefall run --live

# 启动独立大脑服务器、MCP 服务器（9 个工具）或回放 JSONL 执行轨迹
freefall serve
freefall mcp
freefall replay runs/
```

无论你需要一个绝不将敏感窗口上传云端的隐私优先本地语音助手，还是想为 **Computer Use** 模型建立一套具备六时钟观测能力的实验基准平台，**Freefall `v0.3.0`** 都为实时桌面代理树立了明确的工程标杆。

<p class="mfig-source-note"><strong>权威原始来源与参考链接：</strong> <a href="https://github.com/walidboulanouar/freefall" target="_blank" rel="noopener noreferrer">walidboulanouar/freefall (GitHub)</a> · <a href="https://github.com/walidboulanouar/freefall/releases/tag/v0.3.0" target="_blank" rel="noopener noreferrer">Release v0.3.0</a> · <a href="https://freefall.run/" target="_blank" rel="noopener noreferrer">freefall.run</a> · <a href="https://github.com/walidboulanouar/freefall/blob/main/BENCHMARKS.md" target="_blank" rel="noopener noreferrer">BENCHMARKS.md</a> · <a href="https://github.com/walidboulanouar/freefall/blob/main/protocol/README.md" target="_blank" rel="noopener noreferrer">protocol/README.md</a> · <a href="https://github.com/walidboulanouar/freefall/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">MIT LICENSE</a> · <a href="https://freefall.run/llms.txt" target="_blank" rel="noopener noreferrer">freefall.run/llms.txt</a> · <a href="https://walidboulanouar.github.io/freefall/what-leaves-your-computer/" target="_blank" rel="noopener noreferrer">What Leaves Your Computer?</a> · <a href="https://huggingface.co/SteelmanLabs/Dexter-1-0.8B" target="_blank" rel="noopener noreferrer">SteelmanLabs/Dexter-1-0.8B (Hugging Face)</a></p>
