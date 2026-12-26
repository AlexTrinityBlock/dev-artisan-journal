---
title: "DuckDB 2.0.0 LTS“Cinnamon Teal”深度解析：Async I/O 基准测试、Agent Mode、PEG Parser 与破坏性变更清单"
description: "深入解析 DuckDB 2.0.0 LTS“Cinnamon Teal”与 2.0.1 补丁版：Quack 服务器模式、官方验证的 TPC-H Q6 Async I/O 性能（S3 CSV 最高 19.4×）、CLI Agent Mode（输出 Token −59%）、PEG Parser 语义变化与完整升级检查表。"
pubDate: 2026-12-26T15:20:00+01:00
category: "Databases"
cardImage: "./cover.webp"
cardImageAlt: "DuckDB 2.0.0 LTS Cinnamon Teal 官方主视觉封面，黄色渐变背景搭配飞行水鸭的点阵剪影"
tags: ["DuckDB", "SQL", "OLAP", "Async IO", "PEG Parser", "Benchmarks", "Databases"]
author: "Alex.Hsiao"
featured: false
readTime: "11 分钟阅读"
---

# DuckDB 2.0.0 LTS“Cinnamon Teal”深度解析：Async I/O 基准测试、Agent Mode、PEG Parser 与破坏性变更清单

于 **2026 年 10 月 21 日**正式发布的 **DuckDB 2.0.0 LTS（“Cinnamon Teal”）**，是这套嵌入式 **OLAP**（Online Analytical Processing，联机分析处理）数据库史上规模最大的一次里程碑——自 DuckDB 1.5（2026 年 3 月）以来累计近 **20,000 次 commits**。DuckDB 2.0 不再只是一套单纯的嵌入式分析库，而是演进为多模式数据引擎：引入面向生产环境的 **Quack** 网络服务器协议、能打满 25 Gbit/s 云端带宽的 **Asynchronous I/O（`Async I/O`，异步 I/O）** 架构、替代 2018 年旧版语法分析器的 **PEG Parser**（Parsing Expression Grammar，解析表达式文法）、端到端**分拆（Shredding）的 `VARIANT` 类型**，以及专为 AI 编程代理打造的 **CLI**（Command-Line Interface，命令行界面）**Agent Mode**。

<p class="mfig-source-note"><strong>原文来源：</strong> <a href="https://duckdb.org/2026/10/21/announcing-duckdb-200.html" target="_blank" rel="noopener noreferrer">Announcing DuckDB 2.0.0 LTS “Cinnamon Teal”</a> · <a href="https://github.com/duckdb/duckdb/releases/tag/v2.0.0" target="_blank" rel="noopener noreferrer">GitHub Release v2.0.0</a> · <a href="https://duckdb.org/2026/11/20/announcing-duckdb-201.html" target="_blank" rel="noopener noreferrer">Announcing DuckDB 2.0.1 LTS</a> · <a href="https://duckdb.org/docs/2.0/operations_manual/migration.html" target="_blank" rel="noopener noreferrer">Migrating to DuckDB 2.0</a></p>

<figure class="mfig-figure"><img src="/images/duckdb-2-0/official-duckdb-logo.svg" alt="DuckDB 官方横式标志与文字商标" width="500" height="144" loading="lazy" /><figcaption class="mfig-caption">FIG 01 // DuckDB 官方横式标志（浅色模式）。来源：<a href="https://duckdb.org/images/designmanual/DuckDB_inline-lightmode.svg" target="_blank" rel="noopener noreferrer">duckdb.org/images/designmanual</a>。</figcaption></figure>

---

## 1. 版本定位与 LTS 支持周期

本次 **LTS**（Long-Term Support，长期支持版）代号 **“Cinnamon Teal”**（*Spatula cyanoptera*，桂红鸭）延续 DuckDB 以水鸟命名的传统，下一代 **DuckDB 2.1（“Islandica”）** 预计于 2027 年上半年发布。为了让生产环境安全跨越全新的 **Storage Version 69** 存储格式与 **PEG Parser** 变更，官方规划了重叠的支持窗口：

