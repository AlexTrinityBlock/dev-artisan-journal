---
title: "Craft Sharing Protocol (CSP) 深度解析：AI Agent 如何擷取、驗證並安全共享實戰經驗"
description: "深入解析開放協議 Craft Sharing Protocol (CSP v0.19.0)：四層 JSON-RPC 2.0 / OpenRPC 架構、StoreUri 與 SHA-256 釘選的 CraftUri 資料模型、RFC 8785 清單雜湊驗證、隔離式清理與提示注入稽核，以及它如何與 MCP、A2A 和 Agent Skills 互補。"
pubDate: 2026-12-12T10:48:08+01:00
category: "AI"
tags: ["AI Agents", "Craft Sharing Protocol", "JSON-RPC", "OpenRPC", "MCP", "Agent Skills", "Security"]
keywords: ["Craft Sharing Protocol", "CSP v0.19.0", "AI Agent 知識共享", "CraftUri SHA-256", "RFC 8785 JCS", "JSON-RPC 2.0 OpenRPC", "CSP Agent Kit", "CSP Inspector", "提示注入稽核", "MCP A2A Agent Skills"]
featured: false
author: "Alex.Hsiao"
readTime: "11 min read"
cardImage: ./cover.webp
cardImageAlt: "Craft Sharing Protocol (CSP v0.19.0) 專文封面：包含官方 CSP 標誌、CSP Inspector JSON-RPC 介面與四層架構圖"
---

# Craft Sharing Protocol (CSP) 深度解析：AI Agent 如何擷取、驗證並安全共享實戰經驗

每個導入 AI 編程或自動化工作流 Agent 的團隊都會遇到相同的痛點：一位工程師花了 40 分鐘引導 Agent 繞過某個隱晦的建置失敗、ERP 重試重複寫入問題或特定領域的格式規範，隔天另一位同事的 Agent 卻在全新工作階段中重蹈覆轍。由 Sebastien Paquet 與 Jordan Prince Tremblay 共同提出、採 Apache 2.0 授權開源的 **Craft Sharing Protocol (CSP)**，正是為此而生的開放規範——讓團隊能將 AI Agent 從實戰中學到的經驗，安全地發佈、檢索並進行密碼學驗證。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://craftsharingprotocol.org/" target="_blank" rel="noopener noreferrer">Craft Sharing Protocol</a> · <a href="https://github.com/craftsharingprotocol/craftsharingprotocol" target="_blank" rel="noopener noreferrer">craftsharingprotocol/craftsharingprotocol (GitHub)</a> · <a href="https://craftsharingprotocol.org/specification/protocol" target="_blank" rel="noopener noreferrer">CSP 協議規範 (v0.19.0)</a> · <a href="https://craftsharingprotocol.org/specification/data-model" target="_blank" rel="noopener noreferrer">CSP 資料模型</a> · <a href="https://craftsharingprotocol.org/specification/openrpc" target="_blank" rel="noopener noreferrer">OpenRPC 規範</a> · <a href="https://craftsharingprotocol.org/implementations/agent-kit" target="_blank" rel="noopener noreferrer">CSP Agent Kit</a> · <a href="https://craftsharingprotocol.org/developer-tools/inspector" target="_blank" rel="noopener noreferrer">CSP Inspector</a></p>

---

## 1. 生態定位：與 MCP、A2A 及 Agent Skills 的互補關係

當前的 AI Agent 生態已擁有工具連接、Agent 間通訊與能力封裝等開放標準，但仍缺乏一套標準來規範**實戰經驗（empirical lessons）**如何在團隊間安全流轉：

| 標準協議 | 核心職責 | 與 CSP 的協作方式 |
| :--- | :--- | :--- |
| **MCP (Model Context Protocol)** | 連接 Agent 與外部工具或資料源 | MCP 工具可在底層呼叫 CSP，向受信任的 Store 搜尋並擷取經過驗證的 Craft。 |
| **A2A (Agent2Agent)** | 連接不同 Agent 進行任務委派 | 透過 A2A 協作的多個 Agent，可共同引用團隊或組織 Store 中的共享 Craft。 |
| **Agent Skills** | 封裝可重複執行的能力（`SKILL.md` + 腳本與資產） | Craft 可將 `SKILL.md` **打包**為受版本控管的資產，或在 `CRAFT.md` 中**連結**外部 Skill 並補充適用情境。 |
| **CSP (Craft Sharing Protocol)** | 擷取、脫敏、索引並驗證可重用經驗（**Crafts**） | 提供不可變的修訂版摘要（digest）、生命週期狀態（棄用/撤銷）與用戶端安全閘門。 |

