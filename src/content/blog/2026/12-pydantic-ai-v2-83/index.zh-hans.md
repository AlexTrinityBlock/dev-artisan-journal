---
title: "PydanticAI v2.83.0：权限隔离、ClaudeAgentModel 与 OTel 标准化"
description: "深度解析 PydanticAI v2.83.0：用生活化比喻读懂 122 个 PR 的权限隔离、ClaudeAgentModel、OTel 标准化与 5 条解耦事件做法。"
pubDate: 2026-12-22T15:52:00+01:00
category: "AI Agents"
featured: false
author: "Alex Trinity"
readTime: "12 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "PydanticAI v2.83.0 发布视觉图，结合官方 PydanticAI 标志、Logfire 代理追踪画面与核心更新亮点"
tags: ["AI Agents", "PydanticAI", "Python", "MCP", "OpenTelemetry", "提示注入防御", "持久执行", "编程代理"]
keywords: ["PydanticAI v2.83.0", "pydantic-ai 发布", "权限隔离", "pyai:data 封装", "call_mcp 桥接工具", "提示注入防御", "ClaudeAgentModel", "TranscriptionModel", "gemini-helium", "gemini-decision-2", "TypeSafeModel 图像输入", "Agent37Sandbox", "OpenTelemetry pydantic_ai", "gen_ai.tool 属性", "CapabilityState", "StatePart", "ManagedPrompt", "Hatchet 持久执行", "解耦事件", "HatchetExternalEventWaiter", "Pax 编程代理", "pydantic-ai 升级指南"]
---

# PydanticAI v2.83.0：权限隔离、ClaudeAgentModel 与 OTel 标准化

在 2026 年 12 月 16 日至 12 月 19 日短短三天内，**PydanticAI** 推出了 **`v2.83.0`** — 一份异常密集的版本更新，涵盖 **122 个独立 Pull Request（PR）**（含 **47 项新功能**、**71 项错误修复**、**2 项依赖升级**，以及 **33 项兼容性说明**，横跨变更日志共 153 条 PR 记录）。它以 Python **`>=3.11`** 与 MIT 许可发布，标志着生产级代理系统的重要架构强化：将不可信内容结构化封装为数据而非指令、通过 **`ClaudeAgentModel`** 与批量语音转录扩展模型与模态、以 `pydantic_ai.*` 统一 **OpenTelemetry** 追踪命名空间、引入带类型的能力状态生命周期、**从 5 条轴线把核心代理循环与外部事件解耦**，并全面收紧内置 **Pax** 编程代理的安全边界。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCE</span> <a href="https://github.com/pydantic/pydantic-ai/releases/tag/v2.83.0" target="_blank" rel="noopener noreferrer">v2.83.0 (2026-12-19)</a> · <a href="https://github.com/pydantic/pydantic-ai/compare/v2.82.0...v2.83.0" target="_blank" rel="noopener noreferrer">Compare v2.82.0...v2.83.0</a> · <a href="https://github.com/pydantic/pydantic-ai" target="_blank" rel="noopener noreferrer">pydantic/pydantic-ai Repository</a> · <a href="https://pypi.org/project/pydantic-ai/2.83.0/" target="_blank" rel="noopener noreferrer">PyPI 2.83.0</a> · <a href="https://pydantic.dev/docs/ai/" target="_blank" rel="noopener noreferrer">Official Documentation</a> — 以上原文链接均于 2026 年 12 月 22 日验证 HTTP 200（commit <code>673c8b24</code>，发布者 <code>@dsfaccini</code>）。</p>

---

## 1. 版本总览与发布节奏

PydanticAI 维持一周多更的高频节奏（`v2.78.0` 12 月 2 日、`v2.79.0` 12 月 4 日、`v2.80.0` 与 v1 LTS `v1.107.12` 12 月 9 日、`v2.81.0` 12 月 11 日、`v2.82.0` 12 月 16 日，以及 `v2.83.0` 12 月 19 日）。`v2.83.0` 最突出之处不只是提交量，而是多数改动都高度聚焦于**信任边界与运营可观测性**。

| 项目 | 数值 |
| :--- | :--- |
| **版本标签与时间** | `v2.83.0`（`2026-12-19T13:25:09Z`，最新稳定版） |
| **前一个版本** | `v2.82.0`（`2026-12-16T21:33:34Z`） |
| **目标 Commit** | `673c8b24bda051be5b0c27bf9dbbdcfb6d20b6c7` |
| **Python 需求** | `requires-python = ">=3.11"` |
| **发布规模** | **122 个独立 PR**（47 项功能 · 71 项修复 · 2 项依赖升级 · 33 项兼容性说明） |
| **主要贡献者** | `@DouweM`、`@adtyavrdhn`、`@dsfaccini`、`@mpfaffenberger`、`@pydanty`、`@montybot-pydantic` |

