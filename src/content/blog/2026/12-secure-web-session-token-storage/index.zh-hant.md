---
title: "關於安全的儲存網頁登入 Session Token：NIST SP 800-63B-4、NIST IR 8587、OWASP ASVS、RFC 10017 BFF 與 ISO 27001:2022 實戰指南"
description: "依據 NIST SP 800-63B-4、NIST IR 8587、OWASP ASVS 5.0、IETF RFC 10017（BFF）與 ISO/IEC 27001:2022，全面解析網頁登入 Session Token 的熵值產生、HttpOnly Cookie 隔離、有狀態生命週期撤銷與 TypeScript/Bun 實作。"
pubDate: 2026-12-09T14:52:34+01:00
category: "Security"
tags: ["Session Management", "OWASP", "NIST", "OAuth 2.0", "BFF", "Cookies", "ISO 27001", "Web Security"]
keywords: ["網頁 Session Token 安全", "NIST SP 800-63B-4", "NIST IR 8587", "OWASP ASVS 5.0", "RFC 10017 BFF 架構", "ISO 27001:2022", "HttpOnly Cookie 隔離", "有狀態撤銷機制", "資訊安全工程師", "Web 安全架構"]
featured: false
author: "Alex.Hsiao"
readTime: "12 min read"
cardImage: "./cover.webp"
cardImageAlt: "關於安全的儲存網頁登入 Session Token 文章封面，嵌入 OWASP、NIST 與 IETF RFC Editor 官方標誌，涵蓋 NIST SP 800-63B-4、NIST IR 8587、OWASP ASVS 5.0、RFC 10017 BFF 與 ISO/IEC 27001:2022"
---

# 關於安全的儲存網頁登入 Session Token：NIST SP 800-63B-4、NIST IR 8587、OWASP ASVS、RFC 10017 BFF 與 ISO 27001:2022 實戰指南

在現代單頁式應用（SPA）與微服務架構中，**如何安全地產生、儲存並管理網頁登入後的 Session Token**，直接決定了系統面對跨站腳本攻擊（XSS）、跨站請求偽造（CSRF）、工作階段固定（Session Fixation）與權杖竊取時的防禦底線。將 JWT 或 OAuth 2.0 存取權杖直接寫入 `localStorage` 雖常見於快速開發範本，卻已被多項最新國際資安標準明確列為高風險反模式。本文整合 **NIST SP 800-63B（800-63-4 版）**、**NIST IR 8587**、**OWASP ASVS 5.0**、**OWASP Cheat Sheets**、**IETF RFC 10017（BCP 212）** 與 **ISO/IEC 27001:2022**，提供從架構設計到 TypeScript/Bun 落地的完整工程實戰指南。

<p class="mfig-source-note"><span class="mfig-source-label">主要原始標準文件</span> <a href="https://pages.nist.gov/800-63-4/sp800-63b.html" target="_blank" rel="noopener noreferrer">NIST SP 800-63B (800-63-4): Digital Identity Guidelines — Authentication and Authenticator Management</a> · <a href="https://nvlpubs.nist.gov/nistpubs/ir/2026/NIST.IR.8587.pdf" target="_blank" rel="noopener noreferrer">NIST IR 8587: Protecting Tokens and Assertions from Forgery, Theft, and Misuse</a>（<a href="https://www.cisa.gov/resources-tools/resources/protecting-tokens-and-assertions-forgery-theft-and-misuse" target="_blank" rel="noopener noreferrer">CISA Resource Page</a>） · <a href="https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html" target="_blank" rel="noopener noreferrer">OWASP Session Management Cheat Sheet</a> · <a href="https://asvs.owasp.org/" target="_blank" rel="noopener noreferrer">OWASP Application Security Verification Standard (ASVS)</a> · <a href="https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html" target="_blank" rel="noopener noreferrer">OWASP HTML5 Security Cheat Sheet</a> · <a href="https://www.rfc-editor.org/rfc/rfc10017.html" target="_blank" rel="noopener noreferrer">RFC 10017: OAuth 2.0 for Browser-Based Applications</a></p>

