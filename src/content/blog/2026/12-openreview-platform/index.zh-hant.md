---
title: "OpenReview 完整解析：平台架構、同儕審查流程、API v2 資料模型與開源生態系指南"
description: "從 2013 年 UMass Amherst 起源與七大開放科學支柱出發，深入解析 OpenReview 的 874 個頂級會議宿主群組、五階段審查工作流程、六大 API v2 資料物件、全部 12 個官方 GitHub 專案、openreview-py 實戰範例與完整術語詞彙表。"
pubDate: 2026-12-27T07:00:00+01:00
category: "AI"
tags: ["OpenReview", "Peer Review", "Academic Publishing", "Open Science", "API"]
keywords: ["OpenReview", "openreview-py", "OpenReview API v2", "api2.openreview.net", "開放同儕審查", "open peer review", "ICLR", "NeurIPS", "ICML", "TMLR", "學術出版", "雙盲審查", "meta-review", "rebuttal", "openreview-mcp", "AGPL-3.0", "MIT license", "openreview-expertise", "openreview-web", "Andrew McCallum", "UMass Amherst IESL"]
cardImage: "./cover.webp"
cardImageAlt: "OpenReview 平台總覽封面，呈現官方論文討論區介面與開放同儕審查流程架構"
readTime: "15 分鐘閱讀"
featured: false
author: "Alex.Hsiao"
---

# OpenReview 完整解析：平台架構、同儕審查流程、API v2 資料模型與開源生態系指南

只要你長期追蹤現代機器學習、電腦視覺、自然語言處理或機器人領域的頂尖研究，**OpenReview** 幾乎就是閱讀論文「真實誕生過程」的核心入口——這裡不只有排版精美的最終版 PDF（camera-ready PDF），還完整記錄審稿人的犀利提問、作者的答辯（**rebuttal**）、補充實驗的修訂版本，以及領域主席彙整審查共識後撰寫的最終總評（**meta-review**）。作為一套開源、API 優先的學術出版與同儕審查基礎設施，OpenReview 已從 2013 年的研討會原型成長為支撐 **874 個頂級會議／期刊宿主群組（host groups）** 的關鍵骨幹（即時查詢 **API v2** **RESTful JSON** 端點 `api2.openreview.net/groups?id=host`）。本文將從研究與工程雙視角，完整拆解它的起源與治理、七大開放科學支柱、各旗艦會議的開放政策差異、五階段審查工作流程、六大 API v2 資料物件、全部 12 個官方 GitHub 專案、`openreview-py` 實戰程式碼範例，以及完整的學術與平台術語對照表。

<p class="mfig-source-note"><strong>原始資料來源（Primary Sources）：</strong> 官方平台：<a href="https://openreview.net/" target="_blank" rel="noopener noreferrer">OpenReview.net</a> · 使命與團隊：<a href="https://openreview.net/about" target="_blank" rel="noopener noreferrer">OpenReview About &amp; Mission</a> · 開源組織：<a href="https://github.com/openreview" target="_blank" rel="noopener noreferrer">OpenReview GitHub</a>。</p>

## 1. 平台使命、歷史起源與七大支柱

OpenReview 的官方核心理念是 *「promoting openness in scientific communication, particularly the peer review process」*（促進科學傳播，尤其是同儕審查流程的開放性）。不同於傳統封閉式編輯系統——審稿意見往往消失在私人信件往來中——OpenReview 將每一篇投稿、每一則審查報告、每一條討論留言、每一次決定與版本修訂，都建模為具有權限控制與完整版本紀錄的結構化圖（graph）物件。

### 歷史起源與非營利治理

