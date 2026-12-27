---
title: "认识 Kubernetes 中的证书与私钥：从三大 CA 信任链到 kubeadm 完整对照表"
description: "依据官方文档与 kubeadm certlist.go 逐项核对的 Kubernetes PKI 完整指南：三大隔离 CA 信任域、mTLS 连接方向图、17 项证书与密钥完整对照表（含 super-admin.conf）、有效期续期流程、v1beta4 ML-DSA 与 ServiceAccount JWT 签名密钥。"
pubDate: 2026-12-27T15:35:00+01:00
category: "Security"
tags: ["Kubernetes", "PKI", "TLS", "kubeadm", "mTLS", "Security"]
keywords: ["Kubernetes PKI", "Kubernetes 证书", "私钥管理", "kubeadm certs", "ca.crt", "ca.key", "apiserver.crt", "apiserver-kubelet-client", "apiserver-etcd-client", "etcd peer cert", "etcd server cert", "etcd ca.crt", "etcd healthcheck-client", "front-proxy-ca", "front-proxy-client", "super-admin.conf", "admin.conf", "controller-manager.conf", "scheduler.conf", "kubelet.conf", "kubelet-client-current.pem", "kubelet.crt", "ServiceAccount JWT", "sa.key", "sa.pub", "mTLS", "双向认证", "serverAuth", "clientAuth", "serverTLSBootstrap", "RotateKubeletServerCertificate", "kubeadm certs renew all", "kubeadm certs check-expiration", "External CA", "v1beta4", "ML-DSA", "后量子密码学", "聚合层", "RBAC", "X.509", "证书续期"]
cardImage: "./cover.webp"
cardImageAlt: "Kubernetes PKI 证书与私钥主题封面，呈现三大隔离 CA 信任域与 kubeadm 安全架构"
readTime: "阅读时间 12 分钟"
featured: false
author: "Alex.Hsiao"
---

# 认识 Kubernetes 中的证书与私钥：从三大 CA 信任链到 kubeadm 完整对照表

第一次在 `kubeadm`（官方 Kubernetes 集群初始化 CLI 命令行工具）控制平面节点执行 `ls -l /etc/kubernetes/pki/` 时，看到十多个 `.crt`、`.key` 与 `.conf` 文件分散在 `/etc/kubernetes/pki/`、`etcd/`、`/etc/kubernetes/*.conf` 以及 `/var/lib/kubelet/pki/`，觉得眼花缭乱再正常不过。其实只要抓住两个核心轴线——**它是由哪一座 CA（Certificate Authority，证书颁发机构）信任域签发的**，以及 **TLS（Transport Layer Security，传输层安全协议）握手的连接方向由谁发起**——整套 PKI（Public Key Infrastructure，公钥基础设施）结构就能立刻豁然开朗。

<p class="mfig-source-note"><strong>原始官方来源：</strong> <a href="https://kubernetes.io/docs/setup/best-practices/certificates/" target="_blank" rel="noopener noreferrer">PKI certificates and requirements | Kubernetes</a> · <a href="https://kubernetes.io/docs/tasks/administer-cluster/kubeadm/kubeadm-certs/" target="_blank" rel="noopener noreferrer">Certificate Management with kubeadm | Kubernetes</a> · <a href="https://kubernetes.io/docs/reference/setup-tools/kubeadm/kubeadm-certs/" target="_blank" rel="noopener noreferrer">kubeadm certs | Kubernetes</a> · <a href="https://kubernetes.io/docs/reference/access-authn-authz/kubelet-tls-bootstrapping/" target="_blank" rel="noopener noreferrer">TLS bootstrapping | Kubernetes</a> · <a href="https://kubernetes.io/docs/tasks/tls/certificate-rotation/" target="_blank" rel="noopener noreferrer">Configure Certificate Rotation for the Kubelet | Kubernetes</a> · <a href="https://kubernetes.io/docs/tasks/extend-kubernetes/configure-aggregation-layer/" target="_blank" rel="noopener noreferrer">Configure the Aggregation Layer | Kubernetes</a> · <a href="https://kubernetes.io/docs/concepts/security/service-accounts/" target="_blank" rel="noopener noreferrer">Service Accounts | Kubernetes</a> · <a href="https://kubernetes.io/docs/reference/config-api/kubeadm-config.v1beta4/" target="_blank" rel="noopener noreferrer">kubeadm Configuration (v1beta4) | Kubernetes</a> · <a href="https://kubernetes.io/docs/concepts/cluster-administration/certificates/" target="_blank" rel="noopener noreferrer">Certificates | Kubernetes</a> · <a href="https://kubernetes.io/docs/reference/access-authn-authz/authentication/" target="_blank" rel="noopener noreferrer">Authenticating | Kubernetes</a> · <a href="https://kubernetes.io/docs/reference/setup-tools/kubeadm/kubeadm-init/" target="_blank" rel="noopener noreferrer">kubeadm init | Kubernetes</a> · <a href="https://kubernetes.io/blog/2023/12/13/kubernetes-v1-29-release/" target="_blank" rel="noopener noreferrer">Kubernetes v1.29: Mandala | Kubernetes</a> · <a href="https://etcd.io/docs/v3.5/op-guide/security/" target="_blank" rel="noopener noreferrer">Transport security model | etcd</a> · <a href="https://raw.githubusercontent.com/kubernetes/kubernetes/master/cmd/kubeadm/app/phases/certs/certlist.go" target="_blank" rel="noopener noreferrer">kubeadm certlist.go (kubernetes/kubernetes)</a>。</p>

