---
title: "拆解 Lauren Tan 的 7 層確定性代理工程"
description: "深度解析 SpaceXSI 工程師 Lauren Tan（@poteto）在 AI Engineer Code Summit 2026 的演講與 7 層確定性工程清單：月均 11,000 個 PR、0.5% 回滾率的真實數據與但書、效能取捨、Dune 兩道硬牆、砍掉 98% 註解與 70% Token 驗證轉向。"
pubDate: 2026-12-23
category: "AI Engineering"
tags: ["AI Agents", "Software Engineering", "Code Quality", "Static Analysis", "Formal Verification", "Cursor"]
keywords: ["Lauren Tan poteto", "All Code Is Slop Except Mine", "SpaceXSI Grok Bot", "確定性代理工程", "倒信任金字塔", "Poteto 金字塔", "7 層確定性工程", "AI 編碼代理自動合併", "月均 11000 PR", "PR 回滾率", "別再塞爆 AGENTS.md", "禁止 useEffect", "Electron Dune 框架邊界", "刪除程式碼註解 Lint 診斷", "AI 代理執行期驗證 CDP", "TLA+ Lean Bombadil", "pstack Cursor 外掛", "statechart 技能", "software factory 批評", "70% Token 驗證"]
author: "Alex Trinity"
featured: false
readTime: "15 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "Lauren Tan 在 AI Engineer Code Summit 2026 演講 All Code Is Slop (Except Mine) 的官方封面投影片"
---

# 所有程式碼都是垃圾（除了我的）：拆解 Lauren Tan 的 7 層確定性代理工程

當 AI 編碼代理發送 PR（Pull Request）的速度遠超人類逐行閱讀 diff 的極限時，傳統的人工程式碼審查就會悄悄失效。在 **AI Engineer Code Summit 2026** 上，任職於 **SpaceXSI** 的 Grok Bot 核心工程師 **Lauren Tan**（`@poteto`，同時也是 React Core 團隊成員，參與建置與維護 React Compiler，曾任職於 Meta、Netflix 與 Cursor）發表了一場 17 分鐘的犀利演講：**「All Code Is Slop (Except Mine)」**（結尾反轉笑點為 *「(except yours)」*）。她的核心論點不是 AI 寫不出真軟體，而是當生成成本逼近於零後，工程師的工作重心必須從「逐行審 diff」，轉向設計一套讓程式碼庫能自我約束的**確定性環境（deterministic environment）**。

本文綜合 Lauren Tan 的官方演講、投影片、2026 年 12 月 7 日 X 貼文清單以及開源 `pstack` Cursor 外掛；文中引用的 **XiaoHu.AI** 解説文章僅作為次要整理評論參考，嚴格區分 Lauren Tan 的原始數據與外部第三方統計。

<p class="mfig-source-note"><span class="mfig-source-label">原始與參考來源</span> <a href="https://ai.engineer/talks/O_zcc6Xl12g-all-code-is-slop-except-mine" target="_blank" rel="noopener noreferrer">All Code Is Slop (Except Mine) — Lauren Tan, SpaceXSI</a> · <a href="https://www.youtube.com/watch?v=O_zcc6Xl12g" target="_blank" rel="noopener noreferrer">All Code Is Slop (Except Mine)</a> · <a href="https://x.com/poteto/status/2130046873268334977" target="_blank" rel="noopener noreferrer">Lauren Tan (@poteto) on X: The 7-layer checklist beyond 'software factory'</a> · <a href="https://github.com/cursor/plugins/tree/main/pstack" target="_blank" rel="noopener noreferrer">cursor/plugins/tree/main/pstack</a> · <a href="https://github.com/antithesishq/bombadil" target="_blank" rel="noopener noreferrer">antithesishq/bombadil</a> · <a href="https://xiaohu.ai/en/article/lauren-tan-all-code-is-slop/" target="_blank" rel="noopener noreferrer">SpaceXSI's Lauren Tan (poteto): 11,000 PRs a Month, 0.5% Revert Rate, and 7 Layers of Deterministic Engineering</a></p>

---

## 1. 數據對照：新聞標題數字 vs. 官方投影片精確數據

外界最常轉述的標題是「**個人月均 ~3,000 個 PR**」、「**團隊月均 ~11,000 個 PR**」與「**回滾率 ~0.5%**」。官方投影片確實支撐了這些四捨五入後的量級，但也揭露了完整走勢與一項關鍵的統計但書。

