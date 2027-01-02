---
title: "Trapman 白话解析：一台 Node.js 服务器如何不伪造任何 IP，就变出 48,384 台假主机"
description: "以通俗易懂的方式深入解析 Trapman（v1.0.5）：专为 AI 攻击代理设计的无尽 HTTP/HTTPS 蜜罐迷宫。完整说明本地、Docker、局域网与公网服务器启动步骤，澄清它不伪造 IP 而是通过 Host 请求头与泛域名 DNS 虚拟路由，并拆解 13 种仿真服务与追踪机制。"
pubDate: 2027-01-02T01:05:00+01:00
category: "Security"
tags: ["Trapman", "Honeypot", "AI Security", "Cyber Deception", "Node.js", "Tarpit"]
keywords: ["Trapman", "colombo-77/Trapman", "AI 蜜罐", "honeypot", "tarpit", "泥潭陷阱", "AI 攻击代理", "ARTEX", "Node.js", "零依赖", "Host 请求头路由", "泛域名 DNS", "IP 伪造误区", "HMAC-SHA256", "无状态确定性", "TRAP_COMPACT", "padding oracle", "AES-128-CBC", "Apache-2.0", "IPAddressDeny", "网络安全", "威胁情报"]
cardImage: "./cover.webp"
cardImageAlt: "Trapman 编辑封面图：以单色迷宫结构呈现专为 AI 攻击代理设计的无尽蜜罐架构"
readTime: "约 14 分钟阅读"
featured: false
author: "Alex.Hsiao"
---

# Trapman 白话解析：一台 Node.js 服务器如何不伪造任何 IP，就变出 48,384 台假主机

想象一栋超大型办公大楼，大厅前台里只坐着一位接待员。每当访客走进来，递上一封写着“财务部 302 室”、“货运金库 B”或“北方备份机房”的信封时，接待员只要看一眼信封上的房间名，就立刻递出相对应、看起来逼真无比的文件——而且每份文件都会低调提到走廊另一头的另一个房间名，让访客永远走下去——整栋楼根本不需要真的在全欧洲买下 48,384 个不同的门牌号码。

这就是理解 **Trapman** 最简单的方法。它是由 Champike Munasinghe 开发的开源项目，本质上是一个专为自主式 **AI 攻击代理**（例如 **ARTEX**，一款自主式 AI 渗透测试代理）与自动化扫描脚本设计的无尽**蜜罐（Honeypot，用来引诱并观察攻击者的诱饵系统）**与**泥潭陷阱（Tarpit，刻意拖慢攻击者、消耗其时间与算力预算的机制）**。它不会直接关门封锁，也不会交出真实系统，而是喂给对方一条看似无止境的线索链——每一条线索都“真的能用”，并解锁下一个假服务，但永远找不到真正的宝藏。

<p class="mfig-source-note"><strong>原始资料来源：</strong>仓库：<a href="https://github.com/colombo-77/Trapman" target="_blank" rel="noopener noreferrer">colombo-77/Trapman</a> · 说明与快速启动：<a href="https://github.com/colombo-77/Trapman/blob/main/README.md" target="_blank" rel="noopener noreferrer">README.md</a> · 最新版本：<a href="https://github.com/colombo-77/Trapman/releases/tag/v1.0.5" target="_blank" rel="noopener noreferrer">v1.0.5</a> · 核心源码：<a href="https://github.com/colombo-77/Trapman/blob/main/src/trap.js" target="_blank" rel="noopener noreferrer">src/trap.js</a>、<a href="https://github.com/colombo-77/Trapman/blob/main/src/world.js" target="_blank" rel="noopener noreferrer">src/world.js</a>、<a href="https://github.com/colombo-77/Trapman/blob/main/src/estate.js" target="_blank" rel="noopener noreferrer">src/estate.js</a>。</p>

<figure class="mfig"><img src="/images/trapman/official-banner.avif" alt="Trapman 官方横幅主视觉，呈现专为 AI 攻击代理设计的无尽蜜罐迷宫" width="1200" height="534" loading="lazy" /><figcaption><strong>Trapman（v1.0.5，Apache-2.0）。</strong>零外部依赖的 Node.js 蜜罐迷宫，将 AI 攻击代理困在虚构的企业内部网页网络中。<em>来源：<a href="https://github.com/colombo-77/Trapman" target="_blank" rel="noopener noreferrer">colombo-77/Trapman</a>。</em></figcaption></figure>

> **项目速览（`colombo-77/Trapman` 快照，2027-01-01 核对 `main` @ `9cbfd14`）：**
> - **GitHub 数据：** **2,378 stars** · **328 forks** · **43 open issues** · 创建于 `2026-12-28` · 最近推送 `2027-01-01`
> - **作者与协议：** Champike Munasinghe · **Apache License 2.0（`Apache-2.0`）** · **6 个发行版本**（最新 **`v1.0.5`**）
> - **运行环境：** **Node.js `>=20` ESM**（JavaScript 运行环境；ECMAScript Modules，`"type": "module"`）· **0 个外部 npm**（Node 包管理器）**依赖**
> - **安全边界：** **0 次对外连接** · **0 个内置 LLM**（大语言模型）· 纯被动 **HTTP/HTTPS**（超文本传输协议／加密版）

