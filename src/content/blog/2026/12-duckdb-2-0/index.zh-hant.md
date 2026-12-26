---
title: "DuckDB 2.0.0 LTS「Cinnamon Teal」深度解析：Async I/O 基準測試、Agent Mode、PEG Parser 與破壞性變更清單"
description: "深入解析 DuckDB 2.0.0 LTS「Cinnamon Teal」與 2.0.1 修補版：Quack 伺服器模式、官方驗證的 TPC-H Q6 Async I/O 效能（S3 CSV 最高 19.4×）、CLI Agent Mode（輸出 Token −59%）、PEG Parser 語意變化與完整升級檢查表。"
pubDate: 2026-12-26T15:20:00+01:00
category: "Databases"
cardImage: "./cover.webp"
cardImageAlt: "DuckDB 2.0.0 LTS Cinnamon Teal 官方主視覺封面，黃色漸層背景搭配飛行水鴨的點陣剪影"
tags: ["DuckDB", "SQL", "OLAP", "Async IO", "PEG Parser", "Benchmarks", "Databases"]
author: "Alex.Hsiao"
featured: false
readTime: "11 分鐘閱讀"
---

# DuckDB 2.0.0 LTS「Cinnamon Teal」深度解析：Async I/O 基準測試、Agent Mode、PEG Parser 與破壞性變更清單

於 **2026 年 10 月 21 日**正式發布的 **DuckDB 2.0.0 LTS（「Cinnamon Teal」）**，是這套嵌入式 **OLAP**（Online Analytical Processing，線上分析處理）資料庫史上規模最大的一次里程碑——自 DuckDB 1.5（2026 年 3 月）以來累積近 **20,000 筆 commits**。DuckDB 2.0 不再只是一套單純的內嵌式分析函式庫，而是進化為多模式資料引擎：導入可投入生產的 **Quack** 網路伺服器協定、能打滿 25 Gbit/s 雲端頻寬的 **Asynchronous I/O（`Async I/O`，非同步 I/O）** 架構、取代 2018 年舊版語法分析器的 **PEG Parser**（Parsing Expression Grammar，解析表達式文法）、端到端**分拆（Shredding）的 `VARIANT` 型別**，以及專為 AI 程式設計代理打造的 **CLI**（Command-Line Interface，命令列介面）**Agent Mode**。

<p class="mfig-source-note"><strong>原文來源：</strong> <a href="https://duckdb.org/2026/10/21/announcing-duckdb-200.html" target="_blank" rel="noopener noreferrer">Announcing DuckDB 2.0.0 LTS “Cinnamon Teal”</a> · <a href="https://github.com/duckdb/duckdb/releases/tag/v2.0.0" target="_blank" rel="noopener noreferrer">GitHub Release v2.0.0</a> · <a href="https://duckdb.org/2026/11/20/announcing-duckdb-201.html" target="_blank" rel="noopener noreferrer">Announcing DuckDB 2.0.1 LTS</a> · <a href="https://duckdb.org/docs/2.0/operations_manual/migration.html" target="_blank" rel="noopener noreferrer">Migrating to DuckDB 2.0</a></p>

<figure class="mfig-figure"><img src="/images/duckdb-2-0/official-duckdb-logo.svg" alt="DuckDB 官方橫式標誌與文字商標" width="500" height="144" loading="lazy" /><figcaption class="mfig-caption">FIG 01 // DuckDB 官方橫式標誌（淺色模式）。來源：<a href="https://duckdb.org/images/designmanual/DuckDB_inline-lightmode.svg" target="_blank" rel="noopener noreferrer">duckdb.org/images/designmanual</a>。</figcaption></figure>

---

## 1. 版本定位與 LTS 支援週期

本次 **LTS**（Long-Term Support，長期支援版）代號 **「Cinnamon Teal」**（*Spatula cyanoptera*，桂紅鴨）延續 DuckDB 以水鳥命名的傳統，下一代 **DuckDB 2.1（「Islandica」）** 預計於 2027 年上半年推出。為了讓生產環境安全跨越全新的 **Storage Version 69** 儲存格式與 **PEG Parser** 變更，官方規劃了重疊的支援視窗：

