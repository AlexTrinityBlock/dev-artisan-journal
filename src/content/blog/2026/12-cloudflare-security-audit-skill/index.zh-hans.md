---
title: "从 450 行 Skill 到 128 库漏洞扫描 Harness：拆解 Cloudflare security-audit-skill 与双模型对抗架构"
description: "深入解析 Cloudflare 开源的 security-audit-skill（单元审查、六阶段深审、Diff 闸门）如何演进为 VDH + VVS 双阶段漏洞挖掘 Harness，在 145 个代码库中将 20,799 条候选收敛为 7,245 条高可信漏洞。"
pubDate: 2026-12-11T06:28:08+01:00
category: "安全工程与 Agent 系统"
tags: ["cloudflare", "security-audit", "agent-skills", "vulnerability-harness", "ai-agents", "appsec"]
keywords: ["Cloudflare security-audit-skill", "Agent Skills", "漏洞验证 Harness", "VDH VVS 流水线", "自动化 AppSec", "AI 安全", "DevSecOps", "Agentic AI", "安全架构师", "AI 工程师"]
featured: false
author: "Alex Trinity"
readTime: "13 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "包含 Cloudflare 标志与漏洞挖掘 Harness 等距插画的编辑封面图"
---

几乎所有工程团队都试过把代码库丢给编程 Agent，然后敲下一句：“帮我审计这个项目的安全漏洞。”结果通常高度一致：Agent 在前几个文件里兴致勃勃地列出几条“缺少输入校验”的泛泛之谈，随着上下文窗口被源码迅速填满，它开始遗漏核心鉴权链路、跳过跨文件数据流，甚至为了交差而编造出无法复现的“理论漏洞”。问题不在于模型不够聪明，而在于**单次无约束会话根本无法承担系统性的安全审计工作**。

<p class="mfig-source-note"><strong>原始一手来源：</strong>本文技术拆解基于 Cloudflare 开源项目 <a href="https://github.com/cloudflare/security-audit-skill">cloudflare/security-audit-skill</a>（核心指令文件 <a href="https://github.com/cloudflare/security-audit-skill/blob/main/skills/security-audit/SKILL.md">skills/security-audit/SKILL.md</a>）以及 Cloudflare 安全团队于 2026 年 6 月 18 日发布的工程长文 <a href="https://blog.cloudflare.com/build-your-own-vulnerability-harness/">Build your own vulnerability harness</a>。</p>

2026 年 6 月，Cloudflare 做了一件罕见而务实的事：他们不仅开源了用于单库日常审计的 `cloudflare/security-audit-skill`（核心 `SKILL.md` 仅约 450 行），还毫无保留地公开了内部耗时 6 周建成的舰队级漏洞挖掘系统——一套在 145 个代码库中将 20,799 条原始候选收敛为 7,245 条高可信漏洞的双阶段 Harness 架构。把这两部分对照着读，你就能看清“给 Agent 写好一份 Skill”和“打造生产级自动化安全流水线”之间真正的工程边界在哪里。

<figure class="mfig-frame"><img src="/images/cloudflare-security-audit/official-cf-blog-card.avif" alt="Cloudflare 官方博客 Build your own vulnerability harness 文章卡片" width="1200" height="628" loading="eager" /><figcaption>FIG 01 // Cloudflare 官方博客「Build your own vulnerability harness」发布封面（2026 年 6 月 18 日，作者：Dan Jones、Alexandra Godoi、Grant Bourzikas）。</figcaption></figure>

---

## 一、为什么“让 Agent 审计漏洞”总是失败？

在探讨 Cloudflare 的具体实现之前，必须先厘清传统单会话审计失败的三个结构性根因：

