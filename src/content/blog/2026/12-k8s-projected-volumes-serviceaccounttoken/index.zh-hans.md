---
title: "Kubernetes Projected Volumes 与 serviceAccountToken：绑定式自动轮换 Pod 身份全解析"
description: "深入解析 Kubernetes projected volumes 与 serviceAccountToken：六大投射来源、TokenRequest API 自动轮换机制（80% TTL 或 24 小时）、JWT 声明结构、控制平面参数、与旧版 Secret Token 对比、OIDC 实战场景及四大常见踩坑点。"
pubDate: 2026-12-27T08:45:00+01:00
category: "Kubernetes"
tags: ["Kubernetes", "Security", "ServiceAccount", "Storage", "OIDC", "Cloud Native"]
keywords: ["Kubernetes", "projected volume", "serviceAccountToken", "TokenRequest API", "BoundServiceAccountTokenVolume", "KEP-1205", "expirationSeconds", "audience", "subPath", "kube-api-access", "OIDC Discovery", "IRSA", "Workload Identity", "clusterTrustBundle", "podCertificate", "0600", "LegacyServiceAccountTokenTracking", "kube-root-ca.crt", "automountServiceAccountToken", "投射卷", "服务账户令牌", "自动轮换", "HashiCorp Vault Kubernetes auth", "SPIFFE SPIRE mTLS"]
cardImage: "./cover.webp"
cardImageAlt: "Kubernetes projected volumes 与 serviceAccountToken 主题封面图：涵盖绑定式令牌与自动轮换机制"
readTime: "10 分钟阅读"
featured: false
author: "Alex.Hsiao"
---

# Kubernetes Projected Volumes 与 `serviceAccountToken`：绑定式自动轮换 Pod 身份全解析

过去多年里，Kubernetes 中的每个 Pod 都是通过存放在 `Secret` 对象里的**静态、永不过期 JWT（JSON Web Token）** 向 API Server 验证身份。这就像**把一把永不过期的备用家门钥匙抄在便利贴上到处发**——一旦这枚令牌从调试日志、备份快照或被入侵的 Sidecar 泄露，谁捡到都能开门，直到运维人员手动删除该 Secret 或轮换整个集群的签名密钥。

为了根除这一风险，Kubernetes 改用 **projected volumes（投射卷）** 搭配绑定式的 **`serviceAccountToken`** 挂载。你可以把它想成升级为**现代化酒店房卡**：只发给单个房客、只开得了指定的门、一小时后自动失效，而且前台会在过期前悄悄帮你换好新卡——容器完全不用重启。

<p class="mfig-source-note"><strong>原文来源：</strong>官方概念文档：<a href="https://kubernetes.io/docs/concepts/storage/projected-volumes/#serviceaccounttoken" target="_blank" rel="noopener noreferrer">Projected Volumes | Kubernetes</a> · 配置指南：<a href="https://kubernetes.io/docs/tasks/configure-pod-container/configure-service-account/" target="_blank" rel="noopener noreferrer">Configure Service Accounts for Pods | Kubernetes</a> · 设计提案：<a href="https://github.com/kubernetes/enhancements/blob/master/keps/sig-auth/1205-bound-service-account-tokens/README.md" target="_blank" rel="noopener noreferrer">KEP-1205: Bound Service Account Tokens</a>。</p>

<figure class="mfig"><img src="/images/k8s-projected-volumes-serviceaccounttoken/kubernetes-logo.svg" alt="官方 CNCF Kubernetes 舵轮标志" width="96" height="96" loading="lazy" /><figcaption><strong>Kubernetes Pod 身份架构。</strong> 本文所有字段默认值、轮换规则与版本里程碑，均依据官方 CNCF Kubernetes 文档与 KEP-1205（Kubernetes 增强提案）整理。</figcaption></figure>

> **15 秒白话速览：**
> - **Projected Volume（投射卷）**＝把**身份证、房卡、办公室地图、门禁卡全部放进同一个轻薄卡包／挂绳证件套**，不用再抱着四个文件夹到处跑。
> - **绑定式 `serviceAccountToken`**＝只发给一位房客、只限特定门禁、会自动过期的**酒店房卡**（默认 1 小时），不再是抄在便利贴上的永久备用钥匙。
> - **自动轮换**＝60 分钟效期的房卡，前台会在**第 48 分钟**悄悄把新卡塞进你口袋，程序不用重启——前提是你的程序要记得去口袋拿新卡！

