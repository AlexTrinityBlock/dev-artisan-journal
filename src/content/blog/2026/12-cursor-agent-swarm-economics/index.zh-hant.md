---
title: "品質不打折、成本狂省近 8 倍：Cursor 如何用「大小模型混編蜂群」重寫 SQLite？"
description: "用白話拆解 Cursor 2026 年 7 月工程部落格《Agent swarms and the new model economics》：如何透過「規劃者與執行者」樹狀分工、每秒 1,000 次提交的自研版控、五大交通管制修復，讓 AI 蜂群從零用 Rust 重寫 SQLite，並將成本從 10,565 美元壓低到 1,339 美元。"
pubDate: 2026-12-10T16:13:59+01:00
category: "AI Engineering"
tags: ["ai-agents", "agent-swarms", "cursor", "model-economics", "multi-agent"]
keywords: ["Cursor Agent Swarms", "多 Agent 系統", "Planner-Worker 架構", "AI 編程成本經濟學", "模型路由", "Token 最佳化", "Agentic AI", "LLMOps", "AI 工程師", "Agent 系統架構"]
featured: false
author: "Alex Trinity"
readTime: "9 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "Cursor AI 代理蜂群架構與模型經濟學封面圖：由高階規劃者搭配平價執行者，將 Rust 重寫 SQLite 的成本從 10,565 美元降至 1,339 美元"
---

# 品質不打折、成本狂省近 8 倍：Cursor 如何用「大小模型混編蜂群」重寫 SQLite？

想像一下，你交給一組 AI 寫程式團隊一本 **835 頁的技術手冊**，對它們說：「請用 Rust 從零打造出這整套資料庫引擎——沒有原始碼、沒有測試集、不能看 SQLite 執行檔，也不能連上網。」2026 年初，當 Cursor 嘗試讓數百個 AI 代理一起協作開發時，代理們多半在互踩腳步、彼此覆蓋程式碼。但到了 2026 年 7 月，經過重新設計的 **Agent Swarm（代理蜂群）** 不僅在 SQLite 測試集中拿下 **100% 通過率**，還揭示了一條驚人的經濟法則：只要把貴的模型和便宜的模型配對分工，就能在不犧牲品質的前提下，把帳單狂砍近 **8 倍**。

<p class="mfig-source-note"><strong>原文與原始連結：</strong> <a href="https://cursor.com/blog/agent-swarm-model-economics" target="_blank" rel="noopener noreferrer">Agent swarms and the new model economics</a>（Wilson Lin — Cursor Blog，2026 年 7 月 20 日）· 公開成果程式碼庫：<a href="https://github.com/cursor/minisqlite" target="_blank" rel="noopener noreferrer">github.com/cursor/minisqlite</a></p>

在這篇於 2026 年 7 月發表的工程長文中，Cursor 研究員 Wilson Lin 完整公開了數百個 AI 代理高速協作時會出現哪些災難、團隊如何在自研版本控制系統中打造五大「交通管制」機制，以及為什麼讓頂尖模型只負責畫藍圖、讓平價模型負責搬磚，能用 **$1,339 美元** 做出與 **$10,565 美元** 完全同等級的 100% 成果。

## 1. 樹與葉的分工：總建築師 vs. 施工隊

想一想大型建築是怎麼蓋出來的。如果只找一位工人，要他腦中記著整座城市的都市計畫總圖，**同時**親手砌好每一塊磚，他遲早會忘記設計圖，或者手滑摔破磚塊。單一 AI 代理在處理大型軟體專案時，面臨的正是完全一樣的瓶頸。

當單一 AI 代理獨自承擔龐大任務時，它必須自己走完整棵任務樹——在同一時間把「宏觀目標」、「目前所在位置」與「底層程式碼細節」全部塞進工作記憶（**Context，上下文**）裡。這正是長程單一代理容易「走鐘（drift）」的原因：它們要嘛專注於眼前的小 Bug 卻忘了整體架構，要嘛死守大方向卻把局部程式寫得粗糙不堪。

Cursor 的代理蜂群把所有代理嚴格拆成兩種樹狀角色：

- **規劃者（Planners，總建築師）：** 由最聰明的頂尖前沿模型擔任，負責把大目標拆解成小任務，並拍板架構設計決策。它們**絕對不寫實作程式碼**，因此記憶空間不會被繁瑣的底層細節塞滿。
- **執行者（Workers，施工隊）：** 由速度更快、價格便宜許多的模型擔任，一次只專心完成一個狹窄的「葉節點」任務。它們**絕對不規劃全局**，因此可以把 100% 的記憶力都用來把分配到的那一塊蓋得乾淨漂亮。

