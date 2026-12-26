---
title: "OpenUI（Thesys）深度解析：專為生成式 UI 打造的輕量串流 DSL、雙階段架構與官方基準審計"
description: "深入剖析 thesysdev/openui（MIT）：OpenUI Lang 如何以行導向串流 DSL 取代冗長的 JSON Patch 樹狀結構、實現前端免 LLM 的響應式執行、跨平台渲染器與廠商公布的 Token 及穩定性基準數據。"
pubDate: 2026-12-26T14:10:00+01:00
category: "Frontend"
cardImage: "./cover.webp"
cardImageAlt: "OpenUI（Thesys）文章封面圖：展示純文字 LLM 輸出轉換為結構化互動式生成式 UI 元件的對比"
tags: ["Generative UI", "OpenUI", "LLM", "DSL", "Streaming", "React", "Benchmarks"]
author: "Alex.Hsiao"
featured: false
readTime: "10 分鐘閱讀"
---

# OpenUI（Thesys）深度解析：專為生成式 UI 打造的輕量串流 DSL、雙階段架構與官方基準審計

當**大型語言模型（`LLM`，Large Language Model）**以一整段純文字 Markdown 回覆使用者查詢時，使用者仍需自行閱讀、解析並腦補比較表、圖表或表單。**生成式使用者介面（`GenUI`，Generative UI）**改變了這個邊界，讓模型能直接輸出表格、圖表、表單與互動卡片至宿主應用的設計系統中。由 Thesys 推出的 **OpenUI**（`thesysdev/openui`，**MIT** 授權，約 26.4K GitHub Stars）並沒有再發明一套冗長的 **JSON**（JavaScript Object Notation）Schema，而是定義了 **OpenUI Lang**——一種專為串流 **LLM** 輸出、漸進式解析與免往返本地互動所設計的輕量行導向**領域特定語言（`DSL`，Domain-Specific Language）**。

<p class="mfig-source-note"><strong>原文與一手來源：</strong> <a href="https://github.com/thesysdev/openui" target="_blank" rel="noopener noreferrer">thesysdev/openui (GitHub Repository)</a> · <a href="https://www.openui.com" target="_blank" rel="noopener noreferrer">OpenUI 官方網站與文件</a> · <a href="https://www.openui.com/blog/generative-ui-benchmark" target="_blank" rel="noopener noreferrer">Generative UI Reliability benchmark</a>（Thesys 官方廠商基準） · 官方 Agent Skill：<a href="https://github.com/thesysdev/skills/tree/main/skills/openui" target="_blank" rel="noopener noreferrer">thesysdev/skills/skills/openui</a>（<a href="https://github.com/thesysdev/skills/blob/main/skills/openui/SKILL.md" target="_blank" rel="noopener noreferrer">SKILL.md</a>）</p>

<figure class="mfig-figure"><img src="/images/openui/official-openui-banner.avif" alt="OpenUI 官方品牌橫幅，展示吉祥物標誌與 The Open Standard for Generative UI 標語" width="1200" height="571" loading="lazy" /><figcaption class="mfig-caption">圖 01 // 取自 <code>thesysdev/openui</code> 儲存庫的 OpenUI 官方橫幅。來源：<a href="https://github.com/thesysdev/openui" target="_blank" rel="noopener noreferrer">github.com/thesysdev/openui</a>。</figcaption></figure>