- **學術起點（2013）：** OpenReview 誕生於美國麻州大學阿默斯特分校（**UMass Amherst**）的 **IESL**（Information Extraction and Synthesis Laboratory，資訊擷取與合成實驗室），由 **Andrew McCallum** 教授團隊主導。其核心設計首次發表於 **ICML 2013 Peer Review Workshop** 論文 [OpenReview: An Open Peer Review System](https://openreview.net/forum?id=xf0zSBd2iufMg)（討論區 ID：`xf0zSBd2iufMg`）。
- **超過十年的開源演進：** 官方 [OpenReview GitHub 組織](https://github.com/openreview)建立於 **2013 年 6 月 16 日**（`2013-06-16`），累積了十餘年的持續工程開發。
- **非營利架構與多元資金：** OpenReview 採任務導向的非營利運作模式，結合 **CS&S**（Code for Science & Society）等財政託管與治理架構，並透過 **OpenReview Foundation** 及多元贊助維持營運。根據 [OpenReview Sponsors](https://openreview.net/sponsors) 頁面，其資金來源涵蓋大型基金會（如陳祖克柏倡議 **CZI**、艾爾弗雷德·P·史隆基金會 Alfred P. Sloan Foundation）以及各大會議與機構贊助。

### OpenReview 七大開放科學支柱

平台將核心能力歸納為七個彼此串連的**開放科學（open science）**支柱，目標是讓研究成果、資料與評審流程更加透明且可重用：

| 支柱名稱 | 實務上的核心功能 |
| :--- | :--- |
| **1. Open Peer Review（開放同儕審查）** | 支援高度可設定的審查透明度——從完全公開的具名審查，到審查期間維持**雙盲（double-blind）**、結果公布後再公開意見 |
| **2. Open Publishing（開放出版）** | 永久且可引用地託管會議論文、工作坊稿件、滾動式期刊（如 **TMLR**）與定稿 PDF，相容 **DOI**（數位物件識別碼）與 **CC BY 4.0**（創用 CC 姓名標示 4.0）授權 |
| **3. Open Discussion（開放討論）** | 結構化的論文討論串（forum），讓作者、指定審稿人、領域主席，以及（依會議規定）一般社群公開交流與答辯 |
| **4. Open Directory（開放學者名錄）** | 持久性的研究者檔案（**Profile**），串連所屬機構、發表歷程、**ORCID**（開放研究者與貢獻者識別碼）與 **DBLP** 電腦科學書目紀錄 |
| **5. Open Recommendations（開放推薦與配對）** | 透過 `openreview-expertise` 與 `openreview-matcher` 進行專業領域建模與適配度（affinity）計算，降低隨機指派造成的審查品質落差 |
| **6. Open API（開放應用程式介面）** | 提供 API v2（`api2.openreview.net`）**REST**（Representational State Transfer，表述性狀態轉移）介面並回傳結構化 **JSON**（JavaScript Object Notation）資料，方便會議系統自動化、研究分析與外部工具整合 |
| **7. Open Source（開放原始碼）** | 於 `openreview` GitHub 組織公開客戶端函式庫、前端介面、專業度模型、驗證工具與 **MCP**（Model Context Protocol，模型上下文協定）伺服器實作 |

<figure class="mfig"><img src="/images/openreview-platform/fig01-paper-forum.avif" alt="OpenReview 桌面版 TMLR 論文討論區介面截圖，顯示論文標題、作者、摘要、PDF 下載與結構化同儕審查討論串" width="1200" height="675" loading="lazy" /><figcaption>圖 1：OpenReview 桌面版論文討論區（<strong>TMLR</strong> — Transactions on Machine Learning Research），集中呈現論文中繼資料、PDF 連結與分層審查討論紀錄。來源：<a href="https://openreview.net/group?id=TMLR" target="_blank" rel="noopener noreferrer">OpenReview TMLR</a>。</figcaption></figure>

## 2. 平台規模、旗艦會議與開放政策差異

直接查詢即時 API v2 宿主群組清單（`https://api2.openreview.net/groups?id=host`），目前共有 **874 個頂級會議／期刊宿主群組**，涵蓋頂尖 AI 會議、滾動式期刊、專題工作坊與大學研討課。必須特別注意的是：**OpenReview 並不會強制所有會議採用同一種公開政策**，而是由各會議自行設定匿名層級、可見權限與公開時機。

### 託管於 OpenReview 的旗艦會議與期刊

| 會議／期刊 | 全名與領域 | 常見開放與匿名模式 | 規模參考（社群背景數據）* |
| :--- | :--- | :--- | :--- |
| **[ICLR](https://openreview.net/group?id=ICLR.cc)** | International Conference on Learning Representations（深度學習） | **全面開放同儕審查：** 所有投稿、審稿意見、答辯與最終決定皆公開（含被拒或撤稿論文）；審稿人維持匿名 | ICLR 2024：約 7,300 篇投稿（錄取率約 31%）；ICLR 2025：8,500+ 篇投稿 |
| **[NeurIPS](https://openreview.net/group?id=NeurIPS.cc)** | Neural Information Processing Systems（機器學習／AI） | **選擇性開放：** 採雙盲審查；錄取論文與其審稿意見公開，被拒論文預設保密（除非作者選擇公開） | NeurIPS 2024：約 15,671 篇投稿（錄取率約 25.8%） |
| **[ICML](https://openreview.net/group?id=ICML.cc)** | International Conference on Machine Learning（機器學習） | **選擇性開放：** 採雙盲審查；錄取論文與其審稿意見公開（並依年度規則管理修訂版可見性） | ICML 2024：9,653 篇投稿（錄取率約 30.5%） |
| **[TMLR](https://openreview.net/group?id=TMLR)** | Transactions on Machine Learning Research（滾動式期刊） | **全年開放滾動審查：** 投稿、審查報告與行動編輯（Action Editor）決定全公開；強調技術嚴謹度而非話題熱度 | 全年滾動式投稿，無單一截稿日 |
| **AAAI** | Association for the Advancement of Artificial Intelligence | 採用 OpenReview 進行雙盲審查與會議工作流程管理 | 大型多軌道綜合 AI 會議 |
| **ACL / NAACL / EMNLP** | **ACL**（計算語言學協會）、**NAACL**（ACL 北美分會）與 **EMNLP**（自然語言處理經驗方法）等 NLP 旗艦會議 | 依年度用於主軌、工作坊與／或 ARR（ACL Rolling Review）流程整合 | 每年數千篇 NLP 論文投稿 |
| **CVPR** | Conference on Computer Vision and Pattern Recognition | 部分專軌、工作坊與審查工具鏈託管於 OpenReview 生態系 | 電腦視覺領域旗艦會議 |
| **CoRL** | Conference on Robot Learning（機器人學習） | **開放同儕審查：** 公開審查報告、答辯與最終決定 | 機器人學習代表性會議 |
| **COLM** | Conference on Language Modeling（語言模型） | **開放同儕審查：** 專注語言模型研究並提供公開討論區 | 快速成長的 LLM 領域會議 |
| **RSS** | Robotics: Science and Systems（機器人理論與系統） | 雙盲／依會議設定之同儕審查流程 | 機器人學核心理論與系統會議 |
| **KDD** | Knowledge Discovery and Data Mining（資料探勘） | 多軌道資料探勘會議流程管理 | 資料科學與探勘旗艦會議 |
| **UAI** | Uncertainty in Artificial Intelligence（AI 不確定性） | 機率機器學習與因果推論會議，採用 OpenReview 託管 | 機器學習理論與統計核心會議 |
| **AISTATS** | Artificial Intelligence and Statistics（AI 與統計） | 統計機器學習會議，使用 OpenReview 進行投稿與審查管理 | AI 與統計交叉領域核心會議 |

*\*社群背景數據說明：上表列出之 ICLR 2024/2025、NeurIPS 2024 與 ICML 2024 投稿量與錄取率為學界廣泛引用的**背景統計數字**，用來呈現平台承載規模，並非 API v2 的即時動態計數。特定年度的精確數字請以 [OpenReview Venues](https://openreview.net/venues) 的該屆官方頁面為準。*

<figure class="mfig"><img src="/images/openreview-platform/fig02-mobile-forum.avif" alt="OpenReview 手機版響應式論文討論區介面截圖，呈現精簡排版、操作按鈕與垂直審查討論串" width="430" height="932" loading="lazy" /><figcaption>圖 2：OpenReview 論文討論區的行動端響應式排版，展示論文中繼資料、PDF 按鈕與巢狀審查討論串如何在窄螢幕上維持可讀性。來源：<a href="https://openreview.net/" target="_blank" rel="noopener noreferrer">OpenReview.net</a>。</figcaption></figure>

### 為何不同會議的開放政策差異這麼大？

許多初學者誤以為「只要論文放在 OpenReview，就一定看得到所有被拒稿件的審稿意見」。事實上，**公開範圍完全由各會議自行決定**：

- **全面透明模式（例如 ICLR、TMLR、CoRL）：** 即便論文最終被拒或撤稿，只要過了會議規定的公開時點，原本的投稿與審稿意見、**meta-review** 仍會保留在公開討論區。這種設計能降低未修正瑕疵就重複轉投的現象，也讓整個審查檔案成為研究社群的教材。
- **僅公開錄取論文模式（例如 NeurIPS、ICML）：** 審查期間維持嚴格的**雙盲**保密；結果公布後，錄取論文及其審稿意見會公開，而被拒論文通常預設維持不公開，以保護作者後續改投其他會議的隱私。

## 3. 會議五階段同儕審查工作流程

每一個大型會議入口背後，其實都是一套由**議程主席（PC, Program Chair）**、**資深領域主席（SAC, Senior Area Chair）**、**領域主席（AC, Area Chair）**、**審稿人（Reviewers）**與**作者（Authors）**共同協作的狀態機。面對動輒 7,000 到 15,000+ 篇的投稿與約半年的緊湊時程，OpenReview 透過以下五個階段自動化權限控管、利益衝突過濾與截止時間閘門。

<figure class="mfig"><img src="/images/openreview-platform/fig03-review-workflow.svg" alt="單色五階段 OpenReview 會議同儕審查工作流程圖：投稿與利益衝突過濾、專業度計算與競標、獨立同儕審查、作者答辯與討論、總評與最終決定" width="840" height="300" loading="lazy" /><figcaption>圖 3：OpenReview 五階段會議同儕審查工作流程——從雙盲投稿與利益衝突（COI）排除，到專業度配對與競標、結構化審查、作者答辯，以及最終總評與錄取決定。製圖：Dev Artisan Journal。</figcaption></figure>

1. **投稿與利益衝突（COI）過濾：** 作者上傳 PDF、摘要與補充材料，並確認個人 **Profile** 資訊。系統會自動比對**利益衝突（COI, Conflict of Interest）**——包含相同機構網域信箱、近期合著紀錄（來自 DBLP / OpenReview 檔案）以及主動申報的師生或合作關係——確保有衝突的審稿人絕對無法看到或評審該篇論文。
2. **專業度建模、適配分數與競標（Bidding）：** 系統透過 `openreview-expertise` 計算**適配分數（affinity score）**，以文字表徵與關鍵字衡量論文主題與審稿人過去發表的契合度。接著審稿人進行**競標（bidding）**（標記 *非常想審*、*願意審* 或 *不願審*），最後由 `openreview-matcher` 在滿足審稿負載上限、多樣性規則與零 COI 的前提下，解出最佳化配對。
3. **獨立同儕審查：** 指定審稿人依會議表單撰寫結構化報告，涵蓋論文摘要、優缺點、提問、嚴謹度（soundness）、表達清晰度、貢獻度、總分與信心分數（confidence）。在**雙盲**規則下，審稿人看不到作者身分，作者與大眾也看不到審稿人姓名。
4. **作者答辯（Rebuttal）與互動討論：** 作者閱讀初審意見後提交 **rebuttal**，澄清誤解、補充額外實驗（ablation study），並在會議允許時更新修訂版 PDF。審稿人與 AC 接著於討論串交流，並視新證據調整評分。
5. **總評（Meta-review）、校準與最終決定：** 由 **AC** 彙整各份審查報告與答辯證據撰寫 **meta-review**，提出錄取（Oral / Spotlight / Poster）或拒稿建議。隨後由 **SAC** 與 **PC** 跨軌道校準審查尺度，最後發布結果通知與定稿 PDF。

## 4. API v2 六大核心資料物件模型

OpenReview 之所以能同時支援 20 篇論文的小型工作坊與 15,000 篇規模的頂尖 AI 會議，而不必為每個會議寫死獨立的資料表，關鍵在於 **API v2（`https://api2.openreview.net`）** 抽象出的**六大圖資料物件（6-object data model）**。

<figure class="mfig"><img src="/images/openreview-platform/fig04-api-v2-data-model.svg" alt="單色 OpenReview API v2 六大核心資料物件架構圖，展示 Groups、Invitations、Notes、Edits、Edges 與 Profiles 之間的關聯" width="840" height="310" loading="lazy" /><figcaption>圖 4：OpenReview API v2（<code>api2.openreview.net</code>）六大核心資料物件：Groups（角色與權限容器）、Invitations（表單結構與規則）、Notes（論文與評論）、Edits（版本稽核紀錄）、Edges（指派與分數連線）與 Profiles（研究者身分）。製圖：Dev Artisan Journal。</figcaption></figure>

| API v2 物件 | 在資料圖中的角色 | 實際會議情境範例 |
| :--- | :--- | :--- |
| **`Note`** | 核心內容文件，內含結構化 JSON `content` 欄位以及 `readers`、`writers`、`signatures` 權限控管 | 一篇投稿論文、一份正式審查報告、一則答辯留言、一份 meta-review 或錄取決定 |
| **`Invitation`** | 定義*誰*可以在*什麼時間*建立或修改物件，並強制規定必須符合的 JSON 欄位結構（schema） | `ICLR.cc/2025/Conference/-/Submission` 或 `.../Submission123/-/Official_Review` |
| **`Group`** | 階層式的身分與權限群組容器，紀錄 `members`、`readers`、`writers` 與 `signatories` | `ICLR.cc/2025/Conference/Reviewers`、`.../Submission123/Authors`，以及擁有 874 個成員的頂級 `host` 群組 |
| **`Edge`** | 具型別、權重與方向的關聯邊，將 `head`（例如論文 ID）連到 `tail`（例如審稿人 ID），而不必反覆修改 `Note` 本體 | 審稿人的 `Affinity_Score`（`weight: 0.87`）、`Bid`（`label: "Very High"`）或 `Conflict` |
| **`Edit`** | 僅可附加（append-only）的修訂歷史紀錄，完整保存對 `Note`、`Group` 或 `Invitation` 的每一次變更以供稽核 | 答辯期間上傳新版 PDF，或在閱讀作者回覆後更新審查分數 |
| **`Profile`** | 研究者的唯一身分識別（如 `~First_Last1`），儲存已驗證信箱、姓名、機構、經歷、ORCID 與 DBLP 連結 | 提供 `openreview-expertise` 抓取過去發表論文來計算審稿適配度 |

## 5. 官方 GitHub 開源生態系（全部 12 個專案）

在 [OpenReview GitHub 組織](https://github.com/openreview)底下的每一個公開倉庫都負責出版、配對或開發工具鏈中的特定環節。以下是透過 GitHub API 即時驗證的**全部 12 個官方專案**完整清單：

| 專案名稱 | Stars | 主要語言 | 授權條款 | 用途說明 |
| :--- | ---: | :--- | :--- | :--- |
| **[openreview-py](https://github.com/openreview/openreview-py)** | 279 | Python | MIT | 官方 Python 用戶端函式庫，支援 OpenReview API v1 與 v2（讀取投稿、自動化會議建置、匯出審稿資料） |
| **[openreview-web](https://github.com/openreview/openreview-web)** | 73 | JavaScript | AGPL-3.0 | 驅動 OpenReview.net 的官方網頁前端介面 |
| **[openreview-expertise](https://github.com/openreview/openreview-expertise)** | 51 | Python | MIT | 論文與審稿人專業領域建模及適配分數（affinity score）產生工具 |
| **[openreview](https://github.com/openreview/openreview)** | 39 | — | 未標示 | 最新版的 OpenReview 官方文件原始碼倉庫 |
| **openreview-matcher** | 23 | Python | 未標示 | 基於條件最佳化的論文－審稿人指派求解器 |
| **openreview-scripts** | 13 | Python | 未標示 | 營運與會議管理自動化輔助腳本 |
| **[openreview-mcp](https://github.com/openreview/openreview-mcp)** | 9 | Python | 未標示 | 官方 **MCP**（Model Context Protocol）伺服器實作，供 AI Agent 工作流程呼叫（2025 年 9 月建立） |
| **[openreview-js](https://github.com/openreview/openreview-js)** | 5 | JavaScript | MIT | 官方 Node.js / JavaScript API 用戶端函式庫 |
| **open-meta-extraction** | 2 | HTML | 未標示 | 論文中繼資料擷取工具與範本 |
| **pdf-ref-resolver** | 2 | TypeScript | 未標示 | 上傳 PDF 的引用文獻自動化解析器 |
| **dblp-rdf-service** | 1 | Python | 未標示 | DBLP 書目資料庫 **RDF**（Resource Description Framework，資源描述框架／連結資料圖格式）整合服務 |
| **latex-validation** | 0 | TypeScript | 未標示 | LaTeX 投稿壓縮檔的結構驗證工具 |

授權條款的差異對企業與研究單位的再利用非常關鍵：

- **函式庫與演算法工具（`openreview-py`、`openreview-js`、`openreview-expertise`）採用寬鬆的 `MIT` 授權**：只要保留版權聲明，即可自由整合進內部研究管線、儀表板或商業產品中。
- **網頁前端（`openreview-web`）採用 `AGPL-3.0`（GNU Affero General Public License v3.0）授權**：屬於強著作傳（copyleft）條款，如果你修改原始碼並以網路服務形式對外提供，也必須以相同授權公開修改後的原始碼。

## 6. 實戰快速上手：使用 `openreview-py` 讀取公開投稿

讀取 OpenReview API v2（`https://api2.openreview.net`）上的公開論文、審稿報告與會議清單**完全不需要帳號或 API Key**。只需安裝官方套件（`pip install openreview-py` 或 `uv add openreview-py`），就能直接查詢如 `TMLR` 等公開期刊：

```python
import openreview

# 匿名連線至 OpenReview API v2（讀取公開資料無須帳密）
client = openreview.api.OpenReviewClient(
    baseurl="https://api2.openreview.net"
)

# 1) 查詢目前註冊的頂級會議／期刊宿主群組數量
host_group = client.get_group("host")
print(f"已註冊的頂級宿主群組數量：{len(host_group.members)}")

# 2) 抓取 5 篇最新的公開 TMLR 投稿論文
submissions = client.get_notes(
    invitation="TMLR/-/Submission",
    limit=5,
)

for note in submissions:
    title = note.content.get("title", {}).get("value", "Untitled")
    authors = ", ".join(note.content.get("authors", {}).get("value", []))
    print(f"- [{note.id}] {title} — {authors}")
```

### 實務提醒與誠實注意事項

- **API v2 的 `content` 嵌套結構：** 不同於舊版 API v1（`note.content["title"]` 直接是字串），API v2 將欄位包成 `{"value": "..."}` 字典結構，方便獨立追蹤欄位層級的中繼資料與權限。
- **存取頻率與快取：** 若需大量分析數千篇歷史論文，請善用 `client.get_all_notes(...)` 並搭配本地端快取，避免高頻率無節制輪詢造成伺服器負擔。
- **官方文件存取限制提醒：** 截至撰文當下，獨立的 `docs.openreview.net` 子網域對自動化請求啟用了防機器人驗證閘門。建議直接收藏兩個經實測可直接存取（HTTP 200）的官方主要來源：[openreview 文件 GitHub 倉庫](https://github.com/openreview/openreview)與 [openreview-py ReadTheDocs 說明文件](https://openreview-py.readthedocs.io/en/latest/)。
- **AI Agent 整合（MCP）：** 若希望讓 LLM 編碼助理或文獻回顧 Agent 透過工具呼叫查詢論文與審查紀錄，可以直接參考官方 [openreview-mcp 專案](https://github.com/openreview/openreview-mcp)。
- **先確認會議政策：** 在假設某會議的被拒論文或審查分數為公開資料前，請務必先確認該屆會議的 `invitation` 命名與公開規則。

## 7. 術語與縮寫完整詞彙表（Glossary）

| 術語／縮寫 | 定義與在 OpenReview 中的角色 |
| :--- | :--- |
| **Open Peer Review（開放同儕審查）** | 將審查報告、作者答辯與最終決定對公眾開放的評審模式（依會議設定，審稿人可能是匿名或具名） |
| **Double-blind / Single-blind / Open identity** | **雙盲（Double-blind）：** 作者與審稿人彼此看不到對方姓名。**單盲（Single-blind）：** 審稿人知道作者是誰，但作者不知道審稿人身分。**公開身分（Open identity）：** 雙方姓名皆公開 |
| **Rebuttal（作者答辯）** | 作者在收到初審報告後提交的結構化回覆，用來澄清誤解、補充實驗數據，並在最終決定前回應審查意見 |
| **Meta-review（領域主席總評）** | 由領域主席（AC）撰寫的綜合評估，統整多位審稿人的共識、評估答辯說服力，並說明最終錄取或拒稿的理由 |
| **PC / SAC / AC** | **PC（Program Chair）** 議程主席（統籌整體會議）、**SAC（Senior Area Chair）** 資深領域主席（負責跨小組標準校準）、**AC（Area Chair）** 領域主席（管理一批論文的審查品質並撰寫總評） |
| **COI（Conflict of Interest，利益衝突）** | 同機構、近期合著、指導師生或私人關係等會影響公正判斷的關聯；系統會自動禁止有 COI 的審稿人接觸該篇論文 |
| **Affinity Score &amp; Bidding（適配分數與競標）** | **適配分數：** 由系統計算審稿人專業領域與論文主題的文字相似度分數。**競標：** 審稿人手動標記偏好審查或婉拒審查的論文清單 |
| **API v2 / REST / JSON** | OpenReview 現行應用程式介面（`api2.openreview.net`），透過 HTTP **REST**（表述性狀態轉移）端點交換結構化 **JSON**（JavaScript 物件標記法）資料 |
| **DOI（數位物件識別碼）** | Digital Object Identifier——賦予學術論文的永久唯一識別碼，確保即使網址變更也不會造成引用失效 |
| **CC BY 4.0** | 創用 CC 姓名標示 4.0 授權（Creative Commons Attribution 4.0），只要標明原作者，允許自由分享與改作學術內容 |
| **Note / Invitation / Edge / Group / Profile / Edit** | OpenReview API v2 的六大核心圖資料物件，分別負責文件內容、表單結構與規則、加權關聯邊、角色權限容器、研究者身分檔案與不可變修訂紀錄 |
| **MCP（Model Context Protocol）** | 模型上下文協定——讓 AI 助理與 Agent 框架以標準化方式連接外部資料來源與工具的開放協定（由 `openreview-mcp` 實作） |
| **AGPL-3.0 vs. MIT** | **MIT：** 寬鬆授權，保留版權聲明即可自由重用（`openreview-py`、`openreview-js`、`openreview-expertise`）。**AGPL-3.0：** 強著作傳授權，若修改並以網路服務部署，須公開修改後的原始碼（`openreview-web`） |
| **DBLP / ORCID** | **DBLP：** 開放電腦科學書目資料庫。**ORCID：** 跨平台的永久研究者數位識別碼，避免同名同姓研究人員混淆 |

<p class="mfig-source-note"><strong>完整已驗證官方主要來源（HTTP 200）：</strong> 平台首頁與資訊：<a href="https://openreview.net/" target="_blank" rel="noopener noreferrer">OpenReview.net</a> · <a href="https://openreview.net/about" target="_blank" rel="noopener noreferrer">About &amp; Mission</a> · <a href="https://openreview.net/venues" target="_blank" rel="noopener noreferrer">Venues Directory</a> · <a href="https://openreview.net/sponsors" target="_blank" rel="noopener noreferrer">Sponsors</a> · 2013 起源論文：<a href="https://openreview.net/forum?id=xf0zSBd2iufMg" target="_blank" rel="noopener noreferrer">OpenReview: An Open Peer Review System</a> · 旗艦會議／期刊頁面：<a href="https://openreview.net/group?id=TMLR" target="_blank" rel="noopener noreferrer">TMLR</a> · <a href="https://openreview.net/group?id=ICLR.cc" target="_blank" rel="noopener noreferrer">ICLR.cc</a> · <a href="https://openreview.net/group?id=NeurIPS.cc" target="_blank" rel="noopener noreferrer">NeurIPS.cc</a> · <a href="https://openreview.net/group?id=ICML.cc" target="_blank" rel="noopener noreferrer">ICML.cc</a> · 程式碼與官方文件：<a href="https://github.com/openreview" target="_blank" rel="noopener noreferrer">OpenReview GitHub Org</a> · <a href="https://github.com/openreview/openreview" target="_blank" rel="noopener noreferrer">openreview (文件倉庫)</a> · <a href="https://github.com/openreview/openreview-py" target="_blank" rel="noopener noreferrer">openreview-py</a>（<a href="https://openreview-py.readthedocs.io/en/latest/" target="_blank" rel="noopener noreferrer">ReadTheDocs</a>） · <a href="https://github.com/openreview/openreview-web" target="_blank" rel="noopener noreferrer">openreview-web</a> · <a href="https://github.com/openreview/openreview-expertise" target="_blank" rel="noopener noreferrer">openreview-expertise</a> · <a href="https://github.com/openreview/openreview-mcp" target="_blank" rel="noopener noreferrer">openreview-mcp</a> · <a href="https://github.com/openreview/openreview-js" target="_blank" rel="noopener noreferrer">openreview-js</a>。</p>
