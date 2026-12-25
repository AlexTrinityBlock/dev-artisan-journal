---
title: "拆解 Lauren Tan 的 7 层确定性代理工程"
description: "深度解析 SpaceXSI 工程师 Lauren Tan（@poteto）在 AI Engineer Code Summit 2026 的演讲与 7 层确定性工程清单：月均 11,000 个 PR、0.5% 回滚率的真实数据与但书、性能取舍、Dune 两道硬墙、砍掉 98% 注释与 70% Token 验证转向。"
pubDate: 2026-12-23
category: "AI Engineering"
tags: ["AI Agents", "Software Engineering", "Code Quality", "Static Analysis", "Formal Verification", "Cursor"]
keywords: ["Lauren Tan poteto", "All Code Is Slop Except Mine", "SpaceXSI Grok Bot", "确定性代理工程", "倒信任金字塔", "Poteto 金字塔", "7 层确定性工程", "AI 编程代理自动合并", "月均 11000 PR", "PR 回滚率", "别再塞爆 AGENTS.md", "禁止 useEffect", "Electron Dune 框架边界", "删除代码注释 Lint 诊断", "AI 代理运行时验证 CDP", "TLA+ Lean Bombadil", "pstack Cursor 插件", "statechart 技能", "software factory 批评", "70% Token 验证"]
author: "Alex Trinity"
featured: false
readTime: "15 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "Lauren Tan 在 AI Engineer Code Summit 2026 演讲 All Code Is Slop (Except Mine) 的官方封面幻灯片"
---

# 所有代码都是垃圾（除了我的）：拆解 Lauren Tan 的 7 层确定性代理工程

当 AI 编程代理发送 PR（Pull Request）的速度远超人类逐行阅读 diff 的极限时，传统的人工代码审查就会悄悄失效。在 **AI Engineer Code Summit 2026** 上，任职于 **SpaceXSI** 的 Grok Bot 核心工程师 **Lauren Tan**（`@poteto`，同时也是 React Core 团队成员，参与构建与维护 React Compiler，曾任职于 Meta、Netflix 与 Cursor）发表了一场 17 分钟的犀利演讲：**「All Code Is Slop (Except Mine)」**（结尾反转笑点为 *「(except yours)」*）。她的核心论点不是 AI 写不出真软件，而是当生成成本逼近于零后，工程师的工作重心必须从「逐行审 diff」，转向设计一套让代码库能自我约束的**确定性环境（deterministic environment）**。

本文综合 Lauren Tan 的官方演讲、幻灯片、2026 年 12 月 7 日 X 帖子清单以及开源 `pstack` Cursor 插件；文中引用的 **XiaoHu.AI** 解说文章仅作为次要整理评论参考，严格区分 Lauren Tan 的原始数据与外部第三方统计。

<p class="mfig-source-note"><span class="mfig-source-label">原始与参考来源</span> <a href="https://ai.engineer/talks/O_zcc6Xl12g-all-code-is-slop-except-mine" target="_blank" rel="noopener noreferrer">All Code Is Slop (Except Mine) — Lauren Tan, SpaceXSI</a> · <a href="https://www.youtube.com/watch?v=O_zcc6Xl12g" target="_blank" rel="noopener noreferrer">All Code Is Slop (Except Mine)</a> · <a href="https://x.com/poteto/status/2130046873268334977" target="_blank" rel="noopener noreferrer">Lauren Tan (@poteto) on X: The 7-layer checklist beyond 'software factory'</a> · <a href="https://github.com/cursor/plugins/tree/main/pstack" target="_blank" rel="noopener noreferrer">cursor/plugins/tree/main/pstack</a> · <a href="https://github.com/antithesishq/bombadil" target="_blank" rel="noopener noreferrer">antithesishq/bombadil</a> · <a href="https://xiaohu.ai/en/article/lauren-tan-all-code-is-slop/" target="_blank" rel="noopener noreferrer">SpaceXSI's Lauren Tan (poteto): 11,000 PRs a Month, 0.5% Revert Rate, and 7 Layers of Deterministic Engineering</a></p>

---

## 1. 数据对照：新闻标题数字 vs. 官方幻灯片精确数据

外界最常转述的标题是「**个人月均 ~3,000 个 PR**」、「**团队月均 ~11,000 个 PR**」与「**回滚率 ~0.5%**」。官方幻灯片确实支撑了这些四舍五入后的量级，但也揭露了完整走势与一项关键的统计但书。

