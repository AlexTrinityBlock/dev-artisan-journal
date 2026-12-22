---
title: "Google Antigravity Mobile 完整解析：Android 与 iOS 上的自主代理任务指挥中心"
description: "解析 Google Antigravity Mobile：云端沙盒与 WebRTC 远程控制双模式、折叠双窗格 UI、插件 OAuth、支持账号与地区限制。"
pubDate: 2026-12-22T01:10:00+01:00
category: "Engineering"
tags: ["Google Antigravity", "AI Agents", "Mobile Apps", "WebRTC", "Android", "iOS", "Cloud Sandboxes", "Developer Tools", "Remote Control"]
keywords: ["Google Antigravity Mobile", "Antigravity Android 应用", "Antigravity iOS 应用", "Remote Agents 云端沙盒", "Remote Control WebRTC", "自主 AI 代理", "移动任务指挥中心", "Pixel 11 Pro Fold", "iPhone Duo 分屏视图", "iPad Pro 开发工具", "Jetpack PDF PDFKit", "实时浏览器接管", "Swarm 多代理协作", "Orchestrator 模式", "Google AI Pro Ultra", "Gemini Team Workspace", "MCP 提示词", "Git worktree 远程", "Chrome Custom Tabs OAuth", "ASWebAuthenticationSession", "EEA 英国 瑞士 限制", "Antigravity CLI agy"]
author: "Alex Trinity"
featured: false
readTime: "8 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "Google Antigravity Mobile 官方深色主视觉，展示 Android 与 iOS 设备上的金丝雀发布预览与统一代码差异审查界面"
---

# Google Antigravity Mobile 完整解析：Android 与 iOS 上的自主代理任务指挥中心

多数移动端 AI 应用仍把手机当成“小一点的单一对话输入框”。**2026 年 12 月 21 日**，Google 正式在 Android、iOS 与 iPadOS 推出原生伴侣应用 **Antigravity Mobile**，将设计核心转向截然不同的交互模型：一座随身携带的实时**任务指挥中心（Mission Control）**，让你随时随地启动、监控、引导并批准自主开发代理（Autonomous Agents）。

这款应用并未强迫开发者在云端算力与本地工作站之间二选一，而是通过单一切换器整合两种执行后端：**Remote Agents**（由 Google 托管的隔离云端沙盒，笔记本休眠也能持续运行）与 **Remote Control**（通过加密连接配对在线的 Antigravity 桌面版应用、Googlebook 或命令行主机）。

<p class="mfig-source-note"><span class="mfig-source-label">原文链接</span> <a href="https://antigravity.google/blog/antigravity-mobile/" target="_blank" rel="noopener noreferrer">Introducing Google Antigravity on Android and iOS</a> — 由 The Antigravity Team 于 2026 年 12 月 21 日发布于 Google Antigravity 官方博客，并汇总官方 Mobile、Remote Agents、Remote Control、Workspace、Teams、FAQ 与定价文档（均为 HTTP 200）。</p>

---

## 1. 任务指挥中心，而非空白聊天框

打开 Antigravity Mobile 后，界面直接进入统一的任务仪表盘，而不是空白提示词输入框。所有运行记录会按**状态（Status）**（`Pinned`、`Unread`、`Running`、`Idle`）或**项目（Project）**分组，右上角带徽章的 **View options** 菜单可快速筛选 `Needs you` 与 `Archived`，并支持按标题或项目进行客户端实时搜索。

这样的信息架构相当务实：自主代理并不会只停在单线对话上等待回复。当多个任务并行运行（例如一个迁移 SQL 结构、一个审查 Pull Request、另一个搭建仪表盘原型），手机端真正的瓶颈其实是**分流（Triage）**——一眼看出哪个代理卡在权限审批、哪一个任务刚刚完成。

