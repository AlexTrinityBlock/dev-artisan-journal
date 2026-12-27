---
title: "認識 Kubernetes 中的憑證與私鑰：從三大 CA 信任鏈到 kubeadm 完整對照表"
description: "依據官方文件與 kubeadm certlist.go 逐項核對的 Kubernetes PKI 完整指南：三大隔離 CA 信任域、mTLS 連線方向圖、17 項憑證與金鑰完整對照表（含 super-admin.conf）、效期續期流程、v1beta4 ML-DSA 與 ServiceAccount JWT 簽章金鑰。"
pubDate: 2026-12-27T15:35:00+01:00
category: "Security"
tags: ["Kubernetes", "PKI", "TLS", "kubeadm", "mTLS", "Security"]
keywords: ["Kubernetes PKI", "Kubernetes 憑證", "私鑰管理", "kubeadm certs", "ca.crt", "ca.key", "apiserver.crt", "apiserver-kubelet-client", "apiserver-etcd-client", "etcd peer cert", "etcd server cert", "etcd ca.crt", "etcd healthcheck-client", "front-proxy-ca", "front-proxy-client", "super-admin.conf", "admin.conf", "controller-manager.conf", "scheduler.conf", "kubelet.conf", "kubelet-client-current.pem", "kubelet.crt", "ServiceAccount JWT", "sa.key", "sa.pub", "mTLS", "雙向驗證", "serverAuth", "clientAuth", "serverTLSBootstrap", "RotateKubeletServerCertificate", "kubeadm certs renew all", "kubeadm certs check-expiration", "External CA", "v1beta4", "ML-DSA", "後量子密碼學", "聚合層", "RBAC", "X.509", "憑證續期"]
cardImage: "./cover.webp"
cardImageAlt: "Kubernetes PKI 憑證與私鑰主題封面，呈現三大隔離 CA 信任域與 kubeadm 安全架構"
readTime: "閱讀時間 12 分鐘"
featured: false
author: "Alex.Hsiao"
---

# 認識 Kubernetes 中的憑證與私鑰：從三大 CA 信任鏈到 kubeadm 完整對照表

第一次在 `kubeadm`（官方 Kubernetes 叢集初始化 CLI 命令列工具）控制平面節點執行 `ls -l /etc/kubernetes/pki/` 時，看到十多個 `.crt`、`.key` 與 `.conf` 檔案散落在 `/etc/kubernetes/pki/`、`etcd/`、`/etc/kubernetes/*.conf` 以及 `/var/lib/kubelet/pki/`，感到眼花撩亂再正常不過。其實只要抓住兩個核心軸線——**它是由哪一座 CA（Certificate Authority，憑證授權單位）信任域簽發的**，以及 **TLS（Transport Layer Security，傳輸層安全性協定）交握的連線方向由誰發起**——整套 PKI（Public Key Infrastructure，公開金鑰基礎設施）結構就能立刻豁然開朗。

<p class="mfig-source-note"><strong>原始官方來源：</strong> <a href="https://kubernetes.io/docs/setup/best-practices/certificates/" target="_blank" rel="noopener noreferrer">PKI certificates and requirements | Kubernetes</a> · <a href="https://kubernetes.io/docs/tasks/administer-cluster/kubeadm/kubeadm-certs/" target="_blank" rel="noopener noreferrer">Certificate Management with kubeadm | Kubernetes</a> · <a href="https://kubernetes.io/docs/reference/setup-tools/kubeadm/kubeadm-certs/" target="_blank" rel="noopener noreferrer">kubeadm certs | Kubernetes</a> · <a href="https://kubernetes.io/docs/reference/access-authn-authz/kubelet-tls-bootstrapping/" target="_blank" rel="noopener noreferrer">TLS bootstrapping | Kubernetes</a> · <a href="https://kubernetes.io/docs/tasks/tls/certificate-rotation/" target="_blank" rel="noopener noreferrer">Configure Certificate Rotation for the Kubelet | Kubernetes</a> · <a href="https://kubernetes.io/docs/tasks/extend-kubernetes/configure-aggregation-layer/" target="_blank" rel="noopener noreferrer">Configure the Aggregation Layer | Kubernetes</a> · <a href="https://kubernetes.io/docs/concepts/security/service-accounts/" target="_blank" rel="noopener noreferrer">Service Accounts | Kubernetes</a> · <a href="https://kubernetes.io/docs/reference/config-api/kubeadm-config.v1beta4/" target="_blank" rel="noopener noreferrer">kubeadm Configuration (v1beta4) | Kubernetes</a> · <a href="https://kubernetes.io/docs/concepts/cluster-administration/certificates/" target="_blank" rel="noopener noreferrer">Certificates | Kubernetes</a> · <a href="https://kubernetes.io/docs/reference/access-authn-authz/authentication/" target="_blank" rel="noopener noreferrer">Authenticating | Kubernetes</a> · <a href="https://kubernetes.io/docs/reference/setup-tools/kubeadm/kubeadm-init/" target="_blank" rel="noopener noreferrer">kubeadm init | Kubernetes</a> · <a href="https://kubernetes.io/blog/2023/12/13/kubernetes-v1-29-release/" target="_blank" rel="noopener noreferrer">Kubernetes v1.29: Mandala | Kubernetes</a> · <a href="https://etcd.io/docs/v3.5/op-guide/security/" target="_blank" rel="noopener noreferrer">Transport security model | etcd</a> · <a href="https://raw.githubusercontent.com/kubernetes/kubernetes/master/cmd/kubeadm/app/phases/certs/certlist.go" target="_blank" rel="noopener noreferrer">kubeadm certlist.go (kubernetes/kubernetes)</a>。</p>

