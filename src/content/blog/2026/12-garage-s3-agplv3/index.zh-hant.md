---
title: "Garage（AGPLv3）深度解析：~7 MiB 閒置記憶體的 CRDT 跨區 S3 儲存，以及刻意捨棄的 S3 功能清單"
description: "深入剖析 Deuxfleurs Garage（v2.6.0 / v3.0.0-beta1，AGPLv3）：無主節點 Dynamo 一致性雜湊環與 CRDT 元資料、1-RTT 廣域網容錯、~7 MiB 閒置佔用、內建 Web Admin UI、官方跨區延遲基準，以及明確不支援的 S3 功能（無 Versioning、無 Object Lock、無 JSON Bucket Policy）。"
pubDate: 2026-12-03T00:52:58+01:00
category: "Engineering"
tags: ["Garage", "S3", "Object Storage", "AGPLv3", "CRDT", "Rust", "Distributed Systems"]
keywords: ["Garage S3", "Deuxfleurs Garage", "S3 物件儲存", "CRDT", "Dynamo 一致性雜湊", "跨區分散式儲存", "AGPLv3", "Rust 分散式系統", "基礎設施工程師", "雲端儲存架構"]
featured: false
author: "Alex.Hsiao"
readTime: "10 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "Garage AGPLv3 封面圖：結合 Garage 官方標誌、256 分區 Dynamo 雜湊環、CRDT 元資料與三節點異地分散式架構"
---

# Garage（AGPLv3）深度解析：~7 MiB 閒置記憶體的 CRDT 跨區 S3 儲存，以及刻意捨棄的 S3 功能清單

在自建（Self-hosted）S3 相容物件儲存的世界裡，多數分散式系統的預設假設都是「同一個機房、高速低延遲內網、同構的企業級伺服器」。但只要你的真實環境變成**分散在不同城市的幾台廉價 VPS、異質規格的邊緣節點、或是跨廣域網（WAN）的 3 節點小叢集**，傳統依賴 Raft 或 Paxos 強一致性共識鎖的架構，往往會在跨區延遲與記憶體開銷上顯得格格不入。

由法國非營利組織 **Deuxfleurs** 以 **Rust** 打造的 **Garage**（採 **AGPLv3** 授權，穩定線推進至 **`v2.6.0`** 並展開 **`v3.0.0-beta1`** 測試），選擇了一條截然不同的技術路線：**捨棄中心共識鎖與過度龐雜的 S3 企業規範，以 Dynamo 式 256 分區一致性雜湊環搭配 CRDT（Conflict-free Replicated Data Types）管理元資料，在閒置狀態僅約 7 MiB 記憶體佔用下實現 1-RTT 廣域網容錯。** 但這份輕量與韌性並非沒有代價——Garage 也非常明確地捨棄了 **Object Versioning、Object Lock 與標準 JSON Bucket Policy** 等進階功能。這篇文章將完整拆解它的架構設計、Web Admin 介面、官方跨區延遲基準，以及上生產前必須核對的 S3 相容性邊界。

<div class="mfig-lead">
  <div class="mfig-lead-head">
    <span class="mfig-lead-kicker">30 秒重點總覽 // DEUXFLEURS GARAGE（V2.6.0 / V3.0.0-BETA1 · AGPLV3）</span>
    <h3 class="mfig-lead-title">為跨區、異質硬體與低資源叢集而生的輕量 S3 引擎</h3>
    <p class="mfig-lead-sub">沒有中心 Master、不靠 Raft/Paxos 共識鎖，用 CRDT 與 Dynamo 雜湊環換取廣域網低延遲與極致省資源。</p>
  </div>
  <div class="mfig-lead-grid">
    <div>
      <strong>~7 MiB 閒置記憶體 · Rust 原生</strong>
      <span>無 GC 停頓壓力，單一二進位檔即可啟動節點；在樹莓派、低階 VPS 或異質舊主機上都能穩定運行 3 節點複製叢集。</span>
    </div>
    <div>
      <strong>Dynamo 雜湊環 × CRDT 元資料</strong>
      <span>透過 256 個分區的無主節點雜湊環分片資料，並以 CRDT 自動收斂元資料衝突，實現 1-RTT 跨區讀寫與離線後自動同步。</span>
    </div>
    <div>
      <strong>內建 Web Admin UI 與原生 CLI</strong>
      <span>除了標準 S3 API 與 <code>garage</code> CLI，亦提供清晰的 Web Admin 介面管理節點健康度、Layout、Bucket 與 Key 權限。</span>
    </div>
    <div>
      <strong>刻意捨棄的 S3 邊界</strong>
      <span><strong>無 Object Versioning、無 Object Lock（WORM）、無標準 JSON Bucket Policy</strong>；合規防竄改或依賴複雜 IAM 策略的場景請直接避開。</span>
    </div>
  </div>