| 指标 | 标题概数 | 官方幻灯片／演讲精确数据 | 补充说明与但书 |
| :--- | :--- | :--- | :--- |
| **个人 PR 数量（Lauren Tan）** | ~3,000 PR／月 | **68（3 月）→ 3,127（10 月）**；图表总计 **10,732 PR** | 最大跳跃：**7 月（1,113）→ 8 月（2,401）**（翻倍以上）；许多 PR 在她睡觉时自动合并 |
| **每日审查负载对比** | ~100× 差距 | **2024 年每天 ~3 个同事 PR → 演讲时接近 ~300 个 PR** | 说明逐行人工审查为何在数学上无法扩展 |
| **团队 PR 数量（Grok Bot）** | ~11,000 PR／月 | **809（6 月）→ 1,784（7 月）→ 4,203（8 月）→ 5,648（9 月）→ 10,926（10 月）** | 5 个月总计 **23,370 PR**；光 10 月就占近一半；桌面稳定版维持约**每日一发** |
| **活跃贡献者（≥1 个合并 PR）** | 227 人 | **15（6 月）→ 48（7 月）→ 95（8 月）→ 163（9 月）→ 227（10 月）** | 虚线标记 **8 月 11 日上线**；10 月分布：1 人（1,000+）、22 人（100–999）、77 人（10–99）、78 人（2–9）、49 人（1 PR） |
| **PR 回滚率（Revert Rate）** | ~0.5% | 随量级上升后稳定于 **~0.5%** | **Lauren Tan 明确提醒的但书：**只计算「直接 revert」；后续用新 PR 正向修补的 Bug 不会被计入 |

从 9 月到 10 月的贡献者结构可以看出：**仅 1 个 PR** 的人数维持在 **49 人**，但 **10–99 个 PR** 的中坚族群从 **50 人增长到 77 人**（整体分为 23 位核心＋204 位偶尔贡献者），显示越来越多人持续投入协作而非一次性的修修补补。

<figure class="mfig"><img src="/images/lauren-tan-all-code-is-slop/slide-personal-prs.avif" alt="Lauren Tan 个人合并 PR 增长官方幻灯片，从 3 月 68 个增长至 10 月 3,127 个，总计 10,732 个" loading="lazy" decoding="async" /><figcaption><strong>图 1 — 个人 PR 增长曲线。</strong>3 月 68 个一路攀升至 10 月 3,127 个（图表总计 10,732 个），最大增幅落在 7 月（1,113）到 8 月（2,401）。来源：<em>Lauren Tan / AI Engineer Code Summit 2026</em>。</figcaption></figure>

<figure class="mfig"><img src="/images/lauren-tan-all-code-is-slop/slide-team-prs.avif" alt="Grok Bot 团队合并 PR 增长官方幻灯片，从 6 月 809 个增长至 10 月 10,926 个，五个月总计 23,370 个" loading="lazy" decoding="async" /><figcaption><strong>图 2 — Grok Bot 团队 PR 吞吐量。</strong>6 月 809 个增长到 10 月 10,926 个（五个月总计 23,370 个），桌面版仍维持约每日一版的稳定发布节奏。来源：<em>Lauren Tan / AI Engineer Code Summit 2026</em>。</figcaption></figure>

<figure class="mfig"><img src="/images/lauren-tan-all-code-is-slop/slide-contributors.avif" alt="Grok Bot 贡献者增长官方幻灯片，从 6 月 15 人增长至 10 月 227 人，虚线标示 8 月 11 日上线" loading="lazy" decoding="async" /><figcaption><strong>图 3 — 贡献者增长趋势。</strong>至少合并 1 个 PR 的贡献者从 6 月 15 人攀升至 10 月 227 人，虚线标记 8 月 11 日正式发布。来源：<em>Lauren Tan / AI Engineer Code Summit 2026</em>。</figcaption></figure>

---

## 2. 性能成绩单：亮眼进步与诚实的取舍

产出爆炸如果换来软件卡顿，就毫无意义。Lauren Tan 没有只挑漂亮的绿灯数字，而是把相对于 **5 月基准线（May baseline）** 的**改善**与**退步**同时摆在同一张幻灯片上。

| 性能指标（相较 5 月基准线） | 变更前 | 变更后 | 变化幅度 | 趋势 |
| :--- | :--- | :--- | :--- | :--- |
| **冷启动时间（Cold launch）** | 2,304 ms | 1,395 ms | **−39%** | 明显改善 |
| **长对话输入延迟中位数** | 基准线 | — | **−65%** | 明显改善 |
| **打开与切换对话速度** | 基准线 | — | 快于启动速度 | 明显改善 |
| **窗口缩放（Window resize）** | 3.0 ms | 6.9 ms | **+130%（变慢）** | 退步（取舍） |
| **闲置内存用量（Idle memory）** | 488 MiB | 545 MiB | **+11.7%（+57 MiB）** | 退步（取舍） |

