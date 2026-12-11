---
title: "别在对话中途改写 tools：不破 KV Cache 的通用 Agent 动态工具加载架构"
description: "为什么在对话中途修改 tools[] 会彻底击穿 vLLM、SGLang 与 API 网关的 KV Cache——以及如何通过冻结三个静态元工具实现 100% 前缀缓存命中。"
pubDate: 2026-12-11
category: "Agent Engineering"
tags: ["mcp", "kv-cache", "tool-search", "agent-engineering", "vllm", "prompt-caching"]
featured: false
author: "Alex Trinity"
readTime: "阅读时间 10 分钟"
cardImage: "./cover.webp"
cardImageAlt: "编辑配图：展示在保留前缀缓存的前提下将动态工具加载从 150K tokens 降至 2K tokens"
---

# 别在对话中途改写 tools：不破 KV Cache 的通用 Agent 动态工具加载架构

将 AI Agent 接入数十个 MCP 服务器与数百个函数时，会立刻引发一个典型的上下文工程故障：**工具箱过载（overstuffed toolbox）**。在用户还没提出第一个问题之前，就把所有 JSON Schema、参数说明与枚举列表一股脑塞进提示词，往往会直接烧掉大约 **150,000 tokens**。**MCP Client Best Practices（`2026-07-28`）** 与 **MCP Progressive Disclosure Charter（`2026-06`）**——围绕分组（Grouping）、工具搜索（Tool Search）与代码模式（Code Mode）构建——均建议一旦工具定义超过**上下文窗口的 1%–5%**，就应采用渐进式发现（progressive discovery）。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://modelcontextprotocol.io/docs/2026-07-28/develop/clients/client-best-practices">Model Context Protocol: Client Best Practices (2026-07-28)</a> · <a href="https://modelcontextprotocol.io/community/working-groups/progressive-disclosure">Model Context Protocol: Progressive Disclosure Charter (2026-06)</a> · <a href="https://developers.openai.com/api/docs/guides/tools-tool-search">OpenAI API Guide: Tool search</a></p>

<figure class="mfig-frame"><img src="/images/dynamic-tools/official-mcp-progressive-discovery.svg" alt="MCP 官方对比图：预先加载约 150,000 tokens 与渐进式发现约 2,000 tokens 的差异" width="760" height="440" loading="eager" /><figcaption>FIG 01 // MCP 2026-07-28 官方对比：全量预加载在一开始就消耗约 150,000 tokens，而渐进式发现仅加载约 2,000 tokens 的任务相关 Schema。</figcaption></figure>

然而，最直觉的修补方式——在第 1 轮搜索工具，并在第 2 轮把它们的 Schema 注入 `tools[]`——却会触发一个代价高昂的悖论：**在对话中途修改 `tools[]` 会使前缀 KV Cache 失效，未命中缓存的 Prefill 成本往往比全量预加载还要高。**

## 底层 KV Cache 机制：为什么 `tools[]` 神圣不可侵犯

要理解为什么动态修改 `tools[]` 会适得其反，必须先看推理引擎与 API 网关在计算 Attention Key/Value 之前，是如何把一次请求序列化为 Token 流的。

在 **Anthropic Messages API** 中，Prompt Caching 严格按照 **`tools` → `system` → `messages`** 的层级评估前缀。在自托管开源权重推理引擎（**vLLM** 与 **SGLang**）中，服务端会套用模型的 Jinja 对话模板，将 **`system + tools` → `messages`** 渲染为一条扁平的 Token 数组。在这两种架构里，`tools[]` 都位于整个提示词的最顶端——排在系统提示词之前，也排在第 1 轮对话之前。

这个根节点位置会与现代引擎索引 KV 内存的方式产生致命冲突：

