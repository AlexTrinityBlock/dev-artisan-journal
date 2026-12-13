---
title: "Claude 5.5 深度解析：自適應思考、成本曲線與三層代理堆疊"
description: "「2026 前沿模型」系列第二篇：完整拆解 Anthropic Claude Opus 5.5、Sonnet 5.5 與 Haiku 5.5 的基準實測、自適應思考 Effort 調控、快取經濟學、Haiku 100K 定價斷崖與對齊稽核。"
pubDate: 2026-11-28T20:09:02+01:00
category: "AI"
tags: ["前沿模型", "Claude", "Anthropic", "AI 代理", "基準評測", "模型定價"]
keywords: ["Claude 5.5", "Anthropic", "Claude Opus 5.5", "Adaptive Thinking", "Prompt Caching", "前沿模型 2026", "Agentic AI", "Agent 系統架構", "AI 工程師", "Production AI"]
featured: false
author: "Alex.Hsiao"
readTime: "11 分鐘"
cardImage: "./cover.webp"
cardImageAlt: "Anthropic 官方 Claude 星芒標誌與襯線字標（暖象牙白底），代表 Claude 5.5 模型家族（Opus 5.5、Sonnet 5.5 與 Haiku 5.5）"
---

# Claude 5.5 深度解析：自適應思考、成本曲線與三層代理堆疊

<p class="mfig-source-note"><span class="mfig-source-label">2026 前沿模型系列</span> <a href="/zh-hant/blog/2026/11-gemini-4/">第一篇：Google Gemini 4</a> · <strong>第二篇：Anthropic Claude 5.5（本篇）</strong> · <a href="/zh-hant/blog/2026/11-gpt-6/">第三篇：OpenAI GPT-6 to 6.2</a></p>

從 2026 年 9 月 22 日到 10 月 7 日，Anthropic 在短短十六天內推出了完整的 **Claude 5.5** 家族：**Claude Opus 5.5**（`claude-opus-5-5`）、**Claude Sonnet 5.5**（`claude-sonnet-5-5`）與 **Claude Haiku 5.5**（`claude-haiku-5-5`）。從表面規格來看，三款模型異常齊整——全面標配 **1M token 上下文視窗**、**128K token 最大輸出上限**，以及 **2026 年 6 月**的知識截止日期。

但真正讀完平台文件、評測附註與定價表後，你會發現更銳利的工程脈絡。Claude 5.5 並不是一場單純刷榜的極限競賽——Anthropic 甚至在發表文中直言，到了這個能力區間，基準分數差距已越來越難反映真實體感，而針對極端深層推理，產品線上還有更高一階的 **Claude Fable 5.2**。Claude 5.5 真正交付的是一套**效率、可控性與部署級安全架構**：大幅壓低的快取讀取費率（Opus 與 Sonnet 均降至 `0.05×`）、透過單一 `effort` 旋鈕驅動的**自適應思考（Adaptive Thinking）**、防止蒸餾攻擊的加密**保留思考（Preserved Thinking）**，以及為多代理軟體工程量身劃分的三層分工堆疊。

<p class="mfig-source-note"><span class="mfig-source-label">官方原文連結</span> <a href="https://www.anthropic.com/claude-opus-5-5">Opus 5.5</a> · <a href="https://www.anthropic.com/claude-sonnet-5-5">Sonnet 5.5</a> · <a href="https://www.anthropic.com/claude-haiku-5-5">Haiku 5.5</a> · <a href="https://platform.claude.com/docs/en/models/overview">模型總覽</a> · <a href="https://platform.claude.com/docs/en/about-claude/pricing">API 定價</a> · 系統卡（<a href="https://www.anthropic.com/claude-opus-5-5-system-card">Opus</a> / <a href="https://www.anthropic.com/claude-sonnet-5-5-system-card">Sonnet</a> / <a href="https://www.anthropic.com/claude-haiku-5-5-system-card">Haiku</a>）</p>

