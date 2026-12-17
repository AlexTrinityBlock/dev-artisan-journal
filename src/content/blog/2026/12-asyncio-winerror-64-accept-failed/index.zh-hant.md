---
title: "殭屍伺服器：WinError 64 如何在 Windows 上靜默殺死 Python asyncio"
description: "解析為何 IIS 後方的 Python asyncio 服務會突然對所有新使用者回傳 HTTP 502.3 Bad Gateway、行程 PID 卻依然存活；深入 CPython ProactorEventLoop.sock.close() 原始碼根因，並比較 Python 3.8–3.14+ 的七種工程解法。"
pubDate: 2026-12-17T04:39:48+01:00
category: "Engineering"
tags: ["Python", "asyncio", "Windows", "IIS", "Networking", "CPython", "Debugging", "Architecture"]
keywords: ["Python asyncio WinError 64", "Accept failed on a socket", "ProactorEventLoop sock.close", "IIS 502.3 Bad Gateway", "ERROR_NETNAME_DELETED", "CPython #93821", "PR #161238", "Granian Tokio", "winloop libuv", "WindowsSelectorEventLoopPolicy", "WSAECONNREFUSED 10061", "AcceptEx IOCP", "uvicorn asyncio_loop_factory", "uvicorn --loop selector_loop"]
featured: false
author: "Alex.Hsiao"
readTime: "12 min read"
cardImage: "./cover.webp"
cardImageAlt: "解析 Python asyncio 在 Windows 上因 WinError 64 關閉監聽 Socket、導致 IIS 回傳 HTTP 502.3 Bad Gateway 但 PID 仍存活的技術架構封面"
---

週二下午兩點十四分，部署在 Windows **網際網路資訊服務（Internet Information Services，IIS）** 後方的 Python Web 後端，突然開始對所有新進使用者回傳 **`HTTP 502.3 Bad Gateway`**。你連上伺服器準備排查崩潰或記憶體溢位（OOM），卻發現工作管理員裡的 `python.exe` 記憶體水位一切正常、既有的 WebSocket 與長連線請求仍在順利執行，而 `stderr` 日誌裡只留下一行看似無關痛癢的警告：**`Accept failed on a socket`**，伴隨著 **`[WinError 64] The specified network name is no longer available`**。

<p class="mfig-source-note"><span class="mfig-source-label">原文與官方來源</span> <a href="https://github.com/python/cpython/blob/main/Lib/asyncio/proactor_events.py" target="_blank" rel="noopener noreferrer">CPython Lib/asyncio/proactor_events.py</a> · <a href="https://github.com/python/cpython/blob/main/Lib/asyncio/windows_events.py" target="_blank" rel="noopener noreferrer">CPython Lib/asyncio/windows_events.py</a> · <a href="https://github.com/python/cpython/issues/93821" target="_blank" rel="noopener noreferrer">CPython Issue #93821: ProactorEventLoop closes server socket on WinError 64</a> · <a href="https://github.com/python/cpython/pull/161238" target="_blank" rel="noopener noreferrer">CPython PR #161238 (f88565bcd0)</a> · <a href="https://github.com/encode/uvicorn/blob/master/uvicorn/loops/asyncio.py" target="_blank" rel="noopener noreferrer">Uvicorn uvicorn/loops/asyncio.py</a> · <a href="https://github.com/encode/uvicorn/blob/master/uvicorn/config.py" target="_blank" rel="noopener noreferrer">Uvicorn uvicorn/config.py</a> · <a href="https://learn.microsoft.com/en-us/windows/win32/api/mswsock/nf-mswsock-acceptex" target="_blank" rel="noopener noreferrer">Microsoft Learn: AcceptEx function</a> · <a href="https://learn.microsoft.com/en-us/windows/win32/debug/system-error-codes--0-499-" target="_blank" rel="noopener noreferrer">Microsoft Learn: System Error Codes (ERROR_NETNAME_DELETED)</a> · <a href="https://learn.microsoft.com/en-us/iis/extensions/configuring-application-request-routing-arr/troubleshooting-5023-bad-gateway" target="_blank" rel="noopener noreferrer">Microsoft Learn: Troubleshooting 502.3 Bad Gateway in IIS ARR</a></p>

