---
title: "Antigravity CLI（agy）完全教學：從斜線指令、SubAgent 協作到自訂技能與規則"
description: "一篇從零上手到高階實戰的 Antigravity CLI（agy）完整圖文教學：內建互動式斜線指令模擬終端機與客製化優先權檢視器，深入拆解安裝、執行模式、SubAgent 反應式喚醒、AGENTS.md、Skills、Hooks 與 MCP。"
pubDate: 2026-11-29T11:34:56+01:00
category: "AI"
tags: ["Antigravity", "CLI", "AI Agent", "SubAgent", "開發工具", "自動化"]
keywords: ["Antigravity CLI", "agy CLI", "Agentic AI", "SubAgent 架構", "Model Context Protocol", "AGENTS.md", "Context Engineering", "Agent 系統架構", "AI 工程師", "AI 編程代理"]
featured: false
author: "Alex.Hsiao"
readTime: "12 分鐘"
cardImage: "./cover.webp"
cardImageAlt: "Google Antigravity CLI 官方發表主視覺橫幅：深色軌道粒子背景搭配彩色像素風 Antigravity A 標誌與 Google Antigravity CLI 官方字標"
---

# Antigravity CLI（agy）完全教學：從斜線指令、SubAgent 協作到自訂技能與規則

許多人第一次在終端機敲下 `agy` 時，會以為它只是另一個「把聊天視窗搬進 Terminal」的問答工具。真正用上兩週後你才會發現：**Antigravity CLI（`agy`）不是聊天機器人，而是一套駐留在你工作目錄裡的自主工程代理執行框架（Agentic Harness）**。

它能直接讀寫檔案、在作業系統沙箱裡跑測試、用斜線指令切換規劃與審查工作流、把繁重任務拆給背景並行運作的 **SubAgent**（且透過反應式喚醒完全不需要輪詢），更能讀懂專案裡的版本控管檔案——`AGENTS.md`、Rules、Skills、Hooks 與 MCP 伺服器——把團隊口頭約定變成每次啟動都自動遵守的工程紀律。

<p class="mfig-source-note"><span class="mfig-source-label">官方原文文件</span> <a href="https://antigravity.google/blog/introducing-google-antigravity-cli">Antigravity CLI 官方公告</a> · <a href="https://antigravity.google/docs/getting-started">Antigravity 快速入門</a> · <a href="https://antigravity.google/docs/cli/reference">CLI 指令與設定完整參考</a> · <a href="https://antigravity.google/docs/cli/modes">CLI 執行模式</a> · <a href="https://antigravity.google/docs/cli/best-practices">CLI 最佳實務</a> · <a href="https://antigravity.google/docs/subagents">Subagents 文件</a> · <a href="https://antigravity.google/docs/skills">Skills</a> &amp; <a href="https://antigravity.google/docs/rules">Rules 規範</a></p>

開始逐章拆解之前，先直接動手玩玩下面這個 **互動式 `agy` 終端機模擬器**。你可以點選上方任一斜線指令按鈕，也可以直接在底部輸入框打 `/plan`、`/learn`、`/compact`、`/diff`、`/rewind` 或 `agy --help` 按下 Enter，看看 `agy` 在底層實際觸發了什麼工具與上下文變化。

<section class="agy-lab" data-agy-terminal data-lang="zh-hant" aria-labelledby="agy-lab1-title">
  <div class="agy-lab-head">
    <div>
      <span class="agy-lab-kicker">LIVE INTERACTIVE LAB // 01 · 斜線指令模擬終端機</span>
      <h3 class="agy-lab-title" id="agy-lab1-title">親手試跑 agy 核心斜線指令</h3>
      <p class="agy-lab-sub">點擊指令晶片，或在底部輸入指令（例如 <code>/plan</code>、<code>/learn</code>、<code>/diff</code>、<code>agy --help</code>）按 Enter 檢視底層行為。</p>
    </div>
    <span class="agy-lab-badge">INTERACTIVE · HTML/CSS/JS</span>
  </div>
  <div class="agy-term-wrap">
    <div class="agy-term-bar">
      <span class="agy-term-dots" aria-hidden="true"><span class="agy-term-dot"></span><span class="agy-term-dot"></span><span class="agy-term-dot agy-term-dot--gold"></span></span>
      <span class="agy-term-session">agy — ~/workspace/dev-artisan-journal</span>
      <span class="agy-term-mode">AUTO · SANDBOX</span>
    </div>
    <div class="agy-chip-bar" role="group" aria-label="快速體驗斜線指令">
      <button type="button" class="agy-chip" data-agy-cmd="/plan" aria-pressed="true">/plan</button>
      <button type="button" class="agy-chip" data-agy-cmd="/grill-me" aria-pressed="false">/grill-me</button>
      <button type="button" class="agy-chip" data-agy-cmd="/learn" aria-pressed="false">/learn</button>
      <button type="button" class="agy-chip" data-agy-cmd="/compact" aria-pressed="false">/compact</button>
      <button type="button" class="agy-chip" data-agy-cmd="/goal" aria-pressed="false">/goal</button>
      <button type="button" class="agy-chip" data-agy-cmd="/schedule" aria-pressed="false">/schedule</button>
      <button type="button" class="agy-chip" data-agy-cmd="/teamwork" aria-pressed="false">/teamwork</button>
      <button type="button" class="agy-chip" data-agy-cmd="/boost" aria-pressed="false">/boost</button>
      <button type="button" class="agy-chip" data-agy-cmd="/browser" aria-pressed="false">/browser</button>
      <button type="button" class="agy-chip" data-agy-cmd="agy --help" aria-pressed="false">agy --help</button>
    </div>
    <div class="agy-term-screen" data-agy-screen role="log" aria-live="polite" aria-label="終端機模擬輸出"></div>
    <form class="agy-term-form" data-agy-form>
      <span class="agy-term-prompt" aria-hidden="true">&gt;</span>
      <input type="text" class="agy-term-input" data-agy-input value="/plan" placeholder="輸入 /plan、/learn、/compact、/diff、/rewind、/fork 或 agy --help" aria-label="輸入 agy 模擬指令" />
      <button type="submit" class="agy-term-run">執行 ENTER</button>
    </form>
  </div>
  <div class="agy-inspect-grid">
    <div class="agy-inspect-cell">
      <span class="agy-inspect-label">觸發工具 / 機制</span>
      <p class="agy-inspect-val" data-agy-out="tools">—</p>
    </div>
    <div class="agy-inspect-cell">
      <span class="agy-inspect-label">上下文視窗影響</span>
      <p class="agy-inspect-val" data-agy-out="context">—</p>
    </div>
    <div class="agy-inspect-cell">
      <span class="agy-inspect-label">最佳使用時機</span>
      <p class="agy-inspect-val" data-agy-out="when">—</p>
    </div>
  </div>
  <div class="agy-lab-foot">
    <span>LAB 01 · 真實 CLI 行為參照 antigravity.google/docs/cli/reference</span>
    <span>輸入 clear 可清空畫面 · 支援鍵盤操作</span>
  </div>
