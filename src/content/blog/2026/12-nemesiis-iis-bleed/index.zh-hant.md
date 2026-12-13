---
title: "NemesIIS (CVE-2026-142748) 與 IIS2Bleed (CVE-2026-145705) 白話深度解析：漏洞原理、GitHub PoC 拆解與完整專有名詞指南"
description: "以人人都能聽懂的白話比喻結合完整技術細節，深度拆解 2026 年 12 月 Windows IIS 重大漏洞危機：NemesIIS (CVE-2026-142748)、IIS2Bleed (CVE-2026-145705) 與 CVE-2026-105519，涵蓋 CodeDom 與 HTTP.sys 攻擊鏈、GitHub PoC 與防禦工具實測分析、木馬化假 PoC 警訊、修補清單與完整專有名詞解釋表。"
pubDate: 2026-12-13T05:29:41+01:00
category: "Security"
tags: ["IIS", "ASP.NET", "NemesIIS", "IIS2Bleed", "CVE-2026-142748", "CVE-2026-145705", "Windows Security", "RCE"]
keywords: ["NemesIIS CVE-2026-142748 漏洞解析", "IIS2Bleed CVE-2026-145705", "IIS Bleed HTTP.sys 記憶體洩漏", "CVE-2026-105519 路徑繞過", "ASP.NET CodeDom VBCodeGenerator 注入", "ExternalSource 編譯器指令逃逸", "三點路徑正規化 triple-dot", "Cookieless Session 網址重寫", "HTTP.sys 越界讀取 CWE-125", "HTTP/2 HTTP/3 多重位元組範圍請求", "web.config machineKey 外洩", "ViewState 反序列化 RCE", "w3wp.exe IIS 背景工作處理序", "NemesIIS GitHub PoC 研究", "假 PoC 木馬警告", "IIS2heal PowerShell 修復工具", "CISA KEV 2026 年 12 月", "輪替 ASP.NET machineKey", "Classic ASP.NET 與 ASP.NET Core 差異", "Windows Server IIS 安全加固"]
featured: false
author: "Alex.Hsiao"
readTime: "15 分鐘閱讀"
cardImage: ./cover.webp
cardImageAlt: "解析 Windows IIS 重大漏洞 NemesIIS (CVE-2026-142748) 與 IIS2Bleed (CVE-2026-145705) 攻擊鏈的專題封面"
---

# NemesIIS (CVE-2026-142748) 與 IIS2Bleed (CVE-2026-145705) 白話深度解析：漏洞原理、GitHub PoC 拆解與完整專有名詞指南

2026 年 12 月初，微軟 **IIS（Internet Information Services）** 網頁伺服器迎來了近年最嚴峻的一週。在微軟 12 月例行修補（Patch Tuesday）前後，兩個高危漏洞——**NemesIIS（`CVE-2026-142748`）** 與 **IIS2Bleed / IIS Bleed（`CVE-2026-145705`）**——連同已被野外積極利用的伴隨漏洞 **`CVE-2026-105519`**，讓完全預設安裝、甚至沒有放任何自訂網站程式的 Windows Server，面臨免登入即可**遠端執行任意程式碼（RCE）**、加密金鑰外洩與勒索軟體入侵的風險。

即使你不是專職資安研究員——無論你是後端開發者、維運工程師，或單純想搞懂「為什麼大家都在緊急更新 `.NET Framework` 並重開機」的技術人——本文都會先用**日常生活的白話比喻**講清楚問題本質，再帶你看懂完整的攻擊鏈、實際檢視 GitHub 上的公開 PoC 與防禦工具（同時提醒假冒 PoC 的木馬陷阱），並在文末附上**完整的專有名詞解釋表**。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://www.slcyber.io/research/nemesiis" target="_blank" rel="noopener noreferrer">NemesIIS: Pre-Authentication Remote Code Execution in Microsoft IIS and ASP.NET Framework</a> · <a href="https://www.huntress.com/blog/nemesiis-exploitation-iis-aspnet" target="_blank" rel="noopener noreferrer">Exploitation of NemesIIS (CVE-2026-142748) Targets IIS Servers Running ASP.NET</a> · <a href="https://unit42.paloaltonetworks.com/nemesiis-cve-2026-142748/" target="_blank" rel="noopener noreferrer">NemesIIS: Critical Unauthenticated Vulnerabilities in Microsoft IIS, ASP.NET Actively Exploited (Updated Dec 12)</a> · <a href="https://orca.security/resources/blog/iis2bleed-windows-http-sys-flaw-chains-memory-leak-into-unauthenticated-rce-on-iis-servers/" target="_blank" rel="noopener noreferrer">IIS2Bleed CVE-2026-145705: HTTP.sys Leak to RCE</a> · <a href="https://www.microsoft.com/en-us/security/blog/2026/12/11/critical-asp-net-iis-vulnerabilities-exploitation-mitigation-microsoft-defender-guidance/" target="_blank" rel="noopener noreferrer">Critical ASP.NET and IIS vulnerabilities: Exploitation, mitigation, and Microsoft guidance</a></p>

