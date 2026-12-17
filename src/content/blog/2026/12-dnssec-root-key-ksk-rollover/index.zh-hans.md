---
title: "给互联网换主锁：用白话看懂 2026 年 DNSSEC 根密钥（KSK-2024）轮替全貌"
description: "用普通人也听得懂的生活比喻，带你认识 DNS 网络电话簿、DNSSEC 防伪印章、金库主印章与日常柜台印章的双层设计、RSA-2048 与 SHA-256 锁头原理、IANA 公开直播仪式，以及 KSK-2024（#38696）如何在 2026 年 10 月 11 日无痛接棒。"
pubDate: 2026-12-17T18:35:00+01:00
category: "Security"
tags: ["DNSSEC", "DNS", "根密钥轮替", "网络安全", "密码学", "IANA", "ICANN", "RFC 5011"]
keywords: ["DNSSEC", "DNS", "Domain Name System", "Root KSK", "KSK-2024", "KSK-2017", "KSK-2010", "KSK-2027", "38696", "20326", "19036", "Key Signing Key", "Zone Signing Key", "ZSK", "RSA-2048", "Algorithm 8", "SHA-256", "DigestType 2", "DS Record", "Trust Anchor", "root-anchors.xml", "RFC 9718", "RFC 7958", "RFC 5011", "RFC 7583", "RFC 8145", "RFC 8509", "RFC 6781", "IANA", "PTI", "ICANN", "Key Signing Ceremony", "Trusted Community Representatives", "HSM"]
featured: false
author: "Alex.Hsiao"
readTime: "13 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "2026 年 DNSSEC 根密钥（KSK-2024）轮替专题封面，呈现硬件金库仪式与全球网络信任链架构"
---

每次你在浏览器输入网址，手机或电脑都会在后台悄悄翻开一本**互联网的公共电话簿**——也就是**域名系统（`DNS`）**——把好记的网址换成一串数字门牌。而在 **2026 年 10 月 11 日**，全球网络的守护者安静地完成了一场极高难度的安全工程：给这本全球电话簿换上全新的**最高公证主印章**。新主钥 **KSK-2024（编号 `#38696`）** 现已正式负责签署根区数据，上一代主钥 **KSK-2017（编号 `#20326`）** 则进入 2027 年初正式退役前的冷静期，全程没有让任何一个日常网站断线。

<p class="mfig-source-note"><strong>原始资料来源：</strong> <a href="https://www.iana.org/dnssec" target="_blank" rel="noopener noreferrer">IANA DNSSEC Root Management</a> · <a href="https://www.iana.org/dnssec/files" target="_blank" rel="noopener noreferrer">IANA DNSSEC Files &amp; Trust Anchors</a> · <a href="https://data.iana.org/root-anchors/" target="_blank" rel="noopener noreferrer">IANA Root Anchors Directory</a> · <a href="https://data.iana.org/root-anchors/root-anchors.xml" target="_blank" rel="noopener noreferrer">root-anchors.xml</a> · <a href="https://www.iana.org/dnssec/ceremonies" target="_blank" rel="noopener noreferrer">IANA Key Signing Ceremonies</a> · <a href="https://www.iana.org/dnssec/tcrs" target="_blank" rel="noopener noreferrer">Trusted Community Representatives (TCRs)</a> · <a href="https://www.rfc-editor.org/info/rfc5011" target="_blank" rel="noopener noreferrer">RFC 5011 (Automated Trust Anchor Updates)</a> · <a href="https://www.rfc-editor.org/info/rfc9718" target="_blank" rel="noopener noreferrer">RFC 9718 (Trust Anchor XML &amp; .p7s)</a> · <a href="https://www.rfc-editor.org/info/rfc7958" target="_blank" rel="noopener noreferrer">RFC 7958 (Obsoleted XML Format)</a> · <a href="https://www.rfc-editor.org/info/rfc7583" target="_blank" rel="noopener noreferrer">RFC 7583 (DNSSEC Key Rollover Timing)</a> · <a href="https://www.rfc-editor.org/info/rfc8145" target="_blank" rel="noopener noreferrer">RFC 8145 (Trust Anchor Signaling)</a> · <a href="https://www.rfc-editor.org/info/rfc8509" target="_blank" rel="noopener noreferrer">RFC 8509 (Root KSK Sentinel)</a> · <a href="https://www.rfc-editor.org/info/rfc6781" target="_blank" rel="noopener noreferrer">RFC 6781 (DNSSEC Operational Practices)</a> · <a href="https://itp.cdn.icann.org/en/files/security-and-stability-advisory-committee-ssac-reports/sac-063-en.pdf" target="_blank" rel="noopener noreferrer">ICANN SSAC SAC-063</a> · <a href="https://itp.cdn.icann.org/en/files/security-and-stability-advisory-committee-ssac-reports/sac-073-en.pdf" target="_blank" rel="noopener noreferrer">ICANN SSAC SAC-073</a> · <a href="https://itp.cdn.icann.org/en/files/root-server-system-advisory-committee-rssac-publications/rssac-028-03aug17-en.pdf" target="_blank" rel="noopener noreferrer">ICANN RSSAC-028</a></p>

