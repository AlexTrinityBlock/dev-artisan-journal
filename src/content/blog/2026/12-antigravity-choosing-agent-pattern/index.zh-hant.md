---
title: "Google Antigravity 代理模式選擇指南：Single Thread、Orchestrator、/boost、/swarm 與 /run-workflow"
description: "深入解析 Google Antigravity 官方代理模式選擇策略：涵蓋 Single Thread、Orchestrator、/boost、/swarm、/run-workflow、自訂子代理與 /teamwork，完整比較 App 與 CLI 啟動方式、配額節省技巧與常見誤區。"
pubDate: '2026-12-19'
category: "AI"
tags: ["Google Antigravity", "代理模式", "Orchestrator", "Boost", "Swarm", "Dynamic Workflows", "AI 代理", "多代理系統"]
keywords: ["Google Antigravity", "choosing an agent pattern", "代理模式選擇", "Antigravity Orchestrator", "/boost", "/swarm", "/run-workflow", "Dynamic Workflows", "invoke_subagent", "/teamwork", "/grill-me", "/plan", "/goal", "/compact", "/effort", "/usage", "ANTIGRAVITY_PYTHON", "agent.beta.run_workflow", "Gemini 4 Neon", "Gemini 4 Hydrogen", "Gemini Carbon High"]
featured: false
author: "Alex.Hsiao"
readTime: "14 分鐘閱讀"
cardImage: './cover.webp'
cardImageAlt: "Google Antigravity 代理模式選擇指南文章封面，呈現 Single Thread、Orchestrator、/boost、/swarm 與 /run-workflow 的分流架構"
---

使用 **Google Antigravity** 這類**人工智慧（Artificial Intelligence，簡稱 `AI`）**開發環境時，選對模型只是成功的一半；另一半是選對**代理執行模式（Agent Pattern）**——也就是決定**大型語言模型（Large Language Model，簡稱 `LLM`）**如何規劃、讀檔、分派子任務與自我驗證。拿重型多代理工作流去改一個錯字，只會浪費**配額（Quota，即方案可用額度）**與等待時間；反之，把跨模組重構塞進單一對話，則很容易引發**上下文膨脹（Context Bloat，指累積的工具輸出與歷史訊息擠佔關鍵指令，導致召回與推理品質下降）**。

<p class="mfig-source-note"><strong>原始資料來源：</strong> <a href="https://antigravity.google/docs/learn/choosing-an-agent-pattern/" target="_blank" rel="noopener noreferrer">Choosing an agent pattern | Google Antigravity Docs</a> · 繁體中文入口網址：<a href="https://antigravity.google/docs/learn/choosing-an-agent-pattern/?hl=zh-TW" target="_blank" rel="noopener noreferrer">?hl=zh-TW</a> <em>（註：目前 <code>?hl=zh-TW</code> 所回傳的靜態 <strong>超文字標記語言（HyperText Markup Language，簡稱 <code>HTML</code>）</strong>內容與英文頁面相同）</em>。</p>

本文完整整理 Google Antigravity 的五大核心代理模式——**Single Thread（單一對話串）**、**Orchestrator（雙模型編排器）**、**`/boost`**、**`/swarm`** 與 **`/run-workflow`**——以及兩項相鄰模式（透過 `invoke_subagent` 呼叫的**自訂子代理**與 **`/teamwork`**）。所有規則與參數皆嚴格依據官方文件，不虛構基準測試或未經驗證的規格。

<figure class="mfig-figure"><img src="/images/antigravity-choosing-agent-pattern/agent-pattern-decision-tree.svg" alt="單色編輯風格決策樹，依任務特性將開發工作分流至 Google Antigravity 的 Single Thread、Orchestrator、/boost、/swarm、/run-workflow、自訂子代理與 /teamwork" loading="eager" /><figcaption class="mfig-caption">FIG 01 // Google Antigravity 代理模式分流決策樹：從最簡單的單一迴圈出發，多步驟編輯搭配雙模型 Orchestrator，單點難題升級為 /boost，跨模組互動並行使用 /swarm，可重複的程式化流程則交由 /run-workflow。</figcaption></figure>

---

## 1. 核心分流原則

