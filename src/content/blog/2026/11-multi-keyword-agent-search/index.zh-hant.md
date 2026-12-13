---
title: "為 AI Agent 設計多關鍵字 grep 與 search 工具：單次呼叫、更廣覆蓋、更省力"
description: "分享實戰經驗：為何讓 Agent 的 grep 與 search 工具一次接受多個關鍵字（queries[]），能大幅減少模型來回呼叫、同時覆蓋同義詞與命名變體，並去重合併上下文。"
pubDate: 2026-11-30T02:22:16+01:00
category: "AI"
tags: ["AI Agents", "Tool Design", "ripgrep", "MCP", "Search"]
keywords: ["AI Agents", "多關鍵字搜尋", "ripgrep", "Agent 工具設計", "Model Context Protocol (MCP)", "Context Engineering", "Agent 系統架構", "LLM 工具呼叫", "AI 工程師", "Production AI"]
featured: false
author: "Alex.Hsiao"
readTime: "6 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "深色單色編輯風封面圖：MULTI-KEYWORD AGENT SEARCH，對比 4 次單關鍵字迴圈與 1 次多關鍵字批次搜尋"
---

替 AI Coding Agent 或文件檢索系統設計工具時，`grep` 與 `search` 幾乎是最常被呼叫的介面，但多數實作至今仍維持 `query: string` 的單一字串設計。表面上看起來乾淨直覺，實際上卻迫使模型在「想找出所有驗證邏輯」或「釐清某個錯誤碼」時，得把同義詞、縮寫與命名慣例拆成好幾輪個別搜尋。把參數從單一字串改為 `queries: string[]` 陣列，看似只是介面層的小改動，卻能同時壓低模型往返次數、減少重複的上下文 Token 消耗，並讓最關鍵的檔案在單次工具呼叫中直接浮出水面。

<p class="mfig-source-note">參考資源：<a href="https://github.com/BurntSushi/ripgrep" target="_blank" rel="noopener noreferrer">ripgrep (BurntSushi/ripgrep)</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/server/tools" target="_blank" rel="noopener noreferrer">MCP Tools 規範</a> · <a href="https://json-schema.org/understanding-json-schema/reference/array" target="_blank" rel="noopener noreferrer">JSON Schema Array 參考文件</a></p>

## 單一關鍵字的隱性成本

當 `grep` 或 `search` 一次只接受一個 `query` 字串，模型在探索陌生程式碼庫時會陷入典型的「猜測迴圈」：先試 `"oauth"`，發現結果不完整，下一輪再改試 `"jwt"`，接著換 `"session"`，最後補查 `"cookie"`。

這個看似無害的循序試探，實際上帶來四個隱性成本：

1. **多輪往返推高延遲**：每次工具呼叫都要經過一次完整推論與序列化，四個詞就是四次 LLM round-trip，整體等待時間線性膨脹。
2. **上下文 Token 重複燃燒**：每次搜尋結果回傳後，整段對話歷史會連同前一輪的檔案路徑與片段一起重新送進模型；若不同關鍵字命中同一支檔案的相鄰行數，相同的程式碼片段甚至會被讀進 Context 好幾次。
3. **單詞召回視野狹窄**：真實專案裡的命名從來不會只有一種拼法。`userId`、`user_id`、`accountId`、`uid` 可能各自出現在不同模組；單關鍵字工具一次只能看見其中一條線索，模型很容易在還沒看到全貌前就過早下判斷。
4. **缺少跨關鍵字共現訊號**：單獨搜尋四次時，工具層無從得知「哪支檔案同時出現了三個查詢詞」。最有可能是核心實作的檔案，反而被淹沒在大量只命中單一關鍵字的測試檔或設定檔之中。

