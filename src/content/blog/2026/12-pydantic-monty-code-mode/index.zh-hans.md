---
title: "Pydantic Monty 与 Code Mode 深度解析：亚毫秒级 Rust Python 沙盒与 1-Tool（run_code）智能体设计"
description: "深入剖析 Pydantic Monty（v1.7.0 / v1.8.0-beta.4）——以 Rust 编写的 Python 3.15 子集解释器——涵盖子进程工作池（monty-pool）、CBOR 暂停／恢复快照、Astral ty 静态类型检查、安全边界与资源限制、官方启动延迟基准测试，以及 Pydantic AI 的 1-tool（run_code）Code Mode 架构。"
pubDate: 2026-12-19T19:00:00+01:00
category: "AI"
tags: ["Pydantic Monty", "Code Mode", "AI Agents", "Python Sandbox", "Rust", "MCP", "Pydantic AI", "Agent Sandboxes", "WebAssembly", "Static Type Checking", "Security", "Benchmarks"]
keywords: ["Pydantic Monty", "pydantic-monty", "Code Mode", "CodeModeToolset", "run_code", "1-tool agent", "AI 智能体沙盒", "Python 3.15 子集", "Rust Python 解释器", "Samuel Colvin", "Logfire Agent Sandboxes", "monty-pool", "FunctionSnapshot", "CBOR 快照", "Astral ty", "type_check_stubs", "cap-std", "MCP 工具调用", "Programmatic tool calling", "smolagents", "Pyodide 替代方案", "WASI wasmtime", "Docker 沙盒延迟", "LLM 代码执行", "亚毫秒级沙盒", "MontyTypingError", "gRPC 工作池", "PyO3", "Code Mode MCP", "LLM Python 沙盒"]
featured: true
author: "Alex.Hsiao"
readTime: "20 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "Pydantic Monty 与 Code Mode 编辑封面图，呈现 Rust 亚毫秒级 Python 沙盒与 1-tool 智能体设计架构"
---

# Pydantic Monty 与 Code Mode 深度解析：亚毫秒级 Rust Python 沙盒与 1-Tool（run_code）智能体设计

当 AI 智能体（Agent）从单轮工具调用迈向多步骤推理、数据过滤与并行编排时，传统的 JSON 工具调用模式会撞上两道高墙：**上下文窗口膨胀**（每一笔中间数据都要来回穿梭于大语言模型 **LLM** 之间）与**延迟与隔离的两难**（直接执行 `exec()` 极不安全，而容器与微虚拟机往往带来数百至数千毫秒的启动开销）。由 **Samuel Colvin** 打造、以 **MIT 许可**开源的 **Pydantic Monty**（`pydantic/monty`），直接从运行时层级解决问题——它是一个**以 Rust 编写的精简 Python 3.15 子集解释器**，具备 **0.8 ms** 的热池签出（checkout）延迟，以及仅 **1.2 ms** 的“新沙盒创建＋10 道 **REPL**（Read-Eval-Print Loop）命令”总耗时。搭配 Pydantic AI 的 **Code Mode**（`CodeMode` / `CodeModeToolset`），整组智能体工具可收敛成单一的 **`run_code`** 工具，让模型直接编写简洁的 Python 程序，取代数十轮 JSON 工具往返。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://pydantic.dev/docs/monty/get-started/" target="_blank" rel="noopener noreferrer">Get started — Pydantic Monty</a> · <a href="https://github.com/pydantic/monty" target="_blank" rel="noopener noreferrer">pydantic/monty (GitHub)</a> · <a href="https://pydantic.dev/docs/monty/reference/alternatives/" target="_blank" rel="noopener noreferrer">Alternatives — Pydantic Monty</a> · <a href="https://pydantic.dev/docs/monty/concepts/security/architecture/" target="_blank" rel="noopener noreferrer">Security — Pydantic Monty</a> · <a href="https://pydantic.dev/docs/monty/concepts/resource-limits/" target="_blank" rel="noopener noreferrer">Resource limits — Pydantic Monty</a> · <a href="https://pydantic.dev/docs/monty/concepts/snapshots/" target="_blank" rel="noopener noreferrer">Snapshots — Pydantic Monty</a> · <a href="https://pydantic.dev/docs/monty/concepts/type-checking/" target="_blank" rel="noopener noreferrer">Type checking — Pydantic Monty</a> · <a href="https://pydantic.dev/docs/monty/concepts/host-functions/" target="_blank" rel="noopener noreferrer">Host functions — Pydantic Monty</a> · <a href="https://pydantic.dev/docs/monty/limitations/" target="_blank" rel="noopener noreferrer">Limitations — Pydantic Monty</a> · <a href="https://pydantic.dev/docs/ai/harness/code-mode/" target="_blank" rel="noopener noreferrer">Code Mode — Pydantic AI Harness</a> · <a href="https://pydantic.dev/logfire/agent-sandboxes" target="_blank" rel="noopener noreferrer">Agent Sandboxes — Pydantic Logfire</a> · <a href="https://github.com/pydantic/monty/blob/main/scripts/startup_performance.py" target="_blank" rel="noopener noreferrer">scripts/startup_performance.py (GitHub)</a> · <a href="https://blog.cloudflare.com/code-mode/" target="_blank" rel="noopener noreferrer">Code Mode: the better way to use MCP (Cloudflare Blog)</a> · <a href="https://www.anthropic.com/research/code-execution-with-mcp" target="_blank" rel="noopener noreferrer">Code execution with MCP (Anthropic Engineering)</a> · <a href="https://platform.claude.com/docs/en/agents-and-tools/tool-use/programmatic-tool-calling" target="_blank" rel="noopener noreferrer">Programmatic tool calling (Claude Docs)</a></p>