<figure class="mfig">
  <img src="/images/nemesiis-iis-bleed/fig01-nemesiis-official.avif" alt="Searchlight Cyber 官方發布的 NemesIIS (CVE-2026-142748) 研究視覺圖" loading="lazy" />
  <figcaption>圖 1 — Searchlight Cyber 揭露的 NemesIIS（<code>CVE-2026-142748</code>），為影響 IIS 上傳統 ASP.NET（.NET Framework）的 CVSS 9.8 認證前遠端程式碼執行漏洞。來源：<a href="https://www.slcyber.io/research/nemesiis" target="_blank" rel="noopener noreferrer">slcyber.io/research/nemesiis</a>。</figcaption>
</figure>

---

## 1. 白話導讀：用兩種日常場景聽懂這兩個漏洞

在進入編譯器指令與核心驅動程式之前，先把 Windows IIS 伺服器想像成一間忙碌的餐廳廚房：

- **NemesIIS（`CVE-2026-142748`）就像是「把顧客地址直接抄進食譜裡的糊塗店員」**
  當有人向傳統 **Classic ASP.NET**（舊版 .NET Framework 網頁引擎，**不包含**現代的 ASP.NET Core）請求一個網頁時，伺服器會在執行當下把網頁動態編譯成暫存程式。為了方便日後除錯，程式碼產生器會把「檔案路徑」寫進食譜旁邊的備註欄裡，就像在食譜空白處抄下顧客地址一樣。
  問題在於，攻擊者只要送出一個特製網址，裡面夾帶舊式資料夾捷徑（`...` 三點路徑）、無 Cookie 工作階段標記（`/(S(...))/`），以及彎引號、隱形 Unicode 換行符號（`U+2028`）等特殊字元。伺服器的過濾器沒認出這些字元，導致網址後半段**直接衝出備註欄，變成真正的食譜步驟（VB.NET 程式碼）**，伺服器隨即現場編譯並執行它。整個過程不需要帳號密碼，也不需要網站上有任何自訂程式碼。

- **IIS2Bleed / IIS Bleed（`CVE-2026-145705`）就像是「從經理桌上撕錯邊界的帳單收據」**
  任何網路請求在進入 ASP.NET 之前，都會先經過 **`HTTP.sys`**——這是 Windows 核心層（Kernel-mode）的高速網路驅動程式，負責收發封包與快取檔案。當訪客透過 **HTTP/2 或 HTTP/3** 發出「多重位元組範圍請求」（就像向店員索取目錄的第 2–4 頁與第 8–10 頁）時，`HTTP.sys` 算錯了讀取邊界，多讀了**相鄰的核心記憶體**並直接回傳給對方。
  為什麼洩漏記憶體這麼致命？因為 `HTTP.sys` 的快取裡常常躺著網站的核心設定檔 `web.config`——裡面存著資料庫密碼以及伺服器的加密金鑰 **`<machineKey>`**。一旦金鑰被偷走，攻擊者就能自己偽造合法的 **ViewState** 簽章，把惡意程式直接送進伺服器執行。

### 2026 年 12 月 IIS 三大漏洞快速對照表

