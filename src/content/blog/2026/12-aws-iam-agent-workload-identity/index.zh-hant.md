---
title: "AWS IAM 為每個 AI Agent 賦予獨立身分：SPIFFE 預覽版架構深度評論"
description: "深度評析 AWS IAM Agent and Workload Identity（預覽版）：平台驗證的 SPIFFE ID、JWT-SVID、X.509-SVID 與 aws:OriginIdentity 如何補齊共用 Role 的稽核盲區，以及 Private CA 成本、OBO 邊界與預覽限制。"
pubDate: 2026-12-06T23:02:18+01:00
category: "Security"
tags: ["AWS IAM", "AI Agents", "SPIFFE", "Workload Identity", "CloudTrail", "Zero Trust"]
keywords: ["AWS IAM 工作負載身分", "SPIFFE", "JWT-SVID", "X.509-SVID", "aws:OriginIdentity", "CloudTrail 稽核歸因", "零信任架構", "AI 安全", "雲端資安架構師", "資安架構師"]
cardImage: "./cover.webp"
cardImageAlt: "AWS IAM Agent 與 Workload Identity 預覽版評論文章封面，標示 SPIFFE、JWT-SVID、X.509-SVID 與 CloudTrail 歸因"
readTime: "10 min read"
---

當企業開始在生產環境大規模部署 AI Agent 與自動化微服務時，AWS IAM 過去沿用十多年的「共用 IAM Role」模式正在迅速失效。無論是 EKS 上的多個 Pod，或是同一個執行環境裡動態產生的數十個研究型與維運型 Agent，只要共用同一個 Role，它們在權限邊界與稽核日誌裡就會坍縮成同一個模糊的呼叫者。AWS 近期宣布推出的 **IAM Agent and Workload Identity（預覽版）**，正是為了解決這個結構性痛點：讓計算平台直接為每個工作負載與 AI Agent 核發獨立、可驗證的 SPIFFE 身分，而不必再為每一個 Agent 複製貼上上百組幾乎一樣的 IAM Role。

<p class="mfig-source-note">原文出處：<a href="https://aws.amazon.com/blogs/security/aws-iam-now-gives-each-ai-agent-and-workload-its-own-identity-preview/">AWS IAM now gives each AI agent and workload its own identity (preview)</a>｜官方文件：<a href="https://docs.aws.amazon.com/IAM/latest/UserGuide/agent-workload-identity.html">AWS IAM Agent and Workload Identity 官方文件</a></p>

## 共用 IAM Role 的結構性盲區

在傳統的 AWS 工作負載驗證流程中，無論你使用的是 EKS IRSA（IAM Roles for Service Accounts）、EKS Pod Identity，還是綁定在執行環境上的單一 Role，**IAM 看到的最小顆粒度往往止步於 Role 本身**。這在微服務數量有限時還能靠人工拆分 Role 來勉強應付；但進入 AI Agent 時代後，這種做法會立刻撞上三個現實問題：

1. **稽核歸因失真**：當 20 個不同職責的 Agent 共用同一個 `assumed-role`，一旦發生異常的 S3 讀取或 Bedrock 模型呼叫，CloudTrail 只能告訴你「這個 Role 做了這件事」，資安團隊必須再回頭翻找 Kubernetes Pod 日誌或 Agent 追蹤紀錄，才能拼湊出究竟是哪一個執行體出的問題。
2. **橫向擴權風險**：為了讓不同 Agent 共用同一套基礎設施而不頻繁修改 IAM Role，團隊常被迫把所有 Agent 需要的權限全部塞進同一個 Role，形成事實上的超集權限。
3. **跨邊界驗證割裂**：存取 AWS 服務用的是 SigV4，呼叫第三方 SaaS 要換 OAuth JWT，對接內部非 AWS 微服務又得另外維護 mTLS 憑證或靜態 API Key——每個工作負載往往得同時管理兩三套互不相通的秘密機制。

<figure class="fig">
<img src="/images/aws-iam-agent-identity/fig01-workload-identity-components.avif" alt="AWS IAM Agent and Workload Identity 核心元件與架構總覽圖" width="1200" height="504" loading="lazy" />
<figcaption>FIG 01 // AWS IAM Agent and Workload Identity 核心架構：透過組織層級的 Workload Identity Provider 與平台證明（Attestation），為每個工作負載核發獨立的 SPIFFE 身分與多種標準憑證。（來源：AWS Security Blog）</figcaption>
</figure>

