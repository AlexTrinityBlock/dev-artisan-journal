---
title: "Google Antigravity 浏览器自动化完整指南：内置浏览器 vs. Chrome DevTools MCP（/browser）"
description: "完整解析 Google Antigravity 在 App、CLI、IDE 与 VS Code 下的 Browser Use 双引擎架构：对比免配置内置浏览器（v2.30.0+）与本机 Chrome v144+ 远程调试（Chrome DevTools MCP），含配置步骤、权限管控与实战示例。"
pubDate: 2026-11-30T16:33:10+01:00
category: "AI"
tags: ["Antigravity", "Browser Use", "Chrome DevTools MCP", "MCP", "AI Agents"]
keywords: ["Google Antigravity", "Browser Use", "Chrome DevTools MCP", "Model Context Protocol", "AI 浏览器自动化", "Agentic AI", "Agent 系统架构", "端到端验证", "AI 工程师", "开发者工具"]
featured: false
author: "Alex.Hsiao"
readTime: "6 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "Google Antigravity 官方 Browser Docs 预览图：展示多标签页实时浏览器 Subagent 测试与 CLI 中 /browser Chrome DevTools 护栏"
---

# Google Antigravity 浏览器自动化完整指南：内置浏览器 vs. Chrome DevTools MCP（/browser）

许多开发任务的最后一公里都在浏览器里完成：确认样式修复是否生效、复现控制台报错、端到端填写表单，或验证登录后的页面状态。Google Antigravity 提供两套截然不同的浏览器执行引擎，会根据你使用的客户端表面（Antigravity App、Antigravity CLI、Antigravity IDE 或 VS Code 扩展）以及账号类型，自动路由到**零配置的内置浏览器**或连接本机 Chrome 的 **Chrome DevTools MCP**。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://antigravity.google/docs/browser">Antigravity 官方文档：Browser use</a> · <a href="https://antigravity.google/docs/commands/browser">/browser 命令指南</a> · <a href="https://antigravity.google/docs/ide/browser">IDE 浏览器总览</a></p>

## 双执行引擎，同一个 `browser` Subagent

无论底层走哪套引擎，浏览器任务都会交由专门的 `browser` subagent 在**独立的 Context Window** 中执行，避免页面快照与截图挤占主对话上下文。主代理会根据当前环境在以下两条路径之间切换：

1. **引擎 A · 内置浏览器（Built-in Browser）**：面向 **Antigravity App `v2.30.0+` 个人 Google 账号**（Free、Plus、Google AI Pro 与 Google AI Ultra，覆盖 macOS、Windows 与 Linux）。无需安装 Chrome 或 Node.js，支持自然语言自动触发与侧边栏并行标签页。
2. **引擎 B · Chrome DevTools MCP**：面向 **Antigravity CLI**、**Antigravity IDE（`v2.6.0+`）**、**Google Antigravity VS Code 扩展（`v1.9.0+`）**，以及 **Antigravity App 企业/商业版账号**（未禁用浏览器工具时）。通过 `chrome-devtools-mcp` 连接本机正在运行的 Google Chrome（`v144+`），解锁性能追踪、Lighthouse 审计与自定义脚本执行。

