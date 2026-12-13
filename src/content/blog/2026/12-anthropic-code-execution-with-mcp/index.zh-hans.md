---
title: "用代码执行驾驭 MCP：Anthropic 如何开创 Code Mode，解决大数据膨胀、PII 隐私隔离与渐进式工具发现"
description: "深度解析 Anthropic《Code execution with MCP: Building more efficient agents》：如何将 MCP 服务器建模为 TypeScript 文件系统 API，实现 98.7% Token 缩减（150,000 降至 2,000）、在沙箱内过滤万行电子表格与自动去标识化 PII，并奠定 Cloudflare Code Mode、Pydantic Monty 与 FastMCP CodeMode 的架构基石。"
pubDate: 2026-12-13T07:55:00+01:00
category: "AI Engineering"
tags: ["MCP", "Code Mode", "AI Agents", "Anthropic", "Context Engineering", "TypeScript", "Sandboxing", "PII Privacy"]
keywords: ["Code execution with MCP", "Anthropic Code Mode 教程", "Model Context Protocol 优化", "渐进式工具披露 Progressive Disclosure", "search_tools detail_level 参数", "MCP Token 减少 98.7%", "中间结果膨胀 Intermediate Result Bloat", "Context Window 过载", "沙箱内数据过滤与聚合", "PII 去标识化 Tokenization MCP", "Agent 状态持久化 SKILL.md", "Cloudflare Code Mode V8 Isolates", "Pydantic Monty 沙箱", "FastMCP CodeMode 转换", "TypeScript MCP 虚拟文件系统", "JSON-RPC 工具调用开销", "降低 Agent TTFT 延迟", "企业级 AI Agent 隐私隔离", "AI Agent 处理大型电子表格", "可复用 Agent Skills 工作区", "LLM 控制流 Promise.all", "AI 工程上下文管理"]
featured: false
author: "Alex.Hsiao"
readTime: "13 分钟阅读"
cardImage: ./cover.webp
cardImageAlt: "Anthropic Code Execution with MCP 架构专题封面，呈现渐进式文件系统工具发现与沙箱内 PII 隔离机制"
---

# 用代码执行驾驭 MCP：Anthropic 如何开创 Code Mode，解决大数据膨胀、PII 隐私隔离与渐进式工具发现

当 Anthropic 在 2024 年 11 月推出 **Model Context Protocol（MCP）** 时，它解决了一个极其棘手的集成问题：开发者不再需要为每个 AI 模型与外部服务的组合编写定制化胶水代码，只要实现一次 MCP，就能让 Agent 接入数千个社区服务器。然而到了 2025 年底，当企业团队把生产环境的 Agent 同时挂载数十个 MCP 服务器、上千个工具时，却撞上了一堵硬墙：在开场就把所有工具 Schema 塞进模型上下文，并让庞大的中间查询结果在模型之间反复来回，会让 Agent 变得又慢、又贵、还容易出错。

2025 年 11 月 4 日，Anthropic 工程师 Adam Jones 与 Conor Kelly 发表了里程碑式的工程文章——《**Code execution with MCP: Building more efficient agents**》。这项设计与 Cloudflare 同期提出的 **“Code Mode”** 不谋而合，提出了一个看似简单却影响深远的架构翻转：不要再强迫大语言模型（LLM）通过死板的 JSON 函数调用逐一触发工具，而是**将 MCP 服务器呈现为沙箱环境中的 TypeScript 代码 API**。这个架构转变把原本需要 **150,000 Tokens** 的工作负载压缩到 **2,000 Tokens（节省 98.7%）**，让上万行电子表格与敏感客户信息完全不进入模型上下文，并为后来的 Cloudflare V8 Isolate（V8 引擎内的轻量级隔离 JavaScript/WebAssembly 运行时）Code Mode、Pydantic Monty 以及 FastMCP `CodeMode` 奠定了标准蓝图。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://www.anthropic.com/engineering/code-execution-with-mcp" target="_blank" rel="noopener noreferrer">Code execution with MCP: Building more efficient agents</a> · <a href="https://blog.cloudflare.com/code-mode/" target="_blank" rel="noopener noreferrer">Cloudflare: Code Mode</a> · <a href="https://gofastmcp.com/docs/servers/transforms/code-mode" target="_blank" rel="noopener noreferrer">FastMCP: Code Mode Transform</a> · <a href="https://github.com/pydantic/monty" target="_blank" rel="noopener noreferrer">pydantic/monty</a></p>

