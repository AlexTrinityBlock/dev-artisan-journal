---
title: "knolo-core 白话详解：把资料打包成「带防伪章的离线知识包」，让多个 AI 安全共用（免向量数据库）"
description: "白话看懂开源框架 knolo-core：免向量数据库，用 SHA-256 指纹钉选 V5 知识映像档，通过只读 MCP 让多个 AI 安全共用，含实例流程、对比表与官方基准数据。"
pubDate: 2026-12-22T15:54:00+01:00
category: "AI Agents"
featured: false
author: "Alex Trinity"
readTime: "12 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "knolo-core 官方深色主视觉图，展示青色至洋红色发光的 Knolo 线框立方体标志与低多边形脑部品牌标记"
tags: ["AI Agents", "MCP", "知识共享", "确定性检索", "本地优先", "来源证明", "开源项目", "Agent Skills", "可验证 AI"]
keywords: ["knolo-core", "HiveForensics-AI", "Knolo", "V5 知识映像档", "stateRoot", "SHA-256 摘要钉选", "stdio MCP 服务器", "KAR 知识保证检索", "已承诺证据图", "Knolo Cortex", "KITE 反事实检查", "Ed25519 证明信封", "KIP-0001 KIP-0029", "免向量数据库", "确定性重放", "失败即封闭验证", "knolo receipt verify", "Agent Skill SKILL.md", "Knolo Hub", "ICP 容器"]
---

# knolo-core 白话详解：把资料打包成「带防伪章的离线知识包」，让多个 AI 安全共用（免向量数据库）

想象你有两个 AI 助手 — 或是两位工程师各自的 AI — 需要一起查同一批公司规范、安全审计记录或技术文档。

用**传统做法（RAG + 向量数据库）**，你得先搭云端向量数据库、跑 embedding 算向量；更麻烦的是，**今天查到的片段跟明天可能不一样**，而且要是源数据被偷偷改了一行，你也很难察觉。

**`knolo-core`**（`HiveForensics-AI/knolo-core`，`Apache-2.0` 许可）换了一个更直观的思路：把它想成 **「盖了防伪钢印的只读离线知识包（`.knolo`）」**（概念就像 Docker image，或是附带 SHA-256 校验码的只读 ZIP/ISO）。由 **Hive Forensics AI Inc.**（`HiveForensics-AI`，迈阿密海滩）打造的这套开源工具，让一个 AI 把资料打包成 **V5 知识映像档**（`.knolo`），封面写上 **SHA-256 防伪指纹（`stateRoot`）**，再传给另一个 AI 用本地**只读 `stdio` MCP** 打开查询。**只要少一个字、改一个字节，验证会立刻报错拒绝打开。**

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCE</span> <a href="https://github.com/HiveForensics-AI/knolo-core" target="_blank" rel="noopener noreferrer">HiveForensics-AI/knolo-core</a> · <a href="https://github.com/HiveForensics-AI/knolo-core/blob/main/plugins/knolo/skills/knolo/SKILL.md" target="_blank" rel="noopener noreferrer">Official Agent Skill (plugins/knolo/skills/knolo/SKILL.md)</a> · <a href="https://www.knolo.org/" target="_blank" rel="noopener noreferrer">knolo.org</a> · <a href="https://www.knolo.dev/" target="_blank" rel="noopener noreferrer">knolo.dev</a> · <a href="https://hub.knolo.dev/" target="_blank" rel="noopener noreferrer">Knolo Hub</a> · <a href="https://pypi.org/project/knolo/" target="_blank" rel="noopener noreferrer">PyPI knolo (5.6.0)</a> · <a href="https://www.hiveforensics.com/" target="_blank" rel="noopener noreferrer">Hive Forensics AI</a> — 以上原文链接均于 2026 年 12 月 22 日验证 HTTP 200（获取时 1,330 stars、374 forks、66 subscribers、1,579 open issues）。</p>

---

## 1. 30 秒看懂定位：它做什么，又刻意不做哪些事？

创建于 2025 年 8 月 24 日（共 `2,544` 个仓库目录条目，主要以 JavaScript、TypeScript、Rust 与 Python 编写），**`knolo-core`** 把**资料打包、防篡改检查、可复现查询与证据核对**彻底和 LLM 模型拆开。它的核心边界写得非常坦白：

