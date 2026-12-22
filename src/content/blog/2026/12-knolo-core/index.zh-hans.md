---
title: "knolo-core：以 SHA-256 钉选、通过 MCP 共享的本地优先确定性 V5 知识映像档框架"
description: "深度解析开源框架 knolo-core：以 SHA-256 钉选的 V5 知识映像档、只读 stdio MCP、KAR、Cortex、KITE 验证层与官方基准数据。"
pubDate: 2026-12-22T15:54:00+01:00
category: "AI Agents"
featured: false
author: "Alex Trinity"
readTime: "9 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "knolo-core 官方深色主视觉图，展示青色至洋红色发光的 Knolo 线框立方体标志与低多边形脑部品牌标记"
tags: ["AI Agents", "MCP", "知识共享", "确定性检索", "本地优先", "来源证明", "开源项目", "Agent Skills", "可验证 AI"]
keywords: ["knolo-core", "HiveForensics-AI", "Knolo", "V5 知识映像档", "stateRoot", "SHA-256 摘要钉选", "stdio MCP 服务器", "KAR 知识保证检索", "已承诺证据图", "Knolo Cortex", "KITE 反事实检查", "Ed25519 证明信封", "KIP-0001 KIP-0029", "免向量数据库", "确定性重放", "失败即封闭验证", "knolo receipt verify", "Agent Skill SKILL.md", "Knolo Hub", "ICP 容器"]
---

# knolo-core：以 SHA-256 钉选、通过 MCP 共享的本地优先确定性 V5 知识映像档框架

多数多代理（multi-agent）记忆架构都假设开发者愿意依赖托管式向量数据库、云端嵌入管线与概率性的 top-k 相似度搜索。**`knolo-core`**（`HiveForensics-AI/knolo-core`，`Apache-2.0` 许可）则刻意选择另一条工程路线。由 **Hive Forensics AI Inc.**（`HiveForensics-AI`，迈阿密海滩）打造的这套**本地优先、确定性、免向量数据库**开源框架，让一个 AI 代理将知识封装为可移植、内容寻址的 **V5 知识映像档**（`.knolo`），以 **SHA-256 `stateRoot`** 钉选，并让另一个代理通过**只读 `stdio` MCP** 挂载查询 — 每次检索都会在本地写入密码学查询回执，且 Knolo 本身**不调用模型、也不运行代理**。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCE</span> <a href="https://github.com/HiveForensics-AI/knolo-core" target="_blank" rel="noopener noreferrer">HiveForensics-AI/knolo-core</a> · <a href="https://github.com/HiveForensics-AI/knolo-core/blob/main/plugins/knolo/skills/knolo/SKILL.md" target="_blank" rel="noopener noreferrer">Official Agent Skill (plugins/knolo/skills/knolo/SKILL.md)</a> · <a href="https://www.knolo.org/" target="_blank" rel="noopener noreferrer">knolo.org</a> · <a href="https://www.knolo.dev/" target="_blank" rel="noopener noreferrer">knolo.dev</a> · <a href="https://hub.knolo.dev/" target="_blank" rel="noopener noreferrer">Knolo Hub</a> · <a href="https://pypi.org/project/knolo/" target="_blank" rel="noopener noreferrer">PyPI knolo (5.6.0)</a> · <a href="https://www.hiveforensics.com/" target="_blank" rel="noopener noreferrer">Hive Forensics AI</a> — 以上原文链接均于 2026 年 12 月 22 日验证 HTTP 200（获取时 1,330 stars、374 forks、66 subscribers、1,579 open issues）。</p>

---

## 1. `knolo-core` 是什么，以及它刻意“不做”什么

创建于 2025 年 8 月 24 日（共 `2,544` 个仓库目录条目，主要以 JavaScript、TypeScript、Rust 与 Python 编写），**`knolo-core`** 将**知识封装**、**密码学完整性**、**确定性检索**与**证据评估**彻底从 LLM 运行时分离。其核心原则非常明确：

> **Knolo 不调用模型，也不运行代理。查询回执（receipt）只是完整性检查 — 它并“不”证明某个主张为真。**

<figure class="mfig"><img src="/images/knolo-core/official-knolo-wireframe-logo.avif" alt="Knolo 官方青色至洋红色发光线框立方体标志，深色背景上带有漂浮碎片与 Knolo 字标" width="400" height="400" loading="eager" /><figcaption>FIG 01 // 仓库内附的官方 Knolo 线框立方体标志。来源：<a href="https://github.com/HiveForensics-AI/knolo-core" target="_blank" rel="noopener noreferrer">HiveForensics-AI/knolo-core</a>（<code>packages/mcp/listings/cline/logo.png</code>）。</figcaption></figure>

