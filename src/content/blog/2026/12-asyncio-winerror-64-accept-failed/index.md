---
title: "The Zombie Server: How WinError 64 Silently Kills Python asyncio on Windows"
description: "Why a Python asyncio backend behind IIS suddenly returns HTTP 502.3 Bad Gateway while its PID stays alive, how ProactorEventLoop.sock.close() turns WinError 64 (ERROR_NETNAME_DELETED) into a zombie server, and how to fix it across Python 3.8–3.14+."
pubDate: 2026-12-17T04:39:48+01:00
category: "Engineering"
tags: ["Python", "asyncio", "Windows", "IIS", "Networking", "CPython", "Debugging", "Architecture"]
keywords: ["Python asyncio WinError 64", "Accept failed on a socket", "ProactorEventLoop sock.close", "IIS 502.3 Bad Gateway", "ERROR_NETNAME_DELETED", "CPython #93821", "PR #161238", "Granian Tokio", "winloop libuv", "WindowsSelectorEventLoopPolicy", "WSAECONNREFUSED 10061", "AcceptEx IOCP", "uvicorn asyncio_loop_factory", "uvicorn --loop selector_loop"]
featured: false
author: "Alex.Hsiao"
readTime: "12 min read"
cardImage: "./cover.webp"
cardImageAlt: "Editorial diagram illustrating Python asyncio WinError 64 closing the listening socket on Windows while the process PID stays alive behind IIS, resulting in HTTP 502.3 Bad Gateway"
---

At 2:14 PM on a Tuesday, every new user hitting your Python web service behind **Internet Information Services (IIS)** on Windows starts receiving **`HTTP 502.3 Bad Gateway`**. You remote into the server expecting a crashed process, an out-of-memory kill, or a deadlocked worker. Instead, Task Manager shows `python.exe` sitting calmly at normal memory usage, existing WebSocket or long-running requests are still finishing without error, and the only clue in `stderr` is a single, deceptively mild warning: **`Accept failed on a socket`** paired with **`[WinError 64] The specified network name is no longer available`**.

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://github.com/python/cpython/blob/main/Lib/asyncio/proactor_events.py" target="_blank" rel="noopener noreferrer">CPython Lib/asyncio/proactor_events.py</a> · <a href="https://github.com/python/cpython/blob/main/Lib/asyncio/windows_events.py" target="_blank" rel="noopener noreferrer">CPython Lib/asyncio/windows_events.py</a> · <a href="https://github.com/python/cpython/issues/93821" target="_blank" rel="noopener noreferrer">CPython Issue #93821: ProactorEventLoop closes server socket on WinError 64</a> · <a href="https://github.com/python/cpython/pull/161238" target="_blank" rel="noopener noreferrer">CPython PR #161238 (f88565bcd0)</a> · <a href="https://github.com/encode/uvicorn/blob/master/uvicorn/loops/asyncio.py" target="_blank" rel="noopener noreferrer">Uvicorn uvicorn/loops/asyncio.py</a> · <a href="https://github.com/encode/uvicorn/blob/master/uvicorn/config.py" target="_blank" rel="noopener noreferrer">Uvicorn uvicorn/config.py</a> · <a href="https://learn.microsoft.com/en-us/windows/win32/api/mswsock/nf-mswsock-acceptex" target="_blank" rel="noopener noreferrer">Microsoft Learn: AcceptEx function</a> · <a href="https://learn.microsoft.com/en-us/windows/win32/debug/system-error-codes--0-499-" target="_blank" rel="noopener noreferrer">Microsoft Learn: System Error Codes (ERROR_NETNAME_DELETED)</a> · <a href="https://learn.microsoft.com/en-us/iis/extensions/configuring-application-request-routing-arr/troubleshooting-5023-bad-gateway" target="_blank" rel="noopener noreferrer">Microsoft Learn: Troubleshooting 502.3 Bad Gateway in IIS ARR</a></p>

