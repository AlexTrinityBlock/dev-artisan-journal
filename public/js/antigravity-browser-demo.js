/* Google Antigravity Browser Use — Interactive Surface Matrix
 * Zero dependencies, localized via data-lang="en" | "zh-hant" | "zh-hans"
 */
(function () {
  'use strict';

  var SURFACE_ORDER = ['app-personal', 'app-enterprise', 'cli', 'ide', 'remote'];

  var UI = {
    en: {
      kicker: 'Interactive Surface Matrix',
      title: 'Antigravity Browser Use Across 5 Environments',
      sub: 'Select your Antigravity surface to inspect which browser engine it uses, setup requirements, capabilities, and a ready-to-run /browser prompt.',
      badge: 'BUILT-IN · DEVTOOLS MCP',
      surfaceLabel: 'Select Surface',
      engineCardTitle: 'Engine & Requirements',
      capCardTitle: 'Capabilities & Limits',
      checklistLabel: 'Setup Checklist',
      promptLabel: 'Ready-to-Use /browser Prompt',
      copy: 'Copy',
      copied: 'Copied',
      labels: {
        engine: 'Browser Engine',
        version: 'Version / Account',
        runtime: 'Runtime & Dependencies',
        trigger: 'Trigger Mode'
      },
      surfaces: {
        'app-personal': {
          chip: '1. App (Personal)',
          engineTag: 'Built-in Browser',
          engineTagMuted: false,
          engine: 'Antigravity Built-in Browser (managed Chromium)',
          version: 'Antigravity App v2.30.0+ · Personal Google Account',
          runtime: 'Zero setup — no external Chrome flags or Node.js required',
          trigger: 'Plain language or explicit /browser command',
          capabilities: [
            'Parallel browser tabs managed concurrently by the agent',
            'Live cursor overlay showing real-time clicks, typing, and scroll',
            'Pause-and-resume handoff for manual sign-in, 2FA, or CAPTCHA'
          ],
          limits: [
            'Not yet available on Remote Agents or Remote-SSH windows',
            'Requires a Personal Google Account on Antigravity App v2.30.0+'
          ],
          steps: [
            'Open Antigravity App (v2.30.0+) signed in with a personal Google account.',
            'Start your dev server or target URL locally or on staging.',
            'Prompt in plain language (or start with /browser) — no Chrome setup needed.'
          ],
          prompt: '/browser Open http://localhost:4321, test the responsive navbar at 375px and 1280px, click through 3 article cards, and verify zero console errors.'
        },
        'app-enterprise': {
          chip: '2. App (Business)',
          engineTag: 'Chrome DevTools MCP',
          engineTagMuted: false,
          engine: 'Chrome DevTools MCP (external Chrome attachment)',
          version: 'Antigravity App · Business / Enterprise Account',
          runtime: 'Bundled Node.js runtime included; requires Chrome v144+ with remote debugging enabled',
          trigger: 'Explicit /browser command (subject to organization admin policy)',
          capabilities: [
            'Attaches to Chrome v144+ via DevTools remote debugging',
            'DOM, network, console inspection, and live UI verification',
            'Respects enterprise MCP & browser governance policies'
          ],
          limits: [
            'Built-in Browser is not enabled for Business/Enterprise accounts',
            'Admin policy may restrict /browser or specific DevTools MCP tools'
          ],
          steps: [
            'Install or update Google Chrome to v144+ on the same machine.',
            'Enable remote debugging in Chrome (chrome://inspect/#remote-debugging or launch flag).',
            'Confirm your workspace admin policy allows Chrome DevTools MCP, then run /browser.'
          ],
          prompt: '/browser Attach to Chrome, open http://localhost:3000/dashboard, check failed network requests on initial load, and summarize any 4xx/5xx responses.'
        },
        cli: {
          chip: '3. CLI (agy)',
          engineTag: 'Chrome DevTools MCP',
          engineTagMuted: false,
          engine: 'Chrome DevTools MCP via npx',
          version: 'Antigravity CLI (agy) · MP4 recording supported in v1.5.9+',
          runtime: 'Node.js + npx + Chrome v144+ with remote debugging on the same machine',
          trigger: 'Explicit /browser command in interactive or agent session',
          capabilities: [
            'Press Alt + J or run /agents to monitor background browser agent progress',
            'Press Ctrl + K to approve pending browser or tool actions',
            'Automatic MP4 session recording on CLI v1.5.9+ for visual verification'
          ],
          limits: [
            'Requires Node.js (for npx) and Chrome v144+ running on the same host',
            'Interactive approval (Ctrl + K) required unless policy pre-approves'
          ],
          steps: [
            'Verify Node.js (npx) and Chrome v144+ with remote debugging are available locally.',
            'Launch agy in your project directory and submit a /browser task.',
            'Monitor with Alt + J or /agents, approve actions with Ctrl + K, and review the MP4 recording (v1.5.9+).'
          ],
          prompt: '/browser Launch http://localhost:5173, fill out the signup form with invalid and valid inputs, verify validation messages, and save the MP4 session recording.'
        },
        ide: {
          chip: '4. IDE / VS Code',
          engineTag: 'Chrome DevTools MCP',
          engineTagMuted: false,
          engine: 'Chrome DevTools MCP via npx',
          version: 'Antigravity IDE v2.6.0+ / VS Code extension v1.9.0+',
          runtime: 'Node.js + npx + Chrome v144+ with remote debugging (local workspace)',
          trigger: 'Explicit /browser command required',
          capabilities: [
            'Runs Lighthouse audits and captures Performance traces',
            'Inspects DOM, console logs, and network waterfalls directly in-IDE',
            'Supports evaluate_script when permitted by workspace policy'
          ],
          limits: [
            'Local workspace only — does not attach across Remote-SSH or containers',
            'evaluate_script execution is governed by IDE/workspace security policy'
          ],
          steps: [
            'Open a local workspace in Antigravity IDE (v2.6.0+) or VS Code (v1.9.0+).',
            'Ensure Node.js (npx) and Chrome v144+ with remote debugging are running locally.',
            'Run /browser in the agent chat to trigger Lighthouse, Performance trace, or DOM checks.'
          ],
          prompt: '/browser Open http://localhost:4321, run a Lighthouse audit and Performance trace, and list the top 3 Largest Contentful Paint bottlenecks.'
        },
        remote: {
          chip: '5. Remote / Container',
          engineTag: 'Remote Host / Limited',
          engineTagMuted: true,
          engine: 'Chrome DevTools MCP on remote host (where supported)',
          version: 'Remote-SSH · Dev Containers · Cloud Workstations',
          runtime: 'Chrome v144+ & Node.js must reside on the remote SSH host itself',
          trigger: 'Explicit /browser (Remote-SSH with host Chrome only)',
          capabilities: [
            'Remote-SSH can connect to Chrome running on the remote SSH host',
            'Standard workspace code/terminal agents continue to operate normally'
          ],
          limits: [
            'Remote-SSH connects to Chrome on the remote SSH host — NOT your local computer',
            'Dev Containers and cloud workstations cannot attach to local Chrome',
            'Built-in Browser agent is not yet available on Remote Agents / SSH windows'
          ],
          steps: [
            'For Remote-SSH: install Chrome v144+ and Node.js on the remote SSH host (not locally).',
            'For Dev Containers / Cloud Workstations: run browser tests headless in-container or switch to a local workspace for Chrome attachment.',
            'Avoid relying on the Built-in Browser agent in Remote Agent or SSH windows until supported.'
          ],
          prompt: '/browser Connect to Chrome on the remote SSH host, open http://127.0.0.1:8080/health, and verify rendered status badges.'
        }
      }
    },

    'zh-hant': {
      kicker: '互動式環境矩陣',
      title: 'Antigravity Browser Use 五大執行環境比較',
      sub: '選擇你的 Antigravity 使用環境，檢視對應的瀏覽器引擎、安裝需求、功能與限制，以及可直接使用的 /browser 提示詞。',
      badge: 'BUILT-IN · DEVTOOLS MCP',
      surfaceLabel: '選擇執行環境',
      engineCardTitle: '引擎與環境需求',
      capCardTitle: '能力與限制',
      checklistLabel: '設定檢查清單',
      promptLabel: '立即可用的 /browser 提示詞',
      copy: '複製',
      copied: '已複製',
      labels: {
        engine: '瀏覽器引擎',
        version: '版本 / 帳號類型',
        runtime: '執行環境與相依套件',
        trigger: '觸發方式'
      },
      surfaces: {
        'app-personal': {
          chip: '1. App（個人版）',
          engineTag: '內建瀏覽器',
          engineTagMuted: false,
          engine: 'Antigravity Built-in Browser（內建託管 Chromium）',
          version: 'Antigravity App v2.30.0+ · 個人 Google 帳號',
          runtime: '零設定 — 不需額外設定 Chrome 遠端除錯或安裝 Node.js',
          trigger: '自然語言或明確輸入 /browser 指令',
          capabilities: [
            'Agent 可同時開啟並操作多個平行分頁',
            '即時游標覆層（Live Cursor），清楚呈現點擊、輸入與捲動位置',
            '支援暫停與接手（Pause-and-resume），方便手動登入、2FA 或驗證'
          ],
          limits: [
            '目前尚未支援 Remote Agents 或 Remote-SSH 視窗',
            '需使用個人 Google 帳號搭配 Antigravity App v2.30.0+'
          ],
          steps: [
            '以個人 Google 帳號登入 Antigravity App（v2.30.0+）。',
            '啟動本地開發伺服器或準備目標網址。',
            '直接用自然語言或 /browser 下達任務，無需任何 Chrome 設定。'
          ],
          prompt: '/browser 開啟 http://localhost:4321，分別在 375px 與 1280px 測試響應式導覽列，點擊 3 張文章卡片並確認 console 零錯誤。'
        },
        'app-enterprise': {
          chip: '2. App（商業 / 企業版）',
          engineTag: 'Chrome DevTools MCP',
          engineTagMuted: false,
          engine: 'Chrome DevTools MCP（連接外部 Chrome）',
          version: 'Antigravity App · 商業版 / 企業版帳號',
          runtime: '內建打包 Node.js 執行環境；需本機安裝 Chrome v144+ 並開啟遠端除錯',
          trigger: '需明確使用 /browser 指令（受組織管理員政策規範）',
          capabilities: [
            '透過 DevTools 遠端除錯連接本機 Chrome v144+',
            '支援 DOM、網路請求、Console 檢查與即時 UI 驗證',
            '遵循企業 MCP 與瀏覽器存取控管政策'
          ],
          limits: [
            '商業 / 企業版帳號目前未啟用 Built-in Browser',
            '管理員政策可能會停用 /browser 或限制特定 DevTools MCP 工具'
          ],
          steps: [
            '在同一台機器安裝或更新 Google Chrome 至 v144+。',
            '在 Chrome 啟用遠端除錯（chrome://inspect/#remote-debugging 或啟動參數）。',
            '確認組織管理員政策允許 Chrome DevTools MCP 後，使用 /browser 執行。'
          ],
          prompt: '/browser 連接 Chrome 開啟 http://localhost:3000/dashboard，檢查首次載入失敗的網路請求，並整理所有 4xx/5xx 回應。'
        },
        cli: {
          chip: '3. CLI（agy）',
          engineTag: 'Chrome DevTools MCP',
          engineTagMuted: false,
          engine: '透過 npx 啟動 Chrome DevTools MCP',
          version: 'Antigravity CLI（agy）· v1.5.9+ 支援 MP4 錄影',
          runtime: '同機需具備 Node.js + npx + 開啟遠端除錯的 Chrome v144+',
          trigger: '在互動式或 Agent 工作階段中明確輸入 /browser',
          capabilities: [
            '按 Alt + J 或執行 /agents 即時監控瀏覽器 Agent 進度',
            '按 Ctrl + K 核准待確認的瀏覽器或工具操作',
            'CLI v1.5.9+ 支援自動錄製 MP4 操作影片供事後檢視'
          ],
          limits: [
            '必須在同一台主機具備 Node.js（供 npx 使用）與 Chrome v144+',
            '除非政策預先授權，否則需透過 Ctrl + K 手動核准操作'
          ],
          steps: [
            '確認本機已安裝 Node.js（npx）及開啟遠端除錯的 Chrome v144+。',
            '在專案目錄啟動 agy 並輸入 /browser 任務。',
            '使用 Alt + J 或 /agents 監控、Ctrl + K 核准動作，並檢視 MP4 錄影（v1.5.9+）。'
          ],
          prompt: '/browser 開啟 http://localhost:5173，分別以無效與有效資料填寫註冊表單，驗證提示訊息並保存 MP4 操作錄影。'
        },
        ide: {
          chip: '4. IDE / VS Code',
          engineTag: 'Chrome DevTools MCP',
          engineTagMuted: false,
          engine: '透過 npx 啟動 Chrome DevTools MCP',
          version: 'Antigravity IDE v2.6.0+ / VS Code 擴充套件 v1.9.0+',
          runtime: '本機工作區需具備 Node.js + npx + Chrome v144+（遠端除錯）',
          trigger: '必須明確使用 /browser 指令觸發',
          capabilities: [
            '支援執行 Lighthouse 稽核與擷取 Performance traces 效能追蹤',
            '在 IDE 內直接檢視 DOM、Console 紀錄與網路瀑布流',
            '在政策允許時可呼叫 evaluate_script 執行頁面腳本檢查'
          ],
          limits: [
            '僅限本機工作區 — 無法跨 Remote-SSH 或容器連接本機瀏覽器',
            'evaluate_script 權限受 IDE 與工作區安全政策限制'
          ],
          steps: [
            '在 Antigravity IDE（v2.6.0+）或 VS Code（v1.9.0+）開啟本機工作區。',
            '確認本機已備妥 Node.js（npx）與開啟遠端除錯的 Chrome v144+。',
            '在 Agent 對話中執行 /browser，進行 Lighthouse、Performance trace 或 DOM 驗證。'
          ],
          prompt: '/browser 開啟 http://localhost:4321，執行 Lighthouse 稽核與 Performance trace，並列出前 3 個影響 LCP 的效能瓶頸。'
        },
        remote: {
          chip: '5. 遠端 / 容器環境',
          engineTag: '遠端主機 / 受限',
          engineTagMuted: true,
          engine: '於遠端主機執行的 Chrome DevTools MCP（僅限支援環境）',
          version: 'Remote-SSH · Dev Containers · Cloud Workstations',
          runtime: 'Chrome v144+ 與 Node.js 必須安裝在遠端 SSH 主機本身',
          trigger: '明確使用 /browser（僅限遠端 SSH 主機已安裝 Chrome 時）',
          capabilities: [
            'Remote-SSH 可連接執行於「遠端 SSH 主機」上的 Chrome',
            '一般程式碼編輯與終端機 Agent 仍可正常運作'
          ],
          limits: [
            'Remote-SSH 連接的是遠端 SSH 主機上的 Chrome，而非你的本機電腦',
            'Dev Containers 與雲端工作站無法連接本機 Chrome',
            'Built-in Browser Agent 目前尚未支援 Remote Agents 與 SSH 視窗'
          ],
          steps: [
            '若使用 Remote-SSH：請在遠端 SSH 主機（非本機）安裝 Chrome v144+ 與 Node.js。',
            '若使用 Dev Containers / 雲端工作站：改用容器內無頭測試，或切換回本機工作區再連接 Chrome。',
            '在支援前，請勿於 Remote Agents 或 SSH 視窗依賴 Built-in Browser。'
          ],
          prompt: '/browser 連接遠端 SSH 主機上的 Chrome，開啟 http://127.0.0.1:8080/health 並驗證頁面狀態徽章。'
        }
      }
    },

    'zh-hans': {
      kicker: '交互式环境矩阵',
      title: 'Antigravity Browser Use 五大运行环境对比',
      sub: '选择你的 Antigravity 使用环境，查看对应的浏览器引擎、配置要求、能力与限制，以及可直接复制使用的 /browser 提示词。',
      badge: 'BUILT-IN · DEVTOOLS MCP',
      surfaceLabel: '选择运行环境',
      engineCardTitle: '引擎与环境要求',
      capCardTitle: '能力与限制',
      checklistLabel: '配置检查清单',
      promptLabel: '即用型 /browser 提示词',
      copy: '复制',
      copied: '已复制',
      labels: {
        engine: '浏览器引擎',
        version: '版本 / 账号类型',
        runtime: '运行时与依赖',
        trigger: '触发方式'
      },
      surfaces: {
        'app-personal': {
          chip: '1. App（个人版）',
          engineTag: '内置浏览器',
          engineTagMuted: false,
          engine: 'Antigravity Built-in Browser（内置托管 Chromium）',
          version: 'Antigravity App v2.30.0+ · 个人 Google 账号',
          runtime: '零配置 — 无需额外开启 Chrome 远程调试或安装 Node.js',
          trigger: '自然语言或显式输入 /browser 命令',
          capabilities: [
            'Agent 可并发打开并操作多个并行标签页',
            '实时光标叠加层（Live Cursor），直观展示点击、输入与滚动位置',
            '支持暂停与接管（Pause-and-resume），便于人工登录、2FA 或验证码处理'
          ],
          limits: [
            '暂不支持 Remote Agents 或 Remote-SSH 窗口',
            '需使用个人 Google 账号搭配 Antigravity App v2.30.0+'
          ],
          steps: [
            '使用个人 Google 账号登录 Antigravity App（v2.30.0+）。',
            '在本地或测试环境启动目标 Web 服务。',
            '直接用自然语言或 /browser 发起任务，无需配置 Chrome。'
          ],
          prompt: '/browser 打开 http://localhost:4321，分别在 375px 与 1280px 下测试响应式导航栏，点击 3 张文章卡片并确认控制台零报错。'
        },
        'app-enterprise': {
          chip: '2. App（商业 / 企业版）',
          engineTag: 'Chrome DevTools MCP',
          engineTagMuted: false,
          engine: 'Chrome DevTools MCP（连接外部 Chrome）',
          version: 'Antigravity App · 商业版 / 企业版账号',
          runtime: '内置打包 Node.js 运行时；需本机安装 Chrome v144+ 并开启远程调试',
          trigger: '需显式使用 /browser 命令（受组织管理员策略约束）',
          capabilities: [
            '通过 DevTools 远程调试连接本机 Chrome v144+',
            '支持 DOM、网络请求、Console 检查与实时 UI 验证',
            '遵循企业级 MCP 与浏览器治理策略'
          ],
          limits: [
            '商业 / 企业版账号暂未启用 Built-in Browser',
            '管理员策略可能会禁用 /browser 或限制特定 DevTools MCP 工具'
          ],
          steps: [
            '在同一台机器安装或更新 Google Chrome 至 v144+。',
            '在 Chrome 中开启远程调试（chrome://inspect/#remote-debugging 或启动参数）。',
            '确认管理员策略允许 Chrome DevTools MCP 后，执行 /browser。'
          ],
          prompt: '/browser 连接 Chrome 打开 http://localhost:3000/dashboard，排查首屏加载失败的网络请求并汇总所有 4xx/5xx 响应。'
        },
        cli: {
          chip: '3. CLI（agy）',
          engineTag: 'Chrome DevTools MCP',
          engineTagMuted: false,
          engine: '通过 npx 启动 Chrome DevTools MCP',
          version: 'Antigravity CLI（agy）· v1.5.9+ 支持 MP4 录屏',
          runtime: '同机需具备 Node.js + npx + 开启远程调试的 Chrome v144+',
          trigger: '在交互式或 Agent 会话中显式输入 /browser',
          capabilities: [
            '按 Alt + J 或运行 /agents 实时监控浏览器 Agent 进度',
            '按 Ctrl + K 审批待确认的浏览器或工具操作',
            'CLI v1.5.9+ 支持自动录制 MP4 会话视频以便复盘验证'
          ],
          limits: [
            '必须在同一台主机具备 Node.js（供 npx 使用）与 Chrome v144+',
            '除非策略预先放行，否则需通过 Ctrl + K 手动审批操作'
          ],
          steps: [
            '确认本机已安装 Node.js（npx）及开启远程调试的 Chrome v144+。',
            '在项目目录启动 agy 并提交 /browser 任务。',
            '使用 Alt + J 或 /agents 监控、Ctrl + K 审批操作，并查看 MP4 录屏（v1.5.9+）。'
          ],
          prompt: '/browser 打开 http://localhost:5173，分别使用无效和有效数据填写注册表单，验证校验提示并保存 MP4 会话录屏。'
        },
        ide: {
          chip: '4. IDE / VS Code',
          engineTag: 'Chrome DevTools MCP',
          engineTagMuted: false,
          engine: '通过 npx 启动 Chrome DevTools MCP',
          version: 'Antigravity IDE v2.6.0+ / VS Code 扩展 v1.9.0+',
          runtime: '本地工作区需具备 Node.js + npx + Chrome v144+（远程调试）',
          trigger: '必须显式使用 /browser 命令触发',
          capabilities: [
            '支持运行 Lighthouse 审计并采集 Performance traces 性能轨迹',
            '在 IDE 内直接检查 DOM、Console 日志与网络瀑布流',
            '在策略允许时可调用 evaluate_script 执行页面脚本检查'
          ],
          limits: [
            '仅限本地工作区 — 无法跨 Remote-SSH 或容器连接本地浏览器',
            'evaluate_script 权限受 IDE 与工作区安全策略管控'
          ],
          steps: [
            '在 Antigravity IDE（v2.6.0+）或 VS Code（v1.9.0+）中打开本地工作区。',
            '确认本机已准备 Node.js（npx）与开启远程调试的 Chrome v144+。',
            '在 Agent 对话中执行 /browser，运行 Lighthouse、Performance trace 或 DOM 校验。'
          ],
          prompt: '/browser 打开 http://localhost:4321，运行 Lighthouse 审计与 Performance trace，并列出影响 LCP 的前 3 个性能瓶颈。'
        },
        remote: {
          chip: '5. 远程 / 容器环境',
          engineTag: '远程主机 / 受限',
          engineTagMuted: true,
          engine: '运行于远程主机的 Chrome DevTools MCP（仅限支持环境）',
          version: 'Remote-SSH · Dev Containers · Cloud Workstations',
          runtime: 'Chrome v144+ 与 Node.js 必须安装在远程 SSH 主机本身',
          trigger: '显式使用 /browser（仅限远程 SSH 主机已安装 Chrome 时）',
          capabilities: [
            'Remote-SSH 可连接运行在「远程 SSH 主机」上的 Chrome',
            '常规代码编辑与终端 Agent 功能仍可正常运行'
          ],
          limits: [
            'Remote-SSH 连接的是远程 SSH 主机上的 Chrome，而不是你的本地电脑',
            'Dev Containers 与云端工作站无法连接本地 Chrome',
            'Built-in Browser Agent 暂不支持 Remote Agents 与 SSH 窗口'
          ],
          steps: [
            '若使用 Remote-SSH：请在远程 SSH 主机（而非本地）安装 Chrome v144+ 与 Node.js。',
            '若使用 Dev Containers / 云端工作站：改用容器内无头测试，或切换回本地工作区再连接 Chrome。',
            '在官方支持之前，请勿在 Remote Agents 或 SSH 窗口依赖 Built-in Browser。'
          ],
          prompt: '/browser 连接远程 SSH 主机上的 Chrome，打开 http://127.0.0.1:8080/health 并验证页面状态徽章。'
        }
      }
    }
  };

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (typeof text === 'string') node.textContent = text;
    return node;
  }

  function clearNode(node) {
    while (node.firstChild) {
      node.removeChild(node.firstChild);
    }
  }

  function padIndex(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function initLab(root) {
    if (root.getAttribute('data-agb-initialized') === 'true') return;
    root.setAttribute('data-agb-initialized', 'true');

    var rawLang = (root.getAttribute('data-lang') || 'en').toLowerCase();
    var t = UI[rawLang] || UI.en;
    var activeKey = 'app-personal';
    var copyTimer = null;

    clearNode(root);
    root.classList.add('agb-lab');

    // Header
    var head = el('div', 'agb-head');
    var headText = el('div', 'agb-head-text');
    headText.appendChild(el('span', 'agb-kicker', t.kicker));
    headText.appendChild(el('h3', 'agb-title', t.title));
    headText.appendChild(el('p', 'agb-sub', t.sub));
    head.appendChild(headText);
    head.appendChild(el('span', 'agb-badge', t.badge));
    root.appendChild(head);

    // Surface selector
    var controls = el('div', 'agb-controls');
    controls.appendChild(el('span', 'agb-controls-label', t.surfaceLabel));
    var chipsWrap = el('div', 'agb-chips');
    chipsWrap.setAttribute('role', 'group');
    chipsWrap.setAttribute('aria-label', t.surfaceLabel);

    var chipButtons = {};
    SURFACE_ORDER.forEach(function (key) {
      var s = t.surfaces[key];
      var btn = el('button', 'agb-chip', s.chip);
      btn.type = 'button';
      btn.setAttribute('data-surface', key);
      btn.setAttribute('aria-pressed', key === activeKey ? 'true' : 'false');
      btn.addEventListener('click', function () {
        if (activeKey === key) return;
        activeKey = key;
        renderActive();
      });
      chipButtons[key] = btn;
      chipsWrap.appendChild(btn);
    });
    controls.appendChild(chipsWrap);
    root.appendChild(controls);

    // 2-Column Detail Grid
    var grid = el('div', 'agb-grid');
    var engineCard = el('div', 'agb-card');
    var capCard = el('div', 'agb-card');
    grid.appendChild(engineCard);
    grid.appendChild(capCard);
    root.appendChild(grid);

    // Setup Checklist
    var checklist = el('div', 'agb-checklist');
    root.appendChild(checklist);

    // Prompt Box
    var promptBox = el('div', 'agb-prompt');
    var promptHead = el('div', 'agb-prompt-head');
    promptHead.appendChild(el('span', 'agb-prompt-label', t.promptLabel));
    var copyBtn = el('button', 'agb-copy-btn', t.copy);
    copyBtn.type = 'button';
    promptHead.appendChild(copyBtn);
    promptBox.appendChild(promptHead);
    var promptCode = el('pre', 'agb-prompt-code', '');
    promptBox.appendChild(promptCode);
    root.appendChild(promptBox);

    copyBtn.addEventListener('click', function () {
      var currentPrompt = t.surfaces[activeKey].prompt;
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(currentPrompt).then(markCopied, fallbackCopy);
      } else {
        fallbackCopy();
      }

      function fallbackCopy() {
        var ta = document.createElement('textarea');
        ta.value = currentPrompt;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try {
          document.execCommand('copy');
          markCopied();
        } catch (err) {
          // Ignore clipboard errors in restricted contexts
        }
        document.body.removeChild(ta);
      }

      function markCopied() {
        copyBtn.textContent = t.copied;
        copyBtn.classList.add('is-copied');
        if (copyTimer) clearTimeout(copyTimer);
        copyTimer = setTimeout(function () {
          copyBtn.textContent = t.copy;
          copyBtn.classList.remove('is-copied');
        }, 1600);
      }
    });

    function addKvRow(list, label, value) {
      var li = el('li', 'agb-kv-row');
      li.appendChild(el('span', 'agb-kv-label', label));
      li.appendChild(el('span', 'agb-kv-value', value));
      list.appendChild(li);
    }

    function renderActive() {
      var data = t.surfaces[activeKey];

      SURFACE_ORDER.forEach(function (key) {
        chipButtons[key].setAttribute('aria-pressed', key === activeKey ? 'true' : 'false');
      });

      // Engine & Requirements Card
      clearNode(engineCard);
      var engHead = el('div', 'agb-card-head');
      engHead.appendChild(el('h4', 'agb-card-title', t.engineCardTitle));
      var engTag = el(
        'span',
        data.engineTagMuted ? 'agb-card-tag is-muted' : 'agb-card-tag',
        data.engineTag
      );
      engHead.appendChild(engTag);
      engineCard.appendChild(engHead);

      var kvList = el('ul', 'agb-kv-list');
      addKvRow(kvList, t.labels.engine, data.engine);
      addKvRow(kvList, t.labels.version, data.version);
      addKvRow(kvList, t.labels.runtime, data.runtime);
      addKvRow(kvList, t.labels.trigger, data.trigger);
      engineCard.appendChild(kvList);

      // Capabilities & Limits Card
      clearNode(capCard);
      var capHead = el('div', 'agb-card-head');
      capHead.appendChild(el('h4', 'agb-card-title', t.capCardTitle));
      capCard.appendChild(capHead);

      var bullets = el('ul', 'agb-bullets');
      data.capabilities.forEach(function (item) {
        bullets.appendChild(el('li', 'agb-bullet', item));
      });
      data.limits.forEach(function (item) {
        bullets.appendChild(el('li', 'agb-bullet is-limit', item));
      });
      capCard.appendChild(bullets);

      // Setup Checklist
      clearNode(checklist);
      checklist.appendChild(el('span', 'agb-section-label', t.checklistLabel));
      var stepsList = el('ol', 'agb-steps');
      data.steps.forEach(function (stepText, idx) {
        var li = el('li', 'agb-step');
        li.appendChild(el('span', 'agb-step-num', padIndex(idx + 1)));
        li.appendChild(el('span', 'agb-step-text', stepText));
        stepsList.appendChild(li);
      });
      checklist.appendChild(stepsList);

      // Ready-to-use /browser Prompt
      promptCode.textContent = data.prompt;
      copyBtn.textContent = t.copy;
      copyBtn.classList.remove('is-copied');
    }

    renderActive();
  }

  function initAll() {
    var nodes = document.querySelectorAll('[data-agb-lab]');
    for (var i = 0; i < nodes.length; i++) {
      initLab(nodes[i]);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }
})();
