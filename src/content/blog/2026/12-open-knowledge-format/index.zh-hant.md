---
title: "Open Knowledge Format (OKF) v0.3 深度解析：純 Markdown、信任分級與 AI Agent 的可認證計算"
description: "深入解析開放知識格式 Open Knowledge Format (OKF v0.3)：如何將 LLM-wiki 模式標準化為可攜的 Markdown + YAML 知識包、透過 provenance 與信任分級治理 Agent 知識庫、以 Attested Computation 鎖定關鍵數值計算，並比較 OKF 與 llms.txt、RAG 及 Agent Skills 的分工。"
pubDate: 2026-12-12T20:39:12+01:00
category: "AI"
tags: ["Open Knowledge Format", "OKF", "AI Agents", "Markdown", "Knowledge Graph", "Data Analytics", "Agent Skills"]
keywords: ["Open Knowledge Format", "OKF v0.3", "LLM-wiki 模式", "YAML frontmatter 知識包", "可認證計算 Attested Computation", "OKF 信任分級", "llms.txt 與 RAG 比較", "okf-generate okf-consume Agent Skills"]
featured: false
author: "Alex.Hsiao"
readTime: "12 min read"
cardImage: ./cover.webp
cardImageAlt: "Open Knowledge Format (OKF v0.3) 文章封面：結合 OK 標誌、Google Cloud Data Analytics 視覺與官方 OKF 知識包圖譜視覺化器預覽"
---

# Open Knowledge Format (OKF) v0.3 深度解析：純 Markdown、信任分級與 AI Agent 的可認證計算

每個導入 AI Agent 的工程團隊都會撞上同一道上下文高牆：組織內的隱性知識——例如某張營收表為何按日分片、財務團隊真正簽核的 BigQuery SQL 定義為何、或哪份 Runbook 早已過期——往往散落在儀表板、Slack 討論串與封閉的中繼資料 API 之中。由 Google Cloud 於 2026 年 6 月首次推出、並在 2026 年 11 月演進為獨立且中立的 **v0.3** 規範，**Open Knowledge Format（OKF）** 將社群興起的 **「LLM-wiki」模式**正式化為極簡且可攜的標準：一個由純 Markdown 檔案與 YAML frontmatter 組成的目錄，讓人類與 AI Agent 都能直接閱讀、在 Git 中進行 diff 審查，且不依賴任何專有 SDK。

<p class="mfig-source-note"><span class="mfig-source-label">原文與規範來源</span> <a href="https://github.com/open-knowledge-format/open-knowledge-format" target="_blank" rel="noopener noreferrer">open-knowledge-format/open-knowledge-format (GitHub)</a> · <a href="https://github.com/GoogleCloudPlatform/open-knowledge-format" target="_blank" rel="noopener noreferrer">GoogleCloudPlatform/open-knowledge-format (GitHub)</a> · <a href="https://github.com/open-knowledge-format/open-knowledge-format/blob/main/SPEC.md" target="_blank" rel="noopener noreferrer">Open Knowledge Format v0.3 Specification (SPEC.md)</a> · <a href="https://okf.md/" target="_blank" rel="noopener noreferrer">OKF — The Markdown Spec for Humans and AI Agents (okf.md)</a> · <a href="https://cloud.google.com/blog/products/data-analytics/how-the-open-knowledge-format-can-improve-data-sharing" target="_blank" rel="noopener noreferrer">How the Open Knowledge Format can improve data sharing (Google Cloud Blog)</a> · <a href="https://cloud.google.com/blog/products/data-analytics/introducing-okf-v0-3" target="_blank" rel="noopener noreferrer">Introducing OKF v0.3 (Google Cloud Blog)</a></p>

---

## 1. 為何需要 OKF：將「LLM-Wiki」模式標準化

2026 年起，越來越多工程團隊開始維護「LLM-wiki」——一個由相互連結的 Markdown 筆記組成的資料夾，讓 AI Agent 與程式碼庫同步閱讀並持續更新。然而，隨興整理的 Markdown 資料夾在個人開發時很順手，一旦進入多 Agent 與跨團隊協作的企業環境就會迅速失靈。純 Markdown 無法回答五個核心治理問題：

