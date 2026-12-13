---
title: "Hermes Agent v1.0.0 — The Olympus Release 深度解析：常駐式架構、自動管理 Prompt 快取與統一雲端節點"
description: "全面解析 Nous Research 發布的 Hermes Agent v1.0.0（奧林帕斯版）：自 v0.23.0 以來累積逾 22,110 次提交、全新重構的 Desktop 與 Webapp、Hermes Cloud 自動探索、反向控制本機電腦、自動管理 Prompt 快取（節省約 15% API 成本）、崩潰自動恢復子代理、統一 MCP 控制台與 Delta 增量打包。"
pubDate: 2026-12-13T06:19:47+01:00
category: "AI Agents"
tags: ["Hermes Agent", "Nous Research", "AI Agents", "Prompt Caching", "MCP", "Subagents", "桌面應用", "開源專案"]
keywords: ["Hermes Agent v1.0.0", "Hermes Agent Olympus Release 奧林帕斯版", "Nous Research Hermes Agent", "Hermes Desktop Webapp 介面重構", "Hermes Cloud 雲端機器自動探索", "prompt_caching cache_ttl auto", "Hermes 子代理 auto_resume", "Hermes Gateway 常駐守護進程", "Model Context Protocol MCP 統一管理", "Hermes Market 外掛目錄", "Hermes 反向控制本機電腦", "MSIX AppImage Delta 增量更新", "Gemini 4 Neon GPT-6.2 Claude Mythos 5.2", "無人值守 Agent 安全護欄", "跨機群組聊天 Gateway", "2026 開源自主 AI Agent"]
featured: false
author: "Alex.Hsiao"
readTime: "閱讀時間約 12 分鐘"
cardImage: ./cover.webp
cardImageAlt: "Hermes Agent v1.0.0 The Olympus Release 專題封面，呈現常駐式 AI Agent 平台、統一雲端節點與自動 Prompt 快取架構"
---

# Hermes Agent v1.0.0 — The Olympus Release 深度解析：常駐式架構、自動管理 Prompt 快取與統一雲端節點

於 **2026 年 12 月 8 日**正式發布的 **Hermes Agent v1.0.0（代號「The Olympus Release」奧林帕斯版）**，標誌著 Nous Research 旗下開源 Agent 平台從實驗性的終端機助手，正式跨入**可 24 小時常駐運作的 AI 作業層**。如果說 `v0.22.0` 帶你踏入門檻、`v0.23.0` 築起了眾人圍聚的壁爐，那麼 `v1.0.0` 就是這趟攀登的頂峰：一個你可以放心掛機在筆電、SSH 伺服器與 Hermes Cloud 雲端機器上的系統，不必再手動照看重啟、斷線的 MCP 連線或過期的 Prompt 快取。這次大版本的工程量極為驚人——自 `v0.23.0` 以來，儲存庫累積了 **約 22,110 次 commits**、**約 5,345 個已合併 PR**（約半數為外掛目錄擴充）、**約 18,380 個變更檔案**、**約 1,562,000 行新增**與 **442,000 行刪除**、**關閉約 3,340 個 issues**，並匯聚了**超過 2,300 位開發者**的貢獻（同時整合並完整記錄 `v0.23.1` 至 `v0.23.6` 的修補內容）。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/NousResearch/hermes-agent/releases/tag/v1.0.0" target="_blank" rel="noopener noreferrer">Hermes Agent v1.0.0 — The Olympus Release</a> · <a href="https://github.com/NousResearch/hermes-agent" target="_blank" rel="noopener noreferrer">NousResearch/hermes-agent</a> · <a href="https://hermesagent.com" target="_blank" rel="noopener noreferrer">hermesagent.com</a></p>

| 工程指標（自 v0.23.0 起） | v1.0.0 規模 | 工程意義 |
| :--- | :--- | :--- |
| **Commits 提交數** | ~22,110 | 橫跨核心執行時期、UI 與 Gateway 的高密度迭代 |
| **Merged PRs 合併數** | ~5,345 | 約 50% 核心工程改進，約 50% 外掛生態系擴充 |
| **Files Changed 變更檔案** | ~18,380 | 新增約 1,562,000 行 / 刪除約 442,000 行 |
| **Issues Closed 關閉議題** | ~3,340 | 涵蓋 CLI、Desktop、Telegram 與 MCP 的全面穩定性提升 |
| **Contributors 貢獻者** | ~2,300+ | Nous 核心團隊與全球開源社群共同打造 |
| **Plugin Catalog 外掛目錄** | 1,051 → 2,918 筆 | 規模接近翻三倍；Verified 認證廠商由 9 家增至 20 家 |

