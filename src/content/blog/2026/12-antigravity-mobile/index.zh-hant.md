---
title: "Google Antigravity Mobile 完整解析：Android 與 iOS 上的自主代理任務指揮中心"
description: "解析 Google Antigravity Mobile：雲端沙盒與 WebRTC 遠端控制雙模式、摺疊雙窗格 UI、外掛 OAuth、支援帳號與地區限制。"
pubDate: 2026-12-22T01:10:00+01:00
category: "Engineering"
tags: ["Google Antigravity", "AI Agents", "Mobile Apps", "WebRTC", "Android", "iOS", "Cloud Sandboxes", "Developer Tools", "Remote Control"]
keywords: ["Google Antigravity Mobile", "Antigravity Android App", "Antigravity iOS App", "Remote Agents 雲端沙盒", "Remote Control WebRTC", "自主 AI 代理", "行動任務指揮中心", "Pixel 11 Pro Fold", "iPhone Duo 分割檢視", "iPad Pro 開發工具", "Jetpack PDF PDFKit", "即時瀏覽器接管", "Swarm 多代理協作", "Orchestrator 模式", "Google AI Pro Ultra", "Gemini Team Workspace", "MCP 提示詞", "Git worktree 遠端", "Chrome Custom Tabs OAuth", "ASWebAuthenticationSession", "EEA 英國 瑞士 限制", "Antigravity CLI agy"]
author: "Alex Trinity"
featured: false
readTime: "8 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "Google Antigravity Mobile 官方深色主視覺，展示 Android 與 iOS 裝置上的金絲雀部署預覽與統一程式碼差異審查畫面"
---

# Google Antigravity Mobile 完整解析：Android 與 iOS 上的自主代理任務指揮中心

多數行動版 AI 應用程式仍把手機當成「小一點的單一對話輸入框」。**2026 年 12 月 21 日**，Google 正式在 Android、iOS 與 iPadOS 推出原生伴侶應用程式 **Antigravity Mobile**，將設計核心轉向截然不同的互動模型：一座隨身攜帶的即時**任務指揮中心（Mission Control）**，讓你隨時隨地啟動、監控、引導並核准自主開發代理（Autonomous Agents）。

這款 App 並未強迫開發者在雲端算力與本機工作站之間二選一，而是透過單一切換器整合兩種執行後端：**Remote Agents**（由 Google 託管的隔離雲端沙盒，筆電休眠也能持續執行）與 **Remote Control**（透過加密連線配對線上的 Antigravity 桌面版 App、Googlebook 或命令列主機）。

<p class="mfig-source-note"><span class="mfig-source-label">原文連結</span> <a href="https://antigravity.google/blog/antigravity-mobile/" target="_blank" rel="noopener noreferrer">Introducing Google Antigravity on Android and iOS</a> — 由 The Antigravity Team 於 2026 年 12 月 21 日發布於 Google Antigravity 官方部落格，並彙整官方 Mobile、Remote Agents、Remote Control、Workspace、Teams、FAQ 與定價文件（皆為 HTTP 200）。</p>

---

## 1. 任務指揮中心，而非空白聊天框

打開 Antigravity Mobile 後，畫面直接進入統一的任務儀表板，而不是空白提示詞輸入框。所有執行紀錄會依**狀態（Status）**（`Pinned`、`Unread`、`Running`、`Idle`）或**專案（Project）**分組，右上角附帶徽章的 **View options** 選單可快速篩選 `Needs you` 與 `Archived`，並支援依標題或專案進行前端即時搜尋。

這樣的資訊架構相當務實：自主代理並不會只停在單線對話上等待回覆。當多個任務並行運作（例如一個遷移 SQL 結構、一個審查 Pull Request、另一個建立儀表板原型），手機端真正的瓶頸其實是**分流（Triage）**——一眼看出哪個代理卡在權限核准、哪一個任務剛剛完成。

<figure class="mfig">
  <img src="/images/antigravity-mobile/mission-control-dashboard.avif" alt="iOS 顯示 Needs you 篩選徽章，右側 Android 呈現單手核准卡片與 Allow once、Allow for this conversation、Allow always、Deny 按鈕" width="1440" height="810" loading="lazy" />
  <figcaption>圖 1 — 以分流為核心的儀表板：iOS 透過 <code>Needs you</code> 徽章凸顯待處理執行緒，Android 則提供可單手操作的權限核准卡片。來源：<a href="https://antigravity.google/blog/antigravity-mobile/" target="_blank" rel="noopener noreferrer">Google Antigravity Blog</a>。</figcaption>
