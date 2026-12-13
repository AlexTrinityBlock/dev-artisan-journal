---
title: "Argon2d、Argon2i 與 Argon2id 深度解析：OWASP 最低門檻與 100–300 ms 實務調校"
description: "依據 RFC 9106 與 OWASP Password Storage Cheat Sheet，完整比較 Argon2d、Argon2i、Argon2id 三種變體的記憶體定址與抗側通道特性，並解析新系統選用 Argon2id、選項 A（46 MiB, t=1, p=1）與選項 B（19 MiB, t=2, p=1）最低門檻、100–300 ms 目標主機調校與並行記憶體預算。"
pubDate: 2026-12-06T21:49:51+01:00
category: "Security"
tags: ["Argon2", "Argon2id", "OWASP", "Password Hashing", "Cryptography", "Authentication", "RFC 9106"]
keywords: ["Argon2id", "Argon2d", "Argon2i", "RFC 9106", "OWASP 密碼儲存規範", "記憶體困難雜湊", "身分驗證安全", "應用程式安全", "DevSecOps", "資安架構師"]
featured: false
author: "Alex.Hsiao"
readTime: "10 分鐘閱讀"
cardImage: ./cover.webp
cardImageAlt: "Argon2d、Argon2i 與 Argon2id 技術封面圖，包含 OWASP 官方標誌、選項 A（46 MiB, t=1, p=1）、選項 B（19 MiB, t=2, p=1）與 100–300 ms 登入驗證調校目標"
---

# Argon2d、Argon2i 與 Argon2id 深度解析：OWASP 最低門檻與 100–300 ms 實務調校

在現代系統安全設計中，密碼雜湊（Password Hashing）的目標與一般資料完整性校驗截然不同。SHA-256、BLAKE3 等快速密碼學雜湊函式是為了「極致吞吐量」而生，在現代 GPU 或 ASIC 上每秒可執行數十億次運算；即便是傳統的 PBKDF2（僅佔用極小暫存器）或 bcrypt（固定 4 KiB S-box 狀態），在平行硬體與客製化晶片面前，仍難以讓攻擊者付出足夠高的「記憶體頻寬與矽晶片面積」成本。因此，密碼儲存必須採用**記憶體困難函式（Memory-Hard Function, MHF）**——強制每次雜湊驗證都必須配置並反覆存取數十 MiB 的隨機存取記憶體，從根本上壓縮攻擊者在同一顆 GPU 或 ASIC 上所能並行的計算通道數。由 **Password Hashing Competition (PHC)** 勝出並於 **RFC 9106** 標準化的 **Argon2**，正是當代針對抗 GPU/ASIC 暴力破解與抗側通道攻擊（Side-Channel Attack）所設計的業界基準。

<p class="mfig-source-note"><span class="mfig-source-label">官方原文來源</span> <a href="https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html" target="_blank" rel="noopener noreferrer">OWASP Password Storage Cheat Sheet</a> · <a href="https://www.rfc-editor.org/rfc/rfc9106" target="_blank" rel="noopener noreferrer">RFC 9106: Argon2 Memory-Hard Function for Password Hashing and Proof-of-Work Applications</a> · <a href="https://github.com/P-H-C/phc-winner-argon2" target="_blank" rel="noopener noreferrer">P-H-C/phc-winner-argon2</a> · <a href="https://www.password-hashing.net/" target="_blank" rel="noopener noreferrer">Password Hashing Competition (PHC)</a></p>

---

## 1. 記憶體困難函式架構（RFC 9106）

依據 **RFC 9106** 規範，Argon2 將總記憶體空間組織為一個二維的 **1024-byte 區塊矩陣** `B[i][j]`。系統先依據使用者輸入的參數配置記憶體容量 `m`（單位為 KiB）與並行度 `p`（Lanes，代表矩陣的列數），並將實際使用的總區塊數 `m'` 向下對齊為 `4 * p` 的最大倍數：

- **列數（Lanes, `p`）：** 共 `p` 條獨立的記憶通道（Row `i = 0 .. p-1`），支援多執行緒同步填充。
- **行數（Columns, `q`）：** 每條 Lane 包含 `q = m' / p` 個 1024-byte 區塊（Column `j = 0 .. q-1`）。
- **垂直切片（Slices, `SL = 4`）：** 每條 Lane 在水平方向被均分為 `SL = 4` 個等長區段（Segment / Slice），每個區段長度為 `q / 4` 個區塊。在同一個 Pass（回合 `r = 0 .. t-1`）內，同一個 Slice 中的所有 `p` 條 Lane 可以完全平行計算，只在跨越 Slice 邊界時進行同步，藉此保證平行安全且不會產生資料競爭。

