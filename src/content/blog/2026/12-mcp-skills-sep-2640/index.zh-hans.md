---
title: "MCP Skills 扩展规范（SEP-2640）深度解析：通过 Resources、SHA-256 清单与渐进式披露安全交付 Agent Skills"
description: "深入剖析官方 MCP Skills 扩展规范（io.modelcontextprotocol/skills，SEP-2640）：能力协商、skill:// URI 结构、skills/list 与 skills/get 清单、resources/directory/read、渐进式披露架构、SHA-256 完整性验证与提示词注入防御。"
pubDate: 2026-12-12T00:45:00+01:00
category: "AI"
tags: ["MCP", "Model Context Protocol", "SEP-2640", "Agent Skills", "AI 代理", "JSON-RPC", "信息安全"]
keywords: ["MCP Skills 扩展规范", "SEP-2640", "io.modelcontextprotocol/skills", "Model Context Protocol", "Agent Skills SKILL.md", "skills/list skills/get", "resources/directory/read", "skill:// URI 协议", "MCP 渐进式披露", "MCP Skill SHA-256 验证"]
featured: false
author: "Alex.Hsiao"
readTime: "11 分钟阅读"
cardImage: ./cover.webp
cardImageAlt: "MCP Skills 扩展规范（SEP-2640）专题封面：呈现 Model Context Protocol 标志、渐进式披露分层与 ext-skills 架构图"
---

# MCP Skills 扩展规范（SEP-2640）深度解析：通过 Resources、SHA-256 清单与渐进式披露安全交付 Agent Skills

