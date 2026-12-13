---
title: "PostgreSQL + Apache AGE 完整入門與架構深度解析：從圖知識庫、三元組到單一資料庫混合 SQL 與 openCypher"
description: "給工程師最平易近人卻又直達底層的 PostgreSQL + Apache AGE 深度實戰指南：從圖知識庫與 RDF 三元組出發，拆解 PostgreSQL 擴充架構、Apache AGE v1.8.0 核心表結構與 graphid 編碼、混合 SQL + openCypher + pgvector GraphRAG 實作，並附上兩組互動式實驗室與商用授權重點說明。"
pubDate: 2026-11-30T05:08:59+01:00
category: "Data"
tags: ["PostgreSQL", "Apache AGE", "Graph Database", "Knowledge Graph", "openCypher", "Database"]
keywords: ["PostgreSQL", "Apache AGE", "openCypher", "pgvector", "GraphRAG", "知識圖譜", "混合查詢架構", "RAG", "資深後端架構", "資料工程師"]
featured: false
author: "Alex.Hsiao"
readTime: "14 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "Apache AGE 官方架構圖：查詢解析、查詢轉換、規劃器/最佳化器、執行器與 PostgreSQL 儲存層及交易/快取層"
---

# PostgreSQL + Apache AGE 完整入門與架構深度解析：從圖知識庫、三元組到單一資料庫混合 SQL 與 openCypher

現代軟體系統面對的資料，早已不只是平面的試算表。無論你要追查多層供應鏈斷鏈影響、偵測資金循環洗錢網絡、打造個人化推薦引擎，或是替 AI Agent 建構 **GraphRAG 知識圖譜檢索層**，最棘手的問題幾乎都圍繞著同一件事：**「實體與實體之間，隔著好幾層到底怎麼連在一起？」**

過去為了回答這類多跳關係查詢，工程團隊往往被迫走上一條沉重的雙庫拆分路線：核心交易資料留在 **PostgreSQL**，旁邊再另建一座**獨立圖資料庫**，接著花好幾個月維護脆弱的 CDC／ETL 同步管線，只求兩邊資料不要落差太遠。而 **Apache AGE**（*A Graph Extension*）直接消除了這道鴻溝——它讓 PostgreSQL 本身就成為一座**多模型資料庫（Multi-Model Database）**，把關聯式資料表、`JSONB` 文件、`pgvector` 向量索引與 **openCypher 屬性圖**通通收進**同一套 ACID 交易引擎**裡。

<div class="age-tldr">
  <span class="age-tldr-kicker">30 秒重點總覽 // POSTGRESQL + APACHE AGE（v1.8.0 · 2026 年底最新現況）</span>
  <h3 class="age-tldr-title">為什麼越來越多團隊選擇 PostgreSQL + Apache AGE？</h3>
  <p>於 2022 年 5 月正式畢業成為 <strong>Apache 頂級專案（TLP）</strong>、目前已演進至 <strong>Apache AGE v1.8.0</strong>（官方支援 <strong>PostgreSQL 11–18</strong>，並已啟動 PostgreSQL 19 分支支援），Apache AGE 將 <strong>openCypher</strong> 解析器、查詢規劃器與 <code>agtype</code> 儲存層原生嵌入 PostgreSQL 核心。每座圖譜在底層都是標準的繼承式 PostgreSQL 資料表（<code>_ag_label_vertex</code> 與 <code>_ag_label_edge</code>），因此能在單一交易內執行 <strong>SQL + openCypher 混合查詢</strong>、完整繼承原生 ACID／MVCC／WAL／備份與 RLS，並以極度友善的 <strong>PostgreSQL License + Apache License 2.0</strong> 雙寬鬆授權安心商用。</p>
</div>

<p class="mfig-source-note"><span class="mfig-source-label">官方原文來源</span> <a href="https://age.apache.org/">Apache AGE 官方網站</a> · <a href="https://age.apache.org/age-manual/master/">Apache AGE 官方手冊</a> · <a href="https://github.com/apache/age">Apache AGE GitHub 原始碼</a> · <a href="https://github.com/apache/age/releases">官方發行版本（v1.8.0）</a> · <a href="https://github.com/apache/age-viewer">Apache AGE Viewer 視覺化工具</a> · <a href="https://www.postgresql.org/">PostgreSQL 官方網站</a> · <a href="https://opencypher.org/">openCypher 查詢語言規格</a> · <a href="https://www.apache.org/licenses/LICENSE-2.0">Apache License 2.0 條款</a> · <a href="https://www.postgresql.org/about/licence/">PostgreSQL License 條款</a></p>

---

## 1. 圖知識庫與三元組（Graph Knowledge Bases & Triples）：用「關係」重新認識資料

在動手寫任何一行 SQL 或 Cypher 之前，我們先從第一原理建立直覺：**到底什麼是圖知識庫（Graph Knowledge Base）？**

在傳統關聯式資料庫中，我們習慣用**資料表、資料列與外鍵**來拆解世界；而在**圖（Graph）**的世界裡，資料結構幾乎與工程師畫在白板上的概念草圖一模一樣：

- **節點／頂點（Node / Vertex）：** 代表領域裡的「名詞」實體——例如供應商 `Vendor`、零組件 `Part`、終端產品 `Product`、人物 `Person` 或文件 `Document`。
- **邊／關係（Edge / Relationship）：** 代表連結兩個節點的有向「動詞」——例如 `SUPPLIES`（供應）、`USED_IN`（用於）、`WORKS_AT`（任職於）或 `TRANSFERS`（轉帳）。
- **知識圖譜（Knowledge Graph）：** 把大量實體與具語意型別的關係織成一張結構化網路，讓人類分析師與 AI 模型（例如 LLM）都能沿著脈絡跨越多層推論上下文。

### RDF 三元組 `(主詞, 謂詞, 受詞)` vs. 標籤屬性圖（LPG）

只要接觸過知識圖譜，你一定會遇到兩大基礎資料模型：**RDF 三元組**與**標籤屬性圖（Labeled Property Graph，簡稱 LPG）**。兩者概念緊密相連，但解決的工程痛點略有不同：

1. **RDF 三元組 `(Subject, Predicate, Object)`：** 源自 W3C 語意網標準，將每一條知識拆成最原子的三段陳述：
   - `(NovaChip, SUPPLIES, SoC-9)`
   - `(SoC-9, USED_IN, EdgeBox)`
   - `(NovaChip, BASED_IN, Taipei)`
   每個主詞、謂詞與受詞都以全球唯一 URI 識別，並以 **SPARQL** 查詢。RDF 非常適合跨組織開放資料串接與嚴謹本體論推理；但若想**直接在關係上掛載屬性**（例如：「NovaChip 供應 SoC-9，交期 5 天、單價 \$42」），純 RDF 就得額外引入具體化（Reification）節點或 RDF-star 語法，建模較繁瑣。
