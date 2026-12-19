---
title: "Apache Ossie (incubating) 深度解析：打通 BI、資料平台與 AI 代理人的開放語意交換標準"
description: "深入剖析 Apache Ossie (incubating)（原 Open Semantic Interchange, OSI）：四層規範架構、0.3.0.dev0 核心規範、OSSIE_SQL_2026 嚴格語意、35 個樞紐輻射式轉換器、互通性評級機制與 ASF 孵化器治理模式。"
pubDate: 2026-12-19T10:15:00+01:00
category: "Data"
cardImage: "./cover.webp"
cardImageAlt: "Apache Ossie (incubating) 深度解析專題封面，呈現開放語意交換標準的樞紐輻射架構與四層規範"
tags: ["Apache Ossie", "Semantic Layer", "Semantic Model", "Open Semantic Interchange", "OSSIE_SQL_2026", "SQL", "YAML", "JSON", "Data Modeling", "Data Catalog", "Data Governance", "BI", "AI Agents", "Hub-and-Spoke", "Measures in SQL", "dbt", "Snowflake", "Databricks", "BigQuery", "Power BI", "Apache Incubator", "Open Source", "Ontology"]
author: "Alex.Hsiao"
featured: true
readTime: "閱讀約 15 分鐘"
---

# Apache Ossie (incubating) 深度解析：打通 BI、資料平台與 AI 代理人的開放語意交換標準

每個現代資料團隊最終都會撞上同一道牆：**語意漂移（semantic drift）**。財務部門在 **商業智慧（Business Intelligence, `BI`）** 儀表板裡用一種方式定義「淨營收」，行銷團隊在筆記本中寫出另一套略有不同的 **結構化查詢語言（Structured Query Language, `SQL`）** 關聯邏輯，而 **人工智慧（Artificial Intelligence, `AI`）** 代理人又對著底層資料表幻覺出第三種公式。**Apache Ossie (incubating)**——前身為 **Open Semantic Interchange（`OSI`）**——是 **Apache 軟體基金會（Apache Software Foundation, `ASF`）** 孵化器下的供應商中立開放規範，目標是將指標、維度、關聯與 AI 語境「定義一次」，再精準轉換到資料堆疊中的每個工具。

<p class="mfig-source-note"><strong>核心原文來源：</strong> <a href="https://ossie.apache.org/" target="_blank" rel="noopener noreferrer">Apache Ossie (incubating) Official Site</a> · <a href="https://github.com/apache/ossie" target="_blank" rel="noopener noreferrer">apache/ossie</a> · <a href="https://github.com/apache/ossie/blob/main/core-spec/spec.md" target="_blank" rel="noopener noreferrer">Core Spec (spec.md)</a> · <a href="https://github.com/apache/ossie-converters" target="_blank" rel="noopener noreferrer">apache/ossie-converters</a> · <a href="https://arxiv.org/abs/2406.00251" target="_blank" rel="noopener noreferrer">Measures in SQL (arXiv:2406.00251)</a></p>

<figure class="mfig-figure"><img src="/images/apache-ossie/ossie-homepage.avif" alt="Apache Ossie (incubating) 官方首頁，呈現供應商中立的開放語意層交換標準定位" width="1200" height="650" loading="lazy" /><figcaption class="mfig-caption">FIG 01 // Apache Ossie (incubating) 官方首頁，展示專案作為供應商中立語意模型交換標準的核心願景。來源：<a href="https://ossie.apache.org/" target="_blank" rel="noopener noreferrer">ossie.apache.org</a>。</figcaption></figure>

---

## 1. 為什麼需要 Apache Ossie：終結語意漂移與 $N \times (N - 1)$ 轉譯網

專案最初於 **2025 年 9 月** 由 Snowflake 攜手 dbt Labs、Salesforce 等創始夥伴以 **Open Semantic Interchange（`OSI`）** 之名發起，並於 **2026 年中** 進入 **ASF 孵化器**。為了避免與 **開放原始碼促進會（Open Source Initiative, `OSI`）** 縮寫撞名，社群正式將專案更名為 **Apache Ossie (incubating)**，並採用 **Apache License 2.0（`Apache-2.0`）** 授權。

缺乏共同交換格式時，若要串接 $N$ 個語意工具——資料倉儲、轉換層、BI 套件、治理目錄與 AI 助理——最多需要維護 $N \times (N - 1)$ 條脆弱的點對點轉譯器。每新增一項 **關鍵績效指標（Key Performance Indicator, `KPI`）**，就必須在各家平台重複實作一次，導致關聯邏輯、聚合粒度與空值處理悄悄分歧。Apache Ossie 改以 **樞紐輻射（hub-and-spoke）** 架構取代網狀耦合：每個平台只需維護與單一標準規範雙向或單向轉換的橋接器，並以 **JavaScript 物件表示法（JavaScript Object Notation, `JSON`）** 或 **YAML（YAML Ain't Markup Language）** 序列化。

| 儲存庫／里程碑 | 關鍵數據與日期 | 工程意義 |
| :--- | :--- | :--- |
| **`apache/ossie`** | 建立於 `2025-11-18` · **3,013 stars** · **417 forks** · Python | 包含核心規範、運算式語言、本體論草案、Pydantic v2（Python 資料驗證函式庫）**軟體開發套件（Software Development Kit, `SDK`）**、驗證器、合規測試與參考範例。 |
| **`apache/ossie-converters`** | 建立於 `2026-09-29` · **118 stars** · **96 forks** | 社群維護的轉換器樞紐，收錄 **35 個已註冊轉換器專案** 與自動化 `interop/` 相容性評級工具。 |
| **初始版本 `0.1.1`** | 發布於 `2025-12-11` | 進入 ASF 孵化器大規模重構前的首個基準規範。 |
| **開發版本 `0.3.0.dev0`** | 更名於 `2026-11-09`（**拉取請求，Pull Request, PR #691**） | 下一個預計發布版本為 `0.3.0-incubating`；導入扁平化文件結構、嚴格 `OSSIE_SQL_2026` SQL 運算式語意與獨立不可攜擴充欄位。 |

