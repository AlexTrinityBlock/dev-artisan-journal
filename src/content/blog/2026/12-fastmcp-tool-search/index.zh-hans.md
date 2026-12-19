---
title: "FastMCP Tool Search：用 648 行 Python 取代向量 RAG 的极简工具搜索设计"
description: "FastMCP 如何在不引入 embedding 与向量数据库的前提下解决 MCP 工具列表膨胀问题——仅靠两个合成工具、Rust Regex、纯标准库 Okapi BM25 与可组合的 Transform，总计 648 行 Python。"
pubDate: 2026-12-19T11:15:00+01:00
category: "AI"
tags: ["FastMCP", "MCP", "Model Context Protocol", "Tool Search", "BM25", "Regex", "Rust Regex", "AI Agents", "LLM", "Context Window", "Python", "Pydantic", "Software Architecture", "Developer Tools", "Transforms"]
featured: false
author: "Alex.Hsiao"
readTime: "5 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "FastMCP Tool Search 编辑封面，呈现 648 行 Python Transform 架构与 search_tools、call_tool 两个合成工具"
---

# FastMCP Tool Search：用 648 行 Python 取代向量 RAG 的极简工具搜索设计

把上百个 MCP（Model Context Protocol，模型上下文协议）工具的 schema 全部塞进 LLM（Large Language Model，大语言模型）提示词里，不仅让每一轮对话的 token 成本暴涨，还会拉低工具选择的准确率并挤压真正的上下文空间。**FastMCP**（于 2026 年 3 月 3 日的 `v3.1.0` 以 `SearchTools` 形式推出）没有搬出 embedding 与向量数据库，而是只用 **648 行 Python** 解决问题：把整个工具清单换成两个合成工具，背后搭配纯标准库的词法排序与 Rust 引擎的正则搜索。

<p class="mfig-source-note"><span class="mfig-source-label">原文来源</span> <a href="https://gofastmcp.com/docs/servers/transforms/tool-search" target="_blank" rel="noopener noreferrer">Tool Search — FastMCP</a> · <a href="https://github.com/PrefectHQ/fastmcp" target="_blank" rel="noopener noreferrer">PrefectHQ/fastmcp</a></p>

<figure class="fig">
  <img src="/images/fastmcp-tool-search/fastmcp-official-banner.avif" alt="FastMCP 官方横幅视觉" width="1200" height="362" loading="eager" />
  <figcaption>来自 <code>PrefectHQ/fastmcp</code> 的 FastMCP 官方视觉。来源：<a href="https://github.com/PrefectHQ/fastmcp" target="_blank" rel="noopener noreferrer">github.com/PrefectHQ/fastmcp</a>。</figcaption>
</figure>

## 极简巧思：两个合成工具

FastMCP 把 Tool Search 做成服务端 **Transform**（可组合的工具清单转换层），而不是另一层代理网关或 RAG（Retrieval-Augmented Generation，检索增强生成）外挂服务。启用后，它会拦截 `list_tools()`，把完整工具目录收敛到两个合成工具后面：

- **`search_tools`**：接收查询字符串（关键词或正则表达式），只返回匹配的工具定义（默认 `max_results=5`）。
- **`call_tool`**：按工具名称与参数，将调用代理转发回服务端原本的执行流程。

这里最关键的设计取舍是 **“只管发现，不挡访问（discovery, not access）”**。原本的工具并没有被移除或停用，只是不会出现在 `list_tools()` 的清单里；只要客户端或提示词已经知道工具名称，依然可以直接调用，不必多付一次搜索往返。高频工具也能通过 `always_visible=["..."]` 固定显示在清单中，与 `search_tools`、`call_tool` 并列。

<figure class="fig">
  <img src="/images/fastmcp-tool-search/fastmcp-tool-search-flow.zh-hans.svg" alt="FastMCP Tool Search 运行流程图：list_tools 改写后仅暴露 search_tools 与 call_tool，原始工具仍可经由完整中间件与授权管线直接调用" width="960" height="420" loading="lazy" />
  <figcaption>图 1 — FastMCP Tool Search 转换流程：<code>list_tools()</code> 仅暴露 <code>search_tools</code>、<code>call_tool</code> 与可选的 <code>always_visible</code> 工具，所有调用仍会完整通过服务端管线。来源：<a href="https://github.com/PrefectHQ/fastmcp/blob/main/fastmcp_slim/fastmcp/server/transforms/search/base.py" target="_blank" rel="noopener noreferrer">search/base.py</a>。</figcaption>
</figure>

## 648 行代码，零基础设施

这组 Transform 总计 **648 LOC（Lines of Code，代码行数）**：共用编排逻辑在 `base.py`（413 LOC），搭配两套内置词法搜索引擎 `bm25.py`（149 LOC）与 `regex.py`（86 LOC）。FastMCP 没有绑定 embedding 模型、ANN（Approximate Nearest Neighbor，近似最近邻）索引或后台同步 worker，另提供一套给进阶场景使用的实验性后端：

| Transform | LOC | 引擎与依赖 | 关键防护与机制 | 适用场景 |
| :--- | :--- | :--- | :--- | :--- |
| **`RegexSearchTransform`** | 86 | `pydantic_core` Rust Regex（Regular Expression，正则表达式） | `_max_pattern_length = 1000` 字符、`_search_time_budget = 1.0` 秒；线性时间引擎避免 ReDoS（Regular Expression Denial of Service，正则表达式拒绝服务） | 精确前缀、命名空间、有规律的工具命名 |
| **`BM25SearchTransform`** | 149 | 纯 Python 标准库 Okapi BM25（Best Matching 25） | `k1=1.5`、`b=0.75`（词频饱和与长度归一化）；NFKC（Unicode Normalization Form KC）规范化与 `casefold`；以 SHA-256（Secure Hash Algorithm 256-bit）目录哈希触发懒重建 | 针对 50–500+ 个工具描述进行自然语言搜索 |
| **`JevSearchTransform`**（实验性） | 可选（`fastmcp[jev]`） | TypeSafe Jev 结构化重排 | 实测 187 个工具的 Prefect OpenAPI（OpenAPI Specification）目录仅需 0.6–1.1 秒 | 词汇重叠度低、语义歧义高的工具库 |

