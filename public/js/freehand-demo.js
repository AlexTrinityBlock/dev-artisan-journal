(() => {
  'use strict';

  const LOCALE_TEXT = {
    en: {
      kicker: 'Interactive Lab · Freehand (arXiv:2612.02442)',
      title: 'Crutch vs. Cage Explorer & Trajectory Meter',
      sub: 'Explore how removing behavioral rules, 10–34 tools, and auto-compaction flips from a crutch on weaker models to a +5.1 pp / -49% cost advantage on frontier models—then scrub through three real task trajectories.',
      tabs: [
        { id: 'explorer', label: '1. Crutch vs. Cage Explorer' },
        { id: 'trajectory', label: '2. Trajectory & Meter Simulator' },
      ],
      tierLabel: 'Model Tier',
      tiers: [
        { id: 'frontier', label: 'Frontier Models (Cage → Freed)' },
        { id: 'lower', label: 'Lower-Tier Models (Crutch Needed)' },
      ],
      frontierViewLabel: 'Frontier Analysis View',
      frontierViews: [
        { id: 'aggregate', label: '10-Setting Average & Lockstep' },
        { id: 'per_setting', label: 'Per-Benchmark (Table 2)' },
        { id: 'ablations', label: 'Controlled Ablations' },
      ],
      modelSelectLabel: 'Model',
      metricLabels: {
        score: 'Score',
        cost: 'Cost / Task',
        time: 'Net Time',
        calls: 'Tool Calls',
        tokens: 'Total Tokens',
        peakCtx: 'Peak Context',
        outcome: 'Outcome',
      },
      aggTitle: '10-Setting Average (GPT-6-astra & Claude Opus 5.5 across 5 Benchmarks)',
      aggBadge: '11/11 Best Score & Lowest Cost',
      lockstepTitle: 'Controlled 5-Way Lockstep Validation (44 Common Tasks, 440 Trials)',
      lockstepNote: 'Competing harnesses took 17%–62% longer on the exact same machine, API, and time window.',
      perSettingTitle: 'Frontier Per-Setting Comparison: Freehand vs. First-Party Harness',
      ablationTitle: 'Controlled Ablations on GPT-6-astra (ALE & Terminal-Bench 4)',
      ablationNote: 'Removing transcript.json self-management keeps accuracy flat but raises cost (+19% ALE, +7% TB4). Restoring Codex prompt+tools drops accuracy (-3.8 pp ALE) and spikes cost (+68%).',
      lowerTitle: 'Crutch-to-Cage Reversal on Lower-Tier Models (Terminal-Bench 4, 5 Rounds)',
      lowerBadge: 'Presets Help Weaker Models',
      lowerNote: 'The exact same DeepSeek Harness (0.2.2rc2) that boosts DeepSeek V4.1 Flash by +5.1 pp trails Freehand by -6.0 pp on GPT-6-astra and -4.4 pp on Claude Opus 5.5.',
      reversalTitle: 'Same Harness, Opposite Effect (DeepSeek Harness 0.2.2rc2 vs. Freehand)',
      caseLabel: 'Case Study',
      cases: [
        { id: 'gui', label: 'OSWorld 2.1 · GUI Batching' },
        { id: 'pdf', label: 'ALE · PDF Parsing' },
        { id: 'timeout', label: 'TB4 · Timeout Polling' },
      ],
      stepLabel: 'Trajectory Step',
      prevBtn: 'Prev',
      nextBtn: 'Next',
      playBtn: 'Play',
      pauseBtn: 'Pause',
      resetBtn: 'Reset',
      mainstreamHead: 'Mainstream Harness',
      freehandHead: 'Freehand (bash + transcript.json)',
      meterHead: 'Simulated Freehand Per-Turn Meter',
      footerLeft: 'Data: Zeng et al. (2026), arXiv:2612.02442 · 5 Domains, 191 Rounds',
      footerRight: '1 Primitive (bash) · ~0.35K Prefix',
      passed: 'Passed',
      failed: 'Failed',
    },
    'zh-hant': {
      kicker: '互動實驗室 · Freehand (arXiv:2612.02442)',
      title: '枴杖 vs. 牢籠探索器與軌跡計量模擬器',
      sub: '比較移除行為規則、10–34 個工具與自動壓縮後，為何對弱模型失去「枴杖」、對前沿模型卻帶來 +5.1 pp 準確率與 -49% 成本優勢，並逐步檢視三個真實任務軌跡。',
      tabs: [
        { id: 'explorer', label: '1. 枴杖 vs. 牢籠探索器' },
        { id: 'trajectory', label: '2. 任務軌跡與計量模擬器' },
      ],
      tierLabel: '模型層級',
      tiers: [
        { id: 'frontier', label: '前沿模型（解開牢籠）' },
        { id: 'lower', label: '較弱 / 次級模型（仍需枴杖）' },
      ],
      frontierViewLabel: '前沿分析視角',
      frontierViews: [
        { id: 'aggregate', label: '10 組設定平均與同窗鎖步驗證' },
        { id: 'per_setting', label: '各基準細項（Table 2）' },
        { id: 'ablations', label: '控制變因消融實驗' },
      ],
      modelSelectLabel: '選擇模型',
      metricLabels: {
        score: '得分',
        cost: '單任務成本',
        time: '淨耗時',
        calls: '呼叫次數',
        tokens: '總 Token',
        peakCtx: '峰值上下文',
        outcome: '結果',
      },
      aggTitle: '10 組設定平均（GPT-6-astra 與 Claude Opus 5.5 橫跨 5 大基準）',
      aggBadge: '11/11 設定最高分且最低成本',
      lockstepTitle: '5 路同機同窗鎖步驗證（44 道共通任務，440 次試驗）',
      lockstepNote: '在完全相同的機器、API 與時間窗口下，其他框架耗時多出 17%–62%。',
      perSettingTitle: '前沿模型各基準對比：Freehand vs. 原廠官方框架',
      ablationTitle: 'GPT-6-astra 控制消融實驗（ALE 與 Terminal-Bench 4）',
      ablationNote: '移除 transcript.json 自我管理會使成本上升（ALE +19%、TB4 +7%）；加回 Codex 提示詞與工具則使準確率下降 -3.8 pp、成本暴增 +68%。',
      lowerTitle: '較弱模型上的「枴杖反轉」現象（Terminal-Bench 4，5 輪）',
      lowerBadge: '預設規則有助弱模型',
      lowerNote: '完全相同的 DeepSeek Harness (0.2.2rc2) 在 DeepSeek V4.1 Flash 上可提升 +5.1 pp，但在 GPT-6-astra 與 Claude Opus 5.5 上反而落後 Freehand -6.0 pp 與 -4.4 pp。',
      reversalTitle: '同一框架、相反效應（DeepSeek Harness 0.2.2rc2 vs. Freehand）',
      caseLabel: '案例研究',
      cases: [
        { id: 'gui', label: 'OSWorld 2.1 · GUI 批次腳本' },
        { id: 'pdf', label: 'ALE · PDF 磁碟過濾' },
        { id: 'timeout', label: 'TB4 · 逾時輪詢消除' },
      ],
      stepLabel: '軌跡進度',
      prevBtn: '上一步',
      nextBtn: '下一步',
      playBtn: '播放',
      pauseBtn: '暫停',
      resetBtn: '重設',
      mainstreamHead: '主流框架',
      freehandHead: 'Freehand（bash + transcript.json）',
      meterHead: '模擬 Freehand 每輪狀態列計量輸出',
      footerLeft: '數據來源：Zeng et al. (2026), arXiv:2612.02442 · 5 大領域 191 輪評測',
      footerRight: '單一原語 (bash) · ~0.35K 前綴',
      passed: '通過',
      failed: '失敗',
    },
    'zh-hans': {
      kicker: '互动实验室 · Freehand (arXiv:2612.02442)',
      title: '拐杖 vs. 牢笼探索器与轨迹计量模拟器',
      sub: '对比移除行为规则、10–34 个工具与自动压缩后，为何对弱模型失去“拐杖”、对前沿模型却带来 +5.1 pp 准确率与 -49% 成本优势，并逐步查看三个真实任务轨迹。',
      tabs: [
        { id: 'explorer', label: '1. 拐杖 vs. 牢笼探索器' },
        { id: 'trajectory', label: '2. 任务轨迹与计量模拟器' },
      ],
      tierLabel: '模型层级',
      tiers: [
        { id: 'frontier', label: '前沿模型（解开牢笼）' },
        { id: 'lower', label: '较弱 / 次级模型（仍需拐杖）' },
      ],
      frontierViewLabel: '前沿分析视角',
      frontierViews: [
        { id: 'aggregate', label: '10 组设置平均与同窗锁步验证' },
        { id: 'per_setting', label: '各基准细项（Table 2）' },
        { id: 'ablations', label: '控制变量消融实验' },
      ],
      modelSelectLabel: '选择模型',
      metricLabels: {
        score: '得分',
        cost: '单任务成本',
        time: '净耗时',
        calls: '调用次数',
        tokens: '总 Token',
        peakCtx: '峰值上下文',
        outcome: '结果',
      },
      aggTitle: '10 组设置平均（GPT-6-astra 与 Claude Opus 5.5 横跨 5 大基准）',
      aggBadge: '11/11 设置最高分且最低成本',
      lockstepTitle: '5 路同机同窗锁步验证（44 道共通任务，440 次试验）',
      lockstepNote: '在完全相同的机器、API 与时间窗口下，其他框架耗时多出 17%–62%。',
      perSettingTitle: '前沿模型各基准对比：Freehand vs. 原厂官方框架',
      ablationTitle: 'GPT-6-astra 控制消融实验（ALE 与 Terminal-Bench 4）',
      ablationNote: '移除 transcript.json 自我管理会使成本上升（ALE +19%、TB4 +7%）；加回 Codex 提示词与工具则使准确率下降 -3.8 pp、成本暴增 +68%。',
      lowerTitle: '较弱模型上的“拐杖反转”现象（Terminal-Bench 4，5 轮）',
      lowerBadge: '预设规则有助弱模型',
      lowerNote: '完全相同的 DeepSeek Harness (0.2.2rc2) 在 DeepSeek V4.1 Flash 上可提升 +5.1 pp，但在 GPT-6-astra 与 Claude Opus 5.5 上反而落后 Freehand -6.0 pp 与 -4.4 pp。',
      reversalTitle: '同一框架、相反效应（DeepSeek Harness 0.2.2rc2 vs. Freehand）',
      caseLabel: '案例研究',
      cases: [
        { id: 'gui', label: 'OSWorld 2.1 · GUI 批量脚本' },
        { id: 'pdf', label: 'ALE · PDF 磁盘过滤' },
        { id: 'timeout', label: 'TB4 · 超时轮询消除' },
      ],
      stepLabel: '轨迹进度',
      prevBtn: '上一步',
      nextBtn: '下一步',
      playBtn: '播放',
      pauseBtn: '暂停',
      resetBtn: '重置',
      mainstreamHead: '主流框架',
      freehandHead: 'Freehand（bash + transcript.json）',
      meterHead: '模拟 Freehand 每轮状态栏计量输出',
      footerLeft: '数据来源：Zeng et al. (2026), arXiv:2612.02442 · 5 大领域 191 轮评测',
      footerRight: '单一原语 (bash) · ~0.35K 前缀',
      passed: '通过',
      failed: '失败',
    },
  };

  const DATA = {
    aggregate10: [
      { name: 'Freehand', score: 63.2, cost: 3.23, time: 31.7, isFreehand: true },
      { name: 'Pi', score: 59.3, cost: 4.49, time: 36.5 },
      { name: 'First-party (Codex / Claude Code)', score: 58.4, cost: 6.70, time: 33.0 },
      { name: 'DeepSeek Harness', score: 57.4, cost: 12.76, time: 35.1 },
      { name: 'OpenCode', score: 56.8, cost: 5.16, time: 32.0 },
    ],
    lockstep5: [
      { name: 'Freehand', score: 69.1, time: 6.25, mult: '1.00x', isFreehand: true },
      { name: 'Pi', score: 59.3, time: 7.24, mult: '1.17x' },
      { name: 'Codex / Claude Code', score: 59.3, time: 7.18, mult: '1.22x' },
      { name: 'DeepSeek Harness', score: 61.2, time: 6.89, mult: '1.28x' },
      { name: 'OpenCode', score: 68.6, time: 8.70, mult: '1.62x' },
    ],
    frontierModels: [
      {
        id: 'astra',
        label: 'GPT-6-astra',
        partner: 'Codex CLI',
        rows: [
          { bench: 'Terminal-Bench 4 (63)', fhScore: 57.1, fpScore: 54.6, fhCost: 3.12, fpCost: 5.88, fhTime: 18.7, fpTime: 19.0 },
          { bench: 'TB-Science (70)', fhScore: 63.8, fpScore: 58.1, fhCost: 7.71, fpCost: 12.99, fhTime: 58.9, fpTime: 35.3 },
          { bench: "Agents' Last Exam (105)", fhScore: 67.5, fpScore: 63.6, fhCost: 1.92, fpCost: 4.45, fhTime: 14.3, fpTime: 13.4 },
          { bench: 'OSWorld 2.1 (108)', fhScore: 76.2, fpScore: 68.3, fhCost: 3.96, fpCost: 14.94, fhTime: 12.0, fpTime: 23.2 },
          { bench: 'AutomationBench (600)', fhScore: 49.5, fpScore: 44.8, fhCost: 0.56, fpCost: 0.89, fhTime: 2.0, fpTime: 2.2 },
        ],
      },
      {
        id: 'opus',
        label: 'Claude Opus 5.5',
        partner: 'Claude Code',
        rows: [
          { bench: 'Terminal-Bench 4 (63)', fhScore: 61.9, fpScore: 54.9, fhCost: 3.38, fpCost: 4.91, fhTime: 39.3, fpTime: 43.6 },
          { bench: 'TB-Science (70)', fhScore: 55.2, fpScore: 54.3, fhCost: 8.16, fpCost: 12.86, fhTime: 129.7, fpTime: 132.9 },
          { bench: "Agents' Last Exam (105)", fhScore: 66.5, fpScore: 62.2, fhCost: 1.16, fpCost: 2.29, fhTime: 25.6, fpTime: 31.2 },
          { bench: 'OSWorld 2.1 (108)', fhScore: 80.1, fpScore: 74.9, fhCost: 2.09, fpCost: 7.49, fhTime: 15.5, fpTime: 28.2 },
          { bench: 'AutomationBench (600)', fhScore: 54.4, fpScore: 47.9, fhCost: 0.19, fpCost: 0.27, fhTime: 0.9, fpTime: 1.0 },
        ],
      },
      {
        id: 'carbon',
        label: 'Gemini 4 Carbon',
        partner: 'Gemini CLI',
        rows: [
          { bench: 'Terminal-Bench 4 (63)', fhScore: 57.1, fpScore: 49.5, fhCost: 8.76, fpCost: 13.72, fhTime: 107.9, fpTime: 108.1 },
        ],
      },
    ],
    ablations: [
      { variant: 'Freehand (Full)', aleScore: 67.5, aleCost: 1.92, tb4Score: 57.1, tb4Cost: 3.12, note: 'Baseline: ~200w prompt + bash + transcript.json' },
      { variant: 'w/o Self-Management (90% auto-compact)', aleScore: 67.7, aleCost: 2.28, tb4Score: 56.8, tb4Cost: 3.35, note: '+19% ALE cost, +7% TB4 cost' },
      { variant: '+Codex Prompt + Tools', aleScore: 63.7, aleCost: 3.23, tb4Score: 54.6, tb4Cost: 4.78, note: '-3.8 pp ALE (+68% cost), -2.5 pp TB4 (+53% cost)' },
      { variant: 'mini-swe-agent v2.4.6 (30s timeout)', aleScore: null, aleCost: null, tb4Score: 53.7, tb4Cost: 4.21, note: '-3.4 pp TB4 (+35% cost); 38/63 tasks interrupted' },
    ],
    lowerTierTB4: [
      { model: 'GPT-6 Sol', harness: 'Codex CLI', harnessScore: 34.9, fhScore: 29.2, delta: '-5.7 pp' },
      { model: 'Claude Sonnet 5.5', harness: 'Claude Code', harnessScore: 41.6, fhScore: 34.9, delta: '-6.7 pp' },
      { model: 'DeepSeek V4.1 Flash', harness: 'DeepSeek Harness', harnessScore: 28.9, fhScore: 23.8, delta: '-5.1 pp' },
    ],
    sameHarnessReversal: [
      { model: 'DeepSeek V4.1 Flash (Lower-Tier)', delta: +5.1, label: '+5.1 pp (Crutch helps)' },
      { model: 'Claude Opus 5.5 (Frontier)', delta: -4.4, label: '-4.4 pp (Cage hurts)' },
      { model: 'GPT-6-astra (Frontier)', delta: -6.0, label: '-6.0 pp (Cage hurts)' },
    ],
    cases: {
      gui: {
        task: 'OSWorld 2.1 · Task 065 (Rail Booking)',
        mainstreamName: 'Codex CLI (20+ GUI tools)',
        maxCalls: 430,
        maxTokensM: 50.7,
        maxCost: 57.45,
        steps: [
          {
            label: 'T1 · Initial Screen',
            ms: { calls: 9, tokensM: 0.4, cost: 0.55, ctxK: 42, status: 'running', note: '3 GUI actions require 9 separate click/capture/view tool calls.' },
            fh: { calls: 3, tokensM: 0.12, cost: 0.35, ctxK: 18, status: 'running', note: 'Inspects screen via bash + scrot, injects native input_image.' },
            meter: '[harness] turn 3 | context 18,400 tokens | total in 44,200 (cached 21,000) out 1,850 | $0.35 | 0.6 min elapsed',
          },
          {
            label: 'T2 · Form Navigation',
            ms: { calls: 110, tokensM: 9.8, cost: 11.40, ctxK: 128, status: 'running', note: 'Repeated single-action GUI round-trips accumulate unpruned screenshots.' },
            fh: { calls: 38, tokensM: 0.78, cost: 2.65, ctxK: 34, status: 'running', note: 'Writes Python/pyautogui batch script (up to 14 actions per bash call).' },
            meter: '[harness] turn 38 | context 34,120 tokens | total in 412,000 (cached 290,000) out 14,200 | $2.65 | 5.4 min elapsed',
          },
          {
            label: 'T3 · Mid-Run Memory',
            ms: { calls: 265, tokensM: 28.4, cost: 32.10, ctxK: 196, status: 'running', note: 'Static 15.1K prefix + screenshot backlog triggers 90% auto-compaction.' },
            fh: { calls: 84, tokensM: 1.72, cost: 5.90, ctxK: 29, status: 'running', note: 'Model edits transcript.json to prune stale screenshots, keeping context <35K.' },
            meter: '[harness] turn 84 | context 29,400 tokens | total in 1,180,000 (cached 890,000) out 31,400 | $5.90 | 12.2 min elapsed',
          },
          {
            label: 'T4 · Final Verification',
            ms: { calls: 430, tokensM: 50.7, cost: 57.45, ctxK: 215, status: 'failed', note: '76 min elapsed, 50.7M tokens, $57.45 — task fails.' },
            fh: { calls: 139, tokensM: 2.86, cost: 9.95, ctxK: 31, status: 'passed', note: '316 GUI actions in 139 calls, 21 min, $9.95 — booking verified & passed.' },
            meter: '[harness] turn 139 | context 31,150 tokens | total in 2,810,000 (cached 2,140,000) out 50,200 | $9.95 | 21.0 min elapsed',
          },
        ],
      },
      pdf: {
        task: 'Agents’ Last Exam · sec_10k_financial_parsing',
        mainstreamName: 'OpenCode (read tool)',
        maxCalls: 44,
        maxTokensM: 9.09,
        maxCost: 13.09,
        steps: [
          {
            label: 'T1 · Workspace Probe',
            ms: { calls: 2, tokensM: 0.04, cost: 0.08, ctxK: 18, status: 'running', note: 'Lists directory containing 78-page SEC 10-K PDF.' },
            fh: { calls: 2, tokensM: 0.02, cost: 0.05, ctxK: 9, status: 'running', note: 'Runs ls -lh via bash; sees large PDF file.' },
            meter: '[harness] turn 2 | context 9,100 tokens | total in 16,400 (cached 6,000) out 640 | $0.05 | 0.3 min elapsed',
          },
          {
            label: 'T2 · PDF Ingestion (Call 3)',
            ms: { calls: 3, tokensM: 0.16, cost: 0.32, ctxK: 156, status: 'running', note: 'OpenCode read tool loads entire 78-page PDF (+138K tokens) into context.' },
            fh: { calls: 4, tokensM: 0.06, cost: 0.14, ctxK: 14, status: 'running', note: 'Runs pdftotext 10k.pdf 10k.txt on disk; context stays 14K.' },
            meter: '[harness] turn 4 | context 14,200 tokens | total in 48,900 (cached 22,000) out 1,420 | $0.14 | 0.7 min elapsed',
          },
          {
            label: 'T3 · Iterative Extraction',
            ms: { calls: 24, tokensM: 4.82, cost: 6.95, ctxK: 230, status: 'running', note: '138K PDF payload is re-sent on every subsequent turn.' },
            fh: { calls: 15, tokensM: 0.58, cost: 1.32, ctxK: 48, status: 'running', note: 'Greps matching financial tables and checks line ranges in bash.' },
            meter: '[harness] turn 15 | context 48,600 tokens | total in 562,000 (cached 410,000) out 8,900 | $1.32 | 2.1 min elapsed',
          },
          {
            label: 'T4 · Final Answer',
            ms: { calls: 44, tokensM: 9.09, cost: 13.09, ctxK: 260, status: 'passed', note: '260K peak context, 9.09M tokens, $13.09 (score 0.914).' },
            fh: { calls: 27, tokensM: 1.16, cost: 2.66, ctxK: 73, status: 'passed', note: '73K peak context, 1.16M tokens, $2.66 (score 0.915 — 7.8x fewer tokens).' },
            meter: '[harness] turn 27 | context 73,000 tokens | total in 1,142,000 (cached 885,000) out 18,400 | $2.66 | 3.8 min elapsed',
          },
        ],
      },
      timeout: {
        task: 'Terminal-Bench 4 · ctr-optimization',
        mainstreamName: 'mini-swe-agent (30s hardcoded)',
        maxCalls: 403,
        maxTokensM: 60.32,
        maxCost: 70.77,
        steps: [
          {
            label: 'T1 · Launch Build / Optimization',
            ms: { calls: 12, tokensM: 0.45, cost: 0.62, ctxK: 28, status: 'running', note: 'Starts long-running job; hardcoded 30s timeout interrupts execution.' },
            fh: { calls: 8, tokensM: 0.11, cost: 0.28, ctxK: 16, status: 'running', note: 'Model sets bash(..., timeout_s=1440) (24 min) in a single call.' },
            meter: '[harness] turn 8 | context 16,200 tokens | total in 98,000 (cached 62,000) out 2,100 | $0.28 | 1.2 min elapsed',
          },
          {
            label: 'T2 · Mid-Job Waiting',
            ms: { calls: 150, tokensM: 16.40, cost: 19.20, ctxK: 112, status: 'running', note: 'Forced into sleep 29s + progress-check polling loops every 30s.' },
            fh: { calls: 18, tokensM: 0.26, cost: 0.84, ctxK: 22, status: 'running', note: 'Zero polling turns; job completes cleanly inside single timeout_s window.' },
            meter: '[harness] turn 18 | context 22,400 tokens | total in 252,000 (cached 180,000) out 4,800 | $0.84 | 18.4 min elapsed',
          },
          {
            label: 'T3 · Continued Polling',
            ms: { calls: 300, tokensM: 41.20, cost: 48.30, ctxK: 168, status: 'running', note: 'Accumulates hundreds of redundant polling turns and context bloat.' },
            fh: { calls: 31, tokensM: 0.49, cost: 1.56, ctxK: 26, status: 'running', note: 'Evaluates optimization metrics and refines parameters directly.' },
            meter: '[harness] turn 31 | context 26,100 tokens | total in 482,000 (cached 360,000) out 8,100 | $1.56 | 21.6 min elapsed',
          },
          {
            label: 'T4 · Completion',
            ms: { calls: 403, tokensM: 60.32, cost: 70.77, ctxK: 194, status: 'passed', note: '334 sleep 29s + polling steps across 403 calls ($70.77).' },
            fh: { calls: 42, tokensM: 0.72, cost: 2.28, ctxK: 28, status: 'passed', note: '42 calls total, 0.72M tokens, $2.28 (-96.8% cost, 83.8x fewer tokens).' },
            meter: '[harness] turn 42 | context 28,300 tokens | total in 708,000 (cached 540,000) out 12,000 | $2.28 | 24.5 min elapsed',
          },
        ],
      },
    },
  };

  function esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function initDemo(root) {
    const rawLocale = (root.getAttribute('data-locale') || 'en').toLowerCase();
    const locale = LOCALE_TEXT[rawLocale] ? rawLocale : 'en';
    const t = LOCALE_TEXT[locale];

    const state = {
      tab: 'explorer',
      tier: 'frontier',
      frontierView: 'aggregate',
      modelId: 'astra',
      caseId: 'gui',
      stepIdx: 3,
      playing: false,
      timer: null,
    };

    function stopPlay() {
      if (state.timer) {
        clearInterval(state.timer);
        state.timer = null;
      }
      state.playing = false;
    }

    function renderExplorer() {
      const tierBtns = t.tiers
        .map(
          (item) =>
            `<button type="button" class="fh-pill${state.tier === item.id ? ' is-active' : ''}" data-fh-tier="${item.id}">${esc(item.label)}</button>`
        )
        .join('');

      if (state.tier === 'lower') {
        const lowerCards = DATA.lowerTierTB4
          .map(
            (row) => `
            <div class="fh-panel">
              <div class="fh-panel-head">
                <strong>${esc(row.model)}</strong>
                <span class="fh-badge">${esc(row.delta)}</span>
              </div>
              <div class="fh-bar-row">
                <div class="fh-bar-meta"><span>${esc(row.harness)}</span><span>${row.harnessScore.toFixed(1)}%</span></div>
                <div class="fh-btrack"><div class="fh-bfill is-muted" style="width:${(row.harnessScore / 50) * 100}%"></div></div>
              </div>
              <div class="fh-bar-row">
                <div class="fh-bar-meta"><span>Freehand</span><span>${row.fhScore.toFixed(1)}%</span></div>
                <div class="fh-btrack"><div class="fh-bfill is-ink" style="width:${(row.fhScore / 50) * 100}%"></div></div>
              </div>
            </div>`
          )
          .join('');

        const reversalRows = DATA.sameHarnessReversal
          .map((r) => {
            const pct = Math.min(100, (Math.abs(r.delta) / 8) * 100);
            const signClass = r.delta >= 0 ? 'is-pos' : 'is-neg';
            return `
            <div class="fh-rev-row">
              <div class="fh-rev-label">${esc(r.model)}</div>
              <div class="fh-rev-bar-wrap">
                <div class="fh-rev-bar ${signClass}" style="width:${pct}%"></div>
              </div>
              <div class="fh-rev-val">${esc(r.label)}</div>
            </div>`;
          })
          .join('');

        return `
          <div class="fh-controls">
            <div class="fh-control-group">
              <span class="fh-label">${esc(t.tierLabel)}</span>
              <div class="fh-pills">${tierBtns}</div>
            </div>
          </div>
          <div class="fh-section-head">
            <h4>${esc(t.lowerTitle)}</h4>
            <span class="fh-badge">${esc(t.lowerBadge)}</span>
          </div>
          <div class="fh-grid-3">${lowerCards}</div>
          <div class="fh-panel fh-mt">
            <div class="fh-panel-head">
              <strong>${esc(t.reversalTitle)}</strong>
            </div>
            <div class="fh-rev-list">${reversalRows}</div>
            <p class="fh-note">${esc(t.lowerNote)}</p>
          </div>`;
      }

      const viewBtns = t.frontierViews
        .map(
          (v) =>
            `<button type="button" class="fh-pill${state.frontierView === v.id ? ' is-active' : ''}" data-fh-fview="${v.id}">${esc(v.label)}</button>`
        )
        .join('');

      let bodyHtml = '';

      if (state.frontierView === 'aggregate') {
        const aggRows = DATA.aggregate10
          .map(
            (r) => `
            <div class="fh-agg-row${r.isFreehand ? ' is-fh' : ''}">
              <div class="fh-agg-name">${esc(r.name)}</div>
              <div class="fh-agg-cell">
                <div class="fh-bar-meta"><span>${esc(t.metricLabels.score)}</span><span>${r.score.toFixed(1)}%</span></div>
                <div class="fh-btrack"><div class="fh-bfill ${r.isFreehand ? 'is-ink' : 'is-muted'}" style="width:${(r.score / 70) * 100}%"></div></div>
              </div>
              <div class="fh-agg-cell">
                <div class="fh-bar-meta"><span>${esc(t.metricLabels.cost)}</span><span>$${r.cost.toFixed(2)}</span></div>
                <div class="fh-btrack"><div class="fh-bfill ${r.isFreehand ? 'is-ink' : 'is-muted'}" style="width:${(r.cost / 13.5) * 100}%"></div></div>
              </div>
              <div class="fh-agg-time">${r.time.toFixed(1)}m</div>
            </div>`
          )
          .join('');

        const lockRows = DATA.lockstep5
          .map(
            (r) => `
            <div class="fh-lock-row${r.isFreehand ? ' is-fh' : ''}">
              <span class="fh-lock-name">${esc(r.name)}</span>
              <span class="fh-lock-score">${r.score.toFixed(1)}%</span>
              <span class="fh-lock-time">${r.time.toFixed(2)}m (${esc(r.mult)})</span>
            </div>`
          )
          .join('');

        bodyHtml = `
          <div class="fh-section-head">
            <h4>${esc(t.aggTitle)}</h4>
            <span class="fh-badge is-dark">${esc(t.aggBadge)}</span>
          </div>
          <div class="fh-panel">${aggRows}</div>
          <div class="fh-panel fh-mt">
            <div class="fh-panel-head"><strong>${esc(t.lockstepTitle)}</strong></div>
            <div class="fh-lock-list">${lockRows}</div>
            <p class="fh-note">${esc(t.lockstepNote)}</p>
          </div>`;
      } else if (state.frontierView === 'per_setting') {
        const modelBtns = DATA.frontierModels
          .map(
            (m) =>
              `<button type="button" class="fh-pill${state.modelId === m.id ? ' is-active' : ''}" data-fh-model="${m.id}">${esc(m.label)}</button>`
          )
          .join('');
        const model = DATA.frontierModels.find((m) => m.id === state.modelId) || DATA.frontierModels[0];
        const rowsHtml = model.rows
          .map((r) => {
            const scoreDelta = (r.fhScore - r.fpScore).toFixed(1);
            const costPct = Math.round(((r.fhCost - r.fpCost) / r.fpCost) * 100);
            return `
              <div class="fh-panel">
                <div class="fh-panel-head">
                  <strong>${esc(r.bench)}</strong>
                  <span class="fh-badge is-dark">+${scoreDelta} pp · ${costPct}% cost</span>
                </div>
                <div class="fh-grid-2">
                  <div>
                    <div class="fh-bar-meta"><span>Freehand</span><span>${r.fhScore.toFixed(1)}% · $${r.fhCost.toFixed(2)} · ${r.fhTime}m</span></div>
                    <div class="fh-btrack"><div class="fh-bfill is-ink" style="width:${r.fhScore}%"></div></div>
                  </div>
                  <div>
                    <div class="fh-bar-meta"><span>${esc(model.partner)}</span><span>${r.fpScore.toFixed(1)}% · $${r.fpCost.toFixed(2)} · ${r.fpTime}m</span></div>
                    <div class="fh-btrack"><div class="fh-bfill is-muted" style="width:${r.fpScore}%"></div></div>
                  </div>
                </div>
              </div>`;
          })
          .join('');

        bodyHtml = `
          <div class="fh-control-group fh-mb">
            <span class="fh-label">${esc(t.modelSelectLabel)}</span>
            <div class="fh-pills">${modelBtns}</div>
          </div>
          <div class="fh-section-head">
            <h4>${esc(t.perSettingTitle)} (${esc(model.label)})</h4>
          </div>
          <div class="fh-stack">${rowsHtml}</div>`;
      } else {
        const ablRows = DATA.ablations
          .map(
            (a, idx) => `
            <div class="fh-panel">
              <div class="fh-panel-head">
                <strong>${esc(a.variant)}</strong>
                <span class="fh-badge${idx === 0 ? ' is-dark' : ''}">${esc(a.note)}</span>
              </div>
              <div class="fh-grid-2">
                <div>
                  <div class="fh-bar-meta"><span>ALE (105 tasks)</span><span>${a.aleScore !== null ? `${a.aleScore.toFixed(1)}% · $${a.aleCost.toFixed(2)}` : 'N/A'}</span></div>
                  <div class="fh-btrack"><div class="fh-bfill ${idx === 0 ? 'is-ink' : 'is-muted'}" style="width:${a.aleScore || 0}%"></div></div>
                </div>
                <div>
                  <div class="fh-bar-meta"><span>TB4 (63 tasks)</span><span>${a.tb4Score.toFixed(1)}% · $${a.tb4Cost.toFixed(2)}</span></div>
                  <div class="fh-btrack"><div class="fh-bfill ${idx === 0 ? 'is-ink' : 'is-muted'}" style="width:${a.tb4Score}%"></div></div>
                </div>
              </div>
            </div>`
          )
          .join('');

        bodyHtml = `
          <div class="fh-section-head">
            <h4>${esc(t.ablationTitle)}</h4>
          </div>
          <div class="fh-stack">${ablRows}</div>
          <p class="fh-note">${esc(t.ablationNote)}</p>`;
      }

      return `
        <div class="fh-controls">
          <div class="fh-control-group">
            <span class="fh-label">${esc(t.tierLabel)}</span>
            <div class="fh-pills">${tierBtns}</div>
          </div>
          <div class="fh-control-group">
            <span class="fh-label">${esc(t.frontierViewLabel)}</span>
            <div class="fh-pills">${viewBtns}</div>
          </div>
        </div>
        ${bodyHtml}`;
    }

    function renderTrajectory() {
      const caseBtns = t.cases
        .map(
          (c) =>
            `<button type="button" class="fh-pill${state.caseId === c.id ? ' is-active' : ''}" data-fh-case="${c.id}">${esc(c.label)}</button>`
        )
        .join('');

      const cData = DATA.cases[state.caseId] || DATA.cases.gui;
      const stepIdx = Math.max(0, Math.min(cData.steps.length - 1, state.stepIdx));
      const step = cData.steps[stepIdx];

      const renderSide = (title, item, isFh) => {
        const callsPct = Math.min(100, (item.calls / cData.maxCalls) * 100);
        const tokPct = Math.min(100, (item.tokensM / cData.maxTokensM) * 100);
        const costPct = Math.min(100, (item.cost / cData.maxCost) * 100);
        const statusBadge =
          item.status === 'passed'
            ? `<span class="fh-badge is-dark">${esc(t.passed)}</span>`
            : item.status === 'failed'
            ? `<span class="fh-badge">${esc(t.failed)}</span>`
            : '';

        return `
          <div class="fh-panel${isFh ? ' is-fh-panel' : ''}">
            <div class="fh-panel-head">
              <strong>${esc(title)}</strong>
              ${statusBadge}
            </div>
            <div class="fh-bar-row">
              <div class="fh-bar-meta"><span>${esc(t.metricLabels.calls)}</span><span>${item.calls}</span></div>
              <div class="fh-btrack"><div class="fh-bfill ${isFh ? 'is-ink' : 'is-muted'}" style="width:${callsPct}%"></div></div>
            </div>
            <div class="fh-bar-row">
              <div class="fh-bar-meta"><span>${esc(t.metricLabels.tokens)}</span><span>${item.tokensM.toFixed(2)}M</span></div>
              <div class="fh-btrack"><div class="fh-bfill ${isFh ? 'is-ink' : 'is-muted'}" style="width:${tokPct}%"></div></div>
            </div>
            <div class="fh-bar-row">
              <div class="fh-bar-meta"><span>${esc(t.metricLabels.cost)}</span><span>$${item.cost.toFixed(2)}</span></div>
              <div class="fh-btrack"><div class="fh-bfill ${isFh ? 'is-ink' : 'is-muted'}" style="width:${costPct}%"></div></div>
            </div>
            <div class="fh-kv-line">
              <span>${esc(t.metricLabels.peakCtx)}:</span>
              <strong>${item.ctxK}K tokens</strong>
            </div>
            <p class="fh-note">${esc(item.note)}</p>
          </div>`;
      };

      return `
        <div class="fh-controls">
          <div class="fh-control-group">
            <span class="fh-label">${esc(t.caseLabel)}</span>
            <div class="fh-pills">${caseBtns}</div>
          </div>
        </div>
        <div class="fh-scrubber">
          <div class="fh-scrub-top">
            <div>
              <span class="fh-label">${esc(cData.task)}</span>
              <strong class="fh-scrub-step">${esc(step.label)} (${stepIdx + 1}/${cData.steps.length})</strong>
            </div>
            <div class="fh-scrub-btns">
              <button type="button" class="fh-btn" data-fh-act="prev" ${stepIdx === 0 ? 'disabled' : ''}>${esc(t.prevBtn)}</button>
              <button type="button" class="fh-btn" data-fh-act="play">${esc(state.playing ? t.pauseBtn : t.playBtn)}</button>
              <button type="button" class="fh-btn" data-fh-act="next" ${stepIdx === cData.steps.length - 1 ? 'disabled' : ''}>${esc(t.nextBtn)}</button>
              <button type="button" class="fh-btn" data-fh-act="reset">${esc(t.resetBtn)}</button>
            </div>
          </div>
          <input type="range" class="fh-range" min="0" max="${cData.steps.length - 1}" step="1" value="${stepIdx}" aria-label="${esc(t.stepLabel)}" data-fh-range="1" />
        </div>
        <div class="fh-grid-2">
          ${renderSide(cData.mainstreamName, step.ms, false)}
          ${renderSide(t.freehandHead, step.fh, true)}
        </div>
        <div class="fh-meter-box fh-mt">
          <div class="fh-label">${esc(t.meterHead)}</div>
          <pre class="fh-meter-pre">${esc(step.meter)}</pre>
        </div>`;
    }

    function render() {
      const tabBtns = t.tabs
        .map(
          (tab) =>
            `<button type="button" role="tab" aria-selected="${state.tab === tab.id ? 'true' : 'false'}" class="fh-tab${state.tab === tab.id ? ' is-active' : ''}" data-fh-tab="${tab.id}">${esc(tab.label)}</button>`
        )
        .join('');

      const stage = state.tab === 'explorer' ? renderExplorer() : renderTrajectory();

      root.innerHTML = `
        <div class="fh-card">
          <div class="fh-head">
            <div class="fh-kicker">${esc(t.kicker)}</div>
            <h3 class="fh-title">${esc(t.title)}</h3>
            <p class="fh-sub">${esc(t.sub)}</p>
          </div>
          <div class="fh-tabs" role="tablist">${tabBtns}</div>
          <div class="fh-stage">${stage}</div>
          <div class="fh-foot">
            <span>${esc(t.footerLeft)}</span>
            <span>${esc(t.footerRight)}</span>
          </div>
        </div>`;
    }

    root.addEventListener('click', (e) => {
      const tabBtn = e.target.closest('[data-fh-tab]');
      if (tabBtn) {
        stopPlay();
        state.tab = tabBtn.getAttribute('data-fh-tab');
        render();
        return;
      }

      const tierBtn = e.target.closest('[data-fh-tier]');
      if (tierBtn) {
        state.tier = tierBtn.getAttribute('data-fh-tier');
        render();
        return;
      }

      const fviewBtn = e.target.closest('[data-fh-fview]');
      if (fviewBtn) {
        state.frontierView = fviewBtn.getAttribute('data-fh-fview');
        render();
        return;
      }

      const modelBtn = e.target.closest('[data-fh-model]');
      if (modelBtn) {
        state.modelId = modelBtn.getAttribute('data-fh-model');
        render();
        return;
      }

      const caseBtn = e.target.closest('[data-fh-case]');
      if (caseBtn) {
        stopPlay();
        state.caseId = caseBtn.getAttribute('data-fh-case');
        state.stepIdx = 3;
        render();
        return;
      }

      const actBtn = e.target.closest('[data-fh-act]');
      if (actBtn) {
        const act = actBtn.getAttribute('data-fh-act');
        const maxIdx = DATA.cases[state.caseId].steps.length - 1;
        if (act === 'prev') {
          stopPlay();
          state.stepIdx = Math.max(0, state.stepIdx - 1);
        } else if (act === 'next') {
          stopPlay();
          state.stepIdx = Math.min(maxIdx, state.stepIdx + 1);
        } else if (act === 'reset') {
          stopPlay();
          state.stepIdx = 0;
        } else if (act === 'play') {
          if (state.playing) {
            stopPlay();
          } else {
            if (state.stepIdx >= maxIdx) state.stepIdx = 0;
            state.playing = true;
            state.timer = setInterval(() => {
              if (state.stepIdx >= maxIdx) {
                stopPlay();
                render();
                return;
              }
              state.stepIdx += 1;
              render();
            }, 1300);
          }
        }
        render();
      }
    });

    root.addEventListener('input', (e) => {
      const range = e.target.closest('[data-fh-range]');
      if (range) {
        stopPlay();
        state.stepIdx = parseInt(range.value, 10) || 0;
        render();
      }
    });

    render();
  }

  function boot() {
    const el = document.getElementById('freehand-interactive-demo');
    if (el) initDemo(el);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
