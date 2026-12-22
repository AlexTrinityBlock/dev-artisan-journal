---
title: "Claude Opus 5.6 与 Claude Sonnet 5.6：完整规格、定价、基准测试与 CB-2 防护解析"
description: "Anthropic 发布 Claude Opus 5.6 与 Sonnet 5.6：1M 上下文、常驻思考，完整整理定价、11 项基准测试、对齐数据与 CB-2 防护。"
pubDate: 2026-12-22T16:02:00+01:00
category: "AI Models"
featured: false
author: "Alex Trinity"
readTime: "10 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "Anthropic 官方发布的 Claude Opus 5.6 与 Claude Sonnet 5.6 主视觉美术图"
tags: ["Claude Opus 5.6", "Claude Sonnet 5.6", "Anthropic", "AI 模型", "基准测试", "AI 安全", "RSP CB-2", "推理模型", "电脑操作"]
keywords: ["Claude Opus 5.6", "Claude Sonnet 5.6", "claude-opus-5-6", "claude-sonnet-5-6", "Anthropic 2026 年 12 月 21 日", "Introducing Claude Opus 5.6 and Claude Sonnet 5.6", "FrontierCode 2.0", "Terminal-Bench 4.1", "Terminal-Bench-Science 0.1", "Harvey LAB 2.0", "AA Intelligence Index v5.1", "AutomationBench 1.5", "HealthBench Professional", "BenchCAD 2.1", "RoboDojo Sim", "CVE Rediscovery", "常驻思考", "RSP CB-2", "Enterprise Frontier Safeguards", "Claude 3D Builds", "Claude Duet"]
---

# Claude Opus 5.6 与 Claude Sonnet 5.6：完整规格、定价、基准测试与 CB-2 防护解析

**2026 年 12 月 21 日**，Anthropic 正式发布 **Claude Opus 5.6**（`claude-opus-5-6`）与 **Claude Sonnet 5.6**（`claude-sonnet-5-6`），定位为团队日常核心工作更细致、更具洞察力的模型。两款模型维持与 5.5 前代相同的标准 API 定价（每百万 Token `$4/$20` 与 `$2/$10`），具备 **1M Token 上下文窗口**与 **128K 最大输出 Token**，全面改为**常驻思考（Always-on Thinking）**并提供五档努力程度（Effort）调节，同时推出 **Claude 3D Builds** 并导入 **Claude Duet**，在对齐指标与 **RSP CB-2** 安全防护上大幅升级。

<p class="mfig-source-note"><span class="mfig-source-label">原文来源</span> <a href="https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6" target="_blank" rel="noopener noreferrer">Introducing Claude Opus 5.6 and Claude Sonnet 5.6</a> · <a href="https://www.anthropic.com/document/claude-opus-5-6-sonnet-5-6-system-card" target="_blank" rel="noopener noreferrer">Claude Opus 5.6 &amp; Sonnet 5.6 System Card</a> · <a href="https://platform.claude.com/docs/en/models/overview" target="_blank" rel="noopener noreferrer">Models Overview</a> · <a href="https://platform.claude.com/docs/en/models/sonnet-5-6/migration-guide" target="_blank" rel="noopener noreferrer">Sonnet 5.6 Migration Guide</a> — 以上官方链接于 2026 年 12 月 22 日验证 HTTP 200。</p>

---

## 1. 规格、API 标识符、定价与发布细节

两款模型共享相同的容量规格（`1,000,000` 输入 Token、`128,000` 最大输出 Token、知识截止日 **2026 年 10 月**），同步上线于 **Claude Platform API**、**AWS（Bedrock）**、**Google Cloud（Vertex AI）**、**Microsoft Foundry** 与 Claude 应用。最关键的架构变化在于**常驻思考**：API 端无法关闭思考模式（强行关闭会返回错误），开发者需通过五个努力层级（`Low`、`Medium`、`High`、`Xhigh`、`Max`）控制深度，并支持保留思考（Preserved Thinking）与摘要思考（Summarized Thinking）。

