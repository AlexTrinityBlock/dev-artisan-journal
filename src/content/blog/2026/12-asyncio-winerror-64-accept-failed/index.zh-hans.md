---
title: "僵尸服务器：WinError 64 如何在 Windows 上静默杀死 Python asyncio"
description: "解析为何 IIS 后方的 Python asyncio 服务会突然对所有新用户返回 HTTP 502.3 Bad Gateway、进程 PID 却依然存活；深入 CPython ProactorEventLoop.sock.close() 源码根因，并对比 Python 3.8–3.14+ 的七种工程解法。"
pubDate: 2026-12-17T04:39:48+01:00
category: "Engineering"
tags: ["Python", "asyncio", "Windows", "IIS", "Networking", "CPython", "Debugging", "Architecture"]
keywords: ["Python asyncio WinError 64", "Accept failed on a socket", "ProactorEventLoop sock.close", "IIS 502.3 Bad Gateway", "ERROR_NETNAME_DELETED", "CPython #93821", "PR #161238", "Granian Tokio", "winloop libuv", "WindowsSelectorEventLoopPolicy", "WSAECONNREFUSED 10061", "AcceptEx IOCP", "uvicorn asyncio_loop_factory", "uvicorn --loop selector_loop"]
featured: false
author: "Alex.Hsiao"
readTime: "12 min read"
cardImage: "./cover.webp"
cardImageAlt: "解析 Python asyncio 在 Windows 上因 WinError 64 关闭监听 Socket、导致 IIS 返回 HTTP 502.3 Bad Gateway 但 PID 仍存活的技术架构封面"
---

周二下午两点十四分，部署在 Windows **Internet 信息服务（Internet Information Services，IIS）** 后方的 Python Web 后端，突然开始对所有新进用户返回 **`HTTP 502.3 Bad Gateway`**。你连上服务器准备排查崩溃或内存溢出（OOM），却发现任务管理器里的 `python.exe` 内存水位一切正常、既有的 WebSocket 与长连接请求仍在顺利执行，而 `stderr` 日志里只留下一行看似无关痛痒的警告：**`Accept failed on a socket`**，伴随着 **`[WinError 64] The specified network name is no longer available`**。

<p class="mfig-source-note"><span class="mfig-source-label">原文与官方来源</span> <a href="https://github.com/python/cpython/blob/main/Lib/asyncio/proactor_events.py" target="_blank" rel="noopener noreferrer">CPython Lib/asyncio/proactor_events.py</a> · <a href="https://github.com/python/cpython/blob/main/Lib/asyncio/windows_events.py" target="_blank" rel="noopener noreferrer">CPython Lib/asyncio/windows_events.py</a> · <a href="https://github.com/python/cpython/issues/93821" target="_blank" rel="noopener noreferrer">CPython Issue #93821: ProactorEventLoop closes server socket on WinError 64</a> · <a href="https://github.com/python/cpython/pull/161238" target="_blank" rel="noopener noreferrer">CPython PR #161238 (f88565bcd0)</a> · <a href="https://github.com/encode/uvicorn/blob/master/uvicorn/loops/asyncio.py" target="_blank" rel="noopener noreferrer">Uvicorn uvicorn/loops/asyncio.py</a> · <a href="https://github.com/encode/uvicorn/blob/master/uvicorn/config.py" target="_blank" rel="noopener noreferrer">Uvicorn uvicorn/config.py</a> · <a href="https://learn.microsoft.com/en-us/windows/win32/api/mswsock/nf-mswsock-acceptex" target="_blank" rel="noopener noreferrer">Microsoft Learn: AcceptEx function</a> · <a href="https://learn.microsoft.com/en-us/windows/win32/debug/system-error-codes--0-499-" target="_blank" rel="noopener noreferrer">Microsoft Learn: System Error Codes (ERROR_NETNAME_DELETED)</a> · <a href="https://learn.microsoft.com/en-us/iis/extensions/configuring-application-request-routing-arr/troubleshooting-5023-bad-gateway" target="_blank" rel="noopener noreferrer">Microsoft Learn: Troubleshooting 502.3 Bad Gateway in IIS ARR</a></p>

这不是程序崩溃，而是一台典型的**僵尸服务器（Zombie Server）**：Python 进程活着、事件循环还在转、旧连接依然畅通，但负责接客的**传输控制协议（Transmission Control Protocol，TCP）**监听端口，已经被 CPython（Python 官方的 C 语言参考实现）自己的 Windows 网络循环从内部永久关闭了。