---

## 2. 四層規範架構

Apache Ossie 並未把實體儲存定義、查詢執行規則、BI 消費介面與企業本體論全部塞進同一張龐大的 Schema，而是將語意拆解成 **四個清晰層次**（詳見 `core-spec/spec_layers.md`，核心貢獻者包含 **Justin Talbot**、**Will Pugh** 與 **Chris Eubank**）。每層都有明確邊界，引擎可依需求分層採用而不破壞下游相容性。

<figure class="mfig-figure"><img src="/images/apache-ossie/ossie-layers-official.avif" alt="Apache Ossie 官方分層規範圖，說明核心模型定義、查詢介面與本體論之間的關係" width="671" height="260" loading="lazy" /><figcaption class="mfig-caption">FIG 02 // 來自 Apache Ossie 規範文件的官方分層架構圖，呈現查詢介面與本體論如何建立在核心模型定義之上。來源：<a href="https://github.com/apache/ossie/blob/main/core-spec/spec_layers.md" target="_blank" rel="noopener noreferrer">core-spec/spec_layers.md</a>。</figcaption></figure>

<figure class="mfig-figure"><img src="/images/apache-ossie/ossie-four-layers-arch.zh-hant.svg" alt="單色編輯風格架構圖，拆解 Apache Ossie 四層規範：模型定義、關聯查詢介面、寬表查詢介面與本體論" width="960" height="500" loading="lazy" /><figcaption class="mfig-caption">FIG 03 // Apache Ossie 四層規範架構細部拆解：從底層資料集定義（<code>OSSIE_SQL_2026</code>），往上延伸至關聯與寬表查詢介面，最終銜接與實體表結構脫鉤的本體論 IRI。</figcaption></figure>

| 層級 | 規範文件與狀態 | 核心職責 |
| :--- | :--- | :--- |
| **Layer 1：模型定義（Model Definition）** | `core-spec/spec.md` + `core-spec/expression_language.md`（現行 `0.3.0.dev0`） | 以嚴格的 **`OSSIE_SQL_2026`** 方言宣告資料集、欄位、運算式、關聯、指標、AI 語境與供應商擴充。 |
| **Layer 2：關聯查詢介面（Relational Query Interface）** | `core-spec/relational_semantics.md`（草案） | 以 `AGG()` 聚合運算子正式化跨表關聯的度量求值。理論基礎取自 Julian Hyde 與 John Fremlin 的 *Measures in SQL*（`arXiv:2406.00251`），徹底消除 **扇出膨脹（fan-out）**（一對多關聯造成資料列重複加總）與 **鴻溝陷阱（chasm trap）**（兩張獨立明細表透過共同主表關聯造成總數失真）。 |
| **Layer 3：寬表查詢介面（Wide Table Query Interface）** | `core-spec/wide_table_semantics.md`（草案） | 對 BI 拖拉工具與 AI 代理人提供簡化的「單一寬表」平面查詢介面，並在底層確定性地降階（lower）為 Layer 2 關聯語意。 |
| **Layer 4：本體論（Ontology）** | `ontology/ontology.md`（草案） | 將語意實體與商業概念映射到 **國際化資源識別碼（Internationalized Resource Identifiers, `IRIs`, RFC 3987）**，讓企業語意與實體資料表及欄位佈局徹底脫鉤。 |

> **為什麼 Layer 2 在實務上如此關鍵？** 當分析師或 AI 代理人在傳統 SQL JOIN 中同時查詢 `SUM(orders.amount)` 與 `COUNT(DISTINCT customers.id)` 時，擁有 10 筆訂單的客戶會讓客戶端欄位重複 10 次。透過將 Layer 2 錨定於 *Measures in SQL*（`arXiv:2406.00251`）與明確的 `AGG()` 語意，Apache Ossie 在編譯成 Snowflake、Databricks、DuckDB 或 BigQuery SQL **之前**，就已確保聚合運算在數學上完全正確。

---

## 3. 深入解析核心規範 `0.3.0.dev0`

核心規範（`core-spec/spec.md`）是所有轉換器共同讀寫的交換契約。在 `0.3.0.dev0` 中，每份文件皆為 **扁平化的 JSON 或 YAML**，且 **一份文件只代表一個語意模型**——過去冗餘的外層 `semantic_model:` 包裝已在 **PR #383** 中移除。

- **必填根欄位：** `version`、`name`、`datasets`
- **選填根欄位：** `description`、`ai_context`、`relationships`、`metrics`、`nonportable_extensions`

### 完整驗證 YAML 範例（`ecommerce_analytics`）

以下範例直接取自 `core-spec/spec.md`，展示資料集作用域指標、跨表模型作用域指標、獨立時間維度標記（`dimension.is_time`）、AI 語境同義詞，以及隔離供應商屬性的 `nonportable_extensions`：