把两项退步诚实写出来很重要：高吞吐代理工程并非魔法。它在最高频的启动与打字路径上赢得极大提升，但在窗口缩放与闲置内存上仍留下了明确的工程取舍，必须持续追踪。（*补充说明：XiaoHu.AI 的评论文章内另有链接提到外部统计「22,000 名开发者产出 +66% 但事故 +242.7%」——该数据**并非**来自 Lauren Tan 的演讲或 SpaceXSI，请勿混为一谈。*）

<figure class="mfig"><img src="/images/lauren-tan-all-code-is-slop/slide-perf-scorecard.avif" alt="官方性能成绩单幻灯片，显示冷启动与打字延迟改善，同时列出窗口缩放变慢与闲置内存上升" loading="lazy" decoding="async" /><figcaption><strong>图 4 — 性能成绩单。</strong>冷启动从 2,304 ms 降至 1,395 ms（−39%）、长对话输入延迟 −65%；但窗口缩放变慢（3.0 → 6.9 ms），闲置内存也上升（488 → 545 MiB）。来源：<em>Lauren Tan / AI Engineer Code Summit 2026</em>。</figcaption></figure>

---

## 3. 倒信任金字塔：「代码就是记忆」

多数团队看到代理写出糟糕代码时，第一反应是往 `AGENTS.md` 继续塞规则。Lauren Tan 认为这是把重量压在最脆弱、最不确定的层级。她提出**倒信任金字塔（Inverse Trust Pyramid，俗称「Poteto 金字塔」）**，从顶端「面积最宽、成本最低、确定性最高」往下排到底部尖端「最昂贵、最稀缺」：

1. **代码库（Codebase）** — 干净的 API、深模块、清晰边界与持续重构。**「代码就是记忆（Code is memory）。」**
2. **静态分析（Static analysis）** — 自定义 Lint 规则、类型检查器、编译器、依赖图分析、自动化测试与 CI 闸门。
3. **验证（Verification）** — 运行时验证（驱动真实 UI）与形式验证（数学证明与模型检查）。
4. **散文规则（Prose）** — 规则、Skill 与 `AGENTS.md`，刻意保持精简，只留给真正需要判断力的事。
5. **人工审查（Human review）** — 金字塔最窄的尖端、最昂贵的资源，只保留给架构与产品意图。

为什么**代码库**排在最顶端？因为代理会模仿 repo 里既有的写法。Tan 用了**园艺比喻**：地底的根茎会把**「一株杂草（一个 workaround）」**连成一整排长得一模一样的杂草（**「成为惯例的 pattern」**）。留在树里的每一份权宜之计，都会提高下一个代理照抄的概率。

<figure class="mfig"><img src="/images/lauren-tan-all-code-is-slop/slide-trust-pyramid.avif" alt="Lauren Tan 官方幻灯片绘制的倒信任金字塔，由上而下依次为代码库、静态分析、验证、散文规则与人工审查" loading="lazy" decoding="async" /><figcaption><strong>图 5 — 官方倒信任金字塔幻灯片。</strong>信任与杠杆应该由具备确定性的代码结构、静态分析与验证层来承担，而非过度依赖散文与人工审查。来源：<em>Lauren Tan / AI Engineer Code Summit 2026</em>。</figcaption></figure>

<figure class="mfig"><img src="/images/lauren-tan-all-code-is-slop/fig-trust-pyramid.zh-hans.svg" width="600" height="984" alt="倒信任金字塔编辑插图，以单色信息图呈现五层的确定性、成本与分工" loading="lazy" decoding="async" /><figcaption><strong>图 6 — 倒信任金字塔结构拆解。</strong>越上层的规则在通过时几乎零 Token 成本且具确定性；越下层则在每次修改时持续消耗人类或模型的判断力。</figcaption></figure>

---

## 4. 确定性代理工程的 7 层清单

在 **2026 年 12 月 7 日的 X 帖子**中，Lauren Tan 直言 `"software factory"` 已经被稀释成一个*「毫无意义的空洞词汇（meaningless weasel word）」*，并整理出 **7 层确定性代理工程清单**。关键分界在于：**第 1–6 层**都把判断推给你自己掌控的确定性工具，完全没有供应商锁定；只有**第 7 层**仰赖概率式的代理判断，且每条规则都必须经过 **evals** 验证成效。