> **Knolo 不调用 LLM，也不运行 Agent。查询回执（receipt）只证明「文件没被改过、确实查过这些内容」，并“不”证明「里面写的内容一定是真的」。**

<figure class="mfig"><img src="/images/knolo-core/official-knolo-wireframe-logo.avif" alt="Knolo 官方青色至洋红色发光线框立方体标志，深色背景上带有漂浮碎片与 Knolo 字标" width="400" height="400" loading="eager" /><figcaption>FIG 01 // 项目内附的官方 Knolo 线框立方体标志。来源：<a href="https://github.com/HiveForensics-AI/knolo-core" target="_blank" rel="noopener noreferrer">HiveForensics-AI/knolo-core</a>（<code>packages/mcp/listings/cline/logo.png</code>）。</figcaption></figure>

白话说就是：如果有人不小心把一份写错的规章塞进 `.knolo` 离线知识包，Knolo 会忠实帮你守住那份文件、确保交接途中没有被偷改。它保证的是**完整与可复现**，不是替文件背书「内容百分之百正确」。

---

## 2. 两个真实感例子：实际工作流长什么样子？

### 例子 1：多 Agent 安全审计交接（*帮助理解的使用情境示意*）

> *说明：以下流程是**帮助理解的使用情境示意**，并非官方真实案号；里面提到的命令、配置文件与工具名称均为 `knolo-core` 仓库中真实存在的规格。*

假设负责调查的 **Agent A** 整理好一堆错误日志、调查文档与团队规范，要交给负责审查的 **Agent B** 做审计：

1. **步骤 1 — 打包并盖防伪章（Agent A）：**
   Agent A 通过 `knolo skill pack`、`knolo-box build` 或 `knolo-box export` 把这批资料打包成单一的 **V5 知识映像档（`.knolo`）**。Knolo 会替整包内容算出唯一的 **SHA-256 防伪指纹（`stateRoot`）** — 就像把货箱封好，并在封条印上无法伪造的序列号。
2. **步骤 2 — 传递并锁定指纹（交接）：**
   Agent A 通过本地文件系统、Git 或 **Knolo Hub**（`https://hub.knolo.dev/` 或本地 `--hub ./catalog`）把文件传给 Agent B，同时把 `stateRoot` 钉选写进 `knolo-mcp.json`。**如果中间有人偷偷改了一个逗号，或文件传输时被截断了一半会怎样？** 验证会直接 **fail-closed（出错就锁门）** 报错停下，绝不会默默把坏掉的数据喂给 AI。
3. **步骤 3 — 只读查询并开立回执（Agent B）：**
   Agent B 通过本地只读 **`stdio` MCP** 挂载这个离线知识包（调用方身份 `agentId` 写死在配置文件里，工具参数改不了）。每次调用 `knolo_search`，Knolo 会先在本地审计目录写好一张**「查询回执（receipt）」**（`qr_` 加上 `24` 位十六进制字符，记录 `stateRoot`、`planRoot` 与 `resultRoot`），**再**返回结果。后续再用 `knolo_get` 精准读对象、`knolo_verify` 验证文件；事后任何人都能运行：
   ```sh
   knolo receipt verify <bundle>
   knolo receipt cite <bundle>
   ```
   确认整个查询过程确实是用那包没被动手脚的文件查出来的。

### 例子 2：为什么不用直接看向量分数？一张白话对比表

| 对比项目 | 传统向量数据库 + RAG | `knolo-core` 离线知识包 |
| :--- | :--- | :--- |
| **部署成本** | 要搭云端或自建向量数据库、维护索引与算 embedding | 单一 `.knolo` 文件，**免向量数据库** |
| **离线搬移** | 麻烦，通常得连着在线数据库 | 简单，文件直接丢 Git、U 盘或本地 `--hub ./catalog` |
| **防篡改验证** | 通常没有内置，偷改源文件很难察觉 | 内置 SHA-256 `stateRoot` 锁定，改 1 个字节就报错拒绝 |
| **每次查结果一样吗？** | 常常**不一样**（近似相似度与浮动分数） | **一模一样**（确定性检索＋可重放本地回执） |
| **里面会调用 LLM 吗？** | 常搭配云端 embedding / rerank 模型 | **不会** — 不调用 LLM、也不运行 Agent |
| **最适合的场景** | 内容每天变动、想做模糊语义搜索的知识库 | 审计交接、合规文档包、版本化技术文档、可复现的多 AI 协作 |