在初始化階段，Argon2 會將密碼 `P`、鹽值 `S`、並行度 `p`、輸出標籤長度 `T`、記憶體大小 `m`、迭代次數 `t`、版本號 `v = 0x13`（19）、變體類型 `y` 以及選用的秘密金鑰 `K`（Pepper）與關聯資料 `X` 一併輸入 **BLAKE2b**，產生 64-byte 的初始摘要 `H_0`：

1. 利用變長雜湊函式 `H'`（以 BLAKE2b 為核心建構）從 `H_0` 派生出每條 Lane 的前兩個起始區塊：`B[i][0] = H'(H_0 || 0 || i)` 與 `B[i][1] = H'(H_0 || 1 || i)`。
2. 從 `j = 2` 開始依序填充後續每個 1024-byte 區塊。新區塊的內容由壓縮函式 `G(X, Y)` 計算而成，其中 `X` 為同一條 Lane 的前一個區塊 `B[i][j-1]`，而 `Y` 則是透過偽隨機索引演算法選出的參考區塊 `B[i'][j']`。
3. 壓縮函式 `G` 內部採用改良自 Blake2b 輪函式的 `P` 置換（將 1024-byte 輸入視為 8×8 的 16-byte 暫存器矩陣，依序對列與對角線執行置換與 XOR 累加），單次呼叫即可高效率填滿整個 1024-byte 區塊，同時對現代 CPU 的 SIMD 指令集友善，又能迫使 ASIC 付出高昂的布線與 SRAM 面積代價。
4. 當全部 `t` 個 Passes 執行完畢後，將所有 Lane 的最後一個區塊做逐位元組 XOR（`B[0][q-1] ^ B[1][q-1] ^ ... ^ B[p-1][q-1]`），再經過一次 `H'` 輸出指定長度的最終雜湊標籤 `Tag`（通常為 32 bytes）。

<figure class="mfig">
  <img src="/images/argon2-owasp/fig01-argon2-memory-filling-official.avif" alt="Argon2 記憶體區塊填充流程圖：展示 BLAKE2b H_0 初始化各 Lane 的 B[i][0] 與 B[i][1]，並透過壓縮函式 G 依序填充後續 1024-byte 區塊" width="1200" height="640" loading="lazy" />
  <figcaption>圖 1：Argon2 記憶體矩陣初始化與單一 Pass 區塊填充示意——以 BLAKE2b 計算 <code>H_0</code> 與起始區塊，再透過壓縮函式 <code>G</code> 結合前序區塊與偽隨機參考區塊逐步填滿記憶體（圖源：RFC 9106 / PHC 官方文件）。</figcaption>
</figure>

<figure class="mfig">
  <img src="/images/argon2-owasp/fig02-argon2-parallel-slices-official.avif" alt="Argon2 多 Lane 平行切片示意圖：展示 p 條 Lane 如何在 SL = 4 個垂直切片之間平行計算與同步" width="1200" height="511" loading="lazy" />
  <figcaption>圖 2：Argon2 並行架構——<code>p</code> 條獨立 Lane 被劃分為 <code>SL = 4</code> 個垂直 Slices，同一 Slice 內各 Lane 可無鎖平行計算，僅於 Slice 邊界同步參考區域（圖源：RFC 9106 / PHC 官方文件）。</figcaption>
</figure>

### 為什麼密碼雜湊應選 Argon2 而非 SHA-3？

實務上常有開發者誤以為「改用較新的 SHA-3（Keccak / FIPS 202），甚至加上 Salt 或重複迭代數十萬次」就足以保護使用者密碼，但這其實混淆了**通用密碼學雜湊函式**與**密碼雜湊函式（MHF）**的設計目標：

