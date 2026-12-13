---
title: "深入解析 Protocol Buffers（Protobuf）：二進位 Wire Format、Varint、ZigZag 與 Editions 完整指南"
description: "從位元組層級拆解 Google Protocol Buffers 的二進位序列化格式：Tag-Length-Value 結構、六種 Wire Type、Base-128 Varint、ZigZag 有號整數編碼、Packed Repeated 欄位、Proto2/Proto3/Editions 2024 演進與 Schema 相容性守則。"
pubDate: 2026-12-05T05:23:48+01:00
category: "Serialization & Protocols"
tags: ["Protobuf", "Protocol Buffers", "Wire Format", "序列化", "gRPC"]
keywords: ["Protocol Buffers", "Protobuf Wire Format", "Base-128 Varint", "ZigZag 編碼", "Protobuf Editions 2024", "二進位序列化", "gRPC 通訊協定", "Schema 相容性演進", "後端系統工程師", "分散式系統架構"]
cardImage: ./cover.webp
cardImageAlt: "Protocol Buffers 二進位格式專題封面，對比 38 位元組 Protobuf 與 83 位元組精簡 JSON"
readTime: "10 分鐘閱讀"
---

在分散式系統、微服務與 gRPC 通訊中，資料序列化格式的選擇直接決定了網路頻寬成本、CPU 解析延遲以及跨團隊 API 演進的安全性。由 Google 開發並開源的 **Protocol Buffers（簡稱 Protobuf）**，正是為了解決文字格式（如 JSON 或 XML）在傳輸體積與解析效能上的瓶頸而誕生。它透過強型別的 `.proto` 介面定義語言（IDL）與高度緊湊的二進位 **Wire Format**，讓同一筆資料在跨語言環境中能以極低的位元組開銷穩定傳輸，同時保有向後與向前相容的擴充能力。

<p class="mfig-source-note"><strong>原文來源：</strong><a href="https://protobuf.dev/">Protocol Buffers Documentation</a> · <a href="https://protobuf.dev/programming-guides/encoding/">Encoding | Protocol Buffers Documentation</a> · <a href="https://protobuf.dev/editions/overview/">Protobuf Editions Overview | Protocol Buffers Documentation</a> · <a href="https://github.com/protocolbuffers/protobuf">GitHub - protocolbuffers/protobuf: Protocol Buffers - Google's data interchange format · GitHub</a></p>

---

## 1. 什麼是 Protocol Buffers？為何比 JSON 更小更快？

Protocol Buffers 是一套**與語言無關、與平台無關**的結構化資料序列化機制。開發者只需要在 `.proto` 檔案中宣告一次資料結構（Message），接著透過編譯器 `protoc` 即可自動生成 C++、Go、Java、Python、Rust、TypeScript 等多種語言的資料類別與高效率的序列化／反序列化程式碼。

相較於 JSON，Protobuf 的核心設計哲學是**「將欄位名稱與型別資訊留在編譯期的 Schema 中，不在網路封包裡重複傳送」**。在 JSON 中，每一筆紀錄都必須反覆攜帶 `"name"`、`"email"` 等鍵名，以及引號、冒號、大括號與空白字元；而在 Protobuf 二進位封包中，欄位名稱完全被**整數欄位編號（Field Number）**取代，數值則以變長整數與緊湊的二進位標記編碼。

以下方這個採用最新 `edition = "2024"` 語法的 `Person` 訊息為例：

```protobuf
edition = "2024";

message Person {
  string name = 1;
  int32 id = 2;
  string email = 3;
  sint32 delta = 4;
  repeated int32 scores = 5;
}
```

當我們填入實例資料 `name = "John Doe"`、`id = 150`、`email = "jdoe@example.com"`、`delta = -2`、`scores = [1, 2, 3]` 時，兩種格式的傳輸大小差距如下：

| 格式 | 序列化內容或長度特徵 | 總位元組數 |
| :--- | :--- | :---: |
| **精簡 JSON（無空白）** | `{"name":"John Doe","id":150,"email":"jdoe@example.com","delta":-2,"scores":[1,2,3]}` | **83 bytes** |
| **Protobuf Wire Format** | 移除所有鍵名、引號、冒號、括號與逗號，改以緊湊 Tag 與二進位編碼 | **38 bytes** |

