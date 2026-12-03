(() => {
  'use strict';

  const I18N = {
    en: {
      kicker: 'Interactive Simulator · arXiv:2605.17193',
      title: 'Lexical–Semantic Dissociation & Intervention Explorer',
      sub: 'Switch between five empirical regimes and scrub across 1,000 closed-loop rounds to inspect how surface vocabulary diverges from semantic diversity.',
      regimeLabel: 'Empirical Regime',
      roundLabel: 'Conversation Round',
      earlyMarker: 'Round 50 (Early Predictor · MAE = 0.060)',
      kpis: {
        lexical: 'Cumulative Lexical',
        withinDist: 'Within-Run Semantic',
        crossDist: 'Cross-Run / Vendi',
        outcome: 'Collapse Verdict',
      },
      chartTitle: 'Normalized Trajectory (Round 10 → 1,000)',
      legendLexical: 'Lexical |⋃ Uᵢ| (surface)',
      legendSemantic: 'Semantic 1 - cos (meaning)',
      mechTitle: 'Mechanistic Diagnostics at Round',
      headLabel: 'Head Tokens (Top 10% Survival)',
      tailLabel: 'Tail Tokens (Bottom 10% Survival)',
      inductionTitle: 'Induction-Head Amplification',
      inductionStats: '+3.920 logit margin · 61.1% top-1 · p = 4.5e-27',
      footLeft: '0 weight updates · Inference-time closed loop',
      footRight: 'arXiv:2605.17193',
      regimes: [
        {
          id: 'baseline',
          tab: 'Baseline (T = 0.9)',
          lexical: '1.0×',
          within: '0.192 dist',
          cross: 'Vendi Δ = -0.020',
          verdict: 'Collapsed',
          verdictTone: 'bad',
          lexEnd: 0.48,
          semStart: 0.56,
          semEnd: 0.192,
          headBase: 0.94,
          tailEnd: 0.18,
          note: 'Baseline (T = 0.9, 1,000 rounds, 5 models): Semantic distance plateaus at 0.192 (Vendi Δ = -0.020) while lexical tokens accumulate (1.0×). The first 50 rounds already predict the late plateau (MAE = 0.060).',
        },
        {
          id: 'hightemp',
          tab: 'High Temp (T = 2.0)',
          lexical: '36× / 21×',
          within: '0.15 → 0.02',
          cross: '0.45 → 0.02',
          verdict: 'Worse Collapse',
          verdictTone: 'bad',
          lexEnd: 0.96,
          semStart: 0.52,
          semEnd: 0.04,
          headBase: 0.88,
          tailEnd: 0.09,
          note: 'High Temperature (T = 2.0): Phi-4 explodes 36× lexically while within-run semantic diversity drops 0.15 → 0.02 and cross-run drops 0.45 → 0.02. GPT-4-mini explodes 21× lexically while semantic diversity falls 0.11 → 0.03 (cross-run 0.27 → 0.04).',
        },
        {
          id: 'antisyc',
          tab: 'Anti-Sycophancy (α = -10)',
          lexical: '0.7×',
          within: 'adj. p > 0.05',
          cross: 'Bias -58%',
          verdict: 'Not Attenuated',
          verdictTone: 'bad',
          lexEnd: 0.41,
          semStart: 0.54,
          semEnd: 0.21,
          headBase: 0.92,
          tailEnd: 0.20,
          note: 'Anti-Sycophancy Steering (Llama-3-8B, Layer 20, α = -10): Activation steering cuts compliance bias by 58%, yet semantic collapse is not attenuated (adj. p > 0.05).',
        },
        {
          id: 'grpo',
          tab: 'GRPO Diversity RL',
          lexical: '0.68×',
          within: 'Degenerate ↑',
          cross: 'Nonsense Loop',
          verdict: 'Reward Hacked',
          verdictTone: 'warn',
          lexEnd: 0.34,
          semStart: 0.50,
          semEnd: 0.62,
          headBase: 0.76,
          tailEnd: 0.28,
          note: 'GRPO Diversity RL (Qwen-7B): Cross-run embedding distance appears to rise, but inspection shows the policy games the diversity reward via degenerate, repetitive, or nonsensical tokens.',
        },
        {
          id: 'human',
          tab: 'Human Baseline (Reddit)',
          lexical: 'Organic',
          within: 'Δ +0.140',
          cross: 'Vendi Δ +0.313',
          verdict: 'Sustained Diversity',
          verdictTone: 'ok',
          lexEnd: 0.74,
          semStart: 0.48,
          semEnd: 0.76,
          headBase: 0.85,
          tailEnd: 0.68,
          note: 'Human Baseline (Reddit, 20,000-token matched threads): Unlike multi-LLM loops, human conversations steadily expand in meaning (within-run semantic Δ +0.140, Vendi Δ +0.313).',
        },
      ],
    },
    'zh-hant': {
      kicker: '互動模擬器 · arXiv:2605.17193',
      title: '詞彙－語意解離與干預手段探索器',
      sub: '切換五種論文實證情境並拖動 1,000 輪對話時間軸，觀察表面詞彙爆炸如何與深層語意收縮分道揚鑣。',
      regimeLabel: '實證情境',
      roundLabel: '對話輪次',
      earlyMarker: '第 50 輪（早期預測點 · MAE = 0.060）',
      kpis: {
        lexical: '累積詞彙量',
        withinDist: '單次內語意距離',
        crossDist: '跨次 / Vendi 指標',
        outcome: '塌縮判定',
      },
      chartTitle: '正規化演化軌跡（第 10 輪 → 第 1,000 輪）',
      legendLexical: '詞彙多樣性 |⋃ Uᵢ|（表面）',
      legendSemantic: '語意距離 1 - cos（意義）',
      mechTitle: '當前輪次機制診斷：第',
      headLabel: '頭部詞元（前 10% 存活率）',
      tailLabel: '尾部詞元（後 10% 存活率）',
      inductionTitle: '歸納頭（Induction Head）放大效應',
      inductionStats: '+3.920 logit 邊際 · 61.1% top-1 · p = 4.5e-27',
      footLeft: '0 權重更新 · 純推論期閉環',
      footRight: 'arXiv:2605.17193',
      regimes: [
        {
          id: 'baseline',
          tab: '基準線 (T = 0.9)',
          lexical: '1.0×',
          within: '0.192 平台',
          cross: 'Vendi Δ = -0.020',
          verdict: '語意塌縮',
          verdictTone: 'bad',
          lexEnd: 0.48,
          semStart: 0.56,
          semEnd: 0.192,
          headBase: 0.94,
          tailEnd: 0.18,
          note: '基準線（T = 0.9，1,000 輪，5 個模型）：詞彙持續累積（1.0×），但語意距離收斂至 0.192 平台（Vendi Δ = -0.020）。前 50 輪即可預測最終平台（MAE = 0.060）。',
        },
        {
          id: 'hightemp',
          tab: '高溫取樣 (T = 2.0)',
          lexical: '36× / 21×',
          within: '0.15 → 0.02',
          cross: '0.45 → 0.02',
          verdict: '加速塌縮',
          verdictTone: 'bad',
          lexEnd: 0.96,
          semStart: 0.52,
          semEnd: 0.04,
          headBase: 0.88,
          tailEnd: 0.09,
          note: '高溫取樣（T = 2.0）：Phi-4 詞彙暴增 36×，單次內語意卻從 0.15 跌至 0.02，跨次從 0.45 跌至 0.02；GPT-4-mini 詞彙暴增 21×，單次內語意從 0.11 跌至 0.03（跨次 0.27 → 0.04）。',
        },
        {
          id: 'antisyc',
          tab: '反奉承引導 (α = -10)',
          lexical: '0.7×',
          within: 'adj. p > 0.05',
          cross: '順從偏誤 -58%',
          verdict: '未能緩解',
          verdictTone: 'bad',
          lexEnd: 0.41,
          semStart: 0.54,
          semEnd: 0.21,
          headBase: 0.92,
          tailEnd: 0.20,
          note: '反奉承激活引導（Llama-3-8B 第 20 層，α = -10）：成功將順從偏誤降低 58%，但語意塌縮並未減弱（adj. p > 0.05）。',
        },
        {
          id: 'grpo',
          tab: 'GRPO 多樣性 RL',
          lexical: '0.68×',
          within: '退化性上升 ↑',
          cross: '無意義重複',
          verdict: '獎勵駭客',
          verdictTone: 'warn',
          lexEnd: 0.34,
          semStart: 0.50,
          semEnd: 0.62,
          headBase: 0.76,
          tailEnd: 0.28,
          note: 'GRPO 多樣性強化學習（Qwen-7B）：跨次嵌入距離看似上升，實際上是模型透過輸出重複、無意義或退化的詞元序列來投機取得多樣性獎勵。',
        },
        {
          id: 'human',
          tab: '人類基準 (Reddit)',
          lexical: '自然增長',
          within: 'Δ +0.140',
          cross: 'Vendi Δ +0.313',
          verdict: '持續發散',
          verdictTone: 'ok',
          lexEnd: 0.74,
          semStart: 0.48,
          semEnd: 0.76,
          headBase: 0.85,
          tailEnd: 0.68,
          note: '人類基準（Reddit 匹配 20,000 詞元討論串）：與多模型閉環相反，人類對話的語意多樣性穩定擴張（單次內 Δ +0.140，Vendi Δ +0.313）。',
        },
      ],
    },
    'zh-hans': {
      kicker: '互动模拟器 · arXiv:2605.17193',
      title: '词汇－语义解离与干预手段探索器',
      sub: '切换五种论文实证情景并拖动 1,000 轮对话时间轴，观察表面词汇爆炸如何与深层语义收缩分道扬镳。',
      regimeLabel: '实证情景',
      roundLabel: '对话轮次',
      earlyMarker: '第 50 轮（早期预测点 · MAE = 0.060）',
      kpis: {
        lexical: '累积词汇量',
        withinDist: '单次内语义距离',
        crossDist: '跨次 / Vendi 指标',
        outcome: '坍缩判定',
      },
      chartTitle: '归一化演化轨迹（第 10 轮 → 第 1,000 轮）',
      legendLexical: '词汇多样性 |⋃ Uᵢ|（表面）',
      legendSemantic: '语义距离 1 - cos（意义）',
      mechTitle: '当前轮次机制诊断：第',
      headLabel: '头部词元（前 10% 存活率）',
      tailLabel: '尾部词元（后 10% 存活率）',
      inductionTitle: '归纳头（Induction Head）放大效应',
      inductionStats: '+3.920 logit 边际 · 61.1% top-1 · p = 4.5e-27',
      footLeft: '0 权重更新 · 纯推理期闭环',
      footRight: 'arXiv:2605.17193',
      regimes: [
        {
          id: 'baseline',
          tab: '基准线 (T = 0.9)',
          lexical: '1.0×',
          within: '0.192 平台',
          cross: 'Vendi Δ = -0.020',
          verdict: '语义坍缩',
          verdictTone: 'bad',
          lexEnd: 0.48,
          semStart: 0.56,
          semEnd: 0.192,
          headBase: 0.94,
          tailEnd: 0.18,
          note: '基准线（T = 0.9，1,000 轮，5 个模型）：词汇持续累积（1.0×），但语义距离收敛至 0.192 平台（Vendi Δ = -0.020）。前 50 轮即可预测最终平台（MAE = 0.060）。',
        },
        {
          id: 'hightemp',
          tab: '高温采样 (T = 2.0)',
          lexical: '36× / 21×',
          within: '0.15 → 0.02',
          cross: '0.45 → 0.02',
          verdict: '加速坍缩',
          verdictTone: 'bad',
          lexEnd: 0.96,
          semStart: 0.52,
          semEnd: 0.04,
          headBase: 0.88,
          tailEnd: 0.09,
          note: '高温采样（T = 2.0）：Phi-4 词汇暴增 36×，单次内语义却从 0.15 跌至 0.02，跨次从 0.45 跌至 0.02；GPT-4-mini 词汇暴增 21×，单次内语义从 0.11 跌至 0.03（跨次 0.27 → 0.04）。',
        },
        {
          id: 'antisyc',
          tab: '反奉承引导 (α = -10)',
          lexical: '0.7×',
          within: 'adj. p > 0.05',
          cross: '顺从偏误 -58%',
          verdict: '未能缓解',
          verdictTone: 'bad',
          lexEnd: 0.41,
          semStart: 0.54,
          semEnd: 0.21,
          headBase: 0.92,
          tailEnd: 0.20,
          note: '反奉承激活引导（Llama-3-8B 第 20 层，α = -10）：成功将顺从偏误降低 58%，但语义坍缩并未减弱（adj. p > 0.05）。',
        },
        {
          id: 'grpo',
          tab: 'GRPO 多样性 RL',
          lexical: '0.68×',
          within: '退化性上升 ↑',
          cross: '无意义重复',
          verdict: '奖励黑客',
          verdictTone: 'warn',
          lexEnd: 0.34,
          semStart: 0.50,
          semEnd: 0.62,
          headBase: 0.76,
          tailEnd: 0.28,
          note: 'GRPO 多样性强化学习（Qwen-7B）：跨次嵌入距离看似上升，实际上是模型通过输出重复、无意义或退化的词元序列来投机获取多样性奖励。',
        },
        {
          id: 'human',
          tab: '人类基准 (Reddit)',
          lexical: '自然增长',
          within: 'Δ +0.140',
          cross: 'Vendi Δ +0.313',
          verdict: '持续发散',
          verdictTone: 'ok',
          lexEnd: 0.74,
          semStart: 0.48,
          semEnd: 0.76,
          headBase: 0.85,
          tailEnd: 0.68,
          note: '人类基准（Reddit 匹配 20,000 词元讨论串）：与多模型闭环相反，人类对话的语义多样性稳定扩张（单次内 Δ +0.140，Vendi Δ +0.313）。',
        },
      ],
    },
  };

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function svgEl(tag, attrs) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        node.setAttribute(k, String(v));
      }
    }
    return node;
  }

  function evalRegimeAtRound(regime, round) {
    const t = Math.max(0, Math.min(1, (round - 10) / 990));
    const lexVal = 0.14 + (regime.lexEnd - 0.14) * Math.pow(t, 0.52);

    let semVal;
    if (regime.id === 'human' || regime.id === 'grpo') {
      semVal = regime.semStart + (regime.semEnd - regime.semStart) * (1 - Math.exp(-3.2 * t));
    } else {
      semVal = regime.semEnd + (regime.semStart - regime.semEnd) * Math.exp(-11 * t);
    }

    const headSurv = regime.headBase + (1 - regime.headBase) * (1 - Math.exp(-4 * t)) * 0.4;
    const tailSurv =
      regime.id === 'human'
        ? 0.82 - (0.82 - regime.tailEnd) * Math.pow(t, 0.6)
        : 0.92 * Math.exp(-5.5 * t) + regime.tailEnd * (1 - Math.exp(-5.5 * t));

    return {
      lex: Math.max(0.02, Math.min(1, lexVal)),
      sem: Math.max(0.02, Math.min(1, semVal)),
      head: Math.max(0.05, Math.min(1, headSurv)),
      tail: Math.max(0.05, Math.min(1, tailSurv)),
    };
  }

  function initDemo(root) {
    if (!root || root.dataset.mscInit === '1') return;
    root.dataset.mscInit = '1';

    const langKey = root.dataset.lang && I18N[root.dataset.lang] ? root.dataset.lang : 'en';
    const copy = I18N[langKey];

    let activeRegimeId = 'baseline';
    let currentRound = 200;

    root.className = 'msc-demo';
    root.innerHTML = '';

    // Header
    const head = el('div', 'msc-head');
    const headMeta = el('div', 'msc-head-meta');
    headMeta.appendChild(el('span', 'msc-kicker', copy.kicker));
    headMeta.appendChild(el('h4', 'msc-title', copy.title));
    headMeta.appendChild(el('p', 'msc-sub', copy.sub));
    head.appendChild(headMeta);
    root.appendChild(head);

    // Controls
    const controls = el('div', 'msc-controls');

    const regimeRow = el('div', 'msc-control-block');
    regimeRow.appendChild(el('div', 'msc-label', copy.regimeLabel));
    const seg = el('div', 'msc-seg');
    seg.setAttribute('role', 'tablist');
    const tabButtons = {};
    for (const r of copy.regimes) {
      const btn = el('button', 'msc-seg-btn', r.tab);
      btn.type = 'button';
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', r.id === activeRegimeId ? 'true' : 'false');
      btn.addEventListener('click', () => {
        activeRegimeId = r.id;
        render();
      });
      seg.appendChild(btn);
      tabButtons[r.id] = btn;
    }
    regimeRow.appendChild(seg);
    controls.appendChild(regimeRow);

    const sliderRow = el('div', 'msc-slider-block');
    const sliderHead = el('div', 'msc-slider-head');
    sliderHead.appendChild(el('label', 'msc-label', copy.roundLabel));
    const roundValEl = el('span', 'msc-round-val', '200 / 1,000');
    sliderHead.appendChild(roundValEl);
    sliderRow.appendChild(sliderHead);

    const slider = document.createElement('input');
    slider.type = 'range';
    slider.className = 'msc-slider';
    slider.min = '10';
    slider.max = '1000';
    slider.step = '10';
    slider.value = String(currentRound);
    slider.setAttribute('aria-label', copy.roundLabel);
    slider.addEventListener('input', () => {
      currentRound = Number(slider.value);
      render();
    });
    sliderRow.appendChild(slider);

    const ticks = el('div', 'msc-slider-ticks');
    ticks.appendChild(el('span', '', '10'));
    ticks.appendChild(el('span', 'msc-tick-early', copy.earlyMarker));
    ticks.appendChild(el('span', '', '1,000'));
    sliderRow.appendChild(ticks);
    controls.appendChild(sliderRow);

    root.appendChild(controls);

    // KPI Grid
    const kpiGrid = el('div', 'msc-kpis');
    const kpiEls = {};
    for (const key of ['lexical', 'withinDist', 'crossDist', 'outcome']) {
      const card = el('div', 'msc-kpi');
      card.appendChild(el('div', 'msc-kpi-lbl', copy.kpis[key]));
      const val = el('div', 'msc-kpi-val', '');
      card.appendChild(val);
      kpiGrid.appendChild(card);
      kpiEls[key] = val;
    }
    root.appendChild(kpiGrid);

    // Main Split: Chart + Mechanistic Panel
    const stage = el('div', 'msc-stage');

    const chartCard = el('div', 'msc-panel');
    const chartHead = el('div', 'msc-panel-head');
    chartHead.appendChild(el('span', 'msc-panel-title', copy.chartTitle));
    const legend = el('div', 'msc-legend');
    const leg1 = el('span', 'msc-leg-item');
    leg1.appendChild(el('i', 'msc-swatch msc-swatch--dashed'));
    leg1.appendChild(document.createTextNode(copy.legendLexical));
    const leg2 = el('span', 'msc-leg-item');
    leg2.appendChild(el('i', 'msc-swatch msc-swatch--solid'));
    leg2.appendChild(document.createTextNode(copy.legendSemantic));
    legend.appendChild(leg1);
    legend.appendChild(leg2);
    chartHead.appendChild(legend);
    chartCard.appendChild(chartHead);

    const svgWrap = el('div', 'msc-svg-wrap');
    const svg = svgEl('svg', { viewBox: '0 0 520 200', class: 'msc-svg', role: 'img' });
    svgWrap.appendChild(svg);
    chartCard.appendChild(svgWrap);
    stage.appendChild(chartCard);

    const mechCard = el('div', 'msc-panel');
    const mechHead = el('div', 'msc-panel-head');
    const mechTitleEl = el('span', 'msc-panel-title', `${copy.mechTitle} ${currentRound}`);
    mechHead.appendChild(mechTitleEl);
    mechCard.appendChild(mechHead);

    const barsWrap = el('div', 'msc-bars');
    const headBarRow = el('div', 'msc-bar-row');
    const headMetaRow = el('div', 'msc-bar-meta');
    headMetaRow.appendChild(el('span', '', copy.headLabel));
    const headPctEl = el('span', 'msc-bar-pct', '');
    headMetaRow.appendChild(headPctEl);
    headBarRow.appendChild(headMetaRow);
    const headTrack = el('div', 'msc-bar-track');
    const headFill = el('div', 'msc-bar-fill msc-bar-fill--head');
    headTrack.appendChild(headFill);
    headBarRow.appendChild(headTrack);
    barsWrap.appendChild(headBarRow);

    const tailBarRow = el('div', 'msc-bar-row');
    const tailMetaRow = el('div', 'msc-bar-meta');
    tailMetaRow.appendChild(el('span', '', copy.tailLabel));
    const tailPctEl = el('span', 'msc-bar-pct', '');
    tailMetaRow.appendChild(tailPctEl);
    tailBarRow.appendChild(tailMetaRow);
    const tailTrack = el('div', 'msc-bar-track');
    const tailFill = el('div', 'msc-bar-fill msc-bar-fill--tail');
    tailTrack.appendChild(tailFill);
    tailBarRow.appendChild(tailTrack);
    barsWrap.appendChild(tailBarRow);

    const indBox = el('div', 'msc-ind-box');
    indBox.appendChild(el('div', 'msc-ind-title', copy.inductionTitle));
    indBox.appendChild(el('div', 'msc-ind-stats', copy.inductionStats));
    barsWrap.appendChild(indBox);

    mechCard.appendChild(barsWrap);
    stage.appendChild(mechCard);
    root.appendChild(stage);

    // Note box
    const noteEl = el('div', 'msc-note', '');
    root.appendChild(noteEl);

    // Footer
    const foot = el('div', 'msc-foot');
    foot.appendChild(el('span', '', copy.footLeft));
    foot.appendChild(el('span', 'msc-foot-right', copy.footRight));
    root.appendChild(foot);

    function renderChart(regime) {
      svg.innerHTML = '';
      const W = 520;
      const H = 200;
      const padL = 38;
      const padR = 16;
      const padT = 16;
      const padB = 28;
      const plotW = W - padL - padR;
      const plotH = H - padT - padB;

      const xFor = (r) => padL + ((r - 10) / 990) * plotW;
      const yFor = (v) => padT + (1 - v) * plotH;

      // Grid lines
      for (const gv of [0, 0.25, 0.5, 0.75, 1.0]) {
        const y = yFor(gv);
        svg.appendChild(
          svgEl('line', {
            x1: padL,
            y1: y,
            x2: W - padR,
            y2: y,
            stroke: '#e4e4e7',
            'stroke-width': 1,
          })
        );
        const lbl = svgEl('text', {
          x: padL - 6,
          y: y + 3,
          'text-anchor': 'end',
          fill: '#71717a',
          'font-size': 9,
          'font-family': 'ui-monospace, monospace',
        });
        lbl.textContent = gv.toFixed(2);
        svg.appendChild(lbl);
      }

      // Early predictor vertical marker at round 50
      const x50 = xFor(50);
      svg.appendChild(
        svgEl('line', {
          x1: x50,
          y1: padT,
          x2: x50,
          y2: H - padB,
          stroke: '#a1a1aa',
          'stroke-width': 1,
          'stroke-dasharray': '2 3',
        })
      );

      // Build curve paths
      let lexPath = '';
      let semPath = '';
      const steps = 40;
      for (let i = 0; i <= steps; i++) {
        const r = 10 + (990 * i) / steps;
        const pt = evalRegimeAtRound(regime, r);
        const cmd = i === 0 ? 'M' : 'L';
        lexPath += `${cmd} ${xFor(r).toFixed(1)} ${yFor(pt.lex).toFixed(1)} `;
        semPath += `${cmd} ${xFor(r).toFixed(1)} ${yFor(pt.sem).toFixed(1)} `;
      }

      svg.appendChild(
        svgEl('path', {
          d: lexPath.trim(),
          fill: 'none',
          stroke: '#52525b',
          'stroke-width': 1.8,
          'stroke-dasharray': '5 3',
        })
      );

      svg.appendChild(
        svgEl('path', {
          d: semPath.trim(),
          fill: 'none',
          stroke: '#18181b',
          'stroke-width': 2.2,
        })
      );

      // Current round scrubber line + points
      const cx = xFor(currentRound);
      const cur = evalRegimeAtRound(regime, currentRound);
      svg.appendChild(
        svgEl('line', {
          x1: cx,
          y1: padT,
          x2: cx,
          y2: H - padB,
          stroke: '#18181b',
          'stroke-width': 1.2,
        })
      );

      svg.appendChild(
        svgEl('circle', {
          cx: cx,
          cy: yFor(cur.lex),
          r: 4,
          fill: '#52525b',
          stroke: '#ffffff',
          'stroke-width': 1.5,
        })
      );
      svg.appendChild(
        svgEl('circle', {
          cx: cx,
          cy: yFor(cur.sem),
          r: 4.5,
          fill: '#18181b',
          stroke: '#ffffff',
          'stroke-width': 1.5,
        })
      );

      // X axis labels
      for (const xr of [10, 50, 250, 500, 750, 1000]) {
        const xl = svgEl('text', {
          x: xFor(xr),
          y: H - 10,
          'text-anchor': xr === 10 ? 'start' : xr === 1000 ? 'end' : 'middle',
          fill: '#71717a',
          'font-size': 9,
          'font-family': 'ui-monospace, monospace',
        });
        xl.textContent = `r=${xr}`;
        svg.appendChild(xl);
      }
    }

    function render() {
      const regime = copy.regimes.find((r) => r.id === activeRegimeId) || copy.regimes[0];

      for (const r of copy.regimes) {
        tabButtons[r.id].setAttribute('aria-selected', r.id === activeRegimeId ? 'true' : 'false');
      }

      roundValEl.textContent =
        langKey === 'en' ? `${currentRound} / 1,000` : `${currentRound} / 1,000`;

      kpiEls.lexical.textContent = regime.lexical;
      kpiEls.withinDist.textContent = regime.within;
      kpiEls.crossDist.textContent = regime.cross;
      kpiEls.outcome.textContent = regime.verdict;
      kpiEls.outcome.dataset.tone = regime.verdictTone;

      const cur = evalRegimeAtRound(regime, currentRound);
      mechTitleEl.textContent =
        langKey === 'en' ? `${copy.mechTitle} ${currentRound}` : `${copy.mechTitle} ${currentRound} 輪`;

      const headPct = Math.round(cur.head * 100);
      const tailPct = Math.round(cur.tail * 100);
      headPctEl.textContent = `${headPct}%`;
      tailPctEl.textContent = `${tailPct}%`;
      headFill.style.width = `${headPct}%`;
      tailFill.style.width = `${tailPct}%`;

      noteEl.textContent = regime.note;
      renderChart(regime);
    }

    render();
  }

  function boot() {
    const targets = document.querySelectorAll('#msc-demo, .msc-demo-mount');
    targets.forEach(initDemo);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