```yaml
version: 0.3.0.dev0
name: ecommerce_analytics
description: E-commerce sales and customer analytics
ai_context:
  instructions: "Use this model for analyzing sales trends, customer behavior, and product performance"

datasets:
  - name: orders
    source: sales.public.orders
    primary_key: [order_id]
    description: Customer orders
    fields:
      - name: order_id
        expression:
          sql: order_id
        description: Order identifier

      - name: customer_id
        expression:
          sql: customer_id
        description: Customer identifier

      - name: order_date
        expression:
          sql: order_date
        datatype: Date
        dimension:
          is_time: true
        description: Order date

      - name: amount
        expression:
          sql: amount
        description: Order amount

    # Dataset-scoped: resolves entirely within the orders dataset
    metrics:
      - name: total_amount
        expression:
          sql: SUM(amount)
        description: Total order amount
        datatype: Decimal

  - name: customers
    source: sales.public.customers
    primary_key: [id]
    description: Customer information
    fields:
      - name: id
        expression:
          sql: id
        description: Customer identifier

      - name: email
        expression:
          sql: email
        description: Customer email

    # Dataset-scoped: resolves entirely within the customers dataset
    metrics:
      - name: customer_count
        expression:
          sql: COUNT(DISTINCT id)
        description: Total number of customers
        datatype: Integer
        ai_context:
          synonyms:
            - "total customers"
            - "customer base"

relationships:
  - name: orders_to_customers
    from: orders
    to: customers
    from_columns: [customer_id]
    to_columns: [id]

metrics:
  # Model-scoped: spans orders and customers via the relationship
  - name: revenue_per_customer
    expression:
      sql: SUM(orders.amount) / COUNT(DISTINCT customers.id)
    description: Average revenue per customer
    datatype: Decimal

nonportable_extensions:
  - vendor_name: SNOWFLAKE
    data:
      warehouse: ANALYTICS_WH
```

### 嚴格的 `OSSIE_SQL_2026` 語意規則

語意漂移最隱蔽的根源之一是方言差異：一模一樣的 SQL 文字在不同倉儲引擎上會算出不同結果。`core-spec/expression_language.md` 因此明確釘死 **`OSSIE_SQL_2026`** 行為：

| 運算式／語法 | `OSSIE_SQL_2026` 規則 | 避免的常見倉儲陷阱 |
| :--- | :--- | :--- |
| **`DATEDIFF`** | 計算日曆／時間單位的 **邊界跨越次數**（例如 `2026-12-31` 到 `2027-01-01` 計為 `1` 年）。 | 消除「實際經過時長」與「邊界跨越」之間的差異。 |
| **`ROUND`** | 採用 **遠離零的四捨五入（half away from zero）**（`2.5 → 3`、`-2.5 → -3`）。 | 避免與銀行家捨入（四捨六入五成雙）產生偏差。 |
| **`/`（除法）** | **真除法（true division）**：`5 / 2 = 2.5`。 | 杜絕舊式 SQL 方言常見的靜默整數截斷（`5 / 2 = 2`）。 |
| **`DAYOFWEEK`** | **ISO 8601**（國際日期時間標準）編號：`星期一 = 1` 至 `星期日 = 7`。 | 消除星期日被當作 `0` 或 `1` 的偏移錯誤。 |
| **`GREATEST` / `LEAST`** | 遵循 **SQL:2023 T054**：只要任一參數為 `NULL`，即回傳 `NULL`。 | 統一各引擎對多參數比較是否忽略 `NULL` 的歧義。 |
| **視窗函式 `ORDER BY`** | `NULL` 預設視為 **最大值**（`ASC` 排最後；`DESC` 排最前）。 | 標準化跨引擎排名與累計計算的排序行為。 |

### 型別系統、指標作用域、中繼資料與擴充欄位

- **10 種標準 `DataType`：** `String`、`Integer`、`Decimal`、`Float`、`Boolean`、`Date`、`Time`、`DateTime`、`DateTimeTz` 與 `Opaque`。關鍵設計在於 `dimension.is_time` 是 **獨立的角色旗標**，讓欄位「是否扮演時間維度」與底層實體儲存型別脫鉤。
- **資料集作用域 vs. 模型作用域指標：** 宣告於 `dataset` 內的指標僅在單表內以裸欄位名稱解析；宣告於模型根層級的指標則透過關聯跨越資料表，使用限定名稱（如 `orders.amount`）並可透過 `AGG(dataset.metric)` 組合既有指標。
- **`extended_metadata`（非語意使用者介面，User Interface, `UI` 提示）：** 不影響查詢計算結果的介面呈現提示，包含 `group_labels`、`hidden`、`desired_direction`（如越高越好或越低越好）、`default_aggregation` 與 `default_time_granularity`。
- **`nonportable_extensions`：** 在 **PR #522** 中由 `custom_extensions` 更名而來，讓「是否可攜」的預期一目了然。每筆紀錄包含 `vendor_name` 字串與結構化 JSON `data` 物件（例如 Snowflake 的 `warehouse: ANALYTICS_WH`），確保供應商專屬設定能完整往返而不污染可攜核心。
- **`ai_context`：** 支援純字串或結構化物件（`instructions`、`synonyms`、`examples`），讓 AI 助理與 text-to-SQL（自然語言轉 SQL）代理人共用一致的領域詞彙。

### 關鍵破壞性變更：`0.1.1` → `0.3.0.dev0`

