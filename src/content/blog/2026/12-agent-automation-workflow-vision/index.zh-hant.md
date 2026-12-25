---
title: "我與你，一個模仿人類操作的Agent平臺系統設計"
description: "「我與你」是一個模仿人類操作的 Agent 平臺系統設計。結合雙向透明、模仿原始操作歷史、選擇題優於申論題三大支柱，以及即時介面、極簡 Agent Loop 與極簡 Tool、透明工具反饋、Raw-RAG 漸進式揭露與次毫秒級 Code Mode 沙盒五大元件。"
pubDate: 2026-12-25T05:40:00+01:00
category: "AI Agents"
tags: ["ai-agents", "agent-workflow", "agent-harness", "rag", "human-in-the-loop", "monty", "system-design"]
keywords: ["我與你", "模仿人類操作", "Agent 平臺系統設計", "可用性大於複雜性", "雙向透明", "人機協作", "選擇題工作流", "Agent Harness", "Freehand", "苦澀的教訓", "極簡 Tool", "極簡 Agent Loop", "Raw-RAG", "漸進式揭露", "Code Mode", "pydantic monty", "透明工具反饋", "模仿優先提示", "Agent 記憶", "LoCoMo", "LongMemEval"]
featured: false
author: "Alex.Hsiao"
readTime: "9 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "以低多邊形幾何切面描繪人與 AI Agent 對看協作的低調編輯風封面圖"
---

**工程的本質在於可用性，而非複雜性。**

過去一年，Agent 系統設計越來越傾向繁複：多層編排圖譜、數十個窄化工具 Schema、背景實體抽取管線，以及複雜的記憶覆寫政策。然而當工程師真正坐下來與 AI Agent 並肩完成日常工作時，最好用的系統往往恰好相反——它們保持過程可視、直接向過去的真實紀錄學習、讓決策維持輕量，並拿掉所有橫亙在模型與任務之間的冗餘阻礙。

<p class="mfig-source-note"><strong>原始參考資料：</strong> <a href="https://arxiv.org/abs/2612.02442" target="_blank" rel="noopener noreferrer">Freehand: The Bitter Lesson Comes to Agent Harnesses</a> (arXiv:2612.02442) · <a href="https://arxiv.org/abs/2610.30755" target="_blank" rel="noopener noreferrer">Is Complex Agentic Memory Always Needed? Naive RAG Is Stronger Than We Thought</a> (arXiv:2610.30755) · <a href="http://www.incompleteideas.net/IncIdeas/BitterLesson.html" target="_blank" rel="noopener noreferrer">The Bitter Lesson</a> (Rich Sutton, 2019) · <a href="https://github.com/pydantic/monty" target="_blank" rel="noopener noreferrer">pydantic/monty</a> (GitHub)</p>

這篇文章記錄一個我認為務實可行的 **Agent 自動化工作流** 構想。它的出發點很簡單：系統不會因為架構圖上多了十個方塊而更強；它只有在人類與 AI 都看得見發生什麼事、都能沿用已經證實有效的做法、並把注意力留在真正關鍵的判斷上時，才會真正好用。

## 1. 三大核心設計支柱

底下所有的系統元件，都從這三個支柱長出來。如果某個新功能違反了其中任何一條，它通常帶來的是摩擦力，而不是生產力。

<figure class="fig">
<img src="/images/agent-automation-workflow-vision/fig01-three-pillars.zh-hant.svg" alt="三大核心設計支柱架構圖：雙向透明、模仿原始人類操作歷史、選擇題大於申論題" width="600" height="720" loading="lazy" />
<figcaption>FIG 01 // 高可用性 Agent 自動化工作流的三大支柱：雙方操作彼此可見、行動前先讀原始歷史並模仿、以及提出基於歷史的具體選擇題。</figcaption>
</figure>

### 支柱一：雙向透明（Bidirectional Transparency）

只要有一方在黑箱裡做事，協作就會失控。在真正順手的自動化工作流裡，**人類與 AI 都能操作同一個工作空間，而且雙方的每一個操作都彼此可見**。

- 當 Agent 執行 Shell 指令、修改檔案、查閱日誌或重試錯誤時，人類不必去翻隱藏的背景 Daemon Log，就能直接看見確切動作與原始結果。
- 當人類手動介入重新命名檔案、調整參數或修正排版細節時，這些操作會寫入**同一條共享時間線**，讓 Agent 下一輪立刻看見人類的修正，而不是毫不知情地把它覆寫回去。

