---
title: "Valkey Path Hashes: Inside the Radix-Tree Map Added in 9.2.0"
description: "A technical walkthrough of Valkey Path Hashes introduced in 9.2.0: the rax-backed data model, all 12 PH* commands, PR #4506 to GA renames, src/t_path_hash.c internals, and the 9.2.1 forkless-save fix."
pubDate: 2026-12-26T15:35:00+01:00
category: "Databases"
tags: ["Valkey", "Path Hashes", "Radix Tree", "Caching", "Data Structures", "Databases"]
cardImage: "./cover.webp"
cardImageAlt: "Valkey Path Hashes cover illustration featuring the Valkey emblem and a monochrome radix-tree path diagram"
readTime: "10 min read"
featured: false
author: "Alex.Hsiao"
---

# Valkey Path Hashes: Inside the Radix-Tree Map Added in 9.2.0

When **Valkey 9.2.0** shipped on November 19, 2026, it introduced **Path Hashes** — a native data type that indexes field-value maps under byte-ordered hierarchical paths inside a single top-level key. Built primarily to replace awkward combinations of flat keys, Hashes, and Sorted Sets for workloads like Large Language Model (LLM) Key-Value (KV) cache placement routing, hierarchical API (Application Programming Interface) routing tables, and deterministic prefix indexes, Path Hashes reuse Valkey's existing compressed **Radix Tree** (`rax`) and standard Hash payload encoding (`listpack` and `hashtable`).

<p class="mfig-source-note"><strong>Primary Sources:</strong> Official docs: <a href="https://valkey.io/topics/path-hashes/" target="_blank" rel="noopener noreferrer">Path Hashes</a> · Release announcement: <a href="https://valkey.io/blog/valkey-9.2-release/" target="_blank" rel="noopener noreferrer">Valkey 9.2 offers forkless snapshots, compressed replication, ACL roles, and more</a> · Core implementation PR: <a href="https://github.com/valkey-io/valkey/pull/4506" target="_blank" rel="noopener noreferrer">valkey-io/valkey#4506 (Feature valkey path hash)</a> · 9.2.1 stability fix: <a href="https://github.com/valkey-io/valkey/pull/5112" target="_blank" rel="noopener noreferrer">valkey-io/valkey#5112 (Pause rehashing of path hash payloads during background iteration)</a>.</p>

<figure class="mfig mfig-compact-logo"><img src="/images/valkey-path-hashes/official-valkey-horizontal.svg" alt="Official Valkey horizontal wordmark" width="188" height="64" loading="lazy" /><figcaption>Official Valkey wordmark (source: <code>valkey.io/img/valkey-horizontal.svg</code>).</figcaption></figure>

## 1. The Data Model: `BinaryString → Map<field, value>`

Conceptually, a Path Hash stores a tree of records under one standard Valkey key:

```text
Tree: BinaryString (path) -> Map<BinaryString (field), BinaryString (value)>
```

Each layer of this model maps cleanly to existing Valkey concepts:

