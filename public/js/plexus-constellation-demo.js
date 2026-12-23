/*
 * Interactive Live Playground for:
 * "Plexus / Constellation / Network Mesh & Node-Link Diagram"
 *
 * Mounts into every <section class="plx-lab" data-lang="en|zh-hant|zh-hans">.
 * Features:
 *   - Verbatim SVG constellation (viewBox="80 5 500 200") with pathLength="1"
 *     and staggered --d / --t / --i CSS custom properties
 *   - Replay button (clean SVG re-clone to restart intro stroke-dashoffset)
 *   - Stage-scoped Paper / Ink mono editorial oklab tone toggle (.plx-dark)
 *   - Pin Hover Path toggle (.plx-pinned) for touch / inspection
 *   - Layer filter pills (all / edges / nodes / query)
 *   - Live status readout (pathLength, tone, layer, reduced-motion state)
 *
 * Pure vanilla JS, zero external dependencies, idempotent via data-plx-init="1".
 * Respects prefers-reduced-motion natively in CSS.
 */
(() => {
  'use strict';

  const I18N = {
    en: {
      kicker: 'INTERACTIVE CONSTELLATION LAB · PURE SVG + CSS',
      title: 'Plexus Network Mesh Sandbox',
      sub: 'Hover or focus the canvas to trigger the 4-hop query path cascade, toggle Paper/Ink mono editorial tones, isolate SVG layers, or replay the staggered intro draw.',
      stageLabel: 'Interactive plexus constellation graph. Hover or focus to highlight the query path from node (218, 140) to anchor (486, 100).',
      hint: 'HOVER / FOCUS CANVAS · 3 LAYERS · 24 EDGES · 23 NODES',
      replay: 'Replay',
      toDark: 'Ink',
      toLight: 'Paper',
      toneGroupLabel: 'Stage tone',
      pinOn: 'Pinned Path: ON',
      pinOff: 'Pin Hover Path',
      layerLabel: 'Layer filter',
      layers: [
        { id: 'all', label: 'All' },
        { id: 'edges', label: 'Edges' },
        { id: 'nodes', label: 'Nodes & Halos' },
        { id: 'query', label: 'Query Path' },
      ],
      motionOn: 'ANIMATED',
      motionReduced: 'REDUCED MOTION',
      status: (state) => {
        const tone = state.dark ? 'ink' : 'paper';
        const layer = state.layer;
        const path = state.pinned ? 'pinned' : 'hover/focus';
        const motion = state.reduced ? 'reduced-motion' : 'no-preference';
        return `pathLength="1" · tone: ${tone} · layer: ${layer} · path: ${path} · prefers-reduced-motion: ${motion}`;
      },
    },
    'zh-hant': {
      kicker: '互動星系圖實驗室 · 純 SVG + CSS',
      title: 'Plexus 網格連線圖沙盒',
      sub: '將游標移至畫布或以鍵盤聚焦即可觸發四節點查詢路徑高亮；可切換紙色／墨色單色編輯模式、獨立檢視三個 SVG 圖層，或重播交錯進場繪製動畫。',
      stageLabel: '互動 Plexus 節點連結圖。滑鼠懸停或鍵盤聚焦可高亮從 (218, 140) 到錨點 (486, 100) 的查詢路徑。',
      hint: '懸停／聚焦畫布 · 3 個圖層 · 24 條邊 · 23 個節點',
      replay: '重播',
      toDark: '墨色',
      toLight: '紙色',
      toneGroupLabel: '畫布色調',
      pinOn: '路徑鎖定：開',
      pinOff: '鎖定路徑高亮',
      layerLabel: '圖層篩選',
      layers: [
        { id: 'all', label: '全部' },
        { id: 'edges', label: '底層連線' },
        { id: 'nodes', label: '節點與光暈' },
        { id: 'query', label: '查詢路徑' },
      ],
      motionOn: '動畫啟用',
      motionReduced: '減少動態',
      status: (state) => {
        const tone = state.dark ? 'ink' : 'paper';
        const layer = state.layer;
        const path = state.pinned ? 'pinned' : 'hover/focus';
        const motion = state.reduced ? 'reduced-motion' : 'no-preference';
        return `pathLength="1" · 色調: ${tone} · 圖層: ${layer} · 路徑: ${path} · prefers-reduced-motion: ${motion}`;
      },
    },
    'zh-hans': {
      kicker: '互动星系图实验室 · 纯 SVG + CSS',
      title: 'Plexus 网格连线图沙盒',
      sub: '将指针移至画布或用键盘聚焦即可触发四节点查询路径高亮；可切换纸色／墨色单色编辑模式、独立查看三个 SVG 图层，或重播交错入场绘制动画。',
      stageLabel: '互动 Plexus 节点链接图。悬停或键盘聚焦可高亮从 (218, 140) 到锚点 (486, 100) 的查询路径。',
      hint: '悬停／聚焦画布 · 3 个图层 · 24 条边 · 23 个节点',
      replay: '重播',
      toDark: '墨色',
      toLight: '纸色',
      toneGroupLabel: '画布色调',
      pinOn: '路径锁定：开',
      pinOff: '锁定路径高亮',
      layerLabel: '图层筛选',
      layers: [
        { id: 'all', label: '全部' },
        { id: 'edges', label: '底层连线' },
        { id: 'nodes', label: '节点与光晕' },
        { id: 'query', label: '查询路径' },
      ],
      motionOn: '动画启用',
      motionReduced: '减少动态',
      status: (state) => {
        const tone = state.dark ? 'ink' : 'paper';
        const layer = state.layer;
        const path = state.pinned ? 'pinned' : 'hover/focus';
        const motion = state.reduced ? 'reduced-motion' : 'no-preference';
        return `pathLength="1" · 色调: ${tone} · 图层: ${layer} · 路径: ${path} · prefers-reduced-motion: ${motion}`;
      },
    },
  };

  const CONSTELLATION_SVG = `<svg class="plx-kg" viewBox="80 5 500 200" aria-hidden="true" focusable="false">
<g class="plx-kg-a">
<line class="plx-kg-e plx-kg-e--fld" pathLength="1" style="--d:174;--t:240" x1="549.1" y1="64.4" x2="558.9" y2="121.6"/>
<line class="plx-kg-e plx-kg-e--fld" pathLength="1" style="--d:173;--t:240" x1="515.2" y1="33.9" x2="542.8" y2="54.1"/>
<line class="plx-kg-e plx-kg-e--fld" pathLength="1" style="--d:29;--t:240" x1="497.2" y1="104.2" x2="553.9" y2="125.7"/>
<line class="plx-kg-e plx-kg-e--fld" pathLength="1" style="--d:29;--t:240" x1="495.9" y1="93.3" x2="542.6" y2="61.6"/>
<line class="plx-kg-e plx-kg-e--fld" pathLength="1" style="--d:29;--t:240" x1="491.2" y1="110.8" x2="516.1" y2="161.9"/>
<line class="plx-kg-e plx-kg-e--fld" pathLength="1" style="--d:29;--t:240" x1="489.9" y1="88.6" x2="507.9" y2="36.1"/>
<line class="plx-kg-e plx-kg-e--fld" pathLength="1" style="--d:29;--t:240" x1="477" y1="92" x2="436.9" y2="56.3"/>
<circle class="plx-kg-n plx-kg-n3" pathLength="1" style="--d:190" cx="560" cy="128" r="3.5"/>
<circle class="plx-kg-n plx-kg-n3" pathLength="1" style="--d:180" cx="548" cy="58" r="3.5"/>
<circle class="plx-kg-n plx-kg-n2" pathLength="1" style="--d:187" cx="520" cy="170" r="6"/>
<circle class="plx-kg-n plx-kg-n3" pathLength="1" style="--d:178" cx="510" cy="30" r="3.5"/>
<circle class="plx-kg-n plx-kg-halo" pathLength="1" style="--d:0" cx="486" cy="100" r="15"/>
<circle class="plx-kg-n plx-kg-n1 plx-kg-n--acc" pathLength="1" style="--d:0" cx="486" cy="100" r="9"/>
<circle class="plx-kg-n plx-kg-n3" pathLength="1" style="--d:173" cx="432" cy="52" r="3.5"/>
</g>
<g class="plx-kg-f">
<line class="plx-kg-e plx-kg-e--fld" pathLength="1" style="--d:185;--t:240" x1="511.4" y1="172.8" x2="458.2" y2="190"/>
<line class="plx-kg-e plx-kg-e--rel" pathLength="1" style="--d:29;--t:240" x1="475.8" y1="106.3" x2="402.2" y2="151.7"/>
<line class="plx-kg-e plx-kg-e--rel" pathLength="1" style="--d:29;--t:257" x1="474.5" y1="96.7" x2="371.5" y2="67.3"/>
<line class="plx-kg-e plx-kg-e--fld" pathLength="1" style="--d:233;--t:240" x1="446.3" y1="188.8" x2="402.4" y2="163.9"/>
<line class="plx-kg-e plx-kg-e--fld" pathLength="1" style="--d:298;--t:240" x1="388.3" y1="23.3" x2="366.9" y2="54.1"/>
<line class="plx-kg-e plx-kg-e--fld" pathLength="1" style="--d:294;--t:240" x1="381.1" y1="162.9" x2="335.9" y2="183.3"/>
<line class="plx-kg-e plx-kg-e--fld" pathLength="1" style="--d:341;--t:240" x1="351.1" y1="55.9" x2="322.8" y2="30.4"/>
<line class="plx-kg-e plx-kg-e--fld" pathLength="1" style="--d:335;--t:240" x1="349.7" y1="70.1" x2="299.8" y2="99.4"/>
<line class="plx-kg-e plx-kg-e--rel" pathLength="1" style="--d:288;--t:369" x1="380.1" y1="156.8" x2="227" y2="140.9"/>
<line class="plx-kg-e plx-kg-e--rel" pathLength="1" style="--d:485;--t:240" x1="283.9" y1="107.9" x2="226.1" y2="136.1"/>
<line class="plx-kg-e plx-kg-e--fld" pathLength="1" style="--d:659;--t:240" x1="213.2" y1="132.4" x2="179.5" y2="79.5"/>
<line class="plx-kg-e plx-kg-e--fld" pathLength="1" style="--d:671;--t:240" x1="209.7" y1="143.5" x2="148" y2="169.5"/>
<line class="plx-kg-e plx-kg-e--fld" pathLength="1" style="--d:760;--t:240" x1="170.1" y1="76.8" x2="101.9" y2="109.2"/>
<line class="plx-kg-e plx-kg-e--fld" pathLength="1" style="--d:850;--t:240" x1="138" y1="166.8" x2="100" y2="117.2"/>
<circle class="plx-kg-n plx-kg-n3" pathLength="1" style="--d:235" cx="452" cy="192" r="3.5"/>
<circle class="plx-kg-n plx-kg-n3" pathLength="1" style="--d:299" cx="392" cy="18" r="3.5"/>
<circle class="plx-kg-n plx-kg-n1" pathLength="1" style="--d:265" cx="392" cy="158" r="9"/>
<circle class="plx-kg-n plx-kg-halo" pathLength="1" style="--d:315" cx="360" cy="64" r="15"/>
<circle class="plx-kg-n plx-kg-n1 plx-kg-n--acc" pathLength="1" style="--d:315" cx="360" cy="64" r="9"/>
<circle class="plx-kg-n plx-kg-n3" pathLength="1" style="--d:428" cx="330" cy="186" r="3.5"/>
<circle class="plx-kg-n plx-kg-n3" pathLength="1" style="--d:441" cx="318" cy="26" r="3.5"/>
<circle class="plx-kg-n plx-kg-n2" pathLength="1" style="--d:466" cx="292" cy="104" r="6"/>
<circle class="plx-kg-n plx-kg-n2" pathLength="1" style="--d:650" cx="218" cy="140" r="6"/>
<circle class="plx-kg-n plx-kg-n3" pathLength="1" style="--d:747" cx="176" cy="74" r="3.5"/>
<circle class="plx-kg-n plx-kg-n3" pathLength="1" style="--d:843" cx="142" cy="172" r="3.5"/>
<circle class="plx-kg-n plx-kg-n3" pathLength="1" style="--d:936" cx="96" cy="112" r="3.5"/>
</g>
<g class="plx-kg-q plx-kg-q--full">
<line class="plx-kg-qe" pathLength="1" style="--i:0" x1="226.1" y1="136.1" x2="283.9" y2="107.9"/>
<line class="plx-kg-qe" pathLength="1" style="--i:1" x1="299.8" y1="99.4" x2="349.7" y2="70.1"/>
<line class="plx-kg-qe" pathLength="1" style="--i:2" x1="371.5" y1="67.3" x2="474.5" y2="96.7"/>
<circle class="plx-kg-qn" pathLength="1" style="--i:0" cx="218" cy="140" r="6"/>
<circle class="plx-kg-qn" pathLength="1" style="--i:1" cx="292" cy="104" r="6"/>
<circle class="plx-kg-qn" pathLength="1" style="--i:2" cx="360" cy="64" r="9"/>
<circle class="plx-kg-qn" pathLength="1" style="--i:3" cx="486" cy="100" r="9"/>
</g>
</svg>`;

  function el(tag, props, children) {
    const node = document.createElement(tag);
    if (props) {
      Object.keys(props).forEach((key) => {
        if (key === 'className') {
          node.className = props[key];
        } else if (key === 'textContent') {
          node.textContent = props[key];
        } else if (key === 'attrs') {
          Object.keys(props.attrs).forEach((attr) => {
            node.setAttribute(attr, props.attrs[attr]);
          });
        } else {
          node[key] = props[key];
        }
      });
    }
    if (Array.isArray(children)) {
      children.forEach((child) => {
        if (child) node.appendChild(child);
      });
    }
    return node;
  }

  function mount(root) {
    if (!root || root.getAttribute('data-plx-init') === '1') return;
    root.setAttribute('data-plx-init', '1');

    const rawLang = (root.getAttribute('data-lang') || 'en').toLowerCase();
    const t = I18N[rawLang] || I18N.en;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');

    const state = {
      dark: false,
      pinned: false,
      layer: 'all',
      reduced: mq.matches,
    };

    // Header
    const motionBadge = el('span', {
      className: 'plx-badge',
      textContent: state.reduced ? t.motionReduced : t.motionOn,
    });

    const header = el('div', { className: 'plx-head' }, [
      el('div', { className: 'plx-head-copy' }, [
        el('div', { className: 'plx-kicker', textContent: t.kicker }),
        el('h3', { className: 'plx-title', textContent: t.title }),
        el('p', { className: 'plx-sub', textContent: t.sub }),
      ]),
      el('div', { className: 'plx-head-right' }, [motionBadge]),
    ]);

    // Stage with verbatim constellation SVG
    const stage = el('div', {
      className: 'plx-stage',
      attrs: {
        tabindex: '0',
        role: 'region',
        'aria-label': t.stageLabel,
        'data-layer': 'all',
      },
    });
    stage.innerHTML = CONSTELLATION_SVG;

    const stageHint = el('span', {
      className: 'plx-stage-hint',
      textContent: t.hint,
      attrs: { 'aria-hidden': 'true' },
    });
    stage.appendChild(stageHint);

    // Controls toolbar
    const replayBtn = el('button', {
      className: 'plx-btn plx-btn-primary',
      textContent: t.replay,
      attrs: { type: 'button' },
    });

    const toneBtn = el('button', {
      className: 'plx-btn',
      textContent: t.toDark,
      attrs: {
        type: 'button',
        'aria-pressed': 'false',
        'aria-label': t.toneGroupLabel,
      },
    });

    const pinBtn = el('button', {
      className: 'plx-btn',
      textContent: t.pinOff,
      attrs: {
        type: 'button',
        'aria-pressed': 'false',
      },
    });

    const actionGroup = el('div', { className: 'plx-btn-group' }, [
      replayBtn,
      toneBtn,
      pinBtn,
    ]);

    const layerButtons = t.layers.map((item) =>
      el('button', {
        className: 'plx-pill',
        textContent: item.label,
        attrs: {
          type: 'button',
          'data-layer-id': item.id,
          'aria-pressed': item.id === 'all' ? 'true' : 'false',
        },
      })
    );

    const layerGroup = el('div', {
      className: 'plx-pills',
      attrs: { role: 'group', 'aria-label': t.layerLabel },
    }, layerButtons);

    const toolbar = el('div', { className: 'plx-toolbar' }, [
      actionGroup,
      layerGroup,
    ]);

    // Status readout
    const status = el('div', {
      className: 'plx-status',
      textContent: t.status(state),
      attrs: { 'aria-live': 'polite' },
    });

    function syncUI() {
      stage.classList.toggle('plx-dark', state.dark);
      stage.classList.toggle('plx-pinned', state.pinned);
      stage.setAttribute('data-layer', state.layer);

      toneBtn.textContent = state.dark ? t.toLight : t.toDark;
      toneBtn.setAttribute('aria-pressed', state.dark ? 'true' : 'false');

      pinBtn.textContent = state.pinned ? t.pinOn : t.pinOff;
      pinBtn.setAttribute('aria-pressed', state.pinned ? 'true' : 'false');

      layerButtons.forEach((btn) => {
        const active = btn.getAttribute('data-layer-id') === state.layer;
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      });

      motionBadge.textContent = state.reduced ? t.motionReduced : t.motionOn;
      motionBadge.classList.toggle('is-reduced', state.reduced);
      status.textContent = t.status(state);
    }

    function replaySvg() {
      const current = stage.querySelector('.plx-kg');
      if (!current) return;
      const cloned = current.cloneNode(true);
      current.replaceWith(cloned);
    }

    replayBtn.addEventListener('click', replaySvg);

    toneBtn.addEventListener('click', () => {
      state.dark = !state.dark;
      syncUI();
    });

    pinBtn.addEventListener('click', () => {
      state.pinned = !state.pinned;
      syncUI();
    });

    layerButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = btn.getAttribute('data-layer-id') || 'all';
        state.layer = next;
        syncUI();
      });
    });

    const handleMqChange = (ev) => {
      state.reduced = !!ev.matches;
      syncUI();
    };
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', handleMqChange);
    }

    // Mount DOM
    root.innerHTML = '';
    root.appendChild(header);
    root.appendChild(toolbar);
    root.appendChild(stage);
    root.appendChild(status);
    syncUI();
  }

  function initAll() {
    document.querySelectorAll('.plx-lab').forEach(mount);
  }

  window.PlexusConstellationDemo = { init: initAll };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }
  document.addEventListener('astro:page-load', initAll);
})();
