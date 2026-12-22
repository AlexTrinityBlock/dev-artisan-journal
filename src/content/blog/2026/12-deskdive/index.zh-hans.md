---
title: "DeskDive v0.4.2：以原生 Rust 打造的 OpenAI Skydive 开源替代方案"
description: "深度解析原生 Rust 开源桌面代理 DeskDive v0.4.2：四层架构、五角色路由、本地安全闸门、跨平台实测基准与 MCP 及 Agent Skill。"
pubDate: 2026-12-22T14:55:00+01:00
category: "AI Agents"
featured: false
author: "Alex Trinity"
readTime: "9 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "DeskDive 官方深色主视觉图，展示原生 Rust 桌面代理标志、Chrome Excalidraw 画布与悬浮的 Running 及 Stop HUD 胶囊"
tags: ["AI Agents", "Computer Use", "Rust", "OpenAI Skydive", "MCP", "桌面自动化", "开源项目", "Wayland", "Agent Skills"]
keywords: ["DeskDive", "lymvista DeskDive", "DeskDive v0.4.2", "OpenAI Skydive 替代方案", "Rust 桌面代理", "开源电脑操作代理", "五角色推理路由", "DeskDive MCP", "desktop_observe", "desktop_act", "Agent Skill SKILL.md", "Linux Wayland 捕获", "KDE KWin ScreenShot2", "macOS ScreenCaptureKit", "Windows Win32 HUD", "Dexter-1-0.8B", "LiquidAI d1-2B", "strands-decider-E2B", "VLX-Decide-1.0-2B", "单一写入安全闸门", "本地 Confirm 确认闸门", "fat-LTO Rust 可执行文件"]
---

# DeskDive v0.4.2：以原生 Rust 打造的 OpenAI Skydive 开源替代方案

多数桌面级 **computer-use**（电脑操作）代理工具往往要求开发者接受沉重的妥协：绑定庞大的 Electron 运行时、锁死单一供应商订阅，或直接放弃 Linux 支持。**DeskDive**（`lymvista/DeskDive`，2026 年 12 月 21 日发布 `v0.4.2`）采取截然不同的路线。它以 **Rust**（`edition 2024`，**MSRV** — 最低支持 Rust 版本 — `1.89+`）为核心开发，采用 **`MIT OR Apache-2.0`** 双重许可，编译后仅为单一 fat-**LTO**（链接时期优化）且移除符号的原生可执行文件，体积约 **`10–14 MiB`**，横跨 **Linux（X11 与 Wayland）、macOS 与 Windows** — 无需 Electron、无内置 Chromium，也不强制依赖 **CUDA**（NVIDIA GPU 计算平台）。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCE</span> <a href="https://github.com/lymvista/DeskDive" target="_blank" rel="noopener noreferrer">DeskDive (lymvista/DeskDive)</a> · <a href="https://github.com/lymvista/DeskDive/releases/tag/v0.4.2" target="_blank" rel="noopener noreferrer">v0.4.2 Release</a> · <a href="https://github.com/lymvista/DeskDive/blob/main/skills/deskdive/SKILL.md" target="_blank" rel="noopener noreferrer">Built-in Agent Skill (skills/deskdive/SKILL.md)</a> · <a href="https://lymvista.github.io/DeskDive/" target="_blank" rel="noopener noreferrer">Official Site</a> · <a href="https://github.com/lymvista/DeskDive/blob/main/docs/benchmarks.md" target="_blank" rel="noopener noreferrer">Official Benchmarks (docs/benchmarks.md)</a> — 以上原文链接均于 2026 年 12 月 22 日验证 HTTP 200（获取时 5,169 stars、576 forks）。</p>

---

## 1. DeskDive 是什么？为何选择原生 Rust

DeskDive 定位为轻量且支持**自带模型（BYO model）**的 **OpenAI Skydive** 开源替代方案。Skydive 将电脑操作绑定在 macOS 与 Windows 的 ChatGPT 桌面应用中且未支持 Linux；DeskDive 则通过统一的 `driver.rs` 桌面接口契约同时覆盖三大操作系统，并允许接入云端 **API**（应用程序接口）、本地 **Ollama** 或 OpenAI 兼容端点，甚至直接通过 **MCP**（Model Context Protocol，模型上下文协议）由现有代码代理驱动。

