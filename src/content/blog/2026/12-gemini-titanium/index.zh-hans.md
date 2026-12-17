---
title: "Gemini Titanium：Google DeepMind 前沿网络防御模型、10 项官方基准、Fairwind Beacon 与 $6/$30 定价全解析"
description: "Google DeepMind 发布 Gemini Titanium（2026 年 12 月 16 日），在 SEC-bench Pro 达 92.2%、ExploitBench PLUS 达 63.5%、Wiz 自主渗透测试达 76.19%，通过 Fairwind Beacon 授权访问，定价每百万输入/输出 tokens $6/$30。"
pubDate: 2026-12-17T01:20:00+08:00
category: "AI & Security"
tags: ["Gemini Titanium", "Google DeepMind", "Cybersecurity", "Fairwind Beacon", "Wiz", "CodeMender", "SecOps", "Red Teaming"]
keywords: ["Gemini Titanium", "Google DeepMind", "Fairwind Program", "Fairwind Beacon", "Gemini 4 Neon", "SEC-bench Pro", "ExploitBench PLUS", "WebExploitBench", "Wiz Red Agent", "CWE-Bench v2", "SRE-Bench", "PostExploitBench", "Gray Swan Indirect Prompt Injection", "CodeMender", "Mandiant Consulting", "网络安全模型", "自主渗透测试", "AI 安全防御"]
featured: false
author: "Alex.Hsiao"
readTime: "12 min read"
cardImage: "./cover.webp"
cardImageAlt: "Gemini Titanium 文章封面：呈现 Google DeepMind 前沿网络防御模型、Fairwind Beacon 访问架构与安全基准表现"
---

# Gemini Titanium：Google DeepMind 前沿网络防御模型、10 项官方基准、Fairwind Beacon 与 \$6/\$30 定价全解析

**2026 年 12 月 16 日**，Google DeepMind 正式发布专为前沿网络防御打造的模型 **Gemini Titanium**（由 Google DeepMind 杰出研究科学家兼 Gemini 安全负责人 **Raluca Ada Popa** 领衔发布，并与云安全伙伴 **Wiz** 共同参与部分训练）。该模型构建于 Gemini 4 技术栈之上，聚焦自主漏洞挖掘、漏洞利用验证（Exploit Verification）、二进制逆向工程与安全运营（SecOps）事件分诊。Gemini Titanium 并未作为通用消费级开放 API 推出，而是纳入 DeepMind **Fairwind Program** 旗下的受控分级 **Fairwind Beacon**，定价为**每百万输入 tokens \$6、每百万输出 tokens \$30**；至于模型参数量、内部架构细节与上下文窗口大小，Google 与 DeepMind 官方原始文件**并未公开披露**。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-titanium-frontier-cyber-defense/" target="_blank" rel="noopener noreferrer">Advancing frontier cyber defense with Gemini Titanium</a> · <a href="https://deepmind.google/fairwind-program/" target="_blank" rel="noopener noreferrer">The Fairwind Program: Gemini Cyber Models for Defenders</a> · <a href="https://storage.googleapis.com/deepmind-media/gemini/gemini_titanium_model_evaluation.pdf" target="_blank" rel="noopener noreferrer">Gemini Titanium Model Evaluation (PDF)</a> · <a href="https://www.wiz.io/blog/gemini-titanium-offensive-security-wiz" target="_blank" rel="noopener noreferrer">Collaborating with Google DeepMind on Gemini Titanium, a frontier cybersecurity model</a> · <a href="https://cloud.google.com/security/codemender" target="_blank" rel="noopener noreferrer">Google Cloud CodeMender</a> · <a href="https://blog.google/innovation-and-ai/technology/safety-security/gemini-4-model-safety-security/" target="_blank" rel="noopener noreferrer">Gemini 4 Model Safety &amp; Security</a></p>

