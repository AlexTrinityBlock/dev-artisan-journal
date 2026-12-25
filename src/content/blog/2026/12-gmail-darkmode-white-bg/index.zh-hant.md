---
title: "Gmail 深色模式 App 為何把純白背景 JPEG 翻成負片？改用羊皮紙色的實測解法"
description: "精簡好查的 Gmail 深色模式除錯筆記：說明純白背景（#FFFFFF）JPEG 在 iOS／Android 翻成負片效果的原因、Can I email CSS 限制、改用羊皮紙色／近白色與透明 PNG 的取捨，以及實機檢查清單。"
pubDate: 2026-12-22T16:46:00+01:00
category: "Backend Engineering"
featured: false
author: "Alex Trinity"
readTime: "4 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "單色編輯風封面圖，呈現 Gmail 深色模式純白背景 JPEG 負片反轉與羊皮紙色、透明 PNG 的實測緩解對比"
tags: ["Email", "Gmail", "深色模式", "JPEG", "PNG", "HTML Email", "CSS", "除錯筆記"]
keywords: ["Gmail 深色模式純白背景", "Gmail JPEG 負片反轉", "Gmail iOS 深色模式圖片", "Gmail Android 演算法深色化", "純白 JPEG 深色模式", "羊皮紙色郵件背景", "近白色圖片背景", "FAF6EE 郵件背景", "F7F4EE 郵件背景", "FAF8F5 郵件背景", "prefers-color-scheme Gmail", "mix-blend-mode Gmail", "background-blend-mode Gmail", "透明 PNG 深色模式", "HTML 郵件深色模式", "CID 內嵌圖片深色模式", "Can I email 深色模式", "Auto Dark Theme 郵件", "郵件客戶端相容性", "行動端郵件除錯"]
---

# Gmail 深色模式 App 為何把純白背景 JPEG 翻成負片？改用羊皮紙色的實測解法

如果你曾在手機版 Gmail 開啟深色模式收看系統通知信，卻發現原本乾淨的白底 Logo 或圖卡被硬生生翻轉成刺眼的「負片黑塊」，這通常就是 **Gmail 行動端色彩反轉機制**作用在不透明 `#FFFFFF` JPEG 上的結果。

這篇精簡好查的筆記只聚焦這個單一問題：為什麼純 CSS 解法在 Gmail 上會卡關、把 `#FFFFFF` 微調為**羊皮紙色／微暖近白色**（`#FAF6EE`、`#F7F4EE`、`#FAF8F5`）為何能實測緩解觸發，以及什麼時候應該直接改用**透明 PNG**。若想排查「內嵌圖片首次載入破圖」問題，請看姊妹篇 [Gmail CID 首次載入破圖解法](/zh-hant/blog/2026/12-gmail-cid-first-load-fix/)；若想了解底層 MIME 協定細節，可先閱讀 [郵件是如何附圖與加 HTML 的？Content-ID (cid:) 內嵌圖片 RFC 標準全解析](/zh-hant/blog/2026/12-email-mime-cid-rfc/)。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCE</span> <a href="https://www.caniemail.com/features/css-at-media-prefers-color-scheme/" target="_blank" rel="noopener noreferrer">Can I email… @media (prefers-color-scheme)</a> · <a href="https://www.caniemail.com/features/css-mix-blend-mode/" target="_blank" rel="noopener noreferrer">Can I email… mix-blend-mode</a> · <a href="https://www.hteumeuleu.com/2021/fixing-gmail-dark-mode-css-blend-modes/" target="_blank" rel="noopener noreferrer">Fixing Gmail’s dark mode issues with CSS Blend Modes — HTeuMeuLeu.com</a> · <a href="https://www.litmus.com/blog/the-ultimate-guide-to-dark-mode-for-email-marketers" target="_blank" rel="noopener noreferrer">Dark Mode for Email: The Definitive Guide for Marketers</a> · <a href="https://developer.chrome.com/blog/auto-dark-theme/" target="_blank" rel="noopener noreferrer">Auto Dark Theme | Blog | Chrome for Developers</a> — 以上原文連結均於 2026 年 12 月 22 日驗證 HTTP 200。</p>