</figure>

首頁頂部的統一裝置切換器可即時切換 `All devices`、`Remote`、任一台已配對電腦或 `Connect a Computer…`，且系統會依據不同 Google 帳號各自記住偏好設定，讓個人與工作環境互不干擾。

<figure class="mfig">
  <img src="/images/antigravity-mobile/mobile-devices-toggle.avif" alt="iPhone 18 Pro 與 Pixel 11 Pro 顯示統一裝置切換器，包含 All devices、Remote、MacBook Pro、Mac Studio 與 Office Mini" width="1440" height="810" loading="lazy" />
  <figcaption>圖 2 — 統一裝置切換器將雲端沙盒（<code>Remote</code>）與多台已配對工作站（<code>MacBook Pro</code>、<code>Mac Studio</code>、<code>Office Mini</code>）整合於單一行動檢視。來源：<a href="https://antigravity.google/docs/mobile/overview/" target="_blank" rel="noopener noreferrer">Antigravity Mobile Docs</a>。</figcaption>
</figure>

---

## 2. 雙執行模式：Remote Agents vs. Remote Control

要熟練運用 Antigravity Mobile，關鍵在於理解 **Remote Agents** 與 **Remote Control** 的架構差異。兩者雖然共用同一個行動介面，但在執行環境、傳輸協定、程式碼庫存取與預設權限上各有明確分工。

<figure class="mfig">
  <img src="/images/antigravity-mobile/fig01-remote-modes-architecture.zh-hant.svg" alt="架構比較圖，左側為 Google 託管隔離雲端沙盒的 Remote Agents，右側為透過加密 WebRTC 配對本機工作站的 Remote Control" width="960" height="460" loading="lazy" />
  <figcaption>圖 3 — Antigravity Mobile 雙後端架構：左側為隔離式 Google 雲端沙盒（<strong>Remote Agents</strong>），右側為加密點對點或中繼連線的工作站配對（<strong>Remote Control</strong>）。圖表依據官方技術文件整理繪製。</figcaption>
</figure>

| 比較項目 | Remote Agents（雲端沙盒） | Remote Control（本機工作站配對） |
| :--- | :--- | :--- |
| **執行主機** | 隔離式 Google 託管雲端環境 | 線上的 Antigravity 桌面版 App、Googlebook 或 CLI（命令列介面，`agy`） |
| **是否需要開機筆電** | 不需要 — 手機鎖定或離線仍會持續執行 | 需要 — 工作站必須維持開機且連網 |
| **傳輸協定** | HTTPS / Google 託管雲端工作階段 | 加密 **WebRTC**（Web Real-Time Communication；`Connected · Direct` 或 `Connected · Relayed`） |
| **專案與 Repo 存取** | `No project` / `Empty project` 或連結 GitHub Repo（**僅限個人帳號**） | 本機資料夾、`Open Folder…`（`New Folder`）、`Clone from GitHub…`、隔離式 **Git worktrees**（共用同一 Repo 的獨立工作目錄） |
| **斜線指令與 MCP** | 標準內建工具與符合資格的遠端外掛 | 已安裝 Skills、workflows、`/` 斜線指令與 **MCP**（Model Context Protocol）提示詞 |
| **預設權限模式** | 除非手動變更，否則預設為 `Turbo` | 支援 `Auto` 預設值與細粒度動作範圍核准 |
| **附件上傳上限** | 每回合最多 10 檔 · 單檔 `8 MiB` · 總計 `80 MiB`（不支援音訊、影片與壓縮檔） | 每回合最多 10 檔 · 單檔 `20 MiB` · 總計 `80 MiB` |
| **互動式瀏覽器** | `Watch live` 即時畫面串流 | `Watch live` 串流，另支援互動式 `Take control` / `Hand back` |

### Remote Control 配對與連線機制

