---
title: "MCP 對檔案上傳與下載的探索：看懂 io.modelcontextprotocol/files 如何不撐爆 LLM 上下文搬運大檔"
description: "超好懂又完整的 MCP 官方檔案傳輸擴充（io.modelcontextprotocol/files）深度解析：從 x-mcp-file、無狀態 MRTR 重試、直連 HTTPS 上下傳、credentials omit/include 憑證隔離到五道安全防線，內含兩個互動式 HTML/CSS/JS 實驗室。"
pubDate: 2026-11-30T04:07:10+01:00
category: "AI"
tags: ["MCP", "AI Agents", "Protocol", "Security", "HTTP", "JSON-RPC"]
keywords: ["Model Context Protocol (MCP)", "io.modelcontextprotocol/files", "x-mcp-file", "MRTR", "MCP 檔案傳輸", "HTTPS 直連傳輸", "Agent 系統架構", "資安工程", "AI 工程師", "系統設計"]
featured: false
author: "Alex.Hsiao"
readTime: "13 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "Model Context Protocol 官方部落格文章封面：Den Delimarsky 與 Wil St. Charles 發表於 2026 年 11 月 10 日的 Exploring File Uploads and Downloads in MCP"
---

# MCP 對檔案上傳與下載的探索：看懂 io.modelcontextprotocol/files 如何不撐爆 LLM 上下文搬運大檔

如果你曾經試過讓 AI Agent 透過 **Model Context Protocol (MCP)** 把一份 40 MB 的 PDF 存進雲端硬碟、把 200 MB 的 CSV 拉進程式碼沙盒分析，或是把一整包 HTML 簡報 ZIP 傳給遠端服務，你一定遇過一個尷尬的現實：**在 AI Agent 協定裡傳檔案，跟在網頁表單放一個 `<input type="file">` 完全是兩回事。**

用一個生活化的比喻就秒懂了：想像你正在透過一支小小對講機（**LLM 上下文視窗與 JSON-RPC 控制通道**）跟飯店禮賓員（**AI 模型**）講話，想請他把一個 40 公斤的大行李箱（**PDF 或 CSV 檔案**）寄放到地下室保險庫。最天真的做法——把檔案轉成 Base64 硬塞進模型或 JSON-RPC——就像你對著對講機，把行李箱裡每一個原子的編碼一個字一個字唸出來（轉成 Base64 還先膨脹 **+33.3%**！），好不容易唸完 40 MB，對面櫃檯才回你一句：*「抱歉喔，這個資料夾是唯讀的。」*

2026 年 11 月 10 日，MCP 首席維護者 **Den Delimarsky** 與 Google 的 **Wil St. Charles** 代表 **MCP File Uploads Working Group（檔案上傳工作小組）** 發表官方專文，正式公開實驗性擴充 **`io.modelcontextprotocol/files`**。MCP 的解法不是把行李箱硬塞進對講機，而是發給你一張**「行李託運牌＋登機證」**：模型只看得到檔案代號，Host 先寄送只有兩百多 bytes 的行李標籤（中繼資料）讓伺服器預檢權限與配額，通過後再由客戶端把原始二進位檔案**直接透過 HTTPS 傳進物件儲存**——全程繞過 JSON-RPC，也徹底隔離在 LLM 上下文之外。

<div class="mfu-tldr">
  <span class="mfu-tldr-kicker">30 秒速讀 // IO.MODELCONTEXTPROTOCOL/FILES</span>
  <h3 class="mfu-tldr-title">一段話抓完核心架構</h3>
  <p>鎖定 MCP 協定版本 <strong><code>2026-07-28</code> 及以上</strong>（奠基於 <strong>SEP-2356</strong> 與 <strong>SEP-2631</strong>，目標 2026 年底前穩定），<code>io.modelcontextprotocol/files</code> 把檔案傳輸拆成<strong>控制面（Control Plane）</strong>（JSON-RPC 中繼資料、<code>x-mcp-file</code> 標記、<code>upload_required</code>、防竄改 <code>requestState</code> 與 <code>_meta.downloads</code>）與<strong>資料面（Data Plane）</strong>（直連 HTTPS <code>PUT</code>/<code>POST</code>/<code>GET</code> 二進位串流）。小於 <code>maxInlineBytes</code> 的小檔仍可走單次 Base64 內嵌，大檔則直接頻外傳輸——對 LLM 是 <strong>0 個檔案 Token</strong>，對無狀態 MCP 伺服器則是 <strong>0 MB 記憶體緩衝</strong>。</p>
</div>

<p class="mfig-source-note"><span class="mfig-source-label">原始出處</span> <a href="https://blog.modelcontextprotocol.io/posts/exploring-file-uploads-and-downloads-in-mcp/">MCP 官方部落格原文（2026/11/10）</a> · <a href="https://github.com/modelcontextprotocol/experimental-ext-file-uploads/blob/main/specification/draft/file-uploads.md">擴充草案規格書（file-uploads.md）</a> · <a href="https://github.com/modelcontextprotocol/experimental-ext-file-uploads">官方實驗性擴充 GitHub 儲存庫</a> · <a href="https://modelcontextprotocol.io/community/working-groups/file-uploads">File Uploads Working Group</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr">MCP 多輪次請求規範（MRTR）</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2356">SEP-2356</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2631">SEP-2631</a></p>

在深入協定封包與資安防線之前，先動手玩看看下方的 **互動實驗室 01**。切換官方部落格與草案中的真實案例（從 `0 B` 空檔、`200 KiB` 內嵌 CSV，到 `41.2 MB` 的 `Q3 report.pdf` 與 `200 MiB` 的 `q3-orders.csv`），調整伺服器的 `maxInlineBytes` 與 `x-mcp-file.maxSize`，立即觀察路由決策、傳輸體積膨脹、LLM 上下文壓力與伺服器記憶體消耗的變化。