<figure class="mfig">
  <img src="/images/secure-web-session-token-storage/fig01-standards-official-banner.avif" alt="NIST、CISA、OWASP、IETF RFC Editor 與 ISO/IEC 27001:2022 官方標準機構標誌總覽圖" width="1200" height="520" loading="lazy" />
  <figcaption>圖 1：網頁工作階段權杖安全儲存所依據的核心國際標準機構，涵蓋 NIST SP 800-63B-4、NIST IR 8587（與 CISA 共同發布）、OWASP ASVS 5.0 與 Cheat Sheets、IETF RFC 10017（BCP 212）及 ISO/IEC 27001:2022。</figcaption>
</figure>

---

## 一、七大國際標準與安全控制對照表

在著手撰寫認證與工作階段中介軟體（Middleware）之前，架構師與稽核團隊必須先對齊各國際標準對「工作階段識別碼（Session ID）」與「瀏覽器權杖儲存」的具體要求。下表彙整七項權威規範的核心控制條款：

| 國際標準 / 技術文件 | 核心章節 / 版本 | 對網頁 Session Token 與儲存的關鍵要求 |
| :--- | :--- | :--- |
| **NIST SP 800-63B（800-63-4 版）** | Digital Identity Guidelines（Authentication & Authenticator Management） | 認證秘密（Session Secret）須具備至少 **64 bits** 熵值、使用 FIPS 核可的亂數產生器（DRBG），且工作階段必須支援伺服器端逾時與即時撤銷。 |
| **NIST IR 8587（2026/09/15 定稿，與 CISA 共同發布）** | Protecting Tokens and Assertions from Forgery, Theft, and Misuse | 針對權杖偽造、竊取與濫用提出縱深防禦：強調 **Sender-Constrained / 用戶端綁定**（DPoP、mTLS、DBSC）與透過 **SSF / CAEP** 進行即時撤銷訊號傳遞。 |
| **OWASP Session Management Cheat Sheet** | Session ID Properties & Cookie Attributes | Session ID 必須為**不透明（opaque）無意義字串**，至少 **128 bits（16 bytes）** 熵值（實務建議更長）；強制使用 `HttpOnly`、`Secure`、`SameSite` 保護 Cookie。 |
| **OWASP ASVS 5.0** | V3.3（Cookie-based Session）& V7.2–7.4（Session Lifecycle） | V3.3 規定 Cookie 必須具備 `Secure`、`HttpOnly`、`SameSite` 與 `__Host-` 前綴保護；V7.2–7.4 強制登入與權限變更時輪換 Session ID、設定閒置與絕對逾時、登出即作廢。 |
| **OWASP HTML5 Security Cheat Sheet** | Web Storage（`localStorage` / `sessionStorage`） | 明確禁止將 Session Identifier、JWT 或任何敏感認證憑證存入 `localStorage`／`sessionStorage`，因同源下任何 JavaScript（包含 XSS 惡意腳本與第三方套件）皆可直接讀取。 |
| **IETF RFC 10017（BCP 212）** | OAuth 2.0 for Browser-Based Applications（Section 6.1） | 針對瀏覽器單頁式應用（SPA）推薦 **Backend for Frontend（BFF）** 模式：由機密後端用戶端保管 Access Token 與 Refresh Token，瀏覽器僅持有安全的 `HttpOnly` Session Cookie。 |
| **ISO/IEC 27001:2022** | 附錄 A.8.5（安全驗證）與 A.5.15（存取控制） | 要求驗證資訊在傳輸與儲存過程中受到加密與隔離保護，並具備明確的權限撤銷與工作階段終止機制，NIST 與 OWASP 的技術控制可直接作為稽核客觀證據。 |

---

## 二、Token 產生與熵值設計（NIST SP 800-63B-4 與 OWASP）

工作階段管理的第一道防線，在於確保攻擊者無法透過暴力猜測或統計預測推算出有效的 Session ID。

