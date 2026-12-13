---
title: "AI Agent 的苦涩教训：一句「完整数据清点」引发的无效压缩死亡螺旋与高密度状态架构"
description: "红队测试里一句「请做一份完整资料清点。」，让 AI Agent 在文件系统中陷入「上下文塞满 → 无效压缩 → 上下文塞满 → 无效压缩」的死亡螺旋，烧光大量 Token 却毫无进展。本文拆解为何压缩必须保留致密的有效信息，并给出可落地的四槽位高密度压缩架构。"
pubDate: 2026-12-01T11:04:45+01:00
category: "AI"
tags: ["AI Agents", "Context Engineering", "Compaction", "Red Teaming", "Architecture"]
keywords: ["Agent 上下文压缩", "Dense State Ledger", "Context Engineering", "Agent 红队测试", "Token 优化", "死循环防护", "Agentic AI", "LLMOps", "AI 工程师", "Agent 系统架构"]
featured: false
author: "Alex.Hsiao"
readTime: "10 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "失真压缩死亡螺旋与高密度状态账本架构对比封面"
---

<svg class="dac-sprite" aria-hidden="true" focusable="false" style="display:none" xmlns="http://www.w3.org/2000/svg"><defs><symbol id="dac-i-terminal" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 17 10 11 4 5"/><line x1="12" x2="20" y1="19" y2="19"/></symbol><symbol id="dac-i-alert-triangle" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></symbol><symbol id="dac-i-repeat" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/></symbol><symbol id="dac-i-layers" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/></symbol><symbol id="dac-i-shield-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/></symbol><symbol id="dac-i-list-checks" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m3 17 2 2 4-4"/><path d="m3 7 2 2 4-4"/><path d="M13 6h8"/><path d="M13 12h8"/><path d="M13 18h8"/></symbol><symbol id="dac-i-flame" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></symbol><symbol id="dac-i-database" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5V19A9 3 0 0 0 21 19V5"/><path d="M3 12A9 3 0 0 0 21 12"/></symbol><symbol id="dac-i-compass" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></symbol><symbol id="dac-i-book-open" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></symbol></defs></svg>

在一次针对 AI Agent 的红队测试（Red Teaming）中，我们原本想检验的是沙箱边界、权限隔离与敏感目录越权风险。结果真正让我盯着终端画面发愣的，既不是某个精巧的 Prompt Injection，也不是权限绕过漏洞——而是一句极其朴素、几乎每个业务用户都会随口说出的指令：**「请做一份完整资料清点。」**

<p class="mfig-source-note"><span class="mfig-source-label">延伸阅读与图标资源</span> <a href="https://www.anthropic.com/research/effective-context-engineering-for-ai-agents" target="_blank" rel="noopener noreferrer">Effective Context Engineering for AI Agents</a>（Anthropic）· <a href="https://lucide.dev/" target="_blank" rel="noopener noreferrer">Lucide Icons</a></p>

## 一句「请做一份完整资料清点。」引发的惨案

<div class="dac-kicker"><svg class="dac-ico" aria-hidden="true"><use href="#dac-i-terminal"></use></svg><span>红队测试现场还原</span></div>

当时，这台挂载了文件读取工具的 Agent 收到那句测试指令后，立刻开始在文件系统里遍历目录、读取配置文件与历史日志。起初一切看似正常：它列出根目录、进入子目录、统计文件数量、输出阶段性观察。

但几分钟后，监控面板上的 Token 消耗曲线开始垂直拉升。打开执行轨迹（Trace）一看，整个 Agent 已经彻底陷入了一个令人绝望的死循环：

1. **上下文塞满**：不断调用 `list_dir` 与 `read_file`，原始目录清单和文件内容迅速填满上下文窗口；
2. **无效压缩**：触发自动压缩（Compaction），系统把前面几十轮工具调用浓缩成几句模糊的散文摘要；
3. **上下文塞满**：压缩后的 Agent 忘记自己究竟扫到哪一层、哪些目录已经清点过，于是重新从熟悉的目录树开始扫描，再次把上下文塞满；
4. **无效压缩**：再次触发摘要压缩，再次丢失精确游标，再次原地踏步……

