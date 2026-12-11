---
title: "別在對話中途改寫 tools：不破 KV Cache 的通用 Agent 動態工具載入架構"
description: "為什麼在對話中途改寫 tools[] 會摧毀 vLLM、SGLang 與 API 閘道上的 KV Cache——以及如何透過凍結三個靜態 Meta-Tools 來保留 100% 的 Prefix Cache 命中率。"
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

將 AI Agent 連接到數十個 MCP 伺服器與數百個函式時，會立刻引發一個 Context Engineering 的致命問題：**過度膨脹的工具箱（the overstuffed toolbox）**。在系統啟動時急切地把所有 JSON Schema、參數說明與列舉清單（enum）全數塞進 Prompt，在使用者還沒提出任何問題之前，就已經燒掉約 **150,000 tokens**。**MCP Client Best Practices（`2026-07-28`）** 與以 Grouping、Tool Search 和 Code Mode 為核心架構的 **MCP Progressive Disclosure Charter（`2026-06`）** 皆建議：一旦工具定義超過 Context Window 的 **1%–5%**，就應採用漸進式探索（progressive discovery）。

<p class="mfig-source-note"><span class="mfig-source-label">原文出處</span> <a href="https://modelcontextprotocol.io/docs/2026-07-28/develop/clients/client-best-practices">Model Context Protocol: Client Best Practices (2026-07-28)</a> · <a href="https://modelcontextprotocol.io/community/working-groups/progressive-disclosure">Model Context Protocol: Progressive Disclosure Charter (2026-06)</a> · <a href="https://developers.openai.com/api/docs/guides/tools-tool-search">OpenAI API Guide: Tool search</a></p>

<figure class="mfig-frame"><img src="/images/dynamic-tools/official-mcp-progressive-discovery.svg" alt="MCP 官方架構比較圖：預載全部工具定義消耗約 150,000 tokens，漸進式探索僅需約 2,000 tokens" width="760" height="440" loading="eager" /><figcaption>FIG 01 // MCP 2026-07-28 官方比較圖：全量預載會在一開始消耗約 150,000 tokens，而漸進式探索僅載入與當前任務相關的約 2,000 tokens Schema。</figcaption></figure>

然而，最直覺的解法——在 Turn 1 搜尋工具，並在 Turn 2 將它們的 Schema 注入 `tools[]`——卻會觸發一個代價高昂的悖論：**在對話中途改寫 `tools[]` 會讓 Prefix KV Cache 全面失效，其未快取的 Prefill Token 成本往往比全量預載還貴。**

## 底層 KV Cache 運作機制：為什麼 `tools[]` 神聖不可侵犯

要理解為什麼動態改寫 `tools[]` 會適得其反，必須先看推論引擎與 API 閘道在計算 Attention Keys 與 Values 之前，是如何將請求序列化為 Token 串流的。

在 **Anthropic Messages API** 中，Prompt Caching 會依照嚴格的階層順序評估前綴：**`tools` → `system` → `messages`**。而在自建的開源權重推論引擎（**vLLM** 與 **SGLang**）中，伺服器會套用模型的 Jinja Chat Template，將 **`system + tools` → `messages`** 渲染成一維的平坦 Token 陣列。在這兩種架構下，`tools[]` 都位於整個 Prompt 的絕對根部——在系統提示詞之前，也在 Turn 1 之前。

這個根部位置與現代推論引擎索引 KV 記憶體的方式會產生致命的連鎖反應：

