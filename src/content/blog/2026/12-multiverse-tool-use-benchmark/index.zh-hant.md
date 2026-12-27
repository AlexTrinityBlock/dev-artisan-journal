---
title: "MultiVerse 深度解析：橫跨 5 種 Agent Harness 的真實工具呼叫基準測試"
description: "深入拆解 Google DeepMind 與 MLCommons 推出的 MultiVerse 基準測試（arXiv:2611.37957）：35 個模擬服務、809 個工具、12 模型 × 5 Harness 共 71,280 次評測、29.5% 澄清懸崖、30.6% 行為引導違規，以及 −0.05 pp 的 Harness 悖論。"
pubDate: 2026-12-27T04:00:00+01:00
category: "AI Agents"
tags: ["AI Agents", "Tool Use", "Benchmark", "Agent Harnesses", "Evaluation", "Multi-Turn", "Instruction Following", "Google DeepMind"]
cardImage: "./cover.webp"
cardImageAlt: "MultiVerse 基準測試文章封面圖，結合官方環星圖標與多服務桌面模擬環境預覽"
readTime: "12 分鐘閱讀"
featured: false
author: "Alex.Hsiao"
---

# MultiVerse 深度解析：橫跨 5 種 Agent Harness 的真實工具呼叫基準測試

只用乾淨、資訊齊全的單輪提示詞去評測會呼叫工具的 AI Agent，幾乎會漏掉所有在正式環境裡真正會炸掉的問題。真實世界的工作委派通常**資訊不完整**（Agent 必須先向使用者追問）、**附帶約束條件**（開發者或使用者規定了執行順序、依據來源與回覆格式），而且總是運行在某個 **Agent Harness**（包裹大型語言模型（LLM）的執行殼層，包含系統提示、工具揭露方式、上下文壓縮與重試迴圈）之中。2026 年 11 月 27 日，Google DeepMind、Google、MLCommons、UCL 與特拉維夫大學的研究團隊發表了 **MultiVerse**（*MULTI-serVice Evaluation of Real-world Steering and Elicitation*），在 **35 個模擬服務**、**809 個工具**、**796 個任務**與 **71,280 次評分嘗試**上，把這些壓力全部同時攤開來檢驗。

<p class="mfig-source-note"><strong>原始資料來源：</strong> 論文：<a href="https://arxiv.org/abs/2611.37957" target="_blank" rel="noopener noreferrer">MultiVerse: A Trustworthy Tool-Use Benchmark for Real-World Task Delegation under Harnesses</a>（<a href="https://arxiv.org/html/2611.37957" target="_blank" rel="noopener noreferrer">HTML</a> · <a href="https://arxiv.org/pdf/2611.37957" target="_blank" rel="noopener noreferrer">PDF</a>）· 官方網站與排行榜：<a href="https://multiverse-benchmark.com/" target="_blank" rel="noopener noreferrer">multiverse-benchmark.com</a> · GitHub：<a href="https://github.com/google-deepmind/MultiVerse" target="_blank" rel="noopener noreferrer">google-deepmind/MultiVerse</a> · 資料集：<a href="https://huggingface.co/datasets/google/MultiVerse" target="_blank" rel="noopener noreferrer">google/MultiVerse (Hugging Face)</a>。</p>

## 1. 為什麼需要新的工具呼叫基準測試？

既有基準測試很少能同時反映真實委派的複雜度。作者盤點了常見的 Agent 評測：只有 `τ³-bench` 內建互動式使用者模擬器，沒有任何基準測試按類別拆解指令遵循率，也沒有任何基準在完全相同的任務上跑過完整的 **模型 × Harness 矩陣**。更傷排行榜可信度的是，基礎設施逾時、過於死板的斷言檢查，以及會自行腦補的使用者模擬器，常常被誤算成 Agent 本身的失敗。

MultiVerse 將設計收斂為 **11 個明確維度**，分為**真實性（D1–D5）**與**可信評測（D6–D11）**：

- **真實性（D1–D5）：** 具巢狀結構的真實 API Schema（`D1`）、涵蓋干擾工具的跨服務範疇（`D2`）、會互動追問的多輪使用者模擬器（`D3`）、按類別衡量的**行為引導**（Behavioral Steering，`D4`——將「有沒有遵守流程／格式／前置條件」與「最終狀態對不對」分開計算），以及將極簡基線與終端使用者 Harness 同場對決的跨 Harness 評測（`D5`）。
- **可信評測（D6–D11）：** 隱藏測試集以防資料污染（`D6`）、以最終資料庫狀態而非死板呼叫順序判斷對錯（`D7`）、完全自包含的確定性沙盒（`D8`）、**基礎設施錯誤隔離**（Infra-Error Isolation，`D9`——配額／限流／容器錯誤會自動重試，不計入 Agent 失敗）、經人工稽核的使用者模擬器與驗證器（`D10`），以及規模適中、足以兼顧統計檢定力與人工品管的任務集（`D11`）。

