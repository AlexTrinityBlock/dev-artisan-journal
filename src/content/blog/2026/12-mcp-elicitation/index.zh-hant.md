---
title: "MCP Elicitation 深度解析：標準化使用者確認、Form／URL 雙模式與無狀態 MRTR 協議演進"
description: "深入解析 Model Context Protocol (MCP) Elicitation 機制：如何讓伺服器在工具執行中途向人類請求確認或補全參數，拆解 Form 模式（requestedSchema）與 URL 模式的邊界、accept/decline/cancel 回應語意、規範性安全準則，以及 2026-07-28 無狀態 Multi Round-Trip Requests（MRTR）架構演進。"
pubDate: 2026-12-04T00:35:37+01:00
category: "AI Engineering"
tags: ["MCP", "Elicitation", "JSON-RPC", "MRTR", "AI Agents", "Security"]
keywords: ["MCP Elicitation", "Model Context Protocol", "JSON-RPC", "MRTR", "Human-in-the-Loop", "Agentic AI", "AI 代理安全", "AI 工程師", "協定工程", "LLM 工具鏈"]
featured: false
author: "Alex Trinity"
readTime: "12 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "編輯部封面：結合 MCP 官方圖示、2026-07-28 Elicitation 規範預覽、Form 模式、URL 模式與 MRTR InputRequiredResult 摘要"
---

在建構 AI Agent 工具鏈時，開發者經常會撞上一道尷尬的牆：當 MCP Server 執行某個工具（例如 `tools/call`）到一半，突然發現缺少必要參數、遇到歧義需要人類拍板，或必須取得刪除資料、付款、第三方 OAuth 授權等高風險確認時，伺服器該怎麼辦？過去沒有標準協議時，工具只能直接報錯中斷、把一段非結構化文字丟回給 LLM 猜測，或是靠各自的旁路通知硬湊。**MCP Elicitation** 正是為了解決這個問題而生的標準化互動機制——它讓伺服器能在工具執行中途，**透過 Client 向人類使用者請求補充資訊或明確授權**，同時把介面渲染與資料分享的主權完整保留在 Client 手中。

<p class="mfig-source-note"><strong>官方規範與原始來源：</strong><a href="https://modelcontextprotocol.io/specification/2026-07-28/client/elicitation" target="_blank" rel="noopener noreferrer">Elicitation — Model Context Protocol (2026-07-28)</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr" target="_blank" rel="noopener noreferrer">Multi Round-Trip Requests (2026-07-28)</a> · <a href="https://modelcontextprotocol.io/docs/concepts/elicitation" target="_blank" rel="noopener noreferrer">Elicitation — MCP Documentation</a> · <a href="https://blog.modelcontextprotocol.io/posts/2026-07-28/" target="_blank" rel="noopener noreferrer">The 2026-07-28 Specification</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol" target="_blank" rel="noopener noreferrer">modelcontextprotocol/modelcontextprotocol</a></p>

更關鍵的是，Elicitation 自 `2025-06-18` 首次納入規範以來，經歷了 `2025-11-25`（新增 URL 模式與帶標題列舉）到 **`2026-07-28`（轉向無狀態 Multi Round-Trip Requests，簡稱 MRTR）** 的重大架構躍遷。許多開發者在網路上看到的教學仍停留在舊版有狀態的 `elicitation/create` 反向請求與 `elicitationId` 機制；本文將同步對照新舊規範，帶你從協議原理、雙模式 Schema、安全紅線到 TypeScript／Python SDK 實作一次徹底掌握。

<figure class="mfig-frame">
  <img src="/images/mcp-elicitation/fig01-official-spec-page.avif" alt="Model Context Protocol 2026-07-28 官方 Elicitation 規範頁面截圖" loading="eager" />
  <figcaption>圖 1：Model Context Protocol（2026-07-28 最新版）官方 Elicitation 規範頁面。此修訂版確立了以 MRTR 為基礎的無狀態多輪互動模型，並同時涵蓋 Form 與 URL 雙模式。來源：<a href="https://modelcontextprotocol.io/specification/2026-07-28/client/elicitation" target="_blank" rel="noopener noreferrer">modelcontextprotocol.io</a>。</figcaption>
</figure>

---

