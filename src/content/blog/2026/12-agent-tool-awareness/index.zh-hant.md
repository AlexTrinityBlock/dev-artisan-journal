---
title: "「我手上有哪些工具」：AI Agent 工具說明與環境感知的重要性"
description: "關閉聯網功能後，AI Agent 還是總是以為自己能上網？本文從系統提示詞、工具啟閉狀態提示到對話歷程變更注入，拆解如何透過動態工具清單與剩餘上下文感知，讓 Agent 真正看清自己的執行環境。"
pubDate: 2026-12-02T06:19:20+01:00
category: "AI"
tags: ["AI Agents", "Tool Use", "Context Engineering", "Prompt Design", "Architecture"]
keywords: ["AI Agents", "動態工具清單", "執行環境感知", "Context Engineering", "提示詞工程", "上下文預算", "Agent 系統架構", "LLMOps", "AI 工程師", "系統設計"]
featured: false
author: "Alex.Hsiao"
readTime: "8 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "AI Agent 執行期工具清單（web_search 關閉、fs_read 與 bash_exec 開啟）與剩餘上下文預算監控封面"
---

# 「我手上有哪些工具」：AI Agent 工具說明與環境感知的重要性

<svg class="ata-sprite" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <symbol id="ata-i-wrench" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>
    </symbol>
    <symbol id="ata-i-wifi-off" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <path d="M12 20h.01"/>
      <path d="M8.5 16.429a5 5 0 0 1 7 0"/>
      <path d="M5 12.859a10 10 0 0 1 5.17-2.69"/>
      <path d="M19 12.859a10 10 0 0 0-2.007-1.523"/>
      <path d="M2 8.82a15 15 0 0 1 4.177-2.643"/>
      <path d="M22 8.82a15 15 0 0 0-11.288-3.764"/>
      <path d="m2 2 20 20"/>
    </symbol>
    <symbol id="ata-i-sliders" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <line x1="4" x2="4" y1="21" y2="14"/>
      <line x1="4" x2="4" y1="10" y2="3"/>
      <line x1="12" x2="12" y1="21" y2="12"/>
      <line x1="12" x2="12" y1="8" y2="3"/>
      <line x1="20" x2="20" y1="21" y2="16"/>
      <line x1="20" x2="20" y1="12" y2="3"/>
      <line x1="2" x2="6" y1="14" y2="14"/>
      <line x1="10" x2="14" y1="8" y2="8"/>
      <line x1="18" x2="22" y1="16" y2="16"/>
    </symbol>
    <symbol id="ata-i-cpu" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <rect width="16" height="16" x="4" y="4" rx="2"/>
      <rect width="6" height="6" x="9" y="9" rx="1"/>
      <path d="M15 2v2"/>
      <path d="M15 20v2"/>
      <path d="M2 15h2"/>
      <path d="M2 9h2"/>
      <path d="M20 15h2"/>
      <path d="M20 9h2"/>
      <path d="M9 2v2"/>
      <path d="M9 20v2"/>
    </symbol>
    <symbol id="ata-i-layers" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/>
      <path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/>
      <path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>
    </symbol>
    <symbol id="ata-i-check-circle-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="12" cy="12" r="10"/>
      <path d="m9 12 2 2 4-4"/>
    </symbol>
  </defs>
</svg>