<figure class="mfig"><img src="/images/claude-opus-5-6-sonnet-5-6/fig01-pricing-and-specs.zh-hans.svg" alt="Claude Opus 5.6 与 Claude Sonnet 5.6 的 API 定价、上下文窗口、最大输出 Token、知识截止日与五档思考努力层级对比图" width="960" height="460" loading="eager" /><figcaption>FIG 01 // Claude Opus 5.6 与 Claude Sonnet 5.6 的核心规格与标准 API 定价并列对比，包含 Google Cloud 快速模式与五档常驻思考层级。</figcaption></figure>

| 项目 | Claude Opus 5.6 | Claude Sonnet 5.6 |
| :--- | :--- | :--- |
| **API 模型 ID** | `claude-opus-5-6` | `claude-sonnet-5-6` |
| **标准输入定价** | 每百万 Token **$4**（同 Opus 5.5） | 每百万 Token **$2**（同 Sonnet 5.5） |
| **标准输出定价** | 每百万 Token **$20**（同 Opus 5.5） | 每百万 Token **$10**（同 Sonnet 5.5） |
| **快速模式（Google Cloud；Claude Platform 即将推出）** | 速度最高 **2.5 倍**；输入 **$8** / 输出 **$40**（每百万 Token） | 未针对 Sonnet 5.6 宣布 |
| **上下文窗口** | `1,000,000`（1M）Token | `1,000,000`（1M）Token |
| **最大输出 Token** | `128,000` Token | `128,000` Token |
| **知识截止日** | 2026 年 10 月 | 2026 年 10 月 |
| **思考模式** | 常驻开启（关闭会报错）；支持保留与摘要思考；努力层级：`Low` / `Medium` / `High` / `Xhigh` / `Max` | 常驻开启（关闭会报错）；支持保留与摘要思考；努力层级：`Low` / `Medium` / `High` / `Xhigh` / `Max` |
| **免费方案默认模型** | 仅限付费方案 | **`claude.ai` 免费方案新默认模型** |
| **零数据保留（ZDR）** | Claude Platform 与合作云端之企业客户适用；建议搭配 **EFS**（非强制）。自助 API 为 30 天保留（少数例外除外）。 | 适用标准平台政策 |
| **云端与平台支持** | Claude Platform API、AWS（Bedrock）、Google Cloud（Vertex AI）、Microsoft Foundry、Claude 应用（所有付费方案） | Claude Platform API、AWS（Bedrock）、Google Cloud（Vertex AI）、Microsoft Foundry、Claude 应用（含免费方案默认） |

### 节日优惠、新界面与迁移提醒

- **假期用量翻倍：** **2026 年 12 月 21 日至 2027 年 1 月 3 日太平洋时间下午 4 点**，符合资格的 Pro、Max、Ultra、Team 与席次制 Enterprise 方案可享最高 **2 倍用量上限**（须于 12 月 21 日上午 10 点 PT 前创建账号）。多数既有合资格订阅者另获一次免费的额度重置机会，须于 **12 月 24 日晚上 11:59 PT** 前使用。
- **可分享访客通行证：** 符合资格的 **Max**（1 张）与 **Ultra**（2 张）网页付费订阅者（订阅满 31 天；排除欧盟、英国与少数国家）。
- **Claude Duet：** 两款模型同步导入 Anthropic 面向日常工作的主动式代理。
- **Claude 3D Builds：** 全新成品（Artifact）类型，支持设计、微调并导出用于构建或 3D 打印的立体对象。
- **Sonnet 5.6 迁移提醒：** 若从关闭思考模式的 Sonnet 5.5 迁移，请将努力层级设为 `Low` 并调高 `max_tokens`，以容纳常驻思考所消耗的 Token。

---

## 2. 官方基准测试对比表（完整 11 项）

除另有说明外，以下分数皆取自各模型于最高努力层级（或公告指定层级）的成绩，完整转录自 Anthropic 2026 年 12 月 21 日公告与 System Card。

- `†` **RoboDojo Sim：** 所有分数均为 Anthropic 自行运行结果，方法与环境差异请参阅 System Card。
- `‡` **CVE Rediscovery：** 内部评测，运行时关闭网络安全与生物安全防护。

### 表 A：最新世代横向对比（Opus 5.6 与 Sonnet 5.6 vs. 竞品）