| 指標 | 標題概數 | 官方投影片／演講精確數據 | 補充說明與但書 |
| :--- | :--- | :--- | :--- |
| **個人 PR 數量（Lauren Tan）** | ~3,000 PR／月 | **68（3 月）→ 3,127（10 月）**；圖表總計 **10,732 PR** | 最大跳躍：**7 月（1,113）→ 8 月（2,401）**（翻倍以上）；許多 PR 在她睡覺時自動合併 |
| **每日審查負載對比** | ~100× 差距 | **2024 年每天 ~3 個同事 PR → 演講時接近 ~300 個 PR** | 說明逐行人工審查為何在數學上無法擴展 |
| **團隊 PR 數量（Grok Bot）** | ~11,000 PR／月 | **809（6 月）→ 1,784（7 月）→ 4,203（8 月）→ 5,648（9 月）→ 10,926（10 月）** | 5 個月總計 **23,370 PR**；光 10 月就佔近一半；桌面穩定版維持約**每日一發** |
| **活躍貢獻者（≥1 個合併 PR）** | 227 人 | **15（6 月）→ 48（7 月）→ 95（8 月）→ 163（9 月）→ 227（10 月）** | 虛線標記 **8 月 11 日上線**；10 月分布：1 人（1,000+）、22 人（100–999）、77 人（10–99）、78 人（2–9）、49 人（1 PR） |
| **PR 回滾率（Revert Rate）** | ~0.5% | 隨量級上升後穩定於 **~0.5%** | **Lauren Tan 明確提醒的但書：**只計算「直接 revert」；後續用新 PR 正向修補的 Bug 不會被計入 |

從 9 月到 10 月的貢獻者結構可以看出：**僅 1 個 PR** 的人數維持在 **49 人**，但 **10–99 個 PR** 的中堅族群從 **50 人成長到 77 人**（整體分為 23 位核心＋204 位偶爾貢獻者），顯示越來越多人持續投入協作而非一次性的修修補補。

<figure class="mfig"><img src="/images/lauren-tan-all-code-is-slop/slide-personal-prs.avif" alt="Lauren Tan 個人合併 PR 成長官方投影片，從 3 月 68 個成長至 10 月 3,127 個，總計 10,732 個" loading="lazy" decoding="async" /><figcaption><strong>圖 1 — 個人 PR 成長曲線。</strong>3 月 68 個一路攀升至 10 月 3,127 個（圖表總計 10,732 個），最大增幅落在 7 月（1,113）到 8 月（2,401）。來源：<em>Lauren Tan / AI Engineer Code Summit 2026</em>。</figcaption></figure>

<figure class="mfig"><img src="/images/lauren-tan-all-code-is-slop/slide-team-prs.avif" alt="Grok Bot 團隊合併 PR 成長官方投影片，從 6 月 809 個成長至 10 月 10,926 個，五個月總計 23,370 個" loading="lazy" decoding="async" /><figcaption><strong>圖 2 — Grok Bot 團隊 PR 吞吐量。</strong>6 月 809 個成長到 10 月 10,926 個（五個月總計 23,370 個），桌面版仍維持約每日一版的穩定發佈節奏。來源：<em>Lauren Tan / AI Engineer Code Summit 2026</em>。</figcaption></figure>

<figure class="mfig"><img src="/images/lauren-tan-all-code-is-slop/slide-contributors.avif" alt="Grok Bot 貢獻者成長官方投影片，從 6 月 15 人成長至 10 月 227 人，虛線標示 8 月 11 日上線" loading="lazy" decoding="async" /><figcaption><strong>圖 3 — 貢獻者成長趨勢。</strong>至少合併 1 個 PR 的貢獻者從 6 月 15 人攀升至 10 月 227 人，虛線標記 8 月 11 日正式發佈。來源：<em>Lauren Tan / AI Engineer Code Summit 2026</em>。</figcaption></figure>

---

## 2. 效能成績單：亮眼進步與誠實的取捨

產出爆炸如果換來軟體卡頓，就毫無意義。Lauren Tan 沒有只挑漂亮的綠燈數字，而是把相對於 **5 月基準線（May baseline）** 的**改善**與**退步**同時擺在同一張投影片上。

| 效能指標（相較 5 月基準線） | 變更前 | 變更後 | 變化幅度 | 趨勢 |
| :--- | :--- | :--- | :--- | :--- |
| **冷啟動時間（Cold launch）** | 2,304 ms | 1,395 ms | **−39%** | 明顯改善 |
| **長對話輸入延遲中位數** | 基準線 | — | **−65%** | 明顯改善 |
| **開啟與切換對話速度** | 基準線 | — | 快於啟動速度 | 明顯改善 |
| **視窗縮放（Window resize）** | 3.0 ms | 6.9 ms | **+130%（變慢）** | 退步（取捨） |
| **閒置記憶體用量（Idle memory）** | 488 MiB | 545 MiB | **+11.7%（+57 MiB）** | 退步（取捨） |