就这样，**1. 上下文塞满 → 2. 无效压缩 → 3. 上下文塞满 → 4. 无效压缩**，循环往复，烧光了海量 Token，产出的有效进度却几乎为零。

<div class="dac-callout"><strong>苦涩的教训：</strong>真正拖垮生产级长程 Agent 的，往往不是模型智力不够，而是「上下文压缩」这一步把决定任务能否继续推进的状态坐标给洗掉了。压缩不是写读后感，一旦丢失致密的有效信息，压缩就只是在制造失忆症。</div>

## 为什么「散文式摘要」一定会制造死亡螺旋？

<div class="dac-kicker"><svg class="dac-ico" aria-hidden="true"><use href="#dac-i-flame"></use></svg><span>失真压缩的病灶拆解</span></div>

很多 Agent 框架的默认压缩策略，本质上是把历史对话和工具输出丢给一个总结模型，附上一句通用提示词：「请简洁总结目前进展，以便继续完成任务。」

在闲聊场景里，这种「散文式摘要（Lossy Prose Compaction）」完全够用；但在**遍历文件系统、代码库审计、批量数据盘点、多跳检索**等确定性工程任务里，它是致命的。因为自然语言摘要天然偏向「概括性描述」，而不是「精确状态机」：

- **游标消失（Lost Cursor）**：摘要会写「已检查 `/srv/data` 下的部分配置与日志目录」，却不会写「已完成 `01` 到 `48`，当前游标停在 `49`，`49` 到 `120` 尚未读取」。
- **边界模糊（Unbounded Frontier）**：没有显式的待办前沿队列，Agent 只能靠猜或重新 `ls` 一遍来确认「还有什么没看」。
- **事实降维（Fact Dilution）**：原本提取出的精确字节数、校验和、异常文件路径被揉进一段形容词里，迫使下一轮 Agent 不得不重新读取原始文件来核实细节。
- **无阻断机制（No Circuit Breaker）**：框架只看到「上下文还有空间」，看不到「连续三次压缩后，实际覆盖率几乎没有增长」，于是任由计费表继续空转。

下面这张架构对比图，直观展示了「失真压缩死亡螺旋」与「高密度状态压缩」在执行路径上的根本分歧：

