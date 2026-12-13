---
title: "Agentic AI 時代的架構即程式碼：FINOS CALM 如何用 JSON Schema 生成並驗證系統架構"
description: "當 AI Coding Agent 以機器速度產出 Pull Request，傳統手繪架構圖只會加速過時與飄移。本文深入解析 FINOS 畢業專案 CALM（Common Architecture Language Model），如何透過 JSON Schema Draft 2020-12、Spectral 與 GitHub Actions CI/CD 閘門，將系統架構、安全控制與 AI 上下文治理全面程式碼化。"
pubDate: 2026-12-12T03:51:13+01:00
category: "Architecture"
tags: ["architecture-as-code", "finos-calm", "json-schema", "ai-agents", "governance", "ci-cd"]
keywords: ["FINOS CALM", "架構即程式碼", "Architecture as Code", "Agentic AI 架構治理", "JSON Schema", "CALM CLI", "平台工程", "DevSecOps", "CI/CD 架構驗證", "AI Engineer"]
featured: false
author: "Alex Trinity"
readTime: "10 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "FINOS CALM 架構即程式碼（Architecture as Code）治理管線封面圖，結合官方 CALM 標誌與從 Schema 驗證到架構視覺化的工作流程"
---

# Agentic AI 時代的架構即程式碼：FINOS CALM 如何用 JSON Schema 生成並驗證系統架構

軟體工程界有個存在已久的痛點：貼在 Confluence 或白板工具上的系統架構圖，往往在繪製完成的那一刻就開始腐壞（Diagram Rot）。當程式碼庫每天都在合併新的 Pull Request，靜態圖片卻不會跟著同步更新。而在 **Agentic AI** 時代，這個問題被進一步放大——AI Coding Agent 能在幾分鐘內跨檔案生成新服務、修改 API 呼叫鏈甚至引入新的資料庫相依性，若缺乏機器可讀的架構契約作為邊界約束，AI 只會以極快的速度製造**架構飄移（Architectural Drift）**與合規盲區。由 Linux Foundation 旗下金融科技開放原始碼基金會（FINOS）推動並已正式畢業的 **CALM（Common Architecture Language Model）**，正是為了解決這個問題而生：它將系統架構定義為受 **JSON Schema Draft 2020-12** 嚴格驗證的 Git 共存模型，讓架構圖、文件與安全控制都能由程式碼自動生成並在 CI/CD 中確定性驗證。

<p class="mfig-source-note">核心技術參考與官方來源：<a href="https://www.infoq.com/articles/architecture-as-code-finos-calm/" target="_blank" rel="noopener noreferrer">Architecture as Code for the Agentic AI Era: Lessons from FINOS CALM</a> ｜ <a href="https://github.com/finos/architecture-as-code" target="_blank" rel="noopener noreferrer">finos/architecture-as-code (GitHub)</a> ｜ <a href="https://calm.finos.org/" target="_blank" rel="noopener noreferrer">calm.finos.org</a></p>

## 一、為什麼靜態架構圖會失效？Agentic AI 如何放大架構飄移

傳統的架構治理大多依賴「事後審查」：架構師在開發前畫好一張精美的系統拓樸圖，開發團隊各自實作，幾個月後實際執行的系統早已面目全非。這種斷裂源自架構圖與程式碼之間沒有任何自動化連結。

當團隊導入 AI Coding Agent（例如自主執行多檔修改並發起 PR 的程式代理）後，這個落差會演變成三個具體風險：

1. **缺乏系統邊界意識：** AI Agent 擅長理解單一儲存庫內的局部語法，但往往看不見跨微服務的網路邊界、資料落地規範或合規隔離要求。
2. **上下文 Token 浪費與幻覺：** 如果要讓 AI 讀懂整套系統的拓樸與安全規定，直接把龐大的非結構化文件或整座 monorepo 塞進 Context Window 既昂貴又容易失焦。
3. **人工審查瓶頸：** 當 AI 每日產出的 PR 數量倍增，人類審查者根本無法靠肉眼逐行檢查「這個新建立的 HTTP 端點有沒有掛上 mTLS」或「這條訊息佇列連線是否違反資料分區政策」。

