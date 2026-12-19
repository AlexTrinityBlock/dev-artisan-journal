---
title: "Python 3.15 與 3.16 新功能全解析：延遲匯入、Tachyon、空值合併與效能躍升"
description: "截至 2026 年 12 月 19 日的完整指南：涵蓋穩定版 Python 3.15.3（PEP 810 延遲匯入、PEP 814 frozendict、PEP 799 Tachyon 效能分析器、JIT 與 Win64 尾端呼叫加速）與 Alpha 測試版 Python 3.16.0a3（PEP 824 ??、正規表達式集合運算、TLS ECH、uuid7 最高 30 倍加速）。"
pubDate: 2026-12-19T13:35:00+01:00
category: "Python"
tags: ["Python", "Python 3.15", "Python 3.15.3", "Python 3.16", "Python 3.16.0a3", "PEP 810", "PEP 814", "PEP 686", "PEP 799", "Tachyon", "PEP 824", "JIT", "Free-Threading", "Performance"]
featured: false
author: "Alex.Hsiao"
readTime: "約 12 分鐘"
cardImage: "./cover.webp"
cardImageAlt: "Python 3.15 與 3.16 新功能專題封面，呈現 PEP 810 延遲匯入、Tachyon 取樣分析器與 PEP 824 空值合併運算子"
---

# Python 3.15 與 3.16 新功能全解析：延遲匯入、Tachyon、空值合併與效能躍升

截至 **2026 年 12 月 19 日**，Python 開發者正站在雙軌並行的重要節點。**Python 3.15** 已正式進入生產環境可用階段：`3.15.0` 於 **2026 年 10 月 9 日**發布，最新錯誤修復版 **`3.15.3`** 於 **2026 年 12 月 8 日**發布，安全性修補支援將持續至 **2031 年 10 月**。另一方面，**Python 3.16** 仍處於早期 Alpha 階段（`3.16.0a3`，於 **2026 年 12 月 15 日**發布），Beta 1 功能凍結預計落在 **2027 年 5 月 4 日**，正式版 `3.16.0` 預計於 **2027 年 10 月 5 日**發布，安全性修補支援至 **2032 年 10 月**。本文明確區分 **Python 3.15 已上線的穩定功能**與 **Python 3.16.0a3 已合併的草案變更**，搭配官方基準測試數據與 Tachyon 視覺化圖表，最後提供實務升級檢查清單。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://docs.python.org/3.15/whatsnew/3.15.html" target="_blank" rel="noopener noreferrer">What's new in Python 3.15 — Python 3.15.3 documentation</a> · <a href="https://docs.python.org/3.16/whatsnew/3.16.html" target="_blank" rel="noopener noreferrer">What's new in Python 3.16 — Python 3.16.0a3 documentation</a> · <a href="https://peps.python.org/pep-0790/" target="_blank" rel="noopener noreferrer">PEP 790 – Python 3.15 Release Schedule</a> · <a href="https://peps.python.org/pep-0826/" target="_blank" rel="noopener noreferrer">PEP 826 – Python 3.16 Release Schedule</a></p>

## 發布時程：穩定版 3.15 與 Alpha 測試版 3.16

在採用新語法或規劃執行環境升級之前，請先確認兩個分支的成熟度差異。Python 3.15 的功能已經定案，適合立即進行生產環境升級評估；Python 3.16 的項目則反映 `3.16.0a3` 現況，在 Beta 1 功能凍結前仍可能調整。