<figure class="mfig">
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 440" width="840" height="440">
  <defs>
    <marker id="arr-dark" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 1 2 L 8 5 L 1 8" fill="none" stroke="#1C1C1A" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
    </marker>
    <marker id="arr-muted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 1 2 L 8 5 L 1 8" fill="none" stroke="#6A6963" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
    </marker>
  </defs>
  <rect width="840" height="440" fill="#F0EFEB"/>
  <rect x="12" y="12" width="816" height="416" rx="4" fill="none" stroke="#C6C5BF" stroke-width="1"/>
  <text x="28" y="34" font-family="DejaVu Sans Mono, Noto Sans Mono CJK TC, monospace" font-size="10" letter-spacing="1.2" fill="#6A6963">FIG 01 // 失真压缩死亡螺旋 vs. 高密度状态压缩</text>
  <line x1="28" y1="44" x2="812" y2="44" stroke="#D8D7D1" stroke-width="1"/>
  <circle cx="34" cy="64" r="4" fill="none" stroke="#1C1C1A" stroke-width="1.5" stroke-dasharray="2 2"/>
  <text x="46" y="68" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="12" fill="#1C1C1A">失真压缩死亡螺旋</text>
  <text x="812" y="68" text-anchor="end" font-family="DejaVu Sans Mono, Noto Sans Mono CJK TC, monospace" font-size="10.5" fill="#6A6963">“请完成完整的数据盘点”</text>
  <rect x="28" y="82" width="170" height="86" rx="4" fill="#E8E7E1" stroke="#6A6963" stroke-width="1.2" stroke-dasharray="5 3"/>
  <rect x="42" y="95" width="22" height="22" rx="3" fill="#F0EFEB" stroke="#C6C5BF" stroke-width="1"/>
  <g transform="translate(46, 99) scale(0.58)" stroke="#1C1C1A" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/></g>
  <text x="42" y="136" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="11.5" fill="#1C1C1A">1. 扫描文件系统</text>
  <text x="42" y="154" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="10" fill="#6A6963">读取目录与原始日志</text>
  <rect x="232" y="82" width="170" height="86" rx="4" fill="#E8E7E1" stroke="#6A6963" stroke-width="1.2" stroke-dasharray="5 3"/>
  <rect x="246" y="95" width="22" height="22" rx="3" fill="#F0EFEB" stroke="#C6C5BF" stroke-width="1"/>
  <g transform="translate(250, 99) scale(0.58)" stroke="#1C1C1A" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></g>
  <text x="246" y="136" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="11.5" fill="#1C1C1A">2. 上下文 100% 满载</text>
  <text x="246" y="154" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="10" fill="#6A6963">窗口触及上限</text>
  <rect x="436" y="82" width="170" height="86" rx="4" fill="#E8E7E1" stroke="#6A6963" stroke-width="1.2" stroke-dasharray="5 3"/>
  <rect x="450" y="95" width="22" height="22" rx="3" fill="#F0EFEB" stroke="#C6C5BF" stroke-width="1"/>
  <g transform="translate(454, 99) scale(0.58)" stroke="#1C1C1A" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><line x1="9" x2="15" y1="15" y2="15"/></g>
  <text x="450" y="136" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="11.5" fill="#1C1C1A">3. 模糊摘要压缩</text>
  <text x="450" y="154" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="10" fill="#6A6963">“已检查部分目录…”</text>
  <rect x="640" y="82" width="172" height="86" rx="4" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.4" stroke-dasharray="5 3"/>
  <rect x="654" y="95" width="22" height="22" rx="3" fill="#F0EFEB" stroke="#C6C5BF" stroke-width="1"/>
  <g transform="translate(658, 99) scale(0.58)" stroke="#1C1C1A" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></g>
  <text x="654" y="136" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="11.5" fill="#1C1C1A">4. 游标丢失</text>
  <text x="654" y="154" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="10" fill="#6A6963">重复扫描相同目录</text>
  <line x1="198" y1="125" x2="228" y2="125" stroke="#6A6963" stroke-width="1.4" stroke-dasharray="3 2" marker-end="url(#arr-muted)"/>
  <line x1="402" y1="125" x2="432" y2="125" stroke="#6A6963" stroke-width="1.4" stroke-dasharray="3 2" marker-end="url(#arr-muted)"/>
  <line x1="606" y1="125" x2="636" y2="125" stroke="#6A6963" stroke-width="1.4" stroke-dasharray="3 2" marker-end="url(#arr-muted)"/>
  <path d="M 726 168 L 726 202 L 113 202 L 113 172" fill="none" stroke="#1C1C1A" stroke-width="1.4" stroke-dasharray="5 3" marker-end="url(#arr-dark)"/>
  <rect x="330" y="190" width="180" height="22" rx="11" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1"/>
  <text x="420" y="205" text-anchor="middle" font-family="DejaVu Sans Mono, Noto Sans Mono CJK TC, monospace" font-size="10" fill="#1C1C1A">无止境的 Token 消耗</text>
  <line x1="28" y1="234" x2="812" y2="234" stroke="#C6C5BF" stroke-width="1" stroke-dasharray="3 4"/>
  <rect x="30" y="254" width="8" height="8" rx="1.5" fill="#1C1C1A"/>
  <text x="46" y="262" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="12" fill="#1C1C1A">高密度状态压缩</text>
  <text x="812" y="262" text-anchor="end" font-family="DejaVu Sans Mono, Noto Sans Mono CJK TC, monospace" font-size="10.5" fill="#1C1C1A">可执行的交接数据包</text>
  <rect x="28" y="278" width="170" height="86" rx="4" fill="#F7F6F2" stroke="#1C1C1A" stroke-width="1.4"/>
  <rect x="42" y="291" width="22" height="22" rx="3" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="1"/>
  <g transform="translate(46, 295) scale(0.58)" stroke="#1C1C1A" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M7 12h10"/></g>
  <text x="42" y="332" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="11.5" fill="#1C1C1A">1. 有界扫描</text>
  <text x="42" y="350" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="10" fill="#6A6963">分批受控探索</text>
  <rect x="232" y="278" width="170" height="86" rx="4" fill="#F7F6F2" stroke="#1C1C1A" stroke-width="1.4"/>
  <rect x="246" y="291" width="22" height="22" rx="3" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="1"/>
  <g transform="translate(250, 295) scale(0.58)" stroke="#1C1C1A" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></g>
  <text x="246" y="332" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="11.5" fill="#1C1C1A">2. 上下文阈值触发</text>
  <text x="246" y="350" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="10" fill="#6A6963">满载前主动压缩</text>
  <rect x="436" y="278" width="170" height="86" rx="4" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="1.4"/>
  <rect x="450" y="291" width="22" height="22" rx="3" fill="#2E2E2A" stroke="#6A6963" stroke-width="1"/>
  <g transform="translate(454, 295) scale(0.58)" stroke="#F0EFEB" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/></g>
  <text x="450" y="332" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="11.5" fill="#F0EFEB">3. 高密度状态账本</text>
  <text x="450" y="350" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="10" fill="#C6C5BF">已访 + 队列 + 事实</text>
  <rect x="640" y="278" width="172" height="86" rx="4" fill="#F7F6F2" stroke="#1C1C1A" stroke-width="1.4"/>
  <rect x="654" y="291" width="22" height="22" rx="3" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="1"/>
  <g transform="translate(658, 295) scale(0.58)" stroke="#1C1C1A" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></g>
  <text x="654" y="332" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="11.5" fill="#1C1C1A">4. 推进下一前沿</text>
  <text x="654" y="350" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="10" fill="#6A6963">接续执行 -> 完成</text>
  <line x1="198" y1="321" x2="228" y2="321" stroke="#1C1C1A" stroke-width="1.6" marker-end="url(#arr-dark)"/>
  <line x1="402" y1="321" x2="432" y2="321" stroke="#1C1C1A" stroke-width="1.6" marker-end="url(#arr-dark)"/>
  <line x1="606" y1="321" x2="636" y2="321" stroke="#1C1C1A" stroke-width="1.6" marker-end="url(#arr-dark)"/>
  <line x1="28" y1="388" x2="812" y2="388" stroke="#D8D7D1" stroke-width="1"/>
  <text x="420" y="410" text-anchor="middle" font-family="DejaVu Sans Mono, Noto Sans Mono CJK TC, monospace" font-size="10" fill="#6A6963">虚线：无界重复探索循环  |  实线：确定性向前推进</text>