<figure class="mfig">
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 380" width="840" height="380" style="font-family:'DejaVu Sans','Noto Sans CJK SC',sans-serif;">
  <rect x="0.5" y="0.5" width="839" height="379" rx="12" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="1"/>
  <text x="28" y="36" font-size="15" font-weight="700" fill="#1C1C1A" letter-spacing="0.3">ANTIGRAVITY 浏览器子代理：双执行引擎架构</text>
  <text x="28" y="55" font-size="11.5" font-weight="400" fill="#6A6963">/browser 如何在零配置的内置浏览器与本地 Chrome DevTools MCP 之间路由</text>
  <line x1="28" y1="68" x2="812" y2="68" stroke="#DEDDD6" stroke-width="0.8"/>
  <!-- Left Column: Engine A -->
  <rect x="28" y="82" width="382" height="230" rx="6" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="0.8"/>
  <rect x="28" y="82" width="382" height="34" rx="6" fill="#D8D7D1"/>
  <rect x="28" y="108" width="382" height="8" fill="#D8D7D1"/>
  <rect x="28" y="82" width="4" height="34" fill="#1C1C1A"/>
  <line x1="28" y1="116" x2="410" y2="116" stroke="#C6C5BF" stroke-width="0.8"/>
  <text x="44" y="103" font-family="'DejaVu Sans Mono','Noto Sans Mono CJK SC',monospace" font-size="11" font-weight="700" fill="#1C1C1A" letter-spacing="0.5">引擎 A · 内置浏览器 (BUILT-IN BROWSER)</text>
  <text x="44" y="138" font-family="'DejaVu Sans Mono','Noto Sans Mono CJK SC',monospace" font-size="9" font-weight="700" fill="#6A6963" letter-spacing="0.4">适用环境</text>
  <text x="116" y="138" font-size="10.5" font-weight="600" fill="#1C1C1A">Antigravity App v2.30.0+</text>
  <text x="116" y="153" font-size="10" font-weight="400" fill="#4A4944">（个人账号）</text>
  <line x1="44" y1="164" x2="394" y2="164" stroke="#C6C5BF" stroke-width="0.7"/>
  <text x="44" y="185" font-family="'DejaVu Sans Mono','Noto Sans Mono CJK SC',monospace" font-size="9" font-weight="700" fill="#6A6963" letter-spacing="0.4">触发方式</text>
  <text x="116" y="185" font-size="10.5" font-weight="600" fill="#1C1C1A">自然语言或 /browser</text>
  <line x1="44" y1="199" x2="394" y2="199" stroke="#C6C5BF" stroke-width="0.7"/>
  <text x="44" y="220" font-family="'DejaVu Sans Mono','Noto Sans Mono CJK SC',monospace" font-size="9" font-weight="700" fill="#6A6963" letter-spacing="0.4">核心功能</text>
  <text x="116" y="220" font-size="10.5" font-weight="500" fill="#1C1C1A">侧边栏标签页 · 并行子代理</text>
  <text x="116" y="236" font-size="10.5" font-weight="500" fill="#1C1C1A">实时光标 · 停止与登录接管</text>
  <line x1="44" y1="250" x2="394" y2="250" stroke="#C6C5BF" stroke-width="0.7"/>
  <text x="44" y="272" font-family="'DejaVu Sans Mono','Noto Sans Mono CJK SC',monospace" font-size="9" font-weight="700" fill="#6A6963" letter-spacing="0.4">前置需求</text>
  <text x="116" y="272" font-size="10.5" font-weight="600" fill="#1C1C1A">零配置（开箱即用）</text>
  <text x="116" y="288" font-size="10" font-weight="400" fill="#4A4944">（无需安装 Chrome 或 Node.js）</text>
  <!-- Right Column: Engine B -->
  <rect x="430" y="82" width="382" height="230" rx="6" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="0.8"/>
  <rect x="430" y="82" width="382" height="34" rx="6" fill="#D8D7D1"/>
  <rect x="430" y="108" width="382" height="8" fill="#D8D7D1"/>
  <rect x="430" y="82" width="4" height="34" fill="#4A4944"/>
  <line x1="430" y1="116" x2="812" y2="116" stroke="#C6C5BF" stroke-width="0.8"/>
  <text x="446" y="103" font-family="'DejaVu Sans Mono','Noto Sans Mono CJK SC',monospace" font-size="11" font-weight="700" fill="#1C1C1A" letter-spacing="0.5">引擎 B · CHROME DEVTOOLS MCP</text>
  <text x="446" y="138" font-family="'DejaVu Sans Mono','Noto Sans Mono CJK SC',monospace" font-size="9" font-weight="700" fill="#6A6963" letter-spacing="0.4">适用环境</text>
  <text x="518" y="138" font-size="10.5" font-weight="600" fill="#1C1C1A">Antigravity CLI · IDE v2.6.0+</text>
  <text x="518" y="153" font-size="10" font-weight="400" fill="#4A4944">VS Code v1.9.0+ · 企业版账号</text>
  <line x1="446" y1="164" x2="796" y2="164" stroke="#C6C5BF" stroke-width="0.7"/>
  <text x="446" y="185" font-family="'DejaVu Sans Mono','Noto Sans Mono CJK SC',monospace" font-size="9" font-weight="700" fill="#6A6963" letter-spacing="0.4">触发方式</text>
  <text x="518" y="185" font-size="10.5" font-weight="600" fill="#1C1C1A">/browser &lt;任务&gt; + 60 秒授权确认</text>
  <line x1="446" y1="199" x2="796" y2="199" stroke="#C6C5BF" stroke-width="0.7"/>
  <text x="446" y="220" font-family="'DejaVu Sans Mono','Noto Sans Mono CJK SC',monospace" font-size="9" font-weight="700" fill="#6A6963" letter-spacing="0.4">核心功能</text>
  <text x="518" y="220" font-size="10.5" font-weight="500" fill="#1C1C1A">DevTools 追踪 · Lighthouse · 堆快照</text>
  <text x="518" y="236" font-size="10.5" font-weight="500" fill="#1C1C1A">evaluate_script · MP4/WebM 录制</text>
  <line x1="446" y1="250" x2="796" y2="250" stroke="#C6C5BF" stroke-width="0.7"/>
  <text x="446" y="272" font-family="'DejaVu Sans Mono','Noto Sans Mono CJK SC',monospace" font-size="9" font-weight="700" fill="#6A6963" letter-spacing="0.4">前置需求</text>
  <text x="518" y="272" font-size="10.5" font-weight="600" fill="#1C1C1A">本地 Chrome v144+ + npx</text>
  <text x="518" y="288" font-family="'DejaVu Sans Mono','Noto Sans Mono CJK SC',monospace" font-size="9.5" font-weight="400" fill="#4A4944">chrome://inspect/#remote-debugging</text>
  <!-- Bottom Dark Bar -->
  <rect x="28" y="326" width="784" height="38" rx="6" fill="#1C1C1A"/>
  <text x="420" y="349" text-anchor="middle" font-size="10.5" font-weight="600" fill="#F0EFEB" letter-spacing="0.2">隔离上下文窗口 — 默认以 Gemini Flash 运行；页面快照不会占用主对话窗口</text>
