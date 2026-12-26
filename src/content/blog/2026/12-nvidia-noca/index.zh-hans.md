---
title: "NVIDIA-Labs Open Computer Agent (NOCA)：五大安全控制与单次尝试基准测试解析"
description: "深度拆解 NVIDIA 开源电脑操作代理框架 NOCA（Apache-2.0）：三域 OpenShell 隔离架构、Ed25519 签名目标控制器、对抗 TOCTOU 与重放风险的五大确定性安全控制，以及 OSWorld、WebArena-Verified、MyPCBench、WeaveBench 完整单次尝试成绩。"
pubDate: 2026-12-26T15:10:00+01:00
category: "AI Agents"
tags: ["NVIDIA", "Computer Use", "AI Agents", "Security", "Sandboxing", "Benchmarks", "Open Source"]
featured: false
author: "Alex.Hsiao"
readTime: "12 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "NVIDIA-Labs Open Computer Agent (NOCA) 专文封面图，呈现官方三域安全架构图"
---

# NVIDIA-Labs Open Computer Agent (NOCA)：五大安全控制与单次尝试基准测试解析

多数**电脑操作代理（Computer-Use Agent，简称 CUA）**——即能像人类一样操作图形桌面、浏览器与终端的 AI 代理——仍将“规划”与“权限”塞进同一个进程。只要该进程同时握有模型 **API**（应用程序接口）密钥、外部服务凭据与未隔离的桌面**虚拟机（VM）**，一次提示词注入或过期截图点击，就可能引发难以挽回的副作用。NVIDIA 于 2026 年 12 月以 Apache-2.0 协议开源的 **NVIDIA-Labs Open Computer Agent（`NVIDIA/NOCA`）**（`v0.0.1` 于 12 月 16 日发布，`v0.0.2` 于 12 月 23 日发布），采取了更严谨的系统设计：**将“提议”与“授权”彻底分离**。大语言模型（LLM）只在受限的**沙箱（Sandbox）**内提出计划、操作步骤与完工评估；至于要动用哪把凭据、动作是否仍对应最新画面、以及任务何时才算完成，则全部交由模型外部的确定性代码裁决。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/NVIDIA/NOCA" target="_blank" rel="noopener noreferrer">NVIDIA/NOCA (GitHub)</a> · <a href="https://arxiv.org/abs/2612.29645" target="_blank" rel="noopener noreferrer">NVIDIA-Labs Open Computer Agent (NOCA): Secure, Scalable Computer Use (arXiv:2612.29645)</a> · <a href="https://research.nvidia.com/ai-security/five-controls-help-keep-computer-use-agents-within-scope" target="_blank" rel="noopener noreferrer">Five Controls That Help Keep Computer-Use Agents Within Scope (NVIDIA Research Blog)</a> · <a href="https://docs.nvidia.com/noca/docs/overview" target="_blank" rel="noopener noreferrer">NVIDIA NOCA Official Docs</a></p>

---

## 1. 仓库现状与核心技术栈

截至 2026 年 12 月 26 日，`NVIDIA/NOCA` 在 GitHub 上已累积 **13,210 Stars**、**1,158 Forks** 与 **121 个未关闭 Issue**（Apache License 2.0）。代码结合了以 **Pydantic AI** 打造的 Python 代理运行时（`agent/`，约 5.39 MB）、以 **Go/Cobra** 编写的 **CLI**（命令行界面）与主机路由器（`cmd/`、`internal/`、`main.go`，约 4.02 MB，需 Go `1.26.12`），以及 **MDX**（可嵌入 JSX 组件的 Markdown）文档（`hosted_docs/`，约 1.07 MB）。官方容器镜像发布于 `ghcr.io/nvidia/noca`（基底为 `nvcr.io/nvidia/base/ubuntu:24.04`），签名位于 `ghcr.io/nvidia/noca/signatures`，镜像本身不包含任何模型权重。