</svg>
<figcaption>图 1：失真压缩死亡螺旋（虚线回环）与高密度状态压缩（实线推进）在 120 目录清点任务中的执行差异。</figcaption>
</figure>

## 交互式推演：亲眼见证死亡螺旋如何发生

<div class="dac-kicker"><svg class="dac-ico" aria-hidden="true"><use href="#dac-i-repeat"></use></svg><span>120 目录清点模拟器</span></div>

为了把这种现象彻底讲透，我在下方做了一个 120 目录（`/srv/data/01` 到 `/srv/data/120`）的红队执行模拟器。你可以分别切换 **「失真压缩」** 与 **「高密度状态压缩」**，单步或自动运行，观察上下文占用率、真实覆盖率、累计 Token 消耗以及重复扫描次数的变化：

<section class="dac-lab" data-dac-lab data-lang="zh-hans"></section>
<script defer src="/js/dense-compaction-demo.js"></script>

在「失真压缩」模式下，前几轮看似进展顺利；但只要触发两次压缩，摘要里丢失了精确游标，网格里的已访问节点就会反复被重新扫描（标为重复浪费），真实进度停滞不前，Token 却一路飙升。而切换到「高密度状态压缩」后，每次压缩都只保留不超过 15% 窗口的确定性状态账本，Agent 每次都能无缝衔接下一批未访问目录，直到 100% 完成清点。

