---
title: '白话看懂 NIST IR 8547：2030 弃用、2035 禁用与后量子密码学迁移指南'
description: '深入浅出拆解 2026 年 10 月 27 日定案的 NIST IR 8547：哪些 RSA、ECDSA、EdDSA 算法受影响、为何正式版取消 >=128-bit 缓冲豁免，以及 FIPS 203 / 204 / 205 如何接棒。'
pubDate: 2026-12-05T01:05:47+01:00
category: 'Security'
cardImage: ./cover.webp
tags: ['信息安全', '密码学', 'PQC', 'NIST', '技术标准']
keywords: ["NIST IR 8547", "后量子密码学", "PQC 迁移", "FIPS 203 ML-KEM", "FIPS 204 ML-DSA", "RSA ECC 2030 弃用", "信息安全架构师", "密码学工程", "企业合规标准", "AI 安全防护"]
readTime: '10 分钟阅读'
---

2026 年 10 月 27 日，美国国家标准与技术研究院（NIST）正式定案并发布了 **NIST IR 8547**（*Transition to Post-Quantum Cryptography Standards*）。这份 34 页的指南相当于一份“密码学淘汰与换代时刻表”：它明确告诉所有系统架构师、安全团队与软硬件厂商，现有的 RSA、ECDSA、EdDSA 和 Diffie-Hellman（DH/ECDH）等公钥算法将在 **2030 年后被弃用（Deprecated）**、**2035 年后被正式禁用（Disallowed）**，并划定了如何迁移到 FIPS 203、FIPS 204 与 FIPS 205 等后量子密码（PQC）标准。

<p class="mfig-source-note"><strong>原始来源：</strong>本文内容依据 NIST 于 2026 年 10 月 27 日发布的官方定案文件 <a href="https://csrc.nist.gov/pubs/ir/8547/final" target="_blank" rel="noopener noreferrer">Transition to Post-Quantum Cryptography Standards</a>（<a href="https://nvlpubs.nist.gov/nistpubs/ir/2026/NIST.IR.8547.pdf" target="_blank" rel="noopener noreferrer">Official PDF</a> · <a href="https://doi.org/10.6028/NIST.IR.8547" target="_blank" rel="noopener noreferrer">DOI 10.6028/NIST.IR.8547</a>）整理编写。</p>

很多工程师看到“后量子密码”会觉得那是十年后的事，但 NIST IR 8547 传达的核心信号恰恰相反：**迁移窗口已经锁死，而且正式版比 2024 年草案更加严格**。下面用最通俗的语言，把这份标准的核心逻辑、时间线变化与替代方案一次讲透。

<figure class="mfig-frame">
<img src="/images/nist-ir-8547/fig01-nist-ir-8547-cover.avif" alt="NIST IR 8547 正式定案版封面，标注发布日期 2026 年 10 月与 DOI 10.6028/NIST.IR.8547" loading="lazy" decoding="async" />
<figcaption>图 1：2026 年 10 月正式发布的 NIST IR 8547 封面页（来源：<code>NIST.IR.8547.pdf</code> 第 2 页）。</figcaption>
</figure>

## 1. 为什么要换算法？Shor 算法与“先窃取、后解密”

现代互联网的安全基石分为两大类：一类负责**协商密钥和验证身份**（公钥密码，如 RSA、ECDSA、EdDSA、ECDH），另一类负责**大批量数据加密和摘要校验**（对称密码与哈希函数，如 AES、SHA-256）。

量子计算机真正威胁的，是第一类**公钥密码**：

- **Shor 算法（秀尔算法）的降维打击**：传统计算机要破解 RSA 的大整数分解或椭圆曲线（ECDSA/EdDSA/ECDH）的离散对数问题，需要天文数字级的时间；但具备足够容错能力的量子计算机运行 Shor 算法，可以在多项式时间内直接推导出私钥。这意味着所有基于分解或离散对数的数字签名和密钥交换都会失效。
- **“先窃取、后解密（Harvest Now, Decrypt Later）”**：就算今天还没有能破解 RSA-2048 的实用量子计算机，攻击者也可以**现在就把你加密的网络流量或敏感数据存下来**，等未来量子计算机成熟后再统一解密。只要你的数据在 2030–2035 年之后依然需要保密，今天的通信就已经暴露在风险之中。

### 为什么 AES 和 SHA-256 不受这波淘汰影响？

