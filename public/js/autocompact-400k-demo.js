(() => {
  'use strict';

  const COMPACT_BUFFER_K = 33;
  const NATIVE_WINDOW_K = 1000;
  const AUTO_RAISE_THRESHOLD_K = 180;

  const I18N = {
    en: {
      kicker: 'Interactive Simulator · Claude Code 400K Auto-Compact',
      title: 'Auto-Compact Window & Trigger Calculator',
      sub: 'Simulate how session mode, telemetry environment, /autocompact overrides, and base prompt size (> 180K auto-raise) determine your effective compaction threshold and status-line percentage.',
      labels: {
        sessionMode: 'Session Mode',
        env: 'Environment / Telemetry',
        setting: '/autocompact Setting',
        basePrompt: 'Base System Prompt + Tools',
        effectiveWindow: 'Effective Auto-Compact Window',
        triggerThreshold: 'Compaction Trigger Threshold',
        usedPercentage: 'Status-Line used_percentage',
        rolloutStatus: 'Rollout Status',
        cmdPreview: 'CLI / Env Command Preview',
        barTitle: '1M Native Context Window Allocation',
        barBase: 'Base Prompt + Tools',
        barHeadroom: 'Conversation Headroom',
        barBuffer: '33K Compact Buffer',
        barUnused: 'Reserved / Above Window',
        autoRaiseMarker: '180K Auto-Raise',
      },
      sessionModes: [
        { id: 'interactive', label: 'Interactive CLI' },
        { id: 'print', label: '-p (Print / Headless)' },
        { id: 'sdk', label: 'Agent SDK' },
      ],
      envs: [
        { id: 'third_party', label: '3rd-Party (Bedrock / Vertex / Foundry)' },
        { id: 'telemetry_off', label: 'Telemetry Off (DISABLE_TELEMETRY=1)' },
        { id: 'first_party', label: '1st-Party (Telemetry On — Rolling Out)' },
        { id: 'cloud_scheduled', label: 'Cloud / Desktop Scheduled Task' },
      ],
      settings: [
        { id: 'auto', label: 'auto (default)' },
        { id: '1m', label: '/autocompact 1m' },
        { id: '500k', label: '/autocompact 500k' },
        { id: 'env250k', label: 'CLAUDE_CODE_AUTO_COMPACT_WINDOW=250k' },
      ],
      badges: {
        on_now: 'On Now (Flag-Free Default)',
        staged: 'Staged Rollout',
        stays_1m: 'Stays 1M',
      },
      windowAutoRaised: 'Auto-Raised (1M)',
      tokensUnit: 'tokens',
      of1m: 'of 1M native window',
      explanations: {
        override1m: 'Explicit /autocompact 1m restores the full 1M window (~967K trigger) for this session.',
        override500k: 'Explicit /autocompact 500k sets a custom 500K ceiling (~467K trigger, 46.7% on the 1M status line).',
        override250k: 'CLAUDE_CODE_AUTO_COMPACT_WINDOW=250k caps auto-compaction at 250K (~217K trigger) for tight latency or cost control.',
        override250kTight: 'Warning: Base prompt + tools ({base}K) already meets or exceeds the ~217K trigger; compaction will fire immediately unless raised.',
        nonInteractive: 'Headless (-p), Agent SDK, and Cloud/Desktop scheduled tasks stay at 1M by default so automated pipelines are not unexpectedly compacted.',
        autoRaised: 'Base prompt + tools ({base}K) exceeds ~180K, so Claude Code automatically raises this conversation back to 1M to avoid constant compaction loops.',
        default400kFlagFree: '3rd-party providers and DISABLE_TELEMETRY=1 bypass GrowthBook flags and receive the 400K default immediately (~367K trigger, 36.7% status-line).',
        default400kStaged: '1st-party interactive sessions with telemetry enabled are receiving the 400K default via staged rollout (~367K trigger, 36.7% status-line).',
      },
      footerLeft: 'Trigger = Effective Window - 33K buffer · used_percentage = Trigger / 1,000K',
      footerRight: 'Claude Code 1M Context',
    },
    'zh-hant': {
      kicker: '互動模擬器 · Claude Code 400K 自動壓縮',
      title: '自動壓縮視窗與觸發閾值計算器',
      sub: '即時模擬工作階段模式、遙測環境、/autocompact 設定與基礎系統提示詞大小（超過 180K 自動升回 1M）如何決定實際壓縮閾值與狀態列百分比。',
      labels: {
        sessionMode: '工作階段模式',
        env: '環境 / 遙測狀態',
        setting: '/autocompact 設定',
        basePrompt: '基礎系統提示詞 + 工具定義',
        effectiveWindow: '實際自動壓縮視窗',
        triggerThreshold: '壓縮觸發閾值',
        usedPercentage: '狀態列 used_percentage',
        rolloutStatus: '推送狀態',
        cmdPreview: 'CLI / 環境變數指令預覽',
        barTitle: '1M 原生上下文視窗配置',
        barBase: '基礎提示詞 + 工具',
        barHeadroom: '對話可用空間',
        barBuffer: '33K 壓縮緩衝區',
        barUnused: '保留 / 超出預設視窗',
        autoRaiseMarker: '180K 自動升窗線',
      },
      sessionModes: [
        { id: 'interactive', label: '互動式 CLI' },
        { id: 'print', label: '-p（Print / 無頭模式）' },
        { id: 'sdk', label: 'Agent SDK' },
      ],
      envs: [
        { id: 'third_party', label: '第三方託管（Bedrock / Vertex / Foundry）' },
        { id: 'telemetry_off', label: '關閉遙測（DISABLE_TELEMETRY=1）' },
        { id: 'first_party', label: '第一方（開啟遙測 — 分批推送中）' },
        { id: 'cloud_scheduled', label: '雲端 / 桌面排程任務' },
      ],
      settings: [
        { id: 'auto', label: 'auto（預設）' },
        { id: '1m', label: '/autocompact 1m' },
        { id: '500k', label: '/autocompact 500k' },
        { id: 'env250k', label: 'CLAUDE_CODE_AUTO_COMPACT_WINDOW=250k' },
      ],
      badges: {
        on_now: '已全面生效（無旗標預設）',
        staged: '分批推送中',
        stays_1m: '維持 1M',
      },
      windowAutoRaised: '自動升回 (1M)',
      tokensUnit: 'tokens',
      of1m: '佔 1M 原生視窗',
      explanations: {
        override1m: '明確執行 /autocompact 1m 會將目前工作階段恢復為完整 1M 視窗（觸發點約 ~967K）。',
        override500k: '明確執行 /autocompact 500k 會將壓縮上限設為 500K（觸發點約 ~467K，狀態列顯示 46.7%）。',
        override250k: '透過 CLAUDE_CODE_AUTO_COMPACT_WINDOW=250k 將視窗鎖定在 250K（觸發點約 ~217K），適合嚴格控管延遲與成本。',
        override250kTight: '注意：基礎提示詞與工具（{base}K）已達或超過 ~217K 觸發點，若不調高視窗將立即觸發壓縮。',
        nonInteractive: '無頭模式（-p）、Agent SDK 與雲端／桌面排程任務預設維持 1M，確保自動化管線不會被提前壓縮中斷。',
        autoRaised: '基礎提示詞與工具（{base}K）已超過 ~180K，Claude Code 會自動將此對話視窗升回 1M，避免每輪都觸發壓縮迴圈。',
        default400kFlagFree: '第三方平台與 DISABLE_TELEMETRY=1 不依賴遠端旗標，已直接套用 400K 預設視窗（觸發點約 ~367K，狀態列約 36.7%）。',
        default400kStaged: '開啟遙測的第一方互動式工作階段正透過分批推送啟用 400K 預設視窗（觸發點約 ~367K，狀態列約 36.7%）。',
      },
      footerLeft: '觸發閾值 = 實際視窗 - 33K 緩衝區 · used_percentage = 觸發點 / 1,000K',
      footerRight: 'Claude Code 1M 上下文',
    },
    'zh-hans': {
      kicker: '交互模拟器 · Claude Code 400K 自动压缩',
      title: '自动压缩窗口与触发阈值计算器',
      sub: '实时模拟会话模式、遥测环境、/autocompact 设置与基础系统提示词大小（超过 180K 自动升回 1M）如何决定实际压缩阈值与状态栏百分比。',
      labels: {
        sessionMode: '会话模式',
        env: '环境 / 遥测状态',
        setting: '/autocompact 设置',
        basePrompt: '基础系统提示词 + 工具定义',
        effectiveWindow: '实际自动压缩窗口',
        triggerThreshold: '压缩触发阈值',
        usedPercentage: '状态栏 used_percentage',
        rolloutStatus: '推送状态',
        cmdPreview: 'CLI / 环境变量命令预览',
        barTitle: '1M 原生上下文窗口分配',
        barBase: '基础提示词 + 工具',
        barHeadroom: '对话可用空间',
        barBuffer: '33K 压缩缓冲区',
        barUnused: '保留 / 超出默认窗口',
        autoRaiseMarker: '180K 自动升窗线',
      },
      sessionModes: [
        { id: 'interactive', label: '交互式 CLI' },
        { id: 'print', label: '-p（Print / 无头模式）' },
        { id: 'sdk', label: 'Agent SDK' },
      ],
      envs: [
        { id: 'third_party', label: '第三方托管（Bedrock / Vertex / Foundry）' },
        { id: 'telemetry_off', label: '关闭遥测（DISABLE_TELEMETRY=1）' },
        { id: 'first_party', label: '第一方（开启遥测 — 分批推送中）' },
        { id: 'cloud_scheduled', label: '云端 / 桌面定时任务' },
      ],
      settings: [
        { id: 'auto', label: 'auto（默认）' },
        { id: '1m', label: '/autocompact 1m' },
        { id: '500k', label: '/autocompact 500k' },
        { id: 'env250k', label: 'CLAUDE_CODE_AUTO_COMPACT_WINDOW=250k' },
      ],
      badges: {
        on_now: '已全面生效（无开关默认）',
        staged: '分批推送中',
        stays_1m: '维持 1M',
      },
      windowAutoRaised: '自动升回 (1M)',
      tokensUnit: 'tokens',
      of1m: '占 1M 原生窗口',
      explanations: {
        override1m: '显式执行 /autocompact 1m 会将当前会话恢复为完整 1M 窗口（触发点约 ~967K）。',
        override500k: '显式执行 /autocompact 500k 会将压缩上限设为 500K（触发点约 ~467K，状态栏显示 46.7%）。',
        override250k: '通过 CLAUDE_CODE_AUTO_COMPACT_WINDOW=250k 将窗口锁定在 250K（触发点约 ~217K），适合严格控制延迟与成本。',
        override250kTight: '注意：基础提示词与工具（{base}K）已达或超过 ~217K 触发点，若不调高窗口将立即触发压缩。',
        nonInteractive: '无头模式（-p）、Agent SDK 与云端／桌面定时任务默认维持 1M，确保自动化流水线不会被提前压缩中断。',
        autoRaised: '基础提示词与工具（{base}K）已超过 ~180K，Claude Code 会自动将该对话窗口升回 1M，避免每轮都触发压缩循环。',
        default400kFlagFree: '第三方平台与 DISABLE_TELEMETRY=1 不依赖远程开关，已直接应用 400K 默认窗口（触发点约 ~367K，状态栏约 36.7%）。',
        default400kStaged: '开启遥测的第一方交互式会话正通过分批推送启用 400K 默认窗口（触发点约 ~367K，状态栏约 36.7%）。',
      },
      footerLeft: '触发阈值 = 实际窗口 - 33K 缓冲区 · used_percentage = 触发点 / 1,000K',
      footerRight: 'Claude Code 1M 上下文',
    },
  };

  function resolveState(state, t) {
    const baseK = state.baseK;
    let windowK = 400;
    let windowLabel = '400K';
    let badgeKey = 'on_now';
    let cmd = 'claude';
    let explanation = '';

    const isNonInteractive =
      state.sessionMode !== 'interactive' || state.env === 'cloud_scheduled';

    if (state.env === 'first_party' && state.sessionMode === 'interactive') {
      badgeKey = 'staged';
    } else if (isNonInteractive) {
      badgeKey = 'stays_1m';
    } else {
      badgeKey = 'on_now';
    }

    if (state.setting === '1m') {
      windowK = 1000;
      windowLabel = '1M';
      cmd = '/autocompact 1m';
      explanation = t.explanations.override1m;
    } else if (state.setting === '500k') {
      windowK = 500;
      windowLabel = '500K';
      cmd = '/autocompact 500k';
      explanation = t.explanations.override500k;
    } else if (state.setting === 'env250k') {
      windowK = 250;
      windowLabel = '250K';
      cmd = 'CLAUDE_CODE_AUTO_COMPACT_WINDOW=250k claude';
      explanation =
        baseK >= 250 - COMPACT_BUFFER_K
          ? t.explanations.override250kTight.replace('{base}', String(baseK))
          : t.explanations.override250k;
    } else {
      // auto (default)
      if (isNonInteractive) {
        windowK = 1000;
        windowLabel = '1M';
        if (state.sessionMode === 'print') {
          cmd = 'claude -p "..."';
        } else if (state.sessionMode === 'sdk') {
          cmd = 'CLAUDE_CODE_AUTO_COMPACT_WINDOW=400k  # optional override; SDK defaults to 1M';
        } else {
          cmd = '# Cloud / Desktop Scheduled Task defaults to 1M';
        }
        explanation = t.explanations.nonInteractive;
      } else if (baseK > AUTO_RAISE_THRESHOLD_K) {
        windowK = 1000;
        windowLabel = t.windowAutoRaised;
        cmd = '# Auto-raised to 1M (base prompt ' + baseK + 'K > 180K)';
        explanation = t.explanations.autoRaised.replace('{base}', String(baseK));
      } else {
        windowK = 400;
        windowLabel = '400K';
        if (state.env === 'telemetry_off') {
          cmd = 'DISABLE_TELEMETRY=1 claude';
          explanation = t.explanations.default400kFlagFree;
        } else if (state.env === 'third_party') {
          cmd = 'claude  # Bedrock / Vertex / Foundry';
          explanation = t.explanations.default400kFlagFree;
        } else {
          cmd = 'claude  # /autocompact 1m to restore 1M';
          explanation = t.explanations.default400kStaged;
        }
      }
    }

    const triggerK = windowK - COMPACT_BUFFER_K;
    const usedPct = ((triggerK / NATIVE_WINDOW_K) * 100).toFixed(1);

    return {
      windowK,
      windowLabel,
      triggerK,
      usedPct,
      badgeKey,
      badgeText: t.badges[badgeKey],
      cmd,
      explanation,
      baseK,
    };
  }

  function createPillGroup(items, activeId, groupName, onSelect) {
    const wrap = document.createElement('div');
    wrap.className = 'ac400-pill-group';
    wrap.setAttribute('role', 'group');
    wrap.setAttribute('aria-label', groupName);

    const buttons = [];
    items.forEach((item) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ac400-pill-btn' + (item.id === activeId ? ' is-active' : '');
      btn.textContent = item.label;
      btn.dataset.value = item.id;
      btn.setAttribute('aria-pressed', item.id === activeId ? 'true' : 'false');
      btn.addEventListener('click', () => {
        onSelect(item.id);
      });
      buttons.push(btn);
      wrap.appendChild(btn);
    });

    return {
      el: wrap,
      setActive(id) {
        buttons.forEach((b) => {
          const match = b.dataset.value === id;
          b.classList.toggle('is-active', match);
          b.setAttribute('aria-pressed', match ? 'true' : 'false');
        });
      },
    };
  }

  function initDemo() {
    const root = document.getElementById('ac400-demo');
    if (!root) return;

    const rawLang = (root.getAttribute('data-lang') || 'en').toLowerCase();
    const lang = I18N[rawLang] ? rawLang : 'en';
    const t = I18N[lang];

    const state = {
      sessionMode: 'interactive',
      env: 'third_party',
      setting: 'auto',
      baseK: 40,
    };

    root.innerHTML = '';
    root.className = 'ac400-card';

    // Header
    const head = document.createElement('div');
    head.className = 'ac400-head';

    const headTop = document.createElement('div');
    headTop.className = 'ac400-head-top';

    const kicker = document.createElement('span');
    kicker.className = 'ac400-kicker';
    kicker.textContent = t.kicker;

    const badge = document.createElement('span');
    badge.className = 'ac400-badge';

    headTop.appendChild(kicker);
    headTop.appendChild(badge);

    const title = document.createElement('h4');
    title.className = 'ac400-title';
    title.textContent = t.title;

    const sub = document.createElement('p');
    sub.className = 'ac400-sub';
    sub.textContent = t.sub;

    head.appendChild(headTop);
    head.appendChild(title);
    head.appendChild(sub);
    root.appendChild(head);

    // Controls section
    const controls = document.createElement('div');
    controls.className = 'ac400-controls';

    function makeControlBlock(labelText, childEl) {
      const block = document.createElement('div');
      block.className = 'ac400-control-block';
      const lbl = document.createElement('div');
      lbl.className = 'ac400-control-label';
      lbl.textContent = labelText;
      block.appendChild(lbl);
      block.appendChild(childEl);
      return block;
    }

    const sessionGroup = createPillGroup(
      t.sessionModes,
      state.sessionMode,
      t.labels.sessionMode,
      (val) => {
        state.sessionMode = val;
        sessionGroup.setActive(val);
        update();
      }
    );

    const envGroup = createPillGroup(t.envs, state.env, t.labels.env, (val) => {
      state.env = val;
      envGroup.setActive(val);
      update();
    });

    const settingGroup = createPillGroup(
      t.settings,
      state.setting,
      t.labels.setting,
      (val) => {
        state.setting = val;
        settingGroup.setActive(val);
        update();
      }
    );

    // Range slider for Base System Prompt + Tools
    const sliderWrap = document.createElement('div');
    sliderWrap.className = 'ac400-slider-wrap';

    const sliderHeader = document.createElement('div');
    sliderHeader.className = 'ac400-slider-header';

    const sliderLabel = document.createElement('span');
    sliderLabel.className = 'ac400-control-label';
    sliderLabel.textContent = t.labels.basePrompt;

    const sliderVal = document.createElement('span');
    sliderVal.className = 'ac400-slider-val';

    sliderHeader.appendChild(sliderLabel);
    sliderHeader.appendChild(sliderVal);

    const slider = document.createElement('input');
    slider.type = 'range';
    slider.className = 'ac400-range';
    slider.min = '20';
    slider.max = '240';
    slider.step = '10';
    slider.value = String(state.baseK);
    slider.setAttribute('aria-label', t.labels.basePrompt);
    slider.addEventListener('input', () => {
      state.baseK = Number(slider.value);
      update();
    });

    const sliderScale = document.createElement('div');
    sliderScale.className = 'ac400-slider-scale';
    sliderScale.innerHTML =
      '<span>20K</span><span>100K</span><span class="ac400-scale-mark">' +
      t.labels.autoRaiseMarker +
      '</span><span>240K</span>';

    sliderWrap.appendChild(sliderHeader);
    sliderWrap.appendChild(slider);
    sliderWrap.appendChild(sliderScale);

    controls.appendChild(makeControlBlock(t.labels.sessionMode, sessionGroup.el));
    controls.appendChild(makeControlBlock(t.labels.env, envGroup.el));
    controls.appendChild(makeControlBlock(t.labels.setting, settingGroup.el));
    controls.appendChild(sliderWrap);
    root.appendChild(controls);

    // Metrics grid
    const metrics = document.createElement('div');
    metrics.className = 'ac400-metrics';

    function makeMetric(labelText) {
      const box = document.createElement('div');
      box.className = 'ac400-metric';
      const lbl = document.createElement('div');
      lbl.className = 'ac400-metric-label';
      lbl.textContent = labelText;
      const val = document.createElement('div');
      val.className = 'ac400-metric-val';
      const subEl = document.createElement('div');
      subEl.className = 'ac400-metric-sub';
      box.appendChild(lbl);
      box.appendChild(val);
      box.appendChild(subEl);
      metrics.appendChild(box);
      return { val, subEl };
    }

    const mWindow = makeMetric(t.labels.effectiveWindow);
    const mTrigger = makeMetric(t.labels.triggerThreshold);
    const mPct = makeMetric(t.labels.usedPercentage);
    root.appendChild(metrics);

    // 1M Context Bar
    const barSection = document.createElement('div');
    barSection.className = 'ac400-bar-section';

    const barHead = document.createElement('div');
    barHead.className = 'ac400-bar-head';
    const barTitle = document.createElement('span');
    barTitle.className = 'ac400-control-label';
    barTitle.textContent = t.labels.barTitle;
    const barCap = document.createElement('span');
    barCap.className = 'ac400-bar-cap';
    barCap.textContent = '0K — 1,000K (1M)';
    barHead.appendChild(barTitle);
    barHead.appendChild(barCap);

    const track = document.createElement('div');
    track.className = 'ac400-track';

    const segBase = document.createElement('div');
    segBase.className = 'ac400-seg ac400-seg--base';
    const segHeadroom = document.createElement('div');
    segHeadroom.className = 'ac400-seg ac400-seg--headroom';
    const segBuffer = document.createElement('div');
    segBuffer.className = 'ac400-seg ac400-seg--buffer';
    const segUnused = document.createElement('div');
    segUnused.className = 'ac400-seg ac400-seg--unused';

    const marker180 = document.createElement('div');
    marker180.className = 'ac400-marker-180';
    marker180.style.left = '18%';
    marker180.title = t.labels.autoRaiseMarker;

    track.appendChild(segBase);
    track.appendChild(segHeadroom);
    track.appendChild(segBuffer);
    track.appendChild(segUnused);
    track.appendChild(marker180);

    const legend = document.createElement('div');
    legend.className = 'ac400-legend';

    function makeLegendItem(modClass, labelText) {
      const item = document.createElement('span');
      item.className = 'ac400-legend-item';
      const swatch = document.createElement('span');
      swatch.className = 'ac400-swatch ' + modClass;
      const txt = document.createElement('span');
      txt.textContent = labelText;
      item.appendChild(swatch);
      item.appendChild(txt);
      return item;
    }

    legend.appendChild(makeLegendItem('ac400-swatch--base', t.labels.barBase));
    legend.appendChild(makeLegendItem('ac400-swatch--headroom', t.labels.barHeadroom));
    legend.appendChild(makeLegendItem('ac400-swatch--buffer', t.labels.barBuffer));
    legend.appendChild(makeLegendItem('ac400-swatch--unused', t.labels.barUnused));

    barSection.appendChild(barHead);
    barSection.appendChild(track);
    barSection.appendChild(legend);
    root.appendChild(barSection);

    // Command preview & contextual note
    const output = document.createElement('div');
    output.className = 'ac400-output';

    const cmdLabel = document.createElement('div');
    cmdLabel.className = 'ac400-control-label';
    cmdLabel.textContent = t.labels.cmdPreview;

    const cmdCode = document.createElement('pre');
    cmdCode.className = 'ac400-cmd';

    const note = document.createElement('p');
    note.className = 'ac400-note';

    output.appendChild(cmdLabel);
    output.appendChild(cmdCode);
    output.appendChild(note);
    root.appendChild(output);

    // Footer
    const foot = document.createElement('div');
    foot.className = 'ac400-foot';
    const footLeft = document.createElement('span');
    footLeft.textContent = t.footerLeft;
    const footRight = document.createElement('span');
    footRight.className = 'ac400-foot-right';
    footRight.textContent = t.footerRight;
    foot.appendChild(footLeft);
    foot.appendChild(footRight);
    root.appendChild(foot);

    function update() {
      const res = resolveState(state, t);

      sliderVal.textContent = res.baseK + 'K ' + t.tokensUnit;

      badge.textContent = res.badgeText;
      badge.className = 'ac400-badge ac400-badge--' + res.badgeKey;

      mWindow.val.textContent = res.windowLabel;
      mWindow.subEl.textContent = res.windowK + 'K / 1,000K';

      mTrigger.val.textContent = '~' + res.triggerK + 'K';
      mTrigger.subEl.textContent = t.tokensUnit;

      mPct.val.textContent = '~' + res.usedPct + '%';
      mPct.subEl.textContent = t.of1m;

      // Bar percentages out of 1000K
      const basePct = Math.min(res.baseK, res.windowK) / 10;
      const headroomK = Math.max(0, res.triggerK - res.baseK);
      const headroomPct = headroomK / 10;
      const bufferK = Math.max(0, res.windowK - Math.max(res.baseK, res.triggerK));
      const bufferPct = bufferK / 10;
      const unusedPct = Math.max(0, 100 - basePct - headroomPct - bufferPct);

      segBase.style.width = basePct + '%';
      segHeadroom.style.width = headroomPct + '%';
      segBuffer.style.width = bufferPct + '%';
      segUnused.style.width = unusedPct + '%';

      cmdCode.textContent = res.cmd;
      note.textContent = res.explanation;
    }

    update();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initDemo);
  } else {
    initDemo();
  }
})();
