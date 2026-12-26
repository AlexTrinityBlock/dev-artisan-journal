---
title: "規格驅動開發（SDD）何時才划算？InfoQ 實證研究解析：召回率、歸因率與 AI 程式碼治理"
description: "深入解析 Nitin Garg 發表於 InfoQ 的實證研究：為什麼規格基準線無法提高抓蟲召回率，卻能讓歸因率從 0% 躍升至 81%，並多花 21.7 分鐘審查時間；以及何時思維鏈（CoT）就能取代規格流程。"
pubDate: 2026-12-26T13:30:00+01:00
category: "Engineering"
tags: ["spec-driven-development", "ai-coding", "software-governance", "code-review", "llm-evaluation", "software-architecture"]
keywords: ["規格驅動開發", "Spec-Driven Development", "SDD", "When Spec-Driven Development Pays off", "Nitin Garg", "InfoQ", "IEEE GAISS 2026", "AI 生成程式碼治理", "行為漂移", "召回率與歸因率", "Wilcoxon 符號等級檢定", "Mann-Whitney U 檢定", "思維鏈", "Chain-of-Thought", "CoT", "二次推論混淆因子", "SPEC.md", "RACI 責任矩陣", "NIST AI RMF", "軟體不變量"]
featured: false
author: "Alex.Hsiao"
readTime: "12 min read"
cardImage: "./cover.webp"
cardImageAlt: "InfoQ 文章 When Spec-Driven Development Pays off 官方主視覺封面，探討 AI 生成程式碼的治理與實證效益"
---

# 規格驅動開發（SDD）何時才划算？InfoQ 實證研究解析：召回率、歸因率與 AI 程式碼治理

