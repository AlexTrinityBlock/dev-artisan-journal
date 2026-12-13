---
title: "Tiger Data pg_textsearch 深度解析：直接在 PostgreSQL 页面上实现原生 BM25 全文检索"
description: "深入解析 Tiger Data 开源 PostgreSQL 扩展 pg_textsearch：为何原生 tsvector/ts_rank 不足、纯 C 编写的 LSM 风格 MemTable 与不可变磁盘分段架构、Block-Max WAND 剪枝、结合 pgvector 的 RRF 混合检索 SQL，以及 MS-MARCO v2 1.38 亿文档实测性能。"
pubDate: 2026-12-06T10:02:02+01:00
category: "Data"
tags: ["PostgreSQL", "BM25", "Full-Text Search", "Tiger Data", "Hybrid Search", "Database", "Information Retrieval"]
keywords: ["Tiger Data pg_textsearch", "PostgreSQL 原生 BM25", "全文检索扩展", "Block-Max WAND 剪枝", "pgvector RRF 混合检索", "LSM MemTable 架构", "数据库工程", "AI 工程师", "RAG 检索架构", "高性能数据库"]
featured: false
author: "Alex.Hsiao"
readTime: "12 min read"
cardImage: ./cover.webp
cardImageAlt: "Tiger Data pg_textsearch 文章封面，包含 Tiger Data 官方标志、<@> pg_textsearch 横幅与 198.7 TPS 性能数据"
---

# Tiger Data pg_textsearch 深度解析：直接在 PostgreSQL 页面上实现原生 BM25 全文检索

长期以来，PostgreSQL 开发者在构建高质量搜索与 RAG（检索增强生成）系统时，总会面临一个两难选择：PostgreSQL 内置的 `tsvector` 与 `ts_rank` 缺乏现代相关性排序所需的 BM25 算法支持；而如果为了获得 BM25 排序与混合检索能力，把数据同步到 Elasticsearch 或 OpenSearch，就必须维护 Kafka、Debezium 等 CDC 同步管道，并承受跨系统数据延迟与运维复杂度。Tiger Data 开源的 **`pg_textsearch`**（支持 PostgreSQL 17、18 与 19）用纯 C 直接在 PostgreSQL 标准存储页面上实现了一套完整的 BM25 搜索引擎，让事务数据与关键词相关性检索彻底留在同一个数据库内。

<p class="mfig-source-note"><strong>原文与官方参考资料：</strong>GitHub 开源仓库 <a href="https://github.com/timescale/pg_textsearch" target="_blank" rel="noopener noreferrer">timescale/pg_textsearch</a> · 官方文档 <a href="https://www.tigerdata.com/docs/use-timescale/latest/extensions/pg-textsearch" target="_blank" rel="noopener noreferrer">Optimize full text search with BM25 | Tiger Data Docs</a> · 架构深潜 <a href="https://www.tigerdata.com/blog/pg-textsearch-1-0-how-we-built-a-bm25-search-engine-on-postgres-pages" target="_blank" rel="noopener noreferrer">pg_textsearch 1.0: How We Built a BM25 Search Engine on Postgres Pages</a> · 混合检索指南 <a href="https://www.tigerdata.com/blog/elasticsearchs-hybrid-search-now-in-postgres-bm25-vector-rrf" target="_blank" rel="noopener noreferrer">Elasticsearch's Hybrid Search, Now in Postgres (BM25 + Vector + RRF)</a> · 发布公告 <a href="https://www.tigerdata.com/blog/you-dont-need-elasticsearch-bm25-is-now-in-postgres" target="_blank" rel="noopener noreferrer">You Don’t Need Elasticsearch: BM25 is Now in Postgres</a> · 基准测试套件 <a href="https://github.com/timescale/pg_textsearch/tree/main/benchmarks" target="_blank" rel="noopener noreferrer">pg_textsearch Benchmarks</a></p>

## 1. 为什么 PostgreSQL 原生 `tsvector` 与 `ts_rank` 不够用？

PostgreSQL 自带的全文检索（`tsvector` + `GIN` 索引 + `ts_rank` / `ts_rank_cd`）擅长布尔过滤（`@@`），但在**相关性排序（Relevance Ranking）**上存在三个结构性短板：

