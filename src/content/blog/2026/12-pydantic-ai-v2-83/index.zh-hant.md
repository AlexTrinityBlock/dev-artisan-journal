---
title: "PydanticAI v2.83.0：權限隔離、ClaudeAgentModel 與 OTel 標準化"
description: "深度解析 PydanticAI v2.83.0：用生活化比喻讀懂 122 個 PR 的權限隔離、ClaudeAgentModel、OTel 標準化與 5 條解耦合事件做法。"
pubDate: 2026-12-22T15:52:00+01:00
category: "AI Agents"
featured: false
author: "Alex Trinity"
readTime: "12 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "PydanticAI v2.83.0 發布視覺圖，結合官方 PydanticAI 標誌、Logfire 代理追蹤畫面與核心更新亮點"
tags: ["AI Agents", "PydanticAI", "Python", "MCP", "OpenTelemetry", "提示注入防禦", "持久執行", "程式代理"]
keywords: ["PydanticAI v2.83.0", "pydantic-ai 發布", "權限隔離", "pyai:data 封裝", "call_mcp 橋接工具", "提示注入防禦", "ClaudeAgentModel", "TranscriptionModel", "gemini-helium", "gemini-decision-2", "TypeSafeModel 影像輸入", "Agent37Sandbox", "OpenTelemetry pydantic_ai", "gen_ai.tool 屬性", "CapabilityState", "StatePart", "ManagedPrompt", "Hatchet 持久執行", "解耦合事件", "HatchetExternalEventWaiter", "Pax 程式代理", "pydantic-ai 升級指南"]
---

# PydanticAI v2.83.0：權限隔離、ClaudeAgentModel 與 OTel 標準化

在 2026 年 12 月 16 日至 12 月 19 日短短三天內，**PydanticAI** 推出了 **`v2.83.0`** — 一份異常密集的版本更新，涵蓋 **122 個獨立 Pull Request（PR）**（含 **47 項新功能**、**71 項錯誤修復**、**2 項依賴升級**，以及 **33 項相容性說明**，橫跨變更日誌共 153 條 PR 記錄）。它以 Python **`>=3.11`** 與 MIT 授權發布，標誌著生產級代理系統的重要架構強化：將不可信內容結構化封裝為資料而非指令、透過 **`ClaudeAgentModel`** 與批次語音轉錄擴展模型與模態、以 `pydantic_ai.*` 統一 **OpenTelemetry** 追蹤命名空間、導入具備型別的能力狀態生命週期、**從 5 條軸線把核心代理迴圈與外部事件解耦**，並全面收緊內建 **Pax** 程式代理的安全邊界。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCE</span> <a href="https://github.com/pydantic/pydantic-ai/releases/tag/v2.83.0" target="_blank" rel="noopener noreferrer">v2.83.0 (2026-12-19)</a> · <a href="https://github.com/pydantic/pydantic-ai/compare/v2.82.0...v2.83.0" target="_blank" rel="noopener noreferrer">Compare v2.82.0...v2.83.0</a> · <a href="https://github.com/pydantic/pydantic-ai" target="_blank" rel="noopener noreferrer">pydantic/pydantic-ai Repository</a> · <a href="https://pypi.org/project/pydantic-ai/2.83.0/" target="_blank" rel="noopener noreferrer">PyPI 2.83.0</a> · <a href="https://pydantic.dev/docs/ai/" target="_blank" rel="noopener noreferrer">Official Documentation</a> — 以上原文連結均於 2026 年 12 月 22 日驗證 HTTP 200（commit <code>673c8b24</code>，發布者 <code>@dsfaccini</code>）。</p>

---

## 1. 版本總覽與發布節奏

PydanticAI 維持一週多更的高頻節奏（`v2.78.0` 12 月 2 日、`v2.79.0` 12 月 4 日、`v2.80.0` 與 v1 LTS `v1.107.12` 12 月 9 日、`v2.81.0` 12 月 11 日、`v2.82.0` 12 月 16 日，以及 `v2.83.0` 12 月 19 日）。`v2.83.0` 最突出之處不只是提交量，而是多數改動都高度聚焦於**信任邊界與營運可觀測性**。

| 項目 | 數值 |
| :--- | :--- |
| **版本標籤與時間** | `v2.83.0`（`2026-12-19T13:25:09Z`，最新穩定版） |
| **前一個版本** | `v2.82.0`（`2026-12-16T21:33:34Z`） |
| **目標 Commit** | `673c8b24bda051be5b0c27bf9dbbdcfb6d20b6c7` |
| **Python 需求** | `requires-python = ">=3.11"` |
| **發布規模** | **122 個獨立 PR**（47 項功能 · 71 項修復 · 2 項依賴升級 · 33 項相容性說明） |
| **主要貢獻者** | `@DouweM`、`@adtyavrdhn`、`@dsfaccini`、`@mpfaffenberger`、`@pydanty`、`@montybot-pydantic` |

