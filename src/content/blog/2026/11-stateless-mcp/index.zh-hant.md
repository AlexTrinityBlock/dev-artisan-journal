---
title: "無狀態 MCP（2026-07-28）一次看懂：為何揮別 Session、MRTR 怎麼運作，以及如何用純 HTTP 輕鬆水平擴展"
description: "好懂又詳細的 MCP 2026-07-28 無狀態核心工程深度解析：附上壓縮後的官方拓樸圖、兩組互動式 HTML/CSS/JS 模擬實驗室、單色架構解構圖，以及完整遷移檢查清單。"
pubDate: 2026-11-30T04:07:12+01:00
category: "AI"
tags: ["MCP", "Architecture", "HTTP", "Distributed Systems", "AI Agents", "Protocol"]
keywords: ["無狀態 MCP", "MCP 2026-07-28", "Model Context Protocol (MCP)", "MRTR", "水平擴展", "分散式系統", "L7 負載平衡", "Agent 系統架構", "AI 工程師", "資深後端架構"]
featured: false
author: "Alex.Hsiao"
readTime: "12 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "無狀態 MCP 2026-07-28 編輯風格單色架構封面圖，展示自包含 HTTP POST 請求攜帶 Mcp-Method 與 Mcp-Name 標頭，經由標準 L7 負載平衡器分流至 Node A、Node B 與 Edge/FaaS 節點"
---

# 無狀態 MCP（2026-07-28）一次看懂：為何揮別 Session、MRTR 怎麼運作，以及如何用純 HTTP 輕鬆水平擴展

如果你曾在 2025 年把遠端 **Model Context Protocol（MCP）** 伺服器送上生產環境，一定撞過一堵非常尷尬的維運高牆：雖然它外面套著 HTTP，骨子裡卻像一條有狀態的桌面端管線。每個客戶端都必須先跑完多步驟的 `initialize` 交握、記住伺服器核發的 `Mcp-Session-Id`，接著靠黏性路由（Sticky Session）死死綁在同一個伺服器實例上（或是額外養一套 Redis 共享 Session Store），甚至還得一直撐住一條 SSE 長連線，只為了預防伺服器中途想反問使用者一個問題。

用一個最貼近日常的比喻，就能瞬間看懂 **「有狀態」與「無狀態」MCP 的本質差距**：

- **過去的有狀態 MCP（`2025-11-25`）就像「指定專屬服務生的預約餐桌」**：點咖啡前，你得先在櫃檯報到領桌號（`Mcp-Session-Id`），接著只能找*那一位*記得你偏好的服務生點餐。只要這位服務生中途去休息（Kubernetes Pod 重啟、自動擴展切流，或是 Cloudflare Worker / AWS Lambda 休眠冷啟動），下一位接手的服務生盯著你的桌號，只能無奈回你一句 **`404 Session Not Found`**。
- **現在的無狀態 MCP（`2026-07-28`）則是「一張寫滿資訊的現代點餐單」**：每一筆 `POST /mcp` 都自帶協定版本、客戶端身分、支援能力（`_meta`），以及給閘道直接判讀的路由標頭（`Mcp-Method`、`Mcp-Name`）。這張單子交給任何一台普通 Round-Robin 負載平衡器後面的*任何一位*咖啡師都能立刻出餐——零交握、零黏性路由、零共享 Session 儲存層。

<div class="smcp-tldr">
  <span class="smcp-tldr-kicker">30 秒重點總覽 // MCP 2026-07-28 正式規格</span>
  <h3 class="smcp-tldr-title">無狀態 MCP 到底改了什麼？</h3>
  <p>於 <strong>2026 年 5 月 21 日</strong>發布 Release Candidate、並在 <strong>2026 年 7 月 28 日</strong>正式定案（Tier 1 SDK 每月下載量已逼近 <strong>5 億次</strong>，TypeScript 與 Python SDK 各自突破 <strong>10 億總下載量</strong>），MCP <code>2026-07-28</code> 正式從雙向有狀態協定蛻變為<strong>無狀態 HTTP 請求／回應協定</strong>。六大核心 SEP 聯手移除了 <code>initialize</code> 交握（<code>SEP-2575</code>）與 <code>Mcp-Session-Id</code>（<code>SEP-2567</code>）、以<strong>多輪往返請求 MRTR</strong> 取代長駐 SSE 反問（<code>SEP-2322</code>）、強制加入 <code>Mcp-Method</code>／<code>Mcp-Name</code> 路由標頭（<code>SEP-2243</code>）、讓清單回應支援 <code>ttlMs</code> 與 <code>cacheScope</code> 快取（<code>SEP-2549</code>），並將 W3C 分散式追蹤寫進標準 <code>_meta</code>（<code>SEP-414</code>）。</p>
</div>

<p class="mfig-source-note"><span class="mfig-source-label">官方原文來源</span> <a href="https://blog.modelcontextprotocol.io/posts/2026-07-28/">官方 2026-07-28 正式發布公告</a> · <a href="https://blog.modelcontextprotocol.io/posts/2026-07-28-release-candidate/">官方 2026-07-28 RC 技術深度長文</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28">MCP 2026-07-28 正式規格書</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/changelog">完整變更日誌</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http">Streamable HTTP 傳輸規格</a> · <a href="https://blog.modelcontextprotocol.io/posts/2025-12-19-mcp-transport-future/">MCP 傳輸層的未來藍圖</a></p>

在逐條拆解協議細節前，先直接玩玩下方的 **互動實驗室 01**！切換 **`2025-11-25` 有狀態模式**與 **`2026-07-28` 無狀態模式**，依序送出 `tools/list`、`tools/call` 或兩輪 MRTR 確認請求，然後按下 **「重啟 Pod A」** 或 **「Serverless 冷啟動」**，親眼看看有狀態架構如何在雲端彈性伸縮下瞬間回報 `404`，而無狀態 MCP 卻能一路穩穩回傳 `200 OK`。

