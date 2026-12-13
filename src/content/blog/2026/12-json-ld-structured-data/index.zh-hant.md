---
title: "深入解析 JSON-LD 1.1：Linked Data 語意圖譜、@context 解析與生產級 SEO 實戰"
description: "從工程視角完整拆解 JSON-LD（JavaScript Object Notation for Linked Data）：解析 @context、@type、@id、@graph、@vocab 與 @language 核心關鍵字、Compaction/Expansion/Flattening 演算法，以及安全的 <script type=\"application/ld+json\"> 序列化與 Schema.org SEO 架構。"
pubDate: 2026-12-12T10:48:10+01:00
category: "Web & SEO Engineering"
tags: ["JSON-LD", "Linked Data", "Schema.org", "結構化資料", "SEO"]
keywords: ["JSON-LD", "JSON-LD 1.1", "Linked Data", "Schema.org", "結構化資料", "SEO 工程實戰", "@context", "@graph", "BlogPosting", "BreadcrumbList"]
author: "Alex.Hsiao"
cardImage: ./cover.webp
cardImageAlt: "JSON-LD 1.1 專題封面，結合官方 JSON-LD 標誌、精簡 JSON-LD 程式碼與 @graph 實體關聯圖譜"
readTime: "10 分鐘閱讀"
---

現代 Web 應用程式早已全面以 JSON 作為資料交換語言——從 REST/GraphQL API、伺服器端渲染（SSR）到前端狀態管理皆然。**JSON-LD（JavaScript Object Notation for Linked Data）** 在標準 JSON 之上加入輕量級語意層，讓機器與搜尋引擎能精準理解「頁面描述了哪些實體」以及「這些實體如何在網路中彼此關聯」，同時無須將結構化中繼資料綁死在脆弱的 HTML DOM 屬性上。作為 **W3C 正式推薦標準（JSON-LD 1.1）** 與 Google 搜尋官方推薦的結構化資料格式，JSON-LD 成功架起了開發者友善的 JSON 與嚴謹的 **RDF（Resource Description Framework）** 圖譜模型之間的橋樑。

<p class="mfig-source-note"><strong>原文來源：</strong><a href="https://json-ld.org/" target="_blank" rel="noopener noreferrer">JSON-LD — JSON for Linking Data</a> · <a href="https://www.w3.org/TR/json-ld11/" target="_blank" rel="noopener noreferrer">JSON-LD 1.1 (W3C Recommendation)</a> · <a href="https://schema.org/" target="_blank" rel="noopener noreferrer">Schema.org</a> · <a href="https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data" target="_blank" rel="noopener noreferrer">Introduction to structured data markup in Google Search</a></p>

## 1. 什麼是 JSON-LD？為何「與 HTML DOM 解耦」至關重要？

在 JSON-LD 普及之前，要在網頁中嵌入機器可讀的語意資料，開發者必須將 **Microdata**（`itemscope`、`itemprop`）或 **RDFa**（`vocab`、`property`）屬性直接寫進可見的 HTML 標籤裡。這種做法雖然讓中繼資料緊鄰畫面文字，卻帶來了高度耦合的維護風險：任何 CSS 版面重構、元件拆分或 DOM 層級調整，都可能在不報錯的情況下悄悄破壞結構化資料。

JSON-LD 採取截然不同的設計哲學。它是一份**完全合法的標準 JSON**（RFC 8259），只需獨立放入 `<script type="application/ld+json">` 區塊（通常位於 `<head>` 或 `<body>` 尾端），或是透過 HTTP API 直接以 `Content-Type: application/ld+json` 回傳即可。

| 比較維度 | JSON-LD | Microdata | RDFa |
| :--- | :--- | :--- | :--- |
| **語法與傳輸格式** | 標準 JSON（`application/ld+json`） | HTML5 屬性（`itemscope`、`itemprop`） | HTML/XHTML 屬性（`vocab`、`typeof`、`property`） |
| **與 DOM 的耦合度** | **完全解耦** — 獨立於 `<script>` 或 API 回應中 | **高度耦合**於可見 HTML 元素 | **高度耦合**於 HTML 元素樹狀結構 |
| **SSR/SSG 維護成本** | 由單一 Helper 函式從 Frontmatter/DB 模型統一生成 | 分散在各個 JSX/Astro/HTML 樣板中 | 分散在樣板中 |
| **圖譜與實體複用** | 原生支援 `@graph` 與 `@id` 跨節點參照 | 較繁瑣（需透過 `itemid` / `itemref`） | 支援 `resource` / `about`，但語法冗長 |
| **Google 搜尋建議** | **官方推薦**格式 | 支援 | 支援 |