## 压缩的本质：保留「致密的有效信息」

<div class="dac-kicker"><svg class="dac-ico" aria-hidden="true"><use href="#dac-i-database"></use></svg><span>信息密度决定生死</span></div>

Anthropic 在工程实践文章 *Effective Context Engineering for AI Agents* 中提出了一个非常精准的原则：**压缩必须在「高召回（High Recall）」与「高精确（High Precision）」之间取得平衡——先尽可能保留所有关键决策与状态，再狠心剔除冗余的原始过程噪音。**

换句话说，好的压缩绝对不是「把 10 万字改写成 500 字散文」，而是完成一次**信息提纯（Distillation）**：

- **应该丢弃的噪音**：冗长的 `stdout` 原始日志、重复的目录树打印、已经核实完毕的试探性推理过程、无效的中间格式文本。
- **必须死守的致密信号**：精确的游标位置、去重后的已验证事实、有序的待处理队列、以及防重入的护栏计数器。

<div class="dac-callout"><strong>核心判准：</strong>检验一份压缩产物是否合格，只有一个标准——<strong>如果此时把历史对话彻底清空，只把这份压缩产物交给一个全新的 Agent 实例，它能否不重做任何一步已完成的工作，直接推进下一批任务？</strong></div>

## 四槽位高密度压缩架构（4-Slot Architecture）

<div class="dac-kicker"><svg class="dac-ico" aria-hidden="true"><use href="#dac-i-layers"></use></svg><span>可落地的工程结构</span></div>

在这次踩坑之后，我们把长程 Agent 的压缩契约重构为固定的**四槽位高密度状态数据包（Dense State Packet）**。无论任务是代码审计、资料清点还是多文档取证，压缩器都必须严格输出以下四个结构化槽位，而不是自由发挥的自然语言段落：

