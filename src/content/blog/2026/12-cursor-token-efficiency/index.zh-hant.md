---
title: "不降品質卻省下 7% Token 費用：Cursor 如何替長程 AI Agent 瘦身？"
description: "用白話拆解 Cursor 2026 年 9 月工程部落格《Improved token efficiency for longer agent runs》：如何透過精簡系統提示詞 66%、工具延遲載入、GPT-5.6 明確快取斷點、每 10 行標記行號與節制子代理，在不犧牲品質下替使用者省下 7% Token 成本。"
pubDate: 2026-12-10T15:58:00+01:00
category: "AI Engineering"
tags: ["ai-agents", "cursor", "token-efficiency", "prompt-caching", "llm-harness"]
keywords: ["Cursor Token 效率最佳化", "Prompt Caching", "GPT-5.6 快取斷點", "Agent Harness", "Token 最佳化", "Context Engineering", "KV Cache", "LLMOps", "AI 工程師", "Coding Agents"]
featured: false
author: "Alex Trinity"
readTime: "7 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "Cursor AI 代理框架 Token 效率最佳化封面圖：涵蓋系統提示詞瘦身、動態工具載入、快取斷點、檔案讀取壓縮與子代理策略"
---

# 不降品質卻省下 7% Token 費用：Cursor 如何替長程 AI Agent 瘦身？

當你請 AI 寫程式代理（Coding Agent）修一個 Bug 或開發新功能時，它並不是只讀一次你的指令就回答。在任務推進的**每一個步驟**——讀檔案、跑測試、改一行程式、看執行結果——包裹在模型外層的控制軟體（稱為 **Agent Harness，代理框架**）都必須把整套規則書、工具清單、工作區設定與越來越長的對話紀錄，重新送給 AI 模型讀一遍。

<p class="mfig-source-note"><strong>原文與原始連結：</strong> <a href="https://cursor.com/blog/improved-token-efficiency" target="_blank" rel="noopener noreferrer">Improved token efficiency for longer agent runs</a>（Jediah Katz, Connor O'Keefe &amp; Calvin Yee — Cursor Blog，2026 年 9 月 23 日）</p>

這聽起來就像廚師每次切一根紅蘿蔔前，都要把 100 頁的廚房手冊從頭念一遍——事實上正是如此。隨著 AI 代理承接越來越長、多步驟的複雜任務，這些反覆重送的文字片段（以 **Token** 為計費單位）悄悄成為帳單上最龐大的開銷之一。

在 2026 年 9 月發表的工程部落格中，Cursor 工程師 Jediah Katz、Connor O'Keefe 與 Calvin Yee 公開了他們替代理框架「減脂」的五大實戰手法。透過調整請求組裝、快取重用與任務委派方式，Cursor **在不降低代理品質的前提下，替使用者減少了 7% 的 Token 成本**。更棒的是，這五招背後的直覺非常生活化，不需要任何機器學習背景也能秒懂。

## 為什麼跑得越久，AI 代理燒掉的 Token 越多？

你可以把大型語言模型想成一位技藝高超、但每回合之間沒有長期記憶的廚師。每當你請他做下一步，**代理框架**就必須遞上一塊寫滿資訊的點菜單，裡面包含四層內容：

1. **系統指令（System Instructions）**：廚房規則與安全護欄
2. **工具定義（Tool Definitions）**：代理可以使用的器具目錄（從讀檔、搜尋到上網查資料）
3. **環境與使用者設定（Setup）**：你的專案規則、啟用的技能（Skills）與本機環境資訊
4. **目前為止的對話紀錄**：這場工作階段中所有讀過的檔案、跑過的指令與回覆

如果只是一問一答的小問題，前面那包固定資料幾乎微不足道。但換成一場來回 30 輪的除錯長跑，代理每跑一輪都要把這整包資料——加上不斷膨脹的對話紀錄——重新搬運一次。只要開頭多了一點冗贅，就會被乘上數十倍。

## 一、替背包減重：精簡系統提示詞與「用時再載入」工具

Cursor 最大的兩筆省錢戰果，來自重新檢視「代理每次出門到底需要帶什麼」。與其每次去超商買瓶牛奶都扛著整箱專業電動工具外加一本 100 頁《不准碰熱爐子》手冊，不如換上輕便小背包。

### 系統提示詞瘦身約 66%

早期的語言模型需要非常囉唆、嚴厲的防呆規範——寫滿「絕對不要做這件事」、「你必須…」、「重要提醒」等條文，才能避免模型吐出超長雜湊碼、二進位亂碼或在程式碼裡亂塞 Emoji。

隨著新一代模型能力提升，Cursor 發現多數嚴苛禁令已經是多此一舉：現在只要清楚定義工具的行為方式，跨模型家族都能乖乖配合。團隊大膽刪去冗餘規則，並透過**真實線上流量的 A/B 測試**驗證效果（而不只依賴偏重「難題」的評測基準，因為那不代表日常使用分布），最終將系統提示詞精簡了約 **66%**。

