---
title: "用程式碼執行駕馭 MCP：Anthropic 如何開創 Code Mode，解決大數據膨脹、PII 隱私隔離與漸進式工具探索"
description: "深度解析 Anthropic〈Code execution with MCP: Building more efficient agents〉：如何將 MCP 伺服器建模為 TypeScript 檔案系統 API，實現 98.7% Token 縮減（150,000 降至 2,000）、在沙箱內過濾萬筆試算表與自動去識別化 PII，並奠定 Cloudflare Code Mode、Pydantic Monty 與 FastMCP CodeMode 的架構基石。"
pubDate: 2026-12-13T07:55:00+01:00
category: "AI Engineering"
tags: ["MCP", "Code Mode", "AI Agents", "Anthropic", "Context Engineering", "TypeScript", "Sandboxing", "PII Privacy"]
keywords: ["Code execution with MCP", "Anthropic Code Mode 教學", "Model Context Protocol 最佳化", "漸進式工具揭露 Progressive Disclosure", "search_tools detail_level 參數", "MCP Token 減少 98.7%", "中間結果膨脹 Intermediate Result Bloat", "Context Window 過載", "沙箱內數據過濾與聚合", "PII 去識別化 Tokenization MCP", "Agent 狀態持久化 SKILL.md", "Cloudflare Code Mode V8 Isolates", "Pydantic Monty 沙箱", "FastMCP CodeMode 轉換", "TypeScript MCP 虛擬檔案系統", "JSON-RPC 工具呼叫開銷", "降低 Agent TTFT 延遲", "企業級 AI Agent 隱私隔離", "AI Agent 處理大型試算表", "可重複使用 Agent Skills 工作區", "LLM 控制流程 Promise.all", "AI 工程上下文管理"]
featured: false
author: "Alex.Hsiao"
readTime: "13 分鐘閱讀"
cardImage: ./cover.webp
cardImageAlt: "Anthropic Code Execution with MCP 架構專題封面，呈現漸進式檔案系統工具探索與沙箱內 PII 隔離機制"
---

# 用程式碼執行駕馭 MCP：Anthropic 如何開創 Code Mode，解決大數據膨脹、PII 隱私隔離與漸進式工具探索

當 Anthropic 在 2024 年 11 月推出 **Model Context Protocol（MCP）** 時，它解決了一個極度棘手的整合問題：開發者不再需要為每個 AI 模型與外部服務的組合撰寫客製化膠水程式碼，只要實作一次 MCP，就能讓 Agent 接入數千個社群伺服器。然而到了 2025 年底，當企業團隊把生產環境的 Agent 同時掛載數十個 MCP 伺服器、上千個工具時，卻撞上了一堵硬牆：在開場就把所有工具 Schema 塞進模型上下文，並讓龐大的中間查詢結果在模型之間反覆來回，會讓 Agent 變得又慢、又貴、還容易出錯。

2025 年 11 月 4 日，Anthropic 工程師 Adam Jones 與 Conor Kelly 發表了里程碑式的工程文章——《**Code execution with MCP: Building more efficient agents**》。這項設計與 Cloudflare 同期提出的 **「Code Mode」** 不謀而合，提出了一個看似簡單卻影響深遠的架構翻轉：不要再強迫大型語言模型（LLM）透過死板的 JSON 函式呼叫逐一觸發工具，而是**將 MCP 伺服器呈現為沙箱環境中的 TypeScript 程式碼 API**。這個架構轉變把原本需要 **150,000 Tokens** 的工作負載壓縮到 **2,000 Tokens（節省 98.7%）**，讓上萬筆試算表與敏感客戶個資完全不進入模型上下文，並為後來的 Cloudflare V8 Isolate（V8 引擎內的輕量級隔離 JavaScript/WebAssembly 執行環境）Code Mode、Pydantic Monty 以及 FastMCP `CodeMode` 奠定了標準藍圖。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://www.anthropic.com/engineering/code-execution-with-mcp" target="_blank" rel="noopener noreferrer">Code execution with MCP: Building more efficient agents</a> · <a href="https://blog.cloudflare.com/code-mode/" target="_blank" rel="noopener noreferrer">Cloudflare: Code Mode</a> · <a href="https://gofastmcp.com/docs/servers/transforms/code-mode" target="_blank" rel="noopener noreferrer">FastMCP: Code Mode Transform</a> · <a href="https://github.com/pydantic/monty" target="_blank" rel="noopener noreferrer">pydantic/monty</a></p>