| 版本分支 | 发布 / 关键时点 | 支持状态 |
| :--- | :--- | :--- |
| **DuckDB 2.0 LTS**（*Cinnamon Teal*） | 2026-10-21（补丁版 **2.0.1** 于 2026-11-20） | 支持至**至少 2027 年 10 月** |
| **DuckDB 1.5** | 2026-03-09（1.5.3 引入 Quack 预览版） | 延长支持至 **2027 年 3 月**（迁移缓冲期） |
| **DuckDB 1.4 LTS**（*Andium*） | 上一代 LTS 分支 | 已于 **2026 年 11 月 17 日 EOL**（终止支持） |

---

## 2. 服务器化能力：Quack 协议与 `CONNECT`

DuckDB 从第一天起就是进程内（in-process）数据库，直接嵌入 Python、R、Node.js 或 CLI 可执行文件。继 DuckDB 1.5.3（2026 年 5 月）发布预览版 **`quack`** 协议后，**DuckDB 2.0.0** 正式提供稳定性与性能大幅强化的 **`quack`** 扩展，并新增 **`CONNECT`** **SQL**（Structured Query Language，结构化查询语言）语句替代此前的 `remote.query($$...$$)`。

```sql
-- 服务器端
CALL quack_serve(token = 'my_token');
CREATE TABLE events (date DATE, name VARCHAR);
INSERT INTO events VALUES ('2027-04-07', 'DuckCon #8');

-- 客户端
ATTACH 'quack:localhost' AS qk (TOKEN 'my_token');
CONNECT qk;
SELECT * FROM events;
```

- **安全性默认值：** `quack_serve` 默认仅监听 `localhost`。如需跨机器远程访问，应置于支持 **TLS**（Transport Layer Security，传输层安全）终止的反向代理后方；`allow_other_hostname` 仅用于测试。
- **跨数据库远程下推（Remote Pushdown Optimizer）：** `CONNECT` 也支持 **PostgreSQL** 和 **MySQL** 等远程数据库。全新的**远程下推优化器**会直接将 SQL 推至远程引擎执行，而非把整张表拉回本地。（DuckDB 2.0.1 的 `postgres` 扩展默认对单库查询启用远程下推，可用 `SET pg_enable_remote_pushdown = false` 关闭。）
- **CLI 快捷参数：** 新增 `duckdb -serve` 与 `duckdb -connect`。

---

## 3. Asynchronous I/O：架构与官方 TPC-H 基准测试

过去 DuckDB 的同步 **I/O**（Input/Output，输入／输出）将网络读取绑定在查询计算线程上。扫描位于 **S3**（Amazon Simple Storage Service）的 Parquet 或 **CSV**（Comma-Separated Values，逗号分隔值）文件时，计算线程大量时间都在等待 HTTP 往返，导致 **CPU** 与 **NIC**（Network Interface Card，网卡）带宽双双闲置。

DuckDB 2.0 为 **Parquet**、**未压缩且可定位的 UTF-8 CSV**，以及 **DuckDB 原生存储格式**引入完全解耦的 **Asynchronous I/O** 层（未来计划评估 Linux `io_uring` 与 JSON 异步读取）。

<figure class="mfig-figure"><img src="/images/duckdb-2-0/official-async-arch.svg" alt="DuckDB 官方 Async I/O 架构图，展示解耦的 REGULAR 计算线程池与 ASYNC I/O 线程池" width="750" height="240" loading="lazy" /><figcaption class="mfig-caption">FIG 02 // DuckDB 官方 Async I/O 架构图：将 <code>REGULAR</code> 计算线程池与 <code>ASYNC</code> I/O 线程池分离。来源：<a href="https://duckdb.org/2026/07/31/asynchronous-io.html" target="_blank" rel="noopener noreferrer">duckdb.org/2026/07/31/asynchronous-io.html</a>。</figcaption></figure>

