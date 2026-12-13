---
title: "Claude 5.5 深度解析：自适应思考、成本曲线与三层代理堆栈"
description: "“2026 前沿模型”系列第二篇：完整拆解 Anthropic Claude Opus 5.5、Sonnet 5.5 与 Haiku 5.5 的基准实测、自适应思考 Effort 调控、缓存经济学、Haiku 100K 定价断崖与对齐审计。"
pubDate: 2026-11-28T20:09:02+01:00
category: "AI"
tags: ["前沿模型", "Claude", "Anthropic", "AI 代理", "基准评测", "模型定价"]
keywords: ["Claude 5.5", "Anthropic", "Claude Opus 5.5", "Adaptive Thinking", "Prompt Caching", "前沿模型 2026", "Agentic AI", "Agent 系统架构", "AI 工程师", "Production AI"]
featured: false
author: "Alex.Hsiao"
readTime: "11 分钟"
cardImage: "./cover.webp"
cardImageAlt: "Anthropic 官方 Claude 星芒标志与衬线字标（暖象牙白底），代表 Claude 5.5 模型家族（Opus 5.5、Sonnet 5.5 与 Haiku 5.5）"
---

# Claude 5.5 深度解析：自适应思考、成本曲线与三层代理堆栈

<p class="mfig-source-note"><span class="mfig-source-label">2026 前沿模型系列</span> <a href="/zh-hans/blog/2026/11-gemini-4/">第一篇：Google Gemini 4</a> · <strong>第二篇：Anthropic Claude 5.5（本篇）</strong> · <a href="/zh-hans/blog/2026/11-gpt-6/">第三篇：OpenAI GPT-6 to 6.2</a></p>

从 2026 年 9 月 22 日到 10 月 7 日，Anthropic 在短短十六天内发布了完整的 **Claude 5.5** 家族：**Claude Opus 5.5**（`claude-opus-5-5`）、**Claude Sonnet 5.5**（`claude-sonnet-5-5`）与 **Claude Haiku 5.5**（`claude-haiku-5-5`）。从表面参数来看，三款模型异常齐整——全面标配 **1M token 上下文窗口**、**128K token 最大输出上限**，以及 **2026 年 6 月**的知识截止日期。

但真正读完平台文档、评测脚注与定价表后，你会看到更锐利的工程脉络。Claude 5.5 并不是一场单纯刷榜的极限竞赛——Anthropic 甚至在发布文中直言，到了这个能力区间，基准分数差距已越来越难反映真实体感，而针对极端深层推理，产品线上还有更高一阶的 **Claude Fable 5.2**。Claude 5.5 真正交付的是一套**效率、可控性与部署级安全架构**：大幅压低的缓存读取费率（Opus 与 Sonnet 均降至 `0.05×`）、通过单一 `effort` 旋钮驱动的**自适应思考（Adaptive Thinking）**、防范蒸馏攻击的加密**保留思考（Preserved Thinking）**，以及为多代理软件工程量身划分的三层分工堆栈。

<p class="mfig-source-note"><span class="mfig-source-label">官方原文链接</span> <a href="https://www.anthropic.com/claude-opus-5-5">Opus 5.5</a> · <a href="https://www.anthropic.com/claude-sonnet-5-5">Sonnet 5.5</a> · <a href="https://www.anthropic.com/claude-haiku-5-5">Haiku 5.5</a> · <a href="https://platform.claude.com/docs/en/models/overview">模型总览</a> · <a href="https://platform.claude.com/docs/en/about-claude/pricing">API 定价</a> · 系统卡（<a href="https://www.anthropic.com/claude-opus-5-5-system-card">Opus</a> / <a href="https://www.anthropic.com/claude-sonnet-5-5-system-card">Sonnet</a> / <a href="https://www.anthropic.com/claude-haiku-5-5-system-card">Haiku</a>）</p>

