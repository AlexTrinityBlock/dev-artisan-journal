---
title: "深入解析 JSON-LD 1.1：Linked Data 语义图谱、@context 解析与生产级 SEO 实战"
description: "从工程视角完整拆解 JSON-LD（JavaScript Object Notation for Linked Data）：解析 @context、@type、@id、@graph、@vocab 与 @language 核心关键字、Compaction/Expansion/Flattening 算法，以及安全的 <script type=\"application/ld+json\"> 序列化与 Schema.org SEO 架构。"
pubDate: 2026-12-12T10:48:10+01:00
category: "Web & SEO Engineering"
tags: ["JSON-LD", "Linked Data", "Schema.org", "结构化数据", "SEO"]
keywords: ["JSON-LD", "JSON-LD 1.1", "Linked Data", "Schema.org", "结构化数据", "SEO 工程实战", "@context", "@graph", "BlogPosting", "BreadcrumbList"]
author: "Alex.Hsiao"
cardImage: ./cover.webp
cardImageAlt: "JSON-LD 1.1 专题封面，结合官方 JSON-LD 标志、精简 JSON-LD 代码与 @graph 实体关联图谱"
readTime: "10 分钟阅读"
---

现代 Web 应用早已全面以 JSON 作为数据交换语言——从 REST/GraphQL API、服务端渲染（SSR）到前端状态管理皆然。**JSON-LD（JavaScript Object Notation for Linked Data）** 在标准 JSON 之上加入轻量级语义层，让机器与搜索引擎能精准理解“页面描述了哪些实体”以及“这些实体如何在网络中彼此关联”，同时无须将结构化元数据绑定到脆弱的 HTML DOM 属性上。作为 **W3C 正式推荐标准（JSON-LD 1.1）** 与 Google 搜索官方推荐的结构化数据格式，JSON-LD 成功架起了开发者友好的 JSON 与严谨的 **RDF（Resource Description Framework）** 图谱模型之间的桥梁。

<p class="mfig-source-note"><strong>原文来源：</strong><a href="https://json-ld.org/" target="_blank" rel="noopener noreferrer">JSON-LD — JSON for Linking Data</a> · <a href="https://www.w3.org/TR/json-ld11/" target="_blank" rel="noopener noreferrer">JSON-LD 1.1 (W3C Recommendation)</a> · <a href="https://schema.org/" target="_blank" rel="noopener noreferrer">Schema.org</a> · <a href="https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data" target="_blank" rel="noopener noreferrer">Introduction to structured data markup in Google Search</a></p>

## 1. 什么是 JSON-LD？为何“与 HTML DOM 解耦”至关重要？

在 JSON-LD 普及之前，要在网页中嵌入机器可读的语义数据，开发者必须将 **Microdata**（`itemscope`、`itemprop`）或 **RDFa**（`vocab`、`property`）属性直接写进可见的 HTML 标签里。这种做法虽然让元数据紧邻页面文本，却带来了高度耦合的维护风险：任何 CSS 布局重构、组件拆分或 DOM 层级调整，都可能在不报错的情况下悄悄破坏结构化数据。

JSON-LD 采取截然不同的设计哲学。它是一份**完全合法的标准 JSON**（RFC 8259），只需独立放入 `<script type="application/ld+json">` 区块（通常位于 `<head>` 或 `<body>` 尾端），或是通过 HTTP API 直接以 `Content-Type: application/ld+json` 返回即可。

| 比较维度 | JSON-LD | Microdata | RDFa |
| :--- | :--- | :--- | :--- |
| **语法与传输格式** | 标准 JSON（`application/ld+json`） | HTML5 属性（`itemscope`、`itemprop`） | HTML/XHTML 属性（`vocab`、`typeof`、`property`） |
| **与 DOM 的耦合度** | **完全解耦** — 独立于 `<script>` 或 API 响应中 | **高度耦合**于可见 HTML 元素 | **高度耦合**于 HTML 元素树状结构 |
| **SSR/SSG 维护成本** | 由单一 Helper 函数从 Frontmatter/DB 模型统一生成 | 分散在各个 JSX/Astro/HTML 模板中 | 分散在模板中 |
| **图谱与实体复用** | 原生支持 `@graph` 与 `@id` 跨节点引用 | 较繁琐（需通过 `itemid` / `itemref`） | 支持 `resource` / `about`，但语法冗长 |
| **Google 搜索建议** | **官方推荐**格式 | 支持 | 支持 |

