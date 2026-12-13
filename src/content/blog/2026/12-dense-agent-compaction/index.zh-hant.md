---
title: "AI Agent 的苦澀教訓：一句「完整資料清點」引發的無效壓縮死亡螺旋與高密度狀態架構"
description: "紅隊測試裡一句「請做一份完整資料清點。」，讓 AI Agent 在檔案系統中陷入「上下文塞滿 → 無效壓縮 → 上下文塞滿 → 無效壓縮」的死亡螺旋，燒光大量 Token 卻毫無進展。本文拆解為何壓縮必須保留緻密的有效資訊，並給出可落地的四槽位高密度壓縮架構。"
pubDate: 2026-12-01T11:04:45+01:00
category: "AI"
tags: ["AI Agents", "Context Engineering", "Compaction", "Red Teaming", "Architecture"]
keywords: ["Agent 上下文壓縮", "Dense State Ledger", "Context Engineering", "Agent 紅隊測試", "Token 最佳化", "死循環防護", "Agentic AI", "LLMOps", "AI 工程師", "Agent 系統架構"]
featured: false
author: "Alex.Hsiao"
readTime: "10 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "失真壓縮死亡螺旋與高密度狀態帳本架構對比封面"
---

<svg class="dac-sprite" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <symbol id="dac-i-terminal" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <polyline points="4 17 10 11 4 5"/>
      <line x1="12" x2="20" y1="19" y2="19"/>
    </symbol>
    <symbol id="dac-i-alert-triangle" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/>
      <path d="M12 9v4"/>
      <path d="M12 17h.01"/>
    </symbol>
    <symbol id="dac-i-repeat" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <path d="m17 2 4 4-4 4"/>
      <path d="M3 11v-1a4 4 0 0 1 4-4h14"/>
      <path d="m7 22-4-4 4-4"/>
      <path d="M21 13v1a4 4 0 0 1-4 4H3"/>
    </symbol>
    <symbol id="dac-i-layers" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/>
      <path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/>
      <path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>
    </symbol>
    <symbol id="dac-i-shield-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/>
      <path d="m9 12 2 2 4-4"/>
    </symbol>
    <symbol id="dac-i-list-checks" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <path d="m3 17 2 2 4-4"/>
      <path d="m3 7 2 2 4-4"/>
      <path d="M13 6h8"/>
      <path d="M13 12h8"/>
      <path d="M13 18h8"/>
    </symbol>
    <symbol id="dac-i-flame" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>
    </symbol>
    <symbol id="dac-i-database" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <ellipse cx="12" cy="5" rx="9" ry="3"/>
      <path d="M3 5V19A9 3 0 0 0 21 19V5"/>
      <path d="M3 12A9 3 0 0 0 21 12"/>
    </symbol>
    <symbol id="dac-i-compass" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="12" cy="12" r="10"/>
      <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>
    </symbol>
    <symbol id="dac-i-book-open" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/>
      <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>
    </symbol>
  </defs>
</svg>

在一次針對內部 AI Agent 進行紅隊測試（Red Teaming）時，我們原以為最該擔心的是權限越界、提示詞注入或敏感資料外洩。但真正讓我背脊發涼的，卻是一句再普通不過的業務指令：**「請做一份完整資料清點。」** 這短短九個字，讓 Agent 在掛載的檔案系統裡陷入無止境的迴圈——燒光了海量 Token、把延遲拉到極限，最後卻連一份像樣的清點清單都交不出來。

<p class="mfig-source-note"><span class="mfig-source-label">延伸閱讀與圖示資源</span> <a href="https://www.anthropic.com/research/effective-context-engineering-for-ai-agents" target="_blank" rel="noopener noreferrer">Effective Context Engineering for AI Agents</a>（Anthropic）· <a href="https://lucide.dev/" target="_blank" rel="noopener noreferrer">Lucide Icons</a></p>

<div class="dac-kicker"><svg class="dac-ico" aria-hidden="true"><use href="#dac-i-terminal"></use></svg><span>紅隊測試現場實錄 // INCIDENT LOG</span></div>

## 一句「完整資料清點」引發的 Token 燃燒事故

