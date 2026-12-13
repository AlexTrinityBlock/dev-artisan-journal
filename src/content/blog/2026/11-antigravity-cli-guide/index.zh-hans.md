---
title: "Antigravity CLI（agy）完全教程：从斜线命令、SubAgent 协作到自定义技能与规则"
description: "一篇从零上手到进阶实战的 Antigravity CLI（agy）完整图文教程：内置交互式斜线命令模拟终端与自定义优先级检视器，深入拆解安装、执行模式、SubAgent 响应式唤醒、AGENTS.md、Skills、Hooks 与 MCP。"
pubDate: 2026-11-29T11:34:56+01:00
category: "AI"
tags: ["Antigravity", "CLI", "AI Agent", "SubAgent", "开发工具", "自动化"]
keywords: ["Antigravity CLI", "agy CLI", "Agentic AI", "SubAgent 架构", "Model Context Protocol", "AGENTS.md", "Context Engineering", "Agent 系统架构", "AI 工程师", "AI 编程智能体"]
featured: false
author: "Alex.Hsiao"
readTime: "12 分钟"
cardImage: "./cover.webp"
cardImageAlt: "Google Antigravity CLI 官方发布主视觉横幅：深色轨道粒子背景搭配彩色像素风 Antigravity A 标志与 Google Antigravity CLI 官方字标"
---

# Antigravity CLI（agy）完全教程：从斜线命令、SubAgent 协作到自定义技能与规则

很多人第一次在终端敲下 `agy` 时，会以为它只是另一个「把聊天窗口搬进 Terminal」的问答工具。真正用上两周后你才会发现：**Antigravity CLI（`agy`）不是聊天机器人，而是一套驻留在你工作目录里的自主工程代理执行框架（Agentic Harness）**。

它能直接读写文件、在操作系统沙箱里跑测试、用斜线命令切换规划与审核工作流、把繁重任务拆给后台并行运行的 **SubAgent**（并通过响应式唤醒彻底告别轮询），更能读懂项目里的版本控制文件——`AGENTS.md`、Rules、Skills、Hooks 与 MCP 服务器——把团队口头约定变成每次启动都自动遵守的工程纪律。

<p class="mfig-source-note"><span class="mfig-source-label">官方原文文档</span> <a href="https://antigravity.google/blog/introducing-google-antigravity-cli">Antigravity CLI 官方公告</a> · <a href="https://antigravity.google/docs/getting-started">Antigravity 快速入门</a> · <a href="https://antigravity.google/docs/cli/reference">CLI 命令与配置完整参考</a> · <a href="https://antigravity.google/docs/cli/modes">CLI 执行模式</a> · <a href="https://antigravity.google/docs/cli/best-practices">CLI 最佳实践</a> · <a href="https://antigravity.google/docs/subagents">Subagents 文档</a> · <a href="https://antigravity.google/docs/skills">Skills</a> &amp; <a href="https://antigravity.google/docs/rules">Rules 规范</a></p>

开始逐章拆解之前，先直接动手体验下面这个 **交互式 `agy` 终端模拟器**。你可以点击上方任意斜线命令按钮，也可以直接在底部输入框输入 `/plan`、`/learn`、`/compact`、`/diff`、`/rewind` 或 `agy --help` 按下 Enter，看看 `agy` 在底层实际触发了哪些工具与上下文变化。

<section class="agy-lab" data-agy-terminal data-lang="zh-hans" aria-labelledby="agy-lab1-title">
  <div class="agy-lab-head">
    <div>
      <span class="agy-lab-kicker">LIVE INTERACTIVE LAB // 01 · 斜线命令模拟终端</span>
      <h3 class="agy-lab-title" id="agy-lab1-title">亲手试跑 agy 核心斜线命令</h3>
      <p class="agy-lab-sub">点击命令芯片，或在底部输入命令（例如 <code>/plan</code>、<code>/learn</code>、<code>/diff</code>、<code>agy --help</code>）按 Enter 查看底层行为。</p>
    </div>
    <span class="agy-lab-badge">INTERACTIVE · HTML/CSS/JS</span>
  </div>
  <div class="agy-term-wrap">
    <div class="agy-term-bar">
      <span class="agy-term-dots" aria-hidden="true"><span class="agy-term-dot"></span><span class="agy-term-dot"></span><span class="agy-term-dot agy-term-dot--gold"></span></span>
      <span class="agy-term-session">agy — ~/workspace/dev-artisan-journal</span>
      <span class="agy-term-mode">AUTO · SANDBOX</span>
    </div>
    <div class="agy-chip-bar" role="group" aria-label="快速体验斜线命令">
      <button type="button" class="agy-chip" data-agy-cmd="/plan" aria-pressed="true">/plan</button>
      <button type="button" class="agy-chip" data-agy-cmd="/grill-me" aria-pressed="false">/grill-me</button>
      <button type="button" class="agy-chip" data-agy-cmd="/learn" aria-pressed="false">/learn</button>
      <button type="button" class="agy-chip" data-agy-cmd="/compact" aria-pressed="false">/compact</button>
      <button type="button" class="agy-chip" data-agy-cmd="/goal" aria-pressed="false">/goal</button>
      <button type="button" class="agy-chip" data-agy-cmd="/schedule" aria-pressed="false">/schedule</button>
      <button type="button" class="agy-chip" data-agy-cmd="/teamwork" aria-pressed="false">/teamwork</button>
      <button type="button" class="agy-chip" data-agy-cmd="/boost" aria-pressed="false">/boost</button>
      <button type="button" class="agy-chip" data-agy-cmd="/browser" aria-pressed="false">/browser</button>
      <button type="button" class="agy-chip" data-agy-cmd="agy --help" aria-pressed="false">agy --help</button>
    </div>
    <div class="agy-term-screen" data-agy-screen role="log" aria-live="polite" aria-label="终端模拟输出"></div>
    <form class="agy-term-form" data-agy-form>
      <span class="agy-term-prompt" aria-hidden="true">&gt;</span>
      <input type="text" class="agy-term-input" data-agy-input value="/plan" placeholder="输入 /plan、/learn、/compact、/diff、/rewind、/fork 或 agy --help" aria-label="输入 agy 模拟命令" />
      <button type="submit" class="agy-term-run">运行 ENTER</button>
    </form>
  </div>
  <div class="agy-inspect-grid">
    <div class="agy-inspect-cell">
      <span class="agy-inspect-label">触发工具 / 机制</span>
      <p class="agy-inspect-val" data-agy-out="tools">—</p>
    </div>
    <div class="agy-inspect-cell">
      <span class="agy-inspect-label">上下文窗口影响</span>
      <p class="agy-inspect-val" data-agy-out="context">—</p>
    </div>
    <div class="agy-inspect-cell">
      <span class="agy-inspect-label">最佳使用时机</span>
      <p class="agy-inspect-val" data-agy-out="when">—</p>
    </div>
  </div>
  <div class="agy-lab-foot">
    <span>LAB 01 · 真实 CLI 行为参照 antigravity.google/docs/cli/reference</span>
    <span>输入 clear 可清空画面 · 支持键盘操作</span>
  </div>
