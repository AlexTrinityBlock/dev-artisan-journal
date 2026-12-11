---
title: "别在对话中途改写 tools：不破 KV Cache 的通用 Agent 动态工具加载架构"
description: "为什么对话中途修改 tools[] 会引爆 vLLM 与 SGLang 的 KV Cache 雪崩？本文拆解 OpenAI tool_search 局限，并给出冻结 3 个 Meta-Tool、仅向 messages[] 尾端追加的通用架构。"
pubDate: 2026-12-11
category: "Agent Engineering"
tags: ["mcp", "kv-cache", "tool-search", "agent-engineering", "vllm", "prompt-caching"]
featured: false
author: "Alex Trinity"
readTime: "阅读时间 10 分钟"
cardImage: "./cover.webp"
cardImageAlt: "展示动态工具加载从 150K 降至 2K tokens 并保留 Prefix Cache 的编辑封面图"
---

# 别在对话中途改写 tools：不破 KV Cache 的通用 Agent 动态工具加载架构

挂载上百个工具时，全量 Schema 会吞掉 **150,000 tokens**，推高 TTFT 并稀释准确率。**MCP Client Best Practices (2026-07-28)** 与 **MCP Progressive Disclosure Charter (2026-06)** 建议：达上下文 **1%–5% 阈值**时转向 Grouping、Tool Search 或 Code Mode。

<p class="mfig-source-note"><span class="mfig-source-label">原文出处</span> <a href="https://modelcontextprotocol.io/docs/2026-07-28/develop/clients/client-best-practices">Model Context Protocol: Client Best Practices (2026-07-28)</a> · <a href="https://modelcontextprotocol.io/community/working-groups/progressive-disclosure">Model Context Protocol: Progressive Disclosure Charter (2026-06)</a> · <a href="https://developers.openai.com/api/docs/guides/tools-tool-search">OpenAI API Guide: Tool search</a></p>

<figure class="mfig-frame"><img src="/images/dynamic-tools/official-mcp-progressive-discovery.svg" alt="MCP 官方对比图：全量预载消耗约 150,000 tokens，渐进式发现仅需约 2,000 tokens" width="760" height="440" loading="eager" /><figcaption>FIG 01 // MCP 对比图：全量预载约 150K tokens，渐进式发现降至约 2K tokens。</figcaption></figure>

但**在对话中途修改 `tools[]`** 会斩断 KV Cache，迫使历史对话全量重算——**比塞满工具更贵。**

## 底层 KV Cache 机制与 `tool_search` 陷阱

**Anthropic** 按 `tools` → `system` → `messages` 计算 `cache_control`；**vLLM / SGLang** Chat Template 将 `tools[]` 渲染为 `system + tools` → `messages`。中途改写 `tools[]` 会引爆雪崩：
- **vLLM 16-token Block Hash 位移**：APC 以 16 tokens 链式哈希，增删工具导致偏移错位，全段历史失效。
- **SGLang RadixAttention 分叉**：改写树根 `tools[]` 直接分叉出新路径，前缀命中归零。
- **JSON Key 顺序抖动**：`tools[]` 属性键未确定性排序也会静默破缓存。

**OpenAI** `tool_search`、`defer_loading: true` 与 `additional_tools` 靠服务端 **Context-End Injection** 尾端追加保缓存；但 **Anthropic** 混用 `defer_loading: true` 与 `cache_control` 会报 `400 Bad Request`，**LiteLLM** 在不支持路由上也会丢弃 `tool_search`。

<figure class="mfig-frame"><img src="/images/dynamic-tools/fig01-kv-cache-trap.zh-hans.svg" alt="对话中途修改 tools[] 导致 vLLM 16-token block hash 与 SGLang RadixAttention 前缀缓存雪崩失效示意图" width="960" height="480" loading="lazy" /><figcaption>FIG 02 // 中途改写 Prefix 前端的 tools[] 会击穿 vLLM 与 SGLang 前缀缓存。</figcaption></figure>

## 通用解法：冻结 `tools[]`，仅向 `messages[]` 尾端追加

Turn 0 冻结 `tools[]`，只放 **3 个 Meta-Tools（300–500 tokens）**，发现结果全数追加至 `messages[]` **尾端**：`search_tools`、`get_tool_details` 与 `call_tool({ name, arguments })`，Prefix **byte-for-byte 一致**。

<figure class="mfig-frame"><img src="/images/dynamic-tools/fig02-search-detail-call.zh-hans.svg" alt="冻结 3 个 Meta-Tools（search_tools、get_tool_details、call_tool）并只向 messages[] 尾端追加的通用架构图" width="960" height="480" loading="lazy" /><figcaption>FIG 03 // 冻结 3 个 Meta-Tools，经 search → detail → call 追加至 messages[] 尾端。</figcaption></figure>

| 方案 | Prefix Cache | 可移植性 | 首轮开销 |
| :--- | :--- | :--- | :--- |
| 中途改 `tools[]` | 极低（全量重算） | 差 | 随加载递增 |
| OpenAI `tool_search` | 高（服务端黑盒） | 仅原厂 | 数百 tokens |
| `search + detail + call` | **100% 保留** | **全平台** | **300–500 tokens** |

## Host 端 TypeScript 实现与 MCP `2026-07-28` / Code Mode

Host 网关：`search_tools` 做 BM25 + 向量混合计分与 `names|summary|full` 三级返回；`get_tool_details` 用 Session 去重集合对已查 Schema 回精简指针；`call_tool` 用 Ajv/Zod 严格校验并返回字段级错误自愈。

```ts
class ToolGateway {
  loaded = new Set<string>();
  search(q: string, lvl: "names" | "summary" | "full" = "summary") {
    return hybridRank(this.reg, q).slice(0, 8).map((t) => lvl === "names" ? { name: t.name } : lvl === "summary" ? { name: t.name, desc: t.desc } : (this.loaded.add(t.name), t));
  }
  details(names: string[]) { return names.map((n) => this.loaded.has(n) ? { name: n, status: "cached_pointer" } : (this.loaded.add(n), this.reg.get(n))); }
  async call(name: string, args: unknown) {
    const t = this.reg.get(name);
    return t?.validate(args) ? { ok: true, res: await mcpCall(name, args) } : { ok: false, issues: t?.validate.errors?.map((e) => ({ path: e.instancePath, msg: e.message })) };
  }
}
```

结合 **MCP `2026-07-28`** 的 `server/discover`、`ttlMs` / `cacheScope` 与 `subscriptions/listen`（`notifications/tools/list_changed`），Host 在**本地注册表**热更新并清理 `loaded`，`tools[]` Prefix 保持 **100% 冻结**。若**输出**撑爆窗口，叠加 **MCP Code Mode**：将 `inputSchema` / `outputSchema` 编译为 **Deno**、**`isolated-vm`**、**Wasmtime**、**Monty** 或 **`pctx`** 沙盒存根，无 `outputSchema` 时用 `extract(value, ExpectedType)` 裁剪，把 **100K+ tokens** 中间输出压至 **~15 tokens**。

<p class="mfig-source-note"><span class="mfig-source-label">原文出处</span> <a href="https://modelcontextprotocol.io/docs/2026-07-28/develop/clients/client-best-practices">Model Context Protocol: Client Best Practices (2026-07-28)</a> · <a href="https://modelcontextprotocol.io/community/working-groups/progressive-disclosure">Model Context Protocol: Progressive Disclosure Charter (2026-06)</a> · <a href="https://developers.openai.com/api/docs/guides/tools-tool-search">OpenAI API Guide: Tool search</a></p>
