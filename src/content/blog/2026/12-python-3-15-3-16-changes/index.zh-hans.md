---
title: "Python 3.15 与 3.16 新特性全解析：延迟导入、Tachyon、空值合并与性能跃升"
description: "截至 2026 年 12 月 19 日的完整指南：涵盖稳定版 Python 3.15.3（PEP 810 延迟导入、PEP 814 frozendict、PEP 799 Tachyon 性能分析器、JIT 与 Win64 尾调用加速）与 Alpha 测试版 Python 3.16.0a3（PEP 824 ??、正则表达式集合运算、TLS ECH、uuid7 最高 30 倍加速）。"
pubDate: 2026-12-19T13:35:00+01:00
category: "Python"
tags: ["Python", "Python 3.15", "Python 3.15.3", "Python 3.16", "Python 3.16.0a3", "PEP 810", "PEP 814", "PEP 686", "PEP 799", "Tachyon", "PEP 824", "JIT", "Free-Threading", "Performance"]
featured: false
author: "Alex.Hsiao"
readTime: "约 12 分钟"
cardImage: "./cover.webp"
cardImageAlt: "Python 3.15 与 3.16 新特性专题封面，展示 PEP 810 延迟导入、Tachyon 采样分析器与 PEP 824 空值合并运算符"
---

# Python 3.15 与 3.16 新特性全解析：延迟导入、Tachyon、空值合并与性能跃升

截至 **2026 年 12 月 19 日**，Python 开发者正站在双轨并行的重要节点。**Python 3.15** 已正式进入生产环境可用阶段：`3.15.0` 于 **2026 年 10 月 9 日**发布，最新错误修复版 **`3.15.3`** 于 **2026 年 12 月 8 日**发布，安全修复支持将持续至 **2031 年 10 月**。另一方面，**Python 3.16** 仍处于早期 Alpha 阶段（`3.16.0a3`，于 **2026 年 12 月 15 日**发布），Beta 1 功能冻结预计落在 **2027 年 5 月 4 日**，正式版 `3.16.0` 预计于 **2027 年 10 月 5 日**发布，安全修复支持至 **2032 年 10 月**。本文明确区分 **Python 3.15 已上线的稳定特性**与 **Python 3.16.0a3 已合并的草案变更**，结合官方基准测试数据与 Tachyon 可视化图表，并在文末提供实用升级检查清单。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://docs.python.org/3.15/whatsnew/3.15.html" target="_blank" rel="noopener noreferrer">What's new in Python 3.15 — Python 3.15.3 documentation</a> · <a href="https://docs.python.org/3.16/whatsnew/3.16.html" target="_blank" rel="noopener noreferrer">What's new in Python 3.16 — Python 3.16.0a3 documentation</a> · <a href="https://peps.python.org/pep-0790/" target="_blank" rel="noopener noreferrer">PEP 790 – Python 3.15 Release Schedule</a> · <a href="https://peps.python.org/pep-0826/" target="_blank" rel="noopener noreferrer">PEP 826 – Python 3.16 Release Schedule</a></p>

## 发布时间表：稳定版 3.15 与 Alpha 测试版 3.16

在采用新语法或规划运行环境升级之前，请先确认两个分支的成熟度差异。Python 3.15 的功能已经定案，适合立即进行生产环境升级评估；Python 3.16 的项目则反映 `3.16.0a3` 现状，在 Beta 1 功能冻结前仍可能调整。