<section class="mfu-lab" data-mfu-sim data-lang="zh-hant" aria-labelledby="mfu-lab1-title">
  <div class="mfu-lab-head">
    <div>
      <span class="mfu-lab-kicker">LIVE INTERACTIVE LAB // 01 · 傳輸策略與酬載開銷模擬器</span>
      <h3 class="mfu-lab-title" id="mfu-lab1-title">內嵌 Base64 vs. 頻外直傳 HTTPS：MCP 會選哪條路？</h3>
      <p class="mfu-lab-sub">完全依照 <code>io.modelcontextprotocol/files</code> 草案規則建模（<code>maxInlineBytes</code>、<code>x-mcp-file.maxSize</code> 與 <code>size === 0</code> 邊界判斷）。</p>
    </div>
    <span class="mfu-lab-badge">互動工具 · HTML/CSS/JS</span>
  </div>
  <span class="mfu-section-label">1. 選擇真實檔案情境（取自官方部落格與草案範例）</span>
  <div class="mfu-chip-row" role="group" aria-label="選擇預設檔案">
    <button type="button" class="mfu-chip" data-mfu-preset="empty" aria-pressed="false">空檔案標記 (0 B)</button>
    <button type="button" class="mfu-chip" data-mfu-preset="receipt" aria-pressed="false">發票 JSON (48 KiB)</button>
    <button type="button" class="mfu-chip" data-mfu-preset="csv200k" aria-pressed="false">草案小檔 CSV (200 KiB)</button>
    <button type="button" class="mfu-chip" data-mfu-preset="pdf40m" aria-pressed="true">官方範例 Q3 PDF (39.3 MiB)</button>
    <button type="button" class="mfu-chip" data-mfu-preset="csv200m" aria-pressed="false">官方範例訂單 CSV (200 MiB)</button>
  </div>
  <div class="mfu-controls-grid">
    <div>
      <div class="mfu-slider-head">
        <span class="mfu-section-label">2. 自訂原始檔案大小</span>
        <span class="mfu-slider-val" data-mfu-size-val>39.3 MiB</span>
      </div>
      <input type="range" class="mfu-range" data-mfu-size min="0" max="9" step="1" value="5" aria-label="檔案大小" />
      <div class="mfu-range-ticks"><span>0 B</span><span>48K</span><span>200K</span><span>1M</span><span>5M</span><span>39M</span><span>100M</span><span>150M</span><span>200M</span><span>250M</span></div>
    </div>
    <div>
      <div class="mfu-policy-group">
        <span class="mfu-section-label">3. 伺服器 maxInlineBytes 上限</span>
        <div class="mfu-chip-row" role="group" aria-label="伺服器內嵌上限">
          <button type="button" class="mfu-chip" data-mfu-inline="0" aria-pressed="false">0 B (僅頻外)</button>
          <button type="button" class="mfu-chip" data-mfu-inline="1048576" aria-pressed="true">1 MiB (草案例)</button>
          <button type="button" class="mfu-chip" data-mfu-inline="5242880" aria-pressed="false">5 MiB</button>
        </div>
      </div>
      <div class="mfu-policy-group">
        <span class="mfu-section-label">4. 工具單檔 x-mcp-file.maxSize</span>
        <div class="mfu-chip-row" role="group" aria-label="工具單檔上限">
          <button type="button" class="mfu-chip" data-mfu-max="10485760" aria-pressed="false">10 MiB</button>
          <button type="button" class="mfu-chip" data-mfu-max="157286400" aria-pressed="true">150 MiB (部落格)</button>
          <button type="button" class="mfu-chip" data-mfu-max="524288000" aria-pressed="false">500 MiB</button>
        </div>
      </div>
    </div>
  </div>
  <div class="mfu-metrics-grid">
    <div class="mfu-metric mfu-metric--ink">
      <span class="mfu-metric-k">MCP 路由判定</span>
      <span class="mfu-metric-v" data-mfu-out="route">—</span>
      <p class="mfu-metric-note" data-mfu-out="route-note">—</p>
    </div>
    <div class="mfu-metric">
      <span class="mfu-metric-k">實際線上傳輸量</span>
      <span class="mfu-metric-v" data-mfu-out="wire">—</span>
      <p class="mfu-metric-note" data-mfu-out="wire-note">—</p>
    </div>
    <div class="mfu-metric">
      <span class="mfu-metric-k">LLM 上下文衝擊</span>
      <span class="mfu-metric-v" data-mfu-out="ctx">—</span>
      <p class="mfu-metric-note" data-mfu-out="ctx-note">—</p>
    </div>
    <div class="mfu-metric">
      <span class="mfu-metric-k">MCP 伺服器記憶體</span>
      <span class="mfu-metric-v" data-mfu-out="mem">—</span>
      <p class="mfu-metric-note" data-mfu-out="mem-note">—</p>
    </div>
  </div>
  <div class="mfu-bars-box">
    <span class="mfu-section-label">同一個檔案在不同通道的傳輸體積對比</span>
    <div data-mfu-bars></div>
  </div>
  <div class="mfu-pill-strip" data-mfu-pills aria-label="協定特性標籤"></div>
  <p class="mfu-analogy" data-mfu-verdict></p>
  <div class="mfu-lab-foot">
    <span>LAB 01 · 依 IO.MODELCONTEXTPROTOCOL/FILES 草案邏輯即時計算</span>
    <span>BASE64 膨脹率 = +33.3% · 頻外控制面中繼資料 ≈ 220 BYTES</span>
  </div>
</section>

---

## 1. 為什麼在 MCP 裡傳檔案，比一般網頁上傳棘手得多？

MCP 誕生頭兩年主打「讓模型輕巧呼叫工具」，JSON 傳小參數綽綽有餘。但隨著 Agent 自主能力大增，開發者反覆撞上三個真實場景：

1. **把對話裡的大檔存進雲端空間**（例如把 `41.2 MB` 的季度報告 PDF 歸檔到指定資料夾）。
2. **把超大資料集拉進程式碼沙盒**（例如匯出 `200 MB` 的 CSV，讓 Agent 直接寫 Python 分析，而不是硬吞進 Prompt）。
3. **把多資源專案打包上傳到第三方遠端服務**（例如整份簡報或含圖檔的 HTML ZIP 壓縮包）。

這三個場景有一個共同點：**模型需要知道檔案的「脈絡與結果」，卻完全不需要親自讀取或吐出原始位元組。** 之所以不能草率加一個 `base64` 欄位或 `mcp/upload` 方法，背後卡著四道硬性工程限制：

- **Base64 膨脹與 Token 災難：** 二進位轉成 RFC 4648 Base64 體積立刻暴增 **+33.3%**，迫使 MCP 伺服器在記憶體裡緩衝並解析動輒幾十 MB 的 JSON 字串；如果不慎流進 LLM 上下文，`41.2 MB` 的 Base64 大約等同 **1,570 萬個 Token**，直接把 200K 上下文視窗撐爆 **78 倍**。
- **權限或配額失敗造成的頻寬浪費：** 如果先把 40 MB 串流進伺服器才執行工具，等傳完才發現「目標資料夾唯讀」或「配額已滿」，時間與頻寬全白費。
- **無狀態的遠端 MCP 核心（`2026-07-28`）：** 新版 MCP 核心刻意朝**無狀態（Stateless）**設計，讓伺服器能在負載平衡器與 Serverless 平台自由水平擴展。如果上傳流程依賴「第二次請求一定要打回同一台機器、讀取記憶體裡的 session」，在雲端架構下根本行不通。
- **三方信任與憑證隔離：** 遠端 MCP 場景下，**Host/客戶端**握有使用者的 MCP OAuth/Bearer 權杖，但檔案真正要落腳的地方往往是外部物件儲存（S3、GCS、Azure Blob）。絕不能把 MCP 權杖順手送給第三方儲存網址，也絕不能讓模型看見預簽網址或任選本機路徑，否則馬上淪為提示詞注入的資料外洩管道。

為此，工作小組給出了一個極為俐落的架構解法——**徹底切分控制面（Control Plane）與資料面（Data Plane）**：

