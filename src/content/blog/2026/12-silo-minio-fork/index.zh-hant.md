---
title: "PGSTY Silo（AGPLv3）深度解析：現有 MinIO 資料目錄零遷移接管的延續性方案"
description: "深入剖析 Pigsty 維護的 MinIO 分支 Silo（RELEASE.2026-11-12T00-00-00Z，AGPLv3）：直接掛載既有 xl.meta 與 .minio.sys 目錄啟動、完整保留 MINIO_* 執行期與 IAM 相容性、恢復 silo-console v2.7.2 與 mcli、Pigsty pgBackRest 整合與 AGPLv3 邊界。"
pubDate: 2026-12-03T00:53:01+01:00
category: "Engineering"
tags: ["Silo", "MinIO Fork", "S3", "Object Storage", "AGPLv3", "Pigsty", "Go"]
keywords: ["PGSTY Silo", "MinIO 分支 AGPLv3", "S3 相容物件儲存", "xl.meta 零遷移接管", "Pigsty pgBackRest 整合", "2026 自建 S3 方案", "分散式儲存架構", "資料庫與儲存工程師", "維運架構設計", "開源基礎設施"]
featured: false
author: "Alex.Hsiao"
readTime: "9 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "PGSTY Silo AGPLv3 封面圖：結合 Silo 官方標誌與 xl.meta / .minio.sys 零遷移接管架構"
---

# PGSTY Silo（AGPLv3）深度解析：現有 MinIO 資料目錄零遷移接管的延續性方案

當開源儲存生態在 2025 至 2026 年間迎來劇烈變動——上游 MinIO 陸續將 Web Console 縮減為功能有限的精簡介面（stub）、停止提供社群版預編譯二進位檔並將開源社群倉庫封存——許多維運團隊面臨的真正難題，往往不是「找不到其他 S3 軟體」，而是機房裡已經運行多年、累積數十 TB 甚至上百 TB **`xl.meta` 糾刪碼資料**的既有叢集該何去何從。

如果切換到一套全新架構的物件儲存（例如 RustFS、Garage 或 VersityGW），意味著必須準備雙倍硬碟空間，並透過 `rclone` 或 `mc mirror` 花費數天乃至數週重新搬遷海量物件與中繼資料。由 **Pigsty** 團隊發起並公開維護的 **PGSTY Silo**（**S3 Interface Libre Object**，`pgsty/silo`），正是為解決這道「存量延續性」難題而生的 MinIO 分支：它讓既有的 MinIO 資料目錄無須搬遷即可直接掛載啟動，同時恢復完整的管理主控台、安全修補與透明的建置鏈。

