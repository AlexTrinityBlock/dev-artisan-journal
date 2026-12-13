---
title: "白話拆解 MCP 2026-07-28 新版規範：無狀態核心、MRTR、標頭路由與完整變更實戰指南"
description: "好懂又詳細的 Model Context Protocol (MCP) 2026-07-28 正式版全解析：從移除 Session 與交握的無狀態核心（SEP-2567/2575）、多往返請求 MRTR（SEP-2322）、HTTP 標頭路由（SEP-2243）、快取提示（SEP-2549）、Tasks 官方擴充（SEP-2663）到 OAuth 資安強化、棄用清單與互動式封包比對實驗室。"
pubDate: 2026-11-30T04:07:09+01:00
category: "AI"
tags: ["MCP", "Model Context Protocol", "AI Agents", "JSON-RPC", "HTTP", "OAuth", "Protocol Design"]
keywords: ["MCP 2026-07-28", "Model Context Protocol (MCP)", "無狀態 MCP", "MRTR", "SEP-2567", "SEP-2322", "JSON-RPC", "OAuth 2.1", "Agent 系統架構", "AI 工程師"]
featured: false
author: "Alex.Hsiao"
readTime: "14 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "Model Context Protocol 官方部落格於 2026 年 7 月 28 日發佈的 The 2026-07-28 Specification 正式版主視覺"
---

# 白話拆解 MCP 2026-07-28 新版規範：無狀態核心、MRTR、標頭路由與完整變更實戰指南

2026 年 7 月 28 日，Model Context Protocol（MCP）維護團隊正式發佈 **`2026-07-28` 規範版本**——這也是 MCP 誕生以來**幅度最大、影響最深遠的一次架構升級**。隨著 Tier 1 SDK 每月下載量逼近 5 億次（TypeScript 與 Python SDK 累積下載雙雙突破 10 億大關），越來越多團隊在雲端正式環境部署遠端 MCP Server 時，都撞上了同一面牆：**綁定單一連線的有狀態 Session 與長開雙向串流，根本很難在一般雲端負載平衡器後面平滑擴展。**

`2026-07-28` 就是為了從根源解決這個痛點而生。它把 MCP 從原本「**有狀態、靠交握綁定連線的雙向管道**」，全面重構為「**無狀態、雲原生的請求／回應核心**」，並一次補齊 HTTP 標頭路由、原生快取提示、多往返請求（MRTR）、正式 Extensions 擴充框架、OAuth 2.1 資安強化，以及保證至少 12 個月緩衝期的功能淘汰政策。

<p class="mfig-source-note"><span class="mfig-source-label">官方原文來源</span> <a href="https://modelcontextprotocol.io/specification/2026-07-28/changelog">MCP 2026-07-28 官方變更日誌（Changelog）</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28">MCP 2026-07-28 規範總覽</a> · <a href="https://blog.modelcontextprotocol.io/posts/2026-07-28/">MCP 官方發佈公告（Blog）</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/deprecated">正式棄用功能登錄表</a> · <a href="https://github.com/modelcontextprotocol/specification/compare/2025-11-25...2026-07-28">GitHub 完整差異比對（2025-11-25 → 2026-07-28）</a></p>

## 30 秒白話總結：從「專線通話」進化成「自帶回郵地址的明信片」

如果你好奇為什麼 `2026-07-28` 一次改動這麼多項目，只要記住一個生活比喻就能瞬間貫通全局：

- **舊版 MCP（`2025-11-25` 及以前）像「打專線電話」。** 還沒正式問問題之前，雙方得先寒暄交握（`initialize` + `notifications/initialized`）、領一張通話證（`Mcp-Session-Id`），之後每通呼叫都要被黏性負載平衡或 Redis 綁在同一台伺服器上；如果伺服器中途想問使用者確認，還得透過長開的 SSE 管道反向插話。
- **新版 MCP（`2026-07-28`）像「自帶完整資料與回郵地址的明信片」。** **沒有開場交握，也沒有 Session 標頭**。每一筆 JSON-RPC `POST` 請求都直接在 `_meta` 裡寫明協議版本、用戶端能力與身分，同時把方法名與工具名鏡射到 HTTP 標頭（`Mcp-Method`、`Mcp-Name`、`Mcp-Param-*`），讓任何一台無狀態副本都能在普通輪詢 Load Balancer 後面直接接單。就算工具執行到一半需要問人類問題，伺服器也只需回傳 `resultType: "input_required"` 與加密簽章的 `requestState`，等用戶端蒐集完答案再寄下一張明信片回來接續完成！

在進入逐項拆解前，先直接玩玩看下方的**互動式變更總表與封包比對實驗室**——你可以依領域篩選，點擊任一項目立刻查看「為什麼改」、Client／Server 遷移影響，以及 `2025-11-25` vs. `2026-07-28` 的真實封包差異。

<section class="m728-lab" data-m728-changelog data-lang="zh-hant" aria-labelledby="m728-lab1-title">
  <div class="m728-lab-head">
    <div>
      <span class="m728-lab-kicker">LIVE INTERACTIVE LAB // 01 · 完整變更日誌與封包比對探索器</span>
      <h3 class="m728-lab-title" id="m728-lab1-title">互動檢視 MCP 2026-07-28 全部重大變更、資安強化與棄用項目</h3>
      <p class="m728-lab-sub">依協議面向篩選並點擊任意列，立即對照升級前後的 HTTP 標頭與 JSON-RPC 封包結構，以及 Client／Server 各自的修改重點。</p>
    </div>
    <span class="m728-lab-badge">INTERACTIVE · HTML/CSS/JS</span>
  </div>
  <div class="m728-controls">
    <div class="m728-pill-group" role="group" aria-label="依領域篩選變更項目">
      <button type="button" class="m728-pill" data-m728-filter="all" aria-pressed="true">全部項目 (15)</button>
      <button type="button" class="m728-pill" data-m728-filter="breaking" aria-pressed="false">無狀態核心 (4)</button>
      <button type="button" class="m728-pill" data-m728-filter="mrtr" aria-pressed="false">MRTR 與擴充 (3)</button>
      <button type="button" class="m728-pill" data-m728-filter="transport" aria-pressed="false">HTTP 與錯誤碼 (3)</button>
      <button type="button" class="m728-pill" data-m728-filter="schema" aria-pressed="false">快取與 Schema (2)</button>
      <button type="button" class="m728-pill" data-m728-filter="auth" aria-pressed="false">OAuth 與棄用 (3)</button>
    </div>
  </div>
  <div class="m728-table-wrap">
    <table class="m728-table">
      <thead>
        <tr>
          <th>變更項目</th>
          <th>層級</th>
          <th>SEP / 規範</th>
        </tr>
      </thead>
      <tbody data-m728-tbody></tbody>
    </table>
  </div>
  <div class="m728-inspector">
    <div class="m728-insp-top">
      <h4 class="m728-insp-name" data-m728-insp="name">核心無狀態化：移除 initialize / initialized 交握</h4>
      <a class="m728-insp-link" data-m728-insp-link href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2575" target="_blank" rel="noopener">SEP-2575 · 閱讀官方 SEP / 規範原文 ↗</a>
    </div>
    <p class="m728-insp-why" data-m728-insp="why"></p>
    <div class="m728-impact-row">
      <div class="m728-impact-box">
        <span class="m728-impact-label">CLIENT 端遷移影響</span>
        <span class="m728-impact-text" data-m728-insp="client"></span>
      </div>
      <div class="m728-impact-box">
        <span class="m728-impact-label">SERVER 端遷移影響</span>
        <span class="m728-impact-text" data-m728-insp="server"></span>
      </div>
    </div>
    <div class="m728-diff-grid">
      <div class="m728-diff-col">
        <div class="m728-diff-head">升級前 · 2025-11-25（舊版有狀態）</div>
        <pre class="m728-code-box is-legacy" data-m728-insp="before"></pre>
      </div>
      <div class="m728-diff-col">
        <div class="m728-diff-head is-modern">升級後 · 2026-07-28（新版無狀態）</div>
        <pre class="m728-code-box" data-m728-insp="after"></pre>
      </div>
    </div>
  </div>
  <div class="m728-lab-foot">
    <span>LAB 01 · 逐條核對自 MODELCONTEXTPROTOCOL.IO/SPECIFICATION/2026-07-28/CHANGELOG</span>
    <span>點擊任一列或按 Enter 切換封包差異</span>
  </div>
