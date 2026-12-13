---
title: "Pydantic Monty 与 Code Mode：免重型容器解决 MCP 大数据瓶颈与架构演进"
description: "深度解析 Pydantic Monty——以 Rust 从头打造的极简安全 Python 解释器——如何以微秒级启动与 KB 级状态快照，让 Code Mode 彻底解决 MCP 传统 JSON Tool Calling 的大数据 Context 膨胀难题。"
pubDate: 2026-12-13T07:42:54+01:00
category: "AI Infrastructure"
tags: ["Pydantic Monty", "Code Mode", "MCP", "AI Agents", "Rust", "Sandboxing", "LLM", "Context Window"]
keywords: ["Pydantic Monty 教程", "Code Mode MCP 架构", "Rust Python 沙盒", "LLM 代码执行沙盒", "MCP 大数据处理瓶颈", "Context Window Token 膨胀", "Programmatic Tool Calling", "JSON Tool Calling 与 Code Mode 对比", "Monty 快照恢复 Snapshot Resume", "微秒级 Python 沙盒", "Docker Pyodide Monty 延迟对比", "Pydantic AI CodeMode", "Rust 字节码虚拟机", "AI Agent 安全沙盒隔离", "V8 Isolate 与 Monty", "FFI 外部函数调用", "MCP 架构演进", "Ruff 解析器 Ty 类型检查"]
featured: false
author: "Alex.Hsiao"
readTime: "13 分钟阅读"
cardImage: ./cover.webp
cardImageAlt: "Pydantic Monty 微秒级 Rust Python 沙盒与 Code Mode MCP 大数据过滤架构专题封面"
---

# Pydantic Monty 与 Code Mode：免重型容器解决 MCP 大数据瓶颈与架构演进

在生产环境开发 AI Agent 的前几年，想让大语言模型（LLM）访问外部系统，标准做法几乎清一色是 **JSON Tool Calling**：模型挑选一个工具名称、填入 JSON 参数、等待服务器执行并返回结果，接着再决定下一步。当 Agent 只需要查一次天气或建一条日程时，这种循环运作得很好；但只要任务碰上真实世界的工程数据——例如 500 行数据库查询结果、数 MB 的网页 HTML 定价表，或需要串联十个依赖 API 的流程——传统 Tool Calling 就会撞上“多轮往返延迟”与 **Context Window（上下文窗口）Token 膨胀**的双重高墙。