這不是程式崩潰，而是一台典型的**殭屍伺服器（Zombie Server）**：Python 行程活著、事件迴圈還在轉、舊連線依然暢通，但負責接客的**傳輸控制協定（Transmission Control Protocol，TCP）**監聽埠，已經被 CPython（Python 官方的 C 語言參考實作）自己的 Windows 網路迴圈從內部永久關閉了。

---

## 1. 餐廳比喻：為什麼大門反鎖了，廚房卻還在出菜？

要理解為什麼這個故障在生產環境如此令人困惑，可以把你的後端服務想像成一間忙碌的餐廳：

- **餐廳大門（監聽中的 TCP Port，例如 `127.0.0.1:8000`）：** 所有新客人進場的唯一入口。
- **門口的接待員（`asyncio` Accept 迴圈，Python 內建的非同步 I/O 框架）：** 站在大門內側迎接新客人，並安排他們入座。
- **街上的 IIS 迎賓員（`HttpPlatformHandler`（IIS 原生行程託管模組） / 應用程式要求路由 `Application Request Routing，ARR`）：** 站在門外街上，只檢查店裡的店長（**行程識別碼 `Process Identifier，PID`**）是否還在建築物內，只要店長還在，就把客人往大門帶。
- **沒耐心的客人（`WinError 64` / `ERROR_NETNAME_DELETED`）：** 走到大門按了門鈴，卻在接待員還沒拉開門栓前就轉頭跑掉（用戶端或探針在握手完成前突發斷線）。
- **把大門反鎖（`sock.close()`）：** CPython 的 Windows 接待員把門口任何意料之外的錯誤都當成災難，於是直接**從裡面把大門反鎖**，然後轉身離開櫃檯。
- **廚房照常出菜（既有的 `IOCP`——Windows 輸入輸出完成埠——連線）：** 餐廳內部的廚師與服務生完全不受影響；在大門反鎖前已經入座的客人，依然能正常點餐與結帳。
- **迎賓員從不報修（`HTTP 502.3`）：** 門外的 IIS 迎賓員只確認店長的 `PID` 還活著，於是繼續把新客人推向那扇被反鎖的大門，結果每次都撞上門栓（`WSAECONNREFUSED`，即 Windows Socket 連線被拒／錯誤碼 `10061`），只能對每位新訪客發出一張 **`HTTP 502.3 Bad Gateway`** 通知。

這正是單純依賴行程守護與自動重啟會完全失靈的原因：**「行程活著」不等於「連接埠正在接受連線」**。

<figure class="mfig-frame"><img src="/images/asyncio-winerror-64-accept-failed/fig01-winerror64-zombie-server.svg" alt="時序圖展示短暫的 WinError 64 用戶端斷線如何觸發 CPython ProactorEventLoop 執行 sock.close()，導致既有的 IOCP 連線繼續運作、但 IIS 對所有新請求回傳 HTTP 502.3" width="960" height="540" loading="eager" /><figcaption>FIG 01 // 殭屍伺服器時序圖：AcceptEx 期間一次短暫的 WinError 64 會讓 ProactorEventLoop 呼叫 sock.close()，切斷所有新流量，同時行程 PID 在 IIS 後方依然保持存活。</figcaption></figure>

---

## 2. CPython 原始碼根因：`AcceptEx`、`WinError 64` 與 `sock.close()`

從 Python `3.8` 開始，Windows 上的 `asyncio` 預設事件迴圈策略從 `SelectorEventLoop` 改為 **`ProactorEventLoop`**。與類 Unix（**`POSIX`**，可移植作業系統介面）系統常見的 `select()` / `epoll`（Linux 核心的高併發 I/O 多工就緒通知機制）就緒通知模型不同，`ProactorEventLoop` 採用 Windows 的**輸入輸出完成埠（Input/Output Completion Ports，IOCP）**——一種以「非同步完成通知」為核心的作業系統核心 I/O 模型。

### `AcceptEx` 如何拋出 `WinError 64`

當 `uvicorn`、`hypercorn` 或 `aiohttp` 等服務在 Windows 的 `ProactorEventLoop` 下啟動監聽時，CPython 會在 `Lib/asyncio/windows_events.py` 裡處理連線接收：

