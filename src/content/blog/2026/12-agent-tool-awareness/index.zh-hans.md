---
title: "「我手上有哪些工具」：AI Agent 工具说明与环境感知的重要性"
description: "关闭联网功能后，AI Agent 还是总以为自己能上网？本文从系统提示词、工具启闭状态提示到对话历程变更注入，拆解如何通过动态工具清单与剩余上下文感知，让 Agent 真正看清自己的执行环境。"
pubDate: 2026-12-02T06:19:20+01:00
category: "AI"
tags: ["AI Agents", "Tool Use", "Context Engineering", "Prompt Design", "Architecture"]
keywords: ["AI Agents", "动态工具清单", "运行环境感知", "Context Engineering", "提示词工程", "上下文预算", "Agent 系统架构", "LLMOps", "AI 工程师", "系统设计"]
featured: false
author: "Alex.Hsiao"
readTime: "8 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "AI Agent 运行期工具清单（web_search 关闭、fs_read 与 bash_exec 开启）与剩余上下文预算监控封面"
---

# 「我手上有哪些工具」：AI Agent 工具说明与环境感知的重要性

<svg class="ata-sprite" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><defs><symbol id="ata-i-wrench" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></symbol><symbol id="ata-i-wifi-off" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h.01"/><path d="M8.5 16.429a5 5 0 0 1 7 0"/><path d="M5 12.859a10 10 0 0 1 5.17-2.69"/><path d="M19 12.859a10 10 0 0 0-2.007-1.523"/><path d="M2 8.82a15 15 0 0 1 4.177-2.643"/><path d="M22 8.82a15 15 0 0 0-11.288-3.764"/><path d="m2 2 20 20"/></symbol><symbol id="ata-i-sliders" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="4" x2="4" y1="21" y2="14"/><line x1="4" x2="4" y1="10" y2="3"/><line x1="12" x2="12" y1="21" y2="12"/><line x1="12" x2="12" y1="8" y2="3"/><line x1="20" x2="20" y1="21" y2="16"/><line x1="20" x2="20" y1="12" y2="3"/><line x1="2" x2="6" y1="14" y2="14"/><line x1="10" x2="14" y1="8" y2="8"/><line x1="18" x2="22" y1="16" y2="16"/></symbol><symbol id="ata-i-cpu" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="16" height="16" x="4" y="4" rx="2"/><rect width="6" height="6" x="9" y="9" rx="1"/><path d="M15 2v2"/><path d="M15 20v2"/><path d="M2 15h2"/><path d="M2 9h2"/><path d="M20 15h2"/><path d="M20 9h2"/><path d="M9 2v2"/><path d="M9 20v2"/></symbol><symbol id="ata-i-layers" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/></symbol><symbol id="ata-i-check-circle-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></symbol></defs></svg>

<section class="mfig-lead">
  <div class="mfig-lead-head">
    <span class="card-tag">AGENT RUNTIME // 00</span>
    <p class="mfig-lead-kicker">关闭联网后，Agent 为什么还以为自己能上网？</p>
    <h3 class="mfig-lead-title">能力失步（Capability Desync），比工具报错更隐蔽。</h3>
    <p class="mfig-lead-sub">让 Agent 看清「手上有哪些工具」与「上下文还剩多少空间」，本质上是同一件事：运行期环境感知。</p>
  </div>
  <div class="mfig-lead-grid">
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true"><use href="#ata-i-wrench"></use></svg></div>
      <div class="mfig-tag">01 / 系统提示词与工具</div>
      <h4>静态承诺 vs. 真实权限</h4>
      <p>System Prompt 写死的能力说明一旦与运行期开关脱节，只从 tools schema 静默移除工具是不够的。</p>
      <div class="mfig-meta">PROMPT · SCHEMA · DESYNC</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true"><use href="#ata-i-sliders"></use></svg></div>
      <div class="mfig-tag">02 / 启闭状态动态提示</div>
      <h4>显式清单与变更增量</h4>
      <p>会话启动及工具状态中途切换时，明确注入 [ENABLED] 与 [DISABLED] 清单及原因，杜绝幻觉规划。</p>
      <div class="mfig-meta">MANIFEST · TOOL_DELTA</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true"><use href="#ata-i-cpu"></use></svg></div>
      <div class="mfig-tag">03 / 对话与上下文感知</div>
      <h4>工具状态与预算同源</h4>
      <p>将工具可用性与剩余上下文百分比一并放进 turn 边界的环境快照，在不破坏 Prefix Cache 的前提下做正确决策。</p>
      <div class="mfig-meta">ENV_STATE · PREFIX_CACHE</div>
    </div>
  </div>