- **設計目標本質不同：** SHA-3（FIPS 202 / Keccak）是通用型高速雜湊函式，追求高吞吐量與極小硬體面積（其海綿結構僅需 1,600-bit / 200-byte 內部狀態即可直接放進 CPU 暫存器），天生適合檔案完整性驗證、數位簽章與高熵金鑰衍生，而非抵禦針對低熵人類密碼的離線暴力破解。
- **記憶體困難性 vs. 純暫存器運算：** SHA-3 運算以位元邏輯操作（`XOR`、`AND`、`NOT`、位元旋轉）為主，幾乎不消耗主記憶體；攻擊者可以在 GPU、FPGA 與客製化 ASIC 上平行塞入大量管線高速暴力試錯。相對地，Argon2 強制每次雜湊都必須配置並隨機讀寫數十 MiB 的記憶體（依 OWASP 最低標準為 `19–46 MiB`），迫使攻擊者直接受限於晶片上的 SRAM/HBM 面積與記憶體頻寬。
- **就算疊加迭代次數（或 PBKDF2-HMAC-SHA3）仍不夠：** 即使將 SHA-3 連續迭代數十萬次（或套用 PBKDF2-HMAC-SHA3），其運算瓶頸依然停留在「計算受限（Compute-Bound）」而非「記憶體受限（Memory-Hard）」，無法縮小防禦者通用 CPU 與攻擊者專用平行硬體之間的效率差距。Argon2 則依 RFC 9106 原生提供獨立可調的 `m`（記憶體）、`t`（時間）與 `p`（平行度），並內建 Salt、Pepper（Secret Key `K`）與關聯資料（Associated Data `X`）欄位。

| 比較面向 | SHA-3（FIPS 202） | Argon2id（RFC 9106） |
| :--- | :--- | :--- |
| **設計定位** | 通用高速密碼學雜湊函式 | 專為密碼儲存與 KDF 設計的記憶體困難函式（MHF） |
| **單次狀態 / 記憶體需求** | 極小（1,600-bit / 200-byte 狀態，可全數常駐暫存器） | 高（強制配置數十 MiB 區塊矩陣，OWASP 最低 `19–46 MiB`） |
| **抗 GPU / ASIC 能力** | 極弱（純位元邏輯管線極易在 GPU/FPGA/ASIC 大量平行化） | 極強（受限於 SRAM/HBM 矽面積與記憶體頻寬，並抑制 TMTO） |
| **獨立記憶體成本參數** | 無（僅能靠疊加迭代次數增加計算時間） | 有（獨立可調 `m` 記憶體、`t` 時間迭代、`p` 平行度） |
| **原生 Salt 與 Pepper 支援** | 無（需自行設計前綴/後綴或外部 HMAC 封裝） | 原生內建（規範明確定義 Salt `S`、Secret Key `K` 與關聯資料 `X`） |
| **適用場景** | 檔案完整性校驗、數位簽章、HMAC、高熵金鑰衍生 | **使用者密碼雜湊、登入驗證、低熵秘密的金鑰衍生** |

---

## 2. Argon2d、Argon2i 與 Argon2id 差異比較

Argon2 並非單一演算法，而是依「參考區塊 `B[i'][j']` 的定址方式」分為三種變體：**Argon2d（`y = 0`）**、**Argon2i（`y = 1`）** 與 **Argon2id（`y = 2`）**。定址方式是否依賴密碼與記憶體內容，直接決定了演算法在「抵抗硬體暴力破解（TMTO，Time-Memory Trade-Off）」與「抵抗快取側通道攻擊（Cache-Timing Attack）」之間的權衡。

| 特性維度 | Argon2d (`y = 0`) | Argon2i (`y = 1`) | Argon2id (`y = 2`) |
| :--- | :--- | :--- | :--- |
| **記憶體定址模式** | **Data-Dependent（資料相依）**：索引直接取自前一個區塊內容 | **Data-Independent（資料獨立）**：索引僅由計數器與公開參數生成 | **Hybrid（混合模式）**：首回合前半採 Argon2i，其餘全面採 Argon2d |
| **抗 GPU / ASIC 暴力破解（TMTO）** | **極高**：攻擊者無法預先預測讀取位置，難以壓縮記憶體 | **中等**：固定存取順序使攻擊者可在低記憶體下透過重算執行 TMTO | **高**：`t >= 2` 時 TMTO 因子僅約 `1.33x`（`t = 1` 時約 `2.1x`） |
| **抗快取側通道攻擊（Cache-Timing）** | **較弱**：共享主機上的窺探者可藉由 Cache Miss 推斷定址 | **極高**：記憶體存取模式與密碼完全無關，不洩漏秘密分支 | **高**：首回合前 2 個 Slices 保護敏感狀態免受早期側通道窺探 |
| **建議適用場景** | 加密貨幣 PoW、無側通道風險的單機磁碟加密 | 理論研究或極端嚴苛的資料獨立需求（需搭配高 `t` 值） | **所有現代密碼儲存、登入驗證與 KDF 首選標準** |