1. `IocpProactor.accept(listener)` 配置一個重疊 I/O 結構（`OVERLAPPED`），並呼叫 Win32 **`AcceptEx`** 函式——這是 Windows Sockets（`Winsock`）提供的非同步 API，能在單次核心呼叫中完成連線接收、位址取得與首包讀取。
2. 假設用戶端送出 TCP **`SYN`**（同步）封包後，負載平衡器取消健康檢查，或瀏覽器分頁突然關閉並送出 TCP **`RST`**（重設）封包，而此時核心裡的 `AcceptEx` 剛好正在完成交握。
3. Windows 會以系統錯誤碼 **`64`（`ERROR_NETNAME_DELETED`）** 結束這次重疊操作，官方定義為 *「指定的網路名稱已不再可用（The specified network name is no longer available）」*。
4. 在 `finish_accept()` 中，CPython 攔截該 Win32 錯誤碼，並將 `WinError 64` 轉譯為 Python 的 **`ConnectionResetError`**（屬於 **`OSError`** 的子類別）。

### `proactor_events.py` 裡致命的 `except OSError:`

真正的引爆點位於上一層 `Lib/asyncio/proactor_events.py` 的 `BaseProactorEventLoop._start_serving`。在 Python `3.8` 至 `3.13` 中，accept 迴圈的回呼邏輯如下：

```python
# Lib/asyncio/proactor_events.py（Python 3.8 – 3.13 行為）
def loop(f=None):
    try:
        if f is not None:
            conn, addr = f.result()
            protocol = protocol_factory()
            self._accept_connection2(protocol, conn, addr, ...)
        if self._active:
            f = self._proactor.accept(sock)
        else:
            return
    except OSError as exc:
        if sock.fileno() != -1:
            self.call_exception_handler({
                'message': 'Accept failed on a socket',
                'exception': exc,
                'socket': trsock.TransportSocket(sock),
            })
            sock.close()  # <-- 永久關閉監聽中的 Socket
    except exceptions.CancelledError:
        sock.close()
    else:
        f.add_done_callback(loop)
```

當 `f.result()` 拋出 `ConnectionResetError`（`WinError 64`）時，會依序發生三件事：

1. `ConnectionResetError` 繼承自 `OSError`，因此直接掉進 `except OSError as exc:`。
2. CPython 透過 `self.call_exception_handler(...)` 印出 `'Accept failed on a socket'` 警告。
3. 緊接著無條件執行 **`sock.close()`**，徹底銷毀伺服器的監聽**檔案描述符（File Descriptor，FD）**，且**不再排程下一次 `loop`**。

許多團隊曾嘗試透過 `loop.set_exception_handler(...)` 自訂異常處理器來「接住」錯誤，但**這完全無法保住 Socket**：`set_exception_handler` 只決定日誌怎麼印，無法阻止緊接在後的 `sock.close()`，也無法讓退出的 `loop` 重新掛上 `accept` 回呼。

### 與 POSIX `SelectorEventLoop` 的差異及 Python `3.14+` 修復

在 Linux 或 macOS 上——或者在 `Lib/asyncio/selector_events.py` 的 `SelectorEventLoop` 中——CPython 早已將 `accept()` 期間的用戶端重設視為正常網路雜訊：`BaseSelectorEventLoop._accept_connection` 會明確捕捉 **`ConnectionAbortedError`**（以及 `BlockingIOError`、`InterruptedError`）並直接忽略，讓監聽迴圈持續運作。

Windows 上的這項長期缺陷由 **CPython Issue `#93821`** 追蹤（已於 2026 年 11 月 4 日關閉），並透過 **CPython PR `#161238`**（commit `f88565bcd0`）在 **Python `3.14+`** 正式修復：官方在 `except OSError:` 之前新增了 **`except (ConnectionResetError, ConnectionAbortedError):`**，改為呼叫 **`self.call_soon(loop)`** 重新啟動 `IocpProactor.accept(sock)`，不再誤殺監聽 Socket。

> **受影響版本：** 只要你的線上環境仍運行 **Python `3.8` 至 `3.13`**，就依然暴露在 `WinError 64` 殭屍伺服器的風險之中。