在 Linked Data 的世界裡，每個屬性與實體型別都需要一個**全球唯一識別碼（IRI，Internationalized Resource Identifier）**，這樣電商資料中的 `"name"` 才不會與生醫資料集裡的 `"name"` 發生語意衝突。JSON-LD 讓開發者繼續使用直覺的 `"headline"` 與 `"author"` 鍵名，同時在底層無歧義地映射至 `https://schema.org/headline` 等標準 IRI。

<figure class="mfig">
  <img src="/images/json-ld-structured-data/fig01-w3c-linked-data-graph.avif" alt="W3C JSON-LD 1.1 官方 Linked Data 圖譜示意圖，展示預設圖譜與具名圖譜如何透過 schema.org 謂詞連結 Alice、Bob 與 Mary" width="1200" height="971" loading="lazy" />
  <figcaption>W3C JSON-LD 1.1 規格書中的資料模型：由預設圖譜（default graph）與具名圖譜（named graph）組成，透過 IRI 主詞、Schema 謂詞與實體／字面值建構關聯。（來源：<a href="https://www.w3.org/TR/json-ld11/" target="_blank" rel="noopener noreferrer">JSON-LD 1.1 (W3C Recommendation)</a>）</figcaption>
</figure>

## 2. 核心關鍵字解析：`@context`、`@type`、`@id`、`@graph`、`@vocab`、`@language`

JSON-LD 將 `@` 開頭的鍵名保留作為處理指令。掌握以下六個核心關鍵字，即可應對絕大多數的生產環境需求：

| 關鍵字 | 語意與角色 | 範例 |
| :--- | :--- | :--- |
| **`@context`** | 將簡短 JSON 鍵名映射為完整 IRI（或載入遠端詞彙定義） | `"@context": "https://schema.org"` |
| **`@type`** | 宣告節點的 RDF 類別（可為字串或字串陣列） | `"@type": "BlogPosting"` |
| **`@id`** | 為節點指定全球唯一 IRI（或片段識別符） | `"@id": "https://example.com/post/#article"` |
| **`@graph`** | 在同一份文件中存放多個獨立或相互連結的實體節點陣列 | `"@graph": [ { ... }, { ... } ]` |
| **`@vocab`** | 為 `@context` 中未明確映射的詞彙設定預設 IRI 前綴 | `"@vocab": "https://schema.org/"` |
| **`@language`** | 為字串字面值設定預設的 BCP-47 語言標籤 | `"@language": "zh-Hant"` |

### `@vocab` 與 `@language` 在內嵌 `@context` 中的實務用法

當你設定 `"@context": "https://schema.org"` 時，JSON-LD 處理器會載入 Schema.org 的標準上下文定義。除此之外，你也可以撰寫**內嵌 `@context` 物件**，甚至將遠端上下文與本地端別名組合使用：

```json
{
  "@context": {
    "@vocab": "https://schema.org/",
    "@language": "zh-Hant",
    "headline": "https://schema.org/headline",
    "publishedAt": {
      "@id": "https://schema.org/datePublished",
      "@type": "http://www.w3.org/2001/XMLSchema#date"
    }
  },
  "@id": "https://blog.example.com/posts/json-ld/#article",
  "@type": "BlogPosting",
  "headline": "深入解析 JSON-LD 1.1",
  "publishedAt": "2026-12-12"
}
```

這裡有兩個實用的工程細節：
1. **`@vocab`** 扮演後備前綴（fallback prefix）：任何未在 `@context` 中顯式列出的屬性名稱，都會自動拼接到 `https://schema.org/` 之後。
2. **強型別字面值**（`"@type": "xsd:date"`）與 **`@language`** 讓你能在 API 中保留習慣的欄位命名（例如 `publishedAt`），同時在語意展開後依然完全符合 Schema.org 規範。

## 3. Compaction、Expansion 與 Flattening 三大轉換演算法

**W3C JSON-LD 1.1 Processing Algorithms and API** 定義了三項核心轉換演算法（`jsonld.js`、`pyld` 等合規函式庫皆有實作）：

1. **Expansion（展開，`expand()`）：** 移除 `@context`，將所有簡短鍵名還原為完整 IRI，並將值包裝成顯式的 `@value` / `@id` / `@list` 結構。這是消費端將不同 JSON 形狀正規化為統一語意資料的標準步驟。
2. **Compaction（精簡，`compact()`）：** 將展開後的資料套用指定的 `@context`，轉換回結構乾淨、鍵名可預測的 JSON 物件，方便應用程式直接讀取。
3. **Flattening（扁平化，`flatten()`）：** 將巢狀樹狀結構中的所有實體攤平，替缺少 `@id` 的匿名節點自動補上空白節點識別符（`_:b0`、`_:b1`），並輸出單一扁平的 `@graph` 陣列，所有關聯皆改以 `@id` 參照表達。