- **vLLM 16-Token 块哈希：** vLLM 的自动前缀缓存（APC）会将渲染后的 Token 流切分为固定 **16 个 Token 的 KV 块**。每个块都以链式哈希 `(parent_block_hash, token_ids[i..i+15])` 作为键。只要你在第 2 轮向 `tools[]` 中插入、删除或重排哪怕一个工具的 Schema，Block 0（或 `tools[]` 与 `system` 交界处）内的 Token ID 就会改变。由于后续每个块的哈希都依赖其父块哈希，**下游 100% 的块——包括系统提示词、对话历史以及此前的工具输出——都会发生缓存未命中**，必须全部从头重新计算。
- **SGLang RadixAttention 前缀树：** SGLang 将缓存的 KV 状态保存在 GPU HBM 中的**基数树（radix tree）**上，按 Token 序列组织。修改 `tools[]` 会迫使基数树在根节点分叉处直接分裂，为后续整段对话新建一条未缓存的分支。即使 `messages[]` 中有 98% 的 Token 与第 1 轮完全相同，也无法复用第 1 轮的 KV 张量，因为它们的前缀路径已经不再匹配。
- **非确定性的 JSON 键顺序：** 即使没有新增工具，如果从 `Map` 或数据库查询结果动态重建 `tools[]` 时对象键的插入顺序发生漂移（例如第 1 轮把 `properties` 序列化在 `description` 之前，第 2 轮却排在 `description` 之后），就会改变 JSON 字符串的 BPE 分词结果。仅仅这样一个键顺序互换，就足以让你的前缀缓存命中率悄无声息地从 >90% 跌至 0%。
- **特定厂商的失效模式：** OpenAI 的 Responses API（`tool_search`、`defer_loading: true` 与 `additional_tools`）在其托管运行时内部避开了这个陷阱——它把发现的 Schema 追加到**活跃上下文的尾部**，而不是重写 `tools[]`。但一旦离开 OpenAI 的闭环生态，可移植性便会崩塌：Anthropic API 禁止在同一个工具定义上同时使用 `defer_loading: true` 与 `cache_control`（直接返回 `400 Bad Request`），而像 LiteLLM 这样的跨厂商网关，要么会在不支持的路由上剥离 `tool_search`，要么退回到一开始就把所有延迟 Schema 全量塞入的旧路。

<figure class="mfig-frame"><img src="/images/dynamic-tools/fig01-kv-cache-trap.zh-hans.svg" alt="对比图：修改 tools[] 导致 KV Cache 失效，而追加到 messages[] 则能保留前缀缓存" width="960" height="480" loading="lazy" /><figcaption>FIG 02 // 为什么修改 tools[] 会从第 1 轮起击穿 vLLM 的 16-token 块哈希与 SGLang RadixAttention，而将发现结果追加到 messages[] 则能完整保留前缀。</figcaption></figure>

## 通用解法：冻结 `tools[]`，向 `messages[]` 尾部追加

为了在 OpenAI、Anthropic、vLLM 与 SGLang 上实现 **100% 前缀 KV Cache 命中**，请停止把 `tools[]` 当成可变注册表。在第 0 轮将 `tools[]` 冻结为**三个静态元工具（Meta-Tools）**（总计约 300–500 tokens），并使用确定性的键顺序进行序列化：

1. **`search_tools`**：使用混合 **BM25 + 向量相似度**（或正则 / 子 Agent 过滤）查询 Host 本地的工具目录。支持三种渐进式详略层级——`name_only`、`summary` 与 `full`——让模型只为自己真正需要的元数据支付上下文 Token。
2. **`get_tool_details`**：为 1–3 个候选工具获取完整的 `inputSchema`（以及可选的 `outputSchema`），底层配有会话级去重缓存。
3. **`call_tool({ name, arguments })`**：通过 Host 分发执行，在转发给目标 MCP 服务器之前，先依据真实的 JSON Schema 校验 `arguments`。

```ts
const META_TOOLS = [
  {
    name: "search_tools",
    description: "Search available MCP tools by keyword or intent.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string" },
        detail: { type: "string", enum: ["name_only", "summary", "full"], default: "summary" },
        limit: { type: "integer", minimum: 1, maximum: 10, default: 5 }
      },
      required: ["query"]
    }
  },
  {
    name: "get_tool_details",
    description: "Fetch full inputSchema for 1-3 candidate tool names.",
    inputSchema: {
      type: "object",
      properties: {
        names: { type: "array", items: { type: "string" }, minItems: 1, maxItems: 3 }
      },
      required: ["names"]
    }
  },
  {
    name: "call_tool",
    description: "Execute a discovered tool with validated JSON arguments.",
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string" },
        arguments: { type: "object", additionalProperties: true }
      },
      required: ["name", "arguments"]
    }
  }
] as const;
```

