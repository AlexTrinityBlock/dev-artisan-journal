---
title: "Kubernetes Projected Volumes 與 serviceAccountToken：綁定式自動輪換 Pod 身分全解析"
description: "深入解析 Kubernetes projected volumes 與 serviceAccountToken：六大投射來源、TokenRequest API 自動輪換機制（80% TTL 或 24 小時）、JWT 聲明結構、控制平面旗標、與舊版 Secret Token 比較、OIDC 實務場景及四大常見踩雷點。"
pubDate: 2026-12-27T08:45:00+01:00
category: "Kubernetes"
tags: ["Kubernetes", "Security", "ServiceAccount", "Storage", "OIDC", "Cloud Native"]
keywords: ["Kubernetes", "projected volume", "serviceAccountToken", "TokenRequest API", "BoundServiceAccountTokenVolume", "KEP-1205", "expirationSeconds", "audience", "subPath", "kube-api-access", "OIDC Discovery", "IRSA", "Workload Identity", "clusterTrustBundle", "podCertificate", "0600", "LegacyServiceAccountTokenTracking", "kube-root-ca.crt", "automountServiceAccountToken", "投射磁碟區", "服務帳戶權杖", "自動輪換", "HashiCorp Vault Kubernetes auth", "SPIFFE SPIRE mTLS"]
cardImage: "./cover.webp"
cardImageAlt: "Kubernetes projected volumes 與 serviceAccountToken 主題封面圖：涵蓋綁定式權杖與自動輪換機制"
readTime: "10 分鐘閱讀"
featured: false
author: "Alex.Hsiao"
---

# Kubernetes Projected Volumes 與 `serviceAccountToken`：綁定式自動輪換 Pod 身分全解析

過去多年來，Kubernetes 中的每個 Pod 都是透過存放在 `Secret` 物件裡的**靜態、永不過期 JWT（JSON Web Token）** 向 API Server 驗證身分。這就像**把一把永不過期的備用家門鑰匙抄在便利貼上到處發**——一旦這把權杖從除錯日誌、備份快照或被入侵的 Sidecar 外洩，任何人撿到都能開門，直到維運人員手動刪除該 Secret 或輪換整座叢集的簽署金鑰。

為了根除這個風險，Kubernetes 改以 **projected volumes（投射磁碟區）** 搭配綁定式的 **`serviceAccountToken`** 掛載。你可以把它想成升級為**現代化飯店房卡**：只發給單一房客、只開得了指定的門、一小時後自動失效，而且櫃檯會在過期前悄悄幫你換好新卡——容器完全不用重啟。

<p class="mfig-source-note"><strong>原文來源：</strong>官方概念文件：<a href="https://kubernetes.io/docs/concepts/storage/projected-volumes/#serviceaccounttoken" target="_blank" rel="noopener noreferrer">Projected Volumes | Kubernetes</a> · 設定指南：<a href="https://kubernetes.io/docs/tasks/configure-pod-container/configure-service-account/" target="_blank" rel="noopener noreferrer">Configure Service Accounts for Pods | Kubernetes</a> · 設計提案：<a href="https://github.com/kubernetes/enhancements/blob/master/keps/sig-auth/1205-bound-service-account-tokens/README.md" target="_blank" rel="noopener noreferrer">KEP-1205: Bound Service Account Tokens</a>。</p>

<figure class="mfig"><img src="/images/k8s-projected-volumes-serviceaccounttoken/kubernetes-logo.svg" alt="官方 CNCF Kubernetes 舵輪標誌" width="96" height="96" loading="lazy" /><figcaption><strong>Kubernetes Pod 身分架構。</strong> 本文所有欄位預設值、輪換規則與版本里程碑，皆依據官方 CNCF Kubernetes 文件與 KEP-1205（Kubernetes 增強提案）整理。</figcaption></figure>