---

## 1. 什么是 Projected Volume？

**`projected` volume** 可以将多个已有的卷来源，合并挂载至 Pod 内的**同一个目录**中。用日常比喻来说，就是**把你的身份证、房卡、办公室地图和门禁证统一收进同一个轻薄卡包或挂绳证件套**，而不是每次出门都得拎着四个独立文件夹。你不需要在 `/etc/` 与 `/var/run/` 之间分散声明三四个不同的 `volumeMounts`，而是能把相关的配置文件、元数据、证书与验证令牌集中到单一路径底下。所有投射来源都必须位于与 Pod **相同的 Namespace**（集群层级的信任束例外）。

> **核心本质：**`projected` 并不是强迫大家把东西都丢进同一个垃圾桶，而是当**「后端不得不拆开存（令牌、证书、配置与元数据各有不同来源与生命周期），前端却非得当成同一个目录读，而且还会定期更新」**时，唯一不会踩雷的拼装方案。

目前 Kubernetes 在 `spec.volumes[].projected.sources` 中支持**六种**来源类型：

| 来源类型 | 用途说明 | 成熟度状态 |
| :--- | :--- | :--- |
| **`secret`** | 将 Secret 内的指定 key 投射到共享目录中。 | Stable (GA — 正式版／General Availability) |
| **`downwardAPI`** | 将 Pod 或容器的元数据（如 `metadata.namespace` 或 labels）导出为文件。 | Stable (GA) |
| **`configMap`** | 将 ConfigMap 内的指定 key 投射到目录中（如 `kube-root-ca.crt`）。 | Stable (GA) |
| **`serviceAccountToken`** | 注入通过 `TokenRequest` API 获取的短效期绑定 JWT。 | Stable (GA, v1.20 / v1.22) |
| **`clusterTrustBundle`** | 投射 X.509 信任束，供集群工作负载进行 TLS（传输层安全性）／mTLS（双向 TLS）验证。 | Alpha v1.29 → **Stable v1.37** |
| **`podCertificate`** | 投射由集群签名器签发的 Pod 专属 X.509 客户端／服务端证书。 | Alpha v1.34 → **Stable v1.37** |

<figure class="mfig"><img src="/images/k8s-projected-volumes-serviceaccounttoken/fig01-projected-volume-anatomy.zh-hans.svg" alt="Kubernetes projected volume 结构图：将 secret、downwardAPI、configMap、serviceAccountToken 与 clusterTrustBundle/podCertificate 合并投射至 /var/run/secrets/tokens/" width="960" height="500" loading="lazy" /><figcaption><strong>Projected volume 结构解剖。</strong> 多个来源——包含 <code>secret</code>、<code>downwardAPI</code>、<code>configMap</code>、<code>serviceAccountToken</code> 与 X.509 证书来源——可合并挂载至 Pod 内的单一目录（例如 <code>/var/run/secrets/tokens/</code>）。</figcaption></figure>

下面是一个结合 `secret`、`downwardAPI` 与 `configMap` 的精简示例：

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

> **权限规则：** `defaultMode` **只能设置在 `projected` 层级**，无法在单个 source 上指定。如果某个文件需要更严格的权限，必须通过该项的 `items[].mode` 单独覆盖。

---

## 2. 深入 `serviceAccountToken`：字段、YAML 与 JWT 结构

如果 projected volume 是你的卡包，**`serviceAccountToken`** 就是里面那张**现代化酒店房卡**。有别于旧版静态 Secret 令牌（像抄在便利贴上、追不到主人又永不过期的备用家门钥匙），这张卡只发给特定房客、限定特定门禁，而且时间到了会自动失效。

在 projected volume 中声明 `serviceAccountToken` 来源时，主要由以下三个字段控制令牌行为：

