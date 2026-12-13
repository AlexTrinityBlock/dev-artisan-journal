---
title: "白话拆解 MCP 2026-07-28 新版规范：无状态核心、MRTR、请求头路由与完整变更实战指南"
description: "好懂又详细的 Model Context Protocol (MCP) 2026-07-28 正式版全解析：涵盖移除 Session 与握手的无状态核心（SEP-2567/2575）、多往返请求 MRTR（SEP-2322）、HTTP 请求头路由（SEP-2243）、缓存提示（SEP-2549）、Tasks 官方扩展（SEP-2663）、OAuth 安全加固、弃用清单与交互式报文对比实验室。"
pubDate: 2026-11-30T04:07:09+01:00
category: "AI"
tags: ["MCP", "Model Context Protocol", "AI Agents", "JSON-RPC", "HTTP", "OAuth", "Protocol Design"]
keywords: ["MCP 2026-07-28", "Model Context Protocol (MCP)", "无状态 MCP", "MRTR", "SEP-2567", "SEP-2322", "JSON-RPC", "OAuth 2.1", "Agent 系统架构", "AI 工程师"]
featured: false
author: "Alex.Hsiao"
readTime: "14 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "Model Context Protocol 官方博客于 2026 年 7 月 28 日发布的 The 2026-07-28 Specification 正式版主视觉"
---

# 白话拆解 MCP 2026-07-28 新版规范：无状态核心、MRTR、请求头路由与完整变更实战指南

2026 年 7 月 28 日，Model Context Protocol（MCP）维护团队正式发布 **`2026-07-28` 规范版本**——这也是 MCP 诞生以来**幅度最大、影响最深远的一次架构演进**。随着 Tier 1 SDK 月下载量逼近 5 亿次（TypeScript 与 Python SDK 累计下载双双突破 10 亿），越来越多团队在云端生产环境部署远程 MCP Server 时，都撞上了同一面墙：**绑定单一连接的有状态 Session 与长开双向流，很难在普通云端负载均衡器后平滑水平扩展。**

`2026-07-28` 正是从根源解决这一痛点。它将 MCP 从原本“**有状态、靠握手绑定连接的双向管道**”，全面重构为“**无状态、云原生的请求／响应核心**”，并一次性补齐 HTTP 请求头路由、原生缓存提示、多往返请求（MRTR）、正式 Extensions 扩展框架、OAuth 2.1 安全加固，以及保证至少 12 个月缓冲期的功能弃用政策。

<p class="mfig-source-note"><span class="mfig-source-label">官方原文来源</span> <a href="https://modelcontextprotocol.io/specification/2026-07-28/changelog">MCP 2026-07-28 官方变更日志（Changelog）</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28">MCP 2026-07-28 规范总览</a> · <a href="https://blog.modelcontextprotocol.io/posts/2026-07-28/">MCP 官方发布公告（Blog）</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/deprecated">正式弃用功能登记表</a> · <a href="https://github.com/modelcontextprotocol/specification/compare/2025-11-25...2026-07-28">GitHub 完整差异对比（2025-11-25 → 2026-07-28）</a></p>

## 30 秒白话总结：从“专线电话”进化成“自带回邮地址的明信片”

如果你好奇为什么 `2026-07-28` 一次性改动了这么多地方，记住一个日常比喻就能瞬间看懂全局：

- **旧版 MCP（`2025-11-25` 及以前）像“打专线电话”。** 还没正式提问之前，双方得先寒暄握手（`initialize` + `notifications/initialized`）、领取通话证（`Mcp-Session-Id`），后续每次调用都必须靠粘性负载均衡或 Redis 绑定在同一台服务器上；若服务器中途想向用户确认信息，还得在长开的 SSE 通道里反向插话。
- **新版 MCP（`2026-07-28`）像“自带完整信息与回邮地址的明信片”。** **没有开场握手，也没有 Session 请求头**。每笔 JSON-RPC `POST` 请求都直接在 `_meta` 中声明协议版本、客户端能力与身份，同时把方法名和工具名映射到 HTTP 请求头（`Mcp-Method`、`Mcp-Name`、`Mcp-Param-*`），任意一台无状态副本都能在普通轮询 Load Balancer 后直接接单。哪怕工具执行到一半需要询问人类，服务器也只需返回 `resultType: "input_required"` 与加密签名的 `requestState`，等客户端收集完答案后再寄下一张明信片回来继续完成！

在逐项展开前，先直接体验下方的**交互式变更总表与报文对比实验室**——按领域筛选并点击任意一行，即可查看改动原因、Client／Server 迁移影响，以及 `2025-11-25` 与 `2026-07-28` 的真实报文差异。

<section class="m728-lab" data-m728-changelog data-lang="zh-hans" aria-labelledby="m728-lab1-title">
  <div class="m728-lab-head">
    <div>
      <span class="m728-lab-kicker">LIVE INTERACTIVE LAB // 01 · 完整变更日志与报文对比探索器</span>
      <h3 class="m728-lab-title" id="m728-lab1-title">交互检视 MCP 2026-07-28 全部重大变更、安全加固与弃用项</h3>
      <p class="m728-lab-sub">按协议维度筛选并点击任意行，立即对照升级前后的 HTTP 请求头与 JSON-RPC 报文结构，以及 Client／Server 各自的改造要点。</p>
    </div>
    <span class="m728-lab-badge">INTERACTIVE · HTML/CSS/JS</span>
  </div>
  <div class="m728-controls">
    <div class="m728-pill-group" role="group" aria-label="按领域筛选变更项">
      <button type="button" class="m728-pill" data-m728-filter="all" aria-pressed="true">全部项目 (15)</button>
      <button type="button" class="m728-pill" data-m728-filter="breaking" aria-pressed="false">无状态核心 (4)</button>
      <button type="button" class="m728-pill" data-m728-filter="mrtr" aria-pressed="false">MRTR 与扩展 (3)</button>
      <button type="button" class="m728-pill" data-m728-filter="transport" aria-pressed="false">HTTP 与错误码 (3)</button>
      <button type="button" class="m728-pill" data-m728-filter="schema" aria-pressed="false">缓存与 Schema (2)</button>
      <button type="button" class="m728-pill" data-m728-filter="auth" aria-pressed="false">OAuth 与弃用 (3)</button>
    </div>
  </div>
  <div class="m728-table-wrap">
    <table class="m728-table">
      <thead>
        <tr>
          <th>变更项目</th>
          <th>级别</th>
          <th>SEP / 规范</th>
        </tr>
      </thead>
      <tbody data-m728-tbody></tbody>
    </table>
  </div>
  <div class="m728-inspector">
    <div class="m728-insp-top">
      <h4 class="m728-insp-name" data-m728-insp="name">核心无状态化：移除 initialize / initialized 握手</h4>
      <a class="m728-insp-link" data-m728-insp-link href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2575" target="_blank" rel="noopener">SEP-2575 · 阅读官方 SEP / 规范原文 ↗</a>
    </div>
    <p class="m728-insp-why" data-m728-insp="why"></p>
    <div class="m728-impact-row">
      <div class="m728-impact-box">
        <span class="m728-impact-label">CLIENT 端迁移影响</span>
        <span class="m728-impact-text" data-m728-insp="client"></span>
      </div>
      <div class="m728-impact-box">
        <span class="m728-impact-label">SERVER 端迁移影响</span>
        <span class="m728-impact-text" data-m728-insp="server"></span>
      </div>
    </div>
    <div class="m728-diff-grid">
      <div class="m728-diff-col">
        <div class="m728-diff-head">升级前 · 2025-11-25（旧版有状态）</div>
        <pre class="m728-code-box is-legacy" data-m728-insp="before"></pre>
      </div>
      <div class="m728-diff-col">
        <div class="m728-diff-head is-modern">升级后 · 2026-07-28（新版无状态）</div>
        <pre class="m728-code-box" data-m728-insp="after"></pre>
      </div>
    </div>
  </div>
  <div class="m728-lab-foot">
    <span>LAB 01 · 逐条核对自 MODELCONTEXTPROTOCOL.IO/SPECIFICATION/2026-07-28/CHANGELOG</span>
    <span>点击任意行或按 Enter 切换报文差异</span>
  </div>
