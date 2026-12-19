---
title: "Apache Ossie (incubating): Inside the Open Semantic Interchange Standard for BI, Data Platforms, and AI Agents"
description: "An engineering deep dive into Apache Ossie (incubating), formerly Open Semantic Interchange (OSI): its four-layer specification, 0.3.0.dev0 Core Spec, OSSIE_SQL_2026 semantics, 35 hub-and-spoke converters, interop grading tiers, and ASF Incubator governance."
pubDate: 2026-12-19T10:15:00+01:00
category: "Data"
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover for Apache Ossie (incubating) deep dive showing the open semantic interchange hub-and-spoke architecture and four-layer specification"
tags: ["Apache Ossie", "Semantic Layer", "Semantic Model", "Open Semantic Interchange", "OSSIE_SQL_2026", "SQL", "YAML", "JSON", "Data Modeling", "Data Catalog", "Data Governance", "BI", "AI Agents", "Hub-and-Spoke", "Measures in SQL", "dbt", "Snowflake", "Databricks", "BigQuery", "Power BI", "Apache Incubator", "Open Source", "Ontology"]
author: "Alex.Hsiao"
featured: true
readTime: "15 min read"
---

# Apache Ossie (incubating): Inside the Open Semantic Interchange Standard for BI, Data Platforms, and AI Agents

Every modern data organization eventually hits the same wall: **semantic drift**. Finance defines "net revenue" one way in **Business Intelligence (`BI`)** dashboards, Marketing writes a slightly different **Structured Query Language (`SQL`)** join inside a notebook, and an **Artificial Intelligence (`AI`)** agent hallucinates a third formula while generating queries against raw warehouse tables. **Apache Ossie (incubating)**—formerly known as **Open Semantic Interchange (`OSI`)**—is a vendor-neutral open specification under the **Apache Software Foundation (`ASF`)** Incubator designed to define metrics, dimensions, relationships, and AI grounding once, then translate them faithfully across every tool in the stack.

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://ossie.apache.org/" target="_blank" rel="noopener noreferrer">Apache Ossie (incubating) Official Site</a> · <a href="https://github.com/apache/ossie" target="_blank" rel="noopener noreferrer">apache/ossie</a> · <a href="https://github.com/apache/ossie/blob/main/core-spec/spec.md" target="_blank" rel="noopener noreferrer">Core Spec (spec.md)</a> · <a href="https://github.com/apache/ossie-converters" target="_blank" rel="noopener noreferrer">apache/ossie-converters</a> · <a href="https://arxiv.org/abs/2406.00251" target="_blank" rel="noopener noreferrer">Measures in SQL (arXiv:2406.00251)</a></p>

<figure class="mfig-figure"><img src="/images/apache-ossie/ossie-homepage.avif" alt="Official homepage of Apache Ossie (incubating) presenting the open, vendor-neutral semantic layer specification" width="1200" height="650" loading="lazy" /><figcaption class="mfig-caption">FIG 01 // Apache Ossie (incubating) homepage presenting the project's mission as a vendor-neutral interchange standard for semantic models. Source: <a href="https://ossie.apache.org/" target="_blank" rel="noopener noreferrer">ossie.apache.org</a>.</figcaption></figure>

---

## 1. Why Apache Ossie Exists: Ending Semantic Drift and $N \times (N - 1)$ Sprawl

Originally launched in **September 2025** as **Open Semantic Interchange (`OSI`)** by Snowflake alongside dbt Labs, Salesforce, and founding data-platform partners, the project entered the **ASF Incubator** in **mid-2026**. To eliminate acronym collision with the **Open Source Initiative (`OSI`)**, the community formally renamed the project to **Apache Ossie (incubating)** under the **Apache License 2.0 (`Apache-2.0`)**.

Without a shared interchange format, connecting $N$ semantic tools—warehouses, transformation layers, BI suites, governance catalogs, and AI copilots—requires up to $N \times (N - 1)$ brittle point-to-point translators. Every new **Key Performance Indicator (`KPI`)** definition must be re-implemented per vendor, creating silent divergence in join logic, aggregation granularity, and null handling. Apache Ossie replaces that mesh with a **hub-and-spoke** architecture: each platform maintains a translator to and from a single canonical specification serialized in **JavaScript Object Notation (`JSON`)** or **YAML Ain't Markup Language (`YAML`)**.