2. **標籤屬性圖（LPG）—— Apache AGE 所採用的模型：** LPG 保留了 `(節點) -[邊]-> (節點)` 的清晰三元組直覺，同時加上兩項開發者最愛的實用升級：
   - **標籤（Labels）** 幫節點與邊分類（如 `:Vendor`、`:Part`、`:SUPPLIES`）。
   - **鍵值屬性（Key-Value Properties）** 直接內建在*每一個節點與每一條邊*身上：
     `(v:Vendor {name: 'NovaChip'}) -[:SUPPLIES {lead_days: 5, unit_usd: 42}]-> (p:Part {code: 'SoC-9'})`。

| 比較面向 | RDF 三元組儲存庫（Triple Store） | 標籤屬性圖（LPG · Apache AGE） | 傳統關聯式資料表（純 SQL） |
| :--- | :--- | :--- | :--- |
| **核心基本單位** | 原子 `(S, P, O)` 三元組 | 帶標籤與 JSON 屬性的節點與有向邊 | 透過外鍵關聯的正規化資料列 |
| **在關係上掛載屬性** | 間接（需 Reification／RDF-star） | **原生支援**，每條邊自帶鍵值屬性字典 | 必須額外設計關聯中繼表（Junction Table） |
| **標準查詢語言** | SPARQL | **openCypher**（在 AGE 中可與 ANSI SQL 混寫） | ANSI SQL（多跳需改寫 Recursive CTE） |
| **多跳路徑遍歷** | 擅長語意推理與開放資料連結 | **簡潔直覺**（如 `()-[*1..4]->()`） | 多表 `JOIN` 層層堆疊、可讀性驟降 |
| **最適合情境** | 開放資料串接、領域本體論 | 詐騙迴圈、供應鏈追蹤、推薦系統、GraphRAG | 結構化帳務、交易明細、固定維度報表 |

<figure class="mfig-fig">
  <figcaption>
    <div class="mfig-tag">FIG 01 // 知識圖譜資料模型對照</div>
    <div class="mfig-fig-title">RDF 三元組、標籤屬性圖（LPG）與傳統關聯式多表 JOIN 的本質差異</div>
    <p class="mfig-fig-sub">RDF 奠定了（主詞、謂詞、受詞）的語意基礎；Apache AGE 採用的標籤屬性圖讓節點與邊直接攜帶屬性，免去傳統關聯表在多跳查詢時的 JOIN 爆炸。</p>
  </figcaption>
  <div class="mfig-scroll">
    <svg class="mfig-svg" viewBox="0 0 760 368" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="知識圖譜資料模型對照 — RDF 三元組 vs. 標籤屬性圖（LPG）vs. 關聯式多表 JOIN">
      <rect x="1" y="1" width="758" height="366" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.7"/>
      <text x="24" y="28" font-size="9.5" font-weight="700" letter-spacing="0.04em" fill="#65645E" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">知識圖譜資料模型對照 — RDF 三元組 vs. 標籤屬性圖（LPG）vs. 關聯式多表 JOIN</text>
      <rect x="24" y="44" width="228" height="278" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="36" y="65" font-size="9" font-weight="700" fill="#65645E" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">01 · RDF 三元組（S, P, O）</text>
      <text x="36" y="86" font-size="13" font-weight="700" fill="#1C1C1A" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">語意網標準表示法</text>
      <text x="36" y="103" font-size="9.5" fill="#4A4944" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">主詞 → 謂詞 → 受詞的原子事實</text>
      <line x1="36" y1="115" x2="240" y2="115" stroke="#DEDDD6" stroke-width="0.7"/>
      <rect x="36" y="138" width="54" height="28" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="63" y="156" text-anchor="middle" font-size="10" font-weight="700" fill="#1C1C1A" font-family="DejaVu Sans Mono, monospace">Alice</text>
      <line x1="90" y1="152" x2="178" y2="152" stroke="#1C1C1A" stroke-width="1.1"/>
      <polygon points="178,148 185,152 178,156" fill="#1C1C1A"/>
      <text x="137" y="143" text-anchor="middle" font-size="8.8" font-weight="700" fill="#4A4944" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">任職於</text>
      <rect x="186" y="138" width="54" height="28" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="213" y="156" text-anchor="middle" font-size="10" font-weight="700" fill="#1C1C1A" font-family="DejaVu Sans Mono, monospace">Acme</text>
      <text x="63" y="180" text-anchor="middle" font-size="8" font-weight="600" fill="#65645E" font-family="DejaVu Sans Mono, monospace">Subject</text>
      <text x="137" y="180" text-anchor="middle" font-size="8" font-weight="600" fill="#65645E" font-family="DejaVu Sans Mono, monospace">Predicate</text>
      <text x="213" y="180" text-anchor="middle" font-size="8" font-weight="600" fill="#65645E" font-family="DejaVu Sans Mono, monospace">Object</text>
      <line x1="36" y1="194" x2="240" y2="194" stroke="#DEDDD6" stroke-width="0.7"/>
      <text x="36" y="216" font-size="9.5" fill="#1C1C1A" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">• 每筆知識都是（主、謂、受）三元組</text>
      <text x="36" y="238" font-size="9.5" fill="#1C1C1A" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">• 以全球唯一 URI 串接、SPARQL 查詢</text>
      <text x="36" y="260" font-size="9.5" fill="#4A4944" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">• 幫關係加屬性需額外具體化（Reification）</text>
      <line x1="36" y1="286" x2="240" y2="286" stroke="#DEDDD6" stroke-width="0.7" stroke-dasharray="3 2"/>
      <text x="36" y="306" font-size="9" font-weight="700" fill="#4A4944" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">適合開放資料交換與本體論推理</text>
      <rect x="266" y="44" width="228" height="278" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.3"/>
      <text x="278" y="65" font-size="9" font-weight="700" fill="#4A4944" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">02 · 標籤屬性圖（LPG）</text>
      <text x="278" y="86" font-size="13" font-weight="700" fill="#1C1C1A" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">Apache AGE 採用模型</text>
      <text x="278" y="103" font-size="9.5" fill="#4A4944" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">節點與邊皆可直掛鍵值屬性</text>
      <line x1="278" y1="115" x2="482" y2="115" stroke="#B0AFA9" stroke-width="0.7"/>
      <rect x="278" y="132" width="58" height="38" rx="4" fill="#1C1C1A"/>
      <text x="307" y="148" text-anchor="middle" font-size="8.5" font-weight="700" fill="#F0EFEB" font-family="DejaVu Sans Mono, monospace">:Person</text>
      <text x="307" y="162" text-anchor="middle" font-size="8" fill="#C9C7BD" font-family="DejaVu Sans Mono, monospace">name:A</text>
      <line x1="336" y1="151" x2="416" y2="151" stroke="#1C1C1A" stroke-width="1.3"/>
      <polygon points="416,147 423,151 416,155" fill="#1C1C1A"/>
      <text x="380" y="141" text-anchor="middle" font-size="8.2" font-weight="700" fill="#1C1C1A" font-family="DejaVu Sans Mono, monospace">[:WORKS_AT]</text>
      <text x="380" y="168" text-anchor="middle" font-size="7.8" fill="#4A4944" font-family="DejaVu Sans Mono, monospace">{since: 2024}</text>
      <rect x="424" y="132" width="58" height="38" rx="4" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1.1"/>
      <text x="453" y="148" text-anchor="middle" font-size="8.5" font-weight="700" fill="#1C1C1A" font-family="DejaVu Sans Mono, monospace">:Org</text>
      <text x="453" y="162" text-anchor="middle" font-size="8" fill="#4A4944" font-family="DejaVu Sans Mono, monospace">tier:1</text>
      <line x1="278" y1="194" x2="482" y2="194" stroke="#B0AFA9" stroke-width="0.7"/>
      <text x="278" y="216" font-size="9.5" fill="#1C1C1A" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">• 節點與邊直接內建豐富屬性欄位</text>
      <text x="278" y="238" font-size="9.5" fill="#1C1C1A" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">• 底層以 PostgreSQL agtype 儲存</text>
      <text x="278" y="260" font-size="9.5" fill="#1C1C1A" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">• 用 openCypher 優雅描述多跳路徑</text>
      <line x1="278" y1="286" x2="482" y2="286" stroke="#B0AFA9" stroke-width="0.7" stroke-dasharray="3 2"/>
      <text x="278" y="306" font-size="9" font-weight="700" fill="#1C1C1A" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">Apache AGE 原生支援模型</text>
      <rect x="508" y="44" width="228" height="278" fill="#1C1C1A"/>
      <text x="520" y="65" font-size="9" font-weight="700" fill="#8F8E88" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">03 · 傳統關聯式資料表</text>
      <text x="520" y="86" font-size="13" font-weight="700" fill="#F0EFEB" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">多跳查詢的 JOIN 爆炸</text>
      <text x="520" y="103" font-size="9.5" fill="#C9C7BD" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">每多查一跳，自連接與 CTE 驟增</text>
      <line x1="520" y1="115" x2="724" y2="115" stroke="#4A4944" stroke-width="0.7"/>
      <text x="520" y="135" font-size="8.5" fill="#C9C7BD" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">1 跳</text>
      <rect x="560" y="126" width="32" height="10" fill="#8F8E88"/>
      <text x="598" y="135" font-size="8.2" font-weight="700" fill="#C9C7BD" font-family="DejaVu Sans Mono, monospace">2 JOIN</text>
      <text x="520" y="151" font-size="8.5" fill="#C9C7BD" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">2 跳</text>
      <rect x="560" y="142" width="60" height="10" fill="#B3B0A4"/>
      <text x="626" y="151" font-size="8.2" font-weight="700" fill="#DCDAD2" font-family="DejaVu Sans Mono, monospace">4 JOIN</text>
      <text x="520" y="167" font-size="8.5" fill="#F0EFEB" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">3 跳</text>
      <rect x="560" y="158" width="88" height="10" fill="#DCDAD2"/>
      <text x="654" y="167" font-size="8.2" font-weight="700" fill="#F0EFEB" font-family="DejaVu Sans Mono, monospace">6 JOIN</text>
      <text x="520" y="183" font-size="8.5" font-weight="700" fill="#F0EFEB" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">4 跳</text>
      <rect x="560" y="174" width="116" height="10" fill="#F0EFEB"/>
      <text x="682" y="183" font-size="8.2" font-weight="700" fill="#F0EFEB" font-family="DejaVu Sans Mono, monospace">8 JOIN</text>
      <line x1="520" y1="194" x2="724" y2="194" stroke="#4A4944" stroke-width="0.7"/>
      <text x="520" y="216" font-size="9.5" fill="#F0EFEB" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">• 深層關係被迫改寫 Recursive CTE</text>
      <text x="520" y="238" font-size="9.5" fill="#DCDAD2" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">• SQL 冗長且中間結果集急劇膨脹</text>
      <text x="520" y="260" font-size="9.5" font-weight="700" fill="#F0EFEB" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">• Cypher 一行搞定：()-[*1..4]-&gt;()</text>
      <line x1="520" y1="286" x2="724" y2="286" stroke="#4A4944" stroke-width="0.7" stroke-dasharray="3 2"/>
      <text x="520" y="306" font-size="9" font-weight="700" fill="#F0EFEB" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">AGE 保留 SQL 同時解鎖圖查詢</text>
      <line x1="24" y1="336" x2="736" y2="336" stroke="#DEDDD6" stroke-width="0.7"/>
      <text x="24" y="354" font-size="8.8" font-weight="600" letter-spacing="0.03em" fill="#65645E" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">FIG 01 · 三元組奠定知識圖譜語意基礎；標籤屬性圖（LPG）則是 Apache AGE 高效多跳遍歷的核心模型</text>
    </svg>
  </div>
  <div class="mfig-fig-src">單色編輯架構圖 · 知識圖譜資料模型對照（APACHE AGE &amp; POSTGRESQL）</div>