</section>

---

## 步驟 1：安裝、啟動與核心操作（CLI 參數與快捷鍵）

安裝 `agy` 只需要一行官方安裝腳本，完全不綁定特定語言執行環境：

```bash
# macOS / Linux（預設安裝至 ~/.local/bin/agy）
curl -fsSL https://antigravity.google/cli/install.sh | bash

# 驗證版本
agy --version
```

Windows 使用者可在 PowerShell 執行 `irm https://antigravity.google/cli/install.ps1 | iex`（或在 CMD 下載 `install.cmd`）。安裝完成後，切進任何專案資料夾直接輸入 `agy` 即可啟動互動式 TUI：

- **驗證登入**：本機環境會先檢查系統安全金鑰圈（macOS Keychain、Linux Secret Service、Windows Credential Manager），若尚未登入會自動開啟瀏覽器完成 Google OAuth 或企業 SSO；在遠端 SSH 主機上則會自動偵測並印出授權網址供本機瀏覽器完成登入。
- **設定檔位置**：所有偏好設定儲存在 `~/.gemini/antigravity-cli/settings.json`（並與 Antigravity 桌面版共享認證與核心設定）。
- **安全退出**：按兩次 `Ctrl+C`、空輸入框按 `Ctrl+D`，或直接輸入 `/exit`（`/quit`）。

### 最常用的 CLI 啟動參數

除了純互動模式，你還可以透過啟動參數把 `agy` 接進日常腳本、Git Hooks 或 CI 管線：

| 啟動參數 | 用途說明 | 常見實戰範例 |
| :--- | :--- | :--- |
| `--mode <mode>` | 指定本次啟動的執行模式：`plan`、`accept-edits`、`auto` | `agy --mode plan`（先研究規劃再動手） |
| `-p, --prompt <text>` | **Headless 非互動單次模式**，跑完直接印出結果並結束 | `agy -p "審查 git diff 並草擬 commit 訊息"` |
| `--output-format` | 搭配 `-p` 輸出 `text`、`json` 或 `stream-json` | `agy -p "..." --output-format json` |
| `-c, --continue` | 直接接續上一次對話，不必重講背景 | `agy -c` |
| `--add-dir <path>` | 把專案外的參考目錄加入本次工作區（可重複指定） | `agy --add-dir ../shared-docs` |
| `--sandbox` | 強制啟用作業系統層級的終端沙箱隔離執行命令 | `agy --mode auto --sandbox` |

### 每天必背的 8 組快捷鍵與 `@` 提示技巧

把這幾個快捷鍵練成肌肉記憶，操作流暢度會直接翻倍：

| 快捷鍵 / 語法 | 效果 | 為什麼好用 |
| :--- | :--- | :--- |
| `Shift + Tab` | 循環切換執行模式（`default` → `accept-edits` → `auto` → `plan`） | 想先看計畫切 `plan`，確認安全後秒切 `auto` |
| `@路徑` / `@subagent` | 在輸入框精準指定檔案、目錄，或直接發訊給特定 SubAgent | 省去代理大海撈針，token 更省、定位更準 |
| `Ctrl + V` | 直接把剪貼簿裡的截圖或錄影貼進輸入框 | 修前端破版時截圖一貼，代理馬上看得見 |
| `Esc` | 立即中斷正在跑偏的輸出或關閉浮層面板 | 看到搜尋方向不對立刻煞車，不必乾等 |
| `Ctrl + R` | 開啟 Artifact 審核面板（檢視實作計畫或報告） | 確認細節後按 `y` 放行，或 `Shift + A` 全部核准 |
| `Ctrl + O` | 展開／收合詳細工具呼叫與推理軌跡 | 想確認背後跑了什麼命令時一鍵展開 |
| `Alt + J` / `Ctrl + K` | `Alt+J` 跳至等待確認的 SubAgent；`Ctrl+K` 就地快速核准 | 同時開多個 SubAgent 時完全不打斷主視窗節奏 |
| `Shift + Enter` | 在輸入框換行而不送出（或 `Ctrl + G` 開啟 `$EDITOR` 撰寫長 Prompt） | 貼多段需求規格不怕手滑提早送出 |

> **安全配置建議**：在 `~/.gemini/antigravity-cli/settings.json` 中開啟 `"enableTerminalSandbox": true` 並設定 `"toolPermission": "proceed-in-sandbox"`（或在支援平台使用 `"agentMode": "auto"`），就能讓沙箱內的可逆測試命令全自動跑完，而會動到外部或不可逆操作的指令依然停下來請你把關。