</svg>
<figcaption>Antigravity 浏览器子代理双引擎架构：内置浏览器（左）与 Chrome DevTools MCP（右）均运行于隔离上下文窗口，并默认使用 Gemini Flash 模型。</figcaption>
</figure>

| 对比维度 | 内置浏览器（Antigravity App `v2.30.0+` 个人账号） | Chrome DevTools MCP（CLI、IDE、VS Code 与 App 企业版） |
| --- | --- | --- |
| **浏览器引擎与依赖** | App 内置侧边栏浏览器（零外部浏览器或 Node.js 配置） | 本机 Google Chrome（`v144+`）+ `chrome-devtools-mcp`（CLI/IDE 需 `npx`，App 使用内置运行时） |
| **触发方式** | 自然语言自动触发，或显式输入 `/browser <任务>` | 显式输入 `/browser <任务>` |
| **并行与标签页** | 支持多个 `browser` subagent 在各自隔离标签页并行运行 | 单一活跃 Chrome 远程调试连接（一次运行一个会话） |
| **Cookie 与登录态** | 每个 Antigravity 账号独立持久化 Cookie，支持暂停手动登录接管 | 复用当前正在运行的本机 Chrome 配置文件 |
| **视觉回放与录制** | 侧边栏实时动画光标、状态胶囊与 **Stop** 接管按钮，可保存截图为 Artifact | 子代理步骤截图，支持可选交互视频录制（CLI `v1.5.9+` 为 MP4；IDE 等为 WebM） |
| **调试与性能分析** | 控制台报错、脱敏网络请求、视口调整与实时热更新验证 | 完整 DevTools 性能追踪、Lighthouse 审计、堆快照、弱网/CPU 节流与 `evaluate_script` |