<figure class="mfig">
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 380" width="840" height="380">
  <rect x="0" y="0" width="840" height="380" fill="#F0EFEB"/>
  <text x="28" y="34" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="15" font-weight="bold" fill="#1C1C1A" letter-spacing="0.4">單關鍵詞迴圈 vs. 多關鍵詞批次檢索</text>
  <text x="28" y="54" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="11" fill="#6A6963">比較循序 grep(query) 多輪往返與平行 grep(queries[]) 展開及去重排序</text>
  <line x1="28" y1="68" x2="812" y2="68" stroke="#C6C5BF" stroke-width="1"/>
  <!-- Left Panel -->
  <rect x="28" y="82" width="374" height="278" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="1"/>
  <text x="48" y="103" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="11" font-weight="bold" fill="#6A6963" letter-spacing="0.6">A · 單關鍵詞迴圈</text>
  <rect x="145" y="116" width="140" height="26" fill="#1C1C1A"/>
  <text x="215" y="133" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="11" font-weight="bold" fill="#F0EFEB" text-anchor="middle">LLM 代理</text>
  <line x1="215" y1="142" x2="215" y2="154" stroke="#8F8E88" stroke-width="1.2"/>
  <polygon points="212,150 218,150 215,155" fill="#8F8E88"/>
  <rect x="48" y="156" width="334" height="26" fill="#F0EFEB" stroke="#C6C5BF" stroke-width="1"/>
  <text x="60" y="173" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="11" font-weight="bold" fill="#6A6963">第 1 輪</text>
  <text x="122" y="173" font-family="DejaVu Sans Mono, Noto Sans CJK TC, monospace" font-size="11" fill="#1C1C1A">grep("oauth")</text>
  <text x="370" y="173" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="10.5" fill="#8F8E88" text-anchor="end">往返 #1</text><line x1="215" y1="182" x2="215" y2="190" stroke="#8F8E88" stroke-width="1.2"/><polygon points="212,186 218,186 215,191" fill="#8F8E88"/>
  <rect x="48" y="190" width="334" height="26" fill="#F0EFEB" stroke="#C6C5BF" stroke-width="1"/>
  <text x="60" y="207" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="11" font-weight="bold" fill="#6A6963">第 2 輪</text>
  <text x="122" y="207" font-family="DejaVu Sans Mono, Noto Sans CJK TC, monospace" font-size="11" fill="#1C1C1A">grep("jwt")</text>
  <text x="370" y="207" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="10.5" fill="#8F8E88" text-anchor="end">往返 #2</text><line x1="215" y1="216" x2="215" y2="224" stroke="#8F8E88" stroke-width="1.2"/><polygon points="212,220 218,220 215,225" fill="#8F8E88"/>
  <rect x="48" y="224" width="334" height="26" fill="#F0EFEB" stroke="#C6C5BF" stroke-width="1"/>
  <text x="60" y="241" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="11" font-weight="bold" fill="#6A6963">第 3 輪</text>
  <text x="122" y="241" font-family="DejaVu Sans Mono, Noto Sans CJK TC, monospace" font-size="11" fill="#1C1C1A">grep("session")</text>
  <text x="370" y="241" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="10.5" fill="#8F8E88" text-anchor="end">往返 #3</text><line x1="215" y1="250" x2="215" y2="258" stroke="#8F8E88" stroke-width="1.2"/><polygon points="212,254 218,254 215,259" fill="#8F8E88"/>
  <rect x="48" y="258" width="334" height="26" fill="#F0EFEB" stroke="#C6C5BF" stroke-width="1"/>
  <text x="60" y="275" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="11" font-weight="bold" fill="#6A6963">第 4 輪</text>
  <text x="122" y="275" font-family="DejaVu Sans Mono, Noto Sans CJK TC, monospace" font-size="11" fill="#1C1C1A">grep("cookie")</text>
  <text x="370" y="275" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="10.5" fill="#8F8E88" text-anchor="end">往返 #4</text>
  <rect x="48" y="300" width="334" height="44" fill="#F0EFEB" stroke="#8F8E88" stroke-width="1" stroke-dasharray="3,3"/>
  <text x="215" y="318" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="11" font-weight="bold" fill="#1C1C1A" text-anchor="middle">4 次 LLM 往返 · 重複上下文 Token</text>
  <text x="215" y="334" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="10" fill="#6A6963" text-anchor="middle">每步僅單詞召回，視野受限</text>
  <!-- Right Panel -->
  <rect x="438" y="82" width="374" height="278" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.2"/>
  <text x="458" y="103" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="11" font-weight="bold" fill="#1C1C1A" letter-spacing="0.6">B · 多關鍵詞批次檢索</text>
  <rect x="555" y="116" width="140" height="26" fill="#1C1C1A"/>
  <text x="625" y="133" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="11" font-weight="bold" fill="#F0EFEB" text-anchor="middle">LLM 代理</text>
  <line x1="625" y1="142" x2="625" y2="154" stroke="#1C1C1A" stroke-width="1.2"/>
  <polygon points="622,150 628,150 625,155" fill="#1C1C1A"/>
  <rect x="458" y="156" width="334" height="30" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1"/>
  <text x="625" y="175" font-family="DejaVu Sans Mono, Noto Sans CJK TC, monospace" font-size="10.5" font-weight="bold" fill="#1C1C1A" text-anchor="middle">1 次呼叫: grep(["oauth","jwt","session","cookie"])</text>
  <line x1="625" y1="186" x2="625" y2="198" stroke="#1C1C1A" stroke-width="1.2"/>
  <polygon points="622,194 628,194 625,199" fill="#1C1C1A"/>
  <rect x="458" y="200" width="334" height="36" fill="#F0EFEB" stroke="#C6C5BF" stroke-width="1"/>
  <text x="625" y="215" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="10.5" font-weight="bold" fill="#1C1C1A" text-anchor="middle">平行 rg -e / BM25 OR 檢索引擎</text>
  <text x="625" y="229" font-family="DejaVu Sans Mono, Noto Sans CJK TC, monospace" font-size="9.5" fill="#6A6963" text-anchor="middle">oauth  |  jwt  |  session  |  cookie</text>
  <line x1="625" y1="236" x2="625" y2="248" stroke="#1C1C1A" stroke-width="1.2"/>
  <polygon points="622,244 628,244 625,249" fill="#1C1C1A"/>
  <rect x="458" y="250" width="334" height="34" fill="#F0EFEB" stroke="#C6C5BF" stroke-width="1"/>
  <text x="625" y="265" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="10.5" font-weight="bold" fill="#1C1C1A" text-anchor="middle">去重合併 + 命中數加權排序結果</text>
  <text x="625" y="278" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="9.5" fill="#6A6963" text-anchor="middle">多詞共現檔案自動排在最前</text>
  <line x1="625" y1="284" x2="625" y2="298" stroke="#1C1C1A" stroke-width="1.2"/>
  <polygon points="622,294 628,294 625,299" fill="#1C1C1A"/>
  <rect x="458" y="300" width="334" height="44" fill="#1C1C1A"/>
  <text x="625" y="318" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="11" font-weight="bold" fill="#F0EFEB" text-anchor="middle">1 次 LLM 往返 · 更廣召回</text>
  <text x="625" y="334" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="10" fill="#C6C5BF" text-anchor="middle">零重複上下文 Token</text>