1. **注意力随上下文膨胀而坍塌**：当代码库超过数千行时，Agent 读完依赖配置和入口路由，上下文就已经接近饱和。模型在长上下文中段会出现明显的注意力衰减，导致它只“盯着”最近读过的几个文件找表面问题，而彻底漏掉深层状态机或跨模块信任边界。
2. **缺乏覆盖率约束与确定性检查**：没有外部台账约束时，Agent 倾向于挑自己最熟悉的文件看，声称“已完成全面审计”，却没有任何机制证明它真的覆盖了所有高风险单元。
3. **确认偏误与不可复现的噪音**：在没有独立验证器（Validator）和未改动代码 PoC 约束的情况下，模型很容易把“看起来有点危险”的代码片段当成高危漏洞上报，甚至在尝试验证时顺手修改了源码，导致安全团队花在甄别误报上的时间远超修复本身。

Cloudflare 的解法非常清晰：**用确定性脚本管住流程、边界与校验，把 LLM 的推理能力精准限制在“单个可控单元的语义理解与攻击面推演”上**。这一思想首先体现在开源的 `security-audit-skill` 中。

---

## 二、450 行开源核心：`cloudflare/security-audit-skill` 深度拆解

`cloudflare/security-audit-skill` 是一个面向 Claude Code、Cursor 等 Coding Agent 的标准化 Skill。它没有引入任何繁重的第三方运行时依赖，而是依靠约 450 行的 `SKILL.md` 编排指令、7 个零依赖 Node.js（`>=18`）脚本以及 11 份攻击类别参考文档，把单库审计变成了一套可重复、可门禁的工程流程。

### 1. 四种运行模式：覆盖从建模到 CI 门禁的全周期

Skill 根据使用场景严格划分了四种运行模式，避免“每次都全盘重扫”的算力浪费：

| 运行模式 | 触发场景与核心目标 | 关键机制与产出 |
| :--- | :--- | :--- |
| **Guidance** | 针对特定功能、PR 设计或模块进行快速安全咨询 | 结合威胁模型与攻击类别文档给出针对性排查建议 |
| **Full Audit** | 全库深度审计（包含 **Unit Review** 与 **Six-Phase Audit** 两条路径） | 默认启用 **Unit Review**（静态分单元并行审查）；需要沙盒动态验证与 PoC 时切换至 **Six-Phase Audit** |
| **Diff Review** | 作为 CI/PR 合并前的自动化安全闸门 | 仅审计变更范围及其影响面，强制从 `base` 分支读取威胁模型 |
| **Threat Model Draft** | 新项目初始化或架构演进时建立安全基线 | 生成或更新仓库根目录下的 `THREAT-MODEL.md` |

在 **Full Audit** 中，**Unit Review**（默认）与 **Six-Phase Audit** 的分工尤为关键：前者通过静态切分把大仓库拆解成彼此独立、上下文可控的审计单元（Unit），适合高频、低成本的全库排查；后者则会在受控沙盒中执行六阶段深审，要求对候选漏洞构造可运行的验证证据。

而在 **Diff Review** 模式下，Cloudflare 埋下了一个极具实战经验的防线：**CI 闸门脚本强制从 `base` 分支读取 `THREAT-MODEL.md`，而不是从当前 PR 分支读取**。原因很简单——如果允许 PR 分支自带威胁模型，一个存在安全隐患（甚至恶意）的提交就可以顺手修改 `THREAT-MODEL.md`，把原本属于高危信任边界的模块标记为“无需审计”或“非核心资产”，从而让 Diff 审查自行失效。

### 2. 零依赖 Node.js 脚本与确定性台账

为了让 Agent 无法“偷懒”或“编造覆盖率”，`security-audit-skill` 把所有结构化规划、状态合并与格式校验全部下沉到零依赖的 Node.js（`>=18`）脚本中：

