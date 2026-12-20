---
title: "Hindsight 深度解析：构建具备 Retain、Recall 与 Reflect 能力的 AI 智能体记忆系统"
description: "深入剖析 Hindsight（v1.3.3，原 vectorize-io/hindsight）——MIT 许可的 AI 智能体记忆基础设施，涵盖四层记忆数据模型、TEMPR 四策略并行检索、Decision Models（hs-decide-1-flash）、PostgreSQL/pgvector 存储引擎，以及经验证的 LongMemEval、LoCoMo、AMB 与 BEAM 基准测试。"
pubDate: 2026-12-20T12:00:00+01:00
category: "AI"
tags: ["Hindsight", "Agent Memory", "AI Agents", "RAG", "PostgreSQL", "pgvector", "TEMPR", "MCP", "LLM", "Knowledge Graph", "Benchmarks", "Decision Models"]
keywords: ["Hindsight", "hindsightai", "vectorize-io", "AI 智能体记忆", "Hindsight is 20/20", "TEMPR 检索", "Retain Recall Reflect", "LongMemEval", "LoCoMo", "BEAM 基准测试", "Agent Memory Benchmark", "pgvector", "PostgreSQL 智能体记忆", "pg0", "Memlake", "hs-decide-1-flash", "hs-rerank-1", "hs-embed-1", "hs-date-1", "Reciprocal Rank Fusion", "BM25", "HNSW", "Cross-Encoder 重排序", "Memory Banks", "Observations", "Mental Models", "Knowledge Pages", "Memory Defense", "MCP 服务器", "LLM 长期记忆"]
featured: true
author: "Alex.Hsiao"
readTime: "22 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "Hindsight 编辑封面图，呈现结合 Retain、Recall 与 Reflect 的 AI 智能体记忆架构"
---

# Hindsight 深度解析：构建具备 Retain、Recall 与 Reflect 能力的 AI 智能体记忆系统

