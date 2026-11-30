---
title: "OAuth 2.0 與 OAuth 2.1 每一小步徹底圖解：從 HTTP 302、SHA-256 一路精通 PKCE、DPoP 與 Refresh Token 輪換"
description: "專為「懂基本 HTTP 與雜湊／數位簽章的新人」打造的零基礎到精通實戰手冊：逐一拆解 OAuth 2.0 到 OAuth 2.1（draft-ietf-oauth-v2-1-17）的每一個重導向、標頭、密碼學驗算與攻擊防禦，內含兩組可即時操作 HTML/CSS/JS 互動實驗室。"
pubDate: 2026-11-30
category: "Security"
tags: ["OAuth 2.0", "OAuth 2.1", "PKCE", "Security", "HTTP", "Cryptography"]
featured: false
author: "Alex.Hsiao"
readTime: "18 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "深色單色編輯遙測主視覺，標題為 OAuth 2.0 & OAuth 2.1，右側繪製四大角色協定圖對照前端通道 HTTP 302 重導向與後端通道 TLS 直連換票，並標示 PKCE S256、RFC 9700 與 RFC 10017"
---

# OAuth 2.0 與 OAuth 2.1 每一小步徹底圖解：從 HTTP 302、SHA-256 一路精通 PKCE、DPoP 與 Refresh Token 輪換

如果你已經懂基本的 HTTP（`GET`/`POST`、`302 Found` + `Location`、`Authorization` 標頭與 Cookie）以及基本的密碼學概念（SHA-256 單向雜湊、HMAC／RSA／ECDSA 數位簽章與 Base64URL），你其實已經掌握了讀懂 OAuth 2.0 與 OAuth 2.1 所需的 **100% 積木**。OAuth 並不是什麼黑魔法，它只是一場圍繞網路世界最殘酷現實所精心編排的「瀏覽器跳轉＋伺服器直連」接力賽：**瀏覽器網址列是一面公開佈告欄，而伺服器對伺服器的 TLS 連線才是一間上鎖的密室。**

多數教學文讓新手霧煞煞的原因只有兩個：不是過度簡化成三個空泛的箭頭（「使用者登入 → 拿到 Token → 呼叫 API」），就是直接丟出九十頁 RFC 專有名詞卻沒解釋**為什麼**每個參數非存在不可。這篇文章會從最基礎的心智模型出發，帶你用顯微鏡逐一拆解**每一個 HTTP 封包跳轉、位元組層級的雜湊算式、每一道安全驗算、每一種授權流程，以及 OAuth 2.0 演進到 OAuth 2.1 的全部差異**——並附上兩組可以直接在瀏覽器裡單步執行、親手算 SHA-256、甚至模擬竄改攻擊的互動實驗室。

<div class="oa21-tldr">
  <span class="oa21-tldr-kicker">30 秒懶人包 // OAUTH 2.1 到底改了什麼？</span>
  <h3 class="oa21-tldr-title">OAuth 2.1 不是全新協定——而是把 OAuth 2.0 十四年血淚安全補丁一次焊死成標準底線</h3>
  <p>最新 IETF 草案 <strong><code>draft-ietf-oauth-v2-1-17</code></strong>（2026 年 10 月 31 日發布，預計正式取代 RFC 6749 與 RFC 6750）一口氣整合了 <strong>RFC 6749</strong>、<strong>RFC 6750</strong>、<strong>PKCE（RFC 7636）</strong>、<strong>原生 App 規範（RFC 8252）</strong>、<strong>安全最佳實踐（RFC 9700，2025 年 1 月）</strong>與<strong>瀏覽器應用規範（RFC 10017，2026 年 8 月）</strong>：全面強制 <code>S256</code> PKCE（刪除 <code>plain</code>）、強制逐字精確比對 <code>redirect_uri</code>、全面禁止在 URL 查詢參數夾帶 Bearer Token、強制公開型用戶端的 Refresh Token 採用「輪換重用偵測」或「發送者綁定」，並永久刪除高危的 <strong>Implicit</strong> 與 <strong>ROPC（帳密直傳）</strong>授權。</p>
</div>

<p class="mfig-source-note"><span class="mfig-source-label">官方核心規範</span> <a href="https://oauth.net/2.1/">OAuth 2.1 官方總覽 (oauth.net)</a> · <a href="https://github.com/oauth-wg/oauth-v2-1">IETF WG 原始碼：draft-ietf-oauth-v2-1-17</a> · <a href="https://www.rfc-editor.org/rfc/rfc6749">RFC 6749 (OAuth 2.0)</a> · <a href="https://www.rfc-editor.org/rfc/rfc7636">RFC 7636 (PKCE)</a> · <a href="https://www.rfc-editor.org/rfc/rfc9700">RFC 9700 (安全 BCP)</a> · <a href="https://www.rfc-editor.org/rfc/rfc10017">RFC 10017 (瀏覽器應用 BCP)</a> · <a href="https://www.rfc-editor.org/rfc/rfc9449">RFC 9449 (DPoP)</a> · <a href="https://www.rfc-editor.org/rfc/rfc8628">RFC 8628 (Device Grant)</a></p>

在進入逐行剖析之前，先直接動手玩下方的**互動實驗室 01**！你可以切換五種真實協定流程、一步一步觀察每個封包走「前端通道」還是「後端通道」，並在實驗室最下方用瀏覽器原生的 **Web Crypto API（`SHA-256`）** 即時計算 PKCE 雜湊、按下「模擬竄改 Verifier」親眼看伺服器如何擋下授權碼攔截攻擊。

<section class="oa21-lab" data-oa21-debugger data-lang="zh-hant" aria-labelledby="oa21-lab1-title">
  <div class="oa21-lab-head">
    <div>
      <span class="oa21-lab-kicker">即時互動實驗室 // 01 · 逐微步封包除錯器與 WEB CRYPTO PKCE 算盤</span>
      <h3 class="oa21-lab-title" id="oa21-lab1-title">一步一步檢視每個 HTTP 跳轉、標頭與 SHA-256 挑戰驗證</h3>
      <p class="oa21-lab-sub">自由切換 OAuth 2.1 核心流程、擴充流程與已淘汰的 OAuth 2.0 陷阱——接著在下方直接實測 <code>S256</code> 真實雜湊驗算。</p>
    </div>
    <span class="oa21-lab-badge">互動實驗 · WEB CRYPTO API</span>
  </div>
  <span class="oa21-section-label">1. 選擇要追蹤的協定流程</span>
  <div class="oa21-chip-row" role="group" aria-label="選擇 OAuth 流程">
    <button type="button" class="oa21-chip" data-oa21-flow="pkce" aria-pressed="true">Auth Code + PKCE（2.1 · 10 步驟）</button>
    <button type="button" class="oa21-chip" data-oa21-flow="m2m" aria-pressed="false">Client Credentials（M2M 服務間）</button>
    <button type="button" class="oa21-chip" data-oa21-flow="device" aria-pressed="false">Device Grant（電視／CLI · RFC 8628）</button>
    <button type="button" class="oa21-chip" data-oa21-flow="rotation" aria-pressed="false">Refresh 輪換 + 遭竊重放實演</button>
    <button type="button" class="oa21-chip" data-oa21-flow="implicit" aria-pressed="false">舊版 Implicit（2.1 已刪除）</button>
  </div>
  <div class="oa21-step-toolbar">
    <div class="oa21-step-nav">
      <button type="button" class="oa21-btn" data-oa21-prev>← 上一步</button>
      <button type="button" class="oa21-btn oa21-btn--primary" data-oa21-next>下一步 →</button>
      <button type="button" class="oa21-btn" data-oa21-play>自動播放</button>
      <button type="button" class="oa21-btn" data-oa21-reset>重設</button>
    </div>
    <span class="oa21-step-counter" data-oa21-counter>步驟 01 / 10</span>
  </div>
  <div class="oa21-timeline" data-oa21-timeline role="group" aria-label="微步時間軸"></div>
  <div class="oa21-stage">
    <div class="oa21-actors">
      <div class="oa21-actor" data-oa21-actor="ua"><span class="oa21-actor-code">使用者 / 瀏覽器</span><span class="oa21-actor-name">資源擁有者</span></div>
      <div class="oa21-actor" data-oa21-actor="client"><span class="oa21-actor-code">用戶端應用</span><span class="oa21-actor-name">Client / BFF</span></div>
      <div class="oa21-actor" data-oa21-actor="as"><span class="oa21-actor-code">授權伺服器</span><span class="oa21-actor-name">IdP / AS</span></div>
      <div class="oa21-actor" data-oa21-actor="rs"><span class="oa21-actor-code">資源伺服器</span><span class="oa21-actor-name">受保護 API</span></div>
    </div>
    <div class="oa21-hop-banner">
      <span class="oa21-hop-route" data-oa21-route>用戶端應用 ──▶ 授權伺服器</span>
      <span class="oa21-channel-pill oa21-channel-pill--back" data-oa21-channel>後端通道 · 伺服器直連 TLS</span>
    </div>
  </div>
  <h4 class="oa21-step-headline" data-oa21-headline>—</h4>
  <p class="oa21-step-desc" data-oa21-desc>—</p>
  <div class="oa21-wire-grid">
    <div class="oa21-wire-card">
      <div class="oa21-wire-head"><span>HTTP 請求／封包內容</span><span>送出端</span></div>
      <pre class="oa21-wire-pre" data-oa21-req>—</pre>
    </div>
    <div class="oa21-wire-card">
      <div class="oa21-wire-head"><span>伺服器回應／驗算步驟</span><span>驗證清單</span></div>
      <pre class="oa21-wire-pre" data-oa21-res>—</pre>
    </div>
  </div>
  <p class="oa21-security-note" data-oa21-sec>—</p>
  <div class="oa21-pkce-box">
    <div class="oa21-pkce-top">
      <h4 class="oa21-pkce-title">真實瀏覽器 Web Crypto PKCE 演練場（<code>crypto.subtle.digest('SHA-256')</code>）</h4>
      <div class="oa21-step-nav">
        <button type="button" class="oa21-btn" data-oa21-pkce-regen>產生 32-Byte 隨機亂數</button>
        <button type="button" class="oa21-btn oa21-btn--primary" data-oa21-pkce-tamper>模擬竄改 Verifier（攻擊測試）</button>
      </div>
    </div>
    <div class="oa21-pkce-field">
      <div class="oa21-pkce-label-row">
        <span class="oa21-section-label"><code>code_verifier</code>（保留於用戶端私密處 — 僅於 <code>POST /token</code> 出示）</span>
        <span class="oa21-pkce-meta" data-oa21-pkce-valid>—</span>
      </div>
      <input type="text" class="oa21-input" data-oa21-pkce-input value="dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk" aria-label="PKCE code verifier" />
    </div>
    <div class="oa21-pkce-outputs">
      <div class="oa21-pkce-out">
        <span class="oa21-section-label">SHA-256 原始摘要（32 Bytes / 64 位十六進位）</span>
        <code class="oa21-pkce-out-val" data-oa21-pkce-hex>—</code>
      </div>
      <div class="oa21-pkce-out">
        <span class="oa21-section-label">伺服器記錄的 <code>code_challenge</code>（Base64URL 去 <code>=</code>）</span>
        <code class="oa21-pkce-out-val" data-oa21-pkce-chal>—</code>
      </div>
    </div>
    <div class="oa21-verify-bar" data-oa21-pkce-verify>—</div>
  </div>
  <div class="oa21-lab-foot">
    <span>LAB 01 · 採用 RFC 7636 附錄 B 標準向量與 DRAFT-IETF-OAUTH-V2-1-17</span>
    <span>純瀏覽器本地運算 · 所有 SHA-256 皆於本機即時執行</span>
  </div>
