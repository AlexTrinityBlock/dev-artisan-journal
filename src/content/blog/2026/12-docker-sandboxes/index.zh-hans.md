---
title: "Docker Sandboxes（sbx v0.57.0）深度解析：MicroVM 隔离、凭据代理、内置推理与核实差异"
description: "深入解析 Docker Sandboxes（sbx v0.57.0）：原生 microVM 与容器隔离差异、跨平台 Hypervisor、主机端凭据注入代理、实验性 nerdbox GPU 直通、云端与内置推理费率，以及官方文档核实差异。"
pubDate: 2026-12-30T18:15:00+01:00
category: "AI Infrastructure"
tags: ["Docker", "Sandboxes", "MicroVM", "AI Agents", "Security", "Virtualization", "CLI"]
keywords: ["Docker Sandboxes", "sbx CLI v0.57.0", "microVM 隔离", "AI 编程代理沙盒", "Docker Hardened Images", "凭据注入代理", "sentinel token", "nerdbox GPU 直通", "Hypervisor.framework", "Windows Hypervisor Platform", "KVM", "Docker AI Models", "sbx flex", "sbx+", "MCP Gateway", "Docker Sandboxes 定价"]
featured: false
author: "Alex.Hsiao"
readTime: "13 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "Docker Sandboxes 官方架构图，展示自主 AI 编程代理在独立 microVM 与私有 Docker Engine 中运行的隔离边界"
---

# Docker Sandboxes（sbx v0.57.0）深度解析：MicroVM 隔离、凭据代理、内置推理与核实差异

