---
title: "Google Stitch Loop 解析：合併 PR 後仍全天候運作的產品代理"
description: "深入拆解 Google Labs 實驗性產品代理 Stitch Loop：常青迴圈、180+ 產品遙測整合、Gemini 4 Carbon 與 CodeMender 資安修復，以及它與開源 stitch-loop Skill 的明確差異。"
pubDate: 2026-12-26T13:10:00+01:00
category: "AI Agents"
tags: ["Google Stitch", "Google Labs", "AI Agents", "Product Engineering", "MCP", "CodeMender", "Gemini 4 Carbon", "GitHub PRs", "Accessibility", "Developer Tools"]
keywords: ["Google Stitch Loop 教學", "stitch.google.com/loop 繁體中文", "全天候產品代理", "常青迴圈 Evergreen Loop", "Google Labs Stitch", "產品遙測 AI 代理", "Gemini 4 Carbon 資安", "CodeMender DeepMind", "Stitch CLI MCP", "雲端沙盒 Pull Request", "人機協作 PR 審查", "Storybook 覆蓋率指標", "Loop 4 Loop 工作區", "Google Antigravity 整合", "stitch-loop 開源 Skill", "google-labs-code stitch-skills", "Google AI Ultra 候補名單", "Slack @stitch 每日摘要", "無障礙延遲資安迴圈"]
author: "Alex.Hsiao"
featured: false
readTime: "9 min read"
cardImage: "./cover.webp"
cardImageAlt: "Google Labs 官方 Stitch Loop 主視覺：多層幾何節點、Stitch 點陣 H 標記與 Security、Latency、Accessibility 三大迴圈標籤"
---

# Google Stitch Loop 解析：合併 PR 後仍全天候運作的產品代理

多數 AI 寫碼工具的工作，在 **PR**（Pull Request，拉取請求——GitHub 上將分支程式碼合併回主線前的審查單元）合併那一刻就劃下句點。**2026 年 11 月 18 日**，Google Labs 正式發表實驗性專案 **Stitch Loop**——這是一款 24/7 全天候運作的長期產品代理（always-on product agent），它不再等待開發者一次次的單輪對話指令，而是直接連接 GitHub 程式碼庫與即時的**產品遙測**（Product Telemetry，包含系統日誌、使用者行為分析、錯誤追蹤與意見回饋），持續找出影響關鍵指標的機會、提出含視覺選項的方案、在隔離的**雲端沙盒**（Cloud Sandbox，與正式環境及本機隔離的臨時容器執行環境）中實作程式碼並提交附截圖／影片的 GitHub PR，合併後再繼續監控指標變化。

過去 **Google Stitch** 協助團隊在產品上線前快速把點子轉化為介面原型；如今 Stitch Loop 進一步把這套流程延伸到「上線後的持續演進」。目前官方已開放全球**候補名單**（Waitlist，符合資格的 **Google AI Ultra** 訂閱戶享有優先候補權）。

<p class="mfig-source-note"><span class="mfig-source-label">原文來源</span> <a href="https://stitch.google.com/loop/" target="_blank" rel="noopener noreferrer">Stitch Loop — Find what moves the needle. Loop until it does.</a> · <a href="https://blog.google/innovation-and-ai/models-and-research/google-labs/stitch-loop/" target="_blank" rel="noopener noreferrer">Introducing Stitch Loop: A new way to build and evolve products</a> — 由 Google Labs 產品管理總監 Justin Toupin 於 2026 年 11 月 18 日發表（11 月 20 日更新）。</p>

<figure class="mfig">
  <img src="/images/google-stitch-loop/official-stitch-loop-banner.avif" alt="Google Labs Stitch Loop 官方實驗橫幅：灰薄荷紫漸層背景、雙圓點膠囊標誌、Stitch Loop 字標、Experiment 標籤與點陣 H 圖騰" width="1200" height="630" loading="lazy" />
  <figcaption>圖 1 — Google Labs 官方 Stitch Loop 實驗識別橫幅。來源：<a href="https://stitch.google.com/loop/" target="_blank" rel="noopener noreferrer">stitch.google.com/loop</a>。</figcaption>
</figure>

---

## 1. 先釐清兩個同名的「Stitch Loop」專案，切勿混淆