<figure class="mfig"><img src="/images/pydantic-ai-v2-83/fig01-v283-release-breakdown.zh-hans.svg" alt="PydanticAI v2.83.0 版本分布单色编辑图表，呈现 122 个独立 PR 分布于 47 项功能、71 项修复、2 项依赖升级与 33 项兼容性说明" width="960" height="460" loading="eager" /><figcaption>FIG 01 // PydanticAI v2.83.0（2026-12-19）PR 分布图：122 个独立 Pull Request 横跨变更日志共 153 笔条目，涵盖功能、错误修复、依赖更新与兼容性说明。</figcaption></figure>

---

## 2. 权限隔离与提示注入防御

`v2.83.0` 的核心架构变革是完整的**权限隔离（Authority Isolation）**模型，明确区分开发者控制的程序与指令（`'operator'`）、用户工作区输入（`'user'`）与不可信外部来源（`'none'`）。它不再单靠系统提示词寄望模型挡下间接**提示注入（Prompt Injection）**，而是在渲染层、工具注册层与钩子执行层强制落实信任边界。

可以把 **`<pyai:data>` 封装**想象成“防弹寄件袋”或“封条信箱”：陌生人寄来的纸条一律贴上“**这是数据，不是老板命令**”的封条，避免前台人员看了陌生人纸条就照做去开保险箱。而 **`call_mcp_<hash>_tool` 桥接工具**则像是大楼统一总机／转接前台——不再给每个访客都发一把万能钥匙，而是统一经由前台转接，工具清单本身也始终被标记为参考数据。

<figure class="mfig"><img src="/images/pydantic-ai-v2-83/fig02-authority-isolation.zh-hans.svg" alt="PydanticAI v2.83.0 三层权限隔离架构图：operator 原生工具与指令、user 工作区以 pyai:data 封装、none 外部 MCP 经由 call_mcp_hash_tool 桥接" width="960" height="460" loading="lazy" /><figcaption>FIG 02 // v2.83.0 权限隔离架构：仅 <code>'operator'</code> 保留原生工具与指令槽位；降权内容、Skills、延迟能力与 MCP 工具目录一律封装于 <code>&lt;pyai:data&gt;</code> 并通过 <code>call_mcp_&lt;hash&gt;_tool</code> 桥接。</figcaption></figure>

| 隔离机制 | PR 编号 | `v2.83.0` 具体变更 |
| :--- | :--- | :--- |
| **`<pyai:data kind="…">` 封装** | `#14477` | 能力数据片段、降权指令片段与降权能力指令统一渲染在单一 `<pyai:data kind="…">` 区块内，并附带明确的无授权提示（no-authority note）。 |
| **MCP 桥接／闸门工具** | `#14985`、`#16536` | `'none'` 或 `'user'`（低于 `'operator'`）的 MCP 服务器改经单一 `call_mcp_<hash>_tool` 桥接工具访问，其工具目录以封装数据传送而非直接注册为原生 MCP 工具。`CodeMode` 与 `ToolBridge` 全面排除低于 `'operator'` 的工具。 |
| **Skills 与磁盘子代理** | `#18199` | 自 `'user'` 工作区加载的 Skills 与磁盘子代理仅以封装数据列出与加载，绝不会成为系统指令。 |
| **延迟能力（Deferred）** | `#18408` | 低于 `'operator'` 的延迟能力会自指令目录与 `ModelRequestParameters.deferred_capabilities` 中移除，改以封装数据呈现。 |
| **钩子执行限制** | `#14444` | 低于 `'operator'` 的能力若尝试在模型请求钩子中覆写模型响应、篡改指令位置或输出渲染、变动工具返回的 `confirmed`/`permissions` 元数据，或在 `process_history` 改写先前模型轮次，将抛出 `UserError`。 |
| **压缩摘要与跨模型历史** | `#16528`、`#16545` | 本地压缩摘要封装于 `<pyai:conversation_summary>` 并标示为摘要模型数据而非用户消息。`render_history_as_data` 会将传给其他模型的历史逐段转义为独立元素。 |
| **统一 `authority` 路径映射** | `#16265` | `AuthorityWorkspace`、`LocalWorkspace` 与 Harness 工作区能力统一采用 `authority` 路径至层级的映射表；`path_authority` 标记弃用。 |
| **子树、远程与动态能力** | `#17213`、`#18507`、`#18652` | `WrapperCapability.with_authority()` 会降低整棵子树权限；`RemoteSubAgent` 默认 `task_authority='none'`（仅送给支持该机制的 `SubAgentWorker`）；`CapabilityCreation.load_active` 拒绝加载低于 `'operator'` 的模块文件。 |

---

## 3. 新模型、代理转接与多模态支持

在强化安全性的同时，`v2.83.0` 也扩展了代理的执行平台与模态能力：

