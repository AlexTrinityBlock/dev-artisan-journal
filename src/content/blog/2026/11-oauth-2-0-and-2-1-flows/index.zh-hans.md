---
title: "OAuth 2.0 与 OAuth 2.1 每一小步彻底图解：从 HTTP 302、SHA-256 一路精通 PKCE、DPoP 与 Refresh Token 轮换"
description: "专为「懂基本 HTTP 与哈希／数字签名的新手」打造的低负担、零跳步实战手册：不藏在 Tab 里，每一个微步都配专属 A → B 单色编辑流程图，从基础原理一路平缓读通 OAuth 2.1（draft-ietf-oauth-v2-1-17）、全部授权模式、六大攻防与 Web Crypto PKCE 交互演练场。"
pubDate: 2026-11-30T04:07:11+01:00
category: "Security"
tags: ["OAuth 2.0", "OAuth 2.1", "PKCE", "Security", "HTTP", "Cryptography"]
keywords: ["OAuth 2.0", "OAuth 2.1", "PKCE", "DPoP", "Refresh Token 轮换", "Web Crypto API", "API 安全", "身份认证架构", "安全工程师", "资深后端架构"]
featured: false
author: "Alex.Hsiao"
readTime: "24 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "oauth.net 官方 OAuth 2.0 徽章，深色单色背景"
---

# OAuth 2.0 与 OAuth 2.1 每一小步彻底图解：从 HTTP 302、SHA-256 一路精通 PKCE、DPoP 与 Refresh Token 轮换

如果你已经熟悉基本的 HTTP（`GET`／`POST`、`302 Found` 重定向、`Authorization` 请求头与 Cookie）以及基础密码学（SHA-256 单向哈希、数字签名与 Base64URL），你其实已经掌握了吃透 OAuth 2.0 与 OAuth 2.1 所需的 **100% 基础积木**。

OAuth 绝不是高深莫测的黑魔法。它只是一场围绕 Web 世界最根本限制所编排的清晰接力赛：**浏览器地址栏是一面公开公告牌，而服务端到服务端的 TLS 连接才是一间上锁的密室。**

多数教程让人消化不良，无非两个原因：要么过度简化成三个空泛箭头（「登录 → 拿 Token → 调 API」），要么把九十页 RFC 术语一口气塞进同一段高密度文字里。

这篇文章采用更平缓、更易吸收的节奏：我们把所有步骤与模式**完全展开在页面上、绝不藏进分栏 Tab 里**，每一个微步都配上专属的 `A → B` 流程图与简短段落，让你顺着往下滚动，就能轻松从零基础一路精通到生产环境架构。

<div class="oa21-tldr">
  <span class="oa21-tldr-kicker">30 秒先抓主线 // OAUTH 2.1 到底改了什么？</span>
  <h3 class="oa21-tldr-title">OAuth 2.1 不是推倒重来的新协议——而是把 OAuth 2.0 十四年实战安全补丁一次焊死为基线</h3>
  <p>最新 IETF 草案 <strong><code>draft-ietf-oauth-v2-1-17</code></strong>（2026 年 10 月 31 日发布，计划正式取代 RFC 6749 与 RFC 6750）将 <strong>RFC 6749</strong>、<strong>RFC 6750</strong>、<strong>PKCE（RFC 7636）</strong>、<strong>原生应用规范（RFC 8252）</strong>、<strong>安全最佳实践（RFC 9700，2025 年 1 月）</strong>与<strong>浏览器应用规范（RFC 10017，2026 年 8 月）</strong>整合为同一份标准：全面强制 <code>S256</code> PKCE（移除 <code>plain</code>）、强制逐字符精确匹配 <code>redirect_uri</code>、严禁在 URL 查询参数携带 Bearer Token、强制公开客户端的 Refresh Token 启用「轮换重用检测」或「发送者绑定」，并永久移除高危的 <strong>Implicit</strong> 与 <strong>ROPC（密码模式）</strong>授权。</p>
</div>

<figure class="oa21-official-card">
  <div class="oa21-official-media">
    <img src="/images/oauth-2-1/fig-official-oauth-net.avif" alt="取自 oauth.net/2/ 的官方 OAuth 2.0 徽标图示" width="124" height="123" loading="eager" />
  </div>
  <figcaption class="oa21-official-body">
    <span class="oa21-official-kicker">官方协议门户 // IETF OAUTH 工作组</span>
    <div class="oa21-official-title">OAuth 2.0 与 OAuth 2.1 — 业界标准委托授权协议</div>
    <p class="oa21-official-desc">由 IETF OAuth 工作组社区维护的官方技术门户，系统收录全部授权模式、RFC 安全最佳实践，以及即将定稿的 OAuth 2.1 整合草案。</p>
    <p class="oa21-official-src">官网徽标原图来源：<a href="https://oauth.net/2/">oauth.net/2/</a> · <a href="https://oauth.net/2.1/">oauth.net/2.1/</a>（经 AVIF 压缩，仅 3.4 KB）</p>
  </figcaption>
</figure>

<p class="mfig-source-note"><span class="mfig-source-label">官方核心规范</span> <a href="https://oauth.net/2/">OAuth 2.0 官网门户 (oauth.net/2/)</a> · <a href="https://oauth.net/2.1/">OAuth 2.1 官方总览 (oauth.net/2.1/)</a> · <a href="https://github.com/oauth-wg/oauth-v2-1">IETF WG 源码：draft-ietf-oauth-v2-1-17</a> · <a href="https://www.rfc-editor.org/rfc/rfc6749">RFC 6749 (OAuth 2.0)</a> · <a href="https://www.rfc-editor.org/rfc/rfc7636">RFC 7636 (PKCE)</a> · <a href="https://www.rfc-editor.org/rfc/rfc9700">RFC 9700 (安全 BCP)</a> · <a href="https://www.rfc-editor.org/rfc/rfc10017">RFC 10017 (浏览器应用 BCP)</a> · <a href="https://www.rfc-editor.org/rfc/rfc9449">RFC 9449 (DPoP)</a> · <a href="https://www.rfc-editor.org/rfc/rfc8628">RFC 8628 (Device Grant)</a></p>

---

## 0. 热身准备：先把你已经会的 4 块积木摆整齐

在画出第一条 OAuth 箭头之前，我们先花一分钟把整套协议反复使用的四个基础工具轻轻对齐。只要这四块积木在脑海里就位，后面每一步都会顺理成章。

### 1. HTTP `302 Found` 重定向（借用户的浏览器当传令兵）

当服务端返回 `HTTP/1.1 302 Found` 并附带 `Location: https://other-site.com/path?foo=bar` 时，浏览器会自动跳转到这个新地址。这意味着服务端 A 可以**借用户的浏览器当快递员**，把一小段数据放进查询参数里交给服务端 B。

但代价显而易见：因为参数直接暴露在地址栏上，浏览器历史记录、扩展插件、代理日志与移动端自定义 URL Scheme 都看得到。我们把这条可被观测的路径叫做 **前端通道（Front-Channel）**。

### 2. `Base64URL`（不会弄坏 URL 的安全编码）

标准 Base64 会包含 `+`、`/` 与末尾填充 `=`，而这三个字符在 URL 中都有特殊含义。**Base64URL** 只做三个小替换：把 `+` 换成 `-`、把 `/` 换成 `_`，并去掉末尾所有 `=`。

你在 OAuth 中处处都会遇到它：PKCE 挑战值、JWT 头部与载荷、以及各种加密随机数。

### 3. `SHA-256` 单向哈希（人人看得到锁头，只有原钥匙打得开）

`SHA-256` 会把任意输入字节压缩成固定 32 字节（256-bit）的指纹。只要输入改动一个比特，输出就会彻底面目全非；而且**无法从指纹反推出原始输入**。

OAuth 的 **PKCE** 正是利用这一单向特性：把哈希后的「锁头（`code_challenge`）」放心放进浏览器 URL，把原始的「钥匙（`code_verifier`）」严守在本地内存中。

### 4. 对称 `HMAC` vs. 非对称 `RS256`／`ES256` 数字签名

使用对称 **HMAC（`HS256`）** 时，发票方与验票 API 必须共享同一把密钥——这意味着任意一台 API 服务器失陷，攻击者就能**伪造全站令牌**。

改用**非对称签名（`ES256` 椭圆曲线或 `RS256` RSA）**后，只有授权服务器持有**私钥**能签发令牌；所有 API 服务器只需从 `jwks_uri` 获取**公钥**，即可高速离线验签，却永远无法自行伪造新票。

---

## 1. 建立清晰心智模型与四大角色（从 0 到 1）

### 酒店房卡比喻：授权（Authorization）≠ 身份认证（Authentication）

想象你入住酒店。走进大堂时，你先把护照和信用卡交给前台核验——证明**「你是谁」**，这一步叫做 **身份认证（Authentication / AuthN）**。

接着前台发给你一张塑料房卡。这张卡**只能打开 412 号房**、**明天上午 11 点自动失效**，既打不开酒店保险箱，也读不到你的信用卡号，卡面上甚至没印你的姓名。

当你刷卡开 412 房门时，门锁根本不在乎你是谁，只核验这张卡是否具备「有效且未过期的 412 房门权限」——这就是 **授权（Authorization / AuthZ）**。

<div class="oa21-callout">
  <span class="oa21-callout-kicker">核心边界 // OAUTH 与 OPENID CONNECT 的分工</span>
  <p><strong>OAuth 2.0 与 OAuth 2.1 本质上是「委托授权协议」，本身并不是登录协议！</strong>OAuth 回答的是<em>「这个照片冲印 App 能不能在 Alice 不交出密码的前提下，获得未来 15 分钟内只读相册的权限？」</em>若要确认「用户是谁」以完成登录，必须在 OAuth 正上方叠加 <a href="https://openid.net/specs/openid-connect-core-1_0.html">OpenID Connect（OIDC）</a>——引入 <code>openid</code> scope、一份经签名的 <code>id_token</code>（包含 <code>sub</code>、<code>iss</code>、<code>aud</code>、<code>auth_time</code>、<code>nonce</code>）以及 <code>/userinfo</code> 接口。切勿仅凭一张 OAuth <code>access_token</code> 就直接当作用户登录凭据！</p>
</div>

### 协议中的 4 大核心角色

每一个 OAuth 流程都由这四个角色分工完成：

1. **资源所有者（Resource Owner／用户）：**拥有受保护数据（照片、日历、银行账户）并能批准授权的人类及其浏览器／设备。
2. **客户端（Client／应用）：**希望代表用户访问数据的第三方或自有应用（后端 Web 应用、纯前端 SPA、移动 App 或智能电视）。
3. **授权服务器（Authorization Server／AS／IdP）：**受信任的守门人（如 Google、GitHub、Okta、Keycloak、Auth0），负责认证用户身份、展示授权确认页并签发令牌。
4. **资源服务器（Resource Server／RS／API）：**托管受保护数据的业务 API（`api.example.com/v1/photos`）。它只负责校验令牌与权限范围，从始至终不碰用户密码。

### 机密客户端（Confidential）vs. 公开客户端（Public）

动手写任何 OAuth 代码前，先回答一个问题：**「这个客户端藏得住密钥吗？」**

- **机密客户端（Confidential Client）：**运行在你完全受控的后端服务器上（如 Node.js、Go、Java、Python 后端或 BFF 网关），能够安全保存 `client_secret`、非对称签名私钥（`private_key_jwt`）或 mTLS 客户端证书。
- **公开客户端（Public Client）：**代码直接运行在用户控制的终端设备上——**纯浏览器 SPA**（打开 DevTools 一览无余）或**手机／桌面 App**（安装包可被反编译）。公开客户端**绝不能保存静态密钥**。

OAuth 2.1 把两者的定义精简得非常直白：**在授权服务器注册了客户端认证凭据的，就是机密客户端；未注册凭据的，就是公开客户端。**

### 全文最关键的一张对照表：前端通道 vs. 后端通道

如果整篇文章只能先记住一个架构边界，请牢记这两条通道的区别：

| 通道类型 | 物理传输方式 | 谁能看到传输内容？ | 安全上只适合放什么？ |
| :--- | :--- | :--- | :--- |
| **前端通道（Front-Channel）** | 浏览器 `HTTP 302 Found` 重定向（`Location: https://...`） | 浏览器本身、历史记录、云同步标签页、扩展插件、代理服务器日志、`Referer` 头、被抢注的移动端自定义 URL Scheme | 仅限**公开参数**、**单向哈希值**（`code_challenge`），以及**极短效且一次性的授权码**（`code`） |
| **后端通道（Back-Channel）** | 服务器对服务器直连 `HTTPS POST`（TLS 1.2+/1.3） | 严格仅限客户端与授权服务器（用户与浏览器**完全不可见**！） | **高价值机密**：`code_verifier`、客户端凭据（`private_key_jwt` / `client_secret`）、`access_token`、`refresh_token` |

**为什么 Authorization Code + PKCE 要多走一轮，而不直接返回 Token？**

因为用户必须通过浏览器（前端通道）亲自前往授权服务器登录并点击「同意」，偏偏浏览器地址栏天生容易泄露；所以 OAuth 将流程一分为二——前端通道只用来递送一张「一次性取件码（`code`）」，随后立刻切入上锁的后端通道密室，凭取件码加密码学钥匙（`code_verifier`）换取真正的 Token！

---

## 2. 逐微步平缓拆解：Authorization Code + PKCE（Step 0 → Step 9）

现在顺着时间轴，一步一步走完 OAuth 2.1 所有用户交互型应用（Web、SPA、原生 App）的唯一默认核心流程：**Authorization Code + PKCE**。

接下来的十个微步完全摊开、不藏进分栏 Tab。每一步都保持同样的清爽节奏：**谁对谁说话 → 报文中传了什么 → 该步骤专属的 `A → B` 流程图 → 拦截了什么攻击。**

---

### Step 0：客户端注册、自动发现（`RFC 8414`）与可选 PAR（`RFC 9126`）