<figure class="mfig">
  <img src="/images/antigravity-mobile/mission-control-dashboard.avif" alt="iOS 显示 Needs you 筛选徽章，右侧 Android 呈现单手审批卡片与 Allow once、Allow for this conversation、Allow always、Deny 按钮" width="1440" height="810" loading="lazy" />
  <figcaption>图 1 — 以分流为核心的仪表盘：iOS 通过 <code>Needs you</code> 徽章凸显待处理线程，Android 则提供可单手操作的权限审批卡片。来源：<a href="https://antigravity.google/blog/antigravity-mobile/" target="_blank" rel="noopener noreferrer">Google Antigravity Blog</a>。</figcaption>
</figure>

首页顶部的统一设备切换器可即时切换 `All devices`、`Remote`、任一台已配对电脑或 `Connect a Computer…`，且系统会依据不同 Google 账号各自记住偏好设置，让个人与工作环境互不干扰。

<figure class="mfig">
  <img src="/images/antigravity-mobile/mobile-devices-toggle.avif" alt="iPhone 18 Pro 与 Pixel 11 Pro 显示统一设备切换器，包含 All devices、Remote、MacBook Pro、Mac Studio 与 Office Mini" width="1440" height="810" loading="lazy" />
  <figcaption>图 2 — 统一设备切换器将云端沙盒（<code>Remote</code>）与多台已配对工作站（<code>MacBook Pro</code>、<code>Mac Studio</code>、<code>Office Mini</code>）整合于单一移动视图。来源：<a href="https://antigravity.google/docs/mobile/overview/" target="_blank" rel="noopener noreferrer">Antigravity Mobile Docs</a>。</figcaption>
</figure>

---

## 2. 双执行模式：Remote Agents vs. Remote Control

要熟练使用 Antigravity Mobile，关键在于理解 **Remote Agents** 与 **Remote Control** 的架构差异。两者虽然共用同一个移动界面，但在执行环境、传输协议、代码库访问与默认权限上各有明确分工。

<figure class="mfig">
  <img src="/images/antigravity-mobile/fig01-remote-modes-architecture.zh-hans.svg" alt="架构对比图，左侧为 Google 托管隔离云端沙盒的 Remote Agents，右侧为通过加密 WebRTC 配对本地工作站的 Remote Control" width="960" height="460" loading="lazy" />
  <figcaption>图 3 — Antigravity Mobile 双后端架构：左侧为隔离式 Google 云端沙盒（<strong>Remote Agents</strong>），右侧为加密点对点或中继连接的工作站配对（<strong>Remote Control</strong>）。图表依据官方文档整理绘制。</figcaption>
</figure>

| 对比项目 | Remote Agents（云端沙盒） | Remote Control（本地工作站配对） |
| :--- | :--- | :--- |
| **执行主机** | 隔离式 Google 托管云端环境 | 在线的 Antigravity 桌面版应用、Googlebook 或 CLI（命令行界面，`agy`） |
| **是否需要开机笔记本** | 不需要 — 手机锁定或离线仍会持续运行 | 需要 — 工作站必须保持开机且联网 |
| **传输协议** | HTTPS / Google 托管云端会话 | 加密 **WebRTC**（Web Real-Time Communication；`Connected · Direct` 或 `Connected · Relayed`） |
| **项目与仓库访问** | `No project` / `Empty project` 或连接 GitHub 仓库（**仅限个人账号**） | 本地文件夹、`Open Folder…`（`New Folder`）、`Clone from GitHub…`、隔离式 **Git worktrees**（共享同一仓库的独立工作目录） |
| **斜杠指令与 MCP** | 标准内置工具与符合条件的远程插件 | 已安装 Skills、workflows、`/` 斜杠指令与 **MCP**（Model Context Protocol）提示词 |
| **默认权限模式** | 除非手动修改，否则默认为 `Turbo` | 支持 `Auto` 预设与细粒度操作范围审批 |
| **附件上传上限** | 每回合最多 10 个文件 · 单文件 `8 MiB` · 总计 `80 MiB`（不支持音频、视频与压缩包） | 每回合最多 10 个文件 · 单文件 `20 MiB` · 总计 `80 MiB` |
| **交互式浏览器** | `Watch live` 实时画面串流 | `Watch live` 串流，另支持交互式 `Take control` / `Hand back` |

### Remote Control 配对与连接机制