1. **來源追溯（Provenance）：** 這段描述出自哪裡？原始來源目前是否仍活躍且具權威性？
2. **信任程度（Trust）：** 這份文件是昨天由 LLM 自動生成、經夜間排程確認，還是由人類負責人親自複核過？
3. **時效性（Freshness）：** 這項定義是否仍在預期的複核週期內？
4. **生命週期（Lifecycle）：** 這個概念目前是 `draft`、`stable` 還是 `deprecated`？若是後者，由哪份文件取代？
5. **計算認證（Attestation）：** 當 Agent 回報「毛利率」這類關鍵數字時，它究竟是執行了核准的查詢，還是自己編寫了一段 SQL？

<figure class="fig">
  <img src="/images/open-knowledge-format/fig01-okf-md-hub.avif" alt="okf.md 規格網站首頁畫面，展示由 index.md 與 YAML frontmatter Markdown 檔案組成的極簡知識包結構" width="1200" height="750" loading="lazy" />
  <figcaption>圖 1 — OKF 社群規格中心（<a href="https://okf.md/" target="_blank" rel="noopener noreferrer">okf.md</a>）展示的核心設計：以 <code>index.md</code> 作為入口，搭配帶有類型標記 YAML frontmatter 的純 Markdown 概念文件。</figcaption>
</figure>

### OKF 與 `llms.txt` 及傳統向量 RAG 的差異

OKF 並不是要取代向量檢索或 `llms.txt`，而是補齊介於原始文本切片與僵化中繼資料目錄之間的**「可策展、可讀且具結構」知識層**：

| 比較維度 | `llms.txt` | 傳統向量 RAG | Open Knowledge Format (OKF v0.3) |
| :--- | :--- | :--- | :--- |
| **基本單元** | 單一根目錄索引檔，指向扁平文件 | 固定長度的文本切片（Chunks）+ 向量 | **知識包（Knowledge Bundle）**（階層式 `.md` + YAML 目錄樹） |
| **導覽與檢索** | 網站根目錄的扁平連結清單 | Top-$k$ 語意相似度搜尋 | 透過 `index.md` **漸進式揭露** + 有向概念連結圖 |
| **來源與信任** | 無標準化機制 | 僅保留切片所屬文件 ID | 每個來源附帶可信度訊號、`generated`、`verified` 與 **3 級信任層** |
| **過期與生命週期** | 無 | 依賴重建索引排程（對消費端不透明） | 明確的 `status`、`superseded_by` 與 UTC `stale_after` 時間戳 |
| **數值計算** | 超出範圍 | 由 LLM 根據檢索文本自由生成 SQL/程式碼 | **Attested Computation** 契約 + 確定性驗證器（無 LLM） |
| **版本控制** | 單一檔案 | 向量資料庫狀態不透明 | 原生 **Git** 工作流（`diff`、`blame`、PR 審查、`log.md`） |

---

## 2. 知識包結構、保留檔名與路徑解析規則

一個 OKF **知識包（Knowledge Bundle）** 就是一個自包含的目錄樹。任何能讀取檔案的工具——`cat`、`git clone`、Obsidian、MkDocs 或 AI 程式設計 Agent——都能直接讀取與解析。

<figure class="fig">
  <img src="/images/open-knowledge-format/fig03-okf-bundle-graph.svg" alt="OKF v0.3 知識包目錄樹、雙軌路徑解析規則與有向概念圖的單色編輯風格架構圖" width="960" height="540" loading="lazy" />
  <figcaption>圖 2 — OKF v0.3 知識包結構（§3）、雙軌路徑解析規則（§6）與有向概念圖（§6.4）：串連指標、可認證計算、政策文件與確定性驗證器資產。</figcaption>
</figure>

### 概念（Concepts）、資產（Assets）與保留檔案

OKF v0.3（§3.1–3.2）明確定義了檔案分類邊界，讓知識包能與一般專案文件（`README.md`、`AGENTS.md`、`SKILL.md`）和平共存：