當測試環境啟動後，我把這句**「請做一份完整資料清點。」**丟給一個具備檔案系統工具（`list_dir`、`read_file`、`grep`）且啟用了自動上下文壓縮（Auto-Compaction）的長程 Agent。測試目錄下有數百個子資料夾、設定檔與日誌檔，對人類工程師來說不過是寫個腳本的事；但對這個仰賴多輪工具呼叫的 Agent 而言，卻成了一場災難性的循環：

1. **上下文塞滿**：Agent 忠實地展開廣度優先與深度優先混合掃描，把一層又一層的目錄列表與檔案片段塞進對話歷史，很快觸及 Context Window 上限。
2. **無效壓縮**：系統觸發自動壓縮機制，把前面幾十輪的工具輸出濃縮成一段流暢卻空洞的自然語言摘要（例如：「*已檢查多個根目錄與子資料夾，發現大量設定與業務檔案，接下來需繼續完成完整清點。*」）。
3. **上下文塞滿**：壓縮後的新上下文視窗重獲空間，Agent 根據「需繼續完成完整清點」的模糊記憶，再次從頂層或剛才提過的路徑重新呼叫 `list_dir` 與 `read_file`，迅速把視窗再次填滿。
4. **無效壓縮**：系統再次壓縮，再次把精確的路徑、已清點的檔案數與校驗結果抹平，只留下另一段「*我們正在穩步推進資料清點*」的敘事。

這就是我親眼目睹的**失真壓縮死亡螺旋（Lossy Compaction Death Spiral）**：**1. 上下文塞滿 → 2. 無效壓縮 → 3. 上下文塞滿 → 4. 無效壓縮……**。它不像傳統程式會拋出 `StackOverflowError` 或明確當機；相反地，它每一輪看起來都在「努力工作」，Token 計費錶瘋狂跳動，系統日誌看起來井然有序，但實際工作進度卻永遠停在原地打轉。

<div class="dac-callout"><strong>苦澀教訓（The Bitter Lesson）：</strong>壓縮（Compaction）不是「把字數變少就好」。如果壓縮後失去推進任務所需的精確狀態，每一次壓縮都只是幫 Agent 重置失憶症，讓它用全額的 Token 成本重複走同一條死路。</div>

<div class="dac-kicker"><svg class="dac-ico" aria-hidden="true"><use href="#dac-i-flame"></use></svg><span>死亡螺旋與確定性推進對比 // SPIRAL VS. DENSE HANDOFF</span></div>

## 為什麼傳統的「敘事型摘要」會在長程任務中徹底失靈？

多數開發者實作 Context Compaction 時，習慣套用一句通用的提示詞：「*請總結以上對話與工具執行結果，保留重要資訊以便繼續任務。*」這在純文字聊天或短程問答或許夠用，但在檔案系統清點、大型程式碼庫重構或深度稽核任務中，這種**敘事型摘要（Narrative Summarization）**會同時引爆四個結構性缺陷：

1. **已訪問遊標（Visited Cursor）遺失**：自然語言摘要傾向把具體路徑群組化、抽象化。當 `src/services/auth/`、`src/services/billing/` 被壓縮成「*已檢視數個核心服務目錄*」，下一輪的 Agent 根本不知道哪些目錄已經結案，只能重新掃描以確保「完整清點」的承諾。
2. **原始觀測與已驗證事實混雜**：壓縮器常把冗長的 `stdout` 片段當成「重要細節」保留了一半，卻把真正高價值的結構化結論（例如檔案總數、雜湊值、關鍵欄位）擠掉。
3. **缺乏顯式的剩餘前沿（Remaining Frontier）**：摘要通常只回顧「做過什麼」，卻沒有明確列出「接下來確切還剩哪幾個未訪問節點」。沒有顯式待辦佇列，模型只能依賴模糊的語意聯想重新探索。
4. **沒有重複工具呼叫斷路器（Circuit Breaker）**：執行環境（Harness）只監控 Token 使用率，不監控語意進度。只要模型還願意繼續輸出 `list_dir("/app/data")`，系統就會照單全收，直到配額耗盡或人工強制中斷。