多数 AI 智能体（Agent）所谓的“长期记忆”，其实只是一种脆弱的连续性幻觉：不是把冗长对话记录硬塞进上下文窗口，就是通过基础 **RAG**（Retrieval-Augmented Generation，检索增强生成）将平面文本分片丢进向量数据库，指望几周后用户追问时，语义相似度刚好能捞到正确片段。**Hindsight**（[`hindsightai/hindsight`](https://github.com/hindsightai/hindsight)，于 2026 年 12 月 1 日发布 *“Vectorize is now Hindsight AI”* 品牌重塑前原名 `vectorize-io/hindsight`）明确拒绝这两种捷径。它奠基于论文 *Hindsight is 20/20: Building Agent Memory that Retains, Recalls, and Reflects*（arXiv `2512.12818v1`），将智能体记忆视为**可随时间演进的结构化推理基底**，并贯彻两项工程原则：**“在写入时一次把困难的工作做完（do the hard work once, when you write）”**以及**“保留事实，重建信念（keep the facts, rebuild the beliefs）”**。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://arxiv.org/abs/2512.12818" target="_blank" rel="noopener noreferrer">Hindsight is 20/20: Building Agent Memory that Retains, Recalls, and Reflects</a> (<a href="https://arxiv.org/pdf/2512.12818" target="_blank" rel="noopener noreferrer">PDF</a>) · <a href="https://github.com/hindsightai/hindsight" target="_blank" rel="noopener noreferrer">hindsightai/hindsight (GitHub)</a> · <a href="https://github.com/hindsightai/hindsight/releases/tag/v1.3.3" target="_blank" rel="noopener noreferrer">Release v1.3.3</a> · <a href="https://hindsight.ai/oss/" target="_blank" rel="noopener noreferrer">Hindsight OSS Docs</a> · <a href="https://hindsight.ai/blog/vectorize-is-now-hindsight-ai" target="_blank" rel="noopener noreferrer">Vectorize is now Hindsight AI</a> · <a href="https://hindsight.ai/oss/blog/2026/12/14/happy-birthday-hindsight" target="_blank" rel="noopener noreferrer">Happy Birthday Hindsight (1-Year Post)</a> · <a href="https://benchmarks.hindsight.ai/" target="_blank" rel="noopener noreferrer">Hindsight Benchmarks</a></p>

<figure class="mfig">
  <img src="/images/hindsight-agent-memory/hindsight-banner.avif" alt="Hindsight 官方横幅，呈现项目品牌与 AI 智能体长期记忆定位" loading="lazy" />
  <figcaption><strong>图 1 — Hindsight 官方横幅。</strong>原名 <code>vectorize-io/hindsight</code>，于 2026 年 12 月 1 日更名为 Hindsight AI，专注于 AI 智能体的结构化长期记忆（来源：<a href="https://github.com/hindsightai/hindsight" target="_blank" rel="noopener noreferrer"><code>hindsightai/hindsight</code></a>）。</figcaption>
</figure>

## 项目快照与首年增长轨迹

自 `2025-10-30` 创建仓库至 `2026-12-18` 发布 **`v1.3.3`**，Hindsight 已成长为生产环境中最受瞩目的开源智能体记忆引擎之一。在 2026 年 12 月 14 日的一周年回顾文章中，团队也披露了横跨 Python、TypeScript 与托管云端的采用数据。

| 指标 | 已验证数据 |
| :--- | :--- |
| **仓库** | [`hindsightai/hindsight`](https://github.com/hindsightai/hindsight)（原名 `vectorize-io/hindsight`） |
| **品牌重塑日期** | `2026-12-01` — *“Vectorize is now Hindsight AI”* |
| **许可协议** | **MIT License** |
| **主要技术栈** | Python（主力）、TypeScript、MDX、Rust、Shell、JS、CSS、Go |
| **创建日期／最新版本** | `2025-10-30` / **`v1.3.3`**（`2026-12-18`） |
| **GitHub 数据** | **75,124** stars · **9,282** forks · **183** open issues |
| **首年工程产出**（`2026-12-14`） | **289** 位贡献者 · **3,921** 个已合并 **PR**（Pull Request，拉取请求）· **81** 个版本发布 |
| **包与云端采用** | **PyPI**（Python Package Index）`hindsight-client` 近 30 天下载 **1,179,845** 次 · TypeScript 客户端累计下载 **1,296,736** 次 · **45,000+** 位 Hindsight Cloud 用户 |
| **核心论文** | *Hindsight is 20/20: Building Agent Memory that Retains, Recalls, and Reflects* — arXiv `2512.12818v1`（`2025-12-14`） |
| **论文作者** | Chris Latimer、Nicoló Boschi、Andrew Neeser、Chris Bartholomew、Gaurav Srivastava、Xuan Wang、Naren Ramakrishnan（Virginia Tech Sanghani Center for AI and Data Analytics） |

### 为何平面 RAG 难以胜任智能体记忆

传统 **RAG** 将每份文档或聊天消息视为彼此独立的静态文本分片（chunk）。这对不可变的参考手册十分有效，但面对有状态（stateful）的 AI 智能体时，会在四个环节迅速失效：

1. **缺乏信念演进机制：** 若用户换了工作或改变偏好，平面分片只会让相互矛盾的叙述并存，缺乏证据权重与整合流程。
2. **时间推理薄弱：** 纯向量相似度难以可靠区分*“上周二发生的事”*与*“我昨天才得知的事”*。
3. **对关系结构视而不见：** 实体关联与因果链需要图谱遍历（graph traversal），而非仅在孤立嵌入向量上计算余弦相似度。
4. **读取端推理成本过高：** 在查询当下把未经整理的原始记录塞给 **LLM**（Large Language Model，大语言模型），不仅浪费 Token，也会放大幻觉风险。

Hindsight 将整套架构翻转为三个核心动词——**`retain`**、**`recall`** 与 **`reflect`**——并严格区隔不可变的事实记录与经过综合提炼的信念。

<figure class="mfig">
  <img src="/images/hindsight-agent-memory/hindsight-overview.avif" alt="Hindsight 官方架构总览图，展示 Retain、Recall 与 Reflect 三大操作与结构化记忆库" loading="lazy" />
  <figcaption><strong>图 2 — Hindsight 官方架构总览。</strong>呈现 <code>retain</code>（写入时抽取与图谱索引）、<code>recall</code>（多策略检索）与 <code>reflect</code>（分层记忆上的智能体推理）之整体数据流（来源：<a href="https://hindsight.ai/oss/" target="_blank" rel="noopener noreferrer">Hindsight OSS 官方文档</a>）。</figcaption>
</figure>

---

## 记忆数据模型：隔离 Memory Bank 中的四层结构

在 Hindsight 中，每个租户、用户、项目或智能体角色都存放于各自隔离的 **Memory Bank**（记忆库）内。每个记忆库并非单一扁平向量表，而是划分为**四个明确层级**：

| 层级 | 标识符／产物 | 认知角色与可变性 |
| :--- | :--- | :--- |
| **1. World facts（世界事实）** | `world` | 关于人物、系统、环境与事件的客观第三方事实。一旦抽取完成即作为不可变的历史记录保存。 |
| **2. Experiences（智能体经历）** | `experience` | 智能体自身行动、观察或承诺的第一人称情景记忆。判定依据是**说话者身份，而非语法**——因此用户说*“我周五会部署”*会存为关于用户的 `world` 事实，只有智能体自身行为才属于 `experience`。 |
| **3. Observations（观察结论）** | 整合后的信念 | 由后台异步流程根据原始事实归纳而成的证据型信念。每条观察都会保留**原文引述（exact quotes）**与衡量佐证强度的 **`proof_count`**。当新事实流入时，系统会**精炼修正，而非静默覆盖**。 |
| **4. Mental Models & Pages（心智模型与知识页面）** | 常驻解答与活文档 Wiki | 针对常见问题在后台定期刷新的预计算解答，运行时查询仅需**一次普通数据库读取**。**Pages** 则将记忆库内容整理为可维护的 Markdown Wiki（兼容 **OKF**／Open Knowledge Format 等便携式 Markdown 工作流）。 |

> **术语演进（论文 vs. `v1.3.3`）：** 2025 年 12 月的 arXiv 论文（`2512.12818v1`）提出了世界事实、智能体经历、观察结论与观点／心智模型综合的原始分类法；演进至 `v1.3.3` 后，正式 **API**（Application Programming Interface，应用程序接口）与官方文档进一步将最上层具体化为 **Mental Models**（后台更新的常驻解答）与 **Pages**（由记忆库证据驱动的 Markdown Wiki 视图）。

<figure class="mfig">
  <img src="/images/hindsight-agent-memory/fig01-memory-taxonomy-and-cycle.zh-hans.svg" alt="单色编辑风格图解，呈现 Hindsight 隔离 Memory Bank 的四层记忆、双时间维度与四种知识图谱边缘" loading="lazy" />
  <figcaption><strong>图 3 — 记忆分类法、图谱边缘与写入周期。</strong>隔离的 Memory Bank 将不可变的 <code>world</code> 事实与按说话者区分的 <code>experience</code> 记录，与具备 <code>proof_count</code> 及原文引述的 <strong>Observations</strong> 和后台刷新的 <strong>Mental Models &amp; Pages</strong> 分层治理，并通过四种图谱连接与双时间轴串联。</figcaption>
</figure>

### 知识图谱连接与双时间维度

在 `retain` 写入阶段，事实不仅会生成嵌入向量，还会通过**四类图谱连接**编织为轻量级知识图谱：

- **实体连接（Entity links）：** 跨事实抽取并消歧后的共同实体（人物、服务、仓库、产品等）。
- **时间连接（Temporal links）：** 沿时间轴建立的先后顺序与邻近关系。
- **语义 kNN 连接（Semantic kNN links）：** **kNN**（k-Nearest Neighbors，k 近邻）向量边，即便没有重复关键词也能连接概念相近的事实。
- **因果连接（Causal links）：** 具有方向性的因果边（例如某次配置变更触发的服务中断）。

此外，每条记录都会同时记录**两个独立的时间维度**：

1. **事件时间（发生时间）：** 该事实或动作在真实世界实际发生的时间点。
2. **写入／学习时间（得知时间）：** 智能体接触并写入该条事实的时间点。

分离这两个时钟能彻底消除回顾性查询的歧义：智能体能清楚区分*“我们何时迁移计费服务？”*与*“你最早是什么时候听说迁移这件事？”*。

---

## 存储引擎架构

Hindsight 并未从零打造封闭的专有数据库，而是将开源引擎建立在 **PostgreSQL 15+** 与 **`pgvector` 0.5.0+** 之上——在单一数据库内同时享有 **ACID**（Atomicity、Consistency、Isolation、Durability，事务原子性／一致性／隔离性／持久性）保证、**HNSW**（Hierarchical Navigable Small World，分层可导航小世界图）近似最近邻向量索引、构建于 `tsvector` 上的 **GIN**（Generalized Inverted Index，广义倒排索引）全文检索、**JSONB**（二进制 JSON）结构化字段，以及用于多跳图谱遍历的**递归 CTE**（Common Table Expression，公用表表达式）。

| 存储方案 | 底层技术 | 核心特性与适用场景 |
| :--- | :--- | :--- |
| **PostgreSQL + `pgvector`** | PostgreSQL 15+、`pgvector` 0.5.0+（可搭配 **Citus** 水平分片） | 生产环境默认方案。整合 HNSW 向量检索、GIN/`tsvector`、JSONB、递归 CTE 图谱遍历与完整 ACID 保证。 |
| **内嵌式 `pg0`** | 本地自含 PostgreSQL，端口 **`5555`**（`~/.hindsight/pg0/`） | 零配置开发体验，适合本地 **CLI**（Command-Line Interface，命令行界面）、测试与 `HindsightServer` 内嵌模式。 |
| **可插拔 BM25 扩展** | `native`、`vchord`、`pg_textsearch`、`pgroonga`、`pg_search` | 在默认 **TF-IDF**（Term Frequency–Inverse Document Frequency，词频－逆文档频率）之外提供 **BM25**（Best Matching 25）词法评分；其中 `pg_search` 支持 **`jieba`**、**`chinese_compatible`** 与 **`ngram`** 等 **CJK**（中日韩）分词器。 |
| **Oracle AI Database 23ai** | Oracle 23ai 原生向量与关系引擎 | 适合已标准化于 Oracle 基础设施的企业级关系型部署。 |
| **Memlake（企业版）** | 定制 **Rust** 对象存储引擎 | 专为极致规模打造：直接在对象存储层支持 **1 亿条（100M）记忆、<100 ms** 检索延迟。 |

---

## 三大核心操作：Retain、Recall 与 Reflect

### 1. `retain` — 在写入当下完成重工

`retain` 接口负责接收对话、文档或多模态内容，并将其转译为结构化事实、图谱边缘与向量嵌入：

- **五种抽取模式：** 支持 **`concise`**（精简高信噪事实）、**`verbose`**（保留完整细节）、**`custom`**（领域自定义抽取规则）、**`verbatim`**（原句保留）以及 **`chunks`**（跳过 LLM 抽取的轻量原始分段）。
- **实验性切分：** `retain_chunking: "scan"` 提供针对长篇非结构化输入的扫描式分块器。
- **任务导向引导：** **`retain_mission`** 允许在记忆库层级指定抽取重点，让抽取器专注于该智能体最关键的领域知识。
- **多模态输入：** 支持 **`text` + base64 `image`**（二进制转文本编码图片）负载，可通过 `HINDSIGHT_API_VLM_MODEL` 指定 **VLM**（Vision-Language Model，视觉语言模型）进行解析。
- **Memory Defense（记忆防护）：** 内置安全扫描器，涵盖 **45 组机密密钥与 PII**（Personally Identifiable Information，个人身份信息）检测规则；若整批输入都被拦截，API 会采取失败关闭策略返回 **HTTP 422**（**HTTP**：超文本传输协议；`422` 表示无法处理的实体）。
- **异步整合：** 原始事实落盘后，后台整合器会将其与既有 **Observations** 比对（默认余弦相似度阈值 **`0.97`**），在不覆盖底层 `world`/`experience` 事实的前提下合并佐证引述、累加 `proof_count` 或精炼信念。

### 2. `recall` — TEMPR 四策略并行检索管线

当智能体需要提取证据时，`recall` 会启动 **TEMPR**（**Temporal Entity Memory Priming Retrieval**），**并行**执行四种互补检索策略，再经过融合、重排序、加权增强与 Token 预算截断。

<figure class="mfig">
  <img src="/images/hindsight-agent-memory/fig02-tempr-retrieval-pipeline.zh-hans.svg" alt="Hindsight TEMPR 检索管线单色流程图，呈现四条并行检索路径、RRF k=60 融合、Cross-Encoder 或 Decision Model 重排序、乘法加权与 Token 预算截断" loading="lazy" />
  <figcaption><strong>图 4 — TEMPR 四策略检索管线。</strong>四条并行路径（语义 HNSW、BM25/FTS、图谱遍历、时间模型 <code>hs-date-1</code>）汇入 <strong>RRF</strong>（<code>k=60</code>），接着可走 Cross-Encoder 重排序＋乘法加权，或由 <code>hs-decide-1-flash</code> 决策模型一次完成重排、剪枝与去重，最后按 Token 预算输出。</figcaption>
</figure>

#### 四条并行检索路径

1. **语义检索：** `pgvector` **HNSW** 近似最近邻搜索，**`ef_search`** 可调高至 **`1000`** 以换取高召回率。
2. **词法检索（BM25 / FTS）：** 结合 PostgreSQL GIN/`tsvector` **FTS**（Full-Text Search，全文检索）与可插拔 **BM25** 扩展（`native`、`vchord`、`pg_textsearch`、`pgroonga`、`pg_search`）。
3. **图谱遍历：** 沿知识图谱多跳扩展，候选分数定义为：

$$
\text{graph\_score} = \text{entity\_score} + \text{semantic\_score} + \text{causal\_score} \in [0, 3]
$$

   其中实体重叠分数通过双曲正切函数平滑饱和：

$$
\text{entity\_score} = \tanh(\text{shared\_entity\_count} \times 0.5)
$$

4. **时间检索：** 由轻量日期解析模型 **`hs-date-1`** 驱动，支持 **16 种语言**、延迟仅约 **~1 ms**，将自然语言时间表述对齐记忆库的双时间轴。

#### 四阶段后处理流程

- **阶段 1 — 倒数排名融合（RRF）：** 以标准 **RRF**（Reciprocal Rank Fusion，`k = 60`）直接合并四条排名清单，免去脆弱的跨引擎分数校准：

$$
\text{RRF}(d) = \sum_{s \in S} \frac{1}{60 + \text{rank}_s(d)}
$$

- **阶段 2 — 重排序（Cross-Encoder 或决策模型）：**
  - *标准路径：* 由 Cross-Encoder 重排前 **300** 条候选（本地批大小 **32**，通过 **TEI**／Text Embeddings Inference 推理时为 **128**）；若原始 **logit**（未归一化的模型输出分数）超出 `[0, 1]` 区间，则应用 **sigmoid 归一化**（$\sigma(x) = 1/(1+e^{-x})$，将实数映射到 $(0, 1)$）。
  - *决策模型路径：* 启用 **`hs-decide-1-flash`** 后，小型决策模型会同时完成重排、剔除无关片段与去除重复记忆，并**直接跳过阶段 3 的乘法加权**。
- **阶段 3 — 乘法加权（标准路径）：** 应用三项有界乘法信号：
  - **新近度（Recency，**$\alpha = 0.2$**）：** **365 天线性衰减**，范围锁定 **`[0.1, 1.0]`**。
  - **时间对齐（Temporal，**$\alpha = 0.2$**）：** 强化事件或写入时间落在查询解析区间内的记忆。
  - **佐证强度（`proof_count`，**$\alpha = 0.1$**）：** 奖励获得多次独立佐证的观察结论：

$$
\text{proof\_factor} = \text{clamp}\!\left(0.5 + \frac{\ln(\text{proof\_count})}{10},\; 0,\; 1\right)
$$

    在 **150+ 次佐证**时达到上限（$\ln$ 为自然对数）；三者合并后对分数的影响区间为 **+27% 至 -23%**。
- **阶段 4 — Token 预算截断：** 在 **`max_tokens=4096`** 内打包最终记忆。检索强度预算支持**固定上限**（`low = 100`、`mid = 300`、`high = 1000`）或**自适应比例**（`2.5%`、`7.5%`、`25%`，夹限于 **`[20, 2000]`**）。

### 3. `reflect` — 分层记忆上的智能体推理循环

不同于 `recall` 直接返回排名列表，**`reflect`** 会启动上限 **10 次迭代**的**智能体推理循环**，严格遵守**由高层到低层的检索顺序（Mental Models → Observations → Raw Facts）**，优先使用已浓缩的知识，必要时才下探至原始事实。

循环内提供六项工具：

1. `search_mental_models` — 搜索相关常驻解答。
2. `read_mental_models` — 读取完整的预计算心智模型内容。
3. `search_observations` — 检索附带原文引述的观察结论。
4. `recall` — 当高层摘要信息不足时调用 TEMPR 管线。
5. `expand` — 查看特定记忆的周边上下文或图谱邻接节点。
6. `done` — 完成推理并输出综合解答。

思考风格由两层控制机制调整：

- **Disposition（软性特质）：** 三项评分范围 **`1–5`** 的人格轴线——**`skepticism`（怀疑度）**、**`literalism`（字面忠实度）**与 **`empathy`（同理心）**——搭配自然语言 **`mission`**。
- **Directives（硬性规则）：** 输出必须严格遵守的不可违背限制。

输出端支持 **`response_schema`** 结构化验证、指向真实记忆 ID 的**可验证 `based_on` 引用**，以及用于审计每轮推理的 **`trace`**。搭配 `hs-decide-1-flash` 负责检索剪枝时，`reflect` 平均迭代轮数会从 **`4.4` 降至 `2.5`**。

---

## Decision Models（`v1.2.0`）与开源权重生态

2026 年 11 月的 **`v1.2.0`** 发布了专为智能体记忆编排训练的小型 **Decision Models**，取代内部四个高频重复控制点上的昂贵通用 **LLM** 调用，并在 Hugging Face 开放权重。

| 模型 | 参数量 | 许可 | 基础架构 | 上下文长度 | 输入成本 | 延迟／输出 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **[`hs-decide-1-flash`](https://huggingface.co/hindsight-ai/hs-decide-1-flash)** | **`0.8B`** | Apache 2.0 | `Qwen/Qwen3.5-0.8B` | `65,536` | **`$0.02 / 1M`** | 中位数 **`167 ms`**，**p90**（第 90 百分位）**`350 ms`** |
| **[`hs-rerank-1`](https://huggingface.co/hindsight-ai/hs-rerank-1)** | **`114M`** | MIT | `jhu-clsp/mmBERT-small` | `8,192` | **`$0.015 / 1M`** | 多语言 Cross-Encoder 重排序器 |
| **[`hs-embed-1`](https://huggingface.co/hindsight-ai/hs-embed-1)** | **`112M`** | MIT | `hotchpotch/bekko-embedding-v1-a25m` | `8,192` | **`$0.005 / 1M`** | **`384-d`** 稠密嵌入向量 |

<figure class="mfig">
  <img src="/images/hindsight-agent-memory/hindsight-models-cover.avif" alt="Hindsight Decision Models 官方发布主视觉，展示 hs-decide-1-flash、hs-rerank-1 与 hs-embed-1" loading="lazy" />
  <figcaption><strong>图 5 — Hindsight Models 官方发布视觉图。</strong>2026 年 11 月（<code>v1.2.0</code>）发布的三款开源权重专用模型，将重排序、剪枝、整合与知识页面生成从通用 LLM 卸载出来（来源：<a href="https://hindsight.ai/oss/blog/2026/11/03/hindsight-models" target="_blank" rel="noopener noreferrer">Hindsight Models 官方博客</a>）。</figcaption>
</figure>

### 四大决策点

1. **Recall：** 在单次推理内完成 TEMPR 候选集的重排序、剪枝与去重（并跳过阶段 3 启发式加权）。
2. **Consolidation（整合）：** 判断新事实应强化、精炼或区隔既有 Observations，**LLM 调用量减少约 40%**。
3. **Reflect：** 在推理循环内实时过滤冗余证据，将平均轮数从 **`4.4 → 2.5`**。
4. **Knowledge Pages（知识页面）：** 将页面生成规划由 **`3 → 1` 次调用**，**输入 Token 减少约 70%**。

### 坦诚披露的 1,000 条案例权衡数据

Hindsight 官方博客公开了 **1,000 条案例**的对照评估，坦诚呈现搭配 `hs-decide-1-flash` 后的成本与质量变化：

- **`gemini-3.8-flash`：** 总成本从 **`$147 → $61`**（**便宜 2.4 倍**），整体速度提升 **1.9 倍**，单看 `reflect` 成本更从 **`$36 → $7.91`**。
- **`glm-5.3-flash`：** 回答质量从 **`73.8 → 87.1`** 大幅跃升，总成本则因决策质量提升而略增 **`$4.58 → $7.72`**。
- **`gpt-6-luna`：** 总成本从 **`$16 → $9.88`**。
- **`reflect` 质量微幅下降的提醒：** 团队坦诚指出，在 7 款测试 LLM 中有 4 款出现约 **`~3 pp`（百分点）**的 `reflect` 质量下滑，其中 **`gemini-3.1-flash-lite`** 更由 **`94.1 → 85.3`**。对推理精度极度敏感的应用，建议先用自有数据集实测后再决定是否全面开启。

---

## 已验证基准测试：LongMemEval、LoCoMo、AMB 与 BEAM

Hindsight 横跨四套代表性基准测试，验证范围从多轮对话记忆、跨会话知识更新一路延伸至 **100K–10M Token** 的超长历史记录。

<figure class="mfig">
  <img src="/images/hindsight-agent-memory/hindsight-longmemeval-official.avif" alt="LongMemEval 官方基准测试图表，对比 Hindsight、全上下文 LLM、Zep 与 Supermemory" loading="lazy" />
  <figcaption><strong>图 6 — LongMemEval 官方测试结果。</strong>收录于 arXiv <code>2512.12818v1</code>（Table 3），涵盖六大 LongMemEval 评测维度（来源：<a href="https://arxiv.org/abs/2512.12818" target="_blank" rel="noopener noreferrer">Hindsight is 20/20 论文</a>／<a href="https://benchmarks.hindsight.ai/" target="_blank" rel="noopener noreferrer">benchmarks.hindsight.ai</a>）。</figcaption>
</figure>

### LongMemEval（arXiv `2512.12818v1`，Table 3）

**LongMemEval** 针对**六大类别**检验长期互动记忆：`single-session-user`、`single-session-assistant`、`single-session-preference`、`knowledge-update`、`temporal-reasoning` 与 `multi-session`。下表完整收录 arXiv `2512.12818v1` Table 3 经核实的各类别细分成绩（粗体为该行最高分）：

| 评测类别 | Full-ctx GPT-4o | Full-ctx OSS-20B | Zep GPT-4o | Supermemory GPT-4o | Supermemory GPT-5 | Supermemory Gemini-3 | Hindsight OSS-20B | Hindsight OSS-120B | Hindsight Gemini-3 |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `single-session-user` | `81.4` | `38.6` | `92.9` | `97.1` | `97.1` | `98.6` | `95.7` | **`100.0`** | `97.1` |
| `single-session-assistant` | `94.6` | `80.4` | `80.4` | `96.4` | **`100.0`** | `98.2` | `94.6` | `98.2` | `96.4` |
| `single-session-preference` | `20.0` | `20.0` | `56.7` | `70.0` | `76.7` | `70.0` | `66.7` | **`86.7`** | `80.0` |
| `knowledge-update` | `78.2` | `60.3` | `83.3` | `88.5` | `87.2` | `89.7` | `84.6` | `92.3` | **`94.9`** |
| `temporal-reasoning` | `45.1` | `31.6` | `62.4` | `76.7` | `81.2` | `82.0` | `79.7` | `85.7` | **`91.0`** |
| `multi-session` | `44.3` | `21.1` | `57.9` | `71.4` | `75.2` | `76.7` | `79.7` | `81.2` | **`87.2`** |
| **Overall（总体）** | `60.2` | `39.0` | `71.2` | `81.6` | `84.6` | `85.2` | `83.6` | `89.0` | **`91.4`** |

*注：在 **OSS-20B** 开源权重骨干上，Hindsight 较全上下文输入提升 **+44.6 个百分点（pp）**（`39.0 → 83.6`）。*

### LoCoMo（arXiv `2512.12818v1`，Table 4）

**LoCoMo** 评测跨越多段长对话会话的长期记忆一致性。

| 系统 | LoCoMo 分数 | 备注 |
| :--- | :--- | :--- |
| OpenAI | `52.90%` | 参考基线 |
| LangMem | `58.10%` | 框架基线 |
| Mem0 | `66.88%` | 向量／事实记忆基线 |
| Mem0-Graph | `68.44%` | 图谱增强版本 |
| Zep | `75.14%` | 时序图谱基线 |
| Memobase | `75.78%` | 公开基线 |
| Backboard | `90.00%` | 官方自报数据 |
| **Hindsight（OSS-20B）** | **`83.18%`** | 开源权重骨干 |
| **Hindsight（OSS-120B）** | **`85.67%`** | 开源权重骨干 |
| **Hindsight（Gemini-3）** | **`89.61%`** | 论文 Table 4 Hindsight 最高分 |

### Agent Memory Benchmark（AMB，`v0.4.19`，2026 年 3 月）

通过 [`hindsightai/agent-memory-benchmark`](https://github.com/hindsightai/agent-memory-benchmark) 发布的 **AMB**（Agent Memory Benchmark）标准化评测套件，在 **`v0.4.19`**（2026 年 3 月）版本下取得以下成绩：

| AMB 测试套件 | Hindsight `v0.4.19` 分数 |
| :--- | :--- |
| **LoCoMo** | **`92.0%`** |
| **LongMemEval** | **`94.6%`** |
| **LifeBench** | **`71.5%`** |
| **PersonaMem** | **`86.6%`** |

### BEAM（100K–10M Tokens，2026 年 4 月）

**BEAM** 将记忆考验推升至 **100K 到 1,000 万（10M）Token** 的超长尺度——在此量级下，单纯把记录塞进上下文往往因延迟、成本与“迷失于中间（lost in the middle）”效应而溃败。

<figure class="mfig">
  <img src="/images/hindsight-agent-memory/hindsight-beam-official.avif" alt="BEAM 官方基准测试图表，呈现 100K 至 10M tokens 下 Hindsight 与 Honcho、LIGHT、RAG 的差距" loading="lazy" />
  <figcaption><strong>图 7 — BEAM 官方基准测试（100K–10M Tokens）。</strong>发布于 2026 年 4 月 2 日，比较 Hindsight 与 Honcho、LIGHT 及标准 RAG 在四个长上下文量级上的表现（来源：<a href="https://hindsight.ai/oss/blog/2026/04/02/beam-sota" target="_blank" rel="noopener noreferrer">Hindsight BEAM SOTA 博客</a>）。</figcaption>
</figure>

| 系统 | 量级 1 | 量级 2 | 量级 3 | 量级 4 |
| :--- | :--- | :--- | :--- | :--- |
| **Hindsight** | **`73.4`** | **`71.1`** | **`73.9`** | **`64.1`** |
| Honcho | `63.0` | `64.9` | `63.1` | `40.6` |
| LIGHT | `35.8` | `35.9` | `33.6` | `26.6` |
| 标准 RAG | `32.3` | `33.0` | `30.7` | `24.9` |

*注：Hindsight 检索质量评测亦会搭配 **nDCG@10**（Normalized Discounted Cumulative Gain at rank 10，前 10 名归一化折损累计增益）衡量最相关记忆是否确实排在最前端。*

<figure class="mfig">
  <img src="/images/hindsight-agent-memory/fig03-benchmarks-and-decision-models.zh-hans.svg" alt="单色编辑风格比较图，汇总 LongMemEval、LoCoMo、BEAM 分数与 Decision Model 成本质量权衡" loading="lazy" />
  <figcaption><strong>图 8 — 基准测试总览与 Decision Model 权衡。</strong>跨套件对照 LongMemEval、LoCoMo 与 BEAM 成绩，并呈现搭配 <code>hs-decide-1-flash</code> 后的 1,000 条案例成本与质量影响。</figcaption>
</figure>

---

## 代码快速上手：Python、TypeScript、LiteLLM 与内嵌服务器

在整个 **SDK**（Software Development Kit，软件开发套件）生态中，四种整合途径共用一致的 `retain` / `recall` / `reflect` 契约。

### Python 客户端（`hindsight-client`）

```python
from hindsight_client import Hindsight

client = Hindsight(base_url="http://localhost:8888")

# 1. Retain：抽取结构化世界事实、智能体经历与图谱连接
client.retain(
    bank_id="my-bank",
    content="Alice joined the platform team in March and prefers PostgreSQL over DynamoDB.",
)

# 2. Recall：TEMPR 四策略检索与 Token 预算控制
results = client.recall(
    bank_id="my-bank",
    query="What database does Alice prefer?",
)

# 3. Reflect：分层记忆推理（Mental Models -> Observations -> Raw Facts）
answer = client.reflect(
    bank_id="my-bank",
    query="Recommend a storage engine for Alice's new microservice.",
)
print(answer.text)
```

### Node.js / TypeScript 客户端（`@vectorize-io/hindsight-client`）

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

### 零重构 OpenAI 包装器（`hindsight-litellm`）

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

### 内嵌式服务器（`HindsightServer` + `pg0`）

```python
from hindsight import HindsightServer, HindsightClient

with HindsightServer(llm_provider="openai", llm_api_key="...") as server:
    client = HindsightClient(base_url=server.url)
    client.retain(bank_id="local-demo", content="Deploy window is Tuesdays 02:00 UTC.")
    print(client.reflect(bank_id="local-demo", query="When do we deploy?").text)
```

---

## 部署方式与生态整合

Hindsight 同时覆盖个人开发机、Kubernetes 集群与编程智能体的 **MCP**（Model Context Protocol，模型上下文协议）环境：

- **Docker（一体化镜像）：** `images.hindsight.ai/hindsight:latest`，**API** 端口 **`8888`**，管理界面 **UI**（User Interface，用户界面）端口 **`9999`**。
- **Docker Compose：** 串联 Hindsight API、UI 与外部 PostgreSQL + `pgvector` 服务。
- **Python 包：** `pip install hindsight-api`（可选配端口 `5555` 的内嵌 `pg0`）。
- **免安装 CLI 启动：** `uvx hindsight-embed` 快速启动内嵌式服务器。
- **Kubernetes Helm Chart：** `oci://images.hindsight.ai/charts/hindsight`（**OCI**：Open Container Initiative 开放容器倡议格式）。
- **内置 MCP 服务器：** 每个 Memory Bank 直接暴露 **`/mcp/{bank_id}/`** 端点，让任何支持 MCP 的客户端都能挂载 `retain`、`recall`、`reflect`。
- **Coding Agents 一键安装：** `npx @vectorize-io/hindsight-coding-agents install all`，为常用开发智能体接入持久记忆。
- **广度支持：** 整合 **25+ LLM 供应商**与 **60+ 框架／网关／智能体运行时**。

---

## 技术术语速查表

| 术语 | 定义说明 |
| :--- | :--- |
| **ACID** | 原子性、一致性、隔离性、持久性——由 PostgreSQL 提供的关系型事务可靠性保证。 |
| **AMB** | Agent Memory Benchmark（`hindsightai/agent-memory-benchmark`），涵盖 LoCoMo、LongMemEval、LifeBench 与 PersonaMem 的开源评测套件。 |
| **API** | Application Programming Interface（应用程序接口），Hindsight 默认在端口 `8888` 提供服务。 |
| **base64** | 二进制转文本编码格式，用于多模态 `retain` 请求中夹带图片。 |
| **BEAM** | 规模跨越 `100K` 至 `10M` Token 的超长上下文智能体记忆基准测试。 |
| **BM25** | Best Matching 25，改良自传统 TF-IDF 的概率式词法排序算法。 |
| **Citus** | PostgreSQL 分布式扩展，支持跨节点水平分片。 |
| **CJK** | 中文、日文与韩文（Chinese, Japanese, and Korean），在 `pg_search` 中需搭配 `jieba`、`chinese_compatible` 或 `ngram` 分词器。 |
| **CLI** | Command-Line Interface（命令行界面），例如 `uvx hindsight-embed`。 |
| **CTE** | Common Table Expression（公用表表达式），递归 CTE 可在 SQL 内完成图谱遍历。 |
| **FTS** | Full-Text Search（全文检索），基于 PostgreSQL `tsvector` 与 GIN 索引的关键词检索。 |
| **GIN** | Generalized Inverted Index（广义倒排索引），加速全文检索与 JSONB 包含查询。 |
| **HNSW** | Hierarchical Navigable Small World，`pgvector` 采用的图式近似最近邻向量索引。 |
| **HTTP** | Hypertext Transfer Protocol（超文本传输协议），Hindsight REST API 的传输协议（例如遭 Memory Defense 拦截时返回 `HTTP 422`）。 |
| **JSON** | JavaScript Object Notation，轻量结构化数据交换格式。 |
| **JSONB** | 二进制 JSON，PostgreSQL 支持索引的结构化 JSON 存储格式。 |
| **kNN** | k-Nearest Neighbors（k 近邻），用于建立语义相近事实间的向量边缘。 |
| **LLM** | Large Language Model（大语言模型），负责事实抽取、推理与响应生成。 |
| **ln** | 自然对数（$\log_e$），用于阶段 3 的 `proof_factor`，对重复佐证采递减权重。 |
| **LoCoMo** | 收录于 arXiv `2512.12818v1` 的长对话多会话记忆一致性基准测试。 |
| **logit** | 模型在概率校准（如 sigmoid）之前输出的原始未归一化分数。 |
| **LongMemEval** | arXiv `2512.12818v1` Table 3 采用的六大类长期互动记忆基准测试。 |
| **MCP** | Model Context Protocol（模型上下文协议），智能体可通过 `/mcp/{bank_id}/` 挂载记忆工具。 |
| **MIT** | 麻省理工学院许可协议（MIT License），Hindsight、`hs-rerank-1` 与 `hs-embed-1` 均采此宽松开源许可。 |
| **nDCG@10** | 前 10 名归一化折损累计增益，衡量高相关记忆是否排在检索结果前列。 |
| **OCI** | Open Container Initiative（开放容器倡议），容器镜像与 Helm Chart 的标准格式（`oci://`）。 |
| **OKF** | Open Knowledge Format（开放知识格式），兼容 Wiki 风格 Knowledge Pages 的便携式 Markdown 规范。 |
| **OSS** | Open-Source Software（开源软件），例如 Hindsight OSS 文档；亦用于 `OSS-20B` / `OSS-120B` 模型名称。 |
| **p90** | 第 90 百分位（90% 请求的延迟低于此数值，`hs-decide-1-flash` 为 `350 ms`）。 |
| **PII** | Personally Identifiable Information（个人身份信息），受 Memory Defense 45 组检测规则保护。 |
| **pp** | Percentage points（百分点），衡量两个百分比数值的绝对差（如 `39.0%` → `83.6%` 为 `+44.6 pp`）。 |
| **PR** | Pull Request（拉取请求），Hindsight 首年共合并 `3,921` 个 PR。 |
| **PyPI** | Python Package Index，托管 `hindsight-client` 与 `hindsight-api` 的官方 Python 包仓库。 |
| **RAG** | Retrieval-Augmented Generation（检索增强生成），文中与结构化记忆基底对照的平面分片检索模式。 |
| **RRF** | Reciprocal Rank Fusion（倒数排名融合），以 $\sum 1 / (k + \text{rank})$（此处 `k = 60`）合并多路检索排名。 |
| **SDK** | Software Development Kit（软件开发套件），包含 `hindsight-client` 与 `@vectorize-io/hindsight-client`。 |
| **sigmoid** | 逻辑函数 $\sigma(x) = 1/(1+e^{-x})$，将 Cross-Encoder 原始 logit 映射至 `(0, 1)`。 |
| **SOTA** | State of the Art（业界领先／最先进水平），指在特定基准测试取得当前最佳成绩。 |
| **SQL** | Structured Query Language（结构化查询语言），用于查询 PostgreSQL 数据表、JSONB 与递归 CTE。 |
| **tanh** | 双曲正切函数，输出界于 `(-1, 1)` 的平滑曲线，用于 `entity_score` 饱和压缩。 |
| **TEI** | Text Embeddings Inference，Hugging Face 推理服务，支持批大小 `128` 的 Cross-Encoder 重排。 |
| **TEMPR** | Temporal Entity Memory Priming Retrieval，Hindsight 的四策略并行检索架构。 |
| **TF-IDF** | 词频－逆文档频率，传统词法加权基线。 |
| **UI** | User Interface（用户界面），Hindsight 控制面板默认在端口 `9999` 提供。 |
| **URL** | Uniform Resource Locator（统一资源定位符），指向 API 端点（如 `base_url`）或参考资源的网址。 |
| **UTC** | Coordinated Universal Time（协调世界时），用于跨时区无歧义时间标记（如 `02:00 UTC`）。 |
| **VLM** | Vision-Language Model（视觉语言模型），通过 `HINDSIGHT_API_VLM_MODEL` 处理 `text` + base64 `image`。 |

---

## 核心重点总结

1. **把重工前移到写入阶段：** 将不可变的 `world`/`experience` 事实，与附带 `proof_count` 及原文引述的 **Observations**、后台更新的 **Mental Models & Pages** 明确分层，让智能体只需一次数据库读取就能取得一致信念。
2. **先善用 PostgreSQL + `pgvector`，再考虑特化基础设施：** Hindsight 证明了 ACID 事务、HNSW（`ef_search` 最高 `1000`）、可插拔 BM25（支持中日韩分词的 `pg_search`）、JSONB 与递归 CTE 已足以支撑生产环境；达到亿级规模时则可无缝衔接 **Memlake**。
3. **引入 Decision Models 前先实测自有 `reflect` 流量：** `hs-decide-1-flash`（`$0.02/1M`、中位数 `167 ms`）可减少 **~40%** 整合调用与 **~70%** 知识页面 Token，并让 `gemini-3.8-flash` 总成本下降 **2.4 倍**；但在全面启用前，务必评估其在特定模型上的 **`~3 pp` `reflect` 质量微降**。

<p class="mfig-source-note"><span class="mfig-source-label">REFERENCES &amp; VERIFIED LINKS</span> <a href="https://arxiv.org/abs/2512.12818" target="_blank" rel="noopener noreferrer">Hindsight is 20/20: Building Agent Memory that Retains, Recalls, and Reflects</a> (<a href="https://arxiv.org/pdf/2512.12818" target="_blank" rel="noopener noreferrer">PDF</a>) · <a href="https://github.com/hindsightai/hindsight" target="_blank" rel="noopener noreferrer">hindsightai/hindsight (GitHub)</a> · <a href="https://github.com/hindsightai/hindsight/releases/tag/v1.3.3" target="_blank" rel="noopener noreferrer">Release v1.3.3</a> · <a href="https://github.com/hindsightai/hindsight/releases/tag/v1.0.0" target="_blank" rel="noopener noreferrer">Release v1.0.0</a> · <a href="https://hindsight.ai/" target="_blank" rel="noopener noreferrer">Hindsight AI</a> · <a href="https://hindsight.ai/oss/" target="_blank" rel="noopener noreferrer">Hindsight OSS Docs</a> · <a href="https://hindsight.ai/oss/developer/retain" target="_blank" rel="noopener noreferrer">Retain Docs</a> · <a href="https://hindsight.ai/oss/developer/retrieval" target="_blank" rel="noopener noreferrer">Recall / Retrieval Docs</a> · <a href="https://hindsight.ai/oss/developer/reflect" target="_blank" rel="noopener noreferrer">Reflect Docs</a> · <a href="https://hindsight.ai/oss/developer/observations" target="_blank" rel="noopener noreferrer">Observations Docs</a> · <a href="https://hindsight.ai/oss/developer/mental-models" target="_blank" rel="noopener noreferrer">Mental Models Docs</a> · <a href="https://hindsight.ai/oss/developer/pages" target="_blank" rel="noopener noreferrer">Knowledge Pages Docs</a> · <a href="https://hindsight.ai/oss/developer/decision-models" target="_blank" rel="noopener noreferrer">Decision Models Docs</a> · <a href="https://hindsight.ai/oss/developer/storage" target="_blank" rel="noopener noreferrer">Storage Docs</a> · <a href="https://hindsight.ai/oss/developer/rag-vs-hindsight" target="_blank" rel="noopener noreferrer">RAG vs Hindsight</a> · <a href="https://hindsight.ai/oss/developer/mcp-server" target="_blank" rel="noopener noreferrer">MCP Server Docs</a> · <a href="https://hindsight.ai/oss/blog/2026/03/23/agent-memory-benchmark" target="_blank" rel="noopener noreferrer">AMB Blog Post</a> · <a href="https://hindsight.ai/oss/blog/2026/04/02/beam-sota" target="_blank" rel="noopener noreferrer">BEAM SOTA Blog Post</a> · <a href="https://hindsight.ai/oss/blog/2026/11/03/hindsight-models" target="_blank" rel="noopener noreferrer">Hindsight Models Blog Post</a> · <a href="https://hindsight.ai/oss/blog/2026/12/14/happy-birthday-hindsight" target="_blank" rel="noopener noreferrer">Happy Birthday Hindsight</a> · <a href="https://hindsight.ai/blog/vectorize-is-now-hindsight-ai" target="_blank" rel="noopener noreferrer">Vectorize is now Hindsight AI</a> · <a href="https://benchmarks.hindsight.ai/" target="_blank" rel="noopener noreferrer">benchmarks.hindsight.ai</a> · <a href="https://github.com/hindsightai/agent-memory-benchmark" target="_blank" rel="noopener noreferrer">agent-memory-benchmark (GitHub)</a> · <a href="https://huggingface.co/hindsight-ai/hs-decide-1-flash" target="_blank" rel="noopener noreferrer">hs-decide-1-flash (HF)</a> · <a href="https://huggingface.co/hindsight-ai/hs-rerank-1" target="_blank" rel="noopener noreferrer">hs-rerank-1 (HF)</a> · <a href="https://huggingface.co/hindsight-ai/hs-embed-1" target="_blank" rel="noopener noreferrer">hs-embed-1 (HF)</a></p>