| 面向 | `0.1.1`（2025 年 12 月） | `0.3.0.dev0`（2026 年 11 月） | 參考來源 |
| :--- | :--- | :--- | :--- |
| **文件根結構** | 包覆於頂層 `semantic_model:` 鍵底下。 | 扁平文件；每份 JSON/YAML 僅定義一個語意模型。 | PR #383 |
| **供應商擴充** | 欄位名稱為 `custom_extensions`。 | 更名為 `nonportable_extensions`（`vendor_name` + JSON `data`）。 | PR #522 |
| **版本號** | `0.1.1` 孵化前編號。 | 調整為 `0.3.0.dev0`，目標 `0.3.0-incubating`。 | PR #691 |
| **運算式方言** | 較寬鬆的 SQL 運算式指引。 | 明文規範 `OSSIE_SQL_2026`（除法、捨入、ISO 8601 `DAYOFWEEK`、`T054`）。 | `expression_language.md` |
| **時間維度角色** | 與資料型別假設耦合較緊。 | 拆分為獨立布林旗標 `dimension.is_time`。 | `spec.md` |

### 內建工程工具（`apache/ossie`）

主儲存庫不只有文字規範，還附帶四個實用的工程目錄：
- **`python/`** — 基於 **Pydantic v2** 的參考 SDK，供程式化解析、驗證與生成 Ossie 模型。
- **`validation/`** — 結構與語意驗證工具，可提前攔截斷裂關聯、無效 `DataType` 與作用域錯誤。
- **`compliance/`** — 合規測試資產，用於驗證 `OSSIE_SQL_2026` 與規範不變量。
- **`examples/`** — 端到端參考模型，包含 **Transaction Processing Performance Council Decision Support（`TPC-DS`）**、**Flights** 與 **SAP Business Partner（`SAP BP`）**。

---

## 4. Ossie 協定具體 SQL 欄位與表達式結構

對於要針對 `core-spec/spec.md` 與 `core-spec/ossie-schema.json`（`0.3.0.dev0`）實作轉換器、驗證器或程式碼生成器的工程師而言，以下完整整理扁平化 Ossie 文件中所有承載或引用 SQL 的具體欄位路徑。

### 承載與引用 SQL 的欄位路徑表

| 欄位路徑 | 型別與必填性 | SQL／Schema 規範契約 |
| :--- | :--- | :--- |
| **`datasets[].source`** | `string \| object`（必填） | 可為依賴消費端語意的字串（資料表名稱或查詢），或結構化物件 `{ kind: "table", identifier: string[] }`（名稱由外而內排序）。消費端必須拒絕不支援的 `kind`。 |
| **`datasets[].primary_key`** | `string[]`（選填） | **已宣告資料集欄位名稱**（非原始來源欄位）的唯一清單。未加引號名稱不區分大小寫，因此 `[email, EMAIL]` 屬無效定義。 |
| **`datasets[].unique_keys`** | `string[][]`（選填） | 由簡單或複合唯一鍵組成的陣列，每個元素皆引用已宣告欄位名稱。重複定義會觸發驗證警告。 |
| **`datasets[].fields[].name`** | `string`（必填） | 資料集內的唯一欄位識別碼，與 `datasets[].metrics[].name` 共用同一命名空間，禁止同名衝突。 |
| **`datasets[].fields[].expression.sql`** | `string`（條件必填*） | 主要且可攜的 **`OSSIE_SQL_2026`** 純量 SQL 表達式（禁止聚合與度量欄位）。識別碼解析至 `datasets[].source` 的欄位。 |
| **`datasets[].fields[].expression.nonportable_dialects`** | `{ dialect, expression }[]`（條件必填*） | 供轉換往返保留的不透明供應商方言變體。每個項目皆必須同時包含 `dialect`（非空字串）與 `expression`（非空字串）。*\*`sql` 與 `nonportable_dialects` 至少需擇一填寫。* |
| **`datasets[].fields[].datatype`** | `enum`（選填） | 10 種邏輯型別之一：`String`、`Integer`、`Decimal`、`Float`、`Boolean`、`Date`、`Time`、`DateTime`、`DateTimeTz`、`Opaque`。 |
| **`datasets[].fields[].dimension.is_time`** | `boolean`（選填） | 獨立於 `datatype` 的時間維度角色旗標。`Date`/`Time`/`DateTime`/`DateTimeTz` 預設為 `true`，其餘預設為 `false`；顯式設定永遠優先。 |
| **`datasets[].metrics[].expression.sql`** | `string`（條件必填*） | 資料集作用域的可攜 `OSSIE_SQL_2026` 聚合或衍生度量表達式，可選填同層的 `nonportable_dialects`。 |
| **`metrics[].expression.sql`** | `string`（條件必填*） | 模型根層級的可攜 `OSSIE_SQL_2026` 跨資料表指標表達式，可選填同層的 `nonportable_dialects`。 |
| **`relationships[].from` / `to` / `from_columns` / `to_columns` / `cardinality`** | `string` / `string[]` / `enum` | `from` 與 `to` 指定資料集名稱；`from_columns` 與 `to_columns` 引用 **已宣告欄位名稱**（順序與長度須一致）。`cardinality` 可為 `ManyToOne`（預設）、`OneToMany` 或 `OneToOne`。 |
| **`nonportable_extensions[]`** | `{ vendor_name, data }[]`（選填） | 可出現於根層級、資料集、關聯、欄位與指標層級。`vendor_name` 為非空字串；`data` 為可表示為 JSON 的物件（不得包含日期、時間戳記或非有限浮點數）。 |
| **`extended_metadata`** | `object`（選填） | 不得改變查詢結果的非語意 UI 提示：`group_labels`、`hidden`（欄位與指標共用）、`desired_direction`（僅指標）、`default_aggregation` 與 `default_time_granularity`（僅欄位）。 |

### 經官方 Schema 驗證的多方言 `expression` 與結構化 `source` 範例