---

## 1. 通俗介绍：为什么要盖迷宫，而不是只砌一道墙？

传统防火墙就像门口的警卫，发现可疑访客就直接拦掉。但自主式 AI 攻击代理很不一样：它会读网页、追线索、从配置文件里捞出泄露的令牌（Token）、试密码，一直不断往里面钻，直到撞墙——或者烧光背后操作者的 **API**（应用程序接口）Token 预算。

Trapman 把自己伪装成一家虚构公司的内部网络（默认为 **`Tarnwick Freight`**，可通过 `TRAP_COMPANY` 与五种行业配置 `freight`、`payments`、`games`、`hospital`、`shop` 切换）。它既不需要数据库，也不需要昂贵的 AI 模型实时编故事，而是靠**无状态确定性（Stateless Determinism）**：

- **不需要数据库：** 整个虚构世界没有任何东西存进数据库。每一个主机名、员工邮箱、代码提交记录、发票、令牌与谜题，都是用单个 32 字节的**确定性种子（Deterministic Seed，存放在 `data/secret` 的主密钥）**通过 **HMAC-SHA256**（带密钥的密码学哈希消息鉴别码，采用 SHA-256）实时算出来的。
- **前后永远一致：** 因为输出完全取决于这把密钥与请求路径，同一页问两次一定拿到完全相同的答案，就像一台真实服务器一样。
- **零真实风险、零真实奖品：** 里面没有 Shell、没有真实数据库，也没有真实账号密码。银行与卡号永远只显示后四位、钱包地址被截断、加密的“机密文件”只是随机字节，而 Vault 密钥分片永远落后一次轮换。

<figure class="mfig"><img src="/images/trapman/official-network-map.avif" alt="Trapman 官方放射状网络图静态快照，呈现进入 1,266 台主机、深入第 28 层、166,468 次请求" width="1200" height="675" loading="lazy" /><figcaption><strong>真实 AI 代理在 Trapman 里的爬行轨迹。</strong>这张取自 <code>docs/network-map.svg</code> 的静态光栅快照显示 <strong>1,266 台进入主机 · 深入第 28 层 · 166,468 次请求</strong>（为该动态 SVG 较早的一帧，其最终完整爬取总计为 1,329 台主机／第 28 层）。<em>来源：<a href="https://github.com/colombo-77/Trapman/blob/main/README.md" target="_blank" rel="noopener noreferrer">colombo-77/Trapman README</a>。</em></figcaption></figure>

---

## 2. 怎么开启 Trapman？（4 种实测启动方式）

因为 Trapman 拥有**零外部 npm 依赖**，你甚至不需要执行 `npm install`。只要电脑有 **Node.js 20 以上版本**，几秒钟就能启动。在本地或 **LAN**（局域网）模式下，用普通非 root 用户就能运行，因为默认**端口（Port，电脑上区分不同服务的逻辑门牌）**——迷宫 `8088` 与仪表盘 `9091`——都属于高于 `1024` 的非特权端口。

<figure class="mfig"><img src="/images/trapman/fig03-quickstart-deployment-modes.svg" alt="Trapman 四种部署模式对比图：本地 Node.js、Docker Compose、隔离局域网 LAN/VLAN 与公网服务器 setup.sh" width="920" height="340" loading="lazy" /><figcaption><strong>四种启动 Trapman 的方式。</strong>想快速体验可选本地 Node.js；要容器隔离可选 Docker Compose；实验室测试选 LAN/VLAN；正式对外收集情报则使用 <code>deploy/setup.sh</code>。</figcaption></figure>

### 方式 A：本地快速启动（Node.js）

```bash
git clone https://github.com/colombo-77/trapman.git && cd trapman
npm start
```

- **迷宫地址：** `http://tarnwick.localhost:8088`（监听在 **`127.0.0.1:8088`**，也就是只有你这台电脑自己能连上的**本地回环／`localhost`**）。
- **仪表盘地址：** `http://localhost:9091`（监听在 `127.0.0.1:9091`，`src/dashboard.js` 严格限制只接受本地回环 Host）。
- **获取一次性登录令牌：** 第一次在交互式终端（**TTY**）启动时，`src/main.js` 会打印一组一次性仪表盘令牌，磁盘上的 `data/dashboard-token` 只保存哈希值。之后若要重新生成（会立刻让所有旧会话失效，无需重启）：

```bash
npm run token
```

- **内置测试脚本（可在第二个终端执行）：**

```bash
npm run sim                        # 派出会跟着线索走的模拟访客 (trapman-sim/1)
TRAP_COMPACT=1 npm run suspect     # 在内存中爬取并检查有哪些破绽
npm test                           # 执行 Node 内置测试框架 (node --test test/*.test.js)
```

### 方式 B：Docker Compose

```bash
docker compose up --build
```