</figure>

### 為什麼多跳查詢在傳統關聯式資料表裡這麼痛苦？

直接動手點點看下方的 **互動實驗室 01**！依序切換 **1 跳直接關係**、**3 跳供應鏈斷鏈影響**、**變長資金洗錢迴圈**與 **SQL + openCypher + pgvector 混合式 GraphRAG**，親眼觀察圖譜高亮路徑、對應的三元組事實，以及傳統 SQL 與 Apache AGE 查詢語句的劇烈落差。

<section class="age-lab" data-age-model data-lang="zh-hant" aria-labelledby="age-lab1-title">
  <div class="age-lab-head">
    <div>
      <span class="age-lab-kicker">互動模擬實驗室 // 01 · 三元組、屬性圖與混合查詢探索器</span>
      <h3 class="age-lab-title" id="age-lab1-title">眼見為憑：關聯式多表 JOIN 複雜度 vs. Apache AGE openCypher</h3>
      <p class="age-lab-sub">點擊四種真實企業查詢情境，即時觀察活躍遍歷路徑、對應的 RDF 三元組，以及等價 SQL 與 PostgreSQL + Apache AGE 寫法對照。</p>
    </div>
    <span class="age-lab-badge">互動實驗 · HTML/CSS/JS</span>
  </div>
  <span class="age-section-label">選擇圖譜查詢情境</span>
  <div class="age-chip-row" role="group" aria-label="選擇圖譜查詢情境">
    <button type="button" class="age-chip" data-age-q="hop1" aria-pressed="true">01 · 1 跳直接供應</button>
    <button type="button" class="age-chip" data-age-q="hop2" aria-pressed="false">02 · 3 跳供應鏈影響</button>
    <button type="button" class="age-chip" data-age-q="hop3" aria-pressed="false">03 · 3..5 跳洗錢迴圈</button>
    <button type="button" class="age-chip" data-age-q="hybrid" aria-pressed="false">04 · 混合 SQL + Cypher + pgvector</button>
  </div>
  <div class="age-graph-stage">
    <div class="age-graph-stage-head">
      <span data-age-stage-title>—</span>
      <span>即時單色圖譜檢視</span>
    </div>
    <svg class="age-graph-svg" viewBox="0 0 640 215" xmlns="http://www.w3.org/2000/svg" data-age-svg role="img" aria-label="互動式迷你知識圖譜，高亮顯示目前查詢所遍歷的節點與路徑"></svg>
  </div>
  <div class="age-triples-box">
    <span class="age-section-label" style="margin-bottom:2px;">對應的原子 RDF 三元組（主詞, 謂詞, 受詞）</span>
    <div class="age-triples-list" data-age-triples></div>
  </div>
  <div class="age-metrics">
    <div class="age-metric age-metric--ink">
      <span class="age-metric-k">遍歷跳數</span>
      <span class="age-metric-v" data-age-m="hops">—</span>
    </div>
    <div class="age-metric">
      <span class="age-metric-k">純關聯式成本</span>
      <span class="age-metric-v" data-age-m="joins">—</span>
    </div>
    <div class="age-metric">
      <span class="age-metric-k">Apache AGE 寫法</span>
      <span class="age-metric-v" data-age-m="cypher">—</span>
    </div>
    <div class="age-metric">
      <span class="age-metric-k">額外叢集 / ETL</span>
      <span class="age-metric-v" data-age-m="sync">—</span>
    </div>
  </div>
  <div class="age-code-grid">
    <div class="age-code-box age-code-box--light">
      <div class="age-code-head"><span>等價傳統 SQL / 多資料庫架構</span><span>對照組</span></div>
      <pre class="age-code-pre" data-age-sql>—</pre>
    </div>
    <div class="age-code-box">
      <div class="age-code-head"><span>PostgreSQL + Apache AGE（openCypher）</span><span>單一 ACID 引擎</span></div>
      <pre class="age-code-pre" data-age-cypher>—</pre>
    </div>
  </div>
  <p class="age-note" data-age-note></p>
  <div class="age-lab-foot">
    <span>實驗室 01 · 三元組 + 標籤屬性圖 + 混合 SQL 即時對照器</span>
    <span>零外部同步管線 · 單一 POSTGRESQL 實例</span>
  </div>