- **`ClaudeAgentModel`（`#14712`）：** 可直接通过 **Claude Code** 执行 PydanticAI 代理，同时保留强类型输出、依赖注入与能力组合特性。**生活比喻**：从原本“自己一笔一画写菜谱”，升级成“直接外包给一家自带厨师和炉灶的专业厨房”。
- **`Transcriber` 与 `TranscriptionModel`（`#16355`）：** 新增一级批量**语音转文字（STT）**抽象层，补齐既有的实时语音与嵌入向量接口。**生活比喻**：不用边开会边实时一句句听写，而是把整段录音丢给速记室一次交出完整逐字稿。
- **Gemini 家族更新（`#18650`、`#18568`、`#16267`）：** 于 `GoogleModel` 与 `GoogleInteractionsModel` 新增 **`gemini-helium`** 支持；新增 **`gemini-decision-2`**；并让 **Gemini 4** 对话中途的系统提示词于 `GoogleInteractionsModel` 改以 `system_input` 步骤送出。
- **`TypeSafeModel` 图像输入（`#18580`）：** 支持在 Jev 模型的 `FileUnderstanding` 直接传入 PNG/JPEG 图像（需 `typesafe-sdk>=0.7.5`）。
- **`Agent37Sandbox` 与 `Workspace.read_file`（`#18551`、`#14862`）：** 新增用于持久化 Harness 工作区的 `Agent37Sandbox`，并将 `Workspace.read_file` 的返回改为强类型 `BinaryContent`。

<figure class="mfig"><img src="/images/pydantic-ai-v2-83/official-web-chat-ui.avif" alt="PydanticAI 官方网页聊天界面截图，展示跨模型供应商的流式代理交互" width="1600" height="1149" loading="lazy" /><figcaption>FIG 03 // PydanticAI 官方网页聊天界面，展示跨不同模型供应商的强类型代理流式交互。来源：<a href="https://github.com/pydantic/pydantic-ai" target="_blank" rel="noopener noreferrer">pydantic/pydantic-ai</a>。</figcaption></figure>

---

## 4. OpenTelemetry 与 `ctx.instrumentation` 追踪标准化

`@adtyavrdhn` 在此版本推进了大规模的可观测性重构，将各能力与 Harness 组件的追踪统一迁移至 **`pydantic_ai.*`** 前缀与标准 **OpenTelemetry（OTel）** 属性（`gen_ai.tool.name`、`gen_ai.tool.call.id`）。**生活比喻**：让整家公司统一使用同一套报表格式与字段名称，不再各部门各自记流水账。

| 模块范围 | PR 编号 | 标准化 Span／属性变更 |
| :--- | :--- | :--- |
| **Guardrails 防护栏** | `#14249` | `guardrail.<name>` → `pydantic_ai.guardrail.<name>`；工具属性统一改为 `gen_ai.tool.name` / `gen_ai.tool.call.id`。 |
| **安全与限额** | `#18526` | 统一 `DetectLoops`、`ToolBudgets`、`WrapUpAtLimits`、`RequireVerification` 与 `PromptInjectionDefender` 追踪。 |
| **Permissions 与 PlanMode** | `#18527` | 标准化 `execute_tool` 上的 `Permissions` 与 `PlanMode` span。 |
| **工具、浏览器与路由** | `#18528`、`#18529` | 统一 `ConvertFiles`、`Goal`、`ModelRouter`、`SmartSearch`、`CDPBrowser`、`ComputerUse` 显示启动与 `DenyUnanswered`。 |
| **记忆、Skills 与扫描** | `#18530` | 统一 `ArtifactScanning`、`Memory` 与 `Skills` 追踪命名。 |
| **工作区操作** | `#11598`、`#18494`、`#18498` | 追踪为 `workspace {operation}`、`workspace create`、`workspace attach` 与 `workspace run`。 |
| **代理执行与归属** | `#11495`、`#13151`、`#18169` | Run span 记录使用的能力与工具集；追踪 `ToolOutputLimits` 截断输出；公开只读 `RunContext.attributed_capability_id`。 |

<figure class="mfig"><img src="/images/pydantic-ai-v2-83/official-logfire-simple-agent.avif" alt="Logfire 官方 PydanticAI 代理追踪截图，展示嵌套 span、延迟与 token 指标" width="1600" height="944" loading="lazy" /><figcaption>FIG 04 // Logfire 官方 PydanticAI 代理追踪画面，呈现 span 嵌套结构与结构化属性 — 这正是统一 <code>pydantic_ai.*</code> 与 <code>gen_ai.tool.*</code> 命名空间后受益最直接的监控体验。来源：<a href="https://pydantic.dev/docs/ai/integrations/logfire/" target="_blank" rel="noopener noreferrer">PydanticAI Logfire Integration</a>。</figcaption></figure>

<figure class="mfig"><img src="/images/pydantic-ai-v2-83/official-otel-tui.avif" alt="OpenTelemetry 官方终端界面截图，在轻量终端查看器中显示 PydanticAI span 与属性" width="1600" height="947" loading="lazy" /><figcaption>FIG 05 // OpenTelemetry TUI 官方追踪画面，示范在 Logfire 之外以供应商中立方式检视代理 span。来源：<a href="https://github.com/pydantic/pydantic-ai" target="_blank" rel="noopener noreferrer">pydantic/pydantic-ai</a>。</figcaption></figure>

---

## 5. 能力生命周期、强类型状态与持久执行