在完全未啟用 gzip 或 zstd 等外部壓縮演算法的情況下，Protobuf 光靠本身的二進位編碼就讓這筆資料**體積縮減了 54.2%**（從 83 bytes 降至 38 bytes）。更重要的是，接收端不需要進行文字詞法分析、跳脫字元處理或浮點數字串轉換，因此 CPU 耗用與記憶體配置也大幅低於 JSON。

<figure class="fig">
<img src="/images/protobuf/fig01-protobuf-overview.avif" alt="Protocol Buffers 官方文件 Overview 頁面，說明 .proto 定義語言、protoc 程式碼生成與二進位序列化架構" width="1200" height="750" loading="lazy" />
<figcaption>圖 1：Protocol Buffers 官方文件總覽，說明如何透過 <code>.proto</code> 定義結構並編譯為跨語言的原生序列化程式庫。（來源：<a href="https://protobuf.dev/overview/">Overview | Protocol Buffers Documentation</a>）</figcaption>
</figure>

---

## 2. 二進位 Wire Format：Tag-Length-Value (TLV) 與六種 Wire Type

序列化後的 Protobuf 訊息在本質上是一串連續的 `(tag, value)` 紀錄序列（`message := (tag value)*`）。與許多固定欄位偏移量（Offset-based）的二進位協定不同，Protobuf 採用類似 **Tag-Length-Value（TLV）** 的自描述框架，而其中的關鍵核心就是 **Tag**。

### Tag 的位元結構：`field_number` 與 `wire_type`

每個欄位開頭的 Tag 都是一個以 Base-128 Varint 編碼的無號 32 位元整數（`uint32`），由兩個部分組合而成：

```text
tag = (field_number << 3) | wire_type
```

- **最低 3 個位元（`tag & 0x07`）**：代表 **Wire Type**（範圍 `0` 到 `7`，目前定義了 `0` 到 `5` 共六種）。
- **其餘高位元（`tag >> 3`）**：代表該欄位在 `.proto` 中宣告的 **Field Number**。

這個設計解答了一個常見疑問：**為什麼舊版程式在收到新版新增的欄位時，即使完全不認識該欄位的名稱與語意，依然能夠安全略過而不至於解析錯亂？**

答案就在這 3 個位元的 Wire Type。解析器只要讀出 Tag 的低 3 位元，就能立刻知道緊接在後的資料佔用多少位元組（例如 Varint 讀到最高位元為 `0` 止、I64 固定讀 8 bytes、LEN 先讀長度前綴再跳過對應位元組數），進而精準跳過未知欄位並繼續解析下一個 Tag。

<figure class="fig">
<img src="/images/protobuf/pb-wire-anatomy.svg" alt="Protobuf 二進位格式結構拆解圖：展示 Tag 位元組如何結合欄位編號與 Wire Type，並呈現 Person 訊息 38 位元組封包的 TLV 分段解剖" width="960" height="400" loading="eager" />
<figcaption>圖 2：Protobuf 二進位 Wire Format 結構解剖——Tag 的低 3 位元決定負載邊界，並展示 <code>Person</code> 實例完整 38 位元組的欄位分段配置。</figcaption>
</figure>

### 六種 Wire Type 完整對照表

| ID | 名稱 | 適用的 `.proto` 型別 | 負載框架（Payload Framing） |
| :-: | :--- | :--- | :--- |
| `0` | **`VARINT`** | `int32`、`int64`、`uint32`、`uint64`、`sint32`、`sint64`、`bool`、`enum` | 1 至 10 位元組的 Base-128 Varint（以每個位元組的 MSB 作為延續旗標） |
| `1` | **`I64`** | `fixed64`、`sfixed64`、`double` | 固定 **8 bytes**，Little-Endian 排列（`double` 為 IEEE 754 雙精度浮點數） |
| `2` | **`LEN`** | `string`、`bytes`、巢狀子訊息（Embedded Messages）、Packed Repeated 欄位 | 先以 `uint32`/`int32` Varint 記錄位元組長度，後接對應長度的原始負載（上限 2 GiB） |
| `3` | **`SGROUP`** | Group 起始標記（**已棄用 / Deprecated**） | 空負載；開啟對應 Field Number 的群組 |
| `4` | **`EGROUP`** | Group 結束標記（**已棄用 / Deprecated**） | 空負載；關閉對應 Field Number 的群組 |
| `5` | **`I32`** | `fixed32`、`sfixed32`、`float` | 固定 **4 bytes**，Little-Endian 排列（`float` 為 IEEE 754 單精度浮點數） |

