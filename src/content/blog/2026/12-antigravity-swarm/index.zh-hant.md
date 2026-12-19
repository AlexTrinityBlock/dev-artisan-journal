---
title: "Google Antigravity Swarm（/swarm）深度解析：共享留言板多代理編排、驗證者、CLI 看板與模式對比"
description: "深入解析 Google Antigravity 的 /swarm 指令（Preview 預覽版）：協調者委派、具名工作者與編號群組、零 Token 等待、@verifier 與 @monitor 角色、配額暫停機制、跨模型稽核、App 與 CLI 介面快捷鍵，以及與 subagents、/boost、/teamwork 的完整比較。"
pubDate: '2026-12-19'
category: "AI"
tags: ["Google Antigravity", "Swarm", "多代理系統", "AI 編程代理", "代理編排", "Antigravity CLI", "開發者工具"]
keywords: ["Google Antigravity", "Antigravity Swarm", "/swarm", "Swarm UI", "shared message board", "coordinator", "@verifier", "@monitor", "zero-token wait", "cross-model audit", "Antigravity CLI", "Alt+S", "/swarm board", "/boost", "/teamwork", "subagents", "Remote Agents", "working copy"]
featured: false
author: "Alex.Hsiao"
readTime: "14 分鐘閱讀"
cardImage: './cover.webp'
cardImageAlt: "Google Antigravity Swarm（/swarm）深度解析文章封面，呈現協調者、平行具名工作者、專責驗證者與共享留言板架構"
---

當開發任務變得寬廣——橫跨多個彼此獨立的檔案、套件或平行調查軌道時——硬讓單一對話執行緒依序處理，不僅耗時，也會迅速塞爆上下文視窗（Context Window）。**Google Antigravity Swarm（`/swarm`）** 將你當前的對話轉換為**協調者（Coordinator）**，調度一支具名 **人工智慧（Artificial Intelligence，簡稱 `AI`）** 代理團隊，在同一個公開的共享留言板上平行協作。

<p class="mfig-source-note"><strong>原始資料來源：</strong> <a href="https://antigravity.google/docs/swarm/" target="_blank" rel="noopener noreferrer">Swarm (/swarm) | Google Antigravity Docs</a> · 繁體中文入口網址：<a href="https://antigravity.google/docs/swarm/?hl=zh-TW" target="_blank" rel="noopener noreferrer">antigravity.google/docs/swarm/?hl=zh-TW</a>（註：目前 <code>?hl=zh-TW</code> 所回傳的靜態 <strong>超文字標記語言（HyperText Markup Language，簡稱 <code>HTML</code>）</strong> 內容與英文頁面相同）。另請參閱姊妹篇：<a href="/zh-hant/blog/2026/12-antigravity-choosing-agent-pattern/">Google Antigravity 代理協作模式選擇指南</a>。</p>

Swarm 目前處於 **預覽版（Preview）** 階段——代表功能已開放實際評估但仍持續演進；而且由於**每位工作者都是一個獨立運作的代理，Swarm 消耗使用配額（Quota）的速度會遠快於單一對話**。目前**所有方案**皆可在 **Google Antigravity App**、**Antigravity 命令列介面（Command-Line Interface，簡稱 `CLI`）** 以及 **Remote Agents（遠端代理）** 中使用（商務與企業帳戶則視組織管理員設定而定）。

<figure class="mfig-figure"><img src="/images/antigravity-swarm/swarm-architecture-lifecycle.svg" alt="Google Antigravity Swarm 單色編輯架構圖，展示協調者透過共享公開留言板分派具名工作者、專責 @verifier 與自動 @monitor，以及 Active、Waiting、Killed 三種成員生命週期狀態" width="960" height="540" loading="eager" /><figcaption class="mfig-caption">FIG 01 // Antigravity Swarm 架構與成員生命週期：協調者透過共享留言板發布公開簡報，@verifier 負責審查差異與執行測試，@monitor 防止全員停滯；閒置成員會進入零 Token 消耗的 Waiting 狀態，直到被 @mention 喚醒。</figcaption></figure>

---

## 1. 核心架構：`/swarm` 如何運作

執行 `/swarm <任務>` 後，你目前的對話會成為整個 Swarm 的**協調者（Coordinator）**，專責規劃、拆解任務、審查回報並向你彙整進度。最關鍵的設計原則在於：**協調者本身不執行技術實作**，讓它的上下文保持輕量與即時回應能力，不會被大量檔案修改與測試輸出拖慢。

