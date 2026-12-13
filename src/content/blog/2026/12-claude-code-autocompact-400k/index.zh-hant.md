---
title: "Claude Code 自動壓縮預設降至 400K：為何 -p、SDK 與關閉遙測／第三方供應商會立刻生效？"
description: "解析 Claude Code v2.1.334 將 1M 模型每模型 auto 自動壓縮視窗調降至 400K（約 367K 觸發）的工程背景：為何提早壓縮更省錢、-p 與 Agent SDK 的同步行為、第三方與停用遙測環境為何立即套用，以及 /autocompact 1m 退回方式。"
pubDate: 2026-12-02T17:58:49+01:00
category: "Engineering"
tags: ["Claude Code", "AI Agents", "Context Management", "Auto-Compact", "Agent SDK", "CLI"]
keywords: ["Claude Code", "Auto-Compact 400K", "Claude Agent SDK", "上下文壓縮管理", "Context Engineering", "Token 最佳化", "Coding Agents", "Agentic AI", "AI 工程師", "開發者工具"]
featured: false
author: "Alex.Hsiao"
readTime: "5 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "Claude Code 自動壓縮從 1M 降至 400K 的黑白編輯風封面圖：比較 967K 與 367K 觸發點"
---

Claude Code 在 **v2.1.334**（2026-12-01）調整了一項影響長對話與自動化成本的預設行為：對於原生具備 `1M` 上下文視窗的模型（包含 **Fable**、**Sonnet 5+**、**Haiku 5.5** 與 **Opus 4.7+**），互動模式、`-p`（headless）與 Agent SDK 的每模型自動壓縮視窗預設值從 `1M` 下調至 **`400K`**。更新說明中特別註記「*rolling out; on now with third-party providers or telemetry off*」，背後牽涉到壓縮成本模型與 Feature Flag 的安全設計。

<p class="mfig-source-note"><span class="mfig-source-label">原文與官方文件</span> <a href="https://code.claude.com/docs/en/changelog" target="_blank" rel="noopener noreferrer">Claude Code Changelog — v2.1.334</a> · <a href="https://code.claude.com/docs/en/model-config" target="_blank" rel="noopener noreferrer">Model Configuration — Compaction near 400K on a 1M model</a> · <a href="https://code.claude.com/docs/en/env-vars" target="_blank" rel="noopener noreferrer">Environment Variables — Features that need feature-flag fetching</a> ｜ 延伸閱讀：<a href="/zh-hant/blog/2026/12-dense-agent-compaction/">高密度狀態壓縮架構</a> · <a href="/zh-hant/blog/2026/12-agent-tool-awareness/">Agent 工具感知與上下文預算</a></p>

## 從 967K 提前到 367K：到底改了什麼？

`1M` 上下文模型本身的能力上限並沒有縮水，改變的是 **自動壓縮（Auto-Compact）的觸發水位**。Claude Code 會在目標視窗內預留約 `33K` tokens 的緩衝空間供摘要輸出使用：

- **調整前（`1M` 視窗）**：當對話累積至約 **`967K`** tokens 時才觸發壓縮。
- **調整後（`400K` 預設視窗）**：當對話累積至約 **`367K`** tokens 時即觸發壓縮。

由於模型的真實視窗上限仍是 `1M`，狀態列回報的 `used_percentage` 分母依然是 `1M`——因此你會在狀態列顯示約 **`37%`** 左右時，就看到自動壓縮啟動，這是預期行為而非計算異常。

<figure class="mfig-fig">
  <img src="/images/claude-code-autocompact-400k/autocompact-400k-shift.svg" alt="Claude Code 自動壓縮視窗從 1M（967K 觸發）降至 400K（367K 觸發）的對比示意圖" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">圖 1 — 自動壓縮觸發水位由 967K 下調至 367K</span>
    <span class="mfig-fig-sub">模型原生上限維持 1M（狀態列分母不變），但 <code>auto</code> 預設將壓縮視窗收斂至 400K，扣掉約 33K 摘要緩衝後於 ~367K 觸發，避免長對話每輪重送過高歷史上下文。</span>
  </figcaption>
</figure>

## 為何提早壓縮更省錢？

LLM API 本質上是無狀態（stateless）的：每一次工具呼叫或新一輪對話，都必須把先前的完整對話歷史連同系統提示詞重新送進模型。