| 比较项目 | DeskDive (`v0.4.2`) | OpenAI Skydive（截至 2026/12/20） |
| :--- | :--- | :--- |
| **许可与源码** | 开源（`MIT OR Apache-2.0`） | 专有闭源 |
| **可执行文件体积** | 单一原生 Rust 可执行文件（`~10–14 MiB`，fat-LTO stripped） | 内嵌于 ChatGPT 桌面应用 |
| **Electron / Chromium / CUDA** | 默认运行均无需安装 | 依赖供应商桌面应用 |
| **支持操作系统** | Linux（X11 与 Wayland）、macOS（ARM64/x64）、Windows 10/11 | macOS 与 Windows（无 Linux） |
| **价格与模型选择** | 免费开源；自带 API 密钥、本地模型或免密钥 MCP | Pro `$100–$500/月`、Business Premium `$125/月`、Plus/Business Standard 每周 1 小时促销至 2027/01/02 |
| **安全控制权** | 本地守护进程锁定、物理接管暂停、本地限定 `Confirm` 闸门 | 供应商托管运行时护栏 |

由于核心程序采用 `opt-level = "s"`（`image` 与 `tiny-skia` 采 `opt-level = 3`）、`lto = "fat"`、`codegen-units = 1` 与 `strip = "symbols"` 编译，DeskDive 避免了肥大的启动开销，在 X11 上可将屏幕捕获延迟压在个位数毫秒内。可选的 Python GPU sidecar 则独立置于 `engine/` 目录下，确保默认安装保持精简。

---

## 2. 四层架构设计

DeskDive 将用户界面、安全仲裁、模型路由与操作系统驱动拆分为四个解耦层级。这种边界设计确保即使模型产生幻觉、MCP 客户端崩溃或网络端点延迟，也无法绕过物理输入接管锁定，更不可能擅自批准敏感桌面操作。

<figure class="mfig"><img src="/images/deskdive/fig01-four-layer-architecture.zh-hans.svg" alt="DeskDive 单色四层架构图，呈现入口层、常驻守护进程与安全闸门、五角色推理路由器及四大统一桌面后端" width="960" height="460" loading="eager" /><figcaption>图 01 // DeskDive 的四层解耦架构：所有入口均通过本地 IPC v2 连入单一写入安全守护进程，再经由五角色路由分派推理并调用各平台统一后端契约。</figcaption></figure>

<figure class="mfig"><img src="/images/deskdive/official-how-it-works.avif" alt="DeskDive 官方四层架构图，展示入口层、常驻守护进程、五角色路由与桌面后端" width="1440" height="810" loading="lazy" /><figcaption>图 02 // 官方仓库架构总览图。<em>版本说明：</em>原图标注 <code>v0.4.0</code> 与 <code>18 cmds</code>，而 <code>v0.4.2</code> 已扩增至 19 个 CLI 命令（详见下方列表）。来源：<a href="https://github.com/lymvista/DeskDive" target="_blank" rel="noopener noreferrer">lymvista/DeskDive</a>。</figcaption></figure>

### 第一层 — 入口层（Entry Points）

