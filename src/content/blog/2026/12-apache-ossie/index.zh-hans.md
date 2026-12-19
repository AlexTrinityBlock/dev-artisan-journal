---
title: "Apache Ossie (incubating) 深度解析：打通 BI、数据平台与 AI 智能体的开放语义交换标准"
description: "深入剖析 Apache Ossie (incubating)（原 Open Semantic Interchange, OSI）：四层规范架构、0.3.0.dev0 核心规范、OSSIE_SQL_2026 严格语义、35 个枢纽辐射式转换器、互通性评级机制与 ASF 孵化器治理模式。"
pubDate: 2026-12-19T10:15:00+01:00
category: "Data"
cardImage: "./cover.webp"
cardImageAlt: "Apache Ossie (incubating) 深度解析专题封面，呈现开放语义交换标准的枢纽辐射架构与四层规范"
tags: ["Apache Ossie", "Semantic Layer", "Semantic Model", "Open Semantic Interchange", "OSSIE_SQL_2026", "SQL", "YAML", "JSON", "Data Modeling", "Data Catalog", "Data Governance", "BI", "AI Agents", "Hub-and-Spoke", "Measures in SQL", "dbt", "Snowflake", "Databricks", "BigQuery", "Power BI", "Apache Incubator", "Open Source", "Ontology"]
author: "Alex.Hsiao"
featured: true
readTime: "阅读约 12 分钟"
---

# Apache Ossie (incubating) 深度解析：打通 BI、数据平台与 AI 智能体的开放语义交换标准

每个现代数据团队最终都会撞上同一堵墙：**语义漂移（semantic drift）**。财务部门在 **商业智能（Business Intelligence, `BI`）** 仪表盘里用一种方式定义“净营收”，市场团队在笔记本中写出另一套略有不同的 **结构化查询语言（Structured Query Language, `SQL`）** 关联逻辑，而 **人工智能（Artificial Intelligence, `AI`）** 智能体又对着底层数据表幻觉出第三种公式。**Apache Ossie (incubating)**——前身为 **Open Semantic Interchange（`OSI`）**——是 **Apache 软件基金会（Apache Software Foundation, `ASF`）** 孵化器下的供应商中立开放规范，目标是将指标、维度、关联与 AI 语境“定义一次”，再精准转换到数据栈中的每个工具。

<p class="mfig-source-note"><strong>核心原文来源：</strong> <a href="https://ossie.apache.org/" target="_blank" rel="noopener noreferrer">Apache Ossie (incubating) Official Site</a> · <a href="https://github.com/apache/ossie" target="_blank" rel="noopener noreferrer">apache/ossie</a> · <a href="https://github.com/apache/ossie/blob/main/core-spec/spec.md" target="_blank" rel="noopener noreferrer">Core Spec (spec.md)</a> · <a href="https://github.com/apache/ossie-converters" target="_blank" rel="noopener noreferrer">apache/ossie-converters</a> · <a href="https://arxiv.org/abs/2406.00251" target="_blank" rel="noopener noreferrer">Measures in SQL (arXiv:2406.00251)</a></p>

<figure class="mfig-figure"><img src="/images/apache-ossie/ossie-homepage.avif" alt="Apache Ossie (incubating) 官方首页，呈现供应商中立的开放语义层交换标准定位" width="1200" height="650" loading="lazy" /><figcaption class="mfig-caption">FIG 01 // Apache Ossie (incubating) 官方首页，展示项目作为供应商中立语义模型交换标准的核心愿景。来源：<a href="https://ossie.apache.org/" target="_blank" rel="noopener noreferrer">ossie.apache.org</a>。</figcaption></figure>

---

## 1. 为什么需要 Apache Ossie：终结语义漂移与 $N \times (N - 1)$ 转译网

