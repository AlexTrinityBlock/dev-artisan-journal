---
title: "MCP Elicitation 深度解析：标准化用户确认、Form／URL 双模式与无状态 MRTR 协议演进"
description: "全面解析 MCP Elicitation 协议机制：如何在工具执行中途通过客户端向人类请求结构化确认（Form 模式与受限 requestedSchema）或带外敏感授权（URL 模式），拆解 accept/decline/cancel 响应语义、规范性安全要求，以及 2026-07-28 无状态 MRTR 架构与 SDK 实战模式。"
pubDate: 2026-12-04T00:35:37+01:00
category: "AI Engineering"
tags: ["MCP", "Elicitation", "JSON-RPC", "MRTR", "AI Agents", "Security"]
keywords: ["MCP Elicitation", "Model Context Protocol", "JSON-RPC", "MRTR", "Human-in-the-Loop", "Agentic AI", "AI 智能体安全", "AI 工程师", "协议工程", "LLM 工具链"]
featured: false
author: "Alex Trinity"
readTime: "12 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "编辑部封面：结合 MCP 官方图标、2026-07-28 Elicitation 规范预览、Form 模式、URL 模式与 MRTR InputRequiredResult 摘要"
---

在 Model Context Protocol（MCP）的早期实践中，当服务器工具执行到一半遇到参数缺失、高风险操作需要人类拍板，或者需要第三方服务授权时，开发者往往只能让工具直接报错、返回一段非结构化提示让大语言模型（LLM）自行猜测，甚至被迫拼凑各种协议外的旁路回调。**MCP Elicitation** 正是为了解决这一痛点而生的标准化人机协同（Human-in-the-Loop）机制：它允许 MCP Server 在诸如 `tools/call` 等请求执行过程中，**通过 Client 向人类用户请求补充信息或确认操作**，同时将界面渲染控制权与数据分享主权完整保留在客户端一侧。

<p class="mfig-source-note"><strong>官方原文来源：</strong>本文协议细节整理自 <a href="https://modelcontextprotocol.io/specification/2026-07-28/client/elicitation" target="_blank" rel="noopener noreferrer">Elicitation — Model Context Protocol (2026-07-28)</a>、<a href="https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr" target="_blank" rel="noopener noreferrer">Multi Round-Trip Requests (2026-07-28)</a>、<a href="https://modelcontextprotocol.io/docs/concepts/elicitation" target="_blank" rel="noopener noreferrer">Elicitation — MCP Documentation</a>、<a href="https://blog.modelcontextprotocol.io/posts/2026-07-28/" target="_blank" rel="noopener noreferrer">The 2026-07-28 Specification</a> 以及 <a href="https://github.com/modelcontextprotocol/modelcontextprotocol" target="_blank" rel="noopener noreferrer">modelcontextprotocol/modelcontextprotocol</a>。</p>

<figure class="mfig-frame">
<img src="/images/mcp-elicitation/fig01-official-spec-page.avif" alt="MCP 2026-07-28 官方 Elicitation 规范页面截图，显示 Version 2026-07-28 (latest) 与核心协议定义" loading="eager" decoding="async" />
<figcaption>图 1：MCP 官方 <code>2026-07-28</code> 规范中的 Elicitation 章节页面，明确定义了 <code>elicitation/create</code>、Form／URL 双模式与无状态 MRTR 交互模型（来源：modelcontextprotocol.io）。</figcaption>
</figure>

## 1. 为什么需要 Elicitation：把界面与数据主权留给 Client

在没有 Elicitation 之前，MCP 工具几乎只能“一次性输入、一次性返回”。这种单向契约在真实工程场景中会遇到三类典型阻碍：

1. **动态或渐进式参数需求**：例如删除旧部署环境、合并数据库迁移或执行批量计费操作前，服务端往往需要根据前序查询结果才能确定需要向用户确认哪些字段，无法把所有参数硬编码在工具初始 `inputSchema` 中。
2. **避免让 LLM 替人类做高风险决策**：如果工具仅靠返回文本错误来提示“请确认是否删除”，LLM 可能会擅自重试并填入 `confirm=true`，绕过真实用户的知情同意。
3. **敏感凭证隔离**：API Key、密码、支付信息或第三方 OAuth 授权绝不应进入 LLM 的上下文窗口，也不应经由客户端的普通聊天记录明文传递。

