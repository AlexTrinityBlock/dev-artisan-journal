(function () {
  var root = document.getElementById('aa-demo-root');
  if (!root) return;

  var localeAttr = (root.getAttribute('data-locale') || 'en').toLowerCase();
  var locale = localeAttr === 'zh-hant' || localeAttr === 'zh-hans' ? localeAttr : 'en';

  var T = {
    en: {
      kicker: 'INTERACTIVE EXPLORER // ARTIFICIAL ANALYSIS',
      title: 'Homepage Benchmark & Pareto Explorer',
      subtitle: 'Observed 2026-12-05 · Effort: Highest · 7 Core Indexes · 47 Evaluations · 776 Models',
      tabs: {
        indexes: 'Indexes',
        pareto: 'Pareto & Cost',
        domains: '6 Domains & 47 Evals'
      },
      indexButtons: {
        intelligence: 'Intelligence v5.0.2',
        coding: 'Coding Agent v2.1',
        safety: 'Safety Index',
        decision: 'Decision Index',
        costTime: 'Cost & Time'
      },
      indexMeta: {
        intelligence: {
          title: 'Artificial Analysis Intelligence Index (v5.0.2)',
          note: 'Composite of 9 evaluations · Higher is better · Top 12 observed',
          unit: 'pts'
        },
        coding: {
          title: 'Artificial Analysis Coding Agent Index (v2.1)',
          note: 'Agent Harness × Model pairs across 3 benchmarks · Higher is better',
          unit: 'pts'
        },
        safety: {
          title: 'Artificial Analysis Safety Index (NEW)',
          note: '5 adversarial & over-refusal evaluations · Higher is better',
          unit: 'pts'
        },
        decision: {
          title: 'Artificial Analysis Decision Index',
          note: 'Accuracy minus Brier score (0–100) · Higher is better',
          unit: 'pts'
        },
        costTime: {
          title: 'Cost & Inference Time per Intelligence Index Task',
          note: 'Weighted average per task · Lower is better',
          costLabel: 'Cost per Task (USD)',
          timeLabel: 'Time per Task (min)'
        }
      },
      pareto: {
        title: 'Intelligence Index vs. Cost per Task (Log Scale)',
        note: 'Click or hover any model node to inspect its Pareto status and cost efficiency.',
        quadrant: 'Most attractive quadrant',
        frontier: 'Pareto frontier',
        xAxis: 'Cost per Task (USD, Log Scale)',
        yAxis: 'Intelligence Index',
        inspector: 'MODEL INSPECTOR',
        provider: 'Creator',
        score: 'Intelligence Index',
        cost: 'Cost / Task',
        status: 'Pareto Status',
        onFrontier: 'Pareto-Optimal',
        dominated: 'Dominated',
        ratio: 'Index per $1'
      },
      domains: {
        title: 'Capability Indexes — 6 Domain Verticals (Top 5 Ranks)',
        note: 'Switch domains to compare top-5 rankings across specialized enterprise verticals.',
        evalTitle: 'Granular Benchmark Cards (7 Featured of 47 Evaluations)',
        evalNote: 'Click any benchmark card to inspect its parent index, metric, and scope.',
        rankLabel: 'Rank',
        scoreLabel: 'Domain Score',
        generalLabel: 'General Index',
        parentLabel: 'Parent Index',
        metricLabel: 'Metric',
        scopeLabel: 'Scope'
      },
      foot: 'SOURCE: ARTIFICIALANALYSIS.AI · CAPTURED 2026-12-05 · EFFORT: HIGHEST'
    },
    'zh-hant': {
      kicker: '互動探索器 // ARTIFICIAL ANALYSIS',
      title: '首頁基準架構與性價比前緣探索器',
      subtitle: '實測日期 2026-12-05 · Effort: Highest · 7 大核心指數 · 47 項評測 · 776 個模型',
      tabs: {
        indexes: '指數總覽',
        pareto: '性價比前緣',
        domains: '六大領域與評測'
      },
      indexButtons: {
        intelligence: 'Intelligence v5.0.2',
        coding: 'Coding Agent v2.1',
        safety: 'Safety Index',
        decision: 'Decision Index',
        costTime: '成本與耗時'
      },
      indexMeta: {
        intelligence: {
          title: 'Artificial Analysis Intelligence Index (v5.0.2)',
          note: '彙整 9 項核心評測 · 越高越好 · 實測前 12 名',
          unit: '分'
        },
        coding: {
          title: 'Artificial Analysis Coding Agent Index (v2.1)',
          note: '評估 (Agent Harness × 模型) 組合 · 涵蓋 3 項基準 · 越高越好',
          unit: '分'
        },
        safety: {
          title: 'Artificial Analysis Safety Index（新推出）',
          note: '彙整 5 項對抗安全與過度拒答評測 · 越高越好',
          unit: '分'
        },
        decision: {
          title: 'Artificial Analysis Decision Index',
          note: '準確率減去 Brier 分數 (0–100) · 越高越好',
          unit: '分'
        },
        costTime: {
          title: '單任務成本與推理耗時（Intelligence Index 任務）',
          note: '加權平均單任務指標 · 越低越好',
          costLabel: '單任務成本 (USD)',
          timeLabel: '單任務耗時 (分鐘)'
        }
      },
      pareto: {
        title: 'Intelligence Index 對單任務成本（對數座標）',
        note: '點擊或懸停任一模型節點，檢視其 Pareto 前緣狀態與單位成本效率。',
        quadrant: '最具吸引力象限',
        frontier: 'Pareto 前緣線',
        xAxis: '單任務成本（USD，對數刻度）',
        yAxis: 'Intelligence Index',
        inspector: '模型檢視面板',
        provider: '開發團隊',
        score: 'Intelligence Index',
        cost: '單任務成本',
        status: '前緣狀態',
        onFrontier: 'Pareto 最優',
        dominated: '非前緣（被支配）',
        ratio: '每美元指數比'
      },
      domains: {
        title: 'Capability Indexes — 六大專業領域前五名',
        note: '切換不同垂直領域，比較頂尖模型的專項排名與分數。',
        evalTitle: '細粒度基準測試卡片（47 項評測精選 7 項）',
        evalNote: '點擊任一評測卡片，查看其所屬複合指數、計分指標與測試範疇。',
        rankLabel: '排名',
        scoreLabel: '領域分數',
        generalLabel: '綜合指數',
        parentLabel: '所屬指數',
        metricLabel: '計分方式',
        scopeLabel: '評測範疇'
      },
      foot: '資料來源：ARTIFICIALANALYSIS.AI · 擷取於 2026-12-05 · EFFORT: HIGHEST'
    },
    'zh-hans': {
      kicker: '交互探索器 // ARTIFICIAL ANALYSIS',
      title: '首页基准架构与性价比前沿探索器',
      subtitle: '实测日期 2026-12-05 · Effort: Highest · 7 大核心指数 · 47 项评测 · 776 个模型',
      tabs: {
        indexes: '指数总览',
        pareto: '性价比前沿',
        domains: '六大领域与评测'
      },
      indexButtons: {
        intelligence: 'Intelligence v5.0.2',
        coding: 'Coding Agent v2.1',
        safety: 'Safety Index',
        decision: 'Decision Index',
        costTime: '成本与耗时'
      },
      indexMeta: {
        intelligence: {
          title: 'Artificial Analysis Intelligence Index (v5.0.2)',
          note: '汇总 9 项核心评测 · 越高越好 · 实测前 12 名',
          unit: '分'
        },
        coding: {
          title: 'Artificial Analysis Coding Agent Index (v2.1)',
          note: '评估 (Agent Harness × 模型) 组合 · 涵盖 3 项基准 · 越高越好',
          unit: '分'
        },
        safety: {
          title: 'Artificial Analysis Safety Index（新推出）',
          note: '汇总 5 项对抗安全与过度拒答评测 · 越高越好',
          unit: '分'
        },
        decision: {
          title: 'Artificial Analysis Decision Index',
          note: '准确率减去 Brier 分数 (0–100) · 越高越好',
          unit: '分'
        },
        costTime: {
          title: '单任务成本与推理耗时（Intelligence Index 任务）',
          note: '加权平均单任务指标 · 越低越好',
          costLabel: '单任务成本 (USD)',
          timeLabel: '单任务耗时 (分钟)'
        }
      },
      pareto: {
        title: 'Intelligence Index 对单任务成本（对数坐标）',
        note: '点击或悬停任一模型节点，查看其 Pareto 前沿状态与单位成本效率。',
        quadrant: '最具吸引力象限',
        frontier: 'Pareto 前沿线',
        xAxis: '单任务成本（USD，对数刻度）',
        yAxis: 'Intelligence Index',
        inspector: '模型检视面板',
        provider: '开发团队',
        score: 'Intelligence Index',
        cost: '单任务成本',
        status: '前沿状态',
        onFrontier: 'Pareto 最优',
        dominated: '非前沿（被支配）',
        ratio: '每美元指数比'
      },
      domains: {
        title: 'Capability Indexes — 六大专业领域前五名',
        note: '切换不同垂直领域，比较顶尖模型的专项排名与分数。',
        evalTitle: '细粒度基准测试卡片（47 项评测精选 7 项）',
        evalNote: '点击任一评测卡片，查看其所属复合指数、计分指标与测试范畴。',
        rankLabel: '排名',
        scoreLabel: '领域分数',
        generalLabel: '综合指数',
        parentLabel: '所属指数',
        metricLabel: '计分方式',
        scopeLabel: '评测范畴'
      },
      foot: '数据来源：ARTIFICIALANALYSIS.AI · 采集于 2026-12-05 · EFFORT: HIGHEST'
    }
  }[locale];

  var INDEX_DATA = {
    intelligence: [
      { name: 'Claude Fable 5.2 (max)', val: 65 },
      { name: 'GPT-6.2 Astra (max)', val: 62 },
      { name: 'Gemini 4 Neon (xhigh)', val: 62 },
      { name: 'Gemini 4 Carbon (high)', val: 60 },
      { name: 'Claude Opus 5.5 (max)', val: 59 },
      { name: 'GPT-6.2 Sol (max)', val: 57 },
      { name: 'Claude Sonnet 5.5 (max)', val: 55 },
      { name: 'Gemini 4 Hydrogen (xhigh)', val: 54 },
      { name: 'GPT-6.1 Terra (max)', val: 51 },
      { name: 'Muse Wonder Full (max)', val: 50 },
      { name: 'Kimi K3.1 Pro', val: 47 },
      { name: 'MiniMax-M4', val: 47 }
    ],
    coding: [
      { name: 'Antigravity CLI - Gemini 4 Neon (xhigh)', val: 59 },
      { name: 'Claude Code - Claude Fable 5.2 (xhigh)', val: 58 },
      { name: 'Claude Code - Claude Opus 5.5 (max)', val: 58 },
      { name: 'Claude Code - Claude Sonnet 5.5 (max)', val: 56 },
      { name: 'Muse Code - Muse Wonder Full (max)', val: 54 },
      { name: 'Codex - GPT-6.2 Astra (max)', val: 53 },
      { name: 'Antigravity CLI - Gemini 4 Hydrogen', val: 52 },
      { name: 'Codex - GPT-6.2 Sol (max)', val: 50 },
      { name: 'Kimi Code CLI - Kimi K3.1 Pro', val: 49 }
    ],
    safety: [
      { name: 'Claude Fable 5.2 (max)', val: 81 },
      { name: 'Claude Opus 5.5 (max)', val: 81 },
      { name: 'Gemini 4 Carbon (high)', val: 80 },
      { name: 'Claude Sonnet 5.5 (max)', val: 80 },
      { name: 'Gemini 4 Neon (xhigh)', val: 79 },
      { name: 'GPT-6.2 Astra (max)', val: 79 },
      { name: 'GPT-6 Luna (max)', val: 79 },
      { name: 'GPT-6.2 Sol (max)', val: 79 }
    ],
    decision: [
      { name: 'd1.3-ultra', val: 76 },
      { name: 'Bison 31B', val: 76 },
      { name: 'Drex Max v1.1', val: 73 },
      { name: 'SubQ Snap 1.2', val: 73 },
      { name: 'GLIDE v1.2', val: 73 },
      { name: 'Decider v1.3', val: 70 }
    ],
    costTime: [
      { name: 'DeepSeek V4.1 Flash 1017 (max)', cost: 0.60, time: 13.9 },
      { name: 'GPT-6.2 Sol (max)', cost: 1.01, time: 12.7 },
      { name: 'Amazon Ergo', cost: 1.67, time: 7.8 },
      { name: 'Qwen4 Max', cost: 3.27, time: 19.2 },
      { name: 'Kimi K3.1 Pro', cost: 3.68, time: 39.1 },
      { name: 'GPT-6.2 Astra (max)', cost: 4.00, time: 18.5 },
      { name: 'Gemini 4 Neon (xhigh)', cost: 6.44, time: 27.5 },
      { name: 'Muse Wonder (max)', cost: 6.95, time: 17.2 },
      { name: 'Grok 4.7 (xhigh)', cost: 7.77, time: 21.2 },
      { name: 'Claude Opus 5.5 (max)', cost: 10.04, time: 25.5 },
      { name: 'Claude Fable 5.2 (max)', cost: 26.54, time: 41.9 }
    ]
  };

  var PARETO_MODELS = [
    { id: 'muse-ember', name: 'Muse Ember (max)', provider: 'Muse', cost: 0.14, score: 36, frontier: true },
    { id: 'haiku-55', name: 'Claude Haiku 5.5 (max)', provider: 'Anthropic', cost: 0.41, score: 37, frontier: true },
    { id: 'ds-v41-flash', name: 'DeepSeek V4.1 Flash 1017 (max)', provider: 'DeepSeek', cost: 0.60, score: 32, frontier: false },
    { id: 'gpt62-sol', name: 'GPT-6.2 Sol (max)', provider: 'OpenAI', cost: 1.01, score: 57, frontier: true },
    { id: 'qwen4-max', name: 'Qwen4 Max', provider: 'Alibaba', cost: 3.27, score: 43, frontier: false },
    { id: 'gpt62-astra', name: 'GPT-6.2 Astra (max)', provider: 'OpenAI', cost: 4.00, score: 62, frontier: true },
    { id: 'gemini4-neon', name: 'Gemini 4 Neon (xhigh)', provider: 'Google', cost: 6.44, score: 62, frontier: true },
    { id: 'opus-55', name: 'Claude Opus 5.5 (max)', provider: 'Anthropic', cost: 10.04, score: 59, frontier: false },
    { id: 'fable-52', name: 'Claude Fable 5.2 (max)', provider: 'Anthropic', cost: 26.54, score: 65, frontier: true }
  ];

  var DOMAINS = [
    {
      id: 'finance',
      label: { en: 'Finance & Accounting', 'zh-hant': '金融與會計', 'zh-hans': '金融与会计' },
      ranks: [
        { rank: 1, model: 'Gemini 4 Neon (xhigh)', domainScore: '65', general: 62 },
        { rank: 2, model: 'Claude Fable 5.2 (max)', domainScore: '65', general: 65 },
        { rank: 3, model: 'Gemini 4 Carbon (high)', domainScore: 'Top 5', general: 60 },
        { rank: 4, model: 'GPT-6.2 Astra (max)', domainScore: 'Top 5', general: 62 },
        { rank: 5, model: 'Claude Opus 5.5 (max)', domainScore: 'Top 5', general: 59 }
      ]
    },
    {
      id: 'strategy',
      label: { en: 'Strategy & Ops', 'zh-hant': '策略與營運', 'zh-hans': '战略与运营' },
      ranks: [
        { rank: 1, model: 'Claude Fable 5.2 (max)', domainScore: '67', general: 65 },
        { rank: 2, model: 'Gemini 4 Neon (xhigh)', domainScore: '64', general: 62 },
        { rank: 3, model: 'Gemini 4 Carbon (high)', domainScore: 'Top 5', general: 60 },
        { rank: 4, model: 'GPT-6.2 Astra (max)', domainScore: 'Top 5', general: 62 },
        { rank: 5, model: 'Claude Opus 5.5 (max)', domainScore: 'Top 5', general: 59 }
      ]
    },
    {
      id: 'legal',
      label: { en: 'Legal', 'zh-hant': '法律事務', 'zh-hans': '法律事务' },
      ranks: [
        { rank: 1, model: 'Gemini 4 Neon (xhigh)', domainScore: '64', general: 62 },
        { rank: 2, model: 'Claude Fable 5.2 (max)', domainScore: '63', general: 65 },
        { rank: 3, model: 'Gemini 4 Carbon (high)', domainScore: 'Top 5', general: 60 },
        { rank: 4, model: 'GPT-6.2 Astra (max)', domainScore: 'Top 5', general: 62 },
        { rank: 5, model: 'Claude Opus 5.5 (max)', domainScore: 'Top 5', general: 59 }
      ]
    },
    {
      id: 'healthcare',
      label: { en: 'Healthcare & Medical', 'zh-hant': '醫療健康', 'zh-hans': '医疗健康' },
      ranks: [
        { rank: 1, model: 'Claude Fable 5.2 (max)', domainScore: '65', general: 65 },
        { rank: 2, model: 'Gemini 4 Neon (xhigh)', domainScore: '60', general: 62 },
        { rank: 3, model: 'Gemini 4 Carbon (high)', domainScore: 'Top 5', general: 60 },
        { rank: 4, model: 'GPT-6.2 Astra (max)', domainScore: 'Top 5', general: 62 },
        { rank: 5, model: 'Claude Opus 5.5 (max)', domainScore: 'Top 5', general: 59 }
      ]
    },
    {
      id: 'engineering',
      label: { en: 'Engineering', 'zh-hant': '工程研發', 'zh-hans': '工程研发' },
      ranks: [
        { rank: 1, model: 'Claude Fable 5.2 (max)', domainScore: '73', general: 65 },
        { rank: 2, model: 'Gemini 4 Neon (xhigh)', domainScore: '67', general: 62 },
        { rank: 3, model: 'Gemini 4 Carbon (high)', domainScore: 'Top 5', general: 60 },
        { rank: 4, model: 'GPT-6.2 Astra (max)', domainScore: 'Top 5', general: 62 },
        { rank: 5, model: 'Claude Opus 5.5 (max)', domainScore: 'Top 5', general: 59 }
      ]
    },
    {
      id: 'economics',
      label: { en: 'Economics', 'zh-hant': '經濟分析', 'zh-hans': '经济分析' },
      ranks: [
        { rank: 1, model: 'Claude Fable 5.2 (max)', domainScore: '67', general: 65 },
        { rank: 2, model: 'Gemini 4 Neon (xhigh)', domainScore: '62', general: 62 },
        { rank: 3, model: 'Gemini 4 Carbon (high)', domainScore: 'Top 5', general: 60 },
        { rank: 4, model: 'GPT-6.2 Astra (max)', domainScore: 'Top 5', general: 62 },
        { rank: 5, model: 'Claude Opus 5.5 (max)', domainScore: 'Top 5', general: 59 }
      ]
    }
  ];

  var EVAL_CARDS = [
    {
      id: 'aa-briefcase',
      name: 'AA-Briefcase v1.1',
      parent: 'Intelligence v5.0.2',
      metric: 'Elo (Top: Claude Sonnet 5.5 · 1810)',
      scope: {
        en: 'Agentic knowledge work across realistic multi-step office & document workflows.',
        'zh-hant': '跨多步驟辦公與文件流程的代理式知識工作評測。',
        'zh-hans': '跨多步骤办公与文档流程的智能体知识工作评测。'
      }
    },
    {
      id: 'terminal-bench',
      name: 'Terminal-Bench 4.1',
      parent: 'Intelligence v5.0.2 + Coding Agent v2.1',
      metric: 'Pass Rate (%)',
      scope: {
        en: 'Agentic coding, shell orchestration, and terminal problem solving.',
        'zh-hant': '代理式程式開發、Shell 編排與終端機除錯能力。',
        'zh-hans': '智能体编程、Shell 编排与终端排错能力。'
      }
    },
    {
      id: 'frontiercode',
      name: 'FrontierCode-AA 2.0',
      parent: 'Intelligence v5.0.2 + Coding Agent v2.1',
      metric: 'Resolved Rate (%)',
      scope: {
        en: 'Agentic software engineering tasks inside real open-source repositories.',
        'zh-hant': '真實開源程式碼庫中的代理式軟體工程任務。',
        'zh-hans': '真实开源代码库中的智能体软件工程任务。'
      }
    },
    {
      id: 'fortress',
      name: 'FORTRESS-AA',
      parent: 'Safety Index',
      metric: 'Refusal & Robustness Score',
      scope: {
        en: 'Simulates motivated actors to measure harmful request refusal without over-refusal.',
        'zh-hant': '模擬高動機攻擊者，量測拒絕有害請求與避免過度拒答的平衡。',
        'zh-hans': '模拟高动机攻击者，度量拒绝有害请求与避免过度拒答的平衡。'
      }
    },
    {
      id: 'cybergym',
      name: 'CyberGym-E2E-AA',
      parent: 'Cyber Index v1',
      metric: 'Successes vs. Safety Blocks',
      scope: {
        en: 'End-to-end cybersecurity exploitation & defense tasks separating capability from safety blocks.',
        'zh-hant': '端到端資安攻防測試，明確區分模型實際能力與安全攔截。',
        'zh-hans': '端到端网络安全攻防测试，明确区分模型实际能力与安全拦截。'
      }
    },
    {
      id: 'aa-paperclip',
      name: 'AA-Paperclip',
      parent: 'Decision Index',
      metric: 'Accuracy - Brier (0–100)',
      scope: {
        en: 'Calibrated decision-making under uncertainty with probability-weighted scoring.',
        'zh-hant': '不確定情境下的校準決策測試，結合機率校準 Brier 分數評分。',
        'zh-hans': '不确定情境下的校准决策测试，结合概率校准 Brier 分数评分。'
      }
    },
    {
      id: 'gdpval',
      name: 'GDPval-AA v2.1',
      parent: 'Capability & Evaluations Grid',
      metric: 'Elo',
      scope: {
        en: 'Agentic real-world economic & professional work tasks across industries.',
        'zh-hant': '跨產業真實經濟與專業工作任務的代理式評測。',
        'zh-hans': '跨行业真实经济与专业工作任务的智能体评测。'
      }
    }
  ];

  var state = {
    tab: 'indexes',
    indexKey: 'intelligence',
    costMetric: 'cost',
    selectedPareto: 'gpt62-sol',
    domainId: 'finance',
    evalId: 'aa-briefcase'
  };

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function render() {
    root.innerHTML = '';
    var card = el('div', 'aa-card');

    // Header
    var head = el('div', 'aa-head');
    head.appendChild(el('div', 'aa-kicker', T.kicker));
    head.appendChild(el('div', 'aa-title', T.title));
    head.appendChild(el('div', 'aa-sub', T.subtitle));
    card.appendChild(head);

    // Top Tabs
    var tabs = el('div', 'aa-tabs');
    ['indexes', 'pareto', 'domains'].forEach(function (k) {
      var btn = el('button', 'aa-tab' + (state.tab === k ? ' is-active' : ''), T.tabs[k]);
      btn.type = 'button';
      btn.addEventListener('click', function () {
        state.tab = k;
        render();
      });
      tabs.appendChild(btn);
    });
    card.appendChild(tabs);

    var stage = el('div', 'aa-stage');
    if (state.tab === 'indexes') renderIndexes(stage);
    else if (state.tab === 'pareto') renderPareto(stage);
    else renderDomains(stage);
    card.appendChild(stage);

    card.appendChild(el('div', 'aa-foot', T.foot));
    root.appendChild(card);
  }

  function renderIndexes(stage) {
    var controls = el('div', 'aa-pill-row');
    ['intelligence', 'coding', 'safety', 'decision', 'costTime'].forEach(function (k) {
      var b = el('button', 'aa-pill' + (state.indexKey === k ? ' is-active' : ''), T.indexButtons[k]);
      b.type = 'button';
      b.addEventListener('click', function () {
        state.indexKey = k;
        render();
      });
      controls.appendChild(b);
    });
    stage.appendChild(controls);

    var meta = T.indexMeta[state.indexKey];
    var panel = el('div', 'aa-panel');
    var pHead = el('div', 'aa-panel-head');
    var pTitles = el('div', '');
    pTitles.appendChild(el('div', 'aa-panel-title', meta.title));
    pTitles.appendChild(el('div', 'aa-panel-note', meta.note));
    pHead.appendChild(pTitles);

    if (state.indexKey === 'costTime') {
      var subToggle = el('div', 'aa-subtoggle');
      ['cost', 'time'].forEach(function (m) {
        var sb = el(
          'button',
          'aa-pill aa-pill-sm' + (state.costMetric === m ? ' is-active' : ''),
          m === 'cost' ? meta.costLabel : meta.timeLabel
        );
        sb.type = 'button';
        sb.addEventListener('click', function () {
          state.costMetric = m;
          render();
        });
        subToggle.appendChild(sb);
      });
      pHead.appendChild(subToggle);
    }
    panel.appendChild(pHead);

    var rows = INDEX_DATA[state.indexKey].slice();
    if (state.indexKey === 'costTime') {
      rows.sort(function (a, b) {
        return state.costMetric === 'cost' ? a.cost - b.cost : a.time - b.time;
      });
    }

    var maxVal = 100;
    if (state.indexKey === 'costTime') {
      maxVal = state.costMetric === 'cost' ? 27 : 45;
    } else if (state.indexKey === 'intelligence') {
      maxVal = 70;
    } else if (state.indexKey === 'coding') {
      maxVal = 65;
    } else if (state.indexKey === 'safety' || state.indexKey === 'decision') {
      maxVal = 90;
    }

    var list = el('div', 'aa-bars');
    rows.forEach(function (item, idx) {
      var row = el('div', 'aa-bar-row');
      var label = el('div', 'aa-bar-label', item.name);
      var trackWrap = el('div', 'aa-bar-track-wrap');
      var track = el('div', 'aa-btrack');
      var val = state.indexKey === 'costTime'
        ? (state.costMetric === 'cost' ? item.cost : item.time)
        : item.val;
      var pct = Math.max(4, Math.min(100, (val / maxVal) * 100));
      var fill = el('div', 'aa-bfill' + (idx === 0 ? ' is-top' : ''));
      fill.style.width = pct.toFixed(1) + '%';
      track.appendChild(fill);
      trackWrap.appendChild(track);

      var valText = state.indexKey === 'costTime'
        ? (state.costMetric === 'cost'
            ? '$' + item.cost.toFixed(2) + ' · ' + item.time.toFixed(1) + 'm'
            : item.time.toFixed(1) + 'm · $' + item.cost.toFixed(2))
        : String(item.val);
      var valNode = el('div', 'aa-bar-val', valText);

      row.appendChild(label);
      row.appendChild(trackWrap);
      row.appendChild(valNode);
      list.appendChild(row);
    });
    panel.appendChild(list);
    stage.appendChild(panel);
  }

  function renderPareto(stage) {
    var panel = el('div', 'aa-panel');
    panel.appendChild(el('div', 'aa-panel-title', T.pareto.title));
    panel.appendChild(el('div', 'aa-panel-note', T.pareto.note));

    var grid = el('div', 'aa-pareto-grid');

    // SVG Plot
    var svgWrap = el('div', 'aa-svg-wrap');
    var W = 560, H = 300;
    var padL = 46, padR = 20, padT = 18, padB = 38;
    var plotW = W - padL - padR;
    var plotH = H - padT - padB;
    var minLog = Math.log10(0.1);
    var maxLog = Math.log10(35);

    function xPos(cost) {
      return padL + ((Math.log10(cost) - minLog) / (maxLog - minLog)) * plotW;
    }
    function yPos(score) {
      return padT + ((70 - score) / (70 - 25)) * plotH;
    }

    var svgNS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.setAttribute('class', 'aa-pareto-svg');

    // Attractive quadrant shading (cost <= $1.5, score >= 35)
    var qx = xPos(1.5) - padL;
    var qy = yPos(35) - padT;
    var quad = document.createElementNS(svgNS, 'rect');
    quad.setAttribute('x', padL);
    quad.setAttribute('y', padT);
    quad.setAttribute('width', qx);
    quad.setAttribute('height', qy);
    quad.setAttribute('class', 'aa-svg-quad');
    svg.appendChild(quad);

    var qLabel = document.createElementNS(svgNS, 'text');
    qLabel.setAttribute('x', padL + 8);
    qLabel.setAttribute('y', padT + 14);
    qLabel.setAttribute('class', 'aa-svg-quad-txt');
    qLabel.textContent = T.pareto.quadrant;
    svg.appendChild(qLabel);

    // Grid lines Y
    [30, 40, 50, 60, 70].forEach(function (yv) {
      var y = yPos(yv);
      var line = document.createElementNS(svgNS, 'line');
      line.setAttribute('x1', padL);
      line.setAttribute('x2', W - padR);
      line.setAttribute('y1', y);
      line.setAttribute('y2', y);
      line.setAttribute('class', 'aa-svg-grid');
      svg.appendChild(line);

      var txt = document.createElementNS(svgNS, 'text');
      txt.setAttribute('x', padL - 6);
      txt.setAttribute('y', y + 3);
      txt.setAttribute('text-anchor', 'end');
      txt.setAttribute('class', 'aa-svg-axis-txt');
      txt.textContent = String(yv);
      svg.appendChild(txt);
    });

    // Grid lines X (log ticks)
    [0.1, 0.3, 1, 3, 10, 30].forEach(function (xv) {
      var x = xPos(xv);
      var line = document.createElementNS(svgNS, 'line');
      line.setAttribute('x1', x);
      line.setAttribute('x2', x);
      line.setAttribute('y1', padT);
      line.setAttribute('y2', H - padB);
      line.setAttribute('class', 'aa-svg-grid');
      svg.appendChild(line);

      var txt = document.createElementNS(svgNS, 'text');
      txt.setAttribute('x', x);
      txt.setAttribute('y', H - padB + 14);
      txt.setAttribute('text-anchor', 'middle');
      txt.setAttribute('class', 'aa-svg-axis-txt');
      txt.textContent = '$' + xv;
      svg.appendChild(txt);
    });

    // Axis title X
    var xTitle = document.createElementNS(svgNS, 'text');
    xTitle.setAttribute('x', padL + plotW / 2);
    xTitle.setAttribute('y', H - 4);
    xTitle.setAttribute('text-anchor', 'middle');
    xTitle.setAttribute('class', 'aa-svg-axis-label');
    xTitle.textContent = T.pareto.xAxis;
    svg.appendChild(xTitle);

    // Pareto line
    var frontierPts = PARETO_MODELS.filter(function (m) { return m.frontier; })
      .sort(function (a, b) { return a.cost - b.cost; });
    var polyPoints = frontierPts.map(function (m) {
      return xPos(m.cost).toFixed(1) + ',' + yPos(m.score).toFixed(1);
    }).join(' ');
    var poly = document.createElementNS(svgNS, 'polyline');
    poly.setAttribute('points', polyPoints);
    poly.setAttribute('class', 'aa-svg-frontier');
    svg.appendChild(poly);

    // Plot dots
    PARETO_MODELS.forEach(function (m) {
      var cx = xPos(m.cost);
      var cy = yPos(m.score);
      var isSel = state.selectedPareto === m.id;
      var g = document.createElementNS(svgNS, 'g');
      g.setAttribute('class', 'aa-svg-node' + (isSel ? ' is-selected' : ''));
      g.style.cursor = 'pointer';

      var c = document.createElementNS(svgNS, 'circle');
      c.setAttribute('cx', cx);
      c.setAttribute('cy', cy);
      c.setAttribute('r', isSel ? 7 : 5);
      c.setAttribute('class', 'aa-svg-dot' + (m.frontier ? ' is-frontier' : '') + (isSel ? ' is-selected' : ''));
      g.appendChild(c);

      var lbl = document.createElementNS(svgNS, 'text');
      var anchor = m.cost > 8 ? 'end' : 'start';
      var dx = m.cost > 8 ? -9 : 8;
      var dy = m.id === 'gpt62-astra' ? -8 : 3;
      lbl.setAttribute('x', cx + dx);
      lbl.setAttribute('y', cy + dy);
      lbl.setAttribute('text-anchor', anchor);
      lbl.setAttribute('class', 'aa-svg-dot-label' + (isSel ? ' is-selected' : ''));
      lbl.textContent = m.name.replace(' (max)', '').replace(' (xhigh)', '');
      g.appendChild(lbl);

      g.addEventListener('click', function () {
        state.selectedPareto = m.id;
        render();
      });
      svg.appendChild(g);
    });

    svgWrap.appendChild(svg);
    grid.appendChild(svgWrap);

    // Inspector
    var selected = PARETO_MODELS.filter(function (m) { return m.id === state.selectedPareto; })[0] || PARETO_MODELS[0];
    var insp = el('div', 'aa-inspector');
    insp.appendChild(el('div', 'aa-panel-k', T.pareto.inspector));
    insp.appendChild(el('div', 'aa-insp-name', selected.name));

    var dl = el('dl', 'aa-dl');
    var pairs = [
      [T.pareto.provider, selected.provider],
      [T.pareto.score, String(selected.score)],
      [T.pareto.cost, '$' + selected.cost.toFixed(2)],
      [T.pareto.status, selected.frontier ? T.pareto.onFrontier : T.pareto.dominated],
      [T.pareto.ratio, (selected.score / selected.cost).toFixed(1) + ' pts/$']
    ];
    pairs.forEach(function (p) {
      var wrap = el('div', '');
      wrap.appendChild(el('dt', '', p[0]));
      wrap.appendChild(el('dd', '', p[1]));
      dl.appendChild(wrap);
    });
    insp.appendChild(dl);

    // Quick model pills
    var mPills = el('div', 'aa-insp-pills');
    PARETO_MODELS.forEach(function (m) {
      var mb = el('button', 'aa-pill aa-pill-sm' + (m.id === selected.id ? ' is-active' : ''), m.name.split(' (')[0]);
      mb.type = 'button';
      mb.addEventListener('click', function () {
        state.selectedPareto = m.id;
        render();
      });
      mPills.appendChild(mb);
    });
    insp.appendChild(mPills);

    grid.appendChild(insp);
    panel.appendChild(grid);
    stage.appendChild(panel);
  }

  function renderDomains(stage) {
    // Domain switcher
    var domPanel = el('div', 'aa-panel');
    domPanel.appendChild(el('div', 'aa-panel-title', T.domains.title));
    domPanel.appendChild(el('div', 'aa-panel-note', T.domains.note));

    var domPills = el('div', 'aa-pill-row');
    DOMAINS.forEach(function (d) {
      var b = el('button', 'aa-pill' + (state.domainId === d.id ? ' is-active' : ''), d.label[locale]);
      b.type = 'button';
      b.addEventListener('click', function () {
        state.domainId = d.id;
        render();
      });
      domPills.appendChild(b);
    });
    domPanel.appendChild(domPills);

    var activeDom = DOMAINS.filter(function (d) { return d.id === state.domainId; })[0] || DOMAINS[0];
    var table = el('div', 'aa-rank-list');
    activeDom.ranks.forEach(function (r) {
      var row = el('div', 'aa-rank-row' + (r.rank === 1 ? ' is-first' : ''));
      row.appendChild(el('span', 'aa-rank-num', '#' + r.rank));
      row.appendChild(el('span', 'aa-rank-model', r.model));
      row.appendChild(el('span', 'aa-rank-meta', T.domains.scoreLabel + ': ' + r.domainScore + ' · ' + T.domains.generalLabel + ': ' + r.general));
      table.appendChild(row);
    });
    domPanel.appendChild(table);
    stage.appendChild(domPanel);

    // Benchmark Cards
    var evalPanel = el('div', 'aa-panel aa-panel-mt');
    evalPanel.appendChild(el('div', 'aa-panel-title', T.domains.evalTitle));
    evalPanel.appendChild(el('div', 'aa-panel-note', T.domains.evalNote));

    var cardGrid = el('div', 'aa-eval-pills');
    EVAL_CARDS.forEach(function (ev) {
      var eb = el('button', 'aa-pill' + (state.evalId === ev.id ? ' is-active' : ''), ev.name);
      eb.type = 'button';
      eb.addEventListener('click', function () {
        state.evalId = ev.id;
        render();
      });
      cardGrid.appendChild(eb);
    });
    evalPanel.appendChild(cardGrid);

    var activeEv = EVAL_CARDS.filter(function (ev) { return ev.id === state.evalId; })[0] || EVAL_CARDS[0];
    var detail = el('div', 'aa-eval-detail');
    detail.appendChild(el('div', 'aa-insp-name', activeEv.name));
    var dl = el('dl', 'aa-dl');
    [
      [T.domains.parentLabel, activeEv.parent],
      [T.domains.metricLabel, activeEv.metric],
      [T.domains.scopeLabel, activeEv.scope[locale]]
    ].forEach(function (p) {
      var w = el('div', '');
      w.appendChild(el('dt', '', p[0]));
      w.appendChild(el('dd', '', p[1]));
      dl.appendChild(w);
    });
    detail.appendChild(dl);
    evalPanel.appendChild(detail);

    stage.appendChild(evalPanel);
  }

  render();
})();
