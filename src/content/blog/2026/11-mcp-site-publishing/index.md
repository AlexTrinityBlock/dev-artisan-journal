---
title: "Publishing Through MCP"
description: "How my freelance showcase site's latest-articles section now lets an AI Agent draft, update, attach images, and directly publish articles through MCP — using a scoped key, a short-lived RustFS presigned upload URL, and a database-backed publishing flow."
pubDate: 2026-11-25T23:14:09+01:00
category: "AI"
tags: ["MCP", "Spring Boot", "RustFS", "S3", "Architecture"]
keywords: ["Model Context Protocol (MCP)", "Spring Boot", "RustFS", "S3 Presigned URL", "AI Agent Publishing", "CMS Automation", "Backend Architecture", "Agentic AI", "AI Engineer", "Senior Backend Engineer"]
featured: false
author: "Alex.Hsiao"
readTime: "8 min read"
cardImage: "./cover.webp"
cardImageAlt: "Spring AI MCP client and server stack with session and transport layers"
---

# Publishing Through MCP

## How the system runs today

The latest-articles section on my freelance showcase site used to be editable only through a browser admin panel. Now it has a second publishing path: an AI Agent can connect over the [Model Context Protocol (MCP)](https://modelcontextprotocol.io/) to draft, update, attach images, and directly publish articles to the live site. The browser editor is still there for manual reviews, quick edits, or unpublishing when needed; the AI Agent simply acts as a peer publishing client with a much tighter permission boundary.

That boundary is the real reason this architecture is worth writing down. Under the hood, the backend is a [Spring Boot service using Spring AI MCP](https://docs.spring.io/spring-ai/reference/api/mcp/mcp-server-boot-starter-docs.html) to expose an MCP endpoint, backed by a database for article content and [RustFS](https://docs.rustfs.com/en/) for image storage. I am skipping the exact tool catalog and table definitions here—the interesting part is not the schema, but how credentials and data paths stay cleanly separated.

At no point does the AI Agent ever receive a database connection string or a RustFS access key. It holds one narrowly scoped content key for MCP requests, and whenever an article needs an image, the server trades that request for a single-object, short-lived upload URL.

<section class="mfig-lead">
  <div class="mfig-lead-head">
    <span class="card-tag">MCP PUBLISHING // 00</span>
    <p class="mfig-lead-kicker">When you let an AI publish to production, the real question is not "can it write?"—it is "what should it be allowed to touch?"</p>
    <h3 class="mfig-lead-title">Give the AI Agent a publishing capability, not the bucket keys.</h3>
    <p class="mfig-lead-sub">MCP handles content and publishing commands, an S3 presigned URL authorizes one file upload, and RustFS receives the image bytes directly.</p>
  </div>
  <div class="mcp-stack-bar" aria-label="Core technology stack">
    <a class="mcp-stack-pill" href="https://modelcontextprotocol.io/" target="_blank" rel="noopener noreferrer"><img class="mcp-stack-ico" src="/images/mcp-publishing/icons/mcp.svg" alt="MCP official icon" width="15" height="15" /><span>MCP</span><span class="mcp-stack-role">Protocol</span></a>
    <a class="mcp-stack-pill" href="https://docs.spring.io/spring-ai/reference/api/mcp/mcp-server-boot-starter-docs.html" target="_blank" rel="noopener noreferrer"><img class="mcp-stack-ico" src="/images/mcp-publishing/icons/springboot.svg" alt="Spring Boot official icon" width="15" height="15" /><span>Spring Boot</span><span class="mcp-stack-role">MCP Server</span></a>
    <a class="mcp-stack-pill" href="https://docs.rustfs.com/en/" target="_blank" rel="noopener noreferrer"><img class="mcp-stack-ico" src="/images/mcp-publishing/icons/rustfs.svg" alt="RustFS official icon" width="15" height="15" /><span>RustFS</span><span class="mcp-stack-role">Object Storage</span></a>
    <a class="mcp-stack-pill" href="https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-presigned-url.html" target="_blank" rel="noopener noreferrer"><img class="mcp-stack-ico" src="/images/mcp-publishing/icons/s3.svg" alt="Amazon S3 official icon" width="15" height="15" /><span>S3 Presigned URL</span><span class="mcp-stack-role">Direct Upload</span></a>
  </div>
  <div class="mfig-lead-grid">
    <div class="mfig-card">
      <div class="mfig-icon"><img class="mfig-brand-ico" src="/images/mcp-publishing/icons/mcp.svg" alt="MCP official icon" width="22" height="22" /></div>
      <div class="mfig-tag">MCP // SCOPED KEY</div>
      <h4>Least-privilege content key</h4>
      <p>An admin issues a dedicated key to the AI Agent. The MCP server verifies identity and permits only controlled draft, update, and publish actions.</p>
      <div class="mfig-meta">IDENTITY · SCOPE · REVOCABLE</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><img class="mfig-brand-ico" src="/images/mcp-publishing/icons/s3.svg" alt="Amazon S3 official icon" width="22" height="22" /></div>
      <div class="mfig-tag">S3 // PRESIGNED URL</div>
      <h4>One object, one short window</h4>
      <p>The server signs a short-lived PUT URL for a single object key so the AI Agent can upload image files straight to object storage.</p>
      <div class="mfig-meta">ONE OBJECT · 10-MIN TTL</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><img class="mfig-brand-ico" src="/images/mcp-publishing/icons/rustfs.svg" alt="RustFS official icon" width="22" height="22" /></div>
      <div class="mfig-tag">RUSTFS // LIVE REFERENCE</div>
      <h4>Articles in DB, images in RustFS</h4>
      <p>Article copy and publish state live in the database, image binaries live in RustFS, and the public page renders both together immediately.</p>
      <div class="mfig-meta">DATABASE · RUSTFS · LIVE</div>
    </div>
  </div>
  <div class="mfig-lead-flow mfig-scroll">
  <svg class="mfig-svg" viewBox="0 0 840 128" role="img" aria-labelledby="pub-lead-title pub-lead-desc">
    <title id="pub-lead-title">End-to-end MCP publishing flow</title>
    <desc id="pub-lead-desc">An AI Agent calls the MCP server, authenticates with a scoped key, receives a single-object presigned upload URL, PUTs the image directly to RustFS, and publishes the article with its image reference.</desc>
    <defs>
      <marker id="pub-lead-arrow" viewBox="0 0 5 5" refX="4.4" refY="2.5" markerWidth="5" markerHeight="5" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0 L5 2.5 L0 5 z" fill="var(--mono-ink)"/></marker>
    </defs>
    <text x="24" y="16" class="f" font-size="7.5" letter-spacing="1.2">PUBLISHING CHAIN // SIX STEPS</text>
    <text x="816" y="16" class="f" font-size="7.5" text-anchor="end" letter-spacing="1">CAPABILITY, NOT CREDENTIALS</text>
    <line x1="24" y1="24" x2="816" y2="24" class="rule"/>
    <rect x="24" y="38" width="118" height="50" class="term"/>
    <text x="38" y="58" class="f" font-size="6.2" letter-spacing="0.6">CLIENT</text>
    <text x="38" y="74" class="t" font-size="9.2" font-weight="800">AI AGENT</text>
    <line x1="142" y1="63" x2="160" y2="63" class="arrow" marker-end="url(#pub-lead-arrow)"/>
    <rect x="162" y="38" width="118" height="50" class="box"/>
    <image href="/images/mcp-publishing/icons/mcp.svg" x="259" y="45" width="13" height="13"/>
    <text x="176" y="58" class="f" font-size="6.2" letter-spacing="0.6">CONTROL</text>
    <text x="176" y="74" class="t" font-size="9.2" font-weight="800">MCP</text>
    <line x1="280" y1="63" x2="298" y2="63" class="arrow" marker-end="url(#pub-lead-arrow)"/>
    <rect x="300" y="38" width="118" height="50" class="codebox"/>
    <text x="314" y="58" class="f" font-size="6.2" letter-spacing="0.6">AUTH</text>
    <text x="314" y="74" class="t" font-size="9.2" font-weight="800">KEY CHECK</text>
    <line x1="418" y1="63" x2="436" y2="63" class="arrow" marker-end="url(#pub-lead-arrow)"/>
    <rect x="438" y="38" width="118" height="50" class="term"/>
    <image href="/images/mcp-publishing/icons/s3.svg" x="535" y="45" width="13" height="13"/>
    <text x="452" y="58" class="f" font-size="6.2" letter-spacing="0.6">TICKET</text>
    <text x="452" y="74" class="t" font-size="9.2" font-weight="800">PRESIGN</text>
    <line x1="556" y1="63" x2="574" y2="63" class="arrow" marker-end="url(#pub-lead-arrow)"/>
    <rect x="576" y="38" width="118" height="50" class="box"/>
    <image href="/images/mcp-publishing/icons/rustfs.svg" x="673" y="45" width="13" height="13"/>
    <text x="590" y="58" class="f" font-size="6.2" letter-spacing="0.6">STORAGE</text>
    <text x="590" y="74" class="t" font-size="9.2" font-weight="800">RUSTFS</text>
    <line x1="694" y1="63" x2="712" y2="63" class="arrow" marker-end="url(#pub-lead-arrow)"/>
    <rect x="714" y="38" width="118" height="50" class="term"/>
    <text x="728" y="58" class="f" font-size="6.2" letter-spacing="0.6">DATABASE</text>
    <text x="728" y="74" class="t" font-size="9.2" font-weight="800">PUBLISH</text>
    <text x="420" y="110" class="f" font-size="6.6" text-anchor="middle" letter-spacing="0.6">THE AI AGENT NEVER HOLDS BUCKET CREDENTIALS · THE PRESIGNED URL IS THE ONLY WRITE TICKET</text>
    <text x="420" y="122" class="f" font-size="6.2" text-anchor="middle">START WITH A SCOPED KEY, END WITH A PUBLISHED ARTICLE AND IMAGE REFERENCE</text>
  </svg>
  </div>
  <p class="mfig-lead-note"><b>Article content and image binaries are separate concerns.</b> Splitting those two paths is what makes direct AI publishing safe without ever exposing storage credentials.</p>
</section>

<p class="mfig-bridge">Below is the production architecture, the four-step publishing sequence, and the MCP request shape that ties them together.</p>

<figure class="fig">
  <img src="/images/mcp-publishing/mcp-stack.avif" alt="Spring AI's MCP stack diagram: an MCP client and server, each with a session layer above a transport layer, with stdio, SSE, and other transports at the base." width="1600" height="909" loading="lazy" />
  <figcaption><b>Official diagram</b> — Spring AI's view of the MCP protocol stack: client and server each maintain a session above the transport layer and exchange JSON-RPC messages across it. The diagram lists stdio and SSE as examples; the HTTP MCP endpoint in this deployment sits in that same transport layer. Source: <a href="https://docs.spring.io/spring-ai/reference/api/mcp/mcp-overview.html">Spring AI — MCP overview</a></figcaption>
</figure>

## Why RustFS

[RustFS](https://docs.rustfs.com/en/) is a distributed, S3-compatible object storage system written in Rust. I chose it because it implements the [S3 API](https://docs.rustfs.com/en/administration/protocols/s3) and supports presigned GET and PUT URLs, which lets the backend hand out a single-use upload ticket without ever sharing storage credentials with the AI Agent.

In this setup, pairing [S3 presigned URLs](https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-presigned-url.html) with RustFS delivers three practical advantages:

- **A presigned URL acts as a least-privilege capability.** The server locks write access to one exact object path and a short expiry window, so the AI Agent never sees a RustFS access key.
- **Image bytes go straight to object storage.** Once the application server signs the URL, it steps out of the binary transfer path completely—handling lightweight JSON metadata rather than proxying megabytes of image data.
- **Public reads stay isolated from private writes.** Uploads land in a private bucket, while published images are served read-only through a reverse proxy or CDN, keeping write permissions completely separate from public traffic.

One practical caveat: S3 compatibility means a shared API contract, not identical edge-case behavior with AWS S3. RustFS documents both its supported operations and where it diverges, so always test the exact calls your workflow depends on. Also make sure URLs are signed against the public endpoint the client can actually reach—scheme, host, port, region, and object path are all baked into the SigV4 signature.

## The production architecture

The architecture running in production is deliberately small. The AI Agent talks to the Spring Boot MCP server, which authenticates the request, writes and publishes articles in the database, and mints a short-lived RustFS upload URL whenever an image is needed. The AI Agent sends image bytes straight to RustFS via HTTP `PUT`, and once published, the public site reads the article from the database and loads the image from RustFS.

<figure class="mfig-fig">
  <figcaption>
    <span class="card-tag">ARCHITECTURE // 01</span>
    <h3 class="mfig-fig-title">Publishing commands go through MCP; image bytes go straight to RustFS</h3>
    <p class="mfig-fig-sub">The MCP server never proxies binary image uploads. It authenticates the AI Agent, writes and publishes articles to the database, and signs single-object upload URLs.</p>
  </figcaption>
  <div class="mfig-scroll">
  <svg class="mfig-svg" viewBox="0 0 840 340" role="img" aria-labelledby="pub-f1-title pub-f1-desc">
    <title id="pub-f1-title">Production architecture for publishing articles through MCP</title>
    <desc id="pub-f1-desc">An AI Agent calls a Spring Boot MCP server. The server writes and publishes the article to the database and returns a RustFS presigned upload URL. The AI Agent uploads the image directly to RustFS. Public readers load the published article from the database and the image from RustFS via a CDN or reverse proxy.</desc>
    <defs>
      <marker id="pub-f1-arrow" viewBox="0 0 5 5" refX="4.4" refY="2.5" markerWidth="5" markerHeight="5" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0 L5 2.5 L0 5 z" fill="var(--mono-ink)"/></marker>
      <marker id="pub-f1-arrow-muted" viewBox="0 0 5 5" refX="4.4" refY="2.5" markerWidth="5" markerHeight="5" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0 L5 2.5 L0 5 z" fill="var(--mono-l5)"/></marker>
    </defs>
    <text x="24" y="18" class="f" font-size="7.5" letter-spacing="1.2">ONE MCP ENDPOINT // ONE PRESIGNED URL // ONE PUBLIC SECTION</text>
    <text x="816" y="18" class="f" font-size="7.5" text-anchor="end" letter-spacing="1">RUNNING IN PRODUCTION</text>
    <line x1="24" y1="26" x2="816" y2="26" class="rule"/>
    <rect x="24" y="48" width="160" height="64" class="term"/>
    <text x="36" y="66" class="f" font-size="6.4" letter-spacing="0.7">PUBLISHING CLIENT</text>
    <text x="36" y="86" class="t" font-size="9.4" font-weight="800">AI AGENT</text>
    <text x="36" y="100" class="m" font-size="6.4">MCP client</text>
    <rect x="250" y="48" width="180" height="64" class="box"/>
    <image href="/images/mcp-publishing/icons/mcp.svg" x="387" y="55" width="15" height="15"/>
    <image href="/images/mcp-publishing/icons/springboot.svg" x="407" y="55" width="15" height="15"/>
    <text x="262" y="66" class="f" font-size="6.4" letter-spacing="0.7">CONTROL PLANE</text>
    <text x="262" y="86" class="t" font-size="9.4" font-weight="800">MCP SERVER</text>
    <text x="262" y="100" class="m" font-size="6.4">Spring Boot · auth · presign</text>
    <rect x="500" y="48" width="170" height="64" class="term"/>
    <text x="512" y="66" class="f" font-size="6.4" letter-spacing="0.7">CONTENT STORE</text>
    <text x="512" y="86" class="t" font-size="9.4" font-weight="800">DATABASE</text>
    <text x="512" y="100" class="m" font-size="6.4">article copy · publish state</text>
    <line x1="184" y1="80" x2="246" y2="80" class="arrow" marker-end="url(#pub-f1-arrow)"/>
    <text x="188" y="72" class="f" font-size="6">DRAFT / PUBLISH</text>
    <line x1="430" y1="80" x2="496" y2="80" class="arrow" marker-end="url(#pub-f1-arrow)"/>
    <text x="434" y="72" class="f" font-size="6">WRITE &amp; PUBLISH</text>
    <path d="M250 96 H220 V160 H140 V112" class="dash" marker-end="url(#pub-f1-arrow-muted)"/>
    <text x="144" y="154" class="f" font-size="6">PRESIGNED URL</text>
    <rect x="250" y="210" width="180" height="64" class="codebox"/>
    <image href="/images/mcp-publishing/icons/rustfs.svg" x="387" y="217" width="15" height="15"/>
    <image href="/images/mcp-publishing/icons/s3.svg" x="407" y="217" width="15" height="15"/>
    <text x="262" y="228" class="f" font-size="6.4" letter-spacing="0.7">OBJECT STORAGE</text>
    <text x="262" y="248" class="t" font-size="9.4" font-weight="800">RUSTFS</text>
    <text x="262" y="262" class="m" font-size="6.4">image binaries</text>
    <path d="M80 112 V242 H246" class="dash" fill="none" marker-end="url(#pub-f1-arrow-muted)"/>
    <text x="88" y="184" class="f" font-size="6">DIRECT PUT IMAGE</text>
    <rect x="500" y="210" width="170" height="64" class="box"/>
    <text x="512" y="228" class="f" font-size="6.4" letter-spacing="0.7">PUBLIC READ PATH</text>
    <text x="512" y="248" class="t" font-size="9.4" font-weight="800">SITE READERS</text>
    <text x="512" y="262" class="m" font-size="6.4">live article + image</text>
    <line x1="585" y1="112" x2="585" y2="206" class="arrow" marker-end="url(#pub-f1-arrow)"/>
    <text x="593" y="160" class="f" font-size="6">ARTICLE</text>
    <line x1="430" y1="242" x2="496" y2="242" class="arrow" marker-end="url(#pub-f1-arrow)"/>
    <text x="436" y="234" class="f" font-size="6">IMAGE</text>
    <text x="24" y="310" class="f" font-size="6.4" letter-spacing="0.5">MCP WRITES &amp; PUBLISHES ARTICLES AND MINTS UPLOAD URLS · IT NEVER PROXIES IMAGE BYTES</text>
    <text x="24" y="324" class="f" font-size="6.2">DATABASE = ARTICLE COPY &amp; STATE · RUSTFS = IMAGE BINARIES · PUBLIC PAGE READS BOTH</text>
  </svg>
  </div>
  <p class="mfig-fig-src">AI AGENT · MCP (SPRING BOOT) · DATABASE · RUSTFS (S3) · SITE READERS</p>
</figure>

## The four-step publishing flow

Everything starts with a dedicated key issued by an administrator. That key represents the AI Agent as a client—not a database password or storage secret—so its permissions can be narrowed to specific tools and revoked immediately if anything goes wrong.

1. **Request a single-object upload URL through MCP (when images are needed).** When an article includes a cover or inline visual, the AI Agent asks the MCP server for an upload slot and receives a short-lived presigned `PUT` URL bound to one object key.
2. **Upload the image bytes directly to RustFS.** The AI Agent issues a standard HTTP `PUT` straight to RustFS using that URL. Image payloads never pass through the MCP server, keeping application memory and bandwidth overhead low.
3. **Write and publish the article through MCP.** The AI Agent submits the title, body, image reference, and publish status to the MCP server. After validating the key and payload, the server persists the record in the database and marks it live.
4. **Serve the article and image together.** As soon as the article is published, the public latest-articles section queries the database for the text and loads the referenced image from RustFS via a reverse proxy or CDN.

Every stage still needs standard operational guardrails: expired URLs require requesting a fresh ticket, uploaded files that violate size limits or MIME verification are rejected and deleted, and unreferenced uploads are swept by a background cleanup job. Those are straightforward operational checks—far cleaner than handing out raw bucket credentials.

## The MCP request format

Over the wire, MCP speaks standard JSON-RPC 2.0. The tool names and fields below are simplified for clarity rather than exposing internal production schemas.

Assuming the MCP endpoint lives at `POST /mcp` with the scoped key in the `Authorization` header, requesting an image upload slot looks like this:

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

Instead of accepting base64 blobs inside JSON, the server returns a short-lived presigned `PUT` URL and target object path:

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

The AI Agent then performs a regular HTTP `PUT` with the matching `Content-Type` header. Once the image is in RustFS, a second MCP call writes and publishes the article with its image reference:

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

A successful publish response only needs a concise confirmation:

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

## Six design choices that mattered

Taking this from prototype to production came down to six practical constraints:

- **Scope the key tightly.** The publishing key only grants access to content operations and upload tickets—never cluster administration or unrelated APIs.
- **Sign one exact object path.** Bucket name, key prefix, and expiry are controlled exclusively by the server; the client cannot pick arbitrary destinations or extend the TTL.
- **Keep upload windows short.** A presigned URL is a bearer capability, so treat it like a temporary password and keep its lifetime brief.
- **Validate objects after upload.** A presigned `PUT` URL is not a complete security policy on its own; verify actual file size and content type before attaching it to an article, and delete anything that fails.
- **Separate public reads from private writes.** Readers always fetch published images read-only through a CDN or reverse proxy, while writes go exclusively through presigned URLs.
- **Keep direct publishing reversible.** Because the AI Agent can publish articles directly through MCP, the publishing key must be revocable, publish actions should stay auditable, and the browser admin editor remains available whenever a human wants to review, adjust, or unpublish an entry.

Together, those boundaries keep the codebase small enough to inspect and reason about end to end.

## What this changed

The noteworthy part of this build is not file uploading—it is the clean separation of responsibilities. The AI Agent receives a scoped publishing capability and a single-object upload ticket rather than raw database or storage credentials. The MCP server stays lean because it never proxies image bytes, RustFS handles durable object storage, and the public site renders a reliable reference from both stores.

In my deployment, that pattern runs on Spring Boot, a relational database, and RustFS, but it translates cleanly to any language, framework, or S3-compatible store. An AI Agent can now write, illustrate, and publish an article live without ever holding a bucket key—which is exactly the guarantee I wanted from the start.

## References

- [MCP specification](https://modelcontextprotocol.io/specification/2026-07-28) — JSON-RPC message structure and tool calls.
- [Spring AI MCP server](https://docs.spring.io/spring-ai/reference/api/mcp/mcp-server-boot-starter-docs.html) — official guide to hosting an MCP endpoint in Spring Boot.
- [RustFS: S3-compatible API](https://docs.rustfs.com/en/administration/protocols/s3) — SigV4, path-style addressing, and presigned GET/PUT URLs.
- [RustFS documentation](https://docs.rustfs.com/en/) — deployment, IAM, TLS, and operations.
- [Amazon S3 presigned URLs](https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-presigned-url.html) — capability model and security constraints.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://modelcontextprotocol.io/">Model Context Protocol</a> · <a href="https://docs.spring.io/spring-ai/reference/api/mcp/mcp-overview.html">Spring AI MCP Overview</a> · <a href="https://docs.rustfs.com/en/administration/protocols/s3">RustFS S3 API</a> · <a href="https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-presigned-url.html">Amazon S3 Presigned URLs</a> · Brand icons via <a href="https://iconify.design/">Iconify</a> (Simple Icons &amp; selfh.st/icons)</p>