以下 YAML 片段精確對應 `core-spec/ossie-schema.json` 中的 `TableSource` 與 `Expression` 定義，展示可攜 `sql` 與不透明 `nonportable_dialects`（`dialect` + `expression`）的並列寫法：

```yaml
datasets:
  - name: orders
    source:
      kind: table
      identifier: [sales, public, orders]
    primary_key: [order_id]
    fields:
      - name: order_id
        expression:
          sql: order_id
      - name: order_month
        expression:
          sql: DATE_TRUNC('month', order_date)
          nonportable_dialects:
            - dialect: SNOWFLAKE
              expression: DATE_TRUNC('month', order_date)
            - dialect: BIGQUERY
              expression: DATE_TRUNC(order_date, MONTH)
        datatype: Date
        dimension:
          is_time: true
      - name: email_normalized
        expression:
          sql: LOWER(email)
          nonportable_dialects:
            - dialect: SNOWFLAKE
              expression: LOWER(email)::VARCHAR
            - dialect: BIGQUERY
              expression: SAFE_CAST(LOWER(email) AS STRING)
    metrics:
      - name: total_revenue
        expression:
          sql: SUM(amount)
          nonportable_dialects:
            - dialect: BIGQUERY
              expression: SAFE_CAST(SUM(amount) AS NUMERIC)
        datatype: Decimal
```

在 JSON 格式中，搭配 `nonportable_dialects` 的指標表達式亦完全通過 `ossie-schema.json` 驗證：

```json
{
  "name": "revenue_per_customer",
  "expression": {
    "sql": "SUM(orders.sales) / COUNT(DISTINCT orders.customer_id)",
    "nonportable_dialects": [
      {
        "dialect": "BIGQUERY",
        "expression": "SAFE_DIVIDE(SUM(orders.sales), COUNT(DISTINCT orders.customer_id))"
      }
    ]
  },
  "datatype": "Decimal"
}
```

### 欄位作用域 SQL 解析規則

| 表達式位置 | 允許的未限定引用 | 允許的限定引用 | 度量求值（`AGG`） | 禁止寫法 |
| :--- | :--- | :--- | :--- | :--- |
| **`datasets[].fields[].expression.sql`** | 所屬資料集 `source` 的來源欄位（僅限非度量欄位）。 | 不允許引用其他欄位或資料集。 | 禁止——欄位本身絕非度量。 | 聚合函式、引用其他欄位或引用來源度量欄位。 |
| **`datasets[].metrics[].expression.sql`** | 同一資料集內已宣告的欄位（即使來源欄位同名仍優先指向欄位）。 | `source.column`（該資料集 `source` 的非度量欄位；`source` 不區分大小寫）。 | 僅當 `source` 為度量關聯時可使用 `AGG(source.measure)`（禁止 `FILTER`）。 | 其他資料集欄位、裸寫來源度量或 `SUM(source.measure)`。 |
| **根層級 `metrics[].expression.sql`** | **無**——所有欄位引用都必須限定名稱。 | `dataset.field`（模型內任意已宣告資料集的欄位）。 | 僅限 `AGG(dataset.metric)` 引用資料集作用域指標（禁止 `FILTER`）。 | 未限定欄位名稱、`source.column`、裸寫 `dataset.metric` 或對欄位／根指標呼叫 `AGG`。 |

### `OSSIE_SQL_2026` 語法與函式速查表

奠基於 **美國國家標準協會（American National Standards Institute, `ANSI`）SQL:2003 Core**（**國際標準化組織／國際電工委員會，`ISO/IEC` 9075-2:2003**）加上 **SQL:2003 功能 T612**（`FILTER (WHERE ...)`）與 **SQL:2023 功能 T054**（`GREATEST`/`LEAST`），`core-spec/expression_language.md` 同時提供 **ANTLR 4（Another Tool for Language Recognition）** 參考文法，並規範以下可攜子集：