项目最初于 **2025 年 9 月** 由 Snowflake 携手 dbt Labs、Salesforce 等创始伙伴以 **Open Semantic Interchange（`OSI`）** 之名发起，并于 **2026 年中** 进入 **ASF 孵化器**。为了避免与 **开放源代码促进会（Open Source Initiative, `OSI`）** 缩写撞名，社区正式将项目更名为 **Apache Ossie (incubating)**，并采用 **Apache License 2.0（`Apache-2.0`）** 许可。

缺乏共同交换格式时，若要连接 $N$ 个语义工具——数据仓库、转换层、BI 套件、治理目录与 AI 助手——最多需要维护 $N \times (N - 1)$ 条脆弱的点对点转译器。每新增一项 **关键绩效指标（Key Performance Indicator, `KPI`）**，就必须在各家平台重复实现一次，导致关联逻辑、聚合粒度与空值处理悄悄分歧。Apache Ossie 改以 **枢纽辐射（hub-and-spoke）** 架构取代网状耦合：每个平台只需维护与单一标准规范双向或单向转换的桥接器，并以 **JavaScript 对象表示法（JavaScript Object Notation, `JSON`）** 或 **YAML（YAML Ain't Markup Language）** 序列化。

| 仓库／里程碑 | 关键数据与日期 | 工程意义 |
| :--- | :--- | :--- |
| **`apache/ossie`** | 创建于 `2025-11-18` · **3,013 stars** · **417 forks** · Python | 包含核心规范、表达式语言、本体论草案、Pydantic v2（Python 数据验证库）**软件开发工具包（Software Development Kit, `SDK`）**、验证器、合规测试与参考示例。 |
| **`apache/ossie-converters`** | 创建于 `2026-09-29` · **118 stars** · **96 forks** | 社区维护的转换器枢纽，收录 **35 个已注册转换器项目** 与自动化 `interop/` 兼容性评级工具。 |
| **初始版本 `0.1.1`** | 发布于 `2025-12-11` | 进入 ASF 孵化器大规模重构前的首个基准规范。 |
| **开发版本 `0.3.0.dev0`** | 更名于 `2026-11-09`（**拉取请求，Pull Request, PR #691**） | 下一个预计发布版本为 `0.3.0-incubating`；引入扁平化文档结构、严格 `OSSIE_SQL_2026` SQL 表达式语义与独立不可移植扩展字段。 |

---

## 2. 四层规范架构

Apache Ossie 并未把物理存储定义、查询执行规则、BI 消费接口与企业本体论全部塞进同一张庞大的 Schema，而是将语义拆解成 **四个清晰层次**（详见 `core-spec/spec_layers.md`，核心贡献者包含 **Justin Talbot**、**Will Pugh** 与 **Chris Eubank**）。每层都有明确边界，引擎可按需分层采用而不破坏下游兼容性。

<figure class="mfig-figure"><img src="/images/apache-ossie/ossie-layers-official.avif" alt="Apache Ossie 官方分层规范图，说明核心模型定义、查询接口与本体论之间的关系" width="671" height="260" loading="lazy" /><figcaption class="mfig-caption">FIG 02 // 来自 Apache Ossie 规范文档的官方分层架构图，呈现查询接口与本体论如何建立在核心模型定义之上。来源：<a href="https://github.com/apache/ossie/blob/main/core-spec/spec_layers.md" target="_blank" rel="noopener noreferrer">core-spec/spec_layers.md</a>。</figcaption></figure>

<figure class="mfig-figure"><img src="/images/apache-ossie/ossie-four-layers-arch.svg" alt="单色编辑风格架构图，拆解 Apache Ossie 四层规范：模型定义、关系查询接口、宽表查询接口与本体论" width="960" height="500" loading="lazy" /><figcaption class="mfig-caption">FIG 03 // Apache Ossie 四层规范架构细部拆解：从底层数据集定义（<code>OSSIE_SQL_2026</code>），向上延伸至关系与宽表查询接口，最终衔接与物理表结构脱钩的本体论 IRI。</figcaption></figure>