### 支柱二：模仿（Imitation Before Action）

許多團隊試圖用越來越長的 System Prompt 把個人習慣全部寫成規則，但這幾乎不可能維護。因為真實的工作習慣早就活在**原始操作歷史**裡：過去的 Commit、檔案命名、回覆語氣、設定檔修改與除錯軌跡。

Agent 應該**在採取行動之前先讀取人類的原始操作歷史**，直接模仿既有的模式——包含命名慣例、目錄結構、驗證指令與提問節奏。讓 Agent 先讀歷史，等於把每一次過往操作都變成現成的示範，人類不必再為每個邊界情況手寫規格書。

### 支柱三：選擇題大於申論題（Multiple-Choice Over Essay Questions）

問一個忙碌的人類開放式申論題（「這次版本整理你希望怎麼架構？」），等於把所有思考負擔丟回給使用者。改問一個**基於歷史紀錄的具體選擇題**，則會反轉工作分配：由 AI 負責回想與整理選項，人類只要花兩秒鐘選出最合適的答案或微調。

| 比較維度 | 申論題（高摩擦） | 基於歷史的選擇題（低摩擦） |
|---|---|---|
| **Agent 的提問方式** | 「這些筆記應該怎麼分類與摘要？」 | 「參考你過去 4 次季報格式，請選：**(A)** 依專案分組 + 三點風險摘要（*預設符合*）、**(B)** 依時間軸排列、**(C)** 僅列待辦事項、**(D)** 其他微調。」 |
| **人類認知成本** | 從零回想慣例、手動撰寫指令、檢查遺漏 | 掃視具體選項、辨認熟悉模式、點擊或回覆 `A` |
| **常見失敗模式** | 回覆模糊 → 產出不符預期 → 多輪返工 | 執行前明確對齊 → 一次命中預期格式 |
| **決策速度** | 每個檢查點耗時數分鐘打字 | 每個檢查點只需數秒 |

## 2. 落地實作的五大系統元件

把三大支柱變成真的能跑的系統，不需要臃腫的微服務堆疊，而是需要**五個彼此咬合的核心元件**。

<figure class="fig">
<img src="/images/agent-automation-workflow-vision/fig02-five-components.zh-hant.svg" alt="五大系統元件架構圖：即時介面、極簡 Agent Loop 與極簡 Tool、透明工具反饋、原始歷史漸進記憶與 Code Mode、模仿優先提示詞" width="600" height="840" loading="lazy" />
<figcaption>FIG 02 // 落實工作流的五大系統元件：即時可視與可介入的 UI、極簡 Agent Loop 與極簡 Tool、誠實完整的工具回報、原始歷史漸進式記憶與模仿優先指令。</figcaption>
</figure>

### 1. 即時或近即時的使用者介面（Real-Time / Near-Real-Time UI）

透明需要一個能如實反映當下狀態的介面。每一個背景行程、排隊任務與運作中的 Agent，都必須**即時（或近即時）可見**。

更重要的是，可視化必須伴隨控制權：人類要能**隨時暫停、中斷並在中途直接修改**，而不是只能把整個任務殺掉重來。如果 Agent 在第 8/20 輪走偏了，在第 8 輪輕輕拉回正軌，就能保住前面 7 輪已經做對的所有工作。

### 2. 流暢且極簡的 Agent Loop 與極簡 Tool（`Freehand` 與〈苦澀的教訓〉）

Rich Sutton 在 *The Bitter Lesson*（2019）中寫道：*「從 70 年的 AI 研究中可以讀出的最大教訓是，能夠善用運算資源的通用方法最終最為有效，而且領先幅度極大。」*

現代許多 Agent 外殼（Harness）恰好忘了這個教訓。它們用冗長的 Prompt 預先規定流程、把基本操作包裝成數十個死板工具，還在模型背後自動壓縮上下文。*Freehand: The Bitter Lesson Comes to Agent Harnesses*（`arXiv:2612.02442v2`）測試了完全相反的極端：**只有約 200 字的描述性提示詞（靜態前綴約 0.35K Token，對比主流外殼的 ~5.2K–15.1K Token，縮減 93%–98%）、單一 `bash(command, timeout_s?)` 原語、可自行編輯的 `transcript.json`，以及一行成本與 Token 計量表。**

