---
title: "无状态 MCP（2026-07-28）一次看懂：为什么告别 Session、MRTR 如何工作，以及如何用纯 HTTP 水平扩展"
description: "好懂又详细的 MCP 2026-07-28 无状态核心工程深度解析：附上压缩后的官方拓扑图、两组交互式 HTML/CSS/JS 模拟实验室、单色架构解构图，以及完整迁移检查清单。"
pubDate: 2026-11-30T04:07:12+01:00
category: "AI"
tags: ["MCP", "Architecture", "HTTP", "Distributed Systems", "AI Agents", "Protocol"]
keywords: ["无状态 MCP", "MCP 2026-07-28", "Model Context Protocol (MCP)", "MRTR", "水平扩展", "分布式系统", "L7 负载均衡", "Agent 系统架构", "AI 工程师", "资深后端架构"]
featured: false
author: "Alex.Hsiao"
readTime: "12 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "无状态 MCP 2026-07-28 编辑风格单色架构封面图，展示自包含 HTTP POST 请求携带 Mcp-Method 与 Mcp-Name 请求头，经由标准 L7 负载均衡器分发至 Node A、Node B 与 Edge/FaaS 节点"
---

# 无状态 MCP（2026-07-28）一次看懂：为什么告别 Session、MRTR 如何工作，以及如何用纯 HTTP 水平扩展

如果你曾在 2025 年把远程 **Model Context Protocol（MCP）** 服务端送上生产环境，大概率撞过一堵非常尴尬的运维高墙：虽然外面套着 HTTP，骨子里却像一条有状态的桌面端管道。每个客户端都必须先完成多步 `initialize` 握手、记住服务端签发的 `Mcp-Session-Id`，随后靠粘性路由（Sticky Session）死死绑在同一台实例上（或者额外维护一套 Redis 共享 Session Store），甚至还得一直撑住一条 SSE 长连接，只为了防备服务端中途想反问用户一个问题。

用一个贴近日常的比喻，就能立刻看懂 **“有状态”和“无状态”MCP 的本质差距**：

- **过去的有状态 MCP（`2025-11-25`）就像“绑定专属服务员的预约餐桌”**：点咖啡前，你得先在前台登记领桌号（`Mcp-Session-Id`），接下来只能找*那一位*记住你偏好的服务员点单。只要这位服务员去换班（Kubernetes Pod 重启、自动扩缩容切流，或 Cloudflare Worker / AWS Lambda 休眠冷启动），下一位服务员盯着你的桌号，只能回你一句 **`404 Session Not Found`**。
- **现在的无状态 MCP（`2026-07-28`）则是“写满信息的现代自包含点单票”**：每次 `POST /mcp` 都自带协议版本、客户端身份、支持能力（`_meta`）以及给网关直读的路由请求头（`Mcp-Method`、`Mcp-Name`）。把这张单子递给任何普通 Round-Robin 负载均衡器后面的*任意一位*咖啡师都能立即出餐——零握手、零粘性会话、零共享 Session 存储。

<div class="smcp-tldr">
  <span class="smcp-tldr-kicker">30 秒重点总览 // MCP 2026-07-28 正式规范</span>
  <h3 class="smcp-tldr-title">无状态 MCP 到底改了什么？</h3>
  <p>于 <strong>2026 年 5 月 21 日</strong>发布 Release Candidate、并于 <strong>2026 年 7 月 28 日</strong>正式定稿（Tier 1 SDK 月下载量逼近 <strong>5 亿次</strong>，TypeScript 与 Python SDK 各自突破 <strong>10 亿总下载量</strong>），MCP <code>2026-07-28</code> 从双向有状态协议正式转型为<strong>无状态 HTTP 请求／响应协议</strong>。六大核心 SEP 联手移除 <code>initialize</code> 握手（<code>SEP-2575</code>）与 <code>Mcp-Session-Id</code>（<code>SEP-2567</code>）、以<strong>多轮往返请求 MRTR</strong> 取代常驻 SSE 反问（<code>SEP-2322</code>）、强制要求 <code>Mcp-Method</code>／<code>Mcp-Name</code> 路由头（<code>SEP-2243</code>）、为列表响应引入 <code>ttlMs</code> 与 <code>cacheScope</code> 缓存（<code>SEP-2549</code>），并将 W3C 分布式追踪写入标准 <code>_meta</code>（<code>SEP-414</code>）。</p>
</div>

<p class="mfig-source-note"><span class="mfig-source-label">官方原文链接</span> <a href="https://blog.modelcontextprotocol.io/posts/2026-07-28/">官方 2026-07-28 正式发布博客</a> · <a href="https://blog.modelcontextprotocol.io/posts/2026-07-28-release-candidate/">官方 2026-07-28 RC 深度解读</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28">MCP 2026-07-28 正式规范</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/changelog">完整变更日志</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http">Streamable HTTP 传输规范</a> · <a href="https://blog.modelcontextprotocol.io/posts/2025-12-19-mcp-transport-future/">MCP 传输层演进蓝图</a></p>

在逐项拆解协议细节之前，先动手体验下方的 **交互实验室 01**！切换 **`2025-11-25` 有状态模式**与 **`2026-07-28` 无状态模式**，依次发送 `tools/list`、`tools/call` 或两轮 MRTR 确认请求，再点击 **“重启 Pod A”** 或 **“Serverless 冷启动”**，直观对比有状态架构如何在云端弹性伸缩下瞬间报 `404`，而无状态 MCP 始终稳定返回 `200 OK`。