## 一、為什麼 MCP 需要 Elicitation？

在 MCP 的互動架構中，工具呼叫通常被視為一次「請求 → 回應」的單輪操作。但在真實企業場景裡，伺服器在收到 `tools/call` 之後，往往不可能在事前就把所有變數寫死在工具參數裡：

1. **動態補全缺失資訊：** 例如「幫我預約明天下午的會議室」，但伺服器發現該使用者同時擁有兩個部門帳號，或需要補充聯絡 Email 與人數上限。
2. **高風險操作的人類確認（Human-in-the-Loop）：** 當工具即將執行不可逆操作（如合併 PR、刪除生產環境資源、發送對外郵件）時，必須由人類親自確認而非交由模型自行決定。
3. **敏感憑證與第三方授權隔離：** 當伺服器需要使用者輸入 API Key、完成付款或授權第三方 OAuth 時，**這些機密絕對不應該經過 LLM 的 Context Window，也不該暴露給 MCP Client 本身**。

Elicitation 的核心設計哲學就是**關注點分離**：MCP Server 負責表達「我需要什麼資訊／確認」，而 **Client 全權掌控如何向使用者呈現 UI、何時允許送出、以及是否將資料回傳給 Server**。這讓同一個 MCP Server 可以無縫運行在 CLI、IDE、桌面應用程式或網頁對話介面中，而不必假設 Client 的介面形態。

為滿足上述不同風險等級的需求，Elicitation 提供兩種截然不同的模式：

- **Form 模式（`mode: "form"`）：** 帶內（in-band）結構化資料收集。Server 提供受限的 JSON Schema（`requestedSchema`），由 Client 渲染表單收集非敏感資料並回傳結構化物件。
- **URL 模式（`mode: "url"`）：** 帶外（out-of-band）安全導向。Server 提供一個外部 URL，由 Client 徵得使用者同意後在隔離的瀏覽器環境開啟；**除了 URL 本身之外，使用者在外部頁面輸入的任何資料都不會經過 Client 或 LLM**。

---

## 二、協議演進：`2025-06-18` → `2025-11-25` → `2026-07-28` 無狀態 MRTR

要看懂 Elicitation 的現況與歷史包袱，必須先把三個關鍵規範版本的差異攤開來看。尤其在 `2026-07-28` 版本中，MCP 核心引入了 **Multi Round-Trip Requests（MRTR）** 模式，徹底解決了早期有狀態 Session 在水平擴展與負載平衡下的痛點：

| 演進維度 | `2025-06-18`（初版） | `2025-11-25`（雙模式擴充） | `2026-07-28`（最新無狀態 MRTR） |
| :--- | :--- | :--- | :--- |
| **支援模式** | 僅有 Form 模式（尚未定義 `mode` 欄位） | 新增 **URL 模式**（`mode: "url"`）與帶標題列舉（`oneOf`／`anyOf`） | 同時支援 Form 模式與 URL 模式 |
| **能力宣告位置** | `initialize` 請求內的 `capabilities.elicitation: {}` | `initialize` 請求內的 `capabilities.elicitation: { form: {}, url: {} }`（空物件 `{}` 等同僅支援 Form） | 隨每次請求附帶於 `_meta["io.modelcontextprotocol/clientCapabilities"].elicitation: { form: {}, url: {} }`（無狀態核心已移除 `initialize`） |
| **傳輸與互動流程** | Server 在有狀態 Session 中主動發起 JSON-RPC 請求 `elicitation/create` | Server 主動發起 `elicitation/create`，並新增 `-32042` `URLElicitationRequiredError` 與 `notifications/elicitation/complete` | **MRTR 模式：** Server 直接回傳 `InputRequiredResult`（包含 `resultType: "input_required"`、`inputRequests`、`requestState`）；Client 取得輸入後攜帶 `inputResponses` 重試原請求 |
| **URL 模式關聯追蹤** | 不適用 | 依賴 `elicitationId`（UUID）與可選的 `notifications/elicitation/complete` 通知 | 移除 `elicitationId` 與完成通知；Server 將關聯狀態編碼於不透明的 `requestState` 中，待 Client 重試請求時驗證完成狀態 |