### 為什麼 Argon2id 能兼顧兩種威脅模型？

- **Argon2d（`y = 0`）：** 在計算 `B[i][j]` 時，直接取 `B[i][j-1]` 的前 64-bit 作為偽隨機數來決定參考區塊 `B[i'][j']`。因為在實際運算前無法預知下一個讀取位址，攻擊者若想節省記憶體（執行 Time-Memory Trade-Off）就會付出極高代價。然而，若執行環境為多租戶雲端虛擬機或存在惡意同機程序，記憶體存取位址本身就與密碼相關，容易遭到快取計時（Cache-Timing）側通道窺探。
- **Argon2i（`y = 1`）：** 改以計數器模式執行壓縮函式 `G` 來生成固定序列的索引，存取路徑完全獨立於密碼內容，徹底消除側通道洩漏。但代價是攻擊者可以事先分析存取圖（Dependency Graph），利用部分記憶體搭配重新計算來執行 TMTO 攻擊，因此在 `t = 1` 或 `t = 2` 時防禦力明顯不如 Argon2d。
- **Argon2id（`y = 2`）：** 結合兩者優勢。在**第一個 Pass（`r = 0`）的前兩個垂直切片（`sl = 0` 與 `sl = 1`，即整個矩陣的前半段）採用 Argon2i** 的資料獨立定址，確保密碼剛混入記憶體狀態的早期階段絕不洩漏快取存取模式；從 **第一個 Pass 的後半段（`sl = 2, 3`）以及後續所有 Passes（`r >= 1`）起，全面切換為 Argon2d** 的資料相依定址。根據密碼學分析，Argon2id 在 `t >= 2` 時的 TMTO 懲罰倍數僅約 `1.33x`（在 `t = 1` 時約 `2.1x`），同時保留了關鍵的側通道防護。

<figure class="mfig">
  <img src="/images/argon2-owasp/fig03-argon2d-vs-argon2i-vs-argon2id.svg" alt="Argon2d、Argon2i 與 Argon2id 三種變體比較圖：展示 Pass r=0 的 sl=0,1 與 sl=2,3 及後續 Pass r>=1 的定址策略切換與威脅模型權衡" width="960" height="440" loading="lazy" />
  <figcaption>圖 3：Argon2d、Argon2i 與 Argon2id 執行策略對照——Argon2id 於 <code>r = 0, sl = 0..1</code> 使用資料獨立定址防禦側通道，並自 <code>sl = 2..3</code> 與 <code>r &gt;= 1</code> 切換為資料相依定址以壓制 TMTO 攻擊。</figcaption>
</figure>

---

## 3. OWASP Password Storage Cheat Sheet：選項 A、選項 B 與 100–300 ms 調校

針對所有新開發的認證系統，**OWASP Password Storage Cheat Sheet** 的立場非常明確：**應直接選用 Argon2id**。在實務參數設定上，OWASP 提供了「最低安全門檻（Minimum Configuration）」與「主機實測調校（Tuning）」兩階段準則：

### OWASP 最低門檻與等效安全階梯

若系統資源有限，OWASP 規範 Argon2id **至少**必須達到以下任一組最低配置之一：

- **選項 A（記憶體優先，最低計算時間）：** `m = 47104`（即 **46 MiB**）、`t = 1`、`p = 1`
- **選項 B（記憶體受限環境首選）：** `m = 19456`（即 **19 MiB**）、`t = 2`、`p = 1`

若容器或微服務可用記憶體更為緊縮，OWASP 也列出了與上述門檻具備同等抗暴力破解強度的 **Argon2id 最低參數等效階梯（Equivalence Ladder）**，透過提高迭代次數 `t` 來補償記憶體 `m` 的縮減：

| 參數組合 | 記憶體 `m`（KiB） | 記憶體（MiB） | 迭代次數 `t` | 並行度 `p` | 備註與適用情境 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **OWASP 選項 A** | `47104` | **46 MiB** | `1` | `1` | 單次運算延遲最低，適合記憶體充裕的伺服器 |
| **OWASP 選項 B** | `19456` | **19 MiB** | `2` | `1` | **Web 服務最常見起點**，大幅降低高並發 OOM 風險 |
| **等效階梯 3** | `12288` | **12 MiB** | `3` | `1` | 記憶體極度受限環境（如小型容器） |
| **等效階梯 4** | `9216` | **9 MiB** | `4` | `1` | 嵌入式或低記憶體邊緣節點 |
| **等效階梯 5** | `7168` | **7 MiB** | `5` | `1` | OWASP 建議的最小記憶體底線 |