## 三種身分模型的架構對比

在 IAM Agent and Workload Identity 出現之前，企業若想在 AWS 裡實現基於 SPIFFE 或細粒度憑證的身分隔離，通常只能選擇「共用 IAM Role」或自行架設 PKI 搭配 **IAM Roles Anywhere**。把這三種模型放在一起比較，就能看清這次預覽版真正改變的地方：

<figure class="fig">
<img src="/images/aws-iam-agent-identity/fig05-identity-model-comparison.svg" alt="三種 AWS 工作負載身分模型對比：Shared IAM Role、IAM Roles Anywhere 與原生 SPIFFE Agent and Workload Identity" width="960" height="460" loading="lazy" />
<figcaption>FIG 02 // 三種身分模型對比：從共用 Role 的單一呼叫者歸因、Roles Anywhere 的自建憑證維運，演進至 AWS 原生平台驗證與 SPIFFE 身分模型。</figcaption>
</figure>

相較於 IAM Roles Anywhere 必須由企業自行維護底層 CA、信任錨點（Trust Anchor）與憑證簽發代理程式，原生 Workload Identity 將「誰是誰」的驗證責任交回給受信任的計算平台，並把身分屬性直接透傳到 IAM 策略引擎與 CloudTrail 事件中。

## 核心架構拆解：Provider、Template 與平台證明

這套新架構由三個關鍵機制組成，將「身分定義」、「環境驗證」與「權限授權」徹底解耦：

### 1. 組織層級的 `workload-identity-provider`

身分發行機構是以 AWS Organizations 為邊界建立的 `workload-identity-provider`（組織識別碼前綴為 `o-...`），負責定義整個組織的 SPIFFE Trust Domain 以及允許核發的憑證模式：

- **`SPIFFE` 模式**：支援核發標準的 `JWT_SVID` 與 `X.509-SVID`（以及 AWS SigV4 暫時性憑證）。若要核發 `X.509-SVID`，必須將 Provider 綁定至指定的 AWS Private CA。
- **`NONE` 模式**：不啟用 SPIFFE SVID 憑證簽發，僅為工作負載核發 AWS SigV4 暫時性憑證，適合只需要在 AWS 內部統一識別與稽核、暫無跨雲或第三方 mTLS/OIDC 需求的團隊。

### 2. 宣告式的 `workload-identity-template`

`workload-identity-template` 用來定義「哪個計算平台上的哪一類工作負載，會被賦予什麼樣的 SPIFFE ID 與身分屬性」。目前預覽版支援三種執行平台：

- **Amazon EKS**（依據 Namespace、ServiceAccount 與叢集脈絡）
- **Amazon Bedrock AgentCore Runtime**（針對託管的 AI Agent 執行個體）
- **Amazon Bedrock AgentCore Gateway**（針對統一代理工具呼叫的閘道層）

### 3. 平台證明（Platform Attestation）

工作負載不再需要事先持有長期密鑰或靜態 Token 來換取身分，而是由底層計算平台直接向 AWS IAM 出具加密證明：

- 在 **Amazon EKS** 上，需將 **EKS Pod Identity Agent** 升級至 `v1.5.0-eksbuild.3` 或更新版本（若使用 EKS Auto Mode，節點 AMI 版本須為 `2026-11-18` 或更新版本）。
- 在 **Bedrock AgentCore Runtime** 與 **AgentCore Gateway** 中，則由 AWS 受託管執行期在啟動與執行階段自動完成平台驗證，無須額外安裝代理程式。

## 一組 SPIFFE 身分，三種標準憑證

完成平台證明後，單一工作負載或 AI Agent 就能依目標端點的協定需求，動態取得三種不同效期與用途的憑證：

| 憑證類型 | 效期範圍（預設值） | 主要驗證協定 | 典型應用場景 |
| :--- | :--- | :--- | :--- |
| **AWS SigV4 暫時性憑證** | `15m` – `12h` | AWS Signature Version 4 | 存取 Amazon S3、DynamoDB、Bedrock 等 AWS 服務 |
| **`JWT_SVID`** | `60s` – `3600s`（預設 `300s`） | OIDC / Token Exchange（RFC 8693 / RFC 7523） | 聯邦驗證第三方 SaaS、外部 OAuth 2.0 授權伺服器 |
| **`X.509-SVID`** | `1h` – `12h`（預設 `12h`） | mTLS（雙向 TLS） | 跨雲端、地端或非 AWS 微服務之間的服務對服務加密驗證 |