</section>

---

## 步骤 1：安装、启动与核心操作（CLI 参数与快捷键）

安装 `agy` 只需一行官方安装脚本，完全不绑定特定语言运行时：

```bash
# macOS / Linux（默认安装至 ~/.local/bin/agy）
curl -fsSL https://antigravity.google/cli/install.sh | bash

# 验证版本
agy --version
```

Windows 用户可在 PowerShell 运行 `irm https://antigravity.google/cli/install.ps1 | iex`（或在 CMD 下载 `install.cmd`）。安装完成后，进入任意项目目录直接输入 `agy` 即可启动交互式 TUI：

- **认证登录**：本机环境会优先读取系统安全密钥环（macOS Keychain、Linux Secret Service、Windows Credential Manager），未登录时会自动拉起浏览器完成 Google OAuth 或企业 SSO；在远程 SSH 主机上则会自动识别并打印授权链接供本地浏览器完成登录。
- **配置文件位置**：所有偏好设置保存在 `~/.gemini/antigravity-cli/settings.json`（并与 Antigravity 桌面版共享认证与核心参数）。
- **安全退出**：连续按两次 `Ctrl+C`、空输入框按 `Ctrl+D`，或直接输入 `/exit`（`/quit`）。

### 最常用的 CLI 启动参数

除了纯交互模式，你还可以通过启动参数把 `agy` 接入日常脚本、Git Hooks 或 CI 流水线：

| 启动参数 | 用途说明 | 常见实战示例 |
| :--- | :--- | :--- |
| `--mode <mode>` | 指定本次启动的执行模式：`plan`、`accept-edits`、`auto` | `agy --mode plan`（先调研规划再动手） |
| `-p, --prompt <text>` | **Headless 非交互单次模式**，跑完直接输出结果并退出 | `agy -p "审查 git diff 并草拟 commit 信息"` |
| `--output-format` | 配合 `-p` 输出 `text`、`json` 或 `stream-json` | `agy -p "..." --output-format json` |
| `-c, --continue` | 直接续接上一次对话，无需重新交代背景 | `agy -c` |
| `--add-dir <path>` | 把项目外的参考目录加入当前工作区（可重复指定） | `agy --add-dir ../shared-docs` |
| `--sandbox` | 强制启用操作系统级别的终端沙箱隔离执行命令 | `agy --mode auto --sandbox` |

### 每天必背的 8 组快捷键与 `@` 提示技巧

把这几个快捷键练成肌肉记忆，操作流畅度会直接翻倍：

| 快捷键 / 语法 | 效果 | 为什么好用 |
| :--- | :--- | :--- |
| `Shift + Tab` | 循环切换执行模式（`default` → `accept-edits` → `auto` → `plan`） | 想先看计划切 `plan`，确认安全后秒切 `auto` |
| `@路径` / `@subagent` | 在输入框精准引用文件、目录，或直接发消息给特定 SubAgent | 省去代理大海捞针，token 更省、定位更准 |
| `Ctrl + V` | 直接把剪贴板里的截图或录屏粘贴进输入框 | 修前端错位时截图一贴，代理立刻看得见 |
| `Esc` | 立即中断正在跑偏的输出或关闭浮层面板 | 看到检索方向不对立刻刹车，不用干等 |
| `Ctrl + R` | 打开 Artifact 审核面板（查看实施计划或报告） | 确认细节后按 `y` 放行，或 `Shift + A` 全部批准 |
| `Ctrl + O` | 展开／折叠详细工具调用与推理轨迹 | 想核实后台跑了什么命令时一键展开 |
| `Alt + J` / `Ctrl + K` | `Alt+J` 跳至等待确认的 SubAgent；`Ctrl+K` 就地快速批准 | 同时跑多个 SubAgent 时完全不打断主窗口节奏 |
| `Shift + Enter` | 在输入框换行而不提交（或 `Ctrl + G` 打开 `$EDITOR` 编写长 Prompt） | 粘贴多段需求规格不怕手滑提前发出 |

> **安全配置建议**：在 `~/.gemini/antigravity-cli/settings.json` 中开启 `"enableTerminalSandbox": true` 并设置 `"toolPermission": "proceed-in-sandbox"`（或在支持平台使用 `"agentMode": "auto"`），即可让沙箱内的可逆测试命令全自动跑完，而涉及外部或不可逆操作的命令仍会停下来请你把关。

