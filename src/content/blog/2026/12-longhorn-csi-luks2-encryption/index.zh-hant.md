---
title: "Longhorn CSI 磁碟區加密深度解析：dm-crypt 與 LUKS2 如何守護 Kubernetes 靜態資料安全"
description: "兼顧白話導讀與工程實戰的 Longhorn CSI 磁碟區加密（v1.13.x）完整解析：深入拆解 NodeStageVolume、dm-crypt 與 LUKS2 如何透明加密 Kubernetes 持久卷，為何 Replica 副本與 S3/NFS 備份只會存下密文，以及全域與單卷 Secret 的設定比較。"
pubDate: 2026-12-15T12:00:00+08:00
category: "Kubernetes"
tags: ["Kubernetes", "Longhorn", "CSI", "LUKS2", "Storage Security", "dm-crypt"]
keywords: ["Longhorn 磁碟區加密", "Longhorn CSI LUKS2", "dm-crypt Kubernetes", "NodeStageVolume cryptsetup", "Longhorn StorageClass CRYPTO_KEY_VALUE", "Longhorn 單卷 Secret 加密", "Kubernetes 靜態資料加密", "Longhorn v1.13.1 加密", "cryptsetup luksFormat luksOpen", "csi.allowControllerSecretAccess"]
featured: false
author: "Alex.Hsiao"
readTime: "14 分鐘閱讀"
cardImage: ./cover.webp
cardImageAlt: "Longhorn CSI 磁碟區加密深度解析封面：整合 dm-crypt 與 LUKS2 架構"
---

# Longhorn CSI 磁碟區加密深度解析：dm-crypt 與 LUKS2 如何守護 Kubernetes 靜態資料安全

當 Kubernetes 工作負載將敏感資料寫入持久磁碟時，單靠 Pod 的 **RBAC（Role-Based Access Control，Kubernetes 的角色型存取控制規則）** 並不足夠。一旦有人對底層磁碟區建立快照（Snapshot）、從工作節點複製 Replica 副本檔案，或取得 **S3 相容物件儲存**備份儲存桶的讀取權限，未加密的磁碟區塊就可能讓資料直接暴露。**Longhorn** 選擇在自家的 **CSI（Container Storage Interface，容器儲存介面）** 節點外掛程式中，原生整合 Linux 久經考驗的 **`dm-crypt`** 核心子系統與 **`LUKS2`**（Linux Unified Key Setup）格式——在任何一個位元組寫入 Longhorn 分散式區塊裝置之前，就先完成透明加密。

如果你看到 **CSI**、**LUKS2**、**`dm-crypt`**、**Argon2i** 與 **XTS** 這些縮寫覺得有些抽象，其實不必是 Linux 核心專家也能輕鬆掌握。你可以把 `dm-crypt` 想像成一扇**隱形的裝甲金庫大門**，立在 Pod 的檔案系統與底層虛擬硬碟之間：應用程式在門內正常讀寫明文檔案，而 `dm-crypt` 會在寫入時把每個資料區塊打亂成密文，讀取時再即時解鎖還原。下文會先用白話術語表掃清所有名詞障礙，再帶你走過 Longhorn 完整的 CSI 生命週期（`NodeStageVolume` → `NodePublishVolume` → `NodeUnstageVolume`）、完整 YAML 範例與生產環境注意事項。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://longhorn.io/docs/latest/advanced-resources/security/volume-encryption/" target="_blank" rel="noopener noreferrer">Volume Encryption | Longhorn</a> · <a href="https://github.com/longhorn/longhorn" target="_blank" rel="noopener noreferrer">longhorn/longhorn</a> · <a href="https://github.com/longhorn/longhorn-manager/blob/master/csi/node_server.go" target="_blank" rel="noopener noreferrer">longhorn-manager/csi/node_server.go</a> · <a href="https://github.com/longhorn/longhorn-manager/blob/master/csi/crypto/crypto.go" target="_blank" rel="noopener noreferrer">longhorn-manager/csi/crypto/crypto.go</a> · <a href="https://kubernetes-csi.github.io/docs/secrets-and-credentials-storage-class.html" target="_blank" rel="noopener noreferrer">Secrets and Credentials in StorageClass | Kubernetes CSI</a> · <a href="https://gitlab.com/cryptsetup/cryptsetup" target="_blank" rel="noopener noreferrer">cryptsetup / LUKS2</a></p>