- **vLLM 的 16-Token 區塊雜湊（Block Hashing）：** vLLM 的 Automatic Prefix Caching（APC）會將渲染後的 Token 串流切分為固定大小的 **16-token KV 區塊**。每個區塊都以鏈式雜湊 `(parent_block_hash, token_ids[i..i+15])` 作為鍵值。只要你在 Turn 2 於 `tools[]` 中插入、移除或重新排序任何一個工具 Schema，Block 0（或 `tools[]` 與 `system` 交界處）內的 Token ID 就會改變。由於後續每一個區塊的雜湊都依賴其父區塊雜湊，**100% 的下游區塊——包括系統提示詞、對話歷史與先前的工具輸出——都會發生 Cache Miss**，必須從頭重新計算。
- **SGLang 的 RadixAttention 前綴樹：** SGLang 將快取的 KV 狀態儲存在 GPU HBM 中的一棵 Token 序列 **Radix Tree（基數樹）** 上。改寫 `tools[]` 會迫使 Radix Tree 直接在根部分歧點分裂，為整段對話的剩餘部分建立一條未快取的新分支。即使 `messages[]` 中有 98% 的 Token 與 Turn 1 完全相同，也無法重用 Turn 1 的 KV 張量，因為它們的前綴路徑已經不再匹配。
- **非決定性的 JSON Key 排序：** 即使完全沒有新增或刪除工具，若從 `Map` 或資料庫查詢動態重建 `tools[]` 時，物件 Key 的插入順序發生變動（例如 Turn 1 先序列化 `properties` 再序列化 `description`，Turn 2 卻反過來），就會改變 JSON 字串的 BPE 分詞結果。單單一個 Key 順序交換，就足以讓你的 Prefix Cache 命中率從 >90% 無聲無息地掉到 0%。
- **各家供應商的特定失效模式：** OpenAI 的 Responses API（`tool_search`、`defer_loading: true` 與 `additional_tools`）在自家託管執行環境內部避開了這個陷阱，做法是將探索到的 Schema 附加到**當前 Context 的尾端**，而非重寫 `tools[]`。然而一旦離開 OpenAI 的閉環，可攜性便會瞬間瓦解：Anthropic 的 API 禁止在同一個工具定義上同時使用 `defer_loading: true` 與 `cache_control`（會直接回傳 `400 Bad Request`）；而 LiteLLM 等跨供應商閘道則要麼在不支援的路由上直接剝除 `tool_search`，要麼退回到一開始就把所有延遲載入的 Schema 全數傾倒進 Prompt。

<figure class="mfig-frame"><img src="/images/dynamic-tools/fig01-kv-cache-trap.zh-hant.svg" alt="對比直接改寫 tools[] 導致 KV Cache 失效與向 messages[] 尾端追加保留快取的架構圖" width="960" height="480" loading="lazy" /><figcaption>FIG 02 // 為什麼改寫 tools[] 會從 Turn 1 起擊穿 vLLM 16-token 區塊雜湊與 SGLang RadixAttention，而將探索結果追加至 messages[] 則能完整保留前綴快取。</figcaption></figure>

## 通用解法：凍結 `tools[]`，向 `messages[]` 尾端追加

要在 OpenAI、Anthropic、vLLM 與 SGLang 上都確保 **100% 的 Prefix KV Cache 命中率**，關鍵在於別再把 `tools[]` 當成可變動的註冊表。在 Turn 0 就將 `tools[]` 凍結為**三個靜態 Meta-Tools**（合計約 300–500 tokens），並以決定性的 Key 順序序列化：

1. **`search_tools`**：使用混合式 **BM25 + 向量相似度**（或正則／子代理過濾）查詢 Host 端的本地工具目錄。支援三種漸進式詳細層級——`name_only`、`summary` 與 `full`——讓模型只為真正需要的詮釋資料支付 Context Token。
2. **`get_tool_details`**：為 1–3 個候選工具取得完整的 `inputSchema`（以及選填的 `outputSchema`），背後由每個工作階段（per-session）的去重快取支援。
3. **`call_tool({ name, arguments })`**：透過 Host 端分派執行；Host 會在轉發給目標 MCP 伺服器之前，先針對真實的 JSON Schema 驗證 `arguments`。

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

由於 `search_tools`、`get_tool_details` 與 `call_tool` 回傳的都是標準的 `tool_result` 訊息，嚴格追加在 **`messages[]` 的尾端**，因此 `tools[]` 前綴從 Turn 0 到 Turn $N$ 都能保持逐位元完全一致（byte-for-byte identical）。vLLM 中的每一個 16-token 區塊以及 SGLang 中的每一個 Radix 節點都能穩穩釘在快取裡。