### 双线程池与预读深度控制

- **`REGULAR` 池：** 默认每颗可用 CPU 线程配置 1 条线程，负责解码、Join 与聚合（空闲时也可协助 I/O）。
- **`ASYNC` 池：** 默认为 `4 × 系统线程数`（上限 **256**），专门处理阻塞与远程 I/O 等待。
- **任务切分与 `read_ahead_depth`：** Parquet 每个任务对应 1 个 **Row Group（RG，行组**，按列投影与过滤下推拆成字节区间抓取任务）；CSV 则对应固定字节区间缓冲区。
  - `SET read_ahead_depth = -1`（**默认**）：不限深度，由临时内存管理器动态节流（Join、排序、窗口函数需要内存时自动缩减）。
  - `SET read_ahead_depth = N`（`N > 0`）：最多预读 `N` 个任务，不设内存上限。
  - `SET read_ahead_depth = 0`：关闭预读（仅异步调度当前任务）。

### 官方 TPC-H Q6 @ SF100 基准测试结果

以下 S3 基准测试均来自 DuckDB 官方工程博客，测量 **TPC-H**（Transaction Processing Performance Council benchmark H）Query 6 在 **SF100**（Scale Factor 100，`lineitem` 共 **600,037,902 行**）的表现。测试环境为 AWS EC2 **`r7i.16xlarge`**（64 vCPU、512 GB RAM、与 S3 同区域、经 `s5cmd` 验证达 **25 Gbit/s** NIC），关闭缓存（`SET enable_external_file_cache = false;`）取 **5 次平均值**。

<figure class="mfig-figure"><img src="/images/duckdb-2-0/official-sync-vs-async.svg" alt="DuckDB 官方 S3 网络吞吐量对比图，比较同步版 v1.5.5 与异步版 v2.0.0" width="750" height="449" loading="lazy" /><figcaption class="mfig-caption">FIG 03 // 官方 S3 网络吞吐量对比：同步版 DuckDB v1.5.5（约 5 Gbit/s）对比异步版 DuckDB v2.0.0 逼近 25 Gbit/s 带宽上限。来源：<a href="https://duckdb.org/2026/10/21/announcing-duckdb-200.html" target="_blank" rel="noopener noreferrer">duckdb.org/2026/10/21/announcing-duckdb-200.html</a>。</figcaption></figure>

| 工作负载（TPC-H Q6 @ SF100） | v1.5.5（同步） | v2.0.0-dev（异步） | 加速倍率 | 备注 |
| :--- | ---: | ---: | ---: | :--- |
| **S3 Parquet**（单文件约 22 GB、约 4,880 RGs） | 8.230 s | **2.844 s** | **~2.89×** | 默认内存节流异步 I/O |
| **S3 Parquet（调优后）** | 8.230 s | **2.227 s** | **~3.70×** | `read_ahead_depth=64`、`async_threads=48`、重试 8 次（较未调优 **−21.7%**） |
| **S3 CSV**（单文件 80.89 GB） | 877.563 s | **45.264 s** | **~19.39×** | 单项最大幅提升（近 20 倍） |
| **S3 小文件 Parquet**（976 文件 × 5 RGs，每文件约 22 MB） | 9.344 s | **2.945 s** | **~3.17×** | 消除逐文件串行等待 |
| **冷启动本地 SSD**（Solid-State Drive，固态硬盘；Apple M4 Max，14 核，36 GB RAM） | 1.321 s | **0.883 s** | **~1.50×** | 每轮执行 `purge`（约快 33%） |

