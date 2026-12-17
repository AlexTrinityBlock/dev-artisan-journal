---
title: "Granian 深度解析：以 Rust 打造的 Python HTTP 伺服器（RSGI、ASGI、WSGI 與基準測試）"
description: "全面剖析 Granian 的 Rust 核心架構與實戰設定：Tokio、Hyper、rustls 與 PyO3 如何驅動 RSGI 2.0、ASGI/3 與 WSGI 工作負載，並附上 2026 官方基準測試、Free-threaded Python 3.14 擴展性與 CLI／Python API 範例。"
pubDate: 2026-12-17T22:55:00+01:00
category: "Backend"
tags: ["Granian", "Python", "Rust", "RSGI", "ASGI", "WSGI", "PyO3", "Tokio", "Hyper", "效能調校"]
keywords: ["Granian", "Rust HTTP Server", "Python Web Server", "RSGI", "ASGI", "WSGI", "PyO3", "Tokio", "Hyper", "rustls", "uvloop", "Free-threaded Python", "Python 3.14", "Uvicorn", "Gunicorn", "Hypercorn", "Benchmarks"]
featured: false
author: "Alex.Hsiao"
readTime: "15 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "Granian Rust Python HTTP 伺服器深度解析封面，呈現 Tokio、Hyper、PyO3 與 RSGI/ASGI/WSGI 高吞吐架構"
---

十多年來，在生產環境部署 Python Web 應用程式，通常意味著必須在 Python 管理的 Socket 事件迴圈前端再疊加一層反向代理——例如 Gunicorn、uWSGI 或 Uvicorn——而在這些架構中，HTTP 解析、傳輸層安全性（Transport Layer Security，簡稱 `TLS`）交握與連線排程，依然會在 Python 行程內部與應用程式邏輯搶奪運算資源。**Granian**（`emmett-framework/granian`，採用 BSD-3-Clause 授權，由 Emmett Framework 生態系作者 Giovanni Barillari 建立）徹底翻轉了這個架構：它是一套**原生以 Rust 撰寫的 Python HTTP 伺服器**，底層基於 **Tokio**（非同步 Rust 執行時）、**Hyper**（高效能 Rust HTTP 引擎）與 **rustls**（記憶體安全的 TLS 函式庫），並透過 **PyO3**（Rust 與 Python 之間的橋接框架）直接連接至 Python。

<p class="mfig-source-note"><strong>原始資料來源：</strong> <a href="https://github.com/emmett-framework/granian" target="_blank" rel="noopener noreferrer">emmett-framework/granian (GitHub Repository)</a> · <a href="https://github.com/emmett-framework/granian/releases/tag/v2.8.10" target="_blank" rel="noopener noreferrer">Granian v2.8.10 Release Notes</a> · <a href="https://pypi.org/project/granian/" target="_blank" rel="noopener noreferrer">Granian on PyPI</a> · <a href="https://github.com/emmett-framework/granian/blob/master/docs/spec/RSGI.md" target="_blank" rel="noopener noreferrer">RSGI Specification (v2.0)</a> · <a href="https://github.com/emmett-framework/granian/blob/master/benchmarks/vs.md" target="_blank" rel="noopener noreferrer">Official Server Benchmarks (vs.md)</a> · <a href="https://github.com/emmett-framework/granian/blob/master/benchmarks/README.md" target="_blank" rel="noopener noreferrer">Benchmark Methodology (README.md)</a> · <a href="https://github.com/emmett-framework/granian/blob/master/benchmarks/concurrency.md" target="_blank" rel="noopener noreferrer">GIL &amp; Free-threaded Scaling (concurrency.md)</a> · <a href="https://emmett.sh" target="_blank" rel="noopener noreferrer">Emmett Framework</a></p>

透過將 Socket I/O、HTTP/1.1 與 HTTP/2（支援多工二進位傳輸的 HTTP 協定）訊框處理、靜態檔案傳輸與 TLS 終止全部下沉至已編譯的 Rust 執行緒——並以單一套件同時支援 Python 三大閘道介面：**RSGI**（Rust Server Gateway Interface）、**ASGI**（Asynchronous Server Gateway Interface）與 **WSGI**（Web Server Gateway Interface）——Granian 消除了層層疊疊的 Python 端額外開銷，同時能作為 FastAPI、Starlette、Litestar、Django 與 Flask 現有部署的無痛替代方案。