</section>

最近在调试 AI Agent 时，我碰到一个非常典型、甚至有点哭笑不得的工程现象：**我在运行环境里明确关闭了 Agent 的联网功能（例如把 `web_search` 和 `fetch_url` 从开关里关掉），但模型在接下来的好几轮对话里，依然坚信自己可以上网。**

它会在思考过程里一本正经地规划「下一步我先联网检索一下最新文档」，有时甚至直接向用户承诺「我这就去帮你查一下线上版本」，或者干脆对着一个已经不存在的调用方式撞墙。

问题并不在于模型「不听话」，而在于我们给了它互相打架的信号——我称之为**能力失步（Capability Desync）**：

- **静态系统提示词（System Prompt）的惯性承诺**：早期写好的提示词里可能还留着「遇到不确定的外部信息时，请使用检索工具查证」这样的引导语；
- **历史对话轨迹（Conversation History）的误导**：前几轮里或许还保留着联网成功的工具调用记录，模型顺着上下文延续惯性；
- **运行期权限（Runtime Permissions）的静默变更**：后台把某个工具从 `tools` 参数里拿掉了，却没有任何一条明确的消息告诉模型「联网已被关闭，原因是什么，当前替代路径是什么」。

当这三者失去同步时，Agent 就像一个被蒙上眼睛的工程师：你把桌上的电烙铁收走了，却忘了跟他说一声，他还会伸手去摸原来放烙铁的位置。

## 1. 系统提示词与工具（System Prompt & Tool Definitions）

很多团队在设计 Agent 提示词时，习惯在 System Prompt 里用自然语言写一段「能力总览」：你能读文件、能跑终端、能上网搜索、能查数据库。只要系统永远只有一套固定配置，这种写法没问题；但只要你的产品支持**多租户权限、沙箱模式、Feature Flag、用户手动开关联网、或执行到一半降级权限**，静态系统提示词立刻就会变成误导源。

更常见的一个误区是：开发者以为「既然我在 API 请求的 `tools` schema 里把 `web_search` 删掉了，模型自然就知道自己没有这个工具」。

实际情况并非如此。原因有三点：

1. **工具定义（Tool Schema）只是「可用动作的语法表」，不是「环境边界的语义说明」**：模型能看到当前有哪些函数可以调用，但它未必能立刻把「schema 里缺了一个函数」推导成「当前处于离线沙箱环境，禁止规划任何联网步骤」。
2. **模型训练分布带有强烈的「联网救场」先验**：当本地信息不足时，现代推理模型的默认习惯就是找外部检索；如果你只做静默移除，模型往往会退而求其次——尝试用 `bash_exec` 里的 `curl` 去探路，或者在回答里产生幻觉，假装自己查过，或者向用户输出「我尝试搜索但工具不可用」的困惑回复。
3. **动态修改 System Prompt 会直接击穿 Prompt Prefix Cache**：如果你为了反映工具开关而频繁改写 System Prompt 开头那段话，前面几万 Token 的前缀缓存（KV Cache）就会全部失效，首字延迟（TTFT）和推理成本都会成倍上升。

下面的对比图展示了「静态提示词失步」与「动态运行期工具清单注入」之间的根本差异：

<figure class="ata-fig">
<img src="/images/agent-tool-awareness/fig01-desync-vs-manifest.svg" alt="静态系统提示词失真与动态运行期工具清单注入对比图" loading="lazy" />
<figcaption>FIG 01 // 静态系统提示词一旦与运行期工具开关脱节，就会诱发 Capability Desync；通过结构化的运行期工具清单注入，模型能清楚区分已启用与已禁用的能力边界。</figcaption>
</figure>

