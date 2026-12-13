---
title: "Open Knowledge Format (OKF) v0.3 深度解析：纯 Markdown、信任分级与 AI Agent 的可认证计算"
description: "深入解析开放知识格式 Open Knowledge Format (OKF v0.3)：如何将 LLM-wiki 模式标准化为可移植的 Markdown + YAML 知识包、通过 provenance 与信任分级治理 Agent 知识库、以 Attested Computation 锁定关键数值计算，并对比 OKF 与 llms.txt、RAG 及 Agent Skills 的分工。"
pubDate: 2026-12-12T20:39:12+01:00
category: "AI"
tags: ["Open Knowledge Format", "OKF", "AI Agents", "Markdown", "Knowledge Graph", "Data Analytics", "Agent Skills"]
keywords: ["Open Knowledge Format", "OKF v0.3", "LLM-wiki 模式", "YAML frontmatter 知识包", "可认证计算 Attested Computation", "OKF 信任分级", "llms.txt 与 RAG 对比", "okf-generate okf-consume Agent Skills"]
featured: false
author: "Alex.Hsiao"
readTime: "12 min read"
cardImage: ./cover.webp
cardImageAlt: "Open Knowledge Format (OKF v0.3) 文章封面：结合 OK 标志、Google Cloud Data Analytics 视觉与官方 OKF 知识包图谱可视化器预览"
---

# Open Knowledge Format (OKF) v0.3 深度解析：纯 Markdown、信任分级与 AI Agent 的可认证计算

每个引入 AI Agent 的工程团队都会撞上同一堵上下文高墙：组织内的隐性知识——例如某张营收表为何按日分片、财务团队真正签核的 BigQuery SQL 定义是什么、或哪份 Runbook 早已过期——往往散落在仪表板、Slack 讨论串与封闭的元数据 API 之中。由 Google Cloud 于 2026 年 6 月首次推出、并在 2026 年 11 月演进为独立且中立的 **v0.3** 规范，**Open Knowledge Format（OKF）** 将社区兴起的 **“LLM-wiki”模式**正式化为极简且可移植的标准：一个由纯 Markdown 文件与 YAML frontmatter 组成的目录，让人类与 AI Agent 都能直接阅读、在 Git 中进行 diff 审查，且不依赖任何专有 SDK。

<p class="mfig-source-note"><span class="mfig-source-label">原文与规范来源</span> <a href="https://github.com/open-knowledge-format/open-knowledge-format" target="_blank" rel="noopener noreferrer">open-knowledge-format/open-knowledge-format (GitHub)</a> · <a href="https://github.com/GoogleCloudPlatform/open-knowledge-format" target="_blank" rel="noopener noreferrer">GoogleCloudPlatform/open-knowledge-format (GitHub)</a> · <a href="https://github.com/open-knowledge-format/open-knowledge-format/blob/main/SPEC.md" target="_blank" rel="noopener noreferrer">Open Knowledge Format v0.3 Specification (SPEC.md)</a> · <a href="https://okf.md/" target="_blank" rel="noopener noreferrer">OKF — The Markdown Spec for Humans and AI Agents (okf.md)</a> · <a href="https://cloud.google.com/blog/products/data-analytics/how-the-open-knowledge-format-can-improve-data-sharing" target="_blank" rel="noopener noreferrer">How the Open Knowledge Format can improve data sharing (Google Cloud Blog)</a> · <a href="https://cloud.google.com/blog/products/data-analytics/introducing-okf-v0-3" target="_blank" rel="noopener noreferrer">Introducing OKF v0.3 (Google Cloud Blog)</a></p>

---

## 1. 为何需要 OKF：将“LLM-Wiki”模式标准化

2026 年起，越来越多工程团队开始维护“LLM-wiki”——一个由相互链接的 Markdown 笔记组成的文件夹，让 AI Agent 与代码库同步阅读并持续更新。然而，随手整理的 Markdown 文件夹在个人开发时很顺手，一旦进入多 Agent 与跨团队协作的企业环境就会迅速失灵。纯 Markdown 无法回答五个核心治理问题：

