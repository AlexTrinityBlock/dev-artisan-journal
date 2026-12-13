---
title: "用程式遙控 OpenCode：深入 @opencode-ai/sdk 與 V2 記憶體內架構演進"
description: "以白話與架構圖解析 @opencode-ai/sdk（v1.19.6）與 V2 世代 @opencode/sdk（v2.5.1）：OpenCode 如何從終端機工具化身為可程式化的 TypeScript 引擎，從子程序 HTTP 伺服器演進到零網路跳轉的記憶體內路由、Session、SSE 事件串流、Worktree 隔離與 Cloudflare Durable Objects。"
pubDate: 2026-12-10T16:14:00+01:00
category: "AI Engineering"
tags: ["opencode", "typescript", "ai-agents", "sdk", "sse", "cloudflare-workers"]
keywords: ["OpenCode SDK", "@opencode-ai/sdk", "@opencode/sdk V2", "TypeScript AI 引擎", "SSE 事件串流", "Cloudflare Durable Objects", "Git Worktree 隔離", "AI 工程師", "AI Coding Agent", "Agentic AI 架構"]
featured: false
author: "Alex Trinity"
readTime: "8 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "解析 @opencode-ai/sdk 與 @opencode/sdk 的專題封面圖：涵蓋 TypeScript 可程式化控制、Session 與 SSE 事件串流，以及 V2 記憶體內架構"
---

# 用程式遙控 OpenCode：深入 `@opencode-ai/sdk` 與 V2 記憶體內架構演進

當你在終端機打開 **OpenCode** 時，就像親自坐在駕駛座上：輸入提示詞、看著代理（Agent）讀取檔案、確認修改並閱讀結果。這種互動方式在真人操作時非常順手，但如果今天你想讓 **GitHub Actions 自動化流程**、**Slack 機器人**、**自訂 IDE 擴充套件** 或 **批次重構腳本** 主動驅動 OpenCode，該怎麼辦？

<p class="mfig-source-note"><strong>原文與官方連結：</strong> <a href="https://opencode.ai/docs/build/sdk/" target="_blank" rel="noopener noreferrer">OpenCode SDK Overview</a> · <a href="https://github.com/anomalyco/opencode" target="_blank" rel="noopener noreferrer">OpenCode GitHub Repository</a> · <a href="https://github.com/anomalyco/opencode/tree/v1.19.6/packages/sdk/js" target="_blank" rel="noopener noreferrer">@opencode-ai/sdk v1.19.6 Source</a></p>

這正是 **`@opencode-ai/sdk`**（以及新一代 **`@opencode/sdk`**）誕生的原因。你不需要用脆弱的文字解析硬去包一層 CLI 指令，而是透過 SDK 把 OpenCode 變成一個**型別安全的可程式化引擎**，直接從 TypeScript 程式碼裡發號施令。

<figure class="mfig-frame">
<img src="/images/opencode-ai-sdk/fig01-opencode-docs-official.avif" width="1200" height="630" alt="OpenCode SDK 官方文件總覽頁截圖，展示 @opencode/sdk 記憶體內主機、Worktree 隔離、事件串流與外掛客製化" loading="lazy" />
<figcaption>FIG 01 // OpenCode SDK 官方文件總覽（<a href="https://opencode.ai/docs/build/sdk/" target="_blank" rel="noopener noreferrer">opencode.ai/docs/build/sdk</a>），介紹 V2 記憶體內主機、Worktree、SSE 事件串流與外掛客製化機制。</figcaption>
</figure>

## 1. 遙控改裝套件比喻：為什麼需要 SDK？

可以把 OpenCode 的終端機介面（TUI）想像成**親自開車**：手握方向盤與踏板，即時看著路況做決定。

而 **`@opencode-ai/sdk`**（npm 版本 `v1.19.6`）就像在引擎蓋下加裝一套**線控遙控改裝套件**。底層的引擎、煞車與感測器依然是同一套 OpenCode 執行環境（讀檔、工具呼叫、模型路由、對話狀態），但現在握著遙控器的是你的 TypeScript 程式碼：

- **CI/CD 管線**可以自動開啟工作階段，審查 Pull Request 或修復失敗的測試。
- **Slack / Discord 機器人**能直接對著即時程式碼庫回答工程問題。
- **IDE 外掛與自訂儀表板**可以畫出進度條、差異比對與工具執行紀錄，完全不需要打開終端機。

