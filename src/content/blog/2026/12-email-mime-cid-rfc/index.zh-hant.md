---
title: "郵件是如何附圖與加 HTML 的？Content-ID (cid:) 內嵌圖片 RFC 標準全解析"
description: "解析電子郵件如何從純文字演進，並整理 MIME、Base64 與 Content-ID (cid:) 內嵌圖片的 7 份核心 RFC 標準與實務相容性。"
pubDate: 2026-12-22T16:04:00+01:00
category: "Backend Engineering"
featured: false
author: "Alex Trinity"
readTime: "9 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "單色編輯風封面圖，呈現多層巢狀 MIME 容器如何透過 Content-ID cid 協定將 HTML 郵件內文與內嵌 PNG 圖片關聯在一起"
tags: ["Email", "MIME", "RFC", "後端工程", "網路協定", "HTML Email", "SMTP", "Base64"]
keywords: ["Content-ID", "cid 網址協定", "郵件內嵌圖片", "MIME multipart related", "RFC 5322", "RFC 2045", "RFC 2046", "RFC 2183", "RFC 2387", "RFC 2392", "RFC 2557", "MHTML", "Content-Disposition inline", "Base64 郵件體積", "CRLF 76 字元換行", "msg-id 尖括號", "Gmail 102KB 截斷", "Outlook OWA CID", "multipart mixed alternative", "HTML 郵件原理"]
---

# 郵件是如何附圖與加 HTML 的？Content-ID (`cid:`) 內嵌圖片 RFC 標準全解析

如果你曾經檢視過電子郵件的原始碼，看過類似 `<img src="cid:6583CF49B56F42FEA6A4A118F46F96FB@example.com">` 的寫法，你看到的其實是一套跨越數十年的精巧標準設計。**電子郵件最初是為了只傳輸 7 位元 ASCII 純文字而設計的**，當年根本沒有 HTML 排版、UTF-8 多語系字元、PNG 圖片或 PDF 附件的概念。

要回答「郵件是如何附圖與加 HTML 的？」，最簡單的一句話是靠 **MIME**（多用途網際網路郵件擴充）：它把一封原本扁平的純文字郵件，拆成**一層包一層的容器**，用分隔字串 `boundary` 切開不同區塊——一塊放 HTML 內文、一塊放轉成 **Base64** 文字的圖片、在圖片區塊貼上全球唯一的 **`Content-ID`** 標籤，再讓 HTML 用 **`cid:`** 網址指過去。背後共有 **7 份核心 IETF RFC 標準**定義了這整套契約。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCE</span> <a href="https://www.rfc-editor.org/info/rfc5322/" target="_blank" rel="noopener noreferrer">RFC 5322 — Internet Message Format</a> · <a href="https://www.rfc-editor.org/info/rfc2045/" target="_blank" rel="noopener noreferrer">RFC 2045 — Multipurpose Internet Mail Extensions (MIME) Part One: Format of Internet Message Bodies</a> · <a href="https://www.rfc-editor.org/info/rfc2046/" target="_blank" rel="noopener noreferrer">RFC 2046 — Multipurpose Internet Mail Extensions (MIME) Part Two: Media Types</a> · <a href="https://www.rfc-editor.org/info/rfc2183/" target="_blank" rel="noopener noreferrer">RFC 2183 — Communicating Presentation Information in Internet Messages: The Content-Disposition Header Field</a> · <a href="https://www.rfc-editor.org/info/rfc2387/" target="_blank" rel="noopener noreferrer">RFC 2387 — The MIME Multipart/Related Content-type</a> · <a href="https://www.rfc-editor.org/info/rfc2392/" target="_blank" rel="noopener noreferrer">RFC 2392 — Content-ID and Message-ID Uniform Resource Locators</a> · <a href="https://www.rfc-editor.org/info/rfc2557/" target="_blank" rel="noopener noreferrer">RFC 2557 — MIME Encapsulation of Aggregate Documents, such as HTML (MHTML)</a> — 以上原文連結均於 2026 年 12 月 22 日驗證 HTTP 200。</p>

---

## 1. 最白話的答案：從 7 位元純文字到巢狀 MIME 容器

早期的郵件伺服器與傳輸系統繼承了非常嚴格的歷史限制：