---

## 1. 餐厅比喻：为什么大门反锁了，厨房却还在出菜？

要理解为什么这个故障在生产环境如此令人困惑，可以把你的后端服务想象成一间忙碌的餐厅：

- **餐厅大门（监听中的 TCP Port，例如 `127.0.0.1:8000`）：** 所有新客人进场的唯一入口。
- **门口的接待员（`asyncio` Accept 循环，Python 内置的异步 I/O 框架）：** 站在大门内侧迎接新客人，并安排他们入座。
- **街上的 IIS 迎宾员（`HttpPlatformHandler`（IIS 原生进程托管模块） / 应用程序请求路由 `Application Request Routing，ARR`）：** 站在门外街上，只检查店里的店长（**进程标识符 `Process Identifier，PID`**）是否还在建筑物内，只要店长还在，就把客人往大门带。
- **没耐心的客人（`WinError 64` / `ERROR_NETNAME_DELETED`）：** 走到大门按了门铃，却在接待员还没拉开门栓前就转头跑掉（客户端或探针在握手完成前突发断线）。
- **把大门反锁（`sock.close()`）：** CPython 的 Windows 接待员把门口任何意料之外的错误都当成灾难，于是直接**从里面把大门反锁**，然后转身离开柜台。
- **厨房照常出菜（既有的 `IOCP`——Windows 输入输出完成端口——连接）：** 餐厅内部的厨师与服务员完全不受影响；在大门反锁前已经入座的客人，依然能正常点餐与结账。
- **迎宾员从不报修（`HTTP 502.3`）：** 门外的 IIS 迎宾员只确认店长的 `PID` 还活着，于是继续把新客人推向那扇被反锁的大门，结果每次都撞上门栓（`WSAECONNREFUSED`，即 Windows Socket 连接被拒／错误码 `10061`），只能对每位新访客发出一张 **`HTTP 502.3 Bad Gateway`** 通知。

这正是单纯依赖进程守护与自动重启会完全失灵的原因：**“进程活着”不等于“端口正在接受连接”**。

<figure class="mfig-frame"><img src="/images/asyncio-winerror-64-accept-failed/fig01-winerror64-zombie-server.svg" alt="时序图展示短暂的 WinError 64 客户端断线如何触发 CPython ProactorEventLoop 执行 sock.close()，导致既有的 IOCP 连接继续运作、但 IIS 对所有新请求返回 HTTP 502.3" width="960" height="540" loading="eager" /><figcaption>FIG 01 // 僵尸服务器时序图：AcceptEx 期间一次短暂的 WinError 64 会让 ProactorEventLoop 调用 sock.close()，切断所有新流量，同时进程 PID 在 IIS 后方依然保持存活。</figcaption></figure>

---

## 2. CPython 源码根因：`AcceptEx`、`WinError 64` 与 `sock.close()`

从 Python `3.8` 开始，Windows 上的 `asyncio` 默认事件循环策略从 `SelectorEventLoop` 改为 **`ProactorEventLoop`**。与类 Unix（**`POSIX`**，可移植操作系统接口）系统常见的 `select()` / `epoll`（Linux 内核的高并发 I/O 多路复用就绪通知机制）就绪通知模型不同，`ProactorEventLoop` 采用 Windows 的**输入输出完成端口（Input/Output Completion Ports，IOCP）**——一种以“异步完成通知”为核心的操作系统内核 I/O 模型。

### `AcceptEx` 如何抛出 `WinError 64`

当 `uvicorn`、`hypercorn` 或 `aiohttp` 等服务在 Windows 的 `ProactorEventLoop` 下启动监听时，CPython 会在 `Lib/asyncio/windows_events.py` 里处理连接接收：