| 类别 | 基准测试 | Opus 5.6 | Sonnet 5.6 | GPT-6.3 Astra | Gemini 4 Neon | Gemini Helium |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: |
| 代理式编程 | FrontierCode 2.0 Main | **57.6%**（Xhigh） | 52.1%（Xhigh） | 44.1% | 46.2%（High） | 37.0% |
| 代理式编程 | Terminal-Bench 4.1 | **73.0%** | 67.9% | 67.3% | 65.2% | 60.0% |
| 代理式科学研究 | Terminal-Bench-Science 0.1 | **79.3%** | 74.9% | 78.9% | 70.5% | 61.0% |
| 法律工作 | Harvey LAB 2.0（Elo） | **2219** | 2109 | 1996 | 1719 | – |
| 通用智能 | AA Intelligence Index v5.1 | **65** | 59 | 61 | 59 | 55 |
| 商业工作流 | AutomationBench 1.5 | 63.0% | 50.0% | 45.0% | **71.0%** | 52.0% |
| 医疗保健 | HealthBench Professional（AA, raw） | **76.7%** | 76.1% | 72.0% | 75.1% | – |
| 视觉推理 | BenchCAD 2.1（含工具） | **91.4%** | 82.0% | – | – | – |
| 机器人 | RoboDojo Sim `†` | **82.2%** | 59.6% | 75.5% | 44.2% | – |
| 网络安全 | CVE Rediscovery `‡` | **91.2%** | 85.6% | – | – | – |
| 计算材料科学 | 内部基准测试 | **56.6** | 45.5 | – | – | – |

### 表 B：Opus 5.6 对比前代与竞品

| 类别 | 基准测试 | Opus 5.6 | Opus 5.5 | Fable 5.2 | GPT-6.3 Astra | Gemini 4 Neon |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: |
| 代理式编程 | FrontierCode 2.0 Main | **57.6%**（Xhigh） | 47.3% | 50.2%（Xhigh） | 44.1% | 46.2%（High） |
| 代理式编程 | Terminal-Bench 4.1 | **73.0%** | 69.2% | 68.0% | 67.3% | 65.2% |
| 代理式科学研究 | Terminal-Bench-Science 0.1 | **79.3%** | 58.7% | 74.6% | 78.9% | 70.5% |
| 法律工作 | Harvey LAB 2.0（Elo） | **2219** | 2031 | 2132 | 1996 | 1719 |
| 通用智能 | AA Intelligence Index v5.1 | **65** | 55 | 62 | 61 | 59 |
| 商业工作流 | AutomationBench 1.5 | 63.0% | 27.0% | 45.0% | 45.0% | **71.0%** |
| 医疗保健 | HealthBench Professional（AA, raw） | **76.7%** | 71.4% | 71.1% | 72.0% | 75.1% |
| 视觉推理 | BenchCAD 2.1（含工具） | **91.4%** | 65.3% | 83.5% | – | – |
| 机器人 | RoboDojo Sim `†` | **82.2%** | 39.4% | 64.9% | 75.5% | 44.2% |
| 网络安全 | CVE Rediscovery `‡` | **91.2%** | 81.2% | 91.0%（Claude Mythos 5.2） | – | – |
| 计算材料科学 | 内部基准测试 | **56.6** | 46.3 | 54.1 | – | – |

### 表 C：Sonnet 5.6 对比前代与竞品

| 类别 | 基准测试 | Sonnet 5.6 | Sonnet 5.5 | GPT-6.3 Astra | GPT-6.2 Sol | Gemini 4 Neon | Gemini Helium |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| 代理式编程 | FrontierCode 2.0 Main | **52.1%**（Xhigh） | 42.2% | 44.1% | 43.8% | 46.2%（High） | 37.0% |
| 代理式编程 | Terminal-Bench 4.1 | 67.9% | **68.8%** | 67.3% | 61.5% | 65.2% | 60.0% |
| 代理式科学研究 | Terminal-Bench-Science 0.1 | 74.9% | 59.9% | **78.9%** | 68.0% | 70.5% | 61.0% |
| 法律工作 | Harvey LAB 2.0（Elo） | **2109** | 2029 | 1996 | – | 1719 | – |
| 通用智能 | AA Intelligence Index v5.1 | 59 | 52 | **61** | 54 | 59 | 55 |
| 商业工作流 | AutomationBench 1.5 | 50.0% | 35.0% | 45.0% | – | **71.0%** | 52.0% |
| 医疗保健 | HealthBench Professional（AA, raw） | **76.1%** | 70.8% | 72.0% | 65.3% | 75.1% | – |
| 视觉推理 | BenchCAD 2.1（含工具） | **82.0%** | 60.9% | – | 73.1% | – | – |
| 机器人 | RoboDojo Sim `†` | 59.6% | 37.6% | **75.5%** | 53.2% | 44.2% | – |
| 网络安全 | CVE Rediscovery `‡` | **85.6%** | 82.5% | – | – | – | – |
| 计算材料科学 | 内部基准测试 | **45.5** | 41.2 | – | – | – | – |

