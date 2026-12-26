---
title: "DuckDB 2.0.0 LTS “Cinnamon Teal”: Async I/O Benchmarks, Agent Mode, PEG Parser, and Breaking Changes"
description: "A technical deep dive into DuckDB 2.0.0 LTS “Cinnamon Teal” and patch release 2.0.1: Quack server mode, verified TPC-H Q6 Async I/O benchmarks (up to 19.4× on S3 CSV), CLI Agent Mode (−59% output tokens), PEG parser shifts, and the full upgrade checklist."
pubDate: 2026-12-26T15:20:00+01:00
category: "Databases"
cardImage: "./cover.webp"
cardImageAlt: "Official DuckDB 2.0.0 LTS Cinnamon Teal hero artwork featuring a dot-matrix flying duck silhouette over a DuckDB yellow gradient"
tags: ["DuckDB", "SQL", "OLAP", "Async IO", "PEG Parser", "Benchmarks", "Databases"]
author: "Alex.Hsiao"
featured: false
readTime: "11 min read"
---

# DuckDB 2.0.0 LTS “Cinnamon Teal”: Async I/O Benchmarks, Agent Mode, PEG Parser, and Breaking Changes

Released on **October 21, 2026**, **DuckDB 2.0.0 LTS (“Cinnamon Teal”)** marks the largest engineering milestone in the history of the in-process **OLAP** (Online Analytical Processing) database—packing nearly **20,000 commits** since DuckDB 1.5 (March 2026). Rather than remaining solely an embedded analytics library, DuckDB 2.0 expands into a multi-mode engine: adding a production-oriented **Quack** network server protocol, a decoupled **Asynchronous I/O (`Async I/O`)** pipeline capable of saturating 25 Gbit/s cloud links, a **PEG Parser** (Parsing Expression Grammar) replacing its 2018 parser, end-to-end **shredded `VARIANT`** storage, and a dedicated **Agent Mode** in the **CLI** (Command-Line Interface) built for AI coding agents.

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://duckdb.org/2026/10/21/announcing-duckdb-200.html" target="_blank" rel="noopener noreferrer">Announcing DuckDB 2.0.0 LTS “Cinnamon Teal”</a> · <a href="https://github.com/duckdb/duckdb/releases/tag/v2.0.0" target="_blank" rel="noopener noreferrer">GitHub Release v2.0.0</a> · <a href="https://duckdb.org/2026/11/20/announcing-duckdb-201.html" target="_blank" rel="noopener noreferrer">Announcing DuckDB 2.0.1 LTS</a> · <a href="https://duckdb.org/docs/2.0/operations_manual/migration.html" target="_blank" rel="noopener noreferrer">Migrating to DuckDB 2.0</a></p>

<figure class="mfig-figure"><img src="/images/duckdb-2-0/official-duckdb-logo.svg" alt="Official DuckDB inline logo and wordmark" width="500" height="144" loading="lazy" /><figcaption class="mfig-caption">FIG 01 // Official DuckDB inline logo (light mode). Source: <a href="https://duckdb.org/images/designmanual/DuckDB_inline-lightmode.svg" target="_blank" rel="noopener noreferrer">duckdb.org/images/designmanual</a>.</figcaption></figure>

---

## 1. Release Snapshot and LTS Support Lifecycle

The **LTS** (Long-Term Support) codename **“Cinnamon Teal”** (*Spatula cyanoptera*) follows DuckDB’s waterfowl naming convention, with **DuckDB 2.1 (“Islandica”)** slated for the first half of 2027. To give production teams a safe migration window across the new **Storage Version 69** format and **PEG Parser** changes, the DuckDB team maintains overlapping support windows:

| Release Line | Release / Milestone | Support Status |
| :--- | :--- | :--- |
| **DuckDB 2.0 LTS** (*Cinnamon Teal*) | 2026-10-21 (patch **2.0.1** on 2026-11-20) | Supported until **at least October 2027** |
| **DuckDB 1.5** | 2026-03-09 (1.5.3 introduced Quack preview) | Extended support until **March 2027** (migration buffer) |
| **DuckDB 1.4 LTS** (*Andium*) | Prior LTS line | Reached **EOL** (End of Life) on **November 17, 2026** |