这条边界在实际代理工作流中相当关键。与其相信黑盒云端索引今天返回哪些分数最高的片段，两个代理直接交换由 **SHA-256 `stateRoot`** 唯一标识的自包含 `.knolo` 文件。只要文件被截断、偏移越界、区段重叠或重复、或摘要不符，验证便会**失败即封闭（fail-closed）**，绝不静默降级。

---

## 2. 经核实的跨运行时包版本矩阵

`main` 分支目前位于 **Knolo 6.2.x** 系列（保留 V5 知识映像档作为不可变容器，并通过 `migrateV4ToV5` 兼容 V4 词法包）。近期 GitHub 版本包括 `knolo-python-5.6.0`（2026 年 11 月 18 日，仅 PyPI 发布，非 npm 版本）与 `v5.5.1`（2026 年 10 月 10 日，进入 6.x 线之前的协调式 npm 发布）。以下版本均于 2026 年 12 月 22 日直接向 npm 与 PyPI 注册表 API 核实：

| 包／运行时 | 已核实版本 | 范围与能力 |
| :--- | :--- | :--- |
| **`@knolo/core`**（npm） | `6.2.7` | TypeScript 运行时；根入口与子路径 `@knolo/core/kar`、`@knolo/core/composition`、`@knolo/core/cortex`、`@knolo/core/kite` |
| **`@knolo/cli`**（npm） | `6.2.13` | CLI 工具（`knolo search`、`add`、`ask`、`skill`、`kar`、`compose`、`cortex`、`kite`、`receipt`、`mount`） |
| **`@knolo/mcp`**（npm） | `0.2.6` | 只读 `stdio` MCP 服务器（`knolo_search`、`knolo_get`、`knolo_verify`、`knolo_status`，可选 `knolo_kite_evaluate`／`knolo_kite_verify`） |
| **`@knolo/box`**（npm） | `0.1.4` | 将主机代理的本地技能与文件打包为钉选映像档（`knolo-box build`、`knolo-box export`） |
| **`@knolo/tools`**（npm） | `0.2.5` | 供 `@knolo/mcp` 与适配器使用的钉选、策略检查与回执生成模块 |
| **`@knolo/exchange`**（npm） | `0.1.3` | 已签名的交换提议、接受、拒绝、回执与中继（KIP-0028） |
| **`@knolo/reflex`**（npm） | `0.2.2` | 可验证行为包（限定范围原子、流程、约束与有界上下文选择） |
| **`@knolo/ai-sdk`／`mastra`／`openai-agents`／`code`** | `0.1.3` | 框架与代码工具适配器（记载于 `docs/releases/2026-12-21-npm.md`） |
| **`@knolo/evidence-gate`** | `0.1.2` | 主张层级的支持、冲突、弃权与离线凭证检查 |
| **`@knolo/langchain`／`llamaindex`／`create-knolo-app`** | `6.2.1` | 起始示例与框架适配器 |
| **`@knolo/semantic-ollama`** | `6.2.2` | 可选的本地 Ollama 语义适配器 |
| **`knolo`**（PyPI） | `5.6.0` | 纯 Python 只读 V5 验证／查询、公开 KAR V5 评估／验证、KITE 凭证重放（不含封装构建、Cortex 或组合层） |
| **`packages/core-rust`**（Rust） | `5.5.1` | 原生 Rust V5 内核／验证器、公开 KAR V5 评估／验证、KITE 凭证重放（不含 Cortex、编写、覆盖率或组合层） |
| **`packages/icp-canister`**（ICP） | `5.5.1` | Internet Computer 兼容性容器（不含 KAR、Cortex 或组合层） |

---

## 3. 分层架构：从 V5 映像档到有界推理检索

横跨 `22` 个 workspace 包，`knolo-core` 叠加了六个清晰的验证与检索层，同时维持底层 V5 `stateRoot` 不可变。

<figure class="mfig"><img src="/images/knolo-core/fig01-v5-image-mcp-stack.zh-hans.svg" alt="knolo-core 单色分层架构图，显示以 SHA-256 stateRoot 钉选的 V5 知识映像档、只读 stdio MCP 与回执审计、KAR、Ed25519 组合层、Knolo Cortex 与可选 KITE" width="960" height="460" loading="lazy" /><figcaption>FIG 02 // <code>knolo-core</code> 分层架构：不可变且以 SHA-256 <code>stateRoot</code> 钉选的 V5 知识映像档供应只读 <code>stdio</code> MCP 工具；KAR、Composition、Cortex 与可选 KITE 则作为可验证的侧车与评估层运行。</figcaption></figure>