換句話說，SDK 把**「AI 寫程式引擎」**與**「使用者介面」**拆開，讓任何應用程式都能坐上駕駛座。

<figure class="mfig-frame">
<img src="/images/opencode-ai-sdk/fig02-sdk-remote-control.zh-hant.svg" width="960" height="450" alt="比較三種驅動 OpenCode 的方式：手動終端機駕駛（TUI）、V1 對講機子程序（@opencode-ai/sdk）與 V2 內建記憶體引擎（@opencode/sdk）" loading="lazy" />
<figcaption>FIG 02 // 驅動 OpenCode 的三種模式：人類在終端機親自操作、V1 透過本機 HTTP 遙控子程序（`@opencode-ai/sdk`），以及 V2 將路由器直接嵌入應用程式記憶體（`@opencode/sdk`）。</figcaption>
</figure>

## 2. 拆解 V1 內部運作（`@opencode-ai/sdk` v1.19.6）

翻開 V1 原始碼（`packages/sdk/js/src/`），整個設計非常務實且俐落，主要由三個核心拼圖組成：**`createOpencodeServer`**、**`createOpencodeClient`** 與整合函式 **`createOpencode`**。

### `createOpencodeServer()` —— 透過對講機呼叫的子程序

在 `src/server.ts` 中，呼叫 `createOpencodeServer(options?)` 並不會把 OpenCode 載入你的 Node/Bun 行程，而是用 `cross-spawn` 啟動一個**獨立子程序**：

1. **預設位址與逾時**：預設使用 `hostname: "127.0.0.1"`、`port: 4096`、`timeout: 5000` 毫秒，執行 `opencode serve --hostname=127.0.0.1 --port=4096`（若有設定 `config.logLevel` 則加上 `--log-level=...`）。
2. **透過環境變數傳遞設定**：你傳入的型別化 `Config` 物件，會被序列化成 JSON 字串放進子程序的 `OPENCODE_CONFIG_CONTENT` 環境變數。
3. **啟動握手偵測**：監聽子程序的 `stdout`，直到讀到以 `"opencode server listening"` 開頭的那一行並擷取 `on <url>` 的網址；若超過逾時時間、程序提前退出或觸發 `AbortSignal`，便會自動清理子程序並回傳錯誤。
4. **生命週期控制**：回傳 `{ url, close() }` 讓上層決定何時關閉。（同檔案也提供 `createOpencodeTui()`，可用 `--project`、`--model`、`--session`、`--agent` 參數啟動互動式 TUI。）

### `createOpencodeClient()` —— 型別化的 OpenAPI 用戶端

在 `src/client.ts` 中，`createOpencodeClient({ baseUrl, directory })` 包裝了由 **`@hey-api/openapi-ts`** 自動產生的型別安全 HTTP 用戶端（`OpencodeClient`）。為了應付長程 AI 代理任務，它藏了三個關鍵細節：

- **停用預設請求逾時**：若未自訂 `fetch`，預設包裝器會設定 `req.timeout = false`，避免跑好幾分鐘的代理任務或事件串流被 HTTP 預設逾時強行切斷。
- **工作目錄隔離**：傳入 `directory` 時會設定編碼後的 `x-opencode-directory` 標頭，並透過請求攔截器將 `GET` / `HEAD` 請求改寫為 `?directory=` 查詢參數。
- **統一錯誤包裝**：透過 `wrapClientError` 錯誤攔截器整理 API 失敗資訊。

### `createOpencode()` —— 一鍵啟動伺服器與用戶端

在 `src/index.ts` 中，`createOpencode(options?)` 把上述兩步串在一起：

```typescript
import { createOpencode } from "@opencode-ai/sdk"

const { client, server } = await createOpencode({
  port: 4096,
  config: { logLevel: "INFO" },
})

try {
  // 透過 client 驅動代理執行任務...
} finally {
  server.close()
}
```

## 3. 餐廳點餐單比喻：Sessions、Prompts 與 SSE 串流

連上用戶端之後，要怎麼跟寫程式代理溝通？AI 代理不像計算機 API（送出 `2 + 2` 立刻拿回 `4`），它可能要花 45 秒讀十幾個檔案、跑測試再修改程式碼。

你可以把這個互動想成一張**餐廳點餐單（Order Ticket）**：