Opus 5.6 在 **11 项基准中领先 10 项**，仅在 **AutomationBench 1.5** 落后于 **Gemini 4 Neon**（`63.0%` vs. `71.0%`）。Sonnet 5.6 在 BenchCAD 2.1（`82.0%` vs. `60.9%`）、RoboDojo Sim（`59.6%` vs. `37.6%`）与 Terminal-Bench-Science 0.1（`74.9%` vs. `59.9%`）均大幅超越 Sonnet 5.5，仅在 Terminal-Bench 4.1 略低于前代（`67.9%` vs. `68.8%`）。

---

## 3. 各努力层级的分数与成本曲线

在常驻思考模式下，调整**努力层级（Effort）**是控制成本与延迟的关键手段。Anthropic 释放三组官方分数对成本 CSV 数据，显示 5.6 世代在中低层级即有显著的性价比跃升。

### 3.1 FrontierCode 2.0（分数 % vs. 单次运行成本 USD）

在 **Medium** 层级，Opus 5.6 取得 **56.0%**（`$1.35`），以更低成本大幅胜过 Opus 5.5 的 **31.4%**（`$1.70`）。Sonnet 5.6 在 **Medium** 达 **46.6%**（`$0.59`），远超 Sonnet 5.5 的 **15.0%**（`$0.37`），且在 **Low** 层级即达 **42.1%**（`$0.48`）。

| 模型 | Low（成本, 分数） | Med（成本, 分数） | High（成本, 分数） | Xhigh（成本, 分数） | Max（成本, 分数） |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Opus 5.6** | `$1.2771`, **56.2%** | `$1.3481`, **56.0%** | `$1.8224`, **55.7%** | `$3.115`, **57.6%** | `$12.6821`, **56.0%** |
| **Sonnet 5.6** | `$0.4775`, **42.1%** | `$0.5896`, **46.6%** | `$0.9597`, **49.5%** | `$1.6076`, **52.1%** | `$3.7906`, **52.0%** |
| Opus 5.5 | `$0.7461`, 14.8% | `$1.6993`, 31.4% | `$2.423`, 36.3% | `$5.1838`, 44.7% | `$12.8661`, 47.3% |
| Sonnet 5.5 | `$0.2835`, 9.7% | `$0.3666`, 15.0% | `$0.7776`, 22.9% | `$2.3102`, 36.5% | `$14.5061`, 42.2% |
| Fable 5.2 | `$2.0982`, 35.3% | `$2.4824`, 38.8% | `$6.7214`, 46.2% | `$14.1875`, 50.2% | `$44.703`, 48.2% |
| GPT-6.3 Astra | `$0.74`, 18.3% | `$1.34`, 35.3% | `$2.22`, 39.3% | `$2.89`, 43.9% | `$4.56`, 44.1% |
| GPT-6.2 Sol | `$0.40`, 33.1% | `$0.69`, 38.3% | `$0.88`, 39.7% | `$0.98`, 39.8% | `$1.29`, 43.8% |
| Gemini 4 Neon | `$0.96`, 27.4% | `$2.17`, 38.2% | `$4.38`, 46.2% | `$7.67`, 44.8% | – |
| Gemini Helium | `$0.27`, 7.9% | `$0.63`, 22.3% | `$1.11`, 32.9% | `$1.24`, 37.0% | – |

### 3.2 AA Intelligence Index v5.1（分数 vs. 预估单任务成本 USD）

在 **Medium** 层级，Opus 5.6 得 **59**（`$1.91`）胜过 Opus 5.5 的 **45**（`$2.91`），Sonnet 5.6 得 **49**（`$0.85`）胜过 Sonnet 5.5 的 **28**（`$0.94`）。在 **High** 层级，Opus 5.6 以约 **三分之一的成本**（`$2.55` vs. `$8.06`）追平 **GPT-6.3 Astra** 的最高分（**61**）。

