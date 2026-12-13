---
title: "ok-use：专为 Coding Agent 打造的 Windows 电脑操作 MCP，不烧截图 Token 也不抢鼠标焦点"
description: "深入解析 ok-use（v1.1.0，Apache-2.0）如何以 Windows UI Automation、后台 Win32/MSAA 控制、一次性 UAC 提权服务器、Playwright CDP 持久会话与 Python 脚本 Skill，取代高耗能的截图式 Computer Use——在 Codex 与 Claude Code 基准测试中平均降本 3.9 倍、提速 1.7 倍。"
pubDate: 2026-12-13T05:54:53+01:00
category: "AI Engineering"
tags: ["AI Agents", "Windows", "Computer Use", "MCP", "UI Automation", "Playwright", "Codex", "Claude Code"]
keywords: ["ok-use", "Windows 电脑操作", "Windows computer use", "Coding Agent", "MCP 服务器", "Windows UI Automation", "UIA", "MSAA", "无障碍树", "UIPI 权限隔离", "UAC 提权服务器", "后台窗口控制", "Playwright CDP 持久会话", "ok_use.client", "Agent Skill", "Codex CLI", "Claude Code", "Antigravity"]
featured: false
author: "Alex.Hsiao"
readTime: "12 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "ok-use Windows 电脑操作文章封面图，展示无障碍树自动化、后台控制、一次性 UAC 提权架构与 3.9 倍成本降幅"
---

内置的 Windows Computer Use 往往像是在“蒙眼截图循环”里操作桌面：Coding Agent 每看一次对话框就得截取整张窗口或屏幕画面，单张图就烧掉 **1,500–2,500 个 Vision Token**；点击按钮时还会强行把目标窗口拉到前台、抢走你的鼠标光标与键盘焦点；一旦遇到管理员（UAC）窗口，更会立刻被 Windows 的 **UIPI（User Interface Privilege Isolation，用户界面特权隔离）** 挡在门外。**`ok-oldking/ok-use`**（v1.1.0，Apache-2.0）彻底翻转了这套流程：优先读取 Windows 无障碍树、通过 Win32 消息与 MSAA 在后台操作被遮挡的窗口、以一次性 UAC 授权的本地 HTTP 提权服务器突破 UIPI 限制，并通过 Agent Skill 引导模型用 Python 脚本串接多步骤操作。

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://github.com/ok-oldking/ok-use" target="_blank" rel="noopener noreferrer">ok-oldking/ok-use: Windows computer use for coding agents</a> · <a href="https://github.com/ok-oldking/ok-use/blob/main/ok_use/skill.py" target="_blank" rel="noopener noreferrer">ok_use/skill.py — ok-use Agent Skill</a> · <a href="https://github.com/ok-oldking/ok-use/blob/main/bench/RESULTS.md" target="_blank" rel="noopener noreferrer">bench/RESULTS.md — Agent use comparison: ok-use vs computer use</a> · <a href="https://pypi.org/project/ok-use/" target="_blank" rel="noopener noreferrer">ok-use on PyPI</a></p>

<figure class="mfig"><img src="/images/ok-use-windows-computer-use/fig01-compare-all.avif" alt="Codex 与 Claude Code 综合基准测试图表，显示 ok-use 相比内置 Computer Use 便宜 3.9 倍且快 1.7 倍" width="1200" height="630" loading="eager" /><figcaption>FIG 01 // Codex（gpt-6.2-sol）与 Claude Code（Haiku 5.5）综合基准结果：ok-use 平均成本降低 3.9 倍（$0.033 对比 $0.131）、速度提升 1.7 倍（54 秒对比 92 秒），通过率达 39/40（对照组 36/36）。</figcaption></figure>

---

## 1. 为什么内置 Computer Use 在 Windows 上处处受限？

无论是一般开发者想自动化日常流程，还是资深工程师在设计 Agent 工具链，纯截图驱动的 Computer Use 在 Windows 上都会遇到三个结构性瓶颈：