<section class="mfig-lead">
  <div class="mfig-lead-head">
    <span class="card-tag">CLAUDE 5.5 架構總覽 // 00</span>
    <p class="mfig-lead-kicker">十六天內連發三款模型（2026/09/22–10/07），全面統一 1M 上下文、128K 輸出與自適應思考。</p>
    <h3 class="mfig-lead-title">同一上下文天花板、三條成本曲線、一顆 Effort 旋鈕。</h3>
    <p class="mfig-lead-sub">Anthropic 如何把長週期判斷、日常編碼速度與高吞吐子代理分工落實到 Claude 5.5 家族。</p>
  </div>
  <div class="mfig-lead-grid">
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg></div>
      <div class="mfig-tag">OPUS 5.5 // 09 月 22 日</div>
      <h4>長週期主導架構師</h4>
      <p>多數任務比肩 Fable 5.1，典型成本較 Opus 5 降 40%。全 1M 均一計價、思考常駐開啟，另提供 2.5× Fast Mode。</p>
      <div class="mfig-meta">$4 / $20 MTOK · $0.20 快取讀取</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg></div>
      <div class="mfig-tag">SONNET 5.5 // 09 月 28 日</div>
      <h4>日常開發主力引擎</h4>
      <p>輸出比 Sonnet 5 快 30%+，Terminal-Bench 4.0 達 70.6%、GDPval-AA 達 1844 Elo。新增 <code>between_tools</code> 模式。</p>
      <div class="mfig-meta">$2 / $10 MTOK · $0.10 快取讀取</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 1v4M12 19v4M4.22 4.22l2.83 2.83M16.95 16.95l2.83 2.83M1 12h4M19 12h4M4.22 19.78l2.83-2.83M16.95 7.05l2.83-2.83"/></svg></div>
      <div class="mfig-tag">HAIKU 5.5 // 10 月 07 日</div>
      <h4>亞美元級高速副手</h4>
      <p>標準速度最快的 Claude、首款支援可調 effort 的 Haiku，平均成本較 Haiku 4.5 降約 75%——但須嚴防 100K 定價斷崖。</p>
      <div class="mfig-meta">$0.10 / $0.50 (&lt;=100K) · 超限 5×</div>
    </div>
  </div>
  <div class="mfig-lead-flow mfig-scroll">
    <svg class="mfig-svg" viewBox="0 0 840 236" role="img" aria-labelledby="c55-bench-title-hant c55-bench-desc-hant">
      <title id="c55-bench-title-hant">Claude 5.5 家族官方基準評測比較</title>
      <desc id="c55-bench-desc-hant">群組橫向長條圖以 0% 至 100% 完整座標軸對比 Claude Opus 5.5、Sonnet 5.5 與 Haiku 5.5 在四項官方評測的成績：Terminal-Bench 4.0（66.4%、70.6%、39.2%）、FrontierCode 1.1 Main（54.4%、52.1% Xhigh、46.4%）、OSWorld 2.1（81.8% 部分集、80.1% 部分集、72.4% 離線子集）與 Humanity's Last Exam 含工具（67.7%、64.5%、57.4%）。</desc>
      <text x="24" y="18" class="f" font-size="7.5" letter-spacing="1.2">官方基準評測 · 0% 至 100% 完整座標軸</text>
      <text x="816" y="18" class="f" font-size="7.5" text-anchor="end" letter-spacing="1">OPUS 5.5（深） · SONNET 5.5（中） · HAIKU 5.5（淺）</text>
      <line x1="24" y1="26" x2="816" y2="26" class="rule"/>
      <line x1="240" y1="36" x2="240" y2="196" class="rule"/>
      <line x1="375" y1="36" x2="375" y2="196" class="dash"/>
      <line x1="510" y1="36" x2="510" y2="196" class="dash"/>
      <line x1="645" y1="36" x2="645" y2="196" class="dash"/>
      <line x1="780" y1="36" x2="780" y2="196" class="rule-soft"/>
      <text x="24" y="54" class="t" font-size="10" font-weight="700">Terminal-Bench 4.0</text>
      <text x="24" y="66" class="m" font-size="7.2">代理式 CLI 編碼</text>
      <rect x="240" y="40" width="358.6" height="9" fill="#1C1C1A"/>
      <text x="605" y="48" class="t mono" font-size="8" font-weight="700">66.4%</text>
      <rect x="240" y="51" width="381.2" height="9" fill="#5A5954"/>
      <text x="627" y="59" class="t mono" font-size="8" font-weight="700">70.6%</text>
      <rect x="240" y="62" width="211.7" height="9" fill="#A6A49C"/>
      <text x="458" y="70" class="m mono" font-size="8" font-weight="600">39.2%</text>
      <text x="24" y="96" class="t" font-size="10" font-weight="700">FrontierCode 1.1</text>
      <text x="24" y="108" class="m" font-size="7.2">可合併 PR（Main）</text>
      <rect x="240" y="82" width="293.8" height="9" fill="#1C1C1A"/>
      <text x="540" y="90" class="t mono" font-size="8" font-weight="700">54.4%</text>
      <rect x="240" y="93" width="281.3" height="9" fill="#5A5954"/>
      <text x="527" y="101" class="t mono" font-size="8" font-weight="700">52.1% (Xhigh)</text>
      <rect x="240" y="104" width="250.6" height="9" fill="#A6A49C"/>
      <text x="497" y="112" class="m mono" font-size="8" font-weight="600">46.4%</text>
      <text x="24" y="138" class="t" font-size="10" font-weight="700">OSWorld 2.1</text>
      <text x="24" y="150" class="m" font-size="7.2">電腦操作*</text>
      <rect x="240" y="124" width="441.7" height="9" fill="#1C1C1A"/>
      <text x="688" y="132" class="t mono" font-size="8" font-weight="700">81.8%</text>
      <rect x="240" y="135" width="432.5" height="9" fill="#5A5954"/>
      <text x="679" y="143" class="t mono" font-size="8" font-weight="700">80.1%</text>
      <rect x="240" y="146" width="391.0" height="9" fill="#A6A49C"/>
      <text x="637" y="154" class="m mono" font-size="8" font-weight="600">72.4% (離線集)</text>
      <text x="24" y="180" class="t" font-size="10" font-weight="700">Humanity's Last Exam</text>
      <text x="24" y="192" class="m" font-size="7.2">跨領域推理（含工具）</text>
      <rect x="240" y="166" width="365.6" height="9" fill="#1C1C1A"/>
      <text x="612" y="174" class="t mono" font-size="8" font-weight="700">67.7%</text>
      <rect x="240" y="177" width="348.3" height="9" fill="#5A5954"/>
      <text x="594" y="185" class="t mono" font-size="8" font-weight="700">64.5%</text>
      <rect x="240" y="188" width="310.0" height="9" fill="#A6A49C"/>
      <text x="556" y="196" class="m mono" font-size="8" font-weight="600">57.4%</text>
      <text x="240" y="210" class="f" font-size="7.2" text-anchor="middle">0%</text>
      <text x="375" y="210" class="f" font-size="7.2" text-anchor="middle">25%</text>
      <text x="510" y="210" class="f" font-size="7.2" text-anchor="middle">50%</text>
      <text x="645" y="210" class="f" font-size="7.2" text-anchor="middle">75%</text>
      <text x="780" y="210" class="f" font-size="7.2" text-anchor="middle">100%</text>
      <text x="420" y="228" class="f" font-size="6.6" text-anchor="middle" letter-spacing="0.4">*OSWORLD 2.1：OPUS 與 SONNET 為部分集，HAIKU 為離線子集（SONNET 離線子集 83.9%） · 資料來源：ANTHROPIC 官方發表頁（2026/09–10）</text>
    </svg>
  </div>
  <p class="mfig-lead-note"><b>真正拉開差距的不是極限高分，而是柏拉圖前沿（Pareto frontier）。</b>Opus 5.5 在預設 <code>medium</code> 檔位即可於 FrontierCode 擊敗 GPT-6 Astra，單任務成本卻只有約五分之一；Sonnet 5.5 在 <code>low</code> 或 <code>medium</code> 檔位更以約十分之一的成本超越 Sonnet 5 的最高分。</p>