<figure class="mfig-frame">
  <img src="/images/mcp-elicitation/elicitation-mrtr-flow.svg" alt="MCP 2026-07-28 Elicitation 無狀態 MRTR 互動流程圖：呈現 Client 攜帶 clientCapabilities 呼叫 tools/call、Server 回傳 InputRequiredResult、Form 與 URL 雙模式分流，以及攜帶 inputResponses 與 requestState 重試原請求" loading="lazy" />
  <figcaption>圖 2：<code>2026-07-28</code> 無狀態 MRTR Elicitation 完整互動流。Server 不再於單一連線中掛起等待反向 JSON-RPC 請求，而是回傳 <code>InputRequiredResult</code> 結束該輪 HTTP 往返，再由 Client 攜帶 <code>inputResponses</code> 與 <code>requestState</code> 重試原請求。</figcaption>
</figure>

---

## 三、互動式規範沙盒：親手演練 Form／URL 與 MRTR 封包

在進入各模式細節前，你可以透過下方的互動式沙盒切換不同規範模式與使用者回應動作（`accept`／`decline`／`cancel`），即時觀察 `2026-07-28` MRTR 下的 `InputRequiredResult`、表單驗證結果與 URL 安全檢查提示：

<div id="mcpe-demo" data-locale="zh-hant"></div>
<script defer src="/js/mcp-elicitation-demo.js"></script>

---

## 四、能力協商（Capability Negotiation）：誰決定能不能問？

在 MCP 中，Server **絕對不能**擅自對不支援 Elicitation 的 Client 發出輸入請求。Client 必須明確宣告自己支援哪些 Elicitation 模式；只要宣告了 `elicitation` 能力，Client 就**必須（MUST）至少支援 `form` 或 `url` 其中一種模式**，而 Server 也**必須（MUST NOT）避免發送 Client 未宣告支援的模式**。

### `2026-07-28` 無狀態作法（Per-Request `_meta`）

由於 `2026-07-28` 的無狀態核心架構取消了全域有狀態的 `initialize` 握手，Client 改為在每一次請求的 `_meta` 中附帶能力宣告：

```json
{
  "_meta": {
    "io.modelcontextprotocol/clientCapabilities": {
      "elicitation": {
        "form": {},
        "url": {}
      }
    }
  }
}
```

為了向後相容，若 Client 僅傳送 `"elicitation": {}`，規範將其視為等同於 `{ "form": {} }`（僅支援 Form 模式）。

### `2025-11-25` 舊版有狀態作法（`initialize` 握手）

若你的團隊仍需維護基於 `2025-11-25` 有狀態 Session 的 Server 或 Client，能力宣告則位於連線建立時的 `initialize` 請求內：

```json
{
  "capabilities": {
    "elicitation": {
      "form": {},
      "url": {}
    }
  }
}
```

> **架構遷移重點：** 在 `2026-07-28` 的無狀態拓撲中，任何一個請求都可能被負載平衡器導向叢集裡的任意 Server 實例。把能力宣告放入每次請求的 `_meta`，並把對話進度交給 `requestState` 傳遞，正是實現「無黏性路由（No Sticky Routing）」的關鍵。

<figure class="mfig-frame">
  <img src="/images/mcp-elicitation/fig02-stateless-topology.avif" alt="MCP 2025-11-25 黏性路由有狀態拓撲與 2026-07-28 無狀態任意實例路由拓撲對比圖" loading="lazy" />
  <figcaption>圖 3：MCP 官方架構對比圖——上圖為 <code>2025-11-25</code> 必須依賴黏性 Session 與伺服器端記憶體狀態的舊版拓撲；下圖為 <code>2026-07-28</code> 無狀態架構，支援任意實例路由與水平擴展。來源：<a href="https://blog.modelcontextprotocol.io/posts/2026-07-28/" target="_blank" rel="noopener noreferrer">The 2026-07-28 Specification</a>。</figcaption>
</figure>

---

## 五、Form 模式（`mode: "form"`）與受限的 `requestedSchema`

當 Server 需要收集**非敏感的結構化資訊**時，會使用 Form 模式。在請求參數中指定 `mode: "form"`（若省略 `mode`，預設即為 `"form"`），並提供人類可讀的 `message` 與描述欄位結構的 `requestedSchema`。