---

## 1. 白話入門：讀懂 v1.0.0 的六個核心概念

在深入更新細節前，我們先用最直覺的白話解釋 v1.0.0 最關鍵的六個技術名詞，讓非底層系統開發者也能輕鬆掌握全貌：

- **Gateway 常駐守護進程（Gateway Daemon）：** 把它想像成在背景默默運作的「機房」。就算你把 Hermes Desktop 視窗關掉或關閉瀏覽器，Gateway 仍會在開機登入時自動啟動，讓你的 Telegram/Discord 機器人、定時排程（Routines）、手機推播與跨機群組聊天持續在線。
- **Prompt 快取與 `cache_ttl: auto`：** 模型供應商對「已經快取（Cache）起來的長對話前綴」收費極低，但快取有保存期限（通常為 5 分鐘或 1 小時）。開啟 `prompt_caching.cache_ttl: auto` 後，Hermes 就像智慧恆溫器：只有當「發送便宜的保活訊號（Keep-alive）」比「重新傳送整段 Prompt」更省錢時才維持快取，並在快取即將過期前自動壓縮（Compact）閒置對話，實測可節省 **約 15% 的 API 成本**。
- **子代理自動續接（Subagent `auto_resume`）：** 當主 Agent 指派背景小幫手（Subagent）在獨立的 Git Worktree 中寫程式或查資料時，過去一旦遇到重啟、當機或用量上限就會前功盡棄。設定 `delegation.auto_resume: true` 後，Hermes 會在原本的資料夾與對話脈絡中原地接續執行，無需從頭再來。
- **MCP（Model Context Protocol）：** 讓 AI Agent 連接外部工具與資料的通用插座標準（如 Gmail、Google Calendar、Microsoft Entra、monday.com 或本機開發工具）。v1.0.0 將原本分散的設定統一到單一管理畫面中。
- **MSIX 與 AppImage Delta 增量更新：** 過去更新桌面版動輒要重新下載整包 300+ MB 的安裝檔；v1.0.0 改採 Delta 增量下載（只抓有變動的二進位區塊，未來更新快約 **50 倍**），且瀏覽器核心 Chromium 改為首次使用才按需下載，直接幫安裝包瘦身約 200 MiB。
- **無人值守安全護欄（Unattended Guardrails）：** 當 Agent 由定時排程、Webhook 或看板喚醒、在沒有人類盯場的情況下自動執行時，v1.0.0 會強制封鎖任何合併 PR、發布 Release 或推送到 `main`/`master` 分支的指令——無論該指令被包裝或改寫成什麼形式。

| 核心概念 | 解決的痛點 | v1.0.0 預設行為 |
| :--- | :--- | :--- |
| **Gateway Daemon** | 關掉桌面應用後機器人與排程就斷線 | 登入自動啟動；支援免重啟熱插拔通訊頻道 |
| **Prompt Cache (`auto`)** | 閒置後快取過期導致重傳整段歷史的高額費用 | 省下約 15% API 費用；狀態列即時顯示倒數計時 |
| **Subagent `auto_resume`** | 當機、重啟或觸及限額時子任務進度歸零 | 原地接續執行（`delegate_task(action="continue")`） |
| **統一 MCP 控制台** | 設定分散且故障伺服器不斷無限重啟 | 單一 `/mcp` 畫面；指數退避重試；即時開關工具 |
| **Delta 增量打包** | 遠端更新耗時逾 1 小時且安裝檔肥大 | MSIX / AppImage 增量更新；Chromium 按需下載 |
| **無人值守安全護欄** | 背景排程或自動任務誤將未驗證程式碼推上主線 | 封鎖 `main` 推送、合併與發布；`/yolo` 僅限私聊管理員 |

---

## 2. 全新重構 Desktop 與 Webapp，統一本機、SSH 與 Hermes Cloud