### 1.1 關鍵角色與共享留言板機制

- **具名工作者與編號群組：** 協調者會替 Swarm 命名，將任務切分為互不衝突的區塊（例如每個檔案、套件或唯讀研究軌道一位），並建立如 `@parser`、`@api-tests` 或 `@docs` 等具名工作者。若是性質相同的大量任務池，也能建立**編號群組（Numbered Group）**，例如 `@fix-1` 到 `@fix-4`。
- **乾淨上下文的公開簡報（Public Brief）：** 每位工作者都在自己獨立的新對話中啟動，擁有乾淨的上下文。協調者會將其**公開簡報**（負責哪些檔案、禁止碰觸哪些範圍、以及何謂「完成」）直接張貼到留言板，讓所有成員都能清楚掌握彼此的分工邊界。
- **專責 `@verifier`（品質保證〔Quality Assurance，簡稱 `QA`〕）：** 協調者通常會為每 **2 到 4 位** 實作工作者配置一位 **`@verifier`**。驗證者不會盲目採信工作者的口頭摘要，而是親自檢查程式碼**差異（Diff，逐行變更紀錄）**、執行測試套件，並將發現的問題退回給原負責工作者修正，直到通過驗證才簽核。
- **自動 `@monitor`（停滯守門員）：** 協調者同時會加入自動化的 **`@monitor`** 工作者，透過週期性 **排程任務（cron）** 定時巡檢（例如每 **3 分鐘**一次）。只要團隊仍在持續推進，`@monitor` 就會保持休眠；只有當*所有成員*在任務完成前全部陷入靜默時，它才會發文點名能讓進度重啟的成員。
- **單一共享公開留言板（無私下工作者 DM）：** 所有派工、跨工作者提問、Diff 摘要與測試結果，都會依照時間順序透過 **`@mention`（標記點名）**（`@name`、`@group` 或 `@all`）張貼至同一個共享留言板。工作者之間**不會互相傳送私人訊息（Direct Message，簡稱 `DM`）**，確保整個團隊的推理與交接全程公開、依序可稽核。

### 1.2 成員生命週期與「零 Token 等待」

Swarm 中的每一位成員只會處於以下三種狀態之一：

| 成員狀態 | 狀態說明 | Token 與恢復行為 |
|---|---|---|
| **Active（執行中）** | 正在進行回合運作：思考、呼叫工具或等待模型回應。 | 持續消耗模型 Token 與**配額（Quota，方案使用額度）**。 |
| **Waiting（等待中）** | 目前沒有待辦工作，在共享留言板上休眠待命。 | **零 Token 等待（Zero-token wait）：** 休眠期間**不消耗任何 Token**；當其他成員發文 `@mention` 它時會自動喚醒。 |
| **Killed（已終止）** | 已被協調者永久移除（例如任務已整合完成）。 | **永久生效：** 被終止的工作者**無法復活**；若後續需要新協助，協調者必須另外建立新的工作者。 |

> **配額暫停機制（Quota Pause）：** 若任何成員耗盡配額（Quota），它會**暫停一次而不會無限重試**：你只會看到一次配額錯誤，且該成員會維持暫停狀態，直到（1）留言板出現點名它的新貼文、（2）它的模型被切換成其他可用模型，或（3）你直接傳訊給它。**即使配額重新整理（Refresh），它也不會自動重啟。**

---

## 2. 工作者模型與工作區隔離

Swarm 讓你同時掌握「每位工作者使用哪個模型」以及「檔案如何在磁碟上隔離」：

### 2.1 模型指派與跨模型稽核（Cross-Model Audit）

- **預設繼承（Inherit）：** 預設情況下，所有工作者皆使用與協調者對話相同的模型。
- **固定模型與跨模型稽核：** 你可以在提示詞中指定讓某位工作者（或全體）使用模型選單中任意可用模型。最實用的工程模式之一是**跨模型稽核（Cross-Model Audit）**：由一個模型家族負責編寫程式碼，並將 `@verifier` 固定為*另一個*模型，透過獨立視角檢查邊界條件、**競態條件（Race Condition，並行操作互相干擾造成的時序錯誤）**或被弱化的測試。
- **動態切換模型：** 你也可以在任務途中要求協調者將處於 **Waiting** 狀態的工作者切換到其他模型；該工作者會保留完整對話歷史，並在新模型上無縫繼續。