</div>

<p class="mfig-source-note"><span class="mfig-source-label">官方原文來源</span> <a href="https://garagehq.deuxfleurs.fr/">Garage Official Site</a> · <a href="https://git.deuxfleurs.fr/Deuxfleurs/garage">Deuxfleurs/garage (Git)</a> · <a href="https://github.com/deuxfleurs-org/garage">deuxfleurs-org/garage (GitHub Mirror)</a> · <a href="https://garagehq.deuxfleurs.fr/documentation/design/internals/">Garage Internals</a> · <a href="https://garagehq.deuxfleurs.fr/documentation/design/benchmarks/">Garage Benchmarks</a> · <a href="https://garagehq.deuxfleurs.fr/documentation/reference-manual/s3-compatibility/">S3 Compatibility</a> · <a href="https://git.deuxfleurs.fr/Deuxfleurs/garage/releases/tag/v2.6.0">v2.6.0 Release</a> · <a href="https://git.deuxfleurs.fr/Deuxfleurs/garage/releases/tag/v3.0.0-beta1">v3.0.0-beta1 Release</a> · <a href="/zh-hant/blog/2026/12-self-hosted-s3-storage-2026/">站內專文：2026 六大自建 S3 物件儲存全盤點</a></p>

<div class="s3-brand-head"><span class="s3-brand-logo-wrap"><img class="s3-brand-logo s3-brand-logo--square" src="/images/garage-s3-agplv3/garage-logo.svg" alt="Garage 官方標誌" width="128" height="128" loading="lazy" /></span><span class="s3-brand-meta">AGPLV3 · 最少 3 節點 · CRDT + DYNAMO 雜湊環</span></div>

---

## 1. 為什麼 Deuxfleurs 要打造 Garage？從跨區現實到 ~7 MiB 閒置記憶體

Garage 最初並不是為了在資料中心跑出極限 Benchmark 而生的商業產品，而是法國非營利自託管組織 **Deuxfleurs** 為了解決自身痛點所開發的基礎設施：他們需要把網站、郵件與社群服務託管在分散於不同成員家中或不同地區機房的**異質硬體與低頻寬網路**上。

在這種環境下，傳統物件儲存很快就會暴露兩個結構性問題：

1. **強一致性共識（Raft / Paxos）在廣域網上代價高昂：** 每次元資料異動都必須跨區湊齊 Leader 與多數決（Quorum）往返確認，只要跨洲或跨城 RTT（Round-Trip Time）拉高到數十至上百毫秒，甚至只是其中一台機器短暫斷線，寫入延遲就會急遽惡化。
2. **重型架構無法塞進邊緣與低階節點：** 許多分散式儲存系統光是在閒置狀態就需要數百 MB 甚至數 GB 記憶體，還要額外維護獨立的協調服務或資料庫進程，對 1–2 GB RAM 的入門 VPS 或 ARM 單板機來說負擔過重。

Garage 用 **Rust** 從頭實作，沒有 Garbage Collection 帶來的記憶體膨脹與尾端延遲抖動，在無負載閒置狀態下的記憶體佔用僅約 **7 MiB**。在版本演進上，除了持續維護的 **`v2.6.0`** 穩定版本線之外，社群也已推出 **`v3.0.0-beta1`** 進行新世代功能與內部機制測試。不過在授權方面必須特別留意：**Garage 採用 `AGPLv3` 授權**——對於內部自建基礎設施或開源社群託管完全沒有問題，但若你的商業產品打算修改 Garage 並作為網路 SaaS 對外提供且不願開源修改碼，法務上就必須先做合規評估。

---

## 2. 核心架構拆解：無主節點 Dynamo 一致性雜湊環 × CRDT 元資料