1. **缺乏逆文档频率（IDF）全局统计：** 在判断查询 `"postgres database"` 的匹配度时，原生 `ts_rank` 不会统计 `"postgres"` 与 `"database"` 在整张表中分别出现了多少次。如果 `"database"` 出现在 90% 的文档里，它依然会获得与稀有词相近的权重。
2. **缺乏词频饱和度（Term Frequency Saturation）：** 在 `ts_rank` 中，一个词在同一篇文档中出现 50 次往往会线性拉高得分，导致关键词堆砌或超长文档轻易霸榜。而 **Okapi BM25** 通过可调参数 `k1` 对词频做非线性饱和收敛。
3. **缺乏文档长度归一化（Document Length Normalization）：** 一篇 5,000 字的长文天然比 100 字的摘要更容易命中多个查询词。BM25 通过参数 `b` 将每篇文档的词数与全库平均文档长度（`avg_doc_length`）对比，避免长文档在排序中占尽不公平优势。

在 `pg_textsearch` 之前，如果要在 Postgres 中引入真正的 BM25，常见的替代方案往往需要在扩展内部嵌入完整的 Rust/Lucene 运行时或旁路存储文件。而 `pg_textsearch` 选择了一条更贴近数据库内核的路线：**纯 C 实现，零外部运行时依赖，索引结构直接落盘在标准的 PostgreSQL 8 KB 页面（Pages）之上**。

## 2. pg_textsearch 架构：运行在 Postgres 页面上的纯 C LSM 引擎

传统 B-Tree 或 GIN 索引并不适合高频更新全局语料统计（文档总数、平均文档长度、词项文档频率 DF）的 BM25 倒排索引。为此，`pg_textsearch` 在 PostgreSQL 的 Index Access Method（IAM）之上实现了一套 **LSM-Tree（Log-Structured Merge-Tree）风格的分层索引架构**。

<figure class="fig">
<img src="/images/pg-textsearch/fig01-architecture.avif" alt="pg_textsearch 架构图：展示 MemTable 共享内存、32M postings 溢写阈值、Level 0 到 Level 2 分段合并，以及与 Postgres WAL、VACUUM 和流复制的集成" width="1200" height="1874" loading="lazy" />
<figcaption>FIG 01 // pg_textsearch 整体架构：写入先进入共享内存 MemTable，达到阈值后溢写为基于 Postgres 页面的不可变分段（Segment），并由标准 WAL、VACUUM 与流复制机制提供事务与高可用保障。来源：Tiger Data。</figcaption>
</figure>

整个读写链路可以拆解为以下四个关键阶段：

- **写入与共享内存 MemTable：** `INSERT` 或 `UPDATE` 发生时，分词后的词项（Terms）、文档词频（TF）以及全局语料统计（`doc_count`、`avg_doc_length`）会先写入位于 PostgreSQL 共享内存（Shared Memory）的 **MemTable** 中，并对词项字符串做去重（String Table）。
- **溢写（Spill）为磁盘分段：** 当 MemTable 累积达到 **3,200 万条倒排记录（32M postings）** 或 **单事务超过 10 万个词项（100K terms/txn）** 时，系统会将其有序刷写为磁盘上的 **Level 0 不可变分段（Immutable Segment）**。
- **后台层级合并（Compaction）：** 随着 Level 0 分段不断增多，当某一层级累积达到 **8 个分段** 时，引擎会触发合并（Merge），将它们归并为更大的 **Level 1**、**Level 2** 分段，清理过期或已删除的文档记录并维持查询扇出可控。在批量导入完成后，用户也可以手动调用 `bm25_force_merge()` 主动压实分段。
- **原生继承 Postgres 基础设施：** 由于所有磁盘分段都存储在标准的 PostgreSQL 页面中，`pg_textsearch` 天然支持 **WAL（预写日志）崩溃恢复**、**物理流复制（Streaming Replication）** 以及 **VACUUM** 空间回收，无需额外配置外部守护进程或同步脚本。

## 3. 不可变磁盘分段（Segment）的内部存储布局

为了在标准 8 KB Postgres 页面中同时兼顾紧凑的磁盘占用与极高的随机/顺序扫描速度，每个不可变分段内部采用了高度对齐的列式与分块二进制结构：

<figure class="fig">
<img src="/images/pg-textsearch/fig02-segment-structure.avif" alt="pg_textsearch 不可变磁盘分段内部结构图，包含 112 字节 Header、Term Dictionary、String Pool、128 文档压缩 Posting Blocks、Skip Index、Fieldnorm Table 与 CTID Map" width="1200" height="1957" loading="lazy" />
<figcaption>FIG 02 // 不可变磁盘分段（Segment）的内部物理布局：从 112 字节头部、有序词典、128 文档一组的压缩倒排块到 Skip Index 与 CTID 映射表。来源：Tiger Data。</figcaption>
</figure>