1. **先開一張桌單（`session.create` / `sessions.create`）**：為特定工作區目錄建立獨立的工作階段（Session）。所有對話、工具呼叫與檔案修改都綁定在這張單上，多任務並行時互不干擾。
2. **送出點餐指令（`session.prompt` / `sessions.prompt`）**：下達任務，例如「審查目前的程式碼變更」或「修復失敗的驗證測試」。
3. **盯著廚房即時出菜看板（SSE 事件串流）**：你不用在原地乾等畫面卡死，而是訂閱 **Server-Sent Events（SSE）**——在 SDK 裡表現為標準的 `AsyncIterable` 串流。當代理思考、讀檔、呼叫工具或輸出文字時，每一筆狀態都會即時推送過來。

```typescript
// 訂閱即時事件串流（V2 快捷 API）
const controller = new AbortController()

for await (const event of opencode.events.subscribe(undefined, {
  signal: controller.signal,
})) {
  console.log(event.type)
  // 跳出迴圈或觸發 AbortSignal 即可取消回應串流
}
```

<figure class="mfig-frame">
<img src="/images/opencode-ai-sdk/fig03-session-kitchen-loop.zh-hant.svg" width="960" height="440" alt="餐廳點餐單生命週期圖解：建立 Session 開單、送出 Prompt 點餐，並透過 SSE 事件串流即時接收思考、讀檔、工具呼叫與完成通知" loading="lazy" />
<figcaption>FIG 03 // 餐廳點餐單模型：透過 `sessions.create` 開單、`sessions.prompt` 下單，並以 `AsyncIterable` SSE 串流即時接收代理讀檔、執行工具與完成的每一步通知。</figcaption>
</figure>

## 4. V2 世代進化：`@opencode/sdk`（`2.5.1`）+ `@opencode/client`

V1 的子程序架構雖然適合本機腳本，但啟動獨立執行檔並走 `127.0.0.1:4096` 也有明顯痛點：埠號衝突、行程啟動延遲、程式異常中止時容易留下孤兒程序，而且完全無法跑在 Cloudflare Workers 這類無伺服器環境。

**V2（`@opencode/sdk` `v2.5.1` 搭配 `@opencode/client`）** 直接把架構內外翻轉。

### 零 HTTP 監聽器、零網路跳轉

呼叫 `OpenCode.create()` 會把 OpenCode **直接託管在你的應用程式內部**。底層組裝好 OpenCode 伺服器後，所有 API 呼叫都透過其 HTTP 路由器**在記憶體內直接轉發**——**不開啟任何 HTTP 監聽埠**，用戶端與伺服器之間也**沒有任何網路跳轉（Network Hop）**。

同時，它完全相容 `@opencode/client` 的 `Promise` 回傳值、宣告式錯誤型別、請求選項與 `AsyncIterable` 串流，還額外提供 **`opencode.sessions`** 與 **`opencode.events`** 兩個快捷群組別名。

### 用 `await using` 自動釋放資源

在 V1 若忘記呼叫 `server.close()`，背景就可能殘留一個 `opencode serve` 行程。V2 採用 ECMAScript / TypeScript 的**明確資源管理（`Symbol.asyncDispose`）**：

```typescript
import { OpenCode } from "@opencode/sdk"

await using opencode = await OpenCode.create()

const session = await opencode.sessions.create({
  location: { directory: "/workspace" },
})

await opencode.sessions.prompt({
  sessionID: session.id,
  text: "Review the current changes",
})
// 離開作用域時自動釋放路由器、Location 服務、fibers 與外掛註冊
// （在不支援 await using 的環境也可手動呼叫 await opencode.close()）
```

### `instances` 與外掛機制：同一位主廚，不同討論串換不同圍裙

在多租戶應用（例如同時服務十個頻道的 Slack 機器人）中，你可能希望不同對話套用不同的代理規則或工具，但又不想為此啟動十個伺服器。V2 支援在 `OpenCode.create({ plugins: [plugin] })` 傳入 **`Plugin.define`** 外掛（或啟動後透過 `await opencode.plugin(plugin)` 動態註冊），並搭配依工作階段選擇的 **`instances`**。就像**同一位主廚在不同的 Slack 討論串換上不同圍裙**：底層引擎留在記憶體共享，每個工作階段都能擁有客製化的代理行為。