<figure class="agy-avif-fig">
  <img src="/images/antigravity-cli/official-cli-plan-mode.avif" alt="Google Antigravity CLI 官方截图：展示 Plan 模式生成 implementation_plan.md 实施计划 Artifact 并暂停等待审核，提供 y/n 批准拒绝、Shift+A 全部批准、p 预览与 Ctrl+G 编辑器打开等快捷操作" width="896" height="599" loading="lazy" />
  <figcaption><strong>官方 CLI 实机截图 — Plan 模式与 Artifact 审核（AVIF，23.9 KB）：</strong>在 <code>plan</code> 模式下，<code>agy</code> 会先编写 <code>implementation_plan.md</code> 并暂停等待确认，支持 <code>y/n</code>、<code>Shift+A</code>、<code>p</code> 与 <code>Ctrl+G</code> 等键盘审核操作。来源：<a href="https://antigravity.google/docs/cli/modes">Google Antigravity CLI Modes 官方文档</a>。</figcaption>
</figure>

---

## 步骤 2：斜线命令全图鉴（什么时候该打哪一个？）

在 `agy` 输入框敲下 `/` 就会弹出实时自动补全菜单。命令共有三十多条，但日常真正拉开效率差距的核心斜线命令其实就是这 **9 条主力**加上 **3 条安全逃生阀**：

| 斜线命令 | 分类 | 一句话看懂它在做什么 | 什么时候该打这一个？ |
| :--- | :--- | :--- | :--- |
| `/plan [task]` | 规划 | 先探索代码库、澄清需求，再输出可审核的实施计划 Artifact | 跨多文件修改、重构核心模块，或动手前想先确认蓝图时 |
| `/grill-me [task]` | 规划 | 一次问一题交互访谈，每题附推荐答案，先帮你把模糊规格问清 | 脑中只有大方向、不想让代理靠猜硬写时 |
| `/learn [rule]` | 记忆 | 将本轮对话的纠正或配置技巧提炼成可审核的 `AGENTS.md` / `SKILL.md` 提案 | 刚纠正完代理习惯，希望以后永远记住不再重犯时 |
| `/compact [next]` | 上下文 | 把前面冗长历史浓缩成精炼检查点，释放上下文并可衔接下一句 | 刚完成探索、跑完一个阶段，或 `/context` 显示窗口变满时 |
| `/goal <objective>` | 自主长程 | 进入自主验证闭环，持续修改与重跑测试直到目标验证通过 | 有清晰「可验证完成标准」（例如 `bun test` 全绿）不想每步手动催时 |
| `/schedule <when>` | 调度 | 创建一次性计时器或 Cron 定时任务，到点自动唤醒代理（别再用 shell `sleep`） | 定时检查 CI 部署、隔 10 分钟巡检远程任务或周期性巡查时 |
| `/teamwork <task>` | 多代理 | 启动多角色协作团队分工推进大型长程项目（付费方案） | 横跨后端、前端、测试与文档的大型里程碑 |
| `/boost <task>` | 深度推理 | 启动按需多代理深度推理循环（付费方案） | 卡在深层架构取舍、并发竞态 Bug 或棘手性能瓶颈时 |
| `/browser <task>` | 浏览器实测 | 通过 Chrome DevTools MCP 委派 `browser` SubAgent 操控 Chrome 验证 UI | 检查页面错位、抓取 Console/Network 报错、多视口截图确认 |

除此之外，还有三条 **会话救援命令** 强烈建议立刻收进口袋：

- **`/diff`**：打开交互式 Diff 查看器，按文件与回合审阅改动。
- **`/rewind`（别名 `/undo`）**：改偏或把构建改坏时，直接把对话回滚到上一个健康回合，无需重开会话。
- **`/fork`（别名 `/branch`）**：把当前稳定进度克隆出平行实验分支，放心测试高风险方案；失败就用 `/resume` 一键切回原主线。

---

## 步骤 3：SubAgent 分工与响应式唤醒（Reactive Wakeup）

刚开始用 AI 写代码的人，最容易踩的坑就是把**调研、改代码、跑构建、查文档、写测试**全塞进同一个对话窗口。很快你就会发现模型开始忘掉开头定下的规范、回复变慢、判断力下滑——这就是上下文污染。

`agy` 的解法是把主对话当成 **协调者（Coordinator）**，把独立且消耗大量 token 的工作委派给后台 **SubAgent**。每个 SubAgent 启动时都拥有**完全干净的独立上下文窗口**，跑完只把精炼结论送回主会话。

### 为什么「响应式唤醒（Reactive Wakeup）」如此关键？

传统自动化脚本常写 `while true; do sleep 5; check_status; done` 来轮询后台任务——这不仅浪费 token，还会把主对话塞满毫无意义的「还没好吗？」记录。

在 Antigravity 中，主代理与 SubAgent、后台命令、定时调度器之间通过**事件驱动的消息系统**相连：主代理派发完任务后，完全不需要轮询，直接继续做别的事或结束当前回合即可；**只要任意 SubAgent 发回消息、后台任务结束或定时触发，系统会自动唤醒主代理并将完整结果直接注入上下文**。

### 三种工作区隔离模式（Workspace Isolation）

派发并行 SubAgent 时，务必先规划好**文件所有权（绝不让两个 SubAgent 同时修改同一个文件）**，并选择恰当的隔离模式：

1. **`inherit`（继承当前工作区）**：与主代理共享同一目录。最适合只读调研（例如内置 `research` SubAgent）、验证检查，或已严格切分「互不重叠文件」的快速协作。
2. **`share`（共享仓库的独立工作副本）**：类似 `git worktree`，共享底层 `.git` 对象不浪费磁盘空间，却给每位作者独立的工作树，适合多人同时改码并各自编译测试。
3. **`branch`（完全隔离克隆分支）**：为高风险实验或独立重构创建隔离环境，失败直接销毁、成功再合并。