- **`advise.cjs`**：根据当前代码库特征、语言栈与威胁模型，为 Agent 推荐最匹配的审计策略与攻击类别清单。
- **`plan-units.cjs`**：解析仓库目录与文件体量，将代码库切分为多个规模受控的审计单元，确保单个单元不会撑爆 Agent 的上下文窗口。
- **`merge-units.cjs`**：将各个审计单元的独立发现合并为统一的中间报告，消除跨单元重复记录。
- **`cross-unit.cjs`**：专门负责跨单元的数据流与信任边界串联，弥补“单单元视角”看不到跨文件调用链的短板。
- **`gate.cjs`**：Diff Review 阶段的核心门禁控制器，执行阻断策略判断与基准分支威胁模型比对。
- **`validate-findings.cjs`**：对每条输出漏洞进行确定性 Schema 校验（如文件路径、行号范围、攻击前提、影响等级与复现步骤完整性），格式不达标直接打回。
- **`validate-coverage-ledger.cjs`**：校验**覆盖率台账（Coverage Ledger）**——Agent 必须明确记录每个计划单元的审计状态（已审、跳过及原因），未经台账核销，流程无法宣告结束。

### 3. 11 份攻击类别文档、隔离沙盒与重复执行账本

除了编排脚本，Skill 还内置了 **11 份攻击类别参考文档**，把常见漏洞模式（如注入、认证与会话绕过、权限提升/越权、SSRF、不安全反序列化、密码学误用、竞态条件、路径遍历、原型链污染、资源耗尽及不安全配置等）沉淀为结构化的检查清单，防止 Agent 仅凭模糊记忆“自由发挥”。

在运行安全上，Skill 采取了两层隔离措施：
- **离线环境变量隔离**：执行审计脚本与子任务时剥离敏感环境变量与外网凭据，防止被审计仓库中的恶意代码片段（如 Prompt Injection 或构建脚本）诱导 Agent 泄露宿主机密钥。
- **`agents/<id>/scratch/` 写入隔离**：每个审计子单元或 Agent 实例的临时分析产物、PoC 草稿与中间笔记全部严格限定在各自独立的 `agents/<id>/scratch/` 目录中，彻底避免并发审查时互相覆盖或污染被审计源码。

从成本与收益看，引入确定性脚本后，单次 Full Audit 虽然增加了规划（`plan-units.cjs`）和台账校验（`validate-coverage-ledger.cjs`）的步骤开销，但却**消除了无意义的重复执行成本**——在过去，团队往往需要反复跑两三遍纯 Prompt 审计才能勉强凑齐核心模块；而现在，Unit Review 跑一遍即可拿到可验证的覆盖率台账，Diff Review 则把日常增量审查压缩到只针对变更扩散面，让安全审计真正具备了“可预算、可复现”的工程属性。

---

## 三、撞上三道工程高墙：从单库 Skill 演进为 128 库舰队级 Harness

单库 Skill 在日常开发与 PR 审查中表现出色，但当 Cloudflare 安全团队试图把这套思路推广到全公司规模——跨越 **Rust、Go、C、Lua、TypeScript、Python** 等多语言栈、覆盖 **128 到 145 个核心代码库**时，单会话 Skill 迅速撞上了三道无法绕过的工程高墙。团队用了 **6 周时间**，在此基础上重构出了一套全自动舰队级漏洞挖掘 Harness。

<figure class="mfig-frame"><img src="/images/cloudflare-security-audit/fig01-skill-to-harness-bridge.zh-hans.svg" alt="展示 cloudflare/security-audit-skill 如何跨越三道工程高墙演进为舰队级漏洞扫描 Harness 的架构图" width="960" height="480" loading="lazy" /><figcaption>FIG 02 // 从单一会话的 Coding-Agent Skill（4 种运行模式与零依赖 Node.js 验证器）跨越上下文、持久化与跨库追踪三道高墙，扩展至 128 个代码库的舰队级 Harness。</figcaption></figure>

这三道高墙及其工程破局点分别是：

1. **高墙一：上下文上限（Context Ceiling `<25%`）**
   在实际压测中，Cloudflare 发现模型性能并不是到 100% 上下文才突然崩溃，而是在填充度超过 **25%** 左右就开始出现推理质量滑坡与规则遵循退化。因此，Harness 强制规定**任何子任务的单次上下文占用必须压在 `<25%` 以内**，一旦任务需要跨越多层调用栈，必须通过“微分支（micro-forks）”或状态外置来换取全新的干净上下文。
