---
title: "OAuth 2.0 与 OAuth 2.1 每一小步彻底图解：从 HTTP 302、SHA-256 一路精通 PKCE、DPoP 与 Refresh Token 轮换"
description: "专为「懂基本 HTTP 与哈希／数字签名的新手」打造的零基础到精通实战手册：逐一拆解 OAuth 2.0 到 OAuth 2.1（draft-ietf-oauth-v2-1-17）的每一个重定向、请求头、密码学校验与攻防细节，内置两组实时可操作 HTML/CSS/JS 交互实验室。"
pubDate: 2026-11-30
category: "Security"
tags: ["OAuth 2.0", "OAuth 2.1", "PKCE", "Security", "HTTP", "Cryptography"]
featured: false
author: "Alex.Hsiao"
readTime: "18 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "深色单色编辑遥测主视觉，标题为 OAuth 2.0 & OAuth 2.1，右侧绘制四大角色协议图对照前端通道 HTTP 302 重定向与后端通道 TLS 直连换票，并标注 PKCE S256、RFC 9700 与 RFC 10017"
---

# OAuth 2.0 与 OAuth 2.1 每一小步彻底图解：从 HTTP 302、SHA-256 一路精通 PKCE、DPoP 与 Refresh Token 轮换

如果你已经熟悉基本的 HTTP（`GET`/`POST`、`302 Found` + `Location`、`Authorization` 请求头与 Cookie）以及基础密码学概念（SHA-256 单向哈希、HMAC／RSA／ECDSA 数字签名与 Base64URL），你其实已经掌握了吃透 OAuth 2.0 与 OAuth 2.1 所需的 **100% 基础积木**。OAuth 绝非玄学，它只是一场围绕 Web 世界最残酷现实所精心编排的「浏览器跳转＋服务端直连」接力赛：**浏览器地址栏是一面公开公告牌，而服务端到服务端的 TLS 连接才是一间上锁的密室。**

多数教程让新手一头雾水的原因无非两个：要么过度简化成三个空洞的箭头（「用户登录 → 拿到 Token → 调用 API」），要么直接抛出一堆九十页 RFC 术语却不解释**为什么**每个参数非存在不可。本文将从零开始建立清晰心智模型，用显微镜逐一拆解**每一个 HTTP 报文跳转、字节级哈希计算、每一道安全校验、每一种授权模式，以及 OAuth 2.0 演进至 OAuth 2.1 的全部差异**——并配备两组可以在页面内单步调试、实时计算 SHA-256、甚至亲手模拟篡改攻击的交互实验室。

<div class="oa21-tldr">
  <span class="oa21-tldr-kicker">30 秒速览 // OAUTH 2.1 到底改了什么？</span>
  <h3 class="oa21-tldr-title">OAuth 2.1 不是全新协议——而是把 OAuth 2.0 十四年实战安全补丁一次焊死为基线</h3>
  <p>最新 IETF 草案 <strong><code>draft-ietf-oauth-v2-1-17</code></strong>（2026 年 10 月 31 日发布，计划正式取代 RFC 6749 与 RFC 6750）将 <strong>RFC 6749</strong>、<strong>RFC 6750</strong>、<strong>PKCE（RFC 7636）</strong>、<strong>原生应用规范（RFC 8252）</strong>、<strong>安全最佳实践（RFC 9700，2025 年 1 月）</strong>与<strong>浏览器应用规范（RFC 10017，2026 年 8 月）</strong>整合为同一份标准：全面强制 <code>S256</code> PKCE（删除 <code>plain</code>）、强制逐字符精确匹配 <code>redirect_uri</code>、严禁在 URL 查询参数携带 Bearer Token、强制公开客户端的 Refresh Token 启用「轮换重用检测」或「发送者绑定」，并永久删除高危的 <strong>Implicit</strong> 与 <strong>ROPC（密码模式）</strong>授权。</p>
</div>

<p class="mfig-source-note"><span class="mfig-source-label">官方核心规范</span> <a href="https://oauth.net/2.1/">OAuth 2.1 官方总览 (oauth.net)</a> · <a href="https://github.com/oauth-wg/oauth-v2-1">IETF WG 源码：draft-ietf-oauth-v2-1-17</a> · <a href="https://www.rfc-editor.org/rfc/rfc6749">RFC 6749 (OAuth 2.0)</a> · <a href="https://www.rfc-editor.org/rfc/rfc7636">RFC 7636 (PKCE)</a> · <a href="https://www.rfc-editor.org/rfc/rfc9700">RFC 9700 (安全 BCP)</a> · <a href="https://www.rfc-editor.org/rfc/rfc10017">RFC 10017 (浏览器应用 BCP)</a> · <a href="https://www.rfc-editor.org/rfc/rfc9449">RFC 9449 (DPoP)</a> · <a href="https://www.rfc-editor.org/rfc/rfc8628">RFC 8628 (Device Grant)</a></p>

在进入逐行拆解之前，先动手体验下方的**交互实验室 01**！你可以切换五种真实协议流程，单步跟踪每一个报文走的是「前端通道」还是「后端通道」，并在实验室底部使用浏览器原生 **Web Crypto API（`SHA-256`）** 实时计算 PKCE 挑战值、点击「模拟篡改 Verifier」亲眼看到服务端如何拦截被窃授权码。

<section class="oa21-lab" data-oa21-debugger data-lang="zh-hans" aria-labelledby="oa21-lab1-title">
  <div class="oa21-lab-head">
    <div>
      <span class="oa21-lab-kicker">实时交互实验室 // 01 · 逐微步报文调试器与 WEB CRYPTO PKCE 演练场</span>
      <h3 class="oa21-lab-title" id="oa21-lab1-title">一步一步检视每个 HTTP 跳转、请求头与 SHA-256 挑战校验</h3>
      <p class="oa21-lab-sub">自由切换 OAuth 2.1 核心流程、扩展流程与已废弃的 OAuth 2.0 陷阱——随后在下方实时演练 <code>S256</code> 哈希校验。</p>
    </div>
    <span class="oa21-lab-badge">交互实验 · WEB CRYPTO API</span>
  </div>
  <span class="oa21-section-label">1. 选择要跟踪的协议流程</span>
  <div class="oa21-chip-row" role="group" aria-label="选择 OAuth 流程">
    <button type="button" class="oa21-chip" data-oa21-flow="pkce" aria-pressed="true">Auth Code + PKCE（2.1 · 10 步骤）</button>
    <button type="button" class="oa21-chip" data-oa21-flow="m2m" aria-pressed="false">Client Credentials（M2M 服务间）</button>
    <button type="button" class="oa21-chip" data-oa21-flow="device" aria-pressed="false">Device Grant（电视／CLI · RFC 8628）</button>
    <button type="button" class="oa21-chip" data-oa21-flow="rotation" aria-pressed="false">Refresh 轮换 + 被窃重放演练</button>
    <button type="button" class="oa21-chip" data-oa21-flow="implicit" aria-pressed="false">旧版 Implicit（2.1 已移除）</button>
  </div>
  <div class="oa21-step-toolbar">
    <div class="oa21-step-nav">
      <button type="button" class="oa21-btn" data-oa21-prev>← 上一步</button>
      <button type="button" class="oa21-btn oa21-btn--primary" data-oa21-next>下一步 →</button>
      <button type="button" class="oa21-btn" data-oa21-play>自动播放</button>
      <button type="button" class="oa21-btn" data-oa21-reset>重置</button>
    </div>
    <span class="oa21-step-counter" data-oa21-counter>步骤 01 / 10</span>
  </div>
  <div class="oa21-timeline" data-oa21-timeline role="group" aria-label="微步时间轴"></div>
  <div class="oa21-stage">
    <div class="oa21-actors">
      <div class="oa21-actor" data-oa21-actor="ua"><span class="oa21-actor-code">用户 / 浏览器</span><span class="oa21-actor-name">资源所有者</span></div>
      <div class="oa21-actor" data-oa21-actor="client"><span class="oa21-actor-code">客户端应用</span><span class="oa21-actor-name">Client / BFF</span></div>
      <div class="oa21-actor" data-oa21-actor="as"><span class="oa21-actor-code">授权服务器</span><span class="oa21-actor-name">IdP / AS</span></div>
      <div class="oa21-actor" data-oa21-actor="rs"><span class="oa21-actor-code">资源服务器</span><span class="oa21-actor-name">受保护 API</span></div>
    </div>
    <div class="oa21-hop-banner">
      <span class="oa21-hop-route" data-oa21-route>客户端应用 ──▶ 授权服务器</span>
      <span class="oa21-channel-pill oa21-channel-pill--back" data-oa21-channel>后端通道 · 服务器直连 TLS</span>
    </div>
  </div>
  <h4 class="oa21-step-headline" data-oa21-headline>—</h4>
  <p class="oa21-step-desc" data-oa21-desc>—</p>
  <div class="oa21-wire-grid">
    <div class="oa21-wire-card">
      <div class="oa21-wire-head"><span>HTTP 请求／报文载荷</span><span>发送方</span></div>
      <pre class="oa21-wire-pre" data-oa21-req>—</pre>
    </div>
    <div class="oa21-wire-card">
      <div class="oa21-wire-head"><span>服务端响应／校验步骤</span><span>校验清单</span></div>
      <pre class="oa21-wire-pre" data-oa21-res>—</pre>
    </div>
  </div>
  <p class="oa21-security-note" data-oa21-sec>—</p>
  <div class="oa21-pkce-box">
    <div class="oa21-pkce-top">
      <h4 class="oa21-pkce-title">实时浏览器 Web Crypto PKCE 演练场（<code>crypto.subtle.digest('SHA-256')</code>）</h4>
      <div class="oa21-step-nav">
        <button type="button" class="oa21-btn" data-oa21-pkce-regen>生成 32-Byte 随机数</button>
        <button type="button" class="oa21-btn oa21-btn--primary" data-oa21-pkce-tamper>模拟篡改 Verifier（攻击测试）</button>
      </div>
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
        <span class="oa21-section-label">服务端存储的 <code>code_challenge</code>（Base64URL 去 <code>=</code>）</span>
        <code class="oa21-pkce-out-val" data-oa21-pkce-chal>—</code>
      </div>
    </div>
    <div class="oa21-verify-bar" data-oa21-pkce-verify>—</div>
  </div>
  <div class="oa21-lab-foot">
    <span>LAB 01 · 依据 RFC 7636 附录 B 测试向量与 DRAFT-IETF-OAUTH-V2-1-17</span>
    <span>纯浏览器本地计算 · 所有 SHA-256 均在本机实时执行</span>
  </div>