雖然 *Freehand* 論文特別以單一 `bash(command, timeout_s?)` 原語進行實驗（並與 Codex、Claude Code、Gemini CLI 比較），但我們的平臺將這個洞察推廣為 **極簡 Tool（Minimal Tool）** 原則：盡可能只暴露最小且可組合的工具介面，而不是數十個死板的窄化 Schema。

| 實驗發現（`arXiv:2612.02442v2`） | 已驗證數據 | 工程啟示 |
|---|---|---|
| **前沿模型總成績（11/11 設定）** | 在 **全部 11 項設定** 擊敗原廠外殼（Codex、Claude Code、Gemini CLI），平均領先 **+5.1 pp**，成本降低 **45%**（區間 **30%–71%**） | 過度預設的外殼對前沿推理模型來說已成為**牢籠（cage）** |
| **同機同步延遲測試（Lockstep）** | 其他外殼在相同機器與 API 端點下耗時比 Freehand 長 **17%–62%** | 減少工具與提示開銷，直接換算成更流暢的執行迴圈 |
| **上下文自我管理（`transcript.json`）** | 短任務中 **97.8%–99.8%** 保持不動；長科學任務 **59%–64%** 主動編輯；GUI 任務 **78%–92%** 主動編輯 | 前沿模型自己知道什麼時候該精簡、什麼時候不必動 |
| **較弱模型反轉現象（Table 8，Terminal-Bench 4）** | 原廠外殼在較弱/中階模型仍領先：GPT-6 Sol（`34.9%` vs. `29.2%`）、Claude Sonnet 5.5（`41.6%` vs. `34.9%`）、DeepSeek V4.1 Flash（`28.9%` vs. `23.8%`） | 極簡不是萬靈丹：雖分別省下 **58%**、**22%** 成本與 **25%** 輸入 Token，但對較弱模型而言，預設護欄仍是必要的**拐杖（crutch）** |

這份誠實的權衡對實務非常重要：在前沿模型上，保持 Agent Loop 極簡流暢，別讓外殼去干涉模型推理；在較小、成本敏感的子任務模型上，則保留適度護欄以守住正確率。

### 3. 透明且完整的工具呼叫反饋（Transparent Tool-Call Feedback）

Agent 之所以會陷入盲目重試的死循環，往往不是它笨，而是外殼隱藏了真相。**每一次工具呼叫，無論成功或失敗，都應該回傳完整且具描述性的報告**——包含退出碼、實際異動的檔案路徑、行數、位元組大小、截斷警告，以及撞到平台限制時翻譯過的白話錯誤說明。

當工具靜默失敗或只丟出晦澀的供應商代碼（例如 `API_ERR_400`）時，Agent 只能用原本壞掉的計畫再撞一次牆。一旦外殼把真實原因翻譯成可執行的提示並放進 `Tool message` 頻道，Agent 下一輪就能自行修正策略。我在[給 Agent 透明有效的環境反饋](/zh-hant/blog/2026/12-transparent-agent-error-feedback/)一文中記錄過一次真實的 384k Token 爆上限案例。

### 4. 以原始歷史、漸進式揭露與 Code Mode 構成的記憶系統

如果你希望 Agent 準確模仿人類習慣，**千萬不要用有損的 LLM 摘要或臆測性的圖譜覆寫來破壞原始歷史**。把原始紀錄完整留存，並用乾淨的檢索方式取用它。

<figure class="fig">
<img src="/images/agent-automation-workflow-vision/fig03-progressive-memory.zh-hant.svg" alt="Raw-RAG 與漸進式揭露記憶流程圖：原始不可變歷史切片索引、透過 Code Mode 沙盒先搜尋標題與短片段、需要時再展開完整紀錄" width="600" height="760" loading="lazy" />
<figcaption>FIG 03 // 結合不可變原始歷史、漸進式揭露（先看標題與短摘要，按需展開原文）與 pydantic/monty 次毫秒級 Code Mode 篩選的記憶管線。</figcaption>
</figure>