<figure class="mfig">
  <img src="/images/longhorn-csi-luks2-encryption/longhorn-horizontal-logo.avif" alt="CNCF 雲原生分散式區塊儲存專案 Longhorn 官方標誌" loading="lazy" />
  <figcaption>圖 1 — Longhorn 是 CNCF 雲原生 Kubernetes 分散式區塊儲存系統，透過 CSI、dm-crypt 與 LUKS2 提供透明的靜態資料加密能力。來源：<a href="https://longhorn.io/docs/latest/advanced-resources/security/volume-encryption/" target="_blank" rel="noopener noreferrer">longhorn.io</a>。</figcaption>
</figure>

---

## 1. 白話術語表：每個關鍵名詞一次看懂

在閱讀 Go 原始碼路徑與 YAML 設定檔之前，先把每個 Kubernetes 與 Linux 儲存術語對應到實際的磁碟行為，會清楚許多：

- **Pod、PVC、PV 與 `StorageClass`：** **Pod** 是執行應用程式的容器單位。當它需要持久化儲存空間時，會提交一張 **PVC（PersistentVolumeClaim，持久卷宣告）**——就像填寫申請單說「我要 20 GiB 的加密磁碟」。**`StorageClass`（儲存類別）** 則是儲存方案範本，告訴 Kubernetes 該呼叫哪個 CSI 驅動程式、帶入哪些參數，以及去哪個 Secret 拿加密金鑰。接著 Kubernetes 會將 PVC 綁定到由 Longhorn 提供的 **PV（PersistentVolume，持久卷）**。
- **CSI（Container Storage Interface，容器儲存介面）：** Kubernetes 與外部儲存系統溝通的標準外掛介面，讓叢集不必將各家儲存邏輯寫死在核心程式裡。CSI 將工作拆分為 **Controller（控制端）**（負責叢集層級的掛載、建立與擴容）與 **Node（節點端）**（負責節點上的格式化、解密與掛載目錄）。
- **Kubernetes `Secret`（`stringData` 與 `data`）：** 用來存放密碼等敏感資訊的物件。在 YAML 中，`stringData` 可以直接寫純文字（儲存時 Kubernetes 會自動進行 Base64 編碼），而 `data` 則要求你事先提供已編碼的 Base64 字串。
- **區塊裝置（`/dev/longhorn/<vol>`）vs. 檔案系統（`ext4`/`xfs`）與 `mkfs`：** **區塊裝置**是一整片尚未格式化的原始位元組陣列，就像剛買來的空白硬碟，裡面沒有資料夾也沒有檔名。Longhorn 會將掛載到 Linux 節點的磁碟暴露在 `/dev/longhorn/<volume-name>`。Pod 要能存放檔案，Linux 必須先透過 **`mkfs`**（make filesystem）指令在上面寫入**檔案系統**（如 `ext4` 或 `xfs`）。
- **`dm-crypt` / Device Mapper（`/dev/mapper/<vol>`）：** Linux 核心內建的磁碟加密框架。延續前面的**裝甲金庫大門**比喻：`/dev/longhorn/<vol>` 是門外只看得到亂碼密文的原始金庫空間，`/dev/mapper/<vol>` 則是門內解鎖後的虛擬裝置（對檔案系統呈現乾淨明文），而 `dm-crypt` 就是站在門口的即時翻譯官，在核心記憶體中將所有寫入加密、所有讀取解密。
- **LUKS / LUKS2 與 16 MiB 標頭：** **LUKS（Linux Unified Key Setup）** 是 Linux 磁碟加密的標準磁碟格式，而 **LUKS2** 是其現代化第二代規格。LUKS2 會在原始區塊裝置的最前端保留一段中繼資料標頭（通常為 **16 MiB**），用來存放加密演算法參數、金鑰槽（Key Slots）與加密鹽值（Salt），讓 Linux 在解鎖磁碟前能先驗證密碼是否正確。
- **`cryptsetup`：** 用來操作核心 `dm-crypt` 模組的 Linux 使用者空間命令列工具。Longhorn 在底層會依序呼叫以下子命令：
  - `isLuks`：檢查原始裝置是否已經存在 LUKS 標頭。
  - `luksFormat --type luks2`：在全新的空白磁碟上建立 16 MiB LUKS2 標頭與金鑰槽。
  - `luksOpen`：驗證密碼並建立解密後的虛擬區塊裝置 `/dev/mapper/<vol>`。
  - `luksClose`：卸載 `/dev/mapper/<vol>` 並將核心記憶體中的金鑰清除。
  - `resize`：在底層區塊裝置擴容後，同步放大作用中的 `dm-crypt` 映射空間。
  - `status`：查詢指定映射裝置目前是否處於開啟與作用狀態。