| 字段 | 是否必填 | 默认值 | 行为与限制 |
| :--- | :--- | :--- | :--- |
| **`path`** | 必填 | — | 相对于挂载点（mount path）的文件路径（例如 `token`）。 |
| **`audience`** | 选填 | API Server 标识符 | 设置 JWT 的 `aud` 声明，指定预期接收者（省略时默认为第一个 `--api-audiences`／`--service-account-issuer` 值）。就像工牌上盖着 **“仅限一楼健身房”** 或 **“仅限泳池”** 的章：如果有人想拿健身房卡去刷金库大门，读卡器会当场拒绝。接收端**必须**验证自己的标识符是否列于 `aud` 中。 |
| **`expirationSeconds`** | 选填 | `3600`（1 小时） | 期望的令牌有效秒数——也就是这张房卡能用多久。最小值为 **`600`**（10 分钟），上限受 `kube-apiserver`（集群 API 服务器组件）的 `--service-account-max-token-expiration` 控制。 |

### 显式声明的 `serviceAccountToken` 卷

以下 Pod 示例显式申请一枚受众为 `api`、效期 1 小时的绑定令牌：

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

### 自动注入的 `kube-api-access-<random-suffix>`

只要没有禁用 `automountServiceAccountToken`，API Server 的 `ServiceAccount` 准入控制器就会自动为 Pod 注入名为 `kube-api-access-<random-suffix>` 的 projected volume，并挂载至 `/var/run/secrets/kubernetes.io/serviceaccount`。它同时打包了**三个**来源：