<section class="smcp-lab" data-smcp-sim data-lang="zh-hans" aria-labelledby="smcp-lab1-title">
  <div class="smcp-lab-head">
    <div>
      <span class="smcp-lab-kicker">交互模拟实验室 // 01 · 拓扑与负载均衡器模拟器</span>
      <h3 class="smcp-lab-title" id="smcp-lab1-title">有状态（2025-11-25）vs. 无状态（2026-07-28）：实测节点重启与 Serverless 冷启动</h3>
      <p class="smcp-lab-sub">自由切换协议版本、注入生产故障，并实时查看符合官方规范的 HTTP 请求头与 JSON-RPC 报文。</p>
    </div>
    <span class="smcp-lab-badge">交互实验 · HTML/CSS/JS</span>
  </div>
  <div class="smcp-controls">
    <div class="smcp-controls-split">
      <div>
        <span class="smcp-section-label">1. 选择协议模式</span>
        <div class="smcp-chip-row" role="group" aria-label="选择 MCP 协议模式">
          <button type="button" class="smcp-chip" data-smcp-mode="stateful" aria-pressed="false">2025-11-25 · 有状态（粘性 Session）</button>
          <button type="button" class="smcp-chip" data-smcp-mode="stateless" aria-pressed="true">2026-07-28 · 无状态（任意节点）</button>
        </div>
      </div>
      <div>
        <span class="smcp-section-label">2. 注入生产环境故障</span>
        <div class="smcp-chip-row" role="group" aria-label="注入基础设施故障">
          <button type="button" class="smcp-chip smcp-chip--chaos" data-smcp-fault="kill-a" aria-pressed="false">重启 Pod A</button>
          <button type="button" class="smcp-chip smcp-chip--chaos" data-smcp-fault="edge" aria-pressed="false">Serverless 冷启动模式</button>
          <button type="button" class="smcp-chip" data-smcp-fault="reset">重置集群</button>
        </div>
      </div>
    </div>
    <span class="smcp-section-label">3. 通过 Streamable HTTP 发送 JSON-RPC 请求</span>
    <div class="smcp-chip-row" role="group" aria-label="发送 MCP RPC 请求">
      <button type="button" class="smcp-chip" data-smcp-rpc="init">initialize / server/discover</button>
      <button type="button" class="smcp-chip" data-smcp-rpc="list">tools/list</button>
      <button type="button" class="smcp-chip" data-smcp-rpc="call">tools/call (search)</button>
      <button type="button" class="smcp-chip" data-smcp-rpc="elicit">tools/call (delete_files · 反问 / MRTR)</button>
    </div>
  </div>
  <div class="smcp-topo">
    <div class="smcp-topo-top">
      <div class="smcp-box">MCP 客户端 / AGENT</div>
      <span class="smcp-arrow">→</span>
      <div class="smcp-box smcp-box--lb">L7 负载均衡器 / API 网关</div>
    </div>
    <div class="smcp-route-banner" data-smcp-route>—</div>
    <div class="smcp-nodes" data-smcp-nodes></div>
    <div class="smcp-store-bar" data-smcp-store>—</div>
  </div>
  <div class="smcp-metrics">
    <div class="smcp-metric smcp-metric--ink">
      <span class="smcp-metric-k">当前规范</span>
      <span class="smcp-metric-v" data-smcp-m="mode">2026-07-28</span>
    </div>
    <div class="smcp-metric">
      <span class="smcp-metric-k">已发请求</span>
      <span class="smcp-metric-v" data-smcp-m="reqs">0</span>
    </div>
    <div class="smcp-metric">
      <span class="smcp-metric-k">成功率</span>
      <span class="smcp-metric-v" data-smcp-m="rate">—</span>
    </div>
    <div class="smcp-metric">
      <span class="smcp-metric-k">Session 存储读写</span>
      <span class="smcp-metric-v" data-smcp-m="ops">0</span>
    </div>
  </div>
  <div class="smcp-wire-grid">
    <div class="smcp-wire-box">
      <div class="smcp-wire-head"><span>CLIENT → SERVER（请求报文）</span><span>POST /mcp</span></div>
      <pre class="smcp-wire-pre" data-smcp-wire-req>// 点击上方任意 RPC 按钮查看完整 HTTP 请求头与 JSON-RPC 报文</pre>
    </div>
    <div class="smcp-wire-box">
      <div class="smcp-wire-head"><span>SERVER → CLIENT（服务端响应）</span><span data-smcp-wire-status>待命</span></div>
      <pre class="smcp-wire-pre" data-smcp-wire-res>// 实时响应状态码、请求头与 resultType 将显示在此</pre>
    </div>
  </div>
  <p class="smcp-note" data-smcp-note></p>
  <div class="smcp-log" data-smcp-log aria-label="模拟请求日志"></div>
  <div class="smcp-lab-foot">
    <span>实验室 01 · 严格对齐 MCP 2026-07-28 STREAMABLE HTTP 规范</span>
    <span>建议体验：切到有状态 → INITIALIZE → 重启 POD A → 调用 TOOLS/CALL</span>
  </div>
</section>

---

## 1. 官方拓扑大改版：为什么粘性路由与共享 Session Store 全部消失？

请看下方这张随 `2026-07-28` Release Candidate 发布的 **官方 MCP 拓扑对比图**（已压缩为超轻量的 `12.9 KB` AVIF）。左侧所有标为橙黄色虚线的沉重组件——负载均衡器下的 **Sticky route（粘性路由）**，以及所有 MCP 服务端共同依赖的 **Shared session store（共享 Session 存储）**——在右侧的 `2026-07-28` 架构中被彻底移除。

<figure class="fig">
  <img src="/images/stateless-mcp/fig01-official-stateless-topology.avif" alt="官方 MCP 2026-07-28 拓扑对比图：左侧 2025-11-25 依赖负载均衡器粘性路由与共享 Session Store；右侧 2026-07-28 任意请求可直接分发至三个 MCP 服务端实例且无需 Session Store" width="1520" height="712" loading="lazy" />
  <figcaption>官方 MCP 拓扑演进图（压缩后仅 12.9 KB AVIF）。左侧（<code>2025-11-25</code>）：客户端被粘性路由固定在单个实例，且集群背后必须维护共享 Session 存储。右侧（<code>2026-07-28</code>）：普通负载均衡器可将任意请求分发至任意健康的 MCP 服务端实例，实现“Any request, any instance”。来源：<a href="https://blog.modelcontextprotocol.io/posts/2026-07-28-release-candidate/">Model Context Protocol 官方博客（2026-07-28 RC）</a>。</figcaption>
</figure>

这两项底层 SEP 联手完成了这次架构瘦身：