把兩項退步誠實寫出來很重要：高吞吐代理工程並非魔法。它在最高頻的啟動與打字路徑上贏得極大提升，但在視窗縮放與閒置記憶體上仍留下了明確的工程取捨，必須持續追蹤。（*補充說明：XiaoHu.AI 的評論文章內另有連結提到外部統計「22,000 名開發者產出 +66% 但事故 +242.7%」——該數據**並非**來自 Lauren Tan 的演講或 SpaceXSI，請勿混為一談。*）

<figure class="mfig"><img src="/images/lauren-tan-all-code-is-slop/slide-perf-scorecard.avif" alt="官方效能成績單投影片，顯示冷啟動與打字延遲改善，同時列出視窗縮放變慢與閒置記憶體上升" loading="lazy" decoding="async" /><figcaption><strong>圖 4 — 效能成績單。</strong>冷啟動從 2,304 ms 降至 1,395 ms（−39%）、長對話輸入延遲 −65%；但視窗縮放變慢（3.0 → 6.9 ms），閒置記憶體也上升（488 → 545 MiB）。來源：<em>Lauren Tan / AI Engineer Code Summit 2026</em>。</figcaption></figure>

---

## 3. 倒信任金字塔：「程式碼就是記憶」

多數團隊看到代理寫出糟糕程式碼時，第一反應是往 `AGENTS.md` 繼續塞規則。Lauren Tan 認為這是把重量壓在最脆弱、最不確定的層級。她提出**倒信任金字塔（Inverse Trust Pyramid，俗稱「Poteto 金字塔」）**，從頂端「面積最寬、成本最低、確定性最高」往下排到底部尖端「最昂貴、最稀缺」：

1. **程式碼庫（Codebase）** — 乾淨的 API、深模組、清晰邊界與持續重構。**「程式碼就是記憶（Code is memory）。」**
2. **靜態分析（Static analysis）** — 自訂 Lint 規則、型別檢查器、編譯器、相依圖分析、自動化測試與 CI 閘門。
3. **驗證（Verification）** — 執行期驗證（驅動真實 UI）與形式驗證（數學證明與模型檢查）。
4. **散文規則（Prose）** — 規則、Skill 與 `AGENTS.md`，刻意保持精簡，只留給真正需要判斷力的事。
5. **人工審查（Human review）** — 金字塔最窄的尖端、最昂貴的資源，只保留給架構與產品意圖。

為什麼**程式碼庫**排在最頂端？因為代理會模仿 repo 裡既有的寫法。Tan 用了**園藝比喻**：地底的根莖會把**「一株雜草（一個 workaround）」**連成一整排長得一模一樣的雜草（**「成為慣例的 pattern」**）。留在樹裡的每一份權宜之計，都會提高下一個代理照抄的機率。

<figure class="mfig"><img src="/images/lauren-tan-all-code-is-slop/slide-trust-pyramid.avif" alt="Lauren Tan 官方投影片繪製的倒信任金字塔，由上而下依序為程式碼庫、靜態分析、驗證、散文規則與人工審查" loading="lazy" decoding="async" /><figcaption><strong>圖 5 — 官方倒信任金字塔投影片。</strong>信任與槓桿應該由具備確定性的程式碼結構、靜態分析與驗證層來承擔，而非過度依賴散文與人工審查。來源：<em>Lauren Tan / AI Engineer Code Summit 2026</em>。</figcaption></figure>

<figure class="mfig"><img src="/images/lauren-tan-all-code-is-slop/fig-trust-pyramid.zh-hant.svg" width="600" height="984" alt="倒信任金字塔編輯插圖，以單色資訊圖呈現五層的確定性、成本與分工" loading="lazy" decoding="async" /><figcaption><strong>圖 6 — 倒信任金字塔結構拆解。</strong>越上層的規則在通過時幾乎零 Token 成本且具確定性；越下層則在每次修改時持續消耗人類或模型的判斷力。</figcaption></figure>

---

## 4. 確定性代理工程的 7 層清單

在 **2026 年 12 月 7 日的 X 貼文**中，Lauren Tan 直言 `"software factory"` 已經被稀釋成一個*「毫無意義的空洞詞彙（meaningless weasel word）」*，並整理出 **7 層確定性代理工程清單**。關鍵分界在於：**第 1–6 層**都把判斷推給你自己掌控的確定性工具，完全沒有供應商鎖定；只有**第 7 層**仰賴機率式的代理判斷，且每條規則都必須經過 **evals** 驗證成效。

