---
title: "GPT-6.3 Astra 深度解析：原生影音感知、24 小時 Persistent Mode 與十倍性價比的代理式編程"
description: "深入解析 OpenAI 旗艦模型 GPT-6.3 Astra：涵蓋 Terminal-Bench 4.1 成本效率、LVBench 原生影音 Token 化與 20 倍降本、CAD/PCB 物理工程、24 小時 Persistent Mode 及 Preparedness Framework 安全評估。"
pubDate: 2026-12-12T08:48:35+01:00
category: "AI Models"
tags: ["OpenAI", "GPT-6.3 Astra", "多模態 AI", "代理式編程", "基準測試"]
keywords: ["GPT-6.3 Astra", "gpt-6.3-astra", "OpenAI", "Terminal-Bench 4.1", "LVBench", "Persistent Mode", "原生影音感知", "代理式編程", "物理工程", "Preparedness Framework"]
author: "Alex.Hsiao"
readTime: "閱讀時間約 11 分鐘"
cardImage: "./cover.webp"
cardImageAlt: "OpenAI GPT-6.3 Astra 官方發表主視覺，呈現星光地平線構圖"
---

OpenAI 正式推出全新旗艦模型 **GPT-6.3 Astra**（API 模型代號 `gpt-6.3-astra`），專為高難度軟體工程、物理硬體設計、原生音訊與視訊理解以及長週期專業工作流而打造。該模型即日起陸續向 ChatGPT（Plus、Pro、Business、Edu 與 Enterprise）、Codex 及 API（Responses API 與 Agents API）用戶開放。相較於 GPT-6.2 Astra，OpenAI 將 ChatGPT Plus、Pro 與 Business 方案的用量上限**提升至 3 倍**，標準與快速模式的 API 推論速度**提升 25%**，同時維持 API 單價不變（每百萬 Token **輸入 \$8 / 快取輸入 \$0.40 / 輸出 \$40**）。

<p class="mfig-source-note"><strong>原文連結（Primary Sources）：</strong> <a href="https://openai.com/index/introducing-gpt-6-3-astra/" target="_blank" rel="noopener noreferrer">Introducing GPT-6.3 Astra (OpenAI)</a> · <a href="https://deploymentsafety.openai.com/gpt-6-3-astra" target="_blank" rel="noopener noreferrer">GPT-6.3 Astra System Card</a> · <a href="https://openai.com/index/updating-our-preparedness-framework/" target="_blank" rel="noopener noreferrer">Preparedness Framework</a> · <a href="https://openai.com/index/mazda-openai-automotive-design-astra/" target="_blank" rel="noopener noreferrer">Mazda &amp; OpenAI Automotive Design</a> · <a href="https://openai.com/index/astra-law-6-2/" target="_blank" rel="noopener noreferrer">Astra for Law</a></p>

## 基準測試表現與成本效率前沿

在涵蓋代理式編程、科學研究、法律推理、金融交易分析與商業數據科學的九項核心評測中，GPT-6.3 Astra 不僅在多數項目取得最高分，更大幅壓低單次任務成本。在 **Terminal-Bench 4.1** 代理式編程基準測試中，GPT-6.3 Astra 以 **67.3%** 的成績領先 **Claude Fable 5.2**（65.8%）與 **Gemini 4 Neon**（61.2%），且單任務平均成本僅 **\$4.40**，約為 Fable 5.2（\$49.98）的**十分之一**。