| 漏洞名稱 | NemesIIS（`CVE-2026-142748`） | IIS2Bleed / IIS Bleed（`CVE-2026-145705`） | 伴隨漏洞（`CVE-2026-105519`） |
| :--- | :--- | :--- | :--- |
| **漏洞類型** | 程式碼注入（CWE-94） | 越界讀取（CWE-125）→ 串聯成 RCE | 路徑等價授權繞過（Path Equivalence） |
| **受影響層級** | 傳統 ASP.NET（`System.Web.dll` / `CodeDom`） | Windows 核心（`HTTP.sys`）經由 HTTP/2 與 HTTP/3 | IIS / ASP.NET 表單驗證與 `<authorization>` 規則 |
| **CVSS 評分** | **9.8（重大）** | 單獨 **7.5（高危）** / 串聯 RCE 可達 **~9.8** | **8.1（高/重大）** |
| **是否需登入** | 否（認證前即可攻擊） | 否（認證前即可攻擊） | 否（認證前即可攻擊） |
| **ASP.NET Core 受影響嗎？** | **不受影響**（僅限 `.NET Framework` 3.5、4.6.2–4.8.1） | **若透過 HTTP/2 或 HTTP/3 經由 `HTTP.sys` 提供服務則會洩漏記憶體** | **不受影響**（僅限傳統 ASP.NET 表單驗證） |
| **修補方式** | 12/8 **.NET Framework** 安全更新 + **重新開機** | 12/8 **Windows OS** 累積更新 + **重新開機** | 12/10 **Windows OOB 緊急更新** + **重新開機** |

---

## 2. 拆解 NemesIIS（`CVE-2026-142748`）：三段式認證前 RCE 攻擊鏈

由 Searchlight Cyber 研究員 **Adam Kues** 揭露（並與 OpenAI 共同通報）的 NemesIIS，最驚人之处在於**一台完全空白、剛裝好 IIS 預設網站（Default Web Site）的伺服器就能被攻破**。單一 HTTP `GET` 請求就會觸發以下三個環節：

<figure class="mfig">
  <img src="/images/nemesiis-iis-bleed/fig03-nemesiis-chain-zh-hant.svg" alt="NemesIIS (CVE-2026-142748) 三階段認證前 RCE 攻擊鏈架構圖，從 HTTP GET 請求到 w3wp.exe 執行" loading="lazy" />
  <figcaption>圖 2 — NemesIIS（<code>CVE-2026-142748</code>）攻擊鏈：結合舊式三點（<code>...</code>）路徑正規化、Cookieless 工作階段重寫，以及 <code>CodeDom</code> 內 <code>VBCodeGenerator</code> 編譯器指令逃逸。</figcaption>
</figure>

### 第一步：利用三點（`...`）路徑正規化逃出網站根目錄
正常情況下，網頁伺服器會把請求鎖死在網站根目錄（例如 `C:\inetpub\wwwroot`），即使輸入 `../../../` 也無法往上爬進 `C:\Windows\`。但在 `.NET Framework` 採用舊式路徑處理時（例如 `targetFramework` 低於 `4.6.2` 或啟用 `Switch.System.IO.UseLegacyPathHandling=true`——而預設沒有特別設定的 IIS 網站正是如此），舊式路徑正規化會誤判連續三點（`...`）與深層路徑，讓攻擊者成功跳出 `wwwroot`，直接指向 Windows 系統內建於 `C:\Windows\WinSxS\` 元件庫裡的**原廠預設 `.aspx` 頁面**（例如內建的管理或遠端桌面網頁元件）。

### 第二步：透過 Cookieless Session 網址重寫夾帶 Payload
傳統 ASP.NET 為了支援早期不開 Cookie 的瀏覽器，提供了一種把 Session ID 塞進網址的 **Cookieless Session** 機制，格式長得像 `/(S(sessionid))/` 或 `/(X(...))/`。當 IIS 與 ASP.NET 的網址重寫模組同時處理這個標記與三點路徑時，路徑與查詢字串的解析落差會把攻擊者塞進網址的文字原封不動帶進動態編譯流程，繞過靜態檔案檢查。

### 第三步：打破 `VBCodeGenerator` 的 `#ExternalSource` 編譯器指令
當 ASP.NET 首次執行某個 `.aspx` 頁面時，**`BuildManager`** 會呼叫 **`CodeDom`** 動態產生 C# 或 VB.NET 暫存原始碼並編譯成記憶體中的 DLL。為了讓編譯錯誤能對應回原本的檔案行號，VB.NET 程式碼產生器（`VBCodeGenerator.GenerateLinePragmaStart`）會把檔案路徑包在編譯器指令裡：

```vb
#ExternalSource("C:\inetpub\wwwroot\...\attacker_payload.aspx", 1)
```