Antigravity 的核心判斷依據是**任務形狀**，而非個人習慣。在加入更多代理之前，先問自己這項任務是小而獨立、單點深奧、橫跨多個互相影響的檔案，還是可以用程式重複執行：

1. **Single Thread（單一對話串）：** 範圍明確的小改動，單一迴圈就能乾淨完成讀檔、修改與驗證。
2. **Orchestrator（雙模型編排器）：** 在**同一個對話視窗**裡處理多步驟任務，由較強的**規劃者（Planner）**模型負責架構與拆分，較快的**執行者（Executor）**模型負責日常修改與檢查。
3. **`/boost`：** **單一難題的深度推理**——適合難纏的除錯、隱蔽根因或複雜邏輯，透過反覆挑戰與重試提高正確率。
4. **`/swarm`：** **跨互動元件的廣度並行**——讓具備獨立全新上下文的多位工作者透過共享任務板協作，並由 **`@verifier`** 專責驗證。
5. **`/run-workflow`：** **可重複、可腳本化的批次扇出**——以 Python 腳本編排獨立或分階段的代理呼叫，不依賴共享任務板。

除此之外，還有兩項常見的相鄰模式：

- **自訂子代理（`invoke_subagent`）：** 從主對話派發單一背景子任務，非常適合將模組調查、批次轉檔等容易產生雜訊的工作隔離出去。
- **`/teamwork`：** 針對更大規模、跨角色結構化協作專案所設計的**代理團隊**工作流。

<figure class="mfig-figure"><img src="/images/antigravity-choosing-agent-pattern/agent-pattern-matrix.svg" alt="單色編輯風格二維定位圖，依廣度/並行性與深度/協調複雜度比較 Google Antigravity 各代理模式" loading="lazy" /><figcaption class="mfig-caption">FIG 02 // 代理模式二維定位矩陣：橫軸為廣度與並行度（單檔至全倉扇出），縱軸為深度與協調複雜度（直線執行至迭代驗證與共享任務板協作）。</figcaption></figure>

---

## 2. 五大核心代理模式深度解析

### 2.1 Single Thread（預設單一對話迴圈）

在 **Single Thread** 中，單一模型於單一對話內執行經典迴圈：**`read → plan → edit → check → done`**。因為所有工具呼叫與檔案內容都在同一條紀錄中，開銷最低，也最容易追蹤每一步決策。

若需調整**推理深度（Reasoning Depth，亦稱思考等級 Thinking Level，即模型在回覆前投入的內部思考量）**，可在**命令列介面（Command-Line Interface，簡稱 `CLI`）**使用 `/effort`，或於**使用者介面（User Interface，簡稱 `UI`）**調整對應選項：

| 等級 | CLI 參數值 | 最適合的情境 |
| :--- | :--- | :--- |
| **Low** | `low` | 快速查詢、格式調整、簡單重新命名 |
| **Medium** | `medium` | 日常錯誤修復、單一檔案明確功能 |
| **High** | `high` | 多步驟推理、不熟悉的程式碼路徑、謹慎重構 |
| **Extra** | `xhigh` | 單一對話下針對孤立難題投入最高推理深度 |

**何時該切換模式：** 一旦單一對話開始讀取數十個無關檔案、對同一個失敗修復反覆重試，或同時處理多個獨立子系統，就會出現上下文膨脹，回覆品質也會隨之下降。

---

### 2.2 Orchestrator（雙模型，單一對話）

**Orchestrator** 讓你停留在**同一個對話視窗**內，並自動搭配兩種分工明確的模型：

- **規劃者模型（Planner）：** 負責高階推理、架構判斷、任務拆分，並在遇到阻礙時修正方向。
- **執行者模型（Executor）：** 負責範圍明確的例行步驟——讀檔、編輯與執行檢查——以更快的回應速度與較低配額消耗完成工作。

在 **Pro** 與 **Ultra** 方案中，你可以於 **Settings（設定）**自由選擇規劃者與執行者配對（例如官方截圖中的 **`Gemini 4 Neon Medium`** 規劃者搭配 **`Gemini 4 Hydrogen Medium`** 執行者）。在 **Enterprise** 方案中，Orchestrator 則固定採用 **`Gemini Carbon High`**（規劃者）搭配 **`Gemini Hydrogen High`**（執行者）。