v1.0.0 最直觀的視覺躍進，是預設啟用的**全新 Hermes Desktop 與 Webapp 介面**。兩者現在採用一致的極簡工作區架構：左側為單一導覽列——**Chats、Agents、Connections、Capabilities、Library、Routines、Settings**——搭配依**機器（Machine）、代理（Agent）與專案（Project）**分組的側邊欄。

<figure class="mfig">
  <img src="/images/hermes-agent-v1-olympus/fig01-hermes-desktop-app.avif" alt="全新重構的 Hermes Desktop 桌面應用介面，展示左側導覽列、依機器分組的側邊欄、Agent 概覽頁與分割檢視" loading="lazy" />
  <figcaption>圖 1 — 全新設計的 Hermes Desktop 工作區，具備統一左側導覽列、機器／代理／專案分組側邊欄、子代理即時狀態指示與任意頁面分割檢視（Split View）。來源：<a href="https://github.com/NousResearch/hermes-agent/releases/tag/v1.0.0" target="_blank" rel="noopener noreferrer">Hermes Agent v1.0.0 Release</a>。</figcaption>
</figure>

每個 Agent 都擁有專屬控制中心（包含 **Overview 概覽、History 歷史與 Settings 設定**），並配有一顆在 Desktop、Bot Mode 與 Gateway 之間同步的 **256 種 Agent 動態光球（Orbs）**。使用者在任何頁面按右鍵即可選擇 **Open in split** 開啟分割畫面，並可自由切換 **Simple** 或 **Engineer** 版面；若習慣舊版配置，只要到 `Settings → Appearance` 就能一鍵切回經典版面，所有對話與設定完全保留。

<figure class="mfig">
  <img src="/images/hermes-agent-v1-olympus/fig02-hermes-webapp.avif" alt="Hermes Webapp 網頁介面，顯示統一的 Machines 自動探索列表、已儲存 SSH 連線與分頁聊天管理" loading="lazy" />
  <figcaption>圖 2 — Hermes Webapp 與 Desktop 共用同一套導覽與 Saved Connections 清單，支援將遠端中繼機器上的對話彈出成獨立瀏覽器分頁，無縫管理 SSH 與雲端代理。來源：<a href="https://hermesagent.com" target="_blank" rel="noopener noreferrer">hermesagent.com</a>。</figcaption>
</figure>

### 統一納管本機、遠端 SSH 與 Hermes Cloud（`Machines`）

過去跨多台電腦管理 Agent 常得手動複製貼上網址與 Token，如今在 v1.0.0 中徹底簡化：

- **Hermes Cloud 自動探索：** 只要登入 Nous 帳號，帳號下所有的 **Hermes Cloud** 機器都會自動出現在 Desktop 與 Webapp 的 **Machines** 頁面中並完成連線設定。處於休眠狀態的雲端機器不會被背景輪詢喚醒，直到你真正點開它為止。
- **SSH 共用遠端 Gateway：** Desktop 透過 SSH 連線至遠端主機時，現在會直接附掛（Attach）到該主機已啟動的 Gateway，不再重複開啟第二個進程（若需停用可加 `--no-ssh-gateway-attach`）。
- **單檔備份與兩步驟搬遷：** 在 `Settings → Backup & Transfer` 中，你可以將整個 Agent（包含設定檔、記憶、Skills、排程與對話紀錄）匯出為單一備份檔，或透過兩次點擊直接搬遷至 Hermes Cloud 代理（支援 **Undo 復原**）；在無圖形介面的伺服器上，執行 `hermes cloud transfer` 也能透過 SSH 完成同等搬遷。

### 反向控制「Your Computer」（預設關閉、按需授權）

當你的 Agent 運行在遠端（Hermes Cloud 機器、SSH 主機或遠端 URL）時，只要你本機的 Hermes Desktop 開著，現在可以讓遠端 Agent 反向在本機執行終端機指令、讀寫檔案甚至操作螢幕——例如直接對雲端 Agent 說 *「幫我檢查 Downloads 資料夾」* 或 *「在我的筆電上跑這段測試」*。基於資安考量，此功能**預設關閉**，需至 `Settings → Machines → Your computer` 手動開啟，並可選擇 **Ask every time**（在對話中跳出 *Allow once / Allow for this chat / Deny* 授權卡）或 **Always allow**。所有危險指令審批機制依然生效，且系統會自動剝離執行環境中的 API 金鑰。

