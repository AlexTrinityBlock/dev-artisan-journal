---
title: "JSON-LD 1.1 Explained: Linked Data, @context Resolution, and Production SEO Engineering"
description: "A practical engineering guide to JSON-LD (JavaScript Object Notation for Linked Data): how @context, @type, @id, @graph, @vocab, and @language turn plain JSON into RDF graphs, plus safe <script type=\"application/ld+json\"> serialization and Schema.org SEO patterns."
pubDate: 2026-12-12T10:48:10+01:00
category: "Web & SEO Engineering"
tags: ["JSON-LD", "Linked Data", "Schema.org", "Structured Data", "SEO"]
keywords: ["JSON-LD", "JSON-LD 1.1", "Linked Data", "Schema.org", "Structured Data", "SEO Engineering", "@context", "@graph", "BlogPosting", "BreadcrumbList"]
author: "Alex.Hsiao"
cardImage: ./cover.webp
cardImageAlt: "Editorial cover for JSON-LD 1.1 featuring the official JSON-LD logo, compact JSON-LD snippet, and @graph entity diagram"
readTime: "10 min read"
---

Modern web applications already speak JSON everywhere—between APIs, server-side templates, and client state. **JSON-LD (JavaScript Object Notation for Linked Data)** extends standard JSON with a lightweight semantic layer so machines can understand *what entities a page describes* and *how those entities connect across the web*, without coupling structured metadata to fragile HTML DOM attributes. Standardized as a **W3C Recommendation** (**JSON-LD 1.1**) and recommended by Google Search for structured data, JSON-LD bridges human-friendly JSON payloads and the formal **RDF (Resource Description Framework)** data model.

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://json-ld.org/" target="_blank" rel="noopener noreferrer">JSON-LD — JSON for Linking Data</a> · <a href="https://www.w3.org/TR/json-ld11/" target="_blank" rel="noopener noreferrer">JSON-LD 1.1 (W3C Recommendation)</a> · <a href="https://schema.org/" target="_blank" rel="noopener noreferrer">Schema.org</a> · <a href="https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data" target="_blank" rel="noopener noreferrer">Introduction to structured data markup in Google Search</a></p>

## 1. What Is JSON-LD & Why Decoupling from the DOM Matters

Before JSON-LD, embedding machine-readable metadata into web pages meant sprinkling **Microdata** (`itemscope`, `itemprop`) or **RDFa** (`vocab`, `property`) attributes directly onto visible HTML tags. While that approach kept metadata next to rendered text, it created a brittle coupling: any CSS refactor, component split, or DOM restructuring risked silently breaking structured data.

JSON-LD takes the opposite approach. A JSON-LD payload is **100% valid JSON** (RFC 8259) placed inside a standalone `<script type="application/ld+json">` block—typically in `<head>` or at the end of `<body>`—or returned directly from an HTTP API with `Content-Type: application/ld+json`.

| Dimension | JSON-LD | Microdata | RDFa |
| :--- | :--- | :--- | :--- |
| **Syntax & Transport** | Standard JSON (`application/ld+json`) | HTML5 attributes (`itemscope`, `itemprop`) | HTML/XHTML attributes (`vocab`, `typeof`, `property`) |
| **DOM Coupling** | **Decoupled** — lives in `<script>` or API responses | **Tightly coupled** to visible HTML elements | **Tightly coupled** to HTML element tree |
| **Maintenance in SSR/SSG** | Generated from frontmatter/DB models in one helper | Scattered across JSX/Astro/HTML templates | Scattered across templates |
| **Graph & Entity Reuse** | Native `@graph` and `@id` cross-references | Awkward (`itemid` / `itemref` across DOM nodes) | Supported via `resource` / `about`, verbose |
| **Google Search Recommendation** | **Recommended** format | Supported | Supported |

In Linked Data, every property and entity type needs a **globally unique identifier**—an **IRI (Internationalized Resource Identifier)**—so `"name"` in an e-commerce payload does not collide with `"name"` in a biological dataset. JSON-LD lets developers keep writing clean keys like `"headline"` and `"author"` while mapping them unambiguously to IRIs such as `https://schema.org/headline`.

<figure class="mfig">
  <img src="/images/json-ld-structured-data/fig01-w3c-linked-data-graph.avif" alt="Official W3C JSON-LD 1.1 Linked Data graph diagram showing default graph and named graphs connecting Alice, Bob, and Mary via schema.org predicates" width="1200" height="971" loading="lazy" />
  <figcaption>The W3C JSON-LD 1.1 specification model: a default graph and named graphs composed of IRI-identified subjects, schema predicates, and literal or node values. Source: <a href="https://www.w3.org/TR/json-ld11/" target="_blank" rel="noopener noreferrer">JSON-LD 1.1 (W3C Recommendation)</a>.</figcaption>
</figure>

## 2. Core JSON-LD Keywords: `@context`, `@type`, `@id`, `@graph`, `@vocab`, `@language`

JSON-LD reserves keys prefixed with `@` as processing directives. Understanding six core keywords covers almost every production use case:

