---
title: "Gemini 4 Live 與 Gemini 4 Live Translate 深度解析：0.39 秒極速語音、主動式視覺與 70+ 語言即時翻譯"
description: "全面解析 Google 於 2026 年 12 月 2 日發布的 Gemini 4 Live 與 Gemini 4 Live Translate：首音延遲降至 0.39 秒、可調式思考層級將 Tau Voice v2 推升至 79.6%、主動式視覺（Proactive Video）、2,000+ 語音庫、2 秒內啟動的 70+ 語言即時翻譯，以及 Search Live、Antigravity 語音模式與智慧眼鏡整合（含全套 13 張壓縮 AVIF 官方圖表）。"
pubDate: 2026-12-02T23:41:03+01:00
category: "AI"
tags: ["Gemini", "Google DeepMind", "即時語音", "即時翻譯", "多模態 AI", "語音代理"]
keywords: ["Gemini 4 Live", "Gemini 4 Live Translate", "Google DeepMind", "即時語音 AI", "多模態 AI", "即時語音翻譯", "Proactive Video", "語音代理", "AI 工程師", "多模態工程"]
featured: false
author: "Alex.Hsiao"
readTime: "10 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "Introducing Gemini 4 Live and Gemini 4 Live Translate 官方封面主視覺"
---

# Gemini 4 Live 與 Gemini 4 Live Translate 深度解析：0.39 秒極速語音、主動式視覺與 70+ 語言即時翻譯

2026 年 12 月 2 日，Bo Li 與 Evan Crew 代表 Google Gemini Audio Team 正式發布兩款新一代即時音訊與多模態對話模型：**Gemini 4 Live** 與 **Gemini 4 Live Translate**。本次更新將原生語音對話的首音延遲壓低至亞秒級的 **0.39 秒**，首度在即時串流管線中導入「可調式思考層級」與「主動式視覺（Proactive Video）」，並將支援超過 **70 種語言**的端對端即時語音翻譯啟動延遲縮短至 **2 秒以內**，全面推進至 Gemini App、Search Live、Google Antigravity 與智慧眼鏡等軟硬體產品。

<p class="mfig-source-note"><span class="mfig-source-label">原文出處</span> <a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-4-live-gemini-4-live-translate/" target="_blank" rel="noopener noreferrer">Introducing Gemini 4 Live and Gemini 4 Live Translate</a> — 2026 年 12 月 2 日由 Bo Li 與 Evan Crew（Gemini Audio Team）發表於 Google 官方部落格。</p>

<section class="mfig-lead">
  <div class="mfig-lead-head">
    <span class="card-tag">GEMINI 4 AUDIO // 2026-12-02</span>
    <p class="mfig-lead-kicker">當語音延遲跌破 0.4 秒、AI 開始在畫面改變時主動開口。</p>
    <h3 class="mfig-lead-title">從被動問答邁向即時多模態協作：極速語音、可調式思考與直接語音翻譯。</h3>
    <p class="mfig-lead-sub">Google DeepMind 與 Gemini Audio Team 透過原生音訊架構與背景平行工具呼叫，一次突破延遲、推理深度與跨語言對話三大瓶頸。</p>
  </div>
  <div class="mfig-lead-grid">
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2v4"/><path d="M12 18v4"/><path d="M4.93 4.93l2.83 2.83"/><path d="M16.24 16.24l2.83 2.83"/><path d="M2 12h4"/><path d="M18 12h4"/><path d="M4.93 19.07l2.83-2.83"/><path d="M16.24 7.76l2.83-2.83"/></svg></div>
      <div class="mfig-tag">01 / 亞秒級語音對話</div>
      <h4>0.39 秒 TTFA · 79.6% Tau Voice v2</h4>
      <p>首音延遲較 Gemini 3.8 Live 縮短逾 3 倍；搭配可調式思考層級與背景平行工具呼叫，兼顧即時口頭回饋與深度任務執行。</p>
      <div class="mfig-meta">0.39S TTFA · 2,000+ VOICES · TIER 3 CLONING</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg></div>
      <div class="mfig-tag">02 / 主動式視覺</div>
      <h4>Proactive Video 即時視訊理解</h4>
      <p>無須反覆提示，模型能持續解析攝影機或螢幕畫面並在關鍵變化時主動提醒，於 OmniInteract 與 ProactiveVideoQA 創下領先表現。</p>
      <div class="mfig-meta">AIRA EXPLORER · OMNIINTERACT · PROACTIVEVIDEOQA</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/></svg></div>
      <div class="mfig-tag">03 / 70+ 語言即時翻譯</div>
      <h4>2 秒內啟動 · 自動回音處理</h4>
      <p>Gemini 4 Live Translate 將起始等待時間減半至 2 秒以內，改進智慧眼鏡與手機揚聲器回音抑制，全面落地 Search Live 與 Antigravity。</p>
      <div class="mfig-meta">70+ LANGUAGES · &lt;2S START · SYNTHID</div>
    </div>
  </div>
