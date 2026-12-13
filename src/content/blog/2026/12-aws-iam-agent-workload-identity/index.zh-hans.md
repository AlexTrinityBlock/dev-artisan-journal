---
title: "AWS IAM 为每个 AI Agent 赋予独立身份：SPIFFE 预览版架构深度评论"
description: "深度评析 AWS IAM Agent and Workload Identity（预览版）：平台验证的 SPIFFE ID、JWT-SVID、X.509-SVID 与 aws:OriginIdentity 如何补齐共享 Role 的审计盲区，以及 Private CA 成本、OBO 边界与预览限制。"
pubDate: 2026-12-06T23:02:18+01:00
category: "Security"
tags: ["AWS IAM", "AI Agents", "SPIFFE", "Workload Identity", "CloudTrail", "Zero Trust"]
keywords: ["AWS IAM 工作负载身份", "SPIFFE", "JWT-SVID", "X.509-SVID", "aws:OriginIdentity", "CloudTrail 审计归因", "零信任架构", "AI 安全", "云安全架构师", "安全架构师"]
cardImage: "./cover.webp"
cardImageAlt: "AWS IAM Agent 与 Workload Identity 预览版评论文章封面，展示 SPIFFE、JWT-SVID、X.509-SVID 与 CloudTrail 归因"
readTime: "10 min read"
---

长期以来，AWS IAM 擅长回答“某个 IAM Role 能做什么”，却始终难以低成本地回答“在一堆共享同一权限边界的微服务或 AI Agent 之中，究竟是哪一个具体实例发起了这次调用”。当企业开始在 Amazon EKS 与 Amazon Bedrock AgentCore 上规模化部署多 Agent 工作流时，传统的共享 Role 模式不仅会在 CloudTrail 中丢失调用方粒度，还会迫使团队为了审计隔离而不断复制冗余的 IAM Role 与静态 SaaS 密钥。AWS 在预览版中推出的 **IAM Agent and Workload Identity**，正是试图在不推翻现有 Role 权限体系的前提下，为每个非人类工作负载与 AI Agent 补上一层由底层平台背书的原生 SPIFFE 加密身份。

<p class="mfig-source-note"><strong>原文与官方文档：</strong>本文评析基于 AWS Security Blog 公告 <a href="https://aws.amazon.com/blogs/security/aws-iam-now-gives-each-ai-agent-and-workload-its-own-identity-preview/" target="_blank" rel="noopener">AWS IAM now gives each AI agent and workload its own identity (preview)</a> 与 <a href="https://docs.aws.amazon.com/IAM/latest/UserGuide/agent-workload-identity.html" target="_blank" rel="noopener">AWS IAM Agent and Workload Identity 官方文档</a>。</p>

## 为什么传统 IAM Role 撑不住多 Agent 时代？

在传统的云原生架构里，工程团队往往面临一个两难抉择：要么让几十个 Pod 或 Agent 共享同一个 `IAM Role`，导致 S3、KMS 的资源策略无法区分具体调用者，CloudTrail 里也只剩下一个笼统的 Role ARN；要么为每个 Agent 单独创建 Role，结果迅速撞上 IAM 账户级 Role 数量上限，并在权限变更时陷入策略爆炸的维护泥潭。

过去如果要跨过 AWS 边界去访问外部系统，开发者还不得不引入第二套身份设施：例如自建 SPIRE 集群签发工作负载证书，或是借助 IAM Roles Anywhere 把外部 X.509 证书换回 AWS STS 临时凭证，甚至退回到在 Secrets Manager 里轮转静态 API Key。这些方案的共同痛点在于“入站”与“出站”割裂——AWS 知道你是哪个 Role，但 SaaS 提供商和内部网关并不认 IAM Role。

<figure class="fig"><img src="/images/aws-iam-agent-identity/fig05-identity-model-comparison.svg" alt="三种身份模型架构对比：共享 IAM Role、IAM Roles Anywhere 与 AWS 原生 SPIFFE Agent and Workload Identity" width="960" height="460" loading="lazy" /><figcaption>图 1：三种身份模型的架构差异——共享 IAM Role 存在审计与策略盲区；IAM Roles Anywhere 仅解决外部到 AWS 的单向入站；原生 Agent and Workload Identity 由平台完成证明后，同时向 AWS API、SaaS OIDC 与 mTLS 服务输出可验证身份。</figcaption></figure>