What happened is not a crash—it is a **zombie server**. The Python process is alive, its event loop is still ticking, and already-accepted connections continue running, yet the listening **Transmission Control Protocol (TCP)** port has been permanently closed from inside CPython's (Python's official reference implementation) own Windows networking loop.

---

## 1. The Restaurant Analogy: Why the Door Locks While the Kitchen Stays Open

To see why this failure mode is so disorienting in production, imagine your backend service as a busy restaurant:

- **The Front Door (Listening TCP Port, e.g., `127.0.0.1:8000`):** The single entry point where new guests arrive.
- **The Receptionist (`asyncio` Accept Loop, Python's built-in asynchronous I/O framework):** Stands at the front door, greets incoming guests, and hands each one off to a table.
- **The IIS Greeter (`HttpPlatformHandler`, IIS's native process-hosting module / Application Request Routing (`ARR`)):** Stands outside on the street, checks whether the restaurant's manager (**Process Identifier (`PID`)**) is still in the building, and directs customers toward the Front Door.
- **An Impatient Guest (`WinError 64` / `ERROR_NETNAME_DELETED`):** Walks up to the Front Door, rings the bell, and sprints away before the Receptionist even finishes opening the latch (a client or health-probe disconnecting mid-handshake).
- **Locking the Door (`sock.close()`):** Because CPython's Windows Receptionist treats any unexpected error at the door as fatal, the Receptionist panics, **deadbolts the Front Door from the inside**, and walks away from the podium.
- **The Kitchen Stays Open (Existing `IOCP` — Windows Input/Output Completion Ports — Connections):** Chefs and waiters inside the dining room are unaffected. Guests who were already seated before the door was locked still receive their meals normally.
- **The Greeter Never Calls Repair (`HTTP 502.3`):** The IIS Greeter outside only checks if the manager's `PID` is still breathing. Seeing the `PID` alive, IIS keeps sending new customers to the locked Front Door, bounces off the deadbolt (`WSAECONNREFUSED` — Windows Socket "Connection Refused", error `10061`), and hands every new visitor an **`HTTP 502.3 Bad Gateway`** slip.

This is why simple process supervisors and naive restarts fail to catch the outage: **a live process does not guarantee an open listening socket**.

<figure class="mfig-frame"><img src="/images/asyncio-winerror-64-accept-failed/fig01-winerror64-zombie-server.svg" alt="Sequence diagram showing how a transient WinError 64 client disconnect triggers sock.close() in CPython ProactorEventLoop while existing IOCP connections keep running and IIS returns HTTP 502.3" width="960" height="540" loading="eager" /><figcaption>FIG 01 // The Zombie Server sequence: a single transient WinError 64 during AcceptEx causes ProactorEventLoop to call sock.close(), killing new traffic while the process PID remains alive behind IIS.</figcaption></figure>

---

## 2. Root Cause in CPython Source: `AcceptEx`, `WinError 64`, and `sock.close()`

On Windows, Python `3.8` changed the default `asyncio` event loop policy from `SelectorEventLoop` to **`ProactorEventLoop`**. Instead of polling readiness with **POSIX** (*Portable Operating System Interface*, used by Linux/macOS) `select()`, `ProactorEventLoop` uses Windows **Input/Output Completion Ports (`IOCP`)**—an asynchronous, completion-based kernel I/O model.

### How `AcceptEx` Surfaces `WinError 64`

When an `asyncio` server (such as `uvicorn`, `hypercorn`, or `aiohttp`) listens on Windows under `ProactorEventLoop`, CPython delegates socket acceptance to `Lib/asyncio/windows_events.py`:

1. `IocpProactor.accept(listener)` allocates an overlapped structure and calls the Win32 **`AcceptEx`** function—an asynchronous Windows Sockets (`Winsock`) API that accepts a new connection, returns local/remote addresses, and optionally receives the first data block in one kernel operation.
2. Suppose a client sends a TCP **`SYN`** (synchronize) packet, a load balancer cancels a probe, or a browser tab closes abruptly and sends a TCP **`RST`** (reset) packet *while `AcceptEx` is still completing in the kernel*.
3. Windows completes the overlapped operation with system error code **`64` (`ERROR_NETNAME_DELETED`)**—documented as *"The specified network name is no longer available."*
4. In `finish_accept()`, CPython inspects the Win32 error and translates `WinError 64` into Python's **`ConnectionResetError`** (which inherits from **`OSError`**).

### The Fatal `except OSError:` Block in `proactor_events.py`

The bug lives one layer up in `Lib/asyncio/proactor_events.py` inside `BaseProactorEventLoop._start_serving`. In Python `3.8` through `3.13`, the accept loop's callback looks conceptually like this:

```python
# Lib/asyncio/proactor_events.py (Python 3.8 – 3.13 behavior)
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
            sock.close()  # <-- PERMANENTLY CLOSES THE LISTENING SOCKET
    except exceptions.CancelledError:
        sock.close()
    else:
        f.add_done_callback(loop)
```

Look closely at what happens when `f.result()` raises `ConnectionResetError` (`WinError 64`):

1. `ConnectionResetError` is a subclass of `OSError`, so it enters `except OSError as exc:`.
2. CPython logs `'Accept failed on a socket'` via `self.call_exception_handler(...)`.
3. Immediately afterward, it executes **`sock.close()`**—destroying the server's listening **File Descriptor (`FD`)**—and **never schedules `loop` again**.

Even worse, if you install a custom `loop.set_exception_handler(...)` thinking you can "handle" the error, **it does not save the socket**. The exception handler only controls how the message is logged; `sock.close()` still runs unconditionally right after it, and the accept loop still exits.

### Contrast with POSIX `SelectorEventLoop` and the Python `3.14+` Fix

On Linux and macOS—or when using `SelectorEventLoop` (`Lib/asyncio/selector_events.py`)—CPython has long treated transient client resets during `accept()` as routine network noise. In `BaseSelectorEventLoop._accept_connection`, errors like **`ConnectionAbortedError`** (and `BlockingIOError` / `InterruptedError`) are explicitly caught and ignored so the server keeps accepting future connections.

This discrepancy on Windows was tracked in **CPython Issue `#93821`** (closed on November 4, 2026) and resolved in **CPython PR `#161238`** (commit `f88565bcd0`) for **Python `3.14+`**. The upstream patch adds an explicit handler before `except OSError:` for **`(ConnectionResetError, ConnectionAbortedError)`** that calls **`self.call_soon(loop)`** instead of `sock.close()`, keeping the listening socket open and re-arming `IocpProactor.accept(sock)`.

> **Version Matrix:** Python **`3.8` through `3.13`** remain vulnerable to the `WinError 64` zombie-server failure unless mitigated at the application, event-loop, or server-runtime layer.

<figure class="mfig-frame"><img src="/images/asyncio-winerror-64-accept-failed/fig02-proactor-vs-selector-patch.svg" alt="Side-by-side comparison of CPython 3.8-3.13 ProactorEventLoop closing the listening socket on OSError versus SelectorEventLoop and Python 3.14 PR #161238 re-arming the accept loop" width="960" height="500" loading="lazy" /><figcaption>FIG 02 // Control-flow comparison: Python 3.8–3.13 ProactorEventLoop executes sock.close() on ConnectionResetError, whereas SelectorEventLoop and Python 3.14+ (PR #161238) re-arm the accept loop.</figcaption></figure>

---

## 3. Why "Process Alive != Port Accepting" Behind IIS

In Windows production deployments, Python ASGI (**Asynchronous Server Gateway Interface**) or WSGI (**Web Server Gateway Interface**) apps typically sit behind **IIS** using either **`HttpPlatformHandler`** or **Application Request Routing (`ARR`)** as a reverse proxy.

Both setups share a critical observability blind spot:

- **`HttpPlatformHandler` monitors the child `PID`, not the TCP port.** As long as `python.exe` has not exited, IIS assumes the worker is healthy and refuses to recycle it.
- **Connection refused (`WSAECONNREFUSED`, error `10061`) looks like a transient upstream failure to ARR.** When `sock.close()` tears down the listening socket on `127.0.0.1:8000`, the OS kernel immediately rejects every new `SYN` packet from IIS with `RST` (`WSAECONNREFUSED`). IIS translates that into **`HTTP 502.3 Bad Gateway`** (*"A connection with the server could not be established"*).
- **Existing connections mask the outage.** Active HTTP/1.1 keep-alive streams, WebSockets, and background `asyncio` tasks keep running on their already-accepted sockets. CPU and memory graphs look completely normal, so infrastructure alerts based solely on process uptime or resource usage stay green while 100% of new users are locked out.

---

## 4. Why It Never Reproduces Locally: Uvicorn's `--reload` vs. Production Split

One of the most maddening parts of this bug is that developers test their FastAPI or Starlette app locally on Windows for months without ever seeing `WinError 64` kill the server. The reason sits inside `uvicorn/loops/asyncio.py`:

```python
# uvicorn/loops/asyncio.py
def asyncio_loop_factory(use_subprocess: bool = False) -> Callable[[], asyncio.AbstractEventLoop]:
    if sys.platform == "win32" and not use_subprocess:
        return asyncio.ProactorEventLoop   # Production (no --reload)
    return asyncio.SelectorEventLoop       # Local dev (with --reload)
```

Here, `Callable[[], asyncio.AbstractEventLoop]` is a Python type annotation for a zero-argument factory function that returns an event-loop instance, and `use_subprocess` is Uvicorn's internal flag indicating whether the server is running under a supervisor or reloader subprocess.

- **Local development (`--reload`):** Passing `--reload` (auto-restart on file changes) spawns a reloader subprocess and sets `use_subprocess=True`. Uvicorn therefore returns **`asyncio.SelectorEventLoop`**, which silently skips aborted clients and keeps the listening socket open.
- **Production (`use_subprocess=False`):** Under IIS `HttpPlatformHandler`, you run Uvicorn in single-process production mode without `--reload`. `use_subprocess` is `False`, so Uvicorn returns **`asyncio.ProactorEventLoop` directly**—completely bypassing any `asyncio.set_event_loop_policy()` you might have called in application code!

<div class="mfig-table-wrap">
<table>
<thead>
<tr>
<th>Behavior on Windows</th>
<th><code>ProactorEventLoop</code> (Production, no <code>--reload</code>)</th>
<th><code>SelectorEventLoop</code> (Local Dev, with <code>--reload</code>)</th>
</tr>
</thead>
<tbody>
<tr>
<td><strong>On accept error (<code>WinError 64</code>)</strong></td>
<td>Locks the front door (<code>sock.close()</code>)</td>
<td>Skips the dropped client and keeps accepting</td>
</tr>
<tr>
<td><strong>Concurrent connection limit</strong></td>
<td>Virtually unlimited (<code>IOCP</code>)</td>
<td>Capped at ~500 (<code>FD_SETSIZE = 512</code> on Windows)</td>
</tr>
<tr>
<td><strong>Spawning subprocesses (<code>asyncio.create_subprocess_*</code>)</strong></td>
<td>Yes (native Windows pipe support)</td>
<td>No (<code>NotImplementedError</code> on Windows)</td>
</tr>
</tbody>
</table>
</div>

**This is why the defect never reproduces on a developer's local machine and only strikes in production.**

---

## 5. Alternative Networking Solutions & Architectural Mitigations

If you are running Python `3.8–3.13` on Windows—or designing a resilient Windows/hybrid deployment—start with the minimal-change Uvicorn fix (**Option A**) and weigh the broader architectural alternatives below.

### Option A (Recommended for Immediate, Low-Risk Rollout): Switch to `SelectorEventLoop` via `--loop` in `web.config`

Starting in modern Uvicorn releases (such as `0.36+` and `0.46`), `get_loop_factory` in `uvicorn/config.py` accepts a custom `--loop <module>:<function>` target—any zero-argument `Callable[[], asyncio.AbstractEventLoop]` that returns an event loop. Because Uvicorn invokes this factory *instead* of `asyncio_loop_factory()`, it overrides the `ProactorEventLoop` default reliably without touching `asyncio.set_event_loop_policy()`.

Create a tiny helper module in your application:

```python
# app/loop.py
import asyncio


def selector_loop() -> asyncio.AbstractEventLoop:
    return asyncio.SelectorEventLoop()
```

Then update a single line in your IIS **`web.config`** (IIS's XML configuration file for `HttpPlatformHandler` process arguments):

```xml
<!-- web.config (httpPlatform arguments) -->
<httpPlatform processPath="C:\venv\Scripts\python.exe"
              arguments="-m uvicorn app.main:app --host 127.0.0.1 --port %HTTP_PLATFORM_PORT% --loop app.loop:selector_loop"
              stdoutLogEnabled="true"
              stdoutLogFile="C:\logs\uvicorn.log">
</httpPlatform>
```

*(Alternatively, `--loop asyncio:SelectorEventLoop` points directly to the standard library class if your Uvicorn build supports class targets without a wrapper function.)*

This gives you three immediate wins: **minimal diff**, **zero new dependencies**, and **identical event-loop behavior to local `--reload` development**. Keep its two Windows trade-offs in mind: `SelectorEventLoop` is capped at `FD_SETSIZE = 512` (~500 simultaneous sockets) and does not support `asyncio.create_subprocess_exec()` (the async API for spawning child processes with piped I/O).

### Full Comparison of Windows Networking Options

<div class="mfig-table-wrap">
<table>
<thead>
<tr>
<th>Solution</th>
<th>Core Mechanism</th>
<th>Fixes <code>WinError 64</code>?</th>
<th>Concurrency / Windows Constraints</th>
<th>Best Fit</th>
</tr>
</thead>
<tbody>
<tr>
<td><strong>1. Python 3.14+ Upgrade</strong></td>
<td>Upstream CPython PR <code>#161238</code> catches <code>(ConnectionResetError, ConnectionAbortedError)</code></td>
<td>Yes (native)</td>
<td>Requires full dependency &amp; wheel compatibility on 3.14+</td>
<td>Greenfield or actively upgraded stacks</td>
</tr>
<tr>
<td><strong>2. Granian</strong></td>
<td>Rust <strong>Tokio</strong> + <strong>Hyper</strong> HTTP/ASGI/WSGI/<strong>RSGI</strong> server</td>
<td>Yes (bypasses Python accept loop)</td>
<td>Minimal; Rust owns the listening socket and <code>IOCP</code>/<code>mio</code> loop</td>
<td>High-throughput ASGI/RSGI on Windows</td>
</tr>
<tr>
<td><strong>3. <code>winloop</code></strong></td>
<td>Cython wrapper around <strong><code>libuv</code></strong> (Node.js's C event loop)</td>
<td>Yes (replaces <code>ProactorEventLoop</code>)</td>
<td>Drop-in <code>winloop.install()</code>; verify third-party C-extension compatibility</td>
<td>Existing <code>uvicorn</code> / <code>asyncio</code> apps on Windows</td>
</tr>
<tr>
<td><strong>4. <code>--loop</code> / <code>WindowsSelectorEventLoopPolicy</code></strong></td>
<td>Switches Uvicorn to <code>select()</code>-based <code>SelectorEventLoop</code> via <code>--loop app.loop:selector_loop</code></td>
<td>Yes (avoids <code>AcceptEx</code>)</td>
<td>Hard cap of <strong><code>FD_SETSIZE = 512</code></strong> sockets on Windows; no <code>asyncio</code> subprocess pipes</td>
<td>Immediate low-risk rollout (&lt; 512 FDs)</td>
</tr>
<tr>
<td><strong>5. Waitress</strong></td>
<td>Pure-Python multi-threaded <strong>WSGI</strong> server</td>
<td>Yes (synchronous <code>accept()</code>)</td>
<td>WSGI only (no native async/WebSockets); bounded by thread pool &amp; <strong>GIL</strong> (Global Interpreter Lock)</td>
<td>Synchronous Flask / Django apps on Windows</td>
</tr>
<tr>
<td><strong>6. Linux Containers / WSL2 (Windows Subsystem for Linux 2) / Linux VM</strong></td>
<td>Runs Python on Linux kernel <strong><code>epoll</code></strong> (Linux's scalable I/O event notification mechanism) behind IIS ARR / Nginx / Caddy</td>
<td>Yes (native POSIX <code>epoll</code>)</td>
<td>Requires Docker Desktop, WSL2, or a Linux VM host alongside IIS</td>
<td>Enterprise standard for production Python</td>
</tr>
<tr>
<td><strong>7. Defensive <code>ProactorEventLoop</code> + <code>/healthz</code></strong></td>
<td>Subclasses <code>ProactorEventLoop._start_serving</code> + active TCP/HTTP probes</td>
<td>Yes (app-level patch)</td>
<td>Relies on private CPython method signature across 3.8–3.13</td>
<td>Legacy Windows 3.8–3.13 that cannot swap servers</td>
</tr>
</tbody>
</table>
</div>

### Deep Dive on the Key Trade-Offs

1. **Granian (Rust `Tokio` async runtime + `Hyper` HTTP library):** Granian binds and accepts TCP connections inside Rust's `Tokio` runtime instead of letting Python's `asyncio` manage the listening socket, and dispatches requests to Python workers over ASGI, WSGI, or **RSGI** (*Rust Server Gateway Interface*). Because CPython's `IocpProactor.accept` is never on the accept path, `WinError 64` cannot kill the listener.
2. **`winloop` (`libuv` for Windows):** Just as `uvloop` replaces `asyncio`'s event loop on Linux/macOS, `winloop` brings `libuv` to Windows. Calling `winloop.install()` at startup replaces `ProactorEventLoop` with a `libuv`-backed loop that handles transient `ERROR_NETNAME_DELETED` disconnects cleanly at the C layer.
3. **`SelectorEventLoop` via `--loop` vs. `WindowsSelectorEventLoopPolicy` (`FD_SETSIZE = 512` Trap):** Note that calling `asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())` inside your app is **ignored** when Uvicorn runs with `use_subprocess=False`, because `asyncio_loop_factory` returns `asyncio.ProactorEventLoop` directly. Use `--loop app.loop:selector_loop` (Option A above) instead. Both avoid `IOCP` `AcceptEx`, but Windows Winsock's `select()` is compiled with **`FD_SETSIZE`** (the compile-time limit on monitored file descriptors) fixed at **`512`**. Exceeding 512 simultaneous open sockets raises `ValueError: too many file descriptors in select()`, and `SelectorEventLoop` on Windows does **not** support `asyncio.create_subprocess_exec()` pipes.
4. **Defensive `ProactorEventLoop` Subclassing (for Python `3.8–3.13`):** When you cannot upgrade to Python `3.14+` or swap out `uvicorn`, you can patch `_start_serving` defensively in a custom `ProactorEventLoop` subclass—and pair it with an **active TCP/HTTP `/healthz` probe** so IIS or your service manager detects a closed port immediately rather than trusting `PID` liveness.

```python
import asyncio
import logging
import sys

logger = logging.getLogger("resilient_proactor")


class ResilientProactorEventLoop(asyncio.ProactorEventLoop):
    """Defensive ProactorEventLoop for Python 3.8-3.13 on Windows.

    Prevents transient WinError 64 (ConnectionResetError / ConnectionAbortedError)
    during AcceptEx from triggering sock.close() and creating a zombie server.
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
        # Delegate to CPython's implementation when running on Python 3.14+,
        # where PR #161238 already handles transient accept resets safely.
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
                # Client disconnected mid-AcceptEx (e.g. WinError 64):
                # keep the listening socket open and re-arm the accept loop.
                logger.warning("Transient accept reset ignored: %s", exc)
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

> **Operational Rule:** Even with a patched loop, **never rely on `PID` checks alone**. Configure an external or local watchdog to probe `GET /healthz` (or perform a full TCP connect to `127.0.0.1:8000`) every 10–15 seconds and recycle the worker if the port stops accepting connections.

<figure class="mfig-frame"><img src="/images/asyncio-winerror-64-accept-failed/fig03-windows-networking-alternatives.svg" alt="Decision matrix comparing Python 3.14+, Granian, winloop, WindowsSelectorEventLoopPolicy, Waitress, Linux/WSL2 epoll, and defensive ProactorEventLoop subclassing" width="960" height="540" loading="lazy" /><figcaption>FIG 03 // Decision matrix for Python web backends on Windows: comparing where each runtime owns the accept loop, its socket ceiling, and whether it eliminates the WinError 64 zombie-server failure.</figcaption></figure>

---

## 6. Engineering Takeaways

1. **Process alive $\neq$ port accepting:** A healthy `PID`, normal CPU/memory metrics, and even active WebSocket traffic tell you nothing about whether a server's listening socket is still open. Always probe the listening port or `/healthz` endpoint directly.
2. **Error-handling granularity in I/O loops matters:** Treating every `OSError` in an accept loop as fatal turns routine client disconnects (`WinError 64`, `ECONNABORTED`) into a permanent denial of service.
3. **OS I/O semantics leak through high-level abstractions:** Windows `IOCP` (`AcceptEx` completion callbacks) and POSIX `epoll` (`accept()` readiness) fail in subtly different ways under half-open resets. Whenever you deploy an `asyncio`-heavy Python service on Windows, verify which runtime owns the listening socket—and test what happens when clients abort mid-handshake.

<p class="mfig-source-note"><strong>Primary &amp; Reference Links:</strong> <a href="https://github.com/python/cpython/blob/main/Lib/asyncio/proactor_events.py" target="_blank" rel="noopener noreferrer">CPython Lib/asyncio/proactor_events.py</a> · <a href="https://github.com/python/cpython/blob/main/Lib/asyncio/windows_events.py" target="_blank" rel="noopener noreferrer">CPython Lib/asyncio/windows_events.py</a> · <a href="https://github.com/python/cpython/blob/main/Lib/asyncio/selector_events.py" target="_blank" rel="noopener noreferrer">CPython Lib/asyncio/selector_events.py</a> · <a href="https://github.com/python/cpython/issues/93821" target="_blank" rel="noopener noreferrer">CPython Issue #93821</a> · <a href="https://github.com/python/cpython/pull/161238" target="_blank" rel="noopener noreferrer">CPython PR #161238</a> · <a href="https://github.com/encode/uvicorn/blob/master/uvicorn/loops/asyncio.py" target="_blank" rel="noopener noreferrer">Uvicorn uvicorn/loops/asyncio.py</a> · <a href="https://github.com/encode/uvicorn/blob/master/uvicorn/config.py" target="_blank" rel="noopener noreferrer">Uvicorn uvicorn/config.py</a> · <a href="https://learn.microsoft.com/en-us/windows/win32/api/mswsock/nf-mswsock-acceptex" target="_blank" rel="noopener noreferrer">Microsoft Learn: AcceptEx</a> · <a href="https://learn.microsoft.com/en-us/windows/win32/debug/system-error-codes--0-499-" target="_blank" rel="noopener noreferrer">Microsoft Learn: ERROR_NETNAME_DELETED</a> · <a href="https://learn.microsoft.com/en-us/iis/extensions/configuring-application-request-routing-arr/troubleshooting-5023-bad-gateway" target="_blank" rel="noopener noreferrer">Microsoft Learn: IIS ARR 502.3 Bad Gateway</a> · <a href="https://github.com/emmett-framework/granian" target="_blank" rel="noopener noreferrer">Granian (Rust Tokio ASGI/WSGI/RSGI)</a> · <a href="https://github.com/Vizonex/Winloop" target="_blank" rel="noopener noreferrer">winloop (libuv for Windows)</a> · <a href="https://docs.pylonsproject.org/projects/waitress/en/stable/" target="_blank" rel="noopener noreferrer">Waitress WSGI Server</a></p>