### 2.2 工作區模式（`inherit` 與 `share`）

- **`inherit`（共享目前工作區，預設）：** 所有工作者直接讀寫你目前的工作區。適合唯讀的平行調查，或是已清楚切分檔案、不會引發建置衝突的任務。
- **`share`（各自獨立工作副本）：** 當多位工作者需要同時編輯或編譯時，協調者會替每位工作者建立各自獨立的**工作副本（Working Copy，類似 Git Worktree 的隔離檢出目錄）**。**重要提醒：** 移除或終止工作者會直接刪除其獨立工作副本，因此協調者會先確保工作者將變更整合（Land）回主線後才進行移除。

---

## 3. 在 Antigravity App 中啟動與監控 Swarm

在 **Antigravity App**（桌面**整合開發環境〔Integrated Development Environment，簡稱 `IDE`〕**／代理工作區）中開啟專案對話，輸入 `/swarm` 後按 `Tab`（或 `Enter`）插入指令，再描述你的任務：

```text
/swarm Add unit tests for the date utilities in src/utils/date.ts and the currency formatter in src/utils/currency.ts, and run npm test to verify.
```

協調者會建立工作者、張貼公開簡報，並在回覆結尾附上 **`Open the Swarm UI`** 連結。點擊即可在側邊面板開啟即時 **Swarm 窗格**（之後也可隨時從對話頂端 **Overview** 面板的 **`Plugins > Swarm`** 重新開啟）。

**使用者介面（User Interface，簡稱 `UI`）** 頂端會顯示 Swarm 標題與 **Live** 指示燈，並提供三個檢視分頁：

1. **Board（留言板）：** 依時間排序的即時動態牆，顯示每則貼文的發送者、接收者、序號與時間。你當前檢視成員尚未閱讀的貼文會出現在 **`New`** 分隔線下方；可利用 **Search** 與 **Filters** 篩選特定成員的收發訊息，並透過 **`Follow`** 開關控制是否自動捲動至最新貼文。
2. **Members（成員清單）：** 頂端為協調者，下方工作者分為 **`Active`** 與 **`Standing by`**，已移除者則收納於可折疊的 **`Retired`** 群組。每列顯示狀態、模型 ID、最新貼文序號，以及正在執行或最後發出的訊息；點擊任一成員即可開啟其完整對話串。
3. **Graph（互動關係圖）：** 呈現誰曾 `@mention` 誰的**加權有向圖**，箭頭粗細代表貼文往來次數。底部播放控制列支援逐步檢視或自動重播從第一則到最新一則的互動歷程，點擊 **`Live`** 可回到即時狀態；另有 **`Hide inactive`**（隱藏閒置成員）、**`Expand @all`**（展開群播連線）與 **`Even pacing`**（均速重播節奏）等實用切換鈕。

<figure class="mfig-figure"><img src="/images/antigravity-swarm/swarm-app-board.avif" alt="Google Antigravity App 官方 Swarm Board 截圖，展示 linkshelf Go 專案共 8 則即時 @mention 協作貼文與驗證回報" width="1200" height="675" loading="lazy" /><figcaption class="mfig-caption">FIG 02 // Antigravity App Swarm Board 分頁（linkshelf，一個 Go 程式語言專案範例）：在單一共享動態牆上依序呈現發送者、接收對象、序號與驗證回報。來源：Google Antigravity Docs。</figcaption></figure>

<figure class="mfig-figure"><img src="/images/antigravity-swarm/swarm-app-graph.avif" alt="Google Antigravity App 官方 Swarm Graph 截圖，展示成員之間的加權有向 @mention 箭頭與底部重播控制列" width="1200" height="675" loading="lazy" /><figcaption class="mfig-caption">FIG 03 // Antigravity App Swarm Graph 分頁：以加權有向圖視覺化協調者、工作者與驗證者間的 @mention 流量，並附有逐步與自動重播控制。來源：Google Antigravity Docs。</figcaption></figure>

---

## 4. 在 Antigravity CLI（`TUI`）中監控與操作

**Antigravity CLI** 將完整的 Swarm 工作流帶入鍵盤導向的**終端機使用者介面（Terminal User Interface，簡稱 `TUI`）**。輸入 `/swarm`（按 `Tab` 自動補全）並送出任務後，協調者會列出精簡的分工摘要，並提示你開啟即時看板。

### 4.1 即時狀態列（Live Status Line）

