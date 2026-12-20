---
title: "Isaac Sim 容器安装体验"
description: "实测在 Vast.ai 租赁 RTX 5090（$0.562–$0.688/hr）部署官方镜像 nvcr.io/nvidia/isaac-sim:6.0.1：从容器模板参数、NAT 端口映射（49100/tcp 与 47998/udp）到 Isaac Sim WebRTC Streaming Client 2.0.0 远程串流，在 1280×720 下以 59.99 FPS 实时驱动 1X Neo 人形机器人场景。"
pubDate: 2026-12-21T01:30:00+08:00
category: "AI Systems"
tags: ["NVIDIA", "Isaac Sim", "Docker", "Vast.ai", "WebRTC", "RTX 5090", "Robotics", "Physical AI", "Simulation", "Headless"]
keywords: ["Isaac Sim 容器安装", "nvcr.io/nvidia/isaac-sim", "Vast.ai RTX 5090", "WebRTC Streaming Client 2.0.0", "49100/tcp", "47998/udp", "runheadless.sh", "Physical AI", "Omniverse", "1X Neo"]
featured: false
author: "Alex.Hsiao"
readTime: "12 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "Isaac Sim 容器安装体验文章封面，呈现云端 RTX 5090 部署与 WebRTC 远程串流运行 1X Neo 人形机器人视口"
---

如果要快速验证机器人仿真或搭建 **Physical AI** 实验环境，本地并没有配备大显存 RTX 显卡时，用云端按需租赁 GPU 运行官方 Docker 容器是最省心的路径之一。本文记录了我通过 **Vast.ai** 租用单张 **RTX 5090（32 GB 显存，按需价格约 `$0.562–$0.688/hr`）**、部署 **`nvcr.io/nvidia/isaac-sim:6.0.1`** 官方镜像，并借助 **`Isaac Sim WebRTC Streaming Client 2.0.0`** 完成远程实时图形化串流的完整过程。

如果你此前读过我记录的 [NVIDIA Cosmos 3 世界模型实战笔记](/zh-hans/blog/2026/12-nvidia-cosmos3-course-experience/)，可以把两者放在同一条工程链路里理解：Cosmos 3 负责世界推理、视频生成与动作预测，而 **Isaac Sim** 则是承接物理仿真、传感器模拟与机器人关节验证的底层沙盘。

<p class="mfig-source-note"><strong>官方主要来源（Primary Sources）：</strong><a href="https://docs.isaacsim.omniverse.nvidia.com/6.1.0/installation/download.html">Download Isaac Sim 6.1.0</a> · <a href="https://docs.isaacsim.omniverse.nvidia.com/6.0.1/installation/download.html">Download Isaac Sim 6.0.1</a> · <a href="https://docs.isaacsim.omniverse.nvidia.com/6.1.0/installation/install_container.html">Container Installation (6.1.0)</a> · <a href="https://docs.isaacsim.omniverse.nvidia.com/6.0.1/installation/install_container.html">Container Installation (6.0.1)</a> · <a href="https://docs.isaacsim.omniverse.nvidia.com/6.1.0/installation/manual_livestream_clients.html">Livestream Clients (6.1.0)</a> · <a href="https://docs.isaacsim.omniverse.nvidia.com/6.1.0/installation/requirements.html">System Requirements (6.1.0)</a> · <a href="https://docs.isaacsim.omniverse.nvidia.com/6.0.1/overview/release_notes.html">Isaac Sim 6.0.1 Release Notes</a> · <a href="https://docs.isaacsim.omniverse.nvidia.com/6.1.0/overview/release_notes.html">Isaac Sim 6.1.0 Release Notes</a> · <a href="https://catalog.ngc.nvidia.com/orgs/nvidia/containers/isaac-sim">NVIDIA NGC Catalog — Isaac Sim Container</a> · <a href="https://github.com/isaac-sim/IsaacSim">Isaac Sim GitHub Repository</a> · <a href="https://docs.vast.ai/guides/get-started">Vast.ai Documentation</a></p>

## 一、Vast.ai 容器模板配置与完整参数