- **概念（Concept）：** 位於知識包根目錄內、非保留檔名、且 YAML frontmatter 中包含非空 `type` 欄位的 `.md` 檔案。其 **Concept ID** 即為去掉 `.md` 後的相對路徑（例如 `computations/revenue`）。
- **非概念 Markdown：** 缺少 frontmatter 或缺少 `type` 的 `.md` 檔案（如 `README.md`、`CONTRIBUTING.md`）會被消費端安全略過，不影響合規性。
- **資產（Asset）：** 所有非 `.md` 結尾的檔案（圖片、`.py` 驗證腳本、`.sql` 查詢檔）。資產可被概念連結或引用，但本身不是概念。
- **點開頭路徑：** 以 `.` 開頭的檔案或目錄（如 `.git/`）不屬於知識包的一部分。
- **保留檔名（`index.md` 與 `log.md`）：**
  - `index.md`：支援各層目錄的**漸進式揭露（Progressive Disclosure）**，讓 Agent 先瀏覽目錄摘要再決定打開哪些文件。只有**知識包根目錄的 `index.md`** 可帶有 frontmatter（`okf_version: "0.3"`、`title`、`description`、`license`），方便擁有多個知識包的 Agent 透過 `description` 挑選目標。
  - `log.md`：無 frontmatter 的時間序變更紀錄，依 ISO 8601 `YYYY-MM-DD` 標題分組（最新日期置頂）。

### 雙軌路徑解析與沙盒防護（§6）

在 v0.3 中，內文的 Markdown 連結（`[text](target)`）與 YAML 路徑欄位（`resource`、`sources[].resource`、`computation`、`executor.resource`、`attester.resource`、`superseded_by`）遵循完全一致的解析規則：

1. **包含 URI Scheme（`https://...`）：** 視為外部 URL，消費端**絕不可**嘗試從本機檔案系統讀取。
2. **以 `/` 開頭（`/references/attesters/sql-equality.py`）：** 從**知識包根目錄**解析——最適合用於 YAML 路徑欄位。
3. **非 `/` 開頭（`../tables/orders.md`）：** 從**當前檔案所在目錄**解析——最適合用於內文 Markdown 連結，讓 GitHub 與 Obsidian 都能原生點擊跳轉。

若解析後的路徑（包含透過符號連結）超出知識包根目錄，合規的消費端**必須**拒絕讀取。相對地，OKF 明確允許**斷裂連結（Broken Links）**：指向尚未撰寫的概念代表已知的知識缺口，而非語法錯誤。

---

## 3. 概念 Frontmatter：極簡核心與可擴充治理

一個概念唯一必填的 frontmatter 欄位只有 `type`（自由字串，例如 `BigQuery Table`、`Metric`、`Playbook` 或 `Attested Computation`）。其餘欄位皆為選填，且消費端必須保留未知的擴充欄位（規範建議自訂欄位以 `x-<producer>-<name>` 命名）。

```yaml
---
type: BigQuery Table
title: Customer Orders
description: One row per completed customer order across all channels.
resource: https://console.cloud.google.com/bigquery?p=acme&d=sales&t=orders
tags: [sales, orders, revenue]
status: stable
stale_after: "2026-12-31T00:00:00Z"
generated: { by: "reference_agent/gemini-2.5-pro", at: "2026-06-20T22:53:05Z" }
verified:
  - { by: "human:ahormati", at: "2026-06-25T09:00:00Z" }
  - { by: "process:finance-nightly", at: "2026-06-26T02:00:00Z" }
sources:
  - id: ga4-schema
    resource: https://developers.google.com/analytics/bigquery/export-schema
    title: GA4 BigQuery Export schema
    author: "team:ga4-docs"
    usage_count: 5000
    last_modified: "2026-05-30T00:00:00Z"
usage_window: { from: "2026-06-01T00:00:00Z", to: "2026-06-30T00:00:00Z" }
---
```

### 來源追溯與逐項主張歸因（§5.1）

OKF 刻意不在 frontmatter 儲存主觀的「信心分數」（因為分數跨工具不具可攜性且容易過時），而是在每個 `sources` 項目上記錄**客觀可信度訊號**：`author`（遵循 actor 命名規範）、搭配 `usage_window` 的 `usage_count`（衡量活躍度與量級），以及 `last_modified`。在內文中，特定論述透過對應 `sources[].id` 的具名註腳（`[^ga4-schema]`）進行歸因——避免使用位置索引（如 `sources[0]`），以免 Agent 重排清單順序時靜默出錯。

---

## 4. 信任分級、生命週期與可認證計算（Attested Computations）

當 AI Agent 持續改寫知識庫時，**「誰寫了這份文件」**與**「誰確認了這份文件」**會快速產生落差。OKF 將此治理需求拆分為兩套互補機制：靜態的**文件信任分級**與執行期的**可認證計算**。