> **OWASP 明確警告：** 上述 `t = 1` 與 `t = 2` 的低迭代配置**僅適用於 Argon2id（或 Argon2d）**，**切勿將 `t = 1` 或 `t = 2` 套用於 Argon2i**。因為 Argon2i 在低迭代次數下容易受到時間—記憶體權衡（TMTO）攻擊而大幅削弱實際安全性。

### 100–300 ms 目標主機調校與並發記憶體預算

最低門檻只是「底線」，而非「終點」。在真實生產環境中，正確的做法是：**先選定符合記憶體上限的 `m`（通常從 19 MiB 或 46 MiB 起跳），固定 `p = 1`，然後在實際部署的目標主機（Target Production Host）上實測單次雜湊時間，逐步調高 `t`（或 `m`），使單次登入驗證落在約 100–300 ms 的區間內**（同時確保尖峰負載下仍遠低於 1 秒，以免影響使用者體驗或觸發逾時）。

為何 Web 伺服器通常將並行度固定為 **`p = 1`**？因為 Web API 是高並發架構，CPU 核心需要同時服務大量請求，將單一登入請求鎖在 `p = 1`（單執行緒）可以避免多個請求互相爭搶執行緒池與快取線；相對地，每個同時進行中的登入驗證都會獨佔完整的 `m` 記憶體區塊，因此伺服器的尖峰記憶體消耗遵循以下公式：

```text
Peak RAM = concurrent_logins × m
```

以單台 API 實例同時處理 **20 個並發登入請求**為例：
- 採用 **選項 A（46 MiB）**：`20 × 46 MiB = 920 MiB`（若容器 `mem_limit` 為 1 GiB，極易觸發 OOM Killer）。
- 採用 **選項 B（19 MiB）**：`20 × 19 MiB = 380 MiB`（留有充足安全餘裕給應用程式與 Runtime）。

因此，在生產環境部署 Argon2id 時，除了將 `m` 與 `t` 調整至 **100–300 ms** 區間外，務必依據容器 `mem_limit` 計算可承受的最大並發數，並在認證端點加上 **並發信號量（Concurrency Semaphore / Queue）**，避免瞬間大量登入或暴力破解請求把伺服器記憶體打穿。

<figure class="mfig">
  <img src="/images/argon2-owasp/fig04-owasp-options-and-ram-budget.svg" alt="OWASP Argon2id 選項 A、選項 B、等效階梯與 20 並發登入記憶體預算比較圖（920 MiB 對比 380 MiB）" width="960" height="430" loading="lazy" />
  <figcaption>圖 4：OWASP Argon2id 最低門檻與並發記憶體預算——選項 A（46 MiB, t=1, p=1）與選項 B（19 MiB, t=2, p=1）在 20 並發登入下的尖峰 RAM 差距（920 MiB vs. 380 MiB），以及 100–300 ms 調校目標。</figcaption>
</figure>

---

## 4. PHC 字串格式、Salt、Pepper 與多語言實作範例

完成雜湊運算後，資料庫不應只儲存原始雜湊值，而應使用標準的 **PHC 字串格式（PHC String Format）**，將演算法變體、版本、調校參數、Salt 與輸出標籤完整封裝於單一字串中：

```text
$argon2id$v=19$m=47104,t=1,p=1$<base64-salt-no-padding>$<base64-hash-no-padding>
```