> **15 秒白話懶人包：**
> - **Projected Volume（投射磁碟區）**＝把**身分證、房卡、辦公室地圖、門禁卡全部放進同一個輕薄卡夾／證件套**，不用再東一個、西一個抱著四個資料夾跑來跑去。
> - **綁定式 `serviceAccountToken`**＝只發給一位房客、只限特定門禁、會自動過期的**飯店房卡**（預設 1 小時），不再是抄在便利貼上的永久備用鑰匙。
> - **自動輪換**＝60 分鐘效期的房卡，櫃檯會在**第 48 分鐘**悄悄把新卡塞進你口袋，程式不用重啟——前提是你的程式要記得去口袋拿新卡！

---

## 1. 什麼是 Projected Volume？

**`projected` volume** 可以將多個既有的磁碟區來源，合併掛載至 Pod 內的**同一個目錄**中。用日常比喻來說，就是**把你的身分證、房卡、辦公室地圖和門禁證統一收進同一個輕薄證件套／皮夾**，而不是每次出門都得提著四個獨立資料夾。你不需要在 `/etc/` 與 `/var/run/` 之間分散宣告三四個不同的 `volumeMounts`，而是能把相關的設定檔、中繼資料、憑證與驗證權杖集中到單一路徑底下。所有投射來源都必須位於與 Pod **相同的 Namespace**（叢集層級的信任束例外）。

> **核心本質：**`projected` 並不是強迫大家把東西都丟進同一個垃圾桶，而是當**「後端不得不拆開存（權杖、憑證、設定與中繼資料各有不同來源與生命週期），前端卻非得當成同一個目錄讀，而且還會定期更新」**時，唯一不會踩雷的拼裝方案。

目前 Kubernetes 在 `spec.volumes[].projected.sources` 中支援**六種**來源類型：

| 來源類型 | 用途說明 | 成熟度狀態 |
| :--- | :--- | :--- |
| **`secret`** | 將 Secret 內的指定 key 投射到共用目錄中。 | Stable (GA — 正式版／General Availability) |
| **`downwardAPI`** | 將 Pod 或容器的中繼資料（如 `metadata.namespace` 或 labels）匯出為檔案。 | Stable (GA) |
| **`configMap`** | 將 ConfigMap 內的指定 key 投射到目錄中（如 `kube-root-ca.crt`）。 | Stable (GA) |
| **`serviceAccountToken`** | 注入透過 `TokenRequest` API 取得的短效期綁定 JWT。 | Stable (GA, v1.20 / v1.22) |
| **`clusterTrustBundle`** | 投射 X.509 信任束，供叢集工作負載進行 TLS（傳輸層安全性）／mTLS（雙向 TLS）驗證。 | Alpha v1.29 → **Stable v1.37** |
| **`podCertificate`** | 投射由叢集簽署器核發的 Pod 專屬 X.509 用戶端／伺服器憑證。 | Alpha v1.34 → **Stable v1.37** |

<figure class="mfig"><img src="/images/k8s-projected-volumes-serviceaccounttoken/fig01-projected-volume-anatomy.zh-hant.svg" alt="Kubernetes projected volume 結構圖：將 secret、downwardAPI、configMap、serviceAccountToken 與 clusterTrustBundle/podCertificate 合併投射至 /var/run/secrets/tokens/" width="960" height="500" loading="lazy" /><figcaption><strong>Projected volume 結構解剖。</strong> 多個來源——包含 <code>secret</code>、<code>downwardAPI</code>、<code>configMap</code>、<code>serviceAccountToken</code> 與 X.509 憑證來源——可合併掛載至 Pod 內的單一目錄（例如 <code>/var/run/secrets/tokens/</code>）。</figcaption></figure>

以下是一個結合 `secret`、`downwardAPI` 與 `configMap` 的精簡範例：

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: combined-projected-demo
spec:
  containers:
    - name: app
      image: busybox:1.36
      command: ["sleep", "3600"]
      volumeMounts:
        - name: all-in-one
          mountPath: /projected-volume
          readOnly: true
  volumes:
    - name: all-in-one
      projected:
        defaultMode: 0440
        sources:
          - secret:
              name: mysecret
              items:
                - key: username
                  path: my-group/my-username
          - downwardAPI:
              items:
                - path: labels
                  fieldRef:
                    fieldPath: metadata.labels
          - configMap:
              name: myconfigmap
              items:
                - key: config
                  path: my-group/my-config
                  mode: 0400