</section>

---

## 一、最核心的架构翻转：无状态核心与显式 Handle（`SEP-2567`、`SEP-2575`）

从宏观定位来看，MCP 的使命并未改变——它依然是连接 **AI 应用端（Host / Client）** 与 **外部工具与数据源（MCP Server）** 的开放 JSON-RPC 2.0 协议：

<figure class="m728-avif-fig">
  <img src="/images/mcp-2026-07-28-spec/fig01-mcp-overview.avif" alt="MCP 官方架构概览图：左侧聊天界面、IDE 与 AI 应用通过标准化 MCP 协议连接右侧数据库、开发工具与生产力工具" width="1200" height="469" loading="lazy" />
  <figcaption><strong>MCP 官方架构总览（已压缩 AVIF，15.8 KB）：</strong> MCP 依然负责标准化对接 AI 应用与外部工具／数据源；<code>2026-07-28</code> 真正彻底革新的是底层传输与状态模型，让远程 MCP Server 能够像普通无状态 HTTP 微服务一样轻松部署和水平扩展。来源：<a href="https://modelcontextprotocol.io/docs/2026-07-28/getting-started/intro">MCP 2026-07-28 官方文档</a>。</figcaption>
</figure>

把视角拉近到传输层和生命周期，就能清楚看到 `2025-11-25` 与 `2026-07-28` 的根本分水岭：