| 項目 | Python 3.15（穩定版） | Python 3.16（早期 Alpha） |
| :--- | :--- | :--- |
| **目前版本（2026-12-19）** | `3.15.3`（2026-12-08 發布） | `3.16.0a3`（2026-12-15 發布） |
| **正式版 / 功能凍結** | `3.15.0` 已於 2026-10-09 發布 | Beta 1 凍結預計 2027-05-04 |
| **最終正式版** | 已發布（目前處於錯誤修復期） | `3.16.0` 預計 2027-10-05 |
| **安全性修補期限** | 2031 年 10 月 | 2032 年 10 月 |
| **發布時程 PEP（Python Enhancement Proposal）** | [PEP 790](https://peps.python.org/pep-0790/) | [PEP 826](https://peps.python.org/pep-0826/) |
| **建議使用情境** | 生產環境升級與新服務部署 | CI（持續整合）相容性測試與前期技術評估 |

<figure class="mfig">
  <img src="/images/python-3-15-3-16/python-315-316-timeline.zh-hant.svg" alt="Python 3.15 穩定版（2026-10-09 發布 3.15.0、2026-12-08 發布 3.15.3、2031 年 10 月終止支援）與 Python 3.16 Alpha 版（2026-12-15 發布 3.16.0a3、2027-05-04 Beta 1、2027-10-05 正式版、2032 年 10 月終止支援）發布時程圖" width="960" height="340" loading="eager" />
  <figcaption>圖 1 — 截至 2026 年 12 月 19 日的 Python 3.15 與 3.16 發布時程。實心節點代表已發布版本，虛線節點代表預計里程碑。來源：<a href="https://peps.python.org/pep-0790/" target="_blank" rel="noopener noreferrer">PEP 790</a> 與 <a href="https://peps.python.org/pep-0826/" target="_blank" rel="noopener noreferrer">PEP 826</a>。</figcaption>
</figure>

## Python 3.15：已於生產環境上線的重點功能

Python 3.15 聚焦於更快的啟動速度、更安全的預設行為、原生統計式效能分析工具，以及為無鎖執行（Free-Threading，移除全域直譯器鎖 **GIL**, Global Interpreter Lock 的建置）打下更穩固的 C **API**（Application Programming Interface，應用程式介面）基礎。

### 明確的延遲匯入（PEP 810）

命令列工具與大型應用程式往往在啟動時耗費數百毫秒匯入當次根本不會執行的模組。[PEP 810](https://peps.python.org/pep-0810/) 透過全新的軟關鍵字 `lazy` 引入明確、需主動啟用的**延遲匯入**機制：

```python
lazy import json
lazy from pathlib import Path

def load_config(raw: str) -> dict:
    # 僅在這裡第一次參照 `json` 時才會真正載入模組
    return json.loads(raw)

def read_text(path: str) -> str:
    return Path(path).read_text(encoding="utf-8")
```

當直譯器遇到延遲匯入時，它不會立刻執行目標模組，而是在模組命名空間綁定一個輕量的 `types.LazyImportType` 代理物件；直到程式碼第一次存取該名稱時，Python 才會透明地實體化（載入並快取）模組。核心設計重點如下：

- **模組層級限制：** `lazy import` 與 `lazy from` 僅允許出現在模組頂層，不可放在函式、類別或 `try`/`except` 區塊內。
- **雙位置追蹤堆疊（Dual-site tracebacks）：** 若後續載入失敗，錯誤訊息會同時標出 `lazy import` 的宣告位置與首次參照位置，除錯資訊相當清楚。
- **全域政策控制：** 維運端可使用 `-X lazy_imports={all|normal}` 或環境變數 `PYTHON_LAZY_IMPORTS` 覆寫行為，也可透過 `sys.set_lazy_imports()` 以程式碼控制，或以模組內的 `__lazy_modules__` 宣告。

<figure class="mfig">
  <img src="/images/python-3-15-3-16/python-315-lazy-import-flow.zh-hant.svg" alt="PEP 810 延遲匯入與一般即時匯入之流程對照圖，說明 types.LazyImportType 代理物件、首次使用時載入與失敗時的雙位置追蹤堆疊" width="960" height="360" loading="lazy" />
  <figcaption>圖 2 — PEP 810 延遲匯入如何以 <code>types.LazyImportType</code> 代理延後模組載入至首次參照，並在實體化失敗時保留雙位置追蹤堆疊。來源：<a href="https://peps.python.org/pep-0810/" target="_blank" rel="noopener noreferrer">PEP 810</a>。</figcaption>
</figure>

### 內建不可變字典、哨兵值與預設 UTF-8 模式

四項提升日常開發體驗與安全性的 PEP 正式進入標準語法與內建型別：

- **`frozendict`（[PEP 814](https://peps.python.org/pep-0814/)）：** 全新內建不可變映射型別，直接繼承自 `object` 而非 `dict`。當鍵與值皆可雜湊（hashable）時本身也可雜湊，與其他映射比較時不區分順序，並獲得標準函式庫支援。
- **哨兵值（[PEP 661](https://peps.python.org/pep-0661/)）：** 內建 `sentinel` 型別取代過去土法煉鋼的 `object()` 佔位符，提供具清楚名稱、可區別於 `None` 且型別推論良好的單例佔位物件。
- **預設啟用 UTF-8（8 位元 Unicode 轉換格式）模式（[PEP 686](https://peps.python.org/pep-0686/)）：** 文字 I/O 現在預設採用 UTF-8，不再受作業系統區域設定影響。若需相容舊式系統編碼，仍可透過 `PYTHONUTF8=0`、`-X utf8=0` 或明確傳入 `encoding="locale"` 關閉。
- **推導式解包（[PEP 798](https://peps.python.org/pep-0798/)）：** 串列、集合、字典與產生器推導式現在皆可直接搭配 `*` 與 `**` 解包。

```python
# PEP 814：內建不可變且可雜湊的映射型別
DEFAULT_HEADERS = frozendict({"accept": "application/json", "user-agent": "py315"})

# PEP 661：語意清晰的內建哨兵值
MISSING = sentinel("MISSING")

def fetch_setting(config: frozendict, key: str, default=MISSING):
    return config.get(key, default)

# PEP 798：直接在推導式內解包
nested_lists = [[1, 2], [3, 4], [5]]
flat_list = [*chunk for chunk in nested_lists]            # [1, 2, 3, 4, 5]
merged_set = {*group for group in ({1, 2}, {2, 3})}       # {1, 2, 3}
merged_dict = {**part for part in ({"a": 1}, {"b": 2})}   # {"a": 1, "b": 2}
gen_flat = (*chunk for chunk in nested_lists)             # 延遲計算產生器
```

### 內建 profiling 套件與 Tachyon（PEP 799）

[PEP 799](https://peps.python.org/pep-0799/) 將 Python 效能分析工具整併至全新的 `profiling` 套件，並推出 **Tachyon**（`profiling.sampling`）統計式取樣分析器，最高取樣頻率可達 **1,000,000 Hz（1 MHz）**。由於 Tachyon 是從外部讀取堆疊框架而無需插樁每一次函式呼叫，它能以極低額外開銷分析執行中的正式服務：

- **子指令：** `attach`（附加至執行中 **PID**，處理程序 ID）、`run`（啟動並分析腳本或模組）、`dump`（檢視已儲存的取樣檔）。
- **取樣模式（`--mode`）：** 支援 `wall`、`cpu`、`gil` 與 `exception`。
- **輸出與分析旗標：** 提供 `--flamegraph`、`--heatmap`、`--gecko`、`--live`、`--async-aware` 與 `--opcodes`。
- **舊模組搬遷：** `cProfile` 已移至 `profiling.tracing`；純 Python 實作的 `profile` 模組已被棄用，預計於 **Python 3.17** 移除。

```bash
# 附加至執行中的處理程序並產生互動式火焰圖 HTML
python -m profiling.sampling attach --mode cpu --flamegraph -o cpu-flame.html 12345

# 執行腳本並啟用非同步感知（async-aware）牆上時間分析，輸出熱力圖
python -m profiling.sampling run --mode wall --async-aware --heatmap -o heat.html app.py
```

<figure class="mfig">
  <img src="/images/python-3-15-3-16/tachyon-flamegraph.avif" alt="Python 3.15 官方 Tachyon 統計式取樣效能分析器火焰圖，以寬度呈現各函式呼叫堆疊的取樣占比" width="1200" height="429" loading="lazy" />
  <figcaption>圖 3 — 官方 Tachyon（<code>profiling.sampling</code>）火焰圖輸出，各區段寬度對應取樣到的執行時間占比。來源：<a href="https://docs.python.org/3.15/library/profiling.sampling.html" target="_blank" rel="noopener noreferrer">profiling.sampling — Statistical sampling profiler (Tachyon)</a>。</figcaption>
</figure>

<figure class="mfig">
  <img src="/images/python-3-15-3-16/tachyon-heatmap.avif" alt="Python 3.15 官方 Tachyon 統計式取樣效能分析器原始碼熱力圖，以顏色深淺標示熱點程式行" width="1128" height="219" loading="lazy" />
  <figcaption>圖 4 — 官方 Tachyon 逐行熱力圖輸出，直接將執行熱點對應至原始碼行號。來源：<a href="https://docs.python.org/3.15/library/profiling.sampling.html" target="_blank" rel="noopener noreferrer">profiling.sampling — Statistical sampling profiler (Tachyon)</a>。</figcaption>
</figure>

### 標準函式庫、型別系統、C API 與無鎖執行

除了主要語言特性外，Python 3.15 也強化了套件初始化、靜態型別與 C 擴充模組生態系：

- **標準函式庫與套件機制：** [PEP 791](https://peps.python.org/pep-0791/) 新增 `math.integer` 整數專用數學函式；Unicode 支援升級至 **Unicode 17.0.0**；[PEP 829](https://peps.python.org/pep-0829/) 引入 `.start` 檔案，逐步取代在 `.pth` 檔中直接執行 `import` 的做法。
- **型別系統強化：** [PEP 728](https://peps.python.org/pep-0728/) 為 `TypedDict` 新增 `closed` 與 `extra_items`；[PEP 747](https://peps.python.org/pep-0747/) 引入 `typing.TypeForm[T]`；[PEP 800](https://peps.python.org/pep-0800/) 新增 `@typing.disjoint_base` 以協助型別檢查器推論互斥基底類別。
- **C API 與 ABI（Application Binary Interface，應用程式二進位介面）：** [PEP 803](https://peps.python.org/pep-0803/) 定義供無鎖執行建置使用的穩定 ABI **`abi3t`**，搭配 [PEP 793](https://peps.python.org/pep-0793/)（`PyModExport_*` 進入點）與 [PEP 820](https://peps.python.org/pep-0820/)（`PySlot`）。此外還有 [PEP 782](https://peps.python.org/pep-0782/) 的 `PyBytesWriter` 與 [PEP 788](https://peps.python.org/pep-0788/) 的直譯器終止防護機制。
- **可觀測性、官方二進位檔與記憶體配置器：** [PEP 831](https://peps.python.org/pep-0831/) 預設保留**框架指標（frame pointers）**，讓 `perf`、eBPF 等原生分析器能同時展開 Python 與 C 堆疊。macOS 官方安裝檔現在預設啟用**無鎖執行（Free-Threading）**；Windows 64 位元官方二進位檔啟用**尾端呼叫直譯器（tail-calling interpreter，透過尾端呼叫分派位元組碼以減少分支預測失誤）**（以 **MSVC** 18 / Microsoft Visual C++、VS 2026 編譯）；`PyMem_RawMalloc()` 預設改用 **`mimalloc`**。

### Python 3.15 官方基準測試與安全性修復（3.15.2 / 3.15.3）

Python 3.15 官方說明文件中的 `pyperformance` 與微基準測試顯示多項顯著加速：

- **實驗性 JIT（Just-In-Time，即時編譯）編譯器：** 升級至 **LLVM 21**（Low Level Virtual Machine 編譯器基礎設施），導入追蹤前端（tracing frontend）、基礎暫存器配置與參考計數消除最佳化，於 x86-64 Linux 取得 **7–8%** 幾何平均加速（`pyperformance` 套件各項目比率的乘積平均），於 AArch64 macOS 取得 **11–12%** 加速。
- **Windows 64 位元尾端呼叫直譯器：** 使用 MSVC 18（VS 2026 18.1.1）編譯並於 Ryzen 7 5800X 實測，取得 **15–20%** 幾何平均加速（大型函式庫約 **14%**，小型長執行腳本最高達 **40%**）。
- **`base64` 模組：** 編碼速度達 **2×**、解碼速度達 **3×**；Ascii85、Base85、Z85 與 Base32 改以 C 實作，效能提升約 **100×**（Ascii85/Base85/Z85 記憶體用量減少約 **100×**）。
- **`csv.Sniffer.sniff()`：** 最高提升 **1.6×**。
- **重點安全性與小版號修復：** **`3.15.2`** 更新 `ssl` 模組以拒絕已外洩的 **eMudhra** 中繼 **CA**（憑證授權機構）金鑰（**CVE 2026-115557**，常見漏洞與披露編號）；**`3.15.3`** 修正所有 limited C API 版本上將參考計數操作 `Py_INCREF`/`Py_DECREF` 作為函式呼叫的行為。

## Python 3.16（Alpha 3）：搶先一覽下一代變革

> **Alpha 草案提醒：** 本節內容皆對應 **`Python 3.16.0a3`**（2026 年 12 月 15 日發布）。在 **2027 年 5 月 4 日**預計的 Beta 1 功能凍結之前，所有新功能與移除項目仍可能調整，請勿將 Alpha 版本部署至生產環境。

### 空值合併運算子（PEP 824）

已於 **2026 年 11 月 24 日**定案為 Final 的 [PEP 824](https://peps.python.org/pep-0824/) 引入空值合併運算子 **`??`**。與會對所有假值（`0`、`""`、`[]`、`False`）觸發備援值的 `or` 不同，`??` 僅在左側為 `None` 時才會評估並回傳右側運算元：

```python
def resolve_timeout(configured: int | None) -> int:
    # 若用 `or`，configured=0 會被誤判為假值而覆蓋成 30！
    wrong = configured or 30
    # 使用 `??`（PEP 824），僅在為 None 時才使用預設值：
    return configured ?? 30

assert resolve_timeout(0) == 0        # 保留 0
assert resolve_timeout(None) == 30    # None 改回傳 30
assert ("" ?? "guest") == ""          # 保留空字串
assert ([] ?? ["default"]) == []      # 保留空串列
```

### 正規表達式、TLS ECH 與標準函式庫新增項目

- **`re` 正規表達式升級：** 新增 **UTS #18**（Unicode 技術標準第 18 號：Unicode 正規表達式）集合運算——差集 `[A--B]`、交集 `[A&&B]`、聯集 `[A||B]`——以及巢狀字元類別（例如 `[a-z--[aeiou]]`）與 Unicode 屬性跳脫 `\p{...}` / `\P{...}`。
- **`ssl` 加密客戶端問候（ECH）：** 搭配 **OpenSSL 4.0+** 支援 **ECH**（Encrypted Client Hello），能在 **TLS**（傳輸層安全協定）交握期間加密目標主機名稱（SNI，伺服器名稱指示）等敏感資訊。
- **Unicode 18.0.0 與標準函式庫便利功能：** Unicode 升級至 **18.0.0**；`iter()` 與 `aiter()` 新增 `stop_exception` 參數；`ZipFile` 新增 `remove()` 與 `repack()`；`concurrent.interpreters.Interpreter` 成為上下文管理器（context manager）；移除未使用的 `DELETE_DEREF` 位元組碼指令。

### 已合併於 3.16.0a3 的效能提升

即便仍處於 Alpha 3，多項高回報的效能最佳化已經合併並完成量化量測：

| 工作負載 / 操作 | `3.16.0a3` 加速與記憶體變化 | 背後關鍵改動 |
| :--- | :--- | :--- |
| `uuid.uuid7()`（通用唯一識別碼 UUID v7） | **29.64× 加速** | `_uuid` 新增 C 實作 |
| `uuid.uuid4()` | **15.01× 加速** | `_uuid` 新增 C 實作 |
| `uuid.UUID(str)` | **6.76× 加速** | C 加速字串解析 |
| `str(uuid)` | **6.66× 加速** | C 加速字串格式化 |
| `uuid.UUID(bytes)` | **5.16× 加速** | C 加速建構流程 |
| `ast.parse()`（抽象語法樹 AST） | **約 16% 加速**、**記憶體減少 52%** | 行內屬性搭配共享鍵表 |
| `async_generators`（`pyperformance`） | **約 30% 加速** | 非同步產生器直譯器最佳化 |

<figure class="mfig">
  <img src="/images/python-3-15-3-16/python-315-316-benchmarks.zh-hant.svg" alt="橫向長條圖對照 Python 3.15 官方基準測試（Linux/macOS JIT、Win64 尾端呼叫、base64 編解碼、csv.Sniffer）與 Python 3.16.0a3 基準測試（uuid4、uuid7、UUID 解析、ast.parse、async_generators）" width="960" height="400" loading="lazy" />
  <figcaption>圖 5 — Python 3.15 與 Python 3.16.0a3 官方公開效能提升總覽，涵蓋幾何平均加速（JIT、Win64 尾端呼叫、<code>async_generators</code>、<code>ast.parse()</code>）與標準函式庫微基準測試（<code>base64</code>、<code>csv.Sniffer</code>、<code>uuid</code>）。來源：<a href="https://docs.python.org/3.15/whatsnew/3.15.html" target="_blank" rel="noopener noreferrer">Python 3.15 What's New</a> 與 <a href="https://docs.python.org/3.16/whatsnew/3.16.html" target="_blank" rel="noopener noreferrer">Python 3.16 What's New</a>。</figcaption>
</figure>

### 平台支援與 3.16.0a3 主要移除項目

Apple 生態系建置支援持續擴大：`3.16.0a3` 加入 **tvOS**、**watchOS** 與 **visionOS** 建置支援（目前尚未成為 [PEP 11](https://peps.python.org/pep-0011/) 正式支援層級），並為 **iOS** 新增無鎖執行與除錯建置組態。同時，內附的 **`libmpdec`** 函式庫已被移除，從原始碼編譯 CPython 時須改為連結系統層級的 `libmpdec`。

以下舊版 API 已於 `3.16.0a3` **正式移除**：

| 已移除之 API / 功能 | 建議替代方案 / 遷移行動 |
| :--- | :--- |
| `asyncio` 事件迴圈政策系統與 `asyncio.iscoroutinefunction()` | 改用 `inspect.iscoroutinefunction()` 與自訂 `loop_factory` |
| `_pyio` 模組 | 改用標準 `io` 模組 |
| `array` `'u'` 格式碼 | 改用 `'w'`（`Py_UCS4`）格式碼 |
| `annotationlib.ForwardRef._evaluate()` | 改用公開的 `annotationlib` 求值輔助函式 |
| `shutil.ExecError` | 改捕捉 `OSError` / `subprocess.SubprocessError` |
| `sys._enablelegacywindowsfsencoding()` | 改採標準 UTF-8 檔案系統編碼 |
| `sysconfig.expand_makefile_vars()` | 改用受支援的 `sysconfig.get_config_vars()` 流程 |
| `tarfile.TarFile.tarfile` | 停止存取已移除的內部屬性 |
| `ElementTree.write_c14n()` | 改用持續維護的正規化工具 |

## 實務升級檢查清單：現在的 3.15.3 與未來的 3.16.0

透過下表一次盤點現在升級至 Python 3.15.3 的行動項目，以及提前為 Python 3.16.0 做好的相容性準備：

| 檢查面向 | Python 3.15.3（立即執行） | Python 3.16.0（2027 準備） |
| :--- | :--- | :--- |
| **部署策略** | 確認第三方 wheel 相容後（特別是 `abi3t` 與無鎖執行需求）可升級測試與生產環境 | 在 CI 加入 *allow-failure* 的 `3.16.0a3` 測試矩陣，及早捕捉破壞性變更 |
| **安全性與 C API** | 直接升至 **`3.15.3`**，取得 `3.15.2` 的 eMudhra CA 封鎖（CVE 2026-115557）與 `3.15.3` limited API 修正 | 若自行編譯 CPython，請確認建置環境已安裝系統版 `libmpdec` |
| **啟動與效能** | 將大型 **CLI**（命令列介面）或選用相依套件改用 `lazy import`（PEP 810）；測試 Win64 尾端呼叫二進位檔與實驗性 JIT | 避免提前為 `uuid` 或 `ast.parse()` 做微最佳化，升級後再重新量測 |
| **編碼與 I/O** | 在預設 UTF-8 模式（PEP 686）下執行測試；僅對舊式系統保留 `encoding="locale"` 或 `PYTHONUTF8=0` | 確認程式碼已完全移除 `_pyio` 與 `sys._enablelegacywindowsfsencoding()` |
| **效能分析與觀測** | 改用 **Tachyon**（`profiling.sampling`）進行低開銷分析，並於 Python 3.17 前汰換 `profile` | 保留原生建置的框架指標（`PEP 831`）以維持完整堆疊展開能力 |
| **非同步與移除項** | 開始盤點 `asyncio` 事件迴圈政策與 `asyncio.iscoroutinefunction()` 呼叫點 | 在 Beta 1（2027-05-04）前清除上述 9 項已移除 API |

無論您是打算在本季導入 **Python 3.15.3** 以享受延遲匯入、Tachyon 取樣分析與 Win64 效能提升，還是準備在 CI 中提前追蹤 **Python 3.16.0a3** 的 `??` 與 `30×` `uuid7()` 變革，將穩定版與 Alpha 草案分軌管理都能大幅降低升級風險與重構成本。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://docs.python.org/3.15/whatsnew/3.15.html" target="_blank" rel="noopener noreferrer">What's new in Python 3.15 — Python 3.15.3 documentation</a> · <a href="https://docs.python.org/3.16/whatsnew/3.16.html" target="_blank" rel="noopener noreferrer">What's new in Python 3.16 — Python 3.16.0a3 documentation</a> · <a href="https://docs.python.org/3.15/library/profiling.sampling.html" target="_blank" rel="noopener noreferrer">profiling.sampling — Statistical sampling profiler (Tachyon)</a> · <a href="https://www.python.org/downloads/release/python-3150/" target="_blank" rel="noopener noreferrer">Python Release Python 3.15.0</a> · <a href="https://www.python.org/downloads/release/python-3153/" target="_blank" rel="noopener noreferrer">Python Release Python 3.15.3</a> · <a href="https://www.python.org/downloads/release/python-3160a3/" target="_blank" rel="noopener noreferrer">Python Release Python 3.16.0a3</a> · <a href="https://peps.python.org/pep-0790/" target="_blank" rel="noopener noreferrer">PEP 790 – Python 3.15 Release Schedule</a> · <a href="https://peps.python.org/pep-0826/" target="_blank" rel="noopener noreferrer">PEP 826 – Python 3.16 Release Schedule</a> · <a href="https://peps.python.org/pep-0661/" target="_blank" rel="noopener noreferrer">PEP 661</a> · <a href="https://peps.python.org/pep-0686/" target="_blank" rel="noopener noreferrer">PEP 686</a> · <a href="https://peps.python.org/pep-0728/" target="_blank" rel="noopener noreferrer">PEP 728</a> · <a href="https://peps.python.org/pep-0747/" target="_blank" rel="noopener noreferrer">PEP 747</a> · <a href="https://peps.python.org/pep-0782/" target="_blank" rel="noopener noreferrer">PEP 782</a> · <a href="https://peps.python.org/pep-0788/" target="_blank" rel="noopener noreferrer">PEP 788</a> · <a href="https://peps.python.org/pep-0791/" target="_blank" rel="noopener noreferrer">PEP 791</a> · <a href="https://peps.python.org/pep-0793/" target="_blank" rel="noopener noreferrer">PEP 793</a> · <a href="https://peps.python.org/pep-0798/" target="_blank" rel="noopener noreferrer">PEP 798</a> · <a href="https://peps.python.org/pep-0799/" target="_blank" rel="noopener noreferrer">PEP 799</a> · <a href="https://peps.python.org/pep-0800/" target="_blank" rel="noopener noreferrer">PEP 800</a> · <a href="https://peps.python.org/pep-0803/" target="_blank" rel="noopener noreferrer">PEP 803</a> · <a href="https://peps.python.org/pep-0810/" target="_blank" rel="noopener noreferrer">PEP 810</a> · <a href="https://peps.python.org/pep-0814/" target="_blank" rel="noopener noreferrer">PEP 814</a> · <a href="https://peps.python.org/pep-0820/" target="_blank" rel="noopener noreferrer">PEP 820</a> · <a href="https://peps.python.org/pep-0824/" target="_blank" rel="noopener noreferrer">PEP 824</a> · <a href="https://peps.python.org/pep-0829/" target="_blank" rel="noopener noreferrer">PEP 829</a> · <a href="https://peps.python.org/pep-0831/" target="_blank" rel="noopener noreferrer">PEP 831</a></p>