<section class="smcp-lab" data-smcp-sim data-lang="zh-hant" aria-labelledby="smcp-lab1-title">
  <div class="smcp-lab-head">
    <div>
      <span class="smcp-lab-kicker">互動模擬實驗室 // 01 · 拓樸與負載平衡器模擬器</span>
      <h3 class="smcp-lab-title" id="smcp-lab1-title">有狀態（2025-11-25）vs. 無狀態（2026-07-28）：實測節點重啟與 Serverless 冷啟動</h3>
      <p class="smcp-lab-sub">自由切換協定版本、注入生產環境故障，並即時檢視符合官方規格的 HTTP 標頭與 JSON-RPC 封包內容。</p>
    </div>
    <span class="smcp-lab-badge">互動實驗 · HTML/CSS/JS</span>
  </div>
  <div class="smcp-controls">
    <div class="smcp-controls-split">
      <div>
        <span class="smcp-section-label">1. 選擇協定模式</span>
        <div class="smcp-chip-row" role="group" aria-label="選擇 MCP 協定模式">
          <button type="button" class="smcp-chip" data-smcp-mode="stateful" aria-pressed="false">2025-11-25 · 有狀態（黏性 Session）</button>
          <button type="button" class="smcp-chip" data-smcp-mode="stateless" aria-pressed="true">2026-07-28 · 無狀態（任意節點）</button>
        </div>
      </div>
      <div>
        <span class="smcp-section-label">2. 注入生產環境故障</span>
        <div class="smcp-chip-row" role="group" aria-label="注入基礎設施故障">
          <button type="button" class="smcp-chip smcp-chip--chaos" data-smcp-fault="kill-a" aria-pressed="false">重啟 Pod A</button>
          <button type="button" class="smcp-chip smcp-chip--chaos" data-smcp-fault="edge" aria-pressed="false">Serverless 冷啟動模式</button>
          <button type="button" class="smcp-chip" data-smcp-fault="reset">重設叢集</button>
        </div>
      </div>
    </div>
    <span class="smcp-section-label">3. 透過 Streamable HTTP 送出 JSON-RPC 請求</span>
    <div class="smcp-chip-row" role="group" aria-label="送出 MCP RPC 請求">
      <button type="button" class="smcp-chip" data-smcp-rpc="init">initialize / server/discover</button>
      <button type="button" class="smcp-chip" data-smcp-rpc="list">tools/list</button>
      <button type="button" class="smcp-chip" data-smcp-rpc="call">tools/call (search)</button>
      <button type="button" class="smcp-chip" data-smcp-rpc="elicit">tools/call (delete_files · 反問 / MRTR)</button>
    </div>
  </div>
  <div class="smcp-topo">
    <div class="smcp-topo-top">
      <div class="smcp-box">MCP 客戶端 / AGENT</div>
      <span class="smcp-arrow">→</span>
      <div class="smcp-box smcp-box--lb">L7 負載平衡器 / API 閘道</div>
    </div>
    <div class="smcp-route-banner" data-smcp-route>—</div>
    <div class="smcp-nodes" data-smcp-nodes></div>
    <div class="smcp-store-bar" data-smcp-store>—</div>
  </div>
  <div class="smcp-metrics">
    <div class="smcp-metric smcp-metric--ink">
      <span class="smcp-metric-k">目前規格</span>
      <span class="smcp-metric-v" data-smcp-m="mode">2026-07-28</span>
    </div>
    <div class="smcp-metric">
      <span class="smcp-metric-k">已送出請求</span>
      <span class="smcp-metric-v" data-smcp-m="reqs">0</span>
    </div>
    <div class="smcp-metric">
      <span class="smcp-metric-k">成功率</span>
      <span class="smcp-metric-v" data-smcp-m="rate">—</span>
    </div>
    <div class="smcp-metric">
      <span class="smcp-metric-k">Session 儲存讀寫</span>
      <span class="smcp-metric-v" data-smcp-m="ops">0</span>
    </div>
  </div>
  <div class="smcp-wire-grid">
    <div class="smcp-wire-box">
      <div class="smcp-wire-head"><span>CLIENT → SERVER（實際封包）</span><span>POST /mcp</span></div>
      <pre class="smcp-wire-pre" data-smcp-wire-req>// 點擊上方任一 RPC 按鈕即可檢視完整 HTTP 標頭與 JSON-RPC 內容</pre>
    </div>
    <div class="smcp-wire-box">
      <div class="smcp-wire-head"><span>SERVER → CLIENT（伺服器回應）</span><span data-smcp-wire-status>待命</span></div>
      <pre class="smcp-wire-pre" data-smcp-wire-res>// 即時回應狀態碼、標頭與 resultType 會顯示於此</pre>
    </div>
  </div>
  <p class="smcp-note" data-smcp-note></p>
  <div class="smcp-log" data-smcp-log aria-label="模擬請求紀錄"></div>
  <div class="smcp-lab-foot">
    <span>實驗室 01 · 完整對齊 MCP 2026-07-28 STREAMABLE HTTP 規格</span>
    <span>建議試玩：切到有狀態 → INITIALIZE → 重啟 POD A → 呼叫 TOOLS/CALL</span>
  </div>
</section>

---

## 1. 官方拓樸大改版：為什麼黏性路由與共享 Session Store 全部消失？

請仔細看下方這張隨 `2026-07-28` Release Candidate 發布的 **官方 MCP 拓樸對照圖**（已壓縮為超輕量的 `12.9 KB` AVIF）。左邊所有標成橘黃色虛線的沉重基礎設施——負載平衡器底下的 **Sticky route（黏性路由）**，以及所有 MCP 伺服器共同仰賴的 **Shared session store（共享 Session 儲存層）**——在右邊的 `2026-07-28` 架構中被徹底拔除。

<figure class="fig">
  <img src="/images/stateless-mcp/fig01-official-stateless-topology.avif" alt="官方 MCP 2026-07-28 拓樸比較圖：左側 2025-11-25 需要負載平衡器黏性路由與共享 Session Store；右側 2026-07-28 任意請求可直接分流至三個 MCP 伺服器實例且無須 Session Store" width="1520" height="712" loading="lazy" />
  <figcaption>官方 MCP 拓樸演進圖（壓縮後僅 12.9 KB AVIF）。左側（<code>2025-11-25</code>）：客戶端被黏性路由綁死在單一實例，且叢集背後必須維護共享 Session 儲存層。右側（<code>2026-07-28</code>）：標準負載平衡器可將任何請求導向任何一個健康的 MCP 伺服器實例，達成「Any request, any instance」。來源：<a href="https://blog.modelcontextprotocol.io/posts/2026-07-28-release-candidate/">Model Context Protocol 官方部落格（2026-07-28 RC）</a>。</figcaption>
</figure>

這背後由兩項地基級 SEP 聯手完成：

