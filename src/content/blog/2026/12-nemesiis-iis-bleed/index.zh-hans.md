---
title: "NemesIIS (CVE-2026-142748) 与 IIS2Bleed (CVE-2026-145705) 白话深度解析：漏洞原理、GitHub PoC 拆解与完整专有名词指南"
description: "以人人都能听懂的白话比喻结合完整技术细节，深度拆解 2026 年 12 月 Windows IIS 重大漏洞危机：NemesIIS (CVE-2026-142748)、IIS2Bleed (CVE-2026-145705) 与 CVE-2026-105519，涵盖 CodeDom 与 HTTP.sys 攻击链、GitHub PoC 与防御工具实测分析、木马化假 PoC 警讯、修补清单与完整专有名词解释表。"
pubDate: 2026-12-13T05:29:41+01:00
category: "Security"
tags: ["IIS", "ASP.NET", "NemesIIS", "IIS2Bleed", "CVE-2026-142748", "CVE-2026-145705", "Windows Security", "RCE"]
keywords: ["NemesIIS CVE-2026-142748 漏洞解析", "IIS2Bleed CVE-2026-145705", "IIS Bleed HTTP.sys 内存泄漏", "CVE-2026-105519 路径绕过", "ASP.NET CodeDom VBCodeGenerator 注入", "ExternalSource 编译器指令逃逸", "三点路径规范化 triple-dot", "Cookieless Session 网址重写", "HTTP.sys 越界读取 CWE-125", "HTTP/2 HTTP/3 多重字节范围请求", "web.config machineKey 泄漏", "ViewState 反序列化 RCE", "w3wp.exe IIS 工作进程", "NemesIIS GitHub PoC 研究", "假 PoC 木马警告", "IIS2heal PowerShell 修复工具", "CISA KEV 2026 年 12 月", "轮换 ASP.NET machineKey", "Classic ASP.NET 与 ASP.NET Core 差异", "Windows Server IIS 安全加固"]
featured: false
author: "Alex.Hsiao"
readTime: "15 分钟阅读"
cardImage: ./cover.webp
cardImageAlt: "解析 Windows IIS 重大漏洞 NemesIIS (CVE-2026-142748) 与 IIS2Bleed (CVE-2026-145705) 攻击链的专题封面"
---

# NemesIIS (CVE-2026-142748) 与 IIS2Bleed (CVE-2026-145705) 白话深度解析：漏洞原理、GitHub PoC 拆解与完整专有名词指南

2026 年 12 月初，微软 **IIS（Internet Information Services）** 网页服务器迎来了近年最严峻的一周。在微软 12 月例行修补（Patch Tuesday）前后，两个高危漏洞——**NemesIIS（`CVE-2026-142748`）** 与 **IIS2Bleed / IIS Bleed（`CVE-2026-145705`）**——连同已被野外积极利用的伴随漏洞 **`CVE-2026-105519`**，让完全默认安装、甚至没有放任何自定义网站程序的 Windows Server，面临免登录即可**远程执行任意代码（RCE）**、加密密钥泄漏与勒索软件入侵的风险。

即使你不是专职安全研究员——无论你是后端开发者、运维工程师，或单纯想搞懂“为什么大家都在紧急更新 `.NET Framework` 并重启服务器”的技术人员——本文都会先用**日常生活的白话比喻**讲清楚问题本质，再带你看懂完整的攻击链、实际检视 GitHub 上的公开 PoC 与防御工具（同时提醒假冒 PoC 的木马陷阱），并在文末附上**完整的专有名词解释表**。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://www.slcyber.io/research/nemesiis" target="_blank" rel="noopener noreferrer">NemesIIS: Pre-Authentication Remote Code Execution in Microsoft IIS and ASP.NET Framework</a> · <a href="https://www.huntress.com/blog/nemesiis-exploitation-iis-aspnet" target="_blank" rel="noopener noreferrer">Exploitation of NemesIIS (CVE-2026-142748) Targets IIS Servers Running ASP.NET</a> · <a href="https://unit42.paloaltonetworks.com/nemesiis-cve-2026-142748/" target="_blank" rel="noopener noreferrer">NemesIIS: Critical Unauthenticated Vulnerabilities in Microsoft IIS, ASP.NET Actively Exploited (Updated Dec 12)</a> · <a href="https://orca.security/resources/blog/iis2bleed-windows-http-sys-flaw-chains-memory-leak-into-unauthenticated-rce-on-iis-servers/" target="_blank" rel="noopener noreferrer">IIS2Bleed CVE-2026-145705: HTTP.sys Leak to RCE</a> · <a href="https://www.microsoft.com/en-us/security/blog/2026/12/11/critical-asp-net-iis-vulnerabilities-exploitation-mitigation-microsoft-defender-guidance/" target="_blank" rel="noopener noreferrer">Critical ASP.NET and IIS vulnerabilities: Exploitation, mitigation, and Microsoft guidance</a></p>

