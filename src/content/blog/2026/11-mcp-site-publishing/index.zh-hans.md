---
title: "通过 MCP 发布文章"
description: "接案宣传网站的最新文章专区，现在已支持让 AI Agent 通过 MCP 起草、更新、配图并直接发布文章：一把受限密钥、一组短期有效的 RustFS 预签名上传 URL，以及存于数据库并即时公开的内容架构。"
pubDate: 2026-11-25T23:14:09+01:00
category: "AI"
tags: ["MCP", "Spring Boot", "RustFS", "S3", "架构"]
keywords: ["Model Context Protocol (MCP)", "Spring Boot", "RustFS", "S3 预签名 URL", "AI Agent 自动发布", "后端架构", "Agent 系统架构", "AI 工程师", "资深后端架构", "Production AI"]
featured: false
author: "Alex.Hsiao"
readTime: "8 分钟"
cardImage: "./cover.webp"
cardImageAlt: "Spring AI 的 MCP 客户端与服务器堆栈图，包含 session 与传输层"
---

# 通过 MCP 发布文章

## 系统现在如何运行

我的接案宣传网站上有一个「最新文章」专区，过去只能在浏览器后台手动撰写和发布。现在我给它补上了第二条发布路径：AI Agent 可以直接通过 [Model Context Protocol (MCP)](https://modelcontextprotocol.io/) 起草、更新、附加图片，甚至直接把文章发布上线。原本的浏览器管理后台依然保留，方便人工随时审阅、微调或下架；AI Agent 则是另一个地位对等、但权限边界收得更紧的发布客户端。

这正是这篇文章想记录下来的重点。底层实现是一个基于 [Spring Boot 与 Spring AI MCP](https://docs.spring.io/spring-ai/reference/api/mcp/mcp-server-boot-starter-docs.html) 打造的后端服务，负责提供 MCP 端点，搭配存放文章内容的数据库，以及用来托管图片的 [RustFS](https://docs.rustfs.com/en/) 对象存储。这里不会公开完整的工具清单或数据表定义，因为真正值得参考的不是 schema，而是「权限与数据流该如何切分」。

整条发布流程里，AI Agent 从头到尾都不会接触到数据库连接字符串，也不会拿到 RustFS 的访问密钥。它只持有一把专供内容操作与发布使用的受限密钥；需要配图时，再向服务器换取一个仅针对单个文件、短期有效的上传 URL。

<section class="mfig-lead">
  <div class="mfig-lead-head">
    <span class="card-tag">MCP 发布架构 // 00</span>
    <p class="mfig-lead-kicker">把发布权交给 AI 时，关键从来不是「它能不能写」，而是「它应该被允许碰哪些资源」。</p>
    <h3 class="mfig-lead-title">交给 AI Agent 的是发布能力，而不是存储桶密钥。</h3>
    <p class="mfig-lead-sub">MCP 专注处理文章内容与发布指令，S3 预签名 URL 只授权单个文件上传，图片文件本体直接写入 RustFS。</p>
  </div>
  <div class="mcp-stack-bar" aria-label="核心技术栈">
    <a class="mcp-stack-pill" href="https://modelcontextprotocol.io/" target="_blank" rel="noopener noreferrer"><img class="mcp-stack-ico" src="/images/mcp-publishing/icons/mcp.svg" alt="MCP 官方图标" width="15" height="15" /><span>MCP</span><span class="mcp-stack-role">协议</span></a>
    <a class="mcp-stack-pill" href="https://docs.spring.io/spring-ai/reference/api/mcp/mcp-server-boot-starter-docs.html" target="_blank" rel="noopener noreferrer"><img class="mcp-stack-ico" src="/images/mcp-publishing/icons/springboot.svg" alt="Spring Boot 官方图标" width="15" height="15" /><span>Spring Boot</span><span class="mcp-stack-role">MCP 服务器</span></a>
    <a class="mcp-stack-pill" href="https://docs.rustfs.com/en/" target="_blank" rel="noopener noreferrer"><img class="mcp-stack-ico" src="/images/mcp-publishing/icons/rustfs.svg" alt="RustFS 官方图标" width="15" height="15" /><span>RustFS</span><span class="mcp-stack-role">对象存储</span></a>
    <a class="mcp-stack-pill" href="https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-presigned-url.html" target="_blank" rel="noopener noreferrer"><img class="mcp-stack-ico" src="/images/mcp-publishing/icons/s3.svg" alt="Amazon S3 官方图标" width="15" height="15" /><span>S3 Presigned URL</span><span class="mcp-stack-role">直接上传</span></a>
  </div>
  <div class="mfig-lead-grid">
    <div class="mfig-card">
      <div class="mfig-icon"><img class="mfig-brand-ico" src="/images/mcp-publishing/icons/mcp.svg" alt="MCP 官方图标" width="22" height="22" /></div>
      <div class="mfig-tag">MCP // 授权密钥</div>
      <h4>最小权限的内容密钥</h4>
      <p>管理员向 AI Agent 签发专属密钥。MCP 服务器校验身份后，只放行文章起草、更新与发布等受控操作。</p>
      <div class="mfig-meta">身份验证 · 权限范围 · 随时撤销</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><img class="mfig-brand-ico" src="/images/mcp-publishing/icons/s3.svg" alt="Amazon S3 官方图标" width="22" height="22" /></div>
      <div class="mfig-tag">S3 // 预签名 URL</div>
      <h4>单个对象、短期上传窗口</h4>
      <p>服务器只针对单一目标对象签发短期有效的 PUT URL，AI Agent 拿到后即可直接把图片传到存储层。</p>
      <div class="mfig-meta">单个对象 · 10 分钟时效</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><img class="mfig-brand-ico" src="/images/mcp-publishing/icons/rustfs.svg" alt="RustFS 官方图标" width="22" height="22" /></div>
      <div class="mfig-tag">RUSTFS // 内容引用</div>
      <h4>文章存数据库，图片放 RustFS</h4>
      <p>文章正文与发布状态写入数据库，图片文件本体独立存放在 RustFS，公开页面再将两者组合呈现。</p>
      <div class="mfig-meta">数据库 · RUSTFS · 即时发布</div>
    </div>
  </div>
  <div class="mfig-lead-flow mfig-scroll">
  <svg class="mfig-svg" viewBox="0 0 840 128" role="img" aria-labelledby="pub-lead-title pub-lead-desc">
    <title id="pub-lead-title">MCP 文章发布流程一览</title>
    <desc id="pub-lead-desc">AI Agent 调用 MCP 服务器，通过密钥校验后获取单对象预签名上传 URL，直接将图片文件 PUT 到 RustFS，最后通过 MCP 写入引用并直接发布文章。</desc>
    <defs>
      <marker id="pub-lead-arrow" viewBox="0 0 5 5" refX="4.4" refY="2.5" markerWidth="5" markerHeight="5" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0 L5 2.5 L0 5 z" fill="var(--mono-ink)"/></marker>
    </defs>
    <text x="24" y="16" class="f" font-size="7.5" letter-spacing="1.2">完整发布链 // 六个步骤</text>
    <text x="816" y="16" class="f" font-size="7.5" text-anchor="end" letter-spacing="1">授权能力，而非交出凭证</text>
    <line x1="24" y1="24" x2="816" y2="24" class="rule"/>
    <rect x="24" y="38" width="118" height="50" class="term"/>
    <text x="38" y="58" class="f" font-size="6.2" letter-spacing="0.6">客户端</text>
    <text x="38" y="74" class="t" font-size="9.2" font-weight="800">AI AGENT</text>
    <line x1="142" y1="63" x2="160" y2="63" class="arrow" marker-end="url(#pub-lead-arrow)"/>
    <rect x="162" y="38" width="118" height="50" class="box"/>
    <image href="/images/mcp-publishing/icons/mcp.svg" x="259" y="45" width="13" height="13"/>
    <text x="176" y="58" class="f" font-size="6.2" letter-spacing="0.6">内容接口</text>
    <text x="176" y="74" class="t" font-size="9.2" font-weight="800">MCP</text>
    <line x1="280" y1="63" x2="298" y2="63" class="arrow" marker-end="url(#pub-lead-arrow)"/>
    <rect x="300" y="38" width="118" height="50" class="codebox"/>
    <text x="314" y="58" class="f" font-size="6.2" letter-spacing="0.6">权限校验</text>
    <text x="314" y="74" class="t" font-size="9.2" font-weight="800">密钥检查</text>
    <line x1="418" y1="63" x2="436" y2="63" class="arrow" marker-end="url(#pub-lead-arrow)"/>
    <rect x="438" y="38" width="118" height="50" class="term"/>
    <image href="/images/mcp-publishing/icons/s3.svg" x="535" y="45" width="13" height="13"/>
    <text x="452" y="58" class="f" font-size="6.2" letter-spacing="0.6">短效授权</text>
    <text x="452" y="74" class="t" font-size="9.2" font-weight="800">预签名 URL</text>
    <line x1="556" y1="63" x2="574" y2="63" class="arrow" marker-end="url(#pub-lead-arrow)"/>
    <rect x="576" y="38" width="118" height="50" class="box"/>
    <image href="/images/mcp-publishing/icons/rustfs.svg" x="673" y="45" width="13" height="13"/>
    <text x="590" y="58" class="f" font-size="6.2" letter-spacing="0.6">图片存储</text>
    <text x="590" y="74" class="t" font-size="9.2" font-weight="800">RUSTFS</text>
    <line x1="694" y1="63" x2="712" y2="63" class="arrow" marker-end="url(#pub-lead-arrow)"/>
    <rect x="714" y="38" width="118" height="50" class="term"/>
    <text x="728" y="58" class="f" font-size="6.2" letter-spacing="0.6">数据库</text>
    <text x="728" y="74" class="t" font-size="9.2" font-weight="800">文章发布</text>
    <text x="420" y="110" class="f" font-size="6.6" text-anchor="middle" letter-spacing="0.6">AI AGENT 全程不持有存储桶密钥 · 预签名 URL 是唯一的文件写入凭证</text>
    <text x="420" y="122" class="f" font-size="6.2" text-anchor="middle">从受限密钥开始，以发布后的文章与图片引用结束</text>
  </svg>
  </div>
  <p class="mfig-lead-note"><b>文章内容与图片文件本来就是两件事。</b>把这两条路径拆开，才能在不交出存储凭证的前提下，放心让 AI Agent 直接发布文章。</p>
</section>

<p class="mfig-bridge">接下来拆解实际上线的系统架构、四个核心步骤，以及让这套分离设计成立的 MCP 请求格式。</p>

<figure class="fig">
  <img src="/images/mcp-publishing/mcp-stack.avif" alt="Spring AI 的 MCP 堆栈图：MCP 客户端与服务器各自在传输层之上有 session 层，底部列出 stdio、SSE 等传输。" width="1600" height="909" loading="lazy" />
  <figcaption><b>官方架构图</b> — Spring AI 对 MCP 协议栈的绘制方式：客户端与服务器各自在传输层之上维护 session，通过传输层交换 JSON-RPC 消息。图下方以 stdio 与 SSE 为例，本站构建的 HTTP MCP 端点就位于同一个传输层。来源：<a href="https://docs.spring.io/spring-ai/reference/api/mcp/mcp-overview.html">Spring AI — MCP overview</a></figcaption>
</figure>

## 为什么选择 RustFS

[RustFS](https://docs.rustfs.com/en/) 是一套用 Rust 编写的分布式对象存储系统，完整支持 [S3 兼容 API](https://docs.rustfs.com/en/administration/protocols/s3) 与预签名 GET/PUT URL。我选择它，最核心的原因就是应用程序可以只签发一次性的上传地址，完全不必把存储桶凭证交给 AI Agent。

在这套发布系统里，[S3 预签名 URL](https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-presigned-url.html) 搭配 RustFS 带来三个最实际的好处：

- **预签名 URL 本身就是最小权限凭证。** 服务器可以把权限精准锁定在「单一对象路径」和「几分钟内的短暂窗口」，AI Agent 完全不需要知道 RustFS 的访问密钥。
- **图片文件本体直接进入存储层。** 应用服务器签完 URL 就退出数据传输路径，只需处理轻量的文章 JSON 与元数据，不必扛着几 MB 的二进制文件做中转代理。
- **公开读取与私有写入彻底隔离。** 上传目标维持私有存储桶，发布后的图片再通过反向代理或 CDN 对外提供只读访问，写入路径和读取路径各自独立，不需要共用权限。

实现上有个务必留意的细节：「S3 兼容」代表兼容标准接口，不代表每个边角行为都和 AWS S3 完全一致。RustFS 官方文档已经清楚列出支持的操作与差异项，上线前务必实测自己会调用的每一组 API；签发预签名 URL 时，也一定要使用客户端实际能连通的对外端点来计算签名，因为 scheme、host、port、region 与对象路径全都会参与 SigV4 签名运算。

## 实际上线的系统架构

实际跑在线上的系统架构刻意保持精简：AI Agent 调用 Spring Boot 提供的 MCP 服务器；MCP 服务器校验权限后，把文章内容和发布状态写入数据库，并在需要配图时返回一组 RustFS 预签名上传 URL；AI Agent 接着直接把图片文件本体 `PUT` 到 RustFS。文章发布后，公开页面从数据库读取文章、从 RustFS 加载图片，两者合并呈现给读者。

<figure class="mfig-fig">
  <figcaption>
    <span class="card-tag">系统架构 // 01</span>
    <h3 class="mfig-fig-title">文章指令走 MCP，图片文件直达 RustFS</h3>
    <p class="mfig-fig-sub">MCP 服务器不负责中转图片文件。它只校验 AI Agent 密钥、将文章写入并发布至数据库，以及签发单个对象的短期上传 URL。</p>
  </figcaption>
  <div class="mfig-scroll">
  <svg class="mfig-svg" viewBox="0 0 840 340" role="img" aria-labelledby="pub-f1-title pub-f1-desc">
    <title id="pub-f1-title">通过 MCP 直接发布文章的实际系统架构</title>
    <desc id="pub-f1-desc">AI Agent 调用 Spring Boot MCP 服务器。服务器将文章写入并发布至数据库，并返回 RustFS 预签名上传 URL。AI Agent 直接将图片上传到 RustFS。公开读者从数据库读取已发布文章，并通过 CDN 或反向代理从 RustFS 加载图片。</desc>
    <defs>
      <marker id="pub-f1-arrow" viewBox="0 0 5 5" refX="4.4" refY="2.5" markerWidth="5" markerHeight="5" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0 L5 2.5 L0 5 z" fill="var(--mono-ink)"/></marker>
      <marker id="pub-f1-arrow-muted" viewBox="0 0 5 5" refX="4.4" refY="2.5" markerWidth="5" markerHeight="5" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0 L5 2.5 L0 5 z" fill="var(--mono-l5)"/></marker>
    </defs>
    <text x="24" y="18" class="f" font-size="7.5" letter-spacing="1.2">一个 MCP 端点 // 一个预签名 URL // 一个公开文章专区</text>
    <text x="816" y="18" class="f" font-size="7.5" text-anchor="end" letter-spacing="1">线上实际运行</text>
    <line x1="24" y1="26" x2="816" y2="26" class="rule"/>
    <rect x="24" y="48" width="160" height="64" class="term"/>
    <text x="36" y="66" class="f" font-size="6.4" letter-spacing="0.7">发布客户端</text>
    <text x="36" y="86" class="t" font-size="9.4" font-weight="800">AI AGENT</text>
    <text x="36" y="100" class="m" font-size="6.4">MCP 客户端</text>
    <rect x="250" y="48" width="180" height="64" class="box"/>
    <image href="/images/mcp-publishing/icons/mcp.svg" x="387" y="55" width="15" height="15"/>
    <image href="/images/mcp-publishing/icons/springboot.svg" x="407" y="55" width="15" height="15"/>
    <text x="262" y="66" class="f" font-size="6.4" letter-spacing="0.7">内容控制面</text>
    <text x="262" y="86" class="t" font-size="9.4" font-weight="800">MCP 服务器</text>
    <text x="262" y="100" class="m" font-size="6.4">Spring Boot · 校验 · 签发 URL</text>
    <rect x="500" y="48" width="170" height="64" class="term"/>
    <text x="512" y="66" class="f" font-size="6.4" letter-spacing="0.7">内容数据库</text>
    <text x="512" y="86" class="t" font-size="9.4" font-weight="800">数据库</text>
    <text x="512" y="100" class="m" font-size="6.4">文章正文 · 发布状态</text>
    <line x1="184" y1="80" x2="246" y2="80" class="arrow" marker-end="url(#pub-f1-arrow)"/>
    <text x="189" y="72" class="f" font-size="6">撰写 / 发布</text>
    <line x1="430" y1="80" x2="496" y2="80" class="arrow" marker-end="url(#pub-f1-arrow)"/>
    <text x="436" y="72" class="f" font-size="6">写入并发布</text>
    <path d="M250 96 H220 V160 H140 V112" class="dash" marker-end="url(#pub-f1-arrow-muted)"/>
    <text x="144" y="154" class="f" font-size="6">返回预签名 URL</text>
    <rect x="250" y="210" width="180" height="64" class="codebox"/>
    <image href="/images/mcp-publishing/icons/rustfs.svg" x="387" y="217" width="15" height="15"/>
    <image href="/images/mcp-publishing/icons/s3.svg" x="407" y="217" width="15" height="15"/>
    <text x="262" y="228" class="f" font-size="6.4" letter-spacing="0.7">对象存储</text>
    <text x="262" y="248" class="t" font-size="9.4" font-weight="800">RUSTFS</text>
    <text x="262" y="262" class="m" font-size="6.4">图片文件本体</text>
    <path d="M80 112 V242 H246" class="dash" fill="none" marker-end="url(#pub-f1-arrow-muted)"/>
    <text x="88" y="184" class="f" font-size="6">直接 PUT 图片</text>
    <rect x="500" y="210" width="170" height="64" class="box"/>
    <text x="512" y="228" class="f" font-size="6.4" letter-spacing="0.7">公开读取路径</text>
    <text x="512" y="248" class="t" font-size="9.4" font-weight="800">网站读者</text>
    <text x="512" y="262" class="m" font-size="6.4">已发布文章 + 图片</text>
    <line x1="585" y1="112" x2="585" y2="206" class="arrow" marker-end="url(#pub-f1-arrow)"/>
    <text x="593" y="160" class="f" font-size="6">读取文章</text>
    <line x1="430" y1="242" x2="496" y2="242" class="arrow" marker-end="url(#pub-f1-arrow)"/>
    <text x="436" y="234" class="f" font-size="6">加载图片</text>
    <text x="24" y="310" class="f" font-size="6.4" letter-spacing="0.5">MCP 负责写入、发布文章并签发上传 URL · 永远不中转图片文件本体</text>
    <text x="24" y="324" class="f" font-size="6.2">数据库 = 文章内容与状态 · RUSTFS = 图片文件 · 公开页面同步读取两者</text>
  </svg>
  </div>
  <p class="mfig-fig-src">AI AGENT · MCP (SPRING BOOT) · 数据库 · RUSTFS (S3) · 网站读者</p>
</figure>

## 完整发布流程的四个步骤

整个发布流程可以拆成四个步骤，起点是管理员预先签发的一把密钥。

管理员会先配发一把专属密钥给 AI Agent。这把密钥代表的是发布客户端身份，而不是数据库密码或存储桶密钥；服务器可以限制它能调用哪些工具，出状况时也能立刻撤销。

1. **通过 MCP 获取图片上传 URL（若文章需要配图）。** 当文章需要封面或正文图片时，AI Agent 先调用 MCP 服务器申请上传位置，服务器只返回针对单个对象、短时间有效的预签名 `PUT` URL。
2. **将图片文件本体直接上传至 RustFS。** AI Agent 拿到 URL 后，直接发送 HTTP `PUT` 把图片传进 RustFS。整个过程不经过 MCP 服务器，不会消耗应用服务器的带宽和内存。
3. **通过 MCP 写入并直接发布文章。** AI Agent 调用 MCP 工具提交标题、正文、图片引用和发布状态，服务器校验密钥与内容字段后，直接写入数据库并将文章标记为已发布。
4. **文章与图片在网站上同步公开。** 文章发布完成的当下，接案网站的最新文章专区就会从数据库读取这篇文章，并通过反向代理或 CDN 从 RustFS 加载对应图片，即时呈现给访客。

当然，实务上每一步都可能失败：预签名 URL 过期就重新申请；实际上传的文件与声明的 MIME 类型或大小上限不符就直接拒绝并删除；上传后最终没有被任何文章引用的孤儿文件，交给定时任务定期清理。这些都是正常的运维细节，却远比「直接交出存储桶密钥」安全得多。

## MCP 请求格式示例

MCP 的请求与响应结构相当直观，底层走标准 JSON-RPC 2.0。以下示例中的工具名称与字段为了便于说明做了简化，实际服务内部的命名细节就不额外公开。

假设 MCP 端点位于 `POST /mcp`，授权密钥放在 `Authorization` 请求头里。当 AI Agent 要申请图片上传位置时，请求长这样：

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

服务器校验密钥后，不会要求 AI Agent 把文件塞进 JSON，而是直接返回一组短期有效的预签名 `PUT` URL 与对象引用路径：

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

AI Agent 接着带着相同的 `Content-Type`，把图片文件本体直接 `PUT` 到该地址。上传完成后，再调用一次 MCP 工具，就能把文章连同图片引用直接发布到网站上：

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

成功写入并公开后，响应只需要简短明确的确认信息即可：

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

## 实现中最关键的六个设计取舍

实际把这套系统做到线上稳定运行，真正决定安全性与维护成本的，是这六个设计取舍：

- **密钥严格限定权限范围。** 内容发布密钥只能操作文章和申请上传票据，绝对不能管理存储集群或其他系统资源。
- **每次只签发单一对象路径。** 存储桶名称、对象前缀与有效期限全部由服务器决定，客户端不能自行指定路径或延长有效期。
- **把上传窗口压到最短。** 预签名 URL 本质上就是持有即有效（bearer）的写入凭证，必须当作临时密码看待，有效期越短越好。
- **上传完成后仍要二次校验。** 预签名 `PUT` URL 不等于完整的文件安全策略；服务器在绑定文章前仍需检查文件大小与实际内容类型，不符规则就删除。
- **公开读取与私有写入分道扬镳。** 公开页面一律通过 CDN 或反向代理只读加载图片，私有写入则限定走预签名 URL，避免权限混用。
- **把直接发布的风险关在密钥与后台边界里。** 既然允许 AI Agent 直接通过 MCP 发布文章，就更要确保这把密钥能随时撤销、每次发布留有记录，同时保留浏览器管理后台，方便人工随时审阅、微调或一键下架。

正是这几个收敛的边界，让整套实现维持足够精简，出问题时一眼就能追查原因。

## 这套架构带来的改变

这套设计最有意思的地方，并不是「把图片传上云端」，而是清楚地把职责拆开：AI Agent 拿到的是受控的内容发布能力与单个对象的短期上传地址，而不是背后的数据库密码或存储桶凭证；MCP 服务器因为不中转大文件，体积和负载都能保持得很轻巧；RustFS 专心处理它最擅长的对象存储，公开页面则稳定地组合文章内容与图片引用。

这组架构在我的网站上是以 Spring Boot、关系型数据库与 RustFS 落地，但就算换成其他语言、框架或 S3 兼容服务，这套权限与数据流的分离模式依然完全适用。AI Agent 现在可以在不持有任何存储桶密钥的情况下，顺畅地完成撰写、配图到正式发布的全流程——这正是我一开始就想建立的系统特性。

## 参考资料

- [MCP 规范文档](https://modelcontextprotocol.io/specification/2026-07-28) — JSON-RPC 消息格式与工具调用规范。
- [Spring AI MCP Server 文档](https://docs.spring.io/spring-ai/reference/api/mcp/mcp-server-boot-starter-docs.html) — 在 Spring Boot 中构建 MCP 端点的官方指南。
- [RustFS：S3 兼容 API](https://docs.rustfs.com/en/administration/protocols/s3) — SigV4、path-style 寻址与预签名 GET/PUT URL 说明。
- [RustFS 官方文档](https://docs.rustfs.com/en/) — 安装部署、IAM、TLS 与运维指南。
- [Amazon S3 预签名 URL 文档](https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-presigned-url.html) — 预签名能力模型与安全限制。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://modelcontextprotocol.io/">Model Context Protocol</a> · <a href="https://docs.spring.io/spring-ai/reference/api/mcp/mcp-overview.html">Spring AI MCP Overview</a> · <a href="https://docs.rustfs.com/en/administration/protocols/s3">RustFS S3 API</a> · <a href="https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-presigned-url.html">Amazon S3 Presigned URLs</a> · 品牌矢量图标来源：<a href="https://iconify.design/">Iconify</a>（Simple Icons &amp; selfh.st/icons）</p>