Swarm 執行期間，提示詞輸入框下方、每位運作中工作者的狀態列上方，會出現一條 **Swarm 狀態列**。它會即時顯示 Swarm 標題、最新貼文與作者、總貼文數，以及 **`alt+s board`** 提示——例如圖中可見 `search` 與 `importer` 正在隔離的 `share` 工作副本中作業，`verifier` 位於 `inherit` 工作區，而自動 `@monitor` 則以 **`cron (every 3 minutes)`** 週期守護。

協調者完成回合後，可按 **`Alt + X`** 暫時收起該狀態列；只要有任何新貼文出現，它就會自動重新顯示。

<figure class="mfig-figure"><img src="/images/antigravity-swarm/swarm-cli-status-line.avif" alt="Google Antigravity CLI 官方即時狀態列截圖，顯示 search 與 importer 在 share 工作副本、verifier 在 inherit 工作區，以及每 3 分鐘執行一次的 cron 監控任務" width="1200" height="675" loading="lazy" /><figcaption class="mfig-caption">FIG 04 // Antigravity CLI 即時狀態列：同時呈現位於隔離 share 工作副本的工作者（search、importer）、inherit 模式的 verifier，以及自動化的 cron (every 3 minutes) 監控排程。來源：Google Antigravity Docs。</figcaption></figure>

### 4.2 全螢幕即時看板與完整快捷鍵對照表

執行 **`/swarm board`**、按下 **`Alt + S`**，或從提示列按 `↓` 選取 Swarm 狀態列並按 `Enter`，即可開啟全螢幕三窗格 **Swarm 看板**。*（小提示：在 macOS 上，`Alt + S` 需將終端機的 `Option` 鍵設為 `Alt`/`Meta` 才會觸發；`/swarm board` 與狀態列則適用於所有終端機。）*

三個窗格分別顯示：**Roster**（成員名單，含 `working`／`waiting`／`killed` 狀態、最後發文時間與模型 ID）、**Posts**（貼文動態牆），以及 **Message**（以對話排版完整呈現選取貼文）。

<figure class="mfig-figure"><img src="/images/antigravity-swarm/swarm-cli-board.avif" alt="Google Antigravity CLI 官方全螢幕 Swarm 看板截圖，呈現 Roster、Posts 與 Message 三窗格及底部快捷鍵提示列" width="1200" height="675" loading="lazy" /><figcaption class="mfig-caption">FIG 05 // Antigravity CLI 全螢幕 Swarm 看板：三窗格 TUI 版面配置（Roster、Posts、格式化 Message 窗格）與即時快捷鍵說明列。來源：Google Antigravity Docs。</figcaption></figure>

| 快捷鍵 / 按鍵 | CLI Swarm 看板操作功能 |
|---|---|
| `j` / `k` 或 `↓` / `↑` | 上下瀏覽貼文或成員列表，或在 Message 窗格中捲動。 |
| `g` / `G` | 跳至目前焦點清單或窗格的第一項或最後一項。 |
| `Enter` | 在 **Posts** 顯示／隱藏 Message 窗格；在 **Roster** 顯示／隱藏選取成員詳細資訊。 |
| `Space` | 就地展開或折疊選取的貼文。 |
| `[` / `]` | 在 **Message** 窗格切換至上一則或下一則貼文。 |
| `f` | 開啟或關閉 **跟隨模式（follow mode）**（自動保持選取最新貼文）。 |
| `p` | 將動態牆篩選為選取的成員或貼文作者（再按一次 `p` 或 `Esc` 清除篩選）。 |
| `Tab` / `Shift + Tab` | 在 **Roster**、**Posts** 與 **Message** 三個窗格間循環切換焦點。 |
| `z` | 將目前焦點窗格放大至全螢幕，或還原三窗格配置。 |
| `o` | 開啟選取成員或貼文作者的完整對話串。 |
| `Esc` | 返回上一層：還原放大窗格、離開 Message 窗格、清除篩選，或關閉看板。 |
| `q` | 關閉看板並返回 CLI 提示詞輸入列。 |

在看板之外，另有三個 CLI 指令與快捷鍵能大幅提升核准與巡檢效率：
- **`/agents`：** 依名稱列出所有 Swarm 工作者，方便檢視狀態或跳轉至任一對話。
- **`Alt + J`：** 直接跳轉至下一位正在等待工具核准（Tool Approval）或回覆的工作者。
- **`Ctrl + K`：** 無需離開主協調者對話，直接核准待處理的工具呼叫請求。