在 Linked Data 的世界里，每个属性与实体类型都需要一个**全球唯一标识符（IRI，Internationalized Resource Identifier）**，这样电商数据中的 `"name"` 才不会与生医数据集里的 `"name"` 发生语义冲突。JSON-LD 让开发者继续使用直观的 `"headline"` 与 `"author"` 键名，同时在底层无歧义地映射至 `https://schema.org/headline` 等标准 IRI。

<figure class="mfig">
  <img src="/images/json-ld-structured-data/fig01-w3c-linked-data-graph.avif" alt="W3C JSON-LD 1.1 官方 Linked Data 图谱示意图，展示默认图谱与具名图谱如何通过 schema.org 谓词连接 Alice、Bob 与 Mary" width="1200" height="971" loading="lazy" />
  <figcaption>W3C JSON-LD 1.1 规范中的资料模型：由默认图谱（default graph）与具名图谱（named graph）组成，通过 IRI 主语、Schema 谓词与实体／字面值构建关联。（来源：<a href="https://www.w3.org/TR/json-ld11/" target="_blank" rel="noopener noreferrer">JSON-LD 1.1 (W3C Recommendation)</a>）</figcaption>
</figure>

## 2. 核心关键字解析：`@context`、`@type`、`@id`、`@graph`、`@vocab`、`@language`

JSON-LD 将 `@` 开头的键名保留作为处理指令。掌握以下六个核心关键字，即可应对绝大多数生产环境需求：

| 关键字 | 语义与角色 | 示例 |
| :--- | :--- | :--- |
| **`@context`** | 将简短 JSON 键名映射为完整 IRI（或加载远程词汇定义） | `"@context": "https://schema.org"` |
| **`@type`** | 声明节点的 RDF 类别（可为字符串或字符串数组） | `"@type": "BlogPosting"` |
| **`@id`** | 为节点指定全球唯一 IRI（或片段标识符） | `"@id": "https://example.com/post/#article"` |
| **`@graph`** | 在同一份文档中存放多个独立或相互连接的实体节点数组 | `"@graph": [ { ... }, { ... } ]` |
| **`@vocab`** | 为 `@context` 中未明确映射的词汇设置默认 IRI 前缀 | `"@vocab": "https://schema.org/"` |
| **`@language`** | 为字符串字面值设置默认的 BCP-47 语言标签 | `"@language": "zh-Hans"` |

### `@vocab` 与 `@language` 在内嵌 `@context` 中的实务用法

当你设置 `"@context": "https://schema.org"` 时，JSON-LD 处理器会加载 Schema.org 的标准上下文定义。除此之外，你也可以编写**内嵌 `@context` 对象**，甚至将远程上下文与本地端别名组合使用：

```json
{
  "@context": {
    "@vocab": "https://schema.org/",
    "@language": "zh-Hans",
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

这里有两个实用的工程细节：
1. **`@vocab`** 扮演后备前缀（fallback prefix）：任何未在 `@context` 中显式列出的属性名称，都会自动拼接到 `https://schema.org/` 之后。
2. **强类型字面值**（`"@type": "xsd:date"`）与 **`@language`** 让你能在 API 中保留习惯的字段命名（例如 `publishedAt`），同时在语义展开后依然完全符合 Schema.org 规范。

## 3. Compaction、Expansion 与 Flattening 三大转换算法

**W3C JSON-LD 1.1 Processing Algorithms and API** 定义了三项核心转换算法（`jsonld.js`、`pyld` 等合规库均有实现）：

1. **Expansion（展开，`expand()`）：** 移除 `@context`，将所有简短键名还原为完整 IRI，并将值包装成显式的 `@value` / `@id` / `@list` 结构。这是消费端将不同 JSON 形状归一化为统一语义数据的标准步骤。
2. **Compaction（精简，`compact()`）：** 将展开后的数据套用指定的 `@context`，转换回结构干净、键名可预测的 JSON 对象，方便应用程序直接读取。
3. **Flattening（扁平化，`flatten()`）：** 将嵌套树状结构中的所有实体摊平，为缺少 `@id` 的匿名节点自动补上空白节点标识符（`_:b0`、`_:b1`），并输出单一扁平的 `@graph` 数组，所有关联皆改以 `@id` 引用表达。