</section>

---

## 2. PostgreSQL 簡介：為什麼它的「擴充套件架構」是一切的關鍵？

在深入 Apache AGE 底層之前，我們先用最精煉的方式理解：**為什麼偏偏是 PostgreSQL，能在自己體內長出一座完整的圖資料庫？**

三十多年來——一路演進到 **PostgreSQL 18**（2025 年 9 月）與最新發布的 **PostgreSQL 19**（2026 年 11 月）——PostgreSQL 靠著極致穩健的核心工程站穩開源關聯式資料庫龍頭：

- **完整的 ACID 交易與 MVCC 並發控制：** 多版本並發控制（MVCC）讓讀取永遠不卡住寫入、寫入也不卡住讀取；搭配預寫日誌（**WAL**），無論崩潰復原或時間點還原（PITR）都經過全球大規模生產環境反覆淬鍊。
- **結構化關聯表 + 半結構化 `JSONB`：** 既能用外鍵、視窗函式與 CTE 處理嚴謹帳務，也能用二進位索引的 `JSONB` 輕鬆承載彈性文件。
- **高度可插拔的索引存取方法：** 除了經典 **B-Tree**，原生內建 **GIN**（廣義倒排索引，適合 JSONB／陣列／全文檢索）、**GiST**、**SP-GiST** 與 **BRIN**，還能由擴充套件掛入如 `pgvector` 的 **HNSW** 向量索引。