| 版本分支 | 發布 / 關鍵時點 | 支援狀態 |
| :--- | :--- | :--- |
| **DuckDB 2.0 LTS**（*Cinnamon Teal*） | 2026-10-21（修補版 **2.0.1** 於 2026-11-20） | 支援至**至少 2027 年 10 月** |
| **DuckDB 1.5** | 2026-03-09（1.5.3 導入 Quack 預覽版） | 延長支援至 **2027 年 3 月**（遷移緩衝期） |
| **DuckDB 1.4 LTS**（*Andium*） | 前一代 LTS 分支 | 已於 **2026 年 11 月 17 日 EOL**（終止支援） |

---

## 2. 伺服器化能力：Quack 協定與 `CONNECT`

DuckDB 自第一天起就是行程內（in-process）資料庫，直接嵌入 Python、R、Node.js 或 CLI 執行檔。繼 DuckDB 1.5.3（2026 年 5 月）釋出預覽版 **`quack`** 協定後，**DuckDB 2.0.0** 正式提供穩定度與效能大幅強化的 **`quack`** 擴充套件，並新增 **`CONNECT`** **SQL**（Structured Query Language，結構化查詢語言）敘述取代先前的 `remote.query($$...$$)`。

```sql
-- 伺服器端
CALL quack_serve(token = 'my_token');
CREATE TABLE events (date DATE, name VARCHAR);
INSERT INTO events VALUES ('2027-04-07', 'DuckCon #8');

-- 用戶端
ATTACH 'quack:localhost' AS qk (TOKEN 'my_token');
CONNECT qk;
SELECT * FROM events;
```

- **安全性預設值：** `quack_serve` 預設僅監聽 `localhost`。若需跨機器遠端存取，應置於支援 **TLS**（Transport Layer Security，傳輸層安全性）終止的反向代理後方；`allow_other_hostname` 僅供測試用途。
- **跨資料庫遠端下推（Remote Pushdown Optimizer）：** `CONNECT` 亦支援 **PostgreSQL** 與 **MySQL** 等遠端資料庫。全新的**遠端下推最佳化器**會直接把 SQL 推至遠端引擎執行，而非把整張資料表拉回本機。（DuckDB 2.0.1 的 `postgres` 擴充預設對單資料庫查詢啟用遠端下推，可用 `SET pg_enable_remote_pushdown = false` 關閉。）
- **CLI 快捷參數：** 新增 `duckdb -serve` 與 `duckdb -connect`。

---

## 3. Asynchronous I/O：架構與官方 TPC-H 基準測試

過去 DuckDB 的同步 **I/O**（Input/Output，輸入／輸出）將網路讀取綁在查詢運算執行緒上。掃描位於 **S3**（Amazon Simple Storage Service）的 Parquet 或 **CSV**（Comma-Separated Values，逗號分隔值）檔案時，運算執行緒大量時間都在等待 HTTP 往返，導致 **CPU** 與 **NIC**（Network Interface Card，網路介面卡）頻寬雙雙閒置。

DuckDB 2.0 為 **Parquet**、**未壓縮且可定位的 UTF-8 CSV**，以及 **DuckDB 原生儲存格式**導入完全解耦的 **Asynchronous I/O** 層（未來計畫評估 Linux `io_uring` 與 JSON 非同步讀取）。

<figure class="mfig-figure"><img src="/images/duckdb-2-0/official-async-arch.svg" alt="DuckDB 官方 Async I/O 架構圖，展示解耦的 REGULAR 運算執行緒池與 ASYNC I/O 執行緒池" width="750" height="240" loading="lazy" /><figcaption class="mfig-caption">FIG 02 // DuckDB 官方 Async I/O 架構圖：將 <code>REGULAR</code> 運算執行緒池與 <code>ASYNC</code> I/O 執行緒池分離。來源：<a href="https://duckdb.org/2026/07/31/asynchronous-io.html" target="_blank" rel="noopener noreferrer">duckdb.org/2026/07/31/asynchronous-io.html</a>。</figcaption></figure>