> **實務提醒：** 單一序列化訊息的總長度上限為 **2 GiB**（`string` 與 `bytes` 亦同）。此外，預設序列化並不保證具備跨版本或跨語言的**決定性（Deterministic）**——例如 `map` 鍵值對或未知欄位的輸出順序可能不同，因此切勿直接對 Protobuf 序列化結果計算雜湊值作為簽章或快取鍵。

<figure class="fig">
<img src="/images/protobuf/fig02-wire-encoding-docs.avif" alt="Protobuf 官方 Encoding Guide 文件頁面，顯示 Message Structure 與六種 Wire Type 對照表" width="1200" height="750" loading="lazy" />
<figcaption>圖 3：官方 Encoding Guide 中的訊息結構與六種 Wire Type 規範表。（來源：<a href="https://protobuf.dev/programming-guides/encoding/">Encoding | Protocol Buffers Documentation</a>）</figcaption>
</figure>

---

## 3. Base-128 Varint 與 ZigZag 有號整數編碼

在日常業務資料中，絕大多數整數（例如欄位編號、小額計數、狀態列舉、字串長度）的值都很小。如果一律使用固定 4 或 8 位元組儲存，會造成大量 `0x00` 浪費。Protobuf 因此採用 **Base-128 Varint**，讓小整數只需 1 個位元組即可表示。

### Base-128 Varint 編碼原理

Varint 將無號 64 位元整數拆成 1 至 10 個位元組：
- 每個位元組的**最高位元（MSB，bit 7）**是延續旗標：`1` 表示後面還有位元組，`0` 表示這是最後一個位元組。
- 其餘**低 7 個位元（bits 0–6）**才是實際數值，並且以 **Little-Endian（低位元組在前）** 的順序排列。

以數字 `1` 為例，它小於 128，因此直接編碼為單一位元組 `0x01`（二進位 `0000 0001`）。

現在我們來一步步拆解 `id = 150` 為何會編碼成 **`0x96 0x01`**：

1. **轉為二進位：** `150` 的二進位為 `10010110`（共 8 個位元，超過 7 位元能容納的上限 127）。
2. **每 7 位元切分並反轉（Little-Endian）：**
   - 低 7 位元：`0010110`（十進位 22）
   - 高 7 位元：`0000001`（十進位 1）
3. **加上 MSB 延續旗標：**
   - 第一個位元組（後面還有資料，MSB 設 `1`）：`1` + `0010110` = `1001 0110` = **`0x96`**
   - 第二個位元組（最後一位元組，MSB 設 `0`）：`0` + `0000001` = `0000 0001` = **`0x01`**

解碼時只要反向操作：去掉每個位元組的 MSB，將 7-bit 區塊反轉回 Big-Endian 並串接為 `0000001` + `0010110` = `00000010010110`₂，即 `128 + 16 + 4 + 2 = 150`。

### 為何 `int32` 存負數會爆增至 10 Bytes？ZigZag 如何拯救它？

在 Protobuf 中，`int32` 與 `int64` 在遇到**負數**時，底層一律會轉成 **64 位元二補數（Two's Complement）** 來進行 Varint 編碼。由於負數的二補數最高位元全都是 `1`，這會導致即使只是 `-1` 或 `-2` 這樣的小負數，也必須**固定佔用完整的 10 bytes**：

```text
int32 delta = -2  →  fe ff ff ff ff ff ff ff ff 01   (10 bytes!)
```

為了解決負數編碼效率低落的問題，Protobuf 提供了專用的 **`sint32`** 與 **`sint64`** 型別，在執行 Varint 之前先套用 **ZigZag 編碼**。ZigZag 的核心概念是將負數與正數交錯映射為較小的無號整數：

- **32 位元算術位移公式：** `(n << 1) ^ (n >> 31)`
- **64 位元算術位移公式：** `(n << 1) ^ (n >> 63)`

實際映射結果如下表：