---

## 3. 黑话翻译机：10 个关键术语先用白话搞懂

在看后面的进阶技术规格前，先用一句话翻译每个最容易让人放弃的名词：

| 名词／层级 | 白话说就是…… | 对应技术角色 |
| :--- | :--- | :--- |
| **V5 知识映像档**（`.knolo`） | **AI 专用的只读打包文件**（像附防伪码的 ZIP/ISO），把文档、分块与规则塞成一包带着走。 | 不可变内容寻址容器（`knowledge.v5`）；仅在调用方替已有向量提供嵌入时才做可选语义重排。 |
| **`stateRoot`** | 印在封条上的 **SHA-256 防伪指纹**，代表这包资料「一字不差」的唯一身份证。 | 在挂载前唯一标识 V5 知识映像档精确字节内容的 SHA-256 根摘要。 |
| **`fail-closed`** | **「出错就锁门」** — 只要觉得不对劲就立刻报错停下，绝不硬猜或偷偷放行。 | 遇到截断、偏移越界、区段重叠／重复、世代值无效、声明超限或摘要不符时立即拒绝。 |
| **`stdio` MCP** | 你电脑上的 **本地只读对话管道**，让 AI 安全查资料、不用开对外网络端口。 | `@knolo/mcp` 通过标准输入／输出运行的 JSON-RPC 服务器（`knolo_search`、`knolo_get`、`knolo_verify`、`knolo_status` 等）。 |
| **KAR** | **「带证据清单的检索」** — 不只捞最像的几段，还检查支持、反对、限定条件与权威性够不够。 | V6 确定性检索（`@knolo/core/kar`），返回最小充分类型化证据集合（`SATISFIED` 或 `UNSATISFIED_EVIDENCE_REQUIREMENTS`）。 |
| **CEG** | **证据关系图** — 画出哪条资料支持哪条主张、哪条互相冲突或有限制。 | 已承诺证据图（`KarSidecarV1`），由 `CEG Source` 经确定性编译器生成。 |
| **Cortex** | **帮你整理／读取知识包里结构的工具层** — 照规定步数分轮找资料，不会乱逛发散。 | `@knolo/core/cortex`（6.2.0）有界多轮推理式检索循环，限制轮次、候选数与摘录长度并留下轨迹根摘要。 |
| **KITE** | 拿来做 **「如果缺了这条证据会怎样」的反事实检查**。 | 可选有限契约与反事实检查层（`@knolo/core/kite`），上限 `2` 项变更与 `2,048` 个变体，只输出有界判定。 |
| **`Ed25519` 证明信封** | **防伪签名信封** — 在不改动原离线知识包的前提下，盖章记录「我挂载／引用／使用过这包」。 | Composition（6.1.0）侧车使用的精简数字签名信封（`statement` 为 `mount`、`cited` 或 `used`）。 |
| **`KIP` 规格（`0001`–`0029`）** | **功能提案编号**（像 Python PEP 或网络 RFC），每一号对应一份正式规格书。 | 位于 `spec/` 的协议文档，涵盖授权、同步、连接查询、诊断、压缩草案与交换胶囊。 |

---

## 4. 架构图与进阶查阅区（完整官方硬核资料）

以下区块完整保留原本经核实的包版本矩阵、分层契约与官方基准数据，方便准备导入或做技术评估的工程师查阅。

<figure class="mfig"><img src="/images/knolo-core/fig01-v5-image-mcp-stack.zh-hans.svg" alt="knolo-core 单色分层架构图，显示以 SHA-256 stateRoot 钉选的 V5 知识映像档、只读 stdio MCP 与回执审计、KAR、Ed25519 组合层、Knolo Cortex 与可选 KITE" width="960" height="460" loading="lazy" /><figcaption>FIG 02 // 分层运行方式：最底层是锁死指纹（<code>stateRoot</code>）的 V5 离线知识包；往上一层由只读 <code>stdio</code> MCP 负责查询与开回执，KAR、Composition、Cortex 与可选 KITE 则在不改动原文件的前提下叠加证据检查。</figcaption></figure>

### 4.1 经核实的跨运行时包版本矩阵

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

### 4.2 跨语言一致性、KAR、Composition、Cortex、KITE 与 KIP 规格