<figure class="mfig">
  <img src="/images/anthropic-code-execution-with-mcp/fig01-anthropic-code-execution-official.avif" alt="Anthropic 官方工程图解，对比传统直接 MCP 工具调用与通过代码执行操作 MCP 服务器的差异" loading="lazy" />
  <figcaption>图 1 — Anthropic 官方工程示意图，对比传统直接调用 MCP 工具（所有定义与中间结果都必须经过模型）与“以代码执行操作 MCP”的架构差异。来源：<a href="https://www.anthropic.com/engineering/code-execution-with-mcp" target="_blank" rel="noopener noreferrer">anthropic.com/engineering/code-execution-with-mcp</a>。</figcaption>
</figure>

---

## 1. 核心观念白话导读与术语速查表

如果你平时熟悉的是后端 Web 开发或基础设施，而不是 AI 研究领域，MCP 性能优化的术语一开始可能会显得有些抽象。以下用工程师最直觉的白话，逐一厘清本文会用到的所有专有名词：

- **MCP（Model Context Protocol，模型上下文协议）：** 由 Anthropic 主导的开放标准，就像是“AI Agent 界的 USB-C”。你的 Agent 应用程序内置一个 **MCP Client（客户端）**，就能通过统一协议连接多个封装了 Google Drive、Salesforce、Slack 或内部数据库的 **MCP Server（服务器）**，不必再为每个服务手写不同格式的 REST 适配器。
- **JSON-RPC：** 一种以 JSON 编码的轻量级远程过程调用（RPC）协议。传统 MCP Client 与 Server 之间，就是靠结构化的 JSON-RPC 消息来交换工具定义与执行结果。
- **Context Window（上下文窗口）：** LLM 在单次推理中的“工作内存”上限。系统提示词、工具定义、用户提问、中间工具返回值与模型生成的回答，全部都必须塞进这个固定大小的 Token 预算里。
- **Token Bloat（Token 膨胀）：** 把大量用不到的工具说明书或原始数据整包倒进 Context Window，白白占用工作内存。每多一个多余的 Token，都会直接拉高 API 费用并拖慢响应速度。
- **Progressive Disclosure（渐进式披露）：** 界面与系统设计的经典原则——“需要时才展开细节”。与其在模型读懂问题前就把 500 份工具手册全部摊在桌上，不如让模型先浏览目录或执行轻量搜索，只加载完成当前任务所需的那 2、3 个工具。
- **`detail_level`（详细层级参数）：** 加在 `search_tools` 搜索工具上的参数，让 Agent 可以自己决定要拿回多少元数据——例如只看工具名称（`name`）、名称加简介（`name + description`），或只有在确定要调用时才读取完整的参数 Schema。
- **TypeScript SDK / API：** 与其把工具暴露成单发式的 JSON Schema，Agent Harness（包裹 LLM 与沙箱的宿主协调层）会为每个工具生成具备强类型标注的 TypeScript 包装函数（例如 `gdrive.getDocument(...)`），底层统一调用 `callMCPTool(...)`。因为 LLM 在训练过程中看过海量 TypeScript 代码，组合这类 API 几乎是本能。
- **Sandbox（沙箱环境）：** 一个受到严格隔离的代码执行环境（例如容器、MicroVM、V8 Isolate 或以 Rust 编写的轻量 Python 解释器），具备明确的 CPU、内存、文件系统与网络访问上限，确保 Agent 写出的代码不会伤及宿主机。
- **Control Flow（控制流）：** 编程语言中最基本的 `if/else` 条件判断、`while` 循环、`try/catch` 异常处理与 `Promise.all` 并发执行。在沙箱中直接用代码跑完这些逻辑，就不需要每走一步就回头问一次 LLM。
- **Round-Trip Latency（往返延迟）与 TTFT：** 每次 Agent 停下来把工具结果送回 LLM、等待模型吐出下一步指令，都要付出一次网络与推理往返成本。**TTFT（Time to First Token，首字延迟）** 是模型开始输出第一个字符前的等待时间；减少无谓的 LLM 轮次就能大幅压低端到端延迟。
- **PII（Personally Identifiable Information，个人可识别信息）：** 电子邮件信箱、手机号码、真实姓名或客户 ID 等敏感字段，在企业合规场景下绝不该直接暴露在 LLM 提示词或第三方模型供应商的日志中。
- **Tokenization（隐私去标识化 / 代币化）：** 请注意不要与 LLM 切分文字的 Subword Token 搞混！在数据安全领域，**PII Tokenization** 指的是由 MCP Client 在数据送进模型前进行拦截，把真实信息替换成 `[EMAIL_1]`、`[PHONE_1]` 这类不透明的占位符；等下游工具真的要写入目标系统时，再由 Client 查表还原成真实数据。
- **State Persistence（状态持久化）与 `SKILL.md`：** 让 Agent 把中间处理完的文件（如 `./workspace/leads.csv`）与经过验证的辅助函数（如 `./skills/save-sheet-as-csv.ts`）写入硬盘。只要再为这些函数加上一份 `SKILL.md` 说明文件，临时写出的脚本就能升级为可重复调用的结构化 **Agent Skill**。