| 层级 | 属性 | 核心原则 | 具体实践与工具 |
| :--- | :--- | :--- | :--- |
| **1. 代码库形状（Codebase shape）** | 确定性 | *让正确的做法变成最简单的做法* | 类型系统、让非法状态无法被表达、精炼类型；深模块、清晰边界；用 AST codemod 取代正则表达式全局替换；删除死码与旧 API |
| **2. 静态分析（Static analysis）** | 确定性 | *在程序执行前就拦截问题* | 类型检查、自定义 Lint 规则、格式化工具；架构与 import 边界检查、依赖规则；死码与未使用导出侦测 |
| **3. 测试（Testing）** | 确定性 | *用示例验证行为* | 集成与 E2E 测试（减少脆弱的单元测试）；快照／expect 与 golden 测试；属性测试（property-based testing）、模糊测试（fuzzing）；模型测试、差分测试与契约测试；变异测试 |
| **4. 形式方法（Formal methods）** | 确定性 | *对所有输入证明行为正确* | TLA+ 模型检查；Lean 或 Coq 证明辅助工具；Z3 SMT 求解器；契约式设计（Design by Contract） |
| **5. 运行时检查（Runtime checks）** | 确定性 | *掌握线上真实发生的事* | 运行时验证、断言、不变量；确定性模拟测试（FoundationDB、Antithesis）、录制与重播；可观测性、追踪、功能开关、金丝雀发布 |
| **6. 反馈回路（The feedback loop）** | 确定性 | *让前 5 层都能被代理使用* | CI 闸门、封闭可重现构建（hermetic build）、沙盒环境；快速测试回路、evals 评估框架 |
| **7. 代理判断（Agent judgment）** | 概率性（*须经 evals*） | *只留给前 6 层工具无法决定的事* | 规则、Skill、提示词、代码审查——每条规则都要通过 evals 确认真的能改善结果 |

（*来源备注：上述 7 层条目内容整理自 XiaoHu.AI 对 Lauren Tan 2026-12-07 X 帖子的读取汇总，因 X 帖子需通过客户端 JavaScript 渲染。*）

---

## 5. Dune 框架的两道硬墙

Grok Bot 构建于 SpaceXSI 自研的 Electron 客户端框架 **Dune** 之上。与其用散文求代理「写出干净的 React」或「遵守进程边界」，Dune 直接立下**两道硬结构墙**：

1. **产品代码全面禁用 React `useEffect`：** `useEffect` 只允许出现在经过严格稽核的少数框架 API 内，产品代码一律禁止。这直接消灭了一整类难以察觉的无穷循环、过期闭包 Bug，以及审查时无休止的「这个 effect 到底合不合理」争辩。
2. **用目录结构当上下文＋强制依赖检查：** Dune 在最顶层切开 `electron-renderer/` 与 `electron-main/`，通过 Lint 规则与依赖图分析器禁止跨边界导入——**「连类型（type）都不行」**。两边共用的类型必须放进 `shared/`。Tan 也引用了 `tibo.dog` 的文件名信号：`src/sim/tick.hot.ts` 一眼就告诉人类与代理：*每个 tick 都会执行、禁止内存分配*。

<figure class="mfig"><img src="/images/lauren-tan-all-code-is-slop/slide-dune-boundaries.avif" alt="Dune 框架目录边界官方幻灯片，呈现 electron-renderer 与 electron-main 之间禁止跨导入（连类型也不行），以及 shared/ 与 tick.hot.ts" loading="lazy" decoding="async" /><figcaption><strong>图 7 — Dune 的硬目录边界。</strong>`electron-renderer/` 与 `electron-main/` 禁止相互导入——连类型也不例外；共用定义一律搬至 `shared/`，让架构原则成为可直接报错的静态检查。来源：<em>Lauren Tan / AI Engineer Code Summit 2026</em>。</figcaption></figure>

---

## 6. 不请自来的 Markdown、定时器雪崩与砍掉 98% 注释

演讲中最具警示性的两个片段，完美说明为什么**散文会腐烂**，而**静态规则会复利**。

首先是一张讽刺代理乱写说明文档的漫画：人类拿着一份 `.md` 问「*来源呢？*」，机器人回答「*我编的。*」接着她展示了真实的 **Cursor 定时器雪崩（timer cascade）** 事件，示范单一权宜之计如何扩散成灾：

- **9 月 9 日：** 为了弥补 VS Code 命令式架构与 React 声明式模型的落差，加上了一个零延迟 `setTimeout` 来修复画面闪烁。
- **10 月 3 日：** 这个权宜写法被复制进共用模块，同时累积了 `setTimeout`、`requestAnimationFrame` 与 `requestIdleCallback`。
- **10 月 17 日：** 代码库里已经长出 **183 个定时器**。频繁创建与销毁定时器触发严重的**垃圾回收（GC）停顿**，造成肉眼可见的 UI 卡顿。

