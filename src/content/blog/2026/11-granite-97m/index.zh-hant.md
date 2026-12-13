---
title: "IBM Granite 97M 超白話全解析：只有 93 MB，卻能一口氣讀完 64 頁文件、通曉 200+ 語言、高知識密度的嵌入模型"
description: "超級好懂的 Hugging Face ibm-granite/granite-embedding-97m-multilingual-r2 深度指南：內含兩個可操作 HTML/CSS/JS 互動實驗室、單色編輯架構圖、IBM 官方實測基準與開箱即用程式碼。"
pubDate: 2026-11-30T01:03:36+01:00
category: "AI"
tags: ["Granite", "Embeddings", "Hugging Face", "RAG", "ModernBERT", "Multilingual"]
keywords: ["IBM Granite 97M", "granite-embedding-97m-multilingual-r2", "多語言嵌入模型", "MTEB Multilingual", "ModernBERT", "長上下文 RAG", "Hugging Face", "MLOps", "AI 工程師", "Production AI"]
featured: false
author: "Alex.Hsiao"
readTime: "11 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "IBM Granite Embedding Multilingual R2 官方發表主視覺，強調 97M 精簡版在 MTEB 多語言檢索拿下 60.3 分（100M 以下全球第一、領先同級 +9.4 分）、支援 32,768 tokens 長上下文與 200+ 語言並採用 Apache 2.0 授權"
---

# IBM Granite 97M 超白話全解析：只有 93 MB，卻能一口氣讀完 64 頁文件、通曉 200+ 語言、高知識密度的嵌入模型

如果你在 Hugging Face 看到 **`ibm-granite/granite-embedding-97m-multilingual-r2`** 衝上熱門，心裡閃過一個念頭：「現在動輒幾百 B 參數的大模型滿街跑，一個才 9,700 萬參數（97M）的小模型到底能幹嘛？」——先打破一個最常見的誤會：**Granite 97M 不是聊天機器人，它是超高速、懂 200 多種語言的「語意圖書館員」。**

你可以這樣想像：像 Claude、Gemini、GPT 這種大型語言模型，就像是才華洋溢的教授，負責寫報告、做推理；但在教授動筆回答你公司內部 50 萬份 PDF、客服工單與程式碼庫的問題之前，得先有一個人衝進檔案室，在幾毫秒內把最關鍵的那三頁翻出來——而且不管你用英文提問、答案卻藏在日文維基或 Python 原始碼裡，他都能精準撈出。**這位圖書館員就是「文字嵌入模型（Embedding Model）」**，而 **Granite Embedding 97M Multilingual R2** 正是目前全球 100M 參數以下開源多語言檢索的冠軍。

<div class="g97-tldr">
  <span class="g97-tldr-kicker">30 秒懶人包 // 為什麼 97M 小模型反而這麼重要？</span>
  <h3 class="g97-tldr-title">一句話看懂 Granite 97M</h3>
  <p>IBM 於 2026 年 4 月 29 日以 <strong>Apache 2.0 授權</strong>開源（且刻意排除非商用的 MS-MARCO 資料集），<code>granite-embedding-97m-multilingual-r2</code> 能把 <strong>200+ 語言</strong>、長達 <strong>32,768 tokens（約 64 頁）</strong>的文章或程式碼壓成一組精簡的 <strong>384 維語意向量</strong>；它在 <strong>MTEB 多語言檢索拿下 60.3 分</strong>（狠甩同級 <code>multilingual-e5-small</code> 高達 +9.4 分），官方 INT8 ONNX/OpenVINO 檔只有 <strong>93.7 MB</strong>——輕到一般筆電 CPU 甚至邊緣裝置都能離線秒跑。</p>
</div>

<p class="mfig-source-note"><span class="mfig-source-label">官方原文連結</span> <a href="https://huggingface.co/ibm-granite/granite-embedding-97m-multilingual-r2">Hugging Face 模型頁 (97M R2)</a> · <a href="https://huggingface.co/blog/ibm-granite/granite-embedding-multilingual-r2">IBM 官方發表部落格</a> · <a href="https://arxiv.org/abs/2605.13521">技術論文 (arXiv:2605.13521)</a> · <a href="https://github.com/ibm-granite/granite-embedding-models">GitHub 專案庫</a> · <a href="https://www.ibm.com/granite/docs/models/embedding/">IBM Granite 官方文件</a> · <a href="https://huggingface.co/spaces/mteb/leaderboard">MTEB 排行榜</a></p>

在拆解底層架構前，先動手玩玩看下方的 **互動實驗室 01**。切換 Granite 97M 在 Hugging Face 上真實存在的權重格式（`INT8 ONNX`、`Q8_0 GGUF`、`BF16 PyTorch`、`FP32 ONNX`，或對照 `311M` 大哥），再拖動文件數滑桿，直接感受「97M + 384 維」在真實硬體上有多省空間、多快！