<figure class="mfig">
  <img src="/images/anthropic-code-execution-with-mcp/fig01-anthropic-code-execution-official.avif" alt="Anthropic 官方工程圖解，對比傳統直接 MCP 工具呼叫與透過程式碼執行操作 MCP 伺服器的差異" loading="lazy" />
  <figcaption>圖 1 — Anthropic 官方工程示意圖，對比傳統直接呼叫 MCP 工具（所有定義與中間結果都必須經過模型）與「以程式碼執行操作 MCP」的架構差異。來源：<a href="https://www.anthropic.com/engineering/code-execution-with-mcp" target="_blank" rel="noopener noreferrer">anthropic.com/engineering/code-execution-with-mcp</a>。</figcaption>
</figure>

---

## 1. 核心觀念白話導讀與術語速查表

如果你平時熟悉的是後端 Web 開發或基礎設施，而不是 AI 研究領域，MCP 效能最佳化的術語一開始可能會顯得有些抽象。以下用工程師最直覺的白話，逐一釐清本文會用到的所有專有名詞：

- **MCP（Model Context Protocol，模型上下文協定）：** 由 Anthropic 主導的開放標準，就像是「AI Agent 界的 USB-C」。你的 Agent 應用程式內建一個 **MCP Client（客戶端）**，就能透過統一協定連接多個封裝了 Google Drive、Salesforce、Slack 或內部資料庫的 **MCP Server（伺服器）**，不必再為每個服務手寫不同格式的 REST 轉接器。
- **JSON-RPC：** 一種以 JSON 編碼的輕量級遠端程序呼叫（RPC）協定。傳統 MCP Client 與 Server 之間，就是靠結構化的 JSON-RPC 訊息來交換工具定義與執行結果。
- **Context Window（上下文視窗）：** LLM 在單次推論中的「工作記憶體」上限。系統提示詞、工具定義、使用者提問、中間工具回傳值與模型生成的回答，全部都必須塞進這個固定大小的 Token 預算裡。
- **Token Bloat（Token 膨脹）：** 把大量用不到的工具說明書或原始資料整包倒進 Context Window，白白佔用工作記憶體。每多一個多餘的 Token，都會直接拉高 API 費用並拖慢回應速度。
- **Progressive Disclosure（漸進式揭露）：** 介面與系統設計的經典原則——「需要時才展開細節」。與其在模型讀懂問題前就把 500 份工具手冊全部攤在桌上，不如讓模型先瀏覽目錄或執行輕量搜尋，只載入完成當前任務所需的那 2、3 個工具。
- **`detail_level`（詳細層級參數）：** 加在 `search_tools` 搜尋工具上的參數，讓 Agent 可以自己決定要拿回多少中繼資料——例如只看工具名稱（`name`）、名稱加簡介（`name + description`），或只有在確定要呼叫時才讀取完整的參數 Schema。
- **TypeScript SDK / API：** 與其把工具暴露成單發式的 JSON Schema，Agent Harness（包覆 LLM 與沙箱的宿主協調層）會為每個工具生成具備強型別註記的 TypeScript 包裝函式（例如 `gdrive.getDocument(...)`），底層統一呼叫 `callMCPTool(...)`。因為 LLM 在訓練過程中看過海量 TypeScript 程式碼，組合這類 API 幾乎是本能。
- **Sandbox（沙箱環境）：** 一個受到嚴格隔離的程式碼執行環境（例如容器、MicroVM、V8 Isolate 或以 Rust 編寫的輕量 Python 直譯器），具備明確的 CPU、記憶體、檔案系統與網路存取上限，確保 Agent 寫出的程式碼不會傷及宿主機。
- **Control Flow（控制流程）：** 程式語言中最基本的 `if/else` 條件判斷、`while` 迴圈、`try/catch` 例外處理與 `Promise.all` 並發執行。在沙箱中直接用程式碼跑完這些邏輯，就不需要每走一步就回頭問一次 LLM。
- **Round-Trip Latency（往返延遲）與 TTFT：** 每次 Agent 停下來把工具結果送回 LLM、等待模型吐出下一步指令，都要付出一次網路與推論往返成本。**TTFT（Time to First Token，首字延遲）** 是模型開始輸出第一個字元前的等待時間；減少無謂的 LLM 輪次就能大幅壓低端到端延遲。
- **PII（Personally Identifiable Information，個人可識別資訊）：** 電子郵件信箱、手機號碼、真實姓名或客戶 ID 等敏感欄位，在企業合規場景下絕不該直接暴露在 LLM 提示詞或第三方模型供應商的紀錄中。
- **Tokenization（隱私去識別化 / 代幣化）：** 請注意不要與 LLM 切分文字的 Subword Token 搞混！在資料安全領域，**PII Tokenization** 指的是由 MCP Client 在資料送進模型前進行攔截，把真實個資替換成 `[EMAIL_1]`、`[PHONE_1]` 這類不透明的佔位符；等下游工具真的要寫入目標系統時，再由 Client 查表還原成真實資料。
- **State Persistence（狀態持久化）與 `SKILL.md`：** 讓 Agent 把中間處理完的檔案（如 `./workspace/leads.csv`）與經過驗證的輔助函式（如 `./skills/save-sheet-as-csv.ts`）寫入硬碟。只要再為這些函式加上一份 `SKILL.md` 說明檔，臨時寫出的腳本就能升級為可重複呼叫的結構化 **Agent Skill**。