<figure class="mfig-figure"><img src="/images/duckdb-2-0/official-q6-throughput-3way.svg" alt="官方三方对比 Q6 网络吞吐量图表：v1.5.5、默认 v2.0.0-dev 与调优版 v2.0.0-dev" width="750" height="450" loading="lazy" /><figcaption class="mfig-caption">FIG 04 // 官方三方 S3 吞吐量对比：v1.5.5、默认 v2.0.0-dev 与调优版 v2.0.0-dev（<code>read_ahead_depth=64</code>、<code>async_threads=48</code>）。来源：<a href="https://duckdb.org/2026/07/31/asynchronous-io.html" target="_blank" rel="noopener noreferrer">duckdb.org/2026/07/31/asynchronous-io.html</a>。</figcaption></figure>

#### Row Group 大小对性能的影响（单个 S3 Parquet 文件，DuckDB 2.0.0-dev）

由于 DuckDB 以单个 **Row Group** 为单位派发异步任务，过大的行组虽然能缩小文件体积，却会严重限制并行度并拖慢查询：

| 每组行数（Rows / RG） | Row Group 数量 | 单组大致大小 | 文件总大小 | Q6 耗时 |
| ---: | ---: | ---: | ---: | ---: |
| 122,880 | 4,886 | ~4 MB | ~21,600 MB | 2.74 s |
| **1,966,080** | **306** | **~70 MB** | **~21,400 MB** | **2.11 s（最快）** |
| 9,375,593 | 64 | ~320 MB | ~20,500 MB | 2.27 s |
| 62,914,560 | 10 | ~1,500 MB | ~14,700 MB | 3.69 s |
| 150,009,476 | 4 | ~3,200 MB | ~12,800 MB | 8.01 s |
| 600,037,902 | 1 | ~12,300 MB | ~12,300 MB | **25.26 s** |

#### 并发查询实测（S3 SF100 Parquet 同时执行 Q1、Q6、Q9、Q18）

| 版本 | 内存上限 | 总耗时（Wall-Clock） | 平均 CPU（共 64） | 峰值 CPU | 峰值带宽 | 峰值 RSS |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: |
| v1.5.5 | 默认 | 35.8 s | 5.9 | 35.7 | 10.7 Gbit/s | 14.5 GB |
| **v2.0.0-dev** | **默认** | **15.6 s** | **48.1** | **64.0** | **24.9 Gbit/s** | 20.1 GB |
| v1.5.5 | 16 GB | 35.6 s | 6.1 | 25.7 | 17.4 Gbit/s | 14.1 GB |
| **v2.0.0-dev** | **16 GB** | **22.7 s** | **35.2** | **63.4** | **24.8 Gbit/s** | 15.7 GB |
| v1.5.5 | 8 GB | 35.9 s | 6.9 | 38.8 | 16.8 Gbit/s | 10.4 GB |
| **v2.0.0-dev** | **8 GB** | **24.2 s** | **30.3** | **63.7** | **25.0 Gbit/s** | 11.5 GB |

*（注：8 GB 上限下出现 11.5 GB **RSS**（Resident Set Size，常驻内存大小），是因为 **`jemalloc`** 内存分配器会将刚释放的页面保留约 1 秒以便重用。）*

<figure class="mfig-figure"><img src="/images/duckdb-2-0/fig01-async-io-benchmarks.zh-hans.svg" alt="DuckDB 2.0 Async I/O TPC-H Q6 SF100 基准测试摘要图表（简体中文）" width="600" height="762" loading="lazy" /><figcaption class="mfig-caption">FIG 05 // DuckDB 2.0 Async I/O 官方 TPC-H Q6 @ SF100 基准测试、Row Group 最佳甜蜜点与并发查询 CPU 使用率总览。数据来源：<a href="https://duckdb.org/2026/07/31/asynchronous-io.html" target="_blank" rel="noopener noreferrer">DuckDB Engineering Blog</a>。</figcaption></figure>

---

## 4. CLI Agent Mode：专为 AI 编程代理设计