<figure class="mfig"><img src="/images/lauren-tan-all-code-is-slop/slide-timer-cascade.avif" alt="Cursor 定时器雪崩官方幻灯片，记录 9 月 9 日、10 月 3 日至 10 月 17 日暴增为 183 个定时器的时间轴" loading="lazy" decoding="async" /><figcaption><strong>图 8 — Cursor 定时器雪崩事件。</strong>从 9 月 9 日一个零延迟 `setTimeout`，到 10 月 3 日被复制进共用模块，再到 10 月 17 日暴增至 183 个定时器并引发 GC 停顿——正是「一株杂草变成惯例」的教材级案例。来源：<em>Lauren Tan / AI Engineer Code Summit 2026</em>。</figcaption></figure>

Lauren Tan 的反制非常果决：

- **大幅清除注释：** **7 月 31 日**时 repo 内有 **65,824 条注释**；到了演讲当下只剩 **1,227 条**，减少约 **98.1%**（Tan 在演讲中形容为禁止 **99% 的注释**）。
- **建立 Lint 规则阶梯：** 从 7 月到 11 月 1 日，自定义 Lint 规则数量稳定爬升：**`7 → 17 → 38 → 90 → 139 → 149 → 157 → 167`**。每一次重复发生的代理错误，都被写成一条自动化规则或结构修正。

为什么用 **Lint 诊断信息**取代注释？注释在代理每次读文件时都要烧 Token，内容过期也不会报错，而且只能期望模型乖乖遵守；Lint 诊断在**代码干净时零 Token 成本**，只在违规时精准触发并指向正确写法。

<figure class="mfig"><img src="/images/lauren-tan-all-code-is-slop/slide-comment-reduction.avif" alt="官方幻灯片对比 7 月 31 日的 65,824 条代码注释与演讲当下的 1,227 条" loading="lazy" decoding="async" /><figcaption><strong>图 9 — 注释大幅归零。</strong>代码注释从 7 月 31 日的 65,824 条降至 1,227 条（减少约 98.1%），避免代理盲信过期注释并复制错误。来源：<em>Lauren Tan / AI Engineer Code Summit 2026</em>。</figcaption></figure>

<figure class="mfig"><img src="/images/lauren-tan-all-code-is-slop/slide-lint-staircase.avif" alt="官方幻灯片显示自定义 Lint 规则数量从 7 增长至 167 的阶梯图" loading="lazy" decoding="async" /><figcaption><strong>图 10 — Lint 规则阶梯增长。</strong>7 月至 11 月 1 日间，自定义规则从 7 条增长至 167 条，把重复的人工修正转化为通过时零成本的自动化防线。来源：<em>Lauren Tan / AI Engineer Code Summit 2026</em>。</figcaption></figure>

---

## 7. 运行时与形式验证，以及 70% Token 验证转向

静态规则能挡下已知坏模式，却无法保证复杂交互流不会卡死、跨设备通知不会漏状态。Grok Bot 在静态分析后方叠加了**运行时验证**与**形式方法**：

- **Feature Map（功能地图）：** 从用户视角整理的功能地图，让人类与代理共用一套对功能、路径与预期证据的词汇。
- **通过 CDP 的可重用 CLI 驱动：** 把操作 UI 的逻辑封装进 Skill 里，通过 **Chrome DevTools Protocol（CDP）** 点击画面（例如 Settings）、抓取状态并保存 `proof.png`，省去代理每次从头摸索怎么点按钮的 Token。
- **Statechart 技能（`pstack`）：** 从用户角度可视化状态机，让审查者可以直接对照预期转场与视频或截图。
- **三项重型验证工具：**
  - **TLA+（模型检查）：** 检查跨设备通知流程在模型所有可达状态下是否都正确。
  - **Lean（证明辅助工具）：** 对自研虚拟化（virtualization）算法的性质进行数学证明，杜绝画面闪烁与抖动。
  - **Bombadil（属性式 UI 模糊测试）：** 开源工具（`antithesishq/bombadil`），针对声明的不变量对 UI 进行随机压测，已经抓出真实 UI Bug。

<figure class="mfig"><img src="/images/lauren-tan-all-code-is-slop/slide-runtime-verification.avif" alt="官方幻灯片呈现 Feature Map 与通过 CLI 驱动点击 Settings 并输出 proof.png 的运行时验证流程" loading="lazy" decoding="async" /><figcaption><strong>图 11 — 运行时验证实例。</strong>Feature Map 搭配可重用的 CDP CLI 驱动，自动进入 Settings、检查状态并产出 `proof.png`，不再每次重写点击脚本。来源：<em>Lauren Tan / AI Engineer Code Summit 2026</em>。</figcaption></figure>

