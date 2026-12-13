---
title: "MCP 对文件上传与下载的探索：看懂 io.modelcontextprotocol/files 如何在不撑爆 LLM 上下文的情况下搬运大文件"
description: "通俗易懂且协议级详尽的 MCP 官方文件传输扩展（io.modelcontextprotocol/files）深度解析：涵盖 x-mcp-file、无状态 MRTR 重试、直连 HTTPS 传输、credentials omit/include 凭证隔离与五道安全防线，内置两个交互式 HTML/CSS/JS 实验室。"
pubDate: 2026-11-30T04:07:10+01:00
category: "AI"
tags: ["MCP", "AI Agents", "Protocol", "Security", "HTTP", "JSON-RPC"]
keywords: ["Model Context Protocol (MCP)", "io.modelcontextprotocol/files", "x-mcp-file", "MRTR", "MCP 文件传输", "HTTPS 直连传输", "Agent 系统架构", "安全工程", "AI 工程师", "系统设计"]
featured: false
author: "Alex.Hsiao"
readTime: "13 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "Model Context Protocol 官方博客文章封面：Den Delimarsky 与 Wil St. Charles 发表于 2026 年 11 月 10 日的 Exploring File Uploads and Downloads in MCP"
---

# MCP 对文件上传与下载的探索：看懂 io.modelcontextprotocol/files 如何在不撑爆 LLM 上下文的情况下搬运大文件

如果你曾尝试让 AI Agent 通过 **Model Context Protocol (MCP)** 把一份 40 MB 的 PDF 存进云存储、把 200 MB 的 CSV 拉进代码沙盒分析，或者把一整包 HTML 演示文稿 ZIP 上传到远程服务，你一定会撞上一个尴尬的现实：**在 AI Agent 协议里传文件，跟在网页表单里加一个 `<input type="file">` 完全是两码事。**

用一个生活化的类比就能秒懂：想象你正通过一台小小的语音对讲机（**LLM 上下文窗口与 JSON-RPC 控制通道**）和酒店礼宾员（**AI 模型**）沟通，想把一只 40 公斤的大行李箱（**PDF 或 CSV 文件**）存进地下保险库。最朴素的做法——把文件转成 Base64 硬塞进模型或 JSON-RPC——就像你对着对讲机，把行李箱里每一个字节的编码逐字念出来（Base64 还会额外膨胀 **+33.3%**！），好不容易念完 40 MB，对面才回你一句：*“不好意思，这个目录是只读的。”*

2026 年 11 月 10 日，MCP 首席维护者 **Den Delimarsky** 与 Google 的 **Wil St. Charles** 代表 **MCP File Uploads Working Group（文件上传工作组）** 发表官方长文，正式公开实验性扩展 **`io.modelcontextprotocol/files`**。MCP 的解法不是把行李箱硬塞进对讲机，而是发给你一张**“行李托运牌＋登机牌”**：模型只看得见文件句柄，Host 先发送仅两百多字节的行李标签（元数据）供服务器预检权限与配额，通过后再由客户端把原始二进制文件**直接通过 HTTPS 写入对象存储**——全程绕过 JSON-RPC，也彻底隔离在 LLM 上下文之外。

<div class="mfu-tldr">
  <span class="mfu-tldr-kicker">30 秒速读 // IO.MODELCONTEXTPROTOCOL/FILES</span>
  <h3 class="mfu-tldr-title">一段话掌握核心设计</h3>
  <p>面向 MCP 协议版本 <strong><code>2026-07-28</code> 及以上</strong>（基于 <strong>SEP-2356</strong> 与 <strong>SEP-2631</strong>，目标在 2026 年底前稳定），<code>io.modelcontextprotocol/files</code> 将文件传输拆分为<strong>控制面（Control Plane）</strong>（JSON-RPC 元数据、<code>x-mcp-file</code> 标注、<code>upload_required</code>、防篡改 <code>requestState</code> 与 <code>_meta.downloads</code>）和<strong>数据面（Data Plane）</strong>（直连 HTTPS <code>PUT</code>/<code>POST</code>/<code>GET</code> 原始二进制流）。小于 <code>maxInlineBytes</code> 的小文件仍可走单次 Base64 内嵌，大文件则走带外直传——对 LLM 是 <strong>0 个文件 Token</strong>，对无状态 MCP 服务器则是 <strong>0 MB 内存缓冲</strong>。</p>
</div>

<p class="mfig-source-note"><span class="mfig-source-label">原始出处</span> <a href="https://blog.modelcontextprotocol.io/posts/exploring-file-uploads-and-downloads-in-mcp/">MCP 官方博客原文（2026/11/10）</a> · <a href="https://github.com/modelcontextprotocol/experimental-ext-file-uploads/blob/main/specification/draft/file-uploads.md">扩展草案规范（file-uploads.md）</a> · <a href="https://github.com/modelcontextprotocol/experimental-ext-file-uploads">官方实验性扩展 GitHub 仓库</a> · <a href="https://modelcontextprotocol.io/community/working-groups/file-uploads">File Uploads Working Group</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr">MCP 多轮次请求规范（MRTR）</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2356">SEP-2356</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2631">SEP-2631</a></p>

在深入协议报文与安全防线之前，先动手体验下方的 **交互实验室 01**。切换官方博客与草案中的真实案例（从 `0 B` 空文件、`200 KiB` 内嵌 CSV，到 `41.2 MB` 的 `Q3 report.pdf` 与 `200 MiB` 的 `q3-orders.csv`），调节服务器的 `maxInlineBytes` 与 `x-mcp-file.maxSize`，直观观察路由决策、传输体积膨胀、LLM 上下文压力和服务器内存开销的变化。

