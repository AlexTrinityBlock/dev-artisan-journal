(() => {
  'use strict';

  const root = document.getElementById('mm4-demo');
  if (!root) return;

  const langAttr = (root.getAttribute('data-lang') || 'en').toLowerCase();
  const lang = langAttr === 'zh-hant' || langAttr === 'zh-hans' ? langAttr : 'en';

  const I18N = {
    en: {
      eyebrow: 'MINIMAX-M4 // INTERACTIVE ARCHITECTURE & BENCHMARK LAB',
      title: 'Explore MSA2 Lookahead, MFlashKV & 27/30 Open-Weight SOTA',
      modeArch: '1. MSA2 + MFlashKV Lab',
      modeBench: '2. Effort, Benchmarks & Cost',
      ctxLabel: 'Context Window',
      archModeLabel: 'Attention Pipeline',
      msaBaseline: 'MSA (Baseline)',
      msa2Lookahead: 'MSA2 (m=2 Lookahead)',
      kpiRatio: 'Q / KV Ratio',
      kpiBlock: 'Block / SSD Page',
      kpiRecalled: 'Recalled / Query',
      kpiAscend: 'Ascend 950DT',
      kpiActiveCtx: 'Active KV Ratio',
      speedTitle: 'Sparse Attention Kernel Speedup vs. MSA Baseline',
      speedSub: 'Relative kernel TFLOP/s (Technical Report Fig. 6)',
      pipeTitle: 'Layer n-2 → n-1 → n Execution & Prefetch Overlap',
      pipeSub: 'How m=2 lookahead hides 4 KiB SSD page latency',
      stallNote: 'Sequential critical path: Layer n stalls waiting for Indexer scoring + SSD KV page reads.',
      overlapNote: 'Overlapped critical path: x′ₙ₋₂ triggers 4× compressed indexer (Rank 0) + MFlashKV 4 KiB async SSD prefetch during 2 MoE + 1 Attn blocks.',
      hwTitle: 'Ascend 950DT Serving Efficiency vs. NVIDIA GB300',
      hwSub: '1,589 tps/chip at 100 tps/user despite 0.50× HBM & 0.20× FP8 peak',
      effortLabel: 'Reasoning Effort (output_config.effort)',
      domainLabel: 'Table 2 Domain Filter (27/30 OW SOTA)',
      domains: {
        coding: 'Coding (10/11 OW SOTA)',
        research: 'Research & Systems (5/6 OW SOTA)',
        agent: 'Agent & OSWorld',
        chipfin: 'Chip & Finance (9/9 OW SOTA)',
      },
      benchTitle: 'Table 2 Benchmarks (Max Reasoning Effort)',
      benchSub: 'MiniMax-M4 vs. Kimi K3.1 Pro, DeepSeek-V4.1-Flash-1017, GLM-5.3 & Claude Opus 5.5',
      colBench: 'Benchmark',
      colM4: 'MiniMax-M4',
      colKimi: 'Kimi K3.1 Pro',
      colDS: 'DS-V4.1-Flash',
      colGLM: 'GLM-5.3',
      colOpus: 'Opus 5.5',
      costTitle: 'API Cost & Prompt Caching Calculator',
      costSub: 'Exact pricing per 1M tokens: MiniMax-M4 ($0.80 in / $3.10 out / $0.05 cache) vs. M3.1-Flash ($0.15 / $0.60 / $0.015)',
      inTokens: 'Uncached Input (K tokens)',
      cacheTokens: 'Cached Read (K tokens)',
      outTokens: 'Output + Thinking (K tokens)',
      m4CostLabel: 'MiniMax-M4 Cost / Req',
      flashCostLabel: 'M3.1-Flash Cost / Req',
      batchLabel: '1,000 Requests (M4)',
      cacheSaveLabel: 'Caching Savings (M4)',
      effortNoteMax: 'Table 2 scores below are measured at effort="max".',
      effortNoteOther: 'Table 2 scores are reported at effort="max"; switching effort updates output_config and presets the calculator output budget.',
      footLeft: 'SOURCE: MINIMAX-M4 TECHNICAL REPORT & PRICING DOCS (DEC 3, 2026)',
      footRight: '2.74T TOTAL · 66B ACTIVE · 1M CONTEXT',
    },
    'zh-hant': {
      eyebrow: 'MINIMAX-M4 // 互動架構與評測實驗室',
      title: '探索 MSA2 前瞻調度、MFlashKV 與 27/30 開源權重 SOTA',
      modeArch: '1. MSA2 + MFlashKV 實驗室',
      modeBench: '2. 推理深度、評測與成本',
      ctxLabel: '上下文視窗',
      archModeLabel: '注意力管線模式',
      msaBaseline: 'MSA（基準線）',
      msa2Lookahead: 'MSA2（m=2 前瞻）',
      kpiRatio: 'Q / KV 頭比例',
      kpiBlock: '區塊 / SSD 頁對齊',
      kpiRecalled: '單次召回 Token',
      kpiAscend: 'Ascend 950DT 吞吐',
      kpiActiveCtx: '活躍 KV 比例',
      speedTitle: '稀疏注意力 Kernel 加速比（相對於 MSA 基準線）',
      speedSub: '相對 Kernel TFLOP/s（技術報告 Fig. 6）',
      pipeTitle: 'Layer n-2 → n-1 → n 計算與預取重疊時序',
      pipeSub: 'm=2 前瞻如何隱藏 4 KiB SSD 頁面讀取延遲',
      stallNote: '串行關鍵路徑：Layer n 必須等待索引打分與 SSD KV 頁面讀取完成後才能執行。',
      overlapNote: '並行重疊路徑：x′ₙ₋₂ 觸發 4× 壓縮索引器（Rank 0）與 MFlashKV 4 KiB 非同步 SSD 預取，與 2 個 MoE + 1 個 Attn 區塊完全重疊。',
      hwTitle: 'Ascend 950DT 推理效率（對比 NVIDIA GB300）',
      hwSub: '在 0.50× HBM 與 0.20× FP8 算力下仍達 1,589 tps/chip @ 100 tps/user',
      effortLabel: '推理深度（output_config.effort）',
      domainLabel: 'Table 2 領域篩選（27/30 開源 SOTA）',
      domains: {
        coding: '程式設計（10/11 開源 SOTA）',
        research: '科研與系統（5/6 開源 SOTA）',
        agent: '通用 Agent 與 OSWorld',
        chipfin: '晶片與金融（9/9 開源 SOTA）',
      },
      benchTitle: 'Table 2 基準測試成績（Max 推理深度）',
      benchSub: 'MiniMax-M4 對比 Kimi K3.1 Pro、DeepSeek-V4.1-Flash-1017、GLM-5.3 與 Claude Opus 5.5',
      colBench: '基準測試',
      colM4: 'MiniMax-M4',
      colKimi: 'Kimi K3.1 Pro',
      colDS: 'DS-V4.1-Flash',
      colGLM: 'GLM-5.3',
      colOpus: 'Opus 5.5',
      costTitle: 'API 成本與 Prompt Caching 計算器',
      costSub: '每百萬 Token 官方定價：MiniMax-M4（$0.80 輸入 / $3.10 輸出 / $0.05 快取讀取）對比 M3.1-Flash（$0.15 / $0.60 / $0.015）',
      inTokens: '未快取輸入（K tokens）',
      cacheTokens: '快取讀取（K tokens）',
      outTokens: '輸出與思考（K tokens）',
      m4CostLabel: 'MiniMax-M4 單次成本',
      flashCostLabel: 'M3.1-Flash 單次成本',
      batchLabel: '1,000 次請求（M4）',
      cacheSaveLabel: '快取節省（M4）',
      effortNoteMax: '下方 Table 2 分數均在 effort="max" 下測得。',
      effortNoteOther: 'Table 2 分數均於 effort="max" 測得；切換推理深度會更新 output_config 並預設下方的輸出 Token 預算。',
      footLeft: '資料來源：MINIMAX-M4 技術報告與定價文件（2026 年 12 月 3 日）',
      footRight: '2.74T 總參數 · 66B 活躍 · 1M 上下文',
    },
    'zh-hans': {
      eyebrow: 'MINIMAX-M4 // 交互架构与评测实验室',
      title: '探索 MSA2 前瞻调度、MFlashKV 与 27/30 开源权重 SOTA',
      modeArch: '1. MSA2 + MFlashKV 实验室',
      modeBench: '2. 推理深度、评测与成本',
      ctxLabel: '上下文窗口',
      archModeLabel: '注意力管线模式',
      msaBaseline: 'MSA（基准线）',
      msa2Lookahead: 'MSA2（m=2 前瞻）',
      kpiRatio: 'Q / KV 头比例',
      kpiBlock: '分块 / SSD 页对齐',
      kpiRecalled: '单次召回 Token',
      kpiAscend: 'Ascend 950DT 吞吐',
      kpiActiveCtx: '活跃 KV 比例',
      speedTitle: '稀疏注意力 Kernel 加速比（相对于 MSA 基准线）',
      speedSub: '相对 Kernel TFLOP/s（技术报告 Fig. 6）',
      pipeTitle: 'Layer n-2 → n-1 → n 计算与预取重叠时序',
      pipeSub: 'm=2 前瞻如何隐藏 4 KiB SSD 页面读取延迟',
      stallNote: '串行关键路径：Layer n 必须等待索引打分与 SSD KV 页面读取完成后才能执行。',
      overlapNote: '并行重叠路径：x′ₙ₋₂ 触发 4× 压缩索引器（Rank 0）与 MFlashKV 4 KiB 异步 SSD 预取，与 2 个 MoE + 1 个 Attn 模块完全重叠。',
      hwTitle: 'Ascend 950DT 推理效率（对比 NVIDIA GB300）',
      hwSub: '在 0.50× HBM 与 0.20× FP8 算力下仍达 1,589 tps/chip @ 100 tps/user',
      effortLabel: '推理深度（output_config.effort）',
      domainLabel: 'Table 2 领域筛选（27/30 开源 SOTA）',
      domains: {
        coding: '编程能力（10/11 开源 SOTA）',
        research: '科研与系统（5/6 开源 SOTA）',
        agent: '通用 Agent 与 OSWorld',
        chipfin: '芯片与金融（9/9 开源 SOTA）',
      },
      benchTitle: 'Table 2 基准测试成绩（Max 推理深度）',
      benchSub: 'MiniMax-M4 对比 Kimi K3.1 Pro、DeepSeek-V4.1-Flash-1017、GLM-5.3 与 Claude Opus 5.5',
      colBench: '基准测试',
      colM4: 'MiniMax-M4',
      colKimi: 'Kimi K3.1 Pro',
      colDS: 'DS-V4.1-Flash',
      colGLM: 'GLM-5.3',
      colOpus: 'Opus 5.5',
      costTitle: 'API 成本与 Prompt Caching 计算器',
      costSub: '每百万 Token 官方定价：MiniMax-M4（$0.80 输入 / $3.10 输出 / $0.05 缓存读取）对比 M3.1-Flash（$0.15 / $0.60 / $0.015）',
      inTokens: '未缓存输入（K tokens）',
      cacheTokens: '缓存读取（K tokens）',
      outTokens: '输出与思考（K tokens）',
      m4CostLabel: 'MiniMax-M4 单次成本',
      flashCostLabel: 'M3.1-Flash 单次成本',
      batchLabel: '1,000 次请求（M4）',
      cacheSaveLabel: '缓存节省（M4）',
      effortNoteMax: '下方 Table 2 分数均在 effort="max" 下测得。',
      effortNoteOther: 'Table 2 分数均于 effort="max" 测得；切换推理深度会更新 output_config 并预设下方的输出 Token 预算。',
      footLeft: '数据来源：MINIMAX-M4 技术报告与定价文档（2026 年 12 月 3 日）',
      footRight: '2.74T 总参数 · 66B 活跃 · 1M 上下文',
    },
  }[lang];

  const CONTEXT_SPECS = {
    '32K': { tokens: 32768, label: '32K' },
    '192K': { tokens: 196608, label: '192K' },
    '1M': { tokens: 1000000, label: '1M' },
  };

  const KERNEL_SPEEDUPS = {
    baseline: [
      { key: 'BF16 Forward', val: 1.0 },
      { key: 'BF16 Backward', val: 1.0 },
      { key: 'FP8 Prefill', val: 1.0 },
      { key: 'FP8 Decode', val: 1.0 },
    ],
    msa2: [
      { key: 'BF16 Forward', val: 3.98 },
      { key: 'BF16 Backward', val: 1.54 },
      { key: 'FP8 Prefill', val: 4.48 },
      { key: 'FP8 Decode', val: 8.0 },
    ],
  };

  const BENCHMARKS = {
    coding: [
      { name: 'FrontierCode-AA 2.0', m4: 33.0, kimi: 25.5, ds: 28.2, glm: 21.6, opus: 46.9, owBest: 'm4' },
      { name: 'Terminal Bench 4.1', m4: 56.6, kimi: 68.2, ds: 32.3, glm: 40.9, opus: 59.1, owBest: 'kimi' },
      { name: 'SWE-Marathon v1.2', m4: 44.0, kimi: 39.2, ds: 29.2, glm: 32.9, opus: 72.5, owBest: 'm4' },
      { name: 'SWE-SWEEP', m4: 3.9, kimi: 2.9, ds: 1.6, glm: 1.0, opus: 3.6, owBest: 'm4' },
      { name: 'Frontier SWE-v2', m4: 38.8, kimi: 34.4, ds: 33.9, glm: 30.2, opus: 62.3, owBest: 'm4' },
      { name: 'ProgramBench', m4: 40.0, kimi: 31.5, ds: 29.1, glm: 19.0, opus: 65.0, owBest: 'm4' },
      { name: 'NL2Repo-Pro Bench', m4: 44.3, kimi: 40.3, ds: 37.7, glm: 30.6, opus: 61.7, owBest: 'm4' },
      { name: 'Vibe Code Bench v1.1.1', m4: 76.4, kimi: 71.5, ds: 74.6, glm: 66.3, opus: 78.5, owBest: 'm4' },
      { name: 'Code++ (Internal)', m4: 50.3, kimi: 46.5, ds: 38.3, glm: 26.8, opus: 86.5, owBest: 'm4' },
      { name: 'Code Arena (WebDev)', m4: 1725.0, kimi: 1682.0, ds: 1661.0, glm: 1623.0, opus: 1818.0, owBest: 'm4' },
      { name: 'DesignArena (HTML)', m4: 1440.0, kimi: 1402.0, ds: 1361.0, glm: 1335.0, opus: 1445.0, owBest: 'm4' },
    ],
    research: [
      { name: 'PMPP-Hard', m4: 85.5, kimi: 86.9, ds: 85.5, glm: 81.1, opus: 86.9, owBest: 'kimi' },
      { name: 'Terminal Bench Science', m4: 42.9, kimi: 38.1, ds: 12.9, glm: 8.1, opus: 58.7, owBest: 'm4' },
      { name: 'FrontierCS 2 (FCI)', m4: 46.6, kimi: 32.0, ds: 26.1, glm: 34.0, opus: 53.0, owBest: 'm4' },
      { name: 'FrontierRSI v1.1', m4: 15.8, kimi: 13.7, ds: null, glm: null, opus: 31.1, owBest: 'm4' },
      { name: 'Posttrain Bench v1.2', m4: 38.2, kimi: 36.5, ds: 30.5, glm: 34.5, opus: 43.8, owBest: 'm4' },
      { name: 'RSI-Infra Bench', m4: 22.5, kimi: 10.0, ds: 14.2, glm: 13.8, opus: 40.0, owBest: 'm4' },
    ],
    agent: [
      { name: 'OSWorld v2.1', m4: 80.0, kimi: null, ds: null, glm: null, opus: null, owBest: 'm4' },
      { name: 'Agent Arena', m4: 1194.0, kimi: null, ds: null, glm: null, opus: null, owBest: 'm4' },
      { name: 'Vals Index v2.2', m4: 61.7, kimi: null, ds: null, glm: null, opus: null, owBest: 'm4' },
      { name: 'GDPx v1.0', m4: 5.3, kimi: 6.3, ds: null, glm: null, opus: null, owBest: 'kimi' },
    ],
    chipfin: [
      { name: 'Analog Design Bench', m4: 88.7, kimi: null, ds: null, glm: null, opus: null, owBest: 'm4' },
      { name: 'Razavi-Bench', m4: 94.3, kimi: null, ds: null, glm: null, opus: null, owBest: 'm4' },
      { name: 'Finance Agent v2', m4: 66.7, kimi: null, ds: null, glm: null, opus: null, owBest: 'm4' },
      { name: 'Vals Finance Index', m4: 63.7, kimi: null, ds: null, glm: null, opus: null, owBest: 'm4' },
      { name: 'Frontier Finance', m4: 64.1, kimi: null, ds: null, glm: null, opus: 57.2, owBest: 'm4' },
      { name: 'Banker Tool Bench', m4: 75.5, kimi: null, ds: null, glm: null, opus: null, owBest: 'm4' },
      { name: 'EMB', m4: 72.8, kimi: null, ds: null, glm: null, opus: null, owBest: 'm4' },
      { name: 'Tax Agent Bench', m4: 44.5, kimi: null, ds: null, glm: null, opus: null, owBest: 'm4' },
      { name: 'YC-Bench ($M)', m4: '$2.9M', kimi: null, ds: null, glm: null, opus: '$2.9M', owBest: 'm4' },
    ],
  };

  const EFFORT_OUT_PRESET_K = {
    low: 4,
    medium: 12,
    high: 28,
    xhigh: 48,
    max: 80,
  };

  const state = {
    tab: 'arch',
    ctx: '1M',
    archMode: 'msa2',
    effort: 'max',
    domain: 'coding',
    inK: 20,
    cacheK: 160,
    outK: 80,
  };

  function fmtVal(v) {
    if (v === null || v === undefined) return '—';
    return String(v);
  }

  function fmtUsd(v) {
    if (v < 0.01) return `$${v.toFixed(4)}`;
    if (v < 1) return `$${v.toFixed(3)}`;
    return `$${v.toFixed(2)}`;
  }

  function render() {
    const ctxSpec = CONTEXT_SPECS[state.ctx];
    const activePct = ((2048 / ctxSpec.tokens) * 100).toFixed(2);
    const speeds = state.archMode === 'msa2' ? KERNEL_SPEEDUPS.msa2 : KERNEL_SPEEDUPS.baseline;

    // Cost calculations (per 1M tokens)
    const m4Cost = (state.inK * 0.8 + state.cacheK * 0.05 + state.outK * 3.1) / 1000;
    const flashCost = (state.inK * 0.15 + state.cacheK * 0.015 + state.outK * 0.6) / 1000;
    const m4NoCacheCost = ((state.inK + state.cacheK) * 0.8 + state.outK * 3.1) / 1000;
    const cacheSaved = Math.max(0, m4NoCacheCost - m4Cost);

    const benchRows = BENCHMARKS[state.domain]
      .map((r) => {
        const m4Cls = r.owBest === 'm4' ? 'mm4-cell-best' : '';
        const kimiCls = r.owBest === 'kimi' ? 'mm4-cell-best' : '';
        return `
          <tr>
            <td class="mm4-td-name">${r.name}</td>
            <td class="mm4-td-num ${m4Cls}">${fmtVal(r.m4)}</td>
            <td class="mm4-td-num ${kimiCls}">${fmtVal(r.kimi)}</td>
            <td class="mm4-td-num">${fmtVal(r.ds)}</td>
            <td class="mm4-td-num">${fmtVal(r.glm)}</td>
            <td class="mm4-td-num">${fmtVal(r.opus)}</td>
          </tr>`;
      })
      .join('');

    root.innerHTML = `
      <div class="mm4-card">
        <div class="mm4-head">
          <div>
            <div class="mm4-eyebrow">${I18N.eyebrow}</div>
            <h3 class="mm4-title">${I18N.title}</h3>
          </div>
          <div class="mm4-tabs" role="tablist">
            <button type="button" class="mm4-tab ${state.tab === 'arch' ? 'is-active' : ''}" data-tab="arch">${I18N.modeArch}</button>
            <button type="button" class="mm4-tab ${state.tab === 'bench' ? 'is-active' : ''}" data-tab="bench">${I18N.modeBench}</button>
          </div>
        </div>

        ${
          state.tab === 'arch'
            ? `
          <div class="mm4-controls">
            <div class="mm4-ctrl-group">
              <div class="mm4-ctrl-label">${I18N.ctxLabel}</div>
              <div class="mm4-btn-row">
                ${['32K', '192K', '1M']
                  .map(
                    (c) =>
                      `<button type="button" class="mm4-btn ${state.ctx === c ? 'is-active' : ''}" data-ctx="${c}">${c}</button>`
                  )
                  .join('')}
              </div>
            </div>
            <div class="mm4-ctrl-group">
              <div class="mm4-ctrl-label">${I18N.archModeLabel}</div>
              <div class="mm4-btn-row">
                <button type="button" class="mm4-btn ${state.archMode === 'baseline' ? 'is-active' : ''}" data-arch="baseline">${I18N.msaBaseline}</button>
                <button type="button" class="mm4-btn ${state.archMode === 'msa2' ? 'is-active' : ''}" data-arch="msa2">${I18N.msa2Lookahead}</button>
              </div>
            </div>
          </div>

          <div class="mm4-kpis">
            <div class="mm4-kpi">
              <div class="mm4-kpi-lbl">${I18N.kpiRatio}</div>
              <div class="mm4-kpi-val">${state.archMode === 'msa2' ? '128 : 1' : 'MLA / GQA'}</div>
              <div class="mm4-kpi-sub">${state.archMode === 'msa2' ? 'H_q=128, H_kv=1, d_h=256' : 'No Shared-KV MQA'}</div>
            </div>
            <div class="mm4-kpi">
              <div class="mm4-kpi-lbl">${I18N.kpiBlock}</div>
              <div class="mm4-kpi-val">16 tok · 4 KiB</div>
              <div class="mm4-kpi-sub">16 × 256 FP8 SSD page</div>
            </div>
            <div class="mm4-kpi">
              <div class="mm4-kpi-lbl">${I18N.kpiRecalled}</div>
              <div class="mm4-kpi-val">2,048 (${activePct}%)</div>
              <div class="mm4-kpi-sub">k = 128 blocks @ ${ctxSpec.label}</div>
            </div>
            <div class="mm4-kpi">
              <div class="mm4-kpi-lbl">${I18N.kpiAscend}</div>
              <div class="mm4-kpi-val">${state.archMode === 'msa2' ? '1,589 tps/chip' : '~200 tps/chip'}</div>
              <div class="mm4-kpi-sub">@ 100 tps/user SLA</div>
            </div>
          </div>

          <div class="mm4-stage">
            <div class="mm4-panel">
              <div class="mm4-panel-head">
                <div class="mm4-panel-title">${I18N.speedTitle}</div>
                <div class="mm4-panel-sub">${I18N.speedSub}</div>
              </div>
              <div class="mm4-bars">
                ${speeds
                  .map(
                    (s) => `
                  <div class="mm4-bar-row">
                    <div class="mm4-bar-meta">
                      <span>${s.key}</span>
                      <strong>${s.val.toFixed(2)}×</strong>
                    </div>
                    <div class="mm4-bar-track">
                      <div class="mm4-bar-fill" style="width:${Math.min(100, (s.val / 8.0) * 100)}%"></div>
                    </div>
                  </div>`
                  )
                  .join('')}
              </div>
            </div>

            <div class="mm4-panel">
              <div class="mm4-panel-head">
                <div class="mm4-panel-title">${I18N.pipeTitle}</div>
                <div class="mm4-panel-sub">${I18N.pipeSub}</div>
              </div>
              <div class="mm4-timeline">
                ${
                  state.archMode === 'msa2'
                    ? `
                  <div class="mm4-tl-lane">
                    <span class="mm4-tl-tag">COMPUTE</span>
                    <div class="mm4-tl-blocks">
                      <span class="mm4-blk">Attn(n-2)</span>
                      <span class="mm4-blk">MoE(n-2)</span>
                      <span class="mm4-blk">Attn(n-1)</span>
                      <span class="mm4-blk">MoE(n-1)</span>
                      <span class="mm4-blk is-dark">MQA(n)</span>
                    </div>
                  </div>
                  <div class="mm4-tl-lane">
                    <span class="mm4-tl-tag">PREFETCH</span>
                    <div class="mm4-tl-blocks">
                      <span class="mm4-blk is-ghost">tap x′ₙ₋₂</span>
                      <span class="mm4-blk is-accent">4× Indexer (Rank 0)</span>
                      <span class="mm4-blk is-accent">MFlashKV 4 KiB SSD → HBM</span>
                      <span class="mm4-blk is-ready">READY</span>
                    </div>
                  </div>`
                    : `
                  <div class="mm4-tl-lane">
                    <span class="mm4-tl-tag">COMPUTE</span>
                    <div class="mm4-tl-blocks">
                      <span class="mm4-blk">Attn(n-1)</span>
                      <span class="mm4-blk">MoE(n-1)</span>
                      <span class="mm4-blk is-stall">STALL: Index + SSD I/O</span>
                      <span class="mm4-blk is-dark">Attn(n)</span>
                    </div>
                  </div>`
                }
              </div>
              <div class="mm4-note">${state.archMode === 'msa2' ? I18N.overlapNote : I18N.stallNote}</div>
            </div>
          </div>

          <div class="mm4-hw-strip">
            <div class="mm4-hw-text">
              <strong>${I18N.hwTitle}:</strong> ${I18N.hwSub}
            </div>
            <div class="mm4-hw-pills">
              <span class="mm4-pill">HBM Cap: 0.50× (144 vs 288 GB)</span>
              <span class="mm4-pill">HBM BW: 0.50× (4 vs 8 TB/s)</span>
              <span class="mm4-pill">FP8 Peak: 0.20× (1 vs 5 PF)</span>
              <span class="mm4-pill">FP4 Peak: 0.13× (2 vs 15 PF)</span>
            </div>
          </div>
        `
            : `
          <div class="mm4-controls">
            <div class="mm4-ctrl-group">
              <div class="mm4-ctrl-label">${I18N.effortLabel}</div>
              <div class="mm4-btn-row">
                ${['low', 'medium', 'high', 'xhigh', 'max']
                  .map(
                    (e) =>
                      `<button type="button" class="mm4-btn ${state.effort === e ? 'is-active' : ''}" data-effort="${e}">${e}</button>`
                  )
                  .join('')}
              </div>
            </div>
            <div class="mm4-ctrl-group">
              <div class="mm4-ctrl-label">${I18N.domainLabel}</div>
              <div class="mm4-btn-row">
                ${Object.keys(I18N.domains)
                  .map(
                    (d) =>
                      `<button type="button" class="mm4-btn ${state.domain === d ? 'is-active' : ''}" data-domain="${d}">${I18N.domains[d]}</button>`
                  )
                  .join('')}
              </div>
            </div>
          </div>

          <div class="mm4-code-strip">
            <code>output_config: {"effort": "${state.effort}"}</code>
            <span>${state.effort === 'max' ? I18N.effortNoteMax : I18N.effortNoteOther}</span>
          </div>

          <div class="mm4-panel mm4-panel-full">
            <div class="mm4-panel-head">
              <div class="mm4-panel-title">${I18N.benchTitle}</div>
              <div class="mm4-panel-sub">${I18N.benchSub}</div>
            </div>
            <div class="mm4-table-wrap">
              <table class="mm4-table">
                <thead>
                  <tr>
                    <th>${I18N.colBench}</th>
                    <th>${I18N.colM4}</th>
                    <th>${I18N.colKimi}</th>
                    <th>${I18N.colDS}</th>
                    <th>${I18N.colGLM}</th>
                    <th>${I18N.colOpus}</th>
                  </tr>
                </thead>
                <tbody>${benchRows}</tbody>
              </table>
            </div>
          </div>

          <div class="mm4-panel mm4-panel-full">
            <div class="mm4-panel-head">
              <div class="mm4-panel-title">${I18N.costTitle}</div>
              <div class="mm4-panel-sub">${I18N.costSub}</div>
            </div>
            <div class="mm4-sliders">
              <label class="mm4-slider-box">
                <span>${I18N.inTokens}: <strong>${state.inK}K</strong></span>
                <input type="range" min="1" max="200" step="1" value="${state.inK}" data-slider="inK" />
              </label>
              <label class="mm4-slider-box">
                <span>${I18N.cacheTokens}: <strong>${state.cacheK}K</strong></span>
                <input type="range" min="0" max="800" step="10" value="${state.cacheK}" data-slider="cacheK" />
              </label>
              <label class="mm4-slider-box">
                <span>${I18N.outTokens}: <strong>${state.outK}K</strong></span>
                <input type="range" min="1" max="128" step="1" value="${state.outK}" data-slider="outK" />
              </label>
            </div>
            <div class="mm4-kpis">
              <div class="mm4-kpi">
                <div class="mm4-kpi-lbl">${I18N.m4CostLabel}</div>
                <div class="mm4-kpi-val">${fmtUsd(m4Cost)}</div>
                <div class="mm4-kpi-sub">$0.80 / $3.10 / $0.05 per 1M</div>
              </div>
              <div class="mm4-kpi">
                <div class="mm4-kpi-lbl">${I18N.flashCostLabel}</div>
                <div class="mm4-kpi-val">${fmtUsd(flashCost)}</div>
                <div class="mm4-kpi-sub">$0.15 / $0.60 / $0.015 per 1M</div>
              </div>
              <div class="mm4-kpi">
                <div class="mm4-kpi-lbl">${I18N.batchLabel}</div>
                <div class="mm4-kpi-val">${fmtUsd(m4Cost * 1000)}</div>
                <div class="mm4-kpi-sub">${((state.inK + state.cacheK + state.outK) * 1).toFixed(0)}M total tok</div>
              </div>
              <div class="mm4-kpi">
                <div class="mm4-kpi-lbl">${I18N.cacheSaveLabel}</div>
                <div class="mm4-kpi-val">${fmtUsd(cacheSaved)}</div>
                <div class="mm4-kpi-sub">93.75% read discount</div>
              </div>
            </div>
          </div>
        `
        }

        <div class="mm4-foot">
          <span>${I18N.footLeft}</span>
          <span>${I18N.footRight}</span>
        </div>
      </div>
    `;

    bindEvents();
  }

  function bindEvents() {
    root.querySelectorAll('[data-tab]').forEach((el) => {
      el.addEventListener('click', () => {
        state.tab = el.getAttribute('data-tab');
        render();
      });
    });
    root.querySelectorAll('[data-ctx]').forEach((el) => {
      el.addEventListener('click', () => {
        state.ctx = el.getAttribute('data-ctx');
        render();
      });
    });
    root.querySelectorAll('[data-arch]').forEach((el) => {
      el.addEventListener('click', () => {
        state.archMode = el.getAttribute('data-arch');
        render();
      });
    });
    root.querySelectorAll('[data-effort]').forEach((el) => {
      el.addEventListener('click', () => {
        state.effort = el.getAttribute('data-effort');
        state.outK = EFFORT_OUT_PRESET_K[state.effort] || 80;
        render();
      });
    });
    root.querySelectorAll('[data-domain]').forEach((el) => {
      el.addEventListener('click', () => {
        state.domain = el.getAttribute('data-domain');
        render();
      });
    });
    root.querySelectorAll('[data-slider]').forEach((el) => {
      el.addEventListener('input', () => {
        const k = el.getAttribute('data-slider');
        state[k] = Number(el.value);
        render();
      });
    });
  }

  render();
})();