- **V5 一致性（`conformance/v5/`）：** TypeScript、Rust 与 Python 三种运行时均以同一组测试夹具验证。
- **KAR 管线（`@knolo/core/kar`）：**
  ```text
  文档 → 知识映像档 → 语义生成器／人工编写
    → CEG Source → 确定性 CEG 编译器 → 已承诺证据图（KarSidecarV1）
    → KAR → 最小充分类型化证据集合 → 证据档案／覆盖率报告
    → 独立验证
  ```
  `SATISFIED` 代表符合已声明的证据需求（**不**代表主张为真）；`UNSATISFIED_EVIDENCE_REQUIREMENTS` 代表尚未符合需求（**不**代表主张为假）。`domains/` 下的领域包（合同、策略、运维）在人工验证前均标记为 **`review-required`**。
- **Composition（6.1.0，`@knolo/core/composition`）：** 以离线侧车记录（`compositionRoot`）引用多个知识映像档、V4 包、KAR 侧车、领域包、有界摘录（`excerptRoot`）与嵌套组合，**不会修改** V5 `stateRoot` 或 `KARRoot`；明确的 `deny` 规则永远优先于上层规则。
- **Knolo Cortex（6.2.0，`@knolo/core/cortex`）：**
  ```text
  归一化问题 → 检索轮次 → 可选主机模型选择
    → 可选 KAR 评估 → 缺口或精炼查询（于预算内）
    → 仅根据选定证据作答 → Cortex 追踪轨迹
  ```

| Cortex 策略／属性 | 默认值 | 硬上限／契约 |
| :--- | :--- | :--- |
| **模式（Modes）** | 5 种模式 | `find_relevant`、`evidence_answer`、`compare_sources`、`prove_or_abstain`、`coverage_review` |
| **回答状态** | 3 种状态 | `ANSWERED`、`PARTIAL`、`INSUFFICIENT_EVIDENCE` |
| **检索轮次** | `4` 轮 | 硬上限：`8` 轮 |
| **每轮候选数** | `80` 条 | 硬上限：`200` 条 |
| **回答证据项数** | `12` 项 | 硬上限：`32` 项 |
| **摘录长度与未绑定防护** | `500` 字符 | 引用未绑定 ID 会立即失败封闭（`CORTEX_MODEL_UNBOUND`） |
| **确定性验证** | `verifyCortexAnswer` | 重新计算 `traceRoot`、`answerRoot` 与 `evidenceRoot` |

- **KITE（`@knolo/core/kite`）：** 判定结果包含 `WARRANTED_IN_SCOPE`、`SUPPORTED_OPEN_WORLD`、`REFUTED_IN_SCOPE`、`CONFLICTED`、`UNDERDETERMINED` 与 `BOUND_EXCEEDED`（超限时不签发凭证）。硬上限为 `5,000` 个图节点、`2,048` 个变体、`2` 项反事实变更与 `64` 次检索（调用方仅能调低，无法调高）。Rust 与 Python 可直接重放 `knolo-kite-world-1` 快照，无需重新搜索映像档。
- **协议规格（`spec/KIP-0001`–`KIP-0029`）：** 涵盖策略根授权（KIP-0008）、已签名权限信封（KIP-0009）、密钥环轮换（KIP-0010/0011）、可验证同步与分支合并（KIP-0012–0017、KIP-0019、KIP-0023）、有界 **EQL** 等值连接（KIP-0018）、持久代理运行日志（KIP-0020/0024）、查询索引（KIP-0021）、主机受控代理边界（KIP-0022）、运行时诊断（KIP-0025）、Studio 快照（KIP-0026）、草案 **VQF-1** 物理压缩（KIP-0027）、已签名交换提议／回执（KIP-0028），以及上限 `64` 个对象的交换胶囊（KIP-0029）。

<figure class="mfig"><img src="/images/knolo-core/official-knolo-brand-mark.avif" alt="来自 knolo.org 的官方低多边形切面 Knolo 脑部品牌标记，置于深色背景上" width="520" height="400" loading="lazy" /><figcaption>FIG 03 // 官方低多边形切面 Knolo 品牌标记。来源：<a href="https://www.knolo.org/" target="_blank" rel="noopener noreferrer">knolo.org</a>（<code>/brand/mark.png</code>）。</figcaption></figure>

---

## 5. 官方基准数据（以及“没有”测的项目）