但真正把 PostgreSQL 推向「多模型作業系統」境界的，是它**一等公民等級的擴充套件架構（Extension Architecture）**（詳見 [PostgreSQL Extending SQL 官方文件](https://www.postgresql.org/docs/current/extend.html)）。透過 `CREATE EXTENSION`，C 或 Rust 撰寫的擴充模組不是架在外面的一層代理，而是直接掛進資料庫核心管線：

1. **自訂資料型別與運算子：** 註冊原生二進位型別（例如 PostGIS 的 `geometry`、`pgvector` 的 `vector`，以及 Apache AGE 的 `graphid` 與 `agtype`）。
2. **自訂函式與系統目錄 Schema：** 對外暴露標準 SQL 函式並維護專屬中繼資料表。
3. **查詢規劃器與執行器掛鉤（Planner / Executor Hooks）：** 直接攔截解析樹、改寫執行計畫，把圖遍歷節點塞進 PostgreSQL 既有的成本最佳化器裡。

這讓團隊能在**同一座 PostgreSQL 資料庫**裡同時駕馭四種資料模型：

| 工作負載類型 | 原生 / 擴充套件層 | 留在同一座 PostgreSQL 的工程紅利 |
| :--- | :--- | :--- |
| **核心交易與主檔** | 原生關聯式資料表 + B-Tree | 嚴謹一致的帳務、庫存、訂單與權限系統 |
| **彈性文件與事件** | 原生 `JSONB` + GIN 索引 | 欄位動態演進的設定檔與事件酬載 |
| **語意向量檢索** | [`pgvector`](https://github.com/pgvector/pgvector)（`vector` + HNSW） | RAG 與高維度語意相似度排序 |
| **知識圖譜與多跳關聯** | [**Apache AGE**](https://age.apache.org/)（`openCypher` + `agtype`） | 供應鏈追溯、反詐騙迴圈、推薦與 GraphRAG |

不用再維護三套叢集、三套備份排程、三套權限體系，更不用煩惱跨庫資料最終一致性的 Race Condition。

---

## 3. Apache AGE（A Graph Extension）與 PostgreSQL + Apache AGE 深度解析

### 3.1 起源脈絡與 2026 年最新演進

**Apache AGE**（*A Graph Extension*）起源於資料庫公司 **Bitnine** 所開發的多模型 PostgreSQL 分支產品 **AgensGraph**。Bitnine 觀察到多數企業不願為了圖查詢而放棄標準上游 PostgreSQL、更不想維護一套獨立分支，於是將核心圖引擎重新設計為純粹的 PostgreSQL 擴充套件，並於 2020 年 4 月捐贈給 Apache 軟體基金會進入孵化器。

**2022 年 5 月**，Apache AGE 正式畢業成為 **Apache 頂級專案（TLP）**。截至 2026 年底，最新發行系列為 **Apache AGE `v1.8.0`**，官方支援涵蓋 **PostgreSQL 11、12、13、14、15、16、17 與 18**（且原始碼庫已同步開啟 `PG19` 分支與候選標籤以跟進 PostgreSQL 19）。2026 年兩大版本帶來非常紮實的企業級強化：

- **AGE `v1.7.0`（2026 年初）：** 正式支援 PostgreSQL **資料列層級安全（Row Level Security，RLS）** 與更嚴謹的圖表權限檢查、為既有標籤自動補齊 ID 欄位索引，並改以 PostgreSQL 原生 `COPY` 機制取代 `libcsv` 加速批次匯入。
- **AGE `v1.8.0`（2026 年中～下半年）：** 導入內部複合 `vertex` 與 `edge` 型別以減少重複的 `agtype` 序列／反序列化開銷、直接執行二進位 `graphid` 比對，並透過扁平鄰接陣列（flat adjacency arrays）與精簡雜湊表大幅加速變長路徑遍歷。

<figure class="fig">
  <img src="/images/apache-age/fig01-official-age-architecture.avif" alt="Apache AGE 官方架構圖：從上而下為 openCypher 查詢解析（Query Parsing）、查詢轉換為子查詢樹（Query Transform）、規劃與最佳化器（Planner/Optimizer）、執行器（Executor）與 PostgreSQL 儲存層，左側由 Transaction/Cache Layer 提供完整 ACID 交易保證" width="1200" height="675" loading="lazy" />
  <figcaption>Apache AGE 官方五層執行架構圖（壓縮後僅 41.1 KB AVIF）。從 openCypher 語法解析、轉換為子查詢樹，到規劃器、執行器與底層儲存，全程運作在 PostgreSQL 原生儲存與 ACID Transaction/Cache Layer 之上。來源：<a href="https://age.apache.org/">Apache AGE 官方網站</a>。</figcaption>
</figure>

### 3.2 底層儲存解密：圖譜如何無縫對應到 PostgreSQL？

Apache AGE 並沒有另起爐灶發明私有磁碟格式，而是巧妙把每一個圖概念對應成原生 PostgreSQL 物件：

1. **`ag_catalog` 系統目錄 Schema：** 安裝擴充套件後會建立 `ag_catalog`，核心包含兩張中繼資料表：
   - `ag_catalog.ag_graph` 記錄每座圖譜的名稱、內部 ID 與專屬 PostgreSQL Schema 命名空間。
   - `ag_catalog.ag_label` 記錄每個頂點（`kind = 'v'`）與邊（`kind = 'e'`）標籤所對應的實體 PostgreSQL 資料表 OID。
2. **專屬圖譜 Schema 與資料表繼承（`_ag_label_vertex` & `_ag_label_edge`）：** 執行 `SELECT create_graph('supply_kg');` 時，AGE 會真的建立一個名為 `supply_kg` 的 PostgreSQL Schema，並在裡面建好 `_ag_label_vertex` 與 `_ag_label_edge` 兩張父表。之後每新增一個標籤（例如 `Vendor`、`Part`、`SUPPLIES`），就會透過 **PostgreSQL 資料表繼承（Table Inheritance）** 產生一張子表（如 `supply_kg."Vendor"`）。指定標籤查詢直擊子表；不指定標籤的泛用查詢 `(n)` 則自動透過父表涵蓋所有子表。
3. **64 位元 `graphid` 位元壓縮設計：** 直接翻閱 Apache AGE 原始碼中的 `src/include/utils/graphid.h`，會看到一個非常精巧的系統設計——每個頂點與邊的主鍵 `graphid` 是 64 位元整數（`int64`）：
   - **高 16 位元（`label_id`，範圍 `1..65,535`）：** 直接編碼該紀錄隸屬於哪一張標籤子表。
   - **低 48 位元（`entry_id`，上限高達 `281,474,976,710,655` 筆）：** 由該標籤專屬的 PostgreSQL Sequence 遞增產生。
   當執行器沿著邊表的 `start_id` 與 `end_id` 往前跳時，只要把 64 位元 `graphid` 右移 48 位元（`id >> 48`），就能以 O(1) 時間立刻鎖定目標頂點所在的實體表，完全不用多查一次系統目錄！
4. **`agtype` 自訂二進位型別：** 作為 PostgreSQL `JSONB` 的嚴格超集合，`agtype` 能在單一欄位內封裝純量、陣列、任意鍵值屬性，甚至完整的 `vertex`、`edge` 與 `path` 物件；同時完整支援 **GIN** 索引，並可輕鬆轉型回原生 SQL 型別（`text`、`int`、`jsonb`）與其他資料表做 `JOIN`。

<figure class="mfig-fig">
  <figcaption>
    <div class="mfig-tag">FIG 02 // POSTGRESQL + APACHE AGE 底層核心架構</div>
    <div class="mfig-fig-title">單一混合查詢如何橫跨關聯表、AGE 圖譜表與 pgvector 向量表？</div>
    <p class="mfig-fig-sub">一筆同時包含 ANSI SQL 與 openCypher 的查詢會經由 ag_catalog 掛鉤轉成統一執行計畫，在同一個 MVCC 交易快照下存取關聯表、繼承式頂點／邊表與向量索引。</p>
  </figcaption>
  <div class="mfig-scroll">
    <svg class="mfig-svg" viewBox="0 0 760 434" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="POSTGRESQL + APACHE AGE 底層核心架構 — 單一引擎、零 ETL 同步、原生 ACID 交易">
      <rect x="1" y="1" width="758" height="432" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.7"/>
      <text x="24" y="27" font-size="9.5" font-weight="700" letter-spacing="0.04em" fill="#65645E" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">POSTGRESQL + APACHE AGE 底層核心架構 — 單一引擎、零 ETL 同步、原生 ACID 交易</text>
      <rect x="24" y="40" width="712" height="52" fill="#1C1C1A"/>
      <text x="38" y="59" font-size="9" font-weight="700" letter-spacing="0.06em" fill="#B3B0A4" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">第 1 層 · 應用程式混合查詢（ANSI SQL + OPENCYPHER）</text>
      <text x="38" y="80" font-size="9.5" font-weight="700" fill="#F0EFEB" font-family="DejaVu Sans Mono, monospace">SELECT u.tier, v FROM cypher('kg', &#36;&#36; MATCH (a)-[*1..3]-&gt;(b) RETURN b &#36;&#36;) AS (v agtype) JOIN users u ...</text>
      <line x1="380" y1="92" x2="380" y2="108" stroke="#1C1C1A" stroke-width="1.2"/>
      <polygon points="376,106 380,113 384,106" fill="#1C1C1A"/>
      <rect x="24" y="114" width="712" height="78" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="38" y="132" font-size="9" font-weight="700" letter-spacing="0.05em" fill="#4A4944" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">第 2 層 · POSTGRESQL 查詢管線 + APACHE AGE 擴充套件（ag_catalog 掛鉤）</text>
      <rect x="38" y="141" width="204" height="42" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.8"/>
      <text x="140" y="159" text-anchor="middle" font-size="10.5" font-weight="700" fill="#1C1C1A" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">PostgreSQL SQL 解析器</text>
      <text x="140" y="174" text-anchor="middle" font-size="8.8" fill="#4A4944" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">標準 ANSI SQL 與 CTE</text>
      <line x1="242" y1="162" x2="262" y2="162" stroke="#1C1C1A" stroke-width="1.0"/>
      <polygon points="260,158 267,162 260,166" fill="#1C1C1A"/>
      <rect x="268" y="141" width="224" height="42" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1.2"/>
      <text x="380" y="159" text-anchor="middle" font-size="10.5" font-weight="700" fill="#1C1C1A" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">AGE openCypher 解析與轉換</text>
      <text x="380" y="174" text-anchor="middle" font-size="8.8" fill="#4A4944" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">將 Cypher 轉為 PG 子查詢樹</text>
      <line x1="492" y1="162" x2="512" y2="162" stroke="#1C1C1A" stroke-width="1.0"/>
      <polygon points="510,158 517,162 510,166" fill="#1C1C1A"/>
      <rect x="518" y="141" width="204" height="42" fill="#1C1C1A"/>
      <text x="620" y="159" text-anchor="middle" font-size="10.5" font-weight="700" fill="#F0EFEB" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">統一規劃器與執行器</text>
      <text x="620" y="174" text-anchor="middle" font-size="8.8" fill="#C9C7BD" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">成本估算、混合 JOIN 與圖節點執行</text>
      <line x1="138" y1="192" x2="138" y2="208" stroke="#4A4944" stroke-width="1.0"/>
      <polygon points="134,206 138,213 142,206" fill="#4A4944"/>
      <line x1="380" y1="192" x2="380" y2="208" stroke="#1C1C1A" stroke-width="1.2"/>
      <polygon points="376,206 380,213 384,206" fill="#1C1C1A"/>
      <line x1="622" y1="192" x2="622" y2="208" stroke="#4A4944" stroke-width="1.0"/>
      <polygon points="618,206 622,213 626,206" fill="#4A4944"/>
      <rect x="24" y="214" width="228" height="114" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9"/>
      <text x="36" y="233" font-size="8.8" font-weight="700" fill="#65645E" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">傳統關聯式資料表</text>
      <text x="36" y="252" font-size="12" font-weight="700" fill="#1C1C1A" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">public Schema</text>
      <line x1="36" y1="262" x2="240" y2="262" stroke="#DEDDD6" stroke-width="0.7"/>
      <text x="36" y="280" font-size="9.2" fill="#1C1C1A" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">• orders、users、庫存主檔</text>
      <text x="36" y="298" font-size="9.2" fill="#4A4944" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">• 結構化欄位 + JSONB 文件</text>
      <text x="36" y="316" font-size="9.2" fill="#4A4944" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">• B-Tree / Hash / GIN 索引</text>
      <rect x="266" y="214" width="228" height="114" fill="#1C1C1A"/>
      <text x="278" y="233" font-size="8.8" font-weight="700" fill="#B3B0A4" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">APACHE AGE 圖譜 SCHEMA</text>
      <text x="278" y="252" font-size="12" font-weight="700" fill="#F0EFEB" font-family="DejaVu Sans Mono, monospace">ag_graph + ag_label</text>
      <line x1="278" y1="262" x2="482" y2="262" stroke="#4A4944" stroke-width="0.7"/>
      <text x="278" y="280" font-size="8.8" fill="#F0EFEB" font-family="DejaVu Sans Mono, monospace">• _ag_label_vertex (id, properties)</text>
      <text x="278" y="298" font-size="8.8" fill="#DCDAD2" font-family="DejaVu Sans Mono, monospace">• _ag_label_edge (start_id, end_id)</text>
      <text x="278" y="316" font-size="8.8" font-weight="700" fill="#F0EFEB" font-family="DejaVu Sans Mono, monospace">• 64-bit graphid + agtype (GIN)</text>
      <rect x="508" y="214" width="228" height="114" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9"/>
      <text x="520" y="233" font-size="8.8" font-weight="700" fill="#65645E" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">選配 PGVECTOR 向量表</text>
      <text x="520" y="252" font-size="12" font-weight="700" fill="#1C1C1A" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">語意向量索引（GraphRAG）</text>
      <line x1="520" y1="262" x2="724" y2="262" stroke="#DEDDD6" stroke-width="0.7"/>
      <text x="520" y="280" font-size="9.2" fill="#1C1C1A" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">• doc_chunks vector(1536)</text>
      <text x="520" y="298" font-size="9.2" fill="#4A4944" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">• HNSW / IVFFlat 近似最近鄰</text>
      <text x="520" y="316" font-size="9.2" fill="#4A4944" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">• 單一交易完成向量 + 圖譜檢索</text>
      <line x1="138" y1="328" x2="138" y2="344" stroke="#4A4944" stroke-width="1.0"/>
      <polygon points="134,342 138,349 142,342" fill="#4A4944"/>
      <line x1="380" y1="328" x2="380" y2="344" stroke="#1C1C1A" stroke-width="1.2"/>
      <polygon points="376,342 380,349 384,342" fill="#1C1C1A"/>
      <line x1="622" y1="328" x2="622" y2="344" stroke="#4A4944" stroke-width="1.0"/>
      <polygon points="618,342 622,349 626,342" fill="#4A4944"/>
      <rect x="24" y="350" width="712" height="44" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.0"/>
      <text x="380" y="368" text-anchor="middle" font-size="9" font-weight="700" letter-spacing="0.06em" fill="#1C1C1A" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">第 4 層 · 共用 POSTGRESQL 核心儲存與交易引擎</text>
      <text x="380" y="385" text-anchor="middle" font-size="9.5" font-weight="600" fill="#4A4944" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">原生 ACID 交易 · MVCC 並發控制 · WAL 預寫日誌 · 時間點還原（PITR）· 資料列安全 RLS（v1.7+）· 邏輯複寫</text>
      <line x1="24" y1="406" x2="736" y2="406" stroke="#DEDDD6" stroke-width="0.7"/>
      <text x="24" y="422" font-size="8.8" font-weight="600" letter-spacing="0.03em" fill="#65645E" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">FIG 02 · APACHE AGE 將圖譜標籤對應為繼承式 POSTGRESQL 資料表，免建獨立叢集、免維護跨庫同步</text>
    </svg>
  </div>
  <div class="mfig-fig-src">單色編輯架構圖 · 依據 APACHE AGE v1.8.0 原始碼與官方手冊繪製</div>
</figure>

想一次看清每個底層元件的實體資料表結構、索引 DDL 與商用授權條款？直接點擊下方 **互動實驗室 02**：

<section class="age-lab" data-age-internals data-lang="zh-hant" aria-labelledby="age-lab2-title">
  <div class="age-lab-head">
    <div>
      <span class="age-lab-kicker">互動模擬實驗室 // 02 · 底層儲存結構與商用授權檢視工作台</span>
      <h3 class="age-lab-title" id="age-lab2-title">拆解 PostgreSQL + Apache AGE 實體表、索引 DDL 與授權矩陣</h3>
      <p class="age-lab-sub">點擊下方五個核心切面，檢視對應的系統目錄表結構、實際 SQL/DDL 語法與商用授權重點。</p>
    </div>
    <span class="age-lab-badge">5 大檢視器 · PG + AGE</span>
  </div>
  <span class="age-section-label">選擇要深入檢視的架構層級</span>
  <div class="age-chip-row" role="group" aria-label="檢視 PostgreSQL 與 Apache AGE 底層元件">
    <button type="button" class="age-chip" data-age-tab="schema" aria-pressed="true">01 · Graph Schema 與 ag_catalog</button>
    <button type="button" class="age-chip" data-age-tab="vertex" aria-pressed="false">02 · 頂點表與 64-bit graphid</button>
    <button type="button" class="age-chip" data-age-tab="edge" aria-pressed="false">03 · 邊表與 start_id / end_id</button>
    <button type="button" class="age-chip" data-age-tab="agtype" aria-pressed="false">04 · agtype 與 GIN 索引</button>
    <button type="button" class="age-chip" data-age-tab="license" aria-pressed="false">05 · 商用授權快速核查</button>
  </div>
  <div class="age-verdict-bar">
    <span class="age-verdict-main" data-age-verdict>—</span>
    <span class="age-verdict-tag" data-age-badge>—</span>
  </div>
  <div class="age-inspect-grid">
    <div class="age-struct-card">
      <span class="age-section-label" data-age-struct-title>—</span>
      <table class="age-struct-table" data-age-table></table>
    </div>
    <div class="age-code-box">
      <div class="age-code-head"><span data-age-code-head>—</span><span>DDL / 實務驗證</span></div>
      <pre class="age-code-pre" data-age-code>—</pre>
    </div>
  </div>
  <p class="age-note" data-age-tip></p>
  <div class="age-lab-foot">
    <span>實驗室 02 · 對照 APACHE AGE v1.8.0（graphid.h 與 regress/sql/index.sql）驗證</span>
    <span>POSTGRESQL LICENSE + APACHE LICENSE 2.0</span>
  </div>
</section>

### 3.3 手把手實戰演練（Docker 啟動 → 混合 SQL + GraphRAG）

下面用最乾淨的六步驟，帶你從零跑通一座 PostgreSQL + Apache AGE 供應鏈知識圖譜。

#### 步驟 1 — 用官方 Docker 映像檔一鍵啟動

```bash
docker run -d \
  --name pg-age \
  -p 5432:5432 \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=agepass \
  -e POSTGRES_DB=kgdb \
  apache/age:latest

docker exec -it pg-age psql -U postgres -d kgdb
```

#### 步驟 2 — 啟用擴充套件、載入模組並建立圖譜

```sql
CREATE EXTENSION IF NOT EXISTS age;
LOAD 'age';
SET search_path = ag_catalog, "$user", public;

-- 建立名為 supply_kg 的圖譜（底層同步建立 supply_kg Schema 與父表）
SELECT create_graph('supply_kg');
```

> **生產環境建議：** 在 `postgresql.conf` 加入 `shared_preload_libraries = 'age'`，並執行 `ALTER DATABASE kgdb SET search_path = ag_catalog, "$user", public;`，應用程式每次連線就不用再手動執行 `LOAD 'age'`。

#### 步驟 3 — 用 openCypher 寫入節點與有向邊

```sql
SELECT * FROM cypher('supply_kg', $$
  CREATE (r:Region {name: 'Taipei'}),
         (v:Vendor {code: 'V-01', name: 'NovaChip'}),
         (p:Part {code: 'SoC-9', category: 'Compute'}),
         (prod:Product {sku: 'EdgeBox-Pro'}),
         (v)-[:BASED_IN]->(r),
         (v)-[:SUPPLIES {lead_days: 5, unit_usd: 42}]->(p),
         (p)-[:USED_IN {qty: 2}]->(prod)
  RETURN v, p, prod
$$) AS (v agtype, p agtype, prod agtype);
```

#### 步驟 4 — 多跳與變長路徑比對

```sql
-- 一次找出從「Taipei」出發、經過 1 到 3 跳會受影響的所有終端產品
SELECT * FROM cypher('supply_kg', $$
  MATCH (:Region {name: 'Taipei'})<-[:BASED_IN]-(v:Vendor)
        -[:SUPPLIES|USED_IN*1..3]->(target:Product)
  RETURN DISTINCT v.name AS vendor, target.sku AS affected_sku
$$) AS (vendor agtype, affected_sku agtype);
```

#### 步驟 5 — 混合 SQL + openCypher（再串接 `pgvector` 做 GraphRAG）

這正是 Apache AGE 最具殺傷力的場景：把圖譜多跳結果直接拿來和既有的關聯式資料表（甚至 `pgvector` 向量表）在同一筆 ACID 查詢裡 `JOIN`！

```sql
-- 原本就存在 public Schema 的關聯式合約表
CREATE TABLE public.vendor_sla (
  vendor_code text PRIMARY KEY,
  sla_tier    text NOT NULL,
  annual_cap  numeric NOT NULL
);
INSERT INTO public.vendor_sla VALUES ('V-01', 'Tier-1 Critical', 2500000);

-- 單一交易內完成 openCypher 圖遍歷 + ANSI SQL JOIN
WITH graph_hits AS (
  SELECT * FROM cypher('supply_kg', $$
    MATCH (v:Vendor)-[s:SUPPLIES]->(p:Part)-[:USED_IN]->(prod:Product)
    WHERE prod.sku = 'EdgeBox-Pro'
    RETURN v.code AS vcode, p.code AS pcode, s.lead_days AS lead_days
  $$) AS (vcode agtype, pcode agtype, lead_days agtype)
)
SELECT
  s.vendor_code,
  s.sla_tier,
  (g.pcode #>> '{}')           AS part_code,
  (g.lead_days #>> '{}')::int  AS lead_days
FROM graph_hits g
JOIN public.vendor_sla s
  ON s.vendor_code = (g.vcode #>> '{}');
```

想打造 **GraphRAG**？只要再把 `graph_hits` 與放有 `pgvector` `embedding vector(1536)` 欄位的 `public.doc_chunks` 做 `JOIN`，加上 `ORDER BY d.embedding <=> $1::vector LIMIT 5`，就能在單一 MVCC 快照裡同時取得「語意最相近的文件片段」與「精準驗證過的多跳實體關係」。

#### 步驟 6 — 生產環境索引與效能調校

因為底層都是標準 PostgreSQL 資料表，加上正確的 B-Tree 與 GIN 索引就能讓多跳查詢從全表掃描瞬間變為毫秒級索引掃描：

```sql
-- 1. 在邊表的 start_id 與 end_id 上建立 B-Tree 索引，加速正反向遍歷
CREATE INDEX idx_supplies_start ON supply_kg."SUPPLIES" USING btree (start_id);
CREATE INDEX idx_supplies_end   ON supply_kg."SUPPLIES" USING btree (end_id);

-- 2. 在頂點表 properties 上建立 GIN 索引，支援任意鍵值動態條件篩選
CREATE INDEX idx_vendor_props_gin ON supply_kg."Vendor" USING gin (properties);

-- 3. 針對高頻精準查詢鍵（例如 code）補一條 B-Tree 運算式索引
CREATE INDEX idx_vendor_code_btree
  ON supply_kg."Vendor" USING btree (
    ag_catalog.agtype_access_operator(VARIADIC ARRAY[properties, '"code"'::agtype])
  );
```

### 3.4 生態系工具與務實架構取捨

Apache AGE 在官方儲存庫 `apache/age/drivers/` 內維護了 **Python、Node.js、Go 與 Java（JDBC）** 驅動程式，社群亦提供 **Rust** 驅動；更棒的是，由於 `cypher()` 本身就是標準 SQL 函式，任何支援 PostgreSQL 的連線池與客戶端套件都能直接呼叫。在視覺化探索方面，官方子專案 [**Apache AGE Viewer**](https://github.com/apache/age-viewer) 與圖譜探索介面能直接執行 Cypher、檢視節點屬性並高亮呈現最短路徑。

<figure class="fig">
  <img src="/images/apache-age/fig02-official-age-explorer.avif" alt="Apache AGE 官方網站的圖譜探索器（Graph Explorer）介面截圖，展示輸入起點與終點節點後，系統以 Cypher 最短路徑演算法在龐大網路中高亮標出連結路徑" width="1200" height="571" loading="lazy" />
  <figcaption>Apache AGE 官方網站展示的圖譜路徑探索視覺化介面截圖（壓縮後僅 36.8 KB AVIF），呈現以 Cypher 進行互動式最短路徑（Shortest Path）追蹤的效果。來源：<a href="https://age.apache.org/">Apache AGE 官方網站</a>（亦見開源子專案 <a href="https://github.com/apache/age-viewer">Apache AGE Viewer</a>）。</figcaption>
</figure>

當然，成熟的技術選型必須誠實面對取捨。以下整理 **PostgreSQL + Apache AGE** 與**獨立圖資料庫（如 Neo4j）** 的關鍵對照：

| 評估維度 | PostgreSQL + Apache AGE | 獨立圖資料庫（例如 Neo4j） |
| :--- | :--- | :--- |
| **維運複雜度** | **極低** — 直接共用既有 PostgreSQL 叢集與備份體系 | 較高 — 需獨立維護叢集、JVM 調校、監控與跨庫同步 |
| **SQL + 圖譜 + 向量混合** | **原生一體** — 單一 ACID 交易同時串接 SQL 與 `pgvector` | 須透過外部 CDC／ETL 管線才能與關聯式主檔結合 |
| **超大規模 6 跳以上圖演算法** | 適合數十萬至數千萬等級節點／邊（搭配正確索引）；極端深度遍歷仍受資料表 JOIN 本質限制 | **更強** — 原生無索引鄰接（Index-Free Adjacency）與豐富 GDS 圖演算法庫 |
| **Cypher 覆蓋度** | 涵蓋核心 **openCypher** 語法（v1.8.0 持續擴充最佳化） | 最完整的 Cypher + APOC + 圖資料科學（GDS）生態 |
| **商用授權條款** | **Apache License 2.0 + PostgreSQL License**（全寬鬆） | 社群版採 GPLv3／AGPLv3；高階功能屬付費企業商業授權 |

**選型黃金準則：** 如果你的核心資料原本就在 PostgreSQL 裡，或需要把圖譜、關聯表與向量檢索融合成一體（例如 GraphRAG、供應鏈管理、權限拓樸、SaaS 知識庫），**PostgreSQL + Apache AGE 幾乎是最俐落、最低風險的首選**；但若你的核心業務是對數十億條邊即時執行 PageRank、社群偵測或 8 跳以上超深路徑微秒級計算，專用的原生圖資料庫依然有其無可取代的價值。

---

## 4. 商用授權簡短說明（Commercial Licensing）

對企業與新創團隊而言，**PostgreSQL + Apache AGE** 另一項非常加分的務實優勢，就是乾淨透明、對商用極度友善的開源授權組合：

| 元件 | 採用授權條款 | 商業使用與閉源整合 | 必要法遵義務 |
| :--- | :--- | :--- | :--- |
| **PostgreSQL** | [**PostgreSQL License**](https://www.postgresql.org/about/licence/)（類 BSD／MIT 寬鬆授權） | **完全允許** — 免費支援商用 SaaS、企業內部部署與閉源 OEM 內嵌 | 再散佈時保留 PostgreSQL 原版權聲明與免責條款 |
| **Apache AGE** | [**Apache License 2.0**](https://www.apache.org/licenses/LICENSE-2.0)（寬鬆授權＋明示專利授權） | **完全允許** — 可自由整合至專有商業產品，**無 AGPLv3 網路開源傳染條款** | 保留 `LICENSE` 與 `NOTICE` 檔（含 ASF 與 Bitnine 歸屬聲明）；若修改 AGE 本身程式碼須標明變更處，並尊重 ASF 商標規範（*Apache AGE™*） |

**一句話總結：** 相較於採 **AGPLv3**（雲端 SaaS 提供服務時可能觸發原始碼揭露義務）或把叢集／資安鎖進付費企業版的獨立圖資料庫，**PostgreSQL + Apache AGE 讓團隊無論做商業 SaaS、企業地端買斷軟體或 OEM 內嵌產品都非常安心**，無須支付按節點計算的授權費；只要遵循標準 `LICENSE`／`NOTICE` 聲明保留即可（若涉及複雜 OEM 再散佈或受監管產業合規，仍建議由貴公司法務做最終確認）。

---

## 結語

圖資料庫並不是高不可攀的黑魔法——它只是把我們本來就用「**三元組 `(主詞, 謂詞, 受詞)`**」思考的世界，以**標籤屬性圖**忠實落盤而已。借助 PostgreSQL 強大的擴充套件架構，**Apache AGE `v1.8.0`** 把 openCypher 多跳圖查詢直接帶進全球最受信任的開源關聯式資料庫中，讓你用單一引擎、單一 ACID 交易同時駕馭關聯表、圖知識庫與 `pgvector` 向量檢索，並以無後顧之憂的 **PostgreSQL + Apache 2.0** 授權大步投入商用。

<p class="mfig-source-note"><span class="mfig-source-label">已驗證原始連結彙整</span> <a href="https://age.apache.org/">Apache AGE 官方網站</a> · <a href="https://age.apache.org/age-manual/master/">Apache AGE 官方主手冊</a> · <a href="https://age.apache.org/age-manual/master/intro/setup.html">AGE 安裝與啟用指南</a> · <a href="https://age.apache.org/age-manual/master/intro/cypher.html">AGE Cypher 查詢指南</a> · <a href="https://github.com/apache/age">GitHub: apache/age</a> · <a href="https://github.com/apache/age/releases">GitHub: apache/age 發行紀錄（v1.8.0）</a> · <a href="https://github.com/apache/age-viewer">GitHub: apache/age-viewer</a> · <a href="https://www.postgresql.org/">PostgreSQL 官方網站</a> · <a href="https://www.postgresql.org/docs/current/extend.html">PostgreSQL 擴充套件官方文件</a> · <a href="https://www.postgresql.org/about/licence/">PostgreSQL License 條款</a> · <a href="https://www.apache.org/licenses/LICENSE-2.0">Apache License 2.0 條款</a> · <a href="https://opencypher.org/">openCypher 查詢語言規格</a> · <a href="https://github.com/pgvector/pgvector">GitHub: pgvector</a></p>

<script defer src="/js/apache-age-demo.js"></script>