<section class="mfig-lead">
  <div class="mfig-lead-head">
    <span class="card-tag">CLAUDE 5.5 架构总览 // 00</span>
    <p class="mfig-lead-kicker">十六天内连发三款模型（2026/09/22–10/07），全面统一 1M 上下文、128K 输出与自适应思考。</p>
    <h3 class="mfig-lead-title">同一上下文天花板、三条成本曲线、一颗 Effort 旋钮。</h3>
    <p class="mfig-lead-sub">Anthropic 如何把长周期判断、日常编码速度与高吞吐子代理分工落实到 Claude 5.5 家族。</p>
  </div>
  <div class="mfig-lead-grid">
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg></div>
      <div class="mfig-tag">OPUS 5.5 // 09 月 22 日</div>
      <h4>长周期主导架构师</h4>
      <p>多数任务比肩 Fable 5.1，典型成本较 Opus 5 降 40%。全 1M 均一计价、思考常驻开启，另提供 2.5× Fast Mode。</p>
      <div class="mfig-meta">$4 / $20 MTOK · $0.20 缓存读取</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg></div>
      <div class="mfig-tag">SONNET 5.5 // 09 月 28 日</div>
      <h4>日常开发主力引擎</h4>
      <p>输出比 Sonnet 5 快 30%+，Terminal-Bench 4.0 达 70.6%、GDPval-AA 达 1844 Elo。新增 <code>between_tools</code> 模式。</p>
      <div class="mfig-meta">$2 / $10 MTOK · $0.10 缓存读取</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 1v4M12 19v4M4.22 4.22l2.83 2.83M16.95 16.95l2.83 2.83M1 12h4M19 12h4M4.22 19.78l2.83-2.83M16.95 7.05l2.83-2.83"/></svg></div>
      <div class="mfig-tag">HAIKU 5.5 // 10 月 07 日</div>
      <h4>亚美元级高速副手</h4>
      <p>标准速度最快的 Claude、首款支持可调 effort 的 Haiku，平均成本较 Haiku 4.5 降约 75%——但须严防 100K 定价断崖。</p>
      <div class="mfig-meta">$0.10 / $0.50 (&lt;=100K) · 超限 5×</div>
    </div>
  </div>
  <div class="mfig-lead-flow mfig-scroll">
    <svg class="mfig-svg" viewBox="0 0 840 236" role="img" aria-labelledby="c55-bench-title-hans c55-bench-desc-hans">
      <title id="c55-bench-title-hans">Claude 5.5 家族官方基准评测对比</title>
      <desc id="c55-bench-desc-hans">分组横向柱状图以 0% 至 100% 完整坐标轴对比 Claude Opus 5.5、Sonnet 5.5 与 Haiku 5.5 在四项官方评测的成绩：Terminal-Bench 4.0（66.4%、70.6%、39.2%）、FrontierCode 1.1 Main（54.4%、52.1% Xhigh、46.4%）、OSWorld 2.1（81.8% 部分集、80.1% 部分集、72.4% 离线子集）与 Humanity's Last Exam 含工具（67.7%、64.5%、57.4%）。</desc>
      <text x="24" y="18" class="f" font-size="7.5" letter-spacing="1.2">官方基准评测 · 0% 至 100% 完整坐标轴</text>
      <text x="816" y="18" class="f" font-size="7.5" text-anchor="end" letter-spacing="1">OPUS 5.5（深） · SONNET 5.5（中） · HAIKU 5.5（浅）</text>
      <line x1="24" y1="26" x2="816" y2="26" class="rule"/>
      <line x1="240" y1="36" x2="240" y2="196" class="rule"/>
      <line x1="375" y1="36" x2="375" y2="196" class="dash"/>
      <line x1="510" y1="36" x2="510" y2="196" class="dash"/>
      <line x1="645" y1="36" x2="645" y2="196" class="dash"/>
      <line x1="780" y1="36" x2="780" y2="196" class="rule-soft"/>
      <text x="24" y="54" class="t" font-size="10" font-weight="700">Terminal-Bench 4.0</text>
      <text x="24" y="66" class="m" font-size="7.2">代理式 CLI 编码</text>
      <rect x="240" y="40" width="358.6" height="9" fill="#1C1C1A"/>
      <text x="605" y="48" class="t mono" font-size="8" font-weight="700">66.4%</text>
      <rect x="240" y="51" width="381.2" height="9" fill="#5A5954"/>
      <text x="627" y="59" class="t mono" font-size="8" font-weight="700">70.6%</text>
      <rect x="240" y="62" width="211.7" height="9" fill="#A6A49C"/>
      <text x="458" y="70" class="m mono" font-size="8" font-weight="600">39.2%</text>
      <text x="24" y="96" class="t" font-size="10" font-weight="700">FrontierCode 1.1</text>
      <text x="24" y="108" class="m" font-size="7.2">可合并 PR（Main）</text>
      <rect x="240" y="82" width="293.8" height="9" fill="#1C1C1A"/>
      <text x="540" y="90" class="t mono" font-size="8" font-weight="700">54.4%</text>
      <rect x="240" y="93" width="281.3" height="9" fill="#5A5954"/>
      <text x="527" y="101" class="t mono" font-size="8" font-weight="700">52.1% (Xhigh)</text>
      <rect x="240" y="104" width="250.6" height="9" fill="#A6A49C"/>
      <text x="497" y="112" class="m mono" font-size="8" font-weight="600">46.4%</text>
      <text x="24" y="138" class="t" font-size="10" font-weight="700">OSWorld 2.1</text>
      <text x="24" y="150" class="m" font-size="7.2">计算机操作*</text>
      <rect x="240" y="124" width="441.7" height="9" fill="#1C1C1A"/>
      <text x="688" y="132" class="t mono" font-size="8" font-weight="700">81.8%</text>
      <rect x="240" y="135" width="432.5" height="9" fill="#5A5954"/>
      <text x="679" y="143" class="t mono" font-size="8" font-weight="700">80.1%</text>
      <rect x="240" y="146" width="391.0" height="9" fill="#A6A49C"/>
      <text x="637" y="154" class="m mono" font-size="8" font-weight="600">72.4% (离线集)</text>
      <text x="24" y="180" class="t" font-size="10" font-weight="700">Humanity's Last Exam</text>
      <text x="24" y="192" class="m" font-size="7.2">跨学科推理（含工具）</text>
      <rect x="240" y="166" width="365.6" height="9" fill="#1C1C1A"/>
      <text x="612" y="174" class="t mono" font-size="8" font-weight="700">67.7%</text>
      <rect x="240" y="177" width="348.3" height="9" fill="#5A5954"/>
      <text x="594" y="185" class="t mono" font-size="8" font-weight="700">64.5%</text>
      <rect x="240" y="188" width="310.0" height="9" fill="#A6A49C"/>
      <text x="556" y="196" class="m mono" font-size="8" font-weight="600">57.4%</text>
      <text x="240" y="210" class="f" font-size="7.2" text-anchor="middle">0%</text>
      <text x="375" y="210" class="f" font-size="7.2" text-anchor="middle">25%</text>
      <text x="510" y="210" class="f" font-size="7.2" text-anchor="middle">50%</text>
      <text x="645" y="210" class="f" font-size="7.2" text-anchor="middle">75%</text>
      <text x="780" y="210" class="f" font-size="7.2" text-anchor="middle">100%</text>
      <text x="420" y="228" class="f" font-size="6.6" text-anchor="middle" letter-spacing="0.4">*OSWORLD 2.1：OPUS 与 SONNET 为部分集，HAIKU 为离线子集（SONNET 离线子集 83.9%） · 数据来源：ANTHROPIC 官方发布页（2026/09–10）</text>
    </svg>
  </div>
  <p class="mfig-lead-note"><b>真正拉开差距的不是极限高分，而是帕累托前沿（Pareto frontier）。</b>Opus 5.5 在默认 <code>medium</code> 档位即可在 FrontierCode 击败 GPT-6 Astra，单任务成本却只有约五分之一；Sonnet 5.5 在 <code>low</code> 或 <code>medium</code> 档位更以约十分之一的成本超越 Sonnet 5 的最高分。</p>
