---
title: "Granian 深度解析：基于 Rust 的 Python HTTP 服务器（RSGI、ASGI、WSGI 与基准测试）"
description: "全面剖析 Granian 的 Rust 核心架构与实战配置：Tokio、Hyper、rustls 与 PyO3 如何驱动 RSGI 2.0、ASGI/3 与 WSGI 工作负载，并附上 2026 官方基准测试、Free-threaded Python 3.14 扩展性与 CLI／Python API 示例。"
pubDate: 2026-12-17T22:55:00+01:00
category: "Backend"
tags: ["Granian", "Python", "Rust", "RSGI", "ASGI", "WSGI", "PyO3", "Tokio", "Hyper", "性能优化"]
keywords: ["Granian", "Rust HTTP Server", "Python Web Server", "RSGI", "ASGI", "WSGI", "PyO3", "Tokio", "Hyper", "rustls", "uvloop", "Free-threaded Python", "Python 3.14", "Uvicorn", "Gunicorn", "Hypercorn", "Benchmarks"]
featured: false
author: "Alex.Hsiao"
readTime: "15 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "Granian Rust Python HTTP 服务器深度解析封面，呈现 Tokio、Hyper、PyO3 与 RSGI/ASGI/WSGI 高吞吐架构"
---

十多年来，在生产环境部署 Python Web 应用通常意味着必须在 Python 管理的 Socket 事件循环前端再叠加一层反向代理——例如 Gunicorn、uWSGI 或 Uvicorn——而在这些架构中，HTTP 解析、传输层安全性（Transport Layer Security，简称 `TLS`）握手与连接调度，依然会在 Python 进程内部与应用逻辑争夺计算资源。**Granian**（`emmett-framework/granian`，采用 BSD-3-Clause 许可证，由 Emmett Framework 生态作者 Giovanni Barillari 创建）彻底翻转了这一架构：它是一套**原生以 Rust 编写的 Python HTTP 服务器**，底层基于 **Tokio**（异步 Rust 运行时）、**Hyper**（高性能 Rust HTTP 引擎）与 **rustls**（内存安全的 TLS 库），并通过 **PyO3**（Rust 与 Python 之间的桥接框架）直接连接至 Python。

<p class="mfig-source-note"><strong>原始资料来源：</strong> <a href="https://github.com/emmett-framework/granian" target="_blank" rel="noopener noreferrer">emmett-framework/granian (GitHub Repository)</a> · <a href="https://github.com/emmett-framework/granian/releases/tag/v2.8.10" target="_blank" rel="noopener noreferrer">Granian v2.8.10 Release Notes</a> · <a href="https://pypi.org/project/granian/" target="_blank" rel="noopener noreferrer">Granian on PyPI</a> · <a href="https://github.com/emmett-framework/granian/blob/master/docs/spec/RSGI.md" target="_blank" rel="noopener noreferrer">RSGI Specification (v2.0)</a> · <a href="https://github.com/emmett-framework/granian/blob/master/benchmarks/vs.md" target="_blank" rel="noopener noreferrer">Official Server Benchmarks (vs.md)</a> · <a href="https://github.com/emmett-framework/granian/blob/master/benchmarks/README.md" target="_blank" rel="noopener noreferrer">Benchmark Methodology (README.md)</a> · <a href="https://github.com/emmett-framework/granian/blob/master/benchmarks/concurrency.md" target="_blank" rel="noopener noreferrer">GIL &amp; Free-threaded Scaling (concurrency.md)</a> · <a href="https://emmett.sh" target="_blank" rel="noopener noreferrer">Emmett Framework</a></p>

通过将 Socket I/O、HTTP/1.1 与 HTTP/2（支持多路复用二进制传输的 HTTP 协议）帧处理、静态文件传输与 TLS 终止全部下沉至已编译的 Rust 线程——并以单一软件包同时支持 Python 三大网关接口：**RSGI**（Rust Server Gateway Interface）、**ASGI**（Asynchronous Server Gateway Interface）与 **WSGI**（Web Server Gateway Interface）——Granian 消除了层层叠加的 Python 端额外开销，同时能够作为 FastAPI、Starlette、Litestar、Django 与 Flask 现有部署的平滑替代方案。