**WebRTC** 負責在手機與配對主機之間建立低延遲加密通道：同一區域網路（**LAN**）下顯示 `Connected · Direct`，外出連線時則自動經由中繼伺服器轉發（`Connected · Relayed`）。配對方式支援 App 內建 **QR code** 掃描器，或透過 **Android App Links**／**iOS Universal Links**（原生深層連結機制）開啟交接連結（`antigravity.google.com/r/...` 或 `/remote/...`，iOS 另相容 `antigravity.google` 與 `antigravity://`）。

在命令列主機端，只要於進行中的 Antigravity CLI（`agy`）工作階段輸入 `/remote-control`（或 `/remote-control on`）即可開放手機配對。當同時上線的配對電腦超過**兩台**時，額外主機將進入隨選待命狀態（`Available`），避免無謂維持閒置連線；即時狀態徽章亦會清楚區分 `Connecting…`、`Reconnecting…`、`Locked` 與 `Offline`。

<figure class="mfig">
  <img src="/images/antigravity-mobile/mobile-remote-control-devices.avif" alt="三欄並排展示 iOS 深色模式 Devices 清單、iOS 淺色模式 Devices 清單與 Android Devices 面板及主機連線狀態" width="1440" height="810" loading="lazy" />
  <figcaption>圖 4 — 跨平台主機管理面板（iOS 深色、淺色主題與 Android 裝置面板），清楚標示各台配對工作站的即時連線狀態。來源：<a href="https://antigravity.google/docs/remote-control/" target="_blank" rel="noopener noreferrer">Antigravity Remote Control Docs</a>。</figcaption>
</figure>

至於 **Remote Agents**，雲端任務在手機鎖屏或離線通勤期間仍會背景推進。針對排程型雲端任務，App 會顯示一次性的離線存取同意提示（`Connect and Retry`），讓後續排程能順暢續跑。

---

## 3. 核心行動工作流：核准、Diff、Artifact 與即時瀏覽器

Antigravity Mobile 並未試圖把整套桌面版 **IDE**（整合開發環境）塞進 6 吋螢幕，而是將流程收斂到人類離開座位時真正需要介入的關鍵決策。

<figure class="mfig">
  <img src="/images/antigravity-mobile/fig02-mobile-workflow-lifecycle.zh-hant.svg" alt="五階段行動代理監督循環圖：啟動與指派、監控與通知、核准與引導、審查 Diff 與 Artifact、接管或交付" width="960" height="460" loading="lazy" />
  <figcaption>圖 5 — 從任務派發、遮罩推播通知到 Artifact 審查與即時瀏覽器接管的五階段行動工作流。圖表依據官方工作流文件繪製。</figcaption>
</figure>

### 權限核准、安全護欄與隱私推播

每當代理嘗試執行終端機指令、存取檔案、呼叫工具或開啟外部網址，App 會發出具備明確權限邊界的核准卡片：`Allow` / `Allow once`、`Allow for this conversation`、需二次確認的 `Always allow` / `Allow always`、`Deny` 與 `Deny with instructions…`。澄清問題會以內嵌多選卡片呈現，Android 計畫卡片更提供一鍵 `Proceed` 操作。

推播通知拆分為 `Needs you` 與 `Finished runs` 兩個獨立頻道，並預設**在鎖定螢幕隱藏敏感內容**，避免程式碼片段或指令參數意外曝光。Android 版另支援通知群組摺疊、通知欄直接回覆、浮動視窗 **Android Bubbles**，以及 `New run`／`Voice run` 快速設定圖塊。

### Diff 審查、沙盒 Artifact 與原生媒體

- **程式碼審查：** `Review Changes` 提供具備語法上色的當回合統一 Diff（逐行程式碼差異）檢視器；`View File` 則可檢視工作區內的完整檔案。
- **互動式 Artifact：** 獨立封裝的 `.html` 與 `.svg` Artifact（代理產生的可預覽成品）會在保留狀態的沙盒檢視器中渲染，並支援 `Preview`／`Code` 雙模式切換。
- **原生文件與媒體：** 支援原生 PDF 檢視（Android 採用 `Jetpack PDF`、iOS 採用 `PDFKit`）、內嵌影片播放、可縮放圖片、**LaTeX** 排版數學公式、輪播元件與系統原生 `Save`／`Share`。
- **行內回饋：** 可在 **Markdown Artifact** 上新增編號行內註解（支援排隊或 `Send right away` 立即送出），也能對代理回覆使用 `Quote` 引用追問。