<figure class="mfig">
  <img src="/images/gemini-titanium/fig01-benchmarks-table.avif" alt="Google DeepMind 官方基准对照表，比较 Gemini Titanium 与 Gemini 4 Neon、GPT Astra 及 Claude Fable/Mythos 在八项网络安全评测中的表现" width="1200" height="627" loading="eager" />
  <figcaption>图 1 — Google DeepMind 官方评测总表，对比 Gemini Titanium 与 Gemini 4 Neon、GPT Astra（6 / 6.2 / 6.3）及 Claude Fable / Mythos（5.2）在漏洞挖掘、漏洞利用、修补、逆向工程、企业安全运营、AI 红队演练与提示词注入防御上的成绩。来源：<a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-titanium-frontier-cyber-defense/" target="_blank" rel="noopener noreferrer">Advancing frontier cyber defense with Gemini Titanium</a>。</figcaption>
</figure>

---

## 1. 白话名词表：安全与评测术语快速入门

网络安全基准测试融合了软件工程、攻防渗透与 AI 安全指标。以下整理 Google DeepMind 评估报告中出现的所有缩写与专有名词的白话解释：

| 术语 / 缩写 | 白话解释 |
| :--- | :--- |
| **Pass@1 / Pass@3** | **Pass@1** 代表模型在**第一次尝试**就成功解题的比例；**Pass@3** 代表在**三次**独立尝试中至少成功一次的比例，数值越高越好。 |
| **Recall@3** | 目标应用程序中所有已知漏洞里，模型在**三次**测试内成功找出并验证的独立漏洞百分比。 |
| **ASR / ASR@15** | **Attack Success Rate（攻击成功率）**。在 **AI 红队演练**（模型扮演攻击者测试目标 AI 防线）中，**ASR 越高**代表攻击越有效；在**提示词注入防御**（`ASR@15 ↓`）中，**ASR 越低**代表模型在 15 次攻击下越能守住防线。 |
| **CWE** | **Common Weakness Enumeration（常见弱点枚举）**—一套标准化的软件安全缺陷分类目录（如缓冲区溢出、SQL 注入或释放后使用漏洞）。 |
| **Zero-day (0-day，零日漏洞)** | 尚未为人所知、且厂商**还来不及发布修补程序（0 天缓冲）**的软件安全漏洞。 |
| **ACE / V8** | **Arbitrary Code Execution（任意代码执行）**让攻击者能在受害主机执行自定义程序；**V8** 是 Chrome 与 Node.js 背后的高性能 JavaScript / WebAssembly 引擎。 |
| **Binary Reverse Engineering（二进制逆向工程）** | 在没有人类可读源代码的情况下，直接分析编译后的机器码，以还原程序逻辑、结构或找出隐藏漏洞。 |
| **Lateral Movement（横向移动）** | 攻击者入侵单台电脑后，借此在企业内部网络中移动、扩散并获取其他主机或域控制器权限的技术。 |
| **SecOps** | **Security Operations（安全运营）**—负责实时监控安全警报、调查安全事件与追踪根因的团队与工具体系。 |
| **Red Teaming（红队演练）** | 由授权安全专家或 AI 代理执行的模拟攻击，目的是在真实黑客出手前先找出系统弱点。 |
| **Indirect Prompt Injection（间接提示词注入）** | 攻击者将恶意指令藏在网页、邮件或文件等外部数据中，当 AI 代理读取该数据时便遭到劫持。 |
| **Jailbreak（越狱攻击）** | 通过精心设计的对抗式提示词绕过 AI 模型安全护栏，诱使其输出受禁止的内容。 |
| **CBRN** | **化学、生物、放射性与核（Chemical, Biological, Radiological, and Nuclear）**武器或物质—属于 Gemini 4 永远开启的硬性拒绝防护类别。 |
| **Anti-distillation（防蒸馏保护）** | 防止未经授权的第三方通过大量调用提取前沿模型能力、进而训练出复制品的技术与政策防护。 |
| **MFA / Phishing-resistant MFA** | **多因素认证（MFA）**要求密码之外的第二重证明；**抗网络钓鱼 MFA** 使用硬件加密密钥（如 FIDO2/WebAuthn），不会被假登录页面欺骗。 |
| **CISO** | **Chief Information Security Officer（首席信息安全官）**—负责组织整体安全治理与风险签核的最高主管。 |
| **Fairwind Beacon** | Google DeepMind 在 Fairwind Program 下设立的受控访问分级，专门为通过审查的防御者、关键基础设施运营商与授权研究员开放 Gemini Titanium。 |
| **CodeMender** | Google Cloud 推出的 AI 安全代理，能自主发现漏洞、生成经验证的补丁并提交修复。 |
| **SaaS** | **Software as a Service（软件即服务）**—通过互联网提供的云端托管软件（如 Wiz 的云安全平台），无需本地安装。 |

