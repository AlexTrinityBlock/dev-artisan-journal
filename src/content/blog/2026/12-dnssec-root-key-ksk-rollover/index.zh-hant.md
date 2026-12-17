---
title: "替網際網路換主鎖：用白話看懂 2026 年 DNSSEC 根金鑰（KSK-2024）輪替全貌"
description: "用一般人也聽得懂的生活比喻，帶你認識 DNS 網路電話簿、DNSSEC 防偽印章、金庫主印章與日常櫃檯印章的雙層設計、RSA-2048 與 SHA-256 鎖頭原理、IANA 公開直播儀式，以及 KSK-2024（#38696）如何在 2026 年 10 月 11 日無痛接棒。"
pubDate: 2026-12-17T18:35:00+01:00
category: "Security"
tags: ["DNSSEC", "DNS", "根金鑰輪替", "網路安全", "密碼學", "IANA", "ICANN", "RFC 5011"]
keywords: ["DNSSEC", "DNS", "Domain Name System", "Root KSK", "KSK-2024", "KSK-2017", "KSK-2010", "KSK-2027", "38696", "20326", "19036", "Key Signing Key", "Zone Signing Key", "ZSK", "RSA-2048", "Algorithm 8", "SHA-256", "DigestType 2", "DS Record", "Trust Anchor", "root-anchors.xml", "RFC 9718", "RFC 7958", "RFC 5011", "RFC 7583", "RFC 8145", "RFC 8509", "RFC 6781", "IANA", "PTI", "ICANN", "Key Signing Ceremony", "Trusted Community Representatives", "HSM"]
featured: false
author: "Alex.Hsiao"
readTime: "13 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "2026 年 DNSSEC 根金鑰（KSK-2024）輪替專題封面，呈現硬體金庫儀式與全球網路信任鏈架構"
---

每次你在瀏覽器輸入網址，手機或電腦都會在背景悄悄翻開一本**網際網路的公共電話簿**——也就是**網域名稱系統（`DNS`）**——把好記的網址換成一串數字門牌。而在 **2026 年 10 月 11 日**，全球網路的守護者安靜地完成了一場極高難度的安全工程：替這本全球電話簿換上全新的**最高公證主印章**。新主鑰 **KSK-2024（編號 `#38696`）** 現已正式負責簽署根區資料，上一代主鑰 **KSK-2017（編號 `#20326`）** 則進入 2027 年初正式退役前的冷靜期，全程沒有讓任何一個日常網站斷線。

<p class="mfig-source-note"><strong>原始資料來源：</strong> <a href="https://www.iana.org/dnssec" target="_blank" rel="noopener noreferrer">IANA DNSSEC Root Management</a> · <a href="https://www.iana.org/dnssec/files" target="_blank" rel="noopener noreferrer">IANA DNSSEC Files &amp; Trust Anchors</a> · <a href="https://data.iana.org/root-anchors/" target="_blank" rel="noopener noreferrer">IANA Root Anchors Directory</a> · <a href="https://data.iana.org/root-anchors/root-anchors.xml" target="_blank" rel="noopener noreferrer">root-anchors.xml</a> · <a href="https://www.iana.org/dnssec/ceremonies" target="_blank" rel="noopener noreferrer">IANA Key Signing Ceremonies</a> · <a href="https://www.iana.org/dnssec/tcrs" target="_blank" rel="noopener noreferrer">Trusted Community Representatives (TCRs)</a> · <a href="https://www.rfc-editor.org/info/rfc5011" target="_blank" rel="noopener noreferrer">RFC 5011 (Automated Trust Anchor Updates)</a> · <a href="https://www.rfc-editor.org/info/rfc9718" target="_blank" rel="noopener noreferrer">RFC 9718 (Trust Anchor XML &amp; .p7s)</a> · <a href="https://www.rfc-editor.org/info/rfc7958" target="_blank" rel="noopener noreferrer">RFC 7958 (Obsoleted XML Format)</a> · <a href="https://www.rfc-editor.org/info/rfc7583" target="_blank" rel="noopener noreferrer">RFC 7583 (DNSSEC Key Rollover Timing)</a> · <a href="https://www.rfc-editor.org/info/rfc8145" target="_blank" rel="noopener noreferrer">RFC 8145 (Trust Anchor Signaling)</a> · <a href="https://www.rfc-editor.org/info/rfc8509" target="_blank" rel="noopener noreferrer">RFC 8509 (Root KSK Sentinel)</a> · <a href="https://www.rfc-editor.org/info/rfc6781" target="_blank" rel="noopener noreferrer">RFC 6781 (DNSSEC Operational Practices)</a> · <a href="https://itp.cdn.icann.org/en/files/security-and-stability-advisory-committee-ssac-reports/sac-063-en.pdf" target="_blank" rel="noopener noreferrer">ICANN SSAC SAC-063</a> · <a href="https://itp.cdn.icann.org/en/files/security-and-stability-advisory-committee-ssac-reports/sac-073-en.pdf" target="_blank" rel="noopener noreferrer">ICANN SSAC SAC-073</a> · <a href="https://itp.cdn.icann.org/en/files/root-server-system-advisory-committee-rssac-publications/rssac-028-03aug17-en.pdf" target="_blank" rel="noopener noreferrer">ICANN RSSAC-028</a></p>

