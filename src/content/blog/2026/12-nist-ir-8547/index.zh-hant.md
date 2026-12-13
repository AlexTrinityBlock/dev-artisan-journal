---
title: '白話看懂 NIST IR 8547：2030 棄用、2035 禁用與後量子密碼學遷移指南'
description: '深入淺出拆解 2026 年 10 月 27 日定案的 NIST IR 8547：哪些 RSA、ECDSA、EdDSA 演算法受影響、為何正式版取消 ≥128-bit 緩衝豁免，以及 FIPS 203 / 204 / 205 如何接棒。'
pubDate: 2026-12-05T01:05:47+01:00
category: 'Security'
tags: ['資訊安全', '密碼學', 'PQC', 'NIST', '技術標準']
keywords: ["NIST IR 8547", "後量子密碼學", "PQC 遷移", "FIPS 203 ML-KEM", "FIPS 204 ML-DSA", "RSA ECC 2030 棄用", "資訊安全架構師", "密碼學工程", "企業合規標準", "AI 資安防護"]
featured: false
author: 'Alex.Hsiao'
readTime: '10 分鐘閱讀'
cardImage: ./cover.webp
cardImageAlt: 'NIST IR 8547 後量子密碼學遷移標準編輯部封面圖'
---

如果你負責維護 TLS 憑證、SSH 金鑰、API 簽章或企業基礎設施，那麼 **2026 年 10 月 27 日** 正式定案的 **NIST IR 8547**（《後量子密碼學標準遷移指南》）就是未來十年密碼學合規的總藍圖。它不是又一份純學術論文，而是一張直接寫死年份的「淘汰與接棒時間表」——明確告訴整個產業：現有的 RSA、ECDSA、EdDSA 與 Diffie-Hellman 何時進入風險警告期（**2030 年後棄用**）、何時徹底禁止新使用（**2035 年後禁用**），以及我們該如何平滑切換到抗量子的新一代 FIPS 標準。

<p class="mfig-source-note"><strong>官方規範與原始來源：</strong><a href="https://csrc.nist.gov/pubs/ir/8547/final" target="_blank" rel="noopener noreferrer">Transition to Post-Quantum Cryptography Standards</a>（NIST IR 8547 正式版，2026 年 10 月 27 日）· <a href="https://nvlpubs.nist.gov/nistpubs/ir/2026/NIST.IR.8547.pdf" target="_blank" rel="noopener noreferrer">Official PDF</a> · <a href="https://doi.org/10.6028/NIST.IR.8547" target="_blank" rel="noopener noreferrer">DOI 10.6028/NIST.IR.8547</a></p>

這份 34 頁的標準之所以引發資安圈高度關注，不只是因為它把路線圖拍板定案，更因為 **2026 年正式版比 2024 年草案更嚴格**：原本許多團隊以為「換成 Ed25519 或 RSA-3072 這類 ≥ 128-bit 強度的演算法就能撐過 2030 年」，但正式版直接取消了這項緩衝豁免。接下來我們用最白話的方式，從原理、名詞定義、新舊版差異到實務遷移路線一次講清楚。

<figure class="mfig-frame">
  <img src="/images/nist-ir-8547/fig01-nist-ir-8547-cover.avif" alt="NIST IR 8547 正式版官方文件封面頁，顯示出版日期為 2026 年 10 月及 DOI 10.6028/NIST.IR.8547" width="1100" height="1305" loading="eager" />
  <figcaption>圖 1：NIST IR 8547 正式版（2026 年 10 月發布）官方文件封面，由 NIST 電腦安全部門 Dustin Moody、Ray Perlner、Andrew Regenscheid、Angela Robinson 與 David Cooper 共同撰寫。來源：<a href="https://nvlpubs.nist.gov/nistpubs/ir/2026/NIST.IR.8547.pdf" target="_blank" rel="noopener noreferrer">NIST.IR.8547.pdf</a>。</figcaption>
</figure>

---

## 一、為什麼量子電腦只針對「公鑰密碼學」？AES 與 SHA-256 安全嗎？

很多人第一次聽到「量子電腦會破解加密」時，常會誤以為連硬碟裡的 AES 加密或資料庫裡的 SHA-256 雜湊都要立刻報廢。其實不然，NIST IR 8547 非常清楚地把密碼學元件切分為兩類：