Elicitation 通过双模式设计化解了上述矛盾：

- **Form 模式（`mode: "form"`）**：带内（In-band）结构化数据收集。服务器下发受限的 JSON Schema（`requestedSchema`），由客户端渲染原生表单，用户确认后将数据交还服务端。
- **URL 模式（`mode: "url"`）**：带外（Out-of-band）浏览器交互。客户端在隔离的浏览器环境中引导用户访问目标 HTTPS 页面完成敏感输入或授权，除 URL 本身外，用户输入的所有凭证均**不会暴露给 Client 或 LLM**。

## 2. 协议版本演进：`2025-06-18` → `2025-11-25` → `2026-07-28`

Elicitation 经历了三个关键规范版本的演进。理解这一演变轨迹尤为重要，因为目前社区中仍有大量教程和存量实现停留在 `2025-11-25` 的有状态会话模型，而最新 `2026-07-28` 规范已将其全面重构为**无状态的多往返请求（MRTR）架构**。

| 维度 | `2025-06-18`（初版） | `2025-11-25`（双模式版） | `2026-07-28`（最新无状态版） |
| :--- | :--- | :--- | :--- |
| **支持模式** | 仅支持 Form 模式（当时尚无 `mode` 字段） | 新增 **URL 模式**（`mode: "url"`）与带标题枚举（`oneOf`/`anyOf`） | 完整支持 **Form 模式**与 **URL 模式** |
| **能力声明位置** | `initialize` 握手中的 `capabilities.elicitation: {}` | `initialize` 握手中的 `capabilities.elicitation: { form: {}, url: {} }`（空 `{}` 等价于仅 Form） | 随每次请求在 `_meta["io.modelcontextprotocol/clientCapabilities"].elicitation` 中声明（无状态核心已移除 `initialize`） |
| **传输与控制流** | 有状态会话下，由 Server 反向发起 JSON-RPC 请求（`elicitation/create`） | Server 反向发起 `elicitation/create`，或返回 `URLElicitationRequiredError`（`-32042`）及 `notifications/elicitation/complete` | **Multi Round-Trip Requests (MRTR)**：Server 返回 `InputRequiredResult`（`resultType: "input_required"`、`inputRequests`、`requestState`），Client 附带 `inputResponses` 重试原请求 |
| **URL 模式关联机制** | 不适用 | 依赖 `elicitationId`（UUID）与可选的 `notifications/elicitation/complete` 通知 | 移除 `elicitationId` 与完成通知；Server 将关联上下文编码进不透明的 `requestState`，待 Client 重试时核验完成状态 |

<figure class="mfig-frame">
<img src="/images/mcp-elicitation/elicitation-mrtr-flow.svg" alt="MCP Elicitation 在 2026-07-28 无状态 MRTR 架构下的四步往返流程对比图" loading="lazy" decoding="async" />
<figcaption>图 2：<code>2026-07-28</code> 无状态 MRTR 下的 Elicitation 交互时序。Server 无需维护长连接或反推 SSE，只需返回带有 <code>inputRequests</code> 与不透明 <code>requestState</code> 的 <code>InputRequiredResult</code>，由 Client 收集用户决策后通过 <code>inputResponses</code> 携带回传并完成工具调用。</figcaption>
</figure>

## 3. 交互式协议实验室：现场体验 Form／URL 双模式与 JSON-RPC 报文

在继续拆解 Schema 约束与安全规范之前，你可以直接在下方的**交互式协议实验室**中切换 `Form 模式` 与 `URL 模式`，对比 `2026-07-28`（无状态 MRTR）与 `2025-11-25`（有状态会话）的真实差异，并点击客户端确认对话框中的 `Accept`、`Decline` 或 `Cancel (Esc)`，实时观察每一步的 JSON-RPC 2.0 报文变化：

<div id="mcpe-demo" data-locale="zh-hans"></div>
<script defer src="/js/mcp-elicitation-demo.js"></script>

## 4. 能力协商：每请求 `_meta` 声明 vs. 旧版 `initialize`