1. **移除 `initialize`／`notifications/initialized` 握手流程（[SEP-2575](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2575)）：** 过去协议版本、客户端身份与客户端能力仅在建连时交换一次，并驻留在服务端内存中。现在改为**每个请求都在 `params._meta` 中自行携带**（`io.modelcontextprotocol/protocolVersion`、`io.modelcontextprotocol/clientCapabilities`、`io.modelcontextprotocol/clientInfo`）；服务端也会在响应 `_meta` 中返回 `io.modelcontextprotocol/serverInfo`。
   - 如果客户端想提前了解服务端支持的版本与扩展，可以调用新增的必选 RPC **`server/discover`**——但在 Streamable HTTP 上它**完全可选**，客户端第一条请求就能直接发 `tools/call`！
   - 若版本不兼容，服务端返回 HTTP `400 Bad Request` 及 `UnsupportedProtocolVersionError`（JSON-RPC 错误码 **`-32022`**），列出 `supported` 版本清单供客户端立即重试。
   - 同时移除了 `ping`、`logging/setLevel`、`notifications/roots/list_changed` 与 SSE 断点续传（`Last-Event-ID`）；日志级别改为单次请求通过 `_meta["io.modelcontextprotocol/logLevel"]` 按需指定。
2. **移除 `Mcp-Session-Id` 与协议级 Session（[SEP-2567](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2567)）：** `Mcp-Session-Id` 请求头退出历史舞台，且列表端点（`tools/list`、`resources/list`、`prompts/list`）不再随单条连接变化。任何容器、Kubernetes Pod、AWS Lambda 或 Cloudflare Worker Isolate 都能独立响应。

### 报文前后对比（官方真实示例）

对比调用同一个 `search` 工具，升级前后在网络上的真实差异：

**过去（`2025-11-25` — 两次往返 + 绑定 `Mcp-Session-Id`）：**

```http
# 第 1 轮：强制先执行 initialize 握手
POST /mcp HTTP/1.1
Content-Type: application/json

{"jsonrpc":"2.0","id":1,"method":"initialize",
 "params":{"protocolVersion":"2025-11-25","capabilities":{},
           "clientInfo":{"name":"my-app","version":"1.0"}}}

# 第 2 轮：后续每次调用必须附带 Mcp-Session-Id 发回同一节点
POST /mcp HTTP/1.1
Mcp-Session-Id: 1868a90c-3a3f-4f5b
Content-Type: application/json

{"jsonrpc":"2.0","id":2,"method":"tools/call",
 "params":{"name":"search","arguments":{"q":"otters"}}}
```

**现在（`2026-07-28` — 单次自包含请求，任意服务端实例皆可处理）：**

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

冷启动直接省掉一整轮握手往返，也彻底告别了为了校验会话而高频访问 Redis 的开销。

---

## 2. “协议无状态，应用可有状态”：显式 Handle 模式（Explicit Handle Pattern）

听到“无状态 MCP”，几乎每位工程师都会立刻追问：

> *“等等——我的 MCP 服务端要控制无头浏览器、维护购物车，或者执行多步数据库查询。Session 没了，跨调用状态怎么保存？”*

官方的回答干脆利落，也正是 REST 和现代 HTTP API 沉淀二十年的铁律：**将“传输协议状态”与“业务应用状态”解耦，改用服务端显式签发的 Handle（Explicit Handle）。**

<figure class="fig">
  <img src="/images/stateless-mcp/fig02-official-handle-pattern.avif" alt="官方 MCP 显式 Handle 模式时序图：模型调用 create_basket()，MCP 服务端返回 basket_id 为 b_123，随后模型将 basket_id 作为普通参数传回 add_item()" width="1280" height="722" loading="lazy" />
  <figcaption>官方显式 Handle 模式时序图（压缩后仅 8.3 KB AVIF）。状态不再隐藏于传输层 Session，而是由工具显式签发标识符（如 <code>"b_123"</code>）存入业务数据库，再让模型作为普通参数传回后续工具调用。来源：<a href="https://blog.modelcontextprotocol.io/posts/2026-07-28-release-candidate/">Model Context Protocol 官方博客（2026-07-28 RC）</a>。</figcaption>
</figure>

MCP 核心维护者在两篇官方文章中强调，这一模式**不仅是妥协替代，实际上比隐藏式 Session 更强大**：

- **模型真正能“看见”状态：** 当状态被暗藏在 `Mcp-Session-Id` 里时，LLM 很难同时对比两个购物车、并行控制两个浏览器标签页，或把服务端 A 创建的资源交给服务端 B 继续编排。
- **显式 Handle 让跨工具协作极度顺滑：** 当 `basket_id: "b_123"` 或 `browser_id: "tab_9"` 成为显式工具参数，模型可以清晰推理和传递多组 Handle；而且由于状态存储在 Postgres、DynamoDB 或 Durable Objects 中，即便对话中途容器重启也不会丢状态。

---

## 3. 没有长连接，服务端如何中途反问用户？认识 MRTR（多轮往返请求）

把 MCP 改造成无状态，技术上最难啃的骨头只有一个：**当工具执行到一半，需要向用户请求“二次确认”或“补充参数”时怎么办？**

设想 Agent 调用 `delete_files`，或者准备创建一个月费 \$25 的云数据库。服务端在真正扣费或删文件前，必须先问用户：*“确认删除这 3 个文件吗？”*

在 `2025-11-25`，服务端只能一直撑住 HTTP SSE 响应流不关闭，中途反向发送 `elicitation/create`、`sampling/createMessage` 或 `roots/list` 给客户端。一旦部署在 Serverless 上（空闲连接很快超时），或者用户思考 30 秒期间 Pod 发生滚动重启，整条流立刻中断报错。

MCP `2026-07-28` 用两项 SEP 彻底解决了这一难题：