<section class="mfu-lab" data-mfu-sim data-lang="zh-hans" aria-labelledby="mfu-lab1-title">
  <div class="mfu-lab-head">
    <div>
      <span class="mfu-lab-kicker">LIVE INTERACTIVE LAB // 01 · 传输策略与载荷开销模拟器</span>
      <h3 class="mfu-lab-title" id="mfu-lab1-title">内嵌 Base64 vs. 带外直传 HTTPS：MCP 会走哪条路？</h3>
      <p class="mfu-lab-sub">严格依照 <code>io.modelcontextprotocol/files</code> 草案路由规则建模（<code>maxInlineBytes</code>、<code>x-mcp-file.maxSize</code> 与 <code>size === 0</code> 边界）。</p>
    </div>
    <span class="mfu-lab-badge">交互实验 · HTML/CSS/JS</span>
  </div>
  <span class="mfu-section-label">1. 选择真实文件场景（源自官方博客与草案示例）</span>
  <div class="mfu-chip-row" role="group" aria-label="选择预设文件">
    <button type="button" class="mfu-chip" data-mfu-preset="empty" aria-pressed="false">空文件标记 (0 B)</button>
    <button type="button" class="mfu-chip" data-mfu-preset="receipt" aria-pressed="false">发票 JSON (48 KiB)</button>
    <button type="button" class="mfu-chip" data-mfu-preset="csv200k" aria-pressed="false">草案小文件 CSV (200 KiB)</button>
    <button type="button" class="mfu-chip" data-mfu-preset="pdf40m" aria-pressed="true">官方示例 Q3 PDF (39.3 MiB)</button>
    <button type="button" class="mfu-chip" data-mfu-preset="csv200m" aria-pressed="false">官方示例订单 CSV (200 MiB)</button>
  </div>
  <div class="mfu-controls-grid">
    <div>
      <div class="mfu-slider-head">
        <span class="mfu-section-label">2. 自定义原始文件大小</span>
        <span class="mfu-slider-val" data-mfu-size-val>39.3 MiB</span>
      </div>
      <input type="range" class="mfu-range" data-mfu-size min="0" max="9" step="1" value="5" aria-label="文件大小" />
      <div class="mfu-range-ticks"><span>0 B</span><span>48K</span><span>200K</span><span>1M</span><span>5M</span><span>39M</span><span>100M</span><span>150M</span><span>200M</span><span>250M</span></div>
    </div>
    <div>
      <div class="mfu-policy-group">
        <span class="mfu-section-label">3. 服务器 maxInlineBytes 上限</span>
        <div class="mfu-chip-row" role="group" aria-label="服务器内嵌上限">
          <button type="button" class="mfu-chip" data-mfu-inline="0" aria-pressed="false">0 B (仅带外)</button>
          <button type="button" class="mfu-chip" data-mfu-inline="1048576" aria-pressed="true">1 MiB (草案例)</button>
          <button type="button" class="mfu-chip" data-mfu-inline="5242880" aria-pressed="false">5 MiB</button>
        </div>
      </div>
      <div class="mfu-policy-group">
        <span class="mfu-section-label">4. 工具单文件 x-mcp-file.maxSize</span>
        <div class="mfu-chip-row" role="group" aria-label="工具单文件上限">
          <button type="button" class="mfu-chip" data-mfu-max="10485760" aria-pressed="false">10 MiB</button>
          <button type="button" class="mfu-chip" data-mfu-max="157286400" aria-pressed="true">150 MiB (博客)</button>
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
      <span class="mfu-metric-k">实际在线传输量</span>
      <span class="mfu-metric-v" data-mfu-out="wire">—</span>
      <p class="mfu-metric-note" data-mfu-out="wire-note">—</p>
    </div>
    <div class="mfu-metric">
      <span class="mfu-metric-k">LLM 上下文影响</span>
      <span class="mfu-metric-v" data-mfu-out="ctx">—</span>
      <p class="mfu-metric-note" data-mfu-out="ctx-note">—</p>
    </div>
    <div class="mfu-metric">
      <span class="mfu-metric-k">MCP 服务器内存</span>
      <span class="mfu-metric-v" data-mfu-out="mem">—</span>
      <p class="mfu-metric-note" data-mfu-out="mem-note">—</p>
    </div>
  </div>
  <div class="mfu-bars-box">
    <span class="mfu-section-label">同一文件在不同通道下的传输体积对比</span>
    <div data-mfu-bars></div>
  </div>
  <div class="mfu-pill-strip" data-mfu-pills aria-label="协议特性标签"></div>
  <p class="mfu-analogy" data-mfu-verdict></p>
  <div class="mfu-lab-foot">
    <span>LAB 01 · 按 IO.MODELCONTEXTPROTOCOL/FILES 草案逻辑实时计算</span>
    <span>BASE64 膨胀率 = +33.3% · 带外控制面元数据 ≈ 220 BYTES</span>
  </div>
</section>

---

## 1. 为什么在 MCP 里传文件，比普通网页上传棘手得多？

MCP 诞生前两年主打“让模型轻量调用工具”，用 JSON 传递小参数绰绰有余。但随着 Agent 自主能力跃升，开发者反复遇到三个高频场景：

1. **把对话中的大文件存进云存储**（例如将 `41.2 MB` 的季度报告 PDF 归档到指定文件夹）。
2. **把超大数据集拉进代码沙盒**（例如导出 `200 MB` 的 CSV，让 Agent 写 Python 脚本分析，而不是硬塞进 Prompt）。
3. **把多资源文件包上传到第三方远程服务**（例如整份演示文稿或含静态资源的 HTML ZIP 压缩包）。

这三个场景有一个共同特征：**模型需要了解文件的“语义与结果”，但绝不应该亲自读取或输出原始字节。** 之所以不能简单加一个 `base64` 字段或 `mcp/upload` 方法，背后有四道硬性协议约束：

- **Base64 膨胀与 Token 灾难：** 二进制转成 RFC 4648 Base64 体积立涨 **+33.3%**，迫使 MCP 服务器在内存中缓冲并解析动辄数十 MB 的 JSON 字符串；如果不慎进入 LLM 上下文，`41.2 MB` 的 Base64 约合 **1,570 万个 Token**，直接超出 200K 上下文窗口 **78 倍**。
- **权限或配额失败导致的带宽浪费：** 如果先把 40 MB 流式传给服务器才执行工具，传完才发现“目标目录只读”或“空间已满”，时间与带宽全打水漂。
- **无状态的远程 MCP 核心（`2026-07-28`）：** 新版 MCP 核心刻意转向**无状态（Stateless）**设计，以便在负载均衡器和 Serverless 平台自由水平扩缩容。若上传流程要求“第二次请求必须命中同一台持有内存 session 的服务器进程”，云原生部署就会直接崩溃。
- **三方信任与凭证隔离：** 在远程 MCP 场景下，**Host/客户端**持有用户的 MCP OAuth/Bearer 令牌，而文件真正写入的目标往往是外部对象存储（S3、GCS、Azure Blob）。绝不能把 MCP 令牌发给第三方存储 URL，也绝不能让模型看到预签名 URL 或任意挑选本地路径，否则立刻成为提示词注入的数据外泄通道。

为此，工作组给出了清晰的架构切分——**彻底分离控制面（Control Plane）与数据面（Data Plane）**：