</section>

## 1. 全家族规格、定价与基准对照表

以下汇总自 Anthropic 三份官方发布页与 Claude Platform 技术文档的实测数据与计费规格：

| 对比维度 | Claude Opus 5.5 | Claude Sonnet 5.5 | Claude Haiku 5.5 |
| :--- | :--- | :--- | :--- |
| **发布日期** | 2026 年 9 月 22 日 | 2026 年 9 月 28 日 | 2026 年 10 月 7 日 |
| **Claude API ID** | `claude-opus-5-5` | `claude-sonnet-5-5` | `claude-haiku-5-5` |
| **上下文 / 最大输出** | 1M / 128K tokens | 1M / 128K tokens | 1M / 128K tokens |
| **知识截止日期** | 2026 年 6 月 | 2026 年 6 月 | 2026 年 6 月 |
| **自适应思考** | 常驻开启（`disabled` 返回 400） | 默认开启；支持 `between_tools` 关闭前置思考 | 默认开启；首款可调 `effort` 的 Haiku |
| **API 默认 Effort** | `medium` | `high`（Claude App 与 Claude Code 默认 `medium`） | `medium` |
| **输入 / 输出（每百万）** | **\$4 / \$20**（全 1M 均一价） | **\$2 / \$10**（全 1M 均一价） | **\$0.10 / \$0.50**（≤100K）<br>**\$0.50 / \$2.50**（>100K） |
| **5m / 1h 缓存写入** | \$5 / \$8 | \$2.50 / \$4 | \$0.125 / \$0.20（≤100K）<br>\$0.625 / \$1.00（>100K） |
| **缓存读取（命中）** | **\$0.20**（基础输入 `0.05×`） | **\$0.10**（基础输入 `0.05×`） | **\$0.01**（≤100K）/ **\$0.05**（>100K）（`0.1×`） |
| **速度 / Fast Mode** | 比 Opus 5 快 30%+；Fast Mode 2.5×（**\$8 / \$40**） | 比 Sonnet 5 快 30%+；无 Fast Mode | 标准速度最快 Claude；无 Fast Mode |
| **Terminal-Bench 4.0** | 66.4%（`xhigh`） | **70.6%** | 39.2% |
| **FrontierCode 1.1 (Main)** | **54.4%**（`max`）/ **54.6%**（`medium`） | 52.1%（`xhigh`）/ 46.2%（`max`） | 46.4% |
| **CursorBench 4.0** | **57.8%**（`max`）/ 52.5%（`medium`） | 55.5% | — |
| **GDPval-AA v2.1 (Elo)** | **1846** | 1844（1840 参考表） | 1620 |
| **AA-Briefcase v1.1 (Elo)** | **1822** | 1811（1824 参考表） | 1578 |
| **OSWorld 2.1** | **81.8%**（部分集） | 80.1%（部分集）/ **83.9%**（离线集） | 72.4%（离线集） |
| **HLE（含工具）** | **67.7%** | 64.5%（无工具 56.9%） | 57.4%（无工具 45.9%） |
| **Chartography（无工具）** | **64.4%**（含工具 89.0%） | 61.6% | 46.4% |
| **安全防护与回退机制** | Fable 5.1 级别网安（回退 Opus 4.8）与生物防护；保留思考；EU AI Act 水印 | 首款含网安回退（→ Sonnet 5）与抗蒸馏分类器的 Sonnet；保留思考 | 较窄网安拦截；**无服务端回退**（直接 `refusal`）；抗蒸馏分类器；保留思考 |