---

## 2. DuckDB as a Server: Quack Protocol and `CONNECT`

DuckDB has been in-process since day one, embedding directly inside Python, R, Node.js, or CLI binaries. After introducing a preview of the **`quack`** protocol in DuckDB 1.5.3 (May 2026), **DuckDB 2.0.0** shipping a polished, production-oriented **`quack`** extension alongside a new **SQL** (Structured Query Language) **`CONNECT`** statement that replaces `remote.query($$...$$)`.

```sql
-- Server
CALL quack_serve(token = 'my_token');
CREATE TABLE events (date DATE, name VARCHAR);
INSERT INTO events VALUES ('2027-04-07', 'DuckCon #8');

-- Client
ATTACH 'quack:localhost' AS qk (TOKEN 'my_token');
CONNECT qk;
SELECT * FROM events;
```

- **Security defaults:** `quack_serve` listens exclusively on `localhost` by default. For remote deployments, place DuckDB behind a **TLS**-terminating (Transport Layer Security) reverse proxy; `allow_other_hostname` is strictly for testing.
- **Beyond Quack (Remote Pushdown Optimizer):** `CONNECT` works with any supported remote database, including **PostgreSQL** and **MySQL**. A new **remote pushdown optimizer** ships SQL execution straight to the remote server rather than pulling full tables over the network. (In DuckDB 2.0.1, the `postgres` extension enables remote pushdown by default for single-database queries; disable via `SET pg_enable_remote_pushdown = false`.)
- **CLI shortcuts:** Start a server or attach directly with `duckdb -serve` and `duckdb -connect`.

---

## 3. Asynchronous I/O: Architecture and Verified TPC-H Benchmarks

Historically, DuckDB’s synchronous **I/O** (Input/Output) tied network reads to query execution threads. When scanning Parquet or **CSV** (Comma-Separated Values) objects from **S3** (Amazon Simple Storage Service), worker threads spent most of their time waiting on HTTP round trips, leaving both **CPU** cores and **NIC** (Network Interface Card) bandwidth idle.

DuckDB 2.0 introduces a decoupled **Asynchronous I/O** layer for **Parquet**, **uncompressed seekable UTF-8 CSV**, and **DuckDB’s native storage format** (future work includes evaluating Linux `io_uring` and JSON async reads).

<figure class="mfig-figure"><img src="/images/duckdb-2-0/official-async-arch.svg" alt="Official DuckDB Async I/O architecture diagram illustrating the decoupled REGULAR compute thread pool and ASYNC I/O thread pool with read-ahead queue" width="750" height="240" loading="lazy" /><figcaption class="mfig-caption">FIG 02 // Official DuckDB Async I/O architecture separating the <code>REGULAR</code> compute pool from the <code>ASYNC</code> I/O pool. Source: <a href="https://duckdb.org/2026/07/31/asynchronous-io.html" target="_blank" rel="noopener noreferrer">duckdb.org/2026/07/31/asynchronous-io.html</a>.</figcaption></figure>

### Dual Thread Pools and Read-Ahead Governance

- **`REGULAR` pool:** Defaults to 1 thread per available CPU thread; handles decoding, joins, and aggregations (and pitches in on I/O when idle).
- **`ASYNC` pool:** Defaults to `4 × system threads` (capped at **256**); dedicated to blocking and remote I/O waits.
- **Jobs and `read_ahead_depth`:** Each Parquet job maps to one **Row Group (RG)** (a horizontal slice of a Parquet file split into byte-range fetch tasks according to projections and filter pushdowns), while each CSV job covers a fixed byte-range scan boundary.
  - `SET read_ahead_depth = -1` (**default**): Unlimited depth, bounded dynamically by the temporary memory manager (automatically shrinks when joins, sorts, or window operators need RAM).
  - `SET read_ahead_depth = N` (`N > 0`): Caps prefetching at `N` jobs ahead with no memory budget.
  - `SET read_ahead_depth = 0`: Disables read-ahead (only the current job runs asynchronously).

### Official TPC-H Q6 @ SF100 Benchmark Results