> **何时升级到 `run_workflow`（动态工作流）？** 当任务不只是「一两位 SubAgent」，而是**要对 20 个文件逐一审查，或执行「调研 → 实现 → 测试 → 汇总」的多阶段流水线**时，直接运行 `/run-workflow`（底层调用 `run_workflow` 工具），让代理编写一小段 Python 编排脚本，用 `parallel`、`pipeline` 与 `agent` 原语完成大规模扇出与汇聚。

<figure class="agy-avif-fig">
  <img src="/images/antigravity-cli/official-cli-workflow-tree.avif" alt="Google Antigravity CLI 官方截图：在终端执行 /run-workflow 对 src/bookstore 四个 Python 模块并行扇出 research SubAgents，实时展示 Discover 与 Review 阶段树状进度与 3/4 agents running 状态栏" width="1200" height="678" loading="lazy" />
  <figcaption><strong>官方 CLI 实机截图 — <code>/run-workflow</code> 并行扇出 SubAgents（AVIF，45.6 KB）：</strong>实际终端同时派发 4 位 <code>research</code> SubAgent 并行审查 <code>src/bookstore</code>，并在实时阶段树与底部状态栏呈现进度（<code>3/4 agents running</code>）。来源：<a href="https://antigravity.google/docs/dynamic-workflows">Google Antigravity Dynamic Workflows 官方文档</a>。</figcaption>
</figure>

<figure class="mfig-fig mfig-fig-arch">
  <figcaption>
    <span class="card-tag">FIG 01 // SUBAGENT ORCHESTRATION &amp; REACTIVE WAKEUP</span>
    <p class="mfig-fig-title">协调者、三种工作区隔离与响应式唤醒架构</p>
    <p class="mfig-fig-sub">主会话只保留决策与汇总，将重度读写派发给互不重叠的并行 SubAgent；任务完成后由事件总线自动唤醒，全程零轮询。</p>
  </figcaption>
  <div class="mfig-scroll">
    <svg class="mfig-svg" viewBox="0 0 760 320" role="img" aria-label="Antigravity CLI SubAgent 协作与响应式唤醒架构图">
      <rect x="6" y="6" width="748" height="308" fill="#F5F4F0" stroke="#DEDDD6" stroke-width="0.9"/>
      <text x="218" y="24" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="9.5" font-weight="700" fill="#65645E">invoke_subagent (NO POLLING)</text>
      <text x="504" y="24" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="9.5" font-weight="700" fill="#65645E">send_message</text>
      <rect x="22" y="64" width="166" height="192" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1"/>
      <rect x="22" y="64" width="166" height="30" fill="#1C1C1A"/>
      <text x="105" y="83" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="10.5" font-weight="700" fill="#D6B25E">COORDINATOR</text>
      <text x="105" y="118" text-anchor="middle" font-family="DejaVu Sans, Noto Sans CJK SC, sans-serif" font-size="12" font-weight="700" fill="#1C1C1A">主代理 (agy TUI)</text>
      <text x="105" y="140" text-anchor="middle" font-family="DejaVu Sans, Noto Sans CJK SC, sans-serif" font-size="10.5" fill="#4A4944">保持干净上下文窗口</text>
      <line x1="36" y1="156" x2="174" y2="156" stroke="#DEDDD6" stroke-width="0.8"/>
      <text x="36" y="176" font-family="DejaVu Sans Mono, monospace" font-size="9.5" fill="#4A4944">• /plan 拆解与分工</text>
      <text x="36" y="196" font-family="DejaVu Sans Mono, monospace" font-size="9.5" fill="#4A4944">• 划分不重叠文件</text>
      <text x="36" y="216" font-family="DejaVu Sans Mono, monospace" font-size="9.5" fill="#4A4944">• Alt+J / Ctrl+K</text>
      <text x="36" y="238" font-family="DejaVu Sans Mono, monospace" font-size="9.5" font-weight="700" fill="#1C1C1A">派发后即休眠等待</text>
      <path d="M 188 160 L 216 160 M 216 74 L 216 246 M 216 74 L 244 74 M 216 160 L 244 160 M 216 246 L 244 246" fill="none" stroke="#1C1C1A" stroke-width="1"/>
      <polygon points="248,74 241,70 241,78" fill="#1C1C1A"/>
      <polygon points="248,160 241,156 241,164" fill="#1C1C1A"/>
      <polygon points="248,246 241,242 241,250" fill="#1C1C1A"/>
      <rect x="250" y="38" width="222" height="72" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="264" y="58" font-family="DejaVu Sans Mono, monospace" font-size="10.5" font-weight="700" fill="#1C1C1A">SubAgent A · research</text>
      <rect x="404" y="45" width="58" height="18" fill="#E8E7E1" stroke="#65645E" stroke-width="0.7"/>
      <text x="433" y="57" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="700" fill="#1C1C1A">inherit</text>
      <text x="264" y="79" font-family="DejaVu Sans, Noto Sans CJK SC, sans-serif" font-size="10.5" fill="#4A4944">只读扫描代码库与文档</text>
      <text x="264" y="97" font-family="DejaVu Sans Mono, monospace" font-size="9.5" fill="#65645E">Clean context · Read-only</text>
      <rect x="250" y="124" width="222" height="72" fill="#F0EFEB" stroke="#9A7420" stroke-width="1"/>
      <text x="264" y="144" font-family="DejaVu Sans Mono, monospace" font-size="10.5" font-weight="700" fill="#1C1C1A">SubAgent B · worker</text>
      <rect x="404" y="131" width="58" height="18" fill="#EDE4CC" stroke="#9A7420" stroke-width="0.7"/>
      <text x="433" y="143" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="700" fill="#1C1C1A">share</text>
      <text x="264" y="165" font-family="DejaVu Sans, Noto Sans CJK SC, sans-serif" font-size="10.5" fill="#4A4944">独立工作副本（类似 worktree）</text>
      <text x="264" y="183" font-family="DejaVu Sans Mono, monospace" font-size="9.5" fill="#65645E">Parallel edits · Shared .git</text>
      <rect x="250" y="210" width="222" height="72" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="264" y="230" font-family="DejaVu Sans Mono, monospace" font-size="10.5" font-weight="700" fill="#1C1C1A">SubAgent C · sandbox</text>
      <rect x="404" y="217" width="58" height="18" fill="#E8E7E1" stroke="#65645E" stroke-width="0.7"/>
      <text x="433" y="229" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="700" fill="#1C1C1A">branch</text>
      <text x="264" y="251" font-family="DejaVu Sans, Noto Sans CJK SC, sans-serif" font-size="10.5" fill="#4A4944">完全隔离分支，高风险实测</text>
      <text x="264" y="269" font-family="DejaVu Sans Mono, monospace" font-size="9.5" fill="#65645E">Isolated clone · Safe merge</text>
      <path d="M 472 74 L 502 74 M 472 160 L 502 160 M 472 246 L 502 246 M 502 74 L 502 246 M 502 94 L 534 94" fill="none" stroke="#1C1C1A" stroke-width="1" stroke-dasharray="3 2"/>
      <polygon points="538,94 531,90 531,98" fill="#1C1C1A"/>
      <rect x="540" y="48" width="198" height="92" fill="#EDE4CC" stroke="#9A7420" stroke-width="1"/>
      <text x="639" y="70" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="10" font-weight="700" fill="#1C1C1A">REACTIVE WAKEUP</text>
      <text x="639" y="92" text-anchor="middle" font-family="DejaVu Sans, Noto Sans CJK SC, sans-serif" font-size="11.5" font-weight="700" fill="#1C1C1A">事件驱动自动唤醒</text>
      <text x="639" y="112" text-anchor="middle" font-family="DejaVu Sans, Noto Sans CJK SC, sans-serif" font-size="10" fill="#4A4944">消息抵达或任务完成即自动恢复</text>
      <text x="639" y="129" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="9" fill="#4A4944">Zero polling · Zero sleep loop</text>
      <line x1="639" y1="140" x2="639" y2="168" stroke="#1C1C1A" stroke-width="1"/>
      <polygon points="639,172 635,165 643,165" fill="#1C1C1A"/>
      <rect x="540" y="174" width="198" height="100" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1"/>
      <rect x="540" y="174" width="198" height="26" fill="#1C1C1A"/>
      <text x="639" y="191" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="10" font-weight="700" fill="#F0EFEB">VERIFY &amp; SHIP</text>
      <text x="554" y="218" font-family="DejaVu Sans Mono, monospace" font-size="9.5" fill="#1C1C1A">1. /diff 逐文件审查改动</text>
      <text x="554" y="237" font-family="DejaVu Sans Mono, monospace" font-size="9.5" fill="#1C1C1A">2. bun run build / test</text>
      <text x="554" y="256" font-family="DejaVu Sans Mono, monospace" font-size="9.5" fill="#1C1C1A">3. /browser 视觉验收后推送</text>
    </svg>
  </div>
  <div class="mfig-fig-src">SOURCE · ANTIGRAVITY OFFICIAL SUBAGENTS &amp; WORKSPACE MODES ARCHITECTURE</div>