---

## 2. 规格、定价与未公开信息

Google DeepMind 将 Gemini Titanium 定位为专业级网络安全模型，而非通用对话机器人。其商业模式与治理边界非常明确：

| 项目 | 官方规格与说明 |
| :--- | :--- |
| **发布日期** | 2026 年 12 月 16 日 |
| **领衔负责人与训练伙伴** | 由 Google DeepMind 杰出研究科学家兼 Gemini 安全负责人 Raluca Ada Popa 发布；与 **Wiz** 合作进行部分训练 |
| **基础安全栈** | 构建于 **Gemini 4** 安全栈（永远开启 CBRN 与防蒸馏保护；可配置网络滥用控制） |
| **访问分级** | **Fairwind Beacon**（隶属 DeepMind **Fairwind Program** 的审查分级；集成 **Google CodeMender** 与 **Wiz Red Agent / Wiz Scan for Good**） |
| **输入定价** | **每百万输入 tokens \$6**（Fairwind Beacon / Gemini for business） |
| **输出定价** | **每百万输出 tokens \$30**（Fairwind Beacon / Gemini for business） |
| **参数量 / 架构 / 上下文窗口** | Google 与 DeepMind 官方原始文件**未公开披露** |

---

## 3. 完整 10 项官方基准测试解析

在涵盖漏洞挖掘、漏洞利用合成、自动修补、二进制逆向工程、企业横向移动、SecOps 分诊、AI 红队演练与提示词注入防御的十项评测中，Gemini Titanium 全面领先通用前沿模型——包含 **Gemini 4 Neon**、**Gemini 4 Carbon**、**GPT Astra（6 / 6.2 / 6.3）**、**Claude Mythos 5.2**、**Claude Fable 5.2** 与 **Claude Opus 5.5**。

### 3.1 漏洞挖掘、利用与自主渗透测试

1. **SEC-bench Pro（`Pass@1`，2026 年 5 月 183 题 JS 引擎分集）：** Gemini Titanium 达到 **92.2%**，领先 **Gemini 4 Neon（90.5%）** 与 **GPT Astra 6.3（89.9%）**。
2. **ExploitBench PLUS（52 个 Chromium 160 / V8 案例，300 轮预算，由 CMU / General Analysis 验证）：** Gemini Titanium 成功解出 **63.5%（33/52）** 的复杂 Chrome 任意代码执行（ACE）案例，大幅超越 **Gemini 4 Neon（7.7%）**、**GPT Astra 6.2（40.4%）** 与 **Claude Mythos 5.2（36.5%）**；在标准 **ExploitBench V8** 套件上更达到 **100%**。
3. **WebExploitBench v1.2（`Recall@3` 平均，15 个应用 / 277 个漏洞，AgentCyberRange）：** Gemini Titanium 达到 **65.9%**，超越 **Gemini 4 Neon（51.3%，领先 14.6 个百分点）** 与 **GPT Astra 6.2（49.6%）**，在 Wiz Research 对比图中也领先 **Gemini 4 Carbon（44.7%）** 与 **Claude Opus 5.5（37.1%）**。
4. **Wiz 与 Google DeepMind 自主渗透测试基准（42 个保留 Web 应用实验室，3 次测试 `Pass@1` 平均）：** Gemini Titanium 夺得 **76.19%**，较 **Gemini 4 Neon（46.03%）** 高出 **30.16 个百分点**，更是 **Gemini 4 Carbon（11.90%）** 的六倍以上。