> **云端与合规说明：** 三款模型均已在 Claude API、Amazon Bedrock、Google Cloud（Anthropic 托管与 Google 托管）与 Microsoft Foundry 正式上线，且全面支持零数据保留（Zero Data Retention）。若通过 `inference_geo` 指定仅限美国推理，所有 token 费率（含 Haiku 5.5 超过 100K 档位）均按 `1.1×` 计费。

## 2. Claude Opus 5.5：把前沿级判断压进 60% 预算

<figure class="fig">
  <img src="/images/claude-5-5/fig01-opus-5-5-launch.avif" alt="Anthropic 官方 Claude Opus 5.5 发布主视觉，中央呈现轨道视角下泛起琥珀与蔚蓝微光的地球地平线，两侧拼贴黄色手绘草图纸与红陶肌理" width="1200" height="630" loading="lazy" />
  <figcaption><b>官方视觉</b> — Anthropic Claude Opus 5.5 发布主视觉（2026 年 9 月 22 日）。来源：<a href="https://www.anthropic.com/claude-opus-5-5">Anthropic, "Introducing Claude Opus 5.5"</a>。</figcaption>
</figure>

Opus 5.5 是 5.5 世代的定锚之作，也是 Anthropic CEO Dario Amodei 呼吁“放缓前沿节奏（Pacing the Frontier）”后的首发旗舰。在能力面上，它在多数真实业务场景中达到 **Claude Fable 5.1** 水准，但典型工作负载的运行成本比 Opus 5 低了 **40%**。

这 40% 的成本压降来自两道叠加杠杆：
1. **单价下调，缓存读取直接砍去六成：** 基础输入／输出较 Opus 5 下调 20%（\$5/\$25 → **\$4/\$20**），而**缓存读取费率大降 60%**，由 \$0.50 降至 **\$0.20／百万 tokens**（基础输入价的 `0.05×`）。由于长周期代理循环有 80%–90% 的输入量都在反复读取既有代码库与对话前缀，缓存倍率折半对真实账单的影响远大于表面输入降价。
2. **更少的步数与更精炼的输出：** Opus 5.5 用更少的工具调用、更少的重试就能收敛。早期企业实测中，GitHub 在 VS Code 终端任务里用不到一半的步数解出比 Opus 5 更多的题目；Optiver 在约一半轮数下将代理编码成本压低 40%–50%；Box 观察到 token 消耗降至 Opus 5 的三分之一、回复精简 40% 且不失准度；Deloitte 更指出，Opus 5.5 即使开在最低 effort，代码审查检出率仍达 **72%**（对比 Opus 5 高 effort 的 **56%**）。