---

## 3. 常駐式 Gateway、跨機群組聊天與排程收件匣（Inbox）

在全新介面的底層，Hermes v1.0.0 已進化為真正意義上的系統常駐守護進程。

<figure class="mfig">
  <img src="/images/hermes-agent-v1-olympus/fig03-architecture-zh-hant.svg" alt="Hermes Agent v1.0.0 常駐式 Gateway 與跨機架構圖" loading="lazy" />
  <figcaption>圖 3 — Hermes v1.0.0 系統架構：Always-On Gateway 守護進程串聯 Desktop/Webapp、跨機 Bot 群組聊天、熱插拔通訊介面、Routine Inbox 以及本機或遠端執行環境。</figcaption>
</figure>

### Always-On Gateway 與禮貌重啟（Polite Restarts）

- **開機登入自動常駐：** 全新安裝預設開啟「登入時在背景執行 Hermes」（可於安裝精靈或 `Settings → System → Startup` 關閉），確保通訊機器人、排程與手機連線在系統重開機後依然不中斷。
- **通訊頻道熱插拔：** 新增 Bot Token、在 Desktop 切換開關或安裝通訊平台外掛後，該頻道會在數秒內獨立連線啟動，**無需重啟整個 Gateway**。
- **禮貌重啟（Graceful Drain）：** 過去要求重啟時會拒絕新訊息長達 30 分鐘並強制中斷執行中的任務；現在 Gateway 會持續回應進行中的對話，等所有工作告一段落後才自動重啟（Desktop 與 Webapp 也會列出正在等待完成的對話清單）。若確實需要立即強制重啟，可使用 `hermes update --force`。
- **進程隔離與清理：** 在 Linux 上，前景終端指令會在獨立的 `systemd` scope 中執行，避免高記憶體編譯任務拖垮整個 Gateway；暫存資料夾每小時自動清理，無頭伺服器（Headless Gateway）也會在 Nous Portal 登入憑證過期前主動向主頻道發出預警。

### 跨機群組聊天與 Routine Inbox

所有 **Group Chats** 現在皆直接運行於 Gateway 上——即使關掉 Desktop，多機器人協作依然持續，甚至能將**其他電腦 Gateway 上的 Bot 或具名設定檔**拉進同一個聊天室。你可以在對話進行中途隨時增減成員而不遺失歷史紀錄、檢視每個 Bot 呼叫了哪些工具與耗時，並透過 **「Waiting on teammates」** 狀態卡追蹤排隊中、執行中或等待人工確認的隊友。

此外，從 Desktop 或 Webapp 建立的排程任務（Routines），執行結果不再直接洗版原本的對話串，而是統一投遞至側邊欄全新的 **Inbox（收件匣）**，並附帶未讀徽章與通知；只要回覆任何一則 Inbox 結果，就能將它展開為具備完整 Desktop 工具集的常規對話。

---

## 4. 自動管理 Prompt 快取、精簡上下文與崩潰可恢復子代理

v1.0.0 在 Token 成本控制與長任務穩定度上也進行了徹底翻新。

<figure class="mfig">
  <img src="/images/hermes-agent-v1-olympus/fig04-cache-lifecycle-zh-hant.svg" alt="Hermes Agent v1.0.0 自動管理 Prompt 快取生命週期圖" loading="lazy" />
  <figcaption>圖 4 — 自動管理 Prompt 快取生命週期（<code>prompt_caching.cache_ttl: auto</code>）：Hermes 統一追蹤供應商快取 TTL，僅在具成本效益時發送保活訊號，並在快取過期前自動壓縮閒置對話。</figcaption>
</figure>

### 自動管理 Prompt 快取（`cache_ttl: auto`）

單一計時核心現在會精確記錄每次請求向供應商申請快取的內容與實際保留的期限。預設開啟 `prompt_caching.cache_ttl: auto`（人工互動對話採用 **1 小時 TTL**，子代理、Cron 與單次執行任務採用 **5 分鐘 TTL**）：