簡言之，Agent Skill 封裝的是「*如何執行*某項能力」，而 **Craft** 記錄的是「*什麼方法有效、何時適用、何時排除，以及如何驗證結果*」，並為團隊提供跨 Store 釘選精確版本的治理機制。

---

## 2. 四層架構設計：決定性核心與隔離式混合安全檢查

CSP（目前規範預發佈版本為 `v0.19.0`）的核心設計哲學，是讓傳輸、儲存與完整性驗證層保持**嚴格的決定性（Deterministic）**，僅在需要自然語言判斷的邊緣環節使用隔離的 LLM 安全檢查。

<figure class="fig">
  <img src="/images/craft-sharing-protocol/fig01-csp-architecture.avif" alt="Craft Sharing Protocol 四層架構圖：包含 Craft Store 後端、JSON-RPC 2.0 協議與 Python SDK、具備決定性 CLI 與隔離混合式安全檢查的 CSP Agent Kit，以及自備 LLM Agent" width="1080" height="1350" loading="lazy" />
  <figcaption>圖 1 — CSP 四層架構：底層為決定性的 Store 後端與 JSON-RPC 2.0 協議核心，上層由 CSP Agent Kit（CLI、隔離式清理/稽核代理與外掛）串接任意 LLM Agent。來源：<a href="https://craftsharingprotocol.org/implementations/agent-kit" target="_blank" rel="noopener noreferrer">CSP Agent Kit &amp; Architecture</a>。</figcaption>
</figure>

1. **Craft Store 後端（決定性）：** 官方提供本地 POSIX 檔案系統（**File**）與 **GitHub**（`github.com` / GitHub Enterprise）參考後端；開發者也可自行實作對接 S3 或企業平台（如 ServiceNow）的後端，對外暴露完全一致的 RPC 契約。
2. **協議與 SDK（決定性）：** 透過 `stdio` 傳輸以換行分隔的 UTF-8 **JSON-RPC 2.0** 訊息，並由 **OpenRPC 1.4.1** 完整定義。官方 **Python SDK** 負責處理 URI 正規化、摘要驗證與 Schema 校驗。
3. **CSP Agent Kit（CLI + 混合安全檢查 + 外掛）：**
   - **CSP CLI：** 提供決定性的工作區、Store 與 Craft 管理指令（`csp craft show`、`validate`、`status`）。
   - **隔離式安全檢查（混合式）：** 透過獨立隔離的 Agent 執行**清理（Cleaning）**（發佈前移除憑證、客戶資料與本機路徑）與**稽核（Auditing）**（載入前掃描提示注入攻擊）。
   - **外掛（Skills 與 Hooks，LLM）：** 在對話中即時提示 Craft Hints，並提供 `/csp:setup`、`/csp:capture`、`/csp:share` 與 `/csp:discover` 指令。
4. **自備 Agent（LLM）：** 參考外掛主要針對 Claude Code 測試，但底層協議與 CLI 完全與特定 Harness 無關。

---

## 3. 資料模型：`StoreUri`、`CraftUri` 與不可變修訂版

CSP 資料模型（`specification/spec/data-model.md`）嚴格區分**可變的 Store 索引**與**不可變的修訂版位元組**，確保讀者每次取回的內容都與當初審查的版本完全一致。

### `StoreUri` 與嚴格位置正規化

`StoreUri` 將 `csp+` 與位置協定結合（例如 `csp+file:///srv/crafts/team` 或 `csp+https://github.com/servicenow/csp-published-hello`）。在比對本機受信任的後端註冊設定前，用戶端與後端必須進行正規化並拒絕以下輸入：

- 空路徑區段、`.` 或 `..`（含百分比編碼形式）、非根目錄的結尾斜線，以及編碼後的 `/`、`\` 或 NUL 位元組。
- IP 字面值、Loopback、Link-local 與私有網路位址（除非本機受信任註冊設定明確指定該主機），以防止透過惡意 Craft 參照發動 SSRF 攻擊。

### `CraftUri` 與摘要釘選

`CraftUri` 在 `StoreUri` 之後接上具型別的 ID（前綴為 `craft`、後綴為加密隨機 **UUIDv4** 的 **TypeID**，明確禁止使用 UUIDv7 預設產生器）以及可選的 SHA-256 修訂版摘要：

```text
# 未釘選：解析至 Store 目前的 default_revision_digest
csp+https://example.com/alice/work#craft_4z3gq4mysx9j79mr9dby5grfgq