<figure class="agy-avif-fig">
  <img src="/images/antigravity-cli/official-cli-plan-mode.avif" alt="Google Antigravity CLI 官方截圖：展示 Plan 模式產出 implementation_plan.md 實作計畫 Artifact 並停下來等候審核，提供 y/n 核准拒絕、Shift+A 全部核准、p 預覽與 Ctrl+G 編輯器開啟等快捷操作" width="896" height="599" loading="lazy" />
  <figcaption><strong>官方 CLI 實機截圖 — Plan 模式與 Artifact 審核（AVIF，23.9 KB）：</strong>在 <code>plan</code> 模式下，<code>agy</code> 會先撰寫 <code>implementation_plan.md</code> 並暫停等待確認，支援 <code>y/n</code>、<code>Shift+A</code>、<code>p</code> 與 <code>Ctrl+G</code> 等鍵盤審核操作。來源：<a href="https://antigravity.google/docs/cli/modes">Google Antigravity CLI Modes 官方文件</a>。</figcaption>
</figure>

---

## 步驟 2：斜線指令全圖鑑（什麼時候該打哪一個？）

在 `agy` 輸入框打下 `/` 就會彈出即時自動補全選單。指令共有三十多條，但日常真正拉開生產力差距的核心斜線指令其實就這 **9 條主力**外加 **3 條安全逃生閥**：

| 斜線指令 | 分類 | 一句話看懂它在做什麼 | 什麼時候該打這一個？ |
| :--- | :--- | :--- | :--- |
| `/plan [task]` | 規劃 | 先探索程式碼庫、釐清需求，再產出可審核的實作計畫 Artifact | 跨多檔修改、重構核心模組，或動手前想先確認藍圖時 |
| `/grill-me [task]` | 規劃 | 一次問一題互動訪談，每題附上建議答案，先幫你把模糊規格問清楚 | 腦中只有大方向、不想讓代理靠猜硬寫時 |
| `/learn [rule]` | 記憶 | 把本輪對話的修正或設定技巧提煉成可審核的 `AGENTS.md` / `SKILL.md` 提案 | 剛糾正完代理的習慣，希望未來永遠記住不再重犯時 |
| `/compact [next]` | 上下文 | 把前面冗長歷史濃縮成精煉檢查點，釋放上下文並可接著執行下一句 | 剛完成探索、跑完一個階段，或 `/context` 顯示視窗變滿時 |
| `/goal <objective>` | 自主長程 | 進入自主驗證閉環，持續修改與重跑測試直到目標驗證完成 | 有明確「可驗證完成標準」（例如 `bun test` 全綠）不想每步手動催時 |
| `/schedule <when>` | 排程 | 建立一次性計時器或 Cron 排程，到點自動喚醒代理（別再用 shell `sleep`） | 定時檢查 CI 部署、隔 10 分鐘巡檢遠端工作或定時巡查時 |
| `/teamwork <task>` | 多代理 | 啟動多角色協作團隊分工推進大型長程專案（付費方案） | 橫跨後端、前端、測試與文件的大型里程碑 |
| `/boost <task>` | 深度推理 | 啟動隨選多代理深度推理迴圈（付費方案） | 卡在深層架構取捨、併發競態 Bug 或棘手效能瓶頸時 |
| `/browser <task>` | 瀏覽器實測 | 透過 Chrome DevTools MCP 委派 `browser` SubAgent 操作 Chrome 驗證 UI | 檢查版面破版、抓 Console/Network 錯誤、截圖確認多視口 |

除此之外，還有三條 **會話救援指令** 非常推薦立刻收進口袋：

- **`/diff`**：打開互動式 Diff 檢視器，按檔案與回合檢查改動。
- **`/rewind`（別名 `/undo`）**：改歪或把建置弄壞時，直接把對話回捲到前一個健康回合，不必整個重開。
- **`/fork`（別名 `/branch`）**：把目前穩定進度複製出平行實驗分支，測試高風險方案；失敗就用 `/resume` 一鍵切回原主線。

---

## 步驟 3：SubAgent 分工與反應式喚醒（Reactive Wakeup）

剛開始用 AI 寫程式的人，最容易踩的坑就是把**研究、改程式碼、跑建置、查文件、寫測試**全塞在同一個對話視窗裡。很快你就會發現模型開始忘記開頭定下的規則、回覆變慢、判斷力下滑——這就是上下文汙染。

`agy` 的解法是把主對話當成 **協調者（Coordinator）**，把獨立且耗費大量 token 的工作委派給背景 **SubAgent**。每個 SubAgent 啟動時都擁有**完全乾淨的獨立上下文視窗**，執行完畢只把精煉結論送回主會話。

### 為什麼「反應式喚醒（Reactive Wakeup）」這麼關鍵？

傳統自動化腳本常寫 `while true; do sleep 5; check_status; done` 來輪詢背景任務——這不只浪費 token，還會把主對話塞滿無意義的「還沒好嗎？」紀錄。

在 Antigravity 裡，主代理與 SubAgent、背景命令、排程計時器之間透過**事件驅動的訊息系統**相連：主代理派發完任務後，不需要輪詢，直接繼續處理別的工作或結束當前回合即可；**只要任一 SubAgent 回傳訊息、背景任務結束或排程觸發，系統會自動喚醒主代理並把完整結果直接送入上下文**。

### 三種工作區隔離模式（Workspace Isolation）

指派平行 SubAgent 時，一定要先規劃好**檔案所有權（絕對不要讓兩個 SubAgent 同時編輯同一個檔案）**，並選擇正確的隔離模式：

