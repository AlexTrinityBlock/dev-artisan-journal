---
title: "NeuML Atto 超白話完全解析：840 個參數、4.7 KB 如何做到語意搜尋？"
description: "一篇連非 ML 背景都能秒懂的 NeuML Atto 深度實戰指南：從 840 參數（4.7 KB）到 28M 參數的 36 款 Apache-2.0 精簡嵌入模型家族，完整拆解 Dense、Sparse 與 ColBERT 架構、互動實驗室、BEIR 基準與可直接執行的程式碼。"
pubDate: 2026-11-30T01:03:37+01:00
category: "AI"
tags: ["NeuML", "Atto", "Embeddings", "RAG", "ColBERT", "txtai", "Information Retrieval"]
keywords: ["NeuML Atto", "輕量級嵌入模型", "ColBERT", "txtai", "BEIR 基準測試", "語意搜尋", "RAG", "資訊檢索", "AI 工程師", "Production AI"]
featured: false
author: "Alex.Hsiao"
readTime: "11 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "NeuML Atto 官方發布主視覺：深色網路背景上展示模型規模從 840p、90K 一路延展至 1M+ 節點，搭配 ATTO 字樣"
---

# NeuML Atto 超白話完全解析：840 個參數、4.7 KB 如何做到語意搜尋？

