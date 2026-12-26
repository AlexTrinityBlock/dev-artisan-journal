---
title: "规格驱动开发（SDD）：当架构成为可执行的系统真相"
description: "解析 Leigh Griffin 与 Ray Carroll 在 InfoQ 发表的 Spec-Driven Development（SDD）架构框架：五层执行模型、架构反转、闭环漂移检测、SpecOps 核心能力、生成器 TCB 权衡，以及与后续实证 ROI 研究的对照。"
pubDate: 2026-12-26T13:40:00+01:00
category: "Engineering"
tags: ["Spec-Driven Development", "Software Architecture", "AI Engineering", "SpecOps", "Drift Detection", "Contract Testing"]
keywords: ["规格驱动开发", "Spec Driven Development", "SDD 架构", "可执行规格", "Leigh Griffin Ray Carroll", "InfoQ Spec Driven Development", "五层执行模型", "架构反转", "漂移检测", "SpecOps", "Ambient Code", "输入确定性", "目标无关性", "逻辑可逆性", "可信计算基 TCB", "有界自治", "人机协作 HITL", "契约优先设计", "When Spec-Driven Development Pays off", "mTLS 验证"]
author: "Alex.Hsiao"
featured: false
readTime: "12 min read"
cardImage: "./cover.webp"
cardImageAlt: "InfoQ《Spec Driven Development: When Architecture Becomes Executable》官方文章封面视觉"
---

# 规格驱动开发（SDD）：当架构成为可执行的系统真相

架构图很少能撑过上线后的第一个月。开发启动几周后，微服务多出一个未写进文档的返回字段、一次重构悄悄拿掉某条校验规则，Wiki 上的架构图就再也无法描述真实运行中的系统。Red Hat 首席技术官办公室（Office of the CTO / Emerging Technology）的 **Leigh Griffin** 与 **Ray Carroll** 在 2026 年 1 月 12 日于 InfoQ 发表专文，主张生成式 AI 让团队得以彻底反转这层关系：**规格驱动开发（Spec-Driven Development，简称 SDD）**把形式化规格从被动文档提升为**可执行的系统真相（executable system truth）**，而实现代码则退居为持续生成、验证且可随时替换的产出物。

作者群并没有把 SDD 简化成轻量编程习惯，而是将其定位为**第五代程序设计架构范式**：架构变成会自我监督的控制平面，人类权威上移至意图与政策层，同时也在 schema 债、生成器供应链信任与运行期验证成本上带来全新的工程权衡。

<p class="mfig-source-note"><span class="mfig-source-label">原文来源</span> <a href="https://www.infoq.com/articles/spec-driven-development/" target="_blank" rel="noopener noreferrer">Spec Driven Development: When Architecture Becomes Executable</a> — Leigh Griffin &amp; Ray Carroll，InfoQ（2026 年 1 月 12 日）。延伸阅读（后续实证分析）：<a href="https://www.infoq.com/articles/when-spec-driven-development-pays-off/" target="_blank" rel="noopener noreferrer">When Spec-Driven Development Pays off</a> — Nitin Garg，InfoQ（2026 年 9 月 10 日）。</p>

---

## 1. 核心观点速览

Griffin 与 Carroll 以五个命题支撑整套 SDD 框架：

1. **第五代程序设计抽象跃迁：** SDD 将抽象层级拉升到系统层。工程师以声明式方式描述*什么必须成立*，平台则通过生成与持续验证把意图具象化为执行系统。
2. **可执行且可强制执行的架构：** 架构不再只是建议性的设计文档。规格定义系统真相，代码则持续被生成、验证与重新生成。
3. **自我监督的漂移检测：** **漂移（Drift）**是指声明意图与实际运行行为之间的任何偏离；通过持续的 schema 校验、契约测试、payload 检查与规格差异比对，漂移会在问题发生前被拦截，而非等事故发生后才事后追查。
4. **人类权威向上迁移：** SDD 不会把人类踢出闭环，而是将人类判断力从底层实现细节上移至意图、政策、风险边界与伦理层面。
5. **以确定性交换新的复杂度：** 团队换得架构确定性、跨语言一致性与更低的系统性漂移，但同时必须面对 schema 工程、生成器信任与运行期性能成本等新挑战。

---

## 2. 第五代抽象层级

软件工程一路远离底层硬件细节：从原始机器码、汇编语言，到隐藏内存管理与平台差异的高级语言（C、Java、Python）。自然语言长久以来被学界视为**第五代（5G）**程序设计接口，而日益成熟的生成式 AI 终于让结构化意图得以在系统层级直接执行。