要理解為什麼 Garage 能在跨區、低資源與節點偶發離線的條件下依然保持可用，關鍵在於它把「資料分片定位」與「元資料同步」拆成兩套相互配合、但都不依賴中心主節點的機制：

### 2.1 無主節點 Dynamo 256 分區一致性雜湊環

- **對等節點（Peer-to-Peer）設計：** Garage 叢集中沒有所謂的 Master、NameNode 或 Controller。每一台 `garage` 節點在地位上都是對等的，任何節點都能直接接收 S3 API 請求，並根據內部的路由表將區塊讀寫轉發給負責該分區的節點。
- **256 分區與 Zone 感知佈局（Layout）：** 整個雜湊空間固定切分為 **256 個分區（Partitions）**。管理者在規劃叢集時，會透過 Layout 指定每個節點所屬的 **Zone**（例如 `dc1`、`dc2`、`dc3`）與權重容量（Capacity）。Garage 在分配複本（例如常見的 3 份複製）時，會優先將同一分區的複本分散到不同的 Zone，確保單一機房或單一地理位置斷電時資料依然可讀可寫。
- **最少 3 節點才算真正發揮設計初衷：** 雖然測試時可以調整設定，但 Garage 的分散式複製與 Quorum 容錯模型是為**至少 3 個節點**設計的；如果你只有 1 台單機、且已經有穩定的 ZFS/XFS 磁碟陣列，選擇無狀態閘道器（例如 VersityGW）往往比硬跑 3 分區單節點更合適。

### 2.2 CRDT 元資料與 1-RTT 廣域網容錯

- **用 CRDT 取代中心鎖：** Garage 將 Bucket 清單、Access Key 權限與物件索引等元資料設計為 **CRDT（無衝突複製資料型別）**。這代表不同節點即使在網路分區（Partition）或高延遲期間各自更新狀態，事後只要重新連線，彼此交換狀態就能**自動依數學規則合併收斂（Converge）**，完全不需要人工介入解鎖或擔心腦裂造成資料庫損毀。
- **1-RTT 跨區讀寫特性：** 由於不必等待跨區的 Raft Leader 鎖定與多輪日誌提交，節點收到請求後只需與負責該分區的 Quorum 節點進行單次往返（**1-RTT**）即可完成確認。
- **資料與元資料路徑分離：** 每個節點在磁碟上清楚區分 **`Data`**（實際物件內容區塊）與 **`Metadata`**（CRDT 狀態與本地 KV 索引）兩個目錄，並搭配背景的 **Resync Queue（重新同步佇列）** 與 **Scrub（資料校驗）** 機制，在節點離線重連後自動補齊遺漏分片與偵測位元組損壞。

---

## 3. 內建 Web Admin UI 與雙軌維運體驗

過去許多極簡分散式儲存只提供 CLI 工具，對日常巡檢或讓開發者自助查看 Key 權限並不友善。除了完整的 `garage` CLI 與 Admin API 之外，Garage 也支援搭配清晰的 **Web Admin 介面**，讓維運團隊可以直接在瀏覽器中掌握叢集狀態與存取憑證。

<figure class="mfig-fig">
  <figcaption>
    <div class="mfig-tag">FIG 01 // GARAGE WEB ADMIN OVERVIEW</div>
    <div class="mfig-fig-title">Garage Web Admin 叢集總覽：節點健康度、剩餘空間、Resync 佇列與 Scrub 校驗</div>
    <p class="mfig-fig-sub">畫面顯示單節點測試環境（<code>t470</code>，位於 Zone <code>dc1</code>）的即時狀態，包含已連線節點數、預估可用的 Data 與 Metadata 空間，以及 <code>Resync queue</code>、<code>Resync error</code> 與 <code>Scrub corruption</code> 等關鍵維運指標。</p>
  </figcaption>
  <img src="/images/garage-s3-agplv3/webadmin-overview.avif" alt="Garage Web Admin Overview 介面截圖：顯示節點 t470 的連線狀態、152 GB 可用空間、Buckets 與 Access Keys 統計，以及 Data 與 Metadata 磁碟使用率與 Resync/Scrub 健康指標" width="1132" height="888" loading="lazy" />
</figure>

在 `Overview` 頁面中，維運人員可以一眼確認兩件最重要的事：第一是**叢集連線完整性**（`Connected Nodes` 與 `Storage Nodes` 狀態燈號）；第二是**背景同步與完整性指標**（`Resync queue`、`Resync error` 與 `Scrub corruption` 是否皆為 `0`），並且能分別監控 `Data` 與 `Metadata` 兩個儲存路徑的磁碟用量。