| 层级 | 规范文件与状态 | 核心职责 |
| :--- | :--- | :--- |
| **Layer 1：模型定义（Model Definition）** | `core-spec/spec.md` + `core-spec/expression_language.md`（现行 `0.3.0.dev0`） | 以严格的 **`OSSIE_SQL_2026`** 方言声明数据集、字段、表达式、关联、指标、AI 语境与供应商扩展。 |
| **Layer 2：关系查询接口（Relational Query Interface）** | `core-spec/relational_semantics.md`（草案） | 以 `AGG()` 聚合运算符形式化跨表关联的度量求值。理论基础取自 Julian Hyde 与 John Fremlin 的 *Measures in SQL*（`arXiv:2406.00251`），彻底消除 **扇出膨胀（fan-out）**（一对多关联造成数据行重复汇总）与 **鸿沟陷阱（chasm trap）**（两张独立明细表通过共同主表关联造成总数失真）。 |
| **Layer 3：宽表查询接口（Wide Table Query Interface）** | `core-spec/wide_table_semantics.md`（草案） | 对 BI 拖拽工具与 AI 智能体提供简化的“单一宽表”平面查询接口，并在底层确定性地降阶（lower）为 Layer 2 关系语义。 |
| **Layer 4：本体论（Ontology）** | `ontology/ontology.md`（草案） | 将语义实体与业务概念映射到 **国际化资源标识符（Internationalized Resource Identifiers, `IRIs`, RFC 3987）**，让企业语义与物理数据表及字段布局彻底脱钩。 |

> **为什么 Layer 2 在实务中如此关键？** 当分析师或 AI 智能体在传统 SQL JOIN 中同时查询 `SUM(orders.amount)` 与 `COUNT(DISTINCT customers.id)` 时，拥有 10 笔订单的客户会让客户端字段重复 10 次。通过将 Layer 2 锚定于 *Measures in SQL*（`arXiv:2406.00251`）与明确的 `AGG()` 语义，Apache Ossie 在编译成 Snowflake、Databricks、DuckDB 或 BigQuery SQL **之前**，就已确保聚合运算在数学上完全正确。

---

## 3. 深入解析核心规范 `0.3.0.dev0`

核心规范（`core-spec/spec.md`）是所有转换器共同读写的交换契约。在 `0.3.0.dev0` 中，每份文档均为 **扁平化的 JSON 或 YAML**，且 **一份文档只代表一个语义模型**——过去冗余的外层 `semantic_model:` 包装已在 **PR #383** 中移除。

- **必填根字段：** `version`、`name`、`datasets`
- **选填根字段：** `description`、`ai_context`、`relationships`、`metrics`、`nonportable_extensions`

### 完整验证 YAML 示例（`ecommerce_analytics`）

以下示例直接取自 `core-spec/spec.md`，展示数据集作用域指标、跨表模型作用域指标、独立时间维度标记（`dimension.is_time`）、AI 语境同义词，以及隔离供应商属性的 `nonportable_extensions`：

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

### 严格的 `OSSIE_SQL_2026` 语义规则

语义漂移最隐蔽的根源之一是方言差异：一模一样的 SQL 文本在不同数仓引擎上会算出不同结果。`core-spec/expression_language.md` 因此明确钉死 **`OSSIE_SQL_2026`** 行为：

