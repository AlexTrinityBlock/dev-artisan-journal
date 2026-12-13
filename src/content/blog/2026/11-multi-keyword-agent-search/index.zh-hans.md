---
title: "为 AI Agent 设计多关键词 grep 与 search 工具：单次调用、更广覆盖、更省力"
description: "分享实战经验：为何让 Agent 的 grep 与 search 工具一次接受多个关键词（queries[]），能大幅减少模型往返轮次、同时覆盖同义词与命名变体，并去重合并上下文。"
pubDate: 2026-11-30T02:22:16+01:00
category: "AI"
tags: ["AI Agents", "Tool Design", "ripgrep", "MCP", "Search"]
keywords: ["AI Agents", "多关键词搜索", "ripgrep", "Agent 工具设计", "Model Context Protocol (MCP)", "Context Engineering", "Agent 系统架构", "LLM 工具调用", "AI 工程师", "Production AI"]
featured: false
author: "Alex.Hsiao"
readTime: "6 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "深色单色编辑风封面图：MULTI-KEYWORD AGENT SEARCH，对比 4 次单关键词循环与 1 次多关键词批量搜索"
---

在为代码助手、知识库检索或运维排障构建 AI Agent 时，`grep` 和 `search` 往往是调用频率最高的基础工具。但许多工具的 Schema 至今仍停留在单字符串参数：`query: string`。在真实生产环境里，这个看似无害的设计会迫使模型陷入昂贵的“猜词循环”——每换一个同义词、缩写或命名风格，就要多一次完整的 LLM 推理与工具往返。把参数从 `query: string` 升级为 `queries: string[]`，让工具在单次调用中并行检索多个关键词，并完成去重与命中排序，是我在 Agent 工具设计中投入产出比最高的改进之一。

<p class="mfig-source-note"><strong>参考规范与核心工具：</strong><a href="https://github.com/BurntSushi/ripgrep" target="_blank" rel="noopener noreferrer">ripgrep (BurntSushi/ripgrep)</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/server/tools" target="_blank" rel="noopener noreferrer">MCP Tools 规范</a> · <a href="https://json-schema.org/understanding-json-schema/reference/array" target="_blank" rel="noopener noreferrer">JSON Schema Array 参考文档</a></p>

## 单关键词检索的隐性成本

假设用户让 Agent 排查“用户登录态为什么会提前失效”。代码库里可能同时存在 `oauth`、`jwt`、`session`、`cookie` 或 `refreshToken` 等多种实现细节，甚至混用了 `auth_token` 与 `authToken` 两种命名风格。如果 `grep` 工具每次只接收一个 `query` 字符串，Agent 通常只能采取串行试探：

1. **模型猜测循环（Guessing Loop）：** 模型先搜 `"oauth"`，发现结果不多；接着再发起第二轮工具调用搜 `"jwt"`，第三轮搜 `"session"`，第四轮搜 `"cookie"`。
2. **往返延迟线性叠加：** 哪怕每次 `ripgrep` 本地执行只需 15 毫秒，4 次串行工具调用就意味着 4 次完整的 LLM 首字延迟与上下文重编码开销，整体耗时轻松翻倍甚至数倍。
3. **重复 Context Token 浪费：** 不同关键词经常命中同一批认证中间件或配置文件。单关键词工具会把同一段代码、同一组文件路径反复塞进对话历史，持续挤占宝贵的上下文窗口。
4. **召回视野狭窄：** 一旦模型在前两轮被某个局部匹配吸引，或受限于最大步数预算，往往会放弃继续尝试其他同义词，直接漏掉真正的核心实现文件。