```

> **權限規則：** `defaultMode` **只能設定在 `projected` 層級**，無法在個別 source 上指定。若某個檔案需要更嚴格的權限，必須透過該項目的 `items[].mode` 個別覆寫。

---

## 2. 深入 `serviceAccountToken`：欄位、YAML 與 JWT 結構

如果 projected volume 是你的證件套，**`serviceAccountToken`** 就是裡面那張**現代化飯店房卡**。有別於舊版靜態 Secret 權杖（像抄在便利貼上、追不到主人又永不過期的備用家門鑰匙），這張卡只發給特定房客、限定特定門禁，而且時間到了會自動失效。

在 projected volume 中宣告 `serviceAccountToken` 來源時，主要由以下三個欄位控制權杖行為：

| 欄位 | 是否必填 | 預設值 | 行為與限制 |
| :--- | :--- | :--- | :--- |
| **`path`** | 必填 | — | 相對於掛載點（mount path）的檔案路徑（例如 `token`）。 |
| **`audience`** | 選填 | API Server 識別碼 | 設定 JWT 的 `aud` 聲明，指定預期接收者（省略時預設為第一個 `--api-audiences`／`--service-account-issuer` 值）。就像識別證上蓋著 **「僅限一樓健身房」** 或 **「僅限泳池」** 的章：如果有人想拿健身房卡去刷金庫大門，讀卡機會當場拒絕。接收端**必須**驗證自己的識別碼是否列於 `aud` 中。 |
| **`expirationSeconds`** | 選填 | `3600`（1 小時） | 期望的權杖有效秒數——也就是這張房卡能用多久。最小值為 **`600`**（10 分鐘），上限受 `kube-apiserver`（叢集 API 伺服器元件）的 `--service-account-max-token-expiration` 控管。 |

### 明確宣告的 `serviceAccountToken` 磁碟區

以下 Pod 範例明確申請一把受眾為 `api`、效期 1 小時的綁定權杖：

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: sa-token-test
spec:
  containers:
    - name: nginx
      image: nginx:1.27
      volumeMounts:
        - mountPath: /var/run/secrets/tokens
          name: vault-token
  serviceAccountName: build-robot
  volumes:
    - name: vault-token
      projected:
        sources:
          - serviceAccountToken:
              audience: api
              expirationSeconds: 3600
              path: token
```

### 自動注入的 `kube-api-access-<random-suffix>`

只要沒有停用 `automountServiceAccountToken`，API Server 的 `ServiceAccount` 准入控制器就會自動替 Pod 注入名為 `kube-api-access-<random-suffix>` 的 projected volume，並掛載至 `/var/run/secrets/kubernetes.io/serviceaccount`。它同時打包了**三個**來源：

```yaml
volumes:
  - name: kube-api-access-xxxxx
    projected:
      defaultMode: 420 # 八進位 0644
      sources:
        - serviceAccountToken:
            expirationSeconds: 3607
            path: token
        - configMap:
            items:
              - key: ca.crt
                path: ca.crt
            name: kube-root-ca.crt
        - downwardAPI:
            items:
              - fieldRef:
                  apiVersion: v1
                  fieldPath: metadata.namespace
                path: namespace
```

這正好提供叢集內用戶端程式庫所需的三個檔案：`token`、`ca.crt`（來自系統自動維護的 `kube-root-ca.crt` ConfigMap 的憑證授權單位 CA 公鑰憑證）以及 `namespace`。

### 解碼後的 JWT Payload 結構

與舊版 Secret 權杖不同，綁定式 `serviceAccountToken` 除了標準 RFC 7519 時間與受眾欄位外，還會在 `kubernetes.io` 命名空間內記錄完整的物件綁定資訊：