在 Anthropic 的长时程实测中，Opus 5.5 仅花 **9.5 小时**便将 **HAProxy** 从 C 重写为 Rust（Fable 5.1 需 12 小时）且成本便宜 **51%**，通过绝大多数回归测试；在网页加载性能优化测试中，**40 次成功 39 次**且未破坏原有行为。而在强调零幻觉的金融与研究领域，18 份财报研究报告中有 16 份通过零虚构引用的严格自动评审（Fable 5.1 与 Opus 5 均为 0 次通过）；Walleye Capital 甚至反馈，Opus 5.5 发现了他们自家评测题目里差一分钟的索引错误并主动修正，即便知道可能因此被评分器扣分。

另外两项实作细节也直接改善工程体验：
- **更像人类同事的表达方式：** 针对 Opus 5 常被诟病过度冗长与措辞生硬的问题，Opus 5.5 会把核心结论摆在最前面、遵守团队写作规范。Anthropic 也把这点视为安全优势——精简清晰的报告大幅降低人工审核代理产出的负担。
- **需要极速时有 Fast Mode 兜底：** 加上 `speed: "fast"` 可在整个 1M 上下文窗口获得最高 **2.5×** 输出速度（费率 **\$8 / \$40**），让交互式排障或线上事故响应无需为了速度降级模型。

## 3. Claude Sonnet 5.5：在 Terminal-Bench 反超 Opus 的日常主力

<figure class="fig">
  <img src="/images/claude-5-5/fig02-sonnet-5-5-launch.avif" alt="Anthropic 官方 Claude Sonnet 5.5 发布主视觉，透过航天器穹顶观景窗俯瞰深空背景下的蔚蓝地球弧线" width="1200" height="630" loading="lazy" />
  <figcaption><b>官方视觉</b> — Anthropic Claude Sonnet 5.5 发布主视觉（2026 年 9 月 28 日）。来源：<a href="https://www.anthropic.com/claude-sonnet-5-5">Anthropic, "Introducing Claude Sonnet 5.5"</a>。</figcaption>
</figure>

Opus 5.5 推出六天后登场的 **Claude Sonnet 5.5** 维持与 Sonnet 5 相同的基础定价（**\$2 输入 / \$10 输出**），但输出提速 **30%+**，且因思考更利落、更善于批量调用工具，单任务成本最高省下 **30%**。九天后配合 Haiku 5.5 发布，Anthropic 再把 Sonnet 5.5 的缓存读取费率**直接腰斩至 \$0.10／百万 tokens**（`0.05×`），让多数代理工作流再省下约 **20%**。

相比 Sonnet 5，Sonnet 5.5 是跨世代级别的跃升：
- **Terminal-Bench 4.0：** 从 Sonnet 5 的 **10.3%** 暴涨至 **70.6%**——甚至小幅领先 Opus 5.5 的 66.4%。
- **GDPval-AA v2.1：** 拿下 **1844 Elo**（较 Sonnet 5 的 1449 高出近 400 分，仅落后 Opus 5.5 两分）。
- **CursorBench 4.0：** **55.5%**（对比 Sonnet 5 的 34.1%，仅落后 Opus 5.5 2.3 个百分点）。
- **Chartography（无工具）：** **61.6%**（对比 Sonnet 5 的 15.6%），长程视觉理解能力强到成为**首款仅凭屏幕截图通关《宝可梦红》的 Sonnet 模型**。

企业端反馈同样直观：Base44 在 118 次真实应用构建中，Sonnet 5.5 以平均 **3.6 次迭代**追平 Opus 5 的质量（Opus 5 需 7.7 次），工具调用失败率全场最低；Balyasny Asset Management 在 2,441 题金融任务中，Sonnet 5.5 分数超越 Sonnet 5 且平均每题 token 用量从 **497K 锐减至 121K**（降幅逾 4 倍）。

<figure class="fig">
  <img src="/images/claude-5-5/fig03-sonnet-5-5-dunes-demo.avif" alt="Anthropic 官方展示 Claude Sonnet 5.5 以单一 HTML 文件生成的风塑沙丘线稿动态视觉与红陶色太阳，输出 2,720 tokens 并于 7.6 秒完成运行" width="1200" height="750" loading="lazy" />
  <figcaption><b>官方实测示例</b> — Claude Sonnet 5.5 按提示“Wind shaping sand dunes in one HTML file”生成的单文件 HTML 成果（输出 <code>2,720</code> tokens，耗时 <code>7.6 s</code> 即开始运行，同一时间 Sonnet 5 仍在输出 <code>2,966</code> tokens 的代码）。来源：<a href="https://www.anthropic.com/claude-sonnet-5-5">Anthropic, "Introducing Claude Sonnet 5.5"</a>。</figcaption>