<figure class="mfig"><div style="background:#0e1116;border-radius:6px;padding:18px 24px;display:flex;align-items:center;justify-content:center;gap:28px;flex-wrap:wrap;"><img src="/images/kubernetes-pki/official-kubernetes-logo.svg" alt="Kubernetes 官方标志" width="56" height="56" loading="lazy" /><img src="/images/kubernetes-pki/official-cncf-logo.svg" alt="CNCF 毕业项目官方徽章" width="210" height="42" loading="lazy" /></div><figcaption><strong>Kubernetes（CNCF 毕业项目）。</strong> 官方标志取自云原生计算基金会（Cloud Native Computing Foundation，CNCF Artwork，<code>cncf/artwork</code>）——“毕业项目（Graduated Project）”代表该基金会最高的成熟度等级。在标准 <code>kubeadm</code> 集群中，控制平面与节点间的每一段通信都由 X.509（标准数字证书格式）证书与非对称公私钥保护。</figcaption></figure>

> **快速心法总览：**
> - **`.crt`（证书）vs `.key`（私钥）：** 把 `.crt` 想成你大方出示在门口的**盖章证件**，把 `.key` 想成锁在口袋里、绝不交给别人的**专属蜡封印章**——有印章才能证明证件真是你的。
> - **三大隔离 CA 信任域：** Cluster CA（`ca.crt`）、`etcd`（存储集群状态的分布式键值数据库）CA（`etcd/ca.crt`）与 Front-Proxy CA（`front-proxy-ca.crt`），就像机构的**总公章**，在 `kubeadm` 中默认有效期均为 **10 年**。
> - **一组独立密钥对（非证书）：** `sa.pub` / `sa.key` 像是发放与校验**临时访客手环**（`ServiceAccount`，简称 `SA`——Pod 的身份账号——所用的 JWT，即 JSON Web Token）的**盖章机与扫码器**，本身**没有到期日**。
> - **默认叶证书有效期：** 就像每年换发一次的**年度工牌**，由 `kubeadm` 管理的服务器/客户端证书与 kubeconfig（内含集群地址、CA 与客户端凭据的 YAML 配置文件）身份默认均为 **1 年（365 天）**。

---

## 1. 全景视角：集群组件与“处处 TLS”的零信任设计

Kubernetes 采用零信任控制平面设计：**每个组件都通过 TLS 验证调用方身份**，而不是只靠内网位置判断是否可信。`kube-apiserver`（Kubernetes 中央 API——应用程序编程接口——服务器）、`etcd`、`kube-controller-manager`、`kube-scheduler` 与 `kubelet` 之间没有共享的静态密码，而是各自出示 X.509 证书——就像一张员工工牌，上面的 **Subject `CN`（Common Name）** 是你的名字（Kubernetes 用户），**`O`（Organization）** 是你的部门（Kubernetes 用户组），直接对应 RBAC（Role-Based Access Control，基于角色的访问控制）权限。