- **Bind Mount（綁定掛載）：** 一種 Linux 掛載操作（`mount --bind`），將已經掛載好的來源目錄（節點全域暫存路徑）直接投影到另一個目標路徑（特定 Pod 的容器內部目錄）。
- **密碼學與金鑰衍生術語（`AES-XTS`、`SHA-256`、`Argon2i`、`PBKDF`/`PBKDF2`、`FIPS`）：**
  - **`AES-XTS`（`aes-xts-plain64`）**：磁碟加密最常用的對稱式區塊加密模式，能讓每個磁碟磁區獨立加解密，維持高速隨機讀寫效能。
  - **`SHA-256`**：用於驗證資料完整性與衍生金鑰的密碼學雜湊函式。
  - **`Argon2i` / `PBKDF` / `PBKDF2`**：**基於密碼的金鑰衍生函式**，在將人類可讀密碼轉換為二進位加密金鑰時刻意加入運算成本，藉此大幅拖慢暴力破解速度。LUKS2 預設使用具備記憶體困難特性的 `Argon2i`；而在 **FIPS**（美國聯邦資訊處理標準）合規環境中，則可切換為 `pbkdf2`。
- **維運關鍵術語：**
  - **靜態資料（Data-at-Rest）**：靜置於實體磁碟、快照或物件儲存備份中的資料（相對於網路傳輸中的資料）。
  - **Replica（副本）、Snapshot（快照）與 Backup（備份）**：在 Longhorn 中，**Replica** 是分散在各節點磁碟上的同步區塊複本；**Snapshot** 是磁碟區的時間點差異記錄；**Backup** 則是將壓縮後的快照區塊上傳至外部 S3 或 **NFS（Network File System，網路檔案系統）** 儲存空間。
  - **RWX（`ReadWriteMany`）**：允許多個位於不同節點的 Pod 同時讀寫同一份磁碟區的存取模式（Longhorn 會透過 Share Manager Pod 匯出網路檔案共享協定 **NFSv4** 來實現）。
  - **`TRIM` / `fstrim`（`--allow-discards`）**：通知底層儲存系統哪些檔案系統區塊已被刪除，以便回收稀疏磁碟空間的指令；在加密裝置上預設關閉，需明確啟用。
  - **主機掛載與 IPC 命名空間（`dm_crypt` 核心模組）**：Linux 的隔離邊界。Longhorn 的 CSI 節點外掛程式必須執行在主機的 Mount 與 **IPC（Inter-Process Communication，行程間通訊）** 命名空間中，容器內的 `cryptsetup` 才能順利與宿主機核心的 `dm_crypt` 模組及 **`udev`**（Linux 負責建立 `/dev/*` 裝置節點的裝置事件管理員）溝通。

### 核心概念速查表

| 術語 | 白話角色說明 |
| :--- | :--- |
| **`/dev/longhorn/<vol>`** | Longhorn 掛載到 Linux 工作節點上的原始加密區塊裝置 |
| **`/dev/mapper/<vol>`** | 經 `luksOpen` 解鎖後，由 `dm-crypt` 暴露出的解密虛擬區塊裝置 |
| **`LUKS2` 標頭** | 位於磁碟區最前端的 16 MiB 中繼資料區塊，記錄加密演算法與金鑰槽 |
| **`cryptsetup`** | 負責初始化 LUKS2 標頭與開啟／關閉 `dm-crypt` 映射的使用者空間工具 |
| **`NodeStageVolume`** | CSI 階段：Longhorn 讀取 Secret、解鎖 LUKS2、執行 `mkfs`（首次）並掛載 |
| **`NodePublishVolume`** | CSI 階段：將已解鎖的暫存掛載路徑 Bind Mount 進 Pod 容器內 |

---

## 2. 架構解析：為何加密邏輯放在 `NodeStageVolume`

