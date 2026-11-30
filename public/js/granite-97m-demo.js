(() => {
  'use strict';

  /* ── Verified Specifications from HF Repo & arXiv:2605.13521 ── */
  const MODELS = {
    int8: {
      sizeMB: 93.7,
      ramMB: 185,
      dim: 384,
      docsPerSec: 2534,
      mtebML: 60.3,
      activeM: 28.3,
      fit: { browser: 'ok', pi: 'ok', laptop: 'ok', gpu: 'ok' },
      file: 'onnx/model_quint8_avx2.onnx',
    },
    gguf: {
      sizeMB: 109.7,
      ramMB: 215,
      dim: 384,
      docsPerSec: 2534,
      mtebML: 60.3,
      activeM: 28.3,
      fit: { browser: 'mid', pi: 'ok', laptop: 'ok', gpu: 'ok' },
      file: 'granite-embedding-97m-multilingual-r2-Q8_0.gguf',
    },
    bf16: {
      sizeMB: 185.9,
      ramMB: 360,
      dim: 384,
      docsPerSec: 2534,
      mtebML: 60.3,
      activeM: 28.3,
      fit: { browser: 'no', pi: 'ok', laptop: 'ok', gpu: 'ok' },
      file: 'model.safetensors (BF16)',
    },
    fp32: {
      sizeMB: 371.9,
      ramMB: 620,
      dim: 384,
      docsPerSec: 2534,
      mtebML: 60.3,
      activeM: 28.3,
      fit: { browser: 'no', pi: 'mid', laptop: 'ok', gpu: 'ok' },
      file: 'onnx/model.onnx (FP32)',
    },
    m311: {
      sizeMB: 593.0,
      ramMB: 980,
      dim: 768,
      docsPerSec: 1828,
      mtebML: 65.2,
      activeM: 110.0,
      fit: { browser: 'no', pi: 'no', laptop: 'mid', gpu: 'ok' },
      file: 'granite-311m-r2 (BF16, 768-dim)',
    },
  };

  const DOC_STEPS = [10000, 50000, 100000, 250000, 500000, 1000000, 5000000, 10000000];

  const I18N = {
    en: {
      docsUnit: 'docs',
      h100Note: 'at 2,534 docs/s (H100, 512-tok)',
      h100Note311: 'at 1,828 docs/s (H100, 512-tok)',
      ramNote: (file) => `Weights: ${file}`,
      idxNote: (dim, prec) => `${dim}-dim × ${prec.toUpperCase()} raw vectors`,
      saveVs1536: (ratio) => `${ratio}× smaller than 1536-dim API vectors`,
      fitLabels: {
        browser: 'Browser / Edge WASM',
        pi: 'Raspberry Pi 5 / Edge CPU',
        laptop: 'Laptop CPU (No GPU)',
        gpu: 'Single GPU / vLLM Server',
      },
      analogies: {
        int8: 'At 93.7 MB (official INT8 ONNX/OpenVINO), the entire 200-language encoder weighs roughly the same as 20 smartphone photos — small enough to bundle into a desktop app, edge box, or offline CLI.',
        gguf: 'At 109.7 MB (Q8_0 GGUF), llama.cpp runs Granite 97M cleanly on any CPU laptop with zero Python dependencies and near-lossless retrieval fidelity.',
        bf16: 'At 185.9 MB (official BF16 SafeTensors), loading the model into PyTorch or vLLM takes under 400 MB of memory — leaving virtually your entire GPU free for the main LLM.',
        fp32: 'At 371.9 MB (official FP32 ONNX), you get full 32-bit float precision across CUDA, TensorRT, DirectML, and CPU runtimes with zero quantization drift.',
        m311: 'Granite 311M R2 jumps to ~593 MB (BF16) and 768-dim vectors: it gains +4.9 MTEB Multilingual points and adds Matryoshka truncation, at 2× the vector index RAM and 1.39× slower H100 throughput.',
      },
      barLabels: {
        current: 'Selected Granite Model',
        m311: '768-dim Index (311M / E5-base)',
        api1536: '1536-dim Index (OpenAI small)',
      },
      matchBadge: 'TOP MATCH',
      otherBadge: 'NON-MATCH',
      ctxCapped: 'Capped at 8,192 tokens',
      ctxAnalogy: {
        512: '512 tokens (~1 page): Classic R1 / MiniLM ceiling. Long PDFs must be chopped into blind fragments, dropping Granite 97M LongEmbed score to 39.1.',
        1024: '1,024 tokens (~2 pages): Captures a short wiki section, but multi-page contracts or source files still get cut off (+7.3 pts vs 512).',
        2048: '2,048 tokens (~4 pages): Fits an entire engineering RFC or medium code module in one pass (52.9 on LongEmbed).',
        4096: '4,096 tokens (~8 pages): Covers most technical docs and short research papers cleanly without chunk boundary loss (59.0).',
        8192: '8,192 tokens (~16 pages): Where gte-multilingual-base hits its hard ceiling (62.1), while Granite 97M (62.9) still has 4× runway left.',
        16384: '16,384 tokens (~32 pages): Full legal contracts, multi-file code diffs, or long transcripts encoded as one coherent vector (64.3).',
        32768: '32,768 tokens (~64 pages): Full 64× R2 context window! Granite 97M reaches 65.5 on LongEmbed — +31.2 points above R1 107M (34.3).',
      },
    },
    'zh-hant': {
      docsUnit: '份文件',
      h100Note: '單張 H100 實測 2,534 份/秒（512 tok）',
      h100Note311: '單張 H100 實測 1,828 份/秒（512 tok）',
      ramNote: (file) => `權重檔：${file}`,
      idxNote: (dim, prec) => `${dim} 維 × ${prec.toUpperCase()} 原始向量`,
      saveVs1536: (ratio) => `比 1536 維雲端向量省下 ${ratio}× 記憶體`,
      fitLabels: {
        browser: '瀏覽器 / Edge WASM',
        pi: 'Raspberry Pi 5 / 邊緣裝置',
        laptop: '一般筆電 CPU（免獨顯）',
        gpu: '單張 GPU / vLLM 服務',
      },
      analogies: {
        int8: '官方 INT8 ONNX/OpenVINO 權重僅 93.7 MB，大約等同 20 張手機高畫質照片——輕到可以直接塞進桌面軟體、離線 CLI 工具，甚至邊緣裝置裡跑 200+ 語言檢索。',
        gguf: '社群 Q8_0 GGUF 僅 109.7 MB，搭配 llama.cpp 就能在任何筆電 CPU 上免 Python 環境直接執行，幾乎不掉檢索精度。',
        bf16: '官方 BF16 SafeTensors 權重僅 185.9 MB，載入 PyTorch 或 vLLM 佔用不到 400 MB 記憶體，幾乎把整張顯示卡的 VRAM 都留給主生成模型。',
        fp32: '官方 FP32 ONNX 權重為 371.9 MB，可在 CUDA、TensorRT、DirectML 與 CPU 環境提供零量化誤差的完整 32 位元精度。',
        m311: '對照組 Granite 311M R2（BF16 約 593 MB、768 維）：多語言 MTEB 高出 4.9 分並支援 Matryoshka 動態降維，但原始向量庫體積多 2 倍、H100 吞吐量慢 1.39 倍。',
      },
      barLabels: {
        current: '目前選擇的 Granite 模型',
        m311: '768 維向量庫（311M / E5-base）',
        api1536: '1536 維向量庫（OpenAI small）',
      },
      matchBadge: '跨語最高命中',
      otherBadge: '非目標段落',
      ctxCapped: '上限卡在 8,192 tokens',
      ctxAnalogy: {
        512: '512 tokens（約 1 頁）：舊世代 R1 與 MiniLM 的天花板。長 PDF 被迫硬切碎塊，Granite 97M 在 LongEmbed 僅得 39.1 分。',
        1024: '1,024 tokens（約 2 頁）：能讀完一小節維基條目，但多頁合約或完整程式碼仍會被截斷（比 512 提高 +7.3 分）。',
        2048: '2,048 tokens（約 4 頁）：一次吞下整份工程 RFC 或中型程式模組，LongEmbed 躍升至 52.9 分。',
        4096: '4,096 tokens（約 8 頁）：涵蓋多數技術規格書與短論文，避免切塊斷章取義（59.0 分）。',
        8192: '8,192 tokens（約 16 頁）：競品 gte-multilingual-base 到此撞牆（62.1），而 Granite 97M（62.9）後面還有 4 倍空間。',
        16384: '16,384 tokens（約 32 頁）：整份合約、多檔程式碼 Diff 或長訪談逐字稿可直接壓成單一語意向量（64.3 分）。',
        32768: '32,768 tokens（約 64 頁）：R2 完整 64 倍長文本上限！Granite 97M 拿下 65.5 分，比上一代 107M（34.3）暴漲 +31.2 分。',
      },
    },
    'zh-hans': {
      docsUnit: '篇文档',
      h100Note: '单卡 H100 实测 2,534 篇/秒（512 tok）',
      h100Note311: '单卡 H100 实测 1,828 篇/秒（512 tok）',
      ramNote: (file) => `权重文件：${file}`,
      idxNote: (dim, prec) => `${dim} 维 × ${prec.toUpperCase()} 原始向量`,
      saveVs1536: (ratio) => `比 1536 维云端向量省下 ${ratio}× 内存`,
      fitLabels: {
        browser: '浏览器 / Edge WASM',
        pi: '树莓派 5 / 边缘设备',
        laptop: '普通笔记本 CPU（免独显）',
        gpu: '单卡 GPU / vLLM 服务',
      },
      analogies: {
        int8: '官方 INT8 ONNX/OpenVINO 权重仅 93.7 MB，大约相当于 20 张手机高清照片——轻到可以直接打包进桌面应用、离线 CLI 工具，甚至边缘设备里跑 200+ 语言检索。',
        gguf: '社区 Q8_0 GGUF 仅 109.7 MB，配合 llama.cpp 即可在任意笔记本 CPU 上无 Python 依赖直接运行，几乎不损失检索精度。',
        bf16: '官方 BF16 SafeTensors 权重仅 185.9 MB，加载到 PyTorch 或 vLLM 占用不到 400 MB 显存/内存，几乎把整张显卡都留给主生成模型。',
        fp32: '官方 FP32 ONNX 权重为 371.9 MB，可在 CUDA、TensorRT、DirectML 与 CPU 环境下提供零量化误差的完整 32 位精度。',
        m311: '对照组 Granite 311M R2（BF16 约 593 MB、768 维）：多语言 MTEB 高出 4.9 分并支持 Matryoshka 动态降维，但原始向量库体积多 2 倍、H100 吞吐慢 1.39 倍。',
      },
      barLabels: {
        current: '当前选择的 Granite 模型',
        m311: '768 维向量库（311M / E5-base）',
        api1536: '1536 维向量库（OpenAI small）',
      },
      matchBadge: '跨语最高命中',
      otherBadge: '非目标段落',
      ctxCapped: '上限止步 8,192 tokens',
      ctxAnalogy: {
        512: '512 tokens（约 1 页）：上一代 R1 与 MiniLM 的上限。长 PDF 被迫硬切碎片，Granite 97M 在 LongEmbed 仅得 39.1 分。',
        1024: '1,024 tokens（约 2 页）：能覆盖一小节百科条目，但多页合同或完整代码文件依然会被截断（相比 512 提升 +7.3 分）。',
        2048: '2,048 tokens（约 4 页）：一次编码整份工程 RFC 或中型代码模块，LongEmbed 跃升至 52.9 分。',
        4096: '4,096 tokens（约 8 页）：覆盖多数技术文档与短论文，减少切片断章取义（59.0 分）。',
        8192: '8,192 tokens（约 16 页）：竞品 gte-multilingual-base 到此见顶（62.1），而 Granite 97M（62.9）后面还有 4 倍余量。',
        16384: '16,384 tokens（约 32 页）：完整合同、多文件代码 Diff 或长访谈纪要可直接编码为单一语义向量（64.3 分）。',
        32768: '32,768 tokens（约 64 页）：R2 完整 64 倍长上下文上限！Granite 97M 拿到 65.5 分，比上一代 107M（34.3）暴涨 +31.2 分。',
      },
    },
  };

  /* ── Official Model-Card Cross-Lingual Matrix (Exact IBM Output) ── */
  const CROSS_QUERIES = [
    {
      id: 0,
      lang: 'EN',
      text: 'What is the tallest mountain in Japan?',
      scores: [0.8869, 0.6658, 0.7213],
      matchIdx: 0,
    },
    {
      id: 1,
      lang: 'DE',
      text: 'Wer hat das Lied Achy Breaky Heart geschrieben?',
      scores: [0.6792, 0.9577, 0.6420],
      matchIdx: 1,
    },
    {
      id: 2,
      lang: 'JA',
      text: 'ドイツの首都はどこですか？',
      scores: [0.7534, 0.6771, 0.9112],
      matchIdx: 2,
    },
  ];

  const CROSS_PASSAGES = [
    {
      lang: 'JA PASSAGE',
      text: '富士山は、静岡県と山梨県にまたがる活火山で、標高3776.12 mで日本最高峰の独立峰である。',
    },
    {
      lang: 'EN PASSAGE',
      text: "Achy Breaky Heart is a country song written by Don Von Tress. Originally titled Don't Tell My Heart and performed by The Marcy Brothers in 1991.",
    },
    {
      lang: 'DE PASSAGE',
      text: 'Berlin ist die Hauptstadt und ein Land der Bundesrepublik Deutschland. Die Stadt ist mit rund 3,7 Millionen Einwohnern die bevölkerungsreichste Kommune Deutschlands.',
    },
  ];

  /* ── Verified arXiv:2605.13521 Table 14 LongEmbed Curve ── */
  const CTX_STEPS = [512, 1024, 2048, 4096, 8192, 16384, 32768];
  const CTX_DATA = {
    g97: [39.1, 46.4, 52.9, 59.0, 62.9, 64.3, 65.5],
    g311: [40.3, 47.7, 54.1, 61.3, 67.1, 70.7, 71.7],
    gte: [38.2, 43.6, 49.7, 59.1, 62.1, null, null],
  };

  function fmtBytes(bytes) {
    if (bytes >= 1024 ** 3) return (bytes / 1024 ** 3).toFixed(2) + ' GB';
    if (bytes >= 1024 ** 2) return (bytes / 1024 ** 2).toFixed(1) + ' MB';
    return (bytes / 1024).toFixed(0) + ' KB';
  }

  function fmtDuration(sec) {
    if (sec < 60) return sec.toFixed(1) + ' s';
    if (sec < 3600) return (sec / 60).toFixed(1) + ' min';
    return (sec / 3600).toFixed(2) + ' hr';
  }

  function fmtCount(n) {
    if (n >= 1000000) return (n / 1000000) + 'M';
    if (n >= 1000) return (n / 1000) + 'K';
    return String(n);
  }

  function initCalcLab(root) {
    const lang = root.getAttribute('data-lang') || 'en';
    const t = I18N[lang] || I18N.en;

    let selectedModel = 'int8';
    let docIdx = 5; // 1,000,000 docs default
    let vecBytes = 4; // fp32 default

    const modelBtns = root.querySelectorAll('[data-g97-model]');
    const precBtns = root.querySelectorAll('[data-g97-prec]');
    const slider = root.querySelector('[data-g97-docs]');
    const docsLabel = root.querySelector('[data-g97-docs-val]');

    const outSize = root.querySelector('[data-g97-out="size"]');
    const outSizeNote = root.querySelector('[data-g97-out="size-note"]');
    const outIdx = root.querySelector('[data-g97-out="idx"]');
    const outIdxNote = root.querySelector('[data-g97-out="idx-note"]');
    const outTime = root.querySelector('[data-g97-out="time"]');
    const outTimeNote = root.querySelector('[data-g97-out="time-note"]');
    const outMteb = root.querySelector('[data-g97-out="mteb"]');
    const outMtebNote = root.querySelector('[data-g97-out="mteb-note"]');
    const fitWrap = root.querySelector('[data-g97-fit]');
    const barsWrap = root.querySelector('[data-g97-bars]');
    const analogyBox = root.querySelector('[data-g97-analogy]');

    function render() {
      const m = MODELS[selectedModel];
      const docs = DOC_STEPS[docIdx];
      const precName = vecBytes === 4 ? 'fp32' : vecBytes === 2 ? 'fp16' : 'int8';

      if (docsLabel) docsLabel.textContent = `${fmtCount(docs)} ${t.docsUnit}`;

      const idxBytes = docs * m.dim * vecBytes;
      const idx768 = docs * 768 * vecBytes;
      const idx1536 = docs * 1536 * vecBytes;
      const ratio = (1536 / m.dim).toFixed(0);

      if (outSize) outSize.textContent = `${m.sizeMB.toFixed(1)} MB`;
      if (outSizeNote) outSizeNote.textContent = t.ramNote(m.file);

      if (outIdx) outIdx.textContent = fmtBytes(idxBytes);
      if (outIdxNote) outIdxNote.textContent = t.idxNote(m.dim, precName);

      if (outTime) outTime.textContent = fmtDuration(docs / m.docsPerSec);
      if (outTimeNote) outTimeNote.textContent = selectedModel === 'm311' ? t.h100Note311 : t.h100Note;

      if (outMteb) outMteb.textContent = m.mtebML.toFixed(1);
      if (outMtebNote) outMtebNote.textContent = t.saveVs1536(ratio);

      if (barsWrap) {
        const rows = [
          { label: `${t.barLabels.current} (${m.dim}D)`, val: idxBytes, hero: true },
          { label: t.barLabels.m311, val: idx768, hero: false },
          { label: t.barLabels.api1536, val: idx1536, hero: false },
        ];
        const maxV = idx1536;
        barsWrap.innerHTML = rows
          .map((r) => {
            const pct = Math.max(4, Math.round((r.val / maxV) * 100));
            return `<div class="g97-bar-row${r.hero ? ' g97-bar-row--hero' : ''}"><span class="g97-bar-name">${r.label}</span><div class="g97-bar-track"><div class="g97-bar-fill" style="width:${pct}%"></div></div><span class="g97-bar-val">${fmtBytes(r.val)}</span></div>`;
          })
          .join('');
      }

      if (fitWrap) {
        fitWrap.innerHTML = Object.keys(m.fit)
          .map((k) => {
            const state = m.fit[k];
            const cls =
              state === 'ok'
                ? 'g97-fit-pill g97-fit-pill--ok'
                : state === 'mid'
                  ? 'g97-fit-pill g97-fit-pill--mid'
                  : 'g97-fit-pill';
            const prefix = state === 'ok' ? '✓ ' : state === 'mid' ? '△ ' : '× ';
            return `<span class="${cls}">${prefix}${t.fitLabels[k]}</span>`;
          })
          .join('');
      }

      if (analogyBox) analogyBox.textContent = t.analogies[selectedModel];
    }

    modelBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedModel = btn.getAttribute('data-g97-model') || 'int8';
        modelBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        render();
      });
    });

    precBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        vecBytes = Number(btn.getAttribute('data-g97-prec') || '4');
        precBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        render();
      });
    });

    if (slider) {
      slider.addEventListener('input', () => {
        docIdx = Number(slider.value);
        render();
      });
    }

    render();
  }

  function initSimLab(root) {
    const lang = root.getAttribute('data-lang') || 'en';
    const t = I18N[lang] || I18N.en;

    const tabBtns = root.querySelectorAll('[data-g97-tab]');
    const panels = root.querySelectorAll('[data-g97-panel]');

    tabBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.getAttribute('data-g97-tab');
        tabBtns.forEach((b) => b.setAttribute('aria-selected', String(b === btn)));
        panels.forEach((p) => {
          p.hidden = p.getAttribute('data-g97-panel') !== target;
        });
      });
    });

    /* Tab A: Cross-Lingual Cosine Similarity */
    let activeQ = 0;
    const qBtns = root.querySelectorAll('[data-g97-query]');
    const qTag = root.querySelector('[data-g97-qtag]');
    const qText = root.querySelector('[data-g97-qtext]');
    const passageWrap = root.querySelector('[data-g97-passages]');

    function renderSim() {
      const q = CROSS_QUERIES[activeQ];
      if (qTag) qTag.textContent = `QUERY [${q.lang}] → 384-D NORMALIZED VECTOR`;
      if (qText) qText.textContent = q.text;
      if (passageWrap) {
        passageWrap.innerHTML = CROSS_PASSAGES.map((p, i) => {
          const score = q.scores[i];
          const isMatch = i === q.matchIdx;
          const pct = Math.round(score * 100);
          return `<div class="g97-passage-card${isMatch ? ' g97-passage-card--match' : ''}"><div class="g97-passage-top"><span class="g97-passage-lang">${p.lang} · ${isMatch ? t.matchBadge : t.otherBadge}</span><span class="g97-passage-score">${score.toFixed(4)}</span></div><p class="g97-passage-text">${p.text}</p><div class="g97-bar-track"><div class="g97-bar-fill" style="width:${pct}%;background:${isMatch ? 'var(--mono-ink)' : 'var(--mono-l5)'}"></div></div></div>`;
        }).join('');
      }
    }

    qBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        activeQ = Number(btn.getAttribute('data-g97-query') || '0');
        qBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        renderSim();
      });
    });

    /* Tab B: 32K Context Window Slider (Verified Table 14 LongEmbed) */
    const ctxSlider = root.querySelector('[data-g97-ctx-slider]');
    const ctxVal = root.querySelector('[data-g97-ctx-val]');
    const ctx97 = root.querySelector('[data-g97-ctx="g97"]');
    const ctx311 = root.querySelector('[data-g97-ctx="g311"]');
    const ctxGte = root.querySelector('[data-g97-ctx="gte"]');
    const ctxGteNote = root.querySelector('[data-g97-ctx="gte-note"]');
    const ctxNote = root.querySelector('[data-g97-ctx-note]');

    function renderCtx() {
      const idx = ctxSlider ? Number(ctxSlider.value) : 6;
      const tok = CTX_STEPS[idx];
      const s97 = CTX_DATA.g97[idx];
      const s311 = CTX_DATA.g311[idx];
      const sGte = CTX_DATA.gte[idx];

      if (ctxVal) ctxVal.textContent = `${tok.toLocaleString()} tokens`;
      if (ctx97) ctx97.textContent = s97.toFixed(1);
      if (ctx311) ctx311.textContent = s311.toFixed(1);
      if (ctxGte) ctxGte.textContent = sGte !== null ? sGte.toFixed(1) : '62.1*';
      if (ctxGteNote) ctxGteNote.textContent = sGte !== null ? 'LongEmbed (6 tasks)' : t.ctxCapped;
      if (ctxNote) ctxNote.textContent = t.ctxAnalogy[tok];
    }

    if (ctxSlider) {
      ctxSlider.addEventListener('input', renderCtx);
    }

    renderSim();
    renderCtx();
  }

  function boot() {
    document.querySelectorAll('[data-g97-calc]').forEach(initCalcLab);
    document.querySelectorAll('[data-g97-sim]').forEach(initSimLab);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