</section>

為了讓讀者更直觀掌握 Gemini 4 Live 與 Gemini 4 Live Translate 如何協調音訊串流、視訊幀偵測、思考預算與工具執行，我們整理了雙管線架構圖，並提供可切換參數的互動式管線模擬器。

<figure class="mfig-fig">
  <img src="/images/gemini-4-live-translate/live-pipeline-architecture.svg" alt="Gemini 4 Live 與 Gemini 4 Live Translate 雙管線即時串流架構圖" width="1080" height="560" loading="lazy" />
  <figcaption>
    <div class="mfig-fig-title">Gemini 4 Live 與 Gemini 4 Live Translate 即時串流架構</div>
    <div class="mfig-fig-sub">左側展示多模態對話的「可調式思考層級」、「背景平行工具呼叫」與「主動式視覺觸發」；右側展示 70+ 語言直接語音翻譯的「自動回音處理」與亞兩秒串流輸出，全數內嵌 SynthID 浮水印。</div>
  </figcaption>
</figure>

<div class="g4l-demo" data-g4l-demo data-lang="zh-hant"></div>
<script src="/js/gemini-4-live-demo.js" defer></script>

---

## Gemini 4 Live：亞秒級語音延遲與可調式思考

在即時語音互動中，使用者對等待時間極為敏感。承接前代 **Gemini 3.8 Live**，全新的 **Gemini 4 Live** 將首音延遲（Time to First Audio，TTFA）縮短了超過 **3 倍**，從原本超過 **1 秒** 降至僅 **0.39 秒**，讓對話節奏更貼近真人交談的自然停頓與插話反應。

<figure class="mfig"><img src="/images/gemini-4-live-translate/benchmark-ttfa.avif" alt="Gemini 4 Live 與 Gemini 3.8 Live 首音延遲（Time to First Audio）對比圖：0.39 秒對比超過 1 秒" width="1400" height="788" loading="lazy" /><figcaption>圖 1：首音延遲（Time to First Audio）基準測試對比，Gemini 4 Live 降至 0.39 秒，較 Gemini 3.8 Live 加速超過 3 倍。（來源：Google DeepMind）</figcaption></figure>

除了極致低延遲，Gemini 4 Live 也在即時模型中首度引進**可調式思考層級（Adjustable thinking levels）**，讓開發者與應用端依任務複雜度動態分配推理預算。配合**背景平行工具呼叫（Background parallel tool calls）**機制，模型可以在接收到複雜請求的瞬間先給予自然的口頭確認與初步回應，同時在背景執行多步驟 API 查詢或外部工具呼叫，待結果返回後無縫接續彙報，避免使用者面對長達數秒的靜默冷場。