<section class="mfig-lead">
  <div class="mfig-lead-head">
    <span class="card-tag">AGENT ENVIRONMENT // 00</span>
    <p class="mfig-lead-kicker">只從 API 拿掉工具定義，並不會讓模型忘記它「以為自己能用」的能力。</p>
    <h3 class="mfig-lead-title">讓 Agent 知道「手上有哪些工具」與「還剩多少上下文」，本質上是同一件事。</h3>
    <p class="mfig-lead-sub">當功能開關、權限模式與上下文預算都在對話中途動態變化時，執行期環境感知必須成為一級架構。</p>
  </div>
  <div class="mfig-lead-grid">
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true"><use href="#ata-i-wrench"></use></svg></div>
      <div class="mfig-tag">01 / 系統提示詞與工具</div>
      <h4>靜態承諾 vs. 執行期 Schema</h4>
      <p>寫死在 System Prompt 的能力描述，會與動態切換的 API <code>tools</code> 陣列產生認知裂縫。</p>
      <div class="mfig-meta">SYSTEM PROMPT · SCHEMA · DESYNC</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true"><use href="#ata-i-sliders"></use></svg></div>
      <div class="mfig-tag">02 / 啟閉狀態動態提示</div>
      <h4>顯式清單與變更注入</h4>
      <p>同時宣告 <code>[ENABLED]</code> 與 <code>[DISABLED]</code> 工具及原因，並在切換時注入 <code>&lt;tool_delta&gt;</code>。</p>
      <div class="mfig-meta">ENABLED · DISABLED · DELTA</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true"><use href="#ata-i-cpu"></use></svg></div>
      <div class="mfig-tag">03 / 對話與上下文感知</div>
      <h4>環境狀態與剩餘跑道</h4>
      <p>把工具可用性與剩餘 Context Window 百分比放進同一份執行期環境狀態，保留 Prefix Cache。</p>
      <div class="mfig-meta">BUDGET · CONVERGENCE · CACHE</div>
    </div>
  </div>
</section>

在開發 AI Agent 的過程中，我們遇過一個非常反直覺、卻幾乎所有團隊都會踩到的坑：**明明已經把聯網功能關閉了，Agent 卻還是總是以為自己能上網。**

使用者在 UI 上切到離線模式（Offline Mode），後端也確實把 `web_search` 和 `web_fetch` 從執行權限裡拿掉了。結果模型在下一輪的推理中，依然堂而皇之地規劃「我先上網查一下最新文件」，甚至直接嘗試呼叫不存在的搜尋工具，或對使用者承諾「我這就幫你去網路上查證」。

這不是模型特別固執，而是系統設計出了問題：**能力失真（Capability Desync）**。當靜態的系統提示詞（System Prompt）曾經暗示「你可以透過搜尋取得最新資訊」，或者前幾輪的對話歷程裡還留著「已搜尋並取得結果」的軌跡，模型就會根據語意慣性繼續假設這項能力存在——即使你的後端早就把開關關掉了。

## 1. 系統提示詞與工具：為什麼「只改 API Schema」還不夠？

許多開發者在做工具權限控制時，直覺做法是：在呼叫 LLM API 時，動態過濾 `tools` 參數的 JSON Schema 陣列——有開的工具就放進去，關閉的工具就拿掉。

這在理想狀況下聽起來很合理，但在真實的生產環境中，**「從 Schema 中移除」並不等於「模型知道這個工具被關掉了」**。原因有三個：

1. **System Prompt 的靜態承諾**：為了追求良好的行為引導，系統提示詞裡常寫著「當你不確定 API 規格時，請優先查閱最新線上資料」或「你可以讀寫工作區檔案並執行測試」。這些句子一旦寫進靜態前綴，就會與執行期被關掉的 `web_search` 或 `fs_write` 形成矛盾。
2. **對話歷程的殘留慣性**：如果這段對話在前五輪曾經開過聯網、呼叫過 `web_search`，第六輪使用者才切換成離線或唯讀模式，模型看著上下文裡自己剛剛成功呼叫過的紀錄，自然會推論「我現在一樣有網路」。
3. **「缺席」不等於「明確禁止」**：當模型只看到 `tools` 陣列裡少了某個工具，它往往會懷疑是不是自己記錯工具名稱，或改用語意相近的替代方案（例如試圖透過 `bash_exec` 跑 `curl` 來繞過離線限制），而不是坦承「目前環境處於離線狀態，我無法存取外部網路」。