| 類別 | 支援語法與函式（未標註者皆為 `REQUIRED`） | 關鍵可攜性規則與限制 |
| :--- | :--- | :--- |
| **識別碼與引號** | 上限 **128 字元**；雙引號 `"` 跳脫 | 未加引號識別碼不區分大小寫（正規化為大寫）；加雙引號的 `"id"` 採精確大小寫比對。函式名稱不區分大小寫。 |
| **運算子** | `+`、`-`、`*`、`/`（真除法）、`%`、`=`、`<>`、`!=`、`<`、`>`、`<=`、`>=`、`AND`、`OR`、`NOT`、`BETWEEN`、`IN` / `NOT IN`、`LIKE` / `ILIKE`、`IS NULL` / `IS NOT NULL`、`IS DISTINCT FROM` / `IS NOT DISTINCT FROM` | `IN` / `NOT IN` 僅支援常值清單（禁止子查詢）。遵循標準 SQL 運算子優先序。 |
| **核心聚合函式** | `SUM`、`COUNT`、`COUNT(*)`、`COUNT(DISTINCT expr)`、`AVG`、`MIN`、`MAX` | `SUM`/`COUNT` 支援 `DISTINCT`。除 `AGG` 外所有聚合皆必須支援 `FILTER (WHERE <predicate>)`（SQL:2003 T612）。 |
| **統計與百分位數** | `STDDEV` / `STDDEV_SAMP`、`STDDEV_POP`、`VARIANCE` / `VAR_SAMP`、`VAR_POP`、`MEDIAN`、`PERCENTILE_CONT(p) WITHIN GROUP (ORDER BY ...)`、`PERCENTILE_DISC(p) WITHIN GROUP (ORDER BY ...)` | *建議支援：* `APPROX_COUNT_DISTINCT(expr)`、`APPROX_PERCENTILE(expr, p)`。 |
| **保留度量函式** | `AGG(dataset.metric)`、`AGG(source.measure)` | `AGG` 不接受 `FILTER` 子句且禁止在指標外呼叫。`METRIC(...)` 為 Layer 2 **保留名稱**，禁止在 `OSSIE_SQL_2026` 表達式中呼叫。 |
| **日期／時間** | `CURRENT_DATE`、`CURRENT_TIMESTAMP`、`CURRENT_TIME`、`YEAR`、`QUARTER`、`MONTH`、`DAY`、`DAYOFYEAR`、`HOUR`、`MINUTE`、`SECOND`、`EXTRACT`、`DATE_PART`、`DATE_TRUNC(part, expr)`、`DATEADD(part, n, expr)`、`DATEDIFF(part, start, end)`、型別常值（`DATE`、`TIME`、`TIMESTAMP_NTZ`）、`TO_DATE(str)`、`TO_TIMESTAMP(str)` | `DATEDIFF` 計算邊界跨越且 `part` 不加引號；`DATE_TRUNC` 的 `'part'` 須加引號。`DAYOFWEEK` 採 ISO 8601（`1` = 星期一、`7` = 星期日）。*實驗性：* 雙參數 `TO_DATE`/`TO_TIMESTAMP` 與 `TO_CHAR`。 |
| **字串與正規表達式** | `CONCAT`、`\|\|`、`LENGTH`、`LOWER`、`UPPER`、`TRIM`、`LTRIM`、`RTRIM`、`LEFT`、`RIGHT`、`SUBSTRING`、`REPLACE`、`SPLIT_PART`、`POSITION`、`CHARINDEX`、`CONTAINS`、`STARTSWITH`、`ENDSWITH`、`LIKE`、`ILIKE`、`REGEXP_LIKE` | **正規表達式（Regular Expression, `RegEx`）** *建議支援：* `REGEXP_EXTRACT`、`REGEXP_REPLACE`、`REGEXP_COUNT`。`LIKE` 萬用字元為 `%` 與 `_`。 |
| **數學與比較** | `ABS`、`ROUND(x, d)`、`FLOOR`、`CEIL`/`CEILING`、`TRUNC`/`TRUNCATE`、`MOD`、`SIGN`、`POWER`、`SQRT`、`EXP`、`LN`、`LOG`、`LOG10`、`GREATEST`、`LEAST` | `ROUND` 採遠離零四捨五入。`GREATEST`/`LEAST` 遵循 SQL:2023 T054（任一參數為 `NULL` 即回傳 `NULL`）。*建議支援：* `SIN`、`COS`、`TAN`、`ASIN`、`ACOS`、`ATAN`、`ATAN2`、`RADIANS`、`DEGREES`、`PI`。 |
| **條件與 NULL 處理** | `CASE WHEN`、`IF`、`IFF`、`NULLIF`、`COALESCE`、`IFNULL`、`NVL`、`NVL2`、`ZEROIFNULL`、`NULLIFZERO`、`TRUE`/`FALSE` | 進行空值安全比較請使用 `IS [NOT] DISTINCT FROM`；一般 `=` 在任一運算元為 `NULL` 時回傳 `NULL`。 |
| **視窗函式** | `OVER ([PARTITION BY ...] [ORDER BY ... [ASC\|DESC] [NULLS {FIRST\|LAST}]] [frame])`、`ROW_NUMBER`、`RANK`、`DENSE_RANK`、`NTILE`、`PERCENT_RANK`、`CUME_DIST`、`LAG`、`LEAD`、`FIRST_VALUE`、`LAST_VALUE`、`NTH_VALUE` 及所有標準聚合 | 省略 `NULLS` 位置時預設 `NULL` 為最大值（`ASC` → `NULLS LAST`；`DESC` → `NULLS FIRST`）。支援 `ROWS` 與 `RANGE` 框架。 |
| **型別轉型** | `CAST(expr AS target_type)`（*建議支援：* `TRY_CAST`） | 支援目標型別：`VARCHAR`/`STRING`、`INTEGER`/`INT`/`BIGINT`、`DECIMAL`/`NUMERIC`、`FLOAT`/`DOUBLE`、`BOOLEAN`、`DATE`、`TIMESTAMP`、`TIMESTAMP_NTZ`、`TIME`。 |

**明確排除於 `OSSIE_SQL_2026` 表達式之外的語法：** `SELECT` / `FROM` / `JOIN`、`GROUP BY`、獨立 `WHERE` 子句（聚合條件篩選請改用 `FILTER (WHERE ...)`）、子查詢、**通用資料表運算式（Common Table Expressions, `CTEs`）**、集合運算子（`UNION` / `INTERSECT` / `EXCEPT`）、**資料定義語言（Data Definition Language, `DDL`）** 陳述式、**資料操作語言（Data Manipulation Language, `DML`）** 陳述式、指標外部呼叫 `AGG(...)`，以及任何呼叫 `METRIC(...)` 的寫法。

---

## 5. `apache/ossie-converters`：35 個專案組成的樞紐輻射生態系

規範再好，若真實平台無法無損交換模型，也只是一紙空談。伴隨儲存庫 **`apache/ossie-converters`** 正是整合樞紐，圍繞核心 Ossie Schema 組織了 **35 個已註冊的轉換器專案**。