### 關鍵術語速查表

| 術語 | 白話意義 | 在 Code Mode MCP 中的關鍵角色 |
| :--- | :--- | :--- |
| **MCP / JSON-RPC** | 連接 Agent 與外部工具的通用 JSON 協定 | 統一了工具整合，但傳統做法會把所有 Schema 塞爆上下文 |
| **Context Window** | LLM 單次請求的固定工作記憶體 | 被未使用的工具定義佔滿後，模型推理空間與準確度都會下降 |
| **Progressive Disclosure** | 透過目錄瀏覽或 `search_tools` 按需載入工具 | 將前置提示詞規模壓縮高達 **98.7%**（`150k → 2k` Tokens） |
| **`detail_level`** | `search_tools` 控制回傳詳盡度的參數 | 先用低成本掃描工具目錄，最後才讀取完整型別定義 |
| **Sandbox（沙箱）** | 具備 CPU、記憶體與 I/O 隔離限制的執行環境 | 安全執行 LLM 動態生成的 TypeScript 或 Python 程式碼 |
| **Control Flow（控制流）** | 在程式碼內執行迴圈、條件與 `Promise.all` | 用單次原生執行取代緩慢的多輪 LLM 工具呼叫往返 |
| **PII Tokenization** | 在 Client 邊界將真實 Email/電話替換為 `[EMAIL_1]` | 讓敏感資料在工具間安全流動，完全不進入 LLM 上下文 |
| **State 與 `SKILL.md`** | 持久化 `./workspace` 檔案與文件化的函式模組 | 讓 Agent 能斷點續傳長任務，並持續累積可重用技能庫 |

---

## 2. 傳統 MCP 的兩大架構瓶頸

在標準的「直接工具呼叫（Direct Tool-Calling）」MCP 客戶端中，流程非常直覺：Client 連上所有設定好的 MCP Server，抓回每一個工具的 JSON Schema，全部塞進模型的 System Prompt，接著等待模型一次發出一個結構化的工具呼叫。當工具只有 5 到 10 個時，這套做法毫無問題；但一旦進入企業級規模——同時掛載 Google Drive、Salesforce、Slack、Jira、GitHub 與內部資料庫等數百甚至上千個工具時，兩個結構性瓶頸會立刻拖垮成本與穩定度。

### 瓶頸一：Context Window 過載（Tool Definitions Overload）

每個 MCP 工具定義都包含名稱、文字描述、參數型別、列舉值與回傳結構說明：