實作時應遵守四項核心密碼學規範：
1. **16-byte CSPRNG Salt：** 每個使用者密碼必須使用作業系統密碼學安全亂數產生器（如 `/dev/urandom`、`crypto/rand`、`os.urandom`）產生至少 **16 bytes（128 bits）** 的唯一隨機鹽值，嚴禁重用或使用可預測的資訊（如 User ID 或 Email）作為 Salt。
2. **32-byte 輸出標籤（Tag）：** 建議設定輸出長度為 **32 bytes（256 bits）**，提供充足的抗碰撞與抗預象（Preimage）空間。
3. **可選 Pepper 機制：** 若威脅模型包含「資料庫 SQL Injection 洩漏但應用程式伺服器未淪陷」，可額外將一組儲存於 KMS 或環境變數的秘密金鑰 **Pepper** 傳入 Argon2 的 `K`（Secret Key）參數（或先與密碼做 HMAC），但切記妥善規劃金鑰輪替策略。
4. **登入時透明重算升級（Transparent Re-hash on Login）：** 當系統未來升級硬體或提高 OWASP 參數（例如從選項 B 調升至更高 `m` 或 `t`）時，於使用者成功登入驗證舊雜湊後，立即以新參數重新計算雜湊並寫回資料庫，即可在不強制使用者重設密碼的前提下完成平滑升級。

以下提供四種主流後端語言的 Argon2id 實作範例（皆以 OWASP 選項 B `m=19456, t=2, p=1` 或選項 A `m=47104, t=1, p=1` 為基準）：

### Go（`golang.org/x/crypto/argon2`）

```go
package auth

import (
	"crypto/rand"
	"crypto/subtle"
	"encoding/base64"
	"errors"
	"fmt"
	"strings"

	"golang.org/x/crypto/argon2"
)

const (
	memKiB  uint32 = 19456 // OWASP Option B: 19 MiB (Option A: 47104)
	timeItr uint32 = 2     // Option B: t=2 (Option A: t=1)
	threads uint8  = 1     // p=1
	keyLen  uint32 = 32    // 32-byte tag
	saltLen        = 16    // 16-byte CSPRNG salt
)

func HashPassword(password string) (string, error) {
	salt := make([]byte, saltLen)
	if _, err := rand.Read(salt); err != nil {
		return "", err
	}
	hash := argon2.IDKey([]byte(password), salt, timeItr, memKiB, threads, keyLen)
	b64Salt := base64.RawStdEncoding.EncodeToString(salt)
	b64Hash := base64.RawStdEncoding.EncodeToString(hash)
	return fmt.Sprintf("$argon2id$v=%d$m=%d,t=%d,p=%d$%s$%s",
		argon2.Version, memKiB, timeItr, threads, b64Salt, b64Hash), nil
}

func VerifyPassword(password, encoded string) (bool, error) {
	parts := strings.Split(encoded, "$")
	if len(parts) != 6 || parts[1] != "argon2id" {
		return false, errors.New("invalid PHC argon2id string")
	}
	var version int
	var m, t uint32
	var p uint8
	if _, err := fmt.Sscanf(parts[2], "v=%d", &version); err != nil {
		return false, err
	}
	if _, err := fmt.Sscanf(parts[3], "m=%d,t=%d,p=%d", &m, &t, &p); err != nil {
		return false, err
	}
	salt, err := base64.RawStdEncoding.DecodeString(parts[4])
	if err != nil {
		return false, err
	}
	expected, err := base64.RawStdEncoding.DecodeString(parts[5])
	if err != nil {
		return false, err
	}
	computed := argon2.IDKey([]byte(password), salt, t, m, p, uint32(len(expected)))
	return subtle.ConstantTimeCompare(computed, expected) == 1, nil
}
```

### Python（`argon2-cffi`）

```python
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError

# OWASP Option B (19 MiB, t=2, p=1) — benchmark and raise time_cost for 100-300 ms
ph = PasswordHasher(
    time_cost=2,
    memory_cost=19456,
    parallelism=1,
    hash_len=32,
    salt_len=16,
)

def hash_password(password: str) -> str:
    return ph.hash(password)

def verify_and_upgrade(password: str, stored_hash: str) -> tuple[bool, str | None]:
    try:
        ph.verify(stored_hash, password)
    except VerifyMismatchError:
        return False, None
    new_hash = ph.hash(password) if ph.check_needs_rehash(stored_hash) else None
    return True, new_hash
```

### Rust（`argon2` crate）

```rust
use argon2::{
    password_hash::{rand_core::OsRng, PasswordHash, PasswordHasher, PasswordVerifier, SaltString},
    Algorithm, Params, Version, Argon2,
};

pub fn hash_password(password: &str) -> Result<String, argon2::password_hash::Error> {
    let salt = SaltString::generate(&mut OsRng);
    // OWASP Option A: 47104 KiB (46 MiB), t=1, p=1, output=32 bytes
    let params = Params::new(47104, 1, 1, Some(32))?;
    let argon2 = Argon2::new(Algorithm::Argon2id, Version::V0x13, params);
    Ok(argon2.hash_password(password.as_bytes(), &salt)?.to_string())
}

pub fn verify_password(password: &str, phc_hash: &str) -> bool {
    let Ok(parsed) = PasswordHash::new(phc_hash) else {
        return false;
    };
    Argon2::default()
        .verify_password(password.as_bytes(), &parsed)
        .is_ok()
}
```