</section>

---

## 一、最核心的架構翻轉：無狀態核心與顯式 Handle（`SEP-2567`、`SEP-2575`）

從巨觀定位來看，MCP 的角色沒有變——它依然是連接 **AI 應用端（Host / Client）** 與 **外部工具與資料源（MCP Server）** 的開放 JSON-RPC 2.0 協議：

<figure class="m728-avif-fig">
  <img src="/images/mcp-2026-07-28-spec/fig01-mcp-overview.avif" alt="MCP 官方架構概覽圖：左側聊天介面、IDE 與 AI 應用透過標準化 MCP 協議連接右側資料庫、開發工具與生產力工具" width="1200" height="469" loading="lazy" />
  <figcaption><strong>MCP 官方架構總覽（已壓縮 AVIF，15.8 KB）：</strong> MCP 依然負責標準化串接 AI 應用與外部工具／資料源；<code>2026-07-28</code> 真正徹底翻新的是底層傳輸與狀態模型，讓遠端 MCP Server 能像一般無狀態 HTTP 微服務一樣輕鬆運作與擴展。來源：<a href="https://modelcontextprotocol.io/docs/2026-07-28/getting-started/intro">MCP 2026-07-28 官方文件</a>。</figcaption>
</figure>

把鏡頭拉近到傳輸層與生命週期，就能清楚看見 `2025-11-25` 與 `2026-07-28` 之間的根本分水嶺：