由於 `VBCodeGenerator` 沒有徹底擋掉非標準引號與 Unicode 換行字元，攻擊者在網址路徑中放入**彎引號（Curly Quotes）**與 **`U+2028`（行分隔符）**，就能逃離 `#ExternalSource("...")` 的字串框框。接在後面的網址文字隨即被當成合法的 **VB.NET 程式碼**——通常寫進頁面的 `Shared Sub New()` 型別初始化函式中，讓類別一載入就立刻以 **`w3wp.exe`** 背景工作處理序的身分執行任意指令。

> **微軟修補機制：** 在 2026 年 12 月 8 日的 `.NET Framework` 更新中，微軟強化了 `CodeDom.CodeLinePragma.SanitizePragmaFileName()`，直接拒絕不安全字元與控制／行分隔符號，並收緊了路徑後綴檢查。

---

## 3. 拆解 IIS2Bleed（`CVE-2026-145705`）：從 `HTTP.sys` 記憶體洩漏到 RCE

單看 CVSS 評分，微軟將 **IIS2Bleed（`CVE-2026-145705`）** 列為 **7.5 分（資訊洩漏）**；但 **Orca Security**、**HWG Sababa** 與 **Equixly** 等團隊接連證實，在真實 ASP.NET 環境中，它可以一路串聯成**免登入 RCE**。

<figure class="mfig">
  <img src="/images/nemesiis-iis-bleed/fig02-iis2bleed-official.avif" alt="Orca Security 官方發布的 IIS2Bleed (CVE-2026-145705) 研究視覺圖" loading="lazy" />
  <figcaption>圖 3 — Orca Security 展示 IIS2Bleed（<code>CVE-2026-145705</code>）如何將核心層 <code>HTTP.sys</code> 的記憶體洩漏，透過竊取 <code>machineKey</code> 轉化為認證前 RCE。來源：<a href="https://orca.security/resources/blog/iis2bleed-windows-http-sys-flaw-chains-memory-leak-into-unauthenticated-rce-on-iis-servers/" target="_blank" rel="noopener noreferrer">orca.security</a>。</figcaption>
</figure>

<figure class="mfig">
  <img src="/images/nemesiis-iis-bleed/fig04-iis2bleed-chain-zh-hant.svg" alt="IIS2Bleed (CVE-2026-145705) 攻擊鏈架構圖，從 HTTP/2 或 HTTP/3 多重範圍請求到 ViewState RCE" loading="lazy" />
  <figcaption>圖 4 — IIS2Bleed（<code>CVE-2026-145705</code>）提權鏈：利用 <code>HTTP.sys</code> 越界讀取洩漏快取中的 <code>web.config</code> 機密，進而偽造 ViewState 反序列化觸發 RCE。</figcaption>
</figure>

1. **觸發核心層洩漏（`HTTP.sys`）：** 這個漏洞位於 Windows 核心驅動程式 `HTTP.sys`，且**僅能透過 HTTP/2 或 HTTP/3 觸發**（HTTP/1.1 不受影響）。攻擊者送出特製的**多重位元組範圍請求（Multipart Byte-Range Requests）**，使 `HTTP.sys` 計算範圍數量時發生越界讀取（CWE-125），把相鄰的核心堆積記憶體直接吐回 HTTP 回應中。
2. **撈取 `web.config` 與 `<machineKey>`：** 由於 `HTTP.sys` 會快取檔案與回應內容，反覆請求就有機會撈出快取裡 `web.config` 的片段——包含資料庫連線密碼，以及 ASP.NET 用來簽章加密的 **`<machineKey>`**（`validationKey` 與 `decryptionKey`）。
3. **偽造 ViewState 達成 RCE：** 傳統 ASP.NET WebForms 依賴隱藏欄位 `__VIEWSTATE` 保存頁面狀態，並靠 `<machineKey>` 驗證真偽。一旦攻擊者拿到 `<machineKey>`，就能自己簽發惡意序列化 Payload，送到任意 `.aspx` 頁面觸發 ViewState 反序列化，在 `w3wp.exe` 內執行任意程式碼。

*（補充：同一週緊急修補的第三個漏洞 **`CVE-2026-105519`** [CVSS 8.1，已被列入 CISA KEV 清單] 則是路徑等價授權繞過漏洞，讓未登入者繞過 ASP.NET 表單驗證與 `<authorization>` 存取限制。微軟於 **2026 年 12 月 10 日** 發布緊急頻外更新 [OOB]，同時修補了 `CVE-2026-105519` 與 12 月 8 日的 `IIS2Bleed`——但**不會**修補 `NemesIIS`，`NemesIIS` 仍須另行安裝 `.NET Framework` 更新。）*