# 已釘選：以密碼學方式綁定至單一不可變修訂版
csp+https://example.com/alice/work#craft_4z3gq4mysx9j79mr9dby5grfgq@sha256:0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef
```

在 Store 中，每個 Craft 修訂版包含：

- **`CRAFT.md`：** 包含 YAML Frontmatter（`csp_spec`、`id`、`name`、`description`、`kinds` 如 `procedure`、`applicability_contexts` 及附帶 `UserUri` 的 `provenance`）與 Markdown 指引本文。
- **可選附帶資產：** 檢查清單、參考腳本或打包的 `SKILL.md` 檔案（絕對不會自動執行）。
- **`craft_manifest.json`：** 精確記錄 `CRAFT.md` 與所有資產的位元組 `size` 及 `sha256`。修訂版本身的摘要，則是對 `craft_manifest.json` 進行 **RFC 8785 (JSON Canonicalization Scheme)** 正規化後計算的 SHA-256。
- **`craft_index.json`：** Store 層級的可變索引，記錄 `default_revision_digest`、`deprecated` 棄用資訊、單一修訂版的 `revoked` 撤銷狀態，以及刪除後的永久 `tombstone` 墓碑紀錄。

---

## 4. 在實戰對話中擷取經驗：Craft Hints

CSP Agent Kit 不要求工程師中斷開發手動撰寫文件，而是在工作階段中偵測到人類對 Agent 的修正時主動提出 **Craft Hint**——且在未經人工明確點擊前，絕不會自動儲存或發佈。

<figure class="fig">
  <img src="/images/craft-sharing-protocol/fig02-csp-craft-hints.avif" alt="CSP Agent Kit 的 Craft Hints 介面截圖：使用者修正 Agent 撰寫的英國企業發布信件後，右側面板產生包含 Create、Copy 與 Ignore 按鈕的 Craft Hint 卡片" width="1200" height="703" loading="lazy" />
  <figcaption>圖 2 — Craft Hints 實戰畫面：當使用者修正 Agent 的英國企業產品發布信件（「先放客戶實證數據、語氣保持克制」）時，外掛自動提煉出經驗與適用情境，並提供 Create、Copy 與 Ignore 控制項。來源：<a href="https://craftsharingprotocol.org/implementations/agent-kit" target="_blank" rel="noopener noreferrer">CSP Agent Kit</a>。</figcaption>
</figure>

點擊 **Create**（或執行 `/csp:capture`）後，CSP 會先在本機草稿庫建立草稿；當準備透過 `/csp:share` 分享給團隊時，**隔離式清理代理**會先剔除金鑰、個資與本機路徑，並將清理後的副本與目標 `StoreUri` 呈現給人類審查確認，核准後才呼叫 `crafts/publish`。

---

## 5. 安全模型與端到端驗證管線

CSP 將**每一份 Craft 視為不受信任的輸入**，即使它來自團隊自建的 Store。正如規範所述：*「CraftUri 只是位址，不是作者身分或授權的證明。」*

<figure class="fig">
  <img src="/images/craft-sharing-protocol/fig04-csp-verification-pipeline.svg" alt="CSP v0.19.0 單色編輯風格流程圖：展示發佈端擷取、清理、人工核准、crafts/publish，經過 Store 信任邊界，到消費端探索、釘選擷取、RFC 8785 摘要驗證與提示注入稽核的完整流程" width="960" height="510" loading="lazy" />
  <figcaption>圖 3 — CSP v0.19.0 端到端發佈與驗證擷取管線：發佈端的隔離清理與人工閘門，對應消費端的 RFC 8785 清單雜湊校驗與提示注入稽核。</figcaption>
</figure>

符合規範的消費端會透過 JSON-RPC 2.0（`stdio`）依序執行以下驗證：

1. **能力與上限探索（`rpc.discover`）：** 檢查 `info.version` 相容性（在 `1.0.0` 之前，次版本號變更即為不相容變更），並讀取 `x-csp-limits`（若宣告支援 `crafts/publish` 或 `crafts/update`，`max_message_bytes` 必須至少達 48 MiB）。
2. **Store 身分解析（`stores/resolve`）：** 解析正規化後的 `StoreUri`，並以 `metadata_digest` 驗證回傳的 Store 中繼資料。
3. **檢索與釘選擷取（`crafts/search`、`crafts/list`、`crafts/fetch`）：**
   ```json
   {
     "jsonrpc": "2.0",
     "id": 3,
     "method": "crafts/fetch",
     "params": {
       "craft_uri": "csp+https://github.com/example/store#craft_4z3gq4mysx9j79mr9dby5grfgq@sha256:2968a53c..."
     }
   }
   ```
4. **密碼學完整性校驗：** 用戶端對回傳的 `manifest` 進行 RFC 8785 正規化與 SHA-256 雜湊，確認與釘選的 `@sha256` 一致；接著由 `metadata` 與 `content.text` 重建 `CRAFT.md`，並核對其確切位元組長度與 SHA-256 是否符合 `manifest.craft_document`。
5. **生命週期與安全稽核閘門：** 檢查 `craft_index.json` 中的 `deprecated` 與 `revoked` 狀態（較新的修訂版僅作為**更新提議**呈現，絕不靜默自動替換），最後透過本機隔離的**提示注入稽核**才注入 Agent 上下文。

---

## 6. 開發者工具：CSP Inspector、Python SDK 與一致性測試

對於需要開發自訂 Store 後端或除錯線上 Store 的團隊，官方倉庫提供兩項核心驗證工具：

- **CSP Inspector（`tools/inspector`）：** 瀏覽器端的 JSON-RPC 2.0 除錯工作台，可直接對已註冊後端執行讀寫方法（`rpc.discover`、`stores/resolve`、`crafts/search`、`crafts/fetch`、`crafts/publish`、`crafts/deprecate`）並檢視原始回應。
- **一致性測試執行器（`specification/conformance`）：** 提供標準化測試集與 `check.py` 斷言，驗證 URI 正規化、錯誤碼（如 `invalid_store_uri` 與 `backend_scope_mismatch` 對應 `-32602`）、冪等重試及摘要校驗行為。

<figure class="fig">
  <img src="/images/craft-sharing-protocol/fig03-csp-inspector.avif" alt="CSP Inspector 網頁介面截圖：對公開 GitHub Store (csp+https://github.com/servicenow/csp-published-hello) 發送 crafts/search JSON-RPC 2.0 請求並展示已驗證的 Craft 回應" width="1200" height="776" loading="lazy" />
  <figcaption>圖 4 — 使用 CSP Inspector 對公開 GitHub Store（<code>csp+https://github.com/servicenow/csp-published-hello</code>）執行 <code>crafts/search</code> JSON-RPC 2.0 請求，回傳匹配的 Craft URI、修訂版摘要、適用情境與匹配證據。來源：<a href="https://craftsharingprotocol.org/developer-tools/inspector" target="_blank" rel="noopener noreferrer">CSP Inspector</a>。</figcaption>
</figure>

---

## 7. 工程團隊導入建議

- **將「經驗」與「能力／工具」分層：** 工具綁定交給 MCP、能力封裝交給 Agent Skills，而從真實故障與修正中提煉出的高價值情境經驗則交由 **Craft** 管理。
- **在團隊與自動化流程中強制釘選 `@sha256`：** 確保上游修訂成為可審查的更新提議，避免 Agent 行為在不知不覺中發生漂移。
- **漸進式導入：** 團隊可先透過 CSP Agent Kit 建立本機 `csp+file` 草稿庫開始試用，或依據 [Minimal implementation](https://craftsharingprotocol.org/specification/MINIMAL) 指南從唯讀後端著手實作。

<p class="mfig-source-note"><span class="mfig-source-label">CANONICAL REFERENCES</span> <a href="https://craftsharingprotocol.org/" target="_blank" rel="noopener noreferrer">Craft Sharing Protocol</a> · <a href="https://github.com/craftsharingprotocol/craftsharingprotocol" target="_blank" rel="noopener noreferrer">GitHub Repository</a> · <a href="https://github.com/craftsharingprotocol/craftsharingprotocol/blob/main/specification/spec/protocol.md" target="_blank" rel="noopener noreferrer">protocol.md</a> · <a href="https://github.com/craftsharingprotocol/craftsharingprotocol/blob/main/specification/spec/data-model.md" target="_blank" rel="noopener noreferrer">data-model.md</a> · <a href="https://craftsharingprotocol.org/specification/openrpc" target="_blank" rel="noopener noreferrer">OpenRPC Bundle</a> · <a href="https://craftsharingprotocol.org/specification/MINIMAL" target="_blank" rel="noopener noreferrer">Minimal Implementation</a> · <a href="https://craftsharingprotocol.org/implementations/backends" target="_blank" rel="noopener noreferrer">Store Backends</a> · <a href="https://craftsharingprotocol.org/developer-tools/sdk" target="_blank" rel="noopener noreferrer">Python SDK</a></p>