1. `IocpProactor.accept(listener)` 分配一个重叠 I/O 结构（`OVERLAPPED`），并调用 Win32 **`AcceptEx`** 函数——这是 Windows Sockets（`Winsock`）提供的异步 API，能在单次内核调用中完成连接接收、地址获取与首包读取。
2. 假设客户端送出 TCP **`SYN`**（同步）数据包后，负载均衡器取消健康检查，或浏览器标签页突然关闭并送出 TCP **`RST`**（重置）数据包，而此时内核里的 `AcceptEx` 刚好正在完成握手。
3. Windows 会以系统错误码 **`64`（`ERROR_NETNAME_DELETED`）** 结束这次重叠操作，官方定义为 *“指定的网络名称已不再可用（The specified network name is no longer available）”*。
4. 在 `finish_accept()` 中，CPython 拦截该 Win32 错误码，并将 `WinError 64` 转译为 Python 的 **`ConnectionResetError`**（属于 **`OSError`** 的子类）。

### `proactor_events.py` 里致命的 `except OSError:`

真正的引爆点位于上一层 `Lib/asyncio/proactor_events.py` 的 `BaseProactorEventLoop._start_serving`。在 Python `3.8` 至 `3.13` 中，accept 循环的回调逻辑如下：

```python
# Lib/asyncio/proactor_events.py（Python 3.8 – 3.13 行为）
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
            sock.close()  # <-- 永久关闭监听中的 Socket
    except exceptions.CancelledError:
        sock.close()
    else:
        f.add_done_callback(loop)
```

当 `f.result()` 抛出 `ConnectionResetError`（`WinError 64`）时，会依次发生三件事：

1. `ConnectionResetError` 继承自 `OSError`，因此直接掉进 `except OSError as exc:`。
2. CPython 通过 `self.call_exception_handler(...)` 打印 `'Accept failed on a socket'` 警告。
3. 紧接着无条件执行 **`sock.close()`**，彻底销毁服务器的监听**文件描述符（File Descriptor，FD）**，且**不再调度下一次 `loop`**。

许多团队曾尝试通过 `loop.set_exception_handler(...)` 自定义异常处理器来“接住”错误，但**这完全无法保住 Socket**：`set_exception_handler` 只决定日志怎么打印，无法阻止紧接在后的 `sock.close()`，也无法让退出的 `loop` 重新挂上 `accept` 回调。

### 与 POSIX `SelectorEventLoop` 的差异及 Python `3.14+` 修复

在 Linux 或 macOS 上——或者在 `Lib/asyncio/selector_events.py` 的 `SelectorEventLoop` 中——CPython 早已将 `accept()` 期间的客户端重置视为正常网络噪声：`BaseSelectorEventLoop._accept_connection` 会明确捕获 **`ConnectionAbortedError`**（以及 `BlockingIOError`、`InterruptedError`）并直接忽略，让监听循环持续运转。

Windows 上的这项长期缺陷由 **CPython Issue `#93821`** 追踪（已于 2026 年 11 月 4 日关闭），并通过 **CPython PR `#161238`**（commit `f88565bcd0`）在 **Python `3.14+`** 正式修复：官方在 `except OSError:` 之前新增了 **`except (ConnectionResetError, ConnectionAbortedError):`**，改为调用 **`self.call_soon(loop)`** 重新启动 `IocpProactor.accept(sock)`，不再误杀监听 Socket。

> **受影响版本：** 只要你的线上环境仍运行 **Python `3.8` 至 `3.13`**，就依然暴露在 `WinError 64` 僵尸服务器的风险之中。

<figure class="mfig-frame"><img src="/images/asyncio-winerror-64-accept-failed/fig02-proactor-vs-selector-patch.svg" alt="对照图比较 Python 3.8-3.13 ProactorEventLoop 在 OSError 时关闭监听 Socket，与 SelectorEventLoop 及 Python 3.14 PR #161238 重新调度 accept 循环的控制流差异" width="960" height="500" loading="lazy" /><figcaption>FIG 02 // 控制流对照：Python 3.8–3.13 的 ProactorEventLoop 在遇到 ConnectionResetError 时会执行 sock.close()；而 SelectorEventLoop 与 Python 3.14+（PR #161238）则会重新挂载 accept 循环。</figcaption></figure>

---

## 3. 为什么在 IIS 后方“进程活着 ≠ 端口可连接”？

在 Windows 企业部署中，Python **ASGI（Asynchronous Server Gateway Interface，异步服务器网关接口）** 或 **WSGI（Web Server Gateway Interface，传统同步 Web 服务器网关接口）** 应用通常会挂在 **IIS** 后方，通过 **`HttpPlatformHandler`** 或 **ARR** 作为反向代理。

这套组合存在三个关键的监控盲区：