| 層級 | 屬性 | 核心原則 | 具體實踐與工具 |
| :--- | :--- | :--- | :--- |
| **1. 程式碼庫形狀（Codebase shape）** | 確定性 | *讓正確的做法變成最簡單的做法* | 型別系統、讓非法狀態無法被表達、精煉型別；深模組、清晰邊界；用 AST codemod 取代正規表達式全域替換；刪除死碼與舊 API |
| **2. 靜態分析（Static analysis）** | 確定性 | *在程式執行前就攔截問題* | 型別檢查、自訂 Lint 規則、格式化工具；架構與 import 邊界檢查、相依規則；死碼與未使用匯出偵測 |
| **3. 測試（Testing）** | 確定性 | *用範例驗證行為* | 整合與 E2E 測試（減少脆弱的單元測試）；快照／expect 與 golden 測試；屬性測試（property-based testing）、模糊測試（fuzzing）；模型測試、差分測試與契約測試；變異測試 |
| **4. 形式方法（Formal methods）** | 確定性 | *對所有輸入證明行為正確* | TLA+ 模型檢查；Lean 或 Coq 證明輔助工具；Z3 SMT 求解器；契約式設計（Design by Contract） |
| **5. 執行期檢查（Runtime checks）** | 確定性 | *掌握線上真實發生的事* | 執行期驗證、斷言、不變量；確定性模擬測試（FoundationDB、Antithesis）、錄製與重播；可觀測性、追蹤、功能開關、金絲雀發佈 |
| **6. 回饋迴路（The feedback loop）** | 確定性 | *讓前 5 層都能被代理使用* | CI 閘門、封閉可重現建置（hermetic build）、沙盒環境；快速測試迴路、evals 評估框架 |
| **7. 代理判斷（Agent judgment）** | 機率性（*須經 evals*） | *只留給前 6 層工具無法決定的事* | 規則、Skill、提示詞、程式碼審查——每條規則都要透過 evals 確認真的能改善結果 |

（*來源備註：上述 7 層條目內容整理自 XiaoHu.AI 對 Lauren Tan 2026-12-07 X 貼文的讀取彙整，因 X 貼文需透過用戶端 JavaScript 渲染。*）

---

## 5. Dune 框架的兩道硬牆

Grok Bot 建構於 SpaceXSI 自研的 Electron 客戶端框架 **Dune** 之上。與其用散文求代理「寫出乾淨的 React」或「遵守進程邊界」，Dune 直接立下**兩道硬結構牆**：

1. **產品程式碼全面禁用 React `useEffect`：** `useEffect` 只允許出現在經過嚴格稽核的少數框架 API 內，產品程式碼一律禁止。這直接消滅了一整類難以察覺的無窮迴圈、過期閉包 Bug，以及審查時無休止的「這個 effect 到底合不合理」爭辯。
2. **用目錄結構當上下文＋強制相依檢查：** Dune 在最頂層切開 `electron-renderer/` 與 `electron-main/`，透過 Lint 規則與相依圖分析器禁止跨邊界匯入——**「連型別（type）都不行」**。兩邊共用的型別必須放進 `shared/`。Tan 也引用了 `tibo.dog` 的檔名訊號：`src/sim/tick.hot.ts` 一眼就告訴人類與代理：*每個 tick 都會執行、禁止記憶體配置*。

<figure class="mfig"><img src="/images/lauren-tan-all-code-is-slop/slide-dune-boundaries.avif" alt="Dune 框架目錄邊界官方投影片，呈現 electron-renderer 與 electron-main 之間禁止跨匯入（連型別也不行），以及 shared/ 與 tick.hot.ts" loading="lazy" decoding="async" /><figcaption><strong>圖 7 — Dune 的硬目錄邊界。</strong>`electron-renderer/` 與 `electron-main/` 禁止相互匯入——連型別也不例外；共用定義一律搬至 `shared/`，讓架構原則成為可直接報錯的靜態檢查。來源：<em>Lauren Tan / AI Engineer Code Summit 2026</em>。</figcaption></figure>

---

## 6. 不請自來的 Markdown、計時器雪崩與砍掉 98% 註解

演講中最具警示性的兩個片段，完美說明為什麼**散文會腐爛**，而**靜態規則會複利**。

首先是一張諷刺代理亂寫說明文件的漫畫：人類拿著一份 `.md` 問「*來源呢？*」，機器人回答「*我編的。*」接著她展示了真實的 **Cursor 計時器雪崩（timer cascade）** 事件，示範單一權宜之計如何擴散成災：

- **9 月 9 日：** 為了彌補 VS Code 命令式架構與 React 宣告式模型的落差，加上了一個零延遲 `setTimeout` 來修復畫面閃爍。
- **10 月 3 日：** 這個權宜寫法被複製進共用模組，同時累積了 `setTimeout`、`requestAnimationFrame` 與 `requestIdleCallback`。
- **10 月 17 日：** 程式碼庫裡已經長出 **183 個計時器**。頻繁建立與銷毀計時器觸發嚴重的**垃圾回收（GC）停頓**，造成肉眼可見的 UI 卡頓。

