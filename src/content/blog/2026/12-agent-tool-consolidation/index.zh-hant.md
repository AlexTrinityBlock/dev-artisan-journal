---
title: "工具省 Token 的關鍵設計：為什麼合併單一 Tool 加 action 參數，能大幅減少 Agent 注意力渙散？"
description: "拆解過多 CRUD 工具如何白白消耗 Token 並稀釋 LLM 注意力（結合三篇 arXiv 研究實證），以及如何透過「單一資源 Tool + action enum」將 JSON Schema 體積直接縮減 71.4%，兼顧選擇準確率與架構擴展性。"
pubDate: 2026-12-07T18:28:57+01:00
category: "AI"
tags: ["AI Agents", "Tool Use", "MCP", "Prompt Engineering", "Token Optimization", "Architecture"]
keywords: ["工具合併設計", "Action 多工工具", "JSON Schema 最佳化", "Token 節省", "注意力稀釋", "Model Context Protocol (MCP)", "Context Engineering", "Agent 系統架構", "AI 工程師", "系統設計"]
featured: false
author: "Alex.Hsiao"
readTime: "8 min read"
cardImage: "./cover.webp"
cardImageAlt: "AI Agent 工具設計對比封面：左側為 5 個分散的 CRUD 工具導致高 Token 消耗與注意力分散，右側為單一 schedule 工具搭配 action 參數，JSON Schema 體積縮減 71.4%"
---

# 工具省 Token 的關鍵設計：為什麼合併單一 Tool 加 action 參數，能大幅減少 Agent 注意力渙散？

當我們開始為 AI Agent 串接資料庫、行事曆、工單系統或透過 MCP（Model Context Protocol）掛載多個外部服務時，最直覺的 API 映射方式，往往是把後端每一條端點都拆成一個獨立工具：`create_schedule`、`read_schedule`、`search_schedule`、`update_schedule`、`delete_schedule`……表面上看來每個工具職責單一、語意清楚，但只要資源類型一多，模型端就會立刻面對幾十甚至上百個高度相似的工具定義。

這不只是「多花一點輸入費用」的問題。近年多篇針對 Tool Use 與 MCP 架構的研究已經證實：**工具定義過多會同時引發「Prompt 膨脹（MCP Tax / Tools Tax）」與「模型注意力渙散」**——大量重複的 JSON Schema 佔滿 Context Window 與 KV Cache，進而讓模型在挑選工具與填寫參數時頻繁失誤。與其等到系統爆滿才靠複雜的檢索器補救，更根本的第一道防線，是在 **Schema 設計層** 將同一資源的 CRUD 操作合併為單一工具，再搭配嚴格的 `action` 列舉（enum）參數。以行事曆資源為例，光是這項調整就能讓壓縮後的 JSON Schema 體積直接減少 **71.4%**。

<p class="mfig-source-note"><span class="mfig-source-label">參考論文與原文連結</span> <a href="https://arxiv.org/abs/2505.03275" target="_blank" rel="noopener noreferrer">RAG-MCP: Mitigating Prompt Bloat in LLM Tool Selection via Retrieval-Augmented Generation</a> · <a href="https://arxiv.org/abs/2604.21816" target="_blank" rel="noopener noreferrer">Tool Attention Is All You Need: Dynamic Tool Gating and Lazy Schema Loading for Eliminating the MCP/Tools Tax in Scalable Agentic Workflows</a> · <a href="https://arxiv.org/abs/2605.24660" target="_blank" rel="noopener noreferrer">How Many Tools Should an LLM Agent See? A Chance-Corrected Answer</a></p>

---

## 1. 工具太多的副作用：花 Token 又讓 Agent 注意力渙散

過去工程團隊常有一種誤解：「只要 Context Window 夠大（例如 128K 或 1M tokens），把所有工具定義全部塞進 System Prompt 也無所謂。」但 Transformer 的 Self-Attention 機制並不會因為窗格變大就免費獲得無限專注力。最近三篇發表於 arXiv 的實證研究，從不同角度量化了工具數量失控的代價：