在衡量 Agent 基準嚴謹度的 **ABC（Agentic Benchmark Checklist）** 清單上，MultiVerse 滿足 **33 項適用指標中的 28 項（0.85）**，為論文所評估六個基準中最高。

## 2. 環境規模：35 個模擬服務、809 個工具與深層巢狀 Schema

MultiVerse 依據公開 API 文件重新實作了 35 個日常工作與個人服務，底層採用確定性本地資料庫，並使用**化名服務識別碼**避免品牌先驗干擾（例如 `gmail` → `gridwell_mail`、`jira` → `zira`、`slack` → `slick`、`stripe` → `strope`、`github` → `githut`、`salesforce` → `salespower`、`spotify` → `streamify`、`whatsapp` → `whatsup`、`confluence` → `docfluence`、`hubspot` → `hubscape`）。通用裝置工具（`clock`、`contacts`、`messages`、`notes_and_lists`、`reminders`）則保留原本的描述性名稱。

環境規模與參數複雜度遠超既有模擬基準：

- **工程品質：** 33K 個單元測試全數通過，**敘述覆蓋率達 88%**（單一服務介於 79%–98%）。
- **Schema 深度：** 809 個工具平均擁有 **3.2 個頂層參數**與 **5.9 個葉節點參數**（Leaf Parameters，即遞迴展開巢狀 JSON 物件後的總欄位數）。最極端的 `salesforce.update_event` 有 30 個頂層參數，而 `google_slides.batch_update_presentation` 更包含 **84 個葉節點欄位、巢狀深度達 7 層**（對比之下，AppWorld 的 457 個工具平均只有 3.2 個扁平參數，完全沒有巢狀）。
- **不給線索的搜尋難度：** 每個驗證任務平均暴露中位數 **148.5 個候選工具**（最高 324 個），橫跨中位數 **6 個服務**（最高 9 個），且提問通常不會點名資料藏在哪個服務。黃金解答中位數需要 **17 次工具呼叫**，涵蓋至少 3 個不同工具與 2 個以上服務。

此外，MultiVerse 還附帶一套涵蓋全部 35 個服務的模擬桌面圖形介面（GUI），方便視覺化檢視任務前後的狀態變化（正式工具呼叫評測並不使用 GUI）。

<figure class="mfig"><img src="/images/multiverse-tool-use-benchmark/official-gui-desktop.avif" alt="MultiVerse 深色模式桌面 GUI，顯示 GridwellMail、Reminders、Calendar 與 Messages 等模擬服務視窗" width="1400" height="933" loading="lazy" /><figcaption>圖 1：MultiVerse 附帶的模擬桌面 GUI，呈現家庭聚餐協調任務開始前的服務狀態（GridwellMail、Reminders、Calendar 與 Messages）。來源：<a href="https://arxiv.org/html/2611.37957" target="_blank" rel="noopener noreferrer">arXiv:2611.37957</a>。</figcaption></figure>

## 3. 任務設計、寡言使用者模擬器與四重驗證管線

MultiVerse 共收錄 **796 個任務**，劃分為四種設定，分別隔離單輪執行、指令遵循與多輪澄清能力：

| 設定代碼 | 英文全稱 | 測試核心能力 | 已釋出驗證集 | 隱藏測試集 |
| :--- | :--- | :--- | :---: | :---: |
| **`ST`** | Single-Turn（單輪） | 資訊齊全下的跨服務工具選擇與狀態執行 | 100 題 | 100 題 |
| **`IF`** | Instruction Following（指令遵循） | 單輪執行 **加上** 持續性的行為引導規則 | 97 題 | 100 題 |
| **`MT`** | Multi-Turn（多輪澄清） | 動手前主動向使用者追問遺漏的關鍵資訊 | 100 題 | 100 題 |
| **`MTIF`** | Multi-Turn + IF（多輪＋指令遵循） | 多輪澄清 **同時疊加** 行為引導規則 | 99 題 | 100 題 |
| **總計** | — | — | **396 題** | **400 題** |

題目採用**對抗式建構**：約 300 名受訓標註員與 60 名獨立品管審查員反覆迭代了 1,000 道候選題。每道題唯有在隨機指派的參考模型（`GPT 5.4`、`Claude Opus 4.6` 或 `Gemini 3.1 Pro`）於極簡基線 `Bare` 模式下**無提示失敗**、且經引導的黃金軌跡通過所有驗證器時，才會被納入。最終有 **394 / 396（99.5%）** 道驗證題在實驗中至少被解出一次。