| 原始有號整數 (`n`) | ZigZag 映射後的無號整數 | Varint 編碼結果 | 位元組數 |
| :---: | :---: | :--- | :---: |
| `0` | `0` | `0x00` | 1 byte |
| `-1` | `1` | `0x01` | 1 byte |
| `1` | `2` | `0x02` | 1 byte |
| **`-2`** | **`3`** | **`0x03`** | **1 byte** |
| `2147483647` (`0x7fffffff`) | `4294967294` (`0xfffffffe`) | `fe ff ff ff 0f` | 5 bytes |
| `-2147483648` (`-0x80000000`) | `4294967295` (`0xffffffff`) | `ff ff ff ff 0f` | 5 bytes |

因此，只要欄位經常出現負數，改用 `sint32` 就能將 `-2` 從 **10 bytes 壓縮為 `0x03`（僅 1 byte）**；反之，若欄位幾乎只會出現正數或極少為負，使用 `int32` 反而因為少了 ZigZag 映射而能保留更大的正數單 byte 空間（`0–127` vs `0–63`）。

---

## 4. 長度前綴（`LEN`）、巢狀子訊息與 Packed Repeated 欄位

所有不定長度的資料——包含字串、原始位元組、巢狀子訊息與 Packed 陣列——都統一使用 **Wire Type `2`（`LEN`）**，結構為：`Tag` + `varint(位元組長度)` + `實際負載`。

### 字串（`string`）與 `bytes`

假設宣告 `string b = 2;` 並賦值 `"testing"`：
- Tag：`(2 << 3) | 2 = 18` → **`0x12`**
- 長度：`7` bytes → **`0x07`**
- UTF-8 負載：`"testing"` → **`74 65 73 74 69 6e 67`**
- 完整輸出：`12 07 74 65 73 74 69 6e 67`（共 9 bytes）。

### 巢狀子訊息（Embedded Messages）

巢狀子訊息在 Wire 上完全等同於一段 `bytes` 負載：外層先寫入自己的 Tag 與內層序列化後的總長度，再直接串接內層訊息的二進位位元組。

例如 `Test3 { Test1 c = 3; }`，其中 `Test1 { int32 a = 1; }` 的 `a = 150`：
- 內層 `Test1` 編碼為：`08 96 01`（共 3 bytes）
- 外層 `c`（欄位編號 3，Wire Type `2`）的 Tag 為 `(3 << 3) | 2 = 26` → **`0x1a`**
- 外層長度前綴：**`0x03`**
- 完整輸出：**`1a 03 08 96 01`**（僅 5 bytes）。

### Packed Repeated 欄位與 `map` 的底層等價表示

在 **Proto3** 以及 **Edition 2023 / 2024** 中，所有純量數值類型的重複欄位（`VARINT`、`I32`、`I64` 家族，不包含 `string`、`bytes` 或子訊息）預設皆採用 **Packed** 模式。與其為每個元素重複寫入一次 Tag，Packed 欄位只會寫入**單一個 `LEN` 紀錄**：

```text
repeated int32 scores = 5;  // 值為 [1, 2, 3]
```

- **Unpacked（Proto2 預設）：** `28 01 28 02 28 03`（每個元素都帶 `0x28` Tag，共 6 bytes）
- **Packed（Proto3 / Editions 預設）：** **`2a 03 01 02 03`**（Tag `(5 << 3) | 2 = 0x2a` + 總長度 `0x03` + 三個數值連續排列，共 5 bytes）

當陣列包含數百個整數時，Packed 編碼能省下至少數百個位元組的 Tag 開銷。值得注意的是，所有合規的 Protobuf 解析器都必須同時接受同一欄位的 Packed 與 Unpacked 編碼，因此調整 `packed` 選項在跨版本傳輸上也是相容的。

至於 `map<K, V> g = 7;` 語法，在 Wire Format 上並沒有獨立的 Map 型別，它完全等價於以下結構的重複子訊息：

```protobuf
message g_Entry {
  K key = 1;
  V value = 2;
}
repeated g_Entry g = 7;
```

### 完整 38-Byte `Person` 封包逐位元組拆解

回到第一節的 `Person` 實例（`name = "John Doe"`、`id = 150`、`email = "jdoe@example.com"`、`delta = -2`、`scores = [1, 2, 3]`），以下是它完整的 **38 位元組** Hex 逐段對照：