### 雙執行緒池與預讀深度控制

- **`REGULAR` 池：** 預設每顆可用 CPU 執行緒配置 1 條執行緒，負責解碼、Join 與聚合（閒置時也可協助 I/O）。
- **`ASYNC` 池：** 預設為 `4 × 系統執行緒數`（上限 **256**），專責處理阻塞與遠端 I/O 等待。
- **任務切割與 `read_ahead_depth`：** Parquet 每個工作對應 1 個 **Row Group（RG，列群組**，依欄位投影與條件下推拆成位元組區間抓取任務）；CSV 則對應固定位元組區間緩衝區。
  - `SET read_ahead_depth = -1`（**預設**）：不限深度，由暫存記憶體管理器動態節流（Join、排序、視窗函式需要記憶體時自動縮減）。
  - `SET read_ahead_depth = N`（`N > 0`）：最多預讀 `N` 個工作，不設記憶體上限。
  - `SET read_ahead_depth = 0`：關閉預讀（僅非同步排程當前工作）。

### 官方 TPC-H Q6 @ SF100 基準測試結果

以下 S3 基準測試皆出自 DuckDB 官方工程部落格，測量 **TPC-H**（Transaction Processing Performance Council benchmark H）Query 6 於 **SF100**（Scale Factor 100，`lineitem` 共 **600,037,902 列**）的表現。測試環境為 AWS EC2 **`r7i.16xlarge`**（64 vCPU、512 GB RAM、與 S3 同區域、經 `s5cmd` 驗證達 **25 Gbit/s** NIC），關閉快取（`SET enable_external_file_cache = false;`）取 **5 次平均值**。

<figure class="mfig-figure"><img src="/images/duckdb-2-0/official-sync-vs-async.svg" alt="DuckDB 官方 S3 網路吞吐量對比圖，比較同步版 v1.5.5 與非同步版 v2.0.0" width="750" height="449" loading="lazy" /><figcaption class="mfig-caption">FIG 03 // 官方 S3 網路吞吐量對比：同步版 DuckDB v1.5.5（約 5 Gbit/s）對比非同步版 DuckDB v2.0.0 逼近 25 Gbit/s 頻寬上限。來源：<a href="https://duckdb.org/2026/10/21/announcing-duckdb-200.html" target="_blank" rel="noopener noreferrer">duckdb.org/2026/10/21/announcing-duckdb-200.html</a>。</figcaption></figure>

| 工作負載（TPC-H Q6 @ SF100） | v1.5.5（同步） | v2.0.0-dev（非同步） | 加速倍率 | 備註 |
| :--- | ---: | ---: | ---: | :--- |
| **S3 Parquet**（單檔約 22 GB、約 4,880 RGs） | 8.230 s | **2.844 s** | **~2.89×** | 預設記憶體節流非同步 I/O |
| **S3 Parquet（調校後）** | 8.230 s | **2.227 s** | **~3.70×** | `read_ahead_depth=64`、`async_threads=48`、重試 8 次（較未調校 **−21.7%**） |
| **S3 CSV**（單檔 80.89 GB） | 877.563 s | **45.264 s** | **~19.39×** | 單項最大幅提升（近 20 倍） |
| **S3 小檔案 Parquet**（976 檔 × 5 RGs，每檔約 22 MB） | 9.344 s | **2.945 s** | **~3.17×** | 消除逐檔循序等待 |
| **冷啟動本機 SSD**（Solid-State Drive，固態硬碟；Apple M4 Max，14 核心，36 GB RAM） | 1.321 s | **0.883 s** | **~1.50×** | 每輪執行 `purge`（約快 33%） |

