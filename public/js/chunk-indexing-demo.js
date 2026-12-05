(() => {
  'use strict';

  const CHUNK_SIZE = 2000;

  const I18N = {
    en: {
      kicker: 'INTERACTIVE SIMULATOR // CHUNK INDEXING & REPLACE',
      title: 'Line-Based vs. Fixed-Chunk File Viewer & Replace Simulator',
      fixtureLabel: '1. TARGET FILE FIXTURE',
      fixtureMulti: 'config.ts (24 lines · 1.1 KB)',
      fixtureSingle: 'bundle.min.json (1 line · 48.1 KB)',
      modeLabel: '2. INDEXING STRATEGY',
      modeChunk: 'Fixed Chunks (2,000 chars)',
      modeLine: 'Line-Based (L1..L1)',
      metricLines: 'TOTAL LINES',
      metricChunks: 'TOTAL CHUNKS',
      metricLoaded: 'VIEWPORT CHARS',
      metricTokens: 'EST. TOKENS',
      overflowTag: 'OVERFLOW',
      navLabel: 'SLIDING VIEWPORT',
      prev: '← Prev',
      next: 'Next →',
      jumpMid: 'Jump to C-12',
      radiusLabel: 'window_radius (before / after)',
      viewerRangeChunk: (startId, endId, cStart, cEnd) =>
        `Viewport: ${startId}..${endId} (chars ${cStart.toLocaleString()}–${cEnd.toLocaleString()})`,
      viewerRangeLine: (lines, chars) =>
        `Line Read: start_line=1, end_line=1 (${lines} total line · ${chars.toLocaleString()} chars dumped)`,
      replaceLabel: '3. EXACT SUBSTRING REPLACE SIMULATOR',
      targetLabel: 'target',
      replacementLabel: 'replacement',
      runReplace: 'Run Replace()',
      resetBtn: 'Reset',
      statusChunkOk: (idx, cid) =>
        `✓ Replace() matched at char offset ${idx.toLocaleString()} inside ${cid}. Updated cleanly without line numbers.`,
      statusLineWarn: (len) =>
        `⚠ Line-based patching on a 1-line file must rewrite all ${len.toLocaleString()} chars on L1. Switch to Fixed Chunks + Replace().`,
      statusNotFound: '× Target substring not found in current file. Click Reset or check spelling.',
    },
    'zh-hant': {
      kicker: '互動模擬器 // 固定分塊索引與 REPLACE',
      title: '行索引 vs. 固定長度文件塊檢視與 Replace 模擬器',
      fixtureLabel: '1. 目標檔案範例',
      fixtureMulti: 'config.ts（24 行 · 1.1 KB）',
      fixtureSingle: 'bundle.min.json（單行 · 48.1 KB）',
      modeLabel: '2. 索引策略',
      modeChunk: '固定分塊（2,000 字元）',
      modeLine: '行索引（L1..L1）',
      metricLines: '總行數',
      metricChunks: '總塊數',
      metricLoaded: '視野字元數',
      metricTokens: '預估 TOKEN',
      overflowTag: '上下文爆倉',
      navLabel: '滑動視野控制',
      prev: '← 上一塊',
      next: '下一塊 →',
      jumpMid: '跳轉至 C-12',
      radiusLabel: 'window_radius（前後擴展塊數）',
      viewerRangeChunk: (startId, endId, cStart, cEnd) =>
        `當前視野：${startId}..${endId}（字元偏移 ${cStart.toLocaleString()}–${cEnd.toLocaleString()}）`,
      viewerRangeLine: (lines, chars) =>
        `行讀取：start_line=1, end_line=1（共 ${lines} 行 · 一次傾倒 ${chars.toLocaleString()} 字元）`,
      replaceLabel: '3. 精確子字串 REPLACE 模擬器',
      targetLabel: 'target（原字串）',
      replacementLabel: 'replacement（替換字串）',
      runReplace: '執行 Replace()',
      resetBtn: '重置',
      statusChunkOk: (idx, cid) =>
        `✓ Replace() 在字元偏移 ${idx.toLocaleString()}（${cid}）精確命中並完成替換，完全不依賴行號。`,
      statusLineWarn: (len) =>
        `⚠ 在單行檔案上使用行號修補，等同被迫重寫整行 ${len.toLocaleString()} 字元；改用固定分塊 + Replace() 可精準局部替換。`,
      statusNotFound: '× 找不到指定的 target 子字串，請點擊「重置」或檢查輸入。',
    },
    'zh-hans': {
      kicker: '交互模拟器 // 固定分块索引与 REPLACE',
      title: '行索引 vs. 固定长度文件块查看与 Replace 模拟器',
      fixtureLabel: '1. 目标文件示例',
      fixtureMulti: 'config.ts（24 行 · 1.1 KB）',
      fixtureSingle: 'bundle.min.json（单行 · 48.1 KB）',
      modeLabel: '2. 索引策略',
      modeChunk: '固定分块（2,000 字符）',
      modeLine: '行索引（L1..L1）',
      metricLines: '总行数',
      metricChunks: '总块数',
      metricLoaded: '视野字符数',
      metricTokens: '预估 TOKEN',
      overflowTag: '上下文爆仓',
      navLabel: '滑动视野控制',
      prev: '← 上一块',
      next: '下一块 →',
      jumpMid: '跳转至 C-12',
      radiusLabel: 'window_radius（前后扩展块数）',
      viewerRangeChunk: (startId, endId, cStart, cEnd) =>
        `当前视野：${startId}..${endId}（字符偏移 ${cStart.toLocaleString()}–${cEnd.toLocaleString()}）`,
      viewerRangeLine: (lines, chars) =>
        `行读取：start_line=1, end_line=1（共 ${lines} 行 · 一次倾倒 ${chars.toLocaleString()} 字符）`,
      replaceLabel: '3. 精确子串 REPLACE 模拟器',
      targetLabel: 'target（原字符串）',
      replacementLabel: 'replacement（替换字符串）',
      runReplace: '执行 Replace()',
      resetBtn: '重置',
      statusChunkOk: (idx, cid) =>
        `✓ Replace() 在字符偏移 ${idx.toLocaleString()}（${cid}）精确命中并完成替换，完全不依赖行号。`,
      statusLineWarn: (len) =>
        `⚠ 在单行文件上使用行号修补，等同被迫重写整行 ${len.toLocaleString()} 字符；改用固定分块 + Replace() 可精准局部替换。`,
      statusNotFound: '× 未找到指定的 target 子串，请点击“重置”或检查输入。',
    },
  };

  function buildMultilineFixture() {
    return [
      'export interface AgentIndexConfig {',
      '  strategy: "fixed-chunk" | "line-based";',
      '  chunkChars: number;',
      '  defaultRadius: number;',
      '  maxViewportTokens: number;',
      '  editPrimitive: "replace" | "patch-lines";',
      '}',
      '',
      'export const DEFAULT_CONFIG: AgentIndexConfig = {',
      '  strategy: "fixed-chunk",',
      '  chunkChars: 2000,',
      '  defaultRadius: 1,',
      '  maxViewportTokens: 2400,',
      '  editPrimitive: "replace",',
      '};',
      '',
      'export function clampRadius(radius: number): number {',
      '  if (radius < 0) return 0;',
      '  if (radius > 2) return 2;',
      '  return radius;',
      '}',
      '',
      '// Deterministic chunk IDs eliminate single-line context blowups.',
    ].join('\n');
  }

  function buildSinglelineFixture() {
    const items = [];
    for (let i = 0; i < 470; i++) {
      const id = String(i).padStart(3, '0');
      const timeout = i === 235 ? 3000 : 1500 + (i % 5) * 100;
      items.push(
        `{"id":"node-${id}","role":"worker","timeoutMs":${timeout},"path":"M0 0L120 0L120 40L0 40Z"}`
      );
    }
    return `{"bundle":"agent-graph-v4","nodes":[${items.join(',')}]}`;
  }

  function formatChunkId(idx) {
    return `C-${String(idx).padStart(2, '0')}`;
  }

  function sliceChunks(text) {
    const chunks = [];
    for (let i = 0; i < text.length; i += CHUNK_SIZE) {
      chunks.push({
        index: chunks.length,
        id: formatChunkId(chunks.length),
        start: i,
        end: Math.min(i + CHUNK_SIZE, text.length),
        text: text.slice(i, i + CHUNK_SIZE),
      });
    }
    return chunks;
  }

  function mountDemo(root) {
    const langKey = I18N[root.dataset.lang] ? root.dataset.lang : 'en';
    const t = I18N[langKey];

    const state = {
      fixture: 'singleline',
      mode: 'chunk',
      centerChunk: 12,
      radius: 1,
      files: {
        multiline: buildMultilineFixture(),
        singleline: buildSinglelineFixture(),
      },
      statusMsg: '',
      statusDark: false,
    };

    const defaults = {
      multiline: {
        target: 'timeoutMs?: number;\n  chunkChars: 2000,'.includes('timeoutMs') ? 'chunkChars: 2000,' : 'chunkChars: 2000,',
        replacement: 'chunkChars: 4000,',
      },
      singleline: {
        target: '"id":"node-235","role":"worker","timeoutMs":3000',
        replacement: '"id":"node-235","role":"worker","timeoutMs":9000',
      },
    };

    let currentTarget = defaults[state.fixture].target;
    let currentReplacement = defaults[state.fixture].replacement;

    function getText() {
      return state.files[state.fixture];
    }

    function render() {
      const text = getText();
      const totalLines = text.split('\n').length;
      const chunks = sliceChunks(text);
      if (state.centerChunk >= chunks.length) {
        state.centerChunk = Math.max(0, chunks.length - 1);
      }

      const winStart = Math.max(0, state.centerChunk - state.radius);
      const winEnd = Math.min(chunks.length - 1, state.centerChunk + state.radius);

      let viewportText = '';
      let viewerMeta = '';
      if (state.mode === 'chunk') {
        viewportText = chunks
          .slice(winStart, winEnd + 1)
          .map((c) => `[${c.id} · ${c.start}..${c.end}]\n${c.text}`)
          .join('\n---\n');
        viewerMeta = t.viewerRangeChunk(
          chunks[winStart].id,
          chunks[winEnd].id,
          chunks[winStart].start,
          chunks[winEnd].end
        );
      } else {
        const firstLine = text.split('\n')[0];
        viewportText = `L1: ${firstLine}`;
        viewerMeta = t.viewerRangeLine(totalLines, firstLine.length);
      }

      const loadedChars =
        state.mode === 'chunk'
          ? chunks[winEnd].end - chunks[winStart].start
          : text.split('\n')[0].length;
      const estTokens = Math.round(loadedChars / 3.4);
      const isOverflow = state.mode === 'line' && loadedChars > 12000;

      root.innerHTML = '';

      // Header
      const head = document.createElement('div');
      head.className = 'cbi-head';
      head.innerHTML = `<div><div class="cbi-kicker">${t.kicker}</div><h4 class="cbi-title">${t.title}</h4></div>`;
      root.appendChild(head);

      // Toolbar
      const toolbar = document.createElement('div');
      toolbar.className = 'cbi-toolbar';

      const g1 = document.createElement('div');
      g1.className = 'cbi-group';
      g1.innerHTML = `<span class="cbi-label">${t.fixtureLabel}</span>`;
      const row1 = document.createElement('div');
      row1.className = 'cbi-btn-row';
      [
        ['singleline', t.fixtureSingle],
        ['multiline', t.fixtureMulti],
      ].forEach(([key, label]) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `cbi-btn${state.fixture === key ? ' is-active' : ''}`;
        btn.textContent = label;
        btn.addEventListener('click', () => {
          state.fixture = key;
          state.centerChunk = key === 'singleline' ? 12 : 0;
          state.statusMsg = '';
          state.statusDark = false;
          currentTarget = defaults[key].target;
          currentReplacement = defaults[key].replacement;
          render();
        });
        row1.appendChild(btn);
      });
      g1.appendChild(row1);

      const g2 = document.createElement('div');
      g2.className = 'cbi-group';
      g2.innerHTML = `<span class="cbi-label">${t.modeLabel}</span>`;
      const row2 = document.createElement('div');
      row2.className = 'cbi-btn-row';
      [
        ['chunk', t.modeChunk],
        ['line', t.modeLine],
      ].forEach(([key, label]) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `cbi-btn${state.mode === key ? ' is-active' : ''}`;
        btn.textContent = label;
        btn.addEventListener('click', () => {
          state.mode = key;
          state.statusMsg = '';
          state.statusDark = false;
          render();
        });
        row2.appendChild(btn);
      });
      g2.appendChild(row2);

      toolbar.appendChild(g1);
      toolbar.appendChild(g2);
      root.appendChild(toolbar);

      // Metrics
      const metrics = document.createElement('div');
      metrics.className = 'cbi-metrics';
      metrics.innerHTML = `
        <div class="cbi-metric"><div class="cbi-metric-k">${t.metricLines}</div><div class="cbi-metric-v">${totalLines}</div></div>
        <div class="cbi-metric"><div class="cbi-metric-k">${t.metricChunks}</div><div class="cbi-metric-v">${chunks.length}</div></div>
        <div class="cbi-metric"><div class="cbi-metric-k">${t.metricLoaded}</div><div class="cbi-metric-v">${loadedChars.toLocaleString()}</div></div>
        <div class="cbi-metric"><div class="cbi-metric-k">${t.metricTokens}</div><div class="cbi-metric-v${isOverflow ? ' is-danger' : ''}">${estTokens.toLocaleString()}${isOverflow ? ` · ${t.overflowTag}` : ''}</div></div>
      `;
      root.appendChild(metrics);

      // Navigation & Radius (active in chunk mode)
      if (state.mode === 'chunk') {
        const nav = document.createElement('div');
        nav.className = 'cbi-nav';

        const leftNav = document.createElement('div');
        leftNav.className = 'cbi-btn-row';
        const prevBtn = document.createElement('button');
        prevBtn.type = 'button';
        prevBtn.className = 'cbi-btn';
        prevBtn.textContent = t.prev;
        prevBtn.disabled = state.centerChunk <= 0;
        prevBtn.addEventListener('click', () => {
          state.centerChunk = Math.max(0, state.centerChunk - 1);
          render();
        });

        const nextBtn = document.createElement('button');
        nextBtn.type = 'button';
        nextBtn.className = 'cbi-btn';
        nextBtn.textContent = t.next;
        nextBtn.disabled = state.centerChunk >= chunks.length - 1;
        nextBtn.addEventListener('click', () => {
          state.centerChunk = Math.min(chunks.length - 1, state.centerChunk + 1);
          render();
        });

        leftNav.appendChild(prevBtn);
        leftNav.appendChild(nextBtn);

        if (chunks.length > 12) {
          const jumpBtn = document.createElement('button');
          jumpBtn.type = 'button';
          jumpBtn.className = 'cbi-btn';
          jumpBtn.textContent = t.jumpMid;
          jumpBtn.addEventListener('click', () => {
            state.centerChunk = 12;
            render();
          });
          leftNav.appendChild(jumpBtn);
        }

        const rightNav = document.createElement('div');
        rightNav.className = 'cbi-btn-row';
        const rLabel = document.createElement('span');
        rLabel.className = 'cbi-label';
        rLabel.style.margin = '0 6px 0 0';
        rLabel.style.alignSelf = 'center';
        rLabel.textContent = `${t.radiusLabel}:`;
        rightNav.appendChild(rLabel);

        [0, 1, 2].forEach((r) => {
          const rBtn = document.createElement('button');
          rBtn.type = 'button';
          rBtn.className = `cbi-btn${state.radius === r ? ' is-active' : ''}`;
          rBtn.textContent = `±${r}`;
          rBtn.addEventListener('click', () => {
            state.radius = r;
            render();
          });
          rightNav.appendChild(rBtn);
        });

        nav.appendChild(leftNav);
        nav.appendChild(rightNav);
        root.appendChild(nav);

        // Chunk strip
        const strip = document.createElement('div');
        strip.className = 'cbi-strip';
        chunks.forEach((c) => {
          const pill = document.createElement('button');
          pill.type = 'button';
          let cls = 'cbi-chunk-pill';
          if (c.index === state.centerChunk) cls += ' is-center';
          else if (c.index >= winStart && c.index <= winEnd) cls += ' is-in-window';
          pill.className = cls;
          pill.textContent = c.id;
          pill.title = `${c.id}: ${c.start}..${c.end}`;
          pill.addEventListener('click', () => {
            state.centerChunk = c.index;
            render();
          });
          strip.appendChild(pill);
        });
        root.appendChild(strip);
      }

      // Viewer
      const viewer = document.createElement('div');
      viewer.className = 'cbi-viewer';
      const meta = document.createElement('div');
      meta.className = 'cbi-viewer-meta';
      meta.innerHTML = `<span>${viewerMeta}</span>`;
      const pre = document.createElement('pre');
      pre.className = 'cbi-code';
      pre.textContent = viewportText;
      viewer.appendChild(meta);
      viewer.appendChild(pre);
      root.appendChild(viewer);

      // Replace simulator
      const rep = document.createElement('div');
      rep.className = 'cbi-replace';
      rep.innerHTML = `<span class="cbi-label">${t.replaceLabel}</span>`;

      const grid = document.createElement('div');
      grid.className = 'cbi-replace-grid';

      const targetWrap = document.createElement('div');
      targetWrap.innerHTML = `<span class="cbi-label">${t.targetLabel}</span>`;
      const targetInput = document.createElement('input');
      targetInput.type = 'text';
      targetInput.className = 'cbi-input';
      targetInput.value = currentTarget;
      targetInput.addEventListener('input', (e) => {
        currentTarget = e.target.value;
      });
      targetWrap.appendChild(targetInput);

      const repWrap = document.createElement('div');
      repWrap.innerHTML = `<span class="cbi-label">${t.replacementLabel}</span>`;
      const repInput = document.createElement('input');
      repInput.type = 'text';
      repInput.className = 'cbi-input';
      repInput.value = currentReplacement;
      repInput.addEventListener('input', (e) => {
        currentReplacement = e.target.value;
      });
      repWrap.appendChild(repInput);

      const actWrap = document.createElement('div');
      actWrap.className = 'cbi-btn-row';
      const runBtn = document.createElement('button');
      runBtn.type = 'button';
      runBtn.className = 'cbi-btn is-active';
      runBtn.textContent = t.runReplace;
      runBtn.addEventListener('click', () => {
        const currentText = getText();
        const idx = currentTarget ? currentText.indexOf(currentTarget) : -1;
        if (idx === -1) {
          state.statusMsg = t.statusNotFound;
          state.statusDark = false;
          render();
          return;
        }
        if (state.mode === 'line' && state.fixture === 'singleline') {
          state.statusMsg = t.statusLineWarn(currentText.length);
          state.statusDark = true;
          render();
          return;
        }
        state.files[state.fixture] =
          currentText.slice(0, idx) + currentReplacement + currentText.slice(idx + currentTarget.length);
        const matchChunk = Math.floor(idx / CHUNK_SIZE);
        state.centerChunk = matchChunk;
        state.statusMsg = t.statusChunkOk(idx, formatChunkId(matchChunk));
        state.statusDark = false;
        currentTarget = currentReplacement;
        render();
      });

      const resetBtn = document.createElement('button');
      resetBtn.type = 'button';
      resetBtn.className = 'cbi-btn';
      resetBtn.textContent = t.resetBtn;
      resetBtn.addEventListener('click', () => {
        state.files.multiline = buildMultilineFixture();
        state.files.singleline = buildSinglelineFixture();
        currentTarget = defaults[state.fixture].target;
        currentReplacement = defaults[state.fixture].replacement;
        state.statusMsg = '';
        state.statusDark = false;
        render();
      });

      actWrap.appendChild(runBtn);
      actWrap.appendChild(resetBtn);

      grid.appendChild(targetWrap);
      grid.appendChild(repWrap);
      grid.appendChild(actWrap);
      rep.appendChild(grid);

      if (state.statusMsg) {
        const st = document.createElement('div');
        st.className = `cbi-status${state.statusDark ? ' is-dark' : ''}`;
        st.textContent = state.statusMsg;
        rep.appendChild(st);
      }

      root.appendChild(rep);
    }

    render();
  }

  function init() {
    document.querySelectorAll('.cbi-demo').forEach(mountDemo);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