| 欄位 | Tag（欄位 : Wire Type） | 長度前綴 | 負載 Hex | 佔用空間 |
| :--- | :--- | :---: | :--- | :---: |
| `name = 1` | `0a` (`1 : LEN`) | `08` (8) | `4a 6f 68 6e 20 44 6f 65` (`"John Doe"`) | 10 bytes |
| `id = 2` | `10` (`2 : VARINT`) | — | `96 01` (`150`) | 3 bytes |
| `email = 3` | `1a` (`3 : LEN`) | `10` (16) | `6a 64 6f 65 40 65 78 61 6d 70 6c 65 2e 63 6f 6d` (`"jdoe@example.com"`) | 18 bytes |
| `delta = 4` | `20` (`4 : VARINT`) | — | `03` (ZigZag `-2 → 3`) | 2 bytes |
| `scores = 5` | `2a` (`5 : LEN`) | `03` (3) | `01 02 03` (Packed `[1, 2, 3]`) | 5 bytes |
| **合計** | — | — | **完整 38 bytes（對比精簡 JSON 83 bytes，縮減 54.2%）** | **38 bytes** |

---

## 5. 互動實驗室：即時 TLV 封包檢視器與 Varint / ZigZag 位元模擬器

紙上推導不如實際動手觀察每一個位元組的變化。下方互動實驗室整合了即時 `Person` TLV 封包檢視器（可即時修改欄位數值並對比 JSON 位元組差距）以及 **Varint / ZigZag 位元模擬器**，讓你親眼驗證 `int32` 與 `sint32` 在負數編碼上的 10x 空間差異：

<div id="pb-interactive-demo" data-locale="zh-hant"></div>
<script defer src="/js/protobuf-demo.js"></script>

---

## 6. Proto2、Proto3 與 Protobuf Editions（`edition = "2024"`）

過去十年間，Protobuf 社群長期分裂在 `syntax = "proto2";` 與 `syntax = "proto3";` 兩套語法之間：Proto2 支援顯式欄位存在性（`optional`/`required`）與預設值，但重複欄位預設不打包；Proto3 簡化了語法並預設 Packed 與開放式 Enum，卻曾一度拿掉 `optional` 的存在性判斷，直到後來才透過 `optional` 關鍵字補回。

為了解決這項長期分歧並讓未來演進不再需要大幅打破語法相容性，Google 推出了 **Protobuf Editions**（目前已發布 `edition = "2023"` 與最新的 **`edition = "2024"`**）。Editions 將 Proto2 與 Proto3 統一為單一語法基底，改用**詞法作用域的 `features.*` 選項**來精細控制行為（可設定於檔案層級、Message 層級或單一欄位層級）。

| 特性維度 | `syntax = "proto2"` | `syntax = "proto3"` | `edition = "2024"`（最新） |
| :--- | :--- | :--- | :--- |
| **欄位存在性（Field Presence）** | 顯式（`optional` / `required`） | 隱式預設（可用 `optional` 開啟顯式） | **`EXPLICIT`（顯式預設）**，可透過 `features.field_presence` 切換 |
| **預設值（`default = ...`）** | 支援 | 不支援 | 支援（顯式存在性欄位） |
| **Packed Repeated 數值** | 預設 Unpacked（需加 `[packed=true]`） | 預設 Packed | **`PACKED` 預設**，可透過 `features.repeated_field_encoding` 調整 |
| **列舉語意（Enum Type）** | `CLOSED`（未知值視為未知欄位） | `OPEN`（未知值保留於欄位中） | **`OPEN` 預設**，可透過 `features.enum_type` 調整 |
| **UTF-8 驗證** | 選用 | 嚴格驗證 | **`VERIFY` 預設**，可透過 `features.utf8_validation` 調整 |
| **Wire Format 相容性** | 標準 TLV 二進位 | 完全相同 | **完全相同（不改變 Binary、Text 或 JSON 格式）** |

對於現有專案，Google 提供了官方自動化遷移工具 **Prototiller**，可以將既有的 `proto2` 與 `proto3` 檔案無痛轉換為對應的 `edition` 語法並保留完全一致的語意與線相容性。