```text
gdrive.getDocument
Description: Retrieves a document from Google Drive
Parameters:
  documentId (required, string): The ID of the document to retrieve
  fields (optional, string): Specific fields to return
Returns: Document object with title, body content, metadata, permissions, etc.

salesforce.updateRecord
Description: Updates a record in Salesforce
Parameters:
  objectType (required, string): Type of Salesforce object (Lead, Contact, Account, etc.)
  recordId (required, string): The ID of the record to update
  data (required, object): Fields to update with their new values
Returns: Updated record object with confirmation
```

當 Agent 連接上千個工具時，光是在開場把所有定義載入上下文，就必須讓模型先吞下**數十萬個 Tokens，甚至還沒開始讀使用者的真實請求**。每一輪對話你都在為這些固定負載付費，TTFT 延遲節節攀升，注意力機制也會因為無關的 Schema 過多而變鈍。

### 瓶頸二：中間結果膨脹（Intermediate Result Bloat）

更致命的是，在直接呼叫模式下，**每一次工具回傳的中間結果都必須經過模型的 Context Window**。想像一個常見的任務：「*從 Google Drive 下載我的會議逐字稿，並附加到 Salesforce 潛在客戶紀錄中。*」

在傳統 MCP 迴圈裡會發生什麼事？

1. 模型呼叫 `gdrive.getDocument(documentId: "abc123")`。
2. MCP Client 把整份逐字稿原封不動塞進模型的 Context Window。
3. 模型接著必須在呼叫 `salesforce.updateRecord(...)` 時，**把整份逐字稿一個字不漏地重新輸出到 `Notes` 參數裡**。

一場兩小時的業務會議逐字稿，往往就高達 **50,000 Tokens——而且整份資料在模型裡來回流了兩次**。如果遇到更大的文件或數 MB 的報表，還會直接撞破 Context Window 上限導致工作流崩潰；就算沒爆掉，要求 LLM 在工具參數之間逐字複製數萬個 Token，也極易出現漏字、截斷或幻覺竄改。

---

## 3. Anthropic 的架構翻轉：將 MCP 伺服器建模為檔案系統程式碼 API

Anthropic 的核心洞見（與 Cloudflare 提出的「Code Mode」完全一致）在於：**LLM 本來就極度擅長瀏覽檔案系統與撰寫 TypeScript**。與其把 MCP 工具當成扁平的 JSON-RPC Schema 硬塞進提示詞，不如讓 Agent Harness 把所有已連接的 MCP 伺服器，映射成一棵**具備強型別的 TypeScript 模組目錄樹**。

### 以 `./servers/<server>/<tool>.ts` 呈現工具介面

每個 MCP 工具都會被封裝成一個簡潔、可自我說明的 TypeScript 函式，底層再透過 `callMCPTool` 橋接回 MCP Client：

```typescript
// ./servers/google-drive/getDocument.ts
import { callMCPTool } from "../../../client.js";

interface GetDocumentInput {
  documentId: string;
}

interface GetDocumentResponse {
  content: string;
}

/* Read a document from Google Drive */
export async function getDocument(
  input: GetDocumentInput
): Promise<GetDocumentResponse> {
  return callMCPTool<GetDocumentResponse>('google_drive__get_document', input);
}
```

現在看看同一個「Google Drive 逐字稿寫入 Salesforce」任務，改由 Agent 撰寫程式碼時會變成什麼樣子：

```typescript
// Read transcript from Google Docs and add to Salesforce prospect
import * as gdrive from './servers/google-drive';
import * as salesforce from './servers/salesforce';

const transcript = (await gdrive.getDocument({ documentId: 'abc123' })).content;
await salesforce.updateRecord({
  objectType: 'SalesMeeting',
  recordId: '00Q5f000001abcXYZ',
  data: { Notes: transcript }
});
```

注意這裡發生的質變：
- **逐字稿 Token 零消耗：** `transcript` 只是沙箱執行環境中的一個區域變數，直接從 `gdrive.getDocument` 流進 `salesforce.updateRecord`，完全不經過 LLM，也不會有複製貼上的錯誤風險。
- **極小化的 Schema 佔用：** 模型只讀取了完成這個任務真正需要的兩個 TypeScript 定義檔。

### 漸進式揭露與 `search_tools(detail_level)`

