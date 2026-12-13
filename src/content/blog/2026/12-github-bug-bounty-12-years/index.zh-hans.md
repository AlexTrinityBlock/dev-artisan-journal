---
title: "GitHub 漏洞赏金计划 12 周年：创纪录 10 万美元奖金、AI 时代提交量暴增 119% 与 VIP 制度重构"
description: "完整拆解 GitHub Security Bug Bounty 2026 年度回顾：截至 11 月底发放 967,280 美元、HackerOne 累计突破 720 万美元、Wiz 发现 CVE-2026-3854 获 10 万美元破纪录奖金，以及应对 AI 低质量报告与 7 月 VIP 制度重构。"
pubDate: 2026-12-13T13:18:00+01:00
category: "Security"
tags: ["GitHub", "Bug Bounty", "Vulnerability Disclosure", "CVE-2026-3854", "Wiz", "HackerOne", "Security Research", "AI Security"]
keywords: ["GitHub Security Bug Bounty", "12 years of the GitHub Security Bug Bounty program", "CVE-2026-3854", "Wiz 100000 bounty", "GitHub bug bounty 967280", "HackerOne 7.2 million", "GitHub VIP bug bounty program", "AI slop bug bounty triage", "bounty.github.com scope", "DEF CON 34 Glass Firewall 2026"]
featured: false
author: "Alex.Hsiao"
readTime: "阅读时间约 7 分钟"
cardImage: ./cover.webp
cardImageAlt: "GitHub 漏洞赏金计划 12 周年专题封面，呈现 10 万美元破纪录奖金、4,100 余件提交量与 2026 年 VIP 制度重构"
---

# GitHub 漏洞赏金计划 12 周年：创纪录 10 万美元奖金、AI 时代提交量暴增 119% 与 VIP 制度重构

自 **2014 年**启动以来，**GitHub Security Bug Bounty**（GitHub 安全漏洞赏金计划）在 **2026 年**迎来第 12 周年。这一年堪称计划历史上最关键的转折点：不仅发出史上最高单笔 **\$100,000**（10 万美元）奖金、在 AI 辅助研究普及下迎来同比 **+119%** 的提交潮，更在年中正式重构计划架构，全面强化以高质量研究人员为核心的 **VIP**（受邀制私人项目）机制。从 2026 年 1 月 1 日至 11 月 30 日，GitHub 已发放 **\$967,280** 奖金（提前超越 2025 全年的 **\$756,278**），并通过第三方漏洞赏金与协调披露平台 **HackerOne** 自 2016 年起累计突破 **\$7.2 million**（720 万美元）的总奖励。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCE</span> <a href="https://blog.github.com/security/2026-12-10-12-years-of-the-github-security-bug-bounty-program/" target="_blank" rel="noopener noreferrer">12 years of the GitHub Security Bug Bounty program</a>（Shilpa Kumari, <code>@shilpakum</code>，GitHub Security Blog，2026 年 12 月 9 日）· <a href="https://bounty.github.com/" target="_blank" rel="noopener noreferrer">GitHub Security Bug Bounty (bounty.github.com)</a></p>

<figure class="mfig">
  <img src="/images/github-bug-bounty-12-years/bounty-hero.avif" alt="GitHub 安全漏洞赏金计划 12 周年官方里程碑视觉图" loading="lazy" />
  <figcaption>图 1 — GitHub Security Bug Bounty 12 周年年度回顾，涵盖 2026 年奖金统计、AI 时代报告质量规范与 VIP 制度重构。来源：<a href="https://blog.github.com/security/2026-12-10-12-years-of-the-github-security-bug-bounty-program/" target="_blank" rel="noopener noreferrer">12 years of the GitHub Security Bug Bounty program</a>。</figcaption>
</figure>

---

## 1. 通俗术语速查：漏洞赏金与披露机制核心概念

无论你是系统工程师、安全从业者还是刚入门的研究者，以下先将 GitHub 2026 年度报告中的关键行业术语一次理清：