### 場景一：工作負載存取 AWS 服務（SigV4 + 原始身分歸因）

當 EKS Pod 或 AgentCore 上的 Agent 呼叫 S3 或 Bedrock 時，它依然使用熟悉的 AWS SigV4 暫時性憑證；但差異在於，IAM 會在憑證脈絡中夾帶經過平台驗證的原始工作負載身分（Origin Identity），讓資源政策與 CloudTrail 能精準區分同一個 Role 底下的不同呼叫者。

<figure class="fig">
<img src="/images/aws-iam-agent-identity/fig02-workload-to-aws-service.avif" alt="工作負載透過 SigV4 暫時性憑證存取 AWS 服務並保留 SPIFFE 原始身分的流程圖" width="1200" height="657" loading="lazy" />
<figcaption>FIG 03 // 工作負載存取 AWS 服務流程：透過平台證明取得帶有 Origin Identity 脈絡的 SigV4 憑證，無須為每個 Agent 建立獨立 IAM Role 即可實現細粒度授權與稽核。（來源：AWS Security Blog）</figcaption>
</figure>

### 場景二：AI Agent 聯邦存取第三方 SaaS（`JWT_SVID`）

現代 AI Agent 經常需要代表系統呼叫 GitHub、Slack、Salesforce 或企業內部 API。過去開發者往往得在 Secrets Manager 裡為每個 Agent 塞一組長效 PAT（Personal Access Token）或 OAuth Client Secret；現在 Agent 可以直接向 IAM 請求效期僅 `300s` 的 `JWT_SVID`，透過標準的 **RFC 8693（OAuth 2.0 Token Exchange）** 或 **RFC 7523（JWT Profile for OAuth 2.0 Client Authentication）**，向支援 OIDC 聯邦的 SaaS 平台換取短期存取權杖。

<figure class="fig">
<img src="/images/aws-iam-agent-identity/fig03-agent-to-saas-federation.avif" alt="AI Agent 使用 JWT_SVID 透過 OIDC 與 RFC 8693 / RFC 7523 聯邦驗證存取外部 SaaS 的流程圖" width="1200" height="869" loading="lazy" />
<figcaption>FIG 04 // AI Agent 聯邦存取外部 SaaS：使用短效期 JWT-SVID 取代靜態 Client Secret，透過標準 OIDC 與 Token Exchange 流程取得第三方系統授權。（來源：AWS Security Blog）</figcaption>
</figure>

### 場景三：工作負載對接非 AWS API（`X.509-SVID` mTLS）

若目標是混合雲環境中的內部微服務、地端資料庫代理或尚未支援 OIDC 的非 AWS API，工作負載則可請求由 AWS Private CA 簽發的 `X.509-SVID`，直接以標準 SPIFFE mTLS 建立雙向驗證通道。

<figure class="fig">
<img src="/images/aws-iam-agent-identity/fig04-workload-to-non-aws-api.avif" alt="工作負載使用 X.509-SVID 憑證透過 mTLS 驗證存取非 AWS API 的流程圖" width="1200" height="775" loading="lazy" />
<figcaption>FIG 05 // 跨邊界 mTLS 驗證：工作負載取得由 AWS Private CA 簽發的短效期 X.509-SVID，與非 AWS API 端點建立標準 SPIFFE mTLS 連線。（來源：AWS Security Blog）</figcaption>
</figure>

## 策略控制、CLI 操作與 CloudTrail 稽核

在策略寫法上，IAM 新增了兩個核心條件鍵來捕捉平台驗證後的身分來源：

- **`aws:OriginIdentity/Subject`**：代表工作負載或 Agent 的 SPIFFE ID（例如 `spiffe://example.org/ns/agents/sa/billing-bot`）。
- **`aws:OriginIdentity/Issuer`**：代表核發該身分的 Workload Identity Provider。
- **`aws:ViaAWSService`**：當請求經由受信任的 AWS 服務代表轉發時，可搭配此條件鍵區分直接呼叫與服務中介呼叫。