---

## 速查結論總表

| 常見問題 | 簡短結論 |
| :--- | :--- |
| 為何 `#FFFFFF` JPEG 會翻成負片效果？ | Gmail iOS 傾向激進的**全色彩反轉**，Android 則採用**部分反轉／演算法深色化**。JPEG 沒有透明通道，純白底像素會直接被重映射。 |
| 能否用 `@media (prefers-color-scheme: dark)` 覆寫？ | **不行。** Gmail 明確不支援 `@media (prefers-color-scheme)`。 |
| 能否完全依賴 `mix-blend-mode`？ | **只能部分補救。** 它主要救回 HTML 文字與純色容器對比，無法可靠控制 `<img src="cid:...">` 內部的像素。 |
| 最佳圖片格式選擇？ | **透明 PNG** 搭配適當留白 padding（若圖案本身為深色線條，再加上淺色外框／光暈）。 |
| 被迫只能輸出 JPEG 時的退路？ | 將底色從 `#FFFFFF` 微調為羊皮紙色／微暖近白色（`#FAF6EE`、`#F7F4EE`、`#FAF8F5`）。*此為實測緩解經驗，非 Google 官方承諾。* |

---

## 1. 為什麼純 CSS 解不了 Gmail App 深色模式？

Gmail 在不同行動平台上採用不同的深色化處理策略：

