---
title: "jcode：专为并行终端多代理开发打造的 Rust 编码代理框架"
description: "深入解析 Rust 编码代理框架 jcode（v1.11.7 / 1.11.8）：共享守护进程、单层 Swarm 扇出、TypeSafe Jev 记忆检索与实测 PSS 基准。"
pubDate: 2026-12-22T15:56:00+01:00
category: "AI Agents"
featured: false
author: "Alex Trinity"
readTime: "9 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "jcode 官方启动画面，展示双栏终端界面同时运行多个并行编码会话与环面标志"
tags: ["AI Agents", "Rust", "Coding Agents", "Terminal UI", "Multi-Agent", "MCP", "Swarm Orchestration", "Open Source", "Prompt Caching"]
keywords: ["jcode", "1jehuang jcode", "Rust 编码代理框架", "多代理开发工作流", "jcode serve 守护进程", "jcode swarm 扇出", "TypeSafe Jev 记忆检索", "jcode PSS 基准测试", "ratatui-jcode", "agentgrep", "KV 缓存监控", "self-dev reload", "无服务器中继 socket", "MCP 共享池", "set_context_cap", "phases lanes items 待办层级", "jcode optimization SKILL.md", "MIT Rust Edition 2024", "YC S26 jcode", "Claude Code 替代方案"]
---

# jcode：专为并行终端多代理开发打造的 Rust 编码代理框架

在终端里跑一个编码代理很容易；但要同时跑十个甚至十七个代理，又不吃爆内存、不重复启动 **MCP**（Model Context Protocol）工具服务器、也不让两个代理彼此默默覆盖代码，就成了扎实的系统工程问题。由 Jeremy Huang（`1jehuang`，**Y Combinator S26**）开发的 **jcode**（`1jehuang/jcode`）以 **Rust Edition 2024**（`MIT` 许可）重构这条路径，将核心拆为约 **90+ 个 crate** 的大型 workspace，并内置定制化的 **`ratatui`** 分支（`vendor/ratatui-jcode/{ratatui-core,ratatui-widgets}`）。截至 2026 年 12 月 22 日，仓库累计 **23,637 颗星**、**2,774 次 fork**、**3.63M 次 GitHub 下载**（`docs/badges/downloads.json`），最新 GitHub Release 为 **`v1.11.7`**（2026-12-19 发布，含 11 个发布资产），`Cargo.toml` 版本为 **`1.11.8`**。

<p class="mfig-source-note"><span class="mfig-source-label">原文链接</span> <a href="https://github.com/1jehuang/jcode" target="_blank" rel="noopener noreferrer">1jehuang/jcode (GitHub Repository)</a> · <a href="https://github.com/1jehuang/jcode/releases/tag/v1.11.7" target="_blank" rel="noopener noreferrer">v1.11.7 Release</a> · <a href="https://jcode.sh" target="_blank" rel="noopener noreferrer">jcode.sh</a> · <a href="https://jcode.sh/docs" target="_blank" rel="noopener noreferrer">jcode Docs</a> · <a href="https://www.ycombinator.com/companies/jcode" target="_blank" rel="noopener noreferrer">Y Combinator S26 Profile</a> · <a href="https://github.com/1jehuang/jcode/blob/master/.jcode/skills/optimization/SKILL.md" target="_blank" rel="noopener noreferrer">内置 Agent Skill (.jcode/skills/optimization/SKILL.md)</a> — 以上官方链接均于 2026 年 12 月 22 日确认返回 HTTP 200。</p>

---

## 1. 项目总览：为何 jcode 选择原生 Rust 与共享架构

多数命令行编码代理把每个终端标签页当成彼此隔离的独立进程，导致内存与启动时间线性膨胀。**jcode** 采取相反设计：将轻量终端客户端与分离式后台守护进程（daemon）解耦，由单一守护进程统一管理会话、共享工具池、Swarm 消息与热重载。