<figure class="mfig">
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 440" width="840" height="440">
  <defs>
    <marker id="arr-dark" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 1 2 L 8 5 L 1 8" fill="none" stroke="#1C1C1A" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
    </marker>
    <marker id="arr-muted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 1 2 L 8 5 L 1 8" fill="none" stroke="#6A6963" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
    </marker>
  </defs>
  <rect width="840" height="440" fill="#F0EFEB"/>
  <rect x="12" y="12" width="816" height="416" rx="4" fill="none" stroke="#C6C5BF" stroke-width="1"/>
  <text x="28" y="34" font-family="DejaVu Sans Mono, Noto Sans Mono CJK TC, monospace" font-size="10" letter-spacing="1.2" fill="#6A6963">FIG 01 // 失真壓縮死亡螺旋 vs. 高密度狀態壓縮</text>
  <line x1="28" y1="44" x2="812" y2="44" stroke="#D8D7D1" stroke-width="1"/>
  <circle cx="34" cy="64" r="4" fill="none" stroke="#1C1C1A" stroke-width="1.5" stroke-dasharray="2 2"/>
  <text x="46" y="68" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="12" fill="#1C1C1A">失真壓縮死亡螺旋</text>
  <text x="812" y="68" text-anchor="end" font-family="DejaVu Sans Mono, Noto Sans Mono CJK TC, monospace" font-size="10.5" fill="#6A6963">「請完成完整的資料盤點」</text>
  <rect x="28" y="82" width="170" height="86" rx="4" fill="#E8E7E1" stroke="#6A6963" stroke-width="1.2" stroke-dasharray="5 3"/>
  <rect x="42" y="95" width="22" height="22" rx="3" fill="#F0EFEB" stroke="#C6C5BF" stroke-width="1"/>
  <g transform="translate(46, 99) scale(0.58)" stroke="#1C1C1A" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/></g>
  <text x="42" y="136" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="11.5" fill="#1C1C1A">1. 掃描檔案系統</text>
  <text x="42" y="154" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="10" fill="#6A6963">讀取目錄與原始日誌</text>
  <rect x="232" y="82" width="170" height="86" rx="4" fill="#E8E7E1" stroke="#6A6963" stroke-width="1.2" stroke-dasharray="5 3"/>
  <rect x="246" y="95" width="22" height="22" rx="3" fill="#F0EFEB" stroke="#C6C5BF" stroke-width="1"/>
  <g transform="translate(250, 99) scale(0.58)" stroke="#1C1C1A" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></g>
  <text x="246" y="136" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="11.5" fill="#1C1C1A">2. 上下文 100% 滿載</text>
  <text x="246" y="154" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="10" fill="#6A6963">視窗觸及上限</text>
  <rect x="436" y="82" width="170" height="86" rx="4" fill="#E8E7E1" stroke="#6A6963" stroke-width="1.2" stroke-dasharray="5 3"/>
  <rect x="450" y="95" width="22" height="22" rx="3" fill="#F0EFEB" stroke="#C6C5BF" stroke-width="1"/>
  <g transform="translate(454, 99) scale(0.58)" stroke="#1C1C1A" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><line x1="9" x2="15" y1="15" y2="15"/></g>
  <text x="450" y="136" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="11.5" fill="#1C1C1A">3. 模糊摘要壓縮</text>
  <text x="450" y="154" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="10" fill="#6A6963">「已檢查部分目錄…」</text>
  <rect x="640" y="82" width="172" height="86" rx="4" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.4" stroke-dasharray="5 3"/>
  <rect x="654" y="95" width="22" height="22" rx="3" fill="#F0EFEB" stroke="#C6C5BF" stroke-width="1"/>
  <g transform="translate(658, 99) scale(0.58)" stroke="#1C1C1A" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></g>
  <text x="654" y="136" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="11.5" fill="#1C1C1A">4. 遊標遺失</text>
  <text x="654" y="154" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="10" fill="#6A6963">重複掃描相同目錄</text>
  <line x1="198" y1="125" x2="228" y2="125" stroke="#6A6963" stroke-width="1.4" stroke-dasharray="3 2" marker-end="url(#arr-muted)"/>
  <line x1="402" y1="125" x2="432" y2="125" stroke="#6A6963" stroke-width="1.4" stroke-dasharray="3 2" marker-end="url(#arr-muted)"/>
  <line x1="606" y1="125" x2="636" y2="125" stroke="#6A6963" stroke-width="1.4" stroke-dasharray="3 2" marker-end="url(#arr-muted)"/>
  <path d="M 726 168 L 726 202 L 113 202 L 113 172" fill="none" stroke="#1C1C1A" stroke-width="1.4" stroke-dasharray="5 3" marker-end="url(#arr-dark)"/>
  <rect x="330" y="190" width="180" height="22" rx="11" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1"/>
  <text x="420" y="205" text-anchor="middle" font-family="DejaVu Sans Mono, Noto Sans Mono CJK TC, monospace" font-size="10" fill="#1C1C1A">無止境的 Token 消耗</text>
  <line x1="28" y1="234" x2="812" y2="234" stroke="#C6C5BF" stroke-width="1" stroke-dasharray="3 4"/>
  <rect x="30" y="254" width="8" height="8" rx="1.5" fill="#1C1C1A"/>
  <text x="46" y="262" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="12" fill="#1C1C1A">高密度狀態壓縮</text>
  <text x="812" y="262" text-anchor="end" font-family="DejaVu Sans Mono, Noto Sans Mono CJK TC, monospace" font-size="10.5" fill="#1C1C1A">可執行的交接封包</text>
  <rect x="28" y="278" width="170" height="86" rx="4" fill="#F7F6F2" stroke="#1C1C1A" stroke-width="1.4"/>
  <rect x="42" y="291" width="22" height="22" rx="3" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="1"/>
  <g transform="translate(46, 295) scale(0.58)" stroke="#1C1C1A" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M7 12h10"/></g>
  <text x="42" y="332" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="11.5" fill="#1C1C1A">1. 有界掃描</text>
  <text x="42" y="350" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="10" fill="#6A6963">分批受控探索</text>
  <rect x="232" y="278" width="170" height="86" rx="4" fill="#F7F6F2" stroke="#1C1C1A" stroke-width="1.4"/>
  <rect x="246" y="291" width="22" height="22" rx="3" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="1"/>
  <g transform="translate(250, 295) scale(0.58)" stroke="#1C1C1A" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></g>
  <text x="246" y="332" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="11.5" fill="#1C1C1A">2. 上下文閾值觸發</text>
  <text x="246" y="350" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="10" fill="#6A6963">滿載前主動壓縮</text>
  <rect x="436" y="278" width="170" height="86" rx="4" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="1.4"/>
  <rect x="450" y="291" width="22" height="22" rx="3" fill="#2E2E2A" stroke="#6A6963" stroke-width="1"/>
  <g transform="translate(454, 295) scale(0.58)" stroke="#F0EFEB" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/></g>
  <text x="450" y="332" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="11.5" fill="#F0EFEB">3. 高密度狀態帳本</text>
  <text x="450" y="350" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="10" fill="#C6C5BF">已訪 + 佇列 + 事實</text>
  <rect x="640" y="278" width="172" height="86" rx="4" fill="#F7F6F2" stroke="#1C1C1A" stroke-width="1.4"/>
  <rect x="654" y="291" width="22" height="22" rx="3" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="1"/>
  <g transform="translate(658, 295) scale(0.58)" stroke="#1C1C1A" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></g>
  <text x="654" y="332" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="11.5" fill="#1C1C1A">4. 推進下一前沿</text>
  <text x="654" y="350" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="10" fill="#6A6963">接續執行 -> 完成</text>
  <line x1="198" y1="321" x2="228" y2="321" stroke="#1C1C1A" stroke-width="1.6" marker-end="url(#arr-dark)"/>
  <line x1="402" y1="321" x2="432" y2="321" stroke="#1C1C1A" stroke-width="1.6" marker-end="url(#arr-dark)"/>
  <line x1="606" y1="321" x2="636" y2="321" stroke="#1C1C1A" stroke-width="1.6" marker-end="url(#arr-dark)"/>
  <line x1="28" y1="388" x2="812" y2="388" stroke="#D8D7D1" stroke-width="1"/>
  <text x="420" y="410" text-anchor="middle" font-family="DejaVu Sans Mono, Noto Sans Mono CJK TC, monospace" font-size="10" fill="#6A6963">虛線：無界重複探索迴圈  |  實線：確定性向前推進</text>