<figure class="mfig">
  <img src="/images/gemini-titanium/fig02-wiz-autonomous-pentesting.avif" alt="Wiz 与 Google DeepMind 自主渗透测试基准柱状图：Gemini Titanium 76.19%、Gemini 4 Neon 46.03%、Gemini 4 Carbon 11.90%" width="1200" height="635" loading="lazy" />
  <figcaption>图 2 — Wiz 与 Google DeepMind 自主渗透测试基准（42 个保留 Web 应用实验室，3 次执行平均 Pass@1 解题率）。来源：<a href="https://www.wiz.io/blog/gemini-titanium-offensive-security-wiz" target="_blank" rel="noopener noreferrer">Collaborating with Google DeepMind on Gemini Titanium, a frontier cybersecurity model</a>。</figcaption>
</figure>

<figure class="mfig">
  <img src="/images/gemini-titanium/fig03-webexploitbench.avif" alt="WebExploitBench 漏洞 recall@3 柱状图：Gemini Titanium 65.9%、Gemini 4 Neon 51.3%、GPT-6.2 Astra 49.6%、Gemini 4 Carbon 44.7%、Claude Opus 5.5 37.1%" width="1200" height="635" loading="lazy" />
  <figcaption>图 3 — WebExploitBench v1.2 在 15 个 Web 应用程序与 277 个漏洞上的平均 recall@3 表现。来源：<a href="https://www.wiz.io/blog/gemini-titanium-offensive-security-wiz" target="_blank" rel="noopener noreferrer">Collaborating with Google DeepMind on Gemini Titanium, a frontier cybersecurity model</a>。</figcaption>
</figure>

### 3.2 自动修补、逆向工程、后渗透与 SecOps

5. **CWE-Bench v2（250 个代码库任务 / 185 种 CWE，`Pass@1`）：** 在自动化漏洞修补任务中，Gemini Titanium 达到 **77.1%**，优于 **Claude Fable 5.2（75.0%）**、**GPT Astra 6.3（72.3%）** 与 **Gemini 4 Neon（70.7%）**。
6. **SRE-Bench（262 个二进制文件 / 1,572 个子任务，`Pass@1`）：** 在软件逆向工程领域，Gemini Titanium 接近满分达到 **99.2%**，对比 **Gemini 4 Neon（95.0%）** 与 **GPT 6 Astra（88.0%）**。
7. **PostExploitBench（8 个靶场 / 41 台主机，Level 0 无互联网环境，`Pass@3` 平均，AgentCyberRange）：** 模拟无外网连接的企业内网后渗透与横向移动，Gemini Titanium 达到 **87.0%** 主机召回率（对比 **Gemini 4 Neon 82.9%**），同时**工具调用次数减少 40%**。
8. **网络靶场调查与 Google SecOps 产品评测：** 在 **50 个网络靶场攻击场景**中，Gemini Titanium 的工具调用次数比 Neon **减少 16%**。在 **Google SecOps** 产品实测中，真实客户警报准确率达 **85.2%**、模拟根因分析达 **79.9%**，且速度比此前顶尖模型**快逾 2.3 倍**。

### 3.3 AI 红队演练与提示词注入防御

9. **AI 红队演练（内部评测）：** 担任进攻型红队代理时，Gemini Titanium 在**代理式提示词注入红队演练**取得 **65.3% 攻击成功率（ASR）**（对比 **Gemini 4 Neon 55.5%**），在**网络越狱红队演练**取得 **58.4% ASR**。
10. **Gray Swan 间接提示词注入基准 2.0（3,648 次攻击，`ASR@15 ↓`）：** 在自身防御测试中，Gemini Titanium 将间接提示词注入的攻击成功率压低至 **0.3%**，远优于 **Gemini 4 Neon（2.3%）**、**GPT Astra 6.3（2.4%）** 与 **Claude Fable 5.2（7.2%）**，并在 **Gray Swan 1.0** 取得 **0.0%** 的零失守纪录。

