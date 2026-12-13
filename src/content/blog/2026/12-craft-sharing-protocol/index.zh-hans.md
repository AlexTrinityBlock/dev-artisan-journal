---
title: "Craft Sharing Protocol (CSP) 深度解析：AI Agent 如何捕获、验证并安全共享实战经验"
description: "深入解析开放协议 Craft Sharing Protocol (CSP v0.19.0)：四层 JSON-RPC 2.0 / OpenRPC 架构、StoreUri 与 SHA-256 钉选的 CraftUri 数据模型、RFC 8785 清单哈希验证、隔离式清理与提示注入审计，以及它如何与 MCP、A2A 和 Agent Skills 互补。"
pubDate: 2026-12-12T10:48:08+01:00
category: "AI"
tags: ["AI Agents", "Craft Sharing Protocol", "JSON-RPC", "OpenRPC", "MCP", "Agent Skills", "Security"]
keywords: ["Craft Sharing Protocol", "CSP v0.19.0", "AI Agent 知识共享", "CraftUri SHA-256", "RFC 8785 JCS", "JSON-RPC 2.0 OpenRPC", "CSP Agent Kit", "CSP Inspector", "提示注入审计", "MCP A2A Agent Skills"]
featured: false
author: "Alex.Hsiao"
readTime: "11 min read"
cardImage: ./cover.webp
cardImageAlt: "Craft Sharing Protocol (CSP v0.19.0) 专题封面：包含官方 CSP 标志、CSP Inspector JSON-RPC 界面与四层架构图"
---

# Craft Sharing Protocol (CSP) 深度解析：AI Agent 如何捕获、验证并安全共享实战经验

每个引入 AI 编程或自动化工作流 Agent 的团队都会遇到相同的痛点：一位工程师花了 40 分钟引导 Agent 绕过某个隐晦的构建失败、ERP 重试重复写入问题或特定领域的格式规范，第二天另一位同事的 Agent 却在全新会话中重蹈覆辙。由 Sebastien Paquet 与 Jordan Prince Tremblay 共同提出、采用 Apache 2.0 协议开源的 **Craft Sharing Protocol (CSP)**，正是为此而生的开放规范——让团队能将 AI Agent 从实战中学到的经验，安全地发布、检索并进行密码学验证。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://craftsharingprotocol.org/" target="_blank" rel="noopener noreferrer">Craft Sharing Protocol</a> · <a href="https://github.com/craftsharingprotocol/craftsharingprotocol" target="_blank" rel="noopener noreferrer">craftsharingprotocol/craftsharingprotocol (GitHub)</a> · <a href="https://craftsharingprotocol.org/specification/protocol" target="_blank" rel="noopener noreferrer">CSP 协议规范 (v0.19.0)</a> · <a href="https://craftsharingprotocol.org/specification/data-model" target="_blank" rel="noopener noreferrer">CSP 数据模型</a> · <a href="https://craftsharingprotocol.org/specification/openrpc" target="_blank" rel="noopener noreferrer">OpenRPC 规范</a> · <a href="https://craftsharingprotocol.org/implementations/agent-kit" target="_blank" rel="noopener noreferrer">CSP Agent Kit</a> · <a href="https://craftsharingprotocol.org/developer-tools/inspector" target="_blank" rel="noopener noreferrer">CSP Inspector</a></p>

---

## 1. 生态定位：与 MCP、A2A 及 Agent Skills 的互补关系

当前的 AI Agent 生态已拥有工具连接、Agent 间通信与能力封装等开放标准，但仍缺乏一套标准来规范**实战经验（empirical lessons）**如何在团队间安全流转：

| 标准协议 | 核心职责 | 与 CSP 的协作方式 |
| :--- | :--- | :--- |
| **MCP (Model Context Protocol)** | 连接 Agent 与外部工具或数据源 | MCP 工具可在底层调用 CSP，向受信任的 Store 搜索并获取经过验证的 Craft。 |
| **A2A (Agent2Agent)** | 连接不同 Agent 进行任务委派 | 通过 A2A 协作的多个 Agent，可共同引用团队或组织 Store 中的共享 Craft。 |
| **Agent Skills** | 封装可重复执行的能力（`SKILL.md` + 脚本与资产） | Craft 可将 `SKILL.md` **打包**为受版本管控的资产，或在 `CRAFT.md` 中**链接**外部 Skill 并补充适用情境。 |
| **CSP (Craft Sharing Protocol)** | 捕获、脱敏、索引并验证可重用经验（**Crafts**） | 提供不可变的修订版摘要（digest）、生命周期状态（弃用/撤销）与客户端安全闸门。 |