<figure class="mfig"><div style="background:#0e1116;border-radius:6px;padding:18px 24px;display:flex;align-items:center;justify-content:center;gap:28px;flex-wrap:wrap;"><img src="/images/kubernetes-pki/official-kubernetes-logo.svg" alt="Kubernetes 官方標誌" width="56" height="56" loading="lazy" /><img src="/images/kubernetes-pki/official-cncf-logo.svg" alt="CNCF 畢業專案官方徽章" width="210" height="42" loading="lazy" /></div><figcaption><strong>Kubernetes（CNCF 畢業專案）。</strong> 官方標誌取自雲端原生運算基金會（Cloud Native Computing Foundation，CNCF Artwork，<code>cncf/artwork</code>）——「畢業專案（Graduated Project）」代表該基金會最高的成熟度等級。在標準 <code>kubeadm</code> 叢集中，控制平面與節點間的每一段通訊都由 X.509（標準數位憑證格式）憑證與非對稱公私鑰保護。</figcaption></figure>

> **快速心法總覽：**
> - **`.crt`（憑證）vs `.key`（私鑰）：** 把 `.crt` 想成你大方出示在門口的**蓋章證件**，把 `.key` 想成鎖在口袋裡、絕不交給別人的**專屬蠟封私章**——有私章才能證明證件真是你的。
> - **三大隔離 CA 信任域：** Cluster CA（`ca.crt`）、`etcd`（儲存叢集狀態的分散式鍵值資料庫）CA（`etcd/ca.crt`）與 Front-Proxy CA（`front-proxy-ca.crt`），就像政府的**主官大印**，在 `kubeadm` 中預設效期皆為 **10 年**。
> - **一組獨立金鑰對（非憑證）：** `sa.pub` / `sa.key` 像是發放與驗證**臨時訪客手環**（`ServiceAccount`，簡稱 `SA`——Pod 的身分帳號——所用的 JWT，即 JSON Web Token）的**蓋章機與掃描器**，本身**沒有到期日**。
> - **預設葉憑證效期：** 就像每年換發一次的**年度員工證**，由 `kubeadm` 管理的伺服器／用戶端憑證與 kubeconfig（內含叢集位址、CA 與用戶端憑證的 YAML 設定檔）身分預設皆為 **1 年（365 天）**。

---

## 1. 全景視角：叢集元件與「處處 TLS」的零信任設計

Kubernetes 採用零信任控制平面設計：**每個元件都透過 TLS 驗證呼叫方身分**，而不是只靠內網位置判斷是否可信。`kube-apiserver`（Kubernetes 中央 API——應用程式介面——伺服器）、`etcd`、`kube-controller-manager`、`kube-scheduler` 與 `kubelet` 之間沒有共用的靜態密碼，而是各自出示 X.509 憑證——就像一張員工識別證，上面的 **Subject `CN`（Common Name）** 是你的名字（Kubernetes 使用者），**`O`（Organization）** 是你的部門（Kubernetes 群組），直接對應 RBAC（Role-Based Access Control，基於角色的存取控制）權限。

