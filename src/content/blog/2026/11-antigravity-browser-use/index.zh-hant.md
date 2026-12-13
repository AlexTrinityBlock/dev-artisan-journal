---
title: "Google Antigravity 瀏覽器自動化完整指南：內建瀏覽器 vs. Chrome DevTools MCP（/browser）"
description: "完整解析 Google Antigravity 在 App、CLI、IDE 與 VS Code 下的 Browser Use 雙引擎架構：比較免設定內建瀏覽器（v2.30.0+）與本機 Chrome v144+ 遠端偵錯（Chrome DevTools MCP），含設定步驟、權限控管與實戰範例。"
pubDate: 2026-11-30T16:33:10+01:00
category: "AI"
tags: ["Antigravity", "Browser Use", "Chrome DevTools MCP", "MCP", "AI Agents"]
keywords: ["Google Antigravity", "Browser Use", "Chrome DevTools MCP", "Model Context Protocol", "AI 瀏覽器自動化", "Agentic AI", "Agent 系統架構", "端到端驗證", "AI 工程師", "開發者工具"]
featured: false
author: "Alex.Hsiao"
readTime: "6 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "Google Antigravity 官方 Browser Docs 預覽圖：展示多頁籤即時瀏覽器 Subagent 測試與 CLI 中 /browser Chrome DevTools 護欄"
---

# Google Antigravity 瀏覽器自動化完整指南：內建瀏覽器 vs. Chrome DevTools MCP（/browser）

在 Google Antigravity 中，無論你是要驗證本地開發中的前端版面修復、重現 Console 錯誤與失敗的網路請求、填寫表單或截圖回報，Agent 都能將網頁任務交給專屬的 `browser` subagent 處理。不過，Antigravity 會依據你所使用的執行環境（App、CLI、Antigravity IDE 或 VS Code 擴充功能）與帳號類型（個人 Google 帳號 vs. 商業／企業帳號），在兩套截然不同的瀏覽器執行引擎之間自動切換：**免設定的內建側邊欄瀏覽器（Built-in Browser）**，以及透過 **Chrome DevTools MCP** 連線至本機 Google Chrome（`v144+`）的遠端偵錯引擎。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://antigravity.google/docs/browser">Antigravity 官方文件：Browser use</a> · <a href="https://antigravity.google/docs/commands/browser">/browser 指令指南</a> · <a href="https://antigravity.google/docs/ide/browser">IDE 瀏覽器總覽</a></p>

## 雙執行引擎，同一個 `browser` Subagent

當你在對話中觸發瀏覽器任務時，主 Agent 會把工作委派給在**獨立 Context Window** 中執行的 `browser` subagent，避免頁面快照（snapshot）與截圖佔滿主對話的上下文空間。兩套引擎的適用範圍與能力差異如下：

