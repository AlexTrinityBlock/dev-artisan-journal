---
title: "OAuth 2.0 與 OAuth 2.1 每一小步徹底圖解：從 HTTP 302、SHA-256 一路精通 PKCE、DPoP 與 Refresh Token 輪換"
description: "專為「懂基本 HTTP 與雜湊／數位簽章的新人」打造的低負擔、零跳步實戰手冊：不藏在 Tab 裡，每一個微步都附專屬 A → B 單色編輯流程圖，從基礎觀念一路平緩讀通 OAuth 2.1（draft-ietf-oauth-v2-1-17）、所有授權模式、六大攻防與 Web Crypto PKCE 互動演練場。"
pubDate: 2026-11-30T04:07:11+01:00
category: "Security"
tags: ["OAuth 2.0", "OAuth 2.1", "PKCE", "Security", "HTTP", "Cryptography"]
keywords: ["OAuth 2.0", "OAuth 2.1", "PKCE", "DPoP", "Refresh Token 輪換", "Web Crypto API", "API 安全", "身分驗證架構", "資安工程師", "資深後端架構"]
featured: false
author: "Alex.Hsiao"
readTime: "24 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "oauth.net 官方 OAuth 2.0 徽章，深色單色背景"
---

# OAuth 2.0 與 OAuth 2.1 每一小步徹底圖解：從 HTTP 302、SHA-256 一路精通 PKCE、DPoP 與 Refresh Token 輪換

如果你已經懂基本的 HTTP（`GET`／`POST`、`302 Found` 重導向、`Authorization` 標頭與 Cookie）以及基本的密碼學（SHA-256 單向雜湊、數位簽章與 Base64URL），你其實已經握有讀懂 OAuth 2.0 與 OAuth 2.1 所需的 **100% 積木**。

OAuth 並不是高深莫測的黑魔法。它只是一場圍繞網路世界最根本限制所設計的清楚接力賽：**瀏覽器網址列是一面公開佈告欄，而伺服器對伺服器的 TLS 連線才是一間上鎖的密室。**

多數教學文讓人消化不良，不是因為過度簡化成三個空泛箭頭（「登入 → 拿 Token → 呼叫 API」），就是把九十頁 RFC 專有名詞全部塞進同一段密集文字裡。

這篇文章選擇一條更平緩、更好吸收的閱讀節奏：我們把所有步驟與流程**完全攤開在頁面上、不藏在分頁標籤裡**，每一個微步都配上專屬的 `A → B` 流程圖與精簡段落，讓你順著往下滑，就能毫不吃力地從零基礎一路精通到生產環境架構。

<div class="oa21-tldr">
  <span class="oa21-tldr-kicker">30 秒先抓大方向 // OAUTH 2.1 到底改了什麼？</span>
  <h3 class="oa21-tldr-title">OAuth 2.1 不是推倒重來的新協定——而是把 OAuth 2.0 十四年血淚安全補丁一次焊死成標準底線</h3>
  <p>最新 IETF 草案 <strong><code>draft-ietf-oauth-v2-1-17</code></strong>（2026 年 10 月 31 日發布，預計正式取代 RFC 6749 與 RFC 6750）一口氣整合了 <strong>RFC 6749</strong>、<strong>RFC 6750</strong>、<strong>PKCE（RFC 7636）</strong>、<strong>原生 App 規範（RFC 8252）</strong>、<strong>安全最佳實踐（RFC 9700，2025 年 1 月）</strong>與<strong>瀏覽器應用規範（RFC 10017，2026 年 8 月）</strong>：全面強制 <code>S256</code> PKCE（刪除 <code>plain</code>）、強制逐字精確比對 <code>redirect_uri</code>、嚴禁在 URL 查詢參數夾帶 Bearer Token、強制公開用戶端的 Refresh Token 採「輪換重用偵測」或「發送者綁定」，並永久刪除高危的 <strong>Implicit</strong> 與 <strong>ROPC（帳密直傳）</strong>授權。</p>
</div>

<figure class="oa21-official-card">
  <div class="oa21-official-media">
    <img src="/images/oauth-2-1/fig-official-oauth-net.avif" alt="取自 oauth.net/2/ 的官方 OAuth 2.0 徽章圖示" width="124" height="123" loading="eager" />
  </div>
  <figcaption class="oa21-official-body">
    <span class="oa21-official-kicker">官方協定入口 // IETF OAUTH 工作小組</span>
    <div class="oa21-official-title">OAuth 2.0 與 OAuth 2.1 — 業界標準委派授權協定</div>
    <p class="oa21-official-desc">由 IETF OAuth 工作小組社群維護的官方技術入口，完整收錄所有授權模式、RFC 安全最佳實踐，以及即將定案的 OAuth 2.1 整合草案。</p>
    <p class="oa21-official-src">官網徽章原圖來源：<a href="https://oauth.net/2/">oauth.net/2/</a> · <a href="https://oauth.net/2.1/">oauth.net/2.1/</a>（經 AVIF 壓縮，僅 3.4 KB）</p>
  </figcaption>
</figure>

<p class="mfig-source-note"><span class="mfig-source-label">官方核心規範</span> <a href="https://oauth.net/2/">OAuth 2.0 官網入口 (oauth.net/2/)</a> · <a href="https://oauth.net/2.1/">OAuth 2.1 官方總覽 (oauth.net/2.1/)</a> · <a href="https://github.com/oauth-wg/oauth-v2-1">IETF WG 原始碼：draft-ietf-oauth-v2-1-17</a> · <a href="https://www.rfc-editor.org/rfc/rfc6749">RFC 6749 (OAuth 2.0)</a> · <a href="https://www.rfc-editor.org/rfc/rfc7636">RFC 7636 (PKCE)</a> · <a href="https://www.rfc-editor.org/rfc/rfc9700">RFC 9700 (安全 BCP)</a> · <a href="https://www.rfc-editor.org/rfc/rfc10017">RFC 10017 (瀏覽器應用 BCP)</a> · <a href="https://www.rfc-editor.org/rfc/rfc9449">RFC 9449 (DPoP)</a> · <a href="https://www.rfc-editor.org/rfc/rfc8628">RFC 8628 (Device Grant)</a></p>

---

## 0. 暖身預備：先把你已經會的 4 塊積木排整齊

在畫出第一條 OAuth 箭頭之前，我們先花一分鐘，把整套協定反覆使用的四個基礎工具輕輕對齊。只要這四塊積木在腦中就位，後面每一步都會自然得像喝水一樣。

### 1. HTTP `302 Found` 重導向（借使用者的瀏覽器當傳令兵）

當伺服器回傳 `HTTP/1.1 302 Found` 並附上 `Location: https://other-site.com/path?foo=bar` 時，瀏覽器會自動跳往那個新網址。這代表伺服器 A 可以**借使用者的瀏覽器當快遞員**，把一小段資料塞在網址查詢參數裡交給伺服器 B。

但代價很明顯：因為資料直接暴露在網址列上，瀏覽器歷史紀錄、擴充功能、Proxy 日誌與手機自訂網址 Scheme 都看得到。我們把這條看得到的路徑叫做 **前端通道（Front-Channel）**。

### 2. `Base64URL`（不會弄壞網址的編碼法）

標準 Base64 會出現 `+`、`/` 與尾端補位 `=`，偏偏這三個字元在 URL 裡都有特殊語意。**Base64URL** 只做三個小改動：把 `+` 換成 `-`、把 `/` 換成 `_`，並去掉尾端所有 `=`。

你在 OAuth 裡處處都會遇見它：PKCE 的雜湊挑戰值、JWT 的標頭與內容、以及各種隨機亂數 Token。

### 3. `SHA-256` 單向雜湊（人人看得到鎖頭，但只有原鑰匙解得開）

`SHA-256` 會把任意輸入位元組壓縮成固定 32 位元組（256-bit）的指紋。只要輸入差一個位元，輸出就會完全面目全非；而且**無法從指紋反推出原始輸入**。

OAuth 的 **PKCE** 正是利用這個單向特性：把雜湊後的「鎖頭（`code_challenge`）」大膽放進瀏覽器網址列，把原始的「鑰匙（`code_verifier`）」死守在自己的記憶體裡。

### 4. 對稱 `HMAC` vs. 非對稱 `RS256`／`ES256` 數位簽章

使用對稱 **HMAC（`HS256`）** 時，發票的人與驗票的 API 必須共享同一把密鑰——這代表任何一座 API 伺服器被駭，駭客就能**偽造全站的 Token**。

改用**非對稱簽章（`ES256` 橢圓曲線或 `RS256` RSA）**後，只有授權伺服器握有**私鑰**能簽發 Token；所有 API 伺服器只要從 `jwks_uri` 下載**公鑰**，就能高速離線驗章，卻永遠無法自己偽造新票。

---

## 1. 建立正確心智模型與四大角色（從 0 到 1）

### 飯店房卡比喻：授權（Authorization）≠ 身分認證（Authentication）

想像你入住飯店。走進大廳時，你先把護照與信用卡交給櫃檯核對——證明**「你是誰」**，這一步叫做 **身分認證（Authentication / AuthN）**。

接著櫃檯發給你一張塑膠房卡。這張卡**只能打開 412 號房**、**明天上午 11 點自動失效**，既打不開飯店保險箱，也讀不到你的信用卡號，卡片上甚至沒印你的名字。

當你把房卡貼上 412 號房門鎖時，門鎖根本不在乎你是誰，只檢查這張卡是否持有「有效且未過期的 412 號房權限」——這就是 **授權（Authorization / AuthZ）**。

<div class="oa21-callout">
  <span class="oa21-callout-kicker">核心觀念 // OAUTH 與 OPENID CONNECT 的分界</span>
  <p><strong>OAuth 2.0 與 OAuth 2.1 本質上是「委派授權協定」，本身並不是登入協定！</strong>OAuth 回答的是<em>「這個相片列印 App 能不能在 Alice 不交出密碼的前提下，獲得未來 15 分鐘內唯讀相簿的權限？」</em>若要確認「使用者是誰」以完成登入，必須在 OAuth 正上方疊加 <a href="https://openid.net/specs/openid-connect-core-1_0.html">OpenID Connect（OIDC）</a>——加入 <code>openid</code> scope、一份經簽章的 <code>id_token</code>（內含 <code>sub</code>、<code>iss</code>、<code>aud</code>、<code>auth_time</code>、<code>nonce</code>）以及 <code>/userinfo</code> 端點。切勿單憑一張 OAuth <code>access_token</code> 就直接認定使用者已登入！</p>
</div>

### 協定裡的 4 大核心角色

每一個 OAuth 流程都是由這四個角色合作完成的：

1. **資源擁有者（Resource Owner／使用者）：**擁有受保護資料（相片、行事曆、銀行帳戶）並能點頭同意授權的人類與其瀏覽器／裝置。
2. **用戶端（Client／應用程式）：**想代表使用者去存取資料的第三方或自家 App（後端網站、純前端 SPA、手機 App 或智慧電視）。
3. **授權伺服器（Authorization Server／AS／IdP）：**受信任的守門員（如 Google、GitHub、Okta、Keycloak、Auth0），負責驗證使用者身分、顯示權限同意頁，並簽發 Token。
4. **資源伺服器（Resource Server／RS／API）：**真正存放資料的後端 API（`api.example.com/v1/photos`）。它只負責驗票並檢查權限範圍，從頭到尾不碰使用者密碼。

### 機密型用戶端（Confidential）vs. 公開型用戶端（Public）

動手寫任何 OAuth 程式碼之前，先問自己一個問題：**「這個應用程式藏得住秘密嗎？」**

- **機密型用戶端（Confidential Client）：**跑在你完全掌控的後端伺服器上（如 Node.js、Go、Java、Python 後端或 BFF 閘道），能安全保存 `client_secret`、非對稱簽章私鑰（`private_key_jwt`）或 mTLS 用戶端憑證。
- **公開型用戶端（Public Client）：**程式碼直接跑在使用者手上的裝置——**純瀏覽器 SPA**（打開 DevTools 一覽無遺）或**手機／桌面 App**（執行檔可被反編譯）。公開型用戶端**絕對藏不住靜態密鑰**。

OAuth 2.1 把這兩者的定義精簡得非常直白：**在授權伺服器註冊過用戶端認證憑證的，就是機密型用戶端；沒有註冊憑證的，就是公開型用戶端。**

### 全文最關鍵的一張對照表：前端通道 vs. 後端通道

如果整篇文章只能先記住一個架構邊界，請牢牢記住這兩條通道的差別：

| 通道類型 | 實際傳輸方式 | 誰看得到裡面傳的內容？ | 安全上只適合放什麼？ |
| :--- | :--- | :--- | :--- |
| **前端通道（Front-Channel）** | 瀏覽器 `HTTP 302 Found` 重導向（`Location: https://...`） | 瀏覽器本身、歷史紀錄、雲端同步分頁、擴充功能、代理伺服器日誌、`Referer` 標頭、被搶註的手機自訂 URL Scheme | 僅限**公開參數**、**單向雜湊值**（`code_challenge`），以及**極短效且僅能用一次的授權碼**（`code`） |
| **後端通道（Back-Channel）** | 伺服器對伺服器直連 `HTTPS POST`（TLS 1.2+/1.3） | 嚴格僅限用戶端與授權伺服器（使用者與瀏覽器**完全不可見**！） | **高價值機密**：`code_verifier`、用戶端憑證（`private_key_jwt` / `client_secret`）、`access_token`、`refresh_token` |