<section class="g97-lab" data-g97-calc data-lang="zh-hant" aria-labelledby="g97-lab1-title">
  <div class="g97-lab-head">
    <div>
      <span class="g97-lab-kicker">LIVE INTERACTIVE LAB // 01 · 模型體積與向量資料庫試算器</span>
      <h3 class="g97-lab-title" id="g97-lab1-title">「97M 參數 + 384 維向量」在真實專案裡到底多省資源？</h3>
      <p class="g97-lab-sub">所有檔案大小與單卡 H100 吞吐量皆直接取自 Hugging Face 官方儲存庫與 <code>arXiv:2605.13521</code> 論文實測。</p>
    </div>
    <span class="g97-lab-badge">INTERACTIVE · HTML/CSS/JS</span>
  </div>
  <span class="g97-section-label">1. 選擇模型與量化格式</span>
  <div class="g97-chip-row" role="group" aria-label="選擇模型與量化格式">
    <button type="button" class="g97-chip" data-g97-model="int8" aria-pressed="true">97M · INT8 ONNX (93.7 MB)</button>
    <button type="button" class="g97-chip" data-g97-model="gguf" aria-pressed="false">97M · GGUF Q8_0 (109.7 MB)</button>
    <button type="button" class="g97-chip" data-g97-model="bf16" aria-pressed="false">97M · BF16 PyTorch (185.9 MB)</button>
    <button type="button" class="g97-chip" data-g97-model="fp32" aria-pressed="false">97M · FP32 ONNX (371.9 MB)</button>
    <button type="button" class="g97-chip" data-g97-model="m311" aria-pressed="false">對照組：311M · BF16 (~593 MB)</button>
  </div>
  <div class="g97-controls-grid">
    <div>
      <div class="g97-slider-head">
        <span class="g97-section-label">2. 知識庫文件總數</span>
        <span class="g97-slider-val" data-g97-docs-val>1M 份文件</span>
      </div>
      <input type="range" class="g97-range" data-g97-docs min="0" max="7" step="1" value="5" aria-label="知識庫文件總數" />
      <div class="g97-range-ticks"><span>10K</span><span>50K</span><span>100K</span><span>250K</span><span>500K</span><span>1M</span><span>5M</span><span>10M</span></div>
    </div>
    <div>
      <span class="g97-section-label">3. 向量索引儲存精度</span>
      <div class="g97-chip-row" role="group" aria-label="向量索引儲存精度">
        <button type="button" class="g97-chip" data-g97-prec="4" aria-pressed="true">FP32 (4 B/維)</button>
        <button type="button" class="g97-chip" data-g97-prec="2" aria-pressed="false">FP16 (2 B/維)</button>
        <button type="button" class="g97-chip" data-g97-prec="1" aria-pressed="false">INT8 (1 B/維)</button>
      </div>
    </div>
  </div>
  <div class="g97-metrics-grid">
    <div class="g97-metric g97-metric--ink">
      <span class="g97-metric-k">模型下載大小</span>
      <span class="g97-metric-v" data-g97-out="size">—</span>
      <p class="g97-metric-note" data-g97-out="size-note">—</p>
    </div>
    <div class="g97-metric">
      <span class="g97-metric-k">向量索引記憶體</span>
      <span class="g97-metric-v" data-g97-out="idx">—</span>
      <p class="g97-metric-note" data-g97-out="idx-note">—</p>
    </div>
    <div class="g97-metric">
      <span class="g97-metric-k">單張 H100 建索引耗時</span>
      <span class="g97-metric-v" data-g97-out="time">—</span>
      <p class="g97-metric-note" data-g97-out="time-note">—</p>
    </div>
    <div class="g97-metric">
      <span class="g97-metric-k">MTEB 多語言分數</span>
      <span class="g97-metric-v" data-g97-out="mteb">—</span>
      <p class="g97-metric-note" data-g97-out="mteb-note">—</p>
    </div>
  </div>
  <div class="g97-bars-box">
    <span class="g97-section-label">同等文件量下的原始向量庫體積比較</span>
    <div data-g97-bars></div>
  </div>
  <div class="g97-fit-strip" data-g97-fit aria-label="硬體適配度"></div>
  <p class="g97-analogy" data-g97-analogy></p>
  <div class="g97-lab-foot">
    <span>LAB 01 · 官方 HF 檔案大小與 H100 實測吞吐量</span>
    <span>384 維比 768 維省 2× · 比 1536 維省 4× 記憶體</span>
  </div>
</section>

---

## 1. 揭開「97M 參數」的秘密：每個 Token 真正參與運算的只有 28.3M！

多數開發者聽到「9,700 萬參數」，直覺會以為每讀入一個字，電腦就得乘上 9,700 萬次權重。**其實根本不是這樣——看懂這件事，你就瞬間明白 Granite 97M 為什麼既能看懂 200+ 語言、速度又快得像飛一樣。**

翻開官方 `config.json` 與論文 `arXiv:2605.13521` 的 Table 1，Granite 97M 精確的總參數為 **`97,441,152`**，但拆開來看其實分成兩個截然不同的部分：

1. **`69.12M` 參數（佔 71%）全放在 18 萬字的「多語言詞彙查表」裡**（`180,000 × 384`）。你可以把它想成一本放進記憶體裡的 200 國語言大字典——每當一個詞進來，模型只做一次 **`O(1)` 陣列查表**，幾乎不耗任何浮點運算！
2. **真正負責矩陣乘法運算的，只有 `28.32M` 參數（佔 29%）的 12 層 ModernBERT 骨幹**（隱藏維度 `384`、`12` 個注意力頭、`SiLU` 激活函數、`1536` 維 FFN）。換句話說，跑起來的體感運算量跟一個 28M 的超迷你模型差不多！

那為什麼它還能一口氣讀完 **32,768 tokens**（比上一代 R1 的 512 tokens 暴增 **64 倍**），卻不會因為傳統注意力機制的平方複雜度而卡死？秘訣就在 **ModernBERT 的 3:1 交替注意力（Alternating Attention，`global_attn_every_n_layers = 3`）**：

- 12 層裡面，只有 **4 層**（`L0、L3、L6、L9`）開啟**全局注意力（Global Attention）**，一次看整篇 32,768 tokens 的上下文（搭配旋轉位置編碼 `global_rope_theta = 150,000`）。
- 其餘 **8 層**（`L1、L2、L4、L5、L7、L8、L10、L11`）只看前後 **128 tokens 的局部滑動視窗（Local Sliding Window）**，算起來飛快無比！