1. **移除 `initialize`／`notifications/initialized` 交握流程（[SEP-2575](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2575)）：** 過去協定版本、客戶端身分與客戶端能力只在連線建立時交換一次，並被伺服器記在記憶體裡。現在改為**每一筆請求都在 `params._meta` 中自行攜帶**（`io.modelcontextprotocol/protocolVersion`、`io.modelcontextprotocol/clientCapabilities`、`io.modelcontextprotocol/clientInfo`）；伺服器也在回應 `_meta` 中回傳 `io.modelcontextprotocol/serverInfo`。
   - 如果客戶端想事先探勘伺服器支援哪些版本與擴充套件，可以呼叫全新的必實作 RPC **`server/discover`**——但在 Streamable HTTP 上它**完全是選配**，客戶端第一筆封包就能直接打 `tools/call`！
   - 若版本不符，伺服器會回傳 HTTP `400 Bad Request` 與 `UnsupportedProtocolVersionError`（JSON-RPC 錯誤碼 **`-32022`**），內含伺服器支援的 `supported` 版本陣列，客戶端即可立刻換版本重試。
   - 同時移除了 `ping`、`logging/setLevel`、`notifications/roots/list_changed` 與 SSE 斷點續傳（`Last-Event-ID`）；日誌層級改由每筆請求透過 `_meta["io.modelcontextprotocol/logLevel"]` 按需指定。
2. **移除 `Mcp-Session-Id` 與協定層 Session（[SEP-2567](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2567)）：** `Mcp-Session-Id` 標頭走入歷史，且清單端點（`tools/list`、`resources/list`、`prompts/list`）不再隨單一連線狀態浮動。任何容器、Kubernetes Pod、AWS Lambda 或 Cloudflare Worker Isolate 都能獨立接球。

### 封包前後對照（官方真實範例）

對比一下呼叫同一個 `search` 工具，過去與現在在網路線上的真實差距：

**過去（`2025-11-25` — 兩次往返 + 綁定 `Mcp-Session-Id`）：**

```http
# 第 1 趟：強制先跑 initialize 交握
POST /mcp HTTP/1.1
Content-Type: application/json

{"jsonrpc":"2.0","id":1,"method":"initialize",
 "params":{"protocolVersion":"2025-11-25","capabilities":{},
           "clientInfo":{"name":"my-app","version":"1.0"}}}

# 第 2 趟：之後每次呼叫都必須夾帶 Mcp-Session-Id 送回同一節點
POST /mcp HTTP/1.1
Mcp-Session-Id: 1868a90c-3a3f-4f5b
Content-Type: application/json

{"jsonrpc":"2.0","id":2,"method":"tools/call",
 "params":{"name":"search","arguments":{"q":"otters"}}}
```

**現在（`2026-07-28` — 單一自包含請求，任意伺服器實例皆可處理）：**

```http
POST /mcp HTTP/1.1
MCP-Protocol-Version: 2026-07-28
Mcp-Method: tools/call
Mcp-Name: search
Content-Type: application/json

{"jsonrpc":"2.0","id":1,"method":"tools/call",
 "params":{"name":"search","arguments":{"q":"otters"},
           "_meta":{"io.modelcontextprotocol/protocolVersion":"2026-07-28",
                    "io.modelcontextprotocol/clientInfo":{"name":"my-app","version":"1.0"},
                    "io.modelcontextprotocol/clientCapabilities":{}}}}
```

冷啟動省下整整一輪交握延遲，也不再需要為了維護連線狀態去查 Redis。

---

## 2. 「協定無狀態，應用可有狀態」：顯式 Handle 模式（Explicit Handle Pattern）

聽到「無狀態 MCP」，幾乎每位工程師冒出的第一個疑問都是：

> *「等等——我的 MCP 伺服器要操作無頭瀏覽器、管理購物車，或是跑多步驟資料庫查詢。Session 沒了，跨呼叫的狀態怎麼存？」*

官方的答案非常俐落，也正是 REST 與現代 HTTP API 驗證了二十年的黃金法則：**把「傳輸協定狀態」與「商業應用狀態」分家，改用伺服器核發的顯式 Handle（Explicit Handle）。**

<figure class="fig">
  <img src="/images/stateless-mcp/fig02-official-handle-pattern.avif" alt="官方 MCP 顯式 Handle 模式循序圖：模型呼叫 create_basket()，MCP 伺服器回傳 basket_id 為 b_123，接著模型將 basket_id 當成普通參數傳入 add_item()" width="1280" height="722" loading="lazy" />
  <figcaption>官方顯式 Handle 模式循序圖（壓縮後僅 8.3 KB AVIF）。狀態不再偷藏在傳輸層 Session 中，而是由工具核發明確的識別碼（如 <code>"b_123"</code>）存在自家後端資料庫，再讓模型像傳普通參數一樣把它帶回下一次呼叫。來源：<a href="https://blog.modelcontextprotocol.io/posts/2026-07-28-release-candidate/">Model Context Protocol 官方部落格（2026-07-28 RC）</a>。</figcaption>
</figure>

MCP 核心維護者在官方文章中特別指出，這種做法**不只是替代方案，實際上比隱藏式 Session 更強大**：

- **模型終於能「看見」狀態：** 當狀態藏在傳輸層的 `Mcp-Session-Id` 裡時，LLM 根本無法同時操作兩個購物車、比較兩個瀏覽器分頁，或把 A 伺服器的資源交給 B 伺服器串接。
- **顯式 Handle 讓跨工具組合變得極度自然：** 一旦 `basket_id: "b_123"` 或 `browser_id: "tab_9"` 直接出現在工具參數中，模型不僅能主動推理與調度多個 Handle，而且因為狀態存在 Postgres、DynamoDB 或 Durable Objects 裡，即使對話中途 Pod 整個重啟也完全不受影響。

---

## 3. 沒有長連線，伺服器怎麼中途反問使用者？認識 MRTR（多輪往返請求）

把 MCP 變成無狀態，技術上最棘手的難題只有一個：**當工具執行到一半，必須請使用者「點頭確認」或「補填欄位」時怎麼辦？**

想像 Agent 呼叫了 `delete_files` 或準備建立一個月費 \$25 的雲端資料庫。伺服器執行前必須先問使用者：*「確定要刪除 3 個檔案嗎？」*

在 `2025-11-25`，伺服器只能把 HTTP SSE 回應串流一直撐著不關，中途反向塞一筆 `elicitation/create`、`sampling/createMessage` 或 `roots/list` 請求給客戶端。但只要跑在 Serverless 上（閒置連線很快逾時），或者使用者思考 30 秒期間 Pod 剛好重啟，整條串流直接斷裂失敗。