AWS 这次给出的解法非常克制，却直击要害：**把“身份（Who）”和“权限（What）”彻底解耦。** IAM Role 继续负责定义“允许执行哪些操作”，而新引入的 Workload Identity（默认采用 `spiffe://<trust-domain>/<path>` 格式）则负责精确锚定“究竟是哪一个工作负载或 AI Agent 在发起请求”。

## 核心架构拆解：Provider、Template 与平台证明

这套预览版架构由三个核心对象串联起来：**Workload Identity Provider**、**Workload Identity Template** 与 **Attestation Policy（证明策略）**。整个签发流程不再依赖应用代码自报家门，而是由运行工作负载的 AWS 托管控制面直接向 AWS STS 提交经验证的运行时事实（attestation facts）。

<figure class="fig"><img src="/images/aws-iam-agent-identity/fig01-workload-identity-components.avif" alt="AWS IAM Agent and Workload Identity 核心组件与三种凭证签发路径示意图" width="1200" height="504" loading="lazy" /><figcaption>图 2：IAM Agent and Workload Identity 核心组件——EKS、AgentCore Runtime 与 AgentCore Gateway 将运行时事实提交给 AWS STS，对照 Provider 与 Template 校验后签发 SigV4 会话、JWT-SVID 或 X.509-SVID（来源：AWS Security Blog）。</figcaption></figure>

### 1. Workload Identity Provider：单账户还是组织级 Trust Domain？

`workload-identity-provider` 是整个信任边界的根（对应 SPIFFE 的 Trust Domain）。在配置层面有两个关键设计值得注意：

- **身份类型（`SPIFFE` 与 `NONE`）**：选择 `SPIFFE` 时，所有派生的主体标识都会遵循 `spiffe://<trust-domain>/...` URI 规范，天然兼容 SPIFFE 生态；而 `NONE` 模式则允许不带 `spiffe://` 前缀的自定义结构化路径，适合尚未引入 SPIFFE 命名约定的内部系统迁移。
- **账户级 vs. 组织级（`o-...`）**：对于多账户企业而言，真正有价值的是 **Organization-level Workload Identity Provider**。通过 AWS Organizations 管理账户创建带 `o-...` 组织前缀的信任域后，跨账户的 EKS 集群或 AgentCore 实例可以统一归属到同一个企业级 Trust Domain 下（例如 `spiffe://corp.example.com/...`），避免每个 AWS 账户各自为政。

### 2. Workload Identity Template 与受支持平台

`workload-identity-template` 定义了“什么样的运行时事实对应什么样的身份路径”。目前预览版支持三个平台，均无需应用自己部署和维护 SPIRE Agent：

- **Amazon EKS**：依赖 **EKS Pod Identity Agent `v1.5.0-eksbuild.3` 及以上版本**；若使用 EKS Auto Mode，则需要 **`2026-11-18` 及更新版本的节点 AMI**。模板可直接从 Kubernetes Namespace、ServiceAccount 等经 EKS 控制面验证的属性生成 SPIFFE 路径。
- **Amazon Bedrock AgentCore Runtime**：无服务器 Agent 运行时在每次会话隔离微虚拟机中自动完成控制面证明，并把对应身份注入执行角色会话。
- **Amazon Bedrock AgentCore Gateway**：作为工具调用与 MCP（Model Context Protocol）流量的统一出口，每个 Gateway 实例同样拥有独立的 Workload Identity，使下游目标能分辨具体是哪一个 Gateway 转发了调用。

下面是一组典型的 CLI 创建示例，展示了如何注册组织级 SPIFFE Provider 并为 EKS 命名空间绑定模板：

```bash
# 1. 创建基于 SPIFFE 信任域的 Workload Identity Provider
aws iam create-workload-identity-provider \
  --workload-identity-provider-name corp-spiffe-provider \
  --identity-type SPIFFE \
  --trust-domain corp.example.com

# 2. 创建指向 EKS 工作负载的 Workload Identity Template
aws iam create-workload-identity-template \
  --workload-identity-provider-arn arn:aws:iam::111122223333:workload-identity-provider/corp-spiffe-provider \
  --workload-identity-template-name eks-payments-agents \
  --path-prefix "payments/prod-east" \
  --path-pattern "{clusterName}/{namespace}/{serviceAccount}"
```

### 3. 两种证明路径：平台硬绑定与 Attestation Policy

当工作负载向 STS 申请凭证时，STS 会校验模板规则与附加的 **Attestation Policy**。在策略里，安全团队可以基于账户、集群 ARN、VPC 或资源标签等经平台验证的上下文条件来限制“哪些工作负载有资格领取该身份”。如果发现某个 Agent 镜像被篡改或配置异常，管理员可以直接修改或收紧 Attestation Policy，阻断后续新凭证的签发。