为什么 Okapi BM25 在这里特别合适？相较于网页语料，MCP 工具目录规模很小——通常只有几十到几百条短文档，且带有清晰的标识符（例如 `create_pull_request`、`list_deployments`）。搭配 NFKC 规范化与 SHA-256 哈希检查，索引只有在工具目录真正变更时才会重建。

<figure class="fig">
  <img src="/images/fastmcp-tool-search/fastmcp-search-engines.zh-hans.svg" alt="FastMCP 三种搜索引擎比较图：RegexSearchTransform、BM25SearchTransform 与实验性 JevSearchTransform 的内部机制、依赖性与延迟防护边界" width="960" height="360" loading="lazy" />
  <figcaption>图 2 — FastMCP 搜索引擎比较：零依赖的 <code>BM25SearchTransform</code>（149 LOC）与 Rust 引擎驱动的 <code>RegexSearchTransform</code>（86 LOC）已能覆盖多数目录，无需过早引入可选的 <code>JevSearchTransform</code>。来源：<a href="https://github.com/PrefectHQ/fastmcp/blob/main/fastmcp_slim/fastmcp/server/transforms/search/bm25.py" target="_blank" rel="noopener noreferrer">bm25.py</a>、<a href="https://github.com/PrefectHQ/fastmcp/blob/main/fastmcp_slim/fastmcp/server/transforms/search/regex.py" target="_blank" rel="noopener noreferrer">regex.py</a>。</figcaption>
</figure>

## 五行代码即可启用

启用 Tool Search 不需要新服务、不需要 API（Application Programming Interface，应用程序接口）密钥，也不用迁移任何 schema——只要在 `FastMCP` 实例上挂载 Transform 即可：

```python
from fastmcp import FastMCP
from fastmcp.server.transforms import Visibility
from fastmcp.server.transforms.search import BM25SearchTransform, RegexSearchTransform
from fastmcp.server.transforms.search.base import serialize_tools_for_output_markdown

mcp = FastMCP("workspace-server")

# 先组合 Visibility，确保管理员工具永远不会进入搜索索引
mcp.add_transform(Visibility(False, tags={"admin"}))

# 改用精简 Markdown 输出，取代冗长的 JSON schema（约省下 2/3 token）
mcp.add_transform(
    BM25SearchTransform(
        always_visible=["get_current_user"],
        search_result_serializer=serialize_tools_for_output_markdown,
    )
)
# 若需要精确模式匹配，也可换为 RegexSearchTransform()
```

实践中有两个细节特别好用。第一，把默认的 JSON（JavaScript Object Notation）输出换成 `serialize_tools_for_output_markdown`，返回的工具规格大约只剩原本 **三分之一的 token**。第二，Transform 会按顺序组合：把 `Visibility(False, tags={"admin"})` 放在 `BM25SearchTransform` 前面，就能确保隐藏工具同时从 `list_tools()` 与 `search_tools()` 消失。

## 安静但关键的安全防护

极简设计在生产环境依然要有完整的边界保护。FastMCP 的基础搜索 Transform 内置了四道安静但实用的防护：

- **保留完整管线：** `search_tools` 与 `call_tool` 都会经过服务端原本的 Transform、中间件（middleware）与授权管线，不存在绕过检查的后门。
- **阻断递归 `call_tool`：** 明确禁止通过 `call_tool` 再次调用自己，防止代理陷入嵌套代理循环。
- **自动过滤 app-only 工具：** 仅供应用内部使用的工具会自动从搜索结果排除。
- **不破坏既有客户端：** 因为只是从发现清单隐藏而非取消注册，既有客户端按名称直接调用仍可正常运行。

## 结语

在为了从 150 个工具中挑出正确的那一个而架设 embedding 管线、向量数据库与缓存失效机制之前，不妨先看看这个“无聊但可靠”的可组合词法 Transform：零外部依赖、确定性排序、有 Rust 安全边界的正则引擎，还有喝杯咖啡就能读完的 648 行 Python。对绝大多数 MCP 服务端而言，这已经是全部所需的架构。

<p class="mfig-source-note"><span class="mfig-source-label">原文来源</span> <a href="https://gofastmcp.com/docs/servers/transforms/tool-search" target="_blank" rel="noopener noreferrer">Tool Search — FastMCP</a> · <a href="https://github.com/PrefectHQ/fastmcp" target="_blank" rel="noopener noreferrer">PrefectHQ/fastmcp</a> · <a href="https://github.com/PrefectHQ/fastmcp/releases/tag/v3.1.0" target="_blank" rel="noopener noreferrer">FastMCP v3.1.0 Release Notes (SearchTools)</a> · <a href="https://github.com/PrefectHQ/fastmcp/blob/main/fastmcp_slim/fastmcp/server/transforms/search/base.py" target="_blank" rel="noopener noreferrer">search/base.py</a> · <a href="https://github.com/PrefectHQ/fastmcp/blob/main/fastmcp_slim/fastmcp/server/transforms/search/bm25.py" target="_blank" rel="noopener noreferrer">search/bm25.py</a> · <a href="https://github.com/PrefectHQ/fastmcp/blob/main/fastmcp_slim/fastmcp/server/transforms/search/regex.py" target="_blank" rel="noopener noreferrer">search/regex.py</a></p>
