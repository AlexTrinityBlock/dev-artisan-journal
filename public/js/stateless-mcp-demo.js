/* Stateless MCP (2026-07-28) Interactive Labs
 * Zero dependencies, gracefully localized via data-lang="en" | "zh-hant" | "zh-hans"
 * Grounded verbatim in MCP 2026-07-28 spec & official blog posts
 */
(function () {
  'use strict';

  function esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  /* =========================================================================
   * LAB 01: STATEFUL (2025-11-25) vs STATELESS (2026-07-28) SIMULATOR
   * ========================================================================= */
  var SIM_I18N = {
    en: {
      routeStateful: 'Sticky route pinned to Pod A via Mcp-Session-Id (shared session store required for failover)',
      routeStatefulDead: 'Pod A restarted! Sticky session 1868a90c lost in memory → follow-up requests fail with 404!',
      routeStatefulEdge: 'Serverless Cold-Start: every POST lands on a fresh isolate → in-memory session cannot survive!',
      routeStateless: 'Plain Round-Robin L7 Load Balancer · routing on Mcp-Method & Mcp-Name headers · zero session store',
      routeStatelessDead: 'Pod A restarted, but requests carry full _meta → LB cleanly serves on Pod B / Pod C (200 OK)!',
      routeStatelessEdge: 'Serverless / Edge Workers: every cold isolate handles any POST independently with 200 OK!',
      storeStateful: 'SHARED SESSION STORE (Redis / Sticky State) — Required in 2025-11-25 for horizontal scale',
      storeStateless: 'NO SHARED SESSION STORE — Protocol layer is 100% stateless in 2026-07-28',
      podReady: 'READY',
      podHit: 'SERVED',
      podPinned: 'PINNED',
      podDead: 'RESTARTED',
      podErr: '404 MISS',
      podEphemeral: 'FRESH ISOLATE',
      metaPinned: 'Holds session 1868a90c',
      metaIdle: 'Idle / unused by sticky client',
      metaDead: 'Memory wiped on restart',
      metaAny: 'Stateless worker · reads _meta',
      metaEdge: 'Cold serverless Worker / Lambda',
      initFirstNote: 'In 2025-11-25, you MUST run initialize first to mint an Mcp-Session-Id before calling tools/list or tools/call.',
      initOkStateful: 'Handshake completed! Pod A minted Mcp-Session-Id: 1868a90c-3a3f-4f5b. Every future call is now pinned to Pod A.',
      discoverOkStateless: 'Optional server/discover succeeded on {pod}! Returned capabilities + ttlMs: 300000. You could also skip this and call tools/call directly.',
      listOkStateful: 'tools/list served by pinned Pod A using Mcp-Session-Id (no standard ttlMs cache contract).',
      listOkStateless: 'tools/list served by {pod} with deterministic tool order, ttlMs: 300000, cacheScope: "public" — protects upstream LLM prompt caches!',
      callOkStateful: 'tools/call (search) served by pinned Pod A via Mcp-Session-Id. Load balancer had to parse JSON or rely on sticky cookies.',
      callOkStateless: 'Self-contained POST served by {pod}! Gateway routed directly on Mcp-Method: tools/call & Mcp-Name: search without parsing JSON.',
      elicitStatefulOk: 'Pod A is holding an SSE stream open while pushing elicitation/create ("Delete 3 files?"). If Pod A restarts or times out, the entire call fails!',
      elicitStatefulFail: '404 / Stream Dropped! In 2025-11-25, server-initiated elicitation requires a pinned open SSE pipe on Pod A — impossible across restarts or serverless cold starts.',
      elicitStateless1: 'MRTR Trip 1 on {pod}: returned 200 OK with resultType: "input_required" + opaque requestState and closed HTTP cleanly! Click again to send Trip 2 with user approval.',
      elicitStateless2: 'MRTR Trip 2 on {pod}: client echoed requestState + inputResponses ({confirm: true}) → DIFFERENT node completed the call with resultType: "complete"!',
      errNoSession: '400 / 404 Session Missing: 2025-11-25 requires an active Mcp-Session-Id from initialize first.',
      errSessionLost: '404 Session Not Found! Pod A lost session 1868a90c (restarted or routed to a cold isolate). Client must re-run initialize from scratch.',
      readyHint: 'Choose a protocol version above, then fire requests or trigger Pod A Restart / Serverless Cold-Start to compare routing behavior live.',
      logEmpty: 'Click any RPC button above to send a live simulated request…'
    },
    'zh-hant': {
      routeStateful: '透過 Mcp-Session-Id 黏性路由固定在 Pod A（橫向擴展需額外維護共享 Session Store）',
      routeStatefulDead: 'Pod A 已重啟！記憶體中的 Session 1868a90c 消失 → 後續請求直接回傳 404！',
      routeStatefulEdge: 'Serverless 冷啟動模式：每次 POST 都落在全新 Isolate → 記憶體 Session 無法存活！',
      routeStateless: '標準 Round-Robin L7 負載平衡 · 直接依 Mcp-Method / Mcp-Name 標頭路由 · 零 Session Store',
      routeStatelessDead: '即使 Pod A 重啟，請求本身自帶完整 _meta → 負載平衡器無縫轉給 Pod B / Pod C（200 OK）！',
      routeStatelessEdge: 'Serverless / Edge Workers：每個冷啟動節點都能獨立完成 POST 請求（100% 200 OK）！',
      storeStateful: '共享 SESSION 儲存層（Redis / 黏性狀態）— 2025-11-25 水平擴展不可或缺的沉重依賴',
      storeStateless: '無須共享 SESSION 儲存層 — 2026-07-28 協定層徹底無狀態',
      podReady: '就緒',
      podHit: '已處理',
      podPinned: '已綁定',
      podDead: '已重啟',
      podErr: '404 失敗',
      podEphemeral: '冷啟動實例',
      metaPinned: '持有 Session 1868a90c',
      metaIdle: '閒置（被黏性路由跳過）',
      metaDead: '重啟後記憶體狀態清空',
      metaAny: '無狀態節點 · 直接讀取 _meta',
      metaEdge: '無伺服器 Worker / Lambda',
      initFirstNote: '在 2025-11-25 規格中，必須先送出 initialize 取得 Mcp-Session-Id，才能呼叫 tools/list 或 tools/call。',
      initOkStateful: '交握完成！Pod A 核發了 Mcp-Session-Id: 1868a90c-3a3f-4f5b，之後每筆請求都被綁死在 Pod A。',
      discoverOkStateless: '選配的 server/discover 已由 {pod} 完成！回傳能力清單與 ttlMs: 300000；你也可以完全略過這步直接呼叫 tools/call。',
      listOkStateful: 'tools/list 由綁定的 Pod A 透過 Mcp-Session-Id 回應（無標準 ttlMs 快取契約）。',
      listOkStateless: 'tools/list 由 {pod} 完成，回傳確定性排序清單、ttlMs: 300000 與 cacheScope: "public" — 保護上游 LLM Prompt Cache！',
      callOkStateful: 'tools/call (search) 透過 Mcp-Session-Id 送回 Pod A；閘道若想分流或限流還必須解析 JSON Body。',
      callOkStateless: '自包含 POST 由 {pod} 直接完成！閘道免解析 JSON，直接讀取 Mcp-Method: tools/call 與 Mcp-Name: search 即可路由。',
      elicitStatefulOk: 'Pod A 正被迫撐住一條 SSE 長連線反向推送 elicitation/create（「刪除 3 個檔案？」）。只要重啟或逾時整筆呼叫就會中斷！',
      elicitStatefulFail: '404 / 串流中斷！2025-11-25 的伺服器反問仰賴綁定在 Pod A 的長連線 SSE，遇到重啟或 Serverless 冷啟動立刻失敗。',
      elicitStateless1: 'MRTR 第 1 輪由 {pod} 回應：回傳 200 OK（resultType: "input_required" + requestState）並立即關閉 HTTP 連線！再點一次送出使用者確認後的第 2 輪。',
      elicitStateless2: 'MRTR 第 2 輪由 {pod} 接手完成！客戶端帶回 requestState 與 inputResponses（confirm: true），換成不同節點也順利回傳 resultType: "complete"！',
      errNoSession: '400 / 404 缺少 Session：2025-11-25 要求先完成 initialize 交握取得 Mcp-Session-Id。',
      errSessionLost: '404 Session Not Found！Pod A 的 Session 1868a90c 已遺失（節點重啟或冷啟動），客戶端被迫重新交握。',
      readyHint: '切換上方協定版本，點擊送出不同 JSON-RPC 請求，並試著觸發「重啟 Pod A」或「Serverless 冷啟動」觀察真實差異。',
      logEmpty: '點擊上方任一 RPC 按鈕開始模擬封包路由…'
    },
    'zh-hans': {
      routeStateful: '通过 Mcp-Session-Id 粘性路由固定在 Pod A（横向扩展需额外维护共享 Session Store）',
      routeStatefulDead: 'Pod A 已重启！内存中的 Session 1868a90c 丢失 → 后续请求直接返回 404！',
      routeStatefulEdge: 'Serverless 冷启动模式：每次 POST 都落到全新 Isolate → 内存 Session 无法存活！',
      routeStateless: '普通 Round-Robin L7 负载均衡 · 直接按 Mcp-Method / Mcp-Name 请求头路由 · 零 Session Store',
      routeStatelessDead: '即使 Pod A 重启，请求本身自带完整 _meta → 负载均衡器无缝转发给 Pod B / Pod C（200 OK）！',
      routeStatelessEdge: 'Serverless / Edge Workers：每个冷启动实例都能独立处理 POST 请求（100% 200 OK）！',
      storeStateful: '共享 SESSION 存储层（Redis / 粘性状态）— 2025-11-25 水平扩展不得不背负的依赖',
      storeStateless: '无需共享 SESSION 存储层 — 2026-07-28 协议层彻底无状态',
      podReady: '就绪',
      podHit: '已处理',
      podPinned: '已绑定',
      podDead: '已重启',
      podErr: '404 失败',
      podEphemeral: '冷启动实例',
      metaPinned: '持有 Session 1868a90c',
      metaIdle: '闲置（被粘性路由跳过）',
      metaDead: '重启后内存状态清空',
      metaAny: '无状态节点 · 直接读取 _meta',
      metaEdge: '无服务器 Worker / Lambda',
      initFirstNote: '在 2025-11-25 规范中，必须先发送 initialize 拿到 Mcp-Session-Id，才能调用 tools/list 或 tools/call。',
      initOkStateful: '握手完成！Pod A 签发了 Mcp-Session-Id: 1868a90c-3a3f-4f5b，后续每次调用都被绑定在 Pod A。',
      discoverOkStateless: '可选的 server/discover 已由 {pod} 完成！返回能力列表与 ttlMs: 300000；你也可以直接跳过这一步调用 tools/call。',
      listOkStateful: 'tools/list 由绑定的 Pod A 凭 Mcp-Session-Id 响应（无标准 ttlMs 缓存契约）。',
      listOkStateless: 'tools/list 由 {pod} 完成，返回确定性排序列表、ttlMs: 300000 与 cacheScope: "public" — 稳定上游 LLM Prompt Cache！',
      callOkStateful: 'tools/call (search) 凭 Mcp-Session-Id 发回 Pod A；网关若要路由或限流还必须解析 JSON Body。',
      callOkStateless: '自包含 POST 由 {pod} 直接完成！网关免解析 JSON，直接读 Mcp-Method: tools/call 和 Mcp-Name: search 即可路由。',
      elicitStatefulOk: 'Pod A 被迫撑住一条 SSE 长连接反向推送 elicitation/create（“删除 3 个文件？”）。只要重启或超时整次调用就会失败！',
      elicitStatefulFail: '404 / 流中断！2025-11-25 的服务端反问依赖绑定在 Pod A 的长连接 SSE，遇到重启或 Serverless 冷启动立刻失败。',
      elicitStateless1: 'MRTR 第 1 轮由 {pod} 响应：返回 200 OK（resultType: "input_required" + requestState）并立刻关闭 HTTP 连接！再点一次发送用户确认后的第 2 轮。',
      elicitStateless2: 'MRTR 第 2 轮由 {pod} 接手完成！客户端带回 requestState 与 inputResponses（confirm: true），换到不同节点也顺利返回 resultType: "complete"！',
      errNoSession: '400 / 404 缺少 Session：2025-11-25 要求先完成 initialize 握手获取 Mcp-Session-Id。',
      errSessionLost: '404 Session Not Found！Pod A 的 Session 1868a90c 已丢失（节点重启或冷启动），客户端被迫重新握手。',
      readyHint: '切换上方协议版本，点击发送不同 JSON-RPC 请求，并尝试触发“重启 Pod A”或“Serverless 冷启动”观察真实差异。',
      logEmpty: '点击上方任一 RPC 按钮开始模拟请求路由…'
    }
  };

  function initSimulator(root) {
    var lang = root.getAttribute('data-lang') || 'en';
    var T = SIM_I18N[lang] || SIM_I18N.en;

    var state = {
      mode: 'stateless', // 'stateful' | 'stateless'
      podADead: false,
      edgeMode: false,
      hasSession: false,
      mrtrPending: false,
      rrIdx: 0,
      reqCount: 0,
      okCount: 0,
      storeOps: 0,
      lastHitPod: -1,
      lastErrPod: -1,
      logs: []
    };

    var modeBtns = root.querySelectorAll('[data-smcp-mode]');
    var rpcBtns = root.querySelectorAll('[data-smcp-rpc]');
    var faultBtns = root.querySelectorAll('[data-smcp-fault]');
    var routeEl = root.querySelector('[data-smcp-route]');
    var storeEl = root.querySelector('[data-smcp-store]');
    var nodesEl = root.querySelector('[data-smcp-nodes]');
    var reqPre = root.querySelector('[data-smcp-wire-req]');
    var resPre = root.querySelector('[data-smcp-wire-res]');
    var resStatusEl = root.querySelector('[data-smcp-wire-status]');
    var noteEl = root.querySelector('[data-smcp-note]');
    var logEl = root.querySelector('[data-smcp-log]');
    var outReqs = root.querySelector('[data-smcp-m="reqs"]');
    var outRate = root.querySelector('[data-smcp-m="rate"]');
    var outOps = root.querySelector('[data-smcp-m="ops"]');
    var outMode = root.querySelector('[data-smcp-m="mode"]');

    var podNames = ['Pod A', 'Pod B', 'Pod C'];

    function pickHealthyPod() {
      for (var step = 0; step < 3; step++) {
        var idx = (state.rrIdx + step) % 3;
        if (!(idx === 0 && state.podADead)) {
          state.rrIdx = (idx + 1) % 3;
          return idx;
        }
      }
      return 1;
    }

    function renderTopology() {
      // Mode buttons
      modeBtns.forEach(function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-smcp-mode') === state.mode ? 'true' : 'false');
      });
      // Fault buttons
      faultBtns.forEach(function (b) {
        var f = b.getAttribute('data-smcp-fault');
        if (f === 'kill-a') b.setAttribute('aria-pressed', state.podADead ? 'true' : 'false');
        if (f === 'edge') b.setAttribute('aria-pressed', state.edgeMode ? 'true' : 'false');
      });

      // Route banner + store bar
      if (state.mode === 'stateful') {
        routeEl.textContent = state.edgeMode
          ? T.routeStatefulEdge
          : (state.podADead ? T.routeStatefulDead : T.routeStateful);
        storeEl.textContent = T.storeStateful;
        storeEl.className = 'smcp-store-bar';
      } else {
        routeEl.textContent = state.edgeMode
          ? T.routeStatelessEdge
          : (state.podADead ? T.routeStatelessDead : T.routeStateless);
        storeEl.textContent = T.storeStateless;
        storeEl.className = 'smcp-store-bar smcp-store-bar--gone';
      }

      // Render 3 nodes
      var html = '';
      for (var i = 0; i < 3; i++) {
        var cls = 'smcp-node';
        var st = T.podReady;
        var meta = state.edgeMode ? T.metaEdge : T.metaAny;

        if (i === 0 && state.podADead) {
          cls += ' smcp-node--dead';
          st = T.podDead;
          meta = T.metaDead;
        } else if (state.lastErrPod === i) {
          cls += ' smcp-node--err';
          st = T.podErr;
          meta = state.edgeMode ? T.metaEdge : T.metaDead;
        } else if (state.lastHitPod === i) {
          cls += ' smcp-node--hit';
          st = T.podHit;
          meta = state.mode === 'stateful'
            ? (state.hasSession && i === 0 ? T.metaPinned : T.metaAny)
            : (state.edgeMode ? T.metaEdge : T.metaAny);
        } else if (state.mode === 'stateful') {
          if (i === 0 && state.hasSession && !state.edgeMode) {
            cls += ' smcp-node--pinned';
            st = T.podPinned;
            meta = T.metaPinned;
          } else {
            meta = state.edgeMode ? T.metaEdge : T.metaIdle;
          }
        }

        var label = state.edgeMode ? ('Worker #' + (i + 1)) : podNames[i];
        html += '<div class="' + cls + '">' +
          '<div class="smcp-node-head">' +
            '<span class="smcp-node-name">' + esc(label) + '</span>' +
            '<span class="smcp-node-state">' + esc(st) + '</span>' +
          '</div>' +
          '<p class="smcp-node-meta">' + esc(meta) + '</p>' +
        '</div>';
      }
      nodesEl.innerHTML = html;

      // Metrics
      outReqs.textContent = String(state.reqCount);
      outRate.textContent = state.reqCount === 0 ? '—' : Math.round((state.okCount / state.reqCount) * 100) + '%';
      outOps.textContent = String(state.storeOps);
      outMode.textContent = state.mode === 'stateful' ? '2025-11-25' : '2026-07-28';

      // Logs
      if (!state.logs.length) {
        logEl.innerHTML = '<div class="smcp-log-row"><span>' + esc(T.logEmpty) + '</span></div>';
      } else {
        logEl.innerHTML = state.logs.slice(0, 6).map(function (entry) {
          var badgeCls = entry.ok ? 'smcp-log-status smcp-log-status--ok' : 'smcp-log-status smcp-log-status--err';
          return '<div class="smcp-log-row"><span>' + esc(entry.text) + '</span><span class="' + badgeCls + '">' + esc(entry.status) + '</span></div>';
        }).join('');
      }
    }

    function pushLog(text, status, ok) {
      state.logs.unshift({ text: text, status: status, ok: ok });
      if (state.logs.length > 10) state.logs.pop();
    }

    function sendRpc(rpc) {
      state.reqCount += 1;
      state.lastHitPod = -1;
      state.lastErrPod = -1;

      var reqText = '';
      var resText = '';
      var status = '200 OK';
      var ok = true;
      var note = '';

      if (state.mode === 'stateful') {
        if (rpc === 'init') {
          if (state.podADead && !state.edgeMode) {
            state.podADead = false; // fresh pod comes up for new session
          }
          state.hasSession = true;
          state.storeOps += 1;
          state.lastHitPod = 0;
          reqText =
            'POST /mcp HTTP/1.1\n' +
            'Content-Type: application/json\n\n' +
            '{"jsonrpc":"2.0","id":' + state.reqCount + ',"method":"initialize",\n' +
            ' "params":{"protocolVersion":"2025-11-25","capabilities":{},\n' +
            '           "clientInfo":{"name":"my-app","version":"1.0"}}}';
          resText =
            'HTTP/1.1 200 OK\n' +
            'Mcp-Session-Id: 1868a90c-3a3f-4f5b\n\n' +
            '{"jsonrpc":"2.0","id":' + state.reqCount + ',"result":{"protocolVersion":"2025-11-25",\n' +
            ' "capabilities":{"tools":{}},"serverInfo":{"name":"mcp-srv"}}}';
          note = T.initOkStateful;
          pushLog('#0' + state.reqCount + ' initialize → Pod A (minted Mcp-Session-Id)', '200 OK', true);
        } else {
          state.storeOps += 1;
          var methodLabel = rpc === 'list' ? 'tools/list' : (rpc === 'elicit' ? 'tools/call (delete_files)' : 'tools/call (search)');
          reqText =
            'POST /mcp HTTP/1.1\n' +
            (state.hasSession ? 'Mcp-Session-Id: 1868a90c-3a3f-4f5b\n' : '/* Missing Mcp-Session-Id! */\n') +
            'Content-Type: application/json\n\n' +
            (rpc === 'list'
              ? '{"jsonrpc":"2.0","id":' + state.reqCount + ',"method":"tools/list","params":{}}'
              : '{"jsonrpc":"2.0","id":' + state.reqCount + ',"method":"tools/call",\n "params":{"name":"' + (rpc === 'elicit' ? 'delete_files' : 'search') + '","arguments":{"q":"otters"}}}');

          if (!state.hasSession) {
            ok = false;
            status = '400 NO SESSION';
            state.lastErrPod = 0;
            resText = 'HTTP/1.1 400 Bad Request\n\n{"error":{"code":-32600,"message":"Session not initialized. Call initialize first."}}';
            note = T.errNoSession;
            pushLog('#0' + state.reqCount + ' ' + methodLabel + ' → Rejected (no handshake)', '400 ERR', false);
          } else if (state.podADead || state.edgeMode) {
            ok = false;
            status = '404 SESSION LOST';
            state.lastErrPod = state.edgeMode ? pickHealthyPod() : 0;
            resText = 'HTTP/1.1 404 Not Found\n\n{"error":{"code":-32001,"message":"Unknown Mcp-Session-Id: 1868a90c-3a3f-4f5b"}}';
            note = rpc === 'elicit' ? T.elicitStatefulFail : T.errSessionLost;
            pushLog('#0' + state.reqCount + ' ' + methodLabel + ' → Session lost on failover', '404 MISS', false);
          } else {
            state.lastHitPod = 0;
            if (rpc === 'list') {
              resText = 'HTTP/1.1 200 OK\n\n{"jsonrpc":"2.0","id":' + state.reqCount + ',"result":{"tools":[{"name":"search"},{"name":"delete_files"}]}}';
              note = T.listOkStateful;
              pushLog('#0' + state.reqCount + ' tools/list → Pinned Pod A', '200 OK', true);
            } else if (rpc === 'elicit') {
              resText =
                'HTTP/1.1 200 OK\nContent-Type: text/event-stream  /* HELD OPEN */\n\n' +
                'event: message\ndata: {"jsonrpc":"2.0","id":99,"method":"elicitation/create",\n' +
                '       "params":{"message":"Delete 3 files?"}}';
              note = T.elicitStatefulOk;
              pushLog('#0' + state.reqCount + ' delete_files → SSE stream held on Pod A', '200 SSE', true);
            } else {
              resText = 'HTTP/1.1 200 OK\n\n{"jsonrpc":"2.0","id":' + state.reqCount + ',"result":{"content":[{"type":"text","text":"3 results for otters"}]}}';
              note = T.callOkStateful;
              pushLog('#0' + state.reqCount + ' tools/call(search) → Pinned Pod A', '200 OK', true);
            }
          }
        }
      } else {
        // 2026-07-28 STATELESS MODE
        var podIdx = pickHealthyPod();
        var podLabel = state.edgeMode ? ('Worker #' + (podIdx + 1)) : podNames[podIdx];
        state.lastHitPod = podIdx;

        if (rpc === 'init') {
          reqText =
            'POST /mcp HTTP/1.1\n' +
            'MCP-Protocol-Version: 2026-07-28\n' +
            'Mcp-Method: server/discover\n' +
            'Content-Type: application/json\n\n' +
            '{"jsonrpc":"2.0","id":' + state.reqCount + ',"method":"server/discover",\n' +
            ' "params":{"_meta":{"io.modelcontextprotocol/protocolVersion":"2026-07-28"}}}';
          resText =
            'HTTP/1.1 200 OK\n\n' +
            '{"jsonrpc":"2.0","id":' + state.reqCount + ',"result":{"resultType":"complete",\n' +
            ' "supportedVersions":["2026-07-28"],"ttlMs":300000,"cacheScope":"public",\n' +
            ' "capabilities":{"tools":{},"extensions":{"io.modelcontextprotocol/tasks":{}}}}}';
          note = T.discoverOkStateless.replace('{pod}', podLabel);
          pushLog('#0' + state.reqCount + ' server/discover → ' + podLabel + ' (cacheable 300s)', '200 OK', true);
        } else if (rpc === 'list') {
          reqText =
            'POST /mcp HTTP/1.1\n' +
            'MCP-Protocol-Version: 2026-07-28\n' +
            'Mcp-Method: tools/list\n' +
            'Content-Type: application/json\n\n' +
            '{"jsonrpc":"2.0","id":' + state.reqCount + ',"method":"tools/list",\n' +
            ' "params":{"_meta":{"io.modelcontextprotocol/protocolVersion":"2026-07-28"}}}';
          resText =
            'HTTP/1.1 200 OK\n\n' +
            '{"jsonrpc":"2.0","id":' + state.reqCount + ',"result":{"resultType":"complete",\n' +
            ' "ttlMs":300000,"cacheScope":"public",\n' +
            ' "tools":[{"name":"delete_files"},{"name":"search"}]}}';
          note = T.listOkStateless.replace('{pod}', podLabel);
          pushLog('#0' + state.reqCount + ' tools/list → ' + podLabel + ' (ttlMs: 300000)', '200 OK', true);
        } else if (rpc === 'elicit') {
          if (!state.mrtrPending) {
            state.mrtrPending = true;
            reqText =
              'POST /mcp HTTP/1.1\n' +
              'MCP-Protocol-Version: 2026-07-28\n' +
              'Mcp-Method: tools/call\n' +
              'Mcp-Name: delete_files\n\n' +
              '{"jsonrpc":"2.0","id":' + state.reqCount + ',"method":"tools/call",\n' +
              ' "params":{"name":"delete_files","arguments":{"files":["a","b","c"]},\n' +
              '  "_meta":{"io.modelcontextprotocol/protocolVersion":"2026-07-28"}}}';
            resText =
              'HTTP/1.1 200 OK  /* Connection closes cleanly! */\n\n' +
              '{"resultType":"input_required",\n' +
              ' "inputRequests":{"confirm":{"type":"elicitation",\n' +
              '   "message":"Delete 3 files?","schema":{"type":"boolean"}}},\n' +
              ' "requestState":"eyJzdGVwIjoxLCJmaWxlcyI6WyJhIiwiYiIsImMiXX0="}';
            note = T.elicitStateless1.replace('{pod}', podLabel);
            pushLog('#0' + state.reqCount + ' MRTR Trip 1 → ' + podLabel + ' (input_required)', '200 MRTR', true);
          } else {
            state.mrtrPending = false;
            reqText =
              'POST /mcp HTTP/1.1\n' +
              'MCP-Protocol-Version: 2026-07-28\n' +
              'Mcp-Method: tools/call\n' +
              'Mcp-Name: delete_files\n\n' +
              '{"jsonrpc":"2.0","id":' + state.reqCount + ',"method":"tools/call",\n' +
              ' "params":{"name":"delete_files",\n' +
              '  "requestState":"eyJzdGVwIjoxLCJmaWxlcyI6WyJhIiwiYiIsImMiXX0=",\n' +
              '  "inputResponses":{"confirm":true}}}';
            resText =
              'HTTP/1.1 200 OK\n\n' +
              '{"jsonrpc":"2.0","id":' + state.reqCount + ',"result":{"resultType":"complete",\n' +
              ' "content":[{"type":"text","text":"Deleted 3 files safely on ' + podLabel + '."}]}}';
            note = T.elicitStateless2.replace('{pod}', podLabel);
            pushLog('#0' + state.reqCount + ' MRTR Trip 2 → ' + podLabel + ' (complete!)', '200 OK', true);
          }
        } else {
          reqText =
            'POST /mcp HTTP/1.1\n' +
            'MCP-Protocol-Version: 2026-07-28\n' +
            'Mcp-Method: tools/call\n' +
            'Mcp-Name: search\n\n' +
            '{"jsonrpc":"2.0","id":' + state.reqCount + ',"method":"tools/call",\n' +
            ' "params":{"name":"search","arguments":{"q":"otters"},\n' +
            '  "_meta":{"io.modelcontextprotocol/protocolVersion":"2026-07-28",\n' +
            '           "io.modelcontextprotocol/clientInfo":{"name":"my-app","version":"1.0"}}}}';
          resText =
            'HTTP/1.1 200 OK\n\n' +
            '{"jsonrpc":"2.0","id":' + state.reqCount + ',"result":{"resultType":"complete",\n' +
            ' "content":[{"type":"text","text":"3 results for otters"}],\n' +
            ' "_meta":{"io.modelcontextprotocol/serverInfo":{"name":"mcp-srv"}}}}';
          note = T.callOkStateless.replace('{pod}', podLabel);
          pushLog('#0' + state.reqCount + ' tools/call(search) → ' + podLabel + ' (header routed)', '200 OK', true);
        }
      }

      if (ok) state.okCount += 1;
      reqPre.textContent = reqText;
      resPre.textContent = resText;
      resStatusEl.textContent = status;
      noteEl.textContent = note;
      renderTopology();
    }

    modeBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        state.mode = b.getAttribute('data-smcp-mode');
        state.mrtrPending = false;
        state.lastHitPod = -1;
        state.lastErrPod = -1;
        noteEl.textContent = state.mode === 'stateful' ? T.initFirstNote : T.readyHint;
        renderTopology();
      });
    });

    rpcBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        sendRpc(b.getAttribute('data-smcp-rpc'));
      });
    });

    faultBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        var f = b.getAttribute('data-smcp-fault');
        if (f === 'kill-a') {
          state.podADead = !state.podADead;
          if (state.podADead) state.lastHitPod = -1;
        } else if (f === 'edge') {
          state.edgeMode = !state.edgeMode;
          state.lastHitPod = -1;
        } else if (f === 'reset') {
          state.podADead = false;
          state.edgeMode = false;
          state.hasSession = false;
          state.mrtrPending = false;
          state.reqCount = 0;
          state.okCount = 0;
          state.storeOps = 0;
          state.lastHitPod = -1;
          state.lastErrPod = -1;
          state.logs = [];
          noteEl.textContent = T.readyHint;
        }
        renderTopology();
      });
    });

    noteEl.textContent = T.readyHint;
    renderTopology();
  }

  /* =========================================================================
   * LAB 02: STATELESS CAPABILITY & MIGRATION DECISION WORKBENCH
   * ========================================================================= */
  var MATRIX_DATA = {
    tool: {
      sep: 'SEP-2575 · SEP-2567 · SEP-2243',
      en: {
        verdict: '100% Pure Stateless — Single Self-Contained POST',
        before: 'Required initialize → notifications/initialized handshake, storing Mcp-Session-Id, and routing every tools/call back to the session owner.',
        after: 'Fire tools/call directly on the very first request with MCP-Protocol-Version, Mcp-Method, Mcp-Name headers and _meta.io.modelcontextprotocol/*.',
        tip: 'Migration tip: Remove session middleware and validate that Mcp-Method / Mcp-Name match the JSON-RPC body (return -32020 HeaderMismatchError on mismatch).'
      },
      'zh-hant': {
        verdict: '100% 純無狀態 — 單一自包含 POST 直出',
        before: '必須先跑完 initialize → notifications/initialized 交握、取得 Mcp-Session-Id，後續每次 tools/call 都得送回持有 Session 的節點。',
        after: '第一筆請求即可直接打 tools/call，帶上 MCP-Protocol-Version、Mcp-Method、Mcp-Name 標頭與 _meta.io.modelcontextprotocol/*。',
        tip: '遷移重點：移除協定層 Session Middleware，並在伺服器端驗證 HTTP 標頭與 JSON Body 一致（不符時回傳 400 + -32020 HeaderMismatchError）。'
      },
      'zh-hans': {
        verdict: '100% 纯无状态 — 单次自包含 POST 直发',
        before: '必须先完成 initialize → notifications/initialized 握手、拿到 Mcp-Session-Id，后续每次 tools/call 都要路由回持有 Session 的节点。',
        after: '首个请求即可直接调用 tools/call，携带 MCP-Protocol-Version、Mcp-Method、Mcp-Name 请求头及 _meta.io.modelcontextprotocol/*。',
        tip: '迁移要点：移除协议层 Session 中间件，并在服务端校验 HTTP 头与 JSON Body 一致（不一致时返回 400 + -32020 HeaderMismatchError）。'
      },
      wire:
        'POST /mcp HTTP/1.1\n' +
        'MCP-Protocol-Version: 2026-07-28\n' +
        'Mcp-Method: tools/call\n' +
        'Mcp-Name: get_weather\n\n' +
        '{"jsonrpc":"2.0","id":1,"method":"tools/call",\n' +
        ' "params":{"name":"get_weather","arguments":{"location":"Taipei"},\n' +
        '  "_meta":{"io.modelcontextprotocol/protocolVersion":"2026-07-28",\n' +
        '           "io.modelcontextprotocol/clientCapabilities":{}}}}'
    },
    handle: {
      sep: 'SEP-2567 · EXPLICIT HANDLE PATTERN',
      en: {
        verdict: 'Stateless Protocol, Stateful App — Explicit Server-Minted Handle',
        before: 'Application state (shopping cart, browser tab, DB cursor) was silently hidden inside the transport Mcp-Session-Id.',
        after: 'A tool mints an explicit ID (e.g. basket_id: "b_123") stored in your app DB; the model sees it and passes it back as an ordinary tool argument.',
        tip: 'Why it is better: The LLM can now inspect, compare, and hand off multiple handles across tools instead of being trapped inside one opaque transport session.'
      },
      'zh-hant': {
        verdict: '協定無狀態、應用可有狀態 — 顯式 Handle 模式',
        before: '購物車、瀏覽器分頁或資料庫游標等應用狀態，被悄悄藏在傳輸層的 Mcp-Session-Id 裡，模型完全看不到。',
        after: '由工具主動核發明確的 Handle（如 basket_id: "b_123"）並存進自家資料庫，讓模型直接當成普通參數傳回後續工具。',
        tip: '為何比舊設計更強：模型現在能「看見」並同時操作多組 Handle，在不同工具間自由傳遞與推理，而不是被鎖死在單一隱藏 Session 中。'
      },
      'zh-hans': {
        verdict: '协议无状态、应用可有状态 — 显式 Handle 模式',
        before: '购物车、浏览器标签页或数据库游标等应用状态被悄悄藏在传输层的 Mcp-Session-Id 里，模型完全不可见。',
        after: '由工具显式签发 Handle（如 basket_id: "b_123"）并存入业务数据库，让模型直接作为普通参数传回后续工具。',
        tip: '为什么比旧设计更强：模型现在能“看见”并同时编排多个 Handle，在不同工具之间自由传递与推理，而不再被困在隐藏的传输 Session 里。'
      },
      wire:
        '// Step 1: Model calls create_basket() → Server returns:\n' +
        '{"resultType":"complete","structuredContent":{"basket_id":"b_123"}}\n\n' +
        '// Step 2: Model threads basket_id into add_item() on ANY pod:\n' +
        '{"jsonrpc":"2.0","id":2,"method":"tools/call",\n' +
        ' "params":{"name":"add_item","arguments":{"basket_id":"b_123","sku":"BOOK-42"}}}'
    },
    mrtr: {
      sep: 'SEP-2322 · SEP-2260 · MRTR',
      en: {
        verdict: 'Stateless Mid-Call Prompts — Multi Round-Trip Requests (MRTR)',
        before: 'Server held an HTTP/SSE response open and sent reverse JSON-RPC requests (elicitation/create, sampling/createMessage) back to the client.',
        after: 'Server returns resultType: "input_required" with inputRequests + requestState and closes HTTP. Client collects user input and retries on ANY node with inputResponses.',
        tip: 'Production win: Supabase MCP uses MRTR to ask users for cost or destructive-SQL confirmation while running 100% statelessly on serverless edge infrastructure.'
      },
      'zh-hant': {
        verdict: '無狀態中途反問 — 多輪往返請求（MRTR）',
        before: '伺服器必須撐住一條 HTTP/SSE 長連線，中途反向對客戶端發起 elicitation/create 或 sampling/createMessage 請求。',
        after: '伺服器改回傳 resultType: "input_required"（含 inputRequests 與 requestState）並立刻關閉連線；客戶端問完使用者後，帶 inputResponses 重送給任意節點即可接續完成。',
        tip: '實戰亮點：Supabase MCP 正是靠 MRTR，在全無狀態架構下實現「建專案前確認費用、刪除資料前確認 SQL」的互動式把關。'
      },
      'zh-hans': {
        verdict: '无状态中途反问 — 多轮往返请求（MRTR）',
        before: '服务端必须保持一条 HTTP/SSE 长连接，中途反向向客户端发送 elicitation/create 或 sampling/createMessage 请求。',
        after: '服务端改为返回 resultType: "input_required"（含 inputRequests 与 requestState）并立刻关闭连接；客户端拿到用户回复后，携 inputResponses 重发给任意节点即可完成。',
        tip: '实战亮点：Supabase MCP 正是借助 MRTR，在全无状态架构下实现了“创建项目前确认费用、删库前确认 SQL”的交互式审批。'
      },
      wire:
        '// Server returns (HTTP connection ends cleanly):\n' +
        '{\n' +
        '  "resultType": "input_required",\n' +
        '  "inputRequests": {\n' +
        '    "confirm": { "type": "elicitation", "message": "Delete 3 files?", "schema": { "type": "boolean" } }\n' +
        '  },\n' +
        '  "requestState": "eyJzdGVwIjoxLCJmaWxlcyI6WyJhIiwiYiIsImMiXX0="\n' +
        '}'
    },
    tasks: {
      sep: 'SEP-2663 · SEP-2133 · TASKS EXTENSION',
      en: {
        verdict: 'Long-Running Work — Official io.modelcontextprotocol/tasks Extension',
        before: 'Experimental core Tasks API in 2025-11-25 used blocking tasks/result and session-scoped tasks/list.',
        after: 'Graduated to an official opt-in extension (contributed with AWS). Server can return a task handle unsolicited; client polls tasks/get, feeds input via tasks/update, or cancels via tasks/cancel. tasks/list is removed.',
        tip: 'Why tasks/list was removed: Without protocol-level sessions, a global list of tasks cannot be safely scoped per connection.'
      },
      'zh-hant': {
        verdict: '長耗時背景工作 — 官方 io.modelcontextprotocol/tasks 擴充套件',
        before: '2025-11-25 的實驗性核心 Tasks API 採用阻塞式 tasks/result 與綁定 Session 的 tasks/list。',
        after: '升級為官方擴充套件（AWS 共同貢獻）。伺服器可在 tools/call 直接回傳任務 Handle，由客戶端用 tasks/get 輪詢、tasks/update 補件或 tasks/cancel 取消；tasks/list 因無狀態下無法安全隔離而移除。',
        tip: '遷移注意：曾對接 2025-11-25 實驗性 Tasks API 的專案，需改為在 capabilities.extensions 宣告 io.modelcontextprotocol/tasks 並切換至輪詢生命週期。'
      },
      'zh-hans': {
        verdict: '长耗时后台任务 — 官方 io.modelcontextprotocol/tasks 扩展',
        before: '2025-11-25 的实验性核心 Tasks API 使用阻塞式 tasks/result 与绑定 Session 的 tasks/list。',
        after: '毕业为官方扩展（AWS 共同贡献）。服务端可在 tools/call 直接返回任务 Handle，客户端通过 tasks/get 轮询、tasks/update 补充输入或 tasks/cancel 取消；tasks/list 因无状态下无法安全隔离而被移除。',
        tip: '迁移注意：曾接入 2025-11-25 实验性 Tasks API 的项目，需要在 capabilities.extensions 中声明 io.modelcontextprotocol/tasks 并切换到新的轮询生命周期。'
      },
      wire:
        '// Server advertises Tasks extension in server/discover:\n' +
        '{\n' +
        '  "capabilities": {\n' +
        '    "tools": {},\n' +
        '    "extensions": { "io.modelcontextprotocol/tasks": {} }\n' +
        '  }\n' +
        '}\n' +
        '// Lifecycle: tools/call → task handle → tasks/get / tasks/update / tasks/cancel'
    },
    subs: {
      sep: 'SEP-2575 · SEP-2549 · SUBSCRIPTIONS & CACHE',
      en: {
        verdict: 'Change Notifications — Cache First (ttlMs) + Optional subscriptions/listen',
        before: 'Clients opened an HTTP GET SSE stream and called resources/subscribe per session to learn when tool/resource lists changed.',
        after: 'HTTP GET endpoint is removed. First, tools/list & resources/read carry ttlMs + cacheScope for smart caching. If real-time push is still required, open a single opt-in POST subscriptions/listen stream.',
        tip: 'Clean separation: Request-scoped progress (notifications/progress) still flows on that request’s own response stream — never on subscriptions/listen.'
      },
      'zh-hant': {
        verdict: '變更通知 — 優先用 ttlMs 快取，需要即時推送再開 subscriptions/listen',
        before: '客戶端過去必須開啟 HTTP GET SSE 串流並透過 resources/subscribe 綁定 Session 接收清單變更通知。',
        after: 'HTTP GET 端點正式移除！先靠 tools/list 與 resources/read 內建的 ttlMs + cacheScope 做高效快取；若真的需要即時推播，才透過單一 POST subscriptions/listen 明確訂閱。',
        tip: '職責分明：單次請求的進度回報（notifications/progress）依然只走該筆請求的回應串流，不會混進 subscriptions/listen。'
      },
      'zh-hans': {
        verdict: '变更通知 — 优先用 ttlMs 缓存，需要实时推送再开 subscriptions/listen',
        before: '客户端过去需要开启 HTTP GET SSE 流并通过 resources/subscribe 绑定 Session 来接收列表变更通知。',
        after: 'HTTP GET 端点正式移除！优先利用 tools/list 与 resources/read 自带的 ttlMs + cacheScope 做缓存；若确实需要实时推送，再通过单条 POST subscriptions/listen 显式订阅。',
        tip: '职责分明：单次请求的进度通知（notifications/progress）依然只走该请求的响应流，不会混入 subscriptions/listen。'
      },
      wire:
        '// Option A: Cacheable list response (SEP-2549)\n' +
        '{"resultType":"complete","ttlMs":300000,"cacheScope":"public","tools":[...]}\n\n' +
        '// Option B: Explicit opt-in push stream (SEP-2575)\n' +
        'POST /mcp  (Mcp-Method: subscriptions/listen)\n' +
        '{"method":"subscriptions/listen","params":{"subscribe":["toolsListChanged"]}}'
    },
    gateway: {
      sep: 'SEP-2243 · SEP-414 · HEADER ROUTING & OTEL',
      en: {
        verdict: 'Native API Gateway, WAF, Rate-Limiting & OpenTelemetry',
        before: 'Every RPC looked identical at HTTP layer (POST /mcp). Gateways needed expensive JSON body inspection (DPI) to rate-limit or route specific tools.',
        after: 'Mcp-Method and Mcp-Name are mandatory headers, plus optional x-mcp-header parameter mirroring (Mcp-Param-*) and standard W3C traceparent / tracestate / baggage in _meta.',
        tip: 'Security rule: Servers MUST verify headers against the JSON body and reject forged or mismatched headers with HTTP 400 + JSON-RPC -32020 (HeaderMismatchError).'
      },
      'zh-hant': {
        verdict: '原生對接 API 閘道、WAF、限流與 OpenTelemetry 追蹤',
        before: '過去所有呼叫在 HTTP 層都只看到 POST /mcp，閘道或 WAF 想針對特定工具限流或分流，就必須耗費 CPU 解析整個 JSON Body。',
        after: '強制要求 Mcp-Method 與 Mcp-Name 標頭，並支援以 x-mcp-header 映射工具參數為 Mcp-Param-* 標頭；同時在 _meta 鎖定 W3C traceparent / tracestate / baggage。',
        tip: '安全鐵則：Body 仍是唯一真實來源，伺服器必須比對標頭與 Body，若遭到竄改或不符須回傳 HTTP 400 與 JSON-RPC 錯誤碼 -32020（HeaderMismatchError）。'
      },
      'zh-hans': {
        verdict: '原生对接 API 网关、WAF、限流与 OpenTelemetry 追踪',
        before: '过去所有调用在 HTTP 层都只看到 POST /mcp，网关或 WAF 想针对特定工具限流或路由，就必须耗费 CPU 解析完整 JSON Body。',
        after: '强制要求 Mcp-Method 与 Mcp-Name 请求头，并支持用 x-mcp-header 将工具参数映射为 Mcp-Param-* 请求头；同时在 _meta 固定 W3C traceparent / tracestate / baggage。',
        tip: '安全铁律：Body 仍是唯一事实来源，服务端必须校验请求头与 Body 一致，发现篡改或不符必须返回 HTTP 400 与 JSON-RPC 错误码 -32020（HeaderMismatchError）。'
      },
      wire:
        'POST /mcp HTTP/1.1\n' +
        'MCP-Protocol-Version: 2026-07-28\n' +
        'Mcp-Method: tools/call\n' +
        'Mcp-Name: query_db\n' +
        'Mcp-Param-tenant: acme-prod   /* via x-mcp-header */\n\n' +
        '"_meta": { "traceparent": "00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01" }'
    },
    compat: {
      sep: 'SEP-2575 · DUAL-ERA COMPATIBILITY MATRIX',
      en: {
        verdict: 'Smooth Rollout — Dual-Era Server Serves Both 2026-07-28 & 2025-11-25',
        before: 'Fear of breaking older 2025-11-25 clients forced big-bang cutovers.',
        after: 'A Dual-Era server inspects the opening request on the same /mcp endpoint: modern _meta → served statelessly; legacy initialize → served under legacy session rules. Legacy HTTP+SSE has a 12-month deprecation window.',
        tip: 'Client detection rule: Dual-Era HTTP clients attempt a modern request first and inspect a 400 Bad Request body (modern error like -32022 vs. legacy error) before falling back to initialize.'
      },
      'zh-hant': {
        verdict: '平滑升級 — Dual-Era 伺服器同端點同時服務新舊世代客戶端',
        before: '擔心升級破壞舊版 2025-11-25 客戶端，常讓團隊卡在一次切換的風險中。',
        after: 'Dual-Era 伺服器可在同一個 /mcp 端點依首筆請求自動分流：帶新版 _meta 走無狀態模式；收到舊版 initialize 則走舊版 Session 流程。舊版 HTTP+SSE 也享有至少 12 個月棄用緩衝期。',
        tip: '客戶端偵測機制：Dual-Era HTTP 客戶端先送新版請求，若收到 400 Bad Request 則檢查錯誤碼（如新版 -32022 代表版本不符而非舊站），確認為舊伺服器後才退回 initialize。'
      },
      'zh-hans': {
        verdict: '平滑升级 — Dual-Era 服务端同端点兼容新旧两代客户端',
        before: '担心升级破坏旧版 2025-11-25 客户端，往往让团队陷入一刀切的风险。',
        after: 'Dual-Era 服务端可在同一个 /mcp 端点按首条请求自动分流：带新版 _meta 走无状态路径；收到旧版 initialize 则走旧版 Session 语义。旧版 HTTP+SSE 同样享有至少 12 个月弃用窗口。',
        tip: '客户端探测规则：Dual-Era HTTP 客户端先发现代请求，若收到 400 Bad Request 则检查错误体（如现代错误 -32022 表示版本不匹配而非旧服务），确认是旧服务端后再回退到 initialize。'
      },
      wire:
        '// Modern server rejecting an unknown version (HTTP 400):\n' +
        '{\n' +
        '  "jsonrpc": "2.0", "id": 1,\n' +
        '  "error": {\n' +
        '    "code": -32022,\n' +
        '    "message": "Unsupported protocol version",\n' +
        '    "data": { "supported": ["2026-07-28", "2025-11-25"], "requested": "1900-01-01" }\n' +
        '  }\n' +
        '}'
    }
  };

  function initMatrix(root) {
    var lang = root.getAttribute('data-lang') || 'en';
    var btns = root.querySelectorAll('[data-smcp-case]');
    var verdictEl = root.querySelector('[data-smcp-m-verdict]');
    var sepEl = root.querySelector('[data-smcp-m-sep]');
    var beforeEl = root.querySelector('[data-smcp-m-before]');
    var afterEl = root.querySelector('[data-smcp-m-after]');
    var wireEl = root.querySelector('[data-smcp-m-wire]');
    var tipEl = root.querySelector('[data-smcp-m-tip]');

    function selectCase(key) {
      var item = MATRIX_DATA[key] || MATRIX_DATA.tool;
      var loc = item[lang] || item.en;
      btns.forEach(function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-smcp-case') === key ? 'true' : 'false');
      });
      verdictEl.textContent = loc.verdict;
      sepEl.textContent = item.sep;
      beforeEl.textContent = loc.before;
      afterEl.textContent = loc.after;
      wireEl.textContent = item.wire;
      tipEl.textContent = loc.tip;
    }

    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        selectCase(b.getAttribute('data-smcp-case'));
      });
    });

    selectCase('tool');
  }

  function boot() {
    document.querySelectorAll('[data-smcp-sim]').forEach(initSimulator);
    document.querySelectorAll('[data-smcp-matrix]').forEach(initMatrix);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