### 3.1 V5 知识映像档与失败即封闭容器

**V5 知识映像档**（`.knolo`／`knowledge.v5`）将来源、分块、主张、元数据、对象与事件封装进单一可移植的内容寻址文件，并以 SHA-256 **`stateRoot`** 标识。它**不需要向量数据库** — 只有在调用方为包内已有的向量提供嵌入时，才会执行可选的语义重排。TypeScript、Rust 与 Python 三种运行时的一致性由 `conformance/v5/` 下的共享测试夹具把关。任何文件截断、偏移异常、区段重叠／重复、必填区段损坏、世代值无效、声明超限或摘要不符，都会立即**失败即封闭（fail-closed）**。

### 3.2 只读 `stdio` MCP 服务器（`@knolo/mcp`）与共享流程

1. **封装与钉选：** 代理 A 构建知识映像档（`knolo skill pack`、`knolo-box build` 或 V5 构建），发布至 **Knolo Hub**（`https://hub.knolo.dev/`）或本地 `--hub ./catalog`，并记录 SHA-256 `stateRoot` 钉选值。
2. **本地挂载：** 代理 B 通过 `knolo-mcp.json` 以只读 **`stdio` MCP** 挂载本地映像档。调用方身份（`agentId`）固定在配置中，绝不可被工具参数覆盖。
3. **查询与回执：** `knolo_search` 计算命中结果后，会先将包含 `stateRoot`、`planRoot` 与 `resultRoot` 的回执记录（`qr_` 加上 `24` 位十六进制字符）写入本地审计目录，**再**返回结果。
4. **验证与读取：** `knolo_get` 依据搜索返回的 `stateRoot` 读取单个对象；`knolo_verify` 验证挂载字节与 V5 根摘要。

### 3.3 KAR — 知识保证检索（V6，`@knolo/core/kar`）

不同于单纯的 top-k 相似度排名，**KAR** 会在明确声明的证据需求（支持、反对、限定条件、时间／适用性与权威性）下，确定性地检索**最小充分类型化证据集合**：

```text
文档 → 知识映像档 → 语义生成器／人工编写
  → CEG Source → 确定性 CEG 编译器 → 已承诺证据图（KarSidecarV1）
  → KAR → 最小充分类型化证据集合 → 证据档案／覆盖率报告
  → 独立验证
```

KAR 只会回报 **`SATISFIED`**（符合已声明的证据需求 — **不**代表主张为真）或 **`UNSATISFIED_EVIDENCE_REQUIREMENTS`**（**不**代表主张为假）。内置于 `domains/` 的领域包（合同、策略、运维）在完成人工验证前，均明确标记为 **`review-required`**。

### 3.4 Composition 组合层（6.1.0，`@knolo/core/composition`）

**Composition** 以离线侧车记录（`compositionRoot`）引用多个知识映像档、V4 包、KAR 侧车、领域包、有界摘录（`excerptRoot`）与嵌套组合，**不会修改** V5 `stateRoot` 或 `KARRoot`。每条记录均可附带 **Ed25519** 证明信封（`statement` 为 `mount`、`cited` 或 `used`），且明确的 `deny` 规则永远优先于上层规则。

### 3.5 Knolo Cortex（6.2.0，`@knolo/core/cortex`）

**Knolo Cortex** 在已挂载的 V4 包或 V5 知识映像档上提供有界的多轮推理式证据检索循环：

```text
归一化问题 → 检索轮次 → 可选主机模型选择
  → 可选 KAR 评估 → 缺口或精炼查询（于预算内）
  → 仅根据选定证据作答 → Cortex 追踪轨迹
```

| 策略／属性 | 默认值 | 硬上限／契约 |
| :--- | :--- | :--- |
| **模式（Modes）** | 5 种模式 | `find_relevant`、`evidence_answer`、`compare_sources`、`prove_or_abstain`、`coverage_review` |
| **回答状态** | 3 种状态 | `ANSWERED`、`PARTIAL`、`INSUFFICIENT_EVIDENCE` |
| **检索轮次** | `4` 轮 | 硬上限：`8` 轮 |
| **每轮候选数** | `80` 条 | 硬上限：`200` 条 |
| **回答证据项数** | `12` 项 | 硬上限：`32` 项 |
| **摘录长度与未绑定防护** | `500` 字符 | 引用未绑定 ID 会立即失败封闭（`CORTEX_MODEL_UNBOUND`） |
| **确定性验证** | `verifyCortexAnswer` | 重新计算 `traceRoot`、`answerRoot` 与 `evidenceRoot` |

