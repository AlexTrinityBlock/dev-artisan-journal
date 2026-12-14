---
title: "深入解析 Cloudflare 全球 DNS 管線：Targeted Zone Builds 與 Quicksilver KV 分發架構"
description: "剖析 Cloudflare 兩代權威 DNS 核心工程革新：從 Quicksilver 以 LMDB 與拉取式扇出樹承載每日 2.5 兆次讀取，到 Targeted Zone Builds 結合 Kafka Soft Committing 實現記憶體大降 85%、P99 建置延遲縮減 12 倍。"
pubDate: 2026-12-15T08:00:00+08:00
category: "Architecture"
tags: ["Cloudflare", "DNS", "分散式系統", "Quicksilver", "LMDB", "Kafka"]
keywords: ["Cloudflare DNS", "Targeted Zone Builds", "Quicksilver KV", "LMDB Copy-on-Write", "Kafka Soft Committing", "權威 DNS", "Zone Builder", "邊緣節點分發"]
featured: false
author: "Alex.Hsiao"
readTime: "14 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "Cloudflare 全球 DNS 管線技術文章封面：從控制平面 Targeted Zone Builds 到邊緣節點 Quicksilver KV 分發架構"
---

# 深入解析 Cloudflare 全球 DNS 管線：Targeted Zone Builds 與 Quicksilver KV 分發架構

<figure class="mfig">
  <img src="/images/cloudflare-dns-quicksilver/quicksilver-hero.avif" alt="Cloudflare Quicksilver 分散式鍵值儲存系統主視覺圖，呈現全球邊緣組態分發架構" width="1200" height="630" loading="eager" />
  <figcaption>Cloudflare 全球權威 DNS 管線結合了控制平面的高吞吐量 Zone Builder，以及負責全球同步的 LMDB 鍵值儲存系統 Quicksilver。</figcaption>
</figure>

當開發者在 Cloudflare 儀表板或透過 API 修改一筆 DNS 紀錄時，這項變更必須在數秒內於核心**控制平面（Control Plane）**編譯成權威區域（Zone）資料，並同步至全球數百個**邊緣節點（Edge PoPs）**。為了在網際網路規模下實現低延遲與高穩定性，Cloudflare 先後完成了兩次關鍵架構革新：2020 年推出的 **Quicksilver** 以 **LMDB** 搭配拉取式扇出樹（Pull-based Fan-out Tree）取代鎖定競爭嚴重的 Kyoto Tycoon，承載每日 **2.5 兆次讀取**；2026 年推出的 **Targeted Zone Builds** 則透過 **Kafka Soft Committing** 與精準編譯排程取代暴力全量重建，將 Zone Builder 峰值記憶體大降 **85%**（79 GiB 降至 12 GiB），並把 **P99** 建置延遲縮減 **12 倍**（14.6 分鐘降至 1.21 分鐘）。

<p class="mfig-source-note"><span class="mfig-source-label">原文與一手來源</span> <a href="https://blog.cloudflare.com/dns-targeted-zone-builds/" target="_blank" rel="noopener noreferrer">How we halved DNS build delay and cut memory use by 85%</a> · <a href="https://blog.cloudflare.com/introducing-quicksilver-configuration-distribution-at-internet-scale/" target="_blank" rel="noopener noreferrer">Introducing Quicksilver: Configuration Distribution at Internet Scale</a></p>

---

## 1. 白話技術名詞表：DNS 與分散式系統關鍵詞

這兩套系統橫跨 DNS 協定語意、儲存引擎底層與串流排程設計。以下用白話釐清每個核心術語：

