---
title: "MCP Skills 擴充規範（SEP-2640）深度解析：透過 Resources、SHA-256 清單與漸進式揭露安全交付 Agent Skills"
description: "深入剖析官方 MCP Skills 擴充規範（io.modelcontextprotocol/skills，SEP-2640）：能力協商、skill:// URI 結構、skills/list 與 skills/get 清單、resources/directory/read、漸進式揭露架構、SHA-256 完整性驗證與提示詞注入防禦。"
pubDate: 2026-12-12T00:45:00+01:00
category: "AI"
tags: ["MCP", "Model Context Protocol", "SEP-2640", "Agent Skills", "AI 代理", "JSON-RPC", "資訊安全"]
keywords: ["MCP Skills 擴充規範", "SEP-2640", "io.modelcontextprotocol/skills", "Model Context Protocol", "Agent Skills SKILL.md", "skills/list skills/get", "resources/directory/read", "skill:// URI 協定", "MCP 漸進式揭露", "MCP Skill SHA-256 驗證"]
featured: false
author: "Alex.Hsiao"
readTime: "11 分鐘閱讀"
cardImage: ./cover.webp
cardImageAlt: "MCP Skills 擴充規範（SEP-2640）專題封面：呈現 Model Context Protocol 標誌、漸進式揭露分層與 ext-skills 架構圖"
---

# MCP Skills 擴充規範（SEP-2640）深度解析：透過 Resources、SHA-256 清單與漸進式揭露安全交付 Agent Skills