1. **仅限处理请求期间发起（[SEP-2260](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2260)）：** 强制要求服务端**只能在积极处理某条客户端请求的过程中**发起反问，绝不允许凭空弹窗——每次用户确认都严格对应某次明确触发的调用。
2. **多轮往返请求 MRTR（[SEP-2322](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2322)）：** 服务端从此不再发起反向 JSON-RPC 请求！相反，**所有 MCP 响应结果现在都必须包含 `resultType` 字段**：
   - `"complete"`：正常完成的结果。
   - `"input_required"`：返回 `InputRequiredResult`，附带需要用户回答的 `inputRequests` 与一段不透明的断点状态 `requestState`（例如 Base64 编码或签名的上下文），然后**立即干净关闭当前 HTTP 连接**！

<figure class="mfig-fig">
  <figcaption>
    <div class="mfig-tag">FIG 03 // 多轮往返请求（MRTR）机制对比</div>
    <div class="mfig-fig-title">为什么中途确认不再需要保持长连接 SSE？</div>
    <p class="mfig-fig-sub">第 1 轮在 Pod A 干净结束并返回 requestState；等用户在本地确认完毕，第 2 轮可直接由 Pod B 接手完成并返回 resultType: "complete"。</p>
  </figcaption>
  <div class="mfig-scroll">
    <svg class="mfig-svg" viewBox="0 0 760 404" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="对比 2025-11-25 长连接 SSE 反问与 2026-07-28 无状态 MRTR 两轮往返流程">
      <rect x="1" y="1" width="758" height="402" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.7"/>
      <text x="24" y="28" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif">过去（2025-11-25）— 服务端必须长时间保持 SSE 连接等待用户回复</text>
      <rect x="24" y="42" width="128" height="68" fill="#E8E7E1" stroke="#8F8E88" stroke-width="0.8"/>
      <text x="88" y="80" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1C1C1A" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif">客户端 / Host</text>
      <rect x="608" y="42" width="128" height="68" fill="#E8E7E1" stroke="#8F8E88" stroke-width="0.8"/>
      <text x="672" y="80" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1C1C1A" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif">Pod A（绑定节点）</text>
      <line x1="152" y1="60" x2="600" y2="60" stroke="#4A4944" stroke-width="1.0"/>
      <polygon points="600,56 607,60 600,64" fill="#4A4944"/>
      <text x="380" y="54" text-anchor="middle" font-size="9.5" font-weight="600" fill="#4A4944" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif">1. POST tools/call（SSE 流保持打开）</text>
      <line x1="608" y1="90" x2="160" y2="90" stroke="#65645E" stroke-width="1.0" stroke-dasharray="4 3"/>
      <polygon points="160,86 153,90 160,94" fill="#65645E"/>
      <text x="380" y="84" text-anchor="middle" font-size="9.5" font-weight="600" fill="#65645E" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif">2. 服务端反向通过 SSE 推送 elicitation/create</text>
      <rect x="190" y="118" width="380" height="22" fill="#E8E7E1" stroke="#B0AFA9" stroke-width="0.7" stroke-dasharray="3 2"/>
      <text x="380" y="133" text-anchor="middle" font-size="9.5" font-weight="600" fill="#4A4944" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif">只要 Pod 重启或切流 → 流中断、调用失败</text>
      <line x1="24" y1="154" x2="736" y2="154" stroke="#DEDDD6" stroke-width="0.8"/>
      <text x="24" y="176" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#1C1C1A" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif">现在（2026-07-28）— 多轮往返请求（MRTR · SEP-2322）</text>
      <rect x="24" y="192" width="128" height="162" fill="#1C1C1A"/>
      <text x="88" y="276" text-anchor="middle" font-size="12" font-weight="700" fill="#F0EFEB" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif">客户端 / Host</text>
      <rect x="608" y="192" width="128" height="58" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1.0"/>
      <text x="672" y="225" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1C1C1A" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif">Pod A（任意节点）</text>
      <line x1="152" y1="208" x2="600" y2="208" stroke="#1C1C1A" stroke-width="1.1"/>
      <polygon points="600,204 607,208 600,212" fill="#1C1C1A"/>
      <text x="380" y="202" text-anchor="middle" font-size="9.5" font-weight="700" fill="#1C1C1A" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif">第 1 轮 · POST tools/call</text>
      <line x1="608" y1="236" x2="160" y2="236" stroke="#1C1C1A" stroke-width="1.1"/>
      <polygon points="160,232 153,236 160,240" fill="#1C1C1A"/>
      <text x="380" y="230" text-anchor="middle" font-size="9.5" font-weight="600" fill="#4A4944" font-family="DejaVu Sans Mono, monospace">200 OK · resultType: input_required + requestState</text>
      <rect x="172" y="261" width="564" height="24" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="0.7" stroke-dasharray="3 3"/>
      <text x="454" y="277" text-anchor="middle" font-size="9.5" font-weight="700" fill="#1C1C1A" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif">HTTP 连接立即关闭 · 用户本地确认（服务端零挂起连接）</text>
      <rect x="608" y="296" width="128" height="58" fill="#1C1C1A"/>
      <text x="672" y="329" text-anchor="middle" font-size="11.5" font-weight="700" fill="#F0EFEB" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif">Pod B（任意节点）</text>
      <line x1="152" y1="312" x2="600" y2="312" stroke="#1C1C1A" stroke-width="1.1"/>
      <polygon points="600,308 607,312 600,316" fill="#1C1C1A"/>
      <text x="380" y="306" text-anchor="middle" font-size="9.5" font-weight="700" fill="#1C1C1A" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif">第 2 轮 · 重发 POST + inputResponses + requestState</text>
      <line x1="608" y1="340" x2="160" y2="340" stroke="#1C1C1A" stroke-width="1.1"/>
      <polygon points="160,336 153,340 160,344" fill="#1C1C1A"/>
      <text x="380" y="334" text-anchor="middle" font-size="9.5" font-weight="700" fill="#1C1C1A" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif">200 OK · resultType: complete（由 Pod B 接手完成！）</text>
      <line x1="24" y1="370" x2="736" y2="370" stroke="#DEDDD6" stroke-width="0.7"/>
      <text x="24" y="388" font-size="9" font-weight="600" letter-spacing="0.05em" fill="#65645E" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif">FIG 03 · MRTR（SEP-2322）+ 仅在处理请求期间发起（SEP-2260）· 零长连接负担</text>
    </svg>
  </div>
  <div class="mfig-fig-src">单色编辑架构图 · 来源：MCP 2026-07-28 正式规范（SEP-2322 &amp; SEP-2260）</div>