為了讓各式各樣的 MCP Client（終端機、桌面端、網頁版）都能可預測地渲染出乾淨的表單，而不必實作一套完整的任意 JSON Schema 表單引擎，規範對 `requestedSchema` 施加了嚴格限制——**必須是扁平物件（Flat Object）**：禁止巢狀物件（nested objects）、禁止 `$ref` 引用，且陣列（`array`）僅限用於多選列舉。

目前 `requestedSchema.properties` 支援以下五類基礎型別：

1. **字串（String）：** `type: "string"`，可搭配 `title`、`description`、`minLength`、`maxLength`、`default`，以及有限的 `format`（僅支援 `"email"`、`"uri"`、`"date"`、`"date-time"`）。
2. **數值／整數（Number / Integer）：** `type: "number"` 或 `"integer"`，支援 `title`、`description`、`minimum`、`maximum`、`default`。
3. **布林值（Boolean）：** `type: "boolean"`，支援 `title`、`description`、`default`。
4. **單選列舉（Single-select Enum）：**
   - 無標題純值：`type: "string"`, `enum: ["Red", "Green", "Blue"]`
   - 帶顯示標題（SEP-1330）：`type: "string"`, `oneOf: [{ "const": "#FF0000", "title": "Red" }, ...]`
5. **多選列舉陣列（Multi-select Array）：**
   - 無標題純值：`type: "array"`, `minItems`, `maxItems`, `items: { "type": "string", "enum": [...] }`
   - 帶顯示標題（SEP-1330）：`type: "array"`, `items: { "anyOf": [{ "const": "#FF0000", "title": "Red" }, ...] }`

### `2026-07-28` MRTR Form 模式封包範例

在 MRTR 流程中，Server 會在 `InputRequiredResult.inputRequests` 陣列裡放入 `elicitation/create` 請求：

```json
{
  "method": "elicitation/create",
  "params": {
    "mode": "form",
    "message": "Please provide your contact information",
    "requestedSchema": {
      "type": "object",
      "properties": {
        "name": {
          "type": "string",
          "description": "Your full name"
        },
        "email": {
          "type": "string",
          "format": "email",
          "description": "Your email address"
        },
        "age": {
          "type": "number",
          "minimum": 18,
          "description": "Your age"
        }
      },
      "required": ["name", "email"]
    }
  }
}
```

當使用者填寫並確認送出後，Client 會在重試原請求時透過 `inputResponses` 回傳對應結果：

```json
{
  "action": "accept",
  "content": {
    "name": "Monalisa Octocat",
    "email": "octocat@github.com",
    "age": 30
  }
}
```

---

## 六、URL 模式（`mode: "url"`）：敏感憑證與第三方授權的安全邊界

只要涉及**密碼、API Key、Access Token、付款流程或第三方 OAuth 授權**，就必須切換到 URL 模式（SEP-1036）。這條模式的核心目的只有一個：**讓高敏感互動在受信任的外部網頁完成，徹底繞過 MCP Client 與 LLM 的上下文視窗**。

> **重要觀念釐清：URL 模式 ≠ MCP Authorization**
> 許多開發者容易混淆這兩者：
> - **MCP Authorization** 解決的是「如何讓 **MCP Client** 取得存取 **MCP Server** 的權限」。
> - **URL Mode Elicitation** 解決的則是「**MCP Server** 本身作為 OAuth Client，需要使用者授權它去存取**第三方資源伺服器**（例如 GitHub、Stripe、Google Drive），或直接在 Server 自己的受信任 HTTPS 頁面收集 API Key」。

### `2026-07-28` MRTR URL 模式封包範例

```json
{
  "method": "elicitation/create",
  "params": {
    "mode": "url",
    "url": "https://mcp.example.com/ui/set_api_key",
    "message": "Please provide your API key to continue."
  }
}
```

當使用者明確同意開啟該網址時，Client 會在重試請求的 `inputResponses` 中回傳：

```json
{
  "action": "accept"
}
```

請注意這裡**完全沒有 `content` 欄位**。在 `2026-07-28` 規範中，`action: "accept"` 僅代表「使用者同意開啟該 URL」；實際的憑證輸入或 OAuth 授權會在帶外瀏覽器中進行，Server 則透過加密或簽章後的 `requestState`（或後端儲存狀態）在 Client 重試原請求時驗證帶外流程是否已經完成。