<figure class="mfig-fig">
  <figcaption>
    <div class="mfig-tag">FIG 01 // 架構透視圖</div>
    <div class="mfig-fig-title">為什麼 Granite 97M 跑起來像 28M 小模型？</div>
    <p class="mfig-fig-sub">71% 權重屬於 O(1) 查詢的 180K 多語言字典；真正逐 Token 運算的只有 12 層交替式 ModernBERT（28.3M 活躍參數）。</p>
  </figcaption>
  <div class="mfig-scroll">
    <svg class="mfig-svg" viewBox="0 0 760 350" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Granite 97M 參數分配與 12 層交替注意力架構圖">
      <rect x="1" y="1" width="758" height="348" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.7" />
      <text x="24" y="32" font-size="9.5" font-weight="600" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, monospace">參數結構 (總計 97,441,152 · BF16 = 185.9 MB · INT8 = 93.7 MB)</text>
      <rect x="24" y="46" width="505" height="46" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="0.8" />
      <text x="38" y="66" font-size="11.5" font-weight="700" fill="#1C1C1A">69.12M (71%) — 180K 多語言詞彙查表 (180,000 × 384)</text>
      <text x="38" y="83" font-size="10" fill="#4A4944">每個 Token 只做一次 O(1) 記憶體查表 · 幾乎零浮點運算</text>
      <rect x="529" y="46" width="207" height="46" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="0.8" />
      <text x="541" y="66" font-size="11" font-weight="700" fill="#F0EFEB">28.32M (29%) — 活躍算力核心</text>
      <text x="541" y="83" font-size="10" fill="#C9C7BD">僅 12 層 ModernBERT 運算</text>
      <text x="24" y="114" font-size="10" fill="#65645E">從 311M 大哥剪枝而來：詞表 262K → 180K · 層數 22 → 12 · 維度 768 → 384 · SiLU FFN (1,536) · 經多教師知識蒸餾補回精度</text>
      <line x1="24" y1="132" x2="736" y2="132" stroke="#DEDDD6" stroke-width="0.7" />
      <text x="24" y="156" font-size="9.5" font-weight="600" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, monospace">前向推論流程 — 12 層交替注意力如何高速吞下 32,768 TOKENS</text>
      <rect x="24" y="172" width="144" height="122" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.8" />
      <text x="36" y="194" font-size="9.5" font-weight="600" fill="#65645E" font-family="JetBrains Mono, monospace">01 · 輸入文字</text>
      <text x="36" y="216" font-size="12.5" font-weight="700" fill="#1C1C1A">文章或程式碼</text>
      <text x="36" y="236" font-size="10.5" fill="#4A4944">支援 200+ 種語言</text>
      <text x="36" y="253" font-size="10.5" fill="#4A4944">最長 32,768 tokens</text>
      <text x="36" y="278" font-size="9.5" font-weight="600" fill="#65645E" font-family="JetBrains Mono, monospace">180K 專屬分詞器</text>
      <line x1="168" y1="233" x2="195" y2="233" stroke="#1C1C1A" stroke-width="1.0" />
      <polygon points="195,229 202,233 195,237" fill="#1C1C1A" />
      <rect x="202" y="172" width="356" height="122" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="0.9" />
      <text x="216" y="193" font-size="9.5" font-weight="700" fill="#1C1C1A" font-family="JetBrains Mono, monospace">02 · 12 層 MODERNBERT（每 3 層穿插 1 次全局注意力）</text>
      <rect x="216" y="206" width="23" height="44" fill="#1C1C1A" /><text x="227.5" y="231" text-anchor="middle" font-size="8.5" font-weight="700" fill="#F0EFEB" font-family="JetBrains Mono, monospace">L0</text>
      <rect x="244" y="206" width="23" height="44" fill="#E8E7E1" stroke="#8F8E88" stroke-width="0.7" /><text x="255.5" y="231" text-anchor="middle" font-size="8.5" font-weight="600" fill="#1C1C1A" font-family="JetBrains Mono, monospace">L1</text>
      <rect x="272" y="206" width="23" height="44" fill="#E8E7E1" stroke="#8F8E88" stroke-width="0.7" /><text x="283.5" y="231" text-anchor="middle" font-size="8.5" font-weight="600" fill="#1C1C1A" font-family="JetBrains Mono, monospace">L2</text>
      <rect x="300" y="206" width="23" height="44" fill="#1C1C1A" /><text x="311.5" y="231" text-anchor="middle" font-size="8.5" font-weight="700" fill="#F0EFEB" font-family="JetBrains Mono, monospace">L3</text>
      <rect x="328" y="206" width="23" height="44" fill="#E8E7E1" stroke="#8F8E88" stroke-width="0.7" /><text x="339.5" y="231" text-anchor="middle" font-size="8.5" font-weight="600" fill="#1C1C1A" font-family="JetBrains Mono, monospace">L4</text>
      <rect x="356" y="206" width="23" height="44" fill="#E8E7E1" stroke="#8F8E88" stroke-width="0.7" /><text x="367.5" y="231" text-anchor="middle" font-size="8.5" font-weight="600" fill="#1C1C1A" font-family="JetBrains Mono, monospace">L5</text>
      <rect x="384" y="206" width="23" height="44" fill="#1C1C1A" /><text x="395.5" y="231" text-anchor="middle" font-size="8.5" font-weight="700" fill="#F0EFEB" font-family="JetBrains Mono, monospace">L6</text>
      <rect x="412" y="206" width="23" height="44" fill="#E8E7E1" stroke="#8F8E88" stroke-width="0.7" /><text x="423.5" y="231" text-anchor="middle" font-size="8.5" font-weight="600" fill="#1C1C1A" font-family="JetBrains Mono, monospace">L7</text>
      <rect x="440" y="206" width="23" height="44" fill="#E8E7E1" stroke="#8F8E88" stroke-width="0.7" /><text x="451.5" y="231" text-anchor="middle" font-size="8.5" font-weight="600" fill="#1C1C1A" font-family="JetBrains Mono, monospace">L8</text>
      <rect x="468" y="206" width="23" height="44" fill="#1C1C1A" /><text x="479.5" y="231" text-anchor="middle" font-size="8.5" font-weight="700" fill="#F0EFEB" font-family="JetBrains Mono, monospace">L9</text>
      <rect x="496" y="206" width="23" height="44" fill="#E8E7E1" stroke="#8F8E88" stroke-width="0.7" /><text x="507.5" y="231" text-anchor="middle" font-size="8.5" font-weight="600" fill="#1C1C1A" font-family="JetBrains Mono, monospace">L10</text>
      <rect x="524" y="206" width="23" height="44" fill="#E8E7E1" stroke="#8F8E88" stroke-width="0.7" /><text x="535.5" y="231" text-anchor="middle" font-size="8.5" font-weight="600" fill="#1C1C1A" font-family="JetBrains Mono, monospace">L11</text>
      <rect x="216" y="266" width="10" height="10" fill="#1C1C1A" />
      <text x="232" y="275" font-size="9.5" font-weight="600" fill="#1C1C1A">全局注意力 (4 層 · RoPE θ=150K)</text>
      <rect x="414" y="266" width="10" height="10" fill="#E8E7E1" stroke="#8F8E88" stroke-width="0.7" />
      <text x="430" y="275" font-size="9.5" fill="#4A4944">局部 128-tok 視窗 (8 層)</text>
      <line x1="558" y1="233" x2="585" y2="233" stroke="#1C1C1A" stroke-width="1.0" />
      <polygon points="585,229 592,233 585,237" fill="#1C1C1A" />
      <rect x="592" y="172" width="144" height="122" fill="#1C1C1A" />
      <text x="604" y="194" font-size="9.5" font-weight="600" fill="#8F8E88" font-family="JetBrains Mono, monospace">03 · 輸出向量</text>
      <text x="604" y="216" font-size="12.5" font-weight="700" fill="#F0EFEB">384 維向量</text>
      <text x="604" y="236" font-size="10.5" fill="#DCDAD2">CLS Token 池化</text>
      <text x="604" y="253" font-size="10.5" fill="#DCDAD2">L2 正規化輸出</text>
      <text x="604" y="278" font-size="9.5" font-weight="600" fill="#B3B0A4" font-family="JetBrains Mono, monospace">1.5 KB (FP32) / 768 B</text>
      <line x1="24" y1="314" x2="736" y2="314" stroke="#DEDDD6" stroke-width="0.7" />
      <text x="24" y="332" font-size="9" font-weight="600" letter-spacing="0.05em" fill="#65645E" font-family="JetBrains Mono, monospace">FIG 01 · 依 CONFIG.JSON 與 ARXIV:2605.13521 繪製 · 原生相容 FLASH ATTENTION 2.0</text>
    </svg>
  </div>
  <div class="mfig-fig-src">單色編輯架構圖 · 資料來源：IBM-GRANITE/GRANITE-EMBEDDING-97M-MULTILINGUAL-R2</div>
