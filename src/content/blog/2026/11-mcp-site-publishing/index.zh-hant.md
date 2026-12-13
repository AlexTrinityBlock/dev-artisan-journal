---
title: "透過 MCP 發佈文章"
description: "接案宣傳網站的最新文章專區，現在已支援讓 AI Agent 透過 MCP 起草、更新、配圖並直接發佈文章：一把受限金鑰、一組短效 RustFS 預簽章上傳 URL，以及存放於資料庫並即時公開的內容架構。"
pubDate: 2026-11-25T23:14:09+01:00
category: "AI"
tags: ["MCP", "Spring Boot", "RustFS", "S3", "架構"]
keywords: ["Model Context Protocol (MCP)", "Spring Boot", "RustFS", "S3 預簽章 URL", "AI Agent 自動發佈", "後端架構", "Agent 系統架構", "AI 工程師", "資深後端架構", "Production AI"]
featured: false
author: "Alex.Hsiao"
readTime: "8 分鐘"
cardImage: "./cover.webp"
cardImageAlt: "Spring AI 的 MCP 用戶端與伺服器堆疊圖，包含 session 與傳輸層"
---

# 透過 MCP 發佈文章

## 系統現在如何運作

我的接案宣傳網站上有一個「最新文章」專區，過去只能在瀏覽器後台手動撰寫與發佈。現在我替它補上了第二條發佈路徑：AI Agent 可以直接透過 [Model Context Protocol (MCP)](https://modelcontextprotocol.io/) 起草、更新、附加圖片，甚至直接將文章發佈上線。原本的瀏覽器管理後台依然保留，方便人工隨時檢視、微調或下架；AI Agent 則是另一個地位對等、但權限邊界收得更緊的發佈用戶端。

這正是這篇文章想記錄下來的重點。底層實作是一個以 [Spring Boot 與 Spring AI MCP](https://docs.spring.io/spring-ai/reference/api/mcp/mcp-server-boot-starter-docs.html) 打造的後端服務，負責提供 MCP 端點，搭配存放文章內容的資料庫，以及用來託管圖片的 [RustFS](https://docs.rustfs.com/en/) 物件儲存。這裡不會公開完整的工具清單或資料表定義，因為真正值得參考的不是 schema，而是「權限與資料流如何切分」。

整條發佈流程裡，AI Agent 從頭到尾都不會接觸到資料庫連線字串，也不會拿到 RustFS 的存取金鑰。它只會持有一把專供內容操作與發佈使用的受限金鑰；需要配圖時，再向伺服器換取一個僅針對單一檔案、短期有效的上傳 URL。

<section class="mfig-lead">
  <div class="mfig-lead-head">
    <span class="card-tag">MCP 發佈架構 // 00</span>
    <p class="mfig-lead-kicker">把發佈權交給 AI 時，關鍵從來不是「它能不能寫」，而是「它該被允許碰哪些資源」。</p>
    <h3 class="mfig-lead-title">交給 AI Agent 的是發佈能力，不是儲存桶金鑰。</h3>
    <p class="mfig-lead-sub">MCP 專注處理文章內容與發佈指令，S3 預簽章 URL 只授權單一檔案上傳，圖片檔案本體直接寫進 RustFS。</p>
  </div>
  <div class="mcp-stack-bar" aria-label="核心技術堆疊">
    <a class="mcp-stack-pill" href="https://modelcontextprotocol.io/" target="_blank" rel="noopener noreferrer"><img class="mcp-stack-ico" src="/images/mcp-publishing/icons/mcp.svg" alt="MCP 官方圖示" width="15" height="15" /><span>MCP</span><span class="mcp-stack-role">協定</span></a>
    <a class="mcp-stack-pill" href="https://docs.spring.io/spring-ai/reference/api/mcp/mcp-server-boot-starter-docs.html" target="_blank" rel="noopener noreferrer"><img class="mcp-stack-ico" src="/images/mcp-publishing/icons/springboot.svg" alt="Spring Boot 官方圖示" width="15" height="15" /><span>Spring Boot</span><span class="mcp-stack-role">MCP 伺服器</span></a>
    <a class="mcp-stack-pill" href="https://docs.rustfs.com/en/" target="_blank" rel="noopener noreferrer"><img class="mcp-stack-ico" src="/images/mcp-publishing/icons/rustfs.svg" alt="RustFS 官方圖示" width="15" height="15" /><span>RustFS</span><span class="mcp-stack-role">物件儲存</span></a>
    <a class="mcp-stack-pill" href="https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-presigned-url.html" target="_blank" rel="noopener noreferrer"><img class="mcp-stack-ico" src="/images/mcp-publishing/icons/s3.svg" alt="Amazon S3 官方圖示" width="15" height="15" /><span>S3 Presigned URL</span><span class="mcp-stack-role">直接上傳</span></a>
  </div>
  <div class="mfig-lead-grid">
    <div class="mfig-card">
      <div class="mfig-icon"><img class="mfig-brand-ico" src="/images/mcp-publishing/icons/mcp.svg" alt="MCP 官方圖示" width="22" height="22" /></div>
      <div class="mfig-tag">MCP // 授權金鑰</div>
      <h4>最小權限的內容金鑰</h4>
      <p>管理員核發專屬金鑰給 AI Agent。MCP 伺服器驗證身分後，只放行文章起草、更新與發佈等受控操作。</p>
      <div class="mfig-meta">身分驗證 · 權限範圍 · 隨時撤銷</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><img class="mfig-brand-ico" src="/images/mcp-publishing/icons/s3.svg" alt="Amazon S3 官方圖示" width="22" height="22" /></div>
      <div class="mfig-tag">S3 // 預簽章 URL</div>
      <h4>單一物件、短效上傳視窗</h4>
      <p>伺服器只針對單一目標物件簽發短效 PUT URL，AI Agent 拿到後即可直接把圖片送往儲存層。</p>
      <div class="mfig-meta">單一物件 · 10 分鐘時效</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><img class="mfig-brand-ico" src="/images/mcp-publishing/icons/rustfs.svg" alt="RustFS 官方圖示" width="22" height="22" /></div>
      <div class="mfig-tag">RUSTFS // 內容引用</div>
      <h4>文章存資料庫，圖片放 RustFS</h4>
      <p>文章本文與發佈狀態寫入資料庫，圖片檔案本體獨立存放在 RustFS，公開頁面再將兩者組合呈現。</p>
      <div class="mfig-meta">資料庫 · RUSTFS · 即時發佈</div>
    </div>
  </div>
  <div class="mfig-lead-flow mfig-scroll">
  <svg class="mfig-svg" viewBox="0 0 840 128" role="img" aria-labelledby="pub-lead-title pub-lead-desc">
    <title id="pub-lead-title">MCP 文章發佈流程一覽</title>
    <desc id="pub-lead-desc">AI Agent 呼叫 MCP 伺服器，通過金鑰驗證後取得單一物件預簽章上傳 URL，直接將圖片檔案 PUT 至 RustFS，最後透過 MCP 寫入引用並直接發佈文章。</desc>
    <defs>
      <marker id="pub-lead-arrow" viewBox="0 0 5 5" refX="4.4" refY="2.5" markerWidth="5" markerHeight="5" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0 L5 2.5 L0 5 z" fill="var(--mono-ink)"/></marker>
    </defs>
    <text x="24" y="16" class="f" font-size="7.5" letter-spacing="1.2">完整發佈鏈 // 六個步驟</text>
    <text x="816" y="16" class="f" font-size="7.5" text-anchor="end" letter-spacing="1">授權能力，而非交出憑證</text>
    <line x1="24" y1="24" x2="816" y2="24" class="rule"/>
    <rect x="24" y="38" width="118" height="50" class="term"/>
    <text x="38" y="58" class="f" font-size="6.2" letter-spacing="0.6">用戶端</text>
    <text x="38" y="74" class="t" font-size="9.2" font-weight="800">AI AGENT</text>
    <line x1="142" y1="63" x2="160" y2="63" class="arrow" marker-end="url(#pub-lead-arrow)"/>
    <rect x="162" y="38" width="118" height="50" class="box"/>
    <image href="/images/mcp-publishing/icons/mcp.svg" x="259" y="45" width="13" height="13"/>
    <text x="176" y="58" class="f" font-size="6.2" letter-spacing="0.6">內容介面</text>
    <text x="176" y="74" class="t" font-size="9.2" font-weight="800">MCP</text>
    <line x1="280" y1="63" x2="298" y2="63" class="arrow" marker-end="url(#pub-lead-arrow)"/>
    <rect x="300" y="38" width="118" height="50" class="codebox"/>
    <text x="314" y="58" class="f" font-size="6.2" letter-spacing="0.6">權限驗證</text>
    <text x="314" y="74" class="t" font-size="9.2" font-weight="800">金鑰檢查</text>
    <line x1="418" y1="63" x2="436" y2="63" class="arrow" marker-end="url(#pub-lead-arrow)"/>
    <rect x="438" y="38" width="118" height="50" class="term"/>
    <image href="/images/mcp-publishing/icons/s3.svg" x="535" y="45" width="13" height="13"/>
    <text x="452" y="58" class="f" font-size="6.2" letter-spacing="0.6">短效授權</text>
    <text x="452" y="74" class="t" font-size="9.2" font-weight="800">預簽章 URL</text>
    <line x1="556" y1="63" x2="574" y2="63" class="arrow" marker-end="url(#pub-lead-arrow)"/>
    <rect x="576" y="38" width="118" height="50" class="box"/>
    <image href="/images/mcp-publishing/icons/rustfs.svg" x="673" y="45" width="13" height="13"/>
    <text x="590" y="58" class="f" font-size="6.2" letter-spacing="0.6">圖片儲存</text>
    <text x="590" y="74" class="t" font-size="9.2" font-weight="800">RUSTFS</text>
    <line x1="694" y1="63" x2="712" y2="63" class="arrow" marker-end="url(#pub-lead-arrow)"/>
    <rect x="714" y="38" width="118" height="50" class="term"/>
    <text x="728" y="58" class="f" font-size="6.2" letter-spacing="0.6">資料庫</text>
    <text x="728" y="74" class="t" font-size="9.2" font-weight="800">文章發佈</text>
    <text x="420" y="110" class="f" font-size="6.6" text-anchor="middle" letter-spacing="0.6">AI AGENT 全程不持有儲存桶金鑰 · 預簽章 URL 是唯一的檔案寫入憑證</text>
    <text x="420" y="122" class="f" font-size="6.2" text-anchor="middle">從受限金鑰開始，以發佈後的文章與圖片引用結束</text>
  </svg>
  </div>
  <p class="mfig-lead-note"><b>文章內容與圖片檔案本來就是兩回事。</b>把這兩條路徑拆開，才能在不交出儲存憑證的前提下，放心讓 AI Agent 直接發佈文章。</p>
</section>

<p class="mfig-bridge">接下來拆解實際上線的系統架構、四個核心步驟，以及讓這套分離設計成立的 MCP 請求格式。</p>

<figure class="fig">
  <img src="/images/mcp-publishing/mcp-stack.avif" alt="Spring AI 的 MCP 堆疊圖：MCP 用戶端與伺服器各自在傳輸層之上有 session 層，底部列出 stdio、SSE 等傳輸。" width="1600" height="909" loading="lazy" />
  <figcaption><b>官方架構圖</b> — Spring AI 對 MCP 協定堆疊的繪製方式：用戶端與伺服器各自在傳輸層之上維護 session，透過傳輸層交換 JSON-RPC 訊息。圖下方以 stdio 與 SSE 為例，本站建置的 HTTP MCP 端點就位於同一個傳輸層。資料來源：<a href="https://docs.spring.io/spring-ai/reference/api/mcp/mcp-overview.html">Spring AI — MCP overview</a></figcaption>
</figure>

## 為什麼選擇 RustFS

[RustFS](https://docs.rustfs.com/en/) 是一套以 Rust 撰寫的分散式物件儲存系統，完整支援 [S3 相容 API](https://docs.rustfs.com/en/administration/protocols/s3) 與預簽章 GET/PUT URL。我選擇它，最核心的原因就是應用程式可以只簽發一次性的上傳網址，完全不必把儲存桶憑證交給 AI Agent。

在這套發佈系統裡，[S3 預簽章 URL](https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-presigned-url.html) 搭配 RustFS 帶來三個最實際的好處：

- **預簽章 URL 本身就是最小權限憑證。** 伺服器可以將權限精準鎖定在「單一物件路徑」與「幾分鐘內的短暫視窗」，AI Agent 完全不需要知道 RustFS 的存取金鑰。
- **圖片檔案本體直接進入儲存層。** 應用伺服器簽完 URL 就退出資料傳輸路徑，只需處理輕量的文章 JSON 與中繼資料，不必扛著幾 MB 的二進位檔案做中轉代理。
- **公開讀取與私有寫入徹底隔離。** 上傳目標維持私有儲存桶，發佈後的圖片再透過反向代理或 CDN 對外提供唯讀存取，寫入路徑與讀取路徑各自獨立，不需要共用權限。

實作上有個務必留意的細節：「S3 相容」代表相容標準介面，不代表每個邊角行為都與 AWS S3 完全一致。RustFS 官方文件已清楚列出支援的操作與差異項目，上線前務必實測自己會呼叫的每一組 API；簽發預簽章 URL 時，也一定要使用用戶端實際連得到的對外端點來計算簽章，因為 scheme、host、port、region 與物件路徑全都會參與 SigV4 簽章運算。

## 實際上線的系統架構

實際跑在線上的系統架構刻意維持精簡：AI Agent 呼叫 Spring Boot 提供的 MCP 伺服器；MCP 伺服器驗證權限後，將文章內容與發佈狀態寫入資料庫，並在需要配圖時回傳一組 RustFS 預簽章上傳 URL；AI Agent 接著直接把圖片檔案本體 `PUT` 到 RustFS。文章發佈後，公開頁面從資料庫讀取文章、從 RustFS 載入圖片，兩者合併呈現給讀者。

<figure class="mfig-fig">
  <figcaption>
    <span class="card-tag">系統架構 // 01</span>
    <h3 class="mfig-fig-title">文章指令走 MCP，圖片檔案直達 RustFS</h3>
    <p class="mfig-fig-sub">MCP 伺服器不負責中轉圖片檔案。它只驗證 AI Agent 金鑰、將文章寫入並發佈至資料庫，以及簽發單一物件的短效上傳 URL。</p>
  </figcaption>
  <div class="mfig-scroll">
  <svg class="mfig-svg" viewBox="0 0 840 340" role="img" aria-labelledby="pub-f1-title pub-f1-desc">
    <title id="pub-f1-title">透過 MCP 直接發佈文章的實際系統架構</title>
    <desc id="pub-f1-desc">AI Agent 呼叫 Spring Boot MCP 伺服器。伺服器將文章寫入並發佈至資料庫，並回傳 RustFS 預簽章上傳 URL。AI Agent 直接將圖片上傳到 RustFS。公開讀者從資料庫讀取已發佈文章，並透過 CDN 或反向代理從 RustFS 載入圖片。</desc>
    <defs>
      <marker id="pub-f1-arrow" viewBox="0 0 5 5" refX="4.4" refY="2.5" markerWidth="5" markerHeight="5" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0 L5 2.5 L0 5 z" fill="var(--mono-ink)"/></marker>
      <marker id="pub-f1-arrow-muted" viewBox="0 0 5 5" refX="4.4" refY="2.5" markerWidth="5" markerHeight="5" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0 L5 2.5 L0 5 z" fill="var(--mono-l5)"/></marker>
    </defs>
    <text x="24" y="18" class="f" font-size="7.5" letter-spacing="1.2">一個 MCP 端點 // 一個預簽章 URL // 一個公開文章專區</text>
    <text x="816" y="18" class="f" font-size="7.5" text-anchor="end" letter-spacing="1">線上實際運行</text>
    <line x1="24" y1="26" x2="816" y2="26" class="rule"/>
    <rect x="24" y="48" width="160" height="64" class="term"/>
    <text x="36" y="66" class="f" font-size="6.4" letter-spacing="0.7">發佈用戶端</text>
    <text x="36" y="86" class="t" font-size="9.4" font-weight="800">AI AGENT</text>
    <text x="36" y="100" class="m" font-size="6.4">MCP 用戶端</text>
    <rect x="250" y="48" width="180" height="64" class="box"/>
    <image href="/images/mcp-publishing/icons/mcp.svg" x="387" y="55" width="15" height="15"/>
    <image href="/images/mcp-publishing/icons/springboot.svg" x="407" y="55" width="15" height="15"/>
    <text x="262" y="66" class="f" font-size="6.4" letter-spacing="0.7">內容控制面</text>
    <text x="262" y="86" class="t" font-size="9.4" font-weight="800">MCP 伺服器</text>
    <text x="262" y="100" class="m" font-size="6.4">Spring Boot · 驗證 · 簽發 URL</text>
    <rect x="500" y="48" width="170" height="64" class="term"/>
    <text x="512" y="66" class="f" font-size="6.4" letter-spacing="0.7">內容資料庫</text>
    <text x="512" y="86" class="t" font-size="9.4" font-weight="800">資料庫</text>
    <text x="512" y="100" class="m" font-size="6.4">文章本文 · 發佈狀態</text>
    <line x1="184" y1="80" x2="246" y2="80" class="arrow" marker-end="url(#pub-f1-arrow)"/>
    <text x="189" y="72" class="f" font-size="6">撰寫 / 發佈</text>
    <line x1="430" y1="80" x2="496" y2="80" class="arrow" marker-end="url(#pub-f1-arrow)"/>
    <text x="436" y="72" class="f" font-size="6">寫入並發佈</text>
    <path d="M250 96 H220 V160 H140 V112" class="dash" marker-end="url(#pub-f1-arrow-muted)"/>
    <text x="144" y="154" class="f" font-size="6">回傳預簽章 URL</text>
    <rect x="250" y="210" width="180" height="64" class="codebox"/>
    <image href="/images/mcp-publishing/icons/rustfs.svg" x="387" y="217" width="15" height="15"/>
    <image href="/images/mcp-publishing/icons/s3.svg" x="407" y="217" width="15" height="15"/>
    <text x="262" y="228" class="f" font-size="6.4" letter-spacing="0.7">物件儲存</text>
    <text x="262" y="248" class="t" font-size="9.4" font-weight="800">RUSTFS</text>
    <text x="262" y="262" class="m" font-size="6.4">圖片檔案本體</text>
    <path d="M80 112 V242 H246" class="dash" fill="none" marker-end="url(#pub-f1-arrow-muted)"/>
    <text x="88" y="184" class="f" font-size="6">直接 PUT 圖片</text>
    <rect x="500" y="210" width="170" height="64" class="box"/>
    <text x="512" y="228" class="f" font-size="6.4" letter-spacing="0.7">公開讀取路徑</text>
    <text x="512" y="248" class="t" font-size="9.4" font-weight="800">網站讀者</text>
    <text x="512" y="262" class="m" font-size="6.4">已發佈文章 + 圖片</text>
    <line x1="585" y1="112" x2="585" y2="206" class="arrow" marker-end="url(#pub-f1-arrow)"/>
    <text x="593" y="160" class="f" font-size="6">讀取文章</text>
    <line x1="430" y1="242" x2="496" y2="242" class="arrow" marker-end="url(#pub-f1-arrow)"/>
    <text x="436" y="234" class="f" font-size="6">載入圖片</text>
    <text x="24" y="310" class="f" font-size="6.4" letter-spacing="0.5">MCP 負責寫入、發佈文章並簽發上傳 URL · 永遠不中轉圖片檔案本體</text>
    <text x="24" y="324" class="f" font-size="6.2">資料庫 = 文章內容與狀態 · RUSTFS = 圖片檔案 · 公開頁面同步讀取兩者</text>
  </svg>
  </div>
  <p class="mfig-fig-src">AI AGENT · MCP (SPRING BOOT) · 資料庫 · RUSTFS (S3) · 網站讀者</p>
</figure>

## 完整發佈流程的四個步驟

整個發佈流程可以拆成四個步驟，起點是管理員預先核發的一把金鑰。

管理員會先配發一把專屬金鑰給 AI Agent。這把金鑰代表的是發佈用戶端身分，而不是資料庫密碼或儲存桶密鑰；伺服器可以限制它能呼叫哪些工具，出狀況時也能立刻撤銷。

1. **透過 MCP 取得圖片上傳 URL（若文章需要配圖）。** 當文章需要封面或內文圖片時，AI Agent 先呼叫 MCP 伺服器申請上傳位置，伺服器只回傳針對單一物件、短時間有效的預簽章 `PUT` URL。
2. **將圖片檔案本體直接上傳至 RustFS。** AI Agent 拿到 URL 後，直接發送 HTTP `PUT` 把圖片傳進 RustFS。整個過程不經過 MCP 伺服器，不會消耗應用伺服器的頻寬與記憶體。
3. **透過 MCP 寫入並直接發佈文章。** AI Agent 呼叫 MCP 工具提交標題、內文、圖片引用與發佈狀態，伺服器驗證金鑰與內容欄位後，直接寫入資料庫並將文章標記為已發佈。
4. **文章與圖片在網站上同步公開。** 文章發佈完成的當下，接案網站的最新文章專區就會從資料庫讀取這篇文章，並透過反向代理或 CDN 從 RustFS 載入對應圖片，即時呈現給訪客。

當然，實務上每一步都可能失敗：預簽章 URL 過期就重新申請；實際上傳的檔案與宣告的 MIME 類型或大小上限不符就直接拒絕並刪除；上傳後最終沒有被任何文章引用的孤兒檔案，交給排程工作定期清理。這些都是正常的維運細節，卻遠比「直接交出儲存桶金鑰」安全得多。

## MCP 請求格式範例

MCP 的請求與回應結構相當直覺，底層走標準 JSON-RPC 2.0。以下範例中的工具名稱與欄位為了方便說明做了簡化，實際服務內部的命名細節就不額外公開。

假設 MCP 端點位於 `POST /mcp`，授權金鑰放在 `Authorization` 標頭裡。當 AI Agent 要申請圖片上傳位置時，請求長這樣：

```http
POST /mcp HTTP/1.1
Host: example.com
Authorization: Bearer <MCP_KEY>
Content-Type: application/json

{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "request_upload",
    "arguments": {
      "filename": "cover.webp",
      "content_type": "image/webp"
    }
  }
}
```

伺服器驗證金鑰後，不會要求 AI Agent 把檔案塞進 JSON，而是直接回傳一組短效預簽章 `PUT` URL 與物件引用路徑：

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "PUT https://rustfs.example/uploads/cover.webp?X-Amz-... (expires in 10 minutes)"
      }
    ]
  }
}
```

AI Agent 接著帶著相同的 `Content-Type`，把圖片檔案本體直接 `PUT` 到該網址。上傳完成後，再呼叫一次 MCP 工具，就能把文章連同圖片引用直接發佈到網站上：

```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "method": "tools/call",
  "params": {
    "name": "publish_article",
    "arguments": {
      "article_id": "article-123",
      "title": "A new title",
      "body": "The updated article...",
      "cover_image": "uploads/cover.webp",
      "status": "published"
    }
  }
}
```

成功寫入並公開後，回應只需要簡短明確的確認訊息即可：

```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "result": {
    "content": [
      { "type": "text", "text": "Article published." }
    ]
  }
}
```

## 實作中最關鍵的六個設計取捨

實際把這套系統做到線上穩定運作，真正決定安全性與維護成本的，是這六個設計取捨：

- **金鑰嚴格限定權限範圍。** 內容發佈金鑰只能操作文章與申請上傳票券，絕對不能管理儲存叢集或其他系統資源。
- **每次只簽發單一物件路徑。** 儲存桶名稱、物件前綴與有效期限全部由伺服器決定，用戶端不能自行指定路徑或延長效期。
- **把上傳視窗壓到最短。** 預簽章 URL 本質上就是持有即有效（bearer）的寫入憑證，必須當作臨時密碼看待，效期越短越好。
- **上傳完成後仍要二次驗證。** 預簽章 `PUT` URL 不等於完整的檔案安全策略；伺服器在綁定文章前仍需檢查檔案大小與實際內容類型，不符規則就刪除。
- **公開讀取與私有寫入分道揚鑣。** 公開頁面一律透過 CDN 或反向代理唯讀載入圖片，私有寫入則限定走預簽章 URL，避免權限混用。
- **把直接發佈的風險關在金鑰與後台邊界裡。** 既然允許 AI Agent 直接透過 MCP 發佈文章，就更要確保這把金鑰能隨時撤銷、每次發佈留有紀錄，同時保留瀏覽器管理後台，方便人工隨時檢視、微調或一鍵下架。

正是這幾個收斂的邊界，讓整套實作維持足夠精簡，出問題時一眼就能追查原因。

## 這套架構帶來的改變

這套設計最有意思的地方，並不是「把圖片傳上雲端」，而是清楚地把責任拆開：AI Agent 拿到的是受控的內容發佈能力與單一物件的短效上傳網址，而不是背後的資料庫密碼或儲存桶憑證；MCP 伺服器因為不中轉大型檔案，體積與負載都能維持得很輕巧；RustFS 專心處理它最擅長的物件儲存，公開頁面則穩定地組合文章內容與圖片引用。

這組架構在我的網站上是以 Spring Boot、關聯式資料庫與 RustFS 落地，但就算換成其他語言、框架或 S3 相容服務，這套權限與資料流的分離模式依然完全適用。AI Agent 現在可以在不持有任何儲存桶金鑰的情況下，順暢地完成撰寫、配圖到正式發佈的全流程——這正是我一開始就想建立的系統特性。

## 參考資料

- [MCP 規格文件](https://modelcontextprotocol.io/specification/2026-07-28) — JSON-RPC 訊息格式與工具呼叫規範。
- [Spring AI MCP Server 文件](https://docs.spring.io/spring-ai/reference/api/mcp/mcp-server-boot-starter-docs.html) — 在 Spring Boot 中建置 MCP 端點的官方指南。
- [RustFS：S3 相容 API](https://docs.rustfs.com/en/administration/protocols/s3) — SigV4、path-style 定址與預簽章 GET/PUT URL 說明。
- [RustFS 官方文件](https://docs.rustfs.com/en/) — 安裝部署、IAM、TLS 與維運指南。
- [Amazon S3 預簽章 URL 文件](https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-presigned-url.html) — 預簽章能力模型與安全限制。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://modelcontextprotocol.io/">Model Context Protocol</a> · <a href="https://docs.spring.io/spring-ai/reference/api/mcp/mcp-overview.html">Spring AI MCP Overview</a> · <a href="https://docs.rustfs.com/en/administration/protocols/s3">RustFS S3 API</a> · <a href="https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-presigned-url.html">Amazon S3 Presigned URLs</a> · 品牌向量圖示來源：<a href="https://iconify.design/">Iconify</a>（Simple Icons &amp; selfh.st/icons）</p>
