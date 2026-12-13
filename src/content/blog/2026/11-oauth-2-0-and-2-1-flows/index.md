---
title: "OAuth 2.0 & OAuth 2.1 Explained Down to Every Micro-Step: From HTTP 302 and SHA-256 to PKCE, DPoP, and Refresh Rotation"
description: "An unhurried, zero-to-mastery guide for developers who know basic HTTP and hashing: walk step by step through every redirect, A → B flow diagram, SHA-256 challenge, grant type, and OAuth 2.1 (draft-ietf-oauth-v2-1-17) defense — with live Web Crypto PKCE and Refresh Rotation labs."
pubDate: 2026-11-30T04:07:11+01:00
category: "Security"
tags: ["OAuth 2.0", "OAuth 2.1", "PKCE", "Security", "HTTP", "Cryptography"]
keywords: ["OAuth 2.0", "OAuth 2.1", "PKCE", "DPoP", "Refresh Token Rotation", "Web Crypto API", "API Security", "Authentication", "Security Engineer", "Senior Backend Engineer"]
featured: false
author: "Alex.Hsiao"
readTime: "24 min read"
cardImage: "./cover.webp"
cardImageAlt: "Official OAuth 2.0 emblem from oauth.net on a dark monochrome background"
---

# OAuth 2.0 & OAuth 2.1 Explained Down to Every Micro-Step: From HTTP 302 and SHA-256 to PKCE, DPoP, and Refresh Rotation

If you already know basic HTTP (`GET`/`POST`, `302 Found` redirects, `Authorization` headers, and Cookies) and basic cryptography (SHA-256 hashing, digital signatures, and Base64URL), you already own **100% of the tools** required to understand OAuth 2.0 and OAuth 2.1 completely.

OAuth is not arcane magic. It is a clean, logical choreography built around one simple reality of the web: **the browser address bar is a public billboard, while a direct server-to-server TLS request is a locked room.**

Most guides rush past that insight. They either draw three vague boxes (*"user logs in → app gets token → app calls API"*) or throw 90 pages of RFC acronyms at you in a single dense paragraph.

We are going to take a calmer, clearer path. Every concept gets its own breathing room, every micro-step of the flow gets its own dedicated `A → B` diagram right where you read it, and nothing is hidden behind tabs — you can simply scroll straight through from first principles to production mastery.

<div class="oa21-tldr">
  <span class="oa21-tldr-kicker">30-SECOND ORIENTATION // WHAT OAUTH 2.1 REALLY IS</span>
  <h3 class="oa21-tldr-title">OAuth 2.1 Is Not a Brand-New Protocol — It Is OAuth 2.0 With 14 Years of Security Lessons Baked In</h3>
  <p>Currently at <strong><code>draft-ietf-oauth-v2-1-17</code></strong> (published October 31, 2026, obsoleting RFC 6749 &amp; RFC 6750), OAuth 2.1 consolidates <strong>RFC 6749</strong>, <strong>RFC 6750</strong>, <strong>PKCE (RFC 7636)</strong>, <strong>Native Apps (RFC 8252)</strong>, <strong>Security BCP (RFC 9700, Jan 2025)</strong>, and <strong>Browser-Based Apps (RFC 10017, Aug 2026)</strong> into one unified baseline: mandatory <code>S256</code> PKCE (removing <code>plain</code>), exact-string <code>redirect_uri</code> matching, zero Bearer tokens in URL query strings, rotated or sender-constrained Refresh Tokens for public clients, and the permanent removal of the unsafe <strong>Implicit</strong> and <strong>ROPC (password)</strong> grants.</p>
</div>

<figure class="oa21-official-card">
  <div class="oa21-official-media">
    <img src="/images/oauth-2-1/fig-official-oauth-net.avif" alt="Official OAuth 2.0 emblem from oauth.net/2/" width="124" height="123" loading="eager" />
  </div>
  <figcaption class="oa21-official-body">
    <span class="oa21-official-kicker">OFFICIAL PROTOCOL PORTAL // IETF OAUTH WORKING GROUP</span>
    <div class="oa21-official-title">OAuth 2.0 &amp; OAuth 2.1 — The Industry Standard for Delegated Authorization</div>
    <p class="oa21-official-desc">Maintained alongside the IETF OAuth Working Group, the official OAuth portal documents every core grant, security best practice, and the ongoing OAuth 2.1 consolidation draft.</p>
    <p class="oa21-official-src">Official emblem source: <a href="https://oauth.net/2/">oauth.net/2/</a> · <a href="https://oauth.net/2.1/">oauth.net/2.1/</a> (compressed AVIF, 3.4 KB)</p>
  </figcaption>
</figure>

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SPECIFICATIONS</span> <a href="https://oauth.net/2/">OAuth 2.0 Official Portal (oauth.net/2/)</a> · <a href="https://oauth.net/2.1/">OAuth 2.1 Overview (oauth.net/2.1/)</a> · <a href="https://github.com/oauth-wg/oauth-v2-1">IETF WG Source: draft-ietf-oauth-v2-1-17</a> · <a href="https://www.rfc-editor.org/rfc/rfc6749">RFC 6749 (OAuth 2.0)</a> · <a href="https://www.rfc-editor.org/rfc/rfc7636">RFC 7636 (PKCE)</a> · <a href="https://www.rfc-editor.org/rfc/rfc9700">RFC 9700 (Security BCP)</a> · <a href="https://www.rfc-editor.org/rfc/rfc10017">RFC 10017 (Browser-Based Apps)</a> · <a href="https://www.rfc-editor.org/rfc/rfc9449">RFC 9449 (DPoP)</a> · <a href="https://www.rfc-editor.org/rfc/rfc8628">RFC 8628 (Device Grant)</a></p>

---

## 0. Warm-Up: The 4 Building Blocks You Already Know

Before we draw our first OAuth arrow, let's take sixty seconds to line up the four everyday primitives that every step of OAuth relies on. Once these four sit clearly in your mind, nothing in the protocol will feel surprising.

### 1. HTTP `302 Found` Redirects (Passing Messages Through the Browser)

When a server responds with `HTTP/1.1 302 Found` and a `Location: https://other-site.com/path?foo=bar` header, the browser automatically navigates to that new URL. That means Server A can hand small pieces of data to Server B *using the user's browser as a courier* — simply by tucking them into the query string.

The catch? Because those query parameters sit right inside the URL bar, they can be recorded by browser history, extensions, proxies, and mobile OS link handlers. We call this observable path the **Front-Channel**.

### 2. `Base64URL` (URL-Safe Binary Encoding)

Standard Base64 uses `+`, `/`, and trailing `=` padding characters — all three of which have special meanings inside URLs and query strings. **Base64URL** fixes that with three tiny rules: replace `+` with `-`, replace `/` with `_`, and strip every trailing `=`.

You will see Base64URL everywhere in OAuth: inside PKCE challenges, inside JWT headers and payloads, and inside cryptographic random strings.

### 3. `SHA-256` One-Way Hashing (A Padlock Anyone Can See, Only One Key Can Match)

`SHA-256` takes any input bytes and produces a deterministic 32-byte (256-bit) fingerprint. Even flipping a single bit in the input scrambles the output completely, and nobody can work backwards from the fingerprint to recover the original input.

OAuth uses this exact one-way property in **PKCE**: you publish the hash (`code_challenge`) publicly in the browser URL, while keeping the pre-image (`code_verifier`) locked inside your app's memory.

### 4. Symmetric `HMAC` vs. Asymmetric `RS256` / `ES256` Signatures

With **HMAC (`HS256`)**, both the token issuer and the API verifying the token must share the exact same secret key — which means any compromised API could also *forge* tokens.

With **asymmetric signatures (`ES256` ECDSA or `RS256` RSA)**, only the Authorization Server holds the **private signing key**, while every API downloads the **public verification key** from a `jwks_uri` endpoint. APIs can verify tokens offline at high speed without ever being able to mint new ones.

---

## 1. Mental Model & Cast of Characters (0 → 1)

### The Hotel Keycard Analogy: Authorization ≠ Authentication

Imagine checking into a hotel. First, you hand the front desk your passport and credit card so they can verify **who you are**. That step is **Authentication (AuthN)**.

Next, the clerk hands you a plastic keycard. That card opens **only Room 412** until **11:00 AM tomorrow** — it cannot open the hotel safe, cannot modify your credit card, and does not even carry your name.

When you tap the card on Room 412's door lock, the door does not care who you are. It only asks: *"Does this card carry valid, unexpired permission to open Room 412?"* That is **Authorization (AuthZ)**.

<div class="oa21-callout">
  <span class="oa21-callout-kicker">KEY DISTINCTION // OAUTH VS. OPENID CONNECT</span>
  <p><strong>OAuth 2.0 and OAuth 2.1 are strictly Delegated Authorization protocols — NOT login protocols by themselves.</strong> OAuth answers <em>"May this photo-printing app read Alice's photos for 15 minutes without ever seeing Alice's password?"</em> To prove <em>who</em> the user is for sign-in, <a href="https://openid.net/specs/openid-connect-core-1_0.html">OpenID Connect (OIDC)</a> sits directly on top of OAuth, adding the <code>openid</code> scope, a signed <code>id_token</code> (JWT with <code>sub</code>, <code>iss</code>, <code>aud</code>, <code>auth_time</code>, <code>nonce</code>), and a <code>/userinfo</code> endpoint. Never treat a raw OAuth <code>access_token</code> alone as proof of user login.</p>
</div>

### The 4 Protocol Roles

Every OAuth interaction involves up to four distinct actors. Keep their names and boundaries crystal clear:

1. **Resource Owner (The User):** The human (and their browser or device) who owns the protected data — photos, calendar, or bank account — and decides whether to grant permission.
2. **Client (The Application):** The third-party or first-party app requesting access on the user's behalf. This could be a server-rendered web backend, a Single-Page App (SPA), a mobile app, or a Smart TV.
3. **Authorization Server (AS / IdP):** The trusted gatekeeper (such as Google, GitHub, Okta, Keycloak, or Auth0) that authenticates the user, presents the consent screen, and mints tokens.
4. **Resource Server (RS / API):** The backend API hosting the protected data (`api.example.com/v1/photos`). It validates tokens and enforces scopes — it never needs to touch the user's password.

### Confidential vs. Public Clients (Simplified in OAuth 2.1)

Before writing a single line of OAuth code, ask one question: **Can this application keep a secret hidden from both users and attackers?**

- **Confidential Client:** Runs on a trusted server you control (a Node.js, Go, Java, or Python backend, or a Backend-For-Frontend / BFF). It can safely store a `client_secret`, an asymmetric signing private key (`private_key_jwt`), or an mTLS X.509 client certificate.
- **Public Client:** Runs directly on an untrusted device controlled by the end user — a **Browser-Only SPA** (anyone can open DevTools) or a **Mobile / Desktop App** (anyone can decompile the binary). A public client **cannot hold any static secret**.

OAuth 2.1 simplifies these two categories down to one crisp rule: a **confidential (credentialed) client** holds registered authentication credentials with the Authorization Server, while a **public client** holds none.

### The Most Important Boundary in OAuth: Front-Channel vs. Back-Channel

If you retain only one architectural concept from this entire handbook, make it this two-row contrast:

| Channel | Physical Transport | Who Can Observe It? | What Is Safe to Send Here? |
| :--- | :--- | :--- | :--- |
| **Front-Channel** | Browser `HTTP 302 Found` redirects (`Location: https://...`) | User-Agent, browser history, synced tabs, extensions, proxy logs, `Referer` headers, hijacked mobile custom URL schemes | Only **public parameters**, **one-way hashes** (`code_challenge`), and **short-lived, single-use authorization codes** (`code`) |
| **Back-Channel** | Direct Server-to-Server `HTTPS POST` (over TLS 1.2+/1.3) | Strictly the Client and Authorization Server (completely invisible to the browser and user!) | **High-value secrets**: `code_verifier`, client credentials (`private_key_jwt` / `client_secret`), `access_token`, and `refresh_token` |

**Why does Authorization Code + PKCE require two separate trips instead of one?**

Because the user *must* use their browser (Front-Channel) to sign in and click "Allow" on the Authorization Server's domain — yet the browser is far too leaky to carry long-lived tokens directly. So OAuth splits the exchange in two: the Front-Channel ferries only a disposable claim ticket (`code`), and the Client then steps inside the locked Back-Channel room to trade that ticket (plus a cryptographic proof) for real tokens.

---

## 2. Step-by-Step Walkthrough: Authorization Code + PKCE (Steps 0 → 9)

Now let's walk calmly through **every single micro-step** of **Authorization Code + PKCE** — the universal standard flow for all user-facing web apps, SPAs, and mobile apps in OAuth 2.1.

Each step below follows the exact same calm rhythm: **who is talking to whom → what happens on the wire → a dedicated `A → B` diagram → what security threat it prevents.** Take your time; nothing is collapsed or hidden.

---

### Step 0: Client Registration, Discovery (`RFC 8414`) & Optional PAR (`RFC 9126`)

Before your very first user clicks "Connect Account," you register your application with the Authorization Server. You receive a public `client_id`, register one or more **exact `redirect_uri`** strings (for example, `https://app.example.com/cb`), and — if your app is a confidential backend — register its authentication credential (ideally a public JWK for `private_key_jwt` or an X.509 certificate for mTLS).

At runtime, a well-built client does not hardcode endpoint URLs or signing keys. Instead, it fetches the Authorization Server's live discovery document over the Back-Channel ([RFC 8414](https://www.rfc-editor.org/rfc/rfc8414)):

```http
GET /.well-known/oauth-authorization-server HTTP/1.1
Host: auth.example.com
Accept: application/json
```