<figure class="mfig-frame"><img src="/images/granian-rust-server/granian-official-banner.avif" alt="Granian 官方项目横幅，展示基于 Rust 驱动的 Python HTTP 服务器品牌视觉" width="1067" height="600" loading="eager" /><figcaption>FIG 01 // Granian：单一基于 Rust 驱动的 HTTP 服务器，同时支持 RSGI、ASGI/3 与 WSGI 应用。来源：emmett-framework/granian。</figcaption></figure>

---

## 1. 为什么需要 Granian：将网络平面移出 Python

传统 Python Web 服务器存在一个结构性瓶颈：即使底层封装了 `httptools` 或 `libuv` 等 C 语言库，HTTP 状态机、请求／响应字典对象的分配（Allocation），以及**背压（Backpressure，在工作进程饱和时限制或减缓新请求涌入的流量控制机制）**记账逻辑，仍然必须在 Python 中执行，或者针对每个请求头与数据块反复跨越 C-API 边界。

Granian 围绕四个核心目标设计：

1. **统一的 Rust 网络平面**：在无需额外 Python 监控进程（Supervisor）的情况下，由 Rust 原生处理 HTTP/1.1、HTTP/2（Granian 的设计路线图提及“and eventually 3”即基于 QUIC 的 **HTTP/3**，但当前 `--http` 参数支持 `auto`、`1` 与 `2`，尚未支持 HTTP/3）、**WebSockets**（建立在单一 TCP 连接上的全双工长连接通信协议）与 TLS。
2. **单一服务器横跨三大 Python 网关接口协议**：
   - **WSGI（Web Server Gateway Interface）**：同步的 PEP 3333 标准，广泛用于 Flask、Django（同步模式）与 Pyramid。
   - **ASGI（Asynchronous Server Gateway Interface）**：异步标准（ASGI/3），用于 FastAPI、Starlette、Litestar 与 Django（异步模式）。
   - **RSGI（Rust Server Gateway Interface）**：Granian 专为减少对象分配与**外部函数接口（Foreign Function Interface，简称 `FFI`，跨语言调用边界）**往返开销而设计的自有协议（当前为 **RSGI v2.0**）。
3. **可预测的尾端延迟（`p99`，第 99 百分位延迟）**：通过原生背压流量控制机制，在请求涌入 Python 事件循环或线程池之前即限制并发上限。
4. **对 Free-threaded Python 的一线支持**：完整支持标准**全局解释器锁（Global Interpreter Lock，简称 `GIL`，同一时间仅允许单个线程执行 Python 字节码的互斥锁）**构建，以及 **Free-threaded Python**（PEP 703 无 GIL 构建，例如 Python 3.14t，可实现真正的多线程并行）的多进程与多线程扩展。

> **延伸阅读：** 如果你想微调 Granian ASGI 或 RSGI 工作进程底层的 Python 事件循环，请参阅我们的 [uvloop 内部原理与 libuv 集成深度解析](/zh-hans/blog/2026/12-python-uvloop/) 以及 [Granian + uvloop 生产环境配置指南](/zh-hans/blog/2026/12-granian-uvloop-setup/)。

---

## 2. 深入 Granian 的 Rust 架构

Granian 的内部流水线通过四个核心 Rust Crate 与一层精简的 **PyO3** 桥接层，将网络 I/O 与 Python 执行清晰分离。

<figure class="mfig-frame"><img src="/images/granian-rust-server/granian-rust-architecture.svg" alt="Granian 架构图，展示 Rust 端的 Tokio、Hyper、rustls 与静态文件卸载通过 PyO3 FFI 桥接至 RSGI 2.0、ASGI/3 与 WSGI Python 工作进程" width="960" height="440" loading="lazy" /><figcaption>FIG 02 // Granian 的 Rust-to-Python 执行流水线：Tokio I/O、Hyper HTTP 帧处理、rustls 终止、静态文件卸载，以及通过 PyO3 FFI 桥接至 RSGI 2.0、ASGI/3 与 WSGI。</figcaption></figure>