在深入架構之前，必須先區分 Google Labs 目前旗下**兩個完全不同**但都叫「Stitch Loop」的專案：一個是**雲端託管的 24/7 產品代理**，另一個則是**開源的前端多頁建置迴圈 Skill**。

<div class="mfig-lead">
  <div class="mfig-lead-head">
    <p class="mfig-lead-kicker">生態系釐清 · 三種運作模式比較</p>
    <h3 class="mfig-lead-title">傳統寫碼代理 vs. <code>stitch-loop</code> Skill vs. 託管版 Stitch Loop</h3>
    <p class="mfig-lead-sub">三者負責的生命週期完全不同：從單次提示詞、多頁介面接力建置，一路延伸至上線後的全天候指標迴圈。</p>
  </div>
  <div class="mfig-lead-grid">
    <div class="mfig-card">
      <div class="mfig-tag">01 · 單輪觸發</div>
      <h4>傳統寫碼代理</h4>
      <p>由開發者主動下達提示詞觸發。完成修補並開出 PR、合併後即徹底結束，對上線後的日誌與使用者指標沒有持續記憶。</p>
      <div class="mfig-meta">範圍：單一任務／對話</div>
    </div>
    <div class="mfig-arrow">→</div>
    <div class="mfig-card">
      <div class="mfig-tag">02 · 開源 SKILL</div>
      <h4><code>stitch-loop</code> Agent Skill</h4>
      <p>收錄於 <code>google-labs-code/stitch-skills</code>，透過接力檔 <code>.stitch/next-prompt.md</code>、<code>DESIGN.md</code>、<code>SITE.md</code> 與 Stitch MCP（Model Context Protocol）工具反覆建置多頁網站。</p>
      <div class="mfig-meta">範圍：上線前 UI 建置</div>
    </div>
    <div class="mfig-arrow">→</div>
    <div class="mfig-card">
      <div class="mfig-tag">03 · 雲端 24/7 代理</div>
      <h4>Stitch Loop（Google Labs）</h4>
      <p>連接 GitHub 與 180+ 遙測來源的常駐雲端代理。執行常青迴圈、在沙盒內產出附截圖／影片的 PR，並於合併後持續追蹤指標成效。</p>
      <div class="mfig-meta">範圍：上線後持續演進</div>
    </div>
  </div>
</div>