<figure class="mfig"><img src="/images/knolo-core/fig02-kar-benchmark-scaling.zh-hans.svg" alt="单色对数坐标图，绘制 100 至 50,000 节点下 KAR closure p50、exact cover p50 与 CEG 编译器中位数延迟" width="960" height="460" loading="lazy" /><figcaption>FIG 04 // 官方扩展测试数据，取自 <code>docs/kar/V6_PERFORMANCE.md</code>（2026 年 10 月 11 日重跑）与 <code>docs/kar/ceg-benchmarks.json</code>（2026 年 10 月 10 日）。所有 KAR 测试行均返回 <code>SATISFIED</code>。</figcaption></figure>

### 5.1 KAR Closure 与 Exact Cover（`docs/kar/V6_PERFORMANCE.md`）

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

用白话来看这组数字：当节点数拉到 `50,000` 个时，一般有分枝的局部关系图（`degree 3, depth 4`）只要 **`27.47 ms`** 就跑完；但如果排成一条 50,000 节的极端长链（`chain degree 1`），时间就会拉长到 **`16,290.93 ms`** — 不过挑选 exact cover 在两种情况下都稳定在 **`0.07–0.12 ms`**。

### 5.2 CEG 编译器、VQF-1 草案与诚实限制声明

- **CEG 编译器（`docs/kar/ceg-benchmarks.json`，2026 年 10 月 10 日）：** 中位数编译时间从 **`18.37 ms`**（`100` 节点）、**`76.77 ms`**（`1,000` 节点）上升至 **`735.35 ms`**（`10,000` 节点）与 **`3,813.62 ms`**（`50,000` 节点）。
- **VQF-1 基准（`docs/VQF1_BENCHMARKS.md`）：** KIP-0027 目前仍为**草案**。Phase 0 仅建立 `32` 与 `128` 份文档语料库（低冗余、企业、重复性、代码库）的未压缩基准（`payload ratio = 1`、`reduction = 0`）。
- **重要限制：** 仓库内**没有任何与稠密 RAG、GraphRAG、Qdrant／Pinecone 或其他代理检索框架的正面对比基准**（`docs/kite/BENCHMARK.md` 已明确指出此点），也没有已发表的同行评审论文或 arXiv 链接（仅有 `research/kar-1` 与 `docs/kar/research/README.md` 内部研究笔记，并注明目前尚未对 KITE 提出公开原创性主张）。请将上述表格严格视为内部运行时扩展测量。

---

## 6. 官方 Agent Skill、快速开始与生态集成