Claude Code、Codex、Cursor、Gemini CLI、GitHub Copilot、Goose 和 Amp 等 AI 代理经常通过管道调用 `duckdb -c "..."`。**Agent Mode** 会自动检测代理环境，调整输出格式、错误结构与安全上限，避免冗长表格挤爆模型上下文窗口。

**自动启用需同时满足三项条件：**
1. 检测到代理环境变量（`AI_AGENT`、`AGENT`、`CLAUDECODE`、`CODEX_CI`、`CODEX_SANDBOX`、`CODEX_THREAD_ID`、`CURSOR_AGENT`、`GEMINI_CLI`、`COPILOT_AGENT`、`COPILOT_CLI`、`COPILOT_AGENT_SESSION_ID`）。
2. `stdout` 非交互式终端（通过管道导出）。
3. 未指定明确输出格式标志（`-csv`、`-json`、`-markdown`）。

可用 `-agent`、`-no-agent` 或 `DUCKDB_AGENT_MODE=1/0` 手动覆盖；执行 `.show` 可查看当前 `agent: <name>` 状态。

### 核心行为变化与官方评测

- **紧凑 Markdown 表格：** 将列类型放入表头（`| name:VARCHAR | n:BIGINT |`），移除对齐空格——体积比传统方框表格小 **25–65%**。
- **明确截断与字节上限：** **1,000 行**且 **10,000 字节**内完整输出；超出则显示前 20 + 后 20 行，中间以 `… N rows omitted …` 标注，并在页脚提示 `.maxbytes 0`。单个单元格上限 **500 字符**（`.maxcellwidth N`）。
- **失控查询提前终止：** 超过上限后再流式处理 **100,000 行**即刻中止——例如 `FROM range(1_000_000_000);` 仅需 **30 ms** 即返回 `first 20 of at least 102400 rows`。
- **与顺序无关的结果哈希（Hash）：** 附在页脚并可区分 `NULL` 与 `'NULL'`（提前终止时省略）。
- **JSON 错误输出（`errors_as_json`）：** 输出至 `stderr` 并移除冗余 `candidates` 数组，每次“找不到匹配函数”错误可节省约 **2.7 kB**。
- **精简 `EXPLAIN` 与成本提示：** 支持 `EXPLAIN (FORMAT compact)`；预估扫描 **≥ 1,000,000 行**时先在 `stderr` 输出 `estimate: ~X rows read...`，每 **5 秒**报告一次进度，并精简 `.tables` 与启动横幅（`.startup_text none`）。

官方在 **TPC-H SF100 纯英文提问评测**（共 22 题，在 Claude Code / Claude Fable 5.1 下各运行 3 次 Agent Mode 与 3 次 `-no-agent`）：
- **正确率：** **132 / 132** 全数答对。
- **模型读取的 DuckDB 输出 Token：** **123.6k → 50.8k（−59%）**。
- **官方坦诚披露的局限：** 该测试中端到端总成本与耗时并未明显下降，因为每一轮都需要重读庞大的系统提示词（省下的输出 Token 仅占总输入约 **0.5%**），且 Agent Mode 总轮数略多（**237 vs. 224**）。

<figure class="mfig-figure"><img src="/images/duckdb-2-0/fig02-agent-mode-and-breaking-changes.zh-hans.svg" alt="DuckDB 2.0 Agent Mode Token 节省与五大关键破坏性变更图表（简体中文）" width="600" height="790" loading="lazy" /><figcaption class="mfig-caption">FIG 06 // Agent Mode 输出 Token 节省幅度（123.6k → 50.8k，−59%，132/132 正确）与 DuckDB 2.0.0 LTS 五大高影响破坏性变更。数据来源：<a href="https://duckdb.org/2026/10/09/agent-mode.html" target="_blank" rel="noopener noreferrer">agent-mode.html</a> 与 <a href="https://duckdb.org/docs/2.0/operations_manual/migration.html" target="_blank" rel="noopener noreferrer">migration.html</a>。</figcaption></figure>

---