<figure class="mfig">
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 380" width="840" height="380" style="font-family:'DejaVu Sans','Noto Sans CJK TC',sans-serif;">
  <rect x="0.5" y="0.5" width="839" height="379" rx="12" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="1"/>
  <text x="28" y="36" font-size="15" font-weight="700" fill="#1C1C1A" letter-spacing="0.3">ANTIGRAVITY 瀏覽器子代理：雙執行引擎架構</text>
  <text x="28" y="55" font-size="11.5" font-weight="400" fill="#6A6963">/browser 如何在零配置的內建瀏覽器與本地 Chrome DevTools MCP 之間路由</text>
  <line x1="28" y1="68" x2="812" y2="68" stroke="#DEDDD6" stroke-width="0.8"/>
  <!-- Left Column: Engine A -->
  <rect x="28" y="82" width="382" height="230" rx="6" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="0.8"/>
  <rect x="28" y="82" width="382" height="34" rx="6" fill="#D8D7D1"/>
  <rect x="28" y="108" width="382" height="8" fill="#D8D7D1"/>
  <rect x="28" y="82" width="4" height="34" fill="#1C1C1A"/>
  <line x1="28" y1="116" x2="410" y2="116" stroke="#C6C5BF" stroke-width="0.8"/>
  <text x="44" y="103" font-family="'DejaVu Sans Mono','Noto Sans Mono CJK TC',monospace" font-size="11" font-weight="700" fill="#1C1C1A" letter-spacing="0.5">引擎 A · 內建瀏覽器 (BUILT-IN BROWSER)</text>
  <text x="44" y="138" font-family="'DejaVu Sans Mono','Noto Sans Mono CJK TC',monospace" font-size="9" font-weight="700" fill="#6A6963" letter-spacing="0.4">適用環境</text>
  <text x="116" y="138" font-size="10.5" font-weight="600" fill="#1C1C1A">Antigravity App v2.30.0+</text>
  <text x="116" y="153" font-size="10" font-weight="400" fill="#4A4944">（個人帳號）</text>
  <line x1="44" y1="164" x2="394" y2="164" stroke="#C6C5BF" stroke-width="0.7"/>
  <text x="44" y="185" font-family="'DejaVu Sans Mono','Noto Sans Mono CJK TC',monospace" font-size="9" font-weight="700" fill="#6A6963" letter-spacing="0.4">觸發方式</text>
  <text x="116" y="185" font-size="10.5" font-weight="600" fill="#1C1C1A">自然語言或 /browser</text>
  <line x1="44" y1="199" x2="394" y2="199" stroke="#C6C5BF" stroke-width="0.7"/>
  <text x="44" y="220" font-family="'DejaVu Sans Mono','Noto Sans Mono CJK TC',monospace" font-size="9" font-weight="700" fill="#6A6963" letter-spacing="0.4">核心功能</text>
  <text x="116" y="220" font-size="10.5" font-weight="500" fill="#1C1C1A">側邊欄分頁 · 平行子代理</text>
  <text x="116" y="236" font-size="10.5" font-weight="500" fill="#1C1C1A">即時游標 · 停止與登入接管</text>
  <line x1="44" y1="250" x2="394" y2="250" stroke="#C6C5BF" stroke-width="0.7"/>
  <text x="44" y="272" font-family="'DejaVu Sans Mono','Noto Sans Mono CJK TC',monospace" font-size="9" font-weight="700" fill="#6A6963" letter-spacing="0.4">前置需求</text>
  <text x="116" y="272" font-size="10.5" font-weight="600" fill="#1C1C1A">零配置（開箱即用）</text>
  <text x="116" y="288" font-size="10" font-weight="400" fill="#4A4944">（無需安裝 Chrome 或 Node.js）</text>
  <!-- Right Column: Engine B -->
  <rect x="430" y="82" width="382" height="230" rx="6" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="0.8"/>
  <rect x="430" y="82" width="382" height="34" rx="6" fill="#D8D7D1"/>
  <rect x="430" y="108" width="382" height="8" fill="#D8D7D1"/>
  <rect x="430" y="82" width="4" height="34" fill="#4A4944"/>
  <line x1="430" y1="116" x2="812" y2="116" stroke="#C6C5BF" stroke-width="0.8"/>
  <text x="446" y="103" font-family="'DejaVu Sans Mono','Noto Sans Mono CJK TC',monospace" font-size="11" font-weight="700" fill="#1C1C1A" letter-spacing="0.5">引擎 B · CHROME DEVTOOLS MCP</text>
  <text x="446" y="138" font-family="'DejaVu Sans Mono','Noto Sans Mono CJK TC',monospace" font-size="9" font-weight="700" fill="#6A6963" letter-spacing="0.4">適用環境</text>
  <text x="518" y="138" font-size="10.5" font-weight="600" fill="#1C1C1A">Antigravity CLI · IDE v2.6.0+</text>
  <text x="518" y="153" font-size="10" font-weight="400" fill="#4A4944">VS Code v1.9.0+ · 企業版帳號</text>
  <line x1="446" y1="164" x2="796" y2="164" stroke="#C6C5BF" stroke-width="0.7"/>
  <text x="446" y="185" font-family="'DejaVu Sans Mono','Noto Sans Mono CJK TC',monospace" font-size="9" font-weight="700" fill="#6A6963" letter-spacing="0.4">觸發方式</text>
  <text x="518" y="185" font-size="10.5" font-weight="600" fill="#1C1C1A">/browser &lt;任務&gt; + 60 秒授權確認</text>
  <line x1="446" y1="199" x2="796" y2="199" stroke="#C6C5BF" stroke-width="0.7"/>
  <text x="446" y="220" font-family="'DejaVu Sans Mono','Noto Sans Mono CJK TC',monospace" font-size="9" font-weight="700" fill="#6A6963" letter-spacing="0.4">核心功能</text>
  <text x="518" y="220" font-size="10.5" font-weight="500" fill="#1C1C1A">DevTools 追蹤 · Lighthouse · 堆積快照</text>
  <text x="518" y="236" font-size="10.5" font-weight="500" fill="#1C1C1A">evaluate_script · MP4/WebM 錄製</text>
  <line x1="446" y1="250" x2="796" y2="250" stroke="#C6C5BF" stroke-width="0.7"/>
  <text x="446" y="272" font-family="'DejaVu Sans Mono','Noto Sans Mono CJK TC',monospace" font-size="9" font-weight="700" fill="#6A6963" letter-spacing="0.4">前置需求</text>
  <text x="518" y="272" font-size="10.5" font-weight="600" fill="#1C1C1A">本地 Chrome v144+ + npx</text>
  <text x="518" y="288" font-family="'DejaVu Sans Mono','Noto Sans Mono CJK TC',monospace" font-size="9.5" font-weight="400" fill="#4A4944">chrome://inspect/#remote-debugging</text>
  <!-- Bottom Dark Bar -->
  <rect x="28" y="326" width="784" height="38" rx="6" fill="#1C1C1A"/>
  <text x="420" y="349" text-anchor="middle" font-size="10.5" font-weight="600" fill="#F0EFEB" letter-spacing="0.2">隔離上下文視窗 — 預設以 Gemini Flash 執行；頁面快照不會佔用主對話視窗</text>