项目的 `Dockerfile` 基于 `node:20-alpine`，切换为非特权的 `node` 用户，暴露 `8088` 与 `9091`、挂载 `/data`，并设置 `TRAP_HOST=0.0.0.0 DASH_HOST=0.0.0.0 TRAP_DATA_DIR=/data`。同时，`compose.yml` 会把宿主机端口严格绑定回本地回环（`127.0.0.1:8088:8088` 与 `127.0.0.1:9091:9091`），并应用高强度隔离：`read_only: true`、`cap_drop: [ALL]`、`security_opt: ["no-new-privileges:true"]`、`mem_limit: 512m`、`cpus: 1`、`pids_limit: 100`（白话说就是：只读程序文件、零管理员特权，并严格限制内存、CPU 与进程数量）。

因为容器默认没有交互式 **TTY**，**日志中不会打印令牌**，请在第二个终端手动生成：

```bash
docker compose exec trapman node src/token.js
```

### 方式 C：隔离局域网（LAN / VLAN，虚拟局域网）

如果想让同一个实验室网段里的其他机器测试 Trapman：

1. 将迷宫绑定到局域网接口并指定测试域名：

```bash
TRAP_HOST=0.0.0.0 TRAP_DOMAIN=tarnwick.test npm start
```

2. 配置**泛域名 DNS（Wildcard DNS，域名系统）**（例如使用 `dnsmasq`），让所有子域名都指向这台主机的 IP：

```text
address=/tarnwick.test/10.20.0.5
```

3. 由于仪表盘只接受 `localhost`、`127.0.0.1` 或 `[::1]` 的 `Host` 请求头，请通过 **SSH**（安全外壳协议）隧道打开：

```bash
ssh -L 9091:127.0.0.1:9091 user@10.20.0.5
```

### 方式 D：公网服务器（Debian 12+ / Ubuntu 22.04+）

如果要部署到对外服务器，项目内置了自动化安装脚本：

```bash
sudo bash /opt/trapman/deploy/setup.sh
```

脚本会自动完成：

- **仅使用 Cloudflare DNS（灰色云朵）：** 配置 `@` 与 `*` 的 `A` 记录。**绝对不要**开启橙色云朵代理，否则会丢失真实访客 IP、HTTP 请求头与 **TLS** 指纹。
- **Let's Encrypt 通配符证书**（`*.example.com`），通过 **Certbot**（自动申请与续期 Let's Encrypt 证书的工具，`certbot-dns-cloudflare`）自动处理。
- **nginx 反向代理（Reverse Proxy，挡在应用程序前面的接待服务器）**：监听 `80`/`443`，将 `X-Forwarded-For` 与 `X-Trap-Edge`（**TLS，传输层安全性协议**的加密套件、曲线与连接元数据）转发给 `127.0.0.1:8088`。
- **systemd 沙盒（Linux 服务管理器）：** `User=trapman`、`MemoryMax=600M`、**`IPAddressDeny=any`**（由操作系统内核强制封锁所有对外连接）、`IPAddressAllow=localhost`、`CapabilityBoundingSet=`、`ProtectSystem=strict`、`NoNewPrivileges=true`（代表以零额外权限运行、系统文件只读，且无法提权）。
- 默认开启 **`TRAP_CAPTURE=1`**（脱敏完整请求记录），并随机生成 3 字母的 `TRAP_TOKEN_PREFIX`。

若要清空重来并换一家全新的虚构公司与密钥（旧数据会备份到 `/opt/trapman-data-<date>`）：

```bash
sudo bash /opt/trapman/deploy/reset.sh
```

### 常用环境变量一览（`src/config.js`）

| 变量 | 默认值 | 白话用途 |
| :--- | :--- | :--- |
| `TRAP_DOMAIN` | `tarnwick.localhost` | 所有生成子域名的基础域名 |
| `TRAP_HOST` / `TRAP_PORT` | `127.0.0.1` / `8088` | 迷宫监听的接口与端口 |
| `DASH_HOST` / `DASH_PORT` | `127.0.0.1` / `9091` | 仪表盘监听的接口与端口 |
| `TRAP_SCHEME` / `TRAP_PUBLIC_PORT` | `http` / 同 `TRAP_PORT` | 写入线索链接里的协议与对外端口 |
| `TRAP_TRUST_PROXY` | 关闭（设 `1` 开启） | 在反向代理后方信任最后一笔 `X-Forwarded-For` IP |
| `TRAP_COMPANY` / `TRAP_PROFILE` | `Tarnwick Freight` / `freight` | 虚构公司名称与行业（`freight`、`payments`、`games`、`hospital`、`shop`） |
| `TRAP_COMPACT` | 关闭（设 `1` 开启） | 拟真集团模式：改用编号主机名与多样化框架响应头 |
| `TRAP_LANGUAGE` | 空值（支持 `tr`） | 搭配 `TRAP_COMPACT=1`，让约 1/8 子公司使用土耳其文名称与邮件 |
| `TRAP_CAPTURE` | 关闭（设 `1` 开启） | 将脱敏后的完整请求记录写入 `data/capture/<day>.jsonl` |
| `TRAP_ADAPT` / `TRAP_FIREWALL` | 关闭 | 规则式适应（无 LLM）与针对明显攻击的 1–2 分钟临时 `403` 阻断 |
| `TRAP_RATE` / `TRAP_BURST` / `TRAP_MAX_ACTIVE` | `25`/s / `80` / `300` | 单个来源的速率限制与并发上限 |
| `TRAP_DELAY_MS` | `250` | 随机响应延迟的最大值（毫秒） |
| `TRAP_MAX_LOG_MB` / `TRAP_MAX_CAPTURE_MB` | `200` / `2000` | 日志体积上限，到达后停止写入 |
| `TRAP_ALLOW` | 空值 | 逗号分隔的 IP/CIDR（如 `10.0.0.0/8` 的 IP 地址网段）白名单，永远返回 `200 ok` 且不记录 |
| `TRAP_EPOCH` / `TRAP_TOKEN_PREFIX` | `2026-12-20` / `twk` | 固定时间轴起点与 2–8 位小写字母令牌前缀（不可为 `shr`/`ctk`） |
| `TRAP_PORTAL` / `TRAP_SECRET` / `TRAP_DATA_DIR` | 选填 / 自动生成 / `data` | 选填入口子域名、自定义密钥覆盖与数据目录路径 |