<figure class="mfig">
  <img src="/images/nemesiis-iis-bleed/fig01-nemesiis-official.avif" alt="Searchlight Cyber 官方发布的 NemesIIS (CVE-2026-142748) 研究视觉图" loading="lazy" />
  <figcaption>图 1 — Searchlight Cyber 披露的 NemesIIS（<code>CVE-2026-142748</code>），为影响 IIS 上传统 ASP.NET（.NET Framework）的 CVSS 9.8 认证前远程代码执行漏洞。来源：<a href="https://www.slcyber.io/research/nemesiis" target="_blank" rel="noopener noreferrer">slcyber.io/research/nemesiis</a>。</figcaption>
</figure>

---

## 1. 白话导读：用两种日常场景听懂这两个漏洞

在进入编译器指令与内核驱动程序之前，先把 Windows IIS 服务器想象成一间忙碌的餐厅厨房：

- **NemesIIS（`CVE-2026-142748`）就像是“把顾客地址直接抄进食谱里的糊涂店员”**
  当有人向传统 **Classic ASP.NET**（旧版 .NET Framework 网页引擎，**不包含**现代的 ASP.NET Core）请求一个网页时，服务器会在执行当下把网页动态编译成临时程序。为了方便日后排错，代码生成器会把“文件路径”写进食谱旁边的备注栏里，就像在食谱空白处抄下顾客地址一样。
  问题在于，攻击者只要送出一个特制网址，里面夹带旧式文件夹捷径（`...` 三点路径）、无 Cookie 会话标记（`/(S(...))/`），以及弯引号、隐形 Unicode 换行符号（`U+2028`）等特殊字符。服务器的过滤器没认出这些字符，导致网址后半段**直接冲出备注栏，变成真正的食谱步骤（VB.NET 代码）**，服务器随即现场编译并执行它。整个过程不需要账号密码，也不需要网站上有任何自定义代码。

- **IIS2Bleed / IIS Bleed（`CVE-2026-145705`）就像是“从经理桌上撕错边界的账单收据”**
  任何网络请求在进入 ASP.NET 之前，都会先经过 **`HTTP.sys`**——这是 Windows 内核层（Kernel-mode）的高速网络驱动程序，负责收发数据包与缓存文件。当访客通过 **HTTP/2 或 HTTP/3** 发出“多重字节范围请求”（就像向店员索取目录的第 2–4 页与第 8–10 页）时，`HTTP.sys` 算错了读取边界，多读了**相邻的内核内存**并直接回传给对方。
  为什么泄漏内存这么致命？因为 `HTTP.sys` 的缓存里常常躺着网站的核心配置文件 `web.config`——里面存着数据库密码以及服务器的加密密钥 **`<machineKey>`**。一旦密钥被偷走，攻击者就能自己伪造合法的 **ViewState** 签名，把恶意程序直接送进服务器执行。

### 2026 年 12 月 IIS 三大漏洞快速对照表