| 術語 / 縮寫 | 白話工程解釋 |
| :--- | :--- |
| **DNS（Domain Name System）** | 網際網路的電話簿，負責把人類可讀的網域名稱（如 `example.com`）轉譯為機器可連線的 IP 位址與服務紀錄。 |
| **Authoritative DNS（權威 DNS）** | 網域紀錄的最終事實來源。不同於幫使用者快取答案的遞迴解析器，權威伺服器直接依據網域擁有者發布的組態回答查詢。 |
| **Zone 與 Zone Apex** | **Zone（區域）**是網域及其子網域的 DNS 管理邊界；**Zone Apex（區域頂點）**則是不帶 `www.` 的根網域本身（例如 `example.com`），涉及 `SOA`（**Start of Authority**，儲存區域序號與更新計時器）、`NS` 與 **CNAME 扁平化**（由於 DNS 標準禁止在區域頂點使用 `CNAME`，系統會在編譯或查詢時將根網域 `CNAME` 解析為 `A`/`AAAA` IP 位址）。 |
| **紀錄類型（`A`、`TXT`、`CAA`、`CNAME`、`NS`、`DNSSEC`、Wildcard）** | **`A`** 將網域對應至 IPv4 位址；**`TXT`** 儲存網域驗證權杖或郵件 SPF 政策等任意文字；**`CAA`** 指定誰能為網域簽發 TLS 憑證；**`CNAME`** 設定別名指向；**`NS`** 將子網域委派給其他名稱伺服器；**`DNSSEC`**（Domain Name System Security Extensions，網域名稱系統安全擴充）透過加密簽章防止 DNS 偽造；**Wildcard（`*` 萬用字元）**則匹配所有未明確設定的子網域。 |
| **Control Plane vs. Edge PoP** | **Control Plane（控制平面）**是處理 API 寫入、驗證與編譯區域檔的核心中樞；**Edge PoP（邊緣接入點）**則是遍布全球的資料中心，負責以最低延遲回應終端使用者的 DNS 查詢。 |
| **KV Store（鍵值儲存系統）** | 以唯一鍵（Key）快速存取對應數值（Value）的資料庫，極適合邊緣節點的高並發 DNS 與路由規則查詢。 |
| **LMDB（Lightning Memory-Mapped Database）** | 一種高效能嵌入式 **B+ 樹**（一種平衡且適合磁碟／記憶體映射存取的索引樹狀結構）鍵值資料庫，透過 `mmap` 將檔案直接映射進記憶體，支援跨多行程的無鎖並發讀取。 |
| **Copy-on-Write（CoW，寫入時複製）/ Append-Only** | 修改資料時不直接覆蓋原有磁碟頁，而是將新資料寫入新頁面並原子切換根指標，確保程式崩潰時舊快照依然完整無損。 |
| **`fsync` 與 `SIGKILL`** | **`fsync`** 強制作業系統將記憶體緩衝區資料刷入實體磁碟；**`SIGKILL`** 是無法攔截的強制終止訊號。若無 CoW 或 `fsync` 保護，寫入中途遭 `SIGKILL` 容易損毀資料庫檔案。 |
| **P99 / P99.9 延遲** | 第 99（或第 99.9）百分位延遲，代表 99%（或 99.9%）的請求皆快於此數值。長尾延遲能揭露平均值所掩蓋的鎖定競爭與記憶體停頓。 |
| **Kafka、Partition 與 Committed Offset** | **Apache Kafka** 是分散式事件日誌；主題（Topic）拆分為有序的 **Partition（分區）**，消費者透過儲存 **Committed Offset（已提交位移）**來記錄最後安全處理完畢的位置。 |
| **Soft Committing（軟提交）** | 在記憶體中追蹤進行中的任務狀態，將分區消費進度與耗時的背景任務解耦，避免單一慢任務卡住整個分區，同時在崩潰時仍能安全重試。 |
| **Replica Lag（副本延遲）** | 資料從控制平面寫入源頭出發，到實際出現在下游邊緣副本之間的時間落差。 |
| **CRC 與 Snappy** | **CRC（循環冗餘校驗）**用於快速偵測網路傳輸中的資料毀損；**Snappy** 則是優先考量低 CPU 開銷的高速壓縮演算法。 |
| **OOM（Out of Memory）與 GiB** | **OOM** 是行程耗盡可用記憶體時觸發的致命錯誤，常見於一次將數千萬筆 DNS 紀錄全部載入記憶體重編譯的場景。**GiB（Gibibyte）**等於 $1024^3$ 位元組（約 $1.074\text{ GB}$），是作業系統核心與基礎設施監控常用的二進位記憶體單位。 |
| **Workers 與 Durable Objects** | **Cloudflare Workers** 是運行於邊緣的無伺服器函式；**Durable Objects** 則將無伺服器運算與單執行緒強一致儲存結合，實現有狀態的全球協調節點。 |

---

## 2. 端到端架構總覽：從控制平面到邊緣節點

要理解 Cloudflare 為何同時需要 **Targeted Zone Builds** 與 **Quicksilver**，最直觀的方式是追蹤一筆 DNS 修改的完整旅程。整條管線清楚劃分為兩半：核心控制平面的**編譯層**，以及通往全球 Edge PoP 的**分發層**。