<figure class="mfig-figure"><img src="/images/duckdb-2-0/official-q6-throughput-3way.svg" alt="官方三方對比 Q6 網路吞吐量圖表：v1.5.5、預設 v2.0.0-dev 與調校版 v2.0.0-dev" width="750" height="450" loading="lazy" /><figcaption class="mfig-caption">FIG 04 // 官方三方 S3 吞吐量對比：v1.5.5、預設 v2.0.0-dev 與調校版 v2.0.0-dev（<code>read_ahead_depth=64</code>、<code>async_threads=48</code>）。來源：<a href="https://duckdb.org/2026/07/31/asynchronous-io.html" target="_blank" rel="noopener noreferrer">duckdb.org/2026/07/31/asynchronous-io.html</a>。</figcaption></figure>

#### Row Group 大小對效能的影響（單一 S3 Parquet 檔，DuckDB 2.0.0-dev）

由於 DuckDB 以單一 **Row Group** 為單位派發非同步任務，過大的列群組雖然能縮小檔案體積，卻會嚴重限制並行度並拖慢查詢：

| 每組列數（Rows / RG） | Row Group 數量 | 單組約略大小 | 檔案總大小 | Q6 耗時 |
| ---: | ---: | ---: | ---: | ---: |
| 122,880 | 4,886 | ~4 MB | ~21,600 MB | 2.74 s |
| **1,966,080** | **306** | **~70 MB** | **~21,400 MB** | **2.11 s（最快）** |
| 9,375,593 | 64 | ~320 MB | ~20,500 MB | 2.27 s |
| 62,914,560 | 10 | ~1,500 MB | ~14,700 MB | 3.69 s |
| 150,009,476 | 4 | ~3,200 MB | ~12,800 MB | 8.01 s |
| 600,037,902 | 1 | ~12,300 MB | ~12,300 MB | **25.26 s** |

#### 並行查詢實測（S3 SF100 Parquet 同時執行 Q1、Q6、Q9、Q18）

| 版本 | 記憶體上限 | 總耗時（Wall-Clock） | 平均 CPU（共 64） | 峰值 CPU | 峰值頻寬 | 峰值 RSS |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: |
| v1.5.5 | 預設 | 35.8 s | 5.9 | 35.7 | 10.7 Gbit/s | 14.5 GB |
| **v2.0.0-dev** | **預設** | **15.6 s** | **48.1** | **64.0** | **24.9 Gbit/s** | 20.1 GB |
| v1.5.5 | 16 GB | 35.6 s | 6.1 | 25.7 | 17.4 Gbit/s | 14.1 GB |
| **v2.0.0-dev** | **16 GB** | **22.7 s** | **35.2** | **63.4** | **24.8 Gbit/s** | 15.7 GB |
| v1.5.5 | 8 GB | 35.9 s | 6.9 | 38.8 | 16.8 Gbit/s | 10.4 GB |
| **v2.0.0-dev** | **8 GB** | **24.2 s** | **30.3** | **63.7** | **25.0 Gbit/s** | 11.5 GB |

*（註：8 GB 上限下出現 11.5 GB **RSS**（Resident Set Size，常駐記憶體大小），是因為 **`jemalloc`** 記憶體配置器會將剛釋放的頁面保留約 1 秒以便重用。）*

<figure class="mfig-figure"><img src="/images/duckdb-2-0/fig01-async-io-benchmarks.zh-hant.svg" alt="DuckDB 2.0 Async I/O TPC-H Q6 SF100 基準測試摘要圖表（繁體中文）" width="600" height="762" loading="lazy" /><figcaption class="mfig-caption">FIG 05 // DuckDB 2.0 Async I/O 官方 TPC-H Q6 @ SF100 基準測試、Row Group 最佳甜蜜點與並行查詢 CPU 使用率總覽。資料來源：<a href="https://duckdb.org/2026/07/31/asynchronous-io.html" target="_blank" rel="noopener noreferrer">DuckDB Engineering Blog</a>。</figcaption></figure>

---

## 4. CLI Agent Mode：專為 AI 程式代理設計