**WebRTC** 负责在手机与配对主机之间建立低延迟加密通道：同一局域网（**LAN**）下显示 `Connected · Direct`，外出连接时则自动经由中继服务器转发（`Connected · Relayed`）。配对方式支持应用内置 **QR code** 扫描器，或通过 **Android App Links**／**iOS Universal Links**（原生深层链接机制）打开交接链接（`antigravity.google.com/r/...` 或 `/remote/...`，iOS 另兼容 `antigravity.google` 与 `antigravity://`）。

在命令行主机端，只要于进行中的 Antigravity CLI（`agy`）会话输入 `/remote-control`（或 `/remote-control on`）即可开放手机配对。当同时在线的配对电脑超过**两台**时，额外主机将进入按需待命状态（`Available`），避免无谓维持空闲连接；实时状态徽章也会清晰区分 `Connecting…`、`Reconnecting…`、`Locked` 与 `Offline`。

<figure class="mfig">
  <img src="/images/antigravity-mobile/mobile-remote-control-devices.avif" alt="三栏并排展示 iOS 深色模式 Devices 列表、iOS 浅色模式 Devices 列表与 Android Devices 面板及主机连接状态" width="1440" height="810" loading="lazy" />
  <figcaption>图 4 — 跨平台主机管理面板（iOS 深色、浅色主题与 Android 设备面板），清晰标注各台配对工作站的实时连接状态。来源：<a href="https://antigravity.google/docs/remote-control/" target="_blank" rel="noopener noreferrer">Antigravity Remote Control Docs</a>。</figcaption>
</figure>

至于 **Remote Agents**，云端任务在手机锁屏或离线通勤期间仍会后台推进。针对定时云端任务，应用会显示一次性的离线访问同意提示（`Connect and Retry`），让后续任务顺畅续跑。

---

## 3. 核心移动工作流：审批、Diff、Artifact 与实时浏览器

Antigravity Mobile 并未试图把整套桌面版 **IDE**（集成开发环境）塞进 6 英寸屏幕，而是将流程收敛到人类离开工位时真正需要介入的关键决策。

<figure class="mfig">
  <img src="/images/antigravity-mobile/fig02-mobile-workflow-lifecycle.zh-hans.svg" alt="五阶段移动代理监督循环图：启动与指派、监控与通知、审批与引导、审查 Diff 与 Artifact、接管或交付" width="960" height="460" loading="lazy" />
  <figcaption>图 5 — 从任务派发、遮罩推送通知到 Artifact 审查与实时浏览器接管的五阶段移动工作流。图表依据官方工作流文档绘制。</figcaption>
</figure>

### 权限审批、安全护栏与隐私推送

每当代理尝试执行终端命令、访问文件、调用工具或打开外部网址，应用会发出具备明确权限边界的审批卡片：`Allow` / `Allow once`、`Allow for this conversation`、需二次确认的 `Always allow` / `Allow always`、`Deny` 与 `Deny with instructions…`。澄清问题会以内嵌多选卡片呈现，Android 计划卡片还提供一键 `Proceed` 操作。

推送通知拆分为 `Needs you` 与 `Finished runs` 两个独立频道，并默认**在锁屏界面隐藏敏感内容**，避免代码片段或命令参数意外曝光。Android 版另支持通知群组折叠、通知栏直接回复、悬浮窗 **Android Bubbles**，以及 `New run`／`Voice run` 快捷设置磁贴。

### Diff 审查、沙盒 Artifact 与原生媒体

- **代码审查：** `Review Changes` 提供具备语法高亮的当回合统一 Diff（逐行代码差异）查看器；`View File` 则可查看工作区内的完整文件。
- **交互式 Artifact：** 独立封装的 `.html` 与 `.svg` Artifact（代理生成的可预览成品）会在保留状态的沙盒查看器中渲染，并支持 `Preview`／`Code` 双模式切换。
- **原生文档与媒体：** 支持原生 PDF 查看（Android 采用 `Jetpack PDF`、iOS 采用 `PDFKit`）、内嵌视频播放、可缩放图片、**LaTeX** 排版数学公式、轮播组件与系统原生 `Save`／`Share`。
- **行内反馈：** 可在 **Markdown Artifact** 上添加编号行内评论（支持排队或 `Send right away` 立即发送），也能对代理回复使用 `Quote` 引用追问。