MCP `2026-07-28` 用兩項 SEP 漂亮解開這個死結：

1. **僅限處理請求期間發起（[SEP-2260](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2260)）：** 強制規定伺服器**只能在正在處理客戶端請求的當下**要求補充輸入，絕不能平白無故跳出彈窗——每次反問都能精準追溯回使用者或 Agent 發起的操作。
2. **多輪往返請求 MRTR（[SEP-2322](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2322)）：** 伺服器從此不再發起反向 JSON-RPC 請求！取而代之的是，**每一個 MCP 回應結果現在都必須帶上 `resultType` 欄位**：
   - `"complete"`：一般已完成的結果。
   - `"input_required"`：回傳 `InputRequiredResult`，附上要問使用者的 `inputRequests` 與一段不透明的檢查點狀態 `requestState`（例如 Base64 編碼或簽章過的上下文），然後**立刻優雅關閉這筆 HTTP 連線**！

<figure class="mfig-fig">
  <figcaption>
    <div class="mfig-tag">FIG 03 // 多輪往返請求（MRTR）機制比較</div>
    <div class="mfig-fig-title">為何中途確認不再需要撐住長連線 SSE？</div>
    <p class="mfig-fig-sub">第 1 輪在 Pod A 乾淨結束並帶回 requestState；等使用者在本地確認完畢，第 2 輪可直接由 Pod B 接手完成並回傳 resultType: "complete"。</p>
  </figcaption>
  <div class="mfig-scroll">
    <svg class="mfig-svg" viewBox="0 0 760 404" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="比較 2025-11-25 長連線 SSE 反問與 2026-07-28 無狀態 MRTR 兩輪往返流程">
      <rect x="1" y="1" width="758" height="402" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.7"/>
      <text x="24" y="28" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">過去（2025-11-25）— 伺服器必須長時間撐住 SSE 連線等待使用者回覆</text>
      <rect x="24" y="42" width="128" height="68" fill="#E8E7E1" stroke="#8F8E88" stroke-width="0.8"/>
      <text x="88" y="80" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1C1C1A" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">客戶端 / Host</text>
      <rect x="608" y="42" width="128" height="68" fill="#E8E7E1" stroke="#8F8E88" stroke-width="0.8"/>
      <text x="672" y="80" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1C1C1A" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">Pod A（綁定節點）</text>
      <line x1="152" y1="60" x2="600" y2="60" stroke="#4A4944" stroke-width="1.0"/>
      <polygon points="600,56 607,60 600,64" fill="#4A4944"/>
      <text x="380" y="54" text-anchor="middle" font-size="9.5" font-weight="600" fill="#4A4944" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">1. POST tools/call（SSE 串流保持開啟）</text>
      <line x1="608" y1="90" x2="160" y2="90" stroke="#65645E" stroke-width="1.0" stroke-dasharray="4 3"/>
      <polygon points="160,86 153,90 160,94" fill="#65645E"/>
      <text x="380" y="84" text-anchor="middle" font-size="9.5" font-weight="600" fill="#65645E" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">2. 伺服器反向透過 SSE 推送 elicitation/create</text>
      <rect x="190" y="118" width="380" height="22" fill="#E8E7E1" stroke="#B0AFA9" stroke-width="0.7" stroke-dasharray="3 2"/>
      <text x="380" y="133" text-anchor="middle" font-size="9.5" font-weight="600" fill="#4A4944" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">只要 Pod 重啟或切流 → 串流斷裂、呼叫失敗</text>
      <line x1="24" y1="154" x2="736" y2="154" stroke="#DEDDD6" stroke-width="0.8"/>
      <text x="24" y="176" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#1C1C1A" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">現在（2026-07-28）— 多輪往返請求（MRTR · SEP-2322）</text>
      <rect x="24" y="192" width="128" height="162" fill="#1C1C1A"/>
      <text x="88" y="276" text-anchor="middle" font-size="12" font-weight="700" fill="#F0EFEB" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">客戶端 / Host</text>
      <rect x="608" y="192" width="128" height="58" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1.0"/>
      <text x="672" y="225" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1C1C1A" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">Pod A（任意節點）</text>
      <line x1="152" y1="208" x2="600" y2="208" stroke="#1C1C1A" stroke-width="1.1"/>
      <polygon points="600,204 607,208 600,212" fill="#1C1C1A"/>
      <text x="380" y="202" text-anchor="middle" font-size="9.5" font-weight="700" fill="#1C1C1A" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">第 1 輪 · POST tools/call</text>
      <line x1="608" y1="236" x2="160" y2="236" stroke="#1C1C1A" stroke-width="1.1"/>
      <polygon points="160,232 153,236 160,240" fill="#1C1C1A"/>
      <text x="380" y="230" text-anchor="middle" font-size="9.5" font-weight="600" fill="#4A4944" font-family="DejaVu Sans Mono, monospace">200 OK · resultType: input_required + requestState</text>
      <rect x="172" y="261" width="564" height="24" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="0.7" stroke-dasharray="3 3"/>
      <text x="454" y="277" text-anchor="middle" font-size="9.5" font-weight="700" fill="#1C1C1A" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">HTTP 連線立即結束 · 使用者本地確認（伺服器零掛起連線）</text>
      <rect x="608" y="296" width="128" height="58" fill="#1C1C1A"/>
      <text x="672" y="329" text-anchor="middle" font-size="11.5" font-weight="700" fill="#F0EFEB" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">Pod B（任意節點）</text>
      <line x1="152" y1="312" x2="600" y2="312" stroke="#1C1C1A" stroke-width="1.1"/>
      <polygon points="600,308 607,312 600,316" fill="#1C1C1A"/>
      <text x="380" y="306" text-anchor="middle" font-size="9.5" font-weight="700" fill="#1C1C1A" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">第 2 輪 · 重送 POST + inputResponses + requestState</text>
      <line x1="608" y1="340" x2="160" y2="340" stroke="#1C1C1A" stroke-width="1.1"/>
      <polygon points="160,336 153,340 160,344" fill="#1C1C1A"/>
      <text x="380" y="334" text-anchor="middle" font-size="9.5" font-weight="700" fill="#1C1C1A" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">200 OK · resultType: complete（交給 Pod B 接手完成！）</text>
      <line x1="24" y1="370" x2="736" y2="370" stroke="#DEDDD6" stroke-width="0.7"/>
      <text x="24" y="388" font-size="9" font-weight="600" letter-spacing="0.05em" fill="#65645E" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">FIG 03 · MRTR（SEP-2322）+ 僅於處理請求期間發起（SEP-2260）· 零長連線負擔</text>
    </svg>
  </div>
  <div class="mfig-fig-src">單色編輯架構圖 · 來源：MCP 2026-07-28 正式規格（SEP-2322 &amp; SEP-2260）</div>