Claude Code、Codex、Cursor、Gemini CLI、GitHub Copilot、Goose 與 Amp 等 AI 代理經常透過管線執行 `duckdb -c "..."`。**Agent Mode** 會自動偵測代理環境，調整輸出格式、錯誤結構與安全上限，避免冗長表格塞爆模型 Context Window。

**自動啟用需同時滿足三項條件：**
1. 偵測到代理環境變數（`AI_AGENT`、`AGENT`、`CLAUDECODE`、`CODEX_CI`、`CODEX_SANDBOX`、`CODEX_THREAD_ID`、`CURSOR_AGENT`、`GEMINI_CLI`、`COPILOT_AGENT`、`COPILOT_CLI`、`COPILOT_AGENT_SESSION_ID`）。
2. `stdout` 非互動式終端機（經管線導出）。
3. 未指定明確輸出格式旗標（`-csv`、`-json`、`-markdown`）。

可用 `-agent`、`-no-agent` 或 `DUCKDB_AGENT_MODE=1/0` 手動覆寫；執行 `.show` 可確認目前 `agent: <name>` 狀態。

### 核心行為改變與官方評測

- **緊湊 Markdown 表格：** 將欄位型別放入表頭（`| name:VARCHAR | n:BIGINT |`），移除對齊空白——體積比傳統方框表格小 **25–65%**。
- **明確截斷與位元組上限：** **1,000 列**且 **10,000 位元組**內完整輸出；超過則顯示前 20 + 後 20 列，中間以 `… N rows omitted …` 標註，並於頁尾提示 `.maxbytes 0`。單一儲存格上限 **500 字元**（`.maxcellwidth N`）。
- **失控查詢提早終止：** 超過上限後再串流 **100,000 列**即刻中止——例如 `FROM range(1_000_000_000);` 僅需 **30 ms** 即回傳 `first 20 of at least 102400 rows`。
- **與順序無關的結果雜湊（Hash）：** 附於頁尾並可區分 `NULL` 與 `'NULL'`（提早終止時省略）。
- **JSON 錯誤輸出（`errors_as_json`）：** 輸出至 `stderr` 並移除冗餘 `candidates` 陣列，每次「找不到對應函式」錯誤可節省約 **2.7 kB**。
- **精簡 `EXPLAIN` 與成本提示：** 支援 `EXPLAIN (FORMAT compact)`；預估掃描 **≥ 1,000,000 列**時先在 `stderr` 輸出 `estimate: ~X rows read...`，每 **5 秒**回報一次進度，並精簡 `.tables` 與啟動橫幅（`.startup_text none`）。

官方在 **TPC-H SF100 純英文提問評測**（共 22 題，在 Claude Code / Claude Fable 5.1 下各跑 3 次 Agent Mode 與 3 次 `-no-agent`）：
- **正確率：** **132 / 132** 全數答對。
- **模型讀取的 DuckDB 輸出 Token：** **123.6k → 50.8k（−59%）**。
- **官方誠實揭露的限制：** 該測試中整體端到端成本與耗時並未明顯下降，原因是每一輪都必須重讀龐大的系統提示詞（省下的輸出 Token 僅占總輸入約 **0.5%**），且 Agent Mode 總輪數略多（**237 vs. 224**）。

<figure class="mfig-figure"><img src="/images/duckdb-2-0/fig02-agent-mode-and-breaking-changes.zh-hant.svg" alt="DuckDB 2.0 Agent Mode Token 節省與五大關鍵破壞性變更圖表（繁體中文）" width="600" height="790" loading="lazy" /><figcaption class="mfig-caption">FIG 06 // Agent Mode 輸出 Token 節省幅度（123.6k → 50.8k，−59%，132/132 正確）與 DuckDB 2.0.0 LTS 五大高影響破壞性變更。資料來源：<a href="https://duckdb.org/2026/10/09/agent-mode.html" target="_blank" rel="noopener noreferrer">agent-mode.html</a> 與 <a href="https://duckdb.org/docs/2.0/operations_manual/migration.html" target="_blank" rel="noopener noreferrer">migration.html</a>。</figcaption></figure>