| 表达式／语法 | `OSSIE_SQL_2026` 规则 | 避免的常见数仓陷阱 |
| :--- | :--- | :--- |
| **`DATEDIFF`** | 计算日历／时间单位的 **边界跨越次数**（例如 `2026-12-31` 到 `2027-01-01` 计为 `1` 年）。 | 消除“实际经过时长”与“边界跨越”之间的差异。 |
| **`ROUND`** | 采用 **远离零的四舍五入（half away from zero）**（`2.5 → 3`、`-2.5 → -3`）。 | 避免与银行家舍入（四舍六入五成双）产生偏差。 |
| **`/`（除法）** | **真除法（true division）**：`5 / 2 = 2.5`。 | 杜绝旧式 SQL 方言常见的静默整数截断（`5 / 2 = 2`）。 |
| **`DAYOFWEEK`** | **ISO 8601**（国际日期时间标准）编号：`星期一 = 1` 至 `星期日 = 7`。 | 消除星期日被当作 `0` 或 `1` 的偏移错误。 |
| **`GREATEST` / `LEAST`** | 遵循 **SQL:2023 T054**：只要任一参数为 `NULL`，即返回 `NULL`。 | 统一各引擎对多参数比较是否忽略 `NULL` 的歧义。 |
| **窗口函数 `ORDER BY`** | `NULL` 默认视为 **最大值**（`ASC` 排最后；`DESC` 排最前）。 | 标准化跨引擎排名与累计计算的排序行为。 |

### 类型系统、指标作用域、元数据与扩展字段

- **10 种标准 `DataType`：** `String`、`Integer`、`Decimal`、`Float`、`Boolean`、`Date`、`Time`、`DateTime`、`DateTimeTz` 与 `Opaque`。关键设计在于 `dimension.is_time` 是 **独立的角色标志**，让字段“是否扮演时间维度”与底层物理存储类型脱钩。
- **数据集作用域 vs. 模型作用域指标：** 声明于 `dataset` 内的指标仅在单表内以裸字段名解析；声明于模型根层级的指标则通过关联跨越数据表，使用限定名称（如 `orders.amount`）并可通过 `AGG(dataset.metric)` 组合既有指标。
- **`extended_metadata`（非语义用户界面，User Interface, `UI` 提示）：** 不影响查询计算结果的界面呈现提示，包含 `group_labels`、`hidden`、`desired_direction`（如越高越好或越低越好）、`default_aggregation` 与 `default_time_granularity`。
- **`nonportable_extensions`：** 在 **PR #522** 中由 `custom_extensions` 更名而来，让“是否可移植”的预期一目了然。每条记录包含 `vendor_name` 字符串与结构化 JSON `data` 对象（例如 Snowflake 的 `warehouse: ANALYTICS_WH`），确保供应商专属设置能完整往返而不污染可移植核心。
- **`ai_context`：** 支持纯字符串或结构化对象（`instructions`、`synonyms`、`examples`），让 AI 助手与 text-to-SQL（自然语言转 SQL）智能体共用一致的领域词汇。

### 关键破坏性变更：`0.1.1` → `0.3.0.dev0`

| 方面 | `0.1.1`（2025 年 12 月） | `0.3.0.dev0`（2026 年 11 月） | 参考来源 |
| :--- | :--- | :--- | :--- |
| **文档根结构** | 包裹于顶层 `semantic_model:` 键底下。 | 扁平文档；每份 JSON/YAML 仅定义一个语义模型。 | PR #383 |
| **供应商扩展** | 字段名称为 `custom_extensions`。 | 更名为 `nonportable_extensions`（`vendor_name` + JSON `data`）。 | PR #522 |
| **版本号** | `0.1.1` 孵化前编号。 | 调整为 `0.3.0.dev0`，目标 `0.3.0-incubating`。 | PR #691 |
| **表达式方言** | 较宽松的 SQL 表达式指引。 | 明文规范 `OSSIE_SQL_2026`（除法、舍入、ISO 8601 `DAYOFWEEK`、`T054`）。 | `expression_language.md` |
| **时间维度角色** | 与数据类型假设耦合较紧。 | 拆分为独立布尔标志 `dimension.is_time`。 | `spec.md` |

### 内置工程工具（`apache/ossie`）