### 內建工具改為「需要時才載入」（靜態描述 Token 省下 60%）

這一年來，Cursor 代理新增了越來越多強大能力，例如背景終端機監控、雲端子代理與更穩定的網頁讀取等。每個功能都附帶一份文字說明（工具定義），過去每一次請求都得全部打包送出。但統計數據顯示，**多數內建工具在不到 20% 的對話中才會用到**。

今年稍早，Cursor 先把第三方 **MCP 工具**移入動態上下文——只在對話真的用到時才載入定義——結果在呼叫過 MCP 工具的階段中，**總 Token 消耗一口氣下降了 46.9%**。接著，團隊把完全相同的做法套用到自家內建工具上：

- **留在靜態上下文（每次必載）：** 高頻率的讀檔、搜尋、編輯與終端機工具，加上 `ask_question`（避免部分模型在沒看到定義時產生幻覺呼叫），以及特定流程必備的 `create_plan`（用於 Plan Mode）。
- **移至動態上下文（按需載入）：** 使用率低於兩成的進階專項工具。

經過追蹤成本、延遲、工具呼叫錯誤率與整體使用量的 A/B 測試後，這項調整**讓靜態上下文中的工具描述 Token 減少了 60%**。

<figure class="mfig-frame">
<img src="/images/cursor-token-efficiency/fig02-harness-diet.zh-hant.svg" width="960" height="440" alt="圖解比較 Cursor 調整前後的代理框架：系統提示詞瘦身約 66%，並將低頻內建工具改為動態載入，使靜態工具描述 Token 減少 60%" loading="lazy" />
<figcaption>圖 1 // 代理框架瘦身術：移除過時防呆條文使系統提示詞縮減約 66%；將高頻核心工具留在靜態上下文、低頻專項工具改為按需載入，則讓靜態工具描述 Token 減少 60%。</figcaption>
</figure>

## 二、把永久菜單護貝起來：明確快取斷點與「幽靈使用者訊息」

就算把開頭打包瘦身了，長程任務中每一輪還是會重送相同的前導內容。為了避免每次都按原價重讀一模一樣的文字，模型供應商提供了 **Prompt Caching（提示詞快取）**：只要請求開頭（前綴 Prefix）與上一輪相同，就能直接沿用算好的結果，享有大幅折扣。

但快取有個致命前提：**只要前面任何一個地方變動，後面的快取就會全部失效**。這就像餐廳把永久菜單護貝好，卻在第一頁正中間貼了一張每天手寫更換的「今日特餐」便利貼——結果每次換特餐，廚房都得把整本護貝菜單從頭重讀一遍。

<figure class="mfig-frame">
<img src="/images/cursor-token-efficiency/fig01-breakpoints-official.avif" width="1200" height="966" alt="Cursor 官方工程圖表：展示自 GPT-5.6 起支援的明確 Prompt 快取斷點架構" loading="lazy" />
<figcaption>圖 2 // 明確快取斷點（來源：Cursor 官方部落格《Improved token efficiency for longer agent runs》）：自 GPT-5.6 起，Cursor 在穩定層（工具與系統指令）之後設定明確的快取邊界，並將容易變動的階段設定移至邊界之後。</figcaption>
</figure>

在 **GPT-5.6** 之前，OpenAI API 會根據最新請求自動判定快取邊界，導致幾乎不會變動的工具與系統指令無法被乾淨地獨立鎖定。從 **GPT-5.6** 開始，OpenAI API 在預設隱式快取之外，也支援由客戶端標記**明確的快取斷點（Explicit Cache Breakpoints）**。Cursor 順勢做了一個聰明的順序調整：

1. **護貝穩定前綴：** 把極少變動的**工具定義**與**系統指令**放在最前方，緊接著放上明確的快取斷點。
2. **把變動設定移到便利貼上：** 依使用者與單次請求而異的內容——例如啟用的技能（Skills）、子代理清單與環境資訊——全部往後挪到快取斷點之後，裝進一則**「幽靈使用者訊息（Phantom User Message）」**裡。

如此一來，就算使用者切換專案或開關某個技能，最前方的護貝菜單依然紋絲不動，後續回合的快取命中率大幅提升，成功**讓冷快取未命中率（Cold Cache Miss Rate）降低了 20%**。

<figure class="mfig-frame">
<img src="/images/cursor-token-efficiency/fig03-cache-breakpoints.zh-hant.svg" width="960" height="450" alt="圖解說明 Cursor 如何將變動的技能、子代理與環境資訊移至明確快取斷點後的幽靈使用者訊息，讓冷快取未命中率降低 20%" loading="lazy" />
<figcaption>圖 3 // 穩定規則與單次脈絡分家：在工具與系統指令後方設定明確快取斷點，並將技能、子代理與環境資訊移入幽靈使用者訊息，使冷快取未命中率下降 20%。</figcaption>
</figure>