All S3 benchmarks below come from the official DuckDB engineering blog, measuring **TPC-H** (Transaction Processing Performance Council benchmark H) Query 6 at **SF100** (Scale Factor 100, `lineitem` = **600,037,902 rows**). Runs executed on an AWS EC2 **`r7i.16xlarge`** instance (64 vCPUs, 512 GB RAM, same region as the S3 bucket, **25 Gbit/s** NIC verified with `s5cmd`), averaging **5 runs** with `SET enable_external_file_cache = false;`.

<figure class="mfig-figure"><img src="/images/duckdb-2-0/official-sync-vs-async.svg" alt="Official DuckDB network throughput chart comparing synchronous v1.5.5 against asynchronous v2.0.0 on S3" width="750" height="449" loading="lazy" /><figcaption class="mfig-caption">FIG 03 // Official S3 network throughput comparison: synchronous DuckDB v1.5.5 (~5 Gbit/s) vs. asynchronous DuckDB v2.0.0 approaching the 25 Gbit/s link ceiling. Source: <a href="https://duckdb.org/2026/10/21/announcing-duckdb-200.html" target="_blank" rel="noopener noreferrer">duckdb.org/2026/10/21/announcing-duckdb-200.html</a>.</figcaption></figure>

| Workload (TPC-H Q6 @ SF100) | v1.5.5 (Sync) | v2.0.0-dev (Async) | Speedup | Key Note |
| :--- | ---: | ---: | ---: | :--- |
| **S3 Parquet** (1 file, ~22 GB, ~4,880 RGs) | 8.230 s | **2.844 s** | **~2.89×** | Default memory-governed async I/O |
| **S3 Parquet (tuned)** | 8.230 s | **2.227 s** | **~3.70×** | `read_ahead_depth=64`, `async_threads=48`, retries=8 (`−21.7%` vs untuned) |
| **S3 CSV** (1 file, 80.89 GB) | 877.563 s | **45.264 s** | **~19.39×** | Largest single gain (nearly 20×) |
| **S3 Small Parquet** (976 files × 5 RGs, ~22 MB/file) | 9.344 s | **2.945 s** | **~3.17×** | Eliminates serial per-file wait stalls |
| **Cold Local SSD** (Solid-State Drive; Apple M4 Max, 14 cores, 36 GB RAM) | 1.321 s | **0.883 s** | **~1.50×** | `purge` between runs (~33% faster) |

<figure class="mfig-figure"><img src="/images/duckdb-2-0/official-q6-throughput-3way.svg" alt="Official 3-way Q6 network throughput chart comparing v1.5.5, default v2.0.0-dev, and tuned v2.0.0-dev on S3" width="750" height="450" loading="lazy" /><figcaption class="mfig-caption">FIG 04 // Official 3-way S3 throughput comparison across v1.5.5, default v2.0.0-dev, and tuned v2.0.0-dev (`read_ahead_depth=64`, `async_threads=48`). Source: <a href="https://duckdb.org/2026/07/31/asynchronous-io.html" target="_blank" rel="noopener noreferrer">duckdb.org/2026/07/31/asynchronous-io.html</a>.</figcaption></figure>

#### Row-Group Sizing Trade-Off (Single S3 Parquet File, DuckDB 2.0.0-dev)

Because DuckDB dispatches one async Parquet job per **Row Group**, excessively huge row groups starve parallelism and hurt latency even though compression shrinks the file size:

| Rows / Row Group | Row Groups | Approx. RG Size | Total File Size | Q6 Runtime |
| ---: | ---: | ---: | ---: | ---: |
| 122,880 | 4,886 | ~4 MB | ~21,600 MB | 2.74 s |
| **1,966,080** | **306** | **~70 MB** | **~21,400 MB** | **2.11 s (fastest)** |
| 9,375,593 | 64 | ~320 MB | ~20,500 MB | 2.27 s |
| 62,914,560 | 10 | ~1,500 MB | ~14,700 MB | 3.69 s |
| 150,009,476 | 4 | ~3,200 MB | ~12,800 MB | 8.01 s |
| 600,037,902 | 1 | ~12,300 MB | ~12,300 MB | **25.26 s** |

#### Concurrent Queries (Q1, Q6, Q9, Q18 Simultaneously on S3 SF100 Parquet)