</section>

---

## 1. 先建立正确心智模型与四大角色（从 0 到 1）

### 酒店房卡比喻：授权（Authorization）≠ 身份认证（Authentication）

想象你入住酒店，先把护照和信用卡交给前台核验。这一步——证明**「你是谁」**——叫做 **身份认证（Authentication / AuthN）**。接着前台发给你一张塑料房卡，这张卡**只能打开 412 号房**、**明天上午 11 点自动失效**，既打不开酒店保险箱、也读不到你的信用卡号，卡面上甚至没有印你的姓名。当你刷卡开 412 房门时，门锁根本不在乎你是谁，只校验这张卡是否具备有效且未过期的 412 房门权限——这就是 **授权（Authorization / AuthZ）**。

**OAuth 2.0 与 OAuth 2.1 本质上是「委托授权协议」，本身并不是登录协议！**

- **OAuth 回答的问题：**「这个第三方照片冲印 App，能不能在 Alice 完全不交出云盘密码的前提下，获得未来 15 分钟内『只读 Alice 相册』的权限？」
- **OpenID Connect（OIDC）回答的问题：**构建在 OAuth 2.0/2.1 *正上方* 的 [OpenID Connect Core 1.0](https://openid.net/specs/openid-connect-core-1_0.html) 才引入了 `openid` scope、一份经数字签名的 **`id_token`（JWT）**（明确证明「用户是谁」，包含 `sub`、`iss`、`aud`、`auth_time`、`nonce`）以及 `/userinfo` 接口。**切勿仅凭一张 OAuth `access_token` 就直接当作用户登录凭据！**

### 协议中的 4 大核心角色

1. **资源所有者（Resource Owner／用户）：**拥有受保护数据（照片、日历、银行账户）并能批准授权的人类及其浏览器／设备。
2. **客户端（Client／应用）：**希望代表用户访问数据的第三方或自有应用（后端 Web 应用、纯前端 SPA、移动 App 或智能电视）。
3. **授权服务器（Authorization Server／AS／IdP）：**受信任的守门人（如 Google、GitHub、Okta、Keycloak、Auth0），负责认证用户身份、展示授权确认页并签发令牌。
4. **资源服务器（Resource Server／RS／API）：**托管受保护数据的业务 API（`api.example.com/v1/photos`）。它只负责校验请求携带的 Token 是否合法、权限是否匹配，从不接触用户密码。

### 机密客户端（Confidential）vs. 公开客户端（Public）

设计 OAuth 流程前，第一步必须回答：**「这个客户端藏得住密钥吗？」**

- **机密客户端（Confidential Client）：**运行在你完全受控的后端服务器上（如 Node.js、Go、Java、Python 后端或 BFF 网关），能够安全保存 `client_secret`、非对称签名私钥（`private_key_jwt`）或 mTLS 客户端证书。
- **公开客户端（Public Client）：**代码直接运行在用户控制的终端设备上——**纯浏览器 SPA**（打开 DevTools 一览无余）或**手机／桌面 App**（安装包可被反编译）。公开客户端**绝不能保存任何静态密钥**。

> **OAuth 2.1 简化定义：**OAuth 2.1 将两者定义精简为最直接的二分法——「在授权服务器注册了客户端凭据的（机密客户端）」与「未持有客户端凭据的（公开客户端）」。

### 全文最关键的一张对照表：前端通道（Front-Channel）vs. 后端通道（Back-Channel）

如果整篇文章只能记住一个架构边界，请牢记这张表：

| 通道类型 | 物理传输方式 | 谁能看到传输内容？ | 安全上只适合放什么？ |
| :--- | :--- | :--- | :--- |
| **前端通道（Front-Channel）** | 浏览器 `HTTP 302 Found` 重定向（`Location: https://...`） | 浏览器本身、历史记录、云同步标签页、浏览器扩展、代理服务器日志、`Referer` 头、被抢注的移动端自定义 URL Scheme | 仅限**公开参数**、**单向哈希值**（`code_challenge`），以及**极短效且一次性的授权码**（`code`） |
| **后端通道（Back-Channel）** | 服务器对服务器直连 `HTTPS POST`（TLS 1.2+/1.3） | 严格仅限客户端与授权服务器（用户与浏览器**完全不可见**！） | **高价值机密**：`code_verifier`、客户端凭据（`private_key_jwt` / `client_secret`）、`access_token`、`refresh_token` |

**为什么 Authorization Code + PKCE 要多走一轮，而不直接返回 Token？** 因为用户必须通过浏览器（前端通道）亲自前往授权服务器登录并点击「同意」，但浏览器通道**天生可被观测**；因此 OAuth 把流程一分为二——前端通道只用来传递一张「一次性取件码（`code`）」，随即切入上锁的后端通道密室，凭取件码＋密码学解锁密钥（`code_verifier`）换取真正的 Token！

---

## 2. 核心流程逐微步拆解：Authorization Code + PKCE（Step 0 → Step 9）

现在让我们用报文显微镜，逐一拆解 OAuth 2.1 所有用户交互型应用（Web、SPA、原生 App）的唯一默认核心流程：**Authorization Code + PKCE**。

<figure class="mfig-fig">
  <figcaption>
    <div class="mfig-tag">FIG 01 // 全流程时序剖析</div>
    <div class="mfig-fig-title">OAuth 2.1 Authorization Code + PKCE 完整九微步（Step 0 → Step 9）</div>
    <p class="mfig-fig-sub">虚线表示经过浏览器地址栏、可被观测的前端通道（Front-Channel）；实线表示服务器直连、浏览器不可见的 TLS 后端通道（Back-Channel）。</p>
  </figcaption>
  <div class="mfig-scroll">
    <svg class="mfig-svg" viewBox="0 0 760 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="OAuth 2.1 Authorization Code + PKCE 9-step sequence diagram">
      <rect x="1" y="1" width="758" height="558" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.7"/>
      <text x="20" y="25" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">流程遥测图 // 4 大角色 · 前端通道（虚线）与后端通道（实线）完整对照</text>
      <line x1="20" y1="35" x2="740" y2="35" stroke="#DEDDD6" stroke-width="0.7"/>
      <rect x="24" y="45" width="144" height="40" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9"/>
      <text x="96" y="62" text-anchor="middle" font-size="10.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">用户 / 浏览器</text>
      <text x="96" y="76" text-anchor="middle" font-size="9" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">User-Agent</text>
      <rect x="210" y="45" width="144" height="40" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="282" y="62" text-anchor="middle" font-size="10.5" font-weight="800" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">客户端应用</text>
      <text x="282" y="76" text-anchor="middle" font-size="9" fill="#C9C7BD" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">Web / BFF / SPA</text>
      <rect x="396" y="45" width="144" height="40" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.2"/>
      <text x="468" y="62" text-anchor="middle" font-size="10.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">授权服务器</text>
      <text x="468" y="76" text-anchor="middle" font-size="9" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">IdP / AS</text>
      <rect x="582" y="45" width="154" height="40" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9"/>
      <text x="659" y="62" text-anchor="middle" font-size="10.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">资源服务器</text>
      <text x="659" y="76" text-anchor="middle" font-size="9" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">受保护 API</text>
      <line x1="96" y1="85" x2="96" y2="518" stroke="#C6C5BF" stroke-width="0.9" stroke-dasharray="3 3"/>
      <line x1="282" y1="85" x2="282" y2="518" stroke="#8F8E88" stroke-width="0.9" stroke-dasharray="3 3"/>
      <line x1="468" y1="85" x2="468" y2="518" stroke="#8F8E88" stroke-width="0.9" stroke-dasharray="3 3"/>
      <line x1="659" y1="85" x2="659" y2="518" stroke="#C6C5BF" stroke-width="0.9" stroke-dasharray="3 3"/>
      <line x1="282" y1="112" x2="460" y2="112" stroke="#1C1C1A" stroke-width="1.2"/>
      <polygon points="460,108 468,112 460,116" fill="#1C1C1A"/>
      <rect x="196" y="94" width="388" height="14" fill="#F0EFEB"/>
      <text x="390" y="104" text-anchor="middle" font-size="9.2" font-weight="600" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">0 · 发现 /.well-known/oauth-authorization-server（可选 POST /par）</text>
      <rect x="82" y="128" width="402" height="22" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="0.8"/>
      <text x="283" y="142.5" text-anchor="middle" font-size="9.2" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">1 · 生成随机 state + code_verifier → SHA-256 → code_challenge (S256)</text>
      <line x1="96" y1="178" x2="460" y2="178" stroke="#4A4944" stroke-width="1.2" stroke-dasharray="5 3"/>
      <polygon points="460,174 468,178 460,182" fill="#4A4944"/>
      <rect x="116" y="160" width="332" height="14" fill="#F0EFEB"/>
      <text x="282" y="170.5" text-anchor="middle" font-size="9.2" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">2 · 302 跳转 /authorize?response_type=code&amp;code_challenge&amp;state</text>
      <rect x="246" y="194" width="446" height="22" fill="#E8E7E1" stroke="#4A4944" stroke-width="0.8"/>
      <text x="469" y="208.5" text-anchor="middle" font-size="9.2" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">3 · 用户在 AS 完成登录（Passkey/MFA）并同意授权（客户端不触碰密码）</text>
      <line x1="468" y1="244" x2="104" y2="244" stroke="#4A4944" stroke-width="1.2" stroke-dasharray="5 3"/>
      <polygon points="104,240 96,244 104,248" fill="#4A4944"/>
      <rect x="116" y="226" width="332" height="14" fill="#F0EFEB"/>
      <text x="282" y="236.5" text-anchor="middle" font-size="9.2" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">4 · 302 回调 callback?code=Splx...&amp;state=...&amp;iss=https://auth.example.com</text>
      <rect x="118" y="260" width="328" height="22" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="0.8"/>
      <text x="282" y="274.5" text-anchor="middle" font-size="9.2" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">5 · 校验 state（防 CSRF）与 iss（RFC 9207 防 Mix-Up）</text>
      <line x1="20" y1="302" x2="740" y2="302" stroke="#1C1C1A" stroke-width="0.9"/>
      <rect x="164" y="293" width="432" height="18" fill="#1C1C1A"/>
      <text x="380" y="305.5" text-anchor="middle" font-size="9" font-weight="700" letter-spacing="0.06em" fill="#F0EFEB" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">TLS 后端通道（服务器直连 · 浏览器完全不可见）</text>
      <line x1="282" y1="342" x2="460" y2="342" stroke="#1C1C1A" stroke-width="1.6"/>
      <polygon points="460,338 468,342 460,346" fill="#1C1C1A"/>
      <rect x="200" y="324" width="352" height="14" fill="#F0EFEB"/>
      <text x="376" y="334.5" text-anchor="middle" font-size="9.4" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">6 · POST /token（附 code + code_verifier + 客户端认证）</text>
      <line x1="468" y1="388" x2="290" y2="388" stroke="#1C1C1A" stroke-width="1.6"/>
      <polygon points="290,384 282,388 290,392" fill="#1C1C1A"/>
      <rect x="180" y="370" width="414" height="14" fill="#F0EFEB"/>
      <text x="387" y="380.5" text-anchor="middle" font-size="9.3" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">7 · 验算 SHA256(verifier)===challenge · 立即作废 code · 签发 AT + RT</text>
      <line x1="282" y1="436" x2="651" y2="436" stroke="#1C1C1A" stroke-width="1.6"/>
      <polygon points="651,432 659,436 651,440" fill="#1C1C1A"/>
      <rect x="274" y="418" width="394" height="14" fill="#F0EFEB"/>
      <text x="471" y="428.5" text-anchor="middle" font-size="9.3" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">8 · 调用 API（Authorization: Bearer / DPoP + JWKS / Introspect）</text>
      <line x1="282" y1="484" x2="460" y2="484" stroke="#1C1C1A" stroke-width="1.4"/>
      <polygon points="460,480 468,484 460,488" fill="#1C1C1A"/>
      <polygon points="290,480 282,484 290,488" fill="#1C1C1A"/>
      <rect x="176" y="466" width="408" height="14" fill="#F0EFEB"/>
      <text x="380" y="476.5" text-anchor="middle" font-size="9.3" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">9 · Refresh Token 轮换（RT₁ → RT₂）· 检测重用即全族吊销</text>
      <line x1="20" y1="524" x2="740" y2="524" stroke="#DEDDD6" stroke-width="0.7"/>
      <line x1="24" y1="542" x2="58" y2="542" stroke="#4A4944" stroke-width="1.3" stroke-dasharray="5 3"/>
      <text x="66" y="545.5" font-size="9.2" font-weight="600" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">前端通道（浏览器 302 重定向 — 可被观测）</text>
      <line x1="416" y1="542" x2="450" y2="542" stroke="#1C1C1A" stroke-width="1.6"/>
      <text x="458" y="545.5" font-size="9.2" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">后端通道（服务器直连 TLS — 私密安全）</text>
    </svg>
  </div>
</figure>

### Step 0：客户端注册、自动发现（`RFC 8414`）与可选 PAR（`RFC 9126`）

在第一位用户点击「连接账号」前，开发者需先在授权服务器注册应用，获取 **`client_id`**，并登记一个或多个**精确的 `redirect_uri`**（如 `https://app.example.com/cb`）；若为机密客户端，同时登记认证凭据（推荐登记非对称公钥 JWK 用于 `private_key_jwt`，或 X.509 证书用于 mTLS）。

运行时，现代客户端不应硬编码端点和公钥，而应动态请求标准元数据发现接口（[RFC 8414](https://www.rfc-editor.org/rfc/rfc8414)）：

```http
GET /.well-known/oauth-authorization-server HTTP/1.1
Host: auth.example.com
Accept: application/json
```

返回的 JSON 会直接列出 `issuer`、`authorization_endpoint`、`token_endpoint`、`jwks_uri`、`code_challenge_methods_supported`（必须包含 `"S256"`），以及 `"authorization_response_iss_parameter_supported": true`（[RFC 9207](https://www.rfc-editor.org/rfc/rfc9207)）。

**金融／高敏进阶防护——推送授权请求（PAR，[RFC 9126](https://www.rfc-editor.org/rfc/rfc9126)）：**传统做法会把 `scope`、`redirect_uri`、`code_challenge` 全部放进浏览器跳转 URL，用户或攻击者可窥探甚至篡改。启用 PAR 后，机密客户端先走**后端通道**直接 `POST /par` 推送所有参数，换回一个短效不透明句柄（`request_uri=urn:ietf:params:oauth:request_uri:6esc_11ACC5bwc014ltc14eY22c`），重定向浏览器时地址栏里只剩 `client_id` 与 `request_uri`！

---

### Step 1：生成密码学随机数（`state` + PKCE `code_verifier` 与 `code_challenge`）

用户点击「授权」按钮瞬间，客户端调用密码学安全随机数生成器（CSPRNG，如 `crypto.getRandomValues` 或 `crypto.randomBytes`）生成两组一次性高熵随机数：

1. **`state`（建议 128–256 bits Base64URL）：**存入绑定当前浏览器的会话中（后端 `HttpOnly; Secure; SameSite=Lax` Cookie，或 SPA 的 `sessionStorage`），用于将回调锁死在当前浏览器会话，彻底防御 **登录 CSRF 攻击**。
2. **`code_verifier`（[RFC 7636 §4.1](https://www.rfc-editor.org/rfc/rfc7636)）：**长度 **43 至 128 字符**、严格由未保留 ASCII URI 字符 `[A-Za-z0-9-._~]` 构成的高熵秘密。生成 **32 字节（256 bits）**随机数并做无填充 Base64URL 编码，恰好得到规范推荐的 **43 字符**。

随后执行精确的字节级单向变换（**`S256`**）：

$$\text{code\_challenge} = \text{BASE64URL\_NO\_PAD}\!\Big(\text{SHA-256}\big(\text{ASCII}(\text{code\_verifier})\big)\Big)$$

用 **RFC 7636 附录 B** 的官方标准测试向量演算一遍：

1. **原始 `code_verifier`（43 个 ASCII 字节）：**
   `dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk`
2. **计算 SHA-256（得到 32 字节原始摘要，十六进制表示）：**
   `13d31e961a1ad8ec2f16b10c4c982e0876a878ad6df144566ee1894acb3af9c3`
3. **对这 32 字节执行标准 Base64 编码：**
   `E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw+cM=`
4. **转为 Base64URL（`+` 替换为 `-`、`/` 替换为 `_`、去掉末尾 `=`）：**
   `E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM`

> **为什么 OAuth 2.1 彻底移除了 PKCE `plain` 方法？** RFC 7636 早期保留了 `code_challenge_method=plain`（直接让 `code_challenge == code_verifier`），但只要攻击者能读取浏览器 URL，防护即刻归零。因此 **`draft-ietf-oauth-v2-1` 正式移除 `plain`，仅允许 `S256`。**

---

### Step 2：前端通道 `302 Found` 重定向至 `/authorize`

客户端向浏览器返回 HTTP `302 Found`，引导浏览器跳转到授权服务器：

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

授权服务器在展示登录页前必须执行严格前置校验：
- `client_id` 是否合法存在？
- `redirect_uri` 是否与预注册 URI **逐字节完全一致**（OAuth 2.1 全面禁止通配符或前缀匹配！）？
- 是否携带 `code_challenge` 且 `code_challenge_method === "S256"`？

**安全铁律：**只要 `client_id` 或 `redirect_uri` 校验失败，授权服务器**绝不可重定向**，必须在自身域名下直接展示错误页，否则会沦为钓鱼攻击的 Open Redirector！

---

### Step 3：用户在授权服务器登录并确认授权范围（Consent）

此时浏览器地址栏明确停留在 **`https://auth.example.com`**。用户确认域名与 TLS 锁图标无误后，通过密码、Passkey（WebAuthn）或企业 SSO + MFA 完成登录，并在授权确认页看到清晰的权限说明：「PhotoPrint（`web_app_42`）请求获得权限：**只读您的相册（`photos:read`）**」。

请注意这一步的核心安全边界：**第三方客户端自始至终看不到用户的密码、碰不到 MFA 验证码，也拿不到 Passkey。**对于原生移动 App（[RFC 8252](https://www.rfc-editor.org/rfc/rfc8252)），此步骤**必须唤起系统浏览器**（iOS `ASWebAuthenticationSession`、Android `Chrome Custom Tabs`），**严禁使用内嵌 WebView**——既防止 App 注入脚本窃取密码，也能共享系统浏览器已有的 SSO 会话。

---

### Step 4：签发一次性授权码 `code` 并 `302` 回调（附 `code`、`state`、`iss`）

用户点击「同意」后，授权服务器生成高熵随机授权码 `code`（有效期仅 **30–60 秒**），在服务端存储强绑定记录：`code` → `{ client_id, redirect_uri, code_challenge, sub, scope, expires_at, used: false }`。

随后经前端通道将浏览器重定向回客户端的 `redirect_uri`：

```http
HTTP/1.1 302 Found
Location: https://app.example.com/cb?code=SplxlOBeZQQYbYS6WxSbIA&state=x8K2mP9qR4vT1zW6nB3cL7&iss=https%3A%2F%2Fauth.example.com
Cache-Control: no-store
```

请重点关注第三个参数：**`iss=https://auth.example.com`**（[RFC 9207](https://www.rfc-editor.org/rfc/rfc9207)，并在 `draft-ietf-oauth-v2-1-16/17` 正式强化）。正是这个 `iss` 参数彻底阻断了多 IdP 场景下的 **Authorization Server Mix-Up 混淆攻击**！

---

### Step 5：客户端校验 `state`（防 CSRF）与 `iss`（防 Mix-Up）

当浏览器携带 `GET /cb?code=...&state=...&iss=...` 回到客户端时，**切勿直接拿 `code` 去换 Token！**必须先通过两道本地防线：

1. **防登录 CSRF（校验 `state`）：**常量时间比对 `req.query.state` 与当前会话中的 `oauth_state`，通过后立即销毁 `oauth_state`。若不匹配立刻拒绝（`403 Forbidden`）——说明有人试图把外部授权码注入受害者会话！
2. **防混淆攻击（校验 `iss`）：**核对 `req.query.iss` 是否严格等于本次流程最初发起目标的 `issuer`。即便应用接入了多个 IdP 且其中一个被攻破，企图诱骗客户端把「诚实 IdP」签发的 `code` 错发到「恶意 IdP」的 `/token`，该校验会第一时间熔断。

---

### Step 6：切入后端通道直连 `POST /token`（兑换正式 Token）

现在客户端脱离浏览器，直接发起**服务端到服务端的 TLS 直连请求（后端通道）**至授权服务器 `token_endpoint`：

```http
POST /token HTTP/1.1
Host: auth.example.com
Content-Type: application/x-www-form-urlencoded
Authorization: Basic d2ViX2FwcF80MjpzZWNyZXQ=

grant_type=authorization_code
&code=SplxlOBeZQQYbYS6WxSbIA
&code_verifier=dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk
```

**三个专家级实战细节：**

1. **机密客户端认证升级：**除了传统的 `client_secret_basic`（HTTP Basic 请求头）或 `client_secret_post`（表单正文——OAuth 2.1 要求授权服务器必须支持在请求正文中接收客户端凭据），现代高敏后端强烈推荐非对称签名 **`private_key_jwt`**（[RFC 7523](https://www.rfc-editor.org/rfc/rfc7523)——用私钥现签 60 秒 JWT 断言）或 **双向 TLS（`mTLS`，[RFC 8705](https://www.rfc-editor.org/rfc/rfc8705)）**；公开客户端仅发送 `client_id` 并凭 PKCE 自证身份。
2. **OAuth 2.0 与 2.1 关于 `redirect_uri` 的细微变更：**在 OAuth 2.0（RFC 6749 §4.1.3）中，若 `/authorize` 传了 `redirect_uri`，`POST /token` 就必须重复携带；但在 **OAuth 2.1（`draft-ietf-oauth-v2-1-17`）**中，因强制 PKCE 已从密码学层面绑定授权码，**`/token` 请求已正式移除 `redirect_uri` 参数**！（同时兼容 2.0 的服务端对旧客户端仍需接受并校验该参数。）
3. **严守 `code_verifier`：**只有 Step 1 发起请求的客户端持有 `code_verifier`，此次后端 TLS POST 是它唯一一次离开本地内存的时刻。

---

### Step 7：授权服务器重算 SHA-256、立即作废 `code` 并签发 Token

授权服务器收到 `POST /token` 后，原子化执行五步校验：

1. 查询 `code` 记录，确认未过期且 `code.client_id === 已认证客户端`。
2. **重放警报（RFC 6749 §4.1.2／RFC 9700）：**若 `code.used === true`，意味着授权码遭窃并发生二次重放！服务端不仅要拒绝请求，**还必须主动吊销此前由该 `code` 签发的全部 Access Token 与 Refresh Token**！
3. 原子标记 `code.used = true`（严格一次性消费）。
4. 重新计算 `BASE64URL_NO_PAD(SHA256(ASCII(req.code_verifier)))`，使用**常量时间比较函数**（`crypto.timingSafeEqual`）比对数据库中的 `code.code_challenge`；只要差一个比特即返回 `HTTP 400 Bad Request`（`{"error": "invalid_grant"}`）。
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

> **Draft-17 最新修订说明：**2026 年 10 月 31 日发布的 `draft-ietf-oauth-v2-1-17` 还解决了 RFC 6749 与 RFC 6750 长达十四年的字符集冲突，将 `access_token` 允许字符统一收敛至更严谨的 HTTP `token68` 语法，防止 Token 字符破坏 HTTP `Authorization` 头解析器。

<figure class="mfig-fig">
  <figcaption>
    <div class="mfig-tag">FIG 02 // 密码学校验与 TOKEN 生命周期</div>
    <div class="mfig-fig-title">透视 PKCE S256 单向锁、资源服务器双轨验票与 Refresh Token 轮换机制</div>
    <p class="mfig-fig-sub">三层密码学防线全链路守护 OAuth 2.1：SHA-256 绑定授权码、API 端 JWKS／Introspect 验票，以及 Refresh Token 重用即全族连坐吊销。</p>
  </figcaption>
  <div class="mfig-scroll">
    <svg class="mfig-svg" viewBox="0 0 760 470" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="PKCE S256 crypto pipeline, JWT vs Opaque token verification, and Refresh Token Rotation">
      <rect x="1" y="1" width="758" height="468" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.7"/>
      <text x="20" y="25" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">A · PKCE S256 单向密码锁（RFC 7636 · OAUTH 2.1 已彻底移除 PLAIN 方法）</text>
      <rect x="20" y="38" width="164" height="84" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="32" y="59" font-size="10.2" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">1. code_verifier</text>
      <text x="32" y="79" font-size="9.8" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">43–128 字符（≥256-bit）</text>
      <text x="32" y="106" font-size="9.2" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">严格留存客户端私密处</text>
      <line x1="184" y1="80" x2="202" y2="80" stroke="#1C1C1A" stroke-width="1.2"/>
      <polygon points="202,76 209,80 202,84" fill="#1C1C1A"/>
      <rect x="209" y="38" width="164" height="84" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9"/>
      <text x="221" y="59" font-size="10.2" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">2. SHA-256 + Base64URL</text>
      <text x="221" y="79" font-size="9.8" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">32-byte 单向哈希不可逆</text>
      <text x="221" y="106" font-size="9.2" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">去 '=' · +→- · /→_</text>
      <line x1="373" y1="80" x2="391" y2="80" stroke="#1C1C1A" stroke-width="1.2"/>
      <polygon points="391,76 398,80 391,84" fill="#1C1C1A"/>
      <rect x="398" y="38" width="164" height="84" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9"/>
      <text x="410" y="59" font-size="10.2" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">3. code_challenge</text>
      <text x="410" y="79" font-size="9.8" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">随 /authorize URL 发送</text>
      <text x="410" y="106" font-size="9.2" fill="#65645E" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">AS 将其与 code 绑定</text>
      <line x1="562" y1="80" x2="580" y2="80" stroke="#1C1C1A" stroke-width="1.2"/>
      <polygon points="580,76 587,80 580,84" fill="#1C1C1A"/>
      <rect x="587" y="38" width="153" height="84" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="599" y="59" font-size="10.2" font-weight="800" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">4. /token 端点验算</text>
      <text x="599" y="79" font-size="9.5" fill="#DCDAD2" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">SHA256(verifier)===chal</text>
      <text x="599" y="106" font-size="9.2" font-weight="700" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">常量时间比对防侧信道</text>
      <line x1="20" y1="142" x2="740" y2="142" stroke="#DEDDD6" stroke-width="0.7"/>
      <text x="20" y="164" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">B · 资源服务器验票双轨模式（不透明 Token 与自包含 JWT 对比）</text>
      <rect x="20" y="178" width="350" height="106" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9"/>
      <text x="34" y="201" font-size="12" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">不透明 Token（Opaque Reference）</text>
      <text x="34" y="222" font-size="10" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">随机标识串，本身不含载荷</text>
      <text x="34" y="244" font-size="10" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">RS 调用 AS POST /introspect（RFC 7662）</text>
      <text x="34" y="268" font-size="9.5" fill="#65645E" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">优点：支持即时吊销 · 代价：多一次内网查询</text>
      <rect x="390" y="178" width="350" height="106" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.0"/>
      <text x="404" y="201" font-size="12" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">自包含 JWT（RFC 9068）</text>
      <text x="404" y="222" font-size="10" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">header.payload.signature（ES256 / RS256）</text>
      <text x="404" y="244" font-size="10" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">RS 使用缓存 JWKS 公钥本地离线验签</text>
      <text x="404" y="268" font-size="9.5" font-weight="600" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">必查：sig · iss · aud · exp · scope · cnf.jkt</text>
      <line x1="20" y1="304" x2="740" y2="304" stroke="#DEDDD6" stroke-width="0.7"/>
      <text x="20" y="326" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">C · REFRESH TOKEN 轮换与重放全族吊销（OAUTH 2.1 公开客户端强制要求）</text>
      <text x="24" y="346" font-size="9.5" font-weight="700" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">合法用户正常轮换</text>
      <rect x="24" y="354" width="130" height="36" fill="#E8E7E1" stroke="#8F8E88" stroke-width="0.9" stroke-dasharray="4 3"/>
      <text x="89" y="376" text-anchor="middle" font-size="10.5" font-weight="700" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">RT₁（已耗用）</text>
      <line x1="154" y1="372" x2="210" y2="372" stroke="#1C1C1A" stroke-width="1.3"/>
      <polygon points="210,368 218,372 210,376" fill="#1C1C1A"/>
      <rect x="218" y="354" width="130" height="36" fill="#1C1C1A"/>
      <text x="283" y="376" text-anchor="middle" font-size="10.5" font-weight="800" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">RT₂（有效）</text>
      <line x1="348" y1="372" x2="404" y2="372" stroke="#1C1C1A" stroke-width="1.3" stroke-dasharray="3 3"/>
      <polygon points="404,368 412,372 404,376" fill="#1C1C1A"/>
      <rect x="412" y="354" width="130" height="36" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9"/>
      <text x="477" y="376" text-anchor="middle" font-size="10.5" font-weight="700" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">RT₃（下一代）</text>
      <line x1="89" y1="390" x2="89" y2="412" stroke="#1C1C1A" stroke-width="1.3"/>
      <line x1="89" y1="412" x2="210" y2="412" stroke="#1C1C1A" stroke-width="1.3"/>
      <polygon points="210,408 218,412 210,416" fill="#1C1C1A"/>
      <rect x="24" y="420" width="176" height="30" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1.2" stroke-dasharray="4 2"/>
      <text x="112" y="439" text-anchor="middle" font-size="9.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">被窃的 RT₁ 被重放！</text>
      <rect x="218" y="406" width="522" height="44" fill="#1C1C1A"/>
      <text x="479" y="432" text-anchor="middle" font-size="10.5" font-weight="800" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">触发重用警报 → 立即全族连坐吊销（RT₁／RT₂／RT₃ 全部作废）</text>
    </svg>
  </div>
</figure>

---

### Step 8：调用资源服务器（`Bearer` vs. `DPoP`/`mTLS`）与验票（`Opaque` vs. `JWT`）

拿到 `access_token` 后，客户端通过 HTTP `Authorization` 请求头访问受保护 API：

```http
GET /v1/photos HTTP/1.1
Host: api.example.com
Authorization: Bearer eyJhbGciOiJFUzI1NiIsInR5cCI6ImF0K2p3dCIsImtpZCI6IjIwMjYtMTEifQ...
```

**OAuth 2.1 绝对红线：**严禁通过 URL 查询参数传递 Access Token（`GET /v1/photos?access_token=...`），查询参数会明文泄露到 Nginx／CDN 访问日志、浏览器历史记录与 `Referer` 请求头中！

#### 进阶防盗：发送者绑定令牌（Sender-Constrained：`DPoP` RFC 9449 与 `mTLS` RFC 8705）

传统 **Bearer Token** 宛如现金「认票不认人」，谁窃走就能直接消费。若希望「即使令牌被盗也完全无法使用」，现代高敏 API 会启用**持有证明（Proof of Possession）**：
- **DPoP（[RFC 9449](https://www.rfc-editor.org/rfc/rfc9449)）：**连浏览器 SPA（借助不可导出的 Web Crypto `CryptoKey` 密钥对）和移动 App 都能落地！客户端每次向 `/token` 换票与调用 API 时，都会用私钥对本次 HTTP 方法（`htm: "GET"`）、目标 URL（`htu`）、Token 哈希（`ath`）、时间戳（`iat`）与随机 `jti` 现签一份 `DPoP:` JWT 请求头；授权服务器把对应公钥指纹（`cnf.jkt`）写入 Access Token。攻击者即便盗走 Access Token，没有私钥依然伪造不出 DPoP 证明！
- **双向 TLS（`mTLS`，[RFC 8705](https://www.rfc-editor.org/rfc/rfc8705)）：**将 Access Token 绑定至客户端 X.509 证书指纹（`cnf.x5t#S256`），是开放银行（FAPI）与内网微服务的黄金标准。

#### 资源服务器如何校验令牌？

OAuth 刻意不限定 `access_token` 的编码格式，生产环境主要分为两派：

| 设计流派 | 资源服务器如何验票？ | 优点 | 权衡代价 |
| :--- | :--- | :--- | :--- |
| **不透明 Token（Opaque Reference）** | 纯随机高熵串，本身不含载荷。资源服务器走后端通道调用 AS 的 `POST /introspect`（[RFC 7662](https://www.rfc-editor.org/rfc/rfc7662)）。 | 支持即时吊销；不向外暴露任何内部用户字段。 | 未命中缓存的 API 请求需多一次对 AS 的内网调用（通常搭配短效 Redis 缓存）。 |
| **自包含 JWT**（[RFC 9068](https://www.rfc-editor.org/rfc/rfc9068)） | 带数字签名的 `header.payload.signature`（`ES256`／`RS256`）。资源服务器缓存 `jwks_uri` 公钥**本地离线验签**。 | 极速、零跨服务开销、轻松水平扩展至百万 QPS。 | 过期前难以即时吊销——因此 **JWT 有效期务必压短（5–15 分钟）**！ |

**每台资源服务器验签 JWT 必须落地的 6 道防线：**
1. **验证数字签名：**用匹配 `kid` 的缓存 JWKS 公钥验签，并**严格限定算法白名单**（拒绝 `alg: "none"`，防止把 RSA 公钥当 HMAC 密钥的算法混淆漏洞）。
2. **验证 `typ`：**确认为 `at+jwt`（RFC 9068），防止 OIDC `id_token` 被混充作 `access_token`！
3. **验证 `iss`：**严格匹配受信任的授权服务器 Issuer。
4. **验证 `aud`：**包含**当前资源服务器自身标识**（防止给 API-A 签发的令牌跨服务重放至 API-B）。
5. **验证 `exp > now` 与 `nbf <= now`**（允许极小时钟偏移，如 ≤ 30 秒）。
6. **验证 `scope`／权限**（若启用 DPoP／mTLS，同时校验 `cnf.jkt` 或 `cnf.x5t#S256`）。

---

### Step 9：Access Token 过期与 Refresh Token 轮换重用检测

由于 Access Token 刻意设得极短（5–15 分钟），过期后客户端通过后端通道呼叫 `POST /token`（`grant_type=refresh_token`）静默换发新票，无需打断用户重新登录。

机密客户端的 Refresh Token 本就受客户端认证保护；但对**公开客户端（SPA／原生 App）**而言，过去一张可复用 30 天的静态 Refresh Token 一旦泄露，攻击者便能悄无声息盗用整月！

**OAuth 2.1 下达铁令（吸收 RFC 9700 §4.14.2）：**签发给公开客户端的 Refresh Token 必须二选一：
1. **发送者绑定（Sender-Constrained）**（通过 DPoP 或 mTLS 绑死密钥），**或者**
2. **一次性轮换＋重用检测（Rotation with Reuse Detection）：**
   - 每次客户端使用 `RT₁` 换票时，授权服务器立即把 `RT₁` 标为**已耗用**，并在同一 **令牌家族（`#F-901`）**下签发新一代 `RT₂`。
   - 假如攻击者窃取了 `RT₁`。无论合法用户还是攻击者谁抢先刷新，家族都会推进到 `RT₂`；几分钟后，另一方必然拿旧 `RT₁` 来换票，授权服务器立刻在「已耗用账本」撞见 `RT₁`——这在数学上直接证实令牌已被泄露复制！
   - **立即全族止损：**服务端绝不仅拒绝 `RT₁`，而是**立刻吊销整个令牌家族（`RT₁`、`RT₂` 与所有有效子令牌全员作废）**，第一时间将攻击者锁出，合法用户下次重新登录即可安全恢复。
   - 依据 2026 年 8 月正式发布的 **RFC 10017 §6.3.2.3**，浏览器端 Refresh Token 还必须设置**绝对最长有效期**与**空闲超时**，杜绝浏览器会话无限续期。

---

## 3. 其他所有 OAuth 2.0／2.1 授权模式全解析（保留强化 vs. 永久移除）

并非所有业务场景都有人类坐在浏览器前。以下梳理全部其他官方授权模式，以及被 OAuth 2.1 永久清理的两大历史隐患。

### 保留与现役授权模式

#### 1. Client Credentials 授权（M2M 服务间调用 — OAuth 2.1 §4.2）
- **适用场景：**后端微服务互调、定时任务、CI/CD 流水线——**全程无人类用户参与**。
- **微步拆解：**机密后端服务直接走后端通道 `POST /token`（`grant_type=client_credentials`），通过 `private_key_jwt` 或 `mTLS` 完成认证，获取短效 `access_token`（按规范**不签发 `refresh_token`**，过期直接重新申请即可）。
- **铁律：**公开客户端（浏览器／移动 App）严禁使用 Client Credentials。

#### 2. Device Authorization 授权（[RFC 8628](https://www.rfc-editor.org/rfc/rfc8628) — 智能电视、IoT、SSH CLI）
- **适用场景：**能联网但无本地浏览器或不方便输入密码的设备（Apple TV、游戏主机、`gh auth login` 终端工具）。
- **微步拆解：**
  1. 设备调用 `POST /device_authorization` → 获取高熵 `device_code`、便于人类输入的短码 `user_code`（如 `WDJB-MJHT`）、验证地址 `verification_uri`、有效期及轮询间隔 `interval`（如 `5` 秒）。
  2. 设备屏幕展示验证网址／二维码与 `WDJB-MJHT`。
  3. 用户拿出手机或笔记本（直接享受完整 Passkey 与 MFA！）访问验证页、输入 `WDJB-MJHT` 并批准。
  4. 与此同时，设备每隔 `interval` 秒轮询 `POST /token`（`grant_type=urn:ietf:params:oauth:grant-type:device_code`）。用户批准前服务端返回 `400 {"error": "authorization_pending"}`；若轮询过频则返回 `slow_down`（要求强制增加 `+5` 秒退避）；批准后下一次轮询即返回 `200 OK` 与令牌。
- **安全警示：**Device Grant 近年常遭远程社工钓鱼滥用（攻击者诱骗受害者输入攻击者申请的 `user_code`），批准页面务必清晰展示设备信息与防钓鱼提示。

#### 3. Token Exchange（[RFC 8693](https://www.rfc-editor.org/rfc/rfc8693) — 微服务委托与权限收敛）
- **适用场景：**服务 A 收到用户令牌（`aud: service-a`），需要代表该用户调用下游服务 B（`aud: service-b`）——直接透传原令牌既不匹配 `aud`，又会暴露过大权限。
- **做法：**服务 A 携带原 `subject_token` 调用 `/token`（`grant_type=urn:ietf:params:oauth:grant-type:token-exchange`）并声明目标 `audience`，由授权服务器签发权限更窄、并以 `act`（Actor Claim）记录「服务 A 代表 Alice 执行」的下游专用令牌。

---

### OAuth 2.1 永久移除的两大危险模式（以及它们如何一步步失效）

#### ✕ 1. Implicit 隐式授权（`response_type=token`）— 已移除
- **历史做法：**跳过授权码与后端通道，直接把真实可用的 `access_token` 塞在浏览器重定向 URL 的 `#fragment` 中返回（`https://spa.example.com/cb#access_token=eyJ...`）。
- **为何彻底破产：**
  1. **零接收者校验：**授权服务器无法确认是谁拿走了 `#access_token`，直接敞开 **Access Token 注入攻击**大门。
  2. **URL 全方位暴露：**活生生的 Bearer Token 明文落入浏览器历史、云同步标签页、恶意扩展及任意能读取 `window.location.hash` 的第三方脚本。
  3. **Open Redirector 灾难链：**只要客户端域名存在一处开放重定向漏洞，浏览器跳转时会把 `#fragment` 原封不动带往 `attacker.com`！
  4. **无 Refresh Token 且静默 iframe 续期已瘫痪：**现代浏览器屏蔽第三方 Cookie 后，隐式流程依赖隐藏 iframe 续期的方案已彻底失效。

#### ✕ 2. Resource Owner Password Credentials（`grant_type=password`／ROPC）— 已移除
- **历史做法：**用户在第三方客户端表单里直接输入明文账号密码，由客户端 `POST /token`。
- **为何摧毁 OAuth 初衷：**
  1. **违背委托授权核心目的：**每个客户端都能接触、记录甚至泄露用户主密码。
  2. **完全不兼容现代强认证：**与 MFA、Passkey（WebAuthn）、硬件安全密钥、Magic Link、企业 SSO 全面冲突。
  3. **免费培训钓鱼受害者：**让用户习惯把主密码随意粘贴进任意第三方应用。

---

## 4. OAuth 2.0 → OAuth 2.1 完整整合与安全差异对照表

由 Dick Hardt、Aaron Parecki 与 Torsten Lodderstedt 主编的 OAuth 2.1（最新草案 **`draft-ietf-oauth-v2-1-17`**，2026 年 10 月 31 日发布）目前正处于 IETF OAuth 工作组送交 IESG 终审前的最后冲刺阶段。它并非推翻重来的 OAuth 3.0，而是将 **6 份核心 RFC**（RFC 6749、RFC 6750、RFC 7636、RFC 8252、RFC 9700、RFC 10017）无缝收敛为同一份现代基线。

<figure class="mfig-fig">
  <figcaption>
    <div class="mfig-tag">FIG 03 // 规范演进总览</div>
    <div class="mfig-fig-title">OAuth 2.1 如何将十四年分散的 OAuth 2.0 安全 RFC 淬炼为一套防御基线</div>
    <p class="mfig-fig-sub">六项强制收紧规则将 2012–2026 的庞大 RFC 生态过滤为三大核心授权，同时永久剔除 Implicit 与 ROPC。</p>
  </figcaption>
  <div class="mfig-scroll">
    <svg class="mfig-svg" viewBox="0 0 760 420" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="OAuth 2.0 to OAuth 2.1 specification consolidation and grant evolution map">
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

> **\*核实自 `draft-ietf-oauth-v2-1` 原文的唯一极窄 PKCE 例外条件：**OAuth 2.1 对*所有*客户端（包括后端机密客户端！）强制要求 PKCE，除非**同时满足以下两个条件**：（1）客户端为**机密客户端**，且（2）授权服务器在该特定部署与具体请求中，有**合理确信（reasonable assurance）**客户端正确实现了 OpenID Connect 的 **`nonce`** 机制。即便同时满足，草案仍明确**强烈推荐（RECOMMENDED）开启 PKCE**——因为 OIDC `nonce` 只能在客户端「已换出令牌后」事后拒绝，而 PKCE 能让授权服务器在 `/token` 端点**事前直接拦截、拒绝签发任何令牌！**

---

## 5. 交互攻防矩阵与 2026 客户端架构选型（`RFC 10017`）

现在进入**交互实验室 02**，点击六大真实世界最经典的 OAuth 攻击场景，直接对比「裸跑 OAuth 2.0 为何失守」以及「OAuth 2.1 强制用哪条协议层断言彻底封堵漏洞」。

<section class="oa21-lab" data-oa21-threats data-lang="zh-hans" aria-labelledby="oa21-lab2-title">
  <div class="oa21-lab-head">
    <div>
      <span class="oa21-lab-kicker">实时交互实验室 // 02 · 真实攻防对照矩阵</span>
      <h3 class="oa21-lab-title" id="oa21-lab2-title">六大经典 OAuth 实战攻击：裸跑 2.0 如何失守 vs. 2.1 如何封杀</h3>
      <p class="oa21-lab-sub">点击任意攻击场景，检视漏洞触发的确切步骤、攻击链路，以及 RFC 9700 与 OAuth 2.1 的强制防御断言。</p>
    </div>
    <span class="oa21-lab-badge">6 种攻击向量</span>
  </div>
  <span class="oa21-section-label">选择威胁场景</span>
  <div class="oa21-chip-row" role="group" aria-label="选择 OAuth 攻击场景">
    <button type="button" class="oa21-chip" data-oa21-threat="intercept" aria-pressed="true">01 · 授权码截获攻击</button>
    <button type="button" class="oa21-chip" data-oa21-threat="csrf" aria-pressed="false">02 · 登录 CSRF 绑定劫持</button>
    <button type="button" class="oa21-chip" data-oa21-threat="mixup" aria-pressed="false">03 · 多 IdP Mix-Up 混淆</button>
    <button type="button" class="oa21-chip" data-oa21-threat="redirect" aria-pressed="false">04 · Open Redirector 窃码</button>
    <button type="button" class="oa21-chip" data-oa21-threat="rtreplay" aria-pressed="false">05 · Refresh Token 重放</button>
    <button type="button" class="oa21-chip" data-oa21-threat="queryleak" aria-pressed="false">06 · URL 查询参数泄露</button>
  </div>
  <p class="oa21-section-label" data-oa21-t-step>漏洞触发步骤：—</p>
  <div class="oa21-threat-grid">
    <div class="oa21-threat-card">
      <span class="oa21-threat-kicker">裸跑 OAUTH 2.0 (RFC 6749) — 攻击如何得手</span>
      <h4 data-oa21-t-o20-title>—</h4>
      <p data-oa21-t-o20-body>—</p>
    </div>
    <div class="oa21-threat-card oa21-threat-card--ink">
      <span class="oa21-threat-kicker">OAUTH 2.1 (DRAFT-17) + RFC 9700 — 强制防御机制</span>
      <h4 data-oa21-t-o21-title>—</h4>
      <p data-oa21-t-o21-body>—</p>
    </div>
  </div>
  <span class="oa21-section-label">实现必备的协议层断言条件</span>
  <div class="oa21-assert-bar" data-oa21-t-assert>—</div>
  <div class="oa21-lab-foot">
    <span>LAB 02 · 依据 RFC 9700 (BCP 240) 与 RFC 10017 (BCP 212) 编制</span>
    <span>每一项防御均对应可直接落地的代码断言</span>
  </div>
</section>

### 2026 年做 Web 与 App，该如何选择客户端架构？

2026 年 8 月，IETF 正式发布了 **[RFC 10017（BCP 212）：浏览器应用 OAuth 2.0 最佳实践](https://www.rfc-editor.org/rfc/rfc10017)**。这份规范给出了极其坦率的结论：**只要浏览器页面存在任何 XSS 漏洞或被投毒的第三方 npm 依赖，无论是 `localStorage`、`sessionStorage`、IndexedDB 还是 JS 内存变量，都守不住 OAuth 令牌。**因此针对金融、企业后台或高价值 Web 应用，RFC 10017 强烈推荐采用 **Backend-For-Frontend（BFF）架构**——将 OAuth 换票与令牌存储全部留在服务端，浏览器仅持有 `HttpOnly; Secure; SameSite` 会话 Cookie。

<figure class="fig">
  <img src="/images/oauth-2-1/fig-client-architecture.avif" alt="OAuth 2.1 客户端架构决策矩阵，对比 Web App / BFF、纯浏览器 SPA、移动与桌面原生 App、M2M 微服务与智能电视／IoT CLI 的客户端类型、强制授权流程、Token 存储绑定策略与主要 RFC 规范" width="1200" height="650" loading="lazy" />
  <figcaption><strong>FIG 04 // 客户端架构选型矩阵：</strong>依据 RFC 10017（2026 年 8 月）、RFC 8252、RFC 8628 与 RFC 9700 选择最适合你的 OAuth 2.1 授权与令牌保管策略。</figcaption>
</figure>

---

## 6. 上线前必查的 10 项生产环境核对清单

任何 OAuth 2.0／2.1 项目上线前，请逐条核验：

1. **所有用户交互型应用统一采用 Authorization Code + PKCE（`S256`）**——彻底弃用 Implicit（`response_type=token`）与 ROPC（`grant_type=password`）。
2. **每次事务均重新生成 256-bit 随机 `code_verifier` 与 `state`**，绑定当前浏览器会话，使用后或报错时立刻销毁。
3. **`redirect_uri` 全部精确登记**——零通配符、零路径穿越、回调域名不得存在开放重定向漏洞。
4. **回调时强制核对 `iss`（[RFC 9207](https://www.rfc-editor.org/rfc/rfc9207)）**（尤其是接入多 IdP 的系统）。
5. **高敏 Web／SPA 优先采用 BFF（[RFC 10017](https://www.rfc-editor.org/rfc/rfc10017)）**，让浏览器 JavaScript 彻底零接触 OAuth 令牌。
6. **绝不把 Access Token 放进 URL 查询参数**——仅通过 `Authorization: Bearer` 或 `Authorization: DPoP` 请求头传输。
7. **自包含 JWT 有效期控制在 5–15 分钟内**，并在每台资源服务器落实 6 项核验（锁定 `alg` 验签、`typ`、`iss`、`aud`、`exp`/`nbf`、`scope`）。
8. **所有公开客户端强制启用 Refresh Token 轮换＋重用全族吊销**（或采用 DPoP／mTLS 发送者绑定）。
9. **后端机密服务优先使用 `private_key_jwt` 或 `mTLS`**，逐步淘汰易泄露的静态共享 `client_secret`。
10. **绝不混淆「授权」与「登录」**——需要确认用户真实身份时，务必叠加 **OpenID Connect（OIDC）**并严格校验签名后的 `id_token`（`iss`、`aud`、`exp`、`nonce`）。

---

## 结语

只要先在脑海里划清**公开可观测的前端通道（浏览器 `302` 重定向）**与**私密上锁的后端通道（TLS 直连 `POST`）**这条分界线，再把 **PKCE（`S256`）**理解成一把把两条通道牢牢锁死的单向 SHA-256 密码锁，OAuth 就再也不是一堆死记硬背的神秘参数。从 `state`、`code_challenge`、`iss`、`code_verifier` 到 `aud`、`cnf.jkt` 与轮换式 `refresh_token`，每一个字段背后都对应着一次真实世界发生过的安全攻防。吃透这九微步，今后无论架构设计、抓包排错还是安全审计，你都能一眼看穿整个现代 OAuth 2.1 与 OIDC 协议体系。

<p class="mfig-source-note"><span class="mfig-source-label">已验证官方原始链接</span> <a href="https://oauth.net/2.1/">OAuth 2.1 (oauth.net)</a> · <a href="https://github.com/oauth-wg/oauth-v2-1">IETF WG 草案：draft-ietf-oauth-v2-1-17（2026-10-31）</a> · <a href="https://www.rfc-editor.org/rfc/rfc6749">RFC 6749 (OAuth 2.0)</a> · <a href="https://www.rfc-editor.org/rfc/rfc6750">RFC 6750 (Bearer Tokens)</a> · <a href="https://www.rfc-editor.org/rfc/rfc7636">RFC 7636 (PKCE)</a> · <a href="https://www.rfc-editor.org/rfc/rfc7662">RFC 7662 (Token Introspection)</a> · <a href="https://www.rfc-editor.org/rfc/rfc8252">RFC 8252 (Native Apps)</a> · <a href="https://www.rfc-editor.org/rfc/rfc8414">RFC 8414 (AS Metadata)</a> · <a href="https://www.rfc-editor.org/rfc/rfc8628">RFC 8628 (Device Grant)</a> · <a href="https://www.rfc-editor.org/rfc/rfc8693">RFC 8693 (Token Exchange)</a> · <a href="https://www.rfc-editor.org/rfc/rfc8705">RFC 8705 (mTLS)</a> · <a href="https://www.rfc-editor.org/rfc/rfc9068">RFC 9068 (JWT Access Tokens)</a> · <a href="https://www.rfc-editor.org/rfc/rfc9126">RFC 9126 (PAR)</a> · <a href="https://www.rfc-editor.org/rfc/rfc9207">RFC 9207 (AS Issuer ID)</a> · <a href="https://www.rfc-editor.org/rfc/rfc9449">RFC 9449 (DPoP)</a> · <a href="https://www.rfc-editor.org/rfc/rfc9700">RFC 9700 (Security BCP / BCP 240)</a> · <a href="https://www.rfc-editor.org/rfc/rfc10017">RFC 10017 (Browser-Based Apps / BCP 212)</a> · <a href="https://openid.net/specs/openid-connect-core-1_0.html">OpenID Connect Core 1.0</a></p>

<script defer src="/js/oauth-2-1-demo.js"></script>