<figure class="mfig-fig">
  <figcaption>
    <div class="mfig-tag">FIG 01 // 協定架構設計</div>
    <div class="mfig-fig-title">io.modelcontextprotocol/files 的控制面與資料面分離架構</div>
    <p class="mfig-fig-sub">約 220 B 的 JSON-RPC 中繼資料負責權限預檢、核發預簽目標與無狀態重試；原始二進位位元組則經由 HTTPS 直接在客戶端與儲存服務間流動，徹底繞過 LLM 與 MCP 伺服器。</p>
  </figcaption>
  <div class="mfig-scroll">
    <svg class="mfig-svg" viewBox="0 0 760 364" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="MCP io.modelcontextprotocol/files 控制面與資料面分離架構圖">
      <rect x="1" y="1" width="758" height="362" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.7" />
      <text x="24" y="28" font-size="9.5" font-weight="600" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, Noto Sans TC, sans-serif">控制面（JSON-RPC · 約 220 B 中繼資料）  VS.  資料面（直連 HTTPS 原始二進位）</text>
      <line x1="24" y1="40" x2="736" y2="40" stroke="#DEDDD6" stroke-width="0.7" />
      <text x="24" y="58" font-size="8.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, Noto Sans TC, sans-serif">A · 控制面 — 零檔案位元組 · 預簽網址絕不進入 LLM 上下文</text>
      <rect x="24" y="68" width="144" height="102" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.8" />
      <text x="36" y="88" font-size="9" font-weight="600" fill="#65645E" font-family="JetBrains Mono, Noto Sans TC, sans-serif">01 · 模型 (LLM)</text>
      <text x="36" y="109" font-size="12" font-weight="700" fill="#1C1C1A" font-family="Noto Sans TC, sans-serif">呼叫工具</text>
      <text x="36" y="128" font-size="10" fill="#4A4944" font-family="Noto Sans TC, sans-serif">只見檔案代號</text>
      <text x="36" y="144" font-size="10" fill="#4A4944" font-family="Noto Sans TC, sans-serif">0 檔案內容 / 0 網址</text>
      <text x="36" y="161" font-size="8.5" font-weight="600" fill="#65645E" font-family="JetBrains Mono, Noto Sans TC, sans-serif">僅消耗 ~18 tok 摘要</text>
      <line x1="168" y1="108" x2="198" y2="108" stroke="#1C1C1A" stroke-width="1.0" />
      <polygon points="198,104 205,108 198,112" fill="#1C1C1A" />
      <line x1="205" y1="134" x2="175" y2="134" stroke="#8F8E88" stroke-width="0.9" stroke-dasharray="3 2" />
      <polygon points="175,130 168,134 175,138" fill="#8F8E88" />
      <rect x="205" y="68" width="178" height="102" fill="#1C1C1A" />
      <text x="218" y="88" font-size="9" font-weight="600" fill="#8F8E88" font-family="JetBrains Mono, Noto Sans TC, sans-serif">02 · HOST 與客戶端</text>
      <text x="218" y="109" font-size="12" font-weight="700" fill="#F0EFEB" font-family="Noto Sans TC, sans-serif">信任閘門與搬運工</text>
      <text x="218" y="128" font-size="10" fill="#DCDAD2" font-family="Noto Sans TC, sans-serif">先經使用者 / 政策核准</text>
      <text x="218" y="144" font-size="10" fill="#DCDAD2" font-family="Noto Sans TC, sans-serif">剝除 _meta 與目標網址</text>
      <text x="218" y="161" font-size="8.5" font-weight="600" fill="#B3B0A4" font-family="JetBrains Mono, Noto Sans TC, sans-serif">執行目標安檢與憑證隔離</text>
      <line x1="383" y1="98" x2="481" y2="98" stroke="#1C1C1A" stroke-width="1.0" />
      <polygon points="481,94 488,98 481,102" fill="#1C1C1A" />
      <text x="435" y="90" text-anchor="middle" font-size="8.5" font-weight="600" fill="#1C1C1A" font-family="JetBrains Mono, Noto Sans TC, sans-serif">中繼資料 / 重試</text>
      <line x1="488" y1="136" x2="390" y2="136" stroke="#4A4944" stroke-width="0.9" stroke-dasharray="3 2" />
      <polygon points="390,132 383,136 390,140" fill="#4A4944" />
      <text x="435" y="151" text-anchor="middle" font-size="8.5" font-weight="600" fill="#4A4944" font-family="JetBrains Mono, monospace">upload_required</text>
      <text x="435" y="163" text-anchor="middle" font-size="8" fill="#65645E" font-family="JetBrains Mono, monospace">+ requestState</text>
      <rect x="488" y="68" width="248" height="102" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="0.9" />
      <text x="502" y="88" font-size="9" font-weight="700" fill="#1C1C1A" font-family="JetBrains Mono, Noto Sans TC, sans-serif">03 · 無狀態 MCP 伺服器</text>
      <text x="502" y="109" font-size="12" font-weight="700" fill="#1C1C1A" font-family="Noto Sans TC, sans-serif">預檢、發票與核對</text>
      <text x="502" y="128" font-size="10" fill="#4A4944" font-family="Noto Sans TC, sans-serif">1. 先查權限與配額，快速失敗</text>
      <text x="502" y="144" font-size="10" fill="#4A4944" font-family="Noto Sans TC, sans-serif">2. 憑 requestState 支援無狀態 MRTR</text>
      <text x="502" y="161" font-size="8.5" font-weight="600" fill="#65645E" font-family="JetBrains Mono, Noto Sans TC, sans-serif">0 MB 緩衝 · 任意節點皆可承接重試</text>
      <line x1="24" y1="194" x2="736" y2="194" stroke="#C6C5BF" stroke-width="0.8" stroke-dasharray="4 3" />
      <line x1="236" y1="170" x2="236" y2="219" stroke="#1C1C1A" stroke-width="0.9" stroke-dasharray="3 2" />
      <polygon points="232,219 236,226 240,219" fill="#1C1C1A" />
      <rect x="24" y="184" width="204" height="20" fill="#F0EFEB" />
      <text x="24" y="198" font-size="8.5" font-weight="700" letter-spacing="0.05em" fill="#1C1C1A" font-family="JetBrains Mono, Noto Sans TC, sans-serif">B · 資料面（直連 HTTPS）</text>
      <text x="252" y="213" font-size="8.5" font-weight="600" letter-spacing="0.05em" fill="#65645E" font-family="JetBrains Mono, Noto Sans TC, sans-serif">原始二進位串流 · 0% Base64 膨脹 · 繞過模型與伺服器</text>
      <rect x="24" y="226" width="244" height="90" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="0.8" />
      <text x="38" y="246" font-size="9" font-weight="700" fill="#1C1C1A" font-family="JetBrains Mono, Noto Sans TC, sans-serif">本地檔案 / 程式碼沙盒</text>
      <text x="38" y="266" font-size="11.5" font-weight="700" fill="#1C1C1A" font-family="Noto Sans TC, sans-serif">原始二進位串流</text>
      <text x="38" y="284" font-size="10" fill="#4A4944" font-family="Noto Sans TC, sans-serif">上傳：HTTPS PUT 或 POST 表單</text>
      <text x="38" y="300" font-size="10" fill="#4A4944" font-family="Noto Sans TC, sans-serif">下載：GET 200 / 206 ＋ SHA-256 校驗</text>
      <line x1="268" y1="258" x2="481" y2="258" stroke="#1C1C1A" stroke-width="1.3" />
      <polygon points="481,254 488,258 481,262" fill="#1C1C1A" />
      <text x="378" y="249" text-anchor="middle" font-size="9" font-weight="700" fill="#1C1C1A" font-family="JetBrains Mono, Noto Sans TC, sans-serif">上傳：PUT / POST 原檔</text>
      <line x1="488" y1="286" x2="275" y2="286" stroke="#4A4944" stroke-width="1.1" />
      <polygon points="275,282 268,286 275,290" fill="#4A4944" />
      <text x="378" y="302" text-anchor="middle" font-size="9" font-weight="600" fill="#4A4944" font-family="JetBrains Mono, Noto Sans TC, sans-serif">下載：GET 200 / 206</text>
      <rect x="488" y="226" width="248" height="90" fill="#1C1C1A" />
      <text x="502" y="246" font-size="9" font-weight="600" fill="#8F8E88" font-family="JetBrains Mono, Noto Sans TC, sans-serif">04 · 物件儲存 / 目標端點</text>
      <text x="502" y="266" font-size="11.5" font-weight="700" fill="#F0EFEB" font-family="Noto Sans TC, sans-serif">暫存區 → 確認 → 正式提交</text>
      <text x="502" y="284" font-size="10" fill="#DCDAD2" font-family="Noto Sans TC, sans-serif">S3 / GCS / 企業閘道儲存</text>
      <text x="502" y="300" font-size="10" fill="#B3B0A4" font-family="Noto Sans TC, sans-serif">未重試確認則依生命週期自動清理</text>
      <line x1="612" y1="170" x2="612" y2="219" stroke="#1C1C1A" stroke-width="0.9" stroke-dasharray="3 2" />
      <polygon points="608,219 612,226 616,219" fill="#1C1C1A" />
      <rect x="618" y="184" width="114" height="20" fill="#F0EFEB" />
      <text x="622" y="198" font-size="8.5" font-weight="700" fill="#1C1C1A" font-family="JetBrains Mono, Noto Sans TC, sans-serif">HEAD 核對與提交</text>
      <line x1="24" y1="334" x2="736" y2="334" stroke="#DEDDD6" stroke-width="0.7" />
      <text x="24" y="350" font-size="8.5" font-weight="600" letter-spacing="0.05em" fill="#65645E" font-family="JetBrains Mono, Noto Sans TC, sans-serif">FIG 01 · IO.MODELCONTEXTPROTOCOL/FILES · MCP 2026-07-28+ · 無狀態 MRTR 頻外傳輸架構</text>
    </svg>
  </div>
  <div class="mfig-fig-src">MONO EDITORIAL DIAGRAM · 來源：MODEL CONTEXT PROTOCOL BLOG 與 FILE-UPLOADS 草案規範</div>