<figure class="mfig"><img src="/images/kubernetes-pki/official-k8s-components.avif" alt="Kubernetes 官方叢集元件架構圖，展示控制平面與工作節點互動關係" width="1200" height="576" loading="lazy" /><figcaption><strong>Kubernetes 官方元件架構圖。</strong> 控制平面元件（<code>kube-apiserver</code>、<code>etcd</code>、<code>kube-controller-manager</code>、<code>kube-scheduler</code>）與節點代理（<code>kubelet</code>、<code>kube-proxy</code>）及延伸 API 伺服器之間的溝通。資料來源：<a href="https://kubernetes.io/docs/concepts/overview/components/" target="_blank" rel="noopener noreferrer">kubernetes.io</a>。</figcaption></figure>

換句話說，外洩 `/etc/kubernetes/pki/` 底下的 `.key` 檔案，就像把專屬私章弄丟一樣，別人就能冒充該元件：

- **伺服器憑證（`serverAuth`）** 就像**銀行或診所在櫃檯亮出營業執照**：證明「是誰在監聽該連接埠」（`:6443` 的 `kube-apiserver`、`:2379`/`:2380` 的 `etcd`、`:10250` 的 `kubelet`），並把通話內容加密。
- **用戶端憑證（`clientAuth`）** 就像**進門時刷員工證**：以加密簽章證明「是誰在發起呼叫」，直接綁定 Kubernetes 使用者（`CN`）與群組（`O`）。
- **雙向 TLS（mTLS）** 就像**嚴格的後台管制門，雙方必須先互看證件才准開口交談**，在同一次交握中同時完成雙向驗證。

---

## 2. 三大隔離 CA 信任域

`kubeadm` 刻意不將所有元件都交給同一座根 CA 簽發，而是拆分為**三座彼此隔離的 CA（憑證授權單位）**——就像**三個各自獨立的公部門發證機關**（市政大廳、央行金庫與合作窗口／通關附屬處）。就算某個部門的證件不小心外流，也絕對拿不到隔壁金庫的通行權。此外還有一組獨立於 X.509 之外的金鑰對，專門處理 ServiceAccount Token。

<figure class="mfig"><img src="/images/kubernetes-pki/fig01-three-ca-trust-domains.svg" alt="kubeadm 三大隔離 CA 信任域示意圖：Cluster CA、etcd CA、Front-Proxy CA 以及獨立的 ServiceAccount 金鑰對" width="960" height="520" loading="lazy" /><figcaption><strong><code>kubeadm</code> 三大隔離 CA 信任域。</strong> Cluster CA、etcd CA 與 Front-Proxy CA 各自簽署不同用途的葉憑證；<code>sa.key</code> / <code>sa.pub</code> 則完全獨立於 X.509 體系之外，專責 ServiceAccount JWT 簽章與驗證。</figcaption></figure>

1. **Cluster CA（`/etc/kubernetes/pki/ca.{crt,key}`）** — 在 `kubeadm` 中預設 `CN = kubernetes`。
   *市政大廳：*Kubernetes API 的核心信任根，負責簽發 `kube-apiserver` 伺服器憑證、API 伺服器連往 `kubelet` 的用戶端憑證、控制平面 kubeconfig（`controller-manager.conf`、`scheduler.conf`）、管理員 kubeconfig（`admin.conf`、`super-admin.conf`），以及透過 CSR（Certificate Signing Request，憑證簽署請求）API 簽發各節點 `kubelet` 的用戶端憑證。
2. **etcd CA（`/etc/kubernetes/pki/etcd/ca.{crt,key}`）** — 在 `kubeadm` 中預設 `CN = etcd-ca`。
   *央行金庫：*專屬於底層鍵值儲存資料庫。唯有持有 `etcd/ca.crt` 簽發憑證的用戶端才能直接存取 `etcd`——包含 `kube-apiserver`（`apiserver-etcd-client.crt`）、存活探針（liveness probe，確認服務是否存活的自動化健康檢查，`etcd/healthcheck-client.crt`），以及彼此同步資料的 `etcd` 節點（`etcd/peer.crt`）。