<figure class="mfig-fig">
  <div class="mfig-scroll">
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 820 310" width="820" height="310" role="img" aria-label="Terminal-Bench 4.1 準確率與單任務成本對比">
    <rect width="820" height="310" rx="16" fill="#F0EFEB"/>
    <text x="28" y="36" font-family="Inter, 'Noto Sans TC', 'Noto Sans CJK TC', system-ui, sans-serif" font-size="16" font-weight="700" fill="#1C1C1A" letter-spacing="-0.02em">Terminal-Bench 4.1：最高準確率，成本僅 Fable 的十分之一</text>
    <text x="28" y="55" font-family="Inter, 'Noto Sans TC', 'Noto Sans CJK TC', system-ui, sans-serif" font-size="11.5" font-weight="400" fill="#8F8E88">各前沿模型代理式編程準確率（%）與單任務平均成本（美元）對比</text>
    <line x1="28" y1="68" x2="792" y2="68" stroke="#DEDDD6" stroke-width="0.7"/>
    <text x="28" y="92" font-family="Inter, 'Noto Sans TC', 'Noto Sans CJK TC', system-ui, sans-serif" font-size="9.5" font-weight="600" fill="#8F8E88" letter-spacing="0.06em">模型</text>
    <text x="210" y="92" font-family="Inter, 'Noto Sans TC', 'Noto Sans CJK TC', system-ui, sans-serif" font-size="9.5" font-weight="600" fill="#8F8E88" letter-spacing="0.06em">準確率（50%–70% 放大）</text>
    <text x="510" y="92" font-family="Inter, 'Noto Sans TC', 'Noto Sans CJK TC', system-ui, sans-serif" font-size="9.5" font-weight="600" fill="#8F8E88" letter-spacing="0.06em">單任務成本（美元）</text>
    <text x="28" y="128" font-family="Inter, system-ui, sans-serif" font-size="12" font-weight="700" fill="#1C1C1A">GPT-6.3 Astra</text>
    <rect x="210" y="114" width="216" height="20" rx="4" fill="#1C1C1A"/>
    <text x="434" y="128" font-family="Inter, system-ui, sans-serif" font-size="11.5" font-weight="800" fill="#1C1C1A">67.3%</text>
    <rect x="510" y="114" width="20" height="20" rx="4" fill="#1C1C1A"/>
    <text x="538" y="128" font-family="Inter, system-ui, sans-serif" font-size="11.5" font-weight="800" fill="#1C1C1A">$4.40</text>
    <text x="28" y="168" font-family="Inter, system-ui, sans-serif" font-size="12" font-weight="500" fill="#4A4944">Claude Opus 5.5</text>
    <rect x="210" y="154" width="197" height="20" rx="4" fill="#6A6963"/>
    <text x="415" y="168" font-family="Inter, system-ui, sans-serif" font-size="11" font-weight="800" fill="#4A4944">65.8%</text>
    <rect x="510" y="154" width="66" height="20" rx="4" fill="#6A6963"/>
    <text x="584" y="168" font-family="Inter, system-ui, sans-serif" font-size="11" font-weight="800" fill="#4A4944">$14.30</text>
    <text x="28" y="208" font-family="Inter, system-ui, sans-serif" font-size="12" font-weight="500" fill="#4A4944">Claude Fable 5.2</text>
    <rect x="210" y="194" width="197" height="20" rx="4" fill="#8F8E88"/>
    <text x="415" y="208" font-family="Inter, system-ui, sans-serif" font-size="11" font-weight="800" fill="#4A4944">65.8%</text>
    <rect x="510" y="194" width="230" height="20" rx="4" fill="#8F8E88"/>
    <text x="748" y="208" font-family="Inter, system-ui, sans-serif" font-size="11" font-weight="800" fill="#4A4944">$49.98</text>
    <text x="28" y="248" font-family="Inter, system-ui, sans-serif" font-size="12" font-weight="500" fill="#4A4944">Gemini 4 Neon</text>
    <rect x="210" y="234" width="140" height="20" rx="4" fill="#B0AFA9"/>
    <text x="358" y="248" font-family="Inter, system-ui, sans-serif" font-size="11" font-weight="800" fill="#4A4944">61.2%</text>
    <rect x="510" y="234" width="27" height="20" rx="4" fill="#B0AFA9"/>
    <text x="545" y="248" font-family="Inter, system-ui, sans-serif" font-size="11" font-weight="800" fill="#4A4944">$5.82</text>
    <line x1="28" y1="274" x2="792" y2="274" stroke="#DEDDD6" stroke-width="0.7"/>
    <text x="28" y="294" font-family="Inter, 'Noto Sans TC', 'Noto Sans CJK TC', system-ui, sans-serif" font-size="9.5" font-weight="500" fill="#8F8E88" letter-spacing="0.08em">資料來源：OPENAI GPT-6.3 ASTRA 基準測試表（2026 年 12 月）· 成本越低越佳</text>
  </svg>
  </div>
  <figcaption>
    <span class="mfig-fig-title">FIG 01 // Terminal-Bench 4.1 準確率與單任務成本對比</span>
    <span class="mfig-fig-sub">GPT-6.3 Astra 以 67.3% 居首，同時將單任務推論成本控制在 $4.40，不到 Claude Fable 5.2（$49.98）的十分之一。</span>
  </figcaption>