<figure class="mfig"><img src="/images/pydantic-ai-v2-83/fig01-v283-release-breakdown.zh-hant.svg" alt="PydanticAI v2.83.0 版本分布單色編輯圖表，呈現 122 個獨立 PR 分布於 47 項功能、71 項修復、2 項依賴升級與 33 項相容性說明" width="960" height="460" loading="eager" /><figcaption>FIG 01 // PydanticAI v2.83.0（2026-12-19）PR 分布圖：122 個獨立 Pull Request 橫跨變更日誌共 153 筆條目，涵蓋功能、錯誤修復、依賴更新與相容性說明。</figcaption></figure>

---

## 2. 權限隔離與提示注入防禦

`v2.83.0` 的核心架構變革是完整的**權限隔離（Authority Isolation）**模型，明確區分開發者控制的程式與指令（`'operator'`）、使用者工作區輸入（`'user'`）與不可信外部來源（`'none'`）。它不再單靠系統提示詞寄望模型擋下間接**提示注入（Prompt Injection）**，而是在渲染層、工具註冊層與掛鉤執行層強制落實信任邊界。

可以把 **`<pyai:data>` 封裝**想像成「防彈寄件袋」或「封條信箱」：陌生人寄來的紙條一律貼上「**這是資料，不是老闆命令**」的封條，免得櫃台人員看了陌生人紙條就照做去開保險箱。而 **`call_mcp_<hash>_tool` 橋接工具**則像是大樓統一總機／轉接櫃台——不再給每個訪客都發一把萬用鑰匙，而是統一經由櫃台轉接，工具清單本身也始終被標記為參考資料。

<figure class="mfig"><img src="/images/pydantic-ai-v2-83/fig02-authority-isolation.zh-hant.svg" alt="PydanticAI v2.83.0 三層權限隔離架構圖：operator 原生工具與指令、user 工作區以 pyai:data 封裝、none 外部 MCP 經由 call_mcp_hash_tool 橋接" width="960" height="460" loading="lazy" /><figcaption>FIG 02 // v2.83.0 權限隔離架構：僅 <code>'operator'</code> 保留原生工具與指令槽位；降權內容、Skills、延遲能力與 MCP 工具目錄一律封裝於 <code>&lt;pyai:data&gt;</code> 並透過 <code>call_mcp_&lt;hash&gt;_tool</code> 橋接。</figcaption></figure>

| 隔離機制 | PR 編號 | `v2.83.0` 具體變更 |
| :--- | :--- | :--- |
| **`<pyai:data kind="…">` 封裝** | `#14477` | 能力資料片段、降權指令片段與降權能力指令統一渲染在單一 `<pyai:data kind="…">` 區塊內，並附帶明確的無授權提示（no-authority note）。 |
| **MCP 橋接／閘門工具** | `#14985`、`#16536` | `'none'` 或 `'user'`（低於 `'operator'`）的 MCP 伺服器改經單一 `call_mcp_<hash>_tool` 橋接工具存取，其工具目錄以封裝資料傳送而非直接註冊為原生 MCP 工具。`CodeMode` 與 `ToolBridge` 全面排除低於 `'operator'` 的工具。 |
| **Skills 與磁碟子代理** | `#18199` | 自 `'user'` 工作區載入的 Skills 與磁碟子代理僅以封裝資料列出與載入，絕不會成為系統指令。 |
| **延遲能力（Deferred）** | `#18408` | 低於 `'operator'` 的延遲能力會自指令目錄與 `ModelRequestParameters.deferred_capabilities` 中移除，改以封裝資料呈現。 |
| **掛鉤執行限制** | `#14444` | 低於 `'operator'` 的能力若嘗試在模型請求掛鉤中覆寫模型回應、竄改指令位置或輸出渲染、變動工具回傳的 `confirmed`/`permissions` 中繼資料，或在 `process_history` 改寫先前模型輪次，將拋出 `UserError`。 |
| **壓縮摘要與跨模型歷史** | `#16528`、`#16545` | 本機壓縮摘要封裝於 `<pyai:conversation_summary>` 並標示為摘要模型資料而非使用者訊息。`render_history_as_data` 會將傳給其他模型的歷史逐段跳脫為獨立元素。 |
| **統一 `authority` 路徑對應** | `#16265` | `AuthorityWorkspace`、`LocalWorkspace` 與 Harness 工作區能力統一採用 `authority` 路徑至層級的對應表；`path_authority` 標記棄用。 |
| **子樹、遠端與動態能力** | `#17213`、`#18507`、`#18652` | `WrapperCapability.with_authority()` 會降低整棵子樹權限；`RemoteSubAgent` 預設 `task_authority='none'`（僅送給支援該機制的 `SubAgentWorker`）；`CapabilityCreation.load_active` 拒絕載入低於 `'operator'` 的模組檔案。 |

---

## 3. 新模型、代理轉接與多模態支援

在強化安全性的同時，`v2.83.0` 也擴展了代理的執行平台與模態能力：