</svg>
<figcaption>圖 01：失真壓縮死亡螺旋（上）與高密度狀態壓縮（下）的執行軌跡對比。</figcaption>
</figure>

<div class="dac-kicker"><svg class="dac-ico" aria-hidden="true"><use href="#dac-i-repeat"></use></svg><span>互動實驗室 // INTERACTIVE COMPACTION SIMULATOR</span></div>

## 親手模擬：為什麼低密度摘要必然陷入死亡螺旋？

在下面的互動實驗室中，你可以切換 **「失真敘事壓縮」** 與 **「高密度狀態壓縮」** 兩種模式，並逐輪推進檔案系統清點任務。觀察每一次觸發上下文上限後，殘留的狀態究竟能否讓 Agent 繼續向前推進，還是迫使它重複掃描同一個目錄。

<section class="dac-lab" data-dac-lab data-lang="zh-hant"></section>
<script defer src="/js/dense-compaction-demo.js"></script>

<div class="dac-kicker"><svg class="dac-ico" aria-hidden="true"><use href="#dac-i-layers"></use></svg><span>核心原則 // HIGH-SIGNAL DENSITY</span></div>

## 壓縮的核心要求：保留「緻密的有效資訊」

正如 Anthropic 在 *Effective Context Engineering for AI Agents* 中強調的原則：上下文工程的目標不是盡可能塞入更多 Token，而是維持**最小且高訊號（High-signal）的狀態集合**，確保模型在下一輪有最大機率做出正確決策。