| 漏洞名称 | NemesIIS（`CVE-2026-142748`） | IIS2Bleed / IIS Bleed（`CVE-2026-145705`） | 伴随漏洞（`CVE-2026-105519`） |
| :--- | :--- | :--- | :--- |
| **漏洞类型** | 代码注入（CWE-94） | 越界读取（CWE-125）→ 串联成 RCE | 路径等价授权绕过（Path Equivalence） |
| **受影响层级** | 传统 ASP.NET（`System.Web.dll` / `CodeDom`） | Windows 内核（`HTTP.sys`）经由 HTTP/2 与 HTTP/3 | IIS / ASP.NET 表单验证与 `<authorization>` 规则 |
| **CVSS 评分** | **9.8（严重）** | 单独 **7.5（高危）** / 串联 RCE 可达 **~9.8** | **8.1（高/严重）** |
| **是否需登录** | 否（认证前即可攻击） | 否（认证前即可攻击） | 否（认证前即可攻击） |
| **ASP.NET Core 受影响吗？** | **不受影响**（仅限 `.NET Framework` 3.5、4.6.2–4.8.1） | **若通过 HTTP/2 或 HTTP/3 经由 `HTTP.sys` 提供服务则会泄漏内存** | **不受影响**（仅限传统 ASP.NET 表单验证） |
| **修补方式** | 12/8 **.NET Framework** 安全更新 + **重新开机** | 12/8 **Windows OS** 累积更新 + **重新开机** | 12/10 **Windows OOB 紧急更新** + **重新开机** |

---

## 2. 拆解 NemesIIS（`CVE-2026-142748`）：三段式认证前 RCE 攻击链

由 Searchlight Cyber 研究员 **Adam Kues** 披露（并与 OpenAI 共同通报）的 NemesIIS，最惊人之处在于**一台完全空白、刚装好 IIS 默认网站（Default Web Site）的服务器就能被攻破**。单一 HTTP `GET` 请求就会触发以下三个环节：

<figure class="mfig">
  <img src="/images/nemesiis-iis-bleed/fig03-nemesiis-chain-zh-hans.svg" alt="NemesIIS (CVE-2026-142748) 三阶段认证前 RCE 攻击链架构图，从 HTTP GET 请求到 w3wp.exe 执行" loading="lazy" />
  <figcaption>图 2 — NemesIIS（<code>CVE-2026-142748</code>）攻击链：结合旧式三点（<code>...</code>）路径规范化、Cookieless 会话重写，以及 <code>CodeDom</code> 内 <code>VBCodeGenerator</code> 编译器指令逃逸。</figcaption>
</figure>

### 第一步：利用三点（`...`）路径规范化逃出网站根目录
正常情况下，网页服务器会把请求锁死在网站根目录（例如 `C:\inetpub\wwwroot`），即使输入 `../../../` 也无法往上爬进 `C:\Windows\`。但在 `.NET Framework` 采用旧式路径处理时（例如 `targetFramework` 低于 `4.6.2` 或启用 `Switch.System.IO.UseLegacyPathHandling=true`——而默认没有特别设置的 IIS 网站正是如此），旧式路径规范化会误判连续三点（`...`）与深层路径，让攻击者成功跳出 `wwwroot`，直接指向 Windows 系统内置于 `C:\Windows\WinSxS\` 组件库里的**原厂默认 `.aspx` 页面**（例如内置的管理或远程桌面网页组件）。

### 第二步：通过 Cookieless Session 网址重写夹带 Payload
传统 ASP.NET 为了支持早期不开 Cookie 的浏览器，提供了一种把 Session ID 塞进网址的 **Cookieless Session** 机制，格式长得像 `/(S(sessionid))/` 或 `/(X(...))/`。当 IIS 与 ASP.NET 的网址重写模块同时处理这个标记与三点路径时，路径与查询字符串的解析落差会把攻击者塞进网址的文字原封不动带进动态编译流程，绕过静态文件检查。

### 第三步：打破 `VBCodeGenerator` 的 `#ExternalSource` 编译器指令
当 ASP.NET 首次执行某个 `.aspx` 页面时，**`BuildManager`** 会调用 **`CodeDom`** 动态生成 C# 或 VB.NET 临时源码并编译成内存中的 DLL。为了让编译错误能对应回原本的文件行号，VB.NET 代码生成器（`VBCodeGenerator.GenerateLinePragmaStart`）会把文件路径包在编译器指令里：

```vb
#ExternalSource("C:\inetpub\wwwroot\...\attacker_payload.aspx", 1)
```

