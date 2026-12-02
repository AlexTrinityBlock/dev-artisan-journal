(() => {
  'use strict';

  const I18N = {
    en: {
      kicker: 'Interactive Simulator · Gemini 4 Real-Time Audio',
      title: 'Gemini 4 Live & Live Translate Pipeline Simulator',
      sub: 'Switch between multimodal dialog and direct speech-to-speech translation to inspect latency, reasoning depth, and turn-by-turn streaming traces.',
      modes: [
        { id: 'live', label: 'Gemini 4 Live', badge: 'Multimodal Dialog' },
        { id: 'translate', label: 'Gemini 4 Live Translate', badge: 'Direct S2S' },
      ],
      labels: {
        mode: 'Pipeline Mode',
        thinking: 'Adjustable Thinking Level',
        proactiveVideo: 'Proactive Video',
        langPair: 'Language Pair',
        echoReduction: 'Automatic Echo Handling',
        traceTitle: 'Turn-by-Turn Streaming Pipeline Trace',
        latencyTitle: 'Latency Comparison',
        on: 'ON',
        off: 'OFF',
      },
      thinkingLevels: [
        { id: 'low', label: 'Low — 0.39s TTFA' },
        { id: 'medium', label: 'Medium — Balanced' },
        { id: 'high', label: 'High — 79.6% Tau Voice v2' },
      ],
      langPairs: [
        { id: 'en_hi', label: 'EN -> HI (structurally distant)' },
        { id: 'en_ja', label: 'EN -> JA' },
        { id: 'es_en', label: 'ES -> EN' },
      ],
      liveData: {
        low: {
          m1: { label: 'Time to First Audio', val: '0.39s', note: '>3x faster vs >1.0s on 3.8 Live' },
          m2: { label: 'Tau Voice v2', val: '79.6%', note: 'Peak capability vs 65.1% on 3.8 Live' },
          m3: { label: 'Voice & Watermark', val: '2,000+ voices', note: 'Tier 3 custom voice · SynthID active' },
          barTitle: 'Time to First Audio (TTFA)',
          barDelta: '>3x faster',
          prevLabel: 'Gemini 3.8 Live',
          prevValText: '>1.00s',
          prevPct: 86,
          g4Label: 'Gemini 4 Live (Low Thinking)',
          g4ValText: '0.39s',
          g4Pct: 33,
          note: 'Low thinking prioritizes ultra-fast 0.39s first audio while keeping parallel tool execution ready for background lookups.',
        },
        medium: {
          m1: { label: 'Time to First Audio', val: '~0.48s', note: 'Balanced vs >1.0s on 3.8 Live' },
          m2: { label: 'Tau Voice v2', val: '79.6%', note: 'Peak capability vs 65.1% on 3.8 Live' },
          m3: { label: 'Voice & Watermark', val: '2,000+ voices', note: 'Tier 3 custom voice · SynthID active' },
          barTitle: 'Time to First Audio (TTFA)',
          barDelta: '>2x faster',
          prevLabel: 'Gemini 3.8 Live',
          prevValText: '>1.00s',
          prevPct: 86,
          g4Label: 'Gemini 4 Live (Medium Thinking)',
          g4ValText: '~0.48s',
          g4Pct: 41,
          note: 'Medium thinking balances conversational responsiveness with multi-step tool planning and immediate verbal acknowledgment.',
        },
        high: {
          m1: { label: 'Time to First Audio', val: '~0.62s', note: 'Ack first; still well under >1.0s' },
          m2: { label: 'Tau Voice v2', val: '79.6%', note: '+14.5 pts vs 65.1% on 3.8 Live' },
          m3: { label: 'Voice & Watermark', val: '2,000+ voices', note: 'Tier 3 custom voice · SynthID active' },
          barTitle: 'Time to First Audio (TTFA)',
          barDelta: '79.6% Tau Voice v2',
          prevLabel: 'Gemini 3.8 Live (65.1% Tau)',
          prevValText: '>1.00s',
          prevPct: 86,
          g4Label: 'Gemini 4 Live (High Thinking)',
          g4ValText: '~0.62s',
          g4Pct: 53,
          note: 'High thinking unlocks 79.6% Tau Voice v2 accuracy on complex tool-use dialogs while streaming an immediate verbal ack.',
        },
      },
      translateData: {
        en_hi: {
          m1: { label: 'Start Offset', val: '<2.0s', note: 'Cut from >3.0s on previous gen' },
          m2: { label: 'Language Coverage', val: '70+ langs', note: '1,500 segments / 12 pairs eval' },
          m3: { label: 'Voice & Benchmarks', val: 'WavLM + SynthID', note: 'FLORAS · ACL 60/60 · MCIF' },
          barTitle: 'Translation Start Offset (EN -> HI)',
          barDelta: 'Cut from >3.0s',
          prevLabel: 'Previous Gen S2S',
          prevValText: '>3.0s',
          prevPct: 88,
          g4Label: 'Gemini 4 Live Translate',
          g4ValText: '<2.0s',
          g4Pct: 54,
          note: 'English to Hindi (SVO -> SOV) requires clause-level reordering; direct S2S keeps start offset under 2.0s with low S2S YAAL lag.',
        },
        en_ja: {
          m1: { label: 'Start Offset', val: '<2.0s', note: 'Cut from >3.0s on previous gen' },
          m2: { label: 'Language Coverage', val: '70+ langs', note: '1,500 segments / 12 pairs eval' },
          m3: { label: 'Voice & Benchmarks', val: 'WavLM + SynthID', note: 'FLORAS · ACL 60/60 · MCIF' },
          barTitle: 'Translation Start Offset (EN -> JA)',
          barDelta: 'Cut from >3.0s',
          prevLabel: 'Previous Gen S2S',
          prevValText: '>3.0s',
          prevPct: 88,
          g4Label: 'Gemini 4 Live Translate',
          g4ValText: '<2.0s',
          g4Pct: 52,
          note: 'Direct S2S preserves speaker timbre (WavLM) across English-to-Japanese without cascaded ASR-MT-TTS handoff delays.',
        },
        es_en: {
          m1: { label: 'Start Offset', val: '<1.6s', note: 'Cut from >3.0s on previous gen' },
          m2: { label: 'Language Coverage', val: '70+ langs', note: '1,500 segments / 12 pairs eval' },
          m3: { label: 'Voice & Benchmarks', val: 'WavLM + SynthID', note: 'FLORAS · ACL 60/60 · MCIF' },
          barTitle: 'Translation Start Offset (ES -> EN)',
          barDelta: 'Cut from >3.0s',
          prevLabel: 'Previous Gen S2S',
          prevValText: '>3.0s',
          prevPct: 88,
          g4Label: 'Gemini 4 Live Translate',
          g4ValText: '<1.6s',
          g4Pct: 44,
          note: 'Closely aligned word order between Spanish and English yields sub-1.6s start offset and near-simultaneous S2S YAAL.',
        },
      },
      traces: {
        live: (thinking, proactive) => [
          {
            t: '[0.00s]',
            msg: proactive
              ? 'User audio stream + Camera/Screen frame ingested (Proactive Video watching scene cues).'
              : 'User audio stream ingested (Proactive Video OFF — waiting for explicit user turn).',
          },
          {
            t: thinking === 'low' ? '[0.39s]' : thinking === 'medium' ? '[0.48s]' : '[0.62s]',
            msg: 'First audio ack streamed ("Let me check that for you right away...") while reasoning continues.',
          },
          {
            t: '[Parallel]',
            msg: proactive
              ? 'Background tool call resolves + Proactive Video triggers unprompted visual cue update.'
              : 'Parallel tool execution completes without blocking the ongoing voice stream.',
          },
          {
            t: '[SynthID]',
            msg: '2,000+ preset / Tier 3 custom voice output delivered with imperceptible SynthID watermark.',
          },
        ],
        translate: (pair, echo) => [
          {
            t: '[0.00s]',
            msg:
              pair === 'en_hi'
                ? 'Streaming EN speech captured; direct S2S buffers minimal SVO->SOV phrase context.'
                : pair === 'en_ja'
                  ? 'Streaming EN speech captured; direct S2S aligns Japanese clause boundaries.'
                  : 'Streaming ES speech captured; direct S2S begins simultaneous phrase mapping.',
          },
          {
            t: '[Echo]',
            msg: echo
              ? 'Automatic Echo Handling active: speaker bleed suppressed, preventing self-retranslation loops.'
              : 'Automatic Echo Handling OFF: loudspeaker playback risks re-entering mic and triggering loop.',
          },
          {
            t: pair === 'es_en' ? '[<1.6s]' : '[<2.0s]',
            msg: 'Translated target audio starts streaming (cut from >3.0s) with low S2S YAAL lag.',
          },
          {
            t: '[SynthID]',
            msg: 'WavLM speaker similarity preserved on Google Translate / Meet / Eyewear + SynthID watermark.',
          },
        ],
      },
      footerLeft: 'Official Gemini 4 benchmarks: Tau Voice v2 (79.6%), FLORAS, ACL 60/60, MCIF',
      footerRight: 'SynthID Audio Watermarked',
    },

    'zh-hant': {
      kicker: '互動模擬器 · Gemini 4 即時語音管線',
      title: 'Gemini 4 Live 與 Live Translate 管線模擬器',
      sub: '切換多模態即時對話與直接語音對語音翻譯模式，檢視首音延遲、推理深度與逐段串流追蹤。',
      modes: [
        { id: 'live', label: 'Gemini 4 Live', badge: '多模態對話' },
        { id: 'translate', label: 'Gemini 4 Live Translate', badge: '直接 S2S' },
      ],
      labels: {
        mode: '管線模式',
        thinking: '可調思考深度 (Thinking Level)',
        proactiveVideo: '主動視訊 (Proactive Video)',
        langPair: '語言對',
        echoReduction: '自動回音處理 (Echo Handling)',
        traceTitle: '逐階段串流管線追蹤',
        latencyTitle: '延遲對比',
        on: '開啟 (ON)',
        off: '關閉 (OFF)',
      },
      thinkingLevels: [
        { id: 'low', label: 'Low — 0.39s 首音' },
        { id: 'medium', label: 'Medium — 平衡' },
        { id: 'high', label: 'High — 79.6% Tau Voice v2' },
      ],
      langPairs: [
        { id: 'en_hi', label: 'EN -> HI（語序差異大）' },
        { id: 'en_ja', label: 'EN -> JA' },
        { id: 'es_en', label: 'ES -> EN' },
      ],
      liveData: {
        low: {
          m1: { label: '首音輸出時間 (TTFA)', val: '0.39s', note: '較 3.8 Live (>1.0s) 快逾 3 倍' },
          m2: { label: 'Tau Voice v2', val: '79.6%', note: '對比 3.8 Live 的 65.1%' },
          m3: { label: '聲線與浮水印', val: '2,000+ 種聲線', note: 'Tier 3 自訂聲線 · 含 SynthID' },
          barTitle: '首音輸出時間對比 (TTFA)',
          barDelta: '快逾 3 倍',
          prevLabel: 'Gemini 3.8 Live',
          prevValText: '>1.00s',
          prevPct: 86,
          g4Label: 'Gemini 4 Live (Low 思考)',
          g4ValText: '0.39s',
          g4Pct: 33,
          note: 'Low 思考優先確保 0.39s 極速首音回應，同時保留平行工具執行以處理背景查詢。',
        },
        medium: {
          m1: { label: '首音輸出時間 (TTFA)', val: '~0.48s', note: '較 3.8 Live (>1.0s) 快逾 2 倍' },
          m2: { label: 'Tau Voice v2', val: '79.6%', note: '對比 3.8 Live 的 65.1%' },
          m3: { label: '聲線與浮水印', val: '2,000+ 種聲線', note: 'Tier 3 自訂聲線 · 含 SynthID' },
          barTitle: '首音輸出時間對比 (TTFA)',
          barDelta: '快逾 2 倍',
          prevLabel: 'Gemini 3.8 Live',
          prevValText: '>1.00s',
          prevPct: 86,
          g4Label: 'Gemini 4 Live (Medium 思考)',
          g4ValText: '~0.48s',
          g4Pct: 41,
          note: 'Medium 思考在對話即時性、多步驟工具規劃與即時口語確認之間取得平衡。',
        },
        high: {
          m1: { label: '首音輸出時間 (TTFA)', val: '~0.62s', note: '先口語確認，仍大幅低於 >1.0s' },
          m2: { label: 'Tau Voice v2', val: '79.6%', note: '較 3.8 Live (65.1%) 提升 +14.5%' },
          m3: { label: '聲線與浮水印', val: '2,000+ 種聲線', note: 'Tier 3 自訂聲線 · 含 SynthID' },
          barTitle: '首音輸出時間對比 (TTFA)',
          barDelta: '79.6% Tau Voice v2',
          prevLabel: 'Gemini 3.8 Live (65.1% Tau)',
          prevValText: '>1.00s',
          prevPct: 86,
          g4Label: 'Gemini 4 Live (High 思考)',
          g4ValText: '~0.62s',
          g4Pct: 53,
          note: 'High 思考在複雜工具呼叫對話中達成 79.6% Tau Voice v2 準確率，並先串流口語確認。',
        },
      },
      translateData: {
        en_hi: {
          m1: { label: '起始偏移 (Start Offset)', val: '<2.0s', note: '從前代 >3.0s 大幅縮短' },
          m2: { label: '語言涵蓋', val: '70+ 種語言', note: '1,500 片段 / 12 語言對評測' },
          m3: { label: '音色與基準測試', val: 'WavLM + SynthID', note: 'FLORAS · ACL 60/60 · MCIF' },
          barTitle: '翻譯起始偏移對比 (EN -> HI)',
          barDelta: '從 >3.0s 降至 <2.0s',
          prevLabel: '前代 S2S 翻譯',
          prevValText: '>3.0s',
          prevPct: 88,
          g4Label: 'Gemini 4 Live Translate',
          g4ValText: '<2.0s',
          g4Pct: 54,
          note: '英語轉印地語 (SVO -> SOV) 需跨子句重排；直接 S2S 引擎仍將起始偏移壓在 2.0s 內並維持低 S2S YAAL 延遲。',
        },
        en_ja: {
          m1: { label: '起始偏移 (Start Offset)', val: '<2.0s', note: '從前代 >3.0s 大幅縮短' },
          m2: { label: '語言涵蓋', val: '70+ 種語言', note: '1,500 片段 / 12 語言對評測' },
          m3: { label: '音色與基準測試', val: 'WavLM + SynthID', note: 'FLORAS · ACL 60/60 · MCIF' },
          barTitle: '翻譯起始偏移對比 (EN -> JA)',
          barDelta: '從 >3.0s 降至 <2.0s',
          prevLabel: '前代 S2S 翻譯',
          prevValText: '>3.0s',
          prevPct: 88,
          g4Label: 'Gemini 4 Live Translate',
          g4ValText: '<2.0s',
          g4Pct: 52,
          note: '直接 S2S 在英譯日間保留說話者音色相似度 (WavLM)，省去級聯 ASR-MT-TTS 接力延遲。',
        },
        es_en: {
          m1: { label: '起始偏移 (Start Offset)', val: '<1.6s', note: '從前代 >3.0s 大幅縮短' },
          m2: { label: '語言涵蓋', val: '70+ 種語言', note: '1,500 片段 / 12 語言對評測' },
          m3: { label: '音色與基準測試', val: 'WavLM + SynthID', note: 'FLORAS · ACL 60/60 · MCIF' },
          barTitle: '翻譯起始偏移對比 (ES -> EN)',
          barDelta: '從 >3.0s 降至 <1.6s',
          prevLabel: '前代 S2S 翻譯',
          prevValText: '>3.0s',
          prevPct: 88,
          g4Label: 'Gemini 4 Live Translate',
          g4ValText: '<1.6s',
          g4Pct: 44,
          note: '西班牙語與英語詞序相近，可實現低於 1.6s 的起始偏移與近乎同步的 S2S YAAL 體驗。',
        },
      },
      traces: {
        live: (thinking, proactive) => [
          {
            t: '[0.00s]',
            msg: proactive
              ? '接收即時音訊流 + 相機／螢幕畫面（Proactive Video 主動偵測畫面線索）。'
              : '接收即時音訊流（Proactive Video 關閉 — 等待使用者明確發話）。',
          },
          {
            t: thinking === 'low' ? '[0.39s]' : thinking === 'medium' ? '[0.48s]' : '[0.62s]',
            msg: '立即串流口語確認（「我馬上為您確認…」），同時於背景持續推理。',
          },
          {
            t: '[平行執行]',
            msg: proactive
              ? '背景工具呼叫完成，Proactive Video 亦依畫面變化主動補充提示。'
              : '平行工具執行完成並匯入結果，完全不阻塞進行中的語音串流。',
          },
          {
            t: '[SynthID]',
            msg: '透過 2,000+ 預設聲線或 Tier 3 自訂聲線輸出，並嵌入不可察覺的 SynthID 音訊浮水印。',
          },
        ],
        translate: (pair, echo) => [
          {
            t: '[0.00s]',
            msg:
              pair === 'en_hi'
                ? '擷取英語串流語音；直接 S2S 緩衝最小 SVO->SOV 片語語境。'
                : pair === 'en_ja'
                  ? '擷取英語串流語音；直接 S2S 對齊日語子句邊界。'
                  : '擷取西語串流語音；直接 S2S 啟動同步片語映射。',
          },
          {
            t: '[回音處理]',
            msg: echo
              ? '自動回音處理開啟：抑制揚聲器外洩音，防止系統重複翻譯自身輸出。'
              : '自動回音處理關閉：外放音訊可能回流麥克風，造成自我重譯迴圈風險。',
          },
          {
            t: pair === 'es_en' ? '[<1.6s]' : '[<2.0s]',
            msg: '開始串流目標語言譯音（從 >3.0s 縮短），維持低 S2S YAAL 滯後。',
          },
          {
            t: '[SynthID]',
            msg: '在 Google 翻譯 App / Meet / 智慧眼鏡輸出保留 WavLM 說話者音色並嵌入 SynthID 浮水印。',
          },
        ],
      },
      footerLeft: '官方基準：Tau Voice v2 (79.6%)、FLORAS、ACL 60/60、MCIF',
      footerRight: 'SynthID 音訊浮水印保護',
    },

    'zh-hans': {
      kicker: '互动模拟器 · Gemini 4 实时语音管线',
      title: 'Gemini 4 Live 与 Live Translate 管线模拟器',
      sub: '切换多模态实时对话与直接语音对语音翻译模式，查看首音延迟、推理深度与逐段流式追踪。',
      modes: [
        { id: 'live', label: 'Gemini 4 Live', badge: '多模态对话' },
        { id: 'translate', label: 'Gemini 4 Live Translate', badge: '直接 S2S' },
      ],
      labels: {
        mode: '管线模式',
        thinking: '可调思考深度 (Thinking Level)',
        proactiveVideo: '主动视频 (Proactive Video)',
        langPair: '语言对',
        echoReduction: '自动回音处理 (Echo Handling)',
        traceTitle: '逐阶段流式管线追踪',
        latencyTitle: '延迟对比',
        on: '开启 (ON)',
        off: '关闭 (OFF)',
      },
      thinkingLevels: [
        { id: 'low', label: 'Low — 0.39s 首音' },
        { id: 'medium', label: 'Medium — 平衡' },
        { id: 'high', label: 'High — 79.6% Tau Voice v2' },
      ],
      langPairs: [
        { id: 'en_hi', label: 'EN -> HI（语序差异大）' },
        { id: 'en_ja', label: 'EN -> JA' },
        { id: 'es_en', label: 'ES -> EN' },
      ],
      liveData: {
        low: {
          m1: { label: '首音输出时间 (TTFA)', val: '0.39s', note: '较 3.8 Live (>1.0s) 快逾 3 倍' },
          m2: { label: 'Tau Voice v2', val: '79.6%', note: '对比 3.8 Live 的 65.1%' },
          m3: { label: '声线与水印', val: '2,000+ 种声线', note: 'Tier 3 自定义声线 · 含 SynthID' },
          barTitle: '首音输出时间对比 (TTFA)',
          barDelta: '快逾 3 倍',
          prevLabel: 'Gemini 3.8 Live',
          prevValText: '>1.00s',
          prevPct: 86,
          g4Label: 'Gemini 4 Live (Low 思考)',
          g4ValText: '0.39s',
          g4Pct: 33,
          note: 'Low 思考优先确保 0.39s 极速首音响应，同时保留并行工具执行以处理后台查询。',
        },
        medium: {
          m1: { label: '首音输出时间 (TTFA)', val: '~0.48s', note: '较 3.8 Live (>1.0s) 快逾 2 倍' },
          m2: { label: 'Tau Voice v2', val: '79.6%', note: '对比 3.8 Live 的 65.1%' },
          m3: { label: '声线与水印', val: '2,000+ 种声线', note: 'Tier 3 自定义声线 · 含 SynthID' },
          barTitle: '首音输出时间对比 (TTFA)',
          barDelta: '快逾 2 倍',
          prevLabel: 'Gemini 3.8 Live',
          prevValText: '>1.00s',
          prevPct: 86,
          g4Label: 'Gemini 4 Live (Medium 思考)',
          g4ValText: '~0.48s',
          g4Pct: 41,
          note: 'Medium 思考在对话实时性、多步骤工具规划与即时口语确认之间取得平衡。',
        },
        high: {
          m1: { label: '首音输出时间 (TTFA)', val: '~0.62s', note: '先口语确认，仍大幅低于 >1.0s' },
          m2: { label: 'Tau Voice v2', val: '79.6%', note: '较 3.8 Live (65.1%) 提升 +14.5%' },
          m3: { label: '声线与水印', val: '2,000+ 种声线', note: 'Tier 3 自定义声线 · 含 SynthID' },
          barTitle: '首音输出时间对比 (TTFA)',
          barDelta: '79.6% Tau Voice v2',
          prevLabel: 'Gemini 3.8 Live (65.1% Tau)',
          prevValText: '>1.00s',
          prevPct: 86,
          g4Label: 'Gemini 4 Live (High 思考)',
          g4ValText: '~0.62s',
          g4Pct: 53,
          note: 'High 思考在复杂工具调用对话中达成 79.6% Tau Voice v2 准确率，并先流式口语确认。',
        },
      },
      translateData: {
        en_hi: {
          m1: { label: '起始偏移 (Start Offset)', val: '<2.0s', note: '从前代 >3.0s 大幅缩短' },
          m2: { label: '语言覆盖', val: '70+ 种语言', note: '1,500 片段 / 12 语言对评测' },
          m3: { label: '音色与基准测试', val: 'WavLM + SynthID', note: 'FLORAS · ACL 60/60 · MCIF' },
          barTitle: '翻译起始偏移对比 (EN -> HI)',
          barDelta: '从 >3.0s 降至 <2.0s',
          prevLabel: '前代 S2S 翻译',
          prevValText: '>3.0s',
          prevPct: 88,
          g4Label: 'Gemini 4 Live Translate',
          g4ValText: '<2.0s',
          g4Pct: 54,
          note: '英语转印地语 (SVO -> SOV) 需跨子句重排；直接 S2S 引擎仍将起始偏移压在 2.0s 内并维持低 S2S YAAL 延迟。',
        },
        en_ja: {
          m1: { label: '起始偏移 (Start Offset)', val: '<2.0s', note: '从前代 >3.0s 大幅缩短' },
          m2: { label: '语言覆盖', val: '70+ 种语言', note: '1,500 片段 / 12 语言对评测' },
          m3: { label: '音色与基准测试', val: 'WavLM + SynthID', note: 'FLORAS · ACL 60/60 · MCIF' },
          barTitle: '翻译起始偏移对比 (EN -> JA)',
          barDelta: '从 >3.0s 降至 <2.0s',
          prevLabel: '前代 S2S 翻译',
          prevValText: '>3.0s',
          prevPct: 88,
          g4Label: 'Gemini 4 Live Translate',
          g4ValText: '<2.0s',
          g4Pct: 52,
          note: '直接 S2S 在英译日间保留说话者音色相似度 (WavLM)，省去级联 ASR-MT-TTS 接力延迟。',
        },
        es_en: {
          m1: { label: '起始偏移 (Start Offset)', val: '<1.6s', note: '从前代 >3.0s 大幅缩短' },
          m2: { label: '语言覆盖', val: '70+ 种语言', note: '1,500 片段 / 12 语言对评测' },
          m3: { label: '音色与基准测试', val: 'WavLM + SynthID', note: 'FLORAS · ACL 60/60 · MCIF' },
          barTitle: '翻译起始偏移对比 (ES -> EN)',
          barDelta: '从 >3.0s 降至 <1.6s',
          prevLabel: '前代 S2S 翻译',
          prevValText: '>3.0s',
          prevPct: 88,
          g4Label: 'Gemini 4 Live Translate',
          g4ValText: '<1.6s',
          g4Pct: 44,
          note: '西班牙语与英语词序相近，可实现低于 1.6s 的起始偏移与近乎同步的 S2S YAAL 体验。',
        },
      },
      traces: {
        live: (thinking, proactive) => [
          {
            t: '[0.00s]',
            msg: proactive
              ? '接收实时音频流 + 相机／屏幕画面（Proactive Video 主动检测画面线索）。'
              : '接收实时音频流（Proactive Video 关闭 — 等待用户明确发言）。',
          },
          {
            t: thinking === 'low' ? '[0.39s]' : thinking === 'medium' ? '[0.48s]' : '[0.62s]',
            msg: '立即流式输出口语确认（“我马上为您确认…”），同时在后台持续推理。',
          },
          {
            t: '[并行执行]',
            msg: proactive
              ? '后台工具调用完成，Proactive Video 亦依画面变化主动补充提示。'
              : '并行工具执行完成并汇入结果，完全不阻塞进行中的语音流。',
          },
          {
            t: '[SynthID]',
            msg: '通过 2,000+ 预设声线或 Tier 3 自定义声线输出，并嵌入不可察觉的 SynthID 音频水印。',
          },
        ],
        translate: (pair, echo) => [
          {
            t: '[0.00s]',
            msg:
              pair === 'en_hi'
                ? '采集英语流式语音；直接 S2S 缓冲最小 SVO->SOV 短语语境。'
                : pair === 'en_ja'
                  ? '采集英语流式语音；直接 S2S 对齐日语子句边界。'
                  : '采集西语流式语音；直接 S2S 启动同步短语映射。',
          },
          {
            t: '[回音处理]',
            msg: echo
              ? '自动回音处理开启：抑制扬声器外泄音，防止系统重复翻译自身输出。'
              : '自动回音处理关闭：外放音频可能回流麦克风，造成自我重译循环风险。',
          },
          {
            t: pair === 'es_en' ? '[<1.6s]' : '[<2.0s]',
            msg: '开始流式输出目标语言译音（从 >3.0s 缩短），维持低 S2S YAAL 滞后。',
          },
          {
            t: '[SynthID]',
            msg: '在 Google 翻译 App / Meet / 智能眼镜输出保留 WavLM 说话者音色并嵌入 SynthID 水印。',
          },
        ],
      },
      footerLeft: '官方基准：Tau Voice v2 (79.6%)、FLORAS、ACL 60/60、MCIF',
      footerRight: 'SynthID 音频水印保护',
    },
  };

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function renderDemo(container) {
    const langAttr = (container.getAttribute('data-lang') || 'en').toLowerCase();
    const t = I18N[langAttr] || I18N.en;

    const state = {
      mode: 'live',
      thinking: 'low',
      proactiveVideo: true,
      langPair: 'en_hi',
      echoReduction: true,
    };

    function render() {
      container.innerHTML = '';

      const card = el('div', 'g4l-card');
      const activeMode = t.modes.find((m) => m.id === state.mode) || t.modes[0];
      const data =
        state.mode === 'live'
          ? t.liveData[state.thinking]
          : t.translateData[state.langPair];

      // Header
      const head = el('div', 'g4l-head');
      const headTop = el('div', 'g4l-head-top');
      headTop.appendChild(el('span', 'g4l-kicker', t.kicker));
      headTop.appendChild(
        el(
          'span',
          `g4l-badge g4l-badge--${state.mode}`,
          activeMode.badge
        )
      );
      head.appendChild(headTop);
      head.appendChild(el('h4', 'g4l-title', t.title));
      head.appendChild(el('p', 'g4l-sub', t.sub));
      card.appendChild(head);

      // Controls
      const controls = el('div', 'g4l-controls');

      // Mode pills
      const modeBlock = el('div', 'g4l-control-block');
      modeBlock.appendChild(el('span', 'g4l-control-label', t.labels.mode));
      const modePills = el('div', 'g4l-pill-group');
      t.modes.forEach((m) => {
        const btn = el(
          'button',
          `g4l-pill-btn${state.mode === m.id ? ' is-active' : ''}`,
          m.label
        );
        btn.type = 'button';
        btn.setAttribute('aria-pressed', String(state.mode === m.id));
        btn.addEventListener('click', () => {
          state.mode = m.id;
          render();
        });
        modePills.appendChild(btn);
      });
      modeBlock.appendChild(modePills);
      controls.appendChild(modeBlock);

      // Scenario-specific controls
      const scenarioRow = el('div', 'g4l-control-row');

      if (state.mode === 'live') {
        const thinkBlock = el('div', 'g4l-control-block');
        thinkBlock.appendChild(el('span', 'g4l-control-label', t.labels.thinking));
        const thinkPills = el('div', 'g4l-pill-group');
        t.thinkingLevels.forEach((lvl) => {
          const btn = el(
            'button',
            `g4l-pill-btn${state.thinking === lvl.id ? ' is-active' : ''}`,
            lvl.label
          );
          btn.type = 'button';
          btn.setAttribute('aria-pressed', String(state.thinking === lvl.id));
          btn.addEventListener('click', () => {
            state.thinking = lvl.id;
            render();
          });
          thinkPills.appendChild(btn);
        });
        thinkBlock.appendChild(thinkPills);
        scenarioRow.appendChild(thinkBlock);

        const pvBlock = el('div', 'g4l-control-block');
        pvBlock.appendChild(el('span', 'g4l-control-label', t.labels.proactiveVideo));
        const pvPills = el('div', 'g4l-pill-group');
        [true, false].forEach((val) => {
          const btn = el(
            'button',
            `g4l-pill-btn${state.proactiveVideo === val ? ' is-active' : ''}`,
            val ? t.labels.on : t.labels.off
          );
          btn.type = 'button';
          btn.setAttribute('aria-pressed', String(state.proactiveVideo === val));
          btn.addEventListener('click', () => {
            state.proactiveVideo = val;
            render();
          });
          pvPills.appendChild(btn);
        });
        pvBlock.appendChild(pvPills);
        scenarioRow.appendChild(pvBlock);
      } else {
        const pairBlock = el('div', 'g4l-control-block');
        pairBlock.appendChild(el('span', 'g4l-control-label', t.labels.langPair));
        const pairPills = el('div', 'g4l-pill-group');
        t.langPairs.forEach((lp) => {
          const btn = el(
            'button',
            `g4l-pill-btn${state.langPair === lp.id ? ' is-active' : ''}`,
            lp.label
          );
          btn.type = 'button';
          btn.setAttribute('aria-pressed', String(state.langPair === lp.id));
          btn.addEventListener('click', () => {
            state.langPair = lp.id;
            render();
          });
          pairPills.appendChild(btn);
        });
        pairBlock.appendChild(pairPills);
        scenarioRow.appendChild(pairBlock);

        const echoBlock = el('div', 'g4l-control-block');
        echoBlock.appendChild(el('span', 'g4l-control-label', t.labels.echoReduction));
        const echoPills = el('div', 'g4l-pill-group');
        [true, false].forEach((val) => {
          const btn = el(
            'button',
            `g4l-pill-btn${state.echoReduction === val ? ' is-active' : ''}`,
            val ? t.labels.on : t.labels.off
          );
          btn.type = 'button';
          btn.setAttribute('aria-pressed', String(state.echoReduction === val));
          btn.addEventListener('click', () => {
            state.echoReduction = val;
            render();
          });
          echoPills.appendChild(btn);
        });
        echoBlock.appendChild(echoPills);
        scenarioRow.appendChild(echoBlock);
      }

      controls.appendChild(scenarioRow);
      card.appendChild(controls);

      // 3-column metrics strip
      const metrics = el('div', 'g4l-metrics');
      [data.m1, data.m2, data.m3].forEach((m) => {
        const cell = el('div', 'g4l-metric');
        cell.appendChild(el('div', 'g4l-metric-label', m.label));
        cell.appendChild(el('div', 'g4l-metric-val', m.val));
        cell.appendChild(el('div', 'g4l-metric-note', m.note));
        metrics.appendChild(cell);
      });
      card.appendChild(metrics);

      // Latency comparison bar
      const barSec = el('div', 'g4l-bar-section');
      const barHead = el('div', 'g4l-bar-head');
      barHead.appendChild(el('span', 'g4l-bar-title', data.barTitle));
      barHead.appendChild(el('span', 'g4l-bar-delta', data.barDelta));
      barSec.appendChild(barHead);

      const barsWrap = el('div', 'g4l-compare-bars');

      // Previous Gen bar
      const prevRow = el('div', 'g4l-bar-row');
      const prevMeta = el('div', 'g4l-bar-meta');
      prevMeta.appendChild(el('span', 'g4l-bar-name', data.prevLabel));
      prevMeta.appendChild(el('span', 'g4l-bar-num', data.prevValText));
      prevRow.appendChild(prevMeta);
      const prevTrack = el('div', 'g4l-bar-track');
      const prevFill = el('div', 'g4l-bar-fill g4l-bar-fill--prev');
      prevFill.style.width = `${data.prevPct}%`;
      prevTrack.appendChild(prevFill);
      prevRow.appendChild(prevTrack);
      barsWrap.appendChild(prevRow);

      // Gemini 4 bar
      const g4Row = el('div', 'g4l-bar-row');
      const g4Meta = el('div', 'g4l-bar-meta');
      g4Meta.appendChild(el('span', 'g4l-bar-name g4l-bar-name--strong', data.g4Label));
      g4Meta.appendChild(el('span', 'g4l-bar-num g4l-bar-num--strong', data.g4ValText));
      g4Row.appendChild(g4Meta);
      const g4Track = el('div', 'g4l-bar-track');
      const g4Fill = el('div', 'g4l-bar-fill g4l-bar-fill--g4');
      g4Fill.style.width = `${data.g4Pct}%`;
      g4Track.appendChild(g4Fill);
      g4Row.appendChild(g4Track);
      barsWrap.appendChild(g4Row);

      barSec.appendChild(barsWrap);
      card.appendChild(barSec);

      // Turn-by-turn streaming trace
      const traceSec = el('div', 'g4l-trace-section');
      traceSec.appendChild(el('div', 'g4l-trace-label', t.labels.traceTitle));
      const traceList = el('div', 'g4l-trace-list');
      const steps =
        state.mode === 'live'
          ? t.traces.live(state.thinking, state.proactiveVideo)
          : t.traces.translate(state.langPair, state.echoReduction);
      steps.forEach((step) => {
        const row = el('div', 'g4l-trace-step');
        row.appendChild(el('span', 'g4l-trace-time', step.t));
        row.appendChild(el('span', 'g4l-trace-msg', step.msg));
        traceList.appendChild(row);
      });
      traceSec.appendChild(traceList);
      traceSec.appendChild(el('p', 'g4l-note', data.note));
      card.appendChild(traceSec);

      // Footer
      const foot = el('div', 'g4l-foot');
      foot.appendChild(el('span', 'g4l-foot-left', t.footerLeft));
      foot.appendChild(el('span', 'g4l-foot-right', t.footerRight));
      card.appendChild(foot);

      container.appendChild(card);
    }

    render();
  }

  function init() {
    const nodes = document.querySelectorAll('[data-g4l-demo]');
    nodes.forEach((node) => renderDemo(node));
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