<figure class="mfig">
  <img src="/images/cloudflare-dns-quicksilver/end-to-end-control-to-edge-zh-hant.svg" alt="Cloudflare 端到端 DNS 架構圖：控制平面透過 Kafka Soft Committing 與 Targeted Zone Builder 編譯區域差異，再經由 Quicksilver 的 LMDB 拉取式扇出樹分發至全球邊緣節點" loading="lazy" />
  <figcaption>圖 1 — Cloudflare 端到端 DNS 管線：控制平面藉由 Kafka Soft Committing 與 Targeted Zone Builds 產出最小化區域差異，再寫入 Quicksilver 的 LMDB 拉取式扇出樹同步至全球邊緣節點。</figcaption>
</figure>

只要**控制平面（Zone Builder）**在編譯 2,000 萬筆紀錄的區域時卡住或發生 OOM，新組態就無法進入資料庫；反之，若**分發層（Quicksilver）**出現寫入鎖定競爭或複製延遲，編譯好的資料也無法及時送達邊緣伺服器。

---

## 3. 上篇 — Quicksilver：在網際網路規模下取代 Kyoto Tycoon（2020）

2020 年之前，Cloudflare 使用基於 Kyoto Cabinet 的 **Kyoto Tycoon（KT）** 進行全球 DNS 與邊緣組態分發。隨著邊緣規模擴張，KT 成為嚴重的維運瓶頸，**SRE（Site Reliability Engineering，網站可靠性工程）團隊每週必須耗費 48 小時的人工維運工時（toil，重複性的手動維運作業）**來維持叢集穩定。

### Kyoto Tycoon 為何在競爭下崩潰

KT 的架構存在三個無法克服的瓶頸：

1. **獨佔寫入鎖（`accept` 與 `synchronize`）**：KT 在 `kcplandb.h`（`accept`）與 `kcfile.cc`（`synchronize`）中的內部鎖機制會讓讀取請求排隊等待寫入。僅僅極少量的寫入就會引爆長尾延遲：**0 個寫入者**時 P99 讀取延遲為 **9 ms**；**1 個寫入者**飆升至 **154 ms**；**2 個寫入者**更暴增至 **701 ms**。
2. **崩潰毀損與脆弱複製**：若未在每次寫入時執行 `fsync`，程序崩潰或斷電就可能導致資料庫檔案靜默損毀；而其基於時間戳的複製機制（`write_rts`）也極易受到時鐘偏移影響而漏失更新。
3. **無法零停機升級**：重啟或升級 KT 行程會直接中斷本地邊緣讀取服務，讓例行維護成為高風險操作。

<figure class="mfig">
  <img src="/images/cloudflare-dns-quicksilver/kt-contention-latency.avif" alt="Kyoto Tycoon 寫入競爭下的讀取延遲圖表：無寫入者 P99 為 9ms，1 個寫入者升至 154ms，2 個寫入者達 701ms" width="1200" height="620" loading="lazy" />
  <figcaption>圖 2 — Kyoto Tycoon 在寫入競爭下的讀取延遲：P99 延遲從無寫入時的 9 ms 急遽惡化至 154 ms（1 寫入者）與 701 ms（2 寫入者）。來源：<a href="https://blog.cloudflare.com/introducing-quicksilver-configuration-distribution-at-internet-scale/" target="_blank" rel="noopener noreferrer">Introducing Quicksilver: Configuration Distribution at Internet Scale</a>。</figcaption>
</figure>

### Quicksilver 的 LMDB 基礎與拉取式扇出樹

Cloudflare 從零打造 **Quicksilver** 取而代之，在每個節點本地採用 **LMDB**，全球同步則改用**拉取式扇出複製樹（Pull-based Fan-out Tree）**：

- **無鎖多行程讀取**：LMDB 透過 `mmap` 將資料庫檔案直接映射至記憶體，底層採用 **Copy-on-Write（CoW）** B+ 樹。多個本地 DNS 與代理工作行程可以完全無鎖地同時讀取記憶體，即使單一寫入者正在附加新的 CoW 頁面也不受影響。
- **不依賴 `fsync` 停頓的崩潰安全性**：由於 CoW 從不原地覆寫使用中的資料頁，即使遭遇突發 `SIGKILL` 或斷電，上一個已提交的根指標仍保持完好，徹底根除 KT 式檔案損毀並支援即時一致性快照。
- **拉取式扇出複製樹**：由一個**獲選的單一資料中心（Elected Single DC）**彙整所有寫入並賦予**單調遞增序號（Monotonic Sequence ID）**，再透過多層拉取樹（**top-mains → main-nodes → edge nodes**）逐層分發。
- **傳輸最佳化**：寫入每 **500 ms** 批次聚合一次，經 **Snappy** 壓縮並附帶 **CRC 校驗碼**確保端到端資料正確性。