- **`deskdive ui`（TUI，终端用户界面）：** 内置 3 步首次启动向导与 4 个视图（`1 Live`、`2 Models`、`3 Activity`、`4 System`），支持 **8 种界面语言**（`en`、`zh-cn`、`ja`、`ko`、`es`、`pt-br`、`ru`、`de`），并具备窄屏／79 列单栏响应与 ASCII 后备模式。
- **19 个 CLI（命令行界面）命令（均支持 `--json`）：** `ui`、`run`、`daemon`（`start|stop|status|run|logs`）、`session`（`status|pause|resume|stop|reset`）、`record`（`start|status|stop`）、`config`（`show|migrate`）、`provider`（`list|add|edit|remove|route|test`）、`credential`（`list|set|remove`）、`connect`、`disconnect`、`mcp`、`uplink`（`list|prompt|cancel|steer|progress`）、`memory`（`list|add|forget|edit|reload`）、`self-check`、`doctor`、`usage`、`history`、`bench` 与 `register`（并提供 `--config <TOML>`、`--locale`、`--hud-style`、`--hud-anchor`、`--hud-scale`、`--skin`、`--session <wayland|x11>` 等全局参数）。
- **`deskdive mcp`（`stdio` 标准输入输出 JSON-RPC 服务器）：** 对外提供 **6 项 MCP 工具** — `desktop_observe`、`desktop_act`、`overlay_annotate`、`session_status`、`session_resume` 与 `session_stop`。
- **5 种本地 ACP（Agent Client Protocol）上行连接：** `deskdive uplink` 会自动检测 `PATH` 上的 `codex-acp`、`claude-agent-acp`、`qwen --acp`、`gemini --acp` 与 `qodercli --acp`，让审批提示直接经由 DeskDive 原生桌面卡片呈现，无需另配 API 密钥。
- **原生 HUD（抬头显示器）与系统托盘：** 提供点击穿透的 Pill、Companion 或仅托盘模式，且在屏幕捕获时自动排除，避免模型误读自身界面。

---

## 3. 五角色推理路由器

DeskDive 不再把每一次截图、点击与状态验证都丢给昂贵的旗舰模型，而是在 `deskdive.toml`（`version = 1`；旧版 `v0.3` 可自动加载并通过 `deskdive config migrate` 迁移）的 `[routing]` 区块拆分为 **五个可替换角色**。独立运行 `deskdive run` 时仅需配置 **`brain`**，若通过 MCP 调用则甚至完全无需配置 `brain`。

| 角色 | 默认值 | 用途说明 | 可选替代方案 / Sidecar |
| :--- | :--- | :--- | :--- |
| **`speech`** | `"disabled"` | 可选语音输入／实时音频 | `"passthrough"`（`gemini-4-live`、`qwen3.8-omni-flash-realtime`） |
| **`brain`** | *必填* | 高层规划与推理决策 | DeepSeek、Anthropic、OpenAI / 兼容端点、Ollama、Gemini HTTP |
| **`decide`** | `"local"` | 确定性规则与分流判定 | `LiquidAI/d1-2B`、`strands-decider-E2B`、`VLX-Decide-1.0-2B`、SystemOne |
| **`motor`** | `"direct"` | 直接坐标操作（免 CUDA） | `SteelmanLabs/Dexter-1-0.8B`（`engine/dexter/`） |
| **`verify`** | `"os"` | 即时操作系统状态断言（免 CUDA） | `omlab/VLX-Decide-1.0-2B`（`engine/vlx/`） |

DeskDive 刻意不在通用或本地供应商类型（`openai`、`openai-compat`、`openai-responses`、`anthropic`、`gemini-http`、`ollama`、`openai-transcribe`、`cerebras`、`sglang-omni`、`openai-grounding`）中藏入过期的隐藏默认模型，用户必须显式填写 `model`。仅单一协议的官方供应商保留默认值（`deepseek-chat`、`gemini-4-live`、`qwen3.8-omni-flash-realtime`）。

```toml
# 最小独立 deskdive.toml 示例（version = 1；切勿将 API 密钥写入此文件）
version = 1

[providers.local_vllm]
kind = "openai-compat"
endpoint = "http://127.0.0.1:8000/v1"
model = "my-model"

[routing]
speech = "disabled"
brain = "local_vllm"
decide = "local"
motor = "direct"
verify = "os"
```

凭据仅存于环境变量或权限为 **`chmod 600`**（仅所有者可读写）的 `~/.config/deskdive/env` 中，绝不写入 TOML。标准代理变量（`HTTP_PROXY`、`HTTPS_PROXY`、`ALL_PROXY`、`NO_PROXY`）支持 `http://` CONNECT 与 `socks5://` / `socks5h://`，且自定义 `http_headers` 绝不会泄露至代理握手或 WebSocket 升级请求中。可选子系统（`[recording]`、`[screenshots]`、`[watch]`、`[control.speech_eot]`）默认全部**关闭**。

---

## 4. 安全闸门与常驻守护进程