### 3.6 可选 KITE（`@knolo/core/kite`）与 KIP-0001–KIP-0029

**KITE** 是可选的有限契约与**反事实检查**层，会列出未解决义务并测试声明的变体。判定结果包含 `WARRANTED_IN_SCOPE`、`SUPPORTED_OPEN_WORLD`、`REFUTED_IN_SCOPE`、`CONFLICTED`、`UNDERDETERMINED` 与 `BOUND_EXCEEDED`（超限时不签发凭证）。搜索预算硬上限为 `5,000` 个图节点、`2,048` 个变体、`2` 项反事实变更与 `64` 次检索（调用方仅能调低，无法调高）。Rust 与 Python 可直接重放 `knolo-kite-world-1` 快照，无需重新搜索映像档。

在 `spec/` 目录下，**KIP-0001 至 KIP-0029** 规范了完整协议接口，涵盖策略根授权（KIP-0008）、已签名权限信封（KIP-0009）、密钥环轮换（KIP-0010/0011）、可验证同步与分支合并（KIP-0012–0017、KIP-0019、KIP-0023）、有界 **EQL** 等值连接（KIP-0018）、持久代理运行日志（KIP-0020/0024）、查询索引（KIP-0021）、主机受控代理边界（KIP-0022）、运行时诊断（KIP-0025）、Studio 快照（KIP-0026）、草案 **VQF-1** 物理压缩（KIP-0027）、已签名交换提议／回执（KIP-0028），以及上限 `64` 个对象的交换胶囊（KIP-0029）。

<figure class="mfig"><img src="/images/knolo-core/official-knolo-brand-mark.avif" alt="来自 knolo.org 的官方低多边形切面 Knolo 脑部品牌标记，置于深色背景上" width="520" height="400" loading="lazy" /><figcaption>FIG 03 // 官方低多边形切面 Knolo 品牌标记。来源：<a href="https://www.knolo.org/" target="_blank" rel="noopener noreferrer">knolo.org</a>（<code>/brand/mark.png</code>）。</figcaption></figure>

---

## 4. 经核实的工程基准数据（以及“未”测试的项目）

<figure class="mfig"><img src="/images/knolo-core/fig02-kar-benchmark-scaling.zh-hans.svg" alt="单色对数坐标图，绘制 100 至 50,000 节点下 KAR closure p50、exact cover p50 与 CEG 编译器中位数延迟" width="960" height="460" loading="lazy" /><figcaption>FIG 04 // 经核实的 p50 扩展数据，取自 <code>docs/kar/V6_PERFORMANCE.md</code>（2026 年 10 月 11 日重跑）与 <code>docs/kar/ceg-benchmarks.json</code>（2026 年 10 月 10 日）。所有 KAR 行均返回 <code>SATISFIED</code>。</figcaption></figure>

### 4.1 KAR Closure 与 Exact Cover（`docs/kar/V6_PERFORMANCE.md`）

于 2026 年 10 月 11 日通过 `npm run bench:integration` 重跑，所有测试行均返回 **`SATISFIED`**：

| 图结构类型 | 节点数 | Closure p50 | Exact Cover p50 |
| :--- | ---: | ---: | ---: |
| `chain degree 1` | 100 | `0.18 ms` | `0.10 ms` |
| `chain degree 1` | 1,000 | `3.59 ms` | `0.10 ms` |
| `chain degree 1` | 10,000 | `178.59 ms` | `0.10 ms` |
| `chain degree 1` | 50,000 | `16,290.93 ms` | `0.12 ms` |
| `local degree 3, depth 4` | 100 | `0.08 ms` | `0.07 ms` |
| `local degree 3, depth 4` | 1,000 | `0.43 ms` | `0.07 ms` |
| `local degree 3, depth 4` | 10,000 | `4.15 ms` | `0.08 ms` |
| `local degree 3, depth 4` | 50,000 | `27.47 ms` | `0.09 ms` |

在 `50,000` 个节点时，两种图拓扑的差异非常明显：有界局部图（`degree 3, depth 4`）闭包仅需 **`27.47 ms`**，但极端线性链（`degree 1`）则达 **`16,290.93 ms`**；而 exact cover 在两种情况下都稳定落在 `0.07–0.12 ms`。