由于 `VBCodeGenerator` 没有彻底挡掉非标准引号与 Unicode 换行字符，攻击者在网址路径中放入**弯引号（Curly Quotes）**与 **`U+2028`（行分隔符）**，就能逃离 `#ExternalSource("...")` 的字符串框框。接在后面的网址文字随即被当成合法的 **VB.NET 代码**——通常写进页面的 `Shared Sub New()` 类型初始化函数中，让类一加载就立刻以 **`w3wp.exe`** 工作进程的身份执行任意指令。

> **微软修补机制：** 在 2026 年 12 月 8 日的 `.NET Framework` 更新中，微软强化了 `CodeDom.CodeLinePragma.SanitizePragmaFileName()`，直接拒绝不安全字符与控制／行分隔符号，并收紧了路径后缀检查。

---

## 3. 拆解 IIS2Bleed（`CVE-2026-145705`）：从 `HTTP.sys` 内存泄漏到 RCE

单看 CVSS 评分，微软将 **IIS2Bleed（`CVE-2026-145705`）** 列为 **7.5 分（信息泄漏）**；但 **Orca Security**、**HWG Sababa** 与 **Equixly** 等团队接连证实，在真实 ASP.NET 环境中，它可以一路串联成**免登录 RCE**。

<figure class="mfig">
  <img src="/images/nemesiis-iis-bleed/fig02-iis2bleed-official.avif" alt="Orca Security 官方发布的 IIS2Bleed (CVE-2026-145705) 研究视觉图" loading="lazy" />
  <figcaption>图 3 — Orca Security 展示 IIS2Bleed（<code>CVE-2026-145705</code>）如何将内核层 <code>HTTP.sys</code> 的内存泄漏，通过窃取 <code>machineKey</code> 转化为认证前 RCE。来源：<a href="https://orca.security/resources/blog/iis2bleed-windows-http-sys-flaw-chains-memory-leak-into-unauthenticated-rce-on-iis-servers/" target="_blank" rel="noopener noreferrer">orca.security</a>。</figcaption>
</figure>

<figure class="mfig">
  <img src="/images/nemesiis-iis-bleed/fig04-iis2bleed-chain-zh-hans.svg" alt="IIS2Bleed (CVE-2026-145705) 攻击链架构图，从 HTTP/2 或 HTTP/3 多重范围请求到 ViewState RCE" loading="lazy" />
  <figcaption>图 4 — IIS2Bleed（<code>CVE-2026-145705</code>）提权链：利用 <code>HTTP.sys</code> 越界读取泄漏缓存中的 <code>web.config</code> 机密，进而伪造 ViewState 反序列化触发 RCE。</figcaption>
</figure>

1. **触发内核层泄漏（`HTTP.sys`）：** 这个漏洞位于 Windows 内核驱动程序 `HTTP.sys`，且**仅能通过 HTTP/2 或 HTTP/3 触发**（HTTP/1.1 不受影响）。攻击者送出特制的**多重字节范围请求（Multipart Byte-Range Requests）**，使 `HTTP.sys` 计算范围数量时发生越界读取（CWE-125），把相邻的内核堆内存直接吐回 HTTP 响应中。
2. **捞取 `web.config` 与 `<machineKey>`：** 由于 `HTTP.sys` 会缓存文件与响应内容，反复请求就有机会捞出缓存里 `web.config` 的片段——包含数据库连接密码，以及 ASP.NET 用来签名加密的 **`<machineKey>`**（`validationKey` 与 `decryptionKey`）。
3. **伪造 ViewState 达成 RCE：** 传统 ASP.NET WebForms 依赖隐藏字段 `__VIEWSTATE` 保存页面状态，并靠 `<machineKey>` 验证真伪。一旦攻击者拿到 `<machineKey>`，就能自己签发恶意序列化 Payload，送到任意 `.aspx` 页面触发 ViewState 反序列化，在 `w3wp.exe` 内执行任意代码。

*（补充：同一周紧急修补的第三个漏洞 **`CVE-2026-105519`** [CVSS 8.1，已被列入 CISA KEV 清单] 则是路径等价授权绕过漏洞，让未登录者绕过 ASP.NET 表单验证与 `<authorization>` 访问限制。微软于 **2026 年 12 月 10 日** 发布紧急带外更新 [OOB]，同时修补了 `CVE-2026-105519` 与 12 月 8 日的 `IIS2Bleed`——但**不会**修补 `NemesIIS`，`NemesIIS` 仍须另行安装 `.NET Framework` 更新。）*

