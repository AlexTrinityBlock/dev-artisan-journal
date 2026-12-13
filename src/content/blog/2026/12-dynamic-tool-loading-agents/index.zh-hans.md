---
title: "高效应用上下文与 KV Cache 的动态加载工具方法"
description: "为什么在对话中途修改 tools[] 会彻底击穿 vLLM、SGLang 与 API 网关的 KV Cache——以及如何通过冻结三个静态元工具实现 100% 前缀缓存命中。"
pubDate: 2026-12-11T00:40:20+01:00
category: "Agent Engineering"
tags: ["mcp", "kv-cache", "tool-search", "agent-engineering", "vllm", "prompt-caching"]
keywords: ["动态工具加载", "KV Cache", "Prefix Cache 命中率", "vLLM", "SGLang", "Model Context Protocol (MCP)", "Prompt Caching", "Token 优化", "AI 工程师", "Agent 系统架构"]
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

在多租户或热重载环境中，工具很少是静态不变的。一个 MCP 服务器可能在用户完成身份验证后暴露新的数据库迁移工具，也可能在工作区切换到只读模式时撤销写入工具。**MCP `2026-07-28` Client Best Practices** 系统化地规范了 Host 如何在不击穿推理缓存的前提下管理大规模动态工具目录。

### 1. 后台 `tools/list` 索引、1%–5% 切换阈值与 Dynamic Server Management

- **后台索引与 1%–5% Context Window 切换阈值**：Host 应在后台连接各 MCP Server 并调用 `tools/list` 构建本地检索索引。当全量工具定义仅占模型上下文窗口的 **1%–5% 以内**时，直接全量预加载反而更简单、往返更少；一旦工具集规模跨过该阈值（典型场景下，全量预加载约消耗 **150K tokens**，而渐进式按需加载仅需约 **2K tokens**），就应切换为渐进式工具发现模式。
- **Dynamic Server Management 与 Agent Skills 联动**：Host 可以按任务阶段动态挂载或卸载 MCP Server，但规范明确建议**将断开 Server 视为对话边界操作（conversation-boundary operation）**——切勿在多轮对话中途直接移除已进入前缀的 Server 工具，以免瞬间击穿 Prompt Cache。配合 **Agent Skills** 在技能清单中声明所需的 MCP Server，Host 即可在任务初始化或会话边界处精准按需挂载对应服务。

### 2. 四种检索策略对比与选型权衡

Host 在本地构建工具目录索引后，可根据延迟预算、精确度要求与多租户复杂度选择以下四种检索策略之一：

| 检索策略 | 核心机制 | 优势 | 局限与成本 | 适用场景 |
| :--- | :--- | :--- | :--- | :--- |
| **Keyword**（`BM25 / regex`） | 基于词频、精确标识符与正则匹配 | 毫秒级响应、零额外推理成本、完全确定性 | 对自然语言同义词或模糊意图泛化能力较弱 | 工具命名规范、参数或动词高度结构化的目录 |
| **Embedding**（向量语义检索） | 将工具描述与查询映射至稠密向量空间计算余弦相似度 | 能捕捉同义词与跨领域的自然语言意图 | 需维护向量索引与嵌入计算，对精确函数名不如关键词敏锐 | 语义描述丰富、跨业务域的大型工具池 |
| **Subagent 挑选**（如 Claude Haiku / Gemini Flash） | 由轻量级小模型阅读候选摘要并筛选相关工具 | 语义理解与复杂多条件意图筛选效果极佳 | 每次检索需额外一次 LLM 调用，延迟与 Token 成本较高 | 高价值复杂任务、工具间语义边界微妙的场景 |
| **Hybrid**（混合检索） | 结合 Keyword（BM25）与 Embedding 向量召回并融合排序 | 兼顾精确标识符召回与语义泛化，综合准确率最高 | 索引与排序流水线实现复杂度略高 | 生产级通用 Agent Host 与大规模异构工具集 |

在实际落地时，还需权衡**原厂内置搜索**与**自建 Host 搜索**：当模型平台原生提供延迟加载与工具搜索（如 Anthropic `defer_loading` 或 OpenAI Tool Search）且无需复杂定制时，优先采用原厂内置搜索以获得与推理引擎深度耦合的体验；而当业务需要**自定义领域排序权重**、**多租户或角色级权限过滤**，或跨多个异构模型网关统一治理时，则应由 **Host 自建检索层**掌握完全控制权。

### 3. 三种详细层级与按来源 Server 分组