</figure>

---

## 步骤 4：自定义系统（`AGENTS.md`、Rules、Skills、Hooks、MCP）

想把通用 AI 改造成「懂你们团队规范的资深工程师」，关键不在于每次都粘贴一千字长 Prompt，而是用好 Antigravity 的 **五种自定义积木**：

| 自定义类型 | 配置路径 | 生效范围 | 最适合用来做什么 |
| :--- | :--- | :--- | :--- |
| **Rules（规则）** | `AGENTS.md`、`GEMINI.md`、`.agents/rules/*.md` | 层级式（从当前目录向上遍历到 `.git` 根目录） | 强制包管理器、代码风格、禁令与验证门槛 |
| **Skills（技能）** | `.agents/skills/<name>/SKILL.md` | **渐进披露（Progressive Disclosure）** | 封装多步骤 SOP、发布手册，附带 `scripts/` 与 `references/` |
| **Plugins（插件）** | `plugins/<name>/plugin.json` | 打包套件 | 将一整组相关 Skills、Rules、SubAgents 与 MCP 打包共享 |
| **Hooks（生命周期钩子）** | `hooks.json` | 生命周期事件（如工具执行前后） | 自动跑 formatter、拦截危险命令或记录审计日志 |
| **MCP Servers** | `mcp_config.json` | 外部工具集成 | 连接数据库、浏览器 Chrome DevTools、内部 API 与监控系统 |

### 加载优先级与上下文预算（别让规则撑爆窗口）

当项目与本机同时存在多份配置时，Antigravity 会按**从高到低 5 个层级**加载；同名冲突时由**高优先层覆盖低优先层**，且同一文件会按解析后的真实路径自动**去重（Deduplication）**：

1. **Workspace Project（最高）**：从当前工作目录（CWD）一路向上遍历至仓库根目录的 `AGENTS.md`、`GEMINI.md` 与 `.agents/`（同样兼容 `.agent/`、`_agents/`、`_agent/`）。
2. **Declared Configurations**：工作区内 `skills.json` 或 `plugins.json` 显式注册的条目。
3. **Global Discovery**：本机全局目录 `~/.gemini/config/`（作用于这台机器上的所有项目）。
4. **Built-in Customizations**：内置附带技能（如 `antigravity-guide`、`agy-customizations`），按名称挂载，其规则**不扣减**规则预算。
5. **Global Declared Configurations（最低）**：全局 JSON 配置文件显式列出的条目。