<figure class="fig">
<img src="/images/protobuf/fig03-protobuf-github.avif" alt="GitHub 上的 protocolbuffers/protobuf 官方儲存庫頁面" width="1200" height="750" loading="lazy" />
<figcaption>圖 4：開源於 GitHub 的 <code>protocolbuffers/protobuf</code> 官方儲存庫，包含編譯器、各語言執行期函式庫與 Editions 規範。（來源：<a href="https://github.com/protocolbuffers/protobuf">GitHub - protocolbuffers/protobuf: Protocol Buffers - Google's data interchange format · GitHub</a>）</figcaption>
</figure>

---

## 7. Schema 演進守則與實務最佳實踐

Protobuf 最強大的能力在於**前後端或微服務不必同時升級**，依然能安全讀寫彼此的封包。但這個承諾建立在團隊嚴格遵守以下 Schema 演進守則的前提下：

### 安全的相容變更（Wire-Safe）
- **新增欄位：** 舊版程式會利用 Wire Type 自動略過不認識的欄位；新版程式讀取舊資料時則會回傳該型別的預設值（或未設定狀態）。
- **刪除欄位並保留編號與名稱：** 刪除欄位後**絕對不可重複使用舊的 Field Number**。務必加上 `reserved` 宣告，例如：
  ```protobuf
  reserved 2, 15, 9 to 11;
  reserved "foo", "bar"; // 注意：在 Editions 中改為不加引號的識別字 reserved foo, bar;
  ```
  保留編號可防止舊版二進位封包被錯誤解讀，保留名稱則可避免 ProtoJSON 或 TextFormat 在反序列化時發生欄位衝突。
- **新增列舉值（Enum Values）：** 只要接收端對未知列舉值有妥善處理（例如在 `OPEN` Enum 下保留預設分支），新增項目皆為安全變更。
- **將單一顯式存在性欄位遷入新的 `oneof`：** 新建立僅含該欄位的 `oneof`（或將單欄位 `oneof` 拆回一般欄位）在二進位層級上具有相容性。

### 破壞性不相容變更（Wire-Unsafe）
- **修改現有欄位的 Field Number：** 等同於刪除舊欄位並建立一個全新欄位，必定造成資料遺失或型別解讀錯誤。
- **將欄位移入「已存在」的 `oneof`：** 若舊封包同時傳送了同一 `oneof` 內的兩個欄位，解析結果將產生衝突。

### 未知欄位保留、Last One Wins 與適用邊界

1. **未知欄位（Unknown Fields）的保留差異：** 無論是 Proto2、Proto3 還是 Editions，執行「**二進位讀取 → 重新二進位序列化**」的轉發流程（Round-trip）時，都會完整保留未知欄位。然而，一旦將訊息轉換為 **ProtoJSON** 或在程式中逐欄位手動複製，未知欄位就會被丟棄——設計 API Gateway 或代理層時必須特別留意。
2. **重複出現的欄位語意：** 若同一個單值純量欄位（Singular Scalar）在 Wire 上出現多次，解析器會採用 **Last One Wins**（保留最後讀到的值）；若同一個巢狀子訊息欄位出現多次，解析器則會將兩者的欄位內容**合併（`MergeFrom` 語意）**。
3. **何時不該使用 Protobuf？**
   - **超過 2 GiB 的大型二進位資料或串流媒體：** 單一 Protobuf 訊息有 2 GiB 的硬性上限，大型檔案應改用分塊串流（Chunking）或物件儲存預簽章連結。
   - **需要人類直接開啟編輯的設定檔：** 若檔案主要給維運人員手動修改，YAML、TOML 或 JSONC 遠比需要編譯 Schema 的 Protobuf 更合適。

<p class="mfig-source-note"><strong>參考資源與原始文件：</strong><a href="https://protobuf.dev/">Protocol Buffers Documentation</a> · <a href="https://protobuf.dev/overview/">Overview | Protocol Buffers Documentation</a> · <a href="https://protobuf.dev/programming-guides/encoding/">Encoding | Protocol Buffers Documentation</a> · <a href="https://protobuf.dev/programming-guides/proto3/">Language Guide (proto 3) | Protocol Buffers Documentation</a> · <a href="https://protobuf.dev/editions/overview/">Protobuf Editions Overview | Protocol Buffers Documentation</a> · <a href="https://github.com/protocolbuffers/protobuf">GitHub - protocolbuffers/protobuf: Protocol Buffers - Google's data interchange format · GitHub</a></p>
