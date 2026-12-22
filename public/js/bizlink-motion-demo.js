/*
 * Interactive Live Motion Lab for:
 * "BizLink Homepage UI & Motion Study"
 *
 * Simulates 6 signature BizLink motion components with measured parameters:
 *   1. [letters-slide-up] SplitType + GSAP power4.out word reveal
 *   2. [scrub-each-word]  ScrollTrigger-style scrubbed word opacity (0.3 -> 1)
 *   3. .primary-button    Dual-arrow swap pill CTA (0.4s ease)
 *   4. .industry-card     Card hover micro-interaction + #121F82 progressbar carousel
 *   5. #hero-splide       Seamless continuous marquee auto-scroll (rAF, default 0.8x)
 *   6. .nav-blur-overlay  Frosted glass .w--open overlay (5px vs 20px) + stepped chamfer clipPath
 *
 * Self-initializes on .bzl-lab elements, reading data-lang ("en" | "zh-hant" | "zh-hans").
 * Pure vanilla JS, zero external dependencies, idempotent, respects prefers-reduced-motion.
 */
(() => {
  'use strict';

  const I18N = {
    en: {
      labKicker: 'INTERACTIVE MOTION LAB · 6 LIVE COMPONENTS',
      labTitle: 'BizLink Motion Anatomy Sandbox',
      labSub: 'Directly manipulate the measured easing curves, stagger timings, blur overrides, and transition states.',
      reducedBadge: 'REDUCED MOTION',
      motionReady: '60FPS LIVE',

      m1Tag: '01 · [letters-slide-up]',
      m1Title: 'Word-by-Word Mask Reveal',
      m1Meta: 'SplitType · power4.out',
      m1Replay: 'Replay',
      m1DurLabel: 'Duration',
      m1StaggerLabel: 'Stagger amount',
      m1CurveLabel: 'Easing',
      m1Headline: 'Where Possibilities Connect',
      m1Subline: 'GLOBAL INTERCONNECT SOLUTIONS',
      m1Status: (dur, stag, n, easeName) => `dur ${dur.toFixed(1)}s · stagger ${stag.toFixed(2)}s · ${n} words · ${easeName}`,

      m2Tag: '02 · [scrub-each-word]',
      m2Title: 'Scroll-Scrubbed Word Opacity',
      m2Meta: 'top 90% → top 40%',
      m2SliderLabel: 'Simulated Scroll Progress',
      m2AutoPlay: 'Auto Scrub',
      m2AutoStop: 'Stop',
      m2Sentence: 'Engineering precision interconnect solutions that power next-generation AI data centers, electric mobility, and industrial automation.',
      m2Status: (pct, lit, total) => `${pct}% scrubbed · ${lit}/${total} words at 1.0`,

      m3Tag: '03 · .primary-button',
      m3Title: 'Dual-Arrow Swap Pill CTA',
      m3Meta: '0.4s ease · transform',
      m3PrimaryLabel: 'Explore Solutions',
      m3SecondaryLabel: 'Contact Sales',
      m3HoverOn: 'Simulated Hover: ON',
      m3HoverOff: 'Simulated Hover: OFF',
      m3Hint: 'Hover directly on desktop, or toggle below for touch preview.',
      m3Status: (on) => (on ? 'State: active (-150%→0%, -1.5rem→0.25rem)' : 'State: rest (outgoing 0%, incoming -150%)'),

      m4Tag: '04 · .industry-card',
      m4Title: 'Card Hover & Progressbar Carousel',
      m4Meta: '#121F82 pagination',
      m4Prev: 'Prev',
      m4Next: 'Next',
      m4AutoOn: 'Auto: ON',
      m4AutoOff: 'Auto: OFF',
      m4PageStatus: (cur, tot) => `Page ${cur} / ${tot}`,
      m4Cards: [
        {
          kicker: 'DATA CENTER & AI',
          title: 'High-Speed Copper & Optical Interconnects',
          desc: '800G / 1.6T rack-scale cabling engineered for low-loss thermal efficiency.',
          cta: 'View architecture',
          theme: 'dc',
        },
        {
          kicker: 'EV POWERTRAIN',
          title: 'High-Voltage Wiring Harnesses & Charging',
          desc: 'Lightweight 800V busbar and sealed connector systems for electric mobility.',
          cta: 'Explore mobility',
          theme: 'ev',
        },
        {
          kicker: 'INDUSTRIAL AUTOMATION',
          title: 'Flexible Robotics & Factory Control Cables',
          desc: 'Continuous-flex shielded harnesses rated for multi-million bend cycles.',
          cta: 'Inspect specs',
          theme: 'ind',
        },
      ],

      m5Tag: '05 · #hero-splide',
      m5Title: 'Seamless Marquee Auto-Scroll',
      m5Meta: 'Standards & Alliances',
      m5Pause: 'Pause',
      m5Resume: 'Resume',
      m5SpeedLabel: 'Speed',
      m5HoverPause: 'Pause on Hover',
      m5Status: (paused, spd, hovering) =>
        hovering
          ? `Paused (hover) · ${spd.toFixed(1)}×`
          : paused
            ? `Paused · ${spd.toFixed(1)}×`
            : `Scrolling · ${spd.toFixed(1)}×`,

      m6Tag: '06 · .nav-blur-overlay',
      m6Title: 'Frosted Overlay & Stepped Chamfer',
      m6Meta: '0.3s ease · clipPath',
      m6ToggleOpen: 'Toggle .w--open',
      m6OpenOn: 'Overlay .w--open: ON',
      m6OpenOff: 'Overlay .w--open: OFF',
      m6Blur5: 'blur(5px) · STYLE 9',
      m6Blur20: 'blur(20px) · STYLE 8',
      m6StageBrand: 'BizLink',
      m6StageHeading: 'Global Connectivity',
      m6MenuItems: ['Solutions', 'Industries', 'Products', 'Sustainability', 'Investors'],
      m6Status: (isOpen, blurPx) => `.w--open: ${isOpen ? 'ON' : 'OFF'} · backdrop-filter: blur(${blurPx}px)`,
    },

    'zh-hant': {
      labKicker: '互動動效實驗室 · 6 個即時組件',
      labTitle: 'BizLink 動效解剖沙盒',
      labSub: '直接調整實測的緩動曲線、Stagger 總時長、毛玻璃覆寫值與選單過場狀態。',
      reducedBadge: '降低動態效果',
      motionReady: '60FPS 即時運算',

      m1Tag: '01 · [letters-slide-up]',
      m1Title: '標題逐詞上滑進場',
      m1Meta: 'SplitType · power4.out',
      m1Replay: '重播動畫',
      m1DurLabel: '動畫時長',
      m1StaggerLabel: 'Stagger 總量',
      m1CurveLabel: '緩動曲線',
      m1Headline: 'Where Possibilities Connect',
      m1Subline: 'GLOBAL INTERCONNECT SOLUTIONS',
      m1Status: (dur, stag, n, easeName) => `時長 ${dur.toFixed(1)}s · 錯位 ${stag.toFixed(2)}s · ${n} 詞 · ${easeName}`,

      m2Tag: '02 · [scrub-each-word]',
      m2Title: '捲動進度逐字亮起',
      m2Meta: 'top 90% → top 40%',
      m2SliderLabel: '模擬捲動進度',
      m2AutoPlay: '自動捲動',
      m2AutoStop: '停止',
      m2Sentence: 'Engineering precision interconnect solutions that power next-generation AI data centers, electric mobility, and industrial automation.',
      m2Status: (pct, lit, total) => `進度 ${pct}% · ${lit}/${total} 詞已達 1.0`,

      m3Tag: '03 · .primary-button',
      m3Title: '雙箭頭替換膠囊 CTA',
      m3Meta: '0.4s ease · transform',
      m3PrimaryLabel: '探索解決方案',
      m3SecondaryLabel: '聯絡業務團隊',
      m3HoverOn: '模擬 Hover：ON',
      m3HoverOff: '模擬 Hover：OFF',
      m3Hint: '桌機可直接懸停按鈕，行動裝置請點下方切換預覽。',
      m3Status: (on) => (on ? '狀態：啟動（-150%→0%、-1.5rem→0.25rem）' : '狀態：靜止（原箭頭 0%、新箭頭 -150%）'),

      m4Tag: '04 · .industry-card',
      m4Title: '卡片懸停與進度條輪播',
      m4Meta: '#121F82 分頁進度條',
      m4Prev: '上一頁',
      m4Next: '下一頁',
      m4AutoOn: '自動輪播：ON',
      m4AutoOff: '自動輪播：OFF',
      m4PageStatus: (cur, tot) => `目前第 ${cur} / ${tot} 頁`,
      m4Cards: [
        {
          kicker: '資料中心與 AI',
          title: '高速銅纜與光通訊互連方案',
          desc: '專為低損耗與機櫃散熱效率打造的 800G / 1.6T 互連線材。',
          cta: '檢視架構',
          theme: 'dc',
        },
        {
          kicker: '電動車動力系統',
          title: '高壓線束與智慧充電介面',
          desc: '輕量化 800V 匯流排與密封連接器，支援次世代電動移動載具。',
          cta: '探索方案',
          theme: 'ev',
        },
        {
          kicker: '工業自動化',
          title: '高耐折機械手臂與產線控制線',
          desc: '專為數百萬次連續彎折測試設計的屏蔽工業控制線束。',
          cta: '查看規格',
          theme: 'ind',
        },
      ],

      m5Tag: '05 · #hero-splide',
      m5Title: '無縫連續跑馬燈',
      m5Meta: '協會與國際標準 Logo',
      m5Pause: '暫停',
      m5Resume: '繼續',
      m5SpeedLabel: '速度倍率',
      m5HoverPause: 'Hover 暫停',
      m5Status: (paused, spd, hovering) =>
        hovering
          ? `已暫停（懸停中）· ${spd.toFixed(1)}×`
          : paused
            ? `已暫停 · ${spd.toFixed(1)}×`
            : `捲動中 · ${spd.toFixed(1)}×`,

      m6Tag: '06 · .nav-blur-overlay',
      m6Title: '毛玻璃遮罩與階梯斜角',
      m6Meta: '0.3s ease · clipPath',
      m6ToggleOpen: '切換選單 .w--open',
      m6OpenOn: '選單 .w--open：ON',
      m6OpenOff: '選單 .w--open：OFF',
      m6Blur5: 'blur(5px) · STYLE 9 實效',
      m6Blur20: 'blur(20px) · STYLE 8 被覆寫',
      m6StageBrand: 'BizLink',
      m6StageHeading: 'Global Connectivity',
      m6MenuItems: ['解決方案', '應用產業', '產品中心', '永續發展', '投資人關係'],
      m6Status: (isOpen, blurPx) => `.w--open：${isOpen ? 'ON' : 'OFF'} · backdrop-filter: blur(${blurPx}px)`,
    },

    'zh-hans': {
      labKicker: '互动动效实验室 · 6 个实时组件',
      labTitle: 'BizLink 动效解剖沙盒',
      labSub: '直接调整实测的缓动曲线、Stagger 总时长、毛玻璃覆盖值与菜单过场状态。',
      reducedBadge: '降低动态效果',
      motionReady: '60FPS 实时运算',

      m1Tag: '01 · [letters-slide-up]',
      m1Title: '标题逐词上滑进场',
      m1Meta: 'SplitType · power4.out',
      m1Replay: '重播动画',
      m1DurLabel: '动画时长',
      m1StaggerLabel: 'Stagger 总量',
      m1CurveLabel: '缓动曲线',
      m1Headline: 'Where Possibilities Connect',
      m1Subline: 'GLOBAL INTERCONNECT SOLUTIONS',
      m1Status: (dur, stag, n, easeName) => `时长 ${dur.toFixed(1)}s · 错位 ${stag.toFixed(2)}s · ${n} 词 · ${easeName}`,

      m2Tag: '02 · [scrub-each-word]',
      m2Title: '滚动进度逐字亮起',
      m2Meta: 'top 90% → top 40%',
      m2SliderLabel: '模拟滚动进度',
      m2AutoPlay: '自动滚动',
      m2AutoStop: '停止',
      m2Sentence: 'Engineering precision interconnect solutions that power next-generation AI data centers, electric mobility, and industrial automation.',
      m2Status: (pct, lit, total) => `进度 ${pct}% · ${lit}/${total} 词已达 1.0`,

      m3Tag: '03 · .primary-button',
      m3Title: '双箭头替换胶囊 CTA',
      m3Meta: '0.4s ease · transform',
      m3PrimaryLabel: '探索解决方案',
      m3SecondaryLabel: '联系销售团队',
      m3HoverOn: '模拟 Hover：ON',
      m3HoverOff: '模拟 Hover：OFF',
      m3Hint: '桌面端可直接悬停按钮，移动端请点击下方切换预览。',
      m3Status: (on) => (on ? '状态：激活（-150%→0%、-1.5rem→0.25rem）' : '状态：静止（原箭头 0%、新箭头 -150%）'),

      m4Tag: '04 · .industry-card',
      m4Title: '卡片悬停与进度条轮播',
      m4Meta: '#121F82 分页进度条',
      m4Prev: '上一页',
      m4Next: '下一页',
      m4AutoOn: '自动轮播：ON',
      m4AutoOff: '自动轮播：OFF',
      m4PageStatus: (cur, tot) => `当前第 ${cur} / ${tot} 页`,
      m4Cards: [
        {
          kicker: '数据中心与 AI',
          title: '高速铜缆与光通信互连方案',
          desc: '专为低损耗与机柜散热效率打造的 800G / 1.6T 互连线材。',
          cta: '查看架构',
          theme: 'dc',
        },
        {
          kicker: '电动车动力系统',
          title: '高压线束与智能充电接口',
          desc: '轻量化 800V 汇流排与密封连接器，支持次世代电动出行。',
          cta: '探索方案',
          theme: 'ev',
        },
        {
          kicker: '工业自动化',
          title: '高耐折机械臂与产线控制线',
          desc: '专为数百万次连续弯折测试设计的屏蔽工业控制线束。',
          cta: '查看规格',
          theme: 'ind',
        },
      ],

      m5Tag: '05 · #hero-splide',
      m5Title: '无缝连续跑马灯',
      m5Meta: '协会与国际标准 Logo',
      m5Pause: '暂停',
      m5Resume: '继续',
      m5SpeedLabel: '速度倍率',
      m5HoverPause: 'Hover 暂停',
      m5Status: (paused, spd, hovering) =>
        hovering
          ? `已暂停（悬停中）· ${spd.toFixed(1)}×`
          : paused
            ? `已暂停 · ${spd.toFixed(1)}×`
            : `滚动中 · ${spd.toFixed(1)}×`,

      m6Tag: '06 · .nav-blur-overlay',
      m6Title: '毛玻璃遮罩与阶梯斜角',
      m6Meta: '0.3s ease · clipPath',
      m6ToggleOpen: '切换菜单 .w--open',
      m6OpenOn: '菜单 .w--open：ON',
      m6OpenOff: '菜单 .w--open：OFF',
      m6Blur5: 'blur(5px) · STYLE 9 实效',
      m6Blur20: 'blur(20px) · STYLE 8 被覆盖',
      m6StageBrand: 'BizLink',
      m6StageHeading: 'Global Connectivity',
      m6MenuItems: ['解决方案', '应用行业', '产品中心', '可持续发展', '投资者关系'],
      m6Status: (isOpen, blurPx) => `.w--open：${isOpen ? 'ON' : 'OFF'} · backdrop-filter: blur(${blurPx}px)`,
    },
  };

  const STANDARDS = [
    { name: 'USB-IF', mark: 'usb' },
    { name: 'PCI-SIG', mark: 'pci' },
    { name: 'HDMI', mark: 'hdmi' },
    { name: 'VESA', mark: 'vesa' },
    { name: 'IEC', mark: 'iec' },
    { name: 'IEEE', mark: 'ieee' },
    { name: 'UL', mark: 'ul' },
    { name: 'ISO', mark: 'iso' },
  ];

  const EASINGS = {
    power4: { label: 'power4.out', css: 'cubic-bezier(0.16, 1, 0.3, 1)' },
    ease: { label: 'ease', css: 'ease' },
    linear: { label: 'linear', css: 'linear' },
  };

  function el(tag, attrs = {}, children = []) {
    const node = document.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => {
      if (v === null || v === undefined) return;
      if (k === 'className') node.className = v;
      else if (k === 'textContent') node.textContent = v;
      else if (k === 'html') node.innerHTML = v;
      else if (k.startsWith('data-')) node.setAttribute(k, v);
      else node.setAttribute(k, v);
    });
    children.forEach((child) => {
      if (child === null || child === undefined) return;
      node.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
    });
    return node;
  }

  function arrowSvg() {
    return '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 8h10.5M8.5 3.5L13 8l-4.5 4.5"/></svg>';
  }

  function badgeMarkSvg(mark) {
    const paths = {
      usb: '<circle cx="6" cy="8" r="1.4" fill="currentColor"/><path d="M7.4 8h6M10.5 8l-1.8-2.6h-1M11.6 8l-1.4 2.6h-1" stroke="currentColor" stroke-width="1.2" fill="none"/>',
      pci: '<rect x="2.5" y="4.5" width="11" height="7" rx="1" stroke="currentColor" stroke-width="1.2" fill="none"/><path d="M5 11.5v2M8 11.5v2M11 11.5v2" stroke="currentColor" stroke-width="1.2"/>',
      hdmi: '<path d="M2.5 5h11l-1.6 6H4.1L2.5 5z" stroke="currentColor" stroke-width="1.2" fill="none"/><path d="M5.5 8h5" stroke="currentColor" stroke-width="1.2"/>',
      vesa: '<path d="M2.5 11L6 4.5 8.5 9l2-3.5L13.5 11" stroke="currentColor" stroke-width="1.25" fill="none" stroke-linejoin="round"/>',
      iec: '<circle cx="8" cy="8" r="5" stroke="currentColor" stroke-width="1.2" fill="none"/><path d="M4.5 8h7M8 4.5v7" stroke="currentColor" stroke-width="1"/>',
      ieee: '<path d="M8 2.5l4.8 5.5L8 13.5 3.2 8 8 2.5z" stroke="currentColor" stroke-width="1.2" fill="none"/><circle cx="8" cy="8" r="1.3" fill="currentColor"/>',
      ul: '<circle cx="8" cy="8" r="5.2" stroke="currentColor" stroke-width="1.2" fill="none"/><path d="M5.2 6v2.7a1.5 1.5 0 003 0V6M9.6 6v4.2h2" stroke="currentColor" stroke-width="1.15" fill="none"/>',
      iso: '<ellipse cx="8" cy="8" rx="5.2" ry="3.2" stroke="currentColor" stroke-width="1.2" fill="none"/><path d="M2.8 8h10.4" stroke="currentColor" stroke-width="1"/>',
    };
    return `<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">${paths[mark] || paths.iso}</svg>`;
  }

  function makeCardShell(tag, title, meta) {
    const body = el('div', { className: 'bzl-card-body' });
    const header = el('div', { className: 'bzl-card-head' }, [
      el('div', { className: 'bzl-card-head-left' }, [
        el('span', { className: 'bzl-mod-tag', textContent: tag }),
        el('h4', { className: 'bzl-mod-title', textContent: title }),
      ]),
      el('span', { className: 'bzl-mod-meta', textContent: meta }),
    ]);
    const card = el('article', { className: 'bzl-card' }, [header, body]);
    return { card, body };
  }

  // ------------------------------------------------------------------
  // Module 1: [letters-slide-up]
  // ------------------------------------------------------------------
  function buildSlideUp(t, isReduced) {
    const { card, body } = makeCardShell(t.m1Tag, t.m1Title, t.m1Meta);
    const words = t.m1Headline.split(' ');
    let duration = 1.0;
    let staggerAmount = 0.4;
    let easeKey = 'power4';

    const wordInners = [];
    const headlineEl = el('div', { className: 'bzl-slide-headline', 'aria-label': t.m1Headline });
    words.forEach((w) => {
      const inner = el('span', { className: 'bzl-word-inner', textContent: w });
      wordInners.push(inner);
      headlineEl.appendChild(el('span', { className: 'bzl-word' }, [inner]));
    });

    const stage = el('div', { className: 'bzl-stage bzl-stage-cobalt' }, [
      el('div', { className: 'bzl-slide-kicker', textContent: t.m1Subline }),
      headlineEl,
    ]);

    const status = el('div', { className: 'bzl-status' });
    function updateStatus() {
      status.textContent = t.m1Status(duration, staggerAmount, words.length, EASINGS[easeKey].label);
    }

    function play() {
      const effectiveDur = isReduced() ? 0.08 : duration;
      const effectiveStag = isReduced() ? 0 : staggerAmount;
      const easeCss = EASINGS[easeKey].css;

      wordInners.forEach((inner) => {
        inner.style.transition = 'none';
        inner.style.transform = 'translateY(112%)';
        inner.style.opacity = '0';
      });
      // Force layout reflow to restart transition cleanly
      void headlineEl.offsetWidth;

      wordInners.forEach((inner, idx) => {
        const delay = words.length > 1 ? (idx / (words.length - 1)) * effectiveStag : 0;
        inner.style.transition = `transform ${effectiveDur}s ${easeCss} ${delay}s, opacity ${(effectiveDur * 0.65).toFixed(2)}s ease ${delay}s`;
        inner.style.transform = 'translateY(0%)';
        inner.style.opacity = '1';
      });
      updateStatus();
    }

    const replayBtn = el('button', { type: 'button', className: 'bzl-btn bzl-btn-primary', textContent: t.m1Replay });
    replayBtn.addEventListener('click', play);

    const durVal = el('code', { className: 'bzl-val', textContent: `${duration.toFixed(1)}s` });
    const durInput = el('input', { type: 'range', min: '0.4', max: '1.6', step: '0.1', value: String(duration), className: 'bzl-range', 'aria-label': t.m1DurLabel });
    durInput.addEventListener('input', () => {
      duration = parseFloat(durInput.value);
      durVal.textContent = `${duration.toFixed(1)}s`;
      updateStatus();
    });
    durInput.addEventListener('change', play);

    const stagVal = el('code', { className: 'bzl-val', textContent: `${staggerAmount.toFixed(2)}s` });
    const stagInput = el('input', { type: 'range', min: '0.1', max: '0.8', step: '0.05', value: String(staggerAmount), className: 'bzl-range', 'aria-label': t.m1StaggerLabel });
    stagInput.addEventListener('input', () => {
      staggerAmount = parseFloat(stagInput.value);
      stagVal.textContent = `${staggerAmount.toFixed(2)}s`;
      updateStatus();
    });
    stagInput.addEventListener('change', play);

    const easeBtns = Object.keys(EASINGS).map((key) => {
      const b = el('button', {
        type: 'button',
        className: 'bzl-seg-btn',
        'aria-pressed': key === easeKey ? 'true' : 'false',
        textContent: EASINGS[key].label,
      });
      b.addEventListener('click', () => {
        easeKey = key;
        easeBtns.forEach((x, i) => x.setAttribute('aria-pressed', Object.keys(EASINGS)[i] === easeKey ? 'true' : 'false'));
        play();
      });
      return b;
    });

    const controls = el('div', { className: 'bzl-controls' }, [
      el('div', { className: 'bzl-ctrl-row' }, [
        replayBtn,
        el('div', { className: 'bzl-seg', role: 'group', 'aria-label': t.m1CurveLabel }, easeBtns),
      ]),
      el('div', { className: 'bzl-sliders-2col' }, [
        el('label', { className: 'bzl-slider-wrap' }, [
          el('span', { className: 'bzl-slider-head' }, [el('span', { textContent: t.m1DurLabel }), durVal]),
          durInput,
        ]),
        el('label', { className: 'bzl-slider-wrap' }, [
          el('span', { className: 'bzl-slider-head' }, [el('span', { textContent: t.m1StaggerLabel }), stagVal]),
          stagInput,
        ]),
      ]),
    ]);

    body.appendChild(stage);
    body.appendChild(controls);
    body.appendChild(status);
    requestAnimationFrame(() => play());
    return { card, onReducedChange: play };
  }

  // ------------------------------------------------------------------
  // Module 2: [scrub-each-word]
  // ------------------------------------------------------------------
  function buildScrubWords(t, isReduced) {
    const { card, body } = makeCardShell(t.m2Tag, t.m2Title, t.m2Meta);
    const words = t.m2Sentence.split(' ');
    let progress = 42;
    let rafId = null;
    let autoPlaying = false;
    let lastTs = 0;

    const wordSpans = words.map((w) => el('span', { className: 'bzl-scrub-word', textContent: w }));
    const barFill = el('div', { className: 'bzl-scrub-bar-fill' });
    const barPct = el('span', { className: 'bzl-scrub-bar-pct', textContent: `${progress}%` });

    const stage = el('div', { className: 'bzl-stage bzl-stage-light' }, [
      el('div', { className: 'bzl-scrub-text' }, wordSpans),
      el('div', { className: 'bzl-scrub-meter' }, [
        el('div', { className: 'bzl-scrub-bar' }, [barFill]),
        barPct,
      ]),
    ]);

    const status = el('div', { className: 'bzl-status' });
    const slider = el('input', { type: 'range', min: '0', max: '100', step: '1', value: String(progress), className: 'bzl-range', 'aria-label': t.m2SliderLabel });
    const autoBtn = el('button', { type: 'button', className: 'bzl-btn', 'aria-pressed': 'false', textContent: t.m2AutoPlay });

    function applyProgress(pct) {
      progress = Math.max(0, Math.min(100, pct));
      slider.value = String(Math.round(progress));
      const p = progress / 100;
      barFill.style.transform = `scaleX(${p})`;
      barPct.textContent = `${Math.round(progress)}%`;

      let lit = 0;
      const n = wordSpans.length;
      const windowSpan = 0.28;
      wordSpans.forEach((sp, i) => {
        const start = (i / Math.max(1, n - 1)) * (1 - windowSpan);
        const local = Math.max(0, Math.min(1, (p - start) / windowSpan));
        const op = 0.3 + local * 0.7;
        sp.style.opacity = op.toFixed(3);
        if (local >= 0.999) lit += 1;
      });
      status.textContent = t.m2Status(Math.round(progress), lit, n);
    }

    function stopAuto() {
      autoPlaying = false;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
      autoBtn.setAttribute('aria-pressed', 'false');
      autoBtn.textContent = t.m2AutoPlay;
    }

    function tickAuto(ts) {
      if (!autoPlaying) return;
      if (!lastTs) lastTs = ts;
      const dt = (ts - lastTs) / 1000;
      lastTs = ts;
      const next = progress >= 100 ? 0 : progress + dt * 28;
      applyProgress(next);
      rafId = requestAnimationFrame(tickAuto);
    }

    autoBtn.addEventListener('click', () => {
      if (autoPlaying || isReduced()) {
        stopAuto();
        if (isReduced()) applyProgress(progress >= 100 ? 0 : 100);
        return;
      }
      autoPlaying = true;
      lastTs = 0;
      autoBtn.setAttribute('aria-pressed', 'true');
      autoBtn.textContent = t.m2AutoStop;
      rafId = requestAnimationFrame(tickAuto);
    });

    slider.addEventListener('input', () => {
      stopAuto();
      applyProgress(parseFloat(slider.value));
    });

    const presets = [0, 50, 100].map((val) => {
      const b = el('button', { type: 'button', className: 'bzl-seg-btn', textContent: `${val}%` });
      b.addEventListener('click', () => {
        stopAuto();
        applyProgress(val);
      });
      return b;
    });

    const controls = el('div', { className: 'bzl-controls' }, [
      el('div', { className: 'bzl-ctrl-row' }, [
        autoBtn,
        el('div', { className: 'bzl-seg' }, presets),
      ]),
      el('label', { className: 'bzl-slider-wrap' }, [
        el('span', { className: 'bzl-slider-head' }, [el('span', { textContent: t.m2SliderLabel })]),
        slider,
      ]),
    ]);

    body.appendChild(stage);
    body.appendChild(controls);
    body.appendChild(status);
    applyProgress(progress);
    return {
      card,
      onReducedChange: () => {
        if (isReduced()) stopAuto();
      },
    };
  }

  // ------------------------------------------------------------------
  // Module 3: .primary-button Dual-Arrow Swap
  // ------------------------------------------------------------------
  function buildDualArrowCta(t) {
    const { card, body } = makeCardShell(t.m3Tag, t.m3Title, t.m3Meta);
    let simHover = false;

    function makePill(label, variantClass) {
      const arrowIn = el('span', { className: 'bzl-cta-arrow bzl-cta-arrow-in', html: arrowSvg() });
      const text = el('span', { className: 'bzl-cta-text', textContent: label });
      const arrowOut = el('span', { className: 'bzl-cta-arrow bzl-cta-arrow-out', html: arrowSvg() });
      const btn = el('button', { type: 'button', className: `bzl-cta-pill ${variantClass}` }, [arrowIn, text, arrowOut]);
      btn.addEventListener('click', () => toggleSimHover());
      return btn;
    }

    const primaryPill = makePill(t.m3PrimaryLabel, 'bzl-cta-cobalt');
    const secondaryPill = makePill(t.m3SecondaryLabel, 'bzl-cta-outline');

    const stage = el('div', { className: 'bzl-stage bzl-stage-soft bzl-cta-stage' }, [
      el('div', { className: 'bzl-cta-pair' }, [primaryPill, secondaryPill]),
      el('div', { className: 'bzl-cta-hint', textContent: t.m3Hint }),
    ]);

    const toggleBtn = el('button', { type: 'button', className: 'bzl-btn', 'aria-pressed': 'false', textContent: t.m3HoverOff });
    const status = el('div', { className: 'bzl-status', textContent: t.m3Status(false) });

    function toggleSimHover(force) {
      simHover = typeof force === 'boolean' ? force : !simHover;
      primaryPill.classList.toggle('is-hovered', simHover);
      secondaryPill.classList.toggle('is-hovered', simHover);
      toggleBtn.setAttribute('aria-pressed', simHover ? 'true' : 'false');
      toggleBtn.textContent = simHover ? t.m3HoverOn : t.m3HoverOff;
      status.textContent = t.m3Status(simHover);
    }

    toggleBtn.addEventListener('click', () => toggleSimHover());

    const controls = el('div', { className: 'bzl-controls' }, [
      el('div', { className: 'bzl-ctrl-row' }, [
        toggleBtn,
        el('span', { className: 'bzl-spec-chip', textContent: 'transform 0.4s ease' }),
      ]),
    ]);

    body.appendChild(stage);
    body.appendChild(controls);
    body.appendChild(status);
    return { card };
  }

  // ------------------------------------------------------------------
  // Module 4: .industry-card + #121F82 progressbar carousel
  // ------------------------------------------------------------------
  function buildCardCarousel(t, isReduced) {
    const { card, body } = makeCardShell(t.m4Tag, t.m4Title, t.m4Meta);
    const total = t.m4Cards.length;
    let index = 0;
    let autoOn = false;
    let timer = null;

    const track = el('div', { className: 'bzl-car-track' });
    t.m4Cards.forEach((item) => {
      const art = el('div', { className: `bzl-car-thumb bzl-thumb-${item.theme}` }, [
        el('div', { className: 'bzl-thumb-grid' }),
        el('div', { className: 'bzl-thumb-geo' }),
        el('span', { className: 'bzl-thumb-badge', textContent: item.kicker }),
      ]);
      const indCard = el('div', { className: 'bzl-ind-card', tabindex: '0' }, [
        el('div', { className: 'bzl-car-thumb-wrap' }, [art]),
        el('div', { className: 'bzl-ind-content' }, [
          el('div', { className: 'bzl-ind-title', textContent: item.title }),
          el('p', { className: 'bzl-ind-desc', textContent: item.desc }),
          el('div', { className: 'bzl-ind-link' }, [
            el('span', { textContent: item.cta }),
            el('span', { className: 'bzl-ind-arrow', html: arrowSvg() }),
          ]),
        ]),
      ]);
      track.appendChild(el('div', { className: 'bzl-car-slide' }, [indCard]));
    });

    const viewport = el('div', { className: 'bzl-car-viewport' }, [track]);

    const progFill = el('div', { className: 'bzl-prog-fill' });
    const progHits = t.m4Cards.map((_, i) => {
      const hit = el('button', {
        type: 'button',
        className: 'bzl-prog-hit',
        'aria-label': `Slide ${i + 1}`,
        'aria-current': i === 0 ? 'true' : 'false',
      });
      hit.addEventListener('click', () => goTo(i));
      return hit;
    });
    const progBar = el('div', { className: 'bzl-prog-track' }, [
      progFill,
      el('div', { className: 'bzl-prog-hits' }, progHits),
    ]);

    const status = el('div', { className: 'bzl-status' });
    const prevBtn = el('button', { type: 'button', className: 'bzl-btn', textContent: t.m4Prev });
    const nextBtn = el('button', { type: 'button', className: 'bzl-btn', textContent: t.m4Next });
    const autoBtn = el('button', { type: 'button', className: 'bzl-btn', 'aria-pressed': 'false', textContent: t.m4AutoOff });

    function goTo(nextIdx) {
      index = ((nextIdx % total) + total) % total;
      track.style.transform = `translateX(-${index * 100}%)`;
      const pct = ((index + 1) / total) * 100;
      progFill.style.width = `${pct}%`;
      progHits.forEach((h, i) => h.setAttribute('aria-current', i === index ? 'true' : 'false'));
      status.textContent = t.m4PageStatus(index + 1, total);
    }

    function stopAuto() {
      autoOn = false;
      if (timer) clearInterval(timer);
      timer = null;
      autoBtn.setAttribute('aria-pressed', 'false');
      autoBtn.textContent = t.m4AutoOff;
    }

    function toggleAuto() {
      if (autoOn || isReduced()) {
        stopAuto();
        return;
      }
      autoOn = true;
      autoBtn.setAttribute('aria-pressed', 'true');
      autoBtn.textContent = t.m4AutoOn;
      timer = setInterval(() => goTo(index + 1), 3200);
    }

    prevBtn.addEventListener('click', () => goTo(index - 1));
    nextBtn.addEventListener('click', () => goTo(index + 1));
    autoBtn.addEventListener('click', toggleAuto);

    const stage = el('div', { className: 'bzl-stage bzl-stage-light bzl-car-stage' }, [viewport, progBar]);
    const controls = el('div', { className: 'bzl-controls' }, [
      el('div', { className: 'bzl-ctrl-row' }, [
        el('div', { className: 'bzl-btn-group' }, [prevBtn, nextBtn]),
        autoBtn,
      ]),
    ]);

    body.appendChild(stage);
    body.appendChild(controls);
    body.appendChild(status);
    goTo(0);
    return {
      card,
      onReducedChange: () => {
        if (isReduced()) stopAuto();
      },
    };
  }

  // ------------------------------------------------------------------
  // Module 5: #hero-splide Seamless Continuous Marquee
  // ------------------------------------------------------------------
  function buildMarquee(t, isReduced) {
    const { card, body } = makeCardShell(t.m5Tag, t.m5Title, t.m5Meta);
    let paused = isReduced();
    let hovering = false;
    let pauseOnHover = true;
    let speed = 0.8;
    let offset = 0;
    let lastTs = 0;
    let rafId = null;

    function makeGroup() {
      return el(
        'div',
        { className: 'bzl-marq-group' },
        STANDARDS.map((s) =>
          el('div', { className: 'bzl-marq-badge' }, [
            el('span', { className: 'bzl-marq-icon', html: badgeMarkSvg(s.mark) }),
            el('span', { className: 'bzl-marq-name', textContent: s.name }),
          ])
        )
      );
    }

    const groupA = makeGroup();
    const groupB = makeGroup();
    groupB.setAttribute('aria-hidden', 'true');
    const track = el('div', { className: 'bzl-marq-track' }, [groupA, groupB]);
    const stage = el('div', { className: 'bzl-stage bzl-marq-stage' }, [track]);

    const status = el('div', { className: 'bzl-status' });
    const pauseBtn = el('button', { type: 'button', className: 'bzl-btn', 'aria-pressed': paused ? 'true' : 'false', textContent: paused ? t.m5Resume : t.m5Pause });
    const hoverToggle = el('button', { type: 'button', className: 'bzl-btn', 'aria-pressed': 'true', textContent: t.m5HoverPause });
    const spdVal = el('code', { className: 'bzl-val', textContent: `${speed.toFixed(1)}×` });
    const spdInput = el('input', { type: 'range', min: '0.2', max: '2.0', step: '0.1', value: String(speed), className: 'bzl-range', 'aria-label': t.m5SpeedLabel });

    function updateStatus() {
      const effectiveHover = pauseOnHover && hovering;
      status.textContent = t.m5Status(paused, speed, effectiveHover);
    }

    function step(ts) {
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      const shouldMove = !paused && !(pauseOnHover && hovering) && !isReduced();
      if (shouldMove) {
        const halfWidth = groupA.offsetWidth || 640;
        offset += dt * speed * 58;
        if (offset >= halfWidth) offset -= halfWidth;
        track.style.transform = `translate3d(-${offset.toFixed(2)}px, 0, 0)`;
      }
      rafId = requestAnimationFrame(step);
    }

    pauseBtn.addEventListener('click', () => {
      paused = !paused;
      pauseBtn.setAttribute('aria-pressed', paused ? 'true' : 'false');
      pauseBtn.textContent = paused ? t.m5Resume : t.m5Pause;
      updateStatus();
    });

    hoverToggle.addEventListener('click', () => {
      pauseOnHover = !pauseOnHover;
      hoverToggle.setAttribute('aria-pressed', pauseOnHover ? 'true' : 'false');
      updateStatus();
    });

    spdInput.addEventListener('input', () => {
      speed = parseFloat(spdInput.value);
      spdVal.textContent = `${speed.toFixed(1)}×`;
      updateStatus();
    });

    stage.addEventListener('mouseenter', () => {
      hovering = true;
      updateStatus();
    });
    stage.addEventListener('mouseleave', () => {
      hovering = false;
      updateStatus();
    });

    const controls = el('div', { className: 'bzl-controls' }, [
      el('div', { className: 'bzl-ctrl-row' }, [
        el('div', { className: 'bzl-btn-group' }, [pauseBtn, hoverToggle]),
      ]),
      el('label', { className: 'bzl-slider-wrap' }, [
        el('span', { className: 'bzl-slider-head' }, [el('span', { textContent: t.m5SpeedLabel }), spdVal]),
        spdInput,
      ]),
    ]);

    body.appendChild(stage);
    body.appendChild(controls);
    body.appendChild(status);
    updateStatus();
    rafId = requestAnimationFrame(step);

    return {
      card,
      onReducedChange: () => {
        if (isReduced()) {
          paused = true;
          pauseBtn.setAttribute('aria-pressed', 'true');
          pauseBtn.textContent = t.m5Resume;
        }
        updateStatus();
      },
      destroy: () => {
        if (rafId) cancelAnimationFrame(rafId);
      },
    };
  }

  // ------------------------------------------------------------------
  // Module 6: .nav-blur-overlay + stepped chamfer <clipPath>
  // ------------------------------------------------------------------
  function buildBlurOverlay(t, uid) {
    const { card, body } = makeCardShell(t.m6Tag, t.m6Title, t.m6Meta);
    let isOpen = true;
    let blurPx = 5;

    const clipId = `bzl-chamfer-${uid}`;
    const chamferSvg = el('div', {
      className: 'bzl-chamfer-strip',
      html: `<svg viewBox="0 0 600 44" preserveAspectRatio="none" aria-hidden="true"><defs><clipPath id="${clipId}" clipPathUnits="objectBoundingBox"><path d="M0,0 L0.42,0 L0.48,0.62 L0.74,0.62 L0.79,0.18 L1,0.18 L1,1 L0,1 Z"/></clipPath></defs><rect x="0" y="0" width="600" height="44" fill="#0F2792"/><rect x="0" y="0" width="600" height="44" fill="#F0F4F9" clip-path="url(#${clipId})"/></svg>`,
    });

    const overlay = el('div', { className: 'bzl-nav-overlay is-open' }, [
      el('div', { className: 'bzl-nav-drawer' }, [
        el('div', { className: 'bzl-nav-drawer-head', textContent: 'NAVIGATION · .w--open' }),
        el(
          'ul',
          { className: 'bzl-nav-list' },
          t.m6MenuItems.map((item) => el('li', { textContent: item }))
        ),
      ]),
    ]);

    const stage = el('div', { className: 'bzl-stage bzl-blur-stage' }, [
      el('div', { className: 'bzl-blur-bg' }, [
        el('div', { className: 'bzl-blur-topbar' }, [
          el('span', { className: 'bzl-blur-brand', textContent: t.m6StageBrand }),
          el('span', { className: 'bzl-blur-dots', html: '<i></i><i></i><i></i>' }),
        ]),
        el('div', { className: 'bzl-blur-hero' }, [
          el('div', { className: 'bzl-blur-hero-title', textContent: t.m6StageHeading }),
          el('div', { className: 'bzl-blur-orbs' }, [
            el('span', { className: 'bzl-orb bzl-orb-1' }),
            el('span', { className: 'bzl-orb bzl-orb-2' }),
            el('span', { className: 'bzl-orb bzl-orb-3' }),
          ]),
        ]),
        chamferSvg,
      ]),
      overlay,
    ]);

    const toggleBtn = el('button', { type: 'button', className: 'bzl-btn bzl-btn-primary', 'aria-pressed': 'true', textContent: t.m6OpenOn });
    const blur5Btn = el('button', { type: 'button', className: 'bzl-seg-btn', 'aria-pressed': 'true', textContent: t.m6Blur5 });
    const blur20Btn = el('button', { type: 'button', className: 'bzl-seg-btn', 'aria-pressed': 'false', textContent: t.m6Blur20 });
    const status = el('div', { className: 'bzl-status' });

    function sync() {
      overlay.classList.toggle('is-open', isOpen);
      overlay.style.backdropFilter = `blur(${blurPx}px)`;
      overlay.style.webkitBackdropFilter = `blur(${blurPx}px)`;
      toggleBtn.setAttribute('aria-pressed', isOpen ? 'true' : 'false');
      toggleBtn.textContent = isOpen ? t.m6OpenOn : t.m6OpenOff;
      blur5Btn.setAttribute('aria-pressed', blurPx === 5 ? 'true' : 'false');
      blur20Btn.setAttribute('aria-pressed', blurPx === 20 ? 'true' : 'false');
      status.textContent = t.m6Status(isOpen, blurPx);
    }

    toggleBtn.addEventListener('click', () => {
      isOpen = !isOpen;
      sync();
    });
    blur5Btn.addEventListener('click', () => {
      blurPx = 5;
      isOpen = true;
      sync();
    });
    blur20Btn.addEventListener('click', () => {
      blurPx = 20;
      isOpen = true;
      sync();
    });

    const controls = el('div', { className: 'bzl-controls' }, [
      el('div', { className: 'bzl-ctrl-row' }, [
        toggleBtn,
        el('div', { className: 'bzl-seg' }, [blur5Btn, blur20Btn]),
      ]),
    ]);

    body.appendChild(stage);
    body.appendChild(controls);
    body.appendChild(status);
    sync();
    return { card };
  }

  let labCounter = 0;

  function mount(root) {
    if (!root || root.dataset.bzlInit === '1') return;
    root.dataset.bzlInit = '1';

    const langRaw = (root.getAttribute('data-lang') || 'en').toLowerCase();
    const lang = I18N[langRaw] ? langRaw : 'en';
    const t = I18N[lang];
    labCounter += 1;
    const uid = String(labCounter);

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const isReduced = () => mq.matches;

    const motionBadge = el('span', { className: 'bzl-live-pill' });
    function syncMotionBadge() {
      const reduced = isReduced();
      root.dataset.reducedMotion = reduced ? 'true' : 'false';
      motionBadge.textContent = reduced ? t.reducedBadge : t.motionReady;
    }

    const header = el('div', { className: 'bzl-head' }, [
      el('div', { className: 'bzl-head-copy' }, [
        el('div', { className: 'bzl-kicker', textContent: t.labKicker }),
        el('h3', { className: 'bzl-title', textContent: t.labTitle }),
        el('p', { className: 'bzl-sub', textContent: t.labSub }),
      ]),
      el('div', { className: 'bzl-head-right' }, [motionBadge]),
    ]);

    const modules = [
      buildSlideUp(t, isReduced),
      buildScrubWords(t, isReduced),
      buildDualArrowCta(t),
      buildCardCarousel(t, isReduced),
      buildMarquee(t, isReduced),
      buildBlurOverlay(t, uid),
    ];

    const grid = el('div', { className: 'bzl-grid' }, modules.map((m) => m.card));

    root.innerHTML = '';
    root.appendChild(header);
    root.appendChild(grid);
    syncMotionBadge();

    const handleMqChange = () => {
      syncMotionBadge();
      modules.forEach((m) => {
        if (typeof m.onReducedChange === 'function') m.onReducedChange();
      });
    };
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', handleMqChange);
    }
  }

  function initAll() {
    document.querySelectorAll('.bzl-lab').forEach(mount);
  }

  window.BizLinkMotionDemo = { init: initAll };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }
  document.addEventListener('astro:page-load', initAll);
})();