- **截图 Token 燃烧过快：** 每次调用 `screenshot` 都会将约 **1,500–2,500 个视觉 Token** 塞进 Context，且这些图像 Token 会在后续轮次重复计费。只要遇到多字段表单、下拉菜单或反复确认状态的任务，单次执行就可能膨胀到数十万 Token。
- **抢占前台焦点与鼠标光标：** 传统 Computer Use 必须把窗口拉到最上层、移动实体鼠标并将按键送到当前系统焦点。Agent 在操作桌面时，开发者几乎无法同时在 IDE 或终端继续工作。
- **Windows UIPI 封锁管理员窗口：** 基于 **User Interface Privilege Isolation（UIPI）** 安全机制，从普通权限终端启动的 Coding Agent 无法对以管理员身份运行的程序（例如设备管理器、服务、任务管理器或提权安装程序）发送输入或窗口消息。

---

## 2. `ok-use` 的核心解法

### 什么是 Windows 无障碍树？（文字优先于截图）

在谈底层 API 之前，先用大白话理解什么是**无障碍树（Accessibility Tree）**。这套机制最初是为了让 **Windows Narrator（讲述人）** 或 **NVDA** 等读屏软件，能够把屏幕上的界面朗读给视障用户听而设计的。因此，每个原生 Windows 应用程序都会对外暴露一棵实时的结构化控件树（`button`、`edit`、`combobox`、`checkbox`、`tabitem` 等），每个节点都带有角色、名称、屏幕坐标与当前数值。

`ok-use` 不靠拍照让视觉模型猜测按钮坐标，而是把这棵无障碍树转换成给 AI Agent 使用的精简文本 API：

- `find_elements` 会返回结构化控件句柄（例如 `e12 button "Save" @[x, y, w, h]`），过滤查询仅消耗**数十个 Token**（整窗口也仅数百个），远低于单张截图的 1,500–2,500 个视觉 Token。
- `element_action` 直接按控件 ID 执行 `invoke`、`toggle`、`select`、`expand`、`collapse` 或 `set_value`，**完全不需要像素坐标**。
- `element_text` 可直接读取字段内容、状态标签或网页文本，让 Agent 不用截图就能验证操作结果。
- `batch` 允许在单次 MCP 调用中按顺序执行多个固定动作，大幅减少 LLM 来回往返（Round-trip）次数。

### UIA、MSAA 与 Win32 窗口消息：为什么 `ok-use` 要三者并用？

Windows 实际上并存着两套无障碍接口与经典 Win32 消息机制，而 `ok-use`（`ok_use/uia.py`）刻意将**读取**与**操作**拆开处理，以此守住“后台执行不抢焦点”（`allow_focus_change=False`）的原则：

- **Windows UI Automation（UIA）：** 微软自 2006 年起推出的现代化无障碍框架（`UIAutomationCore.dll`、`IUIAutomation`），以结构化的 **Control Patterns**（`Invoke`、`Value`、`Toggle`、`ExpandCollapse`、`SelectionItem`、`Text`）为核心。UIA 非常擅长跨 Win32、WinForms、WPF、WinUI、Qt 6 与 Chromium **稳定读取**整棵控件树。
- **MSAA（Microsoft Active Accessibility）：** 微软于 1997 年推出的经典 COM 无障碍接口（`IAccessible`，在 UIA 中通过 `LegacyIAccessiblePattern` 桥接）。即使是现代框架、Electron 与 Chromium 页面，依然保留了 `DoDefaultAction()`、`accSelect` 等 `IAccessible` 动作接口。
- **为何“用 UIA 读取，却用 Win32 消息与 MSAA 操作”：** UIA 原生的动作方法经常会强制 Windows **激活并将目标窗口拉到前台**，抢走用户的焦点。为了避免干扰桌面，`ok-use` 在独立的 **COM MTA 线程** 上通过 UIA 读取树状结构（配合属性缓存降低跨进程 COM 往返开销，并在遇到 Modal 对话框阻塞 Provider 时通过超时线程重建恢复），接着改由 **Win32 窗口消息**（针对经典 Win32 控件）或 **MSAA**（针对现代框架、Electron 与 Chromium 页面）在后台派发动作。只有当两条后台路径都走不通（`NoBackgroundPath`，例如部分 UWP/WinUI 计算器列表项）时，才会在明确允许 `allow_focus_change=True` 的前提下回退到 UIA 原生 Pattern；否则 `element_action` 会直接抛出 `ToolError`，确保你的鼠标光标、键盘与前台窗口依然归你所有。