为了突破这道瓶颈，业界逐步收敛出 **Code Mode**（又称 *Programmatic Tool Calling*，程序化工具调用）：不再让模型一轮一轮发送 JSON 工具调用，而是直接让 LLM 写出一段 Python 脚本，在沙盒内完成循环、条件判断、异步并发调用与数据过滤，最后只把精炼后的结果返回给模型。然而，过去最大的工程难题一直是：**要在哪里安全执行 AI 生成的代码，才不会每跑一步就付出 200 毫秒到 2,800 毫秒的容器或 WebAssembly 冷启动代价？** 由 Pydantic 团队开源的 **[Pydantic Monty](https://github.com/pydantic/monty)** 正是为此而生——它是一个以 Rust 从头编写的极简安全 Python 解释器，启动只需**微秒（µs）级**，执行状态快照只有**几 KB**，让 Code Mode 真正具备高频生产环境的实用性。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://pydantic.dev/articles/pydantic-monty" target="_blank" rel="noopener noreferrer">Pydantic Monty: you probably don't need a full sandbox</a> · <a href="https://github.com/pydantic/monty" target="_blank" rel="noopener noreferrer">pydantic/monty</a> · <a href="https://pydantic.dev/docs/ai/harness/code-mode/" target="_blank" rel="noopener noreferrer">Pydantic AI Code Mode</a></p>

<figure class="mfig">
  <img src="/images/pydantic-monty-code-mode/fig01-monty-official.avif" alt="Pydantic Monty 官方控制力与能力光谱图，展示 Monty 位于 JSON Tool Calling 与完整电脑控制之间" loading="lazy" />
  <figcaption>图 1 — Pydantic 官方发布的控制力与能力光谱（Continuum）：Monty 精准定位于 JSON Tool Calling 右侧，在不交出系统控制权的前提下，为 Agent 解锁循环、条件逻辑与本地数据转换能力。来源：<a href="https://pydantic.dev/articles/pydantic-monty" target="_blank" rel="noopener noreferrer">pydantic.dev/articles/pydantic-monty</a>。</figcaption>
</figure>

---

## 1. 核心观念白话导读与术语速查表

在深入 Rust 字节码虚拟机与 Model Context Protocol（MCP）管线之前，先用一般工程师熟悉的语言厘清几个关键技术名词：

- **MCP（Model Context Protocol，模型上下文协议）：** 由 Anthropic 推广的开放标准，让 AI 模型能通过统一的 Client-Server 接口发现并调用外部工具、数据库与 API，底层通常采用 **JSON-RPC**（以 JSON 格式编码的轻量级远程过程调用协议）进行通信。
- **Context Window 与 Token Bloat（上下文窗口与 Token 膨胀）：** Context Window 是 LLM 的“工作内存”，系统提示词、工具定义、对话记录与工具返回值都会消耗其中的 Token。当大量冗长的 JSON Schema 或未经筛选的原始 API 响应灌入窗口时，就会发生 **Token 膨胀**，导致账单暴增、首字延迟（TTFT）变慢，甚至出现“信息淹没在中间（Lost in the Middle）”的推理退化。
- **AST（抽象语法树）与 Bytecode VM（字节码虚拟机）：** 执行 Python 程序时，解释器会先将源码解析为语法结构树（**AST**），再编译成精简指令（**Bytecode**）交由虚拟机（**VM**）执行。Monty 直接采用 [Ruff](https://github.com/astral-sh/ruff) 的 Rust Python 解析器构建 AST，并运行自研的 Rust 字节码 VM，完全不依赖 CPython。
- **GIL（Global Interpreter Lock，全局解释器锁）：** CPython 用来保证同一时间只有一个线程执行 Python 字节码的互斥锁。由于 CPython 深度绑定操作系统状态、全局模块与 GIL，我们无法在同一个 CPython 进程内靠 `exec()` 安全隔离不受信任的 AI 代码——恶意或出错的脚本可能篡改全局变量、耗尽内存或访问 `os`/`sys`。
- **Wasm / Pyodide：** **WebAssembly（Wasm）** 是一种可移植二进制沙盒指令格式，而 **Pyodide** 则是将整套 CPython 与科学计算包编译成 Wasm。虽然隔离性强，但因为必须在 Wasm 内启动完整 CPython 环境，基准测试中冷启动往往需要约 2,800 毫秒。
- **V8 Isolate：** Chrome 与 Cloudflare Workers 所采用的轻量级 JS/Wasm 隔离执行环境。Cloudflare 的 Code Mode MCP 服务器便是通过 Dynamic Worker Loaders（V8 Isolates）来安全执行 TypeScript/JavaScript；而 Monty 则把同等级的嵌入式轻量隔离体验带进了 **Python** 生态系。
- **FFI（外部函数接口）与 External Functions：** 让一种语言的执行环境（Monty 的 Rust VM）安全调用另一种语言函数（宿主端的 Python、Rust 或 Node.js）的桥梁。在 Monty 中，AI 代码完全没有操作系统访问权，*唯一*与外界交互的方式就是通过开发者明确注册的外部函数。
- **Snapshot / Resume（快照与恢复）：** 在程序执行到一半时暂停，将整个调用栈、变量与指令指针序列化成极小的字节数组（**Snapshot**），存入数据库或发送到另一台机器，之后再反序列化从中断的那一行继续执行（**Resume**）。

### 关键术语速查表

| 术语 | 白话解释 | 在 Code Mode 中的核心角色 |
| :--- | :--- | :--- |
| **MCP / JSON-RPC** | 通过 JSON 消息连接 LLM 与外部工具的标准协议 | 传统 MCP 将每个端点暴露为独立工具，导致 Schema 过多与多轮往返开销 |
| **Token Bloat** | 过多工具定义或庞大原始数据塞爆 LLM 工作内存 | 推高推理成本、拉长延迟并降低模型准确率 |
| **AST / Bytecode VM** | 将代码解析为语法树并在虚拟机中执行编译后的指令 | 让 Monty 能在解释器层级严格强制内存、递归与执行时间上限 |
| **GIL** | CPython 绑定共享状态的进程级执行锁 | 解释为何不能直接用宿主 Python 的 `exec()` 跑 AI 代码 |
| **Wasm / Pyodide** | 编译至 WebAssembly 执行的完整 CPython | 隔离性高，但约 2.8 秒的启动延迟对每轮 Agent 脚本来说太重 |
| **V8 Isolate** | 边缘计算与无服务器常用的轻量级 JS/Wasm 沙盒 | 适合 JS Code Mode；Monty 为 Python 提供同等速度的原生解法 |
| **FFI / 外部函数** | 沙盒向宿主端请求能力的受控回调边界 | 彻底隐藏文件系统、网络与机密密钥，只开放审计过的函数接口 |
| **Snapshot / Resume** | 将 VM 执行中状态冻结为字节并于日后接续执行 | 支持持久化工作流、异步等待与人工审批（Human-in-the-loop） |

---

## 2. 架构演进：从 JSON Tool Calling 到 Code Mode MCP

要理解 Pydantic 为什么要打造 Monty，可以先回顾 2023 至 2026 年间 Agent 工具调用架构的三个演进阶段：

1. **第一阶段 — 顺序 JSON Tool Calling（2023–2024）：** 开发者把每个能力（`get_user`、`list_orders`、`get_invoice`）写成 JSON Schema 放进 System Prompt。若要串联三个端点，模型就得跟服务器来回三次；更糟的是，每一次工具返回的完整 JSON 都会被塞进对话记录，在下一轮重新计算 Token。
2. **第二阶段 — 标准化 MCP 服务器（2024–2025）：** MCP 统一了 IDE、桌面端与云端 Agent 发现与调用工具的接口。但当企业把 GitHub、Jira、Slack 与云端基建 API 全接上 MCP 后，规模瓶颈随之浮现：光是在对话开始前加载上百个工具的 JSON 定义，就会吃掉数万个 Token。
3. **第三阶段 — Code Mode 与程序化工具调用（2025–2026）：** Anthropic（*Code Execution with MCP* / *Programmatic Tool Calling*）、Cloudflare（*Code Mode* MCP）与 HuggingFace（`smolagents`）先后验证了一个关键事实：**LLM 在预训练阶段看过数十亿行真实的 Python 与 TypeScript 代码。** 让模型直接写 `for` 循环、`if` 过滤条件或 `asyncio.gather()` 并发调用，远比让它一轮一轮拼接 JSON-RPC 更自然、更少出错。对 Agent 而言，上百个工具被浓缩成单一 `run_code`（或 `search` + `execute`）接口。

在第三阶段中，唯一缺席的拼图就是**专为 Python 打造的轻量沙盒**——过去团队往往只能在“不安全的 `exec()`”、“笨重的本机 Docker 容器”或“需要跨网络调用的云端沙盒”之间做痛苦妥协。

---

## 3. 为什么传统沙盒不适合高频 Agent 循环？

当 Agent 在推理循环中需要高频执行短小的 AI 生成脚本时，沙盒的启动延迟与运维复杂度会直接决定系统能否落地。

传统沙盒采取的是**“由全到无（反向锁定）”**的思路：先启动一个完整的 Linux 容器或微虚拟机（拥有完整文件系统、网络栈、操作系统调用与完整 CPython），再靠 `seccomp`、AppArmor、网络命名空间与只读挂载逐一封锁危险操作。正如 Cursor 工程团队在探讨 Agent 沙盒时指出的，要在 Linux、macOS 与 Windows 上维持一致且无漏洞的封锁边界，维护成本极高且极易遗漏。

**Pydantic Monty 则反其道而行（“由左向右，默认零权限”）：**

- **默认完全隔离：** 在 Monty 沙盒内，文件系统、环境变量与网络**根本不存在**。没有 `os.system`、没有 `socket`，也没有任何环境密钥可被窃取。
- **通过外部函数明确授权：** 宿主端只将允许调用的函数、输入参数与虚拟挂载点注入沙盒。
- **零外部依赖嵌入：** Monty 只是一个约 4.5 MB 的包（Python 版 `pydantic-monty`、JS/TS 版 `@pydantic/monty`、Rust 版 `monty`），在 CPython 中运行仅增加约 5 MB 内存——不需要 Docker Daemon、不需要 Sidecar 容器，也不需要第三方云端 API Key。

<figure class="mfig">
  <img src="/images/pydantic-monty-code-mode/fig02-monty-vs-containers-zh-hans.svg" alt="Pydantic Monty 与 Docker、云端沙盒、Pyodide 在启动延迟、内存占用与状态快照大小之对比图" loading="lazy" />
  <figcaption>图 2 — 主流 Python 沙盒执行环境的延迟与架构对比。Monty 将 Rust 字节码虚拟机直接嵌入宿主进程，彻底消除容器启动与 Wasm 初始化开销。</figcaption>
</figure>

### 执行环境对比：Monty vs. 传统替代方案

| 比较维度 | Pydantic Monty (OSS) | Docker 容器 | 云端沙盒服务 (E2B / Modal) | Pyodide (Wasm CPython) |
| :--- | :--- | :--- | :--- | :--- |
| **冷启动延迟** | **~4.5 µs**（0.004 ms；含 `ty` 类型检查约 4.8 ms；池化 `<1 ms`） | ~195 ms | ~1,000 ms – 1,500 ms+ | ~2,800 ms |
| **安全模型** | **能力白名单**（默认无 OS / 文件 / 网络） | 操作系统隔离（需手动封锁 Syscall 与网络） | 远端微虚拟机 / 容器隔离 | Wasm 线性内存沙盒 |
| **状态快照大小** | **个位数 KB**（VM 状态直接序列化） | 原生不支持执行中可携快照 | 数 GB（完整 VM 内存快照） | 庞大的 Wasm 堆序列化 |
| **部署与运维** | `uv add pydantic-monty`（约 4.5 MB） | 需维护 Docker Daemon 与镜像 | 需外部云端账号与跨网调用 | 浏览器 / Node Wasm 包 |
| **第三方 C 扩展库** | 不支持（通过宿主端转接函数与 Dataclass） | 支持（完整 `pip` 生态） | 支持（完整 `pip` 生态） | 部分支持（需 Wasm 编译版） |
| **最适合场景** | **Code Mode 编排、数据过滤、高频 Agent** | 需执行任意 `pip` 与完整编译的开发任务 | 长时间运行且需完整 Linux Shell 的 Coding Agent | 浏览器前端交互式 Notebook |

*注：以上延迟数据整理自 Pydantic 官方公开基准测试（`pydantic.dev/articles/pydantic-monty` 与 `github.com/pydantic/monty`）。*

---

## 4. 深入 Monty 核心：Rust VM、`ty` 类型检查与快照恢复机制

Monty **不是**把 CPython 拔掉内置函数的阉割版，也不是编译成 Wasm 的 Python，而是一个以 Rust 从零打造的 Python 3.15 目标解释器，具备四大技术支柱：

1. **Ruff 解析器 + 自研 Rust 字节码 VM：** Monty 使用 Ruff 经过大量实战验证的 Rust Python 解析器，将 AI 生成的代码编译为专属字节码，并在 VM 内部强制执行内存上限、递归深度与执行超时保护。
2. **内置 Astral `ty` 静态类型检查：** 在执行任何一行指令前，Monty 可先用内置的极速 Rust 类型检查器 [`ty`](https://docs.astral.sh/ty/)，对照宿主端提供的类型存根（`type_check=True`，基准测试总耗时约 4.8 ms）。若 LLM 幻觉写错参数名称或把 `str` 传给预期 `int` 的函数，在真正调用外部 API 前就会被精准拦截并回报给模型修正。
3. **外部函数回调（暂停并分派）：** 当沙盒内的脚本调用注册的外部函数（例如 `get_temp(lat, lng)` 或 `query_db(sql)`）时，Monty VM 会暂停执行，通过 FFI 边界将参数交给宿主应用程序，等待同步或异步结果后再把返回值送回 VM。整个过程中，沙盒**完全看不到**数据库密码、HTTP Client 或任何机密凭证。
4. **KB 级状态快照与恢复（Snapshot / Resume）：** 由于整个 VM 调用栈与内存都由 Rust 掌控，Monty 能将执行到一半的状态序列化为仅几 KB 的字节（`dump` / `load`）。当外部函数需要等待人工审批（Human-in-the-loop）或长耗时的异步工作流时，服务器只需把这几 KB 存入 Redis 或 Postgres 并释放内存，数小时后仍可在另一台 Worker 机器上从原处无缝接续执行。

```python
import pydantic_monty

code = "print(f'{get_greeting(tone=\"friendly\")} {place}')"
type_stubs = """
def get_greeting(tone: str) -> str: ...
place: str
"""

m = pydantic_monty.Monty(
    code,
    inputs=["place"],
    external_functions=["get_greeting"],
    type_check=True,
    type_check_stubs=type_stubs,
)

def get_greeting(tone: str) -> str:
    return "Hello" if tone == "friendly" else "Greetings"

m.run(inputs={"place": "World"}, external_functions={"get_greeting": get_greeting})
```

---

## 5. Code Mode + Monty 如何解决 MCP 大数据 Context 难题

将 **Code Mode** 与 **Monty** 结合，最大的实战价值就是彻底解决**大数据导致的 Context Window 耗尽问题**。

我们可以从两个具体场景看出差异：

### 场景 A：多步骤依赖并发（天气查询 Agent 基准测试）

在 Pydantic 官方的天气 Agent 基准测试中（使用 Claude Sonnet 4.5 比较伦敦与巴黎的天气，串联 `get_lat_lng`、`get_temp` 与 `get_weather_description` 三个工具）：

- **传统 JSON Tool Calling：** 因为后续工具依赖前一步的输出，模型必须进行 **4 到 7 轮顺序往返**。总计耗时 **12.2 秒**、消耗 **4.1k 输入 Token**、480 输出 Token、成本 **\$0.019**。
- **Code Mode + Monty：** 模型直接写出**一段**包含 `asyncio.gather()` 的 Python 脚本，先并发查询两座城市的坐标，再并发查询气温，最后并发获取天气描述并组装返回字典。总计只需 **2 次 LLM 调用**、耗时 **9.1 秒**、输入降为 **3.3k Token**、输出 493 Token、成本 **\$0.017**。

### 场景 B：在数据进入 LLM 之前先完成数 MB 级过滤

天气示例的返回数据很小，省下的 Token 还不算惊人；但换成实务中常见的“用 Playwright + BeautifulSoup 爬取 AI 厂商定价网页”、“从 Postgres 捞取 500 条客服工单”或“扫描 10,000 行 Kubernetes 日志”时，差距就会呈指数级放大：

- **没有 Code Mode 时：** 每次工具调用的原始输出都会直接塞进对话历史。光是一份完整 HTML 网页或 500 条 JSON 数组，就能瞬间灌入 **50,000+ Token**，不仅后续每一轮都要重复付费，还会让模型在噪声中迷失重点。
- **采用 Code Mode + Monty 后：** 宿主端只暴露 `open_page()` 与 `beautiful_soup()`（返回轻量的 `Tag` dataclass 接口而非原始 CPython 对象）或 `fetch_logs()`。LLM 写出的 Python 脚本会在 Monty 沙盒内完成循环遍历、CSS 选择器提取、字段清洗与聚合计算，最后**只把符合条件的 5 条精炼结果**（仅数百字节）返回进 Context Window。

<figure class="mfig">
  <img src="/images/pydantic-monty-code-mode/fig03-large-data-flow-zh-hans.svg" alt="数据流向对比图：传统 MCP JSON Tool Calling 将庞大数据灌入 LLM Context Window，而 Code Mode + Monty 在沙盒内完成过滤与聚合" loading="lazy" />
  <figcaption>图 3 — Code Mode + Monty 消除大数据 Token 膨胀的数据流向对比：庞大的 API 响应、HTML 树与多轮循环全数留在宿主与沙盒边界内消化，只有最终精炼摘要进入 LLM 上下文。</figcaption>
</figure>

### 架构能力对比：传统 Tool Calling vs. Code Mode (Monty)

| 评估维度 | 传统 JSON Tool Calling | Code Mode + Monty |
| :--- | :--- | :--- |
| **控制流程（循环 / `if` / 错误处理）** | 由 LLM 通过多轮网络往返控制 | 在单一回合内于 Python 确定性执行 |
| **并发执行能力** | 仅限模型单轮同时发出多个独立工具调用 | 可通过 `asyncio.gather()` 编排跨阶段依赖并发 |
| **大数据负载（HTML / 日志 / 报表）** | 原始数据直接灌入 Context Window，Token 成本暴增 | 于沙盒内就地过滤与聚合，仅返回精炼结论 |
| **工具定义开销** | 每轮请求都需携带数十个 JSON Schema | 仅需单一 `run_code` 工具搭配精简 Python 类型存根 |
| **执行前类型防呆** | 调用当下才做 JSON 参数验证 | 执行前即以 `ty` 对整段脚本进行静态类型检查 |
| **跨时段暂停与恢复** | 依赖重放冗长的对话历史 | 直接将 VM 状态序列化为几 KB 快照（`dump` / `load`） |

---

## 6. 限制与实务选型建议

Monty 刻意保持极简设计，在引入生产环境前，工程团队应清楚掌握它的适用边界：

- **不直接支持任意 `pip` 包：** Monty 实现的是专为 Agent 优化的 Python 3.15 子集（支持函数、`async`/`await`、闭包、推导式、f-string、类型标注，以及 `sys`、`typing`、`asyncio`、`pathlib` 等核心模块，`re`、`datetime`、`json` 亦陆续完善中），但不支持直接在 VM 内加载 NumPy、Pandas 或 C 扩展库。若业务需要复杂数据科学运算，正确做法是在**宿主端通过外部函数提供接口**（例如将 DuckDB、Polars 或 BeautifulSoup 封装成干净的类型函数与 Dataclass），让沙盒负责调度而非直接运行底层库。
- **语法覆盖度持续演进：** 用户自定义 `class`、`match` 语句与上下文管理器（`with`）仍在持续补齐中；不过通过宿主端返回 `dataclass`，沙盒内的代码已经能流畅读取属性与调用对象方法。
- **何时仍应选用完整容器：** 如果你要打造的是像 Claude Code 或 Cursor 这类需要真实 Linux 文件系统、`bash`、`git` 编译器与任意 `pip install` 的交互式开发 Agent，Docker 容器或云端微虚拟机（Modal、E2B、Daytona）依然是不可替代的选择。

**总结来说：** 绝大多数企业自动化与数据处理型 Agent 并不需要一整套 Linux 内核——它们真正需要的只是循环、条件判断、异步并发与安全的本地数据过滤。**Pydantic Monty** 用微秒级启动的 Rust 字节码虚拟机取代笨重容器，让 Code Mode 真正成为每个 Python 团队都能轻松引入的标准组件。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES &amp; REFERENCES</span> <a href="https://pydantic.dev/articles/pydantic-monty" target="_blank" rel="noopener noreferrer">Pydantic Monty: you probably don't need a full sandbox</a> · <a href="https://github.com/pydantic/monty" target="_blank" rel="noopener noreferrer">pydantic/monty</a> · <a href="https://pydantic.dev/docs/ai/harness/code-mode/" target="_blank" rel="noopener noreferrer">Pydantic AI Code Mode</a> · <a href="https://www.anthropic.com/engineering/code-execution-with-mcp" target="_blank" rel="noopener noreferrer">Code execution with MCP: Building more efficient agents (Anthropic)</a> · <a href="https://blog.cloudflare.com/code-mode-mcp/" target="_blank" rel="noopener noreferrer">Code Mode: give agents an entire API in 1,000 tokens (Cloudflare)</a></p>