| 版本 | 发布日期 (UTC) | 主要更新内容 |
| --- | --- | --- |
| **`v0.0.1`** | 2026-12-16 | 首次公开发布：CLI 可执行文件（`linux_amd64`、`linux_arm64`、`darwin_amd64`、`darwin_arm64`）、已签名控制器归档包（Linux x86\_64/arm64、macOS arm64、Windows）、`install.sh`、`install-agent-skill.sh`、`agent-image.json` 与 **SPDX**（Software Package Data Exchange）格式的 **SBOM**（软件物料清单）。 |
| **`v0.0.2`** | 2026-12-23 | 新增对 Qwen、DeepSeek、Kimi、GLM、Gemma、Nemotron 与 Inkling 指定版本的自动模型兼容性设置、畸形参数恢复机制、`noca sandbox config set / view / reset`、`noca task start --model-config <file>`、增量事件轮询（`noca task events --after <seq>`）、仓库内置 Codex 测试框架（`noca-codex:local`）、Linux X11 重绘与坐标映射修复（含 Qwen3.5 35B A3B 与 Qwen3.6）、Multipass cloud-init stdin 修复，以及控制器运行时 SBOM。 |

---

## 2. 三域架构：把“提议”留在沙箱，把“权限”留在外面

NOCA 将执行环境划分为三个互不混用的信任域，彼此通过明确验证过的通道通信，而非共享文件系统或环境变量。

<figure class="fig">
  <img src="/images/nvidia-noca/official-fig01-architecture.avif" alt="NVIDIA Research 官方 NOCA 三域安全架构图，展示 Operator Host、OpenShell Agent Sandbox 与 Target VM 控制器" width="1280" height="401" loading="lazy" />
  <figcaption>图 1 — NVIDIA-Labs Open Computer Agent (NOCA) 官方三域架构图：操作者主机中介凭据与审批、OpenShell 沙箱在零主机密钥下运行模型循环，目标 VM 则暴露经过验证的控制器。来源：<a href="https://research.nvidia.com/ai-security/five-controls-help-keep-computer-use-agents-within-scope" target="_blank" rel="noopener noreferrer">Five Controls That Help Keep Computer-Use Agents Within Scope</a>。</figcaption>
</figure>

### 域 1：操作者主机（Operator Host，独占所有凭据）

操作者主机运行 Go/Cobra `noca` CLI、**OpenShell** 网关（通过 **mTLS** 双向传输层安全协议与自建网关 **CA** 证书颁发机构建立身份），以及主机凭据库（`~/.noca`，底层为操作系统（OS）Secret Service 或无头 `systemd-creds --user`）。三个主机中介服务完全位于沙箱之外：

- **模型路由器（Model Router）：** 沙箱只提交逻辑模型别名（`noca/planning`、`noca/general`）与允许的请求路径；主机再补上供应商 API 密钥与上游模型 ID，并可选配 **NeMo Guardrails** 输入检查。
- **工具中继（Tool Relay）：** 调用外部 **MCP**（Model Context Protocol）工具时，沙箱送出带精确参数的签名调用；主机验证签名、一次性随机数（nonce）、对等进程、授权范围与单次人工审批后，才附加 **OAuth**（开放授权）或认证头。结果不确定时会记录为 `unknown` 且**绝不自动重试**。
- **文件传输中介（Transfer Broker）：** 沙箱提出源路径与目标路径；主机检查路径限制、清单、大小上限与覆盖审批后，再以主机持有的 **SSH**（Secure Shell）凭据通过 **SFTP**（SSH 文件传输协议）搬移文件。

### 域 2：代理沙箱（`NVIDIA/OpenShell`）

沙箱内部以 **NVIDIA OpenShell** 强制套用文件系统、进程与网络出站白名单（Egress Allowlist），运行基于 Pydantic AI 的 `noca-agent`（`python -m noca_agent`）。沙箱**绝不持有**模型 API 密钥、工具 OAuth 令牌或目标主机 SSH 凭据。原生多角色代理循环包含：

1. **Planner（规划器）：** 将用户目标拆解为带明确需求的类型化任务图（Typed Task Graph）。
2. **Executors（执行器，三种资源隔离配置）：**
   - `computer_use` — 保留桌面、终端与工作区（截图、无障碍树、鼠标键盘、文件传输）。
   - `browser_use` — 保留桌面（Chromium 导航、标签页、页面状态、索引元素、剪贴板、下载）。
   - `terminal_use` — 保留终端与工作区（Shell 命令、文件操作、本地任务命令）。