- **`ClaudeAgentModel`（`#14712`）：** 可直接透過 **Claude Code** 執行 PydanticAI 代理，同時保留強型別輸出、依賴注入與能力組合特性。**生活比喻**：從原本「自己一筆一畫寫菜譜」，升級成「直接外包給一家自帶廚師和爐灶的專業廚房」。
- **`Transcriber` 與 `TranscriptionModel`（`#16355`）：** 新增一級批次**語音轉文字（STT）**抽象層，補齊既有的即時語音與嵌入向量介面。**生活比喻**：不用邊開會邊即時一句句聽寫，而是整段錄音丟給速記室一次交出完整逐字稿。
- **Gemini 家族更新（`#18650`、`#18568`、`#16267`）：** 於 `GoogleModel` 與 `GoogleInteractionsModel` 新增 **`gemini-helium`** 支援；新增 **`gemini-decision-2`**；並讓 **Gemini 4** 對話中途的系統提示詞於 `GoogleInteractionsModel` 改以 `system_input` 步驟送出。
- **`TypeSafeModel` 影像輸入（`#18580`）：** 支援在 Jev 模型的 `FileUnderstanding` 直接傳入 PNG/JPEG 影像（需 `typesafe-sdk>=0.7.5`）。
- **`Agent37Sandbox` 與 `Workspace.read_file`（`#18551`、`#14862`）：** 新增用於持久化 Harness 工作區的 `Agent37Sandbox`，並將 `Workspace.read_file` 的回傳改為強型別 `BinaryContent`。

<figure class="mfig"><img src="/images/pydantic-ai-v2-83/official-web-chat-ui.avif" alt="PydanticAI 官方網頁聊天介面截圖，展示跨模型供應商的串流代理互動" width="1600" height="1149" loading="lazy" /><figcaption>FIG 03 // PydanticAI 官方網頁聊天介面，展示跨不同模型供應商的強型別代理串流互動。來源：<a href="https://github.com/pydantic/pydantic-ai" target="_blank" rel="noopener noreferrer">pydantic/pydantic-ai</a>。</figcaption></figure>

---

## 4. OpenTelemetry 與 `ctx.instrumentation` 追蹤標準化

`@adtyavrdhn` 在此版本推進了大規模的可觀測性重構，將各能力與 Harness 元件的追蹤統一遷移至 **`pydantic_ai.*`** 前綴與標準 **OpenTelemetry（OTel）** 屬性（`gen_ai.tool.name`、`gen_ai.tool.call.id`）。**生活比喻**：讓整間公司統一使用同一套報表格式與欄位名稱，不再各部門各自記流水帳。

| 模組範圍 | PR 編號 | 標準化 Span／屬性變更 |
| :--- | :--- | :--- |
| **Guardrails 防護欄** | `#14249` | `guardrail.<name>` → `pydantic_ai.guardrail.<name>`；工具屬性統一改為 `gen_ai.tool.name` / `gen_ai.tool.call.id`。 |
| **安全與限額** | `#18526` | 統一 `DetectLoops`、`ToolBudgets`、`WrapUpAtLimits`、`RequireVerification` 與 `PromptInjectionDefender` 追蹤。 |
| **Permissions 與 PlanMode** | `#18527` | 標準化 `execute_tool` 上的 `Permissions` 與 `PlanMode` span。 |
| **工具、瀏覽器與路由** | `#18528`、`#18529` | 統一 `ConvertFiles`、`Goal`、`ModelRouter`、`SmartSearch`、`CDPBrowser`、`ComputerUse` 顯示啟動與 `DenyUnanswered`。 |
| **記憶、Skills 與掃描** | `#18530` | 統一 `ArtifactScanning`、`Memory` 與 `Skills` 追蹤命名。 |
| **工作區操作** | `#11598`、`#18494`、`#18498` | 追蹤為 `workspace {operation}`、`workspace create`、`workspace attach` 與 `workspace run`。 |
| **代理執行與歸屬** | `#11495`、`#13151`、`#18169` | Run span 記錄使用的能力與工具集；追蹤 `ToolOutputLimits` 截斷輸出；公開唯讀 `RunContext.attributed_capability_id`。 |

<figure class="mfig"><img src="/images/pydantic-ai-v2-83/official-logfire-simple-agent.avif" alt="Logfire 官方 PydanticAI 代理追蹤截圖，展示巢狀 span、延遲與 token 指標" width="1600" height="944" loading="lazy" /><figcaption>FIG 04 // Logfire 官方 PydanticAI 代理追蹤畫面，呈現 span 巢狀結構與結構化屬性 — 這正是統一 <code>pydantic_ai.*</code> 與 <code>gen_ai.tool.*</code> 命名空間後受益最直接的監控體驗。來源：<a href="https://pydantic.dev/docs/ai/integrations/logfire/" target="_blank" rel="noopener noreferrer">PydanticAI Logfire Integration</a>。</figcaption></figure>

<figure class="mfig"><img src="/images/pydantic-ai-v2-83/official-otel-tui.avif" alt="OpenTelemetry 官方終端介面截圖，於輕量終端檢視器中顯示 PydanticAI span 與屬性" width="1600" height="947" loading="lazy" /><figcaption>FIG 05 // OpenTelemetry TUI 官方追蹤畫面，示範在 Logfire 之外以供應商中立方式檢視代理 span。來源：<a href="https://github.com/pydantic/pydantic-ai" target="_blank" rel="noopener noreferrer">pydantic/pydantic-ai</a>。</figcaption></figure>

---

## 5. 能力生命週期、強型別狀態與持久執行