由于 `search_tools`、`get_tool_details` 与 `call_tool` 返回的都是标准的 `tool_result` 消息，且严格追加到 **`messages[]` 的尾部**，因此 `tools[]` 前缀从第 0 轮到第 $N$ 轮都保持逐字节完全一致。vLLM 中的每一个 16-token 块与 SGLang 中的每一个基数树节点都会牢牢驻留在缓存中。

<figure class="mfig-frame"><img src="/images/dynamic-tools/fig02-search-detail-call.zh-hans.svg" alt="通用三元工具模式时序图：search_tools、get_tool_details 与 call_tool 均追加到 messages[]" width="960" height="480" loading="lazy" /><figcaption>FIG 03 // 通用三元工具循环：在第 0 轮冻结 tools[]，将发现与执行结果追加到 messages[] 尾部，实现 100% 前缀缓存复用。</figcaption></figure>

| 模式 | `tools[]` 前缀稳定性 | 跨厂商可移植性 | 初始 Token 开销 |
| --- | --- | --- | --- |
| **朴素修改 `tools[]`** | 每次发现新工具都会破坏前缀 | 到处都面临高昂的缓存未命中惩罚 | 初期较低，重算 Prefill 时暴涨 |
| **OpenAI `tool_search`** | 通过服务端注入保持稳定 | 仅限 OpenAI Responses / Agents API | 极低（延迟加载命名空间） |
| **通用三元工具（3-Meta-Tool）** | 跨轮次 **100% 逐字节一致** | **全平台通用**（OpenAI、Anthropic、vLLM、SGLang） | **固定约 300–500 tokens** |

## TypeScript 生产级 Host 调度框架

将三元工具模式投入生产，需要一个 Host 侧分发器来处理三个隐蔽的故障模式：嘈杂的搜索结果、跨轮次重复拉取 Schema，以及无效的内部参数（因为 `call_tool.arguments` 在类型上只是一个通用对象，模型无法直接对内部参数启用原生的受限解码 constrained decoding）。

下面的 TypeScript 调度框架为 `search_tools` 实现了混合 BM25 + 向量排序，为 `get_tool_details` 维护了会话级 `fetchedSchemas` 去重集合（避免重复输出 800-token 的 Schema，而是返回紧凑指针），并在 `call_tool` 内部执行严格的 Ajv 校验，使模型能在下一轮内直接完成字段级自纠错：

