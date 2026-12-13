---
title: "FastMCP Code Mode Transform 深度解析：解决大型工具目录、海量数据传输与 Code Mode MCP 演进"
description: "深入解析 FastMCP 3.1 的 CodeMode Transform：如何通过渐进式工具发现（BM25 Search、GetSchemas、GetTags）消除上下文膨胀、如何利用 Pydantic Monty 的 Rust 微型沙盒在单次执行中过滤与聚合大型数据集，以及它如何桥接 Cloudflare V8 Code Mode 与 Python MCP 生态。"
pubDate: 2026-12-13T07:42:53+01:00
category: "AI Engineering"
tags: ["FastMCP", "MCP", "Code Mode", "Pydantic Monty", "AI Agents", "Python", "Sandbox", "LLM"]
keywords: ["FastMCP CodeMode", "FastMCP transforms 转换器", "Code Mode MCP", "Model Context Protocol 模型上下文协议", "MontySandboxProvider", "Pydantic Monty Python 沙盒", "渐进式工具发现 Progressive Discovery", "BM25 工具搜索", "MCP 上下文膨胀", "LLM 工具调用延迟 Round-Trip Latency", "Cloudflare Code Mode V8", "Anthropic code execution with MCP", "CodeModeClient FastMCP", "ClientGroup 多服务器 MCP", "MCP Meta-tools 元工具", "LLM 大型数据过滤聚合", "AI Agent 工具编排", "FastMCP 3.1.0"]
featured: false
author: "Alex.Hsiao"
readTime: "12 分钟阅读"
cardImage: ./cover.webp
cardImageAlt: "FastMCP Code Mode Transform 专题封面，呈现渐进式工具发现与 Pydantic Monty Python 微型沙盒的架构桥接"
---

# FastMCP Code Mode Transform 深度解析：解决大型工具目录、海量数据传输与 Code Mode MCP 演进

当 **Model Context Protocol（MCP，模型上下文协议）** 刚开始普及时，将 AI Agent 接入十几个工具非常轻松：注册好函数，MCP Server 把每个工具的名称、描述与完整 JSON Schema 一次发送给模型，大语言模型（LLM）每回合挑选一个工具调用即可。

然而一旦进入企业级规模——面对数百个数据库、SaaS、云端基础设施与内部 API 工具——这种传统循环会在两个地方撞墙。第一，开局就把数百份冗长的 JSON Schema 塞进提示词（Prompt），用户都还没提问就先烧掉数万个 Token；第二，任何多步骤任务都会被迫在 LLM 的上下文窗口（Context Window）里来回进行**往返调用（Round-Trip）**：先捞出 500 条记录、把 500 条记录全部倒进提示词、让 LLM 筛选、再逐条调用下一个工具，周而复始。

**FastMCP 3.1.0** 推出的 `CodeMode` 转换器（`fastmcp.experimental.transforms.code_mode`），正是为了解决这两个瓶颈——而且**完全不需要改写任何既有的工具函数**。`CodeMode` 会将原本庞大的工具目录包装成精简的**元工具（Meta-tools）**，让 LLM 按需发现工具并编写 Python 脚本，直接在隔离的 **Pydantic Monty** 微型沙盒内完成循环、过滤、Join 与聚合计算。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://gofastmcp.com/docs/servers/transforms/code-mode" target="_blank" rel="noopener noreferrer">Code Mode - FastMCP</a> · <a href="https://github.com/PrefectHQ/fastmcp" target="_blank" rel="noopener noreferrer">PrefectHQ/fastmcp</a> · <a href="https://blog.cloudflare.com/code-mode/" target="_blank" rel="noopener noreferrer">Code Mode (Cloudflare Blog)</a> · <a href="https://www.anthropic.com/engineering/code-execution-with-mcp" target="_blank" rel="noopener noreferrer">Code Execution with MCP (Anthropic)</a> · <a href="https://github.com/pydantic/monty" target="_blank" rel="noopener noreferrer">pydantic/monty</a></p>