</figure>

以下是官方部落格提供的真實 `InputRequiredResult` 範例：

```json
{
  "resultType": "input_required",
  "inputRequests": {
    "confirm": {
      "type": "elicitation",
      "message": "Delete 3 files?",
      "schema": { "type": "boolean" }
    }
  },
  "requestState": "eyJzdGVwIjoxLCJmaWxlcyI6WyJhIiwiYiIsImMiXX0="
}
```

不管使用者是 2 秒還是 5 分鐘後才按下確認，客戶端只需重新送出原本的 `tools/call`，並附上 `inputResponses` 與原封不動帶回的 `requestState`，**叢集中任何一台健康節點都能接續完成任務**！這也是為什麼像 **Supabase** 與 **Cloudflare Workers** 這類天生無狀態的平台，在 `2026-07-28` 推出當天就能直接解鎖「建立專案前確認費用、刪除資料前確認 SQL」的互動式把關。

*（補充：由於外部跳轉確認流程同樣改以重送請求得知結果，2025-11-25 的 `notifications/elicitation/complete` 與 `elicitationId` 也同步移除，伺服器只要把關聯識別碼編進 `requestState` 即可。）*

---

## 4. 徹底講原生 HTTP 語言：標頭路由、快取契約與 OpenTelemetry 追蹤

無狀態化不只是「砍掉 Session」，更是讓 MCP 成為 **NGINX、Envoy、Cloudflare、Kong、AWS ALB 與 OpenTelemetry 天生看得懂的一等 HTTP 公民**。三大 SEP 補齊了最後拼圖：

### 4.1 免深度封包檢測的標頭路由（[SEP-2243](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2243)）

過去所有 RPC 在 HTTP 層看起來都只是 `POST /mcp`。若 API 閘道想針對 `delete_database` 設更嚴格的限流、或把 `search` 導到專屬節點池，就得耗費大量 CPU 去解析每一筆 JSON Body。

`2026-07-28` 強制要求 Streamable HTTP 將關鍵欄位鏡射到 HTTP 標頭：

| HTTP 標頭 | 對應 JSON Body 欄位 | 必填範圍 |
| :--- | :--- | :--- |
| `MCP-Protocol-Version` | `params._meta["io.modelcontextprotocol/protocolVersion"]` | 所有 POST 請求 |
| `Mcp-Method` | `method`（如 `tools/call`、`tools/list`、`server/discover`） | 所有 POST 請求 |
| `Mcp-Name` | `params.name` 或 `params.uri`（含非 ASCII 字元時採 Base64 編碼） | `tools/call`、`resources/read`、`prompts/get` |
| `Mcp-Param-{name}` | 在工具 `inputSchema` 中以 `x-mcp-header` 標註的純量參數 | 選配（伺服器宣告時，客戶端必須同步鏡射） |

**資安防呆鐵則：** JSON Body 仍是唯一真實來源。如果有人蓄意在 HTTP 標頭偽造 `Mcp-Name: get_weather` 企圖繞過 WAF，但 Body 卻偷偷呼叫 `delete_database`，伺服器**必須回傳 HTTP `400 Bad Request` 並附上 JSON-RPC 錯誤碼 `-32020`（`HeaderMismatchError`）**。

### 4.2 可快取的清單回應與 Prompt Cache 穩定性（[SEP-2549](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2549)）

`server/discover`、`tools/list`、`prompts/list`、`resources/list`、`resources/read` 與 `resources/templates/list` 的回應現在全面實作 `CacheableResult` 介面，仿照 HTTP `Cache-Control` 強制回傳兩項欄位：

- **`ttlMs`**：以毫秒計算的新鮮度提示，讓客戶端不必每輪對話都重複拉取工具清單。
- **`cacheScope`**：`"public"`（可供共享代理或 CDN 跨使用者快取）或 `"private"`（僅限單一使用者私有快取）。

對 AI 工程師而言還有一個極具價值的細節：**規格建議伺服器以確定性順序（Deterministic Order）回傳 `tools/list`**。因為上游 LLM（如 Claude、GPT、Gemini）在做 **Prompt Caching** 時，會對系統提示詞與工具定義做前綴雜湊；若每次重連工具順序亂跳，Prompt Cache 就會全部失效、Token 費用飆升！確定性排序搭配 `ttlMs` 能牢牢守住快取命中率。

### 4.3 標準化 W3C Trace Context（[SEP-414](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/414)）

規格在 `_meta` 中正式鎖定 **`traceparent`**、**`tracestate`** 與 **`baggage`** 三組鍵名。從 Agent Host 發出的一筆追蹤，現在能無縫貫穿 Client SDK、API 閘道、無狀態 MCP 伺服器與下游資料庫，在 Honeycomb、Jaeger 或 Grafana Tempo 中直接串成一整棵完整的 OpenTelemetry Span Tree。