換句話說，一次成功的 Compaction 必須產出**可執行的交接封包（Executable Handoff Packet）**，而不是一篇給人類讀的散文感想。要達成這個目標，我們需要將壓縮後的狀態強制結構化為四個互補的槽位（4-Slot Architecture）：

1. **`visited_cursor`（已訪問遊標）**：精確記錄已完成盤點的路徑、檔案數量與時間戳或內容雜湊。規則只有一條：**凡是在此清單內的子樹，下一輪嚴禁重複掃描。**
2. **`verified_findings`（已驗證發現）**：只保存從工具輸出中萃取出的「高密度事實」（例如資料表結構、PII 欄位分布、敏感金鑰位置與統計計數），徹底丟棄原始的 `stdout` 噪音與重複的列表字串。
3. **`remaining_frontier`（剩餘前沿佇列）**：明確列出尚未掃描的目錄路徑與優先順序，並綁定單輪探索的深度或批次上限，讓下一個上下文視窗一啟動就知道「該從哪一個具體節點接著做」。
4. **`circuit_breaker`（迴圈斷路器）**：由執行框架（Harness）在上下文之外獨立維護的防護護欄——追蹤工具呼叫的參數簽章（Tool-call Signature）重複次數與總壓縮次數上限，一旦發現 Agent 連續針對相同路徑發出重複請求，立即強制注入糾偏指令或安全終止。