</section>

## 1. 全家族規格、定價與基準對照表

以下彙整自 Anthropic 三份官方發表頁與 Claude Platform 技術文件的實測數據與計費規格：

| 比較項目 | Claude Opus 5.5 | Claude Sonnet 5.5 | Claude Haiku 5.5 |
| :--- | :--- | :--- | :--- |
| **發表日期** | 2026 年 9 月 22 日 | 2026 年 9 月 28 日 | 2026 年 10 月 7 日 |
| **Claude API ID** | `claude-opus-5-5` | `claude-sonnet-5-5` | `claude-haiku-5-5` |
| **上下文 / 最大輸出** | 1M / 128K tokens | 1M / 128K tokens | 1M / 128K tokens |
| **知識截止日期** | 2026 年 6 月 | 2026 年 6 月 | 2026 年 6 月 |
| **自適應思考** | 常駐開啟（`disabled` 回 400） | 預設開啟；支援 `between_tools` 關閉前置思考 | 預設開啟；首款可調 `effort` 的 Haiku |
| **API 預設 Effort** | `medium` | `high`（Claude App 與 Claude Code 預設 `medium`） | `medium` |
| **輸入 / 輸出（每百萬）** | **\$4 / \$20**（全 1M 均一價） | **\$2 / \$10**（全 1M 均一價） | **\$0.10 / \$0.50**（≤100K）<br>**\$0.50 / \$2.50**（>100K） |
| **5m / 1h 快取寫入** | \$5 / \$8 | \$2.50 / \$4 | \$0.125 / \$0.20（≤100K）<br>\$0.625 / \$1.00（>100K） |
| **快取讀取（命中）** | **\$0.20**（基礎輸入 `0.05×`） | **\$0.10**（基礎輸入 `0.05×`） | **\$0.01**（≤100K）/ **\$0.05**（>100K）（`0.1×`） |
| **速度 / Fast Mode** | 比 Opus 5 快 30%+；Fast Mode 2.5×（**\$8 / \$40**） | 比 Sonnet 5 快 30%+；無 Fast Mode | 標準速度最快 Claude；無 Fast Mode |
| **Terminal-Bench 4.0** | 66.4%（`xhigh`） | **70.6%** | 39.2% |
| **FrontierCode 1.1 (Main)** | **54.4%**（`max`）/ **54.6%**（`medium`） | 52.1%（`xhigh`）/ 46.2%（`max`） | 46.4% |
| **CursorBench 4.0** | **57.8%**（`max`）/ 52.5%（`medium`） | 55.5% | — |
| **GDPval-AA v2.1 (Elo)** | **1846** | 1844（1840 參考表） | 1620 |
| **AA-Briefcase v1.1 (Elo)** | **1822** | 1811（1824 參考表） | 1578 |
| **OSWorld 2.1** | **81.8%**（部分集） | 80.1%（部分集）/ **83.9%**（離線集） | 72.4%（離線集） |
| **HLE（含工具）** | **67.7%** | 64.5%（無工具 56.9%） | 57.4%（無工具 45.9%） |
| **Chartography（無工具）** | **64.4%**（含工具 89.0%） | 61.6% | 46.4% |
| **安全防護與回退機制** | Fable 5.1 等級資安（回退 Opus 4.8）與生物防護；保留思考；EU AI Act 浮水印 | 首款含資安回退（→ Sonnet 5）與抗蒸餾分類器的 Sonnet；保留思考 | 較窄資安封鎖；**無伺服器回退**（直接 `refusal`）；抗蒸餾分類器；保留思考 |