<figure class="mfig-fig mfig-fig-arch">
  <figcaption>
    <span class="mfig-tag">FIG 01 // 协议架构演进蓝图</span>
    <div class="mfig-fig-title">从绑定连接的有状态管道，到云原生无状态协议：2025-11-25 vs. 2026-07-28</div>
    <p class="mfig-fig-sub">依据 <code>SEP-2567</code>、<code>SEP-2575</code> 与 <code>SEP-2243</code> 绘制 · 移除连接层 Session 后，彻底解锁普通轮询负载均衡与请求头层 API Gateway 路由。</p>
  </figcaption>
  <div class="mfig-svg-wrap">
    <svg class="mfig-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 380" width="760" height="380" role="img" aria-label="MCP 2025-11-25 与 2026-07-28 架构对照图">
      <rect x="0" y="0" width="760" height="380" fill="#F5F4F0"/>
      <rect x="8" y="8" width="744" height="364" fill="none" stroke="#DEDDD6" stroke-width="0.8"/>
      <rect x="18" y="20" width="724" height="132" fill="#F0EFEB" stroke="#C6C5BF" stroke-width="0.8" stroke-dasharray="4 3"/>
      <text x="30" y="38" font-family="Noto Sans Mono CJK SC, DejaVu Sans Mono, monospace" font-size="9" font-weight="700" letter-spacing="0.6" fill="#6A6963">升级前 · 2025-11-25（有状态、绑定单一连接）</text>
      <rect x="30" y="50" width="152" height="86" fill="#F5F4F0" stroke="#8F8E88" stroke-width="0.8"/>
      <text x="106" y="72" text-anchor="middle" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif" font-size="11" font-weight="700" fill="#4A4944">1. 启动握手</text>
      <text x="106" y="96" text-anchor="middle" font-family="Noto Sans Mono CJK SC, DejaVu Sans Mono, monospace" font-size="9" fill="#6A6963">initialize +</text>
      <text x="106" y="114" text-anchor="middle" font-family="Noto Sans Mono CJK SC, DejaVu Sans Mono, monospace" font-size="9" fill="#6A6963">initialized</text>
      <line x1="182" y1="93" x2="206" y2="93" stroke="#8F8E88" stroke-width="1"/>
      <polygon points="210,93 203,89 203,97" fill="#8F8E88"/>
      <rect x="212" y="50" width="152" height="86" fill="#F5F4F0" stroke="#8F8E88" stroke-width="0.8"/>
      <text x="288" y="72" text-anchor="middle" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif" font-size="11" font-weight="700" fill="#4A4944">2. 粘性 Session</text>
      <text x="288" y="96" text-anchor="middle" font-family="Noto Sans Mono CJK SC, DejaVu Sans Mono, monospace" font-size="9" fill="#6A6963">Mcp-Session-Id</text>
      <text x="288" y="114" text-anchor="middle" font-family="Noto Sans Mono CJK SC, DejaVu Sans Mono, monospace" font-size="8.5" fill="#6A6963">每笔请求绑定状态</text>
      <line x1="364" y1="93" x2="388" y2="93" stroke="#8F8E88" stroke-width="1"/>
      <polygon points="392,93 385,89 385,97" fill="#8F8E88"/>
      <rect x="394" y="50" width="152" height="86" fill="#E8E7E1" stroke="#8F8E88" stroke-width="0.8"/>
      <text x="470" y="72" text-anchor="middle" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif" font-size="11" font-weight="700" fill="#4A4944">3. 粘性 LB / Redis</text>
      <text x="470" y="96" text-anchor="middle" font-family="Noto Sans Mono CJK SC, DejaVu Sans Mono, monospace" font-size="8.8" fill="#4A4944">锁定单一服务器节点</text>
      <text x="470" y="114" text-anchor="middle" font-family="Noto Sans Mono CJK SC, DejaVu Sans Mono, monospace" font-size="8.5" fill="#6A6963">长开 GET SSE 通道</text>
      <line x1="546" y1="93" x2="570" y2="93" stroke="#8F8E88" stroke-width="1"/>
      <polygon points="574,93 567,89 567,97" fill="#8F8E88"/>
      <rect x="576" y="50" width="154" height="86" fill="#F5F4F0" stroke="#8F8E88" stroke-width="0.8"/>
      <text x="653" y="72" text-anchor="middle" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif" font-size="11" font-weight="700" fill="#4A4944">4. 服务器反向推送</text>
      <text x="653" y="96" text-anchor="middle" font-family="Noto Sans Mono CJK SC, DejaVu Sans Mono, monospace" font-size="8.8" fill="#6A6963">elicitation / roots</text>
      <text x="653" y="114" text-anchor="middle" font-family="Noto Sans Mono CJK SC, DejaVu Sans Mono, monospace" font-size="8.5" fill="#6A6963">在 SSE 中主动发请求</text>
      <rect x="18" y="166" width="724" height="168" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1.1"/>
      <text x="30" y="185" font-family="Noto Sans Mono CJK SC, DejaVu Sans Mono, monospace" font-size="9" font-weight="700" letter-spacing="0.6" fill="#1C1C1A">升级后 · 2026-07-28（无状态、云原生请求／响应核心）</text>
      <rect x="30" y="198" width="152" height="90" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="1"/>
      <text x="106" y="220" text-anchor="middle" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif" font-size="11" font-weight="700" fill="#1C1C1A">1. 自描述 POST 请求</text>
      <text x="106" y="244" text-anchor="middle" font-family="Noto Sans Mono CJK SC, DejaVu Sans Mono, monospace" font-size="8.5" fill="#4A4944">零握手 · _meta 自带</text>
      <text x="106" y="262" text-anchor="middle" font-family="Noto Sans Mono CJK SC, DejaVu Sans Mono, monospace" font-size="8.5" font-weight="700" fill="#1C1C1A">版本、能力与身份</text>
      <line x1="182" y1="243" x2="206" y2="243" stroke="#1C1C1A" stroke-width="1.2"/>
      <polygon points="210,243 203,239 203,247" fill="#1C1C1A"/>
      <rect x="212" y="198" width="152" height="90" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="1"/>
      <text x="288" y="220" text-anchor="middle" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif" font-size="11" font-weight="700" fill="#1C1C1A">2. 请求头路由／鉴权</text>
      <text x="288" y="244" text-anchor="middle" font-family="Noto Sans Mono CJK SC, DejaVu Sans Mono, monospace" font-size="8.4" font-weight="700" fill="#1C1C1A">Mcp-Method / Mcp-Name</text>
      <text x="288" y="262" text-anchor="middle" font-family="Noto Sans Mono CJK SC, DejaVu Sans Mono, monospace" font-size="8.2" fill="#4A4944">Mcp-Param-*（SEP-2243）</text>
      <line x1="364" y1="243" x2="388" y2="243" stroke="#1C1C1A" stroke-width="1.2"/>
      <polygon points="392,243 385,239 385,247" fill="#1C1C1A"/>
      <rect x="394" y="198" width="152" height="90" fill="#1C1C1A"/>
      <text x="470" y="220" text-anchor="middle" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif" font-size="11" font-weight="700" fill="#F0EFEB">3. 普通轮询负载均衡</text>
      <text x="470" y="244" text-anchor="middle" font-family="Noto Sans Mono CJK SC, DejaVu Sans Mono, monospace" font-size="8.5" fill="#DCDAD2">任意副本均可处理</text>
      <text x="470" y="262" text-anchor="middle" font-family="Noto Sans Mono CJK SC, DejaVu Sans Mono, monospace" font-size="8.5" font-weight="700" fill="#F0EFEB">免粘性 Session / Redis</text>
      <line x1="546" y1="243" x2="570" y2="243" stroke="#1C1C1A" stroke-width="1.2"/>
      <polygon points="574,243 567,239 567,247" fill="#1C1C1A"/>
      <rect x="576" y="198" width="154" height="90" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="1"/>
      <text x="653" y="220" text-anchor="middle" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif" font-size="11" font-weight="700" fill="#1C1C1A">4. 多态结果响应</text>
      <text x="653" y="244" text-anchor="middle" font-family="Noto Sans Mono CJK SC, DejaVu Sans Mono, monospace" font-size="8.5" font-weight="700" fill="#1C1C1A">resultType: complete</text>
      <text x="653" y="262" text-anchor="middle" font-family="Noto Sans Mono CJK SC, DejaVu Sans Mono, monospace" font-size="8.3" fill="#4A4944">| input_required | task</text>
      <rect x="30" y="298" width="700" height="24" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="0.7"/>
      <text x="380" y="314" text-anchor="middle" font-family="Noto Sans Mono CJK SC, DejaVu Sans Mono, monospace" font-size="8.5" font-weight="600" fill="#1C1C1A">可选发现：server/discover（可缓存 ttlMs） · 变更订阅：POST subscriptions/listen</text>
      <line x1="18" y1="346" x2="742" y2="346" stroke="#DEDDD6" stroke-width="0.8"/>
      <text x="18" y="361" font-family="Noto Sans Mono CJK SC, DejaVu Sans Mono, monospace" font-size="8.2" font-weight="600" fill="#6A6963">核心架构转折：移除连接层状态 -&gt; 改由显式 Handle 与每笔请求 _meta 承载上下文</text>
      <text x="742" y="361" text-anchor="end" font-family="Noto Sans Mono CJK SC, DejaVu Sans Mono, monospace" font-size="8.2" font-weight="700" fill="#4A4944">SEP-2567 · SEP-2575</text>
    </svg>
  </div>
  <div class="mfig-fig-src">来源 · 依据 MCP 2026-07-28 官方规范（SEP-2567、SEP-2575、SEP-2243）整理</div>
</figure>

以下四条核心新规则，决定了整个无状态核心如何运转：