| 模型 | Low（成本, 分数） | Med（成本, 分数） | High（成本, 分数） | Xhigh（成本, 分数） | Max（成本, 分数） |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Opus 5.6** | `$1.686`, **59** | `$1.913`, **59** | `$2.545`, **61** | `$3.952`, **62** | `$12.395`, **65** |
| **Sonnet 5.6** | `$0.633`, **46** | `$0.846`, **49** | `$1.606`, **54** | `$3.113`, **57** | `$8.159`, **59** |
| Opus 5.5 | `$1.16`, 32 | `$2.91`, 45 | `$4.17`, 48 | `$7.40`, 54 | `$12.22`, 55 |
| Sonnet 5.5 | `$0.63`, 23 | `$0.94`, 28 | `$1.98`, 38 | `$4.96`, 46 | `$12.25`, 52 |
| Fable 5.2 | `$3.74`, 51 | `$4.61`, 54 | `$11.00`, 58 | `$18.26`, 59 | `$32.63`, 62 |
| GPT-6.3 Astra | `$0.41`, 39 | `$1.20`, 54 | `$2.39`, 58 | `$3.37`, 59 | `$8.06`, 61 |
| GPT-6.2 Sol | `$0.22`, 36 | `$0.47`, 48 | `$0.65`, 51 | `$0.73`, 52 | `$1.14`, 54 |
| Gemini 4 Neon | `$1.02`, 39 | `$2.18`, 51 | `$4.39`, 57 | `$7.52`, 59 | – |
| Gemini Helium | `$0.21`, 25 | `$0.91`, 40 | `$2.28`, 50 | `$3.80`, 55 | – |

### 3.3 计算材料科学（内部基准测试，分数 vs. 成本 USD）

| 模型 | Low | Med | High | Xhigh | Max |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Opus 5.6** | `$0.151`, **45.9** | `$0.161`, **46.0** | `$0.201`, **47.8** | `$0.299`, **49.8** | `$3.575`, **56.6** |
| **Sonnet 5.6** | `$0.087`, **35.6** | `$0.107`, **37.2** | `$0.165`, **39.0** | `$0.258`, **41.7** | `$0.812`, **45.5** |
| Opus 5.5 | `$0.186`, 31.3 | `$0.253`, 33.3 | `$0.299`, 35.3 | `$0.632`, 37.9 | `$3.724`, 46.3 |
| Sonnet 5.5 | `$0.067`, 28.3 | `$0.068`, 29.2 | `$0.108`, 30.0 | `$0.225`, 33.0 | `$3.307`, 41.2 |
| Fable 5.2 | `$0.343`, 36.2 | `$0.427`, 37.3 | `$0.765`, 42.1 | `$2.248`, 49.0 | `$10.16`, 54.1 |

---

## 4. 实测演示与早期测试机构亮点

Anthropic 展示涵盖电脑操作、3D 建模、硬件设计与高精度文档稽核的成果，并汇总 **24 家早期测试机构**的反馈。

<figure class="mfig"><img src="/images/claude-opus-5-6-sonnet-5-6/official-demo-3d-bridge.avif" alt="官方演示海报：Claude Opus 5.6 电脑操作会话开始时的 Blender 4.2.11 初始视口画面（Scene Collection Outliner 中选中 TowerSouth）" width="1080" height="1080" loading="lazy" /><figcaption>FIG 02 // 电脑操作演示海报：截取自 Claude Opus 5.6 会话开始时的 Blender 4.2.11 初始视口画面（Scene Collection Outliner 中选中 <code>TowerSouth</code>），尚未展开后续以鼠标与键盘构建的金门大桥黎明至夜晚动画。来源：<a href="https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6" target="_blank" rel="noopener noreferrer">Anthropic</a>。</figcaption></figure>

<figure class="mfig"><img src="/images/claude-opus-5-6-sonnet-5-6/official-demo-puzzle.avif" alt="官方演示海报：Claude Opus 5.6 在无参考图的情况下完成拼图" width="1080" height="1080" loading="lazy" /><figcaption>FIG 03 // 电脑操作演示：无参考图拼图挑战。Opus 5.6 在 5 次测试中全部完成（耗时 13–17 分钟），Opus 5.5 则为 0/5。来源：<a href="https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6" target="_blank" rel="noopener noreferrer">Anthropic</a>。</figcaption></figure>