- **Top-level key:** A normal Valkey key that defines the namespace, **Cluster Slot** (the hash slot used to route commands in Valkey Cluster; grouping related keys with `{hash-tag}` syntax is unnecessary when everything lives inside one key), and tree-wide **TTL** (Time to Live, or expiration time).
- **Internal index (`rax`):** A **Radix Tree** (specifically, Valkey's compressed radix tree `rax`, initialized via `raxNew()`) that stores paths in compact prefix-shared nodes alongside a maintained `num_fields` counter (`path_hash->num_fields`).
- **Per-path payload (`createHashObject()`):** Every stored path points to a standard Valkey Hash object. Small payloads stay compact in a **`listpack`** (Valkey's contiguous serialized entry list), and automatically promote to a **`hashtable`** when they cross the standard `hash-max-listpack-*` thresholds.
- **Logical path vs. internal node:** Paths, fields, and values are binary-safe byte strings. An intermediate radix-tree node created solely for prefix compression is **not** a logical path unless it holds a non-empty field-value map.
- **Raw byte-prefix matching (no delimiter semantics):** Prefix operations compare raw bytes without treating `/` or `:` as special separators. A prefix query for `app` matches both `app/api` and `apple`. When indexing slash-separated hierarchies, include the trailing slash (`app/`) to respect directory boundaries.
- **Empty path (`""`) as the root:** The empty string `""` is a valid path representing the root payload. In prefix-ancestor queries (`PHPREFIXES`), an existing root payload acts as a default ancestor for every query string, and `PHPATHDEL key "" WITHSUBPATHS` wipes the entire tree.

Why store a **field-value map** at each path instead of a single serialized string? Because independent writers can update distinct fields on the same path concurrently and idempotently — for example, `worker-a` and `worker-b` updating the same cached prompt prefix in parallel — without read-modify-write lost updates.

<figure class="mfig"><picture><source media="(max-width: 720px)" srcset="/images/valkey-path-hashes/fig01-radix-path-hash-model.mobile.en.svg" width="600" height="940" /><img src="/images/valkey-path-hashes/fig01-radix-path-hash-model.desktop.en.svg" alt="Diagram showing a single Valkey Path Hash key containing a compressed rax radix tree whose stored logical paths point to Hash payloads encoded as listpack or hashtable, while intermediate navigation nodes hold no payload" width="960" height="560" loading="lazy" /></picture><figcaption>Figure 1: Path Hash storage architecture. One top-level key owns a <code>rax</code> compressed radix tree; only nodes holding a non-empty Hash payload (<code>listpack</code> or <code>hashtable</code>) count as logical paths.</figcaption></figure>

## 2. Core Internals (`src/t_path_hash.c`) & Subsystem Integration

The implementation lives in [`src/t_path_hash.c`](https://raw.githubusercontent.com/valkey-io/valkey/9.2/src/t_path_hash.c) (branch `9.2`). Rather than inventing a brand-new storage engine or tree library, Valkey reuses proven primitives across the server:

- **No per-path or per-field TTL in v1:** `pathHashSetField()` passes `EXPIRY_NONE` (no-expiration flag) directly to `hashTypeSet()`. Key expiration (`EXPIRE`, `PEXPIRE`, etc.) applies strictly to the top-level Valkey key.
- **Bounded temporary copy in `PHPATHDEL WITHSUBPATHS` (PR — Pull Request — [`#5179`](https://github.com/valkey-io/valkey/pull/5179)):** Because `raxRemove` invalidates an active radix-tree iterator, `PHPATHDEL` collects matching paths into batches capped at `PATH_HASH_DELETE_CHUNK_SIZE = 256` paths or `PATH_HASH_DELETE_CHUNK_BYTES = 64 * 1024` bytes (**64 KiB**, kibibytes) before deleting each batch. **Important operational caveat:** those limits bound **temporary copy memory only** — the full matching subtree is still deleted **synchronously** in a single command, so deleting a massive subtree can still stall the event loop.
- **Valkey 9.2.1 Forkless Save crash fix (PR [`#5112`](https://github.com/valkey-io/valkey/pull/5112)):** Valkey 9.2 introduced **Forkless Save** (generating snapshots without `fork()` copy-on-write overhead). During background iteration, rehashing an inner `OBJ_ENCODING_HASHTABLE` payload could crash the server. Patch release **9.2.1** (2026-11-26) added `pathHashTypePauseRehashing()` and `pathHashTypeResumeRehashing()` to freeze inner payload rehashing safely while background iteration runs.

Across Valkey's subsystems, Path Hashes integrate as a first-class type:

| Subsystem | Valkey 9.2.0 Behavior |
| :--- | :--- |
| **`TYPE` / `OBJECT ENCODING`** | Both return `pathhash` (inspection commands for key type and internal representation). |
| **Key discovery** | Supported by `SCAN ... TYPE pathhash`. |
| **ACL category** | Dedicated **`@pathhash`** Access Control List category (all 12 commands). |
| **Keyspace Notifications** | Flag **`p`** (`NOTIFY_PATH_HASH`, key-level change events). Emits `"phset"`, `"phmset"`, `"phdel"`, and `"phpathdel"`, plus generic `"del"` when removing the final path deletes the key. |
| **RDB persistence** | **RDB** (Redis Database snapshot format) object type **`23`**, introduced in RDB format version **`81`**. **Downgrade caveat:** older Valkey versions cannot load RDB files containing Path Hash keys. |
| **AOF persistence** | Full **AOF** (Append Only File) logging and replay support. |
| **Modules API** | `ValkeyModule_KeyType()` returns `VALKEYMODULE_KEYTYPE_PATH_HASH`. |
| **Replication & Cluster** | Standard primary-replica asynchronous replication and single-key Cluster Slot routing. |

Features explicitly **not** included in v1 (deferred from PR `#4506` discussions): per-path/per-field TTL, `SAMEFIELDS` payload deduplication, semantic or vector similarity matching, and cross-key/cross-slot Path Hashes.

## 3. Complete Command Reference (All 12 `PH*` Commands)

All 12 commands belong to ACL category `@pathhash` and are available starting in Valkey **9.2.0**. Complexity variables follow the official docs: `L` = path/query length in bytes, `F` = field count, `U` = cost of accessing/updating one field, `O` = output size, `C` = cursor seek cost, `S` = fields in a removed path, `N` = matching paths scanned, `M` = total fields across all groups.

| Command | Syntax (9.2.0) | Complexity | ACL Flags | Return Value & Key Semantics |
| :--- | :--- | :--- | :--- | :--- |
| [`PHSET`](https://valkey.io/commands/phset/) | `PHSET key path [FNX \| FXX] FIELDS numfields field value [field value ...]` | `O(L + F*U)` | `@pathhash @write @fast` | `OK` or `nil` (if `FNX`/`FXX` fails). Conditions are **group-level**: `FNX` = none exist, `FXX` = all exist. Duplicate field: last value wins. |
| [`PHMSET`](https://valkey.io/commands/phmset/) | `PHMSET key path FIELDS numfields field value [...] [path FIELDS ...]` | `O(sum(L) + M*U)` | `@pathhash @write @fast` | `OK`. Validates all arguments before mutating; atomic across multiple paths in one key. |
| [`PHGET`](https://valkey.io/commands/phget/) | `PHGET key path field [field ...]` | `O(L + F*U)` | `@pathhash @read @fast` | Array of strings/`nil`. Always returns an array, even when requesting a single field. Exact path only. |
| [`PHMGET`](https://valkey.io/commands/phmget/) | `PHMGET key path FIELDS numfields field [...] [path FIELDS ...]` | `O(sum(L) + M*U)` | `@pathhash @read @fast` | Flat array across all groups/fields. Missing key returns an array of `nil` matching the requested length. |
| [`PHGETALL`](https://valkey.io/commands/phgetall/) | `PHGETALL key path` | `O(L + O)` | `@pathhash @read @slow` | Field-to-value map (RESP3 map / RESP2 flat array; Redis Serialization Protocol), or empty if missing. Field order is unspecified. |
| [`PHPATHEXISTS`](https://valkey.io/commands/phpathexists/) | `PHPATHEXISTS key path` | `O(L)` | `@pathhash @read @fast` | Integer `1` or `0`. Checks **exact stored paths only**; intermediate radix nodes return `0`. |
| [`PHPREFIXES`](https://valkey.io/commands/phprefixes/) | `PHPREFIXES key query [LENGTHS] [WITHVALUES \| FIELDS numfields field ...] [COUNT count] [MAXPATHLEN max-path-bytes] [EXCLUDESELF]` | `O(L + O)` | `@pathhash @read @slow` | Stored byte-prefixes of `query`, ordered **longest to shortest**. Exact match included unless `EXCLUDESELF` is passed. Paginate toward shorter ancestors using the shortest match + `EXCLUDESELF`. |
| [`PHPATHSCAN`](https://valkey.io/commands/phpathscan/) | `PHPATHSCAN key cursor [PREFIX prefix] [COUNT count]` | `O(L + C + O)` | `@pathhash @read @slow` | `[next_cursor, [paths...]]` in **byte lexicographic order** (independent of `hash-seed`). `COUNT` is a **hard maximum page size** (default `10`). Opaque cursor (e.g., `"1:6170702f617069"`), resumes strictly after the last returned path even if deleted. Returns each path at most once. |
| [`PHPATHCOUNT`](https://valkey.io/commands/phpathcount/) | `PHPATHCOUNT key [PREFIX prefix]` | `O(1)` no/empty prefix; `O(L + N)` with prefix | `@pathhash @read @slow` | Integer count of matching paths. Omitted or empty prefix reads `raxSize` in `O(1)`. |
| [`PHSCAN`](https://valkey.io/commands/phscan/) | `PHSCAN key path cursor [MATCH pattern] [COUNT count]` | `O(L)` + `HSCAN` cost | `@pathhash @read @slow` | `[next_cursor, [field, value, ...]]` inside one exact path. Unsigned 64-bit numeric cursor, `COUNT` is a **work hint** (default `10`), `MATCH` uses glob syntax. |
| [`PHDEL`](https://valkey.io/commands/phdel/) | `PHDEL key path [field [field ...]]` | `O(L + F*U)` or `O(L + S)` | `@pathhash @write @slow` | Integer count of removed fields (or `1`/`0` when deleting the whole path). Removing the last field deletes the path; removing the last path deletes the key. |
| [`PHPATHDEL`](https://valkey.io/commands/phpathdel/) | `PHPATHDEL key path [WITHSUBPATHS]` | `O(L + S)` or `O(L + sum(P_i + F_i))` | `@pathhash @write @slow` | Integer count of removed paths. Deletes exact path, or the whole subtree with `WITHSUBPATHS`. Empty path `""` + `WITHSUBPATHS` removes the entire tree. Deletes the top-level key when empty. |

<figure class="mfig"><picture><source media="(max-width: 720px)" srcset="/images/valkey-path-hashes/fig02-commands-and-rename-map.mobile.en.svg" width="600" height="1000" /><img src="/images/valkey-path-hashes/fig02-commands-and-rename-map.desktop.en.svg" alt="Diagram comparing PHPREFIXES longest-to-shortest ancestor matching against PHPATHSCAN lexicographic prefix scanning, plus the PR #4506 draft to Valkey 9.2.0 GA command rename map" width="960" height="560" loading="lazy" /></picture><figcaption>Figure 2: Two distinct traversal directions (<code>PHPREFIXES</code> walks upward toward shorter ancestors; <code>PHPATHSCAN</code> walks forward in byte order) alongside the six pre-GA (General Availability) API polish changes between PR <code>#4506</code> and Valkey 9.2.0.</figcaption></figure>

## 4. API Evolution: PR `#4506` Draft vs. Valkey 9.2.0 GA

If you read early notes or blog posts based on the original September 2026 PR ([`#4506`](https://github.com/valkey-io/valkey/pull/4506)), be careful: six follow-up PRs merged in early November 2026 (`#5066`–`#5071`) reshaped the command surface and empty-key lifecycle before 9.2.0 shipped:

| PR `#4506` Draft | Shipped Valkey 9.2.0 GA | PR | Reason for Change |
| :--- | :--- | :--- | :--- |
| `PHEXISTS` | **`PHPATHEXISTS`** | [`#5069`](https://github.com/valkey-io/valkey/pull/5069) | Avoid ambiguity between path existence and field existence. |
| `PHCARD` | **`PHPATHCOUNT key [PREFIX prefix]`** | [`#5071`](https://github.com/valkey-io/valkey/pull/5071) | Add prefix-aware counting while keeping `O(1)` total count via `raxSize`. |
| `PHLONGEST` | **`PHPREFIXES ... COUNT 1`** | [`#5070`](https://github.com/valkey-io/valkey/pull/5070) | Unify **Longest Prefix Match** into `PHPREFIXES` with paging and `EXCLUDESELF`. |
| `PHDELPREFIX` | **`PHPATHDEL key path [WITHSUBPATHS]`** | [`#5067`](https://github.com/valkey-io/valkey/pull/5067) | Consolidate single-path and subtree deletion into one command. |
| `PHSCAN` (paths) | **`PHSCAN` (fields at exact path) + `PHPATHSCAN` (paths)** | [`#5066`](https://github.com/valkey-io/valkey/pull/5066) | Separate `HSCAN`-style numeric-cursor field scanning from opaque-cursor deterministic path scanning. |
| Empty key retained (like Streams) | **Empty key deleted + generic `del` event** | [`#5068`](https://github.com/valkey-io/valkey/pull/5068) | Match standard Valkey Hash, Set, and Sorted Set lifecycle semantics. |

## 5. Practical `valkey-cli` Recipes & Primary Use Cases

### 5.1 LLM Inference KV Cache Placement Index

The primary motivating use case in PR `#4506` is tracking which inference workers hold cached **KV cache** prompt blocks. Workers emit cache events (`created`, `stored`, `evicted`) to a bridge service, which performs idempotent field writes per cumulative block-hash path:

```sh
# Bridge records placements for two workers at a cumulative prompt prefix
PHSET kv:model-a "b01/b02/b03" FIELDS 2 worker-1 "hbm:gen=42" worker-2 "ssd:gen=17"

# Atomic multi-path update inside one key
PHMSET kv:model-a \
  "b01/b02" FIELDS 1 worker-1 "hbm:gen=41" \
  "b01/b02/b03/b04" FIELDS 1 worker-3 "hbm:gen=9"

# Router retrieves all cached ancestor prefixes (longest to shortest) in one RTT (Round-Trip Time)
PHPREFIXES kv:model-a "b01/b02/b03/b04/b05" WITHVALUES COUNT 3
```

Because Valkey replication is asynchronous, including a monotonic **generation number** inside the value (such as `gen=42`) lets consumers tolerate stale-delete races across failover or delayed eviction events.

### 5.2 Hierarchical API Routing Table

Store default route targets at broader prefixes and override specific sub-paths. Resolving the **Longest Prefix Match** takes a single `PHPREFIXES ... COUNT 1` call:

```sh
PHMSET api:routes \
  "/api/v2" FIELDS 1 backend "svc-default:8080" \
  "/api/v2/billing" FIELDS 1 backend "svc-billing:9090"

# Returns /api/v2/billing and its fields
PHPREFIXES api:routes "/api/v2/billing/invoices/123" COUNT 1 WITHVALUES
```

### 5.3 Autocomplete & Deterministic Prefix Enumeration

Use `PHPATHSCAN` with a trailing delimiter when you need deterministic byte-lexicographic pagination independent of `hash-seed`:

```sh
# Hard max of 10 paths per page under "app/"
PHPATHSCAN idx:docs 0 PREFIX "app/" COUNT 10

# Inspect fields on an exact path with HSCAN-style cursor semantics
PHSCAN idx:docs "app/api" 0 MATCH "meta:*" COUNT 20
```

## 6. Benchmarks Status & Data Structure Trade-offs

> **Benchmarks Note (as of 2026-12-26):** No formal Path Hash throughput, latency, or memory benchmark numbers or charts have been published by the Valkey project. The [Valkey 9.2 release blog](https://valkey.io/blog/valkey-9.2-release/) reports benchmarks for **Sorted Set B+ tree** (36–43% lower per-member memory overhead) and **LZ4 replication compression** (52% bandwidth reduction with under 1% throughput overhead), plus a small `listpack` Hash field-expiration example (`80` bytes vs. `240` bytes), but publishes **no Path Hash benchmark numbers**. Likewise, PR `#4506` and its review comments contain no benchmark tables.

Until formal benchmarks are published, evaluate Path Hashes using their verified algorithmic complexities and structural trade-offs:

| Data Structure | Prefix-Ancestor Lookup (`Longest Prefix`) | Prefix Subtree Scan | Concurrent Multi-Field Update per Path | Per-Field / Per-Path TTL | Multi-Slot Sharding |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Path Hash (`pathhash`)** | Native (`PHPREFIXES`, `O(L + O)`) | Native, deterministic (`PHPATHSCAN`) | Native (`PHSET` / `PHMSET`) | No in v1 (key-level TTL only) | No (single key / single slot) |
| **Hash (`hash`)** | Not native (requires client scan) | Not native | Native (`HSET`) | Yes (Hash Field Expiration in 9.0+) | No (single key / single slot) |
| **Sorted Set (`zset`, lex)** | Awkward (reverse lex range + filtering) | Native (`ZRANGEBYLEX`) | No (member is opaque string) | No (key-level TTL only) | No (single key / single slot) |
| **Flat Top-Level Keys** | Requires `N` round-trips | Requires full keyspace `SCAN` | Only via separate Hashes per key | Yes (per-key `EXPIRE`) | Yes (sharded across Cluster Slots) |

If your workload needs **per-path expiration** or **horizontal sharding across multiple Cluster Slots**, flat keys or Hash Field Expiration remain better fits today. If your workload fits inside a single key and requires **single-round-trip longest-prefix lookups**, **deterministic byte-ordered prefix scans**, and **conflict-free per-field updates** at each path, Valkey Path Hashes give you a clean, native primitive backed by battle-tested `rax` and Hash internals.

<p class="mfig-source-note"><strong>Verified Canonical Sources:</strong> <a href="https://valkey.io/topics/path-hashes/" target="_blank" rel="noopener noreferrer">Path Hashes (Docs)</a> · <a href="https://valkey.io/blog/valkey-9.2-release/" target="_blank" rel="noopener noreferrer">Valkey 9.2 offers forkless snapshots, compressed replication, ACL roles, and more</a> · <a href="https://github.com/valkey-io/valkey/releases/tag/9.2.0" target="_blank" rel="noopener noreferrer">Valkey 9.2.0 Release</a> · <a href="https://github.com/valkey-io/valkey/releases/tag/9.2.1" target="_blank" rel="noopener noreferrer">Valkey 9.2.1 Release</a> · <a href="https://raw.githubusercontent.com/valkey-io/valkey/9.2/src/t_path_hash.c" target="_blank" rel="noopener noreferrer">src/t_path_hash.c (branch 9.2)</a> · PRs: <a href="https://github.com/valkey-io/valkey/pull/4506" target="_blank" rel="noopener noreferrer">#4506</a>, <a href="https://github.com/valkey-io/valkey/pull/5066" target="_blank" rel="noopener noreferrer">#5066</a>, <a href="https://github.com/valkey-io/valkey/pull/5067" target="_blank" rel="noopener noreferrer">#5067</a>, <a href="https://github.com/valkey-io/valkey/pull/5068" target="_blank" rel="noopener noreferrer">#5068</a>, <a href="https://github.com/valkey-io/valkey/pull/5069" target="_blank" rel="noopener noreferrer">#5069</a>, <a href="https://github.com/valkey-io/valkey/pull/5070" target="_blank" rel="noopener noreferrer">#5070</a>, <a href="https://github.com/valkey-io/valkey/pull/5071" target="_blank" rel="noopener noreferrer">#5071</a>, <a href="https://github.com/valkey-io/valkey/pull/5179" target="_blank" rel="noopener noreferrer">#5179</a>, <a href="https://github.com/valkey-io/valkey/pull/5112" target="_blank" rel="noopener noreferrer">#5112</a> · Commands: <a href="https://valkey.io/commands/phset/" target="_blank" rel="noopener noreferrer">PHSET</a>, <a href="https://valkey.io/commands/phmset/" target="_blank" rel="noopener noreferrer">PHMSET</a>, <a href="https://valkey.io/commands/phget/" target="_blank" rel="noopener noreferrer">PHGET</a>, <a href="https://valkey.io/commands/phmget/" target="_blank" rel="noopener noreferrer">PHMGET</a>, <a href="https://valkey.io/commands/phgetall/" target="_blank" rel="noopener noreferrer">PHGETALL</a>, <a href="https://valkey.io/commands/phpathexists/" target="_blank" rel="noopener noreferrer">PHPATHEXISTS</a>, <a href="https://valkey.io/commands/phprefixes/" target="_blank" rel="noopener noreferrer">PHPREFIXES</a>, <a href="https://valkey.io/commands/phpathscan/" target="_blank" rel="noopener noreferrer">PHPATHSCAN</a>, <a href="https://valkey.io/commands/phpathcount/" target="_blank" rel="noopener noreferrer">PHPATHCOUNT</a>, <a href="https://valkey.io/commands/phscan/" target="_blank" rel="noopener noreferrer">PHSCAN</a>, <a href="https://valkey.io/commands/phdel/" target="_blank" rel="noopener noreferrer">PHDEL</a>, <a href="https://valkey.io/commands/phpathdel/" target="_blank" rel="noopener noreferrer">PHPATHDEL</a>.</p>