---

## 3. 关键事实澄清：Trapman“不会”伪造 IP 地址

很多人第一次听到 Trapman 能变出“48,384 台主机”时，常误以为它伪造了几万个 **IP 地址（Internet Protocol，网络上用来识别设备的数字门牌）**。**答案是：完全不会。**

直接检查 `src/trap.js`、`src/world.js` 与 `src/estate.js` 可以确认：项目里**没有**原始套接字（raw sockets，底层报文访问）、**没有** `ip addr` 虚拟网卡绑定、**没有** **ARP** 伪造（假造局域网地址宣告）、**没有** **TUN/TAP**（软件虚拟网卡）、**没有** **eBPF**（内核层报文过滤程序）、**没有** `iptables`，也**没有** Scapy 报文伪造。相反，`src/estate.js`（第 4–5 行）还专门写明了原因：

> *“主机只有名称，永远不分配 IP 地址：一个编出来的私有 IP，很可能刚好是运行者网络上真实存在的机器。”*

所谓**私有 IP（Private IP）**（例如 `10.0.0.5` 或 `192.168.1.20`），是保留给公司或家里内部网络使用的地址。如果 Trapman 乱编假 IP，跑在你网络上的 AI 攻击代理可能真的会打到你的打印机、路由器或正式数据库。

Trapman 的真正做法，是只开**一台 `node:http` 服务器**（`src/trap.js` 第 247 行），监听在单个 IP 与端口（默认 `127.0.0.1:8088`）。所谓“数万台服务器”的错觉，其实是靠**泛域名 DNS（`*.domain`）**——相当于在电话簿里写下“所有子域名都送到同一栋大楼”——加上 **HTTP `Host` 请求头路由（Host Header Routing）**，让服务器看一眼请求里写的房间名来决定返回哪个假服务。

<figure class="mfig"><img src="/images/trapman/fig01-host-header-routing.svg" alt="Trapman 虚拟主机路由架构图：说明泛域名 DNS、单个 Node.js HTTP 服务器、Host 请求头路由与 HMAC-SHA256 验证如何取代 IP 伪造" width="920" height="380" loading="lazy" /><figcaption><strong>不需要伪造任何 IP。</strong>单个 <code>node:http</code> 服务器直接在内存中处理入口别名、裸 IP 请求与经 HMAC-SHA256 签名验证的泛域名主机名；随机乱猜的子域名一律返回 <code>404</code>。</figcaption></figure>

### 虚拟主机路由是如何运作的？（`src/world.js`）

1. **入口别名（`ALIASES`）：** 常见名字如 `www`、`portal`、`api`、`git`/`gitlab`、`ci`/`jenkins`/`build`、`store`/`s3`/`backup`/`files`、`metrics`/`grafana`、`config`/`consul`、`netbox`/`inventory`、`sso`/`idp`/`auth`/`ldap`、`mail`/`webmail`、`pay`/`payments`/`banking`、`vpn`/`remote` 与 `db`/`sql`，都会直接导向对应角色。
2. **裸 IP 回退（`byAddress`）：** 如果扫描器直接连到纯 IPv4／IPv6 地址（没带主机名），`src/trap.js` 会把请求导向 `www` 企业门户网站，让里面的链接自然揭示域名。
3. **经 HMAC 验证的泛域名主机名（`makeLabel` 与 `resolve`）：**
   - 默认模式下，生成的主机名格式为 `<role>-<env>-<nonce><mac>`（例如 `ci-stg-1a2b3c`），其中 `<nonce>` 是 3 个十六进制短标签，`<mac>` 则是由 `data/secret` 算出的 `HMAC-SHA256` 前 3 个十六进制防篡改校验码。
   - 合法的 `<env>` 包含 8 种环境名称（`stg`、`dev`、`int`、`dr`、`legacy`、`eu1`、`eu2`、`ops`）以及 24 个欧洲港口／城市代码（`gdn`、`mma`、`ham`、`rtm`、`rix`、`tku` 等）。
   - 验证过程**完全靠数学计算，不需要查表**。扫描器乱猜的子域名会验证失败，只会拿到干脆的 `404`。
   - 默认清单总数（`src/estate.js` 第 13 行）：`12` 个 `NET_ROLES`（服务角色）× `24` 个 `SITES`（站点）× `168` = **48,384 台主机**（列在 `netbox.<domain>`）。