<figure class="mfig-frame"><img src="/images/asyncio-winerror-64-accept-failed/fig02-proactor-vs-selector-patch.svg" alt="對照圖比較 Python 3.8-3.13 ProactorEventLoop 在 OSError 時關閉監聽 Socket，與 SelectorEventLoop 及 Python 3.14 PR #161238 重新排程 accept 迴圈的控制流差異" width="960" height="500" loading="lazy" /><figcaption>FIG 02 // 控制流對照：Python 3.8–3.13 的 ProactorEventLoop 在遇到 ConnectionResetError 時會執行 sock.close()；而 SelectorEventLoop 與 Python 3.14+（PR #161238）則會重新掛載 accept 迴圈。</figcaption></figure>

---

## 3. 為什麼在 IIS 後方「行程活著 ≠ 連接埠可連線」？

在 Windows 企業部署中，Python **ASGI（Asynchronous Server Gateway Interface，非同步伺服器閘道介面）** 或 **WSGI（Web Server Gateway Interface，傳統同步 Web 伺服器閘道介面）** 應用通常會掛在 **IIS** 後方，透過 **`HttpPlatformHandler`** 或 **ARR** 作為反向代理。

這套組合存在三個關鍵的監控盲區：

- **`HttpPlatformHandler` 只盯著子行程 `PID`，不檢查 TCP Port。** 只要 `python.exe` 沒有結束退出，IIS 就認定後端健康，不會主動回收或重啟 Worker。
- **`WSAECONNREFUSED`（錯誤碼 `10061`）會被轉成 `502.3`。** 一旦 `sock.close()` 關閉了 `127.0.0.1:8000` 的監聽埠，Windows 核心會立刻用 TCP `RST` 拒絕 IIS 送來的所有新 `SYN` 封包（`WSAECONNREFUSED`），IIS 隨即對外回傳 **`HTTP 502.3 Bad Gateway`**（*「無法建立與伺服器的連線」*）。
- **既有連線掩蓋了故障真相。** 已經建立的 HTTP/1.1 Keep-Alive 長連線、WebSocket 通道與背景非同步任務都能繼續運作，CPU 與記憶體曲線看起來風平浪靜，導致只看行程存活或資源使用率的監控告警全部亮綠燈，同時 100% 的新使用者都無法登入。

---

## 4. 為什麼本機永遠重現不了：Uvicorn 的 `--reload` 與生產環境分歧

這個 Bug 最讓人崩潰的地方，在於開發者在 Windows 本機跑 FastAPI 或 Starlette 數個月都完全沒事，一上線就出事。關鍵原因就藏在 `uvicorn/loops/asyncio.py` 的事件迴圈工廠函式裡：

```python
# uvicorn/loops/asyncio.py
def asyncio_loop_factory(use_subprocess: bool = False) -> Callable[[], asyncio.AbstractEventLoop]:
    if sys.platform == "win32" and not use_subprocess:
        return asyncio.ProactorEventLoop   # Production (no --reload)
    return asyncio.SelectorEventLoop       # Local dev (with --reload)
```

這裡的 `Callable[[], asyncio.AbstractEventLoop]` 是 Python 型別標註，代表「不需傳入參數、回傳一個事件迴圈實例的可呼叫函式」；而 `use_subprocess` 則是 Uvicorn 用來判斷伺服器是否跑在子行程重載器（Reloader）底下的布林旗標。

- **本機開發（`--reload`）：** 加上 `--reload`（程式碼變更自動重啟）會啟動重載子行程並將 `use_subprocess` 設為 `True`，因此 Uvicorn 選用 **`asyncio.SelectorEventLoop`**，遇到斷線用戶端會自動略過並維持監聽。
- **生產環境（`use_subprocess=False`）：** 在 IIS `HttpPlatformHandler` 下，我們以單一主行程啟動 Uvicorn 且不會帶 `--reload`，此時 `use_subprocess` 為 `False`，Uvicorn 會**直接回傳 `asyncio.ProactorEventLoop`**——這甚至會直接繞過你在應用程式碼裡呼叫的 `asyncio.set_event_loop_policy()`！