<figure class="mfig"><img src="/images/lauren-tan-all-code-is-slop/slide-timer-cascade.avif" alt="Cursor 計時器雪崩官方投影片，記錄 9 月 9 日、10 月 3 日至 10 月 17 日暴增為 183 個計時器的時間軸" loading="lazy" decoding="async" /><figcaption><strong>圖 8 — Cursor 計時器雪崩事件。</strong>從 9 月 9 日一個零延遲 `setTimeout`，到 10 月 3 日被複製進共用模組，再到 10 月 17 日暴增至 183 個計時器並引發 GC 停頓——正是「一株雜草變成慣例」的教材級案例。來源：<em>Lauren Tan / AI Engineer Code Summit 2026</em>。</figcaption></figure>

Lauren Tan 的反制非常果決：

- **大幅清除註解：** **7 月 31 日**時 repo 內有 **65,824 則註解**；到了演講當下只剩 **1,227 則**，減少約 **98.1%**（Tan 在演講中形容為禁止 **99% 的註解**）。
- **建立 Lint 規則階梯：** 從 7 月到 11 月 1 日，自訂 Lint 規則數量穩定爬升：**`7 → 17 → 38 → 90 → 139 → 149 → 157 → 167`**。每一次重複發生的代理錯誤，都被寫成一條自動化規則或結構修正。

為什麼用 **Lint 診斷訊息**取代註解？註解在代理每次讀檔時都要燒 Token，內容過期也不會報錯，而且只能期望模型乖乖遵守；Lint 診斷在**程式碼乾淨時零 Token 成本**，只在違規時精準觸發並指向正確寫法。

<figure class="mfig"><img src="/images/lauren-tan-all-code-is-slop/slide-comment-reduction.avif" alt="官方投影片對比 7 月 31 日的 65,824 則程式碼註解與演講當下的 1,227 則" loading="lazy" decoding="async" /><figcaption><strong>圖 9 — 註解大幅歸零。</strong>程式碼註解從 7 月 31 日的 65,824 則降至 1,227 則（減少約 98.1%），避免代理盲信過期註解並複製錯誤。來源：<em>Lauren Tan / AI Engineer Code Summit 2026</em>。</figcaption></figure>

<figure class="mfig"><img src="/images/lauren-tan-all-code-is-slop/slide-lint-staircase.avif" alt="官方投影片顯示自訂 Lint 規則數量從 7 成長至 167 的階梯圖" loading="lazy" decoding="async" /><figcaption><strong>圖 10 — Lint 規則階梯成長。</strong>7 月至 11 月 1 日間，自訂規則從 7 條成長至 167 條，把重複的人工修正轉化為通過時零成本的自動化防線。來源：<em>Lauren Tan / AI Engineer Code Summit 2026</em>。</figcaption></figure>

---

## 7. 執行期與形式驗證，以及 70% Token 驗證轉向

靜態規則能擋下已知壞模式，卻無法保證複雜互動流不會卡死、跨裝置通知不會漏狀態。Grok Bot 在靜態分析後方疊加了**執行期驗證**與**形式方法**：

- **Feature Map（功能地圖）：** 從使用者視角整理的功能地圖，讓人類與代理共用一套對功能、路徑與預期證據的詞彙。
- **透過 CDP 的可重用 CLI 驅動：** 把操作 UI 的邏輯封裝進 Skill 裡，透過 **Chrome DevTools Protocol（CDP）** 點擊畫面（例如 Settings）、擷取狀態並儲存 `proof.png`，省去代理每次重頭摸索怎麼點按鈕的 Token。
- **Statechart 技能（`pstack`）：** 從使用者角度視覺化狀態機，讓審查者可以直接對照預期轉場與影片或截圖。
- **三項重型驗證工具：**
  - **TLA+（模型檢查）：** 檢查跨裝置通知流程在模型所有可達狀態下是否都正確。
  - **Lean（證明輔助工具）：** 對自研虛擬化（virtualization）演算法的性質進行數學證明，杜絕畫面閃爍與抖動。
  - **Bombadil（屬性式 UI 模糊測試）：** 開源工具（`antithesishq/bombadil`），針對宣告的不變量對 UI 進行隨機壓測，已經抓出真實 UI Bug。

<figure class="mfig"><img src="/images/lauren-tan-all-code-is-slop/slide-runtime-verification.avif" alt="官方投影片呈現 Feature Map 與透過 CLI 驅動點擊 Settings 並輸出 proof.png 的執行期驗證流程" loading="lazy" decoding="async" /><figcaption><strong>圖 11 — 執行期驗證實例。</strong>Feature Map 搭配可重用的 CDP CLI 驅動，自動進入 Settings、檢查狀態並產出 `proof.png`，不再每次重寫點擊腳本。來源：<em>Lauren Tan / AI Engineer Code Summit 2026</em>。</figcaption></figure>