你完全不需要密碼學背景也能看懂這件事。想像我們正在替一間全球郵政總局更換大門主鎖，同時每秒鐘仍有數百萬輛郵車進出收發信件。接下來我們用最生活化的方式，從瀏覽器查網址開始，一路拆解雙層印章設計、公開金庫儀式，以及你如何在 10 秒內親自驗證 2026 年的新主鑰。

<figure class="mfig-frame"><img src="/images/dnssec-root-key-ksk-rollover/official-ksk-ceremony-63.avif" alt="2026 年 11 月 12 日 IANA/PTI 第 63 次根金鑰簽署儀式現場照片，為 KSK-2024 輪替後的首場例行金庫儀式" width="1200" height="675" loading="eager" /><figcaption>FIG 01 // IANA/PTI 第 63 次金鑰簽署儀式（2026 年 11 月 12 日）——這是 KSK-2024（#38696）於 10 月 11 日正式接手簽署後的第一場例行金庫儀式。來源：IANA DNSSEC Ceremonies。</figcaption></figure>

---

## 1. 網路公共電話簿（`DNS`）為什麼需要防偽印章（`DNSSEC`）？

電腦其實看不懂 `example.com` 這類英文網址，它們只認得像 `93.184.216.34` 這樣的數字門牌（**IP 位址**）。**網域名稱系統（`DNS`）**就是網際網路的公共電話簿，負責在幾毫秒內把好記的網址翻成數字門牌。

不過 1980 年代剛發明 `DNS` 時，網路世界非常單純，沒有任何防偽機制。向傳統 `DNS` 查詢網址，就像**在路邊隨便攔一位陌生人問路，卻完全不檢查他的證件**：只要中途有壞人（例如被入侵的咖啡廳 Wi-Fi 或遭到劫持的網路節點）搶先回報一個假門牌，你的瀏覽器就會乖乖走進一模一樣的釣魚假網站。

**網域名稱系統安全擴充（`DNSSEC`）**正是為了補上這個漏洞，替每一筆電話簿回答蓋上**無法偽造的數位防偽封蠟**。它並不會把你查了哪個網站加密藏起來（電話簿本來就是公開的），而是保證兩件關鍵的事：

1. **來源是真的（身分驗證）：** 這組門牌確實來自該網域的合法管理員，而不是中途冒充的騙子。
2. **內容沒被改（完整性保護）：** 答案在網路傳遞的過程中，沒有任何一個數字被偷偷調包。

---