1. **`inherit`（繼承目前工作區）**：與主代理共用同一個目錄。最適合唯讀探索（例如內建 `research` SubAgent）、驗證檢查，或已嚴格劃分「互不重疊檔案」的快速協作。
2. **`share`（共享儲存庫的獨立工作複本）**：類似 `git worktree`，共享底層 `.git` 物件不浪費磁碟空間，卻給每位作者獨立的工作樹，適合多人同時改碼與各自編譯測試。
3. **`branch`（完全隔離克隆分支）**：為高風險實驗或獨立重構建立隔離環境，失敗直接銷毀、成功再合併。

> **何時升級到 `run_workflow`（動態工作流）？** 當任務不是「一兩位 SubAgent」，而是**要對 20 個檔案逐一審查、或跑「研究 → 實作 → 測試 → 匯總」的多階段管線**時，直接執行 `/run-workflow`（底層呼叫 `run_workflow` 工具），讓代理撰寫一小段 Python 編排腳本，用 `parallel`、`pipeline` 與 `agent` 原語做大規模扇出與彙整。

<figure class="agy-avif-fig">
  <img src="/images/antigravity-cli/official-cli-workflow-tree.avif" alt="Google Antigravity CLI 官方截圖：在終端機執行 /run-workflow 對 src/bookstore 四個 Python 模組平行扇出 research SubAgents，即時顯示 Discover 與 Review 階段樹狀進度與 3/4 agents running 狀態列" width="1200" height="678" loading="lazy" />
  <figcaption><strong>官方 CLI 實機截圖 — <code>/run-workflow</code> 平行扇出 SubAgents（AVIF，45.6 KB）：</strong>實際終端機同時派發 4 位 <code>research</code> SubAgent 平行審查 <code>src/bookstore</code>，並於即時階段樹與底部狀態列呈現進度（<code>3/4 agents running</code>）。來源：<a href="https://antigravity.google/docs/dynamic-workflows">Google Antigravity Dynamic Workflows 官方文件</a>。</figcaption>
</figure>

<figure class="mfig-fig mfig-fig-arch">
  <figcaption>
    <span class="card-tag">FIG 01 // SUBAGENT ORCHESTRATION &amp; REACTIVE WAKEUP</span>
    <p class="mfig-fig-title">協調者、三種工作區隔離與反應式喚醒架構</p>
    <p class="mfig-fig-sub">主會話只保留決策與彙總，將重度讀寫派發給互不重疊的平行 SubAgent；任務完成後由事件匯流排自動喚醒，完全零輪詢。</p>
  </figcaption>
  <div class="mfig-scroll">
    <svg class="mfig-svg" viewBox="0 0 760 320" role="img" aria-label="Antigravity CLI SubAgent 協作與反應式喚醒架構圖">
      <rect x="6" y="6" width="748" height="308" fill="#F5F4F0" stroke="#DEDDD6" stroke-width="0.9"/>
      <text x="218" y="24" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="9.5" font-weight="700" fill="#65645E">invoke_subagent (NO POLLING)</text>
      <text x="504" y="24" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="9.5" font-weight="700" fill="#65645E">send_message</text>
      <rect x="22" y="64" width="166" height="192" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1"/>
      <rect x="22" y="64" width="166" height="30" fill="#1C1C1A"/>
      <text x="105" y="83" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="10.5" font-weight="700" fill="#D6B25E">COORDINATOR</text>
      <text x="105" y="118" text-anchor="middle" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="12" font-weight="700" fill="#1C1C1A">主代理 (agy TUI)</text>
      <text x="105" y="140" text-anchor="middle" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="10.5" fill="#4A4944">維持乾淨上下文視窗</text>
      <line x1="36" y1="156" x2="174" y2="156" stroke="#DEDDD6" stroke-width="0.8"/>
      <text x="36" y="176" font-family="DejaVu Sans Mono, monospace" font-size="9.5" fill="#4A4944">• /plan 拆解與分工</text>
      <text x="36" y="196" font-family="DejaVu Sans Mono, monospace" font-size="9.5" fill="#4A4944">• 劃分不重疊檔案</text>
      <text x="36" y="216" font-family="DejaVu Sans Mono, monospace" font-size="9.5" fill="#4A4944">• Alt+J / Ctrl+K</text>
      <text x="36" y="238" font-family="DejaVu Sans Mono, monospace" font-size="9.5" font-weight="700" fill="#1C1C1A">派發後即休眠等待</text>
      <path d="M 188 160 L 216 160 M 216 74 L 216 246 M 216 74 L 244 74 M 216 160 L 244 160 M 216 246 L 244 246" fill="none" stroke="#1C1C1A" stroke-width="1"/>
      <polygon points="248,74 241,70 241,78" fill="#1C1C1A"/>
      <polygon points="248,160 241,156 241,164" fill="#1C1C1A"/>
      <polygon points="248,246 241,242 241,250" fill="#1C1C1A"/>
      <rect x="250" y="38" width="222" height="72" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="264" y="58" font-family="DejaVu Sans Mono, monospace" font-size="10.5" font-weight="700" fill="#1C1C1A">SubAgent A · research</text>
      <rect x="404" y="45" width="58" height="18" fill="#E8E7E1" stroke="#65645E" stroke-width="0.7"/>
      <text x="433" y="57" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="700" fill="#1C1C1A">inherit</text>
      <text x="264" y="79" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="10.5" fill="#4A4944">唯讀掃描程式碼庫與文件</text>
      <text x="264" y="97" font-family="DejaVu Sans Mono, monospace" font-size="9.5" fill="#65645E">Clean context · Read-only</text>
      <rect x="250" y="124" width="222" height="72" fill="#F0EFEB" stroke="#9A7420" stroke-width="1"/>
      <text x="264" y="144" font-family="DejaVu Sans Mono, monospace" font-size="10.5" font-weight="700" fill="#1C1C1A">SubAgent B · worker</text>
      <rect x="404" y="131" width="58" height="18" fill="#EDE4CC" stroke="#9A7420" stroke-width="0.7"/>
      <text x="433" y="143" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="700" fill="#1C1C1A">share</text>
      <text x="264" y="165" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="10.5" fill="#4A4944">獨立工作複本（類似 worktree）</text>
      <text x="264" y="183" font-family="DejaVu Sans Mono, monospace" font-size="9.5" fill="#65645E">Parallel edits · Shared .git</text>
      <rect x="250" y="210" width="222" height="72" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="264" y="230" font-family="DejaVu Sans Mono, monospace" font-size="10.5" font-weight="700" fill="#1C1C1A">SubAgent C · sandbox</text>
      <rect x="404" y="217" width="58" height="18" fill="#E8E7E1" stroke="#65645E" stroke-width="0.7"/>
      <text x="433" y="229" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="700" fill="#1C1C1A">branch</text>
      <text x="264" y="251" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="10.5" fill="#4A4944">完全隔離分支，高風險實測</text>
      <text x="264" y="269" font-family="DejaVu Sans Mono, monospace" font-size="9.5" fill="#65645E">Isolated clone · Safe merge</text>
      <path d="M 472 74 L 502 74 M 472 160 L 502 160 M 472 246 L 502 246 M 502 74 L 502 246 M 502 94 L 534 94" fill="none" stroke="#1C1C1A" stroke-width="1" stroke-dasharray="3 2"/>
      <polygon points="538,94 531,90 531,98" fill="#1C1C1A"/>
      <rect x="540" y="48" width="198" height="92" fill="#EDE4CC" stroke="#9A7420" stroke-width="1"/>
      <text x="639" y="70" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="10" font-weight="700" fill="#1C1C1A">REACTIVE WAKEUP</text>
      <text x="639" y="92" text-anchor="middle" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="11.5" font-weight="700" fill="#1C1C1A">事件驅動自動喚醒</text>
      <text x="639" y="112" text-anchor="middle" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="10" fill="#4A4944">訊息抵達或任務完成即自動恢復</text>
      <text x="639" y="129" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="9" fill="#4A4944">Zero polling · Zero sleep loop</text>
      <line x1="639" y1="140" x2="639" y2="168" stroke="#1C1C1A" stroke-width="1"/>
      <polygon points="639,172 635,165 643,165" fill="#1C1C1A"/>
      <rect x="540" y="174" width="198" height="100" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1"/>
      <rect x="540" y="174" width="198" height="26" fill="#1C1C1A"/>
      <text x="639" y="191" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="10" font-weight="700" fill="#F0EFEB">VERIFY &amp; SHIP</text>
      <text x="554" y="218" font-family="DejaVu Sans Mono, monospace" font-size="9.5" fill="#1C1C1A">1. /diff 逐檔審查改動</text>
      <text x="554" y="237" font-family="DejaVu Sans Mono, monospace" font-size="9.5" fill="#1C1C1A">2. bun run build / test</text>
      <text x="554" y="256" font-family="DejaVu Sans Mono, monospace" font-size="9.5" fill="#1C1C1A">3. /browser 視覺驗收後推送</text>
    </svg>
  </div>
  <div class="mfig-fig-src">SOURCE · ANTIGRAVITY OFFICIAL SUBAGENTS &amp; WORKSPACE MODES ARCHITECTURE</div>