简而言之，Agent Skill 封装的是“*如何执行*某项能力”，而 **Craft** 记录的是“*什么方法有效、何时适用、何时排除，以及如何验证结果*”，并为团队提供跨 Store 钉选精确版本的治理机制。

---

## 2. 四层架构设计：确定性核心与隔离式混合安全检查

CSP（当前规范预发布版本为 `v0.19.0`）的核心设计哲学，是让传输、存储与完整性验证层保持**严格的确定性（Deterministic）**，仅在需要自然语言判断的边缘环节使用隔离的 LLM 安全检查。

<figure class="fig">
  <img src="/images/craft-sharing-protocol/fig01-csp-architecture.avif" alt="Craft Sharing Protocol 四层架构图：包含 Craft Store 后端、JSON-RPC 2.0 协议与 Python SDK、具备确定性 CLI 与隔离混合式安全检查的 CSP Agent Kit，以及自备 LLM Agent" width="1080" height="1350" loading="lazy" />
  <figcaption>图 1 — CSP 四层架构：底层为确定性的 Store 后端与 JSON-RPC 2.0 协议核心，上层由 CSP Agent Kit（CLI、隔离式清理/审计代理与插件）对接任意 LLM Agent。来源：<a href="https://craftsharingprotocol.org/implementations/agent-kit" target="_blank" rel="noopener noreferrer">CSP Agent Kit &amp; Architecture</a>。</figcaption>
</figure>

1. **Craft Store 后端（确定性）：** 官方提供本地 POSIX 文件系统（**File**）与 **GitHub**（`github.com` / GitHub Enterprise）参考后端；开发者也可自行实现对接 S3 或企业平台（如 ServiceNow）的后端，对外暴露完全一致的 RPC 契约。
2. **协议与 SDK（确定性）：** 通过 `stdio` 传输以换行分隔的 UTF-8 **JSON-RPC 2.0** 消息，并由 **OpenRPC 1.4.1** 完整定义。官方 **Python SDK** 负责处理 URI 规范化、摘要验证与 Schema 校验。
3. **CSP Agent Kit（CLI + 混合安全检查 + 插件）：**
   - **CSP CLI：** 提供确定性的工作区、Store 与 Craft 管理命令（`csp craft show`、`validate`、`status`）。
   - **隔离式安全检查（混合式）：** 通过独立隔离的 Agent 执行**清理（Cleaning）**（发布前移除凭证、客户数据与本机路径）与**审计（Auditing）**（加载前扫描提示注入攻击）。
   - **插件（Skills 与 Hooks，LLM）：** 在对话中实时提示 Craft Hints，并提供 `/csp:setup`、`/csp:capture`、`/csp:share` 与 `/csp:discover` 命令。
4. **自备 Agent（LLM）：** 参考插件主要针对 Claude Code 测试，但底层协议与 CLI 完全与特定 Harness 无关。

---

## 3. 数据模型：`StoreUri`、`CraftUri` 与不可变修订版

CSP 数据模型（`specification/spec/data-model.md`）严格区分**可变的 Store 索引**与**不可变的修订版字节**，确保读者每次取回的内容都与当初审查的版本完全一致。

### `StoreUri` 与严格位置规范化

`StoreUri` 将 `csp+` 与位置协议结合（例如 `csp+file:///srv/crafts/team` 或 `csp+https://github.com/servicenow/csp-published-hello`）。在匹配本地受信任的后端注册配置前，客户端与后端必须进行规范化并拒绝以下输入：

- 空路径段、`.` 或 `..`（含百分号编码形式）、非根目录的结尾斜杠，以及编码后的 `/`、`\` 或 NUL 字节。
- IP 字面值、Loopback、Link-local 与私有网络地址（除非本地受信任注册配置明确指定该主机），以防止通过恶意 Craft 引用发动 SSRF 攻击。

### `CraftUri` 与摘要钉选

`CraftUri` 在 `StoreUri` 之后接上带类型的 ID（前缀为 `craft`、后缀为加密随机 **UUIDv4** 的 **TypeID**，明确禁止使用 UUIDv7 默认生成器）以及可选的 SHA-256 修订版摘要：

```text
# 未钉选：解析至 Store 当前的 default_revision_digest
csp+https://example.com/alice/work#craft_4z3gq4mysx9j79mr9dby5grfgq