为了将每次检索的上下文开销压至最低，MCP `2026-07-28` 建议按渐进式阶段暴露三种不同粒度的工具元数据，并始终**按来源 Server 分组（grouped by source server）**返回结果，以消除不同后端之间同名或功能相近工具的歧义：

1. **`name-only`（仅名称）**：Token 消耗最低，适合超大规模目录初筛或让模型快速浏览各 Server 下的可用能力列表。
2. **`name-and-description`（名称与简短描述）**：对应 **Catalog（`search_tools`）** 阶段，提供足以让模型判断工具用途的摘要信息，而无需加载庞大的参数结构。
3. **`full-schema`（完整 Schema）**：对应 **Inspect（`get_tool_details`）** 阶段，按需拉取完整 `inputSchema` 与 `outputSchema`，随后进入 **Execute（`call_tool`）** 阶段执行调用。

### 4. 生命周期原语、Host 缓存与 Prompt Cache 协作

针对动态变化的多租户工具目录，MCP `2026-07-28` 规范了生命周期与缓存控制原语：

- **`server/discover`**：返回可用能力及显式缓存元数据——包括 `ttlMs`（Host 可缓存该目录的时长）与 `cacheScope`（`"session"`、`"global"` 或 `"request"`）。
- **`subscriptions/listen`（`toolsListChanged: true`）**：Host 通过设置 `toolsListChanged: true` 订阅服务器推送通知；一旦服务器发出 **`notifications/tools/list_changed`**，**即使 `ttlMs` 尚未到期，Host 也必须立即使本地缓存失效**并重新拉取 `tools/list`。
- **Host 端定义 Memoization 与 Prompt Cache 协作**：Host 应对已拉取且未失效的工具定义实施本地记忆化缓存（memoization）与键序规范化。在与底层 LLM Prompt Cache 协作时，MCP 官方明确建议采用两种不会破坏前缀缓存的模式之一：要么**在 cache breakpoint 之后追加**动态加载的工具定义，要么**统一经由稳定的 `call_tool({ name, args })` 元工具调用**（即本文推荐的三元工具冻结模式）。

如果你的客户端在 `notifications/tools/list_changed` 触发或 `ttlMs` 过期时天真地去更新 LLM 的 `tools[]` 数组，就会立刻引爆上文所述的 KV Cache 失效惩罚。而在三元工具架构下，**Host 只需要更新其本地的 `MetaToolHarness` 注册表**：

1. MCP 服务器发来 `notifications/tools/list_changed`。
2. Host 使未到期的 `ttlMs` 缓存立即失效，对该服务器调用 `tools/list`，重建其 BM25 / 向量索引条目，重新编译 Ajv 校验器，并递增每个已变更工具的 `version` 哈希。
3. LLM 的 `tools[]` 前缀保持 **100% 冻结**。
4. 若模型调用了旧版本工具或已被移除的工具，`get_tool_details` 会检测到版本不匹配并返回最新 Schema，而 `call_tool` 则会返回结构化的 `isError: true` 消息，提示模型重新发现更新后的签名。

## 将工具发现与 MCP Code Mode 组合使用

渐进式发现解决的是 **Schema 膨胀（schema bloat）**，而不是 **负载膨胀（payload bloat）**。如果 Agent 查询 Prometheus 服务器或 GitHub Issues API，每次调用都返回 500 条 JSON 记录，那么连续的 `call_tool` 轮次依然会把超过 100,000 tokens 的原始数据灌满 `messages[]`。

**MCP Progressive Disclosure Charter（`2026-06`）** 与 **Client Best Practices（`2026-07-28`）** 将 Tool Search 与 **MCP Code Mode** 配对使用：与其让庞大的中间负载穿过模型的上下文窗口，不如由 Host 在沙盒运行时（**Deno**、**`isolated-vm`**、**Wasmtime**、**Monty** 或 **`pctx`**）中执行模型编写的编排脚本。

将这两种模式组合起来非常自然：

1. **发现并编译强类型存根（Stubs）：** 一旦 `get_tool_details` 为少数几个工具解析出 `inputSchema` 与 `outputSchema`，Host 就会在沙盒内将这些 Schema 编译为强类型的 TypeScript、Python 或 WIT 函数存根。
2. **在沙盒内存中执行与异常自愈：** 模型编写一段简短脚本来调用这些存根，在内存中完成分页响应拼接与 500 条错误日志的过滤，最后只返回聚合后的结果。Host 应将 MCP 工具返回的 **`isError: true` 转换为沙盒内的异常抛出（throw exception）**，让模型编写的脚本能够直接通过 `try/catch` 捕获错误并在同一执行流中完成自我修正。
3. **使用 `extract(value, ExpectedType)` 处理无类型服务器：** 许多社区 MCP 服务器并未提供 `outputSchema`，而是直接返回非结构化的 JSON 数据块。在 `pctx` 等 Code Mode 运行时中，Host 会暴露一个运行时辅助函数 `extract(value, ExpectedType)`，在沙盒内部依据模型指定的 Schema 对无类型工具输出进行校验与收窄——将原本超过 100K+ tokens 的原始中间负载压缩为 `messages[]` 中仅 **~15 tokens** 的强类型输出。