（相較之下，舊版 `2025-11-25` 會在請求中附帶 `elicitationId` UUID，並允許 Server 透過 `-32042` `URLElicitationRequiredError` 錯誤碼與可選的 `notifications/elicitation/complete` 通知來協調完成狀態；這套機制在 `2026-07-28` 已被更簡潔的 `requestState` 取代。）

---

## 七、三種回應語意與規範性安全紅線

無論是 Form 模式還是 URL 模式，Client 回傳給 Server 的動作（`action`）嚴格分為三種語意，Server 必須據此決定後續邏輯：

1. **`"accept"`（同意）：** 使用者明確核准並送出。在 Form 模式下，`content` 包含通過 Schema 驗證的資料物件；在 URL 模式下，省略 `content`。
2. **`"decline"`（拒絕）：** 使用者明確按下「拒絕」或「不同意」（例如不想提供個資、拒絕開啟外部連結），省略 `content`。
3. **`"cancel"`（取消）：** 使用者在未做決定前直接關閉視窗、按下 `Esc`，或因瀏覽器無法載入頁面而中斷，省略 `content`。

### 開發者必守的四條規範性安全要求

MCP 規範在 Security Considerations 章節中寫下了明確的 **MUST / MUST NOT** 規範性要求，任何實作 Client 或 Server 的團隊都必須落實：

1. **Form 模式嚴禁收集機密（No Secrets in Form Mode）：** Server **絕對禁止（MUST NOT）** 使用 Form 模式要求使用者輸入密碼、API Key、Access Token 或信用卡／付款資訊；此類需求**必須（MUST）** 改用 URL 模式。
2. **明確的伺服器歸屬與知情同意：** Client **必須（MUST）** 清楚標示是「哪一個 MCP Server」正在提出請求、提供拒絕與取消按鈕、讓使用者在送出前檢視與編輯表單資料；在開啟 URL 前，**必須**顯示完整網址，特別凸顯網域名稱（Host/Domain），並在遇到 Punycode（IDN 混淆網域）時發出警示。
3. **URL 安全與瀏覽器環境隔離：**
   - Server **禁止（MUST NOT）** 在 `url` 參數中夾帶個人識別資訊（PII）、憑證或預先認證的 Token（Pre-authenticated URLs），且在非開發環境**應（SHOULD）** 強制使用 HTTPS。
   - Client **禁止（MUST NOT）** 自動預先抓取（prefetch）該 URL 或其詮釋資料、**禁止**在未經使用者明確同意前自動開啟，且**必須（MUST）** 在隔離的瀏覽器上下文中開啟（例如 iOS 上應使用 `SFSafariViewController`，而非可被宿主 App 注入腳本或側錄輸入的 `WKWebView`）。
4. **綁定使用者身分以防範釣魚攻擊（Phishing Mitigation）：** Server **必須（MUST）** 將 Elicitation 請求與已驗證的使用者身分綁定——例如在跳轉至第三方 OAuth 授權伺服器前，先於自家的 `/connect` 落地頁比對 MCP Authorization 的 `sub` 宣告與瀏覽器 Session Cookie——避免攻擊者誘導受害者點開連結並誤將受害者的帳號授權綁定到攻擊者的 Session 上。

<figure class="mfig-frame">
  <img src="/images/mcp-elicitation/fig03-mcp-inspector.avif" alt="MCP Inspector 官方開發除錯介面截圖" loading="lazy" />
  <figcaption>圖 4：官方 MCP Inspector 除錯工具介面。在本地開發與驗證 MCP Server 時，開發者可透過 Inspector 直接檢視工具呼叫、能力協商封包與互動式輸入測試流程。來源：<a href="https://github.com/modelcontextprotocol/docs" target="_blank" rel="noopener noreferrer">modelcontextprotocol/docs</a>。</figcaption>
</figure>

---

## 八、TypeScript 與 Python SDK 實作模式一覽

在主流官方 SDK 中，開發者不需要自己手組底層的 JSON-RPC 結構或處理繁瑣的驗證邏輯，SDK 已經將 Elicitation 封裝為直覺的非同步呼叫：

### TypeScript SDK（`@modelcontextprotocol/server`）