</figure>

**給工程師的量化避坑小知識：** 正因為 71% 參數都在詞彙表裡，如果你在社群看到有些自動化 4-bit 量化腳本（例如 `onnx-community` 的 `model_q4.onnx` 高達 `280.8 MB`），會發現它居然比 INT8 還大！原因正是它只把 28M 的線性層壓成 4-bit，卻把 69M 詞表留在 FP32。**直接使用 IBM 官方打包好的 `onnx/model_quint8_avx2.onnx`（93.7 MB）或 `openvino/openvino_model_qint8_quantized.bin`（93.4 MB）才是最精簡的黃金版本！**

<figure class="fig">
  <img src="/images/granite-97m/fig02-r1-to-r2-changes.avif" alt="IBM 官方對照表：從 R1 XLM-RoBERTa 升級到 R2 ModernBERT 97M 精簡版與 311M 旗艦版的完整架構變化" width="1200" height="589" loading="lazy" />
  <figcaption>IBM 官方整理 R1（XLM-RoBERTa、512 tokens）到 R2（ModernBERT、32,768 tokens、交替式全局注意力、RoPE、9 種程式語言檢索，以及零 MS-MARCO 的 Apache 2.0 企業級合規訓練資料）的完整升級對照。來源：<a href="https://huggingface.co/blog/ibm-granite/granite-embedding-multilingual-r2">IBM Granite Hugging Face 官方部落格</a>。</figcaption>
</figure>

---

## 2. 跨語言搜尋怎麼做到「免翻譯直接命中」？

Granite 97M 採用 **雙編碼器（Bi-Encoder）** 設計：你可以先在離線狀態把 100 萬份文件跑過一次模型，把每篇產出的 384 維向量存進向量資料庫（Qdrant、Milvus、pgvector 或 SQLite-vec）；等使用者真的來搜尋時，只要把短短一句問題送進同一個模型，算一下向量之間的 **餘弦相似度（Cosine Similarity）** 就能毫秒回傳。

由於 IBM 透過**多教師知識蒸餾**與**跨語言對比學習**強化了 52 種核心語言與 9 種程式語言（Python、Go、Java、JavaScript、PHP、Ruby、SQL、C、C++），不同語言裡表達同一個意思的句子會被推到同一個語意座標上。而且跟舊版 E5 / BGE 不同，**使用 Granite 97M 完全不需要在前面硬加 `"query: "` 或 `"passage: "` 前綴詞！**