</figure>

---

## 步驟 4：客製化系統（`AGENTS.md`、Rules、Skills、Hooks、MCP）

想把通用 AI 改造成「懂你們團隊規範的資深工程師」，關鍵不在於每次都貼一千字長 Prompt，而是用好 Antigravity 的 **五種客製化積木**：

| 客製化類型 | 設定路徑 | 生效範圍 | 最適合用來做什麼 |
| :--- | :--- | :--- | :--- |
| **Rules（規則）** | `AGENTS.md`、`GEMINI.md`、`.agents/rules/*.md` | 階層式（由目前目錄往上走到 `.git` 根目錄） | 強制套件管理器、編碼風格、禁令與驗證門檻 |
| **Skills（技能）** | `.agents/skills/<name>/SKILL.md` | **漸進揭露（Progressive Disclosure）** | 封裝多步驟 SOP、發版手冊、附帶 `scripts/` 與 `references/` |
| **Plugins（外掛）** | `plugins/<name>/plugin.json` | 打包套件 | 把一整組相關 Skills、Rules、SubAgents 與 MCP 打包分享 |
| **Hooks（生命週期掛鉤）** | `hooks.json` | 生命週期事件（例如工具執行前後） | 自動跑 formatter、阻擋危險指令或寫入稽核紀錄 |
| **MCP Servers** | `mcp_config.json` | 外部工具整合 | 連接資料庫、瀏覽器 Chrome DevTools、內部 API 與監控系統 |

### 載入優先權與上下文預算（別讓規則撐爆視窗）

當專案與本機同時存在多份設定時，Antigravity 會依**從高到低 5 個層級**載入；同名衝突時由**高優先層覆寫低優先層**，且同一檔案會依解析後的實體路徑自動**去重（Deduplication）**：

1. **Workspace Project（最高）**：從目前工作目錄（CWD）一路往上遍歷到倉庫根目錄的 `AGENTS.md`、`GEMINI.md` 與 `.agents/`（也相容 `.agent/`、`_agents/`、`_agent/`）。
2. **Declared Configurations**：工作區內 `skills.json` 或 `plugins.json` 顯式註冊的項目。
3. **Global Discovery**：本機全域目錄 `~/.gemini/config/`（套用到這台機器上的所有專案）。
4. **Built-in Customizations**：內建隨附技能（例如 `antigravity-guide`、`agy-customizations`），依名稱掛載，其規則**不扣減**規則預算。
5. **Global Declared Configurations（最低）**：全域 JSON 設定檔顯式列出的項目。

