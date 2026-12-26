---
title: "AI 编程代理的统一多账号管理设计灵感：解析 agent-hud-open 架构"
description: "拆解开源本地优先项目 jazzenchen/agent-hud-open（Rust + Tauri 2）如何在不覆盖登录状态、不锁死界面的前提下，统一管理 29 个 AI 编程代理的额度、Token 与会话。"
pubDate: 2026-12-26T14:30:00+01:00
category: "Architecture"
tags: ["AI Agents", "Multi-Account", "Rust", "Tauri", "Security", "Local-First", "Architecture"]
cardImage: "./cover.webp"
cardImageAlt: "agent-hud-open 本地浏览器工作台界面，按项目分组显示 Claude Code、Codex、Antigravity 与 DeepSeek 会话，并呈现实时工具调用授权卡片与额度环。"
readTime: "10 分钟阅读"
featured: false
author: "Alex.Hsiao"
---

# AI 编程代理的统一多账号管理设计灵感：解析 agent-hud-open 架构

当开发者同时使用两个以上的 AI 编程代理——例如工作订阅的 Claude Code、个人方案的 Codex、整合 SuperGrok 的 Cursor，以及用来实验的 Antigravity——账号与额度管理很快就变得支离破碎。每个工具把凭据放在不同目录、采用互不兼容的限额窗口，还可能因为轮询方式不当而触发 token 轮换、直接把你登出。**[agent-hud-open](https://github.com/jazzenchen/agent-hud-open)**（Apache-2.0，截至 2026 年 12 月 25 日最新版本为 `v0.7.21`）是一个本地优先的 **HUD（Heads-Up Display，抬头显示器）**——始终置顶、低存在感的屏幕浮层界面，不用切换窗口即可掌握状态、额度与授权提示——横跨 **29 个编程代理**。与其只把它当作桌面小工具，更值得把它当成**统一多账号管理架构**的实战范本。

<p class="mfig-source-note"><strong>原始资料来源：</strong> <a href="https://github.com/jazzenchen/agent-hud-open">jazzenchen/agent-hud-open</a>（GitHub，Apache-2.0，最新版本 <a href="https://github.com/jazzenchen/agent-hud-open/releases/tag/v0.7.21">v0.7.21</a>） · <a href="https://github.com/jazzenchen/agent-hud-open/blob/main/docs/accounts.md">Account Usage Ownership (<code>docs/accounts.md</code>)</a> · <a href="https://github.com/jazzenchen/agent-hud-open/blob/main/docs/platform-architecture.md">Platform Architecture</a> · <a href="https://github.com/jazzenchen/agent-hud-open/blob/main/docs/performance.md">Performance &amp; Footprint</a> · <a href="https://github.com/jazzenchen/agent-hud-open/blob/main/docs/data.md">Data &amp; Privacy</a> · <a href="https://github.com/jazzenchen/agent-hud-open/blob/main/docs/local-network.md">Local Network Protocol</a> · <a href="https://agenthud.app">agenthud.app</a></p>

<figure class="fig">
<img src="/images/agent-hud-open/workbench.avif" alt="agent-hud-open 本地浏览器工作台，按项目分组呈现 Claude Code、Codex、Antigravity 与 DeepSeek 会话、Deny/Allow 授权卡片与左下角额度环" width="1200" height="879" loading="lazy" decoding="async" />
<figcaption>本地浏览器工作台（由 <code>127.0.0.1</code> 提供服务）按项目分组显示 Claude Code、Codex、Antigravity 与 DeepSeek 会话，并呈现实时工具调用 Deny/Allow 卡片与左下角额度环。图片来源：<a href="https://github.com/jazzenchen/agent-hud-open/blob/main/docs/art/workbench.png"><code>docs/art/workbench.png</code></a>。</figcaption>
</figure>

## 为什么多账号管理比想象中困难？

简陋的多账号仪表板通常会踩中三个可预见的坑：

1. **全局锁竞争（Lock Contention）：** 若同一个收集器一边扫描本地对话记录、一边发起远端额度查询，只要单一供应商超时或某个 **CLI（命令行界面）** 子进程卡住，整个 UI 的状态指示就会跟着冻结。
2. **破坏性的凭据处理：** 替 CLI 工具代调用 **OAuth**（开放授权）refresh 端点或改写认证文件，可能悄悄触发 refresh token 轮换，导致开发者正在使用的工具被强制登出。
3. **重复计算与混合币种：** 同一组订阅经常通过多个客户端曝光（例如桌面版、CLI 与 **IDE — 集成开发环境** 扩展），而费用来源则同时涵盖美元（USD）与人民币（CNY）的官方方案与中转站。

`agent-hud-open` 在架构层级正面解决这三个问题：它采用 **Tauri 2**（结合 Rust 后端与操作系统原生 webview——macOS/Linux 使用 WebKit、Windows 使用 WebView2，不像 Electron 内置整包 Chromium 的跨平台桌面框架），并以严格分层的 11 个 Rust crate 工作区组织核心逻辑。

## 分层 Rust 工作区与严格的操作系统边界

在 `src/crates/` 下，工作区将纯账务逻辑与操作系统适配器彻底切开：

- **`core`：** 本地记录摄取、**SQLite**（通过内置 `rusqlite` 0.40.2 的嵌入式关系数据库）账本、额度计算、计价与投影。
- **`platform`：** 各供应商账号协议与操作系统适配层（`macos`、`windows`、`linux`）。
- **`runtime`：** 单一组合拥有者，负责协调记录摄取、账号快照与数据投影。
- **`host` 与 `hud`：** Tauri 2 窗口宿主、版面规则、内置 **MCP（Model Context Protocol，模型上下文协议）** 服务器（让 AI 代理能发现工具并与外部系统互通的开放标准，使用 `@modelcontextprotocol/server` v2.3.1、`2026-07-28` 规范）与 bot 规则。
- **辅助 crates：** `agents`、`engine`、`l10n`、`lan`、`messaging`、`share`。
- **独立 ACP 工作区：** `src/apps/acp` 实现 **ACP（Agent Client Protocol，代理客户端协议）**（例如 Devin Local 使用），因依赖包启用 `serde_json/preserve_order`，特别隔离为独立 Cargo 工作区。

两个工程护栏非常值得借鉴：第一，**CI（持续集成）** 通过 `pnpm run check:platform` 强制禁止共用代码对操作系统做分支——在 `macos`/`windows`/`linux`/`unix` 模块之外，`#[cfg]` 仅允许选择 `mod` 或 `use` 行，`cfg!()` 的 OS 判断会直接被拒绝。第二，项目对 `tao` 维护了精简补丁（`dfa92ebb8c8400e4d9a404a7bdd5a78cdfdcc890`），让 macOS HUD 面板在分配前完成选择，并确保 Windows/Linux 窗口计数具备原子性。视觉边框光晕则采用 **WGSL（WebGPU Shading Language）** 搭配 **WebGPU** 硬件加速渲染，并提供静态回退方案。

<figure class="fig">
<img src="/images/agent-hud-open/fig01-multi-account-architecture.zh-hans.svg" alt="垂直架构图，展示 platform::accounts 如何以只读隔离方式读取 CODEX_HOME、CLAUDE_CONFIG_DIR 与 Antigravity settings.json，通过非重叠后台任务送入串行 Arc<Value> 快照发布器与 SQLite 账本" width="600" height="900" loading="lazy" decoding="async" />
<figcaption><code>agent-hud-open</code> 的统一多账号数据流：只读多目录隔离交由与 <code>Runtime</code> 锁解耦的非重叠供应商后台任务处理，最终汇入单一串行快照发布器与 SQLite 账本。</figcaption>
</figure>

## 核心蓝图：`platform::accounts`

`docs/accounts.md` 的精髓，在于把**账号额度收集**与**对话记录摄取、界面渲染**彻底解耦。以下三个设计决策可以直接搬进你自己的多账号代理调度器或监控系统：

### 1. 与 `Runtime` 锁解耦的非重叠后台任务

每个供应商在 `platform::accounts` 中拥有**单一、非重叠的后台任务（non-overlapping job）**。网络请求与子进程等待**绝不持有 `Runtime` 或记录收集器的锁**。就算单一供应商超时或卡住，本地会话追踪与其他供应商的额度依然顺畅更新。完成的读数会写入共用缓存，并唤醒单一串行快照发布器，向所有原生窗口分发 **`Arc<Value>`**（Rust 的原子引用计数不可变 JSON 值，可跨线程零深拷贝共用）。没有任何 webview 各自持有轮询计时器或第二套 runtime。

### 2. 只读多目录隔离（绝不覆盖使用中登录）

`agent-hud-open` 不会切换客户端的当前账号，而是将环境变量**仅限定于短暂存在的子进程**：

| 供应商 | 设置字段 | 隔离策略与去重规则 |
| :--- | :--- | :--- |
| **Codex** | `settings.codexHomes` | 接受多组 `CODEX_HOME` 路径（每行一个），仅对该子进程注入 `CODEX_HOME` 并按序读取。会自动去重目录并合并重复订阅身份（含 Pi 的 ChatGPT 登录），但保留相同 email 在不同 workspace 的独立账号。 |
| **Claude Code** | `settings.claudeHomes` | 接受多组 `CLAUDE_CONFIG_DIR` 文件夹，按 `.claude.json` 记录的身份去重（无身份时以文件夹为键）。Claude 桌面版登录会一并读取并按账号合并，但仅代表默认文件夹，不会替代额外新增的文件夹。 |
| **Antigravity** | `settings.antigravityCliSettings` | 通过多个 `settings.json` 文件挂接 CLI 官方状态栏回调（支持 macOS/Linux；Windows 不支持回调）。每个上报的 email 各自独立成账号；切换账号时保留前一个账号的最后观测（5 分钟后标记过期，30 天后失效）。 |

关键原则在于：额外新增的目录**仅作为只读额度来源**，不会切换当前账号、不安装 hook，也不会把额外对话记录混入 Token 统计。

### 3. 跨客户端身份合并（`readBy`）

当同一个订阅同时从多个客户端读取——例如 `claude`、`claude-desktop`、`codex`、`codex-desktop`、`pi`、`antigravity`、`antigravity-ide`、`antigravity-cli`、`cursor`、`grok-bot`——`readBy` 字段会记录所有读取来源，确保界面**只渲染一次**并在设置中标注已合并。这也妥善处理了 xAI 将 Cursor 账号并入 SuperGrok 后，共用周额度不会被重复计算的情况。

## 自适应轮询、退避与过期语义

无节制的轮询很快就会把账号打到限流。`agent-hud-open` 结合了自适应调度与清晰的失败降级策略：

- **活跃与闲置周期加上 Jitter（抖动）：** 有付费对话回合执行时每 **2 分钟** 轮询一次，闲置时每 **3 分钟** 一次——每次读完后都会重新加上 **0–60 秒随机 Jitter**（随机时间偏移），避免多账号或多个客户端同时撞上 API 尖峰。
- **回合结束后 Debounce（防抖）与最小间隔：** 回合结束后等待 **5–15 秒** 再读取（**Debounce**：若期间又有回合结束则顺延，将短时间爆发合并为单次读取），并强制同一供应商两次读取间至少间隔 **60 秒**。
- **60 秒内缓存复用：** 读取 Claude Code 时，若 `.claude.json` 的 `cachedUsageUtilization` 未满 60 秒，会直接采用缓存而不再启动引擎，与引擎自身的缓存 **TTL（存活时间）** 对齐。
- **指数退避（Exponential Backoff）与 `Retry-After`：** 读取失败后会进入**指数退避**（由 60 秒起跳，连续失败时倍增至上限 15 分钟）。若供应商返回 HTTP **`Retry-After`** 响应头（标准服务器指示的重试等待时间），即使手动刷新也会严格遵守，上限为 1 小时。
- **优雅的 `Unread` 失败呈现：** 暂时性失败（离线、超时、忙碌）在最后一次成功读数未满 10 分钟时维持界面不变；永久性错误则立即显示并将上次读数标为过期。失败读数可附上缓存的最后已知窗口（`Reading::failure`），并保留原始时间戳（`.claude.json` 最长可回溯 30 天）。

<figure class="fig">
<img src="/images/agent-hud-open/fig02-polling-backoff-security.zh-hans.svg" alt="垂直流程图，说明自适应轮询周期、随机 Jitter、回合后 Debounce、60 秒缓存复用、指数退避与 Retry-After，以及本地优先安全边界与局域网证书固定" width="600" height="940" loading="lazy" decoding="async" />
<figcaption>轮询状态机与本地优先安全边界：自适应周期、随机 Jitter、回合后 Debounce 与 <code>Retry-After</code> 退避保护上游 API；凭据隔离与证书固定则守住本地与局域网边界。</figcaption>
</figure>

## SQLite 账本、增量摄取与严格币种分离

在 `core` 中，额度观测（含 `plan` 的 `quota_sample`）、键值化用量事件与数值型模型统计桶，和 UI 显示用的 128 条会话尾端彼此分离。**对话正文绝不写入 SQLite 检查点**；回合消息与桌面问题文字仅存在内存中。面对 SQLite 的 **WAL / SHM（Write-Ahead Logging / Shared Memory，预写式日志与共享内存）** 模式，读取端会以只读方式读取既有快照，绝不自行初始化缺失的 WAL/SHM 文件。

为了在数千份日志中维持轻量，摄取管线采用 **31 天增量保留窗口**：仅有 31 天内曾修改或未完成的文件会进入读取队列。文件事件共用 2 秒间距，并辅以每 3 秒一次、最多追踪 64 个活跃日志的 stat-only 检查（解决 macOS 对长生命周期文件描述符延迟通知系统事件的问题），以及每 300 秒一次完整对账。

计费方面，**USD 与 CNY 严格分流**、绝不相加或隐式换算（`metering::ListCost` 明确区分 `currency` 与 `amounts`）。诸如 OpenRouter、New API（`one-api`/`new-api`）、Sub2API 与自定义端点等中转站会自动从客户端配置文件发现，默认停用，须按主机手动开启并独立计价。

<figure class="fig">
<img src="/images/agent-hud-open/statistics.avif" alt="agent-hud-open 统计窗口，显示 47 亿 Tokens、双币种 API 牌价换算 &#36;39,192+ +¥138、8.0 倍方案 ROI、一年每日热力图、模型堆叠柱状图与代理占比环形图" width="1200" height="673" loading="lazy" decoding="async" />
<figcaption>统计视图呈现 4.7B Tokens、双币种分离的 API 牌价等值金额（<code>&#36;39,192+ +¥138</code>）、<code>8.0×</code> 订阅方案 <strong>ROI（投资回报率）</strong>、一年期每日热力图、模型堆叠柱状图与代理占比环形图。图片来源：<a href="https://github.com/jazzenchen/agent-hud-open/blob/main/docs/art/statistics.png"><code>docs/art/statistics.png</code></a>。</figcaption>
</figure>

## 支持的 29 个 AI 编程代理（与官方披露的限制）

README 支持矩阵共列出 **29 个编程代理**，包含 4 个第一梯队（Tier-1）完整整合与 25 个其他客户端，另支持 GLM Coding Plan、OpenCode Go、MiniMax / MiniMax Code 与火山引擎方舟（`arkcli`）等编码方案额度。

### 第一梯队代理（完整功能）

| 代理 | 额度 | 实时状态 | 批准 | 提问 | 回复 | 一键跳回 | 代理消息 |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Claude Code** | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| **Codex** | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| **Antigravity** | ✓ | ✓ | 选用开启 | 选用开启 | 选用开启 | App | 选用开启 |
| **DeepSeek Harness** | 余额 | ✓ | ✓ | ✓ | ✓ | 窗口 | ✓ |

> **项目明确披露的 Antigravity 注意事项：** 两条 Antigravity 路径皆**默认关闭**，须阅读警告并手动启用：
> 1. **`agy` CLI 路径（推荐）：** 符合 Google 条款，但受上游 bug `antigravity-cli#1884`（自 `1.5.17` 起）影响——启动新的 `agy` 进程可能会接管另一个运行中的对话。因此 `agent-hud-open` 仅在*手动刷新*时执行 `agy -p "/usage" --output-format json`，绝不定时轮询。
> 2. **本地 Language Server 路径：** 可解锁桌面版批准、提问与回复，但 Google 支持已声明第三方应用不应调用此内部接口（`antigravity-cli#2053`），存在违反条款导致封号的潜在风险。

### 其余 25 个支持代理（分类摘要）

- **IDE 与桌面助理：** **Cursor**（Token 3.27+、额度、SuperGrok 合并）、**Gemini Desktop**（macOS；需通过辅助功能手动开启额度，标题与消息为加密状态）、**TRAE** / **TRAE CN**（仅会话、无 Token 上报，额度经网页登录或本地读取）、**Qoder** / **Qoder CN** / **QoderWork**（Token、额度、批准、回合与调用数）、**ZCode**（内存内 AES-256-GCM 解密）、**CodeBuddy** / **CodeBuddy CN** / **WorkBuddy**，以及 **Devin**（CLI 与桌面版）。
- **终端与协议原生代理：** **Grok CLI**、**Grok Bot**、**GitHub Copilot CLI**（选用开启）、**OpenCode**、**Kilo Code**、**MiMo Code**、**Kimi**（通过 **KAP — Kimi Agent Protocol**，即 Kimi Code 的跨代理消息传递协议）、**Pi**、**Oh My Pi**、**OpenClaw**、**Hermes Agent**（Nous Portal 额度）、**Factory Droid**（`FACTORY_API_KEY` 额度）、**Qwen Code**、**Cline**（ClinePass 额度）、**Roo Code**、**Goose** 与 **Alma**。

跨代理消息依赖内置的 MCP 服务器运行：一个代理（如 Claude Code）可以请另一个代理（如 Codex）审查变更或开启新会话，且只传递该条消息本身，而非完整对话历史。

## 安全性、隐私与局域网监听器版本差异

多账号工具必然会接触敏感凭据，因此 `agent-hud-open` 采取严格的**本地优先（Local-First）**原则：

- **开源构建零遥测：** 不会上传任何数据，历史记录全部留在本地 SQLite。
- **IPC（进程间通信）凭据隔离：** 认证 token、请求头、供应商原始响应与凭据文件**绝不跨越 Rust 到 React 的 IPC 边界**，也不会出现在错误信息中；只有投影后的账号身份、方案、百分比、重置时间、余额与固定诊断码会进入前端。
- **不轮换他人 Refresh Token：** 为避免将开发者登出原本的 CLI，明确不调用 refresh 端点或改写认证文件的对象包括：**Nous Portal（Hermes）**、**Grok CLI**（`~/.grok/auth.json`）、**Kimi Code**（交由 Kimi 自身本地锁续约）、**Qoder / TRAE / MiniMax Code**，以及 **Antigravity**（CLI 未运行时仅读 `id_token_email` 作标签比对）。
- **严格的 HTTP 与 TLS 设置：** 账号读取器禁用 HTTP 重定向并维持完整 **TLS（传输层安全性）** 验证；仅有选用开启的 Antigravity loopback 客户端会在 `127.0.0.1` 严格范围内绕过系统代理并接受自签证书。
- **隔离的网页登录窗口：** 针对仅限网页读取额度的服务（Qoder、WorkBuddy、TRAE），会打开临时性的纯 HTTPS 窗口，封锁所有 Agent HUD IPC 指令（`foreign`），且仅在成功读到额度后才将 cookies 与浏览器标识信息写入仅限拥有者可读的 `account-credentials/web/<provider>@<host>.json`。
- **系统钥匙串 / 凭据管理器：** 加密的 Electron/IDE 密钥（如 Cursor Safe Storage、ZCode `enc:v2` 密钥）与**局域网（LAN，Local Area Network）**密钥皆托管于操作系统凭据库。
- **局域网配对与移动端安全：** `src/crates/lan` 采用自签 HTTPS 证书，并通过 **证书固定（Certificate Pinning，`certificateSHA256`）** 锁定 5 分钟单次配对邀请（`agenthud://pair?payload=...`）中的 DER SHA-256 指纹。后续请求须附带可撤销的 **`Authorization: Bearer <token>`**（**Bearer Token**，置于请求头中的不透明秘密凭据），并支持 `ETag`/`304`、gzip、单向增量事件流 **SSE（Server-Sent Events）** `/v1/events`，以及可通过 `"scope": "light"` 剥除对话正文的多路复用双向 WebSocket `/v1/link`。商业版 App Store 随身应用（`Agent HUD Remote`）则通过用户自己的 iCloud 进行 **E2EE（端到端加密）** 同步（密钥存放于 iCloud Keychain），仅推送通知标题/内容因 iOS 显示需求不在 E2EE 范围内。

> **重要版本差异提醒（`docs/local-network.md`）：** 由开源仓库自行编译的构建**默认关闭**局域网共享，须在设置中手动开启；然而，官方发布的桌面安装包 **`0.7.16` 与 `0.7.17`** 会自动启动手机与本地网页监听器且没有关闭开关。更新版本的发布包已加入 **Settings → Remote → Allow local network access**（默认开启）。在公共或不信任的 Wi-Fi 环境中使用时，请务必确认此设置。

<figure class="fig">
<img src="/images/agent-hud-open/phone.avif" alt="三张 iPhone 随身端画面：首页周额度预测与 Bash 批准、多电脑双币种会话列表，以及对话/时间轴/任务/变更标签页" width="1200" height="623" loading="lazy" decoding="async" />
<figcaption>iOS 随身端应用（首页周额度预测与 Bash 批准、多电脑双币种会话列表，以及 Conversation / Timeline / Tasks / Changes 标签页），通过证书固定的局域网 HTTPS 或 E2EE iCloud 同步。图片来源：<a href="https://github.com/jazzenchen/agent-hud-open/blob/main/docs/art/phone.png"><code>docs/art/phone.png</code></a>。</figcaption>
</figure>

<figure class="fig">
<img src="/images/agent-hud-open/watch.avif" alt="四张 Apple Watch 画面，展示语音备忘录录音、iPhone 转录、发送给 Claude 或 Codex 与回复确认流程" width="1200" height="364" loading="lazy" decoding="async" />
<figcaption>Apple Watch 协作流程：录下语音备忘、由 iPhone 转文字、直接派发给 Claude Code 或 Codex，并在手腕上确认回复。图片来源：<a href="https://github.com/jazzenchen/agent-hud-open/blob/main/docs/art/watch.png"><code>docs/art/watch.png</code></a>。</figcaption>
</figure>

## 实测资源占用（Apple M1 Max，无合成基准测试）

该仓库**未发布**任何合成吞吐量或模型基准测试。不过，`docs/performance.md` 公开了在 **Apple M1 Max（macOS 26、约 8,000 份会话日志、2026-10-22）** 上，每 10 秒采样 `proc_pid_rusage` 持续 10 分钟的实测闲置与忙碌占用：

| 场景 | CPU（单核百分比） | 物理内存（`ri_phys_footprint`） | 平均功耗 |
| :--- | :---: | :---: | :---: |
| 单屏幕、Simple 模式、闲置 | **6.9%**（app 6.1, HUD 0.5, GPU 0.1, net 0.1） | **308 MiB**（app 213, HUD 78, GPU 10, net 7） | **11 mW**（约 0.09 Wh / 8 小时） |
| 单屏幕、Simple 模式、忙碌（45/60 区间） | **7.1%**（app 6.6, HUD 0.4, GPU 0.1, net 0.1） | **297 MiB**（app 207, HUD 72, GPU 10, net 7） | **12 mW** |
| 双屏幕、忙碌（58/60 区间） | **27.7%**（app 11.2, HUD 4.3 & 7.1, GPU 5.1, net 0.1） | **589–645 MiB**（app 231–261, HUD 158 & 141–169, GPU 51, net 7） | **282 mW** |

单屏幕环境下的代表数据约为**单核心 CPU 7%**、主进程内存约 **240 MB**（含 HUD/GPU/net 总计 308 MiB），8 小时工作日仅耗电约 **0.1 Wh**。平台成熟度方面，macOS 与 Windows 为正式发布版，Linux 仍处于预览阶段（Wayland 边缘 HUD 依赖 `wlr-layer-shell`，GNOME 不支持；X11 边缘拖拽尚未实现）。

## 给自建多账号工具团队的 5 个架构启发

不论你是直接安装使用（`brew install --cask jazzenchen/tap/agent-hud` 或 `npx @agenthud/install`），还是打算为团队打造内部多账号代理管理平台，这五个模式都值得直接参考：

1. **将供应商轮询与核心状态锁彻底解耦：** 每个供应商一个非重叠后台任务，搭配单一串行 `Arc<Value>` 快照发布器，不必维护复杂锁层级就能消除界面卡顿。
2. **将多目录环境变量限制于子进程：** 通过只读子进程注入 `CODEX_HOME` 或 `CLAUDE_CONFIG_DIR`，即可同时监控多组账号而不破坏开发者当前的登录状态。
3. **把 `readBy` 身份合并当作一等公民字段：** IDE、CLI、桌面版与合并订阅（如 Cursor / SuperGrok）重叠已是常态而非特例。
4. **绝不代其他工具轮换 Refresh Token：** 尊重原本工具的认证所有权，善用 60 秒内本地缓存、随机 Jitter 与 `Retry-After` 退避，并在短暂失败时保留带时间戳的旧读数。
5. **严守 IPC 与币种边界：** 不让原始凭据进入前端，也不把美元与人民币硬加总成单一失真的数字。

<p class="mfig-source-note"><strong>完整验证来源：</strong> <a href="https://github.com/jazzenchen/agent-hud-open">GitHub 仓库</a> · <a href="https://github.com/jazzenchen/agent-hud-open/blob/main/README.md">README</a> · <a href="https://github.com/jazzenchen/agent-hud-open/blob/main/LICENSE">Apache-2.0 许可</a> · <a href="https://github.com/jazzenchen/agent-hud-open/releases/tag/v0.7.21">Release v0.7.21</a> · <a href="https://github.com/jazzenchen/agent-hud-open/releases">Releases 列表</a> · <a href="https://github.com/jazzenchen/agent-hud-open/blob/main/docs/accounts.md"><code>docs/accounts.md</code></a> · <a href="https://github.com/jazzenchen/agent-hud-open/blob/main/docs/platform-architecture.md"><code>docs/platform-architecture.md</code></a> · <a href="https://github.com/jazzenchen/agent-hud-open/blob/main/docs/performance.md"><code>docs/performance.md</code></a> · <a href="https://github.com/jazzenchen/agent-hud-open/blob/main/docs/data.md"><code>docs/data.md</code></a> · <a href="https://github.com/jazzenchen/agent-hud-open/blob/main/docs/local-network.md"><code>docs/local-network.md</code></a> · <a href="https://github.com/jazzenchen/agent-hud-open/blob/main/docs/agent-messages.md"><code>docs/agent-messages.md</code></a> · <a href="https://github.com/jazzenchen/agent-hud-open/blob/main/docs/third-party.md"><code>docs/third-party.md</code></a> · <a href="https://agenthud.app">官方网站</a> · <a href="https://agenthud.app/mac">macOS 下载</a> · <a href="https://agenthud.app/docs/en/mcp/messaging/">代理消息文档</a> · <a href="https://agenthud.app/guides/token-usage-and-cost">Token 用量与成本指南</a> · <a href="https://apps.apple.com/app/id6812113619">iOS / watchOS App Store</a></p>