## 2. 开启了哪些工具、关闭了哪些工具的状态提示（Explicit Enabled/Disabled State & Delta Injection）

要彻底解决「关了联网却还以为能上网」的问题，核心原则只有一句话：**不要让模型去猜自己没有什么，而是明确告诉它「哪些开启了、哪些关闭了、为什么关闭」。**

具体来说，工具状态提示应该覆盖两个关键时机：

1. **会话启动时（Session Start）**：在首轮上下文的运行期环境区块里，显式列出一份轻量、确定性的工具状态清单，同时包含 `[ENABLED]` 和 `[DISABLED]`。
2. **对话中途工具发生变化时（Mid-Conversation Tool Delta）**：如果用户在第 4 轮突然点击「关闭联网」，或者审批流临时授予了 `bash_exec` 写权限，必须在下一轮输入前注入一条增量事件（例如 `<tool_delta>`），点名说明刚刚发生了什么变更。

为什么连 `[DISABLED]` 也要写出来？因为**「显式否定」比「静默缺失」更能打断模型的错误规划**：

- 看到 `[DISABLED] web_search (reason: offline_policy)`，模型在规划阶段就会直接剪枝掉所有联网分支，不会先试探再报错；
- 看到 `[ENABLED] fs_read, bash_exec (sandbox: workspace-only)`，模型能立刻把注意力收敛到当前真正可用的本地工具组合上。

你可以用下面的交互式模拟器亲自体验一下：切换「静默移除（Silent Drop）」、「静态提示词漂移（Static Drift）」与「动态清单 + 变更注入（Dynamic Manifest + Delta）」三种策略，看看在关闭 `web_search` 或消耗上下文后，注入载荷与 Agent 决策会如何变化。

<div class="ata-demo" data-ata-demo data-lang="zh-hans"></div>
<script src="/js/agent-tool-awareness-demo.js" defer></script>

## 3. 对话历程与剩余上下文——同一件事：让 Agent 感知当前环境（Conversation & Context Budget Awareness）

把视角再拉高一层，你会发现一个很有意思的工程共性：

> **告诉 Agent「手上有哪几个工具开启/关闭」，和告诉 Agent「当前对话历程里还剩多少上下文空间」，本质上是同一件事——都是让 Agent 感知自己所处的运行期环境（Runtime Environment Awareness）。**

很多人把「工具说明」归类为 Prompt Engineering，把「上下文窗口预算」归类为 Context Engineering，好像这是两个不相干的模块。但在真实的长程 Agent 执行循环里，模型每一步的决策同时受限于**工具边界**和**预算边界**：

- 如果模型不知道 `web_search` 已关闭，它会把宝贵的推理步数浪费在不可能成功的联网计划上；
- 同样地，如果模型不知道自己**只剩 18% 的上下文空间（Context Window Remaining）**，它就会在窗口即将见底时，贸然开启一个需要读取 40 个文件的大规模全量扫描任务——结果还没扫到一半就被强行截断或触发粗糙压缩。

我在上一篇文章 [AI Agent 的苦涩教训：无效压缩死亡螺旋与高密度状态架构](/zh-hans/blog/2026/12-dense-agent-compaction/) 里拆解过这种惨案：当 Agent 对剩余预算毫无感知时，极易陷入「塞满上下文 → 丢失游标 → 重新扫描」的死亡螺旋。

相反，只要我们在每一轮的运行期环境快照里同步提供剩余上下文指标，Agent 就能做出截然不同的工程判断：

- **`64% remaining`（充裕区）**：可以放心展开多文件交叉核对、完整读取相关配置与测试；
- **`< 20% remaining`（预警区 / Compact Trigger）**：主动收敛探索范围，只读关键摘要，并提前整理结构化的交接状态（当前游标、已完成清单、待办前沿），为即将到来的上下文压缩或子代理交接做好准备。

**工具可用性决定「能用什么手段」，剩余上下文预算决定「还能走多远、该怎么分配步数」。** 这两类信号合在一起，才构成了 Agent 真正完整的自我环境认知。