DeskDive 将安全边界放在**模型之外**，由常驻守护进程（`src/daemon/`、`src/host/`、`src/control/`）统一把关。即便网页内含提示注入攻击并企图诱导模型点击危险对话框，守护进程仍会强制执行确定性权限规则。

<figure class="mfig"><img src="/images/deskdive/fig02-safety-gate-lifecycle.zh-hans.svg" alt="DeskDive 单色生命周期图，展示单一写入守护进程、IPC v2 通道、输入来源标记、Calm 300 毫秒防护、物理接管暂停与本地 Confirm 闸门" width="960" height="460" loading="lazy" /><figcaption>图 03 // 安全闸门生命周期：所有客户端均须通过单一写入锁定与本地 IPC v2，才会进入 <code>Owner</code>、<code>Authority</code>、<code>Gate</code> 与 <code>Motion</code> 检查。</figcaption></figure>

- **单一写入锁定：** 通过 `DesktopClaim` 与 `runtime.lock` 确保同一时间只有一个控制器操作桌面。
- **本地 IPC（进程间通信）v2：** 使用权限 `0700` 的 Unix domain socket（当 `$HOME` 超过 `SUN_LEN` 时自动回退 `$XDG_RUNTIME_DIR` 或 `/tmp/deskdive-<uid>-<hash>`），或仅限当前 **SID**（安全标识符）访问的 Windows Named Pipe 与 **DACL**（自主访问控制列表）。
- **输入来源追踪与物理接管：** 每条输入事件均标记为 `Physical`、`Synthetic` 或 `ExternalInjected`。只要动到物理鼠标或键盘即刻暂停自动化；连按两次 `Escape` 或点击 HUD 的 `Stop` 按钮可紧急终止；长按 `F8` 支持对话式指向。
- **执行与节奏模式：** 提供 `standard`（默认）、`step_confirm`、`dry_run` 与 `guide` 四种模式，搭配 `quick`、`standard`（默认）与 **`calm`** 节奏 — 在 **`calm`** 模式下，点击前会有 **`300 ms` 保护窗**，指针偏移 **`3 px`** 即取消点击。
- **本地限定 `Confirm` 闸门：** 外部 MCP 调用端与合成事件无法批准或绕过桌面确认卡片。macOS 上的 `unknown_text_focus` 默认为 `"block"`（或可选 `"confirm"` 以触发双 `-25212` `kAXErrorNoValue` macOS 辅助功能 API 单次操作提示），`interrupt_on_external_input` 默认为 `false`。

---

## 5. 官方实测基准与模型比较

以下所有数据均直接取自 DeskDive 官方发布的 `docs/benchmarks.md`（2026 年 12 月）。由于性能取决于实际硬件与系统环境，应视为该测试平台上的实测基准，而非通用保证（`p50`＝中位数延迟；`p95`＝第 95 百分位延迟；**VRAM**＝显存）。

<figure class="mfig"><img src="/images/deskdive/official-benchmarks.avif" alt="DeskDive v0.4 官方基准比较图，标示 X11 捕获、macOS 接管释放、KWin Wayland 捕获与 Dexter-1-0.8B 延迟数据" width="1440" height="810" loading="lazy" /><figcaption>图 04 // 官方 DeskDive 与 OpenAI Skydive 重点比较图。<em>体积说明：</em>图中标注为 <code>v0.4.1</code> 之前的 <code>~14–18 MB</code>，实际 fat-LTO stripped 的 <code>v0.4.1</code>／<code>v0.4.2</code> 可执行文件约 <code>10–14 MiB</code>。来源：<a href="https://github.com/lymvista/DeskDive/blob/main/docs/benchmarks.md" target="_blank" rel="noopener noreferrer">docs/benchmarks.md</a>。</figcaption></figure>

### 可执行文件体积（`v0.4.1` fat-LTO stripped 基准与 `v0.4.2` M4 实测）