要理解 Longhorn 的加密設計，必須先看清楚 Longhorn 如何與 Kubernetes CSI 架構銜接。

<figure class="mfig">
  <img src="/images/longhorn-csi-luks2-encryption/how-longhorn-works-with-k8s.avif" alt="Longhorn 官方架構圖：呈現 Kubernetes CSI 整合、Longhorn Manager、Longhorn Engine 與節點 Replica 的協作關係" loading="lazy" />
  <figcaption>圖 2 — Longhorn 與 Kubernetes 官方架構：Longhorn Manager 協調 CSI 與每個磁碟區的 Engine 實例，而 Replicas 則將原始區塊持久化在各節點上。來源：<a href="https://longhorn.io/docs/latest/concepts/" target="_blank" rel="noopener noreferrer">longhorn.io/docs/latest/concepts</a>。</figcaption>
</figure>

工程師最常問的一個問題是：**為什麼不由 Longhorn Controller 在 `ControllerPublishVolume` 階段就進行加密？**

1. **Controller 根本不接觸檔案系統與明文 I/O：** `ControllerPublishVolume` 只負責把 Longhorn Engine 掛載到目標節點，讓 `/dev/longhorn/<vol>` 作為原始區塊裝置出現，並不會掛載檔案系統或攔截 Pod 的寫入操作。
2. **金鑰嚴格留在執行 Pod 的節點上：** 將 `cryptsetup` 操作放進 **`NodeStageVolume`**（`csi/node_server.go`），代表加密密碼只會被「實際運行該 Pod 的工作節點」上的 CSI 節點外掛程式讀取；而且解鎖後的 `/dev/mapper/<vol>` 裝置絕不會離開該節點的核心記憶體。
3. **Longhorn v1.13.x 起更嚴謹的 RBAC 權限（`csi.allowControllerSecretAccess=false`）：** 早期的 CSI 設定常同時列出 `csi.storage.k8s.io/provisioner-secret-*` 與 `csi.storage.k8s.io/node-stage-secret-*`。在 Longhorn v1.13.x 中，**只需要 `node-stage-secret-name`、`node-stage-secret-namespace`、`node-publish-secret-name` 與 `node-publish-secret-namespace`**——佈建器（Controller）完全不需要 `provisioner-secret-*`。這讓管理員能在 **Helm（Kubernetes 套件管理工具）** 或部署設定中關閉 `csi.allowControllerSecretAccess=false`，徹底移除 CSI Controller 讀取 Secret 的權限。

<figure class="mfig">
  <img src="/images/longhorn-csi-luks2-encryption/longhorn-dm-crypt-layer-stack-zh-hant.svg" alt="黑白單色層級堆疊圖：由上而下呈現 Pod Bind Mount、ext4 或 xfs 檔案系統、dm-crypt /dev/mapper/<vol>、16 MiB LUKS2 標頭、/dev/longhorn/<vol> 原始密文，以及 Longhorn Replicas 與 S3/NFS 備份" loading="lazy" />
  <figcaption>圖 3 — Longhorn dm-crypt / LUKS2 層級堆疊：加密層位於核心空間的檔案系統與 /dev/longhorn/&lt;vol&gt; 之間，確保 Replicas、快照與 S3/NFS 備份全程只接觸密文。來源：整理自 <a href="https://github.com/longhorn/longhorn-manager/blob/master/csi/node_server.go" target="_blank" rel="noopener noreferrer">longhorn-manager/csi/node_server.go</a>。</figcaption>
</figure>

---

## 3. 端到端 CSI 生命週期：從掛載到 `luksClose`

以下順著 `longhorn-manager/csi/node_server.go` 與 `longhorn-manager/csi/crypto/crypto.go` 的實際 **RPC（Remote Procedure Call，遠端程序呼叫）** 順序，追蹤加密 Longhorn 磁碟區在首次建立、重新排程與擴容時的每一個步驟。