保留原始證據的實證優勢非常驚人。在 *Is Complex Agentic Memory Always Needed? Naive RAG Is Stronger Than We Thought*（`arXiv:2610.30755v1`）中，一個極為單純的 **`Raw-RAG`** 基線——直接對附帶時間戳的原始對話以 **256 Token 視窗（32 Token 重疊）** 建立扁平索引，先以餘弦相似度取出 **top 128**，再用 Cross-Encoder Reranker 重排取 **top 15**——在多項基準測試中勝過許多複雜的 Agent 記憶系統：

| 基準測試 / 指標（`arXiv:2610.30755v1`） | `Raw-RAG` 結果 | 對比與脈絡 |
|---|---|---|
| **總體排名** | **7 項設定中拿下 6 項第一** | 領先最強對比 Agent 記憶系統 **+0.13 至 +5.53 分** |
| **LoCoMo（GPT-4o-mini）** | **89.07%** | 勝過 MemMachine（`88.12%`）、EverMemOS（`86.76%`）、Full-context（`72.30%`）、Mem0（`66.88%`） |
| **LoCoMo（GPT-4.1-mini）** | **93.70%** | 勝過 EverMemOS（`93.05%`）、MemMachine（`91.69%`）、Full-context（`80.60%`）、Mem0（`64.20%`） |
| **LongMemEval（GPT-4.1-mini）** | **87.53%** | 勝過 Memora（`87.40%`）、EMem（`83.00%`）、EverMemOS（`83.00%`）、Full-context（`65.60%`） |
| **Mem0 記憶覆寫稽核（LoCoMo）** | **69.42%**（關閉覆寫） vs. **67.36%**（完整政策） | 關閉記憶覆寫反而讓正確率提升 **+2.06 分**（開放領域 `+6.94`、時序 `+3.32`） |
| **證據覆蓋率（Evidence Coverage）** | **45.29%**（MemoryAgentBench）/ **76.35%**（MEME） | 為所有受測系統最高；原始證據完整保留答案值與推導路徑 |
| **MEME 切片速度（10 回合、110 題）** | **305.91 秒** | 比次快系統快 **5.1×**，比 EverMemOS 快 **30.4×** |
| **MemoryAgentBench（11 個來源）** | **12 分鐘** | 對比複雜記憶系統的 **2.9–8.8 小時** 與 **21.6–109.3M LLM Token** |
| **BEAM-1M 索引建置（近 1M Token）** | **0.33 小時**（約 20 分鐘） | 對比 MemOS（**3.25 小時**）與 Memora（**26.95 小時**） |

在日常實務裡，有兩個技巧能讓原始歷史更好用：