不确定当前环境会命中哪条路径？可以使用下方的交互式模式向导，选择你的客户端、账号类型与工作区形态：

<div class="agb-lab" data-agb-lab data-lang="zh-hans"></div>
<script defer src="/js/antigravity-browser-demo.js"></script>

## 本机 Chrome（`v144+`）连接与 `/browser` 配置步骤

在 Antigravity CLI、Antigravity IDE（`v2.6.0+`）、VS Code 扩展（`v1.9.0+`）或 App 企业/商业版账号下，`/browser` 会通过 Chrome DevTools MCP 连接你本机正在运行的 Chrome。Antigravity **不会**替你启动 Chrome，请按以下步骤完成连接：

1. **确保 `npx` 在 `PATH` 中**：在 Antigravity CLI 或 IDE 中使用时，需预先安装 [Node.js](https://nodejs.org/)，确保系统可直接调用 `npx` 来拉起 `chrome-devtools-mcp`（桌面版 Antigravity App 已内置运行时，无需额外安装 Node.js）。
2. **启动 Google Chrome（`v144+`）**：在与工作区**同一台机器**上打开 Chrome（无需登录 Google 账号）。
3. **开启远程调试**：在地址栏访问 `chrome://inspect/#remote-debugging`，打开 **Allow remote debugging for this browser instance**。
4. **执行命令并在 60 秒内授权**：在对话中输入 `/browser <任务>`（建议写明验收条件，例如“报告是否有控制台报错”或“截取弹窗截图”）。当 Chrome 弹出远程调试连接询问时，务必在 **60 秒内** 点击 **Allow**。

> **本地工作区与远程会话限制**：Chrome DevTools MCP 进程随工作区代理一起运行，因此 `/browser` 仅适用于代理与 Chrome 处于**同一台机器**的本地工作区。在 **Remote-SSH**、**Dev Containers** 或云端工作站会话中，远程代理宿主机无法附着到你本机电脑上的 Chrome（在 SSH 窗口中，`/browser` 会尝试连接远程 SSH 主机上的 Chrome，而非本地浏览器）。

在 Antigravity CLI 中执行 `/browser` 后，你可以按 `Alt + J` 或运行 `/agents` 切入子代理对话实时查看步骤，也可以在主对话中按 `Ctrl + K` 批准待处理的站点访问请求。

## Antigravity App 内置浏览器亮点（`v2.30.0+`）

对于使用个人 Google 账号的 Antigravity App（`v2.30.0+`）用户，内置浏览器带来了无需外部调试端口的原生体验：

- **自然语言自动触发**：在消息框直接描述需要交互测试或视觉验证的需求（例如“在 `localhost:5174/checkout` 测试优惠码并修复算价 Bug”），主代理会自动拉起 `browser` subagent，不必每次手动敲 `/browser`。
- **并行隔离标签页**：面对多页面审计或文档对比任务时，主代理可同时启动多个 `browser` subagent。每个子代理独占一个侧边栏标签页，彼此无法访问、导航或关闭其他子代理或用户手动打开的标签页。
- **不抢焦点的实时光标**：代理操控标签页时，页面上会出现带有状态提示（或 **Thinking…**）的动画光标，但全程**不会抢走键盘焦点**——你可以继续在对话输入框打字，或在另一标签页阅读文档；如果你正在浏览某个标签页，新建的子代理标签页会自动在后台打开。
- **暂停与手动登录接管**：点击标签页底部的红色 **Stop** 按钮即可立即接管控制权（显示 **Browser: you took over**）。内置浏览器为每个 Antigravity 账号维护独立持久化 Cookie（与本机 Chrome 隔离）；遇到 Google 登录、第三方 OAuth/SSO（如 Microsoft、Apple、Okta、Auth0）、多因素认证、Passkey 或验证码时，子代理会自动暂停并保留登录页，等你手动登录并在对话回复（如 `Signed in, continue`）后继续执行。
- **默认 Gemini Flash 模型与独立 Context Window**：所有 `browser` subagent 默认使用 **Gemini Flash** 模型以保证 UI 交互响应速度并节省高阶配额；若需指定其他模型，可在提示词中直接要求。当 Gemini Flash 配额耗尽时，代理会暂停并询问后续处理方式，而不会擅自切换模型。

## 权限管控、JS 执行策略与官方设置界面

在 Antigravity App（`v2.30.0+`）中打开 **Settings** > **Browser**（或在 Antigravity IDE 中通过状态栏 **Antigravity** > **Open Settings** > **Browser**），即可统一管理内置浏览器偏好与子代理安全策略：

<figure class="mfig">
<img src="/images/antigravity-browser/fig01-official-browser-settings.avif" alt="Antigravity App 官方 Browser 设置界面，显示 Built-in Browser 偏好与 Browser Actuation Rules" width="1200" height="760" loading="lazy" />
<figcaption>Antigravity App 官方 Browser 设置界面，包含内置浏览器偏好与 Browser Actuation Rules（来源：antigravity.google/docs/browser）。</figcaption>
</figure>

在 **Browser Subagent** 区域，核心管控项包括：

- **Browser Actuation Rules**：点击 **Edit** 可为 **Execute URLs**（允许打开的站点）和 **Download files**（允许下载文件的站点）配置 **Allow**、**Ask** 或 **Deny** 规则。需注意：`localhost` 与 `127.0.0.1` 采用**按端口隔离**（放行 `localhost:3000` 不会放行 `localhost:8080`，如需放行全部端口需填写不带端口的 `localhost`）；此外，`mail.google.com`、`docs.google.com`、`drive.google.com`、`calendar.google.com`、`chat.google.com` 与 `console.cloud.google.com` 等敏感 Google 子域名不受通用 `google.com` 规则覆盖，必须单独授权。
- **Browser Javascript Execution Policy**（仅在使用 Chrome DevTools MCP 时显示）：控制基于 Chrome 的 `/browser` 子代理能否在页面中执行自定义 JavaScript（`evaluate_script`），提供三个选项：**Request Review**（默认，执行前请求确认）、**Always Proceed**（自动执行不询问）以及 **Disabled**（完全禁止页面内自定义脚本）。当内置浏览器子代理生效时，因不开放任意页面内 JS 执行，该选项会自动隐藏。

同时，Antigravity 还内置了多层常驻防护：即使在 **Turbo** 权限预设下，文件上传、`data:` / `blob:` 下载、登录页、支付页面以及可执行脚本/安装包下载（如 `.exe`、`.dmg`、`.sh`、`.html`、`.svg` 等）仍会被拦截或要求一次性确认；登录框、支付组件与未授权跨域 `iframe` 也会在传给模型前自动从截图和快照中遮罩脱敏。

## 高效率 `/browser` 实战指令模板

下达 `/browser` 任务时，明确写出**目标 URL、操作路径与结束条件**，能让子代理更快收敛并返回准确结果：

1. **验证 UI 修复与表单状态**：

```prompt
/browser Reload http://localhost:5173/settings and confirm the save button is no longer disabled after editing the display name
```

2. **复现控制台报错与完整堆栈**：

```prompt
/browser Go to http://localhost:3000/checkout, add any item to the cart, and report the full text and stack of any console errors
```

3. **响应式视口与弱网加载检查**（Chrome DevTools MCP）：

```prompt
/browser Load http://localhost:3000 with a Slow 3G network profile and a 375px viewport, then screenshot the hero section once it finishes loading
```

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://antigravity.google/docs/browser">Antigravity 官方文档：Browser use</a> · <a href="https://antigravity.google/docs/commands/browser">/browser 命令指南</a> · <a href="https://antigravity.google/docs/ide/browser">IDE 浏览器总览</a></p>