### Node.js（`node:crypto` 原生內建或 `argon2` 套件）

Node.js 24+ 已於原生 `node:crypto` 內建 `crypto.argon2`（亦可使用跨版本穩定的 `argon2` npm 套件）：

```javascript
import argon2 from "argon2";

// OWASP Option B: m=19456 KiB (19 MiB), t=2, p=1
const OPTIONS = {
  type: argon2.argon2id,
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
  hashLength: 32,
};

export async function hashPassword(password) {
  return argon2.hash(password, OPTIONS);
}

export async function verifyPassword(password, storedHash) {
  return argon2.verify(storedHash, password);
}
```

## 5. FIPS 140 與 NIST SP 800-63B 實務合規邊界

雖然 `Argon2id` 是目前密碼儲存實務的首選，但在受美國聯邦或高度法規監管的架構（例如 FedRAMP、國防承包或政府採購系統）中，實務上仍必須釐清標準建議與密碼模組驗證之間的邊界：

- **FIPS 140 與 NIST 核准清單差異**：雖然美國 **[NIST SP 800-63B](https://pages.nist.gov/800-63-3/sp800-63b.html)**（2017 年 Rev. 3 第 5.1.1.2 節）鼓勵使用記憶體困難函式來抵禦離線攻擊，並列舉 `PBKDF2`（`SP 800-132`）與 `Balloon` 作為合規範例；到了 **[NIST SP 800-63B-4](https://pages.nist.gov/800-63-4/sp800-63b/authenticators/#passwordver)**（2025 年第 3.1.1.2 節），條文更進一步直接指向 **[`SP 800-132`](https://csrc.nist.gov/pubs/sp/800/132/final)**（或 NIST 更新之密碼雜湊指引）。然而，**Argon2** 目前仍不在 `SP 800-132` 或 CMVP **[FIPS 140-3](https://csrc.nist.gov/pubs/fips/140-3/final)** 核准演算法清單（`SP 800-140C Rev. 2`）內。
- **OWASP 的 FIPS 合規替代方案**：若系統必須通過嚴格的 FIPS 140-2 / FIPS 140-3 驗證環境，[OWASP Password Storage Cheat Sheet (PBKDF2)](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html#pbkdf2) 明確建議改採 **`PBKDF2-HMAC-SHA256` 至少 600,000 次迭代**（或 `PBKDF2-HMAC-SHA512` `220,000` 次迭代），而不能直接選用 Argon2id。

---

<p class="mfig-source-note"><span class="mfig-source-label">參考文獻與原始連結</span> <a href="https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html" target="_blank" rel="noopener noreferrer">OWASP Password Storage Cheat Sheet</a> · <a href="https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html#pbkdf2" target="_blank" rel="noopener noreferrer">OWASP Password Storage Cheat Sheet — PBKDF2</a> · <a href="https://www.rfc-editor.org/rfc/rfc9106" target="_blank" rel="noopener noreferrer">RFC 9106: Argon2 Memory-Hard Function for Password Hashing and Proof-of-Work Applications</a> · <a href="https://pages.nist.gov/800-63-4/sp800-63b/authenticators/#passwordver" target="_blank" rel="noopener noreferrer">NIST SP 800-63B-4 (Section 3.1.1.2)</a> · <a href="https://pages.nist.gov/800-63-3/sp800-63b.html" target="_blank" rel="noopener noreferrer">NIST SP 800-63B Rev. 3</a> · <a href="https://csrc.nist.gov/pubs/sp/800/132/final" target="_blank" rel="noopener noreferrer">NIST SP 800-132</a> · <a href="https://csrc.nist.gov/pubs/fips/140-3/final" target="_blank" rel="noopener noreferrer">FIPS 140-3</a> · <a href="https://github.com/P-H-C/phc-winner-argon2" target="_blank" rel="noopener noreferrer">P-H-C/phc-winner-argon2</a> · <a href="https://www.password-hashing.net/" target="_blank" rel="noopener noreferrer">Password Hashing Competition (PHC)</a></p>
