---
title: "OAuth 2.0 & OAuth 2.1 Explained Down to Every Micro-Step: From HTTP 302 and SHA-256 to PKCE, DPoP, and Refresh Rotation"
description: "A zero-to-mastery field manual for developers who know basic HTTP and hashing: trace every single redirect, header, cryptographic check, and token exchange across OAuth 2.0 and OAuth 2.1 (draft-ietf-oauth-v2-1-17) with two interactive HTML/CSS/JS labs."
pubDate: 2026-11-30
category: "Security"
tags: ["OAuth 2.0", "OAuth 2.1", "PKCE", "Security", "HTTP", "Cryptography"]
featured: false
author: "Alex.Hsiao"
readTime: "18 min read"
cardImage: "./cover.webp"
cardImageAlt: "Dark monochrome editorial telemetry card titled OAuth 2.0 & OAuth 2.1 showing the 4-actor protocol diagram contrasting Front-Channel HTTP 302 redirects against Back-Channel direct TLS token exchanges with PKCE S256, RFC 9700, and RFC 10017"
---

# OAuth 2.0 & OAuth 2.1 Explained Down to Every Micro-Step: From HTTP 302 and SHA-256 to PKCE, DPoP, and Refresh Rotation

If you already understand basic HTTP (`GET`/`POST`, `302 Found` + `Location`, `Authorization` headers, and Cookies) and basic cryptography (SHA-256 hashing, HMAC / RSA / ECDSA digital signatures, and Base64URL), you already own **100% of the building blocks** needed to master OAuth 2.0 and OAuth 2.1. OAuth is not black magic — it is a carefully choreographed sequence of browser redirects and direct TLS requests designed around one brutal constraint of the web: **the browser address bar is a public billboard, while server-to-server TLS is a locked room.**

Most tutorials fail beginners by either oversimplifying OAuth into three vague arrows (*"user logs in → gets token → calls API"*) or dumping 90-page RFC jargon without explaining **why** each individual parameter exists. In this guide, we will walk from first principles through **every single HTTP hop, byte-level hash calculation, verification assertion, grant type, and OAuth 2.0 → 2.1 security upgrade** — backed by two live interactive HTML/CSS/JS labs you can step through and break right inside this page.

<div class="oa21-tldr">
  <span class="oa21-tldr-kicker">30-SECOND TL;DR // WHAT OAUTH 2.1 REALLY IS</span>
  <h3 class="oa21-tldr-title">OAuth 2.1 Is Not a New Protocol — It Is OAuth 2.0 With 14 Years of Hard-Won Security Patches Baked In</h3>
  <p>Currently at <strong><code>draft-ietf-oauth-v2-1-17</code></strong> (published October 31, 2026, obsoleting RFC 6749 &amp; RFC 6750), OAuth 2.1 consolidates <strong>RFC 6749</strong>, <strong>RFC 6750</strong>, <strong>PKCE (RFC 7636)</strong>, <strong>Native Apps (RFC 8252)</strong>, <strong>Security BCP (RFC 9700, Jan 2025)</strong>, and <strong>Browser-Based Apps (RFC 10017, Aug 2026)</strong> into one clean baseline: mandatory <code>S256</code> PKCE (removing <code>plain</code>), exact-string <code>redirect_uri</code> matching, zero Bearer tokens in URL query strings, rotated or sender-constrained Refresh Tokens for public clients, and the permanent deletion of the insecure <strong>Implicit</strong> and <strong>ROPC (password)</strong> grants.</p>
</div>

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SPECIFICATIONS</span> <a href="https://oauth.net/2.1/">OAuth 2.1 Overview (oauth.net)</a> · <a href="https://github.com/oauth-wg/oauth-v2-1">IETF WG Source: draft-ietf-oauth-v2-1-17</a> · <a href="https://www.rfc-editor.org/rfc/rfc6749">RFC 6749 (OAuth 2.0)</a> · <a href="https://www.rfc-editor.org/rfc/rfc7636">RFC 7636 (PKCE)</a> · <a href="https://www.rfc-editor.org/rfc/rfc9700">RFC 9700 (Security BCP)</a> · <a href="https://www.rfc-editor.org/rfc/rfc10017">RFC 10017 (Browser-Based Apps)</a> · <a href="https://www.rfc-editor.org/rfc/rfc9449">RFC 9449 (DPoP)</a> · <a href="https://www.rfc-editor.org/rfc/rfc8628">RFC 8628 (Device Grant)</a></p>

Before reading the full breakdown, experiment with **Interactive Lab 01** below. Step through every single HTTP request and verification check across five real-world flows — then scroll to the bottom of the lab to run real **Web Crypto API (`SHA-256`)** PKCE math and simulate a stolen-code attack in your own browser.

<section class="oa21-lab" data-oa21-debugger data-lang="en" aria-labelledby="oa21-lab1-title">
  <div class="oa21-lab-head">
    <div>
      <span class="oa21-lab-kicker">LIVE INTERACTIVE LAB // 01 · MICRO-STEP PACKET DEBUGGER &amp; WEB CRYPTO PKCE</span>
      <h3 class="oa21-lab-title" id="oa21-lab1-title">Inspect Every HTTP Hop, Header, and SHA-256 Challenge in Real Time</h3>
      <p class="oa21-lab-sub">Switch between OAuth 2.1 core flows, extensions, and deprecated OAuth 2.0 traps — then test live Web Crypto <code>S256</code> verification below.</p>
    </div>
    <span class="oa21-lab-badge">INTERACTIVE · WEB CRYPTO API</span>
  </div>
  <span class="oa21-section-label">1. Select Protocol Flow</span>
  <div class="oa21-chip-row" role="group" aria-label="Select OAuth flow">
    <button type="button" class="oa21-chip" data-oa21-flow="pkce" aria-pressed="true">Auth Code + PKCE (2.1 · 10 Steps)</button>
    <button type="button" class="oa21-chip" data-oa21-flow="m2m" aria-pressed="false">Client Credentials (M2M)</button>
    <button type="button" class="oa21-chip" data-oa21-flow="device" aria-pressed="false">Device Grant (RFC 8628)</button>
    <button type="button" class="oa21-chip" data-oa21-flow="rotation" aria-pressed="false">Refresh Rotation + Theft Replay</button>
    <button type="button" class="oa21-chip" data-oa21-flow="implicit" aria-pressed="false">Legacy Implicit (Removed in 2.1)</button>
  </div>
  <div class="oa21-step-toolbar">
    <div class="oa21-step-nav">
      <button type="button" class="oa21-btn" data-oa21-prev>← Prev</button>
      <button type="button" class="oa21-btn oa21-btn--primary" data-oa21-next>Next Step →</button>
      <button type="button" class="oa21-btn" data-oa21-play>Auto-Play</button>
      <button type="button" class="oa21-btn" data-oa21-reset>Reset</button>
    </div>
    <span class="oa21-step-counter" data-oa21-counter>STEP 01 / 10</span>
  </div>
  <div class="oa21-timeline" data-oa21-timeline role="group" aria-label="Micro-step timeline"></div>
  <div class="oa21-stage">
    <div class="oa21-actors">
      <div class="oa21-actor" data-oa21-actor="ua"><span class="oa21-actor-code">USER / BROWSER</span><span class="oa21-actor-name">Resource Owner</span></div>
      <div class="oa21-actor" data-oa21-actor="client"><span class="oa21-actor-code">CLIENT APP</span><span class="oa21-actor-name">App / BFF</span></div>
      <div class="oa21-actor" data-oa21-actor="as"><span class="oa21-actor-code">AUTH SERVER</span><span class="oa21-actor-name">IdP / AS</span></div>
      <div class="oa21-actor" data-oa21-actor="rs"><span class="oa21-actor-code">RESOURCE API</span><span class="oa21-actor-name">Protected API</span></div>
    </div>
    <div class="oa21-hop-banner">
      <span class="oa21-hop-route" data-oa21-route>CLIENT APP ──▶ AUTH SERVER</span>
      <span class="oa21-channel-pill oa21-channel-pill--back" data-oa21-channel>BACK-CHANNEL · DIRECT TLS</span>
    </div>
  </div>
  <h4 class="oa21-step-headline" data-oa21-headline>—</h4>
  <p class="oa21-step-desc" data-oa21-desc>—</p>
  <div class="oa21-wire-grid">
    <div class="oa21-wire-card">
      <div class="oa21-wire-head"><span>HTTP REQUEST / WIRE PAYLOAD</span><span>OUTBOUND</span></div>
      <pre class="oa21-wire-pre" data-oa21-req>—</pre>
    </div>
    <div class="oa21-wire-card">
      <div class="oa21-wire-head"><span>RESPONSE / VERIFICATION</span><span>SERVER &amp; CLIENT CHECKS</span></div>
      <pre class="oa21-wire-pre" data-oa21-res>—</pre>
    </div>
  </div>
  <p class="oa21-security-note" data-oa21-sec>—</p>
  <div class="oa21-pkce-box">
    <div class="oa21-pkce-top">
      <h4 class="oa21-pkce-title">Live Web Crypto PKCE Playground (<code>crypto.subtle.digest('SHA-256')</code>)</h4>
      <div class="oa21-step-nav">
        <button type="button" class="oa21-btn" data-oa21-pkce-regen>Generate 32-Byte Random</button>
        <button type="button" class="oa21-btn oa21-btn--primary" data-oa21-pkce-tamper>Simulate Tampered Verifier</button>
      </div>
    </div>
    <div class="oa21-pkce-field">
      <div class="oa21-pkce-label-row">
        <span class="oa21-section-label"><code>code_verifier</code> (Secret kept on Client — sent ONLY at <code>POST /token</code>)</span>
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
        <span class="oa21-section-label">Stored <code>code_challenge</code> (Base64URL, no <code>=</code>)</span>
        <code class="oa21-pkce-out-val" data-oa21-pkce-chal>—</code>
      </div>
    </div>
    <div class="oa21-verify-bar" data-oa21-pkce-verify>—</div>
  </div>
  <div class="oa21-lab-foot">
    <span>LAB 01 · VERIFIED AGAINST RFC 7636 APPENDIX B &amp; DRAFT-IETF-OAUTH-V2-1-17</span>
    <span>ZERO SERVER CALLS · ALL SHA-256 RUNS LOCALLY IN YOUR BROWSER</span>
  </div>