### 关键术语速查表

| 术语 | 白话意义 | 在 Code Mode MCP 中的关键角色 |
| :--- | :--- | :--- |
| **MCP / JSON-RPC** | 连接 Agent 与外部工具的通用 JSON 协议 | 统一了工具集成，但传统做法会把所有 Schema 塞爆上下文 |
| **Context Window** | LLM 单次请求的固定工作内存 | 被未使用的工具定义占满后，模型推理空间与准确度都会下降 |
| **Progressive Disclosure** | 通过目录浏览或 `search_tools` 按需加载工具 | 将前置提示词规模压缩高达 **98.7%**（`150k → 2k` Tokens） |
| **`detail_level`** | `search_tools` 控制返回详尽度的参数 | 先用低成本扫描工具目录，最后才读取完整类型定义 |
| **Sandbox（沙箱）** | 具备 CPU、内存与 I/O 隔离限制的执行环境 | 安全执行 LLM 动态生成的 TypeScript 或 Python 代码 |
| **Control Flow（控制流）** | 在代码内执行循环、条件与 `Promise.all` | 用单次原生执行取代缓慢的多轮 LLM 工具调用往返 |
| **PII Tokenization** | 在 Client 边界将真实 Email/电话替换为 `[EMAIL_1]` | 让敏感数据在工具间安全流动，完全不进入 LLM 上下文 |
| **State 与 `SKILL.md`** | 持久化 `./workspace` 文件与文档化的函数模块 | 让 Agent 能断点续传长任务，并持续积累可复用技能库 |

---

## 2. 传统 MCP 的两大架构瓶颈

在标准的“直接工具调用（Direct Tool-Calling）”MCP 客户端中，流程非常直觉：Client 连上所有配置好的 MCP Server，抓回每一个工具的 JSON Schema，全部塞进模型的 System Prompt，接着等待模型一次发出一个结构化的工具调用。当工具只有 5 到 10 个时，这套做法毫无问题；但一旦进入企业级规模——同时挂载 Google Drive、Salesforce、Slack、Jira、GitHub 与内部数据库等数百甚至上千个工具时，两个结构性瓶颈会立刻拖垮成本与稳定度。

### 瓶颈一：Context Window 过载（Tool Definitions Overload）

每个 MCP 工具定义都包含名称、文字描述、参数类型、枚举值与返回结构说明：