你完全不需要密码学背景也能看懂这件事。想象我们正在给一间全球邮政总局更换大门主锁，同时每秒钟仍有数百万辆邮车进出收发信件。接下来我们用最生活化的方式，从浏览器查网址开始，一路拆解双层印章设计、公开金库仪式，以及你如何在 10 秒内亲自验证 2026 年的新主钥。

<figure class="mfig-frame"><img src="/images/dnssec-root-key-ksk-rollover/official-ksk-ceremony-63.avif" alt="2026 年 11 月 12 日 IANA/PTI 第 63 次根密钥签署仪式现场照片，为 KSK-2024 轮替后的首场例行金库仪式" width="1200" height="675" loading="eager" /><figcaption>FIG 01 // IANA/PTI 第 63 次密钥签署仪式（2026 年 11 月 12 日）——这是 KSK-2024（#38696）于 10 月 11 日正式接手签署后的第一场例行金库仪式。来源：IANA DNSSEC Ceremonies。</figcaption></figure>

---

## 1. 网络公共电话簿（`DNS`）为什么需要防伪印章（`DNSSEC`）？

电脑其实看不懂 `example.com` 这类英文网址，它们只认得像 `93.184.216.34` 这样的数字门牌（**IP 地址**）。**域名系统（`DNS`）**就是互联网的公共电话簿，负责在几毫秒内把好记的网址翻成数字门牌。

不过 1980 年代刚发明 `DNS` 时，网络世界非常单纯，没有任何防伪机制。向传统 `DNS` 查询网址，就像**在路边随便拦一位陌生人问路，却完全不检查他的证件**：只要中途有坏人（例如被入侵的咖啡厅 Wi-Fi 或遭到劫持的网络节点）抢先回报一个假门牌，你的浏览器就会乖乖走进一模一样的钓鱼假网站。

**域名系统安全扩展（`DNSSEC`）**正是为了补上这个漏洞，给每一笔电话簿回答盖上**无法伪造的数字防伪封蜡**。它并不会把你查了哪个网站加密藏起来（电话簿本来就是公开的），而是保证两件关键的事：

1. **来源是真的（身份验证）：** 这组门牌确实来自该域名的合法管理员，而不是中途冒充的骗子。
2. **内容没被改（完整性保护）：** 答案在网络传递的过程中，没有任何一个数字被偷偷调包。

---

## 2. 从金库一路盖章到你的浏览器：双层印章与信任链

如果全世界每个网站都要提前把印章亲手交给你的笔记本电脑，整个网络早就瘫痪了。`DNSSEC` 的聪明之处在于建立一条**层层背书的信任链**，从全网公认的唯一源头——**根区（Root Zone，符号为 `.`）**——往下延伸到 `.com`、`.org`、`.tw` 与每一个网站。

<figure class="mfig-frame"><img src="/images/dnssec-root-key-ksk-rollover/fig01-dns-to-root-trust-chain.svg" alt="单色信息图表，呈现从用户浏览器与解析器连往根区 KSK、再通过 DS 记录层层验证至顶级域名与个别网站的 DNSSEC 信任链" width="960" height="500" loading="lazy" /><figcaption>FIG 02 // DNSSEC 信任链：你的解析器只要预先信任唯一一颗根信任锚，就能顺着上层替下层背书的 DS 指纹，一路验证到任何一个网站。</figcaption></figure>

为了让最高权限的主印章绝对安全，同时应付每天数十亿次的查询，`DNSSEC` 把印章拆成**两层分工**：