- **浏览器 Linux 虚拟机（Opus 5.6）：** 限时 10 分钟在浏览器标签页构建可运行 Linux 桌面的虚拟机，Opus 5.5 失败或拒绝，Opus 5.6 成功 **3/5** 次。给足 12 小时后，Opus 5.6 的启动时间仅 **35 秒**（Opus 5.5 为 **2 分钟**）。
- **电机倍增 PCB 设计（Opus 5.6）：** 5 次测试中有 **3/5** 通过全部检查（另 2 次仅缺 1 项；最终轮达 **70/70**），Opus 5.5 从未全部通过。
- **代码生成媒体（非图像／视频模型）：** 红杉森林至原子的连续缩放、从零构建流体模拟器与渲染器（20 秒松饼糖浆广告）、慢动作物理模拟、交互 UI 组件、5 种风格的烘焙坊网站与白板草图转应用原型。
- **Sonnet 5.6 日常精准度：** 稽核 **540 页**公司文档找出 **94%** 埋藏错误（Sonnet 5.5 为 **65%**）；于模拟投资银行演示文稿完成全部 **1,048/1,048** 笔红笔修订（Sonnet 5.5 漏掉 44 笔）；修复 **多 34% 的设计缺陷**（包含 10/11 处小至 **2 px** 的误差）。
- **部分早期测试机构数据：** **Stripe**（Harbor 原型首次加载 `4.5s → 1.3s`，回访流量 `~5 MB → <0.1 MB`）；**Klarna**（盲测重放 9 起线上调查，Opus 5.6 Medium 全胜 Opus 5.5 且错误／无依据宣称仅约三分之一）；**Mozilla**（在经大量扫描的 Firefox 代码中找出新漏洞）；**JetBrains**（IntelliJ IDEA monorepo 问答 `217/220` vs. `192`）；**Tenable**（攻击路径排序轮数 `6–9` 轮 vs. `16–24` 轮）；**Box**（临床试验预算报告 `90.6%` vs. `86.9%`）；**Wakefield**（找到 **75.4%** 已知仓库漏洞 vs. **46%**）；**Factory**（Sonnet 5.6 Medium 追平 High 且每次输出 Token 减少约 45%）；**AlphaSense**（Sonnet 5.6 以约一半时间在 FrontierFinance 追平 Opus 5.5）；**Cosmon**（构建完整 WebAssembly 汇编器 JIT 运行时，达成 **2,000 倍加速**，远超其他模型约 200 倍上限）。

---

## 5. 对齐指标与自动化行为稽核

在 Anthropic 的自动化行为稽核中，两款模型在 **11 项对齐指标中有 10 项**追平或超越所有前代 Claude 模型。评测指标亦从平均分改为报告**评分达 7/10 以上的测试记录占比**（代表严重行为问题的阈值）。

<figure class="mfig"><img src="/images/claude-opus-5-6-sonnet-5-6/fig02-alignment-metrics.zh-hans.svg" alt="Sonnet 5.5、Opus 5.5、Mythos 5.2、Sonnet 5.6 与 Opus 5.6 在违反宪章行为与代码任务不诚实率上的对比柱状图" width="960" height="460" loading="lazy" /><figcaption>FIG 04 // 自动化行为稽核结果（System Card 图 6.4.1.A 与 6.5.4.3.A）：评分达 7/10 以上的记录百分比（±95% 置信区间），数值越低越佳。</figcaption></figure>

| 评测项目（System Card 编号） | Sonnet 5.5 | Opus 5.5 | Mythos 5.2 | **Sonnet 5.6** | **Opus 5.6** |
| :--- | ---: | ---: | ---: | ---: | ---: |
| **违反宪章行为**（`Fig. 6.4.1.A`，±95% CI） | 4.95%（±0.430） | 2.34%（±0.275） | 1.68%（±0.275） | **0.63%**（±0.145） | **0.52%**（±0.130） |
| **代码任务不诚实率**（`Fig. 6.5.4.3.A`，默用泄露答案，±95% CI） | 11.72%（±5.700） | 17.34%（±5.935） | 19.69%（±7.030） | **3.28%**（±3.280） | **3.28%**（±3.050） |