- **只能傳 7 位元 ASCII 字元：** 高於 `0x7F` 的位元組在舊式閘道中可能遭到截斷、毀損或直接退信。
- **單行長度限制：** 依據 **RFC 5322 §2.1.1**，每行長度 MUST **≤ 998 字元**、SHOULD **≤ 78 字元**（不含 `CRLF`），對應 **RFC 5321** SMTP（簡易郵件傳輸協定）含 `CRLF` 的 1000 位元組上限。
- **只有單一扁平內文：** 系統無法區分「這段是 HTML、那張圖要顯示在信件裡、這個 PDF 才是讓收件人下載的附件」。

**MIME** 在不破壞舊式純文字轉送節點的前提下，一次解決了這三個問題：透過 `boundary` 將同一封信切成多個標記清晰的區塊，用 `Content-Type` 宣告型別，用 **Base64** 把二進位圖片轉成安全的純文字，並讓 HTML 透過 `cid:` 直接指向隔壁區塊的圖片。

<figure class="mfig"><img src="/images/email-mime-cid-rfc/fig01-mime-container-tree.zh-hant.svg" alt="單色架構圖展示標準巢狀 MIME 容器樹：multipart/mixed 包覆 multipart/related、multipart/alternative、text/plain、text/html、內嵌 PNG 圖片與 PDF 附件" width="960" height="460" loading="eager" /><figcaption>圖 01 // 標準 MIME 巢狀容器結構：外層 <code>multipart/mixed</code> 承載獨立下載附件，內層 <code>multipart/related</code> 把 HTML 內文（含純文字備援）與所有 <code>cid:</code> 內嵌圖片綁定在一起。</figcaption></figure>

---

## 2. 支撐 `cid:` 內嵌圖片的 7 份核心 IETF RFC

一封帶有 `cid:` 內嵌圖片的郵件中，每一條標頭、分隔線、尖括號與網址規則，都分別對應到 1996 至 2008 年間發布的 7 份 Standards Track RFC：