<figure class="mfig">
  <img src="/images/fastmcp-code-mode-transform/fig01-fastmcp-official.avif" alt="FastMCP 官方项目视觉与 PrefectHQ/fastmcp 生态概览" loading="lazy" />
  <figcaption>图 1 — FastMCP（<code>PrefectHQ/fastmcp</code>）在 v3.1.0 引入实验性的 <code>CodeMode</code> Transform，让任何标准 Python MCP Server 无痛升级为支持渐进式发现与沙盒代码执行的架构。来源：<a href="https://gofastmcp.com/docs/servers/transforms/code-mode" target="_blank" rel="noopener noreferrer">gofastmcp.com/docs/servers/transforms/code-mode</a>。</figcaption>
</figure>

---

## 1. 核心观念白话导读与术语速查表

在拆解 FastMCP 的实现细节前，先用白话厘清 Code Mode 架构中的关键术语：

- **MCP（Model Context Protocol，模型上下文协议）：** 让 AI 客户端（如 Claude Desktop、Cursor 或自建 Agent 框架）通过统一的 JSON-RPC 接口，发现并调用外部服务器工具、资源与提示词的开放标准。
- **Transform（转换器）：** FastMCP 提供的可组合中间件层（通过 `FastMCP(..., transforms=[...])` 挂载），能在不修改底层 `@mcp.tool` Python 函数的前提下，改变工具对外暴露与执行的方式。
- **Meta-tool（元工具）：** 用来“搜索、查询规格或执行其他工具”的高阶工具。启用 `CodeMode` 后，LLM 看到的不再是数百个业务工具，而是 `search`、`get_schema` 与 `execute` 等元工具。
- **Progressive Discovery（渐进式发现）：** 分阶段按需加载工具信息——先看名称与一行摘要，再查精简参数签名，必要时才读取完整 JSON Schema——避免开局就把整个目录倒进上下文。
- **JSON Schema：** 描述工具输入参数名称、类型、枚举（Literal）允许值、默认值与返回结构的机器可读规格契约。
- **BM25（Best Matching 25）：** 经典且轻量的关键词相关性排序算法，FastMCP 内置的 `Search` 工具默认使用 BM25 来匹配自然语言查询与工具名称/描述。
- **Context Bloat（上下文膨胀）：** 因提示词塞满未使用的工具 Schema 与庞大的中间工具返回数据，导致 Token 成本暴增与模型推理质量下降的现象。
- **Round-Trip Latency（往返延迟）：** Agent 每调用一次工具就必须等待结果传回 LLM、让模型重新思考再发出下一次调用的累积时间与 API 成本。
- **SandboxProvider：** FastMCP 定义的沙盒接口协议，用来安全隔离执行 LLM 生成的未知 Python 代码（绝不能直接用原生 `exec()`）。
- **Monty（`pydantic-monty`）：** Pydantic 团队以 Rust 编写的极简安全 Python 解释器（`pydantic/monty`）。不同于启动动辄数百毫秒的 Docker 容器，Monty 具备亚毫秒级（`<1ms`）启动速度，并强制执行内存、时间与递归深度上限。

### 术语速查表

| 术语 | 白话意义 | 在 FastMCP Code Mode 中的角色 |
| :--- | :--- | :--- |
| **MCP** | AI 与外部工具沟通的标准协议 | 定义 `tools/list` 与 `tools/call` |
| **Transform** | 非侵入式的服务器包装层 | 免改 `@mcp.tool` 代码即可切换为元工具 |
| **Meta-tool** | 用来发现或驱动其他工具的工具 | `search`、`get_schema`、`get_tags`、`list_tools`、`execute` |
| **Progressive Discovery** | 分阶段按需加载工具规格 | 将开局 Schema 消耗从数万 Token 压低至 ~1k |
| **BM25** | 关键词相关性排序算法 | 驱动 `Search` 在大型工具目录中精准检索 |
| **Monty (`pydantic-monty`)** | Rust 实现的 Python 微型沙盒 | `MontySandboxProvider` 的默认执行引擎，具 `<1ms` 启动与资源上限 |
| **Context Bloat** | 未使用的 Schema 与原始数据塞爆窗口 | 通过按需发现与沙盒内过滤彻底消除 |
| **Round-Trip Latency** | 每次工具调用都要等 LLM 来回一趟 | 通过在沙盒内执行 Python 循环一次串联多个工具来消除 |