在 Vast.ai 上部署 Isaac Sim，最容易踩坑的地方是**启动命令、许可环境变量与 WebRTC 端口映射**。为了避免实例启动后进程直接退出或外网无法建立流式传输，我先建立了一套可复用的模板（`Isaac Sim 6.0.1`），把环境变量、端口、SSH 启动模式与硬件筛选条件一次性固化。

<figure class="fig">
  <img src="/images/isaac-sim-container/01-vastai-template-config.avif" alt="Vast.ai 中配置 Isaac Sim 6.0.1 容器模板的界面截图，包含镜像地址、Docker Options、端口与环境变量" width="1552" height="890" loading="lazy" />
  <figcaption><b>FIG 01</b> — Vast.ai 容器模板配置实拍：指定官方镜像 <code>nvcr.io/nvidia/isaac-sim:6.0.1</code>、接受 EULA 与隐私协议、映射 <code>49100/tcp</code> 与 <code>47998/udp</code>，并将 On-start Script 设为 <code>tail -f /dev/null</code> 保持容器常驻以便 SSH 手动拉起仿真。</figcaption>
</figure>

以下是我在模板中使用的完整参数对照表：

| 配置项 | 参数值 | 说明 |
| :--- | :--- | :--- |
| **Template Name / Description** | `Isaac Sim 6.0.1` | 模板名称与描述 |
| **Image Path:Tag** | `nvcr.io/nvidia/isaac-sim:6.0.1` | 官方 NGC 镜像，Version Tag 设为 `6.0.1` |
| **Docker Repository Auth** | 留空 | 可匿名拉取，免 NGC key |
| **Visibility** | `Private` | 仅自己账号可见与复用 |
| **Docker Options** | `-e ACCEPT_EULA=Y -e PRIVACY_CONSENT=Y -p 49100:49100/tcp -p 47998:47998/udp` | 同时注入环境变量并声明流式传输端口 |
| **Ports** | `49100` (TCP), `47998` (UDP) | 分别为 WebRTC 信令端口与媒体流端口 |
| **Env Vars** | `ACCEPT_EULA=Y`, `PRIVACY_CONSENT=Y` | 无人值守启动必需的许可与隐私确认 |
| **Launch Mode** | `Interactive shell server, SSH` | 勾选 `Use direct SSH connection` 获取直连低延迟体验 |
| **On-start Script** | `tail -f /dev/null` | 保持容器常驻运行，避免未接显示器直接退出 |
| **Extra Filters** | `cpu_arch=amd64 cuda_max_good>=12.4 compute_cap>=750` | 过滤掉架构不符或驱动/算力过旧的主机 |
| **Disk Space** | `100 GB` | 镜像本体 20 GB+，加上解压与 shader cache 需预留充足空间 |

### 相比默认模板修改的地方

- 移除不适用的通用端口（`1111` / `6006` / `8080` / `8384` / `10100` / `10200` / 无效的 `72299`）与 `OPEN_BUTTON_*` / `JUPYTER_DIR` / `DATA_DIRECTORY` / `PORTAL_CONFIG`。
- `Disk Space` 从 `16 GB` 提高到 `100 GB`（镜像本体 20 GB+，加上解压与 shader cache）。
- `Launch Mode` 从 `Jupyter` 改为 `Interactive shell server, SSH`。
- `On-start Script` 从 `entrypoint.sh` 改为 `tail -f /dev/null`。
- `Extra Filters` 移除 `arm64`，锁定 `cpu_arch=amd64`（官方不支持 `aarch64` livestreaming）。

对应的 **Vast.ai CLI** 创建命令如下（将 `<OFFER_ID>` 替换为筛选出的具体实例编号即可直接执行）：

```bash
vastai create instance <OFFER_ID> --image nvcr.io/nvidia/isaac-sim:6.0.1 --env '-e ACCEPT_EULA=Y -e PRIVACY_CONSENT=Y -p 49100:49100/tcp -p 47998:47998/udp' --onstart-cmd 'tail -f /dev/null' --disk 100 --ssh --direct
```

## 二、网络拓扑：NAT 端口映射与 WebRTC 串流链路