---

## 4. 公开 GitHub PoC、防御工具实测分析，以及“假 PoC 木马”陷阱

漏洞公开后，GitHub 上迅速出现多个相关项目。我们实际检视了以下三个代表性仓库的内容，整理其原理与用途（仅作防御与教育解析，不提供武器化恶意脚本）：

### 已验证的公开 PoC 与防御工具

- **`dinosn/CVE-2026-142748`**（`github.com/dinosn/CVE-2026-142748`）：仅使用 Python 标准库的验证型 PoC（`poc.py`）。它不执行系统指令，而是向默认 IIS 站点发送 `GET` 请求，通过 `Shared Sub New` 打印无害标记 `NEMESIIS-RCE:<hostname>` 并返回 `X-NemesIIS: <nonce>` 响应头。该项目的实验室测试矩阵揭示了几项关键行为：
  - Windows Server 2016、2019、2022、2025 的**默认 IIS 站点**皆可直接触发。
  - 若网站明确设置了 `<httpRuntime targetFramework="4.8" />`、`<compilation defaultLanguage="c#" />`、`<compilation debug="true" />` 或 Classic 管道模式，该 PoC 在测试中未成功触发——但**这绝不能取代官方修补**。
  - **已终止支持系统警讯：** Windows Server 2012 R2（及 2008 R2 / Windows 7 / 8.1）**不会获得微软官方修补**，旧机型上的 RD Web Access 或 PowerShell Web Access 页面仍完全暴露在风险中。
- **`Lulztigre/nemesiis-CVE-2026-142748`**（`github.com/Lulztigre/nemesiis-CVE-2026-142748`）：支持无害检测模式（`--check`）与指令执行模式（`--command`，通过 `X-Cmd` 响应头或 `--inline` 参数传递，并可指定 `--winsxs` 与 `--depth`），验证了 `.NET Framework 4.x` 旧式路径处理下利用内置 WinSxS 页面的可行性。
- **`axoncs/IIS2heal`**（`github.com/axoncs/IIS2heal`）：专为 2026 年 12 月 IIS 三大漏洞打造的开源 PowerShell 防御与应急响应工具组（`Secure-IISServer.ps1`）。提供只读版本检查（`Verify-CVE-*.ps1`）、自动从 Microsoft Update Catalog 下载并校验 SHA-1 哈希的修补脚本（`Remediate-CVE-*.ps1`）、入侵迹象猎捕（`Find-IISCompromise.ps1`）以及引导式 `<machineKey>` 轮换工具（`Rotate-IISMachineKey.ps1`）。

> [!WARNING]
> **严防 GitHub 假冒／木马化 PoC：** 每当 CVSS 9.8 级重大漏洞爆发，黑客就会在 GitHub 上大量创建假冒的 `CVE-2026-142748` 或 `IIS2Bleed` PoC 仓库，在“验证脚本”或预编译可执行文件中夹带**窃密木马（Infostealer）、远程控制木马（RAT）或混淆后的恶意 PowerShell/Python 下载器**。**切勿**在公司工作机、跳板机或生产服务器上直接执行未经逐行审查的网络 PoC；请优先使用原厂发布的检测脚本或 Suricata/Zeek 检测规则。

### 野外实战攻击链与入侵指标（Huntress、Unit 42、Microsoft）
根据 **Huntress**、**Palo Alto Networks Unit 42** 与 **Microsoft** 的遥测数据，12 月 8 日修补发布后 **24 至 48 小时内**即出现大规模自动化扫描：
- **初期侦察：** 被攻破的 `w3wp.exe` 会派生 `cmd.exe` 或 PowerShell，执行 `whoami`、`ipconfig`、`tasklist` 与 `netstat`。
- **持久化与勒索软件：** 攻击者随后植入 `.aspx` Webshell、Cobalt Strike、挖矿程序，甚至部署 **Mallox 勒索软件**。
- **窃取 `machineKey`：** 黑客积极从 `web.config` 窃取 `machineKey`。**单纯安装修补程序并不会让已泄漏的密钥失效**，只要曾暴露在未修补状态，就必须轮换密钥。