在 Server 端的工具處理函式中，透過 `ctx.mcpReq.elicitInput` 發起請求，並根據回傳的 `result.action` 分流處理：

```typescript
const result = await ctx.mcpReq.elicitInput({
  mode: "form",
  message: "Please provide your contact information",
  requestedSchema: {
    type: "object",
    properties: {
      name: { type: "string", description: "Your full name" },
      email: { type: "string", format: "email", description: "Your email address" },
    },
    required: ["name", "email"],
  },
});

if (result.action === "accept") {
  // 安全讀取 result.content.name 與 result.content.email
} else if (result.action === "decline") {
  // 使用者明確拒絕提供資訊
} else {
  // action === "cancel"，使用者關閉視窗或取消操作
}
```

而在 Client 端，則在初始化設定時宣告支援的模式：`capabilities: { elicitation: { form: {}, url: {} } }`，並註冊對應的 UI 處理回呼函式。

### Python SDK（`mcp` / `FastMCP`）

在 Python 生態中，透過工具函式注入 `ctx: Context`，即可直接呼叫 `await ctx.elicit(...)`，並搭配 Pydantic Model 或 Dataclass 取得強型別的結構化回傳結果：

```python
from pydantic import BaseModel, Field
from mcp.server.fastmcp import Context, FastMCP

mcp = FastMCP("ContactDemo")

class ContactInfo(BaseModel):
    name: str = Field(description="Your full name")
    email: str = Field(description="Your email address")

@mcp.tool()
async def register_user(ctx: Context) -> str:
    result = await ctx.elicit(
        message="Please provide your contact information",
        schema=ContactInfo,
    )
    if result.action == "accept" and result.data:
        return f"Registered: {result.data.name} ({result.data.email})"
    return f"Registration {result.action}."
```

*(註：實際方法簽章與欄位名稱如 `schema` / `response_type` 可能隨 `mcp` 套件版本演進而微調，建議在升級 SDK 至支援 `2026-07-28` MRTR 版本時對照官方範例確認。)*

---

## 結語

MCP Elicitation 填補了「自動化工具呼叫」與「人類主權決策」之間最後一塊關鍵拼圖。從 `2025-06-18` 的結構化表單、`2025-11-25` 補齊敏感資訊隔離的 URL 模式，到 `2026-07-28` 全面擁抱無狀態的 Multi Round-Trip Requests（MRTR），這套協議不僅讓 AI Agent 能夠在複雜任務中途安全地停下來「問清楚再做」，更確保企業級 MCP Server 能在無黏性路由的分散式架構下穩定擴展。

<p class="mfig-source-note"><strong>完整參考與原始規格索引：</strong><a href="https://modelcontextprotocol.io/specification/2026-07-28/client/elicitation" target="_blank" rel="noopener noreferrer">Elicitation (2026-07-28)</a> · <a href="https://modelcontextprotocol.io/specification/2025-11-25/client/elicitation" target="_blank" rel="noopener noreferrer">Elicitation (2025-11-25)</a> · <a href="https://modelcontextprotocol.io/specification/2025-06-18/client/elicitation" target="_blank" rel="noopener noreferrer">Elicitation (2025-06-18)</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr" target="_blank" rel="noopener noreferrer">Multi Round-Trip Requests (2026-07-28)</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/changelog" target="_blank" rel="noopener noreferrer">Key Changes (2026-07-28)</a> · <a href="https://modelcontextprotocol.io/docs/concepts/elicitation" target="_blank" rel="noopener noreferrer">Elicitation — MCP Documentation</a> · <a href="https://blog.modelcontextprotocol.io/posts/2026-07-28/" target="_blank" rel="noopener noreferrer">The 2026-07-28 Specification</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/1036" target="_blank" rel="noopener noreferrer">SEP-1036 (PR #1036)</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/1330" target="_blank" rel="noopener noreferrer">SEP-1330 (PR #1330)</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2322" target="_blank" rel="noopener noreferrer">SEP-2322 (PR #2322)</a> · <a href="https://github.com/modelcontextprotocol/typescript-sdk" target="_blank" rel="noopener noreferrer">typescript-sdk</a> · <a href="https://github.com/modelcontextprotocol/python-sdk" target="_blank" rel="noopener noreferrer">python-sdk</a></p>