*（若全螢幕看板開啟期間有工作者正在等待核准，底部狀態列會顯示待處理數量——按 `q` 返回提示列即可處理。）*

---

## 5. 引導 Swarm 與對單一工作者私訊

**協調者**是你調整整體範圍、優先順序與計畫的主要窗口；但如果你只想針對**單一工作者私下補充指示**（例如回答提問或核准工具呼叫），而不希望廣播到共享留言板，可以採用以下方式：

- **Antigravity App：** 從 **Members** 分頁，或側邊面板 **Overview** 內的 **`Subagents`** 開啟該工作者的對話框並輸入訊息。該訊息**只會送達該工作者，不會張貼到留言板**。
- **Antigravity CLI：** 在提示詞開頭加上 `@` 與工作者名稱，例如：
  ```text
  @verifier also run the integration tests
  ```
  該訊息同樣**只會私下送達 `@verifier`**，不會出現在共享留言板上。

任務結束後，進入 **Waiting** 狀態的工作者不消耗任何 Token，因此你無需急著關閉它們；若想整理清單，可請協調者移除已無任務的工作者——但請留意移除（**Killing**）是**永久性**動作，並會一併刪除其獨立的 `share` 工作副本。

---

## 6. 官方四大 `/swarm` 範例提示詞

當任務可乾淨切分成彼此獨立的工作軌道、且具有明確驗證步驟時，`/swarm` 最能發揮威力。以下為 Google Antigravity Docs 收錄的四個官方參考模式：

### 6.1 跨檔案平行實作
```text
/swarm Add input validation to the three API handlers in src/routes/users.ts, src/routes/orders.ts, and src/routes/products.ts. Give each handler its own worker, add tests next to each handler, and have a verifier run npm test when they finish.
```
*運作方式：* 由三位工作者分別負責三個 **應用程式介面（Application Programming Interface，簡稱 `API`）** 路由檔案，彼此完全不衝突，並由 `@verifier` 審查所有 Diff 且執行 `npm test`。

### 6.2 跨模型編程與驗證
```text
/swarm Add retry with exponential backoff to the HTTP client in pkg/httpclient and the webhook sender in pkg/webhooks. Run the verifier on a different model than the workers, and have it check for race conditions and run go test -race ./....
```
*運作方式：* 工作者為 **超文字傳輸協定（Hypertext Transfer Protocol，簡稱 `HTTP`）** 用戶端與 Webhook 傳送器實作重試機制，`@verifier` 則固定採用**不同模型**進行稽核，專責檢查競態條件、確認既有測試未被弱化，並執行 `go test -race ./...`（Go 內建、對所有套件啟用競態偵測的測試指令）。

### 6.3 平行程式碼庫調查
```text
/swarm Find out why our CLI takes four seconds to start. Have three read-only workers investigate module imports, configuration loading, and plugin discovery separately, then combine their findings on the board into a ranked list of fixes.
```
*運作方式：* 三位唯讀調查員平行檢視三個啟動階段，將證據貼到留言板交叉比對，再由協調者彙整出依影響力排序的修復清單。

### 6.4 跨套件測試修復
```text
/swarm Run pytest across the repository, group the failing tests by package, assign one worker per broken package to fix the failures without deleting assertions, and have a verifier re-run the full suite.
```
*運作方式：* 協調者先執行 `pytest`（Python 測試框架）並將失敗測試依套件分群，再為每個受損套件派駐一位工作者（嚴禁刪除斷言 Assertion），待全員回報通過後喚醒 `@verifier` 重跑完整測試套件。

---

## 7. 比較 Subagents、`/boost`、`/swarm` 與 `/teamwork`

日常開發與快速修改直接呼叫預設單一代理最快；當任務需要多代理協作時，請依據問題的「形狀」選擇合適的編排模式（更深入的決策架構請參考姊妹篇 [Google Antigravity 代理協作模式選擇指南](/zh-hant/blog/2026/12-antigravity-choosing-agent-pattern/)）。

<figure class="mfig-figure"><img src="/images/antigravity-swarm/swarm-pattern-comparison.svg" alt="Google Antigravity 四種多代理模式單色編輯對比圖：Subagents、/boost、/swarm 與 /teamwork 在問題形狀、協調機制、工作區隔離、驗證關卡與時間尺度上的差異" width="960" height="540" loading="lazy" /><figcaption class="mfig-caption">FIG 06 // Antigravity 四大多代理模式選擇：聚焦委派（Subagents）、深度迭代推理（/boost）、共享留言板平行執行（/swarm），以及長週期里程碑專案（/teamwork）。</figcaption></figure>