1. **會被 Shor 演算法攻破的「公鑰密碼學」（2030/2035 淘汰對象）：**
   包含數位簽章（`RSA`、`ECDSA`、`EdDSA`）與金鑰建立／交換（`DH`、`ECDH`、`MQV`、`RSA` 金鑰傳輸）。這些演算法的安全性仰賴「大數質因數分解」或「離散對數問題」；在傳統電腦上算到天荒地老，但只要具備密碼學規模的量子電腦（CRQC）問世，**Shor 演算法** 就能在多項式時間內直接從公鑰反推出私鑰。
2. **不受這波淘汰潮影響的「對稱加密與雜湊函數」（≥ 128-bit 繼續沿用）：**
   包含區塊加密 `AES-128 / 192 / 256`（FIPS 197）、輕量級認證加密 `Ascon-AEAD128`（`SP 800-232`），以及 `SHA-256 / 384 / 512`、`SHA-3`、`SHAKE128 / 256`、`Ascon-Hash256` 等雜湊與可擴展輸出函數（XOF）。量子電腦對它們頂多只有 Grover 演算法帶來的平方根加速（使暴力搜尋難度減半），因此 **128-bit 以上強度的對稱加密與雜湊依然安全**，不需要遷移離開原有標準。（註：唯一會依 `SP 800-131A` 在 2030 年後禁用的對稱／雜湊元件，只有早已過時的 112-bit 對稱標準與 `SHA-1`。）

那既然具威脅的量子電腦還沒普及，為什麼現在就要急著改協議？關鍵風險叫做 **「先竊取、後解密」（Harvest Now, Decrypt Later, HNDL）**：攻擊者今天就能先把網路上的 TLS 加密流量或長期機密檔案攔截存下來，等到幾年後量子電腦成熟，再回頭用 Shor 演算法解開當初的金鑰交換密文。這也是為什麼 **金鑰建立（Key Establishment）的遷移急迫性往往比數位簽章更高**——因為過去錄下的密文隨時可能被翻舊帳，而數位簽章主要是防範未來的偽造攻擊。

<figure class="mfig-frame">
  <img src="/images/nist-ir-8547/pqc-transition-map.svg" alt="NIST IR 8547 後量子密碼學遷移路徑總覽圖：左欄列出量子脆弱演算法與安全對稱原語，中欄標示 2030 棄用與 2035 禁用視窗，右欄列出 FIPS 203 ML-KEM、FIPS 204 ML-DSA 與 FIPS 205 SLH-DSA 等目標標準" width="960" height="400" loading="lazy" />
  <figcaption>圖 2：NIST IR 8547 核心遷移地圖。所有量子脆弱公鑰演算法須跨越 2030 棄用與 2035 禁用關卡並遷移至 FIPS 203 / 204 / 205；128-bit 以上的對稱加密與雜湊函數則維持在安全軌道上。</figcaption>
</figure>

---

## 二、先懂四個關鍵詞：SP 800-131A 的合規狀態定義

在看懂時間表之前，必須先區分 NIST 在 `SP 800-131A` 中定義的四種演算法生命週期狀態（NIST IR 8547 第 4.1 節）：

- **Acceptable（可接受）：** 演算法與金鑰長度完全符合現行 FIPS 或 SP 標準規範，可安心用於新系統與既有系統。
- **Deprecated（棄用）：** 仍可使用，但**已存在明確安全風險**；資料擁有者必須自行評估風險並決定是否繼續使用，這通常是全面禁用的前哨站，也不應再用於新設計。
- **Disallowed（禁用）：** 在 NIST 標準與指南下，**不再允許用於該指定用途**（例如不能再用來產生新簽章或建立新連線金鑰）。
- **Legacy use（僅限舊資料處理）：** 演算法雖然已棄用或禁用，但允許專門用來處理「過去已受保護的資訊」——例如**解密歷史封存的舊密文**，或**驗證多年前簽發的舊數位簽章**。

---

## 三、2024 年草案 vs. 2026 年正式版：取消「≥ 128-bit 緩衝豁免」

NIST 最早於 **2024 年 11 月 12 日** 發布了 NIST IR 8547 的初始公開草案（IPD），並於 **2026 年 10 月 27 日** 正式定案。對工程師與架構師來說，這兩版之間有三個必須注意的重大轉折：

