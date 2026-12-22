---
title: "邮件是如何附图与加 HTML 的？Content-ID (cid:) 内嵌图片 RFC 标准全解析"
description: "解析电子邮件如何从纯文本演进，并整理 MIME、Base64 与 Content-ID (cid:) 内嵌图片的 7 份核心 RFC 标准与实务兼容性。"
pubDate: 2026-12-22T16:04:00+01:00
category: "Backend Engineering"
featured: false
author: "Alex Trinity"
readTime: "9 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "单色编辑风封面图，呈现多层嵌套 MIME 容器如何通过 Content-ID cid 协议将 HTML 邮件正文与内嵌 PNG 图片关联在一起"
tags: ["Email", "MIME", "RFC", "后端工程", "网络协议", "HTML Email", "SMTP", "Base64"]
keywords: ["Content-ID", "cid 网址协议", "邮件内嵌图片", "MIME multipart related", "RFC 5322", "RFC 2045", "RFC 2046", "RFC 2183", "RFC 2387", "RFC 2392", "RFC 2557", "MHTML", "Content-Disposition inline", "Base64 邮件体积", "CRLF 76 字符换行", "msg-id 尖括号", "Gmail 102KB 截断", "Outlook OWA CID", "multipart mixed alternative", "HTML 邮件原理"]
---

# 邮件是如何附图与加 HTML 的？Content-ID (`cid:`) 内嵌图片 RFC 标准全解析

如果你曾经查看过电子邮件的原始源码，见过类似 `<img src="cid:6583CF49B56F42FEA6A4A118F46F96FB@example.com">` 的写法，你看到的其实是一套跨越数十年的精巧标准设计。**电子邮件最初是为了只传输 7 位 ASCII 纯文本而设计的**，当年根本没有 HTML 排版、UTF-8 多语种字符、PNG 图片或 PDF 附件的概念。

要回答“邮件是如何附图与加 HTML 的？”，最简单的一句话是靠 **MIME**（多用途互联网邮件扩展）：它把一封原本扁平的纯文本邮件，拆成**一层包一层的容器**，用分隔字符串 `boundary` 切开不同区块——一块放 HTML 正文、一块放转成 **Base64** 文本的图片、在图片区块贴上全球唯一的 **`Content-ID`** 标签，再让 HTML 用 **`cid:`** 网址指过去。背后共有 **7 份核心 IETF RFC 标准**定义了这整套契约。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCE</span> <a href="https://www.rfc-editor.org/info/rfc5322/" target="_blank" rel="noopener noreferrer">RFC 5322 — Internet Message Format</a> · <a href="https://www.rfc-editor.org/info/rfc2045/" target="_blank" rel="noopener noreferrer">RFC 2045 — Multipurpose Internet Mail Extensions (MIME) Part One: Format of Internet Message Bodies</a> · <a href="https://www.rfc-editor.org/info/rfc2046/" target="_blank" rel="noopener noreferrer">RFC 2046 — Multipurpose Internet Mail Extensions (MIME) Part Two: Media Types</a> · <a href="https://www.rfc-editor.org/info/rfc2183/" target="_blank" rel="noopener noreferrer">RFC 2183 — Communicating Presentation Information in Internet Messages: The Content-Disposition Header Field</a> · <a href="https://www.rfc-editor.org/info/rfc2387/" target="_blank" rel="noopener noreferrer">RFC 2387 — The MIME Multipart/Related Content-type</a> · <a href="https://www.rfc-editor.org/info/rfc2392/" target="_blank" rel="noopener noreferrer">RFC 2392 — Content-ID and Message-ID Uniform Resource Locators</a> · <a href="https://www.rfc-editor.org/info/rfc2557/" target="_blank" rel="noopener noreferrer">RFC 2557 — MIME Encapsulation of Aggregate Documents, such as HTML (MHTML)</a> — 以上原文链接均于 2026 年 12 月 22 日验证 HTTP 200。</p>

---

## 1. 最白话的答案：从 7 位纯文本到嵌套 MIME 容器

早期的邮件服务器与传输系统继承了非常严格的历史限制：