在第一位用户点击「连接账号」之前，开发者需先在授权服务器注册应用，拿到公开的 `client_id`，并登记一个或多个**精确的 `redirect_uri`**（例如 `https://app.example.com/cb`）。如果是机密后端，还需同时登记认证凭据（推荐使用非对称公钥 JWK 支持 `private_key_jwt`，或 X.509 证书支持 mTLS）。

运行时，现代客户端不应把接口地址与验签公钥硬编码在代码里，而应经后端通道请求标准元数据发现接口（[RFC 8414](https://www.rfc-editor.org/rfc/rfc8414)）：

```http
GET /.well-known/oauth-authorization-server HTTP/1.1
Host: auth.example.com
Accept: application/json
```

返回的 JSON 会直接告知最新的 `issuer`、`authorization_endpoint`、`token_endpoint` 与 `jwks_uri`，并声明 `"code_challenge_methods_supported": ["S256"]` 及 `"authorization_response_iss_parameter_supported": true`（[RFC 9207](https://www.rfc-editor.org/rfc/rfc9207)）。

**金融／高敏进阶防护——推送授权请求（PAR，[RFC 9126](https://www.rfc-editor.org/rfc/rfc9126)）：**传统做法会把 `scope`、`redirect_uri` 和 `code_challenge` 明文放进浏览器跳转 URL 中。启用 PAR 后，机密客户端先走**后端通道**直接 `POST /par` 私下推送所有参数，换回一个短效不透明句柄（`request_uri=urn:ietf:params:oauth:request_uri:6esc_11ACC5bwc014ltc14eY22c`）；随后跳转浏览器时，地址栏里只剩 `client_id` 与 `request_uri`，不怕被窥探或篡改。

<figure class="oa21-step-fig">
  <div class="mfig-scroll"><svg class="mfig-svg" width="820" height="220" viewBox="0 0 820 220" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Step 0 Discovery and PAR between Client App and Auth Server"><rect x="1" y="1" width="818" height="218" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.8"/><text x="22" y="22.5" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">STEP 00 // 自动发现 (RFC 8414) 与可选 PAR (RFC 9126)</text><rect x="544" y="8" width="254" height="21" fill="#1C1C1A"/><text x="671" y="22" text-anchor="middle" font-size="9" font-weight="700" letter-spacing="0.06em" fill="#F0EFEB" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">后端通道 · 服务器直连 TLS</text><line x1="20" y1="36" x2="800" y2="36" stroke="#DEDDD6" stroke-width="0.7"/><rect x="24" y="52" width="188" height="110" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="0.9"/><text x="118" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#B3B0A4" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">CLIENT APP</text><text x="118" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">客户端应用</text><text x="118" y="131" text-anchor="middle" font-size="9.2" fill="#C9C7BD" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">app.example.com</text><rect x="608" y="52" width="188" height="110" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.1"/><text x="702" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">AUTH SERVER</text><text x="702" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">授权服务器</text><text x="702" y="131" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">auth.example.com</text><text x="410" y="67" text-anchor="middle" font-size="10.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">1. GET /.well-known/oauth-authorization-server（+ 可选 POST /par）</text><line x1="222" y1="81" x2="589" y2="81" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="589,76.5 598,81 589,85.5" fill="#1C1C1A"/><text x="410" y="96" text-anchor="middle" font-size="8.4" font-weight="500" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">获取端点、JWKS 公钥与 S256；高敏场景先私下推送参数</text><text x="410" y="126" text-anchor="middle" font-size="10.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">2. 200 OK · Metadata JSON（启用 PAR 时返回短效 request_uri）</text><line x1="598" y1="140" x2="231" y2="140" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="231,135.5 222,140 231,144.5" fill="#1C1C1A"/><text x="410" y="155" text-anchor="middle" font-size="8.4" font-weight="500" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">authorization_endpoint · token_endpoint · jwks_uri · S256 · iss=true</text><line x1="20" y1="178" x2="800" y2="178" stroke="#DEDDD6" stroke-width="0.7"/><text x="22" y="201" font-size="9.8" font-weight="600" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">安全铁律 // 切勿硬编码签名公钥；务必确认服务端支持 S256 与 RFC 9207 的 iss 返回。</text></svg></div>
  <figcaption><strong>STEP 00 流程图：</strong>客户端先通过 RFC 8414 发现最新端点与 JWKS 公钥，高安全场景可先通过后端通道 RFC 9126 PAR 私下推送授权参数。</figcaption>
</figure>

---

### Step 1：本地生成密码学随机数（`state` + PKCE `code_verifier` 与 `code_challenge`）

当用户点击「授权」瞬间，客户端尚未发出任何网络报文，会先在本地调用密码学安全随机数生成器（CSPRNG，如 `crypto.getRandomValues` 或 `crypto.randomBytes`）生成两组一次性秘密：

1. **`state`**（建议 128–256 bits Base64URL）：存入绑定当前浏览器的会话中（后端 `HttpOnly; Secure; SameSite=Lax` Cookie，或 SPA 的 `sessionStorage`），用于将后续回调锁死在当前浏览器会话，彻底防御 **登录 CSRF 攻击**。
2. **`code_verifier`**（[RFC 7636 §4.1](https://www.rfc-editor.org/rfc/rfc7636)）：长度 **43 至 128 字符**、严格由未保留 ASCII URI 字符 `[A-Za-z0-9-._~]` 构成的高熵随机数。生成 **32 字节（256 bits）**随机数再做无填充 Base64URL 编码，恰好得到规范推荐的 **43 字符**。

随后，客户端对 `code_verifier` 执行单向 **`S256`** 哈希，算出待会公开传递的「密码锁头」`code_challenge`：

$$\text{code\_challenge} = \text{BASE64URL\_NO\_PAD}\!\Big(\text{SHA-256}\big(\text{ASCII}(\text{code\_verifier})\big)\Big)$$

我们用 **RFC 7636 附录 B** 的官方标准测试向量，一步步看清每个字节的变换：

1. **原始 `code_verifier`（43 个 ASCII 字节）：** `dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk`
2. **计算 SHA-256（得到 32 字节原始摘要，十六进制）：** `13d31e961a1ad8ec2f16b10c4c982e0876a878ad6df144566ee1894acb3af9c3`
3. **对这 32 字节做标准 Base64 编码：** `E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw+cM=`
4. **转为 Base64URL（`+` → `-`、`/` → `_`、去掉末尾 `=`）：** `E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM`

客户端把「钥匙（`code_verifier`）」死守在本地内存或加密会话里，只把「锁头（`code_challenge`）」交给下一步的浏览器跳转。

<figure class="oa21-step-fig">
  <div class="mfig-scroll"><svg class="mfig-svg" width="820" height="196" viewBox="0 0 820 196" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Step 1 Local PKCE S256 calculation pipeline on Client"><rect x="1" y="1" width="818" height="194" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.8"/><text x="22" y="22.5" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">STEP 01 // 本地密码学上锁（PKCE S256 + STATE）</text><rect x="544" y="8" width="254" height="21" fill="#E8E7E1" stroke="#8F8E88" stroke-width="0.9"/><text x="671" y="22" text-anchor="middle" font-size="9" font-weight="700" letter-spacing="0.06em" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">本地计算 · 不经网络传输</text><line x1="20" y1="36" x2="800" y2="36" stroke="#DEDDD6" stroke-width="0.7"/><rect x="24" y="52" width="224" height="88" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9"/><text x="136" y="73" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">CSPRNG (256-BIT)</text><text x="136" y="97" text-anchor="middle" font-size="11.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">生成高熵随机数</text><text x="136" y="121" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">state + code_verifier (43ch)</text><rect x="290" y="52" width="240" height="88" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="0.9"/><text x="410" y="73" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.06em" fill="#B3B0A4" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">ONE-WAY HASH (S256)</text><text x="410" y="97" text-anchor="middle" font-size="11.5" font-weight="800" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">SHA-256 → Base64URL</text><text x="410" y="121" text-anchor="middle" font-size="9.2" fill="#DCDAD2" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">去末尾 &quot;=&quot; · +→- · /→_</text><rect x="572" y="52" width="224" height="88" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.1"/><text x="684" y="73" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">SPLIT STORAGE</text><text x="684" y="97" text-anchor="middle" font-size="11.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">锁头与钥匙分离</text><text x="684" y="121" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">发送 challenge · 留存 verifier</text><line x1="248" y1="96" x2="281" y2="96" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="281,91.5 290,96 281,100.5" fill="#1C1C1A"/><line x1="530" y1="96" x2="563" y2="96" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="563,91.5 572,96 563,100.5" fill="#1C1C1A"/><line x1="20" y1="156" x2="800" y2="156" stroke="#DEDDD6" stroke-width="0.7"/><text x="22" y="178" font-size="9.8" font-weight="600" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">安全铁律 // OAuth 2.1 已移除 PKCE plain——原始 code_verifier 绝不可出现在浏览器地址栏。</text></svg></div>
  <figcaption><strong>STEP 01 流程图：</strong>在客户端本地完成单向密码锁计算。OAuth 2.1 已永久移除不安全的 <code>plain</code> 方法，仅允许 <code>S256</code>。</figcaption>
</figure>

<div class="oa21-callout">
  <span class="oa21-callout-kicker">为什么 OAUTH 2.1 彻底移除 PKCE "PLAIN"？</span>
  <p>早期 RFC 7636 为了兼容受限环境，曾保留过 <code>code_challenge_method=plain</code> 选项——直接让 <code>code_challenge == code_verifier</code>。但只要攻击者能读取浏览器 URL，就直接拿到原版钥匙，防护即刻归零。因此 <strong><code>draft-ietf-oauth-v2-1</code> 已正式移除 <code>plain</code>，唯一合法方法只有 <code>S256</code>。</strong></p>
</div>

现在就在下方的浏览器原生 **Web Crypto API（`SHA-256`）** 演练场亲手试算！你可以输入任意字符、点击生成 32-Byte 随机数，或点击「模拟篡改 Verifier」，亲眼看到服务端如何用一行校验拦下盗取授权码的攻击者。

<section class="oa21-lab" data-oa21-pkce-lab data-lang="zh-hans" aria-labelledby="oa21-pkce-lab-title">
  <div class="oa21-lab-head">
    <div>
      <span class="oa21-lab-kicker">动手算密码学 // 浏览器原生 WEB CRYPTO API（SHA-256）</span>
      <h3 class="oa21-lab-title" id="oa21-pkce-lab-title">实时演练 PKCE <code>S256</code> 哈希与篡改 Verifier 拦截</h3>
      <p class="oa21-lab-sub">默认加载 RFC 7636 附录 B 官方测试向量，所有哈希均通过本机 <code>crypto.subtle.digest('SHA-256')</code> 实时计算。</p>
    </div>
    <span class="oa21-lab-badge">WEB CRYPTO API</span>
  </div>
  <div class="oa21-btn-row">
    <button type="button" class="oa21-btn" data-oa21-pkce-regen>生成 32-Byte 随机数</button>
    <button type="button" class="oa21-btn oa21-btn--primary" data-oa21-pkce-tamper>模拟篡改 Verifier（攻击测试）</button>
    <button type="button" class="oa21-btn" data-oa21-pkce-vector>还原 RFC 7636 标准向量</button>
  </div>
  <div class="oa21-pkce-field">
    <div class="oa21-pkce-label-row">
      <span class="oa21-section-label"><code>code_verifier</code>（严格留存客户端私密处 — 仅于 <code>POST /token</code> 提交）</span>
      <span class="oa21-pkce-meta" data-oa21-pkce-valid>—</span>
    </div>
    <input type="text" class="oa21-input" data-oa21-pkce-input value="dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk" aria-label="PKCE code verifier" />
  </div>
  <div class="oa21-pkce-outputs">
    <div class="oa21-pkce-out">
      <span class="oa21-section-label">SHA-256 原始摘要（32 Bytes / 64 位十六进制）</span>
      <code class="oa21-pkce-out-val" data-oa21-pkce-hex>—</code>
    </div>
    <div class="oa21-pkce-out">
      <span class="oa21-section-label">授权服务器存储的 <code>code_challenge</code>（Base64URL 去 <code>=</code>）</span>
      <code class="oa21-pkce-out-val" data-oa21-pkce-chal>—</code>
    </div>
  </div>
  <div class="oa21-verify-bar" data-oa21-pkce-verify>—</div>
  <div class="oa21-lab-foot">
    <span>RFC 7636 附录 B · OAUTH 2.1 仅限 S256</span>
    <span>100% 纯浏览器本地计算 · 零网络请求</span>
  </div>
</section>

---

### Step 2：前端通道 `302 Found` 重定向至 `/authorize`

锁头（`code_challenge`）与防 CSRF 锚点（`state`）就绪后，客户端向浏览器返回 HTTP `302 Found`，引导浏览器跳转至授权服务器的 `authorization_endpoint`：

```http
HTTP/1.1 302 Found
Location: https://auth.example.com/authorize?
  response_type=code
  &client_id=web_app_42
  &redirect_uri=https%3A%2F%2Fapp.example.com%2Fcb
  &scope=photos%3Aread
  &state=x8K2mP9qR4vT1zW6nB3cL7
  &code_challenge=E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM
  &code_challenge_method=S256
```

留意这条 URL 里「没有放什么」：没有 `client_secret`、没有 `code_verifier`、也没有任何 Access Token。所有出现在这里的字段即便被公开观测，也不会泄露核心机密。

授权服务器在展示登录页前，必须执行三项严格前置校验：
- `client_id` 是否合法存在？
- `redirect_uri` 是否与预注册 URI **逐字节完全一致**（OAuth 2.1 全面禁止通配符或前缀匹配）？
- `response_type=code`、`code_challenge` 与 `code_challenge_method=S256` 是否齐全有效？

**防钓鱼安全铁律：**只要 `client_id` 或 `redirect_uri` 校验失败，授权服务器**绝不可重定向**，必须在自身域名下直接展示错误页——否则就会沦为钓鱼攻击的 Open Redirector！

<figure class="oa21-step-fig">
  <div class="mfig-scroll"><svg class="mfig-svg" width="820" height="194" viewBox="0 0 820 194" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Step 2 Front-Channel 302 redirect to /authorize"><rect x="1" y="1" width="818" height="192" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.8"/><text x="22" y="22.5" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">STEP 02 // 前端通道 302 跳转授权端点</text><rect x="544" y="8" width="254" height="21" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1" stroke-dasharray="4 2"/><text x="671" y="22" text-anchor="middle" font-size="9" font-weight="700" letter-spacing="0.06em" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">前端通道 · 浏览器 302 重定向</text><line x1="20" y1="36" x2="800" y2="36" stroke="#DEDDD6" stroke-width="0.7"/><rect x="24" y="52" width="188" height="86" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9"/><text x="118" y="77" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">CLIENT → BROWSER</text><text x="118" y="99" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">用户／浏览器</text><text x="118" y="119" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">跟随 302 Location</text><rect x="608" y="52" width="188" height="86" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.1"/><text x="702" y="77" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">AUTH SERVER</text><text x="702" y="99" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">授权服务器</text><text x="702" y="119" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">auth.example.com</text><text x="410" y="75" text-anchor="middle" font-size="11" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">GET /authorize?response_type=code&amp;...（经由 302 Found）</text><line x1="222" y1="94" x2="589" y2="94" stroke="#4A4944" stroke-width="1.4" stroke-dasharray="6 4"/><polygon points="589,89.5 598,94 589,98.5" fill="#4A4944"/><rect x="220" y="109" width="380" height="24" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="0.7"/><text x="410" y="124.5" text-anchor="middle" font-size="8.6" font-weight="600" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">client_id · redirect_uri · scope · state · code_challenge (S256)</text><line x1="20" y1="154" x2="800" y2="154" stroke="#DEDDD6" stroke-width="0.7"/><text x="22" y="176" font-size="9.8" font-weight="600" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">安全铁律 // redirect_uri 须逐字精确比对；若无效须在 AS 直接报错，绝不可重定向！</text></svg></div>
  <figcaption><strong>STEP 02 流程图：</strong>经由浏览器前端通道 302 重定向，将公开参数与单向哈希后的 <code>code_challenge</code> 发送至授权服务器。</figcaption>
</figure>

---

### Step 3：用户在授权服务器登录并确认权限（Consent）

此时浏览器地址栏明确停留在 **`https://auth.example.com`**。用户确认域名与 TLS 锁图标无误后，通过密码、Passkey（WebAuthn）或企业 SSO + MFA 完成登录，并在授权确认页看到清晰的权限范围说明：

> 「PhotoPrint（`web_app_42`）请求获得权限：**只读您的相册（`photos:read`）**。」

这一步体现了 OAuth 最核心的安全隔离：**第三方客户端自始至终看不到用户密码、碰不到 MFA 验证码，也拿不到 Passkey。**

对于**原生移动 App**（[RFC 8252](https://www.rfc-editor.org/rfc/rfc8252)），此步骤**必须唤起操作系统浏览器**（iOS `ASWebAuthenticationSession`、Android `Chrome Custom Tabs`），**严禁使用内嵌 WebView**——既防止 App 注入脚本窃取密码，也能共享系统浏览器已有的 SSO 会话。

用户点击「同意」后，授权服务器立即生成极短效的授权码 `code`（有效期仅 **30–60 秒**），并在服务端写入强绑定记录，将 `code` 与 `client_id`、`redirect_uri`、`code_challenge`、`sub`、`scope`、`expires_at` 及 `used: false` 绑定在一起。

<figure class="oa21-step-fig">
  <div class="mfig-scroll"><svg class="mfig-svg" width="820" height="220" viewBox="0 0 820 220" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Step 3 User authentication and consent directly on Auth Server"><rect x="1" y="1" width="818" height="218" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.8"/><text x="22" y="22.5" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">STEP 03 // 用户登录认证与权限确认（CONSENT）</text><rect x="544" y="8" width="254" height="21" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1" stroke-dasharray="4 2"/><text x="671" y="22" text-anchor="middle" font-size="9" font-weight="700" letter-spacing="0.06em" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">前端通道 · 仅限授权服务器域名</text><line x1="20" y1="36" x2="800" y2="36" stroke="#DEDDD6" stroke-width="0.7"/><rect x="24" y="52" width="188" height="110" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9"/><text x="118" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">USER-AGENT</text><text x="118" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">用户／浏览器</text><text x="118" y="131" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">资源所有者</text><rect x="608" y="52" width="188" height="110" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.1"/><text x="702" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">AUTH SERVER</text><text x="702" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">授权服务器</text><text x="702" y="131" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">auth.example.com</text><text x="410" y="67" text-anchor="middle" font-size="10.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">1. 直接在 AS 域名登录（密码／Passkey／MFA）并点击同意</text><line x1="222" y1="81" x2="589" y2="81" stroke="#4A4944" stroke-width="1.4" stroke-dasharray="6 4"/><polygon points="589,76.5 598,81 589,85.5" fill="#4A4944"/><text x="410" y="96" text-anchor="middle" font-size="8.4" font-weight="500" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">原生 App 须调用系统浏览器 (RFC 8252) — 严禁内嵌 WebView</text><text x="410" y="126" text-anchor="middle" font-size="10.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">2. 授权服务器写入一次性 code 绑定记录（有效期 30–60 秒）</text><line x1="598" y1="140" x2="231" y2="140" stroke="#1C1C1A" stroke-width="1.4"/><polygon points="231,135.5 222,140 231,144.5" fill="#1C1C1A"/><text x="410" y="155" text-anchor="middle" font-size="8.4" font-weight="500" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">code → { client_id, redirect_uri, challenge, sub, used:false }</text><line x1="20" y1="178" x2="800" y2="178" stroke="#DEDDD6" stroke-width="0.7"/><text x="22" y="201" font-size="9.8" font-weight="600" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">安全铁律 // 第三方客户端自始至终接触不到用户密码、MFA 验证码或 Passkey。</text></svg></div>
  <figcaption><strong>STEP 03 流程图：</strong>用户直接在授权服务器域名完成身份认证与权限确认，服务端随即写入一次性 <code>code</code> 绑定记录。</figcaption>
</figure>

---

### Step 4：`302` 回调交付一次性授权码 `code`、`state` 与 `iss`（`RFC 9207`）

写入绑定记录后，授权服务器立即通过前端通道 `302 Found`，把浏览器重定向回精确匹配的 `redirect_uri`：

```http
HTTP/1.1 302 Found
Location: https://app.example.com/cb?code=SplxlOBeZQQYbYS6WxSbIA&state=x8K2mP9qR4vT1zW6nB3cL7&iss=https%3A%2F%2Fauth.example.com
Cache-Control: no-store
```

仔细观察回调 URL 里带回的三个参数：
- **`code`：**只能用一次、30–60 秒即过期的取件码。
- **`state`：**原样返回 Step 1 生成的随机值。
- **`iss`（[RFC 9207](https://www.rfc-editor.org/rfc/rfc9207)）：**明确声明由哪台授权服务器签发了这组 `code`（在 `draft-ietf-oauth-v2-1-16/17` 进一步强化，用于封杀多 IdP Mix-Up 混淆攻击）。

哪怕此时恶意浏览器扩展或被抢注的移动端自定义 URL Scheme 截获了 `code=SplxlOBe...`，**攻击者手上没有 Step 1 藏在客户端里的 `code_verifier`，依然换不到任何 Token！**

<figure class="oa21-step-fig">
  <div class="mfig-scroll"><svg class="mfig-svg" width="820" height="194" viewBox="0 0 820 194" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Step 4 Auth Server 302 callback redirect with code, state, and iss to Client"><rect x="1" y="1" width="818" height="192" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.8"/><text x="22" y="22.5" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">STEP 04 // 302 回调交付一次性授权码与 ISS</text><rect x="544" y="8" width="254" height="21" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1" stroke-dasharray="4 2"/><text x="671" y="22" text-anchor="middle" font-size="9" font-weight="700" letter-spacing="0.06em" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">前端通道 · 浏览器 302 回调</text><line x1="20" y1="36" x2="800" y2="36" stroke="#DEDDD6" stroke-width="0.7"/><rect x="24" y="52" width="188" height="86" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="0.9"/><text x="118" y="77" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#B3B0A4" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">CLIENT APP</text><text x="118" y="99" text-anchor="middle" font-size="12.5" font-weight="800" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">客户端应用</text><text x="118" y="119" text-anchor="middle" font-size="9.2" fill="#C9C7BD" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">app.example.com</text><rect x="608" y="52" width="188" height="86" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.1"/><text x="702" y="77" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">AUTH SERVER</text><text x="702" y="99" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">授权服务器</text><text x="702" y="119" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">auth.example.com</text><text x="410" y="75" text-anchor="middle" font-size="11" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">302 Found → https://app.example.com/cb（经由浏览器）</text><line x1="598" y1="94" x2="231" y2="94" stroke="#4A4944" stroke-width="1.4" stroke-dasharray="6 4"/><polygon points="231,89.5 222,94 231,98.5" fill="#4A4944"/><rect x="220" y="109" width="380" height="24" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="0.7"/><text x="410" y="124.5" text-anchor="middle" font-size="8.6" font-weight="600" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">?code=SplxlOBe... &amp;state=x8K2mP... &amp;iss=https://auth.example.com</text><line x1="20" y1="154" x2="800" y2="154" stroke="#DEDDD6" stroke-width="0.7"/><text x="22" y="176" font-size="9.8" font-weight="600" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">安全铁律 // 即使恶意程序截获 ?code=，没有客户端私藏的 code_verifier 也换不到 Token。</text></svg></div>
  <figcaption><strong>STEP 04 流程图：</strong>授权服务器经由浏览器 302 回调交付一次性 <code>code</code>、原样 <code>state</code> 与 RFC 9207 <code>iss</code> 标识。</figcaption>
</figure>

---

### Step 5：客户端在本地校验 `state`（防 CSRF）与 `iss`（防 Mix-Up）

当浏览器携带 `GET /cb?code=...&state=...&iss=...` 回到客户端时，**切勿急着拿 `code` 去换 Token！**客户端必须先在本地通过两道安全闸门：

1. **第一道闸门——防登录 CSRF（校验 `state`）：**用**常量时间比较函数**核对 `req.query.state` 是否等于当前会话里的 `oauth_state`，通过后立即销毁 `oauth_state` 防止重放。若不匹配立刻返回 `403 Forbidden`——意味着有人试图把外部授权码注入受害者会话。
2. **第二道闸门——防混淆攻击（校验 `iss`）：**核对 `req.query.iss` 是否严格等于本次流程最初发起目标的 `issuer`。即使系统接入多个 IdP 且其中一个被攻破，企图诱骗客户端把「诚实 IdP」签发的 `code` 送往「恶意 IdP」的 `/token`，该校验也会第一时间熔断。

<figure class="oa21-step-fig">
  <div class="mfig-scroll"><svg class="mfig-svg" width="820" height="196" viewBox="0 0 820 196" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Step 5 Client local verification of state and iss"><rect x="1" y="1" width="818" height="194" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.8"/><text x="22" y="22.5" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">STEP 05 // 客户端本地双闸门校验（防 CSRF + 防 MIX-UP）</text><rect x="544" y="8" width="254" height="21" fill="#E8E7E1" stroke="#8F8E88" stroke-width="0.9"/><text x="671" y="22" text-anchor="middle" font-size="9" font-weight="700" letter-spacing="0.06em" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">本地安全闸门 · 换票前必检</text><line x1="20" y1="36" x2="800" y2="36" stroke="#DEDDD6" stroke-width="0.7"/><rect x="24" y="52" width="224" height="88" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9"/><text x="136" y="73" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">CALLBACK QUERY</text><text x="136" y="97" text-anchor="middle" font-size="11.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">收到回调参数</text><text x="136" y="121" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">code · state · iss</text><rect x="290" y="52" width="240" height="88" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="0.9"/><text x="410" y="73" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.06em" fill="#B3B0A4" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">2 MANDATORY GATES</text><text x="410" y="97" text-anchor="middle" font-size="11.5" font-weight="800" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">核对 state 与 iss</text><text x="410" y="121" text-anchor="middle" font-size="9.2" fill="#DCDAD2" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">timingSafeEqual + RFC 9207</text><rect x="572" y="52" width="224" height="88" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.1"/><text x="684" y="73" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">OUTCOME</text><text x="684" y="97" text-anchor="middle" font-size="11.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">销毁 state → 放行</text><text x="684" y="121" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">不符即 403 立即中止</text><line x1="248" y1="96" x2="281" y2="96" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="281,91.5 290,96 281,100.5" fill="#1C1C1A"/><line x1="530" y1="96" x2="563" y2="96" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="563,91.5 572,96 563,100.5" fill="#1C1C1A"/><line x1="20" y1="156" x2="800" y2="156" stroke="#DEDDD6" stroke-width="0.7"/><text x="22" y="178" font-size="9.8" font-weight="600" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">安全铁律 // 比对 state 防登录 CSRF；比对 iss (RFC 9207) 防多 IdP 混淆攻击。</text></svg></div>
  <figcaption><strong>STEP 05 流程图：</strong>客户端在换票前先于本地完成 <code>state</code> 与 <code>iss</code> 双闸门校验，不符立即中止。</figcaption>
</figure>

---

### Step 6：切入后端通道直连 `POST /token`

现在来到整套协议最关键的分水岭：脱离公开浏览器，迈入上锁的密室！客户端直接建立**服务端到服务端的 TLS 连接（后端通道）**，请求授权服务器的 `token_endpoint`：

```http
POST /token HTTP/1.1
Host: auth.example.com
Content-Type: application/x-www-form-urlencoded
Authorization: Basic d2ViX2FwcF80MjpzZWNyZXQ=

grant_type=authorization_code
&code=SplxlOBeZQQYbYS6WxSbIA
&code_verifier=dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk
```

这条浏览器完全不可见的 TLS 直连请求，是整个流程中 `code_verifier` **唯一一次离开本地内存**的时刻。

三个专家级实战细节值得掌握：

1. **机密客户端认证升级：**传统做法使用 `client_secret_basic`（HTTP Basic 头）或 `client_secret_post`（表单正文——OAuth 2.1 要求授权服务器必须支持在请求正文接收凭据）。现代高敏后端强烈建议升级为非对称签名 **`private_key_jwt`**（[RFC 7523](https://www.rfc-editor.org/rfc/rfc7523)，以私钥现签 60 秒 JWT 断言）或 **双向 TLS（`mTLS`，[RFC 8705](https://www.rfc-editor.org/rfc/rfc8705)）**。公开客户端仅传 `client_id` 并凭 PKCE 自证身份。
2. **OAuth 2.0 → 2.1 的 `redirect_uri` 细节变更：**在 OAuth 2.0（RFC 6749 §4.1.3）中，若 `/authorize` 传过 `redirect_uri`，`POST /token` 必须重复携带；但在 **OAuth 2.1（`draft-ietf-oauth-v2-1-17`）**中，因强制 PKCE 已从密码学层面绑定授权码，**`/token` 请求已正式移除 `redirect_uri` 参数**！（兼容 2.0 的服务端对旧客户端仍需接受并校验该参数。）
3. **严格 TLS 与禁止缓存：**所有后端通道换票请求均须使用经过校验的 TLS 1.2+/1.3 并禁止中间缓存。

<figure class="oa21-step-fig">
  <div class="mfig-scroll"><svg class="mfig-svg" width="820" height="194" viewBox="0 0 820 194" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Step 6 Back-Channel POST /token from Client to Auth Server"><rect x="1" y="1" width="818" height="192" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.8"/><text x="22" y="22.5" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">STEP 06 // 切入后端通道直连 POST /token</text><rect x="544" y="8" width="254" height="21" fill="#1C1C1A"/><text x="671" y="22" text-anchor="middle" font-size="9" font-weight="700" letter-spacing="0.06em" fill="#F0EFEB" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">后端通道 · 服务器直连 TLS</text><line x1="20" y1="36" x2="800" y2="36" stroke="#DEDDD6" stroke-width="0.7"/><rect x="24" y="52" width="188" height="86" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="0.9"/><text x="118" y="77" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#B3B0A4" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">CLIENT APP</text><text x="118" y="99" text-anchor="middle" font-size="12.5" font-weight="800" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">客户端应用</text><text x="118" y="119" text-anchor="middle" font-size="9.2" fill="#C9C7BD" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">app.example.com</text><rect x="608" y="52" width="188" height="86" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.1"/><text x="702" y="77" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">AUTH SERVER</text><text x="702" y="99" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">授权服务器</text><text x="702" y="119" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">auth.example.com</text><text x="410" y="75" text-anchor="middle" font-size="11" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">POST /token（浏览器完全不可见 · 服务器直连 TLS）</text><line x1="222" y1="94" x2="589" y2="94" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="589,89.5 598,94 589,98.5" fill="#1C1C1A"/><rect x="220" y="109" width="380" height="24" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="0.7"/><text x="410" y="124.5" text-anchor="middle" font-size="8.6" font-weight="600" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">grant_type=authorization_code · code · code_verifier · Client Auth</text><line x1="20" y1="154" x2="800" y2="154" stroke="#DEDDD6" stroke-width="0.7"/><text x="22" y="176" font-size="9.8" font-weight="600" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">安全铁律 // code_verifier 唯一一次离开内存；OAuth 2.1 已从 /token 移除冗余 redirect_uri。</text></svg></div>
  <figcaption><strong>STEP 06 流程图：</strong>切入浏览器不可见的服务器直连 TLS 后端通道，将取件码（<code>code</code>）与私藏钥匙（<code>code_verifier</code>）一并提交至 <code>POST /token</code>。</figcaption>
</figure>

---

### Step 7：授权服务器重算 SHA-256、立即作废 `code` 并签发 Token

授权服务器收到 `POST /token` 后，原子化依次执行五步：

1. 查询 `code` 记录，确认未过期且 `code.client_id` 与已认证客户端一致。
2. **重放警报（RFC 6749 §4.1.2／RFC 9700）：**检查 `code.used`。一旦发现 `code.used === true`，意味着授权码被盗并遭二次重放！服务端不仅要拒绝请求，**还必须主动吊销此前由该 `code` 签发的全部 Access Token 与 Refresh Token**。
3. 原子标记 `code.used = true`，确保高并发竞态下也严格一次性消费。
4. 重新计算 `BASE64URL_NO_PAD(SHA256(ASCII(req.code_verifier)))`，并用**常量时间比较函数**（`crypto.timingSafeEqual`）比对数据库中的 `code.code_challenge`；只要差一个比特即刻返回 `HTTP 400 Bad Request`（`{"error": "invalid_grant"}`）。
5. 签发令牌并返回 `Cache-Control: no-store`：

```json
{
  "access_token": "eyJhbGciOiJFUzI1NiIsInR5cCI6ImF0K2p3dCIsImtpZCI6IjIwMjYtMTEifQ...",
  "token_type": "Bearer",
  "expires_in": 900,
  "refresh_token": "rt_v1_9a8f7c6e5d4b3a2918",
  "scope": "photos:read"
}
```

> **Draft-17 最新修订说明：**2026 年 10 月 31 日发布的 `draft-ietf-oauth-v2-1-17` 也终于解决了 RFC 6749 与 RFC 6750 长达十四年的字符集冲突，将 `access_token` 允许字符统一收敛至更严谨的 HTTP `token68` 语法，避免破坏 HTTP `Authorization` 请求头解析器。

<figure class="oa21-step-fig">
  <div class="mfig-scroll"><svg class="mfig-svg" width="820" height="194" viewBox="0 0 820 194" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Step 7 Auth Server verifies PKCE, burns code, and issues tokens to Client"><rect x="1" y="1" width="818" height="192" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.8"/><text x="22" y="22.5" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">STEP 07 // 重算 SHA-256 验算、作废 CODE 并签发 TOKEN</text><rect x="544" y="8" width="254" height="21" fill="#1C1C1A"/><text x="671" y="22" text-anchor="middle" font-size="9" font-weight="700" letter-spacing="0.06em" fill="#F0EFEB" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">后端通道 · 服务器直连 TLS</text><line x1="20" y1="36" x2="800" y2="36" stroke="#DEDDD6" stroke-width="0.7"/><rect x="24" y="52" width="188" height="86" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="0.9"/><text x="118" y="77" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#B3B0A4" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">CLIENT APP</text><text x="118" y="99" text-anchor="middle" font-size="12.5" font-weight="800" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">客户端应用</text><text x="118" y="119" text-anchor="middle" font-size="9.2" fill="#C9C7BD" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">app.example.com</text><rect x="608" y="52" width="188" height="86" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.1"/><text x="702" y="77" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">AUTH SERVER</text><text x="702" y="99" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">授权服务器</text><text x="702" y="119" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">auth.example.com</text><text x="410" y="75" text-anchor="middle" font-size="11" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">200 OK · 验算 SHA256(verifier)===challenge → 立即作废 code</text><line x1="598" y1="94" x2="231" y2="94" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="231,89.5 222,94 231,98.5" fill="#1C1C1A"/><rect x="220" y="109" width="380" height="24" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="0.7"/><text x="410" y="124.5" text-anchor="middle" font-size="8.6" font-weight="600" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">access_token (5–15m) · token_type · expires_in · refresh_token</text><line x1="20" y1="154" x2="800" y2="154" stroke="#DEDDD6" stroke-width="0.7"/><text x="22" y="176" font-size="9.8" font-weight="600" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">安全铁律 // 若已使用的 code 遭第二次重放，AS 须吊销此前由该 code 签发的全部 Token！</text></svg></div>
  <figcaption><strong>STEP 07 流程图：</strong>授权服务器重算 SHA-256 验算锁头、立即作废一次性 <code>code</code>，并经由私密 TLS 返回短效 Access Token 与可选 Refresh Token。</figcaption>
</figure>

---

### Step 8：调用资源服务器（`Bearer` vs. `DPoP`／`mTLS`）与验票策略

拿到 `access_token` 后，客户端通过 HTTP `Authorization` 请求头访问受保护 API（`https://api.example.com/v1/photos`）：

```http
GET /v1/photos HTTP/1.1
Host: api.example.com
Authorization: Bearer eyJhbGciOiJFUzI1NiIsInR5cCI6ImF0K2p3dCIsImtpZCI6IjIwMjYtMTEifQ...
```

**OAuth 2.1 绝对红线：**严禁通过 URL 查询参数传递 Access Token（`GET /v1/photos?access_token=...`）。查询参数会明文泄露到 Nginx／CDN 访问日志、链路追踪、浏览器历史与 `Referer` 请求头中！

#### 进阶防盗：发送者绑定令牌（`DPoP` RFC 9449 与 `mTLS` RFC 8705）

传统 **Bearer Token** 宛如现金「认票不认人」，谁盗走就能直接消费。若希望「就算令牌被窃也完全无法使用」，现代高敏 API 会启用**持有证明（Proof of Possession）**：

- **DPoP（[RFC 9449](https://www.rfc-editor.org/rfc/rfc9449)）：**连纯浏览器 SPA（借助不可导出的 Web Crypto `CryptoKey` 密钥对）与移动 App 都能落地！客户端换票与每次调 API 时，都用私钥对当前 HTTP 方法（`htm`）、目标 URL（`htu`）、Token 哈希（`ath`）、时间戳（`iat`）与随机 `jti` 现签一份 `DPoP:` JWT 头；授权服务器将公钥指纹（`cnf.jkt`）写入 Access Token。没有私钥，被盗令牌毫无用处！
- **双向 TLS（`mTLS`，[RFC 8705](https://www.rfc-editor.org/rfc/rfc8705)）：**将 Access Token 绑定至客户端 X.509 证书指纹（`cnf.x5t#S256`），是开放银行（FAPI）与内网微服务的黄金标准。

#### 资源服务器如何验票（`Opaque` vs. `JWT`）？

OAuth 刻意不限定 `access_token` 的内部格式，生产环境主要分为两派：

| 设计流派 | 资源服务器如何验票？ | 优点 | 权衡代价 |
| :--- | :--- | :--- | :--- |
| **不透明 Token（Opaque Reference）** | 纯随机高熵串，本身不含明文载荷。资源服务器走后端通道调用 AS 的 `POST /introspect`（[RFC 7662](https://www.rfc-editor.org/rfc/rfc7662)）。 | 支持即时吊销；不向外暴露内部字段。 | 未命中缓存的 API 请求需多一次内网调用（通常搭配短效 Redis 缓存）。 |
| **自包含 JWT**（[RFC 9068](https://www.rfc-editor.org/rfc/rfc9068)） | 带数字签名的 `header.payload.signature`（`ES256`／`RS256`）。资源服务器缓存 `jwks_uri` 公钥**本地离线验签**。 | 极速、零跨服务开销、轻松扩展至百万 QPS。 | 过期前难以即时吊销——因此 **JWT 有效期务必压短（5–15 分钟）**。 |

**每台资源服务器验签 JWT 不可遗漏的 6 道必检防线：**
1. **验证数字签名：**用匹配 `kid` 的缓存 JWKS 公钥验签，并**严格限定算法白名单**（拒绝 `alg: "none"`，防止将 RSA 公钥当 HMAC 密钥的算法混淆攻击）。
2. **验证 `typ`：**确认为 `at+jwt`（RFC 9068），防止 OIDC `id_token` 被混充为 `access_token`。
3. **验证 `iss`：**严格匹配受信任的授权服务器 Issuer。
4. **验证 `aud`：**必须包含**当前资源服务器自身标识**，防止为 API-A 签发的令牌被跨服务重放到 API-B。
5. **验证 `exp > now` 与 `nbf <= now`**（仅允许极小时钟偏移，如 ≤ 30 秒）。
6. **验证 `scope`／权限**（若启用 DPoP／mTLS，同步校验 `cnf.jkt` 或 `cnf.x5t#S256`）。

<figure class="oa21-step-fig">
  <div class="mfig-scroll"><svg class="mfig-svg" width="820" height="220" viewBox="0 0 820 220" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Step 8 Client calls Resource Server with Bearer or DPoP token and RS validates"><rect x="1" y="1" width="818" height="218" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.8"/><text x="22" y="22.5" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">STEP 08 // 携带 TOKEN 调用资源 API 与验票</text><rect x="544" y="8" width="254" height="21" fill="#1C1C1A"/><text x="671" y="22" text-anchor="middle" font-size="9" font-weight="700" letter-spacing="0.06em" fill="#F0EFEB" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">后端通道 · 仅限 HTTP 请求头</text><line x1="20" y1="36" x2="800" y2="36" stroke="#DEDDD6" stroke-width="0.7"/><rect x="24" y="52" width="188" height="110" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="0.9"/><text x="118" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#B3B0A4" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">CLIENT APP</text><text x="118" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">客户端应用</text><text x="118" y="131" text-anchor="middle" font-size="9.2" fill="#C9C7BD" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">app.example.com</text><rect x="608" y="52" width="188" height="110" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9"/><text x="702" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">RESOURCE API</text><text x="702" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">资源服务器</text><text x="702" y="131" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">api.example.com</text><text x="410" y="67" text-anchor="middle" font-size="10.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">1. GET /v1/photos（Authorization: Bearer / DPoP 请求头）</text><line x1="222" y1="81" x2="589" y2="81" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="589,76.5 598,81 589,85.5" fill="#1C1C1A"/><text x="410" y="96" text-anchor="middle" font-size="8.4" font-weight="500" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">严禁 ?access_token= URL 查询参数（OAuth 2.1 彻底禁止！）</text><text x="410" y="126" text-anchor="middle" font-size="10.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">2. 离线 JWKS 验签（JWT）或 /introspect（不透明）→ 200 OK</text><line x1="598" y1="140" x2="231" y2="140" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="231,135.5 222,140 231,144.5" fill="#1C1C1A"/><text x="410" y="155" text-anchor="middle" font-size="8.4" font-weight="500" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">sig(alg) · typ(at+jwt) · iss · aud · exp/nbf · scope · cnf.jkt</text><line x1="20" y1="178" x2="800" y2="178" stroke="#DEDDD6" stroke-width="0.7"/><text x="22" y="201" font-size="9.8" font-weight="600" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">安全铁律 // 结合 DPoP (RFC 9449) 或 mTLS 发送者绑定，即使 Token 被盗没有私钥也无法盗用。</text></svg></div>
  <figcaption><strong>STEP 08 流程图：</strong>客户端仅通过 <code>Authorization</code> 请求头调用受保护 API，资源服务器按令牌类型本地 JWKS 验签或调用 <code>/introspect</code>。</figcaption>
</figure>

---

### Step 9：Access Token 过期与 Refresh Token 轮换重用检测

由于 Access Token 刻意设得很短（5–15 分钟），过期收到 `401` 后，客户端通过后端通道调用 `POST /token`（`grant_type=refresh_token`），静默换发新票而不打断用户。

机密客户端的 Refresh Token 本就受后端认证保护；但对**公开客户端（SPA／原生 App）**而言，过去一张可复用 30 天的静态 Refresh Token 一旦泄露，攻击者便能悄无声息盗用整月！

**OAuth 2.1 下达铁令（吸收 RFC 9700 §4.14.2）：**签发给公开客户端的 Refresh Token 必须二选一：

1. **发送者绑定（Sender-Constrained）**（通过 DPoP 或 mTLS 绑死客户端密钥），**或者**
2. **一次性轮换＋重用检测（Rotation with Reuse Detection）：**
   - 每次客户端使用 `RT₁` 换票，授权服务器立刻将 `RT₁` 标为**已耗用**，并在同一 **令牌家族（`#F-901`）**下签发新一代 `RT₂`。
   - 假设攻击者悄悄复制了一份 `RT₁`。无论哪一方抢先刷新，家族都会推进到 `RT₂`；几分钟后，另一方必然拿旧的 `RT₁` 来换票，授权服务器立刻在「已耗用账本」撞见 `RT₁`——这直接证实令牌已被泄露复制！
   - **立即全族止损：**服务端绝不仅拒绝 `RT₁`，而是**立刻吊销整个令牌家族（`RT₁`、`RT₂` 与所有子令牌全员作废）**，第一时间锁出攻击者，合法用户重新登录即可恢复。
   - 依据 2026 年 8 月定稿的 **RFC 10017 §6.3.2.3**，浏览器端 Refresh Token 还必须设置**绝对最长有效期**与**空闲超时**，杜绝浏览器会话无限续期。

<figure class="oa21-step-fig">
  <div class="mfig-scroll"><svg class="mfig-svg" width="820" height="220" viewBox="0 0 820 220" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Step 9 Refresh Token Rotation between Client and Auth Server"><rect x="1" y="1" width="818" height="218" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.8"/><text x="22" y="22.5" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">STEP 09 // REFRESH TOKEN 轮换与重放全族吊销</text><rect x="544" y="8" width="254" height="21" fill="#1C1C1A"/><text x="671" y="22" text-anchor="middle" font-size="9" font-weight="700" letter-spacing="0.06em" fill="#F0EFEB" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">后端通道 · 家族 #F-901 追踪</text><line x1="20" y1="36" x2="800" y2="36" stroke="#DEDDD6" stroke-width="0.7"/><rect x="24" y="52" width="188" height="110" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="0.9"/><text x="118" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#B3B0A4" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">CLIENT APP</text><text x="118" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">客户端应用</text><text x="118" y="131" text-anchor="middle" font-size="9.2" fill="#C9C7BD" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">app.example.com</text><rect x="608" y="52" width="188" height="110" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.1"/><text x="702" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">AUTH SERVER</text><text x="702" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">授权服务器</text><text x="702" y="131" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">auth.example.com</text><text x="410" y="67" text-anchor="middle" font-size="10.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">1. POST /token（以 RT₁ 请求换发新令牌）</text><line x1="222" y1="81" x2="589" y2="81" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="589,76.5 598,81 589,85.5" fill="#1C1C1A"/><text x="410" y="96" text-anchor="middle" font-size="8.4" font-weight="500" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">当 15 分钟短效 access_token 过期时静默触发换票</text><text x="410" y="126" text-anchor="middle" font-size="10.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">2. 立即作废 RT₁ → 签发 AT₂ + RT₂（重放 RT₁ 即全族吊销！）</text><line x1="598" y1="140" x2="231" y2="140" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="231,135.5 222,140 231,144.5" fill="#1C1C1A"/><text x="410" y="155" text-anchor="middle" font-size="8.4" font-weight="500" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">RFC 10017：浏览器 RT 须加设绝对最长有效期与空闲超时</text><line x1="20" y1="178" x2="800" y2="178" stroke="#DEDDD6" stroke-width="0.7"/><text x="22" y="201" font-size="9.8" font-weight="600" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">安全铁律 // OAuth 2.1 强制公开客户端 RT 须「发送者绑定」或「一次性轮换＋重用检测」。</text></svg></div>
  <figcaption><strong>STEP 09 流程图：</strong>每次刷新均将家族 #F-901 由 <code>RT₁</code> 推进至 <code>RT₂</code>；一旦检测到已耗用世代遭重放，立刻触发全族连坐吊销。</figcaption>
</figure>

直接操作下方的状态模拟器体验这一警报机制：先点击一次「合法客户端换票」让 `RT_1` 轮换并进入已耗用账本，再点击「攻击者重放被窃的 `RT_1`」，观察授权服务器如何瞬间将整个家族 `#F-901` 连坐作废！

<section class="oa21-lab" data-oa21-rotation-lab data-lang="zh-hans" aria-labelledby="oa21-rot-lab-title">
  <div class="oa21-lab-head">
    <div>
      <span class="oa21-lab-kicker">交互状态模拟器 // REFRESH TOKEN 家族 #F-901</span>
      <h3 class="oa21-lab-title" id="oa21-rot-lab-title">亲眼见证「一次性轮换」如何把无声窃盗变成必响警报</h3>
      <p class="oa21-lab-sub">假设攻击者刚刚在后台悄悄复制了 <code>RT_1</code>。先正常刷新换票，再触发攻击者重放 <code>RT_1</code>，观察 OAuth 2.1 全族吊销机制。</p>
    </div>
    <span class="oa21-lab-badge">实时状态机</span>
  </div>
  <div class="oa21-btn-row">
    <button type="button" class="oa21-btn oa21-btn--primary" data-oa21-rot-refresh>1. 合法客户端换票（轮换）</button>
    <button type="button" class="oa21-btn" data-oa21-rot-replay>2. 攻击者重放被窃的 RT_1</button>
    <button type="button" class="oa21-btn" data-oa21-rot-reset>重置家族 #F-901</button>
  </div>
  <div class="oa21-ledger-grid">
    <div class="oa21-ledger-cell">
      <span class="oa21-section-label">当前有效世代 (ACTIVE RT)</span>
      <span class="oa21-ledger-val" data-oa21-rot-active>RT_1</span>
    </div>
    <div class="oa21-ledger-cell">
      <span class="oa21-section-label">已耗用账本（警报陷阱）</span>
      <span class="oa21-ledger-val" data-oa21-rot-spent>（暂无）</span>
    </div>
    <div class="oa21-ledger-cell">
      <span class="oa21-section-label">家族 #F-901 状态</span>
      <span class="oa21-ledger-val" data-oa21-rot-status>正常运行中 (ACTIVE)</span>
    </div>
  </div>
  <span class="oa21-section-label">授权服务器安全审计日志</span>
  <pre class="oa21-log-pre" data-oa21-rot-log>—</pre>
  <div class="oa21-lab-foot">
    <span>RFC 9700 §4.14.2 · RFC 10017 §6.3.2.3</span>
    <span>实战提示：不稳定移动网络常配合极短宽限期，或直接采用 DPoP 密钥绑定</span>
  </div>
</section>

---

## 3. 其他所有 OAuth 2.0／2.1 授权模式全解析（保留强化 vs. 永久移除）

并非所有系统都有人类坐在浏览器前。下面把全部其他官方授权模式也**逐一展开、配上专属流程图**——先看三大现役模式，再看被 OAuth 2.1 永久清理的两大历史隐患。

### 3.1 Client Credentials 授权（M2M 服务间调用 — OAuth 2.1 §4.2）

当夜间计费任务、CI/CD 流水线或后端微服务要以**自身服务身份**调用另一个 API（全程无人类用户参与）时，既不需要浏览器、没有 `/authorize` 跳转，也不需要 PKCE。

机密后端直接走后端通道调用 `POST /token`，通过 `private_key_jwt`（[RFC 7523](https://www.rfc-editor.org/rfc/rfc7523)）或 `mTLS`（[RFC 8705](https://www.rfc-editor.org/rfc/rfc8705)）完成认证：

```http
POST /token HTTP/1.1
Host: auth.example.com
Content-Type: application/x-www-form-urlencoded

grant_type=client_credentials
&client_assertion_type=urn:ietf:params:oauth:client-assertion-type:jwt-bearer
&client_assertion=eyJhbGciOiJFUzI1NiJ9...
&scope=invoices:write
```

授权服务器仅返回短效 `access_token`，按规范**不签发 `refresh_token`**（过期直接重新申请即可）。**铁律：**公开客户端（SPA、移动 App）严禁使用 Client Credentials，否则密钥放进前端等于全网公开。

<figure class="oa21-step-fig">
  <div class="mfig-scroll"><svg class="mfig-svg" width="820" height="220" viewBox="0 0 820 220" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Client Credentials M2M flow across Backend Worker, Auth Server, and Resource Server"><rect x="1" y="1" width="818" height="218" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.8"/><text x="22" y="22.5" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">授权模式 // CLIENT CREDENTIALS（M2M 服务间 · OAUTH 2.1 §4.2）</text><rect x="544" y="8" width="254" height="21" fill="#1C1C1A"/><text x="671" y="22" text-anchor="middle" font-size="9" font-weight="700" letter-spacing="0.06em" fill="#F0EFEB" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">纯后端通道 · 无人类介入</text><line x1="20" y1="36" x2="800" y2="36" stroke="#DEDDD6" stroke-width="0.7"/><rect x="20" y="52" width="152" height="110" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="0.9"/><text x="96" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#B3B0A4" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">M2M SERVICE</text><text x="96" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">后端微服务</text><text x="96" y="131" text-anchor="middle" font-size="9.2" fill="#C9C7BD" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">billing-worker-01</text><text x="253" y="69" text-anchor="middle" font-size="9.4" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">undefined</text><line x1="180" y1="82" x2="317" y2="82" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="317,77.5 326,82 317,86.5" fill="#1C1C1A"/><text x="253" y="97" text-anchor="middle" font-size="8.4" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">client_credentials + mTLS</text><text x="253" y="126" text-anchor="middle" font-size="9.4" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">undefined</text><line x1="326" y1="139" x2="189" y2="139" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="189,134.5 180,139 189,143.5" fill="#1C1C1A"/><text x="253" y="154" text-anchor="middle" font-size="8.4" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">不发 refresh_token</text><rect x="334" y="52" width="152" height="110" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.1"/><text x="410" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">AUTH SERVER</text><text x="410" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">授权服务器</text><text x="410" y="131" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">auth.example.com</text><text x="567" y="92" text-anchor="middle" font-size="9.6" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">调用微服务 API</text><line x1="494" y1="107" x2="631" y2="107" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="631,102.5 640,107 631,111.5" fill="#1C1C1A"/><text x="567" y="125" text-anchor="middle" font-size="8.6" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">aud + scoped permissions</text><rect x="648" y="52" width="152" height="110" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9"/><text x="724" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">RESOURCE API</text><text x="724" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">资源服务器</text><text x="724" y="131" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">api.example.com</text><line x1="20" y1="178" x2="800" y2="178" stroke="#DEDDD6" stroke-width="0.7"/><text x="22" y="201" font-size="9.8" font-weight="600" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">铁律 // 严格限定机密后端服务使用——绝对不可把 M2M 密钥写入前端或移动 App。</text></svg></div>
  <figcaption><strong>CLIENT CREDENTIALS（M2M）：</strong>纯后端通道服务间授权，无人类用户、无浏览器重定向，也不签发 Refresh Token。</figcaption>
</figure>

---

### 3.2 Device Authorization 授权（[RFC 8628](https://www.rfc-editor.org/rfc/rfc8628) — 智能电视、IoT 与终端 CLI）

智能电视、游戏主机、IoT 设备和远程 SSH CLI 工具（如 `gh auth login`）虽能联网，却缺乏本地浏览器或方便输入密码与 Passkey 的键盘。

Device Grant 的精妙之处在于把登录动作分流到**第二屏幕**（用户的手机或笔记本）：

1. **设备申请代码：**电视经由后端通道调用 `POST /device_authorization`，获取高熵秘密 `device_code`、便于人类输入的短码 `user_code`（如 `WDJB-MJHT`）、验证地址 `verification_uri`、有效期及轮询间隔 `interval`（如 `5` 秒）。
2. **屏幕展示提示：**电视在屏幕打印验证网址（或内含 `verification_uri_complete` 的二维码）与 `WDJB-MJHT`。
3. **手机完成强认证：**用户拿出手机——完整享受 Passkey、密码管理器与 MFA——访问验证页、输入 `WDJB-MJHT` 并点击批准。
4. **设备定时轮询 `/token`：**与此同时，电视每隔 `interval` 秒轮询 `POST /token`（`grant_type=urn:ietf:params:oauth:grant-type:device_code`）。批准前服务端返回 `400 {"error": "authorization_pending"}`；若轮询过频则返回 `slow_down`（强制增加 `+5` 秒退避）；批准后下一次轮询即返回 `200 OK` 与正式令牌。

> **远程钓鱼安全警示：**Device Grant 近年常被社工钓鱼滥用（攻击者诱骗受害者输入攻击者申请的 `user_code`）。批准页面务必清晰展示请求设备信息与防钓鱼提示。

<figure class="oa21-step-fig">
  <div class="mfig-scroll"><svg class="mfig-svg" width="820" height="220" viewBox="0 0 820 220" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Device Authorization Grant across Smart TV, Auth Server, and Phone Browser"><rect x="1" y="1" width="818" height="218" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.8"/><text x="22" y="22.5" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">授权模式 // DEVICE GRANT（RFC 8628 · 智能电视／CLI）</text><rect x="544" y="8" width="254" height="21" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1" stroke-dasharray="4 2"/><text x="671" y="22" text-anchor="middle" font-size="9" font-weight="700" letter-spacing="0.06em" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">跨设备 · 轮询 + 第二屏幕登录</text><line x1="20" y1="36" x2="800" y2="36" stroke="#DEDDD6" stroke-width="0.7"/><rect x="20" y="52" width="152" height="110" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="0.9"/><text x="96" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#B3B0A4" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">DEVICE / CLI</text><text x="96" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">智能电视／CLI</text><text x="96" y="131" text-anchor="middle" font-size="9.2" fill="#C9C7BD" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">无本地浏览器</text><text x="253" y="69" text-anchor="middle" font-size="9.4" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">1. 申请码 + 4. 定时轮询</text><line x1="180" y1="82" x2="317" y2="82" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="317,77.5 326,82 317,86.5" fill="#1C1C1A"/><text x="253" y="97" text-anchor="middle" font-size="8.4" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">device_code · slow_down</text><text x="253" y="126" text-anchor="middle" font-size="9.4" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">2. 短码 + 5. 签发 Token</text><line x1="326" y1="139" x2="189" y2="139" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="189,134.5 180,139 189,143.5" fill="#1C1C1A"/><text x="253" y="154" text-anchor="middle" font-size="8.4" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">WDJB-MJHT → AT + RT</text><rect x="334" y="52" width="152" height="110" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.1"/><text x="410" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">AUTH SERVER</text><text x="410" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">授权服务器</text><text x="410" y="131" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">auth.example.com</text><text x="567" y="92" text-anchor="middle" font-size="9.6" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">3. 手机输入 WDJB-MJHT</text><line x1="640" y1="107" x2="503" y2="107" stroke="#4A4944" stroke-width="1.4" stroke-dasharray="6 4"/><polygon points="503,102.5 494,107 503,111.5" fill="#4A4944"/><text x="567" y="125" text-anchor="middle" font-size="8.6" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">登录 + MFA + 批准</text><rect x="648" y="52" width="152" height="110" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9"/><text x="724" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">2ND DEVICE</text><text x="724" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">手机浏览器</text><text x="724" y="131" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">支持 Passkey / MFA</text><line x1="20" y1="178" x2="800" y2="178" stroke="#DEDDD6" stroke-width="0.7"/><text x="22" y="201" font-size="9.8" font-weight="600" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">安全警示 // 防范远程钓鱼：手机批准页面务必展示设备信息并提示「切勿输入他人发来的代码」。</text></svg></div>
  <figcaption><strong>DEVICE AUTHORIZATION GRANT（RFC 8628）：</strong>输入受限设备定时轮询 <code>/token</code>，同时由用户在手机浏览器完成 MFA／Passkey 批准。</figcaption>
</figure>

---

### 3.3 Token Exchange（[RFC 8693](https://www.rfc-editor.org/rfc/rfc8693) — 微服务委托与权限收敛）

设想上游**服务 A** 收到 Alice 的令牌（`aud: https://service-a.internal`），接下来需要代表 Alice 调用下游**服务 B**（`aud: https://service-b.internal`）。

此时绝不能把原令牌直接透传给服务 B——一来 `aud` 不匹配本就应被服务 B 拒绝，二来也会把服务 A 过大的权限暴露给下游。

借助 **Token Exchange**，服务 A 携带原 `subject_token` 调用 `POST /token`（`grant_type=urn:ietf:params:oauth:grant-type:token-exchange`）并指定目标 `audience=https://service-b.internal`，由授权服务器签发权限更窄、并以 `act`（Actor Claim）清晰记录「服务 A 代表 Alice 执行」的下游专用令牌。

<figure class="oa21-step-fig">
  <div class="mfig-scroll"><svg class="mfig-svg" width="820" height="220" viewBox="0 0 820 220" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Token Exchange flow from Service A through Auth Server to Service B"><rect x="1" y="1" width="818" height="218" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.8"/><text x="22" y="22.5" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">扩展模式 // TOKEN EXCHANGE（RFC 8693 · 微服务委托）</text><rect x="544" y="8" width="254" height="21" fill="#1C1C1A"/><text x="671" y="22" text-anchor="middle" font-size="9" font-weight="700" letter-spacing="0.06em" fill="#F0EFEB" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">后端通道 · 缩减 AUD 与权限</text><line x1="20" y1="36" x2="800" y2="36" stroke="#DEDDD6" stroke-width="0.7"/><rect x="20" y="52" width="152" height="110" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="0.9"/><text x="96" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#B3B0A4" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">UPSTREAM API</text><text x="96" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">上游服务 A</text><text x="96" y="131" text-anchor="middle" font-size="9.2" fill="#C9C7BD" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">aud: service-a</text><text x="253" y="69" text-anchor="middle" font-size="9.4" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">1. 提交 subject_token</text><line x1="180" y1="82" x2="317" y2="82" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="317,77.5 326,82 317,86.5" fill="#1C1C1A"/><text x="253" y="97" text-anchor="middle" font-size="8.4" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">audience=service-b</text><text x="253" y="126" text-anchor="middle" font-size="9.4" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">2. 换发下游专用票</text><line x1="326" y1="139" x2="189" y2="139" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="189,134.5 180,139 189,143.5" fill="#1C1C1A"/><text x="253" y="154" text-anchor="middle" font-size="8.4" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">aud:service-b + act:{sub:A}</text><rect x="334" y="52" width="152" height="110" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.1"/><text x="410" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">AUTH SERVER</text><text x="410" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">授权服务器</text><text x="410" y="131" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">auth.example.com</text><text x="567" y="92" text-anchor="middle" font-size="9.6" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">3. 携带窄权限票调用 B</text><line x1="494" y1="107" x2="631" y2="107" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="631,102.5 640,107 631,111.5" fill="#1C1C1A"/><text x="567" y="125" text-anchor="middle" font-size="8.6" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">保留「A 代表 Alice」轨迹</text><rect x="648" y="52" width="152" height="110" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9"/><text x="724" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">DOWNSTREAM</text><text x="724" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">下游服务 B</text><text x="724" y="131" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">aud: service-b</text><line x1="20" y1="178" x2="800" y2="178" stroke="#DEDDD6" stroke-width="0.7"/><text x="22" y="201" font-size="9.8" font-weight="600" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">价值 // 绝不直接透传上游 Token；通过 Token Exchange 换发目标明确、权限最小化的下游 Token。</text></svg></div>
  <figcaption><strong>TOKEN EXCHANGE（RFC 8693）：</strong>上游服务 A 向授权服务器换发目标受众明确、权限最小化的下游专用令牌，并保留完整 <code>act</code> 委托审计链路。</figcaption>
</figure>

---

### 3.4 ✕ Implicit 隐式授权（`response_type=token`）— OAuth 2.1 已永久移除

2012 年浏览器对 CORS 支持尚不成熟，当时的隐式授权跳过授权码与后端通道，直接把**真实可用的 `access_token` 塞进浏览器重定向 URL 的 `#fragment`**：

```http
HTTP/1.1 302 Found
Location: https://spa.example.com/cb#access_token=eyJhbGciOiJFUzI1NiJ9.LIVE_TOKEN...&token_type=Bearer
```

四大结构性致命伤让 OAuth 2.1 与 RFC 9700 §2.1.2 彻底移除了它：
1. **零接收者校验：**授权服务器无从确认到底是谁拿走了 `#access_token`，直接敞开 **Access Token 注入攻击**大门。
2. **URL 全方位暴露：**Bearer Token 明文落入浏览器历史、云同步标签页、扩展插件与任何可读 `window.location.hash` 的第三方脚本。
3. **Open Redirector 灾难链：**只要站点任意一处存在开放重定向漏洞，浏览器跳转时会把 `#fragment` 原封不动带往 `attacker.com`。
4. **无 Refresh Token 且隐藏 iframe 续期已瘫痪：**现代浏览器屏蔽第三方 Cookie 后，旧式静默 iframe 续期早已全面失效。

*（补充：OAuth 2.1 移除 `response_type=token` 不影响 OIDC 的 `response_type=id_token`，但即便在 OIDC 场景，现代也统一首选 Authorization Code + PKCE。）*

<figure class="oa21-step-fig">
  <div class="mfig-scroll"><svg class="mfig-svg" width="820" height="194" viewBox="0 0 820 194" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Removed Implicit Grant exposing access_token in URL fragment"><rect x="1" y="1" width="818" height="192" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.8"/><text x="22" y="22.5" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">2.1 已永久移除 // IMPLICIT 隐式授权（RESPONSE_TYPE=TOKEN）</text><rect x="544" y="8" width="254" height="21" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="1.4"/><text x="671" y="22" text-anchor="middle" font-size="9" font-weight="800" letter-spacing="0.06em" fill="#F0EFEB" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">已移除 · TOKEN 裸露于地址栏</text><line x1="20" y1="36" x2="800" y2="36" stroke="#DEDDD6" stroke-width="0.7"/><rect x="24" y="52" width="188" height="86" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9"/><text x="118" y="77" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">LEGACY SPA</text><text x="118" y="99" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">旧版浏览器 SPA</text><text x="118" y="119" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">spa.example.com/cb</text><rect x="608" y="52" width="188" height="86" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.1"/><text x="702" y="77" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">AUTH SERVER</text><text x="702" y="99" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">授权服务器</text><text x="702" y="119" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">auth.example.com</text><text x="410" y="75" text-anchor="middle" font-size="11" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">✕ 302 直接把真实的 Access Token 裸露丢进 #fragment！</text><line x1="598" y1="94" x2="231" y2="94" stroke="#1C1C1A" stroke-width="1.4" stroke-dasharray="5 2"/><polygon points="231,89.5 222,94 231,98.5" fill="#1C1C1A"/><rect x="220" y="109" width="380" height="24" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="0.7"/><text x="410" y="124.5" text-anchor="middle" font-size="8.6" font-weight="600" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">https://spa.example.com/cb#access_token=eyJ... (NO Back-Channel!)</text><line x1="20" y1="154" x2="800" y2="154" stroke="#DEDDD6" stroke-width="0.7"/><text x="22" y="176" font-size="9.8" font-weight="600" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">移除原因 // 泄露至历史记录、扩展与开放重定向；零接收者校验；无 RT 且静默 iframe 已瘫痪。</text></svg></div>
  <figcaption><strong>已移除 — IMPLICIT 隐式授权：</strong>直接将真实的 Bearer Token 裸露在前端通道 <code>#fragment</code>，毫无后端通道与接收者保护。</figcaption>
</figure>

---

### 3.5 ✕ Resource Owner Password Credentials（`grant_type=password`／ROPC）— OAuth 2.1 已永久移除

ROPC 要求用户把账号与主密码直接输入第三方客户端的表单中，再由客户端 `POST /token`。

OAuth 2.1 永久移除它的三大原因：
1. **彻底背离委托授权初衷：**每个客户端都能接触、记录甚至泄露用户主密码。
2. **与现代强认证全面冲突：**与 MFA、Passkey（WebAuthn）、硬件安全密钥、Magic Link、企业 SSO 全面不兼容。
3. **免费培训钓鱼受害者：**让用户习惯把主密码随意粘贴进任意第三方表单。

<figure class="oa21-step-fig">
  <div class="mfig-scroll"><svg class="mfig-svg" width="820" height="220" viewBox="0 0 820 220" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Removed ROPC Password Grant exposing raw user credentials to Client"><rect x="1" y="1" width="818" height="218" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.8"/><text x="22" y="22.5" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">2.1 已永久移除 // ROPC 密码模式（GRANT_TYPE=PASSWORD）</text><rect x="544" y="8" width="254" height="21" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="1.4"/><text x="671" y="22" text-anchor="middle" font-size="9" font-weight="800" letter-spacing="0.06em" fill="#F0EFEB" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">已移除 · 主密码交给第三方</text><line x1="20" y1="36" x2="800" y2="36" stroke="#DEDDD6" stroke-width="0.7"/><rect x="20" y="52" width="152" height="110" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9"/><text x="96" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">USER-AGENT</text><text x="96" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">用户／浏览器</text><text x="96" y="131" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">资源所有者</text><text x="253" y="92" text-anchor="middle" font-size="9.6" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">✕ 直接输入主密码！</text><line x1="180" y1="107" x2="317" y2="107" stroke="#1C1C1A" stroke-width="1.4" stroke-dasharray="5 2"/><polygon points="317,102.5 326,107 317,111.5" fill="#1C1C1A"/><text x="253" y="125" text-anchor="middle" font-size="8.6" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">第三方看光账密</text><rect x="334" y="52" width="152" height="110" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="0.9"/><text x="410" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#B3B0A4" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">CLIENT APP</text><text x="410" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">客户端应用</text><text x="410" y="131" text-anchor="middle" font-size="9.2" fill="#C9C7BD" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">app.example.com</text><text x="567" y="92" text-anchor="middle" font-size="9.6" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">✕ 代传账密换票</text><line x1="494" y1="107" x2="631" y2="107" stroke="#1C1C1A" stroke-width="1.4" stroke-dasharray="5 2"/><polygon points="631,102.5 640,107 631,111.5" fill="#1C1C1A"/><text x="567" y="125" text-anchor="middle" font-size="8.6" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">grant_type=password</text><rect x="648" y="52" width="152" height="110" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.1"/><text x="724" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">AUTH SERVER</text><text x="724" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">授权服务器</text><text x="724" y="131" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">auth.example.com</text><line x1="20" y1="178" x2="800" y2="178" stroke="#DEDDD6" stroke-width="0.7"/><text x="22" y="201" font-size="9.8" font-weight="600" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">移除原因 // 彻底破坏委托授权初衷、不兼容 Passkey／MFA／SSO，更诱导用户乱交主密码。</text></svg></div>
  <figcaption><strong>已移除 — ROPC 密码模式：</strong>让第三方客户端直接经手用户主密码，彻底破坏 OAuth 隔离边界并阻断 MFA／Passkey。</figcaption>
</figure>

---

## 4. OAuth 2.0 → OAuth 2.1 完整整合与安全差异对照表

由 Dick Hardt、Aaron Parecki 与 Torsten Lodderstedt 主编的 **OAuth 2.1（`draft-ietf-oauth-v2-1-17`，2026 年 10 月 31 日发布）**，目前正处于 IETF OAuth 工作组送交 IESG 终审前的最后阶段。它并非不兼容的 OAuth 3.0，而是将 **6 份核心 RFC**（RFC 6749、RFC 6750、RFC 7636、RFC 8252、RFC 9700、RFC 10017）无缝收敛为同一份现代安全基线。

<figure class="mfig-fig">
  <figcaption>
    <div class="mfig-tag">规范演进总览 // 2012 → 2026</div>
    <div class="mfig-fig-title">OAuth 2.1 如何将十四年分散的 OAuth 2.0 安全 RFC 淬炼为一套防御基线</div>
    <p class="mfig-fig-sub">六项强制收紧规则将 2012–2026 的庞大 RFC 生态过滤为三大核心授权，同时永久剔除 Implicit 与 ROPC。</p>
  </figcaption>
  <div class="mfig-scroll">
    <svg class="mfig-svg" width="760" height="420" viewBox="0 0 760 420" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="OAuth 2.0 to OAuth 2.1 specification consolidation and grant evolution map">
  <rect x="1" y="1" width="758" height="418" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.7"/>
  <text x="20" y="25" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">规范整合全景 // OAUTH 2.0 (2012) + 6 大 RFC → OAUTH 2.1 (DRAFT-IETF-OAUTH-V2-1-17)</text>
  <line x1="20" y1="36" x2="740" y2="36" stroke="#DEDDD6" stroke-width="0.7"/>
  <text x="20" y="60" font-size="10" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">OAUTH 2.0 演进家族（2012–2026）</text>
  <text x="318" y="60" font-size="10" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">OAUTH 2.1 强制收紧</text>
  <text x="530" y="60" font-size="10" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">OAUTH 2.1 最终版图</text>
  <rect x="20" y="76" width="268" height="44" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.8"/>
  <text x="30" y="93" font-size="10" font-weight="800" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">RFC 6749 (2012)</text>
  <text x="30" y="110" font-size="9.2" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">核心 4 种授权（Auth Code / Implicit / ROPC / M2M）</text>
  <rect x="20" y="130" width="268" height="44" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.8"/>
  <text x="30" y="147" font-size="10" font-weight="800" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">RFC 6750 (2012)</text>
  <text x="30" y="164" font-size="9.2" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">Bearer Token 传输（曾允许 ?access_token 查询）</text>
  <rect x="20" y="184" width="268" height="44" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.8"/>
  <text x="30" y="201" font-size="10" font-weight="800" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">RFC 7636 (2015)</text>
  <text x="30" y="218" font-size="9.2" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">PKCE 扩展规范（S256 与 plain）</text>
  <rect x="20" y="238" width="268" height="44" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.8"/>
  <text x="30" y="255" font-size="10" font-weight="800" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">RFC 8252 (2017)</text>
  <text x="30" y="272" font-size="9.2" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">原生 App 规范（强制使用系统浏览器）</text>
  <rect x="20" y="292" width="268" height="44" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="0.8"/>
  <text x="30" y="309" font-size="10" font-weight="800" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">RFC 9700 (2025)</text>
  <text x="30" y="326" font-size="9.2" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">OAuth 2.0 安全最佳实践（BCP 240）</text>
  <rect x="20" y="346" width="268" height="44" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="0.8"/>
  <text x="30" y="363" font-size="10" font-weight="800" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">RFC 10017 (2026)</text>
  <text x="30" y="380" font-size="9.2" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">浏览器应用规范（BCP 212 · 优先采用 BFF）</text>
  <line x1="288" y1="234" x2="310" y2="234" stroke="#1C1C1A" stroke-width="1.3"/>
  <polygon points="310,230 318,234 310,238" fill="#1C1C1A"/>
  <rect x="318" y="84" width="182" height="38" fill="#1C1C1A"/>
  <text x="328" y="107" font-size="9.5" font-weight="700" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">1 · 全面强制 PKCE (S256)</text>
  <rect x="318" y="135" width="182" height="38" fill="#1C1C1A"/>
  <text x="328" y="158" font-size="9.5" font-weight="700" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">2 · redirect_uri 精确比对</text>
  <rect x="318" y="186" width="182" height="38" fill="#1C1C1A"/>
  <text x="328" y="209" font-size="9.5" font-weight="700" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">3 · 禁止 URL 携带 Bearer</text>
  <rect x="318" y="237" width="182" height="38" fill="#1C1C1A"/>
  <text x="328" y="260" font-size="9.5" font-weight="700" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">4 · 公开 RT 轮换或绑定</text>
  <rect x="318" y="288" width="182" height="38" fill="#1C1C1A"/>
  <text x="328" y="311" font-size="9.5" font-weight="700" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">5 · 移除 PKCE plain 方法</text>
  <rect x="318" y="339" width="182" height="38" fill="#1C1C1A"/>
  <text x="328" y="362" font-size="9.5" font-weight="700" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">6 · /token 移除 redirect_uri</text>
  <line x1="500" y1="168" x2="522" y2="168" stroke="#1C1C1A" stroke-width="1.3"/>
  <polygon points="522,164 530,168 522,172" fill="#1C1C1A"/>
  <line x1="500" y1="336" x2="522" y2="336" stroke="#8F8E88" stroke-width="1.2" stroke-dasharray="4 3"/>
  <polygon points="522,332 530,336 522,340" fill="#8F8E88"/>
  <rect x="530" y="76" width="210" height="190" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.1"/>
  <text x="542" y="94" font-size="8.8" font-weight="800" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">保留并强化的授权模式</text>
  <line x1="542" y1="101" x2="728" y2="101" stroke="#C6C5BF" stroke-width="0.7"/>
  <text x="542" y="120" font-size="10" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">• Auth Code + PKCE (S256)</text>
  <text x="542" y="151" font-size="10" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">• Client Credentials (M2M)</text>
  <text x="542" y="182" font-size="10" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">• Refresh Token（强化版）</text>
  <text x="542" y="213" font-size="10" font-weight="500" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">• + 扩展：Device (RFC 8628)</text>
  <text x="542" y="244" font-size="10" font-weight="500" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">• + 扩展：Token Exch. (8693)</text>
  <rect x="530" y="284" width="210" height="106" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1.0" stroke-dasharray="5 3"/>
  <text x="542" y="302" font-size="8.8" font-weight="800" letter-spacing="0.06em" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">永久移除的危险授权</text>
  <line x1="542" y1="308" x2="728" y2="308" stroke="#C6C5BF" stroke-width="0.7"/>
  <text x="542" y="326" font-size="9.4" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">✕ Implicit (response_type=token)</text>
  <text x="542" y="356" font-size="9.4" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">✕ ROPC (grant_type=password)</text>
</svg>
  </div>
</figure>

| 对比维度 | OAuth 2.0（`RFC 6749`／`RFC 6750`，2012） | OAuth 2.1（`draft-ietf-oauth-v2-1-17`，2026 年 10 月） | 规范依据 |
| :--- | :--- | :--- | :--- |
| **PKCE（`code_challenge`）** | 2015 年追加的可选扩展；允许弱 `plain` | **所有 Auth Code 客户端强制启用（仅限 `S256`）；正式移除 `plain`**\* | RFC 7636 · RFC 9700 · OAuth 2.1 §4.1 |
| **`redirect_uri` 匹配规则** | 允许前缀／通配符匹配 | **强制逐字符精确匹配**（仅 RFC 8252 原生本地 loopback 端口例外） | RFC 9700 §4.1.3 · RFC 8252 |
| **Implicit（`response_type=token`）** | 核心授权模式之一 | **永久移除** | RFC 9700 §2.1.2 · OAuth 2.1 §10.1 |
| **ROPC（`grant_type=password`）** | 核心授权模式之一 | **永久移除** | RFC 9700 §2.4 · OAuth 2.1 |
| **URL 查询参数携带 Token** | 曾允许 `?access_token=...`（RFC 6750 §2.3） | **严厉禁止**——仅限 `Authorization` 请求头 | RFC 9700 §4.3.2 |
| **公开客户端 Refresh Token** | 常见可复用的长效静态 RT | **强制「发送者绑定（DPoP／mTLS）」或「一次性轮换＋重用检测」** | RFC 9700 §4.14.2 |
| **浏览器 Refresh Token 寿命** | 无强制规定 | **新增绝对最长有效期与空闲超时约束** | RFC 10017 §6.3.2.3 |
| **`POST /token` 中的 `redirect_uri`** | 若 `/authorize` 传了就必传 | **从 `/token` 请求正式移除**（由 PKCE 绑定；兼容服务端仍可支持 2.0） | OAuth 2.1 §10.2 |
| **请求正文传递客户端凭据** | 服务端可选支持 | **授权服务器必须支持**在请求正文中接收客户端凭据 | OAuth 2.1 §2.4 |
| **防 Mix-Up（`iss` 参数）** | RFC 6749 未定义 | **整合 RFC 9207 `iss` 参数**于授权回调 | RFC 9207 · RFC 9700 |
| **Access Token 字符集** | RFC 6749 与 RFC 6750 ABNF 语法冲突 | 统一收敛为更严谨的 HTTP **`token68`** 字符集（`draft-17`） | `draft-ietf-oauth-v2-1-17` |

<div class="oa21-callout">
  <span class="oa21-callout-kicker">规范精确注释 // DRAFT-IETF-OAUTH-V2-1 唯一的极窄 PKCE 例外条件</span>
  <p><strong>*</strong>OAuth 2.1 对<em>所有</em>客户端（包括后端机密客户端！）强制要求 PKCE，除非<strong>同时满足以下两个条件</strong>：（1）客户端为<strong>机密客户端</strong>，且（2）授权服务器在该特定部署与具体请求中，有<strong>合理确信（reasonable assurance）</strong>客户端正确实现了 OpenID Connect 的 <strong><code>nonce</code></strong> 校验机制。即便同时满足，草案仍明确<strong>强烈推荐（RECOMMENDED）开启 PKCE</strong>——因为 OIDC <code>nonce</code> 只能在客户端「已换出令牌后」事后拒绝，而 PKCE 能让授权服务器在 <code>/token</code> 端点<strong>事前直接拦截、拒绝签发任何令牌！</strong></p>
</div>

---

## 5. 六大真实世界 OAuth 攻防直接展开对照

为了让刚学过的每个参数都形成肌肉记忆，我们把历史上最经典的**六大 OAuth 实战攻击**全部直接展开在页面上，左边看「裸跑 OAuth 2.0 如何失守」，右边看「OAuth 2.1 用哪条强制断言把漏洞焊死」。

<div class="oa21-attack-block">
  <div class="oa21-attack-head">
    <h3 class="oa21-attack-title">攻击 01 · 授权码截获攻击（Authorization Code Interception）</h3>
    <span class="oa21-attack-step">漏洞触发步骤：STEP 4 → STEP 6</span>
  </div>
  <div class="oa21-threat-grid">
    <div class="oa21-threat-card">
      <span class="oa21-threat-kicker">裸跑 OAUTH 2.0（RFC 6749）— 攻击如何得手</span>
      <h4>恶意 App 截获 <code>code</code> 后直接换出 Token</h4>
      <p>在移动操作系统上，恶意 App 可抢注与正版 App 相同的自定义 URI Scheme（<code>myapp://cb</code>）。当授权服务器回调 <code>?code=Splx...</code> 时，恶意 App 截获授权码直接 POST 至 <code>/token</code>——由于公开客户端无 <code>client_secret</code> 且未启 PKCE，服务端会直接签发 Access Token。</p>
    </div>
    <div class="oa21-threat-card oa21-threat-card--ink">
      <span class="oa21-threat-kicker">OAUTH 2.1（DRAFT-17）+ RFC 9700 — 强制防御</span>
      <h4>强制 PKCE（<code>S256</code>）用密码学将授权码锁死给原始发起方</h4>
      <p>OAuth 2.1 强制在 <code>/authorize</code> 发送 <code>code_challenge = BASE64URL(SHA256(code_verifier))</code>（移除 <code>plain</code>），换票时须提交原版 <code>code_verifier</code>。盗走 <code>?code=</code> 的恶意 App 没有钥匙，请求 <code>/token</code> 直接返回 <code>400 invalid_grant</code>。</p>
    </div>
  </div>
  <div class="oa21-assert-bar">必备断言：timingSafeEqual(BASE64URL(SHA256(ASCII(req.code_verifier))), stored.code_challenge) === true</div>
</div>

<div class="oa21-attack-block">
  <div class="oa21-attack-head">
    <h3 class="oa21-attack-title">攻击 02 · 登录 CSRF 与账号绑定劫持</h3>
    <span class="oa21-attack-step">漏洞触发步骤：STEP 4 → STEP 5</span>
  </div>
  <div class="oa21-threat-grid">
    <div class="oa21-threat-card">
      <span class="oa21-threat-kicker">裸跑 OAUTH 2.0（RFC 6749）— 攻击如何得手</span>
      <h4>攻击者把自己的授权码强行注入受害者会话</h4>
      <p>攻击者先用自己账号走完授权、在拿到 <code>/cb?code=ATTACKER_CODE</code> 时停住，再诱骗已登录受害者的浏览器加载该回调 URL。若客户端未做会话绑定，就会把攻击者外部账号误绑进受害者会话，致使受害者数据流向攻击者。</p>
    </div>
    <div class="oa21-threat-card oa21-threat-card--ink">
      <span class="oa21-threat-kicker">OAUTH 2.1（DRAFT-17）+ RFC 9700 — 强制防御</span>
      <h4>绑定浏览器会话的 PKCE + 一次性 <code>state</code> 双重校验</h4>
      <p>客户端在跳转前把不可预测的 <code>state</code> 与 <code>code_verifier</code> 存入受害者的 <code>HttpOnly; SameSite</code> 会话。当外部 <code>ATTACKER_CODE</code> 被注入时，受害者本地既无匹配 <code>state</code> 也无攻击者的 <code>code_verifier</code>，客户端与 AS 双重拦截。</p>
    </div>
  </div>
  <div class="oa21-assert-bar">必备断言：timingSafeEqual(req.query.state, session.oauth_state) &amp;&amp; PKCE_bound_to_user_agent_session</div>
</div>

<div class="oa21-attack-block">
  <div class="oa21-attack-head">
    <h3 class="oa21-attack-title">攻击 03 · 多 IdP 授权服务器 Mix-Up 混淆攻击</h3>
    <span class="oa21-attack-step">漏洞触发步骤：STEP 4 → STEP 5</span>
  </div>
  <div class="oa21-threat-grid">
    <div class="oa21-threat-card">
      <span class="oa21-threat-kicker">裸跑 OAUTH 2.0（RFC 6749）— 攻击如何得手</span>
      <h4>客户端误把诚实 IdP 的授权码送给恶意 IdP</h4>
      <p>当客户端接入多个 IdP 并共用同一条 <code>redirect_uri</code> 时，被攻破的 IdP-Evil 可在登录途中悄悄把浏览器重定向至诚实 IdP-Good。待 IdP-Good 返回 <code>?code=GOOD_CODE</code>，客户端误以为来自 IdP-Evil，竟把 <code>GOOD_CODE</code> 连同 <code>code_verifier</code> 拱手送到 IdP-Evil 的 <code>/token</code>！</p>
    </div>
    <div class="oa21-threat-card oa21-threat-card--ink">
      <span class="oa21-threat-kicker">OAUTH 2.1（DRAFT-17）+ RFC 9207 — 强制防御</span>
      <h4>核对回调 <code>iss</code> 参数（或为每个 AS 配置专属 <code>redirect_uri</code>）</h4>
      <p>RFC 9207 与 OAuth 2.1 在授权回调中附带 <code>iss=https://honest-idp.example</code>。客户端换票前先核对 <code>req.query.iss === session.expected_issuer</code>；一旦发现 <code>honest-idp !== evil-idp</code> 立刻熔断，毫发无损。</p>
    </div>
  </div>
  <div class="oa21-assert-bar">必备断言：req.query.iss === session.expected_as_issuer // RFC 9207（或为每个 AS 配置独立 redirect_uri）</div>
</div>

<div class="oa21-attack-block">
  <div class="oa21-attack-head">
    <h3 class="oa21-attack-title">攻击 04 · 通配符 <code>redirect_uri</code> 与 Open Redirector 窃码</h3>
    <span class="oa21-attack-step">漏洞触发步骤：STEP 2 → STEP 4</span>
  </div>
  <div class="oa21-threat-grid">
    <div class="oa21-threat-card">
      <span class="oa21-threat-kicker">裸跑 OAUTH 2.0（RFC 6749）— 攻击如何得手</span>
      <h4>前缀匹配叠加路径穿越，将授权码转送至 <code>evil.com</code></h4>
      <p>RFC 6749 曾允许前缀或通配符匹配（<code>https://app.example.com/*</code>）。攻击者把 <code>redirect_uri</code> 指向站内开放重定向或路径穿越（<code>/cb/../go?next=https://evil.com</code>），诱导授权服务器把 <code>?code=</code>（或旧版 <code>#access_token=</code>）顺着跳转或 <code>Referer</code> 送往攻击者服务器。</p>
    </div>
    <div class="oa21-threat-card oa21-threat-card--ink">
      <span class="oa21-threat-kicker">OAUTH 2.1（DRAFT-17）+ RFC 9700 — 强制防御</span>
      <h4>严格逐字节精确比对 <code>redirect_uri</code>（零通配符）</h4>
      <p>OAuth 2.1 与 RFC 9700 §4.1.3 要求 <code>redirect_uri</code> 逐字符完全匹配（仅 RFC 8252 原生 App 本地 loopback 端口例外）。任何多余路径、查询参数或子域名篡改都会直接在 AS 报错，绝不重定向。</p>
    </div>
  </div>
  <div class="oa21-assert-bar">必备断言：registered_redirect_uris.includes(req.query.redirect_uri) // 严格逐字精确比对</div>
</div>

<div class="oa21-attack-block">
  <div class="oa21-attack-head">
    <h3 class="oa21-attack-title">攻击 05 · 长效 Refresh Token 被盗重放</h3>
    <span class="oa21-attack-step">漏洞触发步骤：STEP 9（续期生命周期）</span>
  </div>
  <div class="oa21-threat-grid">
    <div class="oa21-threat-card">
      <span class="oa21-threat-kicker">裸跑 OAUTH 2.0（RFC 6749）— 攻击如何得手</span>
      <h4>静态可复用 RT 让攻击者悄无声息盗用数月</h4>
      <p>传统 OAuth 2.0 常向公开客户端签发 30–90 天可复用的静态 Refresh Token。一旦被 XSS 或备份泄露复制一份，攻击者未来数月都能在后台持续换发新 Access Token，无人察觉。</p>
    </div>
    <div class="oa21-threat-card oa21-threat-card--ink">
      <span class="oa21-threat-kicker">OAUTH 2.1（DRAFT-17）+ RFC 10017 — 强制防御</span>
      <h4>发送者绑定（DPoP／mTLS）或一次性轮换＋全族吊销</h4>
      <p>OAuth 2.1 强制公开客户端的 Refresh Token 必须绑定私钥（DPoP RFC 9449／mTLS RFC 8705）或采用一次性轮换，一旦检测到旧 RT 重放立刻吊销整个家族；RFC 10017 同时增加浏览器绝对有效期与空闲超时上限。</p>
    </div>
  </div>
  <div class="oa21-assert-bar">必备断言：rt.bound_to_sender_key (DPoP/mTLS) || (rt.one_time_use &amp;&amp; onReuse(revokeFamily(rt.family_id)))</div>
</div>

<div class="oa21-attack-block">
  <div class="oa21-attack-head">
    <h3 class="oa21-attack-title">攻击 06 · URL 查询参数携带 Bearer Token 泄露</h3>
    <span class="oa21-attack-step">漏洞触发步骤：STEP 8（调用资源 API）</span>
  </div>
  <div class="oa21-threat-grid">
    <div class="oa21-threat-card">
      <span class="oa21-threat-kicker">裸跑 OAUTH 2.0（RFC 6750 §2.3）— 攻击如何得手</span>
      <h4><code>?access_token=</code> 明文落入日志、代理与 Referer</h4>
      <p>旧版 RFC 6750 §2.3 曾允许在 URL 查询参数中传输令牌（<code>GET /api/me?access_token=eyJ...</code>），导致 Nginx／CDN 访问日志、APM 追踪、浏览器历史记录与外链 <code>Referer</code> 请求头全部明文记录真实凭据。</p>
    </div>
    <div class="oa21-threat-card oa21-threat-card--ink">
      <span class="oa21-threat-kicker">OAUTH 2.1（DRAFT-17）+ RFC 10017 — 强制防御</span>
      <h4>彻底禁止 URL 携带 Token — 仅限 <code>Authorization</code> 请求头 + BFF</h4>
      <p>OAuth 2.1 与 RFC 9700 §4.3.2 全面禁止在 URI 查询参数传递 Access Token，统一改用 <code>Authorization: Bearer</code> 或 <code>Authorization: DPoP</code> 请求头；高敏 Web 应用则通过 BFF 让浏览器彻底零接触令牌。</p>
    </div>
  </div>
  <div class="oa21-assert-bar">必备断言：rejectIf(req.query.access_token !== undefined); requireHeader("Authorization", /^(Bearer|DPoP) /)</div>
</div>

---

## 6. 2026 客户端架构选型（`RFC 10017`）与上线核对清单

2026 年 8 月，IETF 正式发布了 **[RFC 10017（BCP 212）：浏览器应用 OAuth 2.0 最佳实践](https://www.rfc-editor.org/rfc/rfc10017)**。这份规范给出了极其坦率的结论：**只要浏览器页面存在任何 XSS 漏洞或被投毒的第三方 npm 依赖，无论是 `localStorage`、`sessionStorage`、IndexedDB 还是 JS 内存变量，都守不住 OAuth 令牌。**

因此针对金融、企业后台或高价值 Web 应用，RFC 10017 强烈推荐采用 **Backend-For-Frontend（BFF）架构**——由轻量后端扮演机密客户端完成整套 OAuth 2.1 换票并将令牌留在服务端，浏览器只持有 `HttpOnly; Secure; SameSite` 会话 Cookie。

<figure class="fig">
  <img src="/images/oauth-2-1/fig-client-architecture.avif" alt="OAuth 2.1 客户端架构决策矩阵，对比 Web App / BFF、纯浏览器 SPA、移动与桌面原生 App、M2M 微服务与智能电视／IoT CLI 的客户端类型、强制授权流程、Token 存储绑定策略与主要 RFC 规范" width="1200" height="650" loading="lazy" />
  <figcaption><strong>客户端架构选型矩阵：</strong>依据 RFC 10017（2026 年 8 月）、RFC 8252、RFC 8628 与 RFC 9700，为不同形态的产品选择最安全的 OAuth 2.1 授权与令牌保管策略。</figcaption>
</figure>

### 上线前必查的 10 项生产环境核对清单

任何 OAuth 2.0／2.1 项目上线前，请逐条核验：

1. **所有用户交互型应用统一采用 Authorization Code + PKCE（`S256`）**——彻底弃用 Implicit（`response_type=token`）与 ROPC（`grant_type=password`）。
2. **每次事务重新生成 256-bit 随机 `code_verifier` 与 `state`**，绑定当前浏览器会话，使用后或报错时立刻销毁。
3. **`redirect_uri` 全部精确登记**——零通配符、零路径穿越、回调域名不得存在开放重定向漏洞。
4. **回调时强制核对 `iss`（[RFC 9207](https://www.rfc-editor.org/rfc/rfc9207)）**（尤其是接入多 IdP 的系统）。
5. **高敏 Web／SPA 优先采用 BFF（[RFC 10017](https://www.rfc-editor.org/rfc/rfc10017)）**，让浏览器 JavaScript 彻底零接触 OAuth 令牌。
6. **绝不把 Access Token 放进 URL 查询参数**——仅通过 `Authorization: Bearer` 或 `Authorization: DPoP` 请求头传输。
7. **自包含 JWT 有效期控制在 5–15 分钟内**，并在每台资源服务器落实 6 项核验（锁定 `alg` 验签、`typ`、`iss`、`aud`、`exp`／`nbf`、`scope`）。
8. **所有公开客户端强制启用 Refresh Token 轮换＋重用全族吊销**（或采用 DPoP／mTLS 发送者绑定）。
9. **后端机密服务优先使用 `private_key_jwt` 或 `mTLS`**，逐步淘汰易泄露的静态共享 `client_secret`。
10. **绝不混淆「授权」与「登录」**——需要确认用户真实身份时，务必叠加 **OpenID Connect（OIDC）**并严格校验签名后的 `id_token`（`iss`、`aud`、`exp`、`nonce`）。

---

## 结语

只要先在脑海里划清**公开可观测的前端通道（浏览器 `302` 重定向）**与**私密上锁的后端通道（TLS 直连 `POST`）**这条边界，再把 **PKCE（`S256`）**理解成一把把两条通道牢牢锁死的单向 SHA-256 密码锁，整套 OAuth 就会豁然贯通。

从 `state`、`code_challenge`、`iss`、`code_verifier` 到 `aud`、`cnf.jkt` 与轮换式 `refresh_token`，没有任何一个字段是多余的繁文缛节——每一个参数背后，都对应着一次真实世界发生过的安全攻防。记住这十个微步，今后无论架构设计、抓包排错还是安全审计，你都能从容看穿整个现代 OAuth 2.1 与 OIDC 协议体系。

<p class="mfig-source-note"><span class="mfig-source-label">已验证官方原始链接</span> <a href="https://oauth.net/2/">OAuth 2.0 官网门户 (oauth.net/2/)</a> · <a href="https://oauth.net/2.1/">OAuth 2.1 官方总览 (oauth.net/2.1/)</a> · <a href="https://github.com/oauth-wg/oauth-v2-1">IETF WG 草案：draft-ietf-oauth-v2-1-17（2026-10-31）</a> · <a href="https://www.rfc-editor.org/rfc/rfc6749">RFC 6749 (OAuth 2.0)</a> · <a href="https://www.rfc-editor.org/rfc/rfc6750">RFC 6750 (Bearer Tokens)</a> · <a href="https://www.rfc-editor.org/rfc/rfc7636">RFC 7636 (PKCE)</a> · <a href="https://www.rfc-editor.org/rfc/rfc7662">RFC 7662 (Token Introspection)</a> · <a href="https://www.rfc-editor.org/rfc/rfc8252">RFC 8252 (Native Apps)</a> · <a href="https://www.rfc-editor.org/rfc/rfc8414">RFC 8414 (AS Metadata)</a> · <a href="https://www.rfc-editor.org/rfc/rfc8628">RFC 8628 (Device Grant)</a> · <a href="https://www.rfc-editor.org/rfc/rfc8693">RFC 8693 (Token Exchange)</a> · <a href="https://www.rfc-editor.org/rfc/rfc8705">RFC 8705 (mTLS)</a> · <a href="https://www.rfc-editor.org/rfc/rfc9068">RFC 9068 (JWT Access Tokens)</a> · <a href="https://www.rfc-editor.org/rfc/rfc9126">RFC 9126 (PAR)</a> · <a href="https://www.rfc-editor.org/rfc/rfc9207">RFC 9207 (AS Issuer ID)</a> · <a href="https://www.rfc-editor.org/rfc/rfc9449">RFC 9449 (DPoP)</a> · <a href="https://www.rfc-editor.org/rfc/rfc9700">RFC 9700 (Security BCP / BCP 240)</a> · <a href="https://www.rfc-editor.org/rfc/rfc10017">RFC 10017 (Browser-Based Apps / BCP 212)</a> · <a href="https://openid.net/specs/openid-connect-core-1_0.html">OpenID Connect Core 1.0</a></p>

<script defer src="/js/oauth-2-1-demo.js"></script>