若等到 `967K` 才壓縮，代表在 `367K` 到 `967K` 這段長尾區間裡，Agent 每次呼叫工具或微調程式碼，都在重複付費傳輸數十萬 tokens 的歷史記錄；同時過長的上下文也容易稀釋注意力。將壓縮點提前到 `367K`，能把後續回合的請求體積壓回輕量區間，顯著降低長對話與自動化任務的累積 Token 支出（更多壓縮設計細節可參考 [高密度狀態壓縮架構](/zh-hant/blog/2026/12-dense-agent-compaction/)）。

你可以透過下方的互動計算器，直接試算不同回合數下 `400K` 與 `1M` 觸發點的累積上下文成本差異：

<div id="ac400-demo" data-lang="zh-hant"></div>
<script src="/js/autocompact-400k-demo.js" defer></script>

## 為何 `-p`、SDK 與關閉遙測／第三方供應商會立刻生效？

許多開發者在更新日誌中注意到的兩個細節，其實來自同一套架構決策：

1. **`-p`（headless / print 模式）與 Agent SDK 同步套用**：CI/CD 管線與背景 Agent 常在無人看守下執行數十次工具迴圈。若僅有互動式終端機提早壓縮，自動化腳本仍會在 `400K–967K` 之間默默燒光大量預算，因此 CLI `-p` 與 Agent SDK 共用完全相同的自動壓縮視窗邏輯。
2. **為何「第三方供應商或關閉遙測」直接上線，第一方反而灰度推送？** 在預設開啟遙測的第一方 Anthropic API 環境中，Claude Code 會透過遠端 Feature Flag 逐步放量以觀察品質與指標；然而，當使用者透過第三方供應商（**Amazon Bedrock**、**Google Cloud Vertex / Agent Platform**、**Microsoft Foundry**）連線，或設定了停用遙測／非必要流量的環境變數（`DISABLE_TELEMETRY`、`DO_NOT_TRACK`、`CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC`、`CLAUDE_CODE_DISABLE_FEATURE_FLAGS`）時，客戶端會**跳過遠端 Feature Flag 拉取**。為了不讓隱私優先或企業隔離環境被舊設定卡住，v2.1.334 直接在客戶端內建啟用 `400K` 預設值。

## 4 種仍會超過 400K 的例外，以及如何退回 1M

即使已更新至 v2.1.334 並啟用 `400K` 預設，以下 **4 種情況** 對話仍可能超過 `400K`：

1. **系統提示詞與工具定義過大**：當初始系統提示詞、MCP 工具或記憶載入量超過約 `180K` 時，Claude Code 會自動調高壓縮視窗，確保留有足夠工作空間。
2. **接續舊的高上下文對話**：使用 `--resume` 恢復一個原本已超過 `400K` 的歷史 Session，不會強行回溯截斷。
3. **特定託管與排程環境**：Desktop 應用程式、Cloud 雲端環境或自架（self-hosted）排程任務有獨立的排程與會話管理邊界。
4. **舊版客戶端**：v2.1.334 之前的版本仍維持原本的 `1M` 自動壓縮上限。

如果你的工作流確實需要完整利用接近 `1M` 的單次上下文（例如一次吞入整座小型程式碼庫做跨檔重構），可以透過以下任一方式調回 `1M`：

- **斜線指令**：在對話中輸入 `/autocompact 1m` 即時切換。
- **互動設定選單**：執行 `/config`，在新增的 **`Auto-compact window`** 設定列調整。
- **CLI 啟動參數**：啟動時帶入 `--autocompact 1m`（支援互動模式與 `-p`）。
- **環境變數**：設定 `CLAUDE_CODE_AUTO_COMPACT_WINDOW` 指定目標視窗大小（例如於 CI 或 Agent SDK 環境中固定為 `1m`）。

<p class="mfig-source-note"><span class="mfig-source-label">參考來源與官方文件</span> <a href="https://code.claude.com/docs/en/changelog" target="_blank" rel="noopener noreferrer">Claude Code Changelog</a> · <a href="https://github.com/anthropics/claude-code/blob/main/CHANGELOG.md" target="_blank" rel="noopener noreferrer">anthropics/claude-code CHANGELOG.md</a> · <a href="https://code.claude.com/docs/en/model-config" target="_blank" rel="noopener noreferrer">Model Configuration</a> · <a href="https://code.claude.com/docs/en/env-vars" target="_blank" rel="noopener noreferrer">Environment Variables</a> · <a href="https://code.claude.com/docs/en/commands" target="_blank" rel="noopener noreferrer">Slash Commands (/autocompact, /config)</a> · <a href="https://code.claude.com/docs/en/headless" target="_blank" rel="noopener noreferrer">Headless Mode (-p &amp; Agent SDK)</a></p>
