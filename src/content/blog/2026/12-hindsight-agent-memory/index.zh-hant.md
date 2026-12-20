---
title: "Hindsight 深度解析：打造具備 Retain、Recall 與 Reflect 能力的 AI 代理記憶系統"
description: "深入剖析 Hindsight（v1.3.3，原 vectorize-io/hindsight）——MIT 授權的 AI 代理記憶基礎設施，涵蓋四層記憶資料模型、TEMPR 四策略並行檢索、Decision Models（hs-decide-1-flash）、PostgreSQL/pgvector 儲存引擎，以及經過驗證的 LongMemEval、LoCoMo、AMB 與 BEAM 基準測試。"
pubDate: 2026-12-20T12:00:00+01:00
category: "AI"
tags: ["Hindsight", "Agent Memory", "AI Agents", "RAG", "PostgreSQL", "pgvector", "TEMPR", "MCP", "LLM", "Knowledge Graph", "Benchmarks", "Decision Models"]
keywords: ["Hindsight", "hindsightai", "vectorize-io", "AI 代理記憶", "Hindsight is 20/20", "TEMPR 檢索", "Retain Recall Reflect", "LongMemEval", "LoCoMo", "BEAM 基準測試", "Agent Memory Benchmark", "pgvector", "PostgreSQL 代理記憶", "pg0", "Memlake", "hs-decide-1-flash", "hs-rerank-1", "hs-embed-1", "hs-date-1", "Reciprocal Rank Fusion", "BM25", "HNSW", "Cross-Encoder 重排序", "Memory Banks", "Observations", "Mental Models", "Knowledge Pages", "Memory Defense", "MCP 伺服器", "LLM 長期記憶"]
featured: true
author: "Alex.Hsiao"
readTime: "22 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "Hindsight 編輯封面圖，呈現結合 Retain、Recall 與 Reflect 的 AI 代理記憶架構"
---

# Hindsight 深度解析：打造具備 Retain、Recall 與 Reflect 能力的 AI 代理記憶系統