### Code Mode 的六项沙盒安全边界

由于 Code Mode 允许模型生成并执行任意编排代码，MCP `2026-07-28` 为沙盒运行时明确划定了 **6 项强制安全边界**：

1. **逐次 HITL 授权／脚本分类授权：** 对涉及状态变更、外部写入或高风险操作的函数存根实施逐次人工确认（Human-in-the-Loop），或基于脚本能力分类进行预先授权审计。
2. **跨 Server 不可信数据流检查：** 监控并阻断来自低信任度或外部 MCP Server 的非受信任输出被直接拼接进高权限 Server 工具的入参，防范间接提示词注入（Indirect Prompt Injection）与跨源数据污染。
3. **网络隔离：** 沙盒默认彻底禁绝任意出站网络请求，所有外部 API 或系统调用必须经由 Host 显式注入的受控工具存根代理。
4. **凭证不进沙盒：** API Key、OAuth Token、数据库连接串等敏感凭证严格驻留在 Host 进程内部，绝不暴露于沙盒环境变量或脚本作用域中，仅由 Host 在转发真实 MCP 请求时代为附加。
5. **资源与超时限制：** 对每次沙盒执行强制施加 CPU 配额、内存上限与严格的执行超时（wall-clock timeout），防止无限循环或内存耗尽型拒绝服务攻击。
6. **输出过滤截断：** 在将沙盒标准输出或返回值注入模型 `messages[]` 之前，由 Host 执行敏感字段脱敏、类型校验与长度截断，杜绝大负载或意外泄露的凭据回灌上下文。

## MCP Progressive Disclosure Charter（`2026-06`）路线图与范畴边界

在社区治理层面，**MCP Progressive Disclosure Working Group** 的工作章程于 **2026-06-18** 正式成立，随后于 **2026-09-21** 由最初的 *Primitive Grouping* 更名为 **Progressive Disclosure Working Group**，当前状态为 **`Active Exploration`**。该工作组旨在系统性解决 MCP 生态中的三大核心痛点：**上下文过载（Context Overload）**、**成本与延迟低效（Cost & Latency Inefficiency）** 以及 **开发者体验不佳（Poor Developer Experience）**。

- **完整覆盖 4 大 MCP 原语：** 渐进式披露并不局限于 `Tools`，而是统一面向 **`Tools`、`Resources`、`Prompts`、`Tasks`** 四大 MCP 原语进行协同设计。
- **3 条并行探索的技术路线：**
  1. **Grouping**：基于 `MCP Grouping Convention v0.1` 对关联原语进行逻辑分组与层级挂载。
  2. **Tool Search**：面向大规模目录的按需索引、检索与分层元数据展开。
  3. **Code Mode**：通过沙盒化代码编排替代多轮高负载的 JSON 工具往返。
  工作组要求所有候选方案的参考实现**至少同时支持 Python 与 TypeScript**，并通过渐进式的 **SEP（Specification Enhancement Proposal）流程**推进协议标准化，而非过早强制推行单一的破坏性规范变更。
- **明确范畴边界与跨工作组协作：**
  - **基于权限隐藏原语（Permission-based primitive hiding）** 被明确列为 **Out of Scope**——授权与访问控制应由独立的安全策略层负责，而不应与渐进式上下文披露机制混淆。
  - Server 级别的全局注册与发现归属 **Registry WG**。
  - 在技能声明与工具行为元数据方面，本工作组与 **Skills Over MCP WG** 及 **Tool Annotations IG** 保持紧密协作，确保按需挂载、风险标注与渐进式检索形成一致的生态体验。

## 生产环境检查清单

在生产环境上线动态工具加载之前，请逐项核验以下四个不变量：