既然不預先載入全部工具，Agent 怎麼知道有 `getDocument.ts` 和 `updateRecord.ts`？Anthropic 提出了兩種互補的**漸進式揭露（Progressive Disclosure）**機制：

1. **檔案系統探索：** Agent 先列出 `./servers/` 目錄確認有哪些服務（如 `google-drive`、`salesforce`、`slack`），再列出目標資料夾下的檔案，最後只讀取 `getDocument.ts` 與 `updateRecord.ts` 的介面定義。
2. **附帶 `detail_level` 的 `search_tools`：** 當工具數量極為龐大時，伺服器或 Harness 可以提供 `search_tools` 搜尋工具並開放 `detail_level` 參數——讓 Agent 先用**僅回傳名稱**的模式快速掃描，再用**名稱＋簡介**篩選候選工具，最後才對確定要用的 1～2 個工具拉取**完整 Schema**。

在 Anthropic 的實測案例中，從「預先載入全部工具定義」改為「透過檔案系統／程式碼按需探索」，Token 消耗直接從 **150,000 Tokens 暴降到 2,000 Tokens——時間、成本與 Token 用量同步節省了 98.7%**。

<figure class="mfig">
  <img src="/images/anthropic-code-execution-with-mcp/fig02-mcp-filesystem-discovery-zh-hant.svg" alt="圖解傳統預先載入 150,000 Tokens 工具定義與漸進式檔案系統探索 2,000 Tokens 的對比" loading="lazy" />
  <figcaption>圖 2 — 漸進式工具探索：Agent 不再一次吞下所有 MCP Schema（150,000 Tokens），而是探索 <code>./servers/</code> 或呼叫 <code>search_tools(detail_level)</code> 按需讀取 TypeScript 模組（2,000 Tokens，減少 98.7%）。</figcaption>
</figure>

---

## 4. 沙箱內大數據過濾、控制流程、PII 隱私隔離與狀態持久化

一旦 Agent 擁有程式碼執行沙箱、檔案系統讀寫權限以及 MCP Client 橋接器，軟體工程領域累積數十年的成熟模式就能直接套用到 AI Agent 身上。

### 1. 沙箱內大型資料過濾與聚合

假設 Agent 需要檢查一份 **10,000 列的 Google 試算表**裡的待處理訂單。傳統直接呼叫 `gdrive.getSheet` 會把 10,000 列全部灌進 LLM 上下文讓模型人工篩選；在 Code Mode 下，過濾直接發生在沙箱記憶體裡：

```typescript
const allRows = await gdrive.getSheet({ sheetId: 'abc123' });
const pendingOrders = allRows.filter(row => row["Status"] === 'pending');

console.log(`Found ${pendingOrders.length} pending orders`);
console.log(pendingOrders.slice(0, 5)); // Only log first 5 for review
```

模型最終看到的只有總筆數與**前 5 筆資料，而不是 10,000 筆**。同樣的技巧也適用於 `GROUP BY` 統計聚合、跨資料源 Join（例如把 Stripe 帳單與 Postgres 使用者表對齊），或只擷取特定欄位——完全不必替用不到的資料列付費。

### 2. 原生控制流程：擺脫多輪 LLM 往返

傳統工具呼叫迫使 LLM 充當一個又慢又貴的 `while` 迴圈：發送一次呼叫、等結果回來、再思考下一步。透過程式碼執行，Agent 可以把**迴圈、條件樹、`Promise.all` 並發與 `try/catch` 重試**一次寫在同一個腳本裡。

例如，在 Slack 頻道輪詢等待部署完成通知：

```typescript
let found = false;
while (!found) {
  const messages = await slack.getChannelHistory({ channel: 'C123456' });
  found = messages.some(m => m.text.includes('deployment complete'));
  if (!found) await new Promise(r => setTimeout(r, 5000));
}
console.log('Deployment notification received');
```

與其讓模型與工具之間來回折返 10 幾輪、每次都夾帶休眠指令，不如讓沙箱在本地跑完輪詢迴圈，直到出現 `'deployment complete'` 才喚醒模型。把 `if/else` 判斷交給執行環境，也能省下每個分支決策的 **TTFT 延遲**。