2. **高墙二：持久化与流式异常容错（SQLite State & `200 OK` Rate-Limit）**
   扫描上百个仓库动辄持续数小时甚至跨天，单靠内存会话一旦中断就前功尽弃。Harness 引入了 **SQLite** 作为中枢状态机，以 **`(run_id, repo, stage)`** 为联合主键精确持久化每个仓库在每个阶段的执行状态与产物。更有意思的是，他们在实战中踩到了一个极具隐蔽性的 API 坑：某些大模型网关在触发限流时，HTTP 状态码依然返回 **`200 OK`**，却在流式响应体（SSE/Stream）内部吐出限流错误文本。如果只看 HTTP 状态码就会把残缺输出当成“已完成”，因此 Harness 专门在持久层加入了流式内容解析与限流文本识别，触发退避重试而不破坏状态机一致性。
3. **高墙三：跨库符号索引与依赖图（Cross-Repo Symbol Index & Dependency Graph）**
   微服务与基础设施代码库之间存在大量跨仓库 RPC、共享 SDK 与底层 C/Rust 绑定。单库 Skill 只能在当前仓库边界处“盲人摸象”，而舰队级 Harness 在前置阶段就会构建**全局跨库符号索引与依赖关系图**，使挖掘阶段的 Agent 能够沿着真实调用链穿透仓库边界，识别“上游未校验、下游直接信任”的复合型漏洞。

---

## 四、双阶段异构对抗架构：VDH（8 阶段）+ VVS（3 阶段）

为了彻底解决“自己审自己、自己骗自己”的确认偏误问题，Cloudflare 没有把所有步骤塞进同一个模型循环，而是拆成了 **Stage 1：VDH（Vulnerability Discovery Harness）** 与 **Stage 2：VVS（Vulnerability Verification & Synthesis）** 两大阶段，并刻意让两个阶段运行在**不同的异构模型（模型 A vs 模型 B）**之上，形成真正的对抗式交叉验证。

<figure class="mfig-frame"><img src="/images/cloudflare-security-audit/fig02-vdh-vvs-loop.zh-hans.svg" alt="VDH 与 VVS 双阶段异构模型对抗交叉验证架构图" width="960" height="500" loading="lazy" /><figcaption>FIG 03 // Cloudflare 双阶段架构：Stage 1（VDH，模型 A）执行 8 阶段持续挖掘循环；Stage 2（VVS，模型 B）使用不同模型独立去重、通过 MCP 结合生产环境判定，并由人工审核 PR 合并。</figcaption></figure>

### Stage 1：VDH（8 阶段持续挖掘循环，模型 A）

VDH 负责高吞吐、深覆盖的漏洞发现与初步证伪，其内部由 8 个紧密咬合的阶段构成：

1. **Recon（侦察与动态威胁建模）**
   Harness 启动 **3 路并行侦察 Agent**，从入口暴露面、鉴权边界与外部依赖三个视角同时测绘仓库，并生成**动态威胁模型（Dynamic Threat Modeling）**。仅这一项改进就立竿见影：**后续候选漏洞的拒绝率从 `40%` 骤降至 `11%`，高可信度漏洞的占比则从 `35%` 跃升至 `58%`**。
2. **Hunt（沙盒深挖与 Wishlist 工具合成）**
   挖掘阶段运行在基于 Linux **`unshare`** 构建的强隔离沙盒中（剥离网络与宿主机命名空间）。为了维持上下文 `<25%` 的铁律，VDH 会以约 **`~9%`** 的比例触发 **micro-forks**——当某个分支需要深入追踪复杂路径时，主上下文保持干净，派生微分支专职探底并只带回结论。
   在 Hunt 阶段，Cloudflare 观察到了一个非常反直觉的数据：**Agent 通过自定义工具请求机制（Wishlist 工具）自行编写专用分析脚本高达 `25,472` 次，而调用预设 `Semgrep` 规则的次数却是 `0` 次**。原因在于面对真实生产代码的复杂框架与自定义封装，通用 SAST 规则几乎总是在隔靴搔痒；当 Agent 拥有按需编写一次性 AST/正则/数据流探测脚本的自由度时，它的挖掘效率远超静态规则库。