<figure class="mfig-figure"><img src="/images/antigravity-choosing-agent-pattern/orchestrator-settings.avif" alt="Google Antigravity 官方 Orchestrator 設定介面截圖，顯示規劃者為 Gemini 4 Neon Medium、執行者為 Gemini 4 Hydrogen Medium" loading="lazy" /><figcaption class="mfig-caption">FIG 03 // Google Antigravity 官方 Orchestrator 設定介面：在單一對話內將較強的規劃者模型（Gemini 4 Neon Medium）與較快的執行者模型（Gemini 4 Hydrogen Medium）配對。來源：Google Antigravity Docs。</figcaption></figure>

**核心取捨：**
- **對比單獨使用頂級模型：** 降低配額消耗並加速例行編輯，同時在多步驟任務上維持相近的規劃品質。
- **對比單獨使用快速模型：** 架構決策更穩健、減少走入死胡同的編輯，成本僅略高於純輕量模型。
- **對比多代理模式（`/swarm`、`/run-workflow`）：** 心智負擔最小、無跨代理協調開銷，但仍共用一條線性對話紀錄，因此不提供跨隔離上下文的真正並行執行。

---

### 2.3 Boost（`/boost` —— 專攻單一難題的深度）

當任務的挑戰在於**「深」而不是「廣」**——例如難以重現的競態條件、隱蔽的效能退化，或一般修復反覆失敗的複雜演算法——就應該呼叫 **`/boost`**。

`/boost` 會將深度推理集中在**單一難題**上，透過結構化的**挑戰與重試（Challenge-and-Retry）**迴圈自我檢驗假設、檢查邊界條件、修正失敗路徑並進行更嚴格的驗證。需注意：**`/boost` 僅限付費方案使用**。

<figure class="mfig-figure"><img src="/images/antigravity-choosing-agent-pattern/boost-app-walkthrough.avif" alt="Google Antigravity App 官方 /boost 深度推理操作示範截圖" loading="lazy" /><figcaption class="mfig-caption">FIG 04 // Google Antigravity App 官方 /boost 操作流程：以挑戰與重試的深度推理迴圈集中解決單一高難度工程問題。來源：Google Antigravity Docs。</figcaption></figure>

**最適合：** 單一棘手 Bug、深層根因調查、關鍵函式的安全性或正確性稽核，以及任何「一個正確答案比並行速度更重要」的場景。

---

### 2.4 Swarm（`/swarm` —— 跨互動元件的廣度）

**`/swarm`** *（目前為 Preview 預覽功能）* 專為**跨多個互相影響元件的廣度任務**設計——例如同時更新**應用程式介面（Application Programming Interface，簡稱 `API`）**、前端介面與測試套件，且三者之間需要協調介面規格。

Swarm 中的每位工作者都會以**全新的上下文**啟動（避免先前探索造成的上下文膨脹），並透過**共享任務板（Shared Task Board）**協作。團隊可配置 **`@verifier`** 專責檢查差異、執行驗證並在整合前指出問題。關鍵優勢在於：**閒置（Waiting）中的工作者不消耗任何配額與費用**，只有在被提及或指派新工作時才會喚醒。若多個工作者需同時編輯同一個儲存庫，也可使用獨立的 **Git worktree**（共享底層儲存庫、但工作目錄彼此隔離）避免檔案衝突。

<figure class="mfig-figure"><img src="/images/antigravity-choosing-agent-pattern/swarm-app-ui.avif" alt="Google Antigravity App 官方 /swarm 介面截圖，呈現多位工作者於共享任務板上並行協作" loading="lazy" /><figcaption class="mfig-caption">FIG 05 // Google Antigravity App 官方 /swarm 介面：多位擁有全新上下文的代理於共享任務板協作，閒置狀態不耗費配額。來源：Google Antigravity Docs。</figcaption></figure>

若想深入了解 `/swarm` 的角色編制、任務板規範與工作區隔離機制，請參閱配套專文：[Google Antigravity `/swarm` 深度解析](/zh-hant/blog/2026/12-antigravity-swarm/)。

---

### 2.5 Dynamic Workflows（`/run-workflow` —— 可重複的 Python 編排）