```typescript
import { Plugin } from "@opencode/plugin"
import { OpenCode } from "@opencode/sdk"

const plugin = Plugin.define({
  id: "customize-agent",
  async setup(ctx) {
    await ctx.agent.transform((agents) => {
      agents.update("build", (agent) => {
        agent.description = "Builds features and fixes bugs for our team"
      })
    })
  },
})

await using opencode = await OpenCode.create({ plugins: [plugin] })
```

### Git `worktree` 隔離與邊緣運算支援（`effect` / `workerd`）

V2 也把平行代理的安全性與現代執行環境納入一級支援：

- **內建 `worktree` 管理**：透過 `session.projectID`，程式碼可直接呼叫 `opencode.worktree.create({ projectID, name: "task" })`、`refresh({ projectID })` 與 `remove({ projectID, directory, force: false })`。每個自動化任務都能拿到乾淨獨立的 Git Worktree 目錄，平行代理再也不會互相覆寫檔案。
- **`@opencode/sdk/effect`**：為採用 Effect 結構化並行與型別化管線的專案提供原生整合。
- **`@opencode/sdk/workerd`**：專為 **Cloudflare Durable Objects** 打造的入口套件，讓過去無法啟動本機 CLI 二進位檔的邊緣運算環境，也能直接內嵌 OpenCode。

<figure class="mfig-frame">
<img src="/images/opencode-ai-sdk/fig04-v1-vs-v2-architecture.zh-hant.svg" width="960" height="440" alt="架構比較圖：@opencode-ai/sdk V1（cross-spawn 子程序與 127.0.0.1:4096）對比 @opencode/sdk V2（記憶體內 HTTP 路由、await using 自動清理、instances、worktree 隔離與 workerd）" loading="lazy" />
<figcaption>FIG 04 // 架構演進對比：V1（`@opencode-ai/sdk` v1.19.6）透過 `cross-spawn` 啟動本機子程序並走 HTTP 通訊；V2（`@opencode/sdk` v2.5.1）將路由器直接嵌入記憶體，整合 `await using`、`instances`、`worktree` 與 `workerd` 邊緣支援。</figcaption>
</figure>

## V1 與 V2 核心差異總覽

| 比較維度 | V1（`@opencode-ai/sdk` `1.19.6`） | V2（`@opencode/sdk` `2.5.1`） |
| --- | --- | --- |
| **執行模型** | 透過 `cross-spawn` 啟動 `opencode serve` 子程序 | `OpenCode.create()` 將伺服器與路由**嵌入記憶體內** |
| **網路與埠號** | 綁定 `127.0.0.1:4096`（可調），走本機 HTTP | **零 HTTP 監聽器**、零網路跳轉 |
| **資源釋放** | 需手動呼叫 `server.close()` 或 `AbortSignal` | 支援 `await using`（`Symbol.asyncDispose`）或 `opencode.close()` |
| **用戶端介面** | `createOpencodeClient`（`@hey-api/openapi-ts`） | 完整 `@opencode/client` + `opencode.sessions` 與 `opencode.events` |
| **動態客製化** | 啟動時以環境變數 `OPENCODE_CONFIG_CONTENT` 傳入 JSON | `Plugin.define`、`opencode.plugin()` 與依 Session 切換的 `instances` |
| **隔離與執行環境** | 需本機 Node / Bun 與 `opencode` CLI | 內建 `worktree` 管理、`@opencode/sdk/effect`、`@opencode/sdk/workerd` |

## 實務上該選哪一版？

如果你正在維護既有的本機腳本，且環境中本來就裝好了 `opencode` CLI 執行檔，**`@opencode-ai/sdk`（V1）**依然簡單可靠。但只要是**全新的 TypeScript 整合專案**——特別是多工作階段機器人、平行 `worktree` 自動化流程、Effect 服務或 Cloudflare Durable Objects——**`@opencode/sdk`（V2）**能徹底省去子程序與埠號管理的麻煩，同時保留完全一致的型別化操作體驗。

<p class="mfig-source-note"><strong>參考來源與官方連結：</strong> <a href="https://opencode.ai/docs/build/sdk/" target="_blank" rel="noopener noreferrer">OpenCode SDK Overview (opencode.ai)</a> · <a href="https://github.com/anomalyco/opencode" target="_blank" rel="noopener noreferrer">OpenCode Repository (anomalyco/opencode)</a> · <a href="https://github.com/anomalyco/opencode/tree/v1.19.6/packages/sdk/js" target="_blank" rel="noopener noreferrer">@opencode-ai/sdk v1.19.6 Source</a></p>
