---
title: "Valkey Path Hashes 深度解析：9.2.0 新增的 Radix Tree 階層雜湊型別"
description: "深入拆解 Valkey 9.2.0 推出的 Path Hashes：基於 rax 壓縮基數樹的資料模型、12 個 PH* 指令完整語法、PR #4506 到正式版的更名對照、src/t_path_hash.c 實作細節與 9.2.1 forkless save 當機修復。"
pubDate: 2026-12-26T15:35:00+01:00
category: "Databases"
tags: ["Valkey", "Path Hashes", "Radix Tree", "Caching", "Data Structures", "Databases"]
cardImage: "./cover.webp"
cardImageAlt: "Valkey Path Hashes 文章封面圖，結合官方 Valkey 標誌與單色壓縮基數樹路徑結構示意"
readTime: "10 分鐘閱讀"
featured: false
author: "Alex.Hsiao"
---

# Valkey Path Hashes 深度解析：9.2.0 新增的 Radix Tree 階層雜湊型別

**Valkey 9.2.0** 於 2026 年 11 月 19 日正式發布，並帶來全新的原生資料型別 **Path Hashes**（路徑雜湊）。它能在單一頂層 Key 之下，以位元組排序的階層路徑索引多個欄位／數值對應表（field-value map）。這項設計主要是為了解決大型語言模型（LLM）推論的 **KV Cache**（Key-Value 快取）位置路由、階層式 API（Application Programming Interface，應用程式介面）路由表與確定性前綴索引等情境——過去工程師常得硬湊扁平 Key、Hash 與 Sorted Set 才能勉強做到。底層實作完全複用 Valkey 既有的壓縮 **Radix Tree**（基數樹，`rax`）與標準 Hash 編碼（`listpack` 與 `hashtable`）。

<p class="mfig-source-note"><strong>原始資料來源：</strong> 官方文件：<a href="https://valkey.io/topics/path-hashes/" target="_blank" rel="noopener noreferrer">Path Hashes</a> · 版本公告：<a href="https://valkey.io/blog/valkey-9.2-release/" target="_blank" rel="noopener noreferrer">Valkey 9.2 offers forkless snapshots, compressed replication, ACL roles, and more</a> · 核心實作 PR：<a href="https://github.com/valkey-io/valkey/pull/4506" target="_blank" rel="noopener noreferrer">valkey-io/valkey#4506 (Feature valkey path hash)</a> · 9.2.1 穩定性修復：<a href="https://github.com/valkey-io/valkey/pull/5112" target="_blank" rel="noopener noreferrer">valkey-io/valkey#5112 (Pause rehashing of path hash payloads during background iteration)</a>。</p>

<figure class="mfig mfig-compact-logo"><img src="/images/valkey-path-hashes/official-valkey-horizontal.svg" alt="Valkey 官方橫向識別標誌" width="188" height="64" loading="lazy" /><figcaption>Valkey 官方識別標誌（來源：<code>valkey.io/img/valkey-horizontal.svg</code>）。</figcaption></figure>

## 1. 核心資料模型：`BinaryString → Map<field, value>`

從概念上看，一個 Path Hash 是在單一標準 Valkey Key 裡保存一棵路徑樹：

```text
Tree: BinaryString (path) -> Map<BinaryString (field), BinaryString (value)>
```

這個模型的每一層都直接對應 Valkey 既有的核心抽象：