## 三种凭证输出：打通 AWS、SaaS 与混合云

同一套 Workload Identity 在拿到运行时证明后，可以根据目标系统的协议要求，按需换取三种不同形态的短寿命凭证，这也是它比传统 IAM Role 更像“现代工作负载身份总线”的原因。

| 凭证类型 | 签发接口 / 机制 | 有效期范围（默认值） | 签名基础设施 | 典型目标场景 |
| :--- | :--- | :--- | :--- | :--- |
| **Role Session (SigV4)** | 平台注入 / STS 会话 | `15 分钟 – 12 小时` | AWS STS 临时凭证 | S3、KMS、DynamoDB 等 AWS 服务 |
| **JWT-SVID** | `sts:GetWebIdentityToken`（`JWT_SVID`） | `60 – 3600 秒`（默认 `300 秒`） | AWS STS 托管 OIDC 密钥 | SaaS OIDC 联合、RFC 8693 / RFC 7523 令牌交换 |
| **X.509-SVID** | `sts:GetCertificate` | `1 – 12 小时`（默认 `12 小时`） | AWS Private CA | 混合云 mTLS、内部服务网格、非 AWS API |

### 1. 访问 AWS 服务：用 `aws:OriginIdentity` 补齐策略与审计粒度

当 Agent 使用携带 Workload Identity 的 Role Session 访问 S3、KMS 或 DynamoDB 时，请求上下文中会额外附带两个全局条件键：**`aws:OriginIdentity/Subject`**（具体的 SPIFFE ID）与 **`aws:OriginIdentity/Issuer`**（Workload Identity Provider ARN）。

<figure class="fig"><img src="/images/aws-iam-agent-identity/fig02-workload-to-aws-service.avif" alt="工作负载携带 OriginIdentity 上下文访问 Amazon S3 的流程" width="1200" height="657" loading="lazy" /><figcaption>图 3：工作负载访问 AWS 服务流程——STS 校验模板规则后返回绑定工作负载身份的会话，Amazon S3 等资源策略即可基于具体 Agent 身份做细粒度鉴权（来源：AWS Security Blog）。</figcaption></figure>