<div class="mfig-table-wrap">
<table>
<thead>
<tr>
<th>Windows 上的行為差異</th>
<th><code>ProactorEventLoop</code>（生產環境，無 <code>--reload</code>）</th>
<th><code>SelectorEventLoop</code>（本機開發，有 <code>--reload</code>）</th>
</tr>
</thead>
<tbody>
<tr>
<td><strong>遇到 accept 錯誤（<code>WinError 64</code>）</strong></td>
<td>直接把大門反鎖（<code>sock.close()</code>）</td>
<td>略過斷線的用戶端並繼續接客</td>
</tr>
<tr>
<td><strong>並行連線數上限</strong></td>
<td>幾乎無上限（<code>IOCP</code>）</td>
<td>上限約 500（Windows 上 <code>FD_SETSIZE = 512</code>）</td>
</tr>
<tr>
<td><strong>啟動外部子行程（<code>asyncio.create_subprocess_*</code>）</strong></td>
<td>支援（原生 Windows Pipe）</td>
<td>不支援（Windows 上會拋出 <code>NotImplementedError</code>）</td>
</tr>
</tbody>
</table>
</div>

**這正是為什麼該缺陷在開發者的本機永遠無法重現，卻只會在生產環境爆發的真正原因。**

---

## 5. 替代網路方案與架構緩解策略

如果你目前在 Windows 上運行 Python `3.8–3.13`，或正在規劃更穩健的混合部署架構，建議優先評估改動最小的 Uvicorn 參數方案（**方案 A**），再依規模比較其餘架構替代方案。

### 方案 A（推薦作為低風險立即上線解）：在 `web.config` 透過 `--loop` 切換為 `SelectorEventLoop`

新版 Uvicorn（例如 `0.36+` 與 `0.46`）在 `uvicorn/config.py` 的 `get_loop_factory` 中支援自訂 `--loop <module>:<function>` 參數，可接收任何無參數的 `Callable[[], asyncio.AbstractEventLoop]`。因為 Uvicorn 會直接呼叫你指定的工廠函式而不再走預設的 `asyncio_loop_factory()`，即使在 `use_subprocess=False` 的生產環境也能徹底覆寫掉 `ProactorEventLoop`。

在專案中建立一個極簡的輔助函式：

```python
# app/loop.py
import asyncio


def selector_loop() -> asyncio.AbstractEventLoop:
    return asyncio.SelectorEventLoop()
```

接著只需修改 IIS **`web.config`**（IIS 用來設定 `HttpPlatformHandler` 啟動參數的 XML 設定檔）中的一行啟動參數：

```xml
<!-- web.config (httpPlatform arguments) -->
<httpPlatform processPath="C:\venv\Scripts\python.exe"
              arguments="-m uvicorn app.main:app --host 127.0.0.1 --port %HTTP_PLATFORM_PORT% --loop app.loop:selector_loop"
              stdoutLogEnabled="true"
              stdoutLogFile="C:\logs\uvicorn.log">
</httpPlatform>
```

*（若所使用的 Uvicorn 版本支援直接指定標準庫類別，也可寫成 `--loop asyncio:SelectorEventLoop`。）*

這套做法具備三個顯著優勢：**程式碼改動極小**、**零新增外部依賴**、且**與本機 `--reload` 開發環境的迴圈行為完全一致**。不過仍需留意兩個 Windows 限制：`SelectorEventLoop` 的同時開啟 Socket 上限受制於 `FD_SETSIZE = 512`（約 500 條並行連線），且不支援透過 `asyncio.create_subprocess_exec()`（用於非同步建立並讀寫子行程管線的 API）啟動外部程式。

### Windows 網路架構方案完整比較