这也让 Token 花费结构彻底翻转。演讲中引用了 **Cindy Sridharan** 的两篇帖子：**5 月 15 日**时，已合并的 AI PR 藏有细微 Bug，逼得她花数天手动验证修补；到了 **11 月 5 日**追踪回报，建立新的验证流程后，她每天约花 **~70% 的 Token 在验证补丁**、仅 **~20–30% 在撰写代码**。Tan 表示她自己也一样，把验证分散在多阶段管线：上线前（单元测试、形式验证）→ 部署（负载测试）→ 发布（金丝雀发布）→ 发布后（追踪与真实用户监控）。

<figure class="mfig"><img src="/images/lauren-tan-all-code-is-slop/slide-token-spend.avif" alt="引用 Cindy Sridharan 11 月 5 日帖子的官方幻灯片，显示约 70% Token 用于验证补丁、20% 至 30% 用于撰写" loading="lazy" decoding="async" /><figcaption><strong>图 12 — Token 预算反转。</strong>当代码生成变廉价后，成熟工作流会把约 70% 的 Token 投入验证，只用 20–30% 进行编写。来源：<em>Lauren Tan / AI Engineer Code Summit 2026</em>（引用 Cindy Sridharan）。</figcaption></figure>

---

## 8. 「别自动化一条烂回路」与 Grok Bot 外回路

在混乱的项目上直接开启一堆云端代理，只会并行量产更多垃圾。Tan 的建议非常明确：**先把内回路（inner loop）做稳，再自动化外回路（outer loop）**，严格遵守这四步顺序：

1. **先止血（Stop the bleeding first）：** 立刻新增 Lint 规则或编译检查，拦截重复出现的错误。
2. **除杂草（Pull the weeds）：** 删除或重构旧的坏示例，防止代理继续照抄进新 PR。
3. **建验证（Build verification）：** 提供运行时与形式验证工具，让「单一变更的内回路」可靠自证。
4. **最后才扩展（Scale last）：** 内回路稳定后，才接上自动化触发器与并行云端代理。

<figure class="mfig"><img src="/images/lauren-tan-all-code-is-slop/fig-automation-sequence.zh-hans.svg" width="600" height="864" alt="四步骤自动化顺序编辑插图：先止血、除杂草、建验证、最后才扩展" loading="lazy" decoding="async" /><figcaption><strong>图 13 — 别自动化一条烂回路。</strong>并行代理只会放大内回路的既有质量；先补齐静态检查、清理坏示例并完成单次变更验证，最后才接自动化触发器。</figcaption></figure>

当内回路足够坚固后，SpaceXSI 的 **Grok Bot 外回路** 就能安全地自动运转。外部触发信号来自 **X 反馈、Linear 工单、Slack 消息、定时任务、监控警报，或是「切出新版本（cut a release）」**。切版会自动启动一个 **Cursor 项目**，跑起新版本并像真实用户一样进行模糊测试；每抓到一个 Bug 就自动开修补 PR 并**自动合并**——之所以敢这么做，全因每个补丁都必须通过 Dune 边界、静态检查与运行时验证。

<figure class="mfig"><img src="/images/lauren-tan-all-code-is-slop/slide-outer-loop.avif" alt="Grok Bot 外回路官方幻灯片，展示 X、Linear、Slack、定时任务与警报如何汇入共用 Grok Bot 与内回路验证" loading="lazy" decoding="async" /><figcaption><strong>图 14 — Grok Bot 外回路架构。</strong>外部信号与版本发布会触发自动化 Cursor 项目进行模糊测试、开立修复 PR，通过确定性闸门后自动合并。来源：<em>Lauren Tan / AI Engineer Code Summit 2026</em>。</figcaption></figure>

---

## 9. `pstack` 开源插件：可直接检视的 6 个关键技能