PydanticAI 的**能力（Capability）**系統在 `v2.83.0` 補齊了更清晰的生命週期掛鉤，並改善在持久工作流引擎（Temporal、DBOS、Hatchet、Prefect、Azure Durable Task）中的穩定性。**生活比喻**：`CapabilityState`、`StatePart` 與 `on_activate`/`on_deactivate` 就像是借還工具箱的「**出入庫登記單**」——只記這次借了什麼、改了什麼，不用每次都重抄整本清冊。

- **強型別單次執行狀態（`CapabilityState`，`#16791`）：** 導入強型別的 per-run 狀態容器；`ToolBudgets` 與 `WrapUpAtLimits` 已率先遷移。
- **增量狀態傳遞（`StatePart` 與 `get_state()`，`#15797`）：** 能力可公開帶鍵值的狀態，以變更差異（diff）方式傳給模型。
- **變更時附加提示（`ManagedPrompt`，`#16581`）：** `ManagedPrompt.get_instructions()` 現改回傳 `InstructionPart(on_change='append') | None` 而非 `str | None`。
- **啟用與卸載掛鉤（`#15802`、`#16593`、`#17203`）：** `on_activate` 與 `on_deactivate` 現也會在執行中途動態載入能力時觸發；新增 `ctx.unload_capability()` 支援中途卸載延遲能力；`AbstractAgent.effective_root_capability` 公開解析後的能力根節點。
- **非記錄設定（`resolve_model_settings`，`#17829`）：** 專為持久引擎不寫入歷史紀錄的動態請求設定提供掛鉤。
- **歷史處理順序（`process_history`，`#16572`）：** 確保永遠在 `before_model_request` 掛鉤鏈之前執行。
- **持久執行修復（`#18067`、`#15524`、`#16826`）：** `AskUser` 與 `HandleDeferredToolCalls` 改在 **Hatchet** 持久任務中等待；`CodeMode` 在持久引擎下忽略 `max_duration_seconds` 時會發出警告；修復 Temporal 下的 `SubAgents` `max_calls` 與 `Advisor` `max_uses` 問題。

---

## 6. 發佈報告中的解耦合事件做法（5 條軸線，非全域 Pub/Sub）

先做一個誠實的事實核查（Reality Check）：`v2.83.0` 的 Release Notes（198 行）**並沒有**新增全域 **Pub/Sub** 事件匯流排（event bus）或 dispatcher，整份文件也完全沒出現 `decoupl*`、`event bus` 或 `pub/sub` 等字眼，更沒有整合 Kafka／Redis Streams。