### 1. 熵值下限與密碼學安全亂數產生器（CSPRNG）

- **NIST SP 800-63B（800-63-4 版）** 規範工作階段秘密值至少須包含 **64 bits** 的隨機熵值，並要求採用經過驗證的密碼學安全偽亂數產生器（CSPRNG / FIPS 核可的 DRBG）。
- **OWASP Session Management Cheat Sheet** 則採取更嚴格的工程標準，建議 Session ID 長度至少須達 **128 bits（16 bytes）**，以抵禦大規模分散式暴力枚舉與碰撞攻擊。
- **實務建議（1024 bits / 128 bytes）**：在現代伺服器運算能力下，使用作業系統底層 CSPRNG（如 Linux `getrandom()` 支援的 `crypto.getRandomValues` 或 Node/Bun `node:crypto` 的 `randomBytes(128)`）產生 **1024 bits（128 bytes）** 的不透明（opaque）工作階段識別碼幾乎沒有額外延遲成本，同時能提供充裕的安全邊際。

### 2. 不透明（Opaque / Meaningless）設計原則

無論採用 128 bits 還是 1024 bits，**Session ID 本身必須完全無意義（meaningless）**。切勿將使用者 ID（`userId`）、電子郵件、角色權限（`role: admin`）、登入時間戳記或 IP 位址直接編碼或加密後塞入 Cookie 值中。若將狀態直接放在用戶端憑證（例如無狀態 JWT），一旦權限遭降級或帳號停用，伺服器端將無法在權杖到期前即時阻斷該工作階段。所有使用者身分與授權狀態都應留存在伺服器端受保護的儲存體（如 Redis），瀏覽器端僅持有指向該紀錄的隨機代號。

> [!IMPORTANT]
> 為了防範伺服器端快取（Redis）遭未授權讀取或傾印（Dump）而導致大量有效工作階段遭直接劫持，**伺服器端應僅儲存 Session ID 的單向密碼學雜湊值（例如 SHA-256）作為鍵值（Key）**，而非明文 Session ID。

---

## 三、瀏覽器儲存隔離：`HttpOnly` Cookie vs. Web Storage（OWASP HTML5 與 ASVS V3.3）

在前端工程實作中，最常見的安全誤區是「把登入 Token 存在 `localStorage` 或 `sessionStorage`，再用 `Authorization: Bearer <token>` 送出」。

<figure class="mfig">
  <img src="/images/secure-web-session-token-storage/fig02-cookie-vs-webstorage-xss.svg" alt="XSS 攻擊情境下 Web Storage 與 __Host- HttpOnly Cookie 隔離機制對比圖" width="960" height="480" loading="lazy" />
  <figcaption>圖 2：XSS 攻擊情境下的瀏覽器權杖儲存隔離對比。左側顯示 Web Storage（<code>localStorage</code>／<code>sessionStorage</code>）可被任何同源 JavaScript 直接竊取；右側顯示具備 <code>__Host-</code> 前綴與 <code>HttpOnly</code> 屬性的 Cookie 完全隔離於 DOM 與 JS 執行環境之外。</figcaption>
</figure>

### 1. 為何不可使用 `localStorage`／`sessionStorage`？

依據 **OWASP HTML5 Security Cheat Sheet** 與 **OWASP ASVS 5.0 V3.3**：

1. **完全暴露於 XSS 與第三方腳本**：Web Storage 的設計初衷是跨頁面儲存非敏感 UI 狀態，同源（Same-Origin）下的任何 JavaScript（包含受感染的第三方廣告、分析 SDK、NPM 相依套件或任何一處 XSS 漏洞）皆可透過 `window.localStorage.getItem()` 直接讀取並外傳 Token。
2. **缺乏 Path 與屬性隔離**：Web Storage 僅以 Origin（`scheme + host + port`）為邊界，無法設定 `HttpOnly`、`Secure` 或路徑限縮（`Path`），更無法享有瀏覽器內建的 Cookie 前綴保護。