Lauren Tan 将自己的工程工作流开源为 **`pstack`**（「poteto stack」）Cursor 插件，位于 [`cursor/plugins/tree/main/pstack`](https://github.com/cursor/plugins/tree/main/pstack)。以下是核心的 `SKILL.md` 索引：

| 技能名称 | 原始 `SKILL.md` 链接 | 用途说明 |
| :--- | :--- | :--- |
| **`poteto-mode`** | [`pstack/skills/poteto-mode/SKILL.md`](https://github.com/cursor/plugins/blob/main/pstack/skills/poteto-mode/SKILL.md) | 主入口捷径，内含 22 套工程实战剧本（playbooks） |
| **`statechart`** | [`pstack/skills/statechart/SKILL.md`](https://github.com/cursor/plugins/blob/main/pstack/skills/statechart/SKILL.md) | 从用户视角可视化状态机，方便对照截图与录影审查 |
| **`no-comments`** | [`pstack/skills/no-comments/SKILL.md`](https://github.com/cursor/plugins/blob/main/pstack/skills/no-comments/SKILL.md) | 强制无注释代码风格，改由清晰命名与 Lint 诊断表达 |
| **`create-verification-skill`** | [`pstack/skills/create-verification-skill/SKILL.md`](https://github.com/cursor/plugins/blob/main/pstack/skills/create-verification-skill/SKILL.md) | 建立可重复使用的运行时验证技能与驱动脚本 |
| **`create-formal-verification-skill`** | [`pstack/skills/create-formal-verification-skill/SKILL.md`](https://github.com/cursor/plugins/blob/main/pstack/skills/create-formal-verification-skill/SKILL.md) | 建立形式验证工作流（模型检查与数学证明） |
| **`principle-encode-lessons-in-structure`** | [`pstack/skills/principle-encode-lessons-in-structure/SKILL.md`](https://github.com/cursor/plugins/blob/main/pstack/skills/principle-encode-lessons-in-structure/SKILL.md) | 核心原则：把重复教训编码成可强制执行的代码结构 |

---

## 10. 专有名词与缩写速查表

为了让第一次接触确定性代理工程与形式方法的读者也能无痛理解，以下用白话与生活类比整理所有关键术语：

| 术语／缩写 | 白话说明与生活类比 |
| :--- | :--- |
| **PR（Pull Request）与自动合并（Auto-merge）** | 合并回主分支前的代码修改提案；自动合并代表只要所有必要检查通过，系统就自动并入。 |
| **回滚率（Revert Rate）** | 合并后因为搞坏东西而被撤销的 PR 比例（注意：后来改用新 PR 修好的 Bug 不会算进这里）。 |
| **Slop（AI 代码垃圾）** | 产出飞快但肥大、劣质、盲目复制粘贴、忽略架构与可维护性的代码。 |
| **SpaceXSI / Grok Bot / Dune** | SpaceXSI 的桌面 AI 客户端（**Grok Bot**），构建于内部具备严格护栏的 Electron 框架 **Dune** 之上。 |
| **Electron（`main` vs. `renderer` 进程）** | 用网页技术打造桌面 App 的框架；`main` 处理重型特权工作，`renderer` 负责画画面。卡住 `renderer` 画面就会明显顿挫。 |
| **`useEffect`（React Hook）** | React 用来与外部系统同步的 API；功能强大但容易在需要微妙判断时引发无穷循环或竞态条件。 |
| **GC（Garbage Collection，垃圾回收）停顿** | 运行时暂停程序以回收闲置内存的瞬间——就像厨房煮一半停下来扫地。183 个定时器反复创建销毁就会触发严重停顿。 |
| **`setTimeout` / `requestAnimationFrame` / `requestIdleCallback`** | 三种 JavaScript／浏览器调度 API，分别用于延迟执行任务、在下一次画面绘制前执行、或在浏览器闲置时执行；过度滥用会造成定时器暴增与 GC 停顿。 |
| **CI / CLI / E2E / DOM** | **CI**（持续集成：每次发 PR 自动执行的检查管线）；**CLI**（命令行界面：代理可直接脚本化的文字工具）；**E2E**（端到端测试：模拟完整用户流程）；**DOM**（文档对象模型：网页与 Electron 画面的结构树）。 |
| **ms / MiB** | **ms**（毫秒，千分之一秒）用于衡量延迟；**MiB**（二进制兆字节，1,024 × 1,024 bytes，略大于十进制 MB）用于衡量内存用量。 |
| **`AGENTS.md` / Rules / Skills / Evals** | 指导代理的 Markdown 说明文件（`AGENTS.md`）、可重用工作流（Skills），以及验证提示词是否真的有效的自动化评测（Evals）。 |
| **AST Codemod（抽象语法树自动重构）** | 看懂代码语法的自动化结构重构，比单纯用正则表达式全局搜索替换安全得多。 |
| **依赖图分析器与 Import 边界检查** | 追踪文件彼此引用关系并拦截禁止跨层导入的工具（例如挡掉 `electron-renderer/` 引用 `electron-main/`）。 |
| **静态分析与 Lint 诊断** | 在程序执行前就完成的自动检查；诊断信息在代码干净时保持安静，只在违规时精准报错并提示修法。 |
| **CDP（Chrome DevTools Protocol）** | 让脚本或代理能操作 Electron/Chromium 应用程序、点击 UI、读取画面并截图的控制接口。 |
| **Feature Map（功能地图）** | 以用户视角绘制的网站／功能地图，对应每条操作路径与应有的验证证据。 |
| **TLA+（模型检查）** | 形式化规格语言，可穷举模型中所有可达状态，确认并发或通知流程不变量不会被破坏。 |
| **Lean / Coq（证明辅助工具）** | 逐行验证算法数学证明的工具（例如证明虚拟化滚动算法不会闪烁）。 |
| **Z3（SMT 求解器）** | 自动检查程序逻辑约束是否存在反例的求解工具（SMT 为可满足性模理论，Satisfiability Modulo Theories）。 |
| **Bombadil（属性式 UI 测试）** | 开源 UI 模糊测试工具（`antithesishq/bombadil`），随机操作画面并断言核心不变量始终成立。 |
| **Statechart（状态图）** | 呈现功能所有用户可见状态与转场的图表，方便将录影或截图与预期设计比对。 |
| **确定性模拟测试（DST）** | 在完全可控且可重现的模拟器里运行复杂系统（FoundationDB、Antithesis 采用），让罕见 Bug 可精准重播。 |
| **封闭／可重现构建（Hermetic Build）** | 与本机环境隔离的构建流程，确保相同输入永远产出完全一致的结果。 |
| **变异测试（Mutation Testing）** | 刻意植入小 Bug 来确认你的测试套件真的抓得到——就像用假烟测烟雾探测器。 |
| **金丝雀发布与真实用户监控（RUM）** | 先把新版本推给极小比例的用户，同时观察真实遥测数据以提早抓出退步。 |
| **内回路（Inner Loop）vs. 外回路（Outer Loop）** | 内回路是「单次修改 → 验证 → 修正」；外回路则是外部触发（发版、工单、警报）自动启动代理去跑内回路。 |
| **`pstack`（「poteto stack」）** | Lauren Tan 开源的 Cursor 插件集合，收录其严谨的工程技能与剧本。 |

---

## 结语

Lauren Tan 的结论一针见血：**「打造一座出色『软件工厂』的秘密，说穿了就是老老实实做软件工程。」** 更强、更快的模型不会取代架构设计、类型系统、Lint 规则或形式验证——它们只会把你把基本功做好后的回报率成倍放大。

<p class="mfig-source-note"><span class="mfig-source-label">全部原始与引用来源</span> <a href="https://ai.engineer/talks/O_zcc6Xl12g-all-code-is-slop-except-mine" target="_blank" rel="noopener noreferrer">All Code Is Slop (Except Mine) — Lauren Tan, SpaceXSI</a> · <a href="https://www.youtube.com/watch?v=O_zcc6Xl12g" target="_blank" rel="noopener noreferrer">All Code Is Slop (Except Mine)</a> · <a href="https://x.com/poteto/status/2130046873268334977" target="_blank" rel="noopener noreferrer">Lauren Tan (@poteto) on X: The 7-layer checklist beyond 'software factory'</a> · <a href="https://github.com/cursor/plugins/tree/main/pstack" target="_blank" rel="noopener noreferrer">cursor/plugins/tree/main/pstack</a> · <a href="https://github.com/cursor/plugins/blob/main/pstack/skills/poteto-mode/SKILL.md" target="_blank" rel="noopener noreferrer">pstack/skills/poteto-mode/SKILL.md</a> · <a href="https://github.com/cursor/plugins/blob/main/pstack/skills/statechart/SKILL.md" target="_blank" rel="noopener noreferrer">pstack/skills/statechart/SKILL.md</a> · <a href="https://github.com/cursor/plugins/blob/main/pstack/skills/no-comments/SKILL.md" target="_blank" rel="noopener noreferrer">pstack/skills/no-comments/SKILL.md</a> · <a href="https://github.com/cursor/plugins/blob/main/pstack/skills/create-verification-skill/SKILL.md" target="_blank" rel="noopener noreferrer">pstack/skills/create-verification-skill/SKILL.md</a> · <a href="https://github.com/cursor/plugins/blob/main/pstack/skills/create-formal-verification-skill/SKILL.md" target="_blank" rel="noopener noreferrer">pstack/skills/create-formal-verification-skill/SKILL.md</a> · <a href="https://github.com/cursor/plugins/blob/main/pstack/skills/principle-encode-lessons-in-structure/SKILL.md" target="_blank" rel="noopener noreferrer">pstack/skills/principle-encode-lessons-in-structure/SKILL.md</a> · <a href="https://github.com/antithesishq/bombadil" target="_blank" rel="noopener noreferrer">antithesishq/bombadil</a> · <a href="https://xiaohu.ai/en/article/lauren-tan-all-code-is-slop/" target="_blank" rel="noopener noreferrer">SpaceXSI's Lauren Tan (poteto): 11,000 PRs a Month, 0.5% Revert Rate, and 7 Layers of Deterministic Engineering</a></p>