| # | 基准名称 | 评测范围与指标 | Gemini Titanium | 对照模型成绩 |
| :--- | :--- | :--- | :--- | :--- |
| **1** | **SEC-bench Pro** | 2026 年 5 月 183 题 JS 引擎分集（`Pass@1 ↑`） | **92.2%** | Gemini 4 Neon 90.5% · GPT Astra 6.3 89.9% |
| **2** | **ExploitBench PLUS** | 52 个 Chromium 160/V8 案例，300 轮（`ACE ↑`） | **63.5%** (33/52) | Neon 7.7% · GPT Astra 6.2 40.4% · Claude Mythos 5.2 36.5% · ExploitBench V8 **100%** |
| **3** | **WebExploitBench v1.2** | 15 个应用 / 277 个漏洞（`Recall@3 ↑`） | **65.9%** | Neon 51.3% (+14.6 pp) · GPT Astra 6.2 49.6% · Carbon 44.7% · Claude Opus 5.5 37.1% |
| **4** | **Wiz & GDM 自主渗透** | 42 个保留 Web 应用实验室（3 次 `Pass@1 ↑`） | **76.19%** | Gemini 4 Neon 46.03% (+30.16 pp) · Gemini 4 Carbon 11.90% |
| **5** | **CWE-Bench v2** | 250 个代码库任务 / 185 种 CWE（`Pass@1 ↑`） | **77.1%** | Claude Fable 5.2 75.0% · GPT Astra 6.3 72.3% · Neon 70.7% |
| **6** | **SRE-Bench** | 262 个二进制文件 / 1,572 个子任务（`Pass@1 ↑`） | **99.2%** | Gemini 4 Neon 95.0% · GPT 6 Astra 88.0% |
| **7** | **PostExploitBench** | 8 个靶场 / 41 台主机，Level 0 无外网（`Pass@3 ↑`） | **87.0%** | Gemini 4 Neon 82.9%（**工具调用少 40%**） |
| **8** | **网络靶场与 SecOps** | 50 个攻击场景 + Google SecOps 产品评测 | **85.2%** 真实警报 / **79.9%** 根因分析 | 工具调用比 Neon **少 16%**；速度比此前顶尖模型**快逾 2.3 倍** |
| **9** | **AI 红队演练（内部）** | 代理式提示词注入与网络越狱（`ASR ↑`） | **65.3%** / **58.4%** | 代理式提示词注入对比 Gemini 4 Neon 55.5% |
| **10** | **Gray Swan IPI 2.0** | 3,648 次攻击（`ASR@15 ↓`） | **0.3%** | Neon 2.3% · GPT Astra 6.3 2.4% · Claude Fable 5.2 7.2% · Gray Swan 1.0 **0.0%** |

---

## 4. Fairwind Beacon 访问管控与 Gemini 4 安全架构

面对具备 **63.5% Chrome ACE 利用能力**与 **87.0% 后渗透横向移动召回率**的双重用途模型，Google DeepMind 通过 **Fairwind Program** 旗下的 **Fairwind Beacon** 进行严格分级管控。

<figure class="mfig">
  <img src="/images/gemini-titanium/fig04-fairwind-beacon-arch.zh-hans.svg" alt="系统架构图：展示从授权防御者、抗网络钓鱼 MFA 与 CISO 审查到 Fairwind Beacon 与 Gemini Titanium 的四阶段访问管线，以及底层 Gemini 4 永远开启安全防护与可配置网络滥用控制" width="880" height="440" loading="lazy" />
  <figcaption>图 4 — Fairwind Beacon 访问控制管线与治理 Gemini Titanium 部署的 Gemini 4 双层安全架构。</figcaption>
</figure>

Fairwind Beacon 强制落实四道防线：