- **Prompt 膨脹與準確率雪崩（*RAG-MCP*, `arXiv:2505.03275`, Tiantian Gan & Qiyao Sun）：** 研究指出，當工具清單隨著外部整合不斷膨脹，直接將所有工具描述放進 Prompt 會造成嚴重的選用混亂。透過檢索增強篩選出相關工具後，不僅 **Prompt Token 減少超過 50%**，工具選擇準確率更比全量塞入的基準線（baseline）**提升逾 3 倍（43.13% vs 13.62%）**。換言之，把大量無關的工具放進視野，本身就會主動干擾模型判斷。
- **「MCP Tax / Tools Tax」與 Context 退化（*Tool Attention Is All You Need*, `arXiv:2604.21816`, Anuj Sadani & Deepak Kumar）：** 在多伺服器 MCP 部署場景下，光是在每一輪對話載入所有工具 Schema，就會白白燒掉約 **10k–60k tokens**。作者將此現象稱為「MCP Tax / Tools Tax」——這些靜態定義會持續膨脹 KV Cache，並在 Context 使用率逼近 **~70%** 時引發明顯的推理退化。在該論文的 **120 工具、6 伺服器**模擬基準測試中，改用動態工具閘控與延遲載入（Lazy Schema Loading）後，每輪工具 Token 消耗從 **47.3k 大幅降至 2.4k（減少 95.0%）**，有效 Context 利用率也從 **24% 躍升至 91%**。
- **LLM 真正能駕馭的工具甜蜜點（*How Many Tools Should an LLM Agent See?*, `arXiv:2605.24660`, Vyzantinos Repantis 等人）：** 為了避免模型靠猜測拉高表面分數，這篇研究提出了校正隨機機率的指標 **Bits-over-Random (BoR)**。在涵蓋 **370 個工具**的 BFCL 基準測試中，平均每次**只呈現 7 個工具**就能達到接近呈現 50 個工具的覆蓋率（**90.3% vs 90.8%**）。而在 **Claude Sonnet 4.6** 的下游驗證中，將候選清單自適應精簡後，整體準確率從固定給 5 個工具的 **87.1% 提升至 93.1%**；在更容易混淆的**中等難度查詢**上，準確率更從 **60.9% 拉開到 76.8%**。

<figure class="fig">
  <img src="/images/agent-tool-consolidation/svg02-research-evidence-chart.svg" alt="三篇 arXiv 研究數據對比圖：RAG-MCP 減少逾 50% Token 並將準確率提升至 43.13% vs 13.62%；Tool Attention 在 120 工具場景將每輪工具 Token 從 47.3k 降至 2.4k 並將有效 Context 利用率從 24% 升至 91%；BoR 研究顯示 7 個工具即可逼近 50 個工具覆蓋率且在 Claude Sonnet 4.6 中等查詢從 60.9% 升至 76.8%" width="960" height="420" loading="lazy" />
  <figcaption>圖 1：三篇 arXiv 研究的關鍵實證數據——精簡每輪呈現的工具數量與 Schema 體積，能同時大幅降低 Token 消耗並顯著提升模型選擇與呼叫準確率。</figcaption>
</figure>

把這三篇論文放在一起看，結論非常一致：**模型在單一回合內能穩定聚焦的工具數量非常有限（約在個位數到十幾個之間）**。一旦工具總數膨脹，無論是 Token 成本、KV Cache 壓力，還是注意力分散導致的誤選率，都會同步惡化。

---

## 2. 反模式：CRUD 工具拆太細的代價

回到日常開發最常見的反模式：直接把單一資源的五個操作拆成五個獨立的 Function / MCP Tool。以「行事曆排程（Schedule）」為例，如果採取傳統 CRUD 拆法，你送給 LLM 的工具清單會長這樣：

1. `create_schedule`（需要 `start`、`end`、`title`、`content`）
2. `read_schedule`（需要 `id`）
3. `search_schedule`（需要 `start`、`end`、`title` 等查詢條件）
4. `update_schedule`（需要 `id`、`start`、`end`、`title`、`content`）
5. `delete_schedule`（需要 `id`）

這種寫法在工程直覺上很像 RESTful API，但丟進 LLM 的 `tools` 陣列時會產生兩個致命問題：

- **JSON Schema 大量重複，白白燒掉 Token：** `start`、`end`、`title`、`content` 這些一模一樣的欄位名稱、型別定義（`type: "string"`）與欄位說明（`description`），在 `create_schedule`、`search_schedule`、`update_schedule` 裡面被重複宣告了好幾遍。實際計算這 5 個工具壓縮後（minified）的完整 JSON Schema，總長度高達 **2,262 字元（約 566 tokens）**。
- **語意高度重疊，誘發注意力分散：** 對人類來說，`read_schedule`（依 ID 精確讀取）與 `search_schedule`（依區間或關鍵字搜尋）或許有別；但在 LLM 的 Embedding 與 Attention 空間裡，兩者都圍繞著「查詢排程」打轉。當工具清單裡同時出現多個長相相似的前綴或後綴（`read_*`、`search_*`、`list_*`、`get_*`），模型必須耗費額外注意力去區分細微動詞差異，不僅容易選錯工具，還可能把原本該給 `search_schedule` 的日期參數硬塞進 `read_schedule`。