---

## 5. 修补、加固与事件应急响应检查清单

1. **两条修补线缺一不可：**
   - 安装 **2026 年 12 月 8 日 `.NET Framework` 安全更新**（修补 **NemesIIS / `CVE-2026-142748`**；Windows Server 2016 须同时确认 OS 累积更新与 `.NET 4.8` 更新）。
   - 安装 **2026 年 12 月 10 日 Windows 紧急带外累积更新（OOB）**（修补 **`CVE-2026-105519`** 并已包含 12 月 8 日的 **`HTTP.sys` / IIS2Bleed** 修补）。
2. **务必重新启动服务器：** 未重启前，内存中的 `.NET` 组件与 `HTTP.sys` 内核驱动程序仍维持旧版漏洞状态。
3. **轮换 `<machineKey>` 与敏感凭据：** 若对外 IIS 服务器在 12 月 8 日后曾处于未修补状态，请假设 `machineKey` 与数据库连接密码可能已通过 IIS2Bleed 或 NemesIIS 泄漏，立即进行轮换。
4. **猎捕入侵指标（IoC）：**
   - 检查 EDR／进程日志中 `w3wp.exe` 是否异常产生 `cmd.exe`、`powershell.exe` 或侦察指令。
   - 检查 IIS 日志是否出现 `...`（三点路径）、`/(S(...))/` 或 `/(X(...))/` 异常请求、`U+2028` 编码字符，或异常密集的 HTTP/2–HTTP/3 `Range:` 多重范围请求。
   - 盘点网站目录与 `Temporary ASP.NET Files` 是否有未授权的 Webshell 或近期异常修改的 `.aspx`／`.ashx` 文件。

---

## 6. 完整专有名词解释表（Terminology Glossary）

为方便跨团队沟通或后续阅读原厂安全通告，以下整理本次事件所有关键专有名词的白话与技术定义：