<figure class="mfig"><img src="/images/gemini-4-live-translate/benchmark-reasoning-speed.avif" alt="Gemini 4 Live 可調式思考層級在推理深度與回應速度之間的權衡表現圖" width="1400" height="788" loading="lazy" /><figcaption>圖 2：Gemini 4 Live 可調式思考層級示意，開發者可在極速語音反應與深度推理之間取得最佳平衡。（來源：Google DeepMind）</figcaption></figure>

在考驗語音代理多輪指令遵循與工具執行準確度的 **Tau Voice v2** 基準測試中，啟用高思考層級的 Gemini 4 Live 取得 **79.6%** 的高分，相較 Gemini 3.8 Live 的 **65.1%** 大幅躍升了 14.5 個百分點，證明即時語音模型不再需要為了壓低延遲而犧牲複雜任務的成功率。

<figure class="mfig"><img src="/images/gemini-4-live-translate/benchmark-tau-voice-v2.avif" alt="Tau Voice v2 基準測試成績對比：Gemini 4 Live 達 79.6%，Gemini 3.8 Live 為 65.1%" width="1400" height="788" loading="lazy" /><figcaption>圖 3：Tau Voice v2 基準測試結果，Gemini 4 Live 在高思考模式下達成 79.6% 準確率，大幅超越 Gemini 3.8 Live 的 65.1%。（來源：Google DeepMind）</figcaption></figure>

---

## 2,000+ 預設語音庫、自訂語音複製與在地口音

為了讓開發者能針對不同品牌個性、教學情境或客服角色打造專屬聲音體驗，Google 在 **Google AI Studio** 與 **Gemini Live API** 中提供了超過 **2,000 種預設語音（Pre-set voices）**，涵蓋多元的音色、語調與表達風格。

針對需要高度客製化聲線的企業與開發團隊，**Gemini API Tier 3** 專案現已開放**自訂語音複製（Custom voice cloning）**功能。為防範未經授權的聲音冒用，所有自訂語音建立流程皆強制要求透過明確的**口頭同意驗證（Verbal consent verification）**，並結合多重安全護欄進行把關。此外，一般使用者在 **Gemini App** 的語音選擇器中，也能體驗新增的美國、英國、印度、印尼、南韓與巴西等地在地口音選項。

<figure class="mfig"><img src="/images/gemini-4-live-translate/demo-ai-studio-voices.avif" alt="Google AI Studio 中的 Gemini 4 Live 介面展示超過 2,000 種預設語音與即時控制選項" width="1200" height="675" loading="lazy" /><figcaption>圖 4：Google AI Studio 現已整合超過 2,000 種預設語音與自訂音色設定，支援 Gemini Live API 快速原型開發。（來源：Google）</figcaption></figure>

---

## 主動式視覺（Proactive Video）與無障礙應用

過去的即時多模態對話大多仍處於「使用者提問、模型看畫面回答」的被動模式；Gemini 4 Live 則透過**主動式視覺（Proactive Video）**打破這項限制。模型能持續分析攝影機或螢幕共享的即時影像串流，一旦偵測到環境或畫面出現關鍵變化，無須使用者再次下達語音指令，便會主動開口提醒或補充資訊。這項能力已在 Google AI Studio 提供即時開關切換，並於 Gemini Live API 開放預覽。

在實際應用場景中，Google 與視覺輔助服務夥伴 **Aira** 展開合作，透過 **Aira Explorer App** 讓視障與低視能測試者搭配人類視覺解說員，共同驗證主動式視覺原型在導航、辨識障礙物與日常物品讀取上的即時協助效果。

<figure class="mfig"><img src="/images/gemini-4-live-translate/demo-aira-proactive-video.avif" alt="Aira Explorer App 結合 Gemini 4 Live 主動式視覺輔助視障與低視能使用者的實景測試畫面" width="1400" height="787" loading="lazy" /><figcaption>圖 5：Google 與 Aira 合作，在 Aira Explorer App 中讓視障與低視能測試者搭配人類視覺解說員實測主動式視覺原型。（來源：Google）</figcaption></figure>