<figure class="mfig">
  <img src="/images/longhorn-csi-luks2-encryption/longhorn-csi-luks2-lifecycle-zh-hant.svg" alt="Longhorn CSI LUKS2 生命週期流程圖：涵蓋 ControllerPublishVolume、NodeStageVolume（cryptsetup isLuks/luksFormat/luksOpen 與 mkfs）、NodePublishVolume Bind Mount、NodeUnstageVolume luksClose 與 NodeExpandVolume cryptsetup resize" loading="lazy" />
  <figcaption>圖 4 — Longhorn CSI LUKS2 完整生命週期：包含首次掛載格式化、後續重新掛載解鎖、Pod Bind Mount 以及卸載清除金鑰。來源：整理自 <a href="https://github.com/longhorn/longhorn-manager/blob/master/csi/node_server.go" target="_blank" rel="noopener noreferrer">node_server.go</a> 與 <a href="https://github.com/longhorn/longhorn-manager/blob/master/csi/crypto/crypto.go" target="_blank" rel="noopener noreferrer">crypto.go</a>。</figcaption>
</figure>

### 步驟 1：`ControllerPublishVolume` — 掛載原始區塊裝置
當 Kubernetes 將 Pod 排程到某台工作節點時，CSI Controller 會把 Longhorn 磁碟區附掛到該節點上。在宿主機 Linux 作業系統中，Longhorn Engine 會建立原始區塊裝置：

```text
/dev/longhorn/<volume-name>
```

此時尚未執行任何加密或檔案系統格式化動作。

### 步驟 2：`NodeStageVolume` — 解鎖（或首次初始化）加密金庫
接著，**`kubelet`**（執行在每台工作節點上的 Kubernetes 節點代理程式）會呼叫節點上 Longhorn CSI 外掛程式的 `NodeStageVolume`，並傳入由 `csi.storage.k8s.io/node-stage-secret-name` 與 `node-stage-secret-namespace` 指定的 `Secrets` 內容。

1. **讀取並驗證 Secret 參數：** Longhorn 從 Secret 讀取 `CRYPTO_KEY_VALUE`（必填），以及選填的覆寫參數（`CRYPTO_KEY_CIPHER`、`CRYPTO_KEY_HASH`、`CRYPTO_KEY_SIZE`、`CRYPTO_PBKDF`、`CRYPTO_PBKDF_FORCE_ITERATIONS`、`CRYPTO_PBKDF_MEMORY`——用來微調 PBKDF2 迭代次數或 Argon2i 記憶體成本）。
2. **檢查是否已存在 LUKS 標頭（`cryptsetup isLuks`）：** Longhorn 執行 `cryptsetup isLuks /dev/longhorn/<vol>`。
   - **首次掛載（全新空白磁碟）：** `isLuks` 回傳失敗。Longhorn 會執行 `cryptsetup luksFormat --type luks2`，套用指定的加密模式（預設 `aes-xts-plain64`）、雜湊函式（預設 `sha256`）、金鑰長度（預設 `256` 位元）與 PBKDF（預設 `argon2i`），在裝置最前端寫入 **16 MiB 的 LUKS2 標頭**。
   - **後續掛載（既有磁碟／Pod 重新排程）：** `isLuks` 回傳成功，因此**跳過** `luksFormat`，確保既有資料絕對不會被覆蓋。
3. **開啟加密映射裝置（`cryptsetup luksOpen`）：** Longhorn 將密碼透過標準輸入傳給 `cryptsetup luksOpen`，將 `/dev/longhorn/<vol>` 解鎖並映射為 `/dev/mapper/<vol>`。
4. **格式化檔案系統與暫存掛載（`Filesystem` 模式 vs. `Block` 模式）：**
   - **Filesystem 模式（自 Longhorn v1.2.0 起支援）：** 若 `/dev/mapper/<vol>` 尚未建立檔案系統，Longhorn 會在 `/dev/mapper/<vol>` 上執行 `mkfs`（`ext4` 或 `xfs`，絕對不是在 `/dev/longhorn/<vol>` 上！），再將其掛載到節點的全域暫存目標路徑（Staging Target Path）。
   - **Raw Block 模式（自 Longhorn v1.6.0 起支援）：** 針對 `volumeMode: Block` 的 PVC（不建立 `ext4`/`xfs` 檔案系統，直接將未格式化的裸區塊裝置暴露給 Pod，常見於自行管理底層儲存的資料庫或工作負載），Longhorn 會跳過 `mkfs`，直接將已解密的 `/dev/mapper/<vol>` 作為裸區塊裝置完成暫存。