<div class="mfig-table-wrap">
<table>
<thead>
<tr>
<th>方案</th>
<th>核心機制</th>
<th>是否解決 <code>WinError 64</code></th>
<th>並行上限 / Windows 限制</th>
<th>適用場景</th>
</tr>
</thead>
<tbody>
<tr>
<td><strong>1. 升級至 Python 3.14+</strong></td>
<td>上游 CPython PR <code>#161238</code> 捕捉 <code>(ConnectionResetError, ConnectionAbortedError)</code></td>
<td>是（原生修復）</td>
<td>需確認所有第三方套件與 Wheel 支援 3.14+</td>
<td>可自由升級直譯器的新專案</td>
</tr>
<tr>
<td><strong>2. Granian</strong></td>
<td>基於 Rust <strong>Tokio</strong> + <strong>Hyper</strong> 的 ASGI / WSGI / <strong>RSGI</strong> 伺服器</td>
<td>是（繞過 Python accept 迴圈）</td>
<td>極少；由 Rust 接管監聽 Socket 與事件迴圈</td>
<td>Windows 上的高吞吐 ASGI/RSGI 服務</td>
</tr>
<tr>
<td><strong>3. <code>winloop</code></strong></td>
<td>封裝 <strong><code>libuv</code></strong>（Node.js 底層 C 事件迴圈）的 Windows 實作</td>
<td>是（取代 <code>ProactorEventLoop</code>）</td>
<td>呼叫 <code>winloop.install()</code> 即可替換；需驗證 C 擴充相容性</td>
<td>現有 <code>uvicorn</code> / <code>asyncio</code> 專案</td>
</tr>
<tr>
<td><strong>4. <code>--loop</code> / <code>WindowsSelectorEventLoopPolicy</code></strong></td>
<td>透過 <code>--loop app.loop:selector_loop</code> 將 Uvicorn 切回基於 <code>select()</code> 的 <code>SelectorEventLoop</code></td>
<td>是（避開 <code>AcceptEx</code>）</td>
<td>Windows 上限死鎖 <strong><code>FD_SETSIZE = 512</code></strong> 個 Socket；不支援子行程 Pipe</td>
<td>低風險立即上線（&lt; 512 FDs）</td>
</tr>
<tr>
<td><strong>5. Waitress</strong></td>
<td>純 Python 多執行緒 <strong>WSGI</strong> 伺服器</td>
<td>是（同步阻塞 <code>accept()</code>）</td>
<td>僅支援 WSGI（無原生 async/WebSocket）；受限於執行緒池與 <strong>GIL</strong>（全域直譯器鎖，Global Interpreter Lock）</td>
<td>同步架構的 Flask / Django 服務</td>
</tr>
<tr>
<td><strong>6. Linux 容器 / WSL2（Windows 子系統 Linux 版）/ Linux VM</strong></td>
<td>在 Linux 核心原生 <strong><code>epoll</code></strong> 上跑 Python，前端接 IIS ARR / Nginx / Caddy</td>
<td>是（原生 POSIX <code>epoll</code>）</td>
<td>需額外維護 Docker、WSL2 或 Linux 虛擬機</td>
<td>企業級 Python 生產環境標準</td>
</tr>
<tr>
<td><strong>7. 防禦性子類別 + <code>/healthz</code> 主動探針</strong></td>
<td>覆寫 <code>ProactorEventLoop._start_serving</code> 並搭配主動 TCP/HTTP 探測</td>
<td>是（應用層補丁）</td>
<td>依賴 3.8–3.13 的私有方法簽章</td>
<td>暫時無法更換伺服器的舊版 Windows 系統</td>
</tr>
</tbody>
</table>
</div>

### 關鍵方案的工程細節與取捨