- **`HttpPlatformHandler` 只盯着子进程 `PID`，不检查 TCP Port。** 只要 `python.exe` 没有结束退出，IIS 就认定后端健康，不会主动回收或重启 Worker。
- **`WSAECONNREFUSED`（错误码 `10061`）会被转成 `502.3`。** 一旦 `sock.close()` 关闭了 `127.0.0.1:8000` 的监听端口，Windows 内核会立刻用 TCP `RST` 拒绝 IIS 送来的所有新 `SYN` 数据包（`WSAECONNREFUSED`），IIS 随即对外返回 **`HTTP 502.3 Bad Gateway`**（*“无法建立与服务器的连接”*）。
- **既有连接掩盖了故障真相。** 已经建立的 HTTP/1.1 Keep-Alive 长连接、WebSocket 通道与后台异步任务都能继续运作，CPU 与内存曲线看起来风平浪静，导致只看进程存活或资源使用率的监控告警全部亮绿灯，同时 100% 的新用户都无法登录。

---

## 4. 为什么本地永远复现不了：Uvicorn 的 `--reload` 与生产环境分歧

这个 Bug 最让人抓狂的地方，在于开发者在 Windows 本地跑 FastAPI 或 Starlette 几个月都完全没事，一上线就出事。关键原因就藏在 `uvicorn/loops/asyncio.py` 的事件循环工厂函数里：

```python
# uvicorn/loops/asyncio.py
def asyncio_loop_factory(use_subprocess: bool = False) -> Callable[[], asyncio.AbstractEventLoop]:
    if sys.platform == "win32" and not use_subprocess:
        return asyncio.ProactorEventLoop   # Production (no --reload)
    return asyncio.SelectorEventLoop       # Local dev (with --reload)
```

这里的 `Callable[[], asyncio.AbstractEventLoop]` 是 Python 类型标注，代表“无需传入参数、返回一个事件循环实例的可调用函数”；而 `use_subprocess` 则是 Uvicorn 用来判断服务器是否跑在子进程重载器（Reloader）底下的布尔标志。

- **本地开发（`--reload`）：** 加上 `--reload`（代码变更自动重启）会启动重载子进程并将 `use_subprocess` 设为 `True`，因此 Uvicorn 选用 **`asyncio.SelectorEventLoop`**，遇到断线客户端会自动略过并维持监听。
- **生产环境（`use_subprocess=False`）：** 在 IIS `HttpPlatformHandler` 下，我们以单一主进程启动 Uvicorn 且不会带 `--reload`，此时 `use_subprocess` 为 `False`，Uvicorn 会**直接返回 `asyncio.ProactorEventLoop`**——这甚至会直接绕过你在应用代码里调用的 `asyncio.set_event_loop_policy()`！

<div class="mfig-table-wrap">
<table>
<thead>
<tr>
<th>Windows 上的行为差异</th>
<th><code>ProactorEventLoop</code>（生产环境，无 <code>--reload</code>）</th>
<th><code>SelectorEventLoop</code>（本地开发，有 <code>--reload</code>）</th>
</tr>
</thead>
<tbody>
<tr>
<td><strong>遇到 accept 错误（<code>WinError 64</code>）</strong></td>
<td>直接把大门反锁（<code>sock.close()</code>）</td>
<td>略过断线的客户端并继续接客</td>
</tr>
<tr>
<td><strong>并发连接数上限</strong></td>
<td>几乎无上限（<code>IOCP</code>）</td>
<td>上限约 500（Windows 上 <code>FD_SETSIZE = 512</code>）</td>
</tr>
<tr>
<td><strong>启动外部子进程（<code>asyncio.create_subprocess_*</code>）</strong></td>
<td>支持（原生 Windows Pipe）</td>
<td>不支持（Windows 上会抛出 <code>NotImplementedError</code>）</td>
</tr>
</tbody>
</table>
</div>

**这正是为什么该缺陷在开发者的本地机器上永远无法复现，却只会在生产环境爆发的真正原因。**

---

## 5. 替代网络方案与架构缓解策略

如果你目前在 Windows 上运行 Python `3.8–3.13`，或正在规划更稳健的混合部署架构，建议优先评估改动最小的 Uvicorn 参数方案（**方案 A**），再按规模对比其余架构替代方案。

### 方案 A（推荐作为低风险立即上线解）：在 `web.config` 通过 `--loop` 切换为 `SelectorEventLoop`