### 3. 保護隱私的 PII Tokenization

因為中間變數預設只留在沙箱內，模型只能看到腳本明確 `console.log` 或回傳的內容。針對更敏感的合規工作負載，Anthropic 進一步示範了**由 MCP Client 自動執行的 PII 去識別化（Tokenization）**：

```typescript
const sheet = await gdrive.getSheet({ sheetId: 'abc123' });
for (const row of sheet.rows) {
  await salesforce.updateRecord({
    objectType: 'Lead',
    recordId: row.salesforceId,
    data: {
      Email: row.email,
      Phone: row.phone,
      Name: row.name
    }
  });
}
console.log(`Updated ${sheet.rows.length} leads`);
```

就算 Agent 為了除錯而試圖印出 `sheet.rows`，MCP Client 會在資料抵達模型前先攔截並替換 PII：

```typescript
// What the agent would see, if it logged sheet.rows:
[
  { salesforceId: '00Q...', email: '[EMAIL_1]', phone: '[PHONE_1]', name: '[NAME_1]' },
  { salesforceId: '00Q...', email: '[EMAIL_2]', phone: '[PHONE_2]', name: '[NAME_2]' },
  // ...
]
```

當腳本把 `row.email` 傳給 `salesforce.updateRecord` 時，MCP Client 再透過內部對照表把 `[EMAIL_1]` **還原（Untokenize）**為真實信箱。客戶的真實 Email、電話與姓名就這樣安全地從 Google Sheets 流向 Salesforce，**全程不曾進入 LLM 的上下文視窗**，工程團隊也能藉此設定確定性的資安規則，精準控管哪些系統允許還原哪類資料。

<figure class="mfig">
  <img src="/images/anthropic-code-execution-with-mcp/fig03-in-sandbox-pii-and-filtering-zh-hant.svg" alt="圖解沙箱內將萬筆資料過濾為五筆，以及 MCP Client 在 Google Sheets 與 Salesforce 之間進行 PII Tokenization" loading="lazy" />
  <figcaption>圖 3 — 沙箱內資料衛生隔離：10,000 筆試算表先過濾為 5 筆再輸出給模型，同時由 MCP Client 將 PII 替換為 <code>[EMAIL_1]</code>、<code>[PHONE_1]</code>，確保真實個資絕不進入 LLM 上下文。</figcaption>
</figure>

### 4. 狀態持久化與可重用的 `SKILL.md` 技能庫

賦予沙箱讀寫 `./workspace` 目錄的能力後，Agent 就能把長任務的中間狀態存成檔案，隨時斷點續傳：

```typescript
const leads = await salesforce.query({
  query: 'SELECT Id, Email FROM Lead LIMIT 1000'
});
const csvData = leads.map(l => `${l.Id},${l.Email}`).join('\n');
await fs.writeFile('./workspace/leads.csv', csvData);

// Later execution picks up where it left off
const saved = await fs.readFile('./workspace/leads.csv', 'utf-8');
```

更進一步，當 Agent 成功寫出一套穩定運作的邏輯，它可以把該函式持久化到 `./skills/` 資料夾，並搭配一份 **`SKILL.md`** 說明文件，讓未來的任何執行輪次都能直接匯入重用：

```typescript
// In ./skills/save-sheet-as-csv.ts
import * as gdrive from './servers/google-drive';

export async function saveSheetAsCsv(sheetId: string) {
  const data = await gdrive.getSheet({ sheetId });
  const csv = data.map(row => row.join(',')).join('\n');
  await fs.writeFile(`./workspace/sheet-${sheetId}.csv`, csv);
  return `./workspace/sheet-${sheetId}.csv`;
}
```

隨著時間推移，Agent 會為自己累積出一套經過驗證的高階工具箱，而不必每次都從零重寫樣板程式。

### 必須權衡的代價：沙箱維運與安全成本

Anthropic 也坦率指出，程式碼執行並非沒有代價。比起單純的 JSON-RPC 工具呼叫，讓模型動態執行程式碼需要建置**安全沙箱**，並落實嚴格的資源上限（CPU／記憶體／執行逾時）、網路出口隔離與監控機制。工程團隊必須將這些基礎設施成本與 Token 節省、延遲下降帶來的收益一併評估。