同时系统内置两道精准的上下文保护机制：
- **渐进披露（Progressive Disclosure）**：Skills 默认**不会**整份塞进上下文，只注入 `name` 与 `description`；唯有模型或用户决定激活时才读取完整 `SKILL.md`。
- **规则预算保护**：单个规则文件上限 **24 KB（24,000 bytes）**，所有常驻与全局规则共享 **20,000 tokens** 的专属预算；超额的规则会优雅降级为文件路径指针，让代理需要时再读，绝不挤压主对话空间。

<figure class="agy-avif-fig">
  <img src="/images/antigravity-cli/official-cli-agents-panel.avif" alt="Google Antigravity CLI 官方 /agents 面板截图：清晰并列项目工作区 .agents/agents/{agent_name}/agent.md 与本机全局 ~/.gemini/config/agents/{agent_name}/agent.md 路径及可用代理列表" width="896" height="599" loading="lazy" />
  <figcaption><strong>官方 CLI 实机截图 — <code>/agents</code> 工作区与全局路径查看（AVIF，14.0 KB）：</strong>在交互式 <code>/agents</code> 面板中可一眼对照 Workspace（<code>.agents/</code>）与 Global（<code>~/.gemini/config/</code>）配置路径并实时管理活跃 SubAgent。来源：<a href="https://antigravity.google/docs/cli/commands/agents">Google Antigravity CLI <code>/agents</code> 官方参考</a>。</figcaption>
</figure>

动手操作下面第二个交互实验室：勾选或关闭不同自定义层，实时观察优先级排序、冲突胜出层、解析路径与规则预算条如何动态变化！

