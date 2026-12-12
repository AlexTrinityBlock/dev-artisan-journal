(function () {
  var I18N = {
    en: {
      eyebrow: 'CLOUDFLARE ARTIFACTS // INTERACTIVE SANDBOX',
      title: 'Agent Git-on-Demand & gitty-js Streaming Sandbox',
      subtitle:
        'Explore isolated Durable Object repositories, Web Streams packfile ingestion under the 128 MB DO ceiling, and atomic SQLite staging.',
      modes: {
        shallow: 'Shallow Fork',
        full: 'Full Fork',
        fuse: 'ArtifactFS (FUSE)',
        api: 'Direct API Read'
      },
      actions: {
        createRepo: 'Create Namespace & Repo',
        mintToken: 'Mint Scoped Token',
        runOp: 'Run Agent Operation',
        reset: 'Reset Sandbox'
      },
      kpis: {
        memory: 'DO Memory Usage',
        memorySub: 'Ceiling: 128 MB (Web Streams)',
        latency: 'p50 Latency',
        latencySub: 'Edge-local SQLite read/write',
        billing: 'Billing Ratio',
        billingSub: 'Git ops 1:1 · API reads 100:1 · Token 5:1',
        staging: 'SQLite Staging State',
        stagingSub: 'Atomic ref visibility'
      },
      stagingStates: {
        idle: 'IDLE (ready)',
        hidden: 'HIDDEN (staging)',
        verified: 'VERIFIED (SHA-256)',
        visible: 'VISIBLE (atomic flip)'
      },
      status: {
        unprovisioned: 'No DO repo provisioned',
        provisioned: 'DO Active',
        tokenNone: 'Token: none (unauthenticated)',
        tokenRead: 'Token: read · TTL 300s',
        tokenWrite: 'Token: write · TTL 900s'
      },
      panels: {
        visualizerTitle: 'Commit Tree & gitty-js Stream Visualizer',
        namespaceLabel: 'ISOLATED DO NAMESPACE',
        streamLabel: 'WEB STREAMS PACKFILE PIPELINE',
        tablesLabel: 'DURABLE OBJECT SQLITE TABLES',
        traceTitle: 'Live Execution & API Trace Log',
        traceClear: 'Events'
      },
      tables: {
        raw: 'raw_objects (zstd)',
        commits: 'commit_index',
        trees: 'tree_entries',
        refs: 'refs (atomic)'
      },
      chunks: ['Header + Delta', 'Tree Objects', 'Blob Chunks', 'Pack Trailer'],
      nodes: {
        base: 'c0a1b2f · root tree (142 files)',
        feat: 'd4e5f6a · agent/patch-01',
        fork: 'f9e8d7c · shallow-fork (depth=1)',
        lazy: 'lazy-hydrate: 3/142 blobs'
      },
      logs: {
        init: 'Sandbox initialized. Create a Durable Object namespace & repo to begin.',
        repoCreated: 'Provisioned isolated DO repo: agents/session-042 (SQLite schema v3 ready).',
        autoProvision: 'Auto-provisioned isolated DO repo: agents/session-042.',
        tokenMintedRead: 'Minted scoped token [scope=read, ttl=300s, id=art_ro_8f3a].',
        tokenMintedWrite: 'Minted scoped token [scope=write, ttl=900s, id=art_rw_4c91].',
        shallowStart: 'Streaming depth=1 tree via gitty-js Web Streams (max buffer 18.4 MB)...',
        shallowDone: 'Shallow fork committed: 1 commit tree materialized, ref flipped VISIBLE.',
        fullStart: 'Streaming full packfile chunks through gitty-js -> HIDDEN SQLite staging...',
        fullDone: 'Full packfile verified (34.2 MB peak < 128 MB). Atomic flip -> VISIBLE.',
        fuseStart: 'Mounting ArtifactFS (FUSE) over tree index; deferring cold blob fetches...',
        fuseDone: 'Lazy hydration complete: 3 accessed blobs fetched (14.1 MB RAM, 139 deferred).',
        apiStart: 'Executing ctx.artifacts.readFile() & readTree() against DO SQLite index...',
        apiDone: 'Direct SQLite API read served in ~42 ms p50 (100:1 read billing ratio).',
        reset: 'Sandbox state cleared. DO memory released.'
      }
    },
    'zh-hant': {
      eyebrow: 'CLOUDFLARE ARTIFACTS // 互動沙盒',
      title: 'Agent 按需 Git 與 gitty-js 串流沙盒',
      subtitle:
        '模擬隔離的 Durable Object 儲存庫、在 128 MB 記憶體上限內透過 Web Streams 串流攝取 packfile，以及 SQLite 原子切換機制。',
      modes: {
        shallow: '淺層分支 (Shallow Fork)',
        full: '完整分支 (Full Fork)',
        fuse: 'ArtifactFS (FUSE)',
        api: '直接 API 讀取'
      },
      actions: {
        createRepo: '建立 Namespace 與 Repo',
        mintToken: '簽發權限 Token',
        runOp: '執行 Agent 操作',
        reset: '重設沙盒'
      },
      kpis: {
        memory: 'DO 記憶體用量',
        memorySub: '上限：128 MB（Web Streams 分塊）',
        latency: 'p50 延遲',
        latencySub: '邊緣本地 SQLite 讀寫',
        billing: '計費比例',
        billingSub: 'Git 操作 1:1 · API 讀取 100:1 · Token 5:1',
        staging: 'SQLite 暫存狀態',
        stagingSub: '原子級 ref 可見性切換'
      },
      stagingStates: {
        idle: 'IDLE（待機）',
        hidden: 'HIDDEN（暫存寫入中）',
        verified: 'VERIFIED（雜湊校驗）',
        visible: 'VISIBLE（原子切換完成）'
      },
      status: {
        unprovisioned: '尚未建立 DO 儲存庫',
        provisioned: 'DO 運行中',
        tokenNone: 'Token：無（未驗證）',
        tokenRead: 'Token：read 唯讀 · TTL 300s',
        tokenWrite: 'Token：write 讀寫 · TTL 900s'
      },
      panels: {
        visualizerTitle: 'Commit 樹與 gitty-js 串流視覺化',
        namespaceLabel: '隔離 DO 命名空間',
        streamLabel: 'WEB STREAMS PACKFILE 管線',
        tablesLabel: 'DURABLE OBJECT SQLITE 資料表',
        traceTitle: '即時執行與 API 追蹤日誌',
        traceClear: '事件數'
      },
      tables: {
        raw: 'raw_objects (zstd)',
        commits: 'commit_index',
        trees: 'tree_entries',
        refs: 'refs (原子切換)'
      },
      chunks: ['標頭 + Delta', 'Tree 物件', 'Blob 分塊', 'Pack 校驗尾'],
      nodes: {
        base: 'c0a1b2f · 根目錄樹 (142 檔案)',
        feat: 'd4e5f6a · agent/patch-01',
        fork: 'f9e8d7c · shallow-fork (depth=1)',
        lazy: '延遲載入：僅擷取 3/142 blobs'
      },
      logs: {
        init: '沙盒已初始化。請先建立 Durable Object 命名空間與儲存庫。',
        repoCreated: '已建立隔離 DO 儲存庫：agents/session-042（SQLite schema v3 就緒）。',
        autoProvision: '已自動建立隔離 DO 儲存庫：agents/session-042。',
        tokenMintedRead: '已簽發限權 Token [scope=read, ttl=300s, id=art_ro_8f3a]。',
        tokenMintedWrite: '已簽發限權 Token [scope=write, ttl=900s, id=art_rw_4c91]。',
        shallowStart: '透過 gitty-js Web Streams 串流 depth=1 樹狀結構（峰值緩衝 18.4 MB）...',
        shallowDone: 'Shallow fork 完成：已實體化 1 個 commit tree，ref 原子切換為 VISIBLE。',
        fullStart: '透過 gitty-js 串流完整 packfile 分塊至 HIDDEN SQLite 暫存區...',
        fullDone: '完整 packfile 校驗通過（峰值 34.2 MB < 128 MB 上限），原子切換為 VISIBLE。',
        fuseStart: '掛載 ArtifactFS (FUSE) 樹狀索引，延遲冷門 blob 擷取...',
        fuseDone: '延遲載入完成：僅擷取 3 個存取的 blob（14.1 MB RAM，其餘 139 個延遲）。',
        apiStart: '針對 DO SQLite 索引執行 ctx.artifacts.readFile() 與 readTree()...',
        apiDone: '直接 SQLite API 讀取完成，p50 延遲 ~42 ms（100:1 讀取計費比例）。',
        reset: '沙盒狀態已重設，DO 記憶體已釋放。'
      }
    },
    'zh-hans': {
      eyebrow: 'CLOUDFLARE ARTIFACTS // 交互沙盒',
      title: 'Agent 按需 Git 与 gitty-js 流式沙盒',
      subtitle:
        '模拟隔离的 Durable Object 仓库、在 128 MB 内存上限内通过 Web Streams 流式摄取 packfile，以及 SQLite 原子切换机制。',
      modes: {
        shallow: '浅层分支 (Shallow Fork)',
        full: '完整分支 (Full Fork)',
        fuse: 'ArtifactFS (FUSE)',
        api: '直接 API 读取'
      },
      actions: {
        createRepo: '创建 Namespace 与 Repo',
        mintToken: '签发权限 Token',
        runOp: '执行 Agent 操作',
        reset: '重置沙盒'
      },
      kpis: {
        memory: 'DO 内存用量',
        memorySub: '上限：128 MB（Web Streams 分块）',
        latency: 'p50 延迟',
        latencySub: '边缘本地 SQLite 读写',
        billing: '计费比例',
        billingSub: 'Git 操作 1:1 · API 读取 100:1 · Token 5:1',
        staging: 'SQLite 暂存状态',
        stagingSub: '原子级 ref 可见性切换'
      },
      stagingStates: {
        idle: 'IDLE（待机）',
        hidden: 'HIDDEN（暂存写入中）',
        verified: 'VERIFIED（哈希校验）',
        visible: 'VISIBLE（原子切换完成）'
      },
      status: {
        unprovisioned: '尚未创建 DO 仓库',
        provisioned: 'DO 运行中',
        tokenNone: 'Token：无（未认证）',
        tokenRead: 'Token：read 只读 · TTL 300s',
        tokenWrite: 'Token：write 读写 · TTL 900s'
      },
      panels: {
        visualizerTitle: 'Commit 树与 gitty-js 流式可视化',
        namespaceLabel: '隔离 DO 命名空间',
        streamLabel: 'WEB STREAMS PACKFILE 管线',
        tablesLabel: 'DURABLE OBJECT SQLITE 数据表',
        traceTitle: '实时执行与 API 追踪日志',
        traceClear: '事件数'
      },
      tables: {
        raw: 'raw_objects (zstd)',
        commits: 'commit_index',
        trees: 'tree_entries',
        refs: 'refs (原子切换)'
      },
      chunks: ['头部 + Delta', 'Tree 对象', 'Blob 分块', 'Pack 校验尾'],
      nodes: {
        base: 'c0a1b2f · 根目录树 (142 文件)',
        feat: 'd4e5f6a · agent/patch-01',
        fork: 'f9e8d7c · shallow-fork (depth=1)',
        lazy: '按需加载：仅拉取 3/142 blobs'
      },
      logs: {
        init: '沙盒已初始化。请先创建 Durable Object 命名空间与仓库。',
        repoCreated: '已创建隔离 DO 仓库：agents/session-042（SQLite schema v3 就绪）。',
        autoProvision: '已自动创建隔离 DO 仓库：agents/session-042。',
        tokenMintedRead: '已签发限权 Token [scope=read, ttl=300s, id=art_ro_8f3a]。',
        tokenMintedWrite: '已签发限权 Token [scope=write, ttl=900s, id=art_rw_4c91]。',
        shallowStart: '通过 gitty-js Web Streams 流式传输 depth=1 树结构（峰值缓冲 18.4 MB）...',
        shallowDone: 'Shallow fork 完成：已物化 1 个 commit tree，ref 原子切换为 VISIBLE。',
        fullStart: '通过 gitty-js 流式传输完整 packfile 分块至 HIDDEN SQLite 暂存区...',
        fullDone: '完整 packfile 校验通过（峰值 34.2 MB < 128 MB 上限），原子切换为 VISIBLE。',
        fuseStart: '挂载 ArtifactFS (FUSE) 树索引，延迟冷门 blob 拉取...',
        fuseDone: '按需加载完成：仅拉取 3 个访问的 blob（14.1 MB RAM，其余 139 个延迟）。',
        apiStart: '针对 DO SQLite 索引执行 ctx.artifacts.readFile() 与 readTree()...',
        apiDone: '直接 SQLite API 读取完成，p50 延迟 ~42 ms（100:1 读取计费比例）。',
        reset: '沙盒状态已重置，DO 内存已释放。'
      }
    }
  };

  var MODE_CONFIG = {
    shallow: {
      mem: '18.4 MB',
      memPct: 14,
      latency: '~65 ms',
      billing: '1:1',
      endpoint: 'POST /artifacts/namespaces/agents/repos/session-042/shallow-fork',
      payload: '{"depth":1,"ref":"refs/heads/main"}'
    },
    full: {
      mem: '34.2 MB',
      memPct: 27,
      latency: '~180 ms',
      billing: '1:1',
      endpoint: 'POST /artifacts/namespaces/agents/repos/session-042/git-receive-pack',
      payload: 'stream(packfile.zst -> gitty-js)'
    },
    fuse: {
      mem: '14.1 MB',
      memPct: 11,
      latency: '~52 ms',
      billing: '100:1',
      endpoint: 'artifact-fs mount agents/session-042 --lazy-blobs',
      payload: 'FUSE read(/src/index.ts) -> hydrate(3/142)'
    },
    api: {
      mem: '11.8 MB',
      memPct: 9,
      latency: '~42 ms',
      billing: '100:1',
      endpoint: 'ctx.artifacts.readFile("agents/session-042", "src/agent.ts")',
      payload: 'SQLite index lookup (zero git spawn)'
    }
  };

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatTime() {
    var d = new Date();
    var h = String(d.getHours()).padStart(2, '0');
    var m = String(d.getMinutes()).padStart(2, '0');
    var s = String(d.getSeconds()).padStart(2, '0');
    return h + ':' + m + ':' + s;
  }

  function mountDemo(root) {
    if (!root || root.dataset.cfaMounted === '1') return;
    root.dataset.cfaMounted = '1';

    var rawLang = (root.getAttribute('data-lang') || 'en').toLowerCase();
    var lang = I18N[rawLang] ? rawLang : 'en';
    var t = I18N[lang];

    var state = {
      mode: 'shallow',
      repoCreated: false,
      repoSeq: 42,
      tokenScope: 'none', // 'none' | 'read' | 'write'
      staging: 'idle', // 'idle' | 'hidden' | 'verified' | 'visible'
      memText: '6.2 MB',
      memPct: 5,
      latencyText: '—',
      billingText: '—',
      activeChunks: 0,
      running: false,
      timers: [],
      logs: []
    };

    function clearTimers() {
      for (var i = 0; i < state.timers.length; i++) {
        clearTimeout(state.timers[i]);
      }
      state.timers = [];
    }

    function addLog(method, message) {
      state.logs.unshift({
        time: formatTime(),
        method: method,
        message: message
      });
      if (state.logs.length > 14) {
        state.logs.length = 14;
      }
    }

    function currentRepoName() {
      return 'agents/session-0' + state.repoSeq;
    }

    addLog('INIT', t.logs.init);

    function render() {
      var modeKeys = ['shallow', 'full', 'fuse', 'api'];
      var tabsHtml = modeKeys
        .map(function (k) {
          var active = state.mode === k ? ' is-active' : '';
          return (
            '<button type="button" class="cfa-tab' +
            active +
            '" data-cfa-mode="' +
            k +
            '">' +
            escapeHtml(t.modes[k]) +
            '</button>'
          );
        })
        .join('');

      var repoBadge = state.repoCreated
        ? t.status.provisioned + ': ' + currentRepoName()
        : t.status.unprovisioned;

      var tokenBadge =
        state.tokenScope === 'write'
          ? t.status.tokenWrite
          : state.tokenScope === 'read'
          ? t.status.tokenRead
          : t.status.tokenNone;

      var stagingLabel = t.stagingStates[state.staging] || state.staging;
      var stagingClass = 'cfa-stage-' + state.staging;

      var chunksHtml = t.chunks
        .map(function (label, idx) {
          var isDone = idx < state.activeChunks;
          var isActive = state.running && idx === state.activeChunks;
          var cls = 'cfa-chunk' + (isDone ? ' is-done' : '') + (isActive ? ' is-active' : '');
          return (
            '<div class="' +
            cls +
            '"><span class="cfa-chunk-idx">0' +
            (idx + 1) +
            '</span><span class="cfa-chunk-lbl">' +
            escapeHtml(label) +
            '</span></div>'
          );
        })
        .join('');

      var tables = [
        { key: 'raw', rows: state.repoCreated ? (state.staging === 'visible' ? '142 objs' : '0 objs') : '—' },
        { key: 'commits', rows: state.repoCreated ? (state.mode === 'shallow' ? '1 row' : '18 rows') : '—' },
        { key: 'trees', rows: state.repoCreated ? '24 rows' : '—' },
        { key: 'refs', rows: state.repoCreated ? state.staging.toUpperCase() : '—' }
      ];

      var tablesHtml = tables
        .map(function (tb) {
          return (
            '<div class="cfa-table-row">' +
            '<span class="cfa-table-name">' +
            escapeHtml(t.tables[tb.key]) +
            '</span>' +
            '<span class="cfa-table-meta">' +
            escapeHtml(tb.rows) +
            '</span>' +
            '</div>'
          );
        })
        .join('');

      var treeNodes = [];
      if (!state.repoCreated) {
        treeNodes.push({ sha: 'empty', text: t.status.unprovisioned, muted: true });
      } else {
        treeNodes.push({ sha: 'main', text: t.nodes.base, muted: false });
        if (state.mode === 'shallow') {
          treeNodes.push({ sha: 'fork', text: t.nodes.fork, muted: state.staging !== 'visible' });
        } else if (state.mode === 'full') {
          treeNodes.push({ sha: 'head', text: t.nodes.feat, muted: state.staging !== 'visible' });
        } else if (state.mode === 'fuse') {
          treeNodes.push({ sha: 'fuse', text: t.nodes.lazy, muted: state.staging !== 'visible' });
        } else {
          treeNodes.push({ sha: 'sql', text: 'ctx.artifacts.readFile() · index hit', muted: state.staging !== 'visible' });
        }
      }

      var treeHtml = treeNodes
        .map(function (n) {
          return (
            '<div class="cfa-tree-node' +
            (n.muted ? ' is-muted' : '') +
            '">' +
            '<span class="cfa-tree-badge">' +
            escapeHtml(n.sha) +
            '</span>' +
            '<span class="cfa-tree-text">' +
            escapeHtml(n.text) +
            '</span>' +
            '</div>'
          );
        })
        .join('');

      var logsHtml = state.logs
        .map(function (entry) {
          return (
            '<li class="cfa-log-item">' +
            '<div class="cfa-log-head">' +
            '<span class="cfa-log-method">' +
            escapeHtml(entry.method) +
            '</span>' +
            '<span class="cfa-log-time">' +
            escapeHtml(entry.time) +
            '</span>' +
            '</div>' +
            '<div class="cfa-log-msg">' +
            escapeHtml(entry.message) +
            '</div>' +
            '</li>'
          );
        })
        .join('');

      root.innerHTML =
        '<div class="cfa-card">' +
        '  <div class="cfa-header">' +
        '    <div class="cfa-eyebrow">' +
        escapeHtml(t.eyebrow) +
        '</div>' +
        '    <h3 class="cfa-title">' +
        escapeHtml(t.title) +
        '</h3>' +
        '    <p class="cfa-subtitle">' +
        escapeHtml(t.subtitle) +
        '</p>' +
        '  </div>' +
        '  <div class="cfa-status-bar">' +
        '    <span class="cfa-pill' +
        (state.repoCreated ? ' is-on' : '') +
        '">' +
        escapeHtml(repoBadge) +
        '</span>' +
        '    <span class="cfa-pill' +
        (state.tokenScope !== 'none' ? ' is-on' : '') +
        '">' +
        escapeHtml(tokenBadge) +
        '</span>' +
        '  </div>' +
        '  <div class="cfa-tabs" role="tablist">' +
        tabsHtml +
        '</div>' +
        '  <div class="cfa-actions">' +
        '    <button type="button" class="cfa-btn" data-cfa-action="create">' +
        escapeHtml(t.actions.createRepo) +
        '</button>' +
        '    <button type="button" class="cfa-btn" data-cfa-action="token">' +
        escapeHtml(t.actions.mintToken) +
        '</button>' +
        '    <button type="button" class="cfa-btn cfa-btn-primary" data-cfa-action="run"' +
        (state.running ? ' disabled' : '') +
        '>' +
        escapeHtml(t.actions.runOp) +
        '</button>' +
        '    <button type="button" class="cfa-btn cfa-btn-ghost" data-cfa-action="reset">' +
        escapeHtml(t.actions.reset) +
        '</button>' +
        '  </div>' +
        '  <div class="cfa-kpi-grid">' +
        '    <div class="cfa-kpi">' +
        '      <div class="cfa-kpi-label">' +
        escapeHtml(t.kpis.memory) +
        '</div>' +
        '      <div class="cfa-kpi-value">' +
        escapeHtml(state.memText) +
        '</div>' +
        '      <div class="cfa-mem-track"><div class="cfa-mem-fill" style="width:' +
        state.memPct +
        '%"></div></div>' +
        '      <div class="cfa-kpi-sub">' +
        escapeHtml(t.kpis.memorySub) +
        '</div>' +
        '    </div>' +
        '    <div class="cfa-kpi">' +
        '      <div class="cfa-kpi-label">' +
        escapeHtml(t.kpis.latency) +
        '</div>' +
        '      <div class="cfa-kpi-value">' +
        escapeHtml(state.latencyText) +
        '</div>' +
        '      <div class="cfa-kpi-sub">' +
        escapeHtml(t.kpis.latencySub) +
        '</div>' +
        '    </div>' +
        '    <div class="cfa-kpi">' +
        '      <div class="cfa-kpi-label">' +
        escapeHtml(t.kpis.billing) +
        '</div>' +
        '      <div class="cfa-kpi-value">' +
        escapeHtml(state.billingText) +
        '</div>' +
        '      <div class="cfa-kpi-sub">' +
        escapeHtml(t.kpis.billingSub) +
        '</div>' +
        '    </div>' +
        '    <div class="cfa-kpi">' +
        '      <div class="cfa-kpi-label">' +
        escapeHtml(t.kpis.staging) +
        '</div>' +
        '      <div class="cfa-kpi-value cfa-kpi-stage ' +
        stagingClass +
        '">' +
        escapeHtml(stagingLabel) +
        '</div>' +
        '      <div class="cfa-kpi-sub">' +
        escapeHtml(t.kpis.stagingSub) +
        '</div>' +
        '    </div>' +
        '  </div>' +
        '  <div class="cfa-workspace">' +
        '    <div class="cfa-panel">' +
        '      <div class="cfa-panel-head">' +
        escapeHtml(t.panels.visualizerTitle) +
        '</div>' +
        '      <div class="cfa-sub-label">' +
        escapeHtml(t.panels.namespaceLabel) +
        ' · ' +
        escapeHtml(state.repoCreated ? currentRepoName() : 'unassigned') +
        '</div>' +
        '      <div class="cfa-tree-box">' +
        treeHtml +
        '</div>' +
        '      <div class="cfa-sub-label">' +
        escapeHtml(t.panels.streamLabel) +
        '</div>' +
        '      <div class="cfa-chunk-row">' +
        chunksHtml +
        '</div>' +
        '      <div class="cfa-sub-label">' +
        escapeHtml(t.panels.tablesLabel) +
        '</div>' +
        '      <div class="cfa-table-list">' +
        tablesHtml +
        '</div>' +
        '    </div>' +
        '    <div class="cfa-panel">' +
        '      <div class="cfa-panel-head">' +
        '        <span>' +
        escapeHtml(t.panels.traceTitle) +
        '</span>' +
        '        <span class="cfa-log-count">' +
        state.logs.length +
        ' ' +
        escapeHtml(t.panels.traceClear) +
        '</span>' +
        '      </div>' +
        '      <ul class="cfa-log-list">' +
        logsHtml +
        '</ul>' +
        '    </div>' +
        '  </div>' +
        '</div>';
    }

    function handleAction(action) {
      if (action === 'create') {
        clearTimers();
        state.running = false;
        if (state.repoCreated) {
          state.repoSeq += 1;
        }
        state.repoCreated = true;
        state.staging = 'idle';
        state.memText = '8.4 MB';
        state.memPct = 7;
        state.activeChunks = 0;
        addLog('POST /repos', t.logs.repoCreated.replace('session-042', 'session-0' + state.repoSeq));
        render();
        return;
      }

      if (action === 'token') {
        state.tokenScope = state.tokenScope === 'read' ? 'write' : 'read';
        state.billingText = '5:1';
        addLog(
          'POST /tokens',
          state.tokenScope === 'write' ? t.logs.tokenMintedWrite : t.logs.tokenMintedRead
        );
        render();
        return;
      }

      if (action === 'reset') {
        clearTimers();
        state.repoCreated = false;
        state.repoSeq = 42;
        state.tokenScope = 'none';
        state.staging = 'idle';
        state.memText = '6.2 MB';
        state.memPct = 5;
        state.latencyText = '—';
        state.billingText = '—';
        state.activeChunks = 0;
        state.running = false;
        state.logs = [];
        addLog('RESET', t.logs.reset);
        render();
        return;
      }

      if (action === 'run' && !state.running) {
        clearTimers();
        if (!state.repoCreated) {
          state.repoCreated = true;
          addLog('AUTO-INIT', t.logs.autoProvision);
        }
        if (state.tokenScope === 'none') {
          state.tokenScope = state.mode === 'api' || state.mode === 'fuse' ? 'read' : 'write';
          addLog(
            'POST /tokens',
            state.tokenScope === 'write' ? t.logs.tokenMintedWrite : t.logs.tokenMintedRead
          );
        }

        var cfg = MODE_CONFIG[state.mode];
        state.running = true;
        state.staging = 'hidden';
        state.activeChunks = 1;
        state.memText = cfg.mem;
        state.memPct = cfg.memPct;
        state.latencyText = cfg.latency;
        state.billingText = cfg.billing;

        var startMsg =
          state.mode === 'shallow'
            ? t.logs.shallowStart
            : state.mode === 'full'
            ? t.logs.fullStart
            : state.mode === 'fuse'
            ? t.logs.fuseStart
            : t.logs.apiStart;

        var doneMsg =
          state.mode === 'shallow'
            ? t.logs.shallowDone
            : state.mode === 'full'
            ? t.logs.fullDone
            : state.mode === 'fuse'
            ? t.logs.fuseDone
            : t.logs.apiDone;

        addLog(cfg.endpoint.replace('session-042', 'session-0' + state.repoSeq), startMsg);
        render();

        var reduced =
          typeof window.matchMedia === 'function' &&
          window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        if (reduced) {
          state.activeChunks = 4;
          state.staging = 'visible';
          state.running = false;
          addLog('SQLITE COMMIT', doneMsg);
          render();
          return;
        }

        state.timers.push(
          setTimeout(function () {
            state.activeChunks = 2;
            render();
          }, 180)
        );

        state.timers.push(
          setTimeout(function () {
            state.activeChunks = 3;
            state.staging = 'verified';
            render();
          }, 360)
        );

        state.timers.push(
          setTimeout(function () {
            state.activeChunks = 4;
            state.staging = 'visible';
            state.running = false;
            addLog('SQLITE COMMIT', doneMsg);
            render();
          }, 560)
        );
      }
    }

    root.addEventListener('click', function (ev) {
      var tab = ev.target.closest('[data-cfa-mode]');
      if (tab && root.contains(tab)) {
        var nextMode = tab.getAttribute('data-cfa-mode');
        if (MODE_CONFIG[nextMode]) {
          state.mode = nextMode;
          render();
        }
        return;
      }

      var btn = ev.target.closest('[data-cfa-action]');
      if (btn && root.contains(btn)) {
        handleAction(btn.getAttribute('data-cfa-action'));
      }
    });

    render();
  }

  function initAll() {
    var nodes = document.querySelectorAll('[data-cfa-demo]');
    for (var i = 0; i < nodes.length; i++) {
      mountDemo(nodes[i]);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }
  document.addEventListener('astro:page-load', initAll);
})();