<figure class="ata-fig">
<img src="/images/agent-tool-awareness/fig01-desync-vs-manifest.svg" alt="靜態系統提示詞失真與動態執行期工具清單注入對比圖" loading="lazy" />
<figcaption>FIG 01 // 左側為靜態系統提示詞與執行期工具脫鉤導致的能力失真（Capability Desync）；右側為透過顯式執行期清單（Runtime Manifest）消除猜測。</figcaption>
</figure>

更麻煩的是，如果你的系統提示詞為了反映工具開關而每輪直接改寫開頭的文字，還會瞬間擊穿 LLM 供應商的 **Prompt Prefix Cache**，讓 TTFT（首字延遲）與推論成本大幅飆升。這也是為什麼我們不能靠「動態改寫 System Prompt」來解決這個問題。

## 2. 開啟了哪些工具、關閉了哪些工具：顯式狀態與變更注入

真正能在生產環境穩定運作的做法，是把「工具的真實可用狀態」拆成兩個時機點，明確寫進對話脈絡裡：

1. **對話起始的執行期工具清單（Initial Runtime Manifest）**：在對話開始的第一個 turn，除了 API 層的 `tools` Schema 之外，同步注入一份結構化的工具狀態表。
2. **對話中途的工具變更事件（Mid-Conversation `<tool_delta>`）**：只要使用者權限、Feature Flag 或安全模式在對話中途發生切換，就在最新一輪的 user/system event 邊界，注入一筆精簡的 `<tool_delta>`，明確告知「剛才發生了什麼變化」。

這份狀態表有一個關鍵設計原則：**同時列出 `[ENABLED]` 與 `[DISABLED]`，而且每個被關閉的工具都要附帶簡短原因（Reason Tag）**。

例如：
- `[ENABLED] fs_read`: 讀取工作區檔案
- `[ENABLED] bash_exec`: 執行本地測試與唯讀檢查
- `[DISABLED] web_search (offline_mode)`: 聯網搜尋已停用
- `[DISABLED] fs_write (read_only_workspace)`: 工作區目前為唯讀審查模式

當模型明確看到 `[DISABLED] web_search (offline_mode)` 時，它的推理路徑會立刻收斂：它不再浪費步驟規劃上網查詢，也不會對使用者開空頭支票，而是直接告知限制並改用本地工具或既定知識作答。

你可以透過下面的互動模擬器，親自切換不同的工具啟閉狀態、對比「未告知狀態」與「顯式清單 + Delta 注入」下模型的決策差異：

<div class="ata-demo" data-ata-demo data-lang="zh-hant"></div>
<script src="/js/agent-tool-awareness-demo.js" defer></script>

## 3. 對話歷程與剩餘上下文：同一件事——讓 Agent 感知當前環境

把「開啟了哪些工具、關閉了哪些工具」想通之後，你會發現另一件常常被分開討論的事，其實跟它是**同一件事**：**讓 Agent 知道當前對話歷程還剩下多少上下文（Context Window Budget）**。

在傳統設計裡，工程師習慣把這兩者切成不同模組——工具列表交給 Tool Registry，上下文長度交給 Token Counter，兩邊都只給基礎設施自己看，**卻唯獨不讓正在做決策的 Agent 自己看到**。

但對一個在執行期運作的 AI Agent 來說，「我手上有哪些工具」與「我還剩多少上下文空間」，共同構成了它的**執行期環境感知（Runtime Environment Awareness）**：

- **資源充裕時（例如 `64% remaining`）**：Agent 可以放心做較廣度的檔案探索、分步驟驗證，並保留較完整的診斷細節。
- **接近壓縮閾值時（例如 `18% remaining · <20% compact trigger`）**：如果 Agent 根本不知道自己的跑道只剩不到兩成，它還是會一頭栽進 `grep` 整個大型目錄，結果瞬間觸發上下文截斷或強制壓縮。相反地，只要環境狀態明確提醒它剩餘預算偏低，它就會主動切換策略：**停止無止境的廣度掃描、收斂目前結論，或整理出高密度的交接狀態（State Handoff）**。

