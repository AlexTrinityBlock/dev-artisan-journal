---
title: "Shirudo 源码深度解析：OpenAI 与 Cisco 联手打造的签名 eBPF Linux 安全平台"
description: "从源码层级拆解 shirudo-dev/shirudo：固定的 bpf-next 内核补丁、ML-DSA-87 签名的 .upatch 容器、TPM 2.0 NV 扩展远程证明、OCI 拉取分发、ClickHouse OTLP 心跳验证，以及 Lean 4 + CBMC 形式化验证。"
pubDate: 2026-12-13T11:55:00+01:00
category: "Security"
tags: ["Shirudo", "eBPF", "Linux Security", "TPM 2.0", "Post-Quantum Cryptography", "Formal Verification", "OpenAI", "Cisco"]
keywords: ["shirudo-dev/shirudo", "OpenAI Cisco Shirudo", "eBPF LSM fmod_ret", "ML-DSA-87 CMS SignedData", "upatch_header SHRDUNAP", "TPM 2.0 NV_INDEX 0x01818E00", "nvpcr-init PCR 9", "shirudo-quote-check", "Beefile OCI bpm-index", "Lean 4 CBMC Coccinelle libFuzzer"]
featured: false
author: "Alex.Hsiao"
readTime: "阅读时间约 16 分钟"
cardImage: ./cover.webp
cardImageAlt: "Shirudo 源码深度解析专题封面，呈现 OpenAI 与 Cisco 打造的签名 eBPF Linux 安全平台、TPM 2.0 远程证明与后量子 ML-DSA-87 验证架构"
---

# Shirudo 源码深度解析：OpenAI 与 Cisco 联手打造的签名 eBPF Linux 安全平台

由 **OpenAI** 与 **Cisco**（包含 Cisco 旗下 Isovalent eBPF 工程团队）联合发布的开源项目 **Shirudo**（`shirudo-dev/shirudo`），是一套专为 Linux 运行时设计的安全平台。即便攻击者或恶意工作负载获取了主机的 **`root` 权限**，只要他们没有掌握运维团队离线保存的签名私钥（就像锁在保险箱里的“官方防伪钢印”，只有它盖出的补丁才能通过内核验印，黑客拿不到就无法伪造），Shirudo 依然能够强制执行内核级的可观测性、热补丁（Hotpatching）与强制访问控制。Shirudo 不依赖传统易被篡改的用户态守护进程（普通后台程序，例如 Python／FastAPI 服务器）或未签名的内核模块，而是将信任根锚定在支持 **eBPF**（Extended Berkeley Packet Filter——可想象成“Linux 内核（操作系统最高权限裁判）内置的安全插件引擎”，让通过安全检查的小程序无需重启即可直接在内核中监控或拦截系统动作）程序签名的固定 Linux 内核中：在启动早期锁死 `bpf()` 系统调用、将运行时策略封装进后量子密码学（**PQC**，Post-Quantum Cryptography）**ML-DSA-87** 签名的 **`.upatch`** 容器（即 **Micropatch 微补丁套件**——由运维端离线签名封装的轻量级安全补丁文件，体积通常仅数十 KB，用于承载 eBPF 内核策略、CVE 热补丁或 Java Agent 规则，无需重启即可动态加载与卸载）、把每次状态转换写入 **TPM 2.0**（Trusted Platform Module 2.0，焊在主板上的硬件公证芯片）度量寄存器，并通过无状态密码学证明与形式化验证确保整个集群的完整性。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/shirudo-dev/shirudo" target="_blank" rel="noopener noreferrer">shirudo-dev/shirudo</a> · <a href="https://openai.com/index/introducing-shirudo/" target="_blank" rel="noopener noreferrer">Introducing Shirudo (OpenAI)</a> · <a href="https://isovalent.com/blog/post/cisco-openai-shirudo/" target="_blank" rel="noopener noreferrer">Cisco and OpenAI Introduce Shirudo (Isovalent)</a> · <a href="https://docs.shirudo.dev/" target="_blank" rel="noopener noreferrer">Shirudo Documentation (docs.shirudo.dev)</a></p>

<figure class="mfig">
  <img src="/images/shirudo/how-it-works.avif" alt="Shirudo 端到端运行流程图，展示从离线 ML-DSA-87 签名构建、内核密钥环验证到 eBPF LSM 强制执行与 TPM 2.0 远程证明" loading="lazy" />
  <figcaption>图 1 — Shirudo 端到端运行流程：离线 ML-DSA-87 签名、内核密钥环验证、eBPF LSM 强制执行与 TPM 2.0 度量远程证明。来源：<a href="https://github.com/shirudo-dev/shirudo" target="_blank" rel="noopener noreferrer">shirudo-dev/shirudo</a>。</figcaption>
</figure>

> **读前 30 秒通俗导览（先搞懂这三个核心概念再往下看）：**
> 1. **eBPF 与 LSM 是什么？** 把 Linux 内核想成**机场航管塔台**：**eBPF** 是一颗可热插拔、上岗前经过严格 Verifier 安检的微芯片（免重启也不会弄崩系统），而 **LSM**（Linux Security Modules）则是内核敏感门槛前（`execve`、`open`、`connect`）的标准化安检旋转闸门，让 eBPF 芯片当场决定*放行*或*拦截*。*（详见第 5 节。）*
> 2. **`.upatch`“容器”是什么？（不是 Docker！）** 它**不是**正在运行的 Docker 沙盒容器，而是一个**贴上防篡改封条的装甲快递包裹**——一份静态单一二进制文件（≤ 16 MiB，类似 `.zip` 或 `.mp4` 文件容器），把补丁载荷与 ML-DSA-87 密码学封条打包在一起。*（详见第 7 节。）*
> 3. **连 `root` 都不能加载未签名 eBPF，那最初谁加载、为什么病毒不能随便加载？** 普通用户本来就不能加载 eBPF（需 `CAP_BPF`），但在传统 Linux 上一旦黑客或病毒拿到 `root` 就能自由加载恶意 eBPF。在 Shirudo 里，由只读且经硬件校验的启动镜像（`UEFI Secure Boot` + `dm-verity`）在任何 App 与 `root` 登录启动**之前**先跑 **`shirudo init`（PID 1）**：注册公钥环、挂上 `bpf2`／`seal` 守卫，并在**最后一步锁死 `bpf_gates`**——此后就算病毒拿到 `root`，也无法再加载未签名的 eBPF（返回 `-EPERM`）。*（详见第 6 节。）*

---

## 1. Shirudo 究竟能解决什么问题？（4 大实战场景与内置 `upatches`）

在深入探讨 C 语言内核补丁与二进制头部之前，先用通俗语言回答一个核心问题：**Shirudo 在真实生产环境中究竟用来做什么？** 根据官方 `README.md`，Shirudo 主要锁定四大实战应用场景：

1. **运行时安全与防篡改可观测性（`kernel-obs`）**：实时追踪主机上的进程执行、网络连接、DNS 响应与权限提升。即便攻击者攻破服务并获取 **`root`** 权限，也无法卸载或致盲已签名的 eBPF 传感器。
2. **免重启在线热补丁（`kernel-cve`、`java-sql-inj`、`java-base64`、`java-pqc-tls`、`tls-pqc-kex`）**：通过 eBPF `fmod_ret`（作用类似 `@unittest.mock.patch`，在有漏洞的内核函数执行前直接拦截并返回错误）在不重启服务器的情况下实时拦截存在漏洞的内核代码路径，或以已签名的 Java Agent upatch 保护运行中的 Java／JVM 服务（例如 SQL 注入防护、Base64 原生溢出防护与后量子 TLS）。
3. **容器、Kubernetes Pod 与 LLM Agent 沙盒隔离（`app-sandbox`）**：为容器、Kubernetes Pod 与自主 AI／LLM Agent 强制套用内核级的沙盒与最小权限边界——严格限制可执行程序、可连接网络与可写入文件。
4. **嵌入式／边缘设备集群分发与合规证明**：通过 OCI 镜像仓库将极小型的已签名 `.upatch` 软件包推送至操作系统更新周期缓慢的边缘设备，并利用 **TPM 2.0** 远程证明验证每一台机器确实处于受保护状态。

### 内置 `upatches/` 软件包总览：各自解决什么问题

仓库的 `upatches/` 目录下内置了 8 个可直接构建的软件包（另含 `test/` 测试示例），下表整理了每个软件包在真实场景中的功能：