## 2. 從金庫一路蓋章到你的瀏覽器：雙層印章與信任鏈

如果全世界每個網站都要提前把印章親手交給你的筆電，整個網路早就癱瘓了。`DNSSEC` 的聰明之處在於建立一條**層層背書的信任鏈**，從全網公認的唯一源頭——**根區（Root Zone，符號為 `.`）**——往下延伸到 `.com`、`.org`、`.tw` 與每一個網站。

<figure class="mfig-frame"><img src="/images/dnssec-root-key-ksk-rollover/fig01-dns-to-root-trust-chain.svg" alt="單色資訊圖表，呈現從使用者瀏覽器與解析器連往根區 KSK、再透過 DS 紀錄層層驗證至頂級網域與個別網站的 DNSSEC 信任鏈" width="960" height="500" loading="lazy" /><figcaption>FIG 02 // DNSSEC 信任鏈：你的解析器只要預先信任唯一一顆根信任錨，就能順著上層替下層背書的 DS 指紋，一路驗證到任何一個網站。</figcaption></figure>

為了讓最高權限的主印章絕對安全，同時應付每天數十億次的查詢，`DNSSEC` 把印章拆成**兩層分工**：

- **鎖在銀行金庫的主印章 —— 金鑰簽署金鑰（`KSK`）：** 它就像**鎖在銀行金庫裡的最高公證大印**，平常絕不拿出來蓋日常信件，一年只會在公開見證的儀式中啟用幾次，唯一任務是幫「日常櫃檯印章」蓋章背書。因為極少露面，駭客幾乎不可能偷走它。
- **放在櫃檯的日常印章 —— 區域簽署金鑰（`ZSK`）：** 它就像**郵局櫃檯每天用來蓋郵戳的日常印章**，負責簽署每天的網址門牌查詢，而且每季都會固定更換（例如 2026 年第四季的日常印章編號為 `#8763`）。就算櫃檯印章萬一遺失，很快就會過期作廢，也絕對無法偽造金庫主印章。

那麼，根區怎麼替 `.com` 背書、`.com` 又怎麼替 `example.com` 背書呢？靠的是 **`DS` 紀錄（Delegation Signer，父層對子層的背書條）**。上層目錄不需要把下層龐大的印章整顆抄下來，只要在自己的名單裡寫上一小段「**下層印章的數位指紋**」。你的**遞迴解析器**（由電信商、路由器或 `1.1.1.1` / `8.8.8.8` 提供的查號幫手）會從根區開始，一關一關核對指紋直到目標網站。

---

## 3. 鎖頭裡面裝什麼？白話看懂 `RSA-2048` 與 `SHA-256`

當技術文件提到 `Algorithm 8` 與 `DigestType 2` 時，其實指的就是兩種經過數十年考驗的鎖頭與指紋技術：

- **雙鑰鎖頭 —— `RSA-2048`（`Algorithm 8`）：** 想像一種神奇的防偽鎖頭：**全世界每個人都可以拿一把「驗真偽的公開鎖孔測試器」（公鑰）**來檢查封蠟是不是真的；但**只有銀行金庫裡那把獨一無二的「雕刻母模」（私鑰）**才能壓出那個封蠟。`RSA-2048` 採用 2048 位元的質數數學鎖頭（在標準編號中稱為 `Algorithm 8`，結合 RSA 與 SHA-256 簽章），驗證真偽只需要幾微秒，但想用超級電腦逆向破解母模，需要的時間比宇宙年齡還長。
- **單向數位指紋 —— `SHA-256`（`DigestType 2`）：** 雜湊演算法就像一台**單向果汁機**，能把一份 500 頁的文件攪拌成一組獨一無二的 64 字元編號。使用 `SHA-256`（`DigestType 2`）時，只要原始金鑰裡多了一個逗號或空格，算出來的指紋就會面目全非，而且絕對無法從指紋反推出原本的文件。這也是為什麼 `DS` 紀錄只需要存一串短短的指紋，就能代表整顆子網域印章。

