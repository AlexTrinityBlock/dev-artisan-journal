(function () {
  function initLowresEmbDemo() {
    var root = document.getElementById('lre-demo-root');
    if (!root || root.dataset.initialized === '1') return;
    root.dataset.initialized = '1';

    var lang = (root.getAttribute('data-lang') || 'en').toLowerCase();
    if (lang !== 'en' && lang !== 'zh-hant' && lang !== 'zh-hans') {
      lang = 'en';
    }

    var I18N = {
      en: {
        eyebrow: 'INTERACTIVE ARCHITECTURE LAB',
        title: 'Low-Resource Embedding Budget & Mechanism Simulator',
        subtitle: 'Model RAM budgets across 8 CPU/edge embedding stacks and inspect how Hashing, LSA, Static Tables, and Hybrid RRF rank real queries.',
        tabBudget: 'Host Budget & Stack Simulator',
        tabMech: 'Mechanism Playground',
        hostRamLabel: 'Host RAM Budget',
        chunksLabel: 'Corpus Chunks',
        langLabel: 'Workload Language',
        langEn: 'English',
        langMulti: 'Multilingual (CJK + EU)',
        quantLabel: 'Vector Quantization',
        quantFp32: 'FP32 (4 B/dim)',
        quantInt8: 'INT8 (1 B/dim)',
        quantBin: 'Binary (0.125 B/dim)',
        kpiBestFit: 'Best Fitting Recall',
        kpiModelsFit: 'Stacks Within Budget',
        kpiIndexFootprint: 'Index Footprint (384d)',
        kpiSafeCeiling: 'Safe Working Ceiling (85%)',
        colModel: 'Model / Stack',
        colParams: 'Active Params',
        colModelRss: 'Model + Runtime',
        colIndexRam: 'Index RAM',
        colTotalRam: 'Total RAM',
        colScore: 'Verified Benchmark',
        colStatus: 'Host Status',
        statusFits: 'FITS',
        statusTight: 'TIGHT',
        statusOom: 'OOM RISK',
        noteEnOnly: 'EN-only',
        budgetLegend: 'Safe ceiling = 85% of host RAM (reserves headroom for OS + SQLite page cache). Index RAM = chunks × dims × bytes/dim.',
        queryLabel: 'SELECT TEST QUERY',
        q1Title: 'Exact Error Code: ERR_OOM_137',
        q2Title: 'Multilingual / CJK: 省記憶體 向量檢索',
        q3Title: 'OOV Paraphrase: prevent container killed by kernel',
        mechTraceTitle: 'STEP-BY-STEP MECHANISM TRACE',
        mechRankTitle: 'CANDIDATE RANKING & SCORE BREAKDOWN',
        mHash: 'HashingVectorizer (Signed MurmurHash3)',
        mLsa: 'LSA (TF-IDF + TruncatedSVD 256d)',
        mStatic: 'Static Token Table (256d Mean Pool)',
        mHybrid: 'Hybrid (SQLite FTS5 + INT8 Vector RRF)',
        winnerTag: 'TOP-1',
        rankHdr: 'Rank',
        docHdr: 'Candidate Chunk',
        scoreHdr: 'Score'
      },
      'zh-hant': {
        eyebrow: '互動式架構實驗室',
        title: '低資源 Embedding 記憶體預算與檢索機制模擬器',
        subtitle: '即時試算 8 種 CPU／邊緣端方案的模型與索引記憶體佔用，並對比 Hashing、LSA、靜態詞表與混合 RRF 的真實排序差異。',
        tabBudget: '主機預算與技術棧模擬',
        tabMech: '檢索機制逐步拆解',
        hostRamLabel: '主機記憶體上限',
        chunksLabel: '語料切片數量 (Chunks)',
        langLabel: '語料語言',
        langEn: '純英文 (English)',
        langMulti: '多語言 (含中日韓)',
        quantLabel: '向量量化格式',
        quantFp32: 'FP32 (4 B/維)',
        quantInt8: 'INT8 (1 B/維)',
        quantBin: 'Binary (0.125 B/維)',
        kpiBestFit: '預算內最佳檢索品質',
        kpiModelsFit: '可安全部署方案數',
        kpiIndexFootprint: '索引佔用估算 (384維)',
        kpiSafeCeiling: '安全可用上限 (85%)',
        colModel: '模型／技術棧',
        colParams: '活躍參數量',
        colModelRss: '模型 + 執行期',
        colIndexRam: '向量索引',
        colTotalRam: '總記憶體',
        colScore: '實測基準分數',
        colStatus: '主機狀態',
        statusFits: '可運行',
        statusTight: '偏緊',
        statusOom: 'OOM 風險',
        noteEnOnly: '僅英文',
        budgetLegend: '安全上限為主機 RAM 的 85%（預留作業系統與 SQLite 快取空間）。索引 RAM = 切片數 × 維度 × 每維位元組。',
        queryLabel: '選擇測試查詢',
        q1Title: '精確錯誤碼：ERR_OOM_137',
        q2Title: '跨語言／中文查詢：省記憶體 向量檢索',
        q3Title: '詞彙外同義改寫：prevent container killed by kernel',
        mechTraceTitle: '檢索機制逐步執行追蹤',
        mechRankTitle: '候選文件排序與分數明細',
        mHash: 'HashingVectorizer（有號雜湊分桶）',
        mLsa: 'LSA（TF-IDF + 256維 SVD 降維）',
        mStatic: '靜態詞表（256維 O(1) 查表平均）',
        mHybrid: '混合檢索（SQLite FTS5 + INT8 向量 RRF）',
        winnerTag: '第一名',
        rankHdr: '名次',
        docHdr: '候選文本切片',
        scoreHdr: '分數'
      },
      'zh-hans': {
        eyebrow: '交互式架构实验室',
        title: '低资源 Embedding 内存预算与检索机制模拟器',
        subtitle: '实时试算 8 种 CPU／边缘端方案的模型与索引内存占用，并对比 Hashing、LSA、静态词表与混合 RRF 的真实排序差异。',
        tabBudget: '主机预算与技术栈模拟',
        tabMech: '检索机制逐步拆解',
        hostRamLabel: '主机内存上限',
        chunksLabel: '语料切片数量 (Chunks)',
        langLabel: '语料语言',
        langEn: '纯英文 (English)',
        langMulti: '多语言 (含中日韩)',
        quantLabel: '向量量化格式',
        quantFp32: 'FP32 (4 B/维)',
        quantInt8: 'INT8 (1 B/维)',
        quantBin: 'Binary (0.125 B/维)',
        kpiBestFit: '预算内最佳检索质量',
        kpiModelsFit: '可安全部署方案数',
        kpiIndexFootprint: '索引占用估算 (384维)',
        kpiSafeCeiling: '安全可用上限 (85%)',
        colModel: '模型／技术栈',
        colParams: '活跃参数量',
        colModelRss: '模型 + 运行期',
        colIndexRam: '向量索引',
        colTotalRam: '总内存',
        colScore: '实测基准分数',
        colStatus: '主机状态',
        statusFits: '可运行',
        statusTight: '偏紧',
        statusOom: 'OOM 风险',
        noteEnOnly: '仅英文',
        budgetLegend: '安全上限为主机 RAM 的 85%（预留操作系统与 SQLite 缓存空间）。索引 RAM = 切片数 × 维度 × 每维字节。',
        queryLabel: '选择测试查询',
        q1Title: '精确错误码：ERR_OOM_137',
        q2Title: '跨语言／中文查询：省記憶體 向量檢索',
        q3Title: '词汇外同义改写：prevent container killed by kernel',
        mechTraceTitle: '检索机制逐步执行追踪',
        mechRankTitle: '候选文档排序与分数明细',
        mHash: 'HashingVectorizer（有号哈希分桶）',
        mLsa: 'LSA（TF-IDF + 256维 SVD 降维）',
        mStatic: '静态词表（256维 O(1) 查表平均）',
        mHybrid: '混合检索（SQLite FTS5 + INT8 向量 RRF）',
        winnerTag: '第一名',
        rankHdr: '名次',
        docHdr: '候选文本切片',
        scoreHdr: '分数'
      }
    };

    var t = I18N[lang];

    var STACKS = [
      {
        id: 'hash',
        name: 'HashingVectorizer (2^18)',
        activeParams: '0',
        modelMb: 2,
        runtimeMb: 18,
        dims: 256,
        isSparseOrFixed: true,
        fixedIndexMbPer100k: 12,
        multilingual: true,
        scoreEn: 'BEIR ~31.0 (lexical)',
        scoreMulti: 'Lexical exact-match',
        rankScore: 31.0
      },
      {
        id: 'lsa',
        name: 'LSA (TF-IDF + SVD 256d)',
        activeParams: '0 (SVD)',
        modelMb: 24,
        runtimeMb: 28,
        dims: 256,
        multilingual: true,
        scoreEn: 'BEIR ~38.5 (domain-fit)',
        scoreMulti: 'Domain-fit ~36.0',
        rankScore: 38.5
      },
      {
        id: 'blink',
        name: 'blink-multilingual-64M',
        activeParams: '0 (table)',
        modelMb: 68,
        runtimeMb: 34,
        dims: 256,
        multilingual: true,
        scoreEn: 'NanoBEIR-en 47.6',
        scoreMulti: 'MMTEB Ret 47.5 / Mean 51.6',
        rankScore: 47.5
      },
      {
        id: 'bekko-static',
        name: 'bekko-static-v1 (INT8 512d)',
        activeParams: '0 (table)',
        modelMb: 103,
        runtimeMb: 36,
        dims: 512,
        multilingual: true,
        scoreEn: 'NanoBEIR-en 52.8',
        scoreMulti: 'MMTEB Ret 49.1 / MNano 42.9',
        rankScore: 49.1
      },
      {
        id: 'bekko-a8m',
        name: 'bekko-embedding-v1-a8m',
        activeParams: '7.7M',
        modelMb: 142,
        runtimeMb: 52,
        dims: 384,
        multilingual: true,
        scoreEn: 'NanoBEIR-en 60.3',
        scoreMulti: 'MMTEB Ret 56.2 / Mean 56.7',
        rankScore: 56.2
      },
      {
        id: 'mdbr-leaf',
        name: 'mdbr-leaf-ir (INT8)',
        activeParams: '23.0M',
        modelMb: 34,
        runtimeMb: 58,
        dims: 768,
        multilingual: false,
        scoreEn: 'BEIR 53.55 (asym 54.03)',
        scoreMulti: 'EN-only (N/A multi)',
        rankScore: 53.55
      },
      {
        id: 'bekko-a25m',
        name: 'bekko-embedding-v1-a25m',
        activeParams: '24.9M',
        modelMb: 190,
        runtimeMb: 64,
        dims: 384,
        multilingual: true,
        scoreEn: 'MMTEB Ret 57.5',
        scoreMulti: 'MMTEB Ret 57.5 / Mean 58.3',
        rankScore: 57.5
      },
      {
        id: 'embgemma-q4',
        name: 'embeddinggemma-300m (Q4)',
        activeParams: '106.3M',
        modelMb: 215,
        runtimeMb: 125,
        dims: 768,
        multilingual: true,
        scoreEn: 'MMTEB Ret 62.5',
        scoreMulti: 'MMTEB Ret 62.5 / Mean 61.2',
        rankScore: 62.5
      }
    ];

    var QUERIES = {
      q1: {
        query: 'ERR_OOM_137',
        docs: [
          { id: 'D1', text: '[runbook] Exit code 137 (ERR_OOM_137): cgroup memory.max exceeded during index build.' },
          { id: 'D2', text: '[guide] Reducing container memory footprint with INT8 quantization and mmap.' },
          { id: 'D3', text: '[faq] HTTP 502 Bad Gateway troubleshooting for upstream reverse proxies.' }
        ],
        traces: {
          hash: {
            en: 'MurmurHash3("err_oom_137") -> bucket #194821 (+1.0). Exact string match hits D1 with zero ambiguity; D2/D3 share no token.',
            'zh-hant': 'MurmurHash3("err_oom_137") -> 分桶 #194821 (+1.0)。精確字串直接命中 D1；D2 與 D3 無共同 Token。',
            'zh-hans': 'MurmurHash3("err_oom_137") -> 分桶 #194821 (+1.0)。精确字符串直接命中 D1；D2 与 D3 无共同 Token。',
            scores: [
              { doc: 'D1', val: 0.89, win: true },
              { doc: 'D2', val: 0.04, win: false },
              { doc: 'D3', val: 0.00, win: false }
            ]
          },
          lsa: {
            en: 'If "ERR_OOM_137" was unseen during SVD fit, TF-IDF drops it as OOV -> near-zero SVD projection; falls back to generic context.',
            'zh-hant': '若訓練 SVD 時未出現 "ERR_OOM_137"，TF-IDF 會將其視為 OOV 丟棄，投影向量趨近於零。',
            'zh-hans': '若训练 SVD 时未出现 "ERR_OOM_137"，TF-IDF 会将其视为 OOV 丢弃，投影向量趋近于零。',
            scores: [
              { doc: 'D1', val: 0.12, win: false },
              { doc: 'D2', val: 0.18, win: true },
              { doc: 'D3', val: 0.05, win: false }
            ]
          },
          static: {
            en: 'Subword tokenizer splits into ["err", "_", "oom", "_", "137"]. Mean-pooling dilutes rare code with common punctuation tokens.',
            'zh-hant': 'Subword 切分為 ["err", "_", "oom", "_", "137"]，平均池化後稀有錯誤碼訊號被高頻符號稀釋。',
            'zh-hans': 'Subword 切分为 ["err", "_", "oom", "_", "137"]，平均池化后稀有错误码信号被高频符号稀释。',
            scores: [
              { doc: 'D1', val: 0.51, win: true },
              { doc: 'D2', val: 0.44, win: false },
              { doc: 'D3', val: 0.19, win: false }
            ]
          },
          hybrid: {
            en: 'FTS5 BM25 ranks D1 #1 (exact code), INT8 vector ranks D1 #1 & D2 #2. RRF(k=60): 1/(61)+1/(61) = 0.0328 -> crisp #1.',
            'zh-hant': 'FTS5 BM25 將 D1 排第一，INT8 向量亦將 D1 排第一。RRF(k=60) 融合分數 0.0328 穩居首位。',
            'zh-hans': 'FTS5 BM25 将 D1 排第一，INT8 向量亦将 D1 排第一。RRF(k=60) 融合分数 0.0328 稳居首位。',
            scores: [
              { doc: 'D1', val: 0.0328, win: true },
              { doc: 'D2', val: 0.0161, win: false },
              { doc: 'D3', val: 0.0080, win: false }
            ]
          }
        }
      },
      q2: {
        query: '省記憶體 向量檢索',
        docs: [
          { id: 'D1', text: '[guide] Low-memory vector search on CPU using INT8 quantization and Matryoshka truncation.' },
          { id: 'D2', text: '[notes] 記憶體配置與垃圾回收調校 (Memory allocation and GC tuning).' },
          { id: 'D3', text: '[api] Full-text search syntax for SQLite FTS5 trigram tokenizer.' }
        ],
        traces: {
          hash: {
            en: 'Character/word hashing has zero cross-lingual alignment: CJK tokens hash to completely disjoint buckets from English "low-memory vector".',
            'zh-hant': '雜湊沒有跨語言對齊能力：中文 Token 與英文 "low-memory vector" 雜湊到完全不相交的分桶。',
            'zh-hans': '哈希没有跨语言对齐能力：中文 Token 与英文 "low-memory vector" 哈希到完全不相交的分桶。',
            scores: [
              { doc: 'D2', val: 0.42, win: true },
              { doc: 'D1', val: 0.00, win: false },
              { doc: 'D3', val: 0.00, win: false }
            ]
          },
          lsa: {
            en: 'Monolingual TF-IDF + SVD only bridges languages if trained on parallel bilingual pairs; otherwise D2 wins on surface CJK overlap.',
            'zh-hant': '單語 TF-IDF + SVD 無法跨語言對齊，僅因 D2 出現「記憶體」字面重疊而誤判為最相關。',
            'zh-hans': '单语 TF-IDF + SVD 无法跨语言对齐，仅因 D2 出现“記憶體”字面重叠而误判为最相关。',
            scores: [
              { doc: 'D2', val: 0.48, win: true },
              { doc: 'D1', val: 0.07, win: false },
              { doc: 'D3', val: 0.04, win: false }
            ]
          },
          static: {
            en: 'Multilingual distilled table (blink-64M / bekko-static) aligns CJK & EN subwords into shared 256d space -> D1 ranks #1.',
            'zh-hant': '多語言蒸餾詞表（blink-64M / bekko-static）將中英文子詞對齊至同一 256 維空間，準確選出 D1。',
            'zh-hans': '多语言蒸馏词表（blink-64M / bekko-static）将中英文子词对齐至同一 256 维空间，准确选出 D1。',
            scores: [
              { doc: 'D1', val: 0.69, win: true },
              { doc: 'D2', val: 0.41, win: false },
              { doc: 'D3', val: 0.28, win: false }
            ]
          },
          hybrid: {
            en: 'FTS5 misses cross-lingual D1, but multilingual INT8 vector places D1 at rank #1. RRF surfaces D1 #1 while keeping D2 as #2.',
            'zh-hant': 'FTS5 雖漏掉英文 D1，但多語言 INT8 向量將 D1 排第一，RRF 融合後仍正確將 D1 推至首位。',
            'zh-hans': 'FTS5 虽漏掉英文 D1，但多语言 INT8 向量将 D1 排第一，RRF 融合后仍正确将 D1 推至首位。',
            scores: [
              { doc: 'D1', val: 0.0246, win: true },
              { doc: 'D2', val: 0.0218, win: false },
              { doc: 'D3', val: 0.0109, win: false }
            ]
          }
        }
      },
      q3: {
        query: 'prevent container killed by kernel',
        docs: [
          { id: 'D1', text: '[runbook] Exit code 137 (ERR_OOM_137): cgroup memory.max exceeded during index build.' },
          { id: 'D2', text: '[ops] Docker container restart policies and systemd unit configuration.' },
          { id: 'D3', text: '[kernel] Linux cgroup v2 OOM killer thresholds for Python worker processes.' }
        ],
        traces: {
          hash: {
            en: 'No word overlap with D1 ("cgroup memory.max"). Matches "container" in D2 and "kernel" in D3; misses semantic OOM link to D1.',
            'zh-hant': '與 D1 無任何字面重疊，僅命中 D2 的 "container" 與 D3 的 "kernel"，完全漏掉核心排障文件 D1。',
            'zh-hans': '与 D1 无任何字面重叠，仅命中 D2 的 "container" 与 D3 的 "kernel"，完全漏掉核心排障文档 D1。',
            scores: [
              { doc: 'D2', val: 0.31, win: true },
              { doc: 'D3', val: 0.29, win: false },
              { doc: 'D1', val: 0.00, win: false }
            ]
          },
          lsa: {
            en: 'SVD captures mild co-occurrence between "kernel", "OOM", and "cgroup" if corpus is large, lifting D3 above D2.',
            'zh-hant': '若語料夠大，SVD 能捕捉 "kernel" 與 "OOM/cgroup" 的共現關係，將 D3 排在 D2 之前。',
            'zh-hans': '若语料够大，SVD 能捕捉 "kernel" 与 "OOM/cgroup" 的共现关系，将 D3 排在 D2 之前。',
            scores: [
              { doc: 'D3', val: 0.54, win: true },
              { doc: 'D1', val: 0.36, win: false },
              { doc: 'D2', val: 0.27, win: false }
            ]
          },
          static: {
            en: 'Distilled token embeddings map "killed" + "kernel" close to "OOM" + "cgroup", ranking D3 #1 and D1 #2.',
            'zh-hant': '蒸餾詞向量將 "killed" + "kernel" 映射至接近 "OOM" + "cgroup"，D3 排第一、D1 緊隨其後。',
            'zh-hans': '蒸馏词向量将 "killed" + "kernel" 映射至接近 "OOM" + "cgroup"，D3 排第一、D1 紧随其后。',
            scores: [
              { doc: 'D3', val: 0.72, win: true },
              { doc: 'D1', val: 0.64, win: false },
              { doc: 'D2', val: 0.45, win: false }
            ]
          },
          hybrid: {
            en: 'FTS5 hits D3 ("kernel"), dense vector scores D3 #1 & D1 #2. RRF boosts D3 as #1 with D1 cleanly surfaced at #2.',
            'zh-hant': 'FTS5 命中 D3（kernel），稠密向量亦將 D3 排第一、D1 排第二，RRF 穩定輸出 D3 → D1。',
            'zh-hans': 'FTS5 命中 D3（kernel），稠密向量亦将 D3 排第一、D1 排第二，RRF 稳定输出 D3 → D1。',
            scores: [
              { doc: 'D3', val: 0.0328, win: true },
              { doc: 'D1', val: 0.0243, win: false },
              { doc: 'D2', val: 0.0215, win: false }
            ]
          }
        }
      }
    };

    var state = {
      tab: 'budget',
      hostRamMb: 512,
      chunks: 100000,
      workloadLang: 'multi',
      quant: 'int8',
      queryId: 'q1'
    };

    function bytesPerDim(q) {
      if (q === 'fp32') return 4;
      if (q === 'int8') return 1;
      return 0.125;
    }

    function fmtMb(val) {
      if (val < 1) return val.toFixed(1) + ' MB';
      if (val >= 1024) return (val / 1024).toFixed(2) + ' GB';
      return Math.round(val) + ' MB';
    }

    function computeRow(s) {
      var bpd = bytesPerDim(state.quant);
      var indexMb = s.isSparseOrFixed
        ? (state.chunks / 100000) * s.fixedIndexMbPer100k
        : (state.chunks * s.dims * bpd) / (1024 * 1024);
      var baseMb = s.modelMb + s.runtimeMb;
      var totalMb = baseMb + indexMb;
      var safeCeiling = state.hostRamMb * 0.85;
      var status = 'fits';
      if (totalMb > state.hostRamMb) {
        status = 'oom';
      } else if (totalMb > safeCeiling) {
        status = 'tight';
      }
      var langCompat = state.workloadLang === 'en' || s.multilingual;
      return {
        stack: s,
        baseMb: baseMb,
        indexMb: indexMb,
        totalMb: totalMb,
        status: status,
        langCompat: langCompat
      };
    }

    function renderBudgetTab() {
      var rows = STACKS.map(computeRow);
      var safeCeiling = state.hostRamMb * 0.85;
      var fitting = rows.filter(function (r) { return r.status !== 'oom' && r.langCompat; });
      var bestFit = fitting.reduce(function (best, r) {
        return !best || r.stack.rankScore > best.stack.rankScore ? r : best;
      }, null);

      var bpd = bytesPerDim(state.quant);
      var sample384Mb = (state.chunks * 384 * bpd) / (1024 * 1024);

      var hostBtns = [256, 512, 1024, 2048].map(function (mb) {
        var lbl = mb >= 1024 ? (mb / 1024) + ' GB' : mb + ' MB';
        return '<button type="button" class="lre-seg-btn' + (state.hostRamMb === mb ? ' is-active' : '') + '" data-host="' + mb + '">' + lbl + '</button>';
      }).join('');

      var chunkBtns = [
        [10000, '10k'],
        [100000, '100k'],
        [500000, '500k'],
        [1000000, '1M']
      ].map(function (c) {
        return '<button type="button" class="lre-seg-btn' + (state.chunks === c[0] ? ' is-active' : '') + '" data-chunks="' + c[0] + '">' + c[1] + '</button>';
      }).join('');

      var langBtns = [
        ['en', t.langEn],
        ['multi', t.langMulti]
      ].map(function (l) {
        return '<button type="button" class="lre-seg-btn' + (state.workloadLang === l[0] ? ' is-active' : '') + '" data-wlang="' + l[0] + '">' + l[1] + '</button>';
      }).join('');

      var quantBtns = [
        ['fp32', t.quantFp32],
        ['int8', t.quantInt8],
        ['binary', t.quantBin]
      ].map(function (q) {
        return '<button type="button" class="lre-seg-btn' + (state.quant === q[0] ? ' is-active' : '') + '" data-quant="' + q[0] + '">' + q[1] + '</button>';
      }).join('');

      var rowsHtml = rows.map(function (r) {
        var s = r.stack;
        var statusCls = r.status === 'oom' ? 'is-oom' : (r.status === 'tight' ? 'is-tight' : 'is-fits');
        var statusText = r.status === 'oom' ? t.statusOom : (r.status === 'tight' ? t.statusTight : t.statusFits);
        var scoreText = state.workloadLang === 'en' ? s.scoreEn : s.scoreMulti;
        var pct = Math.min(100, Math.round((r.totalMb / state.hostRamMb) * 100));
        var enBadge = (!s.multilingual && state.workloadLang === 'multi') ? ' <span class="lre-mini-tag">' + t.noteEnOnly + '</span>' : '';
        return '<div class="lre-tr' + (r.status === 'oom' ? ' is-row-oom' : '') + '">' +
          '<div class="lre-td-name"><code>' + s.name + '</code>' + enBadge + '</div>' +
          '<div class="lre-td-mono">' + s.activeParams + '</div>' +
          '<div class="lre-td-mono">' + fmtMb(r.baseMb) + '</div>' +
          '<div class="lre-td-mono">' + fmtMb(r.indexMb) + '</div>' +
          '<div class="lre-td-total"><span class="lre-td-mono">' + fmtMb(r.totalMb) + '</span><div class="lre-bar-track"><div class="lre-bar-fill ' + statusCls + '" style="width:' + pct + '%"></div></div></div>' +
          '<div class="lre-td-score">' + scoreText + '</div>' +
          '<div><span class="lre-badge ' + statusCls + '">' + statusText + '</span></div>' +
        '</div>';
      }).join('');

      return '<div class="lre-controls">' +
        '<div class="lre-ctrl-group"><div class="lre-ctrl-label">' + t.hostRamLabel + '</div><div class="lre-seg">' + hostBtns + '</div></div>' +
        '<div class="lre-ctrl-group"><div class="lre-ctrl-label">' + t.chunksLabel + '</div><div class="lre-seg">' + chunkBtns + '</div></div>' +
        '<div class="lre-ctrl-group"><div class="lre-ctrl-label">' + t.langLabel + '</div><div class="lre-seg">' + langBtns + '</div></div>' +
        '<div class="lre-ctrl-group"><div class="lre-ctrl-label">' + t.quantLabel + '</div><div class="lre-seg">' + quantBtns + '</div></div>' +
      '</div>' +
      '<div class="lre-kpis">' +
        '<div class="lre-kpi is-high"><div class="lre-kpi-label">' + t.kpiBestFit + '</div><div class="lre-kpi-val">' + (bestFit ? bestFit.stack.name : '—') + '</div></div>' +
        '<div class="lre-kpi"><div class="lre-kpi-label">' + t.kpiModelsFit + '</div><div class="lre-kpi-val">' + fitting.length + ' / ' + rows.length + '</div></div>' +
        '<div class="lre-kpi"><div class="lre-kpi-label">' + t.kpiIndexFootprint + '</div><div class="lre-kpi-val">' + fmtMb(sample384Mb) + '</div></div>' +
        '<div class="lre-kpi"><div class="lre-kpi-label">' + t.kpiSafeCeiling + '</div><div class="lre-kpi-val">' + fmtMb(safeCeiling) + '</div></div>' +
      '</div>' +
      '<div class="lre-table">' +
        '<div class="lre-tr lre-th">' +
          '<div>' + t.colModel + '</div>' +
          '<div>' + t.colParams + '</div>' +
          '<div>' + t.colModelRss + '</div>' +
          '<div>' + t.colIndexRam + '</div>' +
          '<div>' + t.colTotalRam + '</div>' +
          '<div>' + t.colScore + '</div>' +
          '<div>' + t.colStatus + '</div>' +
        '</div>' +
        rowsHtml +
      '</div>' +
      '<div class="lre-footnote">' + t.budgetLegend + '</div>';
    }

    function renderMechTab() {
      var q = QUERIES[state.queryId];
      var qBtns = [
        ['q1', t.q1Title],
        ['q2', t.q2Title],
        ['q3', t.q3Title]
      ].map(function (item) {
        return '<button type="button" class="lre-pill' + (state.queryId === item[0] ? ' is-active' : '') + '" data-qid="' + item[0] + '">' + item[1] + '</button>';
      }).join('');

      var docsHtml = q.docs.map(function (d) {
        return '<div class="lre-doc-chip"><span class="lre-doc-id">' + d.id + '</span><span class="lre-doc-txt">' + d.text + '</span></div>';
      }).join('');

      var mechKeys = [
        ['hash', t.mHash],
        ['lsa', t.mLsa],
        ['static', t.mStatic],
        ['hybrid', t.mHybrid]
      ];

      var cardsHtml = mechKeys.map(function (mk) {
        var key = mk[0];
        var label = mk[1];
        var tr = q.traces[key];
        var maxScore = tr.scores.reduce(function (m, s) { return Math.max(m, s.val); }, 0.0001);
        var ranksHtml = tr.scores.map(function (sc, idx) {
          var w = Math.max(4, Math.round((sc.val / maxScore) * 100));
          return '<div class="lre-rank-row' + (sc.win ? ' is-winner' : '') + '">' +
            '<span class="lre-rank-pos">#' + (idx + 1) + '</span>' +
            '<span class="lre-rank-doc">' + sc.doc + (sc.win ? ' <em class="lre-win-tag">' + t.winnerTag + '</em>' : '') + '</span>' +
            '<div class="lre-mini-track"><div class="lre-mini-fill" style="width:' + w + '%"></div></div>' +
            '<span class="lre-rank-val">' + sc.val.toFixed(key === 'hybrid' ? 4 : 2) + '</span>' +
          '</div>';
        }).join('');

        return '<div class="lre-mech-card">' +
          '<div class="lre-mech-head">' + label + '</div>' +
          '<p class="lre-mech-trace">' + tr[lang] + '</p>' +
          '<div class="lre-mech-ranks">' + ranksHtml + '</div>' +
        '</div>';
      }).join('');

      return '<div class="lre-presets"><span class="lre-presets-lbl">' + t.queryLabel + '</span><div class="lre-pill-row">' + qBtns + '</div></div>' +
        '<div class="lre-docs-box">' + docsHtml + '</div>' +
        '<div class="lre-mech-grid">' + cardsHtml + '</div>';
    }

    function render() {
      var body = state.tab === 'budget' ? renderBudgetTab() : renderMechTab();
      root.innerHTML = '<div class="lre-panel">' +
        '<div class="lre-head">' +
          '<div>' +
            '<div class="lre-eyebrow">' + t.eyebrow + '</div>' +
            '<h3 class="lre-title">' + t.title + '</h3>' +
            '<p class="lre-subtitle">' + t.subtitle + '</p>' +
          '</div>' +
          '<div class="lre-tabs">' +
            '<button type="button" class="lre-tab-btn' + (state.tab === 'budget' ? ' is-active' : '') + '" data-tab="budget">' + t.tabBudget + '</button>' +
            '<button type="button" class="lre-tab-btn' + (state.tab === 'mech' ? ' is-active' : '') + '" data-tab="mech">' + t.tabMech + '</button>' +
          '</div>' +
        '</div>' +
        body +
      '</div>';

      root.querySelectorAll('[data-tab]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.tab = btn.getAttribute('data-tab');
          render();
        });
      });
      root.querySelectorAll('[data-host]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.hostRamMb = Number(btn.getAttribute('data-host'));
          render();
        });
      });
      root.querySelectorAll('[data-chunks]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.chunks = Number(btn.getAttribute('data-chunks'));
          render();
        });
      });
      root.querySelectorAll('[data-wlang]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.workloadLang = btn.getAttribute('data-wlang');
          render();
        });
      });
      root.querySelectorAll('[data-quant]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.quant = btn.getAttribute('data-quant');
          render();
        });
      });
      root.querySelectorAll('[data-qid]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.queryId = btn.getAttribute('data-qid');
          render();
        });
      });
    }

    render();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initLowresEmbDemo);
  } else {
    initLowresEmbDemo();
  }
})();