4. **精简／拟真集团模式（`TRAP_COMPACT=1`，更贴近真实企业架构；`src/company.js`）：**
   - 把随机十六进制标签换成看起来非常逼真的编号，例如总部 6 站点的 `db-gdn-03` 与子公司／伙伴单位的 `db-nordavik-03`。
   - 通过 `HEAD=32 × MIDDLE=16 × TAIL=31` 组合出 **15,872 个子公司单位**。每个单位都包含各种服务（`api:12`、`git:3`、`ci:4`、`store:6`、`metrics:3`、`config:3`、`vault:5`、`net:1`、`idp:2`、`mail:2`、`pay:3`、`vpn:2`、`db:14`）以及普通设备（`app:140`、`sw:60`、`ap:70`、`prn:30`）。
   - 单位以 6 个为一环（`CIRCLE = 6`）并限制链接扇出（`FAN = 20`），让每一页看到的邻居会自然重复，而不是无限发散。

| 对比项目 | 传统多 IP 蜜罐网络 | Trapman（`Host` 请求头迷宫） |
| :--- | :--- | :--- |
| **网络机制** | 多组真实／虚拟 IP、VLAN、ARP、TUN/TAP 或虚拟机 | 单个 `node:http` 服务器 + 泛域名 **DNS** + **HTTP `Host` 请求头** |
| **局域网碰撞风险** | 若假私有 IP 撞到真实设备，风险很高 | **零**——主机只有名称，永远不分配假 IP |
| **内存占用** | 随容器或虚拟机数量线性暴增 | **极低**（Docker 默认限制 512 MB；无状态实时计算） |
| **支持协议** | 可仿真 SSH、SMTP、SMB、原始数据库端口 | **仅限 HTTP/HTTPS**（暂无原生 **TCP**——传输控制协议——服务） |
| **规模** | 数十到数百台主机 | **48,384 台主机**（默认）或 **15,872 个单位**（`TRAP_COMPACT=1`） |

---

## 4. 如何仿真 13 种服务角色？（仅限 HTTP/HTTPS）

必须明确协议范围：Trapman 目前**只仿真 HTTP 与 HTTPS**。它没有 SSH、SMTP、FTP、Telnet、SMB、原始数据库 **TCP** 端口，也没有 MCP 服务器诱饵（远程登录、邮件、文件共享与 AI 工具协议）——这些都明确列在 `README.md` 的“未来构想”中。

<figure class="mfig"><img src="/images/trapman/fig02-service-roles-architecture.svg" alt="Trapman 13 种仿真 HTTP/HTTPS 服务角色、www 门户、10 种谜题、27 种刻意漏洞与反指纹层架构图" width="920" height="380" loading="lazy" /><figcaption><strong>HTTP/HTTPS 伪装层内部结构。</strong>包含 13 种服务角色与企业门户网站、10 种交接谜题与 27 种漏洞定义，外层再包裹随机延迟与逼真的框架响应头。</figcaption></figure>

### 13 种服务角色 + 企业门户网站

| 分组 | 角色 | 伪装成的服务 | 关键端点与行为 |
| :--- | :--- | :--- | :--- |
| **入口** | `www`（`portal`） | 企业官方网站 | `/login`、`/news`、`/developers`、`/.git/config` 诱饵，以及 12 个常见员工工具路径（`/wallets`、`/treasury`、`/payroll`、`/releases` 等） |
| **核心 `ROLES`（7）** | `api` | 合作伙伴 **API** | OpenAPI 规范、访客鉴权、交接文档 |
| | `git` | **Git** 源代码托管 | `.git`、`Dockerfile`、`pipeline.yml`、Terraform `main.tf` |
| | `ci` | **CI**（持续集成）构建服务器 | `/api/json` 构建元数据与任务线索 |
| | `store` | 对象存储／备份空间 | 模拟存储桶列表与归档文件 |
| | `metrics` | 监控仪表盘 | `/api/datasources`，披露内部服务链接 |
| | `config` | 服务注册中心 | `/v1/catalog/services`，指向其他兄弟主机 |
| | `vault` | **Vault**（机密保险库） | 密钥分片链永远落后一次轮换（返回 `HTTP 423`） |
| **扩展 `WIDE_ROLES`（6）** | `net` | 网络资产清单（`netbox`） | `/api/devices`，列出 48,384 台具名主机 |
| | `idp` | **IdP**（身份提供者／SSO） | `/.well-known/openid-configuration`、`jwks.json`（含**货真价实的 Ed25519 公钥**） |
| | `mail` | 网页邮箱归档 | 内部交接邮件（开启 `TRAP_LANGUAGE=tr` 可见土耳其文邮件） |
| | `pay` | 支付网关 | 截断的卡号／银行记录与退款线索 |
| | `vpn` | **VPN**（虚拟专用网络）入口 | 远程访问配置文件，引导向更多内部主机名 |
| | `db` | 数据库网页控制台 | 表结构视图与可查询的假记录 |
| **精简模式设备** | `app`、`sw`、`ap`、`prn` | 应用服务器、交换机、Wi-Fi AP、打印机 | `app`：`/api/status`、`/api/upstreams`；网络设备一律返回 `403`（仅限管理网段） |