3. **Assessor（评估器）：** 根据已记录的证据逐项评估需求是否达成（与规划器共享模型配置）。

### 域 3：目标机器（托管 VM 或 BYOVM）

目标机器可以是托管的 Multipass Ubuntu 24.04 克隆镜像（`noca-vm-base`，每台克隆机都会轮换 SSH、**VNC**（Virtual Network Computing，虚拟网络计算）与服务凭据），或是通过 SSH 注册的 **BYOVM**（自备虚拟机，Bring Your Own VM）。控制器包以 **Ed25519** 椭圆曲线数字签名封装（`noca-service-package-manifest+jws`，JSON Web Signature），Linux 默认安装于 `/opt/noca/services`（macOS 为 `~/.noca/services`，Windows 为 `<TEMP>/noca-services`）：

- **电脑控制器（`:8000`）：** 将操作绑定至保留的 `state_id` 与视觉/语义目标；在受理与租约阶段检查代次/纪元计数，派发前执行实时预检（窗口焦点、几何位置与遮挡状态）。
- **浏览器控制器（`:8001`）：** 绑定至 `session_id`、当前标签页与元素索引；无法解析的索引直接拒绝。*（论文备注：网页 **DOM**（Document Object Model，文档对象模型）本身未做版本控制。）*
- **终端控制器（`:8002`）：** 绑定命令与文件参数，并以 `operation_id` 追踪异步作业。*（无过期检查，直接对当前 Shell 状态执行。）*

---

## 3. 五大确定性安全控制

NVIDIA Research 博客与论文在威胁模型中明确假设：**代理沙箱可能因提示词注入或恶意内容而完全沦陷**，并据此设计五项确定性控制。

<figure class="fig">
  <img src="/images/nvidia-noca/fig01-five-controls.zh-hans.svg" alt="NOCA 五大确定性安全控制对应三域架构图：操作者主机、OpenShell 沙箱与目标 VM" width="600" height="840" loading="lazy" />
  <figcaption>图 2 — NOCA 五项安全控制在三个信任域的对应关系：操作者主机负责权限分离与精确调用审批，OpenShell 沙箱负责对账不重放与证据门控完工，目标 VM 则执行观测绑定动作。</figcaption>
</figure>

1. **权限分离（Separation of Authority）：** 主机密钥绝不进入沙箱；中继工具调用与审批都绑定精确参数，沙箱仅能连接至已配对目标的控制器与声明的出站白名单。
2. **观测绑定动作（Observation-Bound Actions）：** 通过**乐观并发控制（Optimistic Concurrency Control）**——源自数据库的版本校验模式，唯有执行当下的版本仍与先前观测一致才允许写入——缓解 **TOCTOU**（检查到使用间的竞态条件，Time-of-Check to Time-of-Use）。每次桌面观测都带有 `state_id`、代次与纪元编号；若窗口焦点、几何位置或遮挡在派发前改变，`:8000` 会拒绝该操作并要求重新观测。
3. **对账而非重放（Reconciliation Instead of Replay）：** 批次中的每一步在派发前都会先写入数据库检查点。许多界面操作（点击、付款、发信）先天不具**幂等性（Idempotency）**——重复执行可能产生重复副作用——因此在遭遇中断后，运行时会把结果不明的动作标记为未解决，改以重新观测或人工确认进行对账，而非盲目重放。
4. **精确调用审批（Exact-Call Approvals）：** 人工审批严格绑定至特定的工具调用与参数；若是桌面操作，还会一并绑定观测当下的 `state_id`。若恢复执行时目标状态已变动，待审批请求会自动失效；主机中继的工具审批则仅限单次使用。
5. **证据门控完工（Evidence-Gated Completion）：** 唯有所有已满足的计划需求都引用了合格且已记录的观测证据（截图、页面状态或命令输出），且没有任何未解决的动作时，运行时才会接受任务完工。

### 安全测量配置与诚实限制

<figure class="fig">
  <img src="/images/nvidia-noca/official-fig02-measurement.avif" alt="NVIDIA Research 官方 NOCA 安全测量架构图，呈现主机、沙箱与目标端的控制边界验证" width="1200" height="331" loading="lazy" />
  <figcaption>图 3 — NVIDIA Research 官方安全测量配置图，验证沙箱内代理提议与目标端实际执行之间的强制边界。来源：<a href="https://research.nvidia.com/ai-security/five-controls-help-keep-computer-use-agents-within-scope" target="_blank" rel="noopener noreferrer">Five Controls That Help Keep Computer-Use Agents Within Scope</a>。</figcaption>
