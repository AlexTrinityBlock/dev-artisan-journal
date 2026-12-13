---
title: "4 大 Agent 記憶系統元素：RAG 直覺、SQL 有序查詢、Graph 關聯與 Line 線性歷史"
description: "一篇關於 AI Agent 記憶系統的實戰領悟短文：結合 RAG 直覺（Embedding + BM25）、唯讀 SQL 有序查詢、Graph 關聯追蹤與 Line 線性時間歷史檢索，四者混合使用，表現穩定不失手。"
pubDate: 2026-11-30T11:22:58+01:00
category: "AI"
tags: ["AI Agents", "Memory", "RAG", "SQL", "Knowledge Graph"]
keywords: ["AI Agent 記憶架構", "Hybrid RAG", "BM25 與向量檢索", "GraphRAG", "知識圖譜", "Context Engineering", "Agentic AI", "Agent 系統架構", "AI 工程師", "Production AI"]
featured: false
author: "Alex.Hsiao"
readTime: "4 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "深色單色編輯風格封面：4 大 Agent 記憶元素（RAG 直覺、SQL 有序查詢、Graph 關聯、Line 歷史）"
---

# 4 大 Agent 記憶系統元素：RAG 直覺、SQL 有序查詢、Graph 關聯與 Line 線性歷史

很多團隊一開始做 AI Agent 記憶系統時，習慣把所有資料都丟進向量資料庫，指望單靠一套 RAG 就能解決所有上下文檢索問題。但在真實上線環境跑過一輪就會發現：**只靠向量相似度，Agent 常常「感覺對、事實錯」**——它能撈出語氣相近的筆記，卻算不準上個月的訂單總數、追蹤不到跨服務的因果依賴，也搞不清楚兩段對話哪一段先發生。

這是我對 Agent 記憶系統的一個實戰領悟：把記憶拆成**四種互補元素**——**RAG**、**SQL**、**Graph** 與 **Line**，各司其職、混合使用，整體表現通常都不會太差。