- **頂層 Key（Top-level key）：** 標準的 Valkey Key，負責決定命名空間、**Cluster Slot**（叢集雜湊槽；所有路徑集中於同一個 Key 時，不需額外透過 `{hash-tag}` 強制同槽路由），以及整棵樹共用的 **TTL**（Time to Live，存活時間）。
- **內部索引（`rax`）：** 直接複用 Valkey 既有的壓縮 **Radix Tree**（`rax`，以 `raxNew()` 建立），將共用前綴的路徑壓縮儲存，並額外維護 `num_fields` 計數器（`path_hash->num_fields`）。
- **單一路徑負載（`createHashObject()`）：** 每個邏輯路徑都指向標準 Valkey Hash 物件。小型資料會維持緊湊的 **`listpack`**（連續序列化列表），超過標準 `hash-max-listpack-*` 門檻時自動升級為 **`hashtable`**。
- **邏輯路徑 vs. 內部節點：** 路徑、欄位與數值都是二進位安全的位元組字串（binary-safe bytes）。僅為了前綴壓縮而存在的內部導航節點，若未掛載非空的 field-value map，**不會**被視為已儲存的邏輯路徑。
- **純位元組前綴比對（不含分隔符號語意）：** 前綴查詢直接比較原始位元組，不會將 `/` 或 `:` 視為特殊分隔符。查詢 `app` 會同時匹配 `app/api` 與 `apple`；若想限制在斜線目錄邊界下，查詢時應主動帶上尾端斜線（例如 `app/`）。
- **空路徑（`""`）即為根節點：** 空字串 `""` 是合法路徑，代表根負載。在 `PHPREFIXES` 查詢中，若存在根負載，它會作為所有查詢的預設祖先；執行 `PHPATHDEL key "" WITHSUBPATHS` 則會刪除整棵樹。

為什麼每個路徑要儲存一個 **field-value map**，而不是單一序列化字串？因為多個寫入端可以同時、冪等地更新同一個路徑上的不同欄位——例如 `worker-a` 與 `worker-b` 平行回報同一段快取 Prompt 前綴的狀態——完全不會發生 Read-Modify-Write 覆蓋遺失更新的問題。

<figure class="mfig"><picture><source media="(max-width: 720px)" srcset="/images/valkey-path-hashes/fig01-radix-path-hash-model.mobile.zh-hant.svg" width="600" height="940" /><img src="/images/valkey-path-hashes/fig01-radix-path-hash-model.desktop.zh-hant.svg" alt="示意單一 Valkey Path Hash Key 內含 rax 壓縮基數樹，已儲存的邏輯路徑指向 listpack 或 hashtable 編碼的 Hash 負載，內部導航節點則無負載" width="960" height="560" loading="lazy" /></picture><figcaption>圖 1：Path Hash 儲存架構。單一頂層 Key 持有一棵 <code>rax</code> 壓縮基數樹；只有掛載非空 Hash 負載（<code>listpack</code> 或 <code>hashtable</code>）的節點才算邏輯路徑。</figcaption></figure>

## 2. 底層實作（`src/t_path_hash.c`）與子系統整合