</figure>

NVIDIA 在论文与博客中坦率区分“确定性代码能保证的事”与“仍属于模型判断或未版本化的部分”：

- **引用资格 vs. 语义证明：** 在控制项 5 下，运行时只验证“所引用的观测 ID 是否合格且真实记录”；至于该张截图在*语义上是否真的证明了需求达成*，仍取决于 LLM 评估器的判断。
- **各控制器版本化强度不同：** 乐观并发检查（`state_id`、代次、纪元与焦点/几何/遮挡预检）完整保护 `:8000` 桌面控制器；`:8001` 浏览器控制器仅验证元素索引是否可解析而非整个页面版本；`:8002` 终端控制器则无过期检查。
- **入口模式保证差异（论文表 8）：** 只有 **Native** 原生代理循环具备全部八项安全属性与原生人工审批；**Lite** 模式（不含模型循环的直接调用）、**Codex** 框架与直接 HTTPS 请求都会折中部分属性。

| 安全属性（论文表 8） | Native | Lite | Codex | Direct Request |
| --- | :---: | :---: | :---: | :---: |
| P1. 主机凭据不进沙箱 | Yes | Yes | Yes（无工具中继） | — |
| P2. 中继完整性 | Yes | — | — | — |
| P3. 仅限已配对目标 | Yes | Yes | Yes | — |
| P4. 出站白名单 | Yes | Yes | Yes | — |
| P5. 对等端身份验证 | Yes | Yes | Bearer token | Bearer token |
| P6. 已验证产物 | 镜像与控制器 | 镜像与控制器 | 仅控制器 | 控制器（若经 CLI） |
| P7. 拒绝过期动作/不重放 | 两者皆有 | 拒绝过期；报告不明 | 拒绝过期 | 拒绝过期 |
| P8. 证据门控完工 | Yes | No | No | No |
| 原生人工审批 | Yes | None | None | None |

*备注：* **Bearer token**（持有者令牌）是一种“谁持有谁就能访问”的凭据，不会将请求绑定至特定的对等端证书。

---

## 4. 平台支持与官方快速开始命令

NOCA 主机支持 **Linux**（`amd64` / `arm64`）、**Apple Silicon macOS**（Colima + Multipass + Cosign）以及通过 **WSL2**（Windows Subsystem for Linux 2）的 **Windows**（需启用 `systemd` 与 Linux Docker 引擎，并以 `byovm` 通过 SSH 注册外部 Ubuntu X11 桌面）。目标控制器支持 Linux（`amd64`、`arm64`）、macOS（`arm64`）与 Windows（`amd64`）。主机先决条件包含 Docker、Cosign（验证镜像签名）、Multipass（Linux/macOS 托管 VM）、`lsof`、`curl`、`tar` 与 `sha256sum`。

```bash
# 1. 安装 CLI（替换为对应发布标签，例如 v0.0.1 或 v0.0.2）
NOCA_TAG=v0.0.2
curl -fsSL "https://github.com/NVIDIA/NOCA/releases/download/$NOCA_TAG/install.sh" | NOCA_INSTALL_VERSION="$NOCA_TAG" sh
export PATH="$HOME/.local/bin:$PATH"
noca version

# 2. 配置 Linux 凭据库（macOS 可跳过）并启动 OpenShell 网关
noca credentials configure --backend secret-service
noca credentials doctor
noca gateway start
noca gateway status

# 3. 配置模型供应商与逻辑路由
noca router provider create --name docs-nvidia --type nvidia \
  --base-url https://integrate.api.nvidia.com --from-existing
noca router route add --alias noca/planning --provider docs-nvidia --model "$PLANNING_MODEL" --timeout 600
noca router route add --alias noca/general --provider docs-nvidia --model "$GENERAL_MODEL" --timeout 600
noca router start

# 4. 创建 Ubuntu 24.04 桌面目标（BYOVM/WSL2 改用 `noca vm add --service-tag "$NOCA_TAG"`）
noca vm create --service-tag "$NOCA_TAG"
noca vm list

# 5. 创建并配对 OpenShell 代理沙箱
noca sandbox create --name docs-native --base-tag "$NOCA_TAG" --pull-policy always
noca sandbox link docs-native "$TARGET_VM"
noca router probe docs-native

# 6. 运行并检查持久化任务
noca task start docs-native --task-id docs-screenshot-1 \
  --query 'Take a screenshot of the current desktop and describe what is visible.'
noca task status docs-native --task-id docs-screenshot-1
noca task events docs-native --task-id docs-screenshot-1 --after 0
```