1. **尊重 1%–5% 阈值：** 渐进式发现会增加 1–2 次额外往返。如果你的整个工具集只占**上下文窗口的 1%–5% 以内**，采用确定性键顺序的全量预加载反而更快、更简单。
2. **冻结并规范化 `tools[]`：** 绝不在会话中途修改 `tools[]`，并在第 0 轮就将 JSON 键顺序规范化，确保 vLLM 的 16-token 块与 SGLang 基数树节点永不分裂。
3. **在 Host 侧完成去重与校验：** 在 `get_tool_details` 中按会话跟踪已拉取的 Schema 版本，并在 `call_tool` 触及任何 MCP 服务器之前先运行 Ajv 校验。
4. **面对大负载时升级到 Code Mode：** 用三元工具模式保持 Schema 精简，同时用沙盒化的 Code Mode 执行把中间数据挡在 `messages[]` 之外。

## 权威外部工程与学术佐证

上文提出的架构不变量并非纸上谈兵，而是与当前主流推理引擎、模型平台和生产级 Agent 工程团队的实测结论高度一致：

- **Anthropic 延迟加载与按需搜索：** [Introducing advanced tool use on the Claude Developer Platform](https://www.anthropic.com/research/advanced-tool-use) 与 [Tool search tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/tool-search-tool) 证实，通过 `defer_loading` 配合按需工具搜索（Tool Search Tool），可在不牺牲多工具调用准确率的前提下节省 **85% 以上** 的前置工具定义 Token 消耗。
- **固定 `tools` → `system` → `messages` 缓存前缀：** [Prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching) 明确记录了平台级前缀匹配顺序为 `tools` → `system` → `messages`——一旦在会话中途变更 `tools[]`，整条 `system` 与 `messages` 缓存前缀将立刻失效。
- **Manus 生产级 KV-Cache 命中率经验：** [Context Engineering for AI Agents: Lessons from Building Manus](https://manus.im/blog/Context-Engineering-for-AI-Agents-Lessons-from-Building-Manus) 指出，KV-Cache 命中率是生产级 Agent 降低延迟与成本的首要指标，并强调必须保持提示词前缀（含工具定义）稳定，以及通过状态掩码而非增删工具定义来维持上下文一致性。
- **Code Mode 与沙盒执行压缩：** [Code execution with MCP: Building more efficient agents](https://www.anthropic.com/research/code-execution-with-mcp)、[Code Mode: the better way to use MCP](https://blog.cloudflare.com/code-mode/) 与 [Code Mode: give agents an entire API in 1,000 tokens](https://blog.cloudflare.com/code-mode-mcp/) 展示了如何用 `search()` + `execute()` 双原语将完整 API 压缩至约 **1,000 tokens**（实现 **99.9%** 级的上下文压缩），印证了将大负载过滤留在沙盒内存中的必要性。
- **推理引擎级前缀块与基数树机制：** [SGLang: Efficient Execution of Structured Language Model Programs](https://arxiv.org/abs/2312.07104)（`arXiv:2312.07104`，RadixAttention 基数树自动复用）与 [Automatic Prefix Caching](https://docs.vllm.ai/en/stable/features/automatic_prefix_caching/)（vLLM 基于固定大小 KV 块的哈希前缀匹配）从底层解释了为何必须冻结并规范化 `tools[]` 的 JSON 序列化顺序。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://modelcontextprotocol.io/docs/2026-07-28/develop/clients/client-best-practices">Model Context Protocol: Client Best Practices (2026-07-28)</a> · <a href="https://modelcontextprotocol.io/community/working-groups/progressive-disclosure">Model Context Protocol: Progressive Disclosure Charter (2026-06)</a> · <a href="https://developers.openai.com/api/docs/guides/tools-tool-search">OpenAI API Guide: Tool search</a> · <a href="https://www.anthropic.com/research/advanced-tool-use">Introducing advanced tool use on the Claude Developer Platform</a> · <a href="https://platform.claude.com/docs/en/agents-and-tools/tool-use/tool-search-tool">Tool search tool</a> · <a href="https://platform.claude.com/docs/en/build-with-claude/prompt-caching">Prompt caching</a> · <a href="https://manus.im/blog/Context-Engineering-for-AI-Agents-Lessons-from-Building-Manus">Context Engineering for AI Agents: Lessons from Building Manus</a> · <a href="https://www.anthropic.com/research/code-execution-with-mcp">Code execution with MCP: Building more efficient agents</a> · <a href="https://blog.cloudflare.com/code-mode/">Code Mode: the better way to use MCP</a> · <a href="https://blog.cloudflare.com/code-mode-mcp/">Code Mode: give agents an entire API in 1,000 tokens</a> · <a href="https://arxiv.org/abs/2312.07104">SGLang: Efficient Execution of Structured Language Model Programs</a> · <a href="https://docs.vllm.ai/en/stable/features/automatic_prefix_caching/">Automatic Prefix Caching</a></p>
