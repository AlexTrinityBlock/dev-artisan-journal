---
title: "工具只要一个，就能涵盖所有功能：我的 AI Agent 工具设计"
description: "分享我如何在 Apsor Archive 中，用单一 run_code 工具搭配 Pydantic Monty 沙盒、3 个异步元工具与 BM25 + 向量混合检索，取代 28+ 内置工具与动态 MCP 的提示词负担。"
pubDate: 2026-12-20T16:00:00+01:00
category: "AI Systems"
tags: ["AI Agents", "Tool Design", "Code Mode", "Pydantic Monty", "MCP", "Apsor Archive", "LLM Engineering", "Sandbox", "Hybrid Search"]
keywords: ["AI Agent 工具设计", "run_code", "单一工具智能体", "Code Mode", "Pydantic Monty", "pydantic-monty", "Apsor Archive", "search_tools", "get_tools", "call_tool", "MCP", "Model Context Protocol", "元工具", "BM25", "Reciprocal Rank Fusion", "RRF", "渐进式披露", "上下文窗口优化", "LLM 沙盒", "PostgreSQL RLS", "人工审批"]
featured: false
author: "Alex Trinity"
readTime: "5 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "Apsor Archive 单一工具架构编辑封面：以 1 个 run_code 工具串接 3 个元工具（search_tools、get_tools、call_tool）与无限的内置及 MCP 工具"
---

# 工具只要一个，就能涵盖所有功能：我的 AI Agent 工具设计

刚开始开发 AI Agent 时，新增工具总让人觉得轻松：给读取文件写一份 **JSON Schema**（参数规格描述）、给搜索笔记写一份、再补几个 Gmail 与日历工具，全部塞进每一次的 **LLM**（大语言模型）请求就好。但当你开始接上 **MCP**（Model Context Protocol）服务器，问题很快就浮现——就算用户只是打声招呼，每一次对话都得背着好几万字符的工具定义一起发出去。

在 [**Apsor Archive**](/zh-hans/blog/2026/12-apsor-archive/)（`AlexTrinityBlock/apsor-archive`）里，我改用了完全相反的做法——也就是常说的 **Code Mode**（代码模式）：不再把 **28 个内置工具**和所有远程 MCP 工具一次摊平在提示词里，而是只交给模型**唯一一个工具：`run_code`**。它的工具定义只有约 **1,600 个 JSON 字符**（相比 `archive-tools-v44` 总共 `36,000` 字符的内置目录上限，缩小了约 **20 倍**），而且未来无论接上多少 MCP 工具，提示词都不会再多出 **任何一个字符**。

<p class="mfig-source-note"><strong>原文与项目链接：</strong><a href="https://github.com/AlexTrinityBlock/apsor-archive" target="_blank" rel="noopener noreferrer">AlexTrinityBlock/apsor-archive</a> · <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/docs/agent-tools.md" target="_blank" rel="noopener noreferrer">docs/agent-tools.md</a> · <a href="https://github.com/pydantic/monty" target="_blank" rel="noopener noreferrer">pydantic/monty</a> · 延伸阅读：<a href="/zh-hans/blog/2026/12-apsor-archive/">Apsor Archive</a> · <a href="/zh-hans/blog/2026/12-pydantic-monty-code-mode/">Pydantic Monty 与 Code Mode</a></p>

## 1. 唯一的外层工具：`run_code`

每次发往模型的工具列表里，永远只有这一个函数：

- **名称：** `run_code`
- **唯一参数：** `code: str`（长度 `1`–`20,000` 字符的 Python 代码，支持顶层 `await`）
- **定义大小上限：** 约 `1,600` 个 JSON 字符（由 `test_tool_catalog_budget.py` 中的 `RUN_CODE_DEFINITION_MAX_CHARS = 2_500` 强制把关）

作为对照，`archive-tools-v41` 曾费力把内置工具目录从 **~42,800** 缩减到 **~25,200** 字符；但 `archive-tools-v44` 补进 10 个 Gmail 与日历工具（约 6,900 字符）后，总预算上限又回升到 `TOOL_DEFINITIONS_MAX_CHARS = 36_000`。把所有能力收进 `run_code` 之后，原本随功能不断膨胀的提示词成本，直接变成一条平坦的固定开销。