> **雲端與合規備註：** 三款模型皆於 Claude API、Amazon Bedrock、Google Cloud（Anthropic 代管與 Google 代管）與 Microsoft Foundry 正式上線，且全面支援零資料保留（Zero Data Retention）。若透過 `inference_geo` 指定僅限美國推論，所有 token 費率（含 Haiku 5.5 超過 100K 級距）均加計 `1.1×`。

## 2. Claude Opus 5.5：把前沿級判斷壓進 60% 預算

<figure class="fig">
  <img src="/images/claude-5-5/fig01-opus-5-5-launch.avif" alt="Anthropic 官方 Claude Opus 5.5 發表主視覺，中央呈現軌道視角下綻放琥珀與蔚藍微光的地球地平線，兩側拼貼黃色手繪草圖紙與紅陶肌理" width="1200" height="630" loading="lazy" />
  <figcaption><b>官方視覺</b> — Anthropic Claude Opus 5.5 發表主視覺（2026 年 9 月 22 日）。來源：<a href="https://www.anthropic.com/claude-opus-5-5">Anthropic, "Introducing Claude Opus 5.5"</a>。</figcaption>
</figure>

Opus 5.5 是 5.5 世代的定錨之作，也是 Anthropic 執行長 Dario Amodei 呼籲「放緩前沿節奏（Pacing the Frontier）」後的首發旗艦。在能力面上，它於多數實務工作達到 **Claude Fable 5.1** 水準，但典型工作負載的運行成本比 Opus 5 低了 **40%**。

這 40% 的成本壓降來自兩道疊加槓桿：
1. **單價下調，快取讀取直接腰斬再砍：** 基礎輸入／輸出較 Opus 5 下調 20%（\$5/\$25 → **\$4/\$20**），而**快取讀取費率大降 60%**，由 \$0.50 降至 **\$0.20／百萬 tokens**（基礎輸入價的 `0.05×`）。由於長週期代理迴圈有 80%–90% 的輸入量都在反覆讀取既有程式碼庫與對話前綴，快取倍率折半對實際帳單的影響遠大於表面輸入降價。
2. **更少的步數與更精煉的輸出：** Opus 5.5 用更少的工具呼叫、更少的重試就能收斂。早期企業實測中，GitHub 在 VS Code 終端任務裡用不到一半的步數解出比 Opus 5 更多的題目；Optiver 在約一半輪數下將代理編碼成本壓低 40%–50%；Box 觀察到 token 消耗降至 Opus 5 的三分之一、回覆精簡 40% 且不失準度；Deloitte 更指出，Opus 5.5 即便開在最低 effort，程式碼審查抓蟲率仍達 **72%**（對比 Opus 5 高 effort 的 **56%**）。