<figure class="mfig">
  <img src="/images/json-ld-structured-data/jsonld-context-expansion.svg" alt="单色架构图，展示 JSON-LD @context 如何将精简 JSON 键名展开为标准 RDF 主语-谓词-宾语三元组" width="1120" height="520" loading="lazy" />
  <figcaption>Compaction 与 Expansion 对照：<code>@context</code> 将开发者友好的 <code>headline</code> 与 <code>author</code> 展开为全球唯一的 IRI 与 RDF 三元组；明确指定 <code>@id</code> 可避免产生匿名空白节点（<code>_:b0</code>）。</figcaption>
</figure>

为何 **Flattening** 在工程上如此实用？当系统需要从多个第三方来源导入 JSON-LD 并写入图数据库或搜索索引时，深度嵌套的 JSON 树只要经过扁平化，就能直接依 `@id` 进行节点合并（upsert）。

## 4. 生产环境 SEO 与 Web 工程实战模式

在搜索引擎优化工程中，JSON-LD 是驱动 **Rich Results（富媒体搜索结果）**——包含文章信息卡、面包屑导航、网站链接与组织知识面板——的核心载体。Google 搜索中心明确建议使用 JSON-LD，因为爬虫只需解析单一确定性的 `<script type="application/ld+json">` 区块，不必猜测作者名称藏在页面的哪一个 `<span>` 里。

<figure class="mfig">
  <img src="/images/json-ld-structured-data/fig02-google-structured-data.avif" alt="Google Search Central 官方图解，说明 HTML head 中的 JSON-LD 结构化数据如何对应至 Google 搜索富媒体结果卡片" width="1200" height="706" loading="lazy" />
  <figcaption>搜索引擎如何将 <code>&lt;script type="application/ld+json"&gt;</code> 中的属性对应至富媒体搜索结果。（来源：<a href="https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data" target="_blank" rel="noopener noreferrer">Introduction to structured data markup in Google Search</a>）</figcaption>
</figure>

### 模式 A：以单一 `@graph` 串联 `Organization`、`WebSite`、`BreadcrumbList` 与 `BlogPosting`

与其在一页中输出四个彼此独立的 `<script type="application/ld+json">` 标签、导致每个页面都重复声明一次 `Organization` 标志与 `Person` 数据，更好的做法是将所有实体集中于单一 **`@graph`**，并通过 **`@id`** 片段互相连接：

<figure class="mfig">
  <img src="/images/json-ld-structured-data/jsonld-graph-linking.svg" alt="单色实体图谱架构图，展示 BlogPosting 如何在单一 @graph 内通过 @id 连接 Person、Organization、WebSite 与 BreadcrumbList" width="1120" height="500" loading="lazy" />
  <figcaption>单一 <code>@graph</code> 实体连接架构：每个实体只需以标准 <code>@id</code> URI 定义一次，其余节点直接以引用连接，彻底消除重复数据。</figcaption>
</figure>