<figure class="mfig">
  <img src="/images/antigravity-mobile/review-artifacts-dec6.avif" alt="iOS 与 Android 并排展示 All devices 仪表盘，列出跨 Remote、MacBook Pro 与 Mac Studio 的 Unread 与 Idle 线程" width="1200" height="1200" loading="lazy" />
  <figcaption>图 6 — iOS 与 Android 一致的 <code>All devices</code> 线程总览，让云端与本地 Artifact 任务一目了然。来源：<a href="https://antigravity.google/product/antigravity-mobile/" target="_blank" rel="noopener noreferrer">Antigravity Mobile Product Page</a>。</figcaption>
</figure>

### 实时浏览器串流与 Localhost 预览

运行中的浏览器子代理卡片提供 `Watch live` 实时画面串流。若使用 **Remote Control** 配对本地主机，点击 `Take control`／`Hand back`（Android）或 `Take Control`／`Hand Back`（iOS／iPadOS）即可亲自接管滑动、点击页面或完成登录，再把控制权交回代理。`http://localhost:<port>` 链接则会在隔离的应用内预览窗口打开，适合快速确认页面效果。

<figure class="mfig">
  <img src="/images/antigravity-mobile/live-browser-takeover.avif" alt="左侧 iOS 显示 localhost:3000/dashboard 与 Hand Back 按钮，右侧 Android 显示 You're in control 实时浏览器接管画面" width="1200" height="1200" loading="lazy" />
  <figcaption>图 7 — Remote Control 本地主机的实时浏览器接管功能：可直接操作 <code>localhost:3000/dashboard</code> 并完成登录，再将控制权交还代理。来源：<a href="https://antigravity.google/product/antigravity-mobile/" target="_blank" rel="noopener noreferrer">Antigravity Mobile Product Page</a>。</figcaption>
</figure>

### Subagents、Swarm 与移动输入器

输入框上方常驻的子代理状态胶囊（`1 subagent running`、`1 subagent waiting`／`needs approval`）可实时掌握后台委派进度；点入可查看只读运行记录并随时按下 `Stop`。**Swarm** 面板则能浏览多代理协作留言板并直接跳转至各个 worker 线程。

输入器内可切换前沿模型、调整思考强度（支持范围包括 `Low`、`Medium`、`High`、`Extra`、`Max`）、选用预设 **Orchestrator**（规划与执行协作模式）、通过 `@` 引用文件／文件夹／历史对话／规则、在 Remote Control 使用 `/` 斜杠指令／Skills／workflows／**MCP** 提示词、每回合附加最多 **10 个文件或照片**，并内置麦克风**语音听写（Voice Dictation）**。

---

## 4. 插件市场与安全 OAuth 架构

Antigravity Mobile 内置移动版**插件市场（Plugin Marketplace）**，可浏览、启用并授权 **Google Workspace**（Gmail、Google Docs、Sheets、Slides、Drive、Calendar）、**GitHub**、**Build with Google**（含提供 Google AI Pro／Ultra 个人账号于 Remote 使用的 **Google Cloud: Antigravity Apps** 插件），以及 **Linear**、**Notion**、**Sentry** 等合作伙伴插件。

<figure class="mfig">
  <img src="/images/antigravity-mobile/plugins-dec6.avif" alt="iOS 与 Android 上的 Remote plugins 插件市场界面，列出 Google Docs、Drive、Sheets、Slides、Calendar、Gmail 与 Figma 集成项" width="1200" height="1200" loading="lazy" />
  <figcaption>图 8 — iOS 与 Android 移动版插件市场，可直接从手机授权 Workspace、云端与第三方合作伙伴集成。来源：<a href="https://antigravity.google/product/antigravity-mobile/" target="_blank" rel="noopener noreferrer">Antigravity Mobile Product Page</a>。</figcaption>
</figure>