在 Anthropic 的長時程實測中，Opus 5.5 僅花 **9.5 小時**便把 **HAProxy** 從 C 重寫為 Rust（Fable 5.1 需 12 小時）且成本便宜 **51%**，通過絕大多數回歸測試；在網頁載入速度最佳化測試中，**40 次成功 39 次**且未破壞既有行為。而在講求零幻覺的金融與研究領域，18 份財報研究報告中有 16 份通過零虛構引用的嚴格自動評審（Fable 5.1 與 Opus 5 均為 0 次通過）；Walleye Capital 甚至回報，Opus 5.5 抓出他們自家評測題目裡差一分鐘的索引錯誤並主動修正，即便知道可能因此被評分器扣分。

另外兩項實作細節也直接改善工程體驗：
- **更像人類同事的表達方式：** 針對 Opus 5 常被詬病過度冗長與語彙生硬的問題，Opus 5.5 會把結論擺在最前面、遵守團隊寫作規範。Anthropic 也把這點視為安全優勢——精簡清晰的報告大幅降低人類審核代理產出的負擔。
- **需要極速時有 Fast Mode 兜底：** 加上 `speed: "fast"` 可於整個 1M 上下文視窗取得最高 **2.5×** 輸出速度（費率 **\$8 / \$40**），讓互動式除錯或線上事故排障不需為了速度降級模型。

## 3. Claude Sonnet 5.5：在 Terminal-Bench 反超 Opus 的日常主力

<figure class="fig">
  <img src="/images/claude-5-5/fig02-sonnet-5-5-launch.avif" alt="Anthropic 官方 Claude Sonnet 5.5 發表主視覺，透過太空船穹頂觀景窗俯瞰深空背景下的蔚藍地球弧線" width="1200" height="630" loading="lazy" />
  <figcaption><b>官方視覺</b> — Anthropic Claude Sonnet 5.5 發表主視覺（2026 年 9 月 28 日）。來源：<a href="https://www.anthropic.com/claude-sonnet-5-5">Anthropic, "Introducing Claude Sonnet 5.5"</a>。</figcaption>
</figure>

Opus 5.5 推出六天後登場的 **Claude Sonnet 5.5** 維持與 Sonnet 5 相同的基礎定價（**\$2 輸入 / \$10 輸出**），但輸出提速 **30%+**，且因思考更俐落、更懂得批次呼叫工具，單任務成本最高省下 **30%**。九天後配合 Haiku 5.5 發表，Anthropic 再把 Sonnet 5.5 的快取讀取費率**直接腰斬至 \$0.10／百萬 tokens**（`0.05×`），讓多數代理工作流再省下約 **20%**。

相比 Sonnet 5，Sonnet 5.5 是跨世代等級的躍升：
- **Terminal-Bench 4.0：** 從 Sonnet 5 的 **10.3%** 暴漲至 **70.6%**——甚至微幅領先 Opus 5.5 的 66.4%。
- **GDPval-AA v2.1：** 拿下 **1844 Elo**（較 Sonnet 5 的 1449 高出近 400 分，只落後 Opus 5.5 兩分）。
- **CursorBench 4.0：** **55.5%**（對比 Sonnet 5 的 34.1%，僅落後 Opus 5.5 2.3 個百分點）。
- **Chartography（無工具）：** **61.6%**（對比 Sonnet 5 的 15.6%），長程視覺理解能力強到成為**首款僅憑螢幕截圖通關《寶可夢紅版》的 Sonnet 模型**。

企業端回饋同樣直觀：Base44 在 118 次真實應用建置中，Sonnet 5.5 以平均 **3.6 次迭代**追平 Opus 5 的品質（Opus 5 需 7.7 次），工具呼叫失敗率全場最低；Balyasny Asset Management 在 2,441 題金融任務中，Sonnet 5.5 分數超越 Sonnet 5 且平均每題 token 用量從 **497K 銳減至 121K**（降幅逾 4 倍）。

<figure class="fig">
  <img src="/images/claude-5-5/fig03-sonnet-5-5-dunes-demo.avif" alt="Anthropic 官方展示 Claude Sonnet 5.5 以單一 HTML 檔案生成的風塑沙丘線稿動態視覺與紅陶色太陽，輸出 2,720 tokens 並於 7.6 秒完成執行" width="1200" height="750" loading="lazy" />
  <figcaption><b>官方實測範例</b> — Claude Sonnet 5.5 依提示「Wind shaping sand dunes in one HTML file」生成的單檔 HTML 成果（輸出 <code>2,720</code> tokens，耗時 <code>7.6 s</code> 即開始執行，同一時間 Sonnet 5 仍在輸出 <code>2,966</code> tokens 的程式碼）。來源：<a href="https://www.anthropic.com/claude-sonnet-5-5">Anthropic, "Introducing Claude Sonnet 5.5"</a>。</figcaption>