**為什麼 Authorization Code + PKCE 要多繞一趟，而不直接回傳 Token？**

因為使用者必須透過瀏覽器（前端通道）親自到授權伺服器登入並點選「同意」，偏偏瀏覽器網址列天生容易外洩；所以 OAuth 把整趟旅程一刀切半——前端通道只拿來遞送一張「一次性取件號碼牌（`code`）」，接著立刻走進上鎖的後端通道密室，憑號碼牌加上密碼學鑰匙（`code_verifier`）換回真正的 Token！

---

## 2. 逐微步平緩拆解：Authorization Code + PKCE（Step 0 → Step 9）

現在讓我們順著時間軸，一步一步走完 OAuth 2.1 所有互動式應用（Web、SPA、手機 App）的唯一標準核心流程：**Authorization Code + PKCE**。

接下來的十個微步完全攤開、不藏在分頁裡。每一步都維持一樣清爽的節奏：**誰對誰說話 → 網路上傳了什麼 → 該步驟專屬的 `A → B` 流程圖 → 擋住了什麼攻擊。**

---

### Step 0：用戶端註冊、自動探索（`RFC 8414`）與選用 PAR（`RFC 9126`）

在第一位使用者按下「連結帳號」之前，開發者會先到授權伺服器註冊應用程式，取得公開的 `client_id`，並登錄一組或多組**精確的 `redirect_uri`**（例如 `https://app.example.com/cb`）。如果是機密型後端，還會一併登錄認證憑證（強烈建議用非對稱公鑰 JWK 支援 `private_key_jwt`，或 X.509 憑證支援 mTLS）。