<figure class="mfig-fig mfig-fig-arch">
  <figcaption>
    <span class="mfig-tag">FIG 01 // 協議架構演進藍圖</span>
    <div class="mfig-fig-title">從綁定連線的有狀態管道，到雲原生無狀態協議：2025-11-25 vs. 2026-07-28</div>
    <p class="mfig-fig-sub">依據 <code>SEP-2567</code>、<code>SEP-2575</code> 與 <code>SEP-2243</code> 繪製 · 移除連線層 Session 後，徹底解鎖普通輪詢負載平衡與標頭層 API Gateway 路由。</p>
  </figcaption>
  <div class="mfig-svg-wrap">
    <svg class="mfig-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 380" width="760" height="380" role="img" aria-label="MCP 2025-11-25 與 2026-07-28 架構對照圖">
      <rect x="0" y="0" width="760" height="380" fill="#F5F4F0"/>
      <rect x="8" y="8" width="744" height="364" fill="none" stroke="#DEDDD6" stroke-width="0.8"/>
      <rect x="18" y="20" width="724" height="132" fill="#F0EFEB" stroke="#C6C5BF" stroke-width="0.8" stroke-dasharray="4 3"/>
      <text x="30" y="38" font-family="Noto Sans Mono CJK TC, DejaVu Sans Mono, monospace" font-size="9" font-weight="700" letter-spacing="0.6" fill="#6A6963">升級前 · 2025-11-25（有狀態、綁定單一連線）</text>
      <rect x="30" y="50" width="152" height="86" fill="#F5F4F0" stroke="#8F8E88" stroke-width="0.8"/>
      <text x="106" y="72" text-anchor="middle" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif" font-size="11" font-weight="700" fill="#4A4944">1. 啟動交握</text>
      <text x="106" y="96" text-anchor="middle" font-family="Noto Sans Mono CJK TC, DejaVu Sans Mono, monospace" font-size="9" fill="#6A6963">initialize +</text>
      <text x="106" y="114" text-anchor="middle" font-family="Noto Sans Mono CJK TC, DejaVu Sans Mono, monospace" font-size="9" fill="#6A6963">initialized</text>
      <line x1="182" y1="93" x2="206" y2="93" stroke="#8F8E88" stroke-width="1"/>
      <polygon points="210,93 203,89 203,97" fill="#8F8E88"/>
      <rect x="212" y="50" width="152" height="86" fill="#F5F4F0" stroke="#8F8E88" stroke-width="0.8"/>
      <text x="288" y="72" text-anchor="middle" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif" font-size="11" font-weight="700" fill="#4A4944">2. 黏性 Session</text>
      <text x="288" y="96" text-anchor="middle" font-family="Noto Sans Mono CJK TC, DejaVu Sans Mono, monospace" font-size="9" fill="#6A6963">Mcp-Session-Id</text>
      <text x="288" y="114" text-anchor="middle" font-family="Noto Sans Mono CJK TC, DejaVu Sans Mono, monospace" font-size="8.5" fill="#6A6963">每筆請求綁定狀態</text>
      <line x1="364" y1="93" x2="388" y2="93" stroke="#8F8E88" stroke-width="1"/>
      <polygon points="392,93 385,89 385,97" fill="#8F8E88"/>
      <rect x="394" y="50" width="152" height="86" fill="#E8E7E1" stroke="#8F8E88" stroke-width="0.8"/>
      <text x="470" y="72" text-anchor="middle" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif" font-size="11" font-weight="700" fill="#4A4944">3. 黏性 LB / Redis</text>
      <text x="470" y="96" text-anchor="middle" font-family="Noto Sans Mono CJK TC, DejaVu Sans Mono, monospace" font-size="8.8" fill="#4A4944">鎖定單一伺服器節點</text>
      <text x="470" y="114" text-anchor="middle" font-family="Noto Sans Mono CJK TC, DejaVu Sans Mono, monospace" font-size="8.5" fill="#6A6963">長開 GET SSE 通道</text>
      <line x1="546" y1="93" x2="570" y2="93" stroke="#8F8E88" stroke-width="1"/>
      <polygon points="574,93 567,89 567,97" fill="#8F8E88"/>
      <rect x="576" y="50" width="154" height="86" fill="#F5F4F0" stroke="#8F8E88" stroke-width="0.8"/>
      <text x="653" y="72" text-anchor="middle" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif" font-size="11" font-weight="700" fill="#4A4944">4. 伺服器反向推播</text>
      <text x="653" y="96" text-anchor="middle" font-family="Noto Sans Mono CJK TC, DejaVu Sans Mono, monospace" font-size="8.8" fill="#6A6963">elicitation / roots</text>
      <text x="653" y="114" text-anchor="middle" font-family="Noto Sans Mono CJK TC, DejaVu Sans Mono, monospace" font-size="8.5" fill="#6A6963">在 SSE 中主動發請求</text>
      <rect x="18" y="166" width="724" height="168" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1.1"/>
      <text x="30" y="185" font-family="Noto Sans Mono CJK TC, DejaVu Sans Mono, monospace" font-size="9" font-weight="700" letter-spacing="0.6" fill="#1C1C1A">升級後 · 2026-07-28（無狀態、雲原生請求／回應核心）</text>
      <rect x="30" y="198" width="152" height="90" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="1"/>
      <text x="106" y="220" text-anchor="middle" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif" font-size="11" font-weight="700" fill="#1C1C1A">1. 自描述 POST 請求</text>
      <text x="106" y="244" text-anchor="middle" font-family="Noto Sans Mono CJK TC, DejaVu Sans Mono, monospace" font-size="8.5" fill="#4A4944">零交握 · _meta 自帶</text>
      <text x="106" y="262" text-anchor="middle" font-family="Noto Sans Mono CJK TC, DejaVu Sans Mono, monospace" font-size="8.5" font-weight="700" fill="#1C1C1A">版本、能力與身分</text>
      <line x1="182" y1="243" x2="206" y2="243" stroke="#1C1C1A" stroke-width="1.2"/>
      <polygon points="210,243 203,239 203,247" fill="#1C1C1A"/>
      <rect x="212" y="198" width="152" height="90" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="1"/>
      <text x="288" y="220" text-anchor="middle" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif" font-size="11" font-weight="700" fill="#1C1C1A">2. 標頭層路由／授權</text>
      <text x="288" y="244" text-anchor="middle" font-family="Noto Sans Mono CJK TC, DejaVu Sans Mono, monospace" font-size="8.4" font-weight="700" fill="#1C1C1A">Mcp-Method / Mcp-Name</text>
      <text x="288" y="262" text-anchor="middle" font-family="Noto Sans Mono CJK TC, DejaVu Sans Mono, monospace" font-size="8.2" fill="#4A4944">Mcp-Param-*（SEP-2243）</text>
      <line x1="364" y1="243" x2="388" y2="243" stroke="#1C1C1A" stroke-width="1.2"/>
      <polygon points="392,243 385,239 385,247" fill="#1C1C1A"/>
      <rect x="394" y="198" width="152" height="90" fill="#1C1C1A"/>
      <text x="470" y="220" text-anchor="middle" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif" font-size="11" font-weight="700" fill="#F0EFEB">3. 一般輪詢負載平衡</text>
      <text x="470" y="244" text-anchor="middle" font-family="Noto Sans Mono CJK TC, DejaVu Sans Mono, monospace" font-size="8.5" fill="#DCDAD2">任意副本皆可接單</text>
      <text x="470" y="262" text-anchor="middle" font-family="Noto Sans Mono CJK TC, DejaVu Sans Mono, monospace" font-size="8.5" font-weight="700" fill="#F0EFEB">免黏性 Session / Redis</text>
      <line x1="546" y1="243" x2="570" y2="243" stroke="#1C1C1A" stroke-width="1.2"/>
      <polygon points="574,243 567,239 567,247" fill="#1C1C1A"/>
      <rect x="576" y="198" width="154" height="90" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="1"/>
      <text x="653" y="220" text-anchor="middle" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif" font-size="11" font-weight="700" fill="#1C1C1A">4. 多型態結果回應</text>
      <text x="653" y="244" text-anchor="middle" font-family="Noto Sans Mono CJK TC, DejaVu Sans Mono, monospace" font-size="8.5" font-weight="700" fill="#1C1C1A">resultType: complete</text>
      <text x="653" y="262" text-anchor="middle" font-family="Noto Sans Mono CJK TC, DejaVu Sans Mono, monospace" font-size="8.3" fill="#4A4944">| input_required | task</text>
      <rect x="30" y="298" width="700" height="24" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="0.7"/>
      <text x="380" y="314" text-anchor="middle" font-family="Noto Sans Mono CJK TC, DejaVu Sans Mono, monospace" font-size="8.5" font-weight="600" fill="#1C1C1A">選用探索：server/discover（可快取 ttlMs） · 變更訂閱：POST subscriptions/listen</text>
      <line x1="18" y1="346" x2="742" y2="346" stroke="#DEDDD6" stroke-width="0.8"/>
      <text x="18" y="361" font-family="Noto Sans Mono CJK TC, DejaVu Sans Mono, monospace" font-size="8.2" font-weight="600" fill="#6A6963">核心架構轉折：移除連線層狀態 -&gt; 改由顯式 Handle 與每筆請求 _meta 承載上下文</text>
      <text x="742" y="361" text-anchor="end" font-family="Noto Sans Mono CJK TC, DejaVu Sans Mono, monospace" font-size="8.2" font-weight="700" fill="#4A4944">SEP-2567 · SEP-2575</text>
    </svg>
  </div>
  <div class="mfig-fig-src">來源 · 依據 MCP 2026-07-28 官方規範（SEP-2567、SEP-2575、SEP-2243）整理</div>
</figure>

以下四條核心新規則，決定了整個無狀態核心如何運作：