<figure class="fig">
  <img src="/images/open-knowledge-format/fig04-okf-trust-attestation.svg" alt="OKF v0.3 信任分級計算與可認證計算執行期閘門的雙軌單色架構圖" width="960" height="520" loading="lazy" />
  <figcaption>圖 3 — OKF v0.3 將定義層的緩慢信任分級（§5.2–5.5）與執行期的逐次確定性認證（§10.2–10.6）明確分離，且驗證器（Attester）中嚴禁使用 LLM。</figcaption>
</figure>

### 消費端如何推導信任分級（§5.3, §7）

`verified[]` 中的驗證事件，唯有當其 `at` 時間戳（RFC 3339 格式）大於或等於 `generated.at` 時才算**有效（Current）**。一旦 Agent 在人類複核後重新修改了概念內容，先前的 `human:` 驗證就會退回歷史紀錄，不再計為當前有效驗證。消費端依當前有效事件推導三種信任分級：

- **`human-reviewed`：** 至少有一筆來自 `human:<id>` 的當前有效驗證事件。
- **`machine-confirmed`：** 存在當前有效驗證事件，但僅來自非人類 actor（`process:<id>`、`team:<id>` 或 `<producer>/<version>`）。請注意，規範刻意將 `team:` 歸類為 `machine-confirmed`，因為團隊名稱無法指出實際負責審查的個人。
- **`unverified`：** 沒有當前有效的驗證事件（文件仍可被消費——信任分級是提示訊號，而非存取控制）。

搭配生命週期欄位 `status`（`draft | stable | deprecated`，預設為 `stable`）與絕對 UTC 過期時間 `stale_after`（當 `now >= stale_after` 時觸發複核警告），消費端遇到衝突時能依確定性順序裁決：**現行狀態 > 較高信任分級 > 未過期 > 最新 `generated.at`**。

### 可認證計算（Attested Computations）：不信任 Agent 自寫 SQL 的數值閘門（§10）

對於量化指標而言，僅靠文字定義遠遠不夠。`type: Attested Computation` 概念將**核准的查詢**（內嵌於 `# Computation` 區塊或指向外部 `computation` 檔案）與具型別的 `parameters`、`executor`（`resource` + 預期的 `receipt` 欄位）及確定性的 `attester` 腳本（不含 LLM）綁定在一起：

1. **參數化（Parameterize）：** Agent **只能**填入宣告好的參數值（例如 `year: 2026`），**嚴禁**修改或重寫 SQL。
2. **執行（Execute）：** 執行器依照 `executor.resource` 執行查詢，並回傳包含關鍵證據的 `receipt`（例如 `[job_id, executed_sql, result]`）。
3. **認證與閘門（Attest & Gate）：** 消費端在本機對 `receipt` 執行 `attester.resource`。驗證器獨立將核准 SQL 與聲稱參數重新綁定、比對實際執行的 `executed_sql`，並依 `job_id` 直接核對權威結果。若回傳 `{ ok: false }`，消費端**必須隱藏該數值**並顯示失敗原因。

<figure class="fig">
  <img src="/images/open-knowledge-format/fig02-okf-acme-viz.avif" alt="官方 OKF 知識包視覺化器展示 acme_retail 範例，呈現力導向知識圖譜與右側 Attested Computation 的 human reviewed 標籤、過期時間與 BigQuery SQL" width="1200" height="750" loading="lazy" />
  <figcaption>圖 4 — 官方 OKF 知識包視覺化器（<code>reference_agent visualize</code>）渲染 <code>bundles/acme_retail</code> 的實景：左側為有向概念圖，右側顯示 <code>Attested Computation</code> 契約、<code>stable</code>、<code>human reviewed</code>、<code>stale after</code>、<code>Sources</code> 與核准 SQL。來源：<a href="https://github.com/open-knowledge-format/open-knowledge-format/tree/main/bundles/acme_retail" target="_blank" rel="noopener noreferrer">bundles/acme_retail</a>。</figcaption>
</figure>

---

## 5. 工具鏈、參考實作 Agent 與官方 Agent Skills

`open-knowledge-format/open-knowledge-format` 儲存庫同時提供了概念驗證的**參考管線**與兩個可攜式 **Agent Skills**（遵循 `agentskills.io` 標準），任何程式設計 Agent 都能立即安裝使用：