- **锁在银行金库的主印章 —— 密钥签署密钥（`KSK`）：** 它就像**锁在银行金库里的最高公证大印**，平常绝不拿出来盖日常信件，一年只会在公开见证的仪式中启用几次，唯一任务是帮“日常柜台印章”盖章背书。因为极少露面，黑客几乎不可能偷走它。
- **放在柜台的日常印章 —— 区域签署密钥（`ZSK`）：** 它就像**邮局柜台每天用来盖邮戳的日常印章**，负责签署每天的网址门牌查询，而且每季都会固定更换（例如 2026 年第四季的日常印章编号为 `#8763`）。就算柜台印章万一遗失，很快就会过期作废，也绝对无法伪造金库主印章。

那么，根区怎么替 `.com` 背书、`.com` 又怎么替 `example.com` 背书呢？靠的是 **`DS` 记录（Delegation Signer，父层对子层的背书条）**。上层目录不需要把下层庞大的印章整颗抄下来，只要在自己的名单里写上一小段“**下层印章的数字指纹**”。你的**递归解析器**（由运营商、路由器或 `1.1.1.1` / `8.8.8.8` 提供的查号帮手）会从根区开始，一关一关核对指纹直到目标网站。

---

## 3. 锁头里面装什么？白话看懂 `RSA-2048` 与 `SHA-256`

当技术文档提到 `Algorithm 8` 与 `DigestType 2` 时，其实指的就是两种经过数十年考验的锁头与指纹技术：

- **双钥锁头 —— `RSA-2048`（`Algorithm 8`）：** 想象一种神奇的防伪锁头：**全世界每个人都可以拿一把“验真伪的公开锁孔测试器”（公钥）**来检查封蜡是不是真的；但**只有银行金库里那把独一无二的“雕刻母模”（私钥）**才能压出那个封蜡。`RSA-2048` 采用 2048 位元的质数数学锁头（在标准编号中称为 `Algorithm 8`，结合 RSA 与 SHA-256 签名），验证真伪只需要几微秒，但想用超级电脑逆向破解母模，需要的时间比宇宙年龄还长。
- **单向数字指纹 —— `SHA-256`（`DigestType 2`）：** 哈希算法就像一台**单向果汁机**，能把一份 500 页的文件搅拌成一组独一无二的 64 字符编号。使用 `SHA-256`（`DigestType 2`）时，只要原始密钥里多了一个逗号或空格，算出来的指纹就会面目全非，而且绝对无法从指纹反推出原本的文件。这也是为什么 `DS` 记录只需要存一串短短的指纹，就能代表整颗子域名印章。

---

## 4. 电脑一开始怎么认识第一颗印章？`root-anchors.xml` 与 `RFC 9718`

这里有一个“鸡生蛋、蛋生鸡”的问题：如果解析器要一路往上追到根区才算验完，**那谁来替“根区自己”背书呢？**

答案是：你的操作系统、家用路由器或解析软件在出厂时，就已经预先内置了根区的**信任锚（Trust Anchor）**——你可以把它想成网络世界的**机器可读出生证明**。由 **ICANN**（负责协调全球网址与地址的非营利组织）旗下实际执行运维的**公共技术识别码机构（`PTI`）**所管理的**互联网号码分配局（`IANA`）**，会把这份官方文件公开放在 `https://data.iana.org/root-anchors/root-anchors.xml`。

为了避免你在下载这份出生证明时被人中途调包，IANA 旁边还放了一个**加密火漆信封（`root-anchors.p7s`，采用标准 `S/MIME` 格式的分离式数字签名）**。从 **2025 年 1 月**起，这套发行规范正式由 **`RFC 9718`** 接手（取代了 2016 年的旧版 **`RFC 7958`**）。Linux、Windows、macOS、常见 DNS 解析软件（如 `BIND`、`Unbound`）与各大路由器厂商都会先用 ICANN 的长期证书验证 `.p7s` 信封，确认无误后才把这份结构化文本文件（`XML`）打包进系统里。

---

## 5. 走进金库：全程公开直播的密钥签署仪式

因为根区 `KSK` 保护着全人类的网络，没有任何一个人——就连 IANA 工程师也不行——能独自碰触这把钥匙。IANA/PTI 每年会在美国弗吉尼亚州库尔佩珀与加州埃尔塞贡多两座高规格防御设施轮流举办四次**密钥签署仪式（Key Signing Ceremony）**。