</svg>
<figcaption>Google Antigravity 雙執行引擎架構：App 個人帳號（v2.30.0+）採用免設定內建瀏覽器，而 CLI、IDE 與商業／企業帳號則透過 Chrome DevTools MCP 驅動本機 Chrome v144+。</figcaption>
</figure>

| 比較項目 | 內建瀏覽器（Antigravity App 個人帳號 `v2.30.0+`） | Chrome DevTools MCP（CLI、IDE `v2.6.0+`、VS Code `v1.9.0+`、App 商業／企業帳號） |
| --- | --- | --- |
| **瀏覽器引擎與前置需求** | 內建側邊欄瀏覽器（免裝外部瀏覽器或 Node.js） | 本機 Google Chrome（`v144+`）＋ Chrome DevTools MCP（CLI/IDE 需 `npx`；App 內建執行環境） |
| **觸發方式** | 自然語言自動觸發，或 `/browser <任務>` | `/browser <任務>` |
| **平行執行能力** | 支援多個 `browser` subagent 同時開啟各自隔離的分頁 | 每個實例同一時間僅共用單一活躍 Chrome 偵錯連線 |
| **Cookie 與登入設定檔** | 每個 Antigravity 帳號擁有獨立持久化 Cookie，支援暫停接手登入 | 共用你目前執行中的 Google Chrome 設定檔 |
| **視覺回饋與產物** | 側邊欄即時觀看動態游標與 **Stop** 接管按鈕；可將截圖存為對話 Artifact | Subagent 步驟截圖，並可選錄製互動影片（CLI `v1.5.9+` 為 MP4；其餘為 WebM） |
| **DevTools 效能分析與稽核** | 讀取 Console 錯誤與已過濾（sanitized）的網路請求 | 完整 DevTools 效能追蹤、Lighthouse 稽核、Heap Snapshot、網路／CPU 節流與 `evaluate_script` |

你可以透過下方的互動式環境顧問，快速確認自己目前的工作介面與帳號組合會採用哪一套引擎與前置步驟：

<div class="agb-lab" data-agb-lab data-lang="zh-hant"></div>
<script defer src="/js/antigravity-browser-demo.js"></script>

> **如何確認目前啟用的瀏覽器後端？** 在 Antigravity App 中開啟 **Settings** > **Browser**，查看 **Browser Actuation Rules** 下方說明：若顯示 *“It runs in the built-in browser, so no separate browser install is needed.”* 代表已啟用內建瀏覽器；若顯示 *“Requires Google Chrome”*（商業／企業帳號、尚未收到推送的個人帳號或低於 `v2.30.0` 版本），則會在執行 `/browser` 時連線至本機 Chrome。

---

## 本機 Chrome（`v144+`）連線與 `/browser` 設定步驟

如果你使用的是 **Antigravity CLI**、**Antigravity IDE（`v2.6.0+`）**、**Google Antigravity VS Code 擴充功能（`v1.9.0+`）**，或是在 **Antigravity App 商業／企業帳號**下運作，`/browser` 會透過 Chrome DevTools MCP Server 連接你電腦上已經開啟的 Google Chrome。Antigravity 不會自動啟動 Chrome，且 Chrome 不必登入 Google 帳號。設定步驟如下：