</figure>

---

## 2. 能力協商與 `x-mcp-file` 參數標記

與其他 MCP 擴充一樣，`io.modelcontextprotocol/files` 完全屬於**選用擴充（Optional）**，目前作用於 **Tools**（原本的 MCP Resources 行為維持不變）。雙方透過明確宣告能力來確保舊版相容：

- **伺服器宣告（`server/discover`）：** 伺服器在 `capabilities.extensions` 裡掛上 `"io.modelcontextprotocol/files"`，若支援頻外上傳就填 `"upload": {}`，若允許小檔走內嵌 Base64 則加上 `"maxInlineBytes"`（例如 `1048576` 即 1 MiB，限制**單次請求所有內嵌檔案解碼後的總大小**；若為 `0` 或省略代表僅接受頻外傳輸）。
- **客戶端宣告（每次請求的 `_meta`）：** 因為 MCP `2026-07-28` 是無狀態設計，客戶端必須在**每一個可能需要它的請求**（包含 `tools/list` 與同一邏輯呼叫的每次重試）的 `io.modelcontextprotocol/clientCapabilities` 中繼資料裡宣告 `{ "upload": {}, "download": {} }`。僅支援內嵌上傳的客戶端則在 `tools/list` 傳入空物件 `{}`。

接著，伺服器如何告訴客戶端「這個參數是檔案，別叫 LLM 自己胡謅」？答案是仿照 MCP 既有的 [`x-mcp-header`](https://modelcontextprotocol.io/specification/2026-07-28/server/tools#x-mcp-header)，在 `Tool.inputSchema` 的物件參數上直接加上 **`x-mcp-file`**：

```json
{
  "name": "save_to_folder",
  "inputSchema": {
    "type": "object",
    "properties": {
      "folderId": { "type": "string" },
      "file": {
        "type": "object",
        "x-mcp-file": {
          "accept": ["application/pdf"],
          "maxSize": 157286400
        },
        "properties": {
          "id": { "type": "string", "minLength": 1, "maxLength": 128 },
          "name": { "type": "string" },
          "mimeType": { "type": "string" },
          "size": { "type": "integer", "minimum": 0 },
          "data": { "type": "string" }
        },
        "required": ["id", "mimeType", "size"]
      }
    },
    "required": ["folderId", "file"]
  }
}
```

實務落地時有四個非常講究的細節：

1. **對模型隱藏 `x-mcp-file`：** Host **不應該**把原始 `x-mcp-file` Schema 直接丟給會輸出 Token 的 LLM，而是改給模型一個簡單的 Host 檔案代號（例如 `"file_handle": "att_01"`），等使用者同意或通過策略檢查後，再由 Host 把代號替換成真實的 `FileInput`。
2. **內嵌 vs. 頻外 vs. 空檔（`size === 0`）：** 請區分兩個上限——`maxInlineBytes` 管的是**整筆請求所有內嵌檔的總和**，`x-mcp-file.maxSize` 管的則是**單一檔案不管怎麼傳都不能超過的上限**。若 `size === 0`，客戶端**必須**省略 `data`，伺服器也**不得**核發上傳目標，直接視為合法空檔處理。
3. **選填 SHA-256 `digest`：** `FileInput` 支援 `digest: { algorithm: "sha-256", value: "<無填補 base64url>" }`；需要密碼學防竄改的工具只需在自己的 Schema 把 `digest` 標為 `required`。
4. **向後相容舊客戶端：** 不認識本擴充的客戶端會把 `x-mcp-file` 當成一般 JSON Schema 註解忽略，導致模型看到一個填不出來的物件參數。因此伺服器在收到未宣告本擴充的 `tools/list` 時，**應該**隱藏帶 `x-mcp-file` 的工具，或改提供接收預先上傳網址的替代版本。

---

## 3. 上傳全流程拆解：先預檢、直連 HTTPS、再靠 MRTR 無狀態收尾

當檔案超過 `maxInlineBytes`（例如官方部落格的 `41,204,133` 位元組 `Q3 report.pdf`），整個上傳會分成乾淨的兩階段 **多輪次請求（MRTR）**，讓龐大的檔案本體完全繞過 MCP 伺服器。

<figure class="fig">
  <img src="/images/mcp-file-uploads/fig01-official-upload-flow.avif" alt="Model Context Protocol 官方部落格 3D 動畫畫面（Upload 階段）：MCP 客戶端從伺服器取得票券後，直接將代表檔案的琥珀色方塊透過資料面傳送到 Storage" width="800" height="450" loading="lazy" />
  <figcaption>MCP 官方部落格視覺化的頻外<strong>上傳（Upload）</strong>階段：MCP 伺服器驗證中繼資料並核發上傳票券後，客戶端直接將檔案方塊送進 Storage，完全不經過 JSON-RPC 與 MCP 伺服器。畫面擷取自 <a href="https://blog.modelcontextprotocol.io/posts/exploring-file-uploads-and-downloads-in-mcp/">Model Context Protocol 官方部落格</a> 動畫。</figcaption>
</figure>

### 步驟一：先問使用者同意，只寄送中繼資料
在發出任何網路封包之前，Host 必須先取得**使用者核准**（無人值守 Agent 則依營運商策略判定），同意將 `Q3 report.pdf` 傳給此伺服器及其指定的儲存空間。接著客戶端呼叫 `tools/call`，但**刻意省略 `data`**：

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "save_to_folder",
    "arguments": {
      "folderId": "fld_8c1a",
      "file": {
        "id": "file-1",
        "name": "Q3 report.pdf",
        "mimeType": "application/pdf",
        "size": 41204133
      }
    }
  }
}
```

伺服器光是看到 `folderId`、`mimeType` 與 `size`，就能立刻跑完所有不需檔案內容的檢查——**目錄寫入權限（ACL）、儲存空間配額、`accept` 與 `maxSize`**。只要任一項不通過，立刻回傳 `isError: true` 快速失敗，**一滴頻寬都不浪費**。

### 步驟二：伺服器回傳 `upload_required` 與無狀態 `requestState`
預檢通過後，伺服器回傳本擴充定義的新結果型別 **`upload_required`**，附上每個檔案對應的 `UploadTarget`，以及一串對客戶端不透明、防竄改的 **`requestState`**：

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "resultType": "upload_required",
    "uploads": [
      {
        "fileId": "file-1",
        "url": "https://upload.example.com/u/01JD3V7K2M?sig=...",
        "headers": { "Content-Type": "application/pdf" },
        "credentials": "omit",
        "expiresAt": "2026-11-04T18:30:00Z"
      }
    ],
    "requestState": "..."
  }
}
```