這也讓 Token 花費結構徹底翻轉。演講中引用了 **Cindy Sridharan** 的兩篇貼文：**5 月 15 日**時，已合併的 AI PR 藏有細微 Bug，逼得她花數天手動驗證修補；到了 **11 月 5 日**追蹤回報，建立新的驗證流程後，她每天約花 **~70% 的 Token 在驗證補丁**、僅 **~20–30% 在撰寫程式碼**。Tan 表示她自己也一樣，把驗證分散在多階段管線：上線前（單元測試、形式驗證）→ 部署（負載測試）→ 發佈（金絲雀發佈）→ 發佈後（追蹤與真實使用者監控）。

<figure class="mfig"><img src="/images/lauren-tan-all-code-is-slop/slide-token-spend.avif" alt="引用 Cindy Sridharan 11 月 5 日貼文的官方投影片，顯示約 70% Token 用於驗證補丁、20% 至 30% 用於撰寫" loading="lazy" decoding="async" /><figcaption><strong>圖 12 — Token 預算反轉。</strong>當程式碼生成變廉價後，成熟工作流會把約 70% 的 Token 投入驗證，只用 20–30% 進行編寫。來源：<em>Lauren Tan / AI Engineer Code Summit 2026</em>（引用 Cindy Sridharan）。</figcaption></figure>

---

## 8. 「別自動化一條爛迴路」與 Grok Bot 外迴路

在混亂的專案上直接開啟一堆雲端代理，只會平行量產更多垃圾。Tan 的建議非常明確：**先把內迴路（inner loop）做穩，再自動化外迴路（outer loop）**，嚴格遵守這四步順序：

1. **先止血（Stop the bleeding first）：** 立刻新增 Lint 規則或編譯檢查，攔截重複出現的錯誤。
2. **除雜草（Pull the weeds）：** 刪除或重構舊的壞範例，防止代理繼續照抄進新 PR。
3. **建驗證（Build verification）：** 提供執行期與形式驗證工具，讓「單一變更的內迴路」可靠自證。
4. **最後才擴展（Scale last）：** 內迴路穩定後，才接上自動化觸發器與平行雲端代理。

<figure class="mfig"><img src="/images/lauren-tan-all-code-is-slop/fig-automation-sequence.zh-hant.svg" width="600" height="864" alt="四步驟自動化順序編輯插圖：先止血、除雜草、建驗證、最後才擴展" loading="lazy" decoding="async" /><figcaption><strong>圖 13 — 別自動化一條爛迴路。</strong>平行代理只會放大內迴路的既有品質；先補齊靜態檢查、清理壞範例並完成單次變更驗證，最後才接自動化觸發器。</figcaption></figure>

當內迴路足夠堅固後，SpaceXSI 的 **Grok Bot 外迴路** 就能安全地自動運轉。外部觸發訊號來自 **X 回饋、Linear 工單、Slack 訊息、排程任務、監控警報，或是「切出新版本（cut a release）」**。切版會自動啟動一個 **Cursor 專案**，跑起新版本並像真實使用者一樣進行模糊測試；每抓到一個 Bug 就自動開修補 PR 並**自動合併**——之所以敢這麼做，全因每個補丁都必須通過 Dune 邊界、靜態檢查與執行期驗證。

<figure class="mfig"><img src="/images/lauren-tan-all-code-is-slop/slide-outer-loop.avif" alt="Grok Bot 外迴路官方投影片，展示 X、Linear、Slack、排程與警報如何匯入共用 Grok Bot 與內迴路驗證" loading="lazy" decoding="async" /><figcaption><strong>圖 14 — Grok Bot 外迴路架構。</strong>外部訊號與版本發佈會觸發自動化 Cursor 專案進行模糊測試、開立修復 PR，通過確定性閘門後自動合併。來源：<em>Lauren Tan / AI Engineer Code Summit 2026</em>。</figcaption></figure>

---

## 9. `pstack` 開源外掛：可直接檢視的 6 個關鍵技能