---

## 4. 電腦一開始怎麼認識第一顆印章？`root-anchors.xml` 與 `RFC 9718`

這裡有一個「雞生蛋、蛋生雞」的問題：如果解析器要一路往上追到根區才算驗完，**那誰來替「根區自己」背書呢？**

答案是：你的作業系統、家用路由器或解析軟體在出廠時，就已經預先內建了根區的**信任錨（Trust Anchor）**——你可以把它想成網路世界的**機器可讀出生證明**。由 **ICANN**（負責協調全球網址與位址的非營利組織）旗下實際執行維運的**公共技術識別碼機構（`PTI`）**所管理的**網際網路號碼分配局（`IANA`）**，會把這份官方檔案公開放在 `https://data.iana.org/root-anchors/root-anchors.xml`。

為了避免你在下載這份出生證明時被人中途調包，IANA 旁邊還放了一個**加密火漆信封（`root-anchors.p7s`，採用標準 `S/MIME` 格式的分離式數位簽章）**。從 **2025 年 1 月**起，這套發行規範正式由 **`RFC 9718`** 接手（取代了 2016 年的舊版 **`RFC 7958`**）。Linux、Windows、macOS、常見 DNS 解析軟體（如 `BIND`、`Unbound`）與各大路由器廠商都會先用 ICANN 的長期憑證驗證 `.p7s` 信封，確認無誤後才把這份結構化文字檔（`XML`）打包進系統裡。

---

## 5. 走進金庫：全程公開直播的金鑰簽署儀式

因為根區 `KSK` 保護著全人類的網路，沒有任何一個人——就連 IANA 工程師也不行——能獨自碰觸這把鑰匙。IANA/PTI 每年會在美國維吉尼亞州庫爾佩珀與加州艾爾塞貢多兩座高規格防禦設施輪流舉辦四次**金鑰簽署儀式（Key Signing Ceremony）**。

<figure class="mfig-frame"><img src="/images/dnssec-root-key-ksk-rollover/official-ksk-ceremony-54.avif" alt="2024 年 7 月 17 日 IANA/PTI 第 54 次金鑰簽署儀式現場，社群代表與工作人員在防篡改硬體安全模組前進行封條查驗並匯入 KSK-2024（#38696）" width="1200" height="526" loading="lazy" /><figcaption>FIG 03 // IANA/PTI 第 54 次金鑰簽署儀式（2024 年 7 月 17 日）：受託社群代表（TCR）與儀式團隊核對硬體安全模組封條，正式將 KSK-2024（#38696）匯入作業環境。來源：IANA DNSSEC Ceremonies。</figcaption></figure>

每一場儀式都**全程對外網路直播**、錄影存證，並嚴格依照逐條朗讀的**儀式劇本（Ceremony Script）**與公開稽核日誌執行：

- **受託社群代表（Trusted Community Representatives，簡稱 `TCR`）：** 來自全球網路社群的志工代表，分別保管實體智慧卡與保險箱鑰匙。每次至少需要三位 TCR 同時到場刷卡，才能喚醒金庫設備。
- **硬體安全模組（Hardware Security Module，簡稱 `HSM`）：** 具備防拆機自毀能力的專用密碼保險箱。私鑰直接在 `HSM` 內部誕生，永遠不會以明文形式離開設備；只要有人企圖撬開外殼，`HSM` 就會立刻抹除記憶體。
- **`KSK-2024`（`#38696`）的關鍵里程碑：**
  - **第 53-2 次儀式（2024 年 4 月 26 日）：** 在 HSM 金庫內正式生成 `KSK-2024`（`#38696`）。
  - **第 54 次儀式（2024 年 7 月 17 日）：** 將 `KSK-2024` 正式匯入並完成作業環境驗證。
  - **2026 年 10 月 11 日（輪替生效日）：** `KSK-2024`（`#38696`）正式接替 `KSK-2017`（`#20326`），成為簽署根區資料的現役主鑰！
  - **第 63 次儀式（2026 年 11 月 12 日）：** 10 月輪替後的第一場例行儀式，確認全球網路在 `#38696` 運作下平順無礙。