3. **Validate（确定性检查 + 独立对抗 Validator）**
   每条候选漏洞都必须过两道关：先由确定性脚本校验格式与路径真实性，再交给一个**独立的对抗式 Validator Agent** 尝试证伪。Validator 必须满足一条硬性约束：**在不改动任何被测源码的前提下编写并运行可复现 PoC**，同时系统会自动执行 **`git diff` 校验**——如果发现源码目录存在任何未授权改动，该 PoC 直接作废。这彻底堵死了 Agent “为了证明漏洞能触发而偷偷改掉校验逻辑”的作弊路径。
4. **Gapfill / Dedup / Trace / Feedback 与 Report（闭环补盲）**
   - **Gapfill**：针对此前“浅层 0 发现”的模块重新评估风险权重并重排优先级，防止复杂模块被草草放过；
   - **Dedup**：在单轮与单库粒度合并同源路径问题；
   - **Trace**：依托全局符号索引，向跨库调用链上下游延伸验证；
   - **Feedback & Report**：将本轮误报模式反馈至下一轮提示词与威胁模型，并输出结构化候选报告送入 Stage 2。

### Stage 2：VVS（3 阶段异构验证与修复合成，模型 B）

进入 VVS 阶段后，执行引擎切换为与模型 A 不同的**模型 B**，专门从“生产真实性”与“可修复性”角度对 VDH 的产出进行冷酷筛查：

1. **倒排索引去重（Inverted-Index Deduplication）**
   面对来自上百个仓库的 **13,841 条**汇入发现，如果让 LLM 做两两比对，计算复杂度将达到 $O(N^2)$，不仅耗时而且极易超时。VVS 先通过文件路径、符号名、CWE 类别与调用栈特征构建**倒排索引**，将比对范围缩小到局部邻域后再做语义归并。
2. **MCP 生产环境判定（MCP Production Context）**
   很多漏洞在源码层面“看起来完全成立”，但在实际生产环境中可能被 WAF 规则、内部网关鉴权、特定部署开关或已经排期的重构所缓解。VVS 通过 **MCP（Model Context Protocol）** 接入了企业内部 **wiki、Jira、git 历史、deploy 部署配置与线上 config**，让模型 B 像资深安全工程师一样去核对：“这个接口真的暴露在公网吗？这个配置项在生产集群里开启了吗？”从而精准剔除纸面漏洞。
3. **Fixer（`fail → pass` 回归闸门 + Human-in-the-Loop）**
   对于确认成立的漏洞，Fixer 会自动生成修复补丁，并强制通过 **`fail → pass` 回归闸门**：修复前运行 PoC 必须稳定复现漏洞（fail），打上补丁后同一 PoC 必须被成功拦截（pass）且原有单元测试全部通过。即便通过了全部自动化闸门，Cloudflare 依然保留了最后一道 **Human-in-the-Loop（人工审核）合并闸门**——所有 PR 最终由人类工程师审阅并点击合并。

---

## 五、实战漏斗数据与“北极星”3 万行代码基准测试

这套双阶段 Harness 并不是实验室玩具。Cloudflare 公布了其在 **145 个代码库**上的全量累积过滤漏斗数据：

<figure class="mfig-frame"><img src="/images/cloudflare-security-audit/official-cf-sankey-funnel.avif" alt="Cloudflare 官方 Sankey 漏洞过滤漏斗图，显示 20,799 条原始候选收敛至 7,245 条交付团队的漏洞" width="1400" height="1001" loading="lazy" /><figcaption>FIG 04 // Cloudflare 官方累积过滤漏斗：VDH 产出 20,799 条候选 → 12,057 条通过验证 → VVS 汇入 13,841 条 → 7,245 条分派给团队（41 Critical、777 High、6,427 Medium/Low）。来源：Cloudflare Blog。</figcaption></figure>