**`/run-workflow`** 將「代理編排邏輯」本身寫成**可重複執行的 Python 腳本**。不同於 `/swarm` 依賴自然語言在任務板上溝通，Dynamic Workflows 由 Python 程式碼明確控制扇出、階段順序與結果彙整（例如稽核數十個檔案、多角度平行審查或整合結構化資料）。

官方文件明確記載的關鍵特性：
- **Python 執行環境：** 預設使用 Antigravity 內建的 Python，也可透過 **`ANTIGRAVITY_PYTHON`** **環境變數（`env var`，即傳遞給執行環境的系統設定值）**指定自訂直譯器（版本須 **`>= 3.8`**）。
- **安全確認門檻：** 執行腳本前會跳出**核准提示（Approval Prompt）**。
- **無共享任務板：** `/run-workflow` 中的代理不會在共享任務板上彼此對話，全由 Python 腳本掌握輸入與流程。
- **SDK 一致性：** 若需在聊天介面之外進行自動化整合，Google Antigravity **軟體開發套件（Software Development Kit，簡稱 `SDK`）** 亦於 Python 提供 `agent.beta.run_workflow`。

<figure class="mfig-figure"><img src="/images/antigravity-choosing-agent-pattern/dynamic-workflows-app.avif" alt="Google Antigravity App 官方 /run-workflow 截圖，展示 Python 腳本編排與核准提示" loading="lazy" /><figcaption class="mfig-caption">FIG 06 // Google Antigravity App 官方 /run-workflow 介面：由 Python 驅動的可重複代理編排，執行前提供明確核准門檻。來源：Google Antigravity Docs。</figcaption></figure>

<figure class="mfig-figure"><img src="/images/antigravity-choosing-agent-pattern/dynamic-workflows-cli.avif" alt="Google Antigravity CLI 官方 /run-workflow 截圖，呈現終端機執行狀態與 Ctrl+O 檢視方式" loading="lazy" /><figcaption class="mfig-caption">FIG 07 // Google Antigravity CLI 官方 /run-workflow 畫面：可透過 Ctrl+O 或 /tasks 即時檢視背景任務進度。來源：Google Antigravity Docs。</figcaption></figure>

---

## 3. 快速決策平手決勝點（Tie-Breakers）

當兩種模式看起來都合理時，可用以下三條規則快速決定：

- **Orchestrator vs. `/boost`：** 兩者都聚焦在單一主流程。若是穩步推進的多步驟功能開發，選 **Orchestrator**（把例行編輯交給較快執行者更省配額）；若卡在一個真正難解的 Bug 需要反覆挑戰假設，選 **`/boost`**。
- **`/boost` vs. `/swarm`：** 追求**深度**（單一糾結問題需要反覆檢驗）選 **`/boost`**；追求**廣度**（多個互相影響的模組適合獨立上下文並行處理）選 **`/swarm`**。
- **`/run-workflow` vs. `/swarm`：** 若工作者需要**互相溝通、協調介面或依中途發現調整方向**，選 **`/swarm`**；若扇出邏輯**確定且需要重複執行**（能直接寫成 Python 腳本並重複套用），選 **`/run-workflow`**。

---

## 4. 一覽比較表

| 模式 | 核心優勢 | 上下文模型 | 協調機制 | 最適合場景 | 可用性 / 執行環境備註 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Single Thread** | 開銷最低、流程最透明 | 單一連續對話 | 無（線性迴圈） | 小改動、問答、局部修復 | 可用 `/effort`（`low` / `medium` / `high` / `xhigh`）調整深度 |
| **Orchestrator** | 單一對話兼顧規劃與執行效率 | 單一連續對話 | 自動雙模型交接 | 日常多步驟功能開發 | Pro/Ultra 自訂配對；Enterprise 固定 `Gemini Carbon High` + `Gemini Hydrogen High` |
| **`/boost`** | 挑戰與重試的深度推理 | 聚焦深度工作階段 | 自我挑戰迴圈 | 單一難題除錯或複雜設計 | 需付費方案 |
| **`/swarm`** | 跨互動元件的並行廣度 | 每位工作者全新上下文 | 共享任務板（`@verifier`） | 跨檔重構、多角色協作 | Preview；閒置工作者不耗費配額 |
| **`/run-workflow`** | 可重複、腳本化扇出 | 依腳本呼叫彼此隔離 | Python 腳本（無共享板） | 批次稽核、分階段管線 | 內建 Python 或 `ANTIGRAVITY_PYTHON` `>= 3.8`；核准提示；SDK `agent.beta.run_workflow` |
| **子代理（`invoke_subagent`）** | 專注的背景委派 | 隔離的子上下文 | 訊息回報父代理 | 分離易產生雜訊的單一調查或轉檔 | 避免主對話上下文膨脹 |
| **`/teamwork`** | 結構化多角色團隊工作流 | 多代理角色 | 團隊協調 | 較大規模的專案交付 | 與 `/swarm` 互補 |