```text
gdrive.getDocument
Description: Retrieves a document from Google Drive
Parameters:
  documentId (required, string): The ID of the document to retrieve
  fields (optional, string): Specific fields to return
Returns: Document object with title, body content, metadata, permissions, etc.

salesforce.updateRecord
Description: Updates a record in Salesforce
Parameters:
  objectType (required, string): Type of Salesforce object (Lead, Contact, Account, etc.)
  recordId (required, string): The ID of the record to update
  data (required, object): Fields to update with their new values
Returns: Updated record object with confirmation
```

当 Agent 连接上千个工具时，光是在开场把所有定义加载上下文，就必须让模型先吞下**数十万个 Tokens，甚至还没开始读用户的真实请求**。每一轮对话你都在为这些固定负载付费，TTFT 延迟节节攀升，注意力机制也会因为无关的 Schema 过多而变钝。

### 瓶颈二：中间结果膨胀（Intermediate Result Bloat）

更致命的是，在直接调用模式下，**每一次工具返回的中间结果都必须经过模型的 Context Window**。想象一个常见的任务：“*从 Google Drive 下载我的会议逐字稿，并附加到 Salesforce 潜在客户记录中。*”

在传统 MCP 循环里会发生什么事？

1. 模型调用 `gdrive.getDocument(documentId: "abc123")`。
2. MCP Client 把整份逐字稿原封不动塞进模型的 Context Window。
3. 模型接着必须在调用 `salesforce.updateRecord(...)` 时，**把整份逐字稿一字不漏地重新输出到 `Notes` 参数里**。

一场两小时的销售会议逐字稿，往往就高达 **50,000 Tokens——而且整份数据在模型里来回流了两次**。如果遇到更大的文件或数 MB 的报表，还会直接撞破 Context Window 上限导致工作流崩溃；就算没爆掉，要求 LLM 在工具参数之间逐字复制数万个 Token，也极易出现漏字、截断或幻觉篡改。

---

## 3. Anthropic 的架构翻转：将 MCP 服务器建模为文件系统代码 API

Anthropic 的核心洞见（与 Cloudflare 提出的“Code Mode”完全一致）在于：**LLM 本来就极其擅长浏览文件系统与编写 TypeScript**。与其把 MCP 工具当成扁平的 JSON-RPC Schema 硬塞进提示词，不如让 Agent Harness 把所有已连接的 MCP 服务器，映射成一棵**具备强类型的 TypeScript 模块目录树**。

### 以 `./servers/<server>/<tool>.ts` 呈现工具接口

每个 MCP 工具都会被封装成一个简洁、可自我说明的 TypeScript 函数，底层再通过 `callMCPTool` 桥接回 MCP Client：

```typescript
// ./servers/google-drive/getDocument.ts
import { callMCPTool } from "../../../client.js";

interface GetDocumentInput {
  documentId: string;
}

interface GetDocumentResponse {
  content: string;
}

/* Read a document from Google Drive */
export async function getDocument(
  input: GetDocumentInput
): Promise<GetDocumentResponse> {
  return callMCPTool<GetDocumentResponse>('google_drive__get_document', input);
}
```

现在看看同一个“Google Drive 逐字稿写入 Salesforce”任务，改由 Agent 编写代码时会变成什么样子：

```typescript
// Read transcript from Google Docs and add to Salesforce prospect
import * as gdrive from './servers/google-drive';
import * as salesforce from './servers/salesforce';

const transcript = (await gdrive.getDocument({ documentId: 'abc123' })).content;
await salesforce.updateRecord({
  objectType: 'SalesMeeting',
  recordId: '00Q5f000001abcXYZ',
  data: { Notes: transcript }
});
```

注意这里发生的质变：
- **逐字稿 Token 零消耗：** `transcript` 只是沙箱执行环境中的一个局部变量，直接从 `gdrive.getDocument` 流进 `salesforce.updateRecord`，完全不经过 LLM，也不会有复制粘贴的错误风险。
- **极小化的 Schema 占用：** 模型只读取了完成这个任务真正需要的两个 TypeScript 定义文件。

### 渐进式披露与 `search_tools(detail_level)`