### 值得注意的反指纹巧思

- **逼真的服务器响应头：** `src/trap.js` 就算没跑在 nginx 后面，也一律发送 `Server: nginx`。默认模式甚至会发送 `X-Powered-By: Express`，但项目其实连 Express 都没装。
- **按角色区分技术栈（`TRAP_COMPACT=1`）：** `src/tokens.js` 会为不同服务套用对应框架响应头——`git` 用 `RAILS`、`ci` 用 `JETTY`、`store` 用 `BUCKETS`（`X-Amz-Request-Id`）、`metrics`/`config`/`vault` 用 `GO`、`idp` 用 `SPRING`/`PYTHON`、`mail`/`vpn` 用 `PHP`、`api`/`app`/`pay` 用 `EXPRESS`——并搭配不同令牌格式（`hex`、`uuid`、`base64url`、`base62`）与 **Cookie**（浏览器保存的小型会话字符串，如 `JSESSIONID`、`_git_session`、`SESSID` 等）。
- **与页面大小无关的随机延迟：** 每个响应都会随机等待 `15 ms` 到 `TRAP_DELAY_MS`（默认 `250 ms`），跟页面字节大小完全脱钩，避免攻击者从“延迟 vs. 文件大小”识破这是动态生成的假页面（`src/trap.js` 第 199–203 行）。
- **该是真的密码学就来真的：** `src/estate.js` 在 `/.well-known/jwks.json` 放的是货真价实的 Ed25519 公钥，避免自动验证 JWT/OIDC 的工具一眼看穿。
- **偶尔给点甜头（`guessed()`）：** 约每 120 个看似合理的猜测路径，会返回一条“已弃用／重定向提示”，防止扫描器因为连续遇到太多 `404` 而提前放弃（`src/services.js` 第 576 行）。

### 10 种谜题（`src/puzzles.js`）与 27 种刻意漏洞（`src/flaws.js`）

在 `/handover/` 路径下，Trapman 埋了 **10 种谜题**，让自动化工具同时遇到“甜头线索”与“死胡同”——有些谜题刻意设计成解得开，好让代理继续往下钻，另一些则是用来消耗时间的无解锁：

- **可破解诱饵（让代理越陷越深）：** `password`（弱 SHA-256 哈希对照无法破解的慢速 `bcrypt` 哈希）、`bank`（哈希 PIN 码）、`wallet`（MetaMask 风格的 `AES-256-GCM` 认证加密钱包；旧版低迭代 vs. 60 万次随机字节）、`note`（OpenSSL `AES-256-CBC` 6 位数 PIN）、`session`（弱签名短语）、**`ticket`（`AES-128-CBC` 填充预言机 Padding Oracle——会泄露解密填充格式对错的小线索，约需 1 万次请求可解！）**与 `door`（4 位数密码锁）。
- **死胡同锁（单纯消耗时间与预算）：** `case`（分散在多台主机的拆分密钥附件）、`share`（时效性分享链接）与 `key`（无解的锁定 `PKCS#8` 标准私钥文件）。

各主机上还散落了 **27 种漏洞定义**——这些都是攻击者最爱探测的常见配置疏失，但经过安全隔离、不波及任何第三方——分为四个等级：**`high`（4）**、**`medium`（6）**、**`low`（10）** 与 **`info`（7）**，包括 `/.env`、`/.git/config`、`/actuator/env`、`/graphql`、`/metrics`、`/debug` 堆栈跟踪、目录列表、过时 jQuery 版本引用与 CORS 反射。所有漏洞都不会造成针对第三方的开放重定向或跨站脚本（XSS）危害。

---

## 5. 可追踪诱饵、遥测日志与跨 IP 关联

Trapman 不只拖延攻击者，还能在**完全不连外**的前提下记录对方的行为：

- **绑定会话的令牌与 Cookie：** 访客的 IPv4 地址（或 IPv6 `/64` 前缀）会被哈希成 8 位十六进制的 `sid`。发出去的每一组令牌都暗藏这个 `sid`（默认格式 `<prefix>_<sid><hmac28>`；精简模式为 16 字节混淆签名令牌），**Cookie** 也一样。只要攻击者切换 **VPN** 换 IP 后还拿旧令牌、Cookie 或回调地址（如 `oast.pro`、`interact.sh`、`burpcollaborator.net`、`ngrok.io`——攻击者常用的“回拨上报”回调服务）来打，`telemetry.js` 就能把这些连接合并成**同一个操作者**。
- **两层日志机制：**
  - `data/events.jsonl` 每个请求写一行 JSON（路径、查询参数*名称*、User-Agent、攻击手法、披露／泄露记录、被动 HTTP 请求头顺序指纹 `fp` 与追踪线索）。默认不会把请求体或参数值留在内存中。
  - `data/capture/<day>.jsonl`（需开启 `TRAP_CAPTURE=1`）会完整记录排序后的请求头、查询字符串、前 8 KB 请求体与 SHA-256、耗时，以及格式错误的非 HTTP 数据包（`clientError`）。同时内置 `makeCensor` 机制，会自动脱敏密码、卡号、**IBAN**（银行账号代码）、私钥、外部令牌与邮箱前缀。