按照 MCP 规范，**Server 绝对不能向未声明对应能力的 Client 发送 Elicitation 请求**。如果 Client 声明支持 `elicitation`，则必须至少支持 `form` 或 `url` 中的一种模式。

在最新的 **`2026-07-28` 无状态架构**中，由于取消了前置 `initialize` 握手，Client 必须在每次请求的 `_meta["io.modelcontextprotocol/clientCapabilities"]` 中按需携带能力声明：

```json
{
  "_meta": {
    "io.modelcontextprotocol/clientCapabilities": {
      "elicitation": {
        "form": {},
        "url": {}
      }
    }
  }
}
```

而在 **`2025-11-25` 有状态会话**中，能力声明则放在初始化握手的 `capabilities` 对象内：

```json
{
  "capabilities": {
    "elicitation": {
      "form": {},
      "url": {}
    }
  }
}
```

为了保持向后兼容，无论是在新版 `_meta` 还是旧版 `initialize` 中，简写形式 `"elicitation": {}` 均等价于仅支持 Form 模式（`{ "form": {} }`）。

<figure class="mfig-frame">
<img src="/images/mcp-elicitation/fig02-stateless-topology.avif" alt="MCP 2025-11-25 有状态粘性路由与 2026-07-28 无状态任意实例路由的拓扑对比图" loading="lazy" decoding="async" />
<figcaption>图 3：从粘性路由走向无状态水平扩展。<code>2026-07-28</code> 通过 MRTR 与 <code>requestState</code> 消除了对单机 Session 状态与反向通道的依赖，使携带有 Elicitation 交互的请求也能在普通负载均衡器后的任意副本间自由调度（来源：MCP 官方博客）。</figcaption>
</figure>

## 5. Form 模式（`mode: "form"`）与受限的 `requestedSchema`

当工具需要收集非敏感的结构化参数或二次确认时，Server 在 `InputRequiredResult.inputRequests` 中构造 `mode: "form"`（省略 `mode` 时默认也为 `"form"`）的 `elicitation/create` 请求，并附带面向用户的提示语 `message` 与字段定义 `requestedSchema`。

为了让各类客户端（桌面端、Web 端、IDE 插件、CLI）都能稳定、一致地自动渲染原生表单，规范对 `requestedSchema` 施加了严格约束：**顶层必须是扁平对象（Flat Object），不允许嵌套对象、不允许 `$ref` 引用，数组也仅允许用于多选枚举**。具体支持五类基础字段：

1. **字符串（`string`）**：支持 `title`、`description`、`minLength`、`maxLength`、`default`，以及标准 `format`（`"email"`、`"uri"`、`"date"`、`"date-time"`）。
2. **数值与整数（`number` / `integer`）**：支持 `title`、`description`、`minimum`、`maximum`、`default`。
3. **布尔值（`boolean`）**：支持 `title`、`description`、`default`。
4. **单选枚举（Single-select Enum）**：
   - 无标题枚举：`type: "string"` 配合 `enum: ["Red", "Green", "Blue"]`。
   - 带标题枚举（**SEP-1330**）：`type: "string"` 配合 `oneOf: [{ "const": "#FF0000", "title": "Red" }, ...]`，实现“底层传值与界面展示文案分离”。
5. **多选枚举数组（Multi-select Array）**：
   - 无标题多选：`type: "array"`，支持 `minItems`、`maxItems`，`items: { "type": "string", "enum": [...] }`。
   - 带标题多选：`type: "array"`，配合 `items: { "anyOf": [{ "const": "#FF0000", "title": "Red" }, ...] }`。

以下是一组标准的 `2026-07-28` Form 模式请求与客户端回传载荷示例：

```json
// Server 在 InputRequiredResult.inputRequests 中下发的请求
{
  "method": "elicitation/create",
  "params": {
    "mode": "form",
    "message": "Please provide your contact information",
    "requestedSchema": {
      "type": "object",
      "properties": {
        "name": {
          "type": "string",
          "description": "Your full name"
        },
        "email": {
          "type": "string",
          "format": "email",
          "description": "Your email address"
        },
        "age": {
          "type": "number",
          "minimum": 18,
          "description": "Your age"
        }
      },
      "required": ["name", "email"]
    }
  }
}
```

