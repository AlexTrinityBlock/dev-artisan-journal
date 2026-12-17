---
title: "Python uvloop 深度解析：Cython + libuv 底層架構、官方基準測試與 Python 3.11–3.16 遷移指南"
description: "全面剖析 Python uvloop v0.24.0：Cython 與 libuv v1.53.0 如何讓 asyncio 吞吐量提升 2–4 倍、官方 TCP echo 基準測試拆解、在 Python 3.16 移除 EventLoopPolicy 前從 uvloop.install() 遷移至 loop_factory，以及 POSIX 平台支援限制。"
pubDate: 2026-12-17T10:00:00+01:00
category: "Backend"
tags: ["Python", "uvloop", "asyncio", "libuv", "Cython", "事件迴圈", "效能優化", "後端開發"]
keywords: ["Python uvloop", "uvloop v0.24.0", "uvloop vs asyncio", "libuv v1.53.0", "Cython event loop", "uvloop.run", "loop_factory", "EventLoopPolicy deprecation", "Python 3.16 asyncio", "epoll", "kqueue", "TCP echo benchmark"]
featured: false
author: "Alex.Hsiao"
readTime: "12 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "Python uvloop v0.24.0 深度解析文章封面，呈現 Cython、libuv v1.53.0 與高吞吐 asyncio 事件迴圈架構"
---

在 Python 中建置高併發網路服務時，效能瓶頸往往不只出在商業邏輯，更常出現在**事件迴圈（Event Loop）**——也就是 Python 內建非同步 I/O 框架（`asyncio`）中負責監控 Socket、計時器與協程（Coroutine）的核心排程器。**`uvloop`**（`MagicStack/uvloop`，採用寬鬆的 **MIT** 與 **Apache-2.0** 雙重開源授權）是一款可直接替換標準函式庫 `asyncio` 事件迴圈的高速引擎。於 2026 年 12 月 8 日釋出的 **`uvloop v0.24.0`**，以 **Cython**（一種將帶有靜態型別標註的類 Python 語法編譯為原生 C 擴充模組的語言）實作，底層封裝 **`libuv v1.53.0`**（最初為 Node.js 打造的跨平台非同步 I/O C 函式庫），在不需修改任何 `async`/`await` 應用程式碼的情況下，即可帶來比標準 `asyncio` **快 2 到 4 倍**的吞吐量。

<p class="mfig-source-note"><strong>原始資料來源：</strong> <a href="https://github.com/MagicStack/uvloop" target="_blank" rel="noopener noreferrer">MagicStack/uvloop (GitHub Repository)</a> · <a href="https://github.com/MagicStack/uvloop/releases/tag/v0.24.0" target="_blank" rel="noopener noreferrer">uvloop v0.24.0 Release Notes</a> · <a href="https://pypi.org/project/uvloop/" target="_blank" rel="noopener noreferrer">uvloop on PyPI</a> · <a href="https://uvloop.readthedocs.io/" target="_blank" rel="noopener noreferrer">uvloop Official Documentation</a> · <a href="https://libuv.org/" target="_blank" rel="noopener noreferrer">libuv Official Site</a> · <a href="https://docs.python.org/3/library/asyncio-policy.html" target="_blank" rel="noopener noreferrer">Python asyncio Policies Documentation</a> · <a href="https://docs.python.org/3/library/asyncio-eventloop.html" target="_blank" rel="noopener noreferrer">Python asyncio Event Loop Documentation</a></p>

如果你正準備搭配現代化的 ASGI 伺服器（例如以 Rust 撰寫的 Granian）部署 Python Web 服務——可參閱我們的系列文章 [Granian：Rust 驅動的高效能 Python Web 伺服器](/zh-hant/blog/2026/12-granian-rust-server/) 與 [Granian + uvloop 生產環境實戰配置](/zh-hant/blog/2026/12-granian-uvloop-setup/)——深入理解 `uvloop` 的底層機制以及 Python 3.11–3.16 的初始化 **API**（Application Programming Interface，應用程式介面）演進，將是維持線上服務穩定性的關鍵。

---

## 1. 底層架構：為何 `uvloop` 比標準 `asyncio` 快 2–4 倍

在 **CPython**（以 C 語言實作的標準 Python 直譯器）中，**全域直譯器鎖（Global Interpreter Lock，簡稱 `GIL`）**規定同一時間只能有一個執行緒執行 Python 位元組碼。非同步 I/O 透過**事件迴圈（Event Loop）**避開多執行緒鎖競爭：單一執行緒不斷向作業系統核心詢問哪些檔案描述符（File Descriptor）已可讀取或寫入，再恢復對應的 Python 協程執行。