<figure class="mfig">
  <img src="/images/antigravity-mobile/review-artifacts-dec6.avif" alt="iOS 與 Android 並排展示 All devices 儀表板，列出跨 Remote、MacBook Pro 與 Mac Studio 的 Unread 與 Idle 執行緒" width="1200" height="1200" loading="lazy" />
  <figcaption>圖 6 — iOS 與 Android 一致的 <code>All devices</code> 執行緒總覽，讓雲端與本機 Artifact 任務一目了然。來源：<a href="https://antigravity.google/product/antigravity-mobile/" target="_blank" rel="noopener noreferrer">Antigravity Mobile Product Page</a>。</figcaption>
</figure>

### 即時瀏覽器串流與 Localhost 預覽

執行中的瀏覽器子代理卡片提供 `Watch live` 即時畫面串流。若使用 **Remote Control** 配對本機，點擊 `Take control`／`Hand back`（Android）或 `Take Control`／`Hand Back`（iOS／iPadOS）即可親自接管滑動、點擊頁面或完成登入，再把控制權交回代理。`http://localhost:<port>` 連結則會在隔離的 App 內預覽視窗開啟，適合快速確認畫面結果。

<figure class="mfig">
  <img src="/images/antigravity-mobile/live-browser-takeover.avif" alt="左側 iOS 顯示 localhost:3000/dashboard 與 Hand Back 按鈕，右側 Android 顯示 You're in control 即時瀏覽器接管畫面" width="1200" height="1200" loading="lazy" />
  <figcaption>圖 7 — Remote Control 本機主機的即時瀏覽器接管功能：可直接操作 <code>localhost:3000/dashboard</code> 並完成登入，再將控制權交還代理。來源：<a href="https://antigravity.google/product/antigravity-mobile/" target="_blank" rel="noopener noreferrer">Antigravity Mobile Product Page</a>。</figcaption>
</figure>

### Subagents、Swarm 與行動輸入器

輸入框上方常駐的子代理狀態膠囊（`1 subagent running`、`1 subagent waiting`／`needs approval`）可即時掌握背景委派進度；點入可檢視唯讀執行紀錄並隨時按下 `Stop`。**Swarm** 面板則能瀏覽多代理協作留言板並直接跳轉至各個 worker 執行緒。

輸入器內可切換前沿模型、調整思考強度（支援範圍包含 `Low`、`Medium`、`High`、`Extra`、`Max`）、選用預設 **Orchestrator**（規劃與執行協作模式）、透過 `@` 引用檔案／資料夾／舊對話／規則、在 Remote Control 使用 `/` 斜線指令／Skills／workflows／**MCP** 提示詞、每回合附加最多 **10 個檔案或相片**，並內建麥克風**語音聽寫（Voice Dictation）**。

---

## 4. 外掛市集與安全 OAuth 架構

Antigravity Mobile 內建行動版**外掛市集（Plugin Marketplace）**，可瀏覽、啟用並授權 **Google Workspace**（Gmail、Google Docs、Sheets、Slides、Drive、Calendar）、**GitHub**、**Build with Google**（含提供 Google AI Pro／Ultra 個人帳號於 Remote 使用的 **Google Cloud: Antigravity Apps** 外掛），以及 **Linear**、**Notion**、**Sentry** 等合作夥伴外掛。

<figure class="mfig">
  <img src="/images/antigravity-mobile/plugins-dec6.avif" alt="iOS 與 Android 上的 Remote plugins 外掛市集畫面，列出 Google Docs、Drive、Sheets、Slides、Calendar、Gmail 與 Figma 整合項目" width="1200" height="1200" loading="lazy" />
  <figcaption>圖 8 — iOS 與 Android 行動版外掛市集，可直接從手機授權 Workspace、雲端與第三方合作夥伴整合。來源：<a href="https://antigravity.google/product/antigravity-mobile/" target="_blank" rel="noopener noreferrer">Antigravity Mobile Product Page</a>。</figcaption>
</figure>