</section>

---

## 1. 先建立正確心智模型與四大角色（從 0 到 1）

### 飯店房卡比喻：授權（Authorization）≠ 身分認證（Authentication）

想像你入住飯店，先把護照與信用卡交給櫃檯核對。這一步——證明**「你是誰」**——叫做 **身分認證（Authentication / AuthN）**。接著櫃檯發給你一張塑膠房卡，這張卡**只能打開 412 號房**、**明天上午 11 點自動失效**，既打不開飯店保險箱、也看不到你的信用卡號，卡片上甚至沒有印你的名字。當你把房卡貼近 412 號房門鎖時，門鎖根本不在乎你是誰，只檢查這張卡是否持有有效且未過期的 412 號房開門權限——這就是 **授權（Authorization / AuthZ）**。

**OAuth 2.0 與 OAuth 2.1 本質上是「委派授權協定」，本身並不是登入協定！**

- **OAuth 回答的問題：**「這個第三方相片列印 App，可不可以在 Alice 完全不交出雲端密碼的前提下，獲得未來 15 分鐘內『唯讀 Alice 相簿』的權限？」
- **OpenID Connect（OIDC）回答的問題：**建立在 OAuth 2.0/2.1 *正上方* 的 [OpenID Connect Core 1.0](https://openid.net/specs/openid-connect-core-1_0.html) 才加入了 `openid` scope、一份經數位簽章的 **`id_token`（JWT）**（明確認證「使用者是誰」，包含 `sub`、`iss`、`aud`、`auth_time`、`nonce`）以及 `/userinfo` 端點。**千萬不要只憑一張 OAuth `access_token` 就直接當作使用者登入憑證！**

### 協定裡的 4 大核心角色

1. **資源擁有者（Resource Owner／使用者）：**擁有受保護資料（相片、行事曆、銀行帳戶）並能點頭同意授權的人類與其瀏覽器／裝置。
2. **用戶端（Client／應用程式）：**想代表使用者去存取資料的第三方或自家 App（後端網站、純前端 SPA、手機 App 或智慧電視）。
3. **授權伺服器（Authorization Server／AS／IdP）：**受信任的守門員（例如 Google、GitHub、Okta、Keycloak、Auth0），負責驗證使用者身分、顯示權限同意頁，並簽發 Token。
4. **資源伺服器（Resource Server／RS／API）：**真正存放資料的後端 API（`api.example.com/v1/photos`）。它只負責驗證請求帶來的 Token 是否合法與權限是否足夠，從頭到尾不碰使用者密碼。

### 機密型用戶端（Confidential）vs. 公開型用戶端（Public）

設計 OAuth 流程前，第一步一定要先問：**「這個 Client 藏得住秘密嗎？」**

- **機密型用戶端（Confidential Client）：**跑在你完全掌控的後端伺服器上（如 Node.js、Go、Java、Python 後端或 BFF 閘道），能安全保存 `client_secret`、非對稱簽章私鑰（`private_key_jwt`）或 mTLS 用戶端憑證。
- **公開型用戶端（Public Client）：**程式碼直接跑在使用者手上的裝置——**純瀏覽器 SPA**（打開 DevTools 一覽無遺）或**手機／桌面 App**（執行檔可被反編譯）。公開型用戶端**絕對藏不住任何靜態密鑰**。

> **OAuth 2.1 簡化定義：**OAuth 2.1 將兩者定義精簡成最直白的二分法——「在授權伺服器註冊過用戶端憑證的（機密型）」與「沒有用戶端憑證的（公開型）」。

### 全文最關鍵的一張表：前端通道（Front-Channel）vs. 後端通道（Back-Channel）

如果整篇文章只能記住一個架構概念，請牢記這組對照：

| 通道類型 | 實際傳輸方式 | 誰看得到裡面傳的內容？ | 安全上只適合放什麼？ |
| :--- | :--- | :--- | :--- |
| **前端通道（Front-Channel）** | 瀏覽器 `HTTP 302 Found` 重導向（`Location: https://...`） | 瀏覽器本身、歷史紀錄、雲端同步分頁、瀏覽器擴充功能、代理伺服器日誌、`Referer` 標頭、被搶註的手機自訂 URL Scheme | 僅限**公開參數**、**單向雜湊值**（`code_challenge`），以及**極短效且僅能用一次的授權碼**（`code`） |
| **後端通道（Back-Channel）** | 伺服器對伺服器直連 `HTTPS POST`（TLS 1.2+/1.3） | 嚴格僅限用戶端與授權伺服器（使用者與瀏覽器**完全不可見**！） | **高價值機密**：`code_verifier`、用戶端憑證（`private_key_jwt` / `client_secret`）、`access_token`、`refresh_token` |

**為什麼 Authorization Code + PKCE 要多繞一趟，而不直接發 Token？** 因為使用者必須透過瀏覽器（前端通道）親自到授權伺服器登入並點選「同意」，但瀏覽器這條路是**公開可被偷窺的**；所以 OAuth 把流程一刀切成兩半——前端通道只拿來遞送一張「單次取件號碼牌（`code`）」，接著立刻走進上鎖的後端通道密室，憑號碼牌＋密碼學解鎖鑰匙（`code_verifier`）換取真正的 Token！

---

## 2. 核心流程逐微步拆解：Authorization Code + PKCE（Step 0 → Step 9）

現在讓我們拿封包顯微鏡，逐一解剖 OAuth 2.1 所有互動式應用（Web、SPA、手機 App）的唯一標準核心流程：**Authorization Code + PKCE**。

<figure class="mfig-fig">
  <figcaption>
    <div class="mfig-tag">FIG 01 // 全流程時序剖析</div>
    <div class="mfig-fig-title">OAuth 2.1 Authorization Code + PKCE 完整九微步（Step 0 → Step 9）</div>
    <p class="mfig-fig-sub">虛線代表經過瀏覽器網址列、可被側錄的前端通道（Front-Channel）；實線代表伺服器直連、瀏覽器不可見的 TLS 後端通道（Back-Channel）。</p>
  </figcaption>
  <div class="mfig-scroll">
    <svg class="mfig-svg" viewBox="0 0 760 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="OAuth 2.1 Authorization Code + PKCE 9-step sequence diagram">
      <rect x="1" y="1" width="758" height="558" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.7"/>
      <text x="20" y="25" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">流程遙測圖 // 4 大角色 · 前端通道（虛線）與後端通道（實線）完整對照</text>
      <line x1="20" y1="35" x2="740" y2="35" stroke="#DEDDD6" stroke-width="0.7"/>
      <rect x="24" y="45" width="144" height="40" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9"/>
      <text x="96" y="62" text-anchor="middle" font-size="10.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">使用者 / 瀏覽器</text>
      <text x="96" y="76" text-anchor="middle" font-size="9" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">User-Agent</text>
      <rect x="210" y="45" width="144" height="40" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="282" y="62" text-anchor="middle" font-size="10.5" font-weight="800" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">用戶端應用</text>
      <text x="282" y="76" text-anchor="middle" font-size="9" fill="#C9C7BD" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">Web / BFF / SPA</text>
      <rect x="396" y="45" width="144" height="40" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.2"/>
      <text x="468" y="62" text-anchor="middle" font-size="10.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">授權伺服器</text>
      <text x="468" y="76" text-anchor="middle" font-size="9" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">IdP / AS</text>
      <rect x="582" y="45" width="154" height="40" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9"/>
      <text x="659" y="62" text-anchor="middle" font-size="10.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">資源伺服器</text>
      <text x="659" y="76" text-anchor="middle" font-size="9" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">受保護 API</text>
      <line x1="96" y1="85" x2="96" y2="518" stroke="#C6C5BF" stroke-width="0.9" stroke-dasharray="3 3"/>
      <line x1="282" y1="85" x2="282" y2="518" stroke="#8F8E88" stroke-width="0.9" stroke-dasharray="3 3"/>
      <line x1="468" y1="85" x2="468" y2="518" stroke="#8F8E88" stroke-width="0.9" stroke-dasharray="3 3"/>
      <line x1="659" y1="85" x2="659" y2="518" stroke="#C6C5BF" stroke-width="0.9" stroke-dasharray="3 3"/>
      <line x1="282" y1="112" x2="460" y2="112" stroke="#1C1C1A" stroke-width="1.2"/>
      <polygon points="460,108 468,112 460,116" fill="#1C1C1A"/>
      <rect x="196" y="94" width="388" height="14" fill="#F0EFEB"/>
      <text x="390" y="104" text-anchor="middle" font-size="9.2" font-weight="600" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">0 · 探索 /.well-known/oauth-authorization-server（選用 POST /par）</text>
      <rect x="82" y="128" width="402" height="22" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="0.8"/>
      <text x="283" y="142.5" text-anchor="middle" font-size="9.2" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">1 · 產生隨機 state + code_verifier → SHA-256 → code_challenge (S256)</text>
      <line x1="96" y1="178" x2="460" y2="178" stroke="#4A4944" stroke-width="1.2" stroke-dasharray="5 3"/>
      <polygon points="460,174 468,178 460,182" fill="#4A4944"/>
      <rect x="116" y="160" width="332" height="14" fill="#F0EFEB"/>
      <text x="282" y="170.5" text-anchor="middle" font-size="9.2" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">2 · 302 跳轉 /authorize?response_type=code&amp;code_challenge&amp;state</text>
      <rect x="246" y="194" width="446" height="22" fill="#E8E7E1" stroke="#4A4944" stroke-width="0.8"/>
      <text x="469" y="208.5" text-anchor="middle" font-size="9.2" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">3 · 使用者於 AS 完成登入（Passkey/MFA）並核准權限（用戶端不碰密碼）</text>
      <line x1="468" y1="244" x2="104" y2="244" stroke="#4A4944" stroke-width="1.2" stroke-dasharray="5 3"/>
      <polygon points="104,240 96,244 104,248" fill="#4A4944"/>
      <rect x="116" y="226" width="332" height="14" fill="#F0EFEB"/>
      <text x="282" y="236.5" text-anchor="middle" font-size="9.2" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">4 · 302 回調 callback?code=Splx...&amp;state=...&amp;iss=https://auth.example.com</text>
      <rect x="118" y="260" width="328" height="22" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="0.8"/>
      <text x="282" y="274.5" text-anchor="middle" font-size="9.2" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">5 · 校驗 state（防 CSRF）與 iss（RFC 9207 防 Mix-Up）</text>
      <line x1="20" y1="302" x2="740" y2="302" stroke="#1C1C1A" stroke-width="0.9"/>
      <rect x="164" y="293" width="432" height="18" fill="#1C1C1A"/>
      <text x="380" y="305.5" text-anchor="middle" font-size="9" font-weight="700" letter-spacing="0.06em" fill="#F0EFEB" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">TLS 後端通道（伺服器直連 · 瀏覽器完全不可見）</text>
      <line x1="282" y1="342" x2="460" y2="342" stroke="#1C1C1A" stroke-width="1.6"/>
      <polygon points="460,338 468,342 460,346" fill="#1C1C1A"/>
      <rect x="200" y="324" width="352" height="14" fill="#F0EFEB"/>
      <text x="376" y="334.5" text-anchor="middle" font-size="9.4" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">6 · POST /token（附 code + code_verifier + 用戶端認證）</text>
      <line x1="468" y1="388" x2="290" y2="388" stroke="#1C1C1A" stroke-width="1.6"/>
      <polygon points="290,384 282,388 290,392" fill="#1C1C1A"/>
      <rect x="180" y="370" width="414" height="14" fill="#F0EFEB"/>
      <text x="387" y="380.5" text-anchor="middle" font-size="9.3" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">7 · 驗算 SHA256(verifier)===challenge · 立刻作廢 code · 核發 AT + RT</text>
      <line x1="282" y1="436" x2="651" y2="436" stroke="#1C1C1A" stroke-width="1.6"/>
      <polygon points="651,432 659,436 651,440" fill="#1C1C1A"/>
      <rect x="274" y="418" width="394" height="14" fill="#F0EFEB"/>
      <text x="471" y="428.5" text-anchor="middle" font-size="9.3" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">8 · 呼叫 API（Authorization: Bearer / DPoP + JWKS / Introspect）</text>
      <line x1="282" y1="484" x2="460" y2="484" stroke="#1C1C1A" stroke-width="1.4"/>
      <polygon points="460,480 468,484 460,488" fill="#1C1C1A"/>
      <polygon points="290,480 282,484 290,488" fill="#1C1C1A"/>
      <rect x="176" y="466" width="408" height="14" fill="#F0EFEB"/>
      <text x="380" y="476.5" text-anchor="middle" font-size="9.3" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">9 · Refresh Token 輪換（RT₁ → RT₂）· 偵測重用即全族撤銷</text>
      <line x1="20" y1="524" x2="740" y2="524" stroke="#DEDDD6" stroke-width="0.7"/>
      <line x1="24" y1="542" x2="58" y2="542" stroke="#4A4944" stroke-width="1.3" stroke-dasharray="5 3"/>
      <text x="66" y="545.5" font-size="9.2" font-weight="600" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">前端通道（瀏覽器 302 重導向 — 可被觀察）</text>
      <line x1="416" y1="542" x2="450" y2="542" stroke="#1C1C1A" stroke-width="1.6"/>
      <text x="458" y="545.5" font-size="9.2" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">後端通道（伺服器直連 TLS — 私密安全）</text>
    </svg>
  </div>
</figure>

### Step 0：用戶端註冊、自動探索（`RFC 8414`）與選用 PAR（`RFC 9126`）

在第一位使用者按下「連結帳號」之前，開發者須先向授權伺服器註冊應用程式，取得 **`client_id`**，並登錄一組或多組**精確的 `redirect_uri`**（如 `https://app.example.com/cb`）；若是機密型用戶端，同時登錄認證憑證（強烈建議註冊非對稱公鑰 JWK 供 `private_key_jwt` 使用，或 X.509 憑證供 mTLS 使用）。

執行時期，現代用戶端不應寫死端點與公鑰，而應先讀取標準 Metadata 探索端點（[RFC 8414](https://www.rfc-editor.org/rfc/rfc8414)）：

```http
GET /.well-known/oauth-authorization-server HTTP/1.1
Host: auth.example.com
Accept: application/json
```

回應 JSON 會直接提供 `issuer`、`authorization_endpoint`、`token_endpoint`、`jwks_uri`、`code_challenge_methods_supported`（必須包含 `"S256"`），以及 `"authorization_response_iss_parameter_supported": true`（[RFC 9207](https://www.rfc-editor.org/rfc/rfc9207)）。

**金融／高敏進階防護——預先推送授權請求（PAR，[RFC 9126](https://www.rfc-editor.org/rfc/rfc9126)）：**傳統作法會把 `scope`、`redirect_uri`、`code_challenge` 全部放進瀏覽器跳轉網址，使用者或攻擊者可以隨意查看甚至竄改。啟用 PAR 後，機密用戶端會先走**後端通道**直接 `POST /par` 把參數交給授權伺服器，換回一組短效不透明代碼（`request_uri=urn:ietf:params:oauth:request_uri:6esc_11ACC5bwc014ltc14eY22c`），跳轉瀏覽器時網址列裡只會留下 `client_id` 與 `request_uri`！

---

### Step 1：產生密碼學亂數（`state` + PKCE `code_verifier` 與 `code_challenge`）

使用者點下「同意授權」按鈕的瞬間，用戶端呼叫密碼學安全亂數產生器（CSPRNG，如 `crypto.getRandomValues` 或 `crypto.randomBytes`）生出兩組一次性高熵亂數：

1. **`state`（建議 128–256 bits Base64URL）：**寫入與當前瀏覽器綁定的工作階段（後端 `HttpOnly; Secure; SameSite=Lax` Cookie，或 SPA 的 `sessionStorage`）。用途是將待會回來的 Callback 鎖定在這個瀏覽器工作階段，徹底擋掉 **登入 CSRF 攻擊**。
2. **`code_verifier`（[RFC 7636 §4.1](https://www.rfc-editor.org/rfc/rfc7636)）：**長度介於 **43 至 128 字元**、嚴格限定由 URI 未保留 ASCII 字元 `[A-Za-z0-9-._~]` 組成的高熵秘密。實務上產生 **32 位元組（256 bits）**亂數再轉為無補位 Base64URL，剛好是標準推薦的 **43 字元**。

接著執行精確的位元組層級單向轉換（**`S256`**）：

$$\text{code\_challenge} = \text{BASE64URL\_NO\_PAD}\!\Big(\text{SHA-256}\big(\text{ASCII}(\text{code\_verifier})\big)\Big)$$

用 **RFC 7636 附錄 B** 的官方標準測試向量親手算一遍：

1. **原始 `code_verifier`（43 個 ASCII 位元組）：**
   `dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk`
2. **執行 SHA-256（得到 32 bytes 原始摘要，十六進位表示）：**
   `13d31e961a1ad8ec2f16b10c4c982e0876a878ad6df144566ee1894acb3af9c3`
3. **將這 32 bytes 做標準 Base64 編碼：**
   `E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw+cM=`
4. **轉為 Base64URL（`+` 換成 `-`、`/` 換成 `_`、去掉尾端 `=`）：**
   `E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM`

> **為什麼 OAuth 2.1 徹底刪除 PKCE `plain` 方法？** 當年 RFC 7636 曾留了一個偷懶選項 `code_challenge_method=plain`（直接讓 `code_challenge == code_verifier`），但只要攻擊者能看得到瀏覽器網址列，防禦直接歸零。因此 **`draft-ietf-oauth-v2-1` 已正式刪除 `plain`，唯一合法方法只有 `S256`。**

---

### Step 2：前端通道 `302 Found` 重導向至 `/authorize`

用戶端回覆瀏覽器一個 HTTP `302 Found`，把瀏覽器導向授權伺服器：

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

授權伺服器在顯示登入畫面之前，必須先執行嚴格的前置檢查：
- `client_id` 是否存在？
- `redirect_uri` 是否與預先註冊的字串**逐位元組完全一致**（OAuth 2.1 全面禁止萬用字元或前綴比對！）？
- 是否攜帶 `code_challenge` 且 `code_challenge_method === "S256"`？

**關鍵安全鐵律：**只要 `client_id` 或 `redirect_uri` 驗證失敗，授權伺服器**絕不可執行重導向**，必須在自己網域上直接顯示錯誤頁面，否則會被攻擊者當成釣魚專用的 Open Redirector！

---

### Step 3：使用者在授權伺服器登入並點選同意（Consent）

此時瀏覽器網址列明確停在 **`https://auth.example.com`**。使用者確認網址與 TLS 鎖頭無誤後，用密碼、Passkey（WebAuthn）或公司 SSO + MFA 完成登入，接著在授權同意頁看到清楚的範圍說明：「PhotoPrint（`web_app_42`）請求取得權限：**唯讀您的相片（`photos:read`）**」。

仔細體會這一步的核心價值：**第三方用戶端從頭到尾沒見過使用者的密碼、沒碰過 MFA 驗證碼，也拿不到 Passkey。**若是手機原生 App（[RFC 8252](https://www.rfc-editor.org/rfc/rfc8252)），這一步**強制呼叫作業系統瀏覽器**（iOS `ASWebAuthenticationSession`、Android `Chrome Custom Tabs`），**嚴禁使用內嵌 WebView**——除了防止 App 注入腳本側錄密碼，還能自動沿用使用者在系統瀏覽器既有的 SSO 登入狀態。

---

### Step 4：簽發一次性授權碼 `code` 並 `302` 回調（附 `code`、`state`、`iss`）

使用者按下「同意」後，授權伺服器產生一組高熵隨機的授權碼 `code`（存活時間僅 **30–60 秒**），在自家資料庫／Redis 寫入一筆嚴格綁定紀錄：`code` → `{ client_id, redirect_uri, code_challenge, sub, scope, expires_at, used: false }`。

隨即透過前端通道把瀏覽器重導回用戶端的 `redirect_uri`：

```http
HTTP/1.1 302 Found
Location: https://app.example.com/cb?code=SplxlOBeZQQYbYS6WxSbIA&state=x8K2mP9qR4vT1zW6nB3cL7&iss=https%3A%2F%2Fauth.example.com
Cache-Control: no-store
```

請特別留意第三個參數：**`iss=https://auth.example.com`**（[RFC 9207](https://www.rfc-editor.org/rfc/rfc9207)，並在 `draft-ietf-oauth-v2-1-16/17` 正式強化）。這個看似不起眼的 `iss` 參數，正是專門用來封殺多 IdP 環境下著名的 **Authorization Server Mix-Up 攻擊**！

---

### Step 5：用戶端校驗 `state`（防 CSRF）與 `iss`（防 Mix-Up）

當瀏覽器帶著 `GET /cb?code=...&state=...&iss=...` 回到用戶端時，**千萬不要直接拿 `code` 去換 Token！**必須先通過兩道本地閘門：

1. **防登入 CSRF（校驗 `state`）：**以常數時間比對 `req.query.state` 與當前使用者 Session 裡的 `oauth_state`，驗證完立刻刪除 `oauth_state`。若不符直接回傳 `403 Forbidden`——這代表有人試圖把外來的授權碼塞進受害者的瀏覽器工作階段！
2. **防混淆攻擊（校驗 `iss`）：**比對 `req.query.iss` 是否等於用戶端最初發起請求的那座授權伺服器 `issuer`。萬一你的系統串接了多個 IdP、且其中一家被駭，駭客企圖誘騙你把「誠實 IdP」發的 `code` 轉交給「惡意 IdP」的 `/token`，這行比對會立刻抓包並中止流程。

---

### Step 6：切入後端通道直連 `POST /token`（交換正式 Token）

現在用戶端跳脫瀏覽器，直接開一條**伺服器對伺服器的 TLS 連線（後端通道）**打到授權伺服器的 `token_endpoint`：

```http
POST /token HTTP/1.1
Host: auth.example.com
Content-Type: application/x-www-form-urlencoded
Authorization: Basic d2ViX2FwcF80MjpzZWNyZXQ=

grant_type=authorization_code
&code=SplxlOBeZQQYbYS6WxSbIA
&code_verifier=dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk
```

**這裡有三個老手才知道的細節：**

1. **機密型用戶端認證升級：**除了傳統的 `client_secret_basic`（HTTP Basic 標頭）或 `client_secret_post`（表單本文——OAuth 2.1 規定授權伺服器必須支援表單本文傳送用戶端憑證），現代高安全後端強烈建議改用非對稱簽章 **`private_key_jwt`**（[RFC 7523](https://www.rfc-editor.org/rfc/rfc7523)——用私鑰現簽一張 60 秒 JWT 斷言）或 **雙向 TLS（`mTLS`，[RFC 8705](https://www.rfc-editor.org/rfc/rfc8705)）**；公開型用戶端則僅送 `client_id` 並靠 PKCE 證明身分。
2. **OAuth 2.0 與 2.1 的 `redirect_uri` 細微差異：**在 OAuth 2.0（RFC 6749 §4.1.3）中，若 `/authorize` 有送 `redirect_uri`，在 `POST /token` 就必須重複送一次；但在 **OAuth 2.1（`draft-ietf-oauth-v2-1-17`）**中，因為強制 PKCE 已用密碼學鎖死授權碼，**`/token` 請求已正式移除 `redirect_uri` 參數**！（同時相容 2.0 的授權伺服器仍須對 2.0 用戶端接受並驗證該參數。）
3. **保護 `code_verifier`：**只有 Step 1 發起流程的原始用戶端手上握有 `code_verifier`，這條 TLS 後端請求是它唯一一次離開記憶體的時刻。

---

### Step 7：授權伺服器重算 SHA-256、作廢 `code` 並核發 Token

授權伺服器收到 `POST /token` 後，以原子操作依序執行五件事：

1. 查詢 `code` 紀錄，確認未過期且 `code.client_id === 已認證的用戶端`。
2. **重複使用警報（RFC 6749 §4.1.2／RFC 9700）：**若 `code.used === true`，代表發生了授權碼遭竊並被搶先／事後重送！授權伺服器除了拒絕請求，**還必須主動撤銷當初由這組 `code` 核發出去的所有 Access Token 與 Refresh Token**！
3. 原子性標記 `code.used = true`（確保嚴格一次性使用）。
4. 重新計算 `BASE64URL_NO_PAD(SHA256(ASCII(req.code_verifier)))`，並以**常數時間比對函式**（`crypto.timingSafeEqual`）核對資料庫裡的 `code.code_challenge`；只要差一個位元就回傳 `HTTP 400 Bad Request`（`{"error": "invalid_grant"}`）。
5. 核發 Token 並附上 `Cache-Control: no-store`：

```json
{
  "access_token": "eyJhbGciOiJFUzI1NiIsInR5cCI6ImF0K2p3dCIsImtpZCI6IjIwMjYtMTEifQ...",
  "token_type": "Bearer",
  "expires_in": 900,
  "refresh_token": "rt_v1_9a8f7c6e5d4b3a2918",
  "scope": "photos:read"
}
```

> **Draft-17 最新修訂補充：**2026 年 10 月 31 日發布的 `draft-ietf-oauth-v2-1-17` 也終於解決了 RFC 6749 與 RFC 6750 延宕十四年的字元集衝突，將 `access_token` 允許字元統一收緊至嚴格的 HTTP `token68` 語法，徹底避免 Token 字元破壞 HTTP `Authorization` 標頭解析器。

<figure class="mfig-fig">
  <figcaption>
    <div class="mfig-tag">FIG 02 // 密碼學驗算與 TOKEN 生命週期</div>
    <div class="mfig-fig-title">透視 PKCE S256 單向鎖、資源伺服器雙軌驗票與 Refresh Token 輪換機制</div>
    <p class="mfig-fig-sub">三層密碼學設計從頭到尾守護 OAuth 2.1：SHA-256 綁定授權碼、API 端 JWKS／Introspect 驗票，以及 Refresh Token 重用即全族連坐撤銷。</p>
  </figcaption>
  <div class="mfig-scroll">
    <svg class="mfig-svg" viewBox="0 0 760 470" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="PKCE S256 crypto pipeline, JWT vs Opaque token verification, and Refresh Token Rotation">
      <rect x="1" y="1" width="758" height="468" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.7"/>
      <text x="20" y="25" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">A · PKCE S256 單向密碼鎖（RFC 7636 · OAUTH 2.1 已徹底移除 PLAIN 方法）</text>
      <rect x="20" y="38" width="164" height="84" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="32" y="59" font-size="10.2" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">1. code_verifier</text>
      <text x="32" y="79" font-size="9.8" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">43–128 字元（≥256-bit）</text>
      <text x="32" y="106" font-size="9.2" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">嚴格留存用戶端私密處</text>
      <line x1="184" y1="80" x2="202" y2="80" stroke="#1C1C1A" stroke-width="1.2"/>
      <polygon points="202,76 209,80 202,84" fill="#1C1C1A"/>
      <rect x="209" y="38" width="164" height="84" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9"/>
      <text x="221" y="59" font-size="10.2" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">2. SHA-256 + Base64URL</text>
      <text x="221" y="79" font-size="9.8" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">32-byte 單向雜湊不可逆</text>
      <text x="221" y="106" font-size="9.2" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">去 '=' · +→- · /→_</text>
      <line x1="373" y1="80" x2="391" y2="80" stroke="#1C1C1A" stroke-width="1.2"/>
      <polygon points="391,76 398,80 391,84" fill="#1C1C1A"/>
      <rect x="398" y="38" width="164" height="84" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9"/>
      <text x="410" y="59" font-size="10.2" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">3. code_challenge</text>
      <text x="410" y="79" font-size="9.8" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">隨 /authorize 網址送出</text>
      <text x="410" y="106" font-size="9.2" fill="#65645E" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">AS 將其與 code 綁定</text>
      <line x1="562" y1="80" x2="580" y2="80" stroke="#1C1C1A" stroke-width="1.2"/>
      <polygon points="580,76 587,80 580,84" fill="#1C1C1A"/>
      <rect x="587" y="38" width="153" height="84" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="599" y="59" font-size="10.2" font-weight="800" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">4. /token 端點驗算</text>
      <text x="599" y="79" font-size="9.5" fill="#DCDAD2" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">SHA256(verifier)===chal</text>
      <text x="599" y="106" font-size="9.2" font-weight="700" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">常數時間比對防側信道</text>
      <line x1="20" y1="142" x2="740" y2="142" stroke="#DEDDD6" stroke-width="0.7"/>
      <text x="20" y="164" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">B · 資源伺服器驗票雙軌模式（不透明 Token 與自包含 JWT 比較）</text>
      <rect x="20" y="178" width="350" height="106" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9"/>
      <text x="34" y="201" font-size="12" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">不透明 Token（Opaque Reference）</text>
      <text x="34" y="222" font-size="10" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">隨機識別字串，本身不帶資料</text>
      <text x="34" y="244" font-size="10" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">RS 呼叫 AS POST /introspect（RFC 7662）</text>
      <text x="34" y="268" font-size="9.5" fill="#65645E" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">優點：可即時撤銷 · 代價：多一次內網查詢</text>
      <rect x="390" y="178" width="350" height="106" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.0"/>
      <text x="404" y="201" font-size="12" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">自包含 JWT（RFC 9068）</text>
      <text x="404" y="222" font-size="10" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">header.payload.signature（ES256 / RS256）</text>
      <text x="404" y="244" font-size="10" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">RS 以快取 JWKS 公鑰就地離線驗章</text>
      <text x="404" y="268" font-size="9.5" font-weight="600" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">必查：sig · iss · aud · exp · scope · cnf.jkt</text>
      <line x1="20" y1="304" x2="740" y2="304" stroke="#DEDDD6" stroke-width="0.7"/>
      <text x="20" y="326" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">C · REFRESH TOKEN 輪換與重放全族撤銷（OAUTH 2.1 公開用戶端強制規格）</text>
      <text x="24" y="346" font-size="9.5" font-weight="700" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">合法用戶正常輪換</text>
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
      <text x="112" y="439" text-anchor="middle" font-size="9.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">遭竊的 RT₁ 被重放！</text>
      <rect x="218" y="406" width="522" height="44" fill="#1C1C1A"/>
      <text x="479" y="432" text-anchor="middle" font-size="10.5" font-weight="800" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">觸發重用警報 → 立即全族連坐撤銷（RT₁／RT₂／RT₃ 全數作廢）</text>
    </svg>
  </div>
</figure>

---

### Step 8：呼叫資源伺服器（`Bearer` vs. `DPoP`/`mTLS`）與驗票（`Opaque` vs. `JWT`）

拿到 `access_token` 後，用戶端將它放入 HTTP `Authorization` 標頭呼叫受保護的 API：

```http
GET /v1/photos HTTP/1.1
Host: api.example.com
Authorization: Bearer eyJhbGciOiJFUzI1NiIsInR5cCI6ImF0K2p3dCIsImtpZCI6IjIwMjYtMTEifQ...
```

**OAuth 2.1 絕對禁令：**嚴禁把 Access Token 塞進 URL 查詢參數（`GET /v1/photos?access_token=...`），因為網址查詢參數會全面外洩進 Nginx／CDN 日誌、瀏覽器歷史與 `Referer` 標頭！

#### 進階防盜：發送者綁定憑證（Sender-Constrained：`DPoP` RFC 9449 與 `mTLS` RFC 8705）

傳統的 **Bearer Token** 就像現金「認票不認人」，誰偷走就能直接刷卡消費。想要讓「即使 Token 被偷也完全不能用」，現代高安全架構採用**持有證明（Proof of Possession）**：
- **DPoP（[RFC 9449](https://www.rfc-editor.org/rfc/rfc9449)）：**連瀏覽器 SPA（靠不可匯出的 Web Crypto `CryptoKey` 金鑰對）與手機 App 都能用！用戶端每次向 `/token` 換票與呼叫 API 時，都會用私鑰對當次的 HTTP 方法（`htm: "GET"`）、目標網址（`htu`）、Token 雜湊（`ath`）、時間戳（`iat`）與隨機 `jti` 現簽一個 `DPoP:` JWT 標頭；授權伺服器會把該公鑰指紋（`cnf.jkt`）焊進 Access Token 裡。攻擊者就算偷走 Access Token，沒有對應私鑰一樣無法偽造 DPoP 證明！
- **雙向 TLS（`mTLS`，[RFC 8705](https://www.rfc-editor.org/rfc/rfc8705)）：**把 Access Token 綁定至用戶端的 X.509 憑證指紋（`cnf.x5t#S256`），是金融開放銀行（FAPI）與微服務內網的黃金標準。

#### 資源伺服器如何驗證這張 Token？

OAuth 刻意不強制規定 `access_token` 的內部格式，實務上分成兩大流派：

| 設計流派 | 資源伺服器如何驗票？ | 優點 | 取捨與代價 |
| :--- | :--- | :--- | :--- |
| **不透明 Token（Opaque Reference）** | 純隨機字串，不含明文資料。資源伺服器經後端通道呼叫 AS 的 `POST /introspect`（[RFC 7662](https://www.rfc-editor.org/rfc/rfc7662)）。 | 可即時撤銷；完全不對外暴露內部使用者欄位。 | 每次未命中快取的 API 請求多一次對 AS 的內網查詢（需搭配短效 Redis 快取）。 |
| **自包含 JWT**（[RFC 9068](https://www.rfc-editor.org/rfc/rfc9068)） | 經數位簽章的 `header.payload.signature`（`ES256`／`RS256`）。資源伺服器從 `jwks_uri` 快取公鑰**就地離線驗章**。 | 極速、零跨服務查詢、輕鬆水平擴展到百萬 QPS。 | 過期前難以即時撤銷——因此 **JWT 有效期限務必壓短（5–15 分鐘）**！ |

**每座資源伺服器驗 JWT 時不可漏掉的 6 道必檢清單：**
1. **驗證數位簽章：**用符合 `kid` 的快取 JWKS 公鑰驗章，且**嚴格鎖死允許的演算法白名單**（拒絕 `alg: "none"`，並防範把 RSA 公鑰誤當 HMAC 密鑰的演算法混淆攻擊）。
2. **驗證 `typ`：**確認為 `at+jwt`（RFC 9068），防止拿 OIDC 的 `id_token` 混充 `access_token`！
3. **驗證 `iss`：**完全等於受信任的授權伺服器 Issuer。
4. **驗證 `aud`：**包含**本資源伺服器自身識別碼**（防止為 API-A 簽發的 Token 被拿去呼叫 API-B）。
5. **驗證 `exp > now` 與 `nbf <= now`**（可容許極小時間偏移，如 ≤ 30 秒）。
6. **驗證 `scope`／權限**（若採 DPoP／mTLS，同時核對 `cnf.jkt` 或 `cnf.x5t#S256`）。

---

### Step 9：Access Token 過期與 Refresh Token 輪換重用偵測

因為 Access Token 刻意設計得極短命（5–15 分鐘），當它過期時，用戶端會透過後端通道呼叫 `POST /token`（`grant_type=refresh_token`），無縫換發新的 Access Token 而無需打擾使用者重新登入。

對機密型用戶端來說，Refresh Token 本來就有用戶端認證保護；但對**公開型用戶端（SPA／手機 App）**而言，過去一張能重複使用 30 天的靜態 Refresh Token 一旦外洩，攻擊者就能悄無聲息地盜用整整一個月！

**OAuth 2.1 下達強制令（整合 RFC 9700 §4.14.2）：**發給公開型用戶端的 Refresh Token 必須二選一：
1. **發送者綁定（Sender-Constrained）**（以 DPoP 或 mTLS 綁死金鑰），**或**
2. **一次性輪換＋重用偵測（Rotation with Reuse Detection）：**
   - 每次用戶端拿 `RT₁` 換票時，授權伺服器立刻把 `RT₁` 標記為**已耗用**，並在同一個 **Token 家族（`#F-901`）**下核發新一代 `RT₂`。
   - 假設攻擊者偷走了一份 `RT₁`。無論是合法用戶還是攻擊者誰先刷新，家族都會推進到 `RT₂`；幾分鐘後，另一方必然拿舊的 `RT₁` 來換票，授權伺服器立刻在「已耗用清單」撞見 `RT₁`——這就是外洩複製的鐵證！
   - **即時核彈級止血：**伺服器絕不只是拒絕 `RT₁`，而是**立刻撤銷整個 Token 家族（`RT₁`、`RT₂` 與所有子 Token 全數作廢）**，直接把攻擊者踢出去，合法用戶下次重新登入即可恢復。
   - 依據 2026 年 8 月定案的 **RFC 10017 §6.3.2.3**，瀏覽器端 Refresh Token 還必須設定**絕對最長存活時間**與**閒置逾時**，不允許瀏覽器會話無限續命。

---

## 3. 其他所有 OAuth 2.0／2.1 授權模式全解析（保留強化 vs. 永久刪除）

並非所有場景都有人類坐在瀏覽器前。以下整理所有其他官方授權模式，以及哪些已被 OAuth 2.1 永久處決。

### 保留與現役授權模式

#### 1. Client Credentials 授權（M2M 微服務對微服務 — OAuth 2.1 §4.2）
- **適用場景：**後端微服務互叫、排程批次工作、CI/CD 管線——**全程無人類使用者介入**。
- **步驟拆解：**機密後端服務直接走後端通道 `POST /token`（`grant_type=client_credentials`），以 `private_key_jwt` 或 `mTLS` 完成認證，取回短效 `access_token`（依規範**不發 `refresh_token`**，過期重拿即可）。
- **鐵律：**公開型用戶端（瀏覽器／手機 App）嚴禁使用 Client Credentials。

#### 2. Device Authorization 授權（[RFC 8628](https://www.rfc-editor.org/rfc/rfc8628) — 智慧電視、IoT、SSH CLI）
- **適用場景：**能連網但沒有本機瀏覽器或不便打字的裝置（Apple TV、遊戲機、`gh auth login` 終端機工具）。
- **步驟拆解：**
  1. 裝置呼叫 `POST /device_authorization` → 取得高熵 `device_code`、人類易讀短碼 `user_code`（如 `WDJB-MJHT`）、驗證網址 `verification_uri`、有效秒數與輪詢間隔 `interval`（如 `5` 秒）。
  2. 裝置畫面顯示驗證網址／QR Code 與 `WDJB-MJHT`。
  3. 使用者拿起手機或筆電（直接使用既有的 Passkey 與 MFA！）開啟驗證頁、輸入 `WDJB-MJHT` 並核准。
  4. 同時裝置每隔 `interval` 秒輪詢 `POST /token`（`grant_type=urn:ietf:params:oauth:grant-type:device_code`）。使用者尚未核准前伺服器回傳 `400 {"error": "authorization_pending"}`；若輪詢太急則回傳 `slow_down`（要求強制再加 `+5` 秒退避）；核准後下一次輪詢便回傳 `200 OK` 與 Token。
- **安全提醒：**Device Grant 近年常遭遠端釣魚濫用（詐騙集團騙受害者輸入攻擊者申請的 `user_code`），驗證畫面務必顯示清楚的裝置資訊與反釣魚警語。

#### 3. Token Exchange（[RFC 8693](https://www.rfc-editor.org/rfc/rfc8693) — 微服務委派與權限縮減）
- **適用場景：**微服務 A 收到使用者的 Token（`aud: service-a`），需要代表該使用者往下呼叫微服務 B（`aud: service-b`）——此時直接轉送原 Token 會因為 `aud` 不符而被拒絕（且權限過大）。
- **作法：**服務 A 帶著原 `subject_token` 向 `/token` 呼叫 `grant_type=urn:ietf:params:oauth:grant-type:token-exchange` 指定目標 `audience`，由授權伺服器換發一張權限更窄、並以 `act`（Actor Claim）清楚記錄「服務 A 代表 Alice 執行」的下游專用 Token。

---

### OAuth 2.1 永久刪除的兩大危險授權（以及它們如何一步步爆雷）

#### ✕ 1. Implicit 隱式授權（`response_type=token`）— 已刪除
- **過去的作法：**跳過授權碼與後端通道，直接把活生生的 `access_token` 塞在瀏覽器重導向網址 `#fragment` 裡（`https://spa.example.com/cb#access_token=eyJ...`）。
- **逐點剖析為何必然爆雷：**
  1. **零發送對象驗證：**授權伺服器無法確認到底是誰收走了 `#access_token`，直接敞開 **Access Token 注入攻擊**大門。
  2. **全方位網址外洩：**Bearer Token 明文留在瀏覽器歷史、雲端同步分頁、惡意擴充功能與任何能讀 `window.location.hash` 的第三方追蹤腳本裡。
  3. **Open Redirector 毀滅鏈：**只要網站任何一處存在站內跳轉漏洞，瀏覽器會在重導過程中把 `#fragment` 完整原封不動送到 `attacker.com`！
  4. **無法發 Refresh Token 且隱藏 iframe 續期已失效：**現代瀏覽器封鎖第三方 Cookie 後，舊式靜默 iframe 續期早已全面失靈。

#### ✕ 2. Resource Owner Password Credentials（`grant_type=password`／ROPC）— 已刪除
- **過去的作法：**讓使用者把帳號密碼直接打進第三方 App 的表單裡，再由 App 拿去 `POST /token`。
- **為何徹底違背 OAuth 精神：**
  1. **直接摧毀委派授權核心目的：**所有用戶端都看得到、存得下甚至會外洩使用者的主密碼。
  2. **完全不相容現代強認證：**跟 MFA、Passkey（WebAuthn）、硬體安全金鑰、Magic Link、企業 SSO 全數無緣。
  3. **幫釣魚網站做免費教育訓練：**養成使用者隨手把主密碼貼進任何第三方 App 的壞習慣。

---

## 4. OAuth 2.0 → OAuth 2.1 完整整合與安全差異總表

由 Dick Hardt、Aaron Parecki 與 Torsten Lodderstedt 共同主編的 OAuth 2.1（最新草案 **`draft-ietf-oauth-v2-1-17`**，2026 年 10 月 31 日發布）正處於 IETF OAuth 工作小組送交 IESG 審查前的最後衝刺階段。它不是推倒重來的 OAuth 3.0，而是把 **6 份關鍵 RFC**（RFC 6749、RFC 6750、RFC 7636、RFC 8252、RFC 9700、RFC 10017）無縫整併為同一份現代標準。

<figure class="mfig-fig">
  <figcaption>
    <div class="mfig-tag">FIG 03 // 規範演進總覽</div>
    <div class="mfig-fig-title">OAuth 2.1 如何將十四年分散的 OAuth 2.0 安全 RFC 淬鍊成一套防禦基線</div>
    <p class="mfig-fig-sub">六條強制收緊規則把 2012–2026 的龐大 RFC 生態過濾為三大核心授權，同時永久移除 Implicit 與 ROPC。</p>
  </figcaption>
  <div class="mfig-scroll">
    <svg class="mfig-svg" viewBox="0 0 760 420" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="OAuth 2.0 to OAuth 2.1 specification consolidation and grant evolution map">
      <rect x="1" y="1" width="758" height="418" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.7"/>
      <text x="20" y="25" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">規範整合全景 // OAUTH 2.0 (2012) + 6 大 RFC → OAUTH 2.1 (DRAFT-IETF-OAUTH-V2-1-17)</text>
      <line x1="20" y1="36" x2="740" y2="36" stroke="#DEDDD6" stroke-width="0.7"/>
      <text x="20" y="60" font-size="10" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">OAUTH 2.0 演進家族（2012–2026）</text>
      <text x="318" y="60" font-size="10" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">OAUTH 2.1 強制收緊</text>
      <text x="530" y="60" font-size="10" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">OAUTH 2.1 最終版圖</text>
      <rect x="20" y="76" width="268" height="44" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.8"/>
      <text x="30" y="93" font-size="10" font-weight="800" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">RFC 6749 (2012)</text>
      <text x="30" y="110" font-size="9.2" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">核心 4 種授權（Auth Code / Implicit / ROPC / M2M）</text>
      <rect x="20" y="130" width="268" height="44" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.8"/>
      <text x="30" y="147" font-size="10" font-weight="800" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">RFC 6750 (2012)</text>
      <text x="30" y="164" font-size="9.2" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">Bearer Token 傳輸（曾允許 ?access_token 查詢）</text>
      <rect x="20" y="184" width="268" height="44" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.8"/>
      <text x="30" y="201" font-size="10" font-weight="800" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">RFC 7636 (2015)</text>
      <text x="30" y="218" font-size="9.2" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">PKCE 擴充規格（S256 與 plain）</text>
      <rect x="20" y="238" width="268" height="44" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.8"/>
      <text x="30" y="255" font-size="10" font-weight="800" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">RFC 8252 (2017)</text>
      <text x="30" y="272" font-size="9.2" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">原生 App 規範（強制使用系統瀏覽器）</text>
      <rect x="20" y="292" width="268" height="44" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="0.8"/>
      <text x="30" y="309" font-size="10" font-weight="800" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">RFC 9700 (2025)</text>
      <text x="30" y="326" font-size="9.2" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">OAuth 2.0 安全最佳實踐（BCP 240）</text>
      <rect x="20" y="346" width="268" height="44" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="0.8"/>
      <text x="30" y="363" font-size="10" font-weight="800" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">RFC 10017 (2026)</text>
      <text x="30" y="380" font-size="9.2" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">瀏覽器應用規範（BCP 212 · 優先採 BFF）</text>
      <line x1="288" y1="234" x2="310" y2="234" stroke="#1C1C1A" stroke-width="1.3"/>
      <polygon points="310,230 318,234 310,238" fill="#1C1C1A"/>
      <rect x="318" y="84" width="182" height="38" fill="#1C1C1A"/>
      <text x="328" y="107" font-size="9.5" font-weight="700" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">1 · 全面強制 PKCE (S256)</text>
      <rect x="318" y="135" width="182" height="38" fill="#1C1C1A"/>
      <text x="328" y="158" font-size="9.5" font-weight="700" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">2 · redirect_uri 精確比對</text>
      <rect x="318" y="186" width="182" height="38" fill="#1C1C1A"/>
      <text x="328" y="209" font-size="9.5" font-weight="700" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">3 · 禁止 URL 夾帶 Bearer</text>
      <rect x="318" y="237" width="182" height="38" fill="#1C1C1A"/>
      <text x="328" y="260" font-size="9.5" font-weight="700" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">4 · 公開 RT 輪換或綁定</text>
      <rect x="318" y="288" width="182" height="38" fill="#1C1C1A"/>
      <text x="328" y="311" font-size="9.5" font-weight="700" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">5 · 移除 PKCE plain 方法</text>
      <rect x="318" y="339" width="182" height="38" fill="#1C1C1A"/>
      <text x="328" y="362" font-size="9.5" font-weight="700" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">6 · /token 移除 redirect_uri</text>
      <line x1="500" y1="168" x2="522" y2="168" stroke="#1C1C1A" stroke-width="1.3"/>
      <polygon points="522,164 530,168 522,172" fill="#1C1C1A"/>
      <line x1="500" y1="336" x2="522" y2="336" stroke="#8F8E88" stroke-width="1.2" stroke-dasharray="4 3"/>
      <polygon points="522,332 530,336 522,340" fill="#8F8E88"/>
      <rect x="530" y="76" width="210" height="190" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.1"/>
      <text x="542" y="94" font-size="8.8" font-weight="800" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">保留並強化的授權模式</text>
      <line x1="542" y1="101" x2="728" y2="101" stroke="#C6C5BF" stroke-width="0.7"/>
      <text x="542" y="120" font-size="10" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">• Auth Code + PKCE (S256)</text>
      <text x="542" y="151" font-size="10" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">• Client Credentials (M2M)</text>
      <text x="542" y="182" font-size="10" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">• Refresh Token（強化版）</text>
      <text x="542" y="213" font-size="10" font-weight="500" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">• + 擴充：Device (RFC 8628)</text>
      <text x="542" y="244" font-size="10" font-weight="500" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">• + 擴充：Token Exch. (8693)</text>
      <rect x="530" y="284" width="210" height="106" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1.0" stroke-dasharray="5 3"/>
      <text x="542" y="302" font-size="8.8" font-weight="800" letter-spacing="0.06em" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">永久刪除的危險授權</text>
      <line x1="542" y1="308" x2="728" y2="308" stroke="#C6C5BF" stroke-width="0.7"/>
      <text x="542" y="326" font-size="9.4" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">✕ Implicit (response_type=token)</text>
      <text x="542" y="356" font-size="9.4" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">✕ ROPC (grant_type=password)</text>
    </svg>
  </div>
</figure>

| 比較面向 | OAuth 2.0（`RFC 6749`／`RFC 6750`，2012） | OAuth 2.1（`draft-ietf-oauth-v2-1-17`，2026 年 10 月） | 規範出處 |
| :--- | :--- | :--- | :--- |
| **PKCE（`code_challenge`）** | 2015 年另增的選配擴充；允許弱 `plain` | **所有 Auth Code 用戶端強制啟用（限 `S256`）；正式刪除 `plain`**\* | RFC 7636 · RFC 9700 · OAuth 2.1 §4.1 |
| **`redirect_uri` 比對規則** | 允許前綴／萬用字元比對 | **強制逐字元精確比對**（僅 RFC 8252 原生本機 loopback 埠號例外） | RFC 9700 §4.1.3 · RFC 8252 |
| **Implicit（`response_type=token`）** | 核心授權模式之一 | **永久刪除** | RFC 9700 §2.1.2 · OAuth 2.1 §10.1 |
| **ROPC（`grant_type=password`）** | 核心授權模式之一 | **永久刪除** | RFC 9700 §2.4 · OAuth 2.1 |
| **URL 查詢參數夾帶 Token** | 曾允許 `?access_token=...`（RFC 6750 §2.3） | **嚴格禁止**——僅限 `Authorization` 標頭 | RFC 9700 §4.3.2 |
| **公開用戶端 Refresh Token** | 常見可重複使用的長效靜態 RT | **強制「發送者綁定（DPoP／mTLS）」或「一次性輪換＋重用偵測」** | RFC 9700 §4.14.2 |
| **瀏覽器 Refresh Token 壽命** | 無強制規定 | **新增絕對最長存活時間與閒置逾時限制** | RFC 10017 §6.3.2.3 |
| **`POST /token` 裡的 `redirect_uri`** | 若 `/authorize` 有送就必送 | **從 `/token` 請求正式移除**（由 PKCE 鎖定；相容伺服器仍可支援 2.0） | OAuth 2.1 §10.2 |
| **請求本文傳送用戶端憑證** | 伺服器可選支援 | **授權伺服器必須支援**於請求本文接收用戶端憑證 | OAuth 2.1 §2.4 |
| **防 Mix-Up（`iss` 參數）** | RFC 6749 未定義 | **整合 RFC 9207 `iss` 參數**於授權回調 | RFC 9207 · RFC 9700 |
| **Access Token 允許字元集** | RFC 6749 與 RFC 6750 ABNF 語法衝突 | 統一收緊為更嚴謹的 HTTP **`token68`** 字元集（`draft-17`） | `draft-ietf-oauth-v2-1-17` |

> **\*驗證自 `draft-ietf-oauth-v2-1` 原文的唯一極窄 PKCE 例外條款：**OAuth 2.1 對*所有*用戶端（包含後端機密用戶端！）都強制要求 PKCE，除非**同時滿足以下兩個條件**：（1）該用戶端是**機密型用戶端**，且（2）授權伺服器在該次特定部署與請求中，有**合理確信（reasonable assurance）**用戶端已正確實作 OpenID Connect 的 **`nonce`** 驗證機制。但即便滿足兩者，草案仍明確**強烈建議（RECOMMENDED）繼續開啟 PKCE**——因為 OIDC `nonce` 是等到用戶端「已經換出 Token 後」才事後拒絕，而 PKCE 能讓授權伺服器在 `/token` 端點**事前直接攔截、連一張 Token 都不發！**

---

## 5. 互動攻防矩陣與 2026 用戶端架構選型（`RFC 10017`）

現在進入**互動實驗室 02**，點選六大真實世界最惡名昭彰的 OAuth 攻擊手法，直接對照「裸跑 OAuth 2.0 怎麼被攻破」與「OAuth 2.1 強制用哪一行協定層斷言把漏洞焊死」。

<section class="oa21-lab" data-oa21-threats data-lang="zh-hant" aria-labelledby="oa21-lab2-title">
  <div class="oa21-lab-head">
    <div>
      <span class="oa21-lab-kicker">即時互動實驗室 // 02 · 真實攻防對照矩陣</span>
      <h3 class="oa21-lab-title" id="oa21-lab2-title">六大經典 OAuth 實戰攻擊：裸跑 2.0 怎麼倒 vs. 2.1 如何封殺</h3>
      <p class="oa21-lab-sub">點選任一攻擊情境，檢視漏洞發生的確切步驟、攻擊鏈路，以及 RFC 9700 與 OAuth 2.1 的強制防禦條件。</p>
    </div>
    <span class="oa21-lab-badge">6 種攻擊向量</span>
  </div>
  <span class="oa21-section-label">選擇威脅情境</span>
  <div class="oa21-chip-row" role="group" aria-label="選擇 OAuth 攻擊情境">
    <button type="button" class="oa21-chip" data-oa21-threat="intercept" aria-pressed="true">01 · 授權碼攔截攻擊</button>
    <button type="button" class="oa21-chip" data-oa21-threat="csrf" aria-pressed="false">02 · 登入 CSRF 綁定劫持</button>
    <button type="button" class="oa21-chip" data-oa21-threat="mixup" aria-pressed="false">03 · 多 IdP Mix-Up 混淆</button>
    <button type="button" class="oa21-chip" data-oa21-threat="redirect" aria-pressed="false">04 · Open Redirector 竊碼</button>
    <button type="button" class="oa21-chip" data-oa21-threat="rtreplay" aria-pressed="false">05 · Refresh Token 重放</button>
    <button type="button" class="oa21-chip" data-oa21-threat="queryleak" aria-pressed="false">06 · URL 查詢參數外洩</button>
  </div>
  <p class="oa21-section-label" data-oa21-t-step>漏洞觸發步驟：—</p>
  <div class="oa21-threat-grid">
    <div class="oa21-threat-card">
      <span class="oa21-threat-kicker">裸跑 OAUTH 2.0 (RFC 6749) — 攻擊如何得手</span>
      <h4 data-oa21-t-o20-title>—</h4>
      <p data-oa21-t-o20-body>—</p>
    </div>
    <div class="oa21-threat-card oa21-threat-card--ink">
      <span class="oa21-threat-kicker">OAUTH 2.1 (DRAFT-17) + RFC 9700 — 強制防禦機制</span>
      <h4 data-oa21-t-o21-title>—</h4>
      <p data-oa21-t-o21-body>—</p>
    </div>
  </div>
  <span class="oa21-section-label">實作必備的協定層驗證條件</span>
  <div class="oa21-assert-bar" data-oa21-t-assert>—</div>
  <div class="oa21-lab-foot">
    <span>LAB 02 · 依據 RFC 9700 (BCP 240) 與 RFC 10017 (BCP 212) 編製</span>
    <span>每一項防禦皆對應可落地執行的程式碼斷言</span>
  </div>
</section>

### 2026 年做網站與 App，該選哪種用戶端架構？

2026 年 8 月，IETF 正式出版了 **[RFC 10017（BCP 212）：瀏覽器應用 OAuth 2.0 最佳實踐](https://www.rfc-editor.org/rfc/rfc10017)**。這份規範給出了一個極度坦白的核心結論：**只要瀏覽器頁面裡存在任何 XSS 漏洞或遭投毒的第三方 npm 套件，瀏覽器內無論 `localStorage`、`sessionStorage`、IndexedDB 還是記憶體變數，通通守不住 OAuth Token。**因此對金融、企業後台或高敏網站，RFC 10017 強烈建議採納 **Backend-For-Frontend（BFF）架構**——把 OAuth 交換與 Token 全部留在伺服器端，瀏覽器僅拿一張 `HttpOnly; Secure; SameSite` Session Cookie。

<figure class="fig">
  <img src="/images/oauth-2-1/fig-client-architecture.avif" alt="OAuth 2.1 用戶端架構決策矩陣，對照 Web App / BFF、純瀏覽器 SPA、手機與桌面原生 App、M2M 微服務與智慧電視／IoT CLI 的用戶端類型、強制授權流程、Token 儲存綁定策略與主要 RFC 規範" width="1200" height="650" loading="lazy" />
  <figcaption><strong>FIG 04 // 用戶端架構選型矩陣：</strong>依據 RFC 10017（2026 年 8 月）、RFC 8252、RFC 8628 與 RFC 9700 選擇最適合你的 OAuth 2.1 授權與 Token 保管策略。</figcaption>
</figure>

---

## 6. 上線前必查的 10 項生產環境檢核清單

任何 OAuth 2.0／2.1 專案上線前，請逐條打勾確認：

1. **所有人類互動應用一律採用 Authorization Code + PKCE（`S256`）**——完全停用 Implicit（`response_type=token`）與 ROPC（`grant_type=password`）。
2. **每次交易皆重新產生 256-bit 隨機 `code_verifier` 與 `state`**，綁定當前瀏覽器工作階段，使用後或發生錯誤時立即清除。
3. **`redirect_uri` 全面精確登錄**——零萬用字元、零路徑穿越、回調網域不得存在 Open Redirector。
4. **回調時強制核對 `iss`（[RFC 9207](https://www.rfc-editor.org/rfc/rfc9207)）**（特別是支援多 IdP 登入的系統）。
5. **高敏 Web／SPA 優先採納 BFF（[RFC 10017](https://www.rfc-editor.org/rfc/rfc10017)）**，讓瀏覽器 JavaScript 徹底零接觸 OAuth Token。
6. **絕不把 Access Token 放進 URL 查詢參數**——僅透過 `Authorization: Bearer` 或 `Authorization: DPoP` 標頭傳輸。
7. **自包含 JWT 效期控制在 5–15 分鐘內**，並在每座資源伺服器落實 6 項驗證（鎖定 `alg` 驗章、`typ`、`iss`、`aud`、`exp`/`nbf`、`scope`）。
8. **所有公開型用戶端強制啟用 Refresh Token 輪換＋重用全族撤銷**（或改用 DPoP／mTLS 發送者綁定）。
9. **後端機密服務優先採用 `private_key_jwt` 或 `mTLS`**，逐步淘汰容易外洩的靜態共享 `client_secret`。
10. **絕不混淆「授權」與「登入」**——需要確認使用者真實身分時，務必疊加 **OpenID Connect（OIDC）**並嚴格驗證簽章過的 `id_token`（`iss`、`aud`、`exp`、`nonce`）。

---

## 總結帶走的一句話

只要先在腦中畫清**公開可側錄的前端通道（瀏覽器 `302` 重導向）**與**私密上鎖的後端通道（TLS 直連 `POST`）**這條分界線，再把 **PKCE（`S256`）**看成一把把兩條通道鎖在一起的單向 SHA-256 密碼鎖，OAuth 就不再是一堆死背不完的雜亂參數。從 `state`、`code_challenge`、`iss`、`code_verifier` 到 `aud`、`cnf.jkt` 與輪換式 `refresh_token`，每一個欄位背後都對應著一場真實世界發生過的安全攻防。吃透這九微步，未來無論設計系統、除錯封包還是做資安審查，你都能一眼看穿整個現代 OAuth 2.1 與 OIDC 生態系。

<p class="mfig-source-note"><span class="mfig-source-label">已驗證官方原始連結</span> <a href="https://oauth.net/2.1/">OAuth 2.1 (oauth.net)</a> · <a href="https://github.com/oauth-wg/oauth-v2-1">IETF WG 草案：draft-ietf-oauth-v2-1-17（2026-10-31）</a> · <a href="https://www.rfc-editor.org/rfc/rfc6749">RFC 6749 (OAuth 2.0)</a> · <a href="https://www.rfc-editor.org/rfc/rfc6750">RFC 6750 (Bearer Tokens)</a> · <a href="https://www.rfc-editor.org/rfc/rfc7636">RFC 7636 (PKCE)</a> · <a href="https://www.rfc-editor.org/rfc/rfc7662">RFC 7662 (Token Introspection)</a> · <a href="https://www.rfc-editor.org/rfc/rfc8252">RFC 8252 (Native Apps)</a> · <a href="https://www.rfc-editor.org/rfc/rfc8414">RFC 8414 (AS Metadata)</a> · <a href="https://www.rfc-editor.org/rfc/rfc8628">RFC 8628 (Device Grant)</a> · <a href="https://www.rfc-editor.org/rfc/rfc8693">RFC 8693 (Token Exchange)</a> · <a href="https://www.rfc-editor.org/rfc/rfc8705">RFC 8705 (mTLS)</a> · <a href="https://www.rfc-editor.org/rfc/rfc9068">RFC 9068 (JWT Access Tokens)</a> · <a href="https://www.rfc-editor.org/rfc/rfc9126">RFC 9126 (PAR)</a> · <a href="https://www.rfc-editor.org/rfc/rfc9207">RFC 9207 (AS Issuer ID)</a> · <a href="https://www.rfc-editor.org/rfc/rfc9449">RFC 9449 (DPoP)</a> · <a href="https://www.rfc-editor.org/rfc/rfc9700">RFC 9700 (Security BCP / BCP 240)</a> · <a href="https://www.rfc-editor.org/rfc/rfc10017">RFC 10017 (Browser-Based Apps / BCP 212)</a> · <a href="https://openid.net/specs/openid-connect-core-1_0.html">OpenID Connect Core 1.0</a></p>

<script defer src="/js/oauth-2-1-demo.js"></script>