1. **移除 `Mcp-Session-Id` 与按连接变化的列表（[SEP-2567](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2567)）：** Streamable HTTP 不再有协议层 Session，`tools/list`、`resources/list`、`prompts/list` 也不再因单连接状态而异。需要强调的是：**“协议无状态”不等于“应用不能有状态”**——如果你的服务器需要跨多次工具调用维护浏览器标签页、代码沙箱或数据库事务，只需让工具返回一个**显式 Handle**（例如 `sandboxId: "sbx_7f3a"`），让模型在后续调用时作为普通参数传回即可！官方指出，这比把状态藏在传输层更好，因为模型可见 Handle，能更准确地在多个工具之间串联上下文。
2. **移除 `initialize` / `notifications/initialized` 握手（[SEP-2575](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2575)）：** 每笔请求都自给自足，`_meta` 里有两个**必填字段**（缺任一项，服务器必须返回 JSON-RPC `-32602` 与 HTTP `400 Bad Request`）：
   - `io.modelcontextprotocol/protocolVersion`（例如 `"2026-07-28"`）
   - `io.modelcontextprotocol/clientCapabilities`（例如 `{ "elicitation": { "form": {} }, "extensions": { ... } }`）
   - 此外，客户端**建议（SHOULD）**每笔请求附上 `io.modelcontextprotocol/clientInfo`，服务器**建议**每笔响应的 `_meta` 附上 `io.modelcontextprotocol/serverInfo`（仅用于展示与排障，不可作为安全决策依据）。