### 步驟 3：`NodePublishVolume` — Bind Mount 進 Pod 容器
`kubelet` 呼叫 `NodePublishVolume`，將已經解鎖並掛載好的暫存目錄（或裸區塊裝置）**Bind Mount** 進 Pod 的容器目錄中。

- **`restageRequired` 防護機制：** 若磁碟區在未完整執行 `NodeUnstageVolume` 的情況下意外分離並重新附掛，Longhorn 節點伺服器會偵測到過期的暫存狀態（`restageRequired`）並拒絕暴露損壞或未加密的掛載點，強制 `kubelet` 重新完整執行 `NodeStageVolume`。

### 步驟 4：`NodeUnstageVolume` — 卸載並清除核心金鑰
當該節點上最後一個使用此磁碟區的 Pod 結束後，`kubelet` 會呼叫 `NodeUnstageVolume`：
1. 卸載全域暫存目標路徑。
2. 執行 `cryptsetup luksClose <vol>`，移除 `/dev/mapper/<vol>` 並將對稱金鑰從核心記憶體中抹除。
3. `ControllerUnpublishVolume` 分離 `/dev/longhorn/<vol>`。

### 步驟 5：磁碟區擴容（`ControllerExpandVolume` + `NodeExpandVolume`）
當你調大 PVC 容量時：
1. `ControllerExpandVolume` 先放大底層 Longhorn 磁碟區與 `/dev/longhorn/<vol>`。
2. `NodeExpandVolume` 會先對作用中的 `/dev/mapper/<vol>` 執行 **`cryptsetup resize`**，**接著**才放大檔案系統（`ext4` 使用 `resize2fs`，`xfs` 使用 `xfs_growfs`）。

---

## 4. 設定實戰：加密 `Secret` 與兩種 `StorageClass` 模式

啟用加密的標準流程，是建立一個存放密碼學參數的 Kubernetes `Secret`，並在 `StorageClass` 中引用它。

### 加密 `Secret` 範例

```yaml
apiVersion: v1
kind: Secret
metadata:
  name: longhorn-crypto
  namespace: longhorn-system
type: Opaque
stringData:
  CRYPTO_KEY_VALUE: "replace-with-a-high-entropy-passphrase-at-least-32-chars"
  CRYPTO_KEY_PROVIDER: "secret"
  # 以下為選填覆寫參數（數值為 Longhorn 預設值）：
  CRYPTO_KEY_CIPHER: "aes-xts-plain64"
  CRYPTO_KEY_HASH: "sha256"
  CRYPTO_KEY_SIZE: "256"
  CRYPTO_PBKDF: "argon2i"
  # 若需符合 FIPS 合規要求，可將 PBKDF 改為 pbkdf2：
  # CRYPTO_PBKDF: "pbkdf2"
```

> **關於 `stringData` 與 `data`：** 使用 `stringData` 讓你在 YAML 中直接寫入可讀字串，Kubernetes 存入 **`etcd`**（Kubernetes 的叢集狀態資料庫）時會自動轉為 Base64。切勿將正式環境的真實密碼明文提交至 Git，建議搭配 Sealed Secrets、External Secrets Operator 或 **KMS（金鑰管理服務，例如 AWS KMS 或 HashiCorp Vault）** 整合管理。

### 方案 A：全域共用 Secret（所有 PVC 共用同一把金鑰）

在方案 A 中，所有透過此 `StorageClass` 建立的 PVC 都會共用 `longhorn-system` 命名空間下的 `longhorn-crypto`：

```yaml
apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: longhorn-crypto-global
provisioner: driver.longhorn.io
allowVolumeExpansion: true
reclaimPolicy: Delete
volumeBindingMode: Immediate
parameters:
  numberOfReplicas: "3"
  staleReplicaTimeout: "2880"
  encrypted: "true"
  csi.storage.k8s.io/node-stage-secret-name: "longhorn-crypto"
  csi.storage.k8s.io/node-stage-secret-namespace: "longhorn-system"
  csi.storage.k8s.io/node-publish-secret-name: "longhorn-crypto"
  csi.storage.k8s.io/node-publish-secret-namespace: "longhorn-system"
```

### 方案 B：單卷獨立 Secret（`${pvc.name}` / `${pvc.namespace}`）

在多租戶叢集中，讓所有團隊共用同一組密碼並不符合隔離原則。Kubernetes CSI 支援參數樣板替換，讓每個 PVC 自動對應自己命名空間內的專屬 Secret：