- **只能传 7 位 ASCII 字符：** 高于 `0x7F` 的字节在旧式网关中可能遭到截断、损毁或直接退信。
- **单行长度限制：** 依据 **RFC 5322 §2.1.1**，每行长度 MUST **≤ 998 字符**、SHOULD **≤ 78 字符**（不含 `CRLF`），对应 **RFC 5321** SMTP（简单邮件传输协议）含 `CRLF` 的 1000 字节上限。
- **只有单一扁平正文：** 系统无法区分“这段是 HTML、那张图要显示在信件里、这个 PDF 才是让收件人下载的附件”。

**MIME** 在不破坏旧式纯文本转发节点的前提下，一次解决了这三个问题：通过 `boundary` 将同一封信切成多个标记清晰的区块，用 `Content-Type` 声明类型，用 **Base64** 把二进制图片转成安全的纯文本，并让 HTML 通过 `cid:` 直接指向隔壁区块的图片。

<figure class="mfig"><img src="/images/email-mime-cid-rfc/fig01-mime-container-tree.zh-hans.svg" alt="单色架构图展示标准嵌套 MIME 容器树：multipart/mixed 包裹 multipart/related、multipart/alternative、text/plain、text/html、内嵌 PNG 图片与 PDF 附件" width="960" height="460" loading="eager" /><figcaption>图 01 // 标准 MIME 嵌套容器结构：外层 <code>multipart/mixed</code> 承载独立下载附件，内层 <code>multipart/related</code> 把 HTML 正文（含纯文本备选）与所有 <code>cid:</code> 内嵌图片绑定在一起。</figcaption></figure>

---

## 2. 支撑 `cid:` 内嵌图片的 7 份核心 IETF RFC

一封带有 `cid:` 内嵌图片的邮件中，每一条标头、分隔线、尖括号与网址规则，都分别对应到 1996 至 2008 年间发布的 7 份 Standards Track RFC：