然而，標準函式庫的 `asyncio` 事件迴圈（`BaseSelectorEventLoop`）絕大部分以純 Python 撰寫。每次 Socket 變為可讀、計時器到期或回呼函式（Callback）排程時，純 Python 版 `asyncio` 都必須配置 Python 物件、走過 Python 方法分派（Dispatch），再透過 `selectors` 模組呼叫作業系統介面。

`uvloop` 透過三層原生架構徹底消除這些熱路徑（Hot Path）開銷：

1. **Cython 編譯的 `uvloop.Loop`**：`uvloop` 使用 **Cython** 完整實作 `asyncio.AbstractEventLoop` 介面。由於 Cython 會將 `.pyx` 原始碼直接編譯為 C 語言擴充模組，回呼佇列、計時器堆積（Timer Heap）、Socket 控制代碼與緩衝區指標全數以 C 結構體儲存，大幅減少 Python 堆積物件配置。
2. **直接整合 `libuv v1.53.0`**：`uvloop` 不經過 Python 的 `selectors` 模組，而是將 Socket 輪詢、**傳輸控制協定（Transmission Control Protocol，簡稱 `TCP`）**緩衝區管理、DNS 解析、訊號處理與子行程管理直接委派給 C 語言的 **`libuv`**。
3. **作業系統核心級事件多工（`epoll` 與 `kqueue`）**：`libuv` 會自動選用效率最高的**可攜式作業系統介面（Portable Operating System Interface，簡稱 `POSIX`）**核心就緒通知機制——在 Linux 上使用 **`epoll`**（時間複雜度 `O(1)` 的可擴展 I/O 事件通知介面），在 macOS／BSD 上則使用 **`kqueue`**（核心事件佇列）。

<figure class="mfig-frame"><img src="/images/python-uvloop/uvloop-architecture.svg" alt="單色架構對比圖，呈現標準函式庫純 Python asyncio 與 Cython 編譯的 uvloop.Loop 結合 libuv v1.53.0 及核心 epoll/kqueue 的差異" width="960" height="540" loading="lazy" /><figcaption>FIG 01 // 架構對比：純 Python 標準函式庫 asyncio（左）與 Cython 編譯的 uvloop.Loop + libuv v1.53.0 + 核心 epoll/kqueue（右）。</figcaption></figure>

由於 `uvloop.Loop` 嚴格遵循 `AbstractEventLoop` 介面規範，既有的 `async def` 函式、`asyncio.gather()`、`asyncio.TaskGroup` 以及第三方套件（如 `httpx`、`asyncpg`、`redis-py`）皆可無痛相容，同時大幅降低事件迴圈本身的 CPU 消耗。

---

## 2. 官方基準測試拆解：TCP Echo 吞吐量（`RPS`）

為了在排除應用層雜訊的前提下量測純粹的事件迴圈開銷，`MagicStack/uvloop` 官方維護了一套標準化的 **TCP** Echo 基準測試，針對三種抽象層級（`sockets`、`streams`、`protocol`）與三種封包大小——**1 `KiB`**（1,024 位元組，即 **Kibibyte**）、**10 `KiB`** 與 **100 `KiB`**——量測每秒請求數（**Requests Per Second，簡稱 `RPS`**）。

<figure class="mfig-frame"><img src="/images/python-uvloop/uvloop-benchmark-official.avif" alt="MagicStack/uvloop 官方 TCP echo 基準測試圖表，比較 asyncio 與 uvloop 在 sockets、streams、protocol 三層於 1 KiB、10 KiB、100 KiB 負載下的每秒請求數" width="1600" height="585" loading="eager" /><figcaption>FIG 02 // MagicStack/uvloop 官方 TCP echo 基準測試（1 KiB、10 KiB 與 100 KiB 封包下的 Requests/sec）。來源：MagicStack/uvloop 官方儲存庫。</figcaption></figure>

從官方圖表可以歸納出關鍵數據：