### 4.2 CEG 编译器与 VQF-1 草案基准

- **CEG 编译器（`docs/kar/ceg-benchmarks.json`，2026 年 10 月 10 日）：** 中位数编译时间从 **`18.37 ms`**（`100` 节点）、**`76.77 ms`**（`1,000` 节点）上升至 **`735.35 ms`**（`10,000` 节点）与 **`3,813.62 ms`**（`50,000` 节点）。
- **VQF-1 基准（`docs/VQF1_BENCHMARKS.md`）：** KIP-0027 目前仍为**草案**。Phase 0 仅建立 `32` 与 `128` 份文档语料库（低冗余、企业、重复性、代码库）的未压缩基准（`payload ratio = 1`、`reduction = 0`）。

### 4.3 基准范围与诚实声明

仓库内**没有任何与稠密 RAG、GraphRAG、Qdrant／Pinecone 或其他代理检索框架的正面对比基准**（`docs/kite/BENCHMARK.md` 已明确指出此点），也没有已发表的同行评审论文或 arXiv 链接（仅有 `research/kar-1` 与 `docs/kar/research/README.md` 内部研究笔记，并注明目前尚未对 KITE 提出公开原创性主张）。上述表格应严格视为内部运行时扩展测量。

---

## 5. 官方 Agent Skill、生态集成与快速开始

### 5.1 官方 Agent Skill（`SKILL.md`）