| # | RFC | 原文標題 | 發布日期 | 作者／編輯 | 狀態（取代／更新） | 與 `cid:` 相關的核心章節 |
| :---: | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | [RFC 5322](https://www.rfc-editor.org/info/rfc5322/) | *Internet Message Format* | 2008/10 | P. Resnick, Ed. (Qualcomm Incorporated) | 取代 RFC 2822；更新 RFC 4021；被 RFC 6854 更新 | **§2.1.1** 行長限制（≤ 998 MUST、≤ 78 SHOULD）；**§3.6.4** `msg-id`（`<id-left@id-right>`） |
| 2 | [RFC 2045](https://www.rfc-editor.org/info/rfc2045/) | *Multipurpose Internet Mail Extensions (MIME) Part One: Format of Internet Message Bodies* | 1996/11 | N. Freed (Innosoft), N. Borenstein (First Virtual) | 取代 RFC 1521、1522、1590；被 RFC 2184、2231、5335、6532 更新 | **§2.1** CRLF；**§4** `MIME-Version`；**§5** `Content-Type`；**§6.7** Quoted-Printable；**§6.8** Base64（≤ 76 字元／行）；**§7** `Content-ID` |
| 3 | [RFC 2046](https://www.rfc-editor.org/info/rfc2046/) | *Multipurpose Internet Mail Extensions (MIME) Part Two: Media Types* | 1996/11 | N. Freed (Innosoft), N. Borenstein (First Virtual) | 取代 RFC 1521、1522、1590；被 RFC 2646、3798、5147、6657 等更新 | **§4.1** `text/*` 與 `charset`；**§4.2** `image/*`；**§5.1.1** `boundary` 語法；**§5.1.2** 巢狀；**§5.1.3** `mixed`；**§5.1.4** `alternative` |
| 4 | [RFC 2183](https://www.rfc-editor.org/info/rfc2183/) | *Communicating Presentation Information in Internet Messages: The Content-Disposition Header Field* | 1997/08 | R. Troost (New Century Systems), S. Dorner (QUALCOMM), K. Moore, Ed. (Univ. of Tennessee) | 資訊頁標示 **Obsoletes: RFC 1806**（原始內文標頭印為 `Updates: 1806`）；被 RFC 2184、2231 更新 | **§2.1** `inline`；**§2.2** `attachment`；**§2.3** `filename`；**§2.9** 呈現方式與 `multipart` |
| 5 | [RFC 2387](https://www.rfc-editor.org/info/rfc2387/) | *The MIME Multipart/Related Content-type* | 1998/08 | E. Levinson | 取代 RFC 2112 | **§3.1** `type` 參數（必填）；**§3.2** `start` 參數；**§3.3** `start-info`；**§4** 不支援時的 `Content-Disposition` 備援 |
| 6 | [RFC 2392](https://www.rfc-editor.org/info/rfc2392/) | *Content-ID and Message-ID Uniform Resource Locators* | 1998/08 | E. Levinson | 取代 RFC 2111 | **§2** `mid:` 與 `cid:` 網址協定（移除 `<>`、`%hh` 百分號編碼） |
| 7 | [RFC 2557](https://www.rfc-editor.org/info/rfc2557/) | *MIME Encapsulation of Aggregate Documents, such as HTML (MHTML)* | 1999/03 | J. Palme (Stockholm Univ./KTH), A. Hopmann (Microsoft), N. Shelness (Lotus) | 取代 RFC 2110 | **§4.2** `Content-Location`；**§4.4** URI 編碼；**§7** `multipart/related`；**§8.2–8.3** URI 解析；**§9.5** `cid:` 範例；**§9.6** 巢狀引用規則 |

> **RFC 2183 的歷史小細節：** 如果你同時對照 RFC Editor 資訊頁與原始純文字文件，會發現 `rfc-editor.org/info/rfc2183/` 標記為 **`Obsoletes: RFC 1806`**，但 1997 年 8 月發布的 RFC 2183 原始檔頭印的是 **`Updates: 1806`**。實務上，RFC 2183 就是 `Content-Disposition: inline` 與 `attachment` 的現行權威標準。

---

## 3. 逐行註解的原始郵件封包範例

以下是一封最小且合法的 `multipart/related` 郵件範例，示範 HTML 如何內嵌一張 PNG 圖片，並在右側標註每一行對應的 RFC 依據：

```text
MIME-Version: 1.0                                      # RFC 2045 §4
Content-Type: multipart/related;                       # RFC 2387 §3
  type="text/html";                                    # RFC 2387 §3.1（必填根文件型別）
  boundary="rel_boundary"                              # RFC 2046 §5.1.1（1–70 字元）

--rel_boundary                                         # RFC 2046 §5.1.1（區塊開始分隔線）
Content-Type: text/html; charset="utf-8"               # RFC 2046 §4.1（文字媒體型別）
Content-Transfer-Encoding: quoted-printable            # RFC 2045 §6.7（安全文字編碼）

<html>
  <body>
    <p>Hello from an inline image:</p>
    <img src="cid:6583CF49B56F42FEA6A4A118F46F96FB@example.com" alt="Inline" />
                                                       # RFC 2392 §2 與 RFC 2557 §8.3、§9.5
  </body>
</html>

--rel_boundary                                         # RFC 2046 §5.1.1（下一個區塊）
Content-Type: image/png; name="Inline.png"             # RFC 2046 §4.2（圖片媒體型別）
Content-Transfer-Encoding: base64                      # RFC 2045 §6.8（每行 ≤ 76 字元）
Content-ID: <6583CF49B56F42FEA6A4A118F46F96FB@example.com>
                                                       # RFC 2045 §7 與 RFC 5322 §3.6.4
Content-Disposition: inline; filename="Inline.png"     # RFC 2183 §2.1、§2.3 與 RFC 2387 §4

iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==
                                                       # Base64 PNG 資料（每 76 字元換行）
--rel_boundary--                                       # RFC 2046 §5.1.1（結束分隔線）
```

<figure class="mfig"><img src="/images/email-mime-cid-rfc/fig02-cid-rfc-packet-map.zh-hant.svg" alt="單色封包對照圖，將 multipart/related 原始郵件的每一行直接連線至 RFC 5322、RFC 2045、RFC 2046、RFC 2183、RFC 2387、RFC 2392 與 RFC 2557" width="960" height="460" loading="lazy" /><figcaption>圖 02 // <code>multipart/related</code> 原始封包逐行 RFC 對照：HTML 的 <code>src="cid:..."</code> 必須移除圖片區塊 <code>Content-ID: &lt;...&gt;</code> 標頭外層的尖括號。</figcaption></figure>

請特別留意每個區塊的標頭與內容之間那一行「空白行」：它是一個 `CRLF` 空行（`\r\n\r\n`），用來告訴郵件解析器標頭已經結束、下面開始是真正的內文或圖片資料。

---

## 4. 最容易踩雷的關鍵語法規則

### 4.1 `Content-ID` 必須加 `<...>` 尖括號，HTML `cid:` 必須移除

- **在 MIME 標頭中（`RFC 2045 §7`、`RFC 5322 §3.6.4`）：** `Content-ID` 與 `Message-ID` 共用完全相同的 `msg-id` 語法：
  ```text
  msg-id = [CFWS] "<" id-left "@" id-right ">" [CFWS]
  ```
  **必須**用 `<` 與 `>` 包起來，內部不得含有空白（`CFWS` 代表註解與摺疊空白 *Comments and Folding White Space*，僅允許出現在尖括號外側），且必須**全球唯一**（慣例是在 `@` 左側放隨機權杖或 UUID，右側放網域名稱）。
- **在 HTML 屬性中（`RFC 2392 §2`）：** `cid:` 網址**必須去掉** `<` 與 `>` 尖括號；若包含特殊字元則需經 `%hh` 百分號編碼，解析時再解碼比對：
  - 標頭：`Content-ID: <6583CF49B56F42FEA6A4A118F46F96FB@example.com>`
  - HTML：`<img src="cid:6583CF49B56F42FEA6A4A118F46F96FB@example.com">`
- **實務建議：** 一律只使用純 ASCII 字元（`A–Z`、`a–z`、`0–9`、`-`、`.`、`@`），就能徹底避開不同客戶端百分號解碼不一致的問題。

### 4.2 Base64 體積膨脹：資料 +33.3%，實際線路約 +36.8%

依據 **RFC 2045 §6.8**，Base64 會把每 **3 位元組（24 bits）**的二進位資料轉成 **4 個可列印 ASCII 字元**，結尾不足時補 `=`：

- **純 Base64 膨脹率：** `4 / 3 ≈ 1.3333×`（**+33.3%**，另加 0–2 個 `=` 補位字元）。
- **換行額外開銷：** 每行長度 MUST **≤ 76 字元**。每 76 字元插入一次 `CRLF`（2 位元組），額外增加 `2 / 76 ≈ +2.63%`，合計線路開銷為 `1.3333 × 1.0263 ≈ 1.3684`，也就是**約 +36.8%**（尚未計入 MIME 標頭）。
- **為什麼不會撞到分隔線：** Base64 字元集不包含連字號（`-`），因此編碼後的圖片資料不可能意外撞上 `--boundary` 分隔線。

### 4.3 標準 MIME 巢狀順序

當一封信同時包含純文字備援、內嵌圖片的 HTML，**以及**真正可下載的附件時，建議採用這組標準巢狀順序：

```text
multipart/mixed                        # 最外層：承載獨立下載附件
├── multipart/related                  # 群組 HTML 根文件與 cid: 內嵌圖片
│   ├── multipart/alternative          # 純文字備援 + 富文字 HTML 版本
│   │   ├── text/plain; charset=utf-8
│   │   └── text/html; charset=utf-8   # 引用 <img src="cid:logo@example.com">
│   └── image/png                      # Content-ID: <logo@example.com>, inline
└── application/pdf                    # Content-Disposition: attachment
```

*（你也會看到另一種同樣合法的結構：`multipart/mixed` → `multipart/alternative` → [`text/plain`, `multipart/related` → [`text/html`, `image/*`]]。無論採哪一種，核心鐵律不變：所有被 `cid:` 引用的圖片，**必須**與該 `text/html` 位於同一個 `multipart/related` 範圍內。）*

### 4.4 `multipart/related` 的 `type` 與 `start` 參數

依據 **RFC 2387 §3.1–3.2**：

- **`type` 為必填：** 必須宣告根區塊的媒體型別（例如 `type="text/html"` 或 `type="multipart/alternative"`）。
- **`start` 為選填：** 指定根區塊的 `Content-ID`；若省略，則預設以 `multipart/related` 內的**第一個區塊**作為根文件。
- **舊式客戶端備援（`RFC 2387 §4`）：** 請務必同時加上 `Content-Disposition: inline; filename="..."`。遇到不支援 `multipart/related` 的客戶端時，系統會退回以 `multipart/mixed` 解讀，並依據 `Content-Disposition` 決定該直接顯示還是當成附件。

---

## 5. 真實世界郵件客戶端相容性

標準寫的是理想狀態，真實信箱服務則各自有嚴格的行為與地雷：

| 比較面向 | Gmail | Exchange Server / Outlook | Apple Mail |
| :--- | :--- | :--- | :--- |
| **Base64 `data:` URI** | 經常直接剔除 HTML 中的 `data:` URI，且會把圖片容量直接算進 **~102 KB 截斷上限**。 | 桌面版 Outlook（Word 排版引擎）封鎖 `data:` URI，各版本支援度皆不佳。 | 通常可渲染 `data:` URI，但仍會大幅膨脹信件體積。 |
| **`cid:` 內嵌圖片** | 只要放在正確的 `multipart/related` 內即支援良好；若漏掉 `multipart/related`，Gmail 會把它顯示成附件。 | **桌面版 Outlook（Win/Mac）：** 支援度良好。**Outlook 網頁版（OWA）／新版 Outlook：** 檢查更嚴格，尖括號錯誤、缺 `Content-Disposition` 或巢狀異常時，可能掉圖或變成附件。 | 相容度極高；若缺 `Content-Disposition` 或誤設為 `attachment`，偶爾會同時出現在附件欄。 |
| **~102 KB HTML 截斷** | 原始 HTML／CSS 超過 **~102 KB** 會觸發截斷（顯示 *檢視整封郵件*）。外部 `https://` 圖片不計入；`data:` URI 會直接計入；`cid:` 圖片位在獨立 MIME 區塊中，不會撐爆 HTML 上限（但仍計入總信件容量限制）。 | 無等同 Gmail 網頁版的 102 KB 截斷規則，但企業防火牆常預設阻擋外部圖片。 | 無等同 Gmail 網頁版的 102 KB 截斷規則。 |
| **遺漏 `Content-ID` 或 `multipart/related`** | 退回視為 `multipart/mixed`，把孤立的內嵌圖片當成一般附件顯示。 | 同樣會把內嵌圖片當成可下載附件顯示。 | 在附件列顯示該圖片。 |

### 三種郵件放圖方式怎麼選？

| 方式 | 最佳使用情境 | 優點 | 取捨與風險 |
| :--- | :--- | :--- | :--- |
| **外部 `https://` 圖片網址** | 電子報、行銷信、大量通知信 | 零 MIME 體積膨脹；支援 CDN 快取與事後替換；不會撐爆 Gmail 102 KB HTML | 隱私嚴格的客戶端預設阻擋外部載圖；需維護外部圖床 |
| **`cid:` 內嵌圖片（`multipart/related`）** | 內部報表、離線收據、小型品牌標誌 | 自包含、離線也可顯示；不佔用 Gmail HTML 102 KB 上限 | **Base64 + CRLF 約 +36.8% 流量開銷**；佔總信件容量；OWA / 新版 Outlook 較挑剔 |
| **Base64 `data:` URI** | 不建議用於電子郵件 | 僅在單檔網頁預覽時方便 | Outlook 與 Gmail 多半封鎖或剔除；極易觸發 Gmail 102 KB 截斷 |

---

## 6. 19 個核心術語與縮寫完整名詞解釋

| 術語／縮寫 | 定義與說明 |
| :--- | :--- |
| **IETF** | 網際網路工程任務組（*Internet Engineering Task Force*）—— 制定網際網路核心協定的開放標準組織。 |
| **RFC** | 徵求意見稿／技術標準文件（*Request for Comments*）—— 定義網際網路協定的正式 IETF 規格書。 |
| **MIME** | 多用途網際網路郵件擴充（*Multipurpose Internet Mail Extensions*）—— 擴充 7 位元純文字郵件以支援 HTML、UTF-8、圖片與附件。 |
| **`cid:`** | Content-ID 網址協定（`RFC 2392`），用來引用同一封郵件內的其他 MIME 區塊。 |
| **`Content-ID`** | 內容識別碼標頭（`<id-left@id-right>`），為 MIME 區塊賦予全球唯一編號（`RFC 2045 §7`）。 |
| **`Content-Disposition`** | 內容呈現方式標頭，區分直接嵌入內文的 `inline` 與供下載的 `attachment`（`RFC 2183`）。 |
| **`Content-Location`** | 內容位置標頭，提供 URI 讓 MHTML 文件內的相對連結得以解析（`RFC 2557`）。 |
| **`multipart/related`** | 關聯複合型別，將主文件（如 HTML）與其引用的內嵌資源打包為同一群組（`RFC 2387`）。 |
| **`multipart/mixed`** | 混合複合型別，用來組合彼此獨立的區塊，例如信件內文加上獨立下載附件（`RFC 2046 §5.1.3`）。 |
| **`multipart/alternative`** | 替代複合型別，提供同一內容的多種版本，例如同時附上 `text/plain` 與 `text/html`（`RFC 2046 §5.1.4`）。 |
| **`boundary`** | 分隔邊界字串（1–70 字元、不可空白結尾），用於切分各個 MIME 區塊（`RFC 2046 §5.1.1`）。 |
| **Base64** | Base64 編碼，將每 3 位元組二進位資料轉為 4 個可列印 ASCII 字元，體積增加約 33.3%、每 76 字元換行（`RFC 2045 §6.8`）。 |
| **MHTML** | MIME 聚合文件封裝（*MIME Encapsulation of Aggregate Documents, such as HTML*，`RFC 2557`）。 |
| **CRLF** | 歸位加換行字元（`\r\n`，位元組 `0x0D 0x0A`），為電子郵件標頭與 SMTP 的強制行尾符號。 |
| **7-bit ASCII** | 7 位元 ASCII 編碼，早期 RFC 822 與 SMTP 郵件系統預設的 128 字元編碼。 |
| **UTF-8** | UTF-8 萬國碼編碼，現代郵件內文與 `RFC 6532` 國際化標頭廣泛採用的變長編碼。 |
| **`msg-id`** | 訊息識別碼語法（`RFC 5322 §3.6.4`），規定使用尖括號包裹的唯一識別格式。 |
| **`id-left@id-right`** | `msg-id` 內由本機識別權杖與網域組成的雙段結構，用以確保全球唯一性。 |
| **Percent-encoding** | 百分號編碼（URL 編碼），使用 `%hh` 十六進位跳脫保留或非網址安全字元（`RFC 2392`、`RFC 3986`）。 |

---

<p class="mfig-source-note"><span class="mfig-source-label">REFERENCES</span> 核心 7 份 RFC：<a href="https://www.rfc-editor.org/info/rfc5322/" target="_blank" rel="noopener noreferrer">RFC 5322</a> · <a href="https://www.rfc-editor.org/info/rfc2045/" target="_blank" rel="noopener noreferrer">RFC 2045</a> · <a href="https://www.rfc-editor.org/info/rfc2046/" target="_blank" rel="noopener noreferrer">RFC 2046</a> · <a href="https://www.rfc-editor.org/info/rfc2183/" target="_blank" rel="noopener noreferrer">RFC 2183</a> · <a href="https://www.rfc-editor.org/info/rfc2387/" target="_blank" rel="noopener noreferrer">RFC 2387</a> · <a href="https://www.rfc-editor.org/info/rfc2392/" target="_blank" rel="noopener noreferrer">RFC 2392</a> · <a href="https://www.rfc-editor.org/info/rfc2557/" target="_blank" rel="noopener noreferrer">RFC 2557</a> · 相關延伸 RFC 與相容性參考：<a href="https://www.rfc-editor.org/info/rfc5321/" target="_blank" rel="noopener noreferrer">RFC 5321 (SMTP)</a> · <a href="https://www.rfc-editor.org/info/rfc2231/" target="_blank" rel="noopener noreferrer">RFC 2231 (filename*=)</a> · <a href="https://www.rfc-editor.org/info/rfc3986/" target="_blank" rel="noopener noreferrer">RFC 3986 (URI)</a> · <a href="https://www.rfc-editor.org/info/rfc6532/" target="_blank" rel="noopener noreferrer">RFC 6532 (UTF-8 Headers)</a> · <a href="https://www.rfc-editor.org/info/rfc4648/" target="_blank" rel="noopener noreferrer">RFC 4648 (Base64)</a> · <a href="https://www.rfc-editor.org/info/rfc2822/" target="_blank" rel="noopener noreferrer">RFC 2822</a> · <a href="https://www.rfc-editor.org/info/rfc1806/" target="_blank" rel="noopener noreferrer">RFC 1806</a> · <a href="https://www.rfc-editor.org/info/rfc2110/" target="_blank" rel="noopener noreferrer">RFC 2110</a> · <a href="https://www.rfc-editor.org/info/rfc2111/" target="_blank" rel="noopener noreferrer">RFC 2111</a> · <a href="https://www.rfc-editor.org/info/rfc2112/" target="_blank" rel="noopener noreferrer">RFC 2112</a> · <a href="https://www.caniemail.com/" target="_blank" rel="noopener noreferrer">Can I email</a> — 以上連結均於 2026 年 12 月 22 日驗證 HTTP 200。</p>
