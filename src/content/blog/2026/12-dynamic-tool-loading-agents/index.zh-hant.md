---
title: "別在對話中途改寫 tools：不破 KV Cache 的通用 Agent 動態工具載入架構"
description: "解析為什麼動態改寫 tools[] 會摧毀 vLLM 與 SGLang 的 KV Cache，以及如何用凍結的 3 個 Meta-Tools（search_tools、get_tool_details、call_tool）在所有推論引擎實現零失效的動態工具載入。"
pubDate: 2026-12-11
category: "Agent Engineering"
tags: ["mcp", "kv-cache", "tool-search", "agent-engineering", "vllm", "prompt-caching"]
featured: false
author: "Alex Trinity"
readTime: "閱讀時間 6 分鐘"
cardImage: "./cover.webp"
cardImageAlt: "展示動態工具載入從 150K 降至 2K tokens 並保留 Prefix Cache 的編輯封面圖"
---

# 別在對話中途改寫 tools：不破 KV Cache 的通用 Agent 動態工具載入架構

當 Agent 串接數十個 MCP Server 與上百個工具時，若在對話開頭預載全部 JSON Schema，工具定義就會吞掉約 **150,000 tokens**，推高延遲並稀釋選工具準確率。**MCP Client Best Practices (2026-07-28)** 與 **Progressive Disclosure Charter (2026-06)** 指出，工具定義達 Context Window 的 **1%–5%** 時，應切換為 **Grouping**、**Tool Search** 或 **Code Mode**。但若在對話中途動態修改 `tools[]`，打破 KV Cache 導致全面重算，往往比塞滿工具更貴。

<p class="mfig-source-note"><span class="mfig-source-label">原文出處</span> <a href="https://modelcontextprotocol.io/docs/2026-07-28/develop/clients/client-best-practices">Model Context Protocol: Client Best Practices (2026-07-28)</a> · <a href="https://modelcontextprotocol.io/community/working-groups/progressive-disclosure">Model Context Protocol: Progressive Disclosure Charter (2026-06)</a> · <a href="https://developers.openai.com/api/docs/guides/tools-tool-search">OpenAI API Guide: Tool search</a></p>

<figure class="mfig-frame"><img src="/images/dynamic-tools/official-mcp-progressive-discovery.svg" alt="MCP 官方架構比較圖：預載全部工具定義消耗約 150,000 tokens，漸進式探索僅需約 2,000 tokens" width="760" height="440" loading="eager" /><figcaption>FIG 01 // MCP 2026-07-28 官方比較圖：全量預載約 150,000 tokens，漸進式探索降至約 2,000 tokens。</figcaption></figure>

## OpenAI tool_search 的幻覺與 KV Cache 陷阱

OpenAI Responses API 的 `tool_search`、`defer_loading: true` 與 `additional_tools` 能維持快取，全靠原廠伺服端的 **Context-End Injection** 黑箱，將新工具注入快取斷點之後。離開原廠環境便會失靈：

- **代理閘道**：如 LiteLLM 在不支援 `tool_search` 的路由上，會降級為全量送出或直接報錯。
- **自建推論引擎（vLLM / SGLang）**：`tools[]` 序列化在序列最前端（Prefix）。vLLM 用 **16-token block hash**、SGLang 用 **RadixAttention** 比對前綴；中途增刪或重排 `tools[]`，Prefix Hash 立即改變，整條 KV Cache 雪崩式失效並重算 Prefill。

<figure class="mfig-frame"><img src="/images/dynamic-tools/fig01-kv-cache-trap.zh-hant.svg" alt="直接修改 tools[] 導致 vLLM 16-token block hash 與 SGLang RadixAttention 整條 KV Cache 失效的架構對比圖" width="960" height="480" loading="lazy" /><figcaption>FIG 02 // KV Cache 陷阱：tools[] 位於序列最前端，中途改寫會讓 Prefix Hash 改變並摧毀快取。</figcaption></figure>

## 通用解法：凍結 tools[]，只向 messages[] 尾端追加

核心原則：**Turn 0 即凍結 `tools[]` 為 3 個固定 Meta-Tools（約 300–500 tokens），所有探索與執行結果全作為標準 `tool` 訊息追加至 `messages[]` 尾端。**

```json
[
  { "name": "search_tools", "parameters": { "query": "string", "detail_level": "names | summary | full" } },
  { "name": "get_tool_details", "parameters": { "names": ["string"] } },
  { "name": "call_tool", "parameters": { "name": "string", "arguments": "object" } }
]
```

三步迴圈：
1. **`search_tools`**：以 BM25、向量、小型 Subagent 或混合檢索查詢，依 MCP 建議支援「僅名稱」、「名稱＋摘要」、「完整 Schema」三種層級。
2. **`get_tool_details`**：只為 1–3 個候選工具取回完整 `inputSchema`。
3. **`call_tool({ name, arguments })`**：Host 先做 JSON Schema 驗證再轉發執行。

結果只附加在 `messages[]` **尾端**，Prefix 永遠 byte-for-byte 一致，跨 OpenAI、Anthropic、vLLM 與 SGLang 皆 100% 保留 KV Cache。

<figure class="mfig-frame"><img src="/images/dynamic-tools/fig02-search-detail-call.zh-hant.svg" alt="凍結 tools[] 為 3 個 Meta-Tools，並只向 messages[] 尾端追加探索結果的三步迴圈圖" width="960" height="480" loading="lazy" /><figcaption>FIG 03 // 通用解法：凍結 3 個 Meta-Tools，透過 search → detail → call 只向 messages[] 尾端追加。</figcaption></figure>

| 架構方案 | Prefix Cache 保留 | 跨平台／自建推論支援 | 起始開銷 |
| --- | --- | --- | --- |
| 直接修改 `tools[]` | 0%（前綴變更即失效） | 高（但每輪重算極貴） | 低 |
| OpenAI `tool_search` | 僅限 OpenAI 原廠 | 低（依賴伺服端黑箱） | 低 |
| 通用 `search + detail + call` | **100%（尾端追加）** | **全面相容（vLLM / SGLang / 雲端）** | **300–500 tokens** |

## 生產環境護欄：檢索策略、Schema 驗證與 Code Mode

上線前建議補齊三道護欄：
1. **1%–5% 上下文門檻**：低於 1% 全量載入；超過 1%–5% 再啟用 3-Meta-Tool 模式。
2. **Host 端 Schema 驗證與自癒**：`call_tool` 轉發前先驗證 JSON Schema，失敗時回傳精確欄位錯誤讓模型自癒。
3. **Code Mode 壓縮輸出**：若「工具輸出」而非「定義」撐爆視窗，搭配 **MCP Code Mode**，在 **Deno**、**Wasmtime** 或 **`isolated-vm`** 沙盒過濾聚合後再回傳摘要。

<p class="mfig-source-note"><span class="mfig-source-label">參考資料</span> <a href="https://modelcontextprotocol.io/docs/2026-07-28/develop/clients/client-best-practices">Model Context Protocol: Client Best Practices (2026-07-28)</a> · <a href="https://modelcontextprotocol.io/community/working-groups/progressive-disclosure">Model Context Protocol: Progressive Disclosure Charter (2026-06)</a> · <a href="https://developers.openai.com/api/docs/guides/tools-tool-search">OpenAI API Guide: Tool search</a></p>