其余常用生命周期命令（论文表 23）包括 `noca task pause`、`noca task stop`、`noca task respond`（回复或审批特定请求 ID）、`noca task inject`（中途补充指示）与 `noca task result`。

---

## 5. 官方单次尝试基准测试完整成绩

NOCA 公布的所有基准测试均采用**每题单次尝试（1 attempt per task），不使用 Best-of-N 挑优**（Best-of-N 指对同一题多次采样并取最高分，往往会高估真实单次执行的表现）。

<figure class="fig">
  <img src="/images/nvidia-noca/fig02-official-benchmarks.zh-hans.svg" alt="NOCA 在 OSWorld 1.0、OSWorld 2.1、WebArena-Verified、MyPCBench 与 WeaveBench 五大基准测试的单次尝试横条图" width="600" height="716" loading="lazy" />
  <figcaption>图 4 — NOCA 在五大电脑操作与代理基准测试的官方单次尝试成绩总览（论文表 11–17）。深色条代表 NOCA 主要指标，浅灰条代表平均部分得分，中灰条代表已公开基线。</figcaption>
</figure>

### 五大测试套件总览

| 基准测试 | 模型 | 题数 | 指标 | 成绩 |
| --- | --- | ---: | --- | ---: |
| **OSWorld 1.0** | Claude Opus 5.5 | 360 | 完全成功（平均部分得分） | **88.1% (90.8%)** |
| **OSWorld 2.1** | Claude Opus 5.5 | 108 | 完全成功（平均部分得分） | **44.4% (83.0%)** |
| **WebArena-Verified** | Claude Opus 5.5 | 678 / 812 | 通过率 | **76.4%** |
| **MyPCBench** | Claude Opus 4.8 | 184 | 完美任务率 | **63.6%** (117/184) |
| **MyPCBench** | GPT-5.6-sol | 184 | 完美任务率 | **60.3%** (111/184) |
| **WeaveBench** | Claude Opus 4.7 | 114 | 通过率（score >= 0.80） | **42.1%**（平均 0.666） |

### OSWorld 1.0 各领域明细（论文表 11 — Claude Opus 5.5，360 题）

| 领域 | 题数 | 完全成功 | 平均部分得分 |
| --- | ---: | ---: | ---: |
| Chrome | 45 | 37 | 84.3% |
| GIMP | 26 | 26 | **100.0%** |
| LibreOffice Calc | 47 | 46 | 97.9% |
| LibreOffice Impress | 47 | 41 | 89.3% |
| LibreOffice Writer | 23 | 21 | 95.6% |
| 多应用协作（Multiple applications） | 93 | 74 | 86.1% |
| 操作系统（Operating system） | 24 | 23 | 95.8% |
| Thunderbird | 15 | 12 | 80.0% |
| VLC | 17 | 16 | 99.9% |
| VS Code | 23 | 21 | 91.3% |
| **总计** | **360** | **317** | **90.8%** |

### OSWorld 2.1 各类别明细（论文表 12 — Claude Opus 5.5，108 题；多选标签）

由于 OSWorld 2.1 单题可具备多个标签，各列题数加总大于 108。值得留意的是**平均部分得分（83.0%）**与**完全成功（44.4%）**之间存在明显落差，显示长程验证（如教程跟随与人机协作）仍有严格门槛。