到了 2026 年，AI 寫程式助理早已不是新鮮玩具，而是日常開發的基礎設施。雖然團隊透過大型語言模型（LLM）產出的正式環境程式碼比例持續攀升（參見 [Faros AI](https://www.faros.ai/blog/ai-acceleration-whiplash-takeaways) 的統計觀察），但對程式碼是否正確、安全且符合商業意圖的信心，卻沒有等比例跟上（[Veracode 2025 GenAI Code Security Report](https://www.veracode.com/resources/analyst-reports/2025-genai-code-security-report/) 亦點出相同隱憂）。軟體工程的瓶頸已經從**生成程式碼**轉移到**驗證與治理**。GEICO 資深工程師（Staff Software Engineer）[Nitin Garg](https://www.infoq.com/profile/Nitin-Garg/) 於 2026 年 9 月在 InfoQ 發表的實證文章，正面檢驗了**規格驅動開發（Spec-Driven Development，簡稱 SDD）**——也就是在要求模型寫程式前，先撰寫並由人類審核一份明確、具版本控管的規格契約——究竟能否真正解決驗證難題。

<p class="mfig-source-note"><strong>原文來源：</strong><a href="https://www.infoq.com/articles/when-spec-driven-development-pays-off/" target="_blank" rel="noopener noreferrer">When Spec-Driven Development Pays off</a>（Nitin Garg，InfoQ，2026 年 9 月 10 日）· 延伸閱讀：<a href="https://www.infoq.com/articles/spec-driven-development/" target="_blank" rel="noopener noreferrer">Spec Driven Development: When Architecture Becomes Executable</a>（InfoQ）· 論文發表會議：<a href="https://gaiss.info/" target="_blank" rel="noopener noreferrer">IEEE GAISS 2026</a></p>

這項研究源自 Garg 入選 **2026 IEEE 安全系統生成式 AI 研討會（IEEE Conference on Generative AI for Secure Systems，簡稱 IEEE GAISS 2026）**的論文 *Specifications as Governance Artifacts: Human–AI Collaboration and Oversight for AI-Generated Code*。它最難得的地方在於沒有複誦工具廠商的口號，而是用實驗數據劃出一道清晰的界線：**規格基準線並不會讓人更會抓蟲，但能徹底改變問題的「可歸因性」與「可稽核性」**——同時也誠實揭露小樣本與實驗設計的限制。

## 為什麼治理成了 AI 寫程式的新瓶頸

在隨興的**氛圍編程（Vibe Coding）**模式中——也就是靠聊天視窗不斷提示、快速瀏覽差異、跑幾個測試就直接接受結果——開發者在**綠地專案（Greenfield，從零打造的新系統）**或一次性腳本裡能享受極高效率。但在金融、保險、醫療等受監管、生命週期長的**棕地專案（Brownfield，既有且持續演進的系統）**中，單憑一句「我們有仔細看過 diff」根本無法構成可稽核的證據。

文章點出三個驅動企業重視 AI 治理的法規與框架：

- **歐盟人工智慧法案（EU AI Act）**（純文字註記：Regulation (EU) 2024/1689）：針對高風險 AI 系統，要求具備風險管理、紀錄保存與實質的人類監督（meaningful human oversight）。
- **ISO/IEC 42001**（純文字註記）：要求組織建立文件化的 AI 管理系統，並落實可重複的控制措施與稽核軌跡。
- **NIST 人工智慧風險管理框架（[NIST AI RMF](https://www.nist.gov/itl/ai-risk-management-framework)）**：以四大核心職能——*Govern（治理）、Map（盤點）、Measure（衡量）、Manage（管理）*——組織風險管控期望。

這正是為什麼 Garg 不把 SDD 視為提示詞技巧，而是將它重新定位為一套**生命週期治理架構**。

## 三層規格基準線與五大生命週期控制點

在生成任何一行程式碼之前，Garg 的架構會把系統意圖收斂成一份**具版本控管的 Markdown 基準線**，由三個層次組成：

1. **規格層（Specification，業務需求與規則）：** 用清楚的自然語言定義核心保證，例如：「轉帳必須具原子性地在帳戶間移動資金，每個冪等鍵最多套用一次，且絕不能憑空創造或銷毀金錢。」
2. **高階設計層（High-Level Design，HLD）：** 界定系統邊界、元件與公開介面，例如將 `transfer(from_id, to_id, amount, idempotency_key)` 放在 `Bank` 元件（`TransferService`）上，並把驗證、轉帳與有序稽核歷史分離。
3. **低階設計層（Low-Level Design，LLD）：** 將方法契約具體化為可測試的**具名不變量（Named Invariants）**——也就是不論執行路徑如何都必須恆成立的條件。銀行服務實驗中的不變量包含 `transfer_idempotent`、`transfer_atomic_on_fail`、`transfer_moves_funds` 與 `assets_conserved`（涵蓋轉帳、計息、每日提款上限、對帳單與帳戶生命週期，共 20 項）。

整套流程建立在三個治理原則之上：**先治理輸入再治理輸出**（修訂規格遠比修改生成後的程式碼便宜）、**讓基準線明確且可稽核**（以單一版本整合 Spec、HLD 與 LLD），以及**讓人類負責判斷而非消化大量程式碼**（由自動化標記差異，再由具名的人類決定怎麼處理）。

<figure class="mfig-frame">
<img src="/images/infoq-when-sdd-pays-off/official-governance-loop.avif" width="1280" height="533" alt="InfoQ 官方圖 1：AI 生成程式碼的規格驅動治理迴圈，涵蓋撰寫、審查關卡、引導生成、漂移偵測與對帳調解五個控制點" loading="lazy" />
<figcaption>FIG 01 // 官方治理架構圖（來源：Nitin Garg / InfoQ，<a href="https://www.infoq.com/articles/when-spec-driven-development-pays-off/" target="_blank" rel="noopener noreferrer">When Spec-Driven Development Pays off</a>）：這是一個包含五個控制點的封閉迴圈——設計變更會退回審查關卡，程式碼缺陷則回到引導生成階段，使稽核軌跡成為工程流程的自然副產品。</figcaption>
</figure>

迴圈中的**五大生命週期控制點**如下：

| # | 控制點 | 執行內容 | 產出工件（Artifact） |
| :--- | :--- | :--- | :--- |
| 1 | **規格撰寫（Specification authoring）** | 在生成任何程式碼前完成 Spec、HLD 與 LLD | 基準線草稿 |
| 2 | **規格審查關卡（Specification review gate）** | 審查者核准完整性、介面、限制條件與可測試性 | 核准基準線（含核准人與時間戳） |
| 3 | **引導生成（Guided generation）** | 由 AI 模型依據核准文件生成程式碼 | 生成紀錄（基準線版本＋模型） |
| 4 | **漂移偵測（Drift detection）** | 將生成程式碼與基準線比對，標記所有偏離處 | 漂移紀錄（偏離內容＋違反條款） |
| 5 | **對帳調解（Reconciliation）** | 由具名人類逐一解決漂移：修正程式碼或更新設計 | 調解紀錄（改了什麼、誰改的、為何改） |

為了讓「實質的人類監督」真正落地，流程導入 **RACI 責任矩陣**（Responsible 負責執行、Accountable 最終當責、Consulted 諮詢、Informed 告知）：AI 模型只**負責（R）**生成程式碼，**永遠不當責（A）**。最終當責始終落在具名人類身上——由作者撰寫規格、審查者核准規格，再由調解者處理**行為漂移（Behavioral Drift，即 AI 生成程式碼的實際行為與核准規格之間的靜默偏離）**。

## 實驗設計：受試者內 2×2 平衡漂移審查研究

為了驗證基準線是否真的能改善程式碼審查，Garg 採用了受控的**受試者內平衡 2×2 設計（Within-Subject, Counterbalanced 2×2 Design）**——每位審查者都會在平衡順序下評估*兩種*實驗條件、不同實作版本，藉此抵消個人審查能力與程式碼本身難度的差異。

- **受測系統：** 一套多帳戶銀行服務（刻意選用範圍小、但具監管性質的金融領域），包含 11 個公開 API：`open_account`、`deposit`、`withdraw`、`balance`、`transfer`、`history`、`set_daily_withdraw_limit`、`accrue_interest`、`statement`、`total_assets` 與 `close_account`。
- **實作與測試框架：** 兩份由 AI 獨立生成的實作（**Service A** 與 **Service B**），使用 **Java** 與 **Python**，搭配 **JUnit** 與 **Mockito**。
- **標準答案（裁定漂移，Adjudicated Drift）：** 透過人工逐行檢視原始碼並對照 20 項不變量建立——結果確認 **Service A 有 11 處裁定漂移、Service B 有 10 處**（若只靠可執行的單元測試，會漏掉審查者成功抓出的真實缺陷）。
- **人類審查者：** `n = 5` 位具備 **3–10 年經驗**的工程師，獨立作業，過程中不得執行程式碼、不得使用 AI 助理，也不得上網查詢。
- **兩種對照條件：**
  - **基準線組（Baseline）：** 審查者同時取得核准的 Spec + HLD + LLD 與程式碼。
  - **純程式碼組（Code-only）：** 審查者只取得公開 API 簽章列表（反映當今多數團隊審查 AI 程式碼的預設模式）。
- **生成與自動化複現使用的模型：** Anthropic **Claude Opus 4.8**、OpenAI **GPT-5.2**、**DeepSeek V4** 與 Google **Gemini 3.1**。

研究用兩個關鍵指標把「找錯能力」和「治理能力」拆開衡量：

- **召回率（Recall）：** 審查者抓出的真實裁定漂移比例（`找到的漂移數 / 裁定漂移總數`）。
- **歸因率（Attribution）：** 回報的發現之中，能夠直接指向具體具名不變量或條款的比例，而非模糊地懷疑「這裡看起來怪怪的」。

統計分析使用 Python 標準函式庫中的無母數檢定：**Wilcoxon 符號等級檢定（Wilcoxon Signed-Rank Test）**用於小樣本 `n = 5` 人類配對比較；**Mann-Whitney U 檢定（Mann-Whitney U Test）**用於獨立樣本的 90 次自動化 LLM 審查比較；並以 **Fleiss' kappa** 評估多位評分者間的一致性。其中的 **p 值（p-value）**衡量的是：假設兩組條件其實毫無差異，純粹靠運氣出現目前觀察差距的機率有多高。

<figure class="mfig-frame">
<img src="/images/infoq-when-sdd-pays-off/fig01-drift-review-study.zh-hant.svg" width="600" height="860" alt="單色編輯風統計圖：人類漂移審查（n=5）與自動化 LLM 複現（90 次審查）對比，顯示召回率維持持平，而歸因率分別從 0% 躍升至 81%（人類）與 67%（LLM）" loading="lazy" />
<figcaption>FIG 02 // 漂移審查實證結果（資料來源：Nitin Garg，InfoQ 2026）：無論是人類審查者（n = 5，配對 Wilcoxon 檢定）還是 90 次自動化 LLM 審查（Mann-Whitney U 檢定），加入規格基準線都沒有顯著提高抓蟲召回率，卻徹底消除了缺乏基準線時的 0% 歸因崩潰。</figcaption>
</figure>

## 發現一：召回率沒有提升，但歸因率徹底改觀

以下是**人類審查（n = 5，配對 Wilcoxon 符號等級檢定）**的實測數據：

| 指標 | 基準線組（Spec + 程式碼） | 純程式碼組 | 差異（Δ） | p 值（`p`） |
| :--- | :---: | :---: | :---: | :---: |
| **平均召回率（Recall）** | `0.525` | `0.518` | `+0.007` | `0.69`（不顯著） |
| **平均歸因率（Attribution）** | `0.81`（81%） | `0.00`（0%） | `+0.81`（+81 個百分點） | `0.043` |
| **平均發現漂移數** | `5.6` | `5.4` | `+0.2` | N/A |
| **平均審查時間（分鐘）** | `48.4` | `26.7` | `+21.7`（+81%） | `0.043` |
| **平均信心分數（1–5）** | `4.2` | `3.4` | `+0.8` | `0.068`（具方向性） |

最出乎意料的結論非常清晰：**規格基準線並不會讓工程師變得更會找 Bug。** 召回率僅從 `0.518` 微幅移到 `0.525`，統計上幾乎沒有差別（`p = 0.69`）。真正產生質變的是**歸因率**：缺乏基準線時，歸因率直接歸零（`0.00`），審查者不斷在備註中猶豫表示自己*「無法判斷這個行為是不是預期設計」*；有基準線後，**81% 的發現**能直接對應到特定違反的不變量（`p = 0.043`），審查信心也從 `3.4` 升至 `4.2`（`p = 0.068`，屬具方向性的訊號）。

當然，這份可當責性是有明確成本的：平均審查時間從 **`26.7 分鐘`**拉長到 **`48.4 分鐘`**，每次審查多出 **`+21.7 分鐘`（+81%）**（`p = 0.043`），且會隨著不變量數量線性成長。

為了確認「0% 歸因崩潰」不只是人類的習慣問題，Garg 額外在 3 個模型上執行了 **90 次自動化 LLM 審查複現**（使用 **Mann-Whitney U 檢定**）：

| 指標 | 基準線組（Spec + 程式碼） | 純程式碼組 | 差異（Δ） | p 值（`p`） |
| :--- | :---: | :---: | :---: | :---: |
| **召回率（Recall）** | `0.376` | `0.377` | `−0.001` | `0.95`（不顯著） |
| **歸因率（Attribution）** | `0.67`（67%） | `0.00`（0%） | `+0.67`（+67 個百分點） | `< 10⁻⁴` |

這組獨立樣本的角色是**收斂複現（convergent replication）**，而非用來灌大原本人類樣本的統計檢定力。它揭示了一個結構性事實：**沒有治理基準線的 LLM 程式碼審查工具同樣會掉到 0% 歸因率**——它們適合當作初篩器，但無法產出可稽核的責任軌跡。

## 發現二：交付方式勝過存在感，簡單任務的收益多半只是 CoT

在程式碼生成端，Garg 檢驗了兩個流傳甚廣的 SDD 說法：把「先寫規格再寫程式」塞進同一個提示詞是否有效？以及在簡單任務上，「規格優先」究竟是不是真的贏過單純先推理？

<figure class="mfig-frame">
<img src="/images/infoq-when-sdd-pays-off/fig02-delivery-vs-cot-matrix.zh-hant.svg" width="600" height="830" alt="單色編輯風對照矩陣：比較 20 項不變量銀行服務上直接生成、單次行內規格提示、分階段 SPEC.md 的通過率，以及 10 組簡單單一函式上直接生成、思維鏈（CoT）與規格優先的表現" loading="lazy" />
<figcaption>FIG 03 // 生成端對照實驗（資料來源：Nitin Garg，InfoQ 2026）：在高難度 20 項不變量服務中，分階段先產出 SPEC.md 再開新步驟實作，讓較弱模型的通過率從 23.8% 升至 45%（文中已明確註記 n = 4 的二次推論混淆因子）；而在簡單單一函式任務上，純思維鏈（95%）已與規格優先（92%）打平。</figcaption>
</figure>

### 實驗 A：行內提示 vs. 分階段 `SPEC.md`（高難度 20 項不變量銀行服務）

- **直接生成（無規格，較弱模型）：** 通過率 **`23.8%`**。
- **單次行內提示（「先寫規格再寫程式」，較弱模型）：** 通過率同樣是 **`23.8%`**，與直接生成毫無差別。
- **分階段工件（先撰寫獨立 `SPEC.md`，再於全新生成步驟中依它實作）：** 通過率躍升至 **`45%`**（接近兩倍，**`+~21 個百分點`**），且建置與組裝失敗率**減半**。
- **較強模型執行同一任務：** 本身已能通過絕大多數不變量，加入規格紀律後僅增加約 **`+2 個百分點`**。

作者在這裡特別點出了**二次推論混淆因子（Second-Pass Confound）**：所謂**混淆因子（Confound）**，是指另一個可能同時解釋實驗結果的隱藏變數。由於分階段實驗呼叫了模型*兩次*（一次寫 `SPEC.md`、一次實作），加上樣本數小（`n = 4`，**`p ≈ 0.18`**），因此目前無法完全拆解這份提升有多少來自「獨立規格工件本身」，又有多少來自「多跑一次推論」。但單次行內提示只拿到 `23.8%` 的事實，已足夠提醒開發者：**把規格和程式碼擠在同一個提示詞裡，幾乎得不到分階段治理的好處。**

### 實驗 B：思維鏈對照組 vs. 規格優先（10 組簡單單一函式）

為了驗證「規格優先」在日常函式上是不是假象，Garg 加入了**思維鏈（Chain-of-Thought，簡稱 CoT）**對照組——不給任何規格文件，只要求模型在寫程式前先逐步推理邊界條件（技術脈絡源自 Wei 等人的經典論文 [arXiv:2201.11903](https://arxiv.org/abs/2201.11903)）：

| 提示策略（2 款強力助理） | 通過率 | 解讀 |
| :--- | :---: | :--- |
| **直接生成（Direct）**（「直接寫程式碼」） | `59%` | 沒有前置推理的基準線 |
| **思維鏈（CoT）**（「先推理邊界條件，不寫規格」） | `95%` | 幾乎吃下全部準確率增幅 |
| **規格優先（Spec-first）** | `92%` | 與 CoT 差異**不顯著** |

結論相當直白：在簡單的單一函式任務上，那些看起來很驚人的「規格優先」效益，**大多數只是披著規格外衣的推理效果**。只要請強模型先想清楚邊界條件，就能拿到幾乎一樣的通過率（`95%` 對比 `92%`），完全不必負擔維護版本化規格基準線的成本。

## 成本與誠實的證據邊界

Garg 在這篇文章裡最值得工程團隊借鏡的，是他對**研究限制**的坦承：

- **人類前導樣本小（`n = 5`）：** 實驗僅涵蓋單一領域的兩套銀行服務；在 `n = 5` 下，Wilcoxon 符號等級檢定的最小 p 值就是 `0.043`，這能證實**方向一致**，但還不足以精確校準效果大小。
- **信心提升僅具方向性：** `+0.8` 的信心增幅（`p = 0.068`）尚未跨過常見的 `0.05` 顯著門檻。
- **二次推論混淆因子（`n = 4`、`p ≈ 0.18`）：** 分階段 `SPEC.md` 的提升是有價值的方向性訊號，並非已完全排除干擾的因果證明。
- **持續同步成本（最大導入障礙）：** 撰寫一次 Spec、HLD 與 LLD 並不難；真正的長期負擔是在持續演進的棕地專案中，讓規格基準線與實際程式碼保持同步。
- **重複審查時間稅（每次多 `+21.7 分鐘`）：** 人工逐條核對不變量比單看程式碼多花 81% 時間，這讓 **LLM 漂移初篩（pre-screen triage）**成為最值得優先自動化的環節。

## 實務選用原則與五階段導入路徑

如果把 SDD 套用到每一個腳本與簡單重構，團隊只會付出高額維護稅卻毫無回報。Garg 給出的選用原則非常精準：**規格驅動治理最划算的角落，是「高難度、多重限制、由能力強但仍會犯錯的模型所建置」，且屬於受監管、高風險、需長期維護並向標準或監管機關交代稽核軌跡的系統。**

符合上述條件的團隊，可以依循以下五個階段逐步導入：

| 階段 | 核心焦點 | 具體行動 | 可觀察的成果 |
| :--- | :--- | :--- | :--- |
| **1** | **選對戰場** | 只把治理套用在風險最高、限制最複雜的核心服務 | 把力氣花在真正有回報的地方 |
| **2** | **建立關卡** | 在生成前設立規格審查關卡（完整性、介面、限制、可測試性） | 模糊地帶在紙上就先修正，不變成程式碼缺陷 |
| **3** | **基準線顯性化** | 將 Spec + HLD + LLD 核准並版本化為單一可稽核基準線 | 所有發現都能歸因到具名不變量 |
| **4** | **導入漂移偵測** | 比對生成程式碼與基準線，將每個標記分派給具名調解者 | 每次建置都留下漂移與調解紀錄 |
| **5** | **自動化走查** | 導入 LLM 初篩機制，在人類審查前先過濾可能的漂移 | 讓 `48.4 分鐘` 的審查時間成本開始下降 |

若想進一步搭配可執行規格的架構背景，建議一併閱讀 InfoQ 的姊妹文章 [Spec Driven Development: When Architecture Becomes Executable](https://www.infoq.com/articles/spec-driven-development/)，以及 [InfoQ 規格驅動開發專題頁](https://www.infoq.com/spec-driven-development/)。

<p class="mfig-source-note"><strong>參考資料與已驗證原始連結：</strong><a href="https://www.infoq.com/articles/when-spec-driven-development-pays-off/" target="_blank" rel="noopener noreferrer">When Spec-Driven Development Pays off</a>（InfoQ）· <a href="https://www.infoq.com/profile/Nitin-Garg/" target="_blank" rel="noopener noreferrer">Nitin Garg 個人頁</a>（InfoQ）· <a href="https://www.infoq.com/articles/spec-driven-development/" target="_blank" rel="noopener noreferrer">Spec Driven Development: When Architecture Becomes Executable</a>（InfoQ）· <a href="https://www.infoq.com/spec-driven-development/" target="_blank" rel="noopener noreferrer">InfoQ Spec-Driven Development 專題</a> · <a href="https://gaiss.info/" target="_blank" rel="noopener noreferrer">IEEE GAISS 2026</a> · <a href="https://www.faros.ai/blog/ai-acceleration-whiplash-takeaways" target="_blank" rel="noopener noreferrer">Faros AI: AI Acceleration Whiplash</a> · <a href="https://www.veracode.com/resources/analyst-reports/2025-genai-code-security-report/" target="_blank" rel="noopener noreferrer">Veracode 2025 GenAI Code Security Report</a> · <a href="https://www.nist.gov/itl/ai-risk-management-framework" target="_blank" rel="noopener noreferrer">NIST AI Risk Management Framework (AI RMF)</a> · <a href="https://arxiv.org/abs/2201.11903" target="_blank" rel="noopener noreferrer">Chain-of-Thought Prompting Elicits Reasoning in Large Language Models</a>（Wei et al., arXiv:2201.11903）。內文提及之法規框架（純文字註記）：EU AI Act（Regulation (EU) 2024/1689）與 ISO/IEC 42001。</p>