1. **精打細算的保活 vs. 閒置壓縮：** 只要「發送低成本保活（Keep-alive）」比「快取過期後重傳整段 Prompt」更划算（包含長回覆串流生成期間），Hermes 就會自動維持快取溫度；一旦保活不再划算，系統會在快取到期前先行壓縮閒置對話，整體帶來 **約 15% 的 API 成本節省**。
2. **即時倒數可視化：** Desktop 狀態列（例如顯示 `Cache live · 4m`）以及 CLI 的 `/usage`、`/context` 指令都會顯示即時快取倒數，讓你知道何時離開電腦會觸發快取失效。
3. **兄弟子代理共享快取與輸出封存：** 同一父代理派生的多個子代理，現在可在 OpenAI 模型上互相讀取對方的快取前綴（過去完全無法共享），在 Claude 上更可共享幾乎整個 Prompt。此外，本機終端後端在壓縮時被裁掉的舊工具輸出會以 byte-for-byte 完整封存於磁碟，並留下 `read_file` 指標供代理隨時回頭查閱。

### 精簡工具負載與 20 ms 型別檢查

透過三輪工具 Schema 精簡，並將 `manage_connections` 與語音合成（TTS）改為透過 **Tool Search** 按需載入，**每次請求平均減少約 2,600 個 Prompt Tokens**。程式碼編輯後的型別檢查改由 `ty`（Python）與 `tsrs`（TypeScript）負責，暖機回應時間僅約 **20 ms**（並保留 `pyright`/`tsserver` 作為備援）；同時，模型若拼錯工具名稱將直接被拒絕，不再誤觸發其他工具。

### 崩潰可恢復的子代理（Crash-Resilient Subagents）

在 v1.0.0 中，子代理不再因為 Gateway 重啟、進程崩潰或觸及用量上限而前功盡棄：

- **`delegation.auto_resume: true` 與 `delegate_task(action="continue")`：** 中斷的子代理可在原本的對話與 Git Worktree 中接續執行；開啟 `auto_resume` 後，Gateway 會自動喚醒恢復任務，直到產生真正結果才回報給父代理。
- **取消 250 步預設上限與多分支總覽：** 子代理預設不再受限於 250 步上限（若需恢復限制可設定 `delegation.max_iterations`）。當多個小幫手在各自的 Git Worktree 平行作業時，輸入框上方會顯示 **「N branches」** 清單，標註每個分支的負責人與即時 PR 狀態。

---

## 5. 統一 `/mcp` 控制台、單一問題免費入門與外掛生態系翻三倍

### 統一 `/mcp` 與自癒式連線

無論在對話中輸入 `/mcp`、終端機執行 `hermes mcp`，或打開 Desktop 的 **Connections** 頁面，現在都能在單一三層檢視中管理所有 MCP 伺服器（包含外掛內建的 MCP 伺服器），支援**免重連即時切換單一工具開關**、重新連線與登入／登出。

底層穩定性同樣大幅強化：伺服器重啟時會自動重連並讓進行中的呼叫排隊等待；持續無法啟動的故障伺服器會以**指數退避（從 5 分鐘拉長至每小時一次）**取代無限頻繁重啟；OAuth 登入現已完整支援 **Google（Gmail 與 Calendar）**、**Microsoft Entra 多租戶**與 **monday.com**。標記為 `trust: untrusted` 的伺服器，即使工具宣稱僅為唯讀，仍須經過使用者授權確認。

### 單一問題 `hermes setup` 與近三千筆外掛生態

初次設定指令 `hermes setup` 從過去繁瑣的五個畫面簡化為**單一問題**：*你想用什麼驅動 Hermes？* 選擇內建的**免費模型**即可立即開始對話，**無需註冊帳號、無需 API Key**，也不會在未經同意下安裝任何背景服務。

外掛平台正式定名為 **Hermes Market**，目錄規模從 **1,051 筆暴增近三倍至 2,918 筆**，廠商認證的 **Verified** 等級也從 **9 家擴增至 20 家**（新增 Adaption、Apify、Fish Audio、NVIDIA Compass / NVFLARE / Switchyard、Obsidian、OpenShell、Stream、Together、Tripo3D 等）。終端新增 `hermes plugins config <name>` 互動編輯器，官方 **Hermes Mobile** 連接器也改為預設安裝（未配對手機前保持靜默）；同時，飛書／Lark、微信、QQ Bot（官方外掛）以及釘釘、企業微信、元寶（Hermes Labs 外掛）共六大通訊平台已從核心拆出為外掛，讓核心執行環境更輕量。

