/* HTTP/1.1 Keep-Alive & Connection Pool Latency Simulator
 * Zero dependencies, localized via data-lang="en" | "zh-hant" | "zh-hans"
 */
(function () {
  'use strict';

  var API_BASE_MS = 180; // Constant baseline LLM first-token compute time

  var I18N = {
    en: {
      turnPrefix: 'T',
      turnsUnit: function (n) { return n + (n === 1 ? ' turn' : ' turns'); },
      tcp: 'TCP',
      tls: 'TLS',
      warm: '0ms',
      api: 'API',
      noteSingle: 'On turn 1 both approaches pay the same {handshake} ms TCP+TLS setup. The real savings start on turn 2 onward.',
      noteMulti: 'Across {turns} turns at {rtt} ms RTT ({tlsLabel}), re-instantiating the client wastes {badTotal} ms on TCP+TLS handshakes instead of {goodTotal} ms — a shared connection pool saves {saved} ms ({pct}% less setup overhead) and avoids {extra} unnecessary TLS handshakes.'
    },
    'zh-hant': {
      turnPrefix: '第',
      turnSuffix: '輪',
      turnsUnit: function (n) { return n + ' 輪'; },
      tcp: 'TCP',
      tls: 'TLS',
      warm: '0ms',
      api: 'API',
      noteSingle: '在第 1 輪時，兩者都需要跑完 {handshake} ms 的 TCP＋TLS 首次握手；真正的延遲差距從第 2 輪開始立刻拉開。',
      noteMulti: '在 {rtt} ms RTT（{tlsLabel}）下進行 {turns} 輪對話：每次新建 Client 會浪費 {badTotal} ms 在重複握手，而重用連線池只需 {goodTotal} ms —— 直接省下 {saved} ms（減少 {pct}% 握手開銷），並免除 {extra} 次重複 TLS 運算。'
    },
    'zh-hans': {
      turnPrefix: '第',
      turnSuffix: '轮',
      turnsUnit: function (n) { return n + ' 轮'; },
      tcp: 'TCP',
      tls: 'TLS',
      warm: '0ms',
      api: 'API',
      noteSingle: '在第 1 轮时，两者都需要完成 {handshake} ms 的 TCP＋TLS 首次握手；真正的延迟差距从第 2 轮开始立刻拉开。',
      noteMulti: '在 {rtt} ms RTT（{tlsLabel}）下进行 {turns} 轮对话：每次新建 Client 会浪费 {badTotal} ms 在重复握手，而复用连接池只需 {goodTotal} ms —— 直接省下 {saved} ms（减少 {pct}% 握手开销），并免除 {extra} 次重复 TLS 计算。'
    }
  };

  function fmtNum(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  function formatTemplate(tpl, vars) {
    return tpl.replace(/\{(\w+)\}/g, function (_, k) {
      return Object.prototype.hasOwnProperty.call(vars, k) ? vars[k] : '';
    });
  }

  function initSimulator(root) {
    var lang = root.getAttribute('data-lang') || 'en';
    var t = I18N[lang] || I18N.en;

    var state = {
      rtt: 160,
      tls: '1.3',
      turns: 5
    };

    var rttBtns = root.querySelectorAll('[data-hka-rtt]');
    var tlsBtns = root.querySelectorAll('[data-hka-tls]');
    var turnsInput = root.querySelector('[data-hka-turns]');
    var turnsLabel = root.querySelector('[data-hka-turns-val]');
    var replayBtn = root.querySelector('[data-hka-replay]');

    var badBarsEl = root.querySelector('[data-hka-bars="bad"]');
    var goodBarsEl = root.querySelector('[data-hka-bars="good"]');
    var noteEl = root.querySelector('[data-hka-note]');

    var mPerTurn = root.querySelector('[data-hka-m="per-turn"]');
    var mBadTotal = root.querySelector('[data-hka-m="bad-total"]');
    var mGoodTotal = root.querySelector('[data-hka-m="good-total"]');
    var mSaved = root.querySelector('[data-hka-m="saved"]');

    function turnLabel(idx) {
      if (t.turnSuffix) return t.turnPrefix + idx + t.turnSuffix;
      return t.turnPrefix + idx;
    }

    function render(animate) {
      var tcpMs = state.rtt;
      var tlsMs = state.tls === '1.2' ? state.rtt * 2 : state.rtt;
      var handshakeMs = tcpMs + tlsMs;
      var badTurnMs = handshakeMs + API_BASE_MS;
      var maxBarMs = Math.max(badTurnMs, 420);

      var badTotalHandshake = handshakeMs * state.turns;
      var goodTotalHandshake = handshakeMs;
      var savedMs = badTotalHandshake - goodTotalHandshake;
      var savedPct = state.turns > 1 ? Math.round((savedMs / badTotalHandshake) * 100) : 0;

      if (turnsLabel) turnsLabel.textContent = t.turnsUnit(state.turns);

      // Update active button states
      rttBtns.forEach(function (btn) {
        btn.setAttribute('aria-pressed', String(Number(btn.getAttribute('data-hka-rtt')) === state.rtt));
      });
      tlsBtns.forEach(function (btn) {
        btn.setAttribute('aria-pressed', String(btn.getAttribute('data-hka-tls')) === state.tls);
      });

      // Render Turn Bars
      var badHtml = [];
      var goodHtml = [];
      var tcpPct = (tcpMs / maxBarMs) * 100;
      var tlsPct = (tlsMs / maxBarMs) * 100;
      var apiPct = (API_BASE_MS / maxBarMs) * 100;

      for (var i = 1; i <= state.turns; i++) {
        var delayStyle = animate ? ' style="animation-delay:' + ((i - 1) * 55) + 'ms"' : '';
        var animClass = animate ? ' hka-row--anim' : '';

        badHtml.push(
          '<div class="hka-row' + animClass + '">' +
            '<span class="hka-row-turn">' + turnLabel(i) + '</span>' +
            '<div class="hka-row-bar"' + delayStyle + '>' +
              '<span class="hka-seg hka-seg--tcp" style="width:' + tcpPct.toFixed(1) + '%">' + (tcpPct >= 10 ? t.tcp : '') + '</span>' +
              '<span class="hka-seg hka-seg--tls" style="width:' + tlsPct.toFixed(1) + '%">' + (tlsPct >= 10 ? t.tls : '') + '</span>' +
              '<span class="hka-seg hka-seg--api" style="width:' + apiPct.toFixed(1) + '%">' + t.api + '</span>' +
            '</div>' +
            '<span class="hka-row-ms">' + fmtNum(badTurnMs) + 'ms</span>' +
          '</div>'
        );

        if (i === 1) {
          goodHtml.push(
            '<div class="hka-row' + animClass + '">' +
              '<span class="hka-row-turn">' + turnLabel(i) + '</span>' +
              '<div class="hka-row-bar"' + delayStyle + '>' +
                '<span class="hka-seg hka-seg--tcp" style="width:' + tcpPct.toFixed(1) + '%">' + (tcpPct >= 10 ? t.tcp : '') + '</span>' +
                '<span class="hka-seg hka-seg--tls" style="width:' + tlsPct.toFixed(1) + '%">' + (tlsPct >= 10 ? t.tls : '') + '</span>' +
                '<span class="hka-seg hka-seg--api" style="width:' + apiPct.toFixed(1) + '%">' + t.api + '</span>' +
              '</div>' +
              '<span class="hka-row-ms">' + fmtNum(badTurnMs) + 'ms</span>' +
            '</div>'
          );
        } else {
          goodHtml.push(
            '<div class="hka-row' + animClass + '">' +
              '<span class="hka-row-turn">' + turnLabel(i) + '</span>' +
              '<div class="hka-row-bar"' + delayStyle + '>' +
                '<span class="hka-seg hka-seg--warm">' + t.warm + '</span>' +
                '<span class="hka-seg hka-seg--api" style="width:' + apiPct.toFixed(1) + '%">' + t.api + '</span>' +
              '</div>' +
              '<span class="hka-row-ms">' + fmtNum(API_BASE_MS) + 'ms</span>' +
            '</div>'
          );
        }
      }

      if (badBarsEl) badBarsEl.innerHTML = badHtml.join('');
      if (goodBarsEl) goodBarsEl.innerHTML = goodHtml.join('');

      // Metrics
      if (mPerTurn) mPerTurn.textContent = '+' + fmtNum(handshakeMs) + ' ms';
      if (mBadTotal) mBadTotal.textContent = fmtNum(badTotalHandshake) + ' ms';
      if (mGoodTotal) mGoodTotal.textContent = fmtNum(goodTotalHandshake) + ' ms';
      if (mSaved) {
        mSaved.textContent = savedMs > 0
          ? fmtNum(savedMs) + ' ms (-' + savedPct + '%)'
          : '0 ms (0%)';
      }

      // Dynamic Note
      if (noteEl) {
        var tlsLabel = state.tls === '1.2' ? 'TLS 1.2' : 'TLS 1.3';
        var tpl = state.turns === 1 ? t.noteSingle : t.noteMulti;
        noteEl.textContent = formatTemplate(tpl, {
          handshake: fmtNum(handshakeMs),
          turns: String(state.turns),
          rtt: String(state.rtt),
          tlsLabel: tlsLabel,
          badTotal: fmtNum(badTotalHandshake),
          goodTotal: fmtNum(goodTotalHandshake),
          saved: fmtNum(savedMs),
          pct: String(savedPct),
          extra: String(state.turns - 1)
        });
      }
    }

    rttBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.rtt = Number(btn.getAttribute('data-hka-rtt')) || 160;
        render(true);
      });
    });

    tlsBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.tls = btn.getAttribute('data-hka-tls') === '1.2' ? '1.2' : '1.3';
        render(true);
      });
    });

    if (turnsInput) {
      turnsInput.addEventListener('input', function () {
        var v = Number(turnsInput.value);
        if (v >= 1 && v <= 10) {
          state.turns = v;
          render(false);
        }
      });
    }

    if (replayBtn) {
      replayBtn.addEventListener('click', function () {
        render(true);
      });
    }

    render(false);
  }

  function boot() {
    var nodes = document.querySelectorAll('[data-hka-sim]');
    for (var i = 0; i < nodes.length; i++) {
      initSimulator(nodes[i]);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