<figure class="mfig">
  <img src="/images/json-ld-structured-data/jsonld-context-expansion.svg" alt="單色架構圖，展示 JSON-LD @context 如何將精簡 JSON 鍵名展開為標準 RDF 主詞-謂詞-受詞三元組" width="1120" height="520" loading="lazy" />
  <figcaption>Compaction 與 Expansion 對照：<code>@context</code> 將開發者友善的 <code>headline</code> 與 <code>author</code> 展開為全球唯一的 IRI 與 RDF 三元組；明確指定 <code>@id</code> 可避免產生匿名空白節點（<code>_:b0</code>）。</figcaption>
</figure>

為何 **Flattening** 在工程上如此實用？當系統需要從多個第三方來源匯入 JSON-LD 並寫入圖形資料庫或搜尋索引時，深度巢狀的 JSON 樹只要經過扁平化，就能直接依 `@id` 進行節點合併（upsert）。

## 4. 生產環境 SEO 與 Web 工程實戰模式

在搜尋引擎最佳化工程中，JSON-LD 是驅動 **Rich Results（複合式搜尋結果）**——包含文章資訊卡、麵包屑導覽、網站連結與組織知識面板——的核心載體。Google 搜尋中心明確建議使用 JSON-LD，因為爬蟲只需解析單一確定性的 `<script type="application/ld+json">` 區塊，不必猜測作者名稱藏在畫面的哪一個 `<span>` 裡。

<figure class="mfig">
  <img src="/images/json-ld-structured-data/fig02-google-structured-data.avif" alt="Google Search Central 官方圖解，說明 HTML head 中的 JSON-LD 結構化資料如何對應至 Google 搜尋複合式結果卡片" width="1200" height="706" loading="lazy" />
  <figcaption>搜尋引擎如何將 <code>&lt;script type="application/ld+json"&gt;</code> 中的屬性對應至複合式搜尋結果。（來源：<a href="https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data" target="_blank" rel="noopener noreferrer">Introduction to structured data markup in Google Search</a>）</figcaption>
</figure>

### 模式 A：以單一 `@graph` 串聯 `Organization`、`WebSite`、`BreadcrumbList` 與 `BlogPosting`

與其在一頁中輸出四個彼此獨立的 `<script type="application/ld+json">` 標籤、導致每個頁面都重複宣告一次 `Organization` 標誌與 `Person` 資料，更好的做法是將所有實體集中於單一 **`@graph`**，並透過 **`@id`** 片段互相連結：

<figure class="mfig">
  <img src="/images/json-ld-structured-data/jsonld-graph-linking.svg" alt="單色實體圖譜架構圖，展示 BlogPosting 如何在單一 @graph 內透過 @id 連結 Person、Organization、WebSite 與 BreadcrumbList" width="1120" height="500" loading="lazy" />
  <figcaption>單一 <code>@graph</code> 實體連結架構：每個實體只需以標準 <code>@id</code> URI 定義一次，其餘節點直接以參照連結，徹底消除重複資料。</figcaption>
</figure>