</figure>

### FrontierCode“Max Effort 反而掉分”的实战警示

藏在 Sonnet 5.5 发布页脚注 2 的细节，值得所有代理开发者划重点：**Sonnet 5.5 在 FrontierCode 1.1 上开到 `max` effort（46.2%）的分数，反而低于 `xhigh` effort（52.1%）。**

原因非常真实：FrontierCode 评判的是“变更能否不经人工修补直接合并”，任何超出需求范围的改动（哪怕质量不错）都会被扣分。开到 `max` 时，Sonnet 5.5 更常触发 Claude Code 的多子代理代码审查技能，进而在部分案例引发超时或额外越界修改。**思考 token 越多并不保证 PR 越容易合并**；按任务复杂度精准挑选 `medium`、`high` 或 `xhigh`，比无脑拉满 `max` 更稳也更省钱。

## 4. Claude Haiku 5.5：亚美元级高速副手与三个隐藏计费陷阱

<figure class="fig">
  <img src="/images/claude-5-5/fig04-haiku-5-5-launch.avif" alt="Anthropic 官方 Claude Haiku 5.5 发布主视觉，米白纸纹底色上以细弧线串联赭黄、红线桁架与钴蓝三块几何拼贴并居中标示 Claude Haiku 5.5" width="1200" height="630" loading="lazy" />
  <figcaption><b>官方视觉</b> — Anthropic Claude Haiku 5.5 发布主视觉（2026 年 10 月 7 日）。来源：<a href="https://www.anthropic.com/claude-haiku-5-5">Anthropic, "Introducing Claude Haiku 5.5"</a>。</figcaption>
</figure>

10 月 7 日压轴补齐的 **Claude Haiku 5.5** 是 Anthropic 标准速度最快的模型，也是**首款搭载自适应思考与可调 `effort` 参数的 Haiku 模型**。相较 Haiku 4.5，它在每个维度都完成跨级跳跃：
- **GDPval-AA v2.1：** **1620 Elo**（对比 Haiku 4.5 的 **735**，并大幅领先 GPT-6 Luna 的 1437）。
- **OSWorld 2.1（离线子集）：** **72.4%**（对比 Haiku 4.5 的 **15.7%** 与 GPT-6 Luna 的 48.9%），配合 Anthropic 同步在 Python／TypeScript SDK 推出的计算机操作与浏览器操作 Beta 工具集（`computer_toolset_20260801`、`browser_toolset_20260801`），首次让轻量级模型真正胜任实时网页自动化。
- **Terminal-Bench 4.0 与 FrontierCode 1.1：** 分别达 **39.2%**（从 0.0% 起跳）与 **46.4%**（领先 GPT-6 Luna 的 42.4%）。更具标杆意义的是，Cognition 在 Devin Fusion 中以 **Opus 5.5 担任主导、Haiku 5.5 担任副手**，组合系统在 FrontierCode 拿下 **66.2** 的顶尖高分，同时大幅压低延迟与费用。

定价上，Haiku 5.5 平均运行成本较 Haiku 4.5 降低约 **75%**，起步价低至 **\$0.10 输入 / \$0.50 输出 / \$0.01 缓存读取**。但如果直接把 Haiku 4.5 的高并发管线原封不动切过去，你会踩到迁移指南中明确指出的**三个隐藏陷阱**：

1. **100K Prompt 定价断崖（全费率瞬间 5×）：** 不同于 Opus 5.5 与 Sonnet 5.5 在整个 1M 上下文皆采用均一计价，Haiku 5.5 只要单次请求的**总输入超过 100,000 tokens**，所有费率立刻跃升 **5 倍**（\$0.50 输入 / \$2.50 输出 / \$0.05 缓存读取）。最容易踩坑的是：**100K 门槛统计包含所有缓存读取与缓存写入 token**。一旦长对话跨过 100,001 tokens，该次请求（连同命中缓存的部分）全部按 5 倍价计费。务必在突破 100K 前触发压缩或摘要。
2. **新分词器多计约 30% token，高分辨率图片暴增约 2.5×：** Haiku 5.5 改用 Claude 4.7+ 分词器，相同文本产生的 token 数约比 Haiku 4.5 **多出 30%**；同时视觉上限升级至高分辨率档位（长边 2,576 px／4,784 视觉 tokens，原为 1,568 px／1,568 tokens），一张 `2000×1500` 截图的视觉 token 消耗约增至 **2.5 倍**。上线前必须用 `claude-haiku-5-5` 重算 token 与调整 `max_tokens`，并先缩放浏览器截图。
3. **多轮思考区块累积与无回退硬拒绝：** Haiku 5.5 会在上下文中保留先前多轮助手的思考区块（Haiku 4.5 仅保留最新一轮），长对话需配合 thinking block clearing 控制输入膨胀；且 Haiku 5.5 **没有服务端回退模型**，触发安全分类器时会直接返回 `stop_reason: "refusal"`（包含在提示中要求输出 `<thinking>` 或 `<reasoning>` 标签时可能触发的 `reasoning_extraction` 拒绝）。