```json
{
  "aud": [
    "api"
  ],
  "exp": 1700003600,
  "iat": 1700000000,
  "iss": "https://kubernetes.default.svc.cluster.local",
  "jti": "c8f1a2b3-4d5e-6f7a-8b9c-0d1e2f3a4b5c",
  "kubernetes.io": {
    "namespace": "default",
    "node": {
      "name": "worker-node-01",
      "uid": "11111111-2222-3333-4444-555555555555"
    },
    "pod": {
      "name": "sa-token-test",
      "uid": "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee"
    },
    "serviceaccount": {
      "name": "build-robot",
      "uid": "99999999-8888-7777-6666-555555555555"
    },
    "warnafter": 1700003607
  },
  "nbf": 1700000000,
  "sub": "system:serviceaccount:default:build-robot"
}
```

正是 `kubernetes.io.pod.uid` 與 `kubernetes.io.node.uid` 等聲明（使用物件的 **UID**，即唯一識別碼）讓這把權杖具備**物件綁定（object-bound）**特性：你可以把它想成一張**跟「某一次特定住房紀錄」磁性綁定的房卡**。只要房客一退房——也就是對應的 Pod、ServiceAccount 或 Node 被刪除——門鎖（API Server）就會立刻拒絕這張卡。

> **JWT 聲明速查：** `aud`＝受眾（給誰用）· `iss`＝簽發者（誰簽的）· `sub`＝主體（代表誰）· `iat`＝簽發時間 · `nbf`＝生效時間 · `exp`＝過期時間 · `jti`＝權杖唯一 ID · `warnafter`＝超過此時間點仍未換新時，API Server 會記錄警告日誌。

---

## 3. Kubelet 如何自動輪換權杖（`TokenRequest` API）

在底層，kubelet（運作在每個工作節點上的 Kubernetes 代理程式）就像一位**安靜又準時的飯店櫃檯人員**，透過 `kube-apiserver` 的 **`TokenRequest` API**（`authentication.k8s.io/v1`）管理每個 `serviceAccountToken` 來源的完整生命週期：

1. **首次簽發：** 容器啟動前，kubelet 會為該 Pod 的 ServiceAccount 申請綁定 Pod 名稱與 UID 的權杖，並寫入 projected volume 目錄。
2. **主動輪換門檻：** 櫃檯會在舊卡失效前，**自動把一張剛印好的新房卡悄悄塞進你的口袋**——確切時機是當權杖**存活超過 TTL（存留時間，Time-to-Live）的 80%，或超過 24 小時**（以先到者為準）。
   - 若 `expirationSeconds: 3600`（60 分鐘），會在約 **第 48 分鐘**觸發輪換，留下 **12 分鐘的過渡重疊期**。
   - 若設定超長效期如 `864000`（10 天），由於會先撞到 24 小時上限，kubelet **依然每 24 小時輪換一次**。
3. **無須重啟的原子切換：** kubelet 寫入新檔案後，會以原子方式更新符號連結（symlink）——就像幫你換好卡卻不用你搬房間，你的容器**不會**重啟。
4. **應用程式必須定期重讀：** 這裡最容易讓人踩雷——**就算櫃檯把新卡塞進你口袋，如果你還是一直拿著「記在腦袋裡或貼在手背上的舊卡」去刷門，門鎖一樣會把你鎖在外面。** 由於磁碟上的權杖內容會更新，應用程式不能只在啟動時讀取一次就永久快取在記憶體中。Kubernetes 官方文件建議，多數場景下約**每 5 分鐘重新讀取一次**便已足夠。

<figure class="mfig"><img src="/images/k8s-projected-volumes-serviceaccounttoken/fig02-token-rotation-lifecycle.zh-hant.svg" alt="四步驟 kubelet TokenRequest 權杖輪換流程與 0m 至 72m 時間軸，標示 80% TTL（48m）觸發更新與 12m 緩衝重疊期" width="960" height="450" loading="lazy" /><figcaption><strong>自動權杖輪換生命週期。</strong> 以預設 <code>expirationSeconds: 3600</code> 為例，kubelet 會在約 48 分鐘（80% TTL）透過 <code>TokenRequest</code> 更新權杖，確保舊 JWT 在 60 分鐘過期前有 12 分鐘的平滑切換視窗。</figcaption></figure>