<figure class="mfig"><img src="/images/kubernetes-pki/official-k8s-components.avif" alt="Kubernetes 官方集群组件架构图，展示控制平面与工作节点交互关系" width="1200" height="576" loading="lazy" /><figcaption><strong>Kubernetes 官方组件架构图。</strong> 控制平面组件（<code>kube-apiserver</code>、<code>etcd</code>、<code>kube-controller-manager</code>、<code>kube-scheduler</code>）与节点代理（<code>kubelet</code>、<code>kube-proxy</code>）及扩展 API 服务器之间的通信。数据来源：<a href="https://kubernetes.io/docs/concepts/overview/components/" target="_blank" rel="noopener noreferrer">kubernetes.io</a>。</figcaption></figure>

换句话说，泄露 `/etc/kubernetes/pki/` 下的 `.key` 文件，就像把专属印章弄丢一样，别人就能冒充该组件：

- **服务器证书（`serverAuth`）** 就像**银行或诊所在前台亮出营业执照**：证明“是谁在监听该端口”（`:6443` 的 `kube-apiserver`、`:2379`/`:2380` 的 `etcd`、`:10250` 的 `kubelet`），并把通话内容加密。
- **客户端证书（`clientAuth`）** 就像**进门时刷工牌**：以加密签名证明“是谁在发起调用”，直接绑定 Kubernetes 用户（`CN`）与用户组（`O`）。
- **双向 TLS（mTLS）** 就像**严格的后台门禁，双方必须先互看证件才准开口交谈**，在同一次握手中同时完成双向认证。

---

## 2. 三大隔离 CA 信任域

`kubeadm` 刻意不将所有组件都交给同一座根 CA 签发，而是拆分为**三座彼此隔离的 CA（证书颁发机构）**——就像**三个各自独立的发证机关**（市政大厅、国家银行金库与合作窗口/通关附属处）。就算某个部门的证件不小心外泄，也绝对拿不到隔壁金库的通行权。此外还有一组独立于 X.509 之外的密钥对，专门处理 ServiceAccount Token。

<figure class="mfig"><img src="/images/kubernetes-pki/fig01-three-ca-trust-domains.svg" alt="kubeadm 三大隔离 CA 信任域示意图：Cluster CA、etcd CA、Front-Proxy CA 以及独立的 ServiceAccount 密钥对" width="960" height="520" loading="lazy" /><figcaption><strong><code>kubeadm</code> 三大隔离 CA 信任域。</strong> Cluster CA、etcd CA 与 Front-Proxy CA 各自签发不同用途的叶证书；<code>sa.key</code> / <code>sa.pub</code> 则完全独立于 X.509 体系之外，专责 ServiceAccount JWT 签名与校验。</figcaption></figure>

1. **Cluster CA（`/etc/kubernetes/pki/ca.{crt,key}`）** — 在 `kubeadm` 中默认 `CN = kubernetes`。
   *市政大厅：*Kubernetes API 的核心信任根，负责签发 `kube-apiserver` 服务器证书、API 服务器连往 `kubelet` 的客户端证书、控制平面 kubeconfig（`controller-manager.conf`、`scheduler.conf`）、管理员 kubeconfig（`admin.conf`、`super-admin.conf`），以及通过 CSR（Certificate Signing Request，证书签名请求）API 签发各节点 `kubelet` 的客户端证书。
2. **etcd CA（`/etc/kubernetes/pki/etcd/ca.{crt,key}`）** — 在 `kubeadm` 中默认 `CN = etcd-ca`。
   *国家银行金库：*专属于底层键值存储数据库。唯有持有 `etcd/ca.crt` 签发证书的客户端才能直接访问 `etcd`——包含 `kube-apiserver`（`apiserver-etcd-client.crt`）、存活探针（liveness probe，确认服务是否存活的自动化健康检查，`etcd/healthcheck-client.crt`），以及彼此同步数据的 `etcd` 节点（`etcd/peer.crt`）。
