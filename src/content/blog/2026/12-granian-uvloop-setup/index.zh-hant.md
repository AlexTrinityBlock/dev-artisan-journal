---
title: "Granian 開啟 uvloop 完整指南：安裝套件、迴圈優先序、雙迴圈架構與效能實測"
description: "深入解析如何在 Granian 中正確啟用 uvloop：為何 granian[all] 不包含 uvloop、CLI 與 Python API 設定、granian/_loops.py 的 --loop auto 優先序陷阱、Rust Tokio/Hyper 與 libuv 雙迴圈分工、Python 3.14 基準測試與容器調校。"
pubDate: 2026-12-17T22:55:00+08:00
category: "Engineering"
tags: ["Granian", "uvloop", "Python", "Rust", "ASGI", "RSGI", "效能調校", "容器部署"]
keywords: ["Granian uvloop", "granian[uvloop]", "granian --loop uvloop", "GRANIAN_LOOP", "granian _loops.py", "rloop", "zuvloop", "winloop", "Tokio Hyper PyO3", "ASGI", "RSGI", "Python 3.14 free-threaded", "Uvicorn vs Granian", "libuv"]
featured: false
author: "Alex.Hsiao"
readTime: "12 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "Granian 開啟 uvloop 文章封面，呈現 Rust Tokio/Hyper 與 Python libuv 雙迴圈執行路徑與事件迴圈選擇機制"
---

當你準備將 Python Web 服務從 Uvicorn 或 Gunicorn 遷移至由 Emmett Framework 團隊開發的 Rust HTTP 伺服器 **[Granian](/zh-hant/blog/2026/12-granian-rust-server/)** 時，最常遇到的第一個問題就是：既然網路層已經交給 Rust 處理，還需要搭配 **[`uvloop`](/zh-hant/blog/2026/12-python-uvloop/)** 嗎？又該如何確保正式環境真的啟用了它？事實上，即使 Granian 將 Socket I/O 與 HTTP 解析卸載至 Rust，把 Python 工作行程（Worker）的事件迴圈從標準函式庫 `asyncio` 切換為 `uvloop`，在 Granian 官方 Python 3.14 基準測試中依然能帶來 **1.72× 至 3.05× 的每秒請求數（`RPS`）提升**。然而許多團隊容易踩到兩個陷阱：安裝 `granian[all]` **並不會**安裝 `uvloop`，而且依賴預設的 `--loop auto` 在環境中存在其他迴圈套件時，可能會靜默切換成別的事件迴圈。

<p class="mfig-source-note"><strong>原始資料來源：</strong> <a href="https://github.com/emmett-framework/granian" target="_blank" rel="noopener noreferrer">emmett-framework/granian (GitHub Repository)</a> · <a href="https://github.com/emmett-framework/granian/blob/master/pyproject.toml" target="_blank" rel="noopener noreferrer">pyproject.toml (Optional Extras)</a> · <a href="https://github.com/emmett-framework/granian/blob/master/granian/_loops.py" target="_blank" rel="noopener noreferrer">granian/_loops.py (Loop Registry &amp; Auto Precedence)</a> · <a href="https://github.com/emmett-framework/granian/blob/master/granian/constants.py" target="_blank" rel="noopener noreferrer">granian/constants.py (Interfaces &amp; Loops Enums)</a> · <a href="https://github.com/emmett-framework/granian/blob/master/granian/cli.py" target="_blank" rel="noopener noreferrer">granian/cli.py (CLI &amp; Env Vars)</a> · <a href="https://github.com/emmett-framework/granian/blob/master/benchmarks/asyncio.md" target="_blank" rel="noopener noreferrer">benchmarks/asyncio.md (2026-12-16 Loop Benchmarks)</a> · <a href="https://github.com/emmett-framework/granian/blob/master/benchmarks/vs.md" target="_blank" rel="noopener noreferrer">benchmarks/vs.md (Server Comparison)</a> · <a href="https://pypi.org/project/uvloop/" target="_blank" rel="noopener noreferrer">uvloop on PyPI</a></p>

本文將完整拆解安裝 Extras 選項、**命令列介面（Command-Line Interface，簡稱 `CLI`）**參數、環境變數、Python **應用程式介面（Application Programming Interface，簡稱 `API`）**設定、`--loop auto` 優先序規則、雙迴圈底層架構、`2026-12-16` 官方效能數據以及容器化部署最佳實務。