1. **準備 Node.js（CLI 與 IDE 環境）**：確認已安裝 [Node.js](https://nodejs.org/)，且 `npx` 指令位於系統 `PATH` 中（用於啟動 `chrome-devtools-mcp`；桌面版 Antigravity App 則已內建執行環境）。
2. **開啟 Google Chrome（`v144+`）**：在與工作區**同一台本機電腦**上啟動 Chrome `v144` 或更新版本。
3. **啟用遠端偵錯**：在 Chrome 網址列前往 `chrome://inspect/#remote-debugging`，並開啟 **Allow remote debugging for this browser instance**。
4. **執行 `/browser` 並於 60 秒內授權**：在對話面板或 CLI 互動提示字元中輸入 `/browser <任務>`（請明確描述完成條件）。當 Chrome 跳出遠端偵錯授權視窗時，於 **60 秒內點擊 Allow**，讓 subagent 附掛至瀏覽器。

在 Antigravity CLI 中，執行後可按下 `Alt + J` 或輸入 `/agents` 切換進 `browser` subagent 的對話觀察執行過程，或按 `Ctrl + K` 直接在主對話核准網站請求。

> **本機工作區、SSH 與 Dev Container 限制**：由於 Chrome DevTools MCP Server 會與工作區 Agent 處理程序一同執行，`/browser` 僅適用於 Antigravity IDE 與 Google Chrome 位於同一台電腦的**本機工作區**。在 Remote-SSH、Dev Containers 或雲端工作站工作階段中，遠端 Agent 主機無法附掛至你本機電腦上的 Chrome（在 SSH 視窗中，`/browser` 會嘗試連線遠端 SSH 主機上的 Chrome，而非本機端）。

---

## Antigravity App 內建瀏覽器亮點（`v2.30.0+`）

在桌面版 Antigravity App（`v2.30.0+`）使用個人 Google 帳號（涵蓋 Free、Plus、Google AI Pro 與 Google AI Ultra 方案，支援 macOS、Windows 與 Linux）時，內建瀏覽器帶來了開箱即用的協作體驗：

- **自然語言自動觸發**：不需預先設定 Chrome，也不必強制輸入 `/browser`。只要用自然語言描述需要實際渲染、點擊、表單輸入、響應式檢查、截圖或登入狀態驗證的任務，主 Agent 就會自動在側邊欄啟動 `browser` subagent。（若僅需讀取靜態文件文字，Agent 會直接讀取頁面而不開啟分頁。）
- **平行隔離分頁**：進行跨頁面稽核、環境比對或大量文件查閱時，Agent 可同時啟動多個 `browser` subagent。每個 subagent 各自擁有專屬的側邊欄分頁，無法操作、檢視或關閉其他 subagent 或你手動開啟的分頁。
- **不搶焦點的即時游標與前景分頁保護**：Agent 操作分頁時，分頁圖示會顯示代理游標箭頭，頁面上會有動態游標與狀態標籤（規劃時顯示 **Thinking…**）。整個過程不會搶走你在對話框的鍵盤焦點；若你正在側邊欄閱讀某個分頁，新啟動的 subagent 會在背景開啟自己的分頁。
- **一鍵接手與登入暫停恢復（Pause-and-Resume）**：點擊代理分頁底部的紅色 **Stop** 按鈕可立即中止該 subagent 並拿回手動控制權。當任務遇到 Google 登入、第三方 OAuth／SSO（如 Microsoft、Apple、Okta、Auth0）、多重要素驗證、Passkey 或 CAPTCHA 時，Agent 會保留登入頁面並暫停；你在該分頁手動完成登入後，只需回覆如 `Signed in, continue`，subagent 便會接回已驗證的分頁繼續執行。
- **預設 Gemini Flash 模型與獨立 Context Window**：每個 `browser` subagent 皆在獨立的 Context Window 中運行。預設使用 **Gemini Flash** 模型以維持高速 UI 互動並節省高階額度（若在 prompt 中指定，也可改用模型選單中的其他模型；若 Gemini Flash 額度耗盡，Agent 會停下來詢問下一步，不會擅自切換模型）。

---

## 權限控管、JS 執行策略與官方設定畫面

無論使用哪一套引擎，Antigravity 都結合了權限預設模式（Permission Presets）與細粒度的網站、上傳與下載防護機制。在 Antigravity App（`v2.30.0+`）中開啟 **Settings** > **Browser**（在 Antigravity IDE 中則為狀態列 **Antigravity** > **Open Settings** > **Browser**），即可管理相關設定：

<figure class="mfig">
<img src="/images/antigravity-browser/fig01-official-browser-settings.avif" alt="Antigravity App 官方 Browser 設定畫面，顯示 Built-in Browser 偏好與 Browser Actuation Rules" width="1200" height="760" loading="lazy" />
<figcaption>Antigravity App 官方 Browser 設定畫面，包含內建瀏覽器偏好與 Browser Actuation Rules（來源：antigravity.google/docs/browser）。</figcaption>
</figure>

在 **Browser Subagent** 區塊中，有兩項核心控管規則：

- **Browser Actuation Rules**：點擊 **Edit** 可開啟 **Browser Actuation Permissions**，分別為 **Execute URLs**（允許 subagent 開啟哪些網站）與 **Download files**（允許從哪些網站下載檔案）設定 **Allow**、**Ask** 或 **Deny** 規則。其中包含嚴格的安全邊界：
  - **Localhost 依連接埠隔離**：授權 `localhost:3000` 並不會同時開放 `localhost:8080`；若要允許所有本機連接埠，需在規則中填入不帶連接埠的 `localhost`。
  - **敏感 Google 子網域獨立管控**：諸如 `mail.google.com`、`docs.google.com`、`drive.google.com`、`calendar.google.com`、`chat.google.com` 與 `console.cloud.google.com` 不會被寬鬆的 `google.com` 規則涵蓋，必須明確單獨授權。
  - **上傳、下載與防護底線**：即使在 **Turbo** 模式下，檔案上傳（僅限任務暫存檔案，最多 20 個、單檔 50 MiB、總計 100 MiB）與 `data:`／`blob:` 下載仍需單次確認；可執行檔與主動式標記檔（如 `.exe`、`.dmg`、`.sh`、`.html`、`.svg`、`.wasm` 等）會被自動封鎖；登入頁與金流頁面（如 Stripe、PayPal 等）禁止 Agent 操作並於截圖中自動遮罩；內建瀏覽器亦不會執行任意頁面 JS，並會清除網路診斷紀錄中的 Cookie、`Authorization` 標頭與 OAuth/JWT Token。
- **Browser Javascript Execution Policy**（*僅在使用 Chrome DevTools MCP 時顯示*）：控制透過 Chrome 執行的 `/browser` subagent 是否能呼叫 `evaluate_script` 執行自訂頁面 JavaScript：
  - **Request Review**（預設）：每次執行前詢問使用者核准。
  - **Always Proceed**：不需詢問直接執行。
  - **Disabled**：完全封鎖自訂頁面腳本執行。
  （當使用 App 內建瀏覽器時，因不採用任意頁面內 JavaScript 執行，此選項會自動隱藏。）

---

## 高效率 `/browser` 實戰指令範本

撰寫 `/browser` 指令時，建議給出**明確的終止檢查條件**，讓 subagent 知道何時該完成任務並回報結果。以下提供三個實戰範本：

1. **驗證 UI 修復與響應式版面**
```prompt
/browser Open http://localhost:3000, resize to a 390px-wide mobile viewport, verify the navigation drawer opens and closes, and capture a screenshot of each state
```

2. **重現特定流程的 Console 錯誤與堆疊**
```prompt
/browser Go to http://localhost:3000/checkout, add any item to the cart, and report the full text and stack of any console errors
```

3. **測試慢速網路與指定視窗下的載入表現（Chrome DevTools MCP）**
```prompt
/browser Load http://localhost:3000 with a Slow 3G network profile and a 375px viewport, then screenshot the hero section once it finishes loading
```

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> 本文所有規格與設定細節均整理自 Google Antigravity 官方文件：<a href="https://antigravity.google/docs/browser">Browser use（antigravity.google/docs/browser）</a> · <a href="https://antigravity.google/docs/commands/browser">/browser 指令指南（antigravity.google/docs/commands/browser）</a> · <a href="https://antigravity.google/docs/ide/browser">IDE 瀏覽器總覽（antigravity.google/docs/ide/browser）</a>。</p>