核心實作位於 [`src/t_path_hash.c`](https://raw.githubusercontent.com/valkey-io/valkey/9.2/src/t_path_hash.c)（`9.2` 分支）。Valkey 並未另造一套儲存引擎，而是直接組合既有元件：

- **v1 不支援單一路徑或單一欄位 TTL：** `pathHashSetField()` 會直接將 `EXPIRY_NONE`（無過期旗標）傳給 `hashTypeSet()`。過期時間（`EXPIRE`、`PEXPIRE` 等）僅套用於頂層 Valkey Key。
- **`PHPATHDEL WITHSUBPATHS` 分批暫存上限（PR，Pull Request，[`#5179`](https://github.com/valkey-io/valkey/pull/5179)）：** 由於 `raxRemove` 會讓執行中的疊代器失效，`PHPATHDEL` 會將符合前綴的路徑分批收集，每批上限為 `PATH_HASH_DELETE_CHUNK_SIZE = 256` 個路徑或 `PATH_HASH_DELETE_CHUNK_BYTES = 64 * 1024` 位元組（**64 KiB**，kibibytes），再逐批刪除。**關鍵維運提醒：** 此上限**僅限制暫存副本的記憶體用量**，整棵符合條件的子樹仍會在單一指令中**同步（synchronously）**刪除，面對龐大子樹時仍可能阻塞事件迴圈。
- **Valkey 9.2.1 Forkless Save 當機修復（PR [`#5112`](https://github.com/valkey-io/valkey/pull/5112)）：** Valkey 9.2 導入 **Forkless Save**（無 `fork()` 背景快照，避免 copy-on-write 記憶體翻倍）。當背景疊代進行時，若內部 `OBJ_ENCODING_HASHTABLE` 負載觸發 rehash，可能導致程式崩潰。**9.2.1**（2026-11-26）新增了 `pathHashTypePauseRehashing()` 與 `pathHashTypeResumeRehashing()`，在背景疊代期間安全暫停內層負載的 rehash。

Path Hash 在 Valkey 各子系統的整合行為如下：

| 子系統 | Valkey 9.2.0 行為 |
| :--- | :--- |
| **`TYPE` / `OBJECT ENCODING`** | 兩者皆回傳 `pathhash`（用於檢視 Key 型別與內部編碼）。 |
| **Key 掃描** | 支援 `SCAN ... TYPE pathhash`。 |
| **ACL 類別** | 專屬 **`@pathhash`** 存取控制清單（Access Control List）類別，涵蓋全部 12 個指令。 |
| **Keyspace Notifications** | 旗標為 **`p`**（`NOTIFY_PATH_HASH`，鍵空間變更事件）。會發出 `"phset"`、`"phmset"`、`"phdel"`、`"phpathdel"` 事件；當最後一個路徑被刪除導致 Key 移除時，額外發出通用的 `"del"` 事件。 |
| **RDB 持久化** | **RDB**（Redis Database 快照檔案格式）物件型別代碼 **`23`**，對應 RDB 格式版本 **`81`**。**降版提醒：** 舊版 Valkey 無法載入包含 Path Hash Key 的 RDB 檔案。 |
| **AOF 持久化** | 完整支援 **AOF**（Append Only File）寫入與重放。 |
| **Modules API** | `ValkeyModule_KeyType()` 回傳 `VALKEYMODULE_KEYTYPE_PATH_HASH`。 |
| **複製與叢集** | 標準主從非同步複製（async replication）與單一 Key Cluster Slot 路由。 |

v1 明確**未納入**（於 PR `#4506` 討論後延後）的功能包含：單一路徑／欄位 TTL、`SAMEFIELDS` 負載去重、語意或向量相似度比對，以及跨 Key／跨 Slot 的 Path Hash。

## 3. 完整指令參考（12 個 `PH*` 指令）

全部 12 個指令皆隸屬於 `@pathhash` ACL 類別，自 Valkey **9.2.0** 起提供。複雜度符號沿用官方文件：`L` = 路徑或查詢長度（位元組）、`F` = 欄位數、`U` = 單一欄位存取／更新成本、`O` = 輸出大小、`C` = 游標定位成本、`S` = 被刪路徑的欄位數、`N` = 掃描到的符合路徑數、`M` = 所有群組的總欄位數。

| 指令 | 語法（9.2.0） | 時間複雜度 | ACL 標籤 | 回傳值與關鍵語意 |
| :--- | :--- | :--- | :--- | :--- |
| [`PHSET`](https://valkey.io/commands/phset/) | `PHSET key path [FNX \| FXX] FIELDS numfields field value [field value ...]` | `O(L + F*U)` | `@pathhash @write @fast` | `OK` 或 `nil`（`FNX`/`FXX` 條件不成立時）。條件為**整組層級**：`FNX` = 全部不存在、`FXX` = 全部已存在。重複欄位以後者為準。 |
| [`PHMSET`](https://valkey.io/commands/phmset/) | `PHMSET key path FIELDS numfields field value [...] [path FIELDS ...]` | `O(sum(L) + M*U)` | `@pathhash @write @fast` | `OK`。寫入前先驗證整份參數清單，在單一 Key 內跨多路徑具原子性。 |
| [`PHGET`](https://valkey.io/commands/phget/) | `PHGET key path field [field ...]` | `O(L + F*U)` | `@pathhash @read @fast` | 字串或 `nil` 的陣列。即使只查 1 個欄位仍回傳陣列；僅比對精確路徑。 |
| [`PHMGET`](https://valkey.io/commands/phmget/) | `PHMGET key path FIELDS numfields field [...] [path FIELDS ...]` | `O(sum(L) + M*U)` | `@pathhash @read @fast` | 橫跨所有群組與欄位的扁平陣列；Key 不存在時回傳與請求等長的 `nil` 陣列。 |
| [`PHGETALL`](https://valkey.io/commands/phgetall/) | `PHGETALL key path` | `O(L + O)` | `@pathhash @read @slow` | 欄位對應數值的 map（RESP3 為 map／RESP2 為扁平陣列；Redis Serialization Protocol），不存在則為空；欄位順序未定。 |
| [`PHPATHEXISTS`](https://valkey.io/commands/phpathexists/) | `PHPATHEXISTS key path` | `O(L)` | `@pathhash @read @fast` | 整數 `1` 或 `0`。僅檢查**精確已儲存路徑**；僅作前綴壓縮的中間節點回傳 `0`。 |
| [`PHPREFIXES`](https://valkey.io/commands/phprefixes/) | `PHPREFIXES key query [LENGTHS] [WITHVALUES \| FIELDS numfields field ...] [COUNT count] [MAXPATHLEN max-path-bytes] [EXCLUDESELF]` | `O(L + O)` | `@pathhash @read @slow` | `query` 的已儲存位元組前綴，依**由長到短**排序。預設包含精確匹配，除非加上 `EXCLUDESELF`。可用最短回傳路徑搭配 `EXCLUDESELF` 繼續往更短祖先分頁。 |
| [`PHPATHSCAN`](https://valkey.io/commands/phpathscan/) | `PHPATHSCAN key cursor [PREFIX prefix] [COUNT count]` | `O(L + C + O)` | `@pathhash @read @slow` | `[next_cursor, [paths...]]`，依**位元組字典序**回傳（不受 `hash-seed` 影響）。`COUNT` 為**硬性每頁上限**（預設 `10`）。不透明游標（如 `"1:6170702f617069"`），即使上一筆路徑已被刪除仍嚴格從其後接續；每個路徑至多回傳一次。 |
| [`PHPATHCOUNT`](https://valkey.io/commands/phpathcount/) | `PHPATHCOUNT key [PREFIX prefix]` | 無／空前綴為 `O(1)`；帶前綴為 `O(L + N)` | `@pathhash @read @slow` | 整數，代表符合前綴的路徑數量。省略或空前綴時直接讀取 `raxSize`。 |
| [`PHSCAN`](https://valkey.io/commands/phscan/) | `PHSCAN key path cursor [MATCH pattern] [COUNT count]` | `O(L)` + `HSCAN` 成本 | `@pathhash @read @slow` | 掃描單一精確路徑下的 `[next_cursor, [field, value, ...]]`。無號 64 位元數字游標，`COUNT` 為**工作量提示**（預設 `10`），`MATCH` 使用 glob 語法。 |
| [`PHDEL`](https://valkey.io/commands/phdel/) | `PHDEL key path [field [field ...]]` | `O(L + F*U)` 或 `O(L + S)` | `@pathhash @write @slow` | 整數，代表移除的欄位數（或刪除整條路徑時的 `1`/`0`）。刪掉最後一個欄位會移除路徑；刪掉最後一個路徑會移除 Key。 |
| [`PHPATHDEL`](https://valkey.io/commands/phpathdel/) | `PHPATHDEL key path [WITHSUBPATHS]` | `O(L + S)` 或 `O(L + sum(P_i + F_i))` | `@pathhash @write @slow` | 整數，代表移除的路徑數。刪除精確路徑，或搭配 `WITHSUBPATHS` 刪除整棵子樹；空路徑 `""` 加 `WITHSUBPATHS` 會清空整棵樹。變空時會移除頂層 Key。 |

<figure class="mfig"><picture><source media="(max-width: 720px)" srcset="/images/valkey-path-hashes/fig02-commands-and-rename-map.mobile.zh-hant.svg" width="600" height="1000" /><img src="/images/valkey-path-hashes/fig02-commands-and-rename-map.desktop.zh-hant.svg" alt="圖解 PHPREFIXES 由長到短回溯祖先與 PHPATHSCAN 字典序前綴掃描的兩種走訪方向，並對照 PR #4506 草案到 Valkey 9.2.0 正式版的指令更名" width="960" height="560" loading="lazy" /></picture><figcaption>圖 2：兩種互補的走訪方向（<code>PHPREFIXES</code> 往更短祖先回溯；<code>PHPATHSCAN</code> 依位元組順序向前掃描），以及 PR <code>#4506</code> 到 Valkey 9.2.0 正式版之間的六項 API 調整。</figcaption></figure>

## 4. API 演進：PR `#4506` 草案 vs. Valkey 9.2.0 正式版（GA，General Availability）

如果你曾看過早期依據 2026 年 9 月原始 PR（[`#4506`](https://github.com/valkey-io/valkey/pull/4506)）撰寫的筆記，請留意：在 9.2.0 發布前的 11 月初，官方透過六個後續 PR（`#5066`–`#5071`）重塑了指令介面與空 Key 生命週期：

| PR `#4506` 草案 | Valkey 9.2.0 正式版 | PR | 調整原因 |
| :--- | :--- | :--- | :--- |
| `PHEXISTS` | **`PHPATHEXISTS`** | [`#5069`](https://github.com/valkey-io/valkey/pull/5069) | 避免混淆「路徑存在」與「欄位存在」。 |
| `PHCARD` | **`PHPATHCOUNT key [PREFIX prefix]`** | [`#5071`](https://github.com/valkey-io/valkey/pull/5071) | 支援前綴計數，同時保留無前綴時 `O(1)` 讀取 `raxSize`。 |
| `PHLONGEST` | **`PHPREFIXES ... COUNT 1`** | [`#5070`](https://github.com/valkey-io/valkey/pull/5070) | 將**最長前綴匹配**（Longest Prefix Match）整合進 `PHPREFIXES`，支援分頁與 `EXCLUDESELF`。 |
| `PHDELPREFIX` | **`PHPATHDEL key path [WITHSUBPATHS]`** | [`#5067`](https://github.com/valkey-io/valkey/pull/5067) | 將單一路徑刪除與子樹刪除統一為單一指令。 |
| `PHSCAN`（掃描路徑） | **`PHSCAN`（掃描精確路徑欄位）+ `PHPATHSCAN`（掃描路徑）** | [`#5066`](https://github.com/valkey-io/valkey/pull/5066) | 區分 `HSCAN` 風格的數字游標欄位掃描，與不透明游標的確定性路徑掃描。 |
| 保留空 Key（類似 Streams） | **自動刪除空 Key 並發出 `del` 事件** | [`#5068`](https://github.com/valkey-io/valkey/pull/5068) | 與標準 Valkey Hash、Set、Sorted Set 的生命週期語意保持一致。 |

## 5. 實務 `valkey-cli` 範例與主要應用場景

### 5.1 LLM 推論 KV Cache 位置索引

PR `#4506` 最核心的動機場景是追蹤哪些推論 Worker 持有已快取的 **KV Cache** Prompt 區塊。Worker 將快取事件（`created`、`stored`、`evicted`）送給 Bridge 服務，由 Bridge 針對累計區塊雜湊路徑進行冪等的欄位寫入：

```sh
# Bridge 記錄兩台 Worker 在同一個累計 Prompt 前綴的快取位置
PHSET kv:model-a "b01/b02/b03" FIELDS 2 worker-1 "hbm:gen=42" worker-2 "ssd:gen=17"

# 單一 Key 內跨多路徑的原子批次更新
PHMSET kv:model-a \
  "b01/b02" FIELDS 1 worker-1 "hbm:gen=41" \
  "b01/b02/b03/b04" FIELDS 1 worker-3 "hbm:gen=9"

# Router 以單次 RTT（Round-Trip Time，來回時間）取得所有已快取的祖先前綴（由長到短）
PHPREFIXES kv:model-a "b01/b02/b03/b04/b05" WITHVALUES COUNT 3
```

由於 Valkey 複製是非同步的，在數值內夾帶單調遞增的**世代編號（generation number）**（例如 `gen=42`），能讓 Router 在容錯移轉或延遲驅逐事件下容忍舊刪除訊息的競態風險。

### 5.2 階層式 API 路由表

將預設後端放在較短前綴、特定子路徑覆寫後端目標，只需一次 `PHPREFIXES ... COUNT 1` 就能完成**最長前綴匹配**：

```sh
PHMSET api:routes \
  "/api/v2" FIELDS 1 backend "svc-default:8080" \
  "/api/v2/billing" FIELDS 1 backend "svc-billing:9090"

# 回傳 /api/v2/billing 及其對應欄位
PHPREFIXES api:routes "/api/v2/billing/invoices/123" COUNT 1 WITHVALUES
```

### 5.3 自動補全與確定性前綴枚舉

當需要不受 `hash-seed` 影響的位元組字典序分頁時，使用 `PHPATHSCAN` 並加上目錄邊界分隔符：

```sh
# 每頁硬性最多回傳 10 條 "app/" 開頭的路徑
PHPATHSCAN idx:docs 0 PREFIX "app/" COUNT 10

# 以 HSCAN 風格游標檢視單一精確路徑下的欄位
PHSCAN idx:docs "app/api" 0 MATCH "meta:*" COUNT 20
```

## 6. 效能基準現況與資料結構取捨

> **效能基準聲明（截至 2026-12-26）：** Valkey 官方尚未發布任何正式的 Path Hash 吞吐量、延遲或記憶體基準數據與圖表。[Valkey 9.2 發布部落格](https://valkey.io/blog/valkey-9.2-release/)雖公布了 **Sorted Set B+ tree**（每成員記憶體開銷降低 36–43%）與 **LZ4 複製壓縮**（頻寬降低 52%、吞吐量開銷低於 1%）的基準結果，以及一則 `listpack` Hash 欄位過期的微型範例（`80` bytes vs. `240` bytes），但**不包含 Path Hash 的基準數據**；PR `#4506` 本文與討論串亦無基準測試表格。

在正式基準數據出爐前，可依已驗證的時間複雜度與結構特性進行選型比較：

| 資料結構 | 前綴祖先查詢（最長前綴匹配） | 前綴子樹掃描 | 單路徑多欄位併發更新 | 單路徑／單欄位 TTL | 跨 Slot 水平分片 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Path Hash（`pathhash`）** | 原生（`PHPREFIXES`，`O(L + O)`） | 原生且具確定性（`PHPATHSCAN`） | 原生（`PHSET` / `PHMSET`） | v1 不支援（僅 Key 層級 TTL） | 否（單一 Key／單一 Slot） |
| **Hash（`hash`）** | 非原生（需客戶端掃描） | 非原生 | 原生（`HSET`） | 支援（9.0+ Hash Field Expiration） | 否（單一 Key／單一 Slot） |
| **Sorted Set（`zset`, lex）** | 繁瑣（反向字典序範圍查詢＋過濾） | 原生（`ZRANGEBYLEX`） | 否（成員為單一不透明字串） | 否（僅 Key 層級 TTL） | 否（單一 Key／單一 Slot） |
| **扁平頂層 Keys** | 需 `N` 次來回請求 | 需掃描整個 Keyspace（`SCAN`） | 須搭配每個 Key 獨立 Hash | 支援（各 Key 獨立 `EXPIRE`） | 是（可分散於多個 Cluster Slots） |

若你的工作負載需要**單一路徑獨立過期**或**跨多個 Cluster Slots 水平分片**，扁平 Key 或 Hash Field Expiration 仍是目前更合適的選擇；反之，若資料適合收斂於單一 Key，且同時需要**單次 RTT 最長前綴查詢**、**確定性位元組前綴掃描**與**無衝突的欄位級更新**，Valkey Path Hashes 提供了乾淨且奠基於成熟 `rax` 與 Hash 實作的原生原語。

<p class="mfig-source-note"><strong>已驗證原始連結彙總：</strong> <a href="https://valkey.io/topics/path-hashes/" target="_blank" rel="noopener noreferrer">Path Hashes（官方文件）</a> · <a href="https://valkey.io/blog/valkey-9.2-release/" target="_blank" rel="noopener noreferrer">Valkey 9.2 offers forkless snapshots, compressed replication, ACL roles, and more</a> · <a href="https://github.com/valkey-io/valkey/releases/tag/9.2.0" target="_blank" rel="noopener noreferrer">Valkey 9.2.0 Release</a> · <a href="https://github.com/valkey-io/valkey/releases/tag/9.2.1" target="_blank" rel="noopener noreferrer">Valkey 9.2.1 Release</a> · <a href="https://raw.githubusercontent.com/valkey-io/valkey/9.2/src/t_path_hash.c" target="_blank" rel="noopener noreferrer">src/t_path_hash.c（branch 9.2）</a> · PRs：<a href="https://github.com/valkey-io/valkey/pull/4506" target="_blank" rel="noopener noreferrer">#4506</a>、<a href="https://github.com/valkey-io/valkey/pull/5066" target="_blank" rel="noopener noreferrer">#5066</a>、<a href="https://github.com/valkey-io/valkey/pull/5067" target="_blank" rel="noopener noreferrer">#5067</a>、<a href="https://github.com/valkey-io/valkey/pull/5068" target="_blank" rel="noopener noreferrer">#5068</a>、<a href="https://github.com/valkey-io/valkey/pull/5069" target="_blank" rel="noopener noreferrer">#5069</a>、<a href="https://github.com/valkey-io/valkey/pull/5070" target="_blank" rel="noopener noreferrer">#5070</a>、<a href="https://github.com/valkey-io/valkey/pull/5071" target="_blank" rel="noopener noreferrer">#5071</a>、<a href="https://github.com/valkey-io/valkey/pull/5179" target="_blank" rel="noopener noreferrer">#5179</a>、<a href="https://github.com/valkey-io/valkey/pull/5112" target="_blank" rel="noopener noreferrer">#5112</a> · 指令文件：<a href="https://valkey.io/commands/phset/" target="_blank" rel="noopener noreferrer">PHSET</a>、<a href="https://valkey.io/commands/phmset/" target="_blank" rel="noopener noreferrer">PHMSET</a>、<a href="https://valkey.io/commands/phget/" target="_blank" rel="noopener noreferrer">PHGET</a>、<a href="https://valkey.io/commands/phmget/" target="_blank" rel="noopener noreferrer">PHMGET</a>、<a href="https://valkey.io/commands/phgetall/" target="_blank" rel="noopener noreferrer">PHGETALL</a>、<a href="https://valkey.io/commands/phpathexists/" target="_blank" rel="noopener noreferrer">PHPATHEXISTS</a>、<a href="https://valkey.io/commands/phprefixes/" target="_blank" rel="noopener noreferrer">PHPREFIXES</a>、<a href="https://valkey.io/commands/phpathscan/" target="_blank" rel="noopener noreferrer">PHPATHSCAN</a>、<a href="https://valkey.io/commands/phpathcount/" target="_blank" rel="noopener noreferrer">PHPATHCOUNT</a>、<a href="https://valkey.io/commands/phscan/" target="_blank" rel="noopener noreferrer">PHSCAN</a>、<a href="https://valkey.io/commands/phdel/" target="_blank" rel="noopener noreferrer">PHDEL</a>、<a href="https://valkey.io/commands/phpathdel/" target="_blank" rel="noopener noreferrer">PHPATHDEL</a>。</p>