此外還有兩個正式環境不可忽略的安全細節：

- **沒有單一權杖撤銷 API：** Kubernetes 並未提供單獨注銷某一張綁定 JWT 的按鈕。就像跟特定住房紀錄綁定的房卡一樣，想讓它立刻失效，做法很直接：**幫房客辦理退房——刪除該 Pod**（或刪除其綁定的 ServiceAccount／Node）。
- **Linux `0600` 檔案權限規則：** 在 Linux 節點上，若**同一個 Pod 內的所有容器都使用相同的 `runAsUser`**，kubelet 會將投射權杖檔案的擁有者設為該 UID，並套用 **`0600`** 權限（僅擁有者可讀寫）。後續加入的臨時除錯容器（ephemeral container）也必須匹配該 `runAsUser` 才能讀取。Windows 上則使用預設 ACL（存取控制清單，Access Control List；授權 `BUILTIN\Administrators`、`NT AUTHORITY\SYSTEM` 與 `BUILTIN\Users`）。

---

## 4. 控制平面旗標與 OIDC 驗證

別棟大樓或外部雲端服務怎麼確認你手上的房卡不是偽造的？答案就在 `kube-apiserver` 的非對稱簽署金鑰與 **OIDC（OpenID Connect）** 簽發者設定：

| `kube-apiserver` 旗標 | 作用說明 |
| :--- | :--- |
| **`--service-account-issuer`** | 設定 `iss` 聲明與 OIDC Discovery URL。自 Kubernetes **v1.22** 起支援**多重值**，方便零中斷輪換 issuer URL（簽發新權杖時採用第一個值）。 |
| **`--service-account-key-file`** | 用於驗證 ServiceAccount 權杖的 PEM（純文字編碼金鑰／憑證格式）公鑰路徑，支援多檔案以利金鑰輪換。 |
| **`--service-account-signing-key-file`** | 用於簽發新 ServiceAccount 權杖的私鑰路徑。 |
| **`--api-audiences`** | API Server 本身接受的 `aud` 識別碼清單；未明確指定時預設採用第一個 `--service-account-issuer`。 |
| **`--service-account-max-token-expiration`** | 全叢集 `TokenRequest` API 允許的 `expirationSeconds` 硬性上限。 |

當外部系統（如 AWS STS〔安全權杖服務〕、GCP IAM〔身分與存取管理〕或 HashiCorp Vault）收到投射權杖時，會透過叢集公開的 **OIDC Discovery JWKS（JSON Web Key Set）** 端點驗證簽章，同時核對權杖中的 `aud` 聲明是否符合自己的預期受眾——藉此防止針對 A 服務簽發的權杖被拿去重放攻擊 B 服務。

---

## 5. 舊版 Secret Token vs. Projected `serviceAccountToken`

攤開來看，這就是**「抄在便利貼上的永久備用家門鑰匙」**與**「現代化飯店房卡」**的差別：

<figure class="mfig"><img src="/images/k8s-projected-volumes-serviceaccounttoken/fig03-legacy-vs-projected-security.zh-hant.svg" alt="舊版 Secret 權杖與新版 projected serviceAccountToken 的五大安全維度並排比較圖" width="960" height="476" loading="lazy" /><figcaption><strong>舊版 Secret 權杖與新版 <code>serviceAccountToken</code> 安全比較。</strong> 綁定式投射權杖在生命週期、受眾範圍、物件綁定、儲存媒介與輪換機制五個維度上全面縮小爆炸半徑。</figcaption></figure>