<figure class="mfig-fig">
  <figcaption>
    <div class="mfig-tag">FIG 02 // 雙編碼器檢索流程</div>
    <div class="mfig-fig-title">百萬文件離線算一次，跨語言提問毫秒命中</div>
    <p class="mfig-fig-sub">英文提問直接命中日文段落（0.8869）、德文提問命中英文資料（0.9577）、日文提問命中德文條目（0.9112），完全不需先翻譯。</p>
  </figcaption>
  <div class="mfig-scroll">
    <svg class="mfig-svg" viewBox="0 0 760 320" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="雙編碼器跨語言檢索流程與官方驗證餘弦相似度分數">
      <rect x="1" y="1" width="758" height="318" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.7" />
      <text x="24" y="30" font-size="9.5" font-weight="600" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, monospace">BI-ENCODER 雙編碼器架構 — 同一套 97M 權重，離線建庫與即時查詢分軌並行</text>
      <rect x="24" y="48" width="186" height="88" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.8" />
      <text x="36" y="68" font-size="9" font-weight="600" fill="#65645E" font-family="JetBrains Mono, monospace">離線建立索引（只算一次）</text>
      <text x="36" y="88" font-size="12" font-weight="700" fill="#1C1C1A">文件 · PDF · 程式碼</text>
      <text x="36" y="106" font-size="10" fill="#4A4944">日 / 英 / 德 / 中 / Python</text>
      <text x="36" y="122" font-size="10" fill="#65645E">單篇最長 32,768 tokens</text>
      <rect x="24" y="162" width="186" height="88" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="0.8" />
      <text x="36" y="182" font-size="9" font-weight="700" fill="#1C1C1A" font-family="JetBrains Mono, monospace">即時使用者提問</text>
      <text x="36" y="202" font-size="11.5" font-weight="700" fill="#1C1C1A">「日本最高的山是哪座？」</text>
      <text x="36" y="220" font-size="10" fill="#4A4944">支援 200+ 語言自由提問</text>
      <text x="36" y="236" font-size="10" fill="#65645E">免加 query:/passage: 前綴</text>
      <line x1="210" y1="92" x2="245" y2="92" stroke="#1C1C1A" stroke-width="1.0" />
      <polygon points="245,88 252,92 245,96" fill="#1C1C1A" />
      <line x1="210" y1="206" x2="245" y2="206" stroke="#1C1C1A" stroke-width="1.0" />
      <polygon points="245,202 252,206 245,210" fill="#1C1C1A" />
      <rect x="252" y="48" width="152" height="202" fill="#1C1C1A" />
      <text x="328" y="78" text-anchor="middle" font-size="9" font-weight="600" fill="#8F8E88" font-family="JetBrains Mono, monospace">共用權重</text>
      <text x="328" y="104" text-anchor="middle" font-size="13" font-weight="800" fill="#F0EFEB">Granite 97M R2</text>
      <text x="328" y="123" text-anchor="middle" font-size="10.5" fill="#DCDAD2">ModernBERT 雙編碼器</text>
      <line x1="272" y1="142" x2="384" y2="142" stroke="#4A4944" stroke-width="0.8" stroke-dasharray="3 3" />
      <text x="328" y="166" text-anchor="middle" font-size="10.5" font-weight="700" fill="#F0EFEB" font-family="JetBrains Mono, monospace">93.7 MB (INT8)</text>
      <text x="328" y="186" text-anchor="middle" font-size="10" fill="#C9C7BD">28.3M 活躍運算參數</text>
      <text x="328" y="205" text-anchor="middle" font-size="10" fill="#C9C7BD">384 維 CLS + L2 正規化</text>
      <text x="328" y="229" text-anchor="middle" font-size="9.5" fill="#8F8E88" font-family="JetBrains Mono, monospace">2,534 份/秒 (H100)</text>
      <line x1="404" y1="92" x2="439" y2="92" stroke="#1C1C1A" stroke-width="1.0" />
      <polygon points="439,88 446,92 439,96" fill="#1C1C1A" />
      <line x1="404" y1="206" x2="439" y2="206" stroke="#1C1C1A" stroke-width="1.0" />
      <polygon points="439,202 446,206 439,210" fill="#1C1C1A" />
      <rect x="446" y="48" width="290" height="202" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="0.9" />
      <text x="460" y="70" font-size="9.5" font-weight="700" fill="#1C1C1A" font-family="JetBrains Mono, monospace">官方實測跨語言餘弦相似度</text>
      <text x="460" y="96" font-size="10.5" font-weight="600" fill="#1C1C1A">英文問句 ↔ 日文富士山段落</text>
      <rect x="460" y="103" width="206" height="10" fill="#E8E7E1" stroke="#DEDDD6" stroke-width="0.7" />
      <rect x="460" y="103" width="183" height="10" fill="#1C1C1A" />
      <text x="722" y="112" text-anchor="end" font-size="11" font-weight="800" fill="#1C1C1A" font-family="JetBrains Mono, monospace">0.8869</text>
      <text x="460" y="141" font-size="10.5" font-weight="600" fill="#1C1C1A">德文問句 ↔ 英文歌曲介紹</text>
      <rect x="460" y="148" width="206" height="10" fill="#E8E7E1" stroke="#DEDDD6" stroke-width="0.7" />
      <rect x="460" y="148" width="197" height="10" fill="#1C1C1A" />
      <text x="722" y="157" text-anchor="end" font-size="11" font-weight="800" fill="#1C1C1A" font-family="JetBrains Mono, monospace">0.9577</text>
      <text x="460" y="186" font-size="10.5" font-weight="600" fill="#1C1C1A">日文問句 ↔ 德文柏林條目</text>
      <rect x="460" y="193" width="206" height="10" fill="#E8E7E1" stroke="#DEDDD6" stroke-width="0.7" />
      <rect x="460" y="193" width="188" height="10" fill="#1C1C1A" />
      <text x="722" y="202" text-anchor="end" font-size="11" font-weight="800" fill="#1C1C1A" font-family="JetBrains Mono, monospace">0.9112</text>
      <text x="460" y="232" font-size="9.5" fill="#65645E">不相關跨語言配對僅 0.64 – 0.75，區分度極為明顯</text>
      <line x1="24" y1="274" x2="736" y2="274" stroke="#DEDDD6" stroke-width="0.7" />
      <text x="24" y="294" font-size="9" font-weight="600" letter-spacing="0.05em" fill="#65645E" font-family="JetBrains Mono, monospace">FIG 02 · 數據完全取自 IBM-GRANITE/GRANITE-EMBEDDING-97M-MULTILINGUAL-R2 官方模型卡實測輸出</text>
    </svg>
  </div>
  <div class="mfig-fig-src">單色編輯架構圖 · 資料來源：官方 MODEL CARD 實測矩陣</div>