```ts
import Ajv, { type ValidateFunction } from "ajv";

type DetailLevel = "name_only" | "summary" | "full";

interface ToolEntry {
  name: string;
  serverId: string;
  description: string;
  inputSchema: Record<string, unknown>;
  outputSchema?: Record<string, unknown>;
  embedding: number[];
  validate: ValidateFunction;
  version: string;
}

export class MetaToolHarness {
  private ajv = new Ajv({ allErrors: true, strict: false });
  private registry = new Map<string, ToolEntry>();
  private fetchedInSession = new Map<string, string>(); // toolName -> version

  registerTool(raw: Omit<ToolEntry, "validate">) {
    this.registry.set(raw.name, {
      ...raw,
      validate: this.ajv.compile(raw.inputSchema),
    });
  }

  async dispatch(name: string, args: Record<string, unknown>, queryVec?: number[]) {
    switch (name) {
      case "search_tools":
        return this.handleSearch(
          String(args.query ?? ""),
          (args.detail as DetailLevel) ?? "summary",
          Math.min(Number(args.limit ?? 5), 10),
          queryVec
        );

      case "get_tool_details":
        return this.handleDetails((args.names as string[]) ?? []);

      case "call_tool":
        return this.handleCall(
          String(args.name ?? ""),
          (args.arguments as Record<string, unknown>) ?? {}
        );

      default:
        return { isError: true, content: `Unknown meta-tool: ${name}` };
    }
  }

  private handleSearch(query: string, detail: DetailLevel, limit: number, queryVec?: number[]) {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    const ranked = [...this.registry.values()]
      .map((tool) => {
        const hay = `${tool.name} ${tool.description}`.toLowerCase();
        const bm25 = terms.reduce((acc, t) => acc + (hay.includes(t) ? 1 : 0), 0) / Math.max(terms.length, 1);
        const vec = queryVec ? cosineSimilarity(queryVec, tool.embedding) : 0;
        const score = 0.6 * bm25 + 0.4 * vec; // 混合排序器
        return { tool, score };
      })
      .filter((r) => r.score > 0.05)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);

    return {
      isError: false,
      content: ranked.map(({ tool }) => {
        if (detail === "name_only") return { name: tool.name, server: tool.serverId };
        if (detail === "summary") {
          const required = (tool.inputSchema.required as string[]) ?? [];
          return { name: tool.name, server: tool.serverId, description: tool.description, required };
        }
        return { name: tool.name, description: tool.description, inputSchema: tool.inputSchema };
      }),
    };
  }

  private handleDetails(names: string[]) {
    const results = names.slice(0, 3).map((name) => {
      const tool = this.registry.get(name);
      if (!tool) return { name, error: "Tool not found. Re-run search_tools." };

      // 去重缓存：若当前会话上下文中已存在同版本 Schema，避免重复输出约 800 tokens
      if (this.fetchedInSession.get(name) === tool.version) {
        return { name, status: "already_loaded", note: "Schema already present in prior context." };
      }

      this.fetchedInSession.set(name, tool.version);
      return {
        name: tool.name,
        description: tool.description,
        inputSchema: tool.inputSchema,
        ...(tool.outputSchema ? { outputSchema: tool.outputSchema } : {}),
      };
    });

    return { isError: false, content: results };
  }

  private async handleCall(name: string, args: Record<string, unknown>) {
    const tool = this.registry.get(name);
    if (!tool) {
      return { isError: true, content: `Tool '${name}' not found. Call search_tools to refresh.` };
    }

    if (!tool.validate(args)) {
      const errors = (tool.validate.errors ?? []).map((e) => ({
        path: e.instancePath || "/",
        message: e.message,
        params: e.params,
      }));
      return {
        isError: true,
        content: { error: "Argument validation failed", validationErrors: errors },
      };
    }

    return this.forwardToMcpServer(tool.serverId, tool.name, args);
  }

  private async forwardToMcpServer(_serverId: string, _name: string, _args: Record<string, unknown>) {
    // 将校验通过的 JSON-RPC tools/call 转发至目标 MCP 传输层
    return { isError: false, content: { ok: true } };
  }
}

function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0, normA = 0, normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  return dot / (Math.sqrt(normA) * Math.sqrt(normB) + 1e-9);
}
```

留意这里的故障边界有多清晰：哪怕模型猜错了某个枚举值，或者漏掉了嵌套的必填字段，`handleCall` 也会在微秒级时间内于本地拦截，并返回结构化的 `validationErrors` 数组。MCP 服务器永远不会收到畸形流量，而模型在紧接着的下一轮就能精准修复对应的 JSON 路径。

## 不改 `tools[]` 也能适配 MCP `2026-07-28` 生命周期与缓存提示

在多租户或热重载环境中，工具很少是静态不变的。一个 MCP 服务器可能在用户完成身份验证后暴露新的数据库迁移工具，也可能在工作区切换到只读模式时撤销写入工具。**MCP `2026-07-28` Client Best Practices** 为处理动态目录规范化了三类生命周期原语：

- **`server/discover`**：返回可用能力及显式的缓存元数据——具体包括 `ttlMs`（Host 可缓存该目录的时长）与 `cacheScope`（`"session"`、`"global"` 或 `"request"`）。
- **`subscriptions/listen`（`notifications/tools/list_changed`）**：允许 Host 订阅推送通知，以便在服务器的工具定义于会话中途发生变化时即时获知。