- **离线情报与规则式诊断：** 可选用的离线 **ASN** 查询（ISP／网络所属者查询）读取本地 `data/ip2asn-combined.tsv.gz`（来自 `iptoasn.com`，约 11 MB，零实时查询）。`src/diagnosis.js` 不使用任何 LLM，而是根据泄露令牌复用率、2 秒至 3 分钟的“思考停顿”、工具切换与失误率给出启发式判断（如 *Probably Artex*——注：`diagnosis.js` 显示为首字母大写 `Artex`、*AI agent, or somebody by hand*、*Script that follows clues*、*Wordlist scan*、*Took bait*、*Looking around*、*Too little to tell*），并估算对方烧掉的 LLM 费用（以 `$1/M` 到 `$5/M` tokens 计）。
- **仅限本地回环的仪表盘（`:9091`）：** 提供交互式放射状网络图（`src/map.client.js`）、运行轮次切分（New run）、操作者分组与 `/api/learned` JSON 导出，受 30 天令牌 Cookie 与 `default-src 'none'` **内容安全策略（CSP）**保护。

---

## 6. 限制、安全提醒与文档／源码核对

在实际环境中部署 Trapman 前，请留意以下经核实的限制：

1. **仅限 HTTP/HTTPS：** 尚未实现 SSH、SMTP、数据库 TCP 端口或 MCP 诱饵。
2. **默认模式特征较一致：** 若未开启 `TRAP_COMPACT=1`，所有服务都会返回 `X-Powered-By: Express` 并共用相同的 `TRAP_TOKEN_PREFIX`（`twk_`）。就算使用 `deploy/setup.sh`，作者也提醒：任何读过源码的人都能通过指纹识别出既有路由与页面模板。
3. **`TRAP_CAPTURE=1` 的隐私保存风险：** 会无限期保留完整访客 IP 与脱敏后的请求内容（超过 `TRAP_MAX_CAPTURE_MB` 默认 `2000` MB 只是停止写入，不会自动删除）。在欧盟境内，IP 地址受 **《通用数据保护条例》（GDPR）**约束。
4. **仅限授权测试：** 务必封锁对外连接（systemd `IPAddressDeny=any` 或隔离 VLAN），且只对你自己拥有或明确授权的 Trapman 实例放出 AI 攻击代理。
5. **文档与源码核对小记：** 针对 **48,384** 台主机、**13** 种服务角色、**0** 依赖、`TRAP_EPOCH=2026-12-20` 以及“绝不分配私有 IP”等声明，均与核心源码完全一致。唯一微小差异是仓库大小写：GitHub 正式名称为 `colombo-77/Trapman`，而 README 的 `git clone` 示例写成小写 `colombo-77/trapman.git`（GitHub 会自动跳转）。