---

## 4. 公開 GitHub PoC、防禦工具實測分析，以及「假 PoC 木馬」陷阱

漏洞公開後，GitHub 上迅速出現多個相關專案。我們實際檢視了以下三個代表性儲存庫的內容，整理其原理與用途（僅作防禦與教育解析，不提供武器化惡意腳本）：

### 已驗證的公開 PoC 與防禦工具

- **`dinosn/CVE-2026-142748`**（`github.com/dinosn/CVE-2026-142748`）：僅使用 Python 標準函式庫的驗證型 PoC（`poc.py`）。它不執行系統指令，而是向預設 IIS 站台發送 `GET` 請求，透過 `Shared Sub New` 印出無害標記 `NEMESIIS-RCE:<hostname>` 並回傳 `X-NemesIIS: <nonce>` 標頭。該專案的實驗室測試矩陣揭示了幾項關鍵行為：
  - Windows Server 2016、2019、2022、2025 的**預設 IIS 站台**皆可直接觸發。
  - 若網站明確設定了 `<httpRuntime targetFramework="4.8" />`、`<compilation defaultLanguage="c#" />`、`<compilation debug="true" />` 或 Classic 管線模式，該 PoC 在測試中未成功觸發——但**這絕不能取代官方修補**。
  - **已終止支援系統警訊：** Windows Server 2012 R2（及 2008 R2 / Windows 7 / 8.1）**不會獲得微軟官方修補**，舊機型上的 RD Web Access 或 PowerShell Web Access 頁面仍完全暴露在風險中。
- **`Lulztigre/nemesiis-CVE-2026-142748`**（`github.com/Lulztigre/nemesiis-CVE-2026-142748`）：支援無害檢測模式（`--check`）與指令執行模式（`--command`，透過 `X-Cmd` 標頭或 `--inline` 參數傳遞，並可指定 `--winsxs` 與 `--depth`），驗證了 `.NET Framework 4.x` 舊式路徑處理下利用內建 WinSxS 頁面的可行性。
- **`axoncs/IIS2heal`**（`github.com/axoncs/IIS2heal`）：專為 2026 年 12 月 IIS 三大漏洞打造的開源 PowerShell 防禦與應變工具組（`Secure-IISServer.ps1`）。提供唯讀版本檢查（`Verify-CVE-*.ps1`）、自動從 Microsoft Update Catalog 下載並驗證 SHA-1 雜湊的修補腳本（`Remediate-CVE-*.ps1`）、入侵跡象獵捕（`Find-IISCompromise.ps1`）以及引導式 `<machineKey>` 輪替工具（`Rotate-IISMachineKey.ps1`）。

> [!WARNING]
> **嚴防 GitHub 假冒／木馬化 PoC：** 每當 CVSS 9.8 級重大漏洞爆發，駭客就會在 GitHub 上大量建立假冒的 `CVE-2026-142748` 或 `IIS2Bleed` PoC 儲存庫，在「驗證腳本」或預編譯執行檔中夾帶**竊密木馬（Infostealer）、遠端控制木馬（RAT）或混淆後的惡意 PowerShell/Python 下載器**。**切勿**在公司工作機、跳板機或正式伺服器上直接執行未經逐行審查的網路 PoC；請優先使用原廠發布的檢測腳本或 Suricata/Zeek 偵測規則。

### 野外實戰攻擊鏈與入侵指標（Huntress、Unit 42、Microsoft）
根據 **Huntress**、**Palo Alto Networks Unit 42** 與 **Microsoft** 的遙測數據，12 月 8 日修補發布後 **24 至 48 小時內**即出現大規模自動化掃描：
- **初期偵察：** 被攻破的 `w3wp.exe` 會派生 `cmd.exe` 或 PowerShell，執行 `whoami`、`ipconfig`、`tasklist` 與 `netstat`。
- **持久化與勒索軟體：** 攻擊者隨後植入 `.aspx` Webshell、Cobalt Strike、挖礦程式，甚至部署 **Mallox 勒索軟體**。
- **竊取 `machineKey`：** 駭客積極從 `web.config` 竊取 `machineKey`。**單純安裝修補程式並不會讓已外洩的金鑰失效**，只要曾暴露在未修補狀態，就必須輪替金鑰。