在學術與串流系統評測表現上，Gemini 4 Live 同樣展現顯著優勢。於針對即時全雙工多模態互動設計的 **OmniInteract**（`arXiv:2605.26485`）基準測試，以及評估串流視訊主動介入時機的 **ProactiveVideoQA**（`arXiv:2507.09313`，評測涵蓋 `WEB` 與 `EGO` 第一人稱視角子集，合計佔完整資料集 **82.7%** 的對話輪次）中，Gemini 4 Live 均在串流系統組別取得領先成績。

<figure class="mfig"><img src="/images/gemini-4-live-translate/benchmark-omniinteract.avif" alt="OmniInteract 串流多模態互動基準測試成績圖，Gemini 4 Live 領先各比較系統" width="1400" height="788" loading="lazy" /><figcaption>圖 6：OmniInteract（arXiv:2605.26485）評測結果顯示，Gemini 4 Live 在即時多模態串流互動上表現領先。（來源：Google DeepMind）</figcaption></figure>

<figure class="mfig"><img src="/images/gemini-4-live-translate/benchmark-proactive-video-qa.avif" alt="ProactiveVideoQA（WEB 與 EGO 子集）主動式視覺問答基準測試對比圖" width="1400" height="788" loading="lazy" /><figcaption>圖 7：ProactiveVideoQA（arXiv:2507.09313）涵蓋 WEB 與 EGO 子集（佔完整資料集 82.7% 輪次），Gemini 4 Live 在主動式視覺理解表現居首。（來源：Google DeepMind）</figcaption></figure>

---

## Gemini 4 Live Translate：70+ 語言、2 秒內啟動即時語音翻譯

在跨語言溝通方面，承接前代 **Gemini 3.5 Live Translate** 的 **Gemini 4 Live Translate** 帶來了關鍵性的速度突破：將直接語音對語音（Speech-to-Speech）翻譯的起始等待時間從超過 **3 秒** 大幅減半至 **2 秒以內**，且支援超過 **70 種語言**。更低的起步延遲意味著對話雙方不再需要刻意停頓等待整句翻譯播畢，讓跨國會議與日常交談更加流暢。

<figure class="mfig"><img src="/images/gemini-4-live-translate/benchmark-translate-overview.avif" alt="Gemini 4 Live Translate 與前代模型在跨語言翻譯品質與延遲的整體評估總覽圖" width="1400" height="788" loading="lazy" /><figcaption>圖 8：Gemini 4 Live Translate 涵蓋 FLORAS、ACL 60/60 與 MCIF 共 1,500 段語音、12 組語言對的綜合評估總覽。（來源：Google DeepMind）</figcaption></figure>

Google 團隊採用涵蓋 **FLORAS**、**ACL 60/60** 與 **MCIF** 三大基準資料集的 **1,500 段語音樣本**與 **12 組語言對**進行全面評測，指標涵蓋翻譯語意品質（**S2S AutoMQM**）、語音自然度（**UTMOSv2**）、講者聲紋相似度（**WavLM Similarity**）與一致性（**WavLM Consistency**），以及測量即時反應速度的 **Start Offset**（起始偏移）與 **S2S YAAL**（Yet Another Average Lagging）。數據顯示，Gemini 4 Live Translate 在大幅壓低起始延遲與平均滯後的同時，依然維持優異的翻譯精準度與聲紋保留表現。

<figure class="mfig"><img src="/images/gemini-4-live-translate/benchmark-translate-start-offset.avif" alt="Gemini 4 Live Translate Start Offset 起始翻譯延遲降至 2 秒以內的基準對比圖" width="1400" height="788" loading="lazy" /><figcaption>圖 9：Start Offset 評測顯示，Gemini 4 Live Translate 將啟動等待時間從超過 3 秒縮短至 2 秒以內。（來源：Google DeepMind）</figcaption></figure>