這也直接銜接了我們在上一篇文章〈[AI Agent 的苦澀教訓：無效壓縮死亡螺旋與高密度狀態架構](/zh-hant/blog/2026/12-dense-agent-compaction/)〉所討論的核心教訓：壓縮不能只在系統背後盲目觸發，讓 Agent 在壓縮發生前就感知到上下文壓力，才能從根本減少「上下文塞滿 → 無效壓縮」的死亡螺旋。

## 4. 可落地的 Prefix-Cache 友善架構：Runtime Environment Block

既然「工具狀態」與「剩餘上下文預算」都會隨著對話推進而改變，我們該把它們放在哪裡，才不會破壞昂貴的 Prompt Prefix Cache？

答案是：**保持 System Prompt 完全不可變（Immutable），將動態環境狀態固定注入在對話尾端的 Turn Boundary**。

<figure class="ata-fig">
<img src="/images/agent-tool-awareness/fig02-runtime-awareness-architecture.svg" alt="不破壞 Prompt Prefix Cache 的執行期環境感知與工具變更注入架構圖" loading="lazy" />
<figcaption>FIG 02 // 靜態 System Prompt 維持不變以命中 Prefix Cache；工具啟閉清單、&lt;tool_delta&gt; 與剩餘上下文預算統一於 Turn Boundary 注入。</figcaption>
</figure>

在實作上，我們會在每一輪送出請求前，由 Harness 組裝一個輕量的 `<environment_state>` 區塊附加於當輪訊息中（同時若該輪有工具切換，則附上 `<tool_delta>`）：

```json
{
  "environment_state": {
    "turn": 14,
    "mode": "offline_review",
    "tools": {
      "enabled": ["fs_read", "bash_exec"],
      "disabled": [
        { "name": "web_search", "reason": "offline_mode" },
        { "name": "fs_write", "reason": "read_only_workspace" }
      ]
    },
    "tool_delta": {
      "changed_at_turn": 14,
      "disabled": ["web_search"],
      "reason": "user_toggled_offline"
    },
    "context_budget": {
      "used_tokens": 104960,
      "max_tokens": 128000,
      "remaining_pct": 18,
      "compact_trigger_pct": 20,
      "policy_hint": "converge_and_prepare_handoff"
    }
  }
}
```

這個設計的好處非常明確：
1. **Prefix Cache 命中率最大化**：佔用數千到上萬 Token 的 System Prompt、核心規範與工具詳細說明從頭到尾不改動半個字元。
2. **模型決策零幻覺**：工具開關與禁用原因就在模型注意力權重最高的對話尾端，徹底消滅「關掉聯網卻還想上網」的錯覺。
3. **預算感知與壓縮協同**：當 `remaining_pct` 跌破 `compact_trigger_pct` 時，`policy_hint` 會引導模型主動收斂或產出結構化 Checkpoint，而不是等到爆掉才被硬切。

## 結語：四條讓 Agent 看清環境的工程檢查清單

下次當你的 AI Agent 又出現「明明關了某個功能卻還是假裝自己能用」，或者在長程任務裡毫無節制地把上下文塞爆時，不妨用這四條規則檢查一遍你的 Harness 設計：

1. **System Prompt 只放「角色與原則」，不寫死「會變動的工具清單」**：把易變的執行期開關抽離靜態前綴，守住 Prompt Prefix Cache。
2. **工具狀態必須同時宣告 `[ENABLED]` 與 `[DISABLED]`（含原因）**：永遠不要指望模型靠「沒看到 schema」去猜某個能力已被停用。
3. **中途權限或開關異動時，務必注入 `<tool_delta>`**：主動覆寫對話歷程殘留的語意慣性。
4. **把「剩餘上下文百分比」與「工具可用性」放進同一個 `<environment_state>`**：讓 Agent 既知道自己手上有什麼武器，也知道自己還剩多少跑道。