好消息是，**对称加密和哈希函数并不需要因为 PQC 而推倒重来**（NIST IR 8547 第 2.1.3 节与第 4.1.3 节）。针对对称密钥搜索的量子加速算法主要是 Grover 算法，它最多只能把穷举搜索的复杂度开平方（例如把 128-bit 安全强度折半成 64-bit 量子步数，但仍受限于串行计算与纠错开销）。因此：

- **分组密码（Table 6）**：`AES-128`（Category 1）、`AES-192`（Category 3）、`AES-256`（Category 5）均继续保留。
- **轻量级认证加密 AEAD（Table 7）**：`Ascon-AEAD128`（`SP 800-232`，Category 1）同样安全可用。
- **哈希函数与 XOF（Table 8）**：`SHA-256`、`SHA-384`、`SHA-512`、`SHA-3` 系列、`SHAKE128/256` 以及 `Ascon-Hash256` / `Ascon-XOF128` 等都无需替换；真正按 `SP 800-131A` 在 2030 年后禁用的，只是早就过时的 `112-bit` 对称算法和 `SHA-1`。

<figure class="mfig-frame">
<img src="/images/nist-ir-8547/pqc-transition-map.svg" alt="NIST IR 8547 后量子迁移全景图：量子脆弱公钥算法在 2030 弃用、2035 禁用，由 FIPS 203/204/205 接棒，而 >=128-bit 对称加密与哈希继续保留" loading="lazy" decoding="async" />
<figcaption>图 2：NIST IR 8547 迁移全景图。公钥签名与密钥建立算法将在 2030 年后弃用、2035 年后禁用，由 FIPS 203 / 204 / 205 接替；≥128-bit 对称算法与哈希函数则继续沿用。</figcaption>
</figure>

## 2. 先看懂 SP 800-131A 的四种“合规状态”

要看懂 NIST 的时间表，必须先分清 `SP 800-131A` 定义的四种状态（NIST IR 8547 第 4.1 节）：

1. **Acceptable（可接受）**：符合现行 FIPS 或 SP 标准，可以放心在新老系统中使用。
2. **Deprecated（弃用）**：仍允许使用，但已存在已知安全风险；**数据所有者必须主动评估风险**，再决定是否继续使用。新系统一般不应再采用。
3. **Disallowed（禁用）**：不再允许用于指定用途，合规系统必须彻底下线该算法。
4. **Legacy use（仅限旧数据用途）**：禁止用来生成新密文或新签名，**只能用于处理历史遗留数据**——例如解密过去存下来的旧文件，或验证以前签发的旧签名。

## 3. 2024 草案 vs 2026 正式定案版：取消“高强度缓冲豁免”

这是读懂 NIST IR 8547 正式版最关键的一点。在 **2024 年 11 月 12 日**发布的初版公开草案（IPD，现已撤回）中，NIST 曾给“高密钥长度”留过一条缓冲通道：

- **2024 年 11 月草案（IPD）**：只有 `112-bit` 经典强度的算法（例如 `RSA-2048`）才会在 2030 年后被标为 *Deprecated*；而 `≥ 128-bit` 的算法（例如 `EdDSA`、`ECDSA P-256+`、`RSA-3072+`）在 2030 年后依然是 *Acceptable*，直到 2035 年后才直接 *Disallowed*。
- **2026 年 10 月 27 日正式定案版（Final）**：**NIST 取消了 ≥128-bit 的 2030 年缓冲豁免**。在量子计算机的 Shor 算法面前，把 RSA 从 2048 位升到 3072 位、或者换用 Ed25519，并不能阻止它被攻破。因此正式版的表 2 与表 4 统一规定：**所有量子脆弱公钥算法（≥ 112 bits，含 EdDSA ≥ 128 bits），全部在 2030 年后 Deprecated（弃用），2035 年后 Disallowed（禁用）**。

<figure class="mfig-frame">
<img src="/images/nist-ir-8547/fig02-nist-ir-8547-timeline-table.avif" alt="NIST IR 8547 第 22 页官方表格 Table 1 后量子安全等级与 Table 2 量子脆弱数字签名算法淘汰时间表" loading="lazy" decoding="async" />
<figcaption>图 3：NIST IR 8547 官方原文 Table 1（后量子安全等级 1–5 级）与 Table 2（ECDSA、EdDSA、RSA 数字签名统一于 2030 年后弃用、2035 年后禁用）（来源：<code>NIST.IR.8547.pdf</code> 第 22 页）。</figcaption>
</figure>

除此之外，2026 正式版相比 2024 草案还新增了三项重要变化：