<figure class="mfig-fig">
  <figcaption>
    <div class="mfig-tag">FIG 04 // 自包含封包三層解剖</div>
    <div class="mfig-fig-title">一筆 2026-07-28 無狀態 MCP 請求與回應的完整結構</div>
    <p class="mfig-fig-sub">HTTP 標頭負責閘道路由與限流；JSON-RPC _meta 承載身分、能力與 W3C 追蹤；回應則攜帶 resultType 與快取契約。</p>
  </figcaption>
  <div class="mfig-scroll">
    <svg class="mfig-svg" viewBox="0 0 760 330" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="2026-07-28 無狀態 MCP HTTP 請求與回應的三層結構解剖圖">
      <rect x="1" y="1" width="758" height="328" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.7"/>
      <text x="24" y="30" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">2026-07-28 無狀態 MCP 單一 HTTP 請求與回應解剖圖</text>
      <rect x="24" y="48" width="218" height="232" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="36" y="70" font-size="9" font-weight="700" fill="#65645E" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">01 · HTTP 標頭（SEP-2243）</text>
      <text x="36" y="92" font-size="13" font-weight="700" fill="#1C1C1A" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">閘道路由層</text>
      <text x="36" y="110" font-size="9.5" fill="#4A4944" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">LB / WAF 免解析 JSON 直接路由</text>
      <line x1="36" y1="124" x2="230" y2="124" stroke="#DEDDD6" stroke-width="0.7"/>
      <text x="36" y="146" font-size="9.5" font-weight="700" fill="#1C1C1A" font-family="DejaVu Sans Mono, monospace">MCP-Protocol-Version</text>
      <text x="36" y="162" font-size="9" fill="#65645E" font-family="DejaVu Sans Mono, monospace">  2026-07-28</text>
      <text x="36" y="184" font-size="9.5" font-weight="700" fill="#1C1C1A" font-family="DejaVu Sans Mono, monospace">Mcp-Method: tools/call</text>
      <text x="36" y="204" font-size="9.5" font-weight="700" fill="#1C1C1A" font-family="DejaVu Sans Mono, monospace">Mcp-Name: search</text>
      <text x="36" y="224" font-size="9" fill="#4A4944" font-family="DejaVu Sans Mono, monospace">Mcp-Param-*: x-mcp-header</text>
      <line x1="36" y1="244" x2="230" y2="244" stroke="#DEDDD6" stroke-width="0.7" stroke-dasharray="3 2"/>
      <text x="36" y="264" font-size="9" font-weight="700" fill="#1C1C1A" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">標頭不符 → 400 + -32020</text>
      <line x1="242" y1="164" x2="264" y2="164" stroke="#1C1C1A" stroke-width="1.1"/>
      <polygon points="264,160 271,164 264,168" fill="#1C1C1A"/>
      <rect x="271" y="48" width="218" height="232" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="283" y="70" font-size="9" font-weight="700" fill="#4A4944" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">02 · JSON-RPC + _META（SEP-2575）</text>
      <text x="283" y="92" font-size="13" font-weight="700" fill="#1C1C1A" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">自描述請求主體</text>
      <text x="283" y="110" font-size="9.5" fill="#4A4944" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">唯一真實來源 · 零交握直出</text>
      <line x1="283" y1="124" x2="477" y2="124" stroke="#B0AFA9" stroke-width="0.7"/>
      <text x="283" y="146" font-size="8.8" font-weight="700" fill="#1C1C1A" font-family="DejaVu Sans Mono, monospace">_meta.io.modelcontextprotocol/</text>
      <text x="283" y="166" font-size="9.5" fill="#1C1C1A" font-family="DejaVu Sans Mono, monospace">• protocolVersion</text>
      <text x="283" y="185" font-size="9.5" fill="#1C1C1A" font-family="DejaVu Sans Mono, monospace">• clientInfo</text>
      <text x="283" y="204" font-size="9.5" fill="#1C1C1A" font-family="DejaVu Sans Mono, monospace">• clientCapabilities</text>
      <text x="283" y="223" font-size="9.5" fill="#4A4944" font-family="DejaVu Sans Mono, monospace">• traceparent / baggage</text>
      <line x1="283" y1="244" x2="477" y2="244" stroke="#B0AFA9" stroke-width="0.7" stroke-dasharray="3 2"/>
      <text x="283" y="264" font-size="9" font-weight="700" fill="#1C1C1A" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">內建 W3C 追蹤（SEP-414）</text>
      <line x1="489" y1="164" x2="511" y2="164" stroke="#1C1C1A" stroke-width="1.1"/>
      <polygon points="511,160 518,164 511,168" fill="#1C1C1A"/>
      <rect x="518" y="48" width="218" height="232" fill="#1C1C1A"/>
      <text x="530" y="70" font-size="9" font-weight="700" fill="#8F8E88" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">03 · 回應契約（SEP-2322 / 2549）</text>
      <text x="530" y="92" font-size="13" font-weight="700" fill="#F0EFEB" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">可快取與多輪結果</text>
      <text x="530" y="110" font-size="9.5" fill="#C9C7BD" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">固定排序清單 + MRTR 狀態</text>
      <line x1="530" y1="124" x2="724" y2="124" stroke="#4A4944" stroke-width="0.7"/>
      <text x="530" y="146" font-size="9.5" font-weight="700" fill="#F0EFEB" font-family="DejaVu Sans Mono, monospace">resultType:</text>
      <text x="530" y="163" font-size="8.8" fill="#DCDAD2" font-family="DejaVu Sans Mono, monospace">"complete" | "input_required"</text>
      <text x="530" y="185" font-size="9.5" font-weight="700" fill="#F0EFEB" font-family="DejaVu Sans Mono, monospace">ttlMs: 300000</text>
      <text x="530" y="205" font-size="9" font-weight="700" fill="#F0EFEB" font-family="DejaVu Sans Mono, monospace">cacheScope: "public"|"private"</text>
      <text x="530" y="225" font-size="9" fill="#B3B0A4" font-family="DejaVu Sans Mono, monospace">_meta: serverInfo</text>
      <line x1="530" y1="244" x2="724" y2="244" stroke="#4A4944" stroke-width="0.7" stroke-dasharray="3 2"/>
      <text x="530" y="264" font-size="9" font-weight="700" fill="#F0EFEB" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">穩定上游 LLM Prompt Cache</text>
      <line x1="24" y1="296" x2="736" y2="296" stroke="#DEDDD6" stroke-width="0.7"/>
      <text x="24" y="314" font-size="9" font-weight="600" letter-spacing="0.05em" fill="#65645E" font-family="Noto Sans CJK TC, DejaVu Sans, sans-serif">FIG 04 · 每一筆封包自帶路由、身分、能力、分散式追蹤與快取策略，完全無須共享 Session</text>
    </svg>
  </div>
  <div class="mfig-fig-src">單色編輯架構圖 · 來源：MCP 2026-07-28 STREAMABLE HTTP 與 LIFECYCLE 規格書</div>
</figure>

---

## 5. 核心之外的五大升級：擴充套件、`subscriptions/listen`、授權加固與棄用政策

`2026-07-28` 不只重寫傳輸層，也建立了長治久安的演進制度，避免未來每次加功能都得打破核心協定：