---

## 3. 高效做法：單一資源 Tool + `action` 參數多工

要根治上述問題，解法其實相當俐落：**以「資源名詞」為單位合併成單一 Tool，並透過一個必填的 `action` 參數來多工分派操作。**

以同一個行事曆排程為例，我們只需要註冊一個名為 `schedule` 的工具，將共用欄位 `id`、`start`、`end`、`title`、`content` 集中定義一次，並讓 `action` 使用嚴格的列舉值 `create | read | search | update | delete`：

```json
{
  "name": "schedule",
  "description": "Manage calendar schedules. Choose action: create, read, search, update, or delete.",
  "parameters": {
    "type": "object",
    "properties": {
      "action": {
        "type": "string",
        "enum": ["create", "read", "search", "update", "delete"],
        "description": "Operation to perform on the schedule resource."
      },
      "id": { "type": "string", "description": "Schedule ID (required for read, update, delete)." },
      "start": { "type": "string", "description": "ISO 8601 start timestamp." },
      "end": { "type": "string", "description": "ISO 8601 end timestamp." },
      "title": { "type": "string", "description": "Event title or search keyword." },
      "content": { "type": "string", "description": "Detailed event description." }
    },
    "required": ["action"]
  }
}
```

這個做法帶來的效益是立竿見影的：

1. **Schema 體積直接縮減 71.4%：** 原本 5 個工具合計 **2,262 字元（約 566 tokens）**，合併為單一 `schedule` 工具後，壓縮 JSON Schema 只剩下 **646 字元（約 162 tokens）**，單一資源就省下超過七成的工具定義空間。
2. **將決策拆成「先選名詞、再選動詞」的兩階段聚焦：** 在舊設計中，模型要在一個扁平且充滿重複詞彙的長清單裡同時猜對「資源＋動作」；合併後，模型在 Tool Selection 階段只需要看懂「這件事跟 `schedule` 有關」，把整個資源領域的注意力收斂到唯一入口，進入參數生成階段後，再從僅有 5 個選項的 `action` enum 中挑選動作。這種結構化收斂大幅降低了語意重疊帶來的誤判。

<figure class="fig">
  <img src="/images/agent-tool-consolidation/svg01-crud-sprawl-vs-consolidated.svg" alt="CRUD 工具拆散與合併架構對比圖：左側顯示 5 個獨立工具因重複定義 start、end、title、content 佔用 2,262 字元（約 566 tokens）；右側顯示單一 schedule 工具搭配 action enum 僅需 646 字元（約 162 tokens），節省 71.4% 並收斂模型注意力" width="960" height="460" loading="lazy" />
  <figcaption>圖 2：反模式（左側 5 個獨立 CRUD 工具）與合併模式（右側單一 <code>schedule</code> 工具＋<code>action</code> enum）的對比——重複欄位消失後，JSON Schema 體積直接減少 71.4%。</figcaption>
</figure>

---

## 4. 與 Tool RAG / Lazy Schema Loading 協同

你可能會想：「如果我的系統已經導入了 *RAG-MCP* 或 *Tool Attention* 這類動態檢索與延遲載入架構，還需要做工具合併嗎？」答案是**非常需要，而且兩者具有相乘效果**。

試想一個中型企業級 Agent 平台，內部串接了 **10 種核心資源**（例如排程、任務、客戶、發票、合約、通知、檔案、權限、報表、稽核日誌）：

- **若採 CRUD 拆散寫法：** 10 種資源 × 5 個動作 = **50 個工具**，光是靜態 Schema 就要吃掉 **5,660+ tokens**。即使導入 Tool RAG，檢索器也很容易因為 `read_*` 與 `search_*` 的向量相似度過高，被迫把同一資源的好幾個變體一起撈進 Top-K，佔掉寶貴的候選名額。
- **若採單一資源 + `action` 合併：** 10 種資源就只剩 **10 個工具**，總計約 **1,620 tokens**。這個數量本身就已經非常接近 *How Many Tools Should an LLM Agent See?*（`arXiv:2605.24660`）所指出的 **~7 個工具甜蜜點**——在中小型系統中，你甚至不需要額外維護複雜的 Tool RAG 管線就能維持高準確率。而當資源擴展到數十或上百種時，再疊加 RAG-MCP 或 Lazy Schema Loading，每個檢索到的資源名額都能代表一個完整的領域能力，讓有效 Context 利用率進一步最大化。