以下是一份可直接用於技術部落格文章的生產級 `@graph` 範本：

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://blog.example.com/#organization",
      "name": "DEV ARTISAN // JOURNAL",
      "url": "https://blog.example.com/",
      "logo": {
        "@type": "ImageObject",
        "url": "https://blog.example.com/favicon.svg"
      }
    },
    {
      "@type": "WebSite",
      "@id": "https://blog.example.com/#website",
      "url": "https://blog.example.com/",
      "name": "DEV ARTISAN // JOURNAL",
      "publisher": { "@id": "https://blog.example.com/#organization" }
    },
    {
      "@type": "Person",
      "@id": "https://blog.example.com/#author-alex",
      "name": "Alex.Hsiao",
      "url": "https://blog.example.com/about/",
      "sameAs": [
        "https://github.com/alextrinitywolf"
      ]
    },
    {
      "@type": "BreadcrumbList",
      "@id": "https://blog.example.com/zh-hant/blog/2026/12-json-ld-structured-data/#breadcrumb",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "首頁", "item": "https://blog.example.com/zh-hant/" },
        { "@type": "ListItem", "position": 2, "name": "文章列表", "item": "https://blog.example.com/zh-hant/articles/" },
        { "@type": "ListItem", "position": 3, "name": "深入解析 JSON-LD 1.1" }
      ]
    },
    {
      "@type": "BlogPosting",
      "@id": "https://blog.example.com/zh-hant/blog/2026/12-json-ld-structured-data/#article",
      "mainEntityOfPage": { "@id": "https://blog.example.com/zh-hant/blog/2026/12-json-ld-structured-data/" },
      "headline": "深入解析 JSON-LD 1.1：Linked Data 語意圖譜、@context 解析與生產級 SEO 實戰",
      "description": "從工程視角完整拆解 JSON-LD 核心關鍵字、演算法與安全的結構化資料序列化模式。",
      "datePublished": "2026-12-12T00:00:00Z",
      "dateModified": "2026-12-12T00:00:00Z",
      "inLanguage": "zh-Hant",
      "image": ["https://blog.example.com/blog/2026/12-json-ld-structured-data/cover.webp"],
      "keywords": ["JSON-LD", "Linked Data", "Schema.org", "結構化資料", "SEO"],
      "author": { "@id": "https://blog.example.com/#author-alex" },
      "publisher": { "@id": "https://blog.example.com/#organization" },
      "isPartOf": { "@id": "https://blog.example.com/#website" },
      "breadcrumb": { "@id": "https://blog.example.com/zh-hant/blog/2026/12-json-ld-structured-data/#breadcrumb" }
    }
  ]
}
```

### 模式 B：`keywords` 欄位的乾淨處理（陣列 vs. 逗號分隔字串）

Schema.org 定義 `CreativeWork.keywords` 可接受 `Text` 或 `DefinedTerm`（在 JSON-LD 中任何屬性皆可接受值陣列）。早期 SEO 樣板常將標籤串接為單一逗號分隔字串（`"JSON-LD, Schema.org, SEO"`），而現代強型別內容集合（如 Astro 的 Zod `z.array(z.string())`）則將 `keywords` 存為字串陣列。

在 JSON-LD 中**兩者皆合法**，但輸出**去除前後空白的非空字串陣列**（若無 `keywords` 則回退至 `tags`）更為乾淨，也不會因詞組內含逗號而產生切分歧義：

```ts
const schemaKeywords = (frontmatter.keywords?.length
  ? frontmatter.keywords
  : frontmatter.tags
).map((k) => k.trim()).filter(Boolean);
```

### 模式 C：安全的 `<script type="application/ld+json">` 序列化（防範 `</script>` 注入）

將 `JSON.stringify(ldJson)` 直接插入 HTML `<script>` 標籤時，有一個經典的生產環境 Bug 與資安漏洞：HTML5 解析器**看不懂 JSON 的字串跳脫規則**。只要文章標題、摘要或使用者留言中出現 `</script>`（不分大小寫）或 `<!--`，瀏覽器就會立刻結束該 `<script>` 區塊，並將後續內容當作原始 HTML/JavaScript 執行。

因此，在輸出至 HTML 前務必將 `<` 跳脫為 `\u003c`（並一併處理 `>`、`&` 與行分隔符 U+2028/U+2029）：

```ts
export function serializeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}
```

`\u003c` 是完全符合 RFC 8259 標準的 JSON Unicode 跳脫序列，`JSON.parse()` 與搜尋引擎爬蟲會自動將其還原為 `<`，同時 HTML 解析器永遠不會誤判為 `</script>` 結束標籤。

## 5. 驗證與 CI 自動化檢查清單

上線任何結構化資料變更前，建議同時執行**語法檢查**與**語意驗證**：

1. **建置／CI 自動化 `JSON.parse` 檢查：** 在靜態網站建置或整合測試中，從產出的 HTML 擷取所有 `<script type="application/ld+json">` 區塊並執行 `JSON.parse()`，攔截多餘逗號、未跳脫引號或樣板插值錯誤。
2. **Schema.org 詞彙驗證：** 使用 [Schema Markup Validator](https://validator.schema.org/) 確認所有型別（`BlogPosting`、`BreadcrumbList`、`Organization`）與 `@id` 參照皆正確解析且無未知屬性。
3. **Google 複合式搜尋結果測試：** 將代表性網址送入 Google Rich Results Test，確保必填與建議欄位（`headline`、`image`、`datePublished`、`author`、`itemListElement`）皆通過檢查。
4. **Canonical 絕對網址一致性：** 確保 `@id`、`url`、`mainEntityOfPage` 與 `image` 全部使用與 `<link rel="canonical">` 一致的**完整 `https://` 絕對網址**，切勿殘留 `./cover.webp` 等相對路徑。

<p class="mfig-source-note"><strong>原文來源總覽：</strong><a href="https://json-ld.org/" target="_blank" rel="noopener noreferrer">JSON-LD — JSON for Linking Data</a> · <a href="https://www.w3.org/TR/json-ld11/" target="_blank" rel="noopener noreferrer">JSON-LD 1.1 (W3C Recommendation)</a> · <a href="https://schema.org/" target="_blank" rel="noopener noreferrer">Schema.org</a> · <a href="https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data" target="_blank" rel="noopener noreferrer">Introduction to structured data markup in Google Search</a></p>