- **一等公民的擴充套件框架（[SEP-2133](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2133)）：** 擴充功能以反向網域 ID 命名、透過 `capabilities.extensions` 協商並獨立版本化：
  - **Tasks（`io.modelcontextprotocol/tasks`，[SEP-2663](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2663)）：** 從實驗性核心畢業為官方擴充套件（AWS 共同貢獻）。伺服器在 `tools/call` 即可直接核發任務 Handle，客戶端透過 `tasks/get` 輪詢、`tasks/update` 補送輸入、`tasks/cancel` 取消；原 `tasks/list` 因無狀態下無法安全隔離而移除。
  - **MCP Apps（`io.modelcontextprotocol/ui`，[SEP-1865](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/1865)）：** 伺服器可提供互動式 HTML 介面（`text/html;profile=mcp-app`），由 Host 渲染在沙盒 iframe 內，且所有 UI 操作都走同一套受稽核的 JSON-RPC 管線。
  - **企業託管授權（EMA）** 同步成為官方擴充套件之一。
- **以 `subscriptions/listen` 取代 HTTP `GET` SSE（`SEP-2575`）：** 移除舊版 HTTP `GET` 端點與 `resources/subscribe`，改為單一選配的 `POST` `subscriptions/listen` 長連線串流，讓客戶端精準訂閱 `toolsListChanged`、`promptsListChanged`、`resourcesListChanged` 或 `resourceSubscriptions`（帶 `io.modelcontextprotocol/subscriptionId`）；而單次請求的 `notifications/progress` 仍走該請求自己的回應串流（在 HTTP 上直接關閉該串流即代表取消請求，無須再送 `notifications/cancelled`）。
- **OAuth / OIDC 授權加固：** 強制客戶端依 **RFC 9207** 驗證授權回應中的 `iss` 參數防範授權伺服器混用攻擊（`SEP-2468`）、動態註冊時宣告 `application_type` 解決桌面／CLI 的 `localhost` 回呼錯誤（`SEP-837`）、將憑證嚴格綁定至簽發者 `issuer`（`SEP-2352`），並正式宣布從 **動態客戶端註冊（DCR）** 轉向 **Client ID Metadata Documents（CIMD）**。
- **完整 JSON Schema 2020-12 與標準錯誤碼區間：** 工具 `inputSchema`／`outputSchema` 全面開放 `oneOf`、`anyOf`、`allOf`、條件語法與 `$ref`／`$defs`（禁止自動抓取外部 `$ref` 並須限制深度，`SEP-2106`），`structuredContent` 亦可為任意 JSON 值。找不到資源的錯誤碼從自訂 `-32002` 改為標準 JSON-RPC `-32602`（`SEP-2164`），並劃定 MCP 保留錯誤碼 `-32020..-32099`（`HeaderMismatch -32020`、`MissingRequiredClientCapability -32021`、`UnsupportedProtocolVersion -32022`）。
- **12 個月正式棄用政策（`SEP-2596` & `SEP-2577`）：** 所有功能皆依 `Active → Deprecated（至少 12 個月）→ Removed` 演進。以下五項功能現已標記為 Deprecated（至少一年內仍可正常運作，但新系統請改採右側替代方案）：

| 已棄用功能（Deprecated） | `2026-07-28` 官方建議替代方案 |
| :--- | :--- |
| **Roots** | 改由工具參數、資源 URI 或伺服器設定傳入目錄與路徑 |
| **Sampling** | 由伺服器直接呼叫 LLM 供應商 API |
| **Logging** | stdio 傳輸改輸出至 `stderr`；結構化可觀測性改用 **OpenTelemetry**（`SEP-414`） |
| **舊版 `HTTP+SSE`（2024-11-05）** | 遷移至 **Streamable HTTP**（`POST /mcp`） |
| **OAuth DCR（RFC 7591）** | 遷移至 **Client ID Metadata Documents（CIMD）** |

---

## 6. 互動遷移決策工作台：你的現有架構怎麼對應到無狀態？

不確定專案裡的某項 MCP 功能該如何改寫？點擊下方 **互動實驗室 02** 的 7 大實戰場景，一鍵對照 `2025-11-25` 與 `2026-07-28` 的設計模式、SEP 編號、標準封包與遷移建議。

<section class="smcp-lab" data-smcp-matrix data-lang="zh-hant" aria-labelledby="smcp-lab2-title">
  <div class="smcp-lab-head">
    <div>
      <span class="smcp-lab-kicker">互動模擬實驗室 // 02 · 能力與遷移決策工作台</span>
      <h3 class="smcp-lab-title" id="smcp-lab2-title">你的 MCP 使用情境，該如何對應到 2026-07-28 無狀態規格？</h3>
      <p class="smcp-lab-sub">選擇任一真實工作負載，對照前後架構差異並查看驗證過的協定封包範例。</p>
    </div>
    <span class="smcp-lab-badge">7 大情境 · 規格驗證</span>
  </div>
  <span class="smcp-section-label">選擇真實 MCP 開發情境</span>
  <div class="smcp-chip-row" role="group" aria-label="選擇 MCP 遷移情境">
    <button type="button" class="smcp-chip" data-smcp-case="tool" aria-pressed="true">01 · 一般工具呼叫</button>
    <button type="button" class="smcp-chip" data-smcp-case="handle" aria-pressed="false">02 · 購物車 / 瀏覽器狀態</button>
    <button type="button" class="smcp-chip" data-smcp-case="mrtr" aria-pressed="false">03 · 中途確認反問（MRTR）</button>
    <button type="button" class="smcp-chip" data-smcp-case="tasks" aria-pressed="false">04 · 長耗時背景任務（Tasks）</button>
    <button type="button" class="smcp-chip" data-smcp-case="subs" aria-pressed="false">05 · 清單變更與快取</button>
    <button type="button" class="smcp-chip" data-smcp-case="gateway" aria-pressed="false">06 · WAF / 閘道 / OTel</button>
    <button type="button" class="smcp-chip" data-smcp-case="compat" aria-pressed="false">07 · 向下相容 2025 舊客戶端</button>
  </div>
  <div class="smcp-verdict-bar">
    <span class="smcp-verdict-main" data-smcp-m-verdict>—</span>
    <span class="smcp-verdict-sep" data-smcp-m-sep>—</span>
  </div>
  <div class="smcp-diff-grid">
    <div class="smcp-diff-card">
      <span class="smcp-diff-tag">過去 · 2025-11-25（有狀態）</span>
      <p data-smcp-m-before>—</p>
    </div>
    <div class="smcp-diff-card smcp-diff-card--after">
      <span class="smcp-diff-tag">現在 · 2026-07-28（無狀態）</span>
      <p data-smcp-m-after>—</p>
    </div>
  </div>
  <div class="smcp-wire-box" style="margin-bottom:12px;">
    <div class="smcp-wire-head"><span>2026-07-28 規格封包範例</span><span>SPEC VERIFIED</span></div>
    <pre class="smcp-wire-pre" data-smcp-m-wire>—</pre>
  </div>
  <p class="smcp-note" data-smcp-m-tip></p>
  <div class="smcp-lab-foot">
    <span>實驗室 02 · 依據 MCP 2026-07-28 變更日誌與相容性矩陣製作</span>
    <span>四大 TIER-1 SDK（TS / PY / GO / C#）全面支援</span>
  </div>