<div class="mfig-lead">
  <div class="mfig-lead-head">
    <span class="mfig-lead-kicker">30 秒重點總覽 // PGSTY SILO（RELEASE.2026-11-12T00-00-00Z · AGPLv3）</span>
    <h3 class="mfig-lead-title">不重寫資料格式、不中斷 S3 協定，專為原地接管既有 MinIO 而生</h3>
    <p class="mfig-lead-sub">保留 <code>xl.meta</code> 與 <code>.minio.sys</code> 磁碟配置，完整恢復 Console v2.7.2、<code>mcli</code> 與 CVE 修補鏈，同時堅守無 CLA、無遙測回報的開源承諾。</p>
  </div>
  <div class="mfig-lead-grid">
    <div>
      <strong>零遷移原地掛載</strong>
      <span>保留既有物件配置、糾刪碼格式與 <code>.minio.sys</code> 目錄，相容基線的 MinIO 資料磁碟可直接掛載啟動，無須全量匯出再匯入。</span>
    </div>
    <div>
      <strong>100% 執行期與介面延續</strong>
      <span>完整保留 <code>MINIO_*</code> 環境變數、CLI 旗標、<code>:9000</code>/<code>:9001</code> 埠號、<code>/minio/*</code> 路由、<code>minio_*</code> 指標與 IAM 策略命名空間。</span>
    </div>
    <div>
      <strong>恢復 Console v2.7.2 與安全基線</strong>
      <span><code>RELEASE.2026-11-12T00-00-00Z</code> 以 Go 1.27.4 建置，內嵌完整 <code>Console v2.7.2</code> 與 <code>mcli 20261112</code>，並修補多項高危安全公告。</span>
    </div>
    <div>
      <strong>AGPLv3 與無 CLA 治理</strong>
      <span>採 <code>AGPLv3</code> 授權與 DCO 簽署機制，無人能片面重新授權；徹底移除上游 SUBNET／call-home 遙測，並內建於 Pigsty <code>pgBackRest</code> 備份體系。</span>
    </div>
  </div>
</div>

<p class="mfig-source-note"><span class="mfig-source-label">官方原文來源</span> <a href="https://github.com/pgsty/silo">pgsty/silo (GitHub)</a> · <a href="https://silo.pgsty.com/">PGSTY Silo Official Site</a> · <a href="https://github.com/pgsty/silo/releases/tag/RELEASE.2026-11-12T00-00-00Z">SILO 20261112 Release Notes</a> · <a href="https://silo.pgsty.com/compatibility/migration/">Migrate from MinIO to Silo</a> · <a href="https://silo.pgsty.com/about/manifesto/">The PGSTY SILO Manifesto</a> · <a href="https://pigsty.io/docs/minio/">Pigsty Module: MINIO</a> · <a href="/zh-hant/blog/2026/12-self-hosted-s3-storage-2026/">站內總覽：2026 後 MinIO 時代自建 S3 物件儲存全盤點</a></p>

<div class="s3-brand-head"><span class="s3-brand-logo-wrap"><img class="s3-brand-logo" src="/images/silo-minio-fork/silo-logo.svg" alt="Silo 官方標誌" width="1500" height="570" loading="lazy" /></span><span class="s3-brand-meta">AGPLV3 · 最少 1 節點 · XL.META 零遷移</span></div>

---

## 1. 為什麼需要 Silo？《PGSTY SILO 宣言》背後的工程動機

在評估任何開源專案的分支（Fork）時，架構師最擔心的是「一時熱血、半年後斷更」。Pigsty 團隊之所以將 **Silo** 定位為長期基礎設施，是因為他們自己就是重度生產使用者——Pigsty 在生產環境中直接將 Silo 作為 PostgreSQL 叢集的 **`pgBackRest`** 遠端 S3 備份倉庫運行，發布出來的套件與容器映像首先服務於自身的真實營運。

在官方發布的 [**《The PGSTY SILO Manifesto》**](https://silo.pgsty.com/about/manifesto/)（十一項公開承諾）中，Silo 明確劃定了專案的邊界與紀律：

1. **相容性契約（Article 2）：** 產品名稱與商標改為 Silo，但 **S3 協定與你的資料格式不變**。包括 `MINIO_*` 環境變數、`minio_*` Prometheus 指標、`x-minio-*` HTTP 標頭、`/minio/*` 路由與 `.minio.sys` 磁碟格式，皆透過 CI 相容性檢查強制鎖定。新功能預設不觸碰磁碟格式；若有例外，啟用前必須明確標記為不可逆（non-reversible）。
2. **變更紀律與「永不做清單」（Article 4 & 5）：** 所有相對於上游基線的改動只允許四種類型——安全修補、缺陷修復、恢復社群功能與可選附加功能。Silo 承諾**永不**將現有功能移至付費牆後方、**永不**為下載設置註冊或登入牆、**永不**要求 CLA，並且將上游的自動更新檢查、SUBNET 與 call-home 遙測路徑**直接從程式碼移除**，而非僅僅在設定中停用。
3. **可稽核的供應鏈與退場條款（Article 1 & 6）：** 每次釋出皆附帶 SHA-256 校驗碼、SPDX SBOM、Sigstore 簽章清單與 GitHub 建置溯源證明（Build Provenance）；同時也明訂若未來停止積極維護滿六個月，將公開公告並正式封存專案，且若上游恢復社群版並接受貢獻，Silo 亦願意將修補回饋上游。

---

## 2. 零遷移接管機制：什麼會改變、什麼完全不變？

Silo 最核心的工程價值，在於將 MinIO 升級／切換從「資料大搬遷工程」降維成「二進位檔與容器映像替換」。根據官方 [**Migration Guide**](https://silo.pgsty.com/compatibility/migration/)，針對最新目標版本 **SILO Server 20261112**（`RELEASE.2026-11-12T00-00-00Z`），切換前後的行為差異非常清晰：

### 完全保持不變（What Stays）

- **磁碟資料與 `.minio.sys`：** 原有的物件分片配置、糾刪碼格式（`xl.meta`）與 `.minio.sys` 中繼資料目錄完全保留，相容基線上的既有磁碟可直接重用。
- **既有業務狀態：** 現有的 Buckets、Object Versions、使用者帳號、Access Keys、IAM 權限策略、Lifecycle 生命週期規則與加密組態全部繼續生效。
- **應用程式與 SDK：** 標準 S3 API、AWS SigV4 簽章、主流 SDK、`mc` / `mcli` 與 Presigned URL 皆無須修改程式碼。
- **執行期與維運入口：** 網路主機名稱、S3 API 埠號 `9000`、Console 埠號 `9001`、磁碟掛載路徑、`MINIO_*` 環境變數、既有 server CLI 旗標、`/minio/*` HTTP 路由與 `minio_*` Prometheus 指標名稱皆維持原樣。
- **策略命名空間：** IAM 策略、事件通知與稽核日誌中的 `arn:minio:*` ARN 與 `minio:s3` 服務命名空間維持原始拼寫。

### 實際改變項目（What Changes）

| 變更維度 | 原先 MinIO 狀態 | 切換至 Silo 後 | 維運實務提醒 |
| :--- | :--- | :--- | :--- |
| **容器映像來源** | `minio/minio`、`quay.io/minio/minio`、`pgsty/minio` | `docker.io/pgsty/silo` | 直接替換映像標籤並驗證啟動參數 |
| **套件與服務名稱** | `minio` | `silo` | `systemd` 服務與執行檔名稱改為 `silo` |
| **預設服務帳號** | 依安裝方式而定 | 新安裝預設為 `silo` | 原地遷移仍維持既有資料目錄擁有者 |
| **本地組態目錄** | `~/.minio` | 新程序預設 `~/.silo` | 既有的 `~/.minio/certs` 憑證目錄仍會被沿用 |
| **上游遠端服務** | 含 `mc admin update` 與 SUBNET / call-home | **徹底移除** | 改由 OS 套件、容器映像或編排工具管理升級 |

> [!WARNING]
> **切換前必做：離線一致備份與確認回滾範圍**  
> 雖然底層資料卷是原地重用，但 Silo 啟動後的背景任務與後續寫入會更新 `.minio.sys` 中的持久化中繼資料（例如 IAM 撤銷紀錄或 Bucket 組態）。因此在替換二進位檔或容器映像前，務必先完成離線一致備份，並對照對應版本的測試回滾目標（Rollback Scope）與 `O01–O08` 相容性檢核條件。社群貢獻者 Paris Y.（`@yupoet`）亦曾在 `SILO #228` 記錄了單節點 Docker Compose 從 `MinIO RELEASE.2025-10-15T17-29-55Z` 原地升級至 Silo 的實戰驗證報告。

---

## 3. 恢復完整管理體驗：Console v2.7.2、`mcli` 與 `20261112` 安全修補

上游社群版停止更新後，許多維運人員最直接感受到的不便，是原本功能齊全的 Web 管理介面被大幅裁切。Silo 在 `RELEASE.2026-11-12T00-00-00Z` 版本中（以 **Go 1.27.4** 編譯），完整打包了內嵌的 **`Console v2.7.2`**、**`mcli 20261112`** 用戶端、**`silo-pkg 3.16.1`**（套件版號 `20261112000000.0.0`，Helm chart `7.0.5`），並與 **`KES 20261026`** 對齊。

<figure class="mfig-fig">
  <figcaption>
    <div class="mfig-tag">FIG 01 // SILO CONSOLE V2.7.2 監控主控台</div>
    <div class="mfig-fig-title">完整恢復的 Silo Console 指標與叢集狀態面板</div>
    <p class="mfig-fig-sub">左側導覽完整保留 Administrator（Buckets、Policies、Identity、Monitoring [Metrics / Logs / Audit / Trace / Watch]、Events、Tiering、Site Replication）與 User 檢視，無須切換至付費商業版即可進行日常排錯與容量監控。</p>
  </figcaption>
  <img src="/images/silo-minio-fork/console-metrics.avif" alt="Silo Console Metrics 監控畫面：顯示 Buckets、Objects、Reported Usage、Erasure Health 與節點 /data/minio 磁碟容量狀態" width="1200" height="784" loading="lazy" />
</figure>

除了恢復可視化管理介面，Silo 也在每個釋出週期持續回補高風險 CVE 與儲存引擎缺陷。以 **`RELEASE.2026-11-12T00-00-00Z`** 為例，該版本一次性修復了多項 Critical 與 High 等級安全公告：

- **`SN-2026-020`（Critical）：** 在單池與多池部署的 `DeleteObjects` 操作中，拒絕包含 dot-segment（`..`）、反斜線、控制字元與非正規化的 Key；對所有明確指定 `VersionId` 或可能覆寫已鎖定 `null` 版本的刪除請求，強制導向單物件驗證，並跨暫停／前綴排除的複製目標強制執行 Object Lock。
- **`SN-2026-021` & `SN-2026-025`（High）：** 修正 `UpdateServiceAccount` 省略 `newPolicy` 時保留既有服務帳號行內策略（明確傳入 `{}` 或 `{"Statement":[]}` 才重設繼承），在跨站點複製時同步儲存的策略模式而非展開後的父策略，並在 `ImportIAM` 期間保留已停用帳號與群組狀態。
- **`SN-2026-022`（Critical）：** 在進行本地查找或複製代理之前先驗證 `DeleteObjectTagging` 權限；在 Active-Active 副本之間代理 `GET` / `PUT` / `DELETE ?tagging` 前先檢查並授權已儲存標籤，並對本地與代理的 `GET` / `HEAD` 嚴格把關 `x-amz-tagging-count` 與 `X-Amz-Object-Lock-*` 標頭。
- **`SN-2026-023` & `SN-2026-024`（High）：** 針對經 `Authorization` 驗證的 `STREAMING-UNSIGNED-PAYLOAD-TRAILER` 上傳強制檢查 15 分鐘 `X-Amz-Date` 時鐘偏移視窗（同時不影響匿名公開 Bucket 串流）；並為 `GetObjectAttributes` 與 `.zip` 唯讀歸檔讀取（`x-minio-extract: true`）補上 `UserTags` 與 `s3:GetObject` 權限驗證，確保讀取階段的 `.zip` 索引建置完全在記憶體中完成。
- **儲存引擎與生命週期修復：** 同步修正「同時啟用伺服器端壓縮（`.zstd` / `.s2`）與加密（`SSE-S3` / `SSE-C` / `SSE-KMS`）」物件在位元組範圍讀取（Ranged Reads）時回傳 `500 InternalError` 的問題（`#352`），以及早期版本 `xlFlagUsesDataDir` 差異導致 Lifecycle 過期與還原卡死的缺陷（`#332`、`#344`）。

<figure class="mfig-fig">
  <figcaption>
    <div class="mfig-tag">FIG 02 // SILO CONSOLE 登入入口與外部身分整合</div>
    <div class="mfig-fig-title">Silo Object Storage Console 登入畫面（AGPLv3 · Pigsty 維護）</div>
    <p class="mfig-fig-sub">主控台標語明確定位「Keep the S3 Interface, Own the Object Store」，支援本地帳號密碼以及 OpenID / Keycloak / Active Directory / LDAP 等外部身分驗證方式。</p>
  </figcaption>
  <img src="/images/silo-minio-fork/console-login.avif" alt="Silo Object Storage Console 登入畫面：標示 Community maintained MinIO, forked by Pigsty 與 AGPLv3，支援帳號密碼與其他身分驗證方式" width="1200" height="854" loading="lazy" />
</figure>

---

## 4. Pigsty 生態整合實戰：`MINIO` 相容模組與 `pgBackRest` 備份架構

對於使用 **Pigsty** 部署 PostgreSQL 高可用叢集的團隊而言，Silo 已經直接取代過往的 MinIO 與 RustFS 選項，成為官方唯一定向維護的物件儲存引擎。在 [**Pigsty `MINIO` 模組文件**](https://pigsty.io/docs/minio/) 中，`minio_type` 目前僅接受 `silo`（設定 `minio` 或 `rustfs` 會在身分驗證階段失敗），但模組名稱、`minio_*` 參數前綴與 Prometheus 監控 Job 名稱依然完整沿用，確保舊版 Inventory 可以無痛延續。

### 四種支援拓撲（Deployment Modes）

| 部署模式 | 架構說明 | 適用場景 |
| :--- | :--- | :--- |
| **SNSD（單節點單磁碟）** | 1 台主機、1 個資料目錄 | 開發測試、驗證環境、輕量單機原型 |
| **SNMD（單節點多磁碟）** | 1 台主機、掛載多顆獨立磁碟 | 資源受限但需要本地磁碟冗餘的小型環境 |
| **MNSD（多節點單磁碟）** | 多台主機、每台配置 1 顆資料磁碟 | 精簡型高可用（Compact HA）部署 |
| **MNMD（多節點多磁碟）** | 多台主機、每台掛載多顆資料磁碟 | **生產環境首選推薦** |

在組態實作上，Pigsty 明確要求分散式與多磁碟部署的 `minio_data` 路徑必須位於獨立掛載的非根目錄持久化檔案系統（例如獨立掛載的 `/data/minio`，而不能直接寫在 `/` 根檔案系統上）。一個最小可用的單節點 Silo Inventory 配置如下：

```yaml
minio:
  hosts:
    10.10.10.10: { minio_seq: 1 }
  vars:
    minio_cluster: minio
    minio_type: silo
```

執行 `./minio.yml -l minio` 後，Pigsty 會自動完成以下生產級基線設定：
1. **預設 HTTPS 與內部 CA：** 使用 Pigsty CA 為每個 Silo 節點簽發 TLS 憑證，預設對外提供 `https://sss.pigsty:9000`（S3 API）與 `https://<node-ip>:9001`（Console 管理介面）。
2. **即開即用的 `mcli` 與 `pgBackRest`：** 在管理節點與叢集節點自動寫入 `mcli` 別名（可直接執行 `mcli ls sss/`），並可先於 `PGSQL` 模組部署，作為 PostgreSQL **`pgBackRest`** 的遠端 S3 備份儲存庫。
3. **開箱即用的可觀測性：** 透過 `/minio/metrics/v3` 端點自動抓取指標，並直接對接 Pigsty 內建的 Grafana 儀表板與告警規則（提醒：預設帳號 `minioadmin` / `S3User.MinIO` 僅供展示，上線前務必更換）。

---

## 5. `AGPLv3` 授權邊界與何時不該選 Silo？

儘管 Silo 在技術相容性與工程紀律上幾乎是目前接手既有 MinIO 叢集的最短路徑，架構師在拍板前仍必須誠實檢視 **`AGPLv3` 授權**與組織合規邊界：

- **Silo 對 AGPLv3 的公開立場：** 在 Manifesto 第 3 條中，Pigsty 團隊明確採取「透過標準 S3 API 網路協定使用 Silo，不會使你的應用程式成為衍生作品」的解讀立場（同時嚴正聲明這並非正式法律意見），並承諾絕不將授權作為商業威脅或銷售工具。此外，因為 Silo 不設 CLA、僅透過 DCO 接受貢獻，版權分散於所有貢獻者手中，從結構上杜絕了未來任何一方單方面改回閉源或專有授權的可能。
- **什麼時候應該選 Silo？**
  - 你手上已經有運行中的 MinIO 叢集與 `xl.meta` 資料目錄，不希望承受停機、雙倍硬碟與數週全量資料搬遷的風險。
  - 你將物件儲存作為內部基礎設施（如 PostgreSQL `pgBackRest` 備份、CI/CD Artifact、內部資料湖與日誌儲存），且公司法務可接受在內部基礎設施運行 `AGPLv3` 軟體。
- **什麼時候不應該選 Silo？**
  - 你的產品需要將物件儲存引擎直接打包、內嵌或隨閉源商業軟體對外交付，且法務部門明確禁止任何 `AGPLv3` 元件進入交付清單。
  - 你的資料原本就存放在標準 ZFS / XFS / NFS 檔案系統中，根本不需要 MinIO 的 `xl.meta` 專有格式。在這種情況下，採用 **Apache-2.0** 授權且無狀態的 [**VersityGW**](/zh-hant/blog/2026/12-versitygw-apache-2-0/)，或是從頭評估 **RustFS**、**SeaweedFS**（詳見 [2026 後 MinIO 時代自建 S3 物件儲存全盤點](/zh-hant/blog/2026/12-self-hosted-s3-storage-2026/)），會是更乾淨的長期架構選擇。

<p class="mfig-source-note"><span class="mfig-source-label">完整參考來源</span> <a href="https://github.com/pgsty/silo">pgsty/silo Official Repository (GitHub)</a> · <a href="https://silo.pgsty.com/">PGSTY Silo Official Documentation</a> · <a href="https://github.com/pgsty/silo/releases/tag/RELEASE.2026-11-12T00-00-00Z">SILO 20261112 Release Notes</a> · <a href="https://silo.pgsty.com/compatibility/migration/">Migrate from MinIO to Silo</a> · <a href="https://silo.pgsty.com/about/manifesto/">The PGSTY SILO Manifesto</a> · <a href="https://pigsty.io/docs/minio/">Pigsty Docs: Module MINIO</a> · <a href="/zh-hant/blog/2026/12-self-hosted-s3-storage-2026/">站內總覽：2026 後 MinIO 時代自建 S3 物件儲存全盤點</a></p>