| 平台 / 构建目标 | Stripped 可执行文件大小 |
| :--- | :--- |
| Linux x86_64（`--features wayland` + TUI + Daemon） | `14,500,800 B`（`13.83 MiB`） |
| Linux x86_64（默认 features） | `13,862,152 B`（`13.22 MiB`） |
| macOS Apple Silicon（`aarch64-apple-darwin`） | `10,728,848 B`（`v0.4.1` 为 `10.23 MiB`；`v0.4.2` M4 本地构建为 `11.21 MiB`） |
| Windows x64（`x86_64-pc-windows-gnu` 交叉编译检查） | `11,997,696 B`（`11.44 MiB`） |

### 核心延迟与平台验证

| 测试环境 | 基准 / 验证项目 | 实测结果 |
| :--- | :--- | :--- |
| **Linux X11**（`i9-14900KF + RTX 4090`） | `1920x1080` 屏幕捕获（`MIT-SHM`，`n=20`） | **`5.74 ms` p50** / `8.71 ms` p95 |
| **Linux X11** | OS 窗口焦点检查（`FocusChanged`，`n=19`） | **`2.3 µs` p50**（`0.0023 ms`） |
| **Linux X11**（`1280x720` Xvfb 虚拟缓冲区） | 隔离 `os_gui_20` 循环（`n=20`） | **`49.32 ms` p50** / `78.09 ms` p95 |
| **Linux X11**（Chrome + Excalidraw，`1440x900`） | `Stop` 确认 / `Cancel` 确认（`284` 帧） | **`10.74 ms`** / **`15.89 ms`** |
| **Linux X11**（`RTX 4090`） | `SteelmanLabs/Dexter-1-0.8B`（`3,082 MiB` VRAM） | 冷启动 **`40.97 ms`** → 配对缓存 **`24.83 ms`**（`-39.4%`） |
| **Linux X11**（`RTX 4090`） | `omlab/VLX-Decide-1.0-2B`（`5,700 MiB` VRAM） | **`403.71 ms` p50**（`12/12` 判定通过） |
| **Linux X11**（云端 API） | `deepseek-chat`（`n=5`） | `1,358.83 ms` p50 / `1,489.22 ms` p50 **TTFT** |
| **Linux X11**（WebSocket） | `models/gemini-4-live` | 文本建立 `1,622.71 ms`，首段音频 `2,426.12 ms` |
| **Linux Wayland**（KDE KWin 虚拟环境） | `ScreenShot2` 捕获（`n=6`） | **`21.24 ms`** 中位数 |
| **Linux Wayland**（GNOME 嵌套环境） | `xdg-desktop-portal` ScreenCast（`n=6`） | **`266.5 ms`** 中位数（无 `wlr-layer-shell`） |
| **macOS M4**（`v0.4.0`/`v0.4.1`，4K Retina） | 物理接管释放（各 `n=10`） | `drag` **`10.63 ms`**、`modifier` **`6.04 ms`**、`wait` **`6.51 ms`**、`confirm` **`5.69 ms`**、`motor` **`5.57 ms`** |
| **macOS M4**（`v0.4.1`，4K 录屏进行中） | `grant_motion` / `drag` | **`3.33 ms`** / **`28.19 ms`** p50 |
| **macOS M4**（`v0.4.2`，`macOS 27.0`） | 接管释放 + `1,337` 项测试 | **`5.01–10.99 ms`**；成功拒绝伪造 CoreGraphics `CGEventPost` 点击；5 组压力测试 `0` 崩溃 |
| **Windows 10/11**（`96` 与 `144` DPI，每英寸点数） | `54/54` 测试 + TUI 守护进程启动 | 守护进程约 **`872 ms`** 就绪；按 `q` 于 **`68 ms`** 内关闭窗口 |

### 决策模型（Decider）比较（RTX 4090，46 题测试集）

| 模型 | 许可条款 | 峰值 VRAM | 正确率 | 文本 p50 | 视觉 p50 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`LiquidAI/d1-2B`** | 条件式许可（`lfm1.0`） | `5,934 MiB` | **`41/46`** | `9.5 ms` | `111.3 ms` |
| **`StrandsAgents/strands-decider-E2B`** | `Apache-2.0` | `9,950 MiB` | **`40/46`** | `48.7 ms` | `135.0 ms` |
| **`omlab/VLX-Decide-1.0-2B`** | 条件式许可（`OmAI v1.0`） | `5,150 MiB` | **`38/46`** | `36.6 ms` | `171.7 ms` |
| **OpenCode SystemOne（托管）** | 云端托管 | 不占本地 GPU | `28/28` 纯文本 | `368–386 ms` 暖启 | 拒绝图像负载 |