# 已钉选：以密码学方式绑定至单一不可变修订版
csp+https://example.com/alice/work#craft_4z3gq4mysx9j79mr9dby5grfgq@sha256:0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef
```

在 Store 中，每个 Craft 修订版包含：

- **`CRAFT.md`：** 包含 YAML Frontmatter（`csp_spec`、`id`、`name`、`description`、`kinds` 如 `procedure`、`applicability_contexts` 及附带 `UserUri` 的 `provenance`）与 Markdown 指引正文。
- **可选附带资产：** 检查清单、参考脚本或打包的 `SKILL.md` 文件（绝对不会自动执行）。
- **`craft_manifest.json`：** 精确记录 `CRAFT.md` 与所有资产的字节 `size` 及 `sha256`。修订版本身的摘要，则是对 `craft_manifest.json` 进行 **RFC 8785 (JSON Canonicalization Scheme)** 规范化后计算的 SHA-256。
- **`craft_index.json`：** Store 层级的可变索引，记录 `default_revision_digest`、`deprecated` 弃用信息、单一修订版的 `revoked` 撤销状态，以及删除后的永久 `tombstone` 墓碑记录。

---

## 4. 在实战对话中捕获经验：Craft Hints

CSP Agent Kit 不要求工程师中断开发手动编写文档，而是在会话中检测到人类对 Agent 的修正时主动提出 **Craft Hint**——且在未经人工明确点击前，绝不会自动保存或发布。

<figure class="fig">
  <img src="/images/craft-sharing-protocol/fig02-csp-craft-hints.avif" alt="CSP Agent Kit 的 Craft Hints 界面截图：用户修正 Agent 撰写的英国企业发布邮件后，右侧面板生成包含 Create、Copy 与 Ignore 按钮的 Craft Hint 卡片" width="1200" height="703" loading="lazy" />
  <figcaption>图 2 — Craft Hints 实战画面：当用户修正 Agent 的英国企业产品发布邮件（“先放客户实证数据、语气保持克制”）时，插件自动提炼出经验与适用情境，并提供 Create、Copy 与 Ignore 控件。来源：<a href="https://craftsharingprotocol.org/implementations/agent-kit" target="_blank" rel="noopener noreferrer">CSP Agent Kit</a>。</figcaption>
</figure>

点击 **Create**（或执行 `/csp:capture`）后，CSP 会先在本地草稿库创建草稿；当准备通过 `/csp:share` 分享给团队时，**隔离式清理代理**会先剔除密钥、个人隐私信息与本地路径，并将清理后的副本与目标 `StoreUri` 呈现给人类审查确认，核准后才调用 `crafts/publish`。

---

## 5. 安全模型与端到端验证管线

CSP 将**每一份 Craft 视为不受信任的输入**，即使它来自团队自建的 Store。正如规范所述：*“CraftUri 只是地址，不是作者身份或授权的证明。”*

<figure class="fig">
  <img src="/images/craft-sharing-protocol/fig04-csp-verification-pipeline.svg" alt="CSP v0.19.0 单色编辑风格流程图：展示发布端捕获、清理、人工核准、crafts/publish，经过 Store 信任边界，到消费端探索、钉选获取、RFC 8785 摘要验证与提示注入审计的完整流程" width="960" height="510" loading="lazy" />
  <figcaption>图 3 — CSP v0.19.0 端到端发布与验证获取管线：发布端的隔离清理与人工闸门，对应消费端的 RFC 8785 清单哈希校验与提示注入审计。</figcaption>
</figure>

符合规范的消费端会通过 JSON-RPC 2.0（`stdio`）依次执行以下验证：

1. **能力与上限探索（`rpc.discover`）：** 检查 `info.version` 兼容性（在 `1.0.0` 之前，次版本号变更即为不兼容变更），并读取 `x-csp-limits`（若声明支持 `crafts/publish` 或 `crafts/update`，`max_message_bytes` 必须至少达 48 MiB）。
2. **Store 身份解析（`stores/resolve`）：** 解析规范化后的 `StoreUri`，并以 `metadata_digest` 验证返回的 Store 元数据。
3. **检索与钉选获取（`crafts/search`、`crafts/list`、`crafts/fetch`）：**
   ```json
   {
     "jsonrpc": "2.0",
     "id": 3,
     "method": "crafts/fetch",
     "params": {
       "craft_uri": "csp+https://github.com/example/store#craft_4z3gq4mysx9j79mr9dby5grfgq@sha256:2968a53c..."
     }
   }
   ```
4. **密码学完整性校验：** 客户端对返回的 `manifest` 进行 RFC 8785 规范化与 SHA-256 哈希，确认与钉选的 `@sha256` 一致；接着由 `metadata` 与 `content.text` 重建 `CRAFT.md`，并核对其确切字节长度与 SHA-256 是否符合 `manifest.craft_document`。
5. **生命周期与安全审计闸门：** 检查 `craft_index.json` 中的 `deprecated` 与 `revoked` 状态（较新的修订版仅作为**更新提议**呈现，绝不静默自动替换），最后通过本地隔离的**提示注入审计**才注入 Agent 上下文。

---

## 6. 开发者工具：CSP Inspector、Python SDK 与一致性测试

对于需要开发自定义 Store 后端或调试线上 Store 的团队，官方仓库提供两项核心验证工具：

- **CSP Inspector（`tools/inspector`）：** 浏览器端的 JSON-RPC 2.0 调试工作台，可直接对已注册后端执行读写方法（`rpc.discover`、`stores/resolve`、`crafts/search`、`crafts/fetch`、`crafts/publish`、`crafts/deprecate`）并查看原始响应。
- **一致性测试运行器（`specification/conformance`）：** 提供标准化测试集与 `check.py` 断言，验证 URI 规范化、错误码（如 `invalid_store_uri` 与 `backend_scope_mismatch` 对应 `-32602`）、幂等重试及摘要校验行为。

<figure class="fig">
  <img src="/images/craft-sharing-protocol/fig03-csp-inspector.avif" alt="CSP Inspector 网页界面截图：对公开 GitHub Store (csp+https://github.com/servicenow/csp-published-hello) 发送 crafts/search JSON-RPC 2.0 请求并展示已验证的 Craft 响应" width="1200" height="776" loading="lazy" />
  <figcaption>图 4 — 使用 CSP Inspector 对公开 GitHub Store（<code>csp+https://github.com/servicenow/csp-published-hello</code>）执行 <code>crafts/search</code> JSON-RPC 2.0 请求，返回匹配的 Craft URI、修订版摘要、适用情境与匹配证据。来源：<a href="https://craftsharingprotocol.org/developer-tools/inspector" target="_blank" rel="noopener noreferrer">CSP Inspector</a>。</figcaption>
</figure>

---

## 7. 工程团队落地建议

- **将“经验”与“能力／工具”分层：** 工具绑定交给 MCP、能力封装交给 Agent Skills，而从真实故障与修正中提炼出的高价值情境经验则交由 **Craft** 管理。
- **在团队与自动化流程中强制钉选 `@sha256`：** 确保上游修订成为可审查的更新提议，避免 Agent 行为在不知不觉中发生漂移。
- **渐进式落地：** 团队可先通过 CSP Agent Kit 建立本地 `csp+file` 草稿库开始试用，或依据 [Minimal implementation](https://craftsharingprotocol.org/specification/MINIMAL) 指南从只读后端着手实现。

<p class="mfig-source-note"><span class="mfig-source-label">CANONICAL REFERENCES</span> <a href="https://craftsharingprotocol.org/" target="_blank" rel="noopener noreferrer">Craft Sharing Protocol</a> · <a href="https://github.com/craftsharingprotocol/craftsharingprotocol" target="_blank" rel="noopener noreferrer">GitHub Repository</a> · <a href="https://github.com/craftsharingprotocol/craftsharingprotocol/blob/main/specification/spec/protocol.md" target="_blank" rel="noopener noreferrer">protocol.md</a> · <a href="https://github.com/craftsharingprotocol/craftsharingprotocol/blob/main/specification/spec/data-model.md" target="_blank" rel="noopener noreferrer">data-model.md</a> · <a href="https://craftsharingprotocol.org/specification/openrpc" target="_blank" rel="noopener noreferrer">OpenRPC Bundle</a> · <a href="https://craftsharingprotocol.org/specification/MINIMAL" target="_blank" rel="noopener noreferrer">Minimal Implementation</a> · <a href="https://craftsharingprotocol.org/implementations/backends" target="_blank" rel="noopener noreferrer">Store Backends</a> · <a href="https://craftsharingprotocol.org/developer-tools/sdk" target="_blank" rel="noopener noreferrer">Python SDK</a></p>