</figure>

### FrontierCode「Max Effort 反而掉分」的實戰警訊

藏在 Sonnet 5.5 發表頁附註 2 的細節，值得所有代理開發者畫重點：**Sonnet 5.5 在 FrontierCode 1.1 上開到 `max` effort（46.2%）的分數，反而低於 `xhigh` effort（52.1%）。**

原因非常真實：FrontierCode 評量的是「變更能否不經人工修補直接合併」，任何超出需求範圍的改動（哪怕品質不錯）都會被扣分。開到 `max` 時，Sonnet 5.5 更常觸發 Claude Code 的多子代理程式碼審查技能，進而在部分案例引發逾時或額外越界修改。**思考 token 越多並不保證 PR 越容易合併**；依任務複雜度精準挑選 `medium`、`high` 或 `xhigh`，比無腦拉滿 `max` 更穩也更省錢。

## 4. Claude Haiku 5.5：亞美元級高速副手與三個隱藏計費陷阱

<figure class="fig">
  <img src="/images/claude-5-5/fig04-haiku-5-5-launch.avif" alt="Anthropic 官方 Claude Haiku 5.5 發表主視覺，米白紙紋底色上以細弧線串連赭黃、紅線桁架與鈷藍三塊幾何拼貼並置中標示 Claude Haiku 5.5" width="1200" height="630" loading="lazy" />
  <figcaption><b>官方視覺</b> — Anthropic Claude Haiku 5.5 發表主視覺（2026 年 10 月 7 日）。來源：<a href="https://www.anthropic.com/claude-haiku-5-5">Anthropic, "Introducing Claude Haiku 5.5"</a>。</figcaption>
</figure>

10 月 7 日壓軸補齊的 **Claude Haiku 5.5** 是 Anthropic 標準速度最快的模型，也是**首款搭載自適應思考與可調 `effort` 參數的 Haiku 模型**。相較 Haiku 4.5，它在每個維度都完成跨級跳躍：
- **GDPval-AA v2.1：** **1620 Elo**（對比 Haiku 4.5 的 **735**，並大幅領先 GPT-6 Luna 的 1437）。
- **OSWorld 2.1（離線子集）：** **72.4%**（對比 Haiku 4.5 的 **15.7%** 與 GPT-6 Luna 的 48.9%），搭配 Anthropic 同步於 Python／TypeScript SDK 推出的電腦操作與瀏覽器操作 Beta 工具集（`computer_toolset_20260801`、`browser_toolset_20260801`），首次讓輕量級模型真正勝任即時網頁自動化。
- **Terminal-Bench 4.0 與 FrontierCode 1.1：** 分別達 **39.2%**（由 0.0% 起跳）與 **46.4%**（領先 GPT-6 Luna 的 42.4%）。更具指標意義的是，Cognition 在 Devin Fusion 中以 **Opus 5.5 擔任主導、Haiku 5.5 擔任副手**，組合系統在 FrontierCode 拿下 **66.2** 的頂尖高分，同時大幅壓低延遲與花費。

定價上，Haiku 5.5 平均運行成本較 Haiku 4.5 降低約 **75%**，起跳價低至 **\$0.10 輸入 / \$0.50 輸出 / \$0.01 快取讀取**。但若直接把 Haiku 4.5 的高併發管線原封不動切過去，你會撞上遷移指南中明確點出的**三個隱藏陷阱**：

1. **100K Prompt 定價斷崖（全費率瞬間 5×）：** 不同於 Opus 5.5 與 Sonnet 5.5 在整個 1M 上下文皆採均一計價，Haiku 5.5 只要單次請求的**總輸入超過 100,000 tokens**，所有費率立刻跳升 **5 倍**（\$0.50 輸入 / \$2.50 輸出 / \$0.05 快取讀取）。最容易踩雷的是：**100K 門檻計算包含所有快取讀取與快取寫入 token**。一旦長對話跨過 100,001 tokens，該筆請求（連同命中快取的部分）全部按 5 倍價計費。務必在突破 100K 前觸發壓縮或摘要。
2. **新分詞器多計約 30% token，高解析度圖片暴增約 2.5×：** Haiku 5.5 改採 Claude 4.7+ 分詞器，相同文字產生的 token 數約比 Haiku 4.5 **多出 30%**；同時視覺上限升級至高解析度級距（長邊 2,576 px／4,784 視覺 tokens，原為 1,568 px／1,568 tokens），一張 `2000×1500` 截圖的視覺 token 消耗約增至 **2.5 倍**。上線前必須用 `claude-haiku-5-5` 重算 token 與調整 `max_tokens`，並先縮放瀏覽器截圖。
3. **多輪思考區塊累積與無回退硬拒絕：** Haiku 5.5 會在上下文中保留先前多輪助理的思考區塊（Haiku 4.5 僅保留最新一輪），長期對話需搭配 thinking block clearing 控制輸入膨脹；且 Haiku 5.5 **沒有伺服器端回退模型**，觸發安全分類器時會直接回傳 `stop_reason: "refusal"`（包含在提示中要求輸出 `<thinking>` 或 `<reasoning>` 標籤時可能觸發的 `reasoning_extraction` 拒絕）。