| Keyword | Role | Example |
| :--- | :--- | :--- |
| **`@context`** | Maps short JSON keys to full IRIs (or imports a remote vocabulary) | `"@context": "https://schema.org"` |
| **`@type`** | Declares the RDF class(es) of a node (string or array of strings) | `"@type": "BlogPosting"` |
| **`@id`** | Assigns a globally unique IRI (or fragment) to identify a node | `"@id": "https://example.com/post/#article"` |
| **`@graph`** | Holds an array of independent or cross-linked nodes in one document | `"@graph": [ { ... }, { ... } ]` |
| **`@vocab`** | Sets a default IRI prefix for any unmapped term inside `@context` | `"@vocab": "https://schema.org/"` |
| **`@language`** | Sets the default BCP-47 language tag for string literals | `"@language": "zh-Hant"` |

### How `@vocab` and `@language` Work Inside `@context`

When you pass `"@context": "https://schema.org"`, the JSON-LD processor fetches (or resolves from a built-in cache) Schema.org's context definition. However, you can also define an **inline `@context`** object—or an array combining a remote context with local overrides:

```json
{
  "@context": {
    "@vocab": "https://schema.org/",
    "@language": "en",
    "headline": "https://schema.org/headline",
    "publishedAt": {
      "@id": "https://schema.org/datePublished",
      "@type": "http://www.w3.org/2001/XMLSchema#date"
    }
  },
  "@id": "https://blog.example.com/posts/json-ld/#article",
  "@type": "BlogPosting",
  "headline": "JSON-LD 1.1 Explained",
  "publishedAt": "2026-12-12"
}
```

Notice two subtle engineering details here:
1. **`@vocab`** acts as a fallback prefix: any term not explicitly listed in `@context` is concatenated onto `https://schema.org/`.
2. **Typed literals** (`"@type": "xsd:date"`) and **`@language`** let you preserve idiomatic API field names like `publishedAt` while still emitting exact Schema.org RDF semantics.

## 3. Compaction, Expansion, and Flattening

The **W3C JSON-LD 1.1 Processing Algorithms and API** define three foundational transformations that every compliant library (such as `jsonld.js` or `pyld`) implements:

1. **Expansion (`expand()`):** Strips away the `@context` and replaces every short key with its full IRI, wrapping values in explicit `@value` / `@id` / `@list` structures. Expansion is how a consumer normalizes two completely different JSON shapes into the same canonical semantic form.
2. **Compaction (`compact()`):** Applies a target `@context` to an expanded document to produce short, predictable keys tailored to your application's schema.
3. **Flattening (`flatten()`):** Collects every nested object in a tree, assigns blank-node identifiers (`_:b0`, `_:b1`) to any node lacking an `@id`, and outputs a single flat `@graph` array where all relationships are represented by `@id` references.

<figure class="mfig">
  <img src="/images/json-ld-structured-data/jsonld-context-expansion.svg" alt="Monochrome diagram illustrating how JSON-LD @context expands compact JSON keys into canonical RDF Subject-Predicate-Object triples" width="1120" height="520" loading="lazy" />
  <figcaption>Compaction vs. Expansion: <code>@context</code> maps ergonomic developer keys like <code>headline</code> and <code>author</code> into globally unique IRIs and RDF triples; assigning <code>@id</code> avoids anonymous blank nodes (<code>_:b0</code>).</figcaption>
</figure>

Why does **Flattening** matter in practice? Because when you ingest third-party JSON-LD from multiple sources into a graph database or search index, deeply nested JSON trees become trivial to merge once flattened by `@id`.

## 4. Production SEO & Web Engineering Patterns

In search engineering, JSON-LD powers **Rich Results** (article metadata, breadcrumbs, sitelinks, organization knowledge panels, FAQs, and product snippets). Google Search Central explicitly recommends JSON-LD because crawlers can parse a single deterministic `<script type="application/ld+json">` block without guessing which HTML `<span>` holds the author name.

<figure class="mfig">
  <img src="/images/json-ld-structured-data/fig02-google-structured-data.avif" alt="Google Search Central official diagram showing how JSON-LD structured data inside HTML head maps to a Google Search rich result card" width="1200" height="706" loading="lazy" />
  <figcaption>How search engines map JSON-LD properties inside <code>&lt;script type="application/ld+json"&gt;</code> to rich search result features. Source: <a href="https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data" target="_blank" rel="noopener noreferrer">Introduction to structured data markup in Google Search</a>.</figcaption>
</figure>

### Pattern A: Single `@graph` Linking `Organization`, `WebSite`, `BreadcrumbList`, and `BlogPosting`

Rather than emitting four separate `<script type="application/ld+json">` tags that duplicate your `Organization` logo and `Person` profile on every page, combine them into one **`@graph`** and connect them with **`@id`** fragments:

<figure class="mfig">
  <img src="/images/json-ld-structured-data/jsonld-graph-linking.svg" alt="Monochrome entity graph diagram showing BlogPosting linked to Person, Organization, WebSite, and BreadcrumbList via @id references inside a single @graph" width="1120" height="500" loading="lazy" />
  <figcaption>A unified <code>@graph</code> architecture: each entity is declared once with a canonical <code>@id</code> URI and referenced across nodes without duplication.</figcaption>