| 自动化机制 | Token 消耗 | 后台安全性（`allow_focus_change=False`） | 支持框架与在 `ok-use` 中的角色 |
| --- | --- | --- | --- |
| **截图循环（Screenshot Loop）** | 极高（每轮 **1,500–2,500** 视觉 Token） | 低（通常需抢占前台焦点与实体光标） | 任何像素画面（游戏、自绘画布、`no_tree` 兜底） |
| **UIA（读取＋原生 Pattern）** | 低（**数十至数百**文本 Token） | 混合（**读取**可后台进行；**原生 Pattern** 常抢焦点） | Win32、WinForms、WPF、WinUI、Qt 6、Chromium（**负责读取控件树**；仅作操作最后兜底） |
| **MSAA（`LegacyIAccessible`）** | 极低（沿用 UIA 查得的控件 ID） | 高（可于后台执行 `DoDefaultAction`／改值） | 现代框架、Electron、Chromium（**主要的后台操作路径**） |
| **Win32 窗口消息** | 极低（直接对 `HWND`／控件 ID 发送） | 高（PostMessage 不会抢占前台焦点） | 经典 Win32 控件（`Button`、`Edit`、`ComboBox` 等 — **Win32 主要操作路径**） |

### 一次性 UAC 与提权服务器架构

为了避免每次启动 Agent 都弹出 UAC 确认框，`ok-use` 将 MCP 架构拆分为轻量级 stdio 桥接器与常驻共享提权服务器：

1. 安装时执行 `ok-use setup`，仅需批准**一次 UAC 提示**，便会注册 Windows 计划任务 `OK Use MCP`。
2. 当 Claude Code、Codex 或 Antigravity 启动 MCP 会话时，会先拉起轻量的 stdio 桥接程序（`ok_use/bridge.py`）。
3. 若后台的提权服务器尚未运行，桥接器会通过 `OK Use MCP` 计划任务以管理员权限启动它，无需再次弹出 UAC。
4. 桥接器通过本地回环 HTTP（`127.0.0.1:8791`）转发 MCP 调用，并以存放在 `%APPDATA%\ok-use\settings.json` 的 Bearer Token 进行鉴权（运行中的连接信息写入 `%APPDATA%\ok-use\server.json`）。
5. 单一提权服务器可由所有 Agent 会话共享，并在闲置 **30 分钟** 后自动退出释放资源。

<figure class="mfig"><img src="/images/ok-use-windows-computer-use/fig03-architecture-zh-hans.svg" alt="ok-use 架构图，显示 Coding Agent 通过 stdio 桥接器连接至 127.0.0.1:8791 上的一次性 UAC 提权 HTTP 服务器" width="960" height="480" loading="lazy" /><figcaption>FIG 02 // 桥接器与提权服务器分离架构：Agent 启动轻量 stdio 桥接器，通过一次性 UAC 计划任务唤起并鉴权 127.0.0.1:8791 上的共享提权 HTTP 服务器。</figcaption></figure>

---

## 3. 通过 `inspect_window` 动态选择最佳方法

并非所有 Windows 软件都有完整的无障碍树。`ok-use` 会要求 Agent 在接触新应用时先调用一次 `inspect_window`，按返回的窗口类型（`kind`）与建议计划（`plan`）切换操作模式：