<figure class="mfig"><img src="/images/gemini-4-live-translate/benchmark-translate-yaal.avif" alt="Gemini 4 Live Translate S2S YAAL 平均滯後延遲與語音品質評估圖" width="1400" height="788" loading="lazy" /><figcaption>圖 10：S2S YAAL（語音對語音平均滯後）評測結果，展現 Gemini 4 Live Translate 在多語對下的穩定低延遲串流能力。（來源：Google DeepMind）</figcaption></figure>

針對手機擴音或智慧眼鏡等開放式揚聲器場景常見的「回音重複翻譯」痛點，Gemini 4 Live Translate 內建了強化的**自動回音處理（Automatic echo handling / Echo Reduction）**，能有效過濾裝置自身播放的翻譯音訊，避免模型誤聽並進入無限翻譯迴圈。同時，開發者亦可直接在 AI Studio 與 Gemini Live API 中為即時翻譯管線選用前述超過 **2,000 種預設語音**。

---

## 產品整合：Search Live、Google Antigravity、智慧眼鏡與企業生態

Gemini 4 Live 與 Gemini 4 Live Translate 不只是一次模型能力升級，更同步串聯 Google 旗下搜尋、開發工具、穿戴裝置與即時通訊生態系：

- **Search Live**：未來數週內將於全球擴大推出，讓使用者透過自然語音與即時視覺卡片進行雙向互動搜尋，隨時追問畫面或搜尋結果細節。
- **Google Antigravity 語音模式**：於桌面版與 CLI 開放預覽，支援免動手（Hands-free）多檔案程式開發與任務調度；一般常規步驟可透過口頭直接核准，但涉及高風險系統變更或關鍵操作時，仍保留強制點擊確認（Click-to-confirm）的安全閘門。
- **智慧眼鏡（Google Intelligent Eyewear）**：全新智慧眼鏡系列現已開放預購，並預計於 **12 月 10 日**正式上架；首波即時翻譯體驗將率先於美國與韓國市場支援。
- **Google 翻譯 App 與 Google Meet**：Google 翻譯 App 的即時語音翻譯現可搭配**任意品牌耳機**使用；Google Meet 也持續整合低延遲多語對話體驗。
- **開發者與即時通訊夥伴**：透過與 **LiveKit**、**Agora** 及 **Stream** 等即時通訊基礎設施夥伴合作，降低開發者導入 WebRTC 與雙向音訊串流的門檻；早期採用夥伴包括 **Aira**、**CUCU AI**、**Replicate**、**Zoho**、**Soulnests**、**Zee Entertainment** 與 **Fodda**，均已回饋低延遲語音與主動式視覺在客服、無障礙、多語媒體與企業自動化上的顯著效益。

<figure class="mfig"><img src="/images/gemini-4-live-translate/demo-search-live.avif" alt="Search Live 結合 Gemini 4 Live 呈現即時語音對話與視覺卡片的搜尋體驗" width="1200" height="675" loading="lazy" /><figcaption>圖 11：Search Live 將在數週內於全球陸續推出，結合流暢語音對話與即時視覺資訊卡片。（來源：Google）</figcaption></figure>

<figure class="mfig"><img src="/images/gemini-4-live-translate/demo-antigravity-voice.avif" alt="Google Antigravity 桌面版與 CLI 語音模式預覽介面，展示免動手多檔案任務與高風險點擊確認機制" width="1280" height="720" loading="lazy" /><figcaption>圖 12：Google Antigravity 語音模式於桌面版與 CLI 開放預覽，支援口頭核准常規步驟，高風險操作仍須點擊確認。（來源：Google）</figcaption></figure>

<figure class="mfig"><img src="/images/gemini-4-live-translate/demo-eyewear-translate.avif" alt="Google 智慧眼鏡（Intelligent Eyewear）搭配 Gemini 4 Live Translate 進行即時跨語言對話" width="1400" height="787" loading="lazy" /><figcaption>圖 13：Google Intelligent Eyewear 現已開放預購並將於 12 月 10 日上架，即時翻譯首波支援美國與韓國。（來源：Google）</figcaption></figure>