在公有云或算力租赁平台上，容器内部的 `49100/tcp` 与 `47998/udp` 通常不会直接暴露在公网同号端口上，而是经过主机层的 **NAT 映射**分配到一段动态外部端口。本地客户端连接时，必须填写**映射后的公网 IP 与外部端口**；而在容器内启动 Isaac Sim headless 模式时，也需要显式声明外部可达地址，否则 ICE 协商会失败。

<figure class="fig">
  <img src="/images/isaac-sim-container/fig01-vastai-webrtc-port-flow.svg" alt="Vast.ai NAT 端口映射与 Isaac Sim WebRTC 串流数据流示意图" width="1200" height="480" loading="lazy" />
  <figcaption><b>FIG 02</b> — 本地 WebRTC Streaming Client 2.0.0 与云端 Isaac Sim 容器之间的连接链路：SSH（<code>22/tcp</code>）用于启动和管理进程，WebRTC 信令走 <code>49100/tcp</code>，实时视频与交互流走 <code>47998/udp</code>。</figcaption>
</figure>

> **选卡要求（RT Core + NVENC）：** Isaac Sim 的实时光追与 WebRTC 远程串流同时依赖 **RT Core** 与 GPU 硬件视频编码器（**NVENC**）。选卡建议 **VRAM ≥ 24 GB**，优先选择 `RTX 5090` / `RTX 4090` / `RTX 3090` / `RTX A6000` / `L40S`；务必避开 `A100` / `H100`（无 RT Core 与 NVENC）以及 `L4`（非 RTX）。此外，主机下载带宽建议 **`≥ 200 Mbps`**，镜像版本务必选择 **`5.0+`**（旧版 `4.5.0` 在公网环境下容易白屏）。

## 三、筛选 GPU 实例：为什么选单卡 RTX 5090

应用模板后，Vast.ai 搜索页会自动带上 `Disk Size Min: 100 GB` 与 `CUDA Version Min: 12.4` 等筛选条件。对比页面上同时出现的显卡报价：

- **1x RTX PRO 6000（96 GB VRAM）**：按需价格约 `$1.335–$1.457/hr`，适合超大规模场景与多路渲染，但单人实验成本偏高。
- **1x RTX 5090（32 GB VRAM, 1458.0 GB/s 带宽, 107.6 TFLOPS）**：按需价格低至 **`$0.562/hr`**（实测租赁的另一台高速节点为 **`$0.688/hr`**），性价比非常突出，足以流畅运行 Isaac Sim 实时光追与常见人形机器人 USD 资产。

<figure class="fig">
  <img src="/images/isaac-sim-container/02-vastai-select-rtx5090.avif" alt="Vast.ai 搜索市场筛选 Isaac Sim 6.0.1 模板并比较 RTX PRO 6000 与 RTX 5090 按需价格的截图" width="1600" height="791" loading="lazy" />
  <figcaption><b>FIG 03</b> — Vast.ai 算力市场筛选结果：挂载 <code>Isaac Sim 6.0.1</code> 模板后，单卡 RTX 5090（32 GB VRAM）报价 <code>$0.562/hr</code>，相比同场 RTX PRO 6000（<code>$1.335–$1.457/hr</code>）具备更低的实验门槛。</figcaption>
</figure>

在决定镜像版本与长期成本时，我也对照了 **`6.0.1`** 与 **`6.1.0`** 的核心差异以及按小时租用成本曲线：

<figure class="fig">
  <img src="/images/isaac-sim-container/fig02-version-and-cost-comparison.svg" alt="Isaac Sim 6.0.1 与 6.1.0 核心特性及 Vast.ai GPU 每小时租赁成本对比图" width="1200" height="420" loading="lazy" />
  <figcaption><b>FIG 04</b> — 版本特性与每小时算力成本对比：<code>6.0.1</code> 是本文实测使用的稳定镜像（基于 Kit SDK <code>110.1.2</code>），而 2026 年 9 月发布的 <code>6.1.0</code> 进一步带来容器扩展热重载、Newton 接触模型更新与实验性 System Identification 等能力。</figcaption>
</figure>