而在日常開發協作時，最實用的則是 `Access Keys` 管理頁面：

<figure class="mfig-fig">
  <figcaption>
    <div class="mfig-tag">FIG 02 // ACCESS KEY &amp; BUCKET PERMISSIONS</div>
    <div class="mfig-fig-title">Garage Access Keys 管理與一鍵匯出 S3 環境變數（Get S3 access variables）</div>
    <p class="mfig-fig-sub">在 <code>default access key</code>（<code>GK96f49a001087d9335adf403183d7fec2</code>）頁面中，可直接點擊 <code>Get S3 access variables</code> 取得連線設定，並於下方 <code>Buckets with access</code> 檢視該金鑰對特定 Bucket（例如 <code>default-bucket</code>）擁有的 <code>Read/Write/Owner</code> 權限。</p>
  </figcaption>
  <img src="/images/garage-s3-agplv3/webadmin-key-env.avif" alt="Garage Web Admin Access Keys 介面截圖：顯示金鑰 ID、Secret 複製欄位、Get S3 access variables 按鈕，以及下方 default-bucket 的 Read/Write/Owner 權限列表" width="1200" height="756" loading="lazy" />
</figure>

這張畫面也正好體現了 Garage 的權限哲學：**它沒有複雜的 AWS IAM JSON 策略樹，而是將「金鑰是否能建立 Bucket（`Can Create Buckets`）」與「該金鑰對個別 Bucket 的 `Read / Write / Owner` 授權」直接綁定在一起**。對小型團隊或自託管服務來說，這種設計直覺且不易出錯；但若你的工具鏈期待標準 AWS Bucket Policy，這就會變成下一節要談的相容性限制。

---

## 4. 官方跨區延遲基準實測：1-RTT 廣域網架構的真實代價與優勢

為了驗證 CRDT + Dynamo 無中心架構在廣域網上的實際表現，Deuxfleurs 官方在模擬的跨區叢集環境中做了一組控制變因基準測試，重點專門放在**「叢集內部節點通訊造成的 API 延遲」**（排除了磁碟與高並發爭搶的影響，進行 100 次量測，節點間設定 **100ms RTT + 20ms jitter**）。

以下兩張官方基準圖分別呈現了 **5 節點模擬跨區叢集**與 **跨 3 資料中心（6 節點、每個 DC 各 2 節點）**下，`garage 0.5.0` 與 `minio RELEASE.2021-11-24T23-19-33Z` 在五大核心 S3 端點的平均延遲（長條）與最小／最大區間（誤差線）：

<figure class="mfig-fig">
  <figcaption>
    <div class="mfig-tag">FIG 03 // 5-NODE GEO-DISTRIBUTED BENCHMARK</div>
    <div class="mfig-fig-title">官方跨區延遲實測（5 節點、100ms RTT + 20ms jitter）：Garage vs. MinIO</div>
    <p class="mfig-fig-sub">在無資源爭搶（no contention）的模擬廣域網條件下量測 100 次，比較 <code>removeobject</code>、<code>putobject</code>、<code>listobjects</code>、<code>listbuckets</code> 與 <code>getobject</code> 的平均延遲與 min/max 誤差線。來源：<a href="https://garagehq.deuxfleurs.fr/documentation/design/benchmarks/">Garage Benchmarks</a>。</p>
  </figcaption>
  <img src="/images/garage-s3-agplv3/endpoint-latency.avif" alt="Garage 官方 5 節點跨區延遲基準測試圖：在 100ms RTT 與 20ms jitter 下，比較 garage 0.5.0 與 minio RELEASE.2021-11-24T23-19-33Z 在 removeobject、putobject、listobjects、listbuckets 與 getobject 的延遲表現" width="1200" height="660" loading="lazy" />
</figure>