Lauren Tan 將自己的工程工作流開源為 **`pstack`**（「poteto stack」）Cursor 外掛，位於 [`cursor/plugins/tree/main/pstack`](https://github.com/cursor/plugins/tree/main/pstack)。以下是核心的 `SKILL.md` 索引：

| 技能名稱 | 原始 `SKILL.md` 連結 | 用途說明 |
| :--- | :--- | :--- |
| **`poteto-mode`** | [`pstack/skills/poteto-mode/SKILL.md`](https://github.com/cursor/plugins/blob/main/pstack/skills/poteto-mode/SKILL.md) | 主入口捷徑，內含 22 套工程實戰劇本（playbooks） |
| **`statechart`** | [`pstack/skills/statechart/SKILL.md`](https://github.com/cursor/plugins/blob/main/pstack/skills/statechart/SKILL.md) | 從使用者視角視覺化狀態機，方便對照截圖與錄影審查 |
| **`no-comments`** | [`pstack/skills/no-comments/SKILL.md`](https://github.com/cursor/plugins/blob/main/pstack/skills/no-comments/SKILL.md) | 強制無註解程式碼風格，改由清晰命名與 Lint 診斷表達 |
| **`create-verification-skill`** | [`pstack/skills/create-verification-skill/SKILL.md`](https://github.com/cursor/plugins/blob/main/pstack/skills/create-verification-skill/SKILL.md) | 建立可重複使用的執行期驗證技能與驅動腳本 |
| **`create-formal-verification-skill`** | [`pstack/skills/create-formal-verification-skill/SKILL.md`](https://github.com/cursor/plugins/blob/main/pstack/skills/create-formal-verification-skill/SKILL.md) | 建立形式驗證工作流（模型檢查與數學證明） |
| **`principle-encode-lessons-in-structure`** | [`pstack/skills/principle-encode-lessons-in-structure/SKILL.md`](https://github.com/cursor/plugins/blob/main/pstack/skills/principle-encode-lessons-in-structure/SKILL.md) | 核心原則：把重複教訓編碼成可強制執行的程式結構 |

---

## 10. 專有名詞與縮寫速查表

為了讓第一次接觸確定性代理工程與形式方法的讀者也能無痛理解，以下用白話與生活類比整理所有關鍵術語：

| 術語／縮寫 | 白話說明與生活類比 |
| :--- | :--- |
| **PR（Pull Request）與自動合併（Auto-merge）** | 合併回主分支前的程式碼修改提案；自動合併代表只要所有必要檢查通過，系統就自動併入。 |
| **回滾率（Revert Rate）** | 合併後因為搞壞東西而被撤銷的 PR 比例（注意：後來改用新 PR 修好的 Bug 不會算進這裡）。 |
| **Slop（AI 程式碼垃圾）** | 產出飛快但肥大、劣質、盲目複製貼上、忽略架構與可維護性的程式碼。 |
| **SpaceXSI / Grok Bot / Dune** | SpaceXSI 的桌面 AI 客戶端（**Grok Bot**），建構於內部具備嚴格護欄的 Electron 框架 **Dune** 之上。 |
| **Electron（`main` vs. `renderer` 進程）** | 用網頁技術打造桌面 App 的框架；`main` 處理重型特權工作，`renderer` 負責畫畫面。卡住 `renderer` 畫面就會明顯頓挫。 |
| **`useEffect`（React Hook）** | React 用來與外部系統同步的 API；功能強大但容易在需要微妙判斷時引發無窮迴圈或競態條件。 |
| **GC（Garbage Collection，垃圾回收）停頓** | 執行期暫停程式以回收閒置記憶體的瞬間——就像廚房煮一半停下來掃地。183 個計時器反覆建立銷毀就會觸發嚴重停頓。 |
| **`setTimeout` / `requestAnimationFrame` / `requestIdleCallback`** | 三種 JavaScript／瀏覽器排程 API，分別用來延遲執行任務、在下一次畫面繪製前執行、或在瀏覽器閒置時執行；過度濫用會造成計時器暴增與 GC 停頓。 |
| **CI / CLI / E2E / DOM** | **CI**（持續整合：每次發 PR 自動執行的檢查管線）；**CLI**（命令列介面：代理可直接腳本化的文字工具）；**E2E**（端對端測試：模擬完整使用者流程）；**DOM**（文件物件模型：網頁與 Electron 畫面的結構樹）。 |
| **ms / MiB** | **ms**（毫秒，千分之一秒）用來衡量延遲；**MiB**（二進位百萬位元組，1,024 × 1,024 bytes，略大於十進位 MB）用來衡量記憶體用量。 |
| **`AGENTS.md` / Rules / Skills / Evals** | 指導代理的 Markdown 說明檔（`AGENTS.md`）、可重用工作流（Skills），以及驗證提示詞是否真的有效的自動化評測（Evals）。 |
| **AST Codemod（抽象語法樹自動重構）** | 看懂程式語法的自動化結構重構，比單純用正規表達式全域搜尋替換安全得多。 |
| **相依圖分析器與 Import 邊界檢查** | 追蹤檔案彼此引用關係並攔截禁止跨層匯入的工具（例如擋掉 `electron-renderer/` 引用 `electron-main/`）。 |
| **靜態分析與 Lint 診斷** | 在程式執行前就完成的自動檢查；診斷訊息在程式乾淨時保持安靜，只在違規時精準報錯並提示修法。 |
| **CDP（Chrome DevTools Protocol）** | 讓腳本或代理能操作 Electron/Chromium 應用程式、點擊 UI、讀取畫面並截圖的控制介面。 |
| **Feature Map（功能地圖）** | 以使用者視角繪製的網站／功能地圖，對應每條操作路徑與應有的驗證證據。 |
| **TLA+（模型檢查）** | 形式化規格語言，可窮舉模型中所有可達狀態，確認並行或通知流程不變量不會被破壞。 |
| **Lean / Coq（證明輔助工具）** | 逐行驗證演算法數學證明的工具（例如證明虛擬化捲動演算法不會閃爍）。 |
| **Z3（SMT 求解器）** | 自動檢查程式邏輯約束是否存在反例的求解工具（SMT 為可滿足性模理論，Satisfiability Modulo Theories）。 |
| **Bombadil（屬性式 UI 測試）** | 開源 UI 模糊測試工具（`antithesishq/bombadil`），隨機操作畫面並斷言核心不變量始終成立。 |
| **Statechart（狀態圖）** | 呈現功能所有使用者可見狀態與轉場的圖表，方便將錄影或截圖與預期設計比對。 |
| **確定性模擬測試（DST）** | 在完全可控且可重現的模擬器裡執行複雜系統（FoundationDB、Antithesis 採用），讓罕見 Bug 可精準重播。 |
| **封閉／可重現建置（Hermetic Build）** | 與本機環境隔離的建置流程，確保相同輸入永遠產出完全一致的結果。 |
| **變異測試（Mutation Testing）** | 刻意植入小 Bug 來確認你的測試套件真的抓得到——就像用假煙測煙霧偵測器。 |
| **金絲雀發佈與真實使用者監控（RUM）** | 先把新版本推給極小比例的使用者，同時觀察真實遙測數據以提早抓出退步。 |
| **內迴路（Inner Loop）vs. 外迴路（Outer Loop）** | 內迴路是「單次修改 → 驗證 → 修正」；外迴路則是外部觸發（發版、工單、警報）自動啟動代理去跑內迴路。 |
| **`pstack`（「poteto stack」）** | Lauren Tan 開源的 Cursor 外掛集合，收錄其嚴謹的工程技能與劇本。 |

---

## 結語

Lauren Tan 的結論一針見血：**「打造一座出色『軟體工廠』的祕密，說穿了就是老老實實做軟體工程。」** 更強、更快的模型不會取代架構設計、型別系統、Lint 規則或形式驗證——它們只會把你把基本功做好後的報酬率成倍放大。

<p class="mfig-source-note"><span class="mfig-source-label">全部原始與引用來源</span> <a href="https://ai.engineer/talks/O_zcc6Xl12g-all-code-is-slop-except-mine" target="_blank" rel="noopener noreferrer">All Code Is Slop (Except Mine) — Lauren Tan, SpaceXSI</a> · <a href="https://www.youtube.com/watch?v=O_zcc6Xl12g" target="_blank" rel="noopener noreferrer">All Code Is Slop (Except Mine)</a> · <a href="https://x.com/poteto/status/2130046873268334977" target="_blank" rel="noopener noreferrer">Lauren Tan (@poteto) on X: The 7-layer checklist beyond 'software factory'</a> · <a href="https://github.com/cursor/plugins/tree/main/pstack" target="_blank" rel="noopener noreferrer">cursor/plugins/tree/main/pstack</a> · <a href="https://github.com/cursor/plugins/blob/main/pstack/skills/poteto-mode/SKILL.md" target="_blank" rel="noopener noreferrer">pstack/skills/poteto-mode/SKILL.md</a> · <a href="https://github.com/cursor/plugins/blob/main/pstack/skills/statechart/SKILL.md" target="_blank" rel="noopener noreferrer">pstack/skills/statechart/SKILL.md</a> · <a href="https://github.com/cursor/plugins/blob/main/pstack/skills/no-comments/SKILL.md" target="_blank" rel="noopener noreferrer">pstack/skills/no-comments/SKILL.md</a> · <a href="https://github.com/cursor/plugins/blob/main/pstack/skills/create-verification-skill/SKILL.md" target="_blank" rel="noopener noreferrer">pstack/skills/create-verification-skill/SKILL.md</a> · <a href="https://github.com/cursor/plugins/blob/main/pstack/skills/create-formal-verification-skill/SKILL.md" target="_blank" rel="noopener noreferrer">pstack/skills/create-formal-verification-skill/SKILL.md</a> · <a href="https://github.com/cursor/plugins/blob/main/pstack/skills/principle-encode-lessons-in-structure/SKILL.md" target="_blank" rel="noopener noreferrer">pstack/skills/principle-encode-lessons-in-structure/SKILL.md</a> · <a href="https://github.com/antithesishq/bombadil" target="_blank" rel="noopener noreferrer">antithesishq/bombadil</a> · <a href="https://xiaohu.ai/en/article/lauren-tan-all-code-is-slop/" target="_blank" rel="noopener noreferrer">SpaceXSI's Lauren Tan (poteto): 11,000 PRs a Month, 0.5% Revert Rate, and 7 Layers of Deterministic Engineering</a></p>