所有憑證授權流程皆採用 **OAuth**（Open Authorization，基於權杖的委派式驗證協定），並於安全的系統瀏覽器工作表中執行——Android 使用 `Chrome Custom Tabs`，iOS 使用 `ASWebAuthenticationSession`，避免帳密直接經過內嵌 WebView。針對不適用標準重新導向外掛，則另支援貼上授權碼的 OAuth、**API**（應用程式介面）金鑰或 HTTP Basic 驗證。

Remote Control 工作階段**預設受裝置生物辨識或螢幕鎖定保護**（Android 生物辨識／鎖屏；iOS／iPadOS 的 `Face ID`、iPhone Duo 的 `Touch ID` 或密碼）。使用者可於 `Settings > Connected machines`／`Connected Machines` 中依個別 Google 帳號調整 `Require authentication`，關閉前必須再次通過驗證。

---

## 5. 自適應裝置形態：手機、摺疊機、iPhone Duo 與 iPad Pro

Google 並未以跨平台 WebView 包裝介面，而是分別採用原生框架打造，讓版面能從單手分流流暢擴展至雙窗格程式碼審查。

在 **Android** 平台上，**Material 3**（Google 自適應設計系統）介面可從單手操作的手機版面（如 Pixel 11 Pro）於展開後的 **`600dp+`**（密度無關像素）寬度斷點（如 Pixel 11 Pro Fold）自動切換為**支援轉軸偵測與可拖曳分隔線的雙窗格工作區**。

<figure class="mfig">
  <img src="/images/antigravity-mobile/android-foldable-diff.avif" alt="Pixel 11 Pro 顯示 rate-limiter.mjs 的單窗格 Diff 審查畫面，右側 Pixel 11 Pro Fold 展開呈現對話與 Diff 雙窗格並排工作區" width="1440" height="810" loading="lazy" />
  <figcaption>圖 9 — Android Material 3 自適應版面：從 Pixel 11 Pro 的單窗格 Diff 檢視，展開為 Pixel 11 Pro Fold（<code>600dp+</code>）的轉軸感知雙窗格工作區。來源：<a href="https://antigravity.google/blog/antigravity-mobile/" target="_blank" rel="noopener noreferrer">Google Antigravity Blog</a>。</figcaption>
</figure>

在 **iOS 與 iPadOS** 平台上，原生 **SwiftUI**（Apple 原生 UI 框架）版面可從單手手機檢視（如 iPhone 18 Pro）延伸至展開後的 **iPhone Duo**（`7.6 吋`內螢幕）與橫向 **iPad Pro** 原生雙窗格分割檢視。雙平台皆支援跟隨系統／淺色／深色主題，並提供三種 App 圖示質感：`Full color`、`Zenith` 與 `Graphite`。

<figure class="mfig">
  <img src="/images/antigravity-mobile/form-factors-ios.avif" alt="iPhone 18 Pro 單手預覽畫面旁並列展開的 iPhone Duo 分割檢視（Pulse API Status Monitor）與橫向 iPad Pro 雙窗格工作區" width="1440" height="810" loading="lazy" />
  <figcaption>圖 10 — 原生 SwiftUI 版面於 iPhone 18 Pro、展開的 7.6 吋 iPhone Duo 與 iPad Pro 上的跨尺寸適配。來源：<a href="https://antigravity.google/product/antigravity-mobile/" target="_blank" rel="noopener noreferrer">Antigravity Mobile Product Page</a>。</figcaption>
</figure>

---

## 6. 系統需求、支援帳號、定價與地區限制

Antigravity Mobile 已於 2026 年 12 月 21 日**免候補名單**全面上架 Google Play 與 Apple App Store。安裝前請先確認作業系統與主機端最低版本需求：

| 平台／主機 | 最低版本需求 | 發行管道與備註 |
| :--- | :--- | :--- |
| **Android** | Android 14（`API 34`）以上 | Google Play（`com.google.android.apps.antigravity`）— 支援手機、摺疊機（`600dp+`）與 Googlebook 桌面形態。**不支援 Android Wi-Fi 平板。** |
| **iOS 與 iPadOS** | iOS 26／iPadOS 26 以上 | Apple App Store（`id6825611661`）— 支援 iPhone、iPhone Duo 與 iPad。 |
| **Antigravity 桌面版 App** | `2.11.0+`（工作帳號須 `2.40.0+`） | macOS、Windows 或 Linux 作為 Remote Control 主機。 |
| **Googlebook 主機** | `2026.11.30+` | 支援作為 Remote Control 主機。 |
| **Antigravity CLI（`agy`）** | `1.1.18+`（工作帳號須 `1.5.28+`） | 於進行中的工作階段執行 `/remote-control`（或 `/remote-control on`）。 |