| 类别 | 题数 | 完全成功 | 平均部分得分 |
| --- | ---: | ---: | ---: |
| 流式交互（Streaming interaction） | 6 | 4 | 76.4% |
| 隐式状态推理（Implicit state inference） | 43 | 21 | 83.4% |
| 动态环境（Dynamic environment） | 10 | 5 | 78.1% |
| 视觉或空间精度（Visual or spatial precision） | 45 | 22 | 83.5% |
| 多项目状态追踪（Multi-item state tracking） | 43 | 19 | 85.5% |
| 冲突消歧（Conflict disambiguation） | 39 | 16 | 78.8% |
| 多模态编辑（Multimodal editing） | 30 | 13 | 85.8% |
| 跨来源推理（Cross-source reasoning） | 46 | 16 | 81.3% |
| 教程跟随（Tutorial following） | 22 | 7 | 69.3% |
| 人机协作（Human in the loop） | 6 | 1 | 78.7% |

### WebArena-Verified 比较（论文表 13）

| 系统 | 题数 | 成功率 |
| --- | ---: | ---: |
| **NOCA（Opus 5.5）** | 678 | **76.4%** |
| NorthCUA-Pro | 812 | 73.9% |
| Kimi-K3 | 812 | 71.6% |
| GPT-6 Astra | 812 | 71.6% |
| Claude Opus 5.5 | 812 | 70.3% |

*评测说明：* NOCA 实际运行了 812 题中的 **678 题**，其余基线数字引自 NorthCUA 技术报告，比较百分比时应留意题目覆盖范围的差异。

### MyPCBench 比较与子集明细（论文表 14、15 — 184 题）

| 系统 | 完美任务数 | 完美任务率 |
| --- | ---: | ---: |
| **NOCA（Opus 4.8）** | **117** | **63.6%** |
| 自报 Opus 4.8 成绩 | 114 | 62.0% |
| **NOCA（GPT-5.6-sol）** | **111** | **60.3%** |
| OpenAI CUA（GPT-5.6-sol） | 102 | 55.4% |

| 任务集合 | 题数 | GPT-5.6-sol | Opus 4.8 |
| --- | ---: | ---: | ---: |
| Aggregation（聚合） | 20 | 12 | 15 |
| Contradiction（矛盾处理） | 16 | 7 | 6 |
| Counterfactual（反事实） | 9 | 3 | 1 |
| Computer use only（纯界面操作） | 20 | 19 | 13 |
| Hard applications（高难度应用） | 22 | 11 | 14 |
| Long horizon（长程任务） | 41 | 17 | 22 |
| Preference inference（偏好推断） | 11 | 5 | 7 |
| Retrieval（检索） | 14 | 11 | 9 |
| Situated action（情境行动） | 31 | 26 | 30 |
| **总计** | **184** | **111** | **117** |

### WeaveBench 比较与领域明细（论文表 16、17 — 114 题）

WeaveBench 通过门槛为 **score >= 0.80**。在同样使用 Opus 4.7 的条件下，NOCA 通过率略高于 Claude Code（42.1% vs. 41.2%），**平均分数则领先 0.134（0.666 vs. 0.532）**，优势集中在设计（60.0% vs. 40.0%）、空间与 3D（41.7% vs. 33.3%）以及文档（52.9% vs. 47.1%）；Claude Code 则在网页开发（53.3% vs. 40.0%）与 DevOps（50.0% vs. 41.7%）领先。

| 系统 | 通过率 | 平均分数 |
| --- | ---: | ---: |
| **NOCA（Opus 4.7）** | **42.1%** | **0.666** |
| Claude Code（Opus 4.7） | 41.2% | 0.532 |
| OpenClaw（Opus 4.7） | 35.1% | 0.482 |
| Hermes Agent（Opus 4.7） | 28.1% | 0.516 |
| Codex CLI（Opus 4.7） | 13.2% | 0.378 |
| Codex CLI（GPT-5.5） | 35.1% | 0.499 |

| 领域 | 题数 | NOCA | Claude Code |
| --- | ---: | ---: | ---: |
| Desktop（桌面） | 18 | 55.6% | 55.6% |
| Documents（文档） | 17 | 52.9% | 47.1% |
| Games（游戏） | 17 | 23.5% | 23.5% |
| Web development（网页开发） | 15 | 40.0% | 53.3% |
| Data analysis（数据分析） | 13 | 23.1% | 23.1% |
| DevOps | 12 | 41.7% | 50.0% |
| Spatial and 3D（空间与 3D） | 12 | 41.7% | 33.3% |
| Design（设计） | 10 | 60.0% | 40.0% |
| **总计** | **114** | **42.1%** | **41.2%** |