3. **Front-Proxy CA（`/etc/kubernetes/pki/front-proxy-ca.{crt,key}`）** — 在 `kubeadm` 中默认 `CN = front-proxy-ca`。
   *通关附属处/合作窗口：*专用于[聚合层（Aggregation Layer）](https://kubernetes.io/docs/tasks/extend-kubernetes/configure-aggregation-layer/)（将扩展 API 服务器挂载进 `kube-apiserver` 的机制）。部署扩展 API 服务器（例如集群资源指标采集器 `metrics-server`）时，`kube-apiserver` 会以 `front-proxy-client.crt` 代理转发请求；扩展 API 服务器必须先确认该证书由 `front-proxy-ca.crt` 签发，才会采信 `X-Remote-User` 与 `X-Remote-Group` 请求头。
4. **独立 ServiceAccount 密钥对（`/etc/kubernetes/pki/sa.{pub,key}`）**。
   它既不是 CA 也不是 X.509 护照，而是一组**盖章机（`sa.key`）与门口扫码器（`sa.pub`）**。`kube-controller-manager` 用 `sa.key` 给 ServiceAccount JWT 盖章，`kube-apiserver` 则用 `sa.pub` 校验 Pod 调用 API 时出示的临时手环。

> **外部 etcd 提醒：** 若集群采用**外部 etcd（External etcd）** 架构，`kubeadm` **不会**在控制平面本机生成 `etcd/ca`、`etcd/server`、`etcd/peer` 或 `etcd/healthcheck-client`，必须改由你提供对应的 CA 与客户端证书供 `kube-apiserver` 连接。

---

## 3. Server、Client 与 mTLS 连接方向图

理解 Kubernetes PKI 最快的方式，是画出从**发起端（Client 证书）** 指向 **监听端（Server 证书）** 的箭头。下图标识每一段连接需要校验的方向，以及哪些端点启用了双向 **mTLS**。

<figure class="mfig"><img src="/images/kubernetes-pki/fig02-tls-direction-map.svg" alt="TLS 连接方向图：展示 kubectl、kube-apiserver、etcd、kubelet 与聚合 API 服务器之间的 serverAuth、clientAuth 与 mTLS 关系" width="960" height="500" loading="lazy" /><figcaption><strong>TLS 握手方向对照图。</strong> 单向箭头代表客户端主动连向服务器端；双向连接强调该端点强制要求 mTLS，同时检查 <code>serverAuth</code> 与 <code>clientAuth</code>。</figcaption></figure>

- **`kubectl`/控制平面组件 → `kube-apiserver`（`:6443`）**：`kube-apiserver` 出示 `apiserver.crt`（`serverAuth`）；调用方出示内嵌于 `admin.conf`、`super-admin.conf`、`controller-manager.conf`、`scheduler.conf` 或 `kubelet.conf` 中的客户端证书（`clientAuth`）。
- **`kube-apiserver` → `etcd`（`:2379`）**：`etcd` 出示 `etcd/server.crt`（由 `etcd/ca.crt` 签发，EKU——Extended Key Usage，扩展密钥用途——同时包含 `serverAuth` 与 `clientAuth`）；`kube-apiserver` 出示同为 `etcd/ca.crt` 签发的 `apiserver-etcd-client.crt`（`clientAuth`）。
- **`etcd` 节点 ↔ `etcd` 节点（`:2380`）**：好比两间分仓互相派运钞车调货——每台车既寄件又收件，因此两端都必须同时持有双重证件。Raft（`etcd` 用于同步集群状态的共识算法）节点间同步采用**完整 mTLS**，双方均出示同时具备 `serverAuth` 与 `clientAuth` 的 `etcd/peer.crt`。
- **`kube-apiserver` → `kubelet`（`:10250`）**：用于 `kubectl logs`、`kubectl exec` 与 port-forward。`kube-apiserver` 出示 `apiserver-kubelet-client.crt` 证明身份；`kubelet` 则出示 `kubelet.crt`（默认为本机自签——就像新入职员工先用便利贴写自己名字当临时牌，直到 HR 启用 `serverTLSBootstrap: true`，即通过 CSR 申请 CA 签发服务器证书的 `kubelet` 设置，并批准后才换发正式工牌）。
- **`kube-apiserver` → 聚合层扩展 API 服务器**：`kube-apiserver` 以 `front-proxy-client.crt`（由 `front-proxy-ca.crt` 签发）作为受信任代理身份。

---

## 4. `kubeadm` 证书与私钥权威完整对照表（全部 17 项）

以下表格整理现代堆叠式 etcd（stacked etcd，`etcd` 与控制平面部署于同节点）`kubeadm` 集群中**全部 17 项证书、密钥与 kubeconfig 身份**，均已与 `kubernetes.io` 官方文档及 `cmd/kubeadm/app/phases/certs/certlist.go` 核对无误。表中 `keyCertSign` 代表可签发其他证书，**TTL** 指 *Time To Live*（证书有效期）。

| # | 文件/路径 | 签发 CA | Subject `CN` | `O`（用户组） | EKU / 密钥用途 | 默认有效期（TTL） | 主要用途 |
| :- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `/etc/kubernetes/pki/ca.{crt,key}` | 自签 | `kubernetes` | — | CA（`keyCertSign`） | **10 年** | 集群根 CA；信任 API 服务器与节点/用户客户端 |
| 2 | `/etc/kubernetes/pki/apiserver.{crt,key}` | `ca` | `kube-apiserver` | — | `serverAuth` | **1 年** | `kube-apiserver` 在 `:6443` 的 TLS 服务器证书 |
| 3 | `/etc/kubernetes/pki/apiserver-kubelet-client.{crt,key}` | `ca` | `kube-apiserver-kubelet-client` | `kubeadm:cluster-admins` *(见第 5 节第 6 点)* | `clientAuth` | **1 年** | `kube-apiserver` → `kubelet`（`logs`、`exec`、代理） |
| 4 | `/etc/kubernetes/pki/apiserver-etcd-client.{crt,key}` | `etcd/ca` | `kube-apiserver-etcd-client` | `system:masters` | `clientAuth` | **1 年** | `kube-apiserver` → `etcd` 客户端身份 |
| 5 | `/etc/kubernetes/pki/etcd/ca.{crt,key}` | 自签 | `etcd-ca` | — | CA（`keyCertSign`） | **10 年** | 隔离的 etcd 根 CA |
| 6 | `/etc/kubernetes/pki/etcd/server.{crt,key}` | `etcd/ca` | `<node-hostname>` | — | `serverAuth`、`clientAuth` | **1 年** | `etcd` `:2379` 监听端（API 服务器与 `etcdctl`） |
| 7 | `/etc/kubernetes/pki/etcd/peer.{crt,key}` | `etcd/ca` | `<node-hostname>` | — | `serverAuth`、`clientAuth` | **1 年** | `etcd` 节点间 `:2380` 双向 mTLS 同步 |
| 8 | `/etc/kubernetes/pki/etcd/healthcheck-client.{crt,key}` | `etcd/ca` | `kube-etcd-healthcheck-client` | `system:masters` | `clientAuth` | **1 年** | 存活探针检查 `etcd` 健康状态 |
| 9 | `/etc/kubernetes/pki/front-proxy-ca.{crt,key}` | 自签 | `front-proxy-ca` | — | CA（`keyCertSign`） | **10 年** | 聚合层代理 CA |
| 10 | `/etc/kubernetes/pki/front-proxy-client.{crt,key}` | `front-proxy-ca` | `front-proxy-client` | — | `clientAuth` | **1 年** | `kube-apiserver` 代理调用扩展 API 服务器之身份 |
| 11 | `/etc/kubernetes/pki/sa.{pub,key}` | 不适用（裸密钥对） | 不适用 | 不适用 | JWT 签名/校验 | **无到期日** | ServiceAccount Token 签发（`sa.key`）与校验（`sa.pub`） |
| 12 | `/etc/kubernetes/admin.conf` | `ca` | `kubernetes-admin` | `kubeadm:cluster-admins` | `clientAuth` | **1 年** | 受 RBAC 管控的管理员 kubeconfig（所有控制平面节点） |
| 13 | `/etc/kubernetes/super-admin.conf` | `ca` | `kubernetes-super-admin` | `system:masters` | `clientAuth` | **1 年** | 应急救援 kubeconfig（v1.29+，绕过 RBAC，仅 `init` 节点生成） |
| 14 | `/etc/kubernetes/controller-manager.conf` | `ca` | `system:kube-controller-manager` | — | `clientAuth` | **1 年** | `kube-controller-manager` → `kube-apiserver` |
| 15 | `/etc/kubernetes/scheduler.conf` | `ca` | `system:kube-scheduler` | — | `clientAuth` | **1 年** | `kube-scheduler` → `kube-apiserver` |
| 16 | `/etc/kubernetes/kubelet.conf` → `/var/lib/kubelet/pki/kubelet-client-current.pem` | `ca`（经 CSR） | `system:node:<nodeName>` | `system:nodes` | `clientAuth` | **1 年**（自动） | `kubelet` → `kube-apiserver` 客户端身份（symlink 软链接，自动轮换） |
| 17 | `/var/lib/kubelet/pki/kubelet.{crt,key}` | 自签 *(默认)* | `<nodeName>@...` | — | `serverAuth` | **1 年** | `kubelet` `:10250` HTTPS 服务器证书 *(启用 `serverTLSBootstrap: true` 才改由 CA 签发)* |

---

## 5. 对照官方文档修正的 10 个常见误解与细节

网上流传的旧版笔记与架构图，常忽略新版 Kubernetes 与 `kubeadm` 的实现细节（甚至在 CKA/CKS 等 Kubernetes 管理与安全认证考试中也常失分）。以下是逐项核对 `kubernetes.io`、`etcd.io` 与 `certlist.go` 后确认的 **10 项修正与补充**：

1. **实际共有 4 组 Server/Peer 证书，而非 3 组：** 旧图常残留“Server 证书（图中那 3 组）”的错误标注；实际包含 `apiserver.crt`、`etcd/server.crt`、`etcd/peer.crt` 与 `kubelet.crt` 共 **4 组**。
2. **`etcd/peer.crt` 同时具备 `serverAuth` 与 `clientAuth`：** 就像分仓之间互派运钞车，每个 `etcd` 成员在 `:2380` 上既收件又发件，属于双向 mTLS。
3. **`etcd/server.crt` 同样同时具备 `serverAuth` 与 `clientAuth`：** 官方 `certlist.go` 为它设置了双用途，且 `:2379` 除了服务 `kube-apiserver` 外，也接受 `etcdctl`（`etcd` 的 CLI 命令行工具）等管理客户端连接。
4. **补齐 `super-admin.conf`（Kubernetes v1.29 新增）：** 自 [Kubernetes v1.29](https://kubernetes.io/blog/2023/12/13/kubernetes-v1-29-release/) 起，`admin.conf` 是**日常使用且留有审计记录的办公室总钥匙**（`O = kubeadm:cluster-admins`，受 RBAC 管控，所有控制平面节点都会生成），而 **`super-admin.conf`** 则是**锁在保险箱里的应急破窗消防斧钥匙**（`O = system:masters`，直接绕过 RBAC，**只会在 `kubeadm init` 初始节点生成**）。
5. **`kubelet.crt`/`kubelet.key`（`:10250`）默认为本机自签：** 就像新员工先拿便利贴写名字别在胸前，这正是安装 `metrics-server` 时常需要加上 `--kubelet-insecure-tls` 的原因；若要让“HR”核发正式公司工牌，需启用 `serverTLSBootstrap: true` 与 `RotateKubeletServerCertificate`（启用服务器证书自动轮换的特性门控）并批准对应 CSR。
6. **`apiserver-kubelet-client.crt` 的 `O` 字段差异：** 手动搭建文档常写 `system:masters`，而 `kubeadm` 遵循最小权限原则，改用绑定 `cluster-admin` ClusterRole（集群级 RBAC 角色）的 `kubeadm:cluster-admins`。
7. **`kubelet-client-current.pem` 软链接与检查遗漏：** 现代 `kubeadm` 集群的 `kubelet.conf` 会指向这个自动换证的工牌套（软链接），由 `kubelet`（`rotateCertificates: true`）自动轮换；**v1.17 以前**创建的集群曾将证书内嵌于 `kubelet.conf`。此外，**`kubeadm certs check-expiration` 会刻意略过 `kubelet.conf`**。
8. **`sa.key`/`sa.pub` 并非 X.509 证书：** 它是单纯的盖章机与扫码器密钥对，不是会过期的护照——没有 CA 签名也没有到期日。默认为 **RSA-2048**；在 `kubeadm.k8s.io/v1beta4` 下，支持的 `encryptionAlgorithm` 包含 `RSA-2048`/`3072`/`4096`（Rivest–Shamir–Adleman 传统非对称签名算法）、`ECDSA-P256`/`P384`（椭圆曲线数字签名算法），以及后量子算法 **`ML-DSA-44`/`65`/`87`**（Module-Lattice-Based Digital Signature Algorithm，即 FIPS 204 标准）。
9. **CA 的 `CN` 命名差异：** 手动构建文档常见 `kubernetes-ca` 与 `kubernetes-front-proxy-ca`，但 `kubeadm` 实际生成的是 `CN = kubernetes`、`CN = front-proxy-ca` 与 `CN = etcd-ca`。
10. **外部 etcd 注意事项：** 采用外部 etcd 时，`kubeadm` 不会在本机生成 `etcd/server`、`etcd/peer` 或 `etcd/healthcheck-client`。

---

## 6. 证书有效期、到期检查与安全续期

由于根 CA 就像机构的**总公章（10 年）**，而叶证书就像**年度工牌（1 年）**，日常运维绝大多数时候只需安全换发工牌，不必更换总公章。

<figure class="mfig"><img src="/images/kubernetes-pki/fig03-cert-lifecycle-kubeadm.svg" alt="kubeadm 默认证书有效期与轮换机制时间轴：比较 10 年 CA、1 年叶证书、kubelet 自动轮换与无期限 ServiceAccount 密钥" width="960" height="420" loading="lazy" /><figcaption><strong><code>kubeadm</code> 默认有效期与轮换机制。</strong> 定期执行 <code>kubeadm certs check-expiration</code> 掌握控制平面证书状态，同时留意 <code>kubelet-client-current.pem</code> 属自动轮换且 <code>sa.key</code> 没有固定到期日。</figcaption></figure>

### 检查到期时间

在每台控制平面节点上执行：

```bash
sudo kubeadm certs check-expiration
```

别忘了该命令刻意不含 `kubelet.conf`，因此建议额外使用 `openssl` 确认 `kubelet` 客户端证书有效期：

```bash
sudo openssl x509 -in /var/lib/kubelet/pki/kubelet-client-current.pem -noout -dates -subject
```

### 手动续期控制平面证书

`kubeadm upgrade apply` 会自动续期控制平面证书；若需在到期前手动续期：

```bash
sudo kubeadm certs renew all
```

> **关键提醒：** 更新磁盘上的证书文件并**不会**自动让运行中的控制平面静态 Pod（Static Pod，直接由 `kubelet` 依据 `/etc/kubernetes/manifests/` 内 YAML 清单管理的 Pod）重新加载——就像你在 HR 前台领了新工牌，胸前挂着的那张旧工牌不会自动更新，必须**先走出去再重新刷卡进来**。执行 `kubeadm certs renew all` 后，请务必重启 `kube-apiserver`、`kube-controller-manager`、`kube-scheduler` 与 `etcd`（例如暂时移出 `/etc/kubernetes/manifests/` 再移回，或通过容器运行时 CLI 工具 `crictl` 停止容器让 `kubelet` 重建）。

### External CA 模式与 `v1beta4` 自定义选项

- **External CA 模式：** 若组织已有内部根 CA，可在不将 `ca.key` 放到控制平面节点的前提下部署 `kubeadm`。此时 `kubeadm` 无法自行签发续期，需改由外部 PKI 流程定期签发叶证书。
- **`kubeadm.k8s.io/v1beta4` 扩展配置：** 除了可调整 `certificateValidityPeriod` 与 `caCertificateValidityPeriod` 外，`v1beta4` 也支持通过 `encryptionAlgorithm` 指定 `RSA-2048/3072/4096`、`ECDSA-P256/P384` 或后量子 **`ML-DSA-44/65/87`**。

---

## 7. `ServiceAccount` 签名密钥（`sa.pub` 与 `sa.key`）

很多人会直觉把 `sa.pub` 和 `sa.key` 当作 `/etc/kubernetes/pki/` 里另一组 TLS 证书，但它们其实服务于完全不同的用途：**核发与校验临时访客手环（JWT）**，而非 TLS 加密传输。

1. 当 Pod 需要 ServiceAccount Token（通过 `TokenRequest` API 投射）时，**`kube-apiserver`** 或 **`kube-controller-manager`** 会用**盖章机（`sa.key`）** 签发一份轻量 JWT。
2. 当 Pod 带着该手环调用 `https://<apiserver>:6443` 时，**`kube-apiserver`** 会用对应的**门口扫码器（`sa.pub`）** 校验签名是否合法。
3. 由于 **`sa.pub` 外层没有包裹 X.509 护照**，密钥对本身**没有到期日**；真正会过期的只有发放给 Pod 的短期手环（JWT）。
4. 若要安全轮换 `sa.key`，可在 `kube-apiserver` 上同时传入多个 `--service-account-key-file` 让旧 Token 仍可通过校验，并以新的 `--service-account-signing-key-file` 签发后续 Token。

---

## 结语

`/etc/kubernetes/pki/` 与 `/etc/kubernetes/*.conf` 中的每个文件都各司其职：

- **三大隔离 CA 信任域**（`ca`、`etcd/ca`、`front-proxy-ca`）切割 API 服务器、etcd 存储层与扩展 API 服务器的风险边界。
- **一条连接方向原则**就能分清 `serverAuth` 与 `clientAuth`，同时记得 `etcd/peer.crt` 与 `etcd/server.crt` 均为双向用途。
- **一组非 X.509 密钥对**（`sa.key`/`sa.pub`）专责 ServiceAccount JWT 签名，没有固定到期日。
- **两个运维习惯**最能避免踩坑：知道 v1.29+ `init` 节点多了 `super-admin.conf`，以及执行 `kubeadm certs renew all` 后记得重启静态 Pod，并单独检查 `kubelet-client-current.pem`。

<p class="mfig-source-note"><strong>原始官方来源（权威参考清单）：</strong> <a href="https://kubernetes.io/docs/setup/best-practices/certificates/" target="_blank" rel="noopener noreferrer">PKI certificates and requirements | Kubernetes</a> · <a href="https://kubernetes.io/docs/tasks/administer-cluster/kubeadm/kubeadm-certs/" target="_blank" rel="noopener noreferrer">Certificate Management with kubeadm | Kubernetes</a> · <a href="https://kubernetes.io/docs/reference/setup-tools/kubeadm/kubeadm-certs/" target="_blank" rel="noopener noreferrer">kubeadm certs | Kubernetes</a> · <a href="https://kubernetes.io/docs/reference/access-authn-authz/kubelet-tls-bootstrapping/" target="_blank" rel="noopener noreferrer">TLS bootstrapping | Kubernetes</a> · <a href="https://kubernetes.io/docs/tasks/tls/certificate-rotation/" target="_blank" rel="noopener noreferrer">Configure Certificate Rotation for the Kubelet | Kubernetes</a> · <a href="https://kubernetes.io/docs/tasks/extend-kubernetes/configure-aggregation-layer/" target="_blank" rel="noopener noreferrer">Configure the Aggregation Layer | Kubernetes</a> · <a href="https://kubernetes.io/docs/concepts/security/service-accounts/" target="_blank" rel="noopener noreferrer">Service Accounts | Kubernetes</a> · <a href="https://kubernetes.io/docs/reference/config-api/kubeadm-config.v1beta4/" target="_blank" rel="noopener noreferrer">kubeadm Configuration (v1beta4) | Kubernetes</a> · <a href="https://kubernetes.io/docs/concepts/cluster-administration/certificates/" target="_blank" rel="noopener noreferrer">Certificates | Kubernetes</a> · <a href="https://kubernetes.io/docs/reference/access-authn-authz/authentication/" target="_blank" rel="noopener noreferrer">Authenticating | Kubernetes</a> · <a href="https://kubernetes.io/docs/reference/setup-tools/kubeadm/kubeadm-init/" target="_blank" rel="noopener noreferrer">kubeadm init | Kubernetes</a> · <a href="https://kubernetes.io/blog/2023/12/13/kubernetes-v1-29-release/" target="_blank" rel="noopener noreferrer">Kubernetes v1.29: Mandala | Kubernetes</a> · <a href="https://etcd.io/docs/v3.5/op-guide/security/" target="_blank" rel="noopener noreferrer">Transport security model | etcd</a> · <a href="https://raw.githubusercontent.com/kubernetes/kubernetes/master/cmd/kubeadm/app/phases/certs/certlist.go" target="_blank" rel="noopener noreferrer">kubeadm certlist.go (kubernetes/kubernetes)</a>。</p>