### 支援帳號與企業管理規則

| 帳號類型 | 行動版登入 | 重點說明與限制 |
| :--- | :--- | :--- |
| **個人 Google 帳號**（`@gmail.com`） | 支援 | 涵蓋 **Free**、**Google AI Plus**、**Google AI Pro** 與 **Google AI Ultra**（Pro 與 Ultra 享有更高用量與擴充模型存取權）。支援於 Remote Agents 連結 GitHub Repo 與 OAuth 外掛。 |
| **Gemini Team 與 Google Workspace 隨用隨付（PAYG）** | 支援（需開啟） | 管理員必須先於 **Gemini 管理主控台（Gemini Admin Console）** 手動啟用遠端功能（預設關閉）。Workspace 帳號無法於 Remote Agents 連結 GitHub Repo 或 OAuth 外掛。 |
| **Gemini Enterprise** | **不支援** | 無法於行動版登入；須持續使用桌面版 Antigravity App、CLI 或 IDE 擴充功能。 |

**地區供應範圍：** 適用於所有支援 Google Antigravity 的國家與地區，但**排除歐洲經濟區（EEA）、英國（UK）與瑞士**（含相關屬地）。

**效能基準數據說明：** 官方發布頁面**未公布**任何量化基準測試（Benchmark）、延遲數據或評測分數。官方文件唯一明列的量化規格皆屬運作門檻：`API 34+`／`iOS 26+`、`600dp+` 摺疊斷點、`7.6 吋` iPhone Duo 內螢幕、超過 `2` 台上線主機自動轉為待命狀態，以及附件上傳上限（每回合 `10` 檔、Remote 單檔 `8 MiB`／Remote Control 單檔 `20 MiB`、總計 `80 MiB`）。

---

## 7. 官方明列的 11 項限制與桌面回退時機

官方文件對初期刻意省略的功能交代得相當透明。在完全放下筆電出門前，建議先留意以下 **11 項限制**：

1. **不支援 Android Wi-Fi 平板** — Android 僅針對手機、摺疊機與 Googlebook 桌面形態發行。
2. **不支援 Gemini Enterprise 帳號** — 企業版登入仍限桌面版、CLI 與 IDE 擴充功能。
3. **地區排除** — 目前不開放給 **EEA（歐洲經濟區）**、**英國（UK）**與**瑞士**（含相關屬地）。
4. **無檔案樹、終端機或 Git 操作介面** — 僅能檢視 Diff 並透過回覆或引用要求代理修改。
5. **不支援 Diff 行內註解** — 行動版僅能對 **Markdown Artifact** 新增行內註解；針對程式碼 Diff 的逐行評論仍須回到桌面版 App。
6. **無雙向即時語音模式（Live Voice）** — 未內建 Gemini Live 即時對話，僅提供輸入器麥克風語音聽寫。
7. **無法編輯規則、MCP 設定、Hooks 或對話分支（Fork）** — 可直接呼叫已安裝技能與指令，但設定修改須在桌面版或 CLI 完成。
8. **Localhost 預覽不支援 WebSockets 與 SSE** — **SSE**（Server-Sent Events）與 WebSockets 等持久即時串流協定不會透過 App 內的 `http://localhost:<port>` 預覽代理，熱重載頁面需手動重新整理或改於主機瀏覽器開啟。
9. **Remote 附件限制** — 每回合最多 `10` 檔、Remote 單檔上限 `8 MiB`（Remote Control 為 `20 MiB`）、總計 `80 MiB`；且 Remote 不支援音訊、影片與壓縮檔。
10. **Orchestrator 與權限預設** — 自訂 Orchestrator 規劃器／思考強度控制與 `Auto` 權限預設皆需配對 Remote Control 主機（Remote Agents 預設為 `Turbo`）。
11. **Google Drive 選取器與持久化專案檔案** — 仍須透過桌面版或網頁版進行設定與上傳。