新版 Uvicorn（例如 `0.36+` 与 `0.46`）在 `uvicorn/config.py` 的 `get_loop_factory` 中支持自定义 `--loop <module>:<function>` 参数，可接收任何无参数的 `Callable[[], asyncio.AbstractEventLoop]`。因为 Uvicorn 会直接调用你指定的工厂函数而不再走默认的 `asyncio_loop_factory()`，即使在 `use_subprocess=False` 的生产环境也能彻底覆盖掉 `ProactorEventLoop`。

在项目中建立一个极简的辅助函数：

```python
# app/loop.py
import asyncio


def selector_loop() -> asyncio.AbstractEventLoop:
    return asyncio.SelectorEventLoop()
```

接着只需修改 IIS **`web.config`**（IIS 用来配置 `HttpPlatformHandler` 启动参数的 XML 配置文件）中的一行启动参数：

```xml
<!-- web.config (httpPlatform arguments) -->
<httpPlatform processPath="C:\venv\Scripts\python.exe"
              arguments="-m uvicorn app.main:app --host 127.0.0.1 --port %HTTP_PLATFORM_PORT% --loop app.loop:selector_loop"
              stdoutLogEnabled="true"
              stdoutLogFile="C:\logs\uvicorn.log">
</httpPlatform>
```

*（若所使用的 Uvicorn 版本支持直接指定标准库类，也可写成 `--loop asyncio:SelectorEventLoop`。）*

这套做法具备三个显著优势：**代码改动极小**、**零新增外部依赖**、且**与本地 `--reload` 开发环境的循环行为完全一致**。不过仍需留意两个 Windows 限制：`SelectorEventLoop` 的同时开启 Socket 上限受制于 `FD_SETSIZE = 512`（约 500 条并发连接），且不支持通过 `asyncio.create_subprocess_exec()`（用于异步创建并读写子进程管道的 API）启动外部程序。

### Windows 网络架构方案完整对比

<div class="mfig-table-wrap">
<table>
<thead>
<tr>
<th>方案</th>
<th>核心机制</th>
<th>是否解决 <code>WinError 64</code></th>
<th>并发上限 / Windows 限制</th>
<th>适用场景</th>
</tr>
</thead>
<tbody>
<tr>
<td><strong>1. 升级至 Python 3.14+</strong></td>
<td>上游 CPython PR <code>#161238</code> 捕获 <code>(ConnectionResetError, ConnectionAbortedError)</code></td>
<td>是（原生修复）</td>
<td>需确认所有第三方库与 Wheel 支持 3.14+</td>
<td>可自由升级解释器的新项目</td>
</tr>
<tr>
<td><strong>2. Granian</strong></td>
<td>基于 Rust <strong>Tokio</strong> + <strong>Hyper</strong> 的 ASGI / WSGI / <strong>RSGI</strong> 服务器</td>
<td>是（绕过 Python accept 循环）</td>
<td>极少；由 Rust 接管监听 Socket 与事件循环</td>
<td>Windows 上的高吞吐 ASGI/RSGI 服务</td>
</tr>
<tr>
<td><strong>3. <code>winloop</code></strong></td>
<td>封装 <strong><code>libuv</code></strong>（Node.js 底层 C 事件循环）的 Windows 实现</td>
<td>是（取代 <code>ProactorEventLoop</code>）</td>
<td>调用 <code>winloop.install()</code> 即可替换；需验证 C 扩展兼容性</td>
<td>现有 <code>uvicorn</code> / <code>asyncio</code> 项目</td>
</tr>
<tr>
<td><strong>4. <code>--loop</code> / <code>WindowsSelectorEventLoopPolicy</code></strong></td>
<td>通过 <code>--loop app.loop:selector_loop</code> 将 Uvicorn 切回基于 <code>select()</code> 的 <code>SelectorEventLoop</code></td>
<td>是（避开 <code>AcceptEx</code>）</td>
<td>Windows 上限死锁 <strong><code>FD_SETSIZE = 512</code></strong> 个 Socket；不支持子进程 Pipe</td>
<td>低风险立即上线（&lt; 512 FDs）</td>
</tr>
<tr>
<td><strong>5. Waitress</strong></td>
<td>纯 Python 多线程 <strong>WSGI</strong> 服务器</td>
<td>是（同步阻塞 <code>accept()</code>）</td>
<td>仅支持 WSGI（无原生 async/WebSocket）；受限于线程池与 <strong>GIL</strong>（全局解释器锁，Global Interpreter Lock）</td>
<td>同步架构的 Flask / Django 服务</td>
</tr>
<tr>
<td><strong>6. Linux 容器 / WSL2（适用于 Linux 的 Windows 子系统 2）/ Linux VM</strong></td>
<td>在 Linux 内核原生 <strong><code>epoll</code></strong> 上跑 Python，前端接 IIS ARR / Nginx / Caddy</td>
<td>是（原生 POSIX <code>epoll</code>）</td>
<td>需额外维护 Docker、WSL2 或 Linux 虚拟机</td>
<td>企业级 Python 生产环境标准</td>
</tr>
<tr>
<td><strong>7. 防御性子类 + <code>/healthz</code> 主动探针</strong></td>
<td>覆写 <code>ProactorEventLoop._start_serving</code> 并搭配主动 TCP/HTTP 探测</td>
<td>是（应用层补丁）</td>
<td>依赖 3.8–3.13 的私有方法签名</td>
<td>暂时无法更换服务器的旧版 Windows 系统</td>
</tr>
</tbody>
</table>
</div>