自顶向下，一个分段由七个核心组件构成：

1. **Header（112 字节）：** 记录魔数（Magic）、版本号、分段内文档总数（`NUM_DOCS`）、词项总数（`NUM_TERMS`）以及各区域的页面偏移量。
2. **Term Dictionary 与 String Pool：** 词典中存储按字典序排列的偏移量数组（支持 `O(log N)` 二分查找），指向紧随其后的连续 `String Pool`，实现词项字符串的零冗余存储。
3. **Dict Entries：** 每个词项对应一条元数据，记录其倒排列表在 Skip Index 中的起始偏移量（`SKIP_OFFSET`）、压缩块数量（`BLOCK_COUNT`）以及文档频率（`DF`）。
4. **Posting Blocks（每块 128 篇文档）：** 倒排列表按 **128 篇文档**切分为固定大小的压缩块，内部以增量编码的文档 ID（`ΔID`）、词频（`TF`）和量化文档长度（`FNORM`）分列存放，极大提升 SIMD/CPU 缓存友好性。
5. **Skip Index（供 Block-Max WAND 使用）：** 每个 Posting Block 对应一条紧凑的 Skip 记录，预先存好该块内的最大文档 ID（`LAST_DOC_ID`）、最大词频（`MAX_TF`）、最小归一化长度（`MIN_FNORM`）以及倒排块偏移量。
6. **Fieldnorm Table（1 字节/文档）：** 将每篇文档的长度量化编码为 1 个字节，查询评分时无需回表即可快速计算长度惩罚。
7. **CTID Map（Pages 4 字节 + Offsets 2 字节）：** 按 `DOC_ID` 顺序将内部紧凑文档编号映射回 PostgreSQL 堆表（Heap）的物理位置 `(Page, Offset)`。

## 4. Block-Max WAND 剪枝与 `<@>` 负分 Top-K 下推

在千万乃至上亿文档规模下，即使倒排块已经压缩，如果每次查询都要把所有包含高频词的 Posting Block 全部解压并计算得分，延迟依然会急剧飙升。`pg_textsearch` 在查询执行器层面结合了 **Top-K 下推** 与 **Block-Max WAND（Weak AND）** 动态剪枝算法。

<figure class="fig">
<img src="/images/pg-textsearch/fig03-block-max-wand.avif" alt="Block-Max WAND 剪枝示意图：查询 DATABASE 且 Top-K 阈值为 12.3 时，仅解码得分上限超过 12.3 的 Block 0、3、5，跳过 Block 1、2、4" width="1200" height="887" loading="lazy" />
<figcaption>FIG 03 // Block-Max WAND 剪枝机制：利用 Skip Index 预存的块级最大得分上界与当前 Top-K 堆阈值（12.3）比对，直接跳过不可能进入前 K 名的倒排块。来源：Tiger Data。</figcaption>
</figure>

如上图所示，当查询 `"DATABASE"` 并维护一个包含当前最优 10 篇文档的 Top-K 最小堆（假设当前入堆门槛为 `12.3`）时：

- 引擎无需解压每个块内的 128 条文档记录，而是直接读取 **Skip Index** 中的块级统计（`MAX_TF` 与 `MIN_FNORM`），瞬间算出该块内**理论上可能达到的最高 BM25 分数**。
- Block 0（`MAX=15.2`）、Block 3（`MAX=14.7`）、Block 5（`MAX=13.1`）的上界高于当前门槛 `12.3`，因此需要解压并逐条精确打分，同时动态推高堆门槛。
- Block 1（`MAX=11.8`）、Block 2（`MAX=9.1`）、Block 4（`MAX=7.3`）的理论最高分连当前门槛都达不到，因此被**直接整块跳过（SKIP）**。
- 在上述示意中，仅解码 6 个块中的 3 个就完成了精确 Top-K 检索（跳过 50%）；在真实大语料负载下，Block-Max WAND 通常可以**跳过 90% 至 99% 以上的倒排块**。

### 为什么 `<@>` 操作符返回负分？

