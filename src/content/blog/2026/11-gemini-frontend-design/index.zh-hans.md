---
title: "Gemini Frontend Design：用一份 Skill 根治 AI 网页套版与排版失控"
description: "以交互式 HTML 示例完整拆解 Google Gemini 开源的 gemini-frontend-design 技能：包含实时切换的首屏架构实验室、三字级排版实验、去杂讯开关、克制动效对照与上线前核查表。"
pubDate: 2026-11-28T19:52:22+01:00
category: "Design"
tags: ["前端设计", "设计系统", "HTML", "CSS", "编码代理", "Gemini"]
keywords: ["gemini-frontend-design", "Agent Skills", "AI 编程智能体", "排版纪律", "设计系统", "前端架构", "Context Engineering", "AI 工程师", "资深前端工程师", "Frontend Architecture"]
featured: false
author: "Alex.Hsiao"
readTime: "12 分钟"
cardImage: "./cover.webp"
cardImageAlt: "对比杂乱的 AI 默认五五分栏首页与遵循 gemini-frontend-design 的满版巨型标题排版，下方并列 DemoLab 盲测 67% 与 75% 偏好柱状图"
---

# Gemini Frontend Design：用一份 Skill 根治 AI 网页套版与排版失控

让编码代理在没有设计方向的情况下写一个产品页，几乎还没输出第一个 token 就能猜到结果：米白配赤陶色（或深石板配霓虹紫光晕）、标题上方挂着一颗 `01 // FEATURED` 眉标胶囊、左文右图的 `50/50` 分栏、两颗互相抢戏的按钮、底部硬塞四栏 KPI 数据条、整页冒出七种临时字号、卡片里再包一层卡片，以及写在每个 hover 上的 `transition: all`。