```yaml
apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: longhorn-crypto-per-volume
provisioner: driver.longhorn.io
allowVolumeExpansion: true
reclaimPolicy: Delete
volumeBindingMode: WaitForFirstConsumer
parameters:
  numberOfReplicas: "3"
  staleReplicaTimeout: "2880"
  encrypted: "true"
  csi.storage.k8s.io/node-stage-secret-name: "${pvc.name}-crypto"
  csi.storage.k8s.io/node-stage-secret-namespace: "${pvc.namespace}"
  csi.storage.k8s.io/node-publish-secret-name: "${pvc.name}-crypto"
  csi.storage.k8s.io/node-publish-secret-namespace: "${pvc.namespace}"
```

請注意：**無論方案 A 或方案 B，都不需要填入 `csi.storage.k8s.io/provisioner-secret-*`**。在 Longhorn v1.13.x 中省略 Provisioner Secret，能將 Controller 的 RBAC 權限維持在最小化狀態（`csi.allowControllerSecretAccess=false`）。另外補充兩個 `StorageClass` 排程參數：`volumeBindingMode: WaitForFirstConsumer`（相較於 `Immediate` 更推薦）會延遲至 Pod 實際排程到節點時才建立並綁定磁碟區；而 `staleReplicaTimeout: "2880"` 則設定斷線 Replica 經過多少分鐘（即 48 小時）後會被清除。

### 方案比較：全域共用 Secret vs. 單卷獨立 Secret

| 比較維度 | 方案 A：全域共用 Secret | 方案 B：單卷獨立 Secret |
| :--- | :--- | :--- |
| **Secret 維護成本** | 低 —— 僅需維護 `longhorn-system` 內的單一 Secret | 較高 —— 每個 PVC 皆須在所屬命名空間備妥 `<pvc-name>-crypto` |
| **租戶影響範圍（Blast Radius）** | 較大 —— 單一密碼外洩會波及該 StorageClass 下所有磁碟區 | **高度隔離** —— 單一 Secret 外洩僅影響單一 PVC |
| **自動化佈建便利性** | 新建立的 PVC 可立即使用 | 需搭配控制器、**GitOps（以 Git 驅動部署）** 範本或預先建立 Secret |
| **適用場景** | 單一租戶叢集、實驗環境、內部共用工具 | 多租戶叢集、法規合規工作負載、嚴格權限隔離環境 |

---

## 5. 為何 Replicas、快照與 S3/NFS 備份只會存下密文

只要看懂 `dm-crypt` 在 Longhorn v1 資料路徑中的位置，就能明白這項設計最強大的安全特性。

<figure class="mfig">
  <img src="/images/longhorn-csi-luks2-encryption/longhorn-v1-data-path.avif" alt="Longhorn v1 資料路徑官方架構圖：呈現前端區塊裝置、Longhorn Engine 控制器與同步寫入各節點 Replicas 的流程" loading="lazy" />
  <figcaption>圖 5 — Longhorn v1 資料路徑：Longhorn Engine 從前端裝置（/dev/longhorn/&lt;vol&gt;）接收區塊並同步寫入各節點 Replicas。由於 dm-crypt 位於 /dev/longhorn/&lt;vol&gt; 之上，所有下游副本、快照與備份都只會保存密文。來源：<a href="https://longhorn.io/docs/latest/architecture/" target="_blank" rel="noopener noreferrer">longhorn.io/docs/latest/architecture</a>。</figcaption>
</figure>

因為 `dm-crypt` 位於 Linux I/O 堆疊中 `/dev/longhorn/<vol>` 的**上方**：
- **每個工作節點上的 Replicas** 從 Longhorn Engine 收到的都是已經加密過的 4 KiB 磁區。
- **快照（Snapshots）** 記錄的是加密區塊的時間點差異，完全不存在明文快照快取。
- **S3 與 NFS 備份（Backups）** 上傳至備份目標的也是加密區塊的壓縮片段。就算攻擊者取得 S3 備份儲存桶的讀取權限，看到的也只是 LUKS2 密文——沒有原始的 `CRYPTO_KEY_VALUE`（以及 LUKS2 標頭），就無法還原任何檔案。