</svg>
<figcaption>單關鍵字循序試探與多關鍵字批次檢索的呼叫流程、Token 消耗及排序機制對比。</figcaption>
</figure>

## 互動模擬：單關鍵字迴圈 vs. 多關鍵字批次搜尋

在下方的互動模擬器中，可以切換不同的搜尋任務，比較傳統單一關鍵字循序呼叫與 `queries[]` 批次搜尋在往返次數、上下文 Token 消耗與去重排序結果上的差異：

<section class="mks-lab" data-mks-lab data-lang="zh-hant"><noscript>請啟用 JavaScript 以執行「單一關鍵字迴圈 vs. 多關鍵字批次搜尋」互動模擬器。</noscript></section>
<script src="/js/multi-keyword-search-demo.js" defer></script>

## 工具 Schema 設計：從 `query` 進化到 `queries[]`

在 MCP（Model Context Protocol）或 Function Calling 工具定義中，最關鍵的轉變是將原本的 `query: string` 換成 `queries: string[]`，並明確約束陣列長度與比對語意：

```json
{
  "name": "grep_search",
  "description": "使用多個關鍵字或正規表示式一次搜尋程式碼庫，自動去重行號並依命中關鍵字多樣性排序。",
  "inputSchema": {
    "type": "object",
    "properties": {
      "queries": {
        "type": "array",
        "description": "要同時搜尋的關鍵字、同義詞或命名變體清單（建議 2–6 個）。",
        "items": { "type": "string", "minLength": 1 },
        "minItems": 1,
        "maxItems": 10
      },
      "matchMode": {
        "type": "string",
        "enum": ["any", "all"],
        "default": "any",
        "description": "any：檔案命中任一關鍵字即回傳；all：檔案須同時包含全部關鍵字才回傳。"
      },
      "fixedStrings": {
        "type": "boolean",
        "default": true,
        "description": "true 時將查詢視為純字面字串（跳脫 regex 特殊字元）；false 時視為正規表示式。"
      }
    },
    "required": ["queries"]
  }
}
```

這裡有三個實務設計細節值得留意：

- **`minItems: 1` 與 `maxItems: 10`**：保留只傳一個詞的向下相容彈性，同時防止模型一次塞入數十個泛用詞（例如 `id`、`data`、`error`）把輸出塞爆。
- **`matchMode: "any" | "all"`**：多數探索情境適用 `"any"`（OR 聯集，擴大召回並靠排序收斂）；當 Agent 想精準鎖定「同時涉及 `webhook` 與 `hmac` 驗簽」的檔案時，切到 `"all"`（檔案層級交集）就能一次過濾掉無關雜訊。
- **`fixedStrings` 預設為 `true`**：Agent 經常直接貼上函式呼叫、錯誤訊息或含括號／點號的符號名稱（如 `req.headers["x-sig"]`）。預設當成字面字串比對，可以避免正規表示式語法錯誤或非預期的萬用字元匹配。

## 執行引擎：`ripgrep` 多模式、BM25 批次與去重排序