## 三、更聰明的樓梯標示與子代理紀律

把請求開頭整理得又輕又好快取之後，Cursor 接著把目光轉向代理「工作過程中」不斷累積的內容——特別是**讀取程式碼**與**委派子代理**。

### 讀檔改成「每 10 行標一次行號」（快取讀取 Token 省下 1.6%）

AI 模型自己數行數的能力其實不太好，但開發者又需要代理在解釋 Bug 時精準報出第幾行。因此，Cursor 的 `Read` 工具過去會在檔案的**每一行**前面都印上行號。

單一個行號大概只佔 **3 到 5 個 Token**，讀十幾行完全無感；可是一旦長程除錯讀進**數萬行程式碼**，這些密密麻麻的行號標籤就會變成可觀的負擔。

Cursor 的解法簡單得令人會心一笑：**改成每 10 行才標記一次行號**。就像大樓不會在每一級階梯上都貼標籤，而是在每 10 層或固定平台放樓層牌一樣，模型只需要從最近的 10 行標記往下數幾行，就能同樣精準地引用程式碼。這個小改動**讓快取讀取（Cache-read）Token 減少了 1.6%**，且品質零折損。

### 更節制地使用子代理（Subagents）

在長程任務中，代理可以把程式碼庫探索或子任務交給**子代理（Subagent）**執行。每位子代理都從一張全新的空白畫布（獨立的 Context Window）出發，完成後只回報摘要，讓主代理不必背負所有中間摸索的雜訊。

不過，派發子代理也有「協調稅（Coordination Tax）」：彼此不共享脈絡的代理可能會重複做工，或追逐已經不需要的方向。為此 Cursor 做了兩項收斂：

- **拿掉過度鼓勵探索子代理的提示詞：** 先前系統提示詞會強烈建議代理多用子代理來探索程式碼庫。隨著新模型在訓練與後訓練（Post-training）階段已自然學會何時該呼叫子代理，拿掉多餘的催促反而讓子代理使用更均衡。
- **收緊子代理切換模型的條件：** 雖然 Cursor 支援讓子代理切換不同模型（例如用高階模型規劃、較省錢的模型實作），團隊調整了工具參數規範，讓代理只在使用者或框架明確指示時才切換模型。

<figure class="mfig-frame">
<img src="/images/cursor-token-efficiency/fig04-read-and-subagents.zh-hant.svg" width="960" height="450" alt="圖解 Cursor 兩項執行期最佳化：Read 工具改為每 10 行標記行號以省下 1.6% 快取讀取 Token，以及移除強制探索提示以降低子代理協調稅" loading="lazy" />
<figcaption>圖 4 // 工作階段減負：Read 工具改為每 10 行標記行號，在保留精準程式碼引用的同時省下 1.6% 快取讀取 Token；移除強迫探索子代理的提示則減少了不必要的協調稅。</figcaption>
</figure>

## Cursor 五大代理框架最佳化總覽

| 最佳化層級 | 具體改動 | 實測成效 |
| --- | --- | --- |
| **系統提示詞** | 移除冗餘「不要 / 必須」規範，改以簡潔定義工具行為 | 系統提示詞縮減約 **66%** |
| **工具載入** | 高頻核心工具常駐靜態上下文，低頻內建工具（&lt;20% 使用率）改為按需載入 | 靜態工具描述 Token 減少 **60%**（先前 MCP 動態化省下 **46.9%**） |
| **提示詞快取** | 導入 GPT-5.6 明確快取斷點，將變動設定移入幽靈使用者訊息 | 冷快取未命中率降低 **20%** |
| **檔案讀取** | `Read` 工具由逐行標記改為每 10 行標記一次行號 | 快取讀取 Token 減少 **1.6%** |
| **子代理策略** | 移除過度鼓勵探索子代理的提示，收緊無指示下的模型切換 | 降低協調稅，共同貢獻整體 **7%** 成本下降 |

## 下一步：持續把經驗帶往 Grok Bot

Cursor 團隊強調，代理框架最佳化是一場持續循環：當未來模型在訓練過程中內化了更好的工作習慣，外層框架就能進一步卸下舊時代的輔助鷹架。目前 Cursor 也已著手將這套經驗導入 **Grok Bot**，持續打磨其專屬框架，讓使用者以最低成本完成最多工作。

對所有正在打造或使用 AI 代理的團隊來說，這篇文章給了一個非常清楚的啟示：**模型聰不聰明只決定了一半的勝負；你怎麼幫它打包背包、護貝菜單、標記樓梯，往往決定了它能用同樣的預算走多遠。**

<p class="mfig-source-note"><strong>原始文章來源：</strong> <a href="https://cursor.com/blog/improved-token-efficiency" target="_blank" rel="noopener noreferrer">Improved token efficiency for longer agent runs</a> — Jediah Katz, Connor O'Keefe &amp; Calvin Yee，Cursor Blog（2026 年 9 月 23 日）。</p>