| 专有名词 | 白话解释与技术角色 |
| :--- | :--- |
| **IIS（Internet Information Services）** | 微软内置于 Windows 的网页服务器软件，负责接收 HTTP/HTTPS 连接并托管网站与 Web 应用程序。 |
| **`w3wp.exe`（Worker Process / AppPool）** | IIS 实际执行网站代码的 Windows 后台进程（`IIS Worker Process`），运行在独立的应用程序池（AppPool）中；NemesIIS 与 ViewState RCE 皆以此身份执行。 |
| **Classic ASP.NET vs. ASP.NET Core** | **Classic ASP.NET** 构建于旧版 Windows 专属的 **.NET Framework**（3.5、4.6.2–4.8.1），依赖 `System.Web.dll` 与 `CodeDom`。**ASP.NET Core** 是现代跨平台重写架构，不使用 `CodeDom` 与旧式路径处理，因此**不受 NemesIIS 影响**。 |
| **动态运行时编译与 `CodeDom`** | Classic ASP.NET 能在运行时通过 `BuildManager` 与 **`CodeDom`**（Code Document Object Model）将 `.aspx` 网页现场转译为 C# 或 VB.NET 源码并编译成临时 DLL。 |
| **编译器指令（`#ExternalSource`）** | 嵌入在自动生成代码中的特殊元数据（如 `#ExternalSource("路径", 行号)`），用来告诉 VB.NET 编译器出错时应回报哪个原始文件与行号。 |
| **路径规范化与三点（`...`）** | 在检查权限前将网址路径标准化（例如解析 `..` 上层目录）的过程。旧版 `.NET` 处理三点（`...`）序列时存在逻辑落差，让攻击者得以跳出网站根目录并触及 `C:\Windows\WinSxS\`。 |
| **Cookieless Session（`/(S(...))/`）** | 旧版 ASP.NET 为不支持 Cookie 的浏览器设计的功能，把会话 ID 直接放在网址中。其网址重写机制在本次漏洞中被用来夹带攻击字符穿透检查。 |
| **认证前 RCE、CWE-94 与 CVSS 9.8** | **认证前 RCE（Pre-Auth RCE）**指无需登录即可远程执行任意程序。**CWE-94** 为“代码注入”弱点分类编号。**CVSS 9.8**（满分 10）代表网络可达、免登录、免交互的最高危等级之一。 |
| **`HTTP.sys`（内核模式驱动程序）** | 位于 Windows 操作系统内核层（Kernel-mode）的 HTTP 引擎，负责在请求交给 IIS 前解析 HTTP/1.1、HTTP/2、HTTP/3 流量并进行内存缓存。 |
| **越界读取（Out-of-Bounds Read / CWE-125）** | 程序读取内存时超出原本分配的缓冲区边界，读到相邻内存的内容。在 **IIS2Bleed（`CVE-2026-145705`）** 中，这会导致内核堆内存泄漏。 |
| **HTTP/2 与 HTTP/3 多重字节范围请求** | 允许客户端在单一请求中要求文件的多个不连续片段（例如 `Range: bytes=0-100, 200-300`）。特制的范围数量会触发 `HTTP.sys` 的越界读取。 |
| **`web.config` 与 `<machineKey>`** | `web.config` 是 ASP.NET 网站的 XML 配置文件（存放数据库密码与授权规则）；`<machineKey>` 则存放用于加密与签名 Cookie 及 ViewState 的密钥。 |
| **ViewState 反序列化 RCE** | Classic ASP.NET WebForms 使用隐藏字段 `__VIEWSTATE` 保存页面状态。若攻击者窃得 `<machineKey>`，即可自行签发恶意序列化对象，在服务器解开时触发 RCE。 |
| **PoC 与 PWN / 武器化漏洞利用** | **PoC（Proof of Concept，概念验证）**仅安全证明漏洞存在（如返回主机名称）；**PWN / 武器化利用（Weaponized Exploit）**则是实际用来植入木马、窃取数据或开启后门的攻击程序。 |
| **Webshell 与 IoC（入侵指标）** | **Webshell** 是攻击者留在网页服务器上的恶意脚本后门（如 `.aspx`）；**IoC（Indicator of Compromise）**则是系统遭入侵后留下的取证线索（异常日志、文件或 `w3wp.exe` 子进程）。 |

<p class="mfig-source-note"><span class="mfig-source-label">VERIFIED SOURCES & REPOSITORIES</span> <a href="https://www.slcyber.io/research/nemesiis" target="_blank" rel="noopener noreferrer">NemesIIS: Pre-Authentication Remote Code Execution in Microsoft IIS and ASP.NET Framework</a> · <a href="https://www.huntress.com/blog/nemesiis-exploitation-iis-aspnet" target="_blank" rel="noopener noreferrer">Exploitation of NemesIIS (CVE-2026-142748) Targets IIS Servers Running ASP.NET</a> · <a href="https://unit42.paloaltonetworks.com/nemesiis-cve-2026-142748/" target="_blank" rel="noopener noreferrer">NemesIIS: Critical Unauthenticated Vulnerabilities in Microsoft IIS, ASP.NET Actively Exploited (Updated Dec 12)</a> · <a href="https://orca.security/resources/blog/iis2bleed-windows-http-sys-flaw-chains-memory-leak-into-unauthenticated-rce-on-iis-servers/" target="_blank" rel="noopener noreferrer">IIS2Bleed CVE-2026-145705: HTTP.sys Leak to RCE</a> · <a href="https://www.microsoft.com/en-us/security/blog/2026/12/11/critical-asp-net-iis-vulnerabilities-exploitation-mitigation-microsoft-defender-guidance/" target="_blank" rel="noopener noreferrer">Critical ASP.NET and IIS vulnerabilities: Exploitation, mitigation, and Microsoft guidance</a> · <a href="https://github.com/dinosn/CVE-2026-142748" target="_blank" rel="noopener noreferrer">dinosn/CVE-2026-142748</a> · <a href="https://github.com/Lulztigre/nemesiis-CVE-2026-142748" target="_blank" rel="noopener noreferrer">Lulztigre/nemesiis-CVE-2026-142748</a> · <a href="https://github.com/axoncs/IIS2heal" target="_blank" rel="noopener noreferrer">axoncs/IIS2heal</a></p>
