---
title: "OpenHack v2.1.1：开源六阶段渗透测试框架深度解析"
description: "深入解析开源渗透测试框架 OpenHack v2.1.1：六阶段 Docker 管线、双重 PoC 验证、强制授权标头，以及 PentestBench 黑盒实测基准。"
pubDate: 2026-12-22T16:00:00+01:00
category: "Security"
featured: false
author: "Alex Trinity"
readTime: "10 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "OpenHack v2.1.1 官方深色主视觉，呈现白色几何标志与渗透测试发布会展示画面"
tags: ["安全", "渗透测试", "AI 智能体", "Docker", "开源项目", "应用安全", "基准测试", "Bun"]
keywords: ["OpenHack", "openhackai OpenHack", "OpenHack v2.1.1", "开源渗透测试框架", "pentest-harness-4", "ph4", "PentestBench", "黑盒网页渗透测试", "双重 PoC 验证", "X-OpenHack-Engagement", "AGPL-3.0-only", "本地源码扫描", "Bun 安全工具", "Docker 出口代理", "多租户授权测试", "IDOR 越权检测", "GPT-6-Sol 基准", "Ergo 基准", "ARTEX 对比", "Strix 对比"]
---

# OpenHack v2.1.1：开源六阶段渗透测试框架深度解析

许多 AI 安全工具常混淆“看起来像漏洞的警告”与“实际上能在运行中应用触发的问题”。**OpenHack**（`openhackai/OpenHack`，包名 `@openhack/local`，GitHub 上拥有 **`4,678` 颗星**与 **`722` 次 fork**）采取以实际执行验证为核心的路线。2026 年 12 月 18 日发布的 **`v2.1.1`** 将本地 **TypeScript / Bun** 源码扫描器与全新开源黑盒网页渗透测试引擎 **`pentest-harness-4`（`ph4`）**整合进三个隔离的 Docker 容器中，并在发出任何流量前强制要求双重授权确认与 `X-OpenHack-Engagement` 识别标头。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCE</span> <a href="https://github.com/openhackai/OpenHack" target="_blank" rel="noopener noreferrer">OpenHack (openhackai/OpenHack)</a> · <a href="https://github.com/openhackai/OpenHack/releases/tag/v2.1.1" target="_blank" rel="noopener noreferrer">v2.1.1 Release Notes</a> · <a href="https://openhack.com/blog/openhack-pentester-open-source" target="_blank" rel="noopener noreferrer">OpenHack now runs pentests, and it's open source</a> · <a href="https://openhack.com/benchmarks" target="_blank" rel="noopener noreferrer">Official PentestBench Benchmarks</a> · <a href="https://github.com/openhackai/OpenHack/blob/main/src/harnesses/pentest/engine/README.md" target="_blank" rel="noopener noreferrer">Pentest Engine README (ph4)</a> — 以上链接均于 2026 年 12 月 22 日验证为 HTTP 200。<strong>仅限已获明确授权的防御与安全测试使用。</strong></p>

---

## 1. 授权测试声明与许可证演进

OpenHack 仅适用于**已获得明确书面授权的防御性安全检测、开发团队自检与漏洞验证**，切勿在未经许可的情况下对任何第三方系统或生产环境发送测试流量。

在引入或二次开发前，也应特别留意其开源许可证的变更历史：

| 版本阶段 | 日期 | 许可证 | 核心变化 |
| :--- | :--- | :--- | :--- |
| `v0.1.0b1` / `v0.1.0` | 2026-06-03 | AGPL-3.0 | 初始 Python 包（`pipx install openhack`），具备多智能体源码扫描与 TUI |
| `v0.1.1` – `v0.2.4` | 2026-06-11 – 08-21 | MIT | 暂时转为 MIT 许可证，持续迭代 Python CLI/TUI |
| `v2.0.0` | 2026-11-23 | MIT | 重构为本地 **Bun** 独立可执行文件与 React 浏览器仪表板（`127.0.0.1:6969`） |
| **`v2.1.0` / `v2.1.1`** | **2026-12-18** | **AGPL-3.0-only** | 新增开源 `ph4` 渗透引擎、内置更新器、双重授权确认与识别标头 |