### 关键方案的工程细节与取舍

1. **Granian（Rust `Tokio` 异步运行时 + `Hyper` HTTP 库）：** Granian 不让 Python 的 `asyncio` 触碰监听 Socket，而是交由 Rust 的 `Tokio` 运行时绑定端口并处理 `accept()`，再通过 ASGI、WSGI 或 **RSGI（Rust Server Gateway Interface，Rust 服务器网关接口）** 分派给 Python Worker。因为根本不会走到 `IocpProactor.accept`，`WinError 64` 无法杀死监听器。
2. **`winloop`（Windows 版 `libuv`）：** 如同 Linux/macOS 上的 `uvloop`，`winloop` 将 `libuv` 带到 Windows。只要在启动入口加上 `winloop.install()`，就能在 C 语言层直接妥善处理 `ERROR_NETNAME_DELETED` 等短暂断线。
3. **通过 `--loop` 切换 `SelectorEventLoop` 与 `WindowsSelectorEventLoopPolicy` 的差异（`FD_SETSIZE = 512` 陷阱）：** 请注意，当 Uvicorn 以 `use_subprocess=False` 运行时，在代码里调用 `asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())` **不会生效**，因为 `asyncio_loop_factory` 会直接返回 `asyncio.ProactorEventLoop`。请改用前述方案 A 的 `--loop app.loop:selector_loop`。两者虽都能避开 `IOCP` `AcceptEx`，但 Windows Winsock 的 `select()` 在编译期将 **`FD_SETSIZE`**（`select()` 可同时监听的文件描述符上限常量）写死为 **`512`**。一旦同时开启超过 512 个 Socket 就会直接抛出 `ValueError: too many file descriptors in select()`，且 Windows 上的 `SelectorEventLoop` **不支持** `asyncio.create_subprocess_exec()` 的子进程管道。
4. **防御性 `ProactorEventLoop` 子类（适用于 Python `3.8–3.13`）：** 若短期内无法升级至 `3.14+` 也无法替换 `uvicorn`，可以在自定义的 `ProactorEventLoop` 子类中防御性覆写 `_start_serving`，并务必搭配**主动 TCP / HTTP `/healthz` 健康探针**：