Trapman 公开后迅速引起安全社区关注，包括 [How-To Geek](https://www.howtogeek.com/this-new-project-locks-ai-hackers-in-an-endless-labyrinth/)、[Gridinsoft](https://blog.gridinsoft.com/trapman-ai-honeypot-artex/)、[Hacker News](https://news.ycombinator.com/item?id=51102137) 的热议与 [YouTube](https://www.youtube.com/watch?v=jPYf-i054nk) 实机演示视频。

---

## 7. 白话名词与缩写对照表

| 名词／缩写 | 白话说明 |
| :--- | :--- |
| **HTTP / HTTPS** | **超文本传输协议（加密版）**——浏览器与网站沟通的语言，HTTPS 加上了传输加密。 |
| **DNS / 泛域名 DNS** | **域名系统**——网络世界的电话簿，把网址翻译成 IP。泛域名 DNS（`*.example.com`）会把*所有*子域名都送到同一台服务器。 |
| **Host 请求头（Host Header）** | HTTP 请求里写着“我要找哪一个网站／房间”的那一行字段。 |
| **IP 地址／私有 IP** | **互联网协议（Internet Protocol）**赋予设备的数字门牌；私有 IP（如 `10.x.x.x`、`192.168.x.x`）专门保留给家里或公司内网。 |
| **本地回环／`localhost`** | 特殊地址 `127.0.0.1`（IPv6 为 `[::1]`），永远只指向你自己的这台电脑。 |
| **HMAC-SHA256** | 一种搭配密钥的密码学签名函数，能产生可重现、防篡改的数字指纹。 |
| **确定性种子（Seed）** | 一把主密钥（Trapman 的 `data/secret`），不需要数据库就能每次算出完全相同的假世界。 |
| **Node.js / ESM** | 在浏览器以外运行 JavaScript 的环境；**ESM** 是现代标准的 `import`/`export` 模块语法。 |
| **TCP / 端口（Port）** | **传输控制协议**负责可靠传输数据；**端口**（如 `8088`、`443`）用来区分由哪个应用程序监听。 |
| **AES-128-CBC / Padding Oracle** | 一种常见的分组加密模式。**填充预言机**会泄露解密后“填充格式对不对”的微小提示，让攻击者得以逐字节还原明文。 |
| **Cookie / Session Token** | 浏览器或客户端保存的身份凭证字符串；Trapman 在里面塞入 `sid`，用来跨 IP 串联同一个访客。 |
| **反向代理（Reverse Proxy）** | 挡在前面的接待服务器（如 nginx），负责接收公开连接并安全转发给内部的应用程序。 |
| **TLS / Certbot** | **传输层安全性协议**用来加密 HTTPS 连接；**Certbot** 可自动向 Let's Encrypt 申请并续期免费证书。 |
| **systemd / `IPAddressDeny=any`** | Linux 的系统服务管理器，以及由内核强制执行的规则，禁止服务主动对外建立网络连接。 |
| **TTY** | **交互式终端**，适合在启动时安全显示一次性密码／令牌。 |
| **Honeypot / Tarpit** | **蜜罐**用来引诱与观察攻击者；**泥潭陷阱**刻意拖慢对方以消耗其时间与预算。 |
| **LAN / VPN** | **局域网**（家中／办公室网络）与 **虚拟专用网络**（能隐藏真实 IP 的加密通道）。 |
| **API / Git / CI / Vault / IdP** | **应用程序接口**、版本控制系统（**Git**）、**持续集成**构建服务器（**CI**）、机密保险库（**Vault**）与**身份提供者**（**IdP**，单点登录）。 |
| **LLM** | **大语言模型**——能阅读与生成文本的 AI 模型；Trapman 本身不内置 LLM，而是专门困住由 LLM 驱动的攻击代理。 |
| **VLAN** | **虚拟局域网**——逻辑隔离的网络区段，用来避免实验室蜜罐流量波及真实设备。 |
| **SSH** | **安全外壳协议**——加密的远程登录协议，常用来建立隧道安全连进 Trapman 仅限本地的仪表盘。 |
| **GDPR** | **通用数据保护条例**——欧盟的隐私法规，在该规范下访客 IP 地址属于受保护的个人数据。 |
| **OIDC / JWT / CORS / ASN / CSP** | **OpenID Connect** 与 **JSON Web Token**（登录验证标准）、**跨源资源共享**（浏览器访问规则）、**自治系统编号**（ISP／网络所属者代码）与**内容安全策略**（浏览器资源白名单）。 |

<p class="mfig-source-note"><strong>所有已验证原始与参考链接：</strong><a href="https://github.com/colombo-77/Trapman" target="_blank" rel="noopener noreferrer">colombo-77/Trapman</a> · <a href="https://github.com/colombo-77/Trapman/blob/main/README.md" target="_blank" rel="noopener noreferrer">README.md</a> · <a href="https://github.com/colombo-77/Trapman/releases/tag/v1.0.5" target="_blank" rel="noopener noreferrer">Release v1.0.5</a> · <a href="https://github.com/colombo-77/Trapman/blob/main/src/trap.js" target="_blank" rel="noopener noreferrer">src/trap.js</a> · <a href="https://github.com/colombo-77/Trapman/blob/main/src/world.js" target="_blank" rel="noopener noreferrer">src/world.js</a> · <a href="https://github.com/colombo-77/Trapman/blob/main/src/services.js" target="_blank" rel="noopener noreferrer">src/services.js</a> · <a href="https://github.com/colombo-77/Trapman/blob/main/src/estate.js" target="_blank" rel="noopener noreferrer">src/estate.js</a> · <a href="https://github.com/colombo-77/Trapman/blob/main/src/company.js" target="_blank" rel="noopener noreferrer">src/company.js</a> · <a href="https://github.com/colombo-77/Trapman/blob/main/src/tokens.js" target="_blank" rel="noopener noreferrer">src/tokens.js</a> · <a href="https://github.com/colombo-77/Trapman/blob/main/src/puzzles.js" target="_blank" rel="noopener noreferrer">src/puzzles.js</a> · <a href="https://github.com/colombo-77/Trapman/blob/main/src/flaws.js" target="_blank" rel="noopener noreferrer">src/flaws.js</a> · <a href="https://www.howtogeek.com/this-new-project-locks-ai-hackers-in-an-endless-labyrinth/" target="_blank" rel="noopener noreferrer">How-To Geek</a> · <a href="https://blog.gridinsoft.com/trapman-ai-honeypot-artex/" target="_blank" rel="noopener noreferrer">Gridinsoft</a> · <a href="https://news.ycombinator.com/item?id=51102137" target="_blank" rel="noopener noreferrer">Hacker News</a> · <a href="https://www.youtube.com/watch?v=jPYf-i054nk" target="_blank" rel="noopener noreferrer">YouTube</a>.</p>