这里出现了一个关键的历史差异：过去世代都是先有稳定的语言，工具链才随之诞生；而在 AI 时代，**工具链正在实时塑造并定义第五代本身**。其中有两个关键概念特别值得留意：

- **角色映射（Persona Mapping）：** 将特定领域的角色专业封装为结构化、可消费的输入，注入 AI Agent 的上下文（文中参考了 [Ambient Code](https://github.com/ambient-code) 的 Agent 模式）。如此一来，Agent 在流水线中扮演的是解释器、验证者与领域协作者，而非单纯的代码补全工具。
- **活规格（Living Specifications）：** 静态架构图注定与实现脱节；活规格则取代静态图表，成为能够同步产出代码、文档、SDK、模拟对象（mocks）甚至服务基础设施的单一权威来源。

<figure class="mfig"><img src="/images/infoq-spec-driven-development/official-fig01-generations.avif" width="960" height="1423" alt="InfoQ 官方图 1：编程语言从机器码、高级语言演进至第五代自然语言与意图驱动抽象的世代比较" loading="lazy" decoding="async" /><figcaption><strong>图 1 — 编程语言的世代演进。</strong> 每一代都通过更高层的抽象隐藏底层细节；SDD 将这条边界推向声明式的系统意图。来源：<em>Leigh Griffin &amp; Ray Carroll, InfoQ (2026)</em>。</figcaption></figure>

---

## 3. 五层执行模型

若只把 SDD 称作一种“方法论”——类似先写测试再写实现的**测试驱动开发（TDD，Test-Driven Development）**——其实低估了它的影响。作者群强调 SDD 是一种**架构模式（architectural pattern）**：它建立了一个声明式、以契约为中心的**控制平面（control plane）**，结构上相当于编程语言的类型系统或编译器前端。

这个规格控制平面正式定义了七类系统边界：

- **接口契约**（能力、输入／输出与行为保证）
- **数据 schema 与不变量**（结构、限制条件与校验规则）
- **事件拓扑**（允许的数据流、时序与传播语义）
- **安全边界**（身份标识、信任区域与政策强制执行）
- **兼容性规则**（向前与向后兼容保证）
- **版本演进语义**（演进、弃用与迁移路径）
- **资源与性能限制**（延迟、吞吐量与成本预算）

<figure class="mfig"><img src="/images/infoq-spec-driven-development/official-fig02-five-layer-model.avif" width="1280" height="548" alt="InfoQ 官方图 2：SDD 五层执行模型，涵盖规格层、生成层、产物层、验证层与运行层" loading="lazy" decoding="async" /><figcaption><strong>图 2 — SDD 五层执行模型。</strong> 权威意图由规格层向下流入生成层与可丢弃的产物层，并在抵达运行层前持续接受验证层守护。来源：<em>Leigh Griffin &amp; Ray Carroll, InfoQ (2026)</em>。</figcaption></figure>

### 贯穿示例：订单服务（`POST /orders`）

为了让抽象模型具体落地，作者群以订单管理服务的 `POST /orders` 端点示范。下方是代表**第 1 层（规格层）**的精简伪规格，其中包含 **mTLS（Mutual TLS，双向 TLS 认证）**——由客户端与服务端双方互验证书身份的传输层认证机制：

```yaml
service: Orders
endpoint: POST /orders
schema:
  Order:
    id: uuid
    quantity: int > 0
responses:
  201: OrderAccepted
  400: ValidationError
policies:
  compatibility: backward-only
  security:
    auth: mTLS
```

从这份单一声明出发，**第 2 层（生成层）**会为不同目标语言编译出可执行的边界组件，例如在**第 3 层（产物层）**输出 TypeScript 接口与请求校验函数：

```ts
export interface Order {
  id: string;
  quantity: number;
}

export function validateOrder(order: Order): void {
  if (order.quantity <= 0) {
    throw new ValidationError("quantity must be greater than zero");
  }
}
```

下表完整对照五层架构的职责与示例：

| 层级 | 角色与核心特征 | `Orders` 服务示例 |
| :--- | :--- | :--- |
| **1. 规格层（Specification Layer）** | 权威且声明式地定义*什么必须成立*（而非*如何实现*）；兼具人类可读与机器可执行特性，与语言、框架、基础设施解耦。 | 声明 `service: Orders`、`POST /orders`、`Order { id: uuid, quantity: int > 0 }`、`201`/`400` 响应、`compatibility: backward-only` 与 `security: auth: mTLS`。 |
| **2. 生成层（Generation Layer）** | 多目标系统编译器，跨语言与平台产出可强制执行的运行期接口。 | 将 `spec.yaml` 编译为 Java 与 TypeScript 类型模型、请求校验器、API 存根（stubs）与契约测试。 |
| **3. 产物层（Artifact Layer）** | 具体生成的输出物，被视为**可丢弃、可重新生成、可替换**的资产（而非核心资产）。作者在此引入 **Ambient Code** 概念。 | 生成的 TypeScript `Order` 接口，以及在 `order.quantity <= 0` 时抛出 `ValidationError` 的校验器。 |
| **4. 验证层（Validation Layer）** | 涵盖契约测试、schema 校验、payload 检查、兼容性分析与**漂移检测**的持续对齐检查。类比于语言的类型系统或虚拟机的 Hypervisor。 | 在构建期、部署期与 CI 闸门强制执行：拒绝所有 `quantity <= 0` 的请求。 |
| **5. 运行层（Runtime Layer）** | 实际运行中的系统（API、消息队列、流式流水线、函数、集成服务），属于**架构确定性**而非事后涌现的行为。 | 调用 `POST /orders` 并传入 `{"id": "123", "quantity": -1}` 时，确定返回 `400 ValidationError`，因为上游层级已在执行前完成强制拦截。 |

第 3 层出现了一个重要新词：**Ambient Code**——指的是被视为可无限重现、可随时丢弃、按需求从规格即时生成的代码，而不再是工程师手工维护的唯一系统真相。

---

## 4. 架构反转：从有损线性流水线到闭环控制回路

传统软件交付是一条**线性且有损的流水线（linear, lossy pipeline）**。每一次转译——从需求到架构图、从架构图到代码、再从代码到生产环境——都会引入重新诠释与隐性假设。等到人们发现偏离时，往往已经变成事故调查、审计缺失或合规违规。

<figure class="mfig"><img src="/images/infoq-spec-driven-development/official-fig03-traditional-pipeline.avif" width="1280" height="118" alt="InfoQ 官方图 3：传统线性软件交付流水线，意图在每次转译步骤中逐步流失" loading="lazy" decoding="async" /><figcaption><strong>图 3 — 传统线性交付流水线。</strong> 每个依次转译的环节都会引入失真与隐性假设，使漂移只能在事后被动发现。来源：<em>Leigh Griffin &amp; Ray Carroll, InfoQ (2026)</em>。</figcaption></figure>

**架构反转（Architectural Inversion）**则将层级彻底倒置：改由**规格决定系统现实**，而非让已部署的代码去推翻过时的文档。整体交付变成一条受治理的闭环控制回路：

<figure class="mfig"><img src="/images/infoq-spec-driven-development/official-fig04-sdd-pipeline.avif" width="1280" height="340" alt="InfoQ 官方图 4：SDD 受治理的软件交付控制回路，具备持续验证与漂移反馈机制" loading="lazy" decoding="async" /><figcaption><strong>图 4 — SDD 受治理的交付流水线。</strong> 规格位于持续生成、验证与漂移检测回路的核心，而非单向瀑布流的起点。来源：<em>Leigh Griffin &amp; Ray Carroll, InfoQ (2026)</em>。</figcaption></figure>

| 传统模型（Classical Model） | SDD 模型 |
| :--- | :--- |
| 代码定义行为 | 规格定义行为 |
| 架构仅具建议性质 | 架构可执行且可强制约束 |
| 漂移在事后才被发现（或干脆被忽略） | 漂移在运行前被预防并持续监控 |
| 实现定义真相 | 规格定义真相 |
| 验证属于事后回溯 | 验证是持续且系统性的 |
| 运行期行为是涌现的 | 运行期行为具架构确定性 |

作者群指出，这种反转呼应了软件史上的五次范式转移——每次都是将正确性从“人类自律约定”搬进“平台机械式强制”：

1. **手动内存管理 → 垃圾回收（GC）**（内存安全不变量）
2. **裸机部署 → 虚拟机（VM）**（隔离与资源边界保证）
3. **物理服务器 → 声明式基础设施**（持续漂移调校）
4. **无类型语言 → 静态类型系统**（编译期结构正确性）
5. **非正式接口约定 → schema 与契约强制 API**（机械化交互验证）

每一次转变初期，工程师都会担心失去直接掌控权——正如 Richard P. Gabriel 在经典文章 [*The Rise of "Worse is Better"*](https://www.dreamsongs.com/RiseOfWorseIsBetter.html) 所探讨的取舍——但最终都将更强的系统不变量视为理所当然的基础设施。

---

## 5. 漂移检测：让架构具备自我约束力

**漂移（Drift）**涵盖声明意图与实际运行行为之间任何结构、行为、语义、安全或演进层面的偏离。**漂移检测（Drift Detection）**则是通过 schema 校验、契约测试、payload 检查与规格差异比对来持续捕捉偏离的机制。正如作者强调：*没有漂移检测，SDD 就会退回成文档驱动开发。*

在作者群的实验中，共有五种常见的漂移失误反复出现：

1. API 返回了规格中从未声明的额外字段。
2. 服务在重构过程中悄悄漏掉必填字段。
3. 消息 payload 持续演进，却没有同步进行 schema 版本控制。
4. 错误处理行为偏离契约保证（例如返回错误的状态码或缺少规定字段）。
5. 安全权限范围相较于原始政策意图悄悄降级或弱化。

在多模型并行的未来，这些问题只会加速发生。变更如今同时来自人类工程师、AI Coding Agent、自动化重构工具与政策驱动生成器；偏离已经成为**系统的默认常态**，唯有持续性的自动化治理才能守住边界。

---

## 6. 人机协作（HITL）：有界自治而非全面放手

作者群坦承，他们早期天真的“vibe coding”做法——几乎不加审查就接受 AI 生成的修改——**很快就失败了**。因此 SDD 主张的是**人机协作（Human-in-the-Loop，HITL）**下的**有界自治（Bounded Autonomy）**，而非完全无人介入的自动化：

> 强制执行走向自动化；意义与取舍仍由人类掌控。

在有界自治模型中，例行性的合规验证交由机器自动执行，但四类高风险变更必须设有明确的人工审批关卡：

- **破坏性 schema 变更（breaking schema changes）**需经人工审批。
- **政策调整（policy shifts）**需经人工授权。
- **AI 提出的重构（AI-proposed refactors）**需经人工确认。
- **兼容性降级（compatibility downgrades）**需由人类提供正当理由。

---

## 7. SpecOps：五项核心能力与三大生成器保证

为了让 SDD 具备可落地的运营纪律，作者群提出新词 **SpecOps（Specification Operations，规格运维）**，把规格当作一级、受版本控制、经正式验证与治理的系统资产。以下五项能力紧密耦合，缺一不可，否则 SDD 就会退化为传统文档驱动开发或零散的代码生成：

1. **将规格编写视为一级工程界面：** 版本控制、同行评审、分支、受控合并，并支持横跨结构、行为与政策 schema 的可组合领域建模。
2. **形式化验证与类型强制：** 涵盖结构校验、语义一致性、领域不变量、条件约束、引用完整性与跨规格一致性检查。
3. **确定性生成与组合：** 可重现的多目标代码生成，必须满足三大严格保证：
   - **输入确定性（Input Determinism）：** 相同的规格输入，每次运行都产出完全相同的产物。
   - **目标无关性（Target Agnosticism）：** 生成产物在不同编程语言、框架与运行环境之间维持一致的语义。
   - **逻辑可逆性（Logical Reversibility）：** 具备完整的血缘可追溯性，能从运行期行为反推它是由哪一个规格状态所生成。
4. **持续合规与漂移强制执行：** 在 CI 与运行期自动拦截未记录的行为，或对未定义属性的依赖。
5. **受治理的演进与兼容性控制（最困难的一项）：** 自动将变更分类为新增、兼容、破坏性或模棱两可；管理并行版本界面、兼容窗口、受控弃用曲线与审批关卡。

<figure class="mfig"><img src="/images/infoq-spec-driven-development/fig01-specops-guarantees.zh-hans.svg" width="600" height="1048" alt="编辑视觉图：比较传统线性交付与 SDD 控制回路的架构反转，并整理三大生成器保证（输入确定性、目标无关性、逻辑可逆性）与五项 SpecOps 核心能力" loading="lazy" decoding="async" /><figcaption><strong>图 5 — 架构反转、可信计算基（TCB）生成器保证与 SpecOps 五项能力总览。</strong> 第 05 项（受治理的演进与兼容性控制）被作者标记为实务上最难维持的能力。整理自 <em>Leigh Griffin &amp; Ray Carroll, InfoQ (2026)</em>。</figcaption></figure>

这带来的结构转变非常直接：**交付的基本单位不再是微服务或代码库，而是规格本身。**

---

## 8. 工程权衡与成本

SDD 能带来架构确定性、持续正确性强制、系统性漂移缩减、跨语言一致性与可重现的系统边界。由于本文属于**概念与架构框架**，文中**没有提供量化基准测试数据**；相对地，作者群诚实列出了赋予规格“架构权威”所必须支付的五项代价：

| 权衡维度 | 变难的地方 | 运营与团队影响 |
| :--- | :--- | :--- |
| **1. 规格成为新的复杂度表面** | 规格会继承技术债、跨团队耦合、兼容性惯性与架构重力。 | schema 工程必须升级为一级工程专业，而不能再当作附属工作。 |
| **2. 生成器信任与 TCB** | AI 代码生成器正式进入系统的**可信计算基（Trusted Computing Base，简称 TCB）**——亦即决定整体安全性与正确性的最小关键组件集合。 | 生成器本身变成供应链基础设施，需要确定性、可重现性、可审计性、沙盒执行与可验证来源。 |
| **3. 运行期强制成本** | 运行期持续进行契约校验会消耗计算资源并增加延迟。 | 高频 API、实时流与延迟敏感系统必须明编校验预算（“正确性成为需要计费的资源”）。 |
| **4. 认知模式转换** | 工程师必须从“实现优先”转向“契约优先”的推理方式。 | 优先思考不变量而非过程步骤、兼容性优先于功能速度、把 schema 视为可执行程序，需要不小的学习曲线。 |
| **5. 长期兼容性负担** | 在长年多版本并存下维持演进，同时不破坏正确性保证。 | 自动化治理与弃用纪律会成为长期存在的平台成本。 |

---

## 9. 与后续实证研究的对照阅读

在 Griffin 与 Carroll 发表这篇架构蓝图八个月后，InfoQ 又刊出了一篇互补的实证文章——**Nitin Garg** 的 [*When Spec-Driven Development Pays off*](https://www.infoq.com/articles/when-spec-driven-development-pays-off/)（2026 年 9 月 10 日）。把两篇放在一起看，能清楚区分“SDD 的架构理想”与“什么时候投入才划算”：

| 比较维度 | `Spec Driven Development: When Architecture Becomes Executable`（2026/01） | `When Spec-Driven Development Pays off`（2026/09） |
| :--- | :--- | :--- |
| **作者** | Leigh Griffin &amp; Ray Carroll（Red Hat） | Nitin Garg |
| **文章类型** | 定性架构范式与系统设计框架 | 实证研究与成本效益导入指南 |
| **核心问题** | *架构如何转化为可执行的系统真相？* | *在 AI 辅助开发中，什么情况下投资 SDD 才真正回本？* |
| **关键结论** | 建立五层执行模型、SpecOps、漂移检测与 TCB 权衡 | 在简单任务上，“spec-first”的收益常只是推理效果的伪装；规格基准未必直接提升原始 bug 召回率，而是让漂移审查有契约可依且可归因——最佳投报率落在困难且多约束的任务上。 |

合起来读的结论很务实：当你的系统高度重视正确性、跨语言一致性与漂移防范，且愿意承担 SpecOps 成本时，Griffin 与 Carroll 提供了清晰的**目标架构**；而 Garg 的后续实证则帮你判断**哪些任务**真正值得付出这份治理成本。

<p class="mfig-source-note"><span class="mfig-source-label">参考资料与原文链接</span> <a href="https://www.infoq.com/articles/spec-driven-development/" target="_blank" rel="noopener noreferrer">Spec Driven Development: When Architecture Becomes Executable（InfoQ，2026-01-12）</a> · <a href="https://www.infoq.com/articles/when-spec-driven-development-pays-off/" target="_blank" rel="noopener noreferrer">When Spec-Driven Development Pays off（InfoQ，2026-09-10）</a> · <a href="https://github.com/ambient-code" target="_blank" rel="noopener noreferrer">Ambient Code GitHub 组织</a> · <a href="https://github.com/ambient-code/platform" target="_blank" rel="noopener noreferrer">ambient-code/platform 仓库</a> · <a href="https://www.dreamsongs.com/RiseOfWorseIsBetter.html" target="_blank" rel="noopener noreferrer">The Rise of &ldquo;Worse is Better&rdquo; — Richard P. Gabriel</a></p>