<figure class="mfig-frame"><img src="/images/dnssec-root-key-ksk-rollover/official-ksk-ceremony-54.avif" alt="2024 年 7 月 17 日 IANA/PTI 第 54 次密钥签署仪式现场，社群代表与工作人员在防篡改硬件安全模块前进行封条查验并导入 KSK-2024（#38696）" width="1200" height="526" loading="lazy" /><figcaption>FIG 03 // IANA/PTI 第 54 次密钥签署仪式（2024 年 7 月 17 日）：受托社群代表（TCR）与仪式团队核对硬件安全模块封条，正式将 KSK-2024（#38696）导入作业环境。来源：IANA DNSSEC Ceremonies。</figcaption></figure>

每一场仪式都**全程对外网络直播**、录像存证，并严格依照逐条朗读的**仪式剧本（Ceremony Script）**与公开审计日志执行：

- **受托社群代表（Trusted Community Representatives，简称 `TCR`）：** 来自全球网络社群的志愿者代表，分别保管实体智能卡与保险箱钥匙。每次至少需要三位 TCR 同时到场刷卡，才能唤醒金库设备。
- **硬件安全模块（Hardware Security Module，简称 `HSM`）：** 具备防拆机自毁能力的专用密码保险箱。私钥直接在 `HSM` 内部诞生，永远不会以明文形式离开设备；只要有人企图撬开外壳，`HSM` 就会立刻抹除内存。
- **`KSK-2024`（`#38696`）的关键里程碑：**
  - **第 53-2 次仪式（2024 年 4 月 26 日）：** 在 HSM 金库内正式生成 `KSK-2024`（`#38696`）。
  - **第 54 次仪式（2024 年 7 月 17 日）：** 将 `KSK-2024` 正式导入并完成作业环境验证。
  - **2026 年 10 月 11 日（轮替生效日）：** `KSK-2024`（`#38696`）正式接替 `KSK-2017`（`#20326`），成为签署根区数据的现役主钥！
  - **第 63 次仪式（2026 年 11 月 12 日）：** 10 月轮替后的第一场例行仪式，确认全球网络在 `#38696` 运作下平顺无碍。

---

## 6. 横跨十七年的接力赛：`KSK-2010` → `KSK-2017` → `KSK-2024` → `KSK-2027`

更换根密钥刻意设计得非常缓慢、透明且可预期。截至 **2026 年 12 月 17 日**，网络根区已经历两次历史性轮替，并已排定下一代主钥的诞生日期：

<figure class="mfig-frame"><img src="/images/dnssec-root-key-ksk-rollover/fig02-ksk-rollover-timeline-2010-2027.svg" alt="横跨 2010 至 2027 年的单色时间轴图表，标示 KSK-2010（#19036）于 2019 年退役、KSK-2017（#20326）现役期与 2027 年撤销移除时程、KSK-2024（#38696）于 2026 年 10 月 11 日完成轮替，以及 KSK-2027 预计于 2027 年 4 月 30 日生成" width="960" height="480" loading="lazy" /><figcaption>FIG 04 // DNS 根区 KSK 十七年生命周期：KSK-2010（#19036）于 2019 年功成身退，KSK-2024（#38696）于 2026 年 10 月 11 日接棒，而 KSK-2017（#20326）将于 2027 年 1 月 11 日进入撤销阶段。</figcaption></figure>

| 密钥代号 | 密钥标签（Key Tag） | 当前状态（截至 2026 年 12 月 17 日） | 关键生命周期日期 |
| :--- | :--- | :--- | :--- |
| **KSK-2010** | `#19036` | **已退役（Retired）** | 2010 年生成 · 2018 年 10 月 11 日被接替 · **2019 年 1 月 11 日**正式撤销并退役 |
| **KSK-2017** | `#20326` | **后置发布期（Post-Publication）**（仍列于名单但不再担任主签署者） | 2016 年生成 · 2018 年 10 月 11 日 – 2026 年 10 月 11 日现役 · 预定 **2027 年 1 月 11 日**标记撤销 · **2027 年 3 月 22 日**移除 |
| **KSK-2024** | `#38696` | **现役主签署密钥（Active Root Signer）** | **2024 年 4 月 26 日**生成（第 53-2 次仪式） · **2024 年 7 月 17 日**导入（第 54 次仪式） · **2026 年 10 月 11 日正式轮替生效** |
| **KSK-2027** | *待定* | **规划中（Planned）** | 预定 **2027 年 4 月 30 日**生成 |