| Version | Mem. Limit | Wall-Clock Runtime | Avg. CPU (of 64) | Peak CPU | Peak Bandwidth | Peak RSS |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: |
| v1.5.5 | default | 35.8 s | 5.9 | 35.7 | 10.7 Gbit/s | 14.5 GB |
| **v2.0.0-dev** | **default** | **15.6 s** | **48.1** | **64.0** | **24.9 Gbit/s** | 20.1 GB |
| v1.5.5 | 16 GB | 35.6 s | 6.1 | 25.7 | 17.4 Gbit/s | 14.1 GB |
| **v2.0.0-dev** | **16 GB** | **22.7 s** | **35.2** | **63.4** | **24.8 Gbit/s** | 15.7 GB |
| v1.5.5 | 8 GB | 35.9 s | 6.9 | 38.8 | 16.8 Gbit/s | 10.4 GB |
| **v2.0.0-dev** | **8 GB** | **24.2 s** | **30.3** | **63.7** | **25.0 Gbit/s** | 11.5 GB |

*(Note: The 11.5 GB **RSS** [Resident Set Size] under an 8 GB memory limit stems from the **`jemalloc`** memory allocator keeping recently freed pages resident for ~1 second to accelerate reuse.)*

<figure class="mfig-figure"><img src="/images/duckdb-2-0/fig01-async-io-benchmarks.en.svg" alt="Editorial monochrome summary chart of DuckDB 2.0 Async I/O TPC-H Q6 SF100 benchmarks across S3 CSV, S3 Parquet, Small Files, Cold SSD, and row-group scaling" width="600" height="762" loading="lazy" /><figcaption class="mfig-caption">FIG 05 // Summary of official DuckDB 2.0 Async I/O TPC-H Q6 @ SF100 benchmarks, row-group sweet spot, and concurrent query utilization. Data: <a href="https://duckdb.org/2026/07/31/asynchronous-io.html" target="_blank" rel="noopener noreferrer">DuckDB Engineering Blog</a>.</figcaption></figure>

---

## 4. Agent Mode in the CLI: Built for AI Coding Agents

AI coding tools such as Claude Code, Codex, Cursor, Gemini CLI, GitHub Copilot, Goose, and Amp frequently invoke `duckdb -c "..."` through a pipe. **Agent Mode** automatically adapts the CLI’s output, error reporting, and safety limits to protect model context windows.

**Auto-activation requires all three conditions:**
1. An agent environment variable is set (`AI_AGENT`, `AGENT`, `CLAUDECODE`, `CODEX_CI`, `CODEX_SANDBOX`, `CODEX_THREAD_ID`, `CURSOR_AGENT`, `GEMINI_CLI`, `COPILOT_AGENT`, `COPILOT_CLI`, `COPILOT_AGENT_SESSION_ID`).
2. `stdout` is not a terminal (piped).
3. No explicit format flag (`-csv`, `-json`, `-markdown`) is passed.

Override explicitly with `-agent`, `-no-agent`, or `DUCKDB_AGENT_MODE=1/0`; inspect active state via `.show` (`agent: <name>`).

### Key Behavioral Changes & Official Benchmark

- **Compact Markdown tables:** Type annotations live in the header (`| name:VARCHAR | n:BIGINT |`) with zero alignment padding—**25–65% smaller** than padded box output.
- **Explicit truncation & byte caps:** Up to **1,000 rows** and **10,000 bytes** in full; beyond that, the CLI prints the first 20 + last 20 rows around `… N rows omitted …` with a footer referencing `.maxbytes 0`. Cells truncate at **500 characters** (`.maxcellwidth N`).
- **Early stop for runaway queries:** Streaming halts after **100,000 extra rows** past the cap—so `FROM range(1_000_000_000);` returns in **30 ms** reporting `first 20 of at least 102400 rows`.
- **Order-independent result hash:** Appended in the footer (distinguishes `NULL` from `'NULL'`; omitted on early stop).
- **JSON errors (`errors_as_json`):** Written to `stderr` without the redundant `candidates` array, saving **~2.7 kB** per “no matching function” error.
- **Compact `EXPLAIN` & cost warnings:** Adds `EXPLAIN (FORMAT compact)`, prints `estimate: ~X rows read...` when the planner expects **≥ 1,000,000 rows**, emits progress lines every **5 seconds**, compacts `.tables`, and trims the startup banner (`.startup_text none`).