### 五種同場對決的 Harness

所有模型在支援的情況下皆啟用高推理強度，單次嘗試上限為 **320 次模型呼叫**，並橫跨五種 Harness 運行：

- **`Bare`（`B`）：** 極簡基線迴圈，透過 **MCP**（Model Context Protocol，模型上下文協定）只提供 MultiVerse 一般說明與任務提示。
- **`Hermes`（`H`）：** [`NousResearch/hermes-agent`](https://github.com/NousResearch/hermes-agent)（固定 commit `023149f6`，MCP）。
- **`OpenCode`（`OC`）：** [`anomalyco/opencode`](https://github.com/anomalyco/opencode)（固定版本 `1.14.48`，MCP）。
- **`OpenHands`（`OH`）：** OpenHands SDK `1.40.1`（LiteLLM `1.94.0`，MCP）。
- **`OpenClaw`（`OCl`）：** [`openclaw/openclaw`](https://github.com/openclaw/openclaw)（`v2026.4.20` 分支，commit `115f05d5`）。不同於前四者，OpenClaw 沒有原生 MCP，改採 **Skills + 沙盒 Shell**，透過 `/discover` 與 `/discover/[service]` 按需載入工具 Schema。

為防止 Agent 走捷徑，所有原生終端機、Python 執行、檔案系統與連網工具皆被移除或沙盒化（強化前甚至發生過 Hermes Agent 把圖片上傳到臨時圖床網站而通關的案例）。研究團隊也在評測前修復了多個真實的 Harness 整合 Bug，包括 Hermes 丟失 Gemini 3 function-response ID、OpenCode 對串流錯誤無限重試、OpenHands `1.40.1` 平行工具呼叫批次錯亂，以及 OpenClaw 的 tool-call ID 衝突與壓縮時遺失推理內容等問題。

<figure class="mfig"><picture><source media="(max-width: 720px)" srcset="/images/multiverse-tool-use-benchmark/fig01-architecture-mobile.zh-hant.svg" width="600" height="792" /><img src="/images/multiverse-tool-use-benchmark/fig01-architecture-desktop.zh-hant.svg" alt="MultiVerse 跨 Harness 評測架構圖：任務輸入經由 Bare、Hermes、OpenCode、OpenHands（MCP）或 OpenClaw（Skills 與 /discover）進入 35 服務沙盒資料庫，搭配基礎設施錯誤隔離與四重驗證器閘門" width="960" height="448" loading="lazy" /></picture><figcaption>圖 2：MultiVerse 評測管線。完全相同的任務經過五種受限 Harness（4 種透過 MCP，OpenClaw 透過 Skills 與 <code>/discover</code>）操作確定性模擬資料庫；暫時性基礎設施錯誤會被隔離重試，唯有全部適用驗證器皆通過才算成功。</figcaption></figure>

### 寡言使用者模擬器與四重互補驗證器

在 `MT` 與 `MTIF` 任務中，由 `Gemini 3.5 Flash` 扮演的**寡言使用者模擬器（Reticent User Simulator）**持有 199 道多輪驗證題中的 **268 項隱藏資訊**（每題中位數 1 項）。它*只*依據隱藏資訊回答直接提問，拒絕無關問題，並僅在不可逆操作完成前糾正被明確說錯的數值。在橫跨 10 個模型、5 個 Harness 的 100 段人工稽核對話中，**97 / 100** 完全沒有違規（對比 `τ²-bench` 承襲自 `τ-bench` 的 40–47% 模擬器錯誤率，即使在其受限電信領域仍有 16%）。

每次嘗試必須**同時通過所有適用驗證器**才算成功：

1. **Assertion Code（確定性程式碼斷言）：** 檢查不可妥協的最終資料庫狀態條件。
2. **DB-Diff Verifier（資料庫差異驗證器，`Gemini 3.1 Pro`，3 票多數決）：** 比對資料庫異動與黃金解答及評分標準，允許等價的合法路徑（人工稽核一致率 **97.5%**：Gemini 39/40 vs. 其他模型 156/160）。
3. **Final-Response Verifier（最終回覆驗證器，`Gemini 3.1 Pro`，3 票多數決）：** 審查回覆給使用者的最終訊息（人工稽核一致率 **92%**：19/20 vs. 73/80）。
4. **Instruction Verifier（指令驗證器，`Gemini 3.1 Pro`，3 票多數決）：** **唯一**會讀取完整**工具呼叫軌跡（Trajectory）**的驗證器，負責稽核 9 大類別、731 條指令衍生的 **1,046 項評分標準**（人工稽核一致率 **100%**：20/20 vs. 80/80）。

## 4. 主要結果：12 模型 × 5 Harness × 3 次執行（71,280 次評測）

在 2026 年 8 月 25 日至 9 月 25 日期間，團隊評測了 **9 個閉源模型**與 **3 個開源權重模型**（透過 OpenRouter 固定 `mxfp4` / `fp8` 量化格式——低精度 4 位元微縮放與 8 位元浮點數執行），完成 **71,280 次評分嘗試**。

<figure class="mfig"><img src="/images/multiverse-tool-use-benchmark/official-main-results.avif" alt="MultiVerse 主要結果熱力圖，顯示 12 個模型在 5 種 Harness 與 4 種任務設定下的排名、平均值與標準差" width="996" height="462" loading="lazy" /><figcaption>圖 3：MultiVerse 驗證集官方成功率（3 次執行平均 ± 標準差），總平均對 <code>ST</code>、<code>IF</code>、<code>MT</code>、<code>MTIF</code> 等權加總。來源：<a href="https://arxiv.org/html/2611.37957" target="_blank" rel="noopener noreferrer">arXiv:2611.37957</a>。</figcaption></figure>

<div class="mv-fig3-legend">
<p class="mv-fig3-section-label">圖 3 速查（一）：四種任務設定（白話說明）</p>
<div class="mv-fig3-tasks">
<div class="mv-fig3-task"><div class="mv-fig3-task-head"><span class="mv-fig3-code">ST</span><span class="mv-fig3-task-title">單輪一次做完</span></div><p class="mv-fig3-task-desc">資訊一次給齊、沒有額外規矩，直接把事辦好。</p></div>
<div class="mv-fig3-task"><div class="mv-fig3-task-head"><span class="mv-fig3-code">IF</span><span class="mv-fig3-task-title">單輪＋守規矩</span></div><p class="mv-fig3-task-desc">資訊齊全但附帶流程／格式限制，踩紅線一樣算錯。</p></div>
<div class="mv-fig3-task"><div class="mv-fig3-task-head"><span class="mv-fig3-code">MT</span><span class="mv-fig3-task-title">多輪先問再做</span></div><p class="mv-fig3-task-desc">故意漏掉關鍵細節，不能硬猜，要先追問再動手。</p></div>
<div class="mv-fig3-task"><div class="mv-fig3-task-head"><span class="mv-fig3-code">MTIF</span><span class="mv-fig3-task-title">多輪＋守規矩</span></div><p class="mv-fig3-task-desc">資訊不全又要守規矩，兩邊都做到才算過關。</p></div>
</div>
<p class="mv-fig3-section-label">圖 3 速查（二）：五種 Harness 代號對標與官方圖示</p>
<div class="mv-fig3-harnesses">
<div class="mv-fig3-harness"><img class="mv-fig3-logo" src="/images/multiverse-tool-use-benchmark/harnesses/bare-logo.svg" alt="Bare baseline harness emblem" width="36" height="36" loading="lazy" /><span class="mv-fig3-harness-code">B</span><span class="mv-fig3-harness-name">Bare</span><span class="mv-fig3-harness-meta">極簡基線 · MCP</span><span class="mv-fig3-harness-desc">最純淨對照組，只給基本說明與題目，幾乎不加額外提示。</span></div>
<a class="mv-fig3-harness" href="https://github.com/NousResearch/hermes-agent" target="_blank" rel="noopener noreferrer"><img class="mv-fig3-logo" src="/images/multiverse-tool-use-benchmark/harnesses/hermes-logo.avif" alt="Hermes official logo" width="36" height="36" loading="lazy" /><span class="mv-fig3-harness-code">H</span><span class="mv-fig3-harness-name">Hermes</span><span class="mv-fig3-harness-meta">023149f6 · MCP</span><span class="mv-fig3-harness-desc">NousResearch 開源 Agent 殼層，主打工具呼叫與長程工作流。</span></a>
<a class="mv-fig3-harness" href="https://github.com/anomalyco/opencode" target="_blank" rel="noopener noreferrer"><img class="mv-fig3-logo" src="/images/multiverse-tool-use-benchmark/harnesses/opencode-logo.svg" alt="OpenCode official logo" width="36" height="36" loading="lazy" /><span class="mv-fig3-harness-code">OC</span><span class="mv-fig3-harness-name">OpenCode</span><span class="mv-fig3-harness-meta">v1.14.48 · MCP</span><span class="mv-fig3-harness-desc">開源終端編碼 Agent，擅長結構化指令與 MCP 工具協作。</span></a>
<a class="mv-fig3-harness" href="https://github.com/OpenHands/OpenHands" target="_blank" rel="noopener noreferrer"><img class="mv-fig3-logo" src="/images/multiverse-tool-use-benchmark/harnesses/openhands-logo.svg" alt="OpenHands official logo" width="36" height="36" loading="lazy" /><span class="mv-fig3-harness-code">OH</span><span class="mv-fig3-harness-name">OpenHands</span><span class="mv-fig3-harness-meta">SDK 1.40.1 · MCP</span><span class="mv-fig3-harness-desc">知名開源工程 Agent SDK，支援沙盒與多步驟自動執行。</span></a>
<a class="mv-fig3-harness" href="https://github.com/openclaw/openclaw" target="_blank" rel="noopener noreferrer"><img class="mv-fig3-logo" src="/images/multiverse-tool-use-benchmark/harnesses/openclaw-logo.svg" alt="OpenClaw official logo" width="36" height="36" loading="lazy" /><span class="mv-fig3-harness-code">OCl</span><span class="mv-fig3-harness-name">OpenClaw</span><span class="mv-fig3-harness-meta">Skills + /discover</span><span class="mv-fig3-harness-desc">個人助理型開源 Agent，改用 Skills 按需搜尋並載入工具。</span></a>
</div>
</div>

### 總排行榜與三次執行一致性（`pass^3`）

即便是當前最強的前沿模型仍有龐大進步空間，且一旦要求 **`pass^3`**（同一個任務連續 3 次獨立執行全數成功），成功率會大幅滑落：

| 模型 | 路線／量化 | Bare (%) | Hermes (%) | OpenCode (%) | OpenHands (%) | OpenClaw (%) | 平均 (%) | 三次全過 `pass^3` (%) | 至少一次 (%) |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **GPT 6 Astra** | OpenAI API | **70.0** ±2.3 | **68.6** ±0.6 | **68.1** ±0.8 | **70.0** ±0.3 | **66.2** ±0.9 | **68.6** | **59.8** | 76.8 |
| **Gemini 3.8 Flash** | Gemini API | 67.3 ±1.7 | 65.0 ±1.1 | 65.9 ±0.7 | 66.6 ±2.1 | 61.9 ±2.0 | 65.3 | 52.4 | 76.4 |
| **Claude Fable 5** | Anthropic API | 67.1 ±2.9 | 62.3 ±0.6 | 66.0 ±1.5 | 67.4 ±1.3 | 61.9 ±0.6 | 65.0 | 51.0 | **77.6** |
| **GPT 5.6 Sol** | OpenAI API | 57.8 ±1.9 | 59.6 ±0.6 | 57.3 ±1.0 | 62.1 ±0.6 | 57.3 ±1.4 | 58.8 | 44.4 | 72.3 |
| **GPT 5.4** | OpenAI API | 55.7 ±1.0 | 55.9 ±1.2 | 53.1 ±2.6 | 55.1 ±1.0 | 49.7 ±2.3 | 53.9 | 33.9 | 72.9 |
| **Gemini 3.5 Flash** | Gemini API | 53.4 ±1.5 | 51.2 ±1.4 | 50.3 ±1.3 | 51.0 ±0.9 | 51.0 ±1.4 | 51.4 | 34.8 | 67.3 |
| **Kimi K3** *(開源)* | OpenRouter (`mxfp4`) | 50.1 ±0.9 | 45.5 ±1.6 | 47.7 ±3.9 | 50.5 ±1.6 | 52.4 ±2.3 | 49.2 | 26.5 | 71.2 |
| **Claude Sonnet 5** | Anthropic API | 43.9 ±1.9 | 47.1 ±1.9 | 51.6 ±2.5 | 48.6 ±1.0 | 46.8 ±0.6 | 47.6 | 28.0 | 67.7 |
| **Gemini 3.1 Pro** | Gemini API | 37.7 ±0.9 | 38.3 ±0.9 | 39.9 ±0.4 | 40.3 ±1.9 | 41.6 ±0.5 | 39.6 | 19.7 | 60.2 |
| **Claude Opus 4.6** | Anthropic API | 38.3 ±1.9 | 37.9 ±2.6 | 38.7 ±2.1 | 38.0 ±0.4 | 39.4 ±0.4 | 38.5 | 24.1 | 53.2 |
| **GLM 5.2** *(開源)* | OpenRouter (`fp8`) | 31.8 ±3.5 | 33.4 ±1.0 | 36.2 ±1.5 | 35.5 ±2.1 | 34.5 ±0.3 | 34.3 | 15.0 | 55.9 |
| **DeepSeek V4 Flash** *(開源)* | OpenRouter (`fp8`) | 18.2 ±1.1 | 21.4 ±3.2 | 17.7 ±1.5 | 20.1 ±1.9 | 16.1 ±1.9 | 18.7 | 5.6 | 35.1 |
| **全部模型平均** | — | 49.3 | 48.9 | 49.4 | 50.4 | 48.2 | **49.2** | **32.9** | **65.6** |

三個關鍵觀察：

- **最強閉源 vs. 最強開源：** `GPT 6 Astra + OpenHands` 與 `GPT 6 Astra + Bare` 並列最高組合（**70.0%**）；最強開源組合 `Kimi K3 + OpenClaw` 為 **52.4%**，差距達 **17.6 個百分點（pp）**。
- **一致性落差驚人：** 全部 12 個模型的「至少一次成功」平均為 **65.6%**、單次平均為 **49.2%**，但嚴格的 **`pass^3` 僅剩 32.9%**。`Kimi K3` 的 `At Least Once`（71.2%）與 `pass^3`（26.5%）更是相差超過 **44 pp**——對追求可重複自動化的工程團隊極具警示意義。
- **整體排序相對穩定：** `Bare` 的模型配對順序在 **251 / 264** 組比較中獲得保留（66 對模型 × 4 種 Harness），整體排名變動皆不超過 2 名（但在單一設定內最多可差到 4 名）。

## 5. Agent 為何失敗：行為引導違規與澄清懸崖

在全部 36,223 次失敗中，**最終服務狀態錯誤**佔了 `ST` 失敗的 **95.0%** 與 `MT` 失敗的 **92.9%**；相較之下，**執行完成失敗**（Execution-Completion Failures，如超過呼叫／Token 上限、拒絕回應或工具呼叫格式錯誤）只佔 **2.3%**。Agent 很少真的當機，它們通常是**自信滿滿地做錯事，或在途中踩到規則紅線**。

### 行為引導違規：30.6% 任務做對了卻違反規則

在 `IF` 與 `MTIF` 設定中，有 **30.6% 的失敗嘗試通過了所有最終資料庫狀態與最終回覆檢查**，僅因執行軌跡違反行為引導規則而判敗。如果評測只看終點狀態，將有將近三分之一的違規被誤判為成功。

<figure class="mfig"><img src="/images/multiverse-tool-use-benchmark/official-instruction-types.avif" alt="12 個模型在 9 大類行為指令（共 1,046 項評分標準）上的違規率熱力圖" width="1080" height="283" loading="lazy" /><figcaption>圖 4：橫跨 5 種 Harness 平均後的 9 大類行為指令違規率（共 1,046 項評分標準）。以<em>流程約束</em>（16%）、<em>回覆內容與呈現</em>（15%）與<em>澄清與假設</em>（13%）最高。來源：<a href="https://arxiv.org/html/2611.37957" target="_blank" rel="noopener noreferrer">arXiv:2611.37957</a>。</figcaption></figure>

全體模型在 1,046 項評分標準上的平均違規率為 **11%**，前三高分別為**流程約束（16%）**、**回覆內容與呈現（15%）**與**澄清與假設（13%）**。`Gemini 3.8 Flash`（整體 3%）、`GPT 6 Astra`（4%）與 `GPT 5.6 Sol`（4%）遵守度最佳；`DeepSeek V4 Flash`（28%）與 `GLM 5.2`（17%）則在呈現與格式規則上違規最嚴重（分別為 35% 與 30%）。

### 澄清懸崖：不發問讓成功率從 50.5% 暴跌至 4.7%

在刻意隱匿關鍵資訊的 `MT` 任務中，有 **29.5% 的嘗試（5,311 / 18,000）在第一輪就直接收尾，從未向使用者提問**：

- **未向使用者確認：** 成功率僅 **4.7%**（248 / 5,311）。
- **獲得使用者回覆後：** 成功率達 **50.5%**。

甚至那 248 次「幸運單輪通關」也多半只是矇對：**68%**（169 次）挑到了模型預設常選的候選值、**26%**（64 次）從工作區線索推論、**4%**（10 次）靠先驗猜中，**1.2%**（3 次）是驗證器誤判。各模型主動提問的比例差異懸殊——從 `Gemini 3.5 Flash` 的 **47.7%** 到 `GPT 6 Astra` 的 **96.2%**。值得玩味的是，`Gemini 3.8 Flash` 雖然拿下全場最高的 `ST`（OpenHands 81.0%）與 `IF`（Bare 83.2%）成績，在 `MT` 卻跌到 **37.0%**，遠落後 `GPT 6 Astra`（63.3%）與 `Claude Fable 5`（59.0%）。

<figure class="mfig"><picture><source media="(max-width: 720px)" srcset="/images/multiverse-tool-use-benchmark/fig02-failure-breakdown-mobile.zh-hant.svg" width="600" height="726" /><img src="/images/multiverse-tool-use-benchmark/fig02-failure-breakdown-desktop.zh-hant.svg" alt="雙面板單色數據圖：左圖對比多輪澄清懸崖（未發問 4.7% vs 回覆後 50.5%），右圖展示相較 Bare 的 Harness 漲跌幅度從 −15.2 pp 到 +13.7 pp，而整體平均僅 −0.05 pp" width="960" height="444" loading="lazy" /></picture><figcaption>圖 5：MultiVerse 的兩大核心發現。左：在 <code>MT</code> 任務中不向使用者確認，成功率從 50.5% 崩跌至 4.7%（佔總嘗試 29.5%）。右：雖然 Harness 相較 Bare 的整體平均差值趨近於零（−0.05 pp），但單一模型 × Harness × 設定組合卻在 −15.2 pp 到 +13.7 pp 之間劇烈擺盪。</figcaption></figure>

在 `Bare` 模式的 200 筆分層人工／LLM 錯誤分類中，四種設定各自呈現明確主因：

- **`ST`：** **48%** 漏查／檢索失誤、**24%** 目標或數值錯誤、**14%** 做了未要求的修改。
- **`IF`：** **36%** 僅違反指令規則、**22%** 目標或數值錯誤、**12%** 最終回覆瑕疵。
- **`MT`：** **56%** 澄清失敗（沒問、用猜的或無視回覆）、**18%** 檢索失誤。
- **`MTIF`：** **34%** 僅違反指令規則、**14%** 最終回覆瑕疵、**12%** 澄清失敗、**12%** 預算／拒絕／格式錯誤。

## 6. Harness 悖論：平均 −0.05 pp，單一組合卻劇烈震盪

MultiVerse 最發人深省的發現之一是 **Agent Harness 的影響**。橫跨 12 個模型與 4 種設定的平均結果顯示，終端使用者 Harness 與極簡 `Bare` 基線的差距僅有 **−0.05 個百分點**（排除 3 個對抗選題參考模型後為 **−0.10 pp**，95% 信賴區間（CI）：`−0.98` 至 `+0.82`）。個別 Harness 整體平均皆落在 `Bare`（49.3%）正負約 1 pp 內：`Hermes 48.9% (−0.4 pp)`、`OpenCode 49.4% (+0.1 pp)`、`OpenHands 50.4% (+1.2 pp)`、`OpenClaw 48.2% (−1.0 pp)`。

然而，**平淡的平均值背後，藏著極為劇烈且三次執行方向完全一致的模型專屬波動**：

<figure class="mfig"><img src="/images/multiverse-tool-use-benchmark/official-harness-delta.avif" alt="6 個代表性模型與全部模型平均在 Hermes、OpenCode、OpenHands 與 OpenClaw 相較 Bare 的成功率差值熱力圖" width="733" height="253" loading="lazy" /><figcaption>圖 6：6 個代表性模型與全部模型平均相較於 <code>Bare</code> 的 Harness 表現差值（百分點），藍色為提升、紅色為下滑。來源：<a href="https://arxiv.org/html/2611.37957" target="_blank" rel="noopener noreferrer">arXiv:2611.37957</a>。</figcaption></figure>

- **最大穩定漲幅：** 在 `OpenClaw` 的 `ST` 上，`Claude Sonnet 5` 大漲 **+13.7 pp**、`Claude Opus 4.6` 大漲 **+13.3 pp**、`Kimi K3` 上漲 **+7.7 pp**；在 `OpenHands` 的 `MT` 上，`Claude Sonnet 5` 上漲 **+10.3 pp**。
- **最大穩定跌幅：** 在 `OpenClaw` 的 `MTIF` 上，`GPT 5.4` 暴跌 **−15.2 pp**、`Gemini 3.8 Flash` 下跌 **−9.4 pp**；在 `OpenClaw` 的 `IF` 上，`GPT 6 Astra` 下跌 **−11.3 pp**、`Gemini 3.8 Flash` 下跌 **−10.7 pp**；在 `OpenHands` 的 `MT` 上，`Claude Opus 4.6` 下跌 **−10.7 pp**（其未詢問比率從 30.3% 升至 42.7%）。
- **更高的結果分歧與呼叫開銷：** 同一組模型與 Harness 重跑一次，題目對錯不一致的比例高達 **21.7%**（`Bare` 21.4%、終端使用者 Harness 21.8%）。同一輪切換 Harness 會將不一致率推高至 **24.7%**（額外增加 +3.11 pp），而 `Bare` vs. `OpenClaw` 更達 **26.5%**。在 `MT` 設定中，OpenClaw 的工具呼叫上四分位數達 **58 次**（MCP Harness 僅 37–43 次）——極端案例中，`GPT 5.6 Sol + OpenClaw` 甚至呼叫了 **151–159 次工具**，只為在各服務間翻找只有使用者才知道的資訊。
- **微弱的反向相關：** Harness 對較弱模型的助益略高於強模型（調整後斜率 **−0.065 pp / pp**，95% CI `−0.108` 至 `−0.022`；對半切分 `r = −0.19`）。

**工程啟示：** Harness 並不是通用的準確率放大器。更換 Harness 會改變模型在哪些任務過關、是否願意主動澄清，以及會燒掉多少工具呼叫次數。團隊必須把 **`(model, harness)` 配對**當作單一耦合系統來實測，而不是盲信跨模型平均值。

## 7. 論文揭露的限制與保留

作者也坦誠列出了六項解讀 MultiVerse 分數時的邊界條件：

1. **模擬 API 省略了真實環境摩擦：** 驗證機制、Webhook、真實配額與部分複雜請求格式未完整模擬（例如模擬的 Google Docs 支援 40 種 `batchUpdate` 請求中的 5 種）。
2. **寡言模擬器限縮了互動彈性：** 真實使用者會跑題、反悔或主動補充線索；MultiVerse 刻意收斂互動範圍以換取極低幻覺率。
3. **驗證器稽核採「帶結論審閱」：** 審查員在抽查 400 筆樣本時能看到原始判定與理由（推翻 12/400 筆），且論文未回報審閱者間一致度（inter-annotator agreement）。
4. **模擬器與裁判同屬 Gemini 家族：** `Gemini 3.5 Flash` 與 `Gemini 3.1 Pro` 皆為 Gemini 系列。雖然人工抽樣未見自我偏好跡象（DB-diff `39/40` vs. `156/160`、回覆 `19/20` vs. `73/80`、指令 `20/20` vs. `80/80`），但樣本數僅足以排除大幅偏差。
5. **原生工具受限：** Shell、Python、檔案系統與連網功能皆被限制或沙盒化，結果衡量的是純模擬工具編排，不等於完全開放的編碼 Agent 表現。
6. **對抗式參考模型篩題：** 篩題依據 `GPT 5.4`、`Claude Opus 4.6` 與 `Gemini 3.1 Pro` 是否失敗；排除這三者後主要 Harness 結論仍不變（`−0.10 pp`），但絕對名次仍可能帶有細微選題效應。

## 8. 給 AI 工程團隊的四個實務建議

1. **把 `pass^3` 納入必測指標，別只看單次成功率：** 「至少一次」與「三次全過」之間動輒 15–45 pp 的落差，提醒我們單次 Demo 嚴重高估了正式環境的可靠性。
2. **驗證器必須讀完整執行軌跡：** 只檢查最終資料庫狀態會漏掉 **30.6%** 的 `IF`/`MTIF` 違規。若產品要求確認流程、操作順序或工具輸出依據，就必須把軌跡審查納入持續整合（CI）評測。
3. **獨立測試「主動澄清」能力：** 即使在完整單輪任務拿下 80%+ 的強模型，一旦缺少資訊仍可能跌破 40%。
4. **鎖定並實測 `(model, harness)` 組合：** 固定 Harness 版本、先修掉協定整合 Bug，並永遠以你的目標模型與 Harness 配對進行基準測試。

<p class="mfig-source-note"><strong>已驗證原始連結彙整：</strong> <a href="https://arxiv.org/abs/2611.37957" target="_blank" rel="noopener noreferrer">MultiVerse: A Trustworthy Tool-Use Benchmark for Real-World Task Delegation under Harnesses (arXiv Abstract)</a> · <a href="https://arxiv.org/html/2611.37957" target="_blank" rel="noopener noreferrer">arXiv HTML</a> · <a href="https://arxiv.org/pdf/2611.37957" target="_blank" rel="noopener noreferrer">arXiv PDF</a> · <a href="https://multiverse-benchmark.com/" target="_blank" rel="noopener noreferrer">官方網站與排行榜</a> · <a href="https://multiverse-benchmark.com/deep-dive.html" target="_blank" rel="noopener noreferrer">Deep-Dive Explorer</a> · <a href="https://github.com/google-deepmind/MultiVerse" target="_blank" rel="noopener noreferrer">GitHub 儲存庫</a> · <a href="https://huggingface.co/datasets/google/MultiVerse" target="_blank" rel="noopener noreferrer">Hugging Face 資料集</a> · 評測 Harness：<a href="https://github.com/NousResearch/hermes-agent" target="_blank" rel="noopener noreferrer">Hermes</a>、<a href="https://github.com/anomalyco/opencode" target="_blank" rel="noopener noreferrer">OpenCode</a>、<a href="https://github.com/openclaw/openclaw" target="_blank" rel="noopener noreferrer">OpenClaw</a>。</p>