</figure>

接著動手操作 **互動實驗室 02**：分頁 A 帶你實測官方跨語言餘弦相似度矩陣，分頁 B 則把論文 Table 14 的 LongEmbed 長文本曲線做成互動滑桿，讓你親眼見證從 `512` 拉到 `32,768` tokens 時，檢索準確度是如何一路狂飆的！

<section class="g97-lab" data-g97-sim data-lang="zh-hant" aria-labelledby="g97-lab2-title">
  <div class="g97-lab-head">
    <div>
      <span class="g97-lab-kicker">LIVE INTERACTIVE LAB // 02 · 跨語言配對與 32K 長文本互動檢視器</span>
      <h3 class="g97-lab-title" id="g97-lab2-title">實測跨語言檢索分數與 512 → 32,768 Tokens 長度曲線</h3>
      <p class="g97-lab-sub">切換分頁體驗官方模型卡真實餘弦矩陣，以及 arXiv Table 14 的長文件檢索實測分數。</p>
    </div>
    <span class="g97-lab-badge">100% 官方實測數據</span>
  </div>
  <div class="g97-tabs" role="tablist" aria-label="實驗室 02 模式切換">
    <button type="button" class="g97-chip" role="tab" data-g97-tab="sim" aria-selected="true">分頁 A · 跨語言餘弦相似度矩陣</button>
    <button type="button" class="g97-chip" role="tab" data-g97-tab="ctx" aria-selected="false">分頁 B · 512 → 32,768 長度滑桿</button>
  </div>
  <div class="g97-panel" data-g97-panel="sim">
    <span class="g97-section-label">點選任一語言的提問，觀察它對三段外語文件的官方實測相似度</span>
    <div class="g97-chip-row" role="group" aria-label="選擇提問語言">
      <button type="button" class="g97-chip" data-g97-query="0" aria-pressed="true">[EN] Tallest mountain in Japan?</button>
      <button type="button" class="g97-chip" data-g97-query="1" aria-pressed="false">[DE] Wer hat Achy Breaky Heart…</button>
      <button type="button" class="g97-chip" data-g97-query="2" aria-pressed="false">[JA] ドイツの首都はどこ？</button>
    </div>
    <div class="g97-sim-query-box">
      <span class="g97-sim-qtag" data-g97-qtag>QUERY</span>
      <p class="g97-sim-qtext" data-g97-qtext>—</p>
    </div>
    <div class="g97-passage-list" data-g97-passages></div>
  </div>
  <div class="g97-panel" data-g97-panel="ctx" hidden>
    <div class="g97-slider-head">
      <span class="g97-section-label">拖動最大輸入長度（arXiv:2605.13521 Table 14 · LongEmbed 6 項長文任務）</span>
      <span class="g97-slider-val" data-g97-ctx-val>32,768 tokens</span>
    </div>
    <input type="range" class="g97-range" data-g97-ctx-slider min="0" max="6" step="1" value="6" aria-label="最大輸入長度" />
    <div class="g97-range-ticks"><span>512</span><span>1K</span><span>2K</span><span>4K</span><span>8K</span><span>16K</span><span>32K</span></div>
    <div class="g97-ctx-grid" style="margin-top:14px;">
      <div class="g97-metric g97-metric--ink">
        <span class="g97-metric-k">Granite 97M R2</span>
        <span class="g97-metric-v" data-g97-ctx="g97">65.5</span>
        <p class="g97-metric-note">97M 參數 · 原生 32K</p>
      </div>
      <div class="g97-metric">
        <span class="g97-metric-k">Granite 311M R2</span>
        <span class="g97-metric-v" data-g97-ctx="g311">71.7</span>
        <p class="g97-metric-note">311M 參數 · 原生 32K</p>
      </div>
      <div class="g97-metric">
        <span class="g97-metric-k">gte-multilingual-base</span>
        <span class="g97-metric-v" data-g97-ctx="gte">62.1*</span>
        <p class="g97-metric-note" data-g97-ctx="gte-note">上限卡在 8,192 tokens</p>
      </div>
    </div>
    <p class="g97-analogy" data-g97-ctx-note></p>
  </div>
  <div class="g97-lab-foot">
    <span>LAB 02 · 官方模型卡矩陣與 ARXIV TABLE 14 實測</span>
    <span>免翻譯 · 免前綴詞</span>
  </div>
</section>

---

## 3. 官方基準實測：跨三個量級「以小搏大」

為什麼 RAG 與搜尋工程師這麼快就盯上 Granite 97M？看下面這張 IBM 官方的「速度 vs. 品質」帕累托散佈圖就一目了然：**Granite 97M 不只把同為 100M 以下的對手甩在後頭，甚至直接越級打贏 305M 參數的 `gte-multilingual-base` 與 `snowflake-arctic-embed-m-v2.0`，同時體積小了 3 倍、單張 H100 吞吐量高達 `2,534 份/秒`**（在 `transformers 4.57.6` 啟用完整 ModernBERT unpadding 時甚至上看 `3,268 spans/s`，見論文附錄 Table 12）。

<figure class="fig">
  <img src="/images/granite-97m/fig01-speed-vs-quality.avif" alt="IBM 官方單卡 NVIDIA H100 速度與品質帕累托散佈圖，顯示 granite-97m-r2 拿下 60.3 MTEB 多語言檢索分數與每秒 2,534 份文件吞吐量，領先 multilingual-e5-small 高達 +9.4 分" width="1200" height="680" loading="lazy" />
  <figcaption>單張 NVIDIA H100 的速度 vs. 品質帕累托前緣（512-token 切片）。<code>granite-97m-r2</code> 以 60.3 分、2,534 份/秒穩居 100M 以下冠軍（領先 <code>multilingual-e5-small</code> +9.4 分），並超越 305M 等級的 <code>gte-multilingual-base</code> 與 <code>snowflake-arctic-embed-m-v2.0</code>。來源：<a href="https://arxiv.org/abs/2605.13521">arXiv:2605.13521</a> / <a href="https://huggingface.co/blog/ibm-granite/granite-embedding-multilingual-r2">IBM Hugging Face 部落格</a>。</figcaption>