## 版本快照与项目生态

截至 **2026 年 12 月 19 日**，OSS Monty 既是可嵌入本地应用的开源执行引擎，也是 Pydantic Logfire 托管服务 **Agent Sandboxes**（目前于**美国 US** 与**欧盟 EU** 开放 beta）的底层核心。

| 属性 | 已验证规格（截至 2026-12-19） |
| :--- | :--- |
| **项目／仓库** | **Monty**（OSS Monty）— [`pydantic/monty`](https://github.com/pydantic/monty) |
| **作者与许可** | Samuel Colvin · **MIT License** |
| **托管对应服务** | **Agent Sandboxes**（Pydantic Logfire，US & EU beta） |
| **最新稳定版** | **`v1.7.0`**（发布于 `2026-11-24`） |
| **最新预览版** | **`v1.8.0-beta.4`**（发布于 `2026-12-18`） |
| **GitHub 数据** | **9,360** stars · **547** forks · **297** open issues |
| **Rust 工具链** | Rust Edition 2024（`rust-version = "1.98"`） |
| **`crates.io` 下载量** | **398,649** 次下载 |
| **目标语言** | **Python 3.15 子集**（已实现功能遵循精确的 CPython 3.15 语义） |
| **官方绑定** | Python（`uv add pydantic-monty`，约 4.5 MB）· JS/TS（`npm install @pydantic/monty`）· Rust（`cargo add monty` / `monty-pool`） |
| **社区绑定** | `gomonty`（Go）· `dart_monty`（Dart） |

不同于把 CPython 封装进 Docker，或将完整 CPython 编译至 WebAssembly（WASM，如 Pyodide），Monty 专为**智能体生成的短小 Python 片段**而设计，提供确定性隔离、极速重置与明确的宿主边界。

---

## 为何需要 Code Mode 与“1-Tool（`run_code`）”智能体设计

业界三篇关键技术文章共同指出了从庞大 JSON 工具清单转向“让 LLM 直接写代码编排”的趋势：

- Cloudflare 的 [*Code Mode: the better way to use MCP*](https://blog.cloudflare.com/code-mode/) 指出，大语言模型对阅读与编写实际代码（TypeScript/Python）的训练熟练度，远高于调用大量自定义的 JSON 工具 Schema。
- Anthropic 的 [*Code execution with MCP*](https://www.anthropic.com/research/code-execution-with-mcp) 与 [*Programmatic tool calling*](https://platform.claude.com/docs/en/agents-and-tools/tool-use/programmatic-tool-calling) 展示了把循环、过滤与中间聚合搬进沙盒执行，能避免大量中间数据塞爆模型上下文窗口。
- Hugging Face 的 **`smolagents`** 则在 Python 生态中推广了以代码作为行动载体（code-as-action）的智能体范式。

Pydantic AI 通过 **`CodeMode` / `CodeModeToolset`**（随 `pydantic-ai-harness[codemode]` 提供）将这个模式带入生产环境。`CodeModeToolset` 不必把数十个工具定义全部摊平给模型、也不用为了每次查询与筛选支付一轮 LLM 推理，而是把符合条件的工具包装在**单一的 `run_code` 工具**背后。在单一回合内，模型即可编写具备标准循环、条件判断、**`asyncio.gather`** 与本地过滤的 Python 程序。以官方 `examples/sql_playground` 场景为例：抓取 50 条以上的推文并进行情绪分析完全在沙盒内完成——**中间数据行绝不会涌入 LLM 上下文窗口**，只有最终汇总结果会返回给模型。

<figure class="mfig">
  <img src="/images/pydantic-monty-code-mode/fig01-code-mode-vs-tool-calling.zh-hans.svg" alt="单色架构图，对比传统多轮 JSON 工具调用与 Code Mode 通过单一 run_code 工具在 Pydantic Monty 内执行的流程差异" loading="lazy" />
  <figcaption><strong>图 1 — Code Mode 与传统工具调用对比。</strong>传统工具调用会让每份中间数据往返 LLM 上下文窗口，增加延迟与 token 成本；Code Mode 将工具收敛至单一 <code>run_code</code> 工具，让 LLM 在 Monty 沙盒内执行循环、条件判断、<code>asyncio.gather</code> 与数据过滤，只返回精炼结果。</figcaption>
</figure>

### 传统工具调用 vs. Code Mode

| 比较维度 | 传统工具调用（JSON） | Code Mode（`run_code` + Monty） |
| :--- | :--- | :--- |
| **暴露给 LLM 的工具数量** | 所有工具 Schema（常见 10–100+ 个） | **1 个工具**（`run_code`）加上选择性直出的工具 |
| **多步骤控制流程** | 每一步至少 1 次 LLM 往返 | 原生 Python `for`、`if`、推导式、`asyncio.gather` |
| **中间数据流向** | 序列化后塞进 LLM 上下文窗口 | 留在沙盒内存内本地筛选，只返回摘要结果 |
| **Token 成本与延迟** | 随中间数据量线性膨胀 | 批量查询与聚合大幅降低成本（如 50+ 条推文） |
| **并行处理** | 依赖模型自行发出多个并行工具调用 | 在单一回合内明确使用 `asyncio.gather(...)` |
| **选择性治理** | 依赖各工具单独 Schema 与 hook | 通过 `CodeMode(tools=...)`、`model_facing=True`、`requires_approval=True` 弹性控制 |

### 选择性包装与执行后端比较

`CodeMode` 并不需要一次性全面切换：你可以通过 **`CodeMode(tools=...)`** 选择性包装工具、用 **`model_facing=True`** 让特定工具仍直接暴露给模型，并以 **`requires_approval=True`** 为敏感操作加上人工审批闸门（与 Monty 的暂停／恢复快照完美搭配）。

| Code Mode 后端 | 执行环境 | 隔离机制与限制 | 适用场景 |
| :--- | :--- | :--- | :--- |
| **OSS Monty** | 本地 Rust Python 3.15 子集解释器 | 语言层沙盒＋子进程工作池（`~0.8 ms` 空闲签出） | 需要极速、严格隔离且无 C 扩展依赖的生产环境智能体 |
| **IPython Code Mode** | 本地完整 CPython 内核 | 默认几乎无沙盒隔离，需外部额外防护 | 信任环境的本地原型开发，需要 `numpy`、`pandas` 等 PyPI 包 |
| **Logfire Agent Sandboxes** | 托管远端 Monty（US & EU beta） | **50 ms** 处理时间上限 · **20 MiB** 内存 · **1,000** 次宿主调用 · **7 天**保存 session ID | 不想自管本地工作池的 Serverless／无状态后端 |

---

## Rust Workspace 与解释器架构剖析

Monty **不是** CPython 的外壳包装，而是**从零打造的自定义 Rust 解释器**，内置专属的**堆内存区域（heap arena）**、**引用计数垃圾回收（refcounting GC）**与**字节码虚拟机（bytecode VM）**——在客体（guest）执行循环内达成**零 CPython 启动成本**、**零 C 扩展**与**零 FFI（外部函数接口）**。

### Workspace Crates 组成

整个仓库切分为清晰的 Rust crate 模块：

| Crate | 职责 |
| :--- | :--- |
| **`monty`** | 核心解释器、字节码 VM、heap arena、引用计数 GC（设置 `unsafe_code = "deny"`） |
| **`monty-types`** | 跨宿主边界共用的 Python 值与类型表达 |
| **`monty-alloc`** | 内存追踪与分配上限强制执行 |
| **`monty-fs`** | 基于 **`cap-std`**（`cap-std = "4.0"`）与 `path_security.rs` 的能力导向文件系统 |
| **`monty-runtime`** | 执行编排与运行时集成 |
| **`monty-proto`** | 工作进程通信的线协议定义 |
| **`monty-pool`** | 通过 **HTTP/2 上 gRPC** 通信的子进程工作池 |
| **`monty-wasm-runtime`** | 浏览器／WebAssembly 运行时目标 |
| **`monty-python`** | 基于 **PyO3** 的 Python 绑定（`pydantic-monty`，约 4.5 MB wheel） |
| **`monty-js`** | JavaScript / TypeScript 绑定（`@pydantic/monty`） |
| **`monty-type-checking`** 与 **`monty-typeshed`** | 内置 **Astral `ty`** 静态类型检查器与修补版 typeshed（`sys.platform == 'monty'`） |

核心依赖包含 **`ruff_python_parser`**、**`ruff_python_ast`**、**`ty_python_semantic`**、**`ty_python_core`**、**`salsa`**、**`cap-std = "4.0"`**、**`rustls = "0.23"`**、**`tokio`**、**`logfire`** 与 **`opentelemetry`**。

### 子进程工作池生命周期

为了隔离崩溃、OOM（内存耗尽）与不可恢复的资源限制违规，Monty 通过 **`monty-pool`** 管理独立的子进程工作池并以 gRPC/HTTP/2 通信：

- **内存基准：** 每个 worker 基础占用约 **~2 MB**，再加上配置的 `max_memory` 上限。
- **签出与往返延迟：** 空闲往返 **0.8 ms**、连续热执行 **0.04 ms**、创建全新工作池约 **~4.5–5 ms**。
- **自动回收：** 默认每完成 **1,000 次 checkout** 后自动回收重建 worker，以限制长期碎片化与残留状态。

<figure class="mfig">
  <img src="/images/pydantic-monty-code-mode/fig02-suspend-resume-architecture.zh-hans.svg" alt="单色架构图，呈现 Monty 子进程工作池、宿主边界与 CBOR 暂停恢复快照循环" loading="lazy" />
  <figcaption><strong>图 2 — Monty 工作池与暂停／恢复架构。</strong>宿主通过 gRPC/HTTP/2 与隔离的 <code>monty-pool</code> 子进程 worker（基础内存约 ~2 MB）通信。当客体代码触及宿主函数、未解析名称或异步 future 时，Monty 会产生具类型的快照，可立即恢复或序列化为轻量 CBOR 供人工审批闸门、跨主机迁移或 session 分叉。</figcaption>
</figure>

---

## 快照（`dump()`）、暂停／恢复与宿主边界

由于 Monty 完整掌握整个 VM 栈与 heap arena，它能在**表达式执行到一半时暂停**，将状态序列化为紧凑的二进制负载，并在稍后甚至另一台主机上恢复执行。

### 二进制快照格式与种类

由 `dump()` 生成的每个快照均以魔数标头 **`MONTY\0`** 开头，接着是格式**版本号**（`19`，向下兼容读取 `18`）与 **CBOR**（Concise Binary Object Representation）负载——大小通常仅有**几 KB**（相较于动辄数百 MB 的虚拟机内存镜像或实验性的容器 CRIU — Checkpoint/Restore In Userspace — 检查点）。

Monty 区分两种持久化格式：
- **Session dump**（`load_session()`）：在 REPL 回合之间保存存活的 session。
- **Mid-feed snapshot**（`load_snapshot()`）：捕获在宿主边界暂停的执行中状态。

四种具类型的快照状态代表执行进度：
- **`FunctionSnapshot`** — 客体代码调用外部宿主函数（可检视 `function_name`、`args`、`kwargs`）。
- **`NameLookupSnapshot`** — 客体代码引用未解析的全局变量名称，交由宿主延迟解析。
- **`FutureSnapshot` / `AsyncFutureSnapshot`** — 客体代码 await 一个或多个尚未完成的宿主异步 future。
- **`MontyComplete`** — 执行顺利结束，结果位于 `result.output`。

> **安全性提醒：** Monty **不会对快照进行身份验证或完整性验证**。若你需要将 `dump()` 负载跨信任边界存储或传输（例如消息队列、对象存储或客户端设备），调用端**必须**先以 **MAC**（消息鉴别码）或数字签名验证完整性，再调用 `load_session()` 或 `load_snapshot()`。

### 宿主边界设计

所有超出纯计算的交互都必须经过明确声明的宿主边界：
- **`external_lookup`**：将可调用的宿主函数或值注入客体作用域（直接执行或走暂停／恢复流程）。
- **`external_modules`**：提供虚拟可导入模块（可选附 `.pyi` stub 供静态类型检查）。
- **`ClassInstance` / `ClassType`**：暴露宿主支持的对象，可细部控制 **`eager_attrs`**、**`lazy_attrs`**、**`allowed_methods`** 与可选的 **`init=True`**。
- **`cap-std` 文件系统挂载**：挂载点位于 **VM 外部**，以能力句柄（capability handles）而非原始操作系统路径强制管控，防范路径遍历、符号链接逃逸与 TOCTOU（Time-of-Check to Time-of-Use）竞态条件。

---

## 快速上手与官方 Python 示例

使用 `uv` 安装约 4.5 MB 的 Python 绑定（JS/TS 为 `npm install @pydantic/monty`，Rust 为 `cargo add monty` / `monty-pool`）：

```bash
uv add pydantic-monty
```

### 1. 快速上手：巧克力棒热量计算

在工作池 session 内执行模型编写的 Python 代码，传入输入参数与白名单 `nutrition` 宿主函数：

```python
from pydantic_monty import Monty

code = """
kcal = nutrition('chocolate bar')['kcal']
hours = kcal * 4184 / (bulb_watts * 3600)
print(f'a chocolate bar powers a {bulb_watts} W bulb for {hours:.1f} hours')
"""

with Monty() as pool:
    with pool.checkout() as session:
        session.feed_run(
            code,
            inputs={"bulb_watts": 10},
            external_lookup={"nutrition": lambda food: {"kcal": 230}},
        )
#> a chocolate bar powers a 10 W bulb for 26.7 hours.
```

### 2. 暂停与恢复：`FunctionSnapshot`（`greet('Ada')`）

使用 `feed_start()` 在表达式中途暂停，检查调用参数（可视需求持久化或执行审批），再带入宿主返回值恢复执行：

```python
from pydantic_monty import FunctionSnapshot, Monty, MontyComplete

with Monty() as pool:
    with pool.checkout() as session:
        snapshot = session.feed_start('greet(name) + "!"', inputs={"name": "Ada"})

        assert isinstance(snapshot, FunctionSnapshot)
        print(snapshot.function_name, snapshot.args)
        #> greet ('Ada',)

        result = snapshot.resume({"return_value": "hello Ada"})
        assert isinstance(result, MontyComplete)
        print(result.output)
        #> hello Ada!
```

### 3. 搭配宿主 Stub 启用静态类型检查（`get_temperature('London')`）

Monty 内置 **Astral 的 `ty`** 类型检查器（`monty-type-checking` + `monty-typeshed`，修补为 `sys.platform == 'monty'`）。此功能**默认关闭**；通过 `type_check=True` 开启后，可用 **`type_check_stubs`**（或 `ExternalModule(..., stubs=...)`）声明宿主函数签名。启用 `prewarm_type_checker` 每个 worker 约增加 **~6 MiB** 内存。由于仅执行静态检查，动态 `eval()` 与 `exec()` 不会被检查。

```python
from pydantic_monty import Monty

# 1. Provide type stubs so the static type checker knows about the host function
stubs = """
def get_temperature(city: str) -> float: ...
"""

# 2. Define the actual Python implementation on the host
def get_temperature(city: str) -> float:
    return 21.5

with Monty() as pool:
    # Enable type checking and pass the stubs to the session checkout
    with pool.checkout(type_check=True, type_check_stubs=stubs) as session:
        result = session.feed_run(
            "f'{get_temperature(\"London\")} degrees'",
            external_lookup={"get_temperature": get_temperature},
        )
        print(result)  #> 21.5 degrees
```

若 LLM 传入错误类型（例如将 `int` 传给预期的 `str`），Monty 会在执行前抛出 `MontyTypingError`，让智能体能即时自我修正。

---

## Python 3.15 子集支持范围与已知差异

Monty 对已实现的功能严格遵循 **CPython 3.15 语义**，同时刻意将语言表面积维持精简与可预期。

| 分类 | 功能／模块 |
| :--- | :--- |
| **支持语法与核心特性** | `def`、`async def`、闭包、`lambda`、生成器（generators）、类与多重继承、`@dataclass`、`match`（**PEP 634**）、f-strings（含 `=`）、`asyncio` |
| **解析期直接拒绝（`NotImplementedError`）** | 异步生成器、`try*` / `except*` 异常组、**PEP 695** `type` 别名、`async with`、`async for` |
| **内置标准库** | `json`、`math`、`re`（由 `fancy-regex` 驱动）、`itertools`、`hashlib`、`tomllib`、`os` / `pathlib`（受限范围）、`io`、`random`、`statistics`、`pydantic` 等 |
| **刻意移除（安全考量）** | `socket`、`subprocess`、`multiprocessing`、`threading`、`ctypes` |
| **尚未实现** | `enum`、`contextlib`、`struct`、`inspect`、`logging`、`traceback`、`uuid`、`urllib` |

### 主要语义差异

- **`assert`**：输出 **pytest 风格**的详细断言失败信息。
- **Eager 与 Lazy 内置函数**：`enumerate`、`zip` 与 `reversed` 为 **eager**（立即求值），而 `map` 与 `filter` 为 **lazy**（惰性求值）。
- **`re.finditer`**：返回 **`list`** 而非流式迭代器（底层为 Rust `fancy-regex`）。
- **动态属性 hook**：不支持 `__getattr__` 系列方法。

---

## 安全模型与资源限制

Monty 是具备**零隐式权限（zero ambient authority）**的**语言层沙盒**——除非宿主明确授权，客体代码无法打开 socket、创建子进程或触碰宿主文件系统。**系统时间（wall clock）**与**操作系统熵源（OS entropy）**则是可配置的例外。

### `checkout(limits=...)` 限制参数

| 参数名称 | 默认值／用途 |
| :--- | :--- |
| `max_memory` | 限制客体 heap arena 分配上限（叠加于 ~2 MB worker 基准之上） |
| `max_feed_duration_secs` | 单次 `feed_*` 调用的实际执行时间上限 |
| `max_turn_duration_secs` | 整个回合（含所有 resume）的总执行时间上限 |
| `max_recursion_depth` | **`1000`** — 防止客体函数栈耗尽 |
| `max_suspensions` | **`1000`** — 限制宿主边界往返次数（触发不可捕获的 `RuntimeError`） |
| `max_total_sleep_secs` | 限制累计 `asyncio.sleep` 时间 |
| `gc_interval` | **`100,000`** — 触发循环 GC 的分配次数阈值 |

**其他内部硬性上限：** 字符串／流 **`10 MiB`** · 内存内文件 **`50 MB`** · 熵源 **`1 MiB`** · 异步参数 **`256 MiB`** · import-stubs **`64 MiB`**。

### Monty 的保证 vs. 不保证事项

| Monty **保证** | Monty **不保证** |
| :--- | :--- |
| 零隐式文件系统、网络、子进程或 `ctypes` 权限 | **进程内（in-process）Rust crate / CLI** 使用不具 OS 层崩溃／OOM 隔离（请用 `monty-pool`） |
| 确定性地强制执行内存、递归深度、执行时间与暂停次数上限 | **WASM 构建**的内存隔离强度弱于子进程 worker |
| 核心 `monty` crate 强制 `unsafe_code = "deny"`，且 `cap-std` 挂载位于 VM 外 | **宿主回调函数**以**完整宿主权限**执行——务必验证所有来自客体的参数 |
| 通过 `path_security.rs` 实施能力范围路径管控 | **快照未经身份验证**——加载不可信字节前须验证 MAC／签名 |
| 不可捕获的限制错误（如触及 `max_suspensions`）可阻断恶意 `try/except` 循环 | 触发不可捕获限制错误的 session **必须丢弃**，不可重复使用 |

---

## 官方启动延迟基准测试

Pydantic 的官方基准测试脚本（[`scripts/startup_performance.py`](https://github.com/pydantic/monty/blob/main/scripts/startup_performance.py)）同时测量获取新沙盒的延迟，以及执行 **10 道连续 REPL 命令**（模拟典型智能体会话）的耗时。

<figure class="mfig">
  <img src="/images/pydantic-monty-code-mode/startup-latency-official.svg" alt="Pydantic 官方启动延迟图表，比较 OSS Monty、Agent Sandboxes、WASI wasmtime、Docker、Sandboxing service 与 Pyodide 的新沙盒加上 10 道 REPL 命令总耗时" loading="lazy" />
  <figcaption><strong>图 3 — 官方启动延迟基准测试。</strong>获取新沙盒并执行 10 道 REPL 命令的总时间（来源：Pydantic <code>docs/img/startup-latency.svg</code>，由 <code>scripts/startup_performance.py</code> 生成）。</figcaption>
</figure>

### 延迟比较总表

| 沙盒／执行环境 | 新沙盒创建／签出 | 智能体执行（10 道 REPL 命令） | 合计总耗时 |
| :--- | ---: | ---: | ---: |
| **OSS Monty**（本地工作池） | **0.8 ms** | **0.4 ms** | **1.2 ms** |
| **Agent Sandboxes**（Logfire 远端） | 24 ms | 125 ms | **150 ms** |
| **WASI / wasmtime**（本地） | 16 ms | 180 ms | **200 ms** |
| **Docker**（本地容器） | 195 ms | 700 ms | **900 ms** |
| **Sandboxing service**（远端微虚拟机） | 1,500 ms | 400 ms | **1,900 ms** |
| **Pyodide**（本地 WASM CPython） | 2,700 ms | —（官方合并图表四舍五入为 2,700 ms） | **2,700 ms** |

*基准测试方法注脚：* 使用 `scripts/startup_performance.py` 于 **2026-09-03** 在 **Apple M3 Max（96 GB RAM）**、**macOS 26.5.2** 上测量。OSS Monty 数值为从预先创建的本地工作池 checkout 之延迟（创建全新工作池约 `~4.5–5 ms`）；Agent Sandboxes 数值为通过网络从预热远端池 checkout 之延迟。

<figure class="mfig">
  <img src="/images/pydantic-monty-code-mode/fig03-sandbox-latency-benchmarks.zh-hans.svg" alt="双尺度单色延迟拆解图，比较 OSS Monty 亚毫秒级操作与 WASI、Docker、Sandboxing service 及 Pyodide" loading="lazy" />
  <figcaption><strong>图 4 — 双尺度沙盒延迟拆解。</strong>由于 OSS Monty 仅需 <strong>1.2 ms</strong>（较本地 Docker 快 750 倍、较 Pyodide 快 2,250 倍），双尺度视图可清晰区分亚毫秒级工作池操作（连续热执行 0.04 ms、10 道 REPL 0.4 ms、空闲签出 0.8 ms、新建工作池 ~4.5–5 ms）与数百毫秒至数秒的替代方案。</figcaption>
</figure>

---

## 替代方案质化功能比较

依据 Pydantic 官方 [`docs/alternatives.md`](https://pydantic.dev/docs/monty/reference/alternatives/) 比较矩阵，下表整理各方案在语言完整度、安全性、执行位置、成本、配置难度、文件挂载与快照能力的差异：

| 技术／沙盒 | 语言完整度 | 安全模型 | 执行环境 | 新沙盒＋10 REPL | 开源／许可 | 配置复杂度 | 文件挂载支持 | 快照支持 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **OSS Monty**（Pydantic） | 部分（严格 Python 3.15 子集） | 严格（白名单宿主函数） | 本地 | **~1.2 ms**（`0.8 ms` 签出；`~5 ms` 新池） | 免费／开源（MIT） | 容易 | 容易（通过 `cap-std` 宿主绑定） | 解释器层级（**KB 等级**，CBOR） |
| **Agent Sandboxes**（Pydantic Logfire） | 部分（严格 Python 3.15 子集） | 严格 | 远端（US & EU beta） | **~150 ms**（`24 ms` 签出） | 非免费（托管） | 容易 | Volumes | 解释器层级（**KB 等级**，7 天 ID） |
| **Docker** | 完整（CPython） | 良好（容器隔离） | 本地 | ~900 ms（`195 ms` 新建） | 免费／开源 | 中等 | 容易 | CRIU 镜像（实验性） |
| **Pyodide** | 完整（WASM 版 CPython） | 较弱（运行时边界较广） | 本地 | ~2,700 ms | 免费／开源 | 中等 | 无 | 无 |
| **starlark-rust** | 非常有限（类 Python 方言） | 良好 | 本地 | ~1.3 ms | 免费／开源 | 容易 | 不支持 | 无 |
| **WASI / wasmtime** | 部分（视客体运行时而定） | 接近完整／严格 | 本地 | ~200 ms（`16 ms` 新建） | 免费／开源 | 中等 | 容易 | 无 |
| **Sandboxing service**（如微虚拟机） | 完整 | 严格 | 远端 | ~1,900 ms（`1,500 ms` 新建） | 非免费 | 中等 | 困难 | VM 内存镜像（**数百 MB**） |
| **YOLO Python**（直接 `exec`/`eval`） | 完整 | 无隔离 | 本地 | ~0.1 ms / 30 ms | 免费／开源 | 容易 | 容易／危险 | 无 |

---

## 在浏览器运行 Monty（WASM 演示）

由于 Monty 没有任何 C 扩展，可通过 **`monty-wasm-runtime`** 与 **`@pydantic/monty`** 干净地编译为 WebAssembly，直接在用户浏览器端运行，无需下载数十 MB 的 CPython WASM 运行环境。Pydantic 官方提供了致敬 **xkcd 353（“Antigravity”）** 的浏览器交互示例，实证 Monty 能在纯前端流畅执行 Python。

<figure class="mfig">
  <img src="/images/pydantic-monty-code-mode/antigravity-wasm-demo.avif" alt="Pydantic Monty 官方浏览器 WebAssembly 演示截图，致敬 xkcd 353 Antigravity" loading="lazy" />
  <figcaption><strong>图 5 — 官方浏览器 WASM 演示（xkcd 353 Antigravity）。</strong>通过 <code>monty-wasm-runtime</code> 编译为 WebAssembly 的 Monty 直接在浏览器内执行 Python，无需下载 CPython（来源：<code>pydantic/monty</code> <code>examples/antigravity/antigravity-screenshot.png</code>）。</figcaption>
</figure>

---

## 术语速查表（Glossary）

| 术语／缩写 | 说明 |
| :--- | :--- |
| **API** | Application Programming Interface（应用程序接口），定义服务或宿主函数的调用契约。 |
| **AST** | Abstract Syntax Tree（抽象语法树），代码经解析器（如 `ruff_python_parser`）生成的结构化树状表示。 |
| **cap-std** | Rust 的能力导向标准库，通过句柄在客体 VM 外部强制限制文件系统访问范围。 |
| **CBOR** | Concise Binary Object Representation（RFC 8949），Monty `dump()` 所使用的紧凑二进制序列化格式。 |
| **CLI** | Command-Line Interface（命令行界面），直接通过终端执行的程序。 |
| **CPython** | 以 C 编写的官方标准 Python 实现（有别于 Monty 的 Rust 解释器）。 |
| **CRIU** | Checkpoint/Restore In Userspace，Linux 上实验性的容器进程快照与还原机制。 |
| **FFI** | Foreign Function Interface（外部函数接口），跨语言调用原生 C/系统函数的机制（Monty 客体执行循环内无 FFI）。 |
| **FOSS** | Free and Open-Source Software（自由与开源软件），指以 MIT 等开源许可发布的软件。 |
| **GC** | Garbage Collection（垃圾回收），自动释放内存；Monty 结合引用计数与周期性循环 GC（`gc_interval`）。 |
| **gRPC** | 高性能远程过程调用（RPC, Remote Procedure Call）框架，`monty-pool` 用来通过 HTTP/2 与子进程 worker 通信。 |
| **HTTP/2** | 支持多路复用的二进制 HTTP 协议，承载 `monty-pool` 的 gRPC 流量。 |
| **I/O (IO)** | 输入／输出操作（文件、网络、流），在 Monty 内默认全面禁止，仅能经宿主授权执行。 |
| **JSON** | JavaScript Object Notation，传统 LLM 工具调用 Schema 最常使用的文本数据格式。 |
| **LLM** | Large Language Model（大语言模型），负责生成工具调用或 `run_code` Python 脚本的推理模型。 |
| **MAC** | Message Authentication Code（消息鉴别码），用于验证未经 Monty 验证之快照完整性的密码学标签。 |
| **MCP** | Model Context Protocol，标准化智能体如何发现与调用外部工具的开放协议。 |
| **OOM** | Out of Memory（内存耗尽），可通过 `max_memory` 与子进程 worker 隔离降低影响范围。 |
| **OS** | Operating System（操作系统），管理进程、内存、熵源与文件系统边界的宿主内核。 |
| **OSS** | Open-Source Software（开源软件），此处指以 MIT 许可发布的 `pydantic/monty`。 |
| **PEP 634** | 引入结构化模式匹配（`match` / `case`）的 Python 增强提案，Monty 已支持。 |
| **PEP 695** | 引入 `type` 别名语法的 Python 增强提案，目前于 Monty 解析期拒绝。 |
| **PyO3** | Rust 与 Python 的绑定框架，用来构建 `pydantic-monty`（`monty-python`）包。 |
| **PyPI** | Python Package Index，托管第三方 Python 包（如 `numpy`、`pandas`）的官方仓库。 |
| **REPL** | Read-Eval-Print Loop，具备状态保留的多回合交互式执行会话。 |
| **SDK** | Software Development Kit（软件开发套件），指各语言绑定或客户端库（如 `pydantic-monty`、`@pydantic/monty`）。 |
| **TOCTOU** | Time-of-Check to Time-of-Use 竞态条件漏洞，通过 `cap-std` 能力句柄而非路径字符串来缓解。 |
| **VM** | Virtual Machine（虚拟机），指 Monty 自定义的 Rust 字节码执行引擎（或替代方案中的远端微虚拟机）。 |
| **WASI** | WebAssembly System Interface，在浏览器外执行 WASM 的标准能力接口（如 `wasmtime`）。 |
| **WASM** | WebAssembly，可移植二进制指令格式，用于 `monty-wasm-runtime` 浏览器端执行。 |

---

## 核心重点总结

1. **当隔离性、启动速度与严格宿主边界比完整 PyPI 生态更重要时，优先选择 Monty。** 如果你的智能体主要是编排具类型的宿主工具、过滤 JSON、汇总数据并执行 `asyncio.gather`，Monty 能以 **1.2 ms** 总耗时、**零 CPython 启动**与 **KB 等级 CBOR 快照**完成任务。
2. **渐进式导入 Code Mode。** 先用 `CodeModeToolset`（`pydantic-ai-harness[codemode]`）将高对话量的查询工具收敛在 `run_code` 背后，敏感工具保留 `model_facing=True` 或加上 `requires_approval=True`，并开启 `type_check=True` 与 stub，让 LLM 在执行前就拦截签名错误。
3. **严守沙盒边界。** 生产环境一律使用子进程工作池（`monty-pool`），在每个宿主回调内验证传入参数，为持久化存储的 `dump()` 字节加上 MAC／签名验证，并在触发不可捕获限制错误时直接丢弃该 session。

<p class="mfig-source-note"><span class="mfig-source-label">REFERENCES &amp; VERIFIED LINKS</span> <a href="https://pydantic.dev/docs/monty/get-started/" target="_blank" rel="noopener noreferrer">Get started — Pydantic Monty</a> · <a href="https://github.com/pydantic/monty" target="_blank" rel="noopener noreferrer">pydantic/monty (GitHub)</a> · <a href="https://pydantic.dev/docs/monty/reference/alternatives/" target="_blank" rel="noopener noreferrer">Alternatives — Pydantic Monty</a> · <a href="https://pydantic.dev/docs/monty/concepts/security/architecture/" target="_blank" rel="noopener noreferrer">Security — Pydantic Monty</a> · <a href="https://pydantic.dev/docs/monty/concepts/resource-limits/" target="_blank" rel="noopener noreferrer">Resource limits — Pydantic Monty</a> · <a href="https://pydantic.dev/docs/monty/concepts/snapshots/" target="_blank" rel="noopener noreferrer">Snapshots — Pydantic Monty</a> · <a href="https://pydantic.dev/docs/monty/concepts/type-checking/" target="_blank" rel="noopener noreferrer">Type checking — Pydantic Monty</a> · <a href="https://pydantic.dev/docs/monty/concepts/host-functions/" target="_blank" rel="noopener noreferrer">Host functions — Pydantic Monty</a> · <a href="https://pydantic.dev/docs/monty/limitations/" target="_blank" rel="noopener noreferrer">Limitations — Pydantic Monty</a> · <a href="https://pydantic.dev/docs/ai/harness/code-mode/" target="_blank" rel="noopener noreferrer">Code Mode — Pydantic AI Harness</a> · <a href="https://pydantic.dev/logfire/agent-sandboxes" target="_blank" rel="noopener noreferrer">Agent Sandboxes — Pydantic Logfire</a> · <a href="https://github.com/pydantic/monty/blob/main/scripts/startup_performance.py" target="_blank" rel="noopener noreferrer">scripts/startup_performance.py (GitHub)</a> · <a href="https://blog.cloudflare.com/code-mode/" target="_blank" rel="noopener noreferrer">Code Mode: the better way to use MCP (Cloudflare Blog)</a> · <a href="https://www.anthropic.com/research/code-execution-with-mcp" target="_blank" rel="noopener noreferrer">Code execution with MCP (Anthropic Engineering)</a> · <a href="https://platform.claude.com/docs/en/agents-and-tools/tool-use/programmatic-tool-calling" target="_blank" rel="noopener noreferrer">Programmatic tool calling (Claude Docs)</a></p>