<section class="agy-lab" data-agy-precedence data-lang="zh-hans" aria-labelledby="agy-lab2-title">
  <div class="agy-lab-head">
    <div>
      <span class="agy-lab-kicker">LIVE INTERACTIVE LAB // 02 · 自定义优先级交互检视器</span>
      <h3 class="agy-lab-title" id="agy-lab2-title">实时模拟加载顺序、冲突覆盖与规则预算</h3>
      <p class="agy-lab-sub">开关左侧 6 个自定义来源，右侧立即重算有效优先堆栈、解析文件路径与 20,000-token 规则预算占比。</p>
    </div>
    <span class="agy-lab-badge">PRECEDENCE ENGINE · LIVE</span>
  </div>
  <div class="agy-prec-grid">
    <div class="agy-prec-controls">
      <div class="agy-prec-actions">
        <button type="button" class="agy-btn" data-agy-preset="full">全部启用（团队完整版）</button>
        <button type="button" class="agy-btn" data-agy-preset="solo">极简个人配置</button>
      </div>
      <div class="agy-toggle-list">
        <label class="agy-toggle-row is-active"><input type="checkbox" data-agy-layer="agentsMd" checked /><span class="agy-toggle-text"><span class="agy-toggle-name">Workspace AGENTS.md / GEMINI.md</span><span class="agy-toggle-path">./AGENTS.md → 向上遍历至 .git 根目录</span></span></label>
        <label class="agy-toggle-row is-active"><input type="checkbox" data-agy-layer="workspaceRules" checked /><span class="agy-toggle-text"><span class="agy-toggle-name">Workspace Rules</span><span class="agy-toggle-path">.agents/rules/*.md · .agents/rules.json</span></span></label>
        <label class="agy-toggle-row is-active"><input type="checkbox" data-agy-layer="projectSkills" checked /><span class="agy-toggle-text"><span class="agy-toggle-name">Project Skills（渐进披露）</span><span class="agy-toggle-path">.agents/skills/&lt;name&gt;/SKILL.md · skills.json</span></span></label>
        <label class="agy-toggle-row is-active"><input type="checkbox" data-agy-layer="globalConfig" checked /><span class="agy-toggle-text"><span class="agy-toggle-name">User Global Config</span><span class="agy-toggle-path">~/.gemini/config/ · settings.json</span></span></label>
        <label class="agy-toggle-row is-active"><input type="checkbox" data-agy-layer="builtinSkills" checked /><span class="agy-toggle-text"><span class="agy-toggle-name">Built-in Skills &amp; Plugins</span><span class="agy-toggle-path">builtin:antigravity-guide · agy-customizations</span></span></label>
        <label class="agy-toggle-row is-active"><input type="checkbox" data-agy-layer="mcpServers" checked /><span class="agy-toggle-text"><span class="agy-toggle-name">MCP Servers</span><span class="agy-toggle-path">.agents/mcp_config.json（外部工具提供者）</span></span></label>
      </div>
    </div>
    <div class="agy-prec-preview">
      <div class="agy-stack-box">
        <div class="agy-stack-head">
          <span>有效优先级堆栈（高 → 低）</span>
          <span data-agy-winner>最高优先（冲突时胜出）</span>
        </div>
        <div class="agy-stack-items" data-agy-stack></div>
      </div>
      <div>
        <div class="agy-budget-row">
          <span data-agy-budget-text>规则上下文预算估算</span>
        </div>
        <div class="agy-budget-track"><div class="agy-budget-fill" data-agy-budget-fill></div></div>
      </div>
      <pre class="agy-resolved-pre" data-agy-paths></pre>
    </div>
  </div>
  <div class="agy-lab-foot">
    <span>LAB 02 · 依据官方 agy-customizations 加载优先级与去重规则</span>
    <span>单文件上限 24 KB · 规则预算 20,000 tokens · 内置规则免计预算</span>
  </div>
</section>

<figure class="mfig-fig mfig-fig-arch">
  <figcaption>
    <span class="card-tag">FIG 02 // CUSTOMIZATION PRECEDENCE &amp; PROGRESSIVE DISCLOSURE</span>
    <p class="mfig-fig-title">自定义 5 层优先级与渐进披露预算架构</p>
    <p class="mfig-fig-sub">项目目录规则优先于全局与内置配置；Skills 默认只加载描述以节省窗口，所有规则按真实路径去重。</p>
  </figcaption>
  <div class="mfig-scroll">
    <svg class="mfig-svg" viewBox="0 0 760 300" role="img" aria-label="Antigravity 自定义系统 5 层优先级与渐进披露架构图">
      <rect x="6" y="6" width="748" height="288" fill="#F5F4F0" stroke="#DEDDD6" stroke-width="0.9"/>
      <rect x="22" y="22" width="430" height="256" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="36" y="42" font-family="DejaVu Sans Mono, monospace" font-size="10" font-weight="700" letter-spacing="0.8" fill="#1C1C1A">LOADING PRIORITY (HIGHEST #1 → LOWEST #5)</text>
      <rect x="36" y="54" width="402" height="36" fill="#EDE4CC" stroke="#9A7420" stroke-width="1"/>
      <text x="48" y="76" font-family="DejaVu Sans Mono, monospace" font-size="10.5" font-weight="700" fill="#1C1C1A">#1  Workspace Project</text>
      <text x="426" y="76" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="9.5" fill="#4A4944">AGENTS.md · .agents/ (CWD → root)</text>
      <rect x="36" y="98" width="402" height="36" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="48" y="120" font-family="DejaVu Sans Mono, monospace" font-size="10.5" font-weight="700" fill="#1C1C1A">#2  Declared Configs</text>
      <text x="426" y="120" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="9.5" fill="#4A4944">skills.json · plugins.json</text>
      <rect x="36" y="142" width="402" height="36" fill="#F5F4F0" stroke="#4A4944" stroke-width="0.9"/>
      <text x="48" y="164" font-family="DejaVu Sans Mono, monospace" font-size="10.5" font-weight="700" fill="#1C1C1A">#3  Global Discovery</text>
      <text x="426" y="164" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="9.5" fill="#4A4944">~/.gemini/config/ (machine-local)</text>
      <rect x="36" y="186" width="402" height="36" fill="#E8E7E1" stroke="#65645E" stroke-width="0.8"/>
      <text x="48" y="208" font-family="DejaVu Sans Mono, monospace" font-size="10.5" font-weight="700" fill="#1C1C1A">#4  Built-in Mounted</text>
      <text x="426" y="208" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="9.5" fill="#4A4944">Bundled skills · budget-exempt</text>
      <rect x="36" y="230" width="402" height="36" fill="#E8E7E1" stroke="#8F8E88" stroke-width="0.8"/>
      <text x="48" y="252" font-family="DejaVu Sans Mono, monospace" font-size="10.5" font-weight="700" fill="#4A4944">#5  Global Declared</text>
      <text x="426" y="252" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="9.5" fill="#65645E">Global JSON manifest entries</text>
      <line x1="452" y1="150" x2="480" y2="150" stroke="#1C1C1A" stroke-width="1.1"/>
      <polygon points="484,150 477,146 477,154" fill="#1C1C1A"/>
      <rect x="486" y="22" width="252" height="256" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="500" y="42" font-family="DejaVu Sans Mono, monospace" font-size="10" font-weight="700" letter-spacing="0.8" fill="#1C1C1A">CONTEXT &amp; DISCLOSURE</text>
      <rect x="500" y="56" width="224" height="64" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="512" y="76" font-family="DejaVu Sans, Noto Sans CJK SC, sans-serif" font-size="11.5" font-weight="700" fill="#1C1C1A">常驻规则（Always-On）</text>
      <text x="512" y="95" font-family="DejaVu Sans Mono, monospace" font-size="9.5" fill="#4A4944">单文件上限 24 KB · 总预算 20k</text>
      <text x="512" y="111" font-family="DejaVu Sans, Noto Sans CJK SC, sans-serif" font-size="9.5" fill="#65645E">超额自动降级为按需读取指针</text>
      <rect x="500" y="130" width="224" height="64" fill="#EDE4CC" stroke="#9A7420" stroke-width="0.9"/>
      <text x="512" y="150" font-family="DejaVu Sans, Noto Sans CJK SC, sans-serif" font-size="11.5" font-weight="700" fill="#1C1C1A">技能渐进披露（Skills）</text>
      <text x="512" y="169" font-family="DejaVu Sans Mono, monospace" font-size="9.5" fill="#1C1C1A">默认只加载 name + description</text>
      <text x="512" y="185" font-family="DejaVu Sans, Noto Sans CJK SC, sans-serif" font-size="9.5" fill="#4A4944">触发时才读 SKILL.md 与 references/</text>
      <rect x="500" y="204" width="224" height="62" fill="#181816" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="512" y="224" font-family="DejaVu Sans Mono, monospace" font-size="10" font-weight="700" fill="#D6B25E">DEDUP + HOOKS + MCP</text>
      <text x="512" y="242" font-family="DejaVu Sans, Noto Sans CJK SC, sans-serif" font-size="10" fill="#F0EFEB">同路径规则绝不重复注入</text>
      <text x="512" y="258" font-family="DejaVu Sans Mono, monospace" font-size="9" fill="#C9C7BD">hooks.json · mcp_config.json</text>
    </svg>
  </div>
  <div class="mfig-fig-src">SOURCE · ANTIGRAVITY CUSTOMIZATION SYSTEM SPECIFICATION</div>
</figure>

### 5 分钟直接复制上线的最小模板

**1. 项目根目录 `AGENTS.md`（无需 frontmatter，始终生效）：**

```markdown
## Package Manager & Verification
- Always use Bun (`bun install`, `bun run build`, `bun test`). Never use npm or yarn.
- Run `bun run build` and verify zero errors before finishing any code edit.

## Localization & Assets
- Keep `index.md`, `index.zh-hant.md`, and `index.zh-hans.md` in sync in the same commit.
- Compress new inline raster assets to lightweight AVIF or WebP before committing.
```

**2. 项目技能 `.agents/skills/release-check/SKILL.md`（按需触发的 SOP）：**

```markdown
---
name: release-check
description: >-
  Run pre-release checks before merging or deploying. Use when the user asks
  to verify a build, check broken links, or prepare a release commit.
---

# Release Check Runbook

1. Run `bun run build` and confirm exit code 0.
2. Verify modified external URLs return HTTP 200.
3. Inspect `git status` to ensure no scratch files are staged.
```

---

## 步骤 5：把真实项目打造成「自动运转的系统」（实战示例与核查表）

纸上谈兵不如直接看一个每天都在真实运转的项目——**就是你此刻正在阅读的这座 Astro 博客本身**：

1. **规则定锚（`AGENTS.md`）**：明确规定全站统一使用 `Bun`、每篇文章必须同步三语（繁中／简中／英文）、图片必须压缩为轻量格式，且所有外部来源必须附上经验证 HTTP 200 的原始链接。
2. **知识封装（`.agents/skills/`）**：把站点目录结构与图片压缩脚本放进 `dev-guide/SKILL.md`，把单色编辑视觉规范放进 `alex-trinity-block-style/SKILL.md`；平时不占上下文，写文章或画图表时自动加载。
3. **并行分工（SubAgents）**：更新多篇文章或重构静态资产时，主代理拆出互不重叠文件的 SubAgents 并行生成内容、压缩 AVIF／WebP，并用 `read_file` 实眼检查每张图表是否重叠，完成后靠响应式唤醒回到主代理统一执行 `bun run build`。
4. **复利迭代（`/learn` + `/compact` + `/schedule`）**：只要踩过一次坑（例如 Markdown 原始 HTML 块不能留空行），立刻用 `/learn` 写进项目规范；里程碑告一段落就 `/compact` 清场；推送后若想周期巡检部署状态就用 `/schedule`。

<figure class="agy-avif-fig">
  <img src="/images/antigravity-cli/agy-workflow-blueprint.avif" alt="Antigravity CLI 端到端实战蓝图（AVIF）：从 01 规则启动、02 对齐计划、03 并行扇出、04 实证验收，到 05 /learn 回写形成复利循环" width="1200" height="500" loading="lazy" />
  <figcaption><strong>端到端实战蓝图（原生 AVIF，仅 23.2 KB）：</strong>把 <code>AGENTS.md</code>、<code>/plan</code>、并行 SubAgent、<code>/diff</code>／<code>/browser</code> 验收与 <code>/learn</code> 串成闭环，每一次纠正都会让项目变得更聪明。</figcaption>
</figure>

### 上线前 6 点核查表

把这张清单放进团队新人手册，任何人 10 分钟就能把 `agy` 调校到专业水准：

- [ ] **建立项目 `AGENTS.md`**：写清包管理器、测试／构建命令与不可触碰的红线。
- [ ] **开启终端沙箱**：在 `~/.gemini/antigravity-cli/settings.json` 启用 `enableTerminalSandbox: true`。
- [ ] **先规划再改文件**：遇到跨文件需求先跑 `/grill-me` 或 `/plan`，按 `Ctrl+R` 审完再动手。
- [ ] **善用 SubAgent 隔离**：重度调研交给 `research`，多文件并行修改明确划分文件所有权或使用 `share`／`branch`。
- [ ] **固定验证闭环**：改完代码必跑 `/diff` + 本地测试／构建，有 UI 改动就跑 `/browser` 截图核验。
- [ ] **收尾做复利**：把这次学到的经验用 `/learn` 沉淀成规则或 Skill，长对话告一段落就跑 `/compact`。

### 延伸阅读与官方资源

- [Antigravity 官方首页](https://antigravity.google/) 与 [完整文档入口（含 `/llms.txt` 索引）](https://antigravity.google/docs)
- [Antigravity CLI 命令、快捷键与 `settings.json` 完整参考](https://antigravity.google/docs/cli/reference)
- [Antigravity CLI 最佳实践指南](https://antigravity.google/docs/cli/best-practices)
- [Subagents 自定义与权限配置文档](https://antigravity.google/docs/subagents) 与 [Dynamic Workflows 动态编排](https://antigravity.google/docs/dynamic-workflows)
- [自定义系统：Skills](https://antigravity.google/docs/skills) · [Rules](https://antigravity.google/docs/rules) · [Hooks](https://antigravity.google/docs/hooks) · [Plugins](https://antigravity.google/docs/plugins) · [MCP](https://antigravity.google/docs/mcp) · [Terminal Sandbox](https://antigravity.google/docs/sandbox)

<p class="mfig-source-note"><span class="mfig-source-label">参考与原始出处</span> 本文所有命令、快捷键、配置键、自定义优先级与官方实机画面均核对自 Google Antigravity 官方发布与文档：<a href="https://antigravity.google/blog/introducing-google-antigravity-cli">Introducing Google Antigravity CLI</a>、<a href="https://antigravity.google/docs/getting-started">Getting Started</a>、<a href="https://antigravity.google/docs/cli/reference">CLI Reference</a>、<a href="https://antigravity.google/docs/cli/modes">CLI Modes</a>、<a href="https://antigravity.google/docs/cli/commands/agents">CLI <code>/agents</code></a>、<a href="https://antigravity.google/docs/cli/best-practices">CLI Best Practices</a>、<a href="https://antigravity.google/docs/dynamic-workflows">Dynamic Workflows</a>、<a href="https://antigravity.google/docs/subagents">Subagents</a>、<a href="https://antigravity.google/docs/skills">Skills</a>、<a href="https://antigravity.google/docs/rules">Rules</a> 与 <a href="https://antigravity.google/llms.txt">antigravity.google/llms.txt</a>。</p>

<script src="/js/antigravity-cli-demo.js" defer></script>