同時系統內建兩道精準的上下文防呆機制：
- **漸進揭露（Progressive Disclosure）**：Skills 預設**不會**整份塞進上下文，只注入 `name` 與 `description`；唯有模型或使用者決定啟用時才讀取完整 `SKILL.md`。
- **規則預算保護**：單一規則檔上限 **24 KB（24,000 bytes）**，所有常駐與全域規則共用 **20,000 tokens** 的專屬預算；超額的規則會優雅降級成檔案路徑指標，讓代理需要時再讀，絕不擠壓主對話空間。

<figure class="agy-avif-fig">
  <img src="/images/antigravity-cli/official-cli-agents-panel.avif" alt="Google Antigravity CLI 官方 /agents 面板截圖：清楚並列專案工作區 .agents/agents/{agent_name}/agent.md 與本機全域 ~/.gemini/config/agents/{agent_name}/agent.md 路徑及可用代理清單" width="896" height="599" loading="lazy" />
  <figcaption><strong>官方 CLI 實機截圖 — <code>/agents</code> 工作區與全域路徑檢視（AVIF，14.0 KB）：</strong>在互動式 <code>/agents</code> 面板中可一眼對照 Workspace（<code>.agents/</code>）與 Global（<code>~/.gemini/config/</code>）設定路徑並即時管理活躍 SubAgent。來源：<a href="https://antigravity.google/docs/cli/commands/agents">Google Antigravity CLI <code>/agents</code> 官方參考</a>。</figcaption>
</figure>

動手操作下面第二個互動實驗室：勾選或關閉不同客製化層，即時觀察優先權排序、衝突勝出層、解析路徑與規則預算條如何動態變化！