1. **来源追溯（Provenance）：** 这段描述出自哪里？原始来源目前是否仍活跃且具权威性？
2. **信任程度（Trust）：** 这份文档是昨天由 LLM 自动生成、经夜间调度确认，还是由人类负责人亲自复核过？
3. **时效性（Freshness）：** 这项定义是否仍在预期的复核周期内？
4. **生命周期（Lifecycle）：** 这个概念目前是 `draft`、`stable` 还是 `deprecated`？若是后者，由哪份文档取代？
5. **计算认证（Attestation）：** 当 Agent 回报“毛利率”这类关键数字时，它究竟是执行了核准的查询，还是自己编写了一段 SQL？

<figure class="fig">
  <img src="/images/open-knowledge-format/fig01-okf-md-hub.avif" alt="okf.md 规格网站首页画面，展示由 index.md 与 YAML frontmatter Markdown 文件组成的极简知识包结构" width="1200" height="750" loading="lazy" />
  <figcaption>图 1 — OKF 社区规范中心（<a href="https://okf.md/" target="_blank" rel="noopener noreferrer">okf.md</a>）展示的核心设计：以 <code>index.md</code> 作为入口，搭配带有类型标记 YAML frontmatter 的纯 Markdown 概念文档。</figcaption>
</figure>

### OKF 与 `llms.txt` 及传统向量 RAG 的差异

OKF 并不是要取代向量检索或 `llms.txt`，而是补齐介于原始文本切片与僵化元数据目录之间的**“可策展、可读且具结构”知识层**：

| 对比维度 | `llms.txt` | 传统向量 RAG | Open Knowledge Format (OKF v0.3) |
| :--- | :--- | :--- | :--- |
| **基本单元** | 单个根目录索引文件，指向扁平文档 | 固定长度的文本切片（Chunks）+ 向量 | **知识包（Knowledge Bundle）**（层级式 `.md` + YAML 目录树） |
| **导航与检索** | 网站根目录的扁平链接清单 | Top-$k$ 语义相似度搜索 | 通过 `index.md` **渐进式披露** + 有向概念链接图 |
| **来源与信任** | 无标准化机制 | 仅保留切片所属文档 ID | 每个来源附带可信度信号、`generated`、`verified` 与 **3 级信任层** |
| **过期与生命周期** | 无 | 依赖重建索引调度（对消费端不透明） | 明确的 `status`、`superseded_by` 与 UTC `stale_after` 时间戳 |
| **数值计算** | 超出范围 | 由 LLM 根据检索文本自由生成 SQL/代码 | **Attested Computation** 契约 + 确定性验证器（无 LLM） |
| **版本控制** | 单个文件 | 向量数据库状态不透明 | 原生 **Git** 工作流（`diff`、`blame`、PR 审查、`log.md`） |

---

## 2. 知识包结构、保留文件名与路径解析规则

一个 OKF **知识包（Knowledge Bundle）** 就是一个自包含的目录树。任何能读取文件的工具——`cat`、`git clone`、Obsidian、MkDocs 或 AI 编程 Agent——都能直接读取与解析。

<figure class="fig">
  <img src="/images/open-knowledge-format/fig03-okf-bundle-graph.svg" alt="OKF v0.3 知识包目录树、双轨路径解析规则与有向概念图的单色编辑风格架构图" width="960" height="540" loading="lazy" />
  <figcaption>图 2 — OKF v0.3 知识包结构（§3）、双轨路径解析规则（§6）与有向概念图（§6.4）：串联指标、可认证计算、政策文档与确定性验证器资产。</figcaption>
</figure>

### 概念（Concepts）、资产（Assets）与保留文件

OKF v0.3（§3.1–3.2）明确定义了文件分类边界，让知识包能与常规项目文档（`README.md`、`AGENTS.md`、`SKILL.md`）和平共存：