<figure class="mfig-frame"><img src="/images/dynamic-tools/fig02-search-detail-call.zh-hant.svg" alt="通用 3-Meta-Tool 模式循序圖：Turn 0 凍結 tools[]，並透過 search_tools、get_tool_details 與 call_tool 將結果追加至 messages[]" width="960" height="480" loading="lazy" /><figcaption>FIG 03 // 通用 3-Meta-Tool 迴圈：Turn 0 凍結 tools[]，所有探索與執行結果皆追加至 messages[] 尾端，達成 100% Prefix Cache 重用。</figcaption></figure>

| 模式 | `tools[]` 前綴穩定性 | 跨供應商可攜性 | 初始 Token 開銷 |
| --- | --- | --- | --- |
| **直接改寫 `tools[]`** | 每次探索回合都會失效 | 所有平台皆承受高額 Cache-Miss 懲罰 | 初始較低，重新 Prefill 時暴增 |
| **OpenAI `tool_search`** | 透過伺服器端注入保留 | 僅限 OpenAI Responses / Agents API | 極小（延遲載入的命名空間） |
| **通用 3-Meta-Tool** | 跨回合 **100% 逐位元一致** | **全平台通用**（OpenAI、Anthropic、vLLM、SGLang） | **固定約 300–500 tokens** |

## TypeScript 生產環境 Host Harness 實作

要把 3-Meta-Tool 模式搬進生產環境，需要一個 Host 端分派器（dispatcher）來處理三個棘手的失效情境：雜訊過多的搜尋結果、跨回合重複抓取相同的 Schema，以及無效的內層參數（因為 `call_tool.arguments` 被宣告為通用物件型別，模型會失去對內層參數的原生受限解碼能力）。

以下這份 TypeScript Harness 為 `search_tools` 實作了混合式 BM25 + 向量排序、為 `get_tool_details` 實作了每個工作階段的 `fetchedSchemas` 集合（避免重複輸出 800 tokens 的 Schema，改回傳精簡指標），並在 `call_tool` 內部執行嚴格的 Ajv 驗證，讓模型在單一回合內就能自行修正欄位層級的錯誤：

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
        const score = 0.6 * bm25 + 0.4 * vec; // Hybrid ranker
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

      // Dedup cache: avoid re-emitting ~800 tokens if schema is already in context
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
    // Forward validated JSON-RPC tools/call to the target MCP transport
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

請注意這套設計的錯誤邊界有多乾淨：一旦模型猜錯了 enum 值或漏掉某個必填的巢狀欄位，`handleCall` 會在微秒級內於本地攔截並回傳結構化的 `validationErrors` 陣列。MCP 伺服器永遠不會收到格式錯誤的請求流量，而模型也能在下一個回合立刻修好精確的 JSON 路徑。

## 不改寫 `tools[]` 的 MCP `2026-07-28` 生命週期與快取提示

在多租戶或支援熱重載（hot-reloading）的環境中，工具幾乎不可能是靜態不變的。MCP 伺服器可能會在使用者完成驗證後開放新的資料庫遷移工具，或者在工作區切換為唯讀模式時撤銷寫入工具。**MCP `2026-07-28` Client Best Practices** 正式定義了兩項核心生命週期原語來處理動態目錄：

- **`server/discover`：** 回傳可用能力以及明確的快取詮釋資料——具體包含 `ttlMs`（Host 可快取該目錄的時間長度）與 `cacheScope`（`"session"`、`"global"` 或 `"request"`）。
- **`subscriptions/listen`（`notifications/tools/list_changed`）：** 允許 Host 訂閱推播通知，只要伺服器的工具定義在工作階段中途發生變更，便能即時收到通知。

如果你的 Client 在收到 `notifications/tools/list_changed` 或 `ttlMs` 過期時，天真地去更新 LLM 的 `tools[]` 陣列，就會立刻觸發前面提到的 KV Cache 失效懲罰。然而在 3-Meta-Tool 架構下，**Host 只會更新自己本地的 `MetaToolHarness` 註冊表**：