</figure>

以下是官方博客给出的标准 `InputRequiredResult` 报文示例：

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

无论用户 2 秒还是 5 分钟后才点击确认，客户端只需重发原 `tools/call`，附带 `inputResponses` 与原样带回的 `requestState`，**集群中任何一台健康节点都能无缝接手并完成执行**！这也解释了为什么像 **Supabase** 与 **Cloudflare Workers** 这类原生无状态平台，在 `2026-07-28` 发布当天就立刻解锁了“新建项目前确认费用、删除数据前二次确认 SQL”的交互审批能力。

*（补充：由于带外交互结果同样通过客户端重发原请求获知，2025-11-25 中的 `notifications/elicitation/complete` 与 `elicitationId` 也已移除，服务端只需把关联 ID 编入 `requestState` 即可。）*

---

## 4. 彻底融入原生 HTTP：请求头路由、缓存契约与 OpenTelemetry 追踪

无状态化不只是“删掉 Session”，更是让 MCP 成为 **NGINX、Envoy、Cloudflare、Kong、AWS ALB 与 OpenTelemetry 天生看得懂的一等 HTTP 公民**。三大 SEP 补齐了最后一块拼图：

### 4.1 免深度包检测的请求头路由（[SEP-2243](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2243)）

过去所有 RPC 在 HTTP 层看起来都只是 `POST /mcp`。网关若想针对 `delete_database` 单独限流，或把 `search` 路由到独立池，必须耗费 CPU 解析完整 JSON 请求体。

`2026-07-28` 强制 Streamable HTTP 将关键路由字段镜像到 HTTP 请求头：

| HTTP 请求头 | 镜像自 JSON Body | 必填范围 |
| :--- | :--- | :--- |
| `MCP-Protocol-Version` | `params._meta["io.modelcontextprotocol/protocolVersion"]` | 所有 POST 请求 |
| `Mcp-Method` | `method`（如 `tools/call`、`tools/list`、`server/discover`） | 所有 POST 请求 |
| `Mcp-Name` | `params.name` 或 `params.uri`（含非 ASCII 字符时使用 Base64 哨兵编码） | `tools/call`、`resources/read`、`prompts/get` |
| `Mcp-Param-{name}` | 在工具 `inputSchema` 中用 `x-mcp-header` 标注的基本类型参数 | 可选（服务端声明后，客户端必须同步镜像） |

**安全防呆铁律：** JSON Body 仍是唯一事实来源。若有人在 HTTP 头伪造 `Mcp-Name: get_weather` 企图绕过 WAF，而 Body 里却调用 `delete_database`，服务端**必须返回 HTTP `400 Bad Request` 及 JSON-RPC 错误码 `-32020`（`HeaderMismatchError`）**。

### 4.2 可缓存的列表响应与 Prompt Cache 稳定性（[SEP-2549](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2549)）

`server/discover`、`tools/list`、`prompts/list`、`resources/list`、`resources/read` 与 `resources/templates/list` 的响应现全部实现 `CacheableResult` 接口，仿照 HTTP `Cache-Control` 必填两个字段：

- **`ttlMs`**：毫秒级新鲜度提示，避免客户端每轮都反复拉取工具目录。
- **`cacheScope`**：`"public"`（允许共享代理或 CDN 跨用户缓存）或 `"private"`（仅限单用户私有缓存）。

对 AI 工程师尤为关键的一条规范：**服务端应按确定性顺序（Deterministic Order）返回 `tools/list`**。因为上游 LLM（Claude、GPT、Gemini）做 **Prompt Caching** 时会对系统提示词与工具定义做前缀哈希；若重连后工具顺序随机打乱，Prompt Cache 会瞬间失效、Token 成本暴涨！确定性排序配合 `ttlMs` 能稳稳锁住上游缓存命中率。

### 4.3 标准化 W3C Trace Context（[SEP-414](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/414)）

规范在 `_meta` 中正式固定 **`traceparent`**、**`tracestate`** 与 **`baggage`** 三个键名。源自 Agent Host 的一条链路，如今能无损穿过 Client SDK、API 网关、无状态 MCP 服务端与下游数据库，在 Honeycomb、Jaeger 或 Grafana Tempo 中直接汇聚成一棵完整的 OpenTelemetry Span Tree。