| 窗口类型（`kind`） | 常见应用程序 | 建议自动化路径 |
| --- | --- | --- |
| `accessible_app` | Win32、WinForms、WPF、WinUI、资源管理器、Office、Qt 6 | 以 `find_elements` / `element_text` 读取、`element_action` 操作；仅在确认视觉外观时截图 |
| `chromium_app` | Electron 与各类 Chromium 桌面应用 | 优先使用无障碍工具；必要时配合 `mode="foreground"` 进行坐标点击与输入 |
| `sparse_tree` | 仅暴露少数 UIA 节点的应用程序 | 先尝试一次 `find_elements`，不足再改用 `screenshot` 配合坐标输入 |
| `game` / `no_tree` | 游戏、GPU 绘制画面、自绘 UI、未开无障碍的 Qt 5 | `screenshot` → `click` / `key` / `type_text` / `drag` → `screenshot`；若后台消息无效改用 `mode="foreground"` |
| `user_browser` | 用户日常打开的 Edge、Chrome、Firefox（含已有标签页与登录态） | 使用 `element_text`、`find_elements`、`element_action` 或截图＋前台点击；**严禁**将 Playwright 挂载上去 |
| `session_browser` | `ok-use` 专属管理的 Playwright 浏览器 | 通过 `playwright_env` / `ok_use.browser.session()` 执行 Playwright 脚本 |
| `elevated` | 服务器未提权时遇到的管理员窗口 | 执行 `ok-use setup` 启用提权服务器 |

<figure class="mfig"><img src="/images/ok-use-windows-computer-use/fig04-method-routing-zh-hans.svg" alt="inspect_window 方法路由决策图，将各类 Windows 应用程序分流至 UIA/MSAA、Playwright CDP 或截图兜底" width="960" height="440" loading="lazy" /><figcaption>FIG 03 // inspect_window 方法路由：按应用底层技术选择 Token 消耗最低且不干扰前台的自动化路径。</figcaption></figure>

---

## 4. Playwright CDP 持久会话与 Agent Skill 脚本化

针对网页自动化，`ok-use` 内置 **Playwright** 与持久会话工具 `ok_use.browser.session()`。不同于普通脚本跑完就关闭浏览器、清除登录状态，它能通过 CDP 在多次 Python 脚本执行之间保留标签页与 Cookie，同时与用户自己的日常浏览器完全隔离。

更重要的是，`ok-use setup` 会将 **ok-use Agent Skill**（`ok_use/skill.py`）安装至 Claude Code（`~/.claude/skills/ok-use/SKILL.md`）、Codex（`~/.codex/skills/ok-use/SKILL.md`）与 Antigravity（`~/.gemini/config/skills/ok-use/`）。Agent 不必每点一个按钮就消耗一次模型推理，而是直接编写调用 `ok_use.client.connect()` 的短 Python 脚本：

```python
from ok_use.client import connect

ok = connect()  # 连接至已提权的 ok-use 服务器（未安装服务时自动退回同进程执行）
win = ok.list_windows(query="Order Form")["windows"][0]["hwnd"]
combo = ok.find_elements(window=win, name="Country", role="combobox")["elements"][0]
combo_id = combo.split()[0]
ok.element_action(element=combo_id, action="select", value="Norway")
```

**“无障碍树 ＋ `batch` ＋ `ok_use.client` 脚本化”** 的组合，正是大幅压低延迟与 Token 成本的关键。

---

## 5. 实测基准结果（`bench/RESULTS.md`）

在 `bench/RESULTS.md` 中，开发者以四项 Windows 桌面任务（**T1 记事本**、**T2 计算器**、**T3 订单表单**、**T6 点击目标**）测试了 **Codex CLI**（`gpt-6.2-sol`，medium）与 **Claude Code**（`Haiku 5.5`，medium），对比 `ok-use`（MCP + Skill）与各 Agent 内置 Computer Use 的表现。

<figure class="mfig"><img src="/images/ok-use-windows-computer-use/fig02-compare-codex.avif" alt="Codex CLI 基准测试图表，比较 ok-use 与内置 Computer Use 的 API 成本与执行时间" width="1200" height="630" loading="lazy" /><figcaption>FIG 04 // Codex CLI（gpt-6.2-sol，每组各 20 次测试）：ok-use 将 API 成本压低 3.7 倍（$0.0555 对比 $0.2032）、执行时间缩短 2.2 倍（53 秒对比 114 秒），Token 消耗减少 5.9 倍。</figcaption></figure>