`requestState` 正是相容 MCP `2026-07-28` 無狀態核心的關鍵：伺服器把「未完成工作的所有脈絡」（工具名、參數、各檔暫存目標、認證主體與過期時間）加密簽章打包起來，交給客戶端代為保管。**之後重試打到叢集裡的任何一台 MCP 伺服器節點，都能無縫接手完成任務！**

### 步驟三：直連 HTTPS 上傳（`PUT` 或 `POST` 表單）至暫存區
客戶端通過所有目標安檢（詳見第 5 節）後，將原始二進位直接透過 HTTPS 寫入目標：
- **預設 `method: "PUT"`：** 直接將檔案位元組作為 Body 送出，必須附上 `Content-Length`，且 `Content-Type` 必須**嚴格照 `headers` 清單原樣發送**（因為雲端預簽章常把 `Content-Type` 算進簽名裡）。
- **相容 `POST` 表單（`form` 物件）：** 針對只吃 `multipart/form-data`（RFC 7578，如 S3 POST Policy）的儲存服務，凡是宣告 `upload` 的客戶端都**必須支援 `form`**——依陣列順序先送所有簽名欄位 `fields`，最後再送名為 `fileField` 的檔案區塊，且 Boundary 至少要有 **128 位元亂數強度**。
- **暫存區（Staging）隔離：** 伺服器**應該**讓上傳目標先寫入受控的暫存前綴（強制核對宣告大小與單次寫入），而非直接覆蓋最終目錄；若客戶端上傳失敗（非 `2xx`）或取消，客戶端**絕對不能**送出重試，工具就不會執行，暫存檔交由儲存服務的生命週期規則（TTL）自動清除。

### 步驟四：MRTR 重試與伺服器強制「五步驗證」
每個檔案都拿到 HTTP `2xx` 後，客戶端遵循 MCP 的**多輪次請求（MRTR）**模式：換一個新的 JSON-RPC `id`，用**完全相同的參數**加上**原封不動的 `requestState`** 再次呼叫 `save_to_folder`——全程**不把控制權交還給模型**。

特別注意：**「客戶端回來重試」不等於「檔案真的安全送達」。** 草案明文要求伺服器在執行工具前，必須依序跑完以下**五步驗證**：

1. **驗證 `requestState`：** 驗簽章、驗效期，並確認尚未被核銷。
2. **核對綁定值：** 比對工具名、認證身分與參數（參數比對必須採用 **JSON Schema instance equality**，不受欄位順序或數字寫法影響）。
3. **向儲存服務親自確認位元組：** 例如打 `HEAD` 或查詢上傳階段狀態，重新核對實際大小與檔案類型；若 Schema 要求 `digest`，必須針對「上傳目標已無法再覆寫的副本」驗證 SHA-256。
4. **對非冪等工具原子核銷 `requestState`：** 如果工具跑兩次會重複建檔或造成副作用，伺服器**必須**在執行工具之前，於跨節點共享儲存中原子標記該 `requestState` 為已使用；任何重複或併發重試都一律回傳 JSON-RPC `-32602`。
5. **正式提交並執行：** 把已確認的暫存檔搬移／複製為最終檔案，執行工具（耗時任務則建立 MCP Task），最後回傳標準 `CallToolResult`。

> **如果在步驟四重試途中斷線沒收到回應怎麼辦？** 因為工具可能已經跑了一半或跑完了，結果屬於**未知（Unknown）**。客戶端與閘道**絕不可**自動重送該筆重試（收到 `-32602` 同樣視為結果未知）。不可重複執行的工具應額外提供**冪等鍵（Idempotency Key）**參數，避免重開新呼叫時重複作業。

---

## 4. 反向流程：檔案下載（`_meta` 與「完整性 ≠ 安全性」）

當工具反過來*產出*大檔——例如 `export_orders` 匯出一份 `209,715,200` 位元組（`200 MiB`）的 `q3-orders.csv`——流程比上傳**少了一輪往返**：因為工具本身已經執行完畢，客戶端抓完檔後不需要再回頭重試工具。

<figure class="fig">
  <img src="/images/mcp-file-uploads/fig02-official-download-flow.avif" alt="Model Context Protocol 官方部落格 3D 動畫畫面（Download 階段）：代表檔案的琥珀色方塊從 Storage 透過 HTTPS 直接傳回給 MCP 客戶端" width="800" height="450" loading="lazy" />
  <figcaption>MCP 官方部落格視覺化的頻外<strong>下載（Download）</strong>階段：工具完成並於 <code>_meta</code> 附上下載目標後，客戶端直接透過 HTTPS <code>GET</code> 從 Storage 拉回檔案方塊。畫面擷取自 <a href="https://blog.modelcontextprotocol.io/posts/exploring-file-uploads-and-downloads-in-mcp/">Model Context Protocol 官方部落格</a> 動畫。</figcaption>
</figure>

只要客戶端在請求能力中宣告了 `"download": {}`（否則對於只能回傳下載的工具，伺服器必須在執行前就回傳 `-32021 MissingRequiredClientCapabilityError`），伺服器即可回傳 `resultType: "complete"`：給模型看的文字摘要照常放進 `content`，下載資訊則藏在 **`_meta["io.modelcontextprotocol/files"]`** 裡：

```json
{
  "jsonrpc": "2.0",
  "id": 3,
  "result": {
    "resultType": "complete",
    "content": [{ "type": "text", "text": "Exported q3-orders.csv." }],
    "_meta": {
      "io.modelcontextprotocol/files": {
        "downloads": [
          {
            "name": "q3-orders.csv",
            "mimeType": "text/csv",
            "size": 209715200,
            "url": "https://download.example.com/d/01JD3V9P4Q?sig=...",
            "credentials": "omit",
            "expiresAt": "2026-11-04T18:30:00Z"
          }
        ]
      }
    }
  }
}
```