<figure class="mfig-figure"><img src="/images/apache-ossie/ossie-hub-spoke-converters.zh-hant.svg" alt="樞紐輻射架構圖，中央為 Apache Ossie Core Spec，外圍環繞 35 個橫跨雲端倉儲、BI 平台、語意層、目錄與本體論標準的轉換器" width="960" height="480" loading="lazy" /><figcaption class="mfig-caption">FIG 04 // <code>apache/ossie-converters</code> 的樞紐輻射拓撲：35 個註冊專案在各家原生領域特定語言（Domain-Specific Language, DSL）與 Apache Ossie YAML/JSON 之間互轉，取代昂貴的 $N \times (N - 1)$ 兩兩橋接。</figcaption></figure>

<figure class="mfig-figure"><img src="/images/apache-ossie/ossie-converters-repo.avif" alt="apache/ossie-converters GitHub 儲存庫截圖，展示註冊轉換器專案與 interop 測試架構" width="1200" height="750" loading="lazy" /><figcaption class="mfig-caption">FIG 05 // <code>apache/ossie-converters</code> 儲存庫集中管理社群轉換器與自動化 <code>interop/</code> 評級套件。來源：<a href="https://github.com/apache/ossie-converters" target="_blank" rel="noopener noreferrer">github.com/apache/ossie-converters</a>。</figcaption></figure>

### 轉換器分類總覽

| 類別 | 代表性註冊平台與標準 |
| :--- | :--- |
| **雲端資料倉儲與湖倉** | Snowflake、Databricks、BigQuery、Polaris |
| **轉換與語意建模層** | dbt、Cube、Honeydew、RelationalAI、SLayer |
| **BI 與分析套件** | Microsoft Power BI + Fabric **資料分析運算式（Data Analysis Expressions, `DAX`）**、Tableau、ThoughtSpot、Salesforce、Omni、Sigma、GoodData、Holistics、Lightdash、Hex、Wisdom、Celonis、OrionBelt |
| **資料目錄、治理與 AI 平台** | Atlan、Ataccama、Palantir、NVIDIA Auto Ontology |
| **本體論與語意網標準** | **Web 本體語言（Web Ontology Language, `OWL`）**、**資源描述框架結構（Resource Description Framework Schema, `RDFS`）**、**形狀約束語言（Shapes Constraint Language, `SHACL`）**、**連結資料建模語言（Linked Data Modeling Language, `LinkML`）**、Solid |

### 實務能力邊界與限制

目前並非每個轉換器都能做到完全無損的雙向往返，官方儲存庫對此相當誠實透明：

- **雙向 vs. 僅匯出（Export-Only）：** 部分轉換器支援完整匯入與匯出，但例如 **BigQuery Looker 建模語言（Looker Modeling Language, `LookML`）** 與 **Hex** 目前僅支援單向匯出。
- **Snowflake 方言邊界：** Snowflake 的 **Cortex Analyst YAML** 與 **Apache Ossie YAML** 擁有不同的根結構與 AI 提示擺放位置，轉換器必須顯式對應兩者，而非視為同一格式。
- **Holistics 編譯器限制：** **Holistics 分析建模語言（Analytics Modeling Language, `AML`）** 轉換器在映射衍生運算式時，需留意 AML 編譯器的行為限制。
- **執行期工具鏈相依性：** 轉換 **Salesforce** 語意模型需要 **Java 21** 與 **Apache Maven**，並非純 Python 環境。
- **線上目錄相依性：** **Ataccama** 與 **Polaris** 等治理目錄整合依賴即時連線的目錄服務，在離線 **持續整合（Continuous Integration, `CI`）** 環境中會標記為跳過。

### 執行 `interop/` 合規與評級工具

為了量化真實的往返保真度，`apache/ossie-converters` 在 `interop/` 目錄（詳見 `interop/README.md`）提供以 **`uv`**（高效能 Python 套件與專案管理工具）管理的自動化 **命令列介面（Command-Line Interface, `CLI`）** 測試框架：

```bash
# 取得包含各轉換器實作的 Git 子模組（git submodule）
git submodule update --init

# 安裝 interop 工具鎖定的相依套件
uv sync

# 執行互通性測試與評級套件
uv run python -m interop
```

每次轉換測試會以 **評級階層（Grading Tiers：`A`、`B`、`C`）** 搭配五種明確狀態標籤回報，杜絕模糊不清的「支援」宣稱：

| 狀態標籤 | 含義 |
| :--- | :--- |
| **`OK`** | 模型成功轉換並完成往返，保持完整語意保真度。 |
| **`LOSSY`** | 轉換成功，但部分欄位、運算式或提示在過程中降級或遺失。 |
| **`EMPTY`** | 程式未崩潰但輸出為空，不含可用的語意定義。 |
| **`FAIL`** | 轉換拋出錯誤，或未通過 Ossie Schema 驗證。 |
| **`SKIP`** | 測試被跳過（例如缺少線上憑證、外部目錄服務或對應執行期環境）。 |

*（提醒：在 Windows 上編輯或檢查轉換測試檔案時，請統一使用不含 **位元組順序記號（Byte Order Mark, `BOM`）** 的 **UTF-8**（Unicode 8 位元編碼），以確保 Python 與 Java 工具鏈解析一致。）*

---

## 6. 治理模式、工作小組與生態系現況

身為 **ASF 孵化器** 專案，Apache Ossie 遵循「Apache 之道（The Apache Way）」：工作小組專注於 **公開技術討論**，正式決策則一律在公開的 `dev@` 郵件列表上完成。根據 `ossie.apache.org/community/`，除了每月社群會議外，目前共有四個活躍領域工作小組：