---

## 5. `VARIANT`、PEG Parser、C API v2 與擴充生態

- **一等公民 `VARIANT` 型別（端到端分拆）：** 於 DuckDB 1.5 初登場、2.0 正式完整整合。**`VARIANT`** 以具型別的欄式結構儲存半結構化資料（如 JSON），自動偵測常見結構並**「分拆（shredding）」**成高壓縮子欄位，支援從儲存層直接分拆執行、掃描提取下推、Parquet 讀寫分拆，以及 `variant_*` 函式（`variant_type`、`variant_keys`、`variant_contains`）。
- **全新 PEG Parser（預設）：** 取代自 2018 年首筆 commit 起沿用的 PostgreSQL 衍生 **YACC/Bison LALR(1)**（Look-Ahead LR(1)）語法分析器。動機如同 Python 3.9 的 [PEP 617](https://peps.python.org/pep-0617/)，**PEG** 消除 `shift/reduce` 與 `reduce/reduce` 衝突，讓擴充套件能**在執行期動態擴展 SQL 語法**並提供更精確的錯誤定位。若需回退，可執行 `INSTALL AND LOAD legacy_parser; SET enable_legacy_parser = true;`。
- **C API v2（測試階段／非穩定）：** 新版 **API**（Application Programming Interface，應用程式介面）開放更底層引擎能力（自訂檔案系統與表格函式），於 GitHub Discussion `#27525` 蒐集回饋。
- **自託管擴充套件儲存庫：** 企業可自行託管並以 RSA 簽署擴充套件（本機、`https`、`s3`），透過 `CREATE EXTENSION REPOSITORY my_repo WITH PREFIX 'https://extensions.example.org';` 釘選公鑰並輸出 **SHA-256** 指紋。
- **視窗函式擴充：** 視窗函式正式成為目錄項目（透過 `ExtensionLoader` 註冊 `WindowFunction`），可在 `duckdb_functions()` 與 `.manual` 中查詢。

### SQL 語法亮點與核心擴充更新

- **觸發器（`CREATE TRIGGER` / `DROP TRIGGER`）：** 支援 `BEFORE`/`AFTER`、`FOR EACH ROW` 與 `FOR EACH STATEMENT`、過渡表（`REFERENCING OLD/NEW TABLE`）、單事件多觸發器與 `RETURNING`，為漸進式實體化檢視（Materialized Views）鋪路。*（目前限制：`BEFORE ... FOR EACH ROW` 與 `UPDATE ... FOR EACH ROW` 等部分組合尚未支援。）*
- **友善 SQL 與 CLI 精選：** `$variable` 簡寫（取代 `getvariable('x')`）、**CTE**（Common Table Expressions，通用表表達式）**內資料異動**（**DML**，Data Manipulation Language：`INSERT`/`UPDATE`/`DELETE`/`COPY`）、**`NEAREST` Join**（近似 top-k 相似度檢索）、巢狀 Schema（`CREATE SCHEMA finance.reports;`）、JSON 修改函式（`json_set`、`json_insert`、`json_replace`、`json_remove`）、`FETCH FIRST`、`GROUP BY UNNEST`、`CREATE SECURE VIEW`、PostgreSQL 風格 `SHOW <setting>`、`setval()`、GeoJSON/GeoJSONL 輸出、Python **Appender**（`with con.appender("table") as appender:`）、美化 `.schema`、行內 `.manual <fn>`、計算機模式（`6*7;`）、`.history` / `shell_history()` 以及離線 Markdown/PDF 文件下載。
- **核心擴充套件：** **DuckLake 1.1**（[發布公告](https://ducklake.select/2026/10/21/ducklake-11/)）、**Iceberg** REST catalog `ATTACH` 選項升級、**Delta** 支援分區 `CREATE TABLE`／時間旅行／`VARIANT`，以及將 **ICU**（International Components for Unicode）**徹底移出核心建置**——`icu` 擴充改用僅約 **45 kB** 的壓縮 **IANA**（Internet Assigned Numbers Authority）時區資料原生實作，速度更快且行為一致。

---

## 6. 破壞性變更與升級檢查表

升級生產環境至 DuckDB 2.0.0+ 前，請逐項核對以下破壞性變更：

| 領域 | DuckDB 2.0 變更內容 | 暫時相容旗標／建議作法 |
| :--- | :--- | :--- |
| **Storage Version 69** | 新建立的資料庫檔案**無法由 DuckDB < 2.0 讀取**（舊版僅支援 64–68）。舊檔案仍可原地讀寫。 | `-storage-version v1.5.6`、`storage_compatibility_version`，或以 `EXPORT`/`IMPORT DATABASE` 升級。 |
| **單箭頭 Lambda** | `x -> x + 1` 預設停用，請改用 `lambda x: x + 1`。 | `SET lambda_syntax = 'enable_single_arrow';`（*v2.1 將徹底移除*）。 |
| **PEG Parser 語意差異** | `~` / `!~` 改為**部分**正規表達式比對（`'abc' ~ 'b'` → `true`）；階乘 `!` 優先權提高（`2 * 3!` → `12`）；`X'…'` / `B'…'` 轉為 `BLOB` / `BITSTRING`。 | `SET regex_match_operator_semantics = 'full';` 或改載 `legacy_parser` 擴充。 |
| **交易中錯誤直接中止** | 顯式交易內的語法／繫結錯誤現在會直接中止交易（須執行 `ROLLBACK`）。 | `SET default_transaction_invalidation_policy = 'SYNTACTIC_ERRORS_DO_NOT_INVALIDATE';` |
| **整數除零 / 取餘數** | `//` 與 `%` 除以零改為拋出錯誤（一般浮點數 `1 / 0` 仍回傳 `inf`）。 | `TRY(1 // 0)` 或 `SET error_on_division_by_zero = false`。 |
| **未指定型別的 `NULL` 欄** | 保留 `NULL` 型別而非預設轉為 `INTEGER`。 | 顯式轉型（`NULL::VARCHAR`）或 `SET legacy_disable_null_type = true;`。 |
| **`MERGE INTO` 多重符合** | SQL 合併／更新插入（upsert）敘述於 2.0.0 改為報錯，但因序列化效能嚴重倒退，**已在 2.0.1 還原（`#28701`）**。 | 2.0.1 中 `MERGE` 與 `UPDATE ... FROM` 恢復套用所有符合列；正式修復排定於 2.1。 |
| **`preserve_identifier_case`** | 型別從 `BOOLEAN` 改為 `VARCHAR`（`'preserve_case'`、`'lowercase'`、`'uppercase'`）。 | 過渡期仍相容布林值對應。 |
| **S3 URL 參數** | `?s3_access_key_id=...` 預設停用（會被視為物件鍵名）。 | 改用 DuckDB `SECRET`，或 `SET s3_enable_deprecated_url_parameters = true`。 |
| **移除／棄用設定** | 移除 `custom_profiling_settings`（改用 `tracked_metrics`）、`enable_http_logging`/`http_logging_output`（改用 `CALL enable_logging('HTTP')`）；棄用 `profiling_mode` / `logging_storage`（2.0.1 改名 `shell_log_sink`）。 | 同步更新自動化腳本與設定檔。 |
| **Python 與編譯工具鏈** | 需 **Python 3.11+**、**C++17**（由 C++11 升級），預設編譯器切換為 **Clang**（Windows CLI 使用 Clang，多數核心擴充維持 MSVC）；棄用 Amalgamation 建置。 | 更新 CI/CD 建置容器與 Python 環境。 |
| **平台逐步退場** | **`osx_amd64`**（macOS x86_64）2.0 仍建置核心但將於 **v2.1 移除**；**`wasm_mvp`**（**WebAssembly** **MVP**，Minimum Viable Product）已於 2.0.1 停止支援（請改用 `wasm_eh`［Exception Handling］/ `wasm_threads`）。 | 規劃遷移至 Apple Silicon 與新版 Wasm 目標。 |

---

## 7. 一個月後的關鍵修補：DuckDB 2.0.1 LTS（2026 年 11 月 20 日）

若現在準備導入 DuckDB 2.0，建議直接部署 **2.0.1 LTS**（或更新版本），它涵蓋四項關鍵修正與升級：

1. **還原 `MERGE` / `UPDATE ... FROM` 行為（`#28701`）：** 移除 2.0.0 引發嚴重序列化開銷的多重符合檢查。
2. **新增 Sirius（NVIDIA GPU 核心擴充）：** 在 Linux x86-64/arm64 上支援原生 **GPU**（Graphics Processing Unit，圖形處理器）查詢執行（CUDA 12/13、約 1 GB 後端下載、不支援算子自動回退 CPU）。
3. **僅用主機名稱註冊擴充套件儲存庫：** `CREATE EXTENSION REPOSITORY duckdb.org;` 可透過 HTTPS 的 `.well-known/duckdb-extension-repo.json` 自動探索；`allow_extension_repositories` 預設值從 `undecided` 改為 `hosts`。
4. **安全性與記憶體穩定性修補：** 針對 Linux 核心 `MADV_FREE` 靜默資料遺失（**`CVE-2026-97945`**，**CVE** 為 Common Vulnerabilities and Exposures）將內建 `jemalloc` 設為 `muzzy_decay_ms:0`（`#28267`）；修正 `enable_external_access=false` 時的遠端路徑遍歷與 `SECRET` 範圍比對（`#28684`）；修補 Brotli 解碼器漏洞（**`CVE-2026-111497`**，`#27791`）；並修正篩選 DuckDB 1.x 檔案時漏掉 `NULL` 列的臭蟲（`#28355`）。

<p class="mfig-source-note"><strong>完整官方參考連結：</strong> <a href="https://duckdb.org/2026/10/21/announcing-duckdb-200.html" target="_blank" rel="noopener noreferrer">Announcing DuckDB 2.0.0 LTS “Cinnamon Teal”</a> · <a href="https://github.com/duckdb/duckdb/releases/tag/v2.0.0" target="_blank" rel="noopener noreferrer">GitHub v2.0.0 Release</a> · <a href="https://duckdb.org/2026/11/20/announcing-duckdb-201.html" target="_blank" rel="noopener noreferrer">Announcing DuckDB 2.0.1 LTS</a> · <a href="https://duckdb.org/2026/07/31/asynchronous-io.html" target="_blank" rel="noopener noreferrer">Asynchronous I/O in DuckDB</a> · <a href="https://duckdb.org/2026/10/09/agent-mode.html" target="_blank" rel="noopener noreferrer">Agent Mode in the DuckDB CLI</a> · <a href="https://duckdb.org/2026/08/20/duckdb-20-peg-parser.html" target="_blank" rel="noopener noreferrer">DuckDB v2.0 PEG Parser</a> · <a href="https://duckdb.org/2026/10/26/gems-of-duckdb-200.html" target="_blank" rel="noopener noreferrer">Gems of DuckDB 2.0.0</a> · <a href="https://duckdb.org/docs/2.0/operations_manual/migration.html" target="_blank" rel="noopener noreferrer">Migration Guide</a> · <a href="https://duckdb.org/docs/2.0/quack/overview.html" target="_blank" rel="noopener noreferrer">Quack Docs</a> · <a href="https://duckdb.org/docs/2.0/sql/data_types/variant.html" target="_blank" rel="noopener noreferrer">VARIANT Docs</a> · <a href="https://duckdb.org/docs/2.0/sql/statements/create_trigger.html" target="_blank" rel="noopener noreferrer">CREATE TRIGGER Docs</a> · <a href="https://ducklake.select/2026/10/21/ducklake-11/" target="_blank" rel="noopener noreferrer">DuckLake 1.1</a> · <a href="https://peps.python.org/pep-0617/" target="_blank" rel="noopener noreferrer">Python PEP 617</a></p>