让自主 AI 编程助手直接在你的笔记本电脑上干活，就像**为了粉刷一间卧室，却把整栋房子的总钥匙交给装修师傅**。哪怕它没有恶意，一次误操作也可能删掉主目录文件、读取保存的 **API（应用程序接口）** 密钥，或者影响其他正在运行的项目。[**Docker Sandboxes**](https://www.docker.com/products/docker-sandboxes/) 的方案是给每个 AI 代理会话准备一间**上锁的独立单身公寓**——拥有独立的水电管线和门锁，而不是和你共用客厅。它通过独立的 **`sbx`** **CLI（命令行界面）** 工具（**无需安装 Docker Desktop**）以及网页控制台 [`sandboxes.docker.com`](https://sandboxes.docker.com/) 提供服务，把 Claude Code、Codex、Copilot、Cursor 和 OpenCode 等代理放进专属的 **microVM（轻量级虚拟机，拥有独立的 Linux 内核）** 中运行。截至 **`2026-12-30`**，最新稳定版为 **`v0.57.0`**（`2026-12-16` 发布），夜间构建版持续更新至 `2026-12-29`。

<p class="mfig-source-note"><span class="mfig-source-label">官方原文来源</span> <a href="https://www.docker.com/products/docker-sandboxes/" target="_blank" rel="noopener noreferrer">Docker Sandboxes Product Page</a> · <a href="https://docs.docker.com/sandboxes/" target="_blank" rel="noopener noreferrer">Docker Sandboxes Docs (canonical)</a> · <a href="https://github.com/docker/sbx-releases" target="_blank" rel="noopener noreferrer">docker/sbx-releases (GitHub)</a> · <a href="https://docs.docker.com/sandboxes/architecture/" target="_blank" rel="noopener noreferrer">Architecture</a> · <a href="https://docs.docker.com/sandboxes/security/isolation/" target="_blank" rel="noopener noreferrer">Security &amp; Isolation</a> · <a href="https://docs.docker.com/sandboxes/network-access/" target="_blank" rel="noopener noreferrer">Network Access</a> · <a href="https://docs.docker.com/subscription-billing/plans/docker-sandboxes/" target="_blank" rel="noopener noreferrer">Billing &amp; Plans</a> · <a href="https://www.usenix.org/conference/nsdi20/presentation/agache" target="_blank" rel="noopener noreferrer">Firecracker: Lightweight Virtualization for Serverless Applications</a></p>

<section class="mfig-lead">
  <div class="mfig-lead-head">
    <span class="card-tag">30 秒重点总览 // DOCKER SANDBOXES · sbx v0.57.0</span>
    <p class="mfig-lead-kicker">每个 AI 编程代理会话各配一台专属 microVM，内置私有 Docker Engine、主机端凭据代理、本地至云端迁移流程，以及可选的预付开源权重模型推理。</p>
    <h3 class="mfig-lead-title">让它与普通容器拉开距离的三个设计选择。</h3>
    <p class="mfig-lead-sub">已于 2026-12-30 对照官方文档、发布说明与定价页核实（最新稳定版：v0.57.0 · 2026-12-16）。</p>
  </div>
  <div class="mfig-lead-grid">
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 12h6"/><path d="M12 9v6"/></svg></div>
      <div class="mfig-tag">01 / 单一代理单一 MICROVM</div>
      <h4>独立内核与私有 Docker</h4>
      <p>直接运行于 Apple Hypervisor.framework、Windows Hypervisor Platform（WHP）或 Linux KVM（内核虚拟机模块）等原生虚拟机监控器（Hypervisor）。代理在虚拟机内拥有 sudo（客户机管理员权限）与私有 Docker Engine，完全不碰主机 daemon（后台服务）。</p>
      <div class="mfig-meta">免装 DOCKER DESKTOP</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg></div>
      <div class="mfig-tag">02 / 哨兵代理机制</div>
      <h4>真实密钥留在主机端</h4>
      <p>代理只能看到假的占位符凭据。主机端正向代理（出站守门员）检查出站网络策略后，才在流量离开 microVM 后替换成真实密钥。</p>
      <div class="mfig-meta">本地 CLI 默认封锁出站 TCP</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/></svg></div>
      <div class="mfig-tag">03 / 本地到云端</div>
      <h4>&#36;0.07/vCPU-hr + 内置模型</h4>
      <p>本地运行免费；云端算力提供 micro（1 vCPU，虚拟核心）到 xl（16 vCPU）按秒计费，另支持预付制 GLM-5.3、GLM-5.3 Flash、Kimi K3.1 Pro 与 DeepSeek V4.1 Flash。</p>
      <div class="mfig-meta">sbx flex · sbx+（&#36;20/月）</div>
    </div>
  </div>
</section>

---

## 1. 为什么普通容器对自主 AI 代理还不够？

传统的 Linux 容器会与主机共用同一个**操作系统内核（负责调度硬件与内存的中央交通警察）**。运行你自己写的可信网页服务没有问题，因为只需要把各服务整齐隔开；但如果让自主 AI 代理进入一个挂载了主机 **Docker Socket（通往主机 Docker 的控制通道）** 的容器，它就等于拿到了整栋大楼的钥匙——可以启动**特权容器（近似主机级权限）**并直接触碰你的本机系统。

<figure class="mfig"><img src="/images/docker-sandboxes/official-container-diagram.avif" alt="Docker 官方示意图，展示 AI 代理在普通 Linux 容器中与其他应用及数据库容器共用主机内核" width="1200" height="630" loading="lazy" /><figcaption>Docker 官方对比图：普通容器中的 AI 代理会与邻近的应用及数据库容器共用同一个主机 Linux 内核。来源：<a href="https://www.docker.com/blog/docker-sandboxes-vs-containers/" target="_blank" rel="noopener noreferrer">Docker Sandboxes vs. Containers</a>。</figcaption></figure>

Docker Sandboxes 把安全墙下移到了 **Hypervisor（虚拟机监控器，在硬件层隔开各台虚拟机的薄层软件）**。每个代理各自拥有独立的 microVM、专属 Linux 内核、隔离文件系统、隔离网络栈与私有 Docker Engine。在虚拟机内部，代理以非 root 的 `agent` 用户身份运行，并享有 **`sudo`（该客户虚拟机内的管理员权限）**，可以自由安装软件包、构建 Docker 镜像与运行测试，同时不会危及主机安全。

<figure class="mfig"><img src="/images/docker-sandboxes/official-microvm-diagram.avif" alt="Docker 官方示意图，展示 AI 代理运行于拥有独立客户内核、私有 Docker Engine 与原生 Hypervisor 边界的 Docker Sandbox microVM" width="1200" height="630" loading="lazy" /><figcaption>Docker Sandboxes 官方 microVM 架构图：代理在虚拟机内持有 <code>sudo</code> 权限与私有 Docker Engine，真正的安全边界由原生 Hypervisor 把关。来源：<a href="https://www.docker.com/blog/docker-sandboxes-vs-containers/" target="_blank" rel="noopener noreferrer">Docker Sandboxes vs. Containers</a>。</figcaption></figure>

| 运行方式 | 隔离边界 | Docker 访问权限 | 主要适用场景 |
| --- | --- | --- | --- |
| **Docker Sandboxes（microVM）** | 硬件辅助虚拟机（原生 Hypervisor、独立内核） | 每台虚拟机独立的私有 Docker Engine | 自主 AI 编程代理 |
| **容器 + 挂载 Socket** | 部分隔离（Linux 命名空间——共享单一内核的操作系统围栏） | 共用主机 Docker daemon | 可信赖的内部工具 |
| **Docker-in-Docker（DinD）** | 部分隔离（特权容器、共用内核） | 容器内嵌套 daemon | CI/CD（持续集成／持续交付）构建流水线 |
| **直接在主机运行** | 无 | 主机 daemon 与完整文件系统 | 人工手动开发 |

内置沙盒采用 **Debian 13 DHI（Docker Hardened Images，经过安全强化的精简基础镜像）**，预装 Git、GitHub CLI（`gh`）、Docker Engine/CLI/Compose/Buildx、`curl`、`jq`、`ripgrep`、`make`、**SSH（安全外壳协议）**，以及 Python、`pip`、`uv` 等开发工具。

---

## 2. 底层架构：`sbx` CLI、平台 Hypervisor 与 GPU（图形处理器）直通

不同于旧版教程将它写成 `docker sandbox ...`（Docker Desktop 插件），当前产品已经改为**独立的 `sbx` 可执行文件**。在本地端完全**不需要安装 Docker Desktop** 或主机 Docker Engine。若要使用云端沙盒，需安装 **`sbx >= 0.45.0`**，并通过 `https://api.sandboxes-cloud.docker.com` 连接（详见 [REST API 参考文档](https://docs.docker.com/reference/api/sandboxes/latest/)）。

<figure class="mfig"><img src="/images/docker-sandboxes/fig01-microvm-isolation-architecture.svg" alt="Docker Sandboxes sbx v0.57.0 单色架构图，展示原生主机 Hypervisor（Apple Hypervisor.framework、WHP、KVM）、客户 microVM 与私有 Docker Engine、主机端正向代理，以及位于 microVM 外的本地 stdio MCP 服务器" width="920" height="440" loading="lazy" /><figcaption><code>sbx</code>（v0.57.0）架构总览：原生主机 Hypervisor 隔离每个代理的客户内核与私有 Docker Engine，正向代理与 MCP（模型上下文协议）网关则留在主机端。特别注意：本地 <code>stdio</code>（标准输入／输出）MCP 服务器会<strong>运行在主机上（microVM 外部）</strong>。</figcaption></figure>

| 操作系统 | 最低版本与 CPU 要求 | 原生 Hypervisor 后端 | 安装命令 |
| --- | --- | --- | --- |
| **macOS** | macOS Sonoma 14+，仅限 **Apple Silicon** | Apple `Hypervisor.framework` | `brew trust docker/tap && brew install docker/tap/sbx` |
| **Windows** | Windows 11，64 位 Intel/AMD | **WHP**（Windows Hypervisor Platform） | `winget install -h Docker.sbx` *（或 `DockerSandboxesMachine.msi`）* |
| **Linux** | Ubuntu 24.04+，`x86_64` 或 `arm64`（Mint/Pop!_OS 未经测试／不支持） | **KVM**（内核虚拟机模块，`/dev/kvm`） | `curl -fsSL https://get.docker.com \| sudo SBX=1 sh` |

如果公司网络设有防火墙，官方列出本地运行必需的九个放行域名：`login.docker.com`、`hub.docker.com`、`api.docker.com`、`marlin-2.docker.com`、`marlin-api.docker.com`、`registry-1.docker.io`、`auth.docker.io`、`dhi.io` 以及 `sbx-diagnostics.s3.us-east-1.amazonaws.com`。

### 实验性 NVIDIA GPU 直通（`nerdbox`）

在虚拟机管理层，Docker 的 [GPU 直通文档](https://docs.docker.com/sandboxes-cli/configuration/gpu-passthrough/)指向 **`nerdbox`**（`nerdbox-nvidia-bundle.erofs`），与 Apache-2.0 开源子项目 [`containerd/nerdbox`](https://github.com/containerd/nerdbox) 一致。用通俗的话解释两个关键词：
- **VFIO**（虚拟功能输入输出）让主机把整张物理显卡直接交给单个 microVM 独占使用。
- **EROFS**（增强型只读文件系统）是一种紧凑的只读 Linux 镜像格式，用于将匹配版本的 NVIDIA 驱动包挂载进客户虚拟机。

实验性 GPU 直通仅支持 **`x86_64` Linux 主机**（不支持 Arm、macOS 或 Windows），且需要一张独立、**未绑定的 NVIDIA GPU（未被主机系统占用）**，并在 **BIOS（固件设置）** 开启 **IOMMU（输入／输出内存管理单元）**：

```bash
# 开启实验性 GPU 直通开关（仅限 x86_64 Linux + 独立 NVIDIA GPU）
sbx settings set platform.allowExperimentalFeatures true
sbx settings set feature.sandbox-gpu true
```

此外还必须从匹配客户内核版本的 `nerdbox-nvidia-modules-x86_64.zip` 发布压缩包构建 `/usr/libexec/nerdbox-nvidia-bundle.erofs`，且**每次升级 `sbx` 后都必须重新构建**。

---

## 3. 工作区模式、网络策略与凭据注入

### 连接代码的三种模式

1. **无挂载（Mountless）**（`sbx create --name scratch claude`）：不挂载任何主机文件夹，代理直接在 `/home/agent/workspace` 工作。文件会在停止/重启后保留，运行 `sbx rm` 时删除。
2. **直接挂载（Direct mount）**（`sbx run claude` 或指定路径）：通过 **Virtiofs（高速虚拟机共享文件夹驱动）** 读取缓存，将主机文件夹以相同绝对路径读写挂载。指向工作区外部的硬链接仍可能被追踪（符号链接则受限）。官方提醒避开 **SMB/NFS（网络共享／网络驱动器）** 或云同步文件夹以免延迟过高。
3. **克隆模式（Clone mode）**（Git 仓库加上 `--clone`）：主机仓库以**只读**方式挂载在 `/run/sandbox/source`，代理在虚拟机内修改私有的可写副本，主机则多出 `sandbox-<name>` Git 远端用于拉回提交。**重要提醒：** 只读挂载仍会让代理*读取*到未跟踪或被 gitignore 排除的文件（例如 `.env` 或 `.git/config`）。

从 **`v0.57.0`** 起，本地沙盒也收紧了**敏感状态挂载封锁**：凡是重叠到 `~/.config/sbx` 或凭据文件夹的新挂载（包含只读挂载与上级文件夹 `~/.config`），默认都会被拒绝，除非显式开启 `mounts.allowSensitiveState`。

### 大堂前台比喻：哨兵凭据替换机制

你可以把 Docker 的**正向代理（Forward Proxy，所有出站流量都必须经过的主机端守门员）**想象成**酒店大堂前台**。你绝不会把房间真钥匙交给外卖员，而是只给他一张叫作 **Sentinel Token（哨兵凭据）** 的假房卡；当外卖员走到前台准备前往允许的目的地时，前台人员核对白名单后，才把假房卡换成真实密钥发出请求。

<figure class="mfig"><img src="/images/docker-sandboxes/fig02-network-credential-flow.svg" alt="六步骤哨兵凭据替换流程与本地 CLI 及云端网页控制台默认网络策略不对称对比图" width="920" height="420" loading="lazy" /><figcaption>左图：六步骤哨兵凭据替换流程确保真实 API 密钥永不进入 microVM。右图：关键默认差异——本地 CLI 沙盒默认封锁所有出站 TCP 连接，但网页控制台创建的云端沙盒默认为 <code>Open</code>。</figcaption></figure>

几个必须牢记的网络与边界默认值：
- **出站流量规则：** 依据 Docker 的 [Security Defaults（默认安全性）](https://docs.docker.com/sandboxes/security/defaults/) 与 [Network Access（网络访问）](https://docs.docker.com/sandboxes/network-access/) 规范，本地 CLI 沙盒默认封锁所有出站 **TCP**（传输控制协议，涵盖 HTTP、HTTPS 与 SSH）的 **Egress（出站流量）**。出站 **UDP（用户数据报协议，如流媒体／DNS）** 默认关闭（实验性选开），**ICMP（互联网控制报文协议，`ping` 使用）** 封锁，沙盒之间也无法直接互联。
- **策略预设：** `Locked Down`（全封锁）、`Balanced`（开放常见开发服务）与 `Open`（开放所有出站 TCP）。**务必注意：** 通过网页控制台创建的云端沙盒默认为 **`Open`**。
- **SSH 代理与剪贴板：** 只要主机存在可识别的 SSH 代理 Socket，默认会开启 SSH 代理转发（私钥留在主机，但沙盒可请求签名）；写入主机剪贴板（`clipboard.textCopy`）则**默认关闭**。
- **MCP 网关边界提醒：** **MCP（Model Context Protocol，让 AI 工具调用外部辅助程序的标准协议）** 的网关运行在主机上。远程 MCP 服务器通过网络转发，但**本地 `stdio`（标准输入/输出）MCP 服务器会直接运行在主机上、microVM 之外**——如果它会启动容器，使用的就是主机的 Docker daemon。自 `v0.57.0` 起已支持 MCP 协议版本 `2026-07-28`。

---

## 4. 内置推理与云端定价（`2026-12-30` 核实）

Docker Sandboxes 主打 **“remocal”（远程 + 本地）** 工作流（[Local & Cloud 文档](https://docs.docker.com/sandboxes/local-and-cloud/)、[博客：Local vs. Cloud](https://www.docker.com/blog/docker-sandboxes-local-vs-cloud/)）：日常在本地免费开发，需要长时间或并行运算时再用 `sbx --cloud` 启用按秒计费的云端沙盒。你也可以选用 `2026-12-17` 公布的 **Docker AI Models** 内置推理网关（[Models & Inference 文档](https://docs.docker.com/sandboxes/models/)、[Billing & Plans 账单说明](https://docs.docker.com/subscription-billing/plans/docker-sandboxes/)），免去管理多家模型商账单的麻烦，直接为 `Claude Code`、`Codex`、`Hermes` 与 `OpenCode` 提供预付制开源权重模型。

<figure class="mfig"><img src="/images/docker-sandboxes/official-inference-models.avif" alt="Docker Sandboxes 官方内置推理视觉图，在深色终端日志背景上展示 DeepSeek、Kimi 与 Z.ai 单色标志" width="1180" height="576" loading="lazy" /><figcaption>Docker Sandboxes 官方内置推理视觉图，列出支持的开源权重模型供应商（DeepSeek、Kimi 与 Z.ai）。来源：<a href="https://www.docker.com/blog/docker-sandboxes-built-in-inference/" target="_blank" rel="noopener noreferrer">Docker Sandboxes Built-in Inference</a>。</figcaption></figure>

<figure class="mfig"><img src="/images/docker-sandboxes/official-inference-credits.avif" alt="Docker Sandboxes 官方推理额度界面卡片，显示 GLM-5.3、GLM-5.3 Flash、Kimi K3.1 Pro 与 DeepSeek V4.1 Flash 使用进度与每月 30 美元额度" width="1180" height="576" loading="lazy" /><figcaption>官方推理额度界面卡片，呈现 <code>sbx+</code> 每 31 天重置的 &#36;30 月额度在 GLM-5.3、GLM-5.3 Flash、Kimi K3.1 Pro 与 DeepSeek V4.1 Flash 上的用量分配。来源：<a href="https://www.docker.com/blog/docker-sandboxes-built-in-inference/" target="_blank" rel="noopener noreferrer">Docker Sandboxes Built-in Inference</a>。</figcaption></figure>

### 方案与云端算力规格表

| 方案 | 月费 | 内含云端沙盒 | 每月推理额度 | 限时算力抵用金 |
| --- | --- | --- | --- | --- |
| **仅限本地（Local only）** | 免费（允许商业使用） | 使用本机电脑 | 自备密钥或预付充值 | 不适用 |
| **`sbx flex`** | \$0/月（按量付费） | 无（按秒计费） | 无（预付充值） | 一次性 \$50（6 个月后到期） |
| **`sbx+`** | **\$20/月**（限时价格） | 1 台全天候云端沙盒 | **\$30/月**（每 31 天重置，未用额度到期失效） | \$250（2027 年 1 月底前兑换，有效 6 个月） |

预付推理充值自付款日起有效 **365 天**，且**不会产生额外超额账单**——余额归零时推理服务只会暂停。云端算力按 **`$0.07/vCPU-hr`**（**vCPU** = 虚拟核心）按秒计费：

| 规格（`--type`） | vCPU | 内存 | 每小时价格 |
| --- | :---: | :---: | :---: |
| `micro` | 1 | 2 GB | **\$0.07** |
| `small` | 2 | 4 GB | **\$0.14** |
| `medium` | 4 | 8 GB | **\$0.28** |
| `large` | 8 | 16 GB | **\$0.56** |
| `xl` | 16 | 32 GB | **\$1.12** |

### 内置推理费率表（每 100 万 Tokens）

| 模型 | 输入（Input） | 缓存输入（Cached） | 输出（Output） |
| --- | :---: | :---: | :---: |
| **GLM-5.3** | \$1.40 | \$0.14 | \$4.40 |
| **GLM-5.3 Flash** | \$0.15 | \$0.03 | \$0.50 |
| **Kimi K3.1 Pro** | \$2.00 | \$0.20 | \$10.00 |
| **DeepSeek V4.1 Flash** | \$0.30 | \$0.007 | \$1.20 |

*（产品页另注明 `GLM-5.4` 即将推出。）*

<figure class="mfig"><img src="/images/docker-sandboxes/fig03-cloud-pricing-comparison.svg" alt="Docker Sandboxes 云端算力每小时费率与内置推理每百万 Tokens 价格静态对比图" width="920" height="400" loading="lazy" /><figcaption>Docker Sandboxes 官方费率对比：上方为 <code>$0.07/vCPU-hr</code> 线性计费的云端算力，下方为内置推理模型每 100 万 Tokens 单价（<code>2026-12-30</code> 核实）。</figcaption></figure>

---

## 5. 性能基准、发布节奏与 Firecracker 参考脉络

**基准数据透明说明：** 截至 `2026-12-30`，Docker 在产品页、架构文档与博客文章中**并未公开任何官方启动时间、延迟或内存开销的实测数据**。文档仅以定性方式说明 microVM *“数秒内启动”*、Virtiofs 读取缓存可加速 `git status`，以及 `v0.57.0` 发布说明提到交互式云端终端*“通常在约 30 秒内重新连接”*。

如果想了解轻量级 microVM 的基础学术表现，可参考 Agache 等人的经典论文 [*Firecracker: Lightweight Virtualization for Serverless Applications*](https://www.usenix.org/conference/nsdi20/presentation/agache)（USENIX **NSDI** — *Networked Systems Design and Implementation* 2020；[PDF](https://files.usenix.org/s3fs-public/cdn/nsdi20-paper-agache.pdf)）。但请**切勿把 Firecracker 的数据直接归属给 Docker Sandboxes**——后者采用原生平台 Hypervisor 与 `nerdbox`，并非 Firecracker。

[`docker/sbx-releases`](https://github.com/docker/sbx-releases)（截至 `2026-12-30` 为 `602` 颗星；[CLI 发布说明](https://docs.docker.com/sandboxes-cli/release-notes/)）保持约每周一版的节奏（核心运行时已达 **GA 正式发布版**，而 GPU 直通等开关仍属实验性功能）：
- **`v0.57.0`（`2026-12-16`）：** 新增 `--type` 规格预设与 `--ttl none`、移除 `SBX_NO_TELEMETRY`、收紧 `~/.config/sbx` 挂载封锁、弃用 **Kit（可复用的沙盒配置与封装模板）** v1/v2 改推 v3，并支持 MCP `2026-07-28`。
- **`v0.56.0`（`2026-12-09`）：** 弃用 `sbx kit add`、新增 Windows/**WSL（适用于 Linux 的 Windows 子系统）** 边界警告、引入 `secret.allowPlaintextHTTP` 与 `X-SBX-Sandbox-ID` / `Name` MCP 请求头。
- **`v0.55.2`（`2026-12-08`）：** 紧随 `v0.55.x` 凭据请求头绑定强化的补丁版本。*（注：第三方报道提及 `v0.55.0` 存在 `CVE-2026-136998` 第三方 kit 凭据域名绑定问题，在直接对照 GitHub Security Advisories 或 **CVE（通用漏洞与披露）** 数据库 **NVD（美国国家漏洞库）** 确认前应视为未证实信息。）*

---

## 6. 官方文档核实差异与实际限制

在团队引入前，以下七项经核实的差异与限制值得重点留意：

1. **文档链接重定向：** 营销页指向 `docs.docker.com/ai/sandboxes/`，实际会重定向至正式地址 [`docs.docker.com/sandboxes/`](https://docs.docker.com/sandboxes/)。
2. **支持代理列表不一致（FAQ vs. CLI 文档）：** 产品页 [FAQ](https://docs.docker.com/sandboxes/faq/) 宣称支持 **Gemini**、**Warp** 与 **NanoClaw**（以及 Cursor、Copilot、Claude Code、Codex、Kiro）；但 [`docs.docker.com/sandboxes-cli/agents/`](https://docs.docker.com/sandboxes-cli/agents/) 实际列出 **Antigravity、Claude Code、Codex、Copilot、Cursor、Devin、Docker Agent、Droid、Kiro、OpenCode 与 Shell**，并未列出 Gemini、Warp 与 NanoClaw。
3. **默认网络策略不对称：** 本地 CLI 沙盒默认**封锁所有出站 TCP**，但**从网页控制台创建的云端沙盒默认为 `Open`**。如果仓库包含敏感信息，请务必手动收紧云端网络策略。
4. **旧版 `docker sandbox` 与新版独立 `sbx`：** 早期文章多介绍 `docker sandbox ...`（Docker Desktop 插件），当前产品已是独立的 `sbx` 可执行文件，旧版 kit 格式 v1/v2 与 `sbx kit add` 也已在 `v0.56`–`v0.57` 标记弃用。
5. **`sbx move` 只迁移磁盘，不迁移内存：** 运行 `sbx move <name> --to cloud` 仅复制**文件系统**，运行中的进程会停止，到达云端后需重新启动。
6. **本地 `stdio` MCP 服务器在 microVM 之外运行：** 不同于代理与私有 Docker Engine，本地 `stdio` MCP 服务器直接运行在你的主机操作系统上。
7. **定价与促销文案落差：** 产品页脚注写着*“自备推理密钥”*，但相邻区块主推预付内置推理（账单文档证实两者均支持）。此外，`2026-12-17` 博客强调 **`sbx+` 的 \$250 抵用金**，产品 FAQ 则强调 **`sbx flex` 的 \$50 抵用金**。*（补充观察：营销页的社交 `og:image` 仍使用通用的 `docker-og-default.png`，而非专属产品美术图。）*

---

## 7. 快速上手

通过 Homebrew（`macOS`）、`winget`（`Windows`）或安装脚本（`Ubuntu 24.04+`）安装完成后（详见 [CLI Install](https://docs.docker.com/sandboxes-cli/install/) 与 [How to Sandbox Claude Code](https://www.docker.com/blog/how-to-sandbox-claude-code/)），只需一行命令即可启动隔离的 Claude Code 会话：

```bash
# 在当前项目启动本地 microVM 沙盒（免装 Docker Desktop）
sbx run claude

# 创建不挂载任何主机文件夹的纯净练习环境
sbx create --name scratch claude

# 将沙盒文件系统迁移至云端虚拟机（会停止运行中的进程）
sbx move scratch --to cloud
```

---

## 8. 关键术语与缩写对照表

| 术语 / 缩写 | 通俗解释 |
| --- | --- |
| **API / CLI** | 应用程序接口（远程服务调用端点）／命令行界面（终端操作工具）。 |
| **DHI** | Docker Hardened Images——内置沙盒采用的安全强化精简 Debian 13 基础镜像。 |
| **Egress / TCP** | 离开虚拟机的出站流量／传输控制协议，涵盖 HTTP、HTTPS 与 SSH 连接。 |
| **EROFS** | 增强型只读文件系统——`nerdbox` 用来封装 NVIDIA 驱动包的紧凑 Linux 镜像格式。 |
| **Forward Proxy（正向代理）** | 主机端守门员，负责检查出站白名单并将假凭据替换成真实密钥。 |
| **GA** | General Availability（正式发布版），代表可投入生产环境使用。 |
| **Hypervisor** | 在硬件辅助下隔离各台虚拟机的底层虚拟化软件（如 `Hypervisor.framework`、WHP、KVM）。 |
| **KVM / WHP** | Linux 内核虚拟机模块／Windows Hypervisor Platform，各平台的原生虚拟化后端。 |
| **MCP / `stdio`** | 模型上下文协议（AI 调用外部工具的标准）／本地服务器使用的标准输入输出流。 |
| **microVM** | 轻量级虚拟机，拥有独立 Linux 内核，但比传统虚拟机更精简且启动更快。 |
| **Sentinel Token（哨兵凭据）** | 虚拟机内给代理看的假占位符密钥，流出主机代理时才替换成真实凭据。 |
| **`sudo`** | 在客户 microVM 内获取管理员权限的命令（仍受限于外层 Hypervisor 边界）。 |
| **vCPU** | 分配给云端沙盒的虚拟 CPU 核心数（从 `micro` 的 1 核到 `xl` 的 16 核）。 |
| **VFIO** | 虚拟功能输入输出——将物理 GPU 直接直通给单个 microVM 使用的 Linux 机制。 |

<p class="mfig-source-note"><span class="mfig-source-label">全部官方原文来源</span> <a href="https://www.docker.com/products/docker-sandboxes/" target="_blank" rel="noopener noreferrer">Docker Sandboxes Product Page</a> · <a href="https://sandboxes.docker.com/" target="_blank" rel="noopener noreferrer">Docker Sandboxes Web Console</a> · <a href="https://docs.docker.com/sandboxes/" target="_blank" rel="noopener noreferrer">Docker Sandboxes Docs</a> · <a href="https://docs.docker.com/sandboxes/architecture/" target="_blank" rel="noopener noreferrer">Architecture</a> · <a href="https://docs.docker.com/sandboxes/security/isolation/" target="_blank" rel="noopener noreferrer">Security &amp; Isolation</a> · <a href="https://docs.docker.com/sandboxes/security/defaults/" target="_blank" rel="noopener noreferrer">Security Defaults</a> · <a href="https://docs.docker.com/sandboxes/models/" target="_blank" rel="noopener noreferrer">Models &amp; Inference</a> · <a href="https://docs.docker.com/sandboxes/network-access/" target="_blank" rel="noopener noreferrer">Network Access</a> · <a href="https://docs.docker.com/sandboxes/local-and-cloud/" target="_blank" rel="noopener noreferrer">Local &amp; Cloud</a> · <a href="https://docs.docker.com/sandboxes/faq/" target="_blank" rel="noopener noreferrer">FAQ</a> · <a href="https://docs.docker.com/sandboxes-cli/install/" target="_blank" rel="noopener noreferrer">CLI Install</a> · <a href="https://docs.docker.com/sandboxes-cli/agents/" target="_blank" rel="noopener noreferrer">CLI Supported Agents</a> · <a href="https://docs.docker.com/sandboxes-cli/release-notes/" target="_blank" rel="noopener noreferrer">CLI Release Notes</a> · <a href="https://docs.docker.com/sandboxes-cli/configuration/gpu-passthrough/" target="_blank" rel="noopener noreferrer">GPU Passthrough</a> · <a href="https://docs.docker.com/subscription-billing/plans/docker-sandboxes/" target="_blank" rel="noopener noreferrer">Billing &amp; Plans</a> · <a href="https://docs.docker.com/reference/api/sandboxes/latest/" target="_blank" rel="noopener noreferrer">REST API Reference</a> · <a href="https://github.com/docker/sbx-releases" target="_blank" rel="noopener noreferrer">docker/sbx-releases (GitHub)</a> · <a href="https://github.com/containerd/nerdbox" target="_blank" rel="noopener noreferrer">containerd/nerdbox (GitHub)</a> · <a href="https://www.docker.com/blog/docker-sandboxes-built-in-inference/" target="_blank" rel="noopener noreferrer">Blog: Built-in Inference</a> · <a href="https://www.docker.com/blog/docker-sandboxes-local-vs-cloud/" target="_blank" rel="noopener noreferrer">Blog: Local vs. Cloud</a> · <a href="https://www.docker.com/blog/docker-sandboxes-vs-containers/" target="_blank" rel="noopener noreferrer">Blog: Sandboxes vs. Containers</a> · <a href="https://www.docker.com/blog/how-to-sandbox-claude-code/" target="_blank" rel="noopener noreferrer">Blog: How to Sandbox Claude Code</a> · <a href="https://www.usenix.org/conference/nsdi20/presentation/agache" target="_blank" rel="noopener noreferrer">Firecracker: Lightweight Virtualization for Serverless Applications</a> (<a href="https://files.usenix.org/s3fs-public/cdn/nsdi20-paper-agache.pdf" target="_blank" rel="noopener noreferrer">PDF</a>)</p>