既然不预先加载全部工具，Agent 怎么知道有 `getDocument.ts` 和 `updateRecord.ts`？Anthropic 提出了两种互补的**渐进式披露（Progressive Disclosure）**机制：

1. **文件系统探索：** Agent 先列出 `./servers/` 目录确认有哪些服务（如 `google-drive`、`salesforce`、`slack`），再列出目标文件夹下的文件，最后只读取 `getDocument.ts` 与 `updateRecord.ts` 的接口定义。
2. **附带 `detail_level` 的 `search_tools`：** 当工具数量极为庞大时，服务器或 Harness 可以提供 `search_tools` 搜索工具并开放 `detail_level` 参数——让 Agent 先用**仅返回名称**的模式快速扫描，再用**名称＋简介**筛选候选工具，最后才对确定要用的 1～2 个工具拉取**完整 Schema**。

在 Anthropic 的实测案例中，从“预先加载全部工具定义”改为“通过文件系统／代码按需探索”，Token 消耗直接从 **150,000 Tokens 暴降到 2,000 Tokens——时间、成本与 Token 用量同步节省了 98.7%**。

<figure class="mfig">
  <img src="/images/anthropic-code-execution-with-mcp/fig02-mcp-filesystem-discovery-zh-hans.svg" alt="图解传统预先加载 150,000 Tokens 工具定义与渐进式文件系统发现 2,000 Tokens 的对比" loading="lazy" />
  <figcaption>图 2 — 渐进式工具发现：Agent 不再一次吞下所有 MCP Schema（150,000 Tokens），而是探索 <code>./servers/</code> 或调用 <code>search_tools(detail_level)</code> 按需读取 TypeScript 模块（2,000 Tokens，减少 98.7%）。</figcaption>
</figure>

---

## 4. 沙箱内大数据过滤、控制流、PII 隐私隔离与状态持久化

一旦 Agent 拥有代码执行沙箱、文件系统读写权限以及 MCP Client 桥接器，软件工程领域积累数十年的成熟模式就能直接套用到 AI Agent 身上。

### 1. 沙箱内大型数据过滤与聚合

假设 Agent 需要检查一份 **10,000 行的 Google 电子表格**里的待处理订单。传统直接调用 `gdrive.getSheet` 会把 10,000 行全部灌进 LLM 上下文让模型人工筛选；在 Code Mode 下，过滤直接发生在沙箱内存里：

```typescript
const allRows = await gdrive.getSheet({ sheetId: 'abc123' });
const pendingOrders = allRows.filter(row => row["Status"] === 'pending');

console.log(`Found ${pendingOrders.length} pending orders`);
console.log(pendingOrders.slice(0, 5)); // Only log first 5 for review
```

模型最终看到的只有总行数与**前 5 行数据，而不是 10,000 行**。同样的技巧也适用于 `GROUP BY` 统计聚合、跨数据源 Join（例如把 Stripe 账单与 Postgres 用户表对齐），或只提取特定字段——完全不必替用不到的数据行付费。

### 2. 原生控制流：摆脱多轮 LLM 往返

传统工具调用迫使 LLM 充当一个又慢又贵的 `while` 循环：发送一次调用、等结果回来、再思考下一步。通过代码执行，Agent 可以把**循环、条件树、`Promise.all` 并发与 `try/catch` 重试**一次写在同一个脚本里。

例如，在 Slack 频道轮询等待部署完成通知：

```typescript
let found = false;
while (!found) {
  const messages = await slack.getChannelHistory({ channel: 'C123456' });
  found = messages.some(m => m.text.includes('deployment complete'));
  if (!found) await new Promise(r => setTimeout(r, 5000));
}
console.log('Deployment notification received');
```

与其让模型与工具之间来回折返 10 几轮、每次都夹带休眠指令，不如让沙箱在本地跑完轮询循环，直到出现 `'deployment complete'` 才唤醒模型。把 `if/else` 判断交给执行环境，也能省下每个分支决策的 **TTFT 延迟**。

### 3. 保护隐私的 PII Tokenization