所有凭据授权流程均采用 **OAuth**（Open Authorization，基于令牌的委托式认证协议），并在安全的系统浏览器表单中执行——Android 使用 `Chrome Custom Tabs`，iOS 使用 `ASWebAuthenticationSession`，避免账号密码直接经过内嵌 WebView。针对不适用标准重定向的插件，则另支持粘贴授权码的 OAuth、**API**（应用程序接口）密钥或 HTTP Basic 认证。

Remote Control 会话**默认受设备生物识别或屏幕锁定保护**（Android 生物识别／锁屏；iOS／iPadOS 的 `Face ID`、iPhone Duo 的 `Touch ID` 或密码）。用户可在 `Settings > Connected machines`／`Connected Machines` 中按各个 Google 账号调整 `Require authentication`，关闭前必须再次通过验证。

---

## 5. 自适应设备形态：手机、折叠机、iPhone Duo 与 iPad Pro

Google 并未用跨平台 WebView 包装界面，而是分别采用原生框架构建，让布局能从单手分流顺畅扩展至双窗格代码审查。

在 **Android** 平台上，**Material 3**（Google 自适应设计系统）界面可从单手操作的手机布局（如 Pixel 11 Pro）在展开后的 **`600dp+`**（密度无关像素）宽度断点（如 Pixel 11 Pro Fold）自动切换为**支持铰链感知与可拖拽分隔线的双窗格工作区**。

<figure class="mfig">
  <img src="/images/antigravity-mobile/android-foldable-diff.avif" alt="Pixel 11 Pro 显示 rate-limiter.mjs 的单窗格 Diff 审查画面，右侧 Pixel 11 Pro Fold 展开呈现对话与 Diff 双窗格并排工作区" width="1440" height="810" loading="lazy" />
  <figcaption>图 9 — Android Material 3 自适应布局：从 Pixel 11 Pro 的单窗格 Diff 查看，展开为 Pixel 11 Pro Fold（<code>600dp+</code>）的铰链感知双窗格工作区。来源：<a href="https://antigravity.google/blog/antigravity-mobile/" target="_blank" rel="noopener noreferrer">Google Antigravity Blog</a>。</figcaption>
</figure>

在 **iOS 与 iPadOS** 平台上，原生 **SwiftUI**（Apple 原生 UI 框架）布局可从单手手机视图（如 iPhone 18 Pro）延伸至展开后的 **iPhone Duo**（`7.6 英寸`内屏）与横屏 **iPad Pro** 原生双窗格分屏视图。双平台皆支持跟随系统／浅色／深色主题，并提供三种应用图标质感：`Full color`、`Zenith` 与 `Graphite`。

<figure class="mfig">
  <img src="/images/antigravity-mobile/form-factors-ios.avif" alt="iPhone 18 Pro 单手预览画面旁并列展开的 iPhone Duo 分屏视图（Pulse API Status Monitor）与横屏 iPad Pro 双窗格工作区" width="1440" height="810" loading="lazy" />
  <figcaption>图 10 — 原生 SwiftUI 布局在 iPhone 18 Pro、展开的 7.6 英寸 iPhone Duo 与 iPad Pro 上的跨尺寸适配。来源：<a href="https://antigravity.google/product/antigravity-mobile/" target="_blank" rel="noopener noreferrer">Antigravity Mobile Product Page</a>。</figcaption>
</figure>

---

## 6. 系统要求、支持账号、定价与地区限制

Antigravity Mobile 已于 2026 年 12 月 21 日**免候补名单**全面上架 Google Play 与 Apple App Store。安装前请先确认操作系统与主机端最低版本要求：

| 平台／主机 | 最低版本要求 | 分发渠道与备注 |
| :--- | :--- | :--- |
| **Android** | Android 14（`API 34`）及以上 | Google Play（`com.google.android.apps.antigravity`）— 支持手机、折叠机（`600dp+`）与 Googlebook 桌面形态。**不支持 Android Wi-Fi 平板。** |
| **iOS 与 iPadOS** | iOS 26／iPadOS 26 及以上 | Apple App Store（`id6825611661`）— 支持 iPhone、iPhone Duo 与 iPad。 |
| **Antigravity 桌面版应用** | `2.11.0+`（工作账号须 `2.40.0+`） | macOS、Windows 或 Linux 作为 Remote Control 主机。 |
| **Googlebook 主机** | `2026.11.30+` | 支持作为 Remote Control 主机。 |
| **Antigravity CLI（`agy`）** | `1.1.18+`（工作账号须 `1.5.28+`） | 在进行中的会话运行 `/remote-control`（或 `/remote-control on`）。 |

