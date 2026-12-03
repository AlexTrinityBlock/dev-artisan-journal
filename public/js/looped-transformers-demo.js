(() => {
  'use strict';

  const root = document.getElementById('lt-demo');
  if (!root) return;

  const langAttr = (root.getAttribute('data-lang') || 'en').toLowerCase();
  const lang = langAttr === 'zh-hant' || langAttr === 'zh-hans' ? langAttr : 'en';

  // Exact empirical data from varloop.json (seed 0)
  const VARLOOP = {
    trainPassesMax: 6,
    trainHopsMax: 16,
    hopsOptions: [4, 8, 16, 24, 32],
    variants: {
      gated: {
        params: 826945,
        maxSolved: [8, 14, 21, 25, 27, 27, 27, 26, 28, 28, 27, 27, 27, 27, 28, 27],
        traces: {
          4: {
            acc: [0.9941, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
            norm: [37.36, 65.93, 69.34, 71.74, 73.69, 75.34, 76.79, 78.08, 79.26, 80.35, 81.36, 82.31, 83.2, 84.05, 84.85, 85.61],
            gate: [0.8153, 0.7042, 0.0533, 0.0326, 0.0246, 0.02, 0.0169, 0.0148, 0.0131, 0.0119, 0.0108, 0.01, 0.0093, 0.0087, 0.0081, 0.0076],
          },
          8: {
            acc: [0.9795, 0.998, 0.999, 0.999, 0.999, 0.999, 0.999, 0.999, 0.999, 0.999, 0.999, 0.999, 0.999, 0.999, 0.999, 0.999],
            norm: [34.81, 45.49, 60.89, 63.03, 64.63, 65.97, 67.14, 68.18, 69.13, 70, 70.81, 71.57, 72.29, 72.97, 73.62, 74.23],
            gate: [0.7607, 0.9906, 0.4415, 0.0365, 0.0243, 0.0191, 0.0159, 0.0137, 0.0121, 0.0109, 0.0099, 0.0091, 0.0084, 0.0078, 0.0074, 0.0069],
          },
          16: {
            acc: [0.1816, 0.7646, 0.9922, 0.9922, 0.9922, 0.9922, 0.9932, 0.9932, 0.9932, 0.9941, 0.9941, 0.9941, 0.9941, 0.9941, 0.9941, 0.9941],
            norm: [34.77, 41.63, 49.68, 57.55, 60.23, 61.47, 62.44, 63.26, 63.98, 64.64, 65.24, 65.8, 66.33, 66.82, 67.29, 67.73],
            gate: [0.7608, 0.988, 0.8807, 0.6341, 0.1105, 0.0346, 0.0236, 0.0185, 0.0153, 0.0131, 0.0115, 0.0103, 0.0093, 0.0085, 0.0078, 0.0073],
          },
          24: {
            acc: [0.1895, 0.3438, 0.6904, 0.9131, 0.9482, 0.9541, 0.9531, 0.9541, 0.9531, 0.9541, 0.9541, 0.9531, 0.9531, 0.9531, 0.9531, 0.9531],
            norm: [34.97, 41.61, 49.29, 54.05, 56.25, 57.21, 57.76, 58.2, 58.59, 58.93, 59.25, 59.54, 59.82, 60.08, 60.33, 60.57],
            gate: [0.7608, 0.9885, 0.8698, 0.6403, 0.3105, 0.0793, 0.0325, 0.0222, 0.0172, 0.0141, 0.012, 0.0105, 0.0093, 0.0084, 0.0076, 0.007],
          },
          32: {
            acc: [0.2617, 0.3906, 0.5029, 0.6807, 0.7666, 0.7852, 0.7949, 0.8018, 0.8057, 0.8086, 0.8096, 0.8096, 0.8096, 0.8115, 0.8125, 0.8125],
            norm: [34.84, 41.39, 49.02, 53.5, 55.32, 56, 56.41, 56.72, 56.99, 57.23, 57.46, 57.66, 57.86, 58.05, 58.23, 58.4],
            gate: [0.7628, 0.9897, 0.8707, 0.6169, 0.2799, 0.0876, 0.037, 0.0232, 0.0175, 0.0142, 0.012, 0.0104, 0.0092, 0.0082, 0.0075, 0.0068],
          },
        },
      },
      inject: {
        params: 826176,
        maxSolved: [7, 16, 24, 29, 34, 36, 38, 35, 32, 31, 28, 28, 26, 25, 25, 25],
        traces: {
          4: {
            acc: [0.998, 1, 1, 1, 0.999, 0.999, 0.999, 0.999, 0.999, 0.999, 0.999, 0.999, 0.999, 0.999, 0.999, 0.998],
            norm: [35.26, 65.35, 110.54, 159.4, 209.81, 261.02, 312.69, 364.65, 416.81, 469.09, 521.46, 573.88, 626.36, 678.86, 731.38, 783.91],
            gate: [],
          },
          8: {
            acc: [0.8311, 0.998, 0.999, 0.999, 0.999, 0.999, 0.999, 0.999, 0.999, 0.999, 0.999, 0.999, 0.999, 0.999, 0.999, 0.998],
            norm: [34.69, 44.13, 73.25, 115.55, 163.11, 213.04, 264.21, 316.11, 368.48, 421.17, 474.07, 527.13, 580.31, 633.58, 686.92, 740.32],
            gate: [],
          },
          16: {
            acc: [0.1592, 0.9229, 0.999, 0.999, 1, 0.998, 0.9971, 0.9961, 0.9961, 0.9951, 0.9941, 0.9932, 0.9922, 0.9912, 0.9902, 0.9902],
            norm: [34.82, 41.81, 46.9, 59.37, 81.9, 113.75, 152.35, 195.41, 241.39, 289.33, 338.62, 388.9, 439.9, 491.46, 543.47, 595.82],
            gate: [],
          },
          24: {
            acc: [0.209, 0.2627, 0.9033, 0.9824, 0.9844, 0.9805, 0.9736, 0.9707, 0.9629, 0.9561, 0.9404, 0.9316, 0.9238, 0.9209, 0.916, 0.9072],
            norm: [34.78, 41.83, 46.71, 51.53, 60.51, 74.63, 94.59, 120.16, 150.58, 184.96, 222.45, 262.38, 304.25, 347.66, 392.32, 438],
            gate: [],
          },
          32: {
            acc: [0.2305, 0.2803, 0.6104, 0.8369, 0.9316, 0.9502, 0.9395, 0.9316, 0.9131, 0.8945, 0.877, 0.8604, 0.8447, 0.8311, 0.8125, 0.8027],
            norm: [34.89, 41.96, 47.1, 51.83, 58.09, 66.97, 79.17, 95.07, 114.72, 137.94, 164.4, 193.7, 225.44, 259.25, 294.85, 331.97],
            gate: [],
          },
        },
      },
      plain: {
        params: 826176,
        maxSolved: [11, 16, 22, 29, 31, 32, 29, 29, 29, 28, 27, 28, 28, 28, 27, 26],
        traces: {
          4: {
            acc: [0.998, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
            norm: [20.79, 46.69, 84.62, 127.1, 171.93, 218.09, 265.08, 312.63, 360.59, 408.85, 457.36, 506.05, 554.91, 603.91, 653.03, 702.26],
            gate: [],
          },
          8: {
            acc: [0.9922, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
            norm: [19.67, 26.3, 48.21, 83.29, 125.14, 170.16, 216.86, 264.55, 312.9, 361.72, 410.9, 460.34, 510.01, 559.86, 609.86, 660],
            gate: [],
          },
          16: {
            acc: [0.1396, 0.8965, 0.9951, 0.998, 0.9971, 0.9971, 0.9971, 0.9971, 0.9961, 0.9961, 0.9961, 0.9961, 0.9951, 0.9941, 0.9932, 0.9932],
            norm: [19.55, 24.14, 29.53, 38.46, 55.38, 82.39, 117.39, 157.55, 200.88, 246.22, 292.9, 340.52, 388.84, 437.69, 486.96, 536.57],
            gate: [],
          },
          24: {
            acc: [0.1152, 0.332, 0.8633, 0.9697, 0.9785, 0.9746, 0.9688, 0.9629, 0.9629, 0.9619, 0.959, 0.9561, 0.9561, 0.9551, 0.9551, 0.9551],
            norm: [19.55, 24.09, 29.31, 33.95, 40.49, 52.02, 70.59, 96.48, 128.51, 165.1, 204.96, 247.17, 291.08, 336.28, 382.47, 429.44],
            gate: [],
          },
          32: {
            acc: [0.1621, 0.3281, 0.6025, 0.8486, 0.8906, 0.8877, 0.8896, 0.8838, 0.8809, 0.873, 0.8662, 0.8633, 0.8623, 0.8604, 0.8594, 0.8564],
            norm: [19.48, 24.07, 29.48, 34.26, 38.98, 46.18, 57.86, 75.07, 97.95, 125.93, 158.11, 193.58, 231.61, 271.63, 313.19, 356],
            gate: [],
          },
        },
      },
    },
  };

  // Exact empirical data from facts.json + law.json
  const CAPACITY_MODELS = [
    {
      id: 'shallow-2',
      name: 'shallow-2',
      family: 'shallow',
      params: 826176,
      layersApplied: 4,
      chainReach: 15,
      factsCorrect: 299153,
      totalFacts: 1000000,
      bitsPerParam: 2.173,
    },
    {
      id: 'looped-2x4',
      name: 'looped-2x4',
      family: 'looped',
      params: 826176,
      layersApplied: 10,
      chainReach: 48,
      factsCorrect: 293504,
      totalFacts: 1000000,
      bitsPerParam: 2.132,
    },
    {
      id: 'deep-8',
      name: 'deep-8',
      family: 'deep',
      params: 2015808,
      layersApplied: 10,
      chainReach: 48,
      factsCorrect: 662217,
      totalFacts: 1000000,
      bitsPerParam: 1.971,
    },
  ];

  const I18N = {
    en: {
      kicker: 'Interactive Simulator · dlouapre/looped-transformers',
      title: 'Looped Transformer Lab: Variable Loops, Gating & Capacity',
      sub: 'Explore empirical traces from varloop.json, law.json, and facts.json: test-time pass scaling (p = 1..16), residual norm blow-up vs. learned gating, and why looping adds reasoning depth without factual memory.',
      modeLabel: 'Experiment Mode',
      modeVarloop: '1. Variable-Loop & Gating',
      modeCapacity: '2. Depth vs. Fact Capacity',
      carryLabel: 'Carry Variant',
      carryNames: {
        gated: 'Gated (g_t)',
        inject: 'Inject (Re-add Prelude)',
        plain: 'Plain (Un-gated)',
      },
      passLabel: 'Test-Time Passes (p)',
      hopsLabel: 'Chain Length (Hops)',
      modelLabel: 'Focus Architecture (facts.json + law.json)',
      kpisVarloop: {
        reach: 'Max Reach (≥ 90%)',
        acc: 'Chain Accuracy',
        norm: 'Residual Norm ‖h‖',
        gate: 'Gate / Stability',
      },
      kpisCapacity: {
        params: 'Parameters',
        layers: 'Applied Layers',
        reach: 'Chain-Following Reach',
        bpp: 'Fact Capacity (bits/param)',
      },
      panelNormTitle: 'Residual Norm ‖h‖ & Learned Gate g_t (p = 1..16)',
      panelNormSub: 'Query token norm across passes · Trained on p ∈ [1, 6]',
      panelReachTitle: 'Pointer-Jumping Reach & Hop Accuracy (p = 1..16)',
      panelReachSub: 'Max hops solved (≥90%) · OOD extrapolation p = 7..16',
      panelCapLeftTitle: 'Parameters vs. Reasoning Reach',
      panelCapLeftSub: 'Looped matches deep-8 reach (48 hops) at 0.41× params',
      panelCapRightTitle: 'Factual Recall (K = 1M) & Bits / Parameter',
      panelCapRightSub: '6 bits/fact · Capacity scales with unique weights (~2 bits/param)',
      legActiveNorm: 'Active Norm ‖h‖',
      legRefNorm: 'Gated Norm Ref',
      legGate: 'Gate g_t (0..1)',
      legReach: 'Max Hops Solved',
      legAcc: 'Selected Chain Acc',
      legThresh: '90% Threshold',
      oodLabel: 'OOD PASSES (7..16)',
      gateClosed: 'Closed',
      gateOpen: 'Open',
      noGate: 'No Gate (1.0)',
      hopsUnit: 'hops',
      factsUnit: 'facts',
      footLeft: 'Exact empirical numbers from dlouapre/looped-transformers (varloop.json, law.json, facts.json)',
      footRight: 'Pointer-Jumping: 8 → 16 → 24 → 32',
      noteVarloop: (carry, p, hops, reach, acc, norm, ratio, gateVal) => {
        const accPct = (acc * 100).toFixed(1);
        if (carry === 'gated') {
          const state = gateVal <= 0.1 ? 'closed (g_t ≤ 0.1)' : 'open';
          return `Gated carry at p = ${p} on a ${hops}-hop chain: accuracy reaches ${accPct}% (overall max reach ${reach} hops), while the learned gate is ${gateVal.toFixed(3)} (${state}), keeping residual norm flat at ${norm.toFixed(1)} (${ratio.toFixed(1)}× vs. p=1).`;
        }
        const label = carry === 'inject' ? 'Inject (re-adding prelude)' : 'Plain residual carry';
        return `${label} at p = ${p} on a ${hops}-hop chain: accuracy is ${accPct}% (overall reach ${reach} hops), but without a gate the query-token residual norm climbs to ${norm.toFixed(1)} (${ratio.toFixed(1)}× vs. p=1) and degrades OOD reach past p = 7.`;
      },
      noteCapacity: (m) => {
        if (m.id === 'shallow-2') {
          return `shallow-2 uses 826,176 parameters across 4 applied layers: it stores 299,153 / 1,000,000 facts (2.173 bits/param) but stalls at ~15-hop pointer-following chains.`;
        }
        if (m.id === 'looped-2x4') {
          return `looped-2x4 keeps the exact same 826,176 parameters as shallow-2, yet applies 10 effective layers via 4 core loops — matching deep-8's full 48-hop reasoning reach while storing virtually the same 293,504 facts (2.132 bits/param).`;
        }
        return `deep-8 scales unique weights to 2,015,808 parameters (10 layers): it achieves the same 48-hop reasoning reach as looped-2x4, while storing 662,217 facts (1.971 bits/param) — confirming factual memory scales with parameter count, not loop depth.`;
      },
    },
    'zh-hant': {
      kicker: '互動模擬器 · dlouapre/looped-transformers',
      title: 'Looped Transformer 實驗室：可變迴圈、門控穩定性與記憶容量',
      sub: '直接探索 varloop.json、law.json 與 facts.json 的實測數據：觀察測試期步數 p = 1..16 擴展、無門控殘差範數暴增與學習門控 g_t 收斂，以及為何迴圈能提升推理深度卻不增加事實記憶。',
      modeLabel: '實驗模式',
      modeVarloop: '1. 可變迴圈與門控探索',
      modeCapacity: '2. 推理深度 vs. 事實容量',
      carryLabel: '殘差傳遞變體 (Carry)',
      carryNames: {
        gated: 'Gated（門控 g_t）',
        inject: 'Inject（重注入 Prelude）',
        plain: 'Plain（無門控）',
      },
      passLabel: '測試期迴圈步數 (p)',
      hopsLabel: '鏈長 (Hops)',
      modelLabel: '焦點架構 (facts.json + law.json)',
      kpisVarloop: {
        reach: '最大可解鏈長 (≥ 90%)',
        acc: '當前鏈長準確率',
        norm: '殘差範數 ‖h‖',
        gate: '門控狀態 / 穩定度',
      },
      kpisCapacity: {
        params: '參數量',
        layers: '等效層數',
        reach: '鏈追蹤可解上限',
        bpp: '事實容量 (bits/param)',
      },
      panelNormTitle: '殘差範數 ‖h‖ 與學習門控 g_t（p = 1..16）',
      panelNormSub: 'Query Token 範數軌跡 · 訓練區間 p ∈ [1, 6]',
      panelReachTitle: '指標跳躍可解深度與準確率（p = 1..16）',
      panelReachSub: '≥90% 最大可解步數 · 右側 p = 7..16 為 OOD 外推',
      panelCapLeftTitle: '參數量 vs. 推理追蹤深度',
      panelCapLeftSub: 'looped-2x4 僅用 0.41× 參數即達成 deep-8 的 48 步上限',
      panelCapRightTitle: '事實召回數 (K = 1M) 與每參數位元數',
      panelCapRightSub: '每筆事實 6 bits · 記憶容量僅隨唯一權重成長 (~2 bits/param)',
      legActiveNorm: '當前變體範數 ‖h‖',
      legRefNorm: 'Gated 範數參考',
      legGate: '門控 g_t (0..1)',
      legReach: '最大可解步數',
      legAcc: '當前鏈長準確率',
      legThresh: '90% 門檻線',
      oodLabel: 'OOD 外推 (7..16)',
      gateClosed: '已關閉',
      gateOpen: '開啟中',
      noGate: '無門控 (1.0)',
      hopsUnit: 'hops',
      factsUnit: '筆事實',
      footLeft: '真實數據取自 dlouapre/looped-transformers (varloop.json, law.json, facts.json)',
      footRight: '指標跳躍：8 → 16 → 24 → 32',
      noteVarloop: (carry, p, hops, reach, acc, norm, ratio, gateVal) => {
        const accPct = (acc * 100).toFixed(1);
        if (carry === 'gated') {
          const state = gateVal <= 0.1 ? '已自動關閉 (g_t ≤ 0.1)' : '仍在更新';
          return `Gated 門控變體在 p = ${p}、${hops}-hop 鏈上的準確率達 ${accPct}%（整體可解上限 ${reach} hops），門控值為 ${gateVal.toFixed(3)}（${state}），將殘差範數穩定壓在 ${norm.toFixed(1)}（僅為 p=1 的 ${ratio.toFixed(1)}×）。`;
        }
        const label = carry === 'inject' ? 'Inject（重注入 Prelude）' : 'Plain（無門控殘差）';
        return `${label} 在 p = ${p}、${hops}-hop 鏈上的準確率為 ${accPct}%（整體上限 ${reach} hops），但因缺乏門控，Query Token 的殘差範數飆升至 ${norm.toFixed(1)}（p=1 的 ${ratio.toFixed(1)}×），導致 p > 7 之後 OOD 表現下滑。`;
      },
      noteCapacity: (m) => {
        if (m.id === 'shallow-2') {
          return `shallow-2 使用 826,176 參數與 4 個應用層：可記住 299,153 / 1,000,000 筆事實（2.173 bits/param），但多步推理僅能解到約 15 hops。`;
        }
        if (m.id === 'looped-2x4') {
          return `looped-2x4 與 shallow-2 擁有完全相同的 826,176 參數，但透過 4 次核心迴圈展開 10 個等效層：一舉追平 deep-8 的 48-hop 推理上限，而事實記憶仍維持在 293,504 筆（2.132 bits/param）。`;
        }
        return `deep-8 將唯一權重擴展至 2,015,808 參數（10 層）：達成與 looped-2x4 相同的 48-hop 推理深度，同時將事實記憶提升至 662,217 筆（1.971 bits/param）——證實事實容量取決於參數量而非迴圈深度。`;
      },
    },
    'zh-hans': {
      kicker: '互动模拟器 · dlouapre/looped-transformers',
      title: 'Looped Transformer 实验室：可变循环、门控稳定性与记忆容量',
      sub: '直接探索 varloop.json、law.json 与 facts.json 的实测数据：观察测试期步数 p = 1..16 扩展、无门控残差范数暴增与学习门控 g_t 收敛，以及为何循环能提升推理深度却不增加事实记忆。',
      modeLabel: '实验模式',
      modeVarloop: '1. 可变循环与门控探索',
      modeCapacity: '2. 推理深度 vs. 事实容量',
      carryLabel: '残差传递变体 (Carry)',
      carryNames: {
        gated: 'Gated（门控 g_t）',
        inject: 'Inject（重注入 Prelude）',
        plain: 'Plain（无门控）',
      },
      passLabel: '测试期循环步数 (p)',
      hopsLabel: '链长 (Hops)',
      modelLabel: '焦点架构 (facts.json + law.json)',
      kpisVarloop: {
        reach: '最大可解链长 (≥ 90%)',
        acc: '当前链长准确率',
        norm: '残差范数 ‖h‖',
        gate: '门控状态 / 稳定度',
      },
      kpisCapacity: {
        params: '参数量',
        layers: '等效层数',
        reach: '链追踪可解上限',
        bpp: '事实容量 (bits/param)',
      },
      panelNormTitle: '残差范数 ‖h‖ 与学习门控 g_t（p = 1..16）',
      panelNormSub: 'Query Token 范数轨迹 · 训练区间 p ∈ [1, 6]',
      panelReachTitle: '指针跳跃可解深度与准确率（p = 1..16）',
      panelReachSub: '≥90% 最大可解步数 · 右侧 p = 7..16 为 OOD 外推',
      panelCapLeftTitle: '参数量 vs. 推理追踪深度',
      panelCapLeftSub: 'looped-2x4 仅用 0.41× 参数即达成 deep-8 的 48 步上限',
      panelCapRightTitle: '事实召回数 (K = 1M) 与每参数比特数',
      panelCapRightSub: '每条事实 6 bits · 记忆容量仅随唯一权重增长 (~2 bits/param)',
      legActiveNorm: '当前变体范数 ‖h‖',
      legRefNorm: 'Gated 范数参考',
      legGate: '门控 g_t (0..1)',
      legReach: '最大可解步数',
      legAcc: '当前链长准确率',
      legThresh: '90% 门槛线',
      oodLabel: 'OOD 外推 (7..16)',
      gateClosed: '已关闭',
      gateOpen: '开启中',
      noGate: '无门控 (1.0)',
      hopsUnit: 'hops',
      factsUnit: '条事实',
      footLeft: '真实数据取自 dlouapre/looped-transformers (varloop.json, law.json, facts.json)',
      footRight: '指针跳跃：8 → 16 → 24 → 32',
      noteVarloop: (carry, p, hops, reach, acc, norm, ratio, gateVal) => {
        const accPct = (acc * 100).toFixed(1);
        if (carry === 'gated') {
          const state = gateVal <= 0.1 ? '已自动关闭 (g_t ≤ 0.1)' : '仍在更新';
          return `Gated 门控变体在 p = ${p}、${hops}-hop 链上的准确率达 ${accPct}%（整体可解上限 ${reach} hops），门控值为 ${gateVal.toFixed(3)}（${state}），将残差范数稳定压在 ${norm.toFixed(1)}（仅为 p=1 的 ${ratio.toFixed(1)}×）。`;
        }
        const label = carry === 'inject' ? 'Inject（重注入 Prelude）' : 'Plain（无门控残差）';
        return `${label} 在 p = ${p}、${hops}-hop 链上的准确率为 ${accPct}%（整体上限 ${reach} hops），但因缺乏门控，Query Token 的残差范数飙升至 ${norm.toFixed(1)}（p=1 的 ${ratio.toFixed(1)}×），导致 p > 7 之后 OOD 表现下滑。`;
      },
      noteCapacity: (m) => {
        if (m.id === 'shallow-2') {
          return `shallow-2 使用 826,176 参数与 4 个应用层：可记住 299,153 / 1,000,000 条事实（2.173 bits/param），但多步推理仅能解到约 15 hops。`;
        }
        if (m.id === 'looped-2x4') {
          return `looped-2x4 与 shallow-2 拥有完全相同的 826,176 参数，但通过 4 次核心循环展开 10 个等效层：一举追平 deep-8 的 48-hop 推理上限，而事实记忆仍维持在 293,504 条（2.132 bits/param）。`;
        }
        return `deep-8 将唯一权重扩展至 2,015,808 参数（10 层）：达成与 looped-2x4 相同的 48-hop 推理深度，同时将事实记忆提升至 662,217 条（1.971 bits/param）——证实事实容量取决于参数量而非循环深度。`;
      },
    },
  };

  const t = I18N[lang];
  const state = {
    mode: 'varloop',
    carry: 'gated',
    passes: 6,
    hops: 16,
    capModel: 'looped-2x4',
  };

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, text = '') => {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      node.setAttribute(k, String(v));
    }
    if (text) node.textContent = text;
    return node;
  };

  const h = (tag, attrs = {}, children = []) => {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'className') node.className = v;
      else if (k === 'textContent') node.textContent = v;
      else node.setAttribute(k, String(v));
    }
    for (const c of children) {
      if (typeof c === 'string') node.appendChild(document.createTextNode(c));
      else if (c) node.appendChild(c);
    }
    return node;
  };

  const render = () => {
    root.innerHTML = '';

    const shell = h('div', { className: 'lt-shell' });

    // Header
    const head = h('div', { className: 'lt-head' }, [
      h('div', { className: 'lt-head-top' }, [
        h('div', { className: 'lt-kicker', textContent: t.kicker }),
        h('div', { className: 'lt-mode-tabs' }, [
          h('button', {
            type: 'button',
            className: `lt-tab ${state.mode === 'varloop' ? 'is-active' : ''}`,
            textContent: t.modeVarloop,
          }),
          h('button', {
            type: 'button',
            className: `lt-tab ${state.mode === 'capacity' ? 'is-active' : ''}`,
            textContent: t.modeCapacity,
          }),
        ]),
      ]),
      h('h3', { className: 'lt-title', textContent: t.title }),
      h('p', { className: 'lt-sub', textContent: t.sub }),
    ]);

    const modeBtns = head.querySelectorAll('.lt-mode-tabs .lt-tab');
    modeBtns[0].addEventListener('click', () => {
      state.mode = 'varloop';
      render();
    });
    modeBtns[1].addEventListener('click', () => {
      state.mode = 'capacity';
      render();
    });
    shell.appendChild(head);

    if (state.mode === 'varloop') {
      renderVarloop(shell);
    } else {
      renderCapacity(shell);
    }

    // Footer
    shell.appendChild(
      h('div', { className: 'lt-foot' }, [
        h('span', { textContent: t.footLeft }),
        h('span', { textContent: t.footRight }),
      ])
    );

    root.appendChild(shell);
  };

  const renderVarloop = (shell) => {
    // Controls
    const carryGroup = h('div', { className: 'lt-ctrl-group' }, [
      h('span', { className: 'lt-ctrl-label', textContent: t.carryLabel }),
      h(
        'div',
        { className: 'lt-tabs' },
        ['gated', 'inject', 'plain'].map((key) => {
          const btn = h('button', {
            type: 'button',
            className: `lt-tab ${state.carry === key ? 'is-active' : ''}`,
            textContent: t.carryNames[key],
          });
          btn.addEventListener('click', () => {
            state.carry = key;
            render();
          });
          return btn;
        })
      ),
    ]);

    const sliderVal = h('span', {
      className: 'lt-slider-val',
      textContent: `p = ${state.passes}`,
    });
    const slider = h('input', {
      type: 'range',
      min: '1',
      max: '16',
      step: '1',
      value: String(state.passes),
      className: 'lt-slider',
      'aria-label': t.passLabel,
    });
    slider.addEventListener('input', (e) => {
      state.passes = Number(e.target.value);
      render();
    });

    const passGroup = h('div', { className: 'lt-ctrl-group' }, [
      h('div', { className: 'lt-ctrl-head' }, [
        h('span', { className: 'lt-ctrl-label', textContent: t.passLabel }),
        sliderVal,
      ]),
      slider,
      h('div', { className: 'lt-slider-ticks' }, [
        h('span', { textContent: 'p=1' }),
        h('span', { textContent: 'p=6 (train)' }),
        h('span', { textContent: 'p=16 (OOD)' }),
      ]),
    ]);

    const hopsGroup = h('div', { className: 'lt-ctrl-group' }, [
      h('span', { className: 'lt-ctrl-label', textContent: t.hopsLabel }),
      h(
        'div',
        { className: 'lt-tabs' },
        VARLOOP.hopsOptions.map((hp) => {
          const btn = h('button', {
            type: 'button',
            className: `lt-tab ${state.hops === hp ? 'is-active' : ''}`,
            textContent: `${hp}`,
          });
          btn.addEventListener('click', () => {
            state.hops = hp;
            render();
          });
          return btn;
        })
      ),
    ]);

    shell.appendChild(h('div', { className: 'lt-controls' }, [carryGroup, passGroup, hopsGroup]));

    // Active metrics
    const variant = VARLOOP.variants[state.carry];
    const trace = variant.traces[state.hops];
    const idx = state.passes - 1;
    const reach = variant.maxSolved[idx];
    const acc = trace.acc[idx];
    const norm = trace.norm[idx];
    const ratio = norm / trace.norm[0];
    const gateVal = state.carry === 'gated' ? trace.gate[idx] : 1.0;
    const gateText =
      state.carry === 'gated'
        ? `${gateVal.toFixed(3)} · ${gateVal <= 0.1 ? t.gateClosed : t.gateOpen}`
        : t.noGate;

    // KPI Strip
    shell.appendChild(
      h('div', { className: 'lt-kpis' }, [
        h('div', { className: 'lt-kpi' }, [
          h('div', { className: 'lt-kpi-label', textContent: t.kpisVarloop.reach }),
          h('div', { className: 'lt-kpi-val', textContent: `${reach} ${t.hopsUnit}` }),
        ]),
        h('div', { className: 'lt-kpi' }, [
          h('div', { className: 'lt-kpi-label', textContent: `${t.kpisVarloop.acc} (${state.hops})` }),
          h('div', { className: 'lt-kpi-val', textContent: `${(acc * 100).toFixed(1)}%` }),
        ]),
        h('div', { className: 'lt-kpi' }, [
          h('div', { className: 'lt-kpi-label', textContent: t.kpisVarloop.norm }),
          h('div', {
            className: `lt-kpi-val ${ratio >= 5 ? 'is-warn' : ''}`,
            textContent: `${norm.toFixed(1)} (${ratio.toFixed(1)}×)`,
          }),
        ]),
        h('div', { className: 'lt-kpi' }, [
          h('div', { className: 'lt-kpi-label', textContent: t.kpisVarloop.gate }),
          h('div', { className: 'lt-kpi-val', textContent: gateText }),
        ]),
      ])
    );

    // Stage: 2 SVG panels
    const leftPanel = h('div', { className: 'lt-panel' }, [
      h('div', { className: 'lt-panel-head' }, [
        h('h4', { className: 'lt-panel-title', textContent: t.panelNormTitle }),
        h('span', { className: 'lt-panel-sub', textContent: t.panelNormSub }),
      ]),
      buildNormSvg(state.carry, state.hops, state.passes),
      h('div', { className: 'lt-legend' }, [
        h('span', { className: 'lt-leg-item' }, [
          h('span', { className: 'lt-leg-swatch' }),
          t.legActiveNorm,
        ]),
        state.carry !== 'gated'
          ? h('span', { className: 'lt-leg-item' }, [
              h('span', { className: 'lt-leg-swatch lt-leg-swatch--dashed' }),
              t.legRefNorm,
            ])
          : h('span', { className: 'lt-leg-item' }, [
              h('span', { className: 'lt-leg-swatch lt-leg-swatch--box' }),
              t.legGate,
            ]),
      ]),
    ]);

    const rightPanel = h('div', { className: 'lt-panel' }, [
      h('div', { className: 'lt-panel-head' }, [
        h('h4', { className: 'lt-panel-title', textContent: t.panelReachTitle }),
        h('span', { className: 'lt-panel-sub', textContent: t.panelReachSub }),
      ]),
      buildReachSvg(state.carry, state.hops, state.passes),
      h('div', { className: 'lt-legend' }, [
        h('span', { className: 'lt-leg-item' }, [
          h('span', { className: 'lt-leg-swatch' }),
          t.legReach,
        ]),
        h('span', { className: 'lt-leg-item' }, [
          h('span', { className: 'lt-leg-swatch lt-leg-swatch--dashed' }),
          `${t.legAcc} (${state.hops})`,
        ]),
      ]),
    ]);

    shell.appendChild(h('div', { className: 'lt-stage' }, [leftPanel, rightPanel]));

    // Analytical note
    shell.appendChild(
      h('div', {
        className: 'lt-note',
        textContent: t.noteVarloop(state.carry, state.passes, state.hops, reach, acc, norm, ratio, gateVal),
      })
    );
  };

  const buildNormSvg = (carry, hops, passes) => {
    const W = 430;
    const H = 220;
    const padL = 42;
    const padR = 36;
    const padT = 18;
    const padB = 30;
    const pw = W - padL - padR;
    const ph = H - padT - padB;

    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, className: 'lt-svg', role: 'img' });

    const activeNorms = VARLOOP.variants[carry].traces[hops].norm;
    const gatedNorms = VARLOOP.variants.gated.traces[hops].norm;
    const gates = VARLOOP.variants.gated.traces[hops].gate;
    const maxY = Math.max(100, Math.ceil(Math.max(...activeNorms, ...gatedNorms) / 100) * 100);

    const xOf = (pIdx) => padL + (pIdx / 15) * pw;
    const yNorm = (v) => padT + ph - (v / maxY) * ph;
    const yGate = (g) => padT + ph - g * ph;

    // OOD shading (p = 7..16)
    svg.appendChild(
      el('rect', {
        x: xOf(6),
        y: padT,
        width: xOf(15) - xOf(6),
        height: ph,
        fill: '#f4f4f5',
      })
    );
    svg.appendChild(
      el('text', {
        x: xOf(10.5),
        y: padT + 12,
        'text-anchor': 'middle',
        'font-family': 'ui-monospace, monospace',
        'font-size': '8.5',
        fill: '#71717a',
      }, t.oodLabel)
    );

    // Horizontal grid lines
    for (let i = 0; i <= 4; i++) {
      const val = (maxY * i) / 4;
      const y = yNorm(val);
      svg.appendChild(el('line', { x1: padL, y1: y, x2: W - padR, y2: y, stroke: '#e4e4e7', 'stroke-width': '0.8' }));
      svg.appendChild(
        el('text', {
          x: padL - 6,
          y: y + 3,
          'text-anchor': 'end',
          'font-family': 'ui-monospace, monospace',
          'font-size': '9',
          fill: '#71717a',
        }, String(Math.round(val)))
      );
    }

    // Gate bars when gated is active
    if (carry === 'gated') {
      const barW = (pw / 16) * 0.56;
      gates.forEach((g, i) => {
        const cx = xOf(i);
        const top = yGate(g);
        svg.appendChild(
          el('rect', {
            x: cx - barW / 2,
            y: top,
            width: barW,
            height: Math.max(1, padT + ph - top),
            fill: i === passes - 1 ? '#71717a' : '#d4d4d8',
            opacity: i === passes - 1 ? '0.65' : '0.45',
          })
        );
      });
      // Right axis ticks for Gate (0..1)
      ['0.0', '0.5', '1.0'].forEach((lbl, idx) => {
        const y = yGate(idx * 0.5);
        svg.appendChild(
          el('text', {
            x: W - padR + 5,
            y: y + 3,
            'font-family': 'ui-monospace, monospace',
            'font-size': '8.5',
            fill: '#71717a',
          }, lbl)
        );
      });
    } else {
      // Dashed reference line for gated norm
      const refPts = gatedNorms.map((v, i) => `${xOf(i).toFixed(1)},${yNorm(v).toFixed(1)}`).join(' ');
      svg.appendChild(
        el('polyline', {
          points: refPts,
          fill: 'none',
          stroke: '#71717a',
          'stroke-width': '1.4',
          'stroke-dasharray': '4,3',
        })
      );
    }

    // Active norm polyline
    const pts = activeNorms.map((v, i) => `${xOf(i).toFixed(1)},${yNorm(v).toFixed(1)}`).join(' ');
    svg.appendChild(
      el('polyline', {
        points: pts,
        fill: 'none',
        stroke: '#18181b',
        'stroke-width': '2',
      })
    );

    // Current pass cursor + dot
    const curX = xOf(passes - 1);
    const curY = yNorm(activeNorms[passes - 1]);
    svg.appendChild(
      el('line', {
        x1: curX,
        y1: padT,
        x2: curX,
        y2: padT + ph,
        stroke: '#18181b',
        'stroke-width': '1',
        'stroke-dasharray': '2,2',
      })
    );
    svg.appendChild(el('circle', { cx: curX, cy: curY, r: '4', fill: '#18181b', stroke: '#ffffff', 'stroke-width': '1.5' }));

    // X-axis ticks
    [1, 4, 6, 8, 12, 16].forEach((pTick) => {
      const x = xOf(pTick - 1);
      svg.appendChild(
        el('text', {
          x,
          y: H - 10,
          'text-anchor': 'middle',
          'font-family': 'ui-monospace, monospace',
          'font-size': '9',
          fill: pTick === passes ? '#18181b' : '#71717a',
          'font-weight': pTick === passes ? '700' : '400',
        }, `p${pTick}`)
      );
    });

    return svg;
  };

  const buildReachSvg = (carry, hops, passes) => {
    const W = 430;
    const H = 220;
    const padL = 38;
    const padR = 36;
    const padT = 18;
    const padB = 30;
    const pw = W - padL - padR;
    const ph = H - padT - padB;

    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, className: 'lt-svg', role: 'img' });

    const maxSolved = VARLOOP.variants[carry].maxSolved;
    const accArr = VARLOOP.variants[carry].traces[hops].acc;

    const xOf = (pIdx) => padL + (pIdx / 15) * pw;
    const yHops = (v) => padT + ph - (v / 40) * ph;
    const yAcc = (a) => padT + ph - a * ph;

    // OOD shading
    svg.appendChild(
      el('rect', {
        x: xOf(6),
        y: padT,
        width: xOf(15) - xOf(6),
        height: ph,
        fill: '#f4f4f5',
      })
    );

    // Gridlines (0, 8, 16, 24, 32, 40 hops)
    [0, 8, 16, 24, 32, 40].forEach((hv) => {
      const y = yHops(hv);
      svg.appendChild(el('line', { x1: padL, y1: y, x2: W - padR, y2: y, stroke: '#e4e4e7', 'stroke-width': '0.8' }));
      svg.appendChild(
        el('text', {
          x: padL - 6,
          y: y + 3,
          'text-anchor': 'end',
          'font-family': 'ui-monospace, monospace',
          'font-size': '9',
          fill: '#71717a',
        }, String(hv))
      );
    });

    // 90% accuracy threshold line (right axis)
    const y90 = yAcc(0.9);
    svg.appendChild(
      el('line', {
        x1: padL,
        y1: y90,
        x2: W - padR,
        y2: y90,
        stroke: '#a1a1aa',
        'stroke-width': '1',
        'stroke-dasharray': '2,3',
      })
    );
    svg.appendChild(
      el('text', {
        x: W - padR + 4,
        y: y90 + 3,
        'font-family': 'ui-monospace, monospace',
        'font-size': '8.5',
        fill: '#71717a',
      }, '90%')
    );

    // Accuracy dashed polyline
    const accPts = accArr.map((a, i) => `${xOf(i).toFixed(1)},${yAcc(a).toFixed(1)}`).join(' ');
    svg.appendChild(
      el('polyline', {
        points: accPts,
        fill: 'none',
        stroke: '#71717a',
        'stroke-width': '1.5',
        'stroke-dasharray': '4,3',
      })
    );

    // Max solved solid polyline
    const reachPts = maxSolved.map((m, i) => `${xOf(i).toFixed(1)},${yHops(m).toFixed(1)}`).join(' ');
    svg.appendChild(
      el('polyline', {
        points: reachPts,
        fill: 'none',
        stroke: '#18181b',
        'stroke-width': '2',
      })
    );

    // Cursor + dots
    const curX = xOf(passes - 1);
    svg.appendChild(
      el('line', {
        x1: curX,
        y1: padT,
        x2: curX,
        y2: padT + ph,
        stroke: '#18181b',
        'stroke-width': '1',
        'stroke-dasharray': '2,2',
      })
    );
    svg.appendChild(
      el('circle', {
        cx: curX,
        cy: yHops(maxSolved[passes - 1]),
        r: '4',
        fill: '#18181b',
        stroke: '#ffffff',
        'stroke-width': '1.5',
      })
    );
    svg.appendChild(
      el('circle', {
        cx: curX,
        cy: yAcc(accArr[passes - 1]),
        r: '3.5',
        fill: '#ffffff',
        stroke: '#71717a',
        'stroke-width': '1.5',
      })
    );

    // X-axis ticks
    [1, 4, 6, 8, 12, 16].forEach((pTick) => {
      const x = xOf(pTick - 1);
      svg.appendChild(
        el('text', {
          x,
          y: H - 10,
          'text-anchor': 'middle',
          'font-family': 'ui-monospace, monospace',
          'font-size': '9',
          fill: pTick === passes ? '#18181b' : '#71717a',
          'font-weight': pTick === passes ? '700' : '400',
        }, `p${pTick}`)
      );
    });

    return svg;
  };

  const renderCapacity = (shell) => {
    const modelGroup = h('div', { className: 'lt-ctrl-group lt-ctrl-group--full' }, [
      h('span', { className: 'lt-ctrl-label', textContent: t.modelLabel }),
      h(
        'div',
        { className: 'lt-tabs' },
        CAPACITY_MODELS.map((m) => {
          const btn = h('button', {
            type: 'button',
            className: `lt-tab ${state.capModel === m.id ? 'is-active' : ''}`,
            textContent: `${m.name} (${(m.params / 1e6).toFixed(2)}M)`,
          });
          btn.addEventListener('click', () => {
            state.capModel = m.id;
            render();
          });
          return btn;
        })
      ),
    ]);

    shell.appendChild(h('div', { className: 'lt-controls lt-controls--single' }, [modelGroup]));

    const active = CAPACITY_MODELS.find((m) => m.id === state.capModel) || CAPACITY_MODELS[1];

    shell.appendChild(
      h('div', { className: 'lt-kpis' }, [
        h('div', { className: 'lt-kpi' }, [
          h('div', { className: 'lt-kpi-label', textContent: t.kpisCapacity.params }),
          h('div', { className: 'lt-kpi-val', textContent: active.params.toLocaleString() }),
        ]),
        h('div', { className: 'lt-kpi' }, [
          h('div', { className: 'lt-kpi-label', textContent: t.kpisCapacity.layers }),
          h('div', { className: 'lt-kpi-val', textContent: `${active.layersApplied}` }),
        ]),
        h('div', { className: 'lt-kpi' }, [
          h('div', { className: 'lt-kpi-label', textContent: t.kpisCapacity.reach }),
          h('div', { className: 'lt-kpi-val', textContent: `${active.chainReach} ${t.hopsUnit}` }),
        ]),
        h('div', { className: 'lt-kpi' }, [
          h('div', { className: 'lt-kpi-label', textContent: t.kpisCapacity.bpp }),
          h('div', { className: 'lt-kpi-val', textContent: `${active.bitsPerParam.toFixed(3)}` }),
        ]),
      ])
    );

    const leftPanel = h('div', { className: 'lt-panel' }, [
      h('div', { className: 'lt-panel-head' }, [
        h('h4', { className: 'lt-panel-title', textContent: t.panelCapLeftTitle }),
        h('span', { className: 'lt-panel-sub', textContent: t.panelCapLeftSub }),
      ]),
      buildCapBarSvg('reach', active.id),
    ]);

    const rightPanel = h('div', { className: 'lt-panel' }, [
      h('div', { className: 'lt-panel-head' }, [
        h('h4', { className: 'lt-panel-title', textContent: t.panelCapRightTitle }),
        h('span', { className: 'lt-panel-sub', textContent: t.panelCapRightSub }),
      ]),
      buildCapBarSvg('facts', active.id),
    ]);

    shell.appendChild(h('div', { className: 'lt-stage' }, [leftPanel, rightPanel]));

    shell.appendChild(
      h('div', {
        className: 'lt-note',
        textContent: t.noteCapacity(active),
      })
    );
  };

  const buildCapBarSvg = (metric, activeId) => {
    const W = 430;
    const H = 200;
    const padL = 92;
    const padR = 72;
    const padT = 20;
    const padB = 22;
    const pw = W - padL - padR;
    const rowH = (H - padT - padB) / 3;

    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, className: 'lt-svg', role: 'img' });

    CAPACITY_MODELS.forEach((m, i) => {
      const y = padT + i * rowH + 10;
      const isAct = m.id === activeId;
      const maxVal = metric === 'reach' ? 48 : 700000;
      const val = metric === 'reach' ? m.chainReach : m.factsCorrect;
      const barW = (val / maxVal) * pw;

      svg.appendChild(
        el('text', {
          x: padL - 10,
          y: y + 17,
          'text-anchor': 'end',
          'font-family': 'ui-monospace, monospace',
          'font-size': '10.5',
          'font-weight': isAct ? '700' : '500',
          fill: isAct ? '#18181b' : '#52525b',
        }, m.name)
      );

      svg.appendChild(
        el('rect', {
          x: padL,
          y,
          width: pw,
          height: 24,
          fill: '#f4f4f5',
          stroke: '#e4e4e7',
          'stroke-width': '0.8',
        })
      );

      svg.appendChild(
        el('rect', {
          x: padL,
          y,
          width: Math.max(2, barW),
          height: 24,
          fill: isAct ? '#18181b' : '#a1a1aa',
        })
      );

      const label =
        metric === 'reach'
          ? `${m.chainReach} ${t.hopsUnit}`
          : `${Math.round(m.factsCorrect / 1000)}k (${m.bitsPerParam.toFixed(2)} b/p)`;

      svg.appendChild(
        el('text', {
          x: padL + pw + 8,
          y: y + 16,
          'font-family': 'ui-monospace, monospace',
          'font-size': '10',
          'font-weight': isAct ? '700' : '500',
          fill: isAct ? '#18181b' : '#52525b',
        }, label)
      );
    });

    return svg;
  };

  render();
})();