### 為什麼上傳用 `upload_required`，下載卻塞在 `_meta`？
這其實反映兩種本質差異：
- **上傳是阻塞式前置條件：** 檔案還沒傳上去，`save_to_folder` 根本無法開工，所以必須回傳專屬的 `upload_required` 指令要客戶端先傳再重試。
- **下載是完成後的伴隨資產：** 工具已經跑完（`complete`），把目標放進 `_meta` 能讓客戶端安靜攔截並下載，同時確保預簽網址與原始位元組完全不進模型上下文。*（不過工作小組也坦白表示，下載結構究竟該維持 `_meta` 還是改用 `resource_link`，仍是開放徵求意見的議題！）*

### 客戶端下載校驗守則——與「完整性不等於安全性」
客戶端透過 HTTPS `GET` 拉檔（可搭配 RFC 9110 `206 Partial Content` 分段或斷點續傳；注意 `size` 是扣除 `Content-Encoding` 解壓後的實際大小），必須落實六項防護：
1. **超量即砍＋雜湊核對：** 解碼後一旦超過宣告 `size` 立刻中止；下載完畢比對總位元組數與 SHA-256 `digest`（若有提供），不符一律丟棄。
2. **完整性 ≠ 安全性：** 官方專文特別拉出警告框提醒——雜湊值吻合只代表「傳輸途中沒被改過」，**惡意伺服器完全可以端出一個帶有正確 SHA-256 的惡意程式或提示詞注入檔案！**
3. **檔名與落盤隔離：** 絕不可直接把 `name` 當路徑（必須抽取安全基底檔名防範 `../../` 目錄穿越），只能存在客戶端掌控且不會自動載入設定或執行程式的資料夾，**未經使用者同意不得覆寫既有檔案，也絕不可加上執行權限**。

立刻透過下方的 **互動實驗室 02**，一步步重播 **頻外上傳**、**唯讀目錄快速失敗** 與 **頻外下載** 三套真實 JSON-RPC / HTTP 對話！

<section class="mfu-lab" data-mfu-seq data-lang="zh-hant" aria-labelledby="mfu-lab2-title">
  <div class="mfu-lab-head">
    <div>
      <span class="mfu-lab-kicker">LIVE INTERACTIVE LAB // 02 · 協定交握逐格模擬器</span>
      <h3 class="mfu-lab-title" id="mfu-lab2-title">逐步檢視每一筆 JSON-RPC 與 HTTPS 封包</h3>
      <p class="mfu-lab-sub">切換「上傳」、「預檢快速失敗」與「下載」三種劇本，看清哪個角色發送、走哪個平面，以及哪些敏感欄位被 Host 徹底擋在模型門外。</p>
    </div>
    <span class="mfu-lab-badge">互動工具 · 逐格播放</span>
  </div>
  <span class="mfu-section-label">1. 選擇協定劇本</span>
  <div class="mfu-chip-row" role="group" aria-label="選擇協定劇本">
    <button type="button" class="mfu-chip" data-mfu-flow="upload" aria-pressed="true">劇本 A：頻外上傳（39.3 MiB PDF）</button>
    <button type="button" class="mfu-chip" data-mfu-flow="reject" aria-pressed="false">劇本 B：唯讀快速失敗（上傳 0 B）</button>
    <button type="button" class="mfu-chip" data-mfu-flow="download" aria-pressed="false">劇本 C：頻外下載（200 MiB CSV）</button>
  </div>
  <div class="mfu-seq-lanes" aria-label="協定參與角色">
    <div class="mfu-lane" data-mfu-lane="0"><span class="mfu-lane-k">角色 01</span><span class="mfu-lane-v">模型 (LLM)</span></div>
    <div class="mfu-lane" data-mfu-lane="1"><span class="mfu-lane-k">角色 02</span><span class="mfu-lane-v">Host 與客戶端</span></div>
    <div class="mfu-lane" data-mfu-lane="2"><span class="mfu-lane-k">角色 03</span><span class="mfu-lane-v">MCP 伺服器</span></div>
    <div class="mfu-lane" data-mfu-lane="3"><span class="mfu-lane-k">角色 04</span><span class="mfu-lane-v">儲存服務 / Target</span></div>
  </div>
  <div class="mfu-seq-steps" data-mfu-steps role="navigation" aria-label="步驟切換"></div>
  <div class="mfu-seq-card">
    <div class="mfu-seq-card-top">
      <span class="mfu-seq-arrow" data-mfu-arrow>—</span>
      <span class="mfu-seq-plane" data-mfu-plane>—</span>
    </div>
    <div class="mfu-seq-body">
      <p class="mfu-seq-desc" data-mfu-desc>—</p>
      <pre class="mfu-seq-code" data-mfu-code>—</pre>
      <p class="mfu-seq-guard" data-mfu-guard>—</p>
    </div>
  </div>
  <div class="mfu-seq-nav">
    <button type="button" class="mfu-chip" data-mfu-prev>← 上一步</button>
    <span class="mfu-seq-counter" data-mfu-counter>步驟 1 / 6</span>
    <button type="button" class="mfu-chip" data-mfu-next>下一步 →</button>
  </div>
  <div class="mfu-lab-foot">
    <span>LAB 02 · 真實 JSON-RPC 2.0 與 HTTP 封包範例</span>
    <span>深黑實心框 = 發送方 · 細框底色 = 接收方</span>
  </div>
</section>

---

## 5. 資安深度拆解：憑證（`omit` vs. `include`）、SSRF、企業閘道與錯誤碼

讓 MCP 伺服器丟給客戶端一個網址，叫客戶端去打 `PUT` 或 `GET`——只要做過資安的人都會立刻警鈴大響：**憑證外洩、內網 SSRF 探測、跨站 3xx 轉址偷渡、資料靜默外洩**，每一條都是高危漏洞。這也是為什麼草案規格有將近一半篇幅都在定義 **Targets（目標安檢）**、**Credentials（憑證隔離）** 與 **Gateways（閘道中繼）**。