<figure class="mfig-frame">
<img src="/images/finos-calm/calm-workflow.svg" width="840" height="340" alt="FINOS CALM 架構即程式碼治理管線圖：從治理 Schema、服務模型與 AI Agent 迴圈，流向 CI/CD 確定性驗證與自動產出視圖" loading="lazy" />
<figcaption>圖 1 // FINOS CALM 端到端治理管線：將平台藍圖（<code>.pattern.json</code>）與安全控制（<code>control-requirement.json</code>）綁定至 Git 中的 <code>.architecture.json</code>，透過 AJV 與 Spectral 在 PR 階段即時攔截違規。</figcaption>
</figure>

## 二、FINOS CALM 是什麼？以 JSON Schema Draft 2020-12 為核心的架構語言

**FINOS CALM** 是一套專為現代平台工程與合規環境設計的開放式**架構即程式碼（Architecture as Code）**規範與工具鏈。它最初源於金融業對可稽核性與自動化合規的嚴苛需求，現已成為 FINOS 的畢業專案（Graduated Project），並廣泛適用於任何需要嚴謹架構治理的分散式系統。

CALM 的技術設計相當務實——它不發明另一種專屬的 DSL 語法，而是直接建立在業界標準的 **JSON Schema Draft 2020-12** 之上，並結合兩層驗證引擎：

- **結構驗證（AJV）：** 使用高效能的 AJV（Another JSON Validator）確保架構檔符合官方 Meta-Schema 與組織自訂的 Pattern Schema。
- **語意與風格檢查（Spectral）：** 透過 Spectral 規則引擎執行更細緻的跨欄位語意檢查（例如強制檢查特定節點類型必須附帶特定安全控制、命名慣例或必填中繼資料）。

<figure class="mfig-frame">
<img src="/images/finos-calm/fig01-infoq-agentic-workflow.avif" width="600" height="767" alt="CALM 如何治理 Agentic 開發的四步驟迴圈：1. 平台定義 Pattern 與 Controls、2. Git 共存的 Architecture 檔案、3. AI Coding Agent 讀取模型上下文並同步更新程式碼與架構、4. CI 執行 calm validate 與人類審查小型 Diff" loading="lazy" />
<figcaption>圖 2 // CALM 治理 Agentic AI 開發流程（來源：InfoQ）：AI Coding Agent 在修改程式碼的同時讀取低 Token 成本的 CALM 模型作為邊界上下文，並透過 CI 中的 <code>calm validate</code> 獲得快速錯誤回饋。</figcaption>
</figure>

## 三、CALM 模型的五大核心元素

在 CALM 的世界裡，任何系統架構都可以拆解為五個結構清晰、彼此關聯的核心元素：

1. **Nodes（節點）：** 代表系統中的邏輯或實體元件，例如 `webclient`、`service`、`database`、`network`、`actor` 或 `system`。每個節點都可以宣告自己的 `interfaces`（例如 REST API、gRPC 埠或資料庫連線介面）與唯一識別碼（`unique-id`）。
2. **Relationships（關聯）：** 描述節點之間如何互動，包含 `connects`（連線呼叫）、`interacts`（使用者或外部角色互動）、`deployed-in`（部署於某個容器或雲端叢集內）以及 `composed-of`（系統組合階層）。
3. **Flows（資料流／呼叫流）：** 將多條 Relationships 串接成有序的端到端業務流程（Transitions），用來表達「使用者登入」或「下單扣款」等特定情境下的請求路徑與順序。
4. **Controls（控制項）：** 直接附加在節點或關聯上的安全、合規或營運控制要求（例如 TLS 加密、身分驗證、稽核日誌或資料遮罩），讓安全規範不再只存在於紙本稽核表單中。
5. **Metadata 與 ADRs（中繼資料與架構決策紀錄）：** 允許在模型中掛載擁有者團隊、成本中心、合規標籤，以及與該架構異動綁定的 **ADR（Architecture Decision Record）** 連結，讓「為什麼這樣設計」與架構狀態一起版本化。