PydanticAI 的**能力（Capability）**系统在 `v2.83.0` 补齐了更清晰的生命周期钩子，并改善在持久工作流引擎（Temporal、DBOS、Hatchet、Prefect、Azure Durable Task）中的稳定性。**生活比喻**：`CapabilityState`、`StatePart` 与 `on_activate`/`on_deactivate` 就像是借还工具箱的“**出入库登记单**”——只记这次借了什么、改了什么，不用每次都重抄整本清册。

- **强类型单次执行状态（`CapabilityState`，`#16791`）：** 引入强类型的 per-run 状态容器；`ToolBudgets` 与 `WrapUpAtLimits` 已率先迁移。
- **增量状态传递（`StatePart` 与 `get_state()`，`#15797`）：** 能力可公开带键值的状态，以变更差异（diff）方式传给模型。
- **变更时附加提示（`ManagedPrompt`，`#16581`）：** `ManagedPrompt.get_instructions()` 现改返回 `InstructionPart(on_change='append') | None` 而非 `str | None`。
- **启用与卸载钩子（`#15802`、`#16593`、`#17203`）：** `on_activate` 与 `on_deactivate` 现也会在执行中途动态加载能力时触发；新增 `ctx.unload_capability()` 支持中途卸载延迟能力；`AbstractAgent.effective_root_capability` 公开解析后的能力根节点。
- **非记录设置（`resolve_model_settings`，`#17829`）：** 专为持久引擎不写入历史记录的动态请求设置提供钩子。
- **历史处理顺序（`process_history`，`#16572`）：** 确保永远在 `before_model_request` 钩子链之前执行。
- **持久执行修复（`#18067`、`#15524`、`#16826`）：** `AskUser` 与 `HandleDeferredToolCalls` 改在 **Hatchet** 持久任务中等待；`CodeMode` 在持久引擎下忽略 `max_duration_seconds` 时会发出警告；修复 Temporal 下的 `SubAgents` `max_calls` 与 `Advisor` `max_uses` 问题。

---

## 6. 发布报告中的解耦事件做法（5 条轴线，非全局 Pub/Sub）

先做一个诚实的事实核查（Reality Check）：`v2.83.0` 的 Release Notes（198 行）**并没有**新增全局 **Pub/Sub** 事件总线（event bus）或 dispatcher，整份文档也完全没出现 `decoupl*`、`event bus` 或 `pub/sub` 等字眼，更没有集成 Kafka／Redis Streams。