<figure class="mfig-fig">
  <figcaption>
    <div class="mfig-tag">FIG 01 // 协议架构设计</div>
    <div class="mfig-fig-title">io.modelcontextprotocol/files 的控制面与数据面分离架构</div>
    <p class="mfig-fig-sub">约 220 B 的 JSON-RPC 元数据负责权限预检、签发预签名目标与无状态重试；原始二进制字节则通过 HTTPS 直接在客户端与存储服务间传输，彻底绕过 LLM 与 MCP 服务器。</p>
  </figcaption>
  <div class="mfig-scroll">
    <svg class="mfig-svg" viewBox="0 0 760 364" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="MCP io.modelcontextprotocol/files 控制面与数据面分离架构图">
      <rect x="1" y="1" width="758" height="362" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.7" />
      <text x="24" y="28" font-size="9.5" font-weight="600" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, Noto Sans SC, sans-serif">控制面（JSON-RPC · 约 220 B 元数据）  VS.  数据面（直连 HTTPS 原始二进制）</text>
      <line x1="24" y1="40" x2="736" y2="40" stroke="#DEDDD6" stroke-width="0.7" />
      <text x="24" y="58" font-size="8.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, Noto Sans SC, sans-serif">A · 控制面 — 零文件字节 · 预签名 URL 绝不进入 LLM 上下文</text>
      <rect x="24" y="68" width="144" height="102" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.8" />
      <text x="36" y="88" font-size="9" font-weight="600" fill="#65645E" font-family="JetBrains Mono, Noto Sans SC, sans-serif">01 · 模型 (LLM)</text>
      <text x="36" y="109" font-size="12" font-weight="700" fill="#1C1C1A" font-family="Noto Sans SC, sans-serif">调用工具</text>
      <text x="36" y="128" font-size="10" fill="#4A4944" font-family="Noto Sans SC, sans-serif">只见文件句柄</text>
      <text x="36" y="144" font-size="10" fill="#4A4944" font-family="Noto Sans SC, sans-serif">0 文件内容 / 0 网址</text>
      <text x="36" y="161" font-size="8.5" font-weight="600" fill="#65645E" font-family="JetBrains Mono, Noto Sans SC, sans-serif">仅消耗 ~18 tok 摘要</text>
      <line x1="168" y1="108" x2="198" y2="108" stroke="#1C1C1A" stroke-width="1.0" />
      <polygon points="198,104 205,108 198,112" fill="#1C1C1A" />
      <line x1="205" y1="134" x2="175" y2="134" stroke="#8F8E88" stroke-width="0.9" stroke-dasharray="3 2" />
      <polygon points="175,130 168,134 175,138" fill="#8F8E88" />
      <rect x="205" y="68" width="178" height="102" fill="#1C1C1A" />
      <text x="218" y="88" font-size="9" font-weight="600" fill="#8F8E88" font-family="JetBrains Mono, Noto Sans SC, sans-serif">02 · HOST 与客户端</text>
      <text x="218" y="109" font-size="12" font-weight="700" fill="#F0EFEB" font-family="Noto Sans SC, sans-serif">信任闸门与搬运工</text>
      <text x="218" y="128" font-size="10" fill="#DCDAD2" font-family="Noto Sans SC, sans-serif">先经用户 / 策略审批</text>
      <text x="218" y="144" font-size="10" fill="#DCDAD2" font-family="Noto Sans SC, sans-serif">剥离 _meta 与目标网址</text>
      <text x="218" y="161" font-size="8.5" font-weight="600" fill="#B3B0A4" font-family="JetBrains Mono, Noto Sans SC, sans-serif">执行目标安检与凭证隔离</text>
      <line x1="383" y1="98" x2="481" y2="98" stroke="#1C1C1A" stroke-width="1.0" />
      <polygon points="481,94 488,98 481,102" fill="#1C1C1A" />
      <text x="435" y="90" text-anchor="middle" font-size="8.5" font-weight="600" fill="#1C1C1A" font-family="JetBrains Mono, Noto Sans SC, sans-serif">元数据 / 重试</text>
      <line x1="488" y1="136" x2="390" y2="136" stroke="#4A4944" stroke-width="0.9" stroke-dasharray="3 2" />
      <polygon points="390,132 383,136 390,140" fill="#4A4944" />
      <text x="435" y="151" text-anchor="middle" font-size="8.5" font-weight="600" fill="#4A4944" font-family="JetBrains Mono, monospace">upload_required</text>
      <text x="435" y="163" text-anchor="middle" font-size="8" fill="#65645E" font-family="JetBrains Mono, monospace">+ requestState</text>
      <rect x="488" y="68" width="248" height="102" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="0.9" />
      <text x="502" y="88" font-size="9" font-weight="700" fill="#1C1C1A" font-family="JetBrains Mono, Noto Sans SC, sans-serif">03 · 无状态 MCP 服务器</text>
      <text x="502" y="109" font-size="12" font-weight="700" fill="#1C1C1A" font-family="Noto Sans SC, sans-serif">预检、签发与核验</text>
      <text x="502" y="128" font-size="10" fill="#4A4944" font-family="Noto Sans SC, sans-serif">1. 先查权限与配额，快速失败</text>
      <text x="502" y="144" font-size="10" fill="#4A4944" font-family="Noto Sans SC, sans-serif">2. 凭 requestState 支持无状态 MRTR</text>
      <text x="502" y="161" font-size="8.5" font-weight="600" fill="#65645E" font-family="JetBrains Mono, Noto Sans SC, sans-serif">0 MB 缓冲 · 任意节点均可承接重试</text>
      <line x1="24" y1="194" x2="736" y2="194" stroke="#C6C5BF" stroke-width="0.8" stroke-dasharray="4 3" />
      <line x1="236" y1="170" x2="236" y2="219" stroke="#1C1C1A" stroke-width="0.9" stroke-dasharray="3 2" />
      <polygon points="232,219 236,226 240,219" fill="#1C1C1A" />
      <rect x="24" y="184" width="204" height="20" fill="#F0EFEB" />
      <text x="24" y="198" font-size="8.5" font-weight="700" letter-spacing="0.05em" fill="#1C1C1A" font-family="JetBrains Mono, Noto Sans SC, sans-serif">B · 数据面（直连 HTTPS）</text>
      <text x="252" y="213" font-size="8.5" font-weight="600" letter-spacing="0.05em" fill="#65645E" font-family="JetBrains Mono, Noto Sans SC, sans-serif">原始二进制流 · 0% Base64 膨胀 · 绕过模型与服务器</text>
      <rect x="24" y="226" width="244" height="90" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="0.8" />
      <text x="38" y="246" font-size="9" font-weight="700" fill="#1C1C1A" font-family="JetBrains Mono, Noto Sans SC, sans-serif">本地文件 / 代码沙盒</text>
      <text x="38" y="266" font-size="11.5" font-weight="700" fill="#1C1C1A" font-family="Noto Sans SC, sans-serif">原始二进制流</text>
      <text x="38" y="284" font-size="10" fill="#4A4944" font-family="Noto Sans SC, sans-serif">上传：HTTPS PUT 或 POST 表单</text>
      <text x="38" y="300" font-size="10" fill="#4A4944" font-family="Noto Sans SC, sans-serif">下载：GET 200 / 206 ＋ SHA-256 校验</text>
      <line x1="268" y1="258" x2="481" y2="258" stroke="#1C1C1A" stroke-width="1.3" />
      <polygon points="481,254 488,258 481,262" fill="#1C1C1A" />
      <text x="378" y="249" text-anchor="middle" font-size="9" font-weight="700" fill="#1C1C1A" font-family="JetBrains Mono, Noto Sans SC, sans-serif">上传：PUT / POST 原文件</text>
      <line x1="488" y1="286" x2="275" y2="286" stroke="#4A4944" stroke-width="1.1" />
      <polygon points="275,282 268,286 275,290" fill="#4A4944" />
      <text x="378" y="302" text-anchor="middle" font-size="9" font-weight="600" fill="#4A4944" font-family="JetBrains Mono, Noto Sans SC, sans-serif">下载：GET 200 / 206</text>
      <rect x="488" y="226" width="248" height="90" fill="#1C1C1A" />
      <text x="502" y="246" font-size="9" font-weight="600" fill="#8F8E88" font-family="JetBrains Mono, Noto Sans SC, sans-serif">04 · 对象存储 / 目标端点</text>
      <text x="502" y="266" font-size="11.5" font-weight="700" fill="#F0EFEB" font-family="Noto Sans SC, sans-serif">暂存区 → 确认 → 正式提交</text>
      <text x="502" y="284" font-size="10" fill="#DCDAD2" font-family="Noto Sans SC, sans-serif">S3 / GCS / 企业网关存储</text>
      <text x="502" y="300" font-size="10" fill="#B3B0A4" font-family="Noto Sans SC, sans-serif">未重试确认则按生命周期自动清理</text>
      <line x1="612" y1="170" x2="612" y2="219" stroke="#1C1C1A" stroke-width="0.9" stroke-dasharray="3 2" />
      <polygon points="608,219 612,226 616,219" fill="#1C1C1A" />
      <rect x="618" y="184" width="114" height="20" fill="#F0EFEB" />
      <text x="622" y="198" font-size="8.5" font-weight="700" fill="#1C1C1A" font-family="JetBrains Mono, Noto Sans SC, sans-serif">HEAD 核验与提交</text>
      <line x1="24" y1="334" x2="736" y2="334" stroke="#DEDDD6" stroke-width="0.7" />
      <text x="24" y="350" font-size="8.5" font-weight="600" letter-spacing="0.05em" fill="#65645E" font-family="JetBrains Mono, Noto Sans SC, sans-serif">FIG 01 · IO.MODELCONTEXTPROTOCOL/FILES · MCP 2026-07-28+ · 无状态 MRTR 带外传输架构</text>
    </svg>
  </div>
  <div class="mfig-fig-src">MONO EDITORIAL DIAGRAM · 来源：MODEL CONTEXT PROTOCOL BLOG 与 FILE-UPLOADS 草案规范</div>