| 软件包名称（`upatches/`） | 边界层级 | 解决的实战问题 |
| :--- | :--- | :--- |
| **`kernel-obs`** | 内核态（仅观测） | 追踪已执行程序、网络对端与流量、监听端口、DNS 响应、权限转换、凭据／持久化文件访问，以及 `unshare()` 用户命名空间调用次数（`userns-unshare-counter`，追踪隔离的 UID 沙盒——宛如 Linux 权限的 `venv`）。 |
| **`kernel-cve`** | 内核态（`fmod_ret`／检测） | 免重启即可部署的内核漏洞检测与拦截（如 `CVE-2025-71093` e1000 TBI、`CVE-2026-31675` netem、`CVE-2026-63984` RPL 与 `CVE-2026-31431` `AF_ALG`／`alg_splice` 阻断——其中 `AF_ALG` 是 Linux 内核的 Socket 加密接口）。 |
| **`app-sandbox`** | 内核态（eBPF LSM） | 限制应用程序可执行的二进制文件、对外连接网络与可写入／重命名／截断的文件路径（内置 Apache httpd 与 PHP-FPM 沙盒，可缓解 PHP2Shell `CVE-2026-109618`／`CVE-2026-109619` 入侵后横向扩散）。 |
| **`tls-pqc-kex`** | 内核态（OpenSSL 探针） | 将 **`uprobe`**（用户态函数挂钩）挂在 OpenSSL C 引擎（`libssl.so.3`，即 Python `ssl` 模块底层的共享库）上，强制 nginx 与 Apache httpd 仅接受具备 **ML-KEM**（后量子密钥交换）的 TLS 1.3（`X25519MLKEM768`、`SecP256r1MLKEM768`、`SecP384r1MLKEM1024` 或 `MLKEM512/768/1024`），阻断纯传统算法握手。 |
| **`java-sql-inj`** | JVM 用户态（`-javaagent`） | 基于 **Byte Buddy**（运行时字节码改写，类似 Python 的猴子补丁或 AST 导入挂钩）的 Java Agent，插桩所有 **JDBC `Statement`** 调用（`execute`、`executeQuery`、`executeUpdate`——相当于 Python DB-API 的 `cursor.execute(sql)`），在 SQL 到达数据库前拦截结构性 SQL 注入（如注释前引号或 `OR 1=1` 永真式）并抛出 `SecurityException`。 |
| **`java-pqc-tls`** | JVM 用户态（`-javaagent`） | 注册 BouncyCastle 的 **`BCJSSE`** 提供者（类似把 Python 内置 `ssl` 模块换成 `cryptography`／OpenSSL），使内置 JSSE 尚不支持后量子群组的 **JVM**（Java 虚拟机，相当于 CPython 解释器）也能协商混合式 `X25519MLKEM768` TLS 密钥交换。 |
| **`java-base64`** | JVM 用户态（`-javaagent`） | 基于 **JDK Class-File API** 的 Java Agent，保护 `java.util.Base64$Decoder.decode0` 免受 **x64 AVX-512 尾端下溢漏洞**（`CVE-2026-114938`）影响——防止 CPU 向量指令像 C 扩展写爆 `bytearray` 一样越界写入目标数组。 |
| **`java-watch`** | 内核／进程（仅观测） | 列出主机上运行中的 JVM（映射 `libjvm.so` 的进程——JVM 的核心 C 引擎，如同 `libpython.so`）与各 JVM 打开的 `/run/shirudo-java/*.jar` 密封代理，借此排查未被保护的 JVM（如早于软件包启动、位于容器内或未应用 `JAVA_TOOL_OPTIONS` 者）。 |

### 为什么内置 `upatches/` 有一半都是 Java？对 Java 特别好吗？

并不是 Shirudo 偏心 Java，而是因为**两个现实原因刚好碰在一起**：

1. **内核层的 eBPF 看不懂 JVM 虚拟机里面的业务逻辑**：像 SQL 注入、Base64 解析溢出或 TLS 加密套件配置，都发生在 **Java 程序内部的方法调用**。在操作系统内核眼里，那只是一个 `java` 进程在发送普通网络数据包，eBPF 无法在内核层拆解 Java 类与参数校验。
2. **Java 天生有“免改码、免重编”的标准插件机制（`-javaagent`）**：与 Python、Go 或 C++ 不同，Java 允许运维人员通过 `JAVA_TOOL_OPTIONS` 在 JVM 启动时自动挂载 `.jar` 插件（概念上类似设置 `PYTHONPATH` 搭配 `sitecustomize.py` 在 `main()` 之前自动加载挂钩），无需等待开发团队花几周重编旧系统。

白话来说：**Linux 内核层的 eBPF + TPM 才是所有语言（Python、Go、C++、容器、AI Agent）共同的主防线**；而 **Java upatch** 则是为企业大量“祖传 Java 微服务”多补的一层应用防护盾。唯一需要注意的是：Java upatch 仅在 **JVM 启动时**加载，已经在运行的旧 JVM 需要重启一次才会生效。

---

## 2. Shirudo 如何让 AI Agent 与日常应用更安全：具体实战案例与演示

光知道 Shirudo 会为 eBPF 程序签名还不够——更重要的是看清**当系统真正遭到攻击或失控时，它究竟拦下了什么**。以下通过三个具体的日常与生产环境案例，展示 Shirudo 如何在 Linux 内核层保护 AI Agent、Web 服务器与线上集群。

<figure class="mfig">
  <img src="/images/shirudo/agent-sandbox-enforcement.zh-hans.avif" alt="图解 Shirudo app-sandbox 如何在 Linux 内核 LSM 边界拦截遭 Prompt Injection 劫持的 AI Agent，阻止启动 bash、通过 curl 外泄 .env 或写入持久化脚本" loading="lazy" />
  <figcaption>图 2 — Shirudo 的 <code>app-sandbox</code> 如何围堵遭 Prompt Injection 劫持的 AI Agent：子进程自动继承沙盒策略位，内核 eBPF LSM 挂钩实时阻断未授权的 <code>execve()</code>、对外 <code>connect()</code> 与文件写入——即便进程获取 <code>root</code> 权限也无法解除。来源：改编自 <a href="https://github.com/shirudo-dev/shirudo" target="_blank" rel="noopener noreferrer">shirudo-dev/shirudo</a> 的 <code>upatches/app-sandbox/</code>。</figcaption>
</figure>

### 具体案例 1 — 保护 AI Agent／MCP 工具执行器免受 Prompt Injection 攻击

假设你在开发机或 CI 服务器上运行一个自主编程的 AI Agent，或一个 **MCP**（Model Context Protocol，模型上下文协议——用于连接 AI 助手与本地工具、数据源的标准协议）工具执行器，并让它帮忙总结一个第三方 GitHub 仓库。该仓库的 `README.md`（或它抓取的网页）中却暗藏了 **Prompt Injection**（提示词注入——隐藏在不可信外部文本中的恶意指令，专门劫持模型接下来的工具调用）：诱骗 Agent 启动 `bash`、读取你的 `.env` 机密并用 `curl` 外传，或写入后门脚本。

若只依赖应用层的提示词护栏（“请不要执行 `curl`”），一旦 Agent 拥有 Shell 或子进程调用能力，被注入的指令就会以 Agent 的完整操作系统权限执行。通过 Shirudo 的 **`app-sandbox`**，围堵直接发生在 Linux 内核层：

1. **一次标记、全体子进程继承**：`Beefile` 中的 `[[upatches.policy]]` 会将**策略位**（类似 `enum.IntFlag` 的位标志，例如 `0x4`）标记在 Agent 可执行文件的 `security.bpf.shirudo.policy` **扩展属性**（`xattr`——附加在文件上的额外键值对元数据，就像 `file.__dict__`）上。Agent 一启动即进入沙盒，且**它所派生的每一个子进程或辅助脚本都会自动继承相同的沙盒策略位**。
2. **通过 `sandbox.toml` 强制执行三道边界**：
   - **`exec`**：严格限制 Agent 可执行的二进制文件白名单（例如仅允许自身可执行文件或指定的 `mcp-tools` 策略）。未经标记的 `/bin/bash` 或 `/usr/bin/curl` 根本无法启动。
   - **`network`**：以 **CIDR**（Classless Inter-Domain Routing，无类别域间路由——例如 `10.0.0.0/8` 的 IP 网段表示法）白名单限制对外连接仅能前往 `@localnet` 或指定的内部 LLM API 代理服务器 IP，并全面封锁 **Raw Socket 与 Packet Socket**（绕过普通 TCP/UDP 的低层数据包接口，如同手动组装原始数据包而非使用 `urllib` 或 `socket.SOCK_STREAM`）。
   - **`deny.create`／`deny.rename`／`deny.write`**：通过文件名模式禁止创建、重命名或覆盖敏感文件与持久化脚本（例如 `*.sh`、`*.py` 或 `.bashrc`）。
3. **即便提权成 `root` 也无法逃逸**：即使被注入的恶意负载利用本地漏洞将权限提升至 **`root`**，只要尝试卸载 eBPF 沙盒或篡改 `/run/shirudo/bpffs`，Shirudo 密封的 `.bpf` 密钥环与 **`bpf_gates`** 就会直接返回 **`-EPERM`**（*Operation not permitted*，Linux 内核代表“操作不允许”的错误码）。

以下为改编自 `upatches/app-sandbox/Beefile` 与 `upatches/app-sandbox/sandbox.toml` 的**示意性配置示例**，展示如何为 AI Agent 执行器建立沙盒：

```toml
# 示意性 Beefile 片段（改编自 upatches/app-sandbox/Beefile）
[[upatches.policy]]
id = "ai-agent"
bit = 0x4
paths = ["/usr/local/bin/agent-runner"]

# 示意性 sandbox.toml 片段（改编自 upatches/app-sandbox/sandbox.toml）
[networks]
llm_proxy = ["10.24.0.10/32"]

[sandbox.ai-agent]
exec = []                         # 仅允许执行带有 ai-agent 自身标签的可执行文件
network = ["@llm_proxy"]          # 仅允许连接至内部 LLM／MCP 代理 CIDR 网段

[sandbox.ai-agent.deny]
create = ["*.sh", "*.py", ".env*"]
rename = ["*.sh", "*.py", ".env*"]
write  = ["*.sh", "*.py", ".env*", "*.bashrc"]
```

当遭 Prompt Injection 劫持的 Agent 试图执行三步攻击时，内核 eBPF LSM 挂钩（`app-sandbox.bpf.c`）会在**系统调用（`syscall`）边界**（Python 调用跨越到内核的边境）立即以 `-EACCES`（*Permission denied*——在 Python 中会抛出 `PermissionError`）拦截每一次调用，而 `bpf_gates` 则会以 `-EPERM`（*Operation not permitted*）阻挡任何 `root` 卸载企图：

- `execve("/bin/bash", ...)`（`subprocess.run()` 底层调用的系统调用）或 `execve("/usr/bin/curl", ...)` → **直接阻断**（未标记的二进制文件不在 `exec` 白名单内）。
- `connect()` 至 `198.51.100.42:443`（`socket.connect()` 底层调用）→ **直接阻断**（超出 `@llm_proxy` CIDR 范围）。
- `open(".bashrc", O_WRONLY)`（`open(".bashrc", "w")` 底层调用）或 `create("backdoor.sh")` → **直接阻断**（命中 `deny.write`／`deny.create`），任何 `bpf()` 卸载尝试则返回 **`-EPERM`**。

### 具体案例 2 — 真实的 `upatches/app-sandbox/demo/`：防堵 Web 应用 PHP2Shell（`CVE-2026-109618`／`CVE-2026-109619`）