3. **新增强制实现的 `server/discover` RPC（[SEP-2575](https://modelcontextprotocol.io/specification/2026-07-28/server/discover)）：** 所有 `2026-07-28` 服务器**必须（MUST）**实现 `server/discover`，一次返回 `supportedVersions`、`capabilities`、给 LLM 的 `instructions`、`serverInfo` 与缓存提示（`ttlMs`、`cacheScope`）。HTTP 客户端**不必事先调用它**，可直接调 `tools/list` 或 `tools/call`，遇到版本不符再根据 `UnsupportedProtocolVersionError`（`-32022`）挑版本重试；在 `stdio` 上则是标准的双时代探测入口。
4. **全面淘汰连接级全局副作用（移除 `ping`、`logging/setLevel`、`notifications/roots/list_changed`）：** 由于同一条 `stdio` 进程或 HTTP 端点可能交错处理多个无关对话，协议禁止再修改整条连接的全局状态。想对某次调试请求开启服务器日志？直接在该笔请求的 `_meta` 带入 `io.modelcontextprotocol/logLevel`——若请求未附此字段，服务器**严禁（MUST NOT）**发送 `notifications/message`。

---

## 二、无状态如何与人类交互或跑长任务？MRTR、`resultType` 与 Tasks 扩展（`SEP-2322`、`SEP-2663`）

大家第一个冒出来的疑问一定是：**“既然没有长开双向流了，那工具执行到一半要弹表单向用户确认，或者要跑 10 分钟的 CI 部署，该怎么办？”**

`2026-07-28` 用非常利落的设计一次解决这两种场景：它规定**每笔 JSON-RPC 成功结果都必须带有 `resultType` 字段**（核心定义 `"complete"` 与 `"input_required"`，扩展可定义如 `"task"`；面对省略 `resultType` 的旧版服务器，客户端必须将其视为 `"complete"`）：

<figure class="mfig-fig mfig-fig-arch">
  <figcaption>
    <span class="mfig-tag">FIG 02 // 无状态交互与异步任务模式</span>
    <div class="mfig-fig-title">无状态服务器如何向人类要输入（MRTR）与执行长任务（Tasks 官方扩展）</div>
    <p class="mfig-fig-sub">依据 <code>SEP-2322</code>（Multi Round-Trip Requests）与 <code>SEP-2663</code>（<code>io.modelcontextprotocol/tasks</code>）绘制 · 彻底告别长连接反向 RPC。</p>
  </figcaption>
  <div class="mfig-svg-wrap">
    <svg class="mfig-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 376" width="760" height="376" role="img" aria-label="MRTR 与 Tasks 扩展的无状态交互流程对照图">
      <rect x="0" y="0" width="760" height="376" fill="#F5F4F0"/>
      <rect x="8" y="8" width="744" height="360" fill="none" stroke="#DEDDD6" stroke-width="0.8"/>
      <rect x="18" y="20" width="354" height="314" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1"/>
      <text x="30" y="39" font-family="Noto Sans Mono CJK SC, DejaVu Sans Mono, monospace" font-size="9" font-weight="700" fill="#1C1C1A">模式 A · MRTR 多往返请求（核心 · SEP-2322）</text>
      <text x="30" y="54" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif" font-size="9.5" fill="#6A6963">短交互补充输入 · 服务器端完全无状态</text>
      <rect x="30" y="64" width="330" height="34" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="42" y="85" font-family="Noto Sans Mono CJK SC, DejaVu Sans Mono, monospace" font-size="9" font-weight="600" fill="#1C1C1A">1. POST tools/call (id: 1) -&gt; 副本 A</text>
      <line x1="195" y1="98" x2="195" y2="112" stroke="#1C1C1A" stroke-width="1"/>
      <polygon points="195,116 191,109 199,109" fill="#1C1C1A"/>
      <rect x="30" y="118" width="330" height="44" fill="#1C1C1A"/>
      <text x="42" y="136" font-family="Noto Sans Mono CJK SC, DejaVu Sans Mono, monospace" font-size="9.2" font-weight="700" fill="#F0EFEB">2. resultType: "input_required"</text>
      <text x="42" y="152" font-family="Noto Sans Mono CJK SC, DejaVu Sans Mono, monospace" font-size="8.4" fill="#DCDAD2">返回 inputRequests + AEAD 签名 requestState</text>
      <line x1="195" y1="162" x2="195" y2="176" stroke="#1C1C1A" stroke-width="1"/>
      <polygon points="195,180 191,173 199,173" fill="#1C1C1A"/>
      <rect x="30" y="182" width="330" height="32" fill="#E8E7E1" stroke="#4A4944" stroke-width="0.8" stroke-dasharray="3 2"/>
      <text x="42" y="202" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif" font-size="9.5" font-weight="600" fill="#1C1C1A">3. 客户端向用户显示表单并获取回复</text>
      <line x1="195" y1="214" x2="195" y2="228" stroke="#1C1C1A" stroke-width="1"/>
      <polygon points="195,232 191,225 199,225" fill="#1C1C1A"/>
      <rect x="30" y="234" width="330" height="44" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="42" y="252" font-family="Noto Sans Mono CJK SC, DejaVu Sans Mono, monospace" font-size="9" font-weight="700" fill="#1C1C1A">4. 重试 tools/call (id: 2) -&gt; 副本 B 也可接手</text>
      <text x="42" y="268" font-family="Noto Sans Mono CJK SC, DejaVu Sans Mono, monospace" font-size="8.2" fill="#4A4944">附原参数 + inputResponses + requestState</text>
      <line x1="195" y1="278" x2="195" y2="290" stroke="#1C1C1A" stroke-width="1"/>
      <polygon points="195,294 191,287 199,287" fill="#1C1C1A"/>
      <rect x="30" y="296" width="330" height="28" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="1.1"/>
      <text x="42" y="314" font-family="Noto Sans Mono CJK SC, DejaVu Sans Mono, monospace" font-size="9" font-weight="700" fill="#1C1C1A">5. resultType: "complete"（返回最终结果）</text>
      <rect x="388" y="20" width="354" height="314" fill="#F0EFEB" stroke="#4A4944" stroke-width="1"/>
      <text x="400" y="39" font-family="Noto Sans Mono CJK SC, DejaVu Sans Mono, monospace" font-size="9" font-weight="700" fill="#1C1C1A">模式 B · TASKS 官方扩展（SEP-2663）</text>
      <text x="400" y="54" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif" font-size="9.5" fill="#6A6963">长时间异步任务 · io.modelcontextprotocol/tasks</text>
      <rect x="400" y="64" width="330" height="34" fill="#F5F4F0" stroke="#4A4944" stroke-width="0.9"/>
      <text x="412" y="85" font-family="Noto Sans Mono CJK SC, DejaVu Sans Mono, monospace" font-size="8.8" font-weight="600" fill="#1C1C1A">1. POST tools/call（声明 tasks 扩展能力）</text>
      <line x1="565" y1="98" x2="565" y2="112" stroke="#4A4944" stroke-width="1"/>
      <polygon points="565,116 561,109 569,109" fill="#4A4944"/>
      <rect x="400" y="118" width="330" height="44" fill="#1C1C1A"/>
      <text x="412" y="136" font-family="Noto Sans Mono CJK SC, DejaVu Sans Mono, monospace" font-size="9.2" font-weight="700" fill="#F0EFEB">2. resultType: "task"（持久化 taskId）</text>
      <text x="412" y="152" font-family="Noto Sans Mono CJK SC, DejaVu Sans Mono, monospace" font-size="8.4" fill="#DCDAD2">status: working · ttlMs · pollIntervalMs</text>
      <line x1="565" y1="162" x2="565" y2="176" stroke="#4A4944" stroke-width="1"/>
      <polygon points="565,180 561,173 569,173" fill="#4A4944"/>
      <rect x="400" y="182" width="330" height="44" fill="#F5F4F0" stroke="#4A4944" stroke-width="0.9"/>
      <text x="412" y="200" font-family="Noto Sans Mono CJK SC, DejaVu Sans Mono, monospace" font-size="9" font-weight="700" fill="#1C1C1A">3. 客户端轮询 tasks/get(taskId)</text>
      <text x="412" y="216" font-family="Noto Sans Mono CJK SC, DejaVu Sans Mono, monospace" font-size="8.3" fill="#4A4944">若遇 input_required -&gt; 调用 tasks/update</text>
      <line x1="565" y1="226" x2="565" y2="236" stroke="#4A4944" stroke-width="1" stroke-dasharray="3 2"/>
      <polygon points="565,240 561,233 569,233" fill="#4A4944"/>
      <rect x="400" y="242" width="330" height="40" fill="#E8E7E1" stroke="#8F8E88" stroke-width="0.8"/>
      <text x="412" y="259" font-family="Noto Sans Mono CJK SC, DejaVu Sans Mono, monospace" font-size="8.8" font-weight="600" fill="#1C1C1A">4. 可选推送：通过 subscriptions/listen</text>
      <text x="412" y="274" font-family="Noto Sans Mono CJK SC, DejaVu Sans Mono, monospace" font-size="8.2" fill="#4A4944">notifications/tasks 携带完整任务状态</text>
      <line x1="565" y1="282" x2="565" y2="292" stroke="#4A4944" stroke-width="1"/>
      <polygon points="565,296 561,289 569,289" fill="#4A4944"/>
      <rect x="400" y="298" width="330" height="26" fill="#F5F4F0" stroke="#1C1C1A" stroke-width="1.1"/>
      <text x="412" y="315" font-family="Noto Sans Mono CJK SC, DejaVu Sans Mono, monospace" font-size="8.9" font-weight="700" fill="#1C1C1A">5. 终态：completed | failed | cancelled</text>
      <line x1="18" y1="346" x2="742" y2="346" stroke="#DEDDD6" stroke-width="0.8"/>
      <text x="18" y="361" font-family="Noto Sans Mono CJK SC, DejaVu Sans Mono, monospace" font-size="8.2" font-weight="600" fill="#6A6963">两大模式彻底淘汰长连接上的服务器反向 RPC，兼顾交互性与水平扩展</text>
      <text x="742" y="361" text-anchor="end" font-family="Noto Sans Mono CJK SC, DejaVu Sans Mono, monospace" font-size="8.2" font-weight="700" fill="#4A4944">SEP-2322 · SEP-2663</text>
    </svg>
  </div>
  <div class="mfig-fig-src">来源 · 依据 MCP 2026-07-28 MRTR 规范与 ext-tasks 官方扩展整理</div>
</figure>

### 多往返请求（MRTR — [SEP-2322](https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr)）

服务器从此**不得**再在长开流中主动发送 `elicitation/create`、`sampling/createMessage` 或 `roots/list`。改为在 `tools/call`、`prompts/get`、`resources/read`（仅限这三支方法）需要补充信息时，直接结束第一轮请求并返回 `InputRequiredResult`：

- **`inputRequests`**：以服务器自定义键标识的请求列表（仅限客户端在 `_meta.clientCapabilities` 明确声明支持的能力）。
- **`requestState`**：由服务器定义、对客户端完全不透明（opaque）的状态字符串，客户端重试时必须原封不动回传。规范特别强调：**服务器必须把收到的 `requestState` 视为攻击者可控输入**；只要影响鉴权或业务逻辑，**必须**用 **HMAC 或 AEAD** 保护完整性，并**建议**在其中嵌入用户身份（principal）、极短过期时间（TTL）及原始请求方法＋参数摘要，以防重放攻击。
- 同时因为 URL 模式 Elicitation 改为通过重试原请求＋`requestState` 获知结果，`2026-07-28` 顺势移除了 `2025-11-25` 引入的 **`notifications/elicitation/complete` 与 `elicitationId`**。

### 正式 Extensions 框架与重设计的 Tasks（[SEP-2663](https://modelcontextprotocol.io/extensions/tasks/overview)）

`ClientCapabilities` 与 `ServerCapabilities` 正式新增 `extensions` 字段，采用反向域名命名（如 `io.modelcontextprotocol/tasks`、`io.modelcontextprotocol/ui`、Skills over MCP），让专项生态能力独立演进、不让核心规范膨胀。

在 `SEP-2663` 下，原位于核心实验区的 Tasks 正式移入 `io.modelcontextprotocol/tasks` 扩展，并带来四项关键改进：
1. **服务器主动决定：** 只要客户端在 `_meta` 声明支持 `io.modelcontextprotocol/tasks`，服务器即可按实际耗时直接返回 `CreateTaskResult`（`resultType: "task"`），不再需要每次调用前单独开关。
2. **轮询取代阻塞：** 移除阻塞式 `tasks/result` 与 `tasks/list`，改由客户端按 `pollIntervalMs` 轮询 `tasks/get`。
3. **中途输入改走 `tasks/update`：** 当任务进入 `status: "input_required"`，客户端从 `tasks/get` 读取 `inputRequests`，收集完答案后调用 `tasks/update` 送回。
4. **可选实时推送：** 服务器也可通过 `subscriptions/listen` 推送携带完整任务状态的 `notifications/tasks`，省去轮询开销。

---

## 三、Streamable HTTP 全面云原生化：`subscriptions/listen` 与请求头路由（`SEP-2575`、`SEP-2243`）

对于把 MCP 部署在 Envoy、NGINX、Cloudflare、Kong 或企业 API Gateway 后的平台工程师来说，`2026-07-28` 的 Streamable HTTP 演进堪称梦幻更新：

- **单一 `POST` 端点统一天下：** 移除旧版 `GET /mcp` SSE 端点及 `resources/subscribe` / `resources/unsubscribe`，全部统一为 **`POST subscriptions/listen`**（[规范](https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/subscriptions)）。客户端显式勾选想订阅的事件（`toolsListChanged`、`promptsListChanged`、`resourcesListChanged`、`resourceSubscriptions`）；服务器**必须**先返回 `notifications/subscriptions/acknowledged`，并为每条通知标注 `_meta["io.modelcontextprotocol/subscriptionId"]`（即发起请求的 JSON-RPC ID）。而单笔请求专属的 `notifications/progress` 与 `notifications/message` 仍只走原请求自己的响应流，绝不混流。
- **移除 SSE 断点续传（`Last-Event-ID`）：** 服务器不再维护事件重放缓冲区。若单笔响应的 SSE 流中途断开，该笔请求视为丢失，客户端**必须**换新请求 ID 重发；在 HTTP 上，客户端直接关闭 SSE 流即代表取消该笔请求（无需另发 `notifications/cancelled`）。规范同时建议服务器返回 `X-Accel-Buffering: no` 防止反向代理缓冲 SSE，并定期发送 SSE 注释行（`:\r\n`）保活。
- **强制路由请求头与自定义 `x-mcp-header`（[SEP-2243](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2243)）：** 每笔 Streamable HTTP `POST` 都**必须**携带 `MCP-Protocol-Version` 与 `Mcp-Method`，调用 `tools/call`、`resources/read`、`prompts/get` 时还必填 `Mcp-Name`。更强的是，服务器可以在工具的 `inputSchema` 中为静态可达的基础类型参数（限 `string`、`integer`、`boolean`，不可用于 `number` 或 `items`/`oneOf`/`$ref` 内部）添加 `"x-mcp-header": "Region"`，合规 HTTP 客户端就**必须**把该参数值自动映射为 `Mcp-Param-Region` 请求头！遇到中文或非安全 ASCII 字符时，则采用统一的 Base64 哨兵格式编码：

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

服务器**必须**在解码 `=?base64?...?=` 后，校验所有请求头与 JSON Body 完全一致；若不一致必须返回 HTTP `400 Bad Request` 与 **`HeaderMismatchError`（`-32020`）**。

---

## 四、缓存、可观测性、Schema 松绑与错误码分段治理

除核心架构外，`2026-07-28` 还有四项在生产环境中极有价值的细节增强：

1. **强制缓存提示（`ttlMs` & `cacheScope` — [SEP-2549](https://modelcontextprotocol.io/specification/2026-07-28/server/utilities/caching)、PR #2855）＋ 确定性 `tools/list` 排序：**
   `server/discover`、`tools/list`、`prompts/list`、`resources/list`、`resources/read`、`resources/templates/list` 的所有 `"complete"` 响应现在**必须**包含 `ttlMs`（毫秒新鲜度提示，`>= 0`）与 `cacheScope`（所有人共享的 `"public"`，或限同一鉴权上下文的 `"private"`）。客户端在按需访问时判断 `now < t_received + ttlMs`，收到 `list_changed` 立即失效，且绝不可缓存 MRTR 重试结果。结合“服务器**建议**以固定确定性顺序返回 `tools/list`”的新规，上游 LLM 的 **Prompt Cache 命中率**也能显著提升！
2. **完整 JSON Schema 2020-12 与任意 `structuredContent`（[SEP-2106](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2106)、PR #2710）：**
   `inputSchema` / `outputSchema` 正式支持全部 JSON Schema 2020-12 关键字；`structuredContent` 不再限于 JSON 对象，可直接返回数组或标量；`schema.json` 也修复了此前生成器误把 `minimum`/`maximum`/`default` 标成 `integer` 而非 `number` 的缺陷。安全方面，规范明文**禁止默认自动抓取外部网络 `$ref`**（防御 SSRF），并建议对 `anyOf`/`oneOf`/`allOf` 校验设置深度与耗时上限（防御 Schema DoS）。
3. **正式纳入 OpenTelemetry 追踪字段（[SEP-414](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/414)）：**
   在 `_meta` 中特批保留无前缀的 `traceparent`、`tracestate`、`baggage`，遵循 W3C Trace Context 与 Baggage 标准，让跨 Agent 与工具服务器的分布式链路追踪无缝贯通。
4. **错误码分段治理（`-32020`..`-32099`）与资源不存在改为 `-32602`（[SEP-2164](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2164)）：**

| 错误码 | `2026-07-28` 定义与状态 | 含义与迁移注意事项 |
| :--- | :--- | :--- |
| **`-32000`..`-32019`** | 存量实现自定义区（Legacy） | 现有 SDK 沿用不中断；新错误码禁止再分配于此区间 |
| **`-32020`** | `HeaderMismatchError` | HTTP 请求头（`MCP-Protocol-Version`、`Mcp-Method`、`Mcp-Name`、`Mcp-Param-*`）与 Body 不符（由草案 `-32001` 重新编号） |
| **`-32021`** | `MissingRequiredClientCapabilityError` | 服务器所需能力未出现在 `_meta.clientCapabilities`（由草案 `-32003` 重新编号） |
| **`-32022`** | `UnsupportedProtocolVersionError` | 附 `data.supported` 版本列表供客户端降版重试（由草案 `-32004` 重新编号） |
| **`-32602`** | Invalid Params（标准 JSON-RPC） | 同时用于 **Resource Not Found**（取代退役的 `-32002`）以及缺少必填 `_meta` 字段 |
| **`-32002` / `-32042`** | 已退役（禁止再发出） | 旧版资源不存在（`-32002`，客户端仍建议兼容接收）与 `2025-11-25` URL Elicitation 错误码（`-32042`） |

---

## 五、OAuth 2.1 安全加固、正式弃用清单与 12 个月淘汰政策

过去一年几乎所有实现方都反馈“授权（Authorization）是最耗时的集成环节”。`2026-07-28` 一举修补了三个实战漏洞，并明确了长期客户端注册路线：

- **RFC 9207 `iss` 参数强制校验（[SEP-2468](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2468)）：** 授权服务器应在回调中返回 `iss`，MCP 客户端兑换授权码前**必须**核对 `iss` 与此前记录的发行者一致，彻底封堵授权服务器混淆攻击（Mix-up Attack）。
- **客户端凭证严格绑定发行者（[SEP-2352](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2352)）：** 持久化保存的客户端凭证**必须**以授权服务器的 `issuer` 为键隔离，绝不可跨站复用；若受保护资源元数据更换了授权服务器，客户端必须重新注册。
- **DCR 必填 `application_type`（[SEP-837](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/837)）：** 使用动态注册时，客户端必须明确指定 `"native"`（桌面／移动／CLI／localhost）或 `"web"`，根治 OIDC 服务器默认 `"web"` 导致本地 CLI `localhost` 回调被拒的老毛病。
- **弃用 DCR、全面转向 Client ID Metadata Documents（[PR #2858](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2858)）：** 采用 CIMD 后，`client_id` 本身就是一个自托管的 HTTPS JSON 文档网址，跨不同授权服务器完全可移植、无需重复动态注册。客户端注册优先级定为：**预先注册 → CIMD → DCR 兜底 → 提示用户输入**。

### 正式 12 个月功能生命周期与弃用登记表（`SEP-2596`、`SEP-2577`）

除了通过 **[SEP-1850](https://github.com/modelcontextprotocol/specification/pull/1850)** 正式化 `seps/` 目录的 PR 评审流程外，`2026-07-28` 经由 **[Feature Lifecycle & Deprecation Policy](https://modelcontextprotocol.io/community/feature-lifecycle)** 确立 `Active → Deprecated → Removed` 三态治理，保证**至少 12 个月弃用缓冲期**（仅在无就地缓解手段的活跃安全风险下，才可经核心维护者批准缩短至不少于 90 天），并要求 Tier 1 SDK 添加原生弃用注解与运行时警告：

| 正式弃用功能 | SEP / PR | 弃用起始版 | 官方建议迁移路径 | 最早可移除时间 |
| :--- | :--- | :--- | :--- | :--- |
| **Roots** | [SEP-2577](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2577) | `2026-07-28` | 改由工具参数、资源 URI 或服务器配置传递目录与文件路径 | `2027-07-28`（含）之后的首个版本 |
| **Sampling** | [SEP-2577](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2577) | `2026-07-28` | 直接对接 LLM Provider API | `2027-07-28`（含）之后的首个版本 |
| **Logging** | [SEP-2577](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2577) | `2026-07-28` | `stdio` 输出至 `stderr`，远程服务改用 OpenTelemetry | `2027-07-28`（含）之后的首个版本 |
| **Dynamic Client Registration（RFC 7591）** | [PR #2858](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2858) | `2026-07-28` | 改用 [Client ID Metadata Documents](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/client-registration#client-id-metadata-documents)（CIMD） | `2027-07-28`（含）之后的首个版本 |
| **`includeContext`: `"thisServer"` / `"allServers"`** | [SEP-2596](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2596) | `2025-11-25` | 省略该字段或设为 `"none"` | 随 Sampling 同步移除 |
| **HTTP+SSE 旧版传输** | [SEP-2596](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2596) | `2025-03-26` | 迁移至 [Streamable HTTP](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http) | SEP-2596 定稿后三个月 |

---

## 六、双时代兼容性模拟器与升级检查清单

庞大生态不可能一夜切换，因此 `2026-07-28` 明确定义了 **新版（Modern）**、**旧版（Legacy，`2025-11-25` 及以前）** 与 **双时代（Dual-era）** 三类实现。在下方交互模拟器中自由组合两端版本、传输协议与异常场景，直接看懂官方 3×3 兼容矩阵与报文轨迹！

<section class="m728-lab" data-m728-negotiator data-lang="zh-hans" aria-labelledby="m728-lab2-title">
  <div class="m728-lab-head">
    <div>
      <span class="m728-lab-kicker">LIVE INTERACTIVE LAB // 02 · 双时代版本协商与错误码模拟器</span>
      <h3 class="m728-lab-title" id="m728-lab2-title">实测 Modern、Dual-era 与 Legacy 在 HTTP 与 stdio 下的连接行为</h3>
      <p class="m728-lab-sub">切换 Client 时代、Server 时代、传输协议及各类错误／MRTR 场景，立即查看兼容结论、HTTP 状态码、JSON-RPC 错误码与分步报文轨迹。</p>
    </div>
    <span class="m728-lab-badge">INTERACTIVE · HTML/CSS/JS</span>
  </div>
  <div class="m728-sim-controls">
    <div class="m728-sim-group">
      <label class="m728-sim-label" for="m728-sel-client-hans">CLIENT 时代</label>
      <select class="m728-sim-select" id="m728-sel-client-hans" data-m728-sel="client">
        <option value="dual" selected>Dual-era 双时代（2026-07-28 + 2025-11-25）</option>
        <option value="modern">Modern 纯新版（2026-07-28）</option>
        <option value="legacy">Legacy 纯旧版（2025-11-25）</option>
      </select>
    </div>
    <div class="m728-sim-group">
      <label class="m728-sim-label" for="m728-sel-server-hans">SERVER 时代</label>
      <select class="m728-sim-select" id="m728-sel-server-hans" data-m728-sel="server">
        <option value="modern" selected>Modern 纯新版（2026-07-28）</option>
        <option value="dual">Dual-era 双时代（两者并行）</option>
        <option value="legacy">Legacy 纯旧版（2025-11-25）</option>
      </select>
    </div>
    <div class="m728-sim-group">
      <label class="m728-sim-label" for="m728-sel-transport-hans">传输协议</label>
      <select class="m728-sim-select" id="m728-sel-transport-hans" data-m728-sel="transport">
        <option value="http" selected>Streamable HTTP</option>
        <option value="stdio">stdio（本地子进程）</option>
      </select>
    </div>
  </div>
  <div class="m728-scenario-bar" role="group" aria-label="协议边界场景">
    <span class="m728-scenario-label">测试场景：</span>
    <button type="button" class="m728-pill" data-m728-scenario="happy" aria-pressed="true">正常连接</button>
    <button type="button" class="m728-pill" data-m728-scenario="version-mismatch" aria-pressed="false">版本不符（-32022）</button>
    <button type="button" class="m728-pill" data-m728-scenario="header-mismatch" aria-pressed="false">请求头不符（-32020）</button>
    <button type="button" class="m728-pill" data-m728-scenario="missing-cap" aria-pressed="false">缺少能力（-32021）</button>
    <button type="button" class="m728-pill" data-m728-scenario="mrtr" aria-pressed="false">MRTR 表单往返</button>
  </div>
  <div class="m728-verdict" data-m728-verdict>
    <span class="m728-verdict-badge" data-m728-verdict-badge>完全兼容 · 新版无状态模式</span>
    <p class="m728-verdict-copy" data-m728-verdict-copy></p>
  </div>
  <div class="m728-trace-list" data-m728-trace></div>
  <div class="m728-lab-foot">
    <span>LAB 02 · 依据官方 VERSIONING.MD 3×3 兼容矩阵与正式错误码表</span>
    <span>建议试玩：Dual-era Client 连 Legacy Server 时 HTTP 与 stdio 的不同回退策略</span>
  </div>
</section>

### 开发者升级实战清单（四大 Tier 1 SDK 同步就绪）

官方 **TypeScript、Python、Go、C#** 四大 Tier 1 SDK 已在发布当日全面支持 `2026-07-28`（**Rust SDK** 亦已进入 Beta）。正式升级前可按角色逐项核对：

- **如果你维护 MCP Server：**
  1. 实现 `server/discover`，并在六大可缓存端点补齐 `resultType: "complete"`、`ttlMs` 与 `cacheScope`；确保 `tools/list` 返回顺序固定确定。
  2. 移除 `Mcp-Session-Id` 状态表、`GET /mcp`、`ping`、`logging/setLevel` 与 SSE `Last-Event-ID` 缓冲区；跨调用状态改为工具返回显式 Handle 传递。
  3. 校验 `MCP-Protocol-Version`、`Mcp-Method`、`Mcp-Name` 与 `Mcp-Param-*` 请求头是否与 JSON Body 一致（不符返 HTTP `400` + `-32020`）。
  4. 将执行中 `elicitation/create` 改为 MRTR（`resultType: "input_required"` + HMAC/AEAD 保护的 `requestState`）；长任务迁移至 `io.modelcontextprotocol/tasks`。
  5. 资源不存在改回 `-32602`，且仅在请求携带 `io.modelcontextprotocol/logLevel` 时才发送 `notifications/message`。
- **如果你维护 MCP Client / Host：**
  1. 每笔请求必填 `_meta["io.modelcontextprotocol/protocolVersion"]` 与 `clientCapabilities`（并附上 `clientInfo`）；Streamable HTTP 补齐 `Mcp-Method`、`Mcp-Name` 与 `x-mcp-header`（`Mcp-Param-*`）。
  2. 支持多态 `resultType`（旧版省略默认 `"complete"`、支持 `"input_required"` 的 MRTR 重试循环，以及声明 `tasks` 扩展时处理 `"task"`）。
  3. 实现双时代降级逻辑：stdio 先探测 `server/discover`、HTTP 检查 `400` Body 再回退 `initialize`，并按 Origin／进程缓存探测结果。
  4. 落实 `ttlMs` 与 `cacheScope` 缓存隔离（绝不跨 Token 共享 `"private"`），并接入 `subscriptions/listen` 实时失效缓存。
  5. 补上 RFC 9207 `iss` 校验、按 `issuer` 隔离存储 OAuth 凭证，并优先采用 Client ID Metadata Documents（CIMD）。

<p class="mfig-source-note"><span class="mfig-source-label">深度阅读 // MCP 动态工具架构</span> <a href="/zh-hans/blog/2026/12-dynamic-tool-loading-agents/">高效应用上下文与 KV Cache 的动态加载工具方法</a> — 结合 MCP Client Best Practices（<code>2026-07-28</code>）与 Progressive Disclosure 规范，以冻结 3 元工具（<code>search_tools</code> + <code>get_tool_details</code> + <code>call_tool</code>）搭配尾端追加机制，在 OpenAI、Anthropic、vLLM 与 SGLang 上 100% 保留 KV Cache。</p>

<p class="mfig-source-note"><span class="mfig-source-label">完整官方原文参考链接</span> <a href="https://modelcontextprotocol.io/specification/2026-07-28/changelog">2026-07-28 官方变更日志</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28">2026-07-28 规范首页</a> · <a href="https://blog.modelcontextprotocol.io/posts/2026-07-28/">MCP 官方发布公告</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/basic/versioning">版本与双时代兼容规范</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr">MRTR 多往返请求（SEP-2322）</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/subscriptions">订阅机制（<code>subscriptions/listen</code>）</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http">Streamable HTTP 与请求头路由（SEP-2243）</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/server/discover"><code>server/discover</code> 发现规范</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/server/utilities/caching">缓存模型（SEP-2549）</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/client-registration">OAuth 客户端注册与 CIMD</a> · <a href="https://modelcontextprotocol.io/extensions/tasks/overview">Tasks 官方扩展（SEP-2663）</a> · <a href="https://modelcontextprotocol.io/community/feature-lifecycle">功能生命周期政策（SEP-2596）</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/deprecated">弃用功能登记表</a></p>
<script defer src="/js/mcp-2026-07-28-spec-demo.js"></script>