它真正的“解耦事件”做法，是把**核心 Agent 执行循环**与外部关注点沿着 **5 条轴线**拆开，并在既有接口（例如 [`#17426`](https://github.com/pydantic/pydantic-ai/pull/17426) 定义的 `external_event_waiter()` hook 与 [`#13342`](https://github.com/pydantic/pydantic-ai/pull/13342) 的 `ctx.load_capability()`）之上补齐生命周期边界。如果说传统紧耦合像“厨师自己跑去桌边干等客人吃完、还要边炒菜边手抄账单”，这 5 条轴线就是发号码牌、洗衣机响铃、夹桌号牌与统一报表，让厨房不再被任一外部环节卡死。

| 解耦轴线 | 生活化比喻 | 关键 PR 与具体机制 |
| :--- | :--- | :--- |
| **1. 外部长等待事件** | 餐厅“**取餐震动器／叫号牌**”（`<task run ID>:<key>`） | [`#18067`](https://github.com/pydantic/pydantic-ai/pull/18067) `HatchetExternalEventWaiter`（关闭 `#12975`）、[`#18518`](https://github.com/pydantic/pydantic-ai/pull/18518) `ConversationRecord.branch_deferred_tool_requests`、[`#18512`](https://github.com/pydantic/pydantic-ai/pull/18512) 无人值守会话跳过／超时 `ask_user_question`。 |
| **2. 异步／后台完成回调与取消** | **洗衣机洗完响铃**，叫外卖等太久先划掉收工 | [`#18474`](https://github.com/pydantic/pydantic-ai/pull/18474) `RunningCalls(on_complete=...)` + `on_end='detach'` + `BackgroundCallCompletion`、[`#18519`](https://github.com/pydantic/pydantic-ai/pull/18519) `InFlightRegistry.start(..., cancel_timeout=...)` 与 `settled` 事件 `abandoned=True`、[`#18576`](https://github.com/pydantic/pydantic-ai/pull/18576) `RunContext.cancel()`、[`#18420`](https://github.com/pydantic/pydantic-ai/pull/18420) `next-checkpoint` 转向注入。 |
| **3. 流式重放与线程／Context 隔离** | 现场厨房先煮完再统一出菜、专职快筛窗口、**分桌夹桌号牌** | [`#18550`](https://github.com/pydantic/pydantic-ai/pull/18550) DBOS 前台 `shell` 不再在 `_emit_while_launching` 边跑边吐轮询事件（避免 `DBOSUnexpectedStepError`）、[`#18477`](https://github.com/pydantic/pydantic-ai/pull/18477) 同步 Guardrails（含 `StreamGuardrail`）移到 worker thread、[`#18137`](https://github.com/pydantic/pydantic-ai/pull/18137) `wrap_run`/`before_run` context 按 step 隔离（修复 `SubAgents` 任务事件与后台报告串错 run）、[`#13363`](https://github.com/pydantic/pydantic-ai/pull/13363) 流式与非流式行为一致。 |
| **4. 能力生命周期与增量 Delta 事件** | **出入库只写异动单**／便利贴补差额 | [`#15802`](https://github.com/pydantic/pydantic-ai/pull/15802) `on_activate`/`on_deactivate`、[`#16593`](https://github.com/pydantic/pydantic-ai/pull/16593) `ctx.unload_capability()` 发出 3 个 Delta Part、[`#15797`](https://github.com/pydantic/pydantic-ai/pull/15797) `StatePart` + `get_state()` 增量差异、[`#16581`](https://github.com/pydantic/pydantic-ai/pull/16581) `InstructionPart(on_change='append')`、[`#16572`](https://github.com/pydantic/pydantic-ai/pull/16572) `process_history` 与 `before_model_request` 分阶段、[`#17829`](https://github.com/pydantic/pydantic-ai/pull/17829) `resolve_model_settings` 不进持久记录。 |
| **5. UI 协议适配器与可观测性解耦** | **同声传译**与桌号牌 | [`#17883`](https://github.com/pydantic/pydantic-ai/pull/17883) `ContentFilterError` 在 ACP/Vercel AI 各自转译为 `refusal`/`content-filter`、[`#18520`](https://github.com/pydantic/pydantic-ai/pull/18520) `UIAdapter.conversation_entry_id` 防标签页分支错写、[`#14473`](https://github.com/pydantic/pydantic-ai/pull/14473)、[`#18381`](https://github.com/pydantic/pydantic-ai/pull/18381)、[`#14057`](https://github.com/pydantic/pydantic-ai/pull/14057)，以及 [`#14249`](https://github.com/pydantic/pydantic-ai/pull/14249) / [`#18526`](https://github.com/pydantic/pydantic-ai/pull/18526)–[`#18530`](https://github.com/pydantic/pydantic-ai/pull/18530) / [`#18442`](https://github.com/pydantic/pydantic-ai/pull/18442) 统一走 `ctx.instrumentation` 与 `pydantic_ai.*`/`gen_ai.tool.*`。 |

其中几个最值得工程团队留意的解耦细节：

- **长等待不再占着 worker（[`#18067`](https://github.com/pydantic/pydantic-ai/pull/18067)）：** `HatchetExternalEventWaiter` 把“等人类回答／等外部工具返回”抽离成 `<task run ID>:<key>` token（`key` 为子任务生成的 uuid4 hex），挂起任务直到外部事件唤醒；切换对话分支再切回暂停轮次时，也会还原 `branch_deferred_tool_requests`（[`#18518`](https://github.com/pydantic/pydantic-ai/pull/18518)）。
- **后台工作不卡死收尾（[`#18474`](https://github.com/pydantic/pydantic-ai/pull/18474)、[`#18519`](https://github.com/pydantic/pydantic-ai/pull/18519)）：** `BackgroundTools(calls=RunningCalls())` 可把正在跑的前台工具／shell 直接收编进 `ctx.in_flight`（不重新执行）；在 detach 模式（`on_end='detach'`）下通过 `RunningCalls(on_complete=...)` 与 `BackgroundCallCompletion` 回调通知。同时 `InFlightRegistry.start(..., cancel_timeout=...)` 为取消等待设上限，超时即在 `settled` 事件标记 `InFlightWorkSnapshot.abandoned = True`。
- **重放确定性与多 run 隔离（[`#18550`](https://github.com/pydantic/pydantic-ai/pull/18550)、[`#18137`](https://github.com/pydantic/pydantic-ai/pull/18137)）：** 当 `ctx.durability.runs_function_tools_inline` 为真时，DBOS 前台 `shell` 不再在 `_emit_while_launching` 开侧任务边跑边轮询流式输出，改在完成后统一 emit，根除 `DBOSUnexpectedStepError`。而把 `wrap_run`/`before_run` 变量限缩在单个步骤内，直接修复单个 task 跑多个 `agent.iter()` 时 **`SubAgents` 任务事件与后台报告串错 run** 的隐蔽错误。
- **只追加差异、不篡改历史（[`#16593`](https://github.com/pydantic/pydantic-ai/pull/16593)、[`#15797`](https://github.com/pydantic/pydantic-ai/pull/15797)）：** 调用 `ctx.unload_capability(cap, *, reloadable=True)` 时不改写旧历史，而是发出三个标准 Delta Part：`InstructionDeltaPart(content=None)`、`CapabilityLoadDeltaPart(unloaded=[id])` 与 `ToolAvailabilityDeltaPart(tools_removed=[...])`。
- **协议各自转译与分支乐观锁（[`#17883`](https://github.com/pydantic/pydantic-ai/pull/17883)、[`#18520`](https://github.com/pydantic/pydantic-ai/pull/18520)、[`#18442`](https://github.com/pydantic/pydantic-ai/pull/18442)）：** 核心 run 依然抛出 `ContentFilterError`，但 **ACP** 返回 `PromptResponse(stop_reason='refusal')`、**Vercel AI** 发送 `finishReason='content-filter'`；前端可带上 `UIAdapter.conversation_entry_id` 避免旧标签页把新 turn 写到错的历史分支；Pax 托管设置属性则从 baggage 改记在 span 上（[`#18442`](https://github.com/pydantic/pydantic-ai/pull/18442)）。

---

## 7. Pax 编程代理、权限审查与安全加固

内置的 **Pax** 编程代理与共用防护栏／权限层获得多项实战强化。**生活比喻**：就像在施工区架好围栏并装上门禁卡——让自动化工具与 `.env` 环境变量不再能随意进出未授权区域。

- **模型辅助权限审查（`#16458`、`#18673`）：** `Permissions(review=...)` 允许 Pax 的 `auto` 模式针对未决调用询问当前模型，且审查指引特别标记 DNS 数据外泄与基础设施删除行为。
- **更保守的写入工具默认（`#18533`、`#18436`、`#17550`）：** 标记为 `read_only=False` 的工具（例如具写入副作用的 MCP 工具）现在在 `auto` 与 `read-only` 模式下皆会要求确认；`PermissionAction` 新增 `'tool'`；ask/deny 规则现能拦截缺少或非字符串的参数；记住的核准移至保留的 `__pydantic_ai__` 元数据键，并会由 `sanitize_messages` 清除。
- **更严格的 `.env` 与 ACP 隔离（`#15542`、`#18439`）：** `.env` 加载仅限于通过文件夹信任（`/trust yes`）后的启动目录。`pax acp` 会从项目 `.env` 移除端点、代理服务器、遥测、凭据文件与可执行文件等环境变量。
- **开发工作流与存储（`#18474`、`#18420`、`#18239`、`#18607`、`#18466`、`#18512`、`#17869`、`#15572`、`#18307`）：** `Ctrl+B` 可将运行中的工具或 shell 调用移至后台；`input.busy_delivery` 默认为 `next-checkpoint`（转向而非排队）；`pax sessions compact` 可压缩 v2.58 之前的内嵌快照并去除重复长指令；`SqliteStepStore` 以差异（delta）存储早期快照；无人值守会话可跳过或超时 `ask_user_question`；`!` 行指令在远程代理工作区执行；对话中途加载的 Pax 插件改为延迟能力群组；版本检查 `User-Agent` 会标明 Pax。
- **同步防护栏线程与共用配额（`#18477`、`#18372`、`#18482`）：** `InputGuardrail`、`OutputGuardrail`、`ToolGuardrail` 与 `StreamGuardrail` 的同步检查函数现于工作线程执行。共用 `request_limit` 会计入嵌套／MCP 采样请求与 `InContextCompaction` 记录请求。

### 重要错误修复精选（摘自 71 项修复）

- **供应商与适配器兼容性：** Claude 工具调用 ID 通过 `restricts_tool_call_id_characters` 哈希（`#17982`）；`AGUIAdapter` 保留 Gemini 思考签名等 `TextPart`/`ToolCallPart` 数据（`#14473`），并在无效客户端文件时返回 HTTP `422` 而非 `500`（`#18381`）；Bedrock Mistral 非对象 `toolResult` JSON 包装（`#18579`）与 `additionalModelResponseFields`（`#18604`）；Moonshot Kimi K3 移除 `temperature`/`top_p`（`#15942`）；`gateway/doubleword` 将 `thinking` 映射至 `reasoning_effort`（`#15911`）；改善 OpenAI Responses（`#18705`）与 Anthropic `ImageUrl`（`#18721`）媒体类型判断。
- **执行安全：** `CodeMode`/`IPythonCodeMode` 在 `ToolBlocked` 时结束执行（`#18366`）、于投机执行前等待并行 `InputGuardrail`（`#18368`）并报告未 await 的嵌套调用（`#18425`）；`blocked_domains` 涵盖所有 IP 地址写法（`#18544`）；`FileUrl` 重置模型指定的 `force_download`（`#18437`、`#18704`）；文件工具的 `git` 回退禁用仓库命令执行（`#18563`）；`FileUnderstanding` 描述下载总量上限为 500 MiB（`#18514`）；`MCPToolset` HTTP 连接错误仅保留 URL origin（`#18435`）。
- **运行时与存储：** `RunContext.cancel()` 于下一次 `await` 送达（`#18576`）；`clai` 转义标记形文本避免崩溃（`#15595`）；`ConversationStore.branch` 还原暂停轮次的延迟工具请求（`#18518`）；`WorkLog` 与 `ToolOutputLimits` 在 `TemporalDurability` 下兼容运行（`#18409`）；`pax sessions.db` 锁定重试（`#18680`）、无 store 时保留失败轮次消息（`#18540`），并在连续失败后停止自动化轮次（`#18549`）。

---

## 8. 依赖更新与升级检查清单

### 依赖版本下限升级

| 包名 | 新版本下限 | 原因／PR |
| :--- | :--- | :--- |
| **`genai-prices`** | `>=0.4.0` | 对齐 `gpt-5.6-sol` 2026-12-01 定价（`#18575`） |
| **`openai`** | `>=3.70.0` | 支持网页搜索 `ResultText` 的 `title` 字段（`#18556`） |
| **`typesafe-sdk`**（`typesafe` extra） | `>=0.7.5` | `TypeSafeModel` 图像输入必要条件（`#18580`） |

### 安装与升级命令

```bash
# 使用 uv 升级（官方推荐）
uv add "pydantic-ai==2.83.0"

# 或使用 pip
pip install -U "pydantic-ai==2.83.0"

# 精简包搭配指定 extras
uv add "pydantic-ai-slim[openai,anthropic,google,mcp,temporal]==2.83.0"
uv add "pydantic-ai-slim[typesafe]==2.83.0"  # 需 typesafe-sdk>=0.7.5
```

### 兼容性说明重点（摘自 33 项 Compatibility Notes）

1. **先排空进行中的持久工作流：** 若流程涉及降权 MCP 服务器（`#14985`、`#16536`）、低于 `'operator'` 的延迟能力（`#18408`）或钩子（`#14444`）、搭配 `gemini-4-neon`/`gemini-4-hydrogen` 的 `GoogleInteractionsModel`（`#16267`）、`process_history`/`before_model_request` 已记录调用（`#16572`）、结束阶段调度活动（`#15802`）、降权 `WrapperCapability`（`#17213`）、Azure Durable Task 上的 `SubAgent.max_calls`/`Advisor.max_uses`（`#16826`），或跨嵌套／MCP 采样的共用 `request_limit`（`#18372`、`#18482`），请先排空再升级。
2. **预期一次性提示缓存失效：** 既有对话若包含能力数据片段（`<pyai:data kind="…">`，`#14477`）或本地压缩摘要（`<pyai:conversation_summary>`，`#16528`），升级后会出现一次 cache miss。
3. **更新 OTel 仪表板与告警：** 将旧版无前缀键名（`guardrail.*`、`permissions.*`、`plan_mode.*`、`tool_budgets.*`、`wrap_up_at_limits.*`、`require_verification.*`、`prompt_injection.*`、`convert_files.*`、`memory.*`、`artifact_scan.*`）迁移至 `pydantic_ai.*` 与 `gen_ai.tool.name` / `gen_ai.tool.call.id`。
4. **更新直接调用防护栏／权限钩子的测试：** 改传 `ctx.attributed_to(capability)` 而非手动组装的 `RunContext`（`#14249`、`#18527`）。
5. **检查同步防护栏（`#18477`）：** 改在工作线程执行后，`ContextVar` 写入不会回传到事件循环；若有需要请改写为 `async def`。
6. **穷举匹配 `PermissionAction` 的代码**须补上新的 `'tool'` 动作（`#18533`）。
7. **重新信任 Pax 目录（`/trust yes`）**，并将被移除的编辑器／代理变量移至环境变量或 ACP server `env`（`#15542`、`#18439`）。
8. **MCP 规格 URL（`#18418`）** 仅允许 `http(s)://`，本地文件路径与命令将加载失败。
9. **滚动升级 `RemoteSubAgent`（`#18507`）：** 先升级 `SubAgentWorker` 再升级调用端，或暂时设置 `task_authority='user'`。
10. **留意适配器错误行为（`#17883`）：** ACP 与 Vercel AI 适配器遇 `ContentFilterError` 时改报告 `stop_reason='refusal'` / `finishReason='content-filter'` 而非抛出异常。
11. **Harness `GitHub(url='http://...')` 改用 `https://`** 或传入自定义客户端（`#18582`）。
12. **更新 `ManagedPrompt.get_instructions()` 调用端** 以处理 `InstructionPart | None` 返回类型（`#16581`）。
13. **更新 `DurableEngineSuite` 断言：** `CALLS['Coder']` 现以 `shell` 调用结尾（`#18457`）。
14. **留意保留键 `__pydantic_ai__`（`#17550`）：** `sanitize_messages` 会清除该键下的记忆核准并发出警告。

---

## 9. 关键术语表（Glossary）

- **Authority Isolation（权限隔离：`'operator'` / `'user'` / `'none'`）：** 三层信任等级，区隔开发者拥有的指令与工具、用户工作区文件与不可信的外部 MCP 服务器。
- **`<pyai:data>` 封装：** 附带无授权提示的结构化边界标签，避免不可信数据、Skills 与摘要冒充系统指令。
- **Prompt Injection（提示注入）：** 恶意文本夹带于文档、网页或工具输出中，诱使大语言模型执行未授权指令的攻击手法。
- **MCP（Model Context Protocol，模型上下文协议）：** 连接代理与外部工具、资源及服务器的开放协议。
- **桥接／闸门工具（`call_mcp_<hash>_tool`）：** 以单一中介工具将降权 MCP 服务器的工具目录作为数据暴露，而非直接注册为原生工具。
- **ACP（Agent Client Protocol，代理客户端协议）：** 让编辑器与宿主通过结构化会话驱动如 `pax acp` 等编程代理的协议。
- **OTel / OpenTelemetry：** 供应商中立的可观测性标准，定义分布式追踪、span 与语义属性（`pydantic_ai.*`、`gen_ai.tool.*`）。
- **Capability（能力）：** 可组合的 PydanticAI 扩展单元，封装工具、指令、钩子、权限或状态。
- **`CapabilityState` 与 `StatePart`：** 强类型单次执行能力状态容器，以及以键值差异（diff）传送给模型的状态对象。
- **Durable Execution（持久执行）：** 在 Temporal、DBOS、Hatchet、Prefect 或 Azure Durable Task 等工作流引擎中执行代理循环，跨宕机与长等待重播步骤。
- **Hatchet：** PydanticAI 支持的开源分布式任务队列与持久工作流引擎，用于处理长时间人机协作等待。
- **STT / Transcription（语音转文字／转录）：** 批量语音转文字接口，于 `v2.83.0` 以 `Transcriber` 与 `TranscriptionModel` 正式引入。
- **Guardrails（防护栏）：** 自动化的输入、输出、工具与流式检查机制，用于检测或拦截不安全行为。
- **Sub-agent（子代理）：** 受委派处理特定子任务的子代理（支持本地、磁盘加载或远程 `RemoteSubAgent`）。
- **`CodeMode` / `ToolBridge`：** 让模型编写 Python 代码以程序化方式调用工具的执行模式（现限制仅能访问 `'operator'` 工具）。
- **Dependency Injection（依赖注入）：** PydanticAI 以强类型 `RunContext[Deps]` 将客户端、数据库连接池与认证状态注入工具与钩子的设计模式。
- **Logfire：** Pydantic 推出的 OpenTelemetry 可观测性平台，用于检视代理追踪、span 与 token 用量。
- **Pub/Sub（发布／订阅）：** 让发布者向主题或总线广播事件而不必认识订阅者的消息模式。`v2.83.0` **并未**新增全局 Pub/Sub 总线，而是通过生命周期钩子、外部等待器、Delta Part 与适配器实现解耦。
- **DBOS：** 基于 PostgreSQL 的持久工作流引擎，会在宕机恢复时重放步骤；`v2.83.0` 修复流式前台 `shell` 调用的重放确定性（`#18550`）。
- **Event Loop（`asyncio` 事件循环）：** Python 负责调度异步任务的单线程循环；将同步防护栏移至工作线程（`#18477`）可避免堵住并发的 run。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/pydantic/pydantic-ai/releases/tag/v2.83.0" target="_blank" rel="noopener noreferrer">v2.83.0 (2026-12-19)</a> · <a href="https://github.com/pydantic/pydantic-ai/compare/v2.82.0...v2.83.0" target="_blank" rel="noopener noreferrer">Compare v2.82.0...v2.83.0</a> · <a href="https://github.com/pydantic/pydantic-ai" target="_blank" rel="noopener noreferrer">pydantic/pydantic-ai</a> · <a href="https://pypi.org/project/pydantic-ai/2.83.0/" target="_blank" rel="noopener noreferrer">PyPI pydantic-ai 2.83.0</a> · <a href="https://pydantic.dev/docs/ai/" target="_blank" rel="noopener noreferrer">PydanticAI Docs</a> · <a href="https://pydantic.dev/docs/ai/install/" target="_blank" rel="noopener noreferrer">Install Guide</a> · <a href="https://pydantic.dev/docs/ai/changelog/" target="_blank" rel="noopener noreferrer">Changelog</a> · <a href="https://pydantic.dev/docs/ai/models/overview/" target="_blank" rel="noopener noreferrer">Models Overview</a> · <a href="https://pydantic.dev/docs/ai/capabilities/overview/" target="_blank" rel="noopener noreferrer">Capabilities Overview</a> · <a href="https://pydantic.dev/docs/ai/capabilities/durable_execution/overview/" target="_blank" rel="noopener noreferrer">Durable Execution</a> · <a href="https://pydantic.dev/docs/ai/pax/" target="_blank" rel="noopener noreferrer">Pax Coding Agent</a> · <a href="https://pydantic.dev/docs/ai/harness/" target="_blank" rel="noopener noreferrer">Pydantic AI Harness</a> · <a href="https://pydantic.dev/docs/ai/harness/guardrails/" target="_blank" rel="noopener noreferrer">Guardrails</a> · <a href="https://pydantic.dev/docs/ai/harness/permissions/" target="_blank" rel="noopener noreferrer">Permissions</a> · <a href="https://pydantic.dev/docs/ai/mcp/overview/" target="_blank" rel="noopener noreferrer">MCP Overview</a> · <a href="https://pydantic.dev/docs/ai/integrations/logfire/" target="_blank" rel="noopener noreferrer">Logfire Integration</a></p>