### 2. `__Host-` 前綴與嚴格 Cookie 屬性組合

相對地，將 Session ID 存放於具備完整安全屬性的 Cookie 中，即使網站不幸發生 XSS，攻擊者也無法透過 `document.cookie` 讀取 Session ID 本體（雖然仍須搭配 CSP 與輸出編碼來防範在瀏覽器內代發請求）。依據 **OWASP ASVS 5.0 V3.3**，生產環境應設定以下五項屬性：

- **`__Host-` 前綴（例如 `__Host-sid`）**：強制瀏覽器驗證該 Cookie **必須同時滿足** `Secure`、**不可設定 `Domain` 屬性**（鎖定於精確的主機來源，防止子網域覆寫或 Cookie Tossing 攻擊），且 **`Path=/`**。
- **`HttpOnly`**：完全禁止 JavaScript（`document.cookie`）存取該 Cookie。
- **`Secure`**：僅允許透過加密的 HTTPS 連線傳輸，杜絕明文 HTTP 竊聽。
- **`SameSite=Lax`（或高敏感操作採 `Strict`）**：有效阻擋絕大多數跨站請求偽造（CSRF）攻擊；`Lax` 可保留外部連結導回網站時的正常登入體驗，同時阻擋跨站 `POST`、XHR 與 `fetch` 夾帶 Cookie。
- **`Path=/`**：配合 `__Host-` 前綴要求，確保 Cookie 範圍明確且不會被低權限子路徑的 Cookie 遮蔽。

---

## 四、SPA 與 OAuth 2.0 的 BFF 架構（IETF RFC 10017 第 6.1 節）

當現代前端採用 React、Vue、Astro 或其他 SPA 框架，並透過 OAuth 2.0 / OIDC 向身分提供者（IdP）取得 Access Token 與 Refresh Token 時，**瀏覽器本身屬於公開用戶端（Public Client），不具備安全保管長效權杖的能力**。

<figure class="mfig">
  <img src="/images/secure-web-session-token-storage/fig03-bff-oauth-session-architecture.svg" alt="IETF RFC 10017 (BCP 212) 第 6.1 節 Backend-for-Frontend (BFF) OAuth 2.0 工作階段架構圖" width="960" height="500" loading="lazy" />
  <figcaption>圖 3：依據 IETF RFC 10017（BCP 212）第 6.1 節設計的後端代理前端（BFF）架構。瀏覽器 SPA 僅持有 <code>__Host-sid</code> <code>HttpOnly</code> Cookie；OAuth 2.0 Access Token 與 Refresh Token 全數留存於信任邊界內的機密用戶端（BFF）與加密工作階段儲存體。</figcaption>
</figure>

依據 **IETF RFC 10017（OAuth 2.0 for Browser-Based Applications，同時為 BCP 212）第 6.1 節**，最推薦的安全實作模式為 **後端代理前端（Backend for Frontend, BFF）**：

1. **將 OAuth 權杖隔離於信任邊界之後**：由與前端同源（Same-Origin）的 BFF 伺服器扮演 OAuth 2.0 **機密用戶端（Confidential Client）**，向 Authorization Server 執行 Authorization Code Flow + PKCE 並保管 `client_secret`（或私鑰 JWT 斷言）。
2. **瀏覽器端零 OAuth 權杖**：BFF 取得 Access Token 與 Refresh Token 後，將其加密儲存於後端工作階段資料庫（如 Redis），並僅簽發一個不透明的 `__Host-sid` `HttpOnly` Cookie 給瀏覽器。
3. **API 代理轉發與權杖自動刷新**：前端 SPA 呼叫 `/api/*` 時僅自動夾帶 Cookie；BFF 驗證工作階段後，於後端取出對應的 Access Token（必要時靜默使用 Refresh Token 換發），以 `Authorization: Bearer` 轉發至下游資源伺服器（Resource Server）。即使前端遭遇 XSS，攻擊者也無法直接偷走長效的 Refresh Token 在外部裝置重放。

---

