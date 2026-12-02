/* YOLO Fine-Tuning Minimum Dataset Calculator
 * Zero dependencies, localized via data-lang="en" | "zh-hant" | "zh-hans"
 */
(function () {
  'use strict';

  var I18N = {
    en: {
      kicker: 'Interactive Dataset Sizing Calculator',
      title: 'YOLO Fine-Tuning Minimum Dataset Calculator',
      sub: 'Configure detector architecture, domain alignment, target density, and annotation completeness to estimate the minimum dataset needed to reach R² = 0.85.',
      headBadge: 'R² = 0.85 BENCHMARK',
      outTitle: 'Estimated Training Requirement',
      mImagesLabel: 'Min. Annotated Images',
      mInstancesLabel: 'Est. Labeled Instances',
      mReachLabel: 'R² = 0.85 Reachability',
      protocolTitle: 'Actionable Field Protocol',
      statusLabels: {
        achievable: 'ACHIEVABLE',
        borderline: 'BORDERLINE',
        fail: 'UNLIKELY / OOD FAIL'
      },
      reachSub: {
        achievable: 'Meets R² >= 0.85 target',
        borderline: 'Requires careful tuning / scale',
        fail: 'Saturates below R² = 0.85'
      },
      controls: {
        arch: {
          label: '1. Detector Architecture',
          options: [
            { id: 'yolo', label: 'YOLOv5 / YOLOv8 / YOLO11 (CNN)' },
            { id: 'rtdetr', label: 'RT-DETR (Transformer)' },
            { id: 'zeroshot', label: 'OWLv2 / CD-ViTO (Zero/Few-Shot)' }
          ]
        },
        domain: {
          label: '2. Domain Alignment',
          options: [
            { id: 'indomain', label: 'In-Domain (Same Sensor, Crop & Growth Stage)' },
            { id: 'ood', label: 'Out-of-Distribution (Different Site / Lighting / Stage)' }
          ]
        },
        density: {
          label: '3. Task Density',
          options: [
            { id: 'dense', label: 'Dense Single-Class Counting (~40–80 plants/tile)' },
            { id: 'general', label: 'General Multi-Class / High Variance (1–5 objects/img)' }
          ]
        },
        completeness: {
          label: '4. Annotation Completeness',
          options: [
            { id: 'strict', label: '100% Exhaustive Labeling' },
            { id: 'relaxed', label: '65–90% Partial / Tolerant Labeling' }
          ]
        }
      },
      outcomes: {
        yolo_indomain_dense_strict: {
          images: '~60',
          imagesSub: '60 ortho tiles (~512–640 px)',
          instances: '~2,400–4,800',
          instancesSub: '40–80 plants per tile',
          status: 'achievable',
          protocol: 'Bumbaca & Borgogno-Mondino (2025) show CNN YOLO models reach R² >= 0.85 with ~60 exhaustively labeled tiles in uniform UAV orthomosaics. Dense single-class repetition supplies thousands of gradient updates without hitting the 1,500+ image rule in Ultralytics Training Tips.'
        },
        yolo_indomain_dense_relaxed: {
          images: '110–130',
          imagesSub: 'Double tile count to offset gaps',
          instances: '~3,500–8,000',
          instancesSub: '65–90% coverage per tile',
          status: 'achievable',
          protocol: 'Per Bumbaca & Borgogno-Mondino (2025), YOLO tolerates 65–90% partial labeling in dense counting if you expand the training pool to 110–130 tiles. Prioritize clean bounding boxes on visible crowns rather than chasing 100% recall on occluded edges.'
        },
        yolo_indomain_general_strict: {
          images: '1,500+',
          imagesSub: 'Ultralytics multi-class baseline',
          instances: '10,000+ / class',
          instancesSub: 'High pose & scale variance',
          status: 'borderline',
          protocol: 'When scene variance is high (1–5 objects/img across multiple classes), dense-tile shortcuts no longer apply. Follow Ultralytics Training Tips: target 1,500+ images and 10,000+ instances per class to stabilize multi-class feature boundaries.'
        },
        yolo_indomain_general_relaxed: {
          images: '1,500+',
          imagesSub: 'Unlabeled objects hurt precision',
          instances: '10,000+ / class',
          instancesSub: 'High false-negative penalty',
          status: 'borderline',
          protocol: 'Ultralytics Training Tips warn that missing annotations in sparse multi-class scenes train the detector to suppress true positives. At 65–90% completeness, expect slower convergence and budget well above 1,500 images.'
        },
        rtdetr_indomain_dense_strict: {
          images: '110–130',
          imagesSub: 'Transformer needs ~2x CNN tiles',
          instances: '~4,400–9,600',
          instancesSub: '40–80 plants per tile',
          status: 'borderline',
          protocol: 'RT-DETR lacks CNN local inductive bias and requires roughly twice as many dense tiles (110–130+) as YOLOv5/v8/11 to match R² = 0.85. Bumbaca & Borgogno-Mondino (2025) favor CNN YOLO when annotation budgets are capped at ~60 tiles.'
        },
        rtdetr_indomain_dense_relaxed: {
          images: '1,500+',
          imagesSub: 'Hungarian matching is sensitive',
          instances: '~40,000+',
          instancesSub: 'Partial labels confuse queries',
          status: 'borderline',
          protocol: 'DETR-style bipartite matching penalizes missed ground-truth boxes as background. Combining RT-DETR with 65–90% partial labeling erodes counting R² unless compensated with a large 1,500+ tile corpus.'
        },
        rtdetr_indomain_general: {
          images: '1,500+',
          imagesSub: 'Transformer data-hungry regime',
          instances: '10,000+ / class',
          instancesSub: 'Matches Ultralytics scale',
          status: 'borderline',
          protocol: 'In general multi-class scenes, RT-DETR requires full Ultralytics Training Tips scale (1,500+ images, 10,000+ instances/class) plus strong augmentation to avoid overfitting object queries.'
        },
        zeroshot_indomain: {
          images: 'Fails R² = 0.85',
          imagesSub: '0–50 prompted examples',
          instances: '0–50 (Prompted)',
          instancesSub: 'No weight fine-tuning',
          status: 'fail',
          protocol: 'Bumbaca & Borgogno-Mondino (2025) benchmarked zero/few-shot detectors (OWLv2, CD-ViTO) on dense crop tiles and found they saturate well below R² = 0.85. Prompting cannot replace domain-specific CNN fine-tuning for high-precision counting.'
        },
        ood_fail: {
          images: 'Fails R² = 0.85',
          imagesSub: 'Domain shift breaks calibration',
          instances: 'N/A (Shift)',
          instancesSub: 'Re-annotation required',
          status: 'fail',
          protocol: 'Bumbaca & Borgogno-Mondino (2025) emphasize that ~60–130 tile efficiency holds strictly in-domain. Across different sites, sensors, lighting, or growth stages (OOD), counts degrade sharply; collect 30–60 target-domain tiles for fine-tuning or follow Ultralytics multi-site 1,500+ image diversity guidelines.'
        }
      }
    },

    'zh-hant': {
      kicker: '互動式資料集規模估算器',
      title: 'YOLO 微調最小資料集計算器',
      sub: '選擇偵測器架構、領域對齊程度、任務密度與標註完整度，即時估算達到 R² = 0.85 門檻所需的最小標註量。',
      headBadge: 'R² = 0.85 門檻基準',
      outTitle: '預估訓練資料需求',
      mImagesLabel: '最少標註影像數',
      mInstancesLabel: '預估標註實例數',
      mReachLabel: 'R² = 0.85 達成率',
      protocolTitle: '實戰田野作業指南',
      statusLabels: {
        achievable: '可達成',
        borderline: '邊緣 / 需調校',
        fail: '難以達成 / OOD 失效'
      },
      reachSub: {
        achievable: '穩定達到 R² >= 0.85',
        borderline: '需額外調參或擴大樣本',
        fail: '效能飽和，低於 R² = 0.85'
      },
      controls: {
        arch: {
          label: '1. 偵測器架構 (Architecture)',
          options: [
            { id: 'yolo', label: 'YOLOv5 / YOLOv8 / YOLO11 (CNN)' },
            { id: 'rtdetr', label: 'RT-DETR (Transformer)' },
            { id: 'zeroshot', label: 'OWLv2 / CD-ViTO (Zero/Few-Shot)' }
          ]
        },
        domain: {
          label: '2. 領域對齊 (Domain Alignment)',
          options: [
            { id: 'indomain', label: '同領域 (相同感測器、作物與生長階段)' },
            { id: 'ood', label: '跨領域 OOD (不同場域 / 光照 / 生長階段)' }
          ]
        },
        density: {
          label: '3. 任務密度 (Task Density)',
          options: [
            { id: 'dense', label: '高密度單類別計數 (~40–80 株/圖塊)' },
            { id: 'general', label: '一般多類別 / 高變異 (1–5 物件/張)' }
          ]
        },
        completeness: {
          label: '4. 標註完整度 (Completeness)',
          options: [
            { id: 'strict', label: '100% 窮舉完整標註' },
            { id: 'relaxed', label: '65–90% 部分 / 容錯標註' }
          ]
        }
      },
      outcomes: {
        yolo_indomain_dense_strict: {
          images: '~60',
          imagesSub: '約 60 張正射圖塊 (~512–640 px)',
          instances: '~2,400–4,800',
          instancesSub: '每圖塊 40–80 個目標實例',
          status: 'achievable',
          protocol: 'Bumbaca & Borgogno-Mondino (2025) 證實，在同質無人機正射影像中，CNN 架構的 YOLO 僅需約 60 張完整標註圖塊即可達到 R² >= 0.85。高密度單類別重複目標提供了充足梯度，無須套用 Ultralytics Training Tips 的 1,500+ 張通用門檻。'
        },
        yolo_indomain_dense_relaxed: {
          images: '110–130',
          imagesSub: '樣本數加倍以彌補漏標',
          instances: '~3,500–8,000',
          instancesSub: '每圖塊覆蓋率 65–90%',
          status: 'achievable',
          protocol: '根據 Bumbaca & Borgogno-Mondino (2025)，高密度計數任務下 YOLO 可容忍 65–90% 的部分標註，只要將圖塊數量擴增至 110–130 張即可維持 R² >= 0.85。建議優先標註清晰植株，不必強求邊緣遮擋的 100% 召回。'
        },
        yolo_indomain_general_strict: {
          images: '1,500+',
          imagesSub: 'Ultralytics 多類別標準基線',
          instances: '10,000+ / 類',
          instancesSub: '高姿態與尺度變異',
          status: 'borderline',
          protocol: '當場景變異高（每張僅 1–5 個物件且涵蓋多類別）時，高密度圖塊的省樣本效應不再生效。請依循 Ultralytics Training Tips：每類別至少準備 1,500+ 張影像與 10,000+ 實例，才能穩定收斂。'
        },
        yolo_indomain_general_relaxed: {
          images: '1,500+',
          imagesSub: '漏標會嚴重傷害精確率',
          instances: '10,000+ / 類',
          instancesSub: '高假陰性懲罰風險',
          status: 'borderline',
          protocol: 'Ultralytics Training Tips 指出，稀疏多類別場景若存在漏標，會誤導模型將真實目標視為背景。65–90% 完整度下收斂速度會明顯下降，需遠超 1,500 張影像的資料預算。'
        },
        rtdetr_indomain_dense_strict: {
          images: '110–130',
          imagesSub: 'Transformer 需約 2 倍 CNN 圖塊',
          instances: '~4,400–9,600',
          instancesSub: '每圖塊 40–80 個目標實例',
          status: 'borderline',
          protocol: 'RT-DETR 缺乏 CNN 的局部歸納偏置，在高密度小目標上約需 YOLOv5/v8/11 兩倍的圖塊（110–130+ 張）才能逼近 R² = 0.85。Bumbaca & Borgogno-Mondino (2025) 顯示在 ~60 張預算下 CNN YOLO 更具優勢。'
        },
        rtdetr_indomain_dense_relaxed: {
          images: '1,500+',
          imagesSub: '二分圖匹配對漏標極敏感',
          instances: '~40,000+',
          instancesSub: '部分標註易干擾 Query',
          status: 'borderline',
          protocol: 'DETR 系列的匈牙利二分圖匹配會將未標註目標視為背景負樣本。RT-DETR 搭配 65–90% 部分標註會顯著拉低計數 R²，除非擴增至 1,500+ 張大型語料。'
        },
        rtdetr_indomain_general: {
          images: '1,500+',
          imagesSub: 'Transformer 高資料需求區間',
          instances: '10,000+ / 類',
          instancesSub: '符合 Ultralytics 規模建議',
          status: 'borderline',
          protocol: '在一般多類別場景中，RT-DETR 必須具備 Ultralytics Training Tips 等級的資料量（1,500+ 張、每類 10,000+ 實例）與資料增強，才能避免 Object Queries 過擬合。'
        },
        zeroshot_indomain: {
          images: 'Fails R² = 0.85',
          imagesSub: '僅 0–50 張提示範例',
          instances: '0–50 (提示範例)',
          instancesSub: '無權重微調',
          status: 'fail',
          protocol: 'Bumbaca & Borgogno-Mondino (2025) 實測零樣本/少樣本模型（OWLv2、CD-ViTO）於高密度農作物計數，結果顯示其精度遠低於 R² = 0.85 門檻。純提示工程無法取代領域微調的 CNN 偵測器。'
        },
        ood_fail: {
          images: 'Fails R² = 0.85',
          imagesSub: '領域偏移導致校準失效',
          instances: 'N/A (跨領域偏移)',
          instancesSub: '必須補充目標域標註',
          status: 'fail',
          protocol: 'Bumbaca & Borgogno-Mondino (2025) 強調 ~60–130 張的高效門檻僅在「同領域」成立。一旦跨場域、感測器、光照或生長階段（OOD），計數表現會急劇惡化；需補採 30–60 張目標域圖塊微調，或依 Ultralytics 指南建立 1,500+ 張多場域資料集。'
        }
      }
    },

    'zh-hans': {
      kicker: '交互式数据集规模估算器',
      title: 'YOLO 微调最小数据集计算器',
      sub: '选择检测器架构、领域对齐程度、任务密度与标注完整度，实时估算达到 R² = 0.85 阈值所需的最小标注量。',
      headBadge: 'R² = 0.85 阈值基准',
      outTitle: '预估训练数据需求',
      mImagesLabel: '最少标注影像数',
      mInstancesLabel: '预估标注实例数',
      mReachLabel: 'R² = 0.85 达成率',
      protocolTitle: '实战田野作业指南',
      statusLabels: {
        achievable: '可达成',
        borderline: '边缘 / 需调优',
        fail: '难以达成 / OOD 失效'
      },
      reachSub: {
        achievable: '稳定达到 R² >= 0.85',
        borderline: '需额外调参或扩大样本',
        fail: '性能饱和，低于 R² = 0.85'
      },
      controls: {
        arch: {
          label: '1. 检测器架构 (Architecture)',
          options: [
            { id: 'yolo', label: 'YOLOv5 / YOLOv8 / YOLO11 (CNN)' },
            { id: 'rtdetr', label: 'RT-DETR (Transformer)' },
            { id: 'zeroshot', label: 'OWLv2 / CD-ViTO (Zero/Few-Shot)' }
          ]
        },
        domain: {
          label: '2. 领域对齐 (Domain Alignment)',
          options: [
            { id: 'indomain', label: '同领域 (相同传感器、作物与生长阶段)' },
            { id: 'ood', label: '跨领域 OOD (不同场域 / 光照 / 生长阶段)' }
          ]
        },
        density: {
          label: '3. 任务密度 (Task Density)',
          options: [
            { id: 'dense', label: '高密度单类别计数 (~40–80 株/图块)' },
            { id: 'general', label: '一般多类别 / 高变异 (1–5 对象/张)' }
          ]
        },
        completeness: {
          label: '4. 标注完整度 (Completeness)',
          options: [
            { id: 'strict', label: '100% 穷举完整标注' },
            { id: 'relaxed', label: '65–90% 部分 / 容错标注' }
          ]
        }
      },
      outcomes: {
        yolo_indomain_dense_strict: {
          images: '~60',
          imagesSub: '约 60 张正射图块 (~512–640 px)',
          instances: '~2,400–4,800',
          instancesSub: '每图块 40–80 个目标实例',
          status: 'achievable',
          protocol: 'Bumbaca & Borgogno-Mondino (2025) 证实，在同质无人机正射影像中，CNN 架构的 YOLO 仅需约 60 张完整标注图块即可达到 R² >= 0.85。高密度单类别重复目标提供了充足梯度，无须套用 Ultralytics Training Tips 的 1,500+ 张通用阈值。'
        },
        yolo_indomain_dense_relaxed: {
          images: '110–130',
          imagesSub: '样本数加倍以弥补漏标',
          instances: '~3,500–8,000',
          instancesSub: '每图块覆盖率 65–90%',
          status: 'achievable',
          protocol: '根据 Bumbaca & Borgogno-Mondino (2025)，高密度计数任务下 YOLO 可容忍 65–90% 的部分标注，只要将图块数量扩增至 110–130 张即可维持 R² >= 0.85。建议优先标注清晰植株，不必强求边缘遮挡的 100% 召回。'
        },
        yolo_indomain_general_strict: {
          images: '1,500+',
          imagesSub: 'Ultralytics 多类别标准基线',
          instances: '10,000+ / 类',
          instancesSub: '高姿态与尺度变异',
          status: 'borderline',
          protocol: '当场景变异高（每张仅 1–5 个对象且涵盖多类别）时，高密度图块的省样本效应不再生效。请遵循 Ultralytics Training Tips：每类别至少准备 1,500+ 张影像与 10,000+ 实例，才能稳定收敛。'
        },
        yolo_indomain_general_relaxed: {
          images: '1,500+',
          imagesSub: '漏标会严重伤害精确率',
          instances: '10,000+ / 类',
          instancesSub: '高假阴性惩罚风险',
          status: 'borderline',
          protocol: 'Ultralytics Training Tips 指出，稀疏多类别场景若存在漏标，会误导模型将真实目标视为背景。65–90% 完整度下收敛速度会明显下降，需远超 1,500 张影像的数据预算。'
        },
        rtdetr_indomain_dense_strict: {
          images: '110–130',
          imagesSub: 'Transformer 需约 2 倍 CNN 图块',
          instances: '~4,400–9,600',
          instancesSub: '每图块 40–80 个目标实例',
          status: 'borderline',
          protocol: 'RT-DETR 缺乏 CNN 的局部归纳偏置，在高密度小目标上约需 YOLOv5/v8/11 两倍的图块（110–130+ 张）才能逼近 R² = 0.85。Bumbaca & Borgogno-Mondino (2025) 显示在 ~60 张预算下 CNN YOLO 更具优势。'
        },
        rtdetr_indomain_dense_relaxed: {
          images: '1,500+',
          imagesSub: '二分图匹配对漏标极敏感',
          instances: '~40,000+',
          instancesSub: '部分标注易干扰 Query',
          status: 'borderline',
          protocol: 'DETR 系列的匈牙利二分图匹配会将未标注目标视为背景负样本。RT-DETR 搭配 65–90% 部分标注会显著拉低计数 R²，除非扩增至 1,500+ 张大型语料。'
        },
        rtdetr_indomain_general: {
          images: '1,500+',
          imagesSub: 'Transformer 高数据需求区间',
          instances: '10,000+ / 类',
          instancesSub: '符合 Ultralytics 规模建议',
          status: 'borderline',
          protocol: '在一般多类别场景中，RT-DETR 必须具备 Ultralytics Training Tips 等级的数据量（1,500+ 张、每类 10,000+ 实例）与数据增强，才能避免 Object Queries 过拟合。'
        },
        zeroshot_indomain: {
          images: 'Fails R² = 0.85',
          imagesSub: '仅 0–50 张提示范例',
          instances: '0–50 (提示范例)',
          instancesSub: '无权重微调',
          status: 'fail',
          protocol: 'Bumbaca & Borgogno-Mondino (2025) 实测零样本/少样本模型（OWLv2、CD-ViTO）于高密度农作物计数，结果显示其精度远低于 R² = 0.85 阈值。纯提示工程无法取代领域微调的 CNN 检测器。'
        },
        ood_fail: {
          images: 'Fails R² = 0.85',
          imagesSub: '领域偏移导致校准失效',
          instances: 'N/A (跨领域偏移)',
          instancesSub: '必须补充目标域标注',
          status: 'fail',
          protocol: 'Bumbaca & Borgogno-Mondino (2025) 强调 ~60–130 张的高效阈值仅在“同领域”成立。一旦跨场域、传感器、光照或生长阶段（OOD），计数表现会急剧恶化；需补采 30–60 张目标域图块微调，或按 Ultralytics 指南建立 1,500+ 张多场域数据集。'
        }
      }
    }
  };

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function resolveOutcomeKey(state) {
    if (state.domain === 'ood') return 'ood_fail';
    if (state.arch === 'zeroshot') return 'zeroshot_indomain';
    if (state.arch === 'rtdetr' && state.density === 'general') {
      return 'rtdetr_indomain_general';
    }
    return state.arch + '_' + state.domain + '_' + state.density + '_' + state.completeness;
  }

  function mountCalculator(root) {
    if (!root || root.getAttribute('data-yds-mounted') === '1') return;
    root.setAttribute('data-yds-mounted', '1');

    var rawLang = (root.getAttribute('data-lang') || 'en').toLowerCase();
    var lang = I18N[rawLang] ? rawLang : 'en';
    var t = I18N[lang];

    var state = {
      arch: 'yolo',
      domain: 'indomain',
      density: 'dense',
      completeness: 'strict'
    };

    root.classList.add('yds-lab');
    while (root.firstChild) root.removeChild(root.firstChild);

    // Header
    var head = el('div', 'yds-head');
    var headText = el('div', 'yds-head-text');
    headText.appendChild(el('p', 'yds-kicker', t.kicker));
    headText.appendChild(el('h3', 'yds-title', t.title));
    headText.appendChild(el('p', 'yds-sub', t.sub));
    head.appendChild(headText);
    head.appendChild(el('span', 'yds-badge', t.headBadge));
    root.appendChild(head);

    // Controls Grid
    var controlsGrid = el('div', 'yds-controls');
    var controlKeys = ['arch', 'domain', 'density', 'completeness'];
    var buttonsByGroup = {};

    for (var i = 0; i < controlKeys.length; i++) {
      (function (key) {
        var cfg = t.controls[key];
        var group = el('div', 'yds-ctrl-group');
        group.appendChild(el('span', 'yds-ctrl-label', cfg.label));
        var optList = el('div', 'yds-opt-list');
        buttonsByGroup[key] = [];

        for (var j = 0; j < cfg.options.length; j++) {
          (function (opt) {
            var btn = el('button', 'yds-opt-btn', opt.label);
            btn.type = 'button';
            btn.setAttribute('data-yds-group', key);
            btn.setAttribute('data-yds-val', opt.id);
            btn.addEventListener('click', function () {
              state[key] = opt.id;
              render();
            });
            buttonsByGroup[key].push(btn);
            optList.appendChild(btn);
          })(cfg.options[j]);
        }

        group.appendChild(optList);
        controlsGrid.appendChild(group);
      })(controlKeys[i]);
    }
    root.appendChild(controlsGrid);

    // Output Panel
    var output = el('div', 'yds-output');
    var outHead = el('div', 'yds-out-head');
    outHead.appendChild(el('p', 'yds-out-title', t.outTitle));
    var statusBadge = el('span', 'yds-status-badge');
    outHead.appendChild(statusBadge);
    output.appendChild(outHead);

    // Metrics Strip
    var metrics = el('div', 'yds-metrics');

    var mImg = el('div', 'yds-metric');
    mImg.appendChild(el('p', 'yds-metric-label', t.mImagesLabel));
    var valImg = el('p', 'yds-metric-value');
    var subImg = el('p', 'yds-metric-sub');
    mImg.appendChild(valImg);
    mImg.appendChild(subImg);

    var mInst = el('div', 'yds-metric');
    mInst.appendChild(el('p', 'yds-metric-label', t.mInstancesLabel));
    var valInst = el('p', 'yds-metric-value');
    var subInst = el('p', 'yds-metric-sub');
    mInst.appendChild(valInst);
    mInst.appendChild(subInst);

    var mReach = el('div', 'yds-metric');
    mReach.appendChild(el('p', 'yds-metric-label', t.mReachLabel));
    var valReach = el('p', 'yds-metric-value');
    var subReach = el('p', 'yds-metric-sub');
    mReach.appendChild(valReach);
    mReach.appendChild(subReach);

    metrics.appendChild(mImg);
    metrics.appendChild(mInst);
    metrics.appendChild(mReach);
    output.appendChild(metrics);

    // Protocol Box
    var protocolBox = el('div', 'yds-protocol');
    protocolBox.appendChild(el('p', 'yds-protocol-title', t.protocolTitle));
    var protocolText = el('p', 'yds-protocol-text');
    protocolBox.appendChild(protocolText);
    output.appendChild(protocolBox);

    root.appendChild(output);

    function render() {
      for (var k = 0; k < controlKeys.length; k++) {
        var groupKey = controlKeys[k];
        var btns = buttonsByGroup[groupKey];
        for (var b = 0; b < btns.length; b++) {
          var isSelected = btns[b].getAttribute('data-yds-val') === state[groupKey];
          if (isSelected) {
            btns[b].classList.add('is-active');
            btns[b].setAttribute('aria-pressed', 'true');
          } else {
            btns[b].classList.remove('is-active');
            btns[b].setAttribute('aria-pressed', 'false');
          }
        }
      }

      var key = resolveOutcomeKey(state);
      var out = t.outcomes[key];
      var statusText = t.statusLabels[out.status];

      statusBadge.textContent = statusText;
      statusBadge.className = 'yds-status-badge is-' + out.status;

      valImg.textContent = out.images;
      subImg.textContent = out.imagesSub;

      valInst.textContent = out.instances;
      subInst.textContent = out.instancesSub;

      valReach.textContent = statusText;
      subReach.textContent = t.reachSub[out.status];

      protocolText.textContent = out.protocol;
    }

    render();
  }

  function initAll() {
    var root = document.getElementById('yds-demo');
    if (root) mountCalculator(root);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }
  document.addEventListener('astro:page-load', initAll);
})();