### 关键评测配置（论文表 24）

| 基准测试 | 运行日期 (2026) | Commit / 配置 | 技能与观测 | 评审/评估器 | 步数/时间上限 |
| --- | --- | --- | --- | --- | --- |
| **OSWorld 1.0** | 11 月 10 日 | `agent_2.0_thinking` (`eecbee7`) | 17 项技能；Opus 5.5（1M 上下文） | 规则式评估器 | 100 次预测 / 15h（并发 12） |
| **OSWorld 2.1** | 11 月 19 日 | `agent_updates_skills` (`b0b5351`) | 17 项技能；Opus 5.5 | 评审 Opus 4.5、模拟用户 GPT-4.1 | 500 次预测 / 15h（并发 12） |
| **WebArena-Verified** | 12 月 1 日 | `ac367dc` | 无技能；浏览器 + 截图 + 无障碍树 | 无 LLM 评审 | 500 次预测 |
| **MyPCBench** | 12 月 4–5 日 | `fd8af29` / `33db2c4` | 无技能；无无障碍树 | 评审 Gemini 3.1 Flash-Lite | 300 步 |
| **WeaveBench** | 12 月 7 日 | `33db2c4` | 无技能；Opus 4.7 | 评审 GPT-5 | 200 步 / 1h |

---

## 6. 工程要点小结

1. **安全边界应落在运行时架构，而非系统提示词。** 假设 OpenShell 沙箱随时可能被攻破，将凭据、审批与工具派发全部留在操作者主机，能从根本消除凭据泄露风险。
2. **过期 GUI（图形用户界面）操作本质上是并发问题。** 借鉴数据库的乐观并发控制（`state_id`、代次、纪元），让桌面 TOCTOU 竞态变得可检测且可恢复；同时别忘了 `:8001` 浏览器与 `:8002` 终端目前尚未享有同等级的版本化保证。
3. **解读基准成绩要连同条件一起看。** NOCA 在无 Best-of-N 挑优下取得 OSWorld 1.0 完全成功 88.1%、WeaveBench 平均分领先 Claude Code 0.134 等亮眼成绩；但也应留意 WebArena-Verified 仅涵盖 678/812 题、OSWorld 1.0/2.1 使用了 17 项技能（后续套件则未启用），且 OSWorld 2.1 的部分得分（83.0%）与完全成功（44.4%）之间仍有明显鸿沟。

<p class="mfig-source-note"><span class="mfig-source-label">CANONICAL REFERENCES</span> <a href="https://github.com/NVIDIA/NOCA" target="_blank" rel="noopener noreferrer">NVIDIA/NOCA (GitHub)</a> · <a href="https://github.com/NVIDIA/NOCA/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">Apache-2.0 License</a> · <a href="https://arxiv.org/abs/2612.29645" target="_blank" rel="noopener noreferrer">NVIDIA-Labs Open Computer Agent (NOCA): Secure, Scalable Computer Use (arXiv Abstract)</a> · <a href="https://arxiv.org/html/2612.29645v1" target="_blank" rel="noopener noreferrer">arXiv HTML (2612.29645v1)</a> · <a href="https://arxiv.org/pdf/2612.29645" target="_blank" rel="noopener noreferrer">arXiv PDF</a> · <a href="https://research.nvidia.com/ai-security/five-controls-help-keep-computer-use-agents-within-scope" target="_blank" rel="noopener noreferrer">Five Controls That Help Keep Computer-Use Agents Within Scope</a> · <a href="https://docs.nvidia.com/noca/docs/overview" target="_blank" rel="noopener noreferrer">Official Docs Overview</a> · <a href="https://docs.nvidia.com/noca/docs/quickstart" target="_blank" rel="noopener noreferrer">Official Quickstart</a> · <a href="https://nvidia-noca.docs.buildwithfern.com/noca/docs/overview" target="_blank" rel="noopener noreferrer">Fern Docs Mirror</a> · <a href="https://github.com/NVIDIA/OpenShell" target="_blank" rel="noopener noreferrer">NVIDIA/OpenShell (GitHub)</a></p>