</figure>

以下完整彙整 `arXiv:2605.13521`（Table 5 與 Table 7）及官方模型卡的五大基準實測分數：

| 模型 | 參數量 | 向量維度 | MTEB 多語 (18) | MTEB 程式 (12) | MTEB 英文 (10) | LongEmbed (6) | RaR-b 推理 (17) | H100 速度 (份/秒) |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `granite-embedding-107m-multilingual` (R1) | 107M | 384 | 48.1 | 40.7 | 47.9 | 34.3 | 17.1 | 3,113 |
| `f2llm-v2-80m` | 80M | 320 | 50.1 | 68.0 | 47.5 | 31.7 | 17.9 | 2,190 |
| `multilingual-e5-small` | 96M | 384 | 50.9 | 51.3 | 46.5 | 38.8 | 20.3 | 2,604 |
| `snowflake-arctic-embed-m-v2.0` | 305M | 768 | 54.8 | 55.2 | 58.4 | 55.4 | 23.3 | 2,190 |
| `gte-multilingual-base` | 305M | 768 | 57.2 | 57.5 | 50.8 | 62.1 | 19.0 | 2,018 |
| **`granite-embedding-97m-multilingual-r2`** | **97M** | **384** | **60.3** | **60.4** | **50.1** | **65.5\*** | **24.9** | **2,534** |
| `embeddinggemma-300m` | 300M | 768 | 62.5 | 69.0 | 54.6 | 55.4 | 26.1 | 1,349 |
| `granite-embedding-311m-multilingual-r2` | 311M | 768 | 65.2 | 63.8 | 52.6 | 71.7 | 28.0 | 1,828 |

*\*說明：`65.5` 為官方模型卡與論文 Table 10/14 在完整 32,768 tokens 長度下的 LongEmbed 成績（Table 5 截斷至 8K 時為 `62.9`）。在 MIRACL 單語檢索（Table 11）中，中文（`zh`）從上一代 R1 107M 的 `52.02` 提升至 **`55.07`**，且 180K 分詞器對中日文壓縮效率極佳（Table 2 實測中文每詞僅 `0.86` tokens、日文 `0.82` tokens）。*

更驚人的是論文 Figure 1 把 OpenAI 商用 API `text-embedding-3-small` 放進同一張 5 大基準平均長條圖一起比：

<figure class="fig">
  <img src="/images/granite-97m/fig03-5bench-average.avif" alt="arXiv 2605.13521 官方 Figure 1：15 款多語言嵌入模型在 5 大基準的平均分數長條圖，granite-embedding-97m-multilingual-r2 以 50.2 分領先 OpenAI text-embedding-3-small 的 45.3 分" width="1200" height="682" loading="lazy" />
  <figcaption>論文 Figure 1 的 15 款多語言嵌入模型五大基準平均分數（點狀柱代表小於 120M 的輕量模型）。<code>granite-embedding-97m-multilingual-r2</code>（50.2）直接超越 OpenAI <code>text-embedding-3-small</code>（45.3）、<code>gte-multilingual-base</code>（47.3）、<code>snowflake-arctic-embed-m-v2.0</code>（48.0）與 <code>embeddinggemma-300m</code>（49.7）。來源：<a href="https://arxiv.org/abs/2605.13521">arXiv:2605.13521, Figure 1</a>。</figcaption>
</figure>

---

## 4. 5 分鐘複製貼上實戰（全數對齊官方模型卡）

以下程式碼全部直接驗證自 `ibm-granite/granite-embedding-97m-multilingual-r2` 官方文件，貼上就能跑。

### 方案 A：`sentence-transformers`（最快體驗跨語言檢索）

```bash
pip install -U sentence-transformers
# 若有新款 NVIDIA GPU，選配 Flash Attention 2 加速 32K 長文本：
# pip install flash-attn
```

```python
from sentence_transformers import SentenceTransformer, util

model = SentenceTransformer("ibm-granite/granite-embedding-97m-multilingual-r2")

queries = [
    "What is the tallest mountain in Japan?",          # 英文提問
    "Wer hat das Lied Achy Breaky Heart geschrieben?", # 德文提問
    "ドイツの首都はどこですか？",                            # 日文提問
]

passages = [
    "富士山は、静岡県と山梨県にまたがる活火山で、標高3776.12 mで日本最高峰の独立峰である。",
    "Achy Breaky Heart is a country song written by Don Von Tress. Originally titled Don't Tell My Heart and performed by The Marcy Brothers in 1991.",
    "Berlin ist die Hauptstadt und ein Land der Bundesrepublik Deutschland. Die Stadt ist mit rund 3,7 Millionen Einwohnern die bevölkerungsreichste Kommune Deutschlands.",
]

q_emb = model.encode(queries)
p_emb = model.encode(passages)
print(util.cos_sim(q_emb, p_emb))
# 對角線跨語精準命中：EN→JA 0.8869、DE→EN 0.9577、JA→DE 0.9112
```

### 方案 B：93.7 MB 筆電 CPU 飆速版（官方預轉 ONNX / OpenVINO INT8）

IBM 已經在官方儲存庫內附轉好的 ONNX 與 OpenVINO INT8 檔案，完全不用自己寫匯出腳本：