### 開箱即用的前沿模型陣容

v1.0.0 模型選單預設收錄最新前沿模型：**Gemini 4 Neon、Hydrogen 與 Carbon**（支援 Nous Portal、OpenRouter、Vertex）、**GPT-6.2 Astra 與 Sol**（含 Pro 版，Codex 訂閱用戶另提供 `-900k` 長上下文選項）、**Claude Mythos 5.2**（支援 `/fast` 模式與 **1M 上下文**）、**Claude Fable 5.2**、**MiniMax-M4 / M3.1-Flash**、**Amazon Ergo 1.0** 與本機目錄的 **Qwen4 35B-A3B**。

---

## 6. 打包機制大改版、資安強化與升級檢查表

### 未來更新快約 50 倍（建議既有使用者重新安裝一次）

v1.0.0 全面翻新了桌面端與終端安裝架構：
- **Delta 增量與背景預載：** Linux **AppImage** 支援應用程式內增量下載；Windows **MSIX**（`.msixbundle`）會在 Hermes 運行期間於背景預先佈署更新，將重啟停機時間壓縮至 **約 20 秒**，並讓遠端 Windows 升級時間從 **超過 1 小時大幅縮短至約 5 分鐘**（未來更新速度提升約 **50 倍**）。
- **安裝檔瘦身約 200 MiB：** 桌面安裝包不再預載 Chromium，改為首次執行瀏覽器任務時按需下載。
- **給既有使用者的升級提醒：** 由於全新的增量更新引擎內建於 v1.0.0 的封裝架構中，**建議既有使用者先完整重新安裝一次 v1.0.0**，後續就能享受快約 50 倍的極速增量更新。

### 資安強化與日常體驗重點整理

| 領域 | v1.0.0 關鍵變更 | 實際影響 |
| :--- | :--- | :--- |
| **無人值守安全護欄** | 自動觸發的回合（Cron、Kanban、Webhook）禁止推送 `main`/`master`、合併或發布 | 防止無人盯場的 Bot 誤推程式碼；`/yolo` 僅限管理員於私聊開啟 |
| **內建瀏覽器與 OTP** | 支援 Hermes Vault、Bitwarden、1Password 自動填入與「使用真實瀏覽器設定檔」 | Slack/Discord 任務中遇到 2FA 驗證碼時提供專屬私密表單，模型完全看不到驗證碼 |
| **對話回溯（`Esc Esc`）** | 連按兩次 `Esc` 直接在原對話脈絡中瀏覽提示詞（`←/→` 切換、`Enter` 編輯重送、`f` 分岔） | 取代舊版清單彈窗；在實際重送前不會刪除任何歷史內容 |
| **終端速度與機密隔離** | 機密變數改存於記憶體，不再寫入磁碟 Shell 快照 | 本機一般指令執行速度翻倍（約 30 ms → 約 15 ms）且消除磁碟洩漏風險 |
| **Webhook 驗證升級** | 拒絕僅含 Body 的舊版 `X-Webhook-Signature`（回傳 `401`） | 通用 Webhook 發送端須改用 `X-Webhook-Signature-V2` + `X-Webhook-Timestamp` |
| **斜線指令整併** | `/reload mcp`、`/reload skills`、`/verbose`、`/resume`、`/loop` | 取代舊的 `/reload-mcp`、`/reload-skills` 與 `/heartbeat`（輸入舊指令會提示新寫法） |

無論你是在本機運作單一編程助手，還是透過 SSH 與 Hermes Cloud 編排跨機多代理團隊，**Hermes Agent v1.0.0** 都為「讓 AI Agent 24 小時穩定常駐」補齊了最後一塊工程拼圖。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/NousResearch/hermes-agent/releases/tag/v1.0.0" target="_blank" rel="noopener noreferrer">Hermes Agent v1.0.0 — The Olympus Release (GitHub Release)</a> · <a href="https://github.com/NousResearch/hermes-agent" target="_blank" rel="noopener noreferrer">NousResearch/hermes-agent 儲存庫</a> · <a href="https://hermesagent.com" target="_blank" rel="noopener noreferrer">Hermes Agent 官方網站</a></p>