執行時期，現代用戶端不該把端點網址與驗章公鑰寫死在程式碼裡，而會透過後端通道讀取標準 Metadata 探索端點（[RFC 8414](https://www.rfc-editor.org/rfc/rfc8414)）：

```http
GET /.well-known/oauth-authorization-server HTTP/1.1
Host: auth.example.com
Accept: application/json
```

回應 JSON 會自動告訴你最新的 `issuer`、`authorization_endpoint`、`token_endpoint` 與 `jwks_uri`，並宣告 `"code_challenge_methods_supported": ["S256"]` 與 `"authorization_response_iss_parameter_supported": true`（[RFC 9207](https://www.rfc-editor.org/rfc/rfc9207)）。

**金融／高敏進階防護——預先推送授權請求（PAR，[RFC 9126](https://www.rfc-editor.org/rfc/rfc9126)）：**在傳統作法裡，`scope`、`redirect_uri` 與 `code_challenge` 都會明文出現在瀏覽器跳轉網址中。啟用 PAR 後，機密用戶端會先走**後端通道**直接 `POST /par` 把所有參數私下交給授權伺服器，換回一組短效不透明代碼（`request_uri=urn:ietf:params:oauth:request_uri:6esc_11ACC5bwc014ltc14eY22c`）；之後跳轉瀏覽器時，網址列裡只剩 `client_id` 與 `request_uri`，完全不怕被偷窺或竄改。

<figure class="oa21-step-fig">
  <div class="mfig-scroll"><svg class="mfig-svg" width="820" height="220" viewBox="0 0 820 220" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Step 0 Discovery and PAR between Client App and Auth Server"><rect x="1" y="1" width="818" height="218" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.8"/><text x="22" y="22.5" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">STEP 00 // 自動探索 (RFC 8414) 與選用 PAR (RFC 9126)</text><rect x="544" y="8" width="254" height="21" fill="#1C1C1A"/><text x="671" y="22" text-anchor="middle" font-size="9" font-weight="700" letter-spacing="0.06em" fill="#F0EFEB" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">後端通道 · 伺服器直連 TLS</text><line x1="20" y1="36" x2="800" y2="36" stroke="#DEDDD6" stroke-width="0.7"/><rect x="24" y="52" width="188" height="110" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="0.9"/><text x="118" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#B3B0A4" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">CLIENT APP</text><text x="118" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">用戶端應用</text><text x="118" y="131" text-anchor="middle" font-size="9.2" fill="#C9C7BD" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">app.example.com</text><rect x="608" y="52" width="188" height="110" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.1"/><text x="702" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">AUTH SERVER</text><text x="702" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">授權伺服器</text><text x="702" y="131" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">auth.example.com</text><text x="410" y="67" text-anchor="middle" font-size="10.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">1. GET /.well-known/oauth-authorization-server（+ 選用 POST /par）</text><line x1="222" y1="81" x2="589" y2="81" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="589,76.5 598,81 589,85.5" fill="#1C1C1A"/><text x="410" y="96" text-anchor="middle" font-size="8.4" font-weight="500" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">讀取端點、JWKS 公鑰與 S256；高敏場景先私下推送參數</text><text x="410" y="126" text-anchor="middle" font-size="10.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">2. 200 OK · Metadata JSON（啟用 PAR 時回傳短效 request_uri）</text><line x1="598" y1="140" x2="231" y2="140" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="231,135.5 222,140 231,144.5" fill="#1C1C1A"/><text x="410" y="155" text-anchor="middle" font-size="8.4" font-weight="500" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">authorization_endpoint · token_endpoint · jwks_uri · S256 · iss=true</text><line x1="20" y1="178" x2="800" y2="178" stroke="#DEDDD6" stroke-width="0.7"/><text x="22" y="201" font-size="9.8" font-weight="600" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">安全鐵律 // 切勿寫死簽章公鑰；務必確認伺服器支援 S256 與 RFC 9207 的 iss 回傳。</text></svg></div>
  <figcaption><strong>STEP 00 流程圖：</strong>用戶端先透過 RFC 8414 探索最新端點與 JWKS 公鑰，高安全場景則可先經由後端通道 RFC 9126 PAR 私下推送授權參數。</figcaption>
</figure>

---

### Step 1：本地產生密碼學亂數（`state` + PKCE `code_verifier` 與 `code_challenge`）

當使用者按下「同意授權」的瞬間，用戶端還沒送出任何網路封包，會先在本地呼叫密碼學安全亂數產生器（CSPRNG，如 `crypto.getRandomValues` 或 `crypto.randomBytes`）生出兩組一次性秘密：

1. **`state`**（建議 128–256 bits Base64URL）：寫入與當前瀏覽器綁定的工作階段（後端 `HttpOnly; Secure; SameSite=Lax` Cookie，或 SPA 的 `sessionStorage`）。用途是把待會回來的 Callback 鎖定在這個瀏覽器會話，徹底擋掉 **登入 CSRF 攻擊**。
2. **`code_verifier`**（[RFC 7636 §4.1](https://www.rfc-editor.org/rfc/rfc7636)）：長度介於 **43 至 128 字元**、嚴格限定由未保留 ASCII URI 字元 `[A-Za-z0-9-._~]` 組成的高熵亂數。實務上產生 **32 位元組（256 bits）**亂數再做無補位 Base64URL 編碼，剛好得到標準推薦的 **43 字元**。

接著，用戶端對 `code_verifier` 執行單向 **`S256`** 雜湊，算出待會要公開傳送的「密碼鎖頭」`code_challenge`：

$$\text{code\_challenge} = \text{BASE64URL\_NO\_PAD}\!\Big(\text{SHA-256}\big(\text{ASCII}(\text{code\_verifier})\big)\Big)$$

我們用 **RFC 7636 附錄 B** 的官方標準測試向量，一步一步看懂每個位元組怎麼變身：

1. **原始 `code_verifier`（43 個 ASCII 位元組）：** `dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk`
2. **計算 SHA-256（得到 32 bytes 原始摘要，十六進位）：** `13d31e961a1ad8ec2f16b10c4c982e0876a878ad6df144566ee1894acb3af9c3`
3. **將這 32 bytes 做標準 Base64 編碼：** `E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw+cM=`
4. **轉為 Base64URL（`+` → `-`、`/` → `_`、去掉尾端 `=`）：** `E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM`

用戶端會把「鑰匙（`code_verifier`）」牢牢留在自己的記憶體或加密 Session 中，只把「鎖頭（`code_challenge`）」交給下一步的瀏覽器跳轉。

<figure class="oa21-step-fig">
  <div class="mfig-scroll"><svg class="mfig-svg" width="820" height="196" viewBox="0 0 820 196" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Step 1 Local PKCE S256 calculation pipeline on Client"><rect x="1" y="1" width="818" height="194" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.8"/><text x="22" y="22.5" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">STEP 01 // 本地密碼學上鎖（PKCE S256 + STATE）</text><rect x="544" y="8" width="254" height="21" fill="#E8E7E1" stroke="#8F8E88" stroke-width="0.9"/><text x="671" y="22" text-anchor="middle" font-size="9" font-weight="700" letter-spacing="0.06em" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">本地運算 · 不經網路傳輸</text><line x1="20" y1="36" x2="800" y2="36" stroke="#DEDDD6" stroke-width="0.7"/><rect x="24" y="52" width="224" height="88" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9"/><text x="136" y="73" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">CSPRNG (256-BIT)</text><text x="136" y="97" text-anchor="middle" font-size="11.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">產生高熵亂數</text><text x="136" y="121" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">state + code_verifier (43ch)</text><rect x="290" y="52" width="240" height="88" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="0.9"/><text x="410" y="73" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.06em" fill="#B3B0A4" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">ONE-WAY HASH (S256)</text><text x="410" y="97" text-anchor="middle" font-size="11.5" font-weight="800" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">SHA-256 → Base64URL</text><text x="410" y="121" text-anchor="middle" font-size="9.2" fill="#DCDAD2" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">去尾端 &quot;=&quot; · +→- · /→_</text><rect x="572" y="52" width="224" height="88" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.1"/><text x="684" y="73" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">SPLIT STORAGE</text><text x="684" y="97" text-anchor="middle" font-size="11.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">鎖頭與鑰匙分離</text><text x="684" y="121" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">送出 challenge · 留存 verifier</text><line x1="248" y1="96" x2="281" y2="96" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="281,91.5 290,96 281,100.5" fill="#1C1C1A"/><line x1="530" y1="96" x2="563" y2="96" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="563,91.5 572,96 563,100.5" fill="#1C1C1A"/><line x1="20" y1="156" x2="800" y2="156" stroke="#DEDDD6" stroke-width="0.7"/><text x="22" y="178" font-size="9.8" font-weight="600" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">安全鐵律 // OAuth 2.1 已移除 PKCE plain——原始 code_verifier 絕不可出現在瀏覽器網址列。</text></svg></div>
  <figcaption><strong>STEP 01 流程圖：</strong>在用戶端本地完成單向密碼鎖計算。OAuth 2.1 已永久刪除不安全的 <code>plain</code> 方法，僅允許 <code>S256</code>。</figcaption>
</figure>

<div class="oa21-callout">
  <span class="oa21-callout-kicker">為什麼 OAUTH 2.1 徹底刪除 PKCE "PLAIN"？</span>
  <p>早期 RFC 7636 為了相容極端環境，曾留過一個 <code>code_challenge_method=plain</code> 選項——直接讓 <code>code_challenge == code_verifier</code>。但只要攻擊者看得到瀏覽器網址列，就直接拿到原版鑰匙，防禦形同歸零。因此 <strong><code>draft-ietf-oauth-v2-1</code> 已正式刪除 <code>plain</code>，唯一合法方法只有 <code>S256</code>。</strong></p>
</div>

現在就直接在下方的瀏覽器原生 **Web Crypto API（`SHA-256`）** 演練場親手試算看看！你可以自己亂打字元、按一下產生 32-Byte 亂數，或是按下「模擬竄改 Verifier」，親眼看伺服器如何用一行比對擋下偷走授權碼的攻擊者。

<section class="oa21-lab" data-oa21-pkce-lab data-lang="zh-hant" aria-labelledby="oa21-pkce-lab-title">
  <div class="oa21-lab-head">
    <div>
      <span class="oa21-lab-kicker">動手算密碼學 // 瀏覽器原生 WEB CRYPTO API（SHA-256）</span>
      <h3 class="oa21-lab-title" id="oa21-pkce-lab-title">即時演練 PKCE <code>S256</code> 雜湊與遭竄改 Verifier 攔截</h3>
      <p class="oa21-lab-sub">預設載入 RFC 7636 附錄 B 官方測試向量，所有雜湊皆透過本機 <code>crypto.subtle.digest('SHA-256')</code> 即時算出。</p>
    </div>
    <span class="oa21-lab-badge">WEB CRYPTO API</span>
  </div>
  <div class="oa21-btn-row">
    <button type="button" class="oa21-btn" data-oa21-pkce-regen>產生 32-Byte 隨機亂數</button>
    <button type="button" class="oa21-btn oa21-btn--primary" data-oa21-pkce-tamper>模擬竄改 Verifier（攻擊測試）</button>
    <button type="button" class="oa21-btn" data-oa21-pkce-vector>還原 RFC 7636 標準向量</button>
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
      <span class="oa21-section-label">授權伺服器記錄的 <code>code_challenge</code>（Base64URL 去 <code>=</code>）</span>
      <code class="oa21-pkce-out-val" data-oa21-pkce-chal>—</code>
    </div>
  </div>
  <div class="oa21-verify-bar" data-oa21-pkce-verify>—</div>
  <div class="oa21-lab-foot">
    <span>RFC 7636 附錄 B · OAUTH 2.1 僅限 S256</span>
    <span>100% 純瀏覽器本地運算 · 零網路傳輸</span>
  </div>
</section>

---

### Step 2：前端通道 `302 Found` 重導向至 `/authorize`

鎖頭（`code_challenge`）與防 CSRF 錨點（`state`）備妥後，用戶端回覆瀏覽器一個 HTTP `302 Found`，請瀏覽器跳轉至授權伺服器的 `authorization_endpoint`：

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

留意這段網址裡「沒有放什麼」：沒有 `client_secret`、沒有 `code_verifier`、也沒有任何 Access Token。所有出現在這裡的欄位，即使被公開看到也不會外洩核心秘密。

授權伺服器在顯示登入畫面之前，必須先執行三項嚴格前置檢查：
- `client_id` 是否合法存在？
- `redirect_uri` 是否與預先註冊的字串**逐位元組完全一致**（OAuth 2.1 全面禁止萬用字元或前綴比對）？
- `response_type=code`、`code_challenge` 與 `code_challenge_method=S256` 是否齊全有效？

**防釣魚安全鐵律：**只要 `client_id` 或 `redirect_uri` 驗證失敗，授權伺服器**絕不可執行重導向**，必須在自己網域上直接顯示錯誤頁面——否則就會淪為攻擊者釣魚專用的 Open Redirector！

<figure class="oa21-step-fig">
  <div class="mfig-scroll"><svg class="mfig-svg" width="820" height="194" viewBox="0 0 820 194" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Step 2 Front-Channel 302 redirect to /authorize"><rect x="1" y="1" width="818" height="192" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.8"/><text x="22" y="22.5" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">STEP 02 // 前端通道 302 跳轉授權端點</text><rect x="544" y="8" width="254" height="21" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1" stroke-dasharray="4 2"/><text x="671" y="22" text-anchor="middle" font-size="9" font-weight="700" letter-spacing="0.06em" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">前端通道 · 瀏覽器 302 跳轉</text><line x1="20" y1="36" x2="800" y2="36" stroke="#DEDDD6" stroke-width="0.7"/><rect x="24" y="52" width="188" height="86" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9"/><text x="118" y="77" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">CLIENT → BROWSER</text><text x="118" y="99" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">使用者／瀏覽器</text><text x="118" y="119" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">跟隨 302 Location</text><rect x="608" y="52" width="188" height="86" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.1"/><text x="702" y="77" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">AUTH SERVER</text><text x="702" y="99" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">授權伺服器</text><text x="702" y="119" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">auth.example.com</text><text x="410" y="75" text-anchor="middle" font-size="11" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">GET /authorize?response_type=code&amp;...（經由 302 Found）</text><line x1="222" y1="94" x2="589" y2="94" stroke="#4A4944" stroke-width="1.4" stroke-dasharray="6 4"/><polygon points="589,89.5 598,94 589,98.5" fill="#4A4944"/><rect x="220" y="109" width="380" height="24" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="0.7"/><text x="410" y="124.5" text-anchor="middle" font-size="8.6" font-weight="600" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">client_id · redirect_uri · scope · state · code_challenge (S256)</text><line x1="20" y1="154" x2="800" y2="154" stroke="#DEDDD6" stroke-width="0.7"/><text x="22" y="176" font-size="9.8" font-weight="600" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">安全鐵律 // redirect_uri 須逐字精確比對；若無效須在 AS 直接報錯，絕不可重導！</text></svg></div>
  <figcaption><strong>STEP 02 流程圖：</strong>透過瀏覽器前端通道 302 重導向，將公開參數與單向雜湊後的 <code>code_challenge</code> 送往授權伺服器。</figcaption>
</figure>

---

### Step 3：使用者在授權伺服器登入並點選同意（Consent）

此時瀏覽器網址列明確停在 **`https://auth.example.com`**。使用者確認網域與 TLS 鎖頭無誤後，用密碼、Passkey（WebAuthn）或公司 SSO + MFA 完成登入，接著在授權同意頁看到清楚的範圍說明：

> 「PhotoPrint（`web_app_42`）請求取得權限：**唯讀您的相片（`photos:read`）**。」

這一步體現了 OAuth 最珍貴的安全邊界：**第三方用戶端從頭到尾沒見過使用者的密碼、沒攔過 MFA 驗證碼，也碰不到 Passkey。**

若是**手機原生 App**（[RFC 8252](https://www.rfc-editor.org/rfc/rfc8252)），這一步**強制呼叫作業系統瀏覽器**（iOS `ASWebAuthenticationSession`、Android `Chrome Custom Tabs`），**嚴禁使用內嵌 WebView**——除了防止 App 注入腳本側錄密碼，還能自動沿用使用者在系統瀏覽器既有的 SSO 登入狀態。

當使用者點下「同意」，授權伺服器立刻產生一組極短效的授權碼 `code`（存活僅 **30–60 秒**），並在後端資料庫寫入嚴格綁定紀錄，將 `code` 與 `client_id`、`redirect_uri`、`code_challenge`、`sub`、`scope`、`expires_at` 及 `used: false` 綁在一起。

<figure class="oa21-step-fig">
  <div class="mfig-scroll"><svg class="mfig-svg" width="820" height="220" viewBox="0 0 820 220" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Step 3 User authentication and consent directly on Auth Server"><rect x="1" y="1" width="818" height="218" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.8"/><text x="22" y="22.5" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">STEP 03 // 使用者登入驗證與權限同意（CONSENT）</text><rect x="544" y="8" width="254" height="21" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1" stroke-dasharray="4 2"/><text x="671" y="22" text-anchor="middle" font-size="9" font-weight="700" letter-spacing="0.06em" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">前端通道 · 僅限授權伺服器網域</text><line x1="20" y1="36" x2="800" y2="36" stroke="#DEDDD6" stroke-width="0.7"/><rect x="24" y="52" width="188" height="110" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9"/><text x="118" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">USER-AGENT</text><text x="118" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">使用者／瀏覽器</text><text x="118" y="131" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">資源擁有者</text><rect x="608" y="52" width="188" height="110" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.1"/><text x="702" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">AUTH SERVER</text><text x="702" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">授權伺服器</text><text x="702" y="131" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">auth.example.com</text><text x="410" y="67" text-anchor="middle" font-size="10.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">1. 直接於 AS 網域登入（密碼／Passkey／MFA）並點選同意</text><line x1="222" y1="81" x2="589" y2="81" stroke="#4A4944" stroke-width="1.4" stroke-dasharray="6 4"/><polygon points="589,76.5 598,81 589,85.5" fill="#4A4944"/><text x="410" y="96" text-anchor="middle" font-size="8.4" font-weight="500" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">原生 App 須呼叫系統瀏覽器 (RFC 8252) — 嚴禁內嵌 WebView</text><text x="410" y="126" text-anchor="middle" font-size="10.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">2. 授權伺服器寫入一次性 code 綁定紀錄（壽命 30–60 秒）</text><line x1="598" y1="140" x2="231" y2="140" stroke="#1C1C1A" stroke-width="1.4"/><polygon points="231,135.5 222,140 231,144.5" fill="#1C1C1A"/><text x="410" y="155" text-anchor="middle" font-size="8.4" font-weight="500" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">code → { client_id, redirect_uri, challenge, sub, used:false }</text><line x1="20" y1="178" x2="800" y2="178" stroke="#DEDDD6" stroke-width="0.7"/><text x="22" y="201" font-size="9.8" font-weight="600" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">安全鐵律 // 第三方用戶端從頭到尾不碰使用者密碼、MFA 驗證碼或 Passkey。</text></svg></div>
  <figcaption><strong>STEP 03 流程圖：</strong>使用者直接在授權伺服器網域完成身分驗證與權限核准，伺服器隨即在後端建立一次性 <code>code</code> 綁定紀錄。</figcaption>
</figure>

---

### Step 4：`302` 回調交付一次性授權碼 `code`、`state` 與 `iss`（`RFC 9207`）

寫入綁定紀錄後，授權伺服器立刻透過前端通道 `302 Found`，把瀏覽器導回預先精確註冊好的 `redirect_uri`：

```http
HTTP/1.1 302 Found
Location: https://app.example.com/cb?code=SplxlOBeZQQYbYS6WxSbIA&state=x8K2mP9qR4vT1zW6nB3cL7&iss=https%3A%2F%2Fauth.example.com
Cache-Control: no-store
```

仔細看回調網址裡帶回來的三個參數：
- **`code`：**只能用一次、30–60 秒就過期的取件號碼牌。
- **`state`：**原封不動回傳 Step 1 產生的隨機亂數。
- **`iss`（[RFC 9207](https://www.rfc-editor.org/rfc/rfc9207)）：**明確標記是哪一座授權伺服器簽發了這組 `code`（於 `draft-ietf-oauth-v2-1-16/17` 進一步強化，用來封殺多 IdP Mix-Up 攻擊）。

就算這時候有惡意瀏覽器擴充功能或被搶註的手機自訂 URL Scheme 截走了 `code=SplxlOBe...`，**小偷手上沒有 Step 1 藏在用戶端的 `code_verifier`，依然換不到半張 Token！**

<figure class="oa21-step-fig">
  <div class="mfig-scroll"><svg class="mfig-svg" width="820" height="194" viewBox="0 0 820 194" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Step 4 Auth Server 302 callback redirect with code, state, and iss to Client"><rect x="1" y="1" width="818" height="192" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.8"/><text x="22" y="22.5" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">STEP 04 // 302 回調交付一次性授權碼與 ISS</text><rect x="544" y="8" width="254" height="21" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1" stroke-dasharray="4 2"/><text x="671" y="22" text-anchor="middle" font-size="9" font-weight="700" letter-spacing="0.06em" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">前端通道 · 瀏覽器 302 回調</text><line x1="20" y1="36" x2="800" y2="36" stroke="#DEDDD6" stroke-width="0.7"/><rect x="24" y="52" width="188" height="86" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="0.9"/><text x="118" y="77" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#B3B0A4" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">CLIENT APP</text><text x="118" y="99" text-anchor="middle" font-size="12.5" font-weight="800" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">用戶端應用</text><text x="118" y="119" text-anchor="middle" font-size="9.2" fill="#C9C7BD" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">app.example.com</text><rect x="608" y="52" width="188" height="86" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.1"/><text x="702" y="77" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">AUTH SERVER</text><text x="702" y="99" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">授權伺服器</text><text x="702" y="119" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">auth.example.com</text><text x="410" y="75" text-anchor="middle" font-size="11" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">302 Found → https://app.example.com/cb（經由瀏覽器）</text><line x1="598" y1="94" x2="231" y2="94" stroke="#4A4944" stroke-width="1.4" stroke-dasharray="6 4"/><polygon points="231,89.5 222,94 231,98.5" fill="#4A4944"/><rect x="220" y="109" width="380" height="24" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="0.7"/><text x="410" y="124.5" text-anchor="middle" font-size="8.6" font-weight="600" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">?code=SplxlOBe... &amp;state=x8K2mP... &amp;iss=https://auth.example.com</text><line x1="20" y1="154" x2="800" y2="154" stroke="#DEDDD6" stroke-width="0.7"/><text x="22" y="176" font-size="9.8" font-weight="600" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">安全鐵律 // 即使惡意程式截走 ?code=，沒有用戶端私藏的 code_verifier 也換不到 Token。</text></svg></div>
  <figcaption><strong>STEP 04 流程圖：</strong>授權伺服器經由瀏覽器 302 回調交付一次性 <code>code</code>、原樣 <code>state</code> 與 RFC 9207 <code>iss</code> 識別碼。</figcaption>
</figure>

---

### Step 5：用戶端在本地驗證 `state`（防 CSRF）與 `iss`（防 Mix-Up）

當瀏覽器帶著 `GET /cb?code=...&state=...&iss=...` 回到用戶端時，**千萬不要急著拿 `code` 去換 Token！**用戶端必須先在本地過兩道安全閘門：

1. **第一道閘門——防登入 CSRF（校驗 `state`）：**用**常數時間比對函式**檢查 `req.query.state` 是否等於當前 Session 裡的 `oauth_state`，通過後立刻刪除 `oauth_state` 防止重放。只要不符立刻回傳 `403 Forbidden`——這表示有人企圖把外來授權碼硬塞進受害者的工作階段。
2. **第二道閘門——防混淆攻擊（校驗 `iss`）：**比對 `req.query.iss` 是否嚴格等於本次流程最初發起對象的 `issuer`。假如你的系統串接了多個 IdP 且其中一家遭入侵，駭客誘騙你把「誠實 IdP」發出的 `code` 送往「惡意 IdP」的 `/token` 時，這行檢查會第一時間熔斷。

<figure class="oa21-step-fig">
  <div class="mfig-scroll"><svg class="mfig-svg" width="820" height="196" viewBox="0 0 820 196" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Step 5 Client local verification of state and iss"><rect x="1" y="1" width="818" height="194" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.8"/><text x="22" y="22.5" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">STEP 05 // 用戶端本地雙閘門驗證（防 CSRF + 防 MIX-UP）</text><rect x="544" y="8" width="254" height="21" fill="#E8E7E1" stroke="#8F8E88" stroke-width="0.9"/><text x="671" y="22" text-anchor="middle" font-size="9" font-weight="700" letter-spacing="0.06em" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">本地安全閘門 · 換票前必檢</text><line x1="20" y1="36" x2="800" y2="36" stroke="#DEDDD6" stroke-width="0.7"/><rect x="24" y="52" width="224" height="88" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9"/><text x="136" y="73" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">CALLBACK QUERY</text><text x="136" y="97" text-anchor="middle" font-size="11.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">收到回調參數</text><text x="136" y="121" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">code · state · iss</text><rect x="290" y="52" width="240" height="88" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="0.9"/><text x="410" y="73" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.06em" fill="#B3B0A4" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">2 MANDATORY GATES</text><text x="410" y="97" text-anchor="middle" font-size="11.5" font-weight="800" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">核對 state 與 iss</text><text x="410" y="121" text-anchor="middle" font-size="9.2" fill="#DCDAD2" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">timingSafeEqual + RFC 9207</text><rect x="572" y="52" width="224" height="88" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.1"/><text x="684" y="73" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">OUTCOME</text><text x="684" y="97" text-anchor="middle" font-size="11.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">銷毀 state → 放行</text><text x="684" y="121" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">不符即 403 立刻中止</text><line x1="248" y1="96" x2="281" y2="96" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="281,91.5 290,96 281,100.5" fill="#1C1C1A"/><line x1="530" y1="96" x2="563" y2="96" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="563,91.5 572,96 563,100.5" fill="#1C1C1A"/><line x1="20" y1="156" x2="800" y2="156" stroke="#DEDDD6" stroke-width="0.7"/><text x="22" y="178" font-size="9.8" font-weight="600" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">安全鐵律 // 比對 state 防登入 CSRF；比對 iss (RFC 9207) 防多 IdP 混淆攻擊。</text></svg></div>
  <figcaption><strong>STEP 05 流程圖：</strong>用戶端在發起換票前先在本地完成 <code>state</code> 與 <code>iss</code> 雙閘門檢查，不符即刻中止。</figcaption>
</figure>

---

### Step 6：切入後端通道直連 `POST /token`

現在來到整套協定最重要的分水嶺：離開公開的瀏覽器，走進上鎖的密室！用戶端直接開一條**伺服器對伺服器的 TLS 連線（後端通道）**，打向授權伺服器的 `token_endpoint`：

```http
POST /token HTTP/1.1
Host: auth.example.com
Content-Type: application/x-www-form-urlencoded
Authorization: Basic d2ViX2FwcF80MjpzZWNyZXQ=

grant_type=authorization_code
&code=SplxlOBeZQQYbYS6WxSbIA
&code_verifier=dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk
```

這條瀏覽器完全看不見的 TLS 直連請求，是整趟旅程裡 `code_verifier` **唯一一次離開記憶體**的時刻。

這裡有三個老手才知道的關鍵細節：

1. **機密型用戶端的認證方式：**傳統做法會用 `client_secret_basic`（HTTP Basic 標頭）或 `client_secret_post`（表單本文——OAuth 2.1 規定授權伺服器必須同時支援在本文接收憑證）。現代高安全後端則強烈建議升級為非對稱簽章 **`private_key_jwt`**（[RFC 7523](https://www.rfc-editor.org/rfc/rfc7523)，以私鑰現簽 60 秒 JWT 斷言）或 **雙向 TLS（`mTLS`，[RFC 8705](https://www.rfc-editor.org/rfc/rfc8705)）**。公開型用戶端僅傳 `client_id` 並靠 PKCE 自證身分。
2. **OAuth 2.0 → 2.1 的 `redirect_uri` 細節變更：**在 OAuth 2.0（RFC 6749 §4.1.3）中，若 `/authorize` 送過 `redirect_uri`，`POST /token` 必須再送一次；但在 **OAuth 2.1（`draft-ietf-oauth-v2-1-17`）**裡，由於強制 PKCE 已以密碼學鎖死授權碼，**`/token` 請求已正式移除 `redirect_uri` 參數**！（相容 2.0 的伺服器對舊用戶端仍會接受並校驗它。）
3. **嚴格 TLS 與不快取：**所有後端通道換票請求皆須走已驗證的 TLS 1.2+/1.3，並禁止中繼快取。

<figure class="oa21-step-fig">
  <div class="mfig-scroll"><svg class="mfig-svg" width="820" height="194" viewBox="0 0 820 194" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Step 6 Back-Channel POST /token from Client to Auth Server"><rect x="1" y="1" width="818" height="192" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.8"/><text x="22" y="22.5" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">STEP 06 // 切入後端通道直連 POST /token</text><rect x="544" y="8" width="254" height="21" fill="#1C1C1A"/><text x="671" y="22" text-anchor="middle" font-size="9" font-weight="700" letter-spacing="0.06em" fill="#F0EFEB" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">後端通道 · 伺服器直連 TLS</text><line x1="20" y1="36" x2="800" y2="36" stroke="#DEDDD6" stroke-width="0.7"/><rect x="24" y="52" width="188" height="86" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="0.9"/><text x="118" y="77" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#B3B0A4" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">CLIENT APP</text><text x="118" y="99" text-anchor="middle" font-size="12.5" font-weight="800" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">用戶端應用</text><text x="118" y="119" text-anchor="middle" font-size="9.2" fill="#C9C7BD" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">app.example.com</text><rect x="608" y="52" width="188" height="86" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.1"/><text x="702" y="77" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">AUTH SERVER</text><text x="702" y="99" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">授權伺服器</text><text x="702" y="119" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">auth.example.com</text><text x="410" y="75" text-anchor="middle" font-size="11" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">POST /token（瀏覽器完全不可見 · 伺服器直連 TLS）</text><line x1="222" y1="94" x2="589" y2="94" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="589,89.5 598,94 589,98.5" fill="#1C1C1A"/><rect x="220" y="109" width="380" height="24" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="0.7"/><text x="410" y="124.5" text-anchor="middle" font-size="8.6" font-weight="600" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">grant_type=authorization_code · code · code_verifier · Client Auth</text><line x1="20" y1="154" x2="800" y2="154" stroke="#DEDDD6" stroke-width="0.7"/><text x="22" y="176" font-size="9.8" font-weight="600" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">安全鐵律 // code_verifier 唯一一次離開記憶體；OAuth 2.1 已從 /token 移除冗餘 redirect_uri。</text></svg></div>
  <figcaption><strong>STEP 06 流程圖：</strong>切入瀏覽器不可見的伺服器直連 TLS 後端通道，將號碼牌（<code>code</code>）與私藏鑰匙（<code>code_verifier</code>）一併送往 <code>POST /token</code>。</figcaption>
</figure>

---

### Step 7：授權伺服器重算 SHA-256、立即作廢 `code` 並核發 Token

授權伺服器收到 `POST /token` 後，以原子操作依序執行五個步驟：

1. 查詢 `code` 紀錄，確認未過期且 `code.client_id` 與已認證的用戶端一致。
2. **重複使用警報（RFC 6749 §4.1.2／RFC 9700）：**檢查 `code.used`。只要發現 `code.used === true`，代表授權碼遭竊並被重複提交！伺服器絕不能只拒絕這次請求，**還必須立刻撤銷先前由這組 `code` 核發出去的全部 Access Token 與 Refresh Token**。
3. 原子性標記 `code.used = true`，確保併發競態下也絕對只能使用一次。
4. 重新計算 `BASE64URL_NO_PAD(SHA256(ASCII(req.code_verifier)))`，並使用**常數時間比對函式**（`crypto.timingSafeEqual`）與當初儲存的 `code.code_challenge` 核對；只要差一個位元就立刻回傳 `HTTP 400 Bad Request`（`{"error": "invalid_grant"}`）。
5. 核發正式 Token 並回傳 `Cache-Control: no-store`：

```json
{
  "access_token": "eyJhbGciOiJFUzI1NiIsInR5cCI6ImF0K2p3dCIsImtpZCI6IjIwMjYtMTEifQ...",
  "token_type": "Bearer",
  "expires_in": 900,
  "refresh_token": "rt_v1_9a8f7c6e5d4b3a2918",
  "scope": "photos:read"
}
```

> **Draft-17 最新修訂補充：**2026 年 10 月 31 日發布的 `draft-ietf-oauth-v2-1-17` 也終於統一了 RFC 6749 與 RFC 6750 延宕十四年的字元集衝突，將 `access_token` 允許字元收緊至嚴格的 HTTP `token68` 語法，確保不會破壞 HTTP `Authorization` 標頭解析器。

<figure class="oa21-step-fig">
  <div class="mfig-scroll"><svg class="mfig-svg" width="820" height="194" viewBox="0 0 820 194" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Step 7 Auth Server verifies PKCE, burns code, and issues tokens to Client"><rect x="1" y="1" width="818" height="192" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.8"/><text x="22" y="22.5" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">STEP 07 // 重算 SHA-256 驗算、作廢 CODE 並核發 TOKEN</text><rect x="544" y="8" width="254" height="21" fill="#1C1C1A"/><text x="671" y="22" text-anchor="middle" font-size="9" font-weight="700" letter-spacing="0.06em" fill="#F0EFEB" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">後端通道 · 伺服器直連 TLS</text><line x1="20" y1="36" x2="800" y2="36" stroke="#DEDDD6" stroke-width="0.7"/><rect x="24" y="52" width="188" height="86" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="0.9"/><text x="118" y="77" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#B3B0A4" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">CLIENT APP</text><text x="118" y="99" text-anchor="middle" font-size="12.5" font-weight="800" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">用戶端應用</text><text x="118" y="119" text-anchor="middle" font-size="9.2" fill="#C9C7BD" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">app.example.com</text><rect x="608" y="52" width="188" height="86" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.1"/><text x="702" y="77" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">AUTH SERVER</text><text x="702" y="99" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">授權伺服器</text><text x="702" y="119" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">auth.example.com</text><text x="410" y="75" text-anchor="middle" font-size="11" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">200 OK · 驗算 SHA256(verifier)===challenge → 立刻作廢 code</text><line x1="598" y1="94" x2="231" y2="94" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="231,89.5 222,94 231,98.5" fill="#1C1C1A"/><rect x="220" y="109" width="380" height="24" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="0.7"/><text x="410" y="124.5" text-anchor="middle" font-size="8.6" font-weight="600" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">access_token (5–15m) · token_type · expires_in · refresh_token</text><line x1="20" y1="154" x2="800" y2="154" stroke="#DEDDD6" stroke-width="0.7"/><text x="22" y="176" font-size="9.8" font-weight="600" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">安全鐵律 // 若已使用的 code 遭第二次重送，AS 須撤銷當初由該 code 核發的全部 Token！</text></svg></div>
  <figcaption><strong>STEP 07 流程圖：</strong>授權伺服器重算 SHA-256 驗證鎖頭、立即作廢一次性 <code>code</code>，並經由私密 TLS 回傳短效 Access Token 與可選 Refresh Token。</figcaption>
</figure>

---

### Step 8：呼叫資源伺服器（`Bearer` vs. `DPoP`／`mTLS`）與驗票策略

拿到 `access_token` 後，用戶端透過 HTTP `Authorization` 標頭正式存取受保護的 API（`https://api.example.com/v1/photos`）：

```http
GET /v1/photos HTTP/1.1
Host: api.example.com
Authorization: Bearer eyJhbGciOiJFUzI1NiIsInR5cCI6ImF0K2p3dCIsImtpZCI6IjIwMjYtMTEifQ...
```

**OAuth 2.1 絕對紅線：**嚴禁將 Access Token 塞進 URL 查詢參數（`GET /v1/photos?access_token=...`）。網址參數會明文外洩進 Nginx／CDN 日誌、APM 追蹤、瀏覽器歷史與 `Referer` 標頭！

#### 進階防盜：發送者綁定憑證（`DPoP` RFC 9449 與 `mTLS` RFC 8705）

傳統的 **Bearer Token** 就像現金「認票不認人」，誰偷走就能直接消費。若希望「就算 Token 被偷走也完全不能用」，現代高安全 API 會採納**持有證明（Proof of Possession）**：

- **DPoP（[RFC 9449](https://www.rfc-editor.org/rfc/rfc9449)）：**連純瀏覽器 SPA（靠不可匯出的 Web Crypto `CryptoKey` 金鑰對）與手機 App 都能實作！用戶端換票與每次呼叫 API 時，都用私鑰針對該次 HTTP 方法（`htm`）、目標網址（`htu`）、Token 雜湊（`ath`）、時間戳（`iat`）與隨機 `jti` 現簽一份 `DPoP:` JWT 標頭；授權伺服器則把公鑰指紋（`cnf.jkt`）寫進 Access Token。沒有私鑰，偷來的 Token 只是廢紙！
- **雙向 TLS（`mTLS`，[RFC 8705](https://www.rfc-editor.org/rfc/rfc8705)）：**把 Access Token 綁定至用戶端 X.509 憑證指紋（`cnf.x5t#S256`），是金融開放銀行（FAPI）與微服務內網的黃金標準。

#### 資源伺服器如何驗票（`Opaque` vs. `JWT`）？

OAuth 刻意不寫死 `access_token` 的格式，實務上分成兩大流派：

| 設計流派 | 資源伺服器如何驗票？ | 優點 | 取捨與代價 |
| :--- | :--- | :--- | :--- |
| **不透明 Token（Opaque Reference）** | 純隨機高熵字串，本身不帶明文資料。資源伺服器經後端通道呼叫 AS 的 `POST /introspect`（[RFC 7662](https://www.rfc-editor.org/rfc/rfc7662)）。 | 可即時撤銷；完全不對外暴露內部欄位。 | 未命中快取的 API 請求會多一次對 AS 的內網查詢（常搭配短效 Redis 快取）。 |
| **自包含 JWT**（[RFC 9068](https://www.rfc-editor.org/rfc/rfc9068)） | 經數位簽章的 `header.payload.signature`（`ES256`／`RS256`）。資源伺服器快取 `jwks_uri` 公鑰**就地離線驗章**。 | 極速、零跨服務查詢、輕鬆擴展到百萬 QPS。 | 過期前難以即時撤銷——因此 **JWT 有效期限務必壓短（5–15 分鐘）**。 |

**每座資源伺服器驗證 JWT 時不可漏掉的 6 道必檢清單：**
1. **驗證數位簽章：**以符合 `kid` 的快取 JWKS 公鑰驗章，並**嚴格鎖死演算法白名單**（拒絕 `alg: "none"`，防範把 RSA 公鑰誤當 HMAC 密鑰的演算法混淆攻擊）。
2. **驗證 `typ`：**確認為 `at+jwt`（RFC 9068），防止拿 OIDC 的 `id_token` 混充 `access_token`。
3. **驗證 `iss`：**完全等於受信任的授權伺服器 Issuer。
4. **驗證 `aud`：**必須包含**本資源伺服器自身識別碼**，防止為 API-A 簽發的票被跨站重放到 API-B。
5. **驗證 `exp > now` 與 `nbf <= now`**（僅容許極小時間偏移，如 ≤ 30 秒）。
6. **驗證 `scope`／權限**（若採 DPoP／mTLS，同步核對 `cnf.jkt` 或 `cnf.x5t#S256`）。

<figure class="oa21-step-fig">
  <div class="mfig-scroll"><svg class="mfig-svg" width="820" height="220" viewBox="0 0 820 220" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Step 8 Client calls Resource Server with Bearer or DPoP token and RS validates"><rect x="1" y="1" width="818" height="218" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.8"/><text x="22" y="22.5" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">STEP 08 // 攜帶 TOKEN 呼叫資源 API 與驗票</text><rect x="544" y="8" width="254" height="21" fill="#1C1C1A"/><text x="671" y="22" text-anchor="middle" font-size="9" font-weight="700" letter-spacing="0.06em" fill="#F0EFEB" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">後端通道 · 僅限 HTTP 標頭</text><line x1="20" y1="36" x2="800" y2="36" stroke="#DEDDD6" stroke-width="0.7"/><rect x="24" y="52" width="188" height="110" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="0.9"/><text x="118" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#B3B0A4" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">CLIENT APP</text><text x="118" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">用戶端應用</text><text x="118" y="131" text-anchor="middle" font-size="9.2" fill="#C9C7BD" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">app.example.com</text><rect x="608" y="52" width="188" height="110" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9"/><text x="702" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">RESOURCE API</text><text x="702" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">資源伺服器</text><text x="702" y="131" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">api.example.com</text><text x="410" y="67" text-anchor="middle" font-size="10.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">1. GET /v1/photos（Authorization: Bearer / DPoP 標頭）</text><line x1="222" y1="81" x2="589" y2="81" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="589,76.5 598,81 589,85.5" fill="#1C1C1A"/><text x="410" y="96" text-anchor="middle" font-size="8.4" font-weight="500" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">嚴禁 ?access_token= 網址查詢參數（OAuth 2.1 徹底禁止！）</text><text x="410" y="126" text-anchor="middle" font-size="10.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">2. 離線 JWKS 驗章（JWT）或 /introspect（不透明）→ 200 OK</text><line x1="598" y1="140" x2="231" y2="140" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="231,135.5 222,140 231,144.5" fill="#1C1C1A"/><text x="410" y="155" text-anchor="middle" font-size="8.4" font-weight="500" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">sig(alg) · typ(at+jwt) · iss · aud · exp/nbf · scope · cnf.jkt</text><line x1="20" y1="178" x2="800" y2="178" stroke="#DEDDD6" stroke-width="0.7"/><text x="22" y="201" font-size="9.8" font-weight="600" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">安全鐵律 // 搭配 DPoP (RFC 9449) 或 mTLS 發送者綁定，即使 Token 遭竊沒有私鑰也無法盜用。</text></svg></div>
  <figcaption><strong>STEP 08 流程圖：</strong>用戶端僅能透過 <code>Authorization</code> 標頭呼叫受保護 API，資源伺服器依 Token 型態就地 JWKS 驗章或呼叫 <code>/introspect</code>。</figcaption>
</figure>

---

### Step 9：Access Token 過期與 Refresh Token 輪換重用偵測

因為 Access Token 刻意設計得很短命（5–15 分鐘），當它過期收到 `401` 時，用戶端會透過後端通道呼叫 `POST /token`（`grant_type=refresh_token`），靜默換發新票而不打擾使用者。

對機密型用戶端來說，Refresh Token 本就受後端憑證保護；但對**公開型用戶端（SPA／手機 App）**而言，過去一張可重複使用 30 天的靜態 Refresh Token 一旦被偷，攻擊者就能悄無聲息地盜用整整一個月！

**OAuth 2.1 下達強制規範（吸收 RFC 9700 §4.14.2）：**發給公開型用戶端的 Refresh Token 必須二選一：

1. **發送者綁定（Sender-Constrained）**（以 DPoP 或 mTLS 綁死用戶端金鑰），**或者**
2. **一次性輪換＋重用偵測（Rotation with Reuse Detection）：**
   - 每次用戶端拿 `RT₁` 換票，授權伺服器立刻把 `RT₁` 標記為**已耗用**，並在同一個 **Token 家族（`#F-901`）**下核發新一代 `RT₂`。
   - 假設攻擊者暗中複製了一份 `RT₁`。無論哪一方先刷新，家族都會推進到 `RT₂`；幾分鐘後，另一方必然拿舊的 `RT₁` 來換票，授權伺服器立刻在「已耗用帳本」撞見 `RT₁`——這就是外洩複製的鐵證！
   - **即時核彈級止血：**伺服器絕不只是拒絕 `RT₁`，而是**立刻撤銷整個 Token 家族（`RT₁`、`RT₂` 與所有子世代全數作廢）**，第一時間踢出攻擊者，合法用戶重新登入即可恢復。
   - 依據 2026 年 8 月定案的 **RFC 10017 §6.3.2.3**，瀏覽器端 Refresh Token 還必須設定**絕對最長存活時間**與**閒置逾時**，不允許瀏覽器會話無限續命。

<figure class="oa21-step-fig">
  <div class="mfig-scroll"><svg class="mfig-svg" width="820" height="220" viewBox="0 0 820 220" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Step 9 Refresh Token Rotation between Client and Auth Server"><rect x="1" y="1" width="818" height="218" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.8"/><text x="22" y="22.5" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">STEP 09 // REFRESH TOKEN 輪換與重放全族撤銷</text><rect x="544" y="8" width="254" height="21" fill="#1C1C1A"/><text x="671" y="22" text-anchor="middle" font-size="9" font-weight="700" letter-spacing="0.06em" fill="#F0EFEB" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">後端通道 · 家族 #F-901 追蹤</text><line x1="20" y1="36" x2="800" y2="36" stroke="#DEDDD6" stroke-width="0.7"/><rect x="24" y="52" width="188" height="110" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="0.9"/><text x="118" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#B3B0A4" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">CLIENT APP</text><text x="118" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">用戶端應用</text><text x="118" y="131" text-anchor="middle" font-size="9.2" fill="#C9C7BD" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">app.example.com</text><rect x="608" y="52" width="188" height="110" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.1"/><text x="702" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">AUTH SERVER</text><text x="702" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">授權伺服器</text><text x="702" y="131" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">auth.example.com</text><text x="410" y="67" text-anchor="middle" font-size="10.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">1. POST /token（以 RT₁ 請求換發新票）</text><line x1="222" y1="81" x2="589" y2="81" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="589,76.5 598,81 589,85.5" fill="#1C1C1A"/><text x="410" y="96" text-anchor="middle" font-size="8.4" font-weight="500" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">當 15 分鐘短效 access_token 過期時靜默觸發換票</text><text x="410" y="126" text-anchor="middle" font-size="10.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">2. 立刻作廢 RT₁ → 核發 AT₂ + RT₂（重送 RT₁ 即全族撤銷！）</text><line x1="598" y1="140" x2="231" y2="140" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="231,135.5 222,140 231,144.5" fill="#1C1C1A"/><text x="410" y="155" text-anchor="middle" font-size="8.4" font-weight="500" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">RFC 10017：瀏覽器 RT 須加設絕對最長存活時間與閒置逾時</text><line x1="20" y1="178" x2="800" y2="178" stroke="#DEDDD6" stroke-width="0.7"/><text x="22" y="201" font-size="9.8" font-weight="600" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">安全鐵律 // OAuth 2.1 強制公開用戶端 RT 須「綁定發送者」或「一次性輪換＋重用偵測」。</text></svg></div>
  <figcaption><strong>STEP 09 流程圖：</strong>每次刷新皆將家族 #F-901 由 <code>RT₁</code> 推進至 <code>RT₂</code>；一旦偵測到已耗用世代遭重放，立刻觸發全族連坐撤銷。</figcaption>
</figure>

直接操作下方的狀態模擬器親身體驗這套警報機制：先點一次「合法用戶端換票」讓 `RT_1` 輪換並進入已耗用帳本，再按下「攻擊者重放遭竊的 `RT_1`」，看授權伺服器如何瞬間將整個家族 `#F-901` 連坐作廢！

<section class="oa21-lab" data-oa21-rotation-lab data-lang="zh-hant" aria-labelledby="oa21-rot-lab-title">
  <div class="oa21-lab-head">
    <div>
      <span class="oa21-lab-kicker">互動狀態模擬器 // REFRESH TOKEN 家族 #F-901</span>
      <h3 class="oa21-lab-title" id="oa21-rot-lab-title">親眼見證「一次性輪換」如何把無聲竊盜變成必響警報</h3>
      <p class="oa21-lab-sub">假設攻擊者剛在背景偷偷複製了 <code>RT_1</code>。先正常刷新換票，再觸發攻擊者重放 <code>RT_1</code>，觀察 OAuth 2.1 全族撤銷機制。</p>
    </div>
    <span class="oa21-lab-badge">即時狀態機</span>
  </div>
  <div class="oa21-btn-row">
    <button type="button" class="oa21-btn oa21-btn--primary" data-oa21-rot-refresh>1. 合法用戶端換票（輪換）</button>
    <button type="button" class="oa21-btn" data-oa21-rot-replay>2. 攻擊者重放遭竊的 RT_1</button>
    <button type="button" class="oa21-btn" data-oa21-rot-reset>重設家族 #F-901</button>
  </div>
  <div class="oa21-ledger-grid">
    <div class="oa21-ledger-cell">
      <span class="oa21-section-label">目前有效世代 (ACTIVE RT)</span>
      <span class="oa21-ledger-val" data-oa21-rot-active>RT_1</span>
    </div>
    <div class="oa21-ledger-cell">
      <span class="oa21-section-label">已耗用帳本（警報陷阱）</span>
      <span class="oa21-ledger-val" data-oa21-rot-spent>（尚無）</span>
    </div>
    <div class="oa21-ledger-cell">
      <span class="oa21-section-label">家族 #F-901 狀態</span>
      <span class="oa21-ledger-val" data-oa21-rot-status>正常運作中 (ACTIVE)</span>
    </div>
  </div>
  <span class="oa21-section-label">授權伺服器安全稽核日誌</span>
  <pre class="oa21-log-pre" data-oa21-rot-log>—</pre>
  <div class="oa21-lab-foot">
    <span>RFC 9700 §4.14.2 · RFC 10017 §6.3.2.3</span>
    <span>實務提醒：不穩定行動網路常搭配極短寬限期，或改採 DPoP 金鑰綁定</span>
  </div>
</section>

---

## 3. 其他所有 OAuth 2.0／2.1 授權模式全解析（保留強化 vs. 永久刪除）

並非所有系統都有人類坐在瀏覽器前。以下把所有其他官方授權模式也**逐一攤開、配上專屬流程圖**——先看三大現役模式，再看被 OAuth 2.1 永久處決的兩大危險舊制。

### 3.1 Client Credentials 授權（M2M 服務間呼叫 — OAuth 2.1 §4.2）

當夜間計費排程、CI/CD 管線或後端微服務要以**自己的服務身分**呼叫另一個 API（全程無人類使用者介入）時，既不需要瀏覽器、沒有 `/authorize` 跳轉，也不需要 PKCE。

機密後端直接走後端通道呼叫 `POST /token`，以 `private_key_jwt`（[RFC 7523](https://www.rfc-editor.org/rfc/rfc7523)）或 `mTLS`（[RFC 8705](https://www.rfc-editor.org/rfc/rfc8705)）自證身分：

```http
POST /token HTTP/1.1
Host: auth.example.com
Content-Type: application/x-www-form-urlencoded

grant_type=client_credentials
&client_assertion_type=urn:ietf:params:oauth:client-assertion-type:jwt-bearer
&client_assertion=eyJhbGciOiJFUzI1NiJ9...
&scope=invoices:write
```

授權伺服器只會回傳短效 `access_token`，依規範**不核發 `refresh_token`**（過期時服務直接再申請一張即可）。**鐵律：**公開型用戶端（SPA、手機 App）嚴禁使用 Client Credentials，否則密鑰寫進前端等於全網公開。

<figure class="oa21-step-fig">
  <div class="mfig-scroll"><svg class="mfig-svg" width="820" height="220" viewBox="0 0 820 220" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Client Credentials M2M flow across Backend Worker, Auth Server, and Resource Server"><rect x="1" y="1" width="818" height="218" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.8"/><text x="22" y="22.5" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">授權模式 // CLIENT CREDENTIALS（M2M 服務間 · OAUTH 2.1 §4.2）</text><rect x="544" y="8" width="254" height="21" fill="#1C1C1A"/><text x="671" y="22" text-anchor="middle" font-size="9" font-weight="700" letter-spacing="0.06em" fill="#F0EFEB" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">純後端通道 · 無人類介入</text><line x1="20" y1="36" x2="800" y2="36" stroke="#DEDDD6" stroke-width="0.7"/><rect x="20" y="52" width="152" height="110" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="0.9"/><text x="96" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#B3B0A4" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">M2M SERVICE</text><text x="96" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">後端微服務</text><text x="96" y="131" text-anchor="middle" font-size="9.2" fill="#C9C7BD" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">billing-worker-01</text><text x="253" y="69" text-anchor="middle" font-size="9.4" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">POST /token</text><line x1="180" y1="82" x2="317" y2="82" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="317,77.5 326,82 317,86.5" fill="#1C1C1A"/><text x="253" y="97" text-anchor="middle" font-size="8.4" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">client_credentials + mTLS</text><text x="253" y="126" text-anchor="middle" font-size="9.4" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">僅發 Access Token</text><line x1="326" y1="139" x2="189" y2="139" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="189,134.5 180,139 189,143.5" fill="#1C1C1A"/><text x="253" y="154" text-anchor="middle" font-size="8.4" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">不發 refresh_token</text><rect x="334" y="52" width="152" height="110" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.1"/><text x="410" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">AUTH SERVER</text><text x="410" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">授權伺服器</text><text x="410" y="131" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">auth.example.com</text><text x="567" y="92" text-anchor="middle" font-size="9.6" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">呼叫微服務 API</text><line x1="494" y1="107" x2="631" y2="107" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="631,102.5 640,107 631,111.5" fill="#1C1C1A"/><text x="567" y="125" text-anchor="middle" font-size="8.6" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">aud + scoped permissions</text><rect x="648" y="52" width="152" height="110" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9"/><text x="724" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">RESOURCE API</text><text x="724" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">資源伺服器</text><text x="724" y="131" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">api.example.com</text><line x1="20" y1="178" x2="800" y2="178" stroke="#DEDDD6" stroke-width="0.7"/><text x="22" y="201" font-size="9.8" font-weight="600" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">鐵律 // 嚴格限定機密後端服務使用——絕對不可把 M2M 密鑰寫進前端或手機 App。</text></svg></div>
  <figcaption><strong>CLIENT CREDENTIALS（M2M）：</strong>純後端通道服務對服務授權，沒有人類使用者、沒有瀏覽器重導向，也不核發 Refresh Token。</figcaption>
</figure>

---

### 3.2 Device Authorization 授權（[RFC 8628](https://www.rfc-editor.org/rfc/rfc8628) — 智慧電視、IoT 與終端機 CLI）

智慧電視、遊戲機、IoT 設備與遠端 SSH CLI 工具（如 `gh auth login`）雖然連得上網，卻沒有本機瀏覽器或適合輸入密碼與 Passkey 的鍵盤。

Device Grant 的巧思在於把登入動作切到**第二螢幕**（使用者的手機或筆電）：

1. **裝置申請代碼：**電視透過後端通道呼叫 `POST /device_authorization`，取得高熵秘密 `device_code`、方便人類輸入的短碼 `user_code`（如 `WDJB-MJHT`）、驗證網址 `verification_uri`、有效秒數與輪詢間隔 `interval`（如 `5` 秒）。
2. **畫面顯示提示：**電視在螢幕顯示驗證網址（或內含 `verification_uri_complete` 的 QR Code）與 `WDJB-MJHT`。
3. **手機完成強認證：**使用者拿起手機——完整享有 Passkey、密碼管理器與 MFA——開啟驗證頁、輸入 `WDJB-MJHT` 並點選核准。
4. **裝置定時輪詢 `/token`：**與此同時，電視每隔 `interval` 秒輪詢 `POST /token`（`grant_type=urn:ietf:params:oauth:grant-type:device_code`）。核准前伺服器回傳 `400 {"error": "authorization_pending"}`；若輪詢太急則回傳 `slow_down`（強制再加 `+5` 秒退避）；核准後下一次輪詢便收到 `200 OK` 與正式 Token。

> **遠端釣魚安全提醒：**Device Grant 近年常遭社工詐騙濫用（攻擊者把自己的 `user_code` 騙受害者輸入）。驗證核准頁務必清楚標示請求裝置類型與反釣魚警語。

<figure class="oa21-step-fig">
  <div class="mfig-scroll"><svg class="mfig-svg" width="820" height="220" viewBox="0 0 820 220" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Device Authorization Grant across Smart TV, Auth Server, and Phone Browser"><rect x="1" y="1" width="818" height="218" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.8"/><text x="22" y="22.5" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">授權模式 // DEVICE GRANT（RFC 8628 · 智慧電視／CLI）</text><rect x="544" y="8" width="254" height="21" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1" stroke-dasharray="4 2"/><text x="671" y="22" text-anchor="middle" font-size="9" font-weight="700" letter-spacing="0.06em" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">跨裝置 · 輪詢 + 第二螢幕登入</text><line x1="20" y1="36" x2="800" y2="36" stroke="#DEDDD6" stroke-width="0.7"/><rect x="20" y="52" width="152" height="110" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="0.9"/><text x="96" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#B3B0A4" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">DEVICE / CLI</text><text x="96" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">智慧電視／CLI</text><text x="96" y="131" text-anchor="middle" font-size="9.2" fill="#C9C7BD" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">無本機瀏覽器</text><text x="253" y="69" text-anchor="middle" font-size="9.4" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">1. 申請碼 + 4. 定時輪詢</text><line x1="180" y1="82" x2="317" y2="82" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="317,77.5 326,82 317,86.5" fill="#1C1C1A"/><text x="253" y="97" text-anchor="middle" font-size="8.4" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">device_code · slow_down</text><text x="253" y="126" text-anchor="middle" font-size="9.4" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">2. 短碼 + 5. 核發 Token</text><line x1="326" y1="139" x2="189" y2="139" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="189,134.5 180,139 189,143.5" fill="#1C1C1A"/><text x="253" y="154" text-anchor="middle" font-size="8.4" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">WDJB-MJHT → AT + RT</text><rect x="334" y="52" width="152" height="110" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.1"/><text x="410" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">AUTH SERVER</text><text x="410" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">授權伺服器</text><text x="410" y="131" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">auth.example.com</text><text x="567" y="92" text-anchor="middle" font-size="9.6" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">3. 手機輸入 WDJB-MJHT</text><line x1="640" y1="107" x2="503" y2="107" stroke="#4A4944" stroke-width="1.4" stroke-dasharray="6 4"/><polygon points="503,102.5 494,107 503,111.5" fill="#4A4944"/><text x="567" y="125" text-anchor="middle" font-size="8.6" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">登入 + MFA + 核准</text><rect x="648" y="52" width="152" height="110" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9"/><text x="724" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">2ND DEVICE</text><text x="724" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">手機瀏覽器</text><text x="724" y="131" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">支援 Passkey / MFA</text><line x1="20" y1="178" x2="800" y2="178" stroke="#DEDDD6" stroke-width="0.7"/><text x="22" y="201" font-size="9.8" font-weight="600" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">安全警示 // 防範遠端釣魚：手機核准畫面務必顯示裝置資訊並提醒「切勿輸入他人傳來的代碼」。</text></svg></div>
  <figcaption><strong>DEVICE AUTHORIZATION GRANT（RFC 8628）：</strong>輸入受限裝置定時輪詢 <code>/token</code>，同時由使用者在手機瀏覽器完成 MFA／Passkey 核准。</figcaption>
</figure>

---

### 3.3 Token Exchange（[RFC 8693](https://www.rfc-editor.org/rfc/rfc8693) — 微服務委派與權限縮減）

想像上游**服務 A** 收到 Alice 的 Token（`aud: https://service-a.internal`），接下來需要代表 Alice 呼叫下游**服務 B**（`aud: https://service-b.internal`）。

此時絕不能直接把原 Token 轉傳給服務 B——一來 `aud` 不符本就該被服務 B 拒收，二來也會把服務 A 過大的權限暴露給下游。

透過 **Token Exchange**，服務 A 攜帶原 `subject_token` 呼叫 `POST /token`（`grant_type=urn:ietf:params:oauth:grant-type:token-exchange`）並指定目標 `audience=https://service-b.internal`，由授權伺服器換發一張權限更窄、且以 `act`（Actor Claim）清楚記錄「服務 A 代表 Alice 執行」的下游專用 Token。

<figure class="oa21-step-fig">
  <div class="mfig-scroll"><svg class="mfig-svg" width="820" height="220" viewBox="0 0 820 220" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Token Exchange flow from Service A through Auth Server to Service B"><rect x="1" y="1" width="818" height="218" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.8"/><text x="22" y="22.5" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">擴充模式 // TOKEN EXCHANGE（RFC 8693 · 微服務委派）</text><rect x="544" y="8" width="254" height="21" fill="#1C1C1A"/><text x="671" y="22" text-anchor="middle" font-size="9" font-weight="700" letter-spacing="0.06em" fill="#F0EFEB" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">後端通道 · 縮減 AUD 與權限</text><line x1="20" y1="36" x2="800" y2="36" stroke="#DEDDD6" stroke-width="0.7"/><rect x="20" y="52" width="152" height="110" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="0.9"/><text x="96" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#B3B0A4" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">UPSTREAM API</text><text x="96" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">上游服務 A</text><text x="96" y="131" text-anchor="middle" font-size="9.2" fill="#C9C7BD" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">aud: service-a</text><text x="253" y="69" text-anchor="middle" font-size="9.4" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">1. 提交 subject_token</text><line x1="180" y1="82" x2="317" y2="82" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="317,77.5 326,82 317,86.5" fill="#1C1C1A"/><text x="253" y="97" text-anchor="middle" font-size="8.4" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">audience=service-b</text><text x="253" y="126" text-anchor="middle" font-size="9.4" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">2. 換發下游專用票</text><line x1="326" y1="139" x2="189" y2="139" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="189,134.5 180,139 189,143.5" fill="#1C1C1A"/><text x="253" y="154" text-anchor="middle" font-size="8.4" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">aud:service-b + act:{sub:A}</text><rect x="334" y="52" width="152" height="110" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.1"/><text x="410" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">AUTH SERVER</text><text x="410" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">授權伺服器</text><text x="410" y="131" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">auth.example.com</text><text x="567" y="92" text-anchor="middle" font-size="9.6" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">3. 攜帶窄權限票呼叫 B</text><line x1="494" y1="107" x2="631" y2="107" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="631,102.5 640,107 631,111.5" fill="#1C1C1A"/><text x="567" y="125" text-anchor="middle" font-size="8.6" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">保留「A 代表 Alice」軌跡</text><rect x="648" y="52" width="152" height="110" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9"/><text x="724" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">DOWNSTREAM</text><text x="724" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">下游服務 B</text><text x="724" y="131" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">aud: service-b</text><line x1="20" y1="178" x2="800" y2="178" stroke="#DEDDD6" stroke-width="0.7"/><text x="22" y="201" font-size="9.8" font-weight="600" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">價值 // 絕不直接轉送上游 Token；透過 Token Exchange 換發目標明確、權限最小化的下游 Token。</text></svg></div>
  <figcaption><strong>TOKEN EXCHANGE（RFC 8693）：</strong>上游服務 A 向授權伺服器換發目標受眾明確、權限最小化的下游專用 Token，並保留完整 <code>act</code> 委派稽核軌跡。</figcaption>
</figure>

---

### 3.4 ✕ Implicit 隱式授權（`response_type=token`）— OAuth 2.1 已永久刪除

2012 年瀏覽器對 CORS 支援尚未成熟，當時的隱式授權跳過授權碼與後端通道，直接把**活生生的 `access_token` 塞進瀏覽器重導向網址的 `#fragment`**：

```http
HTTP/1.1 302 Found
Location: https://spa.example.com/cb#access_token=eyJhbGciOiJFUzI1NiJ9.LIVE_TOKEN...&token_type=Bearer
```

四大結構性致命傷讓 OAuth 2.1 與 RFC 9700 §2.1.2 徹底刪除它：
1. **零收件者驗證：**授權伺服器無從確認究竟是誰收走了 `#access_token`，直接敞開 **Access Token 注入攻擊**大門。
2. **全方位網址外洩：**Bearer Token 明文落在瀏覽器歷史、雲端同步分頁、擴充功能與任何能讀 `window.location.hash` 的第三方腳本裡。
3. **Open Redirector 毀滅鏈：**只要網站任何一處有站內跳轉漏洞，瀏覽器會把 `#fragment` 原封不動送往 `attacker.com`。
4. **無 Refresh Token 且隱藏 iframe 續期已失效：**現代瀏覽器封鎖第三方 Cookie 後，舊式靜默 iframe 續期早已全面失靈。

*（補充：OAuth 2.1 刪除 `response_type=token` 不影響 OIDC 的 `response_type=id_token`，但即使在 OIDC 場景，現代也一律首選 Authorization Code + PKCE。）*

<figure class="oa21-step-fig">
  <div class="mfig-scroll"><svg class="mfig-svg" width="820" height="194" viewBox="0 0 820 194" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Removed Implicit Grant exposing access_token in URL fragment"><rect x="1" y="1" width="818" height="192" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.8"/><text x="22" y="22.5" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">2.1 已永久刪除 // IMPLICIT 隱式授權（RESPONSE_TYPE=TOKEN）</text><rect x="544" y="8" width="254" height="21" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="1.4"/><text x="671" y="22" text-anchor="middle" font-size="9" font-weight="800" letter-spacing="0.06em" fill="#F0EFEB" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">已刪除 · TOKEN 裸露於網址列</text><line x1="20" y1="36" x2="800" y2="36" stroke="#DEDDD6" stroke-width="0.7"/><rect x="24" y="52" width="188" height="86" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9"/><text x="118" y="77" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">LEGACY SPA</text><text x="118" y="99" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">舊版瀏覽器 SPA</text><text x="118" y="119" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">spa.example.com/cb</text><rect x="608" y="52" width="188" height="86" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.1"/><text x="702" y="77" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">AUTH SERVER</text><text x="702" y="99" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">授權伺服器</text><text x="702" y="119" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">auth.example.com</text><text x="410" y="75" text-anchor="middle" font-size="11" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">✕ 302 直接把活生生的 Access Token 裸奔丟進 #fragment！</text><line x1="598" y1="94" x2="231" y2="94" stroke="#1C1C1A" stroke-width="1.4" stroke-dasharray="5 2"/><polygon points="231,89.5 222,94 231,98.5" fill="#1C1C1A"/><rect x="220" y="109" width="380" height="24" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="0.7"/><text x="410" y="124.5" text-anchor="middle" font-size="8.6" font-weight="600" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">https://spa.example.com/cb#access_token=eyJ... (NO Back-Channel!)</text><line x1="20" y1="154" x2="800" y2="154" stroke="#DEDDD6" stroke-width="0.7"/><text x="22" y="176" font-size="9.8" font-weight="600" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">刪除原因 // 外洩至瀏覽紀錄、擴充功能與站內跳轉；零收件者驗證；無 RT 且靜默 iframe 已失效。</text></svg></div>
  <figcaption><strong>已刪除 — IMPLICIT 隱式授權：</strong>直接把活生生的 Bearer Token 裸奔暴露在前端通道 <code>#fragment</code>，毫無後端通道與發送者保護。</figcaption>
</figure>

---

### 3.5 ✕ Resource Owner Password Credentials（`grant_type=password`／ROPC）— OAuth 2.1 已永久刪除

ROPC 要求使用者把帳號與主密碼直接打進第三方 App 的表單裡，再由 App 拿去 `POST /token`。

OAuth 2.1 永久刪除它的三大理由：
1. **徹底背叛委派授權初衷：**每個用戶端都看得到、存得下、甚至會外洩使用者的主密碼。
2. **與現代強認證全面衝突：**跟 MFA、Passkey（WebAuthn）、硬體安全金鑰、Magic Link、企業 SSO 全數不相容。
3. **免費幫釣魚網站做訓練：**養成使用者隨手把主密碼貼進任意第三方表單的危險習慣。

<figure class="oa21-step-fig">
  <div class="mfig-scroll"><svg class="mfig-svg" width="820" height="220" viewBox="0 0 820 220" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Removed ROPC Password Grant exposing raw user credentials to Client"><rect x="1" y="1" width="818" height="218" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.8"/><text x="22" y="22.5" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">2.1 已永久刪除 // ROPC 帳密直傳（GRANT_TYPE=PASSWORD）</text><rect x="544" y="8" width="254" height="21" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="1.4"/><text x="671" y="22" text-anchor="middle" font-size="9" font-weight="800" letter-spacing="0.06em" fill="#F0EFEB" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">已刪除 · 主密碼交給第三方</text><line x1="20" y1="36" x2="800" y2="36" stroke="#DEDDD6" stroke-width="0.7"/><rect x="20" y="52" width="152" height="110" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9"/><text x="96" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">USER-AGENT</text><text x="96" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">使用者／瀏覽器</text><text x="96" y="131" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">資源擁有者</text><text x="253" y="92" text-anchor="middle" font-size="9.6" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">✕ 直接輸入主密碼！</text><line x1="180" y1="107" x2="317" y2="107" stroke="#1C1C1A" stroke-width="1.4" stroke-dasharray="5 2"/><polygon points="317,102.5 326,107 317,111.5" fill="#1C1C1A"/><text x="253" y="125" text-anchor="middle" font-size="8.6" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">第三方看光帳密</text><rect x="334" y="52" width="152" height="110" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="0.9"/><text x="410" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#B3B0A4" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">CLIENT APP</text><text x="410" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">用戶端應用</text><text x="410" y="131" text-anchor="middle" font-size="9.2" fill="#C9C7BD" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">app.example.com</text><text x="567" y="92" text-anchor="middle" font-size="9.6" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">✕ 代傳帳密換票</text><line x1="494" y1="107" x2="631" y2="107" stroke="#1C1C1A" stroke-width="1.4" stroke-dasharray="5 2"/><polygon points="631,102.5 640,107 631,111.5" fill="#1C1C1A"/><text x="567" y="125" text-anchor="middle" font-size="8.6" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">grant_type=password</text><rect x="648" y="52" width="152" height="110" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.1"/><text x="724" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">AUTH SERVER</text><text x="724" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">授權伺服器</text><text x="724" y="131" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">auth.example.com</text><line x1="20" y1="178" x2="800" y2="178" stroke="#DEDDD6" stroke-width="0.7"/><text x="22" y="201" font-size="9.8" font-weight="600" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">刪除原因 // 徹底破壞委派授權初衷、不相容 Passkey／MFA／SSO，更訓練使用者亂交主密碼。</text></svg></div>
  <figcaption><strong>已刪除 — ROPC 帳密直傳模式：</strong>讓第三方用戶端直接經手使用者主密碼，徹底破壞 OAuth 的隔離邊界並封死 MFA／Passkey。</figcaption>
</figure>

---

## 4. OAuth 2.0 → OAuth 2.1 完整整合與安全差異總表

由 Dick Hardt、Aaron Parecki 與 Torsten Lodderstedt 共同主編的 **OAuth 2.1（`draft-ietf-oauth-v2-1-17`，2026 年 10 月 31 日發布）**，目前正處於 IETF OAuth 工作小組送交 IESG 終審前的最後階段。它不是不相容的 OAuth 3.0，而是把 **6 份核心 RFC**（RFC 6749、RFC 6750、RFC 7636、RFC 8252、RFC 9700、RFC 10017）無縫整併為同一份現代安全基線。

<figure class="mfig-fig">
  <figcaption>
    <div class="mfig-tag">規範演進總覽 // 2012 → 2026</div>
    <div class="mfig-fig-title">OAuth 2.1 如何將十四年分散的 OAuth 2.0 安全 RFC 淬鍊成一套防禦基線</div>
    <p class="mfig-fig-sub">六條強制收緊規則把 2012–2026 的龐大 RFC 生態過濾為三大核心授權，同時永久移除 Implicit 與 ROPC。</p>
  </figcaption>
  <div class="mfig-scroll">
    <svg class="mfig-svg" width="760" height="420" viewBox="0 0 760 420" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="OAuth 2.0 to OAuth 2.1 specification consolidation and grant evolution map">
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

<div class="oa21-callout">
  <span class="oa21-callout-kicker">規格精確註記 // DRAFT-IETF-OAUTH-V2-1 唯一的極窄 PKCE 例外條款</span>
  <p><strong>*</strong>OAuth 2.1 對<em>所有</em>用戶端（包含後端機密用戶端！）都強制要求 PKCE，除非<strong>同時滿足以下兩個條件</strong>：（1）該用戶端是<strong>機密型用戶端</strong>，且（2）授權伺服器在該次特定部署與請求中，有<strong>合理確信（reasonable assurance）</strong>用戶端已正確實作 OpenID Connect 的 <strong><code>nonce</code></strong> 驗證機制。但即便滿足兩者，草案仍明確<strong>強烈建議（RECOMMENDED）繼續開啟 PKCE</strong>——因為 OIDC <code>nonce</code> 是等到用戶端「已經換出 Token 後」才事後拒絕，而 PKCE 能讓授權伺服器在 <code>/token</code> 端點<strong>事前直接攔截、連一張 Token 都不發！</strong></p>
</div>

---

## 5. 六大真實世界 OAuth 攻防直接攤開對照

為了讓剛學過的每一個參數都刻進肌肉記憶，我們把歷史上最惡名昭彰的**六大 OAuth 實戰攻擊**全部直接攤開在頁面上，左邊看「裸跑 OAuth 2.0 怎麼被攻破」，右邊看「OAuth 2.1 用哪一行強制斷言把洞焊死」。

<div class="oa21-attack-block">
  <div class="oa21-attack-head">
    <h3 class="oa21-attack-title">攻擊 01 · 授權碼攔截攻擊（Authorization Code Interception）</h3>
    <span class="oa21-attack-step">漏洞觸發步驟：STEP 4 → STEP 6</span>
  </div>
  <div class="oa21-threat-grid">
    <div class="oa21-threat-card">
      <span class="oa21-threat-kicker">裸跑 OAUTH 2.0（RFC 6749）— 攻擊如何得手</span>
      <h4>惡意 App 攔截 <code>code</code> 後直接換出 Token</h4>
      <p>在手機作業系統上，惡意 App 可搶註與正版 App 相同的自訂 URI Scheme（<code>myapp://cb</code>）。當授權伺服器回調 <code>?code=Splx...</code> 時，惡意 App 攔下授權碼直接 POST 到 <code>/token</code>——由於公開用戶端沒有 <code>client_secret</code> 又沒開 PKCE，伺服器會乖乖核發 Access Token。</p>
    </div>
    <div class="oa21-threat-card oa21-threat-card--ink">
      <span class="oa21-threat-kicker">OAUTH 2.1（DRAFT-17）+ RFC 9700 — 強制防禦</span>
      <h4>強制 PKCE（<code>S256</code>）以密碼學將授權碼鎖死給原發起者</h4>
      <p>OAuth 2.1 強制於 <code>/authorize</code> 送出 <code>code_challenge = BASE64URL(SHA256(code_verifier))</code>（移除 <code>plain</code>），換票時須出示原版 <code>code_verifier</code>。偷走 <code>?code=</code> 的惡意 App 沒有鑰匙，呼叫 <code>/token</code> 直接吃 <code>400 invalid_grant</code>。</p>
    </div>
  </div>
  <div class="oa21-assert-bar">必備斷言：timingSafeEqual(BASE64URL(SHA256(ASCII(req.code_verifier))), stored.code_challenge) === true</div>
</div>

<div class="oa21-attack-block">
  <div class="oa21-attack-head">
    <h3 class="oa21-attack-title">攻擊 02 · 登入 CSRF 與帳號綁定劫持</h3>
    <span class="oa21-attack-step">漏洞觸發步驟：STEP 4 → STEP 5</span>
  </div>
  <div class="oa21-threat-grid">
    <div class="oa21-threat-card">
      <span class="oa21-threat-kicker">裸跑 OAUTH 2.0（RFC 6749）— 攻擊如何得手</span>
      <h4>攻擊者把自己的授權碼硬塞進受害者工作階段</h4>
      <p>攻擊者先用自己的帳號跑完授權、在拿到 <code>/cb?code=ATTACKER_CODE</code> 時停住，再誘騙已登入的受害者瀏覽器載入這條回調網址。若用戶端沒綁定 Session，就會把攻擊者的外部帳號誤綁進受害者工作階段，導致受害者資料流向攻擊者。</p>
    </div>
    <div class="oa21-threat-card oa21-threat-card--ink">
      <span class="oa21-threat-kicker">OAUTH 2.1（DRAFT-17）+ RFC 9700 — 強制防禦</span>
      <h4>綁定瀏覽器工作階段的 PKCE + 一次性 <code>state</code> 雙重驗證</h4>
      <p>用戶端在跳轉前把不可預測的 <code>state</code> 與 <code>code_verifier</code> 存入受害者的 <code>HttpOnly; SameSite</code> Session。當外來的 <code>ATTACKER_CODE</code> 被注入時，受害者本地既無對應 <code>state</code> 也無攻擊者的 <code>code_verifier</code>，用戶端與 AS 雙重封殺。</p>
    </div>
  </div>
  <div class="oa21-assert-bar">必備斷言：timingSafeEqual(req.query.state, session.oauth_state) &amp;&amp; PKCE_bound_to_user_agent_session</div>
</div>

<div class="oa21-attack-block">
  <div class="oa21-attack-head">
    <h3 class="oa21-attack-title">攻擊 03 · 多 IdP 授權伺服器 Mix-Up 混淆攻擊</h3>
    <span class="oa21-attack-step">漏洞觸發步驟：STEP 4 → STEP 5</span>
  </div>
  <div class="oa21-threat-grid">
    <div class="oa21-threat-card">
      <span class="oa21-threat-kicker">裸跑 OAUTH 2.0（RFC 6749）— 攻擊如何得手</span>
      <h4>用戶端誤把誠實 IdP 的授權碼送給惡意 IdP</h4>
      <p>當用戶端支援多個 IdP 且共用同一條 <code>redirect_uri</code>，被攻破的 IdP-Evil 可在登入途中偷偷把瀏覽器導向誠實的 IdP-Good。等 IdP-Good 回傳 <code>?code=GOOD_CODE</code> 時，用戶端誤以為來自 IdP-Evil，竟把 <code>GOOD_CODE</code> 連同 <code>code_verifier</code> 拱手送往 IdP-Evil 的 <code>/token</code>！</p>
    </div>
    <div class="oa21-threat-card oa21-threat-card--ink">
      <span class="oa21-threat-kicker">OAUTH 2.1（DRAFT-17）+ RFC 9207 — 強制防禦</span>
      <h4>核對回調 <code>iss</code> 參數（或為每個 AS 配置專屬 <code>redirect_uri</code>）</h4>
      <p>RFC 9207 與 OAuth 2.1 在授權回調中附上 <code>iss=https://honest-idp.example</code>。用戶端換票前先核對 <code>req.query.iss === session.expected_issuer</code>；一發現 <code>honest-idp !== evil-idp</code> 立刻熔斷，半個位元都不外洩。</p>
    </div>
  </div>
  <div class="oa21-assert-bar">必備斷言：req.query.iss === session.expected_as_issuer // RFC 9207（或為每個 AS 設定獨立 redirect_uri）</div>
</div>

<div class="oa21-attack-block">
  <div class="oa21-attack-head">
    <h3 class="oa21-attack-title">攻擊 04 · 萬用字元 <code>redirect_uri</code> 與 Open Redirector 竊碼</h3>
    <span class="oa21-attack-step">漏洞觸發步驟：STEP 2 → STEP 4</span>
  </div>
  <div class="oa21-threat-grid">
    <div class="oa21-threat-card">
      <span class="oa21-threat-kicker">裸跑 OAUTH 2.0（RFC 6749）— 攻擊如何得手</span>
      <h4>前綴比對加上路徑穿越，把授權碼轉送到 <code>evil.com</code></h4>
      <p>RFC 6749 曾允許前綴或萬用字元比對（<code>https://app.example.com/*</code>）。攻擊者把 <code>redirect_uri</code> 指向站內跳轉頁或路徑穿越（<code>/cb/../go?next=https://evil.com</code>），誘使授權伺服器把 <code>?code=</code>（或舊版 <code>#access_token=</code>）順著跳轉或 <code>Referer</code> 送往攻擊者主機。</p>
    </div>
    <div class="oa21-threat-card oa21-threat-card--ink">
      <span class="oa21-threat-kicker">OAUTH 2.1（DRAFT-17）+ RFC 9700 — 強制防禦</span>
      <h4>嚴格逐位元組精確比對 <code>redirect_uri</code>（零萬用字元）</h4>
      <p>OAuth 2.1 與 RFC 9700 §4.1.3 規定 <code>redirect_uri</code> 必須逐字完全比對（僅 RFC 8252 原生 App 本機 loopback 埠號例外）。任何多餘路徑、查詢參數或子網域變造都直接在 AS 報錯，絕不跳轉。</p>
    </div>
  </div>
  <div class="oa21-assert-bar">必備斷言：registered_redirect_uris.includes(req.query.redirect_uri) // 嚴格逐字精確比對</div>
</div>

<div class="oa21-attack-block">
  <div class="oa21-attack-head">
    <h3 class="oa21-attack-title">攻擊 05 · 長效 Refresh Token 遭竊重放</h3>
    <span class="oa21-attack-step">漏洞觸發步驟：STEP 9（續期生命週期）</span>
  </div>
  <div class="oa21-threat-grid">
    <div class="oa21-threat-card">
      <span class="oa21-threat-kicker">裸跑 OAUTH 2.0（RFC 6749）— 攻擊如何得手</span>
      <h4>靜態可重複使用的 RT 讓攻擊者默默盜用數個月</h4>
      <p>舊版 OAuth 2.0 常發給公開用戶端 30–90 天可重複使用的靜態 Refresh Token。一旦遭 XSS 或備份外洩複製一份，攻擊者未來幾個月都能在背景源源不斷換發新的 Access Token，無人察覺。</p>
    </div>
    <div class="oa21-threat-card oa21-threat-card--ink">
      <span class="oa21-threat-kicker">OAUTH 2.1（DRAFT-17）+ RFC 10017 — 強制防禦</span>
      <h4>發送者綁定（DPoP／mTLS）或一次性輪換＋全族撤銷</h4>
      <p>OAuth 2.1 強制公開用戶端的 Refresh Token 必須綁定私鑰（DPoP RFC 9449／mTLS RFC 8705）或採一次性輪換，只要偵測到已耗用世代重放便立刻撤銷整個家族；RFC 10017 同時加上瀏覽器絕對壽命與閒置逾時上限。</p>
    </div>
  </div>
  <div class="oa21-assert-bar">必備斷言：rt.bound_to_sender_key (DPoP/mTLS) || (rt.one_time_use &amp;&amp; onReuse(revokeFamily(rt.family_id)))</div>
</div>

<div class="oa21-attack-block">
  <div class="oa21-attack-head">
    <h3 class="oa21-attack-title">攻擊 06 · URL 查詢參數夾帶 Bearer Token 外洩</h3>
    <span class="oa21-attack-step">漏洞觸發步驟：STEP 8（呼叫資源 API）</span>
  </div>
  <div class="oa21-threat-grid">
    <div class="oa21-threat-card">
      <span class="oa21-threat-kicker">裸跑 OAUTH 2.0（RFC 6750 §2.3）— 攻擊如何得手</span>
      <h4><code>?access_token=</code> 明文洩漏進日誌、Proxy 與 Referer</h4>
      <p>舊版 RFC 6750 §2.3 曾允許在網址查詢參數裡傳送 Token（<code>GET /api/me?access_token=eyJ...</code>），導致 Nginx／CDN 存取日誌、APM 追蹤、瀏覽器歷史與外連 <code>Referer</code> 標頭全面記下活生生的憑證。</p>
    </div>
    <div class="oa21-threat-card oa21-threat-card--ink">
      <span class="oa21-threat-kicker">OAUTH 2.1（DRAFT-17）+ RFC 10017 — 強制防禦</span>
      <h4>徹底禁止 URL 夾帶 Token — 僅限 <code>Authorization</code> 標頭 + BFF</h4>
      <p>OAuth 2.1 與 RFC 9700 §4.3.2 全面禁止於 URI 查詢參數傳送 Access Token，一律改由 <code>Authorization: Bearer</code> 或 <code>Authorization: DPoP</code> 標頭傳遞；高安全網頁應用則透過 BFF 讓瀏覽器徹底零接觸 Token。</p>
    </div>
  </div>
  <div class="oa21-assert-bar">必備斷言：rejectIf(req.query.access_token !== undefined); requireHeader("Authorization", /^(Bearer|DPoP) /)</div>
</div>

---

## 6. 2026 用戶端架構選型（`RFC 10017`）與上線檢核清單

2026 年 8 月，IETF 正式出版了 **[RFC 10017（BCP 212）：瀏覽器應用 OAuth 2.0 最佳實踐](https://www.rfc-editor.org/rfc/rfc10017)**。這份規範給出了一個極度坦白的結論：**只要瀏覽器分頁裡跑了任何 XSS 漏洞或遭投毒的第三方 npm 套件，瀏覽器內無論 `localStorage`、`sessionStorage`、IndexedDB 還是 JS 記憶體，通通守不住 OAuth Token。**

因此對金融、企業後台與高敏網站，RFC 10017 強烈推薦 **Backend-For-Frontend（BFF）架構**——由輕量後端扮演機密用戶端完成整套 OAuth 2.1 交換並將 Token 留在伺服器端，瀏覽器只拿一張 `HttpOnly; Secure; SameSite` Session Cookie。

<figure class="fig">
  <img src="/images/oauth-2-1/fig-client-architecture.avif" alt="OAuth 2.1 用戶端架構決策矩陣，對照 Web App / BFF、純瀏覽器 SPA、手機與桌面原生 App、M2M 微服務與智慧電視／IoT CLI 的用戶端類型、強制授權流程、Token 儲存綁定策略與主要 RFC 規範" width="1200" height="650" loading="lazy" />
  <figcaption><strong>用戶端架構選型矩陣：</strong>依據 RFC 10017（2026 年 8 月）、RFC 8252、RFC 8628 與 RFC 9700，為不同類型的產品挑選最安全的 OAuth 2.1 授權與 Token 保管策略。</figcaption>
</figure>

### 上線前必查的 10 項生產環境檢核清單

任何 OAuth 2.0／2.1 系統上線前，請逐條打勾確認：

1. **所有人類互動應用一律採用 Authorization Code + PKCE（`S256`）**——完全停用 Implicit（`response_type=token`）與 ROPC（`grant_type=password`）。
2. **每次交易重新產生 256-bit 隨機 `code_verifier` 與 `state`**，綁定當前瀏覽器工作階段，使用後或發生錯誤立即清除。
3. **`redirect_uri` 全面精確登錄**——零萬用字元、零路徑穿越、回調網域不得存在 Open Redirector。
4. **回調時強制核對 `iss`（[RFC 9207](https://www.rfc-editor.org/rfc/rfc9207)）**（尤其是串接多 IdP 的系統）。
5. **高敏 Web／SPA 優先採納 BFF（[RFC 10017](https://www.rfc-editor.org/rfc/rfc10017)）**，讓瀏覽器 JavaScript 徹底零接觸 OAuth Token。
6. **絕不把 Access Token 放進 URL 查詢參數**——僅透過 `Authorization: Bearer` 或 `Authorization: DPoP` 標頭傳輸。
7. **自包含 JWT 效期控制在 5–15 分鐘內**，並在每座資源伺服器落實 6 項驗證（鎖定 `alg` 驗章、`typ`、`iss`、`aud`、`exp`／`nbf`、`scope`）。
8. **所有公開型用戶端強制啟用 Refresh Token 輪換＋重用全族撤銷**（或改用 DPoP／mTLS 發送者綁定）。
9. **後端機密服務優先採用 `private_key_jwt` 或 `mTLS`**，逐步淘汰容易外洩的靜態共享 `client_secret`。
10. **絕不混淆「授權」與「登入」**——需要確認使用者真實身分時，務必疊加 **OpenID Connect（OIDC）**並嚴格驗證簽章過的 `id_token`（`iss`、`aud`、`exp`、`nonce`）。

---

## 總結帶走的一句話

只要先在腦中畫清**公開可側錄的前端通道（瀏覽器 `302` 重導向）**與**私密上鎖的後端通道（TLS 直連 `POST`）**這條邊界，再把 **PKCE（`S256`）**看成一把將兩條通道鎖在一起的單向 SHA-256 密碼鎖，整套 OAuth 就會豁然開朗。

從 `state`、`code_challenge`、`iss`、`code_verifier` 到 `aud`、`cnf.jkt` 與輪換式 `refresh_token`，沒有任何一個欄位是多餘的儀式感——每一個參數背後，都對應著一場真實發生過的安全攻防。記住這十個微步，未來無論設計系統、抓包除錯或做資安審查，你都能從容看穿整個現代 OAuth 2.1 與 OIDC 生態系。

<p class="mfig-source-note"><span class="mfig-source-label">已驗證官方原始連結</span> <a href="https://oauth.net/2/">OAuth 2.0 官網入口 (oauth.net/2/)</a> · <a href="https://oauth.net/2.1/">OAuth 2.1 官方總覽 (oauth.net/2.1/)</a> · <a href="https://github.com/oauth-wg/oauth-v2-1">IETF WG 草案：draft-ietf-oauth-v2-1-17（2026-10-31）</a> · <a href="https://www.rfc-editor.org/rfc/rfc6749">RFC 6749 (OAuth 2.0)</a> · <a href="https://www.rfc-editor.org/rfc/rfc6750">RFC 6750 (Bearer Tokens)</a> · <a href="https://www.rfc-editor.org/rfc/rfc7636">RFC 7636 (PKCE)</a> · <a href="https://www.rfc-editor.org/rfc/rfc7662">RFC 7662 (Token Introspection)</a> · <a href="https://www.rfc-editor.org/rfc/rfc8252">RFC 8252 (Native Apps)</a> · <a href="https://www.rfc-editor.org/rfc/rfc8414">RFC 8414 (AS Metadata)</a> · <a href="https://www.rfc-editor.org/rfc/rfc8628">RFC 8628 (Device Grant)</a> · <a href="https://www.rfc-editor.org/rfc/rfc8693">RFC 8693 (Token Exchange)</a> · <a href="https://www.rfc-editor.org/rfc/rfc8705">RFC 8705 (mTLS)</a> · <a href="https://www.rfc-editor.org/rfc/rfc9068">RFC 9068 (JWT Access Tokens)</a> · <a href="https://www.rfc-editor.org/rfc/rfc9126">RFC 9126 (PAR)</a> · <a href="https://www.rfc-editor.org/rfc/rfc9207">RFC 9207 (AS Issuer ID)</a> · <a href="https://www.rfc-editor.org/rfc/rfc9449">RFC 9449 (DPoP)</a> · <a href="https://www.rfc-editor.org/rfc/rfc9700">RFC 9700 (Security BCP / BCP 240)</a> · <a href="https://www.rfc-editor.org/rfc/rfc10017">RFC 10017 (Browser-Based Apps / BCP 212)</a> · <a href="https://openid.net/specs/openid-connect-core-1_0.html">OpenID Connect Core 1.0</a></p>

<script defer src="/js/oauth-2-1-demo.js"></script>