- **Reference Agent（`src/reference_agent`）：** 兩階段 Python 生產器，第一階段擷取 BigQuery 資料集與資料表結構（`--source bq`），第二階段透過受限網域與頁數上限的網頁爬蟲（`--web-seed-file`、`--web-max-pages`、`--web-allowed-host`）補充概念文件；另附 `visualize` 指令可將任何知識包編譯為單檔獨立執行的 `viz.html`（基於 Cytoscape.js 與 `marked`）。
- **官方 `okf-generate` Skill（[`skills/okf-generate/SKILL.md`](https://github.com/open-knowledge-format/open-knowledge-format/blob/main/skills/okf-generate/SKILL.md)）：** 引導 Agent 建立、遷移與驗證知識包（`scripts/validate.py`），強制規範：絕不憑空捏造無來源的事實、絕不偽造 `human:` 驗證紀錄、絕不自行撰寫未經核准的 `Attested Computation` 查詢。
- **官方 `okf-consume` Skill（[`skills/okf-consume/SKILL.md`](https://github.com/open-knowledge-format/open-knowledge-format/blob/main/skills/okf-consume/SKILL.md)）：** 引導 Agent 透過 `scripts/scan.py` 或 `index.md` 漸進式掃描知識包、依信任分級與時效性排解衝突、在不改動 SQL 的前提下執行可認證計算，並在每次回答附上對應 `sources[].id` 註腳引用。

你可以直接在 Claude Code、Codex CLI 或 Antigravity CLI 安裝 OKF Skills 外掛：

```sh
# Antigravity CLI (1.3.2+)
agy plugin install https://github.com/open-knowledge-format/open-knowledge-format

# Claude Code
/plugin marketplace add open-knowledge-format/open-knowledge-format
/plugin install okf@open-knowledge-format

# Codex CLI
codex plugin marketplace add open-knowledge-format/open-knowledge-format
codex plugin add okf@open-knowledge-format
```

---

## 6. 給工程團隊的三個關鍵啟示

1. **極簡格式本身就是最強的分發優勢：** 選擇 UTF-8 CommonMark 搭配 YAML 1.2、不綁定任何強制執行環境或中央註冊表，讓 OKF 知識包天然享有 Git diff、PR 審查、靜態託管與零轉接器的 LLM 可讀性。
2. **將「撰寫者」與「驗證者」徹底解耦：** 當 Agent 持續維護知識庫時，只要 `generated.at` 更新就自動讓舊的 `verified[]` 失效，能有效防止未經複核的 LLM 改寫繼續披著 `human-reviewed` 的外衣誤導下游。
3. **以確定性閘門守住量化數值：** 透過 `Attested Computation` 限制 Agent 僅能填入參數、並由無 LLM 的確定性驗證器核對執行回執，是在自然語言靈活性與企業級可稽核數據之間取得平衡的務實解法。

<p class="mfig-source-note"><span class="mfig-source-label">主要參考連結</span> <a href="https://github.com/open-knowledge-format/open-knowledge-format" target="_blank" rel="noopener noreferrer">open-knowledge-format/open-knowledge-format (GitHub)</a> · <a href="https://github.com/GoogleCloudPlatform/open-knowledge-format" target="_blank" rel="noopener noreferrer">GoogleCloudPlatform/open-knowledge-format (GitHub)</a> · <a href="https://github.com/open-knowledge-format/open-knowledge-format/blob/main/SPEC.md" target="_blank" rel="noopener noreferrer">SPEC.md (OKF v0.3)</a> · <a href="https://okf.md/" target="_blank" rel="noopener noreferrer">okf.md</a> · <a href="https://cloud.google.com/blog/products/data-analytics/how-the-open-knowledge-format-can-improve-data-sharing" target="_blank" rel="noopener noreferrer">How the Open Knowledge Format can improve data sharing</a> · <a href="https://cloud.google.com/blog/products/data-analytics/introducing-okf-v0-3" target="_blank" rel="noopener noreferrer">Introducing OKF v0.3</a> · <a href="https://github.com/open-knowledge-format/open-knowledge-format/blob/main/skills/okf-generate/SKILL.md" target="_blank" rel="noopener noreferrer">okf-generate/SKILL.md</a> · <a href="https://github.com/open-knowledge-format/open-knowledge-format/blob/main/skills/okf-consume/SKILL.md" target="_blank" rel="noopener noreferrer">okf-consume/SKILL.md</a></p>