## 四、实例就绪：查看 NAT 端口映射与启动 Headless 串流

实例状态变为 `running` 后，点击卡片上的 `IP & Port Info` 即可看到该台主机分配的静态公网 IP 与映射关系。以下是我本次实例（`$0.688/hr`）的真实输出示例（读者复现时请**务必替换为你自己实例分配到的公网 IP 和端口号**）：

- **Public IP Address**：`192.234.50.233`
- **SSH 直连**：`192.234.50.233:2909 -> 22/tcp`
- **WebRTC 媒体流**：`192.234.50.233:2957 -> 47998/udp`
- **WebRTC 信令**：`192.234.50.233:2962 -> 49100/tcp`

<figure class="fig">
  <img src="/images/isaac-sim-container/03-vastai-port-mapping.avif" alt="Vast.ai 实例 IP 与 Port Info 弹窗截图，展示 22/tcp、47998/udp 与 49100/tcp 的公网 NAT 映射端口" width="1600" height="787" loading="lazy" />
  <figcaption><b>FIG 05</b> — Vast.ai <code>IP &amp; Port Info</code> 实拍：外部端口范围 <code>2909-2962</code>，其中 <code>:2909</code> 转发至容器 <code>22/tcp</code>（SSH），<code>:2957</code> 转发至 <code>47998/udp</code>，<code>:2962</code> 转发至 <code>49100/tcp</code>。复现时请替换为自己实例实际分配的地址与端口。</figcaption>
</figure>

通过 SSH 登录容器后，先用 `nvidia-smi` 检查驱动版本（建议 `≥ 550`），再查询公网 IP 并显式携带环境变量通过 `runheadless.sh` 启动无头串流服务：

```bash
nvidia-smi
cd /isaac-sim
PUBLIC_IP=$(curl -s ifconfig.me)
ACCEPT_EULA=Y PRIVACY_CONSENT=Y ./runheadless.sh --allow-root --/app/livestream/publicEndpointAddress=$PUBLIC_IP --/app/livestream/port=49100
```

> **启动细节提示：** Vast.ai 的 SSH / `tmux` login shell 不一定继承 Docker `-e` 变量，因此务必在命令前显式加上 `ACCEPT_EULA=Y PRIVACY_CONSENT=Y`。若宿主机驱动在 `535.255+` 区间触发版本校验报错，可追加 `--/rtx/verifyDriverVersion/enabled=false`。首次启动编译 shader 需约 **3–5 分钟**，终端看到 `Isaac Sim Full Streaming App is loaded.` 才算真正就绪。

如果你需要自定义默认端口或通过环境变量驱动容器启动，也可以留意官方容器文档提供的相关变量：

- `ISAACSIM_SIGNAL_PORT`：覆盖 WebRTC 信令端口（默认 `49100`）。
- `ISAACSIM_STREAM_PORT`：覆盖 WebRTC 媒体流端口（默认 `47998`）。
- `WEB_VIEWER_PORT`：如启用基于浏览器的 Web Viewer 入口时使用的监听端口。

> **安全与省钱收尾 SOP：** Isaac Sim 的默认串流端点**不包含内置身份认证与端到端加密**。在公网实例上实验时，建议通过防火墙白名单、VPN、SSH 隧道或 TLS 反向代理限制访问来源。实验结束后请按顺序执行省钱收尾：**`File → Exit`** → **关闭本地客户端** → **回 Vast.ai 控制台点击 Destroy**（注意不是只停机，停机仍可能产生存储费用）。

## 五、下载 WebRTC 客户端并实测 1X Neo 场景

服务端拉起后，本地只需安装官方提供的 **`Isaac Sim WebRTC Streaming Client 2.0.0`**（2026 年 6 月发布）。相比早期版本，2.0.0 针对新版本 Kit / Isaac Sim 串流协议做了兼容与稳定性更新，提供 Linux（AppImage / Deb）、Windows（`.exe` / `.msi`）和 macOS 安装包。