## 5. `VARIANT`、PEG Parser、C API v2 与扩展生态

- **一等公民 `VARIANT` 类型（端到端分拆）：** 于 DuckDB 1.5 初次登场、2.0 正式完整集成。**`VARIANT`** 以带类型的列式结构存储半结构化数据（如 JSON），自动检测常见结构并**“分拆（shredding）”**成高压缩子列，支持从存储层直接分拆执行、扫描提取下推、Parquet 读写分拆，以及 `variant_*` 函数（`variant_type`、`variant_keys`、`variant_contains`）。
- **全新 PEG Parser（默认）：** 替代自 2018 年首笔 commit 起沿用的 PostgreSQL 衍生 **YACC/Bison LALR(1)**（Look-Ahead LR(1)）语法分析器。动机如同 Python 3.9 的 [PEP 617](https://peps.python.org/pep-0617/)，**PEG** 消除了 `shift/reduce` 与 `reduce/reduce` 冲突，让扩展能够**在运行期动态扩展 SQL 语法**并提供更精确的错误定位。如需回退，可执行 `INSTALL AND LOAD legacy_parser; SET enable_legacy_parser = true;`。
- **C API v2（测试阶段／非稳定）：** 新版 **API**（Application Programming Interface，应用程序接口）开放更底层引擎能力（自定义文件系统与表函数），在 GitHub Discussion `#27525` 收集反馈。
- **自托管扩展仓库：** 企业可自行托管并以 RSA 签名扩展（本地、`https`、`s3`），通过 `CREATE EXTENSION REPOSITORY my_repo WITH PREFIX 'https://extensions.example.org';` 固定公钥并输出 **SHA-256** 指纹。
- **窗口函数扩展：** 窗口函数正式成为目录条目（通过 `ExtensionLoader` 注册 `WindowFunction`），可在 `duckdb_functions()` 与 `.manual` 中检索。

### SQL 语法亮点与核心扩展更新

- **触发器（`CREATE TRIGGER` / `DROP TRIGGER`）：** 支持 `BEFORE`/`AFTER`、`FOR EACH ROW` 与 `FOR EACH STATEMENT`、过渡表（`REFERENCING OLD/NEW TABLE`）、单事件多触发器与 `RETURNING`，为增量物化视图（Materialized Views）铺路。*（目前限制：`BEFORE ... FOR EACH ROW` 与 `UPDATE ... FOR EACH ROW` 等部分组合尚未支持。）*
- **友好 SQL 与 CLI 精选：** `$variable` 简写（替代 `getvariable('x')`）、**CTE**（Common Table Expressions，通用表表达式）**内数据修改**（**DML**，Data Manipulation Language：`INSERT`/`UPDATE`/`DELETE`/`COPY`）、**`NEAREST` Join**（近似 top-k 相似度检索）、嵌套 Schema（`CREATE SCHEMA finance.reports;`）、JSON 修改函数（`json_set`、`json_insert`、`json_replace`、`json_remove`）、`FETCH FIRST`、`GROUP BY UNNEST`、`CREATE SECURE VIEW`、PostgreSQL 风格 `SHOW <setting>`、`setval()`、GeoJSON/GeoJSONL 导出、Python **Appender**（`with con.appender("table") as appender:`）、美化 `.schema`、行内 `.manual <fn>`、计算器模式（`6*7;`）、`.history` / `shell_history()` 以及离线 Markdown/PDF 文档下载。
- **核心扩展：** **DuckLake 1.1**（[发布公告](https://ducklake.select/2026/10/21/ducklake-11/)）、**Iceberg** REST catalog `ATTACH` 选项升级、**Delta** 支持分区 `CREATE TABLE`／时间旅行／`VARIANT`，以及将 **ICU**（International Components for Unicode）**彻底移出核心构建**——`icu` 扩展改用仅约 **45 kB** 的压缩 **IANA**（Internet Assigned Numbers Authority）时区数据原生实现，速度更快且行为一致。

---

## 6. 破坏性变更与升级检查表

升级生产环境至 DuckDB 2.0.0+ 前，请逐项核对以下破坏性变更：

| 领域 | DuckDB 2.0 变更内容 | 临时兼容标志／建议做法 |
| :--- | :--- | :--- |
| **Storage Version 69** | 新创建的数据库文件**无法由 DuckDB < 2.0 读取**（旧版仅支持 64–68）。旧文件仍可原地读写。 | `-storage-version v1.5.6`、`storage_compatibility_version`，或用 `EXPORT`/`IMPORT DATABASE` 升级。 |
| **单箭头 Lambda** | `x -> x + 1` 默认停用，请改用 `lambda x: x + 1`。 | `SET lambda_syntax = 'enable_single_arrow';`（*v2.1 将彻底移除*）。 |
| **PEG Parser 语义差异** | `~` / `!~` 改为**部分**正则表达式匹配（`'abc' ~ 'b'` → `true`）；阶乘 `!` 优先级提高（`2 * 3!` → `12`）；`X'…'` / `B'…'` 转为 `BLOB` / `BITSTRING`。 | `SET regex_match_operator_semantics = 'full';` 或改载 `legacy_parser` 扩展。 |
| **事务内错误直接中止** | 显式事务内的语法／绑定错误现在会直接中止事务（需执行 `ROLLBACK`）。 | `SET default_transaction_invalidation_policy = 'SYNTACTIC_ERRORS_DO_NOT_INVALIDATE';` |
| **整数除零 / 取模** | `//` 与 `%` 除以零改为抛出错误（普通浮点 `1 / 0` 仍返回 `inf`）。 | `TRY(1 // 0)` 或 `SET error_on_division_by_zero = false`。 |
| **未指定类型的 `NULL` 列** | 保留 `NULL` 类型而非默认转为 `INTEGER`。 | 显式转换（`NULL::VARCHAR`）或 `SET legacy_disable_null_type = true;`。 |
| **`MERGE INTO` 多重匹配** | SQL 合并／更新插入（upsert）语句于 2.0.0 改为报错，但因序列化性能严重回退，**已在 2.0.1 回滚（`#28701`）**。 | 2.0.1 中 `MERGE` 与 `UPDATE ... FROM` 恢复应用所有匹配行；正式修复排定在 2.1。 |
| **`preserve_identifier_case`** | 类型从 `BOOLEAN` 改为 `VARCHAR`（`'preserve_case'`、`'lowercase'`、`'uppercase'`）。 | 过渡期仍兼容布尔值映射。 |
| **S3 URL 参数** | `?s3_access_key_id=...` 默认停用（会被视作对象键名）。 | 改用 DuckDB `SECRET`，或 `SET s3_enable_deprecated_url_parameters = true`。 |
| **移除／弃用设置** | 移除 `custom_profiling_settings`（改用 `tracked_metrics`）、`enable_http_logging`/`http_logging_output`（改用 `CALL enable_logging('HTTP')`）；弃用 `profiling_mode` / `logging_storage`（2.0.1 改名 `shell_log_sink`）。 | 同步更新自动化脚本与配置文件。 |
| **Python 与编译工具链** | 需 **Python 3.11+**、**C++17**（从 C++11 升级），默认编译器切换为 **Clang**（Windows CLI 使用 Clang，多数核心扩展维持 MSVC）；弃用 Amalgamation 构建。 | 更新 CI/CD 构建容器与 Python 环境。 |
| **平台逐步退场** | **`osx_amd64`**（macOS x86_64）2.0 仍构建核心但将于 **v2.1 移除**；**`wasm_mvp`**（**WebAssembly** **MVP**，Minimum Viable Product）已于 2.0.1 停止支持（请改用 `wasm_eh`［Exception Handling］/ `wasm_threads`）。 | 规划迁移至 Apple Silicon 与新版 Wasm 目标。 |

---

## 7. 一个月后的关键补丁：DuckDB 2.0.1 LTS（2026 年 11 月 20 日）

如果现在准备引入 DuckDB 2.0，建议直接部署 **2.0.1 LTS**（或更新版本），它包含四项关键修复与升级：

1. **回滚 `MERGE` / `UPDATE ... FROM` 行为（`#28701`）：** 移除 2.0.0 引发严重序列化开销的多重匹配检查。
2. **新增 Sirius（NVIDIA GPU 核心扩展）：** 在 Linux x86-64/arm64 上支持原生 **GPU**（Graphics Processing Unit，图形处理器）查询执行（CUDA 12/13、约 1 GB 后端下载、不支持算子自动回退 CPU）。
3. **仅用主机名注册扩展仓库：** `CREATE EXTENSION REPOSITORY duckdb.org;` 可通过 HTTPS 的 `.well-known/duckdb-extension-repo.json` 自动发现；`allow_extension_repositories` 默认值从 `undecided` 改为 `hosts`。
4. **安全与内存可靠性修复：** 针对 Linux 内核 `MADV_FREE` 静默数据丢失（**`CVE-2026-97945`**，**CVE** 为 Common Vulnerabilities and Exposures）将内置 `jemalloc` 设为 `muzzy_decay_ms:0`（`#28267`）；修复 `enable_external_access=false` 时的远程路径遍历与 `SECRET` 作用域匹配（`#28684`）；修补 Brotli 解码器漏洞（**`CVE-2026-111497`**，`#27791`）；并修复筛选 DuckDB 1.x 文件时漏掉 `NULL` 行的缺陷（`#28355`）。

<p class="mfig-source-note"><strong>完整官方参考链接：</strong> <a href="https://duckdb.org/2026/10/21/announcing-duckdb-200.html" target="_blank" rel="noopener noreferrer">Announcing DuckDB 2.0.0 LTS “Cinnamon Teal”</a> · <a href="https://github.com/duckdb/duckdb/releases/tag/v2.0.0" target="_blank" rel="noopener noreferrer">GitHub v2.0.0 Release</a> · <a href="https://duckdb.org/2026/11/20/announcing-duckdb-201.html" target="_blank" rel="noopener noreferrer">Announcing DuckDB 2.0.1 LTS</a> · <a href="https://duckdb.org/2026/07/31/asynchronous-io.html" target="_blank" rel="noopener noreferrer">Asynchronous I/O in DuckDB</a> · <a href="https://duckdb.org/2026/10/09/agent-mode.html" target="_blank" rel="noopener noreferrer">Agent Mode in the DuckDB CLI</a> · <a href="https://duckdb.org/2026/08/20/duckdb-20-peg-parser.html" target="_blank" rel="noopener noreferrer">DuckDB v2.0 PEG Parser</a> · <a href="https://duckdb.org/2026/10/26/gems-of-duckdb-200.html" target="_blank" rel="noopener noreferrer">Gems of DuckDB 2.0.0</a> · <a href="https://duckdb.org/docs/2.0/operations_manual/migration.html" target="_blank" rel="noopener noreferrer">Migration Guide</a> · <a href="https://duckdb.org/docs/2.0/quack/overview.html" target="_blank" rel="noopener noreferrer">Quack Docs</a> · <a href="https://duckdb.org/docs/2.0/sql/data_types/variant.html" target="_blank" rel="noopener noreferrer">VARIANT Docs</a> · <a href="https://duckdb.org/docs/2.0/sql/statements/create_trigger.html" target="_blank" rel="noopener noreferrer">CREATE TRIGGER Docs</a> · <a href="https://ducklake.select/2026/10/21/ducklake-11/" target="_blank" rel="noopener noreferrer">DuckLake 1.1</a> · <a href="https://peps.python.org/pep-0617/" target="_blank" rel="noopener noreferrer">Python PEP 617</a></p>
