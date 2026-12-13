---
title: "Ceph Object Gateway（RADOSGW）深度解析：LGPL 授權的企業級 S3 黃金標準，以及為何單機 VM 部署是大材小用"
description: "深入剖析 Ceph RGW（LGPL-2.1/3）：RADOS 與 CRUSH 分散式架構、BlueStore OSD、S3 版本控制與 Object Lock、STS/OIDC 聯邦驗證、Multi-site 多站點同步、商業支援生態，以及為何 Ceph 適合 3+ 專屬儲存節點而非單台 VM。"
pubDate: 2026-12-03T00:52:57+01:00
category: "Engineering"
tags: ["Ceph", "Ceph RGW", "RADOSGW", "S3", "Object Storage", "LGPL", "Distributed Systems"]
keywords: ["Ceph RGW", "RADOSGW", "CRUSH 演算法", "BlueStore OSD", "S3 Object Lock", "LGPL 物件儲存", "分散式儲存", "雲原生基礎設施", "Staff Engineer", "SRE 工程師"]
featured: false
author: "Alex.Hsiao"
readTime: "10 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "Ceph RGW LGPL 封面圖：結合 Ceph 官方標誌與三節點 RADOS、CRUSH、MON 與 Beast HTTP 閘道架構"
---

# Ceph Object Gateway（RADOSGW）深度解析：LGPL 授權的企業級 S3 黃金標準，以及為何單機 VM 部署是大材小用

在自建物件儲存（Self-hosted Object Storage）的選型討論中，**Ceph Object Gateway（`radosgw`，簡稱 Ceph RGW）** 幾乎是一個繞不開的名字。過去十多年來，它一直是大規模私有雲、電信機房、研究機構與企業資料湖的預設儲存底座；而在後 MinIO 時代、各團隊重新審視 **AGPLv3** 授權風險與長期可維護性之際，採用 **LGPL-2.1 / LGPL-3.0** 授權的 Ceph RGW 再次成為架構審查會議上的焦點。

然而，Ceph RGW 的強大與它的重量級門檻是一體兩面。它不是一套讓你在一台 2 vCPU 虛擬機上五分鐘起起來跑測試的輕量 S3 伺服器，而是一整套**將物件（S3/Swift）、區塊（RBD）與檔案系統（CephFS）統一在同一個 RADOS 分散式底座上**的企業級儲存平台。看懂它的架構設計與適用邊界，才能避免「用十輪砂石車去巷口買菜」的維運災難。

<div class="mfig-lead">
  <div class="mfig-lead-head">
    <span class="mfig-lead-kicker">30 秒重點總覽 // CEPH OBJECT GATEWAY（RADOSGW · LGPL-2.1 / 3）</span>
    <h3 class="mfig-lead-title">為什麼企業級私有雲信任 Ceph RGW，而單機 VM 卻該避開它？</h3>
    <p class="mfig-lead-sub">無單點瓶頸的 CRUSH 演算法、BlueStore 裸盤引擎、完整 S3 企業合規功能與一線商業 SLA，代價是至少 3+ 專屬儲存節點的真實硬體門檻。</p>
  </div>
  <div class="mfig-lead-grid">
    <div>
      <strong>LGPL-2.1 / 3 企業友善授權</strong>
      <span>核心 <code>librados</code> 與 RADOSGW 採用 LGPL 授權，無 AGPLv3 網路傳染條款風險，可安心整合進私有雲與商業平台。</span>
    </div>
    <div>
      <strong>RADOS + CRUSH 統一底座</strong>
      <span>透過確定性雜湊演算法直接計算物件落點，免除中央中繼資料查表瓶頸，並與 RBD 區塊、CephFS 共用叢集。</span>
    </div>
    <div>
      <strong>完整 S3 企業級合規能力</strong>
      <span>支援 Bucket Versioning、S3 Object Lock（WORM）、STS / OIDC 聯邦驗證、SSE-KMS 加密與 Active-Active Multi-site 同步。</span>
    </div>
    <div>
      <strong>3+ 專屬儲存節點起步</strong>
      <span>依賴 <code>ceph-mon</code> 奇數節點 Quorum 與主機層級容錯域，單台 VM 硬跑只會換來沉重的記憶體與維運消耗。</span>
    </div>
  </div>