主仓库不只有文字规范，还附带四个实用的工程目录：
- **`python/`** — 基于 **Pydantic v2** 的参考 SDK，供程序化解析、验证与生成 Ossie 模型。
- **`validation/`** — 结构与语义验证工具，可提前拦截断裂关联、无效 `DataType` 与作用域错误。
- **`compliance/`** — 合规测试资产，用于验证 `OSSIE_SQL_2026` 与规范不变量。
- **`examples/`** — 端到端参考模型，包含 **Transaction Processing Performance Council Decision Support（`TPC-DS`）**、**Flights** 与 **SAP Business Partner（`SAP BP`）**。

---

## 4. `apache/ossie-converters`：35 个项目组成的枢纽辐射生态

规范再好，若真实平台无法无损交换模型，也只是一纸空谈。伴随仓库 **`apache/ossie-converters`** 正是整合枢纽，围绕核心 Ossie Schema 组织了 **35 个已注册的转换器项目**。

<figure class="mfig-figure"><img src="/images/apache-ossie/ossie-hub-spoke-converters.svg" alt="枢纽辐射架构图，中央为 Apache Ossie Core Spec，外围环绕 35 个横跨云端数仓、BI 平台、语义层、目录与本体论标准的转换器" width="960" height="480" loading="lazy" /><figcaption class="mfig-caption">FIG 04 // <code>apache/ossie-converters</code> 的枢纽辐射拓扑：35 个注册项目在各家原生领域特定语言（Domain-Specific Language, DSL）与 Apache Ossie YAML/JSON 之间互转，取代昂贵的 $N \times (N - 1)$ 两两桥接。</figcaption></figure>

<figure class="mfig-figure"><img src="/images/apache-ossie/ossie-converters-repo.avif" alt="apache/ossie-converters GitHub 仓库截图，展示注册转换器项目与 interop 测试架构" width="1200" height="750" loading="lazy" /><figcaption class="mfig-caption">FIG 05 // <code>apache/ossie-converters</code> 仓库集中管理社区转换器与自动化 <code>interop/</code> 评级套件。来源：<a href="https://github.com/apache/ossie-converters" target="_blank" rel="noopener noreferrer">github.com/apache/ossie-converters</a>。</figcaption></figure>

### 转换器分类总览

| 类别 | 代表性注册平台与标准 |
| :--- | :--- |
| **云端数据仓库与湖仓** | Snowflake、Databricks、BigQuery、Polaris |
| **转换与语义建模层** | dbt、Cube、Honeydew、RelationalAI、SLayer |
| **BI 与分析套件** | Microsoft Power BI + Fabric **数据分析表达式（Data Analysis Expressions, `DAX`）**、Tableau、ThoughtSpot、Salesforce、Omni、Sigma、GoodData、Holistics、Lightdash、Hex、Wisdom、Celonis、OrionBelt |
| **数据目录、治理与 AI 平台** | Atlan、Ataccama、Palantir、NVIDIA Auto Ontology |
| **本体论与语义网标准** | **Web 本体语言（Web Ontology Language, `OWL`）**、**资源描述框架模式（Resource Description Framework Schema, `RDFS`）**、**形状约束语言（Shapes Constraint Language, `SHACL`）**、**链接数据建模语言（Linked Data Modeling Language, `LinkML`）**、Solid |

### 实务能力边界与限制

目前并非每个转换器都能做到完全无损的双向往返，官方仓库对此相当诚实透明：

- **双向 vs. 仅导出（Export-Only）：** 部分转换器支持完整导入与导出，但例如 **BigQuery Looker 建模语言（Looker Modeling Language, `LookML`）** 与 **Hex** 目前仅支持单向导出。
- **Snowflake 方言边界：** Snowflake 的 **Cortex Analyst YAML** 与 **Apache Ossie YAML** 拥有不同的根结构与 AI 提示摆放位置，转换器必须显式映射两者，而非视为同一格式。
- **Holistics 编译器限制：** **Holistics 分析建模语言（Analytics Modeling Language, `AML`）** 转换器在映射衍生表达式时，需留意 AML 编译器的行为限制。
- **运行时工具链依赖：** 转换 **Salesforce** 语义模型需要 **Java 21** 与 **Apache Maven**，并非纯 Python 环境。
- **在线目录依赖：** **Ataccama** 与 **Polaris** 等治理目录整合依赖实时在线的目录服务，在离线 **持续集成（Continuous Integration, `CI`）** 环境中会标记为跳过。