因为中间变量默认只留在沙箱内，模型只能看到脚本明确 `console.log` 或返回的内容。针对更敏感的合规工作负载，Anthropic 进一步示范了**由 MCP Client 自动执行的 PII 去标识化（Tokenization）**：

```typescript
const sheet = await gdrive.getSheet({ sheetId: 'abc123' });
for (const row of sheet.rows) {
  await salesforce.updateRecord({
    objectType: 'Lead',
    recordId: row.salesforceId,
    data: {
      Email: row.email,
      Phone: row.phone,
      Name: row.name
    }
  });
}
console.log(`Updated ${sheet.rows.length} leads`);
```

就算 Agent 为了调试而试图打印 `sheet.rows`，MCP Client 会在数据抵达模型前先拦截并替换 PII：

```typescript
// What the agent would see, if it logged sheet.rows:
[
  { salesforceId: '00Q...', email: '[EMAIL_1]', phone: '[PHONE_1]', name: '[NAME_1]' },
  { salesforceId: '00Q...', email: '[EMAIL_2]', phone: '[PHONE_2]', name: '[NAME_2]' },
  // ...
]
```

当脚本把 `row.email` 传给 `salesforce.updateRecord` 时，MCP Client 再通过内部对照表把 `[EMAIL_1]` **还原（Untokenize）**为真实邮箱。客户的真实 Email、电话与姓名就这样安全地从 Google Sheets 流向 Salesforce，**全程不曾进入 LLM 的上下文窗口**，工程团队也能借此设定确定性的安全规则，精准管控哪些系统允许还原哪类数据。

<figure class="mfig">
  <img src="/images/anthropic-code-execution-with-mcp/fig03-in-sandbox-pii-and-filtering-zh-hans.svg" alt="图解沙箱内将万行数据过滤为五行，以及 MCP Client 在 Google Sheets 与 Salesforce 之间进行 PII Tokenization" loading="lazy" />
  <figcaption>图 3 — 沙箱内数据卫生隔离：10,000 行电子表格先过滤为 5 行再输出给模型，同时由 MCP Client 将 PII 替换为 <code>[EMAIL_1]</code>、<code>[PHONE_1]</code>，确保真实个人数据绝不进入 LLM 上下文。</figcaption>
</figure>

### 4. 状态持久化与可复用的 `SKILL.md` 技能库

赋予沙箱读写 `./workspace` 目录的能力后，Agent 就能把长任务的中间状态存成文件，随时断点续传：

```typescript
const leads = await salesforce.query({
  query: 'SELECT Id, Email FROM Lead LIMIT 1000'
});
const csvData = leads.map(l => `${l.Id},${l.Email}`).join('\n');
await fs.writeFile('./workspace/leads.csv', csvData);

// Later execution picks up where it left off
const saved = await fs.readFile('./workspace/leads.csv', 'utf-8');
```

更进一步，当 Agent 成功写出一套稳定运行的逻辑，它可以把该函数持久化到 `./skills/` 文件夹，并搭配一份 **`SKILL.md`** 说明文件，让未来的任何执行轮次都能直接导入复用：

```typescript
// In ./skills/save-sheet-as-csv.ts
import * as gdrive from './servers/google-drive';

export async function saveSheetAsCsv(sheetId: string) {
  const data = await gdrive.getSheet({ sheetId });
  const csv = data.map(row => row.join(',')).join('\n');
  await fs.writeFile(`./workspace/sheet-${sheetId}.csv`, csv);
  return `./workspace/sheet-${sheetId}.csv`;
}
```

随着时间推移，Agent 会为自己积累出一套经过验证的高阶工具箱，而不必每次都从零重写样板代码。

### 必须权衡的代价：沙箱运维与安全成本

Anthropic 也坦率指出，代码执行并非没有代价。比起单纯的 JSON-RPC 工具调用，让模型动态执行代码需要建设**安全沙箱**，并落实严格的资源上限（CPU／内存／执行超时）、网络出口隔离与监控机制。工程团队必须将这些基础设施成本与 Token 节省、延迟下降带来的收益一并评估。