<figure class="mfig-frame">
<img src="/images/cursor-agent-swarm-economics/fig04-architect-and-builders.zh-hant.svg" width="960" height="450" alt="對比圖：單一過載的 AI 代理必須同時扛起藍圖與砌磚，而 Cursor 的規劃者與執行者樹狀分工讓總建築師維持乾淨藍圖、施工隊專注葉節點任務" loading="lazy" />
<figcaption>FIG 01 // 總建築師 vs. 施工隊：將規劃與執行徹底隔離，能讓每個代理的工作記憶保持清爽，避免單一代理跑久了就忘記全局的毛病。</figcaption>
</figure>

Cursor 指出，這種架構真正強大的地方在於**上下文效率（context efficiency）**，而不只是「同時平行跑很多代理」——這也是為什麼就算只是中等規模的任務，樹狀分工依然能顯著提升表現。這也呼應了經濟學家 Ronald Coase 著名的「企業理論」：因為協調成本的成長速度永遠快過工作本身，組織自然會演變成有邊界、分層級的單位，而不是讓每個人同時跟所有人對話。

## 2. 每秒 1,000 次提交的城市交通管制

2026 年稍早，Cursor 用來概念驗證的瀏覽器開發蜂群跑在 **Git** 上，最高峰大約是**每小時 1,000 次提交（commits/hour）**。像 Git 與 Rust 的 Cargo 這類傳統工具都依賴粗粒度的鎖（coarse locks）來控制並行——對單一人類開發者很夠用，但對數百個同時改程式的 AI 代理來說，簡直是高速公路大塞車。

為了徹底打通瓶頸，Cursor 從零打造了一套**自研版本控制系統（Custom VCS）**。新系統的峰值吞吐量高達**每秒約 1,000 次提交（commits/sec）**——足足暴增了 3,600 倍。

但速度本身會帶來可怕的新問題。如果沒有紅綠燈，每秒 1,000 輛車同時衝進同一個路口，只會瞬間癱瘓。在每秒 1,000 次提交的極限節奏下，Cursor 撞上了人類團隊極少遇到的**五大協調失效模式**，並為每一種打造了專屬的「交通管制」解方：

1. **腦裂設計（Split-brain design）→ 互不重疊的子樹：** 兩個彼此不知道對方存在的規劃者，在程式碼不同角落把同一個概念實作成兩套互不相容的系統。*解法：* 強制規劃者親自拍板設計決策、不得下放，並確保分派出去的子樹不會重複決定同一個問題。
2. **規劃者互相拉扯（Contention）→ 共用設計文件 + 協調器：** 兩個規劃者*知道*彼此存在，卻在同一個檔案上反覆來回修改、互不相讓。*解法：* 讓代理把決策寫進共用設計文件，程式碼則帶有可編譯檢查的文件引用；一旦出現矛盾，由協調器（reconciler）合併文件並透過引用自動將決議傳播到下游。
3. **合併衝突（Merge conflicts）→ 中立第三方合併代理：** 執行者代理很不擅長解決檔案碰撞；放著不管的話，它們不是直接覆蓋隊友的心血，就是乾脆放棄自己的修改。*解法：* 導入中立的第三方合併代理，像公正的交通警察（或 merge queue）一樣代表各方高效解衝突。
4. **巨無霸檔案（Megafiles）→ 舉報、封鎖並拆解：** 熱門檔案會吸引幾十個代理各塞一點程式碼，最後膨脹成又大又慢、人人都在撞車的巨無霸檔案。*解法：* 讓執行者可以舉報過胖的檔案；系統隨即封鎖該檔案的新提交，並派外部代理將它拆成多個小模組。
5. **僵化不敢改（Ossification）→ 授權「刻意破壞」：** 代理從人類程式碼庫學到「別亂動核心基礎設施」，就算核心已經有錯也不敢改。*解法：* Cursor 授權代理在必要時對核心做精準修補並留下解釋註解；編譯器會讓所有依賴舊設計的下游模組報錯，其他代理撞到編譯錯誤時只要讀懂註解，就能自動跟著更新。

<figure class="mfig-frame">
<img src="/images/cursor-agent-swarm-economics/fig05-traffic-control-fixes.zh-hant.svg" width="960" height="480" alt="圖解 Cursor 在每秒 1,000 次提交下的五大交通管制修復：互不重疊子樹、共用設計文件、中立合併代理、巨無霸檔案拆解與授權刻意破壞" loading="lazy" />
<figcaption>FIG 02 // 每秒 1,000 次提交的城市交通管制：圍繞 Cursor 自研版控系統打造的五大協調機制，專治死鎖、重複設計與過胖檔案。</figcaption>
</figure>

### 審查透鏡與讓代理留筆記（Stigmergy）