> **關於 RWX（`ReadWriteMany`）磁碟區：** Longhorn 同樣支援加密的 RWX 磁碟區。Share Manager Pod 會透過 `NodeStageVolume` 掛載並以 `dm-crypt` 解密該磁碟區，再透過 NFSv4 匯出給各用戶端 Pod 使用。若需要保障用戶端 Pod 與 Share Manager 之間的傳輸安全，請務必同時啟用叢集內網路加密（例如支援 WireGuard 的 **CNI（Container Network Interface，容器網路介面）** 或 **mTLS（雙向 TLS）**）。

---

## 6. 生產環境注意事項與維運檢查清單

在正式環境導入 Longhorn LUKS2 加密前，請先確認以下五項維運前提：

1. **節點前置條件（`dm_crypt` + `cryptsetup`）：** 每台可能執行加密 Pod 的工作節點，都必須安裝 `cryptsetup` 並載入 **`dm_crypt` 核心模組**（`modprobe dm_crypt`）。Longhorn CSI 節點外掛程式會執行在宿主機的 Mount 與 IPC 命名空間中，以確保能與宿主機核心的 Device Mapper 子系統正常通訊。
2. **16 MiB LUKS2 標頭空間開銷：** 使用 LUKS2 格式化會在區塊裝置開頭保留約 16 MiB 空間。規劃小型 PVC 時需將此納入考量（例如 100 MiB 的 PVC 實際可用檔案系統空間約為 84 MiB）。
3. **`TRIM` / `fstrim`（`--allow-discards`）的取捨：** 預設情況下，`dm-crypt` **不會**將 `TRIM`/`DISCARD` 指令傳遞到底層裝置，因為揭露哪些磁區為空可能洩漏極微量的中繼資料模式。若你仰賴 Longhorn 的空間回收（`fstrim`）來縮減**稀疏磁碟區（Sparse Volumes，僅針對實際寫入的區塊佔用主機磁碟空間）**體積，必須理解啟用 `--allow-discards` 屬於安全性與容量效率之間的刻意權衡。
4. **金鑰輪替必須透過 LUKS 金鑰槽管理：** 直接修改 Kubernetes `Secret` 中的 `CRYPTO_KEY_VALUE` **並不會**自動重新加密既有磁碟區——相反地，若未先在既有磁碟區上透過 `cryptsetup luksAddKey` 新增新密碼至 LUKS2 金鑰槽，下次 Pod 重新排程時 `luksOpen` 將會直接失敗！
5. **遺失 Secret 等於資料永久無法復原：** LUKS2 沒有「忘記密碼」的後門。務必將加密 Secret（以及它們與 PVC／磁碟區名稱的對應關係）獨立備份於叢集 `etcd` 備份之外的 KMS 或加密保險庫中。

---

## 總結

Longhorn 的 CSI 磁碟區加密將 Kubernetes 標準的 `StorageClass` Secret 機制與 Linux 原生的 `dm-crypt` / `LUKS2` 堆疊緊密結合。透過將解密步驟嚴格限制在 `NodeStageVolume` 階段執行，Longhorn 不僅讓密碼遠離 CSI Controller（`csi.allowControllerSecretAccess=false`），更從架構層確保所有 Replica 副本、快照與 S3/NFS 備份永遠只保存密文。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://longhorn.io/docs/latest/advanced-resources/security/volume-encryption/" target="_blank" rel="noopener noreferrer">Volume Encryption | Longhorn</a> · <a href="https://github.com/longhorn/longhorn" target="_blank" rel="noopener noreferrer">longhorn/longhorn</a> · <a href="https://github.com/longhorn/longhorn-manager/blob/master/csi/node_server.go" target="_blank" rel="noopener noreferrer">longhorn-manager/csi/node_server.go</a> · <a href="https://github.com/longhorn/longhorn-manager/blob/master/csi/crypto/crypto.go" target="_blank" rel="noopener noreferrer">longhorn-manager/csi/crypto/crypto.go</a> · <a href="https://kubernetes-csi.github.io/docs/secrets-and-credentials-storage-class.html" target="_blank" rel="noopener noreferrer">Secrets and Credentials in StorageClass | Kubernetes CSI</a> · <a href="https://gitlab.com/cryptsetup/cryptsetup" target="_blank" rel="noopener noreferrer">cryptsetup / LUKS2</a></p>