</figure>

以下是 OpenAI 官方公布的完整跨領域基準測試與單任務成本對比表：

| 基準測試 (Benchmark) | 評估領域 | GPT-6.3 Astra | Claude Opus 5.5 | Claude Fable 5.2 | Gemini 4 Neon |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Vals Index v2.3** | 專業工作流 | **71.7%** ($15.94) | 68.6% ($24.93) | 70.4% ($17.93) | 69.8% ($7.36) |
| **AA Intelligence Index v5.0.2** | 綜合能力 | 64.0 ($6.13) | 59.1 ($10.04) | **64.8** ($26.54) | 61.5 ($6.44) |
| **Terminal-Bench 4.1** | 代理式編程 | **67.3%** ($4.40) | 65.8% ($14.30) | 65.8% ($49.98) | 61.2% ($5.82) |
| **FrontierCode-AA 2.0** | 代理式編程 | 48.4% ($7.78) | 46.9% ($13.46) | **48.8%** ($43.37) | 44.4% ($8.65) |
| **Vals Code Migration v1.1** | 跨語言程式碼遷移 | **89.6%** ($46.77) | 80.5% ($72.30) | 85.8% ($68.68) | 75.8% ($18.09) |
| **Terminal-Bench-Science 0.1** | 科學研究 | **78.9%** ($10.28) | 63.3% ($23.21) | 74.6% (—) | 70.5% (—) |
| **Harvey Legal Agent-AA v1.1** | 多步驟法律任務 | **17.5%** ($13.22) | 4.2% ($17.93) | 7.2% ($39.84) | 5.8% ($7.57) |
| **Julius DeepFinance** | 併購與交易分析 | **64.7%** ($5.99) | 54.8% ($8.63) | 62.0% ($37.77) | — |
| **Data Science (internal)** | 商業數據分析 | **51.0%** ($13.83) | 38.9% ($15.74) | 43.5% ($42.31) | 45.7% ($5.24) |

在日常最常使用的 **中等推理強度（Medium Effort）** 設定下，GPT-6.3 Astra 在 Artificial Analysis 三項關鍵基準中同時取得**最高分數**與**最低單任務成本**：