The JSON response tells your client the exact `issuer`, `authorization_endpoint`, `token_endpoint`, and `jwks_uri`. It also advertises `"code_challenge_methods_supported": ["S256"]` and `"authorization_response_iss_parameter_supported": true` ([RFC 9207](https://www.rfc-editor.org/rfc/rfc9207)).

**High-security upgrade — Pushed Authorization Requests (PAR, [RFC 9126](https://www.rfc-editor.org/rfc/rfc9126)):** In financial or high-assurance systems, you may not even want `scope`, `redirect_uri`, or `code_challenge` visible or tamperable in the browser URL. With PAR, a confidential client pushes those parameters privately via Back-Channel `POST /par` first, gets back a short-lived opaque handle (`request_uri=urn:ietf:params:oauth:request_uri:6esc_11ACC5bwc014ltc14eY22c`), and redirects the browser with *only* `client_id` and `request_uri`.

<figure class="oa21-step-fig">
  <div class="mfig-scroll"><svg class="mfig-svg" width="820" height="220" viewBox="0 0 820 220" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Step 0 Discovery and PAR between Client App and Auth Server"><rect x="1" y="1" width="818" height="218" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.8"/><text x="22" y="22.5" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">STEP 00 // DISCOVERY (RFC 8414) &amp; OPTIONAL PAR (RFC 9126)</text><rect x="544" y="8" width="254" height="21" fill="#1C1C1A"/><text x="671" y="22" text-anchor="middle" font-size="9" font-weight="700" letter-spacing="0.06em" fill="#F0EFEB" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">BACK-CHANNEL · DIRECT TLS</text><line x1="20" y1="36" x2="800" y2="36" stroke="#DEDDD6" stroke-width="0.7"/><rect x="24" y="52" width="188" height="110" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="0.9"/><text x="118" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#B3B0A4" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">CLIENT APP</text><text x="118" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">Client App</text><text x="118" y="131" text-anchor="middle" font-size="9.2" fill="#C9C7BD" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">app.example.com</text><rect x="608" y="52" width="188" height="110" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.1"/><text x="702" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">AUTH SERVER</text><text x="702" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">Auth Server</text><text x="702" y="131" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">auth.example.com</text><text x="410" y="67" text-anchor="middle" font-size="10.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">1. GET /.well-known/oauth-authorization-server (+ optional POST /par)</text><line x1="222" y1="81" x2="589" y2="81" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="589,76.5 598,81 589,85.5" fill="#1C1C1A"/><text x="410" y="96" text-anchor="middle" font-size="8.4" font-weight="500" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">Discover endpoints, JWKS &amp; S256; optionally push params via PAR</text><text x="410" y="126" text-anchor="middle" font-size="10.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">2. 200 OK · Metadata JSON (+ opaque request_uri if PAR)</text><line x1="598" y1="140" x2="231" y2="140" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="231,135.5 222,140 231,144.5" fill="#1C1C1A"/><text x="410" y="155" text-anchor="middle" font-size="8.4" font-weight="500" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">authorization_endpoint · token_endpoint · jwks_uri · S256 · iss=true</text><line x1="20" y1="178" x2="800" y2="178" stroke="#DEDDD6" stroke-width="0.7"/><text x="22" y="201" font-size="9.8" font-weight="600" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">INVARIANT // Never hardcode signing keys; verify S256 and RFC 9207 iss support from live metadata.</text></svg></div>
  <figcaption><strong>STEP 00 DIAGRAM:</strong> Client App discovers live endpoints &amp; JWKS via RFC 8414 (and optionally pre-pushes authorization parameters privately via RFC 9126 PAR).</figcaption>
</figure>

---

### Step 1: Generating Cryptographic Randomness (`state` + PKCE `code_verifier` & `code_challenge`)

The moment the user clicks "Authorize," the Client pauses locally before touching the network. Using a cryptographically secure random number generator (CSPRNG, such as `crypto.getRandomValues` or `crypto.randomBytes`), it creates two single-use secrets:

1. **`state`** (128–256 bits, Base64URL): Saved in the user's browser-bound session (an `HttpOnly; Secure; SameSite=Lax` server cookie, or `sessionStorage` in a SPA). Its job is tying the future callback back to *this exact browser session* to stop **Login CSRF**.
2. **`code_verifier`** ([RFC 7636 §4.1](https://www.rfc-editor.org/rfc/rfc7636)): A random secret between **43 and 128 characters** drawn strictly from unreserved ASCII URI characters `[A-Za-z0-9-._~]`. Taking **32 random bytes (256 bits)** and encoding them as unpadded Base64URL produces exactly **43 characters** — the sweet spot recommended by the RFC.

Next, the Client locks `code_verifier` inside a one-way **`S256`** hash to create `code_challenge`:

$$\text{code\_challenge} = \text{BASE64URL\_NO\_PAD}\!\Big(\text{SHA-256}\big(\text{ASCII}(\text{code\_verifier})\big)\Big)$$

Let's walk byte by byte through the official test vector from **RFC 7636 Appendix B**:

1. **Raw `code_verifier` (43 ASCII bytes):** `dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk`
2. **SHA-256 digest (32 raw bytes, in hex):** `13d31e961a1ad8ec2f16b10c4c982e0876a878ad6df144566ee1894acb3af9c3`
3. **Standard Base64 of those 32 bytes:** `E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw+cM=`
4. **Convert to Base64URL (`+` → `-`, `/` → `_`, strip `=`):** `E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM`

The Client keeps `code_verifier` strictly in private memory or server session — and sends *only* `code_challenge` out through the browser in Step 2.

<figure class="oa21-step-fig">
  <div class="mfig-scroll"><svg class="mfig-svg" width="820" height="196" viewBox="0 0 820 196" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Step 1 Local PKCE S256 calculation pipeline on Client"><rect x="1" y="1" width="818" height="194" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.8"/><text x="22" y="22.5" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">STEP 01 // LOCAL CRYPTOGRAPHIC LOCK (PKCE S256 + STATE)</text><rect x="544" y="8" width="254" height="21" fill="#E8E7E1" stroke="#8F8E88" stroke-width="0.9"/><text x="671" y="22" text-anchor="middle" font-size="9" font-weight="700" letter-spacing="0.06em" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">LOCAL CRYPTO · IN-MEMORY</text><line x1="20" y1="36" x2="800" y2="36" stroke="#DEDDD6" stroke-width="0.7"/><rect x="24" y="52" width="224" height="88" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9"/><text x="136" y="73" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">CSPRNG (256-BIT)</text><text x="136" y="97" text-anchor="middle" font-size="11.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">Generate Secrets</text><text x="136" y="121" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">state + code_verifier (43ch)</text><rect x="290" y="52" width="240" height="88" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="0.9"/><text x="410" y="73" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.06em" fill="#B3B0A4" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">ONE-WAY HASH (S256)</text><text x="410" y="97" text-anchor="middle" font-size="11.5" font-weight="800" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">SHA-256 → Base64URL</text><text x="410" y="121" text-anchor="middle" font-size="9.2" fill="#DCDAD2" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">No &quot;=&quot; · +→- · /→_</text><rect x="572" y="52" width="224" height="88" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.1"/><text x="684" y="73" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">SPLIT STORAGE</text><text x="684" y="97" text-anchor="middle" font-size="11.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">Lock vs. Key</text><text x="684" y="121" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">Send challenge · Keep verifier</text><line x1="248" y1="96" x2="281" y2="96" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="281,91.5 290,96 281,100.5" fill="#1C1C1A"/><line x1="530" y1="96" x2="563" y2="96" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="563,91.5 572,96 563,100.5" fill="#1C1C1A"/><line x1="20" y1="156" x2="800" y2="156" stroke="#DEDDD6" stroke-width="0.7"/><text x="22" y="178" font-size="9.8" font-weight="600" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">INVARIANT // OAuth 2.1 permanently removes PKCE &quot;plain&quot; — code_verifier NEVER enters the browser URL.</text></svg></div>
  <figcaption><strong>STEP 01 DIAGRAM:</strong> Local cryptographic lock on the Client. OAuth 2.1 permanently removes the insecure <code>plain</code> PKCE method — only one-way <code>S256</code> is allowed.</figcaption>
</figure>

<div class="oa21-callout">
  <span class="oa21-callout-kicker">WHY OAUTH 2.1 DELETED PKCE "PLAIN"</span>
  <p>Early RFC 7636 included a fallback called <code>code_challenge_method=plain</code> where <code>code_challenge</code> was literally equal to <code>code_verifier</code>. If an attacker could observe the browser URL, they saw the secret verbatim and PKCE offered zero defense. <strong><code>draft-ietf-oauth-v2-1</code> deletes <code>plain</code> permanently — only <code>S256</code> is permitted.</strong></p>
</div>

Try the exact byte-level SHA-256 math right now in the hands-on playground below. Type your own verifier, generate a fresh 256-bit random value, or click **Simulate Tampered Verifier** to see what happens when an attacker who stole `code` guesses the wrong `code_verifier` at `/token`.

<section class="oa21-lab" data-oa21-pkce-lab data-lang="en" aria-labelledby="oa21-pkce-lab-title">
  <div class="oa21-lab-head">
    <div>
      <span class="oa21-lab-kicker">HANDS-ON CRYPTO LAB // LIVE WEB CRYPTO API (SHA-256)</span>
      <h3 class="oa21-lab-title" id="oa21-pkce-lab-title">Test Real PKCE <code>S256</code> Hashing &amp; Tampered-Verifier Rejection</h3>
      <p class="oa21-lab-sub">Pre-loaded with the official RFC 7636 Appendix B test vector. Every hash runs locally via <code>crypto.subtle.digest('SHA-256')</code>.</p>
    </div>
    <span class="oa21-lab-badge">WEB CRYPTO API</span>
  </div>
  <div class="oa21-btn-row">
    <button type="button" class="oa21-btn" data-oa21-pkce-regen>Generate 32-Byte Random</button>
    <button type="button" class="oa21-btn oa21-btn--primary" data-oa21-pkce-tamper>Simulate Tampered Verifier</button>
    <button type="button" class="oa21-btn" data-oa21-pkce-vector>Reset to RFC 7636 Vector</button>
  </div>
  <div class="oa21-pkce-field">
    <div class="oa21-pkce-label-row">
      <span class="oa21-section-label"><code>code_verifier</code> (Kept Private on Client — Sent ONLY at <code>POST /token</code>)</span>
      <span class="oa21-pkce-meta" data-oa21-pkce-valid>—</span>
    </div>
    <input type="text" class="oa21-input" data-oa21-pkce-input value="dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk" aria-label="PKCE code verifier" />
  </div>
  <div class="oa21-pkce-outputs">
    <div class="oa21-pkce-out">
      <span class="oa21-section-label">SHA-256 Raw Digest (32 Bytes / 64 Hex)</span>
      <code class="oa21-pkce-out-val" data-oa21-pkce-hex>—</code>
    </div>
    <div class="oa21-pkce-out">
      <span class="oa21-section-label">Stored <code>code_challenge</code> (Base64URL, No <code>=</code>)</span>
      <code class="oa21-pkce-out-val" data-oa21-pkce-chal>—</code>
    </div>
  </div>
  <div class="oa21-verify-bar" data-oa21-pkce-verify>—</div>
  <div class="oa21-lab-foot">
    <span>RFC 7636 APPENDIX B · OAUTH 2.1 S256 ONLY</span>
    <span>100% LOCAL BROWSER EXECUTION · ZERO NETWORK CALLS</span>
  </div>
</section>

---

### Step 2: Front-Channel `302 Found` Redirect to `/authorize`

Now that the padlock (`code_challenge`) and session anchor (`state`) are ready, the Client replies to the user's browser with an HTTP `302 Found` redirect pointing to the Authorization Server's `authorization_endpoint`:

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

Notice what is **missing** from this URL: there is no `client_secret`, no `code_verifier`, and no access token. Every parameter on this line is safe to travel across the public Front-Channel.

Before showing a login form, the Authorization Server performs three strict pre-flight checks:
- Does `client_id` exist and match an active application?
- Does `redirect_uri` match a pre-registered URI **byte-for-byte** (exact string match — zero wildcards or prefix rules in OAuth 2.1)?
- Are `response_type=code`, `code_challenge`, and `code_challenge_method=S256` all present and valid?

**Critical Open-Redirector rule:** If `client_id` or `redirect_uri` fails validation, the Authorization Server **MUST display an error page directly on its own domain and NEVER redirect the browser**. Otherwise attackers can abuse your login URL as a trusted phishing bounce page.

<figure class="oa21-step-fig">
  <div class="mfig-scroll"><svg class="mfig-svg" width="820" height="194" viewBox="0 0 820 194" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Step 2 Front-Channel 302 redirect to /authorize"><rect x="1" y="1" width="818" height="192" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.8"/><text x="22" y="22.5" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">STEP 02 // AUTHORIZATION REQUEST REDIRECT</text><rect x="544" y="8" width="254" height="21" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1" stroke-dasharray="4 2"/><text x="671" y="22" text-anchor="middle" font-size="9" font-weight="700" letter-spacing="0.06em" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">FRONT-CHANNEL · BROWSER 302</text><line x1="20" y1="36" x2="800" y2="36" stroke="#DEDDD6" stroke-width="0.7"/><rect x="24" y="52" width="188" height="86" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9"/><text x="118" y="77" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">CLIENT → BROWSER</text><text x="118" y="99" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">User / Browser</text><text x="118" y="119" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">Follows 302 Location</text><rect x="608" y="52" width="188" height="86" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.1"/><text x="702" y="77" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">AUTH SERVER</text><text x="702" y="99" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">Auth Server</text><text x="702" y="119" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">auth.example.com</text><text x="410" y="75" text-anchor="middle" font-size="11" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">GET /authorize?response_type=code&amp;... (via 302 Found)</text><line x1="222" y1="94" x2="589" y2="94" stroke="#4A4944" stroke-width="1.4" stroke-dasharray="6 4"/><polygon points="589,89.5 598,94 589,98.5" fill="#4A4944"/><rect x="220" y="109" width="380" height="24" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="0.7"/><text x="410" y="124.5" text-anchor="middle" font-size="8.6" font-weight="600" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">client_id · redirect_uri · scope · state · code_challenge (S256)</text><line x1="20" y1="154" x2="800" y2="154" stroke="#DEDDD6" stroke-width="0.7"/><text x="22" y="176" font-size="9.8" font-weight="600" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">INVARIANT // Exact byte-for-byte redirect_uri match; if invalid, show error on AS — NEVER redirect!</text></svg></div>
  <figcaption><strong>STEP 02 DIAGRAM:</strong> Front-Channel <code>302 Found</code> redirect carrying public parameters and the one-way <code>code_challenge</code> hash to the Authorization Server.</figcaption>
</figure>

---

### Step 3: User Authentication & Consent at the Authorization Server

The browser now rests directly on **`https://auth.example.com`**. The user verifies the domain name and TLS padlock, signs in using their password, Passkey (WebAuthn), or corporate SSO + MFA, and reads a plain-language consent prompt:

> *"PhotoPrint (`web_app_42`) wants permission to: **Read your photos (`photos:read`)**."*

Take a moment to appreciate the architectural boundary here: **the Client App never sees the user's password, never intercepts their MFA code, and never touches their Passkey.**

If the Client is a **native mobile app** ([RFC 8252](https://www.rfc-editor.org/rfc/rfc8252)), this login step MUST open the operating system's browser (`ASWebAuthenticationSession` on iOS or `Chrome Custom Tabs` on Android) — **never an embedded WebView**. An embedded WebView lets the app inject JavaScript to keylog credentials and breaks shared browser SSO sessions.

Once the user clicks **Approve**, the Authorization Server generates a short-lived authorization `code` (TTL **30–60 seconds**) and writes an internal binding record tying that `code` to `client_id`, `redirect_uri`, `code_challenge`, `sub`, `scope`, `expires_at`, and `used: false`.

<figure class="oa21-step-fig">
  <div class="mfig-scroll"><svg class="mfig-svg" width="820" height="220" viewBox="0 0 820 220" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Step 3 User authentication and consent directly on Auth Server"><rect x="1" y="1" width="818" height="218" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.8"/><text x="22" y="22.5" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">STEP 03 // USER AUTHENTICATION &amp; CONSENT SCREEN</text><rect x="544" y="8" width="254" height="21" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1" stroke-dasharray="4 2"/><text x="671" y="22" text-anchor="middle" font-size="9" font-weight="700" letter-spacing="0.06em" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">FRONT-CHANNEL · ON AS DOMAIN</text><line x1="20" y1="36" x2="800" y2="36" stroke="#DEDDD6" stroke-width="0.7"/><rect x="24" y="52" width="188" height="110" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9"/><text x="118" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">USER-AGENT</text><text x="118" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">User / Browser</text><text x="118" y="131" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">Resource Owner</text><rect x="608" y="52" width="188" height="110" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.1"/><text x="702" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">AUTH SERVER</text><text x="702" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">Auth Server</text><text x="702" y="131" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">auth.example.com</text><text x="410" y="67" text-anchor="middle" font-size="10.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">1. Sign in (Password / Passkey / MFA) &amp; Click &quot;Approve&quot;</text><line x1="222" y1="81" x2="589" y2="81" stroke="#4A4944" stroke-width="1.4" stroke-dasharray="6 4"/><polygon points="589,76.5 598,81 589,85.5" fill="#4A4944"/><text x="410" y="96" text-anchor="middle" font-size="8.4" font-weight="500" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">Native apps MUST use OS System Browser (RFC 8252) — never WebView</text><text x="410" y="126" text-anchor="middle" font-size="10.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">2. AS Binds Short-Lived code (30–60s TTL) Server-Side</text><line x1="598" y1="140" x2="231" y2="140" stroke="#1C1C1A" stroke-width="1.4"/><polygon points="231,135.5 222,140 231,144.5" fill="#1C1C1A"/><text x="410" y="155" text-anchor="middle" font-size="8.4" font-weight="500" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">code → { client_id, redirect_uri, challenge, sub, used:false }</text><line x1="20" y1="178" x2="800" y2="178" stroke="#DEDDD6" stroke-width="0.7"/><text x="22" y="201" font-size="9.8" font-weight="600" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">INVARIANT // The Client App NEVER sees the user's password, MFA code, or Passkey.</text></svg></div>
  <figcaption><strong>STEP 03 DIAGRAM:</strong> User authenticates and grants scoped consent directly on the Authorization Server domain; the AS records the short-lived authorization code binding server-side.</figcaption>
</figure>

---

### Step 4: Callback Redirect Returning Single-Use `code`, `state` & `iss` (`RFC 9207`)

Immediately after recording the `code` binding, the Authorization Server sends the user's browser back to the exact pre-registered `redirect_uri` via another Front-Channel `302 Found`:

```http
HTTP/1.1 302 Found
Location: https://app.example.com/cb?code=SplxlOBeZQQYbYS6WxSbIA&state=x8K2mP9qR4vT1zW6nB3cL7&iss=https%3A%2F%2Fauth.example.com
Cache-Control: no-store
```

Look closely at all three query parameters returning in the callback:
- **`code`:** A disposable, single-use claim ticket valid for only 30–60 seconds.
- **`state`:** The exact random value the Client created in Step 1, echoed back untouched.
- **`iss` ([RFC 9207](https://www.rfc-editor.org/rfc/rfc9207)):** The exact issuer URI of the Authorization Server that generated this `code` — reinforced in `draft-ietf-oauth-v2-1-16/17` to defeat multi-IdP Mix-Up attacks.

Even if a rogue browser extension or hijacked mobile custom URL scheme steals `code=SplxlOBe...` right here in the Front-Channel, **the thief still cannot redeem it** without the secret `code_verifier` locked inside the legitimate Client!

<figure class="oa21-step-fig">
  <div class="mfig-scroll"><svg class="mfig-svg" width="820" height="194" viewBox="0 0 820 194" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Step 4 Auth Server 302 callback redirect with code, state, and iss to Client"><rect x="1" y="1" width="818" height="192" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.8"/><text x="22" y="22.5" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">STEP 04 // CALLBACK REDIRECT WITH CODE, STATE &amp; ISS</text><rect x="544" y="8" width="254" height="21" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1" stroke-dasharray="4 2"/><text x="671" y="22" text-anchor="middle" font-size="9" font-weight="700" letter-spacing="0.06em" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">FRONT-CHANNEL · BROWSER 302</text><line x1="20" y1="36" x2="800" y2="36" stroke="#DEDDD6" stroke-width="0.7"/><rect x="24" y="52" width="188" height="86" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="0.9"/><text x="118" y="77" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#B3B0A4" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">CLIENT APP</text><text x="118" y="99" text-anchor="middle" font-size="12.5" font-weight="800" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">Client App</text><text x="118" y="119" text-anchor="middle" font-size="9.2" fill="#C9C7BD" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">app.example.com</text><rect x="608" y="52" width="188" height="86" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.1"/><text x="702" y="77" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">AUTH SERVER</text><text x="702" y="99" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">Auth Server</text><text x="702" y="119" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">auth.example.com</text><text x="410" y="75" text-anchor="middle" font-size="11" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">302 Found → https://app.example.com/cb (via Browser)</text><line x1="598" y1="94" x2="231" y2="94" stroke="#4A4944" stroke-width="1.4" stroke-dasharray="6 4"/><polygon points="231,89.5 222,94 231,98.5" fill="#4A4944"/><rect x="220" y="109" width="380" height="24" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="0.7"/><text x="410" y="124.5" text-anchor="middle" font-size="8.6" font-weight="600" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">?code=SplxlOBe... &amp;state=x8K2mP... &amp;iss=https://auth.example.com</text><line x1="20" y1="154" x2="800" y2="154" stroke="#DEDDD6" stroke-width="0.7"/><text x="22" y="176" font-size="9.8" font-weight="600" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">INVARIANT // Even if malware steals ?code= here, it is worthless without the secret code_verifier.</text></svg></div>
  <figcaption><strong>STEP 04 DIAGRAM:</strong> Front-Channel <code>302</code> callback delivering the disposable <code>code</code>, echoed <code>state</code>, and RFC 9207 <code>iss</code> identifier back to the Client.</figcaption>
</figure>

---

### Step 5: Client Validates `state` (Anti-CSRF) & `iss` (Anti-Mix-Up) Locally

When the browser arrives at `GET /cb?code=...&state=...&iss=...`, the Client **must not immediately rush to call `POST /token`**. First, it runs two mandatory local security gates:

1. **Gate 1 — Anti-CSRF (`state`):** Compare `req.query.state` against `session.oauth_state` using a **constant-time equality check**, then immediately delete `session.oauth_state` so it can never be reused. If they do not match, abort with `403 Forbidden` — someone tried to inject a foreign authorization code into the victim's browser session (Login CSRF).
2. **Gate 2 — Anti-Mix-Up (`iss`):** Compare `req.query.iss` against the exact `issuer` URI the Client started this flow with. If your application supports two or more Identity Providers and one is compromised, an attacker can try to trick your client into sending an honest IdP's `code` to the evil IdP's `/token` endpoint. Checking `iss` stops Mix-Up cold.

<figure class="oa21-step-fig">
  <div class="mfig-scroll"><svg class="mfig-svg" width="820" height="196" viewBox="0 0 820 196" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Step 5 Client local verification of state and iss"><rect x="1" y="1" width="818" height="194" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.8"/><text x="22" y="22.5" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">STEP 05 // CLIENT CALLBACK VERIFICATION GATE</text><rect x="544" y="8" width="254" height="21" fill="#E8E7E1" stroke="#8F8E88" stroke-width="0.9"/><text x="671" y="22" text-anchor="middle" font-size="9" font-weight="700" letter-spacing="0.06em" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">LOCAL VERIFICATION · PRE-TOKEN</text><line x1="20" y1="36" x2="800" y2="36" stroke="#DEDDD6" stroke-width="0.7"/><rect x="24" y="52" width="224" height="88" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9"/><text x="136" y="73" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">CALLBACK QUERY</text><text x="136" y="97" text-anchor="middle" font-size="11.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">Receive code</text><text x="136" y="121" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">code · state · iss</text><rect x="290" y="52" width="240" height="88" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="0.9"/><text x="410" y="73" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.06em" fill="#B3B0A4" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">2 MANDATORY GATES</text><text x="410" y="97" text-anchor="middle" font-size="11.5" font-weight="800" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">Verify state &amp; iss</text><text x="410" y="121" text-anchor="middle" font-size="9.2" fill="#DCDAD2" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">timingSafeEqual + RFC 9207</text><rect x="572" y="52" width="224" height="88" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.1"/><text x="684" y="73" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">OUTCOME</text><text x="684" y="97" text-anchor="middle" font-size="11.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">Wipe state → Proceed</text><text x="684" y="121" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">Mismatch → 403 Abort</text><line x1="248" y1="96" x2="281" y2="96" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="281,91.5 290,96 281,100.5" fill="#1C1C1A"/><line x1="530" y1="96" x2="563" y2="96" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="563,91.5 572,96 563,100.5" fill="#1C1C1A"/><line x1="20" y1="156" x2="800" y2="156" stroke="#DEDDD6" stroke-width="0.7"/><text x="22" y="178" font-size="9.8" font-weight="600" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">INVARIANT // Checking state defeats Login CSRF; checking iss (RFC 9207) defeats multi-IdP Mix-Up.</text></svg></div>
  <figcaption><strong>STEP 05 DIAGRAM:</strong> Local verification gate on the Client before touching <code>/token</code> — constant-time <code>state</code> matching defeats CSRF and RFC 9207 <code>iss</code> matching defeats Mix-Up.</figcaption>
</figure>

---

### Step 6: Back-Channel Direct TLS `POST /token`

Now comes the crucial transition from the **public billboard** to the **locked room**. Stepping completely out of the browser, the Client opens a direct **server-to-server TLS connection (Back-Channel)** to the Authorization Server's `token_endpoint`:

```http
POST /token HTTP/1.1
Host: auth.example.com
Content-Type: application/x-www-form-urlencoded
Authorization: Basic d2ViX2FwcF80MjpzZWNyZXQ=

grant_type=authorization_code
&code=SplxlOBeZQQYbYS6WxSbIA
&code_verifier=dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk
```

This direct TLS request is the **first and only time** the raw `code_verifier` leaves the Client's memory.

Three subtle, expert-level details worth mastering here:

1. **Client Authentication for Confidential Clients:** Traditional apps use `client_secret_basic` (HTTP Basic header) or `client_secret_post` (form body — note OAuth 2.1 requires Authorization Servers to support credentials in the request body as well). Modern high-security backends upgrade to asymmetric **`private_key_jwt`** ([RFC 7523](https://www.rfc-editor.org/rfc/rfc7523)), signing a 60-second JWT assertion with a private key, or **Mutual TLS (`mTLS`, [RFC 8705](https://www.rfc-editor.org/rfc/rfc8705))**. Public clients send `client_id` in the form body with no secret and rely on PKCE.
2. **Subtle OAuth 2.0 → 2.1 Wire Change (`redirect_uri`):** Under OAuth 2.0 (RFC 6749 §4.1.3), if you sent `redirect_uri` to `/authorize`, you had to repeat it in `POST /token`. Under **OAuth 2.1 (`draft-ietf-oauth-v2-1-17`)**, because mandatory PKCE already binds the authorization code cryptographically, **`redirect_uri` is removed from `POST /token`**! (Dual-mode servers still accept and validate it for legacy 2.0 clients.)
3. **Strict TLS & `Cache-Control`:** All Back-Channel token requests must run over verified TLS 1.2+/1.3 with zero proxy caching.

<figure class="oa21-step-fig">
  <div class="mfig-scroll"><svg class="mfig-svg" width="820" height="194" viewBox="0 0 820 194" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Step 6 Back-Channel POST /token from Client to Auth Server"><rect x="1" y="1" width="818" height="192" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.8"/><text x="22" y="22.5" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">STEP 06 // BACK-CHANNEL DIRECT TLS TOKEN EXCHANGE</text><rect x="544" y="8" width="254" height="21" fill="#1C1C1A"/><text x="671" y="22" text-anchor="middle" font-size="9" font-weight="700" letter-spacing="0.06em" fill="#F0EFEB" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">BACK-CHANNEL · DIRECT TLS</text><line x1="20" y1="36" x2="800" y2="36" stroke="#DEDDD6" stroke-width="0.7"/><rect x="24" y="52" width="188" height="86" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="0.9"/><text x="118" y="77" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#B3B0A4" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">CLIENT APP</text><text x="118" y="99" text-anchor="middle" font-size="12.5" font-weight="800" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">Client App</text><text x="118" y="119" text-anchor="middle" font-size="9.2" fill="#C9C7BD" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">app.example.com</text><rect x="608" y="52" width="188" height="86" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.1"/><text x="702" y="77" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">AUTH SERVER</text><text x="702" y="99" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">Auth Server</text><text x="702" y="119" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">auth.example.com</text><text x="410" y="75" text-anchor="middle" font-size="11" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">POST /token (Invisible to Browser · Direct TLS 1.3)</text><line x1="222" y1="94" x2="589" y2="94" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="589,89.5 598,94 589,98.5" fill="#1C1C1A"/><rect x="220" y="109" width="380" height="24" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="0.7"/><text x="410" y="124.5" text-anchor="middle" font-size="8.6" font-weight="600" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">grant_type=authorization_code · code · code_verifier · Client Auth</text><line x1="20" y1="154" x2="800" y2="154" stroke="#DEDDD6" stroke-width="0.7"/><text x="22" y="176" font-size="9.8" font-weight="600" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">INVARIANT // First &amp; only time code_verifier leaves memory; OAuth 2.1 drops redirect_uri from /token.</text></svg></div>
  <figcaption><strong>STEP 06 DIAGRAM:</strong> Direct server-to-server TLS Back-Channel request presenting the claim ticket (<code>code</code>) alongside the secret key (<code>code_verifier</code>).</figcaption>
</figure>

---

### Step 7: PKCE Re-Hash Verification, Single-Use Burn & Token Issuance

Inside `/token`, the Authorization Server executes a strict, atomic five-step sequence:

1. Look up `code` and confirm it has not expired and belongs to the authenticated `client_id`.
2. **Double-Use Alarm (RFC 6749 §4.1.2 / RFC 9700):** Check `code.used`. If `code.used === true`, someone is replaying an already-redeemed authorization code! The server must not just reject the call — it must **revoke every access token and refresh token previously minted from that `code`**.
3. Atomically mark `code.used = true` so no concurrent racing request can redeem it twice.
4. Recompute `BASE64URL_NO_PAD(SHA256(ASCII(req.code_verifier)))` and compare it against `code.code_challenge` with a **constant-time comparison** (`crypto.timingSafeEqual`). Even a one-bit mismatch immediately returns `HTTP 400 Bad Request` (`{"error": "invalid_grant"}`).
5. Mint and return the token payload with `Cache-Control: no-store`:

```json
{
  "access_token": "eyJhbGciOiJFUzI1NiIsInR5cCI6ImF0K2p3dCIsImtpZCI6IjIwMjYtMTEifQ...",
  "token_type": "Bearer",
  "expires_in": 900,
  "refresh_token": "rt_v1_9a8f7c6e5d4b3a2918",
  "scope": "photos:read"
}
```

> **Draft-17 precision note:** `draft-ietf-oauth-v2-1-17` (Oct 31, 2026) resolved a 14-year character-set conflict between RFC 6749 and RFC 6750 by aligning `access_token` syntax to the stricter HTTP `token68` grammar so tokens never break HTTP `Authorization` header parsers.

<figure class="oa21-step-fig">
  <div class="mfig-scroll"><svg class="mfig-svg" width="820" height="194" viewBox="0 0 820 194" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Step 7 Auth Server verifies PKCE, burns code, and issues tokens to Client"><rect x="1" y="1" width="818" height="192" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.8"/><text x="22" y="22.5" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">STEP 07 // PKCE RE-HASH, SINGLE-USE BURN &amp; TOKEN ISSUANCE</text><rect x="544" y="8" width="254" height="21" fill="#1C1C1A"/><text x="671" y="22" text-anchor="middle" font-size="9" font-weight="700" letter-spacing="0.06em" fill="#F0EFEB" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">BACK-CHANNEL · DIRECT TLS</text><line x1="20" y1="36" x2="800" y2="36" stroke="#DEDDD6" stroke-width="0.7"/><rect x="24" y="52" width="188" height="86" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="0.9"/><text x="118" y="77" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#B3B0A4" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">CLIENT APP</text><text x="118" y="99" text-anchor="middle" font-size="12.5" font-weight="800" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">Client App</text><text x="118" y="119" text-anchor="middle" font-size="9.2" fill="#C9C7BD" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">app.example.com</text><rect x="608" y="52" width="188" height="86" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.1"/><text x="702" y="77" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">AUTH SERVER</text><text x="702" y="99" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">Auth Server</text><text x="702" y="119" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">auth.example.com</text><text x="410" y="75" text-anchor="middle" font-size="11" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">200 OK · Verify SHA256(verifier) === challenge → Burn code</text><line x1="598" y1="94" x2="231" y2="94" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="231,89.5 222,94 231,98.5" fill="#1C1C1A"/><rect x="220" y="109" width="380" height="24" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="0.7"/><text x="410" y="124.5" text-anchor="middle" font-size="8.6" font-weight="600" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">access_token (5–15m) · token_type · expires_in · refresh_token</text><line x1="20" y1="154" x2="800" y2="154" stroke="#DEDDD6" stroke-width="0.7"/><text x="22" y="176" font-size="9.8" font-weight="600" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">INVARIANT // Replaying a spent code triggers full revocation of every token minted from that code!</text></svg></div>
  <figcaption><strong>STEP 07 DIAGRAM:</strong> Authorization Server re-hashes <code>code_verifier</code>, burns the single-use <code>code</code>, and returns short-lived <code>access_token</code> (+ optional <code>refresh_token</code>) over private TLS.</figcaption>
</figure>

---

### Step 8: Calling the Resource Server (`Bearer` vs. `DPoP`/`mTLS`) & Validating Tokens

Now the Client finally calls the protected API (`https://api.example.com/v1/photos`), attaching the `access_token` strictly inside the HTTP `Authorization` header:

```http
GET /v1/photos HTTP/1.1
Host: api.example.com
Authorization: Bearer eyJhbGciOiJFUzI1NiIsInR5cCI6ImF0K2p3dCIsImtpZCI6IjIwMjYtMTEifQ...
```

**Hard ban in OAuth 2.1:** Never send an access token in a URL query string (`GET /v1/photos?access_token=...`). Query parameters leak straight into reverse-proxy logs, CDN telemetry, browser history, and `Referer` headers.

#### Level-Up: Sender-Constrained Tokens (`DPoP` RFC 9449 & `mTLS` RFC 8705)

A classic **Bearer token** behaves like physical cash: anyone who steals it can spend it until it expires. To make stolen tokens useless, modern high-security APIs bind tokens to a cryptographic key held only by the legitimate Client (**Proof of Possession**):

- **DPoP ([RFC 9449](https://www.rfc-editor.org/rfc/rfc9449)):** Works even inside browser SPAs (using non-extractable Web Crypto `CryptoKey` pairs) and mobile apps! Both at `/token` and on every API request, the Client attaches a freshly signed `DPoP:` JWT proof header locking in the HTTP method (`htm`), target URI (`htu`), access token hash (`ath`), timestamp (`iat`), and unique `jti`. The AS embeds the public key thumbprint (`cnf.jkt`) inside the access token — so without the private key, a stolen token cannot be used.
- **Mutual TLS (`mTLS`, [RFC 8705](https://www.rfc-editor.org/rfc/rfc8705)):** Binds the access token to the Client's X.509 certificate thumbprint (`cnf.x5t#S256`) — the gold standard for open banking (FAPI) and backend microservices.

#### How the Resource Server Validates the Token (`Opaque` vs. `JWT`)

OAuth deliberately leaves the internal format of `access_token` up to the Authorization Server. Production systems pick one of two architectures:

| Design | How Validation Works | Strengths | Trade-offs |
| :--- | :--- | :--- | :--- |
| **Opaque Token (Reference)** | Random high-entropy string. Resource Server calls AS `POST /introspect` ([RFC 7662](https://www.rfc-editor.org/rfc/rfc7662)) over Back-Channel TLS. | Instant revocation; zero internal claims visible to clients. | Adds 1 network hop per uncached API call (typically paired with short Redis caching). |
| **Self-Contained JWT** ([RFC 9068](https://www.rfc-editor.org/rfc/rfc9068)) | Digitally signed `header.payload.signature` (`ES256` / `RS256`). RS caches public keys from `jwks_uri` and verifies **locally offline**. | Ultra-fast, zero per-request hop to AS; scales effortlessly to millions of RPS. | Hard to revoke before `exp` — therefore **keep JWT lifetimes short (5–15 minutes)**. |

**Mandatory 6-point JWT checklist at every Resource Server:**
1. **Verify cryptographic signature** using cached JWKS matching `kid` — **strictly pin allowed algorithms** (reject `alg: "none"` and never let an RSA public key be abused as an HMAC secret).
2. **Verify `typ`** equals `at+jwt` (RFC 9068) so an OIDC `id_token` can never be swapped in as an `access_token`.
3. **Verify `iss`** matches your exact trusted Authorization Server issuer.
4. **Verify `aud`** includes *this specific Resource Server* so a token issued for API-A cannot be replayed on API-B.
5. **Verify `exp > now` and `nbf <= now`** (with modest clock skew tolerance, e.g., ≤ 30s).
6. **Verify `scope` / permissions** authorize the requested endpoint (plus `cnf.jkt` / `cnf.x5t#S256` if sender-constrained).

<figure class="oa21-step-fig">
  <div class="mfig-scroll"><svg class="mfig-svg" width="820" height="220" viewBox="0 0 820 220" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Step 8 Client calls Resource Server with Bearer or DPoP token and RS validates"><rect x="1" y="1" width="818" height="218" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.8"/><text x="22" y="22.5" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">STEP 08 // PROTECTED API CALL &amp; TOKEN VERIFICATION</text><rect x="544" y="8" width="254" height="21" fill="#1C1C1A"/><text x="671" y="22" text-anchor="middle" font-size="9" font-weight="700" letter-spacing="0.06em" fill="#F0EFEB" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">BACK-CHANNEL · HEADER ONLY</text><line x1="20" y1="36" x2="800" y2="36" stroke="#DEDDD6" stroke-width="0.7"/><rect x="24" y="52" width="188" height="110" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="0.9"/><text x="118" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#B3B0A4" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">CLIENT APP</text><text x="118" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">Client App</text><text x="118" y="131" text-anchor="middle" font-size="9.2" fill="#C9C7BD" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">app.example.com</text><rect x="608" y="52" width="188" height="110" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9"/><text x="702" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">RESOURCE API</text><text x="702" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">Resource Server</text><text x="702" y="131" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">api.example.com</text><text x="410" y="67" text-anchor="middle" font-size="10.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">1. GET /v1/photos  (Authorization: Bearer / DPoP + Proof)</text><line x1="222" y1="81" x2="589" y2="81" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="589,76.5 598,81 589,85.5" fill="#1C1C1A"/><text x="410" y="96" text-anchor="middle" font-size="8.4" font-weight="500" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">NEVER ?access_token= in URL query strings (banned in OAuth 2.1!)</text><text x="410" y="126" text-anchor="middle" font-size="10.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">2. Validate via JWKS (JWT) or /introspect (Opaque) → 200 OK</text><line x1="598" y1="140" x2="231" y2="140" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="231,135.5 222,140 231,144.5" fill="#1C1C1A"/><text x="410" y="155" text-anchor="middle" font-size="8.4" font-weight="500" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">sig(alg) · typ(at+jwt) · iss · aud · exp/nbf · scope · cnf.jkt</text><line x1="20" y1="178" x2="800" y2="178" stroke="#DEDDD6" stroke-width="0.7"/><text x="22" y="201" font-size="9.8" font-weight="600" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">INVARIANT // Sender-constrained tokens (DPoP RFC 9449 / mTLS) make stolen tokens unusable.</text></svg></div>
  <figcaption><strong>STEP 08 DIAGRAM:</strong> Client sends <code>Authorization: Bearer</code> or <code>DPoP</code> header to the Resource Server, which validates via offline JWKS or Back-Channel <code>/introspect</code>.</figcaption>
</figure>

---

### Step 9: Access Token Expiration & Refresh Token Rotation With Reuse Detection

Because access tokens expire quickly (5–15 minutes), the Client uses its **`refresh_token`** over Back-Channel `POST /token` (`grant_type=refresh_token`) to obtain a fresh access token silently — keeping the user signed in smoothly.

For **Confidential Clients**, refresh tokens are already guarded by strong client authentication (`private_key_jwt` or mTLS). For **Public Clients** (SPAs and mobile apps), however, a static 30-day reusable refresh token used to be a catastrophe: if XSS or malware copied it once, the attacker enjoyed silent month-long access.

**OAuth 2.1 shuts that window permanently (absorbing RFC 9700 §4.14.2):** Refresh tokens issued to public clients MUST be **either**:

1. **Sender-Constrained** (cryptographically bound to the Client's key via DPoP or mTLS), **OR**
2. **One-Time-Use Rotated with Reuse Detection:**
   - Every time the Client refreshes with `RT₁`, the AS marks `RT₁` as **spent** and issues a fresh `RT₂` inside the same **Token Family (`#F-901`)**.
   - Suppose an attacker secretly copied `RT₁`. Whichever side refreshes first advances the family to `RT₂`. When the *other* side presents `RT₁` minutes later, the AS sees `RT₁` in its spent ledger — mathematical proof that the token was leaked!
   - **Immediate nuclear response:** The AS does not merely reject `RT₁` — it **revokes the entire Token Family (`RT₁`, `RT₂`, and all descendants)**, locking out the attacker instantly and forcing a clean re-login.
   - Under **RFC 10017 §6.3.2.3** (Aug 2026), browser-based refresh tokens must *also* enforce an **absolute maximum lifetime** and an **inactivity timeout** so no browser session survives forever.

<figure class="oa21-step-fig">
  <div class="mfig-scroll"><svg class="mfig-svg" width="820" height="220" viewBox="0 0 820 220" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Step 9 Refresh Token Rotation between Client and Auth Server"><rect x="1" y="1" width="818" height="218" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.8"/><text x="22" y="22.5" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">STEP 09 // REFRESH TOKEN ROTATION &amp; REUSE DETECTION</text><rect x="544" y="8" width="254" height="21" fill="#1C1C1A"/><text x="671" y="22" text-anchor="middle" font-size="9" font-weight="700" letter-spacing="0.06em" fill="#F0EFEB" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">BACK-CHANNEL · FAMILY #F-901</text><line x1="20" y1="36" x2="800" y2="36" stroke="#DEDDD6" stroke-width="0.7"/><rect x="24" y="52" width="188" height="110" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="0.9"/><text x="118" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#B3B0A4" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">CLIENT APP</text><text x="118" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">Client App</text><text x="118" y="131" text-anchor="middle" font-size="9.2" fill="#C9C7BD" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">app.example.com</text><rect x="608" y="52" width="188" height="110" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.1"/><text x="702" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">AUTH SERVER</text><text x="702" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">Auth Server</text><text x="702" y="131" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">auth.example.com</text><text x="410" y="67" text-anchor="middle" font-size="10.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">1. POST /token (grant_type=refresh_token &amp; refresh_token=RT₁)</text><line x1="222" y1="81" x2="589" y2="81" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="589,76.5 598,81 589,85.5" fill="#1C1C1A"/><text x="410" y="96" text-anchor="middle" font-size="8.4" font-weight="500" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">Sent silently when 15-min access_token expires (API returns 401)</text><text x="410" y="126" text-anchor="middle" font-size="10.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">2. Burn RT₁ → Issue AT₂ + RT₂ (Reuse of RT₁ Revokes ALL!)</text><line x1="598" y1="140" x2="231" y2="140" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="231,135.5 222,140 231,144.5" fill="#1C1C1A"/><text x="410" y="155" text-anchor="middle" font-size="8.4" font-weight="500" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">RFC 10017: Browser RTs need absolute max lifetime + idle timeout</text><line x1="20" y1="178" x2="800" y2="178" stroke="#DEDDD6" stroke-width="0.7"/><text x="22" y="201" font-size="9.8" font-weight="600" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">INVARIANT // Public-client RTs MUST be sender-constrained OR one-time-use rotated (OAuth 2.1).</text></svg></div>
  <figcaption><strong>STEP 09 DIAGRAM:</strong> Refresh Token Rotation advances Family #F-901 from <code>RT₁</code> to <code>RT₂</code>; replaying any spent token triggers immediate family-wide revocation.</figcaption>
</figure>

Test how this state machine catches silent token theft in the interactive simulator below. Click **Legitimate Client Refresh** once (or twice) to advance the family, then click **Attacker Replays Stolen `RT_1`** to watch the Authorization Server nuke the entire Token Family `#F-901`.

<section class="oa21-lab" data-oa21-rotation-lab data-lang="en" aria-labelledby="oa21-rot-lab-title">
  <div class="oa21-lab-head">
    <div>
      <span class="oa21-lab-kicker">HANDS-ON STATE SIMULATOR // REFRESH TOKEN FAMILY #F-901</span>
      <h3 class="oa21-lab-title" id="oa21-rot-lab-title">Watch One-Time Refresh Rotation Turn Silent Theft Into an Instant Alarm</h3>
      <p class="oa21-lab-sub">Assume an attacker silently copied <code>RT_1</code> right after login. Rotate normally, then replay <code>RT_1</code> to trigger OAuth 2.1 reuse detection.</p>
    </div>
    <span class="oa21-lab-badge">STATEFUL SIMULATOR</span>
  </div>
  <div class="oa21-btn-row">
    <button type="button" class="oa21-btn oa21-btn--primary" data-oa21-rot-refresh>1. Legitimate Client Refresh</button>
    <button type="button" class="oa21-btn" data-oa21-rot-replay>2. Attacker Replays Stolen RT_1</button>
    <button type="button" class="oa21-btn" data-oa21-rot-reset>Reset Family #F-901</button>
  </div>
  <div class="oa21-ledger-grid">
    <div class="oa21-ledger-cell">
      <span class="oa21-section-label">CURRENT ACTIVE RT</span>
      <span class="oa21-ledger-val" data-oa21-rot-active>RT_1</span>
    </div>
    <div class="oa21-ledger-cell">
      <span class="oa21-section-label">SPENT LEDGER (TRAP ARMED)</span>
      <span class="oa21-ledger-val" data-oa21-rot-spent>(none yet)</span>
    </div>
    <div class="oa21-ledger-cell">
      <span class="oa21-section-label">FAMILY #F-901 STATUS</span>
      <span class="oa21-ledger-val" data-oa21-rot-status>ACTIVE</span>
    </div>
  </div>
  <span class="oa21-section-label">AUTH SERVER AUDIT LOG</span>
  <pre class="oa21-log-pre" data-oa21-rot-log>—</pre>
  <div class="oa21-lab-foot">
    <span>RFC 9700 §4.14.2 · RFC 10017 §6.3.2.3</span>
    <span>NOTE: FLAKY MOBILE NETWORKS SOMETIMES USE A SHORT GRACE WINDOW OR DPoP BINDING</span>
  </div>
</section>

---

## 3. All Other OAuth 2.0 / 2.1 Grant Flows (Kept vs. Permanently Removed)

Not every piece of software has a human sitting in front of a browser. Let's walk openly through every remaining official OAuth grant — first the three active grants you *should* use in their right contexts, then the two legacy grants OAuth 2.1 permanently erased.

### 3.1 Client Credentials Grant (M2M / Service-to-Service — OAuth 2.1 §4.2)

When a nightly billing worker, CI/CD pipeline, or backend microservice calls another API under its **own service identity** (with zero human user involved), there is no browser, no `/authorize` redirect, and no PKCE.

Instead, the confidential backend authenticates directly to `POST /token` over Back-Channel TLS using `private_key_jwt` ([RFC 7523](https://www.rfc-editor.org/rfc/rfc7523)) or `mTLS` ([RFC 8705](https://www.rfc-editor.org/rfc/rfc8705)):

```http
POST /token HTTP/1.1
Host: auth.example.com
Content-Type: application/x-www-form-urlencoded

grant_type=client_credentials
&client_assertion_type=urn:ietf:params:oauth:client-assertion-type:jwt-bearer
&client_assertion=eyJhbGciOiJFUzI1NiJ9...
&scope=invoices:write
```

The Authorization Server returns a short-lived `access_token` with **no `refresh_token`** — when the token expires, the service simply requests a fresh one. **Iron rule:** public clients (SPAs or mobile binaries) must *never* use Client Credentials, because static credentials shipped to user devices can be extracted instantly.

<figure class="oa21-step-fig">
  <div class="mfig-scroll"><svg class="mfig-svg" width="820" height="220" viewBox="0 0 820 220" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Client Credentials M2M flow across Backend Worker, Auth Server, and Resource Server"><rect x="1" y="1" width="818" height="218" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.8"/><text x="22" y="22.5" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">GRANT // CLIENT CREDENTIALS (M2M · OAUTH 2.1 §4.2)</text><rect x="544" y="8" width="254" height="21" fill="#1C1C1A"/><text x="671" y="22" text-anchor="middle" font-size="9" font-weight="700" letter-spacing="0.06em" fill="#F0EFEB" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">PURE BACK-CHANNEL · NO USER</text><line x1="20" y1="36" x2="800" y2="36" stroke="#DEDDD6" stroke-width="0.7"/><rect x="20" y="52" width="152" height="110" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="0.9"/><text x="96" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#B3B0A4" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">M2M SERVICE</text><text x="96" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">Backend Worker</text><text x="96" y="131" text-anchor="middle" font-size="9.2" fill="#C9C7BD" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">billing-worker-01</text><text x="253" y="69" text-anchor="middle" font-size="9.4" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">POST /token</text><line x1="180" y1="82" x2="317" y2="82" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="317,77.5 326,82 317,86.5" fill="#1C1C1A"/><text x="253" y="97" text-anchor="middle" font-size="8.4" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">client_credentials + mTLS</text><text x="253" y="126" text-anchor="middle" font-size="9.4" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">Access Token only</text><line x1="326" y1="139" x2="189" y2="139" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="189,134.5 180,139 189,143.5" fill="#1C1C1A"/><text x="253" y="154" text-anchor="middle" font-size="8.4" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">NO refresh_token</text><rect x="334" y="52" width="152" height="110" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.1"/><text x="410" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">AUTH SERVER</text><text x="410" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">Auth Server</text><text x="410" y="131" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">auth.example.com</text><text x="567" y="92" text-anchor="middle" font-size="9.6" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">API Call (mTLS / Bearer)</text><line x1="494" y1="107" x2="631" y2="107" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="631,102.5 640,107 631,111.5" fill="#1C1C1A"/><text x="567" y="125" text-anchor="middle" font-size="8.6" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">aud + scoped permissions</text><rect x="648" y="52" width="152" height="110" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9"/><text x="724" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">RESOURCE API</text><text x="724" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">Resource Server</text><text x="724" y="131" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">api.example.com</text><line x1="20" y1="178" x2="800" y2="178" stroke="#DEDDD6" stroke-width="0.7"/><text x="22" y="201" font-size="9.8" font-weight="600" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">RULE // Strictly for Confidential backend services — NEVER embed M2M secrets in SPAs or mobile apps.</text></svg></div>
  <figcaption><strong>CLIENT CREDENTIALS (M2M):</strong> Pure Back-Channel service-to-service flow. No human user, no browser redirect, and no refresh token.</figcaption>
</figure>

---

### 3.2 Device Authorization Grant ([RFC 8628](https://www.rfc-editor.org/rfc/rfc8628) — Smart TVs, IoT & Headless CLIs)

Smart TVs, game consoles, IoT hubs, and remote SSH CLI tools (like `gh auth login`) can connect to the internet, yet they lack a local browser or comfortable keyboard for passwords and Passkeys.

The Device Authorization Grant solves this by splitting login onto a **second device** (the user's phone or laptop):

1. **Device requests codes:** The TV calls Back-Channel `POST /device_authorization` and gets a high-entropy secret `device_code`, a short human-typable `user_code` (e.g., `WDJB-MJHT`), `verification_uri`, `expires_in`, and a polling `interval` (e.g., `5` seconds).
2. **Device shows prompt:** The TV displays the URL (or QR code for `verification_uri_complete`) and `WDJB-MJHT`.
3. **User approves on phone:** On their phone — enjoying full Passkeys, password managers, and MFA — the user visits `verification_uri`, enters `WDJB-MJHT`, and clicks Approve.
4. **Device polls `/token`:** Meanwhile, the TV polls `POST /token` (`grant_type=urn:ietf:params:oauth:grant-type:device_code`) every `interval` seconds. Until approved, the AS replies `400 {"error": "authorization_pending"}`; if the TV polls too fast, the AS replies `slow_down`, mandating an extra `+5s` backoff. Once approved, the next poll returns `200 OK` with `access_token` + `refresh_token`.

> **Remote phishing warning:** Attackers frequently abuse Device Grant in social-engineering campaigns (*"enter this code on Microsoft/GitHub to open a shared document"*). Always display clear device metadata and explicit anti-phishing warnings on the approval screen.

<figure class="oa21-step-fig">
  <div class="mfig-scroll"><svg class="mfig-svg" width="820" height="220" viewBox="0 0 820 220" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Device Authorization Grant across Smart TV, Auth Server, and Phone Browser"><rect x="1" y="1" width="818" height="218" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.8"/><text x="22" y="22.5" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">GRANT // DEVICE AUTHORIZATION (RFC 8628 · TV / IOT / CLI)</text><rect x="544" y="8" width="254" height="21" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1" stroke-dasharray="4 2"/><text x="671" y="22" text-anchor="middle" font-size="9" font-weight="700" letter-spacing="0.06em" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">CROSS-DEVICE · POLLING + 2ND SCREEN</text><line x1="20" y1="36" x2="800" y2="36" stroke="#DEDDD6" stroke-width="0.7"/><rect x="20" y="52" width="152" height="110" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="0.9"/><text x="96" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#B3B0A4" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">DEVICE / CLI</text><text x="96" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">Smart TV / CLI</text><text x="96" y="131" text-anchor="middle" font-size="9.2" fill="#C9C7BD" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">No Local Browser</text><text x="253" y="69" text-anchor="middle" font-size="9.4" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">1. /device_auth + 4. Poll /token</text><line x1="180" y1="82" x2="317" y2="82" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="317,77.5 326,82 317,86.5" fill="#1C1C1A"/><text x="253" y="97" text-anchor="middle" font-size="8.4" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">device_code · slow_down</text><text x="253" y="126" text-anchor="middle" font-size="9.4" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">2. user_code + 5. Tokens</text><line x1="326" y1="139" x2="189" y2="139" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="189,134.5 180,139 189,143.5" fill="#1C1C1A"/><text x="253" y="154" text-anchor="middle" font-size="8.4" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">WDJB-MJHT → AT + RT</text><rect x="334" y="52" width="152" height="110" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.1"/><text x="410" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">AUTH SERVER</text><text x="410" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">Auth Server</text><text x="410" y="131" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">auth.example.com</text><text x="567" y="92" text-anchor="middle" font-size="9.6" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">3. User enters WDJB-MJHT</text><line x1="640" y1="107" x2="503" y2="107" stroke="#4A4944" stroke-width="1.4" stroke-dasharray="6 4"/><polygon points="503,102.5 494,107 503,111.5" fill="#4A4944"/><text x="567" y="125" text-anchor="middle" font-size="8.6" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">Login + MFA + Approve</text><rect x="648" y="52" width="152" height="110" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9"/><text x="724" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">2ND DEVICE</text><text x="724" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">Phone Browser</text><text x="724" y="131" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">Passkey / MFA</text><line x1="20" y1="178" x2="800" y2="178" stroke="#DEDDD6" stroke-width="0.7"/><text x="22" y="201" font-size="9.8" font-weight="600" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">SECURITY CAVEAT // Guard against remote phishing: display device type &amp; warn users on approval screen.</text></svg></div>
  <figcaption><strong>DEVICE AUTHORIZATION GRANT (RFC 8628):</strong> Input-constrained device polls Back-Channel <code>/token</code> while the user authenticates securely with MFA/Passkey on a secondary browser.</figcaption>
</figure>

---

### 3.3 Token Exchange ([RFC 8693](https://www.rfc-editor.org/rfc/rfc8693) — Microservice Delegation & Audience Narrowing)

Suppose upstream **Service A** receives Alice's access token (`aud: https://service-a.internal`) and needs to call downstream **Service B** (`aud: https://service-b.internal`).

Forwarding Service A's token blindly to Service B violates audience isolation — Service B should reject a token whose `aud` doesn't name Service B, and you don't want Service B holding Service A's broader scopes either.

With **Token Exchange**, Service A sends `POST /token` with `grant_type=urn:ietf:params:oauth:grant-type:token-exchange`, `subject_token`, and target `audience=https://service-b.internal`. The AS issues a narrowly scoped downstream token capturing either **delegation** (with an `act` actor claim recording *"Service A acting on behalf of Alice"*) or **impersonation**.

<figure class="oa21-step-fig">
  <div class="mfig-scroll"><svg class="mfig-svg" width="820" height="220" viewBox="0 0 820 220" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Token Exchange flow from Service A through Auth Server to Service B"><rect x="1" y="1" width="818" height="218" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.8"/><text x="22" y="22.5" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">EXTENSION // TOKEN EXCHANGE (RFC 8693 · DELEGATION)</text><rect x="544" y="8" width="254" height="21" fill="#1C1C1A"/><text x="671" y="22" text-anchor="middle" font-size="9" font-weight="700" letter-spacing="0.06em" fill="#F0EFEB" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">BACK-CHANNEL · AUDIENCE NARROWING</text><line x1="20" y1="36" x2="800" y2="36" stroke="#DEDDD6" stroke-width="0.7"/><rect x="20" y="52" width="152" height="110" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="0.9"/><text x="96" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#B3B0A4" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">UPSTREAM API</text><text x="96" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">Service A</text><text x="96" y="131" text-anchor="middle" font-size="9.2" fill="#C9C7BD" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">aud: service-a</text><text x="253" y="69" text-anchor="middle" font-size="9.4" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">1. POST /token (exchange)</text><line x1="180" y1="82" x2="317" y2="82" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="317,77.5 326,82 317,86.5" fill="#1C1C1A"/><text x="253" y="97" text-anchor="middle" font-size="8.4" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">audience=service-b</text><text x="253" y="126" text-anchor="middle" font-size="9.4" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">2. Downstream Token</text><line x1="326" y1="139" x2="189" y2="139" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="189,134.5 180,139 189,143.5" fill="#1C1C1A"/><text x="253" y="154" text-anchor="middle" font-size="8.4" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">aud:service-b + act:{sub:A}</text><rect x="334" y="52" width="152" height="110" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.1"/><text x="410" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">AUTH SERVER</text><text x="410" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">Auth Server</text><text x="410" y="131" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">auth.example.com</text><text x="567" y="92" text-anchor="middle" font-size="9.6" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">3. Scoped Call to Service B</text><line x1="494" y1="107" x2="631" y2="107" stroke="#1C1C1A" stroke-width="1.8"/><polygon points="631,102.5 640,107 631,111.5" fill="#1C1C1A"/><text x="567" y="125" text-anchor="middle" font-size="8.6" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">Full audit chain preserved</text><rect x="648" y="52" width="152" height="110" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9"/><text x="724" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">DOWNSTREAM</text><text x="724" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">Service B</text><text x="724" y="131" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">aud: service-b</text><line x1="20" y1="178" x2="800" y2="178" stroke="#DEDDD6" stroke-width="0.7"/><text x="22" y="201" font-size="9.8" font-weight="600" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">BENEFIT // Never blindly forward Service A's token to Service B; exchange for narrowed aud &amp; scope.</text></svg></div>
  <figcaption><strong>TOKEN EXCHANGE (RFC 8693):</strong> Service A exchanges an incoming user token for a narrowly scoped, audience-locked downstream token preserving the <code>act</code> delegation chain.</figcaption>
</figure>

---

### 3.4 ✕ Implicit Grant (`response_type=token`) — Permanently Removed in OAuth 2.1

Invented in 2012 before browsers supported CORS cleanly, the Implicit Grant skipped both the authorization code and the Back-Channel — stuffing a **live `access_token` straight into the browser redirect URL `#fragment`**:

```http
HTTP/1.1 302 Found
Location: https://spa.example.com/cb#access_token=eyJhbGciOiJFUzI1NiJ9.LIVE_TOKEN...&token_type=Bearer
```

Four fatal flaws sealed its removal in OAuth 2.1 and RFC 9700 §2.1.2:
1. **Zero sender proof:** The Authorization Server could never verify who received the `#access_token`, enabling **Access Token Injection**.
2. **Everywhere-exposed live credentials:** Browser history, cloud-synced tabs, browser extensions, and any third-party script reading `window.location.hash` could harvest a working Bearer token in one line of JS.
3. **Open Redirector catastrophe:** Any open redirector on the client domain silently carried the `#fragment` across redirects straight onto `attacker.com`.
4. **No refresh tokens + broken silent iframes:** Implicit forbade refresh tokens, forcing SPAs into fragile hidden-iframe silent renewals that modern browsers now block via third-party cookie restrictions.

*(Note: Removing `response_type=token` in OAuth 2.1 does not alter OIDC's `response_type=id_token`, though even for OIDC, Authorization Code + PKCE is universally preferred today.)*

<figure class="oa21-step-fig">
  <div class="mfig-scroll"><svg class="mfig-svg" width="820" height="194" viewBox="0 0 820 194" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Removed Implicit Grant exposing access_token in URL fragment"><rect x="1" y="1" width="818" height="192" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.8"/><text x="22" y="22.5" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">REMOVED IN 2.1 // IMPLICIT GRANT (RESPONSE_TYPE=TOKEN)</text><rect x="544" y="8" width="254" height="21" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="1.4"/><text x="671" y="22" text-anchor="middle" font-size="9" font-weight="800" letter-spacing="0.06em" fill="#F0EFEB" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">REMOVED · LIVE TOKEN IN URL</text><line x1="20" y1="36" x2="800" y2="36" stroke="#DEDDD6" stroke-width="0.7"/><rect x="24" y="52" width="188" height="86" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9"/><text x="118" y="77" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">LEGACY SPA</text><text x="118" y="99" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">Browser SPA</text><text x="118" y="119" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">spa.example.com/cb</text><rect x="608" y="52" width="188" height="86" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.1"/><text x="702" y="77" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">AUTH SERVER</text><text x="702" y="99" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">Auth Server</text><text x="702" y="119" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">auth.example.com</text><text x="410" y="75" text-anchor="middle" font-size="11" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">✕ 302 Redirect Dumps Live Bearer Token Straight Into #fragment!</text><line x1="598" y1="94" x2="231" y2="94" stroke="#1C1C1A" stroke-width="1.4" stroke-dasharray="5 2"/><polygon points="231,89.5 222,94 231,98.5" fill="#1C1C1A"/><rect x="220" y="109" width="380" height="24" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="0.7"/><text x="410" y="124.5" text-anchor="middle" font-size="8.6" font-weight="600" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">https://spa.example.com/cb#access_token=eyJ... (NO Back-Channel!)</text><line x1="20" y1="154" x2="800" y2="154" stroke="#DEDDD6" stroke-width="0.7"/><text x="22" y="176" font-size="9.8" font-weight="600" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">WHY REMOVED // Exposed in history, extensions &amp; open redirectors; zero sender check; broken iframes.</text></svg></div>
  <figcaption><strong>REMOVED — IMPLICIT GRANT:</strong> Dropping a live Bearer token directly into the Front-Channel URL <code>#fragment</code> exposed credentials to history, extensions, scripts, and open redirectors.</figcaption>
</figure>

---

### 3.5 ✕ Resource Owner Password Credentials (`grant_type=password` / ROPC) — Permanently Removed in OAuth 2.1

ROPC asked the user to type their raw username and master password directly into the Client app's form, which the Client then `POST`ed to `/token`.

Why OAuth 2.1 permanently erased it:
1. **Destroys delegated authorization:** Every client app now handles, sees, and can accidentally log or leak the user's primary password.
2. **Incompatible with modern authentication:** Completely breaks MFA, Passkeys (WebAuthn), hardware security keys, magic links, and enterprise SAML/OIDC federation.
3. **Phishing training hazard:** Conditions users to paste their master credentials into arbitrary third-party forms.

<figure class="oa21-step-fig">
  <div class="mfig-scroll"><svg class="mfig-svg" width="820" height="220" viewBox="0 0 820 220" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Removed ROPC Password Grant exposing raw user credentials to Client"><rect x="1" y="1" width="818" height="218" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.8"/><text x="22" y="22.5" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">REMOVED IN 2.1 // ROPC PASSWORD GRANT (GRANT_TYPE=PASSWORD)</text><rect x="544" y="8" width="254" height="21" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="1.4"/><text x="671" y="22" text-anchor="middle" font-size="9" font-weight="800" letter-spacing="0.06em" fill="#F0EFEB" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">REMOVED · RAW PASSWORD SHARED</text><line x1="20" y1="36" x2="800" y2="36" stroke="#DEDDD6" stroke-width="0.7"/><rect x="20" y="52" width="152" height="110" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9"/><text x="96" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">USER-AGENT</text><text x="96" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">User / Browser</text><text x="96" y="131" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">Resource Owner</text><text x="253" y="92" text-anchor="middle" font-size="9.6" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">✕ Raw Password!</text><line x1="180" y1="107" x2="317" y2="107" stroke="#1C1C1A" stroke-width="1.4" stroke-dasharray="5 2"/><polygon points="317,102.5 326,107 317,111.5" fill="#1C1C1A"/><text x="253" y="125" text-anchor="middle" font-size="8.6" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">Client sees credentials</text><rect x="334" y="52" width="152" height="110" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="0.9"/><text x="410" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#B3B0A4" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">CLIENT APP</text><text x="410" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">Client App</text><text x="410" y="131" text-anchor="middle" font-size="9.2" fill="#C9C7BD" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">app.example.com</text><text x="567" y="92" text-anchor="middle" font-size="9.6" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">✕ POST /token</text><line x1="494" y1="107" x2="631" y2="107" stroke="#1C1C1A" stroke-width="1.4" stroke-dasharray="5 2"/><polygon points="631,102.5 640,107 631,111.5" fill="#1C1C1A"/><text x="567" y="125" text-anchor="middle" font-size="8.6" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">grant_type=password</text><rect x="648" y="52" width="152" height="110" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.1"/><text x="724" y="89" text-anchor="middle" font-size="8.8" font-weight="700" letter-spacing="0.07em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">AUTH SERVER</text><text x="724" y="111" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">Auth Server</text><text x="724" y="131" text-anchor="middle" font-size="9.2" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">auth.example.com</text><line x1="20" y1="178" x2="800" y2="178" stroke="#DEDDD6" stroke-width="0.7"/><text x="22" y="201" font-size="9.8" font-weight="600" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">WHY REMOVED // Destroys delegated auth, breaks Passkeys/MFA/SSO, and trains users to fall for phishing.</text></svg></div>
  <figcaption><strong>REMOVED — ROPC PASSWORD GRANT:</strong> Handing raw user credentials to the Client defeats OAuth’s core security boundary and breaks MFA/Passkeys.</figcaption>
</figure>

---

## 4. Complete OAuth 2.0 → OAuth 2.1 Consolidation & Security Diff

Edited by Dick Hardt, Aaron Parecki, and Torsten Lodderstedt inside the IETF OAuth Working Group, **OAuth 2.1 (`draft-ietf-oauth-v2-1-17`, October 31, 2026)** is in its final pre-IESG standardization stage. Rather than breaking the world with an incompatible OAuth 3.0, it folds **six foundational RFCs** (RFC 6749, RFC 6750, RFC 7636, RFC 8252, RFC 9700, and RFC 10017) into one clean, secure default.

<figure class="mfig-fig">
  <figcaption>
    <div class="mfig-tag">SPECIFICATION CONSOLIDATION // 2012 → 2026</div>
    <div class="mfig-fig-title">How OAuth 2.1 Distills 14 Years of OAuth 2.0 Security RFCs Into One Baseline</div>
    <p class="mfig-fig-sub">Six mandatory hardening rules filter the fragmented 2012–2026 RFC landscape into three core grants while permanently excising Implicit and ROPC.</p>
  </figcaption>
  <div class="mfig-scroll">
    <svg class="mfig-svg" width="760" height="420" viewBox="0 0 760 420" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="OAuth 2.0 to OAuth 2.1 specification consolidation and grant evolution map">
  <rect x="1" y="1" width="758" height="418" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.7"/>
  <text x="20" y="25" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">SPECIFICATION CONSOLIDATION // OAUTH 2.0 (2012) + 6 RFCS → OAUTH 2.1 (DRAFT-IETF-OAUTH-V2-1-17)</text>
  <line x1="20" y1="36" x2="740" y2="36" stroke="#DEDDD6" stroke-width="0.7"/>
  <text x="20" y="60" font-size="10" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">OAUTH 2.0 ECOSYSTEM (2012–2026)</text>
  <text x="318" y="60" font-size="10" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">OAUTH 2.1 HARDENING</text>
  <text x="530" y="60" font-size="10" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">OAUTH 2.1 RESULT</text>
  <rect x="20" y="76" width="268" height="44" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.8"/>
  <text x="30" y="93" font-size="10" font-weight="800" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">RFC 6749 (2012)</text>
  <text x="30" y="110" font-size="9.2" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">Core 4 Grants (Auth Code, Implicit, ROPC, M2M)</text>
  <rect x="20" y="130" width="268" height="44" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.8"/>
  <text x="30" y="147" font-size="10" font-weight="800" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">RFC 6750 (2012)</text>
  <text x="30" y="164" font-size="9.2" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">Bearer Token Usage (incl. query ?access_token)</text>
  <rect x="20" y="184" width="268" height="44" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.8"/>
  <text x="30" y="201" font-size="10" font-weight="800" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">RFC 7636 (2015)</text>
  <text x="30" y="218" font-size="9.2" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">PKCE Extension (S256 &amp; plain)</text>
  <rect x="20" y="238" width="268" height="44" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.8"/>
  <text x="30" y="255" font-size="10" font-weight="800" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">RFC 8252 (2017)</text>
  <text x="30" y="272" font-size="9.2" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">OAuth 2.0 for Native Apps (System Browser)</text>
  <rect x="20" y="292" width="268" height="44" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="0.8"/>
  <text x="30" y="309" font-size="10" font-weight="800" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">RFC 9700 (2025)</text>
  <text x="30" y="326" font-size="9.2" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">OAuth 2.0 Security BCP (BCP 240)</text>
  <rect x="20" y="346" width="268" height="44" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="0.8"/>
  <text x="30" y="363" font-size="10" font-weight="800" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">RFC 10017 (2026)</text>
  <text x="30" y="380" font-size="9.2" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">Browser-Based Apps (BCP 212 · BFF First)</text>
  <line x1="288" y1="234" x2="310" y2="234" stroke="#1C1C1A" stroke-width="1.3"/>
  <polygon points="310,230 318,234 310,238" fill="#1C1C1A"/>
  <rect x="318" y="84" width="182" height="38" fill="#1C1C1A"/>
  <text x="328" y="107" font-size="9.5" font-weight="700" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">1 · PKCE (S256) Mandatory</text>
  <rect x="318" y="135" width="182" height="38" fill="#1C1C1A"/>
  <text x="328" y="158" font-size="9.5" font-weight="700" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">2 · Exact redirect_uri Match</text>
  <rect x="318" y="186" width="182" height="38" fill="#1C1C1A"/>
  <text x="328" y="209" font-size="9.5" font-weight="700" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">3 · No Query Bearer Tokens</text>
  <rect x="318" y="237" width="182" height="38" fill="#1C1C1A"/>
  <text x="328" y="260" font-size="9.5" font-weight="700" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">4 · Public RT Rotated / Bound</text>
  <rect x="318" y="288" width="182" height="38" fill="#1C1C1A"/>
  <text x="328" y="311" font-size="9.5" font-weight="700" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">5 · PKCE 'plain' Removed</text>
  <rect x="318" y="339" width="182" height="38" fill="#1C1C1A"/>
  <text x="328" y="362" font-size="9.5" font-weight="700" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">6 · No redirect_uri in /token</text>
  <line x1="500" y1="168" x2="522" y2="168" stroke="#1C1C1A" stroke-width="1.3"/>
  <polygon points="522,164 530,168 522,172" fill="#1C1C1A"/>
  <line x1="500" y1="336" x2="522" y2="336" stroke="#8F8E88" stroke-width="1.2" stroke-dasharray="4 3"/>
  <polygon points="522,332 530,336 522,340" fill="#8F8E88"/>
  <rect x="530" y="76" width="210" height="190" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.1"/>
  <text x="542" y="94" font-size="8.8" font-weight="800" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">KEPT &amp; UPGRADED GRANTS</text>
  <line x1="542" y1="101" x2="728" y2="101" stroke="#C6C5BF" stroke-width="0.7"/>
  <text x="542" y="120" font-size="10" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">• Auth Code + PKCE (S256)</text>
  <text x="542" y="151" font-size="10" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">• Client Credentials (M2M)</text>
  <text x="542" y="182" font-size="10" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">• Refresh Token (Hardened)</text>
  <text x="542" y="213" font-size="10" font-weight="500" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">• + Ext: Device (RFC 8628)</text>
  <text x="542" y="244" font-size="10" font-weight="500" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">• + Ext: Token Exch. (8693)</text>
  <rect x="530" y="284" width="210" height="106" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1.0" stroke-dasharray="5 3"/>
  <text x="542" y="302" font-size="8.8" font-weight="800" letter-spacing="0.06em" fill="#1C1C1A" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">PERMANENTLY REMOVED</text>
  <line x1="542" y1="308" x2="728" y2="308" stroke="#C6C5BF" stroke-width="0.7"/>
  <text x="542" y="326" font-size="9.4" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">✕ Implicit (response_type=token)</text>
  <text x="542" y="356" font-size="9.4" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">✕ ROPC (grant_type=password)</text>
</svg>
  </div>
</figure>

| Dimension | OAuth 2.0 (`RFC 6749` / `RFC 6750`, 2012) | OAuth 2.1 (`draft-ietf-oauth-v2-1-17`, Oct 2026) | Normative Source |
| :--- | :--- | :--- | :--- |
| **PKCE (`code_challenge`)** | Optional extension (added in 2015); allowed weak `plain` method | **REQUIRED (`S256` only)** for all Auth Code clients; **`plain` method removed**\* | RFC 7636 · RFC 9700 · OAuth 2.1 §4.1 |
| **Redirect URI Matching** | Allowed prefix / wildcard matching; optional query params | **Strict exact byte-for-byte string matching** (only RFC 8252 native loopback port varies) | RFC 9700 §4.1.3 · RFC 8252 |
| **Implicit Grant (`response_type=token`)** | Core grant type | **Permanently removed** | RFC 9700 §2.1.2 · OAuth 2.1 §10.1 |
| **ROPC (`grant_type=password`)** | Core grant type | **Permanently removed** | RFC 9700 §2.4 · OAuth 2.1 |
| **Bearer Token in URL Query** | Permitted (`?access_token=...` via RFC 6750 §2.3) | **Strictly forbidden** — `Authorization` header only | RFC 9700 §4.3.2 |
| **Public-Client Refresh Tokens** | Static reusable long-lived refresh tokens common | **MUST be sender-constrained (DPoP/mTLS) OR one-time-use rotated** with reuse detection | RFC 9700 §4.14.2 |
| **Browser Refresh Token Lifetimes** | Unspecified | **Additional absolute max lifetime + idle timeout constraints** | RFC 10017 §6.3.2.3 |
| **`redirect_uri` in `POST /token`** | Required if sent in `/authorize` | **Removed from `/token` request** (PKCE binds code; dual-mode AS supports 2.0 clients) | OAuth 2.1 §10.2 |
| **Client Credentials in Body** | Optional for AS to support | **Authorization Servers MUST support** client credentials in request body | OAuth 2.1 §2.4 |
| **Mix-Up Protection (`iss`)** | Not in RFC 6749 | **RFC 9207 `iss` parameter** integrated for authorization responses | RFC 9207 · RFC 9700 |
| **Access Token Character Set** | Conflicting ABNF between RFC 6749 & RFC 6750 | Harmonized to stricter HTTP **`token68`** character set (`draft-17`) | `draft-ietf-oauth-v2-1-17` |

<div class="oa21-callout">
  <span class="oa21-callout-kicker">SPEC PRECISION // THE EXACT NARROW PKCE EXCEPTION IN DRAFT-IETF-OAUTH-V2-1</span>
  <p><strong>*</strong>OAuth 2.1 requires PKCE for <em>all</em> clients — including confidential web backends — unless <strong>BOTH</strong> conditions hold simultaneously: (1) the client is a <strong>confidential client</strong>, AND (2) the Authorization Server has <strong>reasonable assurance</strong> in that specific deployment and request that the client properly validates the OpenID Connect <strong><code>nonce</code></strong> mechanism. Even then, the draft explicitly <strong>still RECOMMENDS PKCE</strong>, because OIDC <code>nonce</code> catches code injection only <em>after</em> the code was redeemed, whereas PKCE lets the Authorization Server block the exploit <em>preemptively</em> at <code>/token</code> before minting any tokens.</p>
</div>

---

## 5. Six Real-World OAuth Attacks vs. OAuth 2.1 Defenses

To make every parameter you just learned unforgettable, here are the **six most infamous real-world OAuth exploits**, laid out openly side by side so you can compare exactly how bare OAuth 2.0 fails against the exact wire-level assertion OAuth 2.1 mandates.

<div class="oa21-attack-block">
  <div class="oa21-attack-head">
    <h3 class="oa21-attack-title">Attack 01 · Authorization Code Interception</h3>
    <span class="oa21-attack-step">VULNERABLE HOP: STEP 4 → STEP 6</span>
  </div>
  <div class="oa21-threat-grid">
    <div class="oa21-threat-card">
      <span class="oa21-threat-kicker">BARE OAUTH 2.0 (RFC 6749) — HOW IT BREAKS</span>
      <h4>Malicious App Steals <code>code</code> &amp; Redeems It Directly</h4>
      <p>On mobile OSes, a malicious app can register the same custom URI scheme (<code>myapp://cb</code>) as a public native client. When the AS redirects back with <code>?code=Splx...</code>, the attacker grabs <code>code</code> and POSTs it to <code>/token</code> — with no <code>client_secret</code> and no PKCE, the AS blindly issues an access token.</p>
    </div>
    <div class="oa21-threat-card oa21-threat-card--ink">
      <span class="oa21-threat-kicker">OAUTH 2.1 (DRAFT-17) + RFC 9700 — MANDATED DEFENSE</span>
      <h4>Mandatory PKCE (<code>S256</code>) Cryptographically Locks <code>code</code></h4>
      <p>OAuth 2.1 mandates <code>code_challenge = BASE64URL(SHA256(code_verifier))</code> at <code>/authorize</code> (removing <code>plain</code>) and requires the raw <code>code_verifier</code> at <code>/token</code>. The attacker who stole <code>?code=</code> never possessed <code>code_verifier</code>, so <code>/token</code> rejects with <code>400 invalid_grant</code>.</p>
    </div>
  </div>
  <div class="oa21-assert-bar">ASSERTION: timingSafeEqual(BASE64URL(SHA256(ASCII(req.code_verifier))), stored.code_challenge) === true</div>
</div>

<div class="oa21-attack-block">
  <div class="oa21-attack-head">
    <h3 class="oa21-attack-title">Attack 02 · Login CSRF / Account-Linking Hijack</h3>
    <span class="oa21-attack-step">VULNERABLE HOP: STEP 4 → STEP 5</span>
  </div>
  <div class="oa21-threat-grid">
    <div class="oa21-threat-card">
      <span class="oa21-threat-kicker">BARE OAUTH 2.0 (RFC 6749) — HOW IT BREAKS</span>
      <h4>Attacker Injects Their Own Authorization Code Into Victim's Session</h4>
      <p>An attacker starts an OAuth flow on their own account, pauses right before visiting <code>/cb?code=ATTACKER_CODE</code>, and tricks a victim's browser into loading that callback URL. Without session binding, the Client links the attacker's account to the victim's session so victim data flows to the attacker.</p>
    </div>
    <div class="oa21-threat-card oa21-threat-card--ink">
      <span class="oa21-threat-kicker">OAUTH 2.1 (DRAFT-17) + RFC 9700 — MANDATED DEFENSE</span>
      <h4>Session-Bound PKCE + Per-Transaction <code>state</code> Verification</h4>
      <p>The Client stores unpredictable <code>state</code> and <code>code_verifier</code> inside the victim's <code>HttpOnly; SameSite</code> session before redirecting. When the attacker injects <code>ATTACKER_CODE</code>, the victim's session holds neither the matching <code>state</code> nor the attacker's <code>code_verifier</code> — failing at both Client and AS.</p>
    </div>
  </div>
  <div class="oa21-assert-bar">ASSERTION: timingSafeEqual(req.query.state, session.oauth_state) &amp;&amp; PKCE_bound_to_user_agent_session</div>
</div>

<div class="oa21-attack-block">
  <div class="oa21-attack-head">
    <h3 class="oa21-attack-title">Attack 03 · Multi-IdP Authorization Server Mix-Up</h3>
    <span class="oa21-attack-step">VULNERABLE HOP: STEP 4 → STEP 5</span>
  </div>
  <div class="oa21-threat-grid">
    <div class="oa21-threat-card">
      <span class="oa21-threat-kicker">BARE OAUTH 2.0 (RFC 6749) — HOW IT BREAKS</span>
      <h4>Client Forwards Honest IdP's Code to a Compromised IdP</h4>
      <p>When a Client integrates multiple IdPs sharing one <code>redirect_uri</code>, a compromised IdP-Evil silently redirects the user to honest IdP-Good during login. When IdP-Good returns <code>?code=GOOD_CODE</code>, the Client still believes it is talking to IdP-Evil and POSTs both <code>GOOD_CODE</code> and <code>code_verifier</code> straight to IdP-Evil's <code>/token</code>!</p>
    </div>
    <div class="oa21-threat-card oa21-threat-card--ink">
      <span class="oa21-threat-kicker">OAUTH 2.1 (DRAFT-17) + RFC 9207 — MANDATED DEFENSE</span>
      <h4>Verify Callback <code>iss</code> Parameter (or Distinct <code>redirect_uri</code> per AS)</h4>
      <p>RFC 9207 &amp; OAuth 2.1 include <code>iss=https://honest-idp.example</code> right in the authorization response. Before calling <code>/token</code>, the Client checks <code>req.query.iss === session.expected_issuer</code>. Seeing <code>honest-idp !== evil-idp</code>, it aborts immediately before leaking anything.</p>
    </div>
  </div>
  <div class="oa21-assert-bar">ASSERTION: req.query.iss === session.expected_as_issuer // RFC 9207 (or distinct redirect_uri per AS)</div>
</div>

<div class="oa21-attack-block">
  <div class="oa21-attack-head">
    <h3 class="oa21-attack-title">Attack 04 · Wildcard <code>redirect_uri</code> &amp; Open Redirector Theft</h3>
    <span class="oa21-attack-step">VULNERABLE HOP: STEP 2 → STEP 4</span>
  </div>
  <div class="oa21-threat-grid">
    <div class="oa21-threat-card">
      <span class="oa21-threat-kicker">BARE OAUTH 2.0 (RFC 6749) — HOW IT BREAKS</span>
      <h4>Prefix Matching + Path Traversal Leaks Codes to <code>evil.com</code></h4>
      <p>RFC 6749 permitted prefix or wildcard matching (<code>https://app.example.com/*</code>). Attackers pointed <code>redirect_uri</code> at an open redirector or path traversal (<code>/cb/../go?next=https://evil.com</code>), bouncing <code>?code=</code> (or legacy <code>#access_token=</code>) straight onto attacker servers via redirect chain or <code>Referer</code>.</p>
    </div>
    <div class="oa21-threat-card oa21-threat-card--ink">
      <span class="oa21-threat-kicker">OAUTH 2.1 (DRAFT-17) + RFC 9700 — MANDATED DEFENSE</span>
      <h4>Strict Byte-for-Byte Exact String Matching (Zero Wildcards)</h4>
      <p>OAuth 2.1 &amp; RFC 9700 §4.1.3 mandate exact string comparison of <code>redirect_uri</code> (with only RFC 8252 localhost loopback port variance for native apps). Any extra path segment, query parameter, or subdomain mismatch is rejected directly on the AS without redirecting.</p>
    </div>
  </div>
  <div class="oa21-assert-bar">ASSERTION: registered_redirect_uris.includes(req.query.redirect_uri) // exact byte-for-byte match</div>
</div>

<div class="oa21-attack-block">
  <div class="oa21-attack-head">
    <h3 class="oa21-attack-title">Attack 05 · Stolen Long-Lived Refresh Token Replay</h3>
    <span class="oa21-attack-step">VULNERABLE HOP: STEP 9 (REFRESH LIFECYCLE)</span>
  </div>
  <div class="oa21-threat-grid">
    <div class="oa21-threat-card">
      <span class="oa21-threat-kicker">BARE OAUTH 2.0 (RFC 6749) — HOW IT BREAKS</span>
      <h4>Static Reusable Refresh Token Grants Silent Month-Long Access</h4>
      <p>Classic OAuth 2.0 frequently issued reusable 30-to-90-day refresh tokens to public SPAs and mobile apps. If XSS or a backup leak copied the token once, the attacker silently minted fresh access tokens for months with zero alerts.</p>
    </div>
    <div class="oa21-threat-card oa21-threat-card--ink">
      <span class="oa21-threat-kicker">OAUTH 2.1 (DRAFT-17) + RFC 10017 — MANDATED DEFENSE</span>
      <h4>Sender-Constrained (DPoP/mTLS) OR One-Time Rotation + Family Kill</h4>
      <p>OAuth 2.1 requires public-client refresh tokens to be either key-bound (DPoP RFC 9449 / mTLS RFC 8705) OR one-time-use rotated so any replay of a spent token revokes the entire token family immediately. RFC 10017 adds mandatory absolute and idle browser lifetime caps.</p>
    </div>
  </div>
  <div class="oa21-assert-bar">ASSERTION: rt.bound_to_sender_key (DPoP/mTLS) || (rt.one_time_use &amp;&amp; onReuse(revokeFamily(rt.family_id)))</div>
</div>

<div class="oa21-attack-block">
  <div class="oa21-attack-head">
    <h3 class="oa21-attack-title">Attack 06 · Query-String Bearer Token Leakage</h3>
    <span class="oa21-attack-step">VULNERABLE HOP: STEP 8 (RESOURCE API CALL)</span>
  </div>
  <div class="oa21-threat-grid">
    <div class="oa21-threat-card">
      <span class="oa21-threat-kicker">BARE OAUTH 2.0 (RFC 6750 §2.3) — HOW IT BREAKS</span>
      <h4><code>?access_token=</code> Leaks Live Tokens Into Logs, Proxies &amp; Referers</h4>
      <p>RFC 6750 §2.3 originally allowed passing Bearer tokens in URI query parameters (<code>GET /api/me?access_token=eyJ...</code>). Every reverse proxy, CDN log, APM trace, browser history entry, and outbound <code>Referer</code> header recorded live tokens in plaintext.</p>
    </div>
    <div class="oa21-threat-card oa21-threat-card--ink">
      <span class="oa21-threat-kicker">OAUTH 2.1 (DRAFT-17) + RFC 10017 — MANDATED DEFENSE</span>
      <h4>Query-String Tokens Strictly Banned — <code>Authorization</code> Header + BFF</h4>
      <p>OAuth 2.1 &amp; RFC 9700 §4.3.2 completely prohibit sending access tokens in URL query parameters. Tokens must travel exclusively in the <code>Authorization: Bearer</code> or <code>Authorization: DPoP</code> header — and high-value web apps keep tokens off the browser entirely via BFF.</p>
    </div>
  </div>
  <div class="oa21-assert-bar">ASSERTION: rejectIf(req.query.access_token !== undefined); requireHeader("Authorization", /^(Bearer|DPoP) /)</div>
</div>

---

## 6. Choosing Your Client Architecture in 2026 (`RFC 10017`) & Production Checklist

In August 2026, the IETF finalized **[RFC 10017 (BCP 212): OAuth 2.0 for Browser-Based Applications](https://www.rfc-editor.org/rfc/rfc10017)**. Its central verdict is refreshingly blunt: **if malicious JavaScript executes in your browser tab (via XSS or a poisoned npm dependency), no browser storage mechanism — `localStorage`, `sessionStorage`, IndexedDB, or JS memory — can protect an OAuth token.**

For high-value web applications, RFC 10017 therefore recommends the **Backend-For-Frontend (BFF)** architecture: your lightweight backend acts as a confidential client, performs the entire OAuth 2.1 exchange, stores tokens strictly server-side, and gives the browser only an `HttpOnly; Secure; SameSite` session cookie.

<figure class="fig">
  <img src="/images/oauth-2-1/fig-client-architecture.avif" alt="Architecture decision matrix comparing Web App / BFF, Browser-Only SPA, Mobile/Desktop Native App, M2M Service, and Smart TV / IoT CLI across client type, mandated OAuth 2.1 grant, token storage, and primary RFCs" width="1200" height="650" loading="lazy" />
  <figcaption><strong>CLIENT ARCHITECTURE DECISION MATRIX:</strong> Choosing your OAuth 2.1 client type, grant flow, and token storage strategy based on RFC 10017 (Aug 2026), RFC 8252, RFC 8628, and RFC 9700.</figcaption>
</figure>

### Print-Ready 10-Point Production Implementation Checklist

Before shipping any OAuth 2.0 or OAuth 2.1 integration to production, audit these ten non-negotiables:

1. **Use Authorization Code + PKCE (`S256`)** for every user-interactive app — web, SPA, and native alike. Never use Implicit (`response_type=token`) or ROPC (`grant_type=password`).
2. **Generate 256-bit random `code_verifier` and `state`** per transaction; bind both to the user's browser session and wipe them on first use or error.
3. **Register exact `redirect_uri` values** — zero wildcards, zero open redirectors on your callback host.
4. **Verify `iss` ([RFC 9207](https://www.rfc-editor.org/rfc/rfc9207))** on callback (especially when integrating multiple Identity Providers).
5. **Prefer BFF ([RFC 10017](https://www.rfc-editor.org/rfc/rfc10017))** for sensitive web SPAs so raw OAuth tokens never enter browser JavaScript.
6. **Never place access tokens in URL query strings** — transmit strictly via `Authorization: Bearer` or `Authorization: DPoP`.
7. **Keep JWT access tokens short-lived (5–15 minutes)** and enforce all 6 Resource Server checks (`sig` with pinned `alg`, `typ`, `iss`, `aud`, `exp`/`nbf`, `scope`).
8. **Enforce Refresh Token Rotation + Family Revocation** (or DPoP/mTLS sender-constraining) for every public client.
9. **Use `private_key_jwt` or `mTLS`** for confidential backend services instead of static shared `client_secret` strings.
10. **Never confuse OAuth with Login** — when you need to authenticate a human user's identity, layer **OpenID Connect (OIDC)** on top and validate the signed `id_token` (`iss`, `aud`, `exp`, `nonce`).

---

## Closing Takeaway

Once you separate the **observable Front-Channel** (browser `302` redirects) from the **private Back-Channel** (direct TLS `POST` requests) and picture **PKCE (`S256`)** as a one-way SHA-256 padlock tying those two worlds together, every single piece of OAuth clicks into place.

Not one parameter — `state`, `code_challenge`, `iss`, `code_verifier`, `aud`, `cnf.jkt`, or rotated `refresh_token` — is arbitrary ceremony. Every single one exists to slam shut a real, historically exploited security hole. Keep these ten micro-steps in mind, and you can design, debug, and security-review any modern OAuth 2.1 or OpenID Connect architecture with calm confidence.

<p class="mfig-source-note"><span class="mfig-source-label">VERIFIED CANONICAL REFERENCES</span> <a href="https://oauth.net/2/">OAuth 2.0 Official Portal (oauth.net/2/)</a> · <a href="https://oauth.net/2.1/">OAuth 2.1 Overview (oauth.net/2.1/)</a> · <a href="https://github.com/oauth-wg/oauth-v2-1">IETF WG Draft: draft-ietf-oauth-v2-1-17 (Oct 31, 2026)</a> · <a href="https://www.rfc-editor.org/rfc/rfc6749">RFC 6749 (OAuth 2.0)</a> · <a href="https://www.rfc-editor.org/rfc/rfc6750">RFC 6750 (Bearer Tokens)</a> · <a href="https://www.rfc-editor.org/rfc/rfc7636">RFC 7636 (PKCE)</a> · <a href="https://www.rfc-editor.org/rfc/rfc7662">RFC 7662 (Token Introspection)</a> · <a href="https://www.rfc-editor.org/rfc/rfc8252">RFC 8252 (Native Apps)</a> · <a href="https://www.rfc-editor.org/rfc/rfc8414">RFC 8414 (AS Metadata)</a> · <a href="https://www.rfc-editor.org/rfc/rfc8628">RFC 8628 (Device Grant)</a> · <a href="https://www.rfc-editor.org/rfc/rfc8693">RFC 8693 (Token Exchange)</a> · <a href="https://www.rfc-editor.org/rfc/rfc8705">RFC 8705 (mTLS)</a> · <a href="https://www.rfc-editor.org/rfc/rfc9068">RFC 9068 (JWT Access Tokens)</a> · <a href="https://www.rfc-editor.org/rfc/rfc9126">RFC 9126 (PAR)</a> · <a href="https://www.rfc-editor.org/rfc/rfc9207">RFC 9207 (AS Issuer ID)</a> · <a href="https://www.rfc-editor.org/rfc/rfc9449">RFC 9449 (DPoP)</a> · <a href="https://www.rfc-editor.org/rfc/rfc9700">RFC 9700 (Security BCP / BCP 240)</a> · <a href="https://www.rfc-editor.org/rfc/rfc10017">RFC 10017 (Browser-Based Apps / BCP 212)</a> · <a href="https://openid.net/specs/openid-connect-core-1_0.html">OpenID Connect Core 1.0</a></p>

<script defer src="/js/oauth-2-1-demo.js"></script>