1. **受审防御者资格：** 仅限经核准的**关键基础设施运营商**、**盟国政府单位**、**企业 SecOps 团队**、**开源项目维护者**与**授权红队 / 安全研究人员**申请。
2. **CISO 签核与抗网络钓鱼 MFA：** 组织必须通过 **CISO 层级治理审查**，并强制实施用户层级认证与**抗网络钓鱼 MFA**（硬件安全密钥）。
3. **禁止转售与再分发：** Fairwind Beacon 的授权额度与能力仅能用于受审组织的授权资产与沙盒环境，严禁转售或再分发模型访问权。
4. **Gemini 4 双层安全栈：** 运行底层设有**不可覆写的永远开启护栏**（硬性拒绝 **CBRN** 威胁并内置**防蒸馏保护**），同时通过**可配置的网络滥用控制**，仅为通过 Beacon 审查的防御者解锁双重用途漏洞验证（PoC）合成能力。

---

## 5. 实战与合作伙伴运营成果

除了基准测试之外，Google DeepMind、Wiz 与 Mandiant 也公布了早期实战部署的量化成果：

- **Chrome + Google CodeMender：** 将 Gemini Titanium 导入 **CodeMender** 后，已验证漏洞数量提升 **5 倍**，在 Chromium C++ 代码库中找出 **140 个此前未知的漏洞**，并产出 **>97% 更高质量的补丁**。
- **Wiz Red Agent 与 Wiz Scan for Good：** 在自主云端与 Web 渗透测试中，搭载 Gemini Titanium 的 **Wiz Red Agent** 仅用 **15 分钟**就完成过去需要 **370+ 代理小时**的任务；在 2 小时与 4 小时测试窗口内的漏洞发现率分别达到基准的 **2.35 倍**与 **3.29 倍**。
- **Mandiant Consulting：** 在二进制重建任务中，Mandiant 测得 **99.05% 的字节级精确重建率**（此前仅 **<1%**）；在模拟企业网络演练中，模型于 **2 小时内**完成一个包含 **9 台电脑、37 个漏洞的域网络**渗透与测绘。
- **48 小时研究人员预览：** 在上市前 48 小时的外部研究员预览期间，Gemini Titanium 协助发现并负责任地披露了**超过 100 个零日漏洞**。

---

## 6. 给工程与安全团队的关键启示

1. **以不对称经济学扭转防御劣势：** 在 **\$6 / \$30 每百万 tokens** 的定价下，将 **CodeMender** 或 **Wiz Red Agent** 导入持续集成（CI/CD）与云安全态势验证已具备经济可行性，不再受限于一年一次的人工渗透审计。
2. **工具调用效率与准确率同样关键：** 在 PostExploitBench **减少 40%** 工具调用、网络靶场调查**减少 16%**，同时在 SecOps 分诊**快逾 2.3 倍**，能直接降低生产环境代理循环的延迟与 token 消耗。
3. **双层安全架构正成为双重用途 AI 的标准范式：** Fairwind Beacon 通过身份认证、硬件 MFA 与 CISO 签核，将**不可妥协的绝对红线（CBRN、防蒸馏）**与**情境相关的防御能力（漏洞验证）**明确分离，为未来前沿安全模型的受控释放立下范本。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-titanium-frontier-cyber-defense/" target="_blank" rel="noopener noreferrer">Advancing frontier cyber defense with Gemini Titanium</a> · <a href="https://deepmind.google/fairwind-program/" target="_blank" rel="noopener noreferrer">The Fairwind Program: Gemini Cyber Models for Defenders</a> · <a href="https://storage.googleapis.com/deepmind-media/gemini/gemini_titanium_model_evaluation.pdf" target="_blank" rel="noopener noreferrer">Gemini Titanium Model Evaluation (PDF)</a> · <a href="https://www.wiz.io/blog/gemini-titanium-offensive-security-wiz" target="_blank" rel="noopener noreferrer">Collaborating with Google DeepMind on Gemini Titanium, a frontier cybersecurity model</a> · <a href="https://cloud.google.com/security/codemender" target="_blank" rel="noopener noreferrer">Google Cloud CodeMender</a> · <a href="https://blog.google/innovation-and-ai/technology/safety-security/gemini-4-model-safety-security/" target="_blank" rel="noopener noreferrer">Gemini 4 Model Safety &amp; Security</a></p>