---

## 5. 依任務對號入座（6 個具體範例）

| 具體任務範例 | 建議模式 | 選擇原因 |
| :--- | :--- | :--- |
| **1. 修正錯字、重新命名變數或補上小型單元測試** | **Single Thread**（`low` / `medium`） | 單次讀取、修改、檢查即可完成，完全不需要協調開銷。 |
| **2. 逐步實作標準 CRUD（新增、讀取、更新、刪除）API 與前端表單** | **Orchestrator** | 規劃者設計資料流與邊界條件，快速執行者高效率完成樣板修改。 |
| **3. 追查普通修法反覆失效的罕見併發死結（Deadlock，指多個任務互相等候而卡死）** | **`/boost`** | 挑戰與重試迴圈能針對單一難題反覆驗證假設。 |
| **4. 同時重構驗證中介層、用戶端 SDK 與整合測試** | **`/swarm`** | 多位全新上下文工作者透過共享任務板協調介面，並由 `@verifier` 審查。 |
| **5. 批次稽核 40 篇 Markdown 文章的失效連結並彙總報告** | **`/run-workflow`** | 可重複執行的 Python 腳本對每個檔案套用相同檢查，無需任務板對話。 |
| **6. 調查遺留子系統，但不想弄髒目前的功能開發對話** | **子代理（`invoke_subagent`）** | 在獨立上下文執行唯讀研究，只把精簡結論回報回主對話。 |

---

## 6. 加入更多代理之前先規劃：`/grill-me` → `/plan` → `/goal`

更多代理會同時放大「好計畫」與「模糊提示詞」。在啟動 `/swarm` 或大型 `/run-workflow` 之前，官方建議先走完三個輕量步驟：

1. **`/grill-me`：** 讓代理先反向訪談你，在動手寫程式前挖出隱藏限制、邊界條件與設計取捨。
   - *範例提示詞：* `"/grill-me 關於將我們的 session 儲存機制從 cookies 遷移至 signed tokens。"`
2. **`/plan`：** 將確切的檔案範圍、介面契約、修改順序與驗證步驟鎖定成可審查的計畫。
   - *範例提示詞：* `"/plan 根據剛剛達成的共識列出遷移計畫，包含確切檔案與回滾檢查。"`
3. **`/goal`：** 將核准的計畫交給代理徹底執行，直到所有驗收條件皆通過。
   - *範例提示詞：* `"/goal 執行核准的遷移計畫，跑完完整測試套件並確認無回歸問題。"`

---

## 7. 如何在 App 與 CLI 啟動各模式

Antigravity 在桌面**整合開發環境（Integrated Development Environment，簡稱 `IDE`）/ App** 與終端機 **CLI** 上提供一致的核心模式，但操作入口略有不同：

| 模式 | 在 Antigravity App / IDE | 在 Antigravity CLI |
| :--- | :--- | :--- |
| **Single Thread** | 直接於對話框輸入；從介面調整推理等級 | 直接輸入；透過 `/effort` 切換（`low` / `medium` / `high` / `xhigh`） |
| **Orchestrator** | 在模型選單選擇 **Orchestrator**，於 **Settings** 配置規劃者與執行者 | 執行 **`/model`** 選擇 Orchestrator 配對 |
| **`/boost`** | 於輸入框執行 **`/boost <任務>`** | 於 CLI 工作階段執行 **`/boost <任務>`** |
| **`/swarm`** | 執行 **`/swarm <任務>`** 並於 Swarm 面板追蹤進度 | 執行 **`/swarm <任務>`**；用 **`/swarm board`** 查看任務板 |
| **`/run-workflow`** | 執行 **`/run-workflow`** 並核准腳本提示 | 執行 **`/run-workflow`**；按 **`Ctrl + O`** 或輸入 **`/tasks`** 檢視背景執行狀態 |