| # | RFC | 原文标题 | 发布日期 | 作者／编辑 | 状态（取代／更新） | 与 `cid:` 相关的核心章节 |
| :---: | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | [RFC 5322](https://www.rfc-editor.org/info/rfc5322/) | *Internet Message Format* | 2008/10 | P. Resnick, Ed. (Qualcomm Incorporated) | 取代 RFC 2822；更新 RFC 4021；被 RFC 6854 更新 | **§2.1.1** 行长限制（≤ 998 MUST、≤ 78 SHOULD）；**§3.6.4** `msg-id`（`<id-left@id-right>`） |
| 2 | [RFC 2045](https://www.rfc-editor.org/info/rfc2045/) | *Multipurpose Internet Mail Extensions (MIME) Part One: Format of Internet Message Bodies* | 1996/11 | N. Freed (Innosoft), N. Borenstein (First Virtual) | 取代 RFC 1521、1522、1590；被 RFC 2184、2231、5335、6532 更新 | **§2.1** CRLF；**§4** `MIME-Version`；**§5** `Content-Type`；**§6.7** Quoted-Printable；**§6.8** Base64（≤ 76 字符／行）；**§7** `Content-ID` |
| 3 | [RFC 2046](https://www.rfc-editor.org/info/rfc2046/) | *Multipurpose Internet Mail Extensions (MIME) Part Two: Media Types* | 1996/11 | N. Freed (Innosoft), N. Borenstein (First Virtual) | 取代 RFC 1521、1522、1590；被 RFC 2646、3798、5147、6657 等更新 | **§4.1** `text/*` 与 `charset`；**§4.2** `image/*`；**§5.1.1** `boundary` 语法；**§5.1.2** 嵌套；**§5.1.3** `mixed`；**§5.1.4** `alternative` |
| 4 | [RFC 2183](https://www.rfc-editor.org/info/rfc2183/) | *Communicating Presentation Information in Internet Messages: The Content-Disposition Header Field* | 1997/08 | R. Troost (New Century Systems), S. Dorner (QUALCOMM), K. Moore, Ed. (Univ. of Tennessee) | 信息页标注 **Obsoletes: RFC 1806**（原始正文标头印为 `Updates: 1806`）；被 RFC 2184、2231 更新 | **§2.1** `inline`；**§2.2** `attachment`；**§2.3** `filename`；**§2.9** 呈现方式与 `multipart` |
| 5 | [RFC 2387](https://www.rfc-editor.org/info/rfc2387/) | *The MIME Multipart/Related Content-type* | 1998/08 | E. Levinson | 取代 RFC 2112 | **§3.1** `type` 参数（必填）；**§3.2** `start` 参数；**§3.3** `start-info`；**§4** 不支持时的 `Content-Disposition` 备选 |
| 6 | [RFC 2392](https://www.rfc-editor.org/info/rfc2392/) | *Content-ID and Message-ID Uniform Resource Locators* | 1998/08 | E. Levinson | 取代 RFC 2111 | **§2** `mid:` 与 `cid:` 网址协议（移除 `<>`、`%hh` 百分号编码） |
| 7 | [RFC 2557](https://www.rfc-editor.org/info/rfc2557/) | *MIME Encapsulation of Aggregate Documents, such as HTML (MHTML)* | 1999/03 | J. Palme (Stockholm Univ./KTH), A. Hopmann (Microsoft), N. Shelness (Lotus) | 取代 RFC 2110 | **§4.2** `Content-Location`；**§4.4** URI 编码；**§7** `multipart/related`；**§8.2–8.3** URI 解析；**§9.5** `cid:` 示例；**§9.6** 嵌套引用规则 |

> **RFC 2183 的历史小细节：** 如果你同时对照 RFC Editor 信息页与原始纯文本文档，会发现 `rfc-editor.org/info/rfc2183/` 标记为 **`Obsoletes: RFC 1806`**，但 1997 年 8 月发布的 RFC 2183 原始文件头印的是 **`Updates: 1806`**。实务上，RFC 2183 就是 `Content-Disposition: inline` 与 `attachment` 的现行权威标准。

---

## 3. 逐行注释的原始邮件数据包示例

以下是一封最小且合法的 `multipart/related` 邮件示例，演示 HTML 如何内嵌一张 PNG 图片，并在右侧标注每一行对应的 RFC 依据：

```text
MIME-Version: 1.0                                      # RFC 2045 §4
Content-Type: multipart/related;                       # RFC 2387 §3
  type="text/html";                                    # RFC 2387 §3.1（必填根文档类型）
  boundary="rel_boundary"                              # RFC 2046 §5.1.1（1–70 字符）

--rel_boundary                                         # RFC 2046 §5.1.1（区块开始分隔线）
Content-Type: text/html; charset="utf-8"               # RFC 2046 §4.1（文本媒体类型）
Content-Transfer-Encoding: quoted-printable            # RFC 2045 §6.7（安全文本编码）

<html>
  <body>
    <p>Hello from an inline image:</p>
    <img src="cid:6583CF49B56F42FEA6A4A118F46F96FB@example.com" alt="Inline" />
                                                       # RFC 2392 §2 与 RFC 2557 §8.3、§9.5
  </body>
</html>

--rel_boundary                                         # RFC 2046 §5.1.1（下一个区块）
Content-Type: image/png; name="Inline.png"             # RFC 2046 §4.2（图片媒体类型）
Content-Transfer-Encoding: base64                      # RFC 2045 §6.8（每行 ≤ 76 字符）
Content-ID: <6583CF49B56F42FEA6A4A118F46F96FB@example.com>
                                                       # RFC 2045 §7 与 RFC 5322 §3.6.4
Content-Disposition: inline; filename="Inline.png"     # RFC 2183 §2.1、§2.3 与 RFC 2387 §4

iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==
                                                       # Base64 PNG 数据（每 76 字符换行）
--rel_boundary--                                       # RFC 2046 §5.1.1（结束分隔线）
```

<figure class="mfig"><img src="/images/email-mime-cid-rfc/fig02-cid-rfc-packet-map.zh-hans.svg" alt="单色数据包对照图，将 multipart/related 原始邮件的每一行直接连线至 RFC 5322、RFC 2045、RFC 2046、RFC 2183、RFC 2387、RFC 2392 与 RFC 2557" width="960" height="460" loading="lazy" /><figcaption>图 02 // <code>multipart/related</code> 原始数据包逐行 RFC 对照：HTML 的 <code>src="cid:..."</code> 必须移除图片区块 <code>Content-ID: &lt;...&gt;</code> 标头外层的尖括号。</figcaption></figure>

请特别留意每个区块的标头与内容之间那一行“空白行”：它是一个 `CRLF` 空行（`\r\n\r\n`），用来告诉邮件解析器标头已经结束、下面开始是真正的正文或图片数据。

---

## 4. 最容易踩坑的关键语法规则

### 4.1 `Content-ID` 必须加 `<...>` 尖括号，HTML `cid:` 必须移除

- **在 MIME 标头中（`RFC 2045 §7`、`RFC 5322 §3.6.4`）：** `Content-ID` 与 `Message-ID` 共用完全相同的 `msg-id` 语法：
  ```text
  msg-id = [CFWS] "<" id-left "@" id-right ">" [CFWS]
  ```
  **必须**用 `<` 与 `>` 包起来，内部不得含有空白（`CFWS` 代表注释与折叠空白 *Comments and Folding White Space*，仅允许出现在尖括号外侧），且必须**全球唯一**（惯例是在 `@` 左侧放随机令牌或 UUID，右侧放域名）。
- **在 HTML 属性中（`RFC 2392 §2`）：** `cid:` 网址**必须去掉** `<` 与 `>` 尖括号；若包含特殊字符则需经 `%hh` 百分号编码，解析时再解码比对：
  - 标头：`Content-ID: <6583CF49B56F42FEA6A4A118F46F96FB@example.com>`
  - HTML：`<img src="cid:6583CF49B56F42FEA6A4A118F46F96FB@example.com">`
- **实务建议：** 一律只使用纯 ASCII 字符（`A–Z`、`a–z`、`0–9`、`-`、`.`、`@`），就能彻底避开不同客户端百分号解码不一致的问题。

### 4.2 Base64 体积膨胀：数据 +33.3%，实际线路约 +36.8%

依据 **RFC 2045 §6.8**，Base64 会把每 **3 字节（24 bits）**的二进制数据转成 **4 个可打印 ASCII 字符**，结尾不足时补 `=`：

- **纯 Base64 膨胀率：** `4 / 3 ≈ 1.3333×`（**+33.3%**，另加 0–2 个 `=` 补位字符）。
- **换行额外开销：** 每行长度 MUST **≤ 76 字符**。每 76 字符插入一次 `CRLF`（2 字节），额外增加 `2 / 76 ≈ +2.63%`，合计线路开销为 `1.3333 × 1.0263 ≈ 1.3684`，也就是**约 +36.8%**（尚未计入 MIME 标头）。
- **为什么不会撞到分隔线：** Base64 字符集不包含连字符（`-`），因此编码后的图片数据不可能意外撞上 `--boundary` 分隔线。

### 4.3 标准 MIME 嵌套顺序

当一封信同时包含纯文本备选、内嵌图片的 HTML，**以及**真正可下载的附件时，建议采用这组标准嵌套顺序：

```text
multipart/mixed                        # 最外层：承载独立下载附件
├── multipart/related                  # 组合 HTML 根文档与 cid: 内嵌图片
│   ├── multipart/alternative          # 纯文本备选 + 富文本 HTML 版本
│   │   ├── text/plain; charset=utf-8
│   │   └── text/html; charset=utf-8   # 引用 <img src="cid:logo@example.com">
│   └── image/png                      # Content-ID: <logo@example.com>, inline
└── application/pdf                    # Content-Disposition: attachment
```

*（你也会看到另一种同样合法的结构：`multipart/mixed` → `multipart/alternative` → [`text/plain`, `multipart/related` → [`text/html`, `image/*`]]。无论采哪一种，核心铁律不变：所有被 `cid:` 引用的图片，**必须**与该 `text/html` 位于同一个 `multipart/related` 范围内。）*

### 4.4 `multipart/related` 的 `type` 与 `start` 参数

依据 **RFC 2387 §3.1–3.2**：

- **`type` 为必填：** 必须声明根区块的媒体类型（例如 `type="text/html"` 或 `type="multipart/alternative"`）。
- **`start` 为选填：** 指定根区块的 `Content-ID`；若省略，则默认以 `multipart/related` 内的**第一个区块**作为根文档。
- **旧式客户端备选（`RFC 2387 §4`）：** 请务必同时加上 `Content-Disposition: inline; filename="..."`。遇到不支持 `multipart/related` 的客户端时，系统会退回以 `multipart/mixed` 解读，并依据 `Content-Disposition` 决定该直接显示还是当成附件。

---

## 5. 真实世界邮件客户端兼容性

标准写的是理想状态，真实邮箱服务则各自有严格的行为与地雷：

| 比较面向 | Gmail | Exchange Server / Outlook | Apple Mail |
| :--- | :--- | :--- | :--- |
| **Base64 `data:` URI** | 经常直接剔除 HTML 中的 `data:` URI，且会把图片容量直接算进 **~102 KB 截断上限**。 | 桌面版 Outlook（Word 排版引擎）封锁 `data:` URI，各版本支持度均不佳。 | 通常可渲染 `data:` URI，但仍会大幅膨胀信件体积。 |
| **`cid:` 内嵌图片** | 只要放在正确的 `multipart/related` 内即支持良好；若漏掉 `multipart/related`，Gmail 会把它显示成附件。 | **桌面版 Outlook（Win/Mac）：** 支持度良好。**Outlook 网页版（OWA）／新版 Outlook：** 检查更严格，尖括号错误、缺 `Content-Disposition` 或嵌套异常时，可能掉图或变成附件。 | 兼容度极高；若缺 `Content-Disposition` 或误设为 `attachment`，偶尔会同时出现在附件栏。 |
| **~102 KB HTML 截断** | 原始 HTML／CSS 超过 **~102 KB** 会触发截断（显示 *查看整封邮件*）。外部 `https://` 图片不计入；`data:` URI 会直接计入；`cid:` 图片位于独立 MIME 区块中，不会撑爆 HTML 上限（但仍计入总信件容量限制）。 | 无等同 Gmail 网页版的 102 KB 截断规则，但企业防火墙常默认阻挡外部图片。 | 无等同 Gmail 网页版的 102 KB 截断规则。 |
| **遗漏 `Content-ID` 或 `multipart/related`** | 退回视为 `multipart/mixed`，把孤立的内嵌图片当成一般附件显示。 | 同样会把内嵌图片当成可下载附件显示。 | 在附件栏显示该图片。 |

### 三种邮件放图方式怎么选？

| 方式 | 最佳使用场景 | 优点 | 取舍与风险 |
| :--- | :--- | :--- | :--- |
| **外部 `https://` 图片网址** | 电子报、营销信、大量通知信 | 零 MIME 体积膨胀；支持 CDN 缓存与事后替换；不会撑爆 Gmail 102 KB HTML | 隐私严格的客户端默认阻挡外部载图；需维护外部图床 |
| **`cid:` 内嵌图片（`multipart/related`）** | 内部报表、离线收据、小型品牌标志 | 自包含、离线也可显示；不占用 Gmail HTML 102 KB 上限 | **Base64 + CRLF 约 +36.8% 流量开销**；占总信件容量；OWA / 新版 Outlook 较挑剔 |
| **Base64 `data:` URI** | 不建议用于电子邮件 | 仅在单文件网页预览时方便 | Outlook 与 Gmail 多半封锁或剔除；极易触发 Gmail 102 KB 截断 |

---

## 6. 19 个核心术语与缩写完整名词解释

| 术语／缩写 | 定义与说明 |
| :--- | :--- |
| **IETF** | 互联网工程任务组（*Internet Engineering Task Force*）—— 制定互联网核心协议的开放标准组织。 |
| **RFC** | 征求意见稿／技术标准文档（*Request for Comments*）—— 定义互联网协议的正式 IETF 规格书。 |
| **MIME** | 多用途互联网邮件扩展（*Multipurpose Internet Mail Extensions*）—— 扩展 7 位纯文本邮件以支持 HTML、UTF-8、图片与附件。 |
| **`cid:`** | Content-ID 网址协议（`RFC 2392`），用来引用同一封邮件内的其他 MIME 区块。 |
| **`Content-ID`** | 内容标识符标头（`<id-left@id-right>`），为 MIME 区块赋予全球唯一编号（`RFC 2045 §7`）。 |
| **`Content-Disposition`** | 内容呈现方式标头，区分直接嵌入正文的 `inline` 与供下载的 `attachment`（`RFC 2183`）。 |
| **`Content-Location`** | 内容位置标头，提供 URI 让 MHTML 文档内的相对链接得以解析（`RFC 2557`）。 |
| **`multipart/related`** | 关联复合类型，将主文档（如 HTML）与其引用的内嵌资源打包为同一组（`RFC 2387`）。 |
| **`multipart/mixed`** | 混合复合类型，用来组合彼此独立的区块，例如信件正文加上独立下载附件（`RFC 2046 §5.1.3`）。 |
| **`multipart/alternative`** | 替代复合类型，提供同一内容的多种版本，例如同时附上 `text/plain` 与 `text/html`（`RFC 2046 §5.1.4`）。 |
| **`boundary`** | 分隔边界字符串（1–70 字符、不可空白结尾），用于切分各个 MIME 区块（`RFC 2046 §5.1.1`）。 |
| **Base64** | Base64 编码，将每 3 字节二进制数据转为 4 个可打印 ASCII 字符，体积增加约 33.3%、每 76 字符换行（`RFC 2045 §6.8`）。 |
| **MHTML** | MIME 聚合文档封装（*MIME Encapsulation of Aggregate Documents, such as HTML*，`RFC 2557`）。 |
| **CRLF** | 回车加换行符（`\r\n`，字节 `0x0D 0x0A`），为电子邮件标头与 SMTP 的强制行尾符号。 |
| **7-bit ASCII** | 7 位 ASCII 编码，早期 RFC 822 与 SMTP 邮件系统默认的 128 字符编码。 |
| **UTF-8** | UTF-8 编码，现代邮件正文与 `RFC 6532` 国际化标头广泛采用的变长编码。 |
| **`msg-id`** | 消息标识符语法（`RFC 5322 §3.6.4`），规定使用尖括号包裹的唯一识别格式。 |
| **`id-left@id-right`** | `msg-id` 内由本地识别令牌与域名组成的双段结构，用以确保全球唯一性。 |
| **Percent-encoding** | 百分号编码（URL 编码），使用 `%hh` 十六进制转义保留或非网址安全字符（`RFC 2392`、`RFC 3986`）。 |

---

<p class="mfig-source-note"><span class="mfig-source-label">REFERENCES</span> 核心 7 份 RFC：<a href="https://www.rfc-editor.org/info/rfc5322/" target="_blank" rel="noopener noreferrer">RFC 5322</a> · <a href="https://www.rfc-editor.org/info/rfc2045/" target="_blank" rel="noopener noreferrer">RFC 2045</a> · <a href="https://www.rfc-editor.org/info/rfc2046/" target="_blank" rel="noopener noreferrer">RFC 2046</a> · <a href="https://www.rfc-editor.org/info/rfc2183/" target="_blank" rel="noopener noreferrer">RFC 2183</a> · <a href="https://www.rfc-editor.org/info/rfc2387/" target="_blank" rel="noopener noreferrer">RFC 2387</a> · <a href="https://www.rfc-editor.org/info/rfc2392/" target="_blank" rel="noopener noreferrer">RFC 2392</a> · <a href="https://www.rfc-editor.org/info/rfc2557/" target="_blank" rel="noopener noreferrer">RFC 2557</a> · 相关延伸 RFC 与兼容性参考：<a href="https://www.rfc-editor.org/info/rfc5321/" target="_blank" rel="noopener noreferrer">RFC 5321 (SMTP)</a> · <a href="https://www.rfc-editor.org/info/rfc2231/" target="_blank" rel="noopener noreferrer">RFC 2231 (filename*=)</a> · <a href="https://www.rfc-editor.org/info/rfc3986/" target="_blank" rel="noopener noreferrer">RFC 3986 (URI)</a> · <a href="https://www.rfc-editor.org/info/rfc6532/" target="_blank" rel="noopener noreferrer">RFC 6532 (UTF-8 Headers)</a> · <a href="https://www.rfc-editor.org/info/rfc4648/" target="_blank" rel="noopener noreferrer">RFC 4648 (Base64)</a> · <a href="https://www.rfc-editor.org/info/rfc2822/" target="_blank" rel="noopener noreferrer">RFC 2822</a> · <a href="https://www.rfc-editor.org/info/rfc1806/" target="_blank" rel="noopener noreferrer">RFC 1806</a> · <a href="https://www.rfc-editor.org/info/rfc2110/" target="_blank" rel="noopener noreferrer">RFC 2110</a> · <a href="https://www.rfc-editor.org/info/rfc2111/" target="_blank" rel="noopener noreferrer">RFC 2111</a> · <a href="https://www.rfc-editor.org/info/rfc2112/" target="_blank" rel="noopener noreferrer">RFC 2112</a> · <a href="https://www.caniemail.com/" target="_blank" rel="noopener noreferrer">Can I email</a> — 以上链接均于 2026 年 12 月 22 日验证 HTTP 200。</p>