---

## 7. 换锁不锁死全世界的秘密：`RFC 5011` 自动安全换锁规则

如果 IANA 某天半夜突然把旧钥匙拔掉、换上新钥匙，全世界只认得旧钥匙的解析器会瞬间把所有网站当成伪造而全面断线。为了避免这种灾难，解析器遵循 **`RFC 5011`** 这套自动化的“**先观察、再信任、最后明确告别**”换锁规则：

<figure class="mfig-frame"><img src="/images/dnssec-root-key-ksk-rollover/fig03-rfc5011-auto-update-rules.svg" alt="单色状态流程图，说明 RFC 5011 自动信任锚更新规则：KSK-2024（#38696）须经过 30 天 Add Hold-Down 观察期、双密钥重叠过渡，以及 KSK-2017（#20326）必须出现明确 REVOKE 旗标才会退役" width="960" height="480" loading="lazy" /><figcaption>FIG 05 // RFC 5011 安全换锁原则：新钥匙必须在公开视野中连续出现满 30 天（Add Hold-Down）才能被信任；旧钥匙则必须看到明确的 REVOKE 注销标记才会被删除。</figcaption></figure>

1. **预先亮相与 30 天观察期（`Add Hold-Down`）：** 在 `KSK-2024`（`#38696`）真正开始签名前，它就已经先和 `KSK-2017`（`#20326`）并列公开，并由 `KSK-2017` 替它背书。遵循 `RFC 5011` 的解析器看到新面孔后，会启动一个 **30 天倒数计时器**：只有当这颗新钥匙连续 30 天都稳定出现在名单上、而且签名无误，解析器才会把 `#38696` 正式收进信任清单。（这样一来，短暂的网络劫持攻击就无法偷渡假钥匙。）
2. **双钥并存与无痛切换（2026 年 10 月 11 日）：** 当全球解析器都同时信任 `#20326` 与 `#38696` 之后，IANA 才把签署重任交给 `#38696`。因为大家早就认识新钥匙了，普通用户完全感觉不到切换发生。
3. **明确注销才退役（`REVOKE` 旗标）：** 解析器绝不会因为旧钥匙某天突然不见就立刻删除它——那可能只是暂时的网络故障。IANA 必须在旧钥匙 `#20326` 上打开 **`REVOKE`（注销）** 标记（预定 **2027 年 1 月 11 日**）并由它自己签名宣告退休，解析器才会安全移除它，最后于 **2027 年 3 月 22 日**从根区名单中下架。

---

## 8. 幕后协奏曲：一次看懂所有相关协议与标准

这场全球换锁背后，共有七份互联网官方技术标准（称为 **征求意见稿 `RFC`**，Request for Comments）与安全报告共同协作。以下用白话整理每一份标准扮演的角色：

| 标准编号 | 生活化别名 | 实际负责的工作 |
| :--- | :--- | :--- |
| **`RFC 5011`** | **30 天安全换锁规则** | 规定解析器看到新主钥必须先观察 30 天（`Add Hold-Down`）才能信任，看到旧主钥明确挂上 `REVOKE` 旗标才能删除。 |
| **`RFC 9718`** *(2025 年 1 月取代 `RFC 7958`)* | **出生证明与加密火漆信封** | 定义 IANA 如何把根信任锚封装成 `root-anchors.xml` 并附上 S/MIME 签名档 `root-anchors.p7s`，让操作系统与软件安全下载。 |
| **`RFC 7583`** | **换钥码表与时间计算书** | 精算每一个重叠阶段至少要等多久，把世界各地路由器里的缓存存活时间（**Time-to-Live，`TTL`**）都算进去，确保没有任何设备卡在过期数据。 |
| **`RFC 8145`** | **就绪点名信号（Trust Anchor Signaling）** | 让解析器匿名回报自己目前信任哪几个密钥编号（例如 `20326` 或 `38696`），协助 ICANN 在正式切换前掌握全球准备进度。 |
| **`RFC 8509`** | **换锁自我测试探针（Root KSK Sentinel）** | 让网管人员发送一笔无害的测试查询（`root-key-sentinel-is-ta-<keytag>`），就能立刻确认公司或家里的解析器有没有成功学会新钥匙。 |
| **`RFC 6781`** | **DNSSEC 运维实战手册** | 给一般网站与域名管理员的操作指南，说明密钥长度、签名有效期、紧急换钥流程与常见避坑守则。 |
| **`SAC-063` / `SAC-073` / `RSSAC-028`** | **数据包体积与稳定性体检报告** | ICANN 辖下安全委员会（`SSAC`）与根服务器咨询委员会（`RSSAC`）的评估报告，确认双 KSK 并存期间的 `DNS` 响应数据包不会过大，让老旧网络设备也能顺利传递。 |