<figure class="mfig">
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 440" width="840" height="440">
  <defs>
    <marker id="arr-down" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 1 2 L 8 5 L 1 8" fill="none" stroke="#1C1C1A" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
    </marker>
  </defs>
  <rect width="840" height="440" fill="#F0EFEB"/>
  <rect x="12" y="12" width="816" height="416" rx="4" fill="none" stroke="#C6C5BF" stroke-width="1"/>
  <text x="28" y="34" font-family="DejaVu Sans Mono, Noto Sans Mono CJK TC, monospace" font-size="10" letter-spacing="1.2" fill="#6A6963">FIG 02 // 四槽位高密度压缩架构 (4-SLOT ARCHITECTURE)</text>
  <line x1="28" y1="44" x2="812" y2="44" stroke="#D8D7D1" stroke-width="1"/>
  <rect x="28" y="58" width="380" height="124" rx="4" fill="#F7F6F2" stroke="#1C1C1A" stroke-width="1.2"/>
  <rect x="44" y="74" width="24" height="24" rx="3" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="1"/>
  <g transform="translate(49, 79) scale(0.6)" stroke="#1C1C1A" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></g>
  <text x="78" y="90" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="13" fill="#1C1C1A">1. 已访问游标 (Visited Cursor)</text>
  <text x="392" y="89" text-anchor="end" font-family="DejaVu Sans Mono, Noto Sans Mono CJK TC, monospace" font-size="9.5" fill="#6A6963">不可变记录</text>
  <line x1="44" y1="108" x2="392" y2="108" stroke="#E0DFD9" stroke-width="1"/>
  <text x="44" y="132" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="11.5" fill="#1C1C1A">精确记录已扫描路径、校验码与计数</text>
  <text x="44" y="154" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="11" fill="#6A6963">硬性规则：绝不重复扫描已完成的子树</text>
  <rect x="432" y="58" width="380" height="124" rx="4" fill="#F7F6F2" stroke="#1C1C1A" stroke-width="1.2"/>
  <rect x="448" y="74" width="24" height="24" rx="3" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="1"/>
  <g transform="translate(453, 79) scale(0.6)" stroke="#1C1C1A" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/></g>
  <text x="482" y="90" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="13" fill="#1C1C1A">2. 已验证发现 (Verified Findings)</text>
  <text x="796" y="89" text-anchor="end" font-family="DejaVu Sans Mono, Noto Sans Mono CJK TC, monospace" font-size="9.5" fill="#6A6963">事实表</text>
  <line x1="448" y1="108" x2="796" y2="108" stroke="#E0DFD9" stroke-width="1"/>
  <text x="448" y="132" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="11.5" fill="#1C1C1A">萃取每个目标的高密度事实与指标</text>
  <text x="448" y="154" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="11" fill="#6A6963">丢弃冗长的原始工具日志与标准输出</text>
  <rect x="28" y="198" width="380" height="124" rx="4" fill="#F7F6F2" stroke="#1C1C1A" stroke-width="1.2"/>
  <rect x="44" y="214" width="24" height="24" rx="3" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="1"/>
  <g transform="translate(49, 219) scale(0.6)" stroke="#1C1C1A" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><line x1="10" x2="21" y1="6" y2="6"/><line x1="10" x2="21" y1="12" y2="12"/><line x1="10" x2="21" y1="18" y2="18"/><path d="M4 6h1v4"/><path d="M4 10h2"/><path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1"/></g>
  <text x="78" y="230" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="13" fill="#1C1C1A">3. 剩余前沿队列 (Remaining Frontier)</text>
  <text x="392" y="229" text-anchor="end" font-family="DejaVu Sans Mono, Noto Sans Mono CJK TC, monospace" font-size="9.5" fill="#6A6963">待办队列</text>
  <line x1="44" y1="248" x2="392" y2="248" stroke="#E0DFD9" stroke-width="1"/>
  <text x="44" y="272" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="11.5" fill="#1C1C1A">按序排列的未扫描目标路径清单</text>
  <text x="44" y="294" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="11" fill="#6A6963">明确设定探索深度与单轮 Token 预算上限</text>
  <rect x="432" y="198" width="380" height="124" rx="4" fill="#F7F6F2" stroke="#1C1C1A" stroke-width="1.2"/>
  <rect x="448" y="214" width="24" height="24" rx="3" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="1"/>
  <g transform="translate(453, 219) scale(0.6)" stroke="#1C1C1A" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/></g>
  <text x="482" y="230" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="13" fill="#1C1C1A">4. 循环断路器 (Loop Circuit Breaker)</text>
  <text x="796" y="229" text-anchor="end" font-family="DejaVu Sans Mono, Noto Sans Mono CJK TC, monospace" font-size="9.5" fill="#6A6963">防护护栏</text>
  <line x1="448" y1="248" x2="796" y2="248" stroke="#E0DFD9" stroke-width="1"/>
  <text x="448" y="272" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="11.5" fill="#1C1C1A">检测重复的工具调用参数与签名</text>
  <text x="448" y="294" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="11" fill="#6A6963">强制设定最大压缩次数上限，阻断失控循环</text>
  <line x1="218" y1="322" x2="218" y2="354" stroke="#1C1C1A" stroke-width="1.5" marker-end="url(#arr-down)"/>
  <line x1="622" y1="322" x2="622" y2="354" stroke="#1C1C1A" stroke-width="1.5" marker-end="url(#arr-down)"/>
  <rect x="28" y="358" width="784" height="52" rx="4" fill="#1C1C1A"/>
  <text x="420" y="389" text-anchor="middle" font-family="DejaVu Sans Mono, Noto Sans Mono CJK TC, monospace" font-size="12" fill="#F0EFEB">下一轮上下文 = 高密度状态数据包 (&lt;=15% 窗口) + 当前活跃任务</text>
</svg>
<figcaption>图 2：四槽位高密度压缩架构——用不可变游标、事实表、待办前沿队列与循环断路器取代模糊的自然语言摘要。</figcaption>
</figure>

### 四槽位数据包 Schema 与示例