- **漸進式揭露（Progressive Disclosure）：** 不要在第一次查詢就把 50,000 Token 的原始日誌倒進 Context Window。先搜尋並呈現**標題與短摘要片段**，讓 Agent 判斷相關性後，再**按需展開完整原始紀錄**。這能保持活躍視窗清爽，同時在磁碟上保有 100% 的證據。
- **透過 `pydantic/monty` 實現廣泛可篩選的 Code Mode 搜尋：** 不要把檢索鎖死在僵化的單次關鍵字工具裡，而是讓 Agent 在安全沙盒中撰寫簡短的 Python 腳本直接過濾、聚合原始歷史。[`pydantic/monty`](https://github.com/pydantic/monty) 是以 Rust 撰寫、MIT 授權的極簡 Python 沙盒，專為 AI 產生的程式碼設計。在官方基準測試（建立新沙盒＋執行 10 次 REPL 指令）中，OSS Monty 綜合延遲僅 **1.20 ms**（啟動 `0.80 ms` + 執行 `0.40 ms`），遠快於遠端 Agent Sandboxes（**150 ms**）、本地 WASI `wasmtime`（**200 ms**）、本地 Docker（**900 ms**）、遠端沙盒服務（**1,900 ms**）與 Deno 中的 Pyodide（**2,700 ms**）。在接近 1 毫秒的循環裡，跨日期關聯、正規表達式掃描與頻率統計都幾乎零等待。

### 5. 模仿優先的提示策略（Imitation-First Prompting）

System Prompt 不該試圖用文字窮舉所有邊界情況，而應確立清楚的**模仿優先規範**：

- 明確要求 Agent 在提案或執行修改前，**先參考過往範例與人類慣例**。
- 當遇到模糊地帶或找不到完全一致的前例時，要求 Agent **根據最接近的歷史範例做出合理逼近**（並在選擇題提案或摘要中標明假設），而不是留下空白缺口或卡在空泛的反問裡。

## 3. 系統架構總覽

| 設計支柱 | 系統元件 | 避免的失敗模式 | 主要證據與參考 |
|---|---|---|---|
| **雙向透明** | 即時／近即時 UI + 暫停／中斷／編輯控制 | 黑箱背景執行；人類的修正被過期的 Agent 狀態靜默覆蓋 | 人機協作（HITL）即時控制 |
| **雙向透明** | 透明的工具呼叫反饋 | 遇到晦澀供應商錯誤（`API_ERR_400`、Token 上限）後的盲目重試死循環 | [給 Agent 透明有效的環境反饋](/zh-hant/blog/2026/12-transparent-agent-error-feedback/) |
| **模仿優於猜測** | 原始歷史 + 漸進式揭露 + Code Mode（`pydantic/monty`） | 有損 LLM 摘要；記憶覆寫導致資訊流失；索引過慢；上下文膨脹 | [`arXiv:2610.30755`](https://arxiv.org/abs/2610.30755)；[`pydantic/monty`](https://github.com/pydantic/monty) |
| **模仿優於猜測** | 模仿優先的系統提示詞 | 忽略團隊命名、語氣與慣例的罐頭式「AI 預設輸出」 | 以人類歷史操作作為即時 Few-shot 示範 |
| **選擇題大於申論題** | 流暢極簡的 Agent Loop 與極簡 Tool（`Freehand` 風格） | 過度設計的外殼框架束縛前沿推理；高昂慢速的多工具開銷 | [`arXiv:2612.02442`](https://arxiv.org/abs/2612.02442)；[*The Bitter Lesson*](http://www.incompleteideas.net/IncIdeas/BitterLesson.html) |

## 4. 本站相關延伸閱讀

如果你想深入了解這套架構中個別元件的實驗與基準數據，可以繼續閱讀以下文章：

- [Freehand 深度解析：當〈苦澀的教訓〉降臨 AI Agent 外殼（Harness）](/zh-hant/blog/2026/12-freehand-agent-harnesses/) — 剖析單一 `bash` 外殼設計與不同模型級距的權衡。
- [Raw History Is the Memory System：極簡 RAG 基線揭示的記憶真相](/zh-hant/blog/2026/11-raw-rag-memory-baseline/) — 深入檢視為何保留原始證據能擊敗複雜記憶管線。
- [Agent 對話記憶與線性歷史](/zh-hant/blog/2026/12-linear-agent-memory-history/) — 為何 `Message` 與 `Tool Message` 的線性時間軸更貼合模型直覺。
- [給 Agent 透明有效的環境反饋](/zh-hant/blog/2026/12-transparent-agent-error-feedback/) — 如何用翻譯後的工具訊息打破 384k Token 盲目重試死循環。
- [Pydantic Monty 與 Code Mode 深度解析](/zh-hant/blog/2026/12-pydantic-monty-code-mode/) — 次毫秒級 Rust Python 沙盒與 1-Tool `run_code` 設計評測。
- [Apsor Archive：為家族記憶而生的自架私有圖書館](/zh-hant/blog/2026/12-apsor-archive/) — 圍繞可讀歷史與人機協作整理的真實自架專案。
- [工具只要一個，就能涵蓋所有功能](/zh-hant/blog/2026/12-one-tool-agent-design/) — Apsor Archive 中極簡統一工具介面的實戰經驗。

## 5. 關鍵術語與縮寫名詞表

- **Agent Loop：** 模型觀察上下文、決定動作（或工具呼叫）、執行、讀取結果並決定下一步的循環流程，直到任務完成。
- **Agent Harness（Agent 外殼）：** 包裹在 LLM 外層的執行環境，包含系統提示詞、工具定義、執行沙盒、逾時規則、上下文壓縮與錯誤處理。
- **Minimal Tool（極簡 Tool）：** 只向 Agent 暴露最小且可組合的工具介面（例如單一 `run_code` 或統一執行原語），而非數十個死板的窄化 JSON Schema，藉此降低提示開銷並保留模型推理自由。
- **CLI（Command-Line Interface，命令列介面）：** 透過文字指令（如 `bash`）執行程式、檢視檔案並用管線與腳本串接工具的介面。
- **UI（User Interface，使用者介面）/ GUI（Graphical User Interface，圖形使用者介面）：** 讓人類檢視狀態、閱讀日誌與發出控制指令（如暫停、中斷、修改）的操作層；GUI 以視窗、按鈕與面板呈現，而非僅靠純文字指令。
- **LLM（Large Language Model，大型語言模型）：** 經過大量語料訓練的基礎模型，能理解指令、進行上下文推理並生成文字或工具呼叫。
- **API（Application Programming Interface，應用程式介面）：** 讓不同軟體元件（例如 Agent 外殼與模型供應商端點）交換請求、回應與錯誤代碼的結構化介面。
- **RAG / `Raw-RAG`：** *Retrieval-Augmented Generation*（檢索增強生成）。`Raw-RAG` 直接索引未經改寫的原始紀錄（不做 LLM 摘要或圖譜覆寫），於查詢時檢索最相關片段。
- **Cross-Encoder Reranker：** 一種重排模型，能同時讀取「問題」與「候選片段」來精準計算相關度，通常用於快速向量搜尋之後的第二階段精排。
- **Progressive Disclosure（漸進式揭露）：** 分階段呈現資訊的做法——先顯示輕量的標題與短摘要，待 Agent 確認需要後才載入完整原始紀錄。
- **Code Mode：** 讓 Agent 直接撰寫並執行簡短程式碼（例如 Python 過濾腳本）來操作資料與工具，而非受限於數十個死板的 JSON Tool Schema。
- **REPL（Read-Eval-Print Loop）：** 互動式讀取－求值－輸出迴圈；可保留變數與執行狀態，避免每次指令都重新啟動環境。
- **WASI（WebAssembly System Interface）：** 一種可攜且基於權限能力的 WebAssembly 系統沙盒介面（例如 `wasmtime`）。
- **Human-in-the-Loop（HITL，人機協作）：** 讓開發者或使用者在關鍵節點持續能觀察、核准、中斷、修正與引導自動化 AI 行為的工作流設計。
- **Bitter Lesson（苦澀的教訓）：** Rich Sutton 於 2019 年提出的經典論點：長期來看，能隨算力擴展的通用方法，表現會大幅勝過人類手工編碼的領域規則。
- **LoCoMo：** 評估長週期多回合對話記憶的基準測試，涵蓋單跳、多跳、時序與開放領域問題。
- **LongMemEval：** 測試超長互動對話歷史記憶能力的基準測試，包含資訊抽取、狀態更新與時序推理。
- **MEME：** 同時量測「證據覆蓋率（是否找回原始依據）」與「條件利用率（找到後能否答對）」的記憶基準測試。
- **MemoryAgentBench：** 橫跨多種真實任務與無衝突資料來源，評估 Agent 記憶正確率、覆蓋率與執行耗時的綜合基準測試。
- **BEAM-1M：** 包含 1,710 則訊息、規模接近 100 萬 Token 的長距離對話測試集，用於衡量記憶索引建置速度。
- **`pp`（percentage points，百分點）：** 兩個百分比之間的算術差值（例如從 `50.0%` 升至 `55.1%` 為 `+5.1 pp`，而非相對增幅 `+5.1%`）。
- **JSON（JavaScript Object Notation）：** 輕量且易讀的結構化文字資料交換格式，常用於 `transcript.json` 與工具負載。

<p class="mfig-source-note"><strong>完整原始來源連結：</strong> <a href="https://arxiv.org/abs/2612.02442" target="_blank" rel="noopener noreferrer">Freehand: The Bitter Lesson Comes to Agent Harnesses (arXiv:2612.02442)</a> · <a href="https://arxiv.org/abs/2610.30755" target="_blank" rel="noopener noreferrer">Is Complex Agentic Memory Always Needed? Naive RAG Is Stronger Than We Thought (arXiv:2610.30755)</a> · <a href="http://www.incompleteideas.net/IncIdeas/BitterLesson.html" target="_blank" rel="noopener noreferrer">The Bitter Lesson (Rich Sutton, 2019)</a> · <a href="https://github.com/pydantic/monty" target="_blank" rel="noopener noreferrer">pydantic/monty (GitHub)</a> · <a href="https://pydantic.dev/docs/monty/get-started/" target="_blank" rel="noopener noreferrer">Pydantic Monty Get Started Docs</a></p>