<figure class="mfig">
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 380" width="840" height="380">
  <rect x="0" y="0" width="840" height="380" fill="#F0EFEB"/>
  <text x="28" y="34" font-family="DejaVu Sans, Noto Sans CJK SC, sans-serif" font-size="15" font-weight="bold" fill="#1C1C1A" letter-spacing="0.4">单关键词循环 vs. 多关键词批量检索</text>
  <text x="28" y="54" font-family="DejaVu Sans, Noto Sans CJK SC, sans-serif" font-size="11" fill="#6A6963">比较顺序 grep(query) 多轮往返与并行 grep(queries[]) 展开及去重排序</text>
  <line x1="28" y1="68" x2="812" y2="68" stroke="#C6C5BF" stroke-width="1"/>
  <!-- Left Panel -->
  <rect x="28" y="82" width="374" height="278" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="1"/>
  <text x="48" y="103" font-family="DejaVu Sans, Noto Sans CJK SC, sans-serif" font-size="11" font-weight="bold" fill="#6A6963" letter-spacing="0.6">A · 单关键词循环</text>
  <rect x="145" y="116" width="140" height="26" fill="#1C1C1A"/>
  <text x="215" y="133" font-family="DejaVu Sans, Noto Sans CJK SC, sans-serif" font-size="11" font-weight="bold" fill="#F0EFEB" text-anchor="middle">LLM 智能体</text>
  <line x1="215" y1="142" x2="215" y2="154" stroke="#8F8E88" stroke-width="1.2"/>
  <polygon points="212,150 218,150 215,155" fill="#8F8E88"/>
  <rect x="48" y="156" width="334" height="26" fill="#F0EFEB" stroke="#C6C5BF" stroke-width="1"/>
  <text x="60" y="173" font-family="DejaVu Sans, Noto Sans CJK SC, sans-serif" font-size="11" font-weight="bold" fill="#6A6963">第 1 轮</text>
  <text x="122" y="173" font-family="DejaVu Sans Mono, Noto Sans CJK SC, monospace" font-size="11" fill="#1C1C1A">grep("oauth")</text>
  <text x="370" y="173" font-family="DejaVu Sans, Noto Sans CJK SC, sans-serif" font-size="10.5" fill="#8F8E88" text-anchor="end">往返 #1</text><line x1="215" y1="182" x2="215" y2="190" stroke="#8F8E88" stroke-width="1.2"/><polygon points="212,186 218,186 215,191" fill="#8F8E88"/>
  <rect x="48" y="190" width="334" height="26" fill="#F0EFEB" stroke="#C6C5BF" stroke-width="1"/>
  <text x="60" y="207" font-family="DejaVu Sans, Noto Sans CJK SC, sans-serif" font-size="11" font-weight="bold" fill="#6A6963">第 2 轮</text>
  <text x="122" y="207" font-family="DejaVu Sans Mono, Noto Sans CJK SC, monospace" font-size="11" fill="#1C1C1A">grep("jwt")</text>
  <text x="370" y="207" font-family="DejaVu Sans, Noto Sans CJK SC, sans-serif" font-size="10.5" fill="#8F8E88" text-anchor="end">往返 #2</text><line x1="215" y1="216" x2="215" y2="224" stroke="#8F8E88" stroke-width="1.2"/><polygon points="212,220 218,220 215,225" fill="#8F8E88"/>
  <rect x="48" y="224" width="334" height="26" fill="#F0EFEB" stroke="#C6C5BF" stroke-width="1"/>
  <text x="60" y="241" font-family="DejaVu Sans, Noto Sans CJK SC, sans-serif" font-size="11" font-weight="bold" fill="#6A6963">第 3 轮</text>
  <text x="122" y="241" font-family="DejaVu Sans Mono, Noto Sans CJK SC, monospace" font-size="11" fill="#1C1C1A">grep("session")</text>
  <text x="370" y="241" font-family="DejaVu Sans, Noto Sans CJK SC, sans-serif" font-size="10.5" fill="#8F8E88" text-anchor="end">往返 #3</text><line x1="215" y1="250" x2="215" y2="258" stroke="#8F8E88" stroke-width="1.2"/><polygon points="212,254 218,254 215,259" fill="#8F8E88"/>
  <rect x="48" y="258" width="334" height="26" fill="#F0EFEB" stroke="#C6C5BF" stroke-width="1"/>
  <text x="60" y="275" font-family="DejaVu Sans, Noto Sans CJK SC, sans-serif" font-size="11" font-weight="bold" fill="#6A6963">第 4 轮</text>
  <text x="122" y="275" font-family="DejaVu Sans Mono, Noto Sans CJK SC, monospace" font-size="11" fill="#1C1C1A">grep("cookie")</text>
  <text x="370" y="275" font-family="DejaVu Sans, Noto Sans CJK SC, sans-serif" font-size="10.5" fill="#8F8E88" text-anchor="end">往返 #4</text>
  <rect x="48" y="300" width="334" height="44" fill="#F0EFEB" stroke="#8F8E88" stroke-width="1" stroke-dasharray="3,3"/>
  <text x="215" y="318" font-family="DejaVu Sans, Noto Sans CJK SC, sans-serif" font-size="11" font-weight="bold" fill="#1C1C1A" text-anchor="middle">4 次 LLM 往返 · 重复上下文 Token</text>
  <text x="215" y="334" font-family="DejaVu Sans, Noto Sans CJK SC, sans-serif" font-size="10" fill="#6A6963" text-anchor="middle">每步仅单词召回，视野受限</text>
  <!-- Right Panel -->
  <rect x="438" y="82" width="374" height="278" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.2"/>
  <text x="458" y="103" font-family="DejaVu Sans, Noto Sans CJK SC, sans-serif" font-size="11" font-weight="bold" fill="#1C1C1A" letter-spacing="0.6">B · 多关键词批量检索</text>
  <rect x="555" y="116" width="140" height="26" fill="#1C1C1A"/>
  <text x="625" y="133" font-family="DejaVu Sans, Noto Sans CJK SC, sans-serif" font-size="11" font-weight="bold" fill="#F0EFEB" text-anchor="middle">LLM 智能体</text>
  <line x1="625" y1="142" x2="625" y2="154" stroke="#1C1C1A" stroke-width="1.2"/>
  <polygon points="622,150 628,150 625,155" fill="#1C1C1A"/>
  <rect x="458" y="156" width="334" height="30" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1"/>
  <text x="625" y="175" font-family="DejaVu Sans Mono, Noto Sans CJK SC, monospace" font-size="10.5" font-weight="bold" fill="#1C1C1A" text-anchor="middle">1 次调用: grep(["oauth","jwt","session","cookie"])</text>
  <line x1="625" y1="186" x2="625" y2="198" stroke="#1C1C1A" stroke-width="1.2"/>
  <polygon points="622,194 628,194 625,199" fill="#1C1C1A"/>
  <rect x="458" y="200" width="334" height="36" fill="#F0EFEB" stroke="#C6C5BF" stroke-width="1"/>
  <text x="625" y="215" font-family="DejaVu Sans, Noto Sans CJK SC, sans-serif" font-size="10.5" font-weight="bold" fill="#1C1C1A" text-anchor="middle">并行 rg -e / BM25 OR 检索引擎</text>
  <text x="625" y="229" font-family="DejaVu Sans Mono, Noto Sans CJK SC, monospace" font-size="9.5" fill="#6A6963" text-anchor="middle">oauth  |  jwt  |  session  |  cookie</text>
  <line x1="625" y1="236" x2="625" y2="248" stroke="#1C1C1A" stroke-width="1.2"/>
  <polygon points="622,244 628,244 625,249" fill="#1C1C1A"/>
  <rect x="458" y="250" width="334" height="34" fill="#F0EFEB" stroke="#C6C5BF" stroke-width="1"/>
  <text x="625" y="265" font-family="DejaVu Sans, Noto Sans CJK SC, sans-serif" font-size="10.5" font-weight="bold" fill="#1C1C1A" text-anchor="middle">去重合并 + 命中数加权排序结果</text>
  <text x="625" y="278" font-family="DejaVu Sans, Noto Sans CJK SC, sans-serif" font-size="9.5" fill="#6A6963" text-anchor="middle">多词共现文件自动排在最前</text>
  <line x1="625" y1="284" x2="625" y2="298" stroke="#1C1C1A" stroke-width="1.2"/>
  <polygon points="622,294 628,294 625,299" fill="#1C1C1A"/>
  <rect x="458" y="300" width="334" height="44" fill="#1C1C1A"/>
  <text x="625" y="318" font-family="DejaVu Sans, Noto Sans CJK SC, sans-serif" font-size="11" font-weight="bold" fill="#F0EFEB" text-anchor="middle">1 次 LLM 往返 · 更广召回</text>
  <text x="625" y="334" font-family="DejaVu Sans, Noto Sans CJK SC, sans-serif" font-size="10" fill="#C6C5BF" text-anchor="middle">零重复上下文 Token</text>