<figure class="mfig-fig">
  <figcaption>
    <div class="mfig-tag">FIG 02 // 資安與信任邊界</div>
    <div class="mfig-fig-title">憑證隔離模式（omit vs. include）與五道客戶端強制安全防線</div>
    <p class="mfig-fig-sub">每個上下傳目標都必須明示憑證模式，而合規 MCP 客戶端在搬運任何一個位元組之前，必須先通過五道網路與校驗防線。</p>
  </figcaption>
  <div class="mfig-scroll">
    <svg class="mfig-svg" viewBox="0 0 760 374" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="MCP 檔案傳輸憑證模式 omit 與 include 及五道客戶端安全防線">
      <rect x="1" y="1" width="758" height="372" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.7" />
      <text x="24" y="28" font-size="9.5" font-weight="600" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, Noto Sans TC, sans-serif">憑證隔離模式（OMIT VS. INCLUDE）與五道客戶端強制安全防線</text>
      <line x1="24" y1="40" x2="736" y2="40" stroke="#DEDDD6" stroke-width="0.7" />
      <rect x="24" y="54" width="346" height="154" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="0.9" />
      <rect x="38" y="66" width="142" height="20" fill="#1C1C1A" />
      <text x="46" y="79" font-size="8.5" font-weight="700" letter-spacing="0.06em" fill="#F0EFEB" font-family="JetBrains Mono, monospace">credentials: "omit"</text>
      <text x="190" y="79" font-size="8.5" font-weight="600" fill="#65645E" font-family="JetBrains Mono, Noto Sans TC, sans-serif">雲端儲存 / STDIO 專用</text>
      <text x="38" y="106" font-size="11.5" font-weight="700" fill="#1C1C1A" font-family="Noto Sans TC, sans-serif">絕不夾帶 MCP 權杖與 Cookie</text>
      <rect x="38" y="116" width="318" height="24" fill="#E8E7E1" stroke="#DEDDD6" stroke-width="0.7" />
      <text x="46" y="131" font-size="8.5" font-weight="600" fill="#1C1C1A" font-family="JetBrains Mono, monospace">https://upload.example.com/u/01JD3V?sig=...</text>
      <text x="38" y="157" font-size="9.5" fill="#4A4944" font-family="Noto Sans TC, sans-serif">• 完全剝除 MCP Bearer Token、Cookie 與憑證</text>
      <text x="38" y="174" font-size="9.5" fill="#4A4944" font-family="Noto Sans TC, sans-serif">• 授權由短效預簽網址的簽章本身承載</text>
      <text x="38" y="191" font-size="9.5" fill="#4A4944" font-family="Noto Sans TC, sans-serif">• 建議 Host 啟用來源白名單，防止檔案外洩</text>
      <rect x="390" y="54" width="346" height="154" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9" />
      <rect x="404" y="66" width="160" height="20" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="0.7" />
      <text x="412" y="79" font-size="8.5" font-weight="700" letter-spacing="0.05em" fill="#1C1C1A" font-family="JetBrains Mono, monospace">credentials: "include"</text>
      <text x="574" y="79" font-size="8.5" font-weight="600" fill="#65645E" font-family="JetBrains Mono, Noto Sans TC, sans-serif">同源伺服器 / 企業閘道</text>
      <text x="404" y="106" font-size="11.5" font-weight="700" fill="#1C1C1A" font-family="Noto Sans TC, sans-serif">僅限同源或 path 夾帶 MCP 權杖</text>
      <rect x="404" y="116" width="318" height="24" fill="#E8E7E1" stroke="#DEDDD6" stroke-width="0.7" />
      <text x="412" y="131" font-size="8.5" font-weight="600" fill="#1C1C1A" font-family="JetBrains Mono, monospace">https://gateway.example.com/mcp/abc/uploads</text>
      <text x="404" y="157" font-size="9.5" fill="#4A4944" font-family="Noto Sans TC, sans-serif">• 僅允許相對 path 或 RFC 6454 標準同源網址</text>
      <text x="404" y="174" font-size="9.5" fill="#4A4944" font-family="Noto Sans TC, sans-serif">• 適合沙盒受限、只能走閘道的企業客戶端</text>
      <text x="404" y="191" font-size="9.5" fill="#4A4944" font-family="Noto Sans TC, sans-serif">• stdio 一律禁止，且不可用於共享多應用網域</text>
      <line x1="24" y1="224" x2="736" y2="224" stroke="#DEDDD6" stroke-width="0.7" />
      <text x="24" y="242" font-size="8.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, Noto Sans TC, sans-serif">五道客戶端強制安全防線（送出或下載任何位元組前必須通過）</text>
      <rect x="24" y="254" width="136" height="78" fill="#1C1C1A" />
      <text x="34" y="272" font-size="8.5" font-weight="700" fill="#B3B0A4" font-family="JetBrains Mono, Noto Sans TC, sans-serif">01 · 禁止轉址</text>
      <text x="34" y="290" font-size="10" font-weight="700" fill="#F0EFEB" font-family="Noto Sans TC, sans-serif">遇 3xx 直接失敗</text>
      <text x="34" y="306" font-size="9" fill="#DCDAD2" font-family="Noto Sans TC, sans-serif">阻斷跨網域導流</text>
      <text x="34" y="319" font-size="9" fill="#DCDAD2" font-family="Noto Sans TC, sans-serif">與憑證轉跳風險</text>
      <rect x="168" y="254" width="136" height="78" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="0.8" />
      <text x="178" y="272" font-size="8.5" font-weight="700" fill="#65645E" font-family="JetBrains Mono, Noto Sans TC, sans-serif">02 · 標頭黑名單</text>
      <text x="178" y="290" font-size="10" font-weight="700" fill="#1C1C1A" font-family="Noto Sans TC, sans-serif">拒收敏感標頭</text>
      <text x="178" y="306" font-size="9" fill="#4A4944" font-family="Noto Sans TC, sans-serif">擋 Authorization、</text>
      <text x="178" y="319" font-size="9" fill="#4A4944" font-family="Noto Sans TC, sans-serif">Cookie 與 X-Forwarded</text>
      <rect x="312" y="254" width="136" height="78" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="0.8" />
      <text x="322" y="272" font-size="8.5" font-weight="700" fill="#65645E" font-family="JetBrains Mono, Noto Sans TC, sans-serif">03 · 防禦 SSRF</text>
      <text x="322" y="290" font-size="10" font-weight="700" fill="#1C1C1A" font-family="Noto Sans TC, sans-serif">限連公網 IP</text>
      <text x="322" y="306" font-size="9" fill="#4A4944" font-family="Noto Sans TC, sans-serif">封鎖 RFC 6890 內網</text>
      <text x="322" y="319" font-size="9" fill="#4A4944" font-family="Noto Sans TC, sans-serif">與雲端中繼資料網段</text>
      <rect x="456" y="254" width="136" height="78" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="0.8" />
      <text x="466" y="272" font-size="8.5" font-weight="700" fill="#65645E" font-family="JetBrains Mono, Noto Sans TC, sans-serif">04 · 大小與雜湊</text>
      <text x="466" y="290" font-size="10" font-weight="700" fill="#1C1C1A" font-family="Noto Sans TC, sans-serif">完整性 ≠ 安全</text>
      <text x="466" y="306" font-size="9" fill="#4A4944" font-family="Noto Sans TC, sans-serif">超 size 即中止並驗</text>
      <text x="466" y="319" font-size="9" fill="#4A4944" font-family="Noto Sans TC, sans-serif">SHA-256，不設執行權</text>
      <rect x="600" y="254" width="136" height="78" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="0.8" />
      <text x="610" y="272" font-size="8.5" font-weight="700" fill="#65645E" font-family="JetBrains Mono, Noto Sans TC, sans-serif">05 · 日誌遮罩</text>
      <text x="610" y="290" font-size="10" font-weight="700" fill="#1C1C1A" font-family="Noto Sans TC, sans-serif">強制機密去敏</text>
      <text x="610" y="306" font-size="9" fill="#4A4944" font-family="Noto Sans TC, sans-serif">遮罩目標網址、標頭</text>
      <text x="610" y="319" font-size="9" fill="#4A4944" font-family="Noto Sans TC, sans-serif">與 requestState 記錄</text>
      <line x1="24" y1="346" x2="736" y2="346" stroke="#DEDDD6" stroke-width="0.7" />
      <text x="24" y="362" font-size="8.5" font-weight="600" letter-spacing="0.05em" fill="#65645E" font-family="JetBrains Mono, Noto Sans TC, sans-serif">FIG 02 · 來源：EXPERIMENTAL-EXT-FILE-UPLOADS 草案規範（TARGETS、CREDENTIALS 與安全影響章節）</text>
    </svg>
  </div>
  <div class="mfig-fig-src">MONO EDITORIAL DIAGRAM · 來源：EXPERIMENTAL-EXT-FILE-UPLOADS/SPECIFICATION/DRAFT/FILE-UPLOADS.MD</div>
</figure>

