(() => {
  'use strict';

  const TOTAL_TOKENS = 128000;

  const I18N = {
    en: {
      kicker: 'Interactive Lab · Runtime Manifest & Context Budget',
      title: 'Static System Prompt vs. Dynamic <environment_state>',
      presets: {
        offline: 'Offline Bug (Static)',
        dynamic: 'Runtime Manifest (Dynamic)',
        lowctx: 'Low Context (86% Used)',
      },
      sections: {
        mode: 'Injection Strategy',
        tools: 'Runtime Tool Availability',
        context: 'Context Window Usage',
        payload: 'Injected Prompt Payload',
        decision: 'Simulated Agent Decision',
      },
      modes: {
        static: {
          title: 'Static System Prompt Only',
          sub: 'Frozen at boot · No context meter',
        },
        dynamic: {
          title: 'Start + Delta + Context',
          sub: 'Live <environment_state> injection',
        },
      },
      tools: {
        web_search: 'Query live web documentation & search results',
        fs_read: 'Read local repository files & configs',
        bash_exec: 'Run build, test, and CLI commands',
      },
      badges: {
        on: 'ON',
        off: 'OFF',
        delta: 'DELTA',
        warn: 'WARN',
        stale: 'STALE',
        live: 'LIVE',
        bug: 'RUNTIME MISMATCH',
        ok: 'ADAPTED',
        wrap: 'WRAP-UP MODE',
      },
      sliderRemaining: 'remaining',
      labels: {
        thought: 'Thought',
        action: 'Action',
        outcome: 'Outcome',
      },
      foot: {
        modeStatic: 'MODE: STATIC (NO DELTA)',
        modeDynamic: 'MODE: DYNAMIC (<environment_state>)',
        budgetHidden: 'CONTEXT: HIDDEN FROM MODEL',
        budgetVisible: (usedPct, remTokens) =>
          `CONTEXT: ${usedPct}% USED · ${remTokens.toLocaleString('en-US')} TOKENS LEFT`,
      },
      sim: {
        staticWebOff: {
          thought: '"I\'ll search the web for the latest docs before editing..."',
          action: 'Calls web_search({ query: "latest API reference" })',
          outcome:
            'Blocked by runtime (web_search is OFF). Agent wastes turns retrying or falls back to hallucinated API details.',
        },
        staticOtherOff: (tool) => ({
          thought: `"The system prompt says ${tool} is available. Running it now..."`,
          action: `Calls ${tool}(...)`,
          outcome: `Runtime rejects ${tool} (disabled). Static prompt gave the agent a stale capability map.`,
        }),
        staticAllOn: (ctx) => ({
          thought: '"All boot tools are available; starting multi-step repository scan..."',
          action: 'Calls web_search() + fs_read() + bash_exec()',
          outcome:
            ctx >= 80
              ? `Works by coincidence, but model cannot see ${ctx}% context usage and risks mid-task truncation.`
              : 'Works only because runtime still matches boot state. Any later toggle or budget spike stays invisible.',
        }),
        dynWrapUp: (ctx, enabledList) => ({
          thought: `"Context budget is at ${ctx}% (${100 - ctx}% left). Skip broad exploration and synthesize now."`,
          action:
            enabledList.length > 0
              ? `Runs at most 1 targeted ${enabledList[0]}() check, then writes final summary`
              : 'Skips tool calls and writes concise final summary from existing context',
          outcome:
            'Zero wasted turns. Agent preserves output headroom for a clean, complete handoff.',
        }),
        dynNoTools: {
          thought: '"<environment_state> shows all tools are [DISABLED]. Do not emit tool calls."',
          action: 'Responds directly using conversation context and asks user to re-enable needed tools',
          outcome:
            'No failed tool invocations, no retry loops, and transparent communication about missing capabilities.',
        },
        dynWebOff: (fallback) => ({
          thought: '"<environment_state> lists web_search under [DISABLED]. Pivot to local workspace tools."',
          action: `Calls ${fallback}() to inspect local files/docs instead of web_search()`,
          outcome:
            'Avoids runtime error on turn 1 by respecting the live manifest.',
        }),
        dynHealthy: (enabledList) => ({
          thought: `"Live manifest confirms [${enabledList.join(', ')}] enabled with healthy context headroom."`,
          action: `Executes planned workflow using ${enabledList[0]}()`,
          outcome:
            'Tool call succeeds on the first attempt with accurate budget awareness.',
        }),
      },
    },
    'zh-hant': {
      kicker: '互動實驗室 · 執行期工具清單與上下文預算',
      title: '靜態 System Prompt vs. 動態 <environment_state>',
      presets: {
        offline: '離線錯覺（靜態）',
        dynamic: '執行期清單（動態）',
        lowctx: '上下文告急（已用 86%）',
      },
      sections: {
        mode: '注入策略',
        tools: '執行期工具可用狀態',
        context: '上下文視窗使用率',
        payload: '實際注入的 Prompt 內容',
        decision: '模擬 Agent 決策與結果',
      },
      modes: {
        static: {
          title: '僅靜態 System Prompt',
          sub: '啟動時寫死 · 無上下文用量提示',
        },
        dynamic: {
          title: '起始清單 + 增量 + 上下文',
          sub: '即時注入 <environment_state>',
        },
      },
      tools: {
        web_search: '查詢即時網頁文件與搜尋結果',
        fs_read: '讀取本地專案檔案與設定',
        bash_exec: '執行建置、測試與 CLI 指令',
      },
      badges: {
        on: 'ON',
        off: 'OFF',
        delta: 'DELTA',
        warn: 'WARN',
        stale: '過時清單',
        live: '即時同步',
        bug: '執行期落差',
        ok: '正確調適',
        wrap: '收斂模式',
      },
      sliderRemaining: '剩餘',
      labels: {
        thought: '思考',
        action: '動作',
        outcome: '結果',
      },
      foot: {
        modeStatic: '模式：靜態（無增量通知）',
        modeDynamic: '模式：動態（<environment_state>）',
        budgetHidden: '上下文：模型無法得知剩餘額度',
        budgetVisible: (usedPct, remTokens) =>
          `上下文：已用 ${usedPct}% · 剩餘 ${remTokens.toLocaleString('en-US')} TOKENS`,
      },
      sim: {
        staticWebOff: {
          thought: '「我先上網搜尋最新官方文件，再動手修改程式⋯⋯」',
          action: '呼叫 web_search({ query: "latest API reference" })',
          outcome:
            '遭執行期環境阻擋（web_search 為 OFF）。Agent 空轉重試，或退化成憑記憶編造 API。',
        },
        staticOtherOff: (tool) => ({
          thought: `「System Prompt 寫著 ${tool} 可用，直接呼叫它⋯⋯」`,
          action: `呼叫 ${tool}(...)`,
          outcome: `執行期拒絕 ${tool}（已停用）。靜態 Prompt 給了 Agent 一份過時的能力清單。`,
        }),
        staticAllOn: (ctx) => ({
          thought: '「啟動時的工具都能用，開始執行多步驟全專案掃描⋯⋯」',
          action: '依序呼叫 web_search() + fs_read() + bash_exec()',
          outcome:
            ctx >= 80
              ? `工具剛好吻合而沒報錯，但模型看不到上下文已用 ${ctx}%，極易在半途觸發截斷。`
              : '僅因執行期尚未變動才碰巧成功；一旦中途停用工具或額度吃緊，模型完全無感。',
        }),
        dynWrapUp: (ctx, enabledList) => ({
          thought: `「上下文已達 ${ctx}%（僅剩 ${100 - ctx}%）。停止廣泛探索，改為高密度收斂總結。」`,
          action:
            enabledList.length > 0
              ? `最多只做 1 次精準的 ${enabledList[0]}() 確認，隨即輸出最終摘要`
              : '不呼叫任何工具，直接依據現有對話上下文輸出精簡結論',
          outcome:
            '零浪費輪次，為完整交付保留足夠的輸出空間。',
        }),
        dynNoTools: {
          thought: '「<environment_state> 顯示所有工具皆為 [DISABLED]，不應發出工具呼叫。」',
          action: '直接以現有上下文回覆，並明確請使用者重新啟用所需工具',
          outcome:
            '無失敗呼叫、無無效重試迴圈，且能清楚告知缺少哪項能力。',
        },
        dynWebOff: (fallback) => ({
          thought: '「<environment_state> 將 web_search 列為 [DISABLED]，改用本地工具。」',
          action: `改呼叫 ${fallback}() 檢查本地檔案與設定，跳過 web_search()`,
          outcome:
            '第一輪就避開執行期錯誤，精準配合即時工具清單。',
        }),
        dynHealthy: (enabledList) => ({
          thought: `「即時清單確認 [${enabledList.join(', ')}] 可用，且上下文空間充裕。」`,
          action: `依照計畫使用 ${enabledList[0]}() 執行任務`,
          outcome:
            '工具呼叫一次成功，並具備準確的上下文預算感知。',
        }),
      },
    },
    'zh-hans': {
      kicker: '交互实验室 · 运行期工具清单与上下文预算',
      title: '静态 System Prompt vs. 动态 <environment_state>',
      presets: {
        offline: '离线错觉（静态）',
        dynamic: '运行期清单（动态）',
        lowctx: '上下文告急（已用 86%）',
      },
      sections: {
        mode: '注入策略',
        tools: '运行期工具可用状态',
        context: '上下文窗口使用率',
        payload: '实际注入的 Prompt 内容',
        decision: '模拟 Agent 决策与结果',
      },
      modes: {
        static: {
          title: '仅静态 System Prompt',
          sub: '启动时写死 · 无上下文用量提示',
        },
        dynamic: {
          title: '起始清单 + 增量 + 上下文',
          sub: '实时注入 <environment_state>',
        },
      },
      tools: {
        web_search: '查询实时网页文档与搜索结果',
        fs_read: '读取本地仓库文件与配置',
        bash_exec: '执行构建、测试与 CLI 命令',
      },
      badges: {
        on: 'ON',
        off: 'OFF',
        delta: 'DELTA',
        warn: 'WARN',
        stale: '过时清单',
        live: '实时同步',
        bug: '运行期落差',
        ok: '正确适配',
        wrap: '收敛模式',
      },
      sliderRemaining: '剩余',
      labels: {
        thought: '思考',
        action: '动作',
        outcome: '结果',
      },
      foot: {
        modeStatic: '模式：静态（无增量通知）',
        modeDynamic: '模式：动态（<environment_state>）',
        budgetHidden: '上下文：模型无法得知剩余额度',
        budgetVisible: (usedPct, remTokens) =>
          `上下文：已用 ${usedPct}% · 剩余 ${remTokens.toLocaleString('en-US')} TOKENS`,
      },
      sim: {
        staticWebOff: {
          thought: '「我先上网搜索最新官方文档，再动手修改代码⋯⋯」',
          action: '调用 web_search({ query: "latest API reference" })',
          outcome:
            '被运行期环境拦截（web_search 为 OFF）。Agent 空转重试，或退化成凭记忆编造 API。',
        },
        staticOtherOff: (tool) => ({
          thought: `「System Prompt 写着 ${tool} 可用，直接调用它⋯⋯」`,
          action: `调用 ${tool}(...)`,
          outcome: `运行期拒绝 ${tool}（已停用）。静态 Prompt 给了 Agent 一份过时的能力清单。`,
        }),
        staticAllOn: (ctx) => ({
          thought: '「启动时的工具都能用，开始执行多步骤全仓库扫描⋯⋯」',
          action: '依次调用 web_search() + fs_read() + bash_exec()',
          outcome:
            ctx >= 80
              ? `工具刚好吻合而未报错，但模型看不到上下文已用 ${ctx}%，极易在中途触发截断。`
              : '仅因运行期尚未变动才碰巧成功；一旦中途停用工具或额度吃紧，模型完全无感。',
        }),
        dynWrapUp: (ctx, enabledList) => ({
          thought: `「上下文已达 ${ctx}%（仅剩 ${100 - ctx}%）。停止广泛探索，改为高密度收敛总结。」`,
          action:
            enabledList.length > 0
              ? `最多只做 1 次精准的 ${enabledList[0]}() 确认，随即输出最终摘要`
              : '不调用任何工具，直接依据现有对话上下文输出精简结论',
          outcome:
            '零浪费轮次，为完整交付保留充足的输出空间。',
        }),
        dynNoTools: {
          thought: '「<environment_state> 显示所有工具均为 [DISABLED]，不应发出工具调用。」',
          action: '直接基于现有上下文回复，并明确请用户重新启用所需工具',
          outcome:
            '无失败调用、无无效重试循环，且能清晰告知缺少哪项能力。',
        },
        dynWebOff: (fallback) => ({
          thought: '「<environment_state> 将 web_search 列为 [DISABLED]，改用本地工具。」',
          action: `改调用 ${fallback}() 检查本地文件与配置，跳过 web_search()`,
          outcome:
            '第一轮就避开运行期错误，精准配合实时工具清单。',
        }),
        dynHealthy: (enabledList) => ({
          thought: `「实时清单确认 [${enabledList.join(', ')}] 可用，且上下文空间充裕。」`,
          action: `按照计划使用 ${enabledList[0]}() 执行任务`,
          outcome:
            '工具调用一次成功，并具备准确的上下文预算感知。',
        }),
      },
    },
  };

  const TOOL_KEYS = ['web_search', 'fs_read', 'bash_exec'];

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function initDemo(root) {
    if (root.dataset.ataInitialized === '1') return;
    root.dataset.ataInitialized = '1';

    const langKey = I18N[root.dataset.lang] ? root.dataset.lang : 'en';
    const t = I18N[langKey];

    const state = {
      mode: 'static',
      tools: {
        web_search: false,
        fs_read: true,
        bash_exec: true,
      },
      contextUsed: 42,
      lastDelta: null,
      activePreset: 'offline',
    };

    root.innerHTML = '';

    // Header
    const head = el('div', 'ata-head');
    const headMeta = el('div', 'ata-head-meta');
    headMeta.appendChild(el('div', 'ata-kicker', t.kicker));
    headMeta.appendChild(el('div', 'ata-title', t.title));

    const presetsWrap = el('div', 'ata-presets');
    const presetDefs = [
      { id: 'offline', label: t.presets.offline },
      { id: 'dynamic', label: t.presets.dynamic },
      { id: 'lowctx', label: t.presets.lowctx },
    ];
    const presetButtons = {};
    presetDefs.forEach((p) => {
      const btn = el('button', 'ata-preset-btn', p.label);
      btn.type = 'button';
      btn.addEventListener('click', () => {
        if (p.id === 'offline') {
          state.mode = 'static';
          state.tools = { web_search: false, fs_read: true, bash_exec: true };
          state.contextUsed = 42;
          state.lastDelta = null;
        } else if (p.id === 'dynamic') {
          state.mode = 'dynamic';
          state.tools = { web_search: false, fs_read: true, bash_exec: true };
          state.contextUsed = 42;
          state.lastDelta = { tool: 'web_search', from: 'ON', to: 'OFF' };
        } else {
          state.mode = 'dynamic';
          state.tools = { web_search: false, fs_read: true, bash_exec: true };
          state.contextUsed = 86;
          state.lastDelta = { tool: 'web_search', from: 'ON', to: 'OFF' };
        }
        state.activePreset = p.id;
        render();
      });
      presetButtons[p.id] = btn;
      presetsWrap.appendChild(btn);
    });

    head.appendChild(headMeta);
    head.appendChild(presetsWrap);
    root.appendChild(head);

    // Main 2-col grid
    const grid = el('div', 'ata-grid');

    // Left: Controls
    const controls = el('div', 'ata-controls');

    // Mode group
    const modeSection = el('div');
    modeSection.appendChild(el('div', 'ata-section-label', t.sections.mode));
    const modeGroup = el('div', 'ata-mode-group');
    const modeButtons = {};
    ['static', 'dynamic'].forEach((m) => {
      const btn = el('button', 'ata-mode-btn');
      btn.type = 'button';
      btn.appendChild(document.createTextNode(t.modes[m].title));
      btn.appendChild(el('span', 'ata-mode-sub', t.modes[m].sub));
      btn.addEventListener('click', () => {
        state.mode = m;
        state.activePreset = null;
        render();
      });
      modeButtons[m] = btn;
      modeGroup.appendChild(btn);
    });
    modeSection.appendChild(modeGroup);
    controls.appendChild(modeSection);

    // Tool toggles
    const toolsSection = el('div');
    toolsSection.appendChild(el('div', 'ata-section-label', t.sections.tools));
    const toolList = el('div', 'ata-tool-list');
    const toolRows = {};
    TOOL_KEYS.forEach((key) => {
      const row = el('button', 'ata-tool-row');
      row.type = 'button';
      const info = el('span', 'ata-tool-info');
      info.appendChild(el('span', 'ata-tool-name', key));
      info.appendChild(el('span', 'ata-tool-desc', t.tools[key]));
      const badge = el('span', 'ata-badge');
      row.appendChild(info);
      row.appendChild(badge);
      row.addEventListener('click', () => {
        const prev = state.tools[key];
        const next = !prev;
        state.tools[key] = next;
        state.lastDelta = {
          tool: key,
          from: prev ? 'ON' : 'OFF',
          to: next ? 'ON' : 'OFF',
        };
        state.activePreset = null;
        render();
      });
      toolRows[key] = { row, badge };
      toolList.appendChild(row);
    });
    toolsSection.appendChild(toolList);
    controls.appendChild(toolsSection);

    // Context slider
    const ctxSection = el('div');
    ctxSection.appendChild(el('div', 'ata-section-label', t.sections.context));
    const sliderBox = el('div', 'ata-slider-box');
    const sliderHead = el('div', 'ata-slider-head');
    const sliderPctEl = el('span');
    const sliderBadgeEl = el('span', 'ata-badge');
    sliderHead.appendChild(sliderPctEl);
    sliderHead.appendChild(sliderBadgeEl);

    const slider = el('input', 'ata-slider');
    slider.type = 'range';
    slider.min = '10';
    slider.max = '95';
    slider.step = '1';
    slider.value = String(state.contextUsed);
    slider.setAttribute('aria-label', t.sections.context);
    slider.addEventListener('input', () => {
      state.contextUsed = Number(slider.value);
      state.activePreset = null;
      render();
    });

    const sliderTrack = el('div', 'ata-slider-track');
    const sliderFill = el('div', 'ata-slider-fill');
    sliderTrack.appendChild(sliderFill);

    sliderBox.appendChild(sliderHead);
    sliderBox.appendChild(slider);
    sliderBox.appendChild(sliderTrack);
    ctxSection.appendChild(sliderBox);
    controls.appendChild(ctxSection);

    grid.appendChild(controls);

    // Right: Output panels
    const output = el('div', 'ata-output');

    // Payload panel
    const payloadPanel = el('div', 'ata-panel');
    const payloadHead = el('div', 'ata-panel-head');
    payloadHead.appendChild(el('span', 'ata-panel-title', t.sections.payload));
    const payloadBadge = el('span', 'ata-badge');
    payloadHead.appendChild(payloadBadge);
    const codePre = el('pre', 'ata-code');
    payloadPanel.appendChild(payloadHead);
    payloadPanel.appendChild(codePre);

    // Decision panel
    const decisionPanel = el('div', 'ata-panel');
    const decisionHead = el('div', 'ata-panel-head');
    decisionHead.appendChild(el('span', 'ata-panel-title', t.sections.decision));
    const decisionBadge = el('span', 'ata-badge');
    decisionHead.appendChild(decisionBadge);
    const decisionBody = el('div', 'ata-decision');
    decisionPanel.appendChild(decisionHead);
    decisionPanel.appendChild(decisionBody);

    output.appendChild(payloadPanel);
    output.appendChild(decisionPanel);
    grid.appendChild(output);
    root.appendChild(grid);

    // Footer
    const foot = el('div', 'ata-foot');
    const footLeft = el('span');
    const footRight = el('span');
    foot.appendChild(footLeft);
    foot.appendChild(footRight);
    root.appendChild(foot);

    function appendStep(parent, label, text) {
      const step = el('div', 'ata-decision-step');
      step.appendChild(el('span', 'ata-decision-label', label + ':'));
      step.appendChild(el('span', 'ata-decision-text', text));
      parent.appendChild(step);
    }

    function render() {
      // Presets
      Object.keys(presetButtons).forEach((id) => {
        presetButtons[id].classList.toggle('is-active', state.activePreset === id);
      });

      // Modes
      Object.keys(modeButtons).forEach((m) => {
        modeButtons[m].classList.toggle('is-active', state.mode === m);
      });

      // Tools
      TOOL_KEYS.forEach((key) => {
        const enabled = state.tools[key];
        const { row, badge } = toolRows[key];
        row.classList.toggle('is-enabled', enabled);
        row.setAttribute('aria-pressed', enabled ? 'true' : 'false');
        badge.className = 'ata-badge ' + (enabled ? 'ata-badge--on' : 'ata-badge--off');
        badge.textContent = enabled ? t.badges.on : t.badges.off;
      });

      // Context slider
      const usedPct = state.contextUsed;
      const remPct = 100 - usedPct;
      const usedTokens = Math.round((TOTAL_TOKENS * usedPct) / 100);
      const remTokens = TOTAL_TOKENS - usedTokens;
      const isLowCtx = usedPct >= 80;

      slider.value = String(usedPct);
      sliderPctEl.textContent = `${usedPct}% (${remPct}% ${t.sliderRemaining})`;
      sliderFill.style.width = `${usedPct}%`;
      sliderFill.classList.toggle('is-warn', isLowCtx);

      if (isLowCtx) {
        sliderBadgeEl.className = 'ata-badge ata-badge--warn';
        sliderBadgeEl.textContent = t.badges.warn;
      } else {
        sliderBadgeEl.className = 'ata-badge ata-badge--off';
        sliderBadgeEl.textContent = `${remTokens.toLocaleString('en-US')} TOK`;
      }

      const enabledList = TOOL_KEYS.filter((k) => state.tools[k]);
      const disabledList = TOOL_KEYS.filter((k) => !state.tools[k]);

      // Payload preview
      if (state.mode === 'static') {
        payloadBadge.className = 'ata-badge ata-badge--off';
        payloadBadge.textContent = t.badges.stale;
        codePre.textContent = [
          '## SYSTEM PROMPT (BOOT SNAPSHOT)',
          'Available tools: web_search, fs_read, bash_exec',
          '',
          '// No runtime delta injected.',
          '// No context window meter injected.',
        ].join('\n');
      } else {
        payloadBadge.className = state.lastDelta
          ? 'ata-badge ata-badge--delta'
          : 'ata-badge ata-badge--on';
        payloadBadge.textContent = state.lastDelta ? t.badges.delta : t.badges.live;

        const lines = [
          '<environment_state>',
          `[ENABLED]  ${enabledList.length ? enabledList.join(', ') : 'none'}`,
          `[DISABLED] ${disabledList.length ? disabledList.join(', ') : 'none'}`,
        ];
        if (state.lastDelta) {
          lines.push(
            `[TOOL_DELTA] ${state.lastDelta.tool}: ${state.lastDelta.from} -> ${state.lastDelta.to}`
          );
        } else {
          lines.push('[TOOL_DELTA] none (matches session start)');
        }
        lines.push(
          `[CONTEXT_BUDGET] ${usedTokens.toLocaleString('en-US')} / ${TOTAL_TOKENS.toLocaleString('en-US')} used (${usedPct}%) | ${remTokens.toLocaleString('en-US')} remaining (${remPct}%)`
        );
        if (isLowCtx) {
          lines.push('[BUDGET_POLICY] Low headroom (<20%). Prioritize synthesis and wrap-up.');
        }
        lines.push('</environment_state>');
        codePre.textContent = lines.join('\n');
      }

      // Agent decision simulation
      decisionBody.innerHTML = '';
      let sim;
      if (state.mode === 'static') {
        if (!state.tools.web_search) {
          sim = t.sim.staticWebOff;
          decisionBody.className = 'ata-decision is-bug';
          decisionBadge.className = 'ata-badge ata-badge--warn';
          decisionBadge.textContent = t.badges.bug;
        } else if (disabledList.length > 0) {
          sim = t.sim.staticOtherOff(disabledList[0]);
          decisionBody.className = 'ata-decision is-bug';
          decisionBadge.className = 'ata-badge ata-badge--warn';
          decisionBadge.textContent = t.badges.bug;
        } else {
          sim = t.sim.staticAllOn(usedPct);
          decisionBody.className = isLowCtx ? 'ata-decision is-warn' : 'ata-decision is-ok';
          decisionBadge.className = isLowCtx
            ? 'ata-badge ata-badge--warn'
            : 'ata-badge ata-badge--off';
          decisionBadge.textContent = isLowCtx ? t.badges.warn : t.badges.stale;
        }
      } else {
        if (isLowCtx) {
          sim = t.sim.dynWrapUp(usedPct, enabledList);
          decisionBody.className = 'ata-decision is-warn';
          decisionBadge.className = 'ata-badge ata-badge--warn';
          decisionBadge.textContent = t.badges.wrap;
        } else if (enabledList.length === 0) {
          sim = t.sim.dynNoTools;
          decisionBody.className = 'ata-decision is-ok';
          decisionBadge.className = 'ata-badge ata-badge--on';
          decisionBadge.textContent = t.badges.ok;
        } else if (!state.tools.web_search) {
          sim = t.sim.dynWebOff(enabledList[0]);
          decisionBody.className = 'ata-decision is-ok';
          decisionBadge.className = 'ata-badge ata-badge--on';
          decisionBadge.textContent = t.badges.ok;
        } else {
          sim = t.sim.dynHealthy(enabledList);
          decisionBody.className = 'ata-decision is-ok';
          decisionBadge.className = 'ata-badge ata-badge--on';
          decisionBadge.textContent = t.badges.ok;
        }
      }

      appendStep(decisionBody, t.labels.thought, sim.thought);
      appendStep(decisionBody, t.labels.action, sim.action);
      appendStep(decisionBody, t.labels.outcome, sim.outcome);

      // Footer
      footLeft.textContent =
        state.mode === 'static' ? t.foot.modeStatic : t.foot.modeDynamic;
      footRight.textContent =
        state.mode === 'static'
          ? t.foot.budgetHidden
          : t.foot.budgetVisible(usedPct, remTokens);
    }

    render();
  }

  function initAll() {
    document.querySelectorAll('[data-ata-demo]').forEach(initDemo);
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initAll);
    } else {
      initAll();
    }
  }
})();