</svg>
<figcaption>图 1：单关键词串行循环（左）与多关键词批量检索（右）的调用路径及上下文开销对比。</figcaption>
</figure>

你可以通过下面的交互模拟器，切换不同检索策略，直观对比“单关键词循环”与“多关键词批量检索”在 LLM 往返次数、去重后结果行数与多词共现排序上的差异。

<section class="mks-lab" data-mks-lab data-lang="zh-hans"><noscript>请启用 JavaScript 以运行「单关键词循环 vs. 多关键词批量搜索」交互模拟器。</noscript></section>
<script src="/js/multi-keyword-search-demo.js" defer></script>

## Schema 设计：把 `query` 升级为 `queries[]`

无论你使用 MCP（Model Context Protocol）还是原生 Function Calling，工具的 JSON Schema 本身就是对模型最直接的行为引导。只要把单一字符串参数改成字符串数组，并在字段描述里明确鼓励模型“一次传入同义词、缩写、camelCase/snake_case 变体或相关概念”，模型几乎在第一次调用时就会主动展开检索面。

```json
{
  "name": "grep_search",
  "description": "在代码库中同时检索多个关键词或模式。请在单次调用中一并传入同义词、缩写及命名变体（如 camelCase 与 snake_case），结果会按命中关键词数量排序并去重。",
  "inputSchema": {
    "type": "object",
    "properties": {
      "queries": {
        "type": "array",
        "items": { "type": "string", "minLength": 1 },
        "minItems": 1,
        "maxItems": 10,
        "description": "要并行检索的 1 到 10 个关键词或正则模式。"
      },
      "matchMode": {
        "type": "string",
        "enum": ["any", "all"],
        "default": "any",
        "description": "any：文件或片段命中任一关键词即返回（默认）；all：仅返回同时包含所有关键词的文件。"
      },
      "fixedStrings": {
        "type": "boolean",
        "default": true,
        "description": "true 时将 queries 视为字面量文本；false 时按正则表达式解析。"
      },
      "maxMatchesPerFile": {
        "type": "integer",
        "minimum": 1,
        "maximum": 50,
        "default": 8
      },
      "maxTotalMatches": {
        "type": "integer",
        "minimum": 1,
        "maximum": 200,
        "default": 40
      }
    },
    "required": ["queries"]
  }
}
```