---

## 2. Code Mode MCP 的演进：桥接 Cloudflare V8 与 Pydantic Monty

Code Mode 的概念并非凭空出现，而是源于 AI 工程界的一个共同洞察：**LLM 写代码来编排工具的能力，远胜于在几十回合的 JSON 工具调用之间玩“传话游戏”。**

1. **Cloudflare 的 V8 Code Mode：** Cloudflare 在 [*Code Mode*](https://blog.cloudflare.com/code-mode/) 中率先提出此架构，证明面对动辄上千个端点的 Cloudflare API 时，与其把所有工具定义塞进破百万 Token 的提示词，不如只暴露极简的发现与执行工具，让 LLM 编写 TypeScript/JavaScript，并在具备严格 RPC 绑定的 **V8 Isolate（Dynamic Worker）** 中执行。
2. **Anthropic 的 Code Execution with MCP：** Anthropic 在 [*Code Execution with MCP*](https://www.anthropic.com/engineering/code-execution-with-mcp) 进一步验证了这个模式，展示当 Agent 改用代码组合工具调用与过滤大型中间数据时，Token 消耗与执行效率都能获得数量级的改善。
3. **Python 生态的缺口：** 然而，绝大多数数据工程师、AI Agent 开发者与 MCP Server 作者使用的都是 **Python**，而非 JavaScript。过去要在 Python 环境安全执行 LLM 生成的代码，往往得依赖 Docker 容器、Firecracker microVM 或远程沙盒微服务，带来 200–1,000 ms 以上的冷启动延迟与运维负担。
4. **FastMCP + Pydantic Monty 的桥接：** FastMCP 的 `CodeMode` 正是将 Cloudflare 的架构思想落地到 Python MCP 生态的桥梁。它以零改写的 `Transform` 接口，搭配由 Pydantic 团队以 Rust 打造的 **`MontySandboxProvider`**（`pydantic-monty`），同时兼顾 V8 等级的启动速度与隔离性、原生 Python `async/await` 语法，以及与既有 FastMCP Server / Client 的无缝集成。

| 比较维度 | 传统 MCP | Cloudflare V8 Code Mode | FastMCP `CodeMode` (Monty) |
| :--- | :--- | :--- | :--- |
| **工具暴露方式** | 开局一次送出所有工具与完整 JSON Schema | 极简搜索 + 执行接口 | 可配置的元工具（`search`、`get_schema`、`execute`） |
| **LLM 编写的格式** | 每回合单笔 JSON 工具调用参数 | JavaScript / TypeScript | Python（搭配 `await call_tool()`） |
| **沙盒执行环境** | 无（由 Host 执行单次调用） | V8 Isolate（Dynamic Workers） | Rust 实现的 Python 微型沙盒（`pydantic-monty`） |
| **中间数据流向** | 每次都经过 LLM 上下文窗口 | 留在 V8 Isolate 内存内处理 | 留在 Monty 沙盒内存内处理 |
| **既有服务器改造成本** | 基准线 | 需转写为兼容 Worker 的 RPC 绑定 | **零改写：** 加上 `transforms=[CodeMode()]` 即可 |

---

## 3. 零改写包装：`CodeMode` 如何转换既有的 MCP Server

FastMCP 最优雅的设计之一，就是将 `CodeMode` 实现为**服务器转换器（Transform）**，而非要求开发者重写工具定义。安装扩展包（`pip install "fastmcp[code-mode]"`）后，只需在既有的 `FastMCP` 实例挂载 `CodeMode()`：

```python
from fastmcp import FastMCP
from fastmcp.experimental.transforms.code_mode import CodeMode

mcp = FastMCP("Server", transforms=[CodeMode()])

@mcp.tool
def add(x: int, y: int) -> int:
    """Add two numbers."""
    return x + y

@mcp.tool
def multiply(x: int, y: int) -> int:
    """Multiply two numbers."""
    return x * y
```

你原本的 `@mcp.tool` 函数完全不用动。但当 MCP Client 连接并调用 `tools/list` 时，它不再直接看到 `add` 与 `multiply`，而是看到 `CodeMode` 提供的元工具（`search`、`get_schema`、`execute`）。底层工具依然存在于服务器目录中，当沙盒调用它们时，会通过当前请求的 Context 分派执行，并保留**完全相同的权限与授权检查**。

<figure class="mfig">
  <img src="/images/fastmcp-code-mode-transform/fig02-fastmcp-transform-pipeline-zh-hans.svg" alt="架构图展示 FastMCP CodeMode 如何将原始 MCP 工具转换为渐进式发现元工具与 Monty 沙盒执行管线" loading="lazy" />
  <figcaption>图 2 — FastMCP 的 <code>CodeMode</code> Transform 免改写既有 <code>@mcp.tool</code> 函数，将原始工具目录替换为按需发现的元工具，并通过 <code>MontySandboxProvider</code> 安全执行编排脚本。</figcaption>
</figure>

---

## 4. 渐进式发现（Progressive Discovery）：消除开局 Schema 膨胀

LLM 要写出正确的 Python 调用代码，仍需先知道有哪些工具、以及参数长什么样子。FastMCP 将此设计为 **Token 消耗 vs. 往返次数（Round-Trips）** 的工程权衡：

- **发现阶段越多** ＝ 浪费的 Token 越少（模型只拉取真正需要的规格），代价是多几次 LLM 往返。
- **发现阶段越少** ＝ 延迟更低，代价是开局送出较多未必用得上的 Schema Token。

默认情况下，`CodeMode` 采用**三阶段（Three-Stage）**流程（`Search` → `GetSchemas` → `execute`），并内置四种可自由组合的发现工具与三种详细程度（Detail Levels）。

### 发现工具的三种详细程度

| 详细程度 | 返回内容 | Token 成本 | 适用时机 |
| :--- | :--- | :--- | :--- |
| **`"brief"`** | 工具名称与一行摘要描述 | 最低 | 初步扫描目录（`Search`、`ListTools` 默认值） |
| **`"detailed"`** | 精简 Markdown：参数名、类型、Literal 允许值（最多 8 个）、默认值、必填标记，以及自动展开一层 `$ref`/`$defs` 对象字段 | 中等 | 足以直接写出正确代码（`GetSchemas` 默认值） |
| **`"full"`** | 完整原始 JSON Schema | 最高 | 参数结构深层嵌套、精简格式不足时使用 |

### 内置发现工具与组合模式

1. **`Search`（默认启用）：** 使用 **BM25 排序** 匹配自然语言查询（例如 `search(query="math numbers")`），默认返回 `"brief"` 摘要。支持 `default_limit` 限制返回条数、`tags` 分类筛选（包含 `"untagged"`），也可传入自定义异步 `search_fn` 替换为向量语义搜索。
2. **`GetSchemas`（默认启用）：** 针对指定工具名称返回 `"detailed"` 精简 Markdown 规格，并自动沿着 `$ref` 展开一层 `$defs` 字段（例如 `list[Card]` 会显示为 `items (object[]): id, url, title, …`），大幅减少冗余括号与 JSON 噪声。
3. **`GetTags`（可选）：** 让 LLM 按标签浏览工具分类（`"brief"` 显示标签与数量，`"full"` 列出各标签下的工具）。加入 `GetTags()` 可构成**四阶段**渐进式披露（`GetTags` → `Search` → `GetSchemas` → `execute`），特别适合大型企业目录。
4. **`ListTools`（可选）：** 一次列出整个工具目录。适合少于约 20 个工具的小型服务器，省去多次搜索往返。

若工具目录较小，也可切换为**两阶段**（`Search(default_detail="detailed")` 搭配 `GetSchemas()` 作为 `"full"` 备选），或在极简服务器中采用**单阶段**（`discovery_tools=[]`，直接把工具签名写进 `execute_description`）。

```python
from fastmcp import FastMCP
from fastmcp.experimental.transforms.code_mode import (
    CodeMode,
    GetSchemas,
    GetTags,
    Search,
)

# 适用于大型分类目录的四阶段渐进式发现配置
code_mode = CodeMode(
    discovery_tools=[
        GetTags(),
        Search(default_limit=5),
        GetSchemas(),
    ],
)

mcp = FastMCP("EnterpriseCatalog", transforms=[code_mode])
```

此外，发现工具访问目录时会通过**请求作用域（Request-Scoped）**的 `GetToolCatalog` 函数，方便实现按用户权限动态过滤的自定义发现工具；若后端原本就有工具重名 `search` 或 `execute`，也能通过 `Search(name="find_tools")` 与 `execute_tool_name="run_workflow"` 自定义名称避开冲突。

---

## 5. 在 `MontySandboxProvider` 内处理大型数据集

Schema 膨胀只是问题的一半；在实际的数据工程、CRM、可观测性或电商 MCP Server 中，**工具返回的数据量往往才是真正的上下文杀手**。

假设用户问：“找出 Q3 所有逾期发票，关联查询每位客户的账号等级，列出逾期总金额最高的前三名企业级客户。”

在传统 MCP 中：
1. `list_invoices(quarter="Q3")` 返回 800 条 JSON 对象 → **超过 40,000 个 Token** 直接灌进 LLM 上下文窗口。
2. LLM 读完这 800 条后挑出 60 条逾期发票，接着发出 60 次 `get_customer(id=...)` 调用——耗费**数十次网络与推理往返**，且每回合都要把越来越长的历史记录重送一遍。

改用 FastMCP `CodeMode` 后，LLM 只需写出**一段 Python 脚本**送交 `execute`：

```python
invoices = await call_tool("list_invoices", {"quarter": "Q3", "status": "overdue"})

totals_by_customer = {}
for inv in invoices["items"]:
    cid = inv["customer_id"]
    totals_by_customer[cid] = totals_by_customer.get(cid, 0.0) + inv["amount_due"]

enterprise_totals = []
for cid, total in totals_by_customer.items():
    customer = await call_tool("get_customer", {"customer_id": cid})
    if customer["tier"] == "enterprise":
        enterprise_totals.append({"name": customer["name"], "overdue": total})

enterprise_totals.sort(key=lambda x: x["overdue"], reverse=True)
return enterprise_totals[:3]
```

在 `MontySandboxProvider` 内部发生了三件关键的事：
- `call_tool(name, params)` 是通过 `external_functions` 注入沙盒的**唯一**外部函数。若工具定义了 Output Schema，它会直接返回结构化对象，否则返回文本（单一标量如 `int` 会被包装成 `{"result": ...}`）。
- 800 条发票、循环迭代、客户查询、条件过滤、排序与加总，**全部留在 Monty 沙盒的内存内完成**。
- LLM 在**单一次 `execute` 回合**中，只会收到 `return` 回来的那 3 条精简结果。

<figure class="mfig">
  <img src="/images/fastmcp-code-mode-transform/fig03-token-reduction-architecture-zh-hans.svg" alt="对比图展示传统 MCP 每回合将大量中间数据传回 LLM 上下文与 FastMCP CodeMode 在沙盒内过滤聚合后仅返回最终结果的差异" loading="lazy" />
  <figcaption>图 3 — 传统 MCP 会让每条中间数据流经 LLM 的上下文窗口；FastMCP <code>CodeMode</code> 则把循环、Join 与大型数据过滤留在 <code>MontySandboxProvider</code> 内部执行，只将精简的最终答案返回给模型。</figcaption>
</figure>

---

## 6. 生产环境防护网：资源上限、调用次数限制与 Client 端 Code Mode

在生产环境执行 LLM 生成的代码必须有严格的防护机制。`MontySandboxProvider` 开箱即套用保守的资源上限（`max_feed_duration_secs=30` 秒、`max_memory=100_000_000` bytes 即 100 MB，以及 Monty 默认递归深度 `1,000`），而 `CodeMode` 也提供额外的保护层：

| 防护参数 | 默认值 | 防止的风险 |
| :--- | :--- | :--- |
| **`max_feed_duration_secs`** | `30` 秒 | 沙盒内出现死循环或高耗时计算（不计入等待 Host 工具的时间） |
| **`max_turn_duration_secs`** | 未设置 | 单次 Host 往返之间的沙盒运算超时 |
| **`max_memory`** | `100_000_000`（100 MB） | 沙盒内创建过大列表或字典导致内存耗尽 |
| **`max_recursion_depth`** | `1,000` | 失控的递归函数引发栈溢出 |
| **`max_tool_calls`** | `50` | LLM 写的循环在单次 `execute` 内对后端 API 发出过多请求 |
| **`wall_clock_timeout_secs`** | `None` | 后端工具卡死导致 `execute` 永远无法结束（超时将取消沙盒与进行中的调用） |

如果你的架构需要远程微虚拟机或自定义隔离层，也可以实现 `SandboxProvider` 协议（`async def run(self, code, *, inputs=None, external_functions=None)`），通过 `CodeMode(sandbox_provider=RemoteSandboxProvider())` 替换。

### Client 端的 `CodeModeClient` 与多服务器 `ClientGroup`

如果你无法修改第三方 MCP Server 的代码，FastMCP 也提供 Client 端的 **`CodeModeClient`**（`fastmcp.experimental.client.code_mode`），可直接包装任何标准 `Client`，甚至跨多个服务器的 **`ClientGroup`**：

```python
from fastmcp import Client, ClientGroup
from fastmcp.experimental.client.code_mode import CodeModeClient

group = ClientGroup(
    {
        "weather": Client("https://weather.example.com/mcp"),
        "chat": Client("https://chat.example.com/mcp"),
    }
)
code_mode = CodeModeClient(group, max_tool_calls=20)
```

远程 MCP Server 完全不会看到任何 Python 代码；本地 Monty 沙盒内的每一次 `call_tool()` 都会被自动转换为标准 `tools/call`，并依据命名空间路由到对应的服务器。如果后端工具执行失败，`call_tool()` 会在沙盒内抛出异常，让模型写的 Python 代码甚至能用 `try/except` 自行容错处理。

---

## 7. 选型指南：何时该用 `CodeMode` 与传统 MCP

| 应用场景 | 建议配置 | 原因 |
| :--- | :--- | :--- |
| **小型服务器（< 15 个工具）、单步查询** | 标准 MCP（不加 Transform） | 无需额外发现回合，Schema 直接放进上下文即可 |
| **小型服务器（< 20 个工具）、多步骤编排** | `CodeMode(discovery_tools=[ListTools(), GetSchemas()])` 或单阶段模式 | 省去搜索回合，同时享受 Python 循环串联调用的好处 |
| **中大型目录（20–100+ 个工具）** | 默认 `CodeMode()`（三阶段：`Search` → `GetSchemas` → `execute`） | 通过 BM25 按需加载，大幅削减开局 Schema Token |
| **企业级超大型目录（数百个跨领域工具）** | `CodeMode(discovery_tools=[GetTags(), Search(default_limit=5), GetSchemas()])` | 四阶段渐进式披露，先选标签再搜索，避免检索噪声 |
| **第三方服务器/跨服务器集成** | `CodeModeClient(ClientGroup(...))` | 无需改动远程服务器，即可在 Client 端沙盒跨站编排工具 |

FastMCP 的 `CodeMode` 目前在 v3.1.0 仍标记为实验性功能，发现工具的参数细节还会持续演进；但技术方向已经非常明确——结合**渐进式 BM25/标签发现**与 **Pydantic Monty 亚毫秒级 Python 微型沙盒**，让 MCP Server 不再需要在“工具目录规模”与“上下文窗口效率”之间二选一。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://gofastmcp.com/docs/servers/transforms/code-mode" target="_blank" rel="noopener noreferrer">Code Mode - FastMCP</a> · <a href="https://github.com/PrefectHQ/fastmcp" target="_blank" rel="noopener noreferrer">PrefectHQ/fastmcp</a> · <a href="https://blog.cloudflare.com/code-mode/" target="_blank" rel="noopener noreferrer">Code Mode (Cloudflare Blog)</a> · <a href="https://www.anthropic.com/engineering/code-execution-with-mcp" target="_blank" rel="noopener noreferrer">Code Execution with MCP (Anthropic)</a> · <a href="https://github.com/pydantic/monty" target="_blank" rel="noopener noreferrer">pydantic/monty</a></p>