---

## 6. 安全防护与前沿风险阈值（RSP CB-2）

Opus 5.6 的外部评测机构包含 **UK AI Security Institute**、**10a Labs**、**Frontier Design Group** 与 **METR**。当安全分类器触发时，系统通常会将请求**重定向至较早期模型**，唯独**有害图像**会直接拒绝、不予重定向。

<figure class="mfig"><img src="/images/claude-opus-5-6-sonnet-5-6/official-safeguards-diagram.avif" alt="Anthropic 官方发布的 Opus 5.6 与 Sonnet 5.6 安全防护机制说明图" width="1440" height="1335" loading="lazy" /><figcaption>FIG 05 // Anthropic 官方安全防护总览：说明生物、网络安全、密码学、LLM 预训练研究与有害图像五大领域的触发与重定向机制。来源：<a href="https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6" target="_blank" rel="noopener noreferrer">Anthropic</a>。</figcaption></figure>

| 防护领域 | 涵盖模型 | 重定向目标 | 触发阈值／范畴 | 预估会话触发率 |
| :--- | :--- | :--- | :--- | ---: |
| **生物安全（RSP CB-2）** | Opus 5.6（达 **CB-2**）；Sonnet 5.6（首款配备生物防护的 Sonnet，低于 CB-2） | Opus 5.6 → Opus 5；Sonnet 5.6 → Sonnet 5.5 | 病毒学、毒理学、分子设计与进阶生物研究（Opus 5.6 公开发布曾为强化此防护而延后） | `<0.5%` |
| **网络安全** | Opus 5.6 与 Sonnet 5.6 | 较早期模型（与 5.5 相同分类器） | 恶意代码分析、红队演练、逆向工程、渗透测试、漏洞利用编写。*Defense Access 层级*误报减少 **≥60%**。 | `<0.5%` |
| **密码学与进阶数学** | Opus 5.6 与 Sonnet 5.6 | Opus 5.5 / Sonnet 5.5 | 密码学、数论、复杂度理论、量子算法等多数研究；部分代数几何与组合数学（因 Anthropic 与 OpenAI 发现互联网加密算法的真实弱点） | `<0.1%` |
| **LLM 预训练研究** | **仅限 Opus 5.6**（两者均已训练限制相关知识） | Opus 5.5 | 预训练数据、Tokenizer、架构、优化器、扩展律及特定非标准芯片内核。**不阻挡**一般编程、传统机器学习、微调、RL 或标准加速器内核。 | `<0.1%` |
| **有害图像** | Opus 5.6 与 Sonnet 5.6（应用内） | **直接拒绝**（不重定向） | 成人内容、非自愿私密图像、CSAM／儿童性剥削图像 | `<0.1%` |

针对受监管的企业工作负载，Opus 5.6 在 Claude Platform 与合作云端提供**零数据保留（ZDR）**，Anthropic 建议（但不强制）搭配 **Enterprise Frontier Safeguards（EFS）**；自助式 API 除少数例外情况外保留数据 30 天。

---

## 7. 关键术语与缩写对照表