```python
from sentence_transformers import SentenceTransformer

# 1) 官方 ONNX INT8（93.7 MB，支援 CPU / CUDA / TensorRT / DirectML）
onnx_model = SentenceTransformer(
    "ibm-granite/granite-embedding-97m-multilingual-r2",
    backend="onnx",
    model_kwargs={"file_name": "onnx/model_quint8_avx2.onnx"},
)

# 2) 官方 OpenVINO INT8（93.4 MB，針對 Intel CPU 與內顯最佳化）
ov_model = SentenceTransformer(
    "ibm-granite/granite-embedding-97m-multilingual-r2",
    backend="openvino",
    model_kwargs={"file_name": "openvino/openvino_model_qint8_quantized.xml"},
)

vec = ov_model.encode(["用一般筆電 CPU 也能離線跑多語言 RAG 檢索"])
print(vec.shape)  # (1, 384)
```

### 方案 C：正式環境 API（`vLLM`）或免 Python 本機指令列（`llama.cpp`）

```bash
# 1) 用 vLLM 直接架設相容 OpenAI 格式的高併發 Embedding API
vllm serve ibm-granite/granite-embedding-97m-multilingual-r2 --task embed

# 2) 轉成 GGUF 交給 llama.cpp 執行（或直接抓社群打包好的 109.7 MB Q8_0 GGUF）
python convert_hf_to_gguf.py ibm-granite/granite-embedding-97m-multilingual-r2 \
  --outfile granite-embedding-97m-multilingual-r2.gguf
llama-embedding -m granite-embedding-97m-multilingual-r2.gguf -p "測試跨語言向量編碼"
```

> **重要生態提醒：** 依據 IBM 官方模型卡明確註記，**Ollama 目前尚未支援 ModernBERT 架構的模型**，因此現階段請優先選用 `sentence-transformers`、`ONNX Runtime`、`OpenVINO`、`vLLM` 或 `llama.cpp`。

---

## 5. 誠實的邊界：什麼場景該用它、什麼場景別硬用？

真正實用的技術文章，不只告訴你模型有多神，更要清楚畫出適用邊界：

| 使用情境 | 建議結論 | 關鍵原因 |
| :--- | :--- | :--- |
| **多語言／跨語言 RAG（含中英日德法等 52+ 強化語言）** | **非常適合** | 100M 以下開源第一（MTEB 多語 60.3），免翻譯、免查詢前綴詞。 |
| **長合約、長 PDF 與跨語言程式碼檢索** | **非常適合** | 原生 32,768 tokens 長視窗 + 9 種主流程式語言（Python/Go/Java/JS/PHP/Ruby/SQL/C/C++）專屬訓練。 |
| **筆電 CPU、邊緣裝置、桌面 App 或低 VRAM 伺服器** | **非常適合** | 官方 INT8 權重僅 93.7 MB；384 維向量讓向量資料庫記憶體直接省下 **2×～4×**。 |
| **對資料授權稽核嚴格的企業商用系統** | **非常適合** | **Apache 2.0 授權** + IBM 資料治理審查 + **完全不含非商用的 MS-MARCO 資料集**。 |
| **聊天對話、摘要生成或寫文章** | **完全不適用** | 它是純編碼器（Bi-Encoder），只會吐出 384 維數字向量，不會生成文字；請搭配 LLM 組成 RAG。 |
| **100% 純英文語料庫** | **改用 English R2** | IBM 同家族的 `granite-embedding-small-english-r2`（47M）或 `granite-embedding-english-r2`（149M）在純英文場景更小更準。 |
| **需要 Matryoshka 動態裁切維度** | **改用 311M R2** | 只有 `granite-embedding-311m-multilingual-r2` 支援 Matryoshka（768→512→384→256→128）；97M 固定輸出 384 維。 |
| **極冷門小語種或追求最高精準度** | **改用 311M R2** | 官方誠實指出：不在 52 種強化清單內的極低資源語言，剪枝後的 97M 掉分幅度會比 311M 明顯。 |
| **想直接用 Ollama 載入** | **暫不支援** | Ollama 尚未支援 ModernBERT，請改用 `llama.cpp`、`vLLM`、`ONNX` 或 `OpenVINO`。 |

---

## 總結

打造頂尖的多語言搜尋系統，早已不需要動輒數 GB 的龐大模型或按次計費的雲端 Embedding API。IBM 把 22 層 ModernBERT 精準剪枝成 12 層交替注意力核心（僅 `28.3M` 活躍運算參數），配上高效 180K 多語言詞表與官方 `93.7 MB` INT8 權重，再以乾淨無爭議的 Apache 2.0 授權釋出——**`granite-embedding-97m-multilingual-r2`** 再次證明：在檢索工程的世界裡，**又小、又聰明、又合規的模型，永遠比盲目堆大更耐打。**

<p class="mfig-source-note"><span class="mfig-source-label">已驗證原始來源（HTTP 200）</span> <a href="https://huggingface.co/ibm-granite/granite-embedding-97m-multilingual-r2">ibm-granite/granite-embedding-97m-multilingual-r2</a> · <a href="https://huggingface.co/ibm-granite/granite-embedding-311m-multilingual-r2">granite-embedding-311m-multilingual-r2（311M 旗艦版）</a> · <a href="https://huggingface.co/blog/ibm-granite/granite-embedding-multilingual-r2">IBM Hugging Face 官方發表文</a> · <a href="https://arxiv.org/abs/2605.13521">技術論文：Granite Embedding Multilingual R2 Models (arXiv:2605.13521)</a> · <a href="https://github.com/ibm-granite/granite-embedding-models">GitHub: ibm-granite/granite-embedding-models</a> · <a href="https://www.ibm.com/granite/docs/models/embedding/">IBM Granite Embedding 官方文件</a> · <a href="https://huggingface.co/onnx-community/granite-embedding-97m-multilingual-r2-ONNX">社群 ONNX 版</a> · <a href="https://huggingface.co/terminela/granite-embedding-97m-multilingual-r2-GGUF">社群 GGUF 版</a></p>

<script defer src="/js/granite-97m-demo.js"></script>