| 實作與 API 層級 | 1 `KiB`（`RPS`） | 10 `KiB`（`RPS`） | 100 `KiB`（`RPS`） | 工程判讀 |
|---|---|---|---|---|
| `asyncio sockets` | ~13,500 | ~11,500 | ~8,500 | 吞吐量最低；每次呼叫 `sock_recv`/`sock_sendall` 的 Python 協程封裝成本極高 |
| `asyncio streams` | ~17,500 | ~13,000 | ~8,500 | 高階 `StreamReader`/`StreamWriter` 在 Python 回呼之上再增加緩衝區處理開銷 |
| `asyncio protocol` | ~43,000 | ~35,000 | ~12,500 | 標準函式庫中最快的路徑，透過 `asyncio.Protocol` 避開每個封包的協程切換 |
| `uvloop streams` | ~44,000 | ~37,500 | ~12,000 | 以更易用的 `async`/`await` 串流 API，達成媲美標準庫底層 `protocol` 的效能 |
| `uvloop sockets` | ~52,000 | ~47,000 | ~20,500 | 在 1 `KiB` 下比 `asyncio sockets` 快將近 **4 倍** |
| `uvloop protocol` | **~105,000+** | **~83,000** | **~23,500** | 在 1 `KiB` 下比 `asyncio protocol` 快約 **2.4 倍**，單核心即突破 105k `RPS` |

觀察不同封包大小的變化趨勢：當封包較小時（**1 `KiB`**），I/O 瓶頸主要由排程與系統呼叫開銷主導，此時 `uvloop protocol`（~105k+ `RPS`）大幅領先 `asyncio protocol`（~43k `RPS`）；當封包放大至 **100 `KiB`**，記憶體複製與核心 TCP 緩衝區頻寬佔比提高，但 `uvloop` 依然維持約 **1.9 倍至 2.4 倍**的顯著優勢。

---

## 3. 現代 Python 3.11–3.16 API：以 `loop_factory` 取代 `uvloop.install()`

過去多年來，`uvloop` 文件中最常見的寫法是在程式進入點呼叫 `uvloop.install()`，藉此修改全域的 **`EventLoopPolicy`**（`asyncio` 中用來控制各執行緒如何建立與取得預設事件迴圈的策略物件）。

然而在現代 Python 中，這套全域策略模式已被正式**棄用（Deprecated）**：

- **Python 3.11**：引入 `asyncio.Runner` 與 `loop_factory` 參數——一個直接傳入的可呼叫工廠函式，無需改動全域狀態即可建構事件迴圈。
- **Python 3.12**：`asyncio.run()` 新增 `loop_factory` 參數，使標準進入點不再依賴 `EventLoopPolicy`，同時 `EventLoopPolicy` 進入棄用階段。
- **Python 3.14**：呼叫 `asyncio.set_event_loop_policy()`（包含透過 `uvloop.install()` 間接呼叫）會觸發 **`DeprecationWarning`**（Python 內建的棄用警告類別，提示該功能將於未來版本移除）。
- **Python 3.16**：`EventLoopPolicy` 與 `set_event_loop_policy()` 排定從標準函式庫中**完全移除**。

<figure class="mfig-frame"><img src="/images/python-uvloop/uvloop-api-migration.svg" alt="Python 3.11 至 3.16 EventLoopPolicy 棄用與移除時間軸，以及遷移至 uvloop.run() 與 loop_factory=uvloop.new_event_loop 的對照圖" width="960" height="520" loading="lazy" /><figcaption>FIG 03 // Python 3.11–3.16 EventLoopPolicy 棄用與移除時間軸，以及建議的 uvloop.run() / loop_factory=uvloop.new_event_loop 遷移路徑。</figcaption></figure>

### 現代 Python 建議寫法

#### 方案 A：`uvloop.run()`（最簡潔的 `asyncio.run()` 替代方案）

若想用一行程式碼直接取代 `asyncio.run(main())`，`uvloop.run()` 會妥善處理迴圈建立、執行與資源清理，且完全不碰觸全域策略：

```python
import uvloop

async def main() -> None:
    print("Running on uvloop")

if __name__ == "__main__":
    uvloop.run(main())
```

#### 方案 B：`asyncio.run(..., loop_factory=uvloop.new_event_loop)`（標準函式庫優先）

若希望以標準函式庫 `asyncio` 為主軸明確指定工廠函式（支援 Python 3.12+）：

```python
import asyncio
import uvloop

async def main() -> None:
    print("Running with explicit loop_factory")

if __name__ == "__main__":
    asyncio.run(main(), loop_factory=uvloop.new_event_loop)
```

#### 方案 C：`asyncio.Runner(loop_factory=uvloop.new_event_loop)`（跨多次呼叫重用單一迴圈）

當需要依序執行多個頂層協程（例如 CLI 工具、測試框架或 Worker 初始化流程）時，建議使用 `asyncio.Runner` 作為 Context Manager：