實務上有一條極為關鍵的規則：在撰寫 S3 Bucket Policy 或跨帳號 Resource Policy 時，**務必將 `aws:OriginIdentity/Subject` 與 `aws:PrincipalAccount` 條件鍵搭配使用**。原因是 S3 Block Public Access 會檢查資源政策是否限制了主體範圍；如果只寫 `OriginIdentity` 而未明確限定 `aws:PrincipalAccount`，系統可能會認定該政策未封閉外部帳號存取風險，進而被 S3 Block Public Access 攔截。

在控制平面設定上，管理員會先透過 AWS CLI 建立組織層級的 Provider 與樣板，並將證明策略套用至對應的 EKS 叢集或 AgentCore 環境：

```bash
# 1. 建立支援 SPIFFE 憑證的組織層級 Workload Identity Provider
aws iam create-workload-identity-provider \
  --organization-id o-example12345 \
  --trust-domain prod.agents.internal \
  --spiffe-mode SPIFFE \
  --private-ca-arn arn:aws:acm-pca:us-east-1:111122223333:certificate-authority/abc-123

# 2. 建立對應 EKS 工作負載的 Workload Identity Template
aws iam create-workload-identity-template \
  --provider-arn arn:aws:iam::111122223333:workload-identity-provider/o-example12345 \
  --template-name eks-agent-template \
  --platform EKS

# 3. 驗證工作負載身分組態與已核發的 SVID 狀態
aws iam get-workload-identity-provider \
  --workload-identity-provider-arn arn:aws:iam::111122223333:workload-identity-provider/o-example12345
```

當這組機制運作起來後，CloudTrail 日誌的 `userIdentity` 區塊會自動帶出獨立的歸因欄位：

```json
"userIdentity": {
  "type": "AssumedRole",
  "arn": "arn:aws:sts::111122223333:assumed-role/shared-agent-role/session",
  "onBehalfOf": {
    "subject": "spiffe://prod.agents.internal/ns/finance/sa/invoice-agent",
    "issuer": "arn:aws:iam::111122223333:workload-identity-provider/o-example12345"
  }
}
```

即使底層仍然共用 `shared-agent-role`，資安團隊也能直接在 CloudTrail 中透過 `userIdentity.onBehalfOf.subject` 與 `userIdentity.onBehalfOf.issuer` 精準鎖定發起呼叫的單一 Agent。

## 架構師視角：五個必須正視的現實限制與評論

雖然 AWS 終於補齊了原生 SPIFFE 與工作負載細粒度歸因的最後一塊拼圖，但從生產環境落地的角度審視，這份預覽版仍有五個不容忽視的架構限制與隱藏成本：

### 1. Agent 身分不等於使用者授權（OBO 與 TIP 互斥）

許多團隊容易把「每個 Agent 都有獨立 SPIFFE ID」誤解為「Agent 可以自動繼承人類使用者的權限」。事實上，Workload Identity 解決的是**軟體執行體的身分識別（Workload Authentication）**，而不是**終端使用者的授權委派**。在目前的架構設計中，代表人類使用者行事的 On-Behalf-Of（OBO）機制與 AWS 的 Trusted Identity Propagation（TIP）之間存在互斥邊界；若你的場景需要「張三透過 Agent A 只能查張三自己的資料」，你依然需要應用層或 OAuth 授權層的 Token 傳遞設計，不能單靠 `aws:OriginIdentity` 解決。

### 2. AWS Private CA 的隱藏費用、約 1 小時啟用延遲與不可撤銷設計

一旦你在 Provider 中選擇 `SPIFFE` 模式並打算使用 `X.509-SVID`，就必須串接 **AWS Private CA**。這不僅意味著一筆可觀的固定月租與憑證簽發成本（對於只需短效期測試或中小型叢集的團隊並不友善），在建立 Private CA 與 Provider 信任鏈時，還會面臨**約 1 小時的啟用等待延遲**。更重要的是，`X.509-SVID` **不支援傳統的 CRL 或 OCSP 憑證撤銷機制**——AWS 是刻意透過強制 `1h` 至 `12h` 的短效期來限制憑證外洩的爆炸半徑。這代表工作負載端必須具備健全的自動輪換邏輯，一旦輪換管線卡住，服務就會準時斷線。

### 3. `JWT_SVID` 目前不支援自訂 `session-tag` claims