如果你要找的是可安裝進本機寫碼代理的開源 Skill，請直接查看官方倉庫 [`google-labs-code/stitch-skills`](https://github.com/google-labs-code/stitch-skills) 以及 [`stitch-loop/SKILL.md`](https://github.com/google-labs-code/stitch-skills/blob/main/plugins/stitch-utilities/skills/stitch-loop/SKILL.md)（搭配定義設計規範的 [`design-md/SKILL.md`](https://github.com/google-labs-code/stitch-skills/blob/main/plugins/stitch-utilities/skills/design-md/SKILL.md)）。本文以下重點均聚焦於 2026 年 11 月 18 日發表的 **`stitch.google.com/loop/` 雲端託管產品代理**。

---

## 2. 四階段常青迴圈與人機協作審查關卡

Stitch Loop 的核心單位是**常青迴圈**（Evergreen Loop）——這是一種以可量化目標為導向、永遠不會「永久關閉」的優化循環。即使目標指標已經達標，它仍會繼續守在線上面對可能的**回歸**（Regression，指新版本上線後效能、穩定度、資安或體驗指標出現退步）。

<figure class="mfig">
  <img src="/images/google-stitch-loop/fig01-four-stage-loop.zh-hant.svg" alt="Google Stitch Loop 四階段循環圖：Suggestions 建議、Solutions 方案、於隔離雲端沙盒執行的 Build 建置，以及監控即時遙測的 Reflect 反思，並設有必須由人類核准的 PR 審查關卡" width="600" height="780" loading="lazy" />
  <figcaption>圖 2 — Stitch Loop 四階段循環（<code>Suggestions</code> → <code>Solutions</code> → <code>Build</code> → <code>Reflect</code>）與強制性人機協作 PR 核准關卡。依 Google Labs 官方發表資料繪製。</figcaption>
</figure>

每一輪迭代都會走過四個明確階段：

1. **Suggestions（建議）** — 結合 GitHub 程式碼與即時產品遙測數據，整理出排好優先順序、且附有具體證據的改進機會。
2. **Solutions（方案）** — 每項建議都會附上**一個或多個候選方案**，說明各自的取捨與範圍，並在涉及介面修改時提供視覺設計選項。
3. **Build（建置）** — 由人類選定方向後，Stitch Loop 會在隔離的**雲端沙盒**內撰寫程式碼並建立 **GitHub PR**；視變更內容附上**截圖與操作影片**，讓審查者不必先切分支跑本機就能看懂實際效果。
4. **Reflect（反思）** — PR 合併上線後持續監控即時產品數據，從正向與負向結果中學習，進而修正下一輪的建議品質並提前察覺指標回歸。

最重要的是，Stitch Loop 嚴格遵守 **HITL**（Human-in-the-Loop，人機協作治理模式：AI 負責產出方案、程式碼與驗證素材，人類保留最終合併決定權）。官方明確聲明：「最終決定權永遠在你手上，沒有經過你審查 PR，什麼都不會合併。」

---

## 3. 上下文匯入管道、三大預設常青迴圈與生態整合

要讓常駐型產品代理真正提出有價值的改進，關鍵在於它能看見多少真實脈絡。Stitch Loop 將**上下文匯入**、**常青迴圈**與**團隊／代理協作輸出**拆成清晰的三層。

<figure class="mfig">
  <img src="/images/google-stitch-loop/fig02-evergreen-loops-and-inputs.zh-hant.svg" alt="Stitch Loop 架構圖：左側三大輸入管道（180+ 內建整合、自訂 MCP 伺服器、本機 Stitch CLI 上傳），中央三大預設常青迴圈（結合 Gemini 4 Carbon 與 CodeMender 的資安迴圈、延遲、無障礙）與自訂目標迴圈，右側輸出至 GitHub PR、Slack @stitch 摘要及 Google Antigravity 等外部寫碼代理" width="600" height="820" loading="lazy" />
  <figcaption>圖 3 — 上下文匯入管道、三大預設常青迴圈、自訂目標迴圈與開發者生態輸出。依 Google Labs 官方發表資料繪製。</figcaption>
</figure>

### 三條上下文匯入管道

- **180+ 內建整合** — 除了 GitHub 程式碼庫外，也透過原生連接器匯入問題追蹤、觀測性日誌、數據分析與使用者回饋。（外媒報導舉例常見工具包含 Jira、Linear、Datadog、Sentry、Notion 與 Figma。）
- **自訂 MCP 伺服器** — 可透過 **MCP**（Model Context Protocol，模型上下文協定——讓 AI 代理以統一標準安全讀取外部資料與呼叫工具的開放協定）介接內部系統。
- **本機 CLI 上傳** — 透過 **Stitch CLI**（Command-Line Interface，命令列介面工具），工程師能從本機或腳本上傳專案脈絡，無須將內部服務直接暴露至公網。

### 三大預設常青迴圈（支援隨時新增自訂迴圈）

| 常青迴圈 | 監控目標 | 官方揭露技術堆疊與重點 |
| :--- | :--- | :--- |
| **Cybersecurity（資安）** | 在漏洞演變成事故前主動掃描程式碼、附上證據並提交修補 PR。 | 結合 **Gemini 4 Carbon**（Google 2026 年 11 月 10 日發表的模型，具備強化資安能力）與 **CodeMender**（Google DeepMind 自主程式碼資安代理）。 |
| **Latency（延遲）** | 找出拖慢系統回應速度的效能瓶頸與程式碼熱點，降低**延遲**（Latency，從使用者操作到系統回應的等待時間）。 | 持續追蹤效能遙測並提出針對性修復 PR。 |
| **Accessibility（無障礙）** | 持續稽核並修復**無障礙（Accessibility／a11y）**問題，確保鍵盤操作、螢幕閱讀器與視覺對比符合規範。 | 對 UI 介面進行常態性可用性與合規檢查。 |
| **Custom Loops（自訂迴圈）** | 任何可量化的產品結果指標，團隊可隨時新增。 | 官方部落格範例：*提升結帳轉換率*；官方 UI 截圖範例：*重新設計任務與目標工作區介面*。 |

### 與 Slack 及外部寫碼代理串接

Stitch Loop 同時扮演整個開發團隊的「持久產品脈絡服務層」：

- **Slack（`@stitch`）** — 團隊成員可在 Slack 標註 `@stitch`，直接接收**每日洞察摘要**或從對話中建立**新的迴圈**。
- **Google Antigravity 與其他寫碼代理** — **Google Antigravity**（Google 的代理式開發平台）與其他寫碼代理，可透過 **Stitch CLI** 與 **MCP** 拉取 Stitch Loop 維護的長期產品脈絡，搭配混合模型與既有工作流運作。

---

## 4. 解讀官方 `Loop 4 Loop` 內部實測截圖

Google Labs 在發表文章中放上了一張名為 **`Loop 4 Loop`** 的真實內部工作區截圖，展示團隊如何用 Stitch Loop 持續打磨 Stitch Loop 自己的介面。

<figure class="mfig">
  <img src="/images/google-stitch-loop/official-stitch-loop-ui.avif" alt="Google Labs 官方 Stitch Loop 內部工作區截圖 Loop 4 Loop：顯示側邊欄導覽、目標標題 Redesign task and goal workspace surfaces、Storybook 覆蓋率 58.06% 與 5 個專用狀態介面的折線圖卡片，以及 14 項任務清單" width="1280" height="892" loading="lazy" />
  <figcaption>圖 4 — Google Labs 官方內部實測截圖（<code>Loop 4 Loop</code> 工作區），呈現即時折線目標卡、任務狀態與 PR 關聯項目。來源：<a href="https://blog.google/innovation-and-ai/models-and-research/google-labs/stitch-loop/" target="_blank" rel="noopener noreferrer">Google Labs 官方部落格</a>。</figcaption>
</figure>

這張截圖呈現了以下具體數字（請注意：這是**單一官方 UI 介面範例**，並非對外發布的標準基準測試）：

- **目標標題**：`Redesign task and goal workspace surfaces`
- **Storybook 覆蓋率**：**`58.06%`**（較啟動時 **`+10.06%`**，目標 **`100% ↑`**，時間區間 `4d ago` → `22h ago`）。**Storybook** 是一種前端元件開發與測試工具，用來將 UI 元件的各種狀態獨立出來進行視覺檢視與文件化。
- **工作區專用狀態介面數**：**`5`**（較啟動時 **`+1 (+25%)`**，目標 **`10 ↑`**，時間區間 `4d ago` → `22h ago`）。
- **任務數量**：共 **`14` Tasks**（`Active 12`、`Completed 2`、`Skills 0`），畫面中可見具體任務如「*就緒的迴圈任務隱藏了 Pull Request 連結*」與「*解鎖桌面工作區的自適應多窗格版面*」。
- **介面結構**：左側導覽列區分 `Loops`、`Context`、`Skills` 與 `Search`，將目標、遙測來源與技能分層管理。

---

## 5. 候補開放現況、定價與基準測試的誠實盤點

截至 **2026 年 12 月 26 日**，Stitch Loop 仍屬 **Google Labs 實驗階段**，評估導入前請留意以下已確認與尚未公開的資訊：

| 項目 | 官方狀態（截至 2026-12-26） |
| :--- | :--- |
| **開放方式** | 全球**候補名單**開放申請中（`stitch.google.com/loop/waitlist`，2026 年 11 月 18 日啟動）。 |
| **優先資格** | 符合資格的 **Google AI Ultra** 訂閱用戶享有候補優先權。 |
| **獨立定價與配額上限** | **尚未公布。** 官方尚未公告商業方案定價、雲端沙盒時數上限或正式上線（GA）時程。 |
| **正式基準測試數據** | **尚未公布。** 官方著陸頁與部落格均未發布準確率、漏洞召回率或延遲改善百分比等基準表。 |
| **官方已揭露量化數字** | `24/7` 常駐運作 · `180+` 內建整合 · `3` 個預設常青迴圈 · `4` 個執行階段 · `Loop 4 Loop` 範例截圖指標（`58.06%` Storybook 覆蓋率、`5` 個專用狀態介面、`14` 項任務）。 |

### 實務導入風險與限制

1. **PR 審查瓶頸**：因為所有合併都強制經過人類審查（HITL），若團隊規模精簡卻同時開啟過多常青迴圈，大量產出的改進 PR 反而可能成為審查負擔。
2. **遙測資料品質依賴**：代理的判斷高度取決於接入的日誌、工單與分析事件；若原始監控訊號雜亂或過期，產生的建議品質也會跟著下降。
3. **實驗階段不確定性**：在官方尚未公布定價、SLA（服務水準協議）與配額之前，建議將 Stitch Loop 視為前瞻試點工具，而非關鍵正式流程的唯一依賴。

---

## 6. 關鍵術語速查表

| 術語／縮寫 | 白話說明 |
| :--- | :--- |
| **Evergreen Loop（常青迴圈）** | 以量化目標為核心、達標後仍持續監控防止回歸的長期優化循環。 |
| **Product Telemetry（產品遙測）** | 上線產品持續產生的日誌、錯誤追蹤、分析事件、使用者行為與回饋資料。 |
| **MCP（Model Context Protocol）** | 模型上下文協定，讓 AI 代理安全連接外部資料來源與工具的開放標準。 |
| **CLI（Command-Line Interface）** | 命令列介面工具（此處指 Stitch CLI），用於上傳本機脈絡與供外部代理查詢。 |
| **Cloud Sandbox（雲端沙盒）** | 與正式環境及本機隔離的臨時執行環境，代理在此改碼、測試並擷取截圖／影片。 |
| **PR（Pull Request）** | GitHub 的程式碼審查單元，提出分支變更供團隊審核後合併。 |
| **HITL（Human-in-the-Loop）** | 人機協作機制：AI 準備程式碼與證據，最終合併決定權仍由人類掌握。 |
| **Regression（回歸）** | 新版本上線後，效能、資安、無障礙或產品指標出現退步的現象。 |
| **Storybook** | 前端元件工作坊工具，用來獨立檢視、文件化與測試 UI 元件的各種狀態。 |
| **Accessibility（a11y，無障礙）** | 確保介面可被鍵盤、螢幕閱讀器與輔助科技順暢使用的設計與工程規範。 |
| **Latency（延遲）** | 使用者發出操作或請求到系統給出回應之間經過的時間。 |
| **Gemini 4 Carbon** | Google 於 2026 年 11 月 10 日發表的 Gemini 模型，其資安能力支援 Stitch Loop 預設資安迴圈。 |
| **CodeMender** | Google DeepMind 開發的自主程式碼資安 AI 代理，專注於找出並修補漏洞。 |
| **Google Antigravity** | Google 的代理式開發平台，可透過 Stitch CLI 與 MCP 讀取 Stitch Loop 的產品脈絡。 |
| **Waitlist（候補名單）** | 實驗產品的預約排隊機制（`stitch.google.com/loop/waitlist`），Google AI Ultra 用戶優先。 |

<p class="mfig-source-note"><span class="mfig-source-label">原始官方來源</span> <a href="https://stitch.google.com/loop/" target="_blank" rel="noopener noreferrer">Stitch Loop Landing Page</a> · <a href="https://stitch.google.com/loop/waitlist" target="_blank" rel="noopener noreferrer">Stitch Loop Waitlist</a> · <a href="https://blog.google/innovation-and-ai/models-and-research/google-labs/stitch-loop/" target="_blank" rel="noopener noreferrer">Introducing Stitch Loop: A new way to build and evolve products</a> · <a href="https://stitch.google.com/" target="_blank" rel="noopener noreferrer">Google Stitch</a> · <a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-4-carbon-now-available/" target="_blank" rel="noopener noreferrer">Gemini 4 Carbon is now available</a> · <a href="https://deepmind.google/blog/introducing-codemender-an-ai-agent-for-code-security/" target="_blank" rel="noopener noreferrer">Introducing CodeMender: an AI agent for code security</a> · <a href="https://github.com/google-labs-code/stitch-skills" target="_blank" rel="noopener noreferrer">google-labs-code/stitch-skills（開源倉庫）</a> · <a href="https://github.com/google-labs-code/stitch-skills/blob/main/plugins/stitch-utilities/skills/stitch-loop/SKILL.md" target="_blank" rel="noopener noreferrer">stitch-loop/SKILL.md（接力式建置迴圈 Skill）</a> · <a href="https://github.com/google-labs-code/stitch-skills/blob/main/plugins/stitch-utilities/skills/design-md/SKILL.md" target="_blank" rel="noopener noreferrer">design-md/SKILL.md（搭配 DESIGN.md 的 Skill）</a></p>