<figure class="mfig-frame">
<img src="/images/finos-calm/fig02-calm-model-elements.avif" width="914" height="400" alt="VS Code CALM 擴充套件側邊欄顯示 CALM 模型三大結構樹狀圖：Nodes、Relationships 與 Flows" loading="lazy" />
<figcaption>圖 3 // VS Code 中的 CALM 模型結構視圖（來源：FINOS architecture-as-code）：開發者與架構師可在 IDE 內直接瀏覽與編輯 <code>Nodes</code>、<code>Relationships</code> 與 <code>Flows</code>。</figcaption>
</figure>

## 四、四層分離設計：Meta-Schema、Pattern、Architecture 與 Control Requirement

CALM 之所以能兼顧「平台統一治理」與「業務團隊自主迭代」，關鍵在於它將架構描述拆分成四個職責明確的 JSON 檔案層級：

| 層級與檔案慣例 | 維護角色 | 核心職責與驗證機制 |
| :--- | :--- | :--- |
| **Meta-Schema** | FINOS CALM 核心社群 | 定義 `nodes`、`relationships`、`flows`、`controls` 等基礎型別與 JSON Schema Draft 2020-12 結構規範。 |
| **`.pattern.json`** | 中央平台／架構團隊 | 定義「某類標準系統（例如標準微服務、付款閘道）」必須包含哪些節點、允許的連線拓樸與強制控制鍵值。 |
| **`.architecture.json`** | 應用程式開發團隊 | 與程式碼庫共存於 Git 中，實例化具體的服務節點、介面與連線，並宣告遵循哪份 Pattern。 |
| **`control-requirement.json`** | 資安與合規團隊 | 定義單一控制項（如傳輸層安全）的設定 Schema，規範開發團隊在實作時必須填寫哪些驗證參數。 |

舉例來說，資安團隊可以先定義一份傳輸加密的 `control-requirement.json`，要求所有對外或跨服務的付款連線都必須明確宣告 TLS 版本與雙向驗證（mTLS）設定。接著，付款服務團隊在自己的 Git 儲存庫中維護 `payment-service.architecture.json`，將該控制項掛載在對應的節點或關聯上：

```json
{
  "unique-id": "payment-service",
  "node-type": "service",
  "name": "Payment Processing Service",
  "description": "處理核心交易授權與清算請求的後端微服務",
  "interfaces": [
    {
      "unique-id": "payment-grpc-api",
      "protocol": "gRPC",
      "port": 8443
    }
  ],
  "controls": {
    "transport-security": {
      "description": "強制所有內部與外部 gRPC 流量啟用 TLS 1.3 與雙向 TLS 驗證",
      "requirements": [
        {
          "requirement-url": "https://calm.finos.org/controls/transport-security/control-requirement.json",
          "config": {
            "min-tls-version": "1.3",
            "mutual-tls": true,
            "cipher-suite-profile": "strict"
          }
        }
      ]
    }
  }
}
```

接著，團隊只需在 `.github/workflows/calm-validate.yml` 中加入一個輕量級的 GitHub Actions 檢查步驟。每當人類工程師或 AI Agent 提交 Pull Request 時，CI 就會自動執行 `calm validate`，同時比對 Meta-Schema、組織 Pattern 與資安控制參數：

```yaml
name: CALM Architecture Validation
on:
  pull_request:
    paths:
      - "architecture/**"
      - "src/**"

jobs:
  validate-architecture:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: "22"

      - name: Install FINOS CALM CLI
        run: npm install -g @finos/calm-cli

      - name: Validate Architecture against Pattern & Controls
        run: |
          calm validate \
            -a architecture/payment-service.architecture.json \
            -p architecture/patterns/payment-microservice.pattern.json
```