</figure>

---

## 2. 能力协商与 `x-mcp-file` 参数标注

与其他 MCP 扩展一致，`io.modelcontextprotocol/files` 属于**可选扩展（Optional）**，当前作用于 **Tools**（基础协议中的 Resources 行为保持不变）。双方通过显式声明能力来保证向后兼容：

- **服务器声明（`server/discover`）：** 服务器在 `capabilities.extensions` 中声明 `"io.modelcontextprotocol/files"`，支持带外上传则填写 `"upload": {}`，支持小文件内嵌 Base64 则填写 `"maxInlineBytes"`（例如 `1048576` 即 1 MiB，限定**单次请求所有内嵌文件解码后的总字节数**；为 `0` 或缺省表示仅支持带外传输）。
- **客户端声明（每次请求的 `_meta`）：** 由于 MCP `2026-07-28` 为无状态架构，客户端必须在**每个可能用到该扩展的请求**（包括 `tools/list` 及同一逻辑调用的每次重试）的 `io.modelcontextprotocol/clientCapabilities` 元数据中声明 `{ "upload": {}, "download": {} }`。仅支持内嵌上传的客户端在 `tools/list` 发送空配置 `{}` 即可。

随后，服务器如何告知客户端“这个参数是文件，不要让 LLM 自己编造”？做法与 MCP 既有的 [`x-mcp-header`](https://modelcontextprotocol.io/specification/2026-07-28/server/tools#x-mcp-header) 一脉相承，直接在 `Tool.inputSchema` 的对象参数上添加 **`x-mcp-file`**：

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

工程落地时有四个关键细节值得牢记：

1. **对模型隐藏 `x-mcp-file`：** Host **不应**将原始 `x-mcp-file` Schema 直接暴露给输出 Token 的 LLM，而应改用简短的 Host 文件句柄（例如 `"file_handle": "att_01"`），待用户同意或策略放行后，再由 Host 将句柄替换为真实的 `FileInput`。
2. **内嵌 vs. 带外 vs. 空文件（`size === 0`）：** 注意区分两个上限——`maxInlineBytes` 限制**单次请求所有内嵌文件的总大小**，`x-mcp-file.maxSize` 限制**单个文件无论走哪种方式的上限**。当 `size === 0` 时，客户端**必须**省略 `data`，服务器也**不得**签发上传目标，直接视作合法空文件。
3. **可选 SHA-256 `digest`：** `FileInput` 支持 `digest: { algorithm: "sha-256", value: "<无填充 base64url>" }`；需要密码学防篡改的工具只需在 Schema 中将 `digest` 设为 `required`。
4. **向后兼容旧客户端：** 不支持该扩展的客户端会把 `x-mcp-file` 当作普通 JSON Schema 注解忽略，模型看到的只是一个无法正确填写的对象参数。因此服务器收到未声明扩展的 `tools/list` 时，**应该**隐藏带 `x-mcp-file` 的工具，或改提供接收预上传 URL 的替代工具。

---

## 3. 上传全流程拆解：先预检、直连 HTTPS、再借 MRTR 无状态收尾

当文件超出 `maxInlineBytes`（如官方博客中的 `41,204,133` 字节 `Q3 report.pdf`），协议会走清晰的两阶段 **多轮次请求（MRTR）** 握手，让庞大的文件本体彻底绕过 MCP 服务器。

<figure class="fig">
  <img src="/images/mcp-file-uploads/fig01-official-upload-flow.avif" alt="Model Context Protocol 官方博客 3D 动画画面（Upload 阶段）：MCP 客户端从服务器拿到票据后，直接将代表文件的琥珀色方块通过数据面发送到 Storage" width="800" height="450" loading="lazy" />
  <figcaption>MCP 官方博客展示的带外<strong>上传（Upload）</strong>阶段：MCP 服务器校验元数据并签发上传票据后，客户端直接把文件方块传到 Storage，全程不经过 JSON-RPC 与 MCP 服务器。画面截取自 <a href="https://blog.modelcontextprotocol.io/posts/exploring-file-uploads-and-downloads-in-mcp/">Model Context Protocol 官方博客</a> 动画。</figcaption>
</figure>

### 步骤一：先征得批准，只发送元数据
发出任何网络请求之前，Host 必须先取得**用户批准**（无人值守 Agent 则按运维策略判定），确认允许将 `Q3 report.pdf` 发送至该服务器及其指定存储。随后客户端调用 `tools/call`，但**刻意省略 `data`**：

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

服务器仅凭 `folderId`、`mimeType` 和 `size`，就能立刻执行所有无需字节内容的检查——**目标目录权限（ACL）、存储配额、`accept` 与 `maxSize`**。只要有一项不通过，立即返回 `isError: true` 快速失败，**零字节带宽浪费**。

### 步骤二：服务器返回 `upload_required` 与无状态 `requestState`
预检通过后，服务器返回扩展定义的新结果类型 **`upload_required`**，为每个待传文件签发 `UploadTarget`，并附带对客户端不透明且防篡改的 **`requestState`**：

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

`requestState` 正是契合 MCP `2026-07-28` 无状态核心的精妙之处：服务器把“未完成任务的上下文”（工具名、参数、各文件暂存目标、认证主体与过期时间）签名/加密打包，交由客户端原样带回。**后续重试无论路由到集群中的哪一台 MCP 服务器节点，都能无缝接手完成！**

### 步骤三：直连 HTTPS 上传（`PUT` 或 `POST` 表单）至暂存区
客户端完成目标安检（详见第 5 节）后，直接将原始二进制通过 HTTPS 写入存储目标：
- **默认 `method: "PUT"`：** 直接以文件字节作为请求体，必须携带 `Content-Length`，且 `Content-Type` 必须**与 `headers` 列表完全一致**（云存储预签名往往会将 `Content-Type` 纳入签名计算）。
- **兼容 `POST` 表单（`form` 对象）：** 针对仅接受 `multipart/form-data`（RFC 7578，如 S3 POST Policy）的存储服务，声明了 `upload` 的客户端**必须支持 `form`**——严格按数组顺序先发策略字段 `fields`，最后发名为 `fileField` 的文件分段，且 Boundary 至少具备 **128 位随机熵**。
- **暂存区（Staging）隔离：** 服务器**应该**让目标先写入受控暂存前缀（强制校验声明大小与单次写入），而非直接落入最终目录；若上传未返回 HTTP `2xx` 或被用户取消，客户端**绝不得**发送重试，工具不会运行，遗留暂存文件交由存储生命周期（TTL）自动回收。

### 步骤四：MRTR 重试与服务器强制“五步校验”
所有文件均收到 HTTP `2xx` 后，客户端遵循 MCP **多轮次请求（MRTR）** 规范：使用新的 JSON-RPC `id`，携带**完全相同的参数**和**原样不变的 `requestState`** 再次调用 `save_to_folder`——全程**不将控制权交还给模型**。

务必注意：**“客户端发起重试”不等于“文件已可靠到达”。** 草案硬性规定服务器在运行工具前必须按序完成**五步校验**：

1. **校验 `requestState`：** 验证签名、有效期，并确认未被消费。
2. **核对绑定信息：** 比对工具名、认证主体与参数（参数比对必须遵循 **JSON Schema instance equality**，忽略键序与数值拼写差异）。
3. **直接向存储确认字节：** 例如通过 `HEAD` 或会话状态查询确认文件已到账，重新检查实际大小与文件类型；若 Schema 要求 `digest`，必须针对“上传目标已不可再写入的副本”核验 SHA-256。
4. **对非幂等工具原子消费 `requestState`：** 若工具重复执行会导致重复建文件或副作用，服务器**必须**在运行工具前，于所有节点共享的存储中原子标记 `requestState` 为已消费；重复或并发重试一律返回 JSON-RPC `-32602`。
5. **最终提交并执行：** 将确认后的暂存对象提升/复制到最终位置，执行工具（长耗时任务则创建 MCP Task），返回正常 `CallToolResult`。

> **若步骤四重试途中网络中断未收到响应怎么办？** 由于工具可能已经部分或全部执行，此时结果属于**未知（Unknown）**。客户端与网关**绝不可**自动重发该重试（收到 `-32602` 同样视为结果未知）。不可重复执行的工具应提供显式**幂等键（Idempotency Key）**参数，避免新调用重复产生副作用。

---

## 4. 反向流程：文件下载（`_meta` 与“完整性 ≠ 安全性”）

当工具反向*生成*大文件——例如 `export_orders` 导出 `209,715,200` 字节（`200 MiB`）的 `q3-orders.csv`——流程比上传**少一轮往返**：因为工具已经执行完成，客户端下载完文件后无需再次重试工具调用。

<figure class="fig">
  <img src="/images/mcp-file-uploads/fig02-official-download-flow.avif" alt="Model Context Protocol 官方博客 3D 动画画面（Download 阶段）：代表文件的琥珀色方块从 Storage 通过 HTTPS 直接回传给 MCP 客户端" width="800" height="450" loading="lazy" />
  <figcaption>MCP 官方博客展示的带外<strong>下载（Download）</strong>阶段：工具完成并在 <code>_meta</code> 附带下载目标后，客户端直接通过 HTTPS <code>GET</code> 从 Storage 拉取文件方块。画面截取自 <a href="https://blog.modelcontextprotocol.io/posts/exploring-file-uploads-and-downloads-in-mcp/">Model Context Protocol 官方博客</a> 动画。</figcaption>
</figure>

只要客户端在请求能力中声明了 `"download": {}`（否则对只能返回下载的工具，服务器必须在运行前返回 `-32021 MissingRequiredClientCapabilityError`），服务器便会返回 `resultType: "complete"`：给模型阅读的摘要留在 `content`，下载目标则放在 **`_meta["io.modelcontextprotocol/files"]`** 中：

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

### 为什么上传用 `upload_required`，下载却放在 `_meta`？
这源于两者的本质差异：
- **上传是阻塞式前置步骤：** 文件不到位，`save_to_folder` 根本无法执行，因此需要独立的 `upload_required` 结果类型告知客户端先上传再重试。
- **下载是完成后的伴随产物：** 工具已经跑完（`complete`），把下载指令放进 `_meta` 既能让客户端静默拉取，又能确保预签名 URL 与原始字节绝不污染模型上下文。*（工作组也坦言，下载结构究竟保留在 `_meta` 还是改用 `resource_link`，仍是开放讨论的问题！）*

### 客户端下载校验红线——以及“完整性不等于安全性”
客户端通过 HTTPS `GET` 拉取文件（支持 RFC 9110 `206 Partial Content` 分片与断点续传；注意 `size` 指去除 `Content-Encoding` 解压后的真实字节数），必须执行六项硬性保护：
1. **超量即停＋哈希核验：** 解码字节一旦超过声明 `size` 立刻中止；收完后校验总大小与 SHA-256 `digest`（若提供），任一不符立即丢弃。
2. **完整性 ≠ 安全性：** 官方博客专门用警示框强调——哈希匹配只证明“传输途中未被篡改”，**恶意服务器完全可以下发一个哈希完全吻合的木马或提示词注入文件！**
3. **文件名与落盘隔离：** 绝不能把 `name` 直接当路径（必须清洗为安全基文件名防范 `../../` 路径穿越），只保存到客户端受控且不会自动加载配置或执行代码的目录，**未经用户许可不得覆盖已有文件，更绝不可赋予执行权限**。

现在就通过下方的 **交互实验室 02**，逐帧演练 **带外上传**、**只读目录快速失败** 与 **带外下载** 三组真实 JSON-RPC / HTTP 报文！

<section class="mfu-lab" data-mfu-seq data-lang="zh-hans" aria-labelledby="mfu-lab2-title">
  <div class="mfu-lab-head">
    <div>
      <span class="mfu-lab-kicker">LIVE INTERACTIVE LAB // 02 · 协议交互逐帧模拟器</span>
      <h3 class="mfu-lab-title" id="mfu-lab2-title">逐步查看每一条 JSON-RPC 与 HTTPS 报文</h3>
      <p class="mfu-lab-sub">切换“上传”、“预检快速失败”与“下载”三种剧本，看清谁在发消息、走哪个平面，以及哪些敏感信息被 Host 牢牢挡在模型之外。</p>
    </div>
    <span class="mfu-lab-badge">交互实验 · 逐帧播放</span>
  </div>
  <span class="mfu-section-label">1. 选择协议剧本</span>
  <div class="mfu-chip-row" role="group" aria-label="选择协议剧本">
    <button type="button" class="mfu-chip" data-mfu-flow="upload" aria-pressed="true">剧本 A：带外上传（39.3 MiB PDF）</button>
    <button type="button" class="mfu-chip" data-mfu-flow="reject" aria-pressed="false">剧本 B：只读快速失败（上传 0 B）</button>
    <button type="button" class="mfu-chip" data-mfu-flow="download" aria-pressed="false">剧本 C：带外下载（200 MiB CSV）</button>
  </div>
  <div class="mfu-seq-lanes" aria-label="协议参与角色">
    <div class="mfu-lane" data-mfu-lane="0"><span class="mfu-lane-k">角色 01</span><span class="mfu-lane-v">模型 (LLM)</span></div>
    <div class="mfu-lane" data-mfu-lane="1"><span class="mfu-lane-k">角色 02</span><span class="mfu-lane-v">Host 与客户端</span></div>
    <div class="mfu-lane" data-mfu-lane="2"><span class="mfu-lane-k">角色 03</span><span class="mfu-lane-v">MCP 服务器</span></div>
    <div class="mfu-lane" data-mfu-lane="3"><span class="mfu-lane-k">角色 04</span><span class="mfu-lane-v">存储服务 / Target</span></div>
  </div>
  <div class="mfu-seq-steps" data-mfu-steps role="navigation" aria-label="步骤切换"></div>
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
    <span class="mfu-seq-counter" data-mfu-counter>步骤 1 / 6</span>
    <button type="button" class="mfu-chip" data-mfu-next>下一步 →</button>
  </div>
  <div class="mfu-lab-foot">
    <span>LAB 02 · 真实 JSON-RPC 2.0 与 HTTP 报文示例</span>
    <span>深黑实心框 = 发送方 · 细框底色 = 接收方</span>
  </div>
</section>

---

## 5. 安全深潜：凭证（`omit` vs. `include`）、SSRF、企业网关与错误码

让 MCP 服务器给客户端下发一个 URL，指示客户端去 `PUT` 或 `GET` 200 MB 数据——任何安全工程师都会瞬间拉响警报：**凭证泄露、内网 SSRF 探测、跨源 3xx 重定向跳转、静默数据外泄**，个个都是高危攻击面。这也是草案规范将近一半篇幅都聚焦在 **Targets（目标安检）**、**Credentials（凭证隔离）** 与 **Gateways（网关中继）** 的原因。

<figure class="mfig-fig">
  <figcaption>
    <div class="mfig-tag">FIG 02 // 安全与信任边界</div>
    <div class="mfig-fig-title">凭证隔离模式（omit vs. include）与五道客户端强制安全防线</div>
    <p class="mfig-fig-sub">每个上传或下载目标都必须显式声明凭证模式，而合规 MCP 客户端在传输任意一个字节之前，必须先通过五道网络与校验防线。</p>
  </figcaption>
  <div class="mfig-scroll">
    <svg class="mfig-svg" viewBox="0 0 760 374" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="MCP 文件传输凭证模式 omit 与 include 及五道客户端安全防线">
      <rect x="1" y="1" width="758" height="372" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.7" />
      <text x="24" y="28" font-size="9.5" font-weight="600" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, Noto Sans SC, sans-serif">凭证隔离模式（OMIT VS. INCLUDE）与五道客户端强制安全防线</text>
      <line x1="24" y1="40" x2="736" y2="40" stroke="#DEDDD6" stroke-width="0.7" />
      <rect x="24" y="54" width="346" height="154" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="0.9" />
      <rect x="38" y="66" width="142" height="20" fill="#1C1C1A" />
      <text x="46" y="79" font-size="8.5" font-weight="700" letter-spacing="0.06em" fill="#F0EFEB" font-family="JetBrains Mono, monospace">credentials: "omit"</text>
      <text x="190" y="79" font-size="8.5" font-weight="600" fill="#65645E" font-family="JetBrains Mono, Noto Sans SC, sans-serif">云存储 / STDIO 专用</text>
      <text x="38" y="106" font-size="11.5" font-weight="700" fill="#1C1C1A" font-family="Noto Sans SC, sans-serif">绝不附加 MCP 令牌与 Cookie</text>
      <rect x="38" y="116" width="318" height="24" fill="#E8E7E1" stroke="#DEDDD6" stroke-width="0.7" />
      <text x="46" y="131" font-size="8.5" font-weight="600" fill="#1C1C1A" font-family="JetBrains Mono, monospace">https://upload.example.com/u/01JD3V?sig=...</text>
      <text x="38" y="157" font-size="9.5" fill="#4A4944" font-family="Noto Sans SC, sans-serif">• 彻底剥离 MCP Bearer Token、Cookie 与证书</text>
      <text x="38" y="174" font-size="9.5" fill="#4A4944" font-family="Noto Sans SC, sans-serif">• 授权由短效预签名 URL 的签名自身承载</text>
      <text x="38" y="191" font-size="9.5" fill="#4A4944" font-family="Noto Sans SC, sans-serif">• 建议 Host 启用来源白名单，防范文件外泄</text>
      <rect x="390" y="54" width="346" height="154" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9" />
      <rect x="404" y="66" width="160" height="20" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="0.7" />
      <text x="412" y="79" font-size="8.5" font-weight="700" letter-spacing="0.05em" fill="#1C1C1A" font-family="JetBrains Mono, monospace">credentials: "include"</text>
      <text x="574" y="79" font-size="8.5" font-weight="600" fill="#65645E" font-family="JetBrains Mono, Noto Sans SC, sans-serif">同源服务器 / 企业网关</text>
      <text x="404" y="106" font-size="11.5" font-weight="700" fill="#1C1C1A" font-family="Noto Sans SC, sans-serif">仅限同源或 path 附带 MCP 令牌</text>
      <rect x="404" y="116" width="318" height="24" fill="#E8E7E1" stroke="#DEDDD6" stroke-width="0.7" />
      <text x="412" y="131" font-size="8.5" font-weight="600" fill="#1C1C1A" font-family="JetBrains Mono, monospace">https://gateway.example.com/mcp/abc/uploads</text>
      <text x="404" y="157" font-size="9.5" fill="#4A4944" font-family="Noto Sans SC, sans-serif">• 仅允许相对 path 或 RFC 6454 规范同源网址</text>
      <text x="404" y="174" font-size="9.5" fill="#4A4944" font-family="Noto Sans SC, sans-serif">• 适合沙盒受限、只能走网关的企业客户端</text>
      <text x="404" y="191" font-size="9.5" fill="#4A4944" font-family="Noto Sans SC, sans-serif">• stdio 一律禁止，且不可用于共享多应用域名</text>
      <line x1="24" y1="224" x2="736" y2="224" stroke="#DEDDD6" stroke-width="0.7" />
      <text x="24" y="242" font-size="8.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="JetBrains Mono, Noto Sans SC, sans-serif">五道客户端强制安全防线（发送或下载任何字节前必须通过）</text>
      <rect x="24" y="254" width="136" height="78" fill="#1C1C1A" />
      <text x="34" y="272" font-size="8.5" font-weight="700" fill="#B3B0A4" font-family="JetBrains Mono, Noto Sans SC, sans-serif">01 · 禁止重定向</text>
      <text x="34" y="290" font-size="10" font-weight="700" fill="#F0EFEB" font-family="Noto Sans SC, sans-serif">遇 3xx 直接失败</text>
      <text x="34" y="306" font-size="9" fill="#DCDAD2" font-family="Noto Sans SC, sans-serif">阻断跨源导流</text>
      <text x="34" y="319" font-size="9" fill="#DCDAD2" font-family="Noto Sans SC, sans-serif">与凭证跳转风险</text>
      <rect x="168" y="254" width="136" height="78" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="0.8" />
      <text x="178" y="272" font-size="8.5" font-weight="700" fill="#65645E" font-family="JetBrains Mono, Noto Sans SC, sans-serif">02 · 请求头黑名单</text>
      <text x="178" y="290" font-size="10" font-weight="700" fill="#1C1C1A" font-family="Noto Sans SC, sans-serif">拒收敏感请求头</text>
      <text x="178" y="306" font-size="9" fill="#4A4944" font-family="Noto Sans SC, sans-serif">拦截 Authorization、</text>
      <text x="178" y="319" font-size="9" fill="#4A4944" font-family="Noto Sans SC, sans-serif">Cookie 与 X-Forwarded</text>
      <rect x="312" y="254" width="136" height="78" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="0.8" />
      <text x="322" y="272" font-size="8.5" font-weight="700" fill="#65645E" font-family="JetBrains Mono, Noto Sans SC, sans-serif">03 · 防御 SSRF</text>
      <text x="322" y="290" font-size="10" font-weight="700" fill="#1C1C1A" font-family="Noto Sans SC, sans-serif">仅连公网 IP</text>
      <text x="322" y="306" font-size="9" fill="#4A4944" font-family="Noto Sans SC, sans-serif">封锁 RFC 6890 内网</text>
      <text x="322" y="319" font-size="9" fill="#4A4944" font-family="Noto Sans SC, sans-serif">与云元数据网段</text>
      <rect x="456" y="254" width="136" height="78" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="0.8" />
      <text x="466" y="272" font-size="8.5" font-weight="700" fill="#65645E" font-family="JetBrains Mono, Noto Sans SC, sans-serif">04 · 大小与哈希</text>
      <text x="466" y="290" font-size="10" font-weight="700" fill="#1C1C1A" font-family="Noto Sans SC, sans-serif">完整性 ≠ 安全</text>
      <text x="466" y="306" font-size="9" fill="#4A4944" font-family="Noto Sans SC, sans-serif">超 size 即中止并验</text>
      <text x="466" y="319" font-size="9" fill="#4A4944" font-family="Noto Sans SC, sans-serif">SHA-256，不设执行权</text>
      <rect x="600" y="254" width="136" height="78" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="0.8" />
      <text x="610" y="272" font-size="8.5" font-weight="700" fill="#65645E" font-family="JetBrains Mono, Noto Sans SC, sans-serif">05 · 日志脱敏</text>
      <text x="610" y="290" font-size="10" font-weight="700" fill="#1C1C1A" font-family="Noto Sans SC, sans-serif">强制敏感遮罩</text>
      <text x="610" y="306" font-size="9" fill="#4A4944" font-family="Noto Sans SC, sans-serif">脱敏目标网址、请求头</text>
      <text x="610" y="319" font-size="9" fill="#4A4944" font-family="Noto Sans SC, sans-serif">与 requestState 记录</text>
      <line x1="24" y1="346" x2="736" y2="346" stroke="#DEDDD6" stroke-width="0.7" />
      <text x="24" y="362" font-size="8.5" font-weight="600" letter-spacing="0.05em" fill="#65645E" font-family="JetBrains Mono, Noto Sans SC, sans-serif">FIG 02 · 来源：EXPERIMENTAL-EXT-FILE-UPLOADS 草案规范（TARGETS、CREDENTIALS 与安全影响章节）</text>
    </svg>
  </div>
  <div class="mfig-fig-src">MONO EDITORIAL DIAGRAM · 来源：EXPERIMENTAL-EXT-FILE-UPLOADS/SPECIFICATION/DRAFT/FILE-UPLOADS.MD</div>
</figure>

### 两种凭证模式：`"omit"` 与 `"include"`
每个 `UploadTarget` 与 `DownloadTarget` 都必须指定 `"credentials"`：
- **`"credentials": "omit"`：** 适用于第三方云存储，也是本地 **`stdio` 传输唯一允许的模式**（因为 stdio 没有 HTTP 源地址）。客户端完全不附带 MCP `Authorization` 头、Cookie、客户端证书或平台环境认证，纯粹依靠短效预签名 URL 完成授权。
- **`"credentials": "include"`：** 当服务无法签发预签名 URL，或受限于企业沙盒防火墙必须经由网关传输时使用。此时服务器可直接给出相对 **`path`** 而非完整 `url`：

```json
{
  "fileId": "file-1",
  "path": "/uploads",
  "credentials": "include"
}
```

如果客户端的 MCP 地址为 `https://gateway.example.com/mcp/abc`，`"/uploads"` 会解析为 `https://gateway.example.com/mcp/abc/uploads`（保留原协议与查询参数）。客户端**只能**对 `path` 目标或与服务器规范 URI 完全同源（RFC 6454）的 `url` 放行 `"include"`，其余跨源 `"include"` 目标一律拒收。

### 防御 SSRF、重定向、外泄与企业网关中继
- **严禁跟随重定向（`3xx`）：** 任何 `3xx` 响应一律视作传输失败，防止服务器借重定向把文件或令牌导往第三方源。
- **请求头黑名单：** 只要目标 `headers` 含 `Authorization`、`Cookie`、WHATWG 禁止请求头，或在 `path`/`include` 模式下包含 `Forwarded`、`X-Forwarded-*`、`X-Original-URL`、`X-HTTP-Method-Override` 等代理伪造头，客户端必须直接拒绝。
- **防御内网 SSRF：** 建立连接前必须校验解析后的 IP，拦截 **RFC 6890** 定义的非全球可达地址（私有内网 `10.0.0.0/8`、回环 `127.0.0.1`、云元数据 `169.254.169.254`），除非在运维白名单内或属于 MCP 地址自身的 `path`。
- **审批时间差与来源白名单：** 原文坦诚指出了一个现实缺口：*Host 在步骤一征求用户批准时，还不知道步骤二服务器会下发哪个 URL。* 恶意服务器仍可用 `"omit"`（特别是 `POST` 或 `form`）把文件传向自己控制的公网端点。因此草案建议 Host 对 `"omit"` 目标（尤其是无人值守场景下的 `form` 目标）启用**来源域名白名单**。
- **企业网关与中继（Gateway & Relay）：** 位于客户端与上游服务器之间的网关**绝不可**向上游转发调用方凭证，也**不可**把上游的 `url` + `include` 透传给下游，而必须作为中继（Relay）改写为自身域名的端点、收紧或保持 `expiresAt`、透明转换 `form` 表单，并将调用方主体绑定到 `requestState`。

### 标准化错误码速查表

| 触发条件 | 服务器必须返回的响应 |
| :--- | :--- |
| 非空文件省略 `data`、服务器支持 `upload`，但客户端未声明 `upload` | JSON-RPC **`-32021`**（`MissingRequiredClientCapabilityError`）并列出缺失能力 |
| 服务器已知该工具只能返回下载，但客户端未声明 `download` | 运行工具**之前**直接返回 JSON-RPC **`-32021`** |
| 内嵌 `data` 总和超 `maxInlineBytes`、无法解码、`id` 重复或 `size`/`digest` 校验失败 | `CallToolResult` 携带 **`isError: true`**（不执行工具） |
| `requestState` 校验失败、过期、已消费，或工具名／参数／主体不匹配 | JSON-RPC **`-32602`** |
| 暂存字节未到达、无法确认／提交，或上传后校验失败 | `CallToolResult` 携带 **`isError: true`**（不执行工具） |

---

## 6. 七大开放问题与未来路线图

MCP 文件上传工作组在文末非常坦诚：**当前刻意尚未推出参考实现，正是为了先与真实世界的云存储、企业网关和数据库导出服务充分碰撞，再在 2026 年底前推动规范稳定。** 以下七个具体问题正面向社区征集反馈：

1. **Finalize 提交句柄（`ETag`）：** 部分对象存储在上传响应中会返回 `ETag` 等提交凭证，目前重试报文没有对应字段，需确认真实后端是否需要可选的逐文件提交字段。
2. **泛型执行器（Executor）背后的工具与自由文本链接：** 暴露单一泛型工具的网关会隐藏内部工具的 `x-mcp-file` Schema；Markdown 参数中引用的图片链接也没有独立文件参数，工作组明确表示退出实验阶段前必须解决此问题。
3. **是否扩展到 MCP Resources：** 后续版本是否应将同一套带外传输模式引入 Resources？
4. **`omit` 白名单是否强制化：** 对 `"omit"` 目标实施来源白名单应保持“建议”还是升级为“强制”？是否允许通配符域名？
5. **显式客户端失败信号：** 目前服务器只能等到超时无重试才发现上传失败并释放配额，未来是否应增加显式取消/失败通知能力？
6. **下载表现形态（`_meta` vs. `resource_link`）：** 下载目标继续留在 `_meta` 还是改用 `resource_link`？耗时较长的文件生成任务应如何与 **Tasks 扩展** 协同？
7. **SHA-256 `digest` 是否改为必填？** 全面必填能彻底防范“同大小字节替换攻击”，但代价是客户端必须两遍读取文件、浏览器难以原生计算超大文件哈希，且多数后端也需全量重读验证。

在更长期的路线图中，草案还列出了**分块与断点续传上传**、基于 Streamable HTTP 的可选 **Multipart `tools/call`**（让文件与工具调用强绑定）、**`elicitation/create` 文件表单**，以及 **HTTP Message Signatures** 等方向。如果你正在构建涉及文件流转的 MCP Server、企业网关或 Agent Host，现在正是试用草案并前往 GitHub 仓库提交反馈的最佳窗口。

<p class="mfig-source-note"><span class="mfig-source-label">参考来源与官方原文</span> <a href="https://blog.modelcontextprotocol.io/posts/exploring-file-uploads-and-downloads-in-mcp/">Exploring File Uploads and Downloads in MCP（官方博客，2026/11/10）</a> · <a href="https://github.com/modelcontextprotocol/experimental-ext-file-uploads/blob/main/specification/draft/file-uploads.md">官方扩展草案规范（file-uploads.md）</a> · <a href="https://github.com/modelcontextprotocol/experimental-ext-file-uploads">GitHub：modelcontextprotocol/experimental-ext-file-uploads</a> · <a href="https://modelcontextprotocol.io/community/working-groups/file-uploads">MCP File Uploads Working Group</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr">MCP 2026-07-28：Multi Round-Trip Requests (MRTR)</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/server/tools">MCP 2026-07-28：Tools 与 x-mcp-header</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2356">SEP-2356</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2631">SEP-2631</a></p>

<script defer src="/js/mcp-file-uploads-demo.js"></script>