幾乎每一篇 RAG 與向量搜尋教學，開頭都藏著一個預設前提：想讓電腦「看懂文字語意」，你至少得塞一顆 23M 到 500M 參數的 Transformer 模型到記憶體裡。2026 年 11 月，開源語意搜尋框架 [`txtai`](https://github.com/neuml/txtai) 背後的 **NeuML** 團隊拋出了一個極度反直覺的問題：**如果我們從頭重新設計精簡型嵌入模型，一個真正能做語意檢索的模型，究竟可以小到什麼程度？**

他們的答案叫做 **Atto**（取自國際單位制前綴 $10^{-18}$，延續 NeuML 先前 `Nano` → `Pico` → `Femto` 的極小模型命名系譜）：一整組採 **Apache-2.0** 開源授權、共 **36 個模型**的 Hugging Face 家族。規模從**只有 840 個參數、硬碟僅佔 `4.7 KB`（比一封短 Email 還小！）的 ColBERT 模型**，一路涵蓋到在 BEIR 基準上**正面擊敗 `all-MiniLM-L6-v2` 的 17M～28M 密集與稀疏模型**。

<p class="mfig-source-note"><span class="mfig-source-label">官方原文與原始碼</span> <a href="https://huggingface.co/blog/neuml/introducing-atto">Atto: Rethinking Compact Embedding Models（Hugging Face 官方部落格）</a> · <a href="https://huggingface.co/collections/NeuML/atto-models">NeuML Atto 模型合集（共 36 個權重）</a> · <a href="https://huggingface.co/NeuML/atto-90k-2048d-embeddings/blob/main/modeling_atto.py">Atto 架構原始碼（<code>modeling_atto.py</code>）</a> · <a href="https://github.com/neuml/txtai"><code>neuml/txtai</code></a> · <a href="https://github.com/neuml/txtai/blob/master/examples/benchmarks.py">BEIR 評測腳本</a></p>

## 30 秒秒懂：用「小書桌、大檔案櫃」看穿 Atto 的核心秘密

就算你從沒訓練過嵌入模型，只要記住這一個日常比喻，你就已經看懂 NeuML Atto 最關鍵的架構突破：

想像你請了一位記憶力超強的圖書管理員來幫整間圖書館做索引：
- **傳統嵌入模型**堅持給這位管理員一張體育館大小的超寬書桌（`hidden_size = 768` 或 `1024`），從頭到尾都在高維空間反覆算 Attention，參數動輒數千萬到上億。
- **NeuML Atto 直接把邏輯反過來：**它只給管理員一張**極窄、高效率的小書桌**（90K 模型內部 `hidden_size = 32`、1M～2M 模型 `128`，而 840 參數的 ColBERT 甚至只有 **`4` 維**！）用來閱讀片語、理解前後文；等讀懂之後，在最後出口才接上一座**超寬的多抽屜檔案櫃**（`embedding_size = 2048` 或 `8192`），每個抽屜只負責記住整篇文章裡最響亮、最突出的關鍵特徵（**Max Pooling 最大池化**）。

因為最吃參數的語境計算被壓進極小的隱藏維度，只在最後一層線性展開，Atto 在 BEIR 三大資料集（`ArguAna`、`NFCorpus`、`SciFact` 平均 `nDCG@10`）繳出了三個讓人跌破眼鏡的數字：

1. **`colbert-atto-840-8d`**（**840 個參數**，`4.7 KB` safetensors）：拿到 **0.3139**，用 **少 526 倍的參數**反超 442K 參數的 `bert-hash-pico`（`0.2947`）。
2. **`atto-90k-2048d`**（**90K 參數**，`357 KB` safetensors）：拿到 **0.4257**——體積比 23M 的 `all-MiniLM-L6-v2`（`0.4802`）**小約 256 倍**，卻保留了 **88.7%** 的檢索分數！
3. **`atto-17m-8192d`**（**17M 參數**，`67.8 MB`）：拿到 **0.5109**，用更少的參數直接超車 23M 參數的經典基準 `all-MiniLM-L6-v2`（`0.4802`）。

在拆解架構細節之前，先動手玩玩下方的 **互動實驗室 01**：你可以直接篩選 Dense / Sparse / ColBERT、點選場景推薦，即時比較每一顆驗證模型的真實檔案大小、BEIR 分數、1 萬篇文件的向量索引容量估算，並取得可直接貼上執行的 Python 範例！

<section class="atto-lab" data-atto-explorer data-lang="zh-hant" aria-labelledby="atto-lab1-title">
  <div class="atto-lab-head">
    <div>
      <span class="atto-lab-kicker">LIVE INTERACTIVE LAB // 01 · 模型選型探索器與索引容量試算</span>
      <h3 class="atto-lab-title" id="atto-lab1-title">一次比較全部 26 款官方驗證 Atto 與基準模型</h3>
      <p class="atto-lab-sub">點擊上方分類或情境捷徑，並點選任一列，即可即時檢視真實磁碟權重大小、內部隱藏層與輸出維度、BEIR 各項指標、索引空間取捨與對應 Python 程式碼。</p>
    </div>
    <span class="atto-lab-badge">互動工具 · HTML/CSS/JS</span>
  </div>
  <div class="atto-controls">
    <div class="atto-pill-group" role="group" aria-label="依模型類型篩選">
      <button type="button" class="atto-pill" data-atto-filter="all" aria-pressed="true">全部 (26)</button>
      <button type="button" class="atto-pill" data-atto-filter="dense" aria-pressed="false">Dense 密集 (10)</button>
      <button type="button" class="atto-pill" data-atto-filter="sparse" aria-pressed="false">Sparse 稀疏 (2)</button>
      <button type="button" class="atto-pill" data-atto-filter="colbert" aria-pressed="false">ColBERT (7)</button>
      <button type="button" class="atto-pill" data-atto-filter="baseline" aria-pressed="false">基準線對照 (7)</button>
    </div>
  </div>
  <div class="atto-preset-bar" role="group" aria-label="情境快速選型">
    <span class="atto-preset-label">快速推薦：</span>
    <button type="button" class="atto-preset-btn" data-atto-preset="colbert-atto-840-8d" aria-pressed="false">840 參數極限 (4.7 KB)</button>
    <button type="button" class="atto-preset-btn" data-atto-preset="atto-90k-2048d" aria-pressed="true">90K 明星密集模型 (357 KB)</button>
    <button type="button" class="atto-preset-btn" data-atto-preset="colbert-atto-950k-128d" aria-pressed="false">950K 打平 4M ColBERT</button>
    <button type="button" class="atto-preset-btn" data-atto-preset="atto-2m-8192d" aria-pressed="false">2M 甜蜜點 (8.1 MB)</button>
    <button type="button" class="atto-preset-btn" data-atto-preset="atto-17m-8192d" aria-pressed="false">17M 超車 MiniLM</button>
    <button type="button" class="atto-preset-btn" data-atto-preset="atto-17m-8192d-sparse" aria-pressed="false">17M 潛在空間稀疏</button>
  </div>
  <div class="atto-table-wrap">
    <table class="atto-table">
      <thead>
        <tr>
          <th>模型名稱</th>
          <th class="atto-num">參數量</th>
          <th class="atto-num">權重檔案</th>
          <th class="atto-num">內部→輸出維度</th>
          <th class="atto-num">詞表</th>
          <th class="atto-num">BEIR 平均</th>
        </tr>
      </thead>
      <tbody data-atto-tbody></tbody>
    </table>
  </div>
  <div class="atto-inspector">
    <div class="atto-insp-top">
      <h4 class="atto-insp-name" data-atto-insp="name">NeuML/atto-90k-2048d-embeddings</h4>
      <a class="atto-insp-link" data-atto-insp-link href="https://huggingface.co/NeuML/atto-90k-2048d-embeddings" target="_blank" rel="noopener">開啟 HF 模型卡 ↗</a>
    </div>
    <div class="atto-kpi-grid">
      <div class="atto-kpi">
        <span class="atto-kpi-label">參數量 / 磁碟大小</span>
        <span class="atto-kpi-val" data-atto-insp="params">90K</span>
        <span class="atto-kpi-sub" data-atto-insp="size">357 KB</span>
      </div>
      <div class="atto-kpi">
        <span class="atto-kpi-label">思考維度 → 儲存維度</span>
        <span class="atto-kpi-val" data-atto-insp="arch">32d → 2048d</span>
        <span class="atto-kpi-sub" data-atto-insp="archSub">1層 · 詞表 1K · Max</span>
      </div>
      <div class="atto-kpi">
        <span class="atto-kpi-label">BEIR 平均 nDCG@10</span>
        <span class="atto-kpi-val" data-atto-insp="beir">0.4257</span>
        <span class="atto-kpi-sub" data-atto-insp="beirSub">A:0.402 · N:0.268 · S:0.607</span>
      </div>
      <div class="atto-kpi">
        <span class="atto-kpi-label">相對 MiniLM (23M)</span>
        <span class="atto-kpi-val" data-atto-insp="ratio">88.7%</span>
        <span class="atto-kpi-sub" data-atto-insp="ratioSub">參數小 256×</span>
      </div>
    </div>
    <div class="atto-storage-bar">
      <label class="atto-slider-wrap">
        <span>文件庫規模：</span>
        <input type="range" class="atto-slider" data-atto-docs min="1000" max="100000" step="1000" value="10000" />
        <span data-atto-docs-val>10,000 篇文件</span>
      </label>
      <span class="atto-storage-out" data-atto-storage>—</span>
    </div>
    <pre class="atto-snippet-box" data-atto-code></pre>
    <p class="atto-insp-note" data-atto-note></p>
  </div>
  <div class="atto-lab-foot">
    <span>LAB 01 · 數據核對自 huggingface.co/blog/neuml/introducing-atto 與各模型 config.json</span>
    <span>點選表格列或按 Enter 切換 · Apache-2.0 開源權重</span>
  </div>
</section>

---

## Atto 怎麼把模型縮到極致又不失智？四個白話關鍵設計

傳統 BERT 類模型會不斷堆疊「全域 Self-Attention + 寬 MLP」，而且從輸入到輸出維度一路鎖死。一旦你把這種架構硬壓到 36K～90K 參數，馬上會撞到兩面牆：第一，**光是詞彙表（Embedding Table）就把預算吃光了**；第二，**被迫縮窄的最終向量裝不下多主題細節**。

NeuML 直接重寫核心積木。先看官方部落格公布的高層架構圖：

<figure class="atto-avif-fig">
  <img src="/images/neuml-atto/fig-official-architecture.avif" alt="NeuML Atto 官方架構圖：Input Token Embeddings 經過 GatedConvAttentionMixer、PhaseGatedMoE、殘差連接與 LayerNorm 堆疊層，再透過 Learned Dimensional Expansion 接上 Dense、Sparse 與 ColBERT 輸出頭" width="791" height="570" loading="lazy" />
  <figcaption><strong>NeuML Atto 官方架構圖（已壓縮原生 AVIF，9.5 KB）：</strong>每一層 Atto 結合 <code>GatedConvAttentionMixer</code> 與 <code>PhaseGatedMoE</code> 兩大元件，最後以單一層 <em>Learned Dimensional Expansion</em> 支援 Dense、Sparse 與 ColBERT 三種檢索模式。來源：<a href="https://huggingface.co/blog/neuml/introducing-atto">NeuML on Hugging Face</a>。</figcaption>
</figure>

為了看清張量（Tensor）實際怎麼流動，我們直接逐行檢視了 [`modeling_atto.py`](https://huggingface.co/NeuML/atto-90k-2048d-embeddings/blob/main/modeling_atto.py) 與各檢查點的 `config.json`，把整條資料管線濃縮成一張一眼看懂的架構藍圖：

<figure class="mfig-fig mfig-fig-arch">
  <figcaption>
    <span class="mfig-tag">FIG 01 // 原始碼核對架構藍圖</span>
    <div class="mfig-fig-title">小空間思考、寬空間儲存：Atto 單層內部與維度展開全圖</div>
    <p class="mfig-fig-sub">逐行核對自 <code>modeling_atto.py</code> · 低秩輸入瓶頸 → Pre-RMSNorm 殘差 Atto 層 → 輸出端一次線性展開。</p>
  </figcaption>
  <div class="mfig-svg-wrap">
    <svg class="mfig-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 364" width="760" height="364" role="img" aria-label="NeuML Atto 內部架構藍圖：展示低秩詞嵌入投影、GatedConvAttentionMixer、無路由 PhaseGatedMoE 與輸出端線性展開至 Dense、Sparse、ColBERT 三種檢索頭">
      <rect x="0" y="0" width="760" height="364" fill="#F5F4F0"/>
      <rect x="8" y="8" width="744" height="348" fill="none" stroke="#DEDDD6" stroke-width="0.8"/>
      <rect x="18" y="20" width="138" height="296" fill="#F0EFEB" stroke="#C6C5BF" stroke-width="0.8"/>
      <text x="28" y="38" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="700" letter-spacing="0.7" fill="#4A4944">01 · INPUT</text>
      <rect x="28" y="50" width="118" height="58" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="87" y="70" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="11" font-weight="700" fill="#1C1C1A">Token IDs</text>
      <text x="87" y="86" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8.5" fill="#4A4944">vocab: 250–30K</text>
      <text x="87" y="100" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#6A6963">90K model: 1K</text>
      <line x1="87" y1="108" x2="87" y2="128" stroke="#1C1C1A" stroke-width="1"/>
      <polygon points="87,132 83,125 91,125" fill="#1C1C1A"/>
      <rect x="28" y="134" width="118" height="62" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="87" y="154" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="10.5" font-weight="700" fill="#1C1C1A">Low-Rank Emb</text>
      <text x="87" y="170" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8.5" fill="#4A4944">proj: 2d–128d</text>
      <text x="87" y="185" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#6A6963">90K: 10d table</text>
      <line x1="87" y1="196" x2="87" y2="216" stroke="#1C1C1A" stroke-width="1"/>
      <polygon points="87,220 83,213 91,213" fill="#1C1C1A"/>
      <rect x="28" y="222" width="118" height="78" fill="#E8E7E1" stroke="#4A4944" stroke-width="0.9"/>
      <text x="87" y="244" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="10.5" font-weight="700" fill="#1C1C1A">Linear + SiLU</text>
      <text x="87" y="261" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8.5" fill="#1C1C1A">hidden d:</text>
      <text x="87" y="276" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8.5" font-weight="700" fill="#1C1C1A">4 / 32 / 128 / 384</text>
      <text x="87" y="291" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="7.8" fill="#6A6963">stays compact!</text>
      <line x1="156" y1="168" x2="176" y2="168" stroke="#1C1C1A" stroke-width="1.2"/>
      <polygon points="180,168 173,164 173,172" fill="#1C1C1A"/>
      <rect x="182" y="20" width="298" height="296" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1"/>
      <text x="194" y="38" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="700" letter-spacing="0.6" fill="#1C1C1A">02 · ATTO LAYER × L (COMPACT THINKING)</text>
      <rect x="194" y="50" width="274" height="108" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="204" y="67" font-family="DejaVu Sans, sans-serif" font-size="11" font-weight="700" fill="#1C1C1A">GatedConvAttentionMixer</text>
      <text x="458" y="67" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#6A6963">Pre-RMSNorm</text>
      <text x="204" y="81" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#4A4944">Depthwise Conv1d (k=5) → Fused 5×d Proj</text>
      <rect x="204" y="90" width="112" height="58" fill="#F0EFEB" stroke="#4A4944" stroke-width="0.8"/>
      <text x="260" y="108" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="9.5" font-weight="700" fill="#1C1C1A">Local Track</text>
      <text x="260" y="123" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#4A4944">tanh(a)·sig(b)</text>
      <text x="260" y="138" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#6A6963">× SiLU · val</text>
      <line x1="316" y1="119" x2="342" y2="119" stroke="#1C1C1A" stroke-width="1"/>
      <polygon points="346,119 339,115 339,123" fill="#1C1C1A"/>
      <text x="330" y="112" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="7.5" font-weight="700" fill="#1C1C1A">gate</text>
      <rect x="348" y="90" width="110" height="58" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="403" y="108" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="9.5" font-weight="700" fill="#1C1C1A">Global Attn</text>
      <text x="403" y="123" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#4A4944">Modulates Q,K,V</text>
      <text x="403" y="138" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#6A6963">local + global</text>
      <line x1="331" y1="158" x2="331" y2="176" stroke="#1C1C1A" stroke-width="1"/>
      <polygon points="331,180 327,173 335,173" fill="#1C1C1A"/>
      <text x="342" y="172" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#4A4944">+ residual (x)</text>
      <rect x="194" y="182" width="274" height="122" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="204" y="199" font-family="DejaVu Sans, sans-serif" font-size="11" font-weight="700" fill="#1C1C1A">PhaseGatedMoE</text>
      <text x="458" y="199" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#6A6963">Zero-Router Cross-Scale</text>
      <text x="204" y="213" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#4A4944">Pre-RMSNorm → Gate &amp; Value Tracks (2×d)</text>
      <rect x="204" y="222" width="110" height="40" fill="#F0EFEB" stroke="#4A4944" stroke-width="0.8"/>
      <text x="259" y="239" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="9.5" font-weight="700" fill="#1C1C1A">Local Expert</text>
      <text x="259" y="254" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#4A4944">Conv1d k=3</text>
      <line x1="348" y1="242" x2="319" y2="242" stroke="#1C1C1A" stroke-width="1" stroke-dasharray="3 2"/>
      <polygon points="315,242 322,238 322,246" fill="#1C1C1A"/>
      <text x="331" y="235" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="7.5" fill="#1C1C1A">mod</text>
      <rect x="348" y="222" width="110" height="40" fill="#F0EFEB" stroke="#4A4944" stroke-width="0.8"/>
      <text x="403" y="239" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="9.5" font-weight="700" fill="#1C1C1A">Dilated Expert</text>
      <text x="403" y="254" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#4A4944">Conv1d k=3, d=2</text>
      <rect x="204" y="270" width="254" height="24" fill="#1C1C1A"/>
      <text x="331" y="285" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8.2" font-weight="700" fill="#F0EFEB">local·(1+tanh(dilated)) → LN → sig·SiLU(val)</text>
      <line x1="480" y1="168" x2="500" y2="168" stroke="#1C1C1A" stroke-width="1.2"/>
      <polygon points="504,168 497,164 497,172" fill="#1C1C1A"/>
      <rect x="506" y="20" width="236" height="296" fill="#F0EFEB" stroke="#C6C5BF" stroke-width="0.8"/>
      <text x="518" y="38" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="700" letter-spacing="0.7" fill="#4A4944">03 · WIDE OUTPUT SPACE</text>
      <rect x="518" y="50" width="212" height="64" fill="#1C1C1A"/>
      <text x="624" y="70" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="11" font-weight="700" fill="#F0EFEB">Learned Linear Expansion</text>
      <text x="624" y="88" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8.5" fill="#DCDAD2">32d → 2048d  (64× wider)</text>
      <text x="624" y="103" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8.5" fill="#B3B0A4">384d → 8192d (21.3× wider)</text>
      <line x1="624" y1="114" x2="624" y2="134" stroke="#1C1C1A" stroke-width="1"/>
      <polygon points="624,138 620,131 628,131" fill="#1C1C1A"/>
      <rect x="518" y="140" width="212" height="48" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="528" y="158" font-family="DejaVu Sans, sans-serif" font-size="10.5" font-weight="700" fill="#1C1C1A">Dense</text>
      <text x="720" y="158" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="8" font-weight="700" fill="#4A4944">384d – 8192d</text>
      <text x="528" y="176" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#6A6963">Max Pool (Mean for 14M/25M 384d)</text>
      <rect x="518" y="196" width="212" height="48" fill="#F5F4F0" stroke="#4A4944" stroke-width="0.9"/>
      <text x="528" y="214" font-family="DejaVu Sans, sans-serif" font-size="10.5" font-weight="700" fill="#1C1C1A">Sparse</text>
      <text x="720" y="214" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="8" font-weight="700" fill="#4A4944">8192d Latent</text>
      <text x="528" y="232" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#6A6963">SpladePooling (Max + ReLU)</text>
      <rect x="518" y="252" width="212" height="48" fill="#F5F4F0" stroke="#4A4944" stroke-width="0.9" stroke-dasharray="4 2"/>
      <text x="528" y="270" font-family="DejaVu Sans, sans-serif" font-size="10.5" font-weight="700" fill="#1C1C1A">ColBERT</text>
      <text x="720" y="270" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="8" font-weight="700" fill="#4A4944">8d – 384d / tok</text>
      <text x="528" y="288" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#6A6963">Token-level late interaction (MaxSim)</text>
      <line x1="18" y1="328" x2="742" y2="328" stroke="#DEDDD6" stroke-width="0.8"/>
      <text x="18" y="344" font-family="DejaVu Sans Mono, monospace" font-size="8.5" font-weight="600" letter-spacing="0.5" fill="#6A6963">ARCHITECTURAL PRINCIPLE: THINK COMPACT IN HIDDEN SPACE · EXPAND WIDE ONLY AT OUTPUT</text>
      <text x="742" y="344" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="8.5" font-weight="600" fill="#4A4944">MODELING_ATTO.PY</text>
    </svg>
  </div>
  <div class="mfig-fig-src">SOURCE · 逐行核對自 NEUML/ATTO-90K-2048D-EMBEDDINGS/MODELING_ATTO.PY</div>
</figure>

### 四個設計巧思，用大白話拆開來看

1. **瘦身詞彙表 + 低秩詞嵌入瓶頸（Low-Rank Projections）**
   標準 BERT 的詞表查表矩陣（`30,522 × 768`）還沒開始算 Attention 就吃掉 **2,340 萬個參數**！Atto 一方面在超小模型上把詞表精簡到 `4K`、`1K` 甚至 `250` 個 token，另一方面把詞嵌入拆成兩步：先查一張超窄的低秩表（840 參數版只有 `2d`、90K 版只有 `10d`、14M～28M 版是 `128d`），再透過 `Linear + SiLU` 升回 `hidden_size`。同時 NeuML 也指出，Atto 延續了 BERT Hash 系列的詞元雜湊（Token Hashing）思路，讓大詞表能投影到更小空間中進一步省參數。
2. **`GatedConvAttentionMixer`：先看懂左右鄰居，再決定全域要盯著哪裡**
   進全域 Attention 之前，Atto 先做一次極輕量的 **Depthwise 1D 卷積（`kernel_size=5`）**，讓每個詞先吸收前後 5 個詞的片語語氣；接著單一融合線性層拆出 `local_gate`、`local_val` 與 `Q / K / V`。方向性門控（`tanh(a) * sigmoid(b)`）算出 `local_features` 後，再用 `sigmoid(local_features)` 直接**幫 `Q`、`K`、`V` 打光調權**，最後送進雙向多頭注意力並把 `local_features + global_out` 加回殘差主幹。就像讀文章前先用螢光筆畫出關鍵片語，再去掃描整段上下文。
3. **`PhaseGatedMoE`：兩位卷積專家協作，卻完全不用花參數養「路由器」**
   傳統 MoE（混合專家）要額外訓練路由網路，在小模型上得不償失。Atto 的 `PhaseGatedMoE` 內建兩位超輕量深度卷積專家：
   - **局部片語專家（Local Expert）**：`Conv1d (kernel_size=3)`，抓緊鄰 3 詞的片語。
   - **空洞子句專家（Dilated Expert）**：`Conv1d (kernel_size=3, dilation=2)`，跨步看見更寬的 5 詞子句視野。
   更巧妙的是：由視野較寬的專家輸出一個有界調變訊號 `tanh(dilated)`，直接乘上局部專家——`local * (1 + tanh(dilated))`——**完全零額外路由參數**就完成跨尺度資訊融合！接著經過 `LayerNorm` 穩住變異數並乘上 `SiLU(value)` 門控後回傳。
4. **小腦思考 + 寬向量輸出（`nn.Linear(hidden, embedding_size)`）**
   以明星款 `atto-90k-2048d` 為例：整個內部大腦只有 **`hidden_size = 32`**，但最後一層線性投影一口氣把每個詞元放大 **64 倍到 `2048` 維**，再做 **逐維度 Max Pooling**！這個展開矩陣只花了 `32 × 2048 = 65,536` 個參數，卻立刻給這顆 90K 超小模型多達 2,048 個獨立特徵抽屜，能牢牢留住整段文字裡最關鍵的語意線索！

---

## 為什麼「寬維度 + Max Pooling」這麼強？（自己點點看秒懂！）

新手最常問的問題是：*為什麼把 32 維展開到 2048 維再做 Max Pooling，會比 384 維 Mean Pooling 更準？它跟 Sparse、ColBERT 又差在哪？*

直接操作下方 **互動實驗室 02**：切換「醫學偏頭痛」或「PostgreSQL VACUUM」範例，比較四種檢索輸出頭面對多主題長段落時，關鍵詞訊號是怎麼被「平均稀釋」還是「峰值保留」的：

<section class="atto-lab" data-atto-pooling data-lang="zh-hant" aria-labelledby="atto-lab2-title">
  <div class="atto-lab-head">
    <div>
      <span class="atto-lab-kicker">LIVE INTERACTIVE LAB // 02 · 池化與表徵機制模擬器</span>
      <h3 class="atto-lab-title" id="atto-lab2-title">一眼看懂：為什麼 Atto 寬維度 Max Pooling 不怕長段落稀釋關鍵詞</h3>
      <p class="atto-lab-sub">切換兩篇夾雜多個主題的範例文件，再點擊四種檢索輸出頭，觀察關鍵詞訊號在向量維度中的保留程度。</p>
    </div>
    <span class="atto-lab-badge">觀念視覺化模擬</span>
  </div>
  <div class="atto-controls">
    <div class="atto-pill-group" role="group" aria-label="選擇檢索表徵模式">
      <button type="button" class="atto-pill" data-atto-mode="mean" aria-pressed="false">1. 傳統 Mean Pool (384d)</button>
      <button type="button" class="atto-pill" data-atto-mode="max" aria-pressed="true">2. Atto 寬維度 Max (2048d/8192d)</button>
      <button type="button" class="atto-pill" data-atto-mode="sparse" aria-pressed="false">3. Atto 潛在稀疏 (8192d)</button>
      <button type="button" class="atto-pill" data-atto-mode="colbert" aria-pressed="false">4. ColBERT 詞元 MaxSim</button>
    </div>
    <div class="atto-pill-group" role="group" aria-label="選擇範例文件">
      <button type="button" class="atto-preset-btn" data-atto-case="medical" aria-pressed="true">文件 A：偏頭痛與咖啡因</button>
      <button type="button" class="atto-preset-btn" data-atto-case="code" aria-pressed="false">文件 B：PostgreSQL VACUUM</button>
    </div>
  </div>
  <div class="atto-sim-query">
    <span class="atto-sim-tag">查詢 QUERY</span>
    <span data-atto-sim-query>咖啡因有助於緩解偏頭痛嗎？</span>
  </div>
  <div class="atto-doc-tokens" data-atto-sim-tokens aria-label="文件詞元顯著度"></div>
  <div class="atto-sim-grid">
    <div class="atto-vec-panel">
      <h4 class="atto-panel-head">輸出向量維度 / 比對峰值（概念示意）</h4>
      <div data-atto-sim-vecs></div>
    </div>
    <div class="atto-explain-panel">
      <h4 class="atto-panel-head" data-atto-sim-title>Atto 寬維度 Max Pooling</h4>
      <p class="atto-score-big" data-atto-sim-score>局部峰值保留度：強</p>
      <p class="atto-explain-copy" data-atto-sim-copy></p>
      <div class="atto-explain-meta" data-atto-sim-meta></div>
    </div>
  </div>
  <div class="atto-lab-foot">
    <span>LAB 02 · 看懂 Max Pooling 寬向量與 ColBERT 延遲互動之間的概念橋樑</span>
    <span>Max Pooling 就像在「編碼階段」先做逐維度精選</span>
  </div>
</section>

NeuML 在原文中特別點出一個很迷人的概念連結：**ColBERT** 保留所有詞元向量，在**查詢時**做詞元對詞元的最大相似度比對（MaxSim）；而 **Atto 的寬維度 Max Pooling 密集模型**，則是在**編碼時**就先對每個維度挑出整段最強的詞元峰值。兩者雖不等價，卻巧妙地在「單向量平均池化」與「完整多向量延遲互動」之間開出了一條高效率新賽道！

---

## BEIR 實測成績：四個驚喜數字，以及你必須先知道的工程代價

NeuML 使用 `txtai` 開源的 [`benchmarks.py`](https://github.com/neuml/txtai/blob/master/examples/benchmarks.py)，在三個 BEIR 資料集（**ArguAna**、**NFCorpus**、**SciFact**）上以 `nDCG@10` 評估全系列模型。把全部 26 款模型的「參數量（對數座標）」對「BEIR 平均分」畫出來，效率邊界的左移幅度一目了然：

<figure class="mfig-fig mfig-fig-arch">
  <figcaption>
    <span class="mfig-tag">FIG 02 // 效率邊界對數座標圖</span>
    <div class="mfig-fig-title">Atto 把語意檢索的效率邊界往左推進了兩個數量級</div>
    <p class="mfig-fig-sub">實心圓：Dense Atto · 空心菱形：ColBERT Atto · 灰方塊：Sparse Atto · 叉號：BERT Hash / MiniLM / LightOn 基準 · 水平虛線：<code>all-MiniLM-L6-v2</code>（23M，0.4802）。</p>
  </figcaption>
  <div class="mfig-svg-wrap">
    <svg class="mfig-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 404" width="760" height="404" role="img" aria-label="對數參數量與 BEIR 平均 nDCG@10 效率邊界散點圖，比較 Dense Atto、Sparse Atto、ColBERT Atto 與 BERT Hash、MiniLM、LightOn 基準模型">
      <rect x="0" y="0" width="760" height="404" fill="#F5F4F0"/>
      <rect x="8" y="8" width="744" height="388" fill="none" stroke="#DEDDD6" stroke-width="0.8"/>
      <circle cx="84" cy="30" r="4" fill="#1C1C1A"/>
      <text x="94" y="34" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="700" fill="#1C1C1A">Dense Atto</text>
      <path d="M182,25.5 L186.5,30 L182,34.5 L177.5,30 Z" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="1.4"/>
      <text x="193" y="34" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="700" fill="#4A4944">ColBERT Atto</text>
      <rect x="292" y="26" width="8" height="8" fill="#6A6963"/>
      <text x="306" y="34" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="700" fill="#4A4944">Sparse Atto</text>
      <line x1="398" y1="26" x2="406" y2="34" stroke="#6A6963" stroke-width="1.4"/><line x1="406" y1="26" x2="398" y2="34" stroke="#6A6963" stroke-width="1.4"/>
      <text x="412" y="34" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="700" fill="#6A6963">Baselines (BERT Hash / MiniLM / LightOn)</text>
      <line x1="78" y1="311.2" x2="720" y2="311.2" stroke="#DEDDD6" stroke-width="0.7"/>
      <text x="68" y="314.2" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="600" fill="#6A6963">0.20</text>
      <line x1="78" y1="247.4" x2="720" y2="247.4" stroke="#DEDDD6" stroke-width="0.7"/>
      <text x="68" y="250.4" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="600" fill="#6A6963">0.30</text>
      <line x1="78" y1="183.6" x2="720" y2="183.6" stroke="#DEDDD6" stroke-width="0.7"/>
      <text x="68" y="186.6" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="600" fill="#6A6963">0.40</text>
      <line x1="78" y1="119.8" x2="720" y2="119.8" stroke="#DEDDD6" stroke-width="0.7"/>
      <text x="68" y="122.8" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="600" fill="#6A6963">0.50</text>
      <line x1="78" y1="56" x2="720" y2="56" stroke="#DEDDD6" stroke-width="0.7"/>
      <text x="68" y="59" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="600" fill="#6A6963">0.60</text>
      <line x1="111.9" y1="56" x2="111.9" y2="324" stroke="#DEDDD6" stroke-width="0.7" stroke-dasharray="2 3"/>
      <text x="111.9" y="341" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="600" fill="#6A6963">1K</text>
      <line x1="224.6" y1="56" x2="224.6" y2="324" stroke="#DEDDD6" stroke-width="0.7" stroke-dasharray="2 3"/>
      <text x="224.6" y="341" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="600" fill="#6A6963">10K</text>
      <line x1="337.2" y1="56" x2="337.2" y2="324" stroke="#DEDDD6" stroke-width="0.7" stroke-dasharray="2 3"/>
      <text x="337.2" y="341" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="600" fill="#6A6963">100K</text>
      <line x1="449.9" y1="56" x2="449.9" y2="324" stroke="#DEDDD6" stroke-width="0.7" stroke-dasharray="2 3"/>
      <text x="449.9" y="341" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="600" fill="#6A6963">1M</text>
      <line x1="562.5" y1="56" x2="562.5" y2="324" stroke="#DEDDD6" stroke-width="0.7" stroke-dasharray="2 3"/>
      <text x="562.5" y="341" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="600" fill="#6A6963">10M</text>
      <line x1="675.2" y1="56" x2="675.2" y2="324" stroke="#DEDDD6" stroke-width="0.7" stroke-dasharray="2 3"/>
      <text x="675.2" y="341" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="9" font-weight="600" fill="#6A6963">100M</text>
      <line x1="78" y1="324" x2="720" y2="324" stroke="#1C1C1A" stroke-width="0.9"/>
      <line x1="78" y1="56" x2="78" y2="324" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="399" y="360" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="9.5" font-weight="700" letter-spacing="0.5" fill="#4A4944">MODEL PARAMETERS (LOG SCALE · 840 TO 174M)</text>
      <text x="24" y="190" text-anchor="middle" transform="rotate(-90 24 190)" font-family="DejaVu Sans Mono, monospace" font-size="9.5" font-weight="700" letter-spacing="0.5" fill="#4A4944">BEIR AVG nDCG@10</text>
      <line x1="78" y1="132.4" x2="720" y2="132.4" stroke="#8F8E88" stroke-width="0.9" stroke-dasharray="4 3"/>
      <text x="84" y="145.4" font-family="DejaVu Sans Mono, monospace" font-size="8" font-weight="600" fill="#6A6963">all-MiniLM-L6-v2 (0.4802 · 23M)</text>
      <polyline points="103.4,238.6 219.4,205.6 332.1,154.6 447.4,131.6 517.7,131.4 579,124.3 607.3,120.1" fill="none" stroke="#6A6963" stroke-width="1" stroke-dasharray="4 3"/>
      <polyline points="287.2,216.5 303.3,204.3 332.1,167.2 449.9,154.7 449.9,147.8 483.8,138.5 579,126.7 588.5,112.9 612.9,111" fill="none" stroke="#1C1C1A" stroke-width="1.3"/>
      <line x1="376.7" y1="303.1" x2="384.7" y2="311.1" stroke="#6A6963" stroke-width="1.4"/><line x1="384.7" y1="303.1" x2="376.7" y2="311.1" stroke="#6A6963" stroke-width="1.4"/>
      <line x1="405.9" y1="246.8" x2="413.9" y2="254.8" stroke="#6A6963" stroke-width="1.4"/><line x1="413.9" y1="246.8" x2="405.9" y2="254.8" stroke="#6A6963" stroke-width="1.4"/>
      <line x1="443.5" y1="191.9" x2="451.5" y2="199.9" stroke="#6A6963" stroke-width="1.4"/><line x1="451.5" y1="191.9" x2="443.5" y2="199.9" stroke="#6A6963" stroke-width="1.4"/>
      <line x1="599.3" y1="128.4" x2="607.3" y2="136.4" stroke="#6A6963" stroke-width="1.4"/><line x1="607.3" y1="128.4" x2="599.3" y2="136.4" stroke="#6A6963" stroke-width="1.4"/>
      <line x1="675.8" y1="75.1" x2="683.8" y2="83.1" stroke="#6A6963" stroke-width="1.4"/><line x1="683.8" y1="75.1" x2="675.8" y2="83.1" stroke="#6A6963" stroke-width="1.4"/>
      <line x1="675.8" y1="86.3" x2="683.8" y2="94.3" stroke="#6A6963" stroke-width="1.4"/><line x1="683.8" y1="86.3" x2="675.8" y2="94.3" stroke="#6A6963" stroke-width="1.4"/>
      <line x1="698.3" y1="93.5" x2="706.3" y2="101.5" stroke="#6A6963" stroke-width="1.4"/><line x1="706.3" y1="93.5" x2="698.3" y2="101.5" stroke="#6A6963" stroke-width="1.4"/>
      <rect x="584.5" y="141.6" width="8" height="8" fill="#6A6963"/>
      <rect x="608.9" y="146.4" width="8" height="8" fill="#6A6963"/>
      <path d="M103.4,234 L108,238.6 L103.4,243.2 L98.8,238.6 Z" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="1.4"/>
      <path d="M219.4,201 L224,205.6 L219.4,210.2 L214.8,205.6 Z" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="1.4"/>
      <path d="M332.1,150 L336.7,154.6 L332.1,159.2 L327.5,154.6 Z" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="1.4"/>
      <path d="M447.4,127 L452,131.6 L447.4,136.2 L442.8,131.6 Z" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="1.4"/>
      <path d="M517.7,126.8 L522.3,131.4 L517.7,136 L513.1,131.4 Z" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="1.4"/>
      <path d="M579,119.7 L583.6,124.3 L579,128.9 L574.4,124.3 Z" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="1.4"/>
      <path d="M607.3,115.5 L611.9,120.1 L607.3,124.7 L602.7,120.1 Z" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="1.4"/>
      <circle cx="287.2" cy="216.5" r="3.4" fill="#1C1C1A"/>
      <circle cx="303.3" cy="204.3" r="3.4" fill="#1C1C1A"/>
      <circle cx="332.1" cy="167.2" r="8.5" fill="none" stroke="#1C1C1A" stroke-width="1"/><circle cx="332.1" cy="167.2" r="4.6" fill="#1C1C1A"/>
      <circle cx="449.9" cy="154.7" r="3.4" fill="#1C1C1A"/>
      <circle cx="449.9" cy="147.8" r="3.4" fill="#1C1C1A"/>
      <circle cx="483.8" cy="138.5" r="3.4" fill="#1C1C1A"/>
      <circle cx="579" cy="126.7" r="3.4" fill="#1C1C1A"/>
      <circle cx="588.5" cy="112.9" r="3.4" fill="#1C1C1A"/>
      <circle cx="607.3" cy="121.9" r="3.4" fill="#1C1C1A"/>
      <circle cx="612.9" cy="111" r="3.4" fill="#1C1C1A"/>
      <line x1="103.4" y1="245.6" x2="115.4" y2="270" stroke="#4A4944" stroke-width="0.7"/>
      <text x="90" y="284" font-family="DejaVu Sans, sans-serif" font-size="9.2" font-weight="700" fill="#1C1C1A">colbert-atto-840-8d</text>
      <text x="90" y="296" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#4A4944">840 params (4.7 KB) · 0.3139</text>
      <line x1="326.1" y1="160.2" x2="246" y2="104" stroke="#1C1C1A" stroke-width="0.8"/>
      <text x="244" y="88" text-anchor="end" font-family="DejaVu Sans, sans-serif" font-size="9.5" font-weight="700" fill="#1C1C1A">atto-90k-2048d (HERO)</text>
      <text x="244" y="100" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#4A4944">0.4257 · 256× fewer params</text>
      <line x1="447.4" y1="124.6" x2="416" y2="104" stroke="#4A4944" stroke-width="0.7"/>
      <text x="418" y="88" text-anchor="end" font-family="DejaVu Sans, sans-serif" font-size="9.2" font-weight="700" fill="#1C1C1A">colbert-950k (0.4816)</text>
      <text x="418" y="100" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#4A4944">Ties 4M ColBERT &amp; MiniLM</text>
      <line x1="588.5" y1="106.9" x2="584" y2="98" stroke="#1C1C1A" stroke-width="0.8"/>
      <text x="604" y="82" text-anchor="end" font-family="DejaVu Sans, sans-serif" font-size="9.2" font-weight="700" fill="#1C1C1A">atto-17m / 28m-8192d</text>
      <text x="604" y="94" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="8" fill="#4A4944">0.5109 / 0.5138 (beats MiniLM)</text>
      <line x1="675.8" y1="75.1" x2="668" y2="66" stroke="#6A6963" stroke-width="0.7"/>
      <text x="718" y="65" text-anchor="end" font-family="DejaVu Sans, sans-serif" font-size="8.8" font-weight="700" fill="#4A4944">DenseOn 110M (0.5638)</text>
      <line x1="485.8" y1="144.5" x2="508" y2="188" stroke="#4A4944" stroke-width="0.7"/>
      <text x="510" y="198" font-family="DejaVu Sans, sans-serif" font-size="8.8" font-weight="700" fill="#1C1C1A">atto-2m-8192d</text>
      <text x="510" y="210" font-family="DejaVu Sans Mono, monospace" font-size="7.8" fill="#4A4944">0.4707 (8.1 MB)</text>
      <line x1="593.5" y1="150.6" x2="626" y2="210" stroke="#6A6963" stroke-width="0.7"/>
      <text x="628" y="218" font-family="DejaVu Sans, sans-serif" font-size="8.8" font-weight="700" fill="#4A4944">sparse-17m</text>
      <text x="628" y="230" font-family="DejaVu Sans Mono, monospace" font-size="7.8" fill="#6A6963">0.4596 (~90% dense)</text>
      <text x="390.7" y="310.1" font-family="DejaVu Sans Mono, monospace" font-size="7.8" fill="#6A6963">BERT Hash Femto (243K · 0.2065)</text>
      <text x="419.9" y="253.8" font-family="DejaVu Sans Mono, monospace" font-size="7.8" fill="#6A6963">BERT Hash Pico (442K · 0.2947)</text>
      <line x1="18" y1="376" x2="742" y2="376" stroke="#DEDDD6" stroke-width="0.8"/>
      <text x="18" y="391" font-family="DejaVu Sans Mono, monospace" font-size="8.2" font-weight="600" letter-spacing="0.4" fill="#6A6963">BEIR SUBSET: ARGUANA · NFCORPUS · SCIFACT (nDCG@10) · SCORED WITH TXTAI BENCHMARKS.PY</text>
    </svg>
  </div>
  <div class="mfig-fig-src">SOURCE · NEUML ATTO 官方 BEIR 評測數據（HUGGINGFACE.CO/BLOG/NEUML/INTRODUCING-ATTO）</div>
</figure>

### 重點明星模型一覽表

| 亮點模型 | 類型 | 參數量（權重大小） | 內部 → 輸出維度 | BEIR 平均 (`nDCG@10`) | 亮眼原因 |
| :--- | :--- | ---: | :--- | ---: | :--- |
| [`colbert-atto-840-8d`](https://huggingface.co/NeuML/colbert-atto-840-8d) | ColBERT | **840** (`4.7 KB`) | `4d → 8d`（1 層、250 詞表） | **0.3139** | 參數比 `bert-hash-pico`（442K、0.2947）少 526 倍反而更高分 |
| [`atto-90k-2048d`](https://huggingface.co/NeuML/atto-90k-2048d-embeddings) | Dense | **90K** (`357 KB`) | `32d → 2048d`（1 層、1K 詞表） | **0.4257** | 參數小 MiniLM 約 **256 倍**，仍達 88.7% 檢索表現 |
| [`colbert-atto-950k-128d`](https://huggingface.co/NeuML/colbert-atto-950k-128d) | ColBERT | **950K** (`3.6 MB`) | `128d → 128d`（4 層、4K 詞表） | **0.4816** | 幾乎打平 4M `colbert-atto-4m-384d`（0.4818）與 23M MiniLM！ |
| [`atto-2m-8192d`](https://huggingface.co/NeuML/atto-2m-8192d-embeddings) | Dense | **2M** (`8.1 MB`) | `128d → 8192d`（4 層、4K 詞表） | **0.4707** | 僅 `8.1 MB` 檔案，追到 MiniLM 分數的 98.0% |
| [`atto-17m-8192d-sparse`](https://huggingface.co/NeuML/atto-17m-8192d-sparse-embeddings) | Sparse | **17M** (`67.8 MB`) | `384d → 8192d`（`SpladePooling`） | **0.4596** | 保留密集版約 90% 分數，不需 30K–50K 詞表大輸出頭 |
| [`atto-17m-8192d`](https://huggingface.co/NeuML/atto-17m-8192d-embeddings) | Dense | **17M** (`67.8 MB`) | `384d → 8192d`（6 層、30K 詞表） | **0.5109** | **直接超越 23M `all-MiniLM-L6-v2`**（0.4802）達 `+0.0307` |
| [`atto-28m-8192d`](https://huggingface.co/NeuML/atto-28m-8192d-embeddings) | Dense | **28M** (`108.5 MB`) | `384d → 8192d`（12 層、30K 詞表） | **0.5138** | 密集版最強款式，逼近 110M 教師模型 `DenseOn`（0.5638） |

特別留意 **`colbert-atto-950k-128d`（0.4816）對決 `colbert-atto-4m-384d`（0.4818）**：為什麼不到 100 萬參數居然打平 400 萬參數？關鍵就在預算分配——950K 版選擇 **4K 精簡詞表 + 4 層深度**，而 4M 版把多數參數花在 **30K 詞表** 上、深度只有 **2 層**。**在緊湊參數預算下，把預算留給「更深的上下文推理」比塞一張大字典更划算！**

### 上線前務必誠實評估的 5 個工程取捨

NeuML 官方文章非常誠實，完全沒有把 840 參數包裝成「能直接取代所有大模型」的萬靈丹。實務導入前有五件事一定要看清：

1. **模型參數小 ≠ 系統總成本低：** `colbert-atto-840-8d` 權重只有 `4.7 KB`，但 ColBERT 要幫文章裡的**每一個詞元**都存一條 8d 向量並計算 MaxSim。所以它最適合拿來做 **RAG 第二階段高速精排（Reranker）**，而不是直接取代海量全文單向量索引。
2. **8192 維密集向量會吃更多向量索引記憶體：** 未量化 FP32 的 `8192d` 向量每篇佔 `32 KB`（是 `384d` 1.5 KB 的約 21 倍）。如果文件量超大，請在 `txtai` 搭配 **INT8 / 二值量化**，或改選標準寬度卻依然贏過 MiniLM 的 **`atto-14m-384d`**（`0.4892`）！
3. **極小詞表會讓冷門詞切得更碎：** 250 或 1K 詞表能把模型壓到幾十 KB，但遇到罕見術語時會拆成較多子詞，略微拉長序列長度。
4. **目前為英文專用權重：** 現有公開模型皆以英文維基百科預訓練（`language: en`）並於英文 MS MARCO 蒸餾，中文或跨語系場景需自行微調或搭配專用詞表重訓。
5. **需要開啟 `trust_remote_code=True`：** 因為 `AttoModel` 是全新自訂架構（`modeling_atto.py`），透過 `txtai`、`transformers` 或 `sentence-transformers` 載入時需加上 `trust_remote_code=True`（Sparse 與 ColBERT 另需 `txtai 9.0+` 或 `sentence-transformers 6.0+`）。

---

## 訓練秘訣：兩階段「先學語言、再拜師學檢索」

Atto 刻意把「懂英文語法」與「懂檢索排序」切分成乾淨的兩階段：

<figure class="atto-avif-fig">
  <img src="/images/neuml-atto/fig-official-training.avif" alt="NeuML Atto 官方兩階段訓練流程圖：第一階段在英文維基百科進行遮罩語言模型（MLM）預訓練產出 Base Atto Models，第二階段以 DenseOn（MS MARCO 500K）蒸餾出 Dense 與 Sparse 模型，或以 BGE-Gemma（MS MARCO）蒸餾出 ColBERT 模型" width="784" height="368" loading="lazy" />
  <figcaption><strong>NeuML Atto 官方兩階段訓練與知識蒸餾流程（已壓縮原生 AVIF，5.3 KB）：</strong>先以英文 Wikipedia 進行 MLM 預訓練，再從 LightOn AI 的 <code>DenseOn</code>（Dense / Sparse）或 <code>BGE-Gemma</code>（ColBERT，搭配 PyLate）蒸餾檢索能力。來源：<a href="https://huggingface.co/blog/neuml/introducing-atto">NeuML on Hugging Face</a>。</figcaption>
</figure>

1. **第一階段 — 英文 Wikipedia 遮罩語言模型（MLM）預訓練：** 全部 16 個基礎模型（如 `NeuML/atto-90k-2048d`、`NeuML/atto-17m-8192d`）先透過遮字填空學會詞彙關係與句法語境。
2. **第二階段 — 針對三種檢索架構分別蒸餾：**
   - **Dense 與 Sparse：** 以 LightOn AI 的 110M 教師模型 [**DenseOn**](https://huggingface.co/lightonai/denseon) 為師，在 [**MS MARCO 500K Triplets**](https://huggingface.co/datasets/bclavie/msmarco-500k-triplets) 上蒸餾 25 個 epoch（搭配 `query: ` / `document: ` 前綴）；Sparse 版把最後池化層換成 `SpladePooling(max, relu)`，直接在 8192 維潛在空間做稀疏檢索。
   - **ColBERT：** 透過 [**PyLate**](https://github.com/lightonai/pylate) 在 LightOn AI 的 [**MS MARCO BGE-Gemma**](https://huggingface.co/datasets/lightonai/ms-marco-en-bge-gemma) 資料集上蒸餾出詞元級表徵。

---

## 真正令人興奮的願景：不是「為了小而小」，而是讓「領域專用模型」變得超容易

如果整篇官方文章你只能記住一句話，請記住這句：

> *「Atto 不只是為了做出更小的嵌入模型，而是要讓『領域專用模型』在實務上真正可行。」*

多數企業根本不需要一顆包山包海、懂全球八卦的巨型通用模型。醫院只需要懂臨床病歷與藥名；律所只需要懂法條與判例；軟體團隊只需要懂自家 API 與錯誤碼。當底座模型只有 **357 KB 到 68 MB**、而且採用 **Apache-2.0** 授權時，組織完全可以為**法務文件、內部手冊、科學文獻、程式碼庫各自訓練並部署一顆專屬小模型**——不再被單一大模型綁死，也不用燒整排多卡 GPU 才能迭代。

更棒的是，[`modeling_atto.py`](https://huggingface.co/NeuML/atto-90k-2048d-embeddings/blob/main/modeling_atto.py) 裡其實已經內建 `AttoForMaskedLM` 與 `AttoForSequenceClassification`，意味著這套精簡底座未來也能輕鬆延伸到**意圖分類、路由判斷與超低延遲專用決策模型**！

---

## 30 秒上手：經官方模型卡驗證的 Python 程式碼

先安裝最新版套件（需 `txtai >= 9.0` 或 `sentence-transformers >= 6.0`）：

```bash
pip install -U txtai sentence-transformers
```

### 1. 密集向量語意搜尋（`atto-90k-2048d` 或超車 MiniLM 的 `atto-17m-8192d`）

```python
import txtai

# 可依需求改換 "neuml/atto-17m-8192d-embeddings"（贏過 MiniLM）或 "neuml/atto-14m-384d-embeddings"（精簡 384d）
model = "neuml/atto-90k-2048d-embeddings"

embeddings = txtai.Embeddings(
    path=model,
    content=True,
    vectors={"trust_remote_code": True},
)

docs = [
    "Moderate caffeine intake can help constrict dilated blood vessels during acute migraines.",
    "PostgreSQL VACUUM reclaims storage occupied by dead tuples under MVCC.",
    "NeuML Atto separates compact internal contextual processing from wide output expansion.",
]
embeddings.index(docs)

for hit in embeddings.search("How does Atto stay small yet accurate?", limit=2):
    print(hit)
```

也可以直接用 **Sentence-Transformers**：

```python
from sentence_transformers import SentenceTransformer

model = SentenceTransformer("neuml/atto-90k-2048d-embeddings", trust_remote_code=True)
vecs = model.encode(["query: compact semantic search", "document: NeuML Atto uses wide max pooling"])
print(vecs.shape)  # (2, 2048)
```

### 2. 潛在空間稀疏檢索（`atto-17m-8192d-sparse`，需 `txtai 9.0+`）

```python
import txtai

embeddings = txtai.Embeddings(
    sparse="neuml/atto-17m-8192d-sparse-embeddings",
    content=True,
    vectors={"trust_remote_code": True},
)
embeddings.index(["Sparse retrieval in an 8192d learned latent space without a 30K vocab head."])
print(embeddings.search("latent sparse retrieval"))
```

### 3. ColBERT 詞元級延遲互動與精排（`colbert-atto-840-8d` / `colbert-atto-950k-128d`）

```python
from sentence_transformers import MultiVectorEncoder

# 需 sentence-transformers >= 6.0.0；若要 MiniLM 等級精度可換成 "neuml/colbert-atto-950k-128d"
model = MultiVectorEncoder("neuml/colbert-atto-840-8d", trust_remote_code=True)

q_emb = model.encode_query("What is the capital of France?")
d_emb = model.encode_document([
    "Paris is the capital and largest city of France.",
    "Berlin is the capital of Germany.",
])
print(q_emb.shape, d_emb[0].shape)
print(model.similarity(q_emb, d_emb))  # MaxSim 詞元延遲互動分數
```

---

### 官方原始來源與驗證連結

<p class="mfig-source-note"><span class="mfig-source-label">驗證來源</span> 本文所有參數量、內部張量維度、safetensors 權重大小、BEIR nDCG@10 分數與程式碼範例，皆直接核對自官方一級來源：<a href="https://huggingface.co/blog/neuml/introducing-atto">Atto: Rethinking Compact Embedding Models（NeuML HF 官方部落格）</a> · <a href="https://huggingface.co/collections/NeuML/atto-models">NeuML Atto 模型合集（36 個權重）</a> · <a href="https://huggingface.co/NeuML/atto-90k-2048d-embeddings"><code>atto-90k-2048d-embeddings</code></a> · <a href="https://huggingface.co/NeuML/atto-17m-8192d-embeddings"><code>atto-17m-8192d-embeddings</code></a> · <a href="https://huggingface.co/NeuML/atto-17m-8192d-sparse-embeddings"><code>atto-17m-8192d-sparse-embeddings</code></a> · <a href="https://huggingface.co/NeuML/colbert-atto-840-8d"><code>colbert-atto-840-8d</code></a> · <a href="https://huggingface.co/NeuML/colbert-atto-950k-128d"><code>colbert-atto-950k-128d</code></a> · <a href="https://huggingface.co/NeuML/atto-90k-2048d-embeddings/blob/main/modeling_atto.py"><code>modeling_atto.py</code></a> · <a href="https://github.com/neuml/txtai"><code>neuml/txtai</code></a> · <a href="https://github.com/neuml/txtai/blob/master/examples/benchmarks.py"><code>txtai/examples/benchmarks.py</code></a> · <a href="https://github.com/lightonai/pylate">PyLate</a> · <a href="https://huggingface.co/lightonai/denseon">LightOn DenseOn</a> · <a href="https://huggingface.co/datasets/bclavie/msmarco-500k-triplets">MS MARCO 500K Triplets</a> · <a href="https://huggingface.co/datasets/lightonai/ms-marco-en-bge-gemma">MS MARCO BGE-Gemma</a> · BEIR（<a href="https://huggingface.co/datasets/BeIR/arguana">ArguAna</a>、<a href="https://huggingface.co/datasets/BeIR/nfcorpus">NFCorpus</a>、<a href="https://huggingface.co/datasets/BeIR/scifact">SciFact</a>）。</p>

<script defer src="/js/neuml-atto-demo.js"></script>