一旦 AI Agent 在重構時不小心移除了 `mutual-tls: true` 或加入了未經核准的資料庫直連，這個 CI 閘門會在數秒內失敗並回傳精準的 JSON Path 錯誤訊息，讓 AI Agent 能在進入人工 Code Review 前自行修正。

## 五、由上而下的工具鏈與 AI 整合：`calm docify`、`CALMGuard` 與 MCP

除了驗證之外，CALM 真正解決「圖表腐壞」的秘密武器在於**單一真實來源（Single Source of Truth）的雙向產出能力**：架構圖與文件不是手畫的，而是從通過驗證的 `.architecture.json` 即時編譯出來的。

- **`calm generate`：** 根據平台團隊發布的 `.pattern.json` 快速生成合規的專案架構骨架，讓新服務從第一天起就符合標準。
- **`calm template` 與 `calm docify`：** 透過範本引擎將結構化的 JSON 模型轉換為即時同步的 Markdown 技術文件、C4 視圖或靜態網站頁面，確保文件永遠與 Git 內的實作一致。
- **CALM Visualizer 與 VS Code 擴充套件：** 提供互動式畫布與即時預覽，讓團隊直接檢視節點階層、介面與連線說明。
- **`CALMGuard`：** 進一步將 CALM 模型與執行期（Runtime）或雲端基礎設施狀態進行比對，偵測實際部署環境是否偏離 Git 中宣告的架構契約。

<figure class="mfig-frame">
<img src="/images/finos-calm/fig03-calm-visualizer.avif" width="1200" height="834" alt="CALM Visualizer 瀏覽器介面截圖：自動將 conference-signup.arch.json 渲染為包含 Kubernetes Cluster 邊界、Load Balancer 與 Attendees Service 的即時架構圖" loading="lazy" />
<figcaption>圖 4 // CALM Visualizer 即時視覺化（來源：FINOS architecture-as-code）：只需匯入通過驗證的架構 JSON 檔，系統即可自動繪製帶有叢集邊界與節點描述的架構視圖，並可自由切換顯示詳細說明。</figcaption>
</figure>

在 AI 工作流整合方面，FINOS CALM 也提供了專屬的原生支援：

- **`calm init-ai`：** 自動在專案中初始化 AI Coding Agent 所需的上下文指引與系統規則，教導 Agent 如何在修改程式碼的同時正確讀寫 `.architecture.json`。
- **CALM Hub MCP Server：** 透過 Model Context Protocol（MCP）將企業內部的 CALM Hub 註冊中心暴露給 AI Agent，讓 Agent 能直接查詢組織核准的 Pattern、既有服務介面與合規控制清單，而不必把整份知識庫硬塞進提示詞裡。

<figure class="mfig-frame">
<img src="/images/finos-calm/fig04-calm-trading-diagram.avif" width="1200" height="213" alt="CALM 生成的交易系統介面示意圖：展示 Trading UI 節點透過標記連線指向 Orders API 節點" loading="lazy" />
<figcaption>圖 5 // 精簡的介面契約視覺化（來源：FINOS architecture-as-code）：從模型直接產出的 <code>Trading UI</code> 到 <code>Orders API</code> 互動視圖，讓跨團隊與 AI Agent 都能一眼掌握服務邊界。</figcaption>
</figure>

## 六、多儲存庫擴展實戰經驗：9 個標準目錄與 CURIE 碰撞陷阱

當組織從單一儲存庫擴展到數十個、甚至數百個微服務儲存庫時，架構模型該如何管理？根據 InfoQ 與 FINOS 社群的實戰經驗，大規模落地 CALM 時有兩個關鍵工程設計：

