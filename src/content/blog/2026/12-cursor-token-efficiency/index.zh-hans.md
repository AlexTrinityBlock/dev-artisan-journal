---
title: "不降质量却省下 7% Token 费用：Cursor 如何替长程 AI Agent 瘦身？"
description: "用通俗语言拆解 Cursor 2026 年 9 月工程博客《Improved token efficiency for longer agent runs》：如何通过精简系统提示词 66%、工具按需加载、GPT-5.6 显式缓存断点、每 10 行标记行号与节制子代理，在不牺牲质量下为用户省下 7% Token 成本。"
pubDate: 2026-12-10T15:58:00+01:00
category: "AI Engineering"
tags: ["ai-agents", "cursor", "token-efficiency", "prompt-caching", "llm-harness"]
keywords: ["Cursor Token 效率优化", "Prompt Caching", "GPT-5.6 缓存断点", "Agent Harness", "Token 优化", "Context Engineering", "KV Cache", "LLMOps", "AI 工程师", "Coding Agents"]
featured: false
author: "Alex Trinity"
readTime: "7 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "Cursor AI 代理框架 Token 效率优化封面图：涵盖系统提示词瘦身、动态工具加载、缓存断点、文件读取压缩与子代理策略"
---

# 不降质量却省下 7% Token 费用：Cursor 如何替长程 AI Agent 瘦身？

当你请 AI 编程代理（Coding Agent）修复一个 Bug 或开发新功能时，它并不是只读一次你的指令就给出答案。在任务推进的**每一个步骤**——读文件、跑测试、改一行代码、看执行结果——包裹在模型外层的控制软件（称为 **Agent Harness，代理框架**）都必须把整套规则书、工具清单、工作区配置以及越来越长的对话记录，重新发给 AI 模型读一遍。

<p class="mfig-source-note"><strong>原文与原始链接：</strong> <a href="https://cursor.com/blog/improved-token-efficiency" target="_blank" rel="noopener noreferrer">Improved token efficiency for longer agent runs</a>（Jediah Katz, Connor O'Keefe &amp; Calvin Yee — Cursor Blog，2026 年 9 月 23 日）</p>

这听起来就像厨师每次切一根胡萝卜前，都要把 100 页的厨房手册从头念一遍——事实上正是如此。随着 AI 代理承接越来越长、多步骤的复杂任务，这些反复重发的文本片段（以 **Token** 作为计费单位）悄悄成为账单上最庞大的开销之一。

在 2026 年 9 月发表的工程博客中，Cursor 工程师 Jediah Katz、Connor O'Keefe 与 Calvin Yee 公开了他们替代理框架“减脂”的五大实战手法。通过调整请求组装、缓存复用与任务委派方式，Cursor **在不降低代理质量的前提下，为用户减少了 7% 的 Token 成本**。更棒的是，这五招背后的直觉非常生活化，不需要任何机器学习背景也能秒懂。

## 为什么跑得越久，AI 代理烧掉的 Token 越多？

你可以把大语言模型想成一位技艺高超、但每回合之间没有长期记忆的厨师。每当你请他做下一步，**代理框架**就必须递上一块写满信息的点菜单，里面包含四层内容：

1. **系统指令（System Instructions）**：厨房规则与安全护栏
2. **工具定义（Tool Definitions）**：代理可以使用的器具目录（从读文件、搜索到联网查资料）
3. **环境与用户配置（Setup）**：你的项目规则、启用的技能（Skills）与本地环境信息
4. **目前为止的对话记录**：当前会话中所有读过的文件、跑过的命令与回复

如果只是一问一答的小问题，前面那包固定资料几乎微不足道。但换成一场来回 30 轮的调试长跑，代理每跑一轮都要把这整包资料——加上不断膨胀的对话记录——重新搬运一次。只要开头多了一点冗余，就会被乘上几十倍。

## 一、替背包减重：精简系统提示词与“用时再加载”工具

Cursor 最大的两笔省钱战果，来自重新审视“代理每次出门到底需要带什么”。与其每次去便利店买瓶牛奶都扛着整箱专业电动工具外加一本 100 页《不准碰热炉子》手册，不如换上轻便小背包。

### 系统提示词瘦身约 66%

早期的语言模型需要非常啰嗦、严厉的防呆规范——写满“绝对不要做这件事”、“你必须……”、“重要提醒”等条文，才能避免模型吐出超长哈希码、二进制乱码或在代码里乱塞 Emoji。

随着新一代模型能力提升，Cursor 发现多数严苛禁令已经是多此一举：现在只要清楚定义工具的行为方式，跨模型家族都能乖乖配合。团队大胆删去冗余规则，并通过**真实线上流量的 A/B 测试**验证效果（而不只依赖偏重“难题”的评测基准，因为那不代表日常使用分布），最终将系统提示词精简了约 **66%**。