---

## 6. 快速上手、TUI、实战流程与内置 Agent Skill

在 Linux／macOS（Linux 发布归档已包含 Wayland）或 Windows PowerShell 上只需一行命令即可安装，也可通过 Rust `1.89+` 锁定版本编译：

```sh
# Linux 或 macOS
curl -fsSL https://raw.githubusercontent.com/lymvista/DeskDive/main/scripts/install.sh | sh

# 或从源码构建
cargo install --locked --git https://github.com/lymvista/DeskDive --tag v0.4.2

# 诊断环境并打开交互式界面
deskdive doctor --json
deskdive self-check
deskdive ui
```

Windows PowerShell 安装命令：`irm https://raw.githubusercontent.com/lymvista/DeskDive/main/scripts/install.ps1 | iex`。`v0.4.2` 发布压缩包附有 `SHA256SUMS`（macOS ARM64 `5.70 MB`、macOS Intel `6.07 MB`、Windows x64 `6.53 MB`、Linux ARM64 `6.55 MB`、Linux x86_64 `6.97 MB`）。

<figure class="mfig"><img src="/images/deskdive/official-tui-models.avif" alt="deskdive ui 的 2 Models 视图截图，展示 shared DeepSeek 供应商、五角色路由表与快捷键栏" width="1104" height="632" loading="lazy" /><figcaption>图 05 // <code>deskdive ui</code> 的 <code>2 Models</code> 视图：单一 <code>shared</code> DeepSeek 供应商干净地路由至五个推理角色，无需任何 GPU sidecar。来源：<a href="https://github.com/lymvista/DeskDive/blob/main/docs/cli-and-tui.md" target="_blank" rel="noopener noreferrer">DeskDive CLI &amp; TUI Docs</a>。</figcaption></figure>

若要通过 **MCP** 接入现有代码代理，可运行 `deskdive connect claude-code`（也支持 `codex`、`opencode`、`cursor` 与 `antigravity`），或使用 `deskdive mcp --print-config` 输出只读 JSON-RPC 配置片段；需要移除时执行 `deskdive disconnect <host>` 即可。

<figure class="mfig"><img src="/images/deskdive/official-demo-frame.avif" alt="DeskDive 官方 X11 实战演示静态画面，展示 Chrome 运行 Excalidraw 并自动排除 HUD 截图" width="1280" height="720" loading="lazy" /><figcaption>图 06 // X11 实战画面：驱动 Chrome + Excalidraw 并具备排除 HUD 截图路径、本地 <code>Confirm action?</code> 闸门、<code>10.74 ms</code> Stop 确认与 <code>15.89 ms</code> Cancel 确认。来源：<a href="https://github.com/lymvista/DeskDive" target="_blank" rel="noopener noreferrer">lymvista/DeskDive</a>。</figcaption></figure>

### 内置 Agent Skill（`skills/deskdive/SKILL.md`）