</section>

---

## 1. Mental Model & Cast of Characters (0 → 1)

### The Hotel Valet Key Analogy: Authorization ≠ Authentication

Imagine you check into a hotel and hand the front desk your passport and credit card. That step — proving **who you are** — is **Authentication (AuthN)**. The front desk then hands you a plastic hotel keycard that opens **only Room 412** until **11:00 AM tomorrow** — it cannot open the hotel safe, cannot change your credit card, and does not even have your name printed on it. When you tap that keycard on Room 412's door lock, the door does not care who you are; it only checks whether the keycard carries a valid, unexpired permission for Room 412. That is **Authorization (AuthZ)**.

**OAuth 2.0 and OAuth 2.1 are strictly Delegated Authorization protocols — NOT login protocols by themselves.**

- **What OAuth answers:** *"May this third-party photo-printing app read Alice's photos for the next 15 minutes without Alice ever handing over her cloud password?"*
- **What OpenID Connect (OIDC) answers:** Built *directly on top of OAuth 2.0/2.1*, [OpenID Connect Core 1.0](https://openid.net/specs/openid-connect-core-1_0.html) adds the `openid` scope, a signed **`id_token` (JWT)** certifying **who** the user is (`sub`, `iss`, `aud`, `auth_time`, `nonce`), and a `/userinfo` endpoint. Never treat a raw OAuth `access_token` alone as proof of user login!

### The 4 Protocol Roles

Every OAuth flow in existence involves up to four distinct actors:

1. **Resource Owner (The User):** The human (and their browser/device) who owns the protected data (photos, calendar, bank account) and can grant permission.
2. **Client (The Application):** The third-party or first-party app requesting access to the user's data on their behalf (a web backend, a Single-Page App, a mobile app, or a Smart TV).
3. **Authorization Server (AS / IdP):** The trusted gatekeeper (e.g., Google, GitHub, Okta, Keycloak, Auth0) that authenticates the user, displays the consent screen, and mints tokens.
4. **Resource Server (RS / API):** The backend API hosting the protected data (`api.example.com/v1/photos`). It validates incoming tokens and enforces scopes — it never needs to interact with the user's password.

### Confidential vs. Public Clients (Simplified in OAuth 2.1!)

Before picking any OAuth flow, you must answer one question: **Can this client keep a secret hidden from the user and attackers?**

- **Confidential Client:** Runs on a trusted server you control (e.g., a Node.js, Go, Java, or Python backend, or a Backend-For-Frontend / BFF). It can safely store a `client_secret`, an asymmetric signing private key (`private_key_jwt`), or an mTLS client certificate.
- **Public Client:** Runs entirely on an untrusted device controlled by the end user — a **Browser-Only SPA** (anyone can open DevTools) or a **Mobile / Desktop App** (anyone can decompile the binary). A public client **cannot hold a secret**.

> **OAuth 2.1 clarification:** OAuth 2.1 simplifies these definitions strictly to whether the client holds registered authentication credentials with the Authorization Server (a "credentialed/confidential client" vs. a "public client" with none).

### The Single Most Important Concept: Front-Channel vs. Back-Channel

If you remember only **one** architectural distinction from this entire article, make it this one:

| Channel | Physical Transport | Who Can See It? | What Is Safe to Send Here? |
| :--- | :--- | :--- | :--- |
| **Front-Channel** | Browser `HTTP 302 Found` redirects (`Location: https://...`) | User-Agent, browser history, synced tabs, browser extensions, proxy logs, `Referer` headers, hijacked mobile custom URL schemes | Only **public parameters**, **one-way hashes** (`code_challenge`), and **short-lived, single-use authorization codes** (`code`) |
| **Back-Channel** | Direct Server-to-Server `HTTPS POST` (over TLS 1.2+/1.3) | Strictly the Client and Authorization Server (completely invisible to the browser and user!) | **High-value secrets**: `code_verifier`, client credentials (`private_key_jwt` / `client_secret`), `access_token`, and `refresh_token` |

**Why does Authorization Code + PKCE have *two* round trips instead of one?** Because the browser (Front-Channel) is required so the user can interactively log in and click "Allow" on the Authorization Server's domain — yet the browser is **untrusted** for transporting long-lived credentials. So OAuth splits the journey in half: use the **Front-Channel** only to ferry a disposable claim ticket (`code`), then trade that ticket for real tokens inside the locked room of the **Back-Channel**!

---

## 2. Micro-Step Anatomy of the Core Flow: Authorization Code + PKCE (Steps 0 → 9)

Let's zoom in with a packet-level microscope on **Authorization Code + PKCE** — the universal default flow for every user-facing web, SPA, and mobile application in OAuth 2.1.

<figure class="mfig-fig">
  <figcaption>
    <div class="mfig-tag">FIG 01 // FULL SEQUENCE ANATOMY</div>
    <div class="mfig-fig-title">Every Micro-Step of OAuth 2.1 Authorization Code + PKCE (Steps 0 → 9)</div>
    <p class="mfig-fig-sub">Dashed lines traverse the observable Front-Channel (browser redirects); solid ink lines execute privately over direct TLS Back-Channel connections.</p>
  </figcaption>
  <div class="mfig-scroll">
    <svg class="mfig-svg" viewBox="0 0 760 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="OAuth 2.1 Authorization Code + PKCE 9-step sequence diagram">
      <rect x="1" y="1" width="758" height="558" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.7"/>
      <text x="20" y="25" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">SEQUENCE TELEMETRY // 4 ACTORS · FRONT-CHANNEL (DASHED) VS. BACK-CHANNEL (SOLID INK)</text>
      <line x1="20" y1="35" x2="740" y2="35" stroke="#DEDDD6" stroke-width="0.7"/>
      <rect x="24" y="45" width="144" height="40" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9"/>
      <text x="96" y="62" text-anchor="middle" font-size="10.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">USER / BROWSER</text>
      <text x="96" y="76" text-anchor="middle" font-size="9" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">User-Agent</text>
      <rect x="210" y="45" width="144" height="40" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="282" y="62" text-anchor="middle" font-size="10.5" font-weight="800" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">CLIENT APP</text>
      <text x="282" y="76" text-anchor="middle" font-size="9" fill="#C9C7BD" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">Web / BFF / SPA</text>
      <rect x="396" y="45" width="144" height="40" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.2"/>
      <text x="468" y="62" text-anchor="middle" font-size="10.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">AUTH SERVER</text>
      <text x="468" y="76" text-anchor="middle" font-size="9" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">IdP / AS</text>
      <rect x="582" y="45" width="154" height="40" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9"/>
      <text x="659" y="62" text-anchor="middle" font-size="10.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">RESOURCE API</text>
      <text x="659" y="76" text-anchor="middle" font-size="9" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">Protected API</text>
      <line x1="96" y1="85" x2="96" y2="518" stroke="#C6C5BF" stroke-width="0.9" stroke-dasharray="3 3"/>
      <line x1="282" y1="85" x2="282" y2="518" stroke="#8F8E88" stroke-width="0.9" stroke-dasharray="3 3"/>
      <line x1="468" y1="85" x2="468" y2="518" stroke="#8F8E88" stroke-width="0.9" stroke-dasharray="3 3"/>
      <line x1="659" y1="85" x2="659" y2="518" stroke="#C6C5BF" stroke-width="0.9" stroke-dasharray="3 3"/>
      <line x1="282" y1="112" x2="460" y2="112" stroke="#1C1C1A" stroke-width="1.2"/>
      <polygon points="460,108 468,112 460,116" fill="#1C1C1A"/>
      <rect x="196" y="94" width="388" height="14" fill="#F0EFEB"/>
      <text x="390" y="104" text-anchor="middle" font-size="9.2" font-weight="600" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">0 · GET /.well-known/oauth-authorization-server (+ optional POST /par)</text>
      <rect x="82" y="128" width="402" height="22" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="0.8"/>
      <text x="283" y="142.5" text-anchor="middle" font-size="9.2" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">1 · CSPRNG state + code_verifier → SHA256 → code_challenge (S256)</text>
      <line x1="96" y1="178" x2="460" y2="178" stroke="#4A4944" stroke-width="1.2" stroke-dasharray="5 3"/>
      <polygon points="460,174 468,178 460,182" fill="#4A4944"/>
      <rect x="116" y="160" width="332" height="14" fill="#F0EFEB"/>
      <text x="282" y="170.5" text-anchor="middle" font-size="9.2" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">2 · 302 GET /authorize?response_type=code&amp;code_challenge&amp;state</text>
      <rect x="246" y="194" width="446" height="22" fill="#E8E7E1" stroke="#4A4944" stroke-width="0.8"/>
      <text x="469" y="208.5" text-anchor="middle" font-size="9.2" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">3 · User Login (Passkey/MFA) + Consent Screen (Client NEVER sees password)</text>
      <line x1="468" y1="244" x2="104" y2="244" stroke="#4A4944" stroke-width="1.2" stroke-dasharray="5 3"/>
      <polygon points="104,240 96,244 104,248" fill="#4A4944"/>
      <rect x="116" y="226" width="332" height="14" fill="#F0EFEB"/>
      <text x="282" y="236.5" text-anchor="middle" font-size="9.2" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">4 · 302 callback?code=Splx...&amp;state=...&amp;iss=https://auth.example.com</text>
      <rect x="118" y="260" width="328" height="22" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="0.8"/>
      <text x="282" y="274.5" text-anchor="middle" font-size="9.2" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">5 · Verify state (anti-CSRF) &amp; iss (RFC 9207 anti-Mix-Up)</text>
      <line x1="20" y1="302" x2="740" y2="302" stroke="#1C1C1A" stroke-width="0.9"/>
      <rect x="164" y="293" width="432" height="18" fill="#1C1C1A"/>
      <text x="380" y="305.5" text-anchor="middle" font-size="9" font-weight="700" letter-spacing="0.06em" fill="#F0EFEB" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">TLS BACK-CHANNEL (DIRECT SERVER-TO-SERVER · INVISIBLE TO BROWSER)</text>
      <line x1="282" y1="342" x2="460" y2="342" stroke="#1C1C1A" stroke-width="1.6"/>
      <polygon points="460,338 468,342 460,346" fill="#1C1C1A"/>
      <rect x="200" y="324" width="352" height="14" fill="#F0EFEB"/>
      <text x="376" y="334.5" text-anchor="middle" font-size="9.4" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">6 · POST /token (code + code_verifier + Client Auth)</text>
      <line x1="468" y1="388" x2="290" y2="388" stroke="#1C1C1A" stroke-width="1.6"/>
      <polygon points="290,384 282,388 290,392" fill="#1C1C1A"/>
      <rect x="180" y="370" width="414" height="14" fill="#F0EFEB"/>
      <text x="387" y="380.5" text-anchor="middle" font-size="9.3" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">7 · Verify SHA256(verifier)===challenge · Burn code · Issue AT + RT</text>
      <line x1="282" y1="436" x2="651" y2="436" stroke="#1C1C1A" stroke-width="1.6"/>
      <polygon points="651,432 659,436 651,440" fill="#1C1C1A"/>
      <rect x="274" y="418" width="394" height="14" fill="#F0EFEB"/>
      <text x="471" y="428.5" text-anchor="middle" font-size="9.3" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">8 · GET /v1/photos  (Authorization: Bearer / DPoP + JWKS / Introspect)</text>
      <line x1="282" y1="484" x2="460" y2="484" stroke="#1C1C1A" stroke-width="1.4"/>
      <polygon points="460,480 468,484 460,488" fill="#1C1C1A"/>
      <polygon points="290,480 282,484 290,488" fill="#1C1C1A"/>
      <rect x="176" y="466" width="408" height="14" fill="#F0EFEB"/>
      <text x="380" y="476.5" text-anchor="middle" font-size="9.3" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">9 · Refresh Token Rotation (RT₁ → RT₂) · Reuse revokes whole family</text>
      <line x1="20" y1="524" x2="740" y2="524" stroke="#DEDDD6" stroke-width="0.7"/>
      <line x1="24" y1="542" x2="58" y2="542" stroke="#4A4944" stroke-width="1.3" stroke-dasharray="5 3"/>
      <text x="66" y="545.5" font-size="9.2" font-weight="600" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">Front-Channel (302 Browser Redirect — Observable)</text>
      <line x1="416" y1="542" x2="450" y2="542" stroke="#1C1C1A" stroke-width="1.6"/>
      <text x="458" y="545.5" font-size="9.2" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">Back-Channel (Direct TLS — Private)</text>
    </svg>
  </div>
</figure>

### Step 0: Client Registration, Discovery (`RFC 8414`) & Optional PAR (`RFC 9126`)

Before the first user clicks "Connect Account," the Client must register with the Authorization Server to receive a **`client_id`**, register one or more **exact `redirect_uri`** strings (e.g., `https://app.example.com/cb`), and — if confidential — register its authentication material (preferably a public JWK for `private_key_jwt` or an X.509 cert for mTLS).

At runtime, instead of hardcoding URLs and signing keys, a modern client fetches the Authorization Server Metadata document ([RFC 8414](https://www.rfc-editor.org/rfc/rfc8414)):

```http
GET /.well-known/oauth-authorization-server HTTP/1.1
Host: auth.example.com
Accept: application/json
```

The JSON response reveals `issuer`, `authorization_endpoint`, `token_endpoint`, `jwks_uri`, `code_challenge_methods_supported` (must include `"S256"`), and `"authorization_response_iss_parameter_supported": true` ([RFC 9207](https://www.rfc-editor.org/rfc/rfc9207)).

**High-security upgrade — Pushed Authorization Requests (PAR, [RFC 9126](https://www.rfc-editor.org/rfc/rfc9126)):** In standard OAuth, the authorization parameters (`scope`, `redirect_uri`, `code_challenge`) travel in the browser URL query string where a user or attacker can inspect or tamper with them. With PAR, the confidential client sends all those parameters directly over the **Back-Channel** (`POST /par`) first, receives an opaque short-lived handle (`request_uri=urn:ietf:params:oauth:request_uri:6esc_11ACC5bwc014ltc14eY22c`), and redirects the browser with *only* `client_id` and `request_uri`.

---

### Step 1: Generating Cryptographic Randomness (`state` + PKCE `code_verifier` & `code_challenge`)

When the user clicks "Authorize," the Client generates two brand-new, high-entropy random values from a CSPRNG (e.g., `crypto.getRandomValues` or `crypto.randomBytes`):

1. **`state`** (e.g., 128–256 bits Base64URL): Stored inside the user's browser-bound session (an `HttpOnly; Secure; SameSite=Lax` cookie or `sessionStorage` in a SPA). Its job is binding this specific authorization transaction to this browser session to defeat **Login CSRF**.
2. **`code_verifier`** ([RFC 7636 §4.1](https://www.rfc-editor.org/rfc/rfc7636)): A high-entropy secret string between **43 and 128 characters** drawn strictly from unreserved ASCII URI characters `[A-Za-z0-9-._~]`. Generating **32 random bytes (256 bits)** and encoding them as unpadded Base64URL yields exactly **43 characters** — the sweet spot recommended by RFC 7636.

Now comes the exact byte-level cryptographic transformation (**`S256`**):

$$\text{code\_challenge} = \text{BASE64URL\_NO\_PAD}\!\Big(\text{SHA-256}\big(\text{ASCII}(\text{code\_verifier})\big)\Big)$$

Let's verify this with the canonical test vector from **RFC 7636 Appendix B**:

1. **Raw `code_verifier` (43 ASCII bytes):**
   `dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk`
2. **SHA-256 digest (32 raw bytes, shown in hex):**
   `13d31e961a1ad8ec2f16b10c4c982e0876a878ad6df144566ee1894acb3af9c3`
3. **Standard Base64 encoding of those 32 bytes:**
   `E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw+cM=`
4. **Convert to Base64URL (`+` → `-`, `/` → `_`, strip trailing `=`):**
   `E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM`

> **Why OAuth 2.1 removed PKCE `plain`:** RFC 7636 originally defined a fallback `code_challenge_method=plain` where `code_challenge == code_verifier`. That provided zero protection against an attacker who could read the browser URL! **`draft-ietf-oauth-v2-1` removes `plain` completely — only `S256` is permitted.**

---

### Step 2: Front-Channel Redirect (`302 Found` to `/authorize`)

The Client responds to the user's browser with an HTTP `302 Found` redirect pointing at the Authorization Server:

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

Before displaying anything, the Authorization Server performs strict pre-flight validation:
- Does `client_id` exist?
- Does `redirect_uri` match a pre-registered URI **byte-for-byte** (exact string matching — zero wildcards or prefix matches in OAuth 2.1!)?
- Is `code_challenge` present and `code_challenge_method === "S256"`?

**Critical safety rule:** If `client_id` or `redirect_uri` fails validation, the Authorization Server **MUST render an error page directly on its own domain and NEVER redirect** — otherwise an attacker can weaponize the Authorization Server as an Open Redirector for phishing.

---

### Step 3: User Authentication & Consent at the Authorization Server

The browser now sits on **`https://auth.example.com`**. The user checks the TLS padlock, signs in using their password, Passkey (WebAuthn), or corporate SSO + MFA, and reviews a clear consent screen: *"PhotoPrint (`web_app_42`) wants permission to: **Read your photos (`photos:read`)**."*

Notice what just happened: **the Client never saw the user's password, never touched their MFA token, and never handled their Passkey.** For native mobile apps ([RFC 8252](https://www.rfc-editor.org/rfc/rfc8252)), this step MUST execute in the OS system browser (`ASWebAuthenticationSession` on iOS, `Chrome Custom Tabs` on Android) — **never an embedded WebView** — so the app cannot inject JavaScript to keylog credentials and the user automatically benefits from existing browser SSO sessions.

---

### Step 4: Issuing the Single-Use `code` + Callback Redirect (`code`, `state`, `iss`)

Once the user clicks **Approve**, the Authorization Server generates a cryptographically random authorization `code` with a tiny lifetime (**30–60 seconds**) and stores a server-side binding record linking `code` to: `client_id`, `redirect_uri`, `code_challenge`, `sub` (user ID), `scope`, `expires_at`, and `used: false`.

Then it redirects the browser back to the Client via the Front-Channel:

```http
HTTP/1.1 302 Found
Location: https://app.example.com/cb?code=SplxlOBeZQQYbYS6WxSbIA&state=x8K2mP9qR4vT1zW6nB3cL7&iss=https%3A%2F%2Fauth.example.com
Cache-Control: no-store
```

Notice the third parameter: **`iss=https://auth.example.com`** ([RFC 9207](https://www.rfc-editor.org/rfc/rfc9207), reinforced in `draft-ietf-oauth-v2-1-16/17`). Including the issuer identifier right in the redirect stops multi-IdP **Authorization Server Mix-Up attacks** cold!

---

### Step 5: Client Validates `state` (Anti-CSRF) & `iss` (Anti-Mix-Up)

When the browser hits `GET /cb?code=...&state=...&iss=...`, the Client **must not blindly exchange the `code` yet**. It runs two mandatory local checks first:

1. **Anti-CSRF (`state`):** Constant-time compare `req.query.state` against `session.oauth_state`, then immediately delete `session.oauth_state` so it cannot be replayed. If they do not match, abort (`403 Forbidden`) — someone tried to inject a foreign authorization code into the user's session!
2. **Anti-Mix-Up (`iss`):** Compare `req.query.iss` against the exact `issuer` URI the Client started this flow with. If your app integrates two Identity Providers and a compromised IdP tried to trick your client into forwarding an honest IdP's `code` to the attacker's `/token` endpoint, this exact string check catches the mismatch immediately.

---

### Step 6: Back-Channel Token Exchange (`POST /token`)

Now the Client steps out of the browser and opens a direct **server-to-server TLS connection (Back-Channel)** to the Authorization Server's `token_endpoint`:

```http
POST /token HTTP/1.1
Host: auth.example.com
Content-Type: application/x-www-form-urlencoded
Authorization: Basic d2ViX2FwcF80MjpzZWNyZXQ=

grant_type=authorization_code
&code=SplxlOBeZQQYbYS6WxSbIA
&code_verifier=dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk
```

**Three subtle, high-mastery details to know here:**

1. **Client Authentication (Confidential Clients):** Instead of `client_secret_basic` (HTTP Basic header) or `client_secret_post` (form body — note OAuth 2.1 requires Authorization Servers to support client credentials in the request body too), modern high-security backends prefer asymmetric **`private_key_jwt`** ([RFC 7523](https://www.rfc-editor.org/rfc/rfc7523)) — signing a 60-second JWT assertion with a private key — or **Mutual TLS (`mTLS`, [RFC 8705](https://www.rfc-editor.org/rfc/rfc8705))**. Public clients send `client_id` in the body with no secret and rely on PKCE.
2. **OAuth 2.0 vs. OAuth 2.1 `redirect_uri` change:** In OAuth 2.0 (RFC 6749 §4.1.3), if `redirect_uri` was sent in `/authorize`, you *had* to repeat `redirect_uri` in `POST /token`. In **OAuth 2.1 (`draft-ietf-oauth-v2-1-17`)**, because mandatory PKCE already binds the authorization code cryptographically, **`redirect_uri` is removed from the `/token` request**! (Servers supporting legacy OAuth 2.0 clients still accept and validate it when present.)
3. **Never leak `code_verifier`:** Only the Client that started Step 1 ever possessed `code_verifier`, and this direct TLS POST is the first and only time it leaves memory.

---

### Step 7: PKCE Re-Hash Verification, Single-Use Burn & Token Issuance

Inside `/token`, the Authorization Server executes an atomic verification sequence:

1. Look up `code` and check `code.expires_at > now` and `code.client_id === authenticated_client_id`.
2. **Double-use alarm (RFC 6749 §4.1.2 / RFC 9700):** If `code.used === true`, an attacker or racing interceptor is replaying an already-redeemed authorization code! The AS must reject the request **and revoke every access/refresh token previously minted from that `code`**.
3. Atomically mark `code.used = true` (single-use!).
4. Recompute `BASE64URL_NO_PAD(SHA256(ASCII(req.code_verifier)))` and compare it against `code.code_challenge` using a **constant-time equality function** (`crypto.timingSafeEqual`). Any single-bit mismatch returns `HTTP 400 Bad Request` (`{"error": "invalid_grant"}`).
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

> **Draft-17 precision note:** `draft-ietf-oauth-v2-1-17` (Oct 31, 2026) resolved a 14-year character-set discrepancy between RFC 6749 and RFC 6750 by aligning access token characters to the stricter HTTP `token68` grammar so tokens never break HTTP `Authorization` header parsers.

<figure class="mfig-fig">
  <figcaption>
    <div class="mfig-tag">FIG 02 // CRYPTOGRAPHIC PIPELINE &amp; TOKEN LIFECYCLE</div>
    <div class="mfig-fig-title">Inside PKCE S256 Hashing, Resource Server Verification, and Refresh Rotation</div>
    <p class="mfig-fig-sub">Three cryptographic mechanisms protect OAuth 2.1 end-to-end: one-way SHA-256 code binding, JWT/Introspection validation at APIs, and family-wide revocation upon refresh token reuse.</p>
  </figcaption>
  <div class="mfig-scroll">
    <svg class="mfig-svg" viewBox="0 0 760 470" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="PKCE S256 crypto pipeline, JWT vs Opaque token verification, and Refresh Token Rotation">
      <rect x="1" y="1" width="758" height="468" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.7"/>
      <text x="20" y="25" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">A · PKCE S256 ONE-WAY CRYPTOGRAPHIC LOCK (RFC 7636 · PLAIN REMOVED IN OAUTH 2.1)</text>
      <rect x="20" y="38" width="164" height="84" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="32" y="59" font-size="10.2" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">1. code_verifier</text>
      <text x="32" y="79" font-size="9.8" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">43–128 chars (≥256-bit)</text>
      <text x="32" y="106" font-size="9.2" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">Kept SECRET on Client</text>
      <line x1="184" y1="80" x2="202" y2="80" stroke="#1C1C1A" stroke-width="1.2"/>
      <polygon points="202,76 209,80 202,84" fill="#1C1C1A"/>
      <rect x="209" y="38" width="164" height="84" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9"/>
      <text x="221" y="59" font-size="10.2" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">2. SHA-256 + Base64URL</text>
      <text x="221" y="79" font-size="9.8" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">32-byte one-way digest</text>
      <text x="221" y="106" font-size="9.2" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">Strip '=' · +→- · /→_</text>
      <line x1="373" y1="80" x2="391" y2="80" stroke="#1C1C1A" stroke-width="1.2"/>
      <polygon points="391,76 398,80 391,84" fill="#1C1C1A"/>
      <rect x="398" y="38" width="164" height="84" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9"/>
      <text x="410" y="59" font-size="10.2" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">3. code_challenge</text>
      <text x="410" y="79" font-size="9.8" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">Sent in /authorize URL</text>
      <text x="410" y="106" font-size="9.2" fill="#65645E" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">Stored with code on AS</text>
      <line x1="562" y1="80" x2="580" y2="80" stroke="#1C1C1A" stroke-width="1.2"/>
      <polygon points="580,76 587,80 580,84" fill="#1C1C1A"/>
      <rect x="587" y="38" width="153" height="84" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="599" y="59" font-size="10.2" font-weight="800" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">4. /token Verification</text>
      <text x="599" y="79" font-size="9.5" fill="#DCDAD2" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">SHA256(verifier)===chal</text>
      <text x="599" y="106" font-size="9.2" font-weight="700" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">Constant-time compare!</text>
      <line x1="20" y1="142" x2="740" y2="142" stroke="#DEDDD6" stroke-width="0.7"/>
      <text x="20" y="164" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">B · RESOURCE SERVER TOKEN VALIDATION FORK (OPAQUE VS. SELF-CONTAINED JWT)</text>
      <rect x="20" y="178" width="350" height="106" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9"/>
      <text x="34" y="201" font-size="12" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">Opaque Token (Reference)</text>
      <text x="34" y="222" font-size="10" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">Random ID · no payload inside</text>
      <text x="34" y="244" font-size="10" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">RS calls AS POST /introspect (RFC 7662)</text>
      <text x="34" y="268" font-size="9.5" fill="#65645E" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">Instant revocation · +1 network hop</text>
      <rect x="390" y="178" width="350" height="106" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.0"/>
      <text x="404" y="201" font-size="12" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">Self-Contained JWT (RFC 9068)</text>
      <text x="404" y="222" font-size="10" fill="#4A4944" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">header.payload.sig (ES256 / RS256)</text>
      <text x="404" y="244" font-size="10" font-weight="700" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">RS verifies locally via cached JWKS</text>
      <text x="404" y="268" font-size="9.5" font-weight="600" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">Check: sig · iss · aud · exp · scope · cnf.jkt</text>
      <line x1="20" y1="304" x2="740" y2="304" stroke="#DEDDD6" stroke-width="0.7"/>
      <text x="20" y="326" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, DejaVu Sans Mono, monospace">C · REFRESH TOKEN ROTATION &amp; REUSE DETECTION (OAUTH 2.1 MANDATORY FOR PUBLIC CLIENTS)</text>
      <text x="24" y="346" font-size="9.5" font-weight="700" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">Normal Refresh Rotation</text>
      <rect x="24" y="354" width="130" height="36" fill="#E8E7E1" stroke="#8F8E88" stroke-width="0.9" stroke-dasharray="4 3"/>
      <text x="89" y="376" text-anchor="middle" font-size="10.5" font-weight="700" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">RT₁ (Spent)</text>
      <line x1="154" y1="372" x2="210" y2="372" stroke="#1C1C1A" stroke-width="1.3"/>
      <polygon points="210,368 218,372 210,376" fill="#1C1C1A"/>
      <rect x="218" y="354" width="130" height="36" fill="#1C1C1A"/>
      <text x="283" y="376" text-anchor="middle" font-size="10.5" font-weight="800" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">RT₂ (Active)</text>
      <line x1="348" y1="372" x2="404" y2="372" stroke="#1C1C1A" stroke-width="1.3" stroke-dasharray="3 3"/>
      <polygon points="404,368 412,372 404,376" fill="#1C1C1A"/>
      <rect x="412" y="354" width="130" height="36" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9"/>
      <text x="477" y="376" text-anchor="middle" font-size="10.5" font-weight="700" fill="#4A4944" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">RT₃ (Next)</text>
      <line x1="89" y1="390" x2="89" y2="412" stroke="#1C1C1A" stroke-width="1.3"/>
      <line x1="89" y1="412" x2="210" y2="412" stroke="#1C1C1A" stroke-width="1.3"/>
      <polygon points="210,408 218,412 210,416" fill="#1C1C1A"/>
      <rect x="24" y="420" width="176" height="30" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1.2" stroke-dasharray="4 2"/>
      <text x="112" y="439" text-anchor="middle" font-size="9.5" font-weight="800" fill="#1C1C1A" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">STOLEN RT₁ REPLAYED!</text>
      <rect x="218" y="406" width="522" height="44" fill="#1C1C1A"/>
      <text x="479" y="432" text-anchor="middle" font-size="10.5" font-weight="800" fill="#F0EFEB" font-family="Inter, Noto Sans CJK TC, Noto Sans CJK SC, DejaVu Sans, sans-serif">REUSE DETECTED → REVOKE ENTIRE FAMILY (RT₁, RT₂, RT₃ DEAD)</text>
    </svg>
  </div>
</figure>

---

### Step 8: Calling the Resource Server (`Bearer` vs. `DPoP`/`mTLS`) & Token Validation (`Opaque` vs. `JWT`)

Now the Client calls the protected API (`https://api.example.com/v1/photos`):

```http
GET /v1/photos HTTP/1.1
Host: api.example.com
Authorization: Bearer eyJhbGciOiJFUzI1NiIsInR5cCI6ImF0K2p3dCIsImtpZCI6IjIwMjYtMTEifQ...
```

**Strictly banned in OAuth 2.1:** Never pass tokens in URL query strings (`GET /v1/photos?access_token=...`). Query parameters leak into reverse-proxy logs, browser history, CDN telemetry, and `Referer` headers.

#### Level-Up: Sender-Constrained Tokens (`DPoP` RFC 9449 & `mTLS` RFC 8705)

A plain **Bearer token** behaves like physical cash: whoever steals it can spend it until it expires. To make stolen tokens useless, modern high-security APIs use **Proof of Possession (Sender-Constrained Tokens)**:
- **DPoP ([RFC 9449](https://www.rfc-editor.org/rfc/rfc9449)):** Works even in browsers (via non-extractable Web Crypto `CryptoKey` pairs!) and mobile apps. When requesting a token and on every API call, the Client attaches a freshly signed `DPoP:` JWT proof header containing the exact HTTP method (`htm: "GET"`), target URL (`htu`), token hash (`ath`), timestamp (`iat`), and unique ID (`jti`). The AS embeds the client's public key thumbprint (`cnf.jkt`) inside the access token. Even if an attacker steals the `access_token`, they cannot forge the `DPoP` signature without the private key!
- **Mutual TLS ([RFC 8705](https://www.rfc-editor.org/rfc/rfc8705)):** Binds the access token to the client's X.509 TLS certificate thumbprint (`cnf.x5t#S256`) — the gold standard for server-to-server financial APIs and microservices.

#### How the Resource Server Validates the Token

OAuth intentionally leaves the *format* of `access_token` up to the Authorization Server. In production, you will encounter two designs:

| Design | How Validation Works | Pros | Trade-offs |
| :--- | :--- | :--- | :--- |
| **Opaque Token (Reference)** | Random high-entropy string. Resource Server calls AS `POST /introspect` ([RFC 7662](https://www.rfc-editor.org/rfc/rfc7662)) over Back-Channel TLS. | Instant revocation; zero internal user claims exposed to clients. | Adds 1 network hop per uncached API request (requires short Redis caching or high-availability AS). |
| **Self-Contained JWT** ([RFC 9068](https://www.rfc-editor.org/rfc/rfc9068)) | Digitally signed `header.payload.signature` (`ES256` / `RS256`). RS fetches AS public keys from `jwks_uri` and validates **locally offline**. | Ultra-fast, zero per-request network hop to AS; scales horizontally to millions of RPS. | Hard to revoke before `exp` — therefore **keep JWT TTLs short (5–15 minutes)**! |

**Mandatory 6-point JWT verification checklist at every Resource Server:**
1. **Verify cryptographic signature** using cached JWKS keys matching `kid` — **strictly pin allowed algorithms** (reject `alg: "none"` and never let an RSA public key be abused as an HMAC secret!).
2. **Verify `typ`** (`at+jwt` per RFC 9068 so an OIDC `id_token` is never accepted as an `access_token`!).
3. **Verify `iss`** equals your exact trusted Authorization Server issuer.
4. **Verify `aud`** includes *this specific Resource Server* (prevents a token minted for API-A from working on API-B!).
5. **Verify `exp > now` and `nbf <= now`** (accounting for modest clock skew, e.g., ≤ 30s).
6. **Verify `scope` / permissions** authorize the requested action (and check `cnf.jkt` / `cnf.x5t#S256` if sender-constrained).

---

### Step 9: Token Expiration & Refresh Token Rotation With Reuse Detection

Because access tokens expire quickly (5–15 minutes), the Client uses its **`refresh_token`** via Back-Channel `POST /token` (`grant_type=refresh_token`) to mint a fresh access token silently without interrupting the user.

For **Confidential Clients**, the refresh token is already protected by client authentication (`private_key_jwt` / mTLS). For **Public Clients** (SPAs and mobile apps), a stolen static 30-day refresh token used to mean silent month-long account takeover.

**OAuth 2.1 kills that threat with a hard mandate (from RFC 9700 §4.14.2):** Refresh tokens issued to public clients MUST be **either**:
1. **Sender-Constrained** (bound to a client key via DPoP or mTLS), **OR**
2. **One-Time-Use Rotated with Reuse Detection:**
   - Every time the client uses `RT₁`, the AS marks `RT₁` as **spent** and issues a brand-new `RT₂` inside the same **Token Family (`#F-901`)**.
   - Suppose an attacker stole `RT₁`. Whichever side refreshes first advances the family to `RT₂`; when the *other* side inevitably presents `RT₁` minutes later, the AS spots `RT₁` in its spent ledger — mathematical proof of token theft!
   - **Immediate nuclear response:** The AS does not merely reject `RT₁`; it **revokes the entire Token Family (`RT₁`, `RT₂`, and any active tokens)**, locking out the attacker immediately and forcing a clean re-login.
   - Per **RFC 10017 §6.3.2.3** (Aug 2026), browser-based refresh tokens must *also* enforce an **absolute maximum lifetime** and an **inactivity timeout** so no browser session survives indefinitely.

---

## 3. All Other OAuth 2.0 / 2.1 Grant Flows (Kept vs. Permanently Removed)

Not every workload has a human sitting in front of a web browser. Here is every other official OAuth grant, step by step, and exactly when to use — or ban — each one.

### Kept & Active Grants

#### 1. Client Credentials Grant (M2M / Service-to-Service — OAuth 2.1 §4.2)
- **Use case:** Microservice-to-microservice calls, nightly batch jobs, CI/CD pipelines — **zero human user involved**.
- **Micro-steps:** Confidential service sends a single Back-Channel `POST /token` with `grant_type=client_credentials`, authenticates via `private_key_jwt` or `mTLS` (avoid static `client_secret` where possible), and receives a short-lived `access_token` (with **no `refresh_token`** — simply request a new one when it expires).
- **Rule:** Public clients (browsers / mobile apps) must NEVER use Client Credentials.

#### 2. Device Authorization Grant ([RFC 8628](https://www.rfc-editor.org/rfc/rfc8628) — Smart TVs, IoT, Headless CLIs)
- **Use case:** Devices with internet connectivity but no local browser or easy keyboard (Apple TV, PlayStation, SSH terminal CLIs like `gh auth login`).
- **Micro-steps:**
  1. Device calls Back-Channel `POST /device_authorization` → receives high-entropy `device_code`, human-friendly 8-character `user_code` (e.g., `WDJB-MJHT`), `verification_uri`, `expires_in`, and polling `interval` (e.g., `5` seconds).
  2. Device displays the URL / QR code and `user_code` on screen.
  3. User visits `verification_uri` on their **phone or laptop** (enjoying full Passkeys/MFA!), types `WDJB-MJHT`, and clicks Approve.
  4. Meanwhile, the device polls `POST /token` (`grant_type=urn:ietf:params:oauth:grant-type:device_code`) every `interval` seconds. Until approved, the AS replies `400 {"error": "authorization_pending"}`. If the device polls too fast, the AS replies `slow_down`, mandating `+5s` backoff. Once approved, the next poll returns `200 OK` with `access_token` + `refresh_token`.
- **Security caveat:** Attackers love abusing Device Grant for remote social-engineering phishing (*"enter this code on Microsoft/GitHub to view a document"*). Always show device metadata and explicit anti-phishing warnings on the approval screen.

#### 3. Token Exchange ([RFC 8693](https://www.rfc-editor.org/rfc/rfc8693) — Microservice Delegation & Impersonation)
- **Use case:** Service A receives a user's `access_token` (`aud: service-a`), and needs to call downstream Service B (`aud: service-b`) with narrowed scope — without illegally forwarding a token whose `aud` doesn't match Service B.
- **How it works:** Service A sends `POST /token` with `grant_type=urn:ietf:params:oauth:grant-type:token-exchange`, `subject_token`, and target `audience=https://service-b.internal`. The AS mints a narrowly scoped downstream token capturing either **delegation** (using the `act` / actor claim showing *"Service A acting on behalf of Alice"*) or **impersonation**.

---

### Permanently Removed in OAuth 2.1 (And Exactly How They Break)

#### ✕ 1. Implicit Grant (`response_type=token`) — REMOVED
- **What it did:** Skipped the authorization code and back-channel entirely, returning a live `access_token` straight in the browser redirect URL `#fragment` (`https://spa.example.com/cb#access_token=eyJ...`).
- **Why it failed step-by-step:**
  1. **Zero sender proof:** The Authorization Server had no way to confirm who received the `#access_token`, opening the door to **Access Token Injection**.
  2. **URL & browser exposure:** The live Bearer token landed directly in browser history, cloud-synced tabs, browser extensions, and any third-party analytics script reading `location.hash`.
  3. **Open Redirector catastrophe:** Any open redirector on the client domain silently preserved the `#fragment` across redirects straight onto `attacker.com`!
  4. **No refresh tokens + broken silent iframes:** Implicit forbade refresh tokens, forcing SPAs into hidden-iframe silent renewals that modern browsers now block via third-party cookie restrictions.
- **Note:** Removing `response_type=token` in OAuth 2.1 does *not* alter OIDC's `response_type=id_token`, though even for OIDC, **Authorization Code + PKCE** is universally preferred today.

#### ✕ 2. Resource Owner Password Credentials (`grant_type=password` / ROPC) — REMOVED
- **What it did:** The user typed their raw username and password directly into the Client app, and the Client `POST`ed them to `/token`.
- **Why it destroys OAuth:**
  1. **Defeats the entire premise of delegated authorization:** Every client now sees, handles, and can log or leak the user's master password.
  2. **Completely incompatible with modern authentication:** Breaks MFA, Passkeys (WebAuthn), hardware security keys, magic links, and enterprise SAML/OIDC federation.
  3. **Massive phishing training hazard:** Conditions users to paste their master credentials into arbitrary third-party forms.

---

## 4. Complete OAuth 2.0 → OAuth 2.1 Consolidation & Security Diff

OAuth 2.1 (`draft-ietf-oauth-v2-1-17`, October 31, 2026) is currently in its final pre-IESG standardization stage inside the IETF OAuth Working Group, edited by Dick Hardt, Aaron Parecki, and Torsten Lodderstedt. Rather than inventing a breaking OAuth 3.0, it folds **six foundational RFCs** (RFC 6749, RFC 6750, RFC 7636, RFC 8252, RFC 9700, and RFC 10017) into one cohesive specification.

<figure class="mfig-fig">
  <figcaption>
    <div class="mfig-tag">FIG 03 // SPECIFICATION CONSOLIDATION</div>
    <div class="mfig-fig-title">How OAuth 2.1 Distills 14 Years of OAuth 2.0 Security RFCs Into One Baseline</div>
    <p class="mfig-fig-sub">Six mandatory hardening rules filter the fragmented 2012–2026 RFC landscape into three core grants while permanently excising Implicit and ROPC.</p>
  </figcaption>
  <div class="mfig-scroll">
    <svg class="mfig-svg" viewBox="0 0 760 420" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="OAuth 2.0 to OAuth 2.1 specification consolidation and grant evolution map">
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
| **PKCE (`code_challenge`)** | Optional extension (added later in 2015); allowed weak `plain` method | **REQUIRED (`S256` only)** for all Auth Code clients; **`plain` method removed**\* | RFC 7636 · RFC 9700 · OAuth 2.1 §4.1 |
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

> **\*The Exact Narrow PKCE Exception in `draft-ietf-oauth-v2-1`:** OAuth 2.1 requires PKCE for *all* clients — including confidential web backends — unless **BOTH** of these conditions hold simultaneously: (1) the client is a **confidential client**, AND (2) the Authorization Server has **reasonable assurance** in that specific deployment and request that the client properly validates the OpenID Connect **`nonce`** mechanism. Even then, the draft explicitly **still RECOMMENDS PKCE**, because OIDC `nonce` only catches code injection *after* the client already redeemed the code, whereas PKCE lets the Authorization Server block the attack *preemptively* at `/token` before minting any tokens!

---

## 5. Interactive Security Lab & Choosing Your Client Architecture (`RFC 10017`)

Now put every defense to the test in **Interactive Lab 02**. Click through the six most infamous real-world OAuth attacks to compare exactly how bare OAuth 2.0 breaks versus the exact wire-level assertion OAuth 2.1 mandates to kill the exploit.

<section class="oa21-lab" data-oa21-threats data-lang="en" aria-labelledby="oa21-lab2-title">
  <div class="oa21-lab-head">
    <div>
      <span class="oa21-lab-kicker">LIVE INTERACTIVE LAB // 02 · THREAT &amp; DEFENSE MATRIX</span>
      <h3 class="oa21-lab-title" id="oa21-lab2-title">Six Real-World OAuth Attacks: Where OAuth 2.0 Fails vs. How OAuth 2.1 Blocks Them</h3>
      <p class="oa21-lab-sub">Select an attack scenario to inspect the exact vulnerable protocol hop, exploit chain, and normative defense from RFC 9700 &amp; OAuth 2.1.</p>
    </div>
    <span class="oa21-lab-badge">6 ATTACK VECTORS</span>
  </div>
  <span class="oa21-section-label">Select Threat Scenario</span>
  <div class="oa21-chip-row" role="group" aria-label="Select OAuth threat">
    <button type="button" class="oa21-chip" data-oa21-threat="intercept" aria-pressed="true">01 · Auth Code Interception</button>
    <button type="button" class="oa21-chip" data-oa21-threat="csrf" aria-pressed="false">02 · Login CSRF Attack</button>
    <button type="button" class="oa21-chip" data-oa21-threat="mixup" aria-pressed="false">03 · AS Mix-Up Attack</button>
    <button type="button" class="oa21-chip" data-oa21-threat="redirect" aria-pressed="false">04 · Open Redirector Theft</button>
    <button type="button" class="oa21-chip" data-oa21-threat="rtreplay" aria-pressed="false">05 · Refresh Token Replay</button>
    <button type="button" class="oa21-chip" data-oa21-threat="queryleak" aria-pressed="false">06 · Query Bearer Leakage</button>
  </div>
  <p class="oa21-section-label" data-oa21-t-step>VULNERABLE STEP: —</p>
  <div class="oa21-threat-grid">
    <div class="oa21-threat-card">
      <span class="oa21-threat-kicker">OAUTH 2.0 (RFC 6749 BARE) — HOW THE ATTACK SUCCEEDS</span>
      <h4 data-oa21-t-o20-title>—</h4>
      <p data-oa21-t-o20-body>—</p>
    </div>
    <div class="oa21-threat-card oa21-threat-card--ink">
      <span class="oa21-threat-kicker">OAUTH 2.1 (DRAFT-17) + RFC 9700 — MANDATED DEFENSE</span>
      <h4 data-oa21-t-o21-title>—</h4>
      <p data-oa21-t-o21-body>—</p>
    </div>
  </div>
  <span class="oa21-section-label">Mandatory Wire-Level Assertion</span>
  <div class="oa21-assert-bar" data-oa21-t-assert>—</div>
  <div class="oa21-lab-foot">
    <span>LAB 02 · BASED ON RFC 9700 (BCP 240) &amp; RFC 10017 (BCP 212)</span>
    <span>EVERY SINGLE CHECK CORRESPONDS TO AN ENFORCEABLE CODE ASSERTION</span>
  </div>
</section>

### Which Client Architecture Should You Ship in 2026?

In August 2026, the IETF finalized **[RFC 10017 (BCP 212): OAuth 2.0 for Browser-Based Applications](https://www.rfc-editor.org/rfc/rfc10017)**. Its central verdict is brutally honest: **if malicious JavaScript runs in your browser tab (via XSS or a compromised npm dependency), no browser storage (`localStorage`, `sessionStorage`, IndexedDB, or JS memory) can protect an OAuth token.** Therefore, for high-value web apps, RFC 10017 strongly recommends the **Backend-For-Frontend (BFF)** pattern — keeping OAuth tokens strictly on your server while sending the browser only an `HttpOnly; Secure; SameSite` session cookie.

<figure class="fig">
  <img src="/images/oauth-2-1/fig-client-architecture.avif" alt="Architecture decision matrix comparing Web App / BFF, Browser-Only SPA, Mobile/Desktop Native App, M2M Service, and Smart TV / IoT CLI across client type, mandated OAuth 2.1 grant, token storage, and primary RFCs" width="1200" height="650" loading="lazy" />
  <figcaption><strong>FIG 04 // CLIENT ARCHITECTURE MATRIX:</strong> Choosing your OAuth 2.1 client type, grant, and token storage strategy based on RFC 10017 (Aug 2026), RFC 8252, RFC 8628, and RFC 9700.</figcaption>
</figure>

---

## 6. Production Implementation Checklist (Print-Ready)

Before shipping any OAuth 2.0 / 2.1 integration to production, audit these ten non-negotiables:

1. **Use Authorization Code + PKCE (`S256`)** for every user-interactive app — web, SPA, and native alike. Never use Implicit (`response_type=token`) or ROPC (`grant_type=password`).
2. **Generate 256-bit random `code_verifier` and `state`** per transaction; bind both to the user's browser session and wipe them on first use or error.
3. **Register exact `redirect_uri` values** — zero wildcards, zero open redirectors on your callback host.
4. **Verify `iss` ([RFC 9207](https://www.rfc-editor.org/rfc/rfc9207))** on callback (especially if you support multiple IdPs).
5. **Prefer BFF ([RFC 10017](https://www.rfc-editor.org/rfc/rfc10017))** for sensitive web SPAs so raw OAuth tokens never enter browser JavaScript.
6. **Never put access tokens in URL query strings** — transmit strictly via `Authorization: Bearer` or `Authorization: DPoP`.
7. **Keep JWT access tokens short-lived (5–15 min)** and enforce all 6 Resource Server checks (`sig` with pinned `alg`, `typ`, `iss`, `aud`, `exp`/`nbf`, `scope`).
8. **Enforce Refresh Token Rotation + Reuse Family Revocation** (or DPoP/mTLS sender-constraining) for every public client.
9. **Use `private_key_jwt` or `mTLS`** for confidential backend services instead of static shared `client_secret` strings.
10. **Never confuse OAuth with Login** — if you need to authenticate a human user's identity, layer **OpenID Connect (OIDC)** on top and validate the signed `id_token` (`iss`, `aud`, `exp`, `nonce`).

---

## Closing Takeaway

Once you separate the **observable Front-Channel** (browser `302` redirects) from the **private Back-Channel** (direct TLS `POST` calls) and see **PKCE (`S256`)** as a one-way SHA-256 padlock tying the two channels together, OAuth stops feeling like an arcane checklist of random query parameters. Every single field — `state`, `code_challenge`, `iss`, `code_verifier`, `aud`, `cnf.jkt`, rotated `refresh_token` — exists to slam shut a specific, historically exploited security hole. Master these nine micro-steps, and you will be able to design, debug, and security-review any modern OAuth 2.1 or OpenID Connect system on sight.

<p class="mfig-source-note"><span class="mfig-source-label">VERIFIED CANONICAL REFERENCES</span> <a href="https://oauth.net/2.1/">OAuth 2.1 (oauth.net)</a> · <a href="https://github.com/oauth-wg/oauth-v2-1">IETF WG Draft: draft-ietf-oauth-v2-1-17 (Oct 31, 2026)</a> · <a href="https://www.rfc-editor.org/rfc/rfc6749">RFC 6749 (OAuth 2.0)</a> · <a href="https://www.rfc-editor.org/rfc/rfc6750">RFC 6750 (Bearer Tokens)</a> · <a href="https://www.rfc-editor.org/rfc/rfc7636">RFC 7636 (PKCE)</a> · <a href="https://www.rfc-editor.org/rfc/rfc7662">RFC 7662 (Token Introspection)</a> · <a href="https://www.rfc-editor.org/rfc/rfc8252">RFC 8252 (Native Apps)</a> · <a href="https://www.rfc-editor.org/rfc/rfc8414">RFC 8414 (AS Metadata)</a> · <a href="https://www.rfc-editor.org/rfc/rfc8628">RFC 8628 (Device Grant)</a> · <a href="https://www.rfc-editor.org/rfc/rfc8693">RFC 8693 (Token Exchange)</a> · <a href="https://www.rfc-editor.org/rfc/rfc8705">RFC 8705 (mTLS)</a> · <a href="https://www.rfc-editor.org/rfc/rfc9068">RFC 9068 (JWT Access Tokens)</a> · <a href="https://www.rfc-editor.org/rfc/rfc9126">RFC 9126 (PAR)</a> · <a href="https://www.rfc-editor.org/rfc/rfc9207">RFC 9207 (AS Issuer ID)</a> · <a href="https://www.rfc-editor.org/rfc/rfc9449">RFC 9449 (DPoP)</a> · <a href="https://www.rfc-editor.org/rfc/rfc9700">RFC 9700 (Security BCP / BCP 240)</a> · <a href="https://www.rfc-editor.org/rfc/rfc10017">RFC 10017 (Browser-Based Apps / BCP 212)</a> · <a href="https://openid.net/specs/openid-connect-core-1_0.html">OpenID Connect Core 1.0</a></p>

<script defer src="/js/oauth-2-1-demo.js"></script>