<figure class="mfig">
  <img src="/images/cloudflare-dns-quicksilver/quicksilver-fanout-tree.avif" alt="Quicksilver 拉取式扇出複製樹架構圖：從獲選單一資料中心流經 top-mains、main-nodes 到邊緣節點" width="1200" height="675" loading="lazy" />
  <figcaption>圖 3 — Quicksilver 拉取式扇出樹：由獲選單一資料中心分配單調序號，將 500 ms Snappy 壓縮與 CRC 校驗的批次資料經 top-mains 與 main-nodes 傳遞至邊緣節點。來源：<a href="https://blog.cloudflare.com/introducing-quicksilver-configuration-distribution-at-internet-scale/" target="_blank" rel="noopener noreferrer">Introducing Quicksilver: Configuration Distribution at Internet Scale</a>。</figcaption>
</figure>

### Quicksilver 生產環境成效

將本地讀取與複製寫入徹底解耦後，Quicksilver 規模已擴展至超過 **90,000 個資料庫實例**，每日處理 **2.5 兆次讀取**與 **3,000 萬次寫入**，平均讀取延遲降至**微秒（microsecond）等級**，**P99 延遲較 Kyoto Tycoon 降低兩個數量級**。

---

## 4. 下篇 — DNS Targeted Zone Builds：延遲減半、記憶體大降 85%（2026）

當 Quicksilver 解決了邊緣分發問題後，下一個瓶頸出現在上游的 **Zone Builder**——負責在寫入 Quicksilver 之前，將客戶的 DNS 紀錄編譯成權威區域結構的控制平面服務。

### 舊版全量重建的瓶頸

Cloudflare 的 Zone Builder 每秒需處理約 **~700 筆紀錄變更**與 **~100 筆其他區域事件**，而最大型的客戶區域更擁有超過 **2,000 萬筆紀錄（>20M records）**。在舊架構下，*任何*單一紀錄的修改（哪怕只是新增一筆 `TXT` 或 `A` 紀錄）都會觸發**全量區域重建（Full Zone Rebuild）**：

1. 每次變更都迫使 Zone Builder 重新擷取並將該區域的所有紀錄載入記憶體。
2. 當多個編輯同時命中超過 2,000 萬筆紀錄的大型區域時，記憶體用量劇烈飆升並引發 **OOM** 崩潰風險。
3. 龐大區域佔據工作佇列，導致 **Kafka** 消費速率在 **300 至 1,550 msg/s** 之間劇烈震盪，**P99 建置延遲**更拉長至 **14.6 分鐘**。

<figure class="mfig">
  <img src="/images/cloudflare-dns-quicksilver/dns-propagation-pipeline.avif" alt="Cloudflare DNS 傳播管線示意圖：紀錄變更經由 API 與 Kafka 進入 Zone Builder 再寫入 Quicksilver" width="1200" height="630" loading="lazy" />
  <figcaption>圖 4 — 導入 Targeted Zone Builds 前的 DNS 傳播管線：單筆紀錄異動即觸發 Zone Builder 重新載入整份區域。來源：<a href="https://blog.cloudflare.com/dns-targeted-zone-builds/" target="_blank" rel="noopener noreferrer">How we halved DNS build delay and cut memory use by 85%</a>。</figcaption>
</figure>

### 統一規劃與排程器（Unified Planner & Scheduler）與 Kafka Soft Committing

為了在保留嚴格順序保證的前提下淘汰暴力全量重建，Cloudflare 導入了結合 **Kafka Soft Committing** 的**統一規劃與排程器（Unified Planner and Scheduler）**：

<figure class="mfig">
  <img src="/images/cloudflare-dns-quicksilver/planner-unified-scheduler.avif" alt="Unified Planner and Scheduler 架構圖：分析 DNS 變更事件並合併冗餘更新為精準建置任務" width="1200" height="640" loading="lazy" />
  <figcaption>圖 5 — 統一規劃與排程器會檢查傳入的 DNS 事件、合併重複異動，並僅派發所需的最小建置範圍。來源：<a href="https://blog.cloudflare.com/dns-targeted-zone-builds/" target="_blank" rel="noopener noreferrer">How we halved DNS build delay and cut memory use by 85%</a>。</figcaption>