| 比較項目 | 2024 年 11 月草案（IPD，已撤回） | 2026 年 10 月 27 日正式定案版（Final） |
| :--- | :--- | :--- |
| **≥ 128-bit 量子脆弱公鑰演算法**（如 `EdDSA`、`ECDSA P-256+`、`RSA-3072+`） | 僅標記為 **2035 年後 Disallowed**（2030 年尚未棄用，形同有 5 年緩衝豁免） | **全面取消豁免：** 與 112-bit 演算法看齊，統一改為 **2030 年後 Deprecated、2035 年後 Disallowed** |
| **聯邦高敏系統死線** | 僅引用 `NSM-10` 的 2035 年整體聯邦目標 | 正式納入 **EO 14412** 與 **OMB M-26-15**（2026 年 6 月發布）的加速時程：**2030/12/31** 完成金鑰建立、**2031/12/31** 完成數位簽章、**2030/01/02** 支援 TLS 1.3 |
| **新增標準與指南**（7 張表 → 8 張表） | 涵蓋 `FIPS 203/204/205`、`SP 800-208`、`AES`、`SHA-2/3` | 新增 **`HQC`**（`NIST IR 8545` 備援 KEM）、**`Ascon`** 家族（`SP 800-232`：`Ascon-AEAD128` 獨立成為 Table 7，另有 `Ascon-Hash256/XOF128/CXOF128`），以及 **`SP 800-227`**（KEM 組合器指南） |

簡單來說，在 2024 年草案時期，還有團隊抱持著「先把 `RSA-2048` 升成 `ECDSA P-256` 或 `Ed25519`，就能在 2030 年安全過關」的想法；**但 2026 年正式版把這條退路徹底封死了**。因為在量子電腦面前，112-bit 與 128-bit 的傳統公鑰演算法一樣脆弱，拖到 2030 年才開始動工只會增加雙重遷移的成本。此外，NIST 也特別調整了原本 `SP 800-57pt1r5` 預計在 2031 年 1 月 1 日直接禁用 112-bit 公鑰的規劃，改為統一與所有量子脆弱公鑰演算法同步「2030 後棄用、2035 後禁用」，讓組織能一次把資源集中在 PQC 遷移上。

<figure class="mfig-frame">
  <img src="/images/nist-ir-8547/fig02-nist-ir-8547-timeline-table.avif" alt="NIST IR 8547 正式版第 22 頁截圖，包含 Table 1 後量子安全強度等級與 Table 2 量子脆弱數位簽章演算法（ECDSA、EdDSA、RSA）2030 棄用與 2035 禁用表" width="1200" height="1296" loading="lazy" />
  <figcaption>圖 3：NIST IR 8547 正式版第 22 頁原表。Table 1 定義 Cat 1–5 抗量子安全強度，Table 2 明確將 ECDSA（≥112-bit）、EdDSA（≥128-bit）與 RSA（≥112-bit）全面列入 2030 年後棄用、2035 年後禁用。來源：<a href="https://nvlpubs.nist.gov/nistpubs/ir/2026/NIST.IR.8547.pdf" target="_blank" rel="noopener noreferrer">NIST.IR.8547.pdf, p. 22</a>。</figcaption>
</figure>

---

## 四、一般組織 vs. 聯邦高敏系統：兩套交錯的死線

在規劃自家系統的升級時程時，一定要把「NIST 標準規範的 2030–2035 淘汰視窗」與「美國聯邦高敏系統的加速死線」分開來看：

- **通用標準與一般企業（2030 棄用 → 2035 禁用）：**
  - **2030 年底前：** 所有量子脆弱的公鑰演算法（`RSA`、`ECDSA`、`EdDSA`、`DH`、`ECDH`）仍屬 Acceptable，但應完成盤點與測試。
  - **2031–2035 年（Deprecated 視窗）：** 上述演算法轉為棄用狀態。標準刻意保留這五年緩衝，是為了照顧低風險系統與難以立即汰換的舊有硬體，但風險必須由資料擁有者自行承擔。
  - **2035 年後（Disallowed）：** 在所有 NIST 標準下全面禁止新使用（符合 `NSM-10` 聯邦整體遷移目標）。
- **美國聯邦高價值資產（HVA）與高衝擊系統（加速死線）：**
  依據 2026 年 6 月發布的 **Executive Order 14412** 與 **OMB M-26-15**，聯邦機構的「高價值資產」與「高衝擊系統」（至少有一項 FIPS 199 安全目標評為 High，或承載 2030 年仍具任務敏感性的資料）**不適用 2035 緩衝期**，必須遵守更早的硬性死線：
  1. **2030 年 1 月 2 日前：** 全面支援 **TLS 1.3**（依 `EO 14306` 與 `OMB M-26-15`）。
  2. **2030 年 12 月 31 日前：** 完成**金鑰建立（Key Establishment）**的抗量子遷移（優先防堵 HNDL 風險）。
  3. **2031 年 12 月 31 日前：** 完成**數位簽章（Digital Signatures）**的抗量子遷移。

