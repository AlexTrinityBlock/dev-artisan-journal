/* Qwen 4 Interactive Architecture & Benchmark Explorer
 * Zero dependencies · localized via data-lang="en" | "zh-hant" | "zh-hans"
 * Tab 1: Model & Parameter Anatomy (Qwen4-Max, Qwen4-35B-A3B, Qwen3.8-Flash-Next)
 * Tab 2: 12-Benchmark Explorer (All, Coding & SWE, Agentic & Work, Reasoning & Multimodal)
 * Tab 3: reasoning_effort & QSA Context Simulator (8k -> 1,048,576 tokens)
 */
(function () {
  'use strict';

  function esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  var I18N = {
    en: {
      eyebrow: 'INTERACTIVE EXPLORER // QWEN 4 ARCHITECTURE & BENCHMARKS',
      title: 'Qwen 4 Parameter Anatomy, 12-Benchmark Suite & QSA Simulator',
      sub: 'Compare Qwen4-Max, Qwen4-35B-A3B, and Qwen3.8-Flash-Next, filter official scores, or simulate QSA sparse block selection up to 1M tokens.',
      reset: 'Reset',
      tabAnatomy: 'Model & Parameter Anatomy',
      tabBench: '12-Benchmark Explorer',
      tabSim: 'reasoning_effort & QSA',
      selectModel: 'MODEL VARIANT',
      paramBreakdown: 'PARAMETER ANATOMY',
      mainBackbone: 'Main Backbone',
      activeTok: 'Active / Token',
      pleMtp: 'N-gram PLE + MTP',
      contextWin: 'Context Window',
      licenseLabel: 'Availability & License',
      deployTargets: 'Deployment & Serving Targets',
      visualShare: 'ACTIVE VS OFFLOADABLE SHARE',
      legendActive: 'Active / Token',
      legendMain: 'Inactive MoE Backbone',
      legendPle: 'Offloadable PLE + MTP',
      filterCat: 'BENCHMARK CATEGORY',
      catAll: 'All (12)',
      catCoding: 'Coding & SWE (4)',
      catAgentic: 'Agentic & Work (4)',
      catReason: 'Reasoning & Multimodal (4)',
      benchNote: 'Official scores from Alibaba Qwen Team (fig03). Bold = category/row leader.',
      effortLabel: 'REASONING EFFORT',
      ctxLabel: 'CONTEXT LENGTH (PREFIX TOKENS)',
      qsaTitle: 'QWEN SPARSE ATTENTION (10 LAYERS)',
      gdnTitle: 'GATED DELTANET (30 LAYERS)',
      budgetTitle: 'THINKING & OUTPUT ALLOCATION',
      qsaAttended: 'Selected Sparse Tokens',
      qsaBlocks: 'MQA Indexer Blocks',
      qsaDensity: 'Attention Density',
      gdnState: 'Memory State Size',
      gdnStateVal: 'Fixed O(1) · 32 V / 16 QK (d=128)',
      thinkMode: 'Thinking Mode',
      maxReason: 'Max Reasoning Budget',
      maxAnswer: 'Max Final Response',
      foot: 'SOURCE: QWENLM/QWEN4 · HUGGING FACE RELEASE BLOG · QWEN4-MAX BLOG (VERIFIED DEC 2026)'
    },
    'zh-hant': {
      eyebrow: '互動探索工具 // QWEN 4 架構與基準測試',
      title: 'Qwen 4 參數解剖、12 項基準測試與 QSA 上下文模擬器',
      sub: '切換比較 Qwen4-Max、Qwen4-35B-A3B 與 Qwen3.8-Flash-Next，篩選官方基準分數，或模擬最高 1M tokens 的 QSA 稀疏區塊選取。',
      reset: '重設',
      tabAnatomy: '模型與參數解剖',
      tabBench: '12 項基準測試',
      tabSim: 'reasoning_effort 與 QSA',
      selectModel: '模型規格',
      paramBreakdown: '參數結構明細',
      mainBackbone: '主幹網路參數',
      activeTok: '單 Token 激活參數',
      pleMtp: 'N-gram PLE + MTP',
      contextWin: '原生上下文視窗',
      licenseLabel: '授權與開放狀態',
      deployTargets: '部署與推論引擎',
      visualShare: '激活參數 vs 可卸載參數比例',
      legendActive: '單 Token 激活',
      legendMain: '未激活 MoE 主幹',
      legendPle: '可卸載 PLE + MTP',
      filterCat: '評測類別篩選',
      catAll: '全部 (12)',
      catCoding: '程式與 SWE (4)',
      catAgentic: '代理與專業工作 (4)',
      catReason: '推理與多模態 (4)',
      benchNote: '數據取自阿里 Qwen 團隊官方評測圖表（fig03），粗體為該項最高分。',
      effortLabel: 'REASONING EFFORT 等級',
      ctxLabel: '上下文長度（前綴 Tokens）',
      qsaTitle: 'QWEN 稀疏注意力（10 層）',
      gdnTitle: 'GATED DELTANET（30 層）',
      budgetTitle: '思考與輸出長度配置',
      qsaAttended: '實際參與注意力 Tokens',
      qsaBlocks: 'MQA 索引器選取區塊',
      qsaDensity: '注意力覆蓋密度',
      gdnState: '循環記憶體狀態',
      gdnStateVal: '固定 O(1) · 32 V / 16 QK (d=128)',
      thinkMode: '思考模式映射',
      maxReason: '最大思考鏈上限',
      maxAnswer: '最大最終回覆上限',
      foot: '資料來源：QWENLM/QWEN4 · HUGGING FACE 發布日誌 · QWEN4-MAX 官方部落格（2026 年 12 月驗證）'
    },
    'zh-hans': {
      eyebrow: '交互探索工具 // QWEN 4 架构与基准测试',
      title: 'Qwen 4 参数解剖、12 项基准测试与 QSA 上下文模拟器',
      sub: '切换对比 Qwen4-Max、Qwen4-35B-A3B 与 Qwen3.8-Flash-Next，筛选官方基准分数，或模拟最高 1M tokens 的 QSA 稀疏块选取。',
      reset: '重置',
      tabAnatomy: '模型与参数解剖',
      tabBench: '12 项基准测试',
      tabSim: 'reasoning_effort 与 QSA',
      selectModel: '模型规格',
      paramBreakdown: '参数结构明细',
      mainBackbone: '主干网络参数',
      activeTok: '单 Token 激活参数',
      pleMtp: 'N-gram PLE + MTP',
      contextWin: '原生上下文窗口',
      licenseLabel: '授权与开放状态',
      deployTargets: '部署与推理引擎',
      visualShare: '激活参数 vs 可卸载参数比例',
      legendActive: '单 Token 激活',
      legendMain: '未激活 MoE 主干',
      legendPle: '可卸载 PLE + MTP',
      filterCat: '评测类别筛选',
      catAll: '全部 (12)',
      catCoding: '编程与 SWE (4)',
      catAgentic: '智能体与专业工作 (4)',
      catReason: '推理与多模态 (4)',
      benchNote: '数据来自阿里 Qwen 团队官方评测图表（fig03），粗体为该项最高分。',
      effortLabel: 'REASONING EFFORT 等级',
      ctxLabel: '上下文长度（前缀 Tokens）',
      qsaTitle: 'QWEN 稀疏注意力（10 层）',
      gdnTitle: 'GATED DELTANET（30 层）',
      budgetTitle: '思考与输出长度配置',
      qsaAttended: '实际参与注意力 Tokens',
      qsaBlocks: 'MQA 索引器选取块数',
      qsaDensity: '注意力覆盖密度',
      gdnState: '循环记忆状态',
      gdnStateVal: '固定 O(1) · 32 V / 16 QK (d=128)',
      thinkMode: '思考模式映射',
      maxReason: '最大思考链上限',
      maxAnswer: '最大最终回复上限',
      foot: '数据来源：QWENLM/QWEN4 · HUGGING FACE 发布博客 · QWEN4-MAX 官方博客（2026 年 12 月验证）'
    }
  };

  var MODELS = [
    {
      id: 'qwen4-35b-a3b',
      name: 'Qwen4-35B-A3B',
      badge: 'Apache 2.0 · Dec 4, 2026',
      mainB: 35,
      activeB: 3.8,
      pleMtpB: 22.5,
      mainLabel: {
        en: '35B main (56.8B total on HF)',
        'zh-hant': '35B 主幹（HF 總計 56.8B）',
        'zh-hans': '35B 主干（HF 总计 56.8B）'
      },
      activeLabel: {
        en: '~3.8B / token (~3B MoE + dense)',
        'zh-hant': '~3.8B / token（約 3B MoE）',
        'zh-hans': '~3.8B / token（约 3B MoE）'
      },
      pleLabel: {
        en: '~20.5B Layer-2 N-gram PLE + ~2B MTP',
        'zh-hant': '~20.5B 第 2 層 N-gram PLE + ~2B MTP',
        'zh-hans': '~20.5B 第 2 层 N-gram PLE + ~2B MTP'
      },
      ctxLabel: {
        en: '1,048,576 tokens (1M native)',
        'zh-hant': '1,048,576 tokens（原生 1M）',
        'zh-hans': '1,048,576 tokens（原生 1M）'
      },
      license: {
        en: 'Open-weight · Apache 2.0 (BF16 & FP8)',
        'zh-hant': '開源權重 · Apache 2.0（BF16 與 FP8）',
        'zh-hans': '开源权重 · Apache 2.0（BF16 与 FP8）'
      },
      targets: [
        'vLLM (~330 tok/s 1x H200)',
        'SGLang (~260 tok/s 1x H200)',
        'llama.cpp (+22% MTP on M5)',
        'Ollama / Unsloth / QwenCloud'
      ]
    },
    {
      id: 'qwen4-max',
      name: 'Qwen4-Max',
      badge: 'Flagship API · Nov 16, 2026',
      mainB: 2400,
      activeB: 71,
      pleMtpB: 328,
      mainLabel: {
        en: '2.4T sparse MoE backbone',
        'zh-hant': '2.4T 稀疏 MoE 主幹',
        'zh-hans': '2.4T 稀疏 MoE 主干'
      },
      activeLabel: {
        en: '71B active parameters / token',
        'zh-hant': '71B 單 token 激活參數',
        'zh-hans': '71B 单 token 激活参数'
      },
      pleLabel: {
        en: '328B N-gram embedding parameters',
        'zh-hant': '328B N-gram 嵌入參數',
        'zh-hans': '328B N-gram 嵌入参数'
      },
      ctxLabel: {
        en: '1M tokens native (Text / Image / Video)',
        'zh-hant': '原生 1M tokens（文字 / 圖像 / 影片）',
        'zh-hans': '原生 1M tokens（文本 / 图像 / 视频）'
      },
      license: {
        en: 'Proprietary Commercial API',
        'zh-hant': '商業閉源 API',
        'zh-hans': '商业闭源 API'
      },
      targets: [
        'QwenCloud ($1.50 / 1M input)',
        'Model Studio ($0.075 / 1M cached)',
        'Output: $4.50 / 1M tokens',
        'Token Plan Subscriber Tier'
      ]
    },
    {
      id: 'qwen38-flash-next',
      name: 'Qwen3.8-Flash-Next',
      badge: 'Preview · Aug 26, 2026',
      mainB: 125,
      activeB: 6,
      pleMtpB: 51,
      mainLabel: {
        en: '125B main backbone (176B total)',
        'zh-hant': '125B 主幹網路（總計 176B）',
        'zh-hans': '125B 主干网络（总计 176B）'
      },
      activeLabel: {
        en: '6B active parameters / token',
        'zh-hant': '6B 單 token 激活參數',
        'zh-hans': '6B 单 token 激活参数'
      },
      pleLabel: {
        en: '51B N-gram embedding table',
        'zh-hant': '51B N-gram 嵌入表',
        'zh-hans': '51B N-gram 嵌入表'
      },
      ctxLabel: {
        en: 'Long context (Text / Image / Video)',
        'zh-hant': '長上下文（文字 / 圖像 / 影片）',
        'zh-hans': '长上下文（文本 / 图像 / 视频）'
      },
      license: {
        en: 'Open-weight Architectural Preview',
        'zh-hant': '開源架構預覽版',
        'zh-hans': '开源架构预览版'
      },
      targets: [
        'Alibaba Qwen Architectural Preview',
        'Precursor to Qwen 4 hybrid decoder',
        'Reference baseline in Qwen4 benchmarks'
      ]
    }
  ];

  var BENCHMARKS = [
    { name: 'DeepSWE v1.1', cat: 'coding', q4: 61.8, q38f: 58.7, q38_27: 42.2, ink: 48.2, max: 100 },
    { name: 'Terminal Bench 4.1', cat: 'coding', q4: 21.2, q38f: 24.2, q38_27: 5.6, ink: 5.6, max: 100 },
    { name: 'FrontierCode-AA 2.0', cat: 'coding', q4: 16.1, q38f: 27.1, q38_27: 14.9, ink: 15.1, max: 100 },
    { name: 'NL2Repo', cat: 'coding', q4: 51.7, q38f: 48.1, q38_27: 42.3, ink: 41.8, max: 100 },
    { name: 'Work360', cat: 'agentic', q4: 42.9, q38f: 43.7, q38_27: 37.1, ink: 30.4, max: 100 },
    { name: 'APEX Agents v1.1', cat: 'agentic', q4: 59.0, q38f: 61.0, q38_27: 47.5, ink: 50.9, max: 100 },
    { name: 'AA-Briefcase v1.1 (Elo)', cat: 'agentic', q4: 1486, q38f: 1567, q38_27: 1391, ink: 1263, max: 1700 },
    { name: 'AutomationBench-AA', cat: 'agentic', q4: 57.9, q38f: 55.9, q38_27: 48.2, ink: 41.8, max: 100 },
    { name: 'HealthBench Professional', cat: 'reason', q4: 47.4, q38f: 34.8, q38_27: 29.8, ink: 45.7, max: 100 },
    { name: 'GPQA', cat: 'reason', q4: 86.9, q38f: 91.7, q38_27: 89.2, ink: 86.9, max: 100 },
    { name: 'Chartography', cat: 'reason', q4: 27.8, q38f: 24.6, q38_27: 27.8, ink: 22.1, max: 100 },
    { name: 'VideoIndex', cat: 'reason', q4: 52.9, q38f: 51.4, q38_27: 51.9, ink: 44.0, max: 100 }
  ];

  var EFFORT_INFO = {
    off: {
      mode: { en: 'enable_thinking=False (direct answer)', 'zh-hant': 'enable_thinking=False（直接作答）', 'zh-hans': 'enable_thinking=False（直接作答）' },
      reasonBudget: '0 tokens',
      answerBudget: '131,072 tokens'
    },
    low: {
      mode: { en: 'Light chain-of-thought · preserve_thinking=True', 'zh-hant': '輕量思考鏈 · preserve_thinking=True', 'zh-hans': '轻量思考链 · preserve_thinking=True' },
      reasonBudget: 'Up to 262,144 tokens (low effort)',
      answerBudget: '131,072 tokens'
    },
    high: {
      mode: { en: 'Default deep reasoning · preserve_thinking=True', 'zh-hant': '預設深度推理 · preserve_thinking=True', 'zh-hans': '默认深度推理 · preserve_thinking=True' },
      reasonBudget: 'Up to 262,144 tokens (high default)',
      answerBudget: '131,072 tokens'
    },
    xhigh: {
      mode: { en: 'Maximum reasoning effort · preserve_thinking=True', 'zh-hant': '最高強度推理 · preserve_thinking=True', 'zh-hans': '最高强度推理 · preserve_thinking=True' },
      reasonBudget: '262,144 tokens (xhigh ceiling)',
      answerBudget: '131,072 tokens'
    }
  };

  var CTX_PRESETS = [8192, 32768, 131072, 262144, 524288, 1048576];

  function fmtNum(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  function mount(el) {
    var langAttr = el.getAttribute('data-lang') || 'en';
    var lang = I18N[langAttr] ? langAttr : 'en';
    var t = I18N[lang];

    var state = {
      tab: 'anatomy',
      modelId: 'qwen4-35b-a3b',
      cat: 'all',
      effort: 'high',
      ctxTokens: 1048576
    };

    function renderAnatomy() {
      var m = MODELS.find(function (x) { return x.id === state.modelId; }) || MODELS[0];
      var totalB = m.mainB + m.pleMtpB;
      var activePct = Math.max(2, (m.activeB / totalB) * 100);
      var plePct = Math.max(4, (m.pleMtpB / totalB) * 100);
      var mainPct = Math.max(0, 100 - activePct - plePct);

      var pills = MODELS.map(function (item) {
        var cls = item.id === m.id ? 'qwen4-pill is-active' : 'qwen4-pill';
        return '<button type="button" class="' + cls + '" data-model-id="' + esc(item.id) + '">' +
          '<span>' + esc(item.name) + '</span>' +
          '<small>' + esc(item.badge) + '</small>' +
          '</button>';
      }).join('');

      var targetsHtml = m.targets.map(function (tg) {
        return '<li>' + esc(tg) + '</li>';
      }).join('');

      return '<div class="qwen4-controls">' +
          '<div class="qwen4-ctrl-label">' + esc(t.selectModel) + '</div>' +
          '<div class="qwen4-pills">' + pills + '</div>' +
        '</div>' +
        '<div class="qwen4-stage">' +
          '<div class="qwen4-bar-card">' +
            '<div class="qwen4-panel-k">' + esc(t.visualShare) + '</div>' +
            '<div class="qwen4-stack-bar">' +
              '<div class="qwen4-seg is-active" style="width:' + activePct.toFixed(1) + '%" title="' + esc(t.legendActive) + '"></div>' +
              '<div class="qwen4-seg is-main" style="width:' + mainPct.toFixed(1) + '%" title="' + esc(t.legendMain) + '"></div>' +
              '<div class="qwen4-seg is-ple" style="width:' + plePct.toFixed(1) + '%" title="' + esc(t.legendPle) + '"></div>' +
            '</div>' +
            '<div class="qwen4-legend">' +
              '<span><i class="is-active"></i>' + esc(t.legendActive) + ' (' + esc(m.activeB) + 'B)</span>' +
              '<span><i class="is-main"></i>' + esc(t.legendMain) + ' (' + esc((m.mainB - m.activeB).toFixed(1)) + 'B)</span>' +
              '<span><i class="is-ple"></i>' + esc(t.legendPle) + ' (' + esc(m.pleMtpB) + 'B)</span>' +
            '</div>' +
          '</div>' +
          '<div class="qwen4-grid">' +
            '<div class="qwen4-panel">' +
              '<div class="qwen4-panel-k">' + esc(t.paramBreakdown) + '</div>' +
              '<dl class="qwen4-dl">' +
                '<div><dt>' + esc(t.mainBackbone) + '</dt><dd>' + esc(m.mainLabel[lang]) + '</dd></div>' +
                '<div><dt>' + esc(t.activeTok) + '</dt><dd>' + esc(m.activeLabel[lang]) + '</dd></div>' +
                '<div><dt>' + esc(t.pleMtp) + '</dt><dd>' + esc(m.pleLabel[lang]) + '</dd></div>' +
                '<div><dt>' + esc(t.contextWin) + '</dt><dd>' + esc(m.ctxLabel[lang]) + '</dd></div>' +
                '<div><dt>' + esc(t.licenseLabel) + '</dt><dd>' + esc(m.license[lang]) + '</dd></div>' +
              '</dl>' +
            '</div>' +
            '<div class="qwen4-panel">' +
              '<div class="qwen4-panel-k">' + esc(t.deployTargets) + '</div>' +
              '<ul class="qwen4-meta-list">' + targetsHtml + '</ul>' +
            '</div>' +
          '</div>' +
        '</div>';
    }

    function renderBenchmarks() {
      var cats = [
        { id: 'all', label: t.catAll },
        { id: 'coding', label: t.catCoding },
        { id: 'agentic', label: t.catAgentic },
        { id: 'reason', label: t.catReason }
      ];
      var catHtml = cats.map(function (c) {
        var cls = state.cat === c.id ? 'qwen4-pill is-active' : 'qwen4-pill';
        return '<button type="button" class="' + cls + '" data-cat-id="' + esc(c.id) + '">' + esc(c.label) + '</button>';
      }).join('');

      var rows = BENCHMARKS.filter(function (b) {
        return state.cat === 'all' || b.cat === state.cat;
      });

      var rowsHtml = rows.map(function (b) {
        var top = Math.max(b.q4, b.q38f, b.q38_27, b.ink);
        var w4 = Math.min(100, (b.q4 / b.max) * 100).toFixed(1);
        var w38f = Math.min(100, (b.q38f / b.max) * 100).toFixed(1);
        return '<div class="qwen4-bench-row">' +
          '<div class="qwen4-bench-name">' + esc(b.name) + '</div>' +
          '<div class="qwen4-bench-bars">' +
            '<div class="qwen4-bline"><span class="qwen4-blabel">Qwen4-35B-A3B</span><div class="qwen4-btrack"><div class="qwen4-bfill is-q4" style="width:' + w4 + '%"></div></div><span class="qwen4-bval' + (b.q4 === top ? ' is-top' : '') + '">' + esc(b.q4) + '</span></div>' +
            '<div class="qwen4-bline"><span class="qwen4-blabel">Qwen3.8-Flash-Next</span><div class="qwen4-btrack"><div class="qwen4-bfill is-q38" style="width:' + w38f + '%"></div></div><span class="qwen4-bval' + (b.q38f === top ? ' is-top' : '') + '">' + esc(b.q38f) + '</span></div>' +
          '</div>' +
          '<div class="qwen4-bench-others">' +
            '<span>Qwen3.8-27B: <strong class="' + (b.q38_27 === top ? 'is-top' : '') + '">' + esc(b.q38_27) + '</strong></span>' +
            '<span>Inkling2 Mini: <strong class="' + (b.ink === top ? 'is-top' : '') + '">' + esc(b.ink) + '</strong></span>' +
          '</div>' +
        '</div>';
      }).join('');

      return '<div class="qwen4-controls">' +
          '<div class="qwen4-ctrl-label">' + esc(t.filterCat) + '</div>' +
          '<div class="qwen4-pills">' + catHtml + '</div>' +
        '</div>' +
        '<div class="qwen4-stage">' +
          '<div class="qwen4-bench-note">' + esc(t.benchNote) + '</div>' +
          '<div class="qwen4-bench-list">' + rowsHtml + '</div>' +
        '</div>';
    }

    function renderSim() {
      var efforts = ['off', 'low', 'high', 'xhigh'];
      var effortPills = efforts.map(function (ef) {
        var cls = state.effort === ef ? 'qwen4-pill is-active' : 'qwen4-pill';
        return '<button type="button" class="' + cls + '" data-effort="' + esc(ef) + '">' + esc(ef) + '</button>';
      }).join('');

      var presetPills = CTX_PRESETS.map(function (val) {
        var cls = state.ctxTokens === val ? 'qwen4-pill is-active' : 'qwen4-pill';
        var lbl = val >= 1048576 ? '1M' : Math.round(val / 1024) + 'k';
        return '<button type="button" class="' + cls + '" data-ctx="' + esc(val) + '">' + esc(lbl) + '</button>';
      }).join('');

      var totalBlocks = Math.floor(state.ctxTokens / 4);
      var selectedBlocks = Math.min(512, totalBlocks);
      var selectedTokens = Math.min(2048, state.ctxTokens);
      var density = ((selectedTokens / state.ctxTokens) * 100).toFixed(2);
      var efInfo = EFFORT_INFO[state.effort];

      return '<div class="qwen4-controls qwen4-controls-2">' +
          '<div class="qwen4-ctrl-group">' +
            '<div class="qwen4-ctrl-label">' + esc(t.effortLabel) + '</div>' +
            '<div class="qwen4-pills">' + effortPills + '</div>' +
          '</div>' +
          '<div class="qwen4-ctrl-group">' +
            '<div class="qwen4-ctrl-label">' + esc(t.ctxLabel) + ': <strong>' + esc(fmtNum(state.ctxTokens)) + '</strong></div>' +
            '<input type="range" class="qwen4-slider" min="8192" max="1048576" step="4096" value="' + esc(state.ctxTokens) + '" data-action="slider"/>' +
            '<div class="qwen4-pills qwen4-pills-tight">' + presetPills + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="qwen4-stage">' +
          '<div class="qwen4-grid qwen4-grid-3">' +
            '<div class="qwen4-panel">' +
              '<div class="qwen4-panel-k">' + esc(t.qsaTitle) + '</div>' +
              '<dl class="qwen4-dl">' +
                '<div><dt>' + esc(t.qsaAttended) + '</dt><dd><strong>' + esc(fmtNum(selectedTokens)) + ' tokens</strong> (+ &lt;=3 tail)</dd></div>' +
                '<div><dt>' + esc(t.qsaBlocks) + '</dt><dd>' + esc(fmtNum(selectedBlocks)) + ' / ' + esc(fmtNum(totalBlocks)) + ' (4-tok blocks)</dd></div>' +
                '<div><dt>' + esc(t.qsaDensity) + '</dt><dd>' + esc(density) + '% of prefix</dd></div>' +
              '</dl>' +
            '</div>' +
            '<div class="qwen4-panel">' +
              '<div class="qwen4-panel-k">' + esc(t.gdnTitle) + '</div>' +
              '<dl class="qwen4-dl">' +
                '<div><dt>' + esc(t.gdnState) + '</dt><dd><strong>' + esc(t.gdnStateVal) + '</strong></dd></div>' +
                '<div><dt>Prefix Compressed</dt><dd>' + esc(fmtNum(state.ctxTokens)) + ' tokens in O(1) state</dd></div>' +
              '</dl>' +
            '</div>' +
            '<div class="qwen4-panel">' +
              '<div class="qwen4-panel-k">' + esc(t.budgetTitle) + '</div>' +
              '<dl class="qwen4-dl">' +
                '<div><dt>' + esc(t.thinkMode) + '</dt><dd>' + esc(efInfo.mode[lang]) + '</dd></div>' +
                '<div><dt>' + esc(t.maxReason) + '</dt><dd><strong>' + esc(efInfo.reasonBudget) + '</strong></dd></div>' +
                '<div><dt>' + esc(t.maxAnswer) + '</dt><dd>' + esc(efInfo.answerBudget) + '</dd></div>' +
              '</dl>' +
            '</div>' +
          '</div>' +
        '</div>';
    }

    function render() {
      var body = state.tab === 'anatomy'
        ? renderAnatomy()
        : (state.tab === 'bench' ? renderBenchmarks() : renderSim());

      el.innerHTML = '<div class="qwen4-card">' +
        '<div class="qwen4-head">' +
          '<div>' +
            '<div class="qwen4-eyebrow">' + esc(t.eyebrow) + '</div>' +
            '<div class="qwen4-title">' + esc(t.title) + '</div>' +
            '<div class="qwen4-sub">' + esc(t.sub) + '</div>' +
          '</div>' +
          '<button type="button" class="qwen4-reset" data-action="reset">' + esc(t.reset) + '</button>' +
        '</div>' +
        '<div class="qwen4-tabs">' +
          '<button type="button" class="qwen4-tab' + (state.tab === 'anatomy' ? ' is-active' : '') + '" data-tab="anatomy">' + esc(t.tabAnatomy) + '</button>' +
          '<button type="button" class="qwen4-tab' + (state.tab === 'bench' ? ' is-active' : '') + '" data-tab="bench">' + esc(t.tabBench) + '</button>' +
          '<button type="button" class="qwen4-tab' + (state.tab === 'sim' ? ' is-active' : '') + '" data-tab="sim">' + esc(t.tabSim) + '</button>' +
        '</div>' +
        body +
        '<div class="qwen4-foot">' + esc(t.foot) + '</div>' +
      '</div>';

      bind();
    }

    function bind() {
      el.querySelectorAll('[data-tab]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.tab = btn.getAttribute('data-tab');
          render();
        });
      });

      el.querySelectorAll('[data-model-id]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.modelId = btn.getAttribute('data-model-id');
          render();
        });
      });

      el.querySelectorAll('[data-cat-id]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.cat = btn.getAttribute('data-cat-id');
          render();
        });
      });

      el.querySelectorAll('[data-effort]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.effort = btn.getAttribute('data-effort');
          render();
        });
      });

      el.querySelectorAll('[data-ctx]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.ctxTokens = parseInt(btn.getAttribute('data-ctx'), 10);
          render();
        });
      });

      var slider = el.querySelector('[data-action="slider"]');
      if (slider) {
        slider.addEventListener('input', function () {
          state.ctxTokens = parseInt(slider.value, 10);
          render();
        });
      }

      var resetBtn = el.querySelector('[data-action="reset"]');
      if (resetBtn) {
        resetBtn.addEventListener('click', function () {
          state.tab = 'anatomy';
          state.modelId = 'qwen4-35b-a3b';
          state.cat = 'all';
          state.effort = 'high';
          state.ctxTokens = 1048576;
          render();
        });
      }
    }

    render();
  }

  function init() {
    document.querySelectorAll('#qwen4-demo').forEach(mount);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