| 维度 | 验证数据（2026-12-22 快照） |
| :--- | :--- |
| **仓库与许可** | `1jehuang/jcode`（`MIT`），默认分支 `master` |
| **作者与团队批次** | Jeremy Huang（`1jehuang`，X: `@1jehuang`），Y Combinator **S26** |
| **语言与工作区** | Rust Edition 2024（约 90+ crates + vendored `ratatui-jcode`） |
| **发布 / Crate 版本** | GitHub Release **`v1.11.7`**（`2026-12-19`）· `Cargo.toml` **`1.11.8`** |
| **社区与下载量** | **23,637** stars · **2,774** forks · **3.63M** GitHub 下载 |
| **版本节奏** | 极高频迭代（2026-12-17 的 `v1.10.0` 至 12-19 的 `v1.11.7`） |
| **记忆检索引擎** | **TypeSafe `Jev`** 类型化相关性决策（默认构建不含 ONNX / 向量嵌入） |
| **内置 Agent Skill** | [`.jcode/skills/optimization/SKILL.md`](https://github.com/1jehuang/jcode/blob/master/.jcode/skills/optimization/SKILL.md) |

工作区涵盖核心执行层（`jcode-agent-runtime`、`jcode-app-core`、`jcode-base`、`jcode-core`、`jcode-protocol`、`jcode-storage`、`jcode-transport`、`jcode-harness-api`、`jcode-harness-api-server`、`jcode-sdk`）、**TUI** 渲染层（`jcode-tui*`、`jcode-terminal-image`、`jcode-render-core`）、多代理协调层（`jcode-swarm-core`、`jcode-plan`、`jcode-todo-policy`、`jcode-task-types`、`jcode-selfdev-types`、`jcode-compaction-core`、`jcode-overnight-core`）、多供应商集成（Anthropic、OpenAI、OpenRouter、Gemini、Copilot、Antigravity、Bedrock、Cursor runtime、Grok build runtime、Azure auth，以及 `jcode-provider-doctor`、`jcode-schema-dialect`），以及附属模块（`jcode-serverless`、`jcode-serverless-tui`、`jcode-companion`、`jcode-voice`、`jcode-pdf`、`jcode-codemode`）。

### 安装与更新通道

```bash
# macOS 与 Linux
curl -fsSL https://jcode.sh/install | bash

# 预发布版（Linux x86_64，支持在线热更新运行中的会话）
curl -fsSL https://jcode.sh/install | bash -s -- --prerelease
```

```powershell
# Windows（请用 PowerShell，勿用 Git Bash）— 自动选择 x64 或 ARM64
irm https://jcode.sh/install.ps1 | iex
jcode
```

可通过 `jcode update --prerelease` / `jcode update --stable`（或会话内 `/update prerelease` / `/update stable`）切换通道。**jcode** 也支持视频输入：将视频拖进终端或运行 `jcode run --video clip.mp4 'What changes on screen?'`。官方 README 注明，使用 OpenAI API key 调用 GPT-6.3 Astra 可同时请求画面帧与音频，而 ChatGPT/Codex 登录则仅会获取时间戳帧（**无音频**）。

---

## 2. 共享守护进程架构与本地无服务器中继

与其为每个终端标签页启动完整运行时，兼容的终端会共同连往单一分离式后台**守护进程**（`jcode serve`，通过 `setsid()` 启动）。

<figure class="mfig"><img src="/images/jcode/fig01-daemon-swarm-architecture.zh-hans.svg" alt="jcode 单色架构图：展示多个终端通过 Unix socket 或命名管道连接至分离式共享守护进程、本地无服务器中继、MCP 工具池与根节点单层 Swarm 扇出" width="960" height="460" loading="eager" /><figcaption>FIG 01 // jcode 的分离式守护进程拓扑：兼容终端共享 <code>jcode.sock</code>（Windows 为命名管道），无服务器交互启动共享 <code>jcode-sl-&lt;digest&gt;.sock</code>，仅 depth-0 根节点可单层扇出 Swarm 子代理并具备自动文件冲突通知。</figcaption></figure>

`docs/SERVER_ARCHITECTURE.md` 中的关键机制如下：

- **IPC 传输与注册表：** Linux 与 macOS 使用 **Unix socket**（`/run/user/$UID/jcode.sock`）；Windows 使用**命名管道（named pipe）**。调试通道为 `jcode-debug.sock`，运行中的服务器会登记于 `~/.jcode/servers.json`。
- **易读命名规则：** 服务器会获得形容词或动词前缀（如 `blazing`、`frozen`、`swift`），每个会话获得动物名词（如 `fox`、`bear`、`owl`），组成如 `blazing fox` 的识别名称。
- **共享 MCP 工具池：** 多个会话共用守护进程内的单一 MCP 工具连接池，避免每个标签页重复启动外部子进程。
- **空闲自动超时：** 当没有连接客户端且没有存活的无头 Swarm 工作者时，共享服务器会在固定 **300 秒（5 分钟）** 后退出（每 10 秒检查一次）。
- **本地无服务器中继（Serverless Relay）：** 交互式无服务器启动会共享独立的本地中继 socket（`jcode-sl-<digest>.sock`，与 `jcode.sock` 分离），并按认证账号与兼容设置隔离。
- **单次无头模式：** `jcode run` 默认会在同进程内构建 `Agent`，不启动守护进程；但只要调用到 `swarm` 工具，就会按需自动启动服务器。
- **Self-Dev `/reload` 热重载：** jcode 可进入自我开发模式修改、编译与测试自身的 Rust 源码，接着执行 `/reload`。服务器会对**相同的 socket 路径**调用 `exec` 切换至新二进制文件，客户端会自动重连而不中断现有会话。

<figure class="mfig"><img src="/images/jcode/official-resume-menu.avif" alt="jcode 官方恢复菜单截图，展示终端界面内的多会话列表与实时预览窗格" width="1400" height="857" loading="lazy" /><figcaption>FIG 02 // jcode 官方会话恢复菜单与实时预览窗格，让开发者在共享守护进程管理的多个并行会话间快速切换。来源：<a href="https://jcode.sh" target="_blank" rel="noopener noreferrer">jcode.sh</a>。</figcaption></figure>

---

## 3. 根节点单层 Swarm 扇出与自动文件冲突通知

**jcode** 的多代理协作刻意加上边界条件，确保调试与状态追踪可控。通过 `/effort swarm` 启用时，不会改动系统提示词，而是在每条用户消息附加 `"Use swarms to get things done in parallel."`，并让根会话以 `agents.swarm_root_effort` 运行。

- **已移除旧版 `swarm-deep`：** 旧的任务图模式（`task_graph`、`expand_node`、`complete_node`、`inject_gap`）已从架构中移除。
- **根节点单层扇出：** 仅 depth-0 根会话能生成工作者代理。工作者通过 `report_back_to_session_id` 回报，**不可**再递归生成孙代理。
- **5 分钟并行度提醒：** 若根节点单回合执行满 5 分钟且活跃工作者少于 2 个，jcode 会送出一次性提醒，询问独立任务是否适合并行化。
- **自动文件冲突通知：** 当代理 A 修改了代理 B 已经读取过的文件，守护进程会主动通知代理 B“脚下的代码已变动”，让它自行检查 diff 或判断是否忽略。
- **自动回传工作者输出尾段：** 所属工作者完成被指派的回合后，服务器会自动将有界限的输出尾段转交给协调者，无需额外调用回报工具。
- **通信与生命周期：** 支持私信（DM）、仓库范围广播、全服务器广播与频道。生命周期状态涵盖 `spawned`、`ready`、`running`、`blocked`、`completed`、`failed`、`stopped`、`crashed`。
- **带外共享计划：** 每个 `swarm_id` 仅有一份由根协调者拥有的 `VersionedPlan`，存放在守护进程快照中而非 git 仓库内，因此可跨重载与崩溃保留。亦可选用 git worktree 隔离并行修改。

<figure class="mfig"><img src="/images/jcode/official-swarm-conflict.avif" alt="jcode 官方截图，展示 Swarm 文件冲突自动通知提醒另一个会话文件已被修改" width="1080" height="1322" loading="lazy" /><figcaption>FIG 03 // 官方 Swarm 文件冲突通知实拍：当某个工作者编辑了另一会话先前读取的文件，守护进程会自动发出警示。来源：<a href="https://jcode.sh" target="_blank" rel="noopener noreferrer">jcode.sh</a>。</figcaption></figure>

---

## 4. Harness 工程细节：搜索、缓存监控与计划层级

除了守护进程与 Swarm，[`docs/HARNESS.md`](https://github.com/1jehuang/jcode/blob/master/docs/HARNESS.md) 记录了多项降低无效 token 消耗的底层设计：

- **`agentgrep`：** 专为代理打造的代码搜索工具（`crates/jcode-app-core/src/tool/agentgrep.rs`），返回匹配项及其外层文件结构（函数与位置），并按代理已看过的内容自适应裁切输出，减少重复上下文。
- **KV 缓存监控器：** 追踪供应商回报的提示词缓存用量并比对请求签名（`crates/jcode-base/src/kv_cache_monitor.rs`），在代理内部检测显著缓存未命中并发出分类事件。
- **`phases → lanes → items` 待办层级：** phase 顺序执行、同一 phase 内的 lane 可并行推进，并可通过 `after` 前置条件让特定 lane 在先前任务完成后提前启动。
- **单会话上下文上限（`set_context_cap`）：** 为每个会话设置持久化压缩预算（绝不超过模型上限）。
- **子进程环境变量与代理隔离：** `SetSessionEnv` 提供临时性单会话环境覆盖（明确注明在守护进程重启或 `/reload` 后丢失）与 `webfetch`/`websearch` 的 HTTP 代理路由（`HTTP_PROXY`、`HTTPS_PROXY`、`ALL_PROXY`、`NO_PROXY`），LRU 缓存池上限为 32 组配置。
- **Bridge 清理与计费追踪：** `jcode api-bridge --stdio --cleanup-on-eof` 会在 stdin EOF 时取消待办工作并归档临时会话；`token_usage` 追踪 `prompt_tokens`、缓存读写（`cache_write_ttls`）与 API 等价计费（`metered` nanos、`unpriced`、`partial`）。

<figure class="mfig"><img src="/images/jcode/official-cache-cold.avif" alt="jcode 官方截图，展示终端界面内的 KV 缓存冷未命中警示" width="1080" height="1322" loading="lazy" /><figcaption>FIG 04 // 官方 KV 缓存冷未命中（cache cold）通知，在提示词前缀变动导致缓存失效时提醒开发者。来源：<a href="https://jcode.sh" target="_blank" rel="noopener noreferrer">jcode.sh</a>。</figcaption></figure>

---

## 5. 记忆检索机制：改用 TypeSafe `Jev`，非默认 ONNX 嵌入

> **与旧版第三方文章的重要勘误：** 网上仍有不少早期文章将 **jcode** 描述为采用本地 ONNX 语义向量嵌入。这个说法已经**过时**。依据 [`docs/MEMORY_ARCHITECTURE.md`](https://github.com/1jehuang/jcode/blob/master/docs/MEMORY_ARCHITECTURE.md)（2026 年 9 月 19 日更新），**默认构建已不再包含 ONNX / tokenizer 向量嵌入栈**；`embeddings` Cargo feature 仅保留给历史基准测试与调试时手动启用。

现在 jcode 的记忆召回改用 **TypeSafe `Jev`** 类型化相关性决策：

- **无本地向量数据库：** 检索流程内没有向量数据库、没有嵌入模型、没有 BM25 预过滤、没有生成式重排器，也没有旁路 LLM。
- **兼容本地存储格式：** 记忆仍存放在本机 `~/.jcode/memory/global.json` 与 `~/.jcode/memory/projects/<working-directory-hash>.json`。
- **`auto` 供应商顺序：** (1) Jcode 网关订阅（`/v1/decisions`）、(2) OpenRouter（`openrouter.ai/api/alpha/decisions`）、(3) TypeSafe（`api.typesafe.ai/v1/systemone`）、(4) AI/ML API（`api.aimlapi.com/v1/decisions`）。
- **批次限制与 fail-closed：** 单批最多 **24 条记忆**、请求编码上限 **64 KiB**、整体选择时限 **60 秒**，自动召回最多返回 **5 条**（可为 0 条）。相关性阈值范围为 `0.8..=1.0`；任一批次失败即判定整体无效（**fail closed**，不做静默降级）。
- **隐私权衡：** 记忆文件本身留在本机硬盘，但执行 Jev 召回时会将聚焦查询与候选记忆发送给所选的远端决策供应商。

---

## 6. 已验证内存与启动基准（按日期严格区分）

编码代理社区常把不同日期、不同测试方法的数据混为一谈。以下将 **2026 年 12 月 20–21 日的脚本化 PSS 基准**与 **2026 年 10 月 21 日的实机模型快照**明确分列。

<figure class="mfig"><img src="/images/jcode/fig02-pss-memory-benchmarks.zh-hans.svg" alt="静态单色柱状图：展示 jcode 2026 年 12 月 21 日在本地无头、无服务器无头、本地终端与无服务器终端下优化前后的额外会话 PSS 内存开销" width="960" height="460" loading="lazy" /><figcaption>FIG 05 // 已验证之 2026 年 12 月 21 日每新增一会话 PSS（MiB，5 组配对差值中位数 <code>(PSS_10 - PSS_1) / 9</code>），比较 commit <code>0e21bac71</code> 与 <code>a0e9d2a13</code>。模型回复采脚本模拟，守护进程、工具与终端皆为真实运行。</figcaption></figure>

### A. 2026 年 12 月 21 日 — 无服务器 vs. 本地终端 PSS

来源：[`docs/benchmarks/session-pss-2026-12-21.md`](https://github.com/1jehuang/jcode/blob/master/docs/benchmarks/session-pss-2026-12-21.md)。于 Linux x86-64（Intel Core Ultra X9 388H、16 CPUs、Linux 7.3.6、glibc 2.44、Rust 1.99.1）比较 `0e21bac71` 与 `a0e9d2a13`。模型回复为**脚本模拟**，代理循环、工具（`bash`、`read`、`agentgrep`）、终端与守护进程皆为真实组件。此数据**不是**跨工具对比，亦不含远端网关与外部推理。

| 工作负载 | 优化前（MiB/新增） | 优化后（MiB/新增） | 变化 | 优化后 1 个会话 | 优化后 10 个会话 |
| :--- | ---: | ---: | ---: | ---: | ---: |
| **本地无头，5 回合** | 0.61 | **0.62** | +0.02 | 56.24 MiB | 61.84 MiB |
| **无服务器无头，5 回合** | 0.49 | **0.48** | -0.01 | 52.93 MiB | 57.64 MiB |
| **本地终端，5 回合** | 7.09 | **6.95** | -0.14 | 93.98 MiB | 156.32 MiB |
| **无服务器终端，5 回合** | 7.87 | **6.92** | -0.95 | 92.99 MiB | 155.06 MiB |
| **本地终端，无回合** | 6.39 | **6.10** | -0.29 | 85.19 MiB | 140.66 MiB |
| **无服务器终端，无回合** | 7.08 | **6.31** | -0.77 | 84.13 MiB | 140.56 MiB |

驱动这波改善的关键工程手段包含：将 TLS/HTTP 初始化移至短生命周期线程（原生根证书原本会产生 4,567,752 bytes 分配流量并让 glibc 页面常驻）、去重不可变静态表（登录目录 8→1、兼容供应商目录 12→1、Unicode 大小写表 2→1，每进程 dirty relocation 页从 3,600 KiB 降至 3,376 KiB）、将 companion 调度线程上限设为 4（16 核主机上由 18 条降至 6 条），以及终端启动时跳过未使用的 CLI 子命令构建。

### B. 2026 年 12 月 20 日 — 无头与终端 PSS

来源：[`docs/benchmarks/session-pss-2026-12-20.md`](https://github.com/1jehuang/jcode/blob/master/docs/benchmarks/session-pss-2026-12-20.md)。同套脚本化方法比较 `c9516e5e0` 与 `9e33c884f`：

| 工作负载 | 优化前（MiB/新增） | 优化后（MiB/新增） | 降幅 | 优化后 1 / 10 个会话 |
| :--- | ---: | ---: | ---: | ---: |
| **无头，5 回合** | 1.41 | **0.67** | -52% | 56.09 / 62.02 MiB |
| **本地终端，5 回合** | 8.89 | **7.21** | -19% | 94.25 / 159.09 MiB |
| **全新本地终端** | 7.49 | **6.55** | -13% | — / 145.01 MiB |
| **全新无服务器终端** | 8.01 | **7.19** | -10% | — / 148.90 MiB |

优化来自目录比对后跨会话共享工具定义、消除重复的客户端对话记录，以及复用终端前一帧而非保留第三份副本。

### C. 2026 年 10 月 21 日 — 早期跨工具实机模型快照

来源：`README.md` `<details>` 区块（commit `e168c36c` 的 `scripts/bench_headless_memory.py`）。请勿与上方 12 月的脚本化 PSS 混用：

| 工具 | 首次会话内存 | 每新增会话内存 | 相较 jcode 倍率 | 首次可输入时间（10 次启动） |
| :--- | ---: | ---: | ---: | ---: |
| **jcode** | **71.3 MB** | **~3.3 MB** | 基准 | **19.1 ms**（基准） |
| **OpenCode** | 637.1 MB | ~5.9 MB | 1.8× | 1047.9 ms（慢 54.9×） |
| **pi** | 84.0 MB | ~79.6 MB | 24.1× | 596.4 ms（慢 31.2×） |
| **Claude Code** | 272.9 MB | ~169.3 MB | 51.3× | 3512.8 ms（慢 183.9×） |
| **Codex CLI** | 398.6 MB | ~194.1 MB | 58.8× | 905.8 ms（慢 47.4×） |

> **旧版图表提醒：** 仓库内仍留有一张早期静态图 `assets/demos/jcode-vs-claude-code.png`，上面标示的是较旧的单机数据（`67 MB` 二进制、`30 MB` 待机 RAM、`8 ms` 启动、10 会话 `~970 MB` vs. Claude Code `213 MB`、`203 MB`、`124 ms`、`~2+ GB`）。引用时切勿将该旧图数据与 10 月 21 日或 12 月 20–21 日的基准混淆。

---

## 7. 内置 Agent Skill：`optimization`

除了代理框架本身，jcode 亦在 [`1jehuang/jcode`](https://github.com/1jehuang/jcode) 内置了性能优化 Skill：[`.jcode/skills/optimization/SKILL.md`](https://github.com/1jehuang/jcode/blob/master/.jcode/skills/optimization/SKILL.md)。该文件规范了性能、延迟、吞吐量与内存优化的标准流程：先定义目标指标、完整测量、归因瓶颈、以静态分析验证，并优先处理宏观优化再进入微调。其 `allowed-tools` 清单涵盖 `bash, read, write, grep, agentgrep, batch, todo`，正好对应项目自身推进 PSS 优化的开发节奏。

---

## 8. 技术名词速查表（Glossary）

| 术语 / 缩写 | 白话说明 |
| :--- | :--- |
| **TUI** | 终端用户界面（Terminal User Interface），直接在终端内绘制全屏交互画面，不依赖浏览器或 Electron。 |
| **Daemon** | 守护进程；通过 `setsid()` 独立于单一终端标签页的长期后台服务进程（`jcode serve`）。 |
| **Unix Socket** | Linux 与 macOS 上以本地文件路径（`/run/user/$UID/jcode.sock`）进行高速进程间通信（IPC）的接口。 |
| **Named Pipe** | 命名管道；Windows 上用来连接终端客户端与 jcode 守护进程的对应 IPC 机制。 |
| **PSS** | 比例集合大小（Proportional Set Size）；Linux `/proc/<pid>/smaps_rollup` 指标，会按比例摊分多个进程共享的内存页。 |
| **RSS** | 常驻集合大小（Resident Set Size）；单个进程映射到的总内存页数，在多进程共享架构下容易重复计算。 |
| **KV Cache** | 键值缓存 / 提示词缓存；供应商端复用重复的提示词前缀，以降低延迟与 token 成本。 |
| **MCP** | Model Context Protocol；连接外部工具服务器的开放协议，在 jcode 守护进程内由多个会话共享连接池。 |
| **`ratatui`** | 知名的 Rust TUI 库；jcode 在 `vendor/ratatui-jcode/{ratatui-core,ratatui-widgets}` 内置定制化分支。 |
| **ONNX** | 开放神经网络交换格式；过去用于本地嵌入模型的推理格式，目前已从 jcode 默认构建中移除。 |
| **Self-Dev `/reload`** | 自我开发热重载指令；让守护进程在相同 socket 路径调用 `exec` 切换至刚编译好的新二进制文件。 |
| **Swarm Fan-out** | Swarm 扇出；由单一 depth-0 根协调者并行生成工作者代理，且仅限一层深度（不可再生成孙代理）。 |
| **Headless Mode** | 无头模式；不启动交互式终端界面，直接通过 CLI 或 bridge 执行任务（例如 `jcode run`）。 |
| **`Jev`** | TypeSafe 提供的类型化相关性决策 API，jcode 用它取代本地向量嵌入与生成式重排器来执行记忆召回。 |
| **MiB / MB** | 二进制兆字节（`1,048,576` bytes，用于 Linux `/proc/<pid>/smaps_rollup` 与 2026 年 12 月 PSS 基准）相对于十进制兆字节（`1,000,000` bytes，用于 2026 年 10 月 README 对比表）。 |

<p class="mfig-source-note"><span class="mfig-source-label">已验证来源</span> <a href="https://github.com/1jehuang/jcode" target="_blank" rel="noopener noreferrer">1jehuang/jcode</a> · <a href="https://jcode.sh" target="_blank" rel="noopener noreferrer">jcode.sh</a> · <a href="https://jcode.sh/docs" target="_blank" rel="noopener noreferrer">jcode Docs</a> · <a href="https://www.ycombinator.com/companies/jcode" target="_blank" rel="noopener noreferrer">Y Combinator: jcode (S26)</a> · <a href="https://github.com/1jehuang/jcode/blob/master/README.md" target="_blank" rel="noopener noreferrer">README.md</a> · <a href="https://github.com/1jehuang/jcode/blob/master/docs/HARNESS.md" target="_blank" rel="noopener noreferrer">docs/HARNESS.md</a> · <a href="https://github.com/1jehuang/jcode/blob/master/docs/MEMORY_ARCHITECTURE.md" target="_blank" rel="noopener noreferrer">docs/MEMORY_ARCHITECTURE.md</a> · <a href="https://github.com/1jehuang/jcode/blob/master/docs/benchmarks/session-pss-2026-12-20.md" target="_blank" rel="noopener noreferrer">session-pss-2026-12-20.md</a> · <a href="https://github.com/1jehuang/jcode/blob/master/docs/benchmarks/session-pss-2026-12-21.md" target="_blank" rel="noopener noreferrer">session-pss-2026-12-21.md</a> · <a href="https://github.com/1jehuang/jcode/releases/tag/v1.11.7" target="_blank" rel="noopener noreferrer">Release v1.11.7</a> · <a href="https://github.com/1jehuang/jcode/blob/master/.jcode/skills/optimization/SKILL.md" target="_blank" rel="noopener noreferrer">.jcode/skills/optimization/SKILL.md</a> — 2026 年 12 月 22 日验证。</p>