| 比較維度 | 舊版 `Secret` 權杖（`kubernetes.io/service-account-token`） | Projected `serviceAccountToken`（`TokenRequest` API） |
| :--- | :--- | :--- |
| **儲存位置** | 持久化寫入 **etcd**（Kubernetes 叢集資料庫）的 `Secret` 物件中。 | 僅存於節點的記憶體式 **tmpfs**，絕不寫入 etcd。 |
| **有效期限** | **永不過期**，除非手動刪除或輪換叢集金鑰。 | **具備明確效期**（預設 `3600s`、最小 `600s`，受叢集上限控管）。 |
| **輪換方式** | 只能手動更換。 | kubelet 於 **80% TTL 或 24 小時**自動輪換。 |
| **受眾（`aud`）** | 無（只要信任叢集金鑰的系統都能用）。 | **明確指定 `aud` 聲明**，僅限目標接收者驗證通過。 |
| **物件綁定** | 僅綁定 `ServiceAccount`。 | 同時綁定 **Pod、ServiceAccount 與 Node** 的 UID。 |
| **作廢方式** | 刪除 `Secret`（或輪換叢集簽署金鑰）。 | **刪除 Pod**（或 ServiceAccount／Node），並受短效期保護。 |
| **預設注入** | 掛載自動產生的 Secret。 | 透過 **`kube-api-access-<random-suffix>`** 自動注入。 |
| **自動建立 Secret** | **已在 Kubernetes v1.24 停止自動建立。** | 所有 Pod 的現行預設機制。 |
| **舊版清理機制** | `LegacyServiceAccountTokenTracking` 會標記未使用的 Secret，並**每 24 小時**清理（可設定）。 | Pod 結束即消失，不會在 etcd 殘留孤兒 Secret。 |

---

## 6. Kubernetes 版本演進時間軸

| 版本 | 重要里程碑 |
| :--- | :--- |
| **v1.20** | Projected `serviceAccountToken` 磁碟區正式達到 **GA**。 |
| **v1.21** | Service Account **OIDC issuer discovery** 達到 **GA**。 |
| **v1.22** | **`BoundServiceAccountTokenVolume`** 預設成為 **GA**；`--service-account-issuer` 開始支援多簽發者。 |
| **v1.24** | Kubernetes **停止自動建立**舊版 Secret 型 ServiceAccount 權杖。 |
| **v1.29** | 新增 `clusterTrustBundle` 投射來源（**Alpha**）。 |
| **v1.34** | 新增 `podCertificate` 投射來源（**Alpha**）。 |
| **v1.37** | **`clusterTrustBundle`** 與 **`podCertificate`** 雙雙升級為 **Stable (GA)**。 |

---

## 7. 真實生態系應用場景

實務上，Projected `serviceAccountToken` 讓現代雲原生服務不用再到處藏著永久萬能密碼。相反地，你的 Pod 可以直接拿著一張短效期、蓋好特定受眾印章的臨時通行證，向 AWS、GCP、Azure 或 Vault 換取存取權限：

| 生態系模式 | 如何使用 Projected `serviceAccountToken` |
| :--- | :--- |
| **AWS EKS IRSA** | EKS（Elastic Kubernetes Service）的 **IRSA**（IAM Roles for Service Accounts）掛載 `audience: sts.amazonaws.com` 的權杖，AWS SDK 呼叫 `AssumeRoleWithWebIdentity` 將 JWT 換成臨時 IAM 憑證。 |
| **GCP GKE Workload Identity** | GKE（Google Kubernetes Engine）透過 OIDC 聯邦驗證 Pod 身分，將短效期權杖換成 Google Cloud IAM 存取權杖，免除靜態 JSON 金鑰檔。 |
| **Azure Workload Identity** | 使用聯邦身分認證，將投射的 OIDC 權杖換取 Microsoft Entra ID 存取權杖。 |
| **HashiCorp Vault K8s Auth** | 獨立掛載 `audience: vault`（常見設為 `expirationSeconds: 7200`）的權杖，讓 Vault 驗證簽章與受眾後核發動態機密。 |
| **SPIFFE / SPIRE 與 mTLS** | 結合 **`clusterTrustBundle`** 與 **`podCertificate`**（v1.37 Stable），透過 SPIFFE（工作負載身分標準）與其執行環境 SPIRE 直接提供短效期 X.509 **SVID**（SPIFFE 可驗證身分文件）與信任根以建立雙向 TLS。 |
| **雙權杖最小權限架構** | 在 Pod 上設定 `automountServiceAccountToken: false` 停用預設 API Server 權杖，僅明確掛載一把受眾收斂的投射權杖給單一下游服務使用。 |