> **同名專案辨析 — `thesysdev/openui` 與 `wandb/openui`：** 請勿將 **Thesys 的 OpenUI** 與較早期由 Weights &amp; Biases 開源的 **OpenUI**（[`wandb/openui`](https://github.com/wandb/openui)）混淆，兩者是完全不同的專案：
> - **`thesysdev/openui`**（**MIT**，TypeScript／Kotlin／Swift／Python，最後推送 `2026-12-25`）是一套**生成式 UI 執行時期與串流 DSL（OpenUI Lang）**，可在 Web、iOS、Android、Email 與即時通訊機器人上渲染具型別的元件庫。
> - **`wandb/openui`**（**Apache-2.0**，約 23.1K Stars）則是一款**文字轉 HTML／Tailwind／React 原型工具**（*「describe UI using your imagination, then see it rendered live」*）。
> - 官方 README 亦明確聲明：OpenUI 並**沒有任何官方加密貨幣、代幣（token）或幣種**。

---

## 1. 為什麼純文字與冗長 JSON 難以勝任串流 UI

在建置 AI 助理的實務團隊中，將模型輸出轉為介面時常見兩種瓶頸：

1. **純 Markdown 回覆**會讓使用者盯著密密麻麻的條列與文字表格，缺乏可直接篩選或操作的控制項與**關鍵績效指標（`KPI`，Key Performance Indicator）**圖表。
2. **深層巢狀 JSON 或 RFC 6902 JSON Patch 串流**雖然解決了結構化問題，卻帶來高昂的 Token 稅。**RFC 6902（JSON Patch）**以冗長的操作物件描述增改（例如 `{"op":"add","path":"/elements/...","value":{...}}`），通常搭配每行一個完整 JSON 物件的 **JSON Lines（`JSONL`）**串流。每個重複出現的屬性名稱、括號與跳脫字元都在消耗輸出 Token、拖慢**首字延遲（`TTFT`，Time To First Token）**與整體解碼時間，只要出現一個懸空 ID（dangling ID）就可能導致整頁空白。

<figure class="mfig-figure"><img src="/images/openui/official-openui-compare.avif" alt="純 Markdown 廣告支出分析與具備 KPI 卡片及群組長條圖的 OpenUI 互動儀表板左右對比" width="1280" height="689" loading="lazy" /><figcaption class="mfig-caption">圖 02 // 純 Markdown 文字（「Ad Spend vs Sales」）與等價的 OpenUI 結構化儀表板（含 KPI 卡片與群組長條圖）對比。來源：<a href="https://www.openui.com" target="_blank" rel="noopener noreferrer">openui.com</a>。</figcaption></figure>

OpenUI Lang 透過**位置參數（positional arguments）**與**具名提升參照（hoisted references）**省去傳輸線路上的重複鍵名，讓 UI 生成更接近一段簡潔且具容錯能力的宣告式腳本：

```openui-lang
root = Card([header, chart])
header = Header("Monthly Revenue", "Last 6 months")
chart = BarChart(labels, [series])
labels = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"]
series = Series("Revenue", [12000, 15000, 14000, 18000, 21000, 25000])
```

每一行綁定一個識別碼。由於元件庫已經在 TypeScript 中透過 **Zod**（型別綱要驗證函式庫）定義了參數順序，模型完全不需要在每次回覆中重複寫出 `"title":`、`"subtitle":`、`"xAxis":` 或 `"data":`。

---

## 2. 雙階段架構：生成一次，本地持續執行

不同於每次拖拉滑桿、切換分頁或調整篩選條件都得再次呼叫 **LLM**，OpenUI 將生命週期拆分為兩個明確階段：

1. **GENERATE（一次性生成）：** 應用程式將由元件庫產生的系統提示詞與工具規格送給任意 **LLM**，模型串流回傳 `openui-lang` 程式，描述版面配置、資料綁定與互動動作。
2. **EXECUTE（持續執行，無需 LLM）：** 前端**串流解析器（Streaming Parser）**會在每個 chunk 到達時自動補齊未閉合的括號與字串、編譯成**抽象語法樹（`AST`，Abstract Syntax Tree）**，並在本地端即時計算表達式與響應式狀態，在使用者互動時直接呼叫宿主工具。

<figure class="mfig-figure"><img src="/images/openui/official-openui-architecture.avif" alt="OpenUI 官方雙階段架構圖，區隔一次性 Generate 階段與免 LLM 往返的本地 Execute 階段" width="1280" height="527" loading="lazy" /><figcaption class="mfig-caption">圖 03 // OpenUI 雙階段架構：LLM 僅在生成 OpenUI Lang 時執行一次，後續篩選、狀態更新與查詢皆在客戶端本地完成。來源：<a href="https://github.com/thesysdev/openui/blob/main/spec/overview.md" target="_blank" rel="noopener noreferrer">spec/overview.md</a>。</figcaption></figure>

### 規格核心機制（`v1.0` 總覽／`v1.1` 語法）

[`spec/overview.md`](https://github.com/thesysdev/openui/blob/main/spec/overview.md) 與 [`spec/language.md`](https://github.com/thesysdev/openui/blob/main/spec/language.md) 定義了多項務實的工程設計：

| 機制 | 運作方式 | 生產環境價值 |
| :--- | :--- | :--- |
| **提升參照（Hoisted Reference）** | `root = Card([header, chart])` 可在 `header` 與 `chart` 實際定義前先引用其名稱。 | 模型可先輸出整體版面，再慢慢吐出資料陣列；串流期間尚未定義的名稱代表「尚未到達」，而非錯誤。 |
| **漸進式串流解析器** | 每個 chunk 進來時會隱式補齊未閉合的括號、圓括號與字串。 | 任何不完整的片段都能即時渲染，且最終串流結果與批次解析逐位元組（byte-for-byte）一致。 |
| **增量陳述修補（Patch）** | 更新既有畫布時，模型只需輸出有變更的陳述，由 `mergeStatements` 依名稱合併；指派 `chart = null` 即可刪除節點。 | 修改單一圖表或副標題時，無須整頁重新生成。 |
| **表達式與 `@` 內建函式** | 支援四則運算、比較、三元運算子、陣列欄位擷取（`sales.rows.amount`），以及純函式 `@Count`、`@Sum`、`@Avg`、`@Min`、`@Max`、`@First`、`@Last`、`@Filter`、`@Sort`、`@Round`、`@Abs`、`@Floor`、`@Ceil` 與 `@Each(list, name, template)`。 | 將輕量聚合與列表渲染留在客戶端，免去要求 **LLM** 預先心算所有加總；並可用 `defineFunction(...)` 註冊同步自訂函式。 |
| **響應式狀態（`$` 前綴）** | 以 `$` 開頭的變數（例如 `$query`、`$tab`、`$days`、`$title`）與輸入元件雙向綁定，並透過 `@Set`／`@Reset` 更新。 | 相依陳述會直接在瀏覽器端重新求值，達成零 **LLM** 延遲。 |
| **查詢與異動（Query / Mutation）** | `Query("analytics", { days: $days }, { rows: [] })` 會在 `$days` 改變時自動向宿主工具重取資料（可選第 4 參數為自動更新秒數）；`Mutation("create_ticket", { title: $title })` 僅在觸發 `@Run` 時執行。 | 清楚區分安全的宣告式讀取與需要使用者明確觸發的寫入操作。 |
| **內建動作（Actions）** | 支援 `@ToAssistant(msg, context?)`、`@OpenUrl(url)`、`@Set`、`@Reset`、`@Run`，並可用 `Action([...])` 串接多個動作。 | 只有在真正需要自然語言推理時，才將控制權交回助理。 |
| **容錯錯誤恢復** | 由於每條陳述獨立一行，語法或未知元件錯誤只會移除最小出錯片段，並輸出結構化診斷（`source`、`code`、`statementId`、`message`、`hint`）。 | 以局部降級渲染取代整頁白畫面崩潰，保留可用區塊。 |
| **位置參數向後相容規則** | 因為傳輸上省略屬性名稱，元件庫作者必須：（1）只在尾端新增屬性；（2）不可重排或刪除舊屬性；（3）為新的必填屬性提供預設值。 | 避免元件庫升級後，聊天紀錄中儲存的歷史 OpenUI 訊息靜默損毀。 |
| **訊息封裝標記（`]]>openui:`）** | 以純文字標記區隔 `]]>openui:content?library=support%401.2.0`、`]]>openui:context`（表單與點擊狀態 JSON）及 `]]>openui:end`；回傳對話歷史給 **LLM** 前會剝除這些標記。 | 讓儲存內容維持人類可讀，同時將 UI 執行時期資料隔離於模型上下文之外。 |

---

## 3. Monorepo 生態、跨平台渲染器與官方 Agent Skill

`thesysdev/openui` 採用多語言 Monorepo 結構，涵蓋 **TypeScript**（8.41 MB）、**Kotlin**（2.10 MB）、**Swift**（2.09 MB）、**SCSS**（398 KB）、**Python**（311 KB）以及 **Svelte**、**Vue** 與 **Java** 綁定。2026 年 12 月的主要發行版本包括 `@openuidev/lang-core@1.4.2`、`@openuidev/react-lang@1.4.2`、`@openuidev/vue-lang@1.3.2`、`@openuidev/svelte-lang@1.3.2`、`@openuidev/angular-lang@1.3.2` 與 `@openuidev/react-ui@0.20.8`。

| 層級 | 套件 | 用途 |
| :--- | :--- | :--- |
| **核心與 Web 執行時期** | `@openuidev/lang-core`、`@openuidev/react-lang`、`@openuidev/vue-lang`、`@openuidev/svelte-lang`、`@openuidev/angular-lang`、`@openuidev/browser-bundle` | 與框架無關的解析器／求值器，以及 React、Vue 3、Svelte 5、Angular 與免建置 **CDN**（內容傳遞網路）／iframe 嵌入套件。 |
| **現成 UI 與無頭聊天** | `@openuidev/react-ui`、`@openuidev/react-headless`、`@openuidev/react-email` | 內建聊天版面、預設元件庫、串流轉接器，以及模型生成的 HTML Email 元件。 |
| **原生行動端與通訊通路** | `OpenUI`（iOS／macOS SwiftUI 巨集）、`com.openui:openui-compose`（Android Jetpack Compose + **KSP**，Kotlin Symbol Processing）、`@openuidev/channels` | 將 OpenUI Lang 編譯為原生行動介面，或 Slack Block Kit、Microsoft Teams Adaptive Cards、Discord Components V2、Telegram 與 WhatsApp 互動卡片。 |
| **Agent 協定與工具鏈** | `@openuidev/langchain`、`@openuidev/assistant-ui`、`@openuidev/a2ui`、`@openuidev/server`、`openui-server`（**PyPI**，Python 套件索引）、`@openuidev/devtools`、`@openuidev/cli` | 整合 **AG-UI**（Agent-User Interaction 協定）後端（如 LangGraph）、**A2UI**（Agent-to-UI 宣告式協定，`v1.0`）客戶端、Python／TypeScript 伺服器、開發檢查工具與腳手架 **CLI**（命令列介面）。 |

### 快速安裝與官方 Agent Skill

開發者可透過 `npm` 或 `pip`（或等價的 Bun／pnpm 指令）快速建立或接入專案：

```bash
# 建立全端生成式 UI 聊天應用
npx @openuidev/cli@latest create --name genui-chat-app

# React 執行時期與預設元件庫
npm install @openuidev/react-lang @openuidev/react-ui

# 框架無關核心解析器與提示詞產生器
npm install @openuidev/lang-core

# 通訊軟體互動卡片與 Python 伺服器工具
npm install @openuidev/channels
pip install openui-server

# 官方 OpenUI Agent Skill（適用於 Claude Code、Codex、Cursor 等）
npx skills add thesysdev/skills --skill openui
```

Thesys 亦官方維護了一套 **Agent Skill**，讓程式代理能正確整合 OpenUI 元件庫、提示詞與渲染器：

- **Skill 儲存庫：** [github.com/thesysdev/skills/tree/main/skills/openui](https://github.com/thesysdev/skills/tree/main/skills/openui)
- **原始 `SKILL.md`：** [github.com/thesysdev/skills/blob/main/skills/openui/SKILL.md](https://github.com/thesysdev/skills/blob/main/skills/openui/SKILL.md)

根據 [`ADOPTERS.md`](https://github.com/thesysdev/openui/blob/main/ADOPTERS.md)，目前有 13 家組織與專案列出採用紀錄，包含 **Standard Metrics**、**Entelligence.AI**、**GAIA**、**&facts**、**Oodle**、**prox**、**Productboard**、**Automatio AI**、**Learnify**、**Bub**、**Qredence**、**Commonly** 與 **Nuxt UI GenUI**。

---

## 4. 廠商公布基準測試：Token 效率與穩定性

> **來源標註與限制：** 以下所有基準數據皆為 **Thesys（OpenUI 開發商）自行公布**，出自 [`benchmarks/README.md`](https://github.com/thesysdev/openui/blob/main/benchmarks/README.md) 與官方部落格文章 [*Generative UI Reliability benchmark*](https://www.openui.com/blog/generative-ui-benchmark)（`2026-08-17`）。本次調研未發現獨立第三方團隊的完整重現結果。

### A. 七大情境 Token 效率基準（`benchmarks/README.md`）

該測試以 `gpt-5.2`（`temperature: 0`）針對 7 個真實 UI 情境各生成一次 OpenUI Lang，經 `createParser(schema)` 解析後，再從**同一棵 AST 機械轉換**為 **YAML**（人類可讀的資料序列化格式）、**Vercel JSON-Render**（**RFC 6902** **JSONL** patch）與 **Thesys C1 JSON**，並以 **`tiktoken`**（OpenAI 分詞函式庫，`gpt-5` 編碼器）計算 Token 數。

*方法論提醒：* 由於只有 OpenUI Lang 是由 **LLM** 直接生成、其餘三種格式由同一份 **AST** 轉換而來，本基準測得的是**等價 UI 語意下的傳輸格式密度**，而非各格式的獨立生成穩定性（獨立生成表現見下方基準 B）。

| 情境 | YAML | Vercel JSON-Render | Thesys C1 JSON | OpenUI Lang | 對比 YAML | 對比 Vercel | 對比 C1 |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `simple-table` | 316 | 340 | 357 | **148** | -53.2% | -56.5% | -58.5% |
| `chart-with-data` | 464 | 520 | 516 | **231** | -50.2% | -55.6% | -55.2% |
| `contact-form` | 762 | 893 | 849 | **294** | -61.4% | **-67.1%** | -65.4% |
| `dashboard` | 2,128 | 2,247 | 2,261 | **1,226** | -42.4% | -45.4% | -45.8% |
| `pricing-page` | 2,230 | 2,487 | 2,379 | **1,195** | -46.4% | -52.0% | -49.8% |
| `settings-panel` | 1,077 | 1,244 | 1,205 | **540** | -49.9% | -56.6% | -55.2% |
| `e-commerce-product` | 2,145 | 2,449 | 2,381 | **1,166** | -45.6% | -52.4% | -51.0% |
| **總計** | **9,122** | **10,180** | **9,948** | **4,800** | **-47.4%** | **-52.8%** | **-51.7%** |

宣傳標題中「**最高減少 67% Token**」即來自 `contact-form` 情境對比 **Vercel JSON-Render**（`-67.1%`）；七項情境總計則為 **4,800** 對比 **10,180**（**-52.8%**），亦較 C1 JSON（9,948）少 **-51.7%**、較 YAML（9,122）少 **-47.4%**。若假設恆定 **60 Tokens Per Second（`TPS`）** 解碼速率（不含 **TTFT** 與網路延遲），`contact-form` 在 OpenUI Lang 僅需 **4.90 秒**，相較 Vercel JSON-Render 的 **14.88 秒**快了 **3.04×**（C1 JSON 為 14.15 秒、YAML 為 12.70 秒）。

<figure class="mfig-figure"><img src="/images/openui/fig01-token-efficiency-benchmark.zh-hant.svg" alt="比較 OpenUI Lang、YAML、Thesys C1 JSON 與 Vercel JSON-Render 在 7 大 UI 情境下總 Token 消耗量的直向單色圖表" width="600" height="580" loading="lazy" /><figcaption class="mfig-caption">圖 04 // 廠商公布的 7 情境 Token 比較（<code>tiktoken</code> <code>gpt-5</code> 編碼器，由相同 AST 投影）。來源：<a href="https://github.com/thesysdev/openui/blob/main/benchmarks/README.md" target="_blank" rel="noopener noreferrer">benchmarks/README.md</a>。</figcaption></figure>

### B. 1,104 次執行穩定性基準（`generative-ui-benchmark.mdx`）

為了評估**獨立 LLM 生成**表現，Thesys 使用相同的 70 元件目錄與各框架官方 **SDK**（軟體開發套件）的提示詞產生器與解析器，針對 **46 個真實提示 × 6 款前沿模型 × 4 次執行 = 每種格式 1,104 次執行**，比較 **OpenUI**、**Google A2UI** 與 **Vercel `json-render`**：

| 指標（廠商公布，每格式 1,104 次執行） | OpenUI Lang | Google A2UI | Vercel `json-render` |
| :--- | ---: | ---: | ---: |
| **結構有效率（Structural Validity）** | **96.5%** | 95.7% | 80.2% |
| **完全空白畫面數（共 1,104 次）** | **1** | 35 | 4 |
| **系統提示詞 Token** | **5,031** | 12,610 | 7,651 |
| **每畫面平均輸出 Token** | **1,362** | 2,823 | 3,258 |
| **每輪 46 畫面成本（Claude Opus 4.8 官方定價）** | **\$2.27** | \$5.85 | — |

報告中兩項關鍵細節值得留意：

- **參照圖錯誤主導了 JSON Patch 失敗率：** 在 `json-render` 的 959 次扣分錯誤中，有 **929 次**屬於參照圖失效（懸空或孤立 ID）。
- **官方文件內部數據差異：** 較詳細的部落格文章 [`generative-ui-benchmark`](https://www.openui.com/blog/generative-ui-benchmark)（`2026-08-17`）公布 **96.5% 結構有效率**與 **1 次空白畫面**，而儲存庫內較精簡的 `docs/content/docs/openui-lang/reliability.mdx` 頁面則標示 **92.9%** 與 **2 次空白畫面**（同為 1,104 次執行）。團隊在進行技術選型時，建議以自身提示詞與目標模型進行內部實測驗證。

<figure class="mfig-figure"><img src="/images/openui/fig02-reliability-comparison.zh-hant.svg" alt="比較 OpenUI、Google A2UI 與 Vercel json-render 在結構有效率、空白畫面數與平均輸出 Token 的直向單色圖表" width="600" height="620" loading="lazy" /><figcaption class="mfig-caption">圖 05 // 廠商公布的 1,104 次穩定性基準（橫跨 6 款前沿模型）。註：<code>reliability.mdx</code> 另載 OpenUI 為 92.9% 與 2 次空白。來源：<a href="https://www.openui.com/blog/generative-ui-benchmark" target="_blank" rel="noopener noreferrer">Generative UI Reliability benchmark</a>。</figcaption></figure>

### C. 生產流量失敗分布與可觀測性

在同一篇基準文章中，Thesys 也揭露了某週生產環境 OpenUI Lang 串流流量中，約 **7%** 在首次驗證時觸發錯誤的類別分布：

- **缺乏有效 `root` 節點（多與截斷相關）：** `44%`
- **參照圖錯誤（懸空或孤立 ID）：** `36%`
- **列舉值、型別與參數錯誤：** `16%`
- **直接截斷（Truncation）：** `4%`

<figure class="mfig-figure"><img src="/images/openui/official-reliability-dashboard.avif" alt="OpenUI Cloud Reliability 監控儀表板截圖，顯示驗證通過率與串流錯誤分類" width="1200" height="928" loading="lazy" /><figcaption class="mfig-caption">圖 06 // OpenUI Cloud Reliability 可觀測性儀表板，追蹤串流驗證狀態與錯誤分類。來源：<a href="https://www.openui.com/blog/generative-ui-benchmark" target="_blank" rel="noopener noreferrer">Generative UI Reliability benchmark</a>。</figcaption></figure>

---

## 5. 框架功能對照表

整理自 [`openui.com/docs/openui-lang/comparison`](https://www.openui.com/docs/openui-lang/comparison)（官方廠商比較）：

| 特性 | OpenUI（`thesysdev/openui`） | Vercel `json-render` | Google `A2UI` | CopilotKit `OpenGenUI` |
| :--- | :--- | :--- | :--- | :--- |
| **串流支援** | 是 | 是 | 是 | 部分 |
| **輸出一致性** | 是 | 是 | 是 | 否 |
| **設計系統** | 是 | 是 | 是 | 否 |
| **元件來源** | 內建庫 + 自訂 | 內建庫 + 自訂 | 僅自訂 | 無 |
| **內建資料擷取** | 是（`Query` / `Mutation`） | 否 | 否 | 否 |
| **附帶聊天介面** | 是 | 否 | 否 | 是 |
| **跨平台支援** | Web、iOS、Android、Email、通訊應用 | Web、Mobile、PDF、Email、Video | Web、iOS、Android | Web |
| **安全風險** | 極低 | 極低 | 極低 | 中 |
| **授權條款** | MIT | Apache-2.0 | Apache-2.0 | MIT |

---

## 6. 導入前的實務權衡

OpenUI Lang 的核心取捨非常清晰：**它以嚴格的位置參數契約與一套輕量自訂 DSL，換取傳輸線上更少的 Token 消耗與更高的串流韌性。**

- **最適合的場景：** 高頻率對話式數據分析、內部維運儀表板、需要同時輸出至 Web／Slack／Teams／行動端的跨通路助理，以及對回應延遲敏感的互動介面。
- **導入時需注意：**
  - **綱要演進紀律：** 位置參數意味著若聊天紀錄中存有歷史 UI，就不能任意重排或刪除元件屬性。
  - **自訂 DSL 提示詞成本：** 雖然在 Thesys 的 70 元件測試中 OpenUI 系統提示詞（`5,031` Token）明顯短於 `json-render`（`7,651`）與 `A2UI`（`12,610`），但導入較小或微調過的本地模型時仍須搭配清晰的範例與一致性測試（Conformance Fixtures）。
  - **獨立實測驗證：** 請將上述廠商基準視為具參考價值的方向性證據（特別是在格式密度層面），在正式上線前仍建議以自身的 **LLM**、元件目錄與截斷率進行壓測。

<p class="mfig-source-note"><strong>全部已驗證一手來源：</strong> <a href="https://github.com/thesysdev/openui" target="_blank" rel="noopener noreferrer">thesysdev/openui</a> · <a href="https://www.openui.com" target="_blank" rel="noopener noreferrer">openui.com</a> · <a href="https://www.thesys.dev" target="_blank" rel="noopener noreferrer">thesys.dev</a> · <a href="https://github.com/thesysdev/openui/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">MIT LICENSE</a> · <a href="https://github.com/thesysdev/openui/blob/main/spec/overview.md" target="_blank" rel="noopener noreferrer">spec/overview.md</a> · <a href="https://github.com/thesysdev/openui/blob/main/spec/language.md" target="_blank" rel="noopener noreferrer">spec/language.md</a> · <a href="https://github.com/thesysdev/openui/blob/main/spec/prompt.md" target="_blank" rel="noopener noreferrer">spec/prompt.md</a> · <a href="https://github.com/thesysdev/openui/tree/main/benchmarks" target="_blank" rel="noopener noreferrer">benchmarks/</a> · <a href="https://github.com/thesysdev/openui/blob/main/benchmarks/README.md" target="_blank" rel="noopener noreferrer">benchmarks/README.md</a> · <a href="https://github.com/thesysdev/openui/blob/main/ADOPTERS.md" target="_blank" rel="noopener noreferrer">ADOPTERS.md</a> · <a href="https://www.openui.com/docs/openui-lang/comparison" target="_blank" rel="noopener noreferrer">Comparison Docs</a> · <a href="https://www.openui.com/docs/openui-lang/quickstart" target="_blank" rel="noopener noreferrer">OpenUI Lang Quickstart</a> · <a href="https://www.openui.com/docs/agent/getting-started/quickstart" target="_blank" rel="noopener noreferrer">Agent Quickstart</a> · <a href="https://www.openui.com/docs/surfaces" target="_blank" rel="noopener noreferrer">Multi-Surface Docs</a> · <a href="https://www.openui.com/docs/surfaces/channels" target="_blank" rel="noopener noreferrer">Channels Docs</a> · <a href="https://www.openui.com/cookbooks/conversational-analytics" target="_blank" rel="noopener noreferrer">Conversational Analytics Cookbook</a> · <a href="https://www.openui.com/blog/generative-ui-benchmark" target="_blank" rel="noopener noreferrer">Generative UI Reliability benchmark</a> · <a href="https://github.com/thesysdev/skills/tree/main/skills/openui" target="_blank" rel="noopener noreferrer">官方 Agent Skill 儲存庫</a> · <a href="https://github.com/thesysdev/skills/blob/main/skills/openui/SKILL.md" target="_blank" rel="noopener noreferrer">官方 Agent Skill SKILL.md</a> · <a href="https://discord.com/invite/Pbv5PsqUSv" target="_blank" rel="noopener noreferrer">OpenUI Discord</a> · 同名專案辨析：<a href="https://github.com/wandb/openui" target="_blank" rel="noopener noreferrer">wandb/openui</a></p>
