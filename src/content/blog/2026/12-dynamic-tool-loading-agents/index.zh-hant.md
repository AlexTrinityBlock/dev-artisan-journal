---
title: "別在對話中途改寫 tools：不破 KV Cache 的通用 Agent 動態工具載入架構"
description: "解析為什麼動態改寫 tools[] 會摧毀 vLLM 與 SGLang 的 KV Cache，以及如何用凍結的 3 個 Meta-Tools（search_tools、get_tool_details、call_tool）在所有推論引擎實現零失效的動態工具載入。"
pubDate: 2026-12-11
category: "Agent Engineering"
tags: ["mcp", "kv-cache", "tool-search", "agent-engineering", "vllm", "prompt-caching"]
featured: false
author: "Alex Trinity"
readTime: "閱讀時間 10 分鐘"
cardImage: "./cover.webp"
cardImageAlt: "展示動態工具載入從 150K 降至 2K tokens 並保留 Prefix Cache 的編輯封面圖"
---

# 別在對話中途改寫 tools：不破 KV Cache 的通用 Agent 動態工具載入架構

工具達 Context Window **1%–5%**（約 **150,000 tokens**）時，**MCP Client Best Practices (2026-07-28)** 與 **Progressive Disclosure Charter (2026-06)** 建議改用漸進式載入；但中途改寫 `tools[]` 擊穿 KV Cache 往往更貴。

<p class="mfig-source-note"><span class="mfig-source-label">原文出處</span> <a href="https://modelcontextprotocol.io/docs/2026-07-28/develop/clients/client-best-practices">Model Context Protocol: Client Best Practices (2026-07-28)</a> · <a href="https://modelcontextprotocol.io/community/working-groups/progressive-disclosure">Model Context Protocol: Progressive Disclosure Charter (2026-06)</a> · <a href="https://developers.openai.com/api/docs/guides/tools-tool-search">OpenAI API Guide: Tool search</a></p>

<figure class="mfig-frame"><img src="/images/dynamic-tools/official-mcp-progressive-discovery.svg" alt="MCP 官方架構比較圖：預載全部工具定義消耗約 150,000 tokens，漸進式探索僅需約 2,000 tokens" width="760" height="440" loading="eager" /><figcaption>FIG 01 // MCP 2026-07-28 官方比較圖：全量預載約 150,000 tokens，漸進式探索降至約 2,000 tokens。</figcaption></figure>

## 底層 KV Cache 運作機制

OpenAI `tool_search` 靠原廠 **Context-End Injection** 黑箱保快取。離開原廠後：Anthropic 依序序列化 `tools` → `system` → `messages`，混用 `defer_loading: true` 與 `cache_control` 會回 **`400 Bad Request`**；LiteLLM 不支援路由會丟棄 `tool_search`；vLLM／SGLang Chat Template 將 `system + tools` 置於最前端，vLLM **16-token block hash** 位移、SGLang **RadixAttention** 樹根分叉，`tools[]` 內 JSON key 順序不固定也會默默破快取。

<figure class="mfig-frame"><img src="/images/dynamic-tools/fig01-kv-cache-trap.zh-hant.svg" alt="直接修改 tools[] 導致 vLLM 16-token block hash 與 SGLang RadixAttention 整條 KV Cache 失效的架構對比圖" width="960" height="480" loading="lazy" /><figcaption>FIG 02 // KV Cache 陷阱：tools[] 位於序列最前端，中途改寫會讓 Prefix Hash 改變並摧毀快取。</figcaption></figure>

## Host 端實作藍圖（TypeScript）

Turn 0 凍結 `tools[]` 為 `search_tools`、`get_tool_details`、`call_tool`（約 300–500 tokens），結果只向 `messages[]` **尾端**追加：

<figure class="mfig-frame"><img src="/images/dynamic-tools/fig02-search-detail-call.zh-hant.svg" alt="凍結 tools[] 為 3 個 Meta-Tools，並只向 messages[] 尾端追加探索結果的三步迴圈圖" width="960" height="480" loading="lazy" /><figcaption>FIG 03 // 通用解法：凍結 3 個 Meta-Tools，透過 search → detail → call 只向 messages[] 尾端追加。</figcaption></figure>

```typescript
class ToolHost {
  reg = new Map<string, any>(); seen = new Map<string, Set<string>>();
  searchTools(q: string, lv: "names"|"summary"|"full" = "summary") {
    return [...this.reg.values()].map(t => ({ t, s: 0.4*bm25(q,t) + 0.6*cos(q,t.vec) }))
      .sort((a,b) => b.s - a.s).slice(0,8)
      .map(({t}) => lv==="names" ? t.name : lv==="summary" ? {name:t.name, desc:t.desc} : t);
  }
  getToolDetails(sid: string, names: string[]) {
    const s = this.seen.get(sid) ?? this.seen.set(sid, new Set()).get(sid)!;
    return names.map(n => s.has(n) ? {name:n, cached:true} : (s.add(n), this.reg.get(n)));
  }
  async callTool(n: string, args: unknown, rpc: Function) {
    const v = ajv.compile(this.reg.get(n).inputSchema);
    return v(args) ? {ok:true, res:await rpc(n,args)} : {ok:false, fields:v.errors?.map(e=>({path:e.instancePath, msg:e.message}))};
  }
}
```

`getToolDetails` 以 Session 去重只回精簡指標；`callTool` 以 Ajv 嚴格驗證，失敗回傳欄位級錯誤讓模型原地自癒。

## MCP 2026-07-28 與 Code Mode

- **熱更新不改 `tools[]`**：依 `server/discover` 的 `ttlMs` / `cacheScope` 與 `subscriptions/listen`（`notifications/tools/list_changed`）更新 Host「本地註冊表」並清 `seen`，`tools[]` Prefix 100% 凍結。
- **Code Mode**：將 `inputSchema` / `outputSchema` 編譯為 **Deno**、**`isolated-vm`**、**Wasmtime**、**Monty** 或 **`pctx`** 型別存根；無 `outputSchema` 時以 `extract(value, ExpectedType)` 過濾，將 **100K+ tokens** 輸出壓至約 **15 tokens**。

<p class="mfig-source-note"><span class="mfig-source-label">參考資料</span> <a href="https://modelcontextprotocol.io/docs/2026-07-28/develop/clients/client-best-practices">Model Context Protocol: Client Best Practices (2026-07-28)</a> · <a href="https://modelcontextprotocol.io/community/working-groups/progressive-disclosure">Model Context Protocol: Progressive Disclosure Charter (2026-06)</a> · <a href="https://developers.openai.com/api/docs/guides/tools-tool-search">OpenAI API Guide: Tool search</a></p>