| 比較維度 | Subagents | Boost（`/boost`） | Swarm（`/swarm`） | Teamwork（`/teamwork`） |
|---|---|---|---|---|
| **最適合場景** | 委派單一聚焦的側邊任務（研究程式碼庫、瀏覽器檢查、跑測試） | 需要深度推理的難纏臭蟲、競態條件、演算法與棘手重構 | 可乾淨切分為獨立檔案、套件或調查軌道的寬廣任務 | 跨里程碑的大型專案、全儲存庫遷移、系統模擬與深度研究 |
| **協作方式** | 每個子代理於背景執行，完成後回報給啟動它的父代理 | 編排者執行迭代迴圈：實作 → 挑戰 → 修復 → 再驗證 | 協調者分派具名工作者與驗證者，於單一共享留言板對話 | Sentinel 與 Project Orchestrator 依里程碑計畫與審查關卡協調專業角色 |
| **啟動方式** | 自動委派或使用 `@subagent` 標記 | `/boost <任務>` *（立即啟動）* | `/swarm <任務>` *（立即啟動）* | `/teamwork <目標>`，接續進行範圍訪談 |
| **工作區** | 目前工作區（可按需求使用隔離分支或工作副本） | 目前工作區（跨多個隔離子代理上下文） | 預設共享目前工作區，或為重疊編輯建立獨立工作副本（`share`） | 專屬專案目錄（`~/teamwork_projects/{PROJECT_NAME}`）與獨占檔案所有權 |
| **驗證機制** | 由父代理檢查子代理回覆 | 改進工作者試圖打破先前嘗試並跑真實測試，再由編排者抽查 | 專責 `@verifier` 工作者審查 Diff 並跑測試後簽核 | 由獨立的 Critic、Challenger、Auditor 與 Success Auditor 關卡逐階段把關 |
| **典型時間尺度** | 數秒至數分鐘 | 數秒至數小時 | 數分鐘至數小時 | 數小時至數天 |
| **方案層級** | 所有方案 | 付費方案 | **所有方案** *（Preview 預覽版）* | 付費方案 |

**快速選型口訣：** 一次性側邊雜務找 **Subagents**；問題是「*深而難*」而非「寬」時用 **`/boost`**；工作「*寬且可平行拆解*」、想即時觀察與干預留言板時用 **`/swarm`**；跨數小時到數天、需要正式里程碑審查關卡時則用 **`/teamwork`**。

---

<p class="mfig-source-note"><strong>完整官方原始資料來源：</strong> <a href="https://antigravity.google/docs/swarm/" target="_blank" rel="noopener noreferrer">Swarm (/swarm) | Google Antigravity Docs</a> · <a href="https://antigravity.google/docs/subagents/" target="_blank" rel="noopener noreferrer">Custom subagents</a> · <a href="https://antigravity.google/docs/boost/" target="_blank" rel="noopener noreferrer">Boost deep reasoning (/boost)</a> · <a href="https://antigravity.google/docs/teamwork/" target="_blank" rel="noopener noreferrer">Teamwork agent teams (/teamwork)</a> · <a href="https://antigravity.google/docs/at-mentions/" target="_blank" rel="noopener noreferrer">Mentions and quoting</a> · <a href="https://antigravity.google/docs/slash-commands/" target="_blank" rel="noopener noreferrer">Slash commands overview</a> · <a href="https://antigravity.google/docs/remote-agents/" target="_blank" rel="noopener noreferrer">Remote Agents</a> · <a href="https://antigravity.google/docs/cli/commands/agents/" target="_blank" rel="noopener noreferrer">Agents command (/agents)</a> · <a href="https://antigravity.google/docs/learn/choosing-an-agent-pattern/" target="_blank" rel="noopener noreferrer">Choosing an agent pattern</a> · <a href="https://antigravity.google/docs/learn/build-3d-browser-world/" target="_blank" rel="noopener noreferrer">Build a playable 3D browser world</a> · 姊妹篇：<a href="/zh-hant/blog/2026/12-antigravity-choosing-agent-pattern/">Google Antigravity 代理協作模式選擇指南</a></p>