<figure class="mfig-frame"><img src="/images/granian-rust-server/granian-official-banner.avif" alt="Granian 官方專案橫幅，展示以 Rust 驅動的 Python HTTP 伺服器品牌視覺" width="1067" height="600" loading="eager" /><figcaption>FIG 01 // Granian：單一以 Rust 驅動的 HTTP 伺服器，同時支援 RSGI、ASGI/3 與 WSGI 應用程式。來源：emmett-framework/granian。</figcaption></figure>

---

## 1. 為什麼需要 Granian：將網路平面移出 Python

傳統 Python Web 伺服器存在一個結構性瓶頸：即便底層包裝了 `httptools` 或 `libuv` 等 C 語言函式庫，HTTP 狀態機、請求／回應字典物件的配置（Allocation），以及**背壓（Backpressure，在工作行程飽和時限制或減緩新請求湧入的流量控制機制）**記帳邏輯，仍然必須在 Python 中執行，或是針對每個標頭與資料區塊反覆跨越 C-API 邊界。

Granian 圍繞四個核心目標設計：

1. **統一的 Rust 網路平面**：在無需額外 Python 監控程序（Supervisor）的情況下，由 Rust 原生處理 HTTP/1.1、HTTP/2（Granian 的設計藍圖提及「and eventually 3」即基於 QUIC 的 **HTTP/3**，但目前 `--http` 參數支援 `auto`、`1` 與 `2`，尚未支援 HTTP/3）、**WebSockets**（建立於單一 TCP 連線上的全雙工長連線通訊協定）與 TLS。
2. **單一伺服器橫跨三大 Python 閘道介面協定**：
   - **WSGI（Web Server Gateway Interface）**：同步的 PEP 3333 標準，廣泛用於 Flask、Django（同步模式）與 Pyramid。
   - **ASGI（Asynchronous Server Gateway Interface）**：非同步標準（ASGI/3），用於 FastAPI、Starlette、Litestar 與 Django（非同步模式）。
   - **RSGI（Rust Server Gateway Interface）**：Granian 專為縮減物件配置與**外部函式介面（Foreign Function Interface，簡稱 `FFI`，跨語言呼叫邊界）**往返開銷而設計的自有協定（目前為 **RSGI v2.0**）。
3. **可預測的尾端延遲（`p99`，第 99 百分位延遲）**：透過原生背壓流量控制機制，在請求湧入 Python 事件迴圈或執行緒池之前即限制並行上限。
4. **對 Free-threaded Python 的一線支援**：完整支援標準**全域直譯器鎖（Global Interpreter Lock，簡稱 `GIL`，同一時間僅允許單一執行緒執行 Python 位元組碼的互斥鎖）**建置，以及 **Free-threaded Python**（PEP 703 無 GIL 建置，例如 Python 3.14t，可實現真正的多執行緒並行）的多行程與多執行緒擴展。

> **延伸閱讀：** 若你想微調 Granian ASGI 或 RSGI 工作行程底層的 Python 事件迴圈，請參閱我們的 [uvloop 內部原理與 libuv 整合深度解析](/zh-hant/blog/2026/12-python-uvloop/) 以及 [Granian + uvloop 生產環境設定指南](/zh-hant/blog/2026/12-granian-uvloop-setup/)。

---

## 2. 深入 Granian 的 Rust 架構

Granian 的內部管線透過四個核心 Rust Crate 與一層精簡的 **PyO3** 橋接層，將網路 I/O 與 Python 執行清楚分離。

<figure class="mfig-frame"><img src="/images/granian-rust-server/granian-rust-architecture.svg" alt="Granian 架構圖，顯示 Rust 端的 Tokio、Hyper、rustls 與靜態檔案卸載透過 PyO3 FFI 橋接至 RSGI 2.0、ASGI/3 與 WSGI Python 工作行程" width="960" height="440" loading="lazy" /><figcaption>FIG 02 // Granian 的 Rust-to-Python 執行管線：Tokio I/O、Hyper HTTP 訊框處理、rustls 終止、靜態檔案卸載，以及透過 PyO3 FFI 橋接至 RSGI 2.0、ASGI/3 與 WSGI。</figcaption></figure>

### 核心 Rust 元件