在企業級 SaaS 整合或自建 API Gateway 場景中，開發者常習慣在 JWT 中夾帶自訂的 `session-tag` claims（例如 `department`、`cost-center` 或 `tenant-id`），讓下游服務直接依據 Token 內容執行屬性基礎存取控制（ABAC）。目前預覽版核發的 `JWT_SVID` 尚未支援注入自訂 `session-tag` claims，這意味著下游系統若需要額外的業務脈絡，仍得自行反查對應表，或等待後續版本補齊。

### 4. 預覽版尚未涵蓋 Lambda、ECS 與 EC2

這波預覽版的平台證明僅支援 **Amazon EKS**、**Bedrock AgentCore Runtime** 與 **Bedrock AgentCore Gateway**。對於大量跑在 **AWS Lambda**、**Amazon ECS** 或傳統 **EC2** 上的自動化腳本與微服務而言，現階段完全無法直接使用這套原生 Workload Identity 機制。多數企業在混合計算環境下，短期內仍得維持「EKS/AgentCore 用新機制、ECS/Lambda 維持舊 IAM Role」的雙軌治理。

### 5. CloudTrail S3 Data Events 預設未開啟的稽核盲點

這是資安團隊最容易踩中的盲點：就算你把 `workload-identity-provider`、`aws:OriginIdentity/Subject` 條件鍵與 CloudTrail 設定全部打通，**CloudTrail 預設只記錄管理事件（Management Events），並不記錄 S3 Data Events**。如果某個 AI Agent 透過共用的 Role 讀取了敏感 S3 儲存桶裡的機密文件，只要你沒有針對該儲存桶額外開啟並付費啟用 S3 Data Events，`onBehalfOf.subject` 再精準也無從記錄起——最核心的資料外洩軌跡在日誌裡依然是一片空白。

## 總結：值得早期佈局，但需先盤點成本與邊界

AWS IAM Agent and Workload Identity（預覽版）代表 AWS 正式把 SPIFFE 標準納入原生 IAM 控制平面，對於正在 EKS 與 Bedrock AgentCore 上規模化運行 AI Agent 的團隊而言，它確實大幅降低了管理上百個重複 IAM Role 的心智負擔，並首度讓 CloudTrail 具備了單一 Agent 層級的原生歸因能力。

但在決定導入之前，架構師仍應先釐清兩個現實問題：你的場景是否真的需要自帶 AWS Private CA 成本的 `X.509-SVID`（還是僅需 `NONE` 模式的 SigV4 或單純的 `JWT_SVID`），以及你是否已經補齊 CloudTrail Data Events 與人類使用者授權（OBO）的邊界設計。看清這些前提，這套機制才會成為零信任架構的助力，而不是另一組複雜的基礎設施債。

<p class="mfig-source-note">參考與原始資料：
<a href="https://aws.amazon.com/blogs/security/aws-iam-now-gives-each-ai-agent-and-workload-its-own-identity-preview/">AWS Security Blog 原文公告</a>｜
<a href="https://docs.aws.amazon.com/IAM/latest/UserGuide/agent-workload-identity.html">IAM User Guide 總覽</a>｜
<a href="https://docs.aws.amazon.com/IAM/latest/UserGuide/agent-workload-identity-getting-started.html">Getting Started 入門指南</a>｜
<a href="https://docs.aws.amazon.com/IAM/latest/UserGuide/agent-workload-identity-attestation-policies.html">Attestation Policies 證明策略</a>｜
<a href="https://docs.aws.amazon.com/IAM/latest/UserGuide/agent-workload-identity-provider.html">Organization Provider 設定</a>｜
<a href="https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/runtime.html">Bedrock AgentCore Runtime</a>｜
<a href="https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/gateway.html">Bedrock AgentCore Gateway</a>｜
<a href="https://spiffe.io/docs/latest/spiffe-about/spiffe-concepts/#jwt-svid">SPIFFE JWT-SVID 規範</a>｜
<a href="https://spiffe.io/docs/latest/spiffe-about/spiffe-concepts/#trust-domain">SPIFFE Trust Domain &amp; Bundle</a>｜
<a href="https://datatracker.ietf.org/doc/html/rfc8693">RFC 8693 (OAuth 2.0 Token Exchange)</a>｜
<a href="https://datatracker.ietf.org/doc/html/rfc7523">RFC 7523 (JWT Profile for OAuth 2.0)</a></p>
