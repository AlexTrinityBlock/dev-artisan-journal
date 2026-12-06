(function () {
  function initLowresBenchDemo() {
    var root = document.getElementById('lrb-demo-root');
    if (!root || root.dataset.initialized === '1') return;
    root.dataset.initialized = '1';

    var lang = (root.getAttribute('data-lang') || 'en').toLowerCase();
    if (lang !== 'en' && lang !== 'zh-hant' && lang !== 'zh-hans') {
      lang = 'en';
    }

    var I18N = {
      en: {
        eyebrow: 'INTERACTIVE BENCHMARK EXPLORER',
        title: '521-Query Local Hybrid Retrieval Benchmark & Multi-Account RAM',
        subtitle: 'Toggle RRF vector weights (w=1.0 vs w=0.3), filter encoder tiers, sort by latency/recall/RAM, and model multi-account LSA scaling vs. shared static tables.',
        weightLabel: 'RRF Vector Weight',
        w10: 'w = 1.0 (Production)',
        w03: 'w = 0.3 (Tuned)',
        catLabel: 'Encoder Category',
        catAll: 'All',
        catHash: 'Hash Baselines',
        catLsa: 'LSA (Per-Repo)',
        catStatic: 'Static Models',
        catNeural: 'Neural Encoders',
        sortLabel: 'Sort / Focus Metric',
        sMrr: 'MRR',
        sR10: 'R@10',
        sR20: 'R@20',
        sP95: 'Query p95 (ms)',
        sRam: 'Model RAM (MiB)',
        sTput: 'Throughput (chunks/s)',
        bm25Banner: 'BM25-ONLY BASELINE (521 QUERIES)',
        bm25Metrics: 'R@10: 44.9  ·  R@20: 56.4  ·  MRR: 34.3',
        colModel: 'Model / Stack',
        colRam: 'RAM (MiB)',
        colLat: 'p50 / p95 (ms)',
        colTput: 'Throughput',
        colR10: 'R@10',
        colR20: 'R@20',
        colMrr: 'MRR',
        beatsBm25: 'BEATS BM25',
        notMeasured: '—',
        calcTitle: 'Multi-Account & RAM Scaling Calculator',
        calcSub: 'LSA fits a separate SVD matrix per repo/account and requires full re-embedding on retrain; pre-trained static tables share one read-only matrix across all accounts.',
        accountsLabel: 'Active Accounts / Repos',
        lsaLabel: 'LSA 256d (Per-Repo Fit)',
        lsaNote: 'N × 90.3 MiB + full re-embed on retrain · p95 98 ms',
        staticLabel: 'bekko-static-1024 (Shared)',
        staticNote: 'Fixed 244 MiB shared across all accounts · zero retrain · p95 0.5 ms',
        savingsPrefix: 'At ',
        savingsMid: ' accounts, LSA 256d consumes ',
        savingsOver: ' more RAM than shared bekko-static-1024.',
        savingsUnder: ' (crossover at 3 accounts: 270.9 MiB > 244 MiB).'
      },
      'zh-hant': {
        eyebrow: '互動式基準測試儀表板',
        title: '521 筆查詢本地混合檢索基準與多帳號記憶體試算',
        subtitle: '切換 RRF 向量權重（w=1.0 對比 w=0.3）、篩選編碼器類別、依延遲／召回率／記憶體排序，並試算多帳號下 LSA 與共享靜態詞表的記憶體差距。',
        weightLabel: 'RRF 向量權重',
        w10: 'w = 1.0（線上預設）',
        w03: 'w = 0.3（調優後）',
        catLabel: '編碼器類別',
        catAll: '全部',
        catHash: 'Hash 基準',
        catLsa: 'LSA（單庫擬合）',
        catStatic: '靜態詞表',
        catNeural: '神經編碼器',
        sortLabel: '排序／聚焦指標',
        sMrr: 'MRR',
        sR10: 'R@10',
        sR20: 'R@20',
        sP95: '查詢 p95 (ms)',
        sRam: '模型 RAM (MiB)',
        sTput: '吞吐量 (chunks/s)',
        bm25Banner: '純 BM25 基準線（521 筆查詢）',
        bm25Metrics: 'R@10: 44.9  ·  R@20: 56.4  ·  MRR: 34.3',
        colModel: '模型／方案',
        colRam: 'RAM (MiB)',
        colLat: 'p50 / p95 (ms)',
        colTput: '吞吐量',
        colR10: 'R@10',
        colR20: 'R@20',
        colMrr: 'MRR',
        beatsBm25: '超越 BM25',
        notMeasured: '—',
        calcTitle: '多帳號／多知識庫記憶體擴展試算器',
        calcSub: 'LSA 必須為每個帳號單獨擬合 SVD 矩陣，重訓時需全量重新嵌入；預訓練靜態詞表可在所有帳號間共享單一唯讀矩陣。',
        accountsLabel: '活躍帳號／知識庫數量',
        lsaLabel: 'LSA 256d（每帳號獨立擬合）',
        lsaNote: 'N × 90.3 MiB ＋ 重訓時全量重算 · p95 98 ms',
        staticLabel: 'bekko-static-1024（全域共享）',
        staticNote: '固定 244 MiB 跨帳號共享 · 零重訓成本 · p95 0.5 ms',
        savingsPrefix: '在 ',
        savingsMid: ' 個帳號下，LSA 256d 比共享 bekko-static-1024 多消耗 ',
        savingsOver: ' 記憶體。',
        savingsUnder: '（交叉點在 3 個帳號：270.9 MiB > 244 MiB）。'
      },
      'zh-hans': {
        eyebrow: '交互式基准测试仪表板',
        title: '521 条查询本地混合检索基准与多账号内存试算',
        subtitle: '切换 RRF 向量权重（w=1.0 对比 w=0.3）、筛选编码器类别、按延迟／召回率／内存排序，并试算多账号下 LSA 与共享静态词表的内存差距。',
        weightLabel: 'RRF 向量权重',
        w10: 'w = 1.0（线上默认）',
        w03: 'w = 0.3（调优后）',
        catLabel: '编码器类别',
        catAll: '全部',
        catHash: 'Hash 基准',
        catLsa: 'LSA（单库拟合）',
        catStatic: '静态词表',
        catNeural: '神经编码器',
        sortLabel: '排序／聚焦指标',
        sMrr: 'MRR',
        sR10: 'R@10',
        sR20: 'R@20',
        sP95: '查询 p95 (ms)',
        sRam: '模型 RAM (MiB)',
        sTput: '吞吐量 (chunks/s)',
        bm25Banner: '纯 BM25 基准线（521 条查询）',
        bm25Metrics: 'R@10: 44.9  ·  R@20: 56.4  ·  MRR: 34.3',
        colModel: '模型／方案',
        colRam: 'RAM (MiB)',
        colLat: 'p50 / p95 (ms)',
        colTput: '吞吐量',
        colR10: 'R@10',
        colR20: 'R@20',
        colMrr: 'MRR',
        beatsBm25: '超越 BM25',
        notMeasured: '—',
        calcTitle: '多账号／多知识库内存扩展试算器',
        calcSub: 'LSA 必须为每个账号单独拟合 SVD 矩阵，重训时需全量重新嵌入；预训练静态词表可在所有账号间共享单一只读矩阵。',
        accountsLabel: '活跃账号／知识库数量',
        lsaLabel: 'LSA 256d（每账号独立拟合）',
        lsaNote: 'N × 90.3 MiB ＋ 重训时全量重算 · p95 98 ms',
        staticLabel: 'bekko-static-1024（全局共享）',
        staticNote: '固定 244 MiB 跨账号共享 · 零重训成本 · p95 0.5 ms',
        savingsPrefix: '在 ',
        savingsMid: ' 个账号下，LSA 256d 比共享 bekko-static-1024 多消耗 ',
        savingsOver: ' 内存。',
        savingsUnder: '（交叉点在 3 个账号：270.9 MiB > 244 MiB）。'
      }
    };

    var t = I18N[lang];

    var MODELS = [
      {
        id: 'bekko-a8m',
        name: 'bekko-a8m (PyTorch)',
        cat: 'neural',
        ram: 880,
        p50: 9,
        p95: 14,
        tput: 8,
        tputLabel: '8 chunks/s',
        w10: { r10: 44.7, r20: 56.2, mrr: 36.0 },
        w03: { r10: 45.5, r20: 58.8, mrr: 37.1 }
      },
      {
        id: 'bekko-static-1024',
        name: 'bekko-static-1024',
        cat: 'static',
        ram: 244,
        p50: 0.3,
        p95: 0.5,
        tput: 1500,
        tputLabel: '~1,500 chunks/s',
        w10: { r10: 41.5, r20: 53.8, mrr: 32.3 },
        w03: { r10: 45.5, r20: 56.3, mrr: 34.4 }
      },
      {
        id: 'bekko-static-256',
        name: 'bekko-static-256',
        cat: 'static',
        ram: null,
        p50: null,
        p95: null,
        tput: null,
        tputLabel: '—',
        w10: null,
        w03: { r10: 44.5, r20: 57.2, mrr: 33.7 }
      },
      {
        id: 'multilingual-e5-small',
        name: 'multilingual-e5-small',
        cat: 'neural',
        ram: 572,
        p50: 30,
        p95: 73,
        tput: 3.3,
        tputLabel: '3.3 chunks/s',
        w10: null,
        w03: { r10: 44.2, r20: 57.9, mrr: 33.5 }
      },
      {
        id: 'blink-multilingual-64M',
        name: 'blink-multilingual-64M',
        cat: 'static',
        ram: 415,
        p50: 0.01,
        p95: 0.02,
        tput: 26735,
        tputLabel: '26,735 chunks/s',
        w10: null,
        w03: { r10: 43.3, r20: 57.3, mrr: 33.2 }
      },
      {
        id: 'lsa-256',
        name: 'LSA 256d',
        cat: 'lsa',
        ram: 90.3,
        p50: 13,
        p95: 98,
        tput: null,
        tputLabel: '—',
        w10: { r10: 44.2, r20: 57.1, mrr: 30.2 },
        w03: { r10: 45.2, r20: 57.2, mrr: 32.3 }
      },
      {
        id: 'bm25-hash',
        name: 'BM25 Hash (384d)',
        cat: 'hash',
        ram: 2.6,
        p50: 0.01,
        p95: 0.03,
        tput: null,
        tputLabel: '—',
        w10: { r10: 33.0, r20: 45.3, mrr: 27.7 },
        w03: { r10: 42.1, r20: 54.4, mrr: 31.7 }
      },
      {
        id: 'tfidf-hash',
        name: 'TF-IDF Hash (384d)',
        cat: 'hash',
        ram: 2.6,
        p50: 0.02,
        p95: 0.06,
        tput: null,
        tputLabel: '—',
        w10: { r10: 33.9, r20: 44.4, mrr: 28.9 },
        w03: { r10: 42.3, r20: 54.1, mrr: 31.3 }
      },
      {
        id: 'lsa-128',
        name: 'LSA 128d',
        cat: 'lsa',
        ram: 46.5,
        p50: 8,
        p95: 126,
        tput: null,
        tputLabel: '—',
        w10: { r10: 40.7, r20: 56.8, mrr: 26.8 },
        w03: { r10: 45.0, r20: 57.4, mrr: 30.8 }
      },
      {
        id: 'current-hash',
        name: 'Current Hash',
        cat: 'hash',
        ram: 1,
        p50: 0.05,
        p95: 0.09,
        tput: 1636,
        tputLabel: '1,636 chunks/s',
        w10: { r10: 34.4, r20: 44.8, mrr: 27.5 },
        w03: { r10: 41.3, r20: 53.8, mrr: 30.1 }
      },
      {
        id: 'potion-multilingual-128M',
        name: 'potion-multilingual-128M',
        cat: 'static',
        ram: 1666,
        p50: 0.02,
        p95: 0.05,
        tput: 3663,
        tputLabel: '3,663 chunks/s',
        w10: null,
        w03: null
      }
    ];

    var state = {
      weight: 'w03',
      cat: 'all',
      sort: 'mrr',
      accounts: 10
    };

    function fmtNum(v) {
      if (v === null || v === undefined) return t.notMeasured;
      return v.toLocaleString('en-US');
    }

    function getSortValue(m) {
      var scores = state.weight === 'w10' ? m.w10 : m.w03;
      if (state.sort === 'mrr') return scores ? scores.mrr : -1;
      if (state.sort === 'r10') return scores ? scores.r10 : -1;
      if (state.sort === 'r20') return scores ? scores.r20 : -1;
      if (state.sort === 'p95') return m.p95 !== null ? -m.p95 : -999999;
      if (state.sort === 'ram') return m.ram !== null ? -m.ram : -999999;
      if (state.sort === 'tput') return m.tput !== null ? m.tput : -1;
      return 0;
    }

    function render() {
      var filtered = MODELS.filter(function (m) {
        return state.cat === 'all' || m.cat === state.cat;
      }).slice().sort(function (a, b) {
        return getSortValue(b) - getSortValue(a);
      });

      var rowsHtml = filtered.map(function (m) {
        var sc = state.weight === 'w10' ? m.w10 : m.w03;
        var mrrVal = sc ? sc.mrr.toFixed(1) : t.notMeasured;
        var r10Val = sc ? sc.r10.toFixed(1) : t.notMeasured;
        var r20Val = sc ? sc.r20.toFixed(1) : t.notMeasured;
        var beats = sc && sc.mrr > 34.3;
        var latStr = (m.p50 !== null && m.p95 !== null) ? (m.p50 + ' / ' + m.p95) : t.notMeasured;
        var mrrPct = sc ? Math.min(100, Math.max(0, ((sc.mrr - 24) / (38 - 24)) * 100)) : 0;

        return '<div class="lrb-tr' + (beats ? ' is-winner' : '') + '">' +
          '<div class="lrb-td lrb-td-name">' +
            '<code>' + m.name + '</code>' +
            (beats ? '<span class="lrb-badge">' + t.beatsBm25 + '</span>' : '') +
          '</div>' +
          '<div class="lrb-td lrb-td-mono">' + fmtNum(m.ram) + '</div>' +
          '<div class="lrb-td lrb-td-mono">' + latStr + '</div>' +
          '<div class="lrb-td lrb-td-mono">' + m.tputLabel + '</div>' +
          '<div class="lrb-td lrb-td-mono' + (state.sort === 'r10' ? ' is-focus' : '') + '">' + r10Val + '</div>' +
          '<div class="lrb-td lrb-td-mono' + (state.sort === 'r20' ? ' is-focus' : '') + '">' + r20Val + '</div>' +
          '<div class="lrb-td lrb-td-mrr' + (state.sort === 'mrr' ? ' is-focus' : '') + '">' +
            '<span class="lrb-mrr-num">' + mrrVal + '</span>' +
            '<span class="lrb-bar-track"><span class="lrb-bar-fill" style="width:' + mrrPct.toFixed(1) + '%"></span></span>' +
          '</div>' +
        '</div>';
      }).join('');

      var lsaRam = state.accounts * 90.3;
      var staticRam = 244;
      var maxBar = Math.max(lsaRam, staticRam, 4515);
      var lsaPct = Math.min(100, (lsaRam / maxBar) * 100);
      var staticPct = Math.min(100, (staticRam / maxBar) * 100);
      var diff = lsaRam - staticRam;
      var summaryLine = diff > 0
        ? t.savingsPrefix + state.accounts + t.savingsMid + diff.toFixed(1) + ' MiB' + t.savingsOver
        : t.savingsPrefix + state.accounts + t.savingsUnder;

      root.innerHTML =
        '<div class="lrb-panel">' +
          '<div class="lrb-head">' +
            '<div class="lrb-eyebrow">' + t.eyebrow + '</div>' +
            '<h3 class="lrb-title">' + t.title + '</h3>' +
            '<p class="lrb-subtitle">' + t.subtitle + '</p>' +
          '</div>' +

          '<div class="lrb-controls">' +
            '<div class="lrb-ctrl-group">' +
              '<div class="lrb-ctrl-label">' + t.weightLabel + '</div>' +
              '<div class="lrb-seg">' +
                '<button type="button" class="lrb-btn' + (state.weight === 'w10' ? ' is-active' : '') + '" data-weight="w10">' + t.w10 + '</button>' +
                '<button type="button" class="lrb-btn' + (state.weight === 'w03' ? ' is-active' : '') + '" data-weight="w03">' + t.w03 + '</button>' +
              '</div>' +
            '</div>' +
            '<div class="lrb-ctrl-group">' +
              '<div class="lrb-ctrl-label">' + t.sortLabel + '</div>' +
              '<div class="lrb-seg">' +
                '<button type="button" class="lrb-btn' + (state.sort === 'mrr' ? ' is-active' : '') + '" data-sort="mrr">' + t.sMrr + '</button>' +
                '<button type="button" class="lrb-btn' + (state.sort === 'r10' ? ' is-active' : '') + '" data-sort="r10">' + t.sR10 + '</button>' +
                '<button type="button" class="lrb-btn' + (state.sort === 'r20' ? ' is-active' : '') + '" data-sort="r20">' + t.sR20 + '</button>' +
                '<button type="button" class="lrb-btn' + (state.sort === 'p95' ? ' is-active' : '') + '" data-sort="p95">' + t.sP95 + '</button>' +
                '<button type="button" class="lrb-btn' + (state.sort === 'ram' ? ' is-active' : '') + '" data-sort="ram">' + t.sRam + '</button>' +
                '<button type="button" class="lrb-btn' + (state.sort === 'tput' ? ' is-active' : '') + '" data-sort="tput">' + t.sTput + '</button>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="lrb-cat-row">' +
            '<span class="lrb-ctrl-label">' + t.catLabel + '</span>' +
            '<div class="lrb-seg">' +
              '<button type="button" class="lrb-btn' + (state.cat === 'all' ? ' is-active' : '') + '" data-cat="all">' + t.catAll + '</button>' +
              '<button type="button" class="lrb-btn' + (state.cat === 'hash' ? ' is-active' : '') + '" data-cat="hash">' + t.catHash + '</button>' +
              '<button type="button" class="lrb-btn' + (state.cat === 'lsa' ? ' is-active' : '') + '" data-cat="lsa">' + t.catLsa + '</button>' +
              '<button type="button" class="lrb-btn' + (state.cat === 'static' ? ' is-active' : '') + '" data-cat="static">' + t.catStatic + '</button>' +
              '<button type="button" class="lrb-btn' + (state.cat === 'neural' ? ' is-active' : '') + '" data-cat="neural">' + t.catNeural + '</button>' +
            '</div>' +
          '</div>' +

          '<div class="lrb-baseline">' +
            '<span class="lrb-base-lbl">' + t.bm25Banner + '</span>' +
            '<span class="lrb-base-val">' + t.bm25Metrics + '</span>' +
          '</div>' +

          '<div class="lrb-table-wrap">' +
            '<div class="lrb-table">' +
              '<div class="lrb-tr lrb-th">' +
                '<div class="lrb-td">' + t.colModel + '</div>' +
                '<div class="lrb-td">' + t.colRam + '</div>' +
                '<div class="lrb-td">' + t.colLat + '</div>' +
                '<div class="lrb-td">' + t.colTput + '</div>' +
                '<div class="lrb-td">' + t.colR10 + '</div>' +
                '<div class="lrb-td">' + t.colR20 + '</div>' +
                '<div class="lrb-td">' + t.colMrr + '</div>' +
              '</div>' +
              rowsHtml +
            '</div>' +
          '</div>' +

          '<div class="lrb-calc">' +
            '<div class="lrb-calc-head">' +
              '<div>' +
                '<div class="lrb-calc-title">' + t.calcTitle + '</div>' +
                '<div class="lrb-calc-sub">' + t.calcSub + '</div>' +
              '</div>' +
              '<div class="lrb-acct-ctl">' +
                '<label class="lrb-ctrl-label" for="lrb-acct-range">' + t.accountsLabel + ': <strong>' + state.accounts + '</strong></label>' +
                '<input id="lrb-acct-range" class="lrb-range" type="range" min="1" max="50" value="' + state.accounts + '" />' +
                '<div class="lrb-seg">' +
                  [1, 5, 10, 25, 50].map(function (n) {
                    return '<button type="button" class="lrb-btn' + (state.accounts === n ? ' is-active' : '') + '" data-acct="' + n + '">' + n + '</button>';
                  }).join('') +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div class="lrb-calc-bars">' +
              '<div class="lrb-calc-row">' +
                '<div class="lrb-calc-meta"><span>' + t.lsaLabel + '</span><strong>' + lsaRam.toFixed(1) + ' MiB</strong></div>' +
                '<div class="lrb-bar-track lrb-bar-lg"><div class="lrb-bar-fill is-lsa" style="width:' + lsaPct.toFixed(1) + '%"></div></div>' +
                '<div class="lrb-calc-note">' + t.lsaNote + '</div>' +
              '</div>' +
              '<div class="lrb-calc-row">' +
                '<div class="lrb-calc-meta"><span>' + t.staticLabel + '</span><strong>' + staticRam + ' MiB</strong></div>' +
                '<div class="lrb-bar-track lrb-bar-lg"><div class="lrb-bar-fill" style="width:' + staticPct.toFixed(1) + '%"></div></div>' +
                '<div class="lrb-calc-note">' + t.staticNote + '</div>' +
              '</div>' +
            '</div>' +
            '<div class="lrb-calc-summary">' + summaryLine + '</div>' +
          '</div>' +
        '</div>';

      root.querySelectorAll('[data-weight]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.weight = btn.getAttribute('data-weight');
          render();
        });
      });
      root.querySelectorAll('[data-sort]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.sort = btn.getAttribute('data-sort');
          render();
        });
      });
      root.querySelectorAll('[data-cat]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.cat = btn.getAttribute('data-cat');
          render();
        });
      });
      root.querySelectorAll('[data-acct]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.accounts = Number(btn.getAttribute('data-acct'));
          render();
        });
      });
      var range = root.querySelector('#lrb-acct-range');
      if (range) {
        range.addEventListener('input', function () {
          state.accounts = Number(range.value);
          render();
        });
      }
    }

    render();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initLowresBenchDemo);
  } else {
    initLowresBenchDemo();
  }
})();