在 PostgreSQL 的查询语法中，标准索引扫描最擅长处理升序排列（`ORDER BY ... ASC LIMIT k`）。为了无缝对接 Postgres 查询规划器的 Top-K 索引下推，`pg_textsearch` 的 `<@>` 操作符会返回**负的 BM25 分数**——分数越低（越负），代表相关性越高：

```sql
-- 1. 安装并启用扩展（需先在 postgresql.conf 的 shared_preload_libraries 中加载 pg_textsearch）
CREATE EXTENSION pg_textsearch;

-- 2. 创建 BM25 索引（可配置分词器 text_config 及 BM25 参数 k1、b）
CREATE INDEX docs_bm25_idx
ON documents
USING bm25(content)
WITH (text_config = 'english', k1 = 1.2, b = 0.75);

-- 3. 使用 <@> 执行 Top-K BM25 检索（负分升序排列）
SELECT id, title, content <@> 'database ranking' AS bm25_score
FROM documents
ORDER BY content <@> 'database ranking'
LIMIT 10;
```

如果需要显式指定索引（例如存在多列或多索引），可以使用 `to_bm25query('database ranking', 'docs_bm25_idx')`；同时还可以直接配合 PostgreSQL 原生的 `@@` 与 `to_tsquery()`（支持 `&`、`|`、`!`、短语 `<->` 和前缀 `:*`）进行布尔过滤。

## 5. SQL 混合检索实战：BM25 + pgvector / pgvectorscale + RRF

对于现代 AI 与 RAG 应用而言，单一的关键词匹配或单一的向量语义检索都有盲区：向量搜索容易漏掉精确的产品型号、错误码或专有名词，而纯 BM25 无法理解同义词与语义转述。过去为了把两者结合并用 **RRF（Reciprocal Rank Fusion，倒数排名融合）** 合并结果，团队常常需要搭建 `Postgres -> Kafka/Debezium -> Elasticsearch` 的三系统架构。

<figure class="fig">
<img src="/images/pg-textsearch/fig04-hybrid-search.avif" alt="架构对比图：左侧为 Postgres 经 Kafka/Debezium 同步到 Elasticsearch 的三系统混合检索架构，右侧为全部收敛在 PostgreSQL 内的 pg_textsearch + pgvectorscale + SQL RRF 单库架构" width="1200" height="800" loading="lazy" />
<figcaption>FIG 04 // 混合检索架构演进：用 PostgreSQL 单库方案（pg_textsearch + pgvectorscale + 纯 SQL RRF）替代复杂的 Kafka/Debezium + Elasticsearch 同步链路。来源：Tiger Data。</figcaption>
</figure>

借助 `pg_textsearch` 与 `pgvector`（或 Tiger Data 的 DiskANN 向量索引扩展 `pgvectorscale`），开发者可以直接用一条标准的 **SQL CTE（公用表表达式）** 在 PostgreSQL 内部完成高质量的 RRF 混合检索，无需任何额外的外部融合服务：

```sql
WITH bm25_candidates AS (
    SELECT
        id,
        ROW_NUMBER() OVER (ORDER BY content <@> 'postgres bm25 hybrid search') AS rank_bm25
    FROM documents
    ORDER BY content <@> 'postgres bm25 hybrid search'
    LIMIT 50
),
vector_candidates AS (
    SELECT
        id,
        ROW_NUMBER() OVER (ORDER BY embedding <=> $1) AS rank_vec
    FROM documents
    ORDER BY embedding <=> $1
    LIMIT 50
),
rrf_scores AS (
    SELECT
        COALESCE(b.id, v.id) AS id,
        COALESCE(1.0 / (60 + b.rank_bm25), 0.0) +
        COALESCE(1.0 / (60 + v.rank_vec), 0.0) AS rrf_score
    FROM bm25_candidates b
    FULL OUTER JOIN vector_candidates v ON b.id = v.id
)
SELECT d.id, d.title, r.rrf_score
FROM rrf_scores r
JOIN documents d ON d.id = r.id
ORDER BY r.rrf_score DESC
LIMIT 10;
```

这段查询先分别从 BM25 索引和向量索引各取 Top 50 候选集，再利用标准 RRF 公式（平滑常数通常取 `60`）对两路排名进行无量纲融合，最后回表返回综合得分最高的前 10 条记录——全程享有 PostgreSQL 的 ACID 事务一致性，再无数据陈旧或同步中断的烦恼。

## 6. MS-MARCO v2 1.38 亿文档实测基准与选型建议