- **Gmail iOS：** 傾向較激進的**全色彩反轉（full color inversion）**，會把淺色背景與純白區塊大幅翻轉為深色調。
- **Gmail Android：** 採用**部分反轉／演算法深色化（partial inversion / algorithmic darkening）**，概念可參考 Chrome Developers 的 [`Auto Dark Theme`](https://developer.chrome.com/blog/auto-dark-theme/)，動態調整背景、文字與圖片亮度。

同時，兩個關鍵的 CSS 支援度限制，讓工程師無法在 Gmail 只靠樣式表救場：

1. **`@media (prefers-color-scheme)` 在 Gmail 為 Not supported：** 根據 [`Can I email… @media (prefers-color-scheme)`](https://www.caniemail.com/features/css-at-media-prefers-color-scheme/)，此語法在 Apple Mail 支援、Outlook 部分支援，但在 **Gmail 與 Yahoo! Mail 皆不支援**，因此無法用標準深色模式 media query 主動換圖。
2. **`mix-blend-mode` 在 Gmail 僅為 Partially supported：** [`Can I email… mix-blend-mode`](https://www.caniemail.com/features/css-mix-blend-mode/) 與 [`Can I email… background-blend-mode`](https://www.caniemail.com/features/css-background-blend-mode/) 均標示部分支援。Rémi Parmentier 在 [`Fixing Gmail’s dark mode issues with CSS Blend Modes`](https://www.hteumeuleu.com/2021/fixing-gmail-dark-mode-css-blend-modes/) 也說明此技巧主要用來救回文字與純色容器對比，無法保證阻擋 `<img>` 內部點陣像素的反轉（不論是遠端 HTTPS 或內嵌 `cid:` 圖片）。

<figure class="mfig"><img src="/images/gmail-darkmode-white-bg/fig01-gmail-darkmode-inversion.zh-hant.svg" alt="單色對照圖展示純白 #FFFFFF JPEG 背景在 Gmail 深色模式被負片反轉，以及暖近白羊皮紙色 JPEG 與帶透明邊距 PNG 的緩解對比" width="600" height="1020" loading="eager" /><figcaption>圖 01 // Gmail 深色模式素材層緩解對比：由於 Gmail 不支援 <code>@media (prefers-color-scheme)</code>，改用帶 padding 的透明 PNG 或微暖近白色背景 JPEG（<code>#FAF6EE</code> / <code>#F7F4EE</code> / <code>#FAF8F5</code>）比純靠 CSS 覆寫更穩定。</figcaption></figure>

---

## 2. 實測緩解建議：將 `#FFFFFF` 改為羊皮紙色／微暖近白色

由於 JPEG 不支援**透明通道（Alpha channel）**，背景的每一個像素都是不透明的。當圖片底色寫死在純白 **`#FFFFFF`** 時，Gmail 深色模式很容易觸發極端反轉或呈現突兀的負片色塊。

實測上，將底色從純白微調為**羊皮紙色／微暖近白色**，能有效緩和極端亮度邊緣並減輕視覺上的生硬反差：

| 背景色碼 | 色調名稱 | 淺色模式視覺感受 | 深色模式實測表現 |
| :--- | :--- | :--- | :--- |
| `#FFFFFF` | 純白色 | 俐落數位純白 | **風險最高：** 在行動版 Gmail 最易觸發刺眼白框或負片反轉 |
| `#FAF6EE` | 暖羊皮紙色 | 微帶奶油色調，像柔和紙張 | 實測可緩和反轉觸發，邊界較不刺眼 |
| `#F7F4EE` | 亞麻紙／米白 | 稍暖、能與純白版面做出自然區隔 | 當整封信背景本身是 `#FFFFFF` 卡片時，層次感較明確 |
| `#FAF8F5` | 柔象牙近白 | 肉眼幾乎接近純白 | 適合品牌規範嚴格、不想明顯偏黃，但想避開純 `#FFFFFF` 的場景 |

> **誠實提醒：** 改用 `#FAF6EE`、`#F7F4EE` 或 `#FAF8F5` 屬於**實測緩解經驗，並不是 Google 官方永久保證**。Google 並未公開 Gmail 深色模式反轉演算法的固定閾值或相容性承諾，不同版本的 Gmail App、作業系統主題與帳號類型（`@gmail.com` 與 IMAP 帳號）仍可能出現差異。

---

## 3. 格式取捨：不透明 JPEG vs 帶 padding 的透明 PNG

在調整 JPEG 色碼之前，不妨先評估這張圖是否真的需要用 JPEG。[`Can I email… PNG image format`](https://www.caniemail.com/features/image-png/) 顯示現代主流郵件客戶端對 PNG 都有良好的支援度。

| 素材格式 | 深色模式表現 | 適用情境與取捨 |
| :--- | :--- | :--- |
| **透明 PNG + padding／淺色外框** | 在淺色與深色底都能自然融入（**業界共識**） | **首選**於 Logo、圖示、徽章與線條標誌。若圖案為深色線條，務必留透明邊距並加 1–2 px 淺色外框（stroke / glow）。照片類檔案體積會較大。 |
| **不透明純白底（`#FFFFFF`）JPEG** | 易出現生硬白框或被翻轉成負片效果 | 行動端 Gmail 閱讀佔比高時盡量避免用於 UI 圖示或圖表。 |
| **不透明羊皮紙色（`#FAF6EE`、`#F7F4EE`、`#FAF8F5`）JPEG** | 減緩生硬反差，實測緩解純白反轉觸發 | 當舊系統管線強制輸出 JPEG 或照片必須有損壓縮時的折衷方案；務必於實機確認。 |

提醒：就算圖片是透過 `MIME` 搭配 `CID` 內嵌（而非會被 Gmail 阻擋的裸 `data:` `Base64` `URI`），在 Gmail 檢視器裡仍然會套用完全相同的深色模式像素反轉規則。

---

## 4. 實機測試檢查清單

每次上線新的交易通知信或電子報模板前，建議快速跑過以下 5 項檢查：

1. **雙平台實機驗證：** 分別在開啟深色模式的 **Gmail iOS**（激進全反轉）與 **Gmail Android**（部分／演算法深色化）開啟實際寄出的信件。
2. **確認深淺底對比：** 透明 PNG 若包含深色文字或線條，確認在深色背景下仍清楚可讀（必要時補上淺色外框）。
3. **實測 JPEG 色票對照：** 若必須輸出 JPEG，建議在真實手機上並排比較 `#FFFFFF` 與 `#FAF6EE`／`#F7F4EE`／`#FAF8F5` 的結果——桌面瀏覽器模擬器通常無法重現 Gmail App 的實際反轉管線。
4. **抽查 IMAP 帳號：** 若收件者會用 Gmail App 收取公司 IMAP 信箱，建議也多測一組非 `@gmail.com` 帳號。
5. **控管檔案體積：** 小尺寸 Logo 用透明 PNG 通常非常輕量；僅在高細節照片需要壓縮體積時才堅持使用 JPEG。

---

## 5. 專有名詞與縮寫速查表（Glossary）

| 術語／縮寫 | 定義與說明 |
| :--- | :--- |
| **JPEG** | 有損壓縮點陣圖格式，適合照片但**不支援**透明背景。 |
| **PNG** | 無損壓縮點陣圖格式，支援 Alpha 透明通道，郵件客戶端相容性佳。 |
| **Alpha Channel** | 透明通道，控制每個像素的不透明度（PNG 支援，JPEG 不支援）。 |
| **CSS** | 層疊樣式表（Cascading Style Sheets），用來設定 HTML 郵件外觀，但受客戶端支援度限制（Gmail 不支援 `@media (prefers-color-scheme)`）。 |
| **Color Inversion** | 色彩反轉：深色模式下郵件 App 自動把淺色背景或圖片翻轉為深色的渲染機制。 |
| **HTML** | 超文字標記語言（HyperText Markup Language），用來編排富文字郵件版面與 `<img>` 標籤。 |
| **CID** | Content-ID 網址協定（`cid:`），讓 HTML 郵件引用同一封信內的內嵌 MIME 圖片區塊。 |
| **MIME** | 多用途網際網路郵件擴充（Multipurpose Internet Mail Extensions），讓純文字郵件得以承載 HTML、圖片與附件。 |
| **Base64** | 將二進位資料轉成可列印 ASCII 字元的編碼（Gmail 會阻擋裸 `data:` Base64 圖片）。 |
| **URI** | 統一資源識別元（Uniform Resource Identifier），如 `https:`、`data:`、`cid:` 等資源參照語法。 |
| **IMAP** | 網際網路郵件存取協定（Internet Message Access Protocol），在 Gmail App 存取非 Gmail 信箱時使用的同步協定。 |

---

<p class="mfig-source-note"><span class="mfig-source-label">REFERENCES</span> <a href="https://www.caniemail.com/features/css-at-media-prefers-color-scheme/" target="_blank" rel="noopener noreferrer">Can I email… @media (prefers-color-scheme)</a> · <a href="https://www.caniemail.com/features/css-mix-blend-mode/" target="_blank" rel="noopener noreferrer">Can I email… mix-blend-mode</a> · <a href="https://www.caniemail.com/features/css-background-blend-mode/" target="_blank" rel="noopener noreferrer">Can I email… background-blend-mode</a> · <a href="https://www.caniemail.com/features/image-png/" target="_blank" rel="noopener noreferrer">Can I email… PNG image format</a> · <a href="https://www.litmus.com/blog/the-ultimate-guide-to-dark-mode-for-email-marketers" target="_blank" rel="noopener noreferrer">Dark Mode for Email: The Definitive Guide for Marketers</a> · <a href="https://www.hteumeuleu.com/2021/fixing-gmail-dark-mode-css-blend-modes/" target="_blank" rel="noopener noreferrer">Fixing Gmail’s dark mode issues with CSS Blend Modes — HTeuMeuLeu.com</a> · <a href="https://developer.chrome.com/blog/auto-dark-theme/" target="_blank" rel="noopener noreferrer">Auto Dark Theme | Blog | Chrome for Developers</a> — 以上原文連結均於 2026 年 12 月 22 日驗證 HTTP 200。</p>