1. MCP 伺服器送出 `notifications/tools/list_changed`。
2. Host 對該伺服器呼叫 `tools/list`，重新索引其 BM25／向量嵌入項目、重新編譯 Ajv 驗證器，並遞增每個被修改工具的 `version` 雜湊。
3. 傳給 LLM 的 `tools[]` 前綴維持 **100% 凍結**。
4. 如果模型呼叫了舊版工具或已被移除的工具，`get_tool_details` 會偵測到版本不符並提供更新後的 Schema，而 `call_tool` 則會回傳結構化的 `isError: true` 訊息，指示模型重新探索更新後的函式簽章。

## 將工具探索與 MCP Code Mode 組合使用

漸進式探索解決了 **Schema 膨脹（schema bloat）**，但無法解決 **Payload 膨脹（payload bloat）**。如果 Agent 查詢 Prometheus 伺服器或 GitHub Issues API，且每次呼叫都收到 500 筆 JSON 紀錄，那麼連續的 `call_tool` 回合依然會用超過 100,000 tokens 的原始資料灌爆 `messages[]`。

**MCP Progressive Disclosure Charter（`2026-06`）** 將 Tool Search 與 **MCP Code Mode** 配對使用：與其讓龐大的中介 Payload 穿過模型的 Context Window，不如由 Host 在沙盒執行環境（**Deno**、**`isolated-vm`**、**Wasmtime**、**Monty** 或 **`pctx`**）中執行模型撰寫的編排腳本。

這兩種模式能自然地組合運作：

1. **探索並編譯強型別 Stub：** 一旦 `get_tool_details` 為少數幾個工具解析出 `inputSchema` 與 `outputSchema`，Host 就會將這些 Schema 編譯為沙盒內部的強型別 TypeScript、Python 或 WIT 函式 Stub。
2. **在沙盒記憶體中執行：** 模型撰寫一小段腳本呼叫這些 Stub，在記憶體中串接分頁回應、過濾 500 筆錯誤日誌，最後只回傳彙整後的結果。
3. **透過 `extract(value, ExpectedType)` 處理無型別伺服器：** 許多社群 MCP 伺服器會省略 `outputSchema`，直接回傳非結構化的 JSON 資料塊。在像 `pctx` 這類 Code Mode 執行環境中，Host 會暴露一個執行期輔助函式 `extract(value, ExpectedType)`，在沙盒內依據模型指定的 Schema 驗證並窄化無型別的工具輸出——將超過 100K+ tokens 的原始中介 Payload 壓縮成僅約 **~15 tokens** 的強型別輸出放進 `messages[]`。

## 生產環境檢查清單

在將動態工具載入推上生產環境前，請先確認以下四項不變原則：

1. **遵守 1%–5% 門檻：** 漸進式探索會增加 1–2 次額外的往返回合。如果你的完整工具集總量低於 **Context Window 的 1%–5%**，採用決定性 Key 排序的全量預載會更快也更單純。
2. **凍結並正規化 `tools[]`：** 絕對不要在工作階段中途改寫 `tools[]`，並在 Turn 0 就將 JSON Key 順序正規化，確保 vLLM 的 16-token 區塊與 SGLang 的 Radix 節點永遠不會分裂。
3. **在 Host 端去重與驗證：** 在 `get_tool_details` 中追蹤每個工作階段已抓取的 Schema 版本，並在 `call_tool` 接觸任何 MCP 伺服器之前先執行 Ajv 驗證。
4. **面對大型 Payload 時升級為 Code Mode：** 用 3-Meta-Tool 模式維持 Schema 精簡，並用沙盒化的 Code Mode 執行環境將中介資料留在 `messages[]` 之外。

<p class="mfig-source-note"><span class="mfig-source-label">原文出處</span> <a href="https://modelcontextprotocol.io/docs/2026-07-28/develop/clients/client-best-practices">Model Context Protocol: Client Best Practices (2026-07-28)</a> · <a href="https://modelcontextprotocol.io/community/working-groups/progressive-disclosure">Model Context Protocol: Progressive Disclosure Charter (2026-06)</a> · <a href="https://developers.openai.com/api/docs/guides/tools-tool-search">OpenAI API Guide: Tool search</a></p>