---

## 5. 从 Anthropic 出发：Code Mode MCP 生态系的演进光谱

Anthropic 在 2025 年 11 月发表的这套模式并未停留在概念验证，而是迅速催生了横跨 TypeScript／Edge 与 Python 生态系的专门执行环境。尽管底层哲学完全一致（以“渐进式探索＋沙箱执行代码”取代膨胀的工具目录与多轮往返），各家实现分别针对不同执行边界做了深度优化：

| 实现方案 | 语言与沙箱技术 | 工具发现机制 | 核心优势 |
| :--- | :--- | :--- | :--- |
| **Anthropic Code Execution with MCP** | TypeScript / Node 或 Deno 沙箱 | `./servers/` 虚拟文件系统 + `search_tools(detail_level)` | 奠定渐进式披露、PII Tokenization 与 `./skills` + `SKILL.md` 持久化标准蓝图 |
| **Cloudflare Code Mode** | TypeScript / **V8 Isolates**（Dynamic Worker Loaders） | 固定双工具接口：`search()` + `execute()` | 亚毫秒级 Isolate 冷启动；将数千个 Cloudflare API 端点压缩为固定 **~1,000 Tokens** 占用 |
| **Pydantic Monty（`pydantic/monty`）** | Python 子集 / **Rust 编写的微解释器** | 由宿主程序注入指定 Python 函数 | 微秒级启动且零容器开销；默认完全隔离文件系统、网络与环境变量 |
| **FastMCP `CodeMode`** | Python / `MontySandboxProvider`（可抽换） | `Search` + `GetSchemas` + `execute` 转换层 | 通过 `transforms=[CodeMode(...)]` 无痛套用到现有 Python FastMCP 服务器并限制内存与秒数 |

这四大实现共同勾勒出工具密集型 AI Agent 的现代标准架构：**由 LLM 以代码规划流程，由沙箱就地过滤大数据并隔离隐私，最后由 MCP Client 安全地桥接外部系统。**

---

## 6. 给工程团队的落地建议

1. **先盘点工具数量与数据体积：** 如果你的 Agent 只挂载不到 10 个轻量工具、返回几百字以内的 JSON，直接用传统 MCP 调用最简单也最省运维成本；一旦工具数突破数十个或经常处理万行以上报表，就该切换到 Code Mode。
2. **为搜索接口加上 `detail_level`：** 不要在搜索结果里一次返回所有参数 Schema。先让模型用名称列表扫描，再看简介，最后只对确定要调用的 1～3 个工具拉取完整类型定义。
3. **守住 MCP Client 边界的 PII 红线：** 把 MCP Client 当成安全网关——在数据进到沙箱标准输出（`stdout`）前先将 Email、电话与密钥代币化，只允许在授权的下游工具调用时还原。
4. **区分暂存工作区与可复用技能：** 把中途产出的 CSV 或 JSON 留在 `./workspace/`，把验证过的高频工作流提炼进 `./skills/` 并附上清楚的 `SKILL.md` 契约。

<p class="mfig-source-note"><span class="mfig-source-label">REFERENCES &amp; PRIMARY SOURCES</span> <a href="https://www.anthropic.com/engineering/code-execution-with-mcp" target="_blank" rel="noopener noreferrer">Code execution with MCP: Building more efficient agents</a> (Anthropic Engineering, Nov 4, 2025) · <a href="https://blog.cloudflare.com/code-mode/" target="_blank" rel="noopener noreferrer">Code Mode: the better way to use MCP</a> (Cloudflare) · <a href="https://blog.cloudflare.com/code-mode-mcp/" target="_blank" rel="noopener noreferrer">Code Mode MCP Server</a> (Cloudflare) · <a href="https://gofastmcp.com/docs/servers/transforms/code-mode" target="_blank" rel="noopener noreferrer">FastMCP CodeMode Transform Docs</a> · <a href="https://github.com/pydantic/monty" target="_blank" rel="noopener noreferrer">pydantic/monty on GitHub</a></p>