以下是一份可直接用于技术博客文章的生产级 `@graph` 模板：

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
      "@id": "https://blog.example.com/zh-hans/blog/2026/12-json-ld-structured-data/#breadcrumb",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "首页", "item": "https://blog.example.com/zh-hans/" },
        { "@type": "ListItem", "position": 2, "name": "文章列表", "item": "https://blog.example.com/zh-hans/articles/" },
        { "@type": "ListItem", "position": 3, "name": "深入解析 JSON-LD 1.1" }
      ]
    },
    {
      "@type": "BlogPosting",
      "@id": "https://blog.example.com/zh-hans/blog/2026/12-json-ld-structured-data/#article",
      "mainEntityOfPage": { "@id": "https://blog.example.com/zh-hans/blog/2026/12-json-ld-structured-data/" },
      "headline": "深入解析 JSON-LD 1.1：Linked Data 语义图谱、@context 解析与生产级 SEO 实战",
      "description": "从工程视角完整拆解 JSON-LD 核心关键字、算法与安全的结构化数据序列化模式。",
      "datePublished": "2026-12-12T00:00:00Z",
      "dateModified": "2026-12-12T00:00:00Z",
      "inLanguage": "zh-Hans",
      "image": ["https://blog.example.com/blog/2026/12-json-ld-structured-data/cover.webp"],
      "keywords": ["JSON-LD", "Linked Data", "Schema.org", "结构化数据", "SEO"],
      "author": { "@id": "https://blog.example.com/#author-alex" },
      "publisher": { "@id": "https://blog.example.com/#organization" },
      "isPartOf": { "@id": "https://blog.example.com/#website" },
      "breadcrumb": { "@id": "https://blog.example.com/zh-hans/blog/2026/12-json-ld-structured-data/#breadcrumb" }
    }
  ]
}
```

### 模式 B：`keywords` 字段的干净处理（数组 vs. 逗号分隔字符串）

Schema.org 定义 `CreativeWork.keywords` 可接受 `Text` 或 `DefinedTerm`（在 JSON-LD 中任何属性皆可接受值数组）。早期 SEO 模板常将标签拼接为单一逗号分隔字符串（`"JSON-LD, Schema.org, SEO"`），而现代强类型内容集合（如 Astro 的 Zod `z.array(z.string())`）则将 `keywords` 存为字符串数组。

在 JSON-LD 中**两者皆合法**，但输出**去除前后空白的非空字符串数组**（若无 `keywords` 则回退至 `tags`）更为干净，也不会因词组内含逗号而产生切分歧义：

```ts
const schemaKeywords = (frontmatter.keywords?.length
  ? frontmatter.keywords
  : frontmatter.tags
).map((k) => k.trim()).filter(Boolean);
```

### 模式 C：安全的 `<script type="application/ld+json">` 序列化（防范 `</script>` 注入）

将 `JSON.stringify(ldJson)` 直接插入 HTML `<script>` 标签时，有一个经典的制造环境 Bug 与安全漏洞：HTML5 解析器**看不懂 JSON 的字符串转义规则**。只要文章标题、摘要或用户评论中出现 `</script>`（不分大小写）或 `<!--`，浏览器就会立刻结束该 `<script>` 区块，并将后续内容当作原始 HTML/JavaScript 执行。

因此，在输出至 HTML 前务必将 `<` 转义为 `\u003c`（并一并处理 `>`、`&` 与行分隔符 U+2028/U+2029）：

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

`\u003c` 是完全符合 RFC 8259 标准的 JSON Unicode 转义序列，`JSON.parse()` 与搜索引擎爬虫会自动将其还原为 `<`，同时 HTML 解析器永远不会误判为 `</script>` 结束标签。

## 5. 验证与 CI 自动化检查清单

上线任何结构化数据变更前，建议同时执行**语法检查**与**语义验证**：

1. **构建／CI 自动化 `JSON.parse` 检查：** 在静态网站构建或集成测试中，从产出的 HTML 提取所有 `<script type="application/ld+json">` 区块并执行 `JSON.parse()`，拦截多余逗号、未转义引号或模板插值错误。
2. **Schema.org 词汇验证：** 使用 [Schema Markup Validator](https://validator.schema.org/) 确认所有类型（`BlogPosting`、`BreadcrumbList`、`Organization`）与 `@id` 引用皆正确解析且无未知属性。
3. **Google 富媒体搜索结果测试：** 将代表性网址送入 Google Rich Results Test，确保必填与建议字段（`headline`、`image`、`datePublished`、`author`、`itemListElement`）皆通过检查。
4. **Canonical 绝对网址一致性：** 确保 `@id`、`url`、`mainEntityOfPage` 与 `image` 全部使用与 `<link rel="canonical">` 一致的**完整 `https://` 绝对网址**，切勿残留 `./cover.webp` 等相对路径。

<p class="mfig-source-note"><strong>原文来源总览：</strong><a href="https://json-ld.org/" target="_blank" rel="noopener noreferrer">JSON-LD — JSON for Linking Data</a> · <a href="https://www.w3.org/TR/json-ld11/" target="_blank" rel="noopener noreferrer">JSON-LD 1.1 (W3C Recommendation)</a> · <a href="https://schema.org/" target="_blank" rel="noopener noreferrer">Schema.org</a> · <a href="https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data" target="_blank" rel="noopener noreferrer">Introduction to structured data markup in Google Search</a></p>