---

## 8. 專有名詞對照表

| 專有名詞 | 說明 |
| :--- | :--- |
| **Remote Agents** | Google 託管的隔離式雲端沙盒，免開機本機即可持續執行自主代理任務。 |
| **Remote Control** | 由 Antigravity Mobile 加密配對本機 Antigravity 桌面版、Googlebook 或 CLI（`agy`）主機的模式。 |
| **WebRTC** | Web Real-Time Communication，負責低延遲區域網路直連與遠端中繼的加密傳輸協定。 |
| **OAuth** | Open Authorization，透過 `Chrome Custom Tabs`（Android）或 `ASWebAuthenticationSession`（iOS）執行的委派式登入協定。 |
| **MCP** | Model Context Protocol，用於連接 AI 代理與外部工具、提示詞及資料來源的標準協定。 |
| **Git Worktree** | 允許單一儲存庫同時掛載多個隔離工作目錄的 Git 功能，避免代理干擾主開發分支。 |
| **SSE / WebSockets** | 持久即時串流協定，目前不支援於行動版隔離的 `http://localhost:<port>` 預覽視窗中使用。 |
| **EEA** | 歐洲經濟區（European Economic Area），目前與英國及瑞士同列排除地區。 |
| **API 34 / Material 3 / 600dp+** | Android 14 SDK 基準、Google 自適應設計系統，以及觸發雙窗格摺疊版面的邏輯寬度斷點。 |
| **App Links / Universal Links** | 將 `antigravity.google.com/r/...` 與 `/remote/...` 交接連結直接導向原生 App 的深層連結機制。 |
| **Orchestrator** | 協調規劃器與執行器的預設代理模式（自訂參數須透過 Remote Control 使用）。 |
| **Swarm** | 多代理協作檢視面板，可從協調者留言板直接跳轉至各個 worker 執行緒。 |
| **Gemini Admin Console** | Workspace 與 Team 管理員後台，需在此手動啟用遠端功能（預設關閉）。 |
| **Google AI Plus / Pro / Ultra** | 個人版 Google AI 訂閱層級，決定 Remote Agents 雲端用量上限與進階模型存取權。 |

<p class="mfig-source-note"><span class="mfig-source-label">參考來源</span> <a href="https://antigravity.google/blog/antigravity-mobile/" target="_blank" rel="noopener noreferrer">Introducing Google Antigravity on Android and iOS</a> · <a href="https://antigravity.google/product/antigravity-mobile/" target="_blank" rel="noopener noreferrer">Antigravity Mobile 產品頁</a> · <a href="https://antigravity.google/docs/mobile/overview/" target="_blank" rel="noopener noreferrer">行動版總覽</a> · <a href="https://antigravity.google/docs/mobile/getting-started/" target="_blank" rel="noopener noreferrer">快速入門</a> · <a href="https://antigravity.google/docs/mobile/workflows/" target="_blank" rel="noopener noreferrer">行動工作流與介面</a> · <a href="https://antigravity.google/docs/remote-agents/" target="_blank" rel="noopener noreferrer">Remote Agents</a> · <a href="https://antigravity.google/docs/remote-control/" target="_blank" rel="noopener noreferrer">Remote Control</a> · <a href="https://antigravity.google/docs/plugins/" target="_blank" rel="noopener noreferrer">Plugins 外掛</a> · <a href="https://antigravity.google/docs/workspace/" target="_blank" rel="noopener noreferrer">Google Workspace 帳號</a> · <a href="https://antigravity.google/docs/teams/" target="_blank" rel="noopener noreferrer">Gemini Team 方案</a> · <a href="https://antigravity.google/docs/faq/" target="_blank" rel="noopener noreferrer">常見問題（地區供應）</a> · <a href="https://antigravity.google/pricing/" target="_blank" rel="noopener noreferrer">定價</a> · <a href="https://play.google.com/store/apps/details?id=com.google.android.apps.antigravity" target="_blank" rel="noopener noreferrer">Google Play</a> · <a href="https://apps.apple.com/app/google-antigravity/id6825611661" target="_blank" rel="noopener noreferrer">Apple App Store</a></p>