```python
import asyncio
import logging
import sys

logger = logging.getLogger("resilient_proactor")


class ResilientProactorEventLoop(asyncio.ProactorEventLoop):
    """适用于 Windows 上 Python 3.8-3.13 的防御性 ProactorEventLoop。

    防止 AcceptEx 期间的短暂 WinError 64（ConnectionResetError / ConnectionAbortedError）
    触发 sock.close() 而导致僵尸服务器。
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
        # Python 3.14+ 已通过 PR #161238 修复此问题，直接交还原生实现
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
                # 客户端在 AcceptEx 期间断线（例如 WinError 64）：
                # 保留监听 Socket 并重新挂载 accept 循环
                logger.warning("已忽略短暂的 accept 重置错误: %s", exc)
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

> **运维铁律：** 即使套用了防御性事件循环，也**绝对不要只靠 `PID` 存活检查**。请务必设置每 10–15 秒主动对 `127.0.0.1:8000` 发起 `GET /healthz` 或完整 TCP 连接测试的看门狗，一旦发现端口拒绝连接便立即回收重启 Worker。

<figure class="mfig-frame"><img src="/images/asyncio-winerror-64-accept-failed/fig03-windows-networking-alternatives.svg" alt="决策矩阵比较 Python 3.14+、Granian、winloop、WindowsSelectorEventLoopPolicy、Waitress、Linux/WSL2 epoll 与防御性 ProactorEventLoop 子类" width="960" height="540" loading="lazy" /><figcaption>FIG 03 // Windows Python Web 后端网络方案决策矩阵：比较各方案由谁接管 accept 循环、Socket 上限，以及能否根除 WinError 64 僵尸服务器故障。</figcaption></figure>

---

## 6. 工程启示

1. **进程活着 $\neq$ 端口正在接客：** 正常的 `PID`、平稳的 CPU 与内存使用率，甚至仍在运作的 WebSocket 流量，都无法证明监听 Socket 依然开启。健康检查必须真正穿透监听端口或 `/healthz`。
2. **I/O 循环的异常处理粒度至关重要：** 在 `accept()` 循环中把所有 `OSError` 一视同仁地当作致命错误，会让日常的客户端断线（`WinError 64`、`ECONNABORTED`）演变成永久性的拒绝服务故障。
3. **底层操作系统 I/O 语义会穿透高层抽象：** Windows `IOCP`（`AcceptEx` 完成回调）与 POSIX `epoll`（`accept()` 就绪通知）在半开重置时的行为截然不同。每当你在 Windows 上部署重度依赖 `asyncio` 的 Python 服务时，务必厘清是哪一层运行时真正持有监听 Socket，并实测客户端在握手途中断线的极端情境。

<p class="mfig-source-note"><span class="mfig-source-label">主要与参考链接</span> <a href="https://github.com/python/cpython/blob/main/Lib/asyncio/proactor_events.py" target="_blank" rel="noopener noreferrer">CPython Lib/asyncio/proactor_events.py</a> · <a href="https://github.com/python/cpython/blob/main/Lib/asyncio/windows_events.py" target="_blank" rel="noopener noreferrer">CPython Lib/asyncio/windows_events.py</a> · <a href="https://github.com/python/cpython/blob/main/Lib/asyncio/selector_events.py" target="_blank" rel="noopener noreferrer">CPython Lib/asyncio/selector_events.py</a> · <a href="https://github.com/python/cpython/issues/93821" target="_blank" rel="noopener noreferrer">CPython Issue #93821</a> · <a href="https://github.com/python/cpython/pull/161238" target="_blank" rel="noopener noreferrer">CPython PR #161238</a> · <a href="https://github.com/encode/uvicorn/blob/master/uvicorn/loops/asyncio.py" target="_blank" rel="noopener noreferrer">Uvicorn uvicorn/loops/asyncio.py</a> · <a href="https://github.com/encode/uvicorn/blob/master/uvicorn/config.py" target="_blank" rel="noopener noreferrer">Uvicorn uvicorn/config.py</a> · <a href="https://learn.microsoft.com/en-us/windows/win32/api/mswsock/nf-mswsock-acceptex" target="_blank" rel="noopener noreferrer">Microsoft Learn: AcceptEx</a> · <a href="https://learn.microsoft.com/en-us/windows/win32/debug/system-error-codes--0-499-" target="_blank" rel="noopener noreferrer">Microsoft Learn: ERROR_NETNAME_DELETED</a> · <a href="https://learn.microsoft.com/en-us/iis/extensions/configuring-application-request-routing-arr/troubleshooting-5023-bad-gateway" target="_blank" rel="noopener noreferrer">Microsoft Learn: IIS ARR 502.3 Bad Gateway</a> · <a href="https://github.com/emmett-framework/granian" target="_blank" rel="noopener noreferrer">Granian (Rust Tokio ASGI/WSGI/RSGI)</a> · <a href="https://github.com/Vizonex/Winloop" target="_blank" rel="noopener noreferrer">winloop (libuv for Windows)</a> · <a href="https://docs.pylonsproject.org/projects/waitress/en/stable/" target="_blank" rel="noopener noreferrer">Waitress WSGI Server</a></p>