1. **纳入美国联邦加速死线**：正式写入 `EO 14412`（2026 年 6 月 22 日）与 `OMB M-26-15`（2026 年 6 月 24 日），要求联邦高敏感系统提前收口。
2. **补充新兴标准与备选方案**：在表格中新增了第 4 轮入选的备选 KEM 算法 **HQC**（`NIST IR 8545`）、轻量级标准 **Ascon**（`SP 800-232`，独立成为新的 Table 7），以及密钥组合器指南 **`SP 800-227`**。
3. **与 `SP 800-57pt1r5` 协调平滑过渡**：原本 `SP 800-57` 预计在 2031 年 1 月 1 日直接禁用 112-bit 公钥方案，如今改为统一在 2030 年后先“弃用”、2035 年后再“禁用”，给产业界留出统一的 PQC 替换节奏。

### 联邦高敏系统的加速死线：不是所有系统都能拖到 2035

虽然国家安全备忘录 **NSM-10**（2022 年 5 月）设定的联邦全面迁移总目标是 **2035 年**，但 **2026 年 6 月**发布的 **EO 14412** 与 **OMB M-26-15** 明确要求优先保护高风险资产，时间点大幅提前：

- **2030 年 1 月 2 日前**：所有联邦机构必须完成 **TLS 1.3** 支持（依据 `EO 14306` 与 `OMB M-26-15`）。
- **2030 年 12 月 31 日前**：联邦**高价值资产（High Value Assets）**与**高冲击系统（High Impact Systems）**必须完成**密钥建立（Key Establishment）**的抗量子迁移（直接针对“先窃取、后解密”）。
- **2031 年 12 月 31 日前**：上述高价值资产与高冲击系统必须完成**数字签名（Digital Signatures）**的抗量子迁移。

换句话说，对于高敏感基础设施，“2030–2035 缓冲期”并不适用——**2030 年底就是硬死线**。

## 4. 三大主力 FIPS 替代标准与备援梯队

量子脆弱算法下线后，谁来接棒？NIST IR 8547 给出了清晰的“主力 + 备援”矩阵：

<figure class="mfig-frame">
<img src="/images/nist-ir-8547/fig03-fips-pqc-standards.avif" alt="NIST IR 8547 第 23 页官方表格 Table 3 后量子数字签名算法清单，包含 ML-DSA、SLH-DSA、LMS/HSS 与 XMSS" loading="lazy" decoding="async" />
<figcaption>图 4：NIST IR 8547 官方原文 Table 3，列出获准接棒的后量子数字签名标准：FIPS 204（ML-DSA）、FIPS 205（SLH-DSA）与 SP 800-208（LMS/HSS、XMSS）（来源：<code>NIST.IR.8547.pdf</code> 第 23 页）。</figcaption>
</figure>

### 密钥建立（替换 DH / ECDH / RSA 密钥传输）

- **主力标准：`ML-KEM`（FIPS 203，原名 CRYSTALS-Kyber）**
  - 基于模格（Module-Lattice）难题，分为 `ML-KEM-512`（Cat 1，128-bit）、`ML-KEM-768`（Cat 3，192-bit）与 `ML-KEM-1024`（Cat 5，256-bit）。
  - **NIST 明确推荐 `ML-KEM-768` 作为默认参数集**，在安全性、密文大小与握手性能之间取得最佳平衡。
- **混合模式（Hybrid / Composite）与 FIPS 140 验证规则**
  - 在过渡期，许多协议会把经典算法与 PQC 捆绑使用，例如 OpenSSH 默认启用的 `mlkem768x25519-sha256`（把 X25519 与 ML-KEM-768 结合）。
  - NIST 指出混合方案虽然能做短期“双保险”，但会增加复杂度与开销，通常是过渡手段。根据新规则，只要组合方案中**至少有一个组件是获批算法**（例如包含符合 FIPS 203 的 ML-KEM），即使里面的经典组件未来被禁用，整个组合仍可通过 **FIPS 140 验证**。密钥组合器的具体规范见 **`SP 800-227`**（*Recommendations for Key-Encapsulation Mechanisms*）。
- **未来备援：`HQC`（NIST IR 8545）**
  - 为了避免“把所有鸡蛋都放在格密码一个篮子里”，NIST 在 2025 年第 4 轮评估中选定了基于编码理论（Code-based）的 **HQC** 作为 `ML-KEM` 的备援标准，目前正在制定对应的 `HQC-KEM` FIPS 标准。

### 数字签名（替换 RSA / ECDSA / EdDSA）