从 Sankey 漏斗图可以清晰看到每一层闸门的价值：
- **VDH 原始产出**：`20,799` 条候选漏洞
- **VDH 初阶验证通过**：`12,057` 条（近 42% 的早期噪音在阶段内即被 Validator 与确定性检查拦截）
- **VVS 汇入总量**：`13,841` 条（含跨库追踪与补充轮次）
- **最终分派给工程团队**：`7,245` 条高可信漏洞，其中包括 **`41` 条 Critical（严重）**、**`777` 条 High（高危）** 以及 **`6,427` 条 Medium/Low（中低危）**。

为了量化单项目的端到端提效幅度，Cloudflare 还构建了一个 **3 万行代码（30k LoC）的“北极星（North Star）”基准测试**：

| 阶段 / 指标 | North Star 基准实测（3 万行代码） | 传统人工安全审计对比 |
| :--- | :--- | :--- |
| **初筛挖掘** | **3–4 小时**产出约 **`~100` 条**候选发现 | 通常需要安全工程师数天熟悉业务与代码 |
| **深度压缩与验证** | 再花 **3 小时**去重、证伪并压缩至 **`80` 条**有效问题 | 人工逐条排查 PoC 往往耗时数周 |
| **单条修复生成** | 每条漏洞修复平均耗时 **`5` 分钟** | 人工定位上下文并编写回归测试耗时数小时 |
| **端到端 PR 交付** | 合计约 **`14` 小时**交付完整修复 PR | **10 条高危通常需 5 天上线；70 条潜在中低危往往拖延 15–20 天才能发布** |

把 **5 天 + 15–20 天** 的长周期压缩到 **14 小时**交付可审查的 PR，这正是 Harness 工程化带来的代差。

---

## 六、给工程团队的实战启示：今天该如何落地？

读完 Cloudflare 的开源实现与内部架构，工程团队不需要盲目照搬一套 128 库舰队系统，而是应该按所处阶段做精确取舍：

1. **中小团队与单库日常防护：直接落地 `cloudflare/security-audit-skill`**
   把 `skills/security-audit/` 接入团队的 Coding Agent 工作流。优先用 **Threat Model Draft** 为核心服务建立 `THREAT-MODEL.md`，在 CI 中开启 **Diff Review**（务必保持从 `base` 分支读取威胁模型的规则），并在重大版本发布前跑一次 **Unit Review** 或 **Six-Phase Audit**，用零依赖脚本把覆盖率台账管起来。
2. **多库平台与专职 AppSec 团队：沿三道高墙自建 Harness**
   当你开始面对几十上百个异构语言仓库时，不要指望靠“写得更长的 Prompt”解决问题。请直接把精力投入到**外部状态机（SQLite 持久化与流式限流容错）**、**上下文预算控制（`<25%` + micro-forks）**、**未改动源码的 PoC + `git diff` 约束**，以及**异构模型 + MCP 生产上下文交叉验证**上。

AI 时代的安全工程，正在从“写更好的静态规则”转向“设计更严密的对抗验证 Harness”。Cloudflare 交出的这份 450 行开源 Skill 与双阶段架构蓝图，已经把这条路的起点和终点都标清楚了。

<p class="mfig-source-note"><strong>参考与延展阅读：</strong><br />• 开源仓库：<a href="https://github.com/cloudflare/security-audit-skill">cloudflare/security-audit-skill</a><br />• 核心 Skill 定义：<a href="https://github.com/cloudflare/security-audit-skill/blob/main/skills/security-audit/SKILL.md">skills/security-audit/SKILL.md</a><br />• 官方工程长文：<a href="https://blog.cloudflare.com/build-your-own-vulnerability-harness/">Build your own vulnerability harness</a></p>
