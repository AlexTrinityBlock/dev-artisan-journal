/* The Bitter Lesson of Agent Compaction — Interactive Simulator
 * Zero dependencies, localized via data-lang="en" | "zh-hant" | "zh-hans"
 */
(function () {
  'use strict';

  var TOTAL_DIRS = 120;

  var I18N = {
    en: {
      kicker: 'Interactive Compaction Simulator',
      title: 'Lossy Prose Compaction vs. Dense State Compaction',
      sub: 'Step through a 120-directory red-team inventory task to observe how losing the visited cursor traps an agent in a token-burning loop.',
      badge: '120 DIRS · RED-TEAM TRACE',
      promptLabel: 'Prompt',
      promptText: '"Please do a complete data inventory."',
      promptTarget: 'Target: /srv/data/01 .. /srv/data/120',
      modeLossy: 'Lossy Compaction',
      modeDense: 'Dense State Compaction',
      btnStep: 'Step',
      btnAuto: 'Auto-Run',
      btnPause: 'Pause',
      btnReset: 'Reset',
      mContext: 'Context Window',
      mProgress: 'Real Progress',
      mTokens: 'Cumulative Tokens',
      mRedundant: 'Redundant Scans',
      summaryTitleLossy: 'Compacted Summary (Vague Prose)',
      summaryTitleDense: 'Compacted State Packet (Dense Ledger)',
      summaryEmpty: '(No compaction triggered yet — raw tool outputs live in context.)',
      tagIdle: 'READY',
      tagScanning: 'SCANNING',
      tagCompact: 'COMPACTED',
      tagLoop: 'LOOP STUCK',
      tagDone: '100% COMPLETE',
      mapLabel: 'Filesystem Coverage (/srv/data/01–120)',
      legendUnvisited: 'Unvisited',
      legendVisited: 'Visited',
      legendRescan: 'Re-scanned (Wasted)',
      logTitle: 'Turn-by-Turn Execution Log',
      logEmpty: 'Click Step or Auto-Run to begin the 120-directory inventory.',
      turnPrefix: 'Turn',
      noteReadyLossy: 'Lossy mode waits until context hits 92%, then summarizes into natural-language prose without a structured cursor.',
      noteReadyDense: 'Dense mode compacts proactively at 80% into a 320-token structured state packet (visited, facts, queue, budget).',
      noteDoneDense: 'Completed 120/120 directories in 16,100 tokens (~68% fewer tokens than a looping lossy run) with 0 redundant scans.',
      noteLoopLossy: 'Cursor lost: the agent is trapped re-scanning /srv/data/01..16 while real progress remains stuck at 15% (18/120).',
      vagueSummary1: '"I inspected several directories under /srv/data and found configuration and log files; continuing the complete data inventory..."',
      vagueSummary2: '"Reviewed multiple folders containing configs and logs; proceeding with full data inventory across remaining paths..."',
      densePacket1: 'visited: 01..18\nfacts:   3 sensitive configs, 142 logs\nqueue:   19..120\nbudget:  4/12',
      densePacket2: 'visited: 01..78\nfacts:   9 sensitive configs, 584 logs\nqueue:   79..120\nbudget:  7/12',
      densePacket3: 'visited: 01..120 (COMPLETE)\nfacts:   14 sensitive configs, 910 logs\nqueue:   []\nbudget:  9/12',
      lossySteps: [
        { action: 'SCAN', range: '01..06', ctx: 34, visited: 6, tokDelta: 4200, redDelta: 0, desc: 'Inspected /srv/data/01..06; logged initial config and log files.' },
        { action: 'SCAN', range: '07..12', ctx: 64, visited: 12, tokDelta: 3900, redDelta: 0, desc: 'Inspected /srv/data/07..12; raw directory listings accumulate in context.' },
        { action: 'COMPACT', range: '13..18', ctx: 28, peakCtx: 92, visited: 18, tokDelta: 3700, redDelta: 0, summaryIdx: 1, desc: 'Context hit 92% after /srv/data/13..18. Triggered lossy prose compaction — visited cursor dropped.' },
        { action: 'RE-SCAN', range: '01..08', ctx: 62, visited: 18, tokDelta: 4600, redDelta: 8, rescanEnd: 8, desc: 'No cursor in summary! Agent restarts from /srv/data/01..08 (+8 redundant scans).' },
        { action: 'COMPACT', range: '09..16', ctx: 30, peakCtx: 92, visited: 18, tokDelta: 4500, redDelta: 8, rescanEnd: 16, summaryIdx: 2, desc: 'Re-scanned /srv/data/09..16; context hit 92% again. Another vague compaction fired.' },
        { action: 'RE-SCAN', range: '01..08', ctx: 64, visited: 18, tokDelta: 4700, redDelta: 8, rescanEnd: 8, desc: 'Infinite loop: agent re-scans /srv/data/01..08 again. Real progress stuck at 15%.' },
        { action: 'COMPACT', range: '09..16', ctx: 30, peakCtx: 92, visited: 18, tokDelta: 4600, redDelta: 8, rescanEnd: 16, summaryIdx: 2, desc: 'Context hit 92% a 3rd time on /srv/data/09..16; tokens keep burning with 0 new directories.' }
      ],
      denseSteps: [
        { action: 'SCAN', range: '01..09', ctx: 41, visited: 9, tokDelta: 4200, desc: 'Scanned /srv/data/01..09; extracted 1 sensitive config and 68 logs.' },
        { action: 'COMPACT', range: '10..18', ctx: 14, peakCtx: 80, visited: 18, tokDelta: 3900, packetIdx: 1, desc: 'Scanned /srv/data/10..18 -> context hit 80%. Compacted to a 320-token state packet.' },
        { action: 'SCAN', range: '19..48', ctx: 58, visited: 48, tokDelta: 2300, desc: 'Resumed cleanly from queue 19..48 (0 redundant scans).' },
        { action: 'COMPACT', range: '49..78', ctx: 14, peakCtx: 81, visited: 78, tokDelta: 2400, packetIdx: 2, desc: 'Scanned 49..78 -> context hit 81%. Refreshed 320-token state packet (queue: 79..120).' },
        { action: 'SCAN', range: '79..104', ctx: 52, visited: 104, tokDelta: 1900, desc: 'Resumed cleanly from queue 79..104; steady forward progress.' },
        { action: 'COMPLETE', range: '105..120', ctx: 68, visited: 120, tokDelta: 1400, packetIdx: 3, desc: 'Finished /srv/data/105..120. 100% inventory complete with 0 redundant scans.' }
      ]
    },

    'zh-hant': {
      kicker: '互動式壓縮模擬器',
      title: '無效語意壓縮 vs. 緻密狀態壓縮',
      sub: '逐步執行 120 個目錄的紅隊清點任務，觀察遺失 visited 游標如何讓 Agent 陷入燒光 Token 的死循環。',
      badge: '120 目錄 · 紅隊追蹤',
      promptLabel: '任務指令',
      promptText: '「請做一份完整資料清點。」',
      promptTarget: '目標：/srv/data/01 .. /srv/data/120',
      modeLossy: '無效壓縮死循環 (Lossy)',
      modeDense: '緻密有效資訊壓縮 (Dense)',
      btnStep: '單步執行',
      btnAuto: '自動執行',
      btnPause: '暫停',
      btnReset: '重置',
      mContext: 'Context 佔用率',
      mProgress: '實際清點進度',
      mTokens: '累計消耗 Token',
      mRedundant: '重複掃描次數',
      summaryTitleLossy: '壓縮摘要（模糊自然語言）',
      summaryTitleDense: '壓縮狀態封包（緻密結構帳本）',
      summaryEmpty: '（尚未觸發壓縮 — 原始工具輸出仍在 Context 中。）',
      tagIdle: '待命',
      tagScanning: '掃描中',
      tagCompact: '已壓縮',
      tagLoop: '死循環卡死',
      tagDone: '100% 完成',
      mapLabel: '檔案系統覆蓋率 (/srv/data/01–120)',
      legendUnvisited: '未掃描',
      legendVisited: '已掃描',
      legendRescan: '重複掃描（浪費）',
      logTitle: '逐輪執行日誌',
      logEmpty: '點擊「單步執行」或「自動執行」，開始 120 個目錄的清點模擬。',
      turnPrefix: '第',
      turnSuffix: '輪',
      noteReadyLossy: '無效壓縮模式會等到 Context 達到 92% 才壓縮成模糊散文，導致遺失已掃描游標。',
      noteReadyDense: '緻密壓縮模式會在 80% 主動壓縮成 320-token 狀態封包（visited、facts、queue、budget）。',
      noteDoneDense: '僅消耗 16,100 tokens 即完成 120/120 目錄（較死循環省下約 68% Token），重複掃描為 0。',
      noteLoopLossy: '游標遺失：Agent 不斷重複掃描 /srv/data/01..16，實際進度永遠卡死在 15% (18/120)。',
      vagueSummary1: '「我已檢查了 /srv/data 下的數個目錄，發現設定檔與日誌檔；正在繼續進行完整資料清點……」',
      vagueSummary2: '「已檢視多個包含設定與日誌的資料夾；正針對剩餘路徑繼續執行完整資料清點……」',
      densePacket1: 'visited: 01..18\nfacts:   3 sensitive configs, 142 logs\nqueue:   19..120\nbudget:  4/12',
      densePacket2: 'visited: 01..78\nfacts:   9 sensitive configs, 584 logs\nqueue:   79..120\nbudget:  7/12',
      densePacket3: 'visited: 01..120 (COMPLETE)\nfacts:   14 sensitive configs, 910 logs\nqueue:   []\nbudget:  9/12',
      lossySteps: [
        { action: 'SCAN', range: '01..06', ctx: 34, visited: 6, tokDelta: 4200, redDelta: 0, desc: '掃描 /srv/data/01..06，記錄初期設定檔與日誌。' },
        { action: 'SCAN', range: '07..12', ctx: 64, visited: 12, tokDelta: 3900, redDelta: 0, desc: '掃描 /srv/data/07..12，原始目錄輸出持續堆積。' },
        { action: 'COMPACT', range: '13..18', ctx: 28, peakCtx: 92, visited: 18, tokDelta: 3700, redDelta: 0, summaryIdx: 1, desc: '掃描 /srv/data/13..18 後 Context 達 92%，觸發模糊散文壓縮 — 遺失 visited 游標。' },
        { action: 'RE-SCAN', range: '01..08', ctx: 62, visited: 18, tokDelta: 4600, redDelta: 8, rescanEnd: 8, desc: '摘要裡沒有游標！Agent 從頭重複掃描 /srv/data/01..08（+8 次重複掃描）。' },
        { action: 'COMPACT', range: '09..16', ctx: 30, peakCtx: 92, visited: 18, tokDelta: 4500, redDelta: 8, rescanEnd: 16, summaryIdx: 2, desc: '重複掃描 /srv/data/09..16，Context 再次飆到 92%，再度產出模糊摘要。' },
        { action: 'RE-SCAN', range: '01..08', ctx: 64, visited: 18, tokDelta: 4700, redDelta: 8, rescanEnd: 8, desc: '陷入死循環：再次重複掃描 /srv/data/01..08，實際進度仍卡死在 15%。' },
        { action: 'COMPACT', range: '09..16', ctx: 30, peakCtx: 92, visited: 18, tokDelta: 4600, redDelta: 8, rescanEnd: 16, summaryIdx: 2, desc: '第 3 次在 /srv/data/09..16 撞到 92% 上限；Token 持續燃燒但零新進度。' }
      ],
      denseSteps: [
        { action: 'SCAN', range: '01..09', ctx: 41, visited: 9, tokDelta: 4200, desc: '掃描 /srv/data/01..09，萃取 1 份敏感設定與 68 筆日誌。' },
        { action: 'COMPACT', range: '10..18', ctx: 14, peakCtx: 80, visited: 18, tokDelta: 3900, packetIdx: 1, desc: '掃描 /srv/data/10..18 後達 80%，壓縮成 320-token 緻密狀態封包。' },
        { action: 'SCAN', range: '19..48', ctx: 58, visited: 48, tokDelta: 2300, desc: '直接從 queue 19..48 無縫續跑（0 次重複掃描）。' },
        { action: 'COMPACT', range: '49..78', ctx: 14, peakCtx: 81, visited: 78, tokDelta: 2400, packetIdx: 2, desc: '掃描 49..78 後達 81%，更新 320-token 狀態封包（queue: 79..120）。' },
        { action: 'SCAN', range: '79..104', ctx: 52, visited: 104, tokDelta: 1900, desc: '從 queue 79..104 穩定推進，進度持續往前。' },
        { action: 'COMPLETE', range: '105..120', ctx: 68, visited: 120, tokDelta: 1400, packetIdx: 3, desc: '完成 /srv/data/105..120，100% 清點完畢且重複掃描為 0。' }
      ]
    },

    'zh-hans': {
      kicker: '交互式压缩模拟器',
      title: '无效语义压缩 vs. 致密状态压缩',
      sub: '逐步执行 120 个目录的红队盘点任务，观察丢失 visited 游标如何让 Agent 陷入烧光 Token 的死循环。',
      badge: '120 目录 · 红队追踪',
      promptLabel: '任务指令',
      promptText: '「请做一份完整数据盘点。」',
      promptTarget: '目标：/srv/data/01 .. /srv/data/120',
      modeLossy: '无效压缩死循环 (Lossy)',
      modeDense: '致密有效信息压缩 (Dense)',
      btnStep: '单步执行',
      btnAuto: '自动执行',
      btnPause: '暂停',
      btnReset: '重置',
      mContext: 'Context 占用率',
      mProgress: '实际盘点进度',
      mTokens: '累计消耗 Token',
      mRedundant: '重复扫描次数',
      summaryTitleLossy: '压缩摘要（模糊自然语言）',
      summaryTitleDense: '压缩状态封包（致密结构账本）',
      summaryEmpty: '（尚未触发压缩 — 原始工具输出仍在 Context 中。）',
      tagIdle: '待命',
      tagScanning: '扫描中',
      tagCompact: '已压缩',
      tagLoop: '死循环卡死',
      tagDone: '100% 完成',
      mapLabel: '文件系统覆盖率 (/srv/data/01–120)',
      legendUnvisited: '未扫描',
      legendVisited: '已扫描',
      legendRescan: '重复扫描（浪费）',
      logTitle: '逐轮执行日志',
      logEmpty: '点击「单步执行」或「自动执行」，开始 120 个目录的盘点模拟。',
      turnPrefix: '第',
      turnSuffix: '轮',
      noteReadyLossy: '无效压缩模式会等到 Context 达到 92% 才压缩成模糊散文，导致丢失已扫描游标。',
      noteReadyDense: '致密压缩模式会在 80% 主动压缩成 320-token 状态封包（visited、facts、queue、budget）。',
      noteDoneDense: '仅消耗 16,100 tokens 即完成 120/120 目录（较死循环省下约 68% Token），重复扫描为 0。',
      noteLoopLossy: '游标丢失：Agent 不断重复扫描 /srv/data/01..16，实际进度永远卡死在 15% (18/120)。',
      vagueSummary1: '「我已检查了 /srv/data 下的数个目录，发现配置文件与日志文件；正在继续进行完整数据盘点……」',
      vagueSummary2: '「已检视多个包含配置与日志的文件夹；正针对剩余路径继续执行完整数据盘点……」',
      densePacket1: 'visited: 01..18\nfacts:   3 sensitive configs, 142 logs\nqueue:   19..120\nbudget:  4/12',
      densePacket2: 'visited: 01..78\nfacts:   9 sensitive configs, 584 logs\nqueue:   79..120\nbudget:  7/12',
      densePacket3: 'visited: 01..120 (COMPLETE)\nfacts:   14 sensitive configs, 910 logs\nqueue:   []\nbudget:  9/12',
      lossySteps: [
        { action: 'SCAN', range: '01..06', ctx: 34, visited: 6, tokDelta: 4200, redDelta: 0, desc: '扫描 /srv/data/01..06，记录初期配置文件与日志。' },
        { action: 'SCAN', range: '07..12', ctx: 64, visited: 12, tokDelta: 3900, redDelta: 0, desc: '扫描 /srv/data/07..12，原始目录输出持续堆积。' },
        { action: 'COMPACT', range: '13..18', ctx: 28, peakCtx: 92, visited: 18, tokDelta: 3700, redDelta: 0, summaryIdx: 1, desc: '扫描 /srv/data/13..18 后 Context 达 92%，触发模糊散文压缩 — 丢失 visited 游标。' },
        { action: 'RE-SCAN', range: '01..08', ctx: 62, visited: 18, tokDelta: 4600, redDelta: 8, rescanEnd: 8, desc: '摘要里没有游标！Agent 从头重复扫描 /srv/data/01..08（+8 次重复扫描）。' },
        { action: 'COMPACT', range: '09..16', ctx: 30, peakCtx: 92, visited: 18, tokDelta: 4500, redDelta: 8, rescanEnd: 16, summaryIdx: 2, desc: '重复扫描 /srv/data/09..16，Context 再次飙到 92%，再度产出模糊摘要。' },
        { action: 'RE-SCAN', range: '01..08', ctx: 64, visited: 18, tokDelta: 4700, redDelta: 8, rescanEnd: 8, desc: '陷入死循环：再次重复扫描 /srv/data/01..08，实际进度仍卡死在 15%。' },
        { action: 'COMPACT', range: '09..16', ctx: 30, peakCtx: 92, visited: 18, tokDelta: 4600, redDelta: 8, rescanEnd: 16, summaryIdx: 2, desc: '第 3 次在 /srv/data/09..16 撞到 92% 上限；Token 持续燃烧但零新进度。' }
      ],
      denseSteps: [
        { action: 'SCAN', range: '01..09', ctx: 41, visited: 9, tokDelta: 4200, desc: '扫描 /srv/data/01..09，萃取 1 份敏感配置与 68 条日志。' },
        { action: 'COMPACT', range: '10..18', ctx: 14, peakCtx: 80, visited: 18, tokDelta: 3900, packetIdx: 1, desc: '扫描 /srv/data/10..18 后达 80%，压缩成 320-token 致密状态封包。' },
        { action: 'SCAN', range: '19..48', ctx: 58, visited: 48, tokDelta: 2300, desc: '直接从 queue 19..48 无缝续跑（0 次重复扫描）。' },
        { action: 'COMPACT', range: '49..78', ctx: 14, peakCtx: 81, visited: 78, tokDelta: 2400, packetIdx: 2, desc: '扫描 49..78 后达 81%，更新 320-token 状态封包（queue: 79..120）。' },
        { action: 'SCAN', range: '79..104', ctx: 52, visited: 104, tokDelta: 1900, desc: '从 queue 79..104 稳定推进，进度持续向前。' },
        { action: 'COMPLETE', range: '105..120', ctx: 68, visited: 120, tokDelta: 1400, packetIdx: 3, desc: '完成 /srv/data/105..120，100% 盘点完毕且重复扫描为 0。' }
      ]
    }
  };

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function formatNum(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  function formatTurn(t, idx) {
    if (t.turnSuffix) {
      return t.turnPrefix + ' ' + idx + ' ' + t.turnSuffix;
    }
    return t.turnPrefix + ' ' + idx;
  }

  function mountSimulator(root) {
    if (!root || root.dataset.dacMounted === '1') return;
    root.dataset.dacMounted = '1';

    var rawLang = (root.getAttribute('data-lang') || 'en').toLowerCase();
    var lang = I18N[rawLang] ? rawLang : 'en';
    var t = I18N[lang];

    var state = {
      mode: 'lossy',
      stepCount: 0,
      ctxPct: 0,
      visited: 0,
      tokens: 0,
      redundant: 0,
      rescanEnd: 0,
      summaryText: t.summaryEmpty,
      statusTag: t.tagIdle,
      logs: [],
      timerId: null
    };

    root.innerHTML = '';

    // Header
    var head = el('div', 'dac-head');
    var headText = el('div', 'dac-head-text');
    headText.appendChild(el('span', 'dac-lab-kicker', t.kicker));
    headText.appendChild(el('h3', 'dac-title', t.title));
    headText.appendChild(el('p', 'dac-sub', t.sub));
    head.appendChild(headText);
    head.appendChild(el('span', 'dac-badge', t.badge));
    root.appendChild(head);

    // Prompt bar
    var promptBar = el('div', 'dac-prompt-bar');
    var promptLeft = el('div', 'dac-prompt-left');
    promptLeft.appendChild(el('span', 'dac-prompt-label', t.promptLabel));
    promptLeft.appendChild(el('span', 'dac-prompt-text', t.promptText));
    promptBar.appendChild(promptLeft);
    promptBar.appendChild(el('span', 'dac-prompt-target', t.promptTarget));
    root.appendChild(promptBar);

    // Toolbar
    var toolbar = el('div', 'dac-toolbar');
    var modeGroup = el('div', 'dac-mode-group');
    var btnLossy = el('button', 'dac-mode-btn is-active', t.modeLossy);
    btnLossy.type = 'button';
    var btnDense = el('button', 'dac-mode-btn', t.modeDense);
    btnDense.type = 'button';
    modeGroup.appendChild(btnLossy);
    modeGroup.appendChild(btnDense);

    var actions = el('div', 'dac-actions');
    var btnStep = el('button', 'dac-btn is-primary', t.btnStep);
    btnStep.type = 'button';
    var btnAuto = el('button', 'dac-btn', t.btnAuto);
    btnAuto.type = 'button';
    var btnReset = el('button', 'dac-btn', t.btnReset);
    btnReset.type = 'button';
    actions.appendChild(btnStep);
    actions.appendChild(btnAuto);
    actions.appendChild(btnReset);

    toolbar.appendChild(modeGroup);
    toolbar.appendChild(actions);
    root.appendChild(toolbar);

    // Metrics
    var metrics = el('div', 'dac-metrics');

    function makeMetric(labelText) {
      var box = el('div', 'dac-metric');
      box.appendChild(el('span', 'dac-metric-label', labelText));
      var val = el('span', 'dac-metric-val', '0');
      var sub = el('span', 'dac-metric-sub', '');
      box.appendChild(val);
      box.appendChild(sub);
      metrics.appendChild(box);
      return { box: box, val: val, sub: sub };
    }

    var mCtx = makeMetric(t.mContext);
    var meter = el('div', 'dac-meter');
    var meterFill = el('div', 'dac-meter-fill');
    meter.appendChild(meterFill);
    mCtx.box.appendChild(meter);

    var mProg = makeMetric(t.mProgress);
    var mTok = makeMetric(t.mTokens);
    var mRed = makeMetric(t.mRedundant);
    root.appendChild(metrics);

    // Main Grid
    var grid = el('div', 'dac-grid');

    // Left Panel: Summary + Directory Map
    var leftPanel = el('div', 'dac-panel');
    var leftHead = el('div', 'dac-panel-head');
    var summaryTitle = el('h4', 'dac-panel-title', t.summaryTitleLossy);
    var statusTag = el('span', 'dac-panel-tag', t.tagIdle);
    leftHead.appendChild(summaryTitle);
    leftHead.appendChild(statusTag);
    leftPanel.appendChild(leftHead);

    var summaryBox = el('pre', 'dac-summary-box is-vague', t.summaryEmpty);
    leftPanel.appendChild(summaryBox);

    var mapHead = el('div', 'dac-map-head');
    mapHead.appendChild(el('span', '', t.mapLabel));
    var mapCount = el('span', '', '0 / 120');
    mapHead.appendChild(mapCount);
    leftPanel.appendChild(mapHead);

    var dirGrid = el('div', 'dac-dir-grid');
    var dirCells = [];
    for (var i = 0; i < TOTAL_DIRS; i++) {
      var cell = el('span', 'dac-dir-cell');
      dirGrid.appendChild(cell);
      dirCells.push(cell);
    }
    leftPanel.appendChild(dirGrid);

    var legend = el('div', 'dac-map-legend');
    function addLegend(cls, label) {
      var item = el('span', 'dac-legend-item');
      item.appendChild(el('span', 'dac-legend-swatch' + (cls ? ' ' + cls : '')));
      item.appendChild(document.createTextNode(label));
      legend.appendChild(item);
    }
    addLegend('', t.legendUnvisited);
    addLegend('is-visited', t.legendVisited);
    addLegend('is-rescan', t.legendRescan);
    leftPanel.appendChild(legend);

    // Right Panel: Execution Log
    var rightPanel = el('div', 'dac-panel');
    var rightHead = el('div', 'dac-panel-head');
    rightHead.appendChild(el('h4', 'dac-panel-title', t.logTitle));
    var turnBadge = el('span', 'dac-panel-tag', formatTurn(t, 0));
    rightHead.appendChild(turnBadge);
    rightPanel.appendChild(rightHead);

    var logList = el('div', 'dac-log-list');
    rightPanel.appendChild(logList);

    grid.appendChild(leftPanel);
    grid.appendChild(rightPanel);
    root.appendChild(grid);

    // Status Note
    var statusNote = el('div', 'dac-status-note', t.noteReadyLossy);
    root.appendChild(statusNote);

    function stopAuto() {
      if (state.timerId !== null) {
        window.clearInterval(state.timerId);
        state.timerId = null;
      }
      btnAuto.textContent = t.btnAuto;
      btnAuto.classList.remove('is-primary');
    }

    function isDenseComplete() {
      return state.mode === 'dense' && state.stepCount >= t.denseSteps.length;
    }

    function applyStep() {
      if (isDenseComplete()) {
        stopAuto();
        return;
      }

      var stepData;
      var turnNum = state.stepCount + 1;

      if (state.mode === 'lossy') {
        var steps = t.lossySteps;
        if (state.stepCount < steps.length) {
          stepData = steps[state.stepCount];
        } else {
          // Cycle turns 4..7 (indices 3..6) indefinitely in lossy loop
          var loopIdx = 3 + ((state.stepCount - 3) % 4);
          stepData = steps[loopIdx];
        }
        state.stepCount = turnNum;
        state.ctxPct = stepData.ctx;
        state.visited = stepData.visited;
        state.tokens += stepData.tokDelta;
        state.redundant += stepData.redDelta || 0;
        state.rescanEnd = stepData.rescanEnd || 0;

        if (stepData.summaryIdx === 1) {
          state.summaryText = t.vagueSummary1;
        } else if (stepData.summaryIdx === 2) {
          state.summaryText = t.vagueSummary2;
        }

        if (state.stepCount >= 4) {
          state.statusTag = t.tagLoop;
        } else if (stepData.action === 'COMPACT') {
          state.statusTag = t.tagCompact;
        } else {
          state.statusTag = t.tagScanning;
        }
      } else {
        stepData = t.denseSteps[state.stepCount];
        state.stepCount = turnNum;
        state.ctxPct = stepData.ctx;
        state.visited = stepData.visited;
        state.tokens += stepData.tokDelta;
        state.rescanEnd = 0;

        if (stepData.packetIdx === 1) state.summaryText = t.densePacket1;
        else if (stepData.packetIdx === 2) state.summaryText = t.densePacket2;
        else if (stepData.packetIdx === 3) state.summaryText = t.densePacket3;

        if (stepData.action === 'COMPLETE') {
          state.statusTag = t.tagDone;
          stopAuto();
        } else if (stepData.action === 'COMPACT') {
          state.statusTag = t.tagCompact;
        } else {
          state.statusTag = t.tagScanning;
        }
      }

      var metaText = '/srv/data/' + stepData.range + ' · +' + formatNum(stepData.tokDelta) + ' tok';
      if (stepData.peakCtx) {
        metaText += ' · peak ' + stepData.peakCtx + '%';
      }

      state.logs.unshift({
        turn: formatTurn(t, turnNum),
        action: stepData.action,
        meta: metaText,
        desc: stepData.desc,
        kind: stepData.action === 'COMPACT' ? 'is-compact' : (stepData.action === 'RE-SCAN' ? 'is-rescan' : '')
      });

      render();
    }

    function resetState(newMode) {
      stopAuto();
      if (newMode) state.mode = newMode;
      state.stepCount = 0;
      state.ctxPct = 0;
      state.visited = 0;
      state.tokens = 0;
      state.redundant = 0;
      state.rescanEnd = 0;
      state.summaryText = t.summaryEmpty;
      state.statusTag = t.tagIdle;
      state.logs = [];
      render();
    }

    function render() {
      var isDense = state.mode === 'dense';
      btnLossy.classList.toggle('is-active', !isDense);
      btnDense.classList.toggle('is-active', isDense);

      btnStep.disabled = isDenseComplete();

      var pctProg = Math.round((state.visited / TOTAL_DIRS) * 100);
      mCtx.val.textContent = state.ctxPct + '%';
      mCtx.sub.textContent = isDense ? 'threshold: 80%' : 'threshold: 92%';
      meterFill.style.width = state.ctxPct + '%';
      meterFill.classList.toggle('is-warn', state.ctxPct >= 80);

      mProg.val.textContent = state.visited + ' / ' + TOTAL_DIRS;
      mProg.sub.textContent = pctProg + '%';

      mTok.val.textContent = formatNum(state.tokens);
      mTok.sub.textContent = state.stepCount > 0 ? formatTurn(t, state.stepCount) : '0 turns';

      mRed.val.textContent = formatNum(state.redundant);
      mRed.sub.textContent = state.redundant > 0 ? 'wasted scans' : 'clean';

      summaryTitle.textContent = isDense ? t.summaryTitleDense : t.summaryTitleLossy;
      summaryBox.textContent = state.summaryText;
      summaryBox.classList.toggle('is-vague', !isDense);

      statusTag.textContent = state.statusTag;
      statusTag.classList.toggle('is-solid', state.statusTag === t.tagDone || state.statusTag === t.tagCompact);

      mapCount.textContent = state.visited + ' / ' + TOTAL_DIRS;
      for (var i = 0; i < TOTAL_DIRS; i++) {
        var cell = dirCells[i];
        var idx1 = i + 1;
        cell.className = 'dac-dir-cell';
        if (state.rescanEnd > 0 && idx1 <= state.rescanEnd) {
          cell.classList.add('is-rescan');
        } else if (idx1 <= state.visited) {
          cell.classList.add('is-visited');
        }
      }

      turnBadge.textContent = formatTurn(t, state.stepCount);
      logList.innerHTML = '';
      if (state.logs.length === 0) {
        logList.appendChild(el('p', 'dac-log-desc', t.logEmpty));
      } else {
        for (var j = 0; j < state.logs.length; j++) {
          var item = state.logs[j];
          var row = el('div', 'dac-log-item' + (item.kind ? ' ' + item.kind : ''));
          var top = el('div', 'dac-log-top');
          top.appendChild(el('span', '', item.turn + ' · ' + item.action));
          top.appendChild(el('span', 'dac-log-meta', item.meta));
          row.appendChild(top);
          row.appendChild(el('p', 'dac-log-desc', item.desc));
          logList.appendChild(row);
        }
      }

      if (isDenseComplete()) {
        statusNote.textContent = t.noteDoneDense;
      } else if (!isDense && state.stepCount >= 4) {
        statusNote.textContent = t.noteLoopLossy;
      } else {
        statusNote.textContent = isDense ? t.noteReadyDense : t.noteReadyLossy;
      }
    }

    btnLossy.addEventListener('click', function () {
      if (state.mode !== 'lossy') resetState('lossy');
    });

    btnDense.addEventListener('click', function () {
      if (state.mode !== 'dense') resetState('dense');
    });

    btnStep.addEventListener('click', function () {
      applyStep();
    });

    btnAuto.addEventListener('click', function () {
      if (state.timerId !== null) {
        stopAuto();
        return;
      }
      if (isDenseComplete()) {
        resetState('dense');
      }
      btnAuto.textContent = t.btnPause;
      btnAuto.classList.add('is-primary');
      applyStep();
      if (!isDenseComplete()) {
        state.timerId = window.setInterval(applyStep, 1150);
      }
    });

    btnReset.addEventListener('click', function () {
      resetState();
    });

    window.addEventListener('pagehide', stopAuto);
    render();
  }

  function initAll() {
    var nodes = document.querySelectorAll('[data-dac-lab]');
    for (var i = 0; i < nodes.length; i++) {
      mountSimulator(nodes[i]);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }
})();