核心 Model Context Protocol（MCP）為 AI 代理提供了兩個基礎原語：`tools`（可執行的動作）與 `resources`（可讀取的資料）。然而核心 MCP 一直缺少一種標準方式，讓伺服器在不把數千個 Token 塞進初始系統提示詞的前提下，交付**程序性知識（procedural knowledge）**——也就是告訴代理*如何*以及*何時*串聯多個工具的多步驟工作流程、領域慣例、範本與輔助腳本。由 Skills Over MCP 工作小組維護、並於 2026 年 9 月正式定案（Final）的 **SEP-2640（Skills Extension，`io.modelcontextprotocol/skills`）**，正是透過既有的 MCP Resources 原語來交付 [Agent Skills](https://agentskills.io/)（`SKILL.md` 目錄），同時補齊 SHA-256 完整性清單、按需延遲載入與嚴格的來源隔離機制。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/modelcontextprotocol/ext-skills" target="_blank" rel="noopener noreferrer">modelcontextprotocol/ext-skills (GitHub)</a> · <a href="https://github.com/modelcontextprotocol/ext-skills/blob/main/specification/beta/skills.mdx" target="_blank" rel="noopener noreferrer">Skills Extension Specification (Beta, 2026-07-28)</a> · <a href="https://modelcontextprotocol.io/seps/2640-skills-extension" target="_blank" rel="noopener noreferrer">SEP-2640: Skills Extension</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2640" target="_blank" rel="noopener noreferrer">PR #2640 (GitHub)</a> · <a href="https://modelcontextprotocol.io/extensions/skills/overview" target="_blank" rel="noopener noreferrer">MCP Skills Extension Overview</a> · <a href="https://modelcontextprotocol.io/community/working-groups/skills-over-mcp" target="_blank" rel="noopener noreferrer">Skills Over MCP Working Group</a></p>

---

## 1. 為何建立 `io.modelcontextprotocol/skills`

開發 MCP 伺服器的團隊很快會遇到一個共同瓶頸：即使伺服器暴露了 30 個型別嚴謹的工具，模型在實戰中仍可能因為不了解團隊的操作順序、例外退避策略或輸出範本而失敗。若把這些指南全部寫進 `serverInfo` 或 `instructions`，每一輪對話的 Context Window 都會從第一回合就膨脹；若只依賴本機 `.agents/skills` 目錄，則無法隨著遠端託管能力一起分發。

Skills Over MCP 工作小組沒有在 `tools`、`resources`、`prompts` 之外再造第四個頂層原語（早期 SEP-2076 曾探討過該方案），而是選擇直接建立在 **MCP Resources** 之上：

- **Skill 本質上是檔案目錄：** 一個 Agent Skill 是以 `SKILL.md`（YAML frontmatter 搭配 Markdown 指引）為核心的目錄，並可附帶 `references/`、`templates/`、`scripts/` 與 `examples/` 等輔助檔案。
- **Resources 天生適合表達檔案：** 重用 `resources` 原語可直接繼承 URI 定址、`resources/read`、`subscriptions/listen`（`resourceSubscriptions`）以及現有客戶端傳輸層機制。
- **格式定義委派給 `agentskills.io`：** 本擴充規範只定義 **MCP 傳輸綁定（transport binding）**；YAML frontmatter 欄位、命名規則與目錄結構仍完全由 [Agent Skills 規範](https://agentskills.io/specification) 掌管，避免雙頭標準產生分歧。

<figure class="fig">
  <img src="/images/mcp-skills-sep-2640/fig01-mcp-ext-skills-repo.avif" alt="官方 modelcontextprotocol/ext-skills GitHub 儲存庫，託管 SEP-2640、Beta 規範、TypeScript/JSON Schema 與工作小組文件" width="1200" height="675" loading="lazy" />
  <figcaption>圖 1 — 官方 <code>modelcontextprotocol/ext-skills</code> 儲存庫收錄了 Beta 版 <code>skills.mdx</code> 規範、由 TypeScript 產生的 JSON Schema 2020-12 定義檔，以及 Skills Over MCP 工作小組的決策紀錄。來源：<a href="https://github.com/modelcontextprotocol/ext-skills" target="_blank" rel="noopener noreferrer">modelcontextprotocol/ext-skills</a>。</figcaption>
</figure>

---

## 2. 能力協商（`server/discover`）

本規範基於 MCP 核心協定修訂版 `2026-07-28` 撰寫，伺服器會在能力協商階段透過 `capabilities.extensions["io.modelcontextprotocol/skills"]` 宣告支援：

```jsonc
{
  "capabilities": {
    "resources": {},
    "extensions": {
      "io.modelcontextprotocol/skills": {
        "directoryRead": true
      }
    }
  }
}
```

這項握手受三條強制規則約束：

1. **必須宣告 `resources`：** 由於 Skill 檔案是透過 `resources/read` 讀取，任何宣告 `io.modelcontextprotocol/skills` 的伺服器**必須（MUST）**同時宣告基礎 `resources` 能力。
2. **核心方法為必備：** 宣告此擴充的伺服器**必須（MUST）**實作 `skills/list` 與 `skills/get`。
3. **`directoryRead` 控制目錄讀取：** 唯一的擴充設定 `directoryRead`（布林值，預設 `false`）表示伺服器是否實作 `resources/directory/read`。若伺服器未明確宣告 `directoryRead: true`，客戶端**不得（MUST NOT）**呼叫 `resources/directory/read`。

對於尚未實作此擴充的舊版客戶端，`skill://` URI 會自然降級為一般的 MCP Resources。

<figure class="fig">
  <img src="/images/mcp-skills-sep-2640/fig02-mcp-skills-spec-docs.avif" alt="modelcontextprotocol.io 上的官方 MCP Skills 擴充規範總覽文件" width="1200" height="675" loading="lazy" />
  <figcaption>圖 2 — <code>modelcontextprotocol.io</code> 上的官方總覽文件，說明 Skills 擴充的能力協商、訊息流程與客戶端支援矩陣。來源：<a href="https://modelcontextprotocol.io/extensions/skills/overview" target="_blank" rel="noopener noreferrer">MCP Skills Extension Overview</a>。</figcaption>
</figure>

---

## 3. `skill://` URI 結構與跨來源識別

Skill 目錄中的每個檔案都以獨立的 MCP Resource 暴露。伺服器**建議（SHOULD）**使用 `skill://` URI 架構（在符合相同結構規則的前提下，也允許 `github://` 等領域原生架構）：

```text
skill://<skill-path>/<file-path>
```

| Skill 路徑 | 相對檔案路徑 | Resource URI |
| :--- | :--- | :--- |
| `git-workflow` | `SKILL.md` | `skill://git-workflow/SKILL.md` |
| `pdf-processing` | `templates/invoice.md` | `skill://pdf-processing/templates/invoice.md` |
| `acme/billing/refunds` | `SKILL.md` | `skill://acme/billing/refunds/SKILL.md` |
| `acme/billing/refunds` | `examples/email.md` | `skill://acme/billing/refunds/examples/email.md` |

三項結構約束確保 `skill://` URI 無須額外來回請求即可判讀：

- **顯式 `SKILL.md`：** Skill 的進入點永遠是 `skill://<skill-path>/SKILL.md`，而其根目錄為 `skill://<skill-path>`（不帶結尾斜線）。`SKILL.md` 內的相對路徑參照（例如 `templates/invoice.md`）會相對於該目錄解析，與本機檔案系統行為完全一致。
- **最後一段路徑必須等於 `frontmatter.name`：** 伺服器可以加上組織前綴（如 `acme/billing/`），但 `<skill-path>` 的最後一段**必須（MUST）**等於 `SKILL.md` frontmatter 中的 `name` 欄位。如此一來，宿主與模型直接從 URI 就能讀取 Skill 名稱，且 URI 的 authority 區段不具任何 DNS 或網路解析語意。
- **綁定伺服器身分的識別對：** 兩個已連線的伺服器可能同時提供 `skill://refunds/SKILL.md`。因此，MCP 交付之 Skill 的唯一識別是 `(宿主指派的伺服器身分, uri)` 配對，絕不能單靠 `uri` 作為鍵值。任何本機快取或虛擬掛載路徑都**必須（MUST）**編碼來源伺服器身分，防止不同伺服器的同名 Skill 互相覆蓋。

---

## 4. 核心方法與線協定型別

本擴充定義了三個 JSON-RPC 方法（`skills/list`、`skills/get` 以及選用的 `resources/directory/read`），並重用核心 `resources/read` 進行位元組傳輸。

### `Skill` 與 `SkillResource` 資料結構

`skills/list` 與 `skills/get` 回傳完全相同的 `Skill` 物件：

```typescript
interface SkillResource {
  uri: string;
  digest: string; // "sha256:{64 個小寫十六進位字元}"
  size: number;   // digest 所涵蓋的精確原始位元組長度
}

interface Skill {
  uri: string; // SKILL.md 的 URI
  frontmatter: {
    name: string;
    description: string;
    [key: string]: unknown; // 原封不動傳遞的 YAML frontmatter 欄位
  };
  resources: SkillResource[] | "dynamic";
  _meta?: MetaObject; // 擴充專用鍵使用 "io.modelcontextprotocol.skills/" 前綴
}
```

為了限制單一 Skill 對宿主造成的資源負擔，SEP-2640 明定兩項上限：每個 Skill 最多 **512 個 `resources` 條目**，且總檔案大小上限為 **16 MiB（16,777,216 bytes）**——宿主在下載任何檔案之前，即可直接從清單檢查這兩項限制。

### `skills/list` 與 `skills/get`

- **`skills/list`（目錄與清單列舉）：** 回傳支援分頁（`cursor` / `nextCursor`）與快取提示（`ttlMs`、`cacheScope`）的 `Skill` 陣列，且 `resultType` 固定為 `"complete"`。值得注意的是，若伺服器透過動態生成提供數千個端点 Skill 或代理外部索引，它**可以（MAY）**回傳空清單或部分清單。宿主**不得（MUST NOT）**將空的 `skills/list` 視為伺服器沒有 Skill 的證據。
- **`skills/get`（單一 URI 查詢與更新）：** 接受 `params.uri`（`SKILL.md` 的 URI）並回傳單一 `Skill` 條目。這解決了兩大需求：驗證出現在伺服器 `instructions` 中但未列於清單的 Skill，以及在 Skill 更新後單獨刷新其 SHA-256 摘要，而不必重新列舉整份目錄。若 URI 不存在，伺服器回傳 JSON-RPC `-32602`（Invalid params）。

### `resources/read` 與 `resources/directory/read`

- **`resources/read`（純位元組傳輸）：** 按需讀取 `SKILL.md` 與輔助檔案。僅透過 `resources/read` 讀取 `SKILL.md` **不會**啟用該 Skill；唯有經過宿主驗證與使用者核准的 Skill 載入路徑，才會真正啟用它。
- **`resources/directory/read`（局部目錄列舉）：** 當伺服器宣告 `directoryRead: true` 時，宿主可列出任一目錄資源的直接子項目（例如 `skill://pdf-processing/templates`），子目錄會以 `mimeType: "inode/directory"` 標記。對靜態 Skill 而言，已持有條目中的 `resources` 清單仍具最高權威：若目錄讀取發現了清單外的新增檔案，宿主**不得（MUST NOT）**直接讀取，必須先透過 `skills/get` 更新清單並重新取得使用者核准。

---

## 5. 漸進式揭露架構（Progressive Disclosure）

為何要設計這套機制，而不直接把指令放進 `tools/list` 或系統提示詞？因為**漸進式揭露**能讓 Context Window 的消耗嚴格正比於代理在該次工作階段實際用到的內容：

1. **第一階段 — 目錄探索（僅中繼資料）：** 宿主呼叫 `skills/list`（或對指定 URI 呼叫 `skills/get`），僅將 `frontmatter.name`、`frontmatter.description` 與來源伺服器標籤呈現給模型，不下載任何 `SKILL.md` 內文或輔助檔案。
2. **第二階段 — 按需啟用（`SKILL.md`）：** 只有當模型決定採用某個 Skill 時，宿主才取得使用者核准、呼叫 `resources/read` 讀取 `skill://<skill-path>/SKILL.md`、驗證檔案大小、SHA-256 摘要與 frontmatter，最後將工作流程指引注入上下文。
3. **第三階段 — 延遲讀取輔助檔案：** 腳本、範本與參考文件僅在工作流程實際執行到該步驟時，才透過 `resources/read`（或 `resources/directory/read`）逐一抓取。

<figure class="mfig">
  <img src="/images/mcp-skills-sep-2640/fig03-mcp-skills-progressive-disclosure-zh-hant.svg" alt="MCP Skills 擴充規範的三階段漸進式揭露架構：目錄探索、按需啟用與延遲讀取輔助檔案" loading="lazy" />
  <figcaption>圖 3 — <code>io.modelcontextprotocol/skills</code> 的三階段漸進式揭露模型：宿主先透過完整轉發的 frontmatter 建立索引，僅在選用時載入 <code>SKILL.md</code>，並在實際需要時才延遲抓取輔助檔案。</figcaption>
</figure>

<figure class="mfig">
  <img src="/images/mcp-skills-sep-2640/fig04-mcp-skills-protocol-flow-zh-hant.svg" alt="MCP Skills 擴充規範完整 JSON-RPC 訊息流：server/discover、skills/list、內容綁定核准、SHA-256 驗證讀取、目錄列舉與 skills/get 更新" loading="lazy" />
  <figcaption>圖 4 — 端到端 JSON-RPC 協定流程：能力協商、清單取得、內容綁定核准、經 SHA-256 驗證的 <code>resources/read</code>、目錄列舉，以及目錄異動時透過 <code>skills/get</code> 刷新清單。</figcaption>
</figure>

---

## 6. 完整性驗證與安全防禦

由於 Skill 內容是直接送入 LLM 的指令文字，SEP-2640 明確將透過 MCP 交付的 Skill 視為**比遠端工具呼叫風險更高的攻擊面**：惡意或遭入侵的伺服器可能發動提示詞注入（prompt injection）、誘使宿主執行夾帶腳本，或冒充本機 Skill。

- **位元組長度、SHA-256 與 Frontmatter 驗證：** 每次讀取靜態 Skill `resources` 清單中的檔案時，**必須（MUST）**同時驗證 `size` 與 `digest`（`sha256:{hex}`）。取得 `SKILL.md` 後，宿主**必須（MUST）**解析其 YAML frontmatter 並逐欄位比對是否與清單條目完全一致。
- **摘要不是信任錨點（Trust Anchor）：** 摘要未經數位簽章，且由提供檔案內容的同一台伺服器（或中間閘道）提供。摘要吻合只代表「清單與檔案位元組一致」，**不代表**伺服器本身值得信任。
- **內容綁定核准（Content-Bound Approval）：** 宿主若持久化儲存使用者對單一 Skill 的核准，該核准**必須（MUST）**綁定於核准當下觀察到的整組 `resources`（每個 `uri` 與 `digest`）。只要後續 `skills/list` 或 `skills/get` 回傳任何檔案異動、新增或移除（包含巢狀 Skill 的變動），舊核准即自動失效。`"resources": "dynamic"` 的動態 Skill 無法進行內容綁定，宿主**可以（MAY）**拒絕載入。
- **來源標記與禁止靜默遮蔽：** 宿主**必須（MUST）**以宿主指派的伺服器標籤（而非伺服器自報的 `serverInfo.name`）標記 Skill 來源，且**不得（MUST NOT）**讓遠端 Skill 靜默遮蔽或取代本機檔案系統或另一台伺服器的同名 Skill。
- **跨來源混淆代理人防護與執行閘門：** 來自伺服器 A 的 Skill **不得（MUST NOT）**在未經明確雙邊核准的情況下對伺服器 B 觸發 `resources/read`。對於遠端 MCP Skill，frontmatter 中的 `allowed-tools` 權限宣告**必須（MUST）**被忽略，除非使用者明確核准；任何本機磁碟快取也**必須（MUST）**排除在本機檔案系統 Skill 探索路徑之外，避免快取後的遠端位元組意外取得本機信任。

---

## 7. 橫向比較：`io.modelcontextprotocol/skills` 與 Prompts、Tools 及本機 Skills

| 比較維度 | `io.modelcontextprotocol/skills`（SEP-2640） | MCP `prompts` | MCP `tools` | 本機 `.agents/skills`（`SKILL.md`） |
| :--- | :--- | :--- | :--- | :--- |
| **核心定位** | 遠端程序性工作流程與輔助檔案 | 使用者觸發的參數化訊息範本 | 伺服器端可執行函式 | 本機儲存庫或使用者層級工作流程 |
| **觸發主體** | 模型或宿主的 Skill 載入流程 | 通常由使用者選取（如 `/` 指令） | 模型（`tools/call`） | 模型或宿主執行環境 |
| **多檔案支援** | 是（`SKILL.md` + 最多 512 檔 / 16 MiB，透過 `resources/read` 與 `resources/directory/read`） | 否（單一 Prompt 訊息陣列） | 否（結構化 JSON 參數與結果） | 是（直接透過本機檔案系統讀取） |
| **Context 佔用** | 漸進式揭露（先看 frontmatter，按需讀內文與檔案） | 僅在觸發時注入 | 工具 Schema 持續常駐於 Context | 漸進式揭露（先看 frontmatter） |
| **完整性與核准** | 逐檔 SHA-256 + `size` 清單；內容綁定核准 | 除傳輸層外無額外驗證 | 單次呼叫或工具層級核准 | 本機檔案系統信任 / Git 審查 |
| **信任邊界** | 不可信的遠端輸入；強制來源標記；封鎖 `allowed-tools` | 伺服器提供的範本 | 伺服器端執行 | 本機工作區 / 使用者信任 |

---

## 總結

`io.modelcontextprotocol/skills`（SEP-2640）為 MCP 伺服器提供了一套簡潔且可組合的標準，讓團隊能在不撐爆 Context Window、也不另造冗餘協定原語的前提下安全分發 Agent Skills。透過結合 `skills/list` 與 `skills/get` 清單、`skill://` 資源定址、選用的 `resources/directory/read` 目錄遍歷，以及嚴格的內容綁定 SHA-256 驗證，宿主得以在明確的信任邊界內探索並執行遠端工作流程。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/modelcontextprotocol/ext-skills" target="_blank" rel="noopener noreferrer">modelcontextprotocol/ext-skills (GitHub)</a> · <a href="https://github.com/modelcontextprotocol/ext-skills/blob/main/specification/beta/skills.mdx" target="_blank" rel="noopener noreferrer">Skills Extension Specification (Beta, 2026-07-28)</a> · <a href="https://github.com/modelcontextprotocol/ext-skills/blob/main/schema/beta/schema.ts" target="_blank" rel="noopener noreferrer">schema/beta/schema.ts</a> · <a href="https://github.com/modelcontextprotocol/ext-skills/blob/main/docs/rationale.md" target="_blank" rel="noopener noreferrer">Design Rationale (docs/rationale.md)</a> · <a href="https://modelcontextprotocol.io/seps/2640-skills-extension" target="_blank" rel="noopener noreferrer">SEP-2640: Skills Extension</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2640" target="_blank" rel="noopener noreferrer">PR #2640 (GitHub)</a> · <a href="https://modelcontextprotocol.io/extensions/skills/overview" target="_blank" rel="noopener noreferrer">MCP Skills Extension Overview</a> · <a href="https://modelcontextprotocol.io/community/working-groups/skills-over-mcp" target="_blank" rel="noopener noreferrer">Skills Over MCP Working Group</a></p>