在底层，`run_code` 运行于 [**Monty**](https://github.com/pydantic/monty)（`pydantic-monty>=1.7.0`）——Pydantic 以 Rust 编写的轻量 Python 解释器，相关细节也可参考我先前写的《[Pydantic Monty 与 Code Mode 深度解析](/zh-hans/blog/2026/12-pydantic-monty-code-mode/)》。每次调用都会在全新的 worker 子进程中执行，**默认完全隔离文件系统、网络、环境变量与子进程**，只开放精简标准库（`json`、`re`、`math`、`datetime`、`collections`、`asyncio`）。默认资源限制如下：

- **4 个并发 worker**（`agent_code_workers`，签出超时 30 秒）
- **30 秒执行时间**（`agent_code_max_duration_seconds`，等待宿主工具返回的时间**不计入**）
- **256 MiB 内存上限**（`agent_code_max_memory_mb`）
- **单次最多 100 次宿主调用**（`agent_code_max_tool_calls`）与**递归深度上限 200**（`max_recursion_depth`）
- **64,000 输出字符上限**（`max_output_chars`，超过会截断并附注）与 **16 MiB 快照上限**（暂停等待人工审批时使用）

因为变量**不会**跨调用保留，每一次 `run_code` 都从干净状态开始，最后只把一份精简的 JSON（`output`、`result`、`error`、`notes`）送回模型。原始工具结果留在 Python 内存里，先做循环、正则表达式过滤与计算，再把真正需要的答案交给模型，省下大量 **Token**（上下文文本计量单位）。

<figure class="mfig-frame">
<img src="/images/one-tool-agent-design/fig01-one-tool-vs-many-tools.zh-hans.svg" alt="对比图：传统将所有工具 JSON Schema 塞进提示词（约 36,000 字符且随 MCP 持续膨胀）对比 Apsor Archive 单一 run_code 工具（固定约 1,600 字符，MCP 零额外提示词负担）" loading="eager" />
<figcaption>图 1：传统全量工具提示词（约 36,000 JSON 字符＋MCP 持续增加）对比单一 <code>run_code</code> 工具（固定约 1,600 字符，缩小约 20 倍）。</figcaption>
</figure>

## 2. 沙盒里的 3 个元工具

在 Monty 沙盒内，模型不能直接访问外部系统，而是通过 `run_code` 说明中声明的 **3 个异步宿主函数**来操作所有内置与 MCP 工具：

| 元工具 | 函数签名 | 用途与主要护栏 |
| :--- | :--- | :--- |
| `search_tools` | `search_tools(query: str, limit: int = 10)` | 按需求搜索工具，只返回简短的 `{"id", "purpose"}`（MCP 会附上 `source`/`runs`）。查询上限 500 字符，条数 1–30。 |
| `get_tools` | `get_tools(ids: list[str])` | 只读取即将使用的工具完整说明与 **JSON Schema** 参数。现行上限：`GET_TOOLS_MAX_IDS = 20`。 |
| `call_tool` | `call_tool(id: str, arguments: dict)` | 执行内置工具（如 `read_file`）或远程 MCP 工具（`mcp.<server>.<tool>`），完整经过参数校验、**RLS**（行级安全隔离）、配额、权限与人工审批。 |

实际运行时，模型可以在同一段简短代码里完成“搜索 → 读规格 → 调用 → 过滤”：

```python
hits = await search_tools("read a file")
tools = await get_tools(["read_file"])
print(tools[0]["parameters"])

import re
text = await call_tool("read_file", {"file_id": 12})
matches = [line for line in text.splitlines() if re.search(r"budget|\d{4}-\d{2}", line)]
print(matches[:20])
```

这套设计在实战中有两个特别好用的细节：

- **用 `asyncio.gather(...)` 并发调用：** 通过 Python 的 `asyncio` 异步模块，彼此独立的读取操作可以在同一次 `run_code` 内同时发出，不必在模型与系统之间来回好几轮。
- **通过快照暂停／恢复人工审批：** `run_code` 本身从不弹出审批窗口。当嵌套的 `call_tool` 碰到需要授权的操作（例如 `text_edit`、`gmail_send` 或设为 `Ask` 的 MCP 工具），Monty 会用 `snapshot.dump()` 把解释器状态序列化存进仅限本人访问的 `agent_approval` 数据行。你点击批准后，系统会在新的 worker 加载快照继续执行；若拒绝，代码内就会直接收到 `PermissionError`。同时，聊天界面上每个子调用仍会显示为独立的 `#n` 步骤卡片。

<figure class="mfig-frame">
<img src="/images/one-tool-agent-design/fig02-three-meta-tools-loop.zh-hans.svg" alt="Monty 沙盒内 3 个元工具的执行流程图：search_tools 找出工具摘要、get_tools 加载 JSON Schema、call_tool 执行内置或 MCP 工具，并支持 asyncio.gather 并发与 snapshot.dump 审批暂停恢复" loading="lazy" />
<figcaption>图 2：Monty 沙盒内部流程：<code>search_tools</code> → <code>get_tools</code> → <code>call_tool</code>，并内置 <code>asyncio.gather()</code> 并发与 <code>snapshot.dump()</code> 人工审批恢复机制。</figcaption>
</figure>

## 3. 如何检索数不清的工具

“外层只放一个工具”之所以成立，关键在于模型必须**找得到**对的隐藏工具。在 Apsor Archive 里，可检索的工具池由 **28 个内置工具**加上所有已启用的远程 MCP 工具（以 `mcp.<server>.<tool>` 单独建立索引）组成；未配置或已停用的工具会直接从池中移除，既搜不到也无法调用。

每个工具的索引文本（`index_text`）会整合其 ID（将 `_` 与 `.` 换成空格）、`purpose`、`description` 与展开后的参数说明。检索时则走一条混合排序管线：

1. **向量语义检索：** 内置工具向量会按需计算，并以 **fp16**（16 位半精度浮点数）单位向量缓存在进程内存中（`_builtin_vectors`，上限 `1,024` 条）；远程 MCP 工具的向量则保存在仅限本人访问的 `mcp_server_tool` 数据行中，当模型、维度或 `definition_hash` 变更时才自动重算。
2. **BM25 关键词检索：** 与向量检索并行执行，并内置 **CJK n-gram**（中日韩短重叠字符片段）回退机制，确保无空格分隔的查询也能稳定命中。
3. **RRF 排名融合（`k=60`）：** 两份排序名单通过 **Reciprocal Rank Fusion**（`rerank_candidates`，`k=60`）合并，平手时按向量排名与目录顺序决定，不设硬性分数阈值。
4. **优雅降级：** 若未配置嵌入模型或调用失败，检索会自动切换成纯 `lexical`（仅 **BM25**）模式，不会让整个对话轮次中断。

再加上 `test_tool_catalog_budget.py` 在结构上禁止工具说明夹带错误码、结果字段名称或 XML 标签，模型在搜索阶段只看到干净的用途信息，遇到边界情况再从返回结果即时学习。

<figure class="mfig-frame">
<img src="/images/one-tool-agent-design/fig03-hybrid-tool-search.zh-hans.svg" alt="混合工具检索架构图：内置工具 fp16 内存向量缓存与持久化 MCP 向量结合 BM25 关键词与 CJK n-gram 回退，通过 RRF（k=60）融合排序，并可在无嵌入模型时优雅降级为纯 BM25" loading="lazy" />
<figcaption>图 3：混合工具检索管线：fp16 内置向量缓存（上限 1,024）＋持久化 <code>mcp_server_tool</code> 向量＋BM25（含 CJK n-gram 回退），经 RRF（<code>k=60</code>）融合。</figcaption>
</figure>

## 4. 关键权衡与适用时机

- **多一步搜索，换来巨大的提示词节省：** 如果模型早已确定工具名称，传统直接调用能省下一次 `search_tools`；但只要工具超过约 20 个、或开始接入动态 MCP 服务器，固定约 `1,600` 字符的 `run_code` 与沙盒内过滤在成本与上下文清晰度上都会明显胜出。
- **一个容易混淆的旧常量：** 在现行 `run_code` 路径（`code_mode.py` 与 `docs/agent-tools.md`）中，`GET_TOOLS_MAX_IDS` 为 **`20`**。你在 `tool_search_domain.py` 里仍可能看到 `GET_TOOLS_MAX_IDS = 5`，那是此前已退役的外层元工具留下的常量，只用于重放旧对话记录。
- **安全边界完全不打折：** `run_code` 并不会绕过权限管控。每一个嵌套 `call_tool` 依然在用户自己的 PostgreSQL **RLS** 会话内执行，照样进行参数校验、配额检查与人工审批。
- **适合工具持续增长的系统：** 如果你的应用只有 3–5 个固定小工具，直接用 JSON Tool Calling 反而更简单；但只要工具库不断扩张，或 Agent 常需要筛选大量文本与并发调用多个 API，“`1 个工具 → 3 个元工具 → 无限工具`”就能让提示词与架构长期保持清爽。

## 术语速查表

| 术语／缩写 | 简短说明 |
| :--- | :--- |
| **LLM** | 大语言模型（Large Language Model），负责阅读提示词并生成回复或工具调用。 |
| **AI Agent** | 结合 LLM 与循环机制的智能体，能规划步骤、调用外部工具并根据结果继续行动。 |
| **MCP** | Model Context Protocol，一种让 Agent 接入外部工具服务器（如 GitHub、Jira、天气服务）的标准协议。 |
| **JSON Schema** | 用来描述工具参数名称、类型与约束条件的结构化 JSON 格式。 |
| **Code Mode** | 让模型通过执行代码来组合与调用工具，取代一次只能发一个 JSON 工具调用的做法。 |
| **Sandbox** | 沙盒隔离运行环境，用来限制代码的内存、时间、文件与网络权限。 |
| **Monty** | `pydantic-monty`，Pydantic 以 Rust 打造的轻量 Python 解释器，支持高速启动与快照暂停／恢复。 |
| **Meta Tool** | 元工具，指用来搜索、读取规格或调用其他工具的高阶工具（`search_tools`、`get_tools`、`call_tool`）。 |
| **RLS** | 行级安全隔离（Row-Level Security），PostgreSQL 用来确保不同账号数据彼此隔离的机制。 |
| **BM25** | 经典的关键词相关度排序算法，广泛用于全文检索。 |
| **RRF** | 倒数排名融合（Reciprocal Rank Fusion），根据各名单中的名次来合并多种搜索结果（`k=60`）。 |
| **CJK n-gram** | 将中日韩文字切成短重叠字符片段的技巧，让没有空格分隔的语言也能做关键词检索。 |
| **fp16** | 16 位半精度浮点数，可将向量的内存占用大约减半。 |
| **Token** | LLM 计算成本与上下文窗口上限的基本文本单位。 |

<p class="mfig-source-note"><strong>已验证原文与源码链接：</strong><a href="https://github.com/AlexTrinityBlock/apsor-archive" target="_blank" rel="noopener noreferrer">AlexTrinityBlock/apsor-archive</a> · <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/README.md" target="_blank" rel="noopener noreferrer">README.md</a> · <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/docs/agent-tools.md" target="_blank" rel="noopener noreferrer">docs/agent-tools.md</a> · <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/backend/app/module/agent/domain/run_code_domain.py" target="_blank" rel="noopener noreferrer">run_code_domain.py</a> · <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/backend/app/module/agent/service/code_mode.py" target="_blank" rel="noopener noreferrer">code_mode.py</a> · <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/backend/app/infrastructure/sandbox/monty_sandbox.py" target="_blank" rel="noopener noreferrer">monty_sandbox.py</a> · <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/backend/app/module/agent/domain/tool_search_domain.py" target="_blank" rel="noopener noreferrer">tool_search_domain.py</a> · <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/backend/app/module/agent/service/tool_search_service.py" target="_blank" rel="noopener noreferrer">tool_search_service.py</a> · <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/backend/tests/test_tool_catalog_budget.py" target="_blank" rel="noopener noreferrer">test_tool_catalog_budget.py</a> · <a href="https://github.com/pydantic/monty" target="_blank" rel="noopener noreferrer">pydantic/monty</a> · <a href="https://pypi.org/project/pydantic-monty/" target="_blank" rel="noopener noreferrer">pydantic-monty (PyPI)</a></p>