1. **移除 `Mcp-Session-Id` 與依連線變動的清單（[SEP-2567](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2567)）：** Streamable HTTP 不再有協議層 Session，`tools/list`、`resources/list`、`prompts/list` 也不再因單一連線狀態而異。需要強調的是：**「協議無狀態」不等於「應用不能有狀態」**——如果你的伺服器需要跨多次工具呼叫維護瀏覽器分頁、程式碼沙箱或資料庫交易，只要讓工具回傳一個**顯式 Handle**（例如 `sandboxId: "sbx_7f3a"`），讓模型在後續呼叫時當成一般參數傳回即可！官方指出，這比把狀態藏在傳輸層更好，因為模型看得到 Handle，能更精準地在多個工具之間串接。
2. **移除 `initialize` / `notifications/initialized` 交握（[SEP-2575](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2575)）：** 每筆請求都自給自足，`_meta` 裡有兩個**必填欄位**（缺任一項，伺服器必須回傳 JSON-RPC `-32602` 與 HTTP `400 Bad Request`）：
   - `io.modelcontextprotocol/protocolVersion`（例如 `"2026-07-28"`）
   - `io.modelcontextprotocol/clientCapabilities`（例如 `{ "elicitation": { "form": {} }, "extensions": { ... } }`）
   - 另外，用戶端**建議（SHOULD）**每筆請求附上 `io.modelcontextprotocol/clientInfo`，伺服器**建議**每筆回應的 `_meta` 附上 `io.modelcontextprotocol/serverInfo`（僅供顯示與除錯，不可作為安全判斷依據）。