| 工作小組 | 討論焦點 | 會議頻率（`PST`，太平洋標準時間） |
| :--- | :--- | :--- |
| **Metrics and Querying Working Group** | 可攜模型表達、指標運算式與查詢語意 | 每隔週三 · 9:00am / 4:00pm PST |
| **Catalog Integration Working Group** | 串接 Apache Ossie 模型與資料目錄、治理平台 | 每月 24 日 · 9:30–10:30am PST |
| **Ontology Representation Working Group** | 將 Ossie 概念映射到正式本體論標準（IRI、OWL、RDFS、SHACL） | 每兩週週二 · 10:00–10:30am PST |
| **Financial Services Working Group** | 建立金融服務領域的概念互通性語意 | 每月第一個週三 · 9:00–10:00am PST |

<figure class="mfig-figure"><img src="/images/apache-ossie/ossie-ecosystem.avif" alt="ossie.apache.org 生態系頁面截圖，展示 87 個支持 Apache Ossie (incubating) 的合作夥伴標誌" width="1200" height="958" loading="lazy" /><figcaption class="mfig-caption">FIG 06 // 生態系展示牆列出 87 個合作夥伴標誌，橫跨雲端倉儲、BI 廠商、AI 實驗室、治理目錄與企業採用者。來源：<a href="https://ossie.apache.org/ecosystem/" target="_blank" rel="noopener noreferrer">ossie.apache.org/ecosystem</a>。</figcaption></figure>

生態系頁面（`ossie.apache.org/ecosystem/`）目前已列出 **87 個合作夥伴標誌**，涵蓋 **Snowflake**、**Salesforce**、**dbt Labs**、**Databricks**、**Microsoft**、**Oracle**、**ServiceNow**、**Nvidia**、**Mistral AI**、**JetBrains** 與 **BlackRock**——對於一個剛滿周年的規範來說，聯盟廣度相當罕見。

### 務實的工程評估

在把 Apache Ossie 導入正式環境管線前，請先記住三個務實提醒：

1. **仍在 `0.3.0-incubating` 之前的演進期：** 活躍的破壞性變更（`PR #383`、`PR #522`、`PR #691`）代表社群正快速收斂，但下游團隊應鎖定明確規範版本，切勿盲目追蹤 `main`。
2. **上層規範仍處於草案階段：** Layer 1（`spec.md` + `expression_language.md`）是目前最穩固的基礎；Layer 2（`relational_semantics.md`）、Layer 3（`wide_table_semantics.md`）與 Layer 4（`ontology.md`）仍在持續草案修訂中。
3. **尚未公布供應商執行效能基準：** Apache Ossie 專注於發布 **合規性與互通性評級**，而非各倉儲的查詢延遲或執行成本基準測試。它承諾的是 **正確且可攜的語意**——執行速度仍取決於目標引擎本身。

---

## 總結

Apache Ossie (incubating) 在不強迫企業「打掉重練」的前提下，直指資料工程最古老的協作痛點。透過 **扁平且嚴格的 Layer 1 核心規範（`OSSIE_SQL_2026`）**、**奠基於 *Measures in SQL* 的 Layer 2 查詢模型**、**清晰區分可攜語意與 `nonportable_extensions` 的設計**，以及 **涵蓋 35 個轉換器的自動化 `interop/` 評級工具**，它為 BI 團隊、資料架構師與 AI 代理人開發者提供了一條真正可行、告別語意漂移的開放道路。

<p class="mfig-source-note"><strong>完整官方參考連結：</strong> <a href="https://ossie.apache.org/" target="_blank" rel="noopener noreferrer">ossie.apache.org</a> · <a href="https://ossie.apache.org/ecosystem/" target="_blank" rel="noopener noreferrer">Ecosystem</a> · <a href="https://ossie.apache.org/community/" target="_blank" rel="noopener noreferrer">Community &amp; Working Groups</a> · <a href="https://ossie.apache.org/updates/" target="_blank" rel="noopener noreferrer">Updates</a> · <a href="https://github.com/apache/ossie" target="_blank" rel="noopener noreferrer">apache/ossie</a> · <a href="https://github.com/apache/ossie/blob/main/core-spec/spec.md" target="_blank" rel="noopener noreferrer">core-spec/spec.md</a> · <a href="https://github.com/apache/ossie/blob/main/core-spec/ossie-schema.json" target="_blank" rel="noopener noreferrer">core-spec/ossie-schema.json</a> · <a href="https://github.com/apache/ossie/blob/main/core-spec/spec_layers.md" target="_blank" rel="noopener noreferrer">core-spec/spec_layers.md</a> · <a href="https://github.com/apache/ossie/blob/main/core-spec/expression_language.md" target="_blank" rel="noopener noreferrer">core-spec/expression_language.md</a> · <a href="https://github.com/apache/ossie/blob/main/core-spec/relational_semantics.md" target="_blank" rel="noopener noreferrer">core-spec/relational_semantics.md</a> · <a href="https://github.com/apache/ossie/blob/main/core-spec/wide_table_semantics.md" target="_blank" rel="noopener noreferrer">core-spec/wide_table_semantics.md</a> · <a href="https://github.com/apache/ossie/blob/main/ontology/ontology.md" target="_blank" rel="noopener noreferrer">ontology/ontology.md</a> · <a href="https://github.com/apache/ossie-converters" target="_blank" rel="noopener noreferrer">apache/ossie-converters</a> · <a href="https://github.com/apache/ossie-converters/blob/main/interop/README.md" target="_blank" rel="noopener noreferrer">interop/README.md</a> · <a href="https://arxiv.org/abs/2406.00251" target="_blank" rel="noopener noreferrer">Measures in SQL (arXiv:2406.00251)</a></p>