## 五、有狀態生命週期、用戶端綁定與快速撤銷（NIST IR 8587、SP 800-63B-4、ASVS V7.2–7.4）

發放安全的 Cookie 只是起點；一個合規的工作階段系統必須完整管控從產生、輪換、綁定到撤銷的全生命週期。

<figure class="mfig">
  <img src="/images/secure-web-session-token-storage/fig04-session-token-lifecycle-revocation.svg" alt="有狀態工作階段權杖全生命週期與即時撤銷管線圖，涵蓋發放、輪換、用戶端綁定與 SSF/CAEP 撤銷" width="960" height="480" loading="lazy" />
  <figcaption>圖 4：整合 NIST SP 800-63B-4、NIST IR 8587 與 OWASP ASVS 5.0（V7.2–7.4）的有狀態工作階段生命週期與撤銷管線，涵蓋 CSPRNG 發放、權限變更輪換、DPoP/mTLS/DBSC 用戶端綁定與 SSF/CAEP 快速撤銷。</figcaption>
</figure>

### 1. 工作階段輪換與雙重逾時（OWASP ASVS V7.2–7.4）

- **防範 Session Fixation（輪換機制）**：每當使用者完成登入驗證、進行多重要素驗證（MFA）升級、變更密碼或發生角色權限異動時，伺服器**必須立即作廢舊的 Session ID 並重新產生全新的 1024-bit Session ID**。
- **閒置逾時（Idle Timeout）與絕對逾時（Absolute Timeout）**：
  - 每次有效請求可刷新「閒置逾時」（例如一般系統 15–30 分鐘；高風險金融系統依 NIST AAL2/AAL3 要求更短）。
  - 無論使用者是否持續操作，皆須強制執行「絕對逾時」（例如 8–24 小時），時間一到即強制重新驗證，限制權杖遭竊後的有效攻擊窗口。
- **登出即刻作廢**：使用者點擊登出時，伺服器端必須從儲存體刪除該 Session 紀錄，並下發 `Max-Age=0` 清除瀏覽器 Cookie。

### 2. 用戶端綁定與快速撤銷訊號（NIST IR 8587，2026 年 9 月定稿）

由 NIST 與 CISA 共同發布、並於 **2026 年 9 月 15 日** 定稿的 **NIST IR 8587（Protecting Tokens and Assertions from Forgery, Theft, and Misuse）** 進一步指出，單靠「持票人權杖（Bearer Token）」已不足以應對惡意程式竊取裝置 Cookie（Infostealer Malware）的威脅，系統應逐步導入以下兩項進階防護：

1. **Sender-Constrained / 用戶端綁定（Client Binding）**：
   - 在後端與服務間（或 BFF 與資源伺服器間）採用 **DPoP（Demonstrating Proof-of-Possession，RFC 9449）** 或 **mTLS（Mutual TLS，RFC 8705）**，將權杖與用戶端持有的非對稱金鑰綁定，使單純複製出的權杖無法在其他環境重放。
   - 在瀏覽器層，評估導入 **DBSC（Device Bound Session Credentials）**，將工作階段續期與裝置硬體安全模組（TPM / Secure Enclave）綁定，即使本地 Cookie 遭惡意程式竊取，攻擊者也無法在遠端裝置續期。
2. **即時撤銷與共用訊號框架（SSF / CAEP）**：
   - 依據 **NIST IR 8587** 與 **OpenID Shared Signals Framework (SSF) / Continuous Access Evaluation Profile (CAEP)**，當 IdP 偵測到帳號密碼外洩、裝置風險升高或管理員停用帳號時，應主動向 BFF 與各依賴方推播撤銷事件，於秒級內清除伺服器端工作階段紀錄，而非被動等待權杖自然過期。

---

## 六、TypeScript / Bun 實作範例與 ISO/IEC 27001:2022 稽核對照

以下以 **TypeScript / Bun** 示範符合上述所有標準的核心工作階段服務實作：採用 `randomBytes(128)`（1024 bits）產生不透明 Session ID、以 SHA-256 雜湊作為 Redis 儲存鍵、實作防固定攻擊的輪換（Rotation）與即時撤銷，並輸出嚴格的 `__Host-sid` Cookie 標頭。