<figure class="mfig-fig">
  <figcaption>
    <div class="mfig-tag">FIG 04 // 自包含报文三层解剖</div>
    <div class="mfig-fig-title">单次 2026-07-28 无状态 MCP 请求与响应的完整结构</div>
    <p class="mfig-fig-sub">HTTP 请求头负责网关路由与限流；JSON-RPC _meta 承载身份、能力与 W3C 追踪；响应携带 resultType 与缓存契约。</p>
  </figcaption>
  <div class="mfig-scroll">
    <svg class="mfig-svg" viewBox="0 0 760 330" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="2026-07-28 无状态 MCP HTTP 请求与响应的三层结构解剖图">
      <rect x="1" y="1" width="758" height="328" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.7"/>
      <text x="24" y="30" font-size="9.5" font-weight="700" letter-spacing="0.06em" fill="#65645E" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif">2026-07-28 无状态 MCP 单次 HTTP 请求与响应解剖图</text>
      <rect x="24" y="48" width="218" height="232" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="36" y="70" font-size="9" font-weight="700" fill="#65645E" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif">01 · HTTP 请求头（SEP-2243）</text>
      <text x="36" y="92" font-size="13" font-weight="700" fill="#1C1C1A" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif">网关路由层</text>
      <text x="36" y="110" font-size="9.5" fill="#4A4944" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif">LB / WAF 免解析 JSON 直接路由</text>
      <line x1="36" y1="124" x2="230" y2="124" stroke="#DEDDD6" stroke-width="0.7"/>
      <text x="36" y="146" font-size="9.5" font-weight="700" fill="#1C1C1A" font-family="DejaVu Sans Mono, monospace">MCP-Protocol-Version</text>
      <text x="36" y="162" font-size="9" fill="#65645E" font-family="DejaVu Sans Mono, monospace">  2026-07-28</text>
      <text x="36" y="184" font-size="9.5" font-weight="700" fill="#1C1C1A" font-family="DejaVu Sans Mono, monospace">Mcp-Method: tools/call</text>
      <text x="36" y="204" font-size="9.5" font-weight="700" fill="#1C1C1A" font-family="DejaVu Sans Mono, monospace">Mcp-Name: search</text>
      <text x="36" y="224" font-size="9" fill="#4A4944" font-family="DejaVu Sans Mono, monospace">Mcp-Param-*: x-mcp-header</text>
      <line x1="36" y1="244" x2="230" y2="244" stroke="#DEDDD6" stroke-width="0.7" stroke-dasharray="3 2"/>
      <text x="36" y="264" font-size="9" font-weight="700" fill="#1C1C1A" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif">头体不符 → 400 + -32020</text>
      <line x1="242" y1="164" x2="264" y2="164" stroke="#1C1C1A" stroke-width="1.1"/>
      <polygon points="264,160 271,164 264,168" fill="#1C1C1A"/>
      <rect x="271" y="48" width="218" height="232" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="0.9"/>
      <text x="283" y="70" font-size="9" font-weight="700" fill="#4A4944" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif">02 · JSON-RPC + _META（SEP-2575）</text>
      <text x="283" y="92" font-size="13" font-weight="700" fill="#1C1C1A" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif">自描述请求体</text>
      <text x="283" y="110" font-size="9.5" fill="#4A4944" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif">唯一事实来源 · 零握手直发</text>
      <line x1="283" y1="124" x2="477" y2="124" stroke="#B0AFA9" stroke-width="0.7"/>
      <text x="283" y="146" font-size="8.8" font-weight="700" fill="#1C1C1A" font-family="DejaVu Sans Mono, monospace">_meta.io.modelcontextprotocol/</text>
      <text x="283" y="166" font-size="9.5" fill="#1C1C1A" font-family="DejaVu Sans Mono, monospace">• protocolVersion</text>
      <text x="283" y="185" font-size="9.5" fill="#1C1C1A" font-family="DejaVu Sans Mono, monospace">• clientInfo</text>
      <text x="283" y="204" font-size="9.5" fill="#1C1C1A" font-family="DejaVu Sans Mono, monospace">• clientCapabilities</text>
      <text x="283" y="223" font-size="9.5" fill="#4A4944" font-family="DejaVu Sans Mono, monospace">• traceparent / baggage</text>
      <line x1="283" y1="244" x2="477" y2="244" stroke="#B0AFA9" stroke-width="0.7" stroke-dasharray="3 2"/>
      <text x="283" y="264" font-size="9" font-weight="700" fill="#1C1C1A" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif">内置 W3C 追踪（SEP-414）</text>
      <line x1="489" y1="164" x2="511" y2="164" stroke="#1C1C1A" stroke-width="1.1"/>
      <polygon points="511,160 518,164 511,168" fill="#1C1C1A"/>
      <rect x="518" y="48" width="218" height="232" fill="#1C1C1A"/>
      <text x="530" y="70" font-size="9" font-weight="700" fill="#8F8E88" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif">03 · 响应契约（SEP-2322 / 2549）</text>
      <text x="530" y="92" font-size="13" font-weight="700" fill="#F0EFEB" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif">可缓存与多轮结果</text>
      <text x="530" y="110" font-size="9.5" fill="#C9C7BD" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif">确定性排序列表 + MRTR 状态</text>
      <line x1="530" y1="124" x2="724" y2="124" stroke="#4A4944" stroke-width="0.7"/>
      <text x="530" y="146" font-size="9.5" font-weight="700" fill="#F0EFEB" font-family="DejaVu Sans Mono, monospace">resultType:</text>
      <text x="530" y="163" font-size="8.8" fill="#DCDAD2" font-family="DejaVu Sans Mono, monospace">"complete" | "input_required"</text>
      <text x="530" y="185" font-size="9.5" font-weight="700" fill="#F0EFEB" font-family="DejaVu Sans Mono, monospace">ttlMs: 300000</text>
      <text x="530" y="205" font-size="9" font-weight="700" fill="#F0EFEB" font-family="DejaVu Sans Mono, monospace">cacheScope: "public"|"private"</text>
      <text x="530" y="225" font-size="9" fill="#B3B0A4" font-family="DejaVu Sans Mono, monospace">_meta: serverInfo</text>
      <line x1="530" y1="244" x2="724" y2="244" stroke="#4A4944" stroke-width="0.7" stroke-dasharray="3 2"/>
      <text x="530" y="264" font-size="9" font-weight="700" fill="#F0EFEB" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif">稳定上游 LLM Prompt Cache</text>
      <line x1="24" y1="296" x2="736" y2="296" stroke="#DEDDD6" stroke-width="0.7"/>
      <text x="24" y="314" font-size="9" font-weight="600" letter-spacing="0.05em" fill="#65645E" font-family="Noto Sans CJK SC, DejaVu Sans, sans-serif">FIG 04 · 每个请求自带路由、身份、能力、分布式追踪与缓存提示，彻底告别共享 Session</text>
    </svg>
  </div>
  <div class="mfig-fig-src">单色编辑架构图 · 来源：MCP 2026-07-28 STREAMABLE HTTP 与 LIFECYCLE 规范</div>
</figure>

---

## 5. 核心之外的五大升级：扩展框架、`subscriptions/listen`、授权加固与弃用政策

`2026-07-28` 不止重写传输层，更确立了一套清晰的演进治理体系，让未来升级不再动辄打破底层传输：

- **一等公民扩展框架（[SEP-2133](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2133)）：** 可选能力使用反向域名 ID 标识，通过 `capabilities.extensions` 协商并独立演进版本：
  - **Tasks（`io.modelcontextprotocol/tasks`，[SEP-2663](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2663)）：** 从实验性核心毕业为官方扩展（AWS 共同贡献）。服务端在 `tools/call` 中可直接返回任务 Handle，客户端通过 `tasks/get` 轮询、`tasks/update` 补充输入或 `tasks/cancel` 取消；`tasks/list` 因无状态下无法安全隔离而被移除。
  - **MCP Apps（`io.modelcontextprotocol/ui`，[SEP-1865](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/1865)）：** 服务端可下发交互式 HTML 界面（`text/html;profile=mcp-app`），由 Host 在沙箱 iframe 中渲染，且所有 UI 动作均走同一套受审计的 JSON-RPC 通道。
  - **企业托管授权（EMA）** 同步成为官方扩展成员。