| 项目 | Python 3.15（稳定版） | Python 3.16（早期 Alpha） |
| :--- | :--- | :--- |
| **当前版本（2026-12-19）** | `3.15.3`（2026-12-08 发布） | `3.16.0a3`（2026-12-15 发布） |
| **正式版 / 功能冻结** | `3.15.0` 已于 2026-10-09 发布 | Beta 1 冻结预计 2027-05-04 |
| **最终正式版** | 已发布（目前处于错误修复期） | `3.16.0` 预计 2027-10-05 |
| **安全修复期限** | 2031 年 10 月 | 2032 年 10 月 |
| **发布时间表 PEP（Python Enhancement Proposal）** | [PEP 790](https://peps.python.org/pep-0790/) | [PEP 826](https://peps.python.org/pep-0826/) |
| **建议使用场景** | 生产环境升级与新服务部署 | CI（持续集成）兼容性测试与前期技术评估 |

<figure class="mfig">
  <img src="/images/python-3-15-3-16/python-315-316-timeline.zh-hans.svg" alt="Python 3.15 稳定版（2026-10-09 发布 3.15.0、2026-12-08 发布 3.15.3、2031 年 10 月终止支持）与 Python 3.16 Alpha 版（2026-12-15 发布 3.16.0a3、2027-05-04 Beta 1、2027-10-05 正式版、2032 年 10 月终止支持）发布时间表" width="960" height="340" loading="eager" />
  <figcaption>图 1 — 截至 2026 年 12 月 19 日的 Python 3.15 与 3.16 发布时间表。实心节点代表已发布版本，虚线节点代表预计里程碑。来源：<a href="https://peps.python.org/pep-0790/" target="_blank" rel="noopener noreferrer">PEP 790</a> 与 <a href="https://peps.python.org/pep-0826/" target="_blank" rel="noopener noreferrer">PEP 826</a>。</figcaption>
</figure>

## Python 3.15：已在生产环境上线的重点特性

Python 3.15 聚焦于更快的启动速度、更安全的默认行为、原生统计式性能分析工具，以及为自由线程（Free-Threading，移除全局解释器锁 **GIL**, Global Interpreter Lock 的构建）打下更稳固的 C **API**（Application Programming Interface，应用程序接口）基础。

### 显式延迟导入（PEP 810）

命令行工具与大型应用程序往往在启动时耗费数百毫秒导入当次根本不会执行的模块。[PEP 810](https://peps.python.org/pep-0810/) 通过全新的软关键字 `lazy` 引入显式、需主动启用的**延迟导入**机制：

```python
lazy import json
lazy from pathlib import Path

def load_config(raw: str) -> dict:
    # 仅在这里第一次引用 `json` 时才会真正加载模块
    return json.loads(raw)

def read_text(path: str) -> str:
    return Path(path).read_text(encoding="utf-8")
```

当解释器遇到延迟导入时，它不会立刻执行目标模块，而是在模块命名空间绑定一个轻量的 `types.LazyImportType` 代理对象；直到代码第一次访问该名称时，Python 才会透明地实例化（加载并缓存）模块。核心设计要点如下：

- **模块作用域限制：** `lazy import` 与 `lazy from` 仅允许出现在模块顶层，不可放在函数、类或 `try`/`except` 块内。
- **双位置回溯（Dual-site tracebacks）：** 若后续加载失败，错误信息会同时标出 `lazy import` 的声明位置与首次引用位置，调试信息非常清晰。
- **全局策略控制：** 运维端可使用 `-X lazy_imports={all|normal}` 或环境变量 `PYTHON_LAZY_IMPORTS` 覆盖行为，也可通过 `sys.set_lazy_imports()` 以代码控制，或以模块内的 `__lazy_modules__` 声明。

<figure class="mfig">
  <img src="/images/python-3-15-3-16/python-315-lazy-import-flow.zh-hans.svg" alt="PEP 810 延迟导入与常规即时导入的流程对照图，说明 types.LazyImportType 代理对象、首次使用时加载与失败时的双位置回溯" width="960" height="360" loading="lazy" />
  <figcaption>图 2 — PEP 810 延迟导入如何通过 <code>types.LazyImportType</code> 代理延后模块加载至首次引用，并在实例化失败时保留双位置回溯。来源：<a href="https://peps.python.org/pep-0810/" target="_blank" rel="noopener noreferrer">PEP 810</a>。</figcaption>
</figure>

### 内置不可变字典、哨兵值与默认 UTF-8 模式

四项提升日常开发体验与安全性的 PEP 正式进入标准语法与内置类型：

- **`frozendict`（[PEP 814](https://peps.python.org/pep-0814/)）：** 全新内置不可变映射类型，直接继承自 `object` 而非 `dict`。当键与值均可哈希（hashable）时本身也可哈希，与其他映射比较时不区分顺序，并获得标准库支持。
- **哨兵值（[PEP 661](https://peps.python.org/pep-0661/)）：** 内置 `sentinel` 类型取代过去手工编写的 `object()` 占位符，提供语义清晰、可区别于 `None` 且类型友好的单例占位对象。
- **默认启用 UTF-8（8 位 Unicode 转换格式）模式（[PEP 686](https://peps.python.org/pep-0686/)）：** 文本 I/O 现在默认采用 UTF-8，不再受操作系统区域设置影响。如需兼容旧式系统编码，仍可通过 `PYTHONUTF8=0`、`-X utf8=0` 或显式传入 `encoding="locale"` 关闭。
- **推导式解包（[PEP 798](https://peps.python.org/pep-0798/)）：** 列表、集合、字典与生成器推导式现在均可直接配合 `*` 与 `**` 解包。

```python
# PEP 814：内置不可变且可哈希的映射类型
DEFAULT_HEADERS = frozendict({"accept": "application/json", "user-agent": "py315"})

# PEP 661：语义清晰的内置哨兵值
MISSING = sentinel("MISSING")

def fetch_setting(config: frozendict, key: str, default=MISSING):
    return config.get(key, default)

# PEP 798：直接在推导式内解包
nested_lists = [[1, 2], [3, 4], [5]]
flat_list = [*chunk for chunk in nested_lists]            # [1, 2, 3, 4, 5]
merged_set = {*group for group in ({1, 2}, {2, 3})}       # {1, 2, 3}
merged_dict = {**part for part in ({"a": 1}, {"b": 2})}   # {"a": 1, "b": 2}
gen_flat = (*chunk for chunk in nested_lists)             # 惰性生成器
```

### 内置 profiling 包与 Tachyon（PEP 799）

[PEP 799](https://peps.python.org/pep-0799/) 将 Python 性能分析工具整合至全新的 `profiling` 包，并推出 **Tachyon**（`profiling.sampling`）统计式采样分析器，最高采样频率可达 **1,000,000 Hz（1 MHz）**。由于 Tachyon 从外部读取栈帧而无需插桩每一次函数调用，它能以极低额外开销分析运行中的生产服务：

- **子命令：** `attach`（附加至运行中 **PID**，进程 ID）、`run`（启动并分析脚本或模块）、`dump`（查看已保存的采样文件）。
- **采样模式（`--mode`）：** 支持 `wall`、`cpu`、`gil` 与 `exception`。
- **输出与分析标志：** 提供 `--flamegraph`、`--heatmap`、`--gecko`、`--live`、`--async-aware` 与 `--opcodes`。
- **旧模块迁移：** `cProfile` 已移至 `profiling.tracing`；纯 Python 实现的 `profile` 模块已被弃用，预计于 **Python 3.17** 移除。

```bash
# 附加至运行中的进程并生成交互式火焰图 HTML
python -m profiling.sampling attach --mode cpu --flamegraph -o cpu-flame.html 12345

# 运行脚本并启用异步感知（async-aware）墙上时间分析，输出热力图
python -m profiling.sampling run --mode wall --async-aware --heatmap -o heat.html app.py
```

<figure class="mfig">
  <img src="/images/python-3-15-3-16/tachyon-flamegraph.avif" alt="Python 3.15 官方 Tachyon 统计式采样性能分析器火焰图，以宽度展示各函数调用栈的采样占比" width="1200" height="429" loading="lazy" />
  <figcaption>图 3 — 官方 Tachyon（<code>profiling.sampling</code>）火焰图输出，各区块宽度对应采样到的执行时间占比。来源：<a href="https://docs.python.org/3.15/library/profiling.sampling.html" target="_blank" rel="noopener noreferrer">profiling.sampling — Statistical sampling profiler (Tachyon)</a>。</figcaption>
</figure>

<figure class="mfig">
  <img src="/images/python-3-15-3-16/tachyon-heatmap.avif" alt="Python 3.15 官方 Tachyon 统计式采样性能分析器源代码热力图，以颜色深浅标示热点代码行" width="1128" height="219" loading="lazy" />
  <figcaption>图 4 — 官方 Tachyon 逐行热力图输出，直接将执行热点对应至源代码行号。来源：<a href="https://docs.python.org/3.15/library/profiling.sampling.html" target="_blank" rel="noopener noreferrer">profiling.sampling — Statistical sampling profiler (Tachyon)</a>。</figcaption>
</figure>

### 标准库、类型系统、C API 与自由线程

除了主要语言特性外，Python 3.15 也强化了包初始化、静态类型与 C 扩展生态：

- **标准库与包机制：** [PEP 791](https://peps.python.org/pep-0791/) 新增 `math.integer` 整数专用数学函数；Unicode 支持升级至 **Unicode 17.0.0**；[PEP 829](https://peps.python.org/pep-0829/) 引入 `.start` 文件，逐步取代在 `.pth` 文件中直接执行 `import` 的做法。
- **类型系统强化：** [PEP 728](https://peps.python.org/pep-0728/) 为 `TypedDict` 新增 `closed` 与 `extra_items`；[PEP 747](https://peps.python.org/pep-0747/) 引入 `typing.TypeForm[T]`；[PEP 800](https://peps.python.org/pep-0800/) 新增 `@typing.disjoint_base` 以协助类型检查器推断互斥基类。
- **C API 与 ABI（Application Binary Interface，应用程序二进制接口）：** [PEP 803](https://peps.python.org/pep-0803/) 定义供自由线程构建使用的稳定 ABI **`abi3t`**，搭配 [PEP 793](https://peps.python.org/pep-0793/)（`PyModExport_*` 入口点）与 [PEP 820](https://peps.python.org/pep-0820/)（`PySlot`）。此外还有 [PEP 782](https://peps.python.org/pep-0782/) 的 `PyBytesWriter` 与 [PEP 788](https://peps.python.org/pep-0788/) 的解释器终止防护机制。
- **可观测性、官方二进制与内存分配器：** [PEP 831](https://peps.python.org/pep-0831/) 默认保留**帧指针（frame pointers）**，让 `perf`、eBPF 等原生分析器能够同时展开 Python 与 C 栈。macOS 官方安装包现在默认启用**自由线程（Free-Threading）**；Windows 64 位官方二进制启用**尾调用解释器（tail-calling interpreter，通过尾调用分发字节码以减少分支预测失误）**（以 **MSVC** 18 / Microsoft Visual C++、VS 2026 编译）；`PyMem_RawMalloc()` 默认改用 **`mimalloc`**。

### Python 3.15 官方基准测试与安全修复（3.15.2 / 3.15.3）

Python 3.15 官方发布说明中的 `pyperformance` 与微基准测试显示多项显著加速：

- **实验性 JIT（Just-In-Time，即时编译）编译器：** 升级至 **LLVM 21**（Low Level Virtual Machine 编译器基础设施），引入追踪前端（tracing frontend）、基础寄存器分配与引用计数消除优化，在 x86-64 Linux 取得 **7–8%** 几何平均加速（`pyperformance` 套件各项目比率的乘积平均），在 AArch64 macOS 取得 **11–12%** 加速。
- **Windows 64 位尾调用解释器：** 使用 MSVC 18（VS 2026 18.1.1）编译并在 Ryzen 7 5800X 实测，取得 **15–20%** 几何平均加速（大型库约 **14%**，小型长运行脚本最高达 **40%**）。
- **`base64` 模块：** 编码速度达 **2×**、解码速度达 **3×**；Ascii85、Base85、Z85 与 Base32 改以 C 实现，性能提升约 **100×**（Ascii85/Base85/Z85 内存占用减少约 **100×**）。
- **`csv.Sniffer.sniff()`：** 最高提升 **1.6×**。
- **重点安全与小版本修复：** **`3.15.2`** 更新 `ssl` 模块以拒绝已泄露的 **eMudhra** 中间 **CA**（证书颁发机构）密钥（**CVE 2026-115557**，常见漏洞与披露编号）；**`3.15.3`** 修复所有 limited C API 版本上将引用计数操作 `Py_INCREF`/`Py_DECREF` 作为函数调用的行为。

## Python 3.16（Alpha 3）：抢先一览下一代变革

> **Alpha 草案提醒：** 本节内容均对应 **`Python 3.16.0a3`**（2026 年 12 月 15 日发布）。在 **2027 年 5 月 4 日**预计的 Beta 1 功能冻结之前，所有新功能与移除项仍可能调整，请勿将 Alpha 版本部署至生产环境。

### 空值合并运算符（PEP 824）

已于 **2026 年 11 月 24 日**定案为 Final 的 [PEP 824](https://peps.python.org/pep-0824/) 引入空值合并运算符 **`??`**。与会对所有假值（`0`、`""`、`[]`、`False`）触发回退值的 `or` 不同，`??` 仅在左侧为 `None` 时才会求值并返回右侧操作数：

```python
def resolve_timeout(configured: int | None) -> int:
    # 若用 `or`，configured=0 会被误判为假值而覆盖成 30！
    wrong = configured or 30
    # 使用 `??`（PEP 824），仅在为 None 时才使用默认值：
    return configured ?? 30

assert resolve_timeout(0) == 0        # 保留 0
assert resolve_timeout(None) == 30    # None 改返回 30
assert ("" ?? "guest") == ""          # 保留空字符串
assert ([] ?? ["default"]) == []      # 保留空列表
```

### 正则表达式、TLS ECH 与标准库新增项

- **`re` 正则表达式升级：** 新增 **UTS #18**（Unicode 技术标准第 18 号：Unicode 正则表达式）集合运算——差集 `[A--B]`、交集 `[A&&B]`、并集 `[A||B]`——以及嵌套字符类（例如 `[a-z--[aeiou]]`）与 Unicode 属性转义 `\p{...}` / `\P{...}`。
- **`ssl` 加密客户端问候（ECH）：** 搭配 **OpenSSL 4.0+** 支持 **ECH**（Encrypted Client Hello），能在 **TLS**（传输层安全协议）握手期间加密目标主机名（SNI，服务器名称指示）等敏感信息。
- **Unicode 18.0.0 与标准库便利功能：** Unicode 升级至 **18.0.0**；`iter()` 与 `aiter()` 新增 `stop_exception` 参数；`ZipFile` 新增 `remove()` 与 `repack()`；`concurrent.interpreters.Interpreter` 成为上下文管理器（context manager）；移除未使用的 `DELETE_DEREF` 字节码指令。

### 已合并于 3.16.0a3 的性能提升

即使仍处于 Alpha 3，多项高回报的性能优化已经合并并完成量化测量：

| 工作负载 / 操作 | `3.16.0a3` 加速与内存变化 | 背后关键改动 |
| :--- | :--- | :--- |
| `uuid.uuid7()`（通用唯一标识符 UUID v7） | **29.64× 加速** | `_uuid` 新增 C 实现 |
| `uuid.uuid4()` | **15.01× 加速** | `_uuid` 新增 C 实现 |
| `uuid.UUID(str)` | **6.76× 加速** | C 加速字符串解析 |
| `str(uuid)` | **6.66× 加速** | C 加速字符串格式化 |
| `uuid.UUID(bytes)` | **5.16× 加速** | C 加速构建流程 |
| `ast.parse()`（抽象语法树 AST） | **约 16% 加速**、**内存减少 52%** | 内联属性搭配共享键表 |
| `async_generators`（`pyperformance`） | **约 30% 加速** | 异步生成器解释器优化 |

<figure class="mfig">
  <img src="/images/python-3-15-3-16/python-315-316-benchmarks.zh-hans.svg" alt="横向柱状图对照 Python 3.15 官方基准测试（Linux/macOS JIT、Win64 尾调用、base64 编解码、csv.Sniffer）与 Python 3.16.0a3 基准测试（uuid4、uuid7、UUID 解析、ast.parse、async_generators）" width="960" height="400" loading="lazy" />
  <figcaption>图 5 — Python 3.15 与 Python 3.16.0a3 官方公开性能提升总览，涵盖几何平均加速（JIT、Win64 尾调用、<code>async_generators</code>、<code>ast.parse()</code>）与标准库微基准测试（<code>base64</code>、<code>csv.Sniffer</code>、<code>uuid</code>）。来源：<a href="https://docs.python.org/3.15/whatsnew/3.15.html" target="_blank" rel="noopener noreferrer">Python 3.15 What's New</a> 与 <a href="https://docs.python.org/3.16/whatsnew/3.16.html" target="_blank" rel="noopener noreferrer">Python 3.16 What's New</a>。</figcaption>
</figure>

### 平台支持与 3.16.0a3 主要移除项

Apple 生态构建支持持续扩大：`3.16.0a3` 加入 **tvOS**、**watchOS** 与 **visionOS** 构建支持（目前尚未成为 [PEP 11](https://peps.python.org/pep-0011/) 正式支持层级），并为 **iOS** 新增自由线程与调试构建配置。同时，内置的 **`libmpdec`** 库已被移除，从源码编译 CPython 时须改为链接系统级 `libmpdec`。

以下旧版 API 已于 `3.16.0a3` **正式移除**：

| 已移除的 API / 功能 | 建议替代方案 / 迁移行动 |
| :--- | :--- |
| `asyncio` 事件循环策略系统与 `asyncio.iscoroutinefunction()` | 改用 `inspect.iscoroutinefunction()` 与自定义 `loop_factory` |
| `_pyio` 模块 | 改用标准 `io` 模块 |
| `array` `'u'` 格式码 | 改用 `'w'`（`Py_UCS4`）格式码 |
| `annotationlib.ForwardRef._evaluate()` | 改用公开的 `annotationlib` 求值辅助函数 |
| `shutil.ExecError` | 改捕获 `OSError` / `subprocess.SubprocessError` |
| `sys._enablelegacywindowsfsencoding()` | 改用标准 UTF-8 文件系统编码 |
| `sysconfig.expand_makefile_vars()` | 改用受支持的 `sysconfig.get_config_vars()` 流程 |
| `tarfile.TarFile.tarfile` | 停止访问已移除的内部属性 |
| `ElementTree.write_c14n()` | 改用持续维护的规范化工具 |

## 实用升级检查清单：现在的 3.15.3 与未来的 3.16.0

通过下表一次盘点现在升级至 Python 3.15.3 的行动项，以及提前为 Python 3.16.0 做好的兼容性准备：

| 检查维度 | Python 3.15.3（立即执行） | Python 3.16.0（2027 准备） |
| :--- | :--- | :--- |
| **部署策略** | 确认第三方 wheel 兼容后（特别是 `abi3t` 与自由线程需求）可升级测试与生产环境 | 在 CI 加入 *allow-failure* 的 `3.16.0a3` 测试矩阵，尽早捕获破坏性变更 |
| **安全与 C API** | 直接升至 **`3.15.3`**，获取 `3.15.2` 的 eMudhra CA 封禁（CVE 2026-115557）与 `3.15.3` limited API 修复 | 若自行编译 CPython，请确认构建环境已安装系统版 `libmpdec` |
| **启动与性能** | 将大型 **CLI**（命令行界面）或可选依赖改用 `lazy import`（PEP 810）；测试 Win64 尾调用二进制与实验性 JIT | 避免提前为 `uuid` 或 `ast.parse()` 做微优化，升级后再重新测量 |
| **编码与 I/O** | 在默认 UTF-8 模式（PEP 686）下运行测试；仅对旧式系统保留 `encoding="locale"` 或 `PYTHONUTF8=0` | 确认代码已完全移除 `_pyio` 与 `sys._enablelegacywindowsfsencoding()` |
| **性能分析与观测** | 改用 **Tachyon**（`profiling.sampling`）进行低开销分析，并于 Python 3.17 前淘汰 `profile` | 保留原生构建的帧指针（`PEP 831`）以维持完整栈展开能力 |
| **异步与移除项** | 开始盘点 `asyncio` 事件循环策略与 `asyncio.iscoroutinefunction()` 调用点 | 在 Beta 1（2027-05-04）前清除上述 9 项已移除 API |

无论您计划在本季度引入 **Python 3.15.3** 以获得延迟导入、Tachyon 采样分析与 Win64 性能提升，还是准备在 CI 中提前跟踪 **Python 3.16.0a3** 的 `??` 与 `30×` `uuid7()` 变革，将稳定版与 Alpha 草案分轨管理都能大幅降低升级风险与重构成本。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://docs.python.org/3.15/whatsnew/3.15.html" target="_blank" rel="noopener noreferrer">What's new in Python 3.15 — Python 3.15.3 documentation</a> · <a href="https://docs.python.org/3.16/whatsnew/3.16.html" target="_blank" rel="noopener noreferrer">What's new in Python 3.16 — Python 3.16.0a3 documentation</a> · <a href="https://docs.python.org/3.15/library/profiling.sampling.html" target="_blank" rel="noopener noreferrer">profiling.sampling — Statistical sampling profiler (Tachyon)</a> · <a href="https://www.python.org/downloads/release/python-3150/" target="_blank" rel="noopener noreferrer">Python Release Python 3.15.0</a> · <a href="https://www.python.org/downloads/release/python-3153/" target="_blank" rel="noopener noreferrer">Python Release Python 3.15.3</a> · <a href="https://www.python.org/downloads/release/python-3160a3/" target="_blank" rel="noopener noreferrer">Python Release Python 3.16.0a3</a> · <a href="https://peps.python.org/pep-0790/" target="_blank" rel="noopener noreferrer">PEP 790 – Python 3.15 Release Schedule</a> · <a href="https://peps.python.org/pep-0826/" target="_blank" rel="noopener noreferrer">PEP 826 – Python 3.16 Release Schedule</a> · <a href="https://peps.python.org/pep-0661/" target="_blank" rel="noopener noreferrer">PEP 661</a> · <a href="https://peps.python.org/pep-0686/" target="_blank" rel="noopener noreferrer">PEP 686</a> · <a href="https://peps.python.org/pep-0728/" target="_blank" rel="noopener noreferrer">PEP 728</a> · <a href="https://peps.python.org/pep-0747/" target="_blank" rel="noopener noreferrer">PEP 747</a> · <a href="https://peps.python.org/pep-0782/" target="_blank" rel="noopener noreferrer">PEP 782</a> · <a href="https://peps.python.org/pep-0788/" target="_blank" rel="noopener noreferrer">PEP 788</a> · <a href="https://peps.python.org/pep-0791/" target="_blank" rel="noopener noreferrer">PEP 791</a> · <a href="https://peps.python.org/pep-0793/" target="_blank" rel="noopener noreferrer">PEP 793</a> · <a href="https://peps.python.org/pep-0798/" target="_blank" rel="noopener noreferrer">PEP 798</a> · <a href="https://peps.python.org/pep-0799/" target="_blank" rel="noopener noreferrer">PEP 799</a> · <a href="https://peps.python.org/pep-0800/" target="_blank" rel="noopener noreferrer">PEP 800</a> · <a href="https://peps.python.org/pep-0803/" target="_blank" rel="noopener noreferrer">PEP 803</a> · <a href="https://peps.python.org/pep-0810/" target="_blank" rel="noopener noreferrer">PEP 810</a> · <a href="https://peps.python.org/pep-0814/" target="_blank" rel="noopener noreferrer">PEP 814</a> · <a href="https://peps.python.org/pep-0820/" target="_blank" rel="noopener noreferrer">PEP 820</a> · <a href="https://peps.python.org/pep-0824/" target="_blank" rel="noopener noreferrer">PEP 824</a> · <a href="https://peps.python.org/pep-0829/" target="_blank" rel="noopener noreferrer">PEP 829</a> · <a href="https://peps.python.org/pep-0831/" target="_blank" rel="noopener noreferrer">PEP 831</a></p>