```typescript
import { randomBytes, createHash } from "node:crypto";

export interface SessionRecord {
  userId: string;
  roles: string[];
  createdAt: number;
  lastActivityAt: number;
  absoluteExpiresAt: number;
}

export interface SessionStore {
  get(hashedKey: string): Promise<SessionRecord | null>;
  set(hashedKey: string, record: SessionRecord, ttlSeconds: number): Promise<void>;
  del(hashedKey: string): Promise<void>;
}

const SESSION_BYTES = 128; // 1024 bits（遠高於 NIST 64-bit 與 OWASP 128-bit 最低要求）
const IDLE_TTL_SEC = 30 * 60; // 閒置逾時：30 分鐘
const ABSOLUTE_TTL_SEC = 12 * 60 * 60; // 絕對逾時：12 小時
const COOKIE_NAME = "__Host-sid"; // 強制 Secure、Path=/、無 Domain

/** 將明文 Session ID 雜湊為儲存鍵，避免伺服器端快取外洩導致明文權杖曝光 */
function hashSessionId(rawToken: string): string {
  return createHash("sha256").update(rawToken, "utf8").digest("hex");
}

/** 使用 OS CSPRNG 產生不透明（Opaque）無意義工作階段識別碼 */
function generateOpaqueSessionId(): string {
  return randomBytes(SESSION_BYTES).toString("base64url");
}

/** 組合符合 OWASP ASVS 5.0 V3.3 規範的 Set-Cookie 標頭 */
export function buildSessionCookie(rawToken: string, maxAgeSec = IDLE_TTL_SEC): string {
  return [
    `${COOKIE_NAME}=${rawToken}`,
    "Path=/",
    `Max-Age=${maxAgeSec}`,
    "HttpOnly",
    "Secure",
    "SameSite=Lax",
  ].join("; ");
}

/** 組合登出清除 Cookie 標頭 */
export function buildClearSessionCookie(): string {
  return `${COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;
}

export class SecureSessionService {
  constructor(private readonly store: SessionStore) {}

  /** 建立新工作階段（例如登入成功後呼叫） */
  async createSession(userId: string, roles: string[]): Promise<{ rawToken: string; cookie: string }> {
    const now = Math.floor(Date.now() / 1000);
    const rawToken = generateOpaqueSessionId();
    const key = hashSessionId(rawToken);

    const record: SessionRecord = {
      userId,
      roles,
      createdAt: now,
      lastActivityAt: now,
      absoluteExpiresAt: now + ABSOLUTE_TTL_SEC,
    };

    await this.store.set(key, record, IDLE_TTL_SEC);
    return { rawToken, cookie: buildSessionCookie(rawToken, IDLE_TTL_SEC) };
  }

  /** 驗證工作階段並檢查雙重逾時（閒置 + 絕對） */
  async verifyAndTouch(rawToken: string): Promise<SessionRecord | null> {
    if (!rawToken || rawToken.length < 32) return null;
    const key = hashSessionId(rawToken);
    const record = await this.store.get(key);
    if (!record) return null;

    const now = Math.floor(Date.now() / 1000);
    if (now >= record.absoluteExpiresAt || now - record.lastActivityAt >= IDLE_TTL_SEC) {
      await this.store.del(key);
      return null;
    }

    // 計算剩餘 TTL（不可超過絕對逾時上限）
    const remainingAbs = record.absoluteExpiresAt - now;
    const nextTtl = Math.min(IDLE_TTL_SEC, remainingAbs);
    record.lastActivityAt = now;
    await this.store.set(key, record, nextTtl);

    return record;
  }

  /** 權限變更或 MFA 升級時輪換 Session ID（防禦 Session Fixation） */
  async rotateSession(oldRawToken: string, updatedRoles?: string[]): Promise<{ rawToken: string; cookie: string } | null> {
    const existing = await this.verifyAndTouch(oldRawToken);
    if (!existing) return null;

    await this.revokeSession(oldRawToken);
    return this.createSession(existing.userId, updatedRoles ?? existing.roles);
  }