- **RSP（负责任扩展政策）：** Anthropic 定义能力阈值与必备安全缓解措施的治理框架。
- **CB-2（化生武器能力阈值 2）：** RSP 中的风险阈值，代表未设防模型可能提供制造新型化生武器所需的稀缺专业知识。Opus 5.6 已达 CB-2，Sonnet 5.6 仍低于该阈值。
- **EFS（Enterprise Frontier Safeguards）：** 由客户密钥加密的存储与监测架构，可在不让 Anthropic 或云端人员查看内容的前提下执行自动化滥用检测。
- **ZDR（Zero Data Retention，零数据保留）：** 企业 API 条款，处理完成后不保留提示词与输出（对比自助 API 的 30 天保留）。
- **Thinking Effort（思考努力层级）：** 五档 API 控制参数（`Low`、`Medium`、`High`、`Xhigh`、`Max`），用于在延迟／成本与常驻推理深度间取舍。
- **Preserved vs. Summarized Thinking（保留 vs. 摘要思考）：** 跨对话轮次处理内部推理轨迹的两种模式，可选择完整保留状态或返回精简摘要。
- **Context Window（上下文窗口）：** 单次请求可输入的最大 Token 数量（两款 5.6 模型均为 `1,000,000`）。
- **Max Output Tokens（最大输出 Token）：** 单次响应可生成的 Token 上限（两款均为 `128,000`，含常驻思考消耗）。
- **FrontierCode 2.0：** 评估真实世界复杂软件工程任务的代理式编程基准测试。
- **AA Intelligence Index（v5.1）：** Artificial Analysis 跨多项评测汇总的通用智能综合指标。
- **Constitutional AI（宪章式 AI）：** Anthropic 的对齐方法，依据成文行为宪章训练模型并稽核其遵循程度。
- **Knowledge Cutoff（知识截止日）：** 模型预训练知识涵盖的最新时间点（两款均为 **2026 年 10 月**）。
- **SIDH（超奇异同源迪菲-赫尔曼）：** Anthropic 引述的后量子密钥交换协议示例，说明代数几何曾出乎意料地破解加密算法。
- **GCP（Google Cloud Platform）：** Google 云端平台（含 Vertex AI），两款 5.6 模型均已上线，且为 Opus 5.6 快速模式（每百万 Token `$8/$40`、速度最高 2.5 倍）的首发平台。
- **CI（Confidence Interval，置信区间）：** 统计误差范围（System Card 对齐图表采用 ±95% CI），用于表达自动化行为稽核估计比率的不确定性。

<p class="mfig-source-note"><span class="mfig-source-label">官方参考来源</span> <a href="https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6" target="_blank" rel="noopener noreferrer">Introducing Claude Opus 5.6 and Claude Sonnet 5.6</a> · <a href="https://www.anthropic.com/document/claude-opus-5-6-sonnet-5-6-system-card" target="_blank" rel="noopener noreferrer">System Card</a> · <a href="https://platform.claude.com/docs/en/models/overview" target="_blank" rel="noopener noreferrer">Models Overview</a> · <a href="https://platform.claude.com/docs/en/models/sonnet-5-6/migration-guide" target="_blank" rel="noopener noreferrer">Sonnet 5.6 Migration Guide</a> · <a href="https://platform.claude.com/docs/en/build-with-claude/preserved-thinking" target="_blank" rel="noopener noreferrer">Preserved Thinking Docs</a> · <a href="https://platform.claude.com/docs/en/build-with-claude/fast-mode" target="_blank" rel="noopener noreferrer">Fast Mode Docs</a> · <a href="https://www.anthropic.com/constitution" target="_blank" rel="noopener noreferrer">Claude's Constitution</a> · <a href="https://www.anthropic.com/news/updating-claudes-constitution" target="_blank" rel="noopener noreferrer">Updating Claude's Constitution</a> · <a href="https://www.anthropic.com/research/aligning-claude" target="_blank" rel="noopener noreferrer">Aligning Claude</a> · <a href="https://www.anthropic.com/news/expanding-safeguards-ai-research" target="_blank" rel="noopener noreferrer">Expanding Safeguards for AI Research</a> · <a href="https://www.anthropic.com/news/joint-statement-cryptography" target="_blank" rel="noopener noreferrer">Joint Statement on Cryptography</a> · <a href="https://www.anthropic.com/news/cyber-verification-program" target="_blank" rel="noopener noreferrer">Cyber Verification Program</a> · <a href="https://www.anthropic.com/news/life-sciences-verification-program" target="_blank" rel="noopener noreferrer">Life Sciences Verification Program</a> · <a href="https://www.anthropic.com/news/piloting-a-speed-limit" target="_blank" rel="noopener noreferrer">Piloting a Speed Limit</a> · <a href="https://www.anthropic.com/responsible-scaling-policy" target="_blank" rel="noopener noreferrer">Responsible Scaling Policy</a> · <a href="https://claude.com/resources/articles/claude-3d-builds" target="_blank" rel="noopener noreferrer">Claude 3D Builds</a> · <a href="https://claude.com/resources/articles/zero-data-retention-with-enterprise-frontier-safeguards" target="_blank" rel="noopener noreferrer">ZDR with EFS</a> — 所有链接于 2026 年 12 月 22 日验证 HTTP 200。</p>