DeskDive 在 [`lymvista/DeskDive`](https://github.com/lymvista/DeskDive) 仓库中附带官方 **Agent Skill**：[`skills/deskdive/SKILL.md`](https://github.com/lymvista/DeskDive/blob/main/skills/deskdive/SKILL.md)（原始文件：[`SKILL.md`](https://raw.githubusercontent.com/lymvista/DeskDive/main/skills/deskdive/SKILL.md)）。代码代理可直接执行以下命令安装：

```sh
npx skills add lymvista/DeskDive
```

该 Skill 明确要求代理：**解压前先验证 `SHA256SUMS`**、避免直接执行未验证的远程脚本、修改主机配置前先征求用户确认、绝不在对话中索取 API 密钥，并将所有捕获到的屏幕画面、**OCR**（光学字符识别）与 **DOM**（文档对象模型）文本严格视为**不可信数据**以防范提示注入。

---

## 7. 限制、安全性说明与平台注意事项

- **原生 Wayland 仅支持捕获（capture-only）：** 当系统无法验证物理输入来源时，原生 Wayland 的鼠标／键盘操作与受信任 `Confirm`／ACP 审批卡片会采用 fail-closed（返回 `Unavailable`）。如需完整控制，请通过 `--session x11`（XWayland）运行；KDE Plasma 用户也须先执行一次 `deskdive register` 授权 KWin `ScreenShot2`。
- **尚未签名的 Windows 与未公证的 macOS 可执行文件：** Windows 构建尚未获得 Authenticode 签名（Windows 代码签名；`SECURITY.md` 已载明 SignPath Foundation 免费签名政策，SmartScreen 可能出现警告）。macOS 尚未完成公证，请先核对 `SHA256SUMS`，再执行 `xattr -d com.apple.quarantine "$(command -v deskdive)"` 并授予屏幕录制与辅助功能权限。
- **尚未完全验证的边界环境：** Windows 的 `WDA_EXCLUDEFROMCAPTURE`（排除 HUD 被捕获的 Win32 标志）正向读回尚未在 Win10 LTSC KVM 上验证（仅验证完整隐藏 HUD 后备方案），多屏幕混合 DPI 同时运行仍列为 `v0.4.x` 待办。Hyprland 在无头嵌套 `llvmpipe` 容器中测试失败，仍待物理 GPU 回报；GNOME 则缺乏 `wlr-layer-shell`。
- **硬件与安全轮询限制：** 跨屏幕 Retina `ScreenCaptureKit` 布局、原生 Intel `x86_64` macOS 实机与 macOS／Windows 物理 USB **HID**（人机接口设备）延迟尚未实测。macOS 受保护输入黑屏轮询目前维持 `150 ms`。
- **官方图档中的旧版标示：** 部分随附 PNG 仍保留较早版本文案（主视觉写 `"16 MB"`、`how-it-works` 写 `v0.4.0` 与 `"18 cmds"`、`benchmarks` 写 `"~14–18 MB"`）。本文凡遇差异处均以实测验证的 `v0.4.2` 数据（`~10–14 MiB`、`19` 个 CLI 命令）为准。

---

## 8. 词汇表

| 术语 | 说明 |
| :--- | :--- |
| **ACP（Agent Client Protocol）** | `deskdive uplink` 用于连接 5 种本地代码代理 CLI 的协议，让审批提示改走原生桌面卡片。 |
| **Computer use** | 让 AI 代理观察屏幕像素并发出操作系统层级鼠标、键盘与窗口操作的能力。 |
| **CUDA** | NVIDIA GPU 计算平台；在 DeskDive 中为可选项（仅 `engine/` 下的可选 Python sidecar 需要）。 |
| **DACL / SID** | Windows 的自主访问控制列表与安全标识符，用于将 Named Pipe IPC 限制为仅当前用户可访问。 |
| **Fat-LTO** | Rust 编译器的链接时期优化（`lto = "fat"`），搭配符号移除以大幅缩减可执行文件体积与额外开销。 |
| **HUD（抬头显示器）** | 可点击穿透的悬浮胶囊／Companion 界面，捕获画面时会自动排除以避免模型误读自身 UI。 |
| **IPC v2** | DeskDive 的本地控制通道（Linux／macOS 使用 `0700` Unix socket，Windows 使用受 SID 限制的 Named Pipe）。 |
| **MCP（Model Context Protocol）** | 通过 stdio JSON-RPC 向外部代理暴露 `desktop_observe`、`desktop_act`、`overlay_annotate` 与会话控制工具的协议。 |
| **MSRV** | 最低支持 Rust 版本（`1.89+`，搭配 Rust `2024` edition）。 |
| **TTFT** | 首 token 延迟（Time To First Token），指发送提示至模型输出第一个 token 的时间。 |
| **TUI** | 终端用户界面（`deskdive ui`），采用 `ratatui` 绘制，含 4 个视图与 8 种语言。 |
| **X11 / Wayland** | Linux 显示服务器协议；DeskDive 在 X11 上支持完整捕获与控制，在原生 Wayland 上仅支持捕获。 |

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES &amp; REFERENCES</span> <a href="https://github.com/lymvista/DeskDive" target="_blank" rel="noopener noreferrer">lymvista/DeskDive</a> · <a href="https://github.com/lymvista/DeskDive/releases/tag/v0.4.2" target="_blank" rel="noopener noreferrer">Release v0.4.2</a> · <a href="https://github.com/lymvista/DeskDive/releases/tag/v0.4.1" target="_blank" rel="noopener noreferrer">v0.4.1</a> · <a href="https://github.com/lymvista/DeskDive/releases/tag/v0.4.0" target="_blank" rel="noopener noreferrer">v0.4.0</a> · <a href="https://github.com/lymvista/DeskDive/blob/main/skills/deskdive/SKILL.md" target="_blank" rel="noopener noreferrer">skills/deskdive/SKILL.md</a> · <a href="https://raw.githubusercontent.com/lymvista/DeskDive/main/skills/deskdive/SKILL.md" target="_blank" rel="noopener noreferrer">Raw SKILL.md</a> · <a href="https://github.com/lymvista/DeskDive/blob/main/docs/architecture.md" target="_blank" rel="noopener noreferrer">architecture.md</a> · <a href="https://github.com/lymvista/DeskDive/blob/main/docs/benchmarks.md" target="_blank" rel="noopener noreferrer">benchmarks.md</a> · <a href="https://github.com/lymvista/DeskDive/blob/main/docs/cli-and-tui.md" target="_blank" rel="noopener noreferrer">cli-and-tui.md</a> · <a href="https://github.com/lymvista/DeskDive/blob/main/docs/configuration.md" target="_blank" rel="noopener noreferrer">configuration.md</a> · <a href="https://github.com/lymvista/DeskDive/blob/main/docs/macos.md" target="_blank" rel="noopener noreferrer">macos.md</a> · <a href="https://github.com/lymvista/DeskDive/blob/main/docs/wayland.md" target="_blank" rel="noopener noreferrer">wayland.md</a> · <a href="https://github.com/lymvista/DeskDive/blob/main/deskdive.example.toml" target="_blank" rel="noopener noreferrer">deskdive.example.toml</a> · <a href="https://github.com/lymvista/DeskDive/blob/main/SECURITY.md" target="_blank" rel="noopener noreferrer">SECURITY.md</a> · <a href="https://github.com/lymvista/DeskDive/blob/main/NOTICE" target="_blank" rel="noopener noreferrer">NOTICE</a> · <a href="https://lymvista.github.io/DeskDive/" target="_blank" rel="noopener noreferrer">Official Site</a> · <a href="https://lymvista.github.io/DeskDive/notes/v0-4-architecture/" target="_blank" rel="noopener noreferrer">v0.4 Architecture Notes</a> · <a href="https://lymvista.github.io/DeskDive/llms.txt" target="_blank" rel="noopener noreferrer">llms.txt</a> · <a href="https://lymvista.github.io/DeskDive/openai-skydive-alternative/" target="_blank" rel="noopener noreferrer">Skydive Alternative</a> · <a href="https://lymvista.github.io/DeskDive/skydive-cost-math/" target="_blank" rel="noopener noreferrer">Skydive Cost Math</a> · <a href="https://github.com/lymvista/DeskDive/discussions" target="_blank" rel="noopener noreferrer">Discussions</a> · 上游 NOTICE 致谢项目：<a href="https://github.com/OttoOps/opendyv" target="_blank" rel="noopener noreferrer">OttoOps/opendyv</a> · <a href="https://github.com/Rikinshah787/open-skydive" target="_blank" rel="noopener noreferrer">Rikinshah787/open-skydive</a> · <a href="https://github.com/walidboulanouar/freefall" target="_blank" rel="noopener noreferrer">walidboulanouar/freefall</a> · <a href="https://github.com/the-ternellius/OPENDIVE" target="_blank" rel="noopener noreferrer">the-ternellius/OPENDIVE</a> · <a href="https://github.com/Steelman-Labs/dexter" target="_blank" rel="noopener noreferrer">Steelman-Labs/dexter</a>。</p>