### 支持账号与企业管理规则

| 账号类型 | 移动版登录 | 重点说明与限制 |
| :--- | :--- | :--- |
| **个人 Google 账号**（`@gmail.com`） | 支持 | 涵盖 **Free**、**Google AI Plus**、**Google AI Pro** 与 **Google AI Ultra**（Pro 与 Ultra 享有更高用量与扩展模型访问权限）。支持在 Remote Agents 连接 GitHub 仓库与 OAuth 插件。 |
| **Gemini Team 与 Google Workspace 按量付费（PAYG）** | 支持（需开启） | 管理员必须先在 **Gemini 管理控制台（Gemini Admin Console）** 手动启用远程功能（默认关闭）。Workspace 账号无法在 Remote Agents 连接 GitHub 仓库或 OAuth 插件。 |
| **Gemini Enterprise** | **不支持** | 无法在移动版登录；须继续使用桌面版 Antigravity 应用、CLI 或 IDE 扩展。 |

**地区供应范围：** 适用于所有支持 Google Antigravity 的国家与地区，但**排除欧洲经济区（EEA）、英国（UK）与瑞士**（含相关属地）。

**性能基准数据说明：** 官方发布页面**未公布**任何量化基准测试（Benchmark）、延迟数据或评测分数。官方文档唯一明列的量化规格均为运行门槛：`API 34+`／`iOS 26+`、`600dp+` 折叠断点、`7.6 英寸` iPhone Duo 内屏、超过 `2` 台在线主机自动转为待命状态，以及附件上传上限（每回合 `10` 个文件、Remote 单文件 `8 MiB`／Remote Control 单文件 `20 MiB`、总计 `80 MiB`）。

---

## 7. 官方明列的 11 项限制与桌面回退时机

官方文档对初期刻意省略的功能交代得相当透明。在完全放下笔记本出门前，建议先留意以下 **11 项限制**：

1. **不支持 Android Wi-Fi 平板** — Android 仅面向手机、折叠机与 Googlebook 桌面形态分发。
2. **不支持 Gemini Enterprise 账号** — 企业版登录仍限桌面版、CLI 与 IDE 扩展。
3. **地区排除** — 目前不开放给 **EEA（欧洲经济区）**、**英国（UK）**与**瑞士**（含相关属地）。
4. **无文件树、终端或 Git 操作界面** — 仅能查看 Diff 并通过回复或引用要求代理修改。
5. **不支持 Diff 行内评论** — 移动版仅能对 **Markdown Artifact** 添加行内评论；针对代码 Diff 的逐行评审仍须回到桌面版应用。
6. **无双向实时语音模式（Live Voice）** — 未内置 Gemini Live 实时对话，仅提供输入器麦克风语音听写。
7. **无法编辑规则、MCP 配置、Hooks 或会话分支（Fork）** — 可直接调用已安装技能与指令，但配置修改须在桌面版或 CLI 完成。
8. **Localhost 预览不支持 WebSockets 与 SSE** — **SSE**（Server-Sent Events）与 WebSockets 等持久实时流协议不会经由应用内的 `http://localhost:<port>` 预览代理，热重载页面需手动刷新或改在主机浏览器打开。
9. **Remote 附件限制** — 每回合最多 `10` 个文件、Remote 单文件上限 `8 MiB`（Remote Control 为 `20 MiB`）、总计 `80 MiB`；且 Remote 不支持音频、视频与压缩包。
10. **Orchestrator 与权限预设** — 自定义 Orchestrator 规划器／思考强度控制与 `Auto` 权限预设皆需配对 Remote Control 主机（Remote Agents 默认为 `Turbo`）。
11. **Google Drive 选择器与持久化项目文件** — 仍须通过桌面版或网页版进行配置与上传。