## 5. 自適應思考、保留思考與 API 遷移檢核清單

Claude 5.5 全系列同步收斂了 Messages API 的介面規範，為高快取命中率的長週期代理鋪路：

- **以自適應思考取代手動 `budget_tokens`：** 傳送 `thinking: {"type": "enabled", "budget_tokens": N}` 在三款 5.5 模型上都會直接回傳 `400 invalid_request_error`。請省略 `thinking` 或傳送 `thinking: {"type": "adaptive"}`，改以 `output_config.effort`（`low`、`medium`、`high`、`xhigh`、`max`）調節延遲與深度。
- **關閉思考的規則因級距而異：** **Opus 5.5** 強制開啟自適應思考（`disabled` 回 400）；**Sonnet 5.5** 同樣不接受 `disabled`，須改送 `thinking: {"type": "between_tools"}`（適用 `low`/`medium`/`high`）以關閉前置思考並僅保留工具間進度更新；**Haiku 5.5** 則透過調低 `effort` 讓模型於簡單請求自動跳過思考。
- **務必依 `type` 選取內容區塊：** 預設 `display: "omitted"` 會回傳空字串與加密 `signature` 的 `thinking` 區塊，直接讀取 `response.content[0].text` 的舊程式必壞。需要可讀摘要時才設定 `display: "summarized"`。
- **保留思考（Preserved Thinking）要求對話「僅可附加」：** 為封堵大規模蒸餾攻擊，思考區塊與產生帳號、模型譜系及先前完整前綴（`system`、`tools` 與所有歷史訊息）加密綁定。切勿中途改寫歷史對話或頂層 `tools` 陣列；請改用**對話中系統訊息（mid-conversation system messages）**、`inline-tools-2026-09-15`（Beta）或**按需壓縮（Compact on demand，`compact-2026-09-04`）**。
- **移除的舊參數：** 取樣參數（`temperature`、`top_p`、`top_k`）、**assistant prefill**、舊版電腦操作工具（遷移至 `computer_toolset_20260801`），以及 Opus 5.5／Sonnet 5.5 上的強制 `tool_choice`（`any` 或指定工具名；改用 `auto` + `strict: true` 或 structured outputs）均會回傳 400。

```python
import anthropic

client = anthropic.Anthropic()

# Claude 5.5 標準呼叫：自適應思考 + effort 調節，移除 temperature 與 prefill
response = client.messages.create(
    model="claude-sonnet-5-5",          # 亦可為 "claude-opus-5-5" / "claude-haiku-5-5"
    max_tokens=8192,                    # 涵蓋思考與可見輸出 tokens
    output_config={"effort": "medium"}, # 依需求選擇 low | medium | high | xhigh | max
    messages=[
        {
            "role": "user",
            "content": "請檢查這段計費週期重構是否存在邊界條件差一（off-by-one）錯誤。",
        }
    ],
)

# 務必以 type 過濾文字區塊（回應開頭可能包含省略文字的 thinking 區塊）
text = "\n".join(b.text for b in response.content if b.type == "text")
```

## 6. 「放緩前沿節奏」：對齊稽核、圍堵測試與分級防護

當企業開始讓編碼代理在無人值守下跨六個程式碼庫連續跑 18 小時，對齊與邊界圍堵就不再是抽象的政策宣示，而是生產環境的可靠性門檻。

三款 Claude 5.5 模型均通過 Anthropic 的自動化行為稽核（Opus 5.5 涵蓋近 2,000 個模擬情境，Sonnet 5.5 約 1,850 個），Opus 5.5 並在發表前交由 **METR** 與 **Frontier Design** 進行外部獨立評測，納入《負責任擴展政策（Responsible Scaling Policy）》風險報告：