<figure class="mfig">
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 440" width="840" height="440">
  <defs>
    <marker id="arr-down" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 1 2 L 8 5 L 1 8" fill="none" stroke="#1C1C1A" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
    </marker>
  </defs>
  <rect width="840" height="440" fill="#F0EFEB"/>
  <rect x="12" y="12" width="816" height="416" rx="4" fill="none" stroke="#C6C5BF" stroke-width="1"/>
  <text x="28" y="34" font-family="DejaVu Sans Mono, Noto Sans Mono CJK TC, monospace" font-size="10" letter-spacing="1.2" fill="#6A6963">FIG 02 // 四槽位高密度壓縮架構 (4-SLOT ARCHITECTURE)</text>
  <line x1="28" y1="44" x2="812" y2="44" stroke="#D8D7D1" stroke-width="1"/>
  <rect x="28" y="58" width="380" height="124" rx="4" fill="#F7F6F2" stroke="#1C1C1A" stroke-width="1.2"/>
  <rect x="44" y="74" width="24" height="24" rx="3" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="1"/>
  <g transform="translate(49, 79) scale(0.6)" stroke="#1C1C1A" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></g>
  <text x="78" y="90" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="13" fill="#1C1C1A">1. 已訪問遊標 (Visited Cursor)</text>
  <text x="392" y="89" text-anchor="end" font-family="DejaVu Sans Mono, Noto Sans Mono CJK TC, monospace" font-size="9.5" fill="#6A6963">不可變紀錄</text>
  <line x1="44" y1="108" x2="392" y2="108" stroke="#E0DFD9" stroke-width="1"/>
  <text x="44" y="132" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="11.5" fill="#1C1C1A">精確記錄已掃描路徑、校驗碼與計數</text>
  <text x="44" y="154" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="11" fill="#6A6963">硬性規則：絕不重複掃描已完成的子樹</text>
  <rect x="432" y="58" width="380" height="124" rx="4" fill="#F7F6F2" stroke="#1C1C1A" stroke-width="1.2"/>
  <rect x="448" y="74" width="24" height="24" rx="3" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="1"/>
  <g transform="translate(453, 79) scale(0.6)" stroke="#1C1C1A" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/></g>
  <text x="482" y="90" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="13" fill="#1C1C1A">2. 已驗證發現 (Verified Findings)</text>
  <text x="796" y="89" text-anchor="end" font-family="DejaVu Sans Mono, Noto Sans Mono CJK TC, monospace" font-size="9.5" fill="#6A6963">事實表</text>
  <line x1="448" y1="108" x2="796" y2="108" stroke="#E0DFD9" stroke-width="1"/>
  <text x="448" y="132" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="11.5" fill="#1C1C1A">萃取每個目標的高密度事實與指標</text>
  <text x="448" y="154" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="11" fill="#6A6963">丟棄冗長的原始工具日誌與標準輸出</text>
  <rect x="28" y="198" width="380" height="124" rx="4" fill="#F7F6F2" stroke="#1C1C1A" stroke-width="1.2"/>
  <rect x="44" y="214" width="24" height="24" rx="3" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="1"/>
  <g transform="translate(49, 219) scale(0.6)" stroke="#1C1C1A" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><line x1="10" x2="21" y1="6" y2="6"/><line x1="10" x2="21" y1="12" y2="12"/><line x1="10" x2="21" y1="18" y2="18"/><path d="M4 6h1v4"/><path d="M4 10h2"/><path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1"/></g>
  <text x="78" y="230" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="13" fill="#1C1C1A">3. 剩餘前沿佇列 (Remaining Frontier)</text>
  <text x="392" y="229" text-anchor="end" font-family="DejaVu Sans Mono, Noto Sans Mono CJK TC, monospace" font-size="9.5" fill="#6A6963">待辦佇列</text>
  <line x1="44" y1="248" x2="392" y2="248" stroke="#E0DFD9" stroke-width="1"/>
  <text x="44" y="272" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="11.5" fill="#1C1C1A">依序排列的未掃描目標路徑清單</text>
  <text x="44" y="294" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="11" fill="#6A6963">明確設定探索深度與單輪 Token 預算上限</text>
  <rect x="432" y="198" width="380" height="124" rx="4" fill="#F7F6F2" stroke="#1C1C1A" stroke-width="1.2"/>
  <rect x="448" y="214" width="24" height="24" rx="3" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="1"/>
  <g transform="translate(453, 219) scale(0.6)" stroke="#1C1C1A" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/></g>
  <text x="482" y="230" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="13" fill="#1C1C1A">4. 迴圈斷路器 (Loop Circuit Breaker)</text>
  <text x="796" y="229" text-anchor="end" font-family="DejaVu Sans Mono, Noto Sans Mono CJK TC, monospace" font-size="9.5" fill="#6A6963">防護護欄</text>
  <line x1="448" y1="248" x2="796" y2="248" stroke="#E0DFD9" stroke-width="1"/>
  <text x="448" y="272" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="11.5" fill="#1C1C1A">偵測重複的工具呼叫參數與簽章</text>
  <text x="448" y="294" font-family="DejaVu Sans, Noto Sans CJK TC, Noto Sans CJK SC, sans-serif" font-size="11" fill="#6A6963">強制設定最大壓縮次數上限，阻斷失控迴圈</text>
  <line x1="218" y1="322" x2="218" y2="354" stroke="#1C1C1A" stroke-width="1.5" marker-end="url(#arr-down)"/>
  <line x1="622" y1="322" x2="622" y2="354" stroke="#1C1C1A" stroke-width="1.5" marker-end="url(#arr-down)"/>
  <rect x="28" y="358" width="784" height="52" rx="4" fill="#1C1C1A"/>
  <text x="420" y="389" text-anchor="middle" font-family="DejaVu Sans Mono, Noto Sans Mono CJK TC, monospace" font-size="12" fill="#F0EFEB">下一輪上下文 = 高密度狀態封包 (&lt;=15% 視窗) + 當前活躍任務</text>