</section>

---

## 7. 生態系實戰數據與 Dual-Era 平滑升級檢查清單

擔心一升級就讓現有的 `2025-11-25` 舊客戶端全部報錯？官方規格明確定義了同端點共存的 **Dual-Era（雙世代）互通機制**：

- **Dual-Era 伺服器：** 在同一個 `/mcp` 端點檢視首筆請求——若攜帶新版 `_meta` 與 `MCP-Protocol-Version: 2026-07-28` 就走**無狀態模式**；若以舊版 `initialize` 開場，則自動切回舊版 Session 語意。
- **Dual-Era 客戶端：** HTTP 上先嘗試送一筆新版請求，若收到 `400 Bad Request` 且錯誤體不是新版標準錯誤（如 `-32022`），便自動退回 `initialize`；在 `stdio` 上則先發 `server/discover` 探測。
- **SDK 與產業導入現況：** 四大 Tier 1 SDK（**TypeScript、Python、Go、C#**）皆已於 GA 同步支援 `2026-07-28`，**Rust SDK** 亦進入 Beta。首波合作夥伴的實測回饋相當亮眼：
  - **Cloudflare Agents SDK** 零日支援直接在 Workers 上執行無狀態 MCP（Sentry、Linear 等客戶已於第一時間採用）。
  - **AWS Bedrock AgentCore** 原生運行無狀態核心與 AWS 共同貢獻的 **Tasks** 擴充套件。
  - **Manufact Cloud / `mcp-use`** 分享：受惠於 SDK v2 的客戶端／伺服器拆分，套件體積大減 **約 83%**、執行速度提升 **25%**，無狀態核心更徹底消除了託管數千個 MCP 伺服器的 Session 痛點。
  - **Honeycomb** 指出每月互動式查詢已有近 **20%** 來自 AI Agent，無狀態 MRTR 讓他們能在企業規模下安全導入反問確認流程。
  - **Supabase、Figma、Microsoft Foundry、Netlify、Google Cloud 與 FastMCP 4.0** 皆同步力挺這次無狀態里程碑。

### 工程團隊 6 步驟升級檢查清單

1. **升級至 `2026-07-28` Tier 1 SDK**（TypeScript / Python / Go / C#），若仍須服務舊版客戶端先開啟 Dual-Era 模式。
2. **拔除協定層 Session 依賴：** 移除 `Mcp-Session-Id` 中介軟體，並關掉負載平衡器／Ingress 上的 Sticky Cookie 黏性路由。
3. **將業務狀態改為顯式 Handle：** 凡是跨呼叫狀態（購物車、游標、瀏覽器沙盒）一律改由工具簽發不透明 ID 存入自家資料庫，並作為明確參數傳回。
4. **啟用標頭驗證與閘道限流：** 伺服器端嚴格比對 `Mcp-Method`／`Mcp-Name` 與 Body（不符回 `-32020`），把 WAF 與限流規則直接掛在 HTTP 標頭上。
5. **補上 `ttlMs`、`cacheScope` 與固定工具排序：** 減少無謂輪詢，同時保護上游 LLM Prompt Cache 不因重連而失效。
6. **把反問確認改為 MRTR（`resultType: "input_required"`）**、長耗時作業改用 **`io.modelcontextprotocol/tasks`**，並記得在反向代理為 SSE／`subscriptions/listen` 串流加上 `X-Accel-Buffering: no`。

---

## 結語

MCP 問世的前 18 個月證明了 AI Agent 迫切需要一套通用工具協定，但過去綁定 Session 的有狀態設計，始終與現代雲端基礎設施格格不入。透過揮別 `initialize` 交握與 `Mcp-Session-Id`、以 MRTR 優雅解開中途反問難題、將 `Mcp-Method` 與 `Mcp-Name` 暴露給標準 L7 負載平衡器，並為清單加上快取契約，**MCP `2026-07-28` 終於真正像現代 Web 一樣運作**：傳輸層極致無狀態、應用層顯式有狀態，從單機開發到全球 Edge Workers 都能無痛水平擴展。

<p class="mfig-source-note"><span class="mfig-source-label">深度閱讀 // MCP 動態工具架構</span> <a href="/zh-hant/blog/2026/12-dynamic-tool-loading-agents/">高效應用上下文與 KV Cache 的動態載入工具方法</a> — 結合 MCP Client Best Practices（<code>2026-07-28</code>）與 Progressive Disclosure 規範，以凍結 3 元工具（<code>search_tools</code> + <code>get_tool_details</code> + <code>call_tool</code>）搭配尾端追加機制，在 OpenAI、Anthropic、vLLM 與 SGLang 上 100% 保留 KV Cache。</p>

<p class="mfig-source-note"><span class="mfig-source-label">已驗證原始連結彙整</span> <a href="https://blog.modelcontextprotocol.io/posts/2026-07-28/">官方部落格：The 2026-07-28 Specification</a> · <a href="https://blog.modelcontextprotocol.io/posts/2026-07-28-release-candidate/">官方部落格：2026-07-28 RC（含官方拓樸原圖）</a> · <a href="https://blog.modelcontextprotocol.io/posts/2025-12-19-mcp-transport-future/">官方部落格：The Future of MCP Transports</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28">MCP 2026-07-28 正式規格書</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/changelog">2026-07-28 完整變更日誌</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http">Streamable HTTP 傳輸規格</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/basic/lifecycle">版本協商與 Dual-Era 相容性矩陣</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2575">SEP-2575（無狀態核心）</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2567">SEP-2567（移除 Session）</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2322">SEP-2322（MRTR 多輪往返）</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2243">SEP-2243（標頭路由）</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2549">SEP-2549（可快取清單）</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2663">SEP-2663（Tasks 擴充套件）</a></p>

<script defer src="/js/stateless-mcp-demo.js"></script>