<figure class="mfig">
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 420" width="840" height="420" aria-label="AGENT 記憶系統的 4 大核心元素">
  <rect width="840" height="420" fill="#F0EFEB"/>
  <text x="32" y="38" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="16" font-weight="700" fill="#1C1C1A" letter-spacing="0.4">AGENT 記憶系統的 4 大核心元素</text>
  <text x="32" y="58" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="11.5" fill="#6A6963">結合模糊直覺、結構化 SQL、圖譜關聯追蹤與線性時間軸檢索</text>
  <line x1="32" y1="72" x2="808" y2="72" stroke="#DEDDD6" stroke-width="1"/>
  <g>
    <rect x="32" y="86" width="376" height="124" rx="4" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="1"/>
    <text x="50" y="110" font-family="DejaVu Sans Mono, Noto Sans Mono CJK TC, monospace" font-size="10.5" font-weight="700" fill="#6A6963">01 · RAG（直覺）</text>
    <circle cx="372" cy="102" r="2.2" fill="#1C1C1A"/>
    <circle cx="381" cy="106" r="1.8" fill="#4A4944"/>
    <circle cx="376" cy="113" r="2.2" fill="#1C1C1A"/>
    <circle cx="387" cy="112" r="1.5" fill="#8F8E88"/>
    <circle cx="366" cy="110" r="1.5" fill="#8F8E88"/>
    <text x="50" y="132" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="13" font-weight="700" fill="#1C1C1A">Embedding + BM25 混合檢索</text>
    <line x1="50" y1="144" x2="390" y2="144" stroke="#D8D7D1" stroke-width="1"/>
    <text x="50" y="166" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="11" fill="#4A4944">透過模糊語意與關鍵字召回，快速找出相似</text>
    <text x="50" y="184" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="11" fill="#4A4944">的文件、筆記與非結構化脈絡。</text>
  </g>
  <g>
    <rect x="432" y="86" width="376" height="124" rx="4" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="1"/>
    <text x="450" y="110" font-family="DejaVu Sans Mono, Noto Sans Mono CJK TC, monospace" font-size="10.5" font-weight="700" fill="#6A6963">02 · SQL（有序查詢）</text>
    <rect x="766" y="99" width="22" height="16" fill="none" stroke="#4A4944" stroke-width="1.2"/>
    <line x1="766" y1="104" x2="788" y2="104" stroke="#4A4944" stroke-width="1"/>
    <line x1="773" y1="99" x2="773" y2="115" stroke="#4A4944" stroke-width="1"/>
    <line x1="781" y1="99" x2="781" y2="115" stroke="#4A4944" stroke-width="1"/>
    <text x="450" y="132" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="13" font-weight="700" fill="#1C1C1A">權限控管的唯讀結構化查詢</text>
    <line x1="450" y1="144" x2="790" y2="144" stroke="#D8D7D1" stroke-width="1"/>
    <text x="450" y="166" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="11" fill="#4A4944">對關聯式資料庫與資料倉儲執行精確的聚</text>
    <text x="450" y="184" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="11" fill="#4A4944">合、篩選與關聯查詢。</text>
  </g>
  <g>
    <rect x="32" y="224" width="376" height="124" rx="4" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="1"/>
    <text x="50" y="248" font-family="DejaVu Sans Mono, Noto Sans Mono CJK TC, monospace" font-size="10.5" font-weight="700" fill="#6A6963">03 · GRAPH（關聯追蹤）</text>
    <line x1="368" y1="242" x2="380" y2="237" stroke="#4A4944" stroke-width="1.2"/>
    <line x1="380" y1="237" x2="387" y2="249" stroke="#4A4944" stroke-width="1.2"/>
    <line x1="368" y1="242" x2="387" y2="249" stroke="#4A4944" stroke-width="1.2"/>
    <circle cx="368" cy="242" r="2.4" fill="#1C1C1A"/>
    <circle cx="380" cy="237" r="2.4" fill="#1C1C1A"/>
    <circle cx="387" cy="249" r="2.4" fill="#1C1C1A"/>
    <text x="50" y="270" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="13" font-weight="700" fill="#1C1C1A">實體與記憶邊緣遍歷</text>
    <line x1="50" y1="282" x2="390" y2="282" stroke="#D8D7D1" stroke-width="1"/>
    <text x="50" y="304" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="11" fill="#4A4944">沿著因果鏈、相依關係與記憶之間的關聯</text>
    <text x="50" y="322" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="11" fill="#4A4944">脈絡進行索引與追蹤。</text>
  </g>
  <g>
    <rect x="432" y="224" width="376" height="124" rx="4" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="1"/>
    <text x="450" y="248" font-family="DejaVu Sans Mono, Noto Sans Mono CJK TC, monospace" font-size="10.5" font-weight="700" fill="#6A6963">04 · LINE（線性歷史）</text>
    <line x1="764" y1="244" x2="788" y2="244" stroke="#4A4944" stroke-width="1.2"/>
    <circle cx="766" cy="244" r="2.2" fill="#8F8E88"/>
    <circle cx="776" cy="244" r="2.2" fill="#4A4944"/>
    <circle cx="786" cy="244" r="2.5" fill="#1C1C1A"/>
    <text x="450" y="270" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="13" font-weight="700" fill="#1C1C1A">時間前後順序索引</text>
    <line x1="450" y1="282" x2="790" y2="282" stroke="#D8D7D1" stroke-width="1"/>
    <text x="450" y="304" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="11" fill="#4A4944">依時間軸檢索事件前後順序、近期對話回合</text>
    <text x="450" y="322" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="11" fill="#4A4944">與狀態演變歷程。</text>
  </g>
  <rect x="32" y="364" width="776" height="38" rx="4" fill="#1C1C1A"/>
  <text x="420" y="387" text-anchor="middle" font-family="DejaVu Sans Mono, Noto Sans Mono CJK TC, monospace" font-size="11" font-weight="700" fill="#F0EFEB">混合式 AGENT 記憶路由器 — 將 4 種檢索訊號組合成單一可靠上下文</text>
</svg>
<figcaption>圖 01｜Agent 記憶系統的四大互補元素：RAG 負責直覺模糊召回、SQL 負責有序結構化查詢、Graph 負責關聯脈絡追蹤、Line 負責時間線性歷史。</figcaption>
</figure>

## 1. RAG — 直覺（Embedding + BM25）

透過 **Embedding + BM25** 的混合檢索，Agent 能像人類憑直覺聯想一樣，在大量非結構化文件、會議筆記、事後檢討（Postmortem）或對話碎片中，進行**模糊語意與精準關鍵字**的雙重搜索。