| 术语／缩写 | 通俗解释与在计划中的意义 |
| :--- | :--- |
| **Bug Bounty（漏洞赏金计划）** | 企业公开设立的奖励机制，邀请外部安全研究人员在攻击者利用漏洞前，先行找出并报告软件弱点以换取奖金。 |
| **CVD（Coordinated Vulnerability Disclosure，协调漏洞披露）** | 一套标准化的私密报告流程：研究人员先将漏洞私下通报给厂商，待验证与修复完成后才对外公开，避免用户暴露在**零日攻击**（Zero-day attacks，指修复补丁尚未发布前即遭恶意利用的攻击）风险中。 |
| **Triage（分流与初审）** | 安全团队收到报告后的第一线审查程序，负责验证漏洞是否可复现、是否在奖励范围内、是否具备真实危害，并过滤重复或误报案件。 |
| **Scope 与 Out-of-Scope（奖励范围内／外）** | **In-Scope** 明确定义哪些域名、产品与漏洞类型符合奖金资格（详见 `bounty.github.com`）；**Out-of-Scope** 则是排除在外的目标或纯理论性问题。 |
| **RCE（Remote Code Execution，远程代码执行）** | 危害等级最高的漏洞类型之一，代表攻击者可通过网络在远程服务器上执行任意指令。 |
| **CVE（Common Vulnerabilities and Exposures，通用漏洞披露编号）** | 赋予已确认安全漏洞的全球标准化公开编号（例如 `CVE-2026-3854`），方便跨厂商追踪与修复。 |
| **VIP / Private Engagements（VIP 受邀制私人项目）** | 仅限受邀的信任研究人员参与的私人测试计划，提供未公开新功能的抢先测试权限、较小竞争压力、与工程师直接沟通渠道及更高奖金档位。 |
| **AI Slop / 低信噪比 AI 生成报告** | 由 **LLM**（大语言模型）大量产出、未经实测验证、纯属理论推演甚至幻觉拼凑的无效漏洞报告，会严重消耗团队的 Triage 审查精力。 |
| **CTF 与 Swag** | **CTF**（**Capture The Flag**，夺旗赛）是动手解题找出隐藏旗帜的安全实战竞赛；**Swag** 则是赠送给社区贡献者的官方纪念周边（如连帽衫、贴纸、硬件套件）。 |

---

## 2. 2026 关键数据：奖金与提交量双双创高

根据 GitHub 统计（**2026 年 1 月 1 日至 11 月 30 日**），无论是奖金投入还是外部研究人员的参与热度都出现大幅跃升：

| 指标项目 | 2025 年基准 | 2026 年（1 月 1 日 – 11 月 30 日） | 增长幅度与里程碑 |
| :--- | :--- | :--- | :--- |
| **年度发放总奖金** | \$756,278（全年） | **\$967,280**（前 11 个月） | 已增长 **+27.9%**，尚未计入 12 月 |
| **HackerOne 累计总奖金** | — | **\$7.2 million+** | 自 2016 年起通过 HackerOne 发放的历史总额 |
| **总提交件数（公开 + VIP）** | 约 1,870+ 件（全年） | **4,100+ 件** | 同比增长 **+119%**（超过 2025 全年的两倍） |
| **单一漏洞最高奖金纪录** | \$75,000（2023 年创下） | **\$100,000** | 增长 **+33.3%**，刷新 12 年历史新高 |

<figure class="mfig">
  <img src="/images/github-bug-bounty-12-years/bounty-growth-chart.avif" alt="2025 与 2026 年 GitHub 安全漏洞赏金计划奖金与提交量对比图表" loading="lazy" />
  <figcaption>图 2 — 2026 年对比 2025 年计划数据：截至 11 月 30 日发出 $967,280（超越 2025 全年 $756,278）、超过 4,100 件提交（+119%）以及单笔最高 $100,000 纪录。来源：<a href="https://blog.github.com/security/2026-12-10-12-years-of-the-github-security-bug-bounty-program/" target="_blank" rel="noopener noreferrer">12 years of the GitHub Security Bug Bounty program</a>。</figcaption>
</figure>

---

## 3. 破纪录 10 万美元奖金：`git push` 管线严重漏洞 `CVE-2026-3854`

GitHub 上一次单笔最高奖金纪录是在 **2023 年**创下的 **\$75,000**。到了 **2026 年 3 月 4 日**，来自云安全公司 **Wiz** 的研究团队报告了一个位于 `git push`（将本地代码提交推送至远程仓库的操作）处理管线中的严重 **RCE**（远程代码执行）漏洞，影响范围涵盖 `github.com`、**GitHub Enterprise Cloud** 以及 **GitHub Enterprise Server**。

GitHub 团队在这次事件展现了极高效率的协调披露与应急响应节奏：

1. **两小时内完成验证与修复**：收到 Wiz 报告后不到 **2 小时**，安全与工程团队便完成漏洞路径验证，并将修复补丁部署至 `github.com`。
2. **取证调查确认零利用**：同步启动的安全取证调查确认，在修复前并未出现任何真实世界的恶意利用记录。
3. **公开编号与创纪录奖励**：该漏洞正式获配编号 **`CVE-2026-3854`**，并在专文《Securing the git push pipeline: Responding to a critical remote code execution vulnerability》完整说明；GitHub 最终颁发 **\$100,000** 给 Wiz 团队，写下计划 12 年来最高单笔奖金纪录。

---

## 4. 抬高 AI 时代报告质量门槛，并全面重构 VIP 机制

提交量暴增 **+119%** 至 **4,100+ 件**，也反映出整个安全行业正面临的新挑战。AI 工具确实能帮助优秀研究者更快阅读大型代码库、深入复杂功能；但同时也催生大量未经验证、纯属假设，甚至由 LLM 直接产出却不理解底层机制的低质量报告，每一件都在消耗安全团队宝贵的 Triage 审查精力。

为此，GitHub 在 2026 年中接连推出两项重大政策调整：