為了避免小錯誤滾雪球變成地基裂縫，Cursor 還疊加了多層**去相關審查透鏡（decorrelated review lenses）**——讓不同模型、不同性格的審查代理，分別只看完整對話紀錄、只看產出、或只看程式碼庫。就像自駕車靠多個不完美感測器疊加出高可靠度一樣，低成本的審查能把問題消滅在萌芽階段。

此外，Cursor 還借鏡螞蟻與白蟻的**間接協作（Stigmergy）**：不靠彼此聊天，而是透過改變共用環境來協調下一位同伴。團隊為代理建立了一個由代理自己維護的共用資料夾，稱為 **Field Guide（實戰指南）**，其中的 `index.md`（設有嚴格行數預算）會在每個代理啟動時自動注入。因為模型權重是凍結的，代理只要把「意外踩到的坑」寫進指南，下一位代理的探索路徑就能大幅縮短。

## 3. SQLite 實驗：把 835 頁純文字手冊變成可運作的 Rust 引擎

為了證明新版蜂群不只是「跑得快」，而是真的「做得好」，Cursor 給新舊兩版蜂群出了一道完全相同的地獄級考題：**只看 835 頁的 SQLite 官方手冊，用 Rust 從零實作整套資料庫**——沒有任何現成原始碼、沒有測試集、沒有 SQLite 執行檔，也不能連網。

系統進度透過 **`sqllogictest`** 評分，這是 SQLite 官方用來驗證不同資料庫引擎查詢結果是否一致的龐大測試集，內含數百萬條已知正解的查詢。最關鍵的是，蜂群從頭到尾都不知道 `sqllogictest` 的存在，Cursor 事後也人工審查程式碼，確認沒有任何作弊或投機取巧。

把 **Grok 4.5** 跑在舊版與新版框架上做對比，立刻看得出「盲目快跑」與「有效推進」的巨大差別：

| 指標（Grok 4.5 實測） | 舊版蜂群框架 | 新版蜂群框架 |
| :--- | :--- | :--- |
| **提交節奏** | 2 小時內瘋狂提交 68,000 次（70 倍速，多為無效空轉） | 節奏冷靜約 70 倍，每次提交皆有實質推進 |
| **合併衝突數** | 累積超過 70,000 次衝突（未滿 2 小時即被迫暫停） | 跑滿 4 小時仍低於 1,000 次衝突 |
| **衝突最熱單一檔案** | 單檔高達 7,771 次衝突，被 1,173 個不同代理改過 | 最多衝突的檔案僅 47 次 |
| **Rust Crate 膨脹** | 失控長出 54 個 crates（含 3 套各自為政的 SQL 套件） | 早期即穩定收斂在 9 個 crates |
| **4 小時測試成績** | 第 2 小時前即失控暫停 | 4 小時達 80%（最終所有新組態皆達 100%） |

在 4 小時截斷點上，所有新版混編組態都拿下了 **73% 到 85%** 的成績（舊版僅 **11% 到 77%**），而且**每一個新版組態最終都通過了 100% 測試集**。

更驚人的是程式碼的精簡度。新版蜂群寫出來的引擎不再充滿重複造輪子的垃圾碼，而是大幅瘦身：

<figure class="mfig-frame">
<img src="/images/cursor-agent-swarm-economics/fig03-loc-comparison-official.avif" width="1200" height="825" alt="Cursor 官方圖表：比較 Fable 5 與 Opus 組合在舊版與新版蜂群框架下的引擎程式碼行數差異" loading="lazy" />
<figcaption>FIG 03 // 程式碼精簡度（來源：Cursor Blog — "Agent swarms and the new model economics"）：Fable 5 組合從舊版 64,305 行降至新版 9,908 行（同為 100% 通過）；Opus 組合則從 19,013 行（97%）降至 4,645 行（100%）。</figcaption>
</figure>

## 4. 模型經濟學：只付錢請總建築師畫藍圖

對所有要付 AI API 帳單的團隊來說，接下來才是最關鍵的發現。在 Cursor 測試的四種模型配置中——**GPT-5.5 單打**、**Grok 4.5 單打**、**Opus 4.8 + Composer 2.5**，以及 **Fable 5 + Composer 2.5**——每一組新版蜂群都拿到了完全相同的 **100% 通過率**，但總花費卻相差將近 **8 倍**。

<figure class="mfig-frame">
<img src="/images/cursor-agent-swarm-economics/fig01-cost-by-model-mix-official.avif" width="1200" height="950" alt="Cursor 官方圖表：比較不同模型組合的總建置成本，從 Opus 4.8 + Composer 2.5 的 1,339 美元到 GPT-5.5 單打的 10,565 美元" loading="lazy" />
<figcaption>FIG 04 // 各模型組合總成本（來源：Cursor Blog — "Agent swarms and the new model economics"）：所有新版配置在 sqllogictest 皆達 100% 通過率，但成本從 $1,339（Opus 4.8 規劃者 + Composer 2.5 執行者）橫跨至 $10,565（GPT-5.5 單打）。</figcaption>
</figure>