### 运行 `interop/` 合规与评级工具

为了量化真实的往返保真度，`apache/ossie-converters` 在 `interop/` 目录（详见 `interop/README.md`）提供以 **`uv`**（高性能 Python 包与项目管理工具）管理的自动化 **命令行界面（Command-Line Interface, `CLI`）** 测试框架：

```bash
# 获取包含各转换器实现的 Git 子模块（git submodule）
git submodule update --init

# 安装 interop 工具锁定的依赖包
uv sync

# 运行互通性测试与评级套件
uv run python -m interop
```

每次转换测试会以 **评级层级（Grading Tiers：`A`、`B`、`C`）** 搭配五种明确状态标签回报，杜绝模糊不清的“支持”宣称：

| 状态标签 | 含义 |
| :--- | :--- |
| **`OK`** | 模型成功转换并完成往返，保持完整语义保真度。 |
| **`LOSSY`** | 转换成功，但部分字段、表达式或提示在过程中降级或丢失。 |
| **`EMPTY`** | 程序未崩溃但输出为空，不含可用的语义定义。 |
| **`FAIL`** | 转换抛出错误，或未通过 Ossie Schema 验证。 |
| **`SKIP`** | 测试被跳过（例如缺少在线凭证、外部目录服务或对应运行时环境）。 |

*（提醒：在 Windows 上编辑或检查转换测试文件时，请统一使用不含 **字节顺序标记（Byte Order Mark, `BOM`）** 的 **UTF-8**（Unicode 8 位编码），以确保 Python 与 Java 工具链解析一致。）*

---

## 5. 治理模式、工作组与生态现状

身为 **ASF 孵化器** 项目，Apache Ossie 遵循“Apache 之道（The Apache Way）”：工作组专注于 **公开技术讨论**，正式决策则一律在公开的 `dev@` 邮件列表上完成。根据 `ossie.apache.org/community/`，除了每月社区会议外，目前共有四个活跃领域工作组：

| 工作组 | 讨论焦点 | 会议频率（`PST`，太平洋标准时间） |
| :--- | :--- | :--- |
| **Metrics and Querying Working Group** | 可移植模型表达、指标表达式与查询语义 | 每隔周三 · 9:00am / 4:00pm PST |
| **Catalog Integration Working Group** | 串接 Apache Ossie 模型与数据目录、治理平台 | 每月 24 日 · 9:30–10:30am PST |
| **Ontology Representation Working Group** | 将 Ossie 概念映射到正式本体论标准（IRI、OWL、RDFS、SHACL） | 每两周周二 · 10:00–10:30am PST |
| **Financial Services Working Group** | 建立金融服务领域的概念互通性语义 | 每月第一个周三 · 9:00–10:00am PST |

<figure class="mfig-figure"><img src="/images/apache-ossie/ossie-ecosystem.avif" alt="ossie.apache.org 生态页面截图，展示 87 个支持 Apache Ossie (incubating) 的合作伙伴标志" width="1200" height="958" loading="lazy" /><figcaption class="mfig-caption">FIG 06 // 生态展示墙列出 87 个合作伙伴标志，横跨云端数仓、BI 厂商、AI 实验室、治理目录与企业采用者。来源：<a href="https://ossie.apache.org/ecosystem/" target="_blank" rel="noopener noreferrer">ossie.apache.org/ecosystem</a>。</figcaption></figure>