当用户填写并同意提交后，Client 在重试原请求时将结果放入 `inputResponses`：

```json
{
  "action": "accept",
  "content": {
    "name": "Monalisa Octocat",
    "email": "octocat@github.com",
    "age": 30
  }
}
```

## 6. URL 模式（`mode: "url"`）：处理敏感凭证与第三方 OAuth

对于密码、API Key、支付结账或第三方 OAuth 授权等高敏感交互，Server 必须改用 **URL 模式**。首先必须厘清一个常见误区：**URL 模式并不是用来完成 Client 对当前 MCP Server 的认证（那是 MCP Authorization 规范的职责）**；它的典型场景是 **MCP Server 作为 OAuth 客户端去对接第三方资源服务器**，或者需要在受信任的 HTTPS 页面中直接采集用户密钥。

在 `2026-07-28` 规范中，URL 模式的请求极其简洁：

```json
{
  "method": "elicitation/create",
  "params": {
    "mode": "url",
    "url": "https://mcp.example.com/ui/set_api_key",
    "message": "Please provide your API key to continue."
  }
}
```

当用户在客户端弹窗中点击同意打开链接后，Client 回传的响应**不包含 `content` 字段**：

```json
{
  "action": "accept"
}
```

这里的 `action: "accept"` 仅代表“用户同意由浏览器打开该 URL”。后续用户在网页中的输入与认证全程在带外完成；在 `2026-07-28` 的 MRTR 模型下，Server 不再依赖 `2025-11-25` 时代的 `elicitationId` 与 `notifications/elicitation/complete` 通知（或 `-32042` `URLElicitationRequiredError`），而是在 Client 携带不透明的 `requestState` 重试原请求时，直接于服务端核验带外流程是否已经完成。

## 7. 响应动作语义：`accept`、`decline` 与 `cancel`

Client 针对每一次 Elicitation 请求必须返回以下三种 `action` 之一，Server 应据此做出清晰的状态分支处理：

1. **`"accept"`**：用户明确批准。在 Form 模式下，`content` 字段携带通过 Schema 校验的结构化对象；在 URL 模式下，省略 `content`。
2. **`"decline"`**：用户明确拒绝（例如点击“拒绝”或“否”），省略 `content`。Server 不应静默重试同类请求，而应告知流程中止或降级处理。
3. **`"cancel"`**：用户未做明确选择即关闭交互（例如关闭弹窗、按下 `Esc` 键或浏览器页面加载失败），同样省略 `content`。

## 8. 规范性安全要求（Normative Security Rules）

由于 Elicitation 直接触达终端用户的信任边界，MCP 规范在安全性章节制定了多项强制性（**MUST** / **MUST NOT**）规则：

- **严禁在 Form 模式收集密钥**：Server **绝对不能（MUST NOT）** 使用 Form 模式要求用户输入密码、API Key、访问令牌或支付凭证，此类需求**必须（MUST）** 使用 URL 模式。
- **清晰的来源归属与知情同意**：Client **必须（MUST）** 明确向用户展示发起请求的具体 Server 名称，提供拒绝与取消按钮，允许用户在发送前检视或修改表单数据；在打开任何 URL 前，必须展示完整网址（高亮域名主机部分，并对 Punycode 国际化域名给出警示）。
- **安全的 URL 处理与浏览器隔离**：
  - Server **绝不能（MUST NOT）** 在 `url` 参数中嵌入个人身份信息（PII）、凭证或预认证（Pre-authenticated）链接，非本地开发环境应使用 HTTPS。
  - Client **绝不能（MUST NOT）** 自动预取（Prefetch）目标 URL 或元数据，未经用户明确同意不得跳转，且**必须（MUST）** 在隔离的浏览器上下文中打开（例如在 iOS 上使用 `SFSafariViewController` 而非宿主可注入脚本的 `WKWebView`），确保 Client 与 LLM 无法窥探用户在网页中的输入。
- **绑定用户身份以防钓鱼攻击**：针对 URL 模式下的第三方 OAuth 劫持风险，Server **必须（MUST）** 将 Elicitation 请求绑定到当前已认证的用户身份（例如在 `/connect` 落地页校验浏览器会话 Cookie 与 MCP Authorization `sub` 声明是否一致，确认无误后再重定向至第三方 OAuth 授权服务器），防止攻击者诱骗受害者点击链接并完成攻击者的 OAuth 授权绑定。