---

## 6. 橫跨十七年的接力賽：`KSK-2010` → `KSK-2017` → `KSK-2024` → `KSK-2027`

更換根金鑰刻意設計得非常緩慢、透明且可預期。截至 **2026 年 12 月 17 日**，網路根區已經歷兩次歷史性輪替，並已排定下一代主鑰的誕生日期：

<figure class="mfig-frame"><img src="/images/dnssec-root-key-ksk-rollover/fig02-ksk-rollover-timeline-2010-2027.svg" alt="橫跨 2010 至 2027 年的單色時間軸圖表，標示 KSK-2010（#19036）於 2019 年退役、KSK-2017（#20326）現役期與 2027 年撤銷移除時程、KSK-2024（#38696）於 2026 年 10 月 11 日完成輪替，以及 KSK-2027 預計於 2027 年 4 月 30 日生成" width="960" height="480" loading="lazy" /><figcaption>FIG 04 // DNS 根區 KSK 十七年生命週期：KSK-2010（#19036）於 2019 年功成身退，KSK-2024（#38696）於 2026 年 10 月 11 日接棒，而 KSK-2017（#20326）將於 2027 年 1 月 11 日進入撤銷階段。</figcaption></figure>

| 金鑰代號 | 金鑰標籤（Key Tag） | 目前狀態（截至 2026 年 12 月 17 日） | 關鍵生命週期日期 |
| :--- | :--- | :--- | :--- |
| **KSK-2010** | `#19036` | **已退役（Retired）** | 2010 年生成 · 2018 年 10 月 11 日被接替 · **2019 年 1 月 11 日**正式撤銷並退役 |
| **KSK-2017** | `#20326` | **後置發佈期（Post-Publication）**（仍列於名單但不再擔任主簽署者） | 2016 年生成 · 2018 年 10 月 11 日 – 2026 年 10 月 11 日現役 · 預定 **2027 年 1 月 11 日**標記撤銷 · **2027 年 3 月 22 日**移除 |
| **KSK-2024** | `#38696` | **現役主簽署金鑰（Active Root Signer）** | **2024 年 4 月 26 日**生成（第 53-2 次儀式） · **2024 年 7 月 17 日**匯入（第 54 次儀式） · **2026 年 10 月 11 日正式輪替生效** |
| **KSK-2027** | *待定* | **規劃中（Planned）** | 預定 **2027 年 4 月 30 日**生成 |

---

## 7. 換鎖不鎖死全世界的秘密：`RFC 5011` 自動安全換鎖規則

如果 IANA 某天半夜突然把舊鑰匙拔掉、換上新鑰匙，全世界只認得舊鑰匙的解析器會瞬間把所有網站當成偽造而全面斷線。為了避免這種災難，解析器遵循 **`RFC 5011`** 這套自動化的「**先觀察、再信任、最後明確告別**」換鎖規則：

<figure class="mfig-frame"><img src="/images/dnssec-root-key-ksk-rollover/fig03-rfc5011-auto-update-rules.svg" alt="單色狀態流程圖，說明 RFC 5011 自動信任錨更新規則：KSK-2024（#38696）須經過 30 天 Add Hold-Down 觀察期、雙金鑰重疊過渡，以及 KSK-2017（#20326）必須出現明確 REVOKE 旗標才會退役" width="960" height="480" loading="lazy" /><figcaption>FIG 05 // RFC 5011 安全換鎖原則：新鑰匙必須在公開視野中連續出現滿 30 天（Add Hold-Down）才能被信任；舊鑰匙則必須看到明確的 REVOKE 註銷標記才會被刪除。</figcaption></figure>