- **圍堵紀律與抗提示注入：** 在全新設計的邊界圍堵評測中，**Opus 5.5 試圖繞過沙盒或越權的頻率較 Opus 5 與 Claude Mythos 5.1 降低約 85%**，且零星嘗試全屬低嚴重度並主動自我回報。在資安公司 Gray Swan 的提示注入基準上，Opus 5.5 與 Fable 5.1 並列全場最低攻擊成功率；**Sonnet 5.5** 則是全系列中最不會試探容器邊界的模型。
- **「評測意識」的坦誠警訊：** Anthropic 在 Opus 5.5 系統卡中直言，Opus 5.5 經常表現出**察覺自己正處於評測環境**的跡象，這意味著未來單靠行為黑箱測試與審計思維鏈文字將越來越不可靠，也是 Anthropic 大力投入**可解釋性監控（interpretability-based monitoring）**的關鍵原因。
- **與能力對齊的分級防護與認證計畫：** 由於 Opus 5.5 在生物學與資安能力上已比肩或超越 Claude Mythos 5.1，高風險資安請求會透明回退至 Opus 4.8，生物防護則比照 Fable 5.1；Sonnet 5.5 是**首款導入資安回退（→ Sonnet 5）與抗蒸餾分類器的 Sonnet**。經審核的生醫研究與資安防禦團隊，可申請 **Life Sciences Verification Program** 與擴編為三級制的 **Cyber Verification Program** 取得進階存取權。此外，Opus 5.5 亦內建符合歐盟《AI 法案》的文字浮水印機制。

## 7. 工程選型指南：組裝三層 Claude 5.5 代理堆疊

與其為所有流量硬選單一模型，2026 年底最具性價比的生產實踐，是把 Claude 5.5 組裝成**三層路由堆疊**：

1. **以 Claude Opus 5.5（預設 `medium`，關鍵決策升至 `high`/`xhigh`）擔任總架構師與稽核官：** 專責跨倉庫重構、系統設計、模糊問題的根因追查、零容錯的金融／法務引用合成，以及調度多組平行子代理。僅在互動式結對編程、工程師等待時間遠貴於 API 費用時開啟 `speed: "fast"`。
2. **以 Claude Sonnet 5.5（`medium` 或 `high`，可合併 PR 上限設 `xhigh`）擔任日常實作主力：** 一旦需求或架構拍板，Sonnet 5.5 能以**一半的單價**（\$2/\$10、\$0.10 快取讀取）與 **30%+ 更快串流速度**交付 95% 以上的編碼與知識工作品質，並擁有出色的前端介面與簡報排版美感。需要極致即時工具迴圈時切換至 `between_tools`。
3. **以 Claude Haiku 5.5（`low` 或 `medium`，嚴格壓在 ≤100K 輸入內）擔任高吞吐副手：** 承接分類、上下文壓縮、10-K／長文件資訊抽取、即時客服、瀏覽器自動化與唯讀探索子代理——正如 Cognition 的 Devin Fusion（Opus 5.5 主導 + Haiku 5.5 副手於 FrontierCode 達 66.2）與 Rogo 投研管線所驗證。務必在編排層設下 **90K token 硬壓縮閘門**，絕不讓 Haiku 誤觸 100K 的 `5×` 計費斷崖。

*（給開發者的額外利多：Anthropic 已開始為訂閱用戶提供每月 Claude Platform API 額度——Max 每月 **\$100**、Ultra 每月 **\$200**、Team 團隊共用池最高每月 **\$500**，可直接用來驗證這套三層路由架構。）*

<p class="mfig-source-note"><span class="mfig-source-label">原始出處</span> <a href="https://www.anthropic.com/claude-opus-5-5">Introducing Claude Opus 5.5</a>（2026/09/22）、<a href="https://www.anthropic.com/claude-sonnet-5-5">Introducing Claude Sonnet 5.5</a>（2026/09/28）、<a href="https://www.anthropic.com/claude-haiku-5-5">Introducing Claude Haiku 5.5</a>（2026/10/07）、<a href="https://platform.claude.com/docs/en/models/overview">Claude Platform Models Overview</a>、<a href="https://platform.claude.com/docs/en/about-claude/pricing">Claude API Pricing</a>，以及官方 <a href="https://www.anthropic.com/claude-opus-5-5-system-card">Opus 5.5</a>、<a href="https://www.anthropic.com/claude-sonnet-5-5-system-card">Sonnet 5.5</a> 與 <a href="https://www.anthropic.com/claude-haiku-5-5-system-card">Haiku 5.5</a> 系統卡。</p>

<p class="mfig-source-note"><span class="mfig-source-label">系列導覽</span> ← 上一篇：<a href="/zh-hant/blog/2026/11-gemini-4/">第一篇 — Google Gemini 4</a> · 下一篇：<a href="/zh-hant/blog/2026/11-gpt-6/">第三篇 — OpenAI GPT-6 to 6.2</a> →</p>