  /** 登出或收到 SSF/CAEP 事件時立即於伺服器端撤銷 */
  async revokeSession(rawToken: string): Promise<void> {
    if (!rawToken) return;
    await this.store.del(hashSessionId(rawToken));
  }
}
```

### ISO/IEC 27001:2022 稽核證據對照

當組織進行 **ISO/IEC 27001:2022** 資訊安全管理系統（ISMS）外部稽核時，稽核員通常會針對 **附錄 A.8.5（安全驗證，Secure authentication）** 與 **附錄 A.5.15（存取控制，Access control）** 檢視技術落實證據。團隊可直接將上述架構與設定轉化為標準化稽核佐證：

1. **不可預測性與機密性（對應 A.8.5）**：提供 `generateOpaqueSessionId()` 使用 FIPS/OS CSPRNG（1024-bit 熵值）與 `hashSessionId()` 的程式碼紀錄，搭配 TLS 傳輸強制與 `__Host-` + `HttpOnly` + `Secure` 的 HTTP 回應標頭截圖，證明驗證秘密值在產生、傳輸與瀏覽器儲存階段皆受保護。
2. **可撤銷性與生命週期管控（對應 A.5.15）**：提供有狀態工作階段儲存體（Redis）結構說明、登入/權限異動時的 `rotateSession()` 測試紀錄、閒置與絕對逾時參數組態，以及登出或帳號停用後 `revokeSession()` 即時阻斷既有 Cookie 重放的驗證報告。

---

## 結語：工程落地檢查清單

1. **禁止將任何認證權杖存入 `localStorage` 或 `sessionStorage`**。
2. **採用 `__Host-sid` Cookie**，並強制設定 `Secure`、`HttpOnly`、`SameSite=Lax`（或 `Strict`）與 `Path=/`。
3. **SPA 結合 OAuth 2.0 一律採用 BFF（RFC 10017 第 6.1 節）**，讓 Access Token 與 Refresh Token 永遠留在後端信任邊界內。
4. **使用 CSPRNG 產生至少 128 bits（建議 1024 bits）的不透明 Session ID**，並在伺服器端以 SHA-256 雜湊鍵儲存狀態。
5. **落實登入/提權輪換、閒置與絕對雙重逾時，以及登出/風險事件即時撤銷**，並進一步規劃 DPoP、mTLS、DBSC 與 SSF/CAEP 用戶端綁定防護。

<p class="mfig-source-note"><span class="mfig-source-label">參考標準與原始連結彙整</span> <a href="https://pages.nist.gov/800-63-4/sp800-63b.html" target="_blank" rel="noopener noreferrer">NIST SP 800-63B (800-63-4): Digital Identity Guidelines — Authentication and Authenticator Management</a> · <a href="https://nvlpubs.nist.gov/nistpubs/ir/2026/NIST.IR.8587.pdf" target="_blank" rel="noopener noreferrer">NIST IR 8587: Protecting Tokens and Assertions from Forgery, Theft, and Misuse</a>（<a href="https://www.cisa.gov/resources-tools/resources/protecting-tokens-and-assertions-forgery-theft-and-misuse" target="_blank" rel="noopener noreferrer">CISA Resource Page</a>） · <a href="https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html" target="_blank" rel="noopener noreferrer">OWASP Session Management Cheat Sheet</a> · <a href="https://asvs.owasp.org/" target="_blank" rel="noopener noreferrer">OWASP Application Security Verification Standard (ASVS)</a> · <a href="https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html" target="_blank" rel="noopener noreferrer">OWASP HTML5 Security Cheat Sheet</a> · <a href="https://www.rfc-editor.org/rfc/rfc10017.html" target="_blank" rel="noopener noreferrer">RFC 10017: OAuth 2.0 for Browser-Based Applications</a></p>
