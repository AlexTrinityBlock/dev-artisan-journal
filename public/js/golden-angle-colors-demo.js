/*
 * Interactive animated demo for:
 * "Auto-Selecting Card Colors on the Web with W3C CSS Color 4 Named Colors & the Golden Angle (137.508°)"
 *
 * Self-initializes on [data-ga-demo] elements, reading data-lang ("en" | "zh-hant" | "zh-hans").
 * Zero external dependencies.
 */
(() => {
  'use strict';

  const GOLDEN_ANGLE = 137.50776405003785; // 360 * (1 - 1 / phi)
  const LINEAR_STEP = 15;
  const AUTO_INTERVAL_MS = 650;
  const SWEEP_DURATION_MS = 340;
  const DEAL12_INTERVAL_MS = 160;

  // Complete W3C CSS Color Module Level 4 Named Colors (139 unique sRGB values from 148 spec keywords)
  const RAW_W3C_COLORS = [
    ['aliceblue', '#F0F8FF'], ['antiquewhite', '#FAEBD7'], ['aqua', '#00FFFF'], ['aquamarine', '#7FFFD4'],
    ['azure', '#F0FFFF'], ['beige', '#F5F5DC'], ['bisque', '#FFE4C4'], ['black', '#000000'],
    ['blanchedalmond', '#FFEBCD'], ['blue', '#0000FF'], ['blueviolet', '#8A2BE2'], ['brown', '#A52A2A'],
    ['burlywood', '#DEB887'], ['cadetblue', '#5F9EA0'], ['chartreuse', '#7FFF00'], ['chocolate', '#D2691E'],
    ['coral', '#FF7F50'], ['cornflowerblue', '#6495ED'], ['cornsilk', '#FFF8DC'], ['crimson', '#DC143C'],
    ['darkblue', '#00008B'], ['darkcyan', '#008B8B'], ['darkgoldenrod', '#B8860B'], ['darkgray', '#A9A9A9'],
    ['darkgreen', '#006400'], ['darkkhaki', '#BDB76B'], ['darkmagenta', '#8B008B'], ['darkolivegreen', '#556B2F'],
    ['darkorange', '#FF8C00'], ['darkorchid', '#9932CC'], ['darkred', '#8B0000'], ['darksalmon', '#E9967A'],
    ['darkseagreen', '#8FBC8F'], ['darkslateblue', '#483D8B'], ['darkslategray', '#2F4F4F'], ['darkturquoise', '#00CED1'],
    ['darkviolet', '#9400D3'], ['deeppink', '#FF1493'], ['deepskyblue', '#00BFFF'], ['dimgray', '#696969'],
    ['dodgerblue', '#1E90FF'], ['firebrick', '#B22222'], ['floralwhite', '#FFFAF0'], ['forestgreen', '#228B22'],
    ['fuchsia', '#FF00FF'], ['gainsboro', '#DCDCDC'], ['ghostwhite', '#F8F8FF'], ['gold', '#FFD700'],
    ['goldenrod', '#DAA520'], ['gray', '#808080'], ['green', '#008000'], ['greenyellow', '#ADFF2F'],
    ['honeydew', '#F0FFF0'], ['hotpink', '#FF69B4'], ['indianred', '#CD5C5C'], ['indigo', '#4B0082'],
    ['ivory', '#FFFFF0'], ['khaki', '#F0E68C'], ['lavender', '#E6E6FA'], ['lavenderblush', '#FFF0F5'],
    ['lawngreen', '#7CFC00'], ['lemonchiffon', '#FFFACD'], ['lightblue', '#ADD8E6'], ['lightcoral', '#F08080'],
    ['lightcyan', '#E0FFFF'], ['lightgoldenrodyellow', '#FAFAD2'], ['lightgray', '#D3D3D3'], ['lightgreen', '#90EE90'],
    ['lightpink', '#FFB6C1'], ['lightsalmon', '#FFA07A'], ['lightseagreen', '#20B2AA'], ['lightskyblue', '#87CEFA'],
    ['lightslategray', '#778899'], ['lightsteelblue', '#B0C4DE'], ['lightyellow', '#FFFFE0'], ['lime', '#00FF00'],
    ['limegreen', '#32CD32'], ['linen', '#FAF0E6'], ['maroon', '#800000'], ['mediumaquamarine', '#66CDAA'],
    ['mediumblue', '#0000CD'], ['mediumorchid', '#BA55D3'], ['mediumpurple', '#9370DB'], ['mediumseagreen', '#3CB371'],
    ['mediumslateblue', '#7B68EE'], ['mediumspringgreen', '#00FA9A'], ['mediumturquoise', '#48D1CC'], ['mediumvioletred', '#C71585'],
    ['midnightblue', '#191970'], ['mintcream', '#F5FFFA'], ['mistyrose', '#FFE4E1'], ['moccasin', '#FFE4B5'],
    ['navajowhite', '#FFDEAD'], ['navy', '#000080'], ['oldlace', '#FDF5E6'], ['olive', '#808000'],
    ['olivedrab', '#6B8E23'], ['orange', '#FFA500'], ['orangered', '#FF4500'], ['orchid', '#DA70D6'],
    ['palegoldenrod', '#EEE8AA'], ['palegreen', '#98FB98'], ['paleturquoise', '#AFEEEE'], ['palevioletred', '#DB7093'],
    ['papayawhip', '#FFEFD5'], ['peachpuff', '#FFDAB9'], ['peru', '#CD853F'], ['pink', '#FFC0CB'],
    ['plum', '#DDA0DD'], ['powderblue', '#B0E0E6'], ['purple', '#800080'], ['rebeccapurple', '#663399'],
    ['red', '#FF0000'], ['rosybrown', '#BC8F8F'], ['royalblue', '#4169E1'], ['saddlebrown', '#8B4513'],
    ['salmon', '#FA8072'], ['sandybrown', '#F4A460'], ['seagreen', '#2E8B57'], ['seashell', '#FFF5EE'],
    ['sienna', '#A0522D'], ['silver', '#C0C0C0'], ['skyblue', '#87CEEB'], ['slateblue', '#6A5ACD'],
    ['slategray', '#708090'], ['snow', '#FFFAFA'], ['springgreen', '#00FF7F'], ['steelblue', '#4682B4'],
    ['tan', '#D2B48C'], ['teal', '#008080'], ['thistle', '#D8BFD8'], ['tomato', '#FF6347'],
    ['turquoise', '#40E0D0'], ['violet', '#EE82EE'], ['wheat', '#F5DEB3'], ['white', '#FFFFFF'],
    ['whitesmoke', '#F5F5F5'], ['yellow', '#FFFF00'], ['yellowgreen', '#9ACD32'],
  ];

  const CYCLE12_NAMES = new Set([
    'crimson', 'darkorange', 'gold', 'yellowgreen', 'limegreen', 'mediumseagreen',
    'darkturquoise', 'dodgerblue', 'royalblue', 'blueviolet', 'fuchsia', 'deeppink',
  ]);

  function hexToHsl(hex) {
    const r = parseInt(hex.slice(1, 3), 16) / 255;
    const g = parseInt(hex.slice(3, 5), 16) / 255;
    const b = parseInt(hex.slice(5, 7), 16) / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const l = (max + min) / 2;
    let h = 0;
    let s = 0;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60;
    }
    return {
      h: Math.round(h * 10) / 10,
      s: Math.round(s * 1000) / 10,
      l: Math.round(l * 1000) / 10,
    };
  }

  function relativeLuminance(hex) {
    const r = parseInt(hex.slice(1, 3), 16) / 255;
    const g = parseInt(hex.slice(3, 5), 16) / 255;
    const b = parseInt(hex.slice(5, 7), 16) / 255;
    const lin = (c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  }

  const L_DARK_INK = relativeLuminance('#1C1C1A');
  function contrastTextColor(hex) {
    const L = relativeLuminance(hex);
    const contrastDark = (L + 0.05) / (L_DARK_INK + 0.05);
    const contrastLight = 1.05 / (L + 0.05);
    return contrastDark >= contrastLight ? '#1C1C1A' : '#FFFFFF';
  }

  const ALL_COLORS = RAW_W3C_COLORS.map(([name, hex]) => {
    const hsl = hexToHsl(hex);
    return {
      name,
      hex,
      h: hsl.h,
      s: hsl.s,
      l: hsl.l,
      text: contrastTextColor(hex),
    };
  });

  const POOLS = {
    chromatic: ALL_COLORS.filter((c) => c.s > 15), // 128 chromatic W3C colors
    all: ALL_COLORS, // 139 unique W3C colors
    cycle12: ALL_COLORS.filter((c) => CYCLE12_NAMES.has(c.name)), // 12-color cycle test
  };

  const I18N = {
    en: {
      eyebrow: 'INTERACTIVE SIMULATION // W3C CSS COLOR 4 + GOLDEN ANGLE',
      title: 'Hue Wheel & Card Color Dealer',
      addCard: '+ Add Card',
      autoPlay: 'Auto Play',
      pause: 'Pause',
      deal12: 'Deal 12',
      reset: 'Reset',
      strategyLabel: 'Strategy',
      strategyGolden: 'Golden Angle (+137.508°)',
      strategyLinear: 'Linear (+15°)',
      strategyRandom: 'Random',
      poolLabel: 'Color Pool',
      poolChromatic: 'Chromatic W3C (128)',
      poolAll: 'All Unique W3C (139)',
      poolCycle12: '12-Color Cycle Test',
      kpiHue: 'Target Hue',
      kpiSelected: 'Selected Color',
      kpiUsed: 'Used / Pool',
      kpiCycle: 'Cycle',
      kpiMinGap: 'Min Hue Gap',
      cyclePrefix: 'Cycle #',
      cycleResetBanner: (n) => `CYCLE #${n} — POOL EXHAUSTED, USED SET CLEARED`,
      cardsHeading: 'Dealt Cards',
      emptyCards: 'Click "+ Add Card" or "Deal 12" to start dealing colors.',
      tooltipUsed: 'Used',
      tooltipAvail: 'Available',
      reducedMotionNote: 'Reduced motion active: continuous sweep disabled.',
      wheelCenterIdle: 'READY',
    },
    'zh-hant': {
      eyebrow: '互動模擬 // W3C CSS COLOR 4 + 黃金角',
      title: '色相環與卡片發色模擬器',
      addCard: '+ 新增卡片',
      autoPlay: '自動播放',
      pause: '暫停',
      deal12: '連發 12 張',
      reset: '重設',
      strategyLabel: '步進策略',
      strategyGolden: '黃金角 (+137.508°)',
      strategyLinear: '線性步進 (+15°)',
      strategyRandom: '隨機色相',
      poolLabel: '色彩池',
      poolChromatic: '彩色 W3C (128)',
      poolAll: '全部唯一 W3C (139)',
      poolCycle12: '12 色循環測試',
      kpiHue: '目標色相',
      kpiSelected: '選中顏色',
      kpiUsed: '已用 / 總數',
      kpiCycle: '循環輪次',
      kpiMinGap: '最小色相間距',
      cyclePrefix: '第 #',
      cycleResetBanner: (n) => `第 #${n} 輪循環 — 色彩池已耗盡，已清空已用集合`,
      cardsHeading: '已發卡片序列',
      emptyCards: '點擊「+ 新增卡片」或「連發 12 張」開始發色。',
      tooltipUsed: '已使用',
      tooltipAvail: '可用',
      reducedMotionNote: '已啟用減少動態效果：停用連續掃描動畫。',
      wheelCenterIdle: '就緒',
    },
    'zh-hans': {
      eyebrow: '交互模拟 // W3C CSS COLOR 4 + 黄金角',
      title: '色相环与卡片发色模拟器',
      addCard: '+ 新增卡片',
      autoPlay: '自动播放',
      pause: '暂停',
      deal12: '连发 12 张',
      reset: '重置',
      strategyLabel: '步进策略',
      strategyGolden: '黄金角 (+137.508°)',
      strategyLinear: '线性步进 (+15°)',
      strategyRandom: '随机色相',
      poolLabel: '色彩池',
      poolChromatic: '彩色 W3C (128)',
      poolAll: '全部唯一 W3C (139)',
      poolCycle12: '12 色循环测试',
      kpiHue: '目标色相',
      kpiSelected: '选中颜色',
      kpiUsed: '已用 / 总数',
      kpiCycle: '循环轮次',
      kpiMinGap: '最小色相间距',
      cyclePrefix: '第 #',
      cycleResetBanner: (n) => `第 #${n} 轮循环 — 色彩池已耗尽，已清空已用集合`,
      cardsHeading: '已发卡片序列',
      emptyCards: '点击“+ 新增卡片”或“连发 12 张”开始发色。',
      tooltipUsed: '已使用',
      tooltipAvail: '可用',
      reducedMotionNote: '已启用减弱动态效果：停用连续扫描动画。',
      wheelCenterIdle: '就绪',
    },
  };

  function hueDistance(a, b) {
    const d = Math.abs(a - b) % 360;
    return d > 180 ? 360 - d : d;
  }

  function computeMinHueGap(cards) {
    if (cards.length < 2) return null;
    const hues = cards.map((c) => c.color.h).sort((a, b) => a - b);
    let minGap = 360;
    for (let i = 0; i < hues.length - 1; i++) {
      const gap = hues[i + 1] - hues[i];
      if (gap < minGap) minGap = gap;
    }
    const wrapGap = 360 - hues[hues.length - 1] + hues[0];
    if (wrapGap < minGap) minGap = wrapGap;
    return minGap;
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function isDarkTheme() {
    const doc = document.documentElement;
    return doc.classList.contains('dark') || doc.getAttribute('data-theme') === 'dark';
  }

  function mount(root) {
    if (root.dataset.gaMounted === 'true') return;
    root.dataset.gaMounted = 'true';

    const lang = I18N[root.dataset.lang] ? root.dataset.lang : 'en';
    const t = I18N[lang];
    const reducedMotionMQ = window.matchMedia('(prefers-reduced-motion: reduce)');

    // Locate DOM nodes
    const elEyebrow = root.querySelector('[data-ga-eyebrow]');
    const elTitle = root.querySelector('[data-ga-title]');
    const elBanner = root.querySelector('[data-ga-banner]');
    const btnAdd = root.querySelector('[data-ga-add]');
    const btnAuto = root.querySelector('[data-ga-auto]');
    const btnDeal12 = root.querySelector('[data-ga-deal12]');
    const btnReset = root.querySelector('[data-ga-reset]');
    const elStrategyLabel = root.querySelector('[data-ga-strategy-label]');
    const elPoolLabel = root.querySelector('[data-ga-pool-label]');
    const strategyBtns = Array.from(root.querySelectorAll('[data-ga-strategy]'));
    const poolBtns = Array.from(root.querySelectorAll('[data-ga-pool]'));

    const canvas = root.querySelector('[data-ga-canvas]');
    const tooltip = root.querySelector('[data-ga-tooltip]');
    const elHueVal = root.querySelector('[data-ga-hue]');
    const elHueLbl = root.querySelector('[data-ga-hue-lbl]');
    const elSelectedVal = root.querySelector('[data-ga-selected]');
    const elSelectedLbl = root.querySelector('[data-ga-selected-lbl]');
    const elUsedVal = root.querySelector('[data-ga-used]');
    const elUsedLbl = root.querySelector('[data-ga-used-lbl]');
    const elCycleVal = root.querySelector('[data-ga-cycle]');
    const elCycleLbl = root.querySelector('[data-ga-cycle-lbl]');
    const elMinGapVal = root.querySelector('[data-ga-mingap]');
    const elMinGapLbl = root.querySelector('[data-ga-mingap-lbl]');
    const elCardsHeading = root.querySelector('[data-ga-cards-heading]');
    const elCards = root.querySelector('[data-ga-cards]');
    const elMotionNote = root.querySelector('[data-ga-motion-note]');

    // Apply localized copy
    if (elEyebrow) elEyebrow.textContent = t.eyebrow;
    if (elTitle) elTitle.textContent = t.title;
    if (btnAdd) btnAdd.textContent = t.addCard;
    if (btnAuto) btnAuto.textContent = t.autoPlay;
    if (btnDeal12) btnDeal12.textContent = t.deal12;
    if (btnReset) btnReset.textContent = t.reset;
    if (elStrategyLabel) elStrategyLabel.textContent = t.strategyLabel;
    if (elPoolLabel) elPoolLabel.textContent = t.poolLabel;
    if (elHueLbl) elHueLbl.textContent = t.kpiHue;
    if (elSelectedLbl) elSelectedLbl.textContent = t.kpiSelected;
    if (elUsedLbl) elUsedLbl.textContent = t.kpiUsed;
    if (elCycleLbl) elCycleLbl.textContent = t.kpiCycle;
    if (elMinGapLbl) elMinGapLbl.textContent = t.kpiMinGap;
    if (elCardsHeading) elCardsHeading.textContent = t.cardsHeading;

    const strategyText = {
      golden: t.strategyGolden,
      linear: t.strategyLinear,
      random: t.strategyRandom,
    };
    strategyBtns.forEach((b) => {
      if (strategyText[b.dataset.gaStrategy]) b.textContent = strategyText[b.dataset.gaStrategy];
    });

    const poolText = {
      chromatic: t.poolChromatic,
      all: t.poolAll,
      cycle12: t.poolCycle12,
    };
    poolBtns.forEach((b) => {
      if (poolText[b.dataset.gaPool]) b.textContent = poolText[b.dataset.gaPool];
    });

    if (elMotionNote) {
      elMotionNote.textContent = reducedMotionMQ.matches ? t.reducedMotionNote : '';
      elMotionNote.hidden = !reducedMotionMQ.matches;
    }

    // Simulation state
    const state = {
      strategy: 'golden',
      poolKey: 'chromatic',
      pool: POOLS.chromatic,
      used: new Set(),
      cards: [],
      cycleCards: [],
      cycle: 1,
      cardSeq: 0,
      targetHue: 0,
      hasDealt: false,
      prevHue: 0,
      prevColor: null,
      currentColor: null,
      // Animation state
      animActive: false,
      animStart: 0,
      animFromHue: 0,
      animToHue: 0,
      needleHue: 0,
      // Auto-play / Deal-12 timers
      autoTimer: null,
      deal12Timer: null,
      bannerTimer: null,
      hoveredColor: null,
      dotPositions: [],
    };

    function syncControlButtons() {
      strategyBtns.forEach((b) => {
        const active = b.dataset.gaStrategy === state.strategy;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      poolBtns.forEach((b) => {
        const active = b.dataset.gaPool === state.poolKey;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      if (btnAuto) {
        const playing = state.autoTimer !== null;
        btnAuto.textContent = playing ? t.pause : t.autoPlay;
        btnAuto.classList.toggle('is-active', playing);
        btnAuto.setAttribute('aria-pressed', String(playing));
      }
    }

    function showBanner(msg) {
      if (!elBanner) return;
      elBanner.textContent = msg;
      elBanner.classList.add('is-visible');
      if (state.bannerTimer) clearTimeout(state.bannerTimer);
      state.bannerTimer = setTimeout(() => {
        elBanner.classList.remove('is-visible');
      }, 2800);
    }

    function updateReadouts() {
      if (elHueVal) {
        elHueVal.textContent = state.hasDealt ? `${state.targetHue.toFixed(1)}°` : '—';
      }
      if (elSelectedVal) {
        if (state.currentColor) {
          elSelectedVal.innerHTML = `<span class="ga-swatch-dot" style="background:${state.currentColor.hex}"></span><span>${state.currentColor.name}</span> <code>${state.currentColor.hex}</code>`;
        } else {
          elSelectedVal.textContent = '—';
        }
      }
      if (elUsedVal) {
        elUsedVal.textContent = `${state.used.size} / ${state.pool.length}`;
      }
      if (elCycleVal) {
        elCycleVal.textContent = lang === 'en' ? `${t.cyclePrefix}${state.cycle}` : `${t.cyclePrefix}${state.cycle}`;
      }
      if (elMinGapVal) {
        const gap = computeMinHueGap(state.cycleCards);
        elMinGapVal.textContent = gap === null ? '—' : `${gap.toFixed(1)}°`;
      }
    }

    function renderCards() {
      if (!elCards) return;
      if (state.cards.length === 0) {
        elCards.innerHTML = `<div class="ga-cards-empty">${t.emptyCards}</div>`;
        return;
      }
      const emptyEl = elCards.querySelector('.ga-cards-empty');
      if (emptyEl) emptyEl.remove();
    }

    function appendCardElement(card) {
      if (!elCards) return;
      const emptyEl = elCards.querySelector('.ga-cards-empty');
      if (emptyEl) emptyEl.remove();

      if (card.cycleStart && state.cards.length > 1) {
        const sep = document.createElement('div');
        sep.className = 'ga-cycle-sep';
        sep.textContent = `${t.cyclePrefix}${card.cycle}`;
        elCards.appendChild(sep);
      }

      const el = document.createElement('div');
      el.className = 'ga-card';
      el.style.backgroundColor = card.color.hex;
      el.style.color = card.color.text;
      const numStr = `#${String(card.seq).padStart(2, '0')}`;
      el.innerHTML = `
        <div class="ga-card-top">
          <span class="ga-card-num">${numStr}</span>
          <span class="ga-card-hue">${Math.round(card.color.h)}°</span>
        </div>
        <div class="ga-card-name">${card.color.name}</div>
        <div class="ga-card-hex">${card.color.hex}</div>
      `;
      elCards.appendChild(el);
      elCards.scrollTop = elCards.scrollHeight;
    }

    function pickNextColor() {
      let cycleReset = false;
      if (state.used.size >= state.pool.length) {
        state.used.clear();
        state.cycle += 1;
        state.cycleCards = [];
        cycleReset = true;
        showBanner(t.cycleResetBanner(state.cycle));
      }

      const prevHue = state.hasDealt ? state.targetHue : 0;
      let nextHue = 0;
      if (!state.hasDealt) {
        nextHue = state.strategy === 'random' ? Math.random() * 360 : 0;
      } else if (state.strategy === 'golden') {
        nextHue = (prevHue + GOLDEN_ANGLE) % 360;
      } else if (state.strategy === 'linear') {
        nextHue = (prevHue + LINEAR_STEP) % 360;
      } else {
        nextHue = Math.random() * 360;
      }

      let best = null;
      let bestDist = Infinity;
      let bestTie = Infinity;
      for (let i = 0; i < state.pool.length; i++) {
        const c = state.pool[i];
        if (state.used.has(c.name)) continue;
        const dist = hueDistance(c.h, nextHue);
        const tie = Math.abs(c.l - 50) + Math.abs(c.s - 75) * 0.5;
        if (dist < bestDist - 0.001 || (Math.abs(dist - bestDist) <= 0.001 && tie < bestTie)) {
          best = c;
          bestDist = dist;
          bestTie = tie;
        }
      }

      state.used.add(best.name);
      state.prevHue = prevHue;
      state.prevColor = state.currentColor;
      state.targetHue = nextHue;
      state.currentColor = best;
      state.hasDealt = true;
      state.cardSeq += 1;

      const card = {
        seq: state.cardSeq,
        cycle: state.cycle,
        cycleStart: cycleReset,
        color: best,
        targetHue: nextHue,
      };
      state.cards.push(card);
      state.cycleCards.push(card);

      // Start needle sweep animation
      if (reducedMotionMQ.matches || state.cards.length === 1) {
        state.animActive = false;
        state.needleHue = nextHue;
      } else {
        state.animActive = true;
        state.animStart = performance.now();
        state.animFromHue = prevHue;
        state.animToHue = nextHue;
      }

      appendCardElement(card);
      updateReadouts();
      requestDraw();
    }

    function stopAuto() {
      if (state.autoTimer !== null) {
        clearInterval(state.autoTimer);
        state.autoTimer = null;
      }
      syncControlButtons();
    }

    function stopDeal12() {
      if (state.deal12Timer !== null) {
        clearInterval(state.deal12Timer);
        state.deal12Timer = null;
      }
    }

    function toggleAuto() {
      stopDeal12();
      if (state.autoTimer !== null) {
        stopAuto();
        return;
      }
      pickNextColor();
      state.autoTimer = setInterval(pickNextColor, AUTO_INTERVAL_MS);
      syncControlButtons();
    }

    function dealTwelve() {
      stopAuto();
      stopDeal12();
      let remaining = 12;
      pickNextColor();
      remaining -= 1;
      state.deal12Timer = setInterval(() => {
        if (remaining <= 0) {
          stopDeal12();
          return;
        }
        pickNextColor();
        remaining -= 1;
      }, DEAL12_INTERVAL_MS);
    }

    function resetAll() {
      stopAuto();
      stopDeal12();
      state.used.clear();
      state.cards = [];
      state.cycleCards = [];
      state.cycle = 1;
      state.cardSeq = 0;
      state.targetHue = 0;
      state.hasDealt = false;
      state.prevHue = 0;
      state.prevColor = null;
      state.currentColor = null;
      state.animActive = false;
      state.needleHue = 0;
      if (elBanner) elBanner.classList.remove('is-visible');
      if (elCards) elCards.innerHTML = '';
      renderCards();
      updateReadouts();
      requestDraw();
    }

    // Canvas drawing
    let rafId = null;
    function requestDraw() {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(drawLoop);
    }

    function drawLoop(now) {
      rafId = null;
      drawWheel(now);
      const shouldContinue = state.animActive || (!reducedMotionMQ.matches && state.currentColor !== null);
      if (shouldContinue) {
        rafId = requestAnimationFrame(drawLoop);
      }
    }

    function drawWheel(now) {
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const size = Math.max(220, Math.min(rect.width || 320, 420));
      if (canvas.width !== Math.round(size * dpr) || canvas.height !== Math.round(size * dpr)) {
        canvas.width = Math.round(size * dpr);
        canvas.height = Math.round(size * dpr);
      }

      const ctx = canvas.getContext('2d');
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, size, size);

      const dark = isDarkTheme();
      const ink = dark ? '#F0EFEB' : '#1C1C1A';
      const muted = dark ? '#8E8B82' : '#6E6D68';
      const grid = dark ? '#34332E' : '#DEDDD6';
      const paper = dark ? '#1C1C1A' : '#F0EFEB';

      const cx = size / 2;
      const cy = size / 2;
      const outerR = size * 0.41;
      const innerR = size * 0.22;
      const ringSpan = outerR - innerR;

      // Update needle animation
      if (state.animActive) {
        const elapsed = now - state.animStart;
        const progress = Math.min(1, elapsed / SWEEP_DURATION_MS);
        const eased = easeOutCubic(progress);
        let delta = state.animToHue - state.animFromHue;
        if (state.strategy === 'golden') {
          delta = GOLDEN_ANGLE;
        } else if (state.strategy === 'linear') {
          delta = LINEAR_STEP;
        } else {
          if (delta > 180) delta -= 360;
          if (delta < -180) delta += 360;
        }
        state.needleHue = (state.animFromHue + delta * eased + 360) % 360;
        if (progress >= 1) {
          state.animActive = false;
          state.needleHue = state.animToHue;
        }
      }

      // 1. Subtle outer hue spectrum ring (360 1-deg segments)
      for (let deg = 0; deg < 360; deg += 2) {
        const a0 = ((deg - 90) * Math.PI) / 180;
        const a1 = ((deg + 2.5 - 90) * Math.PI) / 180;
        ctx.beginPath();
        ctx.arc(cx, cy, outerR + 7, a0, a1);
        ctx.strokeStyle = `hsl(${deg}, 75%, ${dark ? 54 : 48}%)`;
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      // 2. Concentric mono guide rings + 30° ticks
      ctx.strokeStyle = grid;
      ctx.lineWidth = 0.8;
      [innerR, (innerR + outerR) / 2, outerR].forEach((r) => {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      });

      ctx.font = '600 9px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let deg = 0; deg < 360; deg += 30) {
        const rad = ((deg - 90) * Math.PI) / 180;
        const x1 = cx + Math.cos(rad) * (outerR + 10);
        const y1 = cy + Math.sin(rad) * (outerR + 10);
        const x2 = cx + Math.cos(rad) * (outerR + 14);
        const y2 = cy + Math.sin(rad) * (outerR + 14);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.strokeStyle = deg % 90 === 0 ? ink : grid;
        ctx.lineWidth = deg % 90 === 0 ? 1.2 : 0.8;
        ctx.stroke();

        if (deg % 90 === 0) {
          const lx = cx + Math.cos(rad) * (outerR + 23);
          const ly = cy + Math.sin(rad) * (outerR + 23);
          ctx.fillStyle = muted;
          ctx.fillText(`${deg}°`, lx, ly);
        }
      }

      // 3. Step arc & chord between previous and current selection
      if (state.hasDealt && state.cards.length >= 2) {
        const aStart = ((state.prevHue - 90) * Math.PI) / 180;
        const aEnd = ((state.needleHue - 90) * Math.PI) / 180;
        ctx.beginPath();
        ctx.arc(cx, cy, outerR + 1, aStart, aEnd, false);
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([3, 3]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Helper to map color -> (x, y)
      function colorPoint(c) {
        const rad = ((c.h - 90) * Math.PI) / 180;
        const frac = state.poolKey === 'cycle12' ? 0.65 : 0.15 + (c.s / 100) * 0.8;
        const r = innerR + frac * ringSpan;
        return { x: cx + Math.cos(rad) * r, y: cy + Math.sin(rad) * r };
      }

      if (state.prevColor && state.currentColor) {
        const p1 = colorPoint(state.prevColor);
        const p2 = colorPoint(state.currentColor);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.strokeStyle = dark ? 'rgba(240,239,235,0.35)' : 'rgba(28,28,26,0.35)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      // 4. Plot every color in the active pool
      const dotPositions = [];
      const baseDotR = state.poolKey === 'cycle12' ? 7 : 3.6;
      for (let i = 0; i < state.pool.length; i++) {
        const c = state.pool[i];
        const pt = colorPoint(c);
        const used = state.used.has(c.name);
        const isCurrent = state.currentColor && state.currentColor.name === c.name;
        const isHovered = state.hoveredColor && state.hoveredColor.name === c.name;
        dotPositions.push({ c, x: pt.x, y: pt.y, r: baseDotR });

        ctx.beginPath();
        ctx.arc(pt.x, pt.y, isCurrent ? baseDotR + 2 : baseDotR, 0, Math.PI * 2);
        ctx.fillStyle = c.hex;
        ctx.fill();

        if (used) {
          ctx.lineWidth = isCurrent ? 2.2 : 1.5;
          ctx.strokeStyle = ink;
          ctx.stroke();
        } else {
          ctx.lineWidth = 0.6;
          ctx.strokeStyle = dark ? 'rgba(240,239,235,0.28)' : 'rgba(28,28,26,0.28)';
          ctx.stroke();
        }

        if (isHovered && !isCurrent) {
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, baseDotR + 3.5, 0, Math.PI * 2);
          ctx.strokeStyle = ink;
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }

        if (isCurrent) {
          const pulse = reducedMotionMQ.matches ? 0.5 : 0.5 + 0.5 * Math.sin(now / 260);
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, baseDotR + 4 + pulse * 4, 0, Math.PI * 2);
          ctx.strokeStyle = ink;
          ctx.lineWidth = 1.3;
          ctx.globalAlpha = 0.85 - pulse * 0.45;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }
      state.dotPositions = dotPositions;

      // 5. Needle from center to target hue
      if (state.hasDealt) {
        const nRad = ((state.needleHue - 90) * Math.PI) / 180;
        const nx = cx + Math.cos(nRad) * (outerR + 6);
        const ny = cy + Math.sin(nRad) * (outerR + 6);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(nx, ny);
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.8;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(nx, ny, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = ink;
        ctx.fill();
      }

      // 6. Center hub readout
      ctx.beginPath();
      ctx.arc(cx, cy, innerR - 8, 0, Math.PI * 2);
      ctx.fillStyle = paper;
      ctx.fill();
      ctx.strokeStyle = grid;
      ctx.lineWidth = 0.9;
      ctx.stroke();

      ctx.fillStyle = ink;
      ctx.font = '700 13px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
      ctx.fillText(state.hasDealt ? `${state.needleHue.toFixed(1)}°` : t.wheelCenterIdle, cx, cy - 5);

      ctx.fillStyle = muted;
      ctx.font = '600 9px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
      const deltaLabel = state.strategy === 'golden' ? '+137.508°' : state.strategy === 'linear' ? '+15°' : 'RANDOM';
      ctx.fillText(deltaLabel, cx, cy + 10);

      ctx.restore();
    }

    // Canvas hover tooltip
    if (canvas && tooltip) {
      canvas.addEventListener('pointermove', (ev) => {
        const rect = canvas.getBoundingClientRect();
        const x = ev.clientX - rect.left;
        const y = ev.clientY - rect.top;
        let hit = null;
        let minD = 12;
        for (let i = 0; i < state.dotPositions.length; i++) {
          const d = state.dotPositions[i];
          const dist = Math.hypot(x - d.x, y - d.y);
          if (dist < minD) {
            minD = dist;
            hit = d;
          }
        }
        if (hit) {
          state.hoveredColor = hit.c;
          const usedLabel = state.used.has(hit.c.name) ? t.tooltipUsed : t.tooltipAvail;
          tooltip.innerHTML = `<span class="ga-swatch-dot" style="background:${hit.c.hex}"></span><strong>${hit.c.name}</strong> <code>${hit.c.hex}</code> · ${Math.round(hit.c.h)}° · ${usedLabel}`;
          tooltip.hidden = false;
          tooltip.style.left = `${Math.min(rect.width - 180, Math.max(8, x + 10))}px`;
          tooltip.style.top = `${Math.max(8, y - 30)}px`;
        } else {
          state.hoveredColor = null;
          tooltip.hidden = true;
        }
        requestDraw();
      });

      canvas.addEventListener('pointerleave', () => {
        state.hoveredColor = null;
        tooltip.hidden = true;
        requestDraw();
      });
    }

    // Event bindings
    if (btnAdd) btnAdd.addEventListener('click', () => { stopAuto(); stopDeal12(); pickNextColor(); });
    if (btnAuto) btnAuto.addEventListener('click', toggleAuto);
    if (btnDeal12) btnDeal12.addEventListener('click', dealTwelve);
    if (btnReset) btnReset.addEventListener('click', resetAll);

    strategyBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.strategy = btn.dataset.gaStrategy;
        syncControlButtons();
        requestDraw();
      });
    });

    poolBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextKey = btn.dataset.gaPool;
        if (nextKey === state.poolKey) return;
        state.poolKey = nextKey;
        state.pool = POOLS[nextKey] || POOLS.chromatic;
        resetAll();
        syncControlButtons();
      });
    });

    // Redraw on theme change or resize
    const observer = new MutationObserver(() => requestDraw());
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme'] });
    window.addEventListener('resize', requestDraw);

    // Initial render
    syncControlButtons();
    renderCards();
    updateReadouts();
    requestDraw();
  }

  function initAll() {
    document.querySelectorAll('[data-ga-demo]').forEach(mount);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }
  document.addEventListener('astro:page-load', initAll);
})();
