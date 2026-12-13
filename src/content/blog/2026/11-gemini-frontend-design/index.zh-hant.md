---
title: "Gemini Frontend Design：用一份 Skill 根治 AI 網頁套版與排版失控"
description: "以互動式 HTML 範例完整拆解 Google Gemini 開源的 gemini-frontend-design 技能：包含即時切換的首屏架構實驗室、三字級排版實驗、去雜訊開關、節制動效對照與上線前檢核表。"
pubDate: 2026-11-28T19:52:22+01:00
category: "Design"
tags: ["前端設計", "設計系統", "HTML", "CSS", "編碼代理", "Gemini"]
keywords: ["gemini-frontend-design", "Agent Skills", "AI 編程代理", "排版紀律", "設計系統", "前端架構", "Context Engineering", "AI 工程師", "資深前端工程師", "Frontend Architecture"]
featured: false
author: "Alex.Hsiao"
readTime: "12 分鐘"
cardImage: "./cover.webp"
cardImageAlt: "對比雜亂的 AI 預設五五分欄首頁與遵循 gemini-frontend-design 的滿版巨型標題排版，下方並列 DemoLab 盲測 67% 與 75% 偏好長條圖"
---

# Gemini Frontend Design：用一份 Skill 根治 AI 網頁套版與排版失控

請編碼代理在沒有設計規範的情況下寫一個產品頁，你幾乎還沒看到第一個 token 就能猜出結果：米白配赤陶色（或深石板配霓虹紫光暈）、標題上方掛著一顆 `01 // FEATURED` 眉標膠囊、左文右圖的 `50/50` 切版、兩顆互相搶戲的按鈕、底部硬塞四欄 KPI 數據條、全頁冒出七種臨時字級、卡片裡再包一層卡片，以及寫在每個 hover 上的 `transition: all`。