- **主力标准：`ML-DSA`（FIPS 204，原名 CRYSTALS-Dilithium）**
  - 同样基于模格难题，是绝大多数通用签名场景的首选，包含三个安全级别：`ML-DSA-44`（Cat 2，若随机数生成器 RBG 低于 192-bit 则降至 Cat 1）、`ML-DSA-65`（Cat 3，192-bit）与 `ML-DSA-87`（Cat 5，256-bit）。
- **无状态备援：`SLH-DSA`（FIPS 205，原名 SPHINCS+）**
  - 完全基于哈希函数构造（不依赖格数学假设），提供 `128s/f`（Cat 1）、`192s/f`（Cat 3）、`256s/f`（Cat 5）等参数组（`s` 代表签名更小、`f` 代表签名更快）。虽然签名体积比 `ML-DSA` 大，但数学基础极其保守，适合作为高安全根证书或长期备援。
- **有状态专用：`LMS / HSS` 与 `XMSS / XMSS^MT`（SP 800-208）**
  - 属于**有状态**哈希签名（Cat 3 / Cat 5）。因为每次签名都必须严格更新并绝不能重复使用状态计数器，**不适合通用网络协议**，但非常适合受控环境下的**固件签名（Firmware Signing）与软件发布签名**。
- **研发中的紧凑签名：`FALCON`（FN-DSA）**
  - 对于公钥与签名体积极其敏感的场景，NIST 正在推进基于 `FALCON` 的 **FN-DSA** FIPS 标准，并通过 `NIST IR 8528` 继续评估更多非格类数字签名方案。

## 5. 交互式速查器：算法状态、2024 vs 2026 差异与迁移决策树

你可以直接使用下方的交互式工具，按算法名称查询它在 **2024 草案** 与 **2026 正式定案版** 中的状态变化、对应的 FIPS 替代方案，以及不同系统类型的合规时间线：

<div id="pqc8547-demo" data-lang="zh-hans"></div>
<script type="module" src="/js/nist-ir-8547-demo.js"></script>

## 6. 工程团队现在该做什么？

面对 2030 年底（联邦高敏系统）与 2030–2035 年（通用合规窗口）的路线图，工程团队没必要等到 2029 年才动手，建议按以下三步推进：

1. **盘点密码清单（CBOM）**：梳理全栈哪里用到了 RSA、ECDSA、EdDSA、ECDH，尤其找出“长生命周期数据”（需要保密超过 2030 年的归档、密钥备份、硬件根证书）。
2. **优先升级密钥交换与 TLS 1.3**：先开启 TLS 1.3 并启用混合密钥交换（如 `X25519MLKEM768`），立刻阻断“先窃取、后解密”风险；OpenSSH 等基础设施也可同步升级到支持 `mlkem768x25519-sha256` 的版本。
3. **规划签名与证书体系的平滑切换**：签名对“先窃取、后解密”没有即时暴露风险，但涉及 CA 根证书、代码签名与设备固件更新周期长的问题，应提前验证 `ML-DSA`（`FIPS 204`）与 `SLH-DSA`（`FIPS 205`）在证书链体积和验签耗时上的兼容度。

<p class="mfig-source-note"><strong>权威官方参考链接汇总：</strong>
<a href="https://csrc.nist.gov/pubs/ir/8547/final" target="_blank" rel="noopener noreferrer">NIST IR 8547 (Final, Oct 27, 2026)</a> ·
<a href="https://nvlpubs.nist.gov/nistpubs/ir/2026/NIST.IR.8547.pdf" target="_blank" rel="noopener noreferrer">NIST.IR.8547.pdf</a> ·
<a href="https://www.nist.gov/news-events/news/2026/10/nist-report-provides-guidelines-transition-post-quantum-cryptography" target="_blank" rel="noopener noreferrer">NIST Official News Release</a> ·
<a href="https://csrc.nist.gov/pubs/ir/8547/ipd" target="_blank" rel="noopener noreferrer">NIST IR 8547 (2024 IPD, Withdrawn)</a> ·
<a href="https://csrc.nist.gov/pubs/fips/203/final" target="_blank" rel="noopener noreferrer">FIPS 203 (ML-KEM)</a> ·
<a href="https://csrc.nist.gov/pubs/fips/204/final" target="_blank" rel="noopener noreferrer">FIPS 204 (ML-DSA)</a> ·
<a href="https://csrc.nist.gov/pubs/fips/205/final" target="_blank" rel="noopener noreferrer">FIPS 205 (SLH-DSA)</a>
</p>