- **概念（Concept）：** 位于知识包根目录内、非保留文件名、且 YAML frontmatter 中包含非空 `type` 字段的 `.md` 文件。其 **Concept ID** 即为去掉 `.md` 后的相对路径（例如 `computations/revenue`）。
- **非概念 Markdown：** 缺少 frontmatter 或缺少 `type` 的 `.md` 文件（如 `README.md`、`CONTRIBUTING.md`）会被消费端安全跳过，不影响合规性。
- **资产（Asset）：** 所有非 `.md` 结尾的文件（图片、`.py` 验证脚本、`.sql` 查询文件）。资产可被概念链接或引用，但本身不是概念。
- **点开头路径：** 以 `.` 开头的文件或目录（如 `.git/`）不属于知识包的一部分。
- **保留文件名（`index.md` 与 `log.md`）：**
  - `index.md`：支持各层目录的**渐进式披露（Progressive Disclosure）**，让 Agent 先浏览目录摘要再决定打开哪些文档。只有**知识包根目录的 `index.md`** 可带有 frontmatter（`okf_version: "0.3"`、`title`、`description`、`license`），方便拥有多个知识包的 Agent 通过 `description` 挑选目标。
  - `log.md`：无 frontmatter 的时间序变更记录，按 ISO 8601 `YYYY-MM-DD` 标题分组（最新日期置顶）。

### 双轨路径解析与沙盒防护（§6）

在 v0.3 中，正文的 Markdown 链接（`[text](target)`）与 YAML 路径字段（`resource`、`sources[].resource`、`computation`、`executor.resource`、`attester.resource`、`superseded_by`）遵循完全一致的解析规则：

1. **包含 URI Scheme（`https://...`）：** 视为外部 URL，消费端**绝不可**尝试从本地文件系统读取。
2. **以 `/` 开头（`/references/attesters/sql-equality.py`）：** 从**知识包根目录**解析——最适合用于 YAML 路径字段。
3. **非 `/` 开头（`../tables/orders.md`）：** 从**当前文件所在目录**解析——最适合用于正文 Markdown 链接，让 GitHub 与 Obsidian 都能原生点击跳转。

若解析后的路径（包含通过符号链接）超出知识包根目录，合规的消费端**必须**拒绝读取。相对地，OKF 明确允许**断裂链接（Broken Links）**：指向尚未撰写的文档代表已知的知识缺口，而非语法错误。

---

## 3. 概念 Frontmatter：极简核心与可扩展治理

一个概念唯一必填的 frontmatter 字段只有 `type`（自由字符串，例如 `BigQuery Table`、`Metric`、`Playbook` 或 `Attested Computation`）。其余字段均为选填，且消费端必须保留未知的扩展字段（规范建议自定义字段以 `x-<producer>-<name>` 命名）。

```yaml
---
type: BigQuery Table
title: Customer Orders
description: One row per completed customer order across all channels.
resource: https://console.cloud.google.com/bigquery?p=acme&d=sales&t=orders
tags: [sales, orders, revenue]
status: stable
stale_after: "2026-12-31T00:00:00Z"
generated: { by: "reference_agent/gemini-2.5-pro", at: "2026-06-20T22:53:05Z" }
verified:
  - { by: "human:ahormati", at: "2026-06-25T09:00:00Z" }
  - { by: "process:finance-nightly", at: "2026-06-26T02:00:00Z" }
sources:
  - id: ga4-schema
    resource: https://developers.google.com/analytics/bigquery/export-schema
    title: GA4 BigQuery Export schema
    author: "team:ga4-docs"
    usage_count: 5000
    last_modified: "2026-05-30T00:00:00Z"
usage_window: { from: "2026-06-01T00:00:00Z", to: "2026-06-30T00:00:00Z" }
---
```

### 来源追溯与逐项主张归因（§5.1）

OKF 刻意不在 frontmatter 存储主观的“置信度分数”（因为分数跨工具不具可移植性且容易过时），而是在每个 `sources` 条目上记录**客观可信度信号**：`author`（遵循 actor 命名规范）、搭配 `usage_window` 的 `usage_count`（衡量活跃度与量级），以及 `last_modified`。在正文中，特定论述通过对应 `sources[].id` 的具名脚注（`[^ga4-schema]`）进行归因——避免使用位置索引（如 `sources[0]`），以免 Agent 重排列表顺序时静默出错。

---

## 4. 信任分级、生命周期与可认证计算（Attested Computations）

当 AI Agent 持续改写知识库时，**“谁写了这份文档”**与**“谁确认了这份文档”**会快速产生落差。OKF 将此治理需求拆分为两套互补机制：静态的**文档信任分级**与运行期的**可认证计算**。

