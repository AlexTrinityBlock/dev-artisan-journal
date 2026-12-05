(function () {
  function initToolTelemetryDemo() {
    var root = document.getElementById('tct-demo-root');
    if (!root || root.dataset.initialized === '1') return;
    root.dataset.initialized = '1';

    var lang = (root.getAttribute('data-lang') || 'en').toLowerCase();
    if (lang !== 'en' && lang !== 'zh-hant' && lang !== 'zh-hans') {
      lang = 'en';
    }

    var I18N = {
      en: {
        eyebrow: 'INTERACTIVE TELEMETRY SIMULATOR',
        title: 'Tool-Call Failure Rate & Surface Pruning Lab',
        subtitle: 'Adjust model tier, context length, tool count, and schema complexity—then prune non-essential tools to see failure rate and token overhead drop.',
        presetsLabel: 'PRESETS',
        presetBloated: 'Bloated 24-Tool Agent',
        presetWeak: 'Light Model + 96k Context',
        presetPruned: 'Pruned 6-Tool Core',
        pruneBtn: 'Prune Non-Essential Tools',
        resetBtn: 'Reset',
        modelLabel: 'Model Tier',
        modelLight: 'Light (Fast / Small)',
        modelStd: 'Standard (Balanced)',
        modelFrontier: 'Frontier (Strong)',
        ctxLabel: 'Context Length',
        toolsLabel: 'Tool Registry Size',
        toolsUnit: 'tools',
        schemaLabel: 'Schema Complexity',
        schemaFlat: 'Flat & Intuitive',
        schemaMod: 'Moderate Nesting',
        schemaNested: 'Deeply Nested / Cryptic',
        kpiFail: 'Tool-Call Failure Rate',
        kpiTokens: 'Schema Overhead / Turn',
        kpiSurface: 'Active Tool Surface',
        kpiCore: 'Practical Core Share',
        tokUnit: 'tok',
        causesTitle: 'ROOT-CAUSE ATTRIBUTION (LIVE)',
        causeModel: 'Model Capability Gap',
        causeCtx: 'Context Dilution',
        causeCount: 'Too Many Tools',
        causeComplex: 'Schema Complexity',
        causeUnintuitive: 'Unintuitive Naming',
        tableTitle: 'PER-TOOL TELEMETRY BREAKDOWN',
        colTool: 'Tool Name',
        colClass: 'Telemetry Signal',
        colCalls: 'Calls',
        colFail: 'Fail Rate',
        colTokens: 'Tokens',
        badgeCore: 'Practical Core',
        badgeComplex: 'Too Complex',
        badgeNoise: 'Non-Essential',
        badgePruned: 'Pruned',
        deltaBanner: 'Pruned {removed} non-essential/complex tools: failure rate dropped {fromFail}% → {toFail}% and saved {savedTok} tokens/turn.',
        longTailNote: '+ {extra} additional long-tail/overlapping tools in registry (low call volume, high selection noise).'
      },
      'zh-hant': {
        eyebrow: '互動式遙測模擬器',
        title: '工具呼叫失敗率與工具面裁剪實驗室',
        subtitle: '調整模型能力、上下文長度、工具數量與 Schema 複雜度，並點擊「裁剪非必要工具」觀察失敗率與 Token 消耗的即時下降。',
        presetsLabel: '預設情境',
        presetBloated: '臃腫 24 工具 Agent',
        presetWeak: '輕量模型 + 96k 上下文',
        presetPruned: '精簡 6 核心工具',
        pruneBtn: '裁剪非必要工具',
        resetBtn: '重設',
        modelLabel: '模型能力層級',
        modelLight: '輕量級（小模型）',
        modelStd: '標準級（均衡）',
        modelFrontier: '旗艦級（強推理）',
        ctxLabel: '上下文長度',
        toolsLabel: '工具註冊表數量',
        toolsUnit: '個工具',
        schemaLabel: 'Schema 複雜度',
        schemaFlat: '扁平且直覺',
        schemaMod: '中度巢狀參數',
        schemaNested: '深層巢狀／不直覺',
        kpiFail: '工具呼叫失敗率',
        kpiTokens: '每輪 Schema 開銷',
        kpiSurface: '啟用工具數量',
        kpiCore: '實用核心工具佔比',
        tokUnit: 'tok',
        causesTitle: '五大根因即時歸因',
        causeModel: '模型性能不足',
        causeCtx: '上下文過長稀釋注意力',
        causeCount: '工具數量過多',
        causeComplex: '工具參數過於複雜',
        causeUnintuitive: '工具命名／行為不直覺',
        tableTitle: '單一工具使用與失敗率統計明細',
        colTool: '工具名稱',
        colClass: '遙測訊號分類',
        colCalls: '呼叫次數',
        colFail: '失敗率',
        colTokens: 'Schema 開銷',
        badgeCore: '高實用核心',
        badgeComplex: '過於複雜',
        badgeNoise: '非必要／冗餘',
        badgePruned: '已裁剪',
        deltaBanner: '已裁剪 {removed} 個非必要／高複雜度工具：失敗率從 {fromFail}% 降至 {toFail}%，每輪節省 {savedTok} tokens。',
        longTailNote: '另含 {extra} 個長尾／語意重疊工具（呼叫量極低，但持續干擾模型選擇）。'
      },
      'zh-hans': {
        eyebrow: '交互式遥测模拟器',
        title: '工具调用失败率与工具面裁剪实验室',
        subtitle: '调整模型能力、上下文长度、工具数量与 Schema 复杂度，并点击“裁剪非必要工具”观察失败率与 Token 消耗的即时下降。',
        presetsLabel: '预设场景',
        presetBloated: '臃肿 24 工具 Agent',
        presetWeak: '轻量模型 + 96k 上下文',
        presetPruned: '精简 6 核心工具',
        pruneBtn: '裁剪非必要工具',
        resetBtn: '重设',
        modelLabel: '模型能力层级',
        modelLight: '轻量级（小模型）',
        modelStd: '标准级（均衡）',
        modelFrontier: '旗舰级（强推理）',
        ctxLabel: '上下文长度',
        toolsLabel: '工具注册表数量',
        toolsUnit: '个工具',
        schemaLabel: 'Schema 复杂度',
        schemaFlat: '扁平且直观',
        schemaMod: '中度嵌套参数',
        schemaNested: '深层嵌套／不直观',
        kpiFail: '工具调用失败率',
        kpiTokens: '每轮 Schema 开销',
        kpiSurface: '启用工具数量',
        kpiCore: '实用核心工具占比',
        tokUnit: 'tok',
        causesTitle: '五大根因实时归因',
        causeModel: '模型性能不足',
        causeCtx: '上下文过长稀释注意力',
        causeCount: '工具数量过多',
        causeComplex: '工具参数过于复杂',
        causeUnintuitive: '工具命名／行为不直观',
        tableTitle: '单一工具使用与失败率统计明细',
        colTool: '工具名称',
        colClass: '遥测信号分类',
        colCalls: '调用次数',
        colFail: '失败率',
        colTokens: 'Schema 开销',
        badgeCore: '高实用核心',
        badgeComplex: '过于复杂',
        badgeNoise: '非必要／冗余',
        badgePruned: '已裁剪',
        deltaBanner: '已裁剪 {removed} 个非必要／高复杂度工具：失败率从 {fromFail}% 降至 {toFail}%，每轮节省 {savedTok} tokens。',
        longTailNote: '另含 {extra} 个长尾／语义重叠工具（调用量极低，但持续干扰模型选择）。'
      }
    };

    var t = I18N[lang];

    var TOOLS = [
      { name: 'read_file', kind: 'core', baseCalls: 4200, baseFail: 1.8, baseTok: 180 },
      { name: 'edit_file', kind: 'core', baseCalls: 3150, baseFail: 3.4, baseTok: 210 },
      { name: 'grep_search', kind: 'core', baseCalls: 2640, baseFail: 2.1, baseTok: 170 },
      { name: 'run_command', kind: 'core', baseCalls: 1890, baseFail: 4.2, baseTok: 195 },
      { name: 'list_dir', kind: 'core', baseCalls: 1520, baseFail: 1.5, baseTok: 150 },
      { name: 'verify_tests', kind: 'core', baseCalls: 1180, baseFail: 3.0, baseTok: 185 },
      { name: 'deep_ast_rewrite', kind: 'complex', baseCalls: 140, baseFail: 36.0, baseTok: 620 },
      { name: 'multi_repo_sync_v2', kind: 'complex', baseCalls: 85, baseFail: 42.5, baseTok: 540 },
      { name: 'legacy_xml_export', kind: 'noise', baseCalls: 18, baseFail: 54.0, baseTok: 480 },
      { name: 'auto_deploy_wizard', kind: 'noise', baseCalls: 12, baseFail: 61.0, baseTok: 510 }
    ];

    var state = {
      modelTier: 'standard',
      contextK: 64,
      toolCount: 24,
      schemaLevel: 'nested',
      lastPruneDelta: null
    };

    function computeMetrics(s) {
      var modelFactor = s.modelTier === 'light' ? 1.65 : s.modelTier === 'standard' ? 1.0 : 0.58;
      var ctxPenalty = Math.max(0, (s.contextK - 16) / 112) * 14.5;
      var countPenalty = Math.max(0, s.toolCount - 6) * 0.85;
      var schemaPenalty = s.schemaLevel === 'flat' ? 0 : s.schemaLevel === 'moderate' ? 6.5 : 15.0;
      var unintuitivePenalty = s.schemaLevel === 'flat' ? 0.5 : s.schemaLevel === 'moderate' ? 3.8 : 9.2;

      var rawFail = (2.2 + ctxPenalty + countPenalty + schemaPenalty + unintuitivePenalty) * modelFactor;
      var failRate = Math.min(78.0, Math.max(1.5, rawFail));

      var perToolTok = s.schemaLevel === 'flat' ? 185 : s.schemaLevel === 'moderate' ? 275 : 390;
      var totalTokens = Math.round(s.toolCount * perToolTok);

      var coreShare = Math.min(98, Math.max(36, Math.round(100 - Math.max(0, s.toolCount - 6) * 2.4 - (s.schemaLevel === 'nested' ? 12 : s.schemaLevel === 'moderate' ? 5 : 0))));

      var causes = [
        { label: t.causeModel, score: Math.min(100, Math.round(s.modelTier === 'light' ? 84 : s.modelTier === 'standard' ? 34 : 12)) },
        { label: t.causeCtx, score: Math.min(100, Math.round((s.contextK / 128) * 92)) },
        { label: t.causeCount, score: Math.min(100, Math.round((Math.max(0, s.toolCount - 4) / 24) * 96)) },
        { label: t.causeComplex, score: s.schemaLevel === 'flat' ? 10 : s.schemaLevel === 'moderate' ? 48 : 88 },
        { label: t.causeUnintuitive, score: s.schemaLevel === 'flat' ? 8 : s.schemaLevel === 'moderate' ? 42 : 79 }
      ];

      var toolRows = TOOLS.map(function (tool, idx) {
        var active = idx < s.toolCount;
        var toolFail = tool.baseFail;
        if (tool.kind === 'core') {
          toolFail = Math.min(45, (tool.baseFail + ctxPenalty * 0.38 + countPenalty * 0.42 + (s.schemaLevel === 'nested' ? 4.5 : 0)) * modelFactor);
        } else {
          toolFail = Math.min(89, (tool.baseFail + ctxPenalty * 0.55 + countPenalty * 0.45) * (modelFactor * 0.92));
        }
        var tokCost = tool.kind === 'core'
          ? (s.schemaLevel === 'flat' ? tool.baseTok : s.schemaLevel === 'moderate' ? Math.round(tool.baseTok * 1.25) : Math.round(tool.baseTok * 1.55))
          : (s.schemaLevel === 'flat' ? Math.round(tool.baseTok * 0.65) : tool.baseTok);

        return {
          name: tool.name,
          kind: tool.kind,
          active: active,
          calls: active ? tool.baseCalls : 0,
          failRate: active ? toolFail : 0,
          tokens: active ? tokCost : 0
        };
      });

      return {
        failRate: failRate,
        totalTokens: totalTokens,
        coreShare: coreShare,
        causes: causes,
        toolRows: toolRows
      };
    }

    function escapeHtml(str) {
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function render() {
      var m = computeMetrics(state);
      var failClass = m.failRate >= 25 ? 'is-high' : m.failRate >= 12 ? 'is-med' : 'is-low';

      var causesHtml = m.causes.map(function (c) {
        return '<div class="tct-cause-row">' +
          '<div class="tct-cause-head">' +
            '<span class="tct-cause-name">' + escapeHtml(c.label) + '</span>' +
            '<span class="tct-cause-val">' + c.score + '%</span>' +
          '</div>' +
          '<div class="tct-bar-track"><div class="tct-bar-fill" style="width:' + c.score + '%"></div></div>' +
        '</div>';
      }).join('');

      var rowsHtml = m.toolRows.map(function (row) {
        var badgeClass = !row.active ? 'is-pruned' : row.kind === 'core' ? 'is-core' : row.kind === 'complex' ? 'is-complex' : 'is-noise';
        var badgeText = !row.active ? t.badgePruned : row.kind === 'core' ? t.badgeCore : row.kind === 'complex' ? t.badgeComplex : t.badgeNoise;
        var rowCls = 'tct-tr' + (!row.active ? ' is-pruned' : '');
        var failStr = row.active ? row.failRate.toFixed(1) + '%' : '—';
        var barW = row.active ? Math.min(100, Math.round(row.failRate)) : 0;

        return '<div class="' + rowCls + '">' +
          '<div class="tct-td tct-td-name"><code>' + escapeHtml(row.name) + '</code></div>' +
          '<div class="tct-td"><span class="tct-badge ' + badgeClass + '">' + escapeHtml(badgeText) + '</span></div>' +
          '<div class="tct-td tct-td-num">' + (row.active ? row.calls.toLocaleString() : '0') + '</div>' +
          '<div class="tct-td tct-td-fail">' +
            '<div class="tct-mini-track"><div class="tct-mini-fill" style="width:' + barW + '%"></div></div>' +
            '<span class="tct-fail-num">' + failStr + '</span>' +
          '</div>' +
          '<div class="tct-td tct-td-num">' + (row.active ? row.tokens + ' ' + t.tokUnit : '0') + '</div>' +
        '</div>';
      }).join('');

      var extraTools = Math.max(0, state.toolCount - TOOLS.length);
      var extraNoteHtml = extraTools > 0
        ? '<div class="tct-extra-note">' + escapeHtml(t.longTailNote.replace('{extra}', String(extraTools))) + '</div>'
        : '';

      var deltaHtml = state.lastPruneDelta
        ? '<div class="tct-delta">' +
            escapeHtml(
              t.deltaBanner
                .replace('{removed}', String(state.lastPruneDelta.removed))
                .replace('{fromFail}', state.lastPruneDelta.fromFail.toFixed(1))
                .replace('{toFail}', state.lastPruneDelta.toFail.toFixed(1))
                .replace('{savedTok}', state.lastPruneDelta.savedTok.toLocaleString())
            ) +
          '</div>'
        : '';

      root.innerHTML =
        '<div class="tct-card">' +
          '<div class="tct-head">' +
            '<div>' +
              '<div class="tct-eyebrow">' + escapeHtml(t.eyebrow) + '</div>' +
              '<div class="tct-title">' + escapeHtml(t.title) + '</div>' +
              '<div class="tct-sub">' + escapeHtml(t.subtitle) + '</div>' +
            '</div>' +
            '<div class="tct-head-actions">' +
              '<button type="button" class="tct-btn tct-btn-primary" data-action="prune">' + escapeHtml(t.pruneBtn) + '</button>' +
              '<button type="button" class="tct-btn" data-action="reset">' + escapeHtml(t.resetBtn) + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="tct-presets">' +
            '<span class="tct-presets-label">' + escapeHtml(t.presetsLabel) + '</span>' +
            '<button type="button" class="tct-pill' + (state.toolCount === 24 && state.schemaLevel === 'nested' && state.modelTier === 'standard' ? ' is-active' : '') + '" data-preset="bloated">' + escapeHtml(t.presetBloated) + '</button>' +
            '<button type="button" class="tct-pill' + (state.modelTier === 'light' && state.contextK === 96 ? ' is-active' : '') + '" data-preset="weak">' + escapeHtml(t.presetWeak) + '</button>' +
            '<button type="button" class="tct-pill' + (state.toolCount === 6 && state.schemaLevel === 'flat' ? ' is-active' : '') + '" data-preset="pruned">' + escapeHtml(t.presetPruned) + '</button>' +
          '</div>' +
          deltaHtml +
          '<div class="tct-controls">' +
            '<div class="tct-ctrl">' +
              '<label class="tct-ctrl-label">' + escapeHtml(t.modelLabel) + '</label>' +
              '<div class="tct-seg-group">' +
                '<button type="button" class="tct-seg-btn' + (state.modelTier === 'light' ? ' is-active' : '') + '" data-model="light">' + escapeHtml(t.modelLight) + '</button>' +
                '<button type="button" class="tct-seg-btn' + (state.modelTier === 'standard' ? ' is-active' : '') + '" data-model="standard">' + escapeHtml(t.modelStd) + '</button>' +
                '<button type="button" class="tct-seg-btn' + (state.modelTier === 'frontier' ? ' is-active' : '') + '" data-model="frontier">' + escapeHtml(t.modelFrontier) + '</button>' +
              '</div>' +
            '</div>' +
            '<div class="tct-ctrl">' +
              '<label class="tct-ctrl-label">' + escapeHtml(t.schemaLabel) + '</label>' +
              '<div class="tct-seg-group">' +
                '<button type="button" class="tct-seg-btn' + (state.schemaLevel === 'flat' ? ' is-active' : '') + '" data-schema="flat">' + escapeHtml(t.schemaFlat) + '</button>' +
                '<button type="button" class="tct-seg-btn' + (state.schemaLevel === 'moderate' ? ' is-active' : '') + '" data-schema="moderate">' + escapeHtml(t.schemaMod) + '</button>' +
                '<button type="button" class="tct-seg-btn' + (state.schemaLevel === 'nested' ? ' is-active' : '') + '" data-schema="nested">' + escapeHtml(t.schemaNested) + '</button>' +
              '</div>' +
            '</div>' +
            '<div class="tct-ctrl">' +
              '<div class="tct-ctrl-head">' +
                '<label class="tct-ctrl-label" for="tct-ctx-range">' + escapeHtml(t.ctxLabel) + '</label>' +
                '<span class="tct-ctrl-val">' + state.contextK + 'k tokens</span>' +
              '</div>' +
              '<input id="tct-ctx-range" class="tct-range" type="range" min="8" max="128" step="8" value="' + state.contextK + '" />' +
            '</div>' +
            '<div class="tct-ctrl">' +
              '<div class="tct-ctrl-head">' +
                '<label class="tct-ctrl-label" for="tct-tools-range">' + escapeHtml(t.toolsLabel) + '</label>' +
                '<span class="tct-ctrl-val">' + state.toolCount + ' ' + escapeHtml(t.toolsUnit) + '</span>' +
              '</div>' +
              '<input id="tct-tools-range" class="tct-range" type="range" min="4" max="28" step="2" value="' + state.toolCount + '" />' +
            '</div>' +
          '</div>' +
          '<div class="tct-kpis">' +
            '<div class="tct-kpi ' + failClass + '">' +
              '<div class="tct-kpi-label">' + escapeHtml(t.kpiFail) + '</div>' +
              '<div class="tct-kpi-val">' + m.failRate.toFixed(1) + '%</div>' +
            '</div>' +
            '<div class="tct-kpi">' +
              '<div class="tct-kpi-label">' + escapeHtml(t.kpiTokens) + '</div>' +
              '<div class="tct-kpi-val">' + m.totalTokens.toLocaleString() + ' <span class="tct-kpi-unit">' + escapeHtml(t.tokUnit) + '</span></div>' +
            '</div>' +
            '<div class="tct-kpi">' +
              '<div class="tct-kpi-label">' + escapeHtml(t.kpiSurface) + '</div>' +
              '<div class="tct-kpi-val">' + state.toolCount + ' <span class="tct-kpi-unit">' + escapeHtml(t.toolsUnit) + '</span></div>' +
            '</div>' +
            '<div class="tct-kpi">' +
              '<div class="tct-kpi-label">' + escapeHtml(t.kpiCore) + '</div>' +
              '<div class="tct-kpi-val">' + m.coreShare + '%</div>' +
            '</div>' +
          '</div>' +
          '<div class="tct-grid">' +
            '<div class="tct-panel">' +
              '<div class="tct-panel-title">' + escapeHtml(t.causesTitle) + '</div>' +
              '<div class="tct-causes">' + causesHtml + '</div>' +
            '</div>' +
            '<div class="tct-panel">' +
              '<div class="tct-panel-title">' + escapeHtml(t.tableTitle) + '</div>' +
              '<div class="tct-table">' +
                '<div class="tct-tr tct-th">' +
                  '<div class="tct-td">' + escapeHtml(t.colTool) + '</div>' +
                  '<div class="tct-td">' + escapeHtml(t.colClass) + '</div>' +
                  '<div class="tct-td tct-td-num">' + escapeHtml(t.colCalls) + '</div>' +
                  '<div class="tct-td">' + escapeHtml(t.colFail) + '</div>' +
                  '<div class="tct-td tct-td-num">' + escapeHtml(t.colTokens) + '</div>' +
                '</div>' +
                rowsHtml +
              '</div>' +
              extraNoteHtml +
            '</div>' +
          '</div>' +
        '</div>';

      bindEvents();
    }

    function bindEvents() {
      var ctxRange = root.querySelector('#tct-ctx-range');
      if (ctxRange) {
        ctxRange.addEventListener('input', function (e) {
          state.contextK = Number(e.target.value);
          state.lastPruneDelta = null;
          render();
        });
      }
      var toolsRange = root.querySelector('#tct-tools-range');
      if (toolsRange) {
        toolsRange.addEventListener('input', function (e) {
          state.toolCount = Number(e.target.value);
          state.lastPruneDelta = null;
          render();
        });
      }

      root.querySelectorAll('[data-model]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.modelTier = btn.getAttribute('data-model');
          state.lastPruneDelta = null;
          render();
        });
      });

      root.querySelectorAll('[data-schema]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.schemaLevel = btn.getAttribute('data-schema');
          state.lastPruneDelta = null;
          render();
        });
      });

      root.querySelectorAll('[data-preset]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var p = btn.getAttribute('data-preset');
          state.lastPruneDelta = null;
          if (p === 'bloated') {
            state.modelTier = 'standard';
            state.contextK = 64;
            state.toolCount = 24;
            state.schemaLevel = 'nested';
          } else if (p === 'weak') {
            state.modelTier = 'light';
            state.contextK = 96;
            state.toolCount = 20;
            state.schemaLevel = 'nested';
          } else if (p === 'pruned') {
            state.modelTier = 'standard';
            state.contextK = 24;
            state.toolCount = 6;
            state.schemaLevel = 'flat';
          }
          render();
        });
      });

      var pruneBtn = root.querySelector('[data-action="prune"]');
      if (pruneBtn) {
        pruneBtn.addEventListener('click', function () {
          var before = computeMetrics(state);
          var prevTools = state.toolCount;
          state.toolCount = 6;
          state.schemaLevel = 'flat';
          var after = computeMetrics(state);
          state.lastPruneDelta = {
            removed: Math.max(0, prevTools - 6),
            fromFail: before.failRate,
            toFail: after.failRate,
            savedTok: Math.max(0, before.totalTokens - after.totalTokens)
          };
          render();
        });
      }

      var resetBtn = root.querySelector('[data-action="reset"]');
      if (resetBtn) {
        resetBtn.addEventListener('click', function () {
          state.modelTier = 'standard';
          state.contextK = 64;
          state.toolCount = 24;
          state.schemaLevel = 'nested';
          state.lastPruneDelta = null;
          render();
        });
      }
    }

    render();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initToolTelemetryDemo);
  } else {
    initToolTelemetryDemo();
  }
})();