Google Gemini 團隊在 [google-gemini/demolab](https://github.com/google-gemini/demolab) 開源了 [`gemini-frontend-design`](https://github.com/google-gemini/demolab/blob/main/skills/gemini-frontend-design/SKILL.md)（Apache-2.0，v1.0.0），專門針對這些模型反射習慣下重手。這份技能不空談「設計品味」，而是把美感拆成五組可稽核的結構規則：**首屏要配合內容型態、正文嚴守三字級、徹底清除裝飾性 UI 雜訊、動效控制在精準區間，以及交付前必須實際截圖檢視多個視口。** 根據 DemoLab 公布的盲測結果，使用此技能產出的前端設計，在對比無技能時有 **67%** 獲得使用者偏好，對比熱門第三方前端設計技能更有 **75%** 勝出。

<p class="mfig-source-note"><span class="mfig-source-label">SKILL 原文連結</span> <a href="https://github.com/google-gemini/demolab/blob/main/skills/gemini-frontend-design/SKILL.md">github.com/google-gemini/demolab/blob/main/skills/gemini-frontend-design/SKILL.md</a> · <a href="https://github.com/google-gemini/demolab">DemoLab 專案首頁</a></p>

開始細讀五條原則之前，先直接操作下面第一個互動 HTML 範例。切換三種首屏架構，並展開檢視背後的語意 HTML 與 CSS。

<section class="gfd-demo" data-gfd-hero aria-labelledby="gfd-hero-title">
  <div class="gfd-head">
    <div class="gfd-head-meta">
      <span class="card-tag">LIVE EXHIBIT // 00 · 首屏架構與型態適配</span>
      <h3 class="gfd-title" id="gfd-hero-title">同一份需求，三種首屏開場</h3>
      <p class="gfd-sub">即時切換 AI 預設反射、滿版巨型標題 Hero，以及捨棄 Hero 的內容優先版型。</p>
    </div>
    <div class="gfd-seg" role="tablist" aria-label="首屏排版模式">
      <button type="button" role="tab" aria-selected="false" data-gfd-tab="cliche">AI 預設套版</button>
      <button type="button" role="tab" aria-selected="true" data-gfd-tab="hero">滿版 Hero</button>
      <button type="button" role="tab" aria-selected="false" data-gfd-tab="editorial">內容優先</button>
    </div>
  </div>
  <div class="gfd-body">
    <div class="gfd-viewport">
      <!-- Scene A: AI Default -->
      <div class="gfd-scene gfd-scene-cliche" data-gfd-scene="cliche">
        <div class="gfd-cliche-nav">
          <span class="gfd-cliche-brand">Solstice Acoustic</span>
          <div class="gfd-cliche-links"><span>功能</span><span>規格</span><span>方案</span></div>
        </div>
        <div class="gfd-cliche-grid">
          <div>
            <span class="gfd-cliche-eyebrow">01 · NEXT-GEN AUDIO</span>
            <p class="gfd-cliche-h">重新定義聲音<br><em>為現代工藝而生</em></p>
            <p class="gfd-cliche-p">以無縫聲學工程全面昇華你的聆聽體驗，結合手工溫潤質感與極致精煉的職人硬體架構，為各地創作者打造卓越流程。</p>
            <div class="gfd-cliche-btns">
              <span class="gfd-cliche-btn1">立即預購</span>
              <span class="gfd-cliche-btn2">觀看形象片</span>
            </div>
          </div>
          <div class="gfd-cliche-media">
            <span class="gfd-cliche-badge">● LIVE 預覽</span>
            <span style="font-size:11px;color:#4b3d2f;font-weight:600;">50/50 右欄圖片框</span>
          </div>
        </div>
        <div class="gfd-cliche-kpis">
          <div><strong>2.6 kg</strong><span>箱體重量</span></div>
          <div><strong>98 dB</strong><span>動態範圍</span></div>
          <div><strong>48 hr</strong><span>電池續航</span></div>
          <div><strong>0.01%</strong><span>諧波失真</span></div>
        </div>
      </div>
      <!-- Scene B: Gemini Frontend Design Monumental Hero -->
      <div class="gfd-scene gfd-scene-hero is-active" data-gfd-scene="hero">
        <div class="gfd-hero-nav">
          <span class="gfd-hero-wordmark">Pelagic</span>
          <div class="gfd-hero-links"><span>監聽喇叭</span><span>聲學測試</span><span>預約試聽</span></div>
        </div>
        <div class="gfd-hero-stage">
          <p class="gfd-hero-display">聽見空間，而非箱體。</p>
          <p class="gfd-hero-copy">每對近場監聽喇叭皆於無響室逐一校準，讓你的混音在任何播放設備上都準確還原。</p>
          <span class="gfd-hero-cta">預約試聽場次</span>
          <div class="gfd-hero-workbench">
            <div class="gfd-hero-wave">
              <div class="gfd-hero-wave-label">頻率響應（38 Hz 至 24 kHz）</div>
              <div class="gfd-hero-wave-val">±1.2 dB</div>
            </div>
            <div class="gfd-hero-wave">
              <div class="gfd-hero-wave-label">分頻點相位一致性</div>
              <div class="gfd-hero-wave-val">0.4° 偏移</div>
            </div>
          </div>
        </div>
      </div>
      <!-- Scene C: Format-Fit Content-First -->
      <div class="gfd-scene gfd-scene-editorial" data-gfd-scene="editorial">
        <div class="gfd-ed-top">
          <span class="gfd-ed-masthead">聲學實驗室筆記</span>
          <div class="gfd-ed-nav"><span>實測報告</span><span>量測方法</span><span>歸檔</span></div>
        </div>
        <div class="gfd-ed-grid">
          <div>
            <p class="gfd-ed-lead-h">為何小型控制室在 80 Hz 以下容易出現低頻塌陷</p>
            <p class="gfd-ed-lead-p">牆面反射波會在直達聲抵達工作桌之前抵銷基頻。將監聽喇叭向前牆推進 35 公分，可把抵銷凹谷推離主要分頻區。</p>
            <div class="gfd-ed-meta">空間聲學 · 2026 年 11 月 28 日更新 · 閱讀約 8 分鐘</div>
          </div>
          <div class="gfd-ed-side">
            <div class="gfd-ed-item">
              <div class="gfd-ed-item-h">只用一支 USB 麥克風量測倒相孔氣流噪音</div>
              <div class="gfd-ed-item-m">實驗方法 · 6 分鐘</div>
            </div>
            <div class="gfd-ed-item">
              <div class="gfd-ed-item-h">緊湊桌面環境下的開放式波導配置</div>
              <div class="gfd-ed-item-m">硬體結構 · 11 分鐘</div>
            </div>
          </div>
        </div>
      </div>
    </div>
    <div class="gfd-diagnose" data-gfd-note="cliche" hidden>
      <strong>踩雷清單：</strong>米白配赤陶的顏色反射、把標題關在半欄裡的 50/50 切版、<code>01 · NEXT-GEN</code> 眉標膠囊、<code>&lt;br&gt;&lt;em&gt;</code> 斜體斷句、「無縫／昇華／重新定義」空話、兩顆互相競爭的按鈕、假的 <code>LIVE</code> 徽章，以及塞在 Hero 底部的四欄規格條。
    </div>
    <div class="gfd-diagnose" data-gfd-note="hero">
      <strong>通過原因：</strong>從聲學主題延伸出的深海藍配色、無框導覽列直接出血貼齊 <code>y = 0</code> 且品牌字標份量明顯大於連結、全寬置中巨型標題搭配緊湊行高、精簡的利益導向副標、單一主要 CTA、零裝飾膠囊，並在首屏直接露出一組實測資料舞台。
    </div>
    <div class="gfd-diagnose" data-gfd-note="editorial" hidden>
      <strong>為何捨棄 Hero：</strong>部落格、新聞首頁、文件站、儀表板與工具頁面講求立即進入內容；用一張 <code>100vh</code> 行銷橫幅把文章往下推，只會浪費讀者的第一個畫面。
    </div>
    <div class="gfd-code-drawer">
      <button type="button" class="gfd-code-toggle" data-gfd-code-toggle aria-expanded="false">檢視 HTML + CSS 原始碼範例 ▾</button>
      <div class="gfd-code-panel" data-gfd-code-panel hidden>
        <div data-gfd-code="cliche" hidden>
<pre><code>&lt;!-- 反例：50/50 切版 + 眉標膠囊 + 空話 + 雙按鈕 + 底部 KPI 條 --&gt;
&lt;section class="split-hero"&gt;
  &lt;div&gt;
    &lt;span class="eyebrow-pill"&gt;01 · NEXT-GEN AUDIO&lt;/span&gt;
    &lt;h1&gt;重新定義聲音&lt;br&gt;&lt;em&gt;為現代工藝而生&lt;/em&gt;&lt;/h1&gt;
    &lt;p&gt;以無縫聲學工程全面昇華你的聆聽體驗...&lt;/p&gt;
    &lt;div class="btn-row"&gt;&lt;button&gt;立即預購&lt;/button&gt;&lt;button&gt;觀看形象片&lt;/button&gt;&lt;/div&gt;
  &lt;/div&gt;
  &lt;div class="media-box"&gt;&lt;span class="badge"&gt;LIVE 預覽&lt;/span&gt;&lt;/div&gt;
&lt;/section&gt;
&lt;div class="kpi-strip-4col"&gt;...&lt;/div&gt;</code></pre>
        </div>
        <div data-gfd-code="hero">
<pre><code>&lt;!-- 建議寫法：無框 y=0 導覽列、全寬巨型標題、精簡利益文案、單一 CTA --&gt;
&lt;section class="hero"&gt;
  &lt;header class="top-nav"&gt;
    &lt;a class="wordmark" href="/"&gt;Pelagic&lt;/a&gt;
    &lt;nav&gt;&lt;a href="#monitors"&gt;監聽喇叭&lt;/a&gt;&lt;a href="#acoustics"&gt;聲學測試&lt;/a&gt;&lt;/nav&gt;
  &lt;/header&gt;
  &lt;h1&gt;聽見空間，而非箱體。&lt;/h1&gt;
  &lt;p&gt;每對近場監聽喇叭皆於無響室逐一校準，讓你的混音在任何播放設備上都準確還原。&lt;/p&gt;
  &lt;a class="cta" href="#listen"&gt;預約試聽場次&lt;/a&gt;
&lt;/section&gt;
/* .hero h1 { font-size: clamp(3.5rem, 7.5vw, 8rem); line-height: 0.94; letter-spacing: -0.04em; } */</code></pre>
        </div>
        <div data-gfd-code="editorial" hidden>
<pre><code>&lt;!-- 部落格、文件、新聞與工作台：直接省略 100vh 行銷 Hero --&gt;
&lt;header class="masthead"&gt;
  &lt;h1&gt;聲學實驗室筆記&lt;/h1&gt;
  &lt;nav&gt;&lt;a href="/reports"&gt;實測報告&lt;/a&gt;&lt;a href="/archive"&gt;歸檔&lt;/a&gt;&lt;/nav&gt;
&lt;/header&gt;
&lt;main class="story-grid"&gt;
  &lt;article class="lead-story"&gt;
    &lt;h2&gt;為何小型控制室在 80 Hz 以下容易出現低頻塌陷&lt;/h2&gt;
    &lt;p&gt;牆面反射波會在直達聲抵達工作桌之前抵銷基頻。&lt;/p&gt;
  &lt;/article&gt;
&lt;/main&gt;</code></pre>
        </div>
      </div>
    </div>
  </div>
  <div class="gfd-foot">
    <span>互動 HTML 範例 · 對應 SKILL 第 1、2、4 節</span>
    <span>資料來源：GOOGLE-GEMINI/DEMOLAB SKILL.MD</span>
  </div>
</section>

<p class="mfig-bridge">對比通過版本的 HTML 就會發現，這份技能的核心其實是減法：把裝飾性的介面外殼刪乾淨，讓比例、字體與真實內容撐起整個畫面。</p>

<section class="mfig-lead">
  <div class="mfig-lead-head">
    <span class="card-tag">技能架構 // 00</span>
    <p class="mfig-lead-kicker">一份 Markdown、五組可檢查約束，再加上一個強制視覺巡檢迴圈。</p>
    <h3 class="mfig-lead-title">確立視覺方向、清掉裝飾外殼、實拍像素驗證。</h3>
    <p class="mfig-lead-sub">gemini-frontend-design 如何把主觀的設計直覺，轉譯成編碼代理能確實執行的規則。</p>
  </div>
  <div class="mfig-lead-grid">
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/></svg></div>
      <div class="mfig-tag">方向 // 尺度</div>
      <h4>依主題定色與三字級紀律</h4>
      <p>擺脫米白與霓虹慣性，鎖定最多 2 套字體與 3 個正文字級，並讓首屏結構完全貼合頁面用途。</p>
      <div class="mfig-meta">第 1–2 節 · TOKEN 與版面</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9 12l2 2 4-4"/></svg></div>
      <div class="mfig-tag">圖像 // 去雜訊</div>
      <h4>克制動效與零裝飾膠囊</h4>
      <p>140–240 ms ease-out 轉場、客製化圖像，嚴禁眉標、裝飾標籤、按鈕牆、巢狀卡片牢籠與空話文案。</p>
      <div class="mfig-meta">第 3–4 節 · 動效與文案</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg></div>
      <div class="mfig-tag">驗證 // 多視口</div>
      <h4>實機截圖與全頁視覺審查</h4>
      <p>啟動本地伺服器擷取桌面首屏、桌面捲動後區段與 390×844 手機畫面，檢查碰撞與溢位後一次修齊。</p>
      <div class="mfig-meta">第 5 節 · 交付前視覺巡檢</div>
    </div>
  </div>
  <div class="mfig-lead-flow mfig-scroll">
    <svg class="mfig-svg" viewBox="0 0 840 192" role="img" aria-labelledby="gfd-eval-title gfd-eval-desc">
      <title id="gfd-eval-title">Gemini Frontend Design 盲測偏好比例</title>
      <desc id="gfd-eval-desc">橫向長條圖顯示 DemoLab 盲測結果：gemini-frontend-design 對比無技能時偏好率 67%，對比熱門第三方前端設計技能時偏好率 75%，座標軸由 0% 至 100% 完整呈現。</desc>
      <text x="24" y="18" class="f" font-size="7.5" letter-spacing="1.2">盲測偏好比例 · 0% 至 100% 完整座標軸</text>
      <text x="816" y="18" class="f" font-size="7.5" text-anchor="end" letter-spacing="1">DEMOLAB 基準評測</text>
      <line x1="24" y1="26" x2="816" y2="26" class="rule"/>
      <line x1="260" y1="40" x2="260" y2="146" class="rule"/>
      <line x1="385" y1="40" x2="385" y2="146" class="dash"/>
      <line x1="510" y1="40" x2="510" y2="146" class="dash"/>
      <line x1="635" y1="40" x2="635" y2="146" class="dash"/>
      <line x1="760" y1="40" x2="760" y2="146" class="rule-soft"/>
      <text x="24" y="70" class="t" font-size="10.5" font-weight="700">對比無前端技能</text>
      <text x="24" y="84" class="m" font-size="7.5">Gemini 4 原生基線</text>
      <rect x="260" y="56" width="500" height="22" fill="#E4E3DC"/>
      <rect x="260" y="56" width="335" height="22" fill="#4A4944"/>
      <text x="605" y="71" class="t mono" font-size="11" font-weight="800">67%</text>
      <text x="24" y="120" class="t" font-size="10.5" font-weight="700">對比第三方前端技能</text>
      <text x="24" y="134" class="m" font-size="7.5">熱門外部設計技能基線</text>
      <rect x="260" y="106" width="500" height="22" fill="#E4E3DC"/>
      <rect x="260" y="106" width="375" height="22" fill="#1C1C1A"/>
      <circle cx="635" cy="117" r="4.6" fill="#1C1C1A"/>
      <circle cx="635" cy="117" r="8.2" fill="none" stroke="#1C1C1A" stroke-width="1"/>
      <text x="652" y="121" class="t mono" font-size="11" font-weight="800">75%</text>
      <text x="260" y="160" class="f" font-size="7.2" text-anchor="middle">0%</text>
      <text x="385" y="160" class="f" font-size="7.2" text-anchor="middle">25%</text>
      <text x="510" y="160" class="f" font-size="7.2" text-anchor="middle">50% 均勢線</text>
      <text x="635" y="160" class="f" font-size="7.2" text-anchor="middle">75%</text>
      <text x="760" y="160" class="f" font-size="7.2" text-anchor="middle">100%</text>
      <text x="420" y="182" class="f" font-size="6.8" text-anchor="middle" letter-spacing="0.6">橫向長條圖 · 最深墨色代表最高勝率 · 資料來源：GOOGLE-GEMINI/DEMOLAB README</text>
    </svg>
  </div>
  <p class="mfig-lead-note"><b>為什麼需要模型專屬技能：</b>每個模型家族都有自己固有的設計癖好。<code>gemini-frontend-design</code> 直接點名並校正這些反射動作，而不是重複「做得乾淨現代一點」這類空泛指示。</p>
</section>

## 1. 視覺方向與嚴格的三字級排版紀律

`SKILL.md` 第一節同時對準兩個最常見的失控點：**配色反射**與**字級膨脹**。

在色彩上，它點破 LLM 最愛自動套用的兩組慣性配色：只要提示詞出現「工藝」、「手作」、「餐飲」或「溫暖」，模型就會反射性端出米白配赤陶色；談到科技就端出深灰配霓虹紫光暈。除非需求明確指定，否則應從**主題真實的材質、場域與受眾**長出配色——例如深焙、森林、深墨或深海藍、冷調建築石材或銀灰、日光粉彩，或俐落的美術館白底。定義清楚的 `:root` 變數（背景、次要底色、主文、符合 WCAG AA `4.5:1` 對比的次要文字，以及**一個有意識的主強調色**）。

在字體排版上，規則明確到可以直接寫進 linter：

- **全站最多 2 套字體家族**：單一多字重無襯線字體，或有明確意圖的雙字體配對。**禁止為了價格、計時器或計數器額外載入第 3 套等寬字體**——改用正文字體搭配 `font-variant-numeric: tabular-nums`（除非做的是程式碼、文件或終端工具）。
- **正文區域嚴格鎖定最多 3 個字級**（`--text-heading`、`--text-body`、`--text-sm`）。`<h3>`、按鈕與標籤靠**字重、字體家族與顏色**拉開層次，不要隨手發明 `20px–24px` 的中間字級（只有在明確要求高密度儀表板或多欄資料表時，才允許第 4 個緊湊字級）。
- **首屏保留表現自由**：首屏主標題 `<h1>` 與導覽列品牌字標不計入三字級上限，可以放心放大建立建築感，但**首屏內禁止出現小於 `13px`（`0.8125rem`）的微字**。
- **段落與清單等尺**：所有正文段落與條列清單維持同一字級（不要把第一段放大成 `.lead`，又把條列清單縮成圖說大小），行寬控制在 `<= 65ch`，UI 標籤與表頭使用自然大小寫（sentence case），避免過度拉寬字距的 `ALL CAPS` 微標。

直接操作下面的互動實驗室，切換「嚴守三字級」與「失控七字級」，打開「檢視計算字級」開關，並觀察即時跳動數字在 `tabular-nums` 下的欄位穩定度。

<section class="gfd-demo" data-gfd-type aria-labelledby="gfd-type-title">
  <div class="gfd-head">
    <div class="gfd-head-meta">
      <span class="card-tag">LIVE EXHIBIT // 01 · 三字級紀律與 TABULAR-NUMS</span>
      <h3 class="gfd-title" id="gfd-type-title">靠字重與明度建立層次，而非七種臨時字級</h3>
      <p class="gfd-sub">觀察表格中即時變動的數字，如何在不引入第三套等寬字體的情況下保持垂直對齊。</p>
    </div>
    <div class="gfd-seg" role="tablist" aria-label="字級紀律模式">
      <button type="button" role="tab" aria-selected="true" data-gfd-type-mode="strict">嚴守三字級</button>
      <button type="button" role="tab" aria-selected="false" data-gfd-type-mode="chaotic">失控七字級</button>
    </div>
  </div>
  <div class="gfd-body">
    <div class="gfd-type-bar">
      <label class="gfd-switch">
        <input type="checkbox" data-gfd-inspect />
        <span class="gfd-track" aria-hidden="true"></span>
        <span>檢視計算字級標記</span>
      </label>
    </div>
    <div class="gfd-type-sheet" data-gfd-type-sheet data-mode="strict" data-inspect="false">
      <p class="gfd-ts-h2">區域軌道運輸尖峰運量 <span class="gfd-size-pill">--text-heading · 24px</span></p>
      <p class="gfd-ts-lead">沿海通勤走廊於平日尖峰維持每 12 分鐘一班的固定班距，讓月台候車密度保持在可預測範圍內。 <span class="gfd-size-pill">--text-body · 15px</span></p>
      <p class="gfd-ts-h3">調度優先順序 <span class="gfd-size-pill">--text-body · 15px · 700</span></p>
      <ul class="gfd-ts-list">
        <li>接駁公車發車時間對齊列車到站後四分鐘內完成轉乘。 <span class="gfd-size-pill">--text-body · 15px</span></li>
        <li>即時延誤秒數與載客數據跳動時，欄位寬度不應左右晃動。</li>
      </ul>
      <table class="gfd-ts-table">
        <thead>
          <tr>
            <th>運輸走廊 <span class="gfd-size-pill">--text-sm · 13px</span></th>
            <th class="gfd-ts-num">每小時人次</th>
            <th class="gfd-ts-num">負載指標</th>
            <th class="gfd-ts-num">準點率</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>北港海岸線</td>
            <td class="gfd-ts-num" data-gfd-tick>1,118.40</td>
            <td class="gfd-ts-num" data-gfd-tick>42.11</td>
            <td class="gfd-ts-num" data-gfd-tick>98.1%</td>
          </tr>
        </tbody>
      </table>
    </div>
    <div class="gfd-type-tally">
      <div class="gfd-tally-cell">
        <div class="gfd-tally-k">正文字級數量</div>
        <div class="gfd-tally-v" data-gfd-out="sizes">3</div>
      </div>
      <div class="gfd-tally-cell">
        <div class="gfd-tally-k">使用字體家族</div>
        <div class="gfd-tally-v" data-gfd-out="fonts">1</div>
      </div>
      <div class="gfd-tally-cell">
        <div class="gfd-tally-k">數字對齊方式</div>
        <div class="gfd-tally-v" data-gfd-out="jitter" data-strict-label="0 px（tabular-nums）" data-chaotic-label="額外載入第 3 套等寬字">0 px（tabular-nums）</div>
      </div>
    </div>
  </div>
  <div class="gfd-foot">
    <span>互動字體排版實驗 · 對應第 1 節</span>
    <span>最多 2 套字體 · 最多 3 個正文字級 · 行寬 &lt;= 65CH</span>
  </div>
</section>

用極簡的 `:root` CSS 變數就能從第一行起把這套紀律釘死：

```css
:root {
  /* 依主題定義語意配色（示範：冷調建築石材） */
  --bg: #f7f7f5;
  --surface: #eeede9;
  --text: #15171a;
  --muted: #525861;        /* 對 --bg 滿足 WCAG AA >= 4.5:1 對比 */
  --accent: #1d4ed8;       /* 單一有意識的主強調色 */

  /* 嚴格三字級正文尺度（首屏 H1 與導覽列品牌字標除外） */
  --text-heading: 1.5rem;  /* 24px：章節 h2 */
  --text-body: 0.9375rem;  /* 15px：h3（加粗）、段落、清單、按鈕 */
  --text-sm: 0.8125rem;    /* 13px：表頭、圖說、輔助說明 */
}

p, li {
  font-size: var(--text-body);
  max-width: 65ch;
}

.metric, td.numeric {
  font-variant-numeric: tabular-nums; /* 無須引入第 3 套等寬字即可對齊數字 */
}
```

## 2. 讓首屏對齊頁面型態，並告別 50/50 切版

第二節明確劃分「即時進入型」與「適合 Hero 型」兩類頁面，並直接點名揚棄千篇一律的 `50/50` 雙欄切版。

| 頁面型態 | 首屏規則 | 撐起第一畫面的元素 |
| :--- | :--- | :--- |
| **部落格、新聞、技術文件、儀表板、索引頁、工具、履歷** | **完全省略行銷 Hero 橫幅**，絕不把文章、控制項或資料推到 `100vh` 之下。 | 鮮明的刊頭比例、俐落的網格張力、頭條或即時工作區。 |
| **品牌、產品、電商、活動、作品集、長篇專題** | **採用非切欄的滿版 Hero**，背景或圖像自然出血至 `y = 0` 並置於無框導覽列後方。 | 巨型顯示標題（`clamp(3.5rem, 7.5vw, 8rem)`、行高 `0.9–1.0`）、25 字內輔助文案、單一主 CTA。 |

針對需要 Hero 的頁面，技能提供四種可自由混搭的空間構圖方向（而非機械對應產業）：

1. **置中巨型標題 + 寬幅互動舞台**：`<h1>` 橫跨視口 `70%–92%`（甚至把去背圖像或動態元件直接嵌進標題文字行中），下方緊接 `80%–100%` 寬度的實作工作台或視覺預覽。
2. **全出血攝影或動態畫布接管**：從 `top: 0` 鋪滿 `100dvh` 的影像或互動 Canvas，在乾淨的高對比留白處（例如下三分之一或正中央）放置標題與 CTA。
3. **景深圖層與前景遮蔽**：讓超大字體橫貫畫面並透過 `z-index` 位於去背主角**後方**，標題與行動按鈕錨定於底部地平線。
4. **滿牆海報或對角線編舞**：高張力堆疊的海報排版、大膽色塊分區、頂部繪畫感漸層，或利用開放留白製造對角線張力。

更重要的是：**首屏之後必須維持同等級的設計野心。** 不要第一屏氣勢磅礡，第二屏就立刻掉回無聊的三欄帶框卡片列，應穿插滿版展示段、非對稱編輯切欄、互動工具與專注閱讀區段。

## 3. 具藝術指導感的圖像與節制動效

第三節把視覺素材與轉場動畫講得非常具體：

- **客製圖像**：在高密度工作台中不要硬塞會干擾操作的裝飾照片。需要圖像時，為每個項目生成**獨一無二的客製素材**，長寬比（`16:9`、`4:5`、`3:2`、`1:1`）嚴格貼合容器，存於專案相對路徑（不可亂猜外部網址或寫死本機路徑），並在構圖時預留乾淨的主體與背景分離，讓覆蓋文字不需靠一層混濁的全螢幕黑幕就能滿足 WCAG AA 對比。
- **捲動節奏**：只在能幫敘事加分的段落加入固定舞台或捲動連動效果（`animation-timeline` / `requestAnimationFrame`）；工具頁、新聞流、文件與側欄選單應保持原生、即時的捲動手感。
- **精準微轉場**：互動轉場維持在 **`140ms–240ms`**，採用俐落的 ease-out 曲線（如 `cubic-bezier(0.22, 1, 0.36, 1)`），只對 `transform`、`opacity`、`clip-path` 做動畫；**禁止 `transition: all`**、禁止無意義的靜止上下漂浮迴圈，並務必實作 `@media (prefers-reduced-motion: reduce)`。

把滑鼠移到或點擊下方兩張卡片，實際體會遲鈍的 `ease-in` + 待機漂浮與 `180ms` 精準緩出的體感落差，再切換減少動態效果開關驗證。

<section class="gfd-demo" data-gfd-motion data-reduced="false" aria-labelledby="gfd-motion-title">
  <div class="gfd-head">
    <div class="gfd-head-meta">
      <span class="card-tag">LIVE EXHIBIT // 02 · 校準動效對照</span>
      <h3 class="gfd-title" id="gfd-motion-title">180 ms 俐落緩出 vs. 遲鈍待機漂浮</h3>
      <p class="gfd-sub">懸停或點擊兩側舞台感受差異，並可手動模擬 prefers-reduced-motion。</p>
    </div>
    <label class="gfd-switch">
      <input type="checkbox" data-gfd-reduce />
      <span class="gfd-track" aria-hidden="true"></span>
      <span>模擬減少動態效果</span>
    </label>
  </div>
  <div class="gfd-body">
    <div class="gfd-motion-grid">
      <div class="gfd-motion-box">
        <div class="gfd-motion-label">反例 · 620MS EASE-IN · TRANSITION: ALL · 待機漂浮</div>
        <div class="gfd-motion-stage" data-gfd-stage tabindex="0" role="button" aria-label="觸發遲鈍動效示範">
          <div class="gfd-motion-card gfd-motion-card--bad">
            <strong style="display:block;font-size:12.5px;color:var(--mono-ink);">待機漂浮卡片</strong>
            <span style="font-size:11px;color:var(--mono-label);">起步遲疑，靜止時仍不斷晃動干擾閱讀。</span>
          </div>
        </div>
      </div>
      <div class="gfd-motion-box">
        <div class="gfd-motion-label">目標 · 180MS CUBIC-BEZIER(0.22, 1, 0.36, 1) · 明確屬性</div>
        <div class="gfd-motion-stage" data-gfd-stage tabindex="0" role="button" aria-label="觸發校準動效示範">
          <div class="gfd-motion-card gfd-motion-card--good">
            <strong style="display:block;font-size:12.5px;color:var(--mono-ink);">精準即時回饋</strong>
            <span style="font-size:11px;color:var(--mono-label);">起步俐落、收尾乾脆，靜止時完全安定。</span>
          </div>
        </div>
      </div>
    </div>
  </div>
  <div class="gfd-foot">
    <span>互動動效實驗 · 對應第 3 節</span>
    <span>禁用 TRANSITION: ALL · 尊重 PREFERS-REDUCED-MOTION</span>
  </div>
</section>

```css
.interactive-card {
  /* 明確列舉屬性，絕不寫 transition: all */
  transition:
    transform 180ms cubic-bezier(0.22, 1, 0.36, 1),
    opacity 180ms cubic-bezier(0.22, 1, 0.36, 1),
    border-color 180ms cubic-bezier(0.22, 1, 0.36, 1);
}

@media (prefers-reduced-motion: reduce) {
  .interactive-card {
    transition-duration: 0.01ms;
    animation: none;
  }
}
```

## 4. 必須避開的介面與文案反模式

第四節是整份技能最鋒利的手術刀，每一項都精準命中「一看就知道是 AI 生的」視覺破綻：

1. **禁止標題前眉標、裝飾性膠囊標籤與 Hero 底部規格條**：每個區段直接以 `<h1>` 或 `<h2>` 開場；帶框膠囊與標籤只留給真正可互動的控制項，或資料表／API 文件裡的語意狀態欄。
2. **禁止按鈕牆與巢狀卡片牢籠**：行銷與內容區段**最多放一顆主要 CTA 按鈕**。需要切換模式、篩選或尺寸時，使用**相連的分段切換器（segmented toggle）、分頁、單選鈕、開關或 `<select>`**，而不是排成一排的獨立邊框按鈕。區隔內容靠留白、`1px` 分隔線或淡色底層，而不是卡片裡面再套卡片。
3. **禁止裝飾編號與假遙測點**：若非真正的步驟順序，不要在標題前加上 `01`、`02`、`[ 01 / 04 ]` 或羅馬數字；拿掉假的 `LIVE` 綠點、`SCROLL` 提示或旋轉側邊字。
4. **直球、利益導向的真實文案**：刪掉宣言體、空話（例如「無縫」、「昇華」、「重新定義」）與疊床架屋的形容詞；標題寫使用者得到的好處（例如「輕量機身」，而非「2.6 kg 機殼質量」），保持標題完整不插入 `<br><em>` 斷句斜體，並避免在生成的介面文案裡濫用破折號。

逐一撥動下面「互動去雜訊實驗」的五個開關，親眼看同一個 HTML 元件從 AI 雜訊回歸俐落高訊噪比。

<section class="gfd-demo" data-gfd-strip aria-labelledby="gfd-strip-title">
  <div class="gfd-head">
    <div class="gfd-head-meta">
      <span class="card-tag">LIVE EXHIBIT // 03 · 互動去雜訊實驗</span>
      <h3 class="gfd-title" id="gfd-strip-title">逐一剝除五種 AI 介面套路</h3>
      <p class="gfd-sub">個別切換每條規則，或一鍵全開，觀察訊噪比如何立刻拉升。</p>
    </div>
    <button type="button" class="gfd-code-toggle" data-gfd-strip-all data-clean-label="一鍵套用全部 5 條" data-reset-label="還原為雜亂狀態">一鍵套用全部 5 條</button>
  </div>
  <div class="gfd-body">
    <div class="gfd-strip-grid">
      <div class="gfd-switches">
        <label class="gfd-switch-card">
          <input type="checkbox" data-gfd-rule="eyebrow" />
          <div>
            <strong>1. 移除眉標、假 <code>01</code> 編號與 <code>LIVE</code> 圓點</strong>
            <span>直接由標題開啟整個區塊。</span>
          </div>
        </label>
        <label class="gfd-switch-card">
          <input type="checkbox" data-gfd-rule="chips" />
          <div>
            <strong>2. 移除裝飾性非互動膠囊標籤</strong>
            <span>改以單純字體層級呈現輔助資訊。</span>
          </div>
        </label>
        <label class="gfd-switch-card">
          <input type="checkbox" data-gfd-rule="cages" />
          <div>
            <strong>3. 攤平巢狀卡片邊框牢籠</strong>
            <span>改用留白與 1px 細分隔線界定群組。</span>
          </div>
        </label>
        <label class="gfd-switch-card">
          <input type="checkbox" data-gfd-rule="wall" />
          <div>
            <strong>4. 收斂按鈕牆與次要競爭 CTA</strong>
            <span>換成相連分段切換器搭配單一主要按鈕。</span>
          </div>
        </label>
        <label class="gfd-switch-card">
          <input type="checkbox" data-gfd-rule="copy" />
          <div>
            <strong>5. 將規格空話改寫為利益導向文案</strong>
            <span>拿掉 <code>&lt;br&gt;&lt;em&gt;</code> 斜體斷句、浮誇形容詞與破折號。</span>
          </div>
        </label>
      </div>
      <div class="gfd-specimen" data-gfd-specimen data-strip-eyebrow="false" data-strip-chips="false" data-strip-cages="false" data-strip-wall="false" data-strip-copy="false">
        <div class="gfd-sp-eyebrow">
          <span class="gfd-sp-live-dot" aria-hidden="true"></span>
          <span>01 / 04 · LIVE 硬體規格</span>
        </div>
        <h4 class="gfd-sp-h" data-gfd-sp-title data-dirty="256 GB RAM 級距<br><em>為無縫 AI 重新定義</em>" data-clean="在本地端即時運行大型模型，無須等待雲端">256 GB RAM 級距<br><em>為無縫 AI 重新定義</em></h4>
        <div class="gfd-sp-chips">
          <span class="gfd-sp-chip">旗艦等級</span>
          <span class="gfd-sp-chip">靜音散熱</span>
          <span class="gfd-sp-chip">專業認證</span>
        </div>
        <p class="gfd-sp-copy" data-gfd-sp-copy data-dirty="全面昇華你的次世代工作流 — 極致精工、超低噪音的旗艦工作站，專為無縫開發體驗量身打造。" data-clean="直接將 70B 參數權重載入統一記憶體，同時把風扇聲壓在安靜圖書館水準之下。">全面昇華你的次世代工作流 — 極致精工、超低噪音的旗艦工作站，專為無縫開發體驗量身打造。</p>
        <div class="gfd-sp-cage">
          <div class="gfd-sp-cage-inner">
            <div style="font-size:12px;font-weight:600;color:#17191c;">記憶體配置</div>
            <div class="gfd-sp-wall" data-gfd-tier-group>
              <button type="button">64 GB</button>
              <button type="button" class="is-on">128 GB</button>
              <button type="button">256 GB</button>
              <button type="button">512 GB</button>
            </div>
            <div class="gfd-sp-clean-seg" role="group" aria-label="記憶體配置" data-gfd-tier-group>
              <button type="button">64 GB</button>
              <button type="button" class="is-on">128 GB</button>
              <button type="button">256 GB</button>
              <button type="button">512 GB</button>
            </div>
          </div>
        </div>
        <div class="gfd-sp-actions">
          <button type="button" class="gfd-sp-cta">客製工作站</button>
          <button type="button" class="gfd-sp-ghost">下載規格書</button>
        </div>
      </div>
    </div>
  </div>
  <div class="gfd-foot">
    <span>已套用去雜訊規則：<strong data-gfd-strip-score>0 / 5</strong></span>
    <span>第 4 節 · 零裝飾雜訊與利益導向文案</span>
  </div>
</section>

## 5. 交付前檢核表與全頁視覺審查

最後一節讓這份技能從單純的提示詞升級成**可驗證的交付迴圈**。任務收尾前，代理必須先逐條盤點程式碼與文案，接著啟動本地開發伺服器，實際擷取並親眼檢查**三個視角**：

1. **桌面首屏視口**：單行導覽列、貼齊 `y = 0` 的滿版或內容優先網格、零 `< 13px` 微字。
2. **桌面捲動後的下方區段**：固定導覽列捲動後有乾淨的表面區隔、從頭到尾維持一致的設計質感與三字級層次。
3. **`390×844` 手機視口**：零水平捲軸溢位、大標題不被裁切、元件正確折行堆疊。

下方這份互動檢核表完整對應 `SKILL.md` 第五節，可直接拿來當作上線前的最後把關。

<section class="gfd-demo" data-gfd-audit aria-labelledby="gfd-audit-title">
  <div class="gfd-head">
    <div class="gfd-head-meta">
      <span class="card-tag">LIVE EXHIBIT // 04 · 交付前檢核表</span>
      <h3 class="gfd-title" id="gfd-audit-title">網頁交付前的八道閘門</h3>
      <p class="gfd-sub">對應 SKILL.md 第 5 節，涵蓋程式碼紀律與實際渲染視口檢查。</p>
    </div>
  </div>
  <div class="gfd-body">
    <div class="gfd-audit-bar">
      <div class="gfd-audit-track"><div class="gfd-audit-fill" data-gfd-audit-fill></div></div>
      <span class="gfd-audit-score" data-gfd-audit-score>0 / 8</span>
    </div>
    <div class="gfd-audit-list">
      <label class="gfd-audit-item"><input type="checkbox" /><span><strong>首屏型態適配：</strong>內容／工作台頁面省略 Hero；Hero 頁出血至 <code>y = 0</code>、副標簡短、單一主 CTA。</span></label>
      <label class="gfd-audit-item"><input type="checkbox" /><span><strong>字體排版紀律：</strong>最多 2 套字體、最多 3 個正文字級、使用 <code>tabular-nums</code>、首屏零 &lt; 13px 微字。</span></label>
      <label class="gfd-audit-item"><input type="checkbox" /><span><strong>零裝飾介面雜訊：</strong>無眉標、無裝飾膠囊、無假 <code>01</code>／<code>LIVE</code>、無按鈕牆與巢狀卡片框。</span></label>
      <label class="gfd-audit-item"><input type="checkbox" /><span><strong>文案與轉場衛生：</strong>利益導向完整標題、無多餘破折號、明確轉場屬性、支援減少動態效果。</span></label>
      <label class="gfd-audit-item"><input type="checkbox" /><span><strong>桌面首屏截圖：</strong>單行導覽列、品牌字標醒目、文字與圖像零碰撞。</span></label>
      <label class="gfd-audit-item"><input type="checkbox" /><span><strong>桌面捲動截圖：</strong>捲動後導覽列背景分離清楚、全頁一路到頁尾維持同等質感。</span></label>
      <label class="gfd-audit-item"><input type="checkbox" /><span><strong>手機 390×844 截圖：</strong>零水平溢位、大標題字詞未被截斷。</span></label>
      <label class="gfd-audit-item"><input type="checkbox" /><span><strong>單次集中修整：</strong>截圖發現的版面瑕疵在單一聚焦回合內全數修畢。</span></label>
    </div>
  </div>
  <div class="gfd-foot">
    <span>互動交付檢核 · 對應第 5 節</span>
    <span>桌面首屏 · 桌面捲動區段 · 手機 390×844</span>
  </div>
</section>

## 安裝方式，以及如何與既有設計系統共存

`gemini-frontend-design` 採用開放的 [Agent Skills](https://agentskills.io/) 格式，可依你使用的編碼代理直接安裝：

```sh
# Vercel skills CLI
npx skills add google-gemini/demolab --skill gemini-frontend-design

# Context7 skills CLI
npx ctx7 skills install /google-gemini/demolab gemini-frontend-design

# Antigravity（AGY CLI）
agy plugin install https://github.com/google-gemini/demolab
```

如果你維護的是已經有成熟視覺規範的產品或刊物，第一節裡有兩句前提特別值得畫線：

> *「在既有程式碼庫中，尊重其既定的框架與設計 Token。」*  
> *「尊重明確的風格要求；若未指定，則從主題本身推導美學。」*

就拿你正在閱讀的這一頁來說，**DEV ARTISAN // JOURNAL** 本身採用 `alex-trinity-block-style` 單色編輯系統，刻意保留了等寬目錄標記、`0.7px` 細線框與編號展件語彙。`gemini-frontend-design` 並不是要代理把所有專案強行洗成單一風格；它最強的威力在全新網站、產品頁、改版重做與互動原型——而它強調的首屏適配、`tabular-nums`、明確 CSS 轉場、相連分段切換器與多視口截圖巡檢，則是任何既有專案都能立刻受益的工程紀律。

<p class="mfig-source-note"><span class="mfig-source-label">原始出處</span> <a href="https://github.com/google-gemini/demolab/blob/main/skills/gemini-frontend-design/SKILL.md">google-gemini/demolab — skills/gemini-frontend-design/SKILL.md（v1.0.0，Apache-2.0）</a> 與 <a href="https://github.com/google-gemini/demolab">DemoLab README</a>。</p>

<script src="/js/gemini-frontend-design-demo.js" defer></script>