<figure class="fig">
  <img src="/images/open-knowledge-format/fig04-okf-trust-attestation.svg" alt="OKF v0.3 信任分级计算与可认证计算运行期闸门的双轨单色架构图" width="960" height="520" loading="lazy" />
  <figcaption>图 3 — OKF v0.3 将定义层的缓慢信任分级（§5.2–5.5）与运行期的逐次确定性认证（§10.2–10.6）明确分离，且验证器（Attester）中严禁使用 LLM。</figcaption>
</figure>

### 消费端如何推导信任分级（§5.3, §7）

`verified[]` 中的验证事件，唯有当其 `at` 时间戳（RFC 3339 格式）大于或等于 `generated.at` 时才算**有效（Current）**。一旦 Agent 在人类复核后重新修改了概念内容，先前的 `human:` 验证就会退回历史记录，不再计为当前有效验证。消费端依当前有效事件推导三种信任分级：

- **`human-reviewed`：** 至少有一条来自 `human:<id>` 的当前有效验证事件。
- **`machine-confirmed`：** 存在当前有效验证事件，但仅来自非人类 actor（`process:<id>`、`team:<id>` 或 `<producer>/<version>`）。请注意，规范刻意将 `team:` 归类为 `machine-confirmed`，因为团队名称无法指出实际负责审查的个人。
- **`unverified`：** 没有当前有效的验证事件（文档仍可被消费——信任分级是提示信号，而非访问控制）。

搭配生命周期字段 `status`（`draft | stable | deprecated`，默认为 `stable`）与绝对 UTC 过期时间 `stale_after`（当 `now >= stale_after` 时触发复核警告），消费端遇到冲突时能按确定性顺序裁决：**现行状态 > 较高信任分级 > 未过期 > 最新 `generated.at`**。

### 可认证计算（Attested Computations）：不信任 Agent 自写 SQL 的数值闸门（§10）

对于量化指标而言，仅靠文字定义远远不够。`type: Attested Computation` 概念将**核准的查询**（内嵌于 `# Computation` 区块或指向外部 `computation` 文件）与带类型的 `parameters`、`executor`（`resource` + 预期的 `receipt` 字段）及确定性的 `attester` 脚本（不含 LLM）绑定在一起：

1. **参数化（Parameterize）：** Agent **只能**填入声明好的参数值（例如 `year: 2026`），**严禁**修改或重写 SQL。
2. **执行（Execute）：** 执行器依照 `executor.resource` 执行查询，并返回包含关键证据的 `receipt`（例如 `[job_id, executed_sql, result]`）。
3. **认证与闸门（Attest & Gate）：** 消费端在本地对 `receipt` 执行 `attester.resource`。验证器独立将核准 SQL 与声称参数重新绑定、比对实际执行的 `executed_sql`，并按 `job_id` 直接核对权威结果。若返回 `{ ok: false }`，消费端**必须隐藏该数值**并显示失败原因。

<figure class="fig">
  <img src="/images/open-knowledge-format/fig02-okf-acme-viz.avif" alt="官方 OKF 知识包可视化器展示 acme_retail 示例，呈现力导向知识图谱与右侧 Attested Computation 的 human reviewed 标签、过期时间与 BigQuery SQL" width="1200" height="750" loading="lazy" />
  <figcaption>图 4 — 官方 OKF 知识包可视化器（<code>reference_agent visualize</code>）渲染 <code>bundles/acme_retail</code> 的实景：左侧为有向概念图，右侧显示 <code>Attested Computation</code> 契约、<code>stable</code>、<code>human reviewed</code>、<code>stale after</code>、<code>Sources</code> 与核准 SQL。来源：<a href="https://github.com/open-knowledge-format/open-knowledge-format/tree/main/bundles/acme_retail" target="_blank" rel="noopener noreferrer">bundles/acme_retail</a>。</figcaption>
</figure>

---

## 5. 工具链、参考实现 Agent 与官方 Agent Skills

`open-knowledge-format/open-knowledge-format` 仓库同时提供了概念验证的**参考流水线**与两个可移植 **Agent Skills**（遵循 `agentskills.io` 标准），任何编程 Agent 都能立即安装使用：