</figure>

Here is a complete, production-ready `@graph` payload for a technical blog post:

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
      "@id": "https://blog.example.com/blog/2026/12-json-ld-structured-data/#breadcrumb",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://blog.example.com/" },
        { "@type": "ListItem", "position": 2, "name": "Articles", "item": "https://blog.example.com/articles/" },
        { "@type": "ListItem", "position": 3, "name": "JSON-LD 1.1 Explained" }
      ]
    },
    {
      "@type": "BlogPosting",
      "@id": "https://blog.example.com/blog/2026/12-json-ld-structured-data/#article",
      "mainEntityOfPage": { "@id": "https://blog.example.com/blog/2026/12-json-ld-structured-data/" },
      "headline": "JSON-LD 1.1 Explained: Linked Data, @context Resolution, and Production SEO Engineering",
      "description": "A practical engineering guide to JSON-LD, @context, @graph, and safe structured data serialization.",
      "datePublished": "2026-12-12T00:00:00Z",
      "dateModified": "2026-12-12T00:00:00Z",
      "inLanguage": "en",
      "image": ["https://blog.example.com/blog/2026/12-json-ld-structured-data/cover.webp"],
      "keywords": ["JSON-LD", "Linked Data", "Schema.org", "Structured Data", "SEO"],
      "author": { "@id": "https://blog.example.com/#author-alex" },
      "publisher": { "@id": "https://blog.example.com/#organization" },
      "isPartOf": { "@id": "https://blog.example.com/#website" },
      "breadcrumb": { "@id": "https://blog.example.com/blog/2026/12-json-ld-structured-data/#breadcrumb" }
    }
  ]
}
```

### Pattern B: Handling `keywords` Cleanly (Array vs. Comma-Separated String)

Schema.org defines `CreativeWork.keywords` as accepting `Text` or `DefinedTerm` (and in JSON-LD, any property can take an array of values). Older SEO templates often join tags into a single comma-separated string (`"JSON-LD, Schema.org, SEO"`), whereas modern typed content collections (such as Astro's Zod `z.array(z.string())`) store `keywords` as an array.

In JSON-LD, **both are valid**, but emitting an **array of trimmed, non-empty strings** (falling back to `tags` if `keywords` is omitted) is cleaner and preserves multi-word phrases without comma-splitting ambiguity:

```ts
const schemaKeywords = (frontmatter.keywords?.length
  ? frontmatter.keywords
  : frontmatter.tags
).map((k) => k.trim()).filter(Boolean);
```

### Pattern C: Safe `<script type="application/ld+json">` Serialization (Preventing `</script>` XSS)

A classic production bug—and security vulnerability—occurs when interpolating `JSON.stringify(ldJson)` directly into an HTML `<script>` tag. The HTML5 parser does **not** understand JSON string escaping: if an article title, user comment, or description contains the literal substring `</script>` (case-insensitive) or `<!--`, the browser immediately terminates the `<script>` element and executes whatever follows as raw HTML/JavaScript.

Always sanitize the serialized JSON string before embedding it in HTML by escaping `<` as `\u003c` (and optionally `>` / `&` or U+2028/U+2029):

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

Because `\u003c` is a standard RFC 8259 JSON Unicode escape, `JSON.parse()` and search engine crawlers decode it back to `<` transparently, while the HTML parser never sees a closing `</script>` tag.

## 5. Validation & CI Verification Checklist

Before shipping structured data changes, validate both **syntactic validity** and **semantic conformance**:

1. **Automated Build/CI Check (`JSON.parse`):** In your static-site build or integration tests, extract every `<script type="application/ld+json">` block from rendered HTML and run `JSON.parse()` to catch trailing commas, unescaped quotes, or broken template interpolation.
2. **Schema.org Vocabulary Check:** Verify with the [Schema Markup Validator](https://validator.schema.org/) that all types (`BlogPosting`, `BreadcrumbList`, `Organization`) and `@id` references resolve without unknown properties.
3. **Google Rich Results Test:** Run representative URLs through Google's Rich Results Test to confirm required and recommended fields (`headline`, `image`, `datePublished`, `author`, `itemListElement`) pass without warnings.
4. **Canonical URL Consistency:** Ensure `@id`, `url`, `mainEntityOfPage`, and `image` use **absolute `https://` URLs** matching `<link rel="canonical">`, never relative `./cover.webp` paths.

<p class="mfig-source-note"><strong>Primary Sources Summary:</strong> <a href="https://json-ld.org/" target="_blank" rel="noopener noreferrer">JSON-LD — JSON for Linking Data</a> · <a href="https://www.w3.org/TR/json-ld11/" target="_blank" rel="noopener noreferrer">JSON-LD 1.1 (W3C Recommendation)</a> · <a href="https://schema.org/" target="_blank" rel="noopener noreferrer">Schema.org</a> · <a href="https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data" target="_blank" rel="noopener noreferrer">Introduction to structured data markup in Google Search</a></p>