3. **新增強制實作的 `server/discover` RPC（[SEP-2575](https://modelcontextprotocol.io/specification/2026-07-28/server/discover)）：** 所有 `2026-07-28` 伺服器**必須（MUST）**實作 `server/discover`，一次回傳 `supportedVersions`、`capabilities`、給 LLM 的 `instructions`、`serverInfo` 與快取提示（`ttlMs`、`cacheScope`）。HTTP 用戶端**不一定要先呼叫它**，可以直接呼叫 `tools/list` 或 `tools/call`，遇到版本不符再從 `UnsupportedProtocolVersionError`（`-32022`）挑版本重試；在 `stdio` 上則是標準的雙時代探測起點。
4. **全面淘汰連線全域副作用（移除 `ping`、`logging/setLevel`、`notifications/roots/list_changed`）：** 由於同一條 `stdio` 行程或 HTTP 端點可能交錯處理多個無關對話，協議禁止再修改整條連線的全域設定。想對某次除錯請求開啟伺服器日誌？直接在該筆請求的 `_meta` 帶入 `io.modelcontextprotocol/logLevel`——若請求未附此欄位，伺服器**嚴禁（MUST NOT）**送出 `notifications/message`。

---

## 二、無狀態如何與人類互動或跑長任務？MRTR、`resultType` 與 Tasks 擴充（`SEP-2322`、`SEP-2663`）

大家第一個冒出來的疑問一定是：**「如果沒有長開雙向串流了，那工具做到一半要跳表單問使用者確認，或是要跑 10 分鐘的 CI 部署，該怎麼辦？」**

`2026-07-28` 用非常俐落的設計一次解決這兩種情境：它規定**每一筆 JSON-RPC 成功結果都必須帶有 `resultType` 欄位**（核心定義 `"complete"` 與 `"input_required"`，擴充則可定義如 `"task"`；面對不帶 `resultType` 的舊版伺服器，用戶端必須將其視為 `"complete"`）：

<figure class="mfig-fig mfig-fig-arch">
  <figcaption>
    <span class="mfig-tag">FIG 02 // 無狀態互動與非同步任務模式</span>
    <div class="mfig-fig-title">無狀態伺服器如何向人類要輸入（MRTR）與執行長任務（Tasks 官方擴充）</div>
    <p class="mfig-fig-sub">依據 <code>SEP-2322</code>（Multi Round-Trip Requests）與 <code>SEP-2663</code>（<code>io.modelcontextprotocol/tasks</code>）繪製 · 徹底告別長連線反向 RPC。</p>
  </figcaption>
  <div class="mfig-svg-wrap">
    <svg class="mfig-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 376" width="760" height="376" role="img" aria-label="MRTR 與 Tasks 擴充的無狀態互動流程對照圖">
      <rect x="0" y="0" width="760" height="376" fill="#F5F4F0"/>
      <rect x="8" y="8" width="744" height="360" fill="none" stroke="#DEDDD6" stroke-width="0.8"/>
      <rect x="18" y="20" width="354" height="314" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1"/>
      <text x="30" y="39" font-family="Noto Sans Mono CJK TC, DejaVu Sans Mono, monospace" font-size="9" font-weight="700" fill="#1C1C1A">模式 A · MRTR 多往返請求（核心 · SEP-2322）</text>
      <text x="30" y="54" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif" font-size="9.5" fill="#6A6963">短互動補充輸入 · 伺服器端完全無狀態</text>
      <rect x="30" y="64" width="330" height="34" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="42" y="85" font-family="Noto Sans Mono CJK TC, DejaVu Sans Mono, monospace" font-size="9" font-weight="600" fill="#1C1C1A">1. POST tools/call (id: 1) -&gt; 副本 A</text>
      <line x1="195" y1="98" x2="195" y2="112" stroke="#1C1C1A" stroke-width="1"/>
      <polygon points="195,116 191,109 199,109" fill="#1C1C1A"/>
      <rect x="30" y="118" width="330" height="44" fill="#1C1C1A"/>
      <text x="42" y="136" font-family="Noto Sans Mono CJK TC, DejaVu Sans Mono, monospace" font-size="9.2" font-weight="700" fill="#F0EFEB">2. resultType: "input_required"</text>
      <text x="42" y="152" font-family="Noto Sans Mono CJK TC, DejaVu Sans Mono, monospace" font-size="8.4" fill="#DCDAD2">回傳 inputRequests + AEAD 簽章 requestState</text>
      <line x1="195" y1="162" x2="195" y2="176" stroke="#1C1C1A" stroke-width="1"/>
      <polygon points="195,180 191,173 199,173" fill="#1C1C1A"/>
      <rect x="30" y="182" width="330" height="32" fill="#E8E7E1" stroke="#4A4944" stroke-width="0.8" stroke-dasharray="3 2"/>
      <text x="42" y="202" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif" font-size="9.5" font-weight="600" fill="#1C1C1A">3. 用戶端向使用者顯示表單並取得回覆</text>
      <line x1="195" y1="214" x2="195" y2="228" stroke="#1C1C1A" stroke-width="1"/>
      <polygon points="195,232 191,225 199,225" fill="#1C1C1A"/>
      <rect x="30" y="234" width="330" height="44" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="42" y="252" font-family="Noto Sans Mono CJK TC, DejaVu Sans Mono, monospace" font-size="9" font-weight="700" fill="#1C1C1A">4. 重試 tools/call (id: 2) -&gt; 副本 B 也可接手</text>
      <text x="42" y="268" font-family="Noto Sans Mono CJK TC, DejaVu Sans Mono, monospace" font-size="8.2" fill="#4A4944">附原參數 + inputResponses + requestState</text>
      <line x1="195" y1="278" x2="195" y2="290" stroke="#1C1C1A" stroke-width="1"/>
      <polygon points="195,294 191,287 199,287" fill="#1C1C1A"/>
      <rect x="30" y="296" width="330" height="28" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="1.1"/>
      <text x="42" y="314" font-family="Noto Sans Mono CJK TC, DejaVu Sans Mono, monospace" font-size="9" font-weight="700" fill="#1C1C1A">5. resultType: "complete"（回傳最終結果）</text>
      <rect x="388" y="20" width="354" height="314" fill="#F0EFEB" stroke="#4A4944" stroke-width="1"/>
      <text x="400" y="39" font-family="Noto Sans Mono CJK TC, DejaVu Sans Mono, monospace" font-size="9" font-weight="700" fill="#1C1C1A">模式 B · TASKS 官方擴充（SEP-2663）</text>
      <text x="400" y="54" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif" font-size="9.5" fill="#6A6963">長時間非同步任務 · io.modelcontextprotocol/tasks</text>
      <rect x="400" y="64" width="330" height="34" fill="#F5F4F0" stroke="#4A4944" stroke-width="0.9"/>
      <text x="412" y="85" font-family="Noto Sans Mono CJK TC, DejaVu Sans Mono, monospace" font-size="8.8" font-weight="600" fill="#1C1C1A">1. POST tools/call（宣告 tasks 擴充能力）</text>
      <line x1="565" y1="98" x2="565" y2="112" stroke="#4A4944" stroke-width="1"/>
      <polygon points="565,116 561,109 569,109" fill="#4A4944"/>
      <rect x="400" y="118" width="330" height="44" fill="#1C1C1A"/>
      <text x="412" y="136" font-family="Noto Sans Mono CJK TC, DejaVu Sans Mono, monospace" font-size="9.2" font-weight="700" fill="#F0EFEB">2. resultType: "task"（持久化 taskId）</text>
      <text x="412" y="152" font-family="Noto Sans Mono CJK TC, DejaVu Sans Mono, monospace" font-size="8.4" fill="#DCDAD2">status: working · ttlMs · pollIntervalMs</text>
      <line x1="565" y1="162" x2="565" y2="176" stroke="#4A4944" stroke-width="1"/>
      <polygon points="565,180 561,173 569,173" fill="#4A4944"/>
      <rect x="400" y="182" width="330" height="44" fill="#F5F4F0" stroke="#4A4944" stroke-width="0.9"/>
      <text x="412" y="200" font-family="Noto Sans Mono CJK TC, DejaVu Sans Mono, monospace" font-size="9" font-weight="700" fill="#1C1C1A">3. 用戶端輪詢 tasks/get(taskId)</text>
      <text x="412" y="216" font-family="Noto Sans Mono CJK TC, DejaVu Sans Mono, monospace" font-size="8.3" fill="#4A4944">若遇 input_required -&gt; 呼叫 tasks/update</text>
      <line x1="565" y1="226" x2="565" y2="236" stroke="#4A4944" stroke-width="1" stroke-dasharray="3 2"/>
      <polygon points="565,240 561,233 569,233" fill="#4A4944"/>
      <rect x="400" y="242" width="330" height="40" fill="#E8E7E1" stroke="#8F8E88" stroke-width="0.8"/>
      <text x="412" y="259" font-family="Noto Sans Mono CJK TC, DejaVu Sans Mono, monospace" font-size="8.8" font-weight="600" fill="#1C1C1A">4. 選用推播：透過 subscriptions/listen</text>
      <text x="412" y="274" font-family="Noto Sans Mono CJK TC, DejaVu Sans Mono, monospace" font-size="8.2" fill="#4A4944">notifications/tasks 攜帶完整任務狀態</text>
      <line x1="565" y1="282" x2="565" y2="292" stroke="#4A4944" stroke-width="1"/>
      <polygon points="565,296 561,289 569,289" fill="#4A4944"/>
      <rect x="400" y="298" width="330" height="26" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="1.1"/>
      <text x="412" y="315" font-family="Noto Sans Mono CJK TC, DejaVu Sans Mono, monospace" font-size="8.9" font-weight="700" fill="#1C1C1A">5. 終態：completed | failed | cancelled</text>
      <line x1="18" y1="346" x2="742" y2="346" stroke="#DEDDD6" stroke-width="0.8"/>
      <text x="18" y="361" font-family="Noto Sans Mono CJK TC, DejaVu Sans Mono, monospace" font-size="8.2" font-weight="600" fill="#6A6963">兩大模式徹底淘汰長連線上的伺服器反向 RPC，兼顧互動性與水平擴展</text>
      <text x="742" y="361" text-anchor="end" font-family="Noto Sans Mono CJK TC, DejaVu Sans Mono, monospace" font-size="8.2" font-weight="700" fill="#4A4944">SEP-2322 · SEP-2663</text>
    </svg>
  </div>
  <div class="mfig-fig-src">來源 · 依據 MCP 2026-07-28 MRTR 規範與 ext-tasks 官方擴充整理</div>
</figure>

### 多往返請求（MRTR — [SEP-2322](https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr)）

伺服器從今以後**不得**再於長開串流中主動發送 `elicitation/create`、`sampling/createMessage` 或 `roots/list`。改為在 `tools/call`、`prompts/get`、`resources/read`（僅限這三支方法）需要補充資訊時，直接結束第一輪請求並回傳 `InputRequiredResult`：

- **`inputRequests`**：以伺服器自訂鍵值對照的請求清單（僅限用戶端在 `_meta.clientCapabilities` 明確宣告支援的能力）。
- **`requestState`**：由伺服器定義、對用戶端完全不透明（opaque）的狀態字串，用戶端重試時必須原封不動帶回。規範特別警告：**伺服器必須將收到的 `requestState` 視為攻擊者可控輸入**；只要涉及授權或商務邏輯，**必須**使用 **HMAC 或 AEAD** 保護完整性，且**建議**在裡面包進使用者身分（principal）、極短過期時間（TTL）與原始請求方法＋參數摘要來防止重放攻擊。
- 也因為 URL 模式 Elicitation 改由重試原請求＋`requestState` 取得結果，`2026-07-28` 順勢移除了 `2025-11-25` 才剛引進的 **`notifications/elicitation/complete` 與 `elicitationId`**。

### 正式 Extensions 框架與重設計的 Tasks（[SEP-2663](https://modelcontextprotocol.io/extensions/tasks/overview)）

`ClientCapabilities` 與 `ServerCapabilities` 正式新增 `extensions` 欄位，以反向網域命名（例如 `io.modelcontextprotocol/tasks`、`io.modelcontextprotocol/ui`、Skills over MCP），讓專精功能獨立演進而不把核心規範撐肥。

在 `SEP-2663` 下，原本位於核心實驗區的 Tasks 正式移入 `io.modelcontextprotocol/tasks` 擴充，並做出四項關鍵改進：
1. **伺服器主動決定：** 只要用戶端在 `_meta` 宣告支援 `io.modelcontextprotocol/tasks`，伺服器可視實際耗時直接回傳 `CreateTaskResult`（`resultType: "task"`），不再需要每次呼叫前額外開關。
2. **以輪詢取代阻塞：** 移除阻塞式 `tasks/result` 與 `tasks/list`，改由用戶端依 `pollIntervalMs` 輪詢 `tasks/get`。
3. **中途互動改用 `tasks/update`：** 當任務進入 `status: "input_required"`，用戶端從 `tasks/get` 拿到 `inputRequests`，蒐集完答案呼叫 `tasks/update` 送回。
4. **選用即時推播：** 伺服器也可透過 `subscriptions/listen` 推送攜帶完整任務狀態的 `notifications/tasks`，省下輪詢成本。

---

## 三、Streamable HTTP 全面雲原生化：`subscriptions/listen` 與標頭層路由（`SEP-2575`、`SEP-2243`）

對需要把 MCP 放進 Envoy、NGINX、Cloudflare、Kong 或企業 API Gateway 後面的平台工程師來說，`2026-07-28` 的 Streamable HTTP 改動簡直是夢幻更新：

- **單一 `POST` 端點統一天下：** 移除舊版 `GET /mcp` SSE 端點以及 `resources/subscribe` / `resources/unsubscribe`，全部統一成 **`POST subscriptions/listen`**（[規範](https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/subscriptions)）。用戶端明確勾選要訂閱的事件（`toolsListChanged`、`promptsListChanged`、`resourcesListChanged`、`resourceSubscriptions`）；伺服器**必須**先回傳 `notifications/subscriptions/acknowledged`，並替每則通知標上 `_meta["io.modelcontextprotocol/subscriptionId"]`（即發起請求的 JSON-RPC ID）。至於單筆請求專屬的 `notifications/progress` 與 `notifications/message`，仍只會走在原請求自己的回應串流中，絕不混流。
- **移除 SSE 斷點續傳（`Last-Event-ID`）：** 伺服器不再需要維護事件重播緩衝區。若單筆回應的 SSE 串流中途斷線，該筆請求視同遺失，用戶端**必須**換新的請求 ID 重新發送；在 HTTP 上，用戶端直接關閉 SSE 串流即代表取消該筆請求（不需另送 `notifications/cancelled`）。規範也建議伺服器回傳 `X-Accel-Buffering: no` 避免反向代理緩衝 SSE，並定期送出 SSE 註解行（`:\r\n`）保活。
- **強制路由標頭與自訂 `x-mcp-header`（[SEP-2243](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2243)）：** 每筆 Streamable HTTP `POST` 都**必須**帶上 `MCP-Protocol-Version` 與 `Mcp-Method`，呼叫 `tools/call`、`resources/read`、`prompts/get` 時再必填 `Mcp-Name`。更強的是，伺服器可以在工具的 `inputSchema` 裡對靜態可達的基本型別參數（限 `string`、`integer`、`boolean`，不可用於 `number` 或 `items`/`oneOf`/`$ref` 內部）加上 `"x-mcp-header": "Region"`，合規 HTTP 用戶端就**必須**把該參數值自動鏡射成 `Mcp-Param-Region` 標頭！遇到中文或非安全 ASCII 字元時，則採統一的 Base64 哨兵格式編碼：

```http
POST /mcp HTTP/1.1
Host: api.example.com
Content-Type: application/json
Accept: application/json, text/event-stream
MCP-Protocol-Version: 2026-07-28
Mcp-Method: tools/call
Mcp-Name: execute_sql
Mcp-Param-Region: us-west1
Mcp-Param-Label: =?base64?SGVsbG8sIOS4lueVjA==?=
```

伺服器**必須**在解碼 `=?base64?...?=` 後，驗證所有標頭與 JSON Body 完全一致；若不一致必須回傳 HTTP `400 Bad Request` 與 **`HeaderMismatchError`（`-32020`）**。

---

## 四、快取、可觀測性、Schema 鬆綁與錯誤碼分段治理

除了上述大戲，`2026-07-28` 還有四項看似低調、但在生產環境超有感的細節強化：

1. **強制快取提示（`ttlMs` & `cacheScope` — [SEP-2549](https://modelcontextprotocol.io/specification/2026-07-28/server/utilities/caching)、PR #2855）＋ 確定性 `tools/list` 排序：**
   `server/discover`、`tools/list`、`prompts/list`、`resources/list`、`resources/read`、`resources/templates/list` 的所有 `"complete"` 回應，現在都**必須**附上 `ttlMs`（毫秒鮮度提示，`>= 0`）與 `cacheScope`（所有人共用的 `"public"`，或限同一授權脈絡的 `"private"`）。用戶端僅在實際需要時判斷 `now < t_received + ttlMs`、收到 `list_changed` 立刻失效、且絕不可快取 MRTR 重試結果。搭配「伺服器**建議**以固定確定性順序回傳 `tools/list`」的新規定，連上游 LLM 的 **Prompt Cache 命中率**都能大幅提升！
2. **完整 JSON Schema 2020-12 與任意 `structuredContent`（[SEP-2106](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2106)、PR #2710）：**
   `inputSchema` / `outputSchema` 正式鬆綁支援全部 JSON Schema 2020-12 關鍵字；`structuredContent` 不再受限於 JSON 物件，可直接回傳陣列或純量值；`schema.json` 也修正了先前生成器誤把 `minimum`/`maximum`/`default` 標成 `integer` 而非 `number` 的臭蟲。資安面上，規範明文**禁止預設自動抓取外部網路 `$ref`**（防範 SSRF），並要求對 `anyOf`/`oneOf`/`allOf` 驗證設下深度與耗時上限（防範 Schema DoS）。
3. **正式納入 OpenTelemetry 追蹤欄位（[SEP-414](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/414)）：**
   在 `_meta` 裡破例保留無前綴的 `traceparent`、`tracestate`、`baggage`，遵循 W3C Trace Context 與 Baggage 標準，讓跨 Agent 與工具伺服器的分散式追蹤無縫串接。
4. **錯誤碼分段治理（`-32020`..`-32099`）與資源不存在改為 `-32602`（[SEP-2164](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2164)）：**

| 錯誤碼 | `2026-07-28` 定義與狀態 | 含義與遷移注意事項 |
| :--- | :--- | :--- |
| **`-32000`..`-32019`** | 既有實作自訂區（Legacy） | 既有 SDK 沿用不中斷；新錯誤碼禁止再分配於此區段 |
| **`-32020`** | `HeaderMismatchError` | HTTP 標頭（`MCP-Protocol-Version`、`Mcp-Method`、`Mcp-Name`、`Mcp-Param-*`）與 Body 不符（由草案 `-32001` 重新編號） |
| **`-32021`** | `MissingRequiredClientCapabilityError` | 伺服器所需能力未列於 `_meta.clientCapabilities`（由草案 `-32003` 重新編號） |
| **`-32022`** | `UnsupportedProtocolVersionError` | 附 `data.supported` 版本清單供用戶端降版重試（由草案 `-32004` 重新編號） |
| **`-32602`** | Invalid Params（標準 JSON-RPC） | 同時用於 **Resource Not Found**（取代退役的 `-32002`）以及缺少必填 `_meta` 欄位 |
| **`-32002` / `-32042`** | 已退役（禁止再發出） | 舊版資源不存在（`-32002`，用戶端仍建議相容接收）與 `2025-11-25` URL Elicitation 錯誤碼（`-32042`） |

---

## 五、OAuth 2.1 資安強化、正式棄用清單與 12 個月淘汰政策

過去一年幾乎所有團隊都反映「授權（Authorization）是最花時間整合的一塊」。`2026-07-28` 一口氣堵住三個關鍵漏洞，並確立未來的用戶端註冊標準：

- **RFC 9207 `iss` 參數強制比對（[SEP-2468](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2468)）：** 授權伺服器應於回呼附上 `iss`，MCP 用戶端兌換授權碼前**必須**核對 `iss` 與原先記錄的發行者一致，徹底封殺授權伺服器混淆攻擊（Mix-up Attack）。
- **用戶端憑證嚴格綁定發行者（[SEP-2352](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2352)）：** 持久化儲存的用戶端憑證**必須**以授權伺服器的 `issuer` 為鍵值隔離，絕不可跨站複用；若受保護資源中繼資料更換了授權伺服器，用戶端必須重新註冊。
- **DCR 必填 `application_type`（[SEP-837](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/837)）：** 使用動態註冊時，用戶端必須明確指定 `"native"`（桌面／行動／CLI／localhost）或 `"web"`，徹底解決 OIDC 伺服器預設 `"web"` 導致本機 CLI `localhost` 回呼被拒的老問題。
- **棄用 DCR、全面轉向 Client ID Metadata Documents（[PR #2858](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2858)）：** 採用 CIMD 後，`client_id` 本身就是一個自託管的 HTTPS JSON 文件網址，跨不同授權伺服器完全可攜、無需重複動態註冊。用戶端註冊優先順序定為：**預先註冊 → CIMD → DCR 退路 → 提示使用者輸入**。

### 正式 12 個月功能生命週期與棄用登錄表（`SEP-2596`、`SEP-2577`）

除了以 **[SEP-1850](https://github.com/modelcontextprotocol/specification/pull/1850)** 正式化 `seps/` 目錄的 PR 審查流程外，`2026-07-28` 透過 **[Feature Lifecycle & Deprecation Policy](https://modelcontextprotocol.io/community/feature-lifecycle)** 確立 `Active → Deprecated → Removed` 三態治理，保證**至少 12 個月棄用緩衝期**（僅在無緩解手段的活躍資安風險時，可經核心維護者核准縮短至不少於 90 天），並強制 Tier 1 SDK 加上原生棄用標註與執行期警告：

| 正式棄用功能 | SEP / PR | 棄用起始版 | 官方建議遷移路徑 | 最早可移除時間 |
| :--- | :--- | :--- | :--- | :--- |
| **Roots** | [SEP-2577](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2577) | `2026-07-28` | 改由工具參數、資源 URI 或伺服器設定傳遞目錄與檔案路徑 | `2027-07-28`（含）之後的首個版本 |
| **Sampling** | [SEP-2577](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2577) | `2026-07-28` | 直接呼叫 LLM Provider API | `2027-07-28`（含）之後的首個版本 |
| **Logging** | [SEP-2577](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2577) | `2026-07-28` | `stdio` 輸出至 `stderr`，遠端服務改用 OpenTelemetry | `2027-07-28`（含）之後的首個版本 |
| **Dynamic Client Registration（RFC 7591）** | [PR #2858](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2858) | `2026-07-28` | 改用 [Client ID Metadata Documents](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/client-registration#client-id-metadata-documents)（CIMD） | `2027-07-28`（含）之後的首個版本 |
| **`includeContext`: `"thisServer"` / `"allServers"`** | [SEP-2596](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2596) | `2025-11-25` | 省略該欄位或設為 `"none"` | 隨 Sampling 同步移除 |
| **HTTP+SSE 舊版傳輸** | [SEP-2596](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2596) | `2025-03-26` | 遷移至 [Streamable HTTP](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http) | SEP-2596 定案後三個月 |

---

## 六、雙時代相容性模擬器與升級檢查清單

龐大生態不可能一夕切換，因此 `2026-07-28` 明確定義了 **新版（Modern）**、**舊版（Legacy，`2025-11-25` 及以前）** 與 **雙時代（Dual-era）** 三種實作。在下方的互動模擬器中，自由組合兩端版本、傳輸協定與錯誤情境，直接看懂官方 3×3 相容矩陣與封包軌跡！

<section class="m728-lab" data-m728-negotiator data-lang="zh-hant" aria-labelledby="m728-lab2-title">
  <div class="m728-lab-head">
    <div>
      <span class="m728-lab-kicker">LIVE INTERACTIVE LAB // 02 · 雙時代版本協商與錯誤碼模擬器</span>
      <h3 class="m728-lab-title" id="m728-lab2-title">實測 Modern、Dual-era 與 Legacy 在 HTTP 與 stdio 下的連線行為</h3>
      <p class="m728-lab-sub">切換 Client 時代、Server 時代、傳輸協定與各種錯誤／MRTR 情境，立即檢視相容結論、HTTP 狀態碼、JSON-RPC 錯誤碼與逐步驟封包軌跡。</p>
    </div>
    <span class="m728-lab-badge">INTERACTIVE · HTML/CSS/JS</span>
  </div>
  <div class="m728-sim-controls">
    <div class="m728-sim-group">
      <label class="m728-sim-label" for="m728-sel-client-hant">CLIENT 時代</label>
      <select class="m728-sim-select" id="m728-sel-client-hant" data-m728-sel="client">
        <option value="dual" selected>Dual-era 雙時代（2026-07-28 + 2025-11-25）</option>
        <option value="modern">Modern 純新版（2026-07-28）</option>
        <option value="legacy">Legacy 純舊版（2025-11-25）</option>
      </select>
    </div>
    <div class="m728-sim-group">
      <label class="m728-sim-label" for="m728-sel-server-hant">SERVER 時代</label>
      <select class="m728-sim-select" id="m728-sel-server-hant" data-m728-sel="server">
        <option value="modern" selected>Modern 純新版（2026-07-28）</option>
        <option value="dual">Dual-era 雙時代（兩者並行）</option>
        <option value="legacy">Legacy 純舊版（2025-11-25）</option>
      </select>
    </div>
    <div class="m728-sim-group">
      <label class="m728-sim-label" for="m728-sel-transport-hant">傳輸協定</label>
      <select class="m728-sim-select" id="m728-sel-transport-hant" data-m728-sel="transport">
        <option value="http" selected>Streamable HTTP</option>
        <option value="stdio">stdio（本機子行程）</option>
      </select>
    </div>
  </div>
  <div class="m728-scenario-bar" role="group" aria-label="協議邊界情境">
    <span class="m728-scenario-label">測試情境：</span>
    <button type="button" class="m728-pill" data-m728-scenario="happy" aria-pressed="true">正常連線</button>
    <button type="button" class="m728-pill" data-m728-scenario="version-mismatch" aria-pressed="false">版本不符（-32022）</button>
    <button type="button" class="m728-pill" data-m728-scenario="header-mismatch" aria-pressed="false">標頭不符（-32020）</button>
    <button type="button" class="m728-pill" data-m728-scenario="missing-cap" aria-pressed="false">缺少能力（-32021）</button>
    <button type="button" class="m728-pill" data-m728-scenario="mrtr" aria-pressed="false">MRTR 表單往返</button>
  </div>
  <div class="m728-verdict" data-m728-verdict>
    <span class="m728-verdict-badge" data-m728-verdict-badge>完全相容 · 新版無狀態模式</span>
    <p class="m728-verdict-copy" data-m728-verdict-copy></p>
  </div>
  <div class="m728-trace-list" data-m728-trace></div>
  <div class="m728-lab-foot">
    <span>LAB 02 · 依據官方 VERSIONING.MD 3×3 相容矩陣與正式錯誤碼表</span>
    <span>建議試玩：Dual-era Client 連 Legacy Server 時 HTTP 與 stdio 的不同退回策略</span>
  </div>
</section>

### 開發者升級實戰清單（四大 Tier 1 SDK 同步就緒）

官方 **TypeScript、Python、Go、C#** 四大 Tier 1 SDK 已於發佈當日全面支援 `2026-07-28`（**Rust SDK** 亦已進入 Beta）。正式升級前，可依角色逐項核對：

- **如果你維護 MCP Server：**
  1. 實作 `server/discover`，並在六大可快取端點加上 `resultType: "complete"`、`ttlMs` 與 `cacheScope`；確保 `tools/list` 回傳順序固定不亂跳。
  2. 移除 `Mcp-Session-Id` 狀態表、`GET /mcp`、`ping`、`logging/setLevel` 與 SSE `Last-Event-ID` 緩衝區；跨呼叫狀態改以工具回傳顯式 Handle 傳遞。
  3. 驗證 `MCP-Protocol-Version`、`Mcp-Method`、`Mcp-Name` 與 `Mcp-Param-*` 標頭是否與 JSON Body 一致（不符回 HTTP `400` + `-32020`）。
  4. 將執行中 `elicitation/create` 改為 MRTR（`resultType: "input_required"` + HMAC/AEAD 保護的 `requestState`）；長任務遷移至 `io.modelcontextprotocol/tasks`。
  5. 資源找不到改回 `-32602`，且僅在請求帶入 `io.modelcontextprotocol/logLevel` 時才發送 `notifications/message`。
- **如果你維護 MCP Client / Host：**
  1. 每筆請求必填 `_meta["io.modelcontextprotocol/protocolVersion"]` 與 `clientCapabilities`（並附上 `clientInfo`）；Streamable HTTP 補齊 `Mcp-Method`、`Mcp-Name` 與 `x-mcp-header`（`Mcp-Param-*`）。
  2. 支援多型態 `resultType`（舊版省略預設 `"complete"`、支援 `"input_required"` 的 MRTR 重試迴圈，以及宣告 `tasks` 擴充時處理 `"task"`）。
  3. 實作雙時代降級邏輯：stdio 先探測 `server/discover`、HTTP 檢查 `400` Body 再退回 `initialize`，並依 Origin／行程快取偵測結果。
  4. 落實 `ttlMs` 與 `cacheScope` 快取隔離（絕不跨 Token 共用 `"private"`），並接上 `subscriptions/listen` 即時失效快取。
  5. 補上 RFC 9207 `iss` 驗證、依 `issuer` 隔離儲存 OAuth 憑證，並優先採用 Client ID Metadata Documents（CIMD）。

<p class="mfig-source-note"><span class="mfig-source-label">深度閱讀 // MCP 動態工具架構</span> <a href="/zh-hant/blog/2026/12-dynamic-tool-loading-agents/">高效應用上下文與 KV Cache 的動態載入工具方法</a> — 結合 MCP Client Best Practices（<code>2026-07-28</code>）與 Progressive Disclosure 規範，以凍結 3 元工具（<code>search_tools</code> + <code>get_tool_details</code> + <code>call_tool</code>）搭配尾端追加機制，在 OpenAI、Anthropic、vLLM 與 SGLang 上 100% 保留 KV Cache。</p>

<p class="mfig-source-note"><span class="mfig-source-label">完整官方原文參考連結</span> <a href="https://modelcontextprotocol.io/specification/2026-07-28/changelog">2026-07-28 官方變更日誌</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28">2026-07-28 規範首頁</a> · <a href="https://blog.modelcontextprotocol.io/posts/2026-07-28/">MCP 官方發佈公告</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/basic/versioning">版本與雙時代相容規範</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr">MRTR 多往返請求（SEP-2322）</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/subscriptions">訂閱機制（<code>subscriptions/listen</code>）</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http">Streamable HTTP 與標頭路由（SEP-2243）</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/server/discover"><code>server/discover</code> 探索規範</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/server/utilities/caching">快取模型（SEP-2549）</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/client-registration">OAuth 用戶端註冊與 CIMD</a> · <a href="https://modelcontextprotocol.io/extensions/tasks/overview">Tasks 官方擴充（SEP-2663）</a> · <a href="https://modelcontextprotocol.io/community/feature-lifecycle">功能生命週期政策（SEP-2596）</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/deprecated">棄用功能登錄表</a></p>
<script defer src="/js/mcp-2026-07-28-spec-demo.js"></script>