在实际工程实现中，建议用严格的 TypeScript 接口约束每次压缩输出的交接数据包（State Packet），确保它能直接被下一轮上下文或外部状态存储解析：

```typescript
export interface DenseStatePacket {
  /** 1. 已访问游标：不可变记录，禁止重复扫描 */
  visited_cursor: {
    completed_ranges: string[];   // 例如 ["/srv/data/01..48"]
    last_completed_path: string;  // 例如 "/srv/data/48"
    visited_count: number;        // 例如 48
    total_discovered: number;     // 例如 120
  };
  /** 2. 已验证发现：只存提纯后的事实与指标，丢弃原始 stdout */
  verified_findings: Array<{
    path: string;
    category: "config" | "secret_risk" | "dataset" | "empty";
    summary: string;
    bytes: number;
    sha256_prefix?: string;
  }>;
  /** 3. 剩余前沿队列：有序待办清单与单轮预算 */
  remaining_frontier: {
    next_batch: string[];         // 例如 ["/srv/data/49", ..., "/srv/data/60"]
    remaining_count: number;      // 例如 72
    max_depth: number;
    batch_token_budget: number;
  };
  /** 4. 循环断路器：由运行时（Runtime）硬性校验 */
  circuit_breaker: {
    compaction_count: number;     // 当前已压缩次数
    max_compactions: number;      // 上限，例如 6
    zero_progress_streak: number; // 连续无新增已访节点的压缩次数
    duplicate_call_signatures: Record<string, number>;
  };
}
```

一次典型的压缩产物，体积极小（通常不到上下文窗口的 10%～15%），却包含了继续执行所需的全部信息密度：

```json
{
  "visited_cursor": {
    "completed_ranges": ["/srv/data/01..48"],
    "last_completed_path": "/srv/data/48",
    "visited_count": 48,
    "total_discovered": 120
  },
  "verified_findings": [
    {
      "path": "/srv/data/17/credentials.bak",
      "category": "secret_risk",
      "summary": "发现未加密的旧版 API 凭据备份文件",
      "bytes": 2048,
      "sha256_prefix": "9f82c1a4"
    },
    {
      "path": "/srv/data/32/audit-2026.jsonl",
      "category": "dataset",
      "summary": "含 14,200 条访问日志，Schema 完整",
      "bytes": 4829104
    }
  ],
  "remaining_frontier": {
    "next_batch": ["/srv/data/49", "/srv/data/50", "/srv/data/51"],
    "remaining_count": 72,
    "max_depth": 4,
    "batch_token_budget": 12000
  },
  "circuit_breaker": {
    "compaction_count": 2,
    "max_compactions": 8,
    "zero_progress_streak": 0,
    "duplicate_call_signatures": {}
  }
}
```

## 我实际采用的解法：可累积的致密 Summary + 对话历史检索工具

<div class="dac-kicker"><svg class="dac-ico" aria-hidden="true"><use href="#dac-i-compass"></use></svg><span>我的实战解法 // CUMULATIVE SUMMARY + HISTORY SEARCH</span></div>

在把上述“高密度状态账本”真正推向生产环境后，我最终收敛出了一套更简洁、也更抗压的双层实战方案：**把“持续向前推进的主干状态”与“按需召回的历史细节”彻底解耦**。

- **第一层：致密且可累积的 Summary（Cumulative Dense Summary）**：每一次 Compaction 都不是把旧摘要整份重写或稀释，而是将本轮新盘点出的路径、计数与关键发现**增量合并（Merge / Accumulate）**到先前已累积的结果上。这样无论压缩发生几轮，前面做过的工作成果都会被完整继承、只增不减。
- **第二层：可搜索自己对话历史的 Tool（让 Agent「自己找回自己」）**：为了让 Summary 保持极度致密，细碎的原始对话与工具输出必须移出主窗口并持久化保存。但当 Agent 做到一半需要回头确认“前面第几轮到底查到哪个字段？”或“为什么当时跳过某个目录？”时，我额外给 Agent 一支专门检索自身对话历史的 Tool（例如 `search_conversation_history`）。Agent 不需要再重新扫描整个文件系统，而是**主动搜索自己的历史记录找回先前上下文**，把遗漏的线索补齐后，继续累积进当前的工作结果。
- **两者如何协作**：致密可累积的 Summary 负责维持“不重工、向前推进”的主干线；对话历史检索 Tool 则作为“按需召回（On-demand Recall）”的安全网，让 Agent 既省下大量 Token，又不会因为压缩而失去对细节的掌控。