- **以 `subscriptions/listen` 取代 HTTP `GET` SSE（`SEP-2575`）：** 移除旧版 HTTP `GET` 端点与 `resources/subscribe`，改为单条按需开启的 `POST` `subscriptions/listen` 响应流，让客户端按类型订阅 `toolsListChanged`、`promptsListChanged`、`resourcesListChanged` 或 `resourceSubscriptions`（带 `io.modelcontextprotocol/subscriptionId`）；而单次请求的 `notifications/progress` 仍只走该请求自己的响应流（在 HTTP 上直接关闭该流即代表取消，无需额外发送 `notifications/cancelled`）。
- **OAuth / OIDC 授权加固：** 强制客户端按 **RFC 9207** 校验授权响应中的 `iss` 参数防范授权服务器混用攻击（`SEP-2468`）、动态注册时声明 `application_type` 解决桌面／CLI 客户端 `localhost` 回调报错（`SEP-837`）、凭据严格绑定至签发方 `issuer`（`SEP-2352`），并正式启动从 **动态客户端注册（DCR）** 向 **Client ID Metadata Documents（CIMD）** 迁移。
- **完整 JSON Schema 2020-12 与标准错误码分区：** 工具 `inputSchema`／`outputSchema` 全面开放 `oneOf`、`anyOf`、`allOf`、条件约束与 `$ref`／`$defs`（禁止自动解析外部 `$ref` 并须限制嵌套深度，`SEP-2106`），`structuredContent` 支持任意 JSON 值。资源不存在错误码由自定义 `-32002` 统一改为 JSON-RPC 标准 `-32602`（`SEP-2164`），并保留 `-32020..-32099` 为 MCP 专属错误码（`HeaderMismatch -32020`、`MissingRequiredClientCapability -32021`、`UnsupportedProtocolVersion -32022`）。
- **12 个月正式弃用政策（`SEP-2596` & `SEP-2577`）：** 所有特性遵循 `Active → Deprecated（至少 12 个月）→ Removed`。以下五项特性已正式进入 Deprecated（至少一年内继续可用，但新实现请采用右侧替代方案）：

| 已弃用特性（Deprecated） | `2026-07-28` 官方推荐替代方案 |
| :--- | :--- |
| **Roots** | 改为通过工具参数、资源 URI 或服务端配置传入路径 |
| **Sampling** | 由服务端直接集成并调用 LLM 提供商 API |
| **Logging** | stdio 传输改输出到 `stderr`；结构化可观测性改用 **OpenTelemetry**（`SEP-414`） |
| **旧版 `HTTP+SSE`（2024-11-05）** | 迁移至 **Streamable HTTP**（`POST /mcp`） |
| **OAuth DCR（RFC 7591）** | 迁移至 **Client ID Metadata Documents（CIMD）** |

---

## 6. 交互迁移决策工作台：你的业务模式如何映射到无状态？

拿不准现有 MCP 服务端的某个模块该怎么改造？点击下方 **交互实验室 02** 的 7 大典型场景，一键对照 `2025-11-25` 与 `2026-07-28` 的架构模式、SEP 编号、标准报文与迁移建议。

<section class="smcp-lab" data-smcp-matrix data-lang="zh-hans" aria-labelledby="smcp-lab2-title">
  <div class="smcp-lab-head">
    <div>
      <span class="smcp-lab-kicker">交互模拟实验室 // 02 · 能力与迁移决策工作台</span>
      <h3 class="smcp-lab-title" id="smcp-lab2-title">你的 MCP 使用场景，该如何映射到 2026-07-28 无状态规范？</h3>
      <p class="smcp-lab-sub">选择任意真实负载，对比前后架构变化并查看经过规范验证的报文示例。</p>
    </div>
    <span class="smcp-lab-badge">7 大场景 · 规范验证</span>
  </div>
  <span class="smcp-section-label">选择真实 MCP 开发场景</span>
  <div class="smcp-chip-row" role="group" aria-label="选择 MCP 迁移场景">
    <button type="button" class="smcp-chip" data-smcp-case="tool" aria-pressed="true">01 · 普通工具调用</button>
    <button type="button" class="smcp-chip" data-smcp-case="handle" aria-pressed="false">02 · 购物车 / 浏览器状态</button>
    <button type="button" class="smcp-chip" data-smcp-case="mrtr" aria-pressed="false">03 · 中途确认反问（MRTR）</button>
    <button type="button" class="smcp-chip" data-smcp-case="tasks" aria-pressed="false">04 · 长耗时后台任务（Tasks）</button>
    <button type="button" class="smcp-chip" data-smcp-case="subs" aria-pressed="false">05 · 列表变更与缓存</button>
    <button type="button" class="smcp-chip" data-smcp-case="gateway" aria-pressed="false">06 · WAF / 网关 / OTel</button>
    <button type="button" class="smcp-chip" data-smcp-case="compat" aria-pressed="false">07 · 向下兼容 2025 旧客户端</button>
  </div>
  <div class="smcp-verdict-bar">
    <span class="smcp-verdict-main" data-smcp-m-verdict>—</span>
    <span class="smcp-verdict-sep" data-smcp-m-sep>—</span>
  </div>
  <div class="smcp-diff-grid">
    <div class="smcp-diff-card">
      <span class="smcp-diff-tag">过去 · 2025-11-25（有状态）</span>
      <p data-smcp-m-before>—</p>
    </div>
    <div class="smcp-diff-card smcp-diff-card--after">
      <span class="smcp-diff-tag">现在 · 2026-07-28（无状态）</span>
      <p data-smcp-m-after>—</p>
    </div>
  </div>
  <div class="smcp-wire-box" style="margin-bottom:12px;">
    <div class="smcp-wire-head"><span>2026-07-28 规范报文示例</span><span>SPEC VERIFIED</span></div>
    <pre class="smcp-wire-pre" data-smcp-m-wire>—</pre>
  </div>
  <p class="smcp-note" data-smcp-m-tip></p>
  <div class="smcp-lab-foot">
    <span>实验室 02 · 基于 MCP 2026-07-28 变更日志与兼容性矩阵构建</span>
    <span>四大 TIER-1 SDK（TS / PY / GO / C#）已全面就绪</span>
  </div>