在编写资源策略时，有一条**极易踩坑的安全底线**：`aws:OriginIdentity/Subject` 仅在对应的 `Issuer` 下才具有唯一性，因此策略中**必须同时校验 `aws:OriginIdentity/Issuer`**（并配合 `aws:PrincipalAccount` 限定账号边界）。如果你在 S3 Bucket Policy 里只写了 `Subject` 而漏掉 `Issuer`，不仅存在跨 Provider 碰撞风险，还会直接触发 **S3 Block Public Access** 的策略拦截。此外，当服务内部代表该工作负载继续向下游转发请求时，可结合 **`aws:ViaAWSService`** 条件键区分直接调用与服务代调场景。

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {
        "AWS": "arn:aws:iam::111122223333:role/payments-agent-shared-role"
      },
      "Action": "s3:GetObject",
      "Resource": "arn:aws:s3:::payments-ledger-prod/*",
      "Condition": {
        "StringEquals": {
          "aws:PrincipalAccount": "111122223333",
          "aws:OriginIdentity/Issuer": "arn:aws:iam::111122223333:workload-identity-provider/corp-spiffe-provider",
          "aws:OriginIdentity/Subject": "spiffe://corp.example.com/payments/prod-east/eks-core/agents/ledger-reader"
        }
      }
    }
  ]
}
```

而在审计侧，CloudTrail 事件的 `userIdentity` 块中会新增 **`userIdentity.onBehalfOf.subject`** 与 **`userIdentity.onBehalfOf.issuer`** 字段。安全团队无需再对着同一个 `payments-agent-shared-role` 猜谜，直接按 `onBehalfOf.subject` 就能检索到具体是哪一个 Agent 读了哪份账本。

### 2. 访问第三方 SaaS：JWT-SVID 与 OAuth 2.0 联合

如果 Agent 需要调用 Salesforce、GitHub、Snowflake 或其他支持 OIDC/OAuth 2.0 的外部 SaaS API，代码可以直接调用 `sts:GetWebIdentityToken`（指定 `TokenType` 为 `JWT_SVID` 与目标 `aud`）换取一个短寿命 JWT。默认有效期只有 **300 秒**（可配置范围 `60–3600` 秒），签名密钥由 AWS STS 托管并通过标准 OIDC Discovery / JWKS 端点对外发布。

<figure class="fig"><img src="/images/aws-iam-agent-identity/fig03-agent-to-saas-federation.avif" alt="AI Agent 使用 JWT-SVID 向第三方 SaaS 授权服务器换取访问令牌的流程" width="1200" height="869" loading="lazy" /><figcaption>图 4：Agent 到 SaaS 的无密钥联合认证——Agent 向 STS 申请绑定特定受众的 JWT-SVID，再依据 RFC 7523 / RFC 8693 向 SaaS 授权服务器换取短期访问令牌（来源：AWS Security Blog）。</figcaption></figure>

SaaS 授权服务器按照 **RFC 7523**（JWT 作为客户端断言或授权许可）或 **RFC 8693**（OAuth 2.0 Token Exchange）拉取 STS 公钥验签，随后下发业务所需的 SaaS Access Token。整条链路彻底消灭了长期有效的 Client Secret 或 API Key。

### 3. 访问内部非 AWS API：X.509-SVID 与双向 TLS（mTLS）

对于部署在本地数据中心、只认双向 TLS（mTLS）的传统账本系统或内部微服务网关，Agent 可以通过 `sts:GetCertificate` 申请 **X.509-SVID**（默认有效期 **12 小时**，可调范围 `1–12` 小时）。证书的 URI SAN（Subject Alternative Name）字段会写入该 Agent 的 SPIFFE ID，对端服务只需加载对应的 SPIFFE Trust Bundle 即可完成离线验签与身份授权。

<figure class="fig"><img src="/images/aws-iam-agent-identity/fig04-workload-to-non-aws-api.avif" alt="工作负载使用 AWS Private CA 签发的 X.509-SVID 通过 mTLS 访问企业数据中心内部 API" width="1200" height="775" loading="lazy" /><figcaption>图 5：工作负载访问内部非 AWS API——STS 调用 AWS Private CA 签发带 SPIFFE URI SAN 的 X.509-SVID，工作负载据此与企业数据中心服务建立 mTLS 连接（来源：AWS Security Blog）。</figcaption></figure>

## 深度评论：五个不容忽视的架构短板与现实边界

尽管“工作负载身份 + 原生 SPIFFE”的方向完全正确，但站在生产落地的角度审视这份预览版设计，仍有五个非常现实的工程边界与隐藏成本需要提前算清楚。

### 1. Agent 身份不等于用户委托：OBO 与 TIP 互斥

这是架构师最容易混淆的一点。虽然 CloudTrail 里的字段名叫 `onBehalfOf`，但 `aws:OriginIdentity` 表达的是**“代表哪一个工作负载 / Agent”**，而不是**“代表哪一位人类终端用户”**。在当前的设计边界中，工作负载自身的 OBO（On-Behalf-Of）身份上下文与端到端人类用户身份传递（Trusted Identity Propagation, TIP）是**互斥模型**——如果你的 AI Agent 需要以“张三的权限”去读取张三自己的私有文档，仅仅给 Agent 配一个 SPIFFE ID 并不够，依然必须在上层结合 IAM Identity Center 的用户委托令牌或应用层 OAuth 用户授权流。

### 2. AWS Private CA 的隐藏账单、约 1 小时启用延迟与不可吊销设计

JWT-SVID 的签名密钥由 STS 免费托管，但一旦你要启用 **X.509-SVID**，底层就必须挂载 **AWS Private CA**。对于中小团队而言，Private CA 本身存在固定的月度基座费用（通常在数百美元量级，另加每张证书的签发计费），这意味着“零成本试用 mTLS”并不成立。同时，为 Provider 配置并激活 Private CA 签发链路存在**约 1 小时的启用延迟**。更关键的是，AWS 刻意**不支持对已签发的 X.509-SVID 做 CRL/OCSP 吊销**，而是把最大有效期硬锁在 **12 小时**以内——这意味着一旦私钥意外泄露，你的止损窗口只能靠短 TTL 自然过期，无法像传统 PKI 那样即时拉黑单张证书。

### 3. JWT-SVID 不支持自定义 Session-Tag Claims

在面向外部 SaaS 做细粒度授权时，很多企业习惯在 JWT 里塞入业务属性（例如 `department`、`cost_center` 或自定义 IAM Session Tags）。然而在当前预览版中，`sts:GetWebIdentityToken` 签发的 `JWT_SVID` **不支持注入自定义 session-tag claims**。如果你的 SaaS 授权策略强依赖自定义声明而不是纯 `sub`（SPIFFE ID）路径匹配，就不得不在 SaaS 侧维护一套从 SPIFFE ID 到业务角色的映射表，或者在中间再加一层网关做声明富化。

### 4. 预览版尚未覆盖 Lambda、ECS 与原生 EC2

目前平台自动证明只覆盖了 **Amazon EKS**、**Bedrock AgentCore Runtime** 和 **Bedrock AgentCore Gateway**。现实中大量企业的异步工具执行器跑在 **AWS Lambda**、**Amazon ECS (Fargate / EC2)** 或直接部署在 **EC2** 上。在官方补齐这些计算平台的控制面证明之前，混跑架构仍然无法实现全链路统一的 `OriginIdentity` 覆盖。

### 5. CloudTrail S3 Data Events 默认关闭的审计盲点

拿到 `userIdentity.onBehalfOf.subject` 固然令人兴奋，但别忘了 **CloudTrail 默认只记录管理事件（Management Events）**。对于 AI Agent 最常触发的 `s3:GetObject`、`s3:PutObject` 或高频数据读取行为，如果安全团队没有在 CloudTrail 中显式开启 **S3 Data Events**（以及对应高吞吐日志成本预算），那么再精细的 `onBehalfOf.subject` 也不会出现在你的审计检索结果里。

## 总结：谁现在就该试用，谁应该再等等？

AWS IAM Agent and Workload Identity 是 AWS 近年来在非人类身份（NHI）治理上最务实的一次演进：它没有强迫用户重写庞大的 IAM Role 体系，而是用标准的 SPIFFE ID 作为横跨 SigV4、OIDC 与 mTLS 的统一身份锚点，补齐了多 Agent 时代最急需的调用归因能力。

如果你的 AI Agent 已经集中运行在 **EKS** 或 **Bedrock AgentCore** 上，并且正被“共享 Role 无法在 S3/KMS 隔离策略、CloudTrail 审计一团浆糊、SaaS 静态密钥满天飞”所困扰，现在就可以在非核心环境接入 **JWT-SVID** 与 `aws:OriginIdentity`；但若你的主战场仍在 **Lambda / ECS**，或者强依赖人类用户委托（TIP）与自定义 JWT Claims，那么在预览版补齐这些拼图之前，保持观望并先梳理好组织级 Trust Domain 命名规范，会是更稳妥的工程选择。

<p class="mfig-source-note"><strong>参考与延伸阅读：</strong><br />• <strong>官方公告：</strong><a href="https://aws.amazon.com/blogs/security/aws-iam-now-gives-each-ai-agent-and-workload-its-own-identity-preview/" target="_blank" rel="noopener">AWS IAM now gives each AI agent and workload its own identity (preview)</a><br />• <strong>AWS IAM 文档：</strong><a href="https://docs.aws.amazon.com/IAM/latest/UserGuide/agent-workload-identity.html" target="_blank" rel="noopener">Agent and workload identity 概览</a> · <a href="https://docs.aws.amazon.com/IAM/latest/UserGuide/agent-workload-identity-getting-started.html" target="_blank" rel="noopener">Getting Started 入门指南</a> · <a href="https://docs.aws.amazon.com/IAM/latest/UserGuide/agent-workload-identity-attestation-policies.html" target="_blank" rel="noopener">Attestation Policies 证明策略</a> · <a href="https://docs.aws.amazon.com/IAM/latest/UserGuide/agent-workload-identity-org-providers.html" target="_blank" rel="noopener">Organization-level Providers</a><br />• <strong>Amazon Bedrock AgentCore：</strong><a href="https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/runtime-workload-identity.html" target="_blank" rel="noopener">AgentCore Runtime Workload Identity</a> · <a href="https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/gateway-workload-identity.html" target="_blank" rel="noopener">AgentCore Gateway Workload Identity</a><br />• <strong>开放标准与协议规范：</strong><a href="https://github.com/spiffe/spiffe/blob/main/standards/JWT-SVID.md" target="_blank" rel="noopener">SPIFFE JWT-SVID Specification</a> · <a href="https://github.com/spiffe/spiffe/blob/main/standards/SPIFFE_Trust_Domain_and_Bundle.md" target="_blank" rel="noopener">SPIFFE Trust Domain and Bundle</a> · <a href="https://www.rfc-editor.org/rfc/rfc8693" target="_blank" rel="noopener">RFC 8693 (OAuth 2.0 Token Exchange)</a> · <a href="https://www.rfc-editor.org/rfc/rfc7523" target="_blank" rel="noopener">RFC 7523 (JWT Profile for OAuth 2.0)</a></p>