</div>

<p class="mfig-source-note"><span class="mfig-source-label">官方原文來源</span> <a href="https://ceph.io/en/">Ceph Official Website</a> · <a href="https://github.com/ceph/ceph">ceph/ceph (GitHub)</a> · <a href="https://docs.ceph.com/en/latest/radosgw/">Ceph Object Gateway Documentation</a> · <a href="https://docs.ceph.com/en/latest/radosgw/s3/">Ceph RGW S3 API Reference</a> · <a href="https://docs.ceph.com/en/latest/radosgw/multisite/">RGW Multi-site</a> · <a href="https://docs.ceph.com/en/latest/radosgw/STS/">RGW STS &amp; OIDC</a> · <a href="/zh-hant/blog/2026/12-self-hosted-s3-storage-2026/">2026 自建 S3 物件儲存全盤點</a></p>

<div class="s3-brand-head"><span class="s3-brand-logo-wrap"><img class="s3-brand-logo" src="/images/ceph-rgw-lgpl/ceph-logo.svg" alt="Ceph 官方標誌" width="154" height="42" loading="lazy" /></span><span class="s3-brand-meta">LGPL-2.1 / 3 · 最少 3 節點 · RADOS + CRUSH</span></div>

---

## 1. LGPL 授權與一線商業支援生態：為什麼法務與維運團隊都點頭？

評估自建儲存底座時，技術規格之外的第一道關卡往往是**授權合規**與**商業背書**。

Ceph 核心專案（包含 `librados` 與 `radosgw`）主要採用 **LGPL-2.1 或 LGPL-3.0**（GNU Lesser General Public License）授權。與強制要求「透過網路提供服務即須公開衍生程式碼」的 **AGPLv3** 不同，LGPL 允許企業將 Ceph 作為底層儲存基礎設施，甚至透過 `librados` 連結自家控制平面或商業雲平台，而不必擔心觸發應用程式層的開源傳染條款。

更關鍵的是經過二十年演進所累積的**多廠商商業支援生態**。當組織規模跨入數百 TB 到數十 PB、需要簽訂嚴格的 24/7 SLA 時，團隊不會被鎖死在單一新創公司身上，而是可以選擇多家一線廠商提供的企業發行版與支援服務：