<figure class="fig">
  <img src="/images/isaac-sim-container/04-webrtc-client-download.avif" alt="Isaac Sim 文档中的 WebRTC Streaming Client 2.0.0 下载页面截图" width="1600" height="805" loading="lazy" />
  <figcaption><b>FIG 06</b> — 官方 <code>Livestream Clients</code> 文档页面：下载并安装 <code>Isaac Sim WebRTC Streaming Client 2.0.0</code>（支持 Windows、Linux 与 macOS），连接时填入 Vast.ai 提供的公网 IP 与映射后的信令端口。</figcaption>
</figure>

在客户端填入实例公网 IP 与映射后的信令端口连接成功后，完整的 Isaac Sim GUI 便会以低延迟画面呈现在本地桌面上。我随即从官方资产库加载了 **1X `Neo.usd`** 人形机器人并放入 `SimpleRoom` 室内场景，同时展开右侧 **Robot Inspector** 检查关节树与层级属性。

<figure class="fig">
  <img src="/images/isaac-sim-container/05-isaac-sim-webrtc-neo.avif" alt="通过 Isaac Sim WebRTC Streaming Client 2.0.0 远程操控云端 RTX 5090 运行 1X Neo 人形机器人场景的截图，显示 59.99 FPS 与显存占用" width="1600" height="941" loading="lazy" />
  <figcaption><b>FIG 07</b> — 实测串流视口：使用 <code>RTX - Real-Time 2.0</code> 在 <code>1280×720</code> 分辨率下稳定跑出 <code>59.99 FPS (16.67 ms)</code>，画面顶部提示 <code>RTX 5090: 1.3 GiB used, 26.3 GiB available</code>，进程内存 <code>6.8 GiB used, 97.6 GiB available</code>，场景中选中了 <code>/SimpleRoom/Towel_Room01_floor_bottom_218</code> 并载入 1X <code>Neo.usd</code> 机器人，右侧已打开 <code>Robot Inspector</code>。</figcaption>
</figure>

从右上角的状态栏与实时 HUD 可以直接读取这组非常健康的运行指标：

| 指标 | 实测数值 |
| :--- | :--- |
| **渲染模式** | `RTX - Real-Time 2.0` |
| **视口分辨率** | `1280×720` |
| **帧率与帧耗时** | `59.99 FPS (16.67 ms)` |
| **GPU 显存占用（RTX 5090）** | `1.3 GiB used, 26.3 GiB available` |
| **进程内存占用** | `6.8 GiB used, 97.6 GiB available` |
| **当前加载场景 / 资产** | `1X Neo.usd` 与 `/SimpleRoom/Towel_Room01_floor_bottom_218` |

## 六、6.0.1 与 6.1.0 版本怎么选？

细看上面 `FIG 07` 的右上角，还能看到一条 `NEW VERSION DETECTED` 横幅提示。结合官方 Release Notes，如果你现在新建模板，可以按需求决定留在 `6.0.1` 还是直接升级到 `6.1.0`：

- **Isaac Sim `6.0.1`（本文实测版本）**：基于 **`Kit SDK 110.1.2`**，包含 **NuRec / MobilityGen** 相关更新与多项资产转换器（asset converters）改进，镜像生态成熟，与 **`WebRTC Streaming Client 2.0.0`** 配合稳定。
- **Isaac Sim `6.1.0`（2026 年 9 月发布）**：重点增强了**容器化扩展热重载（container extension hot-reload）**、基于 **Newton** 的 **hydroelastic / SDF 接触求解**，并引入实验性的 **System Identification** 与面向 **MJWarp** 的 **Gains Tuner**。同样搭配 `WebRTC Streaming Client 2.0.0`（或文档标注的对应版本）即可完成远程串流。

对于第一次跑通流程的开发者而言，本文这套 Vast.ai 模板参数几乎不需要大改，只需将镜像标签从 `6.0.1` 改为 `6.1.0`，即可平滑切换到新版本体验。

## 七、实测踩坑记录（2026-12-21）

