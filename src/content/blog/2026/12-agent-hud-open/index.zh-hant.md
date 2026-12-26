---
title: "AI 寫程式代理的統一多帳號管理設計靈感：解析 agent-hud-open 架構"
description: "拆解開源本地優先專案 jazzenchen/agent-hud-open（Rust + Tauri 2）如何在不覆蓋登入狀態、不鎖死介面的前提下，統一管理 29 個 AI 寫程式代理的額度、Token 與工作階段。"
pubDate: 2026-12-26T14:30:00+01:00
category: "Architecture"
tags: ["AI Agents", "Multi-Account", "Rust", "Tauri", "Security", "Local-First", "Architecture"]
cardImage: "./cover.webp"
cardImageAlt: "agent-hud-open 本地瀏覽器工作台介面，依專案分組顯示 Claude Code、Codex、Antigravity 與 DeepSeek 工作階段，並呈現即時工具呼叫授權卡片與額度環。"
readTime: "10 分鐘閱讀"
featured: false
author: "Alex.Hsiao"
---

# AI 寫程式代理的統一多帳號管理設計靈感：解析 agent-hud-open 架構

當開發者同時使用兩個以上的 AI 寫程式代理——例如工作訂閱的 Claude Code、個人方案的 Codex、整合 SuperGrok 的 Cursor，以及用來實驗的 Antigravity——帳號與額度管理很快就變得支離破碎。每個工具把憑證放在不同目錄、採用互不相容的限額視窗，還可能因為輪詢方式不當而觸發 token 輪替、直接把你登出。**[agent-hud-open](https://github.com/jazzenchen/agent-hud-open)**（Apache-2.0，截至 2026 年 12 月 25 日最新版本為 `v0.7.21`）是一個本地優先的 **HUD（Heads-Up Display，抬頭顯示器）**——始終置頂、低存在感的螢幕浮層介面，不用切換視窗即可掌握狀態、額度與授權提示——橫跨 **29 個寫程式代理**。與其只把它當作桌面小工具，更值得把它當成**統一多帳號管理架構**的實戰範本。

<p class="mfig-source-note"><strong>原始資料來源：</strong> <a href="https://github.com/jazzenchen/agent-hud-open">jazzenchen/agent-hud-open</a>（GitHub，Apache-2.0，最新版本 <a href="https://github.com/jazzenchen/agent-hud-open/releases/tag/v0.7.21">v0.7.21</a>） · <a href="https://github.com/jazzenchen/agent-hud-open/blob/main/docs/accounts.md">Account Usage Ownership (<code>docs/accounts.md</code>)</a> · <a href="https://github.com/jazzenchen/agent-hud-open/blob/main/docs/platform-architecture.md">Platform Architecture</a> · <a href="https://github.com/jazzenchen/agent-hud-open/blob/main/docs/performance.md">Performance &amp; Footprint</a> · <a href="https://github.com/jazzenchen/agent-hud-open/blob/main/docs/data.md">Data &amp; Privacy</a> · <a href="https://github.com/jazzenchen/agent-hud-open/blob/main/docs/local-network.md">Local Network Protocol</a> · <a href="https://agenthud.app">agenthud.app</a></p>

<figure class="fig">
<img src="/images/agent-hud-open/workbench.avif" alt="agent-hud-open 本地瀏覽器工作台，依專案分組呈現 Claude Code、Codex、Antigravity 與 DeepSeek 工作階段、Deny/Allow 授權卡片與左下角額度環" width="1200" height="879" loading="lazy" decoding="async" />
<figcaption>本地瀏覽器工作台（由 <code>127.0.0.1</code> 提供服務）依專案分組顯示 Claude Code、Codex、Antigravity 與 DeepSeek 工作階段，並呈現即時工具呼叫 Deny/Allow 卡片與左下角額度環。圖片來源：<a href="https://github.com/jazzenchen/agent-hud-open/blob/main/docs/art/workbench.png"><code>docs/art/workbench.png</code></a>。</figcaption>
</figure>

## 為什麼多帳號管理比想像中困難？

陽春的多帳號儀表板通常會踩中三個可預見的坑：

1. **全域鎖競爭（Lock Contention）：** 若同一個收集器一邊掃描本地對話紀錄、一邊發起遠端額度查詢，只要單一供應商逾時或某個 **CLI（命令列介面）** 子行程卡住，整個 UI 的狀態指示就會跟著凍結。
2. **破壞性的憑證處理：** 替 CLI 工具代呼叫 **OAuth**（開放授權）refresh 端點或改寫認證檔案，可能悄悄觸發 refresh token 輪替，導致開發者正在使用的工具被強制登出。
3. **重複計算與混合幣別：** 同一組訂閱經常透過多個用戶端曝光（例如桌面版、CLI 與 **IDE — 整合開發環境** 擴充套件），而費用來源則同時涵蓋美元（USD）與人民幣（CNY）的官方方案與中轉站。

`agent-hud-open` 在架構層級正面解決這三個問題：它採用 **Tauri 2**（結合 Rust 後端與作業系統原生 webview——macOS/Linux 使用 WebKit、Windows 使用 WebView2，不像 Electron 內建整包 Chromium 的跨平台桌面框架），並以嚴格分層的 11 個 Rust crate 工作區組織核心邏輯。

## 分層 Rust 工作區與嚴格的作業系統邊界

在 `src/crates/` 下，工作區將純帳務邏輯與作業系統適配器徹底切開：

- **`core`：** 本地紀錄攝取、**SQLite**（透過內建 `rusqlite` 0.40.2 的嵌入式關聯資料庫）帳本、額度計算、計價與投影。
- **`platform`：** 各供應商帳號協定與作業系統適配層（`macos`、`windows`、`linux`）。
- **`runtime`：** 單一組合擁有者，負責協調紀錄攝取、帳號快照與資料投影。
- **`host` 與 `hud`：** Tauri 2 視窗宿主、版面規則、內建 **MCP（Model Context Protocol，模型上下文協定）** 伺服器（讓 AI 代理能探索工具並與外部系統互通的開放標準，使用 `@modelcontextprotocol/server` v2.3.1、`2026-07-28` 規格）與 bot 規則。
- **輔助 crates：** `agents`、`engine`、`l10n`、`lan`、`messaging`、`share`。
- **獨立 ACP 工作區：** `src/apps/acp` 實作 **ACP（Agent Client Protocol，代理用戶端協定）**（例如 Devin Local 使用），因相依套件啟用 `serde_json/preserve_order`，特別隔離為獨立 Cargo 工作區。

兩個工程護欄非常值得借鏡：第一，**CI（持續整合）** 透過 `pnpm run check:platform` 強制禁止共用程式碼對作業系統做分支——在 `macos`/`windows`/`linux`/`unix` 模組之外，`#[cfg]` 僅允許選擇 `mod` 或 `use` 行，`cfg!()` 的 OS 判斷會直接被拒絕。第二，專案對 `tao` 維護了精簡修補（`dfa92ebb8c8400e4d9a404a7bdd5a78cdfdcc890`），讓 macOS HUD 面板在配置前完成選擇，並確保 Windows/Linux 視窗計數具備原子性。視覺邊框光暈則採用 **WGSL（WebGPU Shading Language）** 搭配 **WebGPU** 硬體加速渲染，並提供靜態退回方案。

<figure class="fig">
<img src="/images/agent-hud-open/fig01-multi-account-architecture.zh-hant.svg" alt="垂直架構圖，展示 platform::accounts 如何以唯讀隔離方式讀取 CODEX_HOME、CLAUDE_CONFIG_DIR 與 Antigravity settings.json，透過非重疊背景工作送入序列 Arc<Value> 快照發布器與 SQLite 帳本" width="600" height="900" loading="lazy" decoding="async" />
<figcaption><code>agent-hud-open</code> 的統一多帳號資料流：唯讀多目錄隔離交由與 <code>Runtime</code> 鎖解耦的非重疊供應商背景工作處理，最終匯入單一序列快照發布器與 SQLite 帳本。</figcaption>
</figure>

## 核心藍圖：`platform::accounts`

`docs/accounts.md` 的精髓，在於把**帳號額度收集**與**對話紀錄攝取、介面渲染**徹底解耦。以下三個設計決策可以直接搬進你自己的多帳號代理調度器或監控系統：

### 1. 與 `Runtime` 鎖解耦的非重疊背景工作

每個供應商在 `platform::accounts` 中擁有**單一、非重疊的背景工作（non-overlapping job）**。網路請求與子行程等待**絕不持有 `Runtime` 或紀錄收集器的鎖**。就算單一供應商逾時或卡住，本地工作階段追蹤與其他供應商的額度依然順暢更新。完成的讀數會寫入共用快取，並喚醒單一序列快照發布器，向所有原生視窗分發 **`Arc<Value>`**（Rust 的原子引用計數不可變 JSON 值，可跨執行緒零深拷貝共用）。沒有任何 webview 各自持有輪詢計時器或第二套 runtime。

### 2. 唯讀多目錄隔離（絕不覆蓋使用中登入）

`agent-hud-open` 不會切換用戶端的目前帳號，而是將環境變數**僅限定於短暫存在的子行程**：

| 供應商 | 設定欄位 | 隔離策略與去重規則 |
| :--- | :--- | :--- |
| **Codex** | `settings.codexHomes` | 接受多組 `CODEX_HOME` 路徑（每行一個），僅對該子行程注入 `CODEX_HOME` 並依序讀取。會自動去重目錄並合併重複訂閱身分（含 Pi 的 ChatGPT 登入），但保留相同 email 在不同 workspace 的獨立帳號。 |
| **Claude Code** | `settings.claudeHomes` | 接受多組 `CLAUDE_CONFIG_DIR` 資料夾，依 `.claude.json` 記錄的身分去重（無身分時以資料夾為鍵）。Claude 桌面版登入會一併讀取並依帳號合併，但僅代表預設資料夾，不會替代額外新增的資料夾。 |
| **Antigravity** | `settings.antigravityCliSettings` | 透過多個 `settings.json` 檔案掛接 CLI 官方狀態列回呼（支援 macOS/Linux；Windows 不支援回呼）。每個回報的 email 各自獨立成帳號；切換帳號時保留前一個帳號的最後觀測（5 分鐘後標記過期，30 天後失效）。 |

關鍵原則在於：額外新增的目錄**僅作為唯讀額度來源**，不會切換現行帳號、不安裝 hook，也不會把額外對話紀錄混入 Token 統計。

### 3. 跨用戶端身分合併（`readBy`）

當同一個訂閱同時從多個用戶端讀取——例如 `claude`、`claude-desktop`、`codex`、`codex-desktop`、`pi`、`antigravity`、`antigravity-ide`、`antigravity-cli`、`cursor`、`grok-bot`——`readBy` 欄位會記錄所有讀取來源，確保介面**只渲染一次**並在設定中標註已合併。這也妥善處理了 xAI 將 Cursor 帳號併入 SuperGrok 後，共用週額度不會被重複計算的情況。

## 自適應輪詢、退避與過期語意

無節制的輪詢很快就會把帳號打到限流。`agent-hud-open` 結合了自適應排程與清晰的失敗降級策略：

- **活躍與閒置週期加上 Jitter（抖動）：** 有付費對話回合執行時每 **2 分鐘** 輪詢一次，閒置時每 **3 分鐘** 一次——每次讀完後都會重新加上 **0–60 秒隨機 Jitter**（隨機時間偏移），避免多帳號或多個用戶端同時撞上 API 尖峰。
- **回合結束後 Debounce（防抖）與最小間隔：** 回合結束後等待 **5–15 秒** 再讀取（**Debounce**：若期間又有回合結束則順延，將短時間爆發合併為單次讀取），並強制同一供應商兩次讀取間至少間隔 **60 秒**。
- **60 秒內快取重用：** 讀取 Claude Code 時，若 `.claude.json` 的 `cachedUsageUtilization` 未滿 60 秒，會直接採用快取而不再啟動引擎，與引擎自身的快取 **TTL（存活時間）** 對齊。
- **指數退避（Exponential Backoff）與 `Retry-After`：** 讀取失敗後會進入**指數退避**（由 60 秒起跳，連續失敗時倍增至上限 15 分鐘）。若供應商回傳 HTTP **`Retry-After`** 標頭（標準伺服器指示的重試等待時間），即使手動重新整理也會嚴格遵守，上限為 1 小時。
- **優雅的 `Unread` 失敗呈現：** 暫時性失敗（離線、逾時、忙碌）在最後一次成功讀數未滿 10 分鐘時維持介面不變；永久性錯誤則立即顯示並將上次讀數標為過期。失敗讀數可附上快取的最後已知視窗（`Reading::failure`），並保留原始時間戳（`.claude.json` 最長可回溯 30 天）。

<figure class="fig">
<img src="/images/agent-hud-open/fig02-polling-backoff-security.zh-hant.svg" alt="垂直流程圖，說明自適應輪詢週期、隨機 Jitter、回合後 Debounce、60 秒快取重用、指數退避與 Retry-After，以及本地優先安全邊界與區網憑證釘選" width="600" height="940" loading="lazy" decoding="async" />
<figcaption>輪詢狀態機與本地優先安全邊界：自適應週期、隨機 Jitter、回合後 Debounce 與 <code>Retry-After</code> 退避保護上游 API；憑證隔離與憑證釘選則守住本地與區網邊界。</figcaption>
</figure>

## SQLite 帳本、增量攝取與嚴格幣別分離

在 `core` 中，額度觀測（含 `plan` 的 `quota_sample`）、鍵值化用量事件與數值型模型統計桶，和 UI 顯示用的 128 筆工作階段尾端彼此分離。**對話本文絕不寫入 SQLite 檢查點**；回合訊息與桌面問題文字僅存在記憶體中。面對 SQLite 的 **WAL / SHM（Write-Ahead Logging / Shared Memory，預寫式日誌與共用記憶體）** 模式，讀取端會以唯讀方式讀取既有快照，絕不自行初始化缺失的 WAL/SHM 檔案。

為了在數千份紀錄中維持輕量，攝取管線採用 **31 天增量保留視窗**：僅有 31 天內曾修改或未完成的檔案會進入讀取佇列。檔案事件共用 2 秒間距，並輔以每 3 秒一次、最多追蹤 64 個活躍日誌的 stat-only 檢查（解決 macOS 對長生命週期檔案描述符延遲通知系統事件的問題），以及每 300 秒一次完整對帳。

計費方面，**USD 與 CNY 嚴格分流**、絕不相加或隱式換算（`metering::ListCost` 明確區分 `currency` 與 `amounts`）。諸如 OpenRouter、New API（`one-api`/`new-api`）、Sub2API 與自訂端點等中轉站會自動從用戶端設定檔探索出來，預設停用，須依主機手動開啟並獨立計價。

<figure class="fig">
<img src="/images/agent-hud-open/statistics.avif" alt="agent-hud-open 統計視窗，顯示 47 億 Tokens、雙幣別 API 牌價換算 &#36;39,192+ +¥138、8.0 倍方案 ROI、一年每日熱力圖、模型堆疊長條圖與代理佔比環狀圖" width="1200" height="673" loading="lazy" decoding="async" />
<figcaption>統計檢視呈現 4.7B Tokens、雙幣別分離的 API 牌價等值金額（<code>&#36;39,192+ +¥138</code>）、<code>8.0×</code> 訂閱方案 <strong>ROI（投資報酬率）</strong>、一年期每日熱力圖、模型堆疊長條圖與代理佔比環狀圖。圖片來源：<a href="https://github.com/jazzenchen/agent-hud-open/blob/main/docs/art/statistics.png"><code>docs/art/statistics.png</code></a>。</figcaption>
</figure>

## 支援的 29 個 AI 寫程式代理（與官方揭露的限制）

README 支援矩陣共列出 **29 個寫程式代理**，包含 4 個第一梯隊（Tier-1）完整整合與 25 個其他用戶端，另支援 GLM Coding Plan、OpenCode Go、MiniMax / MiniMax Code 與火山引擎方舟（`arkcli`）等編碼方案額度。

### 第一梯隊代理（完整功能）

| 代理 | 額度 | 即時狀態 | 核准 | 提問 | 回覆 | 一鍵跳回 | 代理訊息 |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Claude Code** | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| **Codex** | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| **Antigravity** | ✓ | ✓ | 選用開啟 | 選用開啟 | 選用開啟 | App | 選用開啟 |
| **DeepSeek Harness** | 餘額 | ✓ | ✓ | ✓ | ✓ | 視窗 | ✓ |

> **專案明確揭露的 Antigravity 注意事項：** 兩條 Antigravity 路徑皆**預設關閉**，須閱讀警告並手動啟用：
> 1. **`agy` CLI 路徑（建議）：** 符合 Google 條款，但受上游臭蟲 `antigravity-cli#1884`（自 `1.5.17` 起）影響——啟動新的 `agy` 行程可能會接管另一個執行中的對話。因此 `agent-hud-open` 僅在*手動重新整理*時執行 `agy -p "/usage" --output-format json`，絕不排程輪詢。
> 2. **本地 Language Server 路徑：** 可解鎖桌面版核准、提問與回覆，但 Google 支援已聲明第三方應用程式不應呼叫此內部介面（`antigravity-cli#2053`），存在違反條款導致停權的潛在風險。

### 其餘 25 個支援代理（分類摘要）

- **IDE 與桌面助理：** **Cursor**（Token 3.27+、額度、SuperGrok 合併）、**Gemini Desktop**（macOS；需透過輔助使用手動開啟額度，標題與訊息為加密狀態）、**TRAE** / **TRAE CN**（僅工作階段、無 Token 回報，額度經網頁登入或本地讀取）、**Qoder** / **Qoder CN** / **QoderWork**（Token、額度、核准、回合與呼叫數）、**ZCode**（記憶體內 AES-256-GCM 解密）、**CodeBuddy** / **CodeBuddy CN** / **WorkBuddy**，以及 **Devin**（CLI 與桌面版）。
- **終端與協定原生代理：** **Grok CLI**、**Grok Bot**、**GitHub Copilot CLI**（選用開啟）、**OpenCode**、**Kilo Code**、**MiMo Code**、**Kimi**（透過 **KAP — Kimi Agent Protocol**，即 Kimi Code 的跨代理訊息傳遞協定）、**Pi**、**Oh My Pi**、**OpenClaw**、**Hermes Agent**（Nous Portal 額度）、**Factory Droid**（`FACTORY_API_KEY` 額度）、**Qwen Code**、**Cline**（ClinePass 額度）、**Roo Code**、**Goose** 與 **Alma**。

跨代理訊息仰賴內建的 MCP 伺服器運作：一個代理（如 Claude Code）可以請另一個代理（如 Codex）審查變更或開啟新工作階段，且只傳遞該則訊息本身，而非完整對話歷史。

## 安全性、隱私與區網監聽器版本差異

多帳號工具必然會接觸敏感憑證，因此 `agent-hud-open` 採取嚴格的**本地優先（Local-First）**原則：

- **開源建置零遙測：** 不會上傳任何資料，歷史紀錄全數留在本地 SQLite。
- **IPC（行程間通訊）憑證隔離：** 認證 token、標頭、供應商原始回應與憑證檔案**絕不跨越 Rust 到 React 的 IPC 邊界**，也不會出現在錯誤訊息中；只有投影後的帳號身分、方案、百分比、重設時間、餘額與固定診斷碼會進入前端。
- **不輪替他人 Refresh Token：** 為避免將開發者登出原本的 CLI，明確不呼叫 refresh 端點或改寫認證檔案的對象包括：**Nous Portal（Hermes）**、**Grok CLI**（`~/.grok/auth.json`）、**Kimi Code**（交由 Kimi 自身本地鎖續約）、**Qoder / TRAE / MiniMax Code**，以及 **Antigravity**（CLI 未執行時僅讀 `id_token_email` 作標籤比對）。
- **嚴格的 HTTP 與 TLS 設定：** 帳號讀取器停用 HTTP 重導向並維持完整 **TLS（傳輸層安全性）** 驗證；僅有選用開啟的 Antigravity loopback 用戶端會在 `127.0.0.1` 嚴格範圍內繞過系統代理並接受自簽憑證。
- **隔離的網頁登入視窗：** 針對僅限網頁讀取額度的服務（Qoder、WorkBuddy、TRAE），會開啟暫時性的純 HTTPS 視窗，封鎖所有 Agent HUD IPC 指令（`foreign`），且僅在成功讀到額度後才將 cookies 與瀏覽器識別資訊寫入僅限擁有者可讀的 `account-credentials/web/<provider>@<host>.json`。
- **系統鑰匙圈 / 認證管理員：** 加密的 Electron/IDE 密鑰（如 Cursor Safe Storage、ZCode `enc:v2` 金鑰）與**區網（LAN，Local Area Network）**密鑰皆託管於作業系統認證庫。
- **區網配對與行動端安全：** `src/crates/lan` 採用自簽 HTTPS 憑證，並透過 **憑證釘選（Certificate Pinning，`certificateSHA256`）** 鎖定 5 分鐘單次配對邀請（`agenthud://pair?payload=...`）中的 DER SHA-256 指紋。後續請求須附帶可撤銷的 **`Authorization: Bearer <token>`**（**Bearer Token**，置於請求標頭中的不透明秘密憑證），並支援 `ETag`/`304`、gzip、單向增量事件串流 **SSE（Server-Sent Events）** `/v1/events`，以及可透過 `"scope": "light"` 剝除對話內文的多工雙向 WebSocket `/v1/link`。商業版 App Store 隨身應用（`Agent HUD Remote`）則透過使用者自己的 iCloud 進行 **E2EE（端對端加密）** 同步（金鑰存放於 iCloud Keychain），僅推播通知標題/內容因 iOS 顯示需求不在 E2EE 範圍內。

> **重要版本差異提醒（`docs/local-network.md`）：** 由開源儲存庫自行編譯的建置**預設關閉**區網分享，須在設定中手動開啟；然而，官方釋出的桌面安裝包 **`0.7.16` 與 `0.7.17`** 會自動啟動手機與本地網頁監聽器且沒有關閉開關。更新版本的釋出包已加入 **Settings → Remote → Allow local network access**（預設開啟）。在公共或不信任的 Wi-Fi 環境中使用時，請務必確認此設定。

<figure class="fig">
<img src="/images/agent-hud-open/phone.avif" alt="三張 iPhone 隨身端畫面：首頁週額度預測與 Bash 核准、多電腦雙幣別工作階段列表，以及對話/時間軸/任務/變更分頁" width="1200" height="623" loading="lazy" decoding="async" />
<figcaption>iOS 隨身端應用（首頁週額度預測與 Bash 核准、多電腦雙幣別工作階段列表，以及 Conversation / Timeline / Tasks / Changes 分頁），透過憑證釘選的區網 HTTPS 或 E2EE iCloud 同步。圖片來源：<a href="https://github.com/jazzenchen/agent-hud-open/blob/main/docs/art/phone.png"><code>docs/art/phone.png</code></a>。</figcaption>
</figure>

<figure class="fig">
<img src="/images/agent-hud-open/watch.avif" alt="四張 Apple Watch 畫面，展示語音備忘錄錄音、iPhone 轉錄、傳送給 Claude 或 Codex 與回覆確認流程" width="1200" height="364" loading="lazy" decoding="async" />
<figcaption>Apple Watch 協作流程：錄下語音備忘、由 iPhone 轉文字、直接派送給 Claude Code 或 Codex，並在手腕上確認回覆。圖片來源：<a href="https://github.com/jazzenchen/agent-hud-open/blob/main/docs/art/watch.png"><code>docs/art/watch.png</code></a>。</figcaption>
</figure>

## 實測資源佔用（Apple M1 Max，無合成基準測試）

此儲存庫**未發布**任何合成吞吐量或模型基準測試。不過，`docs/performance.md` 公開了在 **Apple M1 Max（macOS 26、約 8,000 份工作階段日誌、2026-10-22）** 上，每 10 秒取樣 `proc_pid_rusage` 持續 10 分鐘的實測閒置與忙碌佔用：

| 情境 | CPU（單核百分比） | 實體記憶體（`ri_phys_footprint`） | 平均功耗 |
| :--- | :---: | :---: | :---: |
| 單螢幕、Simple 模式、閒置 | **6.9%**（app 6.1, HUD 0.5, GPU 0.1, net 0.1） | **308 MiB**（app 213, HUD 78, GPU 10, net 7） | **11 mW**（約 0.09 Wh / 8 小時） |
| 單螢幕、Simple 模式、忙碌（45/60 區間） | **7.1%**（app 6.6, HUD 0.4, GPU 0.1, net 0.1） | **297 MiB**（app 207, HUD 72, GPU 10, net 7） | **12 mW** |
| 雙螢幕、忙碌（58/60 區間） | **27.7%**（app 11.2, HUD 4.3 & 7.1, GPU 5.1, net 0.1） | **589–645 MiB**（app 231–261, HUD 158 & 141–169, GPU 51, net 7） | **282 mW** |

單螢幕環境下的代表數據約為**單核心 CPU 7%**、主行程記憶體約 **240 MB**（含 HUD/GPU/net 總計 308 MiB），8 小時工作日僅耗電約 **0.1 Wh**。平台成熟度方面，macOS 與 Windows 為正式釋出版，Linux 仍處於預覽階段（Wayland 邊緣 HUD 依賴 `wlr-layer-shell`，GNOME 不支援；X11 邊緣拖曳尚未實作）。

## 給自建多帳號工具團隊的 5 個架構啟發

不論你是直接安裝使用（`brew install --cask jazzenchen/tap/agent-hud` 或 `npx @agenthud/install`），或是打算為團隊打造內部多帳號代理管理平台，這五個模式都值得直接參考：

1. **將供應商輪詢與核心狀態鎖徹底解耦：** 每個供應商一個非重疊背景工作，搭配單一序列 `Arc<Value>` 快照發布器，不必維護複雜鎖層級就能消除介面卡頓。
2. **將多目錄環境變數限制於子行程：** 透過唯讀子行程注入 `CODEX_HOME` 或 `CLAUDE_CONFIG_DIR`，即可同時監控多組帳號而不破壞開發者目前的登入狀態。
3. **把 `readBy` 身分合併當作一等公民欄位：** IDE、CLI、桌面版與合併訂閱（如 Cursor / SuperGrok）重疊已是常態而非特例。
4. **絕不代其他工具輪替 Refresh Token：** 尊重原本工具的認證所有權，善用 60 秒內本地快取、隨機 Jitter 與 `Retry-After` 退避，並在短暫失敗時保留帶時間戳的舊讀數。
5. **嚴守 IPC 與幣別邊界：** 不讓原始憑證進入前端，也不把美元與人民幣硬加總成單一失真的數字。

<p class="mfig-source-note"><strong>完整驗證來源：</strong> <a href="https://github.com/jazzenchen/agent-hud-open">GitHub 儲存庫</a> · <a href="https://github.com/jazzenchen/agent-hud-open/blob/main/README.md">README</a> · <a href="https://github.com/jazzenchen/agent-hud-open/blob/main/LICENSE">Apache-2.0 授權</a> · <a href="https://github.com/jazzenchen/agent-hud-open/releases/tag/v0.7.21">Release v0.7.21</a> · <a href="https://github.com/jazzenchen/agent-hud-open/releases">Releases 列表</a> · <a href="https://github.com/jazzenchen/agent-hud-open/blob/main/docs/accounts.md"><code>docs/accounts.md</code></a> · <a href="https://github.com/jazzenchen/agent-hud-open/blob/main/docs/platform-architecture.md"><code>docs/platform-architecture.md</code></a> · <a href="https://github.com/jazzenchen/agent-hud-open/blob/main/docs/performance.md"><code>docs/performance.md</code></a> · <a href="https://github.com/jazzenchen/agent-hud-open/blob/main/docs/data.md"><code>docs/data.md</code></a> · <a href="https://github.com/jazzenchen/agent-hud-open/blob/main/docs/local-network.md"><code>docs/local-network.md</code></a> · <a href="https://github.com/jazzenchen/agent-hud-open/blob/main/docs/agent-messages.md"><code>docs/agent-messages.md</code></a> · <a href="https://github.com/jazzenchen/agent-hud-open/blob/main/docs/third-party.md"><code>docs/third-party.md</code></a> · <a href="https://agenthud.app">官方網站</a> · <a href="https://agenthud.app/mac">macOS 下載</a> · <a href="https://agenthud.app/docs/en/mcp/messaging/">代理訊息文件</a> · <a href="https://agenthud.app/guides/token-usage-and-cost">Token 用量與成本指南</a> · <a href="https://apps.apple.com/app/id6812113619">iOS / watchOS App Store</a></p>