| Repository / Milestone | Key Fact | Engineering Significance |
| :--- | :--- | :--- |
| **`apache/ossie`** | Created `2025-11-18` · **3,013 stars** · **417 forks** · Python | Houses the Core Spec, expression language, ontology draft, Pydantic v2 (Python data-validation library) **Software Development Kit (`SDK`)**, validation suite, compliance tests, and reference examples. |
| **`apache/ossie-converters`** | Created `2026-09-29` · **118 stars** · **96 forks** | Community hub hosting **35 registered converter projects** plus the automated `interop/` compatibility and grading harness. |
| **Initial Release `0.1.1`** | Published `2025-12-11` | First baseline specification published prior to ASF Incubation refactoring. |
| **Active Dev `0.3.0.dev0`** | Renamed `2026-11-09` (**Pull Request, PR #691**) | Next planned release is `0.3.0-incubating`; introduces flat document structure, strict `OSSIE_SQL_2026` SQL expression semantics, and separated non-portable extensions. |

---

## 2. The Four-Layer Specification Architecture

Rather than cramming physical storage definitions, query execution rules, BI consumption patterns, and business ontologies into one monolithic schema, Apache Ossie decomposes semantics into **four clean layers** (documented in `core-spec/spec_layers.md`, with contributions from **Justin Talbot**, **Will Pugh**, and **Chris Eubank**). Each layer exposes a clear boundary so engines can adopt only what they need without breaking downstream consumers.

<figure class="mfig-figure"><img src="/images/apache-ossie/ossie-layers-official.avif" alt="Official Apache Ossie diagram illustrating the layered specification relationship between ontology, query interfaces, and model definitions" width="671" height="260" loading="lazy" /><figcaption class="mfig-caption">FIG 02 // Official layered architecture graphic from the Apache Ossie specification showing how query interfaces and ontologies build on the core model definition. Source: <a href="https://github.com/apache/ossie/blob/main/core-spec/spec_layers.md" target="_blank" rel="noopener noreferrer">core-spec/spec_layers.md</a>.</figcaption></figure>

<figure class="mfig-figure"><img src="/images/apache-ossie/ossie-four-layers-arch.svg" alt="Editorial monochrome architecture diagram detailing the four layers of Apache Ossie: Model Definition, Relational Query Interface, Wide Table Query Interface, and Ontology" width="960" height="500" loading="lazy" /><figcaption class="mfig-caption">FIG 03 // Detailed breakdown of Apache Ossie's four-layer specification stack, from physical dataset definitions (<code>OSSIE_SQL_2026</code>) up through relational and wide-table query interfaces to physical-layout-independent ontology IRIs.</figcaption></figure>

| Layer | Specification File & Status | Core Responsibility |
| :--- | :--- | :--- |
| **Layer 1: Model Definition** | `core-spec/spec.md` + `core-spec/expression_language.md` (Active `0.3.0.dev0`) | Declares datasets, columns, expressions, relationships, metrics, AI context, and vendor extensions using the strict **`OSSIE_SQL_2026`** dialect. |
| **Layer 2: Relational Query Interface** | `core-spec/relational_semantics.md` (Draft) | Formalizes relational evaluation of measures across joined tables using the `AGG()` aggregate operator. Grounded in Julian Hyde &amp; John Fremlin's *Measures in SQL* (`arXiv:2406.00251`) to eliminate **fan-out** (duplicate row inflation across one-to-many joins) and the **chasm trap** (distorted totals when joining two independent detail tables through a shared parent). |
| **Layer 3: Wide Table Query Interface** | `core-spec/wide_table_semantics.md` (Draft) | Exposes a simplified, flat "single wide table" query surface ideal for BI drag-and-drop tools and AI agents, while deterministically lowering queries down to Layer 2 relational semantics. |
| **Layer 4: Ontology** | `ontology/ontology.md` (Draft) | Maps semantic entities and business concepts to **Internationalized Resource Identifiers (`IRIs`, RFC 3987)**, decoupling enterprise meaning from physical table and column layouts. |

> **Why Layer 2 Matters in Practice:** When an analyst or AI agent asks for `SUM(orders.amount)` alongside `COUNT(DISTINCT customers.id)` in a naive SQL join, every customer with 10 orders duplicates customer-level columns 10 times. By anchoring Layer 2 in *Measures in SQL* (`arXiv:2406.00251`) and explicit `AGG()` semantics, Apache Ossie defines mathematically sound aggregation **before** any vendor compiles the model to Snowflake, Databricks, DuckDB, or BigQuery SQL.

---

## 3. Deep Dive into Core Spec `0.3.0.dev0`

The Core Spec (`core-spec/spec.md`) is the interchange contract that every converter reads and writes. In `0.3.0.dev0`, documents are **flat JSON or YAML files** representing **exactly one semantic model per document**—the redundant outer `semantic_model:` wrapper was removed in **PR #383**.

- **Required root fields:** `version`, `name`, `datasets`
- **Optional root fields:** `description`, `ai_context`, `relationships`, `metrics`, `nonportable_extensions`

### Complete Verified YAML Example (`ecommerce_analytics`)

The snippet below is taken directly from `core-spec/spec.md` and shows dataset-scoped metrics, model-scoped cross-table metrics, independent time-dimension tagging (`dimension.is_time`), AI context synonyms, and vendor-isolated `nonportable_extensions`:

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

### Strict `OSSIE_SQL_2026` Semantics

One of the subtlest causes of semantic drift is dialect mismatch: identical SQL text produces different results on different warehouses. `core-spec/expression_language.md` pins down **`OSSIE_SQL_2026`** with unambiguous rules:

| Expression / Construct | `OSSIE_SQL_2026` Rule | Common Warehouse Trap Avoided |
| :--- | :--- | :--- |
| **`DATEDIFF`** | Counts calendar/unit **boundary crossings** (e.g., `2026-12-31` to `2027-01-01` = `1` year). | Eliminates elapsed-duration vs. boundary-crossing discrepancies. |
| **`ROUND`** | Rounds **half away from zero** (`2.5 → 3`, `-2.5 → -3`). | Prevents drift against banker's rounding (round-half-to-even). |
| **`/` (Division)** | **True division**: `5 / 2 = 2.5`. | Eliminates silent integer truncation (`5 / 2 = 2`) common in legacy SQL dialects. |
| **`DAYOFWEEK`** | **ISO 8601** (international date/time standard) numbering: `Monday = 1` through `Sunday = 7`. | Avoids off-by-one bugs where Sunday is `0` or `1`. |
| **`GREATEST` / `LEAST`** | Follows **SQL:2023 feature T054**: returns `NULL` if *any* argument is `NULL`. | Resolves engines that silently ignore `NULL` inputs in multi-arg comparisons. |
| **Window `ORDER BY`** | `NULL` defaults to the **largest** value (`ASC` puts `NULL` last; `DESC` puts `NULL` first). | Standardizes ranking and running-total behavior across engines. |

### Type System, Scoped Metrics, Metadata, and Extensions

- **10 Canonical `DataType` Values:** `String`, `Integer`, `Decimal`, `Float`, `Boolean`, `Date`, `Time`, `DateTime`, `DateTimeTz`, and `Opaque`. Crucially, `dimension.is_time` is an **independent role flag**—decoupling whether a field behaves as a time dimension from its underlying physical storage type.
- **Dataset-Scoped vs. Model-Scoped Metrics:** Metrics declared inside a `dataset` resolve entirely within that table using bare `column` references; metrics declared at the model root span relationships using qualified references (e.g., `orders.amount`) and compose existing metrics via `AGG(dataset.metric)`.
- **`extended_metadata` (Non-Semantic User Interface, `UI`, Hints):** Presentation metadata that does not alter query math, including `group_labels`, `hidden`, `desired_direction` (e.g., higher-is-better vs. lower-is-better), `default_aggregation`, and `default_time_granularity`.
- **`nonportable_extensions`:** Renamed from `custom_extensions` in **PR #522** to make portability expectations explicit. Each entry holds a `vendor_name` string and a structured JSON `data` object (such as Snowflake's `warehouse: ANALYTICS_WH`), ensuring vendor-specific settings survive round-trips without polluting the portable core.
- **`ai_context`:** Accepts either a simple string or a structured object with `instructions`, `synonyms`, and `examples` so AI copilots and text-to-SQL agents share consistent domain language.

### Key Breaking Changes: `0.1.1` → `0.3.0.dev0`

| Area | `0.1.1` (Dec 2025) | `0.3.0.dev0` (Nov 2026) | Reference |
| :--- | :--- | :--- | :--- |
| **Document Root** | Wrapped inside top-level `semantic_model:` key. | Flat document; one semantic model per JSON/YAML file. | PR #383 |
| **Vendor Extensions** | Named `custom_extensions`. | Renamed to `nonportable_extensions` with `vendor_name` + JSON `data`. | PR #522 |
| **Version Identifier** | `0.1.1` pre-incubation numbering. | Bumped to `0.3.0.dev0` targeting `0.3.0-incubating`. | PR #691 |
| **Expression Dialect** | Looser SQL expression guidance. | Explicit `OSSIE_SQL_2026` rules (division, rounding, ISO 8601 `DAYOFWEEK`, `T054`). | `expression_language.md` |
| **Time Role** | Coupled more closely to type assumptions. | Independent `dimension.is_time` boolean role flag. | `spec.md` |

### Built-In Repository Tooling (`apache/ossie`)

The core repository is not just prose Markdown. It ships four practical engineering directories:
- **`python/`** — Reference **Pydantic v2** SDK for parsing, validating, and programmatically generating Ossie models.
- **`validation/`** — Structural and semantic validators that catch broken relationships, invalid `DataType` values, and scoping errors.
- **`compliance/`** — Conformance test assets verifying adherence to `OSSIE_SQL_2026` and spec invariants.
- **`examples/`** — End-to-end sample models including **Transaction Processing Performance Council Decision Support (`TPC-DS`)**, **Flights**, and **SAP Business Partner (`SAP BP`)**.

---

## 4. Concrete Ossie SQL Fields & Expression Schema

For engineers building converters, linters, or code generators against `core-spec/spec.md` and `core-spec/ossie-schema.json` (`0.3.0.dev0`), every SQL-bearing or SQL-referencing field in a flat Ossie document is cataloged below.

### SQL-Bearing & SQL-Referencing Field Paths

| Field Path | Type & Requirement | SQL / Schema Contract |
| :--- | :--- | :--- |
| **`datasets[].source`** | `string \| object` (Required) | Either a consumer-specific string (table reference or query) or a structured object `{ kind: "table", identifier: string[] }` with outermost-first name parts. Consumers MUST reject unsupported `kind` values. |
| **`datasets[].primary_key`** | `string[]` (Optional) | Unique list of **declared dataset field names** (not raw source columns). Unquoted names resolve case-insensitively, so `[email, EMAIL]` is invalid. |
| **`datasets[].unique_keys`** | `string[][]` (Optional) | Array of simple or composite unique keys referencing declared field names. Duplicate definitions trigger a validation warning. |
| **`datasets[].fields[].name`** | `string` (Required) | Unique field identifier within the dataset. Shares a single namespace with `datasets[].metrics[].name`—collisions are forbidden. |
| **`datasets[].fields[].expression.sql`** | `string` (Conditional*) | Primary, portable **`OSSIE_SQL_2026`** scalar SQL expression (no aggregations, no measure columns). Identifiers resolve to columns of `datasets[].source`. |
| **`datasets[].fields[].expression.nonportable_dialects`** | `{ dialect, expression }[]` (Conditional*) | Opaque vendor-specific expression variants for round-trip preservation. Each item requires both `dialect` (non-empty string) and `expression` (non-empty string). *\*At least one of `sql` or `nonportable_dialects` MUST be present.* |
| **`datasets[].fields[].datatype`** | `enum` (Optional) | One of 10 logical types: `String`, `Integer`, `Decimal`, `Float`, `Boolean`, `Date`, `Time`, `DateTime`, `DateTimeTz`, `Opaque`. |
| **`datasets[].fields[].dimension.is_time`** | `boolean` (Optional) | Temporal-role flag independent of `datatype`. Defaults to `true` for `Date`/`Time`/`DateTime`/`DateTimeTz` and `false` otherwise; explicit values always win. |
| **`datasets[].metrics[].expression.sql`** | `string` (Conditional*) | Dataset-scoped portable `OSSIE_SQL_2026` aggregate or derived-measure expression. Supports optional sibling `nonportable_dialects`. |
| **`metrics[].expression.sql`** | `string` (Conditional*) | Model-root portable `OSSIE_SQL_2026` expression spanning datasets via relationships. Supports optional sibling `nonportable_dialects`. |
| **`relationships[].from` / `to` / `from_columns` / `to_columns` / `cardinality`** | `string` / `string[]` / `enum` | `from` and `to` name datasets; `from_columns` and `to_columns` reference **declared field names** (matching order and length). `cardinality` is `ManyToOne` (default), `OneToMany`, or `OneToOne`. |
| **`nonportable_extensions[]`** | `{ vendor_name, data }[]` (Optional) | Available at root, dataset, relationship, field, and metric levels. `vendor_name` is a non-empty string; `data` is a JSON-representable object (no dates, timestamps, or non-finite floats). |
| **`extended_metadata`** | `object` (Optional) | Non-semantic UI hints that MUST NOT alter query results: `group_labels`, `hidden` (fields & metrics), `desired_direction` (metrics only), `default_aggregation`, and `default_time_granularity` (fields only). |

### Verified Multi-Dialect `expression` & Structured `source` Example

The snippet below mirrors the exact `TableSource` and `Expression` definitions from `core-spec/ossie-schema.json`, pairing portable `sql` with opaque `nonportable_dialects` (`dialect` + `expression`):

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

In JSON, a `TableSource` paired with a `nonportable_dialects` metric expression validates identically against `ossie-schema.json`:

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

### Field-Scoping SQL Resolution Rules

| Expression Location | Allowed Unqualified Refs | Allowed Qualified Refs | Measure Evaluation (`AGG`) | Disallowed Forms |
| :--- | :--- | :--- | :--- | :--- |
| **`datasets[].fields[].expression.sql`** | Source columns of the same dataset's `source` (non-measure columns only). | None for other fields or datasets. | Forbidden—fields are never measures. | Aggregations, references to other fields, or source measure columns. |
| **`datasets[].metrics[].expression.sql`** | Declared fields of the same dataset (takes precedence even if a source column shares the name). | `source.column` (non-measure column of the dataset's `source`; `source` is case-insensitive). | `AGG(source.measure)` only when `source` is a measure relation (no `FILTER`). | Other datasets' fields, bare `source` measure references, or `SUM(source.measure)`. |
| **Root `metrics[].expression.sql`** | **None**—every field reference must be qualified. | `dataset.field` for any dataset declared in the model. | `AGG(dataset.metric)` for dataset-scoped metrics only (no `FILTER`). | Unqualified field names, `source.column`, bare `dataset.metric`, or `AGG` of a field/root metric. |

### `OSSIE_SQL_2026` Syntax & Function Quick Reference

Based on **American National Standards Institute (`ANSI`) SQL:2003 Core** (**International Organization for Standardization / International Electrotechnical Commission, `ISO/IEC` 9075-2:2003**) plus **SQL:2003 feature T612** (`FILTER (WHERE ...)`) and **SQL:2023 feature T054** (`GREATEST`/`LEAST`), `core-spec/expression_language.md` ships an **Another Tool for Language Recognition (`ANTLR 4`)** reference grammar and mandates the following portable subset:

| Category | Supported Syntax & Functions (`REQUIRED` unless noted) | Key Portability Rules & Constraints |
| :--- | :--- | :--- |
| **Identifiers & Quoting** | Max **128 chars**; double-quote `"` escaping | Unquoted identifiers are case-insensitive (normalized to uppercase); quoted `"id"` matches exact case. Function names are case-insensitive. |
| **Operators** | `+`, `-`, `*`, `/` (true division), `%`, `=`, `<>`, `!=`, `<`, `>`, `<=`, `>=`, `AND`, `OR`, `NOT`, `BETWEEN`, `IN` / `NOT IN`, `LIKE` / `ILIKE`, `IS NULL` / `IS NOT NULL`, `IS DISTINCT FROM` / `IS NOT DISTINCT FROM` | `IN` / `NOT IN` accepts literal value lists only (no subqueries). Standard SQL operator precedence applies. |
| **Core Aggregates** | `SUM`, `COUNT`, `COUNT(*)`, `COUNT(DISTINCT expr)`, `AVG`, `MIN`, `MAX` | `SUM`/`COUNT` support `DISTINCT`. Every aggregate except `AGG` MUST support `FILTER (WHERE <predicate>)` (SQL:2003 T612). |
| **Statistical & Percentiles** | `STDDEV` / `STDDEV_SAMP`, `STDDEV_POP`, `VARIANCE` / `VAR_SAMP`, `VAR_POP`, `MEDIAN`, `PERCENTILE_CONT(p) WITHIN GROUP (ORDER BY ...)`, `PERCENTILE_DISC(p) WITHIN GROUP (ORDER BY ...)` | *Recommended:* `APPROX_COUNT_DISTINCT(expr)`, `APPROX_PERCENTILE(expr, p)`. |
| **Reserved Measure Functions** | `AGG(dataset.metric)`, `AGG(source.measure)` | `AGG` takes no `FILTER` clause and is forbidden outside metrics. `METRIC(...)` is **reserved** for Layer 2 queries and MUST NOT be called in `OSSIE_SQL_2026` expressions. |
| **Date / Time** | `CURRENT_DATE`, `CURRENT_TIMESTAMP`, `CURRENT_TIME`, `YEAR`, `QUARTER`, `MONTH`, `DAY`, `DAYOFYEAR`, `HOUR`, `MINUTE`, `SECOND`, `EXTRACT`, `DATE_PART`, `DATE_TRUNC(part, expr)`, `DATEADD(part, n, expr)`, `DATEDIFF(part, start, end)`, typed literals (`DATE`, `TIME`, `TIMESTAMP_NTZ`), `TO_DATE(str)`, `TO_TIMESTAMP(str)` | `DATEDIFF` counts calendar boundary crossings with unquoted `part`; `DATE_TRUNC` takes quoted `'part'`. `DAYOFWEEK` uses ISO 8601 (`1` = Monday, `7` = Sunday). *Experimental:* 2-arg `TO_DATE`/`TO_TIMESTAMP` and `TO_CHAR`. |
| **Strings & RegEx** | `CONCAT`, `\|\|`, `LENGTH`, `LOWER`, `UPPER`, `TRIM`, `LTRIM`, `RTRIM`, `LEFT`, `RIGHT`, `SUBSTRING`, `REPLACE`, `SPLIT_PART`, `POSITION`, `CHARINDEX`, `CONTAINS`, `STARTSWITH`, `ENDSWITH`, `LIKE`, `ILIKE`, `REGEXP_LIKE` | **Regular Expression (`RegEx`)** *recommended:* `REGEXP_EXTRACT`, `REGEXP_REPLACE`, `REGEXP_COUNT`. Wildcards for `LIKE`: `%` and `_`. |
| **Math & Comparison** | `ABS`, `ROUND(x, d)`, `FLOOR`, `CEIL`/`CEILING`, `TRUNC`/`TRUNCATE`, `MOD`, `SIGN`, `POWER`, `SQRT`, `EXP`, `LN`, `LOG`, `LOG10`, `GREATEST`, `LEAST` | `ROUND` breaks ties half away from zero. `GREATEST`/`LEAST` follow SQL:2023 T054 (return `NULL` if any argument is `NULL`). *Recommended:* `SIN`, `COS`, `TAN`, `ASIN`, `ACOS`, `ATAN`, `ATAN2`, `RADIANS`, `DEGREES`, `PI`. |
| **Conditional & NULL Handling** | `CASE WHEN`, `IF`, `IFF`, `NULLIF`, `COALESCE`, `IFNULL`, `NVL`, `NVL2`, `ZEROIFNULL`, `NULLIFZERO`, `TRUE`/`FALSE` | Prefer `IS [NOT] DISTINCT FROM` for null-safe equality; `=` returns `NULL` when either operand is `NULL`. |
| **Window Functions** | `OVER ([PARTITION BY ...] [ORDER BY ... [ASC\|DESC] [NULLS {FIRST\|LAST}]] [frame])`, `ROW_NUMBER`, `RANK`, `DENSE_RANK`, `NTILE`, `PERCENT_RANK`, `CUME_DIST`, `LAG`, `LEAD`, `FIRST_VALUE`, `LAST_VALUE`, `NTH_VALUE`, plus all standard aggregates | Omitted `NULLS` placement defaults to `NULL` as largest (`ASC` → `NULLS LAST`; `DESC` → `NULLS FIRST`). Supports `ROWS` and `RANGE` frames. |
| **Type Casting** | `CAST(expr AS target_type)` (*Recommended:* `TRY_CAST`) | Target types: `VARCHAR`/`STRING`, `INTEGER`/`INT`/`BIGINT`, `DECIMAL`/`NUMERIC`, `FLOAT`/`DOUBLE`, `BOOLEAN`, `DATE`, `TIMESTAMP`, `TIMESTAMP_NTZ`, `TIME`. |

**Explicitly Excluded from `OSSIE_SQL_2026` Expressions:** `SELECT` / `FROM` / `JOIN`, `GROUP BY`, standalone `WHERE` clauses (use `FILTER (WHERE ...)` on aggregates instead), subqueries, **Common Table Expressions (`CTEs`)**, set operators (`UNION` / `INTERSECT` / `EXCEPT`), **Data Definition Language (`DDL`)** statements, **Data Manipulation Language (`DML`)** statements, `AGG(...)` outside metrics, and any call to `METRIC(...)`.

---

## 5. `apache/ossie-converters`: The 35-Project Hub-and-Spoke Ecosystem

Specification quality only matters if real platforms can exchange models without silent data loss. The companion repository **`apache/ossie-converters`** acts as the integration hub, organizing **35 registered converter projects** around the central Ossie schema.

<figure class="mfig-figure"><img src="/images/apache-ossie/ossie-hub-spoke-converters.svg" alt="Hub-and-spoke diagram showing Apache Ossie Core Spec in the center surrounded by 35 converters across cloud warehouses, BI platforms, semantic layers, catalogs, and ontology standards" width="960" height="480" loading="lazy" /><figcaption class="mfig-caption">FIG 04 // Hub-and-spoke converter topology in <code>apache/ossie-converters</code>: 35 registered projects translate between native vendor Domain-Specific Languages (DSLs) and Apache Ossie YAML/JSON instead of building $N \times (N - 1)$ pairwise bridges.</figcaption></figure>

<figure class="mfig-figure"><img src="/images/apache-ossie/ossie-converters-repo.avif" alt="Screenshot of the apache/ossie-converters GitHub repository showing registered converter projects and interop harness structure" width="1200" height="750" loading="lazy" /><figcaption class="mfig-caption">FIG 05 // The <code>apache/ossie-converters</code> repository houses community-maintained translators and the automated <code>interop/</code> grading suite. Source: <a href="https://github.com/apache/ossie-converters" target="_blank" rel="noopener noreferrer">github.com/apache/ossie-converters</a>.</figcaption></figure>

### Converter Landscape by Category

| Category | Representative Registered Platforms &amp; Standards |
| :--- | :--- |
| **Cloud Data Warehouses &amp; Lakehouses** | Snowflake, Databricks, BigQuery, Polaris |
| **Transformation &amp; Modeling Layers** | dbt, Cube, Honeydew, RelationalAI, SLayer |
| **BI &amp; Analytics Suites** | Microsoft Power BI + Fabric **Data Analysis Expressions (`DAX`)**, Tableau, ThoughtSpot, Salesforce, Omni, Sigma, GoodData, Holistics, Lightdash, Hex, Wisdom, Celonis, OrionBelt |
| **Catalogs, Governance &amp; AI Platforms** | Atlan, Ataccama, Palantir, NVIDIA Auto Ontology |
| **Ontology &amp; Semantic Web Standards** | **Web Ontology Language (`OWL`)**, **Resource Description Framework Schema (`RDFS`)**, **Shapes Constraint Language (`SHACL`)**, **Linked Data Modeling Language (`LinkML`)**, Solid |

### Real-World Capability Nuances

Not every converter supports lossless round-trips today, and the repository is refreshingly transparent about limitations:

- **Bidirectional vs. Export-Only:** Several converters support full import and export, while others—such as **BigQuery Looker Modeling Language (`LookML`)** and **Hex**—are currently **export-only** (one-way translation).
- **Snowflake Dialect Boundary:** Snowflake's **Cortex Analyst YAML** and **Apache Ossie YAML** have different root schemas and AI-hint placements; the converter explicitly translates between those structures rather than treating them as identical.
- **Holistics Compiler Caveat:** The **Holistics Analytics Modeling Language (`AML`)** converter requires awareness of AML compiler behaviors when mapping computed expressions.
- **Runtime Toolchain Dependencies:** Translating **Salesforce** semantic models requires **Java 21** and **Apache Maven** rather than pure Python.
- **Live Catalog Requirements:** Governance catalog integrations like **Ataccama** and **Polaris** depend on live catalog services and are marked as skipped in offline **Continuous Integration (`CI`)** environments.

### Running the `interop/` Conformance &amp; Grading Harness

To evaluate real round-trip fidelity, `apache/ossie-converters` ships an automated **Command-Line Interface (`CLI`)** harness under `interop/` (documented in `interop/README.md`) managed via **`uv`** (fast Python package and project manager):

```bash
# Clone Git submodules containing individual converter implementations
git submodule update --init

# Install locked dependencies for the interop harness
uv sync

# Run the interoperability test & grading suite
uv run python -m interop
```

Each converter run is evaluated using **Grading Tiers (`A`, `B`, `C`)** and five explicit outcome labels—eliminating hand-waving about "supported" integrations:

| Status Label | Meaning |
| :--- | :--- |
| **`OK`** | Model translated and round-tripped cleanly with semantic fidelity. |
| **`LOSSY`** | Translation succeeded, but one or more fields, expressions, or hints were downgraded or dropped. |
| **`EMPTY`** | Output produced without a crash, but contained no usable semantic definitions. |
| **`FAIL`** | Translation raised an error or failed validation against the Ossie schema. |
| **`SKIP`** | Test skipped (for example, missing live credentials, external catalog, or platform runtime). |

*(Note: When authoring or inspecting converter fixtures on Windows, keep **UTF-8** (8-bit Unicode encoding) without a **Byte Order Mark (`BOM`)** so YAML/JSON parsers across Python and Java toolchains behave identically.)*

---

## 6. Governance, Working Groups, and Ecosystem Reality Check

As an **ASF Incubator** project, Apache Ossie operates under "The Apache Way": working groups exist for **open technical discussion**, while formal binding decisions happen on the public `dev@` mailing list. The `ossie.apache.org/community/` schedule lists four active domain working groups alongside the monthly community call:

| Working Group | Focus Area | Cadence (`PST` — Pacific Standard Time) |
| :--- | :--- | :--- |
| **Metrics and Querying Working Group** | Portable model representations, metric expressions, and query semantics | Alternating Wednesdays · 9:00am / 4:00pm PST |
| **Catalog Integration Working Group** | Bridging Apache Ossie models with data catalog and governance platforms | Monthly on the 24th · 9:30–10:30am PST |
| **Ontology Representation Working Group** | Mapping Ossie concepts to formal ontology standards (IRI, OWL, RDFS, SHACL) | Every 2 weeks on Tuesday · 10:00–10:30am PST |
| **Financial Services Working Group** | Establishing conceptual interoperability for financial services semantics | Monthly on the first Wednesday · 9:00–10:00am PST |

<figure class="mfig-figure"><img src="/images/apache-ossie/ossie-ecosystem.avif" alt="Ecosystem wall on ossie.apache.org displaying 87 partner logos supporting Apache Ossie (incubating)" width="1200" height="958" loading="lazy" /><figcaption class="mfig-caption">FIG 06 // Ecosystem showcase listing 87 partner logos across cloud warehouses, BI vendors, AI labs, catalogs, and enterprise adopters. Source: <a href="https://ossie.apache.org/ecosystem/" target="_blank" rel="noopener noreferrer">ossie.apache.org/ecosystem</a>.</figcaption></figure>

The ecosystem page (`ossie.apache.org/ecosystem/`) showcases **87 partner logos** spanning **Snowflake**, **Salesforce**, **dbt Labs**, **Databricks**, **Microsoft**, **Oracle**, **ServiceNow**, **Nvidia**, **Mistral AI**, **JetBrains**, and **BlackRock**—an unusually broad coalition for a specification barely a year old.

### Honest Engineering Assessment

Before adopting Apache Ossie in production pipelines, keep three grounded caveats in mind:

1. **Pre-`0.3.0-incubating` Moving Target:** Active breaking changes (`PR #383`, `PR #522`, `PR #691`) show healthy iteration, but downstream teams should pin exact spec versions rather than tracking `main` blindly.
2. **Draft Upper Layers:** Layer 1 (`spec.md` + `expression_language.md`) is the most mature foundation today; Layers 2 (`relational_semantics.md`), 3 (`wide_table_semantics.md`), and 4 (`ontology.md`) remain active drafts.
3. **No Vendor Runtime Benchmarks Yet:** Apache Ossie publishes **conformance and interoperability grades**, not query-latency or runtime cost benchmarks across warehouses. Its promise is **correct, portable meaning**—execution speed still depends on the target engine.

---

## Key Takeaways

Apache Ossie (incubating) solves one of data engineering's oldest coordination failures without demanding a rip-and-replace platform migration. By combining a **flat, strict Layer 1 Core Spec (`OSSIE_SQL_2026`)**, a **measure-theoretic Layer 2 query model grounded in *Measures in SQL***, a **clean separation between portable semantics and `nonportable_extensions`**, and an **automated 35-converter `interop/` harness**, it gives BI teams, data architects, and AI-agent builders a realistic path away from semantic drift.

<p class="mfig-source-note"><strong>Complete Canonical References:</strong> <a href="https://ossie.apache.org/" target="_blank" rel="noopener noreferrer">ossie.apache.org</a> · <a href="https://ossie.apache.org/ecosystem/" target="_blank" rel="noopener noreferrer">Ecosystem</a> · <a href="https://ossie.apache.org/community/" target="_blank" rel="noopener noreferrer">Community &amp; Working Groups</a> · <a href="https://ossie.apache.org/updates/" target="_blank" rel="noopener noreferrer">Updates</a> · <a href="https://github.com/apache/ossie" target="_blank" rel="noopener noreferrer">apache/ossie</a> · <a href="https://github.com/apache/ossie/blob/main/core-spec/spec.md" target="_blank" rel="noopener noreferrer">core-spec/spec.md</a> · <a href="https://github.com/apache/ossie/blob/main/core-spec/ossie-schema.json" target="_blank" rel="noopener noreferrer">core-spec/ossie-schema.json</a> · <a href="https://github.com/apache/ossie/blob/main/core-spec/spec_layers.md" target="_blank" rel="noopener noreferrer">core-spec/spec_layers.md</a> · <a href="https://github.com/apache/ossie/blob/main/core-spec/expression_language.md" target="_blank" rel="noopener noreferrer">core-spec/expression_language.md</a> · <a href="https://github.com/apache/ossie/blob/main/core-spec/relational_semantics.md" target="_blank" rel="noopener noreferrer">core-spec/relational_semantics.md</a> · <a href="https://github.com/apache/ossie/blob/main/core-spec/wide_table_semantics.md" target="_blank" rel="noopener noreferrer">core-spec/wide_table_semantics.md</a> · <a href="https://github.com/apache/ossie/blob/main/ontology/ontology.md" target="_blank" rel="noopener noreferrer">ontology/ontology.md</a> · <a href="https://github.com/apache/ossie-converters" target="_blank" rel="noopener noreferrer">apache/ossie-converters</a> · <a href="https://github.com/apache/ossie-converters/blob/main/interop/README.md" target="_blank" rel="noopener noreferrer">interop/README.md</a> · <a href="https://arxiv.org/abs/2406.00251" target="_blank" rel="noopener noreferrer">Measures in SQL (arXiv:2406.00251)</a></p>