- **2026 年 5 月——确立质量标准与共同责任**：发布《Raising the bar: Quality, shared responsibility, and the future of GitHub's bug bounty program》，明确指出任何工具都能使用，但研究人员必须**亲自验证发现并证明真实的安全影响力**（可复现的实际危害），同时厘清低风险问题的评估与责任边界。
- **2026 年 7 月——计划重构与 VIP 新奖金表**：发布《Next chapter: Restructuring GitHub's bug bounty program》，将计划重心全面转向 **VIP 项目**，推出全新奖金档位表，为持续产出深度、高影响力研究的人员提供更高报酬，并承诺更快的响应速度、更清晰的严重性判定说明，以及与 GitHub 团队更直接的技术交流。

<figure class="mfig">
  <img src="/images/github-bug-bounty-12-years/program-restructure-flow.avif" alt="GitHub 2026 年漏洞赏金计划演进流程：从五月质量门槛、七月 VIP 重构到私人预先测试与清晰范围定义" loading="lazy" />
  <figcaption>图 3 — GitHub 2026 年计划演进架构：5 月质量门槛公告、7 月 VIP 制度与奖金表重构、新功能上线前私人测试，以及 <code>bounty.github.com</code> 更明确的范围定义。来源：<a href="https://blog.github.com/security/2026-12-10-12-years-of-the-github-security-bug-bounty-program/" target="_blank" rel="noopener noreferrer">12 years of the GitHub Security Bug Bounty program</a>。</figcaption>
</figure>

### 公开赏金计划 vs. VIP 私人项目对比

| 比较维度 | 公开漏洞赏金计划（Public Program） | VIP 私人项目（VIP Private Engagements） |
| :--- | :--- | :--- |
| **参与资格** | 面向全球所有安全研究人员开放 | 采用邀请制，授予长期稳定提供高影响力报告的研究者 |
| **测试目标** | `bounty.github.com` 公告之已上线资产 | **即将推出或尚未全面公开的新功能** |
| **竞争程度** | 高（2026 年累计逾 4,100 件提交） | 范围聚焦、参与人数精简，竞争压力显著较低 |
| **工程团队互动** | 标准 Triage 审查与严重度说明 | 与 GitHub 安全团队及该功能开发工程师直接对话 |
| **奖励机制** | 公开标准奖金表 | **加码奖励**与 2026 年 7 月升级版 VIP 奖金表 |

同时，GitHub 也全面翻新 **`bounty.github.com`** 的 **In-Scope / Out-of-Scope** 说明，让研究人员能更精准地将时间投入真正重要的目标。

---

## 5. 社区活动、DEF CON 34、Glass Firewall 与研究者专访

除了奖金与制度改革，GitHub 在 2026 年也积极走入线下社区，深化与黑客社区的联结：

- **DEF CON 34（拉斯维加斯，全球规模最大的年度安全大会之一）**：GitHub 在 **Meow Wolf** 举办首场官方研究人员感谢之夜，约 **40 位研究人员与 Hubbers（GitHub 员工）**齐聚交流。GitHub 团队成员 **`@plutonianfern`** 亦受邀参与 DEF CON 34 Bug Bounty Village 圆桌《The Future of Bug Bounty: Program Manager Perspective》，探讨 AI 对提交量、LLM 生成报告以及新兴 AI 资产纳入赏金范围的长远影响。
- **Glass Firewall 2026（纽约）**：GitHub 与业界伙伴共同支持这场专为女性及多元性别群体打造的安全实战活动，在现场主导了 **AI 辅助黑客实战课程**与结合焊接、**Raspberry Pi**（信用卡大小的单板计算机）及 **硬件 CTF** 的工作坊。
- **网络安全意识月（2026 年 10 月）**：GitHub 专访了两位 VIP 研究人员——**`@vaib25vicky`**（《How one bug bounty researcher chooses the features they investigate》）与 **`@r31n`**（《How bug bounty sharpens one researcher's security skills》），公开他们挑选测试功能的方法论与 AI 辅助研究心法。
- **官方周边商店更新**：GitHub 亦同步更新了 **Bug Bounty Swag Store**，推出多款全新纪念品。

---

## 6. 给安全研究人员与安全团队的启示

1. **AI 是加速器，但无法取代“可复现的证明”**：当总提交量翻倍（+119%）时，未经验证的 LLM 报告反而成了最大噪声来源。具备清晰复现步骤与实际安全影响的报告，才是取得优先审查与 VIP 邀请的捷径。
2. **上线前 VIP 私人测试是最高效的防线**：让顶尖研究人员在功能全面发布前先检视攻击面，不仅能让开发工程师直接理解攻击者思维，也能把重大漏洞挡在公开上线之前。
3. **深度基础设施研究依然掌握最高回报**：Wiz 凭借 `CVE-2026-3854` 拿下 **\$100,000**、GitHub 在两小时内完成线上修复，再次证明针对核心管线（如 `git push`）的深度研究与高信任协调披露，仍是漏洞赏金生态系中最具价值的存在。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://blog.github.com/security/2026-12-10-12-years-of-the-github-security-bug-bounty-program/" target="_blank" rel="noopener noreferrer">12 years of the GitHub Security Bug Bounty program</a> · <a href="https://bounty.github.com/" target="_blank" rel="noopener noreferrer">GitHub Security Bug Bounty (bounty.github.com)</a></p>