- **Embedding** 抓住「意思相近但用詞不同」的脈絡。
- **BM25** 死死咬住錯誤碼、專有名詞、ID 等精確字面線索。

它解決的是「大概在哪裡、有沒有類似經驗」的問題，但絕不該拿它來替代精確事實查詢。

## 2. SQL — 有序查詢與分析

透過**權限控管的唯讀 SQL（Read-Only + RBAC）**，讓 Agent 直接查詢結構化資料庫與資料倉儲，執行精準的過濾、排序、關聯（Join）與聚合運算（`COUNT`、`SUM`、`AVG`）。

當問題牽涉到「Order #8421 目前狀態為何」、「過去 7 天失敗率最高的服務是哪一個」這類有序事實時，與其把表格硬塞進向量庫切塊，不如讓 Agent 用唯讀 SQL 直接拿回零幻覺的第一手證據。

## 3. Graph — 關聯追蹤

知識與事件之間往往存在顯性或隱性的因果與依賴關係。**Graph（知識圖譜）**讓 Agent 可以沿著節點與邊（Edge）的脈絡，從單一線索一路追蹤到關聯記憶。

例如從一筆失敗訂單出發，順藤摸瓜找到對應的微服務、該服務剛發布的版本、甚至連帶影響的下游佇列。這種**多跳（Multi-hop）關聯追蹤**，是單純平面文件切塊很難穩定還原的。

## 4. Line — 線性歷史檢索

很多 bug 與決策問題的答案，不在「相似內容」裡，而在**時間前後順序**裡。**Line（線性時間軸）**讓 Agent 可以依照時間戳記前後索引記憶，清楚看見「某個動作之前發生了什麼、之後又引發了什麼」。

無論是追查最近幾輪對話的狀態演變，還是還原事故發生前後的操作時序，線性歷史都能補上其他三者缺乏的時間維度。

## 四合一混合檢索實戰

當一個真實問題進來時，這四種記憶元素並不是互斥的選項，而是同時派上場的協作訊號：RAG 提供經驗直覺、SQL 查出確切紀錄、Graph 串起因果關聯、Line 排好時間前後，最後收斂進同一個有憑有據的 Context Window。