- **Reference Agent（`src/reference_agent`）：** 两阶段 Python 生产者，第一阶段提取 BigQuery 数据集与数据表结构（`--source bq`），第二阶段通过受限域名与页数上限的网页爬虫（`--web-seed-file`、`--web-max-pages`、`--web-allowed-host`）补充概念文档；另附 `visualize` 命令可将任何知识包编译为单文件独立运行的 `viz.html`（基于 Cytoscape.js 与 `marked`）。
- **官方 `okf-generate` Skill（[`skills/okf-generate/SKILL.md`](https://github.com/open-knowledge-format/open-knowledge-format/blob/main/skills/okf-generate/SKILL.md)）：** 引导 Agent 创建、迁移与验证知识包（`scripts/validate.py`），强制规范：绝不凭空捏造无来源的事实、绝不伪造 `human:` 验证记录、绝不自行编写未经核准的 `Attested Computation` 查询。
- **官方 `okf-consume` Skill（[`skills/okf-consume/SKILL.md`](https://github.com/open-knowledge-format/open-knowledge-format/blob/main/skills/okf-consume/SKILL.md)）：** 引导 Agent 通过 `scripts/scan.py` 或 `index.md` 渐进式扫描知识包、按信任分级与时效性解决冲突、在不改动 SQL 的前提下执行可认证计算，并在每次回答附上对应 `sources[].id` 脚注引用。

你可以直接在 Claude Code、Codex CLI 或 Antigravity CLI 安装 OKF Skills 插件：

```sh
# Antigravity CLI (1.3.2+)
agy plugin install https://github.com/open-knowledge-format/open-knowledge-format

# Claude Code
/plugin marketplace add open-knowledge-format/open-knowledge-format
/plugin install okf@open-knowledge-format

# Codex CLI
codex plugin marketplace add open-knowledge-format/open-knowledge-format
codex plugin add okf@open-knowledge-format
```

---

## 6. 给工程团队的三个关键启示

1. **极简格式本身就是最强的分发优势：** 选择 UTF-8 CommonMark 搭配 YAML 1.2、不绑定任何强制运行环境或中央注册表，让 OKF 知识包天然享有 Git diff、PR 审查、静态托管与零适配器的 LLM 可读性。
2. **将“撰写者”与“验证者”彻底解耦：** 当 Agent 持续维护知识库时，只要 `generated.at` 更新就自动让旧的 `verified[]` 失效，能有效防止未经复核的 LLM 改写继续披着 `human-reviewed` 的外衣误导下游。
3. **以确定性闸门守住量化数值：** 通过 `Attested Computation` 限制 Agent 仅能填入参数、并由无 LLM 的确定性验证器核对执行回执，是在自然语言灵活性与企业级可审计数据之间取得平衡的务实解法。

<p class="mfig-source-note"><span class="mfig-source-label">主要参考链接</span> <a href="https://github.com/open-knowledge-format/open-knowledge-format" target="_blank" rel="noopener noreferrer">open-knowledge-format/open-knowledge-format (GitHub)</a> · <a href="https://github.com/GoogleCloudPlatform/open-knowledge-format" target="_blank" rel="noopener noreferrer">GoogleCloudPlatform/open-knowledge-format (GitHub)</a> · <a href="https://github.com/open-knowledge-format/open-knowledge-format/blob/main/SPEC.md" target="_blank" rel="noopener noreferrer">SPEC.md (OKF v0.3)</a> · <a href="https://okf.md/" target="_blank" rel="noopener noreferrer">okf.md</a> · <a href="https://cloud.google.com/blog/products/data-analytics/how-the-open-knowledge-format-can-improve-data-sharing" target="_blank" rel="noopener noreferrer">How the Open Knowledge Format can improve data sharing</a> · <a href="https://cloud.google.com/blog/products/data-analytics/introducing-okf-v0-3" target="_blank" rel="noopener noreferrer">Introducing OKF v0.3</a> · <a href="https://github.com/open-knowledge-format/open-knowledge-format/blob/main/skills/okf-generate/SKILL.md" target="_blank" rel="noopener noreferrer">okf-generate/SKILL.md</a> · <a href="https://github.com/open-knowledge-format/open-knowledge-format/blob/main/skills/okf-consume/SKILL.md" target="_blank" rel="noopener noreferrer">okf-consume/SKILL.md</a></p>