</figure>

在傳統 Kafka 消費者設計中，唯有工作完成後才能推進 **Committed Offset**。但若同一個 **Partition** 上有一筆耗時數分鐘的 2,000 萬筆紀錄全量重建，後續所有小型更新都會遭到隊頭阻塞（Head-of-Line Blocking）；若提前提交位移，程式崩潰時又會遺失事件。**Soft Committing** 將位移追蹤與任務執行解耦：排程器在記憶體中獨立追蹤進行中的任務，並僅將耐久的 Kafka **Committed Offset** 推進至最舊且尚未完成的事件位置，讓輕量的精準建置能立刻完成而不被卡住。

<figure class="mfig">
  <img src="/images/cloudflare-dns-quicksilver/kafka-soft-committing.avif" alt="Kafka Soft Committing 運作圖：獨立追蹤進行中的精準建置任務而不阻塞分區消費" width="1200" height="620" loading="lazy" />
  <figcaption>圖 6 — Kafka Soft Committing 獨立追蹤進行中的建置狀態，確保快速的精準建置不會被偶發的大型區域重建阻塞。來源：<a href="https://blog.cloudflare.com/dns-targeted-zone-builds/" target="_blank" rel="noopener noreferrer">How we halved DNS build delay and cut memory use by 85%</a>。</figcaption>
</figure>

### 五種精準建置類型（5 Build Types）

由於 DNS 協定存在跨紀錄相依性——例如 **Wildcard（`*`）** 匹配、**Zone Apex** 的 `CNAME` 扁平化、**`NS`** 委派邊界與 **`CAA`** 繼承——並非所有變更都能單獨修補。Planner 將每次建置精確分類為以下**五種建置類型**：

| 建置類型 | 佔比 | 觸發時機與原因 |
| :--- | :--- | :--- |
| **`Resources only`（僅資源紀錄）** | **86.81%** | 一般紀錄新增、修改或刪除，不涉及區域級中繼資料、Apex 規則或委派邊界變動。 |
| **`Full zone`（全量區域）** | **7.04%** | 結構性異動（例如複雜萬用字元或委派拓樸改變、異常恢復），確實需要重編整張區域圖。 |
| **`Resources and metadata`（資源與中繼資料）** | **2.54%** | 紀錄更新同時伴隨區域層級中繼資料變動（如 DNSSEC 或 SOA 參數）。 |
| **`Apex and metadata`（頂點與中繼資料）** | **2.30%** | 發生於 **Zone Apex** 的變更，影響根網域 `CNAME` 扁平化、`NS`、`SOA` 或 `CAA` 評估與中繼資料。 |
| **`Purge`（清除）** | **1.30%** | 將整份區域從權威邊緣儲存中完全移除或下線。 |

合計下來，**92.95% 的建置成功避開了全量重建**（`86.81% + 2.54% + 2.30% + 1.30%`），整體全量建置次數也減少了 **約 40%**。

<figure class="mfig">
  <img src="/images/cloudflare-dns-quicksilver/build-types-breakdown.avif" alt="五種 DNS 精準建置類型佔比圖：Resources only 86.81%、Full zone 7.04%、Resources and metadata 2.54%、Apex and metadata 2.30%、Purge 1.30%" width="1200" height="620" loading="lazy" />
  <figcaption>圖 7 — 五種 DNS 建置類型分佈：92.95% 的建置略過全量重編譯，其中 Resources-only 佔 86.81%。來源：<a href="https://blog.cloudflare.com/dns-targeted-zone-builds/" target="_blank" rel="noopener noreferrer">How we halved DNS build delay and cut memory use by 85%</a>。</figcaption>
</figure>

### 影子驗證：以 Workers 與 Durable Objects 打造 Mirror Zone Builder

在將正式流量切換至 Targeted Zone Builds 之前，Cloudflare 利用 **Cloudflare Workers** 與 **Durable Objects** 建構了 **Mirror Zone Builder**，在影子模式下逐一比對舊版全量建置與新版精準建置的輸出結果。在 **234,313 個比對區域**中，雙邊差異率僅為 **0.31%**，讓工程師得以在任何正式客戶受影響之前，精準修復萬用字元與 Apex 扁平化等極端邊界案例。

### 記憶體、延遲與 Kafka 穩定性成果