---

## 5. 設計邊界：別寫成什麼都塞的「上帝工具（God Tool）」

雖然合併能大幅省 Token，但這並不代表「把所有東西通通塞進一個工具就是最好」。如果為了減少工具數量，把毫無關聯的排程管理、寄送 Email、與 SQL 查詢全部硬塞進一個名叫 `workspace_manager` 的**上帝工具（God Tool）**，只會把原本在工具層的混亂，轉移到參數層——你會得到一個擁有數十個互斥欄位、讓模型無所適從的巨型 Schema。

<figure class="fig">
  <img src="/images/agent-tool-consolidation/svg03-consolidation-spectrum.svg" alt="工具合併光譜圖：左端為過度拆散的 CRUD Sprawl（約 566 tokens / 資源），中間為甜蜜點 Resource + action（約 162 tokens / 資源），右端為過度合併的 God Tool 造成參數爆炸與互斥欄位混亂" width="960" height="360" loading="lazy" />
  <figcaption>圖 3：工具設計的合併光譜——從左端的「CRUD 過度拆散」走向中間的「單一資源＋action 甜蜜點」，但必須避免滑向右端參數爆炸的「上帝工具（God Tool）」。</figcaption>
</figure>

在實務上，守住以下三個設計邊界就能安全避開 God Tool 陷阱：

1. **何時該合併、何時不該合併：** 只有當多個操作**共享同一核心資源模型與高度重疊的欄位**（例如 `schedule` 的 `start`、`end`、`title`、`content`）時，才適合合併成單一工具。如果兩個動作操作的是完全不同的資料結構、擁有截然不同的權限邊界（例如「讀取公開文件」vs「執行系統 Shell 指令」），就應該保持為獨立工具，避免參數彼此污染。
2. **`action` 必須使用嚴格 `enum`：** 絕對不要把 `action` 宣告成開放式字串（`"type": "string"`），否則模型很容易自行發明 Schema 裡不存在的動詞（例如 `find`、`list`、`modify`）。務必加上 `"enum": ["create", "read", "search", "update", "delete"]` 並設為 `required`，從編碼／結構化輸出層就把合法動詞鎖死。
3. **缺少特定 `action` 欄位時，回傳明確的結構化驗證錯誤：** 因為不同 `action` 所需的參數不同（例如 `read` 只需要 `id`，`create` 需要 `start`、`end`、`title`），在頂層 JSON Schema 中除了 `action` 以外的欄位通常會設為可選。此時，後端執行器在收到呼叫後，應針對該 `action` 做二次參數驗證；若模型漏填了必要欄位，不要靜默失敗或丟出模糊的 500 錯誤，而是回傳明確的結構化錯誤訊息（例如 `{"error": "missing_required_field", "action": "update", "missing": ["id"], "hint": "Provide schedule id to update."}`），讓 Agent 在下一輪自我修正即可一次補齊。

---

## 結語

減少 Agent 的 Token 浪費與注意力渙散，不一定非得從複雜的檢索架構或模型微調開始。**把重複出現的 CRUD 工具收斂為「單一資源 Tool + 嚴格 `action` enum」**，往往是最容易落地、回報率最高的第一步——不僅能立刻砍掉七成以上的冗餘 Schema，還能讓模型在「先選名詞、再選動詞」的清晰結構下穩定發揮，並為日後擴充 Tool RAG 或 Lazy Schema Loading 打下乾淨的基礎。

<p class="mfig-source-note"><span class="mfig-source-label">本文引用研究</span> <a href="https://arxiv.org/abs/2505.03275" target="_blank" rel="noopener noreferrer">RAG-MCP: Mitigating Prompt Bloat in LLM Tool Selection via Retrieval-Augmented Generation</a> · <a href="https://arxiv.org/abs/2604.21816" target="_blank" rel="noopener noreferrer">Tool Attention Is All You Need: Dynamic Tool Gating and Lazy Schema Loading for Eliminating the MCP/Tools Tax in Scalable Agentic Workflows</a> · <a href="https://arxiv.org/abs/2605.24660" target="_blank" rel="noopener noreferrer">How Many Tools Should an LLM Agent See? A Chance-Corrected Answer</a></p>