为了验证这套纯 C 页面级引擎在超大规模语料下的真实表现，Tiger Data 在包含 **1.38 亿篇文档（138M docs）** 的 **MS-MARCO v2** 数据集上，将 `pg_textsearch 1.0` 与目前 Postgres 生态中广受关注的 Rust/Tantivy 方案 **ParadeDB v0.21.6** 进行了对比测试。

<figure class="fig">
<img src="/images/pg-textsearch/bench-pg-textsearch-vs-paradedb.svg" alt="MS-MARCO v2 1.38 亿文档基准测试对比图：pg_textsearch 1.0 在单客户端 p50 延迟（40.6ms 对 94.4ms）、16 客户端吞吐量（198.7 TPS 对 22.8 TPS）以及索引体积（17 GB 对 23 GB）均显著领先 ParadeDB v0.21.6" width="960" height="420" loading="lazy" />
<figcaption>FIG 05 // MS-MARCO v2（1.38 亿文档）实测基准：pg_textsearch 1.0 与 ParadeDB v0.21.6 的单客户端 p50 延迟、16 并发吞吐量（pgbench 60s）及索引体积对比。数据来源：Tiger Data pg_textsearch 1.0 GA Benchmark。</figcaption>
</figure>

实测数据显示了非常显著的工程优势：

- **单客户端 p50 延迟领先 2.3 倍至 11.7 倍：** 1 词查询仅需 **5.11 ms**（ParadeDB 为 59.83 ms，快 **11.7 倍**）；2 词查询 **9.14 ms**（对比 59.65 ms，快 **6.5 倍**）；3 词查询 **20.04 ms**（对比 77.62 ms，快 **3.9 倍**）；4 词查询 **41.92 ms**（对比 98.89 ms，快 **2.4 倍**）；加权整体 p50 延迟为 **40.6 ms**（对比 94.4 ms，快 **2.3 倍**）。
- **16 客户端高并发吞吐提升 8.7 倍：** 在 `pgbench` 60 秒 16 并发压力测试中，`pg_textsearch 1.0` 达到 **198.7 TPS**（平均延迟 81 ms），而 ParadeDB v0.21.6 为 **22.8 TPS**（平均延迟 701 ms）。
- **索引存储空间节省 26%：** 在 1.38 亿文档规模下，`pg_textsearch 1.0` 的紧凑分块格式仅占用 **17 GB**，比 ParadeDB v0.21.6 的 **23 GB** 节省了 6 GB。

### 选型建议

如果你的团队已经以 PostgreSQL 作为核心业务数据库，希望在不引入 Elasticsearch / OpenSearch 及 CDC 同步管道的前提下，为搜索或 RAG 系统补齐高质量的 **BM25 关键词排序**、**高并发低延迟 Top-K 查询**以及 **BM25 + 向量 RRF 混合检索**，那么完全原生于 Postgres 页面、支持 WAL 与流复制且开源的 `pg_textsearch` 是目前最轻量、也最具扩展性的首选方案。

<p class="mfig-source-note"><strong>参考与延伸阅读：</strong><a href="https://github.com/timescale/pg_textsearch" target="_blank" rel="noopener noreferrer">timescale/pg_textsearch</a> · <a href="https://www.tigerdata.com/docs/use-timescale/latest/extensions/pg-textsearch" target="_blank" rel="noopener noreferrer">Optimize full text search with BM25 | Tiger Data Docs</a> · <a href="https://www.tigerdata.com/blog/pg-textsearch-1-0-how-we-built-a-bm25-search-engine-on-postgres-pages" target="_blank" rel="noopener noreferrer">pg_textsearch 1.0: How We Built a BM25 Search Engine on Postgres Pages</a> · <a href="https://www.tigerdata.com/blog/elasticsearchs-hybrid-search-now-in-postgres-bm25-vector-rrf" target="_blank" rel="noopener noreferrer">Elasticsearch's Hybrid Search, Now in Postgres (BM25 + Vector + RRF)</a> · <a href="https://www.tigerdata.com/blog/you-dont-need-elasticsearch-bm25-is-now-in-postgres" target="_blank" rel="noopener noreferrer">You Don’t Need Elasticsearch: BM25 is Now in Postgres</a> · <a href="https://github.com/timescale/pg_textsearch/tree/main/benchmarks" target="_blank" rel="noopener noreferrer">pg_textsearch Benchmarks</a></p>