1. **Granian（Rust `Tokio` 非同步執行期 + `Hyper` HTTP 函式庫）：** Granian 不讓 Python 的 `asyncio` 觸碰監聽 Socket，而是交由 Rust 的 `Tokio` 執行期綁定埠口並處理 `accept()`，再透過 ASGI、WSGI 或 **RSGI（Rust Server Gateway Interface，Rust 伺服器閘道介面）** 分派給 Python Worker。因為根本不會走到 `IocpProactor.accept`，`WinError 64` 無法殺死監聽器。
2. **`winloop`（Windows 版 `libuv`）：** 如同 Linux/macOS 上的 `uvloop`，`winloop` 將 `libuv` 帶到 Windows。只要在啟動入口加上 `winloop.install()`，就能在 C 語言層直接妥善處理 `ERROR_NETNAME_DELETED` 等短暫斷線。
3. **透過 `--loop` 切換 `SelectorEventLoop` 與 `WindowsSelectorEventLoopPolicy` 的差異（`FD_SETSIZE = 512` 陷阱）：** 請注意，當 Uvicorn 以 `use_subprocess=False` 執行時，在程式裡呼叫 `asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())` **不會生效**，因為 `asyncio_loop_factory` 會直接回傳 `asyncio.ProactorEventLoop`。請改用前述方案 A 的 `--loop app.loop:selector_loop`。兩者雖都能避開 `IOCP` `AcceptEx`，但 Windows Winsock 的 `select()` 在編譯期將 **`FD_SETSIZE`**（`select()` 可同時監聽的檔案描述符上限常數）寫死為 **`512`**。一旦同時開啟超過 512 個 Socket 就會直接拋出 `ValueError: too many file descriptors in select()`，且 Windows 上的 `SelectorEventLoop` **不支援** `asyncio.create_subprocess_exec()` 的子行程管線。
4. **防禦性 `ProactorEventLoop` 子類別（適用於 Python `3.8–3.13`）：** 若短期內無法升級至 `3.14+` 也無法抽換 `uvicorn`，可以在自訂的 `ProactorEventLoop` 子類別中防禦性覆寫 `_start_serving`，並務必搭配**主動 TCP / HTTP `/healthz` 健康探針**：

```python
import asyncio
import logging
import sys

logger = logging.getLogger("resilient_proactor")


class ResilientProactorEventLoop(asyncio.ProactorEventLoop):
    """適用於 Windows 上 Python 3.8-3.13 的防禦性 ProactorEventLoop。

    防止 AcceptEx 期間的短暫 WinError 64（ConnectionResetError / ConnectionAbortedError）
    觸發 sock.close() 而導致殭屍伺服器。
    """

    def _start_serving(
        self,
        protocol_factory,
        sock,
        sslcontext=None,
        server=None,
        backlog=100,
        ssl_handshake_timeout=None,
        ssl_shutdown_timeout=None,
    ):
        # Python 3.14+ 已透過 PR #161238 修復此問題，直接交還原生實作
        if sys.version_info >= (3, 14):
            return super()._start_serving(
                protocol_factory,
                sock,
                sslcontext=sslcontext,
                server=server,
                backlog=backlog,
                ssl_handshake_timeout=ssl_handshake_timeout,
                ssl_shutdown_timeout=ssl_shutdown_timeout,
            )

        self._loop_accept_resilient(
            protocol_factory,
            sock,
            sslcontext,
            server,
            backlog,
            ssl_handshake_timeout,
            ssl_shutdown_timeout,
        )

    def _loop_accept_resilient(
        self,
        protocol_factory,
        sock,
        sslcontext,
        server,
        backlog,
        ssl_handshake_timeout,
        ssl_shutdown_timeout,
    ):
        def loop(f=None):
            try:
                if f is not None:
                    conn, addr = f.result()
                    protocol = protocol_factory()
                    self._accept_connection2(
                        protocol,
                        conn,
                        addr,
                        sslcontext,
                        server,
                        ssl_handshake_timeout,
                        ssl_shutdown_timeout,
                    )
                if self._active and sock.fileno() != -1:
                    f = self._proactor.accept(sock)
                else:
                    return
            except (ConnectionResetError, ConnectionAbortedError) as exc:
                # 用戶端在 AcceptEx 期間斷線（例如 WinError 64）：
                # 保留監聽 Socket 並重新掛載 accept 迴圈
                logger.warning("已忽略短暫的 accept 重設錯誤: %s", exc)
                if self._active and sock.fileno() != -1:
                    self.call_soon(loop)
            except OSError as exc:
                if sock.fileno() != -1:
                    self.call_exception_handler({
                        "message": "Accept failed on a socket",
                        "exception": exc,
                        "socket": sock,
                    })
                    sock.close()
            except asyncio.CancelledError:
                sock.close()
            else:
                f.add_done_callback(loop)

        self.call_soon(loop)
```

> **維運鐵律：** 即使套用了防禦性事件迴圈，也**絕對不要只靠 `PID` 存活檢查**。請務必設定每 10–15 秒主動對 `127.0.0.1:8000` 發起 `GET /healthz` 或完整 TCP 連線測試的看門狗，一旦發現埠口拒絕連線便立即回收重啟 Worker。