</section>

---

## 7. 生态落地实测与 Dual-Era 平滑升级清单

担心一升级就把存量 `2025-11-25` 客户端全打挂？规范明确设计了同端点共存的 **Dual-Era（双世代）互通机制**：

- **Dual-Era 服务端：** 在同一个 `/mcp` 端点按首条请求自动分流——携带现代 `_meta` 与 `MCP-Protocol-Version: 2026-07-28` 直接走**无状态路径**；收到旧版 `initialize` 则回退至旧版会话语义。
- **Dual-Era 客户端：** 在 HTTP 上优先发送现代请求，若收到 `400 Bad Request` 且响应体不属于现代错误码（如 `-32022`），便回退到 `initialize`；在 `stdio` 上则先发 `server/discover` 探测。
- **SDK 与行业落地进展：** 四大 Tier 1 SDK（**TypeScript、Python、Go、C#**）均在 GA 同步支持 `2026-07-28`，**Rust SDK** 也已进入 Beta。首批生态伙伴的一线数据颇具说服力：
  - **Cloudflare Agents SDK** 零日支持在 Workers 上原生运行无状态 MCP（Sentry、Linear 等客户已第一时间落地）。
  - **AWS Bedrock AgentCore** 原生托管无状态核心与 AWS 参与贡献的 **Tasks** 扩展。
  - **Manufact Cloud / `mcp-use`** 披露：借助 SDK v2 的客户端／服务端解耦，包体积缩减 **约 83%**、速度提升 **25%**，无状态路由彻底消除了托管数千个 MCP 服务端的 Session 痛点。
  - **Honeycomb** 表示其月度交互查询中已有近 **20%** 来自 AI Agent，无状态 MRTR 让他们得以在企业级规模下安全上线交互审批。
  - **Supabase、Figma、Microsoft Foundry、Netlify、Google Cloud 与 FastMCP 4.0** 均已表态全面拥抱无状态核心。

### 工程团队 6 步迁移检查清单

1. **升级至 `2026-07-28` Tier 1 SDK**（TypeScript / Python / Go / C#），若仍需服务老客户端先开启 Dual-Era 模式。
2. **移除协议层 Session 依赖：** 删掉 `Mcp-Session-Id` 中间件，并关闭负载均衡器／Ingress 上的 Sticky Cookie 粘性路由。
3. **业务状态改用显式 Handle：** 跨调用状态（购物车、游标、浏览器沙箱）统一由工具签发不透明 ID 存入业务数据库，并作为显式参数回传。
4. **开启请求头校验与网关限流：** 服务端严格比对 `Mcp-Method`／`Mcp-Name` 与 Body（不符返回 `-32020`），把 WAF 与限流策略直接挂在 HTTP 请求头上。
5. **输出 `ttlMs`、`cacheScope` 与固定工具排序：** 降低无效轮询，同时稳住上游 LLM Prompt Cache 命中率。
6. **把中途确认迁往 MRTR（`resultType: "input_required"`）**、长耗时任务迁往 **`io.modelcontextprotocol/tasks`**，并记得在反向代理中为 SSE／`subscriptions/listen` 流配置 `X-Accel-Buffering: no`。

---

## 总结

MCP 诞生后的前 18 个月证明了 AI Agent 迫切需要一套统一工具协议，但早期的有状态会话设计一直与现代云原生基础设施格格不入。随着 `initialize` 握手与 `Mcp-Session-Id` 正式退场、MRTR 优雅解开中途反问死结、`Mcp-Method`／`Mcp-Name` 向普通 L7 负载均衡器敞开大门，以及工具列表全面可缓存，**MCP `2026-07-28` 终于真正像现代 Web 一样运转**：传输层彻底无状态、应用层显式有状态，从个人笔记本到全球 Edge Workers 都能丝滑水平扩展。

<p class="mfig-source-note"><span class="mfig-source-label">深度阅读 // MCP 动态工具架构</span> <a href="/zh-hans/blog/2026/12-dynamic-tool-loading-agents/">高效应用上下文与 KV Cache 的动态加载工具方法</a> — 结合 MCP Client Best Practices（<code>2026-07-28</code>）与 Progressive Disclosure 规范，以冻结 3 元工具（<code>search_tools</code> + <code>get_tool_details</code> + <code>call_tool</code>）搭配尾端追加机制，在 OpenAI、Anthropic、vLLM 与 SGLang 上 100% 保留 KV Cache。</p>

<p class="mfig-source-note"><span class="mfig-source-label">已验证原始链接汇总</span> <a href="https://blog.modelcontextprotocol.io/posts/2026-07-28/">官方博客：The 2026-07-28 Specification</a> · <a href="https://blog.modelcontextprotocol.io/posts/2026-07-28-release-candidate/">官方博客：2026-07-28 RC（含官方拓扑原图）</a> · <a href="https://blog.modelcontextprotocol.io/posts/2025-12-19-mcp-transport-future/">官方博客：The Future of MCP Transports</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28">MCP 2026-07-28 正式规范</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/changelog">2026-07-28 完整变更日志</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http">Streamable HTTP 传输规范</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/basic/lifecycle">版本协商与 Dual-Era 兼容性矩阵</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2575">SEP-2575（无状态核心）</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2567">SEP-2567（移除 Session）</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2322">SEP-2322（MRTR 多轮往返）</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2243">SEP-2243（请求头路由）</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2549">SEP-2549（可缓存列表）</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2663">SEP-2663（Tasks 扩展）</a></p>

<script defer src="/js/stateless-mcp-demo.js"></script>
