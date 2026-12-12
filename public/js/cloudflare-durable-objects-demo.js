/*
 * Interactive simulator for:
 * "Cloudflare Durable Objects: Actor Routing, In-Thread SQLite & WebSocket Hibernation"
 *
 * Self-initializes on [data-cdo-demo] elements, reading data-lang ("en" | "zh-hant" | "zh-hans").
 * Zero external dependencies.
 */
(() => {
  'use strict';

  const POPS = [
    { code: 'TPE', city: { en: 'Taipei', 'zh-hant': '台北', 'zh-hans': '台北' }, rttMs: 112 },
    { code: 'NRT', city: { en: 'Tokyo', 'zh-hant': '東京', 'zh-hans': '东京' }, rttMs: 96 },
    { code: 'SJC', city: { en: 'San Jose (Primary)', 'zh-hant': '聖荷西 (主實例)', 'zh-hans': '圣何塞 (主实例)' }, rttMs: 4 },
    { code: 'FRA', city: { en: 'Frankfurt', 'zh-hant': '法蘭克福', 'zh-hans': '法兰克福' }, rttMs: 138 },
  ];

  const I18N = {
    en: {
      eyebrow: 'ACTOR RUNTIME // SIMULATOR',
      title: 'Cloudflare Durable Objects: Routing, In-Thread SQLite & Hibernation',
      modeLabel: 'ARCHITECTURE',
      modeDO: 'Durable Object (In-Thread SQLite)',
      modeTrad: 'Traditional App + Remote DB',
      popLabel: 'EDGE POP',
      btnDispatch: 'Dispatch Concurrent Requests (A/B/C)',
      btnHibernateOn: 'Hibernate WebSockets',
      btnHibernateOff: 'Wake WebSockets',
      btnSql: 'Run Synchronous sql.exec()',
      btnReset: 'Reset',
      kpiHopsLbl: 'Network Hops to Storage',
      kpiLatencyLbl: 'Query Latency',
      kpiBillingLbl: 'Duration Billing',
      kpiIsoLbl: 'Isolation Guarantee',
      hopsDO: '0 hops (in-thread)',
      hopsTrad: '2+ hops (TCP/TLS)',
      latDO: '~0.02 ms (L5 cache/SSD)',
      latTrad: '~18.4 ms (remote DB)',
      billDOHib: '0 GB-s (hibernated)',
      billDOAct: '128 MB active (awake)',
      billTrad: 'Active 128 MB wall-clock',
      isoDO: 'Serializable + Output Gate',
      isoTrad: 'Async Interleave Risk',
      leftHeading: 'IN-THREAD SQLITE & OUTPUT GATE QUEUE',
      wsStatusLabel: 'WEBSOCKET HIBERNATION',
      wsHibernated: 'HIBERNATED · 240 SOCKETS · 0 GB-s',
      wsActive: 'ACTIVE · 240 SOCKETS · 128 MB',
      wsTradActive: 'PINNED · 240 SOCKETS · NO HIBERNATION',
      queueLabel: 'ACTOR SERIALIZATION & OUTPUT GATE',
      queueEmpty: 'Idle — click "Dispatch Concurrent Requests (A/B/C)" or "Run Synchronous sql.exec()"',
      tableLabel: 'EMBEDDED SQLITE · TABLE: actor_state',
      tableLabelTrad: 'REMOTE POSTGRES · TABLE: actor_state',
      colId: 'ID',
      colPop: 'POP',
      colOp: 'OP',
      colBal: 'BAL',
      colLsn: 'PITR / LSN',
      rightHeading: 'EXECUTION TRACE & BILLING METER',
      meterLabel: 'WEBSOCKET MESSAGE BILLING RATIO',
      meterNoteDO: '20:1 incoming WS message ratio · 0 GB-s while hibernated',
      meterNoteTrad: '1:1 full wall-clock instance billing · cannot hibernate',
      traceEmpty: 'Trace initialized. Select an Edge PoP or dispatch an operation.',
      gateHolding: 'OUTPUT GATE: HOLDING RESPONSE UNTIL FLUSH',
      gateFlushed: 'OUTPUT GATE: DURABLE FLUSH COMMITTED',
      gateBypassed: 'NO OUTPUT GATE: STALE READ INTERLEAVE',
      statusQueued: 'QUEUED',
      statusRunning: 'IN-THREAD',
      statusCommitted: 'COMMITTED',
      statusRace: 'RACE / STALE',
      logRouteDO: 'idFromName("room:alpha") from {pop} -> single global DO (SJC), {rtt}ms edge-to-actor',
      logRouteTrad: 'Stateless worker at {pop} -> nearest region, remote DB pool over TCP/TLS',
      logDispatchDO: 'Serialized A -> B -> C in single-threaded workerd isolate; Output Gate flushed balance={bal}',
      logDispatchTrad: 'Concurrent A/B/C interleaved across async awaits; lost update! expected={exp}, actual={bal}',
      logSqlDO: 'ctx.storage.sql.exec() sync in 0.02 ms (0 hops); PITR snapshot LSN #{lsn}',
      logSqlTrad: 'await db.query() completed in 18.4 ms (2+ TCP/TLS hops); connection pool wait',
      logHibOn: 'All 240 WebSockets parked in Hibernation API; isolate evicted, billing -> 0 GB-s',
      logHibOff: 'Incoming WS frame woke isolate via webSocketMessage(); 20:1 msg ratio active',
      logHibTrad: 'Traditional runtime cannot hibernate open sockets; 128 MB wall-clock billing continues',
    },
    'zh-hant': {
      eyebrow: 'ACTOR 執行環境 // 互動模擬器',
      title: 'Cloudflare Durable Objects：路由、同執行緒 SQLite 與休眠計費',
      modeLabel: '架構模式',
      modeDO: 'Durable Object (同執行緒 SQLite)',
      modeTrad: '傳統無狀態應用 + 遠端資料庫',
      popLabel: '邊緣節點',
      btnDispatch: '派發併發請求 (A/B/C)',
      btnHibernateOn: '進入 WebSocket 休眠',
      btnHibernateOff: '喚醒 WebSocket',
      btnSql: '執行同步 sql.exec()',
      btnReset: '重置',
      kpiHopsLbl: '儲存網路跳數',
      kpiLatencyLbl: '查詢延遲',
      kpiBillingLbl: '執行時間計費',
      kpiIsoLbl: '隔離性保證',
      hopsDO: '0 跳 (同執行緒)',
      hopsTrad: '2+ 跳 (TCP/TLS)',
      latDO: '~0.02 ms (L5 快取/SSD)',
      latTrad: '~18.4 ms (遠端資料庫)',
      billDOHib: '0 GB-s (休眠中)',
      billDOAct: '128 MB 喚醒計費中',
      billTrad: '持續 128 MB 掛鐘計費',
      isoDO: '可序列化 + Output Gate',
      isoTrad: '非同步交錯競爭風險',
      leftHeading: '同執行緒 SQLite 與 OUTPUT GATE 佇列',
      wsStatusLabel: 'WEBSOCKET 休眠狀態',
      wsHibernated: '已休眠 · 240 連線 · 0 GB-s',
      wsActive: '運行中 · 240 連線 · 128 MB',
      wsTradActive: '常駐記憶體 · 240 連線 · 無法休眠',
      queueLabel: 'ACTOR 序列執行與 OUTPUT GATE',
      queueEmpty: '閒置中 — 點擊「派發併發請求 (A/B/C)」或「執行同步 sql.exec()」',
      tableLabel: '嵌入式 SQLite · 資料表：actor_state',
      tableLabelTrad: '遠端 PostgreSQL · 資料表：actor_state',
      colId: '序號',
      colPop: '節點',
      colOp: '操作',
      colBal: '餘額',
      colLsn: 'PITR / LSN',
      rightHeading: '執行追蹤與計費計量表',
      meterLabel: 'WEBSOCKET 訊息計費折算率',
      meterNoteDO: '20:1 傳入 WS 訊息計費折算 · 休眠期間 0 GB-s',
      meterNoteTrad: '1:1 完整實例掛鐘時間計費 · 無法釋放記憶體',
      traceEmpty: '追蹤器已就緒。請切換邊緣節點或派發操作。',
      gateHolding: 'OUTPUT GATE：暫扣回應直到寫入持久化',
      gateFlushed: 'OUTPUT GATE：持久化完成並釋放回應',
      gateBypassed: '無 OUTPUT GATE：發生過時讀取交錯',
      statusQueued: '排隊中',
      statusRunning: '同執行緒執行',
      statusCommitted: '已提交',
      statusRace: '競爭覆寫',
      logRouteDO: 'idFromName("room:alpha") 由 {pop} 路由至全域單一 DO (SJC)，邊緣到 Actor 延遲 {rtt}ms',
      logRouteTrad: '無狀態 Worker 於 {pop} 就近執行，需透過 TCP/TLS 連線遠端資料庫池',
      logDispatchDO: '單執行緒 workerd 依序序列化 A -> B -> C；Output Gate 確保餘額={bal}',
      logDispatchTrad: '併發請求 A/B/C 於 await 期間交錯！發生遺失更新：預期={exp}，實際={bal}',
      logSqlDO: 'ctx.storage.sql.exec() 同步完成耗時 0.02 ms (0 跳)；PITR 快照 LSN #{lsn}',
      logSqlTrad: 'await db.query() 耗時 18.4 ms (2+ TCP/TLS 跳數)；等待遠端連線池回應',
      logHibOn: '240 個 WebSocket 交由 Hibernation API 託管；Isolate 釋放，計費降為 0 GB-s',
      logHibOff: '傳入 WS 訊框觸發 webSocketMessage() 喚醒；套用 20:1 訊息計費折算',
      logHibTrad: '傳統架構無法休眠長連線；持續產生 128 MB 掛鐘執行時間費用',
    },
    'zh-hans': {
      eyebrow: 'ACTOR 执行环境 // 交互模拟器',
      title: 'Cloudflare Durable Objects：路由、同线程 SQLite 与休眠计费',
      modeLabel: '架构模式',
      modeDO: 'Durable Object (同线程 SQLite)',
      modeTrad: '传统无状态应用 + 远程数据库',
      popLabel: '边缘节点',
      btnDispatch: '派发并发请求 (A/B/C)',
      btnHibernateOn: '进入 WebSocket 休眠',
      btnHibernateOff: '唤醒 WebSocket',
      btnSql: '执行同步 sql.exec()',
      btnReset: '重置',
      kpiHopsLbl: '存储网络跳数',
      kpiLatencyLbl: '查询延迟',
      kpiBillingLbl: '执行时间计费',
      kpiIsoLbl: '隔离性保证',
      hopsDO: '0 跳 (同线程)',
      hopsTrad: '2+ 跳 (TCP/TLS)',
      latDO: '~0.02 ms (L5 缓存/SSD)',
      latTrad: '~18.4 ms (远程数据库)',
      billDOHib: '0 GB-s (休眠中)',
      billDOAct: '128 MB 唤醒计费中',
      billTrad: '持续 128 MB 挂钟计费',
      isoDO: '可序列化 + Output Gate',
      isoTrad: '异步交错竞争风险',
      leftHeading: '同线程 SQLite 与 OUTPUT GATE 队列',
      wsStatusLabel: 'WEBSOCKET 休眠状态',
      wsHibernated: '已休眠 · 240 连接 · 0 GB-s',
      wsActive: '运行中 · 240 连接 · 128 MB',
      wsTradActive: '常驻内存 · 240 连接 · 无法休眠',
      queueLabel: 'ACTOR 串行执行与 OUTPUT GATE',
      queueEmpty: '空闲中 — 点击“派发并发请求 (A/B/C)”或“执行同步 sql.exec()”',
      tableLabel: '嵌入式 SQLite · 数据表：actor_state',
      tableLabelTrad: '远程 PostgreSQL · 数据表：actor_state',
      colId: '序号',
      colPop: '节点',
      colOp: '操作',
      colBal: '余额',
      colLsn: 'PITR / LSN',
      rightHeading: '执行追踪与计费计量表',
      meterLabel: 'WEBSOCKET 消息计费折算率',
      meterNoteDO: '20:1 传入 WS 消息计费折算 · 休眠期间 0 GB-s',
      meterNoteTrad: '1:1 完整实例挂钟时间计费 · 无法释放内存',
      traceEmpty: '追踪器已就绪。请切换边缘节点或派发操作。',
      gateHolding: 'OUTPUT GATE：暂扣响应直至写入持久化',
      gateFlushed: 'OUTPUT GATE：持久化完成并释放响应',
      gateBypassed: '无 OUTPUT GATE：发生过期读取交错',
      statusQueued: '排队中',
      statusRunning: '同线程执行',
      statusCommitted: '已提交',
      statusRace: '竞争覆盖',
      logRouteDO: 'idFromName("room:alpha") 由 {pop} 路由至全局单一 DO (SJC)，边缘到 Actor 延迟 {rtt}ms',
      logRouteTrad: '无状态 Worker 于 {pop} 就近执行，需通过 TCP/TLS 连接远程数据库池',
      logDispatchDO: '单线程 workerd 依次串行化 A -> B -> C；Output Gate 确保余额={bal}',
      logDispatchTrad: '并发请求 A/B/C 于 await 期间交错！发生丢失更新：预期={exp}，实际={bal}',
      logSqlDO: 'ctx.storage.sql.exec() 同步完成耗时 0.02 ms (0 跳)；PITR 快照 LSN #{lsn}',
      logSqlTrad: 'await db.query() 耗时 18.4 ms (2+ TCP/TLS 跳数)；等待远程连接池响应',
      logHibOn: '240 个 WebSocket 交由 Hibernation API 托管；Isolate 释放，计费降至 0 GB-s',
      logHibOff: '传入 WS 帧触发 webSocketMessage() 唤醒；应用 20:1 消息计费折算',
      logHibTrad: '传统架构无法休眠长连接；持续产生 128 MB 挂钟执行时间费用',
    },
  };

  function fmt(tpl, vars) {
    return tpl.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? String(vars[k]) : ''));
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function initDemo(root) {
    if (root.dataset.cdoMounted === '1') return;
    root.dataset.cdoMounted = '1';

    const langAttr = (root.dataset.lang || 'en').toLowerCase();
    const lang = I18N[langAttr] ? langAttr : 'en';
    const t = I18N[lang];

    const state = {
      mode: 'do', // 'do' | 'trad'
      pop: 'TPE',
      hibernated: true,
      balance: 100,
      lsn: 408,
      seq: 1,
      wsRawMsgs: 2000,
      queue: [],
      gateStatus: '',
      rows: [
        { id: 1, pop: 'SJC', op: 'INIT_ACTOR', bal: 100, lsn: 'LSN-408' },
      ],
      logs: [],
      busy: false,
      timers: [],
    };

    function clearTimers() {
      state.timers.forEach((id) => clearTimeout(id));
      state.timers = [];
    }

    function pushLog(tag, text) {
      const now = new Date();
      const ts = [now.getHours(), now.getMinutes(), now.getSeconds()]
        .map((n) => String(n).padStart(2, '0'))
        .join(':');
      state.logs.unshift({ ts, tag, text });
      if (state.logs.length > 14) state.logs.pop();
    }

    function addRow(pop, op, bal, lsnNum) {
      state.seq += 1;
      state.rows.unshift({
        id: state.seq,
        pop,
        op,
        bal,
        lsn: state.mode === 'do' ? `LSN-${lsnNum}` : `TX-${lsnNum}`,
      });
      if (state.rows.length > 6) state.rows.pop();
    }

    // Build DOM skeleton
    root.innerHTML = '';

    const shell = el('div', 'cdo-shell');

    // Header + controls
    const controls = el('div', 'cdo-controls');
    const headRow = el('div', 'cdo-head-row');
    const titleWrap = el('div', 'cdo-title-wrap');
    titleWrap.appendChild(el('div', 'cdo-eyebrow', t.eyebrow));
    titleWrap.appendChild(el('h3', 'cdo-title', t.title));
    headRow.appendChild(titleWrap);

    // Mode segmented toggle
    const modeGroup = el('div', 'cdo-seg-group');
    modeGroup.appendChild(el('span', 'cdo-seg-label', t.modeLabel));
    const modeSeg = el('div', 'cdo-seg');
    const btnModeDO = el('button', 'cdo-seg-btn is-active', t.modeDO);
    btnModeDO.type = 'button';
    const btnModeTrad = el('button', 'cdo-seg-btn', t.modeTrad);
    btnModeTrad.type = 'button';
    modeSeg.appendChild(btnModeDO);
    modeSeg.appendChild(btnModeTrad);
    modeGroup.appendChild(modeSeg);
    headRow.appendChild(modeGroup);
    controls.appendChild(headRow);

    // Action bar: PoP selector + action buttons
    const actionBar = el('div', 'cdo-action-bar');
    const popGroup = el('div', 'cdo-seg-group');
    popGroup.appendChild(el('span', 'cdo-seg-label', t.popLabel));
    const popSeg = el('div', 'cdo-seg');
    const popBtns = {};
    POPS.forEach((p) => {
      const b = el('button', 'cdo-seg-btn', p.code);
      b.type = 'button';
      b.title = p.city[lang];
      if (p.code === state.pop) b.classList.add('is-active');
      b.addEventListener('click', () => {
        if (state.busy) return;
        state.pop = p.code;
        if (state.mode === 'do') {
          pushLog('ROUTE', fmt(t.logRouteDO, { pop: p.code, rtt: p.rttMs }));
        } else {
          pushLog('ROUTE', fmt(t.logRouteTrad, { pop: p.code }));
        }
        render();
      });
      popBtns[p.code] = b;
      popSeg.appendChild(b);
    });
    popGroup.appendChild(popSeg);
    actionBar.appendChild(popGroup);

    const btnGroup = el('div', 'cdo-btn-group');
    const btnDispatch = el('button', 'cdo-btn is-primary', t.btnDispatch);
    btnDispatch.type = 'button';
    const btnHibernate = el('button', 'cdo-btn', t.btnHibernateOff);
    btnHibernate.type = 'button';
    const btnSql = el('button', 'cdo-btn', t.btnSql);
    btnSql.type = 'button';
    const btnReset = el('button', 'cdo-btn', t.btnReset);
    btnReset.type = 'button';

    btnGroup.appendChild(btnDispatch);
    btnGroup.appendChild(btnHibernate);
    btnGroup.appendChild(btnSql);
    btnGroup.appendChild(btnReset);
    actionBar.appendChild(btnGroup);
    controls.appendChild(actionBar);
    shell.appendChild(controls);

    // 4-column KPI readouts
    const readouts = el('div', 'cdo-readouts');
    const kpiNodes = {};
    [
      ['hops', t.kpiHopsLbl],
      ['latency', t.kpiLatencyLbl],
      ['billing', t.kpiBillingLbl],
      ['iso', t.kpiIsoLbl],
    ].forEach(([key, label]) => {
      const card = el('div', 'cdo-kpi');
      card.appendChild(el('div', 'cdo-kpi-lbl', label));
      const val = el('div', 'cdo-kpi-val', '');
      card.appendChild(val);
      kpiNodes[key] = val;
      readouts.appendChild(card);
    });
    shell.appendChild(readouts);

    // Workspace split: Left (SQLite + Queue) | Right (Trace + Billing Meter)
    const workspace = el('div', 'cdo-workspace');

    // Left pane
    const leftPane = el('div', 'cdo-stage');
    const leftHead = el('div', 'cdo-pane-head');
    leftHead.appendChild(el('span', 'cdo-pane-title', t.leftHeading));
    const wsBadge = el('span', 'cdo-badge', '');
    leftHead.appendChild(wsBadge);
    leftPane.appendChild(leftHead);

    // Queue / Output Gate box
    const queueBox = el('div', 'cdo-queue-box');
    const queueHead = el('div', 'cdo-sub-head');
    queueHead.appendChild(el('span', 'cdo-sub-lbl', t.queueLabel));
    const gatePill = el('span', 'cdo-gate-pill', '');
    queueHead.appendChild(gatePill);
    queueBox.appendChild(queueHead);
    const queueList = el('div', 'cdo-queue-list');
    queueBox.appendChild(queueList);
    leftPane.appendChild(queueBox);

    // SQLite table
    const tableBox = el('div', 'cdo-table-box');
    const tableTitle = el('div', 'cdo-sub-lbl', t.tableLabel);
    tableBox.appendChild(tableTitle);
    const table = el('table', 'cdo-table');
    const thead = el('thead');
    const thr = el('tr');
    [t.colId, t.colPop, t.colOp, t.colBal, t.colLsn].forEach((h) => {
      thr.appendChild(el('th', '', h));
    });
    thead.appendChild(thr);
    table.appendChild(thead);
    const tbody = el('tbody');
    table.appendChild(tbody);
    tableBox.appendChild(table);
    leftPane.appendChild(tableBox);
    workspace.appendChild(leftPane);

    // Right pane
    const rightPane = el('div', 'cdo-side');
    const rightHead = el('div', 'cdo-pane-head');
    rightHead.appendChild(el('span', 'cdo-pane-title', t.rightHeading));
    rightPane.appendChild(rightHead);

    // Billing meter
    const meterBox = el('div', 'cdo-meter-box');
    const meterTop = el('div', 'cdo-meter-top');
    meterTop.appendChild(el('span', 'cdo-sub-lbl', t.meterLabel));
    const meterRatioVal = el('span', 'cdo-meter-val', '');
    meterTop.appendChild(meterRatioVal);
    meterBox.appendChild(meterTop);

    const meterBarTrack = el('div', 'cdo-meter-track');
    const meterBarFill = el('div', 'cdo-meter-fill');
    meterBarTrack.appendChild(meterBarFill);
    meterBox.appendChild(meterBarTrack);
    const meterNote = el('div', 'cdo-meter-note', '');
    meterBox.appendChild(meterNote);
    rightPane.appendChild(meterBox);

    // Execution trace log
    const traceBox = el('div', 'cdo-trace-list');
    rightPane.appendChild(traceBox);
    workspace.appendChild(rightPane);

    shell.appendChild(workspace);
    root.appendChild(shell);

    // Event handlers
    btnModeDO.addEventListener('click', () => {
      if (state.busy || state.mode === 'do') return;
      state.mode = 'do';
      state.gateStatus = '';
      state.queue = [];
      pushLog('MODE', fmt(t.logRouteDO, {
        pop: state.pop,
        rtt: POPS.find((p) => p.code === state.pop).rttMs,
      }));
      render();
    });

    btnModeTrad.addEventListener('click', () => {
      if (state.busy || state.mode === 'trad') return;
      state.mode = 'trad';
      state.gateStatus = '';
      state.queue = [];
      pushLog('MODE', fmt(t.logRouteTrad, { pop: state.pop }));
      render();
    });

    btnHibernate.addEventListener('click', () => {
      if (state.busy) return;
      if (state.mode === 'trad') {
        pushLog('BILLING', t.logHibTrad);
        render();
        return;
      }
      state.hibernated = !state.hibernated;
      if (state.hibernated) {
        pushLog('HIBERNATE', t.logHibOn);
      } else {
        state.wsRawMsgs += 20;
        pushLog('WAKE', t.logHibOff);
      }
      render();
    });

    btnSql.addEventListener('click', () => {
      if (state.busy) return;
      state.lsn += 1;
      state.balance += 10;
      if (state.mode === 'do') {
        if (state.hibernated) state.hibernated = false;
        addRow(state.pop, 'sql.exec(+10)', state.balance, state.lsn);
        state.gateStatus = 'flushed';
        pushLog('SQLITE', fmt(t.logSqlDO, { lsn: state.lsn }));
      } else {
        addRow(state.pop, 'await db(+10)', state.balance, state.lsn);
        state.gateStatus = 'bypassed';
        pushLog('REMOTE_DB', t.logSqlTrad);
      }
      render();
    });

    btnDispatch.addEventListener('click', () => {
      if (state.busy) return;
      state.busy = true;
      clearTimers();

      if (state.mode === 'do') {
        if (state.hibernated) state.hibernated = false;
        state.gateStatus = 'holding';
        state.queue = [
          { id: 'REQ-A', delta: '+10', status: 'running' },
          { id: 'REQ-B', delta: '+10', status: 'queued' },
          { id: 'REQ-C', delta: '+10', status: 'queued' },
        ];
        render();

        state.timers.push(setTimeout(() => {
          state.balance += 10;
          state.lsn += 1;
          addRow(state.pop, 'ACTOR_A(+10)', state.balance, state.lsn);
          state.queue[0].status = 'committed';
          state.queue[1].status = 'running';
          render();
        }, 260));

        state.timers.push(setTimeout(() => {
          state.balance += 10;
          state.lsn += 1;
          addRow(state.pop, 'ACTOR_B(+10)', state.balance, state.lsn);
          state.queue[1].status = 'committed';
          state.queue[2].status = 'running';
          render();
        }, 520));

        state.timers.push(setTimeout(() => {
          state.balance += 10;
          state.lsn += 1;
          addRow(state.pop, 'ACTOR_C(+10)', state.balance, state.lsn);
          state.queue[2].status = 'committed';
          state.gateStatus = 'flushed';
          state.busy = false;
          pushLog('SERIALIZED', fmt(t.logDispatchDO, { bal: state.balance }));
          render();
        }, 780));
      } else {
        // Traditional App + Remote DB race simulation
        const expected = state.balance + 30;
        state.gateStatus = 'bypassed';
        state.queue = [
          { id: 'REQ-A', delta: '+10', status: 'running' },
          { id: 'REQ-B', delta: '+10', status: 'running' },
          { id: 'REQ-C', delta: '+10', status: 'running' },
        ];
        render();

        state.timers.push(setTimeout(() => {
          // Interleaved stale read: all three read old balance, only +10 sticks
          state.balance += 10;
          state.lsn += 3;
          addRow(state.pop, 'RACE_A/B/C(+10)', state.balance, state.lsn);
          state.queue.forEach((q) => { q.status = 'race'; });
          state.busy = false;
          pushLog('RACE_COND', fmt(t.logDispatchTrad, { exp: expected, bal: state.balance }));
          render();
        }, 620));
      }
    });

    btnReset.addEventListener('click', () => {
      clearTimers();
      state.busy = false;
      state.balance = 100;
      state.lsn = 408;
      state.seq = 1;
      state.wsRawMsgs = 2000;
      state.hibernated = state.mode === 'do';
      state.queue = [];
      state.gateStatus = '';
      state.rows = [{ id: 1, pop: 'SJC', op: 'INIT_ACTOR', bal: 100, lsn: 'LSN-408' }];
      state.logs = [];
      render();
    });

    function render() {
      const isDO = state.mode === 'do';

      btnModeDO.classList.toggle('is-active', isDO);
      btnModeTrad.classList.toggle('is-active', !isDO);

      Object.keys(popBtns).forEach((code) => {
        popBtns[code].classList.toggle('is-active', code === state.pop);
      });

      btnHibernate.textContent = isDO
        ? (state.hibernated ? t.btnHibernateOff : t.btnHibernateOn)
        : t.btnHibernateOn;

      btnDispatch.disabled = state.busy;
      btnSql.disabled = state.busy;

      // KPI cards
      kpiNodes.hops.textContent = isDO ? t.hopsDO : t.hopsTrad;
      kpiNodes.latency.textContent = isDO ? t.latDO : t.latTrad;
      kpiNodes.billing.textContent = isDO
        ? (state.hibernated ? t.billDOHib : t.billDOAct)
        : t.billTrad;
      kpiNodes.iso.textContent = isDO ? t.isoDO : t.isoTrad;

      // WebSocket badge
      if (!isDO) {
        wsBadge.textContent = t.wsTradActive;
        wsBadge.className = 'cdo-badge is-warn';
      } else if (state.hibernated) {
        wsBadge.textContent = t.wsHibernated;
        wsBadge.className = 'cdo-badge is-hibernated';
      } else {
        wsBadge.textContent = t.wsActive;
        wsBadge.className = 'cdo-badge is-active';
      }

      // Output Gate pill
      if (state.gateStatus === 'holding') {
        gatePill.textContent = t.gateHolding;
        gatePill.className = 'cdo-gate-pill is-holding';
      } else if (state.gateStatus === 'flushed') {
        gatePill.textContent = t.gateFlushed;
        gatePill.className = 'cdo-gate-pill is-flushed';
      } else if (state.gateStatus === 'bypassed') {
        gatePill.textContent = t.gateBypassed;
        gatePill.className = 'cdo-gate-pill is-warn';
      } else {
        gatePill.textContent = '';
        gatePill.className = 'cdo-gate-pill';
      }

      // Queue items
      queueList.innerHTML = '';
      if (state.queue.length === 0) {
        queueList.appendChild(el('div', 'cdo-empty', t.queueEmpty));
      } else {
        state.queue.forEach((item) => {
          const row = el('div', `cdo-q-item is-${item.status}`);
          row.appendChild(el('span', 'cdo-q-id', item.id));
          row.appendChild(el('span', 'cdo-q-delta', item.delta));
          const statusTxt =
            item.status === 'queued' ? t.statusQueued :
            item.status === 'running' ? t.statusRunning :
            item.status === 'committed' ? t.statusCommitted : t.statusRace;
          row.appendChild(el('span', 'cdo-q-status', statusTxt));
          queueList.appendChild(row);
        });
      }

      // Table
      tableTitle.textContent = isDO ? t.tableLabel : t.tableLabelTrad;
      tbody.innerHTML = '';
      state.rows.forEach((r) => {
        const tr = el('tr');
        tr.appendChild(el('td', 'cdo-mono', `#${r.id}`));
        tr.appendChild(el('td', 'cdo-mono', r.pop));
        tr.appendChild(el('td', 'cdo-mono', r.op));
        tr.appendChild(el('td', 'cdo-mono cdo-num', String(r.bal)));
        tr.appendChild(el('td', 'cdo-mono', r.lsn));
        tbody.appendChild(tr);
      });

      // Billing meter
      const billedUnits = isDO ? Math.round(state.wsRawMsgs / 20) : state.wsRawMsgs;
      meterRatioVal.textContent = isDO
        ? `${state.wsRawMsgs} raw -> ${billedUnits} billed (20:1)`
        : `${state.wsRawMsgs} raw -> ${billedUnits} billed (1:1)`;
      meterBarFill.style.width = isDO ? (state.hibernated ? '5%' : '18%') : '100%';
      meterNote.textContent = isDO ? t.meterNoteDO : t.meterNoteTrad;

      // Trace logs
      traceBox.innerHTML = '';
      if (state.logs.length === 0) {
        traceBox.appendChild(el('div', 'cdo-empty', t.traceEmpty));
      } else {
        state.logs.forEach((entry) => {
          const item = el('div', 'cdo-trace-item');
          const meta = el('div', 'cdo-trace-meta');
          meta.appendChild(el('span', 'cdo-trace-tag', entry.tag));
          meta.appendChild(el('span', 'cdo-trace-ts', entry.ts));
          item.appendChild(meta);
          item.appendChild(el('div', 'cdo-trace-msg', entry.text));
          traceBox.appendChild(item);
        });
      }
    }

    pushLog('INIT', fmt(t.logRouteDO, { pop: state.pop, rtt: POPS[0].rttMs }));
    render();
  }

  function boot() {
    document.querySelectorAll('[data-cdo-demo]').forEach(initDemo);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