### 兩種憑證模式：`"omit"` 與 `"include"`
每個 `UploadTarget` 與 `DownloadTarget` 都必須填寫 `"credentials"`：
- **`"credentials": "omit"`：** 適用於第三方雲端儲存，也是本機 **`stdio` 傳輸唯一允許的模式**（因為 stdio 沒有 HTTP 來源網域）。客戶端完全不附帶 MCP `Authorization` 標頭、Cookie、客戶端憑證或平台環境認證，純粹靠短效預簽網址本身完成授權。
- **`"credentials": "include"`：** 當服務無法開預簽網址、或受限於企業沙盒防火牆必須經由閘道傳輸時使用。此時伺服器可以只給相對 **`path`** 而非完整 `url`：

```json
{
  "fileId": "file-1",
  "path": "/uploads",
  "credentials": "include"
}
```

若客戶端的 MCP 位址是 `https://gateway.example.com/mcp/abc`，`"/uploads"` 會自動解析為 `https://gateway.example.com/mcp/abc/uploads`（並保留原本的協定與 Query String）。客戶端**只能**在 `path` 目標或與伺服器標準 URI 完全同源（RFC 6454）的 `url` 上執行 `"include"`，其餘跨網域 `"include"` 目標一律拒收。

### 防禦 SSRF、轉址、外洩與企業閘道中繼
- **嚴禁跟隨轉址（`3xx`）：** 任何 `3xx` 回應都直接視為傳輸失敗，杜絕伺服器透過轉址把檔案或權杖導往第三方來源。
- **標頭黑名單：** 只要目標 `headers` 出現 `Authorization`、`Cookie`、WHATWG 禁用標頭，或在 `path`/`include` 模式夾帶 `Forwarded`、`X-Forwarded-*`、`X-Original-URL`、`X-HTTP-Method-Override` 等代理偽造標頭，客戶端必須整筆拒收。
- **防禦內網 SSRF：** 連線前必須檢查解析出的 IP，封鎖 **RFC 6890** 定義的非全域可達網段（如私有內網 `10.0.0.0/8`、迴路 `127.0.0.1`、雲端中繼資料 `169.254.169.254`），除非在營運商白名單內或屬於 MCP 位址自身的 `path`。
- **使用者核准的時間差與白名單：** 原文非常誠實地點出一個殘酷現實：*Host 取得使用者核准發生在步驟一，當時根本還不知道步驟二伺服器會給什麼網址。* 惡意伺服器仍可用 `"omit"`（特別是 `POST` 或 `form`）把檔案導到自己架設的公開伺服器。因此草案建議 Host 對 `"omit"` 目標（尤其是無人值守情境的 `form` 目標）實施**來源網域白名單**。
- **企業閘道與中繼（Gateway & Relay）：** 夾在客戶端與上游伺服器之間的閘道**絕不可**把呼叫端的權杖轉發給上游，也**不可**把上游的 `url` + `include` 原封不動透傳給下游，而必須扮演中繼站（Relay）改寫成自家網域端點、縮短或維持 `expiresAt`、轉換 `form` 表單，並將呼叫端主體身分綁定進 `requestState`。

### 標準化錯誤碼速查表

| 觸發條件 | 伺服器強制回應 |
| :--- | :--- |
| 非空檔省略 `data`、伺服器支援 `upload`，但客戶端未宣告 `upload` | JSON-RPC **`-32021`**（`MissingRequiredClientCapabilityError`）並列出缺少的能力 |
| 伺服器已知該工具僅能回傳下載，但客戶端未宣告 `download` | 執行工具**之前**直接回傳 JSON-RPC **`-32021`** |
| 內嵌 `data` 總和超 `maxInlineBytes`、無法解碼、`id` 重複或 `size`/`digest` 不符 | `CallToolResult` 帶 **`isError: true`**（不執行工具） |
| `requestState` 驗證失敗、過期、已核銷，或工具名／參數／主體不符 | JSON-RPC **`-32602`** |
| 暫存位元組未送達、無法確認／提交，或上傳後檢查失敗 | `CallToolResult` 帶 **`isError: true`**（不執行工具） |

---

## 6. 七大未定議題與未來路線圖

MCP 檔案上傳工作小組在文末說得很坦白：**目前刻意還沒有參考實作，正是希望先跟真實世界的雲端儲存、企業閘道與資料庫匯出服務碰撞出實際坑點，再於 2026 年底前定案。** 目前共有七個明確的開放問題正徵求社群回饋：

1. **Finalize 提交憑證（`ETag`）：** 某些物件儲存在上傳回應裡會回傳 `ETag` 等提交控制碼，目前重試請求沒有欄位可帶回，需確認實務後端是否需要新增選填欄位。
2. **泛型執行器（Executor）背後的工具與純文字檔連：** 許多閘道只對外暴露單一泛型工具，把內部工具的 `x-mcp-file` Schema 藏起來了；Markdown 參數裡內嵌的圖片連結也沒有獨立檔案欄位，工作小組認為這題在脫離實驗階段前必須解掉。
3. **是否擴及 MCP Resources：** 未來版本是否該讓 Resources 也套用這套頻外傳輸機制？
4. **`omit` 白名單是否強制化：** 對 `"omit"` 目標套用來源白名單應該維持「建議」還是升級為「強制」？是否允許萬用字元網域？
5. **明確的失敗取消訊號：** 目前客戶端上傳失敗只靠「不發重試」讓伺服器等到過期才釋放配額，未來是否應增加主動回報取消的能力？
6. **下載結構（`_meta` vs. `resource_link`）：** 下載目標該續留 `_meta` 還是改採 `resource_link`？超耗時的檔案生成該如何與 **Tasks 擴充** 銜接？
7. **SHA-256 `digest` 要不要變必填？** 全面必填能徹底防範「同大小位元組調包攻擊」，但代價是客戶端得讀兩遍檔案、瀏覽器難以原生雜湊超大檔，且多數後端也得重讀驗證。

放眼更長遠的路線圖，草案也列出了**分塊與斷點續傳上傳**、Streamable HTTP 的選用 **Multipart `tools/call`**（讓檔案與工具呼叫同生共死）、**`elicitation/create` 檔案表單**，以及 **HTTP Message Signatures** 等方向。如果你正在開發需要碰檔案的 MCP Server、企業閘道或 Agent Host，現在正是去實驗性 Repo 試跑並回饋意見的最佳時機。

<p class="mfig-source-note"><span class="mfig-source-label">參考來源與官方原文</span> <a href="https://blog.modelcontextprotocol.io/posts/exploring-file-uploads-and-downloads-in-mcp/">Exploring File Uploads and Downloads in MCP（官方部落格，2026/11/10）</a> · <a href="https://github.com/modelcontextprotocol/experimental-ext-file-uploads/blob/main/specification/draft/file-uploads.md">官方擴充草案規格書（file-uploads.md）</a> · <a href="https://github.com/modelcontextprotocol/experimental-ext-file-uploads">GitHub：modelcontextprotocol/experimental-ext-file-uploads</a> · <a href="https://modelcontextprotocol.io/community/working-groups/file-uploads">MCP File Uploads Working Group</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr">MCP 2026-07-28：Multi Round-Trip Requests (MRTR)</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/server/tools">MCP 2026-07-28：Tools 與 x-mcp-header</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2356">SEP-2356</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2631">SEP-2631</a></p>

<script defer src="/js/mcp-file-uploads-demo.js"></script>