In DuckDB’s official **TPC-H SF100 plain-English evaluation** (all 22 questions run 3× with Agent Mode and 3× with `-no-agent` in Claude Code / Claude Fable 5.1):
- **Correctness:** **132 / 132** runs produced the exact right answer.
- **DuckDB output tokens read by the model:** **123.6k → 50.8k tokens (−59%)**.
- **Candid caveat from the DuckDB team:** End-to-end cost and runtime barely shifted in that test because each turn re-read a large system prompt (saved output tokens represented **~0.5%** of total input), and Agent Mode averaged slightly more turns (**237 vs. 224**).

<figure class="mfig-figure"><img src="/images/duckdb-2-0/fig02-agent-mode-and-breaking-changes.en.svg" alt="Editorial diagram comparing DuckDB 2.0 Agent Mode token savings and the five highest-impact breaking changes" width="600" height="790" loading="lazy" /><figcaption class="mfig-caption">FIG 06 // Agent Mode token reduction (123.6k → 50.8k, −59%, 132/132 correct) alongside the highest-impact breaking changes in DuckDB 2.0.0 LTS. Data: <a href="https://duckdb.org/2026/10/09/agent-mode.html" target="_blank" rel="noopener noreferrer">agent-mode.html</a> &amp; <a href="https://duckdb.org/docs/2.0/operations_manual/migration.html" target="_blank" rel="noopener noreferrer">migration.html</a>.</figcaption></figure>

---

## 5. `VARIANT`, PEG Parser, C API v2, and Extension Ecosystem