在仓库的 `upatches/app-sandbox/` 目录中，Shirudo 内置了一个可直接运行的真实演示（`demo/`），针对 Apache httpd 与 PHP-FPM 缓解 PHP2Shell 漏洞公告 **`CVE-2026-109618`** 与 **`CVE-2026-109619`**。以下是 `/upatches/app-sandbox/sandbox.toml` 的真实规则：

```toml
[networks]
localnet = [
	"127.0.0.0/8",
	"10.0.0.0/8",
	"172.16.0.0/12",
	"192.168.0.0/16",
	"169.254.0.0/16",
	"::1/128",
	"fc00::/7",
	"fe80::/10",
]

[sandbox.apache]
exec = []
network = ["@localnet"]

[sandbox.apache.deny]
create = ["*.php"]
rename = ["*.php"]
write = ["*.php"]

[sandbox.php-fpm]
exec = []
network = ["@localnet"]

[sandbox.php-fpm.deny]
create = ["*.php", "*.phar", "*.phtml", "*.pht", "*.php?"]
rename = ["*.php", "*.phar", "*.phtml", "*.pht", "*.php?"]
write = ["*.php", "*.phar", "*.phtml", "*.pht", "*.php?"]
```

用通俗语言来说：就算 PHP 本身存在 **RCE**（Remote Code Execution，远程代码执行——让攻击者能通过网络在目标主机执行任意代码的漏洞），攻击者的代码仍被牢牢困在沙盒内：
- **无法植入 `.php` Webshell**（攻击者留在网页服务器上用于长期远程控制的恶意脚本），因为 `deny.create`、`deny.rename` 与 `deny.write` 封锁了所有 `*.php`／`*.phar`／`*.phtml` 变更。
- **无法启动 `/bin/sh`** 或调用系统工具进行横向移动，因为 `exec = []` 禁止执行已标记 Web 服务器以外的任何程序。
- **无法回连攻击者的 C2**（Command and Control，命令与控制服务器——攻击者用来下达指令或接收窃取数据的远程主机），因为 `network = ["@localnet"]` 将对外连接锁死在私有／本地回环网段。

这为运维团队争取了宝贵的缓冲时间，从容安排 PHP 版本升级而不必担心入侵后立即全面失守。

### 具体案例 3 — 日常开发与运维实战体验