- **[Tokio](https://github.com/tokio-rs/tokio)（非同步 Rust 執行時）**：負責非阻塞 TCP／Unix Socket 連線接收、計時器與多執行緒任務排程（`--runtime-threads`）。依據工作負載特性，Granian 可為每個工作行程配置單執行緒 Tokio（`--runtime-mode st`）或多執行緒 Tokio（`--runtime-mode mt`）。
- **[Hyper](https://github.com/hyperium/hyper)（HTTP/1.1 與 HTTP/2 引擎）**：在零配置（Zero-allocation）的 Rust 緩衝區中解析 HTTP/1.1 與 HTTP/2 訊框，在 Python 看到任何一個位元組前就完成標頭驗證、Keep-Alive 與 HTTP/2 串流多工處理。
- **rustls（記憶體安全的 TLS 與 mTLS）**：直接在 Rust 中處理 **TLS** 與**雙向 TLS（mutual TLS，簡稱 `mTLS`，用戶端與伺服器互相驗證憑證）**，無需依賴系統上的 OpenSSL 執行時。私鑰必須採用 **`PKCS#8`**（Public-Key Cryptography Standards #8，標準私鑰語法格式）格式。
- **靜態檔案卸載（Static File Offload）**：透過 `--static-path-route` 與 `--static-path-mount` 設定後，Granian 會直接由 Tokio／Hyper 提供靜態資源，完全繞過 Python 與 **GIL**；而在 RSGI 模式下更支援 **`pathsend`**，讓 Python 處理函式僅回傳檔案路徑，再由 Rust 直接串流輸出檔案內容。
- **[PyO3](https://pyo3.rs/)（Rust 與 Python 之間的 FFI 橋接層）**：將 Hyper 請求轉換為 Python Scope 物件，並呼叫對應的 RSGI 回呼、ASGI 協程或 WSGI 可呼叫物件。在編譯與執行階段還可啟用 **`jemalloc`** 或 **`mimalloc`** 等高效能記憶體配置器，降低高並行下的堆積碎片化。

### 為什麼 RSGI 2.0 在高頻路徑上優於 ASGI？

在 **ASGI** 規範下，每個 HTTP 請求都必須配置一個巢狀 Python `dict`（`scope`）、成對的位元組編碼標頭元組 `(b"name", b"value")`，啟動一個非同步任務，並在每個請求週期內多次跨越 FFI 邊界交換 `receive()`／`send()` 事件字典。

**RSGI v2.0**（`docs/spec/RSGI.md`）以 PyO3 暴露的強型別、由 Rust 支援的 **Scope** 與 **Protocol（`proto`）** 物件取代了這些高開銷的字典配置：
- 標頭採用延遲讀取或輕量級鍵值檢視，避免預先配置整個 `list[tuple[bytes, bytes]]`。
- 回應透過直接方法呼叫送出（如 `proto.response_str(...)`、`proto.response_bytes(...)`、`proto.response_file(...)` 或串流 `proto.response_stream(...)`），無需組裝 `{"type": "http.response.start", ...}` 字典。

---

## 3. 2026 官方基準測試：Granian vs. Uvicorn、Gunicorn、uWSGI 與 Hypercorn

Granian 官方基準測試套件（`benchmarks/vs.md`、`benchmarks/README.md`、`benchmarks/concurrency.md`，於 **2026 年 12 月 16 日** 更新）在 **AMD Ryzen 7 5700X**、**Gentoo Linux 6.18.65** 與 **Python 3.14** 環境下，以 `oha` 壓測工具每輪執行 10 秒、單一工作行程（Granian 使用 `--runtime-threads 2`，非同步伺服器皆啟用 `uvloop`）評估 **Granian 3.0.0** 的表現。

> **版本說明：** 撰文當下 GitHub／PyPI 最新標記發行版為 **`v2.8.10`**（2026-12-03），而 `master` 分支基準測試套件已記錄 **`Granian 3.0.0`** 在 Python 3.14 上的實測數據。

### ASGI HTTP/1.1、HTTP/2 與靜態檔案回應

<figure class="mfig-frame"><img src="/images/granian-rust-server/granian-vs-servers-bench.svg" alt="長條圖比較 Granian ASGI 與 Uvicorn httptools、Uvicorn zttp、Gunicorn ASGI、Uvicorn h11 及 Hypercorn 在 HTTP/1.1 與 HTTP/2 10KB GET 基準測試的表現" width="960" height="520" loading="lazy" /><figcaption>FIG 03 // 官方 ASGI 10KB GET 基準測試（c128、1 worker、Python 3.14、oha 10s）。Granian 在 HTTP/1.1 達到 151,666 RPS，在 HTTP/2 達到 144,717 RPS。來源：emmett-framework/granian/benchmarks/vs.md。</figcaption></figure>

| 基準測試情境（1 Worker，`oha` 10s） | 伺服器／堆疊 | 吞吐量（`RPS`，每秒請求數） | 延遲備註 |
|---|---|---|---|
| **ASGI HTTP/1.1**（10KB GET，`c128`） | **Granian ASGI** | **151,666** | 平均 `0.843 ms`，`p99` 僅 `1.216 ms` |
| ASGI HTTP/1.1（10KB GET，`c128`） | Uvicorn（`httptools`） | 48,345 | 約比 Granian 慢 3.1 倍 |
| ASGI HTTP/1.1（10KB GET，`c128`） | Uvicorn（`zttp`） | 39,914 | — |
| ASGI HTTP/1.1（10KB GET，`c128`） | Gunicorn ASGI | 34,253 | — |
| ASGI HTTP/1.1（10KB GET，`c128`） | Uvicorn（`h11`） | 11,558 | 純 Python HTTP 解析器 |
| ASGI HTTP/1.1（10KB GET，`c128`） | Hypercorn | 7,798 | — |
| **ASGI Echo**（10KB POST，`c128`） | **Granian ASGI** vs Uvicorn（`httptools`） | **75,799** vs 35,330 | 請求本文往返速度快逾 2.1 倍 |
| **ASGI HTTP/2**（10KB GET，`c128`） | **Granian ASGI** | **144,717** | 相較 HTTP/1.1 幾乎無衰減 |
| ASGI HTTP/2（10KB GET，`c128`） | Uvicorn（`zttp`） | 28,951 | 約比 Granian 慢 5.0 倍 |
| ASGI HTTP/2（10KB GET，`c128`） | Gunicorn ASGI | 6,816 | — |
| ASGI HTTP/2（10KB GET，`c128`） | Hypercorn | 6,002 | — |
| **ASGI 檔案回應**（約 50KB JPEG，`c128`） | **Granian（`pathsend`）** vs Uvicorn（`httptools`） | **93,981** vs 24,744 | 透過 Rust 檔案串流快約 3.8 倍 |

### WSGI 吞吐量與 WebSockets 廣播

<figure class="mfig-frame"><img src="/images/granian-rust-server/granian-wsgi-ws-bench.svg" alt="長條圖比較 Granian WSGI 與 uWSGI、Gunicorn gevent、Gunicorn gthread，以及 64 位用戶端 WebSockets 1KB 廣播測試表現" width="960" height="400" loading="lazy" /><figcaption>FIG 04 // 官方 WSGI 10KB GET（c64、--blocking-threads 1）與 WebSockets 1KB 廣播（64 個用戶端）基準測試。來源：emmett-framework/granian/benchmarks/vs.md。</figcaption></figure>

- **WSGI HTTP/1.1（`c64`，`--blocking-threads 1`）**：Granian WSGI 達到 **`237,032 RPS`**，大幅領先 uWSGI（`12,256 RPS`）、Gunicorn `gevent`（`11,210 RPS`）與 Gunicorn `gthread`（`8,639 RPS`）——在單一工作行程合成微基準測試中快了將近 **20 倍**，因為 Keep-Alive、協定解析與 Socket 多工全由 Rust 的 Hyper 原生處理。
- **WebSockets 廣播（1KB 負載，64 個用戶端）**：Granian RSGI 達到 **`250,916` 接收訊息／秒**，Granian ASGI 達到 **`245,238` 接收訊息／秒**，高於 Uvicorn `h11`（`138,190`）、Gunicorn ASGI（`130,449`）與 Hypercorn（`91,795`）。
- **內部介面比較（1KB GET）**：在 Granian 自身內部測試中，**WSGI** 達到 **`292,547 RPS`**、**RSGI** 達到 **`274,223 RPS`**、**ASGI** 達到 **`167,401 RPS`**——清楚量化了 ASGI 每請求配置字典與協程所帶來的額外稅負。

### GIL 與 Free-threaded Python 3.14 擴展性比較

Granian 的 `concurrency.md` 基準測試比較了標準 **GIL** Python 3.14 與 **Free-threaded Python 3.14** 在多工作行程（`1 -> 2 -> 4` workers，1KB GET）下的擴展表現：

| 執行時與介面 | 1 Worker（`RPS`） | 2 Workers（`RPS`） | 4 Workers（`RPS`） | 擴展性觀察 |
|---|---:|---:|---:|---|
| **GIL Python 3.14 — RSGI** | 272,328 | 378,036 | 354,622 | 在 1KB 微負載下於 2 個工作行程達峰值 |
| **GIL Python 3.14 — ASGI** | 161,534 | 258,200 | 348,255 | 擴展至 4 個工作行程呈現接近線性成長 |
| **Free-threaded Python 3.14 — RSGI** | 281,618 | 349,034 | 356,224 | 單工作行程基線更高，4 個工作行程平穩收斂 |
| **Free-threaded Python 3.14 — ASGI** | 243,712 | 270,113 | 340,585 | **單工作行程 ASGI 比 GIL 版高出 +50.9%** |

值得注意的是，在單一工作行程的 ASGI 測試中，Free-threaded Python 3.14 起跑點就快了 **50.9%**（`243,712` 對比 `161,534 RPS`），因為 Tokio 執行時執行緒與 Python 程式執行之間的 GIL 爭用大幅減少；而多工作行程的 RSGI 最終皆在 ~355k RPS 附近因核心 Socket 飽和而收斂。

---

## 4. 安裝、CLI（命令列介面）參數與生產環境設定

透過 `pip` 或 `uv` 從 PyPI 安裝 Granian：

```bash
# 基本安裝
pip install granian

# 建議於 Linux/macOS 為 ASGI/RSGI 加上 uvloop 與行程命名支援
pip install "granian[uvloop,pname]"

# 或使用 uv
uv add "granian[uvloop,pname]"
```

可選附加套件包含 `uvloop`、`rloop`（以 Rust 實作的 Python 事件迴圈）、`pname`（透過 `setproctitle` 讓 `ps` 顯示清晰的工作行程名稱）與 `reload`（開發時期基於 watchfiles 的自動重載）。

### 核心 CLI（命令列介面）參數

```bash
granian \
  --interface asgi \
  --http auto \
  --host 0.0.0.0 \
  --port 8000 \
  --workers 4 \
  --runtime-threads 2 \
  --runtime-mode st \
  --backpressure 256 \
  --static-path-route /static \
  --static-path-mount ./public \
  --metrics \
  --metrics-port 9090 \
  app:app
```

| 參數 | 選項／範例 | 用途說明 |
|---|---|---|
| `--interface` | `rsgi`、`asgi`、`asginl`、`wsgi` | 選擇閘道介面協定（`asginl` 可停用 ASGI lifespan 協定） |
| `--http` | `auto`、`1`、`2` | 指定 HTTP 協定版本（`auto` 透過 TLS ALPN 或 h2c 協商 HTTP/2；HTTP/3 僅在藍圖階段） |
| `--workers` | 整數（例如 `4`） | 作業系統工作行程（Worker）數量 |
| `--runtime-threads` | 整數（例如 `1` 或 `2`） | 每個工作行程的 Tokio 執行時執行緒數 |
| `--runtime-mode` | `st`（單執行緒）、`mt`（多執行緒） | 每個工作行程的 Tokio 排程模式 |
| `--backpressure` | 整數（例如 `256`） | 每個工作行程在觸發 TCP 背壓前可容許的最大同時進行中請求數 |
| `--static-path-route` / `--static-path-mount` | `/static` + `./public` | 將靜態檔案服務完全卸載給 Rust，不進入 Python |
| `--metrics` / `--metrics-port` | 布林旗標 + 連接埠（`9090`） | 開放 **Prometheus**（開源時間序列監控系統）監控指標端點（`/metrics`），匯出連線、請求與工作行程狀態 |
| `--ssl-certificate` / `--ssl-keyfile` | PEM 憑證 + **PKCS#8** 私鑰 | 啟用 rustls TLS（搭配 `--ssl-ca` / `--ssl-client-verify` 可啟用 **mTLS**） |

---

## 5. 極簡 RSGI 2.0 應用程式與 Python 程式化 API

### 極簡 RSGI v2.0 應用程式（`rsgi_app.py`）

```python
async def app(scope, proto):
    if scope.proto == "http":
        if scope.path == "/health":
            proto.response_str(
                status=200,
                headers=[("content-type", "text/plain; charset=utf-8")],
                body="ok",
            )
            return

        if scope.path == "/asset":
            # 透過 pathsend 將檔案串流直接卸載至 Rust
            proto.response_file(
                status=200,
                headers=[("content-type", "image/jpeg")],
                file="./assets/sample.jpg",
            )
            return

        proto.response_str(
            status=200,
            headers=[("content-type", "application/json")],
            body='{"server":"granian","protocol":"rsgi-2.0"}',
        )
```

執行方式：

```bash
granian --interface rsgi --port 8000 rsgi_app:app
```

### 程式化 Python API：`Granian` 與 `Server`

Granian 提供兩種 Python 進入點，視你需要多行程 CLI 等效啟動器，還是可嵌入的非同步伺服器而定：

```python
# 1) 多行程管理啟動器（支援多 Worker）
from granian import Granian
from granian.constants import Interfaces, HTTPModes

if __name__ == "__main__":
    Granian(
        "app:app",
        address="0.0.0.0",
        port=8000,
        interface=Interfaces.ASGI,
        http=HTTPModes.auto,
        workers=4,
        runtime_threads=2,
    ).serve()
```

```python
# 2) 可嵌入的 asyncio Server（單行程，適合自訂生命週期與整合測試）
import asyncio
from granian.server import Server
from granian.constants import Interfaces

async def app(scope, proto):
    proto.response_str(200, [("content-type", "text/plain")], "embedded granian")

async def main():
    server = Server(
        app,
        address="127.0.0.1",
        port=8000,
        interface=Interfaces.RSGI,
    )
    await server.serve()

if __name__ == "__main__":
    asyncio.run(main())
```

---

## 6. 選型建議與實務注意事項

- **適合導入 Granian 的情境**：當你希望提升每個 CPU 核心的 HTTP/1.1、HTTP/2、WebSocket 或 WSGI 吞吐量、透過原生 `--backpressure` 在突發流量下維持穩定的 `p99` 尾端延遲、內建 **Prometheus** 監控指標，或以零 OpenSSL 依賴的方式提供 **rustls** TLS／mTLS 與靜態檔案卸載。
- **實務上需留意的細節**：
  - **PKCS#8 私鑰格式**：`rustls` 要求私鑰必須為 PKCS#8 格式（若現有為舊版 RSA `PKCS#1` 金鑰，可用 `openssl pkcs8 -topk8 -nocrypt ...` 轉換）。
  - **HTTP/3 支援狀態**：雖然設計藍圖提及 HTTP/3，但目前 `--http` 僅開放 `auto`、`1`、`2`。若目前即需對外提供 HTTP/3（QUIC），建議於邊緣代理層（Cloudflare、Envoy、Caddy 或 Nginx）終止 HTTP/3。
  - **記憶體配置器**：對於長期運行的高 RPS 容器，將 Granian 搭配 `uvloop` 並評估 `jemalloc`／`mimalloc`，有助於維持穩定的常駐記憶體（RSS）表現。

<p class="mfig-source-note"><strong>原始資料來源與延伸閱讀：</strong> <a href="https://github.com/emmett-framework/granian" target="_blank" rel="noopener noreferrer">emmett-framework/granian (GitHub)</a> · <a href="https://github.com/emmett-framework/granian/releases/tag/v2.8.10" target="_blank" rel="noopener noreferrer">Granian v2.8.10 Release</a> · <a href="https://pypi.org/project/granian/" target="_blank" rel="noopener noreferrer">Granian on PyPI</a> · <a href="https://github.com/emmett-framework/granian/blob/master/docs/spec/RSGI.md" target="_blank" rel="noopener noreferrer">RSGI v2.0 Specification</a> · <a href="https://github.com/emmett-framework/granian/blob/master/benchmarks/vs.md" target="_blank" rel="noopener noreferrer">Benchmarks: vs.md</a> · <a href="https://github.com/emmett-framework/granian/blob/master/benchmarks/README.md" target="_blank" rel="noopener noreferrer">Benchmarks: README.md</a> · <a href="https://github.com/emmett-framework/granian/blob/master/benchmarks/concurrency.md" target="_blank" rel="noopener noreferrer">Benchmarks: concurrency.md</a> · <a href="https://emmett.sh" target="_blank" rel="noopener noreferrer">Emmett Framework</a> · <a href="https://github.com/tokio-rs/tokio" target="_blank" rel="noopener noreferrer">Tokio</a> · <a href="https://github.com/hyperium/hyper" target="_blank" rel="noopener noreferrer">Hyper</a> · <a href="https://pyo3.rs/" target="_blank" rel="noopener noreferrer">PyO3</a> · 配套指南：<a href="/zh-hant/blog/2026/12-python-uvloop/">uvloop 深度解析</a> · <a href="/zh-hant/blog/2026/12-granian-uvloop-setup/">Granian + uvloop 實戰設定</a></p>