</svg>
<figcaption>圖 02：四槽位高密度壓縮架構——將壓縮產物從模糊散文升級為確定性交接封包。</figcaption>
</figure>

<div class="dac-kicker"><svg class="dac-ico" aria-hidden="true"><use href="#dac-i-database"></use></svg><span>可落地的封包規格 // DENSE STATE PACKET</span></div>

## 可落地的高密度狀態封包（Dense State Packet）

以下是一個可直接放進 Agent Runtime 的 TypeScript 介面與實際序列化範例。請注意它的體積控制：即使面對上千個檔案的資料清點，這份交接封包也只佔用不到 15% 的上下文視窗，卻能百分之百消除失憶與重複探索：

```typescript
export interface DenseStatePacket {
  task_id: string;
  compaction_round: number;
  visited_cursor: {
    completed_paths: string[];
    files_inventoried: number;
    last_checksum: string;
  };
  verified_findings: Array<{
    path: string;
    category: "pii" | "config" | "dataset" | "artifact";
    summary: string;
    record_count?: number;
  }>;
  remaining_frontier: {
    queue: string[];
    batch_limit: number;
    max_depth: number;
  };
  circuit_breaker: {
    max_compactions: number;
    repeated_call_threshold: number;
    blocked_signatures: string[];
  };
}
```

在實際壓縮觸發點（例如上下文使用率達到 `75%`，而不是等到 `99%` 才緊急截斷），系統會將上述結構序列化為高密度狀態封包並置頂於新視窗中：

```json
{
  "task_id": "inventory-audit-20261201",
  "compaction_round": 2,
  "visited_cursor": {
    "completed_paths": ["/data/raw/2025", "/data/raw/2026-q1", "/data/configs"],
    "files_inventoried": 418,
    "last_checksum": "sha256:9f4c2a"
  },
  "verified_findings": [
    {
      "path": "/data/raw/2026-q1/users.parquet",
      "category": "pii",
      "summary": "包含 email 與 phone_hash 欄位，已脫敏儲存",
      "record_count": 124500
    },
    {
      "path": "/data/configs/pipeline.yaml",
      "category": "config",
      "summary": "定義 3 組 S3 匯出路徑，無硬編碼憑證"
    }
  ],
  "remaining_frontier": {
    "queue": ["/data/raw/2026-q2", "/data/exports/staging", "/data/logs/archive"],
    "batch_limit": 25,
    "max_depth": 3
  },
  "circuit_breaker": {
    "max_compactions": 8,
    "repeated_call_threshold": 2,
    "blocked_signatures": ["list_dir:/data/raw/2025"]
  }
}
```

<div class="dac-kicker"><svg class="dac-ico" aria-hidden="true"><use href="#dac-i-compass"></use></svg><span>我的實戰解法 // CUMULATIVE SUMMARY + HISTORY SEARCH</span></div>

## 我實際採用的解法：可累積的緻密 Summary + 對話歷史檢索工具

理解問題本質之後，我在生產環境中真正用來終結死亡螺旋的，並不是單靠更長的提示詞或更大的 Context Window，而是一套**「雙層記憶協作」**機制：