`knolo-core` 在 [`HiveForensics-AI/knolo-core`](https://github.com/HiveForensics-AI/knolo-core) 中随附官方 **Agent Skill**：[`plugins/knolo/skills/knolo/SKILL.md`](https://github.com/HiveForensics-AI/knolo-core/blob/main/plugins/knolo/skills/knolo/SKILL.md)。该技能引导代理通过 `knolo_search`、`knolo_get`、`knolo_verify` 与 `knolo_status` 回答问题（强制执行摘要钉选、策略与审计目录），引用 `imageId`／`objectId`／`stateRoot`，使用 `knolo receipt verify` 与 `knolo receipt cite` 验证可移植回执包，并通过 `knolo-box export` 打包技能与 `knolo mount add <reference>` 挂载映像档。

仓库亦包含 `plugins/codex-knolo/skills/knolo/SKILL.md`、`plugins/knolo-box/skills/knolo-box/SKILL.md`、`plugins/knolo-code/skills/knolo-code/SKILL.md` 与 `packages/openclaw/skills/knolo-grounding/SKILL.md`，以及位于 `examples/` 下的示例包（`research-and-cite`、`share-findings`、`eu-ai-act-engineering-readiness-pack`、`solana-token-2022-security-pack` 与 `windows-node-ci-pack`）。

### 5.2 快速开始与生态集成范围

安装 CLI 与只读 MCP 服务器，或使用纯 Python 只读验证器：

```sh
# 安装 CLI 与只读 MCP 服务器（TypeScript / Bun）
bun add -g @knolo/cli @knolo/mcp

# 将本地技能／文件打包为钉选映像档、挂载并验证回执
knolo-box export
knolo mount add <reference>
knolo receipt verify <bundle>
knolo receipt cite <bundle>

# Python 只读 V5 验证器与 KITE 重放（PyPI 5.6.0）
pip install knolo==5.6.0
```

在 `docs/integrations/` 下，项目已提供覆盖 Claude Code/Desktop、Cursor、VS Code、Windsurf、Zed、Cline、Gemini CLI、Continue、Goose、Kilo Code、OpenCode、OpenHands、Open WebUI、LibreChat、LangChain、LlamaIndex、Langflow、Haystack、CrewAI、Pydantic AI、Mastra、OpenAI Agents、Google ADK、Microsoft Agent Framework、Agno、AgentScope、smolagents、Dify、n8n、Docker、Vercel AI SDK、Anthropic Skills 与 OpenClaw 的集成指南。

---

## 6. 术语表（Glossary）

| 术语 | 定义 |
| :--- | :--- |
| **证明信封（Attestation）** | Composition（6.1.0）中的 Ed25519 密码学签名信封（`mount`、`cited` 或 `used`），在不修改 `stateRoot` 的前提下记录来源证明。 |
| **CEG（已承诺证据图）** | 已编译的侧车图（`KarSidecarV1`），编码类型化证据关系（支持、反对、限定条件、时间／适用性、权威性）。 |
| **反事实检查（Counterfactual Checking）** | 在 KITE 中针对有限契约测试声明的假设变体（硬上限为 `2` 项反事实变更与 `2,048` 个变体）。 |
| **确定性重放（Deterministic Replay）** | 重新验证回执、Cortex 轨迹（`traceRoot`、`answerRoot`、`evidenceRoot`）或 `knolo-kite-world-1` 快照，以逐位重现完全相同的结果。 |
| **领域包（Domain Packs，`review-required`）** | 内置于 `domains/` 的规则模板（合同、策略、运维），在人工审查前均明确标示为尚未验证。 |
| **Ed25519** | 现代椭圆曲线数字签名算法，供 Knolo Composition 生成精简的证明信封。 |
| **EQL** | KIP-0018 定义的有界等值连接查询机制，用于包记录之间的确定性连接。 |
| **失败即封闭验证（Fail-Closed Verification）** | 遇到截断、偏移错误、摘要不符或超出预算上限时立即拒绝，绝不静默降级的完整性策略。 |
| **GraphRAG** | 结合知识图谱的检索增强生成架构；本文仅用于说明 `knolo-core` 并**无**与 GraphRAG 的正面对比基准。 |
| **ICP（Internet Computer）** | 去中心化计算平台，`packages/icp-canister`（`5.5.1`）提供兼容性容器（不含 KAR、Cortex 或组合层）。 |
| **KAR（知识保证检索）** | V6 确定性检索层，返回最小充分类型化证据集合（`SATISFIED` 或 `UNSATISFIED_EVIDENCE_REQUIREMENTS`）。 |
| **KIP（Knolo 改进提案）** | 编号规格文档（`KIP-0001`–`KIP-0029`），定义字节格式、授权、同步、EQL、诊断、VQF-1 草案与交换胶囊。 |
| **KITE** | 可选的有限契约与反事实检查层（`@knolo/core/kite`），仅输出有界判定结果而非无界主张。 |
| **Knolo Cortex** | 运行于已挂载 V4/V5 包之上的有界多轮推理式检索循环（6.2.0），附带可重放轨迹根摘要。 |
| **MCP（模型上下文协议）** | `@knolo/mcp` 用于向 AI 代理暴露只读钉选知识工具的标准工具调用协议。 |
| **RAG（检索增强生成）** | 在推理时将检索文档提供给 LLM 的模式；`knolo-core` 专注于确定性可验证封装，而非向量 RAG。 |
| **查询回执（Receipt，`qr_...`／`sr_...`）** | 绑定查询、`stateRoot`、`planRoot` 与 `resultRoot` 的本地审计记录；仅证明*检索完整性*，不证明主张为真。 |
| **SHA-256** | 用于计算内容寻址摘要并钉选不可变知识映像档的密码学哈希函数。 |
| **`stateRoot`** | 在挂载前唯一标识 V5 知识映像档精确内容的 SHA-256 根摘要。 |
| **`stdio`** | 标准输入／输出字节流，`@knolo/mcp` 借此传输本地 JSON-RPC 工具调用。 |
| **VQF-1** | 物理压缩规格草案（KIP-0027）；Phase 0 仅建立未压缩基准（`payload ratio = 1`、`reduction = 0`）。 |

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES &amp; REFERENCES</span> <a href="https://github.com/HiveForensics-AI/knolo-core" target="_blank" rel="noopener noreferrer">HiveForensics-AI/knolo-core</a> · <a href="https://github.com/HiveForensics-AI/knolo-core/blob/main/plugins/knolo/skills/knolo/SKILL.md" target="_blank" rel="noopener noreferrer">plugins/knolo/skills/knolo/SKILL.md</a> · <a href="https://www.knolo.org/" target="_blank" rel="noopener noreferrer">knolo.org</a> · <a href="https://www.knolo.dev/" target="_blank" rel="noopener noreferrer">knolo.dev</a> · <a href="https://hub.knolo.dev/" target="_blank" rel="noopener noreferrer">Knolo Hub</a> · <a href="https://pypi.org/project/knolo/" target="_blank" rel="noopener noreferrer">PyPI knolo (5.6.0)</a> · <a href="https://www.hiveforensics.com/" target="_blank" rel="noopener noreferrer">Hive Forensics AI</a> · 仓库基准文档：<code>docs/kar/V6_PERFORMANCE.md</code>、<code>docs/kar/ceg-benchmarks.json</code>、<code>docs/VQF1_BENCHMARKS.md</code> 与 <code>docs/kite/BENCHMARK.md</code>。</p>