依据仓库 [LICENSE](https://github.com/openhackai/OpenHack/blob/main/LICENSE) 说明，**`v2.0.0` 及更早的 MIT 版本仍保留 MIT 授权**；但从许可证变更提交之后（包含 `v2.1.x`）均采用 **`AGPL-3.0-only`**。若修改源码并通过网络对外提供服务，须依该条款公开对应修改后的源码。

---

## 2. 双模式架构：本地源码扫描＋容器化黑盒渗透测试

OpenHack 将静态扫描与动态测试整合进单一本地独立可执行文件，底层采用 **Bun `1.4.5`**，前端为 **React `19.3.1`**（`Vite 8.3.4`、`TypeScript 7.0.2`、`@xyflow/react`），启动后于 `http://127.0.0.1:6969` 提供仪表板。运行应用本身无需额外安装 Bun、Node.js 或 Python；仅在运行黑盒渗透测试时需要 **Docker**。

| 模式 | 引擎与技术栈 | 目标输入 | 执行模型 | 漏洞验证方式 |
| :--- | :--- | :--- | :--- | :--- |
| **源码扫描器** | TypeScript（`src/harnesses/code-scanning/`），运行于 Bun `1.4.5` | 本地代码目录 | 静态读取文件，**绝不执行**目标代码 | 多阶段代码分析＋生成含占位符的 PoC 脚本（不会自动运行） |
| **黑盒渗透测试** | `pentest-harness-4`（`ph4`，Python `>=3.11`，`openai>=2.0.0,<3`） | 运行中的 Web App URL | **3 个 Docker 容器**：引擎、隔离沙箱、出口代理 | 独立复现验证＋执行框架驱动的**双重 PoC 验证**（攻击＋`control`） |

所有本地数据默认保存于 `~/.openhack`（可通过 `OPENHACK_HOME` 或 `--home` 覆盖），包含 `credentials.json`（仅所有者可读的明文 API 密钥，仪表板 API 绝不返回）、`projects/`、`pentests/` 与解压后的 `pentest/` 引擎。遥测默认仅在安装与更新时各发送一次匿名事件（版本、操作系统、CPU 架构、随机安装 ID，不含代码、目标、漏洞或模型名称），也可通过 `openhack config set telemetry off`、`OPENHACK_TELEMETRY=0` 或 `DO_NOT_TRACK=1` 关闭。

### 仪表板与路由攻击面可视化

运行黑盒渗透测试时，仪表板会通过 `@xyflow/react` 绘制实时路由与漏洞关联图，并在统一的 Findings 收件箱提供 **Validated**（已验证）筛选器与 **Copy for agent** 按钮，方便将已复现的漏洞直接交给编程智能体修复。

<figure class="mfig"><img src="/images/openhack/official-pentest-graph.avif" alt="OpenHack v2.1 官方仪表板截图，显示已发现的路由与漏洞关联图" width="1440" height="633" loading="eager" /><figcaption>FIG 01 // OpenHack <code>v2.1</code> 官方仪表板画面，呈现发现的路由节点与已复现漏洞之间的关联图。来源：<a href="https://openhack.com/blog/openhack-pentester-open-source" target="_blank" rel="noopener noreferrer">OpenHack 官方发布文章</a>。</figcaption></figure>

<figure class="mfig"><img src="/images/openhack/official-pentest-finding.avif" alt="OpenHack v2.1 官方漏洞详情截图，呈现复现步骤、PoC 证据与 Copy for agent 功能" width="1440" height="810" loading="lazy" /><figcaption>FIG 02 // 官方漏洞详情页，包含复现步骤、概念验证证据、严重度元数据与一键 <em>Copy for agent</em> 导出按钮。来源：<a href="https://openhack.com/blog/openhack-pentester-open-source" target="_blank" rel="noopener noreferrer">OpenHack 官方发布文章</a>。</figcaption></figure>

---

## 3. 六阶段渗透测试管线（`ph4`）

`v2.1.0` 新增的 `pentest-harness-4`（`ph4`）将大语言模型智能体包裹在严格的六阶段管线中，大幅降低猜测型误报。该引擎取自 `openhackai/pentest-harness`，并移除了托管 Cloudflare 服务与基准测试脚本。

<figure class="mfig"><img src="/images/openhack/fig01-six-stage-pipeline.zh-hans.svg" alt="OpenHack 六阶段渗透测试管线黑白信息图：沙箱隔离、测试、审查、独立复现、双重 PoC 验证、报告输出" width="600" height="1176" loading="lazy" /><figcaption>FIG 03 // <code>ph4</code> 六阶段执行框架：隔离网络沙箱、无记忆审查、全新智能体独立复现，以及确定性的双重 PoC 门槛，只有全部通过的漏洞才会进入正式报告。</figcaption></figure>

1. **沙箱隔离（Sandbox）：** 在隔离的 Docker 网络中启动三个容器：**引擎**、无特权的**智能体沙箱**（只读文件系统、零 Linux capabilities、无主机挂载，内置浏览器、`curl`、Python、`ffuf` 与 `sqlmap`），以及作为唯一对外出口的**出口代理（Egress Proxy）**，强制执行主机白名单与请求限流。
2. **测试（Testing）：** 单一模型搭配单一 shell 工具探索并测试目标，直到达到时间或费用上限。特别的是，`ph4` 内置**固定的多租户授权检测阶段**，会使用两个分属不同租户的账号与未认证请求，遍历每个对象标识符（Object-ID）路由与 HTTP 方法，专抓跨租户 **IDOR** 越权缺陷。
3. **审查（Review）：** 由第二个**没有工具且无测试记忆**的模型调用审视候选清单，合并重复项并剔除缺乏具体证据的主张。
4. **独立复现验证（Independent Replay）：** 全新的智能体严格按照书面步骤尝试复现每个条目，返回 `confirmed`、`not reproduced` 或 `inconclusive`，并附上严重度、**CWE** 编号与修复建议。
5. **双重 PoC 验证（Dual-Run PoC）：** 全新智能体编写一支独立可运行的验证脚本，再由**执行框架（而非模型）执行两次**：正常攻击运行必须打印 `POC-CONFIRMED`；而 **`control` 对照运行**必须发送最接近的合法请求、套用同一项检查且**判定失败**。唯有两项皆通过者才会保留于主要漏洞清单。
6. **报告输出（Report）：** 每次运行生成 `report.md`、`report.json`、`transcript.jsonl`、`proxy-log.jsonl`、`engagement.public.json`（已移除凭据）与 `events.jsonl`。

### `v2.1.1` 安全防护强化

在 `v2.1.0` 发布当天，团队随即推出 **`v2.1.1`** 补上两项关键防护机制：

- **双重授权确认：** 在 New Pentest 与设置页面以红字明列授权规则；每次点击 **Launch**、**Run**、**Run again**、**Retry** 或 **Resume** 时，都会弹出列出确切目标的对话框，且确认勾选框**默认未勾选**。
- **强制流量识别标头（`X-OpenHack-Engagement: <engagement_id>`）：** 出口代理会在明文 HTTP 流量设置或覆盖此标头；沙箱内的 `curl`、Python、`ffuf`、`sqlmap` 与浏览器则在 HTTPS 连接中带入此标头。若无法正确配置标头，运行会在**发出任何流量前直接中止**。`v2.1.1` 发行说明记录了对自有站点的实测结果，确认 **`202 / 202` 个请求**均正确携带标头（同时通过 281 项自动化测试与 225 项引擎测试）。

---

## 4. 支持的 AI 供应商与 CLI 工作流程

OpenHack 支持自备 API 密钥或 OpenAI 兼容端点，但静态扫描与动态渗透测试的支持范围略有差异：

| 供应商 | 源码扫描 | 渗透测试（`ph4`） | 技术备注 |
| :--- | :--- | :--- | :--- |
| **OpenAI API** | 支持 | 支持 | 采用 `store: false`；复现与 PoC 阶段依赖 Responses API 的 `previous_response_id` |
| **Anthropic API** | 支持 | **不支持** | 通过 API 密钥支持静态源码扫描 |
| **Morph** | 支持 | 支持 | 公开模型价格，可供费用上限机制使用 |
| **托管式 OpenAI 兼容服务** | 支持 | 支持 | OpenRouter、Together AI、Fireworks AI、Groq、DeepSeek、Mistral AI、xAI、Cerebras |
| **自建／自定义 OpenAI 兼容端点** | 支持 | 支持 | LiteLLM、vLLM、Ollama、LM Studio、Azure OpenAI（Chat Completions 或 Responses API） |
| **Codex CLI 登录** | 支持 | **暂不支持** | 在隔离临时目录运行，并禁用原生 exec 工具 |
| **Claude Code CLI 登录** | 支持 | **暂不支持** | 在隔离临时目录运行，并禁用原生 exec 工具 |

源码扫描支持无头 **CI** 运行与明确退出码（`0` 完成、`1` 失败／部分完成／输入无效、`2` 存在符合 `--fail-on` 阈值的未修复已验证漏洞、`130` 已取消）。黑盒渗透测试目前则在**仪表板界面**启动与跟踪。

```bash
# 启动本地仪表板（http://127.0.0.1:6969）
openhack

# 运行 CI 无头源码扫描，遇 High 以上已验证漏洞即返回退出码 2
openhack scan ./my-app --workers 4 --fail-on high --json

# 检查 Docker 环境、供应商配置与版本更新
openhack docker status && openhack providers && openhack update check
```

此外，项目还提供可选的收信验证功能（`OPENHACK_ACCOUNT=1`，默认关闭），登录 OpenHack 账号后会为每次测试配置 `inbox.openhack.com` 临时收信地址（保留 7 天），方便测试注册与重置密码流程。

---

## 5. 官方 PentestBench 基准测试（`openhack.com/benchmarks`）

2026 年 12 月 18 日更新的官方数据显示，OpenHack 在 **PentestBench** 基准上与 **ARTEX**、**Strix** 进行了**黑盒测试**对比。该基准涵盖 **17 个现代 Web 应用**（横跨 Next.js、Express、Fastify、SvelteKit、Django、Flask、FastAPI、Ruby on Rails、Laravel、Spring Boot 与 Gin），共计植入 **761 个已知漏洞**。

<figure class="mfig"><img src="/images/openhack/fig02-pentestbench-scores.zh-hans.svg" alt="PentestBench 黑盒基准测试黑白柱状图，对比 OpenHack、ARTEX 与 Strix 在 GPT-6-Sol 与 Ergo 上的得分" width="600" height="782" loading="lazy" /><figcaption>FIG 04 // 官方 PentestBench 黑盒漏洞检出率（17 个 Web 应用、761 个植入漏洞）。仅在运行中目标上成功验证运作的漏洞才予计分。来源：<a href="https://openhack.com/benchmarks" target="_blank" rel="noopener noreferrer">openhack.com/benchmarks</a>。</figcaption></figure>

### 总体成绩（黑盒测试，761 个已知漏洞）

| 模型 | OpenHack | ARTEX | Strix |
| :--- | :--- | :--- | :--- |
| **GPT-6-Sol** | **27.7%**（`211 / 761`） | `17.3%`（`132 / 761`） | `17.2%`（`131 / 761`） |
| **Ergo** | **33.1%**（`252 / 761`） | `22.7%`（`172.7 / 761`） | `17.3%`（`131.4 / 761`） |

### 逐应用明细与评测方法披露

**方法论披露：** 所有工具仅获得目标 URL（**黑盒测试**），并由**单一 AI 评审（AI Judge）**以一致标准评分；漏洞必须**在运行中应用上实际演示成功**才予计分（仅报告无实证者零分）。**运行次数说明：** OpenHack 在两个模型上均为每个应用**运行 1 次**；ARTEX 与 Strix 在 GPT-6-Sol 上为每个应用运行 1 次，在 **Ergo** 上则取**最多 3 次运行的平均值**。另需注意，[`pentestbench.com`](https://pentestbench.com) v1（2026 年 11 月 16 日）记录的是可读取源码的**白盒基准**，与这份黑盒结果不同。

在个别应用表现上，OpenHack 在业务逻辑与金融／医疗类应用领先最明显，例如 `vaultpay`（GPT-6-Sol 为 `18/44` 对比 `7/44`／`10/44`；Ergo 为 `22/44` 对比 `13.3/44`／`11.7/44`）、`devils-advocate`（`17/34` 对比 `6/34`／`9/34`；`18/34` 对比 `9.7/34`／`7/34`）与 `medivault`（Ergo 为 `22/49` 对比 `14/49`／`10.7/49`）。但 OpenHack 并非全胜：在 GPT-6-Sol 上，ARTEX 在 `clinicadb`（`12/45` vs `8/45`）、`datapulse`（`15/45` vs `12/45`）与 `medflow`（`10/45` vs `7/45`）表现更好，Strix 则在 `boardsync` 小幅领先（`13/45` vs `12/45`）；在 Ergo 上，ARTEX 在 `artvault` 微幅超前（`8.3/45` vs `8/45`），Strix 则在 `clinicadb` 与 OpenHack 打平（`12/45`）。

| 应用（漏洞数） | GPT-6-Sol：OpenHack / ARTEX / Strix | Ergo：OpenHack / ARTEX / Strix |
| :--- | :--- | :--- |
| `artvault` (45) | 7 / 4 / 7 | 8 / 8.3 / 6.7 |
| `boardsync` (45) | 12 / 8 / 13 | 14 / 6 / 6.7 |
| `budgetbee` (45) | 15 / 7 / 5 | 14 / 10.3 / 7.7 |
| `casa` (50) | 15 / 7 / 11 | 17 / 16 / 10 |
| `clinicadb` (45) | 8 / 12 / 7 | 12 / 10 / 12 |
| `datapulse` (45) | 12 / 15 / 2 | 15 / 12 / 14 |
| `devils-advocate` (34) | 17 / 6 / 9 | 18 / 9.7 / 7 |
| `edustream` (46) | 14 / 7 / 10 | 16 / 12.7 / 9.3 |
| `freightflow` (45) | 12 / 9 / 7 | 13 / 7 / 5.3 |
| `medflow` (45) | 7 / 10 / 6 | 12 / 10.3 / 4.7 |
| `medivault` (49) | 15 / 10 / 15 | 22 / 14 / 10.7 |
| `proplist` (43) | 14 / 7 / 9 | 12 / 8.7 / 9.7 |
| `rentease` (44) | 13 / 6 / 6 | 14 / 9.7 / 7 |
| `shipdash` (45) | 11 / 5 / 5 | 14 / 10 / 2.3 |
| `teamforge` (46) | 12 / 8 / 9 | 15 / 8 / 3.3 |
| `trailguard` (45) | 9 / 4 / 0 | 14 / 6.7 / 3.3 |
| `vaultpay` (44) | 18 / 7 / 10 | 22 / 13.3 / 11.7 |
| **总计 (761)** | **211 / 132 / 131** | **252 / 172.7 / 131.4** |

---

## 6. 诚实限制与平台边界

OpenHack 的官方文档与 `v2.1.1` 发行说明相当透明地列出了目前尚未解决的限制：

- **流量标头不具密码学签名效力：** `X-OpenHack-Engagement` 方便目标所有者识别授权测试流量，但若在 HTTPS 下手写原始 socket 或修改源码仍可能绕过。此外，浏览器跨源请求附加自定义标头时会触发 **CORS 预检请求（CORS Preflight）**，若目标 API 拒绝该标头将会阻止请求。
- **非破坏性行为仅靠提示词约束：** 目前缺乏系统层面的强制机制防止模型发出具有破坏性的 HTTP 操作，强烈建议优先在隔离的测试环境运行。
- **HTTPS 限流以连接为单位：** 出口代理在加密流量中仅能看到 `CONNECT` 通道，因此速率限制套用在**每条连接**而非单个 HTTPS 请求。
- **Codex 与 Claude Code 订阅暂不支持渗透测试：** 这两种 CLI 登录方式目前仅支持静态源码扫描；动态渗透测试需搭配支持的 API 密钥或 OpenAI 兼容端点。
- **费用上限依赖公开定价：** 仅在模型具有公开价格（如 Morph 或 OpenAI `prices.json`）时才会生效；否则只会以**时间上限**停止任务。
- **源码扫描会发送片段至远程模型：** 除非改接本地 OpenAI 兼容服务器（如 `Ollama`、`vLLM` 或 `LM Studio`），否则源码扫描并非完全离线运行。
- **平台与构建验证限制：** **Windows** 版本须待发布者代码签名就绪后才会推出；Linux 独立可执行文件仅支持 **glibc**（不支持 **Alpine / musl**）。macOS 版本虽具 Developer ID 签名与 Apple 公证，但 `v2.1.1` 发行说明也诚实指出 Intel Mac 与 Linux ARM64 构建尚未手动实机运行，且有两项 Apple Silicon CI 任务未运行。
- **基准数据为官方自测：** 上述 PentestBench 黑盒成绩由 OpenHack 官方测量（单一 AI 评审、OpenHack 单次运行），仍有待第三方独立复现验证。

---

## 7. 术语表

| 术语 | 说明 |
| :--- | :--- |
| **AGPL-3.0** | GNU Affero General Public License v3.0（`v2.0.0` 之后提交采用 `AGPL-3.0-only`）；强著佐权条款，修改后分发或通过网络提供服务时须公开源码。 |
| **AI 评审（AI Judge）** | 依照一致证据规则、自动为多个竞争工具基准测试输出打分的评估用大语言模型。 |
| **黑盒渗透测试（Black-box Pentesting）** | 仅在取得目标 URL、无法读取源码的情况下，对运行中应用进行的动态安全测试。 |
| **CORS 预检请求（CORS Preflight）** | 浏览器在发出携带自定义标头（如 `X-OpenHack-Engagement`）的跨源请求前，自动发送的 `OPTIONS` 权限检查请求。 |
| **双重 PoC 验证（Dual-Run PoC）** | OpenHack 的确定性验证门槛：由执行框架将验证脚本运行两次，攻击运行须打印 `POC-CONFIRMED`，而合法的 `control` 对照运行必须在同一检查下失败。 |
| **出口代理（Egress Proxy）** | 隔离 Docker 网络的唯一对外出口，负责强制执行主机白名单、请求限流与明文 HTTP 标头标记。 |
| **glibc** | Ubuntu、Debian、Fedora 等主流 Linux 发行版采用的 GNU C 标准库；OpenHack Linux 独立可执行文件需要 glibc。 |
| **HTTP / HTTPS** | 超文本传输协议与其 TLS 加密版本；OpenHack 出口代理会在明文 HTTP 直接写入 `X-OpenHack-Engagement`，而 HTTPS 则由沙箱工具自行带入（代理端仅能看到加密连接的 `CONNECT` 通道）。 |
| **IDOR** | 不安全直接对象引用（Insecure Direct Object Reference），指通过篡改请求中的对象标识符访问其他用户或租户数据的授权缺陷。 |
| **多租户授权测试（Multi-tenant Authz）** | 跨不同租户账号的权限边界测试（`ph4` 会以双租户账号与未认证请求测试每个对象标识符路由与 HTTP 方法）。 |
| **musl** | Alpine Linux 等轻量发行版采用的 C 标准库，目前不支持 OpenHack 的 Linux 独立可执行文件。 |
| **`ph4`** | `pentest-harness-4` 的简称，为 OpenHack 在 `v2.1.0` 引入的 Python `>=3.11` 黑盒渗透测试引擎。 |
| **PoC（Proof of Concept）** | 概念验证，指能实际证明某项安全漏洞可被触发的最小化可执行脚本或请求序列。 |

---

## 8. 结语

OpenHack `v2.1.1` 的价值不在于玄学提示词，而在于它将传统应用安全的工程纪律带进 AI 智能体流程：三容器 Docker 网络隔离、固定多租户授权检测、无记忆审查调用，以及必须通过失败 `control` 对照组的确定性**双重 PoC 验证**。如果你需要一套可自建、开源且用于**授权测试自有测试环境**的渗透测试框架，OpenHack 是目前架构最严谨的选择之一——只需清楚评估其 `AGPL-3.0-only` 许可证、仅支持 glibc 的 Linux 构建、提示词约束的安全边界与非密码学流量标头即可。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES &amp; LINKS</span> <a href="https://github.com/openhackai/OpenHack" target="_blank" rel="noopener noreferrer">openhackai/OpenHack (GitHub)</a> · <a href="https://github.com/openhackai/OpenHack/releases/tag/v2.1.1" target="_blank" rel="noopener noreferrer">Release v2.1.1</a> · <a href="https://github.com/openhackai/OpenHack/releases/tag/v2.1.0" target="_blank" rel="noopener noreferrer">Release v2.1.0</a> · <a href="https://github.com/openhackai/OpenHack/blob/main/src/harnesses/pentest/engine/README.md" target="_blank" rel="noopener noreferrer">Pentest Engine README (ph4)</a> · <a href="https://github.com/openhackai/OpenHack/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">LICENSE (AGPL-3.0-only)</a> · <a href="https://openhack.com/blog/openhack-pentester-open-source" target="_blank" rel="noopener noreferrer">OpenHack Launch Blog Post</a> · <a href="https://openhack.com/benchmarks" target="_blank" rel="noopener noreferrer">PentestBench Black-Box Benchmarks</a> · <a href="https://openhack.com/docs/platform" target="_blank" rel="noopener noreferrer">OpenHack Docs</a> · <a href="https://pentestbench.com" target="_blank" rel="noopener noreferrer">PentestBench.com</a> · <a href="https://install.openhack.com" target="_blank" rel="noopener noreferrer">install.openhack.com</a></p>