| 测试组别 | 通过率 | 平均单次 API 成本 | 平均耗时 | 平均 Token 用量 | 关键观察 |
| --- | --- | --- | --- | --- | --- |
| **双 Agent 综合平均**（`ok-use` 对比内置） | **39/40** vs 36/36 | **\$0.033** vs \$0.131 | **54 s** vs 92 s | — | 整体 **便宜 3.9 倍**、**快 1.7 倍** |
| **Codex CLI**（`gpt-6.2-sol`，`ok-use` 对比内置） | **20/20** vs 20/20 | **\$0.0555** vs \$0.2032 | **53 s** vs 114 s | **157k** vs 928k | **便宜 3.7 倍**、**快 2.2 倍**、**Token 少 5.9 倍** |
| **Claude Code CLI**（`Haiku 5.5`，`ok-use` 对比 Desktop 基准） | **19/20** vs 16/16 | **\$0.0115** vs \$0.0580 | **55.3 s** vs 70.8 s | **690k** vs 1,523k | **成本低 80%**、**快 22%**、**Token 少 55%** |
| **Antigravity**（`Gemini 4 Hydrogen`，参考组 G） | **20/20**（无对照组） | — | 87 s（T3 订单表单） | 约 307k（T3） | 全程通过 `ok_use.client` Python 脚本完成 |

基准数据也清楚呈现了 **Agent Skill** 的价值：在 Codex 仅使用 `ok-use` MCP 工具而**不加载 Skill** 的次要测试组（`A1`，每个动作一次工具调用，基于 `0.1.2` 版）中，平均单次成本为 \$0.1260、用量 `490k` Token（仅比内置便宜 `1.6x`）；加上 `ok_use.client` Skill 后（`A2`，commit `c740c17`），成本进一步降至 \$0.0555、`157k` Token，平均每次任务仅需 `6.3` 次模型调用。

---

## 6. 安装、CLI 命令与安全性权衡

通过 `uv` 在 PowerShell 中仅需两行命令即可完成安装与配置：

```powershell
uv tool install --force ok-use
ok-use setup --auto-update fixes --auto-approve yes
```

常见的 CLI 参数与生命周期管理命令如下：

- **`--no-admin`**：跳过注册 `OK Use MCP` 计划任务（不弹出 UAC 提示）；`ok-use` 将以 Agent 自身权限运行，无法控制提权后的管理员窗口。
- **`--auto-approve yes|no`**：决定是否允许 Claude Code（`~/.claude/settings.json`）与 Codex（`~/.codex/config.toml`）免询问直接调用 `ok-use` 工具（包含在提权模式下以管理员身份运行的 `run_command`）。无交互模式 `codex exec` 必须设为 `yes` 才能正常运行。
- **`--keep-builtin`**：保留 Agent 原先内置的 Computer Use 工具（默认 `setup` 会将其禁用，确保 Agent 优先改用 `ok-use`）。
- **`ok-use stop`**：停止后台提权服务器与所有桥接进程／脚本；由于 Windows 会锁定运行中的 Python 文件，升级前（`uv tool install --force ok-use`）务必先执行此命令。
- **`ok-use uninstall`**：移除 `OK Use MCP` 计划任务、清除 Skill 与 MCP 配置，并恢复此前被 `setup` 禁用的内置 Computer Use 工具。

### 安全性权衡

若在提权模式下搭配 `--auto-approve yes`，等于授权 Coding Agent **免确认执行管理员级操作**（包含 `run_command` 与管理员窗口控制）。这非常适合独立的开发测试虚拟机或受监控的自动化环境；若是在存放敏感数据的日常主力工作机上，建议改用 `--auto-approve no` 或 `--no-admin` 以维持最小权限原则。

<p class="mfig-source-note"><strong>References &amp; Primary Links:</strong> <a href="https://github.com/ok-oldking/ok-use" target="_blank" rel="noopener noreferrer">ok-oldking/ok-use: Windows computer use for coding agents</a> · <a href="https://github.com/ok-oldking/ok-use/blob/main/ok_use/skill.py" target="_blank" rel="noopener noreferrer">ok_use/skill.py — ok-use Agent Skill</a> · <a href="https://github.com/ok-oldking/ok-use/blob/main/bench/RESULTS.md" target="_blank" rel="noopener noreferrer">bench/RESULTS.md — Agent use comparison: ok-use vs computer use</a> · <a href="https://pypi.org/project/ok-use/" target="_blank" rel="noopener noreferrer">ok-use on PyPI</a></p>