<figure class="mfig-frame">
<img src="/images/mcp-elicitation/fig03-mcp-inspector.avif" alt="MCP Inspector 官方调试界面截图，用于测试工具调用与客户端交互流程" loading="lazy" decoding="async" />
<figcaption>图 4：MCP Inspector 官方调试工具界面，开发者可在本地或远程连接模式下联调工具执行、能力声明与客户端交互行为（来源：modelcontextprotocol/docs）。</figcaption>
</figure>

## 9. TypeScript 与 Python SDK 实战接入模式

在主流官方 SDK 中，Elicitation 已被封装为符合各自语言习惯的高层 API，开发者无需手动拼接底层 JSON-RPC 状态机：

- **TypeScript SDK（`@modelcontextprotocol/server`）**：
  在工具处理函数中，直接通过 `ctx.mcpReq.elicitInput({ mode: 'form', message, requestedSchema })` 向客户端发起请求，并根据返回的 `result.action`（`'accept' | 'decline' | 'cancel'`）与 `result.content` 进行分支处理；客户端侧则在初始化配置中声明 `capabilities: { elicitation: { form: {}, url: {} } }`。
- **Python SDK（`mcp` / `FastMCP`）**：
  工具函数只需注入 `ctx: Context` 参数，即可通过强类型方式调用 `await ctx.elicit(message=..., response_type=MyDataclassOrPydanticModel)`，SDK 会自动将 Pydantic 模型或 Dataclass 转换为符合约束的扁平 `requestedSchema`，并在用户接受后反序列化为对应类型实例。

---

从 `2025-06-18` 的基础表单确认，到 `2025-11-25` 引入带外 URL 安全通道，再到 `2026-07-28` 融入无状态 MRTR 多往返请求模型，MCP Elicitation 已经确立了 AI Agent 工具执行中“人机协同”的标准边界：Server 专注于表达意图与业务状态，Client 牢牢掌握 UI 渲染与用户主权，而敏感凭证则彻底留在隔离的带外浏览器中。

<p class="mfig-source-note"><strong>全部参考与规范原文汇总：</strong><a href="https://modelcontextprotocol.io/specification/2026-07-28/client/elicitation" target="_blank" rel="noopener noreferrer">Elicitation (2026-07-28 Spec)</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr" target="_blank" rel="noopener noreferrer">Multi Round-Trip Requests (MRTR)</a> · <a href="https://modelcontextprotocol.io/specification/2026-07-28/changelog" target="_blank" rel="noopener noreferrer">Key Changes (2026-07-28)</a> · <a href="https://modelcontextprotocol.io/specification/2025-11-25/client/elicitation" target="_blank" rel="noopener noreferrer">Elicitation (2025-11-25 Spec)</a> · <a href="https://modelcontextprotocol.io/specification/2025-06-18/client/elicitation" target="_blank" rel="noopener noreferrer">Elicitation (2025-06-18 Spec)</a> · <a href="https://modelcontextprotocol.io/docs/concepts/elicitation" target="_blank" rel="noopener noreferrer">Elicitation — MCP Documentation</a> · <a href="https://blog.modelcontextprotocol.io/posts/2026-07-28/" target="_blank" rel="noopener noreferrer">The 2026-07-28 Specification</a> · <a href="https://blog.modelcontextprotocol.io/posts/2025-11-25-first-mcp-anniversary/" target="_blank" rel="noopener noreferrer">One Year of MCP: November 2025 Spec Release</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/1036" target="_blank" rel="noopener noreferrer">SEP-1036 (URL Mode)</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/1330" target="_blank" rel="noopener noreferrer">SEP-1330 (Titled Enums)</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2322" target="_blank" rel="noopener noreferrer">SEP-2322 (MRTR)</a> · <a href="https://github.com/modelcontextprotocol/typescript-sdk" target="_blank" rel="noopener noreferrer">modelcontextprotocol/typescript-sdk</a> · <a href="https://github.com/modelcontextprotocol/python-sdk" target="_blank" rel="noopener noreferrer">modelcontextprotocol/python-sdk</a></p>