對金融、醫療、雲端基礎設施或跨國 SaaS 供應商而言，即便不是美國聯邦機構，這組 **2030／2031** 時程通常也會成為政府採購與大型企業客戶稽核的實質標準。

---

## 五、誰來接棒？三大核心 FIPS 標準、混合模式與備援方案

淘汰舊演算法之後，NIST 已經在 2024 年 8 月正式發布三大後量子密碼學（PQC）核心標準，並搭配備援與有狀態簽章方案，組成完整的替代矩陣：

<figure class="mfig-frame">
  <img src="/images/nist-ir-8547/fig03-fips-pqc-standards.avif" alt="NIST IR 8547 正式版第 23 頁截圖，包含 Table 3 後量子數位簽章演算法（ML-DSA FIPS 204、SLH-DSA FIPS 205、LMS/HSS 與 XMSS SP 800-208）" width="1200" height="1568" loading="lazy" />
  <figcaption>圖 4：NIST IR 8547 正式版第 23 頁 Table 3，列出所有受認可的後量子數位簽章替代標準與其對應的安全強度等級。來源：<a href="https://nvlpubs.nist.gov/nistpubs/ir/2026/NIST.IR.8547.pdf" target="_blank" rel="noopener noreferrer">NIST.IR.8547.pdf, p. 23</a>。</figcaption>
</figure>

### 1. 金鑰封裝主力：`FIPS 203`（`ML-KEM`）與混合模式

- **核心標準：** `ML-KEM`（前身為 CRYSTALS-Kyber），基於模組格（Module-Lattice）數學難題，用來取代 `ECDH`、`DH` 與 `RSA` 金鑰傳輸。提供三種參數組：`ML-KEM-512`（Cat 1，128-bit）、**`ML-KEM-768`（Cat 3，192-bit，NIST 推薦預設值）** 與 `ML-KEM-1024`（Cat 5，256-bit）。
- **混合模式（Hybrid / Composite）與 FIPS 140 驗證規則：**
  在過渡期間，業界常把傳統演算法與抗量子演算法綁在一起（例如 OpenSSH 預設的 `mlkem768x25519-sha256` 混合金鑰交換）。NIST IR 8547 指出，混合模式雖然會增加些許複雜度與頻寬開銷，且長期來看只是過渡手段，但它能同時防範「傳統算法被量子破解」或「新 PQC 算法出現未知弱點」的雙重風險。更重要的是，NIST 在正式版釐清了 **FIPS 140 驗證規則**：只要混合／複合架構中**至少有一個元件是受認可的標準演算法（例如符合 `FIPS 203` 的 `ML-KEM`）**，即使搭配的傳統演算法未來已被禁用，整套組合依然可以取得 FIPS 140 驗證。相關的金鑰組合器（Key Combiner）技術規範請參閱 **`SP 800-227`**。
- **非格基備援標準：** 為了避免所有金鑰交換都單押「格基密碼學」，NIST 於 2025 年在第四輪評選中選定基於編碼理論（Code-based）的 **`HQC`**（`NIST IR 8545`），目前正制定專屬的 `HQC-KEM` FIPS 標準作為 `ML-KEM` 的備援。

### 2. 數位簽章主力與備援：`FIPS 204`（`ML-DSA`）與 `FIPS 205`（`SLH-DSA`）