---

## 安全機制、SynthID 浮水印與開放時程總覽

在極低延遲與高度擬真的語音輸出背後，Google 同步強化了音訊溯源與安全防護。由 Gemini 4 Live 與 Gemini 4 Live Translate 生成的所有音訊串流，皆預設內嵌人耳不可察覺的 **SynthID** 數位浮水印，協助辨識 AI 生成音訊；Google DeepMind 亦同步公開 **Gemini 4 Audio Model Card**，詳實揭露模型在安全性、幻覺抑制、隱私與語音複製防濫用上的完整評估結果。

以下整理本次發布各對象的可用功能與開放時程：

| 適用對象 | 產品 / 平台 | 核心功能與開放狀態 |
| :--- | :--- | :--- |
| **一般用戶** | Gemini App / Search Live | Gemini App 新增多國在地口音；Search Live 數週內全球推出。 |
| **一般用戶** | Google 翻譯 App / 智慧眼鏡 | 翻譯 App 支援任意耳機即時翻譯；智慧眼鏡開放預購、12/10 上架（首波支援美、韓）。 |
| **開發者** | Google AI Studio / Gemini Live API | 開放 0.39 秒 TTFA、可調式思考層級、2,000+ 預設語音與主動式視覺（預覽）；Tier 3 開放自訂語音複製。 |
| **開發者** | Google Antigravity | 桌面版與 CLI 開放語音模式預覽，支援免動手多檔案協作與高風險點擊確認。 |
| **企業與夥伴** | Google Meet / LiveKit / Agora / Stream | 即時音訊串流 SDK 整合，並於 Aira、Zoho、Replicate 等合作夥伴服務上線。 |

<p class="mfig-source-note"><span class="mfig-source-label">參考來源與延伸閱讀</span> <a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-4-live-gemini-4-live-translate/" target="_blank" rel="noopener noreferrer">Introducing Gemini 4 Live and Gemini 4 Live Translate</a>（Google 官方部落格） · <a href="https://deepmind.google/models/model-cards/gemini-4-audio/" target="_blank" rel="noopener noreferrer">Gemini 4 Audio Model Card</a> · <a href="https://ai.google.dev/gemini-api/docs/live-api" target="_blank" rel="noopener noreferrer">Gemini Live API 文件</a> · <a href="https://deepmind.google/science/synthid/" target="_blank" rel="noopener noreferrer">SynthID 浮水印技術</a> · <a href="https://arxiv.org/abs/2605.26485" target="_blank" rel="noopener noreferrer">OmniInteract (arXiv:2605.26485)</a> · <a href="https://arxiv.org/abs/2507.09313" target="_blank" rel="noopener noreferrer">ProactiveVideoQA (arXiv:2507.09313)</a> · <a href="https://arxiv.org/abs/2507.19634" target="_blank" rel="noopener noreferrer">MCIF (arXiv:2507.19634)</a> · <a href="https://aclanthology.org/2023.iwslt-1.2/" target="_blank" rel="noopener noreferrer">ACL 60/60 (IWSLT 2023)</a> · <a href="https://doi.org/10.1109/SLT61566.2024.10832167" target="_blank" rel="noopener noreferrer">FLORAS (IEEE SLT 2024)</a> · <a href="https://antigravity.google/" target="_blank" rel="noopener noreferrer">Google Antigravity</a> · <a href="https://blog.google/products-and-platforms/products/search/search-live-global-expansion/" target="_blank" rel="noopener noreferrer">Search Live 全球推出公告</a> · <a href="https://blog.google/innovation-and-ai/technology/xr-ar/google-intelligent-eyewear-collections-pre-order/" target="_blank" rel="noopener noreferrer">Google Intelligent Eyewear 預購公告</a>。</p>