这里有三个值得注意的 Schema 细节：

- **设置合理的数量边界（`minItems: 1`, `maxItems: 10`）：** 不限制上限时，部分模型会一口气塞入二三十个泛化词，导致噪声暴增；将上限控制在 10 个以内，既足以覆盖常见同义词与命名变体，又能保持高信噪比。
- **区分 `matchMode: "any" | "all"`：** 默认用 `"any"` 保证广度召回；当模型明确要找“同时处理 `stripe` 和 `webhook` 验签”的交叉文件时，`"all"` 可以直接把结果精准收敛到少数目标文件。
- **默认开启 `fixedStrings: true`：** 模型在传入诸如 `err != nil`、`user.getProfile()` 或 `C++` 片段时经常忘记转义正则元字符，默认按字面量匹配能消除大量意外报错或空结果。

## 执行引擎：`ripgrep` 多模式与 BM25 / FTS5 批量查询

Schema 改好之后，后端执行层不需要把 `queries[]` 拆成 `N` 次子进程顺序调用，而应尽量下推到检索引擎的单次扫描中完成：

### 1. 代码检索：`rg -e kw1 -e kw2 --json`

`ripgrep` 原生支持通过多个 `-e` 参数同时匹配多个模式，并能在单遍文件扫描中完成多模式状态机匹配。配合 `--json` 输出结构化事件，服务端可以精确拿到文件路径、行号、行文本以及实际命中的子串（`submatches`）：