<section class="agy-lab" data-agy-precedence data-lang="zh-hant" aria-labelledby="agy-lab2-title">
  <div class="agy-lab-head">
    <div>
      <span class="agy-lab-kicker">LIVE INTERACTIVE LAB // 02 · 客製化優先權互動檢視器</span>
      <h3 class="agy-lab-title" id="agy-lab2-title">即時模擬載入順序、衝突覆寫與規則預算</h3>
      <p class="agy-lab-sub">開關左側 6 個客製化來源，右側立即重算有效優先堆疊、解析檔案路徑與 20,000-token 規則預算佔比。</p>
    </div>
    <span class="agy-lab-badge">PRECEDENCE ENGINE · LIVE</span>
  </div>
  <div class="agy-prec-grid">
    <div class="agy-prec-controls">
      <div class="agy-prec-actions">
        <button type="button" class="agy-btn" data-agy-preset="full">全部啟用（團隊完整版）</button>
        <button type="button" class="agy-btn" data-agy-preset="solo">極簡個人配置</button>
      </div>
      <div class="agy-toggle-list">
        <label class="agy-toggle-row is-active"><input type="checkbox" data-agy-layer="agentsMd" checked /><span class="agy-toggle-text"><span class="agy-toggle-name">Workspace AGENTS.md / GEMINI.md</span><span class="agy-toggle-path">./AGENTS.md → 向上遍歷至 .git 根目錄</span></span></label>
        <label class="agy-toggle-row is-active"><input type="checkbox" data-agy-layer="workspaceRules" checked /><span class="agy-toggle-text"><span class="agy-toggle-name">Workspace Rules</span><span class="agy-toggle-path">.agents/rules/*.md · .agents/rules.json</span></span></label>
        <label class="agy-toggle-row is-active"><input type="checkbox" data-agy-layer="projectSkills" checked /><span class="agy-toggle-text"><span class="agy-toggle-name">Project Skills（漸進揭露）</span><span class="agy-toggle-path">.agents/skills/&lt;name&gt;/SKILL.md · skills.json</span></span></label>
        <label class="agy-toggle-row is-active"><input type="checkbox" data-agy-layer="globalConfig" checked /><span class="agy-toggle-text"><span class="agy-toggle-name">User Global Config</span><span class="agy-toggle-path">~/.gemini/config/ · settings.json</span></span></label>
        <label class="agy-toggle-row is-active"><input type="checkbox" data-agy-layer="builtinSkills" checked /><span class="agy-toggle-text"><span class="agy-toggle-name">Built-in Skills &amp; Plugins</span><span class="agy-toggle-path">builtin:antigravity-guide · agy-customizations</span></span></label>
        <label class="agy-toggle-row is-active"><input type="checkbox" data-agy-layer="mcpServers" checked /><span class="agy-toggle-text"><span class="agy-toggle-name">MCP Servers</span><span class="agy-toggle-path">.agents/mcp_config.json（外部工具提供者）</span></span></label>
      </div>
    </div>
    <div class="agy-prec-preview">
      <div class="agy-stack-box">
        <div class="agy-stack-head">
          <span>有效優先權堆疊（高 → 低）</span>
          <span data-agy-winner>最高優先（衝突時勝出）</span>
        </div>
        <div class="agy-stack-items" data-agy-stack></div>
      </div>
      <div>
        <div class="agy-budget-row">
          <span data-agy-budget-text>規則上下文預算估算</span>
        </div>
        <div class="agy-budget-track"><div class="agy-budget-fill" data-agy-budget-fill></div></div>
      </div>
      <pre class="agy-resolved-pre" data-agy-paths></pre>
    </div>
  </div>
  <div class="agy-lab-foot">
    <span>LAB 02 · 依據官方 agy-customizations 載入優先權與去重規則</span>
    <span>單檔上限 24 KB · 規則預算 20,000 tokens · 內建規則免計預算</span>
  </div>
</section>

<figure class="mfig-fig mfig-fig-arch">
  <figcaption>
    <span class="card-tag">FIG 02 // CUSTOMIZATION PRECEDENCE &amp; PROGRESSIVE DISCLOSURE</span>
    <p class="mfig-fig-title">客製化 5 層優先權與漸進揭露預算架構</p>
    <p class="mfig-fig-sub">專案目錄規則優先於全域與內建設定；Skills 預設只載入描述以節省視窗，所有規則依實體路徑去重。</p>
  </figcaption>
  <div class="mfig-scroll">
    <svg class="mfig-svg" viewBox="0 0 760 300" role="img" aria-label="Antigravity 客製化系統 5 層優先權與漸進揭露架構圖">
      <rect x="6" y="6" width="748" height="288" fill="#F5F4F0" stroke="#DEDDD6" stroke-width="0.9"/>
      <rect x="22" y="22" width="430" height="256" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="36" y="42" font-family="DejaVu Sans Mono, monospace" font-size="10" font-weight="700" letter-spacing="0.8" fill="#1C1C1A">LOADING PRIORITY (HIGHEST #1 → LOWEST #5)</text>
      <rect x="36" y="54" width="402" height="36" fill="#EDE4CC" stroke="#9A7420" stroke-width="1"/>
      <text x="48" y="76" font-family="DejaVu Sans Mono, monospace" font-size="10.5" font-weight="700" fill="#1C1C1A">#1  Workspace Project</text>
      <text x="426" y="76" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="9.5" fill="#4A4944">AGENTS.md · .agents/ (CWD → root)</text>
      <rect x="36" y="98" width="402" height="36" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="48" y="120" font-family="DejaVu Sans Mono, monospace" font-size="10.5" font-weight="700" fill="#1C1C1A">#2  Declared Configs</text>
      <text x="426" y="120" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="9.5" fill="#4A4944">skills.json · plugins.json</text>
      <rect x="36" y="142" width="402" height="36" fill="#F5F4F0" stroke="#4A4944" stroke-width="0.9"/>
      <text x="48" y="164" font-family="DejaVu Sans Mono, monospace" font-size="10.5" font-weight="700" fill="#1C1C1A">#3  Global Discovery</text>
      <text x="426" y="164" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="9.5" fill="#4A4944">~/.gemini/config/ (machine-local)</text>
      <rect x="36" y="186" width="402" height="36" fill="#E8E7E1" stroke="#65645E" stroke-width="0.8"/>
      <text x="48" y="208" font-family="DejaVu Sans Mono, monospace" font-size="10.5" font-weight="700" fill="#1C1C1A">#4  Built-in Mounted</text>
      <text x="426" y="208" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="9.5" fill="#4A4944">Bundled skills · budget-exempt</text>
      <rect x="36" y="230" width="402" height="36" fill="#E8E7E1" stroke="#8F8E88" stroke-width="0.8"/>
      <text x="48" y="252" font-family="DejaVu Sans Mono, monospace" font-size="10.5" font-weight="700" fill="#4A4944">#5  Global Declared</text>
      <text x="426" y="252" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="9.5" fill="#65645E">Global JSON manifest entries</text>
      <line x1="452" y1="150" x2="480" y2="150" stroke="#1C1C1A" stroke-width="1.1"/>
      <polygon points="484,150 477,146 477,154" fill="#1C1C1A"/>
      <rect x="486" y="22" width="252" height="256" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="500" y="42" font-family="DejaVu Sans Mono, monospace" font-size="10" font-weight="700" letter-spacing="0.8" fill="#1C1C1A">CONTEXT &amp; DISCLOSURE</text>
      <rect x="500" y="56" width="224" height="64" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="512" y="76" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="11.5" font-weight="700" fill="#1C1C1A">常駐規則（Always-On）</text>
      <text x="512" y="95" font-family="DejaVu Sans Mono, monospace" font-size="9.5" fill="#4A4944">單檔上限 24 KB · 總預算 20k</text>
      <text x="512" y="111" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="9.5" fill="#65645E">超額自動降級為按需讀取指標</text>
      <rect x="500" y="130" width="224" height="64" fill="#EDE4CC" stroke="#9A7420" stroke-width="0.9"/>
      <text x="512" y="150" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="11.5" font-weight="700" fill="#1C1C1A">技能漸進揭露（Skills）</text>
      <text x="512" y="169" font-family="DejaVu Sans Mono, monospace" font-size="9.5" fill="#1C1C1A">預設只載入 name + description</text>
      <text x="512" y="185" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="9.5" fill="#4A4944">觸發時才讀 SKILL.md 與 references/</text>
      <rect x="500" y="204" width="224" height="62" fill="#181816" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="512" y="224" font-family="DejaVu Sans Mono, monospace" font-size="10" font-weight="700" fill="#D6B25E">DEDUP + HOOKS + MCP</text>
      <text x="512" y="242" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="10" fill="#F0EFEB">同路徑規則絕不重複注入</text>
      <text x="512" y="258" font-family="DejaVu Sans Mono, monospace" font-size="9" fill="#C9C7BD">hooks.json · mcp_config.json</text>
    </svg>
  </div>
  <div class="mfig-fig-src">SOURCE · ANTIGRAVITY CUSTOMIZATION SYSTEM SPECIFICATION</div>
</figure>

### 5 分鐘直接複製上線的最小模板

**1. 專案根目錄 `AGENTS.md`（無需 frontmatter，永遠生效）：**

```markdown
## Package Manager & Verification
- Always use Bun (`bun install`, `bun run build`, `bun test`). Never use npm or yarn.
- Run `bun run build` and verify zero errors before finishing any code edit.

## Localization & Assets
- Keep `index.md`, `index.zh-hant.md`, and `index.zh-hans.md` in sync in the same commit.
- Compress new inline raster assets to lightweight AVIF or WebP before committing.
```

**2. 專案技能 `.agents/skills/release-check/SKILL.md`（按需觸發的 SOP）：**

```markdown
---
name: release-check
description: >-
  Run pre-release checks before merging or deploying. Use when the user asks
  to verify a build, check broken links, or prepare a release commit.
---

# Release Check Runbook

1. Run `bun run build` and confirm exit code 0.
2. Verify modified external URLs return HTTP 200.
3. Inspect `git status` to ensure no scratch files are staged.
```

---

## 步驟 5：把真實專案打造成「自動運作的系統」（實戰範例與檢核表）

紙上談兵不如直接看一個每天在真實運作的專案——**就是你現在正在閱讀的這座 Astro 部落格本身**：

1. **規則定錨（`AGENTS.md`）**：明確規定全站只用 `Bun`、每篇文章必須同步三語（繁中／簡中／英文）、圖片必須壓縮成輕量格式，且所有外部來源必須附上經驗證 HTTP 200 的原始連結。
2. **知識封裝（`.agents/skills/`）**：把站點目錄結構、圖片壓縮腳本放進 `dev-guide/SKILL.md`，把單色編輯視覺規範放進 `alex-trinity-block-style/SKILL.md`；平時不佔上下文，寫文章或畫圖表時自動載入。
3. **平行分工（SubAgents）**：更新多篇文章或重構靜態資產時，主代理拆出互不重疊檔案的 SubAgents 並行生成內容、壓縮 AVIF／WebP、並用 `read_file` 實眼檢視每張圖表是否重疊，完成後靠反應式喚醒回到主代理統一執行 `bun run build`。
4. **複利迭代（`/learn` + `/compact` + `/schedule`）**：只要踩過一次坑（例如 Markdown 原始 HTML 區塊不能留空行），立刻用 `/learn` 寫進專案規範；里程碑告一段落就 `/compact` 清場；推送後若想定期巡檢部署狀態就用 `/schedule`。

<figure class="agy-avif-fig">
  <img src="/images/antigravity-cli/agy-workflow-blueprint.avif" alt="Antigravity CLI 端到端實戰藍圖（AVIF）：從 01 規則啟動、02 對齊計畫、03 平行扇出、04 實證驗收，到 05 /learn 回寫形成複利迴圈" width="1200" height="500" loading="lazy" />
  <figcaption><strong>端到端實戰藍圖（原生 AVIF，僅 23.2 KB）：</strong>把 <code>AGENTS.md</code>、<code>/plan</code>、平行 SubAgent、<code>/diff</code>／<code>/browser</code> 驗收與 <code>/learn</code> 串成閉環，每一次修正都會讓專案變得更聰明。</figcaption>
</figure>

### 上線前 6 點檢核表

把這張清單貼在團隊新人手冊裡，任何人 10 分鐘就能把 `agy` 調校到專業水準：

- [ ] **建立專案 `AGENTS.md`**：寫清楚套件管理器、測試／建置命令與不可踩的紅線。
- [ ] **開啟終端沙箱**：在 `~/.gemini/antigravity-cli/settings.json` 啟用 `enableTerminalSandbox: true`。
- [ ] **先規劃再改檔**：遇到跨檔需求先跑 `/grill-me` 或 `/plan`，按 `Ctrl+R` 審完再執行。
- [ ] **善用 SubAgent 隔離**：重度探索交給 `research`，多檔並行改動明確切分檔案所有權或使用 `share`／`branch`。
- [ ] **固定驗證閉環**：改完程式碼一定跑 `/diff` + 本地測試／建置，有 UI 改動就跑 `/browser` 截圖確認。
- [ ] **收尾做複利**：把這次學到的教訓用 `/learn` 沉澱成規則或 Skill，長對話告一段落就跑 `/compact`。

### 延伸閱讀與官方資源

- [Antigravity 官方首頁](https://antigravity.google/) 與 [完整文件入口（含 `/llms.txt` 索引）](https://antigravity.google/docs)
- [Antigravity CLI 指令、快捷鍵與 `settings.json` 完整參考](https://antigravity.google/docs/cli/reference)
- [Antigravity CLI 最佳實務指南](https://antigravity.google/docs/cli/best-practices)
- [Subagents 自訂與權限設定文件](https://antigravity.google/docs/subagents) 與 [Dynamic Workflows 動態編排](https://antigravity.google/docs/dynamic-workflows)
- [客製化系統：Skills](https://antigravity.google/docs/skills) · [Rules](https://antigravity.google/docs/rules) · [Hooks](https://antigravity.google/docs/hooks) · [Plugins](https://antigravity.google/docs/plugins) · [MCP](https://antigravity.google/docs/mcp) · [Terminal Sandbox](https://antigravity.google/docs/sandbox)

<p class="mfig-source-note"><span class="mfig-source-label">參考與原始出處</span> 本文所有指令、快捷鍵、設定鍵值、客製化優先權與官方實機畫面均核對自 Google Antigravity 官方發布與文件：<a href="https://antigravity.google/blog/introducing-google-antigravity-cli">Introducing Google Antigravity CLI</a>、<a href="https://antigravity.google/docs/getting-started">Getting Started</a>、<a href="https://antigravity.google/docs/cli/reference">CLI Reference</a>、<a href="https://antigravity.google/docs/cli/modes">CLI Modes</a>、<a href="https://antigravity.google/docs/cli/commands/agents">CLI <code>/agents</code></a>、<a href="https://antigravity.google/docs/cli/best-practices">CLI Best Practices</a>、<a href="https://antigravity.google/docs/dynamic-workflows">Dynamic Workflows</a>、<a href="https://antigravity.google/docs/subagents">Subagents</a>、<a href="https://antigravity.google/docs/skills">Skills</a>、<a href="https://antigravity.google/docs/rules">Rules</a> 與 <a href="https://antigravity.google/llms.txt">antigravity.google/llms.txt</a>。</p>

<script src="/js/antigravity-cli-demo.js" defer></script>