- **First-Class `VARIANT` (End-to-End Shredding):** Introduced in DuckDB 1.5 and completed in 2.0, **`VARIANT`** stores semi-structured data (such as JSON) in a typed columnar layout rather than raw text. DuckDB detects recurring schemas and **“shreds”** them into compressed sub-columns—enabling shredded execution directly from storage, extraction pushdown into scans, Parquet read/write shredding, and `variant_*` helper functions (`variant_type`, `variant_keys`, `variant_contains`).
- **New PEG Parser (Default):** Replaces DuckDB’s PostgreSQL-derived **YACC/Bison LALR(1)** (Look-Ahead LR(1)) parser used since the very first commit in 2018. Similar in motivation to Python 3.9’s [PEP 617](https://peps.python.org/pep-0617/), **PEG** eliminates `shift/reduce` and `reduce/reduce` grammar conflicts, unlocks **runtime-extensible SQL syntax** for extensions, and yields sharper error locations. Teams needing strict legacy parsing can run `INSTALL AND LOAD legacy_parser; SET enable_legacy_parser = true;`.
- **C API v2 (unstable/testing):** The updated **API** (Application Programming Interface) exposes deeper engine hooks such as custom file systems and table functions (feedback collected in GitHub Discussion `#27525`).
- **Self-Hosted Extension Repositories:** Organizations can RSA-sign and host private extensions over local paths, `https`, or `s3` via `CREATE EXTENSION REPOSITORY my_repo WITH PREFIX 'https://extensions.example.org';` (pinning public keys and displaying **SHA-256** fingerprints).
- **Window Function Extensions:** Window functions are now catalog entries (`WindowFunction` registered via `ExtensionLoader`), discoverable through `duckdb_functions()` and `.manual`.

### SQL Features & Core Extensions Highlights

- **Triggers (`CREATE TRIGGER` / `DROP TRIGGER`):** Supports `BEFORE`/`AFTER`, `FOR EACH ROW` and `FOR EACH STATEMENT`, transition tables (`REFERENCING OLD/NEW TABLE`), multiple triggers per event, and `RETURNING`—laying the groundwork for incremental materialized views. *(Current limitations: some combinations like `BEFORE ... FOR EACH ROW` and `UPDATE ... FOR EACH ROW` are not yet supported.)*
- **Friendly SQL & CLI Gems:** `$variable` shorthand (replacing `getvariable('x')`), **data-modifying CTEs** (Common Table Expressions with `INSERT`/`UPDATE`/`DELETE`/`COPY`), **`NEAREST` joins** for approximate top-k similarity search, nested schemas (`CREATE SCHEMA finance.reports;`), JSON mutation functions (`json_set`, `json_insert`, `json_replace`, `json_remove`), `FETCH FIRST`, `UNNEST` in `GROUP BY`, `CREATE SECURE VIEW`, PostgreSQL-style `SHOW <setting>`, `setval()`, GeoJSON/GeoJSONL export, Python **Appender** (`with con.appender("table") as appender:`), pretty-printed `.schema`, inline `.manual <fn>`, calculator mode (`6*7;`), `.history` / `shell_history()`, and offline Markdown/PDF docs.
- **Core Extensions:** **DuckLake 1.1** ([announcement](https://ducklake.select/2026/10/21/ducklake-11/)), **Iceberg** REST catalog `ATTACH` upgrades, **Delta** `CREATE TABLE` with partitioning/time travel/`VARIANT`, and **ICU** (International Components for Unicode) **completely removed from core DuckDB**—the `icu` extension now implements timezones, calendars, and collations natively using **~45 kB** of compressed **IANA** (Internet Assigned Numbers Authority) timezone data.

---

## 6. Breaking Changes and Migration Checklist

Review every breaking shift below before upgrading production pipelines to DuckDB 2.0.0+:

| Area | Change in DuckDB 2.0 | Temporary Bridge / Action |
| :--- | :--- | :--- |
| **Storage Version 69** | Default new DB files are **unreadable by DuckDB < 2.0** (which supports versions 64–68). Older files remain readable/writable in-place. | `-storage-version v1.5.6`, `storage_compatibility_version`, or `EXPORT`/`IMPORT DATABASE` to upgrade. |
| **Single-Arrow Lambdas** | `x -> x + 1` disabled by default; use `lambda x: x + 1`. | `SET lambda_syntax = 'enable_single_arrow';` *(removed in v2.1)*. |
| **PEG Parser Semantics** | `~` / `!~` now perform **partial** regex matching (`'abc' ~ 'b'` → `true`); factorial `!` binds tighter (`2 * 3!` → `12`); `X'…'` / `B'…'` produce `BLOB` / `BITSTRING`. | `SET regex_match_operator_semantics = 'full';` or `legacy_parser` extension. |
| **Transaction Abort** | Parser/binder errors inside explicit transactions now abort the transaction (requiring `ROLLBACK`). | `SET default_transaction_invalidation_policy = 'SYNTACTIC_ERRORS_DO_NOT_INVALIDATE';` |
| **Division / Modulo by Zero** | Integer `//` and `%` by zero now throw errors (regular `1 / 0` still returns `inf`). | `TRY(1 // 0)` or `SET error_on_division_by_zero = false`. |
| **Untyped `NULL` Columns** | Preserve `NULL` type instead of defaulting to `INTEGER`. | Cast explicitly (`NULL::VARCHAR`) or `SET legacy_disable_null_type = true;`. |
| **`MERGE INTO` Multi-Match** | SQL upsert/merge statement changed to error on multiple matches in 2.0.0, **then reverted in 2.0.1 (`#28701`)** due to serialization performance regression. | Both `MERGE` and `UPDATE ... FROM` apply every match again in 2.0.1; fix targeted for 2.1. |
| **`preserve_identifier_case`** | Changed from `BOOLEAN` to `VARCHAR` (`'preserve_case'`, `'lowercase'`, `'uppercase'`). | Booleans still mapped during transition. |
| **S3 URL Parameters** | `?s3_access_key_id=...` disabled by default (treated as object key). | Migrate to DuckDB `SECRET`s or `SET s3_enable_deprecated_url_parameters = true`. |
| **Removed / Deprecated Settings** | `custom_profiling_settings` removed (`tracked_metrics`), `enable_http_logging` / `http_logging_output` removed (`CALL enable_logging('HTTP')`), `profiling_mode` / `logging_storage` deprecated (`shell_log_sink` in 2.0.1). | Update automation scripts and config profiles. |
| **Python & Build Toolchain** | Requires **Python 3.11+**, **C++17** (up from C++11), default compiler **Clang** (Windows CLI uses Clang; most core extensions stay MSVC). Amalgamation build deprecated. | Update CI/CD build containers and Python environments. |
| **Platform Phase-Outs** | **`osx_amd64`** (macOS x86_64) core still built in 2.0 but **removed in v2.1**; **`wasm_mvp`** (**WebAssembly** **MVP** [Minimum Viable Product]) discontinued in 2.0.1 (use `wasm_eh` [Exception Handling] / `wasm_threads`). | Plan migration to Apple Silicon / updated Wasm targets. |

---

## 7. What Changed One Month Later: DuckDB 2.0.1 LTS (November 20, 2026)

If you are deploying DuckDB 2.0 today, skip directly to **2.0.1 LTS** (or newer), which resolves four high-priority operational and security issues:

1. **`MERGE` / `UPDATE ... FROM` revert (`#28701`):** Restored pre-2.0 behavior after 2.0.0’s multi-match error check introduced severe serialization overhead.
2. **Sirius (NVIDIA GPU core extension):** Added native **GPU** (Graphics Processing Unit) execution on Linux x86-64/arm64 (CUDA 12/13, ~1 GB backend download, automatic CPU fallback for unsupported operators).
3. **Hostname-only extension repositories:** `CREATE EXTENSION REPOSITORY duckdb.org;` discovers metadata via `.well-known/duckdb-extension-repo.json` over verified HTTPS; the default for `allow_extension_repositories` changed from `undecided` to `hosts`.
4. **Security & memory reliability fixes:** Workaround for Linux kernel `MADV_FREE` silent data loss (**`CVE-2026-97945`**, **CVE** = Common Vulnerabilities and Exposures, setting bundled `jemalloc` `muzzy_decay_ms:0`, `#28267`), remote path traversal fix + stricter `SECRET` scope matching (`#28684`), Brotli decoder fix (**`CVE-2026-111497`**, `#27791`), and a fix for missed `NULL` rows when filtering DuckDB 1.x files (`#28355`).

<p class="mfig-source-note"><strong>Canonical References:</strong> <a href="https://duckdb.org/2026/10/21/announcing-duckdb-200.html" target="_blank" rel="noopener noreferrer">Announcing DuckDB 2.0.0 LTS “Cinnamon Teal”</a> · <a href="https://github.com/duckdb/duckdb/releases/tag/v2.0.0" target="_blank" rel="noopener noreferrer">GitHub v2.0.0 Release</a> · <a href="https://duckdb.org/2026/11/20/announcing-duckdb-201.html" target="_blank" rel="noopener noreferrer">Announcing DuckDB 2.0.1 LTS</a> · <a href="https://duckdb.org/2026/07/31/asynchronous-io.html" target="_blank" rel="noopener noreferrer">Asynchronous I/O in DuckDB</a> · <a href="https://duckdb.org/2026/10/09/agent-mode.html" target="_blank" rel="noopener noreferrer">Agent Mode in the DuckDB CLI</a> · <a href="https://duckdb.org/2026/08/20/duckdb-20-peg-parser.html" target="_blank" rel="noopener noreferrer">DuckDB v2.0 PEG Parser</a> · <a href="https://duckdb.org/2026/10/26/gems-of-duckdb-200.html" target="_blank" rel="noopener noreferrer">Gems of DuckDB 2.0.0</a> · <a href="https://duckdb.org/docs/2.0/operations_manual/migration.html" target="_blank" rel="noopener noreferrer">Migration Guide</a> · <a href="https://duckdb.org/docs/2.0/quack/overview.html" target="_blank" rel="noopener noreferrer">Quack Docs</a> · <a href="https://duckdb.org/docs/2.0/sql/data_types/variant.html" target="_blank" rel="noopener noreferrer">VARIANT Docs</a> · <a href="https://duckdb.org/docs/2.0/sql/statements/create_trigger.html" target="_blank" rel="noopener noreferrer">CREATE TRIGGER Docs</a> · <a href="https://ducklake.select/2026/10/21/ducklake-11/" target="_blank" rel="noopener noreferrer">DuckLake 1.1</a> · <a href="https://peps.python.org/pep-0617/" target="_blank" rel="noopener noreferrer">Python PEP 617</a></p>