<figure class="mfig-fig">
  <figcaption>
    <div class="mfig-tag">FIG 04 // 3-DC (6-NODE) GEO-DISTRIBUTED BENCHMARK</div>
    <div class="mfig-fig-title">官方跨 3 資料中心延遲實測（6 節點 / 2 節點每 DC、100ms RTT + 20ms jitter）</div>
    <p class="mfig-fig-sub">將拓撲換成更貼近真實異地備援的 3 座資料中心（共 6 節點），DC 間維持 100ms RTT + 20ms jitter。結果同樣呈現 Garage 在單物件寫入、讀取與刪除上的低延遲優勢。來源：<a href="https://garagehq.deuxfleurs.fr/documentation/design/benchmarks/">Garage Benchmarks</a>。</p>
  </figcaption>
  <img src="/images/garage-s3-agplv3/endpoint-latency-dc.avif" alt="Garage 官方 3 資料中心 6 節點跨區延遲基準測試圖：在 100ms RTT 與 20ms jitter 下，比較 garage 0.5.0 與 minio RELEASE.2021-11-24T23-19-33Z 的五大 S3 端點延遲" width="1200" height="660" loading="lazy" />
</figure>

從這兩組官方數據中，可以讀出三個非常清晰的工程結論：

1. **`putobject`、`removeobject` 與 `getobject` 差距最懸殊：** 在 100ms RTT 的廣域網環境下，MinIO 的 `putobject` 與 `removeobject` 平均延遲都超過 1,000 ms（在 5 節點測試中分別接近 1,200 ms 與 1,300 ms 以上），`getobject` 也落在 500 ms 以上；而 Garage 憑藉單次往返即可與 Quorum 節點完成資料與 CRDT 狀態確認，將這三項操作壓低到約數十至兩百多毫秒的量級，在 `listbuckets` 上更是幾乎只需本地查詢即可回傳。
2. **`listobjects` 兩者接近：** 因為列舉物件清單本身仍需要向負責對應索引分區的遠端節點聚合結果，所以 `listobjects` 在兩套系統上的延遲都落在約 250 ms 左右，這是分散式雜湊環無法完全省去的跨區成本。
3. **解讀基準的務實前提：** 請注意這組官方圖表測試的是較早期的 `garage 0.5.0` 與 `minio RELEASE.2021-11-24T23-19-33Z`，且設計目的是**刻意凸顯跨區 RTT 下的通訊回合數差異**。若你的叢集位於同一機房、內網 RTT 不到 0.5 ms，那麼這項跨區通訊優勢就會縮小，反而是單機磁碟 I/O 與 S3 功能完整度會主導你的選型。

---

## 5. 刻意捨棄的 S3 功能清單：上生產前必讀的相容性邊界