```python
import asyncio
import uvloop

async def fetch_config() -> dict:
    return {"status": "ok"}

async def start_worker(cfg: dict) -> None:
    print(f"Worker started: {cfg['status']}")

with asyncio.Runner(loop_factory=uvloop.new_event_loop) as runner:
    config = runner.run(fetch_config())
    runner.run(start_worker(config))
```

---

## 4. 作業系統支援與限制：僅限 POSIX（不支援 Windows）

雖然底層 `libuv` 本身透過 **I/O 完成埠（Input/Output Completion Ports，簡稱 `IOCP`）**支援 Windows 非同步 I/O，但 `uvloop` 明確**不支援 Windows**。若嘗試在 Windows 上從原始碼編譯或安裝 `uvloop`，`setup.py` 會直接拋出錯誤並終止：

```text
RuntimeError: uvloop does not support Windows at the moment
```

原因在於 `uvloop` 的 Cython 事件迴圈、檔案描述符就緒回呼、Fork／訊號處理與 Pipe 語意深度綁定於 **POSIX** 原語（Linux 的 `epoll` 與 macOS/BSD 的 `kqueue`），這與 Windows `IOCP` 基於完成通知（Proactor）的模型在架構上有根本差異。

### 跨平台團隊實務策略

- **Linux / macOS 生產環境**：直接安裝 `uvloop`（`pip install uvloop` 或 `uv add uvloop`），並搭配 `loop_factory=uvloop.new_event_loop` 或 `uvloop.run()`。
- **混合開發環境（Windows 開發機 + Linux CI/生產環境）**：在 `pyproject.toml` 使用環境標記（Environment Marker），讓 Windows 開發機自動退回 Python 標準庫的 `ProactorEventLoop`，或透過 **WSL2** / Docker 容器執行 Linux 環境：

```toml
[project]
dependencies = [
    "uvloop>=0.24.0; sys_platform != 'win32'",
]
```

並在 Python 進入點加上平台判斷，確保同一份程式碼在雙平台皆能順暢運行：

```python
import asyncio
import sys

loop_factory = None
if sys.platform != "win32":
    import uvloop
    loop_factory = uvloop.new_event_loop

async def main() -> None:
    ...

if __name__ == "__main__":
    asyncio.run(main(), loop_factory=loop_factory)
```

---

## 總結

`uvloop v0.24.0` 至今仍是 Python 生態系中投資報酬率最高的效能升級之一：透過 Cython 編譯的 `AbstractEventLoop` 結合 `libuv v1.53.0`（`epoll`/`kqueue`），它大幅削減了事件迴圈的排程開銷，讓單核心 TCP Echo 吞吐量在 1 `KiB` 下突破 **105,000 `RPS`**。從今天起改用 `uvloop.run()` 或 `loop_factory=uvloop.new_event_loop`，就能讓服務擺脫全域策略依賴，平穩銜接 Python 3.16。

歡迎繼續閱讀配套的 Granian 系列文章，了解如何將 `uvloop` 整合進 Rust 驅動的 ASGI/WSGI 生產架構：
- [Granian：Rust 驅動的高效能 Python Web 伺服器](/zh-hant/blog/2026/12-granian-rust-server/)
- [Granian + uvloop 生產環境實戰配置](/zh-hant/blog/2026/12-granian-uvloop-setup/)

<p class="mfig-source-note"><strong>原始資料來源：</strong> <a href="https://github.com/MagicStack/uvloop" target="_blank" rel="noopener noreferrer">MagicStack/uvloop (GitHub Repository)</a> · <a href="https://github.com/MagicStack/uvloop/releases/tag/v0.24.0" target="_blank" rel="noopener noreferrer">uvloop v0.24.0 Release Notes</a> · <a href="https://pypi.org/project/uvloop/" target="_blank" rel="noopener noreferrer">uvloop on PyPI</a> · <a href="https://uvloop.readthedocs.io/" target="_blank" rel="noopener noreferrer">uvloop Official Documentation</a> · <a href="https://libuv.org/" target="_blank" rel="noopener noreferrer">libuv Official Site</a> · <a href="https://docs.python.org/3/library/asyncio-policy.html" target="_blank" rel="noopener noreferrer">Python asyncio Policies Documentation</a> · <a href="https://docs.python.org/3/library/asyncio-eventloop.html" target="_blank" rel="noopener noreferrer">Python asyncio Event Loop Documentation</a></p>