Schema 改好後，後端執行引擎不需要用 `for` 迴圈重複掃描磁碟。無論是純文字 `grep` 還是全文檢索，都有原生的單次批次寫法。

### 1. 程式碼搜尋：`ripgrep` 多 `-e` 模式與 `--json` 串流

使用 `ripgrep` 時，只要將 `queries[]` 映射為多個 `-e` 參數並開啟 `--json`（若 `fixedStrings` 為 `true` 則加上 `-F`），`rg` 會在單次檔案系統走訪中以多模式自動機（Aho-Corasick / RegexSet）同步比對所有關鍵字：

```bash
rg --json -F -n -C 2 \
  -e "oauth" \
  -e "jwt" \
  -e "session" \
  -e "cookie" \
  src/
```

透過 `--json` 輸出的結構化事件，工具層可以精準取得每一筆命中的 `path`、`line_number` 與 `submatches`（裡面直接帶有實際匹配到的片段與位置），完全不必自己用脆弱的正規表示式去解析文字輸出。

### 2. 文件／知識庫檢索：BM25 / SQLite FTS5 `OR` 批次查詢

若是搜尋 Markdown 文件或工單知識庫，則可在 SQLite FTS5 或 BM25 引擎中將各關鍵字跳脫後以 `OR` 組合：

```sql
SELECT doc_id, path, bm25(docs_fts) AS score
FROM docs_fts
WHERE docs_fts MATCH '"oauth" OR "jwt" OR "session" OR "cookie"'
ORDER BY score
LIMIT 30;
```

### 3. 行號去重與「命中關鍵字數」排序

拿到原始命中結果後，千萬不要原封不動丟回給模型，否則同一個檔案、同一行程式碼只要同時命中兩個詞，就會佔用兩份上下文。建議在工具層做兩步聚合：

1. **以 `(filePath, lineNumber)` 去重合併上下文**：同一行只保留一次文字內容與前後文（context lines），把命中的所有詞彙收進該筆結果的 `matchedKeywords` 陣列中。
2. **依「不重複命中關鍵字數」降冪排序**：計算每支檔案一共覆蓋了多少個不同的查詢詞（`distinctMatchedCount`），其次才看總命中次數或 BM25 分數。同時出現 `oauth`、`jwt`、`session`、`cookie` 四個詞的核心驗證中介層，自然會排在只出現一次 `cookie` 的設定檔前面。

## 實戰護欄：歸因、上限與安全保護

讓工具一次吃進多個關鍵字後，更需要明確的護欄來控制輸出品質與執行成本：

- **`matchedKeywords` 歸因標記**：在回傳給模型的每個檔案摘要或命中列上，明確標示 `matchedKeywords: ["oauth", "jwt"]`。模型看一眼就知道「為何這支檔案排在第一名」，也能立刻判斷哪幾個關鍵字完全沒有命中，避免下一輪重複試探。
- **雙層輸出上限（`maxMatchesPerFile` 與 `maxTotalMatches`）**：單一巨大檔案（例如產生的鎖定檔或測試 fixture）很容易吸光整個輸出預算。設定每檔最多回傳例如 `5` 處片段、總數最多 `30` 處，並在超額時附上截斷提示，能確保單一雜訊檔不會擠掉其他關鍵檔案。
- **字面跳脫與空白清理**：在把 `queries[]` 交給 `rg` 或 FTS5 之前，先濾除空字串、重複詞與過短的無意義字元；在 FTS5 中務必將每個詞以雙引號包覆並跳脫內部引號，防止 `-`、`*` 或 `NEAR` 等查詢運算子引發語法例外。
- **超時與目錄忽略保護**：維持 `ripgrep` 預設的 `.gitignore` 忽略行為，並替子行程加上明確的超時限制（例如 5 秒）與執行緒數上限；即使模型傳入十個寬鬆詞彙，也不會拖垮整個 Agent Server。

將 `grep` 與 `search` 從單一 `query` 升級為 `queries[]`，表面上只是多了一個陣列參數，實質上是把「多輪猜測」收斂成「單次宣告式檢索」。模型能更從容地把同義詞、縮寫與各種命名風格一次攤開，工具層則在本地端用極低成本完成平行掃描、去重與共現排序，把最乾淨的上下文留給推理本身。

<p class="mfig-source-note">原文與規範連結：<a href="https://github.com/BurntSushi/ripgrep" target="_blank" rel="noopener noreferrer">ripgrep (BurntSushi/ripgrep)</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/server/tools" target="_blank" rel="noopener noreferrer">MCP Tools 規範</a> · <a href="https://json-schema.org/understanding-json-schema/reference/array" target="_blank" rel="noopener noreferrer">JSON Schema Array 參考文件</a></p>