---

## 8. 官方配額節省技巧

多代理協作非常流暢，但也更容易觸及額度上限。善用以下官方建議可大幅延長可用配額：

- **將執行密集步驟交給 `Gemini 4 Hydrogen`：** 讓速度更快、成本更低的模型處理例行編輯、檔案搜尋與格式化，將高階模型保留給規劃與難題除錯。
- **`/swarm` 從小規模起步（2–3 位幫手）：** 僅建立範圍真正獨立的工作者；記住閒置幫手不耗費配額，避免發送不必要的喚醒訊息。
- **在 `/run-workflow` 扇出時選用輕量模型：** 當 Python 腳本對數十個檔案執行同樣的窄範圍檢查時，輕量模型即可提供穩定結果並大幅節省額度。
- **定期用 `/compact` 精簡上下文：** 當長對話累積大量舊 diff 與工具日誌時，執行 `/compact` 摘要歷史以防上下文膨脹。
- **主動監控用量：** 在 CLI 執行 **`/usage`** 檢視消耗狀況，並於大型並行任務前確認 **Settings** 與 **Plan** 方案上限。

---

## 9. 四個常見誤區與警告

1. **拿 `/swarm` 去解單一棘手 Bug：** 多位並行工作者無法取代針對單一緊耦合根因的深度連續推理；請改用 **`/boost`** 或高 `/effort` 的單一對話。
2. **尚未 `/grill-me` 與 `/plan` 就急著並行扇出：** 模糊的需求規格會在每位工作者身上倍增放大，導致相互衝突的修改與額度浪費。
3. **把 `/run-workflow` 當成聊天室：** Dynamic Workflows **沒有共享任務板**；如果工作者需要中途協調共用型別或回應彼此的新發現，請改用 **`/swarm`**。
4. **放任單一對話無限累積上下文膨脹：** 任務早已拆成多個子系統後仍硬塞在同一個對話中，會迫使模型不斷重讀過期紀錄，成本與出錯率雙雙飆升。適時重開對話、`/compact` 或用 `invoke_subagent` 委派子任務。

---

<p class="mfig-source-note"><strong>官方主要參考來源：</strong> <a href="https://antigravity.google/docs/learn/choosing-an-agent-pattern/" target="_blank" rel="noopener noreferrer">Choosing an agent pattern</a> · <a href="https://antigravity.google/docs/learn/how-agents-work/" target="_blank" rel="noopener noreferrer">How AI agents work</a> · <a href="https://antigravity.google/docs/models/" target="_blank" rel="noopener noreferrer">Choose a model</a> · <a href="https://antigravity.google/docs/boost/" target="_blank" rel="noopener noreferrer">Boost deep reasoning (/boost)</a> · <a href="https://antigravity.google/docs/swarm/" target="_blank" rel="noopener noreferrer">Swarm (/swarm)</a> · <a href="https://antigravity.google/docs/dynamic-workflows/" target="_blank" rel="noopener noreferrer">Dynamic Workflows (/run-workflow)</a> · <a href="https://antigravity.google/docs/subagents/" target="_blank" rel="noopener noreferrer">Custom subagents</a> · <a href="https://antigravity.google/docs/teamwork/" target="_blank" rel="noopener noreferrer">Teamwork agent teams (/teamwork)</a> · <a href="https://antigravity.google/docs/commands/grill-me/" target="_blank" rel="noopener noreferrer">/grill-me</a> · <a href="https://antigravity.google/docs/plan/" target="_blank" rel="noopener noreferrer">/plan</a> · <a href="https://antigravity.google/docs/commands/goal/" target="_blank" rel="noopener noreferrer">/goal</a> · <a href="https://antigravity.google/docs/commands/compact/" target="_blank" rel="noopener noreferrer">/compact</a> · <a href="https://antigravity.google/docs/cli/commands/effort/" target="_blank" rel="noopener noreferrer">/effort</a> · <a href="https://antigravity.google/docs/cli/commands/usage/" target="_blank" rel="noopener noreferrer">/usage</a> · <a href="https://antigravity.google/docs/sdk/workflows/" target="_blank" rel="noopener noreferrer">Python SDK Workflows</a></p>