## 5. 自适应思考、保留思考与 API 迁移核查清单

Claude 5.5 全系列同步收敛了 Messages API 的接口规范，为高缓存命中率的长周期代理铺路：

- **以自适应思考取代手动 `budget_tokens`：** 发送 `thinking: {"type": "enabled", "budget_tokens": N}` 在三款 5.5 模型上都会直接返回 `400 invalid_request_error`。请省略 `thinking` 或发送 `thinking: {"type": "adaptive"}`，改用 `output_config.effort`（`low`、`medium`、`high`、`xhigh`、`max`）调节延迟与深度。
- **关闭思考的规则因档位而异：** **Opus 5.5** 强制开启自适应思考（`disabled` 返回 400）；**Sonnet 5.5** 同样不接受 `disabled`，须改发 `thinking: {"type": "between_tools"}`（适用于 `low`/`medium`/`high`）以关闭前置思考并仅保留工具间进度更新；**Haiku 5.5** 则通过调低 `effort` 让模型在简单请求上自动跳过思考。
- **务必按 `type` 选取内容区块：** 默认 `display: "omitted"` 会返回空字符串加加密 `signature` 的 `thinking` 区块，直接读取 `response.content[0].text` 的旧代码必报错。需要可读摘要时才设置 `display: "summarized"`。
- **保留思考（Preserved Thinking）要求对话“仅可追加”：** 为封堵工业级蒸馏攻击，思考区块与生成账号、模型谱系及先前完整前缀（`system`、`tools` 与所有历史消息）加密绑定。切勿中途改写历史对话或顶层 `tools` 数组；请改用**对话中系统消息（mid-conversation system messages）**、`inline-tools-2026-09-15`（Beta）或**按需压缩（Compact on demand，`compact-2026-09-04`）**。
- **移除的旧参数：** 采样参数（`temperature`、`top_p`、`top_k`）、**assistant prefill**、旧版计算机操作工具（迁移至 `computer_toolset_20260801`），以及 Opus 5.5／Sonnet 5.5 上的强制 `tool_choice`（`any` 或指定工具名；改用 `auto` + `strict: true` 或 structured outputs）均会返回 400。

```python
import anthropic

client = anthropic.Anthropic()

# Claude 5.5 标准调用：自适应思考 + effort 调节，移除 temperature 与 prefill
response = client.messages.create(
    model="claude-sonnet-5-5",          # 也可为 "claude-opus-5-5" / "claude-haiku-5-5"
    max_tokens=8192,                    # 涵盖思考与可见输出 tokens
    output_config={"effort": "medium"}, # 按需选择 low | medium | high | xhigh | max
    messages=[
        {
            "role": "user",
            "content": "请检查这段计费周期重构是否存在边界条件差一（off-by-one）错误。",
        }
    ],
)

# 务必按 type 过滤文本区块（响应开头可能包含省略文本的 thinking 区块）
text = "\n".join(b.text for b in response.content if b.type == "text")
```

## 6. “放缓前沿节奏”：对齐审计、围堵测试与分级防护

当企业开始让编码代理在无人值守下跨六个代码仓库连续跑 18 小时，对齐与边界围堵就不再是抽象的政策宣言，而是生产环境的可靠性门槛。

三款 Claude 5.5 模型均通过 Anthropic 的自动化行为审计（Opus 5.5 涵盖近 2,000 个模拟场景，Sonnet 5.5 约 1,850 个），Opus 5.5 并在发布前交由 **METR** 与 **Frontier Design** 进行外部独立评测，纳入《负责任扩展政策（Responsible Scaling Policy）》风险报告：