---

## 9. 自己动手看：10 秒钟查出 2026 年现役根密钥

如果你的 macOS 或 Linux 终端装有标准的 `dig` 域名查询工具，现在就可以亲自向全球根服务器查询 **2026 年 12 月 17 日**当下正在运作的公开密钥（`DNSKEY` 记录）：

```bash
dig . DNSKEY +dnssec +multi
```

画面会列出根区的三把钥匙（以及证明它们真实无误的 **`RRSIG`** 资源记录数字签名）。用白话来读其实非常简单：

- **`257`（金库主印章 / `KSK`）：** 数字 `257` 代表这是一把**密钥签署密钥**。今天你会同时看到**两把** `257` 钥匙并列：**`38696`**（也就是正在签署根区的 **`KSK-2024`**）以及 **`20326`**（正在等待 2027 年 1 月注销的 **`KSK-2017`**）。
- **`256`（柜台日常印章 / `ZSK`）：** 数字 `256` 代表**区域签署密钥**——目前是 **`8763`**（`2026Q4 ZSK`），负责签署日常查询并每季轮替。
- **`8`（`Algorithm 8`）：** 代表这三把钥匙都采用 **`RSA-2048` 搭配 `SHA-256`**。

这短短几行谁都能验证的输出，背后是数十年严谨工程的结晶：全球公共电话簿在高速运转中完成了主锁更换，全程公开直播受托人见证，也让数十亿台设备在毫无察觉间继续安全连线。

<p class="mfig-source-note"><strong>权威原始参考链接：</strong> <a href="https://www.iana.org/dnssec" target="_blank" rel="noopener noreferrer">IANA DNSSEC Root Management</a> · <a href="https://www.iana.org/dnssec/files" target="_blank" rel="noopener noreferrer">IANA DNSSEC Files</a> · <a href="https://data.iana.org/root-anchors/" target="_blank" rel="noopener noreferrer">IANA Root Anchors</a> · <a href="https://data.iana.org/root-anchors/root-anchors.xml" target="_blank" rel="noopener noreferrer">root-anchors.xml</a> · <a href="https://www.iana.org/dnssec/ceremonies" target="_blank" rel="noopener noreferrer">IANA Key Signing Ceremonies</a> · <a href="https://www.iana.org/dnssec/tcrs" target="_blank" rel="noopener noreferrer">IANA Trusted Community Representatives</a> · <a href="https://www.rfc-editor.org/info/rfc5011" target="_blank" rel="noopener noreferrer">RFC 5011</a> · <a href="https://www.rfc-editor.org/info/rfc9718" target="_blank" rel="noopener noreferrer">RFC 9718</a> · <a href="https://www.rfc-editor.org/info/rfc7958" target="_blank" rel="noopener noreferrer">RFC 7958</a> · <a href="https://www.rfc-editor.org/info/rfc7583" target="_blank" rel="noopener noreferrer">RFC 7583</a> · <a href="https://www.rfc-editor.org/info/rfc8145" target="_blank" rel="noopener noreferrer">RFC 8145</a> · <a href="https://www.rfc-editor.org/info/rfc8509" target="_blank" rel="noopener noreferrer">RFC 8509</a> · <a href="https://www.rfc-editor.org/info/rfc6781" target="_blank" rel="noopener noreferrer">RFC 6781</a> · <a href="https://itp.cdn.icann.org/en/files/security-and-stability-advisory-committee-ssac-reports/sac-063-en.pdf" target="_blank" rel="noopener noreferrer">SSAC SAC-063</a> · <a href="https://itp.cdn.icann.org/en/files/security-and-stability-advisory-committee-ssac-reports/sac-073-en.pdf" target="_blank" rel="noopener noreferrer">SSAC SAC-073</a> · <a href="https://itp.cdn.icann.org/en/files/root-server-system-advisory-committee-rssac-publications/rssac-028-03aug17-en.pdf" target="_blank" rel="noopener noreferrer">RSSAC-028</a></p>