- **`FIPS 204`（`ML-DSA`，前身為 CRYSTALS-Dilithium）：** 一般用途的首選格基數位簽章標準，取代 `RSA`、`ECDSA` 與 `EdDSA`。提供 `ML-DSA-44`（Cat 2，128-bit；若隨機數產生器 RBG 強度低於 192 bits 則降為 Cat 1）、`ML-DSA-65`（Cat 3，192-bit）與 `ML-DSA-87`（Cat 5，256-bit）。
- **`FIPS 205`（`SLH-DSA`，前身為 SPHINCS+）：** **無狀態雜湊數位簽章（Stateless Hash-Based）**。因為它的安全性只依賴雜湊函數（`SHA2` 或 `SHAKE`），簽章體積較大、速度較慢，但它完全不依賴格基數學假設，因此被 NIST 定位為 `ML-DSA` 的關鍵備援方案（提供 `128s/f`、`192s/f`、`256s/f` 等參數組）。
- **韌體與軟體簽署專用：`SP 800-208`（`LMS/HSS` 與 `XMSS`）：** 這類屬於「有狀態（Stateful）」雜湊簽章，每次簽章都必須嚴格記錄並遞增金鑰狀態，絕不能重複使用同一組狀態，因此不適合一般網頁或 API 使用，但非常適合受控環境下的**韌體、Bootloader 與軟體發行簽署**。
- **開發中的緊湊型簽章：`FN-DSA`（`FALCON`）：** 針對需要極小簽章與公鑰尺寸的頻寬受限場景，NIST 正持續制定基於 `FALCON` 的 FIPS 標準，並透過 `NIST IR 8528` 徵選更多額外簽章方案。

---

## 六、互動式合規與遷移查詢器

不確定手上的 `Ed25519`、`ECDSA P-256`、`RSA-2048` 或 `AES-256` 在 2030 年或 2032 年還能不能用？下方我們根據 **NIST IR 8547 正式版（2026 年 10 月）** 與 **EO 14412 聯邦高敏系統規則** 製作了即時查詢工具，選好演算法、部署環境與目標年份，即可立即確認合規狀態與建議替代方案：

<div id="pqc8547-demo" data-lang="zh-hant"></div>
<script type="module" src="/js/nist-ir-8547-demo.js"></script>

---

## 七、給工程團隊的 4 步落地檢核清單

面對 2030 年的棄用紅線，現在最務實的行動不是盲目重寫所有程式碼，而是按風險優先順序推進：

1. **建立密碼學資產清單（CBOM）：** 盤點全系統哪裡用到 `RSA`、`ECDSA`、`EdDSA`、`DH/ECDH`，以及憑證效期、金鑰管理系統（KMS／HSM）與第三方 SDK 的版本。
2. **優先確保支援 TLS 1.3 與密碼敏捷性（Crypto-Agility）：** 若系統還停留在 TLS 1.2，請先升級至 TLS 1.3（聯邦高敏系統死線為 2030 年 1 月 2 日），並確認 OpenSSL／BoringSSL／Go／Java 等底層函式庫支援透過組態切換演算法，而非寫死演算法名稱。
3. **先堵住「先竊取、後解密」漏洞：** 優先在面向公網的 TLS 端點、VPN 與 SSH 通道啟用混合金鑰交換（如 `X25519MLKEM768` 或 `mlkem768x25519-sha256`），直接保護當下的傳輸機密性。
4. **分階段規劃簽章與憑證鏈遷移：** 確認 CA、PKI 與簽章驗證端對 `ML-DSA`（`FIPS 204`）及較大簽章／憑證封包的相容性，並為長期根憑證與韌體簽署預留遷移測試時間。

<p class="mfig-source-note"><strong>權威官方參考連結彙整：</strong><a href="https://csrc.nist.gov/pubs/ir/8547/final" target="_blank" rel="noopener noreferrer">NIST IR 8547 Final (Transition to Post-Quantum Cryptography Standards)</a> · <a href="https://nvlpubs.nist.gov/nistpubs/ir/2026/NIST.IR.8547.pdf" target="_blank" rel="noopener noreferrer">NIST.IR.8547.pdf</a> · <a href="https://doi.org/10.6028/NIST.IR.8547" target="_blank" rel="noopener noreferrer">DOI 10.6028/NIST.IR.8547</a> · <a href="https://www.nist.gov/news-events/news/2026/10/nist-report-provides-guidelines-transition-post-quantum-cryptography" target="_blank" rel="noopener noreferrer">NIST News Release (Oct 2026)</a> · <a href="https://csrc.nist.gov/pubs/fips/203/final" target="_blank" rel="noopener noreferrer">FIPS 203 (ML-KEM)</a> · <a href="https://csrc.nist.gov/pubs/fips/204/final" target="_blank" rel="noopener noreferrer">FIPS 204 (ML-DSA)</a> · <a href="https://csrc.nist.gov/pubs/fips/205/final" target="_blank" rel="noopener noreferrer">FIPS 205 (SLH-DSA)</a> · <a href="https://csrc.nist.gov/pubs/ir/8547/ipd" target="_blank" rel="noopener noreferrer">NIST IR 8547 (2024 IPD, Withdrawn)</a></p>