---

## 8. 专有名词对照表

| 专有名词 | 说明 |
| :--- | :--- |
| **Remote Agents** | Google 托管的隔离式云端沙盒，免开机本地机器即可持续运行自主代理任务。 |
| **Remote Control** | 由 Antigravity Mobile 加密配对本地 Antigravity 桌面版、Googlebook 或 CLI（`agy`）主机的模式。 |
| **WebRTC** | Web Real-Time Communication，负责低延迟局域网直连与远程中继的加密传输协议。 |
| **OAuth** | Open Authorization，通过 `Chrome Custom Tabs`（Android）或 `ASWebAuthenticationSession`（iOS）执行的委托式登录协议。 |
| **MCP** | Model Context Protocol，用于连接 AI 代理与外部工具、提示词及数据源的标准协议。 |
| **Git Worktree** | 允许单个仓库同时挂载多个隔离工作目录的 Git 功能，避免代理干扰主开发分支。 |
| **SSE / WebSockets** | 持久实时流协议，目前不支持在移动版隔离的 `http://localhost:<port>` 预览窗口中使用。 |
| **EEA** | 欧洲经济区（European Economic Area），目前与英国及瑞士同列排除地区。 |
| **API 34 / Material 3 / 600dp+** | Android 14 SDK 基准、Google 自适应设计系统，以及触发双窗格折叠布局的逻辑宽度断点。 |
| **App Links / Universal Links** | 将 `antigravity.google.com/r/...` 与 `/remote/...` 交接链接直接导向原生应用的深层链接机制。 |
| **Orchestrator** | 协调规划器与执行器的预设代理模式（自定义参数须通过 Remote Control 使用）。 |
| **Swarm** | 多代理协作查看面板，可从协调者留言板直接跳转至各个 worker 线程。 |
| **Gemini Admin Console** | Workspace 与 Team 管理员后台，需在此手动启用远程功能（默认关闭）。 |
| **Google AI Plus / Pro / Ultra** | 个人版 Google AI 订阅层级，决定 Remote Agents 云端用量上限与进阶模型访问权限。 |

<p class="mfig-source-note"><span class="mfig-source-label">参考来源</span> <a href="https://antigravity.google/blog/antigravity-mobile/" target="_blank" rel="noopener noreferrer">Introducing Google Antigravity on Android and iOS</a> · <a href="https://antigravity.google/product/antigravity-mobile/" target="_blank" rel="noopener noreferrer">Antigravity Mobile 产品页</a> · <a href="https://antigravity.google/docs/mobile/overview/" target="_blank" rel="noopener noreferrer">移动版总览</a> · <a href="https://antigravity.google/docs/mobile/getting-started/" target="_blank" rel="noopener noreferrer">快速入门</a> · <a href="https://antigravity.google/docs/mobile/workflows/" target="_blank" rel="noopener noreferrer">移动工作流与界面</a> · <a href="https://antigravity.google/docs/remote-agents/" target="_blank" rel="noopener noreferrer">Remote Agents</a> · <a href="https://antigravity.google/docs/remote-control/" target="_blank" rel="noopener noreferrer">Remote Control</a> · <a href="https://antigravity.google/docs/plugins/" target="_blank" rel="noopener noreferrer">Plugins 插件</a> · <a href="https://antigravity.google/docs/workspace/" target="_blank" rel="noopener noreferrer">Google Workspace 账号</a> · <a href="https://antigravity.google/docs/teams/" target="_blank" rel="noopener noreferrer">Gemini Team 方案</a> · <a href="https://antigravity.google/docs/faq/" target="_blank" rel="noopener noreferrer">常见问题（地区供应）</a> · <a href="https://antigravity.google/pricing/" target="_blank" rel="noopener noreferrer">定价</a> · <a href="https://play.google.com/store/apps/details?id=com.google.android.apps.antigravity" target="_blank" rel="noopener noreferrer">Google Play</a> · <a href="https://apps.apple.com/app/google-antigravity/id6825611661" target="_blank" rel="noopener noreferrer">Apple App Store</a></p>