全面上線後，Targeted Zone Builds 徹底改寫了 Zone Builder 叢集的資源曲線：

- **峰值記憶體**：從 **79 GiB 降至 12 GiB**（**大降 85%**）。
- **平均記憶體**：從 **49 GiB 降至 7 GiB**（**大降 86%**）。
- **長尾 P99 建置延遲**：從 **14.6 分鐘驟降至 1.21 分鐘**（**縮減 12 倍**）。
- **中位數建置延遲**：從 **約 7.7 秒減半至約 3.3 秒**。
- **Kafka 消費穩定度**：消除了 **300–1,550 msg/s** 的劇烈震盪，穩定維持在 **600–800 msg/s**。

<figure class="mfig">
  <img src="/images/cloudflare-dns-quicksilver/zone-builder-memory-drop.avif" alt="Zone Builder 記憶體用量下降曲線圖：峰值記憶體從 79 GiB 降至 12 GiB（降幅 85%），平均記憶體從 49 GiB 降至 7 GiB（降幅 86%）" width="1200" height="600" loading="lazy" />
  <figcaption>圖 8 — 導入 Targeted Zone Builds 後的 Zone Builder 記憶體表現：峰值記憶體大降 85%（79 GiB → 12 GiB），平均記憶體大降 86%（49 GiB → 7 GiB）。來源：<a href="https://blog.cloudflare.com/dns-targeted-zone-builds/" target="_blank" rel="noopener noreferrer">How we halved DNS build delay and cut memory use by 85%</a>。</figcaption>
</figure>

<figure class="mfig">
  <img src="/images/cloudflare-dns-quicksilver/p99-build-delay-log.avif" alt="對數座標圖顯示 DNS P99 建置延遲從 14.6 分鐘縮減 12 倍至 1.21 分鐘，中位數延遲從約 7.7 秒減半至約 3.3 秒" width="1200" height="600" loading="lazy" />
  <figcaption>圖 9 — 對數座標下的 DNS 建置延遲：P99 長尾延遲縮減 12 倍（14.6 分鐘 → 1.21 分鐘），中位數延遲亦從 ~7.7 秒減半至 ~3.3 秒。來源：<a href="https://blog.cloudflare.com/dns-targeted-zone-builds/" target="_blank" rel="noopener noreferrer">How we halved DNS build delay and cut memory use by 85%</a>。</figcaption>
</figure>

---

## 5. 關鍵工程啟示

1. **儲存並發模型必須貼合讀寫比例**：邊緣 DNS 屬於極端讀多寫少場景（每日 2.5 兆次讀取 vs. 3,000 萬次寫入）。從鎖定競爭嚴重的 Kyoto Tycoon 切換至 **LMDB 的無鎖 `mmap` Copy-on-Write**，徹底消除讀寫干擾並將 P99 延遲降低兩個數量級。
2. **拉取式扇出樹比扁平推送更穩健**：透過獲選單一資料中心分配單調序號，並以 **500 ms Snappy + CRC 批次**沿 **top-mains → main-nodes → edge nodes** 傳遞，能有效避免源頭遭遇驚群效應（Thundering Herd，大量節點在故障後同時重試導致的瞬間過載）。
3. **別為了一筆異動重編 2,000 萬筆紀錄**：將異動劃分為**五種精準建置類型**，讓 **92.95%** 的 DNS 建置略過全量重載，使峰值記憶體大降 **85%**、P99 延遲縮減 **12 倍**。
4. **將 Kafka 位移推進與長尾任務解耦**：**Soft Committing** 讓偶發的 2,000 萬筆紀錄全量重建不再阻塞同一分區上的數千筆亞秒級精準更新。
5. **用影子模式驗證增量狀態機**：透過 **Workers + Durable Objects** 比對 **234,313 個區域**（捕捉 **0.31%** 的邊界差異率），讓核心 DNS 架構重寫能以可驗證、零意外的方式平滑上線。

<p class="mfig-source-note"><span class="mfig-source-label">原文與一手來源</span> <a href="https://blog.cloudflare.com/dns-targeted-zone-builds/" target="_blank" rel="noopener noreferrer">How we halved DNS build delay and cut memory use by 85%</a> · <a href="https://blog.cloudflare.com/introducing-quicksilver-configuration-distribution-at-internet-scale/" target="_blank" rel="noopener noreferrer">Introducing Quicksilver: Configuration Distribution at Internet Scale</a></p>