為什麼價差會大到這種程度？關鍵在於 Token 究竟燒在哪裡。在每一場實驗中，**執行者消耗了至少 69% 的總 Token，而且在多數實驗中超過 90%**。

<figure class="mfig-frame">
<img src="/images/cursor-agent-swarm-economics/fig02-tokens-planner-vs-worker-official.avif" width="1200" height="950" alt="Cursor 官方圖表：顯示規劃者與執行者在各次實驗中的 Token 佔比，執行者佔 69% 至 90% 以上" loading="lazy" />
<figcaption>FIG 05 // Token 佔比分布（來源：Cursor Blog — "Agent swarms and the new model economics"）：執行者承擔了絕大多數的 Token（≥69%，多數場次 >90%），規劃者只佔極小比例。</figcaption>
</figure>

這就像請普立茲克獎建築大師來蓋房子：你願意付高薪請大師畫出清晰無誤的施工藍圖，但你**絕對不會**付大師的時薪去搬水泥、釘 90% 的釘子。

一旦頂尖規劃者把模糊需求收斂成清楚、明確的施工指令，便宜又快速的執行者就能穩穩照單施工：

- **GPT-5.5 單打（規劃 + 執行）：** 總花費 **$10,565 美元**——光執行者部分就燒掉 **$9,373 美元**。
- **Opus 4.8（規劃）+ Composer 2.5（執行）：** 總花費僅 **$1,339 美元**，卻拿到完全一樣的 **100% 通過率**。其中 Opus 只用極少 Token 就佔了約三分之二費用，而**整支 Composer 2.5 執行者大軍總共只花了 $411 美元**。

<figure class="mfig-frame">
<img src="/images/cursor-agent-swarm-economics/fig06-model-economics-bill.zh-hant.svg" width="960" height="440" alt="帳單拆解圖：對比 GPT-5.5 單打總計 10,565 美元（執行者佔 9,373 美元）與 Opus 4.8 規劃者搭配 Composer 2.5 執行者總計 1,339 美元（執行者僅 411 美元）" loading="lazy" />
<figcaption>FIG 06 // 只付錢請總建築師畫藍圖：讓前沿規劃者（Opus 4.8）搭配高速平價執行者（Composer 2.5），將執行者費用從 $9,373 砍到 $411，總成本從 $10,565 降至 $1,339。</figcaption>
</figure>

Cursor 也分享了一個有趣的細節：在 **Fable 5 + Composer 2.5** 的混合實驗中，儘管 Fable 5 單價大約是 Opus 4.8 的兩倍，但因為它用到的規劃 Token 少得多，規劃帳單反而略低；可是 Fable 5 的執行者卻多燒了好幾倍的 Token，導致整場實驗反而貴上不少。這說明好的規劃不只是「寫得短」，而是要寫得讓執行者少走冤枉路。

## 5. 規格即提示詞：把意圖編譯成程式碼

回顧 AI 寫程式工具的演進，每一次躍遷都在拉高工程師工作的抽象層級：
1. **自動補全（Autocomplete）** 一次處理一行程式。
2. **早期對話模型** 一次處理一個程式區塊。
3. **單一寫程式代理** 一次處理一個檔案或一項功能。
4. **代理蜂群（Agent Swarms）** 讓整份**規格書（Spec）**直接成為提示詞。

Cursor 將這套蜂群比喻為**機率式編譯器（probabilistic compiler）**：傳統編譯器把人類可讀的原始碼一步步降階成機器碼，而代理蜂群則把 835 頁的純文字規格一步步降階成任務樹，再落實成可執行的 Rust 程式碼。差別只在於傳統編譯器每一步都嚴格保真，而蜂群每一步都是機率性的——Cursor 這套系統裡的所有設計（樹狀分工、每秒 1,000 次提交的自研版控、五大交通管制修復、多層審查與 Field Guide），全都是為了把「意圖到程式碼」的失真降到最低。

如果你想親自檢視這套蜂群的產出品質，Cursor 已經把 Opus 4.8 單打產出的 SQLite 程式碼公開在 GitHub：[`minisqlite`](https://github.com/cursor/minisqlite)。

<p class="mfig-source-note"><strong>延伸閱讀與資料來源：</strong> <a href="https://cursor.com/blog/agent-swarm-model-economics" target="_blank" rel="noopener noreferrer">Agent swarms and the new model economics</a>（Wilson Lin — Cursor Blog，2026 年 7 月 20 日）· <a href="https://github.com/cursor/minisqlite" target="_blank" rel="noopener noreferrer">GitHub：cursor/minisqlite</a></p>