---

## 5. 從 Anthropic 出發：Code Mode MCP 生態系的演進光譜

Anthropic 在 2025 年 11 月發表的這套模式並未停留在概念驗證，而是迅速催生了橫跨 TypeScript／Edge 與 Python 生態系的專門執行環境。儘管底層哲學完全一致（以「漸進式探索＋沙箱執行程式碼」取代膨脹的工具目錄與多輪往返），各家實作分別針對不同執行邊界做了深度最佳化：

| 實作方案 | 語言與沙箱技術 | 工具探索機制 | 核心優勢 |
| :--- | :--- | :--- | :--- |
| **Anthropic Code Execution with MCP** | TypeScript / Node 或 Deno 沙箱 | `./servers/` 虛擬檔案系統 + `search_tools(detail_level)` | 奠定漸進式揭露、PII Tokenization 與 `./skills` + `SKILL.md` 持久化標準藍圖 |
| **Cloudflare Code Mode** | TypeScript / **V8 Isolates**（Dynamic Worker Loaders） | 固定雙工具介面：`search()` + `execute()` | 次毫秒級 Isolate 冷啟動；將數千個 Cloudflare API 端點壓縮為固定 **~1,000 Tokens** 佔用 |
| **Pydantic Monty（`pydantic/monty`）** | Python 子集 / **Rust 編寫的微直譯器** | 由宿主程式注入指定 Python 函式 | 微秒級啟動且零容器開銷；預設完全隔離檔案系統、網路與環境變數 |
| **FastMCP `CodeMode`** | Python / `MontySandboxProvider`（可抽換） | `Search` + `GetSchemas` + `execute` 轉換層 | 透過 `transforms=[CodeMode(...)]` 無痛套用到現有 Python FastMCP 伺服器並限制記憶體與秒數 |

這四大實作共同勾勒出工具密集型 AI Agent 的現代標準架構：**由 LLM 以程式碼規劃流程，由沙箱就地過濾大數據並隔離隱私，最後由 MCP Client 安全地橋接外部系統。**

---

## 6. 給工程團隊的落地建議

1. **先盤點工具數量與資料體積：** 如果你的 Agent 只掛載不到 10 個輕量工具、回傳幾百字以內的 JSON，直接用傳統 MCP 呼叫最簡單也最省維運成本；一旦工具數突破數十個或經常處理萬筆以上報表，就該切換到 Code Mode。
2. **為搜尋介面加上 `detail_level`：** 不要在搜尋結果裡一次回傳所有參數 Schema。先讓模型用名稱列表掃描，再看簡介，最後只對確定要呼叫的 1～3 個工具拉取完整型別定義。
3. **守住 MCP Client 邊界的 PII 紅線：** 把 MCP Client 當成資安閘道器——在資料進到沙箱標準輸出（`stdout`）前先將 Email、電話與機密代幣化，只允許在授權的下游工具呼叫時還原。
4. **區分暫存工作區與可重用技能：** 把中途產出的 CSV 或 JSON 留在 `./workspace/`，把驗證過的高頻工作流提煉進 `./skills/` 並附上清楚的 `SKILL.md` 契約。

<p class="mfig-source-note"><span class="mfig-source-label">REFERENCES &amp; PRIMARY SOURCES</span> <a href="https://www.anthropic.com/engineering/code-execution-with-mcp" target="_blank" rel="noopener noreferrer">Code execution with MCP: Building more efficient agents</a> (Anthropic Engineering, Nov 4, 2025) · <a href="https://blog.cloudflare.com/code-mode/" target="_blank" rel="noopener noreferrer">Code Mode: the better way to use MCP</a> (Cloudflare) · <a href="https://blog.cloudflare.com/code-mode-mcp/" target="_blank" rel="noopener noreferrer">Code Mode MCP Server</a> (Cloudflare) · <a href="https://gofastmcp.com/docs/servers/transforms/code-mode" target="_blank" rel="noopener noreferrer">FastMCP CodeMode Transform Docs</a> · <a href="https://github.com/pydantic/monty" target="_blank" rel="noopener noreferrer">pydantic/monty on GitHub</a></p>