### 核心 Rust 组件

- **[Tokio](https://github.com/tokio-rs/tokio)（异步 Rust 运行时）**：负责非阻塞 TCP／Unix Socket 连接接收、定时器与多线程任务调度（`--runtime-threads`）。依据工作负载特性，Granian 可为每个工作进程配置单线程 Tokio（`--runtime-mode st`）或多线程 Tokio（`--runtime-mode mt`）。
- **[Hyper](https://github.com/hyperium/hyper)（HTTP/1.1 与 HTTP/2 引擎）**：在零分配（Zero-allocation）的 Rust 缓冲区中解析 HTTP/1.1 与 HTTP/2 帧，在 Python 看到任何一个字节前就完成请求头校验、Keep-Alive 与 HTTP/2 流多路复用处理。
- **rustls（内存安全的 TLS 与 mTLS）**：直接在 Rust 中处理 **TLS** 与**双向 TLS（mutual TLS，简称 `mTLS`，客户端与服务器互相验证证书）**，无需依赖系统上的 OpenSSL 运行时。私钥必须采用 **`PKCS#8`**（Public-Key Cryptography Standards #8，标准私钥语法格式）格式。
- **静态文件卸载（Static File Offload）**：通过 `--static-path-route` 与 `--static-path-mount` 配置后，Granian 会直接由 Tokio／Hyper 提供静态资源，完全绕过 Python 与 **GIL**；而在 RSGI 模式下更支持 **`pathsend`**，让 Python 处理函数仅返回文件路径，再由 Rust 直接流式输出文件内容。
- **[PyO3](https://pyo3.rs/)（Rust 与 Python 之间的 FFI 桥接层）**：将 Hyper 请求转换为 Python Scope 对象，并调用对应的 RSGI 回调、ASGI 协程或 WSGI 可调用对象。在编译与运行阶段还可启用 **`jemalloc`** 或 **`mimalloc`** 等高性能内存分配器，降低高并发下的堆碎片化。

### 为什么 RSGI 2.0 在高频路径上优于 ASGI？

在 **ASGI** 规范下，每个 HTTP 请求都必须分配一个嵌套 Python `dict`（`scope`）、成对的字节编码请求头元组 `(b"name", b"value")`，启动一个异步任务，并在每个请求周期内多次跨越 FFI 边界交换 `receive()`／`send()` 事件字典。

**RSGI v2.0**（`docs/spec/RSGI.md`）以 PyO3 暴露的强类型、由 Rust 支撑的 **Scope** 与 **Protocol（`proto`）** 对象取代了这些高开销的字典分配：
- 请求头采用延迟读取或轻量级键值视图，避免预先分配整个 `list[tuple[bytes, bytes]]`。
- 响应通过直接方法调用送出（如 `proto.response_str(...)`、`proto.response_bytes(...)`、`proto.response_file(...)` 或流式 `proto.response_stream(...)`），无需组装 `{"type": "http.response.start", ...}` 字典。

---

## 3. 2026 官方基准测试：Granian vs. Uvicorn、Gunicorn、uWSGI 与 Hypercorn

Granian 官方基准测试套件（`benchmarks/vs.md`、`benchmarks/README.md`、`benchmarks/concurrency.md`，于 **2026 年 12 月 16 日** 更新）在 **AMD Ryzen 7 5700X**、**Gentoo Linux 6.18.65** 与 **Python 3.14** 环境下，使用 `oha` 压测工具每轮执行 10 秒、单一工作进程（Granian 使用 `--runtime-threads 2`，异步服务器均启用 `uvloop`）评估 **Granian 3.0.0** 的表现。

> **版本说明：** 撰文时 GitHub／PyPI 最新标记发行版为 **`v2.8.10`**（2026-12-03），而 `master` 分支基准测试套件已记录 **`Granian 3.0.0`** 在 Python 3.14 上的实测数据。

### ASGI HTTP/1.1、HTTP/2 与静态文件响应

<figure class="mfig-frame"><img src="/images/granian-rust-server/granian-vs-servers-bench.svg" alt="柱状图比较 Granian ASGI 与 Uvicorn httptools、Uvicorn zttp、Gunicorn ASGI、Uvicorn h11 及 Hypercorn 在 HTTP/1.1 与 HTTP/2 10KB GET 基准测试中的表现" width="960" height="520" loading="lazy" /><figcaption>FIG 03 // 官方 ASGI 10KB GET 基准测试（c128、1 worker、Python 3.14、oha 10s）。Granian 在 HTTP/1.1 达到 151,666 RPS，在 HTTP/2 达到 144,717 RPS。来源：emmett-framework/granian/benchmarks/vs.md。</figcaption></figure>

| 基准测试场景（1 Worker，`oha` 10s） | 服务器／技术栈 | 吞吐量（`RPS`，每秒请求数） | 延迟备注 |
|---|---|---|---|
| **ASGI HTTP/1.1**（10KB GET，`c128`） | **Granian ASGI** | **151,666** | 平均 `0.843 ms`，`p99` 仅 `1.216 ms` |
| ASGI HTTP/1.1（10KB GET，`c128`） | Uvicorn（`httptools`） | 48,345 | 约比 Granian 慢 3.1 倍 |
| ASGI HTTP/1.1（10KB GET，`c128`） | Uvicorn（`zttp`） | 39,914 | — |
| ASGI HTTP/1.1（10KB GET，`c128`） | Gunicorn ASGI | 34,253 | — |
| ASGI HTTP/1.1（10KB GET，`c128`） | Uvicorn（`h11`） | 11,558 | 纯 Python HTTP 解析器 |
| ASGI HTTP/1.1（10KB GET，`c128`） | Hypercorn | 7,798 | — |
| **ASGI Echo**（10KB POST，`c128`） | **Granian ASGI** vs Uvicorn（`httptools`） | **75,799** vs 35,330 | 请求体往返速度快逾 2.1 倍 |
| **ASGI HTTP/2**（10KB GET，`c128`） | **Granian ASGI** | **144,717** | 相比 HTTP/1.1 几乎无衰减 |
| ASGI HTTP/2（10KB GET，`c128`） | Uvicorn（`zttp`） | 28,951 | 约比 Granian 慢 5.0 倍 |
| ASGI HTTP/2（10KB GET，`c128`） | Gunicorn ASGI | 6,816 | — |
| ASGI HTTP/2（10KB GET，`c128`） | Hypercorn | 6,002 | — |
| **ASGI 文件响应**（约 50KB JPEG，`c128`） | **Granian（`pathsend`）** vs Uvicorn（`httptools`） | **93,981** vs 24,744 | 通过 Rust 文件流式传输快约 3.8 倍 |

### WSGI 吞吐量与 WebSockets 广播

<figure class="mfig-frame"><img src="/images/granian-rust-server/granian-wsgi-ws-bench.svg" alt="柱状图比较 Granian WSGI 与 uWSGI、Gunicorn gevent、Gunicorn gthread，以及 64 个客户端 WebSockets 1KB 广播测试表现" width="960" height="400" loading="lazy" /><figcaption>FIG 04 // 官方 WSGI 10KB GET（c64、--blocking-threads 1）与 WebSockets 1KB 广播（64 个客户端）基准测试。来源：emmett-framework/granian/benchmarks/vs.md。</figcaption></figure>

- **WSGI HTTP/1.1（`c64`，`--blocking-threads 1`）**：Granian WSGI 达到 **`237,032 RPS`**，大幅领先 uWSGI（`12,256 RPS`）、Gunicorn `gevent`（`11,210 RPS`）与 Gunicorn `gthread`（`8,639 RPS`）——在单工作进程合成微基准测试中快了将近 **20 倍**，因为 Keep-Alive、协议解析与 Socket 多路复用全由 Rust 的 Hyper 原生处理。
- **WebSockets 广播（1KB 载荷，64 个客户端）**：Granian RSGI 达到 **`250,916` 接收消息／秒**，Granian ASGI 达到 **`245,238` 接收消息／秒**，高于 Uvicorn `h11`（`138,190`）、Gunicorn ASGI（`130,449`）与 Hypercorn（`91,795`）。
- **内部接口比较（1KB GET）**：在 Granian 自身内部测试中，**WSGI** 达到 **`292,547 RPS`**、**RSGI** 达到 **`274,223 RPS`**、**ASGI** 达到 **`167,401 RPS`**——清晰量化了 ASGI 每请求分配字典与协程所带来的额外开销。

### GIL 与 Free-threaded Python 3.14 扩展性比较

Granian 的 `concurrency.md` 基准测试对比了标准 **GIL** Python 3.14 与 **Free-threaded Python 3.14** 在多工作进程（`1 -> 2 -> 4` workers，1KB GET）下的扩展表现：

| 运行时与接口 | 1 Worker（`RPS`） | 2 Workers（`RPS`） | 4 Workers（`RPS`） | 扩展性观察 |
|---|---:|---:|---:|---|
| **GIL Python 3.14 — RSGI** | 272,328 | 378,036 | 354,622 | 在 1KB 微载荷下于 2 个工作进程达到峰值 |
| **GIL Python 3.14 — ASGI** | 161,534 | 258,200 | 348,255 | 扩展至 4 个工作进程呈现接近线性增长 |
| **Free-threaded Python 3.14 — RSGI** | 281,618 | 349,034 | 356,224 | 单工作进程基线更高，4 个工作进程平稳收敛 |
| **Free-threaded Python 3.14 — ASGI** | 243,712 | 270,113 | 340,585 | **单工作进程 ASGI 比 GIL 版高出 +50.9%** |

值得注意的是，在单工作进程的 ASGI 测试中，Free-threaded Python 3.14 起跑就快了 **50.9%**（`243,712` 对比 `161,534 RPS`），因为 Tokio 运行时线程与 Python 代码执行之间的 GIL 争用大幅减少；而多工作进程的 RSGI 最终均在 ~355k RPS 附近因内核 Socket 饱和而收敛。

---

## 4. 安装、CLI（命令行界面）参数与生产环境配置

通过 `pip` 或 `uv` 从 PyPI 安装 Granian：

```bash
# 基础安装
pip install granian

# 建议在 Linux/macOS 为 ASGI/RSGI 加上 uvloop 与进程命名支持
pip install "granian[uvloop,pname]"

# 或使用 uv
uv add "granian[uvloop,pname]"
```

可选附加组件包括 `uvloop`、`rloop`（基于 Rust 实现的 Python 事件循环）、`pname`（通过 `setproctitle` 让 `ps` 显示清晰的工作进程名称）与 `reload`（开发阶段基于 watchfiles 的自动重载）。

### 核心 CLI（命令行界面）参数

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

| 参数 | 选项／示例 | 用途说明 |
|---|---|---|
| `--interface` | `rsgi`、`asgi`、`asginl`、`wsgi` | 选择网关接口协议（`asginl` 可禁用 ASGI lifespan 协议） |
| `--http` | `auto`、`1`、`2` | 指定 HTTP 协议版本（`auto` 通过 TLS ALPN 或 h2c 协商 HTTP/2；HTTP/3 仅在路线图阶段） |
| `--workers` | 整数（例如 `4`） | 操作系统工作进程（Worker）数量 |
| `--runtime-threads` | 整数（例如 `1` 或 `2`） | 每个工作进程的 Tokio 运行时线程数 |
| `--runtime-mode` | `st`（单线程）、`mt`（多线程） | 每个工作进程的 Tokio 调度模式 |
| `--backpressure` | 整数（例如 `256`） | 每个工作进程在触发 TCP 背压前允许的最大并发进行中请求数 |
| `--static-path-route` / `--static-path-mount` | `/static` + `./public` | 将静态文件服务完全卸载给 Rust，不进入 Python |
| `--metrics` / `--metrics-port` | 布尔标志 + 端口（`9090`） | 开放 **Prometheus**（开源时间序列监控系统）监控指标端点（`/metrics`），导出连接、请求与工作进程状态 |
| `--ssl-certificate` / `--ssl-keyfile` | PEM 证书 + **PKCS#8** 私钥 | 启用 rustls TLS（配合 `--ssl-ca` / `--ssl-client-verify` 可启用 **mTLS**） |

---

## 5. 极简 RSGI 2.0 应用与 Python 编程接口

### 极简 RSGI v2.0 应用（`rsgi_app.py`）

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
            # 通过 pathsend 将文件流式传输直接卸载至 Rust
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

运行方式：

```bash
granian --interface rsgi --port 8000 rsgi_app:app
```

### 编程式 Python API：`Granian` 与 `Server`

Granian 提供两种 Python 入口，取决于你需要多进程 CLI 等效启动器，还是可嵌入的异步服务器：

```python
# 1) 多进程管理启动器（支持多 Worker）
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
# 2) 可嵌入的 asyncio Server（单进程，适合自定义生命周期与集成测试）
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

## 6. 选型建议与实战注意事项

- **适合引入 Granian 的场景**：当你希望提升每颗 CPU 核心的 HTTP/1.1、HTTP/2、WebSocket 或 WSGI 吞吐量、通过原生 `--backpressure` 在突发流量下维持稳定的 `p99` 尾端延迟、内置 **Prometheus** 监控指标，或以零 OpenSSL 依赖的方式提供 **rustls** TLS／mTLS 与静态文件卸载。
- **实战中需留意的细节**：
  - **PKCS#8 私钥格式**：`rustls` 要求私钥必须为 PKCS#8 格式（若现有为旧版 RSA `PKCS#1` 密钥，可用 `openssl pkcs8 -topk8 -nocrypt ...` 转换）。
  - **HTTP/3 支持状态**：虽然设计路线图提及 HTTP/3，但当前 `--http` 仅开放 `auto`、`1`、`2`。若当前即需对外提供 HTTP/3（QUIC），建议在边缘代理层（Cloudflare、Envoy、Caddy 或 Nginx）终止 HTTP/3。
  - **内存分配器**：对于长期运行的高 RPS 容器，将 Granian 搭配 `uvloop` 并评估 `jemalloc`／`mimalloc`，有助于维持稳定的常驻内存（RSS）表现。

<p class="mfig-source-note"><strong>原始资料来源与延伸阅读：</strong> <a href="https://github.com/emmett-framework/granian" target="_blank" rel="noopener noreferrer">emmett-framework/granian (GitHub)</a> · <a href="https://github.com/emmett-framework/granian/releases/tag/v2.8.10" target="_blank" rel="noopener noreferrer">Granian v2.8.10 Release</a> · <a href="https://pypi.org/project/granian/" target="_blank" rel="noopener noreferrer">Granian on PyPI</a> · <a href="https://github.com/emmett-framework/granian/blob/master/docs/spec/RSGI.md" target="_blank" rel="noopener noreferrer">RSGI v2.0 Specification</a> · <a href="https://github.com/emmett-framework/granian/blob/master/benchmarks/vs.md" target="_blank" rel="noopener noreferrer">Benchmarks: vs.md</a> · <a href="https://github.com/emmett-framework/granian/blob/master/benchmarks/README.md" target="_blank" rel="noopener noreferrer">Benchmarks: README.md</a> · <a href="https://github.com/emmett-framework/granian/blob/master/benchmarks/concurrency.md" target="_blank" rel="noopener noreferrer">Benchmarks: concurrency.md</a> · <a href="https://emmett.sh" target="_blank" rel="noopener noreferrer">Emmett Framework</a> · <a href="https://github.com/tokio-rs/tokio" target="_blank" rel="noopener noreferrer">Tokio</a> · <a href="https://github.com/hyperium/hyper" target="_blank" rel="noopener noreferrer">Hyper</a> · <a href="https://pyo3.rs/" target="_blank" rel="noopener noreferrer">PyO3</a> · 配套指南：<a href="/zh-hans/blog/2026/12-python-uvloop/">uvloop 深度解析</a> · <a href="/zh-hans/blog/2026/12-granian-uvloop-setup/">Granian + uvloop 实战配置</a></p>