多數 AI 代理（Agent）所謂的「長期記憶」，其實只是一種脆弱的連續性幻覺：不是把冗長對話紀錄硬塞進上下文視窗，就是透過基礎 **RAG**（Retrieval-Augmented Generation，檢索增強生成）將平面文字切片丟進向量資料庫，寄望幾週後使用者追問時，語意相似度剛好能撈到正確片段。**Hindsight**（[`hindsightai/hindsight`](https://github.com/hindsightai/hindsight)，於 2026 年 12 月 1 日發布 *「Vectorize is now Hindsight AI」* 品牌重塑前原名 `vectorize-io/hindsight`）明確拒絕這兩種捷徑。它奠基於論文 *Hindsight is 20/20: Building Agent Memory that Retains, Recalls, and Reflects*（arXiv `2512.12818v1`），將代理記憶視為**可隨時間演進的結構化推理基底**，並貫徹兩項工程原則：**「在寫入時一次把困難的工作做完（do the hard work once, when you write）」**以及**「保留事實，重建信念（keep the facts, rebuild the beliefs）」**。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://arxiv.org/abs/2512.12818" target="_blank" rel="noopener noreferrer">Hindsight is 20/20: Building Agent Memory that Retains, Recalls, and Reflects</a> (<a href="https://arxiv.org/pdf/2512.12818" target="_blank" rel="noopener noreferrer">PDF</a>) · <a href="https://github.com/hindsightai/hindsight" target="_blank" rel="noopener noreferrer">hindsightai/hindsight (GitHub)</a> · <a href="https://github.com/hindsightai/hindsight/releases/tag/v1.3.3" target="_blank" rel="noopener noreferrer">Release v1.3.3</a> · <a href="https://hindsight.ai/oss/" target="_blank" rel="noopener noreferrer">Hindsight OSS Docs</a> · <a href="https://hindsight.ai/blog/vectorize-is-now-hindsight-ai" target="_blank" rel="noopener noreferrer">Vectorize is now Hindsight AI</a> · <a href="https://hindsight.ai/oss/blog/2026/12/14/happy-birthday-hindsight" target="_blank" rel="noopener noreferrer">Happy Birthday Hindsight (1-Year Post)</a> · <a href="https://benchmarks.hindsight.ai/" target="_blank" rel="noopener noreferrer">Hindsight Benchmarks</a></p>

<figure class="mfig">
  <img src="/images/hindsight-agent-memory/hindsight-banner.avif" alt="Hindsight 官方橫幅，呈現專案品牌與 AI 代理長期記憶定位" loading="lazy" />
  <figcaption><strong>圖 1 — Hindsight 官方橫幅。</strong>原名 <code>vectorize-io/hindsight</code>，於 2026 年 12 月 1 日更名為 Hindsight AI，專注於 AI 代理的結構化長期記憶（來源：<a href="https://github.com/hindsightai/hindsight" target="_blank" rel="noopener noreferrer"><code>hindsightai/hindsight</code></a>）。</figcaption>
</figure>

## 專案快照與首年成長軌跡

自 `2025-10-30` 建立儲存庫至 `2026-12-18` 發布 **`v1.3.3`**，Hindsight 已成長為生產環境中最受矚目的開源代理記憶引擎之一。在 2026 年 12 月 14 日的一週年回顧文章中，團隊也揭露了橫跨 Python、TypeScript 與託管雲端的採用數據。

| 指標 | 已驗證數據 |
| :--- | :--- |
| **儲存庫** | [`hindsightai/hindsight`](https://github.com/hindsightai/hindsight)（原名 `vectorize-io/hindsight`） |
| **品牌重塑日期** | `2026-12-01` — *「Vectorize is now Hindsight AI」* |
| **授權條款** | **MIT License** |
| **主要技術堆疊** | Python（主力）、TypeScript、MDX、Rust、Shell、JS、CSS、Go |
| **建立日期／最新版本** | `2025-10-30` / **`v1.3.3`**（`2026-12-18`） |
| **GitHub 數據** | **75,124** stars · **9,282** forks · **183** open issues |
| **首年工程產出**（`2026-12-14`） | **289** 位貢獻者 · **3,921** 個已合併 **PR**（Pull Request，合併請求）· **81** 個版本發布 |
| **套件與雲端採用** | **PyPI**（Python Package Index）`hindsight-client` 近 30 天下載 **1,179,845** 次 · TypeScript 客戶端累計下載 **1,296,736** 次 · **45,000+** 位 Hindsight Cloud 使用者 |
| **核心論文** | *Hindsight is 20/20: Building Agent Memory that Retains, Recalls, and Reflects* — arXiv `2512.12818v1`（`2025-12-14`） |
| **論文作者** | Chris Latimer、Nicoló Boschi、Andrew Neeser、Chris Bartholomew、Gaurav Srivastava、Xuan Wang、Naren Ramakrishnan（Virginia Tech Sanghani Center for AI and Data Analytics） |

### 為何平面 RAG 難以勝任代理記憶

傳統 **RAG** 將每份文件或聊天訊息視為彼此獨立的靜態文字切片（chunk）。這對不可變的參考手冊十分有效，但面對有狀態（stateful）的 AI 代理時，會在四個環節迅速失效：

1. **缺乏信念演進機制：** 若使用者換了工作或改變偏好，平面切片只會讓相互矛盾的敘述並存，缺乏證據權重與整合流程。
2. **時間推理薄弱：** 純向量相似度難以可靠區分*「上週二發生的事」*與*「我昨天才得知的事」*。
3. **對關係結構視而不見：** 實體關聯與因果鏈需要圖譜遍歷（graph traversal），而非僅在孤立嵌入向量上計算餘弦相似度。
4. **讀取端推理成本過高：** 在查詢當下把未經整理的原始紀錄塞給 **LLM**（Large Language Model，大型語言模型），不僅浪費 Token，也會放大幻覺風險。

Hindsight 將整套架構翻轉為三個核心動詞——**`retain`**、**`recall`** 與 **`reflect`**——並嚴格區隔不可變的事實紀錄與經過綜合提煉的信念。

<figure class="mfig">
  <img src="/images/hindsight-agent-memory/hindsight-overview.avif" alt="Hindsight 官方架構總覽圖，展示 Retain、Recall 與 Reflect 三大操作與結構化記憶庫" loading="lazy" />
  <figcaption><strong>圖 2 — Hindsight 官方架構總覽。</strong>呈現 <code>retain</code>（寫入時萃取與圖譜索引）、<code>recall</code>（多策略檢索）與 <code>reflect</code>（分層記憶上的代理推理）之整體資料流（來源：<a href="https://hindsight.ai/oss/" target="_blank" rel="noopener noreferrer">Hindsight OSS 官方文件</a>）。</figcaption>
</figure>

---

## 記憶資料模型：隔離 Memory Bank 中的四層結構

在 Hindsight 中，每個租戶、使用者、專案或代理角色都存放於各自隔離的 **Memory Bank**（記憶庫）內。每個記憶庫並非單一扁平向量表，而是劃分為**四個明確層級**：

| 層級 | 識別子／產物 | 認知角色與可變性 |
| :--- | :--- | :--- |
| **1. World facts（世界事實）** | `world` | 關於人物、系統、環境與事件的客觀第三方事實。一旦萃取完成即作為不可變的歷史紀錄保存。 |
| **2. Experiences（代理經歷）** | `experience` | 代理自身行動、觀察或承諾的第一人稱情節記憶。判定依據是**說話者身分，而非文法人稱**——因此使用者說*「我週五會部署」*會存為關於使用者的 `world` 事實，只有代理自身行為才屬於 `experience`。 |
| **3. Observations（觀察結論）** | 整合後的信念 | 由背景非同步流程根據原始事實歸納而成的證據型信念。每筆觀察都會保留**原文引述（exact quotes）**與衡量佐證強度的 **`proof_count`**。當新事實流入時，系統會**精煉修正，而非靜默覆寫**。 |
| **4. Mental Models & Pages（心智模型與知識頁面）** | 常駐解答與活文件 Wiki | 針對常見問題於背景定期重新整理的預先計算解答，執行時期查詢僅需**一次一般資料庫讀取**。**Pages** 則將記憶庫內容整理為可維護的 Markdown Wiki（相容於 **OKF**／Open Knowledge Format 等可攜式 Markdown 工作流）。 |

> **術語演進（論文 vs. `v1.3.3`）：** 2025 年 12 月的 arXiv 論文（`2512.12818v1`）提出了世界事實、代理經歷、觀察結論與觀點／心智模型綜合的原始分類法；演進至 `v1.3.3` 後，正式 **API**（Application Programming Interface，應用程式介面）與官方文件進一步將最上層具體化為 **Mental Models**（背景更新的常駐解答）與 **Pages**（以記憶庫證據驅動的 Markdown Wiki 視圖）。

<figure class="mfig">
  <img src="/images/hindsight-agent-memory/fig01-memory-taxonomy-and-cycle.zh-hant.svg" alt="單色編輯風格圖解，呈現 Hindsight 隔離 Memory Bank 的四層記憶、雙時間維度與四種知識圖譜邊緣" loading="lazy" />
  <figcaption><strong>圖 3 — 記憶分類法、圖譜邊緣與寫入週期。</strong>隔離的 Memory Bank 將不可變的 <code>world</code> 事實與依說話者區分的 <code>experience</code> 紀錄，與具備 <code>proof_count</code> 及原文引述的 <strong>Observations</strong> 和背景刷新的 <strong>Mental Models &amp; Pages</strong> 分層治理，並透過四種圖譜連結與雙時間軸串聯。</figcaption>
</figure>

### 知識圖譜連結與雙時間維度

在 `retain` 寫入階段，事實不只會產生嵌入向量，還會透過**四類圖譜連結**編織為輕量級知識圖譜：

- **實體連結（Entity links）：** 跨事實萃取並消歧後的共同實體（人物、服務、儲存庫、產品等）。
- **時間連結（Temporal links）：** 沿時間軸建立的先後順序與鄰近關係。
- **語意 kNN 連結（Semantic kNN links）：** **kNN**（k-Nearest Neighbors，k 近鄰）向量邊，即便沒有重複關鍵字也能連結概念相近的事實。
- **因果連結（Causal links）：** 具有方向性的因果邊（例如某次設定變更觸發的服務中斷）。

此外，每筆紀錄都會同時記錄**兩個獨立的時間維度**：

1. **事件時間（發生時間）：** 該事實或動作在真實世界實際發生的時間點。
2. **寫入／學習時間（得知時間）：** 代理接觸並寫入該筆事實的時間點。

分離這兩個時鐘能徹底消除回顧性查詢的歧義：代理能清楚區分*「我們何時遷移計費服務？」*與*「你最早是什麼時候聽說遷移這件事？」*。

---

## 儲存引擎架構

Hindsight 並未從零打造封閉的專有資料庫，而是將開源引擎建立在 **PostgreSQL 15+** 與 **`pgvector` 0.5.0+** 之上——在單一資料庫內同時享有 **ACID**（Atomicity、Consistency、Isolation、Durability，交易原子性／一致性／隔離性／持久性）保證、**HNSW**（Hierarchical Navigable Small World，階層可導航小世界圖）近似最近鄰向量索引、建構於 `tsvector` 上的 **GIN**（Generalized Inverted Index，廣義反向索引）全文檢索、**JSONB**（二進位 JSON）結構化欄位，以及用於多跳圖譜遍歷的**遞迴 CTE**（Common Table Expression，通用資料表運算式）。

| 儲存方案 | 底層技術 | 核心特性與適用場景 |
| :--- | :--- | :--- |
| **PostgreSQL + `pgvector`** | PostgreSQL 15+、`pgvector` 0.5.0+（可搭配 **Citus** 水平分片） | 生產環境預設方案。整合 HNSW 向量檢索、GIN/`tsvector`、JSONB、遞迴 CTE 圖譜遍歷與完整 ACID 保證。 |
| **內嵌式 `pg0`** | 本地自含 PostgreSQL，連接埠 **`5555`**（`~/.hindsight/pg0/`） | 零設定開發體驗，適合本地 **CLI**（Command-Line Interface，命令列介面）、測試與 `HindsightServer` 內嵌模式。 |
| **可插拔 BM25 擴充套件** | `native`、`vchord`、`pg_textsearch`、`pgroonga`、`pg_search` | 在預設 **TF-IDF**（Term Frequency–Inverse Document Frequency，詞頻－逆文件頻率）之外提供 **BM25**（Best Matching 25）詞法評分；其中 `pg_search` 支援 **`jieba`**、**`chinese_compatible`** 與 **`ngram`** 等 **CJK**（中日韓）斷詞器。 |
| **Oracle AI Database 23ai** | Oracle 23ai 原生向量與關聯引擎 | 適合已標準化於 Oracle 基礎架構的企業級關聯式部署。 |
| **Memlake（企業版）** | 客製化 **Rust** 物件儲存引擎 | 專為極致規模打造：直接於物件儲存層支援 **1 億筆（100M）記憶、<100 ms** 檢索延遲。 |

---

## 三大核心操作：Retain、Recall 與 Reflect

### 1. `retain` — 在寫入當下完成重工

`retain` 介面負責接收對話、文件或多模態內容，並將其轉譯為結構化事實、圖譜邊緣與向量嵌入：

- **五種萃取模式：** 支援 **`concise`**（精簡高訊噪事實）、**`verbose`**（保留完整細節）、**`custom`**（領域自訂萃取規則）、**`verbatim`**（原句保留）以及 **`chunks`**（跳過 LLM 萃取的輕量原始分段）。
- **實驗性切分：** `retain_chunking: "scan"` 提供針對長篇非結構化輸入的掃描式分塊器。
- **任務導向引導：** **`retain_mission`** 允許在記憶庫層級指定萃取重點，讓抽取器專注於該代理最關鍵的領域知識。
- **多模態輸入：** 支援 **`text` + base64 `image`**（二進位轉文字編碼圖片）負載，可透過 `HINDSIGHT_API_VLM_MODEL` 指定 **VLM**（Vision-Language Model，視覺語言模型）進行解析。
- **Memory Defense（記憶防護）：** 內建安全掃描器，涵蓋 **45 組機密金鑰與 PII**（Personally Identifiable Information，個人識別資訊）偵測規則；若整批輸入都被攔截，API 會採取安全關閉策略回傳 **HTTP 422**（**HTTP**：超文字傳輸協定；`422` 代表無法處理的實體）。
- **非同步整合：** 原始事實落盤後，背景整合器會將其與既有 **Observations** 比對（預設餘弦相似度閾值 **`0.97`**），在不覆寫底層 `world`/`experience` 事實的前提下合併佐證引述、累加 `proof_count` 或精煉信念。

### 2. `recall` — TEMPR 四策略並行檢索管線

當代理需要提取證據時，`recall` 會啟動 **TEMPR**（**Temporal Entity Memory Priming Retrieval**），**並行**執行四種互補檢索策略，再經過融合、重排序、加權強化與 Token 預算截斷。

<figure class="mfig">
  <img src="/images/hindsight-agent-memory/fig02-tempr-retrieval-pipeline.zh-hant.svg" alt="Hindsight TEMPR 檢索管線單色流程圖，呈現四條並行檢索路徑、RRF k=60 融合、Cross-Encoder 或 Decision Model 重排序、乘法加權與 Token 預算截斷" loading="lazy" />
  <figcaption><strong>圖 4 — TEMPR 四策略檢索管線。</strong>四條並行路徑（語意 HNSW、BM25/FTS、圖譜遍歷、時間模型 <code>hs-date-1</code>）匯入 <strong>RRF</strong>（<code>k=60</code>），接著可走 Cross-Encoder 重排序＋乘法加權，或由 <code>hs-decide-1-flash</code> 決策模型一次完成重排、剪枝與去重，最後依 Token 預算輸出。</figcaption>
</figure>

#### 四條並行檢索路徑

1. **語意檢索：** `pgvector` **HNSW** 近似最近鄰搜尋，**`ef_search`** 可調高至 **`1000`** 以換取高召回率。
2. **詞法檢索（BM25 / FTS）：** 結合 PostgreSQL GIN/`tsvector` **FTS**（Full-Text Search，全文檢索）與可插拔 **BM25** 擴充套件（`native`、`vchord`、`pg_textsearch`、`pgroonga`、`pg_search`）。
3. **圖譜遍歷：** 沿知識圖譜多跳擴展，候選分數定義為：

$$
\text{graph\_score} = \text{entity\_score} + \text{semantic\_score} + \text{causal\_score} \in [0, 3]
$$

   其中實體重疊分數透過雙曲正切函數平滑飽和：

$$
\text{entity\_score} = \tanh(\text{shared\_entity\_count} \times 0.5)
$$

4. **時間檢索：** 由輕量日期解析模型 **`hs-date-1`** 驅動，支援 **16 種語言**、延遲僅約 **~1 ms**，將自然語言時間表述對齊記憶庫的雙時間軸。

#### 四階段後處理流程

- **階段 1 — 倒數排名融合（RRF）：** 以標準 **RRF**（Reciprocal Rank Fusion，`k = 60`）直接合併四條排名清單，免去脆弱的跨引擎分數校準：

$$
\text{RRF}(d) = \sum_{s \in S} \frac{1}{60 + \text{rank}_s(d)}
$$

- **階段 2 — 重排序（Cross-Encoder 或決策模型）：**
  - *標準路徑：* 由 Cross-Encoder 重排前 **300** 筆候選（本地批次大小 **32**，透過 **TEI**／Text Embeddings Inference 推論時為 **128**）；若原始 **logit**（未正規化的模型輸出分數）超出 `[0, 1]` 區間，則套用 **sigmoid 正規化**（$\sigma(x) = 1/(1+e^{-x})$，將實數映射到 $(0, 1)$）。
  - *決策模型路徑：* 啟用 **`hs-decide-1-flash`** 後，小型決策模型會同時完成重排、剔除無關片段與去除重複記憶，並**直接跳過階段 3 的乘法加權**。
- **階段 3 — 乘法加權（標準路徑）：** 套用三項有界乘法訊號：
  - **新近度（Recency，**$\alpha = 0.2$**）：** **365 天線性衰減**，範圍鎖定 **`[0.1, 1.0]`**。
  - **時間對齊（Temporal，**$\alpha = 0.2$**）：** 強化事件或寫入時間落在查詢解析區間內的記憶。
  - **佐證強度（`proof_count`，**$\alpha = 0.1$**）：** 獎勵獲得多次獨立佐證的觀察結論：

$$
\text{proof\_factor} = \text{clamp}\!\left(0.5 + \frac{\ln(\text{proof\_count})}{10},\; 0,\; 1\right)
$$

    於 **150+ 次佐證**時達到上限（$\ln$ 為自然對數）；三者合併後對分數的影響區間為 **+27% 至 -23%**。
- **階段 4 — Token 預算截斷：** 在 **`max_tokens=4096`** 內打包最終記憶。檢索強度預算支援**固定上限**（`low = 100`、`mid = 300`、`high = 1000`）或**自適應比例**（`2.5%`、`7.5%`、`25%`，夾限於 **`[20, 2000]`**）。

### 3. `reflect` — 分層記憶上的代理式推理迴圈

不同於 `recall` 直接回傳排名清單，**`reflect`** 會啟動上限 **10 次迭代**的**代理式推理迴圈**，嚴格遵守**由高層到低層的檢索順序（Mental Models → Observations → Raw Facts）**，優先使用已濃縮的知識，必要時才下探至原始事實。

迴圈內提供六項工具：

1. `search_mental_models` — 搜尋相關常駐解答。
2. `read_mental_models` — 讀取完整的預先計算心智模型內容。
3. `search_observations` — 檢索附帶原文引述的觀察結論。
4. `recall` — 當高層摘要資訊不足時呼叫 TEMPR 管線。
5. `expand` — 檢視特定記憶的周邊上下文或圖譜鄰接節點。
6. `done` — 完成推理並輸出綜合解答。

思考風格由兩層控制機制調整：

- **Disposition（軟性特質）：** 三項評分範圍 **`1–5`** 的人格軸線——**`skepticism`（懷疑度）**、**`literalism`（字面忠實度）**與 **`empathy`（同理心）**——搭配自然語言 **`mission`**。
- **Directives（硬性規則）：** 輸出必須嚴格遵守的不可違背限制。

輸出端支援 **`response_schema`** 結構化驗證、指向真實記憶 ID 的**可驗證 `based_on` 引用**，以及用於稽核每輪推理的 **`trace`**。搭配 `hs-decide-1-flash` 負責檢索剪枝時，`reflect` 平均迭代輪數會從 **`4.4` 降至 `2.5`**。

---

## Decision Models（`v1.2.0`）與開源權重生態

2026 年 11 月的 **`v1.2.0`** 發布了專為代理記憶編排訓練的小型 **Decision Models**，取代內部四個高頻重複控制點上的昂貴通用 **LLM** 呼叫，並於 Hugging Face 開放權重。

| 模型 | 參數量 | 授權 | 基礎架構 | 上下文長度 | 輸入成本 | 延遲／輸出 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **[`hs-decide-1-flash`](https://huggingface.co/hindsight-ai/hs-decide-1-flash)** | **`0.8B`** | Apache 2.0 | `Qwen/Qwen3.5-0.8B` | `65,536` | **`$0.02 / 1M`** | 中位數 **`167 ms`**，**p90**（第 90 百分位）**`350 ms`** |
| **[`hs-rerank-1`](https://huggingface.co/hindsight-ai/hs-rerank-1)** | **`114M`** | MIT | `jhu-clsp/mmBERT-small` | `8,192` | **`$0.015 / 1M`** | 多語言 Cross-Encoder 重排序器 |
| **[`hs-embed-1`](https://huggingface.co/hindsight-ai/hs-embed-1)** | **`112M`** | MIT | `hotchpotch/bekko-embedding-v1-a25m` | `8,192` | **`$0.005 / 1M`** | **`384-d`** 稠密嵌入向量 |

<figure class="mfig">
  <img src="/images/hindsight-agent-memory/hindsight-models-cover.avif" alt="Hindsight Decision Models 官方發布主視覺，展示 hs-decide-1-flash、hs-rerank-1 與 hs-embed-1" loading="lazy" />
  <figcaption><strong>圖 5 — Hindsight Models 官方發布視覺圖。</strong>2026 年 11 月（<code>v1.2.0</code>）釋出的三款開源權重專用模型，將重排序、剪枝、整合與知識頁面生成從通用 LLM 卸載出來（來源：<a href="https://hindsight.ai/oss/blog/2026/11/03/hindsight-models" target="_blank" rel="noopener noreferrer">Hindsight Models 官方部落格</a>）。</figcaption>
</figure>

### 四大決策點

1. **Recall：** 在單次推論內完成 TEMPR 候選集的重排序、剪枝與去重（並略過階段 3 啟發式加權）。
2. **Consolidation（整合）：** 判斷新事實應強化、精煉或區隔既有 Observations，**LLM 呼叫量減少約 40%**。
3. **Reflect：** 在推理迴圈內即時過濾冗餘證據，將平均輪數從 **`4.4 → 2.5`**。
4. **Knowledge Pages（知識頁面）：** 將頁面生成規劃由 **`3 → 1` 次呼叫**，**輸入 Token 減少約 70%**。

### 誠實揭露的 1,000 筆案例權衡數據

Hindsight 官方部落格公開了 **1,000 筆案例**的對照評估，誠實呈現搭配 `hs-decide-1-flash` 後的成本與品質變化：

- **`gemini-3.8-flash`：** 總成本從 **`$147 → $61`**（**便宜 2.4 倍**），整體速度提升 **1.9 倍**，單看 `reflect` 成本更從 **`$36 → $7.91`**。
- **`glm-5.3-flash`：** 回答品質從 **`73.8 → 87.1`** 大幅躍升，總成本則因決策品質提升而略增 **`$4.58 → $7.72`**。
- **`gpt-6-luna`：** 總成本從 **`$16 → $9.88`**。
- **`reflect` 品質微幅下降的提醒：** 團隊坦誠指出，在 7 款測試 LLM 中有 4 款出現約 **`~3 pp`（百分點）**的 `reflect` 品質下滑，其中 **`gemini-3.1-flash-lite`** 更由 **`94.1 → 85.3`**。對推理精度極度敏感的應用，建議先以自有資料集實測後再決定是否全面開啟。

---

## 已驗證基準測試：LongMemEval、LoCoMo、AMB 與 BEAM

Hindsight 橫跨四套代表性基準測試，驗證範圍從多輪對話記憶、跨會話知識更新一路延伸至 **100K–10M Token** 的超長歷史紀錄。

<figure class="mfig">
  <img src="/images/hindsight-agent-memory/hindsight-longmemeval-official.avif" alt="LongMemEval 官方基準測試圖表，對比 Hindsight、全上下文 LLM、Zep 與 Supermemory" loading="lazy" />
  <figcaption><strong>圖 6 — LongMemEval 官方測試結果。</strong>收錄於 arXiv <code>2512.12818v1</code>（Table 3），涵蓋六大 LongMemEval 評測維度（來源：<a href="https://arxiv.org/abs/2512.12818" target="_blank" rel="noopener noreferrer">Hindsight is 20/20 論文</a>／<a href="https://benchmarks.hindsight.ai/" target="_blank" rel="noopener noreferrer">benchmarks.hindsight.ai</a>）。</figcaption>
</figure>

### LongMemEval（arXiv `2512.12818v1`，Table 3）

**LongMemEval** 針對**六大類別**檢驗長期互動記憶：`single-session-user`、`single-session-assistant`、`single-session-preference`、`knowledge-update`、`temporal-reasoning` 與 `multi-session`。下表完整收錄 arXiv `2512.12818v1` Table 3 經核實的各類別細分成績（粗體為該列最高分）：

| 評測類別 | Full-ctx GPT-4o | Full-ctx OSS-20B | Zep GPT-4o | Supermemory GPT-4o | Supermemory GPT-5 | Supermemory Gemini-3 | Hindsight OSS-20B | Hindsight OSS-120B | Hindsight Gemini-3 |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `single-session-user` | `81.4` | `38.6` | `92.9` | `97.1` | `97.1` | `98.6` | `95.7` | **`100.0`** | `97.1` |
| `single-session-assistant` | `94.6` | `80.4` | `80.4` | `96.4` | **`100.0`** | `98.2` | `94.6` | `98.2` | `96.4` |
| `single-session-preference` | `20.0` | `20.0` | `56.7` | `70.0` | `76.7` | `70.0` | `66.7` | **`86.7`** | `80.0` |
| `knowledge-update` | `78.2` | `60.3` | `83.3` | `88.5` | `87.2` | `89.7` | `84.6` | `92.3` | **`94.9`** |
| `temporal-reasoning` | `45.1` | `31.6` | `62.4` | `76.7` | `81.2` | `82.0` | `79.7` | `85.7` | **`91.0`** |
| `multi-session` | `44.3` | `21.1` | `57.9` | `71.4` | `75.2` | `76.7` | `79.7` | `81.2` | **`87.2`** |
| **Overall（總體）** | `60.2` | `39.0` | `71.2` | `81.6` | `84.6` | `85.2` | `83.6` | `89.0` | **`91.4`** |

*註：在 **OSS-20B** 開源權重骨幹上，Hindsight 較全上下文輸入提升 **+44.6 個百分點（pp）**（`39.0 → 83.6`）。*

### LoCoMo（arXiv `2512.12818v1`，Table 4）

**LoCoMo** 評測跨越多段長對話會話的長期記憶一致性。

| 系統 | LoCoMo 分數 | 備註 |
| :--- | :--- | :--- |
| OpenAI | `52.90%` | 參考基線 |
| LangMem | `58.10%` | 框架基線 |
| Mem0 | `66.88%` | 向量／事實記憶基線 |
| Mem0-Graph | `68.44%` | 圖譜增強版本 |
| Zep | `75.14%` | 時序圖譜基線 |
| Memobase | `75.78%` | 公開基線 |
| Backboard | `90.00%` | 官方自報數據 |
| **Hindsight（OSS-20B）** | **`83.18%`** | 開源權重骨幹 |
| **Hindsight（OSS-120B）** | **`85.67%`** | 開源權重骨幹 |
| **Hindsight（Gemini-3）** | **`89.61%`** | 論文 Table 4 Hindsight 最高分 |

### Agent Memory Benchmark（AMB，`v0.4.19`，2026 年 3 月）

透過 [`hindsightai/agent-memory-benchmark`](https://github.com/hindsightai/agent-memory-benchmark) 釋出的 **AMB**（Agent Memory Benchmark）標準化評測套件，在 **`v0.4.19`**（2026 年 3 月）版本下取得以下成績：

| AMB 測試套件 | Hindsight `v0.4.19` 分數 |
| :--- | :--- |
| **LoCoMo** | **`92.0%`** |
| **LongMemEval** | **`94.6%`** |
| **LifeBench** | **`71.5%`** |
| **PersonaMem** | **`86.6%`** |

### BEAM（100K–10M Tokens，2026 年 4 月）

**BEAM** 將記憶考驗推升至 **100K 到 1,000 萬（10M）Token** 的超長尺度——在此量級下，單純把紀錄塞進上下文往往因延遲、成本與「迷失於中間（lost in the middle）」效應而潰敗。

<figure class="mfig">
  <img src="/images/hindsight-agent-memory/hindsight-beam-official.avif" alt="BEAM 官方基準測試圖表，呈現 100K 至 10M tokens 下 Hindsight 與 Honcho、LIGHT、RAG 的差距" loading="lazy" />
  <figcaption><strong>圖 7 — BEAM 官方基準測試（100K–10M Tokens）。</strong>發布於 2026 年 4 月 2 日，比較 Hindsight 與 Honcho、LIGHT 及標準 RAG 在四個長上下文量級上的表現（來源：<a href="https://hindsight.ai/oss/blog/2026/04/02/beam-sota" target="_blank" rel="noopener noreferrer">Hindsight BEAM SOTA 部落格</a>）。</figcaption>
</figure>

| 系統 | 量級 1 | 量級 2 | 量級 3 | 量級 4 |
| :--- | :--- | :--- | :--- | :--- |
| **Hindsight** | **`73.4`** | **`71.1`** | **`73.9`** | **`64.1`** |
| Honcho | `63.0` | `64.9` | `63.1` | `40.6` |
| LIGHT | `35.8` | `35.9` | `33.6` | `26.6` |
| 標準 RAG | `32.3` | `33.0` | `30.7` | `24.9` |

*註：Hindsight 檢索品質評測亦會搭配 **nDCG@10**（Normalized Discounted Cumulative Gain at rank 10，前 10 名正規化折損累計增益）衡量最相關記憶是否確實排在最前端。*

<figure class="mfig">
  <img src="/images/hindsight-agent-memory/fig03-benchmarks-and-decision-models.zh-hant.svg" alt="單色編輯風格比較圖，彙整 LongMemEval、LoCoMo、BEAM 分數與 Decision Model 成本品質權衡" loading="lazy" />
  <figcaption><strong>圖 8 — 基準測試總覽與 Decision Model 權衡。</strong>跨套件對照 LongMemEval、LoCoMo 與 BEAM 成績，並呈現搭配 <code>hs-decide-1-flash</code> 後的 1,000 筆案例成本與品質影響。</figcaption>
</figure>

---

## 程式碼快速上手：Python、TypeScript、LiteLLM 與內嵌伺服器

在整個 **SDK**（Software Development Kit，軟體開發套件）生態系中，四種整合途徑共用一致的 `retain` / `recall` / `reflect` 契約。

### Python 客戶端（`hindsight-client`）

```python
from hindsight_client import Hindsight

client = Hindsight(base_url="http://localhost:8888")

# 1. Retain：萃取結構化世界事實、代理經歷與圖譜連結
client.retain(
    bank_id="my-bank",
    content="Alice joined the platform team in March and prefers PostgreSQL over DynamoDB.",
)

# 2. Recall：TEMPR 四策略檢索與 Token 預算控制
results = client.recall(
    bank_id="my-bank",
    query="What database does Alice prefer?",
)

# 3. Reflect：分層記憶推理（Mental Models -> Observations -> Raw Facts）
answer = client.reflect(
    bank_id="my-bank",
    query="Recommend a storage engine for Alice's new microservice.",
)
print(answer.text)
```

### Node.js / TypeScript 客戶端（`@vectorize-io/hindsight-client`）

```typescript
import { HindsightClient } from "@vectorize-io/hindsight-client";

const client = new HindsightClient({ baseUrl: "http://localhost:8888" });

await client.retain("my-bank", "Alice joined the platform team in March.");

const memories = await client.recall("my-bank", "Which team did Alice join?");

const reflection = await client.reflect(
  "my-bank",
  "Summarize Alice's current engineering focus."
);
console.log(reflection.text);
```

### 零重構 OpenAI 包裝器（`hindsight-litellm`）

```python
from openai import OpenAI
from hindsight_litellm import wrap_openai

client = wrap_openai(
    OpenAI(),
    bank_id="user-123",
    hindsight_api_url="http://localhost:8888",
)

response = client.chat.completions.create(
    model="gpt-4o",
    messages=[{"role": "user", "content": "What database did I say I prefer?"}],
)
print(response.choices[0].message.content)
```

### 內嵌式伺服器（`HindsightServer` + `pg0`）

```python
from hindsight import HindsightServer, HindsightClient

with HindsightServer(llm_provider="openai", llm_api_key="...") as server:
    client = HindsightClient(base_url=server.url)
    client.retain(bank_id="local-demo", content="Deploy window is Tuesdays 02:00 UTC.")
    print(client.reflect(bank_id="local-demo", query="When do we deploy?").text)
```

---

## 部署方式與生態整合

Hindsight 同時覆蓋個人開發機、Kubernetes 叢集與程式開發代理的 **MCP**（Model Context Protocol，模型上下文協定）環境：

- **Docker（一體化映像檔）：** `images.hindsight.ai/hindsight:latest`，**API** 連接埠 **`8888`**，管理介面 **UI**（User Interface，使用者介面）連接埠 **`9999`**。
- **Docker Compose：** 串聯 Hindsight API、UI 與外部 PostgreSQL + `pgvector` 服務。
- **Python 套件：** `pip install hindsight-api`（可選配連接埠 `5555` 的內嵌 `pg0`）。
- **免安裝 CLI 啟動：** `uvx hindsight-embed` 快速啟動內嵌式伺服器。
- **Kubernetes Helm Chart：** `oci://images.hindsight.ai/charts/hindsight`（**OCI**：Open Container Initiative 開放容器倡議格式）。
- **內建 MCP 伺服器：** 每個 Memory Bank 直接暴露 **`/mcp/{bank_id}/`** 端點，讓任何支援 MCP 的客戶端都能掛載 `retain`、`recall`、`reflect`。
- **Coding Agents 一鍵安裝：** `npx @vectorize-io/hindsight-coding-agents install all`，替常用開發代理接入持久記憶。
- **廣度支援：** 整合 **25+ LLM 供應商**與 **60+ 框架／閘道／代理執行環境**。

---

## 技術術語速查表

| 術語 | 定義說明 |
| :--- | :--- |
| **ACID** | 原子性、一致性、隔離性、持久性——由 PostgreSQL 提供的關聯式交易可靠性保證。 |
| **AMB** | Agent Memory Benchmark（`hindsightai/agent-memory-benchmark`），涵蓋 LoCoMo、LongMemEval、LifeBench 與 PersonaMem 的開源評測套件。 |
| **API** | Application Programming Interface（應用程式介面），Hindsight 預設於連接埠 `8888` 提供服務。 |
| **base64** | 二進位轉文字編碼格式，用於多模態 `retain` 請求中夾帶圖片。 |
| **BEAM** | 規模跨越 `100K` 至 `10M` Token 的超長上下文代理記憶基準測試。 |
| **BM25** | Best Matching 25，改良自傳統 TF-IDF 的機率式詞法排序演算法。 |
| **Citus** | PostgreSQL 分散式擴充套件，支援跨節點水平分片。 |
| **CJK** | 中文、日文與韓文（Chinese, Japanese, and Korean），在 `pg_search` 中需搭配 `jieba`、`chinese_compatible` 或 `ngram` 斷詞器。 |
| **CLI** | Command-Line Interface（命令列介面），例如 `uvx hindsight-embed`。 |
| **CTE** | Common Table Expression（通用資料表運算式），遞迴 CTE 可在 SQL 內完成圖譜遍歷。 |
| **FTS** | Full-Text Search（全文檢索），基於 PostgreSQL `tsvector` 與 GIN 索引的關鍵字檢索。 |
| **GIN** | Generalized Inverted Index（廣義反向索引），加速全文檢索與 JSONB 包含查詢。 |
| **HNSW** | Hierarchical Navigable Small World，`pgvector` 採用的圖式近似最近鄰向量索引。 |
| **HTTP** | Hypertext Transfer Protocol（超文字傳輸協定），Hindsight REST API 的傳輸協定（例如遭 Memory Defense 攔截時回傳 `HTTP 422`）。 |
| **JSON** | JavaScript Object Notation，輕量結構化資料交換格式。 |
| **JSONB** | 二進位 JSON，PostgreSQL 支援索引的結構化 JSON 儲存格式。 |
| **kNN** | k-Nearest Neighbors（k 近鄰），用於建立語意相近事實間的向量邊緣。 |
| **LLM** | Large Language Model（大型語言模型），負責事實萃取、推理與回應生成。 |
| **ln** | 自然對數（$\log_e$），用於階段 3 的 `proof_factor`，對重複佐證採遞減權重。 |
| **LoCoMo** | 收錄於 arXiv `2512.12818v1` 的長對話多會話記憶一致性基準測試。 |
| **logit** | 模型在機率校準（如 sigmoid）之前輸出的原始未正規化分數。 |
| **LongMemEval** | arXiv `2512.12818v1` Table 3 採用的六大類長期互動記憶基準測試。 |
| **MCP** | Model Context Protocol（模型上下文協定），代理可透過 `/mcp/{bank_id}/` 掛載記憶工具。 |
| **MIT** | 麻省理工學院授權條款（MIT License），Hindsight、`hs-rerank-1` 與 `hs-embed-1` 皆採此寬鬆開源授權。 |
| **nDCG@10** | 前 10 名正規化折損累計增益，衡量高相關記憶是否排在檢索結果前列。 |
| **OCI** | Open Container Initiative（開放容器倡議），容器映像與 Helm Chart 的標準格式（`oci://`）。 |
| **OKF** | Open Knowledge Format（開放知識格式），相容於 Wiki 風格 Knowledge Pages 的可攜式 Markdown 規範。 |
| **OSS** | Open-Source Software（開源軟體），例如 Hindsight OSS 文件；亦用於 `OSS-20B` / `OSS-120B` 模型名稱。 |
| **p90** | 第 90 百分位（90% 請求的延遲低於此數值，`hs-decide-1-flash` 為 `350 ms`）。 |
| **PII** | Personally Identifiable Information（個人識別資訊），受 Memory Defense 45 組偵測規則保護。 |
| **pp** | Percentage points（百分點），衡量兩個百分比數值的絕對差（如 `39.0%` → `83.6%` 為 `+44.6 pp`）。 |
| **PR** | Pull Request（合併請求），Hindsight 首年共合併 `3,921` 個 PR。 |
| **PyPI** | Python Package Index，託管 `hindsight-client` 與 `hindsight-api` 的官方 Python 套件庫。 |
| **RAG** | Retrieval-Augmented Generation（檢索增強生成），文中與結構化記憶基底對照的平面切片檢索模式。 |
| **RRF** | Reciprocal Rank Fusion（倒數排名融合），以 $\sum 1 / (k + \text{rank})$（此處 `k = 60`）合併多路檢索排名。 |
| **SDK** | Software Development Kit（軟體開發套件），包含 `hindsight-client` 與 `@vectorize-io/hindsight-client`。 |
| **sigmoid** | 邏輯函數 $\sigma(x) = 1/(1+e^{-x})$，將 Cross-Encoder 原始 logit 映射至 `(0, 1)`。 |
| **SOTA** | State of the Art（業界領先／最先進水準），指在特定基準測試取得目前最佳成績。 |
| **SQL** | Structured Query Language（結構化查詢語言），用於查詢 PostgreSQL 資料表、JSONB 與遞迴 CTE。 |
| **tanh** | 雙曲正切函數，輸出界於 `(-1, 1)` 的平滑曲線，用於 `entity_score` 飽和壓縮。 |
| **TEI** | Text Embeddings Inference，Hugging Face 推論服務，支援批次大小 `128` 的 Cross-Encoder 重排。 |
| **TEMPR** | Temporal Entity Memory Priming Retrieval，Hindsight 的四策略並行檢索架構。 |
| **TF-IDF** | 詞頻－逆文件頻率，傳統詞法加權基線。 |
| **UI** | User Interface（使用者介面），Hindsight 控制面板預設於連接埠 `9999` 提供。 |
| **URL** | Uniform Resource Locator（統一資源定位符），指向 API 端點（如 `base_url`）或參考資源的網址。 |
| **UTC** | Coordinated Universal Time（協調世界時），用於跨時區無歧義時間標記（如 `02:00 UTC`）。 |
| **VLM** | Vision-Language Model（視覺語言模型），透過 `HINDSIGHT_API_VLM_MODEL` 處理 `text` + base64 `image`。 |

---

## 核心重點總結

1. **把重工前移到寫入階段：** 將不可變的 `world`/`experience` 事實，與附帶 `proof_count` 及原文引述的 **Observations**、背景更新的 **Mental Models & Pages** 明確分層，讓代理只需一次資料庫讀取就能取得一致信念。
2. **先善用 PostgreSQL + `pgvector`，再考慮特化基礎架構：** Hindsight 證明了 ACID 交易、HNSW（`ef_search` 最高 `1000`）、可插拔 BM25（支援中日韓斷詞的 `pg_search`）、JSONB 與遞迴 CTE 已足以支撐生產環境；達到億級規模時則可無縫銜接 **Memlake**。
3. **導入 Decision Models 前先實測自有 `reflect` 流量：** `hs-decide-1-flash`（`$0.02/1M`、中位數 `167 ms`）可減少 **~40%** 整合呼叫與 **~70%** 知識頁面 Token，並讓 `gemini-3.8-flash` 總成本下降 **2.4 倍**；但在全面啟用前，務必評估其在特定模型上的 **`~3 pp` `reflect` 品質微降**。

<p class="mfig-source-note"><span class="mfig-source-label">REFERENCES &amp; VERIFIED LINKS</span> <a href="https://arxiv.org/abs/2512.12818" target="_blank" rel="noopener noreferrer">Hindsight is 20/20: Building Agent Memory that Retains, Recalls, and Reflects</a> (<a href="https://arxiv.org/pdf/2512.12818" target="_blank" rel="noopener noreferrer">PDF</a>) · <a href="https://github.com/hindsightai/hindsight" target="_blank" rel="noopener noreferrer">hindsightai/hindsight (GitHub)</a> · <a href="https://github.com/hindsightai/hindsight/releases/tag/v1.3.3" target="_blank" rel="noopener noreferrer">Release v1.3.3</a> · <a href="https://github.com/hindsightai/hindsight/releases/tag/v1.0.0" target="_blank" rel="noopener noreferrer">Release v1.0.0</a> · <a href="https://hindsight.ai/" target="_blank" rel="noopener noreferrer">Hindsight AI</a> · <a href="https://hindsight.ai/oss/" target="_blank" rel="noopener noreferrer">Hindsight OSS Docs</a> · <a href="https://hindsight.ai/oss/developer/retain" target="_blank" rel="noopener noreferrer">Retain Docs</a> · <a href="https://hindsight.ai/oss/developer/retrieval" target="_blank" rel="noopener noreferrer">Recall / Retrieval Docs</a> · <a href="https://hindsight.ai/oss/developer/reflect" target="_blank" rel="noopener noreferrer">Reflect Docs</a> · <a href="https://hindsight.ai/oss/developer/observations" target="_blank" rel="noopener noreferrer">Observations Docs</a> · <a href="https://hindsight.ai/oss/developer/mental-models" target="_blank" rel="noopener noreferrer">Mental Models Docs</a> · <a href="https://hindsight.ai/oss/developer/pages" target="_blank" rel="noopener noreferrer">Knowledge Pages Docs</a> · <a href="https://hindsight.ai/oss/developer/decision-models" target="_blank" rel="noopener noreferrer">Decision Models Docs</a> · <a href="https://hindsight.ai/oss/developer/storage" target="_blank" rel="noopener noreferrer">Storage Docs</a> · <a href="https://hindsight.ai/oss/developer/rag-vs-hindsight" target="_blank" rel="noopener noreferrer">RAG vs Hindsight</a> · <a href="https://hindsight.ai/oss/developer/mcp-server" target="_blank" rel="noopener noreferrer">MCP Server Docs</a> · <a href="https://hindsight.ai/oss/blog/2026/03/23/agent-memory-benchmark" target="_blank" rel="noopener noreferrer">AMB Blog Post</a> · <a href="https://hindsight.ai/oss/blog/2026/04/02/beam-sota" target="_blank" rel="noopener noreferrer">BEAM SOTA Blog Post</a> · <a href="https://hindsight.ai/oss/blog/2026/11/03/hindsight-models" target="_blank" rel="noopener noreferrer">Hindsight Models Blog Post</a> · <a href="https://hindsight.ai/oss/blog/2026/12/14/happy-birthday-hindsight" target="_blank" rel="noopener noreferrer">Happy Birthday Hindsight</a> · <a href="https://hindsight.ai/blog/vectorize-is-now-hindsight-ai" target="_blank" rel="noopener noreferrer">Vectorize is now Hindsight AI</a> · <a href="https://benchmarks.hindsight.ai/" target="_blank" rel="noopener noreferrer">benchmarks.hindsight.ai</a> · <a href="https://github.com/hindsightai/agent-memory-benchmark" target="_blank" rel="noopener noreferrer">agent-memory-benchmark (GitHub)</a> · <a href="https://huggingface.co/hindsight-ai/hs-decide-1-flash" target="_blank" rel="noopener noreferrer">hs-decide-1-flash (HF)</a> · <a href="https://huggingface.co/hindsight-ai/hs-rerank-1" target="_blank" rel="noopener noreferrer">hs-rerank-1 (HF)</a> · <a href="https://huggingface.co/hindsight-ai/hs-embed-1" target="_blank" rel="noopener noreferrer">hs-embed-1 (HF)</a></p>
