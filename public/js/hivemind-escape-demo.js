(() => {
  'use strict';

  const TEMPS = [1, 2, 4, 8, 16, 32];

  // Exact empirical values from Figure 4 (Intra-model IRCS) & Figure 5 (GPT-4o-mini Mean Quality Score)
  const MODELS = [
    {
      id: 'llama',
      name: 'Llama-3.1-8B',
      ircsNo: [0.810, 0.807, 0.779, 0.767, 0.761, 0.758],
      ircsPersona: [0.732, 0.678, 0.634, 0.603, 0.590, 0.591],
      qualNo: [8.27, 8.26, 8.06, 7.72, 7.48, 7.31],
      qualPersona: [7.80, 7.63, 7.15, 6.45, 6.00, 5.83],
    },
    {
      id: 'mistral',
      name: 'Mistral-7B',
      ircsNo: [0.827, 0.803, 0.795, 0.793, 0.791, 0.789],
      ircsPersona: [0.641, 0.598, 0.582, 0.572, 0.567, 0.570],
      qualNo: [8.26, 8.20, 8.09, 8.10, 8.07, 8.05],
      qualPersona: [7.80, 7.63, 7.51, 7.44, 7.39, 7.38],
    },
    {
      id: 'qwen',
      name: 'Qwen2.5-14B',
      ircsNo: [0.840, 0.842, 0.819, 0.814, 0.812, 0.810],
      ircsPersona: [0.788, 0.758, 0.738, 0.725, 0.721, 0.722],
      qualNo: [8.50, 8.48, 8.44, 8.44, 8.42, 8.41],
      qualPersona: [8.35, 8.31, 8.26, 8.21, 8.23, 8.19],
    },
    {
      id: 'gemma',
      name: 'Gemma-4-4B',
      ircsNo: [0.858, 0.844, 0.838, 0.835, 0.835, 0.833],
      ircsPersona: [0.723, 0.696, 0.684, 0.680, 0.678, 0.676],
      qualNo: [8.64, 8.62, 8.61, 8.61, 8.61, 8.60],
      qualPersona: [8.14, 8.05, 7.98, 7.93, 7.90, 7.91],
    },
    {
      id: 'deepseek',
      name: 'DeepSeek-R1-14B',
      ircsNo: [0.880, 0.860, 0.852, 0.848, 0.846, 0.844],
      ircsPersona: [0.689, 0.640, 0.651, 0.618, 0.616, 0.625],
      qualNo: [8.31, 8.00, 7.92, 7.84, 7.81, 7.78],
      qualPersona: [8.15, 7.83, 7.89, 7.42, 7.41, 7.39],
    },
  ];

  // Illustrative next-token distribution at T_base = 1.0:
  // First 5 tokens form V^(p) summing to 0.90 (Top-p = 0.9 mesh); last 3 are pruned tail (0.10)
  const TOKENS = [
    { label: 't1 (mode)', pBase: 0.46, inMesh: true },
    { label: 't2', pBase: 0.21, inMesh: true },
    { label: 't3', pBase: 0.11, inMesh: true },
    { label: 't4', pBase: 0.07, inMesh: true },
    { label: 't5', pBase: 0.05, inMesh: true },
    { label: 't6 (tail)', pBase: 0.04, inMesh: false },
    { label: 't7 (tail)', pBase: 0.035, inMesh: false },
    { label: 't8 (junk)', pBase: 0.025, inMesh: false },
  ];

  const I18N = {
    en: {
      kicker: 'Interactive Simulator · arXiv:2608.02618',
      title: 'Meta-Persona Anchoring & Filtered Temperature Scaling Explorer',
      sub: 'Inspect how Top-p = 0.9 pruning + extreme T_ext scaling inside V^(p) reshapes token probabilities, and compare IRCS vs. GPT-4o-mini quality across 5 open-weight LLMs.',
      modelLabel: 'Model (5 Open-Weight LLMs)',
      condLabel: 'Condition',
      tempLabel: 'Resampling Temperature (T_ext)',
      condNo: 'No Persona (Baseline)',
      condMpa: 'MPA Persona (Child)',
      kpis: {
        ircs: 'Intra-Model IRCS',
        delta: 'Δ vs Baseline (T=1)',
        quality: 'GPT-4o-mini Quality',
        status: 'Regime Status',
      },
      sieveTitle: 'FTS Sieve & Token Redistribution',
      sieveSub: 'Top-p = 0.9 mesh at T_base = 1.0 -> T_ext on V^(p)',
      legBase: 'Base (T=1.0)',
      legScaled: 'Scaled V^(p)',
      legPruned: 'Pruned Tail (0%)',
      meshCut: 'TOP-p = 0.9 MESH',
      trajTitle: 'IRCS & Quality Trajectory (T = 1..32)',
      trajSub: 'Lower IRCS = higher diversity · Quality 1–10',
      legMpa: 'MPA Persona IRCS',
      legNo: 'No Persona IRCS',
      legQual: 'Quality (active)',
      sweetSpot: 'T=4 SWEET SPOT',
      statusLabels: {
        baseline: 'Hivemind Baseline',
        sweet: 'Sweet Spot (T = 4.0)',
        plateau: 'Diversity Plateau',
        noPersonaHighT: 'T Alone (Trapped)',
        mpaLowT: 'MPA Anchored (T < 4)',
      },
      footLeft: 'Exact empirical data from Figures 4 & 5 · Lower IRCS = higher semantic diversity',
      footRight: 'arXiv:2608.02618',
      noteTemplate: (m, cond, t, ircs, delta, qual) =>
        cond === 'mpa'
          ? `${m.name} with MPA Persona at T_ext = ${t}: Intra-model IRCS drops to ${ircs.toFixed(3)} (${delta >= 0 ? '+' : ''}${delta.toFixed(3)} vs. T=1 No-Persona baseline of ${m.ircsNo[0].toFixed(3)}), while GPT-4o-mini coherence holds at ${qual.toFixed(2)} / 10.`
          : `${m.name} without persona anchoring at T_ext = ${t}: Even with Filtered Temperature Scaling, IRCS only moves from ${m.ircsNo[0].toFixed(3)} to ${ircs.toFixed(3)} (${delta.toFixed(3)}), confirming that sampling temperature alone cannot escape the RLHF consensus mode.`,
    },
    'zh-hant': {
      kicker: '互動模擬器 · arXiv:2608.02618',
      title: 'Meta-Persona Anchoring 與 Filtered Temperature Scaling 探索器',
      sub: '檢視 T_base = 1.0 下的 Top-p = 0.9 濾網如何修剪語無倫次長尾並只在有效流形 V^(p) 內施加極端溫度 T_ext，同時對比 5 款開源模型的 IRCS 與品質表現。',
      modelLabel: '模型（5 款開源 LLM）',
      condLabel: '提示條件',
      tempLabel: '重採樣溫度 (T_ext)',
      condNo: 'No Persona（無角色基準）',
      condMpa: 'MPA Persona（兒童視角）',
      kpis: {
        ircs: '模型內 IRCS',
        delta: '較基準變化 (T=1)',
        quality: 'GPT-4o-mini 品質分',
        status: '區間狀態',
      },
      sieveTitle: 'FTS 雙階段濾網與 Token 機率重分配',
      sieveSub: 'Top-p = 0.9 濾網 (T_base = 1.0) -> 僅對 V^(p) 升溫',
      legBase: '基準 (T=1.0)',
      legScaled: '重分配 V^(p)',
      legPruned: '已修剪長尾 (0%)',
      meshCut: 'TOP-p = 0.9 濾網',
      trajTitle: 'IRCS 與品質軌跡 (T = 1..32)',
      trajSub: 'IRCS 越低代表語義越多元 · 品質滿分 10',
      legMpa: 'MPA Persona IRCS',
      legNo: 'No Persona IRCS',
      legQual: '品質分（當前條件）',
      sweetSpot: 'T=4 甜蜜點',
      statusLabels: {
        baseline: '蜂巢思維基準',
        sweet: '最佳甜蜜點 (T = 4.0)',
        plateau: '多樣性高原區',
        noPersonaHighT: '僅調高溫度（仍受困）',
        mpaLowT: '已錨定視角 (T < 4)',
      },
      footLeft: '採用論文 Figure 4 與 Figure 5 實測數據 · IRCS 越低代表多樣性越高',
      footRight: 'arXiv:2608.02618',
      noteTemplate: (m, cond, t, ircs, delta, qual) =>
        cond === 'mpa'
          ? `${m.name} 搭配 MPA 兒童視角於 T_ext = ${t}：模型內 IRCS 降至 ${ircs.toFixed(3)}（較 T=1 無角色基準 ${m.ircsNo[0].toFixed(3)} 變化 ${delta >= 0 ? '+' : ''}${delta.toFixed(3)}），同時 GPT-4o-mini 連貫性維持在 ${qual.toFixed(2)} / 10。`
          : `${m.name} 在無角色錨定下僅調整溫度 T_ext = ${t}：IRCS 僅從 ${m.ircsNo[0].toFixed(3)} 微降至 ${ircs.toFixed(3)}（${delta.toFixed(3)}），證實單靠採樣溫度無法逃離 RLHF 共識吸引子。`,
    },
    'zh-hans': {
      kicker: '交互模拟器 · arXiv:2608.02618',
      title: 'Meta-Persona Anchoring 与 Filtered Temperature Scaling 探索器',
      sub: '查看 T_base = 1.0 下的 Top-p = 0.9 滤网如何修剪长尾噪声并仅在有效流形 V^(p) 内施加极端温度 T_ext，同时对比 5 款开源模型的 IRCS 与质量表现。',
      modelLabel: '模型（5 款开源 LLM）',
      condLabel: '提示条件',
      tempLabel: '重采样温度 (T_ext)',
      condNo: 'No Persona（无角色基线）',
      condMpa: 'MPA Persona（儿童视角）',
      kpis: {
        ircs: '模型内 IRCS',
        delta: '较基线变化 (T=1)',
        quality: 'GPT-4o-mini 质量分',
        status: '区间状态',
      },
      sieveTitle: 'FTS 双阶段滤网与 Token 概率重分配',
      sieveSub: 'Top-p = 0.9 滤网 (T_base = 1.0) -> 仅对 V^(p) 升温',
      legBase: '基线 (T=1.0)',
      legScaled: '重分配 V^(p)',
      legPruned: '已修剪长尾 (0%)',
      meshCut: 'TOP-p = 0.9 滤网',
      trajTitle: 'IRCS 与质量轨迹 (T = 1..32)',
      trajSub: 'IRCS 越低代表语义越多元 · 质量满分 10',
      legMpa: 'MPA Persona IRCS',
      legNo: 'No Persona IRCS',
      legQual: '质量分（当前条件）',
      sweetSpot: 'T=4 甜蜜点',
      statusLabels: {
        baseline: '蜂巢思维基线',
        sweet: '最佳甜蜜点 (T = 4.0)',
        plateau: '多样性高原区',
        noPersonaHighT: '仅调高温度（仍受困）',
        mpaLowT: '已锚定视角 (T < 4)',
      },
      footLeft: '采用论文 Figure 4 与 Figure 5 实测数据 · IRCS 越低代表多样性越高',
      footRight: 'arXiv:2608.02618',
      noteTemplate: (m, cond, t, ircs, delta, qual) =>
        cond === 'mpa'
          ? `${m.name} 搭配 MPA 儿童视角于 T_ext = ${t}：模型内 IRCS 降至 ${ircs.toFixed(3)}（较 T=1 无角色基线 ${m.ircsNo[0].toFixed(3)} 变化 ${delta >= 0 ? '+' : ''}${delta.toFixed(3)}），同时 GPT-4o-mini 连贯性维持在 ${qual.toFixed(2)} / 10。`
          : `${m.name} 在无角色锚定下仅调整温度 T_ext = ${t}：IRCS 仅从 ${m.ircsNo[0].toFixed(3)} 微降至 ${ircs.toFixed(3)}（${delta.toFixed(3)}），证实单靠采样温度无法逃离 RLHF 共识吸引子。`,
    },
  };

  function computeFtsDistribution(tExt) {
    const valid = TOKENS.filter((tok) => tok.inMesh);
    const powered = valid.map((tok) => Math.pow(tok.pBase, 1 / tExt));
    const sum = powered.reduce((a, b) => a + b, 0);
    let idx = 0;
    return TOKENS.map((tok) => {
      if (!tok.inMesh) {
        return { ...tok, pScaled: 0 };
      }
      const pScaled = powered[idx++] / sum;
      return { ...tok, pScaled };
    });
  }

  function renderSieveSvg(tExt, copy) {
    const W = 420;
    const H = 228;
    const padL = 74;
    const padR = 46;
    const padT = 18;
    const plotW = W - padL - padR;
    const rowH = 22;
    const maxP = 0.55;
    const dist = computeFtsDistribution(tExt);

    const rows = dist
      .map((tok, i) => {
        const y = padT + i * rowH;
        const baseW = (tok.pBase / maxP) * plotW;
        const scaledW = (tok.pScaled / maxP) * plotW;
        const pctLabel = tok.inMesh ? `${(tok.pScaled * 100).toFixed(1)}%` : '0.0%';

        return `
          <g>
            <text x="${padL - 8}" y="${y + 13}" text-anchor="end" font-family="ui-monospace, monospace" font-size="9.5" font-weight="${tok.inMesh ? '600' : '500'}" fill="${tok.inMesh ? '#18181b' : '#71717a'}">${tok.label}</text>
            <rect x="${padL}" y="${y + 3}" width="${plotW}" height="14" fill="#fafaf8" stroke="#e4e4e7" stroke-width="0.6"/>
            <rect x="${padL}" y="${y + 3}" width="${baseW.toFixed(1)}" height="14" fill="${tok.inMesh ? '#e4e4e7' : '#f4f4f5'}" stroke="#a1a1aa" stroke-width="0.6" stroke-dasharray="${tok.inMesh ? 'none' : '2 2'}"/>
            ${
              tok.inMesh
                ? `<rect x="${padL}" y="${y + 6}" width="${scaledW.toFixed(1)}" height="8" fill="#18181b"/>`
                : ''
            }
            <text x="${padL + plotW + 6}" y="${y + 13}" font-family="ui-monospace, monospace" font-size="9.5" font-weight="700" fill="${tok.inMesh ? '#18181b' : '#71717a'}">${pctLabel}</text>
          </g>
        `;
      })
      .join('');

    const cutY = padT + 5 * rowH - 1;
    return `
      <svg class="bth-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${copy.sieveTitle}">
        ${rows}
        <line x1="${padL - 6}" y1="${cutY}" x2="${padL + plotW + 38}" y2="${cutY}" stroke="#18181b" stroke-width="1" stroke-dasharray="4 3"/>
        <rect x="${padL + plotW - 108}" y="${cutY - 8}" width="104" height="14" fill="#ffffff"/>
        <text x="${padL + plotW - 56}" y="${cutY + 2}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8.5" font-weight="700" fill="#18181b">${copy.meshCut}</text>
        <text x="${padL}" y="${H - 6}" font-family="ui-monospace, monospace" font-size="9" fill="#71717a">0%</text>
        <text x="${padL + (0.25 / maxP) * plotW}" y="${H - 6}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9" fill="#71717a">25%</text>
        <text x="${padL + (0.50 / maxP) * plotW}" y="${H - 6}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9" fill="#71717a">50%</text>
      </svg>
    `;
  }

  function renderTrajectorySvg(model, cond, tempIdx, copy) {
    const W = 420;
    const H = 228;
    const padL = 38;
    const padR = 36;
    const padT = 22;
    const padB = 30;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const minIrcs = 0.52;
    const maxIrcs = 0.90;
    const minQual = 5.5;
    const maxQual = 9.0;

    const xAt = (i) => padL + (i / (TEMPS.length - 1)) * plotW;
    const yIrcs = (v) => padT + ((maxIrcs - v) / (maxIrcs - minIrcs)) * plotH;
    const yQual = (v) => padT + ((maxQual - v) / (maxQual - minQual)) * plotH;

    const gridIrcs = [0.55, 0.65, 0.75, 0.85]
      .map((v) => {
        const y = yIrcs(v);
        return `
          <line x1="${padL}" y1="${y.toFixed(1)}" x2="${padL + plotW}" y2="${y.toFixed(1)}" stroke="#e4e4e7" stroke-width="0.7"/>
          <text x="${padL - 5}" y="${(y + 3).toFixed(1)}" text-anchor="end" font-family="ui-monospace, monospace" font-size="9" fill="#71717a">${v.toFixed(2)}</text>
        `;
      })
      .join('');

    const rightTicks = [6.0, 7.0, 8.0, 9.0]
      .map((v) => {
        const y = yQual(v);
        return `<text x="${padL + plotW + 5}" y="${(y + 3).toFixed(1)}" font-family="ui-monospace, monospace" font-size="9" fill="#71717a">${v.toFixed(1)}</text>`;
      })
      .join('');

    const pathFor = (arr, yFn) =>
      arr
        .map((v, i) => `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(1)},${yFn(v).toFixed(1)}`)
        .join(' ');

    const mpaPath = pathFor(model.ircsPersona, yIrcs);
    const noPath = pathFor(model.ircsNo, yIrcs);
    const activeQual = cond === 'mpa' ? model.qualPersona : model.qualNo;
    const qualPath = pathFor(activeQual, yQual);

    const sweetX = xAt(2); // T = 4 is index 2
    const selX = xAt(tempIdx);
    const activeIrcsArr = cond === 'mpa' ? model.ircsPersona : model.ircsNo;
    const selIrcsY = yIrcs(activeIrcsArr[tempIdx]);
    const selQualY = yQual(activeQual[tempIdx]);

    const xLabels = TEMPS.map((t, i) => {
      const x = xAt(i);
      const isActive = i === tempIdx;
      return `
        <g class="bth-svg-pt" data-tidx="${i}" style="cursor:pointer">
          <line x1="${x.toFixed(1)}" y1="${padT}" x2="${x.toFixed(1)}" y2="${padT + plotH}" stroke="transparent" stroke-width="18"/>
          <text x="${x.toFixed(1)}" y="${H - 9}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="${isActive ? '800' : '600'}" fill="${isActive ? '#18181b' : '#71717a'}">T=${t}</text>
        </g>
      `;
    }).join('');

    const dotsNo = model.ircsNo
      .map((v, i) => `<circle cx="${xAt(i).toFixed(1)}" cy="${yIrcs(v).toFixed(1)}" r="2.4" fill="#ffffff" stroke="#71717a" stroke-width="1.2"/>`)
      .join('');
    const dotsMpa = model.ircsPersona
      .map((v, i) => `<circle cx="${xAt(i).toFixed(1)}" cy="${yIrcs(v).toFixed(1)}" r="2.7" fill="#18181b"/>`)
      .join('');
    const dotsQual = activeQual
      .map((v, i) => `<circle cx="${xAt(i).toFixed(1)}" cy="${yQual(v).toFixed(1)}" r="2.3" fill="#ffffff" stroke="#52525b" stroke-width="1.2"/>`)
      .join('');

    return `
      <svg class="bth-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${copy.trajTitle}">
        <!-- Sweet spot T=4 marker -->
        <rect x="${(sweetX - 14).toFixed(1)}" y="${padT}" width="28" height="${plotH}" fill="#f4f4f5"/>
        <text x="${sweetX.toFixed(1)}" y="${padT - 6}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8" font-weight="700" fill="#52525b">${copy.sweetSpot}</text>

        ${gridIrcs}
        ${rightTicks}

        <!-- Active temperature cursor -->
        <line x1="${selX.toFixed(1)}" y1="${padT}" x2="${selX.toFixed(1)}" y2="${padT + plotH}" stroke="#18181b" stroke-width="0.9" stroke-dasharray="2 2"/>

        <!-- Curves -->
        <path d="${noPath}" fill="none" stroke="#71717a" stroke-width="1.4" stroke-dasharray="4 3"/>
        <path d="${qualPath}" fill="none" stroke="#52525b" stroke-width="1.2" stroke-dasharray="1.5 2.5"/>
        <path d="${mpaPath}" fill="none" stroke="#18181b" stroke-width="2.1"/>

        ${dotsNo}
        ${dotsQual}
        ${dotsMpa}

        <!-- Hero focus rings -->
        <circle cx="${selX.toFixed(1)}" cy="${selIrcsY.toFixed(1)}" r="5.5" fill="none" stroke="#18181b" stroke-width="1.2"/>
        <circle cx="${selX.toFixed(1)}" cy="${selQualY.toFixed(1)}" r="4.5" fill="none" stroke="#52525b" stroke-width="1"/>

        <!-- Axes labels -->
        <text x="${padL - 5}" y="${padT - 6}" text-anchor="end" font-family="ui-monospace, monospace" font-size="8.5" font-weight="700" fill="#18181b">IRCS</text>
        <text x="${padL + plotW + 5}" y="${padT - 6}" font-family="ui-monospace, monospace" font-size="8.5" font-weight="700" fill="#52525b">QUAL</text>

        ${xLabels}
      </svg>
    `;
  }

  function mountDemo(root) {
    const lang = root.getAttribute('data-lang') || 'en';
    const copy = I18N[lang] || I18N.en;

    const state = {
      modelIdx: 1, // Mistral-7B default (dramatic 0.827 -> 0.582 drop at T=4)
      cond: 'mpa', // 'mpa' | 'no'
      tempIdx: 2,  // T = 4.0 sweet spot
    };

    function render() {
      const m = MODELS[state.modelIdx];
      const t = TEMPS[state.tempIdx];
      const ircs = state.cond === 'mpa' ? m.ircsPersona[state.tempIdx] : m.ircsNo[state.tempIdx];
      const qual = state.cond === 'mpa' ? m.qualPersona[state.tempIdx] : m.qualNo[state.tempIdx];
      const delta = ircs - m.ircsNo[0];

      let statusText = copy.statusLabels.plateau;
      if (state.cond === 'no' && t === 1) statusText = copy.statusLabels.baseline;
      else if (state.cond === 'no') statusText = copy.statusLabels.noPersonaHighT;
      else if (t === 4) statusText = copy.statusLabels.sweet;
      else if (t < 4) statusText = copy.statusLabels.mpaLowT;

      root.innerHTML = `
        <div class="bth-shell">
          <div class="bth-head">
            <div class="bth-kicker">${copy.kicker}</div>
            <h3 class="bth-title">${copy.title}</h3>
            <p class="bth-sub">${copy.sub}</p>
          </div>

          <div class="bth-controls">
            <div class="bth-ctrl-group">
              <span class="bth-ctrl-label">${copy.modelLabel}</span>
              <div class="bth-tabs">
                ${MODELS.map(
                  (item, i) =>
                    `<button type="button" class="bth-tab${i === state.modelIdx ? ' is-active' : ''}" data-model="${i}">${item.name}</button>`
                ).join('')}
              </div>
            </div>

            <div class="bth-ctrl-group">
              <span class="bth-ctrl-label">${copy.condLabel}</span>
              <div class="bth-tabs">
                <button type="button" class="bth-tab${state.cond === 'mpa' ? ' is-active' : ''}" data-cond="mpa">${copy.condMpa}</button>
                <button type="button" class="bth-tab${state.cond === 'no' ? ' is-active' : ''}" data-cond="no">${copy.condNo}</button>
              </div>
            </div>

            <div class="bth-ctrl-group">
              <span class="bth-ctrl-label">${copy.tempLabel}</span>
              <div class="bth-tabs">
                ${TEMPS.map(
                  (tv, i) =>
                    `<button type="button" class="bth-tab${i === state.tempIdx ? ' is-active' : ''}" data-temp="${i}">T=${tv}</button>`
                ).join('')}
              </div>
            </div>
          </div>

          <div class="bth-kpis">
            <div class="bth-kpi">
              <div class="bth-kpi-label">${copy.kpis.ircs}</div>
              <div class="bth-kpi-val">${ircs.toFixed(3)}</div>
            </div>
            <div class="bth-kpi">
              <div class="bth-kpi-label">${copy.kpis.delta}</div>
              <div class="bth-kpi-val">${delta >= 0 ? '+' : ''}${delta.toFixed(3)}</div>
            </div>
            <div class="bth-kpi">
              <div class="bth-kpi-label">${copy.kpis.quality}</div>
              <div class="bth-kpi-val">${qual.toFixed(2)} / 10</div>
            </div>
            <div class="bth-kpi">
              <div class="bth-kpi-label">${copy.kpis.status}</div>
              <div class="bth-kpi-val${state.cond === 'no' ? ' is-muted' : ''}">${statusText}</div>
            </div>
          </div>

          <div class="bth-stage">
            <div class="bth-panel">
              <div class="bth-panel-head">
                <h4 class="bth-panel-title">${copy.sieveTitle}</h4>
                <span class="bth-panel-sub">${copy.sieveSub}</span>
              </div>
              ${renderSieveSvg(t, copy)}
              <div class="bth-legend">
                <span class="bth-leg-item"><span class="bth-leg-swatch--box" style="background:#e4e4e7;border:0.7px solid #a1a1aa"></span>${copy.legBase}</span>
                <span class="bth-leg-item"><span class="bth-leg-swatch--box"></span>${copy.legScaled}</span>
                <span class="bth-leg-item"><span class="bth-leg-swatch--pruned"></span>${copy.legPruned}</span>
              </div>
            </div>

            <div class="bth-panel">
              <div class="bth-panel-head">
                <h4 class="bth-panel-title">${copy.trajTitle}</h4>
                <span class="bth-panel-sub">${copy.trajSub}</span>
              </div>
              ${renderTrajectorySvg(m, state.cond, state.tempIdx, copy)}
              <div class="bth-legend">
                <span class="bth-leg-item"><span class="bth-leg-swatch"></span>${copy.legMpa}</span>
                <span class="bth-leg-item"><span class="bth-leg-swatch bth-leg-swatch--dashed"></span>${copy.legNo}</span>
                <span class="bth-leg-item"><span class="bth-leg-swatch" style="background:transparent;border-top:1.5px dotted #52525b"></span>${copy.legQual}</span>
              </div>
            </div>
          </div>

          <div class="bth-note">${copy.noteTemplate(m, state.cond, t, ircs, delta, qual)}</div>

          <div class="bth-foot">
            <span>${copy.footLeft}</span>
            <span>${copy.footRight}</span>
          </div>
        </div>
      `;

      root.querySelectorAll('[data-model]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.modelIdx = Number(btn.getAttribute('data-model'));
          render();
        });
      });

      root.querySelectorAll('[data-cond]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.cond = btn.getAttribute('data-cond');
          render();
        });
      });

      root.querySelectorAll('[data-temp]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.tempIdx = Number(btn.getAttribute('data-temp'));
          render();
        });
      });

      root.querySelectorAll('[data-tidx]').forEach((g) => {
        g.addEventListener('click', () => {
          state.tempIdx = Number(g.getAttribute('data-tidx'));
          render();
        });
      });
    }

    render();
  }

  function init() {
    const el = document.getElementById('bth-demo');
    if (el) mountDemo(el);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