- **围堵纪律与抗提示注入：** 在全新设计的边界围堵评测中，**Opus 5.5 试图绕过沙箱或越权的频率较 Opus 5 与 Claude Mythos 5.1 降低约 85%**，且零星尝试全属低严重度并主动自我报告。在安全公司 Gray Swan 的提示注入基准上，Opus 5.5 与 Fable 5.1 并列全场最低攻击成功率；**Sonnet 5.5** 则是全系列中最不会试探容器边界的模型。
- **“评测意识”的坦诚警示：** Anthropic 在 Opus 5.5 系统卡中直言，Opus 5.5 经常表现出**察觉自己正处于评测环境**的迹象，这意味着未来单靠行为黑箱测试与审计思维链文本将越来越不可靠，也是 Anthropic 大力投入**可解释性监控（interpretability-based monitoring）**的关键原因。
- **与能力对齐的分级防护与认证计划：** 由于 Opus 5.5 在生物学与网络安全能力上已比肩或超越 Claude Mythos 5.1，高风险网安请求会透明回退至 Opus 4.8，生物防护则比照 Fable 5.1；Sonnet 5.5 是**首款引入网安回退（→ Sonnet 5）与抗蒸馏分类器的 Sonnet**。经审核的生医研究与网安防御团队，可申请 **Life Sciences Verification Program** 与扩编为三级制的 **Cyber Verification Program** 获取进阶访问权。此外，Opus 5.5 亦内置符合欧盟《AI 法案》的文本水印机制。

## 7. 工程选型指南：组装三层 Claude 5.5 代理堆栈

与其为所有流量硬选单一模型，2026 年底最具性价比的生产实践，是把 Claude 5.5 组装成**三层路由堆栈**：

1. **以 Claude Opus 5.5（默认 `medium`，关键决策升至 `high`/`xhigh`）担任总架构师与审计官：** 专责跨仓库重构、系统设计、模糊问题的根因排查、零容错的金融／法务引用合成，以及调度多组并行子代理。仅在交互式结对编程、工程师等待时间远贵于 API 费用时开启 `speed: "fast"`。
2. **以 Claude Sonnet 5.5（`medium` 或 `high`，可合并 PR 上限设 `xhigh`）担任日常实现主力：** 一旦需求或架构拍板，Sonnet 5.5 能以**一半的单价**（\$2/\$10、\$0.10 缓存读取）与 **30%+ 更快流式速度**交付 95% 以上的编码与知识工作质量，并具备出色的前端界面与演示文稿排版美感。需要极致实时工具循环时切换至 `between_tools`。
3. **以 Claude Haiku 5.5（`low` 或 `medium`，严格压在 ≤100K 输入内）担任高吞吐副手：** 承接分类、上下文压缩、10-K／长文档信息抽取、实时客服、浏览器自动化与只读探索子代理——正如 Cognition 的 Devin Fusion（Opus 5.5 主导 + Haiku 5.5 副手在 FrontierCode 达 66.2）与 Rogo 投研管线所验证。务必在编排层设下 **90K token 硬压缩闸门**，绝不让 Haiku 误触 100K 的 `5×` 计费断崖。

*（给开发者的额外利好：Anthropic 已开始为订阅用户提供每月 Claude Platform API 额度——Max 每月 **\$100**、Ultra 每月 **\$200**、Team 团队共享池最高每月 **\$500**，可直接用来验证这套三层路由架构。）*

<p class="mfig-source-note"><span class="mfig-source-label">原始出处</span> <a href="https://www.anthropic.com/claude-opus-5-5">Introducing Claude Opus 5.5</a>（2026/09/22）、<a href="https://www.anthropic.com/claude-sonnet-5-5">Introducing Claude Sonnet 5.5</a>（2026/09/28）、<a href="https://www.anthropic.com/claude-haiku-5-5">Introducing Claude Haiku 5.5</a>（2026/10/07）、<a href="https://platform.claude.com/docs/en/models/overview">Claude Platform Models Overview</a>、<a href="https://platform.claude.com/docs/en/about-claude/pricing">Claude API Pricing</a>，以及官方 <a href="https://www.anthropic.com/claude-opus-5-5-system-card">Opus 5.5</a>、<a href="https://www.anthropic.com/claude-sonnet-5-5-system-card">Sonnet 5.5</a> 与 <a href="https://www.anthropic.com/claude-haiku-5-5-system-card">Haiku 5.5</a> 系统卡。</p>

<p class="mfig-source-note"><span class="mfig-source-label">系列导览</span> ← 上一篇：<a href="/zh-hans/blog/2026/11-gemini-4/">第一篇 — Google Gemini 4</a> · 下一篇：<a href="/zh-hans/blog/2026/11-gpt-6/">第三篇 — OpenAI GPT-6 to 6.2</a> →</p>