<figure class="mfig-frame"><img src="/images/granian-uvloop-setup/granian-uvloop-official-pair.avif" alt="Granian Rust HTTP 伺服器識別與 MagicStack uvloop 官方標誌並列圖" width="1120" height="380" loading="eager" /><figcaption>FIG 01 // 將 Granian 的 Rust HTTP 引擎與 MagicStack 的 uvloop（Cython/libuv 事件迴圈）結合，全面加速 Python 非同步 Worker。來源：emmett-framework/granian 與 MagicStack uvloop。</figcaption></figure>

---

## 1. 安裝陷阱：為何 `granian[all]` 不包含 `uvloop`

第一個常見誤區發生在安裝階段。檢視 [`pyproject.toml`](https://github.com/emmett-framework/granian/blob/master/pyproject.toml) 可以發現，Granian 將維運輔助工具與可替換的**事件迴圈（Event Loop，負責排程非阻塞 I/O 與回呼函式的反應器迴圈）**拆開定義：

```toml
# 摘自 emmett-framework/granian/pyproject.toml（optional-dependencies 結構摘要）
# all      -> dotenv, pname, reload   （不包含 uvloop、rloop、winloop 或 zuvloop）
# uvloop   -> uvloop（僅限非 Windows 平台）
```

因此，若要讓 Granian 具備 `uvloop` 支援，必須明確指定 `uvloop` extra：

```bash
# 使用 pip 安裝
pip install "granian[uvloop]"

# 使用 uv 安裝
uv add "granian[uvloop]"

# 若同時需要 all 與 uvloop，必須並列指定
pip install "granian[all,uvloop]"
```

如果你只執行 `pip install "granian[all]"`，系統只會安裝 `.env` 載入（`dotenv`）、行程名稱標記（`pname`）與檔案熱重載（`reload`），除非環境中另外裝了 `uvloop`（或 `rloop`/`zuvloop`），否則 Granian 仍會退回標準函式庫的 `asyncio`。在 **可攜式作業系統介面（Portable Operating System Interface，簡稱 `POSIX`）** 系統（如 Linux 與 macOS）上，`granian[uvloop]` 會從 PyPI 拉取支援標準 **CPython**（以 C 語言實作的 Python 官方參考直譯器）的預編譯 Wheel 套件。

---

## 2. 透過 CLI、環境變數與 Python API 啟用 `uvloop`

Granian 在命令列、環境變數與 Python 程式碼中都提供了一致的事件迴圈指定方式。

### 2.1 CLI 參數與 `GRANIAN_LOOP` 環境變數

在 [`granian/cli.py`](https://github.com/emmett-framework/granian/blob/master/granian/cli.py) 中，`--loop` 接受六種選項（`auto | asyncio | rloop | uvloop | winloop | zuvloop`），預設值為 `auto`：

```bash
# 明確指定 ASGI + uvloop 啟動
granian --interface asgi --loop uvloop main:app

# 明確指定 RSGI + uvloop 啟動
granian --interface rsgi --loop uvloop main:app

# 使用環境變數設定（適合 Docker / Kubernetes 部署清單）
export GRANIAN_INTERFACE=asgi
export GRANIAN_LOOP=uvloop
granian main:app
```

其中 **`ASGI`（Asynchronous Server Gateway Interface，非同步伺服器閘道介面）** 是 FastAPI、Starlette、Litestar 等框架採用的標準非同步協定；**`RSGI`（Rust Server Gateway Interface，Rust 伺服器閘道介面）** 則是 Granian 專為 Rust 與 Python 之間降低序列化與呼叫開銷所設計的原生協定。（相對地，**`WSGI`（Web Server Gateway Interface，Web 伺服器閘道介面）** 為 Flask 與 Django 同步視圖使用的同步協定，會執行於執行緒池而非非同步事件迴圈。）

### 2.2 Python API 與自訂事件迴圈註冊

若透過 Python 腳本直接啟動 Granian，可從 [`granian/constants.py`](https://github.com/emmett-framework/granian/blob/master/granian/constants.py) 匯入 `Interfaces` 與 `Loops` 列舉型別：

```python
from granian import Granian
from granian.constants import Interfaces, Loops

if __name__ == "__main__":
    server = Granian(
        "main:app",
        address="0.0.0.0",
        port=8000,
        interface=Interfaces.ASGI,
        loop=Loops.uvloop,
    )
    server.serve()
```

若有進階需求（例如想在建立迴圈時掛載自訂例外處理器，或覆寫共用啟動器中的 `auto` 行為），可利用 [`granian/_loops.py`](https://github.com/emmett-framework/granian/blob/master/granian/_loops.py) 提供的裝飾器進行註冊：

```python
import uvloop
from granian._loops import loops

@loops.register("auto")
def custom_uvloop_builder():
    return uvloop.new_event_loop()
```

---

## 3. `--loop auto` 優先序與明確指定 `--loop uvloop` 的差異

為什麼正式環境不該只依賴預設的 `--loop auto`？檢視 [`granian/_loops.py`](https://github.com/emmett-framework/granian/blob/master/granian/_loops.py) 的實作可以發現，`auto` 模式會依照固定順序嘗試匯入套件，並採用**第一個成功載入的實作**：

1. `rloop`（以 Rust 實作的事件迴圈）
2. `zuvloop`（結合 Zig 與 libuv 的事件迴圈）
3. `uvloop`（以 **`Cython`**——可將 Python 編譯為 C 擴充模組的靜態編譯器——封裝 **`libuv`** 跨平台非同步 I/O C 函式庫）
4. `winloop`（將 `uvloop` / `libuv` 移植至 Windows 的版本）
5. `asyncio`（Python 標準函式庫保底選項）

<figure class="mfig-frame"><img src="/images/granian-uvloop-setup/granian-loop-auto-precedence.svg" alt="Granian --loop auto 探測順序（rloop、zuvloop、uvloop、winloop、asyncio）與明確指定 --loop uvloop 快速失敗機制對照圖" width="960" height="540" loading="lazy" /><figcaption>FIG 02 // granian/_loops.py 的迴圈解析邏輯：--loop auto 會先探測 rloop 與 zuvloop 才輪到 uvloop，且找不到時會靜默退回 asyncio；明確指定 --loop uvloop 則會在缺少套件時立刻拋出 RuntimeError。</figcaption></figure>

在正式環境明確設定 `--loop uvloop`（或 `GRANIAN_LOOP=uvloop`）能帶來兩項關鍵保障：

- **杜絕靜默降級回 `asyncio`：** 若某次容器建置不小心漏掉 `uvloop`（例如有人把 `granian[uvloop]` 誤改為 `granian[all]`），`--loop auto` 會悄悄退回標準庫 `asyncio`，使服務承受 40%–65% 的吞吐量退化卻毫無報錯。指定 `--loop uvloop` 會在啟動瞬間拋出 `RuntimeError`，讓健康檢查在流量進入前就攔截錯誤。
- **避免被傳遞相依套件搶佔優先序：** 由於 `rloop` 與 `zuvloop` 在 `auto` 清單中排在 `uvloop` **之前**，只要環境中因測試或間接相依而裝入了 `rloop` 或 `zuvloop`，`--loop auto` 就會靜默切換你的事件迴圈實作。

---

## 4. 雙迴圈架構：為何 Rust Tokio/Hyper 仍需要 `uvloop`

導入 Granian 時常有一個疑問：*既然底層已經是 Rust 的 **Tokio**（Rust 非同步執行期）與 **Hyper**（Rust HTTP/1.1 與 HTTP/2 引擎），為什麼 Python 端的事件迴圈依然重要？*

關鍵在於透過 **PyO3**（Rust 與 Python 之間基於**外部函式介面 Foreign Function Interface，簡稱 `FFI`** 的橋接層）所區隔的**雙迴圈邊界**：

<figure class="mfig-frame"><img src="/images/granian-uvloop-setup/granian-uvloop-dual-loop.svg" alt="雙迴圈架構圖：Rust Tokio 與 Hyper 負責 TCP、TLS、HTTP 解析與背壓控制，透過 PyO3 FFI 交給運行 uvloop 與 libuv 的 Python Worker 執行協程與非同步驅動程式" width="960" height="540" loading="lazy" /><figcaption>FIG 03 // 雙迴圈職責分工：Rust Tokio 與 Hyper 掌管網路 Socket、TLS、HTTP 訊框解析與背壓；uvloop（Cython + libuv）則驅動 Python 協程、工作排程與非同步資料庫／HTTP 用戶端。</figcaption></figure>

1. **第一層 — Rust 網路引擎（`Tokio` + `Hyper`）：** 負責監聽 Socket、作業系統核心的 **Backlog**（等待接受的 **傳輸控制協定 Transmission Control Protocol，簡稱 `TCP`** 連線佇列）、**傳輸層安全性協定（Transport Layer Security，簡稱 `TLS`）**交握、HTTP/1.1 與 HTTP/2 封包解析以及背壓（Backpressure）控制。這層完全不經過 Python 的 `uvloop`。
2. **第二層 — Python Worker 事件迴圈（`uvloop` + `libuv`）：** 當 Tokio/Hyper 透過 PyO3 FFI 將請求交給 Python Worker 之後，**你的應用程式邏輯就運行在 Python 事件迴圈上**。每一個 `async def` **協程（Coroutine，可暫停與恢復的非同步函式）**、`asyncio.create_task()` 任務建立、`asyncio.sleep()` 計時器，以及所有第三方非同步驅動程式（例如 `asyncpg`、`httpx`、`redis.asyncio`），全數仰賴 `uvloop` 底層的 `libuv` 進行事件分派與回呼排程。

由於現代微服務的大部分時間都花在編排協程、等待資料庫與快取回應以及排程非同步任務，將純 Python 的 `asyncio` 排程器換成 `uvloop`（Cython + `libuv` C 迴圈），就能大幅消除 Python Worker 內部的排程瓶頸。

---

## 5. 官方基準測試數據（`2026-12-16`，Python 3.14，Granian 3.0.0）

根據 Granian 官方 [`benchmarks/asyncio.md`](https://github.com/emmett-framework/granian/blob/master/benchmarks/asyncio.md)（更新於 `2026-12-16`，測試環境為 Python `3.14`、Granian `3.0.0`、並發數 `c128`），將事件迴圈從 `asyncio` 切換為 `uvloop`，無論在傳統 **全域直譯器鎖（Global Interpreter Lock，簡稱 `GIL`——同一時間僅允許單一執行緒執行 Python 位元組碼的互斥鎖）** 或 **無 GIL 自由執行緒 Python（Free-threaded Python，如 `3.14t`）** 下均有顯著加速：

<figure class="mfig-frame"><img src="/images/granian-uvloop-setup/granian-uvloop-benchmarks.svg" alt="Granian 3.0.0 於 Python 3.14 基準測試長條圖，比較 asyncio、uvloop、rloop 與 zuvloop 在 ASGI 10KB GET、ASGI Echo、RSGI 10KB GET 與 Free-threaded 3.14t 下的 RPS 吞吐量" width="960" height="580" loading="lazy" /><figcaption>FIG 04 // Granian 3.0.0 官方基準測試（2026-12-16，Python 3.14，c128）：uvloop 在 ASGI、Echo 與 RSGI 負載下達到標準 asyncio 的 1.72x 至 3.05x 吞吐量，且 Granian + uvloop 約為 Uvicorn + uvloop 的 3.14 倍。來源：emmett-framework/granian benchmarks/asyncio.md 與 benchmarks/vs.md。</figcaption></figure>

| 基準測試情境（`c128`，Python 3.14） | `asyncio` (RPS) | `uvloop` (RPS) | `rloop` (RPS) | `zuvloop` (RPS) | `uvloop` 相較 `asyncio` |
|---|---|---|---|---|---|
| **GIL ASGI 10KB GET** | 91,993 | **158,005** | 143,168 | 156,645 | **約 1.72×** |
| **GIL ASGI 10KB Echo** | 31,548 | **78,476** | — | — | **約 2.49×** |
| **GIL RSGI 10KB GET** | 77,981 | **237,895** | — | — | **約 3.05×** |
| **Free-threaded `3.14t` ASGI 10KB GET** | 130,776 | **222,009** | 231,433 | — | **約 1.70×** |

在跨伺服器比較（[`benchmarks/vs.md`](https://github.com/emmett-framework/granian/blob/master/benchmarks/vs.md)）中，**Granian ASGI + `uvloop` 可達 151,666 RPS**，而 **Uvicorn（`httptools` + `uvloop`）為 48,345 RPS**（約 **3.14× 差距**）；同時因為 Rust 的 Tokio/Hyper 將連線管理與 HTTP 解析移出 Python GIL 之外，**第 99 百分位尾端延遲（`p99`）**也大幅降低。

值得注意的是，在 **Free-threaded Python `3.14t`** 測試中，`uvloop`（222,009 RPS）與 `rloop`（231,433 RPS）都能順利發揮無 GIL 效能，其中 `rloop` 在該單純 GET 測試中略微領先。但就生態系相容性與長期穩定度而言，`uvloop` 仍是大多數生產系統的首選。

---

## 6. 作業系統相容性與容器維運建議

在跨環境部署 `granian --loop uvloop` 前，建議先確認以下幾項限制與維運原則：

- **不支援 Windows：** `uvloop` 僅支援 POSIX（Linux 與 macOS）。Windows 環境應改用 `--loop winloop`（需安裝 `winloop`）或 `--loop asyncio`（使用 Windows `ProactorEventLoop`；由於 Granian 由 Rust 負責 Socket 監聽，可避開傳統 Python `ProactorEventLoop` 的連線接受異常，詳見[《The Zombie Server：WinError 64 深度解析》](/zh-hant/blog/2026/12-asyncio-winerror-64-accept-failed/)）。跨平台專案請在 `pyproject.toml` 中加上環境標記。
- **僅支援 CPython：** `uvloop` 透過 Cython 直接呼叫 CPython C API，無法用於 PyPy。
- **Docker / Kubernetes 採用單一容器單一 Worker：** 在容器編排平台中，建議設定 `--workers 1` 並透過增加 Pod 複本數進行水平擴展。這能精準對應 cgroup CPU 限額、簡化記憶體監控，並避免多行程競爭。
- **Linux 多 Worker 重啟調校：** 若在實體機或 VM 上啟用多 Worker（`--workers N`，`N > 1`）並搭配自動重啟，建議使用 **Linux Kernel `>= 5.14`** 並透過 **`sysctl`**（Linux 執行期核心參數設定工具）開啟 **`net.ipv4.tcp_migrate_req=1`**（TCP 連線佇列遷移參數），讓核心能將舊 Worker 尚未處理完的 TCP 連線佇列無縫遷移至存活的 Worker，避免重啟瞬間掉包。

### 生產環境 Dockerfile 範例

```dockerfile
FROM python:3.14-slim

WORKDIR /app
COPY pyproject.toml uv.lock ./
RUN pip install --no-cache-dir "granian[uvloop]"

COPY . .

ENV GRANIAN_INTERFACE=asgi \
    GRANIAN_LOOP=uvloop \
    GRANIAN_HOST=0.0.0.0 \
    GRANIAN_PORT=8000 \
    GRANIAN_WORKERS=1

EXPOSE 8000
CMD ["granian", "main:app"]
```

想進一步了解此技術堆疊的上下層原理，可延伸閱讀姊妹篇：**[Granian Rust HTTP 伺服器架構解析](/zh-hant/blog/2026/12-granian-rust-server/)** 與 **[Python `uvloop` 底層原理深度剖析](/zh-hant/blog/2026/12-python-uvloop/)**。

<p class="mfig-source-note"><strong>原始資料來源：</strong> <a href="https://github.com/emmett-framework/granian" target="_blank" rel="noopener noreferrer">emmett-framework/granian (GitHub Repository)</a> · <a href="https://github.com/emmett-framework/granian/blob/master/pyproject.toml" target="_blank" rel="noopener noreferrer">pyproject.toml</a> · <a href="https://github.com/emmett-framework/granian/blob/master/granian/_loops.py" target="_blank" rel="noopener noreferrer">granian/_loops.py</a> · <a href="https://github.com/emmett-framework/granian/blob/master/granian/constants.py" target="_blank" rel="noopener noreferrer">granian/constants.py</a> · <a href="https://github.com/emmett-framework/granian/blob/master/granian/cli.py" target="_blank" rel="noopener noreferrer">granian/cli.py</a> · <a href="https://github.com/emmett-framework/granian/blob/master/benchmarks/asyncio.md" target="_blank" rel="noopener noreferrer">benchmarks/asyncio.md</a> · <a href="https://github.com/emmett-framework/granian/blob/master/benchmarks/vs.md" target="_blank" rel="noopener noreferrer">benchmarks/vs.md</a> · <a href="https://pypi.org/project/uvloop/" target="_blank" rel="noopener noreferrer">uvloop on PyPI</a></p>