### 内置工具改为“需要时才加载”（静态描述 Token 省下 60%）

这一年来，Cursor 代理新增了越来越多强大能力，例如后台终端监控、云端子代理与更稳定的网页读取等。每个功能都附带一份文字说明（工具定义），过去每一次请求都得全部打包发出。但统计数据显示，**多数内置工具在不到 20% 的对话中才会用到**。

今年早些时候，Cursor 先把第三方 **MCP 工具**移入动态上下文——只在对话真的用到时才加载定义——结果在调用过 MCP 工具的会话中，**总 Token 消耗一口气下降了 46.9%**。接着，团队把完全相同的做法套用到自家内置工具上：

- **留在静态上下文（每次必载）：** 高频率的读文件、搜索、编辑与终端工具，加上 `ask_question`（避免部分模型在没看到定义时产生幻觉调用），以及特定流程必备的 `create_plan`（用于 Plan Mode）。
- **移至动态上下文（按需加载）：** 使用率低于两成的进阶专项工具。

经过追踪成本、延迟、工具调用错误率与整体使用量的 A/B 测试后，这项调整**让静态上下文中的工具描述 Token 减少了 60%**。

<figure class="mfig-frame">
<img src="/images/cursor-token-efficiency/fig02-harness-diet.zh-hans.svg" width="960" height="440" alt="图解比较 Cursor 调整前后的代理框架：系统提示词瘦身约 66%，并将低频内置工具改为动态加载，使静态工具描述 Token 减少 60%" loading="lazy" />
<figcaption>图 1 // 代理框架瘦身术：移除过时防呆条文使系统提示词缩减约 66%；将高频核心工具留在静态上下文、低频专项工具改为按需加载，则让静态工具描述 Token 减少 60%。</figcaption>
</figure>

## 二、把永久菜单塑封起来：显式缓存断点与“幽灵用户消息”

就算把开头打包瘦身了，长程任务中每一轮还是会重发相同的前导内容。为了避免每次都按原价重读一模一样的文字，模型提供商提供了 **Prompt Caching（提示词缓存）**：只要请求开头（前缀 Prefix）与上一轮相同，就能直接沿用算好的结果，享受大幅折扣。

但缓存有个致命前提：**只要前面任何一个地方变动，后面的缓存就会全部失效**。这就像餐厅把永久菜单塑封好，却在第一页正中间贴了一张每天手写更换的“今日特餐”便利贴——结果每次换特餐，厨房都得把整本塑封菜单从头重读一遍。

<figure class="mfig-frame">
<img src="/images/cursor-token-efficiency/fig01-breakpoints-official.avif" width="1200" height="966" alt="Cursor 官方工程图表：展示自 GPT-5.6 起支持的显式 Prompt 缓存断点架构" loading="lazy" />
<figcaption>图 2 // 显式缓存断点（来源：Cursor 官方博客《Improved token efficiency for longer agent runs》）：自 GPT-5.6 起，Cursor 在稳定层（工具与系统指令）之后设置显式缓存边界，并将容易变动的会话配置移至边界之后。</figcaption>
</figure>

在 **GPT-5.6** 之前，OpenAI API 会根据最新请求自动判定缓存边界，导致几乎不会变动的工具与系统指令无法被干净地独立锁定。从 **GPT-5.6** 开始，OpenAI API 在默认隐式缓存之外，也支持由客户端标记**显式缓存断点（Explicit Cache Breakpoints）**。Cursor 顺势做了一个聪明的顺序调整：

1. **塑封稳定前缀：** 把极少变动的**工具定义**与**系统指令**放在最前方，紧接着放上显式缓存断点。
2. **把变动配置移到便利贴上：** 随用户与单次请求而异的内容——例如启用的技能（Skills）、子代理清单与环境信息——全部往后挪到缓存断点之后，装进一条**“幽灵用户消息（Phantom User Message）”**里。

这样一来，就算用户切换项目或开关某个技能，最前方的塑封菜单依然纹丝不动，后续回合的缓存命中率大幅提升，成功**让冷缓存未命中率（Cold Cache Miss Rate）降低了 20%**。

<figure class="mfig-frame">
<img src="/images/cursor-token-efficiency/fig03-cache-breakpoints.zh-hans.svg" width="960" height="450" alt="图解说明 Cursor 如何将变动的技能、子代理与环境信息移至显式缓存断点后的幽灵用户消息，让冷缓存未命中率降低 20%" loading="lazy" />
<figcaption>图 3 // 稳定规则与单次上下文分家：在工具与系统指令后方设置显式缓存断点，并将技能、子代理与环境信息移入幽灵用户消息，使冷缓存未命中率下降 20%。</figcaption>
</figure>