`knolo-core` 在 [`HiveForensics-AI/knolo-core`](https://github.com/HiveForensics-AI/knolo-core) 中随附官方 **Agent Skill**：[`plugins/knolo/skills/knolo/SKILL.md`](https://github.com/HiveForensics-AI/knolo-core/blob/main/plugins/knolo/skills/knolo/SKILL.md)。它教导代理通过 `knolo_search`、`knolo_get`、`knolo_verify` 与 `knolo_status` 回答问题，引用 `imageId`／`objectId`／`stateRoot`，使用 `knolo receipt verify` 与 `knolo receipt cite` 验证回执包，并以 `knolo-box export` 打包技能与 `knolo mount add <reference>` 挂载映像档。

仓库亦包含 `plugins/codex-knolo/skills/knolo/SKILL.md`、`plugins/knolo-box/skills/knolo-box/SKILL.md`、`plugins/knolo-code/skills/knolo-code/SKILL.md` 与 `packages/openclaw/skills/knolo-grounding/SKILL.md`，以及位于 `examples/` 下的示例包（`research-and-cite`、`share-findings`、`eu-ai-act-engineering-readiness-pack`、`solana-token-2022-security-pack` 与 `windows-node-ci-pack`）。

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

## 7. 专有名词白话速查表（Glossary）

| 术语／缩写 | 白话解释 |
| :--- | :--- |
| **证明信封（Attestation）** | 数字蜡封签名（`mount`、`cited` 或 `used`），在不改动原离线知识包的前提下记录是谁碰过它。 |
| **CEG（已承诺证据图）** | 编译好的证据关系图（`KarSidecarV1`），标出哪些证据支持、反对或限定某个主张。 |
| **反事实检查（Counterfactual Checking）** | 在 KITE 里测试「如果缺了这条假设或证据会怎样」（上限 `2` 项变更与 `2,048` 个变体）。 |
| **确定性重放（Deterministic Replay）** | 把回执、Cortex 轨迹（`traceRoot`、`answerRoot`、`evidenceRoot`）或 `knolo-kite-world-1` 快照重跑一次，逐位得到完全一样的结果。 |
| **领域包（Domain Packs，`review-required`）** | `domains/` 下的规则模板（合同、策略、运维），在人工审查前都还不算已验证。 |
| **Ed25519** | 精简又快的现代数字签名算法，用来签署 Knolo Composition 的证明信封。 |
| **EQL** | KIP-0018 定义的有界等值连接查询，用来在多个包记录之间做确定性比对。 |
| **失败即封闭验证（Fail-Closed Verification）** | 文件截断、偏移异常、指纹不符或超出预算时立刻报错锁门，绝不硬猜或偷偷放行。 |
| **GraphRAG** | 结合知识图谱的 RAG；这里提起只是要说明 `knolo-core` 并**无**与 GraphRAG 的正面对比基准。 |
| **ICP（Internet Computer）** | 去中心化计算平台，`packages/icp-canister`（`5.5.1`）提供兼容性容器（不含 KAR、Cortex 或组合层）。 |
| **KAR（知识保证检索）** | 带证据清单的检索（V6），找出满足声明规则的最小证据集合（`SATISFIED` 或 `UNSATISFIED_EVIDENCE_REQUIREMENTS`）。 |
| **KIP（Knolo 改进提案）** | 编号规格书（`KIP-0001`–`KIP-0029`），定义格式、授权、同步、查询、诊断、压缩草案与交换规则。 |
| **KITE** | 可选的有限契约与反事实检查层（`@knolo/core/kite`），只输出有界判定结果而非无边际宣称。 |
| **Knolo Cortex** | 帮你分轮读取与整理已挂载 V4/V5 离线知识包的有界检索工具层（6.2.0），附带可重放轨迹。 |
| **MCP（模型上下文协议）** | 让 AI 助手安全调用外部工具的标准协议，`@knolo/mcp` 用它暴露只读本地知识工具。 |
| **RAG（检索增强生成）** | 推理时把捞到的文档塞给 LLM 回答；`knolo-core` 主打可验证离线知识包，而不是向量数据库 RAG。 |
| **查询回执（Receipt，`qr_...`／`sr_...`）** | 绑定查询、`stateRoot`、`planRoot` 与 `resultRoot` 的本地回执；只证明*查资料过程没被动手脚*，不证明内文为真。 |
| **SHA-256** | 密码学哈希算法，用来帮不可变知识映像档计算唯一防伪指纹。 |
| **`stateRoot`** | 印在 V5 知识映像档封面、唯一代表整包内容每一个字节的 SHA-256 防伪指纹。 |
| **`stdio`** | 本地标准输入／输出数据管线，`@knolo/mcp` 靠它通信，不用开网络端口。 |
| **VQF-1** | 物理压缩规格草案（KIP-0027）；Phase 0 仅建立未压缩基准（`payload ratio = 1`、`reduction = 0`）。 |

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES &amp; REFERENCES</span> <a href="https://github.com/HiveForensics-AI/knolo-core" target="_blank" rel="noopener noreferrer">HiveForensics-AI/knolo-core</a> · <a href="https://github.com/HiveForensics-AI/knolo-core/blob/main/plugins/knolo/skills/knolo/SKILL.md" target="_blank" rel="noopener noreferrer">plugins/knolo/skills/knolo/SKILL.md</a> · <a href="https://www.knolo.org/" target="_blank" rel="noopener noreferrer">knolo.org</a> · <a href="https://www.knolo.dev/" target="_blank" rel="noopener noreferrer">knolo.dev</a> · <a href="https://hub.knolo.dev/" target="_blank" rel="noopener noreferrer">Knolo Hub</a> · <a href="https://pypi.org/project/knolo/" target="_blank" rel="noopener noreferrer">PyPI knolo (5.6.0)</a> · <a href="https://www.hiveforensics.com/" target="_blank" rel="noopener noreferrer">Hive Forensics AI</a> · 仓库基准文档：<code>docs/kar/V6_PERFORMANCE.md</code>、<code>docs/kar/ceg-benchmarks.json</code>、<code>docs/VQF1_BENCHMARKS.md</code> 与 <code>docs/kite/BENCHMARK.md</code>。</p>