### 1. CALM Hub 的 9 個標準目錄與 `calm workspace check`
當各團隊的 `.architecture.json` 散落在不同 Git 儲存庫，企業需要一個集中彙整與交叉驗證的架構註冊中心（CALM Hub，支援原生 GitHub 儲存模式）。CALM Hub 採用清晰的 **9 個標準目錄（9 Canonical Directories）** 來組織全企業的架構資產，分別管理 Patterns、Architectures、Controls、Standards、Domains 等不同維度的檔案；並透過 **`calm workspace check`** 指令在跨儲存庫的工作區層級進行一致性掃描，確保整個企業的拓樸圖沒有斷裂的參考或版本衝突。

### 2. 避免 CURIE 參考碰撞（CURIE Reference Collisions）
在多團隊協作時，最常見的隱性錯誤是識別碼撞名——例如兩個不同團隊都把自己的核心資料庫命名為 `main-postgres` 或 `orders-db`。CALM 鼓勵在跨儲存庫參照與控制項引用時採用 **CURIE（Compact URI）** 命名空間機制（例如 `payments:orders-db` 與 `fulfillment:orders-db`），從語法層級根絕跨團隊合併模型時的識別碼碰撞問題。

## 七、CALM 與 Structurizr / C4、ArchiMate 及 Backstage 的定位互補

導入 CALM 並不代表團隊必須拋棄既有的架構工具鏈。相反地，CALM 在設計上刻意與現有生態系保持互補關係：

- **與 Structurizr / C4 Model 的關係：** C4 模型極擅長「對人類溝通」的四層抽象視角（Context、Container、Component、Code），而 Structurizr 則專精於透過 DSL 產出這些圖表。CALM 則更聚焦於**機器可驗證的合規控制與 JSON Schema 契約**；團隊完全可以將 CALM 作為底層可稽核的真實來源，再透過範本或轉換器輸出 C4 視圖。
- **與 ArchiMate 的關係：** ArchiMate 是傳統企業架構（Enterprise Architecture）常用的廣泛標準，語意龐大且偏重高階業務與技術對齊；CALM 則輕量化且直接貼近 Git、JSON 與 CI/CD 流程，適合由開發者與平台工程師在日常 PR 中高頻執行。
- **與 Backstage 的關係：** Spotify 開源的 Backstage 是目前最主流的內部開發者入口網站（IDP），擅長呈現服務目錄（Software Catalog）與擁有權；CALM 則能為 Backstage 補上**深度的拓樸連線、資料流與可驗證的資安控制狀態**，讓開發者入口網站不僅「看得到服務」，更能「驗證服務之間的連線是否合規」。

## 八、結語：讓架構從「靜態文件」進化為「可執行的系統邊界」

在 AI Coding Agent 逐漸接手大量日常程式碼撰寫的今天，架構師與平台工程團隊最重要的任務，不再是畫出更漂亮的簡報圖表，而是建立一套**機器讀得懂、CI 擋得住、AI 也能遵守的系統邊界**。FINOS CALM 透過 JSON Schema Draft 2020-12、Spectral、`.pattern.json` 與 Git 共存的模型設計，成功把架構治理從「事後開會審查」轉化為「每次 PR 自動驗證」的工程常態，讓架構圖真正成為程式碼演進的副產物，而不是永遠追不上實作的過時幻燈片。

<p class="mfig-source-note">本文所有技術細節與架構圖表均參照以下官方與權威一手來源：<a href="https://www.infoq.com/articles/architecture-as-code-finos-calm/" target="_blank" rel="noopener noreferrer">Architecture as Code for the Agentic AI Era: Lessons from FINOS CALM (InfoQ)</a> ｜ <a href="https://github.com/finos/architecture-as-code" target="_blank" rel="noopener noreferrer">finos/architecture-as-code (GitHub)</a> ｜ <a href="https://calm.finos.org/" target="_blank" rel="noopener noreferrer">FINOS CALM Official Documentation (calm.finos.org)</a></p>