1. **預先亮相與 30 天觀察期（`Add Hold-Down`）：** 在 `KSK-2024`（`#38696`）真正開始簽名之前，它就已經先和 `KSK-2017`（`#20326`）並列公開，並由 `KSK-2017` 替它背書。遵循 `RFC 5011` 的解析器看到新面孔後，會啟動一個 **30 天倒數計時器**：只有當這顆新鑰匙連續 30 天都穩定出現在名單上、而且簽章無誤，解析器才會把 `#38696` 正式收進信任清單。（這樣一來，短暫的網路劫持攻擊就無法偷渡假鑰匙。）
2. **雙鑰並存與無痛切換（2026 年 10 月 11 日）：** 當全球解析器都同時信任 `#20326` 與 `#38696` 之後，IANA 才把簽署重任交給 `#38696`。因為大家早就認識新鑰匙了，一般用戶完全感覺不到切換發生。
3. **明確註銷才退役（`REVOKE` 旗標）：** 解析器絕不會因為舊鑰匙某天突然不見就立刻刪除它——那可能只是暫時的網路故障。IANA 必須在舊鑰匙 `#20326` 上打開 **`REVOKE`（註銷）** 標記（預定 **2027 年 1 月 11 日**）並由它自己簽名宣告退休，解析器才會安全移除它，最後於 **2027 年 3 月 22 日**從根區名單中下架。

---

## 8. 幕後協奏曲：一次看懂所有相關協議與標準

這場全球換鎖背後，共有七份網際網路官方技術標準（稱為 **徵求意見稿 `RFC`**，Request for Comments）與安全報告共同協作。以下用白話整理每一份標準扮演的角色：

| 標準編號 | 生活化別名 | 實際負責的工作 |
| :--- | :--- | :--- |
| **`RFC 5011`** | **30 天安全換鎖規則** | 規定解析器看到新主鑰必須先觀察 30 天（`Add Hold-Down`）才能信任，看到舊主鑰明確掛上 `REVOKE` 旗標才能刪除。 |
| **`RFC 9718`** *(2025 年 1 月取代 `RFC 7958`)* | **出生證明與加密火漆信封** | 定義 IANA 如何把根信任錨封裝成 `root-anchors.xml` 並附上 S/MIME 簽章檔 `root-anchors.p7s`，讓作業系統與軟體安全下載。 |
| **`RFC 7583`** | **換鑰碼表與時間計算書** | 精算每一個重疊階段至少要等多久，把世界各地路由器裡的快取存活時間（**Time-to-Live，`TTL`**）都算進去，確保沒有任何設備卡在過期資料。 |
| **`RFC 8145`** | **就緒點名訊號（Trust Anchor Signaling）** | 讓解析器匿名回報自己目前信任哪幾個金鑰編號（例如 `20326` 或 `38696`），協助 ICANN 在正式切換前掌握全球準備進度。 |
| **`RFC 8509`** | **換鎖自我測試探針（Root KSK Sentinel）** | 讓網管人員發送一筆無害的測試查詢（`root-key-sentinel-is-ta-<keytag>`），就能立刻確認公司或家裡的解析器有沒有成功學會新鑰匙。 |
| **`RFC 6781`** | **DNSSEC 維運實戰手冊** | 給一般網站與網域管理員的操作指南，說明金鑰長度、簽章有效期限、緊急換鑰流程與常見避坑守則。 |
| **`SAC-063` / `SAC-073` / `RSSAC-028`** | **封包體積與穩定性健檢報告** | ICANN 轄下安全委員會（`SSAC`）與根伺服器諮詢委員會（`RSSAC`）的評估報告，確認雙 KSK 並存期間的 `DNS` 回應封包不會過大，讓老舊網路設備也能順利傳遞。 |

---

## 9. 自己動手看：10 秒鐘查出 2026 年現役根金鑰