```yaml
volumes:
  - name: kube-api-access-xxxxx
    projected:
      defaultMode: 420 # 八进制 0644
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

这正好提供集群内客户端库所需的三个文件：`token`、`ca.crt`（来自系统自动维护的 `kube-root-ca.crt` ConfigMap 的证书颁发机构 CA 公钥证书）以及 `namespace`。

### 解码后的 JWT Payload 结构

与旧版 Secret 令牌不同，绑定式 `serviceAccountToken` 除了标准 RFC 7519 时间与受众字段外，还会在 `kubernetes.io` 命名空间内记录完整的对象绑定信息：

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

正是 `kubernetes.io.pod.uid` 与 `kubernetes.io.node.uid` 等声明（使用对象的 **UID**，即唯一标识符）让这枚令牌具备**对象绑定（object-bound）**特性：你可以把它想成一张**跟“某一次特定入住记录”磁性绑定的房卡**。只要房客一退房——也就是对应的 Pod、ServiceAccount 或 Node 被删除——门锁（API Server）就会立刻拒绝这张卡。

> **JWT 声明速查：** `aud`＝受众（给谁用）· `iss`＝签发者（谁签的）· `sub`＝主体（代表谁）· `iat`＝签发时间 · `nbf`＝生效时间 · `exp`＝过期时间 · `jti`＝令牌唯一 ID · `warnafter`＝超过此时间点仍未换新时，API Server 会记录警告日志。

---

## 3. Kubelet 如何自动轮换令牌（`TokenRequest` API）

在底层，kubelet（运行在每个工作节点上的 Kubernetes 代理程序）就像一位**安静又准时的酒店前台人员**，通过 `kube-apiserver` 的 **`TokenRequest` API**（`authentication.k8s.io/v1`）管理每个 `serviceAccountToken` 来源的完整生命周期：

1. **首次签发：** 容器启动前，kubelet 会为该 Pod 的 ServiceAccount 申请绑定 Pod 名称与 UID 的令牌，并写入 projected volume 目录。
2. **主动轮换阈值：** 前台会在旧卡失效前，**自动把一张刚印好的新房卡悄悄塞进你的口袋**——确切时机是当令牌**存活超过 TTL（存活时间，Time-to-Live）的 80%，或超过 24 小时**（以先到者为准）。
   - 若 `expirationSeconds: 3600`（60 分钟），会在约 **第 48 分钟**触发轮换，留下 **12 分钟的过渡重叠期**。
   - 若设置超长效期如 `864000`（10 天），由于会先触发 24 小时上限，kubelet **依然每 24 小时轮换一次**。
3. **无须重启的原子切换：** kubelet 写入新文件后，会以原子方式更新符号链接（symlink）——就像帮你换好卡却不用你搬房间，你的容器**不会**重启。
4. **应用必须定期重读：** 这里最容易让人踩坑——**就算前台把新卡塞进你口袋，如果你还是一直拿着“记在脑子里或贴在手背上的旧卡”去刷门，门锁一样会把你锁在外面。** 由于磁盘上的令牌内容会更新，应用不能只在启动时读取一次就永久缓存在内存中。Kubernetes 官方文档建议，多数场景下约**每 5 分钟重新读取一次**便已足够。

<figure class="mfig"><img src="/images/k8s-projected-volumes-serviceaccounttoken/fig02-token-rotation-lifecycle.zh-hans.svg" alt="四步骤 kubelet TokenRequest 令牌轮换流程与 0m 至 72m 时间轴，标示 80% TTL（48m）触发更新与 12m 缓冲重叠期" width="960" height="450" loading="lazy" /><figcaption><strong>自动令牌轮换生命周期。</strong> 以默认 <code>expirationSeconds: 3600</code> 为例，kubelet 会在约 48 分钟（80% TTL）通过 <code>TokenRequest</code> 更新令牌，确保旧 JWT 在 60 分钟过期前有 12 分钟的平滑切换窗口。</figcaption></figure>

此外还有两个生产环境不可忽略的安全细节：

- **没有单个令牌撤销 API：** Kubernetes 并未提供单独注销某一张绑定 JWT 的按钮。就像跟特定入住记录绑定的房卡一样，想让它立刻失效，做法很直接：**帮房客办理退房——删除该 Pod**（或删除其绑定的 ServiceAccount／Node）。
- **Linux `0600` 文件权限规则：** 在 Linux 节点上，若**同一个 Pod 内的所有容器都使用相同的 `runAsUser`**，kubelet 会将投射令牌文件的所有者设为该 UID，并应用 **`0600`** 权限（仅所有者可读写）。后续加入的临时调试容器（ephemeral container）也必须匹配该 `runAsUser` 才能读取。Windows 上则使用默认 ACL（访问控制列表，Access Control List；授权 `BUILTIN\Administrators`、`NT AUTHORITY\SYSTEM` 与 `BUILTIN\Users`）。

---

## 4. 控制平面参数与 OIDC 验证

别栋大楼或外部云服务怎么确认你手上的房卡不是伪造的？答案就在 `kube-apiserver` 的非对称签名密钥与 **OIDC（OpenID Connect）** 签发者配置：

| `kube-apiserver` 参数 | 作用说明 |
| :--- | :--- |
| **`--service-account-issuer`** | 设置 `iss` 声明与 OIDC Discovery URL。自 Kubernetes **v1.22** 起支持**多个值**，方便零中断轮换 issuer URL（签发新令牌时采用第一个值）。 |
| **`--service-account-key-file`** | 用于验证 ServiceAccount 令牌的 PEM（纯文本编码密钥／证书格式）公钥路径，支持多文件以利密钥轮换。 |
| **`--service-account-signing-key-file`** | 用于签发新 ServiceAccount 令牌的私钥路径。 |
| **`--api-audiences`** | API Server 本身接受的 `aud` 标识符列表；未显式指定时默认采用第一个 `--service-account-issuer`。 |
| **`--service-account-max-token-expiration`** | 全集群 `TokenRequest` API 允许的 `expirationSeconds` 硬性上限。 |

当外部系统（如 AWS STS〔安全令牌服务〕、GCP IAM〔身份与访问管理〕或 HashiCorp Vault）收到投射令牌时，会通过集群公开的 **OIDC Discovery JWKS（JSON Web Key Set）** 端点验证签名，同时核对令牌中的 `aud` 声明是否符合自己的预期受众——借此防止针对 A 服务签发的令牌被拿去重放攻击 B 服务。

---

## 5. 旧版 Secret Token vs. Projected `serviceAccountToken`

摊开来看，这就是**“抄在便利贴上的永久备用家门钥匙”**与**“现代化酒店房卡”**的差别：

<figure class="mfig"><img src="/images/k8s-projected-volumes-serviceaccounttoken/fig03-legacy-vs-projected-security.zh-hans.svg" alt="旧版 Secret 令牌与新版 projected serviceAccountToken 的五大安全维度并排对比图" width="960" height="476" loading="lazy" /><figcaption><strong>旧版 Secret 令牌与新版 <code>serviceAccountToken</code> 安全对比。</strong> 绑定式投射令牌在生命周期、受众范围、对象绑定、存储介质与轮换机制五个维度上全面缩小爆炸半径。</figcaption></figure>

| 对比维度 | 旧版 `Secret` 令牌（`kubernetes.io/service-account-token`） | Projected `serviceAccountToken`（`TokenRequest` API） |
| :--- | :--- | :--- |
| **存储位置** | 持久化写入 **etcd**（Kubernetes 集群数据库）的 `Secret` 对象中。 | 仅存于节点的内存式 **tmpfs**，绝不写入 etcd。 |
| **有效期** | **永不过期**，除非手动删除或轮换集群密钥。 | **具备明确效期**（默认 `3600s`、最小 `600s`，受集群上限控制）。 |
| **轮换方式** | 只能手动更换。 | kubelet 于 **80% TTL 或 24 小时**自动轮换。 |
| **受众（`aud`）** | 无（只要信任集群密钥的系统都能用）。 | **显式指定 `aud` 声明**，仅限目标接收者验证通过。 |
| **对象绑定** | 仅绑定 `ServiceAccount`。 | 同时绑定 **Pod、ServiceAccount 与 Node** 的 UID。 |
| **作废方式** | 删除 `Secret`（或轮换集群签名密钥）。 | **删除 Pod**（或 ServiceAccount／Node），并受短效期保护。 |
| **默认注入** | 挂载自动生成的 Secret。 | 通过 **`kube-api-access-<random-suffix>`** 自动注入。 |
| **自动创建 Secret** | **已在 Kubernetes v1.24 停止自动创建。** | 所有 Pod 的现行默认机制。 |
| **旧版清理机制** | `LegacyServiceAccountTokenTracking` 会标记未使用的 Secret，并**每 24 小时**清理（可配置）。 | Pod 结束即消失，不会在 etcd 残留孤儿 Secret。 |

---

## 6. Kubernetes 版本演进时间轴

| 版本 | 重要里程碑 |
| :--- | :--- |
| **v1.20** | Projected `serviceAccountToken` 卷正式达到 **GA**。 |
| **v1.21** | Service Account **OIDC issuer discovery** 达到 **GA**。 |
| **v1.22** | **`BoundServiceAccountTokenVolume`** 默认成为 **GA**；`--service-account-issuer` 开始支持多签发者。 |
| **v1.24** | Kubernetes **停止自动创建**旧版 Secret 型 ServiceAccount 令牌。 |
| **v1.29** | 新增 `clusterTrustBundle` 投射来源（**Alpha**）。 |
| **v1.34** | 新增 `podCertificate` 投射来源（**Alpha**）。 |
| **v1.37** | **`clusterTrustBundle`** 与 **`podCertificate`** 双双升级为 **Stable (GA)**。 |

---

## 7. 真实生态系应用场景

实践中，Projected `serviceAccountToken` 让现代云原生服务不用再到处藏着永久万能密码。相反地，你的 Pod 可以直接拿着一张短效期、盖好特定受众印章的临时通行证，向 AWS、GCP、Azure 或 Vault 换取访问权限：

| 生态系模式 | 如何使用 Projected `serviceAccountToken` |
| :--- | :--- |
| **AWS EKS IRSA** | EKS（Elastic Kubernetes Service）的 **IRSA**（IAM Roles for Service Accounts）挂载 `audience: sts.amazonaws.com` 的令牌，AWS SDK 调用 `AssumeRoleWithWebIdentity` 将 JWT 换为临时 IAM 凭证。 |
| **GCP GKE Workload Identity** | GKE（Google Kubernetes Engine）通过 OIDC 联邦验证 Pod 身份，将短效期令牌换为 Google Cloud IAM 访问令牌，免除静态 JSON 密钥文件。 |
| **Azure Workload Identity** | 使用联邦身份认证，将投射的 OIDC 令牌换取 Microsoft Entra ID 访问令牌。 |
| **HashiCorp Vault K8s Auth** | 单独挂载 `audience: vault`（常见设为 `expirationSeconds: 7200`）的令牌，让 Vault 验证签名与受众后签发动态密钥。 |
| **SPIFFE / SPIRE 与 mTLS** | 结合 **`clusterTrustBundle`** 与 **`podCertificate`**（v1.37 Stable），通过 SPIFFE（工作负载身份标准）与其运行环境 SPIRE 直接提供短效期 X.509 **SVID**（SPIFFE 可验证身份文件）与信任根以建立双向 TLS。 |
| **双令牌最小权限架构** | 在 Pod 上设置 `automountServiceAccountToken: false` 禁用默认 API Server 令牌，仅显式挂载一枚受众收敛的投射令牌给单个下游服务使用。 |

---

## 8. 实践踩坑指南：4 个最常见的故障模式

1. **使用 `subPath` 挂载会静默中断自动轮换。**
   这就像**入住时把房卡拿去复印塑封起来**——你不再打开卡包去看前台放进去的新卡了。Kubernetes 官方文档明确警告：*“使用 projected volume 来源作为 `subPath` 挂载的容器，将不会收到这些来源的更新。”* 务必挂载**整个目录**（例如 `/var/run/secrets/tokens`），切勿通过 `subPath: token` 只挂载单个文件。
2. **启动时只读一次令牌，60 分钟后爆发 `401 Unauthorized`。**
   刚部署完一切正常，一小时后却开始大量报错。如果你的 HTTP 客户端或 SDK 在启动时读完文件就把字符串缓存在内存中（就像把旧卡贴在手背上、再也不摸口袋里的新卡），旧 JWT 过期后就会持续失败。请改用会自动重读磁盘的官方客户端，或加上简单的定期重新加载（通常约每 5 分钟一次即可）。
3. **`audience` 不一致，或验证端根本没检查 `aud`。**
   拿盖着 **“仅限健身房”**（`audience: api`）的卡去刷需要 **“仅限金库”**（`audience: vault`）的门，理所当然会被挡下；但更危险的是自制中间件只验签名与 `exp` 却**漏验 `aud`**——就像门卫只看证件是不是这栋大楼发的，却不管上面写的是健身房还是金库，导致同集群内任何服务的令牌都能长驱直入。
4. **混用不同的 `runAsUser` 破坏 `0600` 文件权限。**
   在 Linux 上，只有当**所有容器使用相同的 `runAsUser`** 时，kubelet 才会把这个卡包里的令牌文件权限严格锁成 `0600`。若把 root init container 与非 root 应用容器混放，或事后挂入 UID 不同的临时调试容器，要么权限被迫放宽，要么直接出现 `permission denied`。

---

## 总结

Projected volumes 将 Pod 凭证从“静态、全集群通用”转变为“短效期、最小权限、自动轮换”的现代化身份。无论是迁移旧版工作负载，还是对接 AWS IRSA、GCP/Azure Workload Identity 或 Vault，只要在实践时守住三个原则——**挂载完整目录（禁用 `subPath`）、显式收敛 `audience`、并确认程序会定期重读令牌文件**——就能避开绝大多数生产环境的身份故障。

---

<p class="mfig-source-note"><strong>已验证原始来源：</strong><a href="https://kubernetes.io/docs/concepts/storage/projected-volumes/" target="_blank" rel="noopener noreferrer">Projected Volumes | Kubernetes</a> · <a href="https://kubernetes.io/docs/tasks/configure-pod-container/configure-service-account/" target="_blank" rel="noopener noreferrer">Configure Service Accounts for Pods | Kubernetes</a> · <a href="https://kubernetes.io/docs/reference/access-authn-authz/service-accounts-admin/" target="_blank" rel="noopener noreferrer">Managing Service Accounts | Kubernetes</a> · <a href="https://kubernetes.io/docs/reference/kubernetes-api/authentication-resources/token-request-v1/" target="_blank" rel="noopener noreferrer">TokenRequest | Kubernetes</a> · <a href="https://kubernetes.io/docs/concepts/security/service-accounts/" target="_blank" rel="noopener noreferrer">Service Accounts | Kubernetes</a> · <a href="https://github.com/kubernetes/enhancements/blob/master/keps/sig-auth/1205-bound-service-account-tokens/README.md" target="_blank" rel="noopener noreferrer">KEP-1205: Bound Service Account Tokens</a>。</p>
