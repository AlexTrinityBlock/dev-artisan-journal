/* Multi-Keyword grep & search Tools for AI Agents — Interactive Simulator
 * Pure vanilla JS (no dependencies, IIFE).
 * Localized via data-lang="en" | "zh-hant" | "zh-hans"
 */
(function () {
  'use strict';

  var SCENARIOS = {
    auth: {
      keywords: ['oauth', 'jwt', 'session', 'cookie'],
      files: [
        {
          path: 'src/auth/callback.ts',
          hits: ['oauth', 'jwt', 'session', 'cookie'],
          note: {
            en: 'Exchanges OAuth code, verifies JWT, mints session & Set-Cookie header',
            'zh-hant': '交換 OAuth 授權碼、驗證 JWT，並建立 session 與 Set-Cookie 標頭',
            'zh-hans': '交换 OAuth 授权码、验证 JWT，并创建 session 与 Set-Cookie 请求头'
          }
        },
        {
          path: 'src/middleware/sessionGuard.ts',
          hits: ['jwt', 'session', 'cookie'],
          note: {
            en: 'Reads auth cookie, decodes JWT claims, hydrates request session',
            'zh-hant': '讀取驗證 cookie、解碼 JWT 聲明並載入請求 session',
            'zh-hans': '读取认证 cookie、解码 JWT 声明并加载请求 session'
          }
        },
        {
          path: 'src/auth/oauthClient.ts',
          hits: ['oauth', 'jwt'],
          note: {
            en: 'OAuth provider client and ID-token JWT signature verification',
            'zh-hant': 'OAuth 供應商客戶端與 ID-token JWT 簽章驗證',
            'zh-hans': 'OAuth 提供方客户端与 ID-token JWT 签名验证'
          }
        },
        {
          path: 'src/config/cookies.ts',
          hits: ['session', 'cookie'],
          note: {
            en: 'SameSite, Secure, and TTL defaults for session cookies',
            'zh-hant': 'Session cookie 的 SameSite、Secure 與 TTL 預設設定',
            'zh-hans': 'Session cookie 的 SameSite、Secure 与 TTL 默认配置'
          }
        },
        {
          path: 'tests/auth/login.spec.ts',
          hits: ['oauth', 'session'],
          note: {
            en: 'Integration test for OAuth redirect and session persistence',
            'zh-hant': 'OAuth 重新導向與 session 持久化的整合測試',
            'zh-hans': 'OAuth 重定向与 session 持久化的集成测试'
          }
        },
        {
          path: 'src/workers/tokenRefresh.ts',
          hits: ['jwt'],
          note: {
            en: 'Background worker rotating expired JWT access tokens',
            'zh-hant': '背景 worker，負責輪換過期的 JWT 存取權杖',
            'zh-hans': '后台 worker，负责轮换过期的 JWT 访问令牌'
          }
        },
        {
          path: 'src/legacy/cookieBanner.ts',
          hits: ['cookie'],
          note: {
            en: 'UI consent banner (unrelated to auth bug, 1-keyword noise)',
            'zh-hant': 'UI 同意橫幅（與驗證臭蟲無關的單一關鍵字雜訊）',
            'zh-hans': 'UI 同意横幅（与认证缺陷无关的单一关键词噪声）'
          }
        }
      ]
    },
    retry: {
      keywords: ['retry', 'backoff', 'timeout', 'ECONNRESET'],
      files: [
        {
          path: 'src/http/resilientFetch.ts',
          hits: ['retry', 'backoff', 'timeout', 'ECONNRESET'],
          note: {
            en: 'Core fetch wrapper: retries ECONNRESET with jittered backoff & timeout',
            'zh-hant': '核心 fetch 包裝器：針對 ECONNRESET 執行抖動退避重試與逾時控制',
            'zh-hans': '核心 fetch 包装器：针对 ECONNRESET 执行抖动退避重试与超时控制'
          }
        },
        {
          path: 'src/queue/jobRunner.ts',
          hits: ['retry', 'backoff', 'timeout'],
          note: {
            en: 'Worker retry scheduler with exponential backoff and job timeout',
            'zh-hant': '具備指數退避與任務逾時的 worker 重試排程器',
            'zh-hans': '具备指数退避与任务超时的 worker 重试调度器'
          }
        },
        {
          path: 'src/net/socketPool.ts',
          hits: ['timeout', 'ECONNRESET'],
          note: {
            en: 'Keep-alive socket pool handling idle timeout and ECONNRESET drops',
            'zh-hant': '處理閒置逾時與 ECONNRESET 斷線的 Keep-Alive socket 連線池',
            'zh-hans': '处理空闲超时与 ECONNRESET 断连的 Keep-Alive socket 连接池'
          }
        },
        {
          path: 'src/clients/paymentGateway.ts',
          hits: ['retry', 'timeout'],
          note: {
            en: 'Idempotent payment request timeout and bounded retry policy',
            'zh-hant': '等冪付款請求的逾時與有限次數重試策略',
            'zh-hans': '幂等支付请求的超时与有限次重试策略'
          }
        },
        {
          path: 'tests/http/retryPolicy.test.ts',
          hits: ['retry', 'backoff'],
          note: {
            en: 'Unit tests for retry count and backoff delay bounds',
            'zh-hant': '重試次數與退避延遲上限的單元測試',
            'zh-hans': '重试次数与退避延迟上限的单元测试'
          }
        },
        {
          path: 'src/config/defaults.ts',
          hits: ['timeout'],
          note: {
            en: 'Global default timeout constants (1-keyword peripheral hit)',
            'zh-hant': '全域預設逾時常數（單一關鍵字外圍命中）',
            'zh-hans': '全局默认超时常量（单一关键词外围命中）'
          }
        }
      ]
    },
    cache: {
      keywords: ['invalidate', 'etag', 'stale', 'redis'],
      files: [
        {
          path: 'src/cache/tagInvalidator.ts',
          hits: ['invalidate', 'etag', 'stale', 'redis'],
          note: {
            en: 'Purges Redis keys by tag, bumps ETag, clears stale entries',
            'zh-hant': '依標籤清除 Redis 鍵值、更新 ETag 並清理過期快取',
            'zh-hans': '按标签清除 Redis 键、更新 ETag 并清理过期缓存'
          }
        },
        {
          path: 'src/api/articleCache.ts',
          hits: ['invalidate', 'etag', 'stale'],
          note: {
            en: 'Serves stale-while-revalidate responses, checks ETag, triggers invalidate',
            'zh-hant': '提供 stale-while-revalidate 回應、比對 ETag 並觸發失效',
            'zh-hans': '提供 stale-while-revalidate 响应、校验 ETag 并触发失效'
          }
        },
        {
          path: 'src/store/redisClient.ts',
          hits: ['invalidate', 'redis'],
          note: {
            en: 'Redis pub/sub channel broadcasting cache invalidation events',
            'zh-hant': '廣播快取失效事件的 Redis pub/sub 頻道',
            'zh-hans': '广播缓存失效事件的 Redis pub/sub 频道'
          }
        },
        {
          path: 'src/http/cacheHeaders.ts',
          hits: ['etag', 'stale'],
          note: {
            en: 'Builds Cache-Control stale-while-revalidate and ETag headers',
            'zh-hant': '組裝 Cache-Control stale-while-revalidate 與 ETag 標頭',
            'zh-hans': '组装 Cache-Control stale-while-revalidate 与 ETag 响应头'
          }
        },
        {
          path: 'tests/cache/purge.spec.ts',
          hits: ['invalidate', 'redis'],
          note: {
            en: 'Tests Redis tag purge and invalidation propagation',
            'zh-hant': '測試 Redis 標籤清除與失效傳播',
            'zh-hans': '测试 Redis 标签清除与失效传播'
          }
        },
        {
          path: 'src/pages/feed.ts',
          hits: ['stale'],
          note: {
            en: 'Renders "stale data" warning banner (1-keyword peripheral hit)',
            'zh-hant': '渲染「過期資料」警示橫幅（單一關鍵字外圍命中）',
            'zh-hans': '渲染「过期数据」提示横幅（单一关键词外围命中）'
          }
        }
      ]
    }
  };

  var UI = {
    en: {
      kicker: 'Interactive Search Simulator',
      title: 'Single-Keyword Loop vs. Multi-Keyword Batch',
      sub: 'Toggle search mode, preset scenario, and individual keywords to compare LLM round-trips, duplicate context bloat, and multi-hit file ranking.',
      badge: 'GREP · BATCH · RANK',
      modeLabel: 'Execution Mode',
      modes: {
        single: 'Single-Keyword Loop',
        batch: 'Multi-Keyword Batch'
      },
      scenarioLabel: 'Scenario Preset',
      scenarios: {
        auth: 'Auth / Session Bug',
        retry: 'Retry / Timeout Trace',
        cache: 'Cache Invalidation'
      },
      keywordsLabel: 'Active Query Array (click to toggle)',
      keywordsHintBatch: '1 batched call with OR-merged patterns',
      keywordsHintSingle: '1 sequential tool call per keyword',
      metrics: {
        rounds: 'LLM Round-Trips',
        calls: 'Tool Calls',
        files: 'Matched Files',
        tokens: 'Est. Context Tokens'
      },
      deltaBatchTurns: 'vs {n} sequential turns',
      deltaSingleTurns: 'vs 1 batched turn',
      deltaBatchTokens: '-{pct}% vs loop ({alt} tok)',
      deltaSingleTokens: '+{pct}% bloat vs batch ({alt} tok)',
      deltaDeduped: '0 duplicate file lines',
      deltaDuped: '{n} duplicate file entries',
      traceTitle: 'Simulated Execution Trace',
      traceMetaBatch: 'Parallel single-pass scan',
      traceMetaSingle: 'Sequential one-by-one loop',
      matrixTitle: 'File Hit-Matrix & Ranking',
      matrixMetaBatch: 'Sorted by keyword intersection (deduplicated)',
      matrixMetaSingle: 'Discovery order (duplicates injected per turn)',
      thRank: 'Rank',
      thFile: 'File',
      thHits: 'Hits',
      thContext: 'In Context',
      ctxOnce: '1× (deduped)',
      ctxDup: '{n}× (repeated)',
      emptyState: 'Enable at least one keyword above to run the search simulation.',
      takeawayLabel: 'Why This Matters',
      takeawayStatBatch: '{hits}/{total} top file ranked #1 · {pct}% fewer tokens',
      takeawayStatSingle: '{dups} redundant file reads · {turns} LLM turns',
      takeawayBatch: 'Multi-keyword batching resolves all {k} keywords in 1 round-trip, merges overlapping line ranges so "{topFile}" appears once instead of {topHits}×, and ranks files by keyword intersection so the true root cause surfaces at #1.',
      takeawaySingle: 'Running {k} separate grep calls forces {turns} LLM round-trips and injects "{topFile}" into context {topHits} separate times—burning ~{tokens} tokens before the agent even opens a file, while 1-hit noise sits mixed with root-cause files.',
      takeawayEmpty: 'No active keywords selected. Toggle one or more keyword chips above to inspect how single-keyword loops compare against multi-keyword batching.',
      turnPrefix: 'Turn',
      filesFound: '{n} files',
      dupsNote: '({d} dupes)'
    },
    'zh-hant': {
      kicker: '互動式搜尋模擬器',
      title: '單一關鍵字迴圈 vs. 多關鍵字批次搜尋',
      sub: '切換執行模式、情境預設與個別關鍵字，比較 LLM 來回次數、重複上下文膨脹與多命中檔案排序差異。',
      badge: 'GREP · 批次 · 排序',
      modeLabel: '執行模式',
      modes: {
        single: '單一關鍵字迴圈',
        batch: '多關鍵字批次'
      },
      scenarioLabel: '情境預設',
      scenarios: {
        auth: 'Auth / Session 臭蟲',
        retry: 'Retry / Timeout 追蹤',
        cache: '快取失效排查'
      },
      keywordsLabel: '啟用中的查詢陣列（點擊切換）',
      keywordsHintBatch: '1 次批次呼叫，合併 OR 樣式並去重',
      keywordsHintSingle: '每個關鍵字各發起 1 次序列工具呼叫',
      metrics: {
        rounds: 'LLM 來回次數',
        calls: '工具呼叫數',
        files: '命中檔案數',
        tokens: '預估上下文 Tokens'
      },
      deltaBatchTurns: '相較於 {n} 次序列回合',
      deltaSingleTurns: '相較於 1 次批次回合',
      deltaBatchTokens: '比迴圈省 {pct}%（{alt} tok）',
      deltaSingleTokens: '比批次多 {pct}% 膨脹（{alt} tok）',
      deltaDeduped: '0 筆重複檔案行',
      deltaDuped: '含 {n} 筆重複檔案項目',
      traceTitle: '模擬執行軌跡',
      traceMetaBatch: '單趟平行掃描',
      traceMetaSingle: '逐一序列迴圈',
      matrixTitle: '檔案命中矩陣與排序',
      matrixMetaBatch: '依關鍵字交集數排序（已去重）',
      matrixMetaSingle: '依探索順序排列（每回合重複注入）',
      thRank: '排名',
      thFile: '檔案',
      thHits: '命中',
      thContext: '上下文出現',
      ctxOnce: '1×（已去重）',
      ctxDup: '{n}×（重複）',
      emptyState: '請在上方至少啟用一個關鍵字以執行搜尋模擬。',
      takeawayLabel: '核心差異解析',
      takeawayStatBatch: '最高命中 {hits}/{total} 排第 #1 · 省 {pct}% tokens',
      takeawayStatSingle: '{dups} 次冗餘檔案讀取 · {turns} 個 LLM 回合',
      takeawayBatch: '多關鍵字批次搜尋在 1 個回合內解析全部 {k} 個關鍵字，合併重疊行號使「{topFile}」只出現 1 次而非 {topHits}×，並依關鍵字交集數將真正根因檔案排在第 #1 位。',
      takeawaySingle: '執行 {k} 次獨立 grep 呼叫會耗費 {turns} 個 LLM 回合，並將「{topFile}」重複塞入上下文 {topHits} 次——在代理開啟檔案前就消耗約 {tokens} tokens，且單關鍵字雜訊與核心檔案混雜在一起。',
      takeawayEmpty: '目前未選取任何關鍵字。請點擊上方的關鍵字標籤，比較單一關鍵字迴圈與多關鍵字批次搜尋的差異。',
      turnPrefix: '回合',
      filesFound: '{n} 個檔案',
      dupsNote: '（{d} 筆重複）'
    },
    'zh-hans': {
      kicker: '交互式搜索模拟器',
      title: '单关键词循环 vs. 多关键词批量搜索',
      sub: '切换执行模式、场景预设与单个关键词，对比 LLM 往返次数、重复上下文膨胀以及多命中文件排序差异。',
      badge: 'GREP · 批量 · 排序',
      modeLabel: '执行模式',
      modes: {
        single: '单关键词循环',
        batch: '多关键词批量'
      },
      scenarioLabel: '场景预设',
      scenarios: {
        auth: 'Auth / Session 缺陷',
        retry: 'Retry / Timeout 追踪',
        cache: '缓存失效排查'
      },
      keywordsLabel: '启用的查询数组（点击切换）',
      keywordsHintBatch: '1 次批量调用，合并 OR 模式并去重',
      keywordsHintSingle: '每个关键词各发起 1 次串行工具调用',
      metrics: {
        rounds: 'LLM 往返次数',
        calls: '工具调用数',
        files: '命中文件数',
        tokens: '预估上下文 Tokens'
      },
      deltaBatchTurns: '对比 {n} 次串行回合',
      deltaSingleTurns: '对比 1 次批量回合',
      deltaBatchTokens: '比循环省 {pct}%（{alt} tok）',
      deltaSingleTokens: '比批量多 {pct}% 膨胀（{alt} tok）',
      deltaDeduped: '0 条重复文件行',
      deltaDuped: '含 {n} 条重复文件条目',
      traceTitle: '模拟执行轨迹',
      traceMetaBatch: '单趟并行扫描',
      traceMetaSingle: '逐一串行循环',
      matrixTitle: '文件命中矩阵与排序',
      matrixMetaBatch: '按关键词交集数排序（已去重）',
      matrixMetaSingle: '按发现顺序排列（每回合重复注入）',
      thRank: '排名',
      thFile: '文件',
      thHits: '命中',
      thContext: '上下文出现',
      ctxOnce: '1×（已去重）',
      ctxDup: '{n}×（重复）',
      emptyState: '请在上方至少启用一个关键词以运行搜索模拟。',
      takeawayLabel: '核心差异解析',
      takeawayStatBatch: '最高命中 {hits}/{total} 排第 #1 · 省 {pct}% tokens',
      takeawayStatSingle: '{dups} 次冗余文件读取 · {turns} 个 LLM 回合',
      takeawayBatch: '多关键词批量搜索在 1 个回合内解析全部 {k} 个关键词，合并重叠行号使「{topFile}」只出现 1 次而非 {topHits}×，并按关键词交集数将真正根因文件排在第 #1 位。',
      takeawaySingle: '执行 {k} 次独立 grep 调用会消耗 {turns} 个 LLM 回合，并将「{topFile}」重复注入上下文 {topHits} 次——在代理打开文件前就烧掉约 {tokens} tokens，且单关键词噪声与核心文件混杂在一起。',
      takeawayEmpty: '当前未选择任何关键词。请点击上方的关键词标签，对比单关键词循环与多关键词批量搜索的差异。',
      turnPrefix: '回合',
      filesFound: '{n} 个文件',
      dupsNote: '（{d} 条重复）'
    }
  };

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function fmt(str, vars) {
    return str.replace(/\{(\w+)\}/g, function (_, key) {
      return vars[key] !== undefined ? String(vars[key]) : '';
    });
  }

  function initLab(root) {
    if (!root || root.getAttribute('data-mks-initialized') === 'true') return;
    root.setAttribute('data-mks-initialized', 'true');

    var rawLang = (root.getAttribute('data-lang') || 'en').toLowerCase();
    var lang = UI[rawLang] ? rawLang : 'en';
    var t = UI[lang];

    var state = {
      mode: 'batch',
      scenario: 'auth',
      enabled: {}
    };

    Object.keys(SCENARIOS).forEach(function (scKey) {
      state.enabled[scKey] = SCENARIOS[scKey].keywords.slice();
    });

    root.innerHTML = '';

    // Header
    var head = el('div', 'mks-head');
    var headText = el('div', 'mks-head-text');
    headText.appendChild(el('span', 'mks-kicker', t.kicker));
    headText.appendChild(el('h4', 'mks-title', t.title));
    headText.appendChild(el('p', 'mks-sub', t.sub));
    head.appendChild(headText);
    head.appendChild(el('span', 'mks-badge', t.badge));
    root.appendChild(head);

    // Toolbar: Mode Toggle + Scenario Presets
    var toolbar = el('div', 'mks-toolbar');

    var modeGroupWrap = el('div', 'mks-control-group');
    modeGroupWrap.appendChild(el('span', 'mks-label', t.modeLabel));
    var modeGroup = el('div', 'mks-mode-group');
    var modeBtns = {};
    ['single', 'batch'].forEach(function (m) {
      var btn = el('button', 'mks-mode-btn', t.modes[m]);
      btn.type = 'button';
      btn.setAttribute('aria-pressed', state.mode === m ? 'true' : 'false');
      btn.addEventListener('click', function () {
        state.mode = m;
        render();
      });
      modeBtns[m] = btn;
      modeGroup.appendChild(btn);
    });
    modeGroupWrap.appendChild(modeGroup);
    toolbar.appendChild(modeGroupWrap);

    var scenarioWrap = el('div', 'mks-control-group');
    scenarioWrap.appendChild(el('span', 'mks-label', t.scenarioLabel));
    var pillsWrap = el('div', 'mks-pills');
    var pillBtns = {};
    Object.keys(SCENARIOS).forEach(function (scKey) {
      var btn = el('button', 'mks-pill', t.scenarios[scKey]);
      btn.type = 'button';
      btn.setAttribute('aria-pressed', state.scenario === scKey ? 'true' : 'false');
      btn.addEventListener('click', function () {
        state.scenario = scKey;
        render();
      });
      pillBtns[scKey] = btn;
      pillsWrap.appendChild(btn);
    });
    scenarioWrap.appendChild(pillsWrap);
    toolbar.appendChild(scenarioWrap);
    root.appendChild(toolbar);

    // Keyword Query Array Box
    var queryBox = el('div', 'mks-query-box');
    var queryTop = el('div', 'mks-query-top');
    queryTop.appendChild(el('span', 'mks-label', t.keywordsLabel));
    var queryHint = el('span', 'mks-query-hint', '');
    queryTop.appendChild(queryHint);
    queryBox.appendChild(queryTop);
    var kwChipsWrap = el('div', 'mks-kw-chips');
    queryBox.appendChild(kwChipsWrap);
    var callPreview = el('pre', 'mks-call-preview', '');
    queryBox.appendChild(callPreview);
    root.appendChild(queryBox);

    // Metrics Strip
    var metricsWrap = el('div', 'mks-metrics');
    var metricRefs = {};
    ['rounds', 'calls', 'files', 'tokens'].forEach(function (key) {
      var card = el('div', 'mks-metric');
      card.appendChild(el('span', 'mks-metric-label', t.metrics[key]));
      var val = el('span', 'mks-metric-value', '0');
      var delta = el('span', 'mks-metric-delta', '');
      card.appendChild(val);
      card.appendChild(delta);
      metricRefs[key] = { card: card, val: val, delta: delta };
      metricsWrap.appendChild(card);
    });
    root.appendChild(metricsWrap);

    // Execution Trace Panel
    var tracePanel = el('div', 'mks-panel');
    var traceHead = el('div', 'mks-panel-head');
    traceHead.appendChild(el('span', 'mks-panel-title', t.traceTitle));
    var traceMeta = el('span', 'mks-panel-meta', '');
    traceHead.appendChild(traceMeta);
    tracePanel.appendChild(traceHead);
    var traceList = el('ul', 'mks-trace-list');
    tracePanel.appendChild(traceList);
    root.appendChild(tracePanel);

    // File Hit-Matrix Panel
    var matrixPanel = el('div', 'mks-panel');
    var matrixHead = el('div', 'mks-panel-head');
    matrixHead.appendChild(el('span', 'mks-panel-title', t.matrixTitle));
    var matrixMeta = el('span', 'mks-panel-meta', '');
    matrixHead.appendChild(matrixMeta);
    matrixPanel.appendChild(matrixHead);
    var tableWrap = el('div', 'mks-table-wrap');
    matrixPanel.appendChild(tableWrap);
    root.appendChild(matrixPanel);

    // Takeaway Box
    var takeaway = el('div', 'mks-takeaway');
    var takeawayHead = el('div', 'mks-takeaway-head');
    takeawayHead.appendChild(el('span', 'mks-takeaway-label', t.takeawayLabel));
    var takeawayStat = el('span', 'mks-takeaway-stat', '');
    takeawayHead.appendChild(takeawayStat);
    takeaway.appendChild(takeawayHead);
    var takeawayText = el('p', 'mks-takeaway-text', '');
    takeaway.appendChild(takeawayText);
    root.appendChild(takeaway);

    function toggleKeyword(kw) {
      var list = state.enabled[state.scenario];
      var idx = list.indexOf(kw);
      if (idx >= 0) {
        list.splice(idx, 1);
      } else {
        var order = SCENARIOS[state.scenario].keywords;
        list.push(kw);
        list.sort(function (a, b) {
          return order.indexOf(a) - order.indexOf(b);
        });
      }
      render();
    }

    function computeResults(scData, activeKws) {
      var matched = [];
      var totalOccurrences = 0;

      scData.files.forEach(function (file, originalIdx) {
        var matchedKws = activeKws.filter(function (kw) {
          return file.hits.indexOf(kw) >= 0;
        });
        if (matchedKws.length > 0) {
          totalOccurrences += matchedKws.length;
          matched.push({
            path: file.path,
            note: file.note[lang] || file.note.en,
            matchedKws: matchedKws,
            hitCount: matchedKws.length,
            originalIdx: originalIdx
          });
        }
      });

      var ranked = matched.slice().sort(function (a, b) {
        if (b.hitCount !== a.hitCount) return b.hitCount - a.hitCount;
        return a.originalIdx - b.originalIdx;
      });

      var k = activeKws.length;
      var uniqueCount = matched.length;
      var duplicateEntries = Math.max(0, totalOccurrences - uniqueCount);

      var singleRounds = k;
      var singleCalls = k;
      var singleTokens = k === 0 ? 0 : k * 140 + totalOccurrences * 95;

      var batchRounds = k > 0 ? 1 : 0;
      var batchCalls = k > 0 ? 1 : 0;
      var batchTokens = k === 0 ? 0 : 160 + uniqueCount * 110;

      return {
        k: k,
        matched: matched,
        ranked: ranked,
        uniqueCount: uniqueCount,
        totalOccurrences: totalOccurrences,
        duplicateEntries: duplicateEntries,
        singleRounds: singleRounds,
        singleCalls: singleCalls,
        singleTokens: singleTokens,
        batchRounds: batchRounds,
        batchCalls: batchCalls,
        batchTokens: batchTokens
      };
    }

    function render() {
      var scData = SCENARIOS[state.scenario];
      var activeKws = state.enabled[state.scenario];
      var isBatch = state.mode === 'batch';
      var res = computeResults(scData, activeKws);

      // Update mode & scenario buttons
      ['single', 'batch'].forEach(function (m) {
        modeBtns[m].setAttribute('aria-pressed', state.mode === m ? 'true' : 'false');
      });
      Object.keys(pillBtns).forEach(function (scKey) {
        pillBtns[scKey].setAttribute('aria-pressed', state.scenario === scKey ? 'true' : 'false');
      });

      // Update query hint & keyword chips
      queryHint.textContent = isBatch ? t.keywordsHintBatch : t.keywordsHintSingle;
      kwChipsWrap.innerHTML = '';
      scData.keywords.forEach(function (kw) {
        var active = activeKws.indexOf(kw) >= 0;
        var chip = el('button', 'mks-kw-chip');
        chip.type = 'button';
        chip.setAttribute('aria-pressed', active ? 'true' : 'false');
        chip.appendChild(el('span', 'mks-kw-state'));
        chip.appendChild(document.createTextNode(kw));
        chip.addEventListener('click', function () {
          toggleKeyword(kw);
        });
        kwChipsWrap.appendChild(chip);
      });

      // Update call preview
      if (res.k === 0) {
        callPreview.textContent = isBatch
          ? 'multi_grep(queries=[])'
          : '// no active keywords';
      } else if (isBatch) {
        callPreview.textContent = 'multi_grep(queries=' + JSON.stringify(activeKws) + ', dedupe=true, rank_by="keyword_hits")';
      } else {
        callPreview.textContent = activeKws
          .map(function (kw, i) {
            return 'Turn ' + (i + 1) + ': grep_search(query="' + kw + '")';
          })
          .join('\n');
      }

      // Update Metrics Strip
      var roundsVal = isBatch ? res.batchRounds : res.singleRounds;
      var callsVal = isBatch ? res.batchCalls : res.singleCalls;
      var tokensVal = isBatch ? res.batchTokens : res.singleTokens;

      metricRefs.rounds.val.textContent = String(roundsVal);
      metricRefs.calls.val.textContent = String(callsVal);
      metricRefs.files.val.textContent = String(res.uniqueCount);
      metricRefs.tokens.val.textContent = tokensVal.toLocaleString();

      metricRefs.rounds.card.classList.toggle('is-highlight', isBatch && res.k > 1);
      metricRefs.tokens.card.classList.toggle('is-highlight', isBatch && res.k > 1);

      if (res.k === 0) {
        metricRefs.rounds.delta.textContent = '—';
        metricRefs.calls.delta.textContent = '—';
        metricRefs.files.delta.textContent = '—';
        metricRefs.tokens.delta.textContent = '—';
      } else if (isBatch) {
        var savedPct = res.singleTokens > 0
          ? Math.max(0, Math.round(((res.singleTokens - res.batchTokens) / res.singleTokens) * 100))
          : 0;
        metricRefs.rounds.delta.textContent = fmt(t.deltaBatchTurns, { n: res.singleRounds });
        metricRefs.calls.delta.textContent = fmt(t.deltaBatchTurns, { n: res.singleCalls });
        metricRefs.files.delta.textContent = t.deltaDeduped;
        metricRefs.tokens.delta.textContent = fmt(t.deltaBatchTokens, {
          pct: savedPct,
          alt: res.singleTokens.toLocaleString()
        });
      } else {
        var bloatPct = res.batchTokens > 0
          ? Math.max(0, Math.round(((res.singleTokens - res.batchTokens) / res.batchTokens) * 100))
          : 0;
        metricRefs.rounds.delta.textContent = t.deltaSingleTurns;
        metricRefs.calls.delta.textContent = t.deltaSingleTurns;
        metricRefs.files.delta.textContent = fmt(t.deltaDuped, { n: res.duplicateEntries });
        metricRefs.tokens.delta.textContent = fmt(t.deltaSingleTokens, {
          pct: bloatPct,
          alt: res.batchTokens.toLocaleString()
        });
      }

      // Update Trace Panel
      traceMeta.textContent = isBatch ? t.traceMetaBatch : t.traceMetaSingle;
      traceList.innerHTML = '';
      if (res.k === 0) {
        traceList.appendChild(el('li', 'mks-empty', t.emptyState));
      } else if (isBatch) {
        var batchItem = el('li', 'mks-trace-item');
        batchItem.appendChild(el('span', 'mks-trace-turn', t.turnPrefix + ' 1'));
        batchItem.appendChild(el('span', 'mks-trace-cmd', 'rg -n -e ' + activeKws.join(' -e ') + '  ->  dedupe & rank'));
        batchItem.appendChild(el('span', 'mks-trace-out', fmt(t.filesFound, { n: res.uniqueCount })));
        traceList.appendChild(batchItem);
      } else {
        var seen = {};
        activeKws.forEach(function (kw, idx) {
          var hitsForKw = scData.files.filter(function (f) {
            return f.hits.indexOf(kw) >= 0;
          });
          var dupCount = 0;
          hitsForKw.forEach(function (f) {
            if (seen[f.path]) dupCount += 1;
            seen[f.path] = true;
          });
          var item = el('li', 'mks-trace-item');
          item.appendChild(el('span', 'mks-trace-turn', t.turnPrefix + ' ' + (idx + 1)));
          item.appendChild(el('span', 'mks-trace-cmd', 'grep_search("' + kw + '")'));
          var outText = fmt(t.filesFound, { n: hitsForKw.length });
          if (dupCount > 0) {
            outText += ' ' + fmt(t.dupsNote, { d: dupCount });
          }
          item.appendChild(el('span', 'mks-trace-out', outText));
          traceList.appendChild(item);
        });
      }

      // Update Hit-Matrix Table
      matrixMeta.textContent = isBatch ? t.matrixMetaBatch : t.matrixMetaSingle;
      tableWrap.innerHTML = '';
      if (res.k === 0 || res.matched.length === 0) {
        tableWrap.appendChild(el('p', 'mks-empty', t.emptyState));
      } else {
        var rows = isBatch ? res.ranked : res.matched;
        var table = el('table', 'mks-table');
        var thead = el('thead');
        var headRow = el('tr', 'mks-tr');
        headRow.appendChild(el('th', 'mks-th', t.thRank));
        headRow.appendChild(el('th', 'mks-th', t.thFile));
        activeKws.forEach(function (kw) {
          headRow.appendChild(el('th', 'mks-th mks-th-kw', kw));
        });
        headRow.appendChild(el('th', 'mks-th', t.thHits));
        headRow.appendChild(el('th', 'mks-th', t.thContext));
        thead.appendChild(headRow);
        table.appendChild(thead);

        var tbody = el('tbody');
        var topHits = res.ranked[0].hitCount;
        rows.forEach(function (row, idx) {
          var tr = el('tr', 'mks-tr' + (isBatch && row.hitCount === topHits ? ' is-top-hit' : ''));
          tr.appendChild(el('td', 'mks-td', isBatch ? '#' + (idx + 1) : '—'));

          var fileTd = el('td', 'mks-td');
          fileTd.appendChild(el('span', 'mks-file-path', row.path));
          fileTd.appendChild(el('span', 'mks-file-note', row.note));
          tr.appendChild(fileTd);

          activeKws.forEach(function (kw) {
            var hasHit = row.matchedKws.indexOf(kw) >= 0;
            var kwTd = el('td', 'mks-td mks-td-kw');
            kwTd.appendChild(el('span', 'mks-hit-dot' + (hasHit ? ' is-hit' : ''), hasHit ? '✓' : '·'));
            tr.appendChild(kwTd);
          });

          tr.appendChild(el('td', 'mks-td', row.hitCount + '/' + res.k));

          var ctxTd = el('td', 'mks-td');
          var badgeText = isBatch ? t.ctxOnce : fmt(t.ctxDup, { n: row.hitCount });
          var badge = el('span', 'mks-score-badge' + (!isBatch && row.hitCount > 1 ? ' is-dup' : ''), badgeText);
          ctxTd.appendChild(badge);
          tr.appendChild(ctxTd);

          tbody.appendChild(tr);
        });
        table.appendChild(tbody);
        tableWrap.appendChild(table);
      }

      // Update Takeaway Box
      if (res.k === 0 || res.ranked.length === 0) {
        takeawayStat.textContent = '0/0';
        takeawayText.textContent = t.takeawayEmpty;
      } else {
        var topRow = res.ranked[0];
        var pctSaved = res.singleTokens > 0
          ? Math.max(0, Math.round(((res.singleTokens - res.batchTokens) / res.singleTokens) * 100))
          : 0;
        if (isBatch) {
          takeawayStat.textContent = fmt(t.takeawayStatBatch, {
            hits: topRow.hitCount,
            total: res.k,
            pct: pctSaved
          });
          takeawayText.textContent = fmt(t.takeawayBatch, {
            k: res.k,
            topFile: topRow.path,
            topHits: topRow.hitCount
          });
        } else {
          takeawayStat.textContent = fmt(t.takeawayStatSingle, {
            dups: res.duplicateEntries,
            turns: res.singleRounds
          });
          takeawayText.textContent = fmt(t.takeawaySingle, {
            k: res.k,
            turns: res.singleRounds,
            topFile: topRow.path,
            topHits: topRow.hitCount,
            tokens: res.singleTokens.toLocaleString()
          });
        }
      }
    }

    render();
  }

  function boot() {
    var labs = document.querySelectorAll('[data-mks-lab]');
    if (!labs || !labs.length) return;
    for (var i = 0; i < labs.length; i++) {
      initLab(labs[i]);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