- **[IBM Storage Ceph](https://www.ibm.com/products/storage-ceph)：** 承接原 Red Hat Ceph Storage 產品線與工程能量，鎖定大規模企業私有雲、AI 資料湖與主權雲場景。
- **[Red Hat Ceph Storage](https://www.redhat.com/en/technologies/storage/ceph)：** 長年作為 OpenStack 與 Red Hat OpenShift Data Foundation（ODF）的核心儲存底座，擁有深厚的企業維運與認證生態。
- **[Canonical Ubuntu Ceph](https://ubuntu.com/ceph)：** 深度整合於 Ubuntu LTS、Charmed Ceph 與 MicroCeph，在電信、邊緣雲與公有雲替代方案中擁有極高市佔率。

這種「**上游完全開源（LGPL）＋ 多家一線原廠可提供商業 SLA**」的雙重保障，正是 Ceph RGW 在企業架構中難以被輕易取代的根本原因。

---

## 2. RADOS、CRUSH 與 BlueStore：拆解 Ceph RGW 的分散式核心

不同於某些從單機引擎擴展而來的物件儲存，Ceph RGW 從誕生第一天起就是建立在 **RADOS（Reliable Autonomic Distributed Object Store）** 之上的 REST 閘道層。

<figure class="mfig-fig">
  <figcaption>
    <div class="mfig-tag">FIG 01 // CEPH 統一儲存堆疊</div>
    <div class="mfig-fig-title">Ceph 架構分層：RADOS 底座、librados 函式庫與 RADOSGW / RBD / CephFS 三大介面</div>
    <p class="mfig-fig-sub">RADOSGW 並非獨立孤島，而是透過 <code>librados</code> 與 RBD（區塊儲存）及 CephFS（分散式檔案系統）共享同一套具備自我修復能力的 RADOS 物件叢集。來源：<a href="https://docs.ceph.com/en/latest/architecture/">Ceph Architecture Documentation</a>。</p>
  </figcaption>
  <img src="/images/ceph-rgw-lgpl/ceph-architecture-stack.avif" alt="Ceph 官方架構堆疊圖：底層為 RADOS 分散式物件儲存，中層為 librados 函式庫，上層並列 RADOSGW（S3/Swift REST 閘道）、RBD（分散式區塊裝置）與 CephFS（POSIX 檔案系統）" width="693" height="490" loading="lazy" />
</figure>

### 2.1 四大核心 Daemon 各司其職

一個標準的 Ceph RGW 叢集由四種關鍵背景服務（Daemon）協作構成：

1. **`ceph-mon`（Monitor）：** 維護整座叢集的 **Cluster Map**（包含 Monitor、OSD、PG 與 CRUSH 拓撲），並透過 **Paxos** 共識演算法確保狀態一致。為了容許節點故障並維持多數決（Quorum），生產環境至少需要 **3 個（奇數）MON 節點**。
2. **`ceph-mgr`（Manager）：** 負責收集叢集指標、執行自動平衡（Balancer）、管理放置群組自動擴縮（PG Autoscaler），並託管內建的 **Ceph Dashboard** 與 Prometheus Exporter。
3. **`ceph-osd`（Object Storage Daemon）：** 實際管理實體磁碟、執行資料複製（Replication）或糾刪碼（Erasure Coding）、故障恢復（Recovery）與資料校驗（Scrubbing）的儲存節點核心。
4. **`radosgw`（RADOS Gateway）：** 無狀態的 C++ 協定前端，內建基於 **Boost.Beast** 的非同步 HTTP 伺服器，負責解析 S3 與 Swift REST 請求、執行 AWS SigV4 驗證，並透過 `librados` 將資料與中繼資料寫入對應的 RADOS Pool。由於 `radosgw` 本身無狀態，前方可直接放置 HAProxy、NGINX 或 Envoy 進行負載平衡與 TLS 終止。

### 2.2 為什麼 CRUSH 演算法能消除中央查表瓶頸？

傳統分散式檔案系統往往依賴集中式的中繼資料伺服器來記錄「哪個檔案放在哪顆硬碟」，叢集越大，查表伺服器越容易成為瓶頸。Ceph 採用 **CRUSH（Controlled Replication Under Scalable Hashing）** 演算法徹底繞開這個問題：

- 只要拿到一份輕量的 **Cluster Map** 與物件名稱，`radosgw` 就能透過確定性偽隨機計算，直接推導出該物件屬於哪一個 **Placement Group（PG）**，以及該 PG 目前對應到哪幾顆 **OSD**。
- CRUSH 原生感知物理拓撲（Rack、Host、Chassis、Root），確保同一份資料的多個副本或糾刪碼分片**絕對不會被寫入同一台實體主機或同一個機櫃**（故障域隔離）。

### 2.3 BlueStore 裸盤引擎與儲存池策略

自 Ceph Luminous 版本起成為預設後端的 **BlueStore**，徹底捨棄了早期在 XFS 等本機檔案系統之上再寫一層物件的雙重日誌開銷：

- **直寫裸盤（Raw Block Device）：** BlueStore 直接接管整顆實體硬碟，並內嵌 **RocksDB + BlueFS** 管理內部中繼資料與 Write-Ahead Log（WAL）。
- **混合介質加速：** 實務上常將大容量 HDD 作為資料主盤，並把 `block.db` 與 `block.wal` 卸載至高速 **NVMe / SSD**，讓海量小物件與中繼資料查詢維持低延遲。
- **全路徑校驗與壓縮：** 原生提供資料與中繼資料校驗和（Checksum）防止靜默位元毀損，並支援 LZ4、Snappy 與 Zstd 線上壓縮。
- **複製（Replication）與糾刪碼（Erasure Coding）：** RGW 允許將中繼資料池（Metadata / Bucket Index Pool）放在高 IOPS 的 **3 副本 SSD/NVMe Pool**，而將大物件的 Payload 資料池放在節省空間的 **Erasure Coding（例如 `k=4, m=2` 或 `k=8, m=3`）Pool**，兼顧效能與儲存成本。

---

## 3. 企業級 S3 能力盤點：Versioning、Object Lock、Bucket Index 分片與 STS/OIDC

對於從 AWS S3 或舊有物件儲存遷移過來的架構團隊而言，Ceph RGW 提供的不是「只有基礎 PUT/GET」的半成品，而是針對大規模多租戶與合規備份打磨多年的完整功能集：

| 功能面向 | Ceph RGW 原生支援與實務細節 | 常見應用場景 |
| :--- | :--- | :--- |
| **核心 S3 協定相容** | 支援 AWS SigV4、Virtual-hosted 與 Path-style 定址、Multipart Upload、Bucket Policy、CORS、Lifecycle（ILM 自動過期與冷熱分層 Storage Class） | 相容 `aws-cli`、`boto3`、Spark、Trino、DuckDB 與備份軟體 |
| **Bucket Versioning & Object Lock** | 完整支援物件版本控制與 **S3 Object Lock（WORM 防竄改）**，包含 Governance / Compliance 模式、Retention 保留期與 Legal Hold | 搭配 Veeam、Velero、restic 建置防勒索軟體的不可變備份（Immutable Backup） |
| **Bucket Index 動態分片** | 每個 Bucket 的索引存於 RADOS OMAP（RocksDB），支援 **Dynamic Bucket Index Resharding**，當單一 Bucket 突破數百萬物件時自動切分索引分片 | 避免單一 OSD 或 PG 在海量物件列表（`ListObjectsV2`）時產生熱點 |
| **伺服器端加密（SSE）** | 支援 **SSE-S3**、**SSE-C** 與 **SSE-KMS**（可對接 HashiCorp Vault 或 KMIP 相容金鑰管理系統） | 金融、醫療與主權雲靜態資料合規加密 |
| **Bucket Notifications** | 物件建立或刪除時非同步發送 S3 Event 至 **Kafka**、**AMQP（RabbitMQ）** 或 HTTP Webhook | 事件驅動管線、媒體轉檔與資料湖自動編目 |
| **多租戶與配額治理** | 支援 Tenant 隔離、User / Subuser、Bucket-level 與 User-level 容量與物件數配額（Quota） | 企業內部多部門自助平台與公有雲服務計費 |

### STS 與 OIDC 聯邦身分驗證

在現代零信任（Zero-Trust）架構中，把靜態的 `Access Key / Secret Key` 寫死在應用程式環境變數或 CI/CD Secret 裡，早已是資安稽核的高風險項目。

Ceph RGW 實作了相容於 **AWS STS（Security Token Service）** 的端點，支援 **`AssumeRole`** 與 **`AssumeRoleWithWebIdentity`**：

- 開發者與自動化管線可直接使用 **Keycloak、Okta、GitLab 或 Kubernetes ServiceAccount** 核發的 **OIDC（OpenID Connect）JWT Token** 向 Ceph RGW 換取有時效性的臨時憑證（STS Temporary Credentials）。
- 搭配細粒度的 IAM Role Policy，可做到「特定 Namespace 下的 Pod 僅在 1 小時內有權寫入特定 Bucket 前綴」，大幅縮減靜態金鑰外洩的爆炸半徑。

---

## 4. Multi-site 多站點同步：Realm、Zonegroup 與 Active-Active 異地容災

當業務需要跨機房高可用、異地容災（DR）或就近讀取時，Ceph RGW 提供原生的 **Multi-site Federation** 架構，不須額外依賴第三方同步腳本。

<figure class="mfig-fig">
  <figcaption>
    <div class="mfig-tag">FIG 02 // RGW MULTI-SITE 同步架構</div>
    <div class="mfig-fig-title">Ceph Object Gateway 多站點（Zone / Zonegroup）非同步資料與中繼資料複製流程</div>
    <p class="mfig-fig-sub">多個獨立的 Ceph 叢集透過 Zonegroup 與 Realm 組成聯邦，以非同步日誌同步（Sync Log）達成雙活寫入、細粒度前綴同步或 Archive Zone 歷史版本封存。來源：<a href="https://docs.ceph.com/en/latest/radosgw/multisite/">Ceph RGW Multi-site Documentation</a>。</p>
  </figcaption>
  <img src="/images/ceph-rgw-lgpl/rgw-multisite-zone-sync.svg" alt="Ceph RGW Multi-site 多站點區域同步架構圖：展示不同 Zone 之間的中繼資料與物件資料非同步複製機制" width="380" height="639" loading="lazy" />
</figure>

這套多站點模型分為三個層級：

1. **Zone（區域）：** 由一組 `radosgw` 實例與背後的 RADOS 叢集組成，代表單一機房或可用區內的獨立物件儲存實例。
2. **Zonegroup（區域群組）：** 將一個或多個 Zone 綁定在同一個全域命名空間中。群組內包含一個 **Master Zone** 負責處理使用者與 Bucket 建立等中繼資料寫入，而資料寫入可設定為 **Active-Active** 多站點雙活，各 Zone 之間透過非同步方式追平資料變更。
3. **Realm（領域）：** 最頂層的命名空間隔離單位，定義一組共享同一套使用者與 Bucket 邏輯的全域設定，適合在大型企業內區分不同業務群或環境。

此外，RGW Multi-site 亦支援 **Sync Policy**（可精準控制特定 Bucket 或前綴才需要跨站同步，節省跨區頻寬），以及專門的 **Archive Zone**——即使前端應用在主站點誤刪物件或覆寫版本，Archive Zone 仍能保留完整歷史版本作為最終防線。

---

## 5. 現代部署與可觀測性：`cephadm`、Rook 與 Ceph Dashboard

早期維運人員對 Ceph 望而生畏，很大一部分原因來自繁瑣的手動套件安裝與設定檔維護。近幾年的 Ceph 版本已透過容器化編排大幅改善這個體驗：

- **`cephadm`（裸機與專屬節點首選）：** 透過單一 CLI 工具與 SSH，在多台 Linux 主機上以 Podman / Docker 容器部署與升級 `mon`、`mgr`、`osd` 與 `radosgw`，並透過單一 Declarative YAML 規格宣告 RGW 服務與連接埠。
- **Rook（Kubernetes 原生編排）：** 若整個平台跑在 Kubernetes 之上，[Rook](https://rook.io/) Operator 能將 Ceph 叢集生命週期、OSD 佈建與 `CephObjectStore` CRD 直接納入 GitOps 流程。
- **內建 Ceph Dashboard：** 由 `ceph-mgr` 直接提供 Web 控制台，免額外架設複雜前端即可即時監控叢集健康度、容量水位、OSD / PG 狀態、IOPS、延遲、Client 吞吐量與 RGW Bucket / User 管理。

<figure class="mfig-fig">
  <figcaption>
    <div class="mfig-tag">FIG 03 // 內建 CEPH DASHBOARD</div>
    <div class="mfig-fig-title">由 cephadm 編排的 Ceph Dashboard：即時檢視叢集健康度、OSD 庫存、PG 狀態與 RGW 吞吐</div>
    <p class="mfig-fig-sub">透過 <code>ceph-mgr</code> 內建的管理介面，維運人員可直接掌握容量使用率、IOPS、讀寫延遲與 Client / Recovery 吞吐曲線。來源：<a href="https://docs.ceph.com/en/latest/mgr/dashboard/">Ceph Dashboard Documentation</a>。</p>
  </figcaption>
  <img src="/images/ceph-rgw-lgpl/ceph-dashboard.avif" alt="Ceph Dashboard 官方介面截圖：顯示 Cephadm 編排狀態、容量圓環、Monitor/Manager/OSD/Object Gateway 清單與 IOPS、延遲、吞吐量即時折線圖" width="1200" height="741" loading="lazy" />
</figure>

---

## 6. 誠實的架構警語：為何在單台 VM 上部署 Ceph RGW 是大材小用？

談完 Ceph RGW 的所有企業級優勢，我們必須回到一個在技術社群與架構審查中反覆出現的誤區：**「既然 Ceph 功能這麼全又是 LGPL，那我在一台 VM 上裝個單節點 Ceph RGW 來取代 MinIO，不就一勞永逸？」**

答案非常明確：**強烈不建議這麼做。**

在單台 VM（或兩台小型測試機）上運行 Ceph RGW，幾乎完全違背了 Ceph 的架構假設，並會同時放大所有缺點：

1. **為故障域與多數決而生的資源開銷：**
   Ceph 預設假設叢集至少擁有 **3 台實體儲存主機**，好讓 `ceph-mon` 維持奇數節點 Paxos Quorum、並讓 CRUSH 執行主機層級（`host`）的副本隔離。當你在單台 VM 上強行把 `mon`、`mgr`、`osd` 與 `radosgw` 全部塞在一起，並把副本數降為 `size=1`（或同機多 OSD），你既沒有獲得分散式高可用，卻得照單全收所有背景 Daemon 與 BlueStore / RocksDB 的記憶體消耗（實務上每顆 OSD 建議預留 **4 GiB 以上 RAM**，加上 MON/MGR/RGW，單機門檻遠高於一般輕量 S3）。
2. **I/O 路徑深度與虛擬化疊加懲罰：**
   在單台 VM 裡，物件寫入已經過一次 Hypervisor 虛擬磁碟層與底層實體儲存池；再疊加 Ceph 的 CRUSH 計算、PG 日誌、BlueStore RocksDB WAL 與定期 Scrubbing，只會帶來不必要的 CPU 與 IOPS 損耗，吞吐遠不如直接對接本地檔案系統。
3. **極度不相稱的維運複雜度：**
   即使只有一台機器，你仍然得面對 PG 數量規劃、容量達 85% 時觸發 `nearfull` / `full` 鎖寫入、BlueStore 空間回收以及 Bucket Index 分片等分散式儲存專屬的維運心智負擔。
4. **網路與恢復風暴風險：**
   Ceph 的設計依賴獨立的 **10GbE / 25GbE / 100GbE** 叢集內部網路來消化複製與故障重建（Recovery）流量；在單一虛擬網卡上執行不僅沒有意義，一旦模擬節點重開機或擴容，就容易把服務頻寬吃滿。

### 什麼時候該選 Ceph RGW，什麼時候該換成輕量方案？

如果你已經擁有 **3 台以上專屬儲存伺服器**（每台配置多顆獨立 NVMe / SSD / HDD 與 10GbE+ 網路），目標是建置 **數十 TB 到多 PB 等級的統一儲存底座**，並且需要 S3 Object Lock、Multi-site 與商用 SLA——**Ceph RGW 是無可爭議的黃金標準**。

反之，如果你的環境只有 **1 台 VM**、**既有的 ZFS / NFS / XFS 檔案系統**，或只需在 **3 台低配節點**上跑輕量物件儲存：

- 已有可靠的 POSIX / ZFS / NFS 儲存？改用無狀態、閒置記憶體僅 ~12 MB 的 **VersityGW**（Apache-2.0）。
- 只有 3 台小型主機、僅需基礎 S3 PUT/GET？**Garage**（閒置約 7 MiB 記憶體）輕巧許多。
- 想看六大自建 S3 方案的完整規格與決策矩陣，請參考站內總覽：[2026 後 MinIO 時代自建 S3 物件儲存全盤點](/zh-hant/blog/2026/12-self-hosted-s3-storage-2026/)。

**一句話總結：** Ceph RGW 是為多節點專業儲存叢集鍛造的重型遠洋貨輪——當你需要橫渡 PB 級企業私有雲的風浪時，它穩如泰山；但千萬別開著它去跑單機 VM 的短途通勤。

<p class="mfig-source-note"><span class="mfig-source-label">參考資料與延伸閱讀</span> <a href="https://ceph.io/en/">Ceph Official Website</a> · <a href="https://github.com/ceph/ceph">ceph/ceph (GitHub)</a> · <a href="https://docs.ceph.com/en/latest/radosgw/">Ceph Object Gateway Documentation</a> · <a href="https://docs.ceph.com/en/latest/radosgw/s3/">Ceph RGW S3 API Reference</a> · <a href="https://docs.ceph.com/en/latest/radosgw/multisite/">RGW Multi-site</a> · <a href="https://docs.ceph.com/en/latest/radosgw/STS/">RGW STS &amp; OIDC</a> · <a href="https://www.ibm.com/products/storage-ceph">IBM Storage Ceph</a> · <a href="https://www.redhat.com/en/technologies/storage/ceph">Red Hat Ceph Storage</a> · <a href="https://ubuntu.com/ceph">Canonical Ubuntu Ceph</a> · <a href="/zh-hant/blog/2026/12-self-hosted-s3-storage-2026/">2026 後 MinIO 時代自建 S3 物件儲存全盤點</a></p>