如果你的客户端在 `notifications/tools/list_changed` 触发或 `ttlMs` 过期时天真地去更新 LLM 的 `tools[]` 数组，就会立刻引爆上文所述的 KV Cache 失效惩罚。而在三元工具架构下，**Host 只需要更新其本地的 `MetaToolHarness` 注册表**：

1. MCP 服务器发来 `notifications/tools/list_changed`。
2. Host 对该服务器调用 `tools/list`，重建其 BM25 / 向量索引条目，重新编译 Ajv 校验器，并递增每个已变更工具的 `version` 哈希。
3. LLM 的 `tools[]` 前缀保持 **100% 冻结**。
4. 若模型调用了旧版本工具或已被移除的工具，`get_tool_details` 会检测到版本不匹配并返回最新 Schema，而 `call_tool` 则会返回结构化的 `isError: true` 消息，提示模型重新发现更新后的签名。

## 将工具发现与 MCP Code Mode 组合使用

渐进式发现解决的是 **Schema 膨胀（schema bloat）**，而不是 **负载膨胀（payload bloat）**。如果 Agent 查询 Prometheus 服务器或 GitHub Issues API，每次调用都返回 500 条 JSON 记录，那么连续的 `call_tool` 轮次依然会把超过 100,000 tokens 的原始数据灌满 `messages[]`。

**MCP Progressive Disclosure Charter（`2026-06`）** 将 Tool Search 与 **MCP Code Mode** 配对使用：与其让庞大的中间负载穿过模型的上下文窗口，不如由 Host 在沙盒运行时（**Deno**、**`isolated-vm`**、**Wasmtime**、**Monty** 或 **`pctx`**）中执行模型编写的编排脚本。

将这两种模式组合起来非常自然：

1. **发现并编译强类型存根（Stubs）：** 一旦 `get_tool_details` 为少数几个工具解析出 `inputSchema` 与 `outputSchema`，Host 就会在沙盒内将这些 Schema 编译为强类型的 TypeScript、Python 或 WIT 函数存根。
2. **在沙盒内存中执行：** 模型编写一段简短脚本来调用这些存根，在内存中完成分页响应拼接与 500 条错误日志的过滤，最后只返回聚合后的结果。
3. **使用 `extract(value, ExpectedType)` 处理无类型服务器：** 许多社区 MCP 服务器并未提供 `outputSchema`，而是直接返回非结构化的 JSON 数据块。在 `pctx` 等 Code Mode 运行时中，Host 会暴露一个运行时辅助函数 `extract(value, ExpectedType)`，在沙盒内部依据模型指定的 Schema 对无类型工具输出进行校验与收窄——将原本超过 100K+ tokens 的原始中间负载压缩为 `messages[]` 中仅 **~15 tokens** 的强类型输出。

## 生产环境检查清单

在生产环境上线动态工具加载之前，请逐项核验以下四个不变量：

1. **尊重 1%–5% 阈值：** 渐进式发现会增加 1–2 次额外往返。如果你的整个工具集只占**上下文窗口的 1%–5% 以内**，采用确定性键顺序的全量预加载反而更快、更简单。
2. **冻结并规范化 `tools[]`：** 绝不在会话中途修改 `tools[]`，并在第 0 轮就将 JSON 键顺序规范化，确保 vLLM 的 16-token 块与 SGLang 基数树节点永不分裂。
3. **在 Host 侧完成去重与校验：** 在 `get_tool_details` 中按会话跟踪已拉取的 Schema 版本，并在 `call_tool` 触及任何 MCP 服务器之前先运行 Ajv 校验。
4. **面对大负载时升级到 Code Mode：** 用三元工具模式保持 Schema 精简，同时用沙盒化的 Code Mode 执行把中间数据挡在 `messages[]` 之外。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://modelcontextprotocol.io/docs/2026-07-28/develop/clients/client-best-practices">Model Context Protocol: Client Best Practices (2026-07-28)</a> · <a href="https://modelcontextprotocol.io/community/working-groups/progressive-disclosure">Model Context Protocol: Progressive Disclosure Charter (2026-06)</a> · <a href="https://developers.openai.com/api/docs/guides/tools-tool-search">OpenAI API Guide: Tool search</a></p>