<figure class="mfig-frame"><img src="/images/asyncio-winerror-64-accept-failed/fig03-windows-networking-alternatives.svg" alt="決策矩陣比較 Python 3.14+、Granian、winloop、WindowsSelectorEventLoopPolicy、Waitress、Linux/WSL2 epoll 與防禦性 ProactorEventLoop 子類別" width="960" height="540" loading="lazy" /><figcaption>FIG 03 // Windows Python Web 後端網路方案決策矩陣：比較各方案由誰接管 accept 迴圈、Socket 上限，以及能否根除 WinError 64 殭屍伺服器故障。</figcaption></figure>

---

## 6. 工程啟示

1. **行程活著 $\neq$ 連接埠正在接客：** 正常的 `PID`、平穩的 CPU 與記憶體使用率，甚至仍在運作的 WebSocket 流量，都無法證明監聽 Socket 依然開啟。健康檢查必須真正穿透監聽埠或 `/healthz`。
2. **I/O 迴圈的例外處理粒度至關重要：** 在 `accept()` 迴圈中把所有 `OSError` 一視同仁地當作致命錯誤，會讓日常的用戶端斷線（`WinError 64`、`ECONNABORTED`）演變成永久性的阻斷服務故障。
3. **底層作業系統 I/O 語意會穿透高階抽象：** Windows `IOCP`（`AcceptEx` 完成回呼）與 POSIX `epoll`（`accept()` 就緒通知）在半開重設時的行為截然不同。每當你在 Windows 上部署重度依賴 `asyncio` 的 Python 服務時，務必釐清是哪一層執行期真正持有監聽 Socket，並實測用戶端在交握中途斷線的極端情境。

<p class="mfig-source-note"><span class="mfig-source-label">主要與參考連結</span> <a href="https://github.com/python/cpython/blob/main/Lib/asyncio/proactor_events.py" target="_blank" rel="noopener noreferrer">CPython Lib/asyncio/proactor_events.py</a> · <a href="https://github.com/python/cpython/blob/main/Lib/asyncio/windows_events.py" target="_blank" rel="noopener noreferrer">CPython Lib/asyncio/windows_events.py</a> · <a href="https://github.com/python/cpython/blob/main/Lib/asyncio/selector_events.py" target="_blank" rel="noopener noreferrer">CPython Lib/asyncio/selector_events.py</a> · <a href="https://github.com/python/cpython/issues/93821" target="_blank" rel="noopener noreferrer">CPython Issue #93821</a> · <a href="https://github.com/python/cpython/pull/161238" target="_blank" rel="noopener noreferrer">CPython PR #161238</a> · <a href="https://github.com/encode/uvicorn/blob/master/uvicorn/loops/asyncio.py" target="_blank" rel="noopener noreferrer">Uvicorn uvicorn/loops/asyncio.py</a> · <a href="https://github.com/encode/uvicorn/blob/master/uvicorn/config.py" target="_blank" rel="noopener noreferrer">Uvicorn uvicorn/config.py</a> · <a href="https://learn.microsoft.com/en-us/windows/win32/api/mswsock/nf-mswsock-acceptex" target="_blank" rel="noopener noreferrer">Microsoft Learn: AcceptEx</a> · <a href="https://learn.microsoft.com/en-us/windows/win32/debug/system-error-codes--0-499-" target="_blank" rel="noopener noreferrer">Microsoft Learn: ERROR_NETNAME_DELETED</a> · <a href="https://learn.microsoft.com/en-us/iis/extensions/configuring-application-request-routing-arr/troubleshooting-5023-bad-gateway" target="_blank" rel="noopener noreferrer">Microsoft Learn: IIS ARR 502.3 Bad Gateway</a> · <a href="https://github.com/emmett-framework/granian" target="_blank" rel="noopener noreferrer">Granian (Rust Tokio ASGI/WSGI/RSGI)</a> · <a href="https://github.com/Vizonex/Winloop" target="_blank" rel="noopener noreferrer">winloop (libuv for Windows)</a> · <a href="https://docs.pylonsproject.org/projects/waitress/en/stable/" target="_blank" rel="noopener noreferrer">Waitress WSGI Server</a></p>