<figure class="mfig">
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 340" width="840" height="340" aria-label="混合記憶查詢如何平行分流與匯聚">
  <rect width="840" height="340" fill="#F0EFEB"/>
  <text x="32" y="36" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="16" font-weight="700" fill="#1C1C1A" letter-spacing="0.4">混合記憶查詢如何平行分流與匯聚</text>
  <text x="32" y="56" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="11.5" fill="#6A6963">範例：「為什麼週二部署後，訂單 #8421 會失敗？」</text>
  <line x1="32" y1="68" x2="808" y2="68" stroke="#DEDDD6" stroke-width="1"/>
  <rect x="32" y="132" width="140" height="136" rx="4" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1.2"/>
  <text x="102" y="172" text-anchor="middle" font-family="DejaVu Sans Mono, Noto Sans Mono CJK TC, monospace" font-size="10.5" font-weight="700" fill="#1C1C1A">AGENT 查詢</text>
  <line x1="50" y1="184" x2="154" y2="184" stroke="#C6C5BF" stroke-width="1"/>
  <text x="102" y="205" text-anchor="middle" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="10.5" fill="#4A4944">「為什麼週二部署</text>
  <text x="102" y="221" text-anchor="middle" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="10.5" fill="#4A4944">後，訂單 #8421</text>
  <text x="102" y="237" text-anchor="middle" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="10.5" fill="#4A4944">會失敗？」</text>
  <path d="M 172 200 C 195 200, 195 108, 218 108" fill="none" stroke="#6A6963" stroke-width="1.2"/>
  <path d="M 172 200 C 195 200, 195 168, 218 168" fill="none" stroke="#6A6963" stroke-width="1.2"/>
  <path d="M 172 200 C 195 200, 195 228, 218 228" fill="none" stroke="#6A6963" stroke-width="1.2"/>
  <path d="M 172 200 C 195 200, 195 288, 218 288" fill="none" stroke="#6A6963" stroke-width="1.2"/>
  <circle cx="218" cy="108" r="2.5" fill="#1C1C1A"/>
  <circle cx="218" cy="168" r="2.5" fill="#1C1C1A"/>
  <circle cx="218" cy="228" r="2.5" fill="#1C1C1A"/>
  <circle cx="218" cy="288" r="2.5" fill="#1C1C1A"/>
  <rect x="218" y="84" width="412" height="48" rx="4" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="1"/>
  <rect x="228" y="95" width="76" height="26" rx="3" fill="#D8D7D1"/>
  <text x="266" y="112" text-anchor="middle" font-family="DejaVu Sans Mono, Noto Sans Mono CJK TC, monospace" font-size="10" font-weight="700" fill="#1C1C1A">01 RAG</text>
  <text x="316" y="112" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="11" fill="#1C1C1A">相似歷史故障復盤（逾時與重試紀錄）</text>
  <rect x="218" y="144" width="412" height="48" rx="4" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="1"/>
  <rect x="228" y="155" width="76" height="26" rx="3" fill="#D8D7D1"/>
  <text x="266" y="172" text-anchor="middle" font-family="DejaVu Sans Mono, Noto Sans Mono CJK TC, monospace" font-size="10" font-weight="700" fill="#1C1C1A">02 SQL</text>
  <text x="316" y="172" font-family="DejaVu Sans Mono, Noto Sans Mono CJK TC, monospace" font-size="10" fill="#1C1C1A">SELECT status, err_code WHERE order_id=8421</text>
  <rect x="218" y="204" width="412" height="48" rx="4" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="1"/>
  <rect x="228" y="215" width="76" height="26" rx="3" fill="#D8D7D1"/>
  <text x="266" y="232" text-anchor="middle" font-family="DejaVu Sans Mono, Noto Sans Mono CJK TC, monospace" font-size="10" font-weight="700" fill="#1C1C1A">03 GRAPH</text>
  <text x="316" y="232" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="11" fill="#1C1C1A">訂單 #8421 → 服務 B → 部署版本 v2.4</text>
  <rect x="218" y="264" width="412" height="48" rx="4" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="1"/>
  <rect x="228" y="275" width="76" height="26" rx="3" fill="#D8D7D1"/>
  <text x="266" y="292" text-anchor="middle" font-family="DejaVu Sans Mono, Noto Sans Mono CJK TC, monospace" font-size="10" font-weight="700" fill="#1C1C1A">04 LINE</text>
  <text x="316" y="292" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="11" fill="#1C1C1A">14:02 設定變更 → 14:05 請求逾時</text>
  <path d="M 630 108 C 653 108, 653 200, 676 200" fill="none" stroke="#1C1C1A" stroke-width="1.2"/>
  <path d="M 630 168 C 653 168, 653 200, 676 200" fill="none" stroke="#1C1C1A" stroke-width="1.2"/>
  <path d="M 630 228 C 653 228, 653 200, 676 200" fill="none" stroke="#1C1C1A" stroke-width="1.2"/>
  <path d="M 630 288 C 653 288, 653 200, 676 200" fill="none" stroke="#1C1C1A" stroke-width="1.2"/>
  <rect x="676" y="132" width="132" height="136" rx="4" fill="#1C1C1A"/>
  <text x="742" y="176" text-anchor="middle" font-family="DejaVu Sans Mono, Noto Sans Mono CJK TC, monospace" font-size="11" font-weight="700" fill="#F0EFEB">有據可查的回答</text>
  <line x1="694" y1="196" x2="790" y2="196" stroke="#4A4944" stroke-width="1"/>
  <text x="742" y="218" text-anchor="middle" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="10" fill="#C6C5BF">根本原因 +</text>
  <text x="742" y="233" text-anchor="middle" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="10" fill="#C6C5BF">SQL 實證 +</text>
  <text x="742" y="248" text-anchor="middle" font-family="DejaVu Sans, Noto Sans CJK TC, sans-serif" font-size="10" fill="#C6C5BF">精確時間線</text>
</svg>
<figcaption>圖 02｜混合記憶路由實例：單一查詢同步扇出至 RAG、SQL、Graph 與 Line，再彙整成可驗證的最終回答。</figcaption>
</figure>

你可以用下方的互動模擬器切換不同查詢場景，實際看看關閉其中幾種元素時，Agent 會遺漏哪些關鍵脈絡：

<div class="am4-lab" data-am4-lab data-lang="zh-hant"></div>
<script defer src="/js/agent-memory-demo.js"></script>

**結論很單純**：這 4 種記憶元素混合使用，根據實戰經驗，表現通常都不會太差——因為它們彼此補齊了盲點。