---

## 5. 修補、加固與事件應變檢查清單

1. **兩條修補線缺一不可：**
   - 安裝 **2026 年 12 月 8 日 `.NET Framework` 安全更新**（修補 **NemesIIS / `CVE-2026-142748`**；Windows Server 2016 須同時確認 OS 累積更新與 `.NET 4.8` 更新）。
   - 安裝 **2026 年 12 月 10 日 Windows 緊急頻外累積更新（OOB）**（修補 **`CVE-2026-105519`** 並已包含 12 月 8 日的 **`HTTP.sys` / IIS2Bleed** 修補）。
2. **務必重新啟動伺服器：** 未重開機前，記憶體中的 `.NET` 元件與 `HTTP.sys` 核心驅動程式仍維持舊版漏洞狀態。
3. **輪替 `<machineKey>` 與敏感憑證：** 若對外 IIS 伺服器在 12 月 8 日後曾處於未修補狀態，請假設 `machineKey` 與資料庫連線密碼可能已透過 IIS2Bleed 或 NemesIIS 外洩，立即進行輪替。
4. **獵捕入侵指標（IoC）：**
   - 檢查 EDR／處理程序紀錄中 `w3wp.exe` 是否異常產生 `cmd.exe`、`powershell.exe` 或偵察指令。
   - 檢查 IIS 記錄是否出現 `...`（三點路徑）、`/(S(...))/` 或 `/(X(...))/` 異常請求、`U+2028` 編碼字元，或異常密集的 HTTP/2–HTTP/3 `Range:` 多重範圍請求。
   - 盤點網站目錄與 `Temporary ASP.NET Files` 是否有未授權的 Webshell 或近期異常修改的 `.aspx`／`.ashx` 檔案。

---

## 6. 完整專有名詞解釋表（Terminology Glossary）

為方便跨團隊溝通或後續閱讀原廠資安通報，以下整理本次事件所有關鍵專有名詞的白話與技術定義：