許多團隊在 POC 階段只測試了 `aws s3 cp` 與 `aws s3 ls`，覺得 Garage 又快又省記憶體便直接拍板定案，直到正式導入備份軟體、資料湖或企業多租戶平台時才發現撞牆。根據官方 [S3 Compatibility](https://garagehq.deuxfleurs.fr/documentation/reference-manual/s3-compatibility/) 文件與設計取捨，以下功能在 Garage 中是**明確不支援或採用截然不同模型**的：

| S3 功能 / 規範 | Garage 支援現況 | 對真實工作負載的影響 |
| :--- | :--- | :--- |
| **Object Versioning（物件版本控制）** | **不支援** | 同名 Key 覆寫後無法透過 S3 版本 ID 還原舊版；若需要防誤刪或抗勒索軟體覆寫，必須靠應用層自己帶入時間戳檔名或外部備份。 |
| **Object Lock（WORM 防竄改鎖定）** | **不支援** | 無法支援 **Veeam、Velero 或法規稽核**所需的 Immutable Backup（`COMPLIANCE` / `GOVERNANCE` 鎖定期間禁止刪除）。 |
| **AWS JSON Bucket Policy** | **不支援** | 呼叫 `s3:PutBucketPolicy` 會失敗。Garage 僅提供自訂的 Key-to-Bucket 權限綁定（`Read / Write / Owner`）與靜態網站公開讀取切換。 |
| **細粒度 IAM Condition / STS 臨時憑證體系** | **不支援完整 AWS IAM** | 無法當作完整多租戶 STS / 複雜條件式策略引擎使用；較適合由後端應用或管理員預先派發 Access Key。 |
| **Bucket ACL / 舊式 XML ACL** | **高度受限／非重點** | 應統一透過 Key-to-Bucket 授權或公開網站模式控制存取，勿依賴舊式物件層級 ACL。 |

**一句話總結這張表：** Garage 專注於把 **「Bucket 建立、Multipart Upload、PUT / GET / DELETE / LIST、Presigned URL 與靜態網站託管」** 這組最核心的 80% 物件儲存語意做到極致輕量與跨區容錯，而刻意放棄了會大幅增加 CRDT 狀態複雜度或需要強一致性鎖定的版本控制與 WORM 合規層。

---

## 6. 選型建議：什麼時候該選 Garage，什麼時候該換別套？

把 Garage 放回 2026 年整體自建 S3 版圖來看（完整六大方案橫向比較可參考我們的站內總覽：[2026 後 MinIO 時代自建 S3 物件儲存全盤點](/zh-hant/blog/2026/12-self-hosted-s3-storage-2026/)），它的適用邊界其實非常清楚：

| 你的真實場景 | 是否推薦 Garage | 具體建議與替代方案 |
| :--- | :--- | :--- |
| **3 台以上低階 VPS / 邊緣節點 / 跨區機房，只需要穩定 PUT/GET** | **強烈推薦** | 閒置 ~7 MiB 記憶體與 1-RTT CRDT 跨區容錯幾乎沒有對手，非常適合託管社群媒體檔案（如 Mastodon / Matrix）、靜態資源或一般應用附件。 |
| **合規備份（Veeam / Velero）需要 Object Lock 與 Versioning** | **不建議** | 缺少 WORM 與版本控制是硬傷；請改用支援完整語意的 **RustFS**（`Apache-2.0`，務必做好安全強化）或 **Ceph RGW**。 |
| **已有 ZFS / XFS / NFS 陣列，只想在單機或 HA 閘道暴露 S3** | **不建議** | 不需要引入 3 節點分散式與專有區塊目錄，直接採用無狀態 Go 閘道器 **VersityGW**（`Apache-2.0`，資料完全保留標準 POSIX 檔案）。 |
| **既有老舊 MinIO 叢集有數十 TB `xl.meta` 資料不想重搬** | **不建議** | 用 **Silo**（`pgsty/silo`）直接掛載既有資料目錄無痛接手是最短路徑。 |
| **數億級超小檔案高併發讀寫** | **視規模評估** | 若需要 `O(1)` 磁碟尋道打包小檔且不介意多元件維運，**SeaweedFS** 在極端小檔場景更具吞吐優勢。 |

---

## 7. 結語

**Garage** 是一個極度誠實且克制的工程作品。Deuxfleurs 沒有試圖把它包裝成「什麼都能做、可無腦取代企業級 AWS S3」的萬靈丹，而是精準瞄準**跨地理區域、異質低階硬體、無中心共識鎖與極低記憶體佔用**這個最容易被大型商用儲存忽略的象限。只要你在導入前先確認業務**不需要 Object Versioning、不需要 Object Lock、也不依賴標準 JSON Bucket Policy**，並能接受 **`AGPLv3`** 授權條款，那麼一台僅佔約 **7 MiB** 閒置記憶體、能從跨區斷線中無痛自動收斂的 Garage 叢集，將會是自託管架構中最省心可靠的 S3 底座之一。

<p class="mfig-source-note"><span class="mfig-source-label">完整參考來源</span> <a href="https://garagehq.deuxfleurs.fr/">Garage Official Site</a> · <a href="https://git.deuxfleurs.fr/Deuxfleurs/garage">Deuxfleurs/garage (Git)</a> · <a href="https://github.com/deuxfleurs-org/garage">deuxfleurs-org/garage (GitHub)</a> · <a href="https://garagehq.deuxfleurs.fr/documentation/design/internals/">Garage Internals</a> · <a href="https://garagehq.deuxfleurs.fr/documentation/design/benchmarks/">Garage Benchmarks</a> · <a href="https://garagehq.deuxfleurs.fr/documentation/reference-manual/s3-compatibility/">Garage S3 Compatibility</a> · <a href="https://git.deuxfleurs.fr/Deuxfleurs/garage/releases/tag/v2.6.0">Garage v2.6.0 Release</a> · <a href="https://git.deuxfleurs.fr/Deuxfleurs/garage/releases/tag/v3.0.0-beta1">Garage v3.0.0-beta1 Release</a> · <a href="/zh-hant/blog/2026/12-self-hosted-s3-storage-2026/">站內專文：2026 後 MinIO 時代自建 S3 物件儲存全盤點</a></p>