Google Gemini 团队在 [google-gemini/demolab](https://github.com/google-gemini/demolab) 开源了 [`gemini-frontend-design`](https://github.com/google-gemini/demolab/blob/main/skills/gemini-frontend-design/SKILL.md)（Apache-2.0，v1.0.0），专门针对这些模型反射习惯下重手。这份技能不空谈“设计品味”，而是把美感拆成五组可核查的结构规则：**首屏匹配内容形态、正文严守三字级、彻底清除装饰性 UI 杂讯、动效控制在精准区间，以及交付前必须实拍截图巡检多个视口。** 根据 DemoLab 公布的盲测结果，使用该技能生成的前端设计，对比无技能时有 **67%** 获得用户偏好，对比热门第三方前端设计技能更有 **75%** 胜出。

<p class="mfig-source-note"><span class="mfig-source-label">SKILL 原文链接</span> <a href="https://github.com/google-gemini/demolab/blob/main/skills/gemini-frontend-design/SKILL.md">github.com/google-gemini/demolab/blob/main/skills/gemini-frontend-design/SKILL.md</a> · <a href="https://github.com/google-gemini/demolab">DemoLab 仓库主页</a></p>

在逐条拆解之前，先直接体验下面第一个交互式 HTML 示例。切换三种首屏架构，并展开查看背后的语义 HTML 与 CSS。

<section class="gfd-demo" data-gfd-hero aria-labelledby="gfd-hero-title">
  <div class="gfd-head">
    <div class="gfd-head-meta">
      <span class="card-tag">LIVE EXHIBIT // 00 · 首屏架构与形态适配</span>
      <h3 class="gfd-title" id="gfd-hero-title">同一份需求，三种首屏开场</h3>
      <p class="gfd-sub">实时切换 AI 默认反射、满版巨型标题 Hero，以及舍弃 Hero 的内容优先版型。</p>
    </div>
    <div class="gfd-seg" role="tablist" aria-label="首屏排版模式">
      <button type="button" role="tab" aria-selected="false" data-gfd-tab="cliche">AI 默认套版</button>
      <button type="button" role="tab" aria-selected="true" data-gfd-tab="hero">满版 Hero</button>
      <button type="button" role="tab" aria-selected="false" data-gfd-tab="editorial">内容优先</button>
    </div>
  </div>
  <div class="gfd-body">
    <div class="gfd-viewport">
      <!-- Scene A: AI Default -->
      <div class="gfd-scene gfd-scene-cliche" data-gfd-scene="cliche">
        <div class="gfd-cliche-nav">
          <span class="gfd-cliche-brand">Solstice Acoustic</span>
          <div class="gfd-cliche-links"><span>功能</span><span>规格</span><span>方案</span></div>
        </div>
        <div class="gfd-cliche-grid">
          <div>
            <span class="gfd-cliche-eyebrow">01 · NEXT-GEN AUDIO</span>
            <p class="gfd-cliche-h">重新定义声音<br><em>为现代工艺而生</em></p>
            <p class="gfd-cliche-p">以无缝声学工程全面升华你的聆听体验，结合手工温润质感与极致精炼的匠心硬件架构，为各地创作者打造卓越流程。</p>
            <div class="gfd-cliche-btns">
              <span class="gfd-cliche-btn1">立即预订</span>
              <span class="gfd-cliche-btn2">观看宣传片</span>
            </div>
          </div>
          <div class="gfd-cliche-media">
            <span class="gfd-cliche-badge">● LIVE 预览</span>
            <span style="font-size:11px;color:#4b3d2f;font-weight:600;">50/50 右栏图片框</span>
          </div>
        </div>
        <div class="gfd-cliche-kpis">
          <div><strong>2.6 kg</strong><span>箱体重量</span></div>
          <div><strong>98 dB</strong><span>动态范围</span></div>
          <div><strong>48 hr</strong><span>电池续航</span></div>
          <div><strong>0.01%</strong><span>谐波失真</span></div>
        </div>
      </div>
      <!-- Scene B: Gemini Frontend Design Monumental Hero -->
      <div class="gfd-scene gfd-scene-hero is-active" data-gfd-scene="hero">
        <div class="gfd-hero-nav">
          <span class="gfd-hero-wordmark">Pelagic</span>
          <div class="gfd-hero-links"><span>监听音箱</span><span>声学测试</span><span>预约试听</span></div>
        </div>
        <div class="gfd-hero-stage">
          <p class="gfd-hero-display">听见空间，而非箱体。</p>
          <p class="gfd-hero-copy">每对近场监听音箱均在消声室逐一校准，让你的混音在任何播放设备上都准确还原。</p>
          <span class="gfd-hero-cta">预约试听场次</span>
          <div class="gfd-hero-workbench">
            <div class="gfd-hero-wave">
              <div class="gfd-hero-wave-label">频率响应（38 Hz 至 24 kHz）</div>
              <div class="gfd-hero-wave-val">±1.2 dB</div>
            </div>
            <div class="gfd-hero-wave">
              <div class="gfd-hero-wave-label">分频点相位一致性</div>
              <div class="gfd-hero-wave-val">0.4° 偏移</div>
            </div>
          </div>
        </div>
      </div>
      <!-- Scene C: Format-Fit Content-First -->
      <div class="gfd-scene gfd-scene-editorial" data-gfd-scene="editorial">
        <div class="gfd-ed-top">
          <span class="gfd-ed-masthead">声学实验室笔记</span>
          <div class="gfd-ed-nav"><span>实测报告</span><span>量测方法</span><span>归档</span></div>
        </div>
        <div class="gfd-ed-grid">
          <div>
            <p class="gfd-ed-lead-h">为何小型控制室在 80 Hz 以下容易出现低频塌陷</p>
            <p class="gfd-ed-lead-p">墙面反射波会在直达声到达工作台之前抵消基频。将监听音箱向前墙推进 35 厘米，可把抵消凹谷推离主要分频区。</p>
            <div class="gfd-ed-meta">空间声学 · 2026 年 11 月 28 日更新 · 阅读约 8 分钟</div>
          </div>
          <div class="gfd-ed-side">
            <div class="gfd-ed-item">
              <div class="gfd-ed-item-h">只用一支 USB 麦克风测量倒相孔气流噪声</div>
              <div class="gfd-ed-item-m">实验方法 · 6 分钟</div>
            </div>
            <div class="gfd-ed-item">
              <div class="gfd-ed-item-h">紧凑桌面环境下的开放式波导配置</div>
              <div class="gfd-ed-item-m">硬件结构 · 11 分钟</div>
            </div>
          </div>
        </div>
      </div>
    </div>
    <div class="gfd-diagnose" data-gfd-note="cliche" hidden>
      <strong>踩坑清单：</strong>米白配赤陶的配色反射、把标题关在半栏里的 50/50 切版、<code>01 · NEXT-GEN</code> 眉标胶囊、<code>&lt;br&gt;&lt;em&gt;</code> 斜体断句、“无缝/升华/重新定义”空话、两颗互相竞争的按钮、假的 <code>LIVE</code> 徽章，以及塞在 Hero 底部的四栏规格条。
    </div>
    <div class="gfd-diagnose" data-gfd-note="hero">
      <strong>通过原因：</strong>从声学主题延伸出的深海蓝配色、无框导航栏直接出血贴齐 <code>y = 0</code> 且品牌字标分量明显大于链接、全宽居中巨型标题配合紧凑行高、精简的收益导向副标、单一主 CTA、零装饰胶囊，并在首屏直接呈现一组实测数据舞台。
    </div>
    <div class="gfd-diagnose" data-gfd-note="editorial" hidden>
      <strong>为何舍弃 Hero：</strong>博客、新闻首页、文档站、仪表盘与工具页面讲究立刻进入内容；用一张 <code>100vh</code> 营销横幅把文章往下推，只会浪费读者的第一屏。
    </div>
    <div class="gfd-code-drawer">
      <button type="button" class="gfd-code-toggle" data-gfd-code-toggle aria-expanded="false">查看 HTML + CSS 源码示例 ▾</button>
      <div class="gfd-code-panel" data-gfd-code-panel hidden>
        <div data-gfd-code="cliche" hidden>
<pre><code>&lt;!-- 反例：50/50 分栏 + 眉标胶囊 + 空话 + 双按钮 + 底部 KPI 条 --&gt;
&lt;section class="split-hero"&gt;
  &lt;div&gt;
    &lt;span class="eyebrow-pill"&gt;01 · NEXT-GEN AUDIO&lt;/span&gt;
    &lt;h1&gt;重新定义声音&lt;br&gt;&lt;em&gt;为现代工艺而生&lt;/em&gt;&lt;/h1&gt;
    &lt;p&gt;以无缝声学工程全面升华你的聆听体验...&lt;/p&gt;
    &lt;div class="btn-row"&gt;&lt;button&gt;立即预订&lt;/button&gt;&lt;button&gt;观看宣传片&lt;/button&gt;&lt;/div&gt;
  &lt;/div&gt;
  &lt;div class="media-box"&gt;&lt;span class="badge"&gt;LIVE 预览&lt;/span&gt;&lt;/div&gt;
&lt;/section&gt;
&lt;div class="kpi-strip-4col"&gt;...&lt;/div&gt;</code></pre>
        </div>
        <div data-gfd-code="hero">
<pre><code>&lt;!-- 建议写法：无框 y=0 导航栏、全宽巨型标题、精简收益文案、单一 CTA --&gt;
&lt;section class="hero"&gt;
  &lt;header class="top-nav"&gt;
    &lt;a class="wordmark" href="/"&gt;Pelagic&lt;/a&gt;
    &lt;nav&gt;&lt;a href="#monitors"&gt;监听音箱&lt;/a&gt;&lt;a href="#acoustics"&gt;声学测试&lt;/a&gt;&lt;/nav&gt;
  &lt;/header&gt;
  &lt;h1&gt;听见空间，而非箱体。&lt;/h1&gt;
  &lt;p&gt;每对近场监听音箱均在消声室逐一校准，让你的混音在任何播放设备上都准确还原。&lt;/p&gt;
  &lt;a class="cta" href="#listen"&gt;预约试听场次&lt;/a&gt;
&lt;/section&gt;
/* .hero h1 { font-size: clamp(3.5rem, 7.5vw, 8rem); line-height: 0.94; letter-spacing: -0.04em; } */</code></pre>
        </div>
        <div data-gfd-code="editorial" hidden>
<pre><code>&lt;!-- 博客、文档、新闻与工作台：直接省略 100vh 营销 Hero --&gt;
&lt;header class="masthead"&gt;
  &lt;h1&gt;声学实验室笔记&lt;/h1&gt;
  &lt;nav&gt;&lt;a href="/reports"&gt;实测报告&lt;/a&gt;&lt;a href="/archive"&gt;归档&lt;/a&gt;&lt;/nav&gt;
&lt;/header&gt;
&lt;main class="story-grid"&gt;
  &lt;article class="lead-story"&gt;
    &lt;h2&gt;为何小型控制室在 80 Hz 以下容易出现低频塌陷&lt;/h2&gt;
    &lt;p&gt;墙面反射波会在直达声到达工作台之前抵消基频。&lt;/p&gt;
  &lt;/article&gt;
&lt;/main&gt;</code></pre>
        </div>
      </div>
    </div>
  </div>
  <div class="gfd-foot">
    <span>交互 HTML 示例 · 对应 SKILL 第 1、2、4 节</span>
    <span>来源：GOOGLE-GEMINI/DEMOLAB SKILL.MD</span>
  </div>
</section>

<p class="mfig-bridge">对比通过版本的 HTML 就会发现，这份技能的底层逻辑其实是做减法：把装饰性的界面外壳删干净，让比例、字体与真实内容撑起整个画面。</p>

<section class="mfig-lead">
  <div class="mfig-lead-head">
    <span class="card-tag">技能架构 // 00</span>
    <p class="mfig-lead-kicker">一份 Markdown、五组可检查约束，再加上一个强制视觉巡检闭环。</p>
    <h3 class="mfig-lead-title">确立视觉方向、清掉装饰外壳、实拍像素验证。</h3>
    <p class="mfig-lead-sub">gemini-frontend-design 如何把主观的设计直觉，转译成编码代理能严格执行的规则。</p>
  </div>
  <div class="mfig-lead-grid">
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/></svg></div>
      <div class="mfig-tag">方向 // 尺度</div>
      <h4>依主题定色与三字级纪律</h4>
      <p>摆脱米白与霓虹惯性，锁定最多 2 套字体与 3 个正文字级，并让首屏结构完全贴合页面用途。</p>
      <div class="mfig-meta">第 1–2 节 · TOKEN 与版面</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9 12l2 2 4-4"/></svg></div>
      <div class="mfig-tag">图像 // 去杂讯</div>
      <h4>克制动效与零装饰胶囊</h4>
      <p>140–240 ms ease-out 转场、定制图像，严禁眉标、装饰标签、按钮墙、嵌套卡片牢笼与空话文案。</p>
      <div class="mfig-meta">第 3–4 节 · 动效与文案</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg></div>
      <div class="mfig-tag">验证 // 多视口</div>
      <h4>实机截图与全页视觉审查</h4>
      <p>启动本地服务器截取桌面首屏、桌面滚动后区段与 390×844 手机画面，排查碰撞与溢出后一次修齐。</p>
      <div class="mfig-meta">第 5 节 · 交付前视觉巡检</div>
    </div>
  </div>
  <div class="mfig-lead-flow mfig-scroll">
    <svg class="mfig-svg" viewBox="0 0 840 192" role="img" aria-labelledby="gfd-eval-title gfd-eval-desc">
      <title id="gfd-eval-title">Gemini Frontend Design 盲测偏好比例</title>
      <desc id="gfd-eval-desc">横向柱状图显示 DemoLab 盲测结果：gemini-frontend-design 对比无技能时偏好率 67%，对比热门第三方前端设计技能时偏好率 75%，坐标轴从 0% 至 100% 完整呈现。</desc>
      <text x="24" y="18" class="f" font-size="7.5" letter-spacing="1.2">盲测偏好比例 · 0% 至 100% 完整坐标轴</text>
      <text x="816" y="18" class="f" font-size="7.5" text-anchor="end" letter-spacing="1">DEMOLAB 基准评测</text>
      <line x1="24" y1="26" x2="816" y2="26" class="rule"/>
      <line x1="260" y1="40" x2="260" y2="146" class="rule"/>
      <line x1="385" y1="40" x2="385" y2="146" class="dash"/>
      <line x1="510" y1="40" x2="510" y2="146" class="dash"/>
      <line x1="635" y1="40" x2="635" y2="146" class="dash"/>
      <line x1="760" y1="40" x2="760" y2="146" class="rule-soft"/>
      <text x="24" y="70" class="t" font-size="10.5" font-weight="700">对比无前端技能</text>
      <text x="24" y="84" class="m" font-size="7.5">Gemini 4 原生基线</text>
      <rect x="260" y="56" width="500" height="22" fill="#E4E3DC"/>
      <rect x="260" y="56" width="335" height="22" fill="#4A4944"/>
      <text x="605" y="71" class="t mono" font-size="11" font-weight="800">67%</text>
      <text x="24" y="120" class="t" font-size="10.5" font-weight="700">对比第三方前端技能</text>
      <text x="24" y="134" class="m" font-size="7.5">热门外部设计技能基线</text>
      <rect x="260" y="106" width="500" height="22" fill="#E4E3DC"/>
      <rect x="260" y="106" width="375" height="22" fill="#1C1C1A"/>
      <circle cx="635" cy="117" r="4.6" fill="#1C1C1A"/>
      <circle cx="635" cy="117" r="8.2" fill="none" stroke="#1C1C1A" stroke-width="1"/>
      <text x="652" y="121" class="t mono" font-size="11" font-weight="800">75%</text>
      <text x="260" y="160" class="f" font-size="7.2" text-anchor="middle">0%</text>
      <text x="385" y="160" class="f" font-size="7.2" text-anchor="middle">25%</text>
      <text x="510" y="160" class="f" font-size="7.2" text-anchor="middle">50% 均势线</text>
      <text x="635" y="160" class="f" font-size="7.2" text-anchor="middle">75%</text>
      <text x="760" y="160" class="f" font-size="7.2" text-anchor="middle">100%</text>
      <text x="420" y="182" class="f" font-size="6.8" text-anchor="middle" letter-spacing="0.6">横向柱状图 · 最深墨色代表最高胜率 · 来源：GOOGLE-GEMINI/DEMOLAB README</text>
    </svg>
  </div>
  <p class="mfig-lead-note"><b>为什么需要模型专属技能：</b>每个模型家族都有自己固有的设计癖好。<code>gemini-frontend-design</code> 直接点名并校正这些反射动作，而不是重复“做得干净现代一点”这类空泛指示。</p>
</section>

## 1. 视觉方向与严格的三字级排版纪律

`SKILL.md` 第一节同时对准两个最常见的失控点：**配色反射**与**字号膨胀**。

在色彩上，它点破 LLM 最爱自动套用的两组惯性配色：只要提示词出现“工艺”、“手作”、“餐饮”或“温暖”，模型就会反射性端出米白配赤陶色；谈到科技就端出深灰配霓虹紫光晕。除非需求明确指定，否则应从**主题真实的材质、场域与受众**长出配色——例如深焙、森林、深墨或深海蓝、冷调建筑石材或银灰、日光粉彩，或利落的美术馆白底。定义清晰的 `:root` 变量（背景、次要底色、主文、符合 WCAG AA `4.5:1` 对比度的次要文字，以及**一个有意识的主强调色**）。

在字体排版上，规则明确到可以直接写进 linter：

- **全站最多 2 套字体家族**：单一多字重无衬线字体，或有明确意图的双字体配对。**禁止为了价格、计时器或计数器额外加载第 3 套等宽字体**——改用正文字体配合 `font-variant-numeric: tabular-nums`（除非做的是代码、文档或终端工具）。
- **正文区域严格锁定最多 3 个字号**（`--text-heading`、`--text-body`、`--text-sm`）。`<h3>`、按钮与标签靠**字重、字体家族与颜色**拉开层次，不要随手发明 `20px–24px` 的中间字号（只有在明确要求高密度仪表盘或多栏数据表时，才允许第 4 个紧凑字号）。
- **首屏保留表现自由**：首屏主标题 `<h1>` 与导航栏品牌字标不计入三字级上限，可以放心放大建立建筑感，但**首屏内禁止出现小于 `13px`（`0.8125rem`）的微字**。
- **段落与列表等尺**：所有正文段落与条列列表维持同一字号（不要把第一段放大成 `.lead`，又把列表缩成图注大小），行宽控制在 `<= 65ch`，UI 标签与表头使用自然大小写（sentence case），避免过度拉宽字距的 `ALL CAPS` 微标。

直接操作下面的交互实验室，切换“严守三字级”与“失控七字级”，打开“查看计算字号”开关，并观察实时跳动数字在 `tabular-nums` 下的列宽稳定性。

<section class="gfd-demo" data-gfd-type aria-labelledby="gfd-type-title">
  <div class="gfd-head">
    <div class="gfd-head-meta">
      <span class="card-tag">LIVE EXHIBIT // 01 · 三字级纪律与 TABULAR-NUMS</span>
      <h3 class="gfd-title" id="gfd-type-title">靠字重与明度建立层次，而非七种临时字号</h3>
      <p class="gfd-sub">观察表格中实时变动的数字，如何在不引入第三套等宽字体的情况下保持垂直对齐。</p>
    </div>
    <div class="gfd-seg" role="tablist" aria-label="字级纪律模式">
      <button type="button" role="tab" aria-selected="true" data-gfd-type-mode="strict">严守三字级</button>
      <button type="button" role="tab" aria-selected="false" data-gfd-type-mode="chaotic">失控七字级</button>
    </div>
  </div>
  <div class="gfd-body">
    <div class="gfd-type-bar">
      <label class="gfd-switch">
        <input type="checkbox" data-gfd-inspect />
        <span class="gfd-track" aria-hidden="true"></span>
        <span>查看计算字号标记</span>
      </label>
    </div>
    <div class="gfd-type-sheet" data-gfd-type-sheet data-mode="strict" data-inspect="false">
      <p class="gfd-ts-h2">区域轨道交通高峰运量 <span class="gfd-size-pill">--text-heading · 24px</span></p>
      <p class="gfd-ts-lead">沿海通勤走廊在工作日高峰维持每 12 分钟一班的固定行车间隔，让站台候车密度保持在可预测范围内。 <span class="gfd-size-pill">--text-body · 15px</span></p>
      <p class="gfd-ts-h3">调度优先顺序 <span class="gfd-size-pill">--text-body · 15px · 700</span></p>
      <ul class="gfd-ts-list">
        <li>接驳公交发车时间对齐列车到站后四分钟内完成换乘。 <span class="gfd-size-pill">--text-body · 15px</span></li>
        <li>实时晚点秒数与客流数据跳动时，列宽不应左右晃动。</li>
      </ul>
      <table class="gfd-ts-table">
        <thead>
          <tr>
            <th>运输走廊 <span class="gfd-size-pill">--text-sm · 13px</span></th>
            <th class="gfd-ts-num">每小时人次</th>
            <th class="gfd-ts-num">负载指标</th>
            <th class="gfd-ts-num">准点率</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>北港海岸线</td>
            <td class="gfd-ts-num" data-gfd-tick>1,118.40</td>
            <td class="gfd-ts-num" data-gfd-tick>42.11</td>
            <td class="gfd-ts-num" data-gfd-tick>98.1%</td>
          </tr>
        </tbody>
      </table>
    </div>
    <div class="gfd-type-tally">
      <div class="gfd-tally-cell">
        <div class="gfd-tally-k">正文字号数量</div>
        <div class="gfd-tally-v" data-gfd-out="sizes">3</div>
      </div>
      <div class="gfd-tally-cell">
        <div class="gfd-tally-k">使用字体家族</div>
        <div class="gfd-tally-v" data-gfd-out="fonts">1</div>
      </div>
      <div class="gfd-tally-cell">
        <div class="gfd-tally-k">数字对齐方式</div>
        <div class="gfd-tally-v" data-gfd-out="jitter" data-strict-label="0 px（tabular-nums）" data-chaotic-label="额外加载第 3 套等宽字">0 px（tabular-nums）</div>
      </div>
    </div>
  </div>
  <div class="gfd-foot">
    <span>交互字体排版实验 · 对应第 1 节</span>
    <span>最多 2 套字体 · 最多 3 个正文字号 · 行宽 &lt;= 65CH</span>
  </div>
</section>

用极简的 `:root` CSS 变量就能从第一行起把这套纪律钉死：

```css
:root {
  /* 依主题定义语义配色（示例：冷调建筑石材） */
  --bg: #f7f7f5;
  --surface: #eeede9;
  --text: #15171a;
  --muted: #525861;        /* 对 --bg 满足 WCAG AA >= 4.5:1 对比度 */
  --accent: #1d4ed8;       /* 单一有意识的主强调色 */

  /* 严格三字级正文尺度（首屏 H1 与导航栏品牌字标除外） */
  --text-heading: 1.5rem;  /* 24px：章节 h2 */
  --text-body: 0.9375rem;  /* 15px：h3（加粗）、段落、列表、按钮 */
  --text-sm: 0.8125rem;    /* 13px：表头、图注、辅助说明 */
}

p, li {
  font-size: var(--text-body);
  max-width: 65ch;
}

.metric, td.numeric {
  font-variant-numeric: tabular-nums; /* 无需引入第 3 套等宽字即可对齐数字 */
}
```

## 2. 让首屏对齐页面形态，并告别 50/50 分栏

第二节明确划分“即时进入型”与“适合 Hero 型”两类页面，并直接点名抛弃千篇一律的 `50/50` 双栏套版。

| 页面形态 | 首屏规则 | 撑起第一屏的元素 |
| :--- | :--- | :--- |
| **博客、新闻、技术文档、仪表盘、索引页、工具、简历** | **完全省略营销 Hero 横幅**，绝不把文章、控件或数据推到 `100vh` 之下。 | 鲜明的刊头比例、利落的网格张力、头条或实时工作区。 |
| **品牌、产品、电商、活动、作品集、长篇专题** | **采用非分栏的满版 Hero**，背景或图像自然出血至 `y = 0` 并置于无框导航栏后方。 | 巨型展示标题（`clamp(3.5rem, 7.5vw, 8rem)`、行高 `0.9–1.0`）、25 词内辅助文案、单一主 CTA。 |

针对需要 Hero 的页面，技能提供四种可自由混搭的空间构图方向（而非机械对应行业）：

1. **居中巨型标题 + 宽幅交互舞台**：`<h1>` 横跨视口 `70%–92%`（甚至把抠图主体或动态元素直接嵌进标题文字行中），下方紧接 `80%–100%` 宽度的交互工作台或视觉预览。
2. **全出血摄影或动态画布接管**：从 `top: 0` 铺满 `100dvh` 的影像或交互 Canvas，在干净的高对比留白处（例如下三分之一或正中央）放置标题与 CTA。
3. **景深图层与前景遮蔽**：让超大字体横贯画面并通过 `z-index` 位于抠图主体**后方**，标题与行动按钮锚定于底部地平线。
4. **满墙海报或对角线编排**：高张力堆叠的海报排版、大胆色块分区、顶部绘画感渐变，或利用开放留白制造对角线张力。

更重要的是：**首屏之后必须维持同等级的设计野心。** 不要第一屏气势磅礴，第二屏就立刻掉回无聊的三栏带框卡片列，应穿插满版展示段、非对称编辑分栏、交互工具与专注阅读区段。

## 3. 具艺术指导感的图像与克制动效

第三节把视觉素材与转场动画讲得非常具体：

- **定制图像**：在高密度工作台中不要硬塞会干扰操作的装饰照片。需要图像时，为每个条目生成**独一无二的定制素材**，纵横比（`16:9`、`4:5`、`3:2`、`1:1`）严格贴合容器，存于项目相对路径（不可乱猜外部网址或写死本机路径），并在构图时预留干净的主体与背景分离，让叠加文字无需靠一层浑浊的全屏暗幕就能满足 WCAG AA 对比度。
- **滚动节奏**：只在能帮叙事加分的段落加入固定舞台或滚动联动效果（`animation-timeline` / `requestAnimationFrame`）；工具页、新闻流、文档与侧栏菜单应保持原生、即时的滚动手感。
- **精准微转场**：交互转场维持在 **`140ms–240ms`**，采用利落的 ease-out 曲线（如 `cubic-bezier(0.22, 1, 0.36, 1)`），只对 `transform`、`opacity`、`clip-path` 做动画；**禁止 `transition: all`**、禁止无意义的静止上下漂浮循环，并务必实现 `@media (prefers-reduced-motion: reduce)`。

将鼠标悬停或点击下方两张卡片，亲身体验迟钝的 `ease-in` + 待机漂浮与 `180ms` 精准缓出的手感落差，再切换减少动态效果开关验证。

<section class="gfd-demo" data-gfd-motion data-reduced="false" aria-labelledby="gfd-motion-title">
  <div class="gfd-head">
    <div class="gfd-head-meta">
      <span class="card-tag">LIVE EXHIBIT // 02 · 校准动效对照</span>
      <h3 class="gfd-title" id="gfd-motion-title">180 ms 利落缓出 vs. 迟钝待机漂浮</h3>
      <p class="gfd-sub">悬停或点击两侧舞台感受差异，并可手动模拟 prefers-reduced-motion。</p>
    </div>
    <label class="gfd-switch">
      <input type="checkbox" data-gfd-reduce />
      <span class="gfd-track" aria-hidden="true"></span>
      <span>模拟减少动态效果</span>
    </label>
  </div>
  <div class="gfd-body">
    <div class="gfd-motion-grid">
      <div class="gfd-motion-box">
        <div class="gfd-motion-label">反例 · 620MS EASE-IN · TRANSITION: ALL · 待机漂浮</div>
        <div class="gfd-motion-stage" data-gfd-stage tabindex="0" role="button" aria-label="触发迟钝动效示例">
          <div class="gfd-motion-card gfd-motion-card--bad">
            <strong style="display:block;font-size:12.5px;color:var(--mono-ink);">待机漂浮卡片</strong>
            <span style="font-size:11px;color:var(--mono-label);">起步迟疑，静止时仍不断晃动干扰阅读。</span>
          </div>
        </div>
      </div>
      <div class="gfd-motion-box">
        <div class="gfd-motion-label">目标 · 180MS CUBIC-BEZIER(0.22, 1, 0.36, 1) · 明确属性</div>
        <div class="gfd-motion-stage" data-gfd-stage tabindex="0" role="button" aria-label="触发校准动效示例">
          <div class="gfd-motion-card gfd-motion-card--good">
            <strong style="display:block;font-size:12.5px;color:var(--mono-ink);">精准即时反馈</strong>
            <span style="font-size:11px;color:var(--mono-label);">起步利落、收尾干脆，静止时完全安定。</span>
          </div>
        </div>
      </div>
    </div>
  </div>
  <div class="gfd-foot">
    <span>交互动效实验 · 对应第 3 节</span>
    <span>禁用 TRANSITION: ALL · 尊重 PREFERS-REDUCED-MOTION</span>
  </div>
</section>

```css
.interactive-card {
  /* 明确列举属性，绝不写 transition: all */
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

## 4. 必须避开的界面与文案反模式

第四节是整份技能最锋利的手术刀，每一项都精准命中“一眼就能看出是 AI 生成”的视觉破绽：

1. **禁止标题前眉标、装饰性胶囊标签与 Hero 底部规格条**：每个区段直接以 `<h1>` 或 `<h2>` 开场；带框胶囊与标签只留给真正可交互的控件，或数据表/API 文档里的语义状态列。
2. **禁止按钮墙与嵌套卡片牢笼**：营销与内容区段**最多放一颗主 CTA 按钮**。需要切换模式、筛选或尺寸时，使用**相连的分段切换器（segmented toggle）、标签页、单选钮、开关或 `<select>`**，而不是排成一排的独立边框按钮。区隔内容靠留白、`1px` 分隔线或淡色底面，而不是卡片里面再套卡片。
3. **禁止装饰编号与假遥测点**：若非真正的步骤顺序，不要在标题前加上 `01`、`02`、`[ 01 / 04 ]` 或罗马数字；去掉假的 `LIVE` 绿点、`SCROLL` 提示或旋转侧边字。
4. **直球、收益导向的真实文案**：删掉宣言体、空话（例如“无缝”、“升华”、“重新定义”）与堆砌的形容词；标题写用户得到的好处（例如“轻量机身”，而非“2.6 kg 机壳质量”），保持标题完整不插入 `<br><em>` 斜体断句，并避免在生成的界面文案里滥用破折号。

逐一拨动下面“交互去杂讯实验”的五个开关，亲眼看同一个 HTML 组件从 AI 杂讯回归利落高信噪比。

<section class="gfd-demo" data-gfd-strip aria-labelledby="gfd-strip-title">
  <div class="gfd-head">
    <div class="gfd-head-meta">
      <span class="card-tag">LIVE EXHIBIT // 03 · 交互去杂讯实验</span>
      <h3 class="gfd-title" id="gfd-strip-title">逐一剥除五种 AI 界面套路</h3>
      <p class="gfd-sub">单独切换每条规则，或一键全开，观察信噪比如何立刻拉升。</p>
    </div>
    <button type="button" class="gfd-code-toggle" data-gfd-strip-all data-clean-label="一键套用全部 5 条" data-reset-label="还原为杂乱状态">一键套用全部 5 条</button>
  </div>
  <div class="gfd-body">
    <div class="gfd-strip-grid">
      <div class="gfd-switches">
        <label class="gfd-switch-card">
          <input type="checkbox" data-gfd-rule="eyebrow" />
          <div>
            <strong>1. 移除眉标、假 <code>01</code> 编号与 <code>LIVE</code> 圆点</strong>
            <span>直接由标题开启整个区块。</span>
          </div>
        </label>
        <label class="gfd-switch-card">
          <input type="checkbox" data-gfd-rule="chips" />
          <div>
            <strong>2. 移除装饰性非交互胶囊标签</strong>
            <span>改以单纯字体层级呈现辅助信息。</span>
          </div>
        </label>
        <label class="gfd-switch-card">
          <input type="checkbox" data-gfd-rule="cages" />
          <div>
            <strong>3. 摊平嵌套卡片边框牢笼</strong>
            <span>改用留白与 1px 细分隔线界定分组。</span>
          </div>
        </label>
        <label class="gfd-switch-card">
          <input type="checkbox" data-gfd-rule="wall" />
          <div>
            <strong>4. 收敛按钮墙与次要竞争 CTA</strong>
            <span>换成相连分段切换器搭配单一主按钮。</span>
          </div>
        </label>
        <label class="gfd-switch-card">
          <input type="checkbox" data-gfd-rule="copy" />
          <div>
            <strong>5. 将规格空话改写为收益导向文案</strong>
            <span>去掉 <code>&lt;br&gt;&lt;em&gt;</code> 斜体断句、浮夸形容词与破折号。</span>
          </div>
        </label>
      </div>
      <div class="gfd-specimen" data-gfd-specimen data-strip-eyebrow="false" data-strip-chips="false" data-strip-cages="false" data-strip-wall="false" data-strip-copy="false">
        <div class="gfd-sp-eyebrow">
          <span class="gfd-sp-live-dot" aria-hidden="true"></span>
          <span>01 / 04 · LIVE 硬件规格</span>
        </div>
        <h4 class="gfd-sp-h" data-gfd-sp-title data-dirty="256 GB RAM 档位<br><em>为无缝 AI 重新定义</em>" data-clean="在本地即时运行大模型，无需等待云端">256 GB RAM 档位<br><em>为无缝 AI 重新定义</em></h4>
        <div class="gfd-sp-chips">
          <span class="gfd-sp-chip">旗舰等级</span>
          <span class="gfd-sp-chip">静音散热</span>
          <span class="gfd-sp-chip">专业认证</span>
        </div>
        <p class="gfd-sp-copy" data-gfd-sp-copy data-dirty="全面升华你的次世代工作流 — 极致精工、超低噪音的旗舰工作站，专为无缝开发体验量身打造。" data-clean="直接将 70B 参数权重加载进统一内存，同时把风扇噪声压在安静图书馆水准之下。">全面升华你的次世代工作流 — 极致精工、超低噪音的旗舰工作站，专为无缝开发体验量身打造。</p>
        <div class="gfd-sp-cage">
          <div class="gfd-sp-cage-inner">
            <div style="font-size:12px;font-weight:600;color:#17191c;">内存配置</div>
            <div class="gfd-sp-wall" data-gfd-tier-group>
              <button type="button">64 GB</button>
              <button type="button" class="is-on">128 GB</button>
              <button type="button">256 GB</button>
              <button type="button">512 GB</button>
            </div>
            <div class="gfd-sp-clean-seg" role="group" aria-label="内存配置" data-gfd-tier-group>
              <button type="button">64 GB</button>
              <button type="button" class="is-on">128 GB</button>
              <button type="button">256 GB</button>
              <button type="button">512 GB</button>
            </div>
          </div>
        </div>
        <div class="gfd-sp-actions">
          <button type="button" class="gfd-sp-cta">定制工作站</button>
          <button type="button" class="gfd-sp-ghost">下载规格书</button>
        </div>
      </div>
    </div>
  </div>
  <div class="gfd-foot">
    <span>已套用去杂讯规则：<strong data-gfd-strip-score>0 / 5</strong></span>
    <span>第 4 节 · 零装饰杂讯与收益导向文案</span>
  </div>
</section>

## 5. 交付前核查表与全页视觉审查

最后一节让这份技能从单纯的提示词升级为**可验证的交付闭环**。任务收尾前，代理必须先逐条核对代码与文案，接着启动本地开发服务器，实际截取并亲眼检查**三个视角**：

1. **桌面首屏视口**：单行导航栏、贴齐 `y = 0` 的满版或内容优先网格、零 `< 13px` 微字。
2. **桌面滚动后的下方区段**：固定导航栏滚动后有干净的表面区隔、从头到尾维持一致的设计质感与三字级层次。
3. **`390×844` 手机视口**：零水平滚动条溢出、大标题不被裁切、组件正确折行堆叠。

下方这份交互核查表完整对应 `SKILL.md` 第五节，可直接拿来当作上线前的最后把关。

<section class="gfd-demo" data-gfd-audit aria-labelledby="gfd-audit-title">
  <div class="gfd-head">
    <div class="gfd-head-meta">
      <span class="card-tag">LIVE EXHIBIT // 04 · 交付前核查表</span>
      <h3 class="gfd-title" id="gfd-audit-title">网页交付前的八道闸门</h3>
      <p class="gfd-sub">对应 SKILL.md 第 5 节，涵盖代码纪律与实际渲染视口检查。</p>
    </div>
  </div>
  <div class="gfd-body">
    <div class="gfd-audit-bar">
      <div class="gfd-audit-track"><div class="gfd-audit-fill" data-gfd-audit-fill></div></div>
      <span class="gfd-audit-score" data-gfd-audit-score>0 / 8</span>
    </div>
    <div class="gfd-audit-list">
      <label class="gfd-audit-item"><input type="checkbox" /><span><strong>首屏形态适配：</strong>内容/工作台页面省略 Hero；Hero 页出血至 <code>y = 0</code>、副标简短、单一主 CTA。</span></label>
      <label class="gfd-audit-item"><input type="checkbox" /><span><strong>字体排版纪律：</strong>最多 2 套字体、最多 3 个正文字号、使用 <code>tabular-nums</code>、首屏零 &lt; 13px 微字。</span></label>
      <label class="gfd-audit-item"><input type="checkbox" /><span><strong>零装饰界面杂讯：</strong>无眉标、无装饰胶囊、无假 <code>01</code>/<code>LIVE</code>、无按钮墙与嵌套卡片框。</span></label>
      <label class="gfd-audit-item"><input type="checkbox" /><span><strong>文案与转场卫生：</strong>收益导向完整标题、无多余破折号、明确转场属性、支持减少动态效果。</span></label>
      <label class="gfd-audit-item"><input type="checkbox" /><span><strong>桌面首屏截图：</strong>单行导航栏、品牌字标醒目、文字与图像零碰撞。</span></label>
      <label class="gfd-audit-item"><input type="checkbox" /><span><strong>桌面滚动截图：</strong>滚动后导航栏背景分离清楚、全页一路到页脚维持同等质感。</span></label>
      <label class="gfd-audit-item"><input type="checkbox" /><span><strong>手机 390×844 截图：</strong>零水平溢出、大标题字词未被截断。</span></label>
      <label class="gfd-audit-item"><input type="checkbox" /><span><strong>单次集中修整：</strong>截图发现的版面瑕疵在单一聚焦回合内全部修毕。</span></label>
    </div>
  </div>
  <div class="gfd-foot">
    <span>交互交付核查 · 对应第 5 节</span>
    <span>桌面首屏 · 桌面滚动区段 · 手机 390×844</span>
  </div>
</section>

## 安装方式，以及如何与既有设计系统共存

`gemini-frontend-design` 采用开放的 [Agent Skills](https://agentskills.io/) 格式，可按你使用的编码代理直接安装：

```sh
# Vercel skills CLI
npx skills add google-gemini/demolab --skill gemini-frontend-design

# Context7 skills CLI
npx ctx7 skills install /google-gemini/demolab gemini-frontend-design

# Antigravity（AGY CLI）
agy plugin install https://github.com/google-gemini/demolab
```

如果你维护的是已经有成熟视觉规范的产品或刊物，第一节里有两句前提特别值得画线：

> *“在既有代码库中，尊重其既定的框架与设计 Token。”*  
> *“尊重明确的风格要求；若未指定，则从主题本身推导美学。”*

就拿你正在阅读的这一页来说，**DEV ARTISAN // JOURNAL** 本身采用 `alex-trinity-block-style` 单色编辑系统，刻意保留了等宽目录标记、`0.7px` 细线框与编号展件语汇。`gemini-frontend-design` 并不是要代理把所有项目强行洗成单一风格；它最强的威力在全新网站、产品页、改版重做与交互原型——而它强调的首屏适配、`tabular-nums`、明确 CSS 转场、相连分段切换器与多视口截图巡检，则是任何既有项目都能立刻受益的工程纪律。

<p class="mfig-source-note"><span class="mfig-source-label">原始出处</span> <a href="https://github.com/google-gemini/demolab/blob/main/skills/gemini-frontend-design/SKILL.md">google-gemini/demolab — skills/gemini-frontend-design/SKILL.md（v1.0.0，Apache-2.0）</a> 与 <a href="https://github.com/google-gemini/demolab">DemoLab README</a>。</p>

<script src="/js/gemini-frontend-design-demo.js" defer></script>