## 4. 可落地的 Prefix-Cache 友好架构（Runtime Environment Block）

明白了原理，工程落地时还有一个绕不开的问题：**如果每轮都要更新剩余上下文百分比，甚至中途还会发生工具启闭变更，会不会把 Prompt Prefix Cache 全毁掉？**

答案是：**只要把「不变的静态前缀」和「动态的环境状态」严格分层，就不会破坏 Prefix Cache。**

1. **Layer 0 — 静态 System Prompt 与完整工具定义（Immutable Prefix）**：只放角色定义、通用行为准则与稳定不变的工具声明，保证跨轮次、甚至跨会话的高缓存命中率。
2. **Layer 1 — 追加在 Turn 边界的 `<environment_state>`（Append-Only Snapshot）**：不要回头修改第 0 轮的 System Prompt，而是在当前最新一轮的用户消息或系统运行期边界消息里，附加一个紧凑的 `<environment_state>` 块。
3. **Layer 2 — 仅在发生变更时注入 `<tool_delta>`（Event-Driven Delta）**：只有当工具开关状态真的发生变化时，才插入一条简短的 `<tool_delta>` 记录变化前后的差异与原因，避免每一轮都重复冗长的全量工具说明书。

<figure class="ata-fig">
<img src="/images/agent-tool-awareness/fig02-runtime-awareness-architecture.svg" alt="不破坏 Prompt Prefix Cache 的运行期环境感知与工具变更注入架构图" loading="lazy" />
<figcaption>FIG 02 // Prefix-Cache 友好的三层架构：静态 System Prompt 保持只读命中前缀缓存，工具变更事件（&lt;tool_delta&gt;）与剩余上下文预算（&lt;environment_state&gt;）仅在当前 turn 边界追加注入。</figcaption>
</figure>

下面是一份可直接参考的 TypeScript 运行期状态载荷结构（序列化后附加在当前 turn 边界）：

```typescript
interface ToolStatusEntry {
  name: string;
  enabled: boolean;
  reason?: string;
}

interface RuntimeEnvironmentState {
  turn: number;
  tools: ToolStatusEntry[];
  toolDelta?: {
    changedAtTurn: number;
    disabled?: Array<{ name: string; reason: string }>;
    enabled?: Array<{ name: string; reason: string }>;
  };
  contextBudget: {
    usedTokens: number;
    maxTokens: number;
    remainingPct: number;
    compactThresholdPct: number;
    status: "nominal" | "conserve" | "compact_soon";
  };
}
```

渲染成模型在 turn 边界看到的紧凑 XML/JSON 片段时，它只有几十个 Token，却能把所有关键环境边界一次说透：

```xml
<environment_state turn="4">
  <tools>
    <tool name="fs_read" status="enabled" scope="workspace-only" />
    <tool name="bash_exec" status="enabled" scope="sandboxed" />
    <tool name="web_search" status="disabled" reason="offline_policy" />
  </tools>
  <tool_delta changed_at_turn="4">
    web_search: enabled -> disabled (user toggled offline mode)
  </tool_delta>
  <context_budget used="72400" max="200000" remaining_pct="63.8" compact_trigger_pct="20" status="nominal" />
</environment_state>
```

## 总结：构建环境感知 Agent 的 4 条工程准则

1. **永远不要把运行期开关写死在静态 System Prompt 里**：System Prompt 只描述不变的原则与工作方式，动态能力边界交给运行期注入。
2. **同时声明 `[ENABLED]` 与 `[DISABLED]`，而不仅仅是静默删掉 Schema**：显式告知「什么被关掉了、为什么关掉」，才能彻底阻断模型惯性规划联网或越权工具。
3. **工具中途切换时立即注入 `<tool_delta>`**：权限升降级、沙箱切换或用户手动关闭联网后，必须在下一轮输入前把变更事件喂给模型。
4. **把工具状态与剩余上下文预算放进同一个环境快照里，并追加在 Turn 边界**：既让 Agent 在 `64%` 与 `<20%` 时采取截然不同的节奏策略，又守住静态前缀的 Prompt Prefix Cache 命中率。