在最终用 `6.0.1` 稳定跑通之前，我也在另一台 Vast.ai 实例上做过完整排障。以下记录来自先前测试实例 **`66981751`（Host `584534`）**，配置为 `1x RTX 5090`（`32,607 MiB` VRAM，Driver `595.91.07` / CUDA `13.2`）、Xeon Gold 6530（16 vCPU）、RAM `32.2 GB`、Disk `100 GB`、公网 IP `113.207.71.11`、开放 125 个端口、下载 `3077 Mbps`：

- **SSH 连接时机：** 实例处于 `Loading...` 阶段时（容器后台正在补装 `openssh-server`，例如日志出现 `#7 Selecting previously unselected package libgdbm6t64:amd64`），此时发起 SSH 会返回 `Connection refused`，需要等到状态切换为 `Running`；连入后默认运行在 `tmux` 会话内。
- **EULA 环境变量未继承：** 直接执行 `./runheadless.sh` 会报错 `Please accept the EULA above by setting the ACCEPT_EULA environment variable.`，必须在命令前显式加上 `ACCEPT_EULA=Y PRIVACY_CONSENT=Y`。
- **客户端版本与体积：** `5.1.0` 容器对应的是 **`WebRTC Streaming Client 1.1.5`**（约 168–215 MB 的轻量播放器，位于 `5.1.0/installation/download.html` 的 Latest Release 表，而非 `manual_livestream_clients.html`）；切换至 `6.0.1` 后直接使用 **`2.0.0`**。
- **`5.1.0` + Driver `595.91.07` Segfault（改用 `6.0.1` 解决）：** `5.1.0` 在 RTX 5090 + Driver `595.91.07` 环境下启动即触发 `Segmentation fault`（backtrace 含 `libomni.hydra.rtx.plugin.so!+0x4459` / `librtx.scenedb.plugin.so`），原因是 `5.1.0` 官方验证驱动为 `580.x`，与 R595 驱动存在已知不兼容。将 Template 镜像升级为 `nvcr.io/nvidia/isaac-sim:6.0.1` 后，容器成功启动并达成前述 **`59.99 FPS`** 的实测画面。

## 小结

用 **不到 `$0.70/hr`** 的单张云端 **RTX 5090**，配合一条 `vastai create instance` 命令、`49100/tcp` + `47998/udp` 端口映射，以及 **`Isaac Sim WebRTC Streaming Client 2.0.0`**，就能在本地轻薄本上以接近 **60 FPS** 的流畅度交互操作 **1X Neo** 人形机器人场景——而且显存还富余超过 **26 GiB**，足够继续叠加更多传感器、物理物体或并行环境。

<p class="mfig-source-note"><strong>全部官方参考链接（Primary Sources）：</strong><a href="https://docs.isaacsim.omniverse.nvidia.com/6.1.0/installation/download.html">Download Isaac Sim 6.1.0</a> · <a href="https://docs.isaacsim.omniverse.nvidia.com/6.0.1/installation/download.html">Download Isaac Sim 6.0.1</a> · <a href="https://docs.isaacsim.omniverse.nvidia.com/6.1.0/installation/install_container.html">Container Installation (6.1.0)</a> · <a href="https://docs.isaacsim.omniverse.nvidia.com/6.0.1/installation/install_container.html">Container Installation (6.0.1)</a> · <a href="https://docs.isaacsim.omniverse.nvidia.com/6.1.0/installation/manual_livestream_clients.html">Livestream Clients (6.1.0)</a> · <a href="https://docs.isaacsim.omniverse.nvidia.com/6.1.0/installation/requirements.html">System Requirements (6.1.0)</a> · <a href="https://docs.isaacsim.omniverse.nvidia.com/6.0.1/overview/release_notes.html">Isaac Sim 6.0.1 Release Notes</a> · <a href="https://docs.isaacsim.omniverse.nvidia.com/6.1.0/overview/release_notes.html">Isaac Sim 6.1.0 Release Notes</a> · <a href="https://catalog.ngc.nvidia.com/orgs/nvidia/containers/isaac-sim">NVIDIA NGC Catalog — Isaac Sim Container</a> · <a href="https://github.com/isaac-sim/IsaacSim">Isaac Sim GitHub Repository</a> · <a href="https://docs.vast.ai/guides/get-started">Vast.ai Documentation</a></p>