- **第一層：緻密且可累積的 Summary（Cumulative Dense Summary）**：每一次 Compaction 都不是把舊摘要整份重寫或稀釋，而是將本輪新盤點出的路徑、計數與關鍵發現**增量合併（Merge / Accumulate）**到先前已累積的結果上。這樣無論壓縮發生幾輪，前面做過的工作成果都會被完整繼承、只增不減。
- **第二層：可搜索自己對話歷史的 Tool（讓 Agent「自己找回自己」）**：為了讓 Summary 保持極度緻密，細碎的原始對話與工具輸出必須移出主視窗並持久化保存。但當 Agent 做到一半需要回頭確認「前面第幾輪到底查到哪個欄位？」或「為什麼當時跳過某個目錄？」時，我額外給 Agent 一支專門檢索自身對話歷史的 Tool（例如 `search_conversation_history`）。Agent 不需要再重新掃描整個檔案系統，而是**主動搜尋自己的歷史紀錄找回先前上下文**，把遺漏的線索補齊後，繼續累積進當前的工作結果。
- **兩者如何協作**：緻密可累積的 Summary 負責維持「不重工、向前推進」的主幹線；對話歷史檢索 Tool 則作為「隨選召回（On-demand Recall）」的安全網，讓 Agent 既省下大量 Token，又不會因為壓縮而失去對細節的掌握。

```json
{
  "tool": "search_conversation_history",
  "description": "依關鍵字或查詢條件檢索已移出主視窗的歷史對話與工具輸出，無需重新載入完整原始逐字稿。",
  "arguments": {
    "query": "users.parquet OR phone_hash",
    "turn_range": [1, 24],
    "include_tool_outputs": true,
    "limit": 5
  }
}
```

<div class="dac-kicker"><svg class="dac-ico" aria-hidden="true"><use href="#dac-i-shield-check"></use></svg><span>工程落地清單 // IMPLEMENTATION CHECKLIST</span></div>

## 防止無效壓縮死亡螺旋的四條工程鐵律

1. **提早觸發主動壓縮，並只保留高密度交接封包**：不要等到上下文塞滿 `95%+` 才被動裁剪。把閾值設在 `70%–75%`，預留足夠的空間讓壓縮器完整萃取 `visited_cursor` 與 `remaining_frontier`。
2. **將狀態帳本外移至 Harness，而非完全託付給模型記憶**：`visited_cursor` 與 `remaining_frontier` 應該由外層執行框架在每次工具呼叫成功後自動更新，模型只需要專注在「讀取當前前沿並產出新發現」，從根本上杜絕模型在摘要時漏寫路徑。
3. **對所有工具呼叫實施簽章去重與斷路器**：在執行工具前計算 `(tool_name, normalized_args)` 的雜湊。如果同一個參數組合在沒有檔案寫入事件的情況下被連續呼叫兩次以上，Harness 應直接攔截並回傳結構化提示：「*該路徑已於第 N 輪清點完畢，請改從 `remaining_frontier.queue[0]` 繼續。*」
4. **把「有界批次」寫進系統預設契約**：面對「完整清點」、「全面掃描」這類無界提示詞（Unbounded Prompts），工具層必須強制分頁與深度限制，讓單輪上下文永遠保持在可控的消化能力之內。

<div class="dac-callout"><strong>給所有 Agent 開發者的提醒：</strong>當你下次在紅隊測試裡看到 Agent 表現得很「勤奮」時，先別急著讚嘆它的自主性——打開 Token 追蹤器看看它是不是正卡在「上下文塞滿 → 無效壓縮」的死亡螺旋裡原地踏步。唯有讓每一次壓縮都承載緻密、可驗證且可推進的狀態，長程 AI Agent 才算真正具備工程可靠性。</div>

<p class="mfig-source-note"><span class="mfig-source-label">參考來源與延伸閱讀</span> <a href="https://www.anthropic.com/research/effective-context-engineering-for-ai-agents" target="_blank" rel="noopener noreferrer">Effective Context Engineering for AI Agents</a>（Anthropic）· <a href="https://lucide.dev/" target="_blank" rel="noopener noreferrer">Lucide Icons</a></p>