| 專有名詞 | 白話解釋與技術角色 |
| :--- | :--- |
| **IIS（Internet Information Services）** | 微軟內建於 Windows 的網頁伺服器軟體，負責接收 HTTP/HTTPS 連線並託管網站與 Web 應用程式。 |
| **`w3wp.exe`（Worker Process / AppPool）** | IIS 實際執行網站程式碼的 Windows 背景處理序（`IIS Worker Process`），運行在獨立的應用程式集區（AppPool）中；NemesIIS 與 ViewState RCE 皆以此身分執行。 |
| **Classic ASP.NET vs. ASP.NET Core** | **Classic ASP.NET** 建構於舊版 Windows 專屬的 **.NET Framework**（3.5、4.6.2–4.8.1），依賴 `System.Web.dll` 與 `CodeDom`。**ASP.NET Core** 是現代跨平台重寫架構，不使用 `CodeDom` 與舊式路徑處理，因此**不受 NemesIIS 影響**。 |
| **動態執行期編譯與 `CodeDom`** | Classic ASP.NET 能在執行時透過 `BuildManager` 與 **`CodeDom`**（Code Document Object Model）將 `.aspx` 網頁現場轉譯為 C# 或 VB.NET 原始碼並編譯成暫存 DLL。 |
| **編譯器指令（`#ExternalSource`）** | 嵌入在自動產生程式碼中的特殊中繼資料（如 `#ExternalSource("路徑", 行號)`），用來告訴 VB.NET 編譯器出錯時應回報哪個原始檔案與行號。 |
| **路徑正規化與三點（`...`）** | 在檢查權限前將網址路徑標準化（例如解析 `..` 上層目錄）的過程。舊版 `.NET` 處理三點（`...`）序列時存在邏輯落差，讓攻擊者得以跳出網站根目錄並觸及 `C:\Windows\WinSxS\`。 |
| **Cookieless Session（`/(S(...))/`）** | 舊版 ASP.NET 為不支援 Cookie 的瀏覽器設計的功能，把工作階段 ID 直接放在網址中。其網址重寫機制在本次漏洞中被用來夾帶攻擊字元穿透檢查。 |
| **認證前 RCE、CWE-94 與 CVSS 9.8** | **認證前 RCE（Pre-Auth RCE）**指無需登入即可遠端執行任意程式。**CWE-94** 為「程式碼注入」弱點分類編號。**CVSS 9.8**（滿分 10）代表網路可達、免登入、免互動的最高危等級之一。 |
| **`HTTP.sys`（核心模式驅動程式）** | 位於 Windows 作業系統核心層（Kernel-mode）的 HTTP 引擎，負責在請求交給 IIS 前解析 HTTP/1.1、HTTP/2、HTTP/3 流量並進行記憶體快取。 |
| **越界讀取（Out-of-Bounds Read / CWE-125）** | 程式讀取記憶體時超出原本分配的緩衝區邊界，讀到相鄰記憶體的內容。在 **IIS2Bleed（`CVE-2026-145705`）** 中，這會導致核心堆積記憶體外洩。 |
| **HTTP/2 與 HTTP/3 多重位元組範圍請求** | 允許用戶端在單一請求中要求檔案的多個不連續片段（例如 `Range: bytes=0-100, 200-300`）。特製的範圍數量會觸發 `HTTP.sys` 的越界讀取。 |
| **`web.config` 與 `<machineKey>`** | `web.config` 是 ASP.NET 網站的 XML 設定檔（存放資料庫密碼與授權規則）；`<machineKey>` 則存放用於加密與簽章 Cookie 及 ViewState 的密鑰。 |
| **ViewState 反序列化 RCE** | Classic ASP.NET WebForms 使用隱藏欄位 `__VIEWSTATE` 保存頁面狀態。若攻擊者竊得 `<machineKey>`，即可自行簽發惡意序列化物件，在伺服器解開時觸發 RCE。 |
| **PoC 與 PWN / 武器化漏洞利用** | **PoC（Proof of Concept，概念驗證）**僅安全證明漏洞存在（如回傳主機名稱）；**PWN / 武器化利用（Weaponized Exploit）**則是實際用來植入木馬、竊取資料或開啟後門的攻擊程式。 |
| **Webshell 與 IoC（入侵指標）** | **Webshell** 是攻擊者留在網頁伺服器上的惡意腳本後門（如 `.aspx`）；**IoC（Indicator of Compromise）**則是系統遭入侵後留下的鑑識線索（異常日誌、檔案或 `w3wp.exe` 子程序）。 |

<p class="mfig-source-note"><span class="mfig-source-label">VERIFIED SOURCES & REPOSITORIES</span> <a href="https://www.slcyber.io/research/nemesiis" target="_blank" rel="noopener noreferrer">NemesIIS: Pre-Authentication Remote Code Execution in Microsoft IIS and ASP.NET Framework</a> · <a href="https://www.huntress.com/blog/nemesiis-exploitation-iis-aspnet" target="_blank" rel="noopener noreferrer">Exploitation of NemesIIS (CVE-2026-142748) Targets IIS Servers Running ASP.NET</a> · <a href="https://unit42.paloaltonetworks.com/nemesiis-cve-2026-142748/" target="_blank" rel="noopener noreferrer">NemesIIS: Critical Unauthenticated Vulnerabilities in Microsoft IIS, ASP.NET Actively Exploited (Updated Dec 12)</a> · <a href="https://orca.security/resources/blog/iis2bleed-windows-http-sys-flaw-chains-memory-leak-into-unauthenticated-rce-on-iis-servers/" target="_blank" rel="noopener noreferrer">IIS2Bleed CVE-2026-145705: HTTP.sys Leak to RCE</a> · <a href="https://www.microsoft.com/en-us/security/blog/2026/12/11/critical-asp-net-iis-vulnerabilities-exploitation-mitigation-microsoft-defender-guidance/" target="_blank" rel="noopener noreferrer">Critical ASP.NET and IIS vulnerabilities: Exploitation, mitigation, and Microsoft guidance</a> · <a href="https://github.com/dinosn/CVE-2026-142748" target="_blank" rel="noopener noreferrer">dinosn/CVE-2026-142748</a> · <a href="https://github.com/Lulztigre/nemesiis-CVE-2026-142748" target="_blank" rel="noopener noreferrer">Lulztigre/nemesiis-CVE-2026-142748</a> · <a href="https://github.com/axoncs/IIS2heal" target="_blank" rel="noopener noreferrer">axoncs/IIS2heal</a></p>