3. **Front-Proxy CA（`/etc/kubernetes/pki/front-proxy-ca.{crt,key}`）** — 在 `kubeadm` 中預設 `CN = front-proxy-ca`。
   *通關附屬處／合作窗口：*專用於[聚合層（Aggregation Layer）](https://kubernetes.io/docs/tasks/extend-kubernetes/configure-aggregation-layer/)（將延伸 API 伺服器掛載進 `kube-apiserver` 的機制）。部署延伸 API 伺服器（例如叢集資源指標蒐集器 `metrics-server`）時，`kube-apiserver` 會以 `front-proxy-client.crt` 代理轉發請求；延伸 API 伺服器必須先確認該憑證由 `front-proxy-ca.crt` 簽發，才會採信 `X-Remote-User` 與 `X-Remote-Group` 標頭。
4. **獨立 ServiceAccount 金鑰對（`/etc/kubernetes/pki/sa.{pub,key}`）**。
   它既不是 CA 也不是 X.509 護照，而是一組**蓋章機（`sa.key`）與門口掃描器（`sa.pub`）**。`kube-controller-manager` 用 `sa.key` 幫 ServiceAccount JWT 蓋章，`kube-apiserver` 則用 `sa.pub` 驗證 Pod 呼叫 API 時出示的臨時手環。

> **外部 etcd 提醒：** 若叢集採用**外部 etcd（External etcd）** 架構，`kubeadm` **不會**在控制平面本機產生 `etcd/ca`、`etcd/server`、`etcd/peer` 或 `etcd/healthcheck-client`，必須改由你提供對應的 CA 與用戶端憑證讓 `kube-apiserver` 連線。

---

## 3. Server、Client 與 mTLS 連線方向圖

理解 Kubernetes PKI 最快的方式，是畫出從**發起端（Client 憑證）** 指向 **監聽端（Server 憑證）** 的箭頭。下圖標示每一段連線需要驗證的方向，以及哪些端點啟用了雙向 **mTLS**。

<figure class="mfig"><img src="/images/kubernetes-pki/fig02-tls-direction-map.svg" alt="TLS 連線方向圖：展示 kubectl、kube-apiserver、etcd、kubelet 與聚合 API 伺服器之間的 serverAuth、clientAuth 與 mTLS 關係" width="960" height="500" loading="lazy" /><figcaption><strong>TLS 交握方向對照圖。</strong> 單向箭頭代表用戶端主動連向伺服器端；雙向連線強調該端點強制要求 mTLS，同時檢查 <code>serverAuth</code> 與 <code>clientAuth</code>。</figcaption></figure>

- **`kubectl`／控制平面元件 → `kube-apiserver`（`:6443`）**：`kube-apiserver` 出示 `apiserver.crt`（`serverAuth`）；呼叫方出示內嵌於 `admin.conf`、`super-admin.conf`、`controller-manager.conf`、`scheduler.conf` 或 `kubelet.conf` 中的用戶端憑證（`clientAuth`）。
- **`kube-apiserver` → `etcd`（`:2379`）**：`etcd` 出示 `etcd/server.crt`（由 `etcd/ca.crt` 簽發，EKU——Extended Key Usage，擴充金鑰用途——同時包含 `serverAuth` 與 `clientAuth`）；`kube-apiserver` 出示同為 `etcd/ca.crt` 簽發的 `apiserver-etcd-client.crt`（`clientAuth`）。
- **`etcd` 節點 ↔ `etcd` 節點（`:2380`）**：好比兩間分倉互相派運鈔車調貨——每台車既寄件又收件，因此兩端都必須同時持有雙重證件。Raft（`etcd` 用來同步叢集狀態的共識演算法）節點間同步採用**完整 mTLS**，雙方皆出示同時具備 `serverAuth` 與 `clientAuth` 的 `etcd/peer.crt`。
- **`kube-apiserver` → `kubelet`（`:10250`）**：用於 `kubectl logs`、`kubectl exec` 與 port-forward。`kube-apiserver` 出示 `apiserver-kubelet-client.crt` 證明身分；`kubelet` 則出示 `kubelet.crt`（預設為本機自簽——就像新報到員工先用便利貼寫自己名字當臨時牌，直到人資啟用 `serverTLSBootstrap: true`，即透過 CSR 申請 CA 簽發伺服器憑證的 `kubelet` 設定，並核准後才換發正式識別證）。
- **`kube-apiserver` → 聚合層延伸 API 伺服器**：`kube-apiserver` 以 `front-proxy-client.crt`（由 `front-proxy-ca.crt` 簽發）作為受信任代理身分。

---

## 4. `kubeadm` 憑證與私鑰權威完整對照表（全部 17 項）

以下表格整理現代堆疊式 etcd（stacked etcd，`etcd` 與控制平面部署於同節點）`kubeadm` 叢集中**全部 17 項憑證、金鑰與 kubeconfig 身分**，皆已與 `kubernetes.io` 官方文件及 `cmd/kubeadm/app/phases/certs/certlist.go` 核對無誤。表中 `keyCertSign` 代表可簽發其他憑證，**TTL** 指 *Time To Live*（憑證有效期限）。

| # | 檔案／路徑 | 簽發 CA | Subject `CN` | `O`（群組） | EKU / 金鑰用途 | 預設效期（TTL） | 主要用途 |
| :- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `/etc/kubernetes/pki/ca.{crt,key}` | 自簽 | `kubernetes` | — | CA（`keyCertSign`） | **10 年** | 叢集根 CA；信任 API 伺服器與節點／使用者用戶端 |
| 2 | `/etc/kubernetes/pki/apiserver.{crt,key}` | `ca` | `kube-apiserver` | — | `serverAuth` | **1 年** | `kube-apiserver` 在 `:6443` 的 TLS 伺服器憑證 |
| 3 | `/etc/kubernetes/pki/apiserver-kubelet-client.{crt,key}` | `ca` | `kube-apiserver-kubelet-client` | `kubeadm:cluster-admins` *(見第 5 節第 6 點)* | `clientAuth` | **1 年** | `kube-apiserver` → `kubelet`（`logs`、`exec`、代理） |
| 4 | `/etc/kubernetes/pki/apiserver-etcd-client.{crt,key}` | `etcd/ca` | `kube-apiserver-etcd-client` | `system:masters` | `clientAuth` | **1 年** | `kube-apiserver` → `etcd` 用戶端身分 |
| 5 | `/etc/kubernetes/pki/etcd/ca.{crt,key}` | 自簽 | `etcd-ca` | — | CA（`keyCertSign`） | **10 年** | 隔離的 etcd 根 CA |
| 6 | `/etc/kubernetes/pki/etcd/server.{crt,key}` | `etcd/ca` | `<node-hostname>` | — | `serverAuth`、`clientAuth` | **1 年** | `etcd` `:2379` 監聽端（API 伺服器與 `etcdctl`） |
| 7 | `/etc/kubernetes/pki/etcd/peer.{crt,key}` | `etcd/ca` | `<node-hostname>` | — | `serverAuth`、`clientAuth` | **1 年** | `etcd` 節點間 `:2380` 雙向 mTLS 同步 |
| 8 | `/etc/kubernetes/pki/etcd/healthcheck-client.{crt,key}` | `etcd/ca` | `kube-etcd-healthcheck-client` | `system:masters` | `clientAuth` | **1 年** | 存活探針檢查 `etcd` 健康狀態 |
| 9 | `/etc/kubernetes/pki/front-proxy-ca.{crt,key}` | 自簽 | `front-proxy-ca` | — | CA（`keyCertSign`） | **10 年** | 聚合層代理 CA |
| 10 | `/etc/kubernetes/pki/front-proxy-client.{crt,key}` | `front-proxy-ca` | `front-proxy-client` | — | `clientAuth` | **1 年** | `kube-apiserver` 代理呼叫延伸 API 伺服器之身分 |
| 11 | `/etc/kubernetes/pki/sa.{pub,key}` | 不適用（裸金鑰對） | 不適用 | 不適用 | JWT 簽章／驗證 | **無到期日** | ServiceAccount Token 簽發（`sa.key`）與驗證（`sa.pub`） |
| 12 | `/etc/kubernetes/admin.conf` | `ca` | `kubernetes-admin` | `kubeadm:cluster-admins` | `clientAuth` | **1 年** | 受 RBAC 控管的管理員 kubeconfig（所有控制平面節點） |
| 13 | `/etc/kubernetes/super-admin.conf` | `ca` | `kubernetes-super-admin` | `system:masters` | `clientAuth` | **1 年** | 緊急救援 kubeconfig（v1.29+，繞過 RBAC，僅 `init` 節點產生） |
| 14 | `/etc/kubernetes/controller-manager.conf` | `ca` | `system:kube-controller-manager` | — | `clientAuth` | **1 年** | `kube-controller-manager` → `kube-apiserver` |
| 15 | `/etc/kubernetes/scheduler.conf` | `ca` | `system:kube-scheduler` | — | `clientAuth` | **1 年** | `kube-scheduler` → `kube-apiserver` |
| 16 | `/etc/kubernetes/kubelet.conf` → `/var/lib/kubelet/pki/kubelet-client-current.pem` | `ca`（經 CSR） | `system:node:<nodeName>` | `system:nodes` | `clientAuth` | **1 年**（自動） | `kubelet` → `kube-apiserver` 用戶端身分（symlink 軟連結，自動輪替） |
| 17 | `/var/lib/kubelet/pki/kubelet.{crt,key}` | 自簽 *(預設)* | `<nodeName>@...` | — | `serverAuth` | **1 年** | `kubelet` `:10250` HTTPS 伺服器憑證 *(啟用 `serverTLSBootstrap: true` 才改由 CA 簽發)* |

---

## 5. 對照官方文件修正的 10 個常見誤解與細節

網路上流傳的舊版筆記與架構圖，常忽略新版 Kubernetes 與 `kubeadm` 的實作細節（甚至在 CKA／CKS 等 Kubernetes 管理與資安認證考試中也常失分）。以下是逐項核對 `kubernetes.io`、`etcd.io` 與 `certlist.go` 後確認的 **10 項修正與補充**：

1. **實際共有 4 組 Server／Peer 憑證，而非 3 組：** 舊圖常殘留「Server 憑證（圖中那 3 組）」的錯誤標示；實際包含 `apiserver.crt`、`etcd/server.crt`、`etcd/peer.crt` 與 `kubelet.crt` 共 **4 組**。
2. **`etcd/peer.crt` 同時具備 `serverAuth` 與 `clientAuth`：** 就像分倉之間互派運鈔車，每個 `etcd` 成員在 `:2380` 上既收件又發件，屬於雙向 mTLS。
3. **`etcd/server.crt` 同樣同時具備 `serverAuth` 與 `clientAuth`：** 官方 `certlist.go` 為它設定了雙用途，且 `:2379` 除了服務 `kube-apiserver` 外，也接受 `etcdctl`（`etcd` 的 CLI 命令列工具）等管理用戶端連線。
4. **補齊 `super-admin.conf`（Kubernetes v1.29 新增）：** 自 [Kubernetes v1.29](https://kubernetes.io/blog/2023/12/13/kubernetes-v1-29-release/) 起，`admin.conf` 是**平常使用且留有稽核紀錄的辦公室總鑰匙**（`O = kubeadm:cluster-admins`，受 RBAC 控管，所有控制平面節點皆會產生），而 **`super-admin.conf`** 則是**鎖在保險箱裡的緊急破窗消防斧鑰匙**（`O = system:masters`，直接繞過 RBAC，**僅會在 `kubeadm init` 初始節點產生**）。
5. **`kubelet.crt`／`kubelet.key`（`:10250`）預設為本機自簽：** 就像新員工先拿便利貼寫名字別在胸前，這正是安裝 `metrics-server` 時常需要加上 `--kubelet-insecure-tls` 的原因；若要讓「人資」核發正式公司識別證，需啟用 `serverTLSBootstrap: true` 與 `RotateKubeletServerCertificate`（啟用伺服器憑證自動輪替的功能閘門）並核准對應 CSR。
6. **`apiserver-kubelet-client.crt` 的 `O` 欄位差異：** 手動架設文件常寫 `system:masters`，而 `kubeadm` 遵循最小權限原則，改用綁定 `cluster-admin` ClusterRole（叢集層級 RBAC 角色）的 `kubeadm:cluster-admins`。
7. **`kubelet-client-current.pem` 軟連結與檢查遺漏：** 現代 `kubeadm` 叢集的 `kubelet.conf` 會指向這個自動換證的識別證套（軟連結），由 `kubelet`（`rotateCertificates: true`）自動輪替；**v1.17 以前**建立的叢集曾將憑證內嵌於 `kubelet.conf`。此外，**`kubeadm certs check-expiration` 會刻意略過 `kubelet.conf`**。
8. **`sa.key`／`sa.pub` 並非 X.509 憑證：** 它是單純的蓋章機與掃描器金鑰對，不是會過期的護照——沒有 CA 簽章也沒有到期日。預設為 **RSA-2048**；在 `kubeadm.k8s.io/v1beta4` 下，支援的 `encryptionAlgorithm` 包含 `RSA-2048`/`3072`/`4096`（Rivest–Shamir–Adleman 傳統非對稱簽章演算法）、`ECDSA-P256`/`P384`（橢圓曲線數位簽章演算法），以及後量子演算法 **`ML-DSA-44`/`65`/`87`**（Module-Lattice-Based Digital Signature Algorithm，即 FIPS 204 標準）。
9. **CA 的 `CN` 命名差異：** 手動建置文件常見 `kubernetes-ca` 與 `kubernetes-front-proxy-ca`，但 `kubeadm` 實際產生的是 `CN = kubernetes`、`CN = front-proxy-ca` 與 `CN = etcd-ca`。
10. **外部 etcd 注意事項：** 採用外部 etcd 時，`kubeadm` 不會在本機產生 `etcd/server`、`etcd/peer` 或 `etcd/healthcheck-client`。

---

## 6. 憑證效期、到期檢查與安全續期

由於根 CA 就像政府的**主官大印（10 年）**，而葉憑證就像**年度員工證（1 年）**，日常維運絕大多數時候只需安全換發員工證，不必更換主官大印。

<figure class="mfig"><img src="/images/kubernetes-pki/fig03-cert-lifecycle-kubeadm.svg" alt="kubeadm 預設憑證效期與輪替機制時間軸：比較 10 年 CA、1 年葉憑證、kubelet 自動輪替與無期限 ServiceAccount 金鑰" width="960" height="420" loading="lazy" /><figcaption><strong><code>kubeadm</code> 預設效期與輪替機制。</strong> 定期執行 <code>kubeadm certs check-expiration</code> 掌握控制平面憑證狀態，同時留意 <code>kubelet-client-current.pem</code> 屬自動輪替且 <code>sa.key</code> 沒有固定到期日。</figcaption></figure>

### 檢查到期時間

在每台控制平面節點上執行：

```bash
sudo kubeadm certs check-expiration
```

別忘了此指令刻意不含 `kubelet.conf`，因此建議額外以 `openssl` 確認 `kubelet` 用戶端憑證效期：

```bash
sudo openssl x509 -in /var/lib/kubelet/pki/kubelet-client-current.pem -noout -dates -subject
```

### 手動續期控制平面憑證

`kubeadm upgrade apply` 會自動續期控制平面憑證；若需在到期前手動續期：

```bash
sudo kubeadm certs renew all
```

> **關鍵提醒：** 更新磁碟上的憑證檔案並**不會**自動讓執行中的控制平面靜態 Pod（Static Pod，直接由 `kubelet` 依據 `/etc/kubernetes/manifests/` 內 YAML 清單管理的 Pod）重新載入——就像你在人資櫃檯領了新識別證，胸前掛著的那張舊證件不會自動變身，必須**先走出去再重新刷卡進門**。執行 `kubeadm certs renew all` 後，請務必重新啟動 `kube-apiserver`、`kube-controller-manager`、`kube-scheduler` 與 `etcd`（例如暫時移出 `/etc/kubernetes/manifests/` 再移回，或透過容器執行時期 CLI 工具 `crictl` 停止容器讓 `kubelet` 重建）。

### External CA 模式與 `v1beta4` 自訂選項

- **External CA 模式：** 若組織已有既有內部根 CA，可在不將 `ca.key` 放到控制平面節點的前提下部署 `kubeadm`。此時 `kubeadm` 無法自行簽發續期，需改由外部 PKI 流程定期簽發葉憑證。
- **`kubeadm.k8s.io/v1beta4` 擴充設定：** 除了可調整 `certificateValidityPeriod` 與 `caCertificateValidityPeriod` 外，`v1beta4` 也支援透過 `encryptionAlgorithm` 指定 `RSA-2048/3072/4096`、`ECDSA-P256/P384` 或後量子 **`ML-DSA-44/65/87`**。

---

## 7. `ServiceAccount` 簽章金鑰（`sa.pub` 與 `sa.key`）

很多人會直覺把 `sa.pub` 和 `sa.key` 當作 `/etc/kubernetes/pki/` 裡另一組 TLS 憑證，但它們其實服務於完全不同的用途：**核發與檢查臨時訪客手環（JWT）**，而非 TLS 加密傳輸。

1. 當 Pod 需要 ServiceAccount Token（透過 `TokenRequest` API 投射）時，**`kube-apiserver`** 或 **`kube-controller-manager`** 會用**蓋章機（`sa.key`）** 簽發一份輕量 JWT。
2. 當 Pod 帶著該手環呼叫 `https://<apiserver>:6443` 時，**`kube-apiserver`** 會用對應的**門口掃描器（`sa.pub`）** 驗證簽章是否合法。
3. 由於 **`sa.pub` 外層沒有包 X.509 護照**，金鑰對本身**沒有到期日**；真正會過期的只有發放給 Pod 的短期手環（JWT）。
4. 若要安全輪替 `sa.key`，可在 `kube-apiserver` 上同時傳入多個 `--service-account-key-file` 讓舊 Token 仍可通過驗證，並以新的 `--service-account-signing-key-file` 簽發後續 Token。

---

## 結語

`/etc/kubernetes/pki/` 與 `/etc/kubernetes/*.conf` 中的每個檔案都各司其職：

- **三大隔離 CA 信任域**（`ca`、`etcd/ca`、`front-proxy-ca`）切割 API 伺服器、etcd 儲存層與延伸 API 伺服器的風險邊界。
- **一條連線方向原則**就能分清 `serverAuth` 與 `clientAuth`，同時記得 `etcd/peer.crt` 與 `etcd/server.crt` 皆為雙向用途。
- **一組非 X.509 金鑰對**（`sa.key`／`sa.pub`）專責 ServiceAccount JWT 簽章，沒有固定到期日。
- **兩個維運習慣**最能避免踩雷：知道 v1.29+ `init` 節點多了 `super-admin.conf`，以及執行 `kubeadm certs renew all` 後記得重啟靜態 Pod，並單獨檢查 `kubelet-client-current.pem`。

<p class="mfig-source-note"><strong>原始官方來源（權威參考清單）：</strong> <a href="https://kubernetes.io/docs/setup/best-practices/certificates/" target="_blank" rel="noopener noreferrer">PKI certificates and requirements | Kubernetes</a> · <a href="https://kubernetes.io/docs/tasks/administer-cluster/kubeadm/kubeadm-certs/" target="_blank" rel="noopener noreferrer">Certificate Management with kubeadm | Kubernetes</a> · <a href="https://kubernetes.io/docs/reference/setup-tools/kubeadm/kubeadm-certs/" target="_blank" rel="noopener noreferrer">kubeadm certs | Kubernetes</a> · <a href="https://kubernetes.io/docs/reference/access-authn-authz/kubelet-tls-bootstrapping/" target="_blank" rel="noopener noreferrer">TLS bootstrapping | Kubernetes</a> · <a href="https://kubernetes.io/docs/tasks/tls/certificate-rotation/" target="_blank" rel="noopener noreferrer">Configure Certificate Rotation for the Kubelet | Kubernetes</a> · <a href="https://kubernetes.io/docs/tasks/extend-kubernetes/configure-aggregation-layer/" target="_blank" rel="noopener noreferrer">Configure the Aggregation Layer | Kubernetes</a> · <a href="https://kubernetes.io/docs/concepts/security/service-accounts/" target="_blank" rel="noopener noreferrer">Service Accounts | Kubernetes</a> · <a href="https://kubernetes.io/docs/reference/config-api/kubeadm-config.v1beta4/" target="_blank" rel="noopener noreferrer">kubeadm Configuration (v1beta4) | Kubernetes</a> · <a href="https://kubernetes.io/docs/concepts/cluster-administration/certificates/" target="_blank" rel="noopener noreferrer">Certificates | Kubernetes</a> · <a href="https://kubernetes.io/docs/reference/access-authn-authz/authentication/" target="_blank" rel="noopener noreferrer">Authenticating | Kubernetes</a> · <a href="https://kubernetes.io/docs/reference/setup-tools/kubeadm/kubeadm-init/" target="_blank" rel="noopener noreferrer">kubeadm init | Kubernetes</a> · <a href="https://kubernetes.io/blog/2023/12/13/kubernetes-v1-29-release/" target="_blank" rel="noopener noreferrer">Kubernetes v1.29: Mandala | Kubernetes</a> · <a href="https://etcd.io/docs/v3.5/op-guide/security/" target="_blank" rel="noopener noreferrer">Transport security model | etcd</a> · <a href="https://raw.githubusercontent.com/kubernetes/kubernetes/master/cmd/kubeadm/app/phases/certs/certlist.go" target="_blank" rel="noopener noreferrer">kubeadm certlist.go (kubernetes/kubernetes)</a>。</p>