核心 Model Context Protocol（MCP）为 AI 代理提供了两个基础原语：`tools`（可执行的动作）与 `resources`（可读取的数据）。然而核心 MCP 一直缺少一种标准方式，让服务器在不把数千个 Token 塞进初始系统提示词的前提下，交付**程序性知识（procedural knowledge）**——也就是告诉代理*如何*以及*何时*串联多个工具的多步骤工作流程、领域惯例、模板与辅助脚本。由 Skills Over MCP 工作组维护、并于 2026 年 9 月正式定案（Final）的 **SEP-2640（Skills Extension，`io.modelcontextprotocol/skills`）**，正是通过既有的 MCP Resources 原语来交付 [Agent Skills](https://agentskills.io/)（`SKILL.md` 目录），同时补齐 SHA-256 完整性清单、按需延迟加载与严格的来源隔离机制。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/modelcontextprotocol/ext-skills" target="_blank" rel="noopener noreferrer">modelcontextprotocol/ext-skills (GitHub)</a> · <a href="https://github.com/modelcontextprotocol/ext-skills/blob/main/specification/beta/skills.mdx" target="_blank" rel="noopener noreferrer">Skills Extension Specification (Beta, 2026-07-28)</a> · <a href="https://modelcontextprotocol.io/seps/2640-skills-extension" target="_blank" rel="noopener noreferrer">SEP-2640: Skills Extension</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2640" target="_blank" rel="noopener noreferrer">PR #2640 (GitHub)</a> · <a href="https://modelcontextprotocol.io/extensions/skills/overview" target="_blank" rel="noopener noreferrer">MCP Skills Extension Overview</a> · <a href="https://modelcontextprotocol.io/community/working-groups/skills-over-mcp" target="_blank" rel="noopener noreferrer">Skills Over MCP Working Group</a></p>

---

## 1. 为何建立 `io.modelcontextprotocol/skills`

开发 MCP 服务器的团队很快会遇到一个共同瓶颈：即使服务器暴露了 30 个类型严谨的工具，模型在实战中仍可能因为不了解团队的操作顺序、异常退避策略或输出模板而失败。若把这些指南全部写进 `serverInfo` 或 `instructions`，每一轮对话的 Context Window 都会从第一回合就膨胀；若只依赖本地 `.agents/skills` 目录，则无法随着远程托管能力一起分发。

Skills Over MCP 工作组没有在 `tools`、`resources`、`prompts` 之外再造第四个顶层原语（早期 SEP-2076 曾探讨过该方案），而是选择直接建立在 **MCP Resources** 之上：

- **Skill 本质上是文件目录：** 一个 Agent Skill 是以 `SKILL.md`（YAML frontmatter 搭配 Markdown 指引）为核心的目录，并可附带 `references/`、`templates/`、`scripts/` 与 `examples/` 等辅助文件。
- **Resources 天生适合表达文件：** 重用 `resources` 原语可直接继承 URI 寻址、`resources/read`、`subscriptions/listen`（`resourceSubscriptions`）以及现有客户端传输层机制。
- **格式定义委派给 `agentskills.io`：** 本扩展规范只定义 **MCP 传输绑定（transport binding）**；YAML frontmatter 字段、命名规则与目录结构仍完全由 [Agent Skills 规范](https://agentskills.io/specification) 掌管，避免双头标准产生分歧。

<figure class="fig">
  <img src="/images/mcp-skills-sep-2640/fig01-mcp-ext-skills-repo.avif" alt="官方 modelcontextprotocol/ext-skills GitHub 仓库，托管 SEP-2640、Beta 规范、TypeScript/JSON Schema 与工作组文档" width="1200" height="675" loading="lazy" />
  <figcaption>图 1 — 官方 <code>modelcontextprotocol/ext-skills</code> 仓库收录了 Beta 版 <code>skills.mdx</code> 规范、由 TypeScript 生成的 JSON Schema 2020-12 定义文件，以及 Skills Over MCP 工作组的决策记录。来源：<a href="https://github.com/modelcontextprotocol/ext-skills" target="_blank" rel="noopener noreferrer">modelcontextprotocol/ext-skills</a>。</figcaption>
</figure>

---

## 2. 能力协商（`server/discover`）

本规范基于 MCP 核心协议修订版 `2026-07-28` 撰写，服务器会在能力协商阶段通过 `capabilities.extensions["io.modelcontextprotocol/skills"]` 声明支持：

```jsonc
{
  "capabilities": {
    "resources": {},
    "extensions": {
      "io.modelcontextprotocol/skills": {
        "directoryRead": true
      }
    }
  }
}
```

这项握手受三条强制规则约束：

1. **必须声明 `resources`：** 由于 Skill 文件是通过 `resources/read` 读取，任何声明 `io.modelcontextprotocol/skills` 的服务器**必须（MUST）**同时声明基础 `resources` 能力。
2. **核心方法为必备：** 声明此扩展的服务器**必须（MUST）**实现 `skills/list` 与 `skills/get`。
3. **`directoryRead` 控制目录读取：** 唯一的扩展设置 `directoryRead`（布尔值，默认 `false`）表示服务器是否实现 `resources/directory/read`。若服务器未明确声明 `directoryRead: true`，客户端**不得（MUST NOT）**调用 `resources/directory/read`。

对于尚未实现此扩展的旧版客户端，`skill://` URI 会自然降级为普通的 MCP Resources。

<figure class="fig">
  <img src="/images/mcp-skills-sep-2640/fig02-mcp-skills-spec-docs.avif" alt="modelcontextprotocol.io 上的官方 MCP Skills 扩展规范总览文档" width="1200" height="675" loading="lazy" />
  <figcaption>图 2 — <code>modelcontextprotocol.io</code> 上的官方总览文档，说明 Skills 扩展的能力协商、消息流程与客户端支持矩阵。来源：<a href="https://modelcontextprotocol.io/extensions/skills/overview" target="_blank" rel="noopener noreferrer">MCP Skills Extension Overview</a>。</figcaption>
</figure>

---

## 3. `skill://` URI 结构与跨来源标识

Skill 目录中的每个文件都以独立的 MCP Resource 暴露。服务器**建议（SHOULD）**使用 `skill://` URI 架构（在符合相同结构规则的前提下，也允许 `github://` 等领域原生架构）：

```text
skill://<skill-path>/<file-path>
```

| Skill 路径 | 相对文件路径 | Resource URI |
| :--- | :--- | :--- |
| `git-workflow` | `SKILL.md` | `skill://git-workflow/SKILL.md` |
| `pdf-processing` | `templates/invoice.md` | `skill://pdf-processing/templates/invoice.md` |
| `acme/billing/refunds` | `SKILL.md` | `skill://acme/billing/refunds/SKILL.md` |
| `acme/billing/refunds` | `examples/email.md` | `skill://acme/billing/refunds/examples/email.md` |

三项结构约束确保 `skill://` URI 无需额外往返请求即可判读：

- **显式 `SKILL.md`：** Skill 的入口永远是 `skill://<skill-path>/SKILL.md`，而其根目录为 `skill://<skill-path>`（不带末尾斜杠）。`SKILL.md` 内的相对路径引用（例如 `templates/invoice.md`）会相对于该目录解析，与本地文件系统行为完全一致。
- **最后一段路径必须等于 `frontmatter.name`：** 服务器可以加上组织前缀（如 `acme/billing/`），但 `<skill-path>` 的最后一段**必须（MUST）**等于 `SKILL.md` frontmatter 中的 `name` 字段。如此一来，宿主与模型直接从 URI 就能读取 Skill 名称，且 URI 的 authority 区段不具任何 DNS 或网络解析语义。
- **绑定服务器身份的标识对：** 两个已连接的服务器可能同时提供 `skill://refunds/SKILL.md`。因此，MCP 交付之 Skill 的唯一标识是 `(宿主指派的服务器身份, uri)` 配对，绝不能单靠 `uri` 作为键值。任何本地缓存或虚拟挂载路径都**必须（MUST）**编码来源服务器身份，防止不同服务器的同名 Skill 互相覆盖。

---

## 4. 核心方法与线协议类型

本扩展定义了三个 JSON-RPC 方法（`skills/list`、`skills/get` 以及可选的 `resources/directory/read`），并重用核心 `resources/read` 进行字节传输。

### `Skill` 与 `SkillResource` 数据结构

`skills/list` 与 `skills/get` 返回完全相同的 `Skill` 对象：

```typescript
interface SkillResource {
  uri: string;
  digest: string; // "sha256:{64 个小写十六进制字符}"
  size: number;   // digest 所涵盖的精确原始字节长度
}

interface Skill {
  uri: string; // SKILL.md 的 URI
  frontmatter: {
    name: string;
    description: string;
    [key: string]: unknown; // 原封不动传递的 YAML frontmatter 字段
  };
  resources: SkillResource[] | "dynamic";
  _meta?: MetaObject; // 扩展专用键使用 "io.modelcontextprotocol.skills/" 前缀
}
```

为了限制单一 Skill 对宿主造成的资源负担，SEP-2640 明定两项上限：每个 Skill 最多 **512 个 `resources` 条目**，且总文件大小上限为 **16 MiB（16,777,216 bytes）**——宿主在下载任何文件之前，即可直接从清单检查这两项限制。

### `skills/list` 与 `skills/get`

- **`skills/list`（目录与清单列举）：** 返回支持分页（`cursor` / `nextCursor`）与缓存提示（`ttlMs`、`cacheScope`）的 `Skill` 数组，且 `resultType` 固定为 `"complete"`。值得注意的是，若服务器通过动态生成提供数千个端点 Skill 或代理外部索引，它**可以（MAY）**返回空清单或部分清单。宿主**不得（MUST NOT）**将空的 `skills/list` 视为服务器没有 Skill 的证据。
- **`skills/get`（单一 URI 查询与更新）：** 接受 `params.uri`（`SKILL.md` 的 URI）并返回单一 `Skill` 条目。这解决了两大需求：验证出现在服务器 `instructions` 中但未列于清单的 Skill，以及在 Skill 更新后单独刷新其 SHA-256 摘要，而不必重新列举整份目录。若 URI 不存在，服务器返回 JSON-RPC `-32602`（Invalid params）。

### `resources/read` 与 `resources/directory/read`

- **`resources/read`（纯字节传输）：** 按需读取 `SKILL.md` 与辅助文件。仅通过 `resources/read` 读取 `SKILL.md` **不会**激活该 Skill；唯有经过宿主验证与用户批准的 Skill 加载路径，才会真正激活它。
- **`resources/directory/read`（局部目录列举）：** 当服务器声明 `directoryRead: true` 时，宿主可列出任一目录资源的直接子项（例如 `skill://pdf-processing/templates`），子目录会以 `mimeType: "inode/directory"` 标记。对静态 Skill 而言，已持有条目中的 `resources` 清单仍具最高权威：若目录读取发现了清单外的新增文件，宿主**不得（MUST NOT）**直接读取，必须先通过 `skills/get` 更新清单并重新取得用户批准。

---

## 5. 渐进式披露架构（Progressive Disclosure）

为何要设计这套机制，而不直接把指令放进 `tools/list` 或系统提示词？因为**渐进式披露**能让 Context Window 的消耗严格正比于代理在当次会话实际用到的内容：

1. **第一阶段 — 目录探索（仅元数据）：** 宿主调用 `skills/list`（或对指定 URI 调用 `skills/get`），仅将 `frontmatter.name`、`frontmatter.description` 与来源服务器标签呈现给模型，不下载任何 `SKILL.md` 正文或辅助文件。
2. **第二阶段 — 按需激活（`SKILL.md`）：** 只有当模型决定采用某个 Skill 时，宿主才取得用户批准、调用 `resources/read` 读取 `skill://<skill-path>/SKILL.md`、验证文件大小、SHA-256 摘要与 frontmatter，最后将工作流程指引注入上下文。
3. **第三阶段 — 延迟读取辅助文件：** 脚本、模板与参考文档仅在工作流程实际执行到该步骤时，才通过 `resources/read`（或 `resources/directory/read`）逐一抓取。

<figure class="mfig">
  <img src="/images/mcp-skills-sep-2640/fig03-mcp-skills-progressive-disclosure-zh-hans.svg" alt="MCP Skills 扩展规范的三阶段渐进式披露架构：目录探索、按需激活与延迟读取辅助文件" loading="lazy" />
  <figcaption>图 3 — <code>io.modelcontextprotocol/skills</code> 的三阶段渐进式披露模型：宿主先通过完整转发的 frontmatter 建立索引，仅在选用时加载 <code>SKILL.md</code>，并在实际需要时才延迟抓取辅助文件。</figcaption>
</figure>

<figure class="mfig">
  <img src="/images/mcp-skills-sep-2640/fig04-mcp-skills-protocol-flow-zh-hans.svg" alt="MCP Skills 扩展规范完整 JSON-RPC 消息流：server/discover、skills/list、内容绑定批准、SHA-256 验证读取、目录列举与 skills/get 更新" loading="lazy" />
  <figcaption>图 4 — 端到端 JSON-RPC 协议流程：能力协商、清单获取、内容绑定批准、经 SHA-256 验证的 <code>resources/read</code>、目录列举，以及目录异动时通过 <code>skills/get</code> 刷新清单。</figcaption>
</figure>

---

## 6. 完整性验证与安全防御

由于 Skill 内容是直接送入 LLM 的指令文本，SEP-2640 明确将通过 MCP 交付的 Skill 视为**比远程工具调用风险更高的攻击面**：恶意或遭入侵的服务器可能发动提示词注入（prompt injection）、诱使宿主执行夹带脚本，或冒充本地 Skill。

- **字节长度、SHA-256 与 Frontmatter 验证：** 每次读取静态 Skill `resources` 清单中的文件时，**必须（MUST）**同时验证 `size` 与 `digest`（`sha256:{hex}`）。获取 `SKILL.md` 后，宿主**必须（MUST）**解析其 YAML frontmatter 并逐字段比对是否与清单条目完全一致。
- **摘要不是信任锚点（Trust Anchor）：** 摘要未经数字签名，且由提供文件内容的同一台服务器（或中间网关）提供。摘要吻合只代表“清单与文件字节一致”，**不代表**服务器本身值得信任。
- **内容绑定批准（Content-Bound Approval）：** 宿主若持久化存储用户对单一 Skill 的批准，该批准**必须（MUST）**绑定于批准当下观察到的整组 `resources`（每个 `uri` 与 `digest`）。只要后续 `skills/list` 或 `skills/get` 返回任何文件异动、新增或移除（包含嵌套 Skill 的变动），旧批准即自动失效。`"resources": "dynamic"` 的动态 Skill 无法进行内容绑定，宿主**可以（MAY）**拒绝加载。
- **来源标记与禁止静默遮蔽：** 宿主**必须（MUST）**以宿主指派的服务器标签（而非服务器自报的 `serverInfo.name`）标记 Skill 来源，且**不得（MUST NOT）**让远程 Skill 静默遮蔽或取代本地文件系统或另一台服务器的同名 Skill。
- **跨来源混淆代理人防护与执行闸门：** 来自服务器 A 的 Skill **不得（MUST NOT）**在未经明确双边批准的情况下对服务器 B 触发 `resources/read`。对于远程 MCP Skill，frontmatter 中的 `allowed-tools` 权限声明**必须（MUST）**被忽略，除非用户明确批准；任何本地磁盘缓存也**必须（MUST）**排除在本地文件系统 Skill 发现路径之外，避免缓存后的远程字节意外取得本地信任。

---

## 7. 横向比较：`io.modelcontextprotocol/skills` 与 Prompts、Tools 及本地 Skills

| 比较维度 | `io.modelcontextprotocol/skills`（SEP-2640） | MCP `prompts` | MCP `tools` | 本地 `.agents/skills`（`SKILL.md`） |
| :--- | :--- | :--- | :--- | :--- |
| **核心定位** | 远程程序性工作流程与辅助文件 | 用户触发的参数化消息模板 | 服务器端可执行函数 | 本地仓库或用户层级工作流程 |
| **触发主体** | 模型或宿主的 Skill 加载流程 | 通常由用户选取（如 `/` 指令） | 模型（`tools/call`） | 模型或宿主运行环境 |
| **多文件支持** | 是（`SKILL.md` + 最多 512 文件 / 16 MiB，通过 `resources/read` 与 `resources/directory/read`） | 否（单一 Prompt 消息数组） | 否（结构化 JSON 参数与结果） | 是（直接通过本地文件系统读取） |
| **Context 占用** | 渐进式披露（先看 frontmatter，按需读正文与文件） | 仅在触发时注入 | 工具 Schema 持续常驻于 Context | 渐进式披露（先看 frontmatter） |
| **完整性与批准** | 逐文件 SHA-256 + `size` 清单；内容绑定批准 | 除传输层外无额外验证 | 单次调用或工具层级批准 | 本地文件系统信任 / Git 审查 |
| **信任边界** | 不可信的远程输入；强制来源标记；封锁 `allowed-tools` | 服务器提供的模板 | 服务器端执行 | 本地工作区 / 用户信任 |

---

## 总结

`io.modelcontextprotocol/skills`（SEP-2640）为 MCP 服务器提供了一套简洁且可组合的标准，让团队能在不撑爆 Context Window、也不另造冗余协议原语的前提下安全分发 Agent Skills。通过结合 `skills/list` 与 `skills/get` 清单、`skill://` 资源寻址、可选的 `resources/directory/read` 目录遍历，以及严格的内容绑定 SHA-256 验证，宿主得以在明确的信任边界内探索并执行远程工作流程。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/modelcontextprotocol/ext-skills" target="_blank" rel="noopener noreferrer">modelcontextprotocol/ext-skills (GitHub)</a> · <a href="https://github.com/modelcontextprotocol/ext-skills/blob/main/specification/beta/skills.mdx" target="_blank" rel="noopener noreferrer">Skills Extension Specification (Beta, 2026-07-28)</a> · <a href="https://github.com/modelcontextprotocol/ext-skills/blob/main/schema/beta/schema.ts" target="_blank" rel="noopener noreferrer">schema/beta/schema.ts</a> · <a href="https://github.com/modelcontextprotocol/ext-skills/blob/main/docs/rationale.md" target="_blank" rel="noopener noreferrer">Design Rationale (docs/rationale.md)</a> · <a href="https://modelcontextprotocol.io/seps/2640-skills-extension" target="_blank" rel="noopener noreferrer">SEP-2640: Skills Extension</a> · <a href="https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2640" target="_blank" rel="noopener noreferrer">PR #2640 (GitHub)</a> · <a href="https://modelcontextprotocol.io/extensions/skills/overview" target="_blank" rel="noopener noreferrer">MCP Skills Extension Overview</a> · <a href="https://modelcontextprotocol.io/community/working-groups/skills-over-mcp" target="_blank" rel="noopener noreferrer">Skills Over MCP Working Group</a></p>