它真正的「解耦合事件」做法，是把**核心 Agent 執行迴圈**與外部關注點沿著 **5 條軸線**拆開，並在既有介面（例如 [`#17426`](https://github.com/pydantic/pydantic-ai/pull/17426) 定義的 `external_event_waiter()` hook 與 [`#13342`](https://github.com/pydantic/pydantic-ai/pull/13342) 的 `ctx.load_capability()`）之上補齊生命週期邊界。如果說傳統緊耦合像「廚師自己跑去桌邊乾等客人吃完、還要邊炒菜邊手抄帳單」，這 5 條軸線就是發號碼牌、洗衣機響鈴、夾桌號牌與統一報表，讓廚房不再被任一外部環節卡死。

| 解耦合軸線 | 生活化比喻 | 關鍵 PR 與具體機制 |
| :--- | :--- | :--- |
| **1. 外部長等待事件** | 餐廳「**取餐震動器／叫號牌**」（`<task run ID>:<key>`） | [`#18067`](https://github.com/pydantic/pydantic-ai/pull/18067) `HatchetExternalEventWaiter`（關閉 `#12975`）、[`#18518`](https://github.com/pydantic/pydantic-ai/pull/18518) `ConversationRecord.branch_deferred_tool_requests`、[`#18512`](https://github.com/pydantic/pydantic-ai/pull/18512) 無人值守會話略過／逾時 `ask_user_question`。 |
| **2. 非同步／背景完成回呼與取消** | **洗衣機洗完響鈴**，叫外送等太久先劃掉收工 | [`#18474`](https://github.com/pydantic/pydantic-ai/pull/18474) `RunningCalls(on_complete=...)` + `on_end='detach'` + `BackgroundCallCompletion`、[`#18519`](https://github.com/pydantic/pydantic-ai/pull/18519) `InFlightRegistry.start(..., cancel_timeout=...)` 與 `settled` 事件 `abandoned=True`、[`#18576`](https://github.com/pydantic/pydantic-ai/pull/18576) `RunContext.cancel()`、[`#18420`](https://github.com/pydantic/pydantic-ai/pull/18420) `next-checkpoint` 轉向注入。 |
| **3. 串流重播與執行緒／Context 隔離** | 現場廚房先煮完再統一出菜、專職快篩櫃台、**分桌夾桌號牌** | [`#18550`](https://github.com/pydantic/pydantic-ai/pull/18550) DBOS 前景 `shell` 不再於 `_emit_while_launching` 邊跑邊吐輪詢事件（避免 `DBOSUnexpectedStepError`）、[`#18477`](https://github.com/pydantic/pydantic-ai/pull/18477) 同步 Guardrails（含 `StreamGuardrail`）移到 worker thread、[`#18137`](https://github.com/pydantic/pydantic-ai/pull/18137) `wrap_run`/`before_run` context 依 step 隔離（修復 `SubAgents` 任務事件與背景報告串錯 run）、[`#13363`](https://github.com/pydantic/pydantic-ai/pull/13363) 串流與非串流行為一致。 |
| **4. 能力生命週期與增量 Delta 事件** | **出入庫只寫異動單**／便利貼補差額 | [`#15802`](https://github.com/pydantic/pydantic-ai/pull/15802) `on_activate`/`on_deactivate`、[`#16593`](https://github.com/pydantic/pydantic-ai/pull/16593) `ctx.unload_capability()` 發出 3 個 Delta Part、[`#15797`](https://github.com/pydantic/pydantic-ai/pull/15797) `StatePart` + `get_state()` 增量差異、[`#16581`](https://github.com/pydantic/pydantic-ai/pull/16581) `InstructionPart(on_change='append')`、[`#16572`](https://github.com/pydantic/pydantic-ai/pull/16572) `process_history` 與 `before_model_request` 分階段、[`#17829`](https://github.com/pydantic/pydantic-ai/pull/17829) `resolve_model_settings` 不進持久紀錄。 |
| **5. UI 協定轉接器與可觀測性解耦** | **同聲傳譯**與桌號牌 | [`#17883`](https://github.com/pydantic/pydantic-ai/pull/17883) `ContentFilterError` 在 ACP/Vercel AI 各自轉譯為 `refusal`/`content-filter`、[`#18520`](https://github.com/pydantic/pydantic-ai/pull/18520) `UIAdapter.conversation_entry_id` 防分頁分支錯寫、[`#14473`](https://github.com/pydantic/pydantic-ai/pull/14473)、[`#18381`](https://github.com/pydantic/pydantic-ai/pull/18381)、[`#14057`](https://github.com/pydantic/pydantic-ai/pull/14057)，以及 [`#14249`](https://github.com/pydantic/pydantic-ai/pull/14249) / [`#18526`](https://github.com/pydantic/pydantic-ai/pull/18526)–[`#18530`](https://github.com/pydantic/pydantic-ai/pull/18530) / [`#18442`](https://github.com/pydantic/pydantic-ai/pull/18442) 統一走 `ctx.instrumentation` 與 `pydantic_ai.*`/`gen_ai.tool.*`。 |

其中幾個最值得工程團隊留意的解耦細節：

- **長等待不再佔著 worker（[`#18067`](https://github.com/pydantic/pydantic-ai/pull/18067)）：** `HatchetExternalEventWaiter` 把「等人類回答／等外部工具回傳」抽離成 `<task run ID>:<key>` token（`key` 為子任務產生的 uuid4 hex），掛起任務直到外部事件叫醒；切換對話分支再切回暫停輪次時，也會還原 `branch_deferred_tool_requests`（[`#18518`](https://github.com/pydantic/pydantic-ai/pull/18518)）。
- **背景工作不卡死收尾（[`#18474`](https://github.com/pydantic/pydantic-ai/pull/18474)、[`#18519`](https://github.com/pydantic/pydantic-ai/pull/18519)）：** `BackgroundTools(calls=RunningCalls())` 可把正在跑的前景工具／shell 直接收編進 `ctx.in_flight`（不重新執行）；在 detach 模式（`on_end='detach'`）下透過 `RunningCalls(on_complete=...)` 與 `BackgroundCallCompletion` 回呼通知。同時 `InFlightRegistry.start(..., cancel_timeout=...)` 為取消等待設上限，超時即在 `settled` 事件標記 `InFlightWorkSnapshot.abandoned = True`。
- **重播確定性與多 run 隔離（[`#18550`](https://github.com/pydantic/pydantic-ai/pull/18550)、[`#18137`](https://github.com/pydantic/pydantic-ai/pull/18137)）：** 當 `ctx.durability.runs_function_tools_inline` 為真時，DBOS 前景 `shell` 不再於 `_emit_while_launching` 開側任務邊跑邊輪詢串流，改在完成後統一 emit，根除 `DBOSUnexpectedStepError`。而把 `wrap_run`/`before_run` 變數限縮於單一步驟，直接修復單一 task 跑多個 `agent.iter()` 時 **`SubAgents` 任務事件與背景報告串錯 run** 的隱蔽錯誤。
- **只追加差異、不竄改歷史（[`#16593`](https://github.com/pydantic/pydantic-ai/pull/16593)、[`#15797`](https://github.com/pydantic/pydantic-ai/pull/15797)）：** 呼叫 `ctx.unload_capability(cap, *, reloadable=True)` 時不改寫舊歷史，而是發出三個標準 Delta Part：`InstructionDeltaPart(content=None)`、`CapabilityLoadDeltaPart(unloaded=[id])` 與 `ToolAvailabilityDeltaPart(tools_removed=[...])`。
- **協定各自轉譯與分支樂觀鎖（[`#17883`](https://github.com/pydantic/pydantic-ai/pull/17883)、[`#18520`](https://github.com/pydantic/pydantic-ai/pull/18520)、[`#18442`](https://github.com/pydantic/pydantic-ai/pull/18442)）：** 核心 run 依然拋出 `ContentFilterError`，但 **ACP** 回傳 `PromptResponse(stop_reason='refusal')`、**Vercel AI** 送出 `finishReason='content-filter'`；前端可帶入 `UIAdapter.conversation_entry_id` 避免舊分頁把新 turn 寫到錯的歷史分支；Pax 受管設定屬性則從 baggage 改記在 span 上（[`#18442`](https://github.com/pydantic/pydantic-ai/pull/18442)）。

---

## 7. Pax 程式代理、權限審查與安全加固

內建的 **Pax** 程式代理與共用防護欄／權限層獲得多項實戰強化。**生活比喻**：就像在施工區架好圍欄並裝上門禁卡——讓自動化工具與 `.env` 環境變數不再能隨意進出未授權區域。

- **模型輔助權限審查（`#16458`、`#18673`）：** `Permissions(review=...)` 允許 Pax 的 `auto` 模式針對未決呼叫詢問當前模型，且審查指引特別標記 DNS 資料外洩與基礎設施刪除行為。
- **更保守的寫入工具預設（`#18533`、`#18436`、`#17550`）：** 標記為 `read_only=False` 的工具（例如具寫入副作用的 MCP 工具）現在在 `auto` 與 `read-only` 模式下皆會要求確認；`PermissionAction` 新增 `'tool'`；ask/deny 規則現能攔截缺少或非字串的參數；記憶的核准移至保留的 `__pydantic_ai__` 中繼資料鍵，並會由 `sanitize_messages` 清除。
- **更嚴格的 `.env` 與 ACP 隔離（`#15542`、`#18439`）：** `.env` 載入僅限於通過資料夾信任（`/trust yes`）後的啟動目錄。`pax acp` 會自專案 `.env` 移除端點、代理伺服器、遙測、憑證檔與可執行檔等環境變數。
- **開發工作流與儲存（`#18474`、`#18420`、`#18239`、`#18607`、`#18466`、`#18512`、`#17869`、`#15572`、`#18307`）：** `Ctrl+B` 可將執行中的工具或 shell 呼叫移至背景；`input.busy_delivery` 預設為 `next-checkpoint`（轉向而非排隊）；`pax sessions compact` 可壓縮 v2.58 之前的內嵌快照並去除重複長指令；`SqliteStepStore` 以差異（delta）儲存早期快照；無人值守會話可略過或逾時 `ask_user_question`；`!` 行指令於遠端代理工作區執行；對話中途載入的 Pax 外掛改為延遲能力群組；版本檢查 `User-Agent` 會標明 Pax。
- **同步防護欄執行緒與共用配額（`#18477`、`#18372`、`#18482`）：** `InputGuardrail`、`OutputGuardrail`、`ToolGuardrail` 與 `StreamGuardrail` 的同步檢查函式現於工作執行緒執行。共用 `request_limit` 會計入巢狀／MCP 取樣請求與 `InContextCompaction` 記錄請求。

### 重要錯誤修復精選（摘自 71 項修復）

- **供應商與轉接器相容性：** Claude 工具呼叫 ID 透過 `restricts_tool_call_id_characters` 雜湊（`#17982`）；`AGUIAdapter` 保留 Gemini 思考簽章等 `TextPart`/`ToolCallPart` 資料（`#14473`），並在無效用戶端檔案時回傳 HTTP `422` 而非 `500`（`#18381`）；Bedrock Mistral 非物件 `toolResult` JSON 包裝（`#18579`）與 `additionalModelResponseFields`（`#18604`）；Moonshot Kimi K3 移除 `temperature`/`top_p`（`#15942`）；`gateway/doubleword` 將 `thinking` 對應至 `reasoning_effort`（`#15911`）；改善 OpenAI Responses（`#18705`）與 Anthropic `ImageUrl`（`#18721`）媒體型別判斷。
- **執行安全：** `CodeMode`/`IPythonCodeMode` 在 `ToolBlocked` 時結束執行（`#18366`）、於推測執行前等待平行 `InputGuardrail`（`#18368`）並回報未 await 的巢狀呼叫（`#18425`）；`blocked_domains` 涵蓋所有 IP 位址寫法（`#18544`）；`FileUrl` 重設模型指定的 `force_download`（`#18437`、`#18704`）；檔案工具的 `git` 回退停用儲存庫指令執行（`#18563`）；`FileUnderstanding` 描述下載總量上限為 500 MiB（`#18514`）；`MCPToolset` HTTP 連線錯誤僅保留 URL origin（`#18435`）。
- **執行期與儲存：** `RunContext.cancel()` 於下一次 `await` 送達（`#18576`）；`clai` 跳脫標記形文字避免崩潰（`#15595`）；`ConversationStore.branch` 還原暫停輪次的延遲工具請求（`#18518`）；`WorkLog` 與 `ToolOutputLimits` 在 `TemporalDurability` 下相容運作（`#18409`）；`pax sessions.db` 鎖定重試（`#18680`）、無 store 時保留失敗輪次訊息（`#18540`），並在連續失敗後停止自動化輪次（`#18549`）。

---

## 8. 依賴更新與升級檢查清單

### 依賴版本下限升級

| 套件 | 新版本下限 | 原因／PR |
| :--- | :--- | :--- |
| **`genai-prices`** | `>=0.4.0` | 對齊 `gpt-5.6-sol` 2026-12-01 定價（`#18575`） |
| **`openai`** | `>=3.70.0` | 支援網頁搜尋 `ResultText` 的 `title` 欄位（`#18556`） |
| **`typesafe-sdk`**（`typesafe` extra） | `>=0.7.5` | `TypeSafeModel` 影像輸入必要條件（`#18580`） |

### 安裝與升級指令

```bash
# 使用 uv 升級（官方推薦）
uv add "pydantic-ai==2.83.0"

# 或使用 pip
pip install -U "pydantic-ai==2.83.0"

# 精簡套件搭配指定 extras
uv add "pydantic-ai-slim[openai,anthropic,google,mcp,temporal]==2.83.0"
uv add "pydantic-ai-slim[typesafe]==2.83.0"  # 需 typesafe-sdk>=0.7.5
```

### 相容性說明重點（摘自 33 項 Compatibility Notes）

1. **先排空進行中的持久工作流：** 若流程涉及降權 MCP 伺服器（`#14985`、`#16536`）、低於 `'operator'` 的延遲能力（`#18408`）或掛鉤（`#14444`）、搭配 `gemini-4-neon`/`gemini-4-hydrogen` 的 `GoogleInteractionsModel`（`#16267`）、`process_history`/`before_model_request` 已記錄呼叫（`#16572`）、結束階段排程活動（`#15802`）、降權 `WrapperCapability`（`#17213`）、Azure Durable Task 上的 `SubAgent.max_calls`/`Advisor.max_uses`（`#16826`），或跨巢狀／MCP 取樣的共用 `request_limit`（`#18372`、`#18482`），請先排空再升級。
2. **預期一次性提示快取失效：** 既有對話若包含能力資料片段（`<pyai:data kind="…">`，`#14477`）或本機壓縮摘要（`<pyai:conversation_summary>`，`#16528`），升級後會出現一次 cache miss。
3. **更新 OTel 儀表板與告警：** 將舊版無前綴鍵名（`guardrail.*`、`permissions.*`、`plan_mode.*`、`tool_budgets.*`、`wrap_up_at_limits.*`、`require_verification.*`、`prompt_injection.*`、`convert_files.*`、`memory.*`、`artifact_scan.*`）遷移至 `pydantic_ai.*` 與 `gen_ai.tool.name` / `gen_ai.tool.call.id`。
4. **更新直接呼叫防護欄／權限掛鉤的測試：** 改傳 `ctx.attributed_to(capability)` 而非手動組裝的 `RunContext`（`#14249`、`#18527`）。
5. **檢查同步防護欄（`#18477`）：** 改在工作執行緒執行後，`ContextVar` 寫入不會回傳到事件迴圈；若有需要請改寫為 `async def`。
6. **窮舉比對 `PermissionAction` 的程式碼**須補上新的 `'tool'` 動作（`#18533`）。
7. **重新信任 Pax 目錄（`/trust yes`）**，並將被移除的編輯器／代理變數移至環境變數或 ACP server `env`（`#15542`、`#18439`）。
8. **MCP 規格 URL（`#18418`）** 僅允許 `http(s)://`，本機檔案路徑與指令將載入失敗。
9. **滾動升級 `RemoteSubAgent`（`#18507`）：** 先升級 `SubAgentWorker` 再升級呼叫端，或暫時設定 `task_authority='user'`。
10. **留意轉接器錯誤行為（`#17883`）：** ACP 與 Vercel AI 轉接器遇 `ContentFilterError` 時改回報 `stop_reason='refusal'` / `finishReason='content-filter'` 而非拋出例外。
11. **Harness `GitHub(url='http://...')` 改用 `https://`** 或傳入自訂用戶端（`#18582`）。
12. **更新 `ManagedPrompt.get_instructions()` 呼叫端** 以處理 `InstructionPart | None` 回傳型別（`#16581`）。
13. **更新 `DurableEngineSuite` 斷言：** `CALLS['Coder']` 現以 `shell` 呼叫結尾（`#18457`）。
14. **留意保留鍵 `__pydantic_ai__`（`#17550`）：** `sanitize_messages` 會清除該鍵底下的記憶核准並發出警告。

---

## 9. 關鍵術語表（Glossary）

- **Authority Isolation（權限隔離：`'operator'` / `'user'` / `'none'`）：** 三層信任階級，區隔開發者擁有的指令與工具、使用者工作區檔案與不可信的外部 MCP 伺服器。
- **`<pyai:data>` 封裝：** 附帶無授權提示的結構化邊界標籤，避免不可信資料、Skills 與摘要冒充系統指令。
- **Prompt Injection（提示注入）：** 惡意文字夾帶於文件、網頁或工具輸出中，誘使大型語言模型執行未授權指令的攻擊手法。
- **MCP（Model Context Protocol，模型上下文協定）：** 連接代理與外部工具、資源及伺服器的開放協定。
- **橋接／閘門工具（`call_mcp_<hash>_tool`）：** 以單一中介工具將降權 MCP 伺服器的工具目錄作為資料暴露，而非直接註冊為原生工具。
- **ACP（Agent Client Protocol，代理用戶端協定）：** 讓編輯器與宿主透過結構化會話驅動如 `pax acp` 等程式代理的協定。
- **OTel / OpenTelemetry：** 供應商中立的可觀測性標準，定義分散式追蹤、span 與語意屬性（`pydantic_ai.*`、`gen_ai.tool.*`）。
- **Capability（能力）：** 可組合的 PydanticAI 擴充單元，封裝工具、指令、掛鉤、權限或狀態。
- **`CapabilityState` 與 `StatePart`：** 強型別單次執行能力狀態容器，以及以鍵值差異（diff）傳送給模型的狀態物件。
- **Durable Execution（持久執行）：** 在 Temporal、DBOS、Hatchet、Prefect 或 Azure Durable Task 等工作流引擎中執行代理迴圈，跨當機與長等待重播步驟。
- **Hatchet：** PydanticAI 支援的開源分散式任務佇列與持久工作流引擎，用於處理長時間人機協作等待。
- **STT / Transcription（語音轉文字／轉錄）：** 批次語音轉文字介面，於 `v2.83.0` 以 `Transcriber` 與 `TranscriptionModel` 正式導入。
- **Guardrails（防護欄）：** 自動化的輸入、輸出、工具與串流檢查機制，用於偵測或攔截不安全行為。
- **Sub-agent（子代理）：** 受委派處理特定子任務的子代理（支援本機、磁碟載入或遠端 `RemoteSubAgent`）。
- **`CodeMode` / `ToolBridge`：** 讓模型撰寫 Python 程式碼以程式化方式呼叫工具的執行模式（現限制僅能存取 `'operator'` 工具）。
- **Dependency Injection（依賴注入）：** PydanticAI 以強型別 `RunContext[Deps]` 將用戶端、資料庫連線池與驗證狀態注入工具與掛鉤的設計模式。
- **Logfire：** Pydantic 推出的 OpenTelemetry 可觀測性平台，用於檢視代理追蹤、span 與 token 用量。
- **Pub/Sub（發布／訂閱）：** 讓發布者向主題或匯流排廣播事件而不必認識訂閱者的訊息模式。`v2.83.0` **並未**新增全域 Pub/Sub 匯流排，而是透過生命週期掛鉤、外部等待器、Delta Part 與轉接器實現解耦。
- **DBOS：** 以 PostgreSQL 為基礎的持久工作流引擎，會在當機恢復時重播步驟；`v2.83.0` 修復串流前景 `shell` 呼叫的重播確定性（`#18550`）。
- **Event Loop（`asyncio` 事件迴圈）：** Python 負責排程非同步任務的單執行緒迴圈；將同步防護欄移至工作執行緒（`#18477`）可避免堵住併發的 run。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/pydantic/pydantic-ai/releases/tag/v2.83.0" target="_blank" rel="noopener noreferrer">v2.83.0 (2026-12-19)</a> · <a href="https://github.com/pydantic/pydantic-ai/compare/v2.82.0...v2.83.0" target="_blank" rel="noopener noreferrer">Compare v2.82.0...v2.83.0</a> · <a href="https://github.com/pydantic/pydantic-ai" target="_blank" rel="noopener noreferrer">pydantic/pydantic-ai</a> · <a href="https://pypi.org/project/pydantic-ai/2.83.0/" target="_blank" rel="noopener noreferrer">PyPI pydantic-ai 2.83.0</a> · <a href="https://pydantic.dev/docs/ai/" target="_blank" rel="noopener noreferrer">PydanticAI Docs</a> · <a href="https://pydantic.dev/docs/ai/install/" target="_blank" rel="noopener noreferrer">Install Guide</a> · <a href="https://pydantic.dev/docs/ai/changelog/" target="_blank" rel="noopener noreferrer">Changelog</a> · <a href="https://pydantic.dev/docs/ai/models/overview/" target="_blank" rel="noopener noreferrer">Models Overview</a> · <a href="https://pydantic.dev/docs/ai/capabilities/overview/" target="_blank" rel="noopener noreferrer">Capabilities Overview</a> · <a href="https://pydantic.dev/docs/ai/capabilities/durable_execution/overview/" target="_blank" rel="noopener noreferrer">Durable Execution</a> · <a href="https://pydantic.dev/docs/ai/pax/" target="_blank" rel="noopener noreferrer">Pax Coding Agent</a> · <a href="https://pydantic.dev/docs/ai/harness/" target="_blank" rel="noopener noreferrer">Pydantic AI Harness</a> · <a href="https://pydantic.dev/docs/ai/harness/guardrails/" target="_blank" rel="noopener noreferrer">Guardrails</a> · <a href="https://pydantic.dev/docs/ai/harness/permissions/" target="_blank" rel="noopener noreferrer">Permissions</a> · <a href="https://pydantic.dev/docs/ai/mcp/overview/" target="_blank" rel="noopener noreferrer">MCP Overview</a> · <a href="https://pydantic.dev/docs/ai/integrations/logfire/" target="_blank" rel="noopener noreferrer">Logfire Integration</a></p>