---

## 8. 實務踩雷指南：4 個最常見的故障模式

1. **使用 `subPath` 掛載會靜默中斷自動輪換。**
   這就像**入住時把房卡拿去影印護貝起來**——你不再打開卡夾去看櫃檯放進去的新卡了。Kubernetes 官方文件明確警告：*「使用 projected volume 來源作為 `subPath` 掛載的容器，將不會收到這些來源的更新。」* 務必掛載**整個目錄**（例如 `/var/run/secrets/tokens`），切勿透過 `subPath: token` 只掛載單一檔案。
2. **啟動時只讀一次權杖，60 分鐘後爆發 `401 Unauthorized`。**
   剛部署完一切正常，一小時後卻開始大量報錯。若你的 HTTP 用戶端或 SDK 在啟動時讀完檔案就把字串快取在記憶體中（就像把舊卡貼在手背上、再也不摸口袋裡的新卡），舊 JWT 過期後就會持續失敗。請改用會自動重讀磁碟的官方用戶端，或加上簡單的定期重新載入（通常約每 5 分鐘一次即可）。
3. **`audience` 不一致，或驗證端根本沒檢查 `aud`。**
   拿蓋著 **「僅限健身房」**（`audience: api`）的卡去刷需要 **「僅限金庫」**（`audience: vault`）的門，理所當然會被擋下；但更危險的是自製中介軟體只驗簽章與 `exp` 卻**漏驗 `aud`**——就像門衛只看證件是不是這棟大樓發的，卻不管上面寫的是健身房還是金庫，導致同叢集內任何服務的權杖都能長驅直入。
4. **混用不同的 `runAsUser` 破壞 `0600` 檔案權限。**
   在 Linux 上，只有當**所有容器使用相同的 `runAsUser`** 時，kubelet 才會把這個卡夾裡的權杖檔案權限嚴格鎖成 `0600`。若把 root init container 與非 root 應用容器混放，或事後掛入 UID 不同的臨時除錯容器，要嘛權限被迫放寬，要嘛直接出現 `permission denied`。

---

## 總結

Projected volumes 將 Pod 憑證從「靜態、全叢集通用」轉變為「短效期、最小權限、自動輪換」的現代化身分。無論是遷移舊版工作負載，還是串接 AWS IRSA、GCP/Azure Workload Identity 或 Vault，只要在實作時守住三個原則——**掛載完整目錄（禁用 `subPath`）、明確收斂 `audience`、並確認程式會定期重讀權杖檔案**——就能避開絕大多數正式環境的身分故障。

---

<p class="mfig-source-note"><strong>已驗證原始來源：</strong><a href="https://kubernetes.io/docs/concepts/storage/projected-volumes/" target="_blank" rel="noopener noreferrer">Projected Volumes | Kubernetes</a> · <a href="https://kubernetes.io/docs/tasks/configure-pod-container/configure-service-account/" target="_blank" rel="noopener noreferrer">Configure Service Accounts for Pods | Kubernetes</a> · <a href="https://kubernetes.io/docs/reference/access-authn-authz/service-accounts-admin/" target="_blank" rel="noopener noreferrer">Managing Service Accounts | Kubernetes</a> · <a href="https://kubernetes.io/docs/reference/kubernetes-api/authentication-resources/token-request-v1/" target="_blank" rel="noopener noreferrer">TokenRequest | Kubernetes</a> · <a href="https://kubernetes.io/docs/concepts/security/service-accounts/" target="_blank" rel="noopener noreferrer">Service Accounts | Kubernetes</a> · <a href="https://github.com/kubernetes/enhancements/blob/master/keps/sig-auth/1205-bound-service-account-tokens/README.md" target="_blank" rel="noopener noreferrer">KEP-1205: Bound Service Account Tokens</a>。</p>