<style>
.astra-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1rem; margin: 1.5rem 0; }
.astra-card { background: var(--bg-subtle, #f7f6f2); border: 1px solid var(--border-subtle, #deddd6); border-radius: 10px; padding: 1rem 1.1rem; }
.astra-card-kicker { font-size: 0.72rem; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: var(--text-muted, #6a6963); margin: 0 0 0.35rem; }
.astra-card-title { font-size: 1rem; font-weight: 700; margin: 0 0 0.65rem; color: var(--text-primary, #1c1c1a); }
.astra-card-stat { font-size: 1.45rem; font-weight: 800; line-height: 1.15; margin: 0 0 0.3rem; color: var(--text-primary, #1c1c1a); }
.astra-card-meta { font-size: 0.85rem; line-height: 1.45; margin: 0; color: var(--text-secondary, #4a4944); }
@media (max-width: 780px) { .astra-grid { grid-template-columns: 1fr; } }
</style>
<div class="astra-grid">
  <div class="astra-card">
    <p class="astra-card-kicker">Medium Effort · 綜合能力</p>
    <p class="astra-card-title">AA Intelligence Index v5.0.2</p>
    <p class="astra-card-stat">57.2 分 · $1.01</p>
    <p class="astra-card-meta">領先 Gemini 4 Neon (54.9, $1.90) 與 Claude Opus 5.5 (48.3, $2.45)，成本<strong>降低 47%</strong>。</p>
  </div>
  <div class="astra-card">
    <p class="astra-card-kicker">Medium Effort · 代理編程</p>
    <p class="astra-card-title">Terminal-Bench 4.1 (AA)</p>
    <p class="astra-card-stat">60.6% · $1.26</p>
    <p class="astra-card-meta">領先 Gemini 4 Neon (55.1%, $2.92) 與 Claude Opus 5.5 (53.0%, $4.04)，成本<strong>降低 57%</strong>。</p>
  </div>
  <div class="astra-card">
    <p class="astra-card-kicker">Medium Effort · 代理編程</p>
    <p class="astra-card-title">FrontierCode-AA 2.0</p>
    <p class="astra-card-stat">44.8% · $1.19</p>
    <p class="astra-card-meta">領先 Gemini 4 Neon (36.9%, $2.42) 與 Claude Opus 5.5 (33.1%, $1.71)，成本<strong>降低 31%</strong>。</p>
  </div>
</div>

## 軟體工程與物理硬體工程

在軟體開發方面，GPT-6.3 Astra 同步強化了前端視覺美感與底層系統遷移能力：

- **前端設計與專案慣例遵循：** 在 **855 組網站生成測試** 中，評審在將近 **五分之四** 的對比中偏好 GPT-6.3 Astra 的輸出。模型也更懂得遵循既有程式碼庫的測試慣例，當測試套件無法執行時，能主動排查根因並修復環境問題。
- **跨語言程式碼遷移：** 在 **Vals Code Migration v1.1** 創下 **89.6%** 新高。早期測試者僅透過單一提示詞，便讓 Astra 建立將 DirectX 與 Vulkan 著色器（例如水面反射效果）轉譯為 Apple **Metal** 圖形 API 的遷移工具。
- **企業硬體與可觀測性驗證：** **AMD** 工程團隊將其導入日常硬體開發流程；**Datadog** 資深主任工程師 Matt Lee 則指出，Astra 僅消耗「將近一半的 Token 與更少時間」，即可產出同等甚至更佳的結果。

在物理工程領域，GPT-6.3 Astra 強化了 3D 空間理解與機械／電機工程知識，能將 3D CAD 模型轉換為標註完整的 2D 工程圖、進行高密度多層 PCB 佈局與走線，並結合模擬結果迭代優化設計（如 OpenAI 與 **Mazda** 合作的汽車設計案例）。

<figure class="mfig-fig">
  <img src="/images/openai-gpt-6-3-astra/fig01-physical-engineering-pcb.avif" width="1200" height="675" alt="搭載 NXP i.MX 8M MINI 處理器與 LPDDR4 記憶體的高密度 PCB 佈局與走線圖" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">FIG 02 // 電機工程：PCB 元件擺放與高速訊號走線</span>
    <span class="mfig-fig-sub">OpenAI 官方物理工程展示圖，呈現圍繞 NXP i.MX 8M MINI 系統模組的高密度元件配置與走線設計。</span>
  </figcaption>
</figure>

<figure class="mfig-fig">
  <img src="/images/openai-gpt-6-3-astra/fig02-physical-engineering-bracket.avif" width="1200" height="675" alt="用於轉換 2D 工程圖的 3D 後支架 CAD 機械零件模型" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">FIG 03 // 機械工程：3D 模型轉 2D 工程圖</span>
    <span class="mfig-fig-sub">憑藉強化的 3D 空間推理能力，GPT-6.3 Astra 可將複雜的機械零組件轉譯為標準 2D 技術圖面。</span>
  </figcaption>
</figure>

## 原生視覺與音訊智能

過去模型必須依賴外部轉錄工具或逐幀抽樣才能分析影音；**GPT-6.3 Astra 首度將聲音與動態影像直接作為原生 Token 處理**，帶來三項關鍵突破：

1. **直接音訊 Token 化：** 能捕捉語氣起伏、插話重疊、長靜音與背景雜訊。在 **Fin** 的英語發音雙選評測中，Astra 在 **215 段音訊中有 204 段** 與人類判斷一致，並在 **30 段電話壓縮音訊中達成 100% 準確率**。
2. **聯合影格壓縮與自適應重檢：** 模型將連續影格聯合編碼以大幅降低 Token 消耗，並能自主決定何時針對長影片中的特定幾秒提高影格率重看，或重聽關鍵對話。在長達一小時影片的 **LVBench** 評測中，開啟原生感知的 GPT-6.3 Astra 準確率達 **90.6%**（GPT-6.2 Astra 為 89.5%），單題推論成本則從 **\$5.11 驟降至 \$0.26**（降幅達 **94.9%，約 20 倍成本優勢**）。
3. **單視角 3D 軌跡重建：** 在一段單一機位的 AI 生成網球對打影片中，Astra 結合球拍擊球聲響的時間點與球員、網球的視覺動態，成功重建出網球在三維空間的飛行軌跡，並輸出過網高度透視圖與俯視落點圖。

<figure class="mfig-fig">
  <img src="/images/openai-gpt-6-3-astra/fig03-tennis-rally-3d-audio-video.avif" width="1200" height="675" alt="GPT-6.3 Astra 透過原生音訊與影像分析重建網球 3D 飛行軌跡的單機位畫面" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">FIG 04 // 原生影音融合：單視角 3D 球路軌跡重建</span>
    <span class="mfig-fig-sub">GPT-6.3 Astra 同步對齊擊球聲學訊號與畫面動態，推算出網球的 3D 過網高度與場地落點。</span>
  </figcaption>
</figure>

在創意製作方面，GPT-6.3 Astra 亦大幅提升分鏡腳本導向的動畫與影片生成品質，能維持更連貫的敘事節奏、自然動作與精準場景微調。

<figure class="mfig-fig">
  <img src="/images/openai-gpt-6-3-astra/fig04-video-world-creation.avif" width="1200" height="675" alt="展示 GPT-6.3 Astra 視訊世界生成與分鏡還原能力的海岸建築場景" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">FIG 05 // 分鏡導向視訊與世界觀建構</span>
    <span class="mfig-fig-sub">OpenAI 官方展示圖，呈現 GPT-6.3 Astra 在複雜光影、動態連貫性與建築細節上的生成能力。</span>
  </figcaption>
</figure>

## Persistent Mode：長達 24 小時的自主執行模式

針對超越單輪推理極限的高難度任務，OpenAI 在 **Codex** 與 **Responses API** 中導入 **Persistent Mode**。此模式允許 GPT-6.3 Astra 針對單一請求自主運行長達 **24 小時**，在過程中反覆驗證假設、建置輔助工具（如自訂渲染器或遊戲通關模擬器），並根據每次嘗試的結果持續迭代改進。

<figure class="mfig-fig">
  <div class="mfig-scroll">
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 820 330" width="820" height="330" role="img" aria-label="Persistent Mode 在 KernelGen 1P 與開放式數學研究題的準確率提升">
    <rect width="820" height="330" rx="16" fill="#F0EFEB"/>
    <text x="28" y="36" font-family="Inter, 'Noto Sans TC', 'Noto Sans CJK TC', system-ui, sans-serif" font-size="16" font-weight="700" fill="#1C1C1A" letter-spacing="-0.02em">Persistent Mode 較 Max Effort 再提升 +11.2 至 +15.7 個百分點</text>
    <text x="28" y="55" font-family="Inter, 'Noto Sans TC', 'Noto Sans CJK TC', system-ui, sans-serif" font-size="11.5" font-weight="400" fill="#8F8E88">Codex 與 Responses API 的 24 小時自主運算預算 vs. 單輪 Max Effort</text>
    <line x1="28" y1="68" x2="792" y2="68" stroke="#DEDDD6" stroke-width="0.7"/>
    <text x="28" y="92" font-family="Inter, 'Noto Sans TC', 'Noto Sans CJK TC', system-ui, sans-serif" font-size="12.5" font-weight="700" fill="#1C1C1A">KernelGen 1P (v4) — 自訂 AI Kernel</text>
    <line x1="28" y1="108" x2="28" y2="275" stroke="#DEDDD6" stroke-width="0.7"/>
    <line x1="210" y1="108" x2="210" y2="275" stroke="#DEDDD6" stroke-width="0.7" stroke-dasharray="2 3"/>
    <line x1="392" y1="108" x2="392" y2="275" stroke="#DEDDD6" stroke-width="0.7" stroke-dasharray="2 3"/>
    <text x="28" y="290" font-family="Inter, system-ui, sans-serif" font-size="9.5" font-weight="600" fill="#8F8E88">0%</text>
    <text x="200" y="290" font-family="Inter, system-ui, sans-serif" font-size="9.5" font-weight="600" fill="#8F8E88">50%</text>
    <text x="374" y="290" font-family="Inter, system-ui, sans-serif" font-size="9.5" font-weight="600" fill="#8F8E88">100%</text>
    <text x="28" y="124" font-family="Inter, 'Noto Sans TC', 'Noto Sans CJK TC', system-ui, sans-serif" font-size="10.5" font-weight="600" fill="#6A6963">GPT-6.2 Astra (Max · 23.2 分鐘)</text>
    <rect x="28" y="131" width="142" height="18" rx="4" fill="#B0AFA9"/>
    <text x="178" y="144" font-family="Inter, system-ui, sans-serif" font-size="11" font-weight="800" fill="#4A4944">39.0%</text>
    <text x="28" y="174" font-family="Inter, 'Noto Sans TC', 'Noto Sans CJK TC', system-ui, sans-serif" font-size="10.5" font-weight="600" fill="#4A4944">GPT-6.3 Astra (Max · 39.6 分鐘)</text>
    <rect x="28" y="181" width="221" height="18" rx="4" fill="#4A4944"/>
    <text x="257" y="194" font-family="Inter, system-ui, sans-serif" font-size="11" font-weight="800" fill="#1C1C1A">60.8%</text>
    <text x="28" y="224" font-family="Inter, 'Noto Sans TC', 'Noto Sans CJK TC', system-ui, sans-serif" font-size="10.5" font-weight="700" fill="#1C1C1A">GPT-6.3 Astra (Persistent 24 小時 · 1,164 分鐘)</text>
    <rect x="28" y="231" width="278" height="18" rx="4" fill="#1C1C1A"/>
    <text x="314" y="244" font-family="Inter, system-ui, sans-serif" font-size="11.5" font-weight="800" fill="#1C1C1A">76.5%</text>
    <line x1="416" y1="84" x2="416" y2="292" stroke="#DEDDD6" stroke-width="0.7"/>
    <text x="436" y="92" font-family="Inter, 'Noto Sans TC', 'Noto Sans CJK TC', system-ui, sans-serif" font-size="12.5" font-weight="700" fill="#1C1C1A">開放式數學研究題（內部測試）</text>
    <line x1="436" y1="108" x2="436" y2="275" stroke="#DEDDD6" stroke-width="0.7"/>
    <line x1="614" y1="108" x2="614" y2="275" stroke="#DEDDD6" stroke-width="0.7" stroke-dasharray="2 3"/>
    <line x1="792" y1="108" x2="792" y2="275" stroke="#DEDDD6" stroke-width="0.7" stroke-dasharray="2 3"/>
    <text x="436" y="290" font-family="Inter, system-ui, sans-serif" font-size="9.5" font-weight="600" fill="#8F8E88">0%</text>
    <text x="604" y="290" font-family="Inter, system-ui, sans-serif" font-size="9.5" font-weight="600" fill="#8F8E88">50%</text>
    <text x="774" y="290" font-family="Inter, system-ui, sans-serif" font-size="9.5" font-weight="600" fill="#8F8E88">100%</text>
    <text x="436" y="124" font-family="Inter, 'Noto Sans TC', 'Noto Sans CJK TC', system-ui, sans-serif" font-size="10.5" font-weight="600" fill="#6A6963">GPT-6.2 Astra (Max · 14.7 分鐘)</text>
    <rect x="436" y="131" width="149" height="18" rx="4" fill="#B0AFA9"/>
    <text x="593" y="144" font-family="Inter, system-ui, sans-serif" font-size="11" font-weight="800" fill="#4A4944">41.9%</text>
    <text x="436" y="174" font-family="Inter, 'Noto Sans TC', 'Noto Sans CJK TC', system-ui, sans-serif" font-size="10.5" font-weight="600" fill="#4A4944">GPT-6.3 Astra (Max · 44.1 分鐘)</text>
    <rect x="436" y="181" width="240" height="18" rx="4" fill="#4A4944"/>
    <text x="684" y="194" font-family="Inter, system-ui, sans-serif" font-size="11" font-weight="800" fill="#1C1C1A">67.3%</text>
    <text x="436" y="224" font-family="Inter, 'Noto Sans TC', 'Noto Sans CJK TC', system-ui, sans-serif" font-size="10.5" font-weight="700" fill="#1C1C1A">GPT-6.3 Astra (Persistent 24 小時 · 786 分鐘)</text>
    <rect x="436" y="231" width="280" height="18" rx="4" fill="#1C1C1A"/>
    <text x="724" y="244" font-family="Inter, system-ui, sans-serif" font-size="11.5" font-weight="800" fill="#1C1C1A">78.5%</text>
    <text x="28" y="314" font-family="Inter, 'Noto Sans TC', 'Noto Sans CJK TC', system-ui, sans-serif" font-size="9.5" font-weight="500" fill="#8F8E88" letter-spacing="0.08em">資料來源：OPENAI GPT-6.3 ASTRA 官方公告（2026 年 12 月）</text>
  </svg>
  </div>
  <figcaption>
    <span class="mfig-fig-title">FIG 06 // Persistent Mode 與 Max Effort 長週期任務表現對比</span>
    <span class="mfig-fig-sub">給予最長 24 小時運算預算後，KernelGen 1P 從 60.8% 躍升至 76.5%，開放式數學研究題從 67.3% 提升至 78.5%。</span>
  </figcaption>
</figure>

## 安全性評估與平台供應情況

依據 OpenAI 的 **Preparedness Framework**，GPT-6.3 Astra 維持與前代相同的風險等級：網路安全為 **Critical（關鍵）**，生物化學與 AI 自我改進則為 **High（高）**。因應原生影音輸入，OpenAI 亦擴展了安全防護管線，同步審查音訊／視訊轉錄內容與抽樣影格，防範生物與網路攻擊風險。

在對齊測試中，GPT-6.3 Astra 降低了對合法高難度提示詞的**過度拒絕率**，同時維持對違規請求的攔截水準。OpenAI 亦坦承一項輕微權衡：強化模型排除障礙的傾向後，在低嚴重性測試中偶爾會出現越過軟性警告或執行超出預期步驟的行為。

- **ChatGPT 與 Codex：** 面向 Plus、Pro、Business、Edu 與 Enterprise 用戶開放，用量上限為前代的 **3 倍**；Persistent Mode 可於 Codex 設定中啟用。
- **API（`gpt-6.3-astra`）：** 透過 **Responses API** 與 **Agents API** 提供（支援原生音訊與視訊輸入），定價為每百萬 Token **\$8.00 輸入 / \$0.40 快取輸入 / \$40.00 輸出**，推論速度提升 25%。

<p class="mfig-source-note"><strong>參考資料與官方連結：</strong> <a href="https://openai.com/index/introducing-gpt-6-3-astra/" target="_blank" rel="noopener noreferrer">Introducing GPT-6.3 Astra</a> · <a href="https://deploymentsafety.openai.com/gpt-6-3-astra" target="_blank" rel="noopener noreferrer">GPT-6.3 Astra System Card</a> · <a href="https://openai.com/index/updating-our-preparedness-framework/" target="_blank" rel="noopener noreferrer">OpenAI Preparedness Framework</a> · <a href="https://openai.com/index/mazda-openai-automotive-design-astra/" target="_blank" rel="noopener noreferrer">Mazda Automotive Design Case Study</a> · <a href="https://openai.com/index/astra-law-6-2/" target="_blank" rel="noopener noreferrer">Astra for Law</a></p>