## 三、更聪明的楼梯标识与子代理纪律

把请求开头整理得又轻又好缓存之后，Cursor 接着把目光转向代理“工作过程中”不断累积的内容——特别是**读取代码**与**委派子代理**。

### 读文件改成“每 10 行标一次行号”（缓存读取 Token 省下 1.6%）

AI 模型自己数行数的能力其实不太好，但开发者又需要代理在解释 Bug 时精准报出第几行。因此，Cursor 的 `Read` 工具过去会在文件的**每一行**前面都印上行号。

单个行号大概只占 **3 到 5 个 Token**，读十几行完全无感；可是一旦长程调试读进**数万行代码**，这些密密麻麻的行号标签就会变成可观的负担。

Cursor 的解法简单得令人会心一笑：**改成每 10 行才标记一次行号**。就像大楼不会在每一级台阶上都贴标签，而是在每 10 层或固定平台放楼层牌一样，模型只需要从最近的 10 行标记往下数几行，就能同样精准地引用代码。这个小改动**让缓存读取（Cache-read）Token 减少了 1.6%**，且质量零折损。

### 更节制地使用子代理（Subagents）

在长程任务中，代理可以把代码库探索或子任务交给**子代理（Subagent）**执行。每位子代理都从一张全新的空白画布（独立的 Context Window）出发，完成后只汇报摘要，让主代理不必背负所有中间摸索的杂讯。

不过，派发子代理也有“协调税（Coordination Tax）”：彼此不共享上下文的代理可能会重复做工，或追逐已经不需要的方向。为此 Cursor 做了两项收敛：

- **拿掉过度鼓励探索子代理的提示词：** 先前系统提示词会强烈建议代理多用子代理来探索代码库。随着新模型在训练与后训练（Post-training）阶段已自然学会何时该调用子代理，拿掉多余的催促反而让子代理使用更均衡。
- **收紧子代理切换模型的条件：** 虽然 Cursor 支持让子代理切换不同模型（例如用高阶模型规划、较省钱的模型实现），团队调整了工具参数规范，让代理只在用户或框架明确指示时才切换模型。

<figure class="mfig-frame">
<img src="/images/cursor-token-efficiency/fig04-read-and-subagents.zh-hans.svg" width="960" height="450" alt="图解 Cursor 两项运行期优化：Read 工具改为每 10 行标记行号以省下 1.6% 缓存读取 Token，以及移除强制探索提示以降低子代理协调税" loading="lazy" />
<figcaption>图 4 // 工作阶段减负：Read 工具改为每 10 行标记行号，在保留精准代码引用的同时省下 1.6% 缓存读取 Token；移除强迫探索子代理的提示则减少了不必要的协调税。</figcaption>
</figure>

## Cursor 五大代理框架优化总览

| 优化层级 | 具体改动 | 实测成效 |
| --- | --- | --- |
| **系统提示词** | 移除冗余“不要 / 必须”规范，改以简洁定义工具行为 | 系统提示词缩减约 **66%** |
| **工具加载** | 高频核心工具常驻静态上下文，低频内置工具（&lt;20% 使用率）改为按需加载 | 静态工具描述 Token 减少 **60%**（此前 MCP 动态化省下 **46.9%**） |
| **提示词缓存** | 引入 GPT-5.6 显式缓存断点，将变动配置移入幽灵用户消息 | 冷缓存未命中率降低 **20%** |
| **文件读取** | `Read` 工具由逐行标记改为每 10 行标记一次行号 | 缓存读取 Token 减少 **1.6%** |
| **子代理策略** | 移除过度鼓励探索子代理的提示，收紧无指示下的模型切换 | 降低协调税，共同贡献整体 **7%** 成本下降 |

## 下一步：持续把经验带往 Grok Bot

Cursor 团队强调，代理框架优化是一场持续循环：当未来模型在训练过程中内化了更好的工作习惯，外层框架就能进一步卸下旧时代的辅助脚手架。目前 Cursor 也已着手将这套经验导入 **Grok Bot**，持续打磨其专属框架，让用户以最低成本完成最多工作。

对所有正在打造或使用 AI 代理的团队来说，这篇文章给了一个非常清楚的启示：**模型聪不聪明只决定了一半的胜负；你怎么帮它打包背包、塑封菜单、标记楼梯，往往决定了它能用同样的预算走多远。**

<p class="mfig-source-note"><strong>原始文章来源：</strong> <a href="https://cursor.com/blog/improved-token-efficiency" target="_blank" rel="noopener noreferrer">Improved token efficiency for longer agent runs</a> — Jediah Katz, Connor O'Keefe &amp; Calvin Yee，Cursor Blog（2026 年 9 月 23 日）。</p>
