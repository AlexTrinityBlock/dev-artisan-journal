/* Wireshark 5.0 Interactive Explorer
 * Zero dependencies · localized via data-lang="en" | "zh-hant" | "zh-hans"
 * Tab 1: Process-Aware Capture & CLI Builder (dumpcap / tshark / editcap, --process-info, zstd, distribution)
 * Tab 2: Theme & Profile Inheritance Simulator (.jsonc themes + nested profile lock/override preview)
 */
(function () {
  'use strict';

  function esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  var THEMES = [
    {
      id: 'default',
      name: 'Wireshark Default',
      mode: 'Light / System',
      file: 'wireshark_default.jsonc',
      bg: '#FFFFFF',
      surface: '#F4F4F4',
      fg: '#1C1C1A',
      muted: '#5A5A56',
      accent: '#1F6FEB',
      http3Bg: '#E7F8EE',
      http3Fg: '#0E4429',
      errBg: '#2B2B2B',
      errFg: '#FF6B6B',
      procBg: '#EEF2FF',
      procFg: '#1E3A8A'
    },
    {
      id: 'catppuccin-mocha',
      name: 'Catppuccin Mocha',
      mode: 'Dark',
      file: 'catppuccin_mocha.jsonc',
      bg: '#1E1E2E',
      surface: '#313244',
      fg: '#CDD6F4',
      muted: '#A6ADC8',
      accent: '#89B4FA',
      http3Bg: '#25372E',
      http3Fg: '#A6E3A1',
      errBg: '#3D222B',
      errFg: '#F38BA8',
      procBg: '#262B44',
      procFg: '#B4BEFE'
    },
    {
      id: 'tokyo-night',
      name: 'Tokyo Night',
      mode: 'Dark',
      file: 'tokyo_night.jsonc',
      bg: '#1A1B26',
      surface: '#24283B',
      fg: '#C0CAF5',
      muted: '#7AA2F7',
      accent: '#7DCFFF',
      http3Bg: '#1F332C',
      http3Fg: '#9ECE6A',
      errBg: '#36212A',
      errFg: '#F7768E',
      procBg: '#222842',
      procFg: '#BB9AF7'
    },
    {
      id: 'solarized',
      name: 'Solarized',
      mode: 'Light',
      file: 'solarized.jsonc',
      bg: '#FDF6E3',
      surface: '#EEE8D5',
      fg: '#586E75',
      muted: '#93A1A1',
      accent: '#268BD2',
      http3Bg: '#E6F0DF',
      http3Fg: '#4D6A1A',
      errBg: '#FCE8E6',
      errFg: '#DC322F',
      procBg: '#E5EEF5',
      procFg: '#268BD2'
    },
    {
      id: 'high-contrast',
      name: 'High Contrast',
      mode: 'Accessibility',
      file: 'high_contrast.jsonc',
      bg: '#000000',
      surface: '#141414',
      fg: '#FFFFFF',
      muted: '#D4D4D4',
      accent: '#FFFF00',
      http3Bg: '#003300',
      http3Fg: '#00FF66',
      errBg: '#4D0000',
      errFg: '#FF4D4D',
      procBg: '#001F4D',
      procFg: '#66CCFF'
    }
  ];

  var I18N = {
    en: {
      eyebrow: 'INTERACTIVE EXPLORER // WIRESHARK 5.0.0',
      title: 'Wireshark 5.0 Capture, CLI & Theme Simulator',
      subtitle: 'Build process-aware capture commands with zstd compression, or inspect how .jsonc themes and hierarchical profiles inherit locked rules.',
      resetBtn: 'Reset',
      tabCli: '1. Process-Aware Capture & CLI',
      tabTheme: '2. Theme & Profile Inheritance',
      toolLabel: 'CLI TOOL',
      procLabel: '--process-info',
      optsLabel: '5.0 FLAGS & TAPS',
      optZstd: '--compress zstd (4 MiB seekable)',
      optJsonCompact: '--json-compact (tshark)',
      optDiscard: '--discard-process-info (editcap)',
      optDist: '-z distribution,ip.src,ip.ttl (tshark)',
      cmdLabel: 'GENERATED CLI COMMAND',
      copyBtn: 'Copy',
      copiedBtn: 'Copied!',
      treeLabel: 'SIMULATED PCAPNG FRAME & PROCESS TREE',
      metaLabel: 'STORAGE & TAP METADATA',
      themeLabel: 'BUNDLED .JSONC THEME',
      profileLabel: 'HIERARCHICAL PROFILE DEPTH',
      swatchLabel: 'THEME TOKENS & LIVE PACKET PREVIEW',
      inheritLabel: 'PROFILE RULE INHERITANCE (Include parent: ON)',
      footNote: 'WIRESHARK 5.0.0 (DEC 2, 2026) · wsutil/process_lookup.h · .jsonc Theme Designer · Hierarchical Profiles',
      procModes: [
        { id: 'off', label: 'off' },
        { id: 'basic', label: 'basic (default GUI)' },
        { id: 'full', label: 'full (cmdline + PPID)' }
      ],
      profiles: [
        { id: 'default', label: 'Default' },
        { id: 'ir', label: 'Default -> Incident Response' },
        { id: 'h3', label: 'Default -> Incident Response -> HTTP/3 Debug' }
      ],
      lockedBadge: '🔒 Inherited (Locked)',
      localBadge: '✎ Local Override',
      statusDisabledProc: 'Process metadata disabled (off)',
      statusSanitized: 'Sanitized: epb_processid_threadid & Custom PIB (PEN 32622) stripped',
      zstdOn: 'zstd active: independent <=4 MiB frames for fast random seeking',
      zstdOff: 'Uncompressed pcapng container',
      distOn: 'tshark tap: Distribution (ip.src, ip.ttl) · Normalized Shannon Entropy: 0.742',
      jsonCompactOn: 'Compact JSON: whitespace stripped from -T json output',
      noExtraTap: 'Standard packet dissection pipeline'
    },
    'zh-hant': {
      eyebrow: '互動式探索器 // WIRESHARK 5.0.0',
      title: 'Wireshark 5.0 行程感知擷取、CLI 與佈景主題模擬器',
      subtitle: '組合支援行程資訊與 zstd 壓縮的 CLI 指令，或即時預覽 .jsonc 佈景主題與階層式設定檔的規則繼承狀態。',
      resetBtn: '重設',
      tabCli: '1. 行程感知擷取與 CLI 建構器',
      tabTheme: '2. 佈景主題與設定檔繼承模擬',
      toolLabel: 'CLI 工具',
      procLabel: '--process-info',
      optsLabel: '5.0 旗標與統計 Tap',
      optZstd: '--compress zstd (4 MiB 可隨機跳轉)',
      optJsonCompact: '--json-compact (tshark)',
      optDiscard: '--discard-process-info (editcap)',
      optDist: '-z distribution,ip.src,ip.ttl (tshark)',
      cmdLabel: '即時產生的 CLI 指令',
      copyBtn: '複製',
      copiedBtn: '已複製！',
      treeLabel: '模擬 PCAPNG 封包與行程樹 (frame.process.*)',
      metaLabel: '儲存容器與 Tap 中繼資料',
      themeLabel: '內建 .JSONC 佈景主題',
      profileLabel: '階層式設定檔深度',
      swatchLabel: '主題語意色票與即時封包列表預覽',
      inheritLabel: '設定檔規則繼承狀態（已勾選 Include parent）',
      footNote: 'WIRESHARK 5.0.0 (2026-12-02) · wsutil/process_lookup.h · .jsonc 主題設計器 · 階層式設定檔',
      procModes: [
        { id: 'off', label: 'off (停用)' },
        { id: 'basic', label: 'basic (GUI 預設)' },
        { id: 'full', label: 'full (含 cmdline 與 PPID)' }
      ],
      profiles: [
        { id: 'default', label: 'Default' },
        { id: 'ir', label: 'Default -> Incident Response' },
        { id: 'h3', label: 'Default -> Incident Response -> HTTP/3 Debug' }
      ],
      lockedBadge: '🔒 繼承自父層（鎖定）',
      localBadge: '✎ 本地覆寫',
      statusDisabledProc: '未記錄行程中繼資料 (off)',
      statusSanitized: '已清除敏感資訊：移除 epb_processid_threadid 與自訂 PIB (PEN 32622)',
      zstdOn: '已啟用 zstd：獨立 <=4 MiB 壓縮訊框，支援快速隨機跳轉',
      zstdOff: '未壓縮 pcapng 容器',
      distOn: 'tshark 統計：Distribution (ip.src, ip.ttl) · 正規化夏農熵 (Entropy): 0.742',
      jsonCompactOn: '精簡 JSON：已移除 -T json 輸出的縮排與多餘空白',
      noExtraTap: '標準封包解析管線'
    },
    'zh-hans': {
      eyebrow: '交互式探索器 // WIRESHARK 5.0.0',
      title: 'Wireshark 5.0 进程感知捕获、CLI 与主题模拟器',
      subtitle: '组合支持进程信息与 zstd 压缩的 CLI 命令，或实时预览 .jsonc 主题与分层配置文件的规则继承状态。',
      resetBtn: '重置',
      tabCli: '1. 进程感知捕获与 CLI 构建器',
      tabTheme: '2. 主题与配置文件继承模拟',
      toolLabel: 'CLI 工具',
      procLabel: '--process-info',
      optsLabel: '5.0 标志与统计 Tap',
      optZstd: '--compress zstd (4 MiB 可随机跳转)',
      optJsonCompact: '--json-compact (tshark)',
      optDiscard: '--discard-process-info (editcap)',
      optDist: '-z distribution,ip.src,ip.ttl (tshark)',
      cmdLabel: '实时生成的 CLI 命令',
      copyBtn: '复制',
      copiedBtn: '已复制！',
      treeLabel: '模拟 PCAPNG 帧与进程树 (frame.process.*)',
      metaLabel: '存储容器与 Tap 元数据',
      themeLabel: '内置 .JSONC 主题',
      profileLabel: '分层配置文件深度',
      swatchLabel: '主题语义色板与实时数据包列表预览',
      inheritLabel: '配置文件规则继承状态（已勾选 Include parent）',
      footNote: 'WIRESHARK 5.0.0 (2026-12-02) · wsutil/process_lookup.h · .jsonc 主题设计器 · 分层配置文件',
      procModes: [
        { id: 'off', label: 'off (禁用)' },
        { id: 'basic', label: 'basic (GUI 默认)' },
        { id: 'full', label: 'full (含 cmdline 与 PPID)' }
      ],
      profiles: [
        { id: 'default', label: 'Default' },
        { id: 'ir', label: 'Default -> Incident Response' },
        { id: 'h3', label: 'Default -> Incident Response -> HTTP/3 Debug' }
      ],
      lockedBadge: '🔒 继承自父级（锁定）',
      localBadge: '✎ 本地覆盖',
      statusDisabledProc: '未记录进程元数据 (off)',
      statusSanitized: '已脱敏：移除 epb_processid_threadid 与自定义 PIB (PEN 32622)',
      zstdOn: '已启用 zstd：独立 <=4 MiB 压缩帧，支持快速随机跳转',
      zstdOff: '未压缩 pcapng 容器',
      distOn: 'tshark 统计：Distribution (ip.src, ip.ttl) · 归一化香农熵 (Entropy): 0.742',
      jsonCompactOn: '紧凑 JSON：已去除 -T json 输出的缩进与多余空白',
      noExtraTap: '标准数据包解析管线'
    }
  };

  function getInheritanceRules(profileId) {
    if (profileId === 'default') {
      return [
        { rule: 'Bad TCP (tcp.analysis.flags)', source: 'Default', state: 'local', kind: 'coloring' },
        { rule: 'HTTP / HTTP2 / HTTP3', source: 'Default', state: 'local', kind: 'coloring' },
        { rule: 'hosts / services (Name Resolution)', source: 'Default', state: 'local', kind: 'hosts' }
      ];
    }
    if (profileId === 'ir') {
      return [
        { rule: 'Bad TCP (tcp.analysis.flags)', source: 'Default', state: 'locked', kind: 'coloring' },
        { rule: 'HTTP / HTTP2 / HTTP3', source: 'Default', state: 'locked', kind: 'coloring' },
        { rule: 'Suspicious Process (frame.process.name)', source: 'Incident Response', state: 'local', kind: 'tagging' },
        { rule: 'hosts / services (IR Overrides)', source: 'Incident Response', state: 'local', kind: 'hosts' }
      ];
    }
    return [
      { rule: 'Bad TCP (tcp.analysis.flags)', source: 'Default', state: 'locked', kind: 'coloring' },
      { rule: 'Suspicious Process (frame.process.name)', source: 'Incident Response', state: 'locked', kind: 'tagging' },
      { rule: 'HTTP/3 zstd Stream (http3.headers)', source: 'HTTP/3 Debug', state: 'local', kind: 'coloring' },
      { rule: 'Decode As: UDP 8443 -> QUIC', source: 'HTTP/3 Debug', state: 'local', kind: 'decode' }
    ];
  }

  function buildCommand(state) {
    var parts = [state.tool];
    var outExt = state.zstd ? 'pcapng.zst' : 'pcapng';

    if (state.tool === 'editcap') {
      if (state.discardProc) {
        parts.push('--discard-process-info');
      }
      if (state.zstd) {
        parts.push('--compress zstd');
      }
      parts.push('capture.pcapng');
      parts.push('sanitized.' + outExt);
      return parts.join(' ');
    }

    parts.push('-i eth0');
    if (state.procInfo !== 'off') {
      parts.push('--process-info=' + state.procInfo);
    }
    if (state.zstd) {
      parts.push('--compress zstd');
    }
    if (state.tool === 'tshark') {
      if (state.jsonCompact) {
        parts.push('-T json --json-compact');
      }
      if (state.distTap) {
        parts.push('-z distribution,ip.src,ip.ttl');
      }
    }
    parts.push('-w capture.' + outExt);
    return parts.join(' ');
  }

  function mount(el) {
    var langAttr = (el.getAttribute('data-lang') || 'en').toLowerCase();
    var t = I18N[langAttr] || I18N.en;

    var state = {
      tab: 'cli',
      tool: 'dumpcap',
      procInfo: 'full',
      zstd: true,
      jsonCompact: false,
      discardProc: false,
      distTap: false,
      themeId: 'catppuccin-mocha',
      profileId: 'h3',
      copied: false
    };

    function getTheme() {
      for (var i = 0; i < THEMES.length; i++) {
        if (THEMES[i].id === state.themeId) return THEMES[i];
      }
      return THEMES[0];
    }

    function render() {
      var html = '';
      html += '<div class="ws50-card">';
      html += '  <div class="ws50-head">';
      html += '    <div>';
      html += '      <div class="ws50-eyebrow">' + esc(t.eyebrow) + '</div>';
      html += '      <div class="ws50-title">' + esc(t.title) + '</div>';
      html += '      <div class="ws50-sub">' + esc(t.subtitle) + '</div>';
      html += '    </div>';
      html += '    <button type="button" class="ws50-reset" data-action="reset">' + esc(t.resetBtn) + '</button>';
      html += '  </div>';

      // Tabs
      html += '  <div class="ws50-tabs">';
      html += '    <button type="button" class="ws50-tab' + (state.tab === 'cli' ? ' is-active' : '') + '" data-tab="cli">' + esc(t.tabCli) + '</button>';
      html += '    <button type="button" class="ws50-tab' + (state.tab === 'theme' ? ' is-active' : '') + '" data-tab="theme">' + esc(t.tabTheme) + '</button>';
      html += '  </div>';

      if (state.tab === 'cli') {
        html += renderCliTab();
      } else {
        html += renderThemeTab();
      }

      html += '  <div class="ws50-foot">' + esc(t.footNote) + '</div>';
      html += '</div>';

      el.innerHTML = html;
      bindEvents();
    }

    function renderCliTab() {
      var cmd = buildCommand(state);
      var isEditcap = state.tool === 'editcap';
      var isTshark = state.tool === 'tshark';
      var out = '';

      out += '  <div class="ws50-controls">';
      // Tool selector
      out += '    <div class="ws50-ctrl-group">';
      out += '      <div class="ws50-ctrl-label">' + esc(t.toolLabel) + '</div>';
      out += '      <div class="ws50-pills">';
      ['dumpcap', 'tshark', 'editcap'].forEach(function (tool) {
        out += '<button type="button" class="ws50-pill' + (state.tool === tool ? ' is-active' : '') + '" data-tool="' + esc(tool) + '">' + esc(tool) + '</button>';
      });
      out += '      </div>';
      out += '    </div>';

      // --process-info selector
      out += '    <div class="ws50-ctrl-group">';
      out += '      <div class="ws50-ctrl-label">' + esc(t.procLabel) + '</div>';
      out += '      <div class="ws50-pills">';
      t.procModes.forEach(function (m) {
        var disabled = isEditcap ? ' disabled' : '';
        var active = !isEditcap && state.procInfo === m.id ? ' is-active' : '';
        out += '<button type="button" class="ws50-pill' + active + '" data-proc="' + esc(m.id) + '"' + disabled + '>' + esc(m.label) + '</button>';
      });
      out += '      </div>';
      out += '    </div>';

      // Toggles
      out += '    <div class="ws50-ctrl-group">';
      out += '      <div class="ws50-ctrl-label">' + esc(t.optsLabel) + '</div>';
      out += '      <div class="ws50-pills">';
      out += '<button type="button" class="ws50-pill' + (state.zstd ? ' is-active' : '') + '" data-toggle="zstd">' + esc(t.optZstd) + '</button>';
      out += '<button type="button" class="ws50-pill' + (isTshark && state.jsonCompact ? ' is-active' : '') + '" data-toggle="jsonCompact"' + (isTshark ? '' : ' disabled') + '>' + esc(t.optJsonCompact) + '</button>';
      out += '<button type="button" class="ws50-pill' + (isTshark && state.distTap ? ' is-active' : '') + '" data-toggle="distTap"' + (isTshark ? '' : ' disabled') + '>' + esc(t.optDist) + '</button>';
      out += '<button type="button" class="ws50-pill' + (isEditcap && state.discardProc ? ' is-active' : '') + '" data-toggle="discardProc"' + (isEditcap ? '' : ' disabled') + '>' + esc(t.optDiscard) + '</button>';
      out += '      </div>';
      out += '    </div>';
      out += '  </div>';

      // Stage
      out += '  <div class="ws50-stage">';
      out += '    <div class="ws50-cmd-box">';
      out += '      <div class="ws50-cmd-head">';
      out += '        <span class="ws50-panel-k">' + esc(t.cmdLabel) + '</span>';
      out += '        <button type="button" class="ws50-copy" data-action="copy">' + esc(state.copied ? t.copiedBtn : t.copyBtn) + '</button>';
      out += '      </div>';
      out += '      <pre class="ws50-code"><code>' + esc(cmd) + '</code></pre>';
      out += '    </div>';

      // Readout grid
      out += '    <div class="ws50-grid">';
      out += '      <div class="ws50-panel">';
      out += '        <div class="ws50-panel-k">' + esc(t.treeLabel) + '</div>';
      out += '        <pre class="ws50-tree"><code>' + esc(buildTreeText()) + '</code></pre>';
      out += '      </div>';
      out += '      <div class="ws50-panel">';
      out += '        <div class="ws50-panel-k">' + esc(t.metaLabel) + '</div>';
      out += '        <ul class="ws50-meta-list">';
      out += '          <li>' + esc(state.zstd ? t.zstdOn : t.zstdOff) + '</li>';
      if (isEditcap && state.discardProc) {
        out += '          <li>' + esc(t.statusSanitized) + '</li>';
      }
      if (isTshark && state.distTap) {
        out += '          <li>' + esc(t.distOn) + '</li>';
      }
      if (isTshark && state.jsonCompact) {
        out += '          <li>' + esc(t.jsonCompactOn) + '</li>';
      }
      if (!((isEditcap && state.discardProc) || (isTshark && (state.distTap || state.jsonCompact)))) {
        out += '          <li>' + esc(t.noExtraTap) + '</li>';
      }
      out += '        </ul>';
      out += '      </div>';
      out += '    </div>';
      out += '  </div>';
      return out;
    }

    function buildTreeText() {
      if (state.tool === 'editcap' && state.discardProc) {
        return [
          'Frame 42: 128 bytes on wire (pcapng EPB)',
          '  [epb_processid_threadid: REMOVED]',
          '  [Custom PIB (PEN 32622, type 3): REMOVED]',
          '  Internet Protocol Version 4, Src: 10.0.4.12, Dst: 172.16.0.80'
        ].join('\n');
      }
      if (state.tool !== 'editcap' && state.procInfo === 'off') {
        return [
          'Frame 42: 128 bytes on wire (pcapng EPB)',
          '  [' + t.statusDisabledProc + ']',
          '  Hypertext Transfer Protocol 3 (HTTP/3)'
        ].join('\n');
      }
      var lines = [
        'Frame 42: 128 bytes on wire (pcapng EPB + PEN 32622 PIB)',
        '  Process information',
        '    frame.process.pid: 48210',
        '    frame.process.name: curl',
        '    frame.process.start_time: 2026-12-02 09:14:03.112 UTC'
      ];
      if (state.procInfo === 'full' || state.tool === 'editcap') {
        lines.push('    frame.process.exe: /usr/bin/curl');
        lines.push('    frame.process.cmdline: curl --http3-only https://wireshark.org');
        lines.push('    frame.process.ppid: 48102');
        lines.push('    frame.process.user: devops (uid=1000)');
        lines.push('    frame.process.uuid: 9f4c2a10-7b1e-4d89-8c33-0a1b2c3d4e5f');
      }
      return lines.join('\n');
    }

    function renderThemeTab() {
      var theme = getTheme();
      var rules = getInheritanceRules(state.profileId);
      var out = '';

      out += '  <div class="ws50-controls ws50-controls-2">';
      out += '    <div class="ws50-ctrl-group">';
      out += '      <div class="ws50-ctrl-label">' + esc(t.themeLabel) + '</div>';
      out += '      <div class="ws50-pills">';
      THEMES.forEach(function (th) {
        out += '<button type="button" class="ws50-pill' + (state.themeId === th.id ? ' is-active' : '') + '" data-theme-id="' + esc(th.id) + '">' + esc(th.name) + '</button>';
      });
      out += '      </div>';
      out += '    </div>';

      out += '    <div class="ws50-ctrl-group">';
      out += '      <div class="ws50-ctrl-label">' + esc(t.profileLabel) + '</div>';
      out += '      <div class="ws50-pills">';
      t.profiles.forEach(function (pr) {
        out += '<button type="button" class="ws50-pill' + (state.profileId === pr.id ? ' is-active' : '') + '" data-profile-id="' + esc(pr.id) + '">' + esc(pr.label) + '</button>';
      });
      out += '      </div>';
      out += '    </div>';
      out += '  </div>';

      out += '  <div class="ws50-stage">';
      out += '    <div class="ws50-grid">';

      // Left: Theme Swatches + Mock Packet List
      out += '      <div class="ws50-panel">';
      out += '        <div class="ws50-panel-k">' + esc(t.swatchLabel) + ' · ' + esc(theme.file) + '</div>';
      out += '        <div class="ws50-swatches">';
      [
        ['bg', theme.bg],
        ['surface', theme.surface],
        ['fg', theme.fg],
        ['accent', theme.accent],
        ['http3', theme.http3Fg],
        ['err', theme.errFg]
      ].forEach(function (pair) {
        out += '<span class="ws50-swatch"><i style="background:' + esc(pair[1]) + '"></i>' + esc(pair[0]) + ' ' + esc(pair[1]) + '</span>';
      });
      out += '        </div>';

      out += '        <div class="ws50-pkt-preview" style="background:' + esc(theme.bg) + ';color:' + esc(theme.fg) + ';border-color:' + esc(theme.muted) + '">';
      out += '          <div class="ws50-pkt-hdr" style="background:' + esc(theme.surface) + ';color:' + esc(theme.muted) + '">';
      out += '            <span>No.</span><span>Delta</span><span>PID</span><span>Proc</span><span>Proto</span><span>Info</span>';
      out += '          </div>';
      out += '          <div class="ws50-pkt-row" style="background:' + esc(theme.http3Bg) + ';color:' + esc(theme.http3Fg) + '">';
      out += '            <span>41</span><span>0.004</span><span>48210</span><span>curl</span><span>HTTP3</span><span>HEADERS :status 200 (zstd)</span>';
      out += '          </div>';
      out += '          <div class="ws50-pkt-row" style="background:' + esc(theme.procBg) + ';color:' + esc(theme.procFg) + '">';
      out += '            <span>42</span><span>0.011</span><span>48210</span><span>curl</span><span>QUIC</span><span>Protected Payload</span>';
      out += '          </div>';
      out += '          <div class="ws50-pkt-row" style="background:' + esc(theme.errBg) + ';color:' + esc(theme.errFg) + '">';
      out += '            <span>43</span><span>0.128</span><span>1904</span><span>nginx</span><span>TCP</span><span>[TCP Retransmission]</span>';
      out += '          </div>';
      out += '        </div>';
      out += '      </div>';

      // Right: Profile Inheritance List
      out += '      <div class="ws50-panel">';
      out += '        <div class="ws50-panel-k">' + esc(t.inheritLabel) + '</div>';
      out += '        <div class="ws50-rules">';
      rules.forEach(function (r) {
        var badge = r.state === 'locked' ? t.lockedBadge : t.localBadge;
        var cls = r.state === 'locked' ? 'is-locked' : 'is-local';
        out += '          <div class="ws50-rule-row">';
        out += '            <div>';
        out += '              <div class="ws50-rule-name">' + esc(r.rule) + '</div>';
        out += '              <div class="ws50-rule-src">' + esc(r.kind) + ' · ' + esc(r.source) + '</div>';
        out += '            </div>';
        out += '            <span class="ws50-rule-badge ' + cls + '">' + esc(badge) + '</span>';
        out += '          </div>';
      });
      out += '        </div>';
      out += '      </div>';

      out += '    </div>';
      out += '  </div>';
      return out;
    }

    function bindEvents() {
      el.querySelectorAll('[data-tab]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.tab = btn.getAttribute('data-tab');
          render();
        });
      });

      el.querySelectorAll('[data-tool]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.tool = btn.getAttribute('data-tool');
          if (state.tool === 'editcap') {
            state.discardProc = true;
          }
          render();
        });
      });

      el.querySelectorAll('[data-proc]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          if (btn.disabled) return;
          state.procInfo = btn.getAttribute('data-proc');
          render();
        });
      });

      el.querySelectorAll('[data-toggle]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          if (btn.disabled) return;
          var k = btn.getAttribute('data-toggle');
          state[k] = !state[k];
          render();
        });
      });

      el.querySelectorAll('[data-theme-id]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.themeId = btn.getAttribute('data-theme-id');
          render();
        });
      });

      el.querySelectorAll('[data-profile-id]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.profileId = btn.getAttribute('data-profile-id');
          render();
        });
      });

      var copyBtn = el.querySelector('[data-action="copy"]');
      if (copyBtn) {
        copyBtn.addEventListener('click', function () {
          var cmd = buildCommand(state);
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(cmd).catch(function () {});
          }
          state.copied = true;
          render();
          setTimeout(function () {
            state.copied = false;
            render();
          }, 1400);
        });
      }

      var resetBtn = el.querySelector('[data-action="reset"]');
      if (resetBtn) {
        resetBtn.addEventListener('click', function () {
          state.tab = 'cli';
          state.tool = 'dumpcap';
          state.procInfo = 'full';
          state.zstd = true;
          state.jsonCompact = false;
          state.discardProc = false;
          state.distTap = false;
          state.themeId = 'catppuccin-mocha';
          state.profileId = 'h3';
          state.copied = false;
          render();
        });
      }
    }

    render();
  }

  function init() {
    document.querySelectorAll('#ws50-demo').forEach(mount);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