如果你的 macOS 或 Linux 終端機裝有標準的 `dig` 網域查詢工具，現在就可以親自向全球根伺服器查詢 **2026 年 12 月 17 日**當下正在運作的公開金鑰（`DNSKEY` 紀錄）：

```bash
dig . DNSKEY +dnssec +multi
```

畫面會列出根區的三把鑰匙（以及證明它們真實無誤的 **`RRSIG`** 資源紀錄數位簽章）。用白話來讀其實非常簡單：

- **`257`（金庫主印章 / `KSK`）：** 數字 `257` 代表這是一把**金鑰簽署金鑰**。今天你會同時看到**兩把** `257` 鑰匙並列：**`38696`**（也就是正在簽署根區的 **`KSK-2024`**）以及 **`20326`**（正在等待 2027 年 1 月註銷的 **`KSK-2017`**）。
- **`256`（櫃檯日常印章 / `ZSK`）：** 數字 `256` 代表**區域簽署金鑰**——目前是 **`8763`**（`2026Q4 ZSK`），負責簽署日常查詢並每季輪替。
- **`8`（`Algorithm 8`）：** 代表這三把鑰匙都採用 **`RSA-2048` 搭配 `SHA-256`**。

這短短幾行誰都能驗證的輸出，背後是數十年嚴謹工程的結晶：全球公共電話簿在高速運轉中完成了主鎖更換，全程公開直播受託人見證，也讓數十億台裝置在毫無察覺間繼續安全連線。

<p class="mfig-source-note"><strong>權威原始參考連結：</strong> <a href="https://www.iana.org/dnssec" target="_blank" rel="noopener noreferrer">IANA DNSSEC Root Management</a> · <a href="https://www.iana.org/dnssec/files" target="_blank" rel="noopener noreferrer">IANA DNSSEC Files</a> · <a href="https://data.iana.org/root-anchors/" target="_blank" rel="noopener noreferrer">IANA Root Anchors</a> · <a href="https://data.iana.org/root-anchors/root-anchors.xml" target="_blank" rel="noopener noreferrer">root-anchors.xml</a> · <a href="https://www.iana.org/dnssec/ceremonies" target="_blank" rel="noopener noreferrer">IANA Key Signing Ceremonies</a> · <a href="https://www.iana.org/dnssec/tcrs" target="_blank" rel="noopener noreferrer">IANA Trusted Community Representatives</a> · <a href="https://www.rfc-editor.org/info/rfc5011" target="_blank" rel="noopener noreferrer">RFC 5011</a> · <a href="https://www.rfc-editor.org/info/rfc9718" target="_blank" rel="noopener noreferrer">RFC 9718</a> · <a href="https://www.rfc-editor.org/info/rfc7958" target="_blank" rel="noopener noreferrer">RFC 7958</a> · <a href="https://www.rfc-editor.org/info/rfc7583" target="_blank" rel="noopener noreferrer">RFC 7583</a> · <a href="https://www.rfc-editor.org/info/rfc8145" target="_blank" rel="noopener noreferrer">RFC 8145</a> · <a href="https://www.rfc-editor.org/info/rfc8509" target="_blank" rel="noopener noreferrer">RFC 8509</a> · <a href="https://www.rfc-editor.org/info/rfc6781" target="_blank" rel="noopener noreferrer">RFC 6781</a> · <a href="https://itp.cdn.icann.org/en/files/security-and-stability-advisory-committee-ssac-reports/sac-063-en.pdf" target="_blank" rel="noopener noreferrer">SSAC SAC-063</a> · <a href="https://itp.cdn.icann.org/en/files/security-and-stability-advisory-committee-ssac-reports/sac-073-en.pdf" target="_blank" rel="noopener noreferrer">SSAC SAC-073</a> · <a href="https://itp.cdn.icann.org/en/files/root-server-system-advisory-committee-rssac-publications/rssac-028-03aug17-en.pdf" target="_blank" rel="noopener noreferrer">RSSAC-028</a></p>