生态页面（`ossie.apache.org/ecosystem/`）目前已列出 **87 个合作伙伴标志**，涵盖 **Snowflake**、**Salesforce**、**dbt Labs**、**Databricks**、**Microsoft**、**Oracle**、**ServiceNow**、**Nvidia**、**Mistral AI**、**JetBrains** 与 **BlackRock**——对于一个刚满周年的规范来说，联盟广度相当罕见。

### 务实的工程评估

在把 Apache Ossie 导入生产环境管线前，请先记住三个务实提醒：

1. **仍在 `0.3.0-incubating` 之前的演进期：** 活跃的破坏性变更（`PR #383`、`PR #522`、`PR #691`）代表社区正快速收敛，但下游团队应锁定明确规范版本，切勿盲目追踪 `main`。
2. **上层规范仍处于草案阶段：** Layer 1（`spec.md` + `expression_language.md`）是目前最稳固的基础；Layer 2（`relational_semantics.md`）、Layer 3（`wide_table_semantics.md`）与 Layer 4（`ontology.md`）仍在持续草案修订中。
3. **尚未公布供应商运行时性能基准：** Apache Ossie 专注于发布 **合规性与互通性评级**，而非各数仓的查询延迟或运行成本基准测试。它承诺的是 **正确且可移植的语义**——执行速度仍取决于目标引擎本身。

---

## 总结

Apache Ossie (incubating) 在不强迫企业“推倒重来”的前提下，直指数据工程最古老的协作痛点。通过 **扁平且严格的 Layer 1 核心规范（`OSSIE_SQL_2026`）**、**奠基于 *Measures in SQL* 的 Layer 2 查询模型**、**清晰区分可移植语义与 `nonportable_extensions` 的设计**，以及 **涵盖 35 个转换器的自动化 `interop/` 评级工具**，它为 BI 团队、数据架构师与 AI 智能体开发者提供了一条真正可行、告别语义漂移的开放道路。

<p class="mfig-source-note"><strong>完整官方参考链接：</strong> <a href="https://ossie.apache.org/" target="_blank" rel="noopener noreferrer">ossie.apache.org</a> · <a href="https://ossie.apache.org/ecosystem/" target="_blank" rel="noopener noreferrer">Ecosystem</a> · <a href="https://ossie.apache.org/community/" target="_blank" rel="noopener noreferrer">Community &amp; Working Groups</a> · <a href="https://ossie.apache.org/updates/" target="_blank" rel="noopener noreferrer">Updates</a> · <a href="https://github.com/apache/ossie" target="_blank" rel="noopener noreferrer">apache/ossie</a> · <a href="https://github.com/apache/ossie/blob/main/core-spec/spec.md" target="_blank" rel="noopener noreferrer">core-spec/spec.md</a> · <a href="https://github.com/apache/ossie/blob/main/core-spec/spec_layers.md" target="_blank" rel="noopener noreferrer">core-spec/spec_layers.md</a> · <a href="https://github.com/apache/ossie/blob/main/core-spec/expression_language.md" target="_blank" rel="noopener noreferrer">core-spec/expression_language.md</a> · <a href="https://github.com/apache/ossie/blob/main/core-spec/relational_semantics.md" target="_blank" rel="noopener noreferrer">core-spec/relational_semantics.md</a> · <a href="https://github.com/apache/ossie/blob/main/core-spec/wide_table_semantics.md" target="_blank" rel="noopener noreferrer">core-spec/wide_table_semantics.md</a> · <a href="https://github.com/apache/ossie/blob/main/ontology/ontology.md" target="_blank" rel="noopener noreferrer">ontology/ontology.md</a> · <a href="https://github.com/apache/ossie-converters" target="_blank" rel="noopener noreferrer">apache/ossie-converters</a> · <a href="https://github.com/apache/ossie-converters/blob/main/interop/README.md" target="_blank" rel="noopener noreferrer">interop/README.md</a> · <a href="https://arxiv.org/abs/2406.00251" target="_blank" rel="noopener noreferrer">Measures in SQL (arXiv:2406.00251)</a></p>