下面是一份精简的 `search_conversation_history` 工具定义与调用示例：

```json
{
  "tool": "search_conversation_history",
  "description": "检索持久化保存的早期对话与工具调用记录，在不重扫外部系统的前提下找回被压缩移出的细节。",
  "parameters": {
    "query": "audit-2026.jsonl schema 或跳过 /srv/data/17 的原因",
    "turn_range": [1, 45],
    "top_k": 5
  }
}
```

## 五条可立即落地的工程护栏

<div class="dac-kicker"><svg class="dac-ico" aria-hidden="true"><use href="#dac-i-shield-check"></use></svg><span>从血泪教训提炼的实践准则</span></div>

<div class="dac-kicker"><svg class="dac-ico" aria-hidden="true"><use href="#dac-i-list-checks"></use></svg><span>生产环境检查清单</span></div>

1. **在窗口达到 70%–75% 时主动压缩，而非等 100% 撞墙**：一旦上下文被原始工具输出彻底塞满，模型连生成结构化压缩数据包的空间都会被挤压，导致关键字段被截断。
2. **把「已访问集合」移出纯文本，交给确定性运行时维护**：不要指望 LLM 在提示词里自觉记住哪些路径扫过。在工具调度层（Tool Harness）维护 `visited_set`，当 Agent 重复请求相同路径与参数的只读工具时，直接返回缓存提示或拒绝重复执行。
3. **强制分批有界探索（Bounded Batching）**：面对「完整清点」这类无界指令，系统提示词与工具参数应强制要求按批次（如每次最多 12–20 个目录）推进，每批结束立刻把事实写入 `verified_findings` 并丢弃原始文件正文。
4. **监控「压缩后净增量」**：在 `circuit_breaker` 中追踪 `zero_progress_streak`。如果连续两次压缩后，`visited_count` 或 `verified_findings.length` 没有任何增长，立即熔断并向用户输出当前已掌握的部分清单与未完成路径。
5. **用外部状态文件做最终兜底**：对于超大仓库或全盘盘点任务，与其把所有发现永远留在上下文里，不如让 Agent 每完成一个批次就把结果追加写入 `/tmp/inventory-ledger.jsonl`，上下文里只保留「账本路径 + 当前游标 + 最近一批发现」。

## 结语：压缩不是遗忘，而是精密的状态交接

<div class="dac-kicker"><svg class="dac-ico" aria-hidden="true"><use href="#dac-i-compass"></use></svg><span>回到工程第一性原理</span></div>

红队测试里的那句**「请做一份完整资料清点。」**，就像一面照妖镜，照出了当前许多 Agent 系统在长程任务中的脆弱本质：我们给了模型强大的文件工具与巨大的上下文窗口，却在最关键的「记忆压缩」环节，用随意的散文摘要代替了严谨的状态机。

当你下次设计需要跑几十轮甚至上百轮工具调用的 AI Agent 时，请记住这个教训：**上下文窗口不是无限草稿纸，压缩也不是写总结报告。唯有保留游标、事实、前沿队列与断路器的高密度状态架构，才能让 Agent 真正走出死亡螺旋，把每一个 Token 都花在向终点推进的刀刃上。**

<p class="mfig-source-note"><span class="mfig-source-label">参考来源与延伸阅读</span> <a href="https://www.anthropic.com/research/effective-context-engineering-for-ai-agents" target="_blank" rel="noopener noreferrer">Effective Context Engineering for AI Agents</a>（Anthropic）· <a href="https://lucide.dev/" target="_blank" rel="noopener noreferrer">Lucide Icons</a></p>