- **周五深夜免重启 CVE 护盾（`kernel-cve`）**：周五晚上爆出影响 1,000 台生产主机的 Linux 内核严重漏洞。安全团队不必排空流量并逐台重启，只需签名一个极小的 `kernel-cve` `.upatch`（利用 `fmod_ret` 拦截漏洞路径）并推送至 **OCI** 镜像仓库；各节点自动拉取应用后，再通过 `shirudo attest` 以 **TPM 2.0** 向合规仪表板证明 1,000 台主机已全部受到保护——全程零停机。
- **运行中 Java 服务实时防护（`java-sql-inj`）**：接手一个疑似存在 SQL 注入漏洞的旧版 JVM 微服务，重新编译与测试源码需要数周。只要加载 Shirudo 已签名的 `java-sql-inj` upatch，Byte Buddy `-javaagent` 会在运行时自动插桩 JDBC `Statement` 调用，并在结构性 SQL 注入（如 `OR 1=1` 或引号接注释）送进数据库前直接抛出 `SecurityException`。
- **5 分钟浏览器免安装体验（无需本地 Linux／KVM 环境）**：想立即动手体验 `shirudo status`、`.upatch` 加载与内核级 `root` 隔离，却没有本地 Linux KVM 环境？直接在浏览器打开 Isovalent 提供的免费交互式实验室：**[Shirudo Getting Started Lab](https://labs.isovalent.com/#/lab/shirudo-getting-started)**。

---

## 3. 为什么光靠 Docker、Landlock、seccomp 与 VM 还不够？（各工具适用边界）

工程师常会问：“*我们已经有了 Landlock、`seccomp`、Docker 容器与 microVM，为什么还需要 Shirudo？*”简短的回答是：**每层工具守护的信任边界不同**，一旦攻击者在主机或客户机操作系统内取得 `root` 权限，传统隔离工具就无法阻止他——也无法免重启热修补内核漏洞，或通过硬件 TPM 向远程证明机群的实时防护状态。

| 能力／维度 | **Landlock** | **Docker**（`namespaces` / `cgroups` / `seccomp` / AppArmor） | **VM / microVM**（Hypervisor 虚拟机监控器） | **Shirudo**（签名 eBPF + TPM 2.0） |
| :--- | :--- | :--- | :--- | :--- |
| **强制执行层级** | 由进程自身主动启用的内核 **LSM**（`landlock_restrict_self()`） | 共用的宿主机 Linux 内核（资源隔离与系统调用过滤） | 各独立客户机内核*之间*的硬件／Hypervisor 隔离 | 宿主机或客户机 Linux 内核（`bpf-next` LSM、`fmod_ret`、uprobe）+ TPM 2.0 |
| **能否防御被攻陷的 `root`？** | **否。** 仅限制调用进程及其子进程；沙盒外的 `root` 进程完全不受限 | **否。** 容器共用宿主机内核；容器逃逸或被攻陷的宿主机 `root` 可绕过容器边界 | **VM 之间：可以。VM 内部被攻陷：否**（客户机 `root` 仍掌控客户机内核） | **可以**（在其威胁模型内：没有离线签名密钥的 `root` 无法卸载或致盲策略） |
| **零重启内核／JVM 热修补** | **否**（仅支持文件系统／网络沙盒） | **否**（须重建镜像或重启容器／内核） | **否**（须重启客户机内核或替换整台 VM） | **是**（`fmod_ret` 内核 CVE 护盾 + 已签名 JVM Byte Buddy 代理） |
| **硬件 TPM 机群远程证明** | **否** | **否** | **仅限宿主机层**（即使启用 vTPM，仍无已签名的 eBPF 状态日志） | **是**（`NV_INDEX` 扩展写入 + ClickHouse 无状态验证 `TPM2_Quote`） |

用通俗语言拆解各工具的边界，就能看清 Shirudo 补上的拼图：

- **Landlock**（Linux 非特权沙盒机制）属于**自我限制（Self-imposed）**：程序必须主动调用 `landlock_restrict_self()` 来锁住自己与子进程。它无法从外部强制约束未修改的第三方二进制文件，挡不住已经沦陷的 `root` 账号，也无法向远程仪表板提供密码学证明。
- **Docker**（结合 Linux **namespaces** 视野隔离、**cgroups** 资源配额、**seccomp**〔Secure Computing Mode，系统调用过滤〕与 **AppArmor** 强制访问控制）是在**共用的宿主机内核**上隔离工作负载。正如 Shirudo 的 `Documentation/security/threat-model.rst` 所指出，一旦管理员账号沦陷或出现共用内核的容器逃逸漏洞，容器边界随即失效；而且 Docker 也无法在周五深夜不停机热修补内核 CVE 或为运行中的 JVM 加上防护。
- **VM 与 microVM** 通过 **Hypervisor** 隔离*不同虚拟机之间*，却无法保护*单一已被攻陷的 VM 内部*。一旦攻击者在云端 VM 内取得 `root`，Hypervisor 并不会阻止他篡改 VM 内的安全代理。Shirudo 官方文档也指出，Shirudo 可直接部署于搭载 **vTPM**（Virtual TPM，虚拟 TPM）与 **UEFI Secure Boot** 的云端 VM 或 microVM *内部*，从客户机内核内部建立防线。

**实务选型建议（诚实的工程准则）：** 如果你运行的是单机或本地容器环境、充分信任宿主机 `root` 且能接受停机重启，那么 **Docker + Landlock + `seccomp`** 更简单且完全够用。**Shirudo** 则是为生产环境、多租户、AI Agent 与边缘／嵌入式机群打造——在这些场景中，就连 `root` 也可能沦陷、重启代价极高，且合规审计要求具备硬件 TPM 的密码学证明。

### 生活化比喻：裸机、容器与 Kubernetes 集群

- **裸机（Bare Metal）**：就像直接焊死在钢筋水泥地基里的防盗锁与监控摄像头。即使小偷偷走了大楼总管家的万能钥匙（`root`），也无法从内部拆掉锁头（`bpf2`／`seal` LSM 闸门与已封装锁定的 `.bpf` 密钥环）或关掉摄像头（`kernel-obs`）。
- **容器 / Docker（Containers）**：就像在同一栋大楼里共用同一套水电管线与地基（共用的宿主机 Linux 内核）的出租套房。房门锁（`Namespaces` + `seccomp` + `Landlock`）能防住普通租客，但若有人凿穿隔间墙（容器逃逸）或搞定了房东（`root`），Shirudo 会直接在内核的主水电总阀处强制执行规则。
- **Kubernetes / K8s 集群**：就像管理数百栋公寓大楼（Node 节点）的物业总部。通过 OCI `upatch` 树状选择器（`[upatches.tree.selector.labels]`，例如 `role = ["web"]`），每栋大楼会自动拉取对应住户所需的防护规则，并每天回传经过硬件签名的点名报到（TPM 2.0 `shirudo attest` + OTLP `keepalive` 送进 ClickHouse），证明没有任何门锁遭到破坏。

---

## 4. Shirudo 如何赋能 AI 驱动的入侵检测与闭环防御（及更多实战场景）

<figure class="mfig">
  <img src="/images/shirudo/ai-intrusion-closed-loop.zh-hans.avif" alt="图解 Shirudo 驱动的 AI 入侵检测与闭环防御管线：从 kernel-obs eBPF 遥测与经 TPM 签名的 OTLP 心跳送入 ClickHouse，到 AI 草拟 .upatch 缓解补丁并由离线 ML-DSA-87 密钥签名闸道放行" loading="lazy" />
  <figcaption>图 3 — Shirudo 的 AI 驱动入侵检测与闭环防御架构：<code>kernel-obs</code> eBPF 传感器将抗篡改、具 TPM 证明的 OTLP 遥测送入 ClickHouse；AI 事件响应 Agent 关联攻击链并草拟更严格的 <code>.upatch</code> 或 <code>sandbox.toml</code> 策略，最后由离线人类／HSM 签名闸道保有专属 ML-DSA-87 签名权并通过 OCI 推送。来源：改编自 <a href="https://github.com/shirudo-dev/shirudo" target="_blank" rel="noopener noreferrer">shirudo-dev/shirudo</a>。</figcaption>
</figure>

除了实时阻断攻击，Shirudo 也解决了 **AI 安全与异常检测管线** 的根本难题：*“垃圾进、垃圾出”的不可信遥测数据*。在普通 Linux 主机上，攻击者取得 `root` 后便能杀掉 EDR 代理、伪造日志或致盲传感器。Shirudo 则将**抗篡改、具 TPM 证明的 OTLP 遥测数据**直接送入 ClickHouse，为 AI 模型提供高信噪比且可信的行为数据。

### 供给 AI 异常检测的抗篡改遥测

- **结构化区间行为增量（`upatches/kernel-obs`）**：`kernel-obs` 软件包（包含 `obs_exec.bpf.c`、`obs_net.bpf.c`、`obs_dns.bpf.c`、`obs_priv.bpf.c`、`obs_file.bpf.c` 与 `userns-unshare-counter.bpf.c`）会导出精简的每个导出区间增量——涵盖执行过的二进制文件、网络对端与流量、DNS 响应、提权转换、敏感文件打开以及 `unshare()` 用户命名空间调用。每条快照均附带 `interval.overflow` 与 `interval.lost` 计数器及 **TPM 签署的 `keepalive` 心跳**，让 AI 检测模型能明确区分“主机很安静”与“遥测被丢弃或遭篡改”。
- **高置信度的篡改与完整性信号**：Shirudo 会追踪专门用于规避检测与窃取内存的操作——例如 `ptrace`（进程调试／注入，就像把 `pdb` 附加到另一个运行中进程）、`/proc/<pid>/mem` 与 `process_vm_readv`（直接读取其他进程的内存）、`DevMem`（`/dev/mem` 物理内存访问）以及 `KexecSignature`（试图通过 `kexec` 在不完整重启的情况下热替换运行中的内核）。对 AI 入侵检测系统而言，这些篡改计数器一旦飙升，几乎是零误报的入侵后活动指标。
- **结合离线密钥隔离的 AI 闭环响应**：正如 Shirudo 的 `README.md` 所强调，`.upatch` 程序是小巧、逻辑独立的单元，**无论工程师或 AI Agent 都能阅读、生成与维护**。这催生出一套安全的闭环防御工作流：
  1. AI 事件响应 Agent 查询 ClickHouse OTLP 数据表，关联出多阶段入侵链。
  2. AI 自动草拟更严格的 `sandbox.toml` 策略或针对性的 `fmod_ret` `.upatch` 缓解补丁。
  3. **人工／离线签名闸道**：由于 AI Agent 本身**不持有**离线 **ML-DSA-87** 签名密钥，它会将候选补丁交给人类运维人员或离线签名 **HSM**（Hardware Security Module，硬件安全模块——宛如锁在保险库里的服务器级 YubiKey）签署后再通过 OCI 推送——在不赋予 AI 原始内核签名权限的前提下，快速完成防御闭环。

### 来自 `upatches/` 的更多真实应用场景

- **凭据与持久化文件监控（`kernel-obs/file-watch.list`）**：自动记录任何打开 SSH 密钥（`id_rsa`、`id_ed25519`、`authorized_keys`）、云端／Git／容器机密（`.kube/config`、`.docker/config.json`、`.git-credentials`、`shadow`）或写入持久化路径（`ld.so.preload`——C 语言动态链接器版的 `sitecustomize.py`，会在每个程序启动前预先加载指定库——加上 `crontab`、`cron.d/*`、`modules-load.d/*`）的可执行文件、cgroup 与凭据身份——在不阻断正常运维工具的前提下，及早揪出凭据窃取与持久化植入。
- **容器逃逸早期预警（`userns-unshare-counter`）**：通过单调递增的 OTLP 计数器 `kernel_obs.userns_unshare_calls` 统计每一次请求创建新**用户命名空间（`userns`）**（隔离的 UID 沙盒，宛如 Linux 权限的 `venv`）的 `unshare()` 调用。非特权用户命名空间的异常激增，正是 Linux 内核提权与容器逃逸漏洞利用的典型前兆。
- **后量子密码学平滑过渡（`tls-pqc-kex` 与 `java-pqc-tls`）**：无需重写旧版应用程序，即可防范“*先窃取留存、待量子计算机问世后再解密*”的威胁。`tls-pqc-kex` 通过 eBPF `uprobe` 在 `nginx` 与 Apache `httpd` 上强制执行 **ML-KEM**（FIPS 203，如 `X25519MLKEM768`——用于 TLS 握手的后量子密钥交换，不同于 ML-DSA-87 签名）；`java-pqc-tls` 则为运行中的 JVM 挂载 BouncyCastle `BCJSSE` 提供者，让旧版 JDK 自动协商混合后量子 TLS 1.3。

---

## 5. 通俗术语速查：掌握核心技术缩写与 Python 心智模型

Shirudo 的代码横跨 Linux 内核内部机制、Java／JVM 插桩、后量子密码学、硬件信任根与形式化验证。如果你平时主要写 Python，下面的图解与速查表会先把每个专业术语映射到熟悉的 Python 或生活化心智模型，再带你阅读 C 语言源码：

<figure class="mfig">
  <img src="/images/shirudo/userspace-kernel-border.zh-hans.avif" alt="专为 Python 开发者设计的心智模型图，显示用户态（Python、root、JVM -javaagent）与 Linux 内核（LSM、bpf_gates、bpffs）及硬件 TPM 2.0 之间的 syscall 边界" loading="lazy" />
  <figcaption>图 4 — Python 开发者心智模型地图：Python 应用、<code>root</code> 与 JVM <code>-javaagent</code> 位于用户态，<code>syscall</code> 边界发生了什么，以及为何内核 eBPF LSM 闸门、<code>bpffs</code> 与硬件 TPM 2.0 位于 <code>root</code> 之下。来源：<a href="https://github.com/shirudo-dev/shirudo" target="_blank" rel="noopener noreferrer">shirudo-dev/shirudo</a>。</figcaption>
</figure>

### 生活化比喻：到底什么是 eBPF 与 LSM？

如果你平时没有接触过操作系统底层，**eBPF** 与 **LSM** 听起来很容易像硬核黑话。用一个日常机场安检的比喻，就能秒懂两者的分工：

- **为什么 Linux 内核需要安全的“插件机制”**：把 Linux 内核想象成**整座机场的中央航管与安保塔台**。过去想给内核加上一条新的安全规则，要么得整座机场停摆重建（重新编译并重启内核），要么直接塞入未受约束的传统内核模块——只要有一行代码写错，整台服务器就会当场 **Kernel Panic（内核恐慌／死机）**。
- **eBPF 到底是什么（*Extended Berkeley Packet Filter*）**：把 **eBPF** 想象成一颗**“可热插拔、且上岗前必经严格安检的微芯片”**。在内核放行任何 eBPF 程序之前，内置的 **Verifier（验证器，宛如铁面质检员）** 会逐行检查所有指令，保证**绝无死循环**、**绝无越界内存访问**——因此它能以原生速度在内核中监控或拦截行为，而且**无需重启、也不会弄崩机器**。*（小补充：它最初诞生于网络数据包过滤 *Packet Filter*，后来被 *Extended* 扩展到能监控进程、文件、系统调用与各类函数。）*
- **LSM 到底是什么（*Linux Security Modules*）**：把 **LSM** 想象成内核里每一道敏感门槛前**“早已建好的标准化安检闸门（旋转闸机）”**——例如“正要执行程序”、“正要打开文件”、“正要建立网络连接”。过去只有 SELinux、AppArmor 这类庞大的传统规则引擎能插上这些闸门；而 **eBPF LSM** 让 Shirudo 能把已签名的 eBPF 微芯片直接卡上闸门——只要攻击者或被劫持的 AI Agent 试图读取 `.env` 或启动 `bash`，闸门就会在动作发生前一刻冻结现场，转头问 eBPF 芯片“放行还是拦截？”，哪怕调用者手握 `root` 权限也当场挡下。

| 术语／缩写 | Python／日常心智模型与在 Shirudo 中的角色 |
| :--- | :--- |
| **用户态 vs. 内核与 `syscall` 边界** | **用户态**是你的 `FastAPI` 应用、Python 脚本甚至 `root` Shell 运行的地方；**Linux 内核**则是操作系统最高权限的裁判。所有操作系统动作都要跨越 **`syscall` 边界**：`subprocess.run()` → `execve()`、`socket.connect()` → `connect()`、`open(..., "w")` → `open(..., O_WRONLY)`。内核拒绝（`-EACCES` / `-EPERM`）在 Python 中会变成 `PermissionError`。 |
| **`upatch` 与 `.upatch`** | **微补丁套件（Micropatch）**——Shirudo 免重启应用安全防护的已签名独立补丁**文件容器**（**并非**使用 namespaces/`cgroups` 隔离进程与文件系统的 Docker/OCI 运行时容器，而是像 `.zip` 或 `.mp4` 那样的封装格式，好比**“贴上防伪封条的装甲快递包裹”**）。它只是一份静态单一二进制文件（上限 16 MiB），打包了 **BPF upatch**（内核 eBPF 规则或热补丁）或 **Java upatch**（由 JVM 加载的已签名 Byte Buddy `.jar` 代理）与 ML-DSA-87 签名，无需重编内核或重建容器镜像即可应用。 |
| **eBPF 与 LSM** | **eBPF**（源自网络数据包过滤 *Packet Filter*）是内核塔台里**“可热插拔、必经安检的微芯片”**——加载前由内置 **Verifier** 证明无死循环、无越界内存访问，免重启也不弄崩系统。**LSM**（Linux Security Modules）则是内核敏感门槛前（执行程序、打开文件、联网）的**标准化安检旋转闸门**；**eBPF LSM** 将已签名的 eBPF 芯片卡上闸门，哪怕面对 `root` 也能当场决定放行或拦截。 |
| **`fmod_ret`、`fentry`、`uprobe` 与 BTF** | **`fmod_ret`** 宛如内核里的 `@unittest.mock.patch`，在有漏洞的内核函数执行前直接返回错误（用于在线 **CVE** 热补丁）。**`fentry`** 挂钩于内核函数入口；**`uprobe`** 挂钩于用户态 C 函数（例如 Python `ssl` 底层的 `libssl.so.3`）。**BTF** 就像内核结构体的 `.pyi` 类型存根，让 eBPF 程序能够跨内核版本可移植执行。 |
| **`bpffs` 固定、`xattr`、`inode`、`dentry` 与策略位** | **`bpffs`** 是虚拟文件系统，用来**固定（Pin）** eBPF 程序与 Map，防止 CLI 退出后被垃圾回收（GC）。**`xattr`** 是像 `file.__dict__` 一样附加在文件 **`inode`**（操作系统唯一文件记录）上的键值元数据，而 **`dentry`** 则是目录项（类似 `pathlib.Path`）。**策略位**（类似 `enum.IntFlag`，如 `0x4`）会自动由所有子进程继承。 |
| **`unshare()`、`userns`、`BPF_MAP_FREEZE` 与 `BPF Arena`** | **`unshare()`／`userns`** 创建隔离的 Linux UID 命名空间——就像 Linux 权限的 `venv`。**`BPF_MAP_FREEZE`** 将已加载的 eBPF Map 锁死为只读（如同 `types.MappingProxyType`）。**双缓冲 `BPF Arena`** 是内核与用户态之间的无锁 `mmap` A/B 缓冲区切换。 |
| **JVM、`-javaagent`、`Byte Buddy` 与 `BCJSSE`** | **JVM／`libjvm.so`** 是 Java 的运行引擎（相当于 CPython／`libpython.so`）。**`-javaagent` + `JAVA_TOOL_OPTIONS`** 宛如 `PYTHONPATH` + `sitecustomize.py`，在启动时自动加载插件。**Byte Buddy／JDK Class-File API** 在加载时改写字节码（类似猴子补丁或 AST 导入挂钩），**`JDBC Statement`** 相当于 `cursor.execute(sql)`，而 **`BCJSSE`／`JSSE`** 则是 TLS 提供者（如同 `cryptography` 对比内置 `ssl`）。 |
| **`initrd`、`dm-verity`、`Merkle tree` 与 `UKI`** | **`initrd`** 是启动早期加载进内存的小型临时根文件系统。**`dm-verity`** 通过 **Merkle tree**（类似 Git 哈希树的架构）校验只读磁盘块的完整性。**`UKI`** 将内核、`initrd` 与启动参数打包成单一经 **UEFI Secure Boot** 固件签名的二进制文件。 |
| **TPM 2.0、`PCR`、`NV Index`、`EK`/`AK`、`Nonce` 与 `TOCTOU`** | **TPM 2.0** 是焊在主板上的硬件公证芯片。**`PCR`** 与 **`NV Index`**（`0x01818E00`）为仅可追加的哈希链（只能向前 hash-extend，无法抹除）。**`EK`** 是芯片出厂护照；**`AK`** 负责搭配 **`Nonce`**（`secrets.token_hex(32)`）签署 **`Quote`**（公证状态快照）。**前后夹击证明**会在 Quote 前后各检查一次 NV 寄存器——宛如公证余额核对，堵住 **`TOCTOU`**（检查与使用时间差）竞态条件。 |
| **软件签名、`ML-DSA-87`、`ML-KEM`、`DER`、`CMS` 与 `HSM`** | **软件签名**是由离线私钥（由 **HSM** 服务器级 YubiKey 保管）盖出的防伪钢印，并由开机锁死的内核证书验印。**ML-DSA-87**（FIPS 204）是后量子*签名*（封装于二进制 **`DER`**／**`CMS SignedData`**，相对于 `.pem` 纯文本）；**ML-KEM**（FIPS 203）则是后量子 *TLS 密钥交换*。常数时间比对（`hmac.compare_digest()`）可防范时序侧信道泄露。 |
| **OCI、`ustar`、`SBOM`/`SPDX`、`OTLP` 与 `UDF`** | **OCI** 是通用制品仓库（类似存放已签名包的 PyPI／Docker Hub）；**`ustar`** 是标准 `tar`（`tarfile`），以确定性方式打包并附带 **SPDX SBOM**（如同标准化的 `uv.lock` 依赖清单）。**`OTLP`**（`opentelemetry-python` 传输协议）将心跳发往 ClickHouse，并由 **`UDF`** 在写入时执行 `tpm_quote_check`。 |
| **Lean 4、CBMC、Coccinelle 与 `libFuzzer`** | **Lean 4** 证明状态机数学正确性；**CBMC** 检查 C 代码是否存在内存／整数溢出；**Coccinelle** 如同针对 C 语言的 AST 语义检查与改写器；**`libFuzzer`／AFL++** 则以变异输入狂轰解析器（如同强化版 Hypothesis）以揪出崩溃漏洞。 |

---

## 6. 系统架构与内核基础设施

Shirudo 的威胁模型假设**攻击者在启动后可能获得任意 `root` 代码执行权限**，但依然无法加载未签名的 eBPF 程序、篡改已固定的安全策略、伪造 TPM 度量记录，或欺骗远程证明（Attestation）。

<figure class="mfig">
  <img src="/images/shirudo/architecture.avif" alt="Shirudo 系统架构图，展示固定的 bpf-next 内核、builtin-init 启动早期锁定流程、bpf2 与 seal LSM 以及用户态 CLI" loading="lazy" />
  <figcaption>图 5 — Shirudo 系统架构：固定的 <code>bpf-next</code> 内核基础、启动早期 <code>builtin-init.c</code> 封装锁定、<code>bpf2</code> / <code>seal</code> LSM 闸门与用户态控制平面。来源：<a href="https://github.com/shirudo-dev/shirudo" target="_blank" rel="noopener noreferrer">shirudo-dev/shirudo</a>。</figcaption>
</figure>

### 固定的 `bpf-next` 内核与 Signed-Loader ABI

在 `Makefile.config` 和 `kernel/` 中，Shirudo 固定了特定的 `bpf-next` 提交版本（`2bf3351c5f89...`），并在编译时启用 `CONFIG_LSM="bpf"`、`CONFIG_CRYPTO_MLDSA=y`（内核原生后量子 ML-DSA 支持）以及 `CONFIG_BPF_FMODRET_SCAN`（扫描已加载的 `fmod_ret` 挂载点）。该内核集成了 **Signed-Loader ABI**（应用二进制接口——已编译 eBPF 加载器与内核之间精确的二进制结构合约，类似 C 扩展的二进制兼容性），将 eBPF 加载器程序与其 Map 内容、密码学签名严格绑定：

- **`bpf_map.sha` 与 `bpf_map.excl_prog_sha`**：确保冻结后的 `__loader.map` 数据与专属加载器指令完全匹配签名覆盖的哈希摘要。
- **`bpf_prog_aux.sig`**：将已验证的签名状态附加到内核内部的程序辅助结构体上。
- **`.bpf` 密钥环（`KEY_SPEC_BPF_KEYRING`）**：专用的内核密钥环，存放运维团队注册的 ML-DSA-87 **DER**（Distinguished Encoding Rules——精简的二进制证书格式，相对于 Base64 的 `.pem` 纯文本格式）X.509 证书，并在启动后锁定禁止动态新增。

### 随附的 8 个内核补丁（`kernel/patches/`）

在 `bpf-next` 之上，Shirudo 在 `kernel/patches/` 中维护了 8 个精准的内核补丁：

1. **`0001-cgroup-security-add-task_cgroup_attach-LSM-hook.patch`**：新增 `task_cgroup_attach` LSM 挂钩，使 eBPF 策略能够管控 **cgroup**（Linux 控制组，用于进程资源隔离）迁移。
2. **`0002-kbuild-drop-a-.0-sublevel-and-the-rc-suffix-from-the.patch`**：规范化 `KERNELVERSION`，移除 `.0` 子版本号与 `-rc` 后缀以便精确匹配版本。
3. **`0018-riscv-build-without-LLVM-s-GlobalMerge-pass.patch`**：在 RISC-V 架构禁用 LLVM 的 `GlobalMerge` 优化，避免产生与内核补丁不兼容的重定位（Relocation）。
4. **`0020-tpm-Let-LSMs-inspect-userspace-commands.patch`**：引入 `tpm_command` LSM 挂钩，使 eBPF LSM 程序能够检查并拦截来自用户态发往 `/dev/tpm*` 的未授权 TPM 指令。
5. **`0021-bpf-Read-security.bpf-xattrs-for-LSM-programs-without-the-callers-permission.patch`**：允许 eBPF LSM 程序直接读取 `security.bpf.*` 扩展属性，无需调用方进程具备读取权限。
6. **`0022-bpf-Let-sleepable-LSM-programs-attach-to-the-remaining-inode-hooks.patch`**：让**可睡眠（Sleepable）**的 eBPF LSM 程序（类似允许在分配内存或 I/O 时暂停等待的 `async` 挂钩）能够挂载到其余的 **inode**（虚拟文件系统 VFS 的唯一文件元数据记录）生命周期挂钩点。
7. **`0023-bpf-Treat-dentry-d_parent-as-a-trusted-pointer.patch`**：在 eBPF 验证器中将 `dentry->d_parent`（其中 **`dentry`** 为 VFS 的目录项，类似将名称映射到 inode 的 `pathlib.Path`）标记为可信指针，以支持安全的路径遍历策略。
8. **`0024-mm-Let-LSMs-check-read-only-remote-mm-access-under-CAP_PERFMON.patch`**：使 LSM 能在 **`CAP_PERFMON`**（无需完整 `root` 权限即可管控性能监控与可观测性访问的 Linux Capability）下管控只读的远程 **`mm_struct`**（内核中描述进程内存地址空间的对象）访问（`mm_read_access`）。

### 启动早期锁定流程（`builtin-init.c`、`bpf/bpf2.c`、`bpf/seal.c`）

系统启动时（通常位于由 `dm-verity` 保护的 `initrd` 或 `UKI` 内），`shirudo init`（`builtin-init.c`）会在任何不可信的用户态进程启动之前，按严格顺序执行锁定流程：

1. **`preflight_run()`**：校验内核配置、TPM 可用性与挂载拓扑。
2. **私有 `bpffs`**：挂载独立的 `/run/shirudo/bpffs`，与常规 `/sys/fs/bpf` 隔离以防篡改（将 eBPF 对象固定在此处，可确保 CLI 退出后不会被自动回收）。
3. **`init_bpf_keyring()`**：将运维团队的 ML-DSA-87 DER 证书导入 `KEY_SPEC_BPF_KEYRING`，随即调用 `KEYCTL_RESTRICT_KEYRING` 锁死密钥环，确保此后连 `root` 也无法注入伪造的签名密钥。
4. **`seal_label_tree()`**：填充并封装供 `seal.c` 使用的文件系统与 Socket 策略标签。
5. **`lsm_attach()`（`bpf2` + `seal` 与 `bpf_gates`）**：挂载核心的 **`bpf2`**（`bpf/bpf2.c`）与 **`seal`**（`bpf/seal.c`）eBPF LSM 程序。关键在于：通过 **`bpf_gates`** 锁死 `bpf()` 系统调用本身是**最后一步**——在 `shirudo init` 加载完自身核心守卫之后才关上大门，此后任何进程（包括 `root`）都无法再加载未签名的 eBPF 程序或绕过 `bpffs` 固定规则。
6. **运行时镜像、Upatch 还原与 TPM 扩展**：挂载经 `dm-verity` 校验的运行时镜像、恢复已持久化的签名 `.upatch` 软件包，并将 `shirudo-init` 启动事件扩展写入 TPM 2.0 NV 寄存器。

<figure class="mfig">
  <img src="/images/shirudo/trust-boundaries.avif" alt="Shirudo 信任边界图，展示离线签名私钥与不可信 root 用户态、内核 eBPF LSM 闸门及硬件 TPM 2.0 之间的隔离" loading="lazy" />
  <figcaption>图 6 — Shirudo 信任边界：通过内核密钥环封装、<code>bpf2</code>／<code>seal</code> LSM 与 TPM 2.0 硬件保护，将离线 ML-DSA-87 签名权限与不可信的 <code>root</code> 用户态彻底隔离。来源：<a href="https://github.com/shirudo-dev/shirudo" target="_blank" rel="noopener noreferrer">shirudo-dev/shirudo</a>。</figcaption>
</figure>

> **先有鸡还是先有蛋 Q&A——“如果连 `root` 都不能加载未签名的 eBPF，那最初的 eBPF 是谁加载的？为什么病毒不能随时自己加载 eBPF？”**
> 1. **在普通 Linux 上，病毒能随时加载 eBPF 吗？** 普通用户不行（`kernel.unprivileged_bpf_disabled=1`，需要 `CAP_BPF` 或 `root` 权限）；**但**在传统 Linux 上，一旦病毒或攻击者提权拿到 `root`，确实就能肆意加载恶意 eBPF。
> 2. **在 Shirudo 里，谁加载最初的 eBPF？** 不是启动后的 `root` Shell，而是作为 **PID 1** 运行的 `shirudo init`（`builtin-init.c`）。它来自**只读且经硬件校验的启动镜像**（`UEFI Secure Boot` 配合经 `dm-verity` 校验的 `initrd`／`UKI`），在任何应用程序、网络服务或 `root` 登录启动**之前**就先运行：加载 `.bpf` 密钥环、挂上 `bpf2` 与 `seal` LSM 守卫，并在**最后一步才亲手锁上 `bpf_gates` 大门**。
> 3. **那运维人员之后要怎么更新 eBPF？** 启动后，`bpf_gates` 会拒绝所有未签名的 `bpf()` 调用，连 `root` 也不例外（返回 `-EPERM`）。运维人员必须使用离线 ML-DSA-87 私钥签名 `.upatch` 包裹——内核会用启动时已锁死的公钥环校验密码学封条，因此就算病毒取得 `root` 权限，依然无法伪造或加载恶意 eBPF。

---

## 7. `.upatch` 容器格式、签名加载器与内置软件包

由于启动后 `bpf_gates` 会封锁任意的 `bpf()` 调用，所有运行时的策略、观测探针或热补丁都必须封装在经过签名的 **`.upatch`** 容器中（`include/shirudo/upatch.h`、`builtin-upatch.c`）。

> **名词澄清——`.upatch` 容器“不是”Docker 容器**：这里的“容器（Container）”**并不是**使用 Linux namespaces 与 `cgroups` 隔离进程及文件系统的 **Docker／OCI 运行时容器**。
> - **Docker 容器**＝一间**正在运行、附带水电家具的独立套房（或集装箱）**，里面有专属的隔离进程、文件系统与 CPU／RAM 资源限制。
> - **`.upatch` 容器**＝一个**贴上防篡改封条的装甲快递包裹**（也就是像 `.zip` 或 `.mp4` 一样的*文件容器*）：它本质上只是一份静态的单一二进制文件（上限 16 MiB），把 eBPF 字节码或 Java `.jar`、元数据区段，以及分离式的 ML-DSA-87 密码学封条打包在一起。就算通过 OCI 制品仓库（如 Docker Hub 或 GHCR）分发，也只是借用仓库货架来运送这只包裹——内核拆封验章后便直接应用补丁，完全不会启动任何 Docker 容器。

<figure class="mfig">
  <img src="/images/shirudo/upatch-layout.avif" alt="小端序 .upatch 容器二进制布局图，显示 360 字节的 upatch_header、加载器指令、含 SGTR 尾标的数据区段与分离式 ML-DSA-87 CMS 签名" loading="lazy" />
  <figcaption>图 7 — 小端序 <code>.upatch</code> 容器二进制布局：360 字节 <code>upatch_header</code>（<code>SHRDUNAP</code>）、eBPF 加载器指令、由 <code>SGTR</code> 尾标索引的已签名区段，以及分离式 ML-DSA-87 CMS <code>SignedData</code>。来源：<a href="https://github.com/shirudo-dev/shirudo" target="_blank" rel="noopener noreferrer">shirudo-dev/shirudo</a>。</figcaption>
</figure>

### 二进制格式与防拆分尾标（`include/shirudo/upatch.h`）

`.upatch` 文件全程采用**小端序（Little-Endian）**（最低有效字节排在最前面，就像 Python 的 `struct.pack("<Q", ...)`），大小上限为 **16 MiB**，开头为 **360 字节的 `struct upatch_header`**（编译期通过 `BUILD_BUG_ON(sizeof(struct upatch_header) != 360)` 强制验证——类似编译期 `assert`，结构大小不符便直接构建失败）：

```c
#define UPATCH_MAGIC               0x53485244554e4150ULL /* "SHRDUNAP" */
#define UPATCH_SIGNED_TRAILER_MAGIC 0x52544753u          /* "SGTR" le  */
```

文件内部结构包含：
- **`payload_sha256`**：`insns || data` 的 SHA-256 哈希值（有别于内核加载器仅对 `insns` 计算的 `excl_prog_hash`）。该摘要会写入固定对象的 `xattr`、记录在 TPM NV 寄存器中，并在卸载时作为匹配目标。
- **分离式 DER CMS `SignedData`**：使用后量子 **ML-DSA-87**（FIPS 204）算法对 `insns || data` 生成的签名。
- **已签名区段与 `SGTR` 防拆分尾标**：在签名前附加于 `data` 块之后，并通过 `data` 末尾 16 字节的 `upatch_signed_trailer`（`SGTR`）定位——确保内核的签名校验能够覆盖所有元数据，同时不干扰 `gen_loader` 执行。支持的区段标签包括：
  - `NAME`（`UPATCH_SECTION_NAME`）：软件包目标名称。
  - `UPGM`（`UPATCH_SECTION_ATTACH`）：程序挂载元数据。
  - `UNLD`（`UPATCH_SECTION_UNLOAD`）：卸载指令，指定目标名称与预期的 `payload_sha256`。
  - `DCDB`（`UPATCH_SECTION_DECODERS`）：内嵌于软件包中的 **Lua 解码器**，供用户态解析遥测事件。
  - `SHPL`（`UPATCH_SECTION_POLICY_LABELS`）：策略标签映射表（`struct upatch_policy_label_entry`）。
  - `PTYP`（`UPATCH_SECTION_TYPE`）与 `JAVA`（`UPATCH_SECTION_JAR`）：载荷类型标识与已签名的 Java Agent `.jar`。

### 加载与卸载生命周期（`builtin-upatch.c`）

<figure class="mfig">
  <img src="/images/shirudo/upatch-signed-lifecycle.zh-hans.avif" alt="已签名 .upatch 生命周期图，展示 BPF_MAP_FREEZE、BPF_PROG_TYPE_SYSCALL 签名验证、BPF_PROG_TEST_RUN 执行、bpffs 固定、TPM NV 扩展与前后夹击证明" loading="lazy" />
  <figcaption>图 8 — 已签名 <code>.upatch</code> 的加载、卸载与前后夹击证明生命周期：冻结 <code>__loader.map</code>、在内核内验证 ML-DSA-87、通过 <code>BPF_PROG_TEST_RUN</code> 执行、固定于 <code>bpffs</code>，以及在解除固定前先扩展 TPM <code>0x01818E00</code>。来源：<a href="https://github.com/shirudo-dev/shirudo" target="_blank" rel="noopener noreferrer">shirudo-dev/shirudo</a>。</figcaption>
</figure>

1. **BPF 加载路径**：
   - 创建并填充 `__loader.map`，随后调用 **`BPF_MAP_FREEZE`** 将 Map 锁定为只读（就像用 Python `types.MappingProxyType` 包住 `dict`，加载后禁止篡改）。
   - 以 **`BPF_PROG_TYPE_SYSCALL`**（一种允许从内核内部调用 `bpf()` 进行 Map 与程序设置的特殊 eBPF 程序类型，由 `bpf_object__gen_loader()` 生成）调用 `BPF_PROG_LOAD`，并传入分离式 ML-DSA-87 CMS 签名；内核会针对 `.bpf`（`KEY_SPEC_BPF_KEYRING`）校验签名。
   - 通过 **`BPF_PROG_TEST_RUN`**（`kernel = true`，内核内部用于执行已签名加载器的测试运行原语）在内核内部执行已验证的加载器，由其创建目标 Map／程序并完成挂载。
   - 将生成的 Link 与 Map 固定于 `/run/shirudo/bpffs`（避免 CLI 退出后被回收），写入 `security.bpf.shirudo.payload` `xattr`，并将 `shirudo-upatch` 事件扩展至 TPM NV 寄存器。
2. **BPF 卸载路径**：
   - 以 **`verify_only = true`** 加载已签名的卸载指令——内核仅校验 ML-DSA-87 签名，**绝不执行加载器**。
   - 对 `security.bpf.shirudo.payload` 执行**常数时间（Constant-time）的 `xattr` 匹配**（如同 `hmac.compare_digest()`，防止时序侧信道猜测）。
   - **先**将 `shirudo-unload` 事件扩展至 TPM NV 寄存器，**再**解除对象固定（Unpin），确保即使在卸载中途发生崩溃，仍保留不可伪造的审计轨迹。

### 双缓冲 Arena 与内置 Upatch 软件包（`upatches/`）

高频的可观测性软件包（例如 `upatches/kernel-obs/obs_table.h`）采用**无锁双缓冲 BPF Arena 数据表**（**BPF Arena** 是直接映射于 eBPF 程序与用户态之间的共享内存区域——就像 `mmap` A/B 缓冲区切换，内核写入 A 区时用户态读取 B 区，随后原子切换且零锁竞争）。仓库 `upatches/` 目录下附带了多个开箱即用的内置软件包：

| 软件包名称 | 用途 | 运行机制 |
| :--- | :--- | :--- |
| **`kernel-obs`** | 全内核系统调用、进程、文件与网络遥测 | eBPF Tracepoint/LSM + 双缓冲 BPF Arena（`obs_table.h`）+ `DCDB` Lua 解码器 |
| **`kernel-cve`** | 内核漏洞在线热补丁 | 已签名的 `fmod_ret` eBPF 挂钩，覆写存在漏洞的内核函数返回路径 |
| **`app-sandbox`** | 细粒度应用沙盒隔离 | 绑定 `SHPL` 策略标签的 eBPF LSM 访问控制 |
| **`tls-pqc-kex`** | 后量子 TLS 密钥交换强制／观测 | 内核层级的 Socket 与密码学协商检查 |
| **`java-watch`**、**`java-sql-inj`**、**`java-pqc-tls`**、**`java-base64`** | **JVM**（Java Virtual Machine，Java 虚拟机）运行时检测与 SQL 注入／PQC TLS／Base64 防护 | 通过用户态环境变量 **`JAVA_TOOL_OPTIONS`**（JVM 启动时自动读取的标准环境变量）注入已签名的 `.jar`（`JAVA` 区段）**Java Agent**（在 JVM 启动时加载的字节码插桩插件）；需注意 Java upatch 运行于用户态 JVM 边界，并非内核 `root` 防护边界 |

---

## 8. TPM 2.0 度量寄存器、远程证明与密钥管理

为了向远程验证者证明主机确实以干净状态启动且仅加载了授权的 upatch，Shirudo 在 `builtin-attest.c`、`builtin-keys.c`、`builtin-genkey.c` 与 `tools/quote-check/` 中构建了一套仅可追加（Append-only）的硬件度量链。

<figure class="mfig">
  <img src="/images/shirudo/attest-evidence.avif" alt="Shirudo TPM 2.0 远程证明流程图，显示 PCR 9 nvpcr-init 锚点、0x01818E00 NV 扩展索引、前后夹击的 NV certify、AK Quote 与无状态 quote-check 验证" loading="lazy" />
  <figcaption>图 9 — Shirudo TPM 2.0 度量与远程证明流程：<code>PCR 9</code> <code>nvpcr-init</code> 锚点、受 <code>PolicyOR(written, init)</code> 保护的 <code>0x01818E00</code> NV 扩展寄存器、前后夹击的 <code>NV certify</code> + <code>AK</code> Quote，以及无状态的 <code>shirudo-quote-check</code> 验证器。来源：<a href="https://github.com/shirudo-dev/shirudo" target="_blank" rel="noopener noreferrer">shirudo-dev/shirudo</a>。</figcaption>
</figure>

### NV 扩展寄存器 `0x01818E00` 与 `PCR 9` 锚点

Shirudo 在 **`0x01818E00`**（定义于 `util/paths.h` 的 `NV_INDEX`）定义了一个 `TPM2_NT_EXTEND` 非易失性索引。其授权策略结合了 **`PolicyOR(written, init)`** 与 **`PolicySigned`**，并绑定至**每次启动独立生成的 RSA-3072 NV 写入密钥**：

- 启动时，**`PCR 9`** 会记录一条 **`nvpcr-init`** 锚点（`nvpcr-init:shirudo:0x1818e00:<hex>`），关闭 `init` 分支并将本次启动的 NV 寄存器实例绑定到度量启动链中。
- 内核的 `lsm/tpm_command` 挂钩（`0020-tpm-Let-LSMs-inspect-userspace-commands.patch`）会拦截未经授权的用户态进程向 `0x01818E00` 发送原始 TPM 扩展或取消定义指令。
- 每次生命周期转换都会将**带有域标签（Domain-tagged）的 SHA-256 事件**同步写入 TPM NV 寄存器与 `/var/lib/shirudo/eventlog`：
  - `shirudo-init`
  - `shirudo-upatch`
  - `shirudo-unload`
  - `shirudo-tree`
  - `shirudo-key-revoke`

### 前后夹击证明（Bracketed Attestation）与无状态验证

当 `shirudo attest` 生成证明包时，它会使用 **ECC NIST P-384 证明密钥（`AK`）** 并以“前后夹击”方式（如同公证人的前后余额核对）保护 Quote，彻底消除 **TOCTOU** 竞态条件：

1. **前置 `NV certify`**：在生成 Quote 前，先对 `0x01818E00` 当前的值进行认证。
2. **TPM Quote**：搭配调用方提供的随机数（Nonce，如 `secrets.token_hex(32)`），对包含 `PCR 9` 在内的 `PCR` 组签署 Quote。
3. **后置 `NV certify`**：在 Quote 完成后再次认证 `0x01818E00`——只要前后两次摘要完全一致，即可确定证明过程中没有并发的扩展写入悄悄介入。

运维人员可执行离线的 **`challenge` / `predict` / `verify`** 流程，或将证据传给 **`shirudo-quote-check`**（`tools/quote-check/`）——这是一个**无状态的流式验证器**（只靠证明包即可从头重放 `/var/lib/shirudo/eventlog` 并核对 TPM Quote 与 NV 认证结果，无需维护主机历史状态数据库）。

### 后量子密钥生成与签名吊销

- **`shirudo genkey`**（`builtin-genkey.c`）：使用 **OpenSSL >= 3.5** 生成 **ML-DSA-87** 密钥对与 X.509 证书。
- **密钥吊销**（`builtin-keys.c`）：`keys_revoke_image()` 会处理已签名的配置镜像，解除受损密钥的链接、将 `shirudo-key-revoke` 事件写入 TPM NV 寄存器，并立即清除所有由该吊销密钥签名的活动 upatch。

---

## 9. OCI 分发、OpenTelemetry 心跳与形式化验证

### 拉取式 OCI 分发与 `upatch tree`（`builtin-bpm.c`）

Shirudo 通过 **`Beefile`** 清单文件，使用 `shirudo bpm build` 编译出具备**确定性（Deterministic）的 `.bee` `ustar` 归档文件**（**`ustar`** 为 POSIX 标准的 `tar` 归档格式——类似 Python 的 `tarfile` 模块——此处确保每次构建产出字节完全一致，包含可复现的时间戳、排序条目与 **SPDX SBOM** 元数据，宛如标准化的 `uv.lock`）。集群节点会从 **OCI** 镜像仓库（通用制品仓库，宛如存放已签名包的 PyPI 或 Docker Hub）拉取 **`bpm-index:stable`**，并协调仅可追加的 **`upatch tree`**：

- **目标选择器（Target Selectors）**：规则可根据 `kernel_release_prefix`、`architecture`、`kconfig` 与 `labels` 精确匹配主机。
- **抗崩溃恢复**：状态转换进行中会写入 **`pending.json`** 日志（预写日志 / WAL），确保主机若在重启中途断电，恢复后仍能准确对齐预期的 upatch 状态。

### OTLP 心跳与 ClickHouse UDF（`builtin-status.c`、`tools/backend/`）

执行 `shirudo status --otel` 会将每台主机的 TPM 远程证明转化为持续性的集群健康心跳：

1. 主机使用最新的 **TPM Quote** 签署心跳内容，并通过 **OTLP HTTP/TLS** 发送（`builtin-status.c`，与 `opentelemetry-python` 相同的传输协议）。
2. 后端（`tools/backend/`）利用 ClickHouse 的 **`tpm_quote_check` UDF**（在数据写入 ClickHouse 分析数据库时实时执行的自定义验证函数）检验每条传入记录。
3. 密码学验证通过的心跳会路由至 **`shirudo.keepalive`** 数据表；遭到篡改、重放（Replay）或未经证明的载荷则直接被分流至 **`shirudo.rejected`**。

### 形式化验证与模糊测试的工程严谨度（`testing/`）

很少有运行时安全代理能够同时以多层形式化方法为其 C 与 eBPF 代码背书。Shirudo 的 `testing/` 目录集成了四大互补的验证支柱：

| 验证层级 | `testing/` 中的规模 | 证明或捕获的问题 |
| :--- | :--- | :--- |
| **Lean 4** | **15 个模块**（如 `TreeSync.lean`），并以 `leanchecker` 与 `nanoda_bin` 双重复验 | `upatch tree` 状态转换与协调不变量的数学正确性 |
| **CBMC** | **180 个有界模型检查测试（Harnesses）**（**171 个活动证明**） | 证明 C 语言解析器与头文件不存在缓冲区溢出、整数溢出与未定义行为 |
| **Coccinelle** | **59 条语义补丁规则** | 自动化强制执行内核与用户态 C 代码不变量及安全 API 用法 |
| **libFuzzer / AFL++** | **34 个模糊测试目标（Fuzz Targets）** | 覆盖率导向的模糊测试引擎，通过喂入变异或畸形输入来揭露 `.upatch` 头部、`SGTR` 尾标、`.bee` 归档与事件日志中的解析器崩溃及内存漏洞 |

---

## 10. 实战指南：Shirudo 快速上手与端到端 CLI 工作流

如果你想先在不配置本地硬件的情况下体验 Shirudo，Isovalent 在浏览器中提供了交互式实验环境：[Shirudo Getting Started Lab](https://labs.isovalent.com/#/lab/shirudo-getting-started)。若要在本地完整演练整个生命周期，Shirudo 的官方快速指南会启动一台本地测试目标虚拟机（VM），并应用与生产环境完全一致的内核 LSM 与 TPM 策略。

### 前置条件与源码编译

本地快速上手需要一台 `x86-64` 或 `arm64` 架构的 Linux 主机，并具备以下环境：可读写 `/dev/kvm` 的 **KVM**（Kernel-based Virtual Machine，Linux 内置的硬件虚拟化模块）、将 `ulimit -l` 设为 `unlimited`（让 Shirudo 锁定敏感内存页以防换出到磁盘）、Docker 或 Podman、**QEMU**（开源虚拟机模拟器）、**`swtpm`**（Software TPM，用于测试的软件模拟 TPM 2.0 设备——如同 Python 测试中用 `moto` 模拟 AWS）、**`dracut`**（负责打包启动早期使用的 **`initrd`** 初始内存盘的工具）、`jq`、`openssl`（3.5+），以及支持 BPF 目标且位于 `/usr/bin/clang` 的 `clang`/LLVM 23 工具链。在 Ubuntu 24.04 上，`dracut` 060 还需要建立一个符号链接，以便 `systemd-pcrphase-initrd.service` 找到对应的可执行文件：

```bash
sudo ln -s systemd-pcrextend /usr/lib/systemd/systemd-pcrphase
```

在 `shirudo` 源码根目录下，拉取固定的 CI 内核产物、编译目标端／CLI 二进制文件（`shirudo`）以及操作者端的签名辅助工具（`shirudo-build`），并将两者加入 **`PATH`**（Shell 搜索可执行文件的路径环境变量）：

```bash
testing/vm/kernel-artifact.sh fetch
make
make shirudo-build
export PATH="$PWD:$PWD/tools/shirudo-build:$PATH"
```

将签名逻辑隔离在 `tools/shirudo-build/shirudo-build` 中，可确保私钥处理代码永远不会被部署到目标机器上。

### 启动测试目标 VM 并验证 `root` 权限隔离

启动名为 `quickstart` 的本地测试 VM（脚本会自动构建 Ubuntu 磁盘镜像、`dm-verity` 运行时镜像、包含 `shirudo` 的 `initrd`，以及一组一次性 ML-DSA-87 密钥对）：

```bash
make -C testing vm VM_NAME=quickstart
make -C testing vm-ssh VM_NAME=quickstart
```

进入客户机 Shell（`target#`）后，你可以立即验证即使拥有 `root` 权限，也无法绕过 Shirudo 的运行时身份检查或读取已固定的 `bpffs` 状态：

```bash
# 位于 /usr/local/bin 的非受信任副本，即使以 root 执行也会被拒绝
/usr/local/bin/shirudo status
# -> shirudo: image state: Permission denied

# 直接读取已固定的 bpffs 文件同样会被拦截
cat /run/shirudo/bpffs/tamper
# -> cat: /run/shirudo/bpffs/tamper: Permission denied

# 只有位于 dm-verity 运行时镜像上的受信任二进制文件（在 vm-ssh 中别名为 shirudo）才能成功
cd /workspace/shirudo
shirudo status
shirudo status --show-full
```

`shirudo status` 会报告 `Status: ok`、各项健康状态条件（`LsmAttached`、`KeyringSealed`、`ChainIntact`、`UpatchesMeasured`、`TpmMeasured`、`ConfigActive`、`XdpCovered`、`BinariesCovered`、`TreeApplied`）以及篡改尝试计数（`LoadNotLoader`、`MapCreate`、`BpfCommand`、`ObjGet`）。加上 `--json` 可输出机器可读格式，加上 `--check` 则会在状态为 `tampered` 时返回退出码 `1`；加上 `--show-full` 会展开 `.bpf` 密钥环证书、锚定在 `PCR 9` 的 TPM `0x01818E00` 哈希链（`Chain`）以及 `/var/lib/shirudo/eventlog`。

### 构建、签名、加载与 TPM 远程证明 `.upatch`

回到**操作者主机**，指定自动生成的 ML-DSA-87 密钥目录（刻意存放在 `/workspace/shirudo` 之外，使客户机无法读取私钥），编译并签名示例探针 `testing/fixtures/basic.bpf.c`（`fentry/do_nanosleep`），查看其 `payload_sha256`，并生成对应的已签名卸载指令：

```bash
KEYS=/tmp/shirudo-test-vm-private-$(id -u)/operator-keys/keys
shirudo build testing/fixtures/basic.bpf.c --keys-dir "$KEYS" --vmlinux vendor/linux/vmlinux.h -o basic.upatch
shirudo upatch info basic.upatch
PAYLOAD=$(shirudo upatch info --json basic.upatch | jq -r .payload_sha256)
shirudo build --unload basic --payload-sha256 "$PAYLOAD" --keys-dir "$KEYS" -o basic.unload.upatch
```

由于 `/workspace/shirudo` 已共享至客户机，切回**目标机 Shell** 即可加载并查看已签名的 `.upatch`：

```bash
shirudo upatch load basic.upatch
shirudo upatch list
shirudo status --show-full
```

加载过程会使用已封装的 `.bpf` 密钥环验证签名，将 `fentry` 链接固定在 `/run/shirudo/bpffs/upatches/basic/link`，扩展 TPM 度量寄存器，并将 `.upatch` 归档至 `/var/lib/shirudo/upatches` 以便下次开机时自动恢复。

若要从**操作者主机**以密码学方式验证目标机状态，先生成一个全新的 **`nonce`**（随机一次性挑战值，确保证明数据为实时生成且不可重放），在**目标机**生成 TPM 签名的证明文件，再于**操作者主机**执行 `attest predict` 与 `attest verify`：

```bash
# 1. 操作者主机：生成随机 nonce
NONCE=$(openssl rand -hex 32)
echo "$NONCE"

# 2. 目标机 Shell：将 TPM 签名证明输出至共享目录
shirudo attest --nonce="$NONCE" --output=/mnt/shirudo-out/ev.json

# 3. 操作者主机：预测预期寄存器值并验证证明
EV=build/test-vm/vms/quickstart/result/ev.json
OWN=build/test-vm/host-bundle-bpf-next-verity/fixtures/own.der
shirudo attest predict --cert="$KEYS/cert.der" --cert="$OWN" --event=load:basic="$PAYLOAD"
shirudo attest verify --evidence="$EV" --nonce="$NONCE" --ak-name="$(jq -r .ak.name "$EV")" --expect-chain=<register-after-events>
```

当签名、PCR、锚点与事件日志重放检查全部通过时，`shirudo attest verify` 会输出 `verdict: ok` 并返回退出码 `0`（若为 `verdict: fail` 则返回 `1`）。

### 卸载与停止测试 VM

卸载同样需要匹配已加载 `payload_sha256` 的已签名指令。在**目标机 Shell** 卸载 `basic`、确认归档列表为空并退出；接着在**操作者主机**停止并清理 VM：

```bash
# 目标机 Shell
shirudo upatch unload basic.unload.upatch
shirudo upatch list
exit

# 操作者主机
make -C testing vm-stop VM_NAME=quickstart
make -C testing vm-clean VM_NAME=quickstart
```

请注意，卸载不会让 TPM 度量寄存器退回先前的值，而是将哈希链推进到第三个状态值（可通过向 `shirudo attest predict` 同时传入 `--event=load:basic="$PAYLOAD"` 与 `--event=unload:basic="$PAYLOAD"` 来预测），直到下次重启 TPM 重置为止。

---

## 11. 给安全与系统工程师的关键启示

1. **内核层级的 `root` 权限分离**：通过在 `builtin-init.c` 中封装 `KEY_SPEC_BPF_KEYRING` 并将 `bpf_gates` 放在最后挂载，Shirudo 成功把“加载未签名 eBPF”从 `root` 的能力集中剥离，让离线保存的 ML-DSA-87 密钥成为真正的策略权威根源。
2. **先审计、再卸载**：先将事件扩展写入 `0x01818E00` *再*解除 upatch 固定，并以前后两次 `NV certify` 夹击 TPM Quote，精准封堵了运行时远程证明常见的 TOCTOU（检查时间与使用时间差）漏洞。
3. **将形式化验证视为一等公民**：在开源项目中同时交付 15 个 Lean 4 模块、171 个有效 CBMC 证明、59 条 Coccinelle 规则与 34 个模糊测试目标，为基础设施级别的安全工具树立了极高的工程标杆。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/shirudo-dev/shirudo" target="_blank" rel="noopener noreferrer">shirudo-dev/shirudo (GitHub Repository)</a> · <a href="https://openai.com/index/introducing-shirudo/" target="_blank" rel="noopener noreferrer">Introducing Shirudo (OpenAI)</a> · <a href="https://isovalent.com/blog/post/cisco-openai-shirudo/" target="_blank" rel="noopener noreferrer">Cisco and OpenAI Introduce Shirudo (Isovalent)</a> · <a href="https://docs.shirudo.dev/" target="_blank" rel="noopener noreferrer">Shirudo Documentation (docs.shirudo.dev)</a></p>