```bash
rg --json --fixed-strings --ignore-case \
  -e "oauth" -e "jwt" -e "session" -e "cookie" \
  ./src
```

使用 `--json` 流式解析还有一个额外好处：如果多个关键词命中了**同一个文件的同一行**，该行在 `ripgrep` 的单次扫描中只会产出一条 `match` 事件，天然完成了第一层行级去重。

### 2. 文档与知识库检索：BM25 / SQLite FTS5 `OR` 批量查询

如果检索对象是技术文档、工单或 Markdown 笔记，底层通常是 SQLite FTS5 或倒排索引。此时可以把 `queries[]` 安全引用后拼接为 `OR` 查询，并利用 BM25 与词频交叉度进行排序：

```sql
SELECT path, snippet(docs_fts, 1, '[', ']', '...', 16) AS excerpt,
       bm25(docs_fts) AS score
FROM docs_fts
WHERE docs_fts MATCH '"oauth" OR "jwt" OR "session" OR "cookie"'
ORDER BY score ASC
LIMIT 20;
```

### 3. 行号去重与“命中关键词数”优先排序

无论是 `ripgrep` 还是全文检索，单靠原始文件遍历顺序返回结果往往不够理想——因为一个仅包含 `"cookie"` 的前端工具文件可能排在前面，而真正同时出现 `"oauth"`、`"jwt"`、`"session"` 的核心认证模块却排在后面。

最有效的合并策略分为两步：

1. **按 `(filePath, lineNumber)` 去重并合并上下文：** 若相邻匹配行距小于上下文窗口（例如上下 2 行），直接合并为一个连续代码块，避免同一片段重复输出。
2. **按命中不同关键词数量（Distinct Matched Keywords）降序排序：** 统计每个文件命中的独立关键词个数作为主排序键，再以总命中次数或 BM25 分数作为次排序键。这样，**同时命中多个关键词的文件会自动浮到最前面**，模型往往看前 2～3 个文件就能直接定位问题根因。

## 实战护栏：归因、上限、转义与超时保护

把单次调用的召回能力放大后，必须配合清晰的护栏，才能避免工具输出失控或把上下文窗口撑爆：

- **`matchedKeywords` 归因标记：** 在返回结构中为每个文件附上 `matchedKeywords: ["oauth", "jwt", "session"]`，并在每条命中行标注命中的关键词。这样模型能一眼看清“哪些词命中了、哪些词完全没命中”，避免下一轮继续重复试探。
- **双层输出上限（`maxMatchesPerFile` 与 `maxTotalMatches`）：** 防止某个巨大的自动生成文件（如锁文件、打包产物或长日志）吃光全部配额。超过单文件上限后截断并提示“该文件还有 N 处匹配”，超过总上限时优先保留高共现文件，并告知模型可以收窄路径或改用 `matchMode: "all"`。
- **字面转义与空词过滤：** 在构造 `rg -e` 或 FTS5 `MATCH` 语句前，过滤空白字符串与超短无意义词；当 `fixedStrings: false` 时，将正则解析错误转化为可读的提示信息返回给模型，而不是直接抛出未捕获异常。
- **超时保护与局部结果返回：** 为底层检索进程设置严格超时（例如 3～5 秒）。即使在超大仓库中触发超时，也尽量将已收集并排序好的局部匹配连同 `truncated: true` 标记一并返回，让 Agent 基于已有线索继续缩小目录范围，而不是两手空空地重试。

<p class="mfig-source-note"><strong>延伸阅读与规范汇总：</strong><a href="https://github.com/BurntSushi/ripgrep" target="_blank" rel="noopener noreferrer">ripgrep (BurntSushi/ripgrep)</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/server/tools" target="_blank" rel="noopener noreferrer">MCP Tools 规范</a> · <a href="https://json-schema.org/understanding-json-schema/reference/array" target="_blank" rel="noopener noreferrer">JSON Schema Array 参考文档</a></p>
