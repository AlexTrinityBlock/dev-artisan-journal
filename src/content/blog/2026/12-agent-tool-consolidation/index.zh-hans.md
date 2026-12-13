---
title: "工具省 Token 的关键设计：为什么合并单一 Tool 加 action 参数，能大幅减少 Agent 注意力涣散？"
description: "拆解过多 CRUD 工具如何烧毁 Token 并稀释 LLM 注意力（结合三篇 arXiv 论文实证），以及如何通过单一 schedule 工具搭配 action enum 将 Schema 体积削减 71.4%。"
pubDate: 2026-12-07T18:28:57+01:00
category: "AI"
tags: ["AI Agents", "Tool Use", "MCP", "Prompt Engineering", "Token Optimization", "Architecture"]
keywords: ["工具合并设计", "Action 多路复用工具", "JSON Schema 优化", "Token 节省", "注意力稀释", "Model Context Protocol (MCP)", "Context Engineering", "Agent 系统架构", "AI 工程师", "系统设计"]
featured: false
author: "Alex.Hsiao"
readTime: "8 min read"
cardImage: "./cover.webp"
cardImageAlt: "对比 5 个分散 CRUD 工具与单一 schedule 工具搭配 action enum 合并方案的 Schema Token 消耗与注意力聚焦架构图"
---

构建 AI Agent 时，开发者最容易掉进的一个直觉陷阱，就是把后端 REST API 或数据库操作**一对一地拆成几十个独立 Tool**。每新增一个资源（日程、工单、文档、联系人），就顺手加上 `create_*`、`read_*`、`search_*`、`update_*`、`delete_*` 五个工具。表面上看接口粒度很清晰，但实际上你正在用重复的 JSON Schema 塞满每一轮的 System Prompt——不仅白白烧掉大量 Token，更会让模型在工具选择阶段陷入**注意力涣散（Attention Dilution）**。

<p class="mfig-source-note">主要参考论文：<a href="https://arxiv.org/abs/2505.03275" target="_blank" rel="noopener noreferrer">RAG-MCP: Mitigating Prompt Bloat in LLM Tool Selection via Retrieval-Augmented Generation</a>、<a href="https://arxiv.org/abs/2604.21816" target="_blank" rel="noopener noreferrer">Tool Attention Is All You Need: Dynamic Tool Gating and Lazy Schema Loading for Eliminating the MCP/Tools Tax in Scalable Agentic Workflows</a>、<a href="https://arxiv.org/abs/2605.24660" target="_blank" rel="noopener noreferrer">How Many Tools Should an LLM Agent See? A Chance-Corrected Answer</a>。</p>

## 1. 工具太多的副作用：费 Token 又让 Agent 注意力涣散

当 Tool 清单从几个膨胀到几十甚至上百个时，问题不只是账单变贵，而是**上下文信噪比急剧恶化**。近期三篇聚焦 LLM Tool Use 与 MCP 扩展性的 arXiv 研究，从不同维度量化了这种“工具膨胀税”：

- **Prompt 膨胀与选错率飙升 — *RAG-MCP*（`arXiv:2505.03275`，Tiantian Gan & Qiyao Sun）**：研究指出，把大量工具定义直接塞进 Prompt 会造成严重的注意力分散与决策退化。通过检索增强仅注入与当前查询相关的候选工具后，**Prompt Token 消耗减少超过 50%**，而工具选择准确率从 **13.62% 基线跃升至 43.13%（提升逾 3 倍）**。
- **“MCP Tax / Tools Tax”与 KV Cache 挤压 — *Tool Attention Is All You Need*（`arXiv:2604.21816`，Anuj Sadani & Deepak Kumar）**：在多服务器 MCP 部署中，全量加载工具定义每一轮对话都会固定消耗约 **10k–60k tokens**。这不仅持续膨胀 KV Cache，更会在上下文利用率逼近 **~70%** 时触发显著的推理退化。在 **120 个工具、6 台服务器**的模拟基准测试中，采用动态门控与延迟 Schema 加载（Lazy Schema Loading）后，每轮工具 Token 从 **47.3k 降至 2.4k（减少 95.0%）**，有效上下文利用率也从 **24% 提升至 91%**。
- **~7 个工具的注意力甜蜜点 — *How Many Tools Should an LLM Agent See?*（`arXiv:2605.24660`，Vyzantinos Repantis 等人）**：论文提出 **Bits-over-Random (BoR)** 指标来衡量工具列表的信息增益。在包含 370 个工具的 **BFCL（Berkeley Function Calling Leaderboard）** 上，**平均只呈现 7 个工具**就能达到接近呈现 50 个工具的覆盖率（**90.3% vs 90.8%**）。在 **Claude Sonnet 4.6** 的下游验证中，自适应精简工具清单将整体准确率从固定 5 个工具的 **87.1% 提升到 93.1%**；而在需要更强推理判断的中等难度查询上，差距更从 **60.9% 拉开到 76.8%**。

<figure class="fig">
<img src="/images/agent-tool-consolidation/svg02-research-evidence-chart.svg" alt="三篇 arXiv 论文量化工具膨胀代价与精简工具清单收益的数据对比图：RAG-MCP 准确率提升逾 3 倍、Tool Attention 削减 95% 工具 Token、BoR 指出 7 个工具的甜蜜点" width="960" height="420" loading="lazy" />
<figcaption>FIG 01 // 三篇 arXiv 实证汇总：减少候选工具数量与 Schema 体积，能同步降低每轮 Token 开销并显著拉高工具选择准确率。</figcaption>
</figure>

## 2. 反模式：CRUD 工具拆太细的代价

理解了“工具数量与 Schema 体积直接冲击注意力”后，我们来看最常见的反模式：**按动作拆分的 CRUD 工具群**。假设我们要让 Agent 管理日程（Schedule），如果为每个动作都注册一个独立 Tool：

- `create_schedule`
- `read_schedule`
- `search_schedule`
- `update_schedule`
- `delete_schedule`

这种写法在工程上存在两个致命问题：

1. **Schema 结构高度重复，白白浪费 Token**：在这 5 个工具的 JSON Schema 中，`start`、`end`、`title`、`content` 等字段的 `type`、`description` 和 `properties` 包装被原封不动地重复写了 4 到 5 遍。实测压缩后的完整 JSON Schema 合计高达 **2,262 字符（约 566 tokens）**——这还仅仅是**一个**业务资源！
2. **近义工具相互干扰，制造决策摩擦**：当模型同时看到 `read_schedule`（按 ID 或时间读取）和 `search_schedule`（按关键字或条件查询）时，两者的描述与参数边界往往存在语义重叠。模型必须在几十个相似前缀/后缀的工具名之间做精细区分，注意力被无谓分散，一旦选错工具就会多浪费一轮 Tool Call 往返。

## 3. 高效做法：单一资源 Tool + `action` 参数多路复用

与其把 5 个动词摊平到顶层工具列表，不如**按“业务资源（名词）”聚合为单一工具**，再通过一个严格受限的 `action` 枚举参数来做多路复用（Multiplexing）：

```json
{
  "name": "schedule",
  "description": "Manage calendar schedules: create, read, search, update, or delete entries.",
  "parameters": {
    "type": "object",
    "properties": {
      "action": {
        "type": "string",
        "enum": ["create", "read", "search", "update", "delete"],
        "description": "Operation to perform on the schedule resource."
      },
      "id": { "type": "string", "description": "Schedule ID (required for read, update, delete)." },
      "start": { "type": "string", "description": "ISO-8601 start time (for create, search, update)." },
      "end": { "type": "string", "description": "ISO-8601 end time (for create, search, update)." },
      "title": { "type": "string", "description": "Schedule title (for create, search, update)." },
      "content": { "type": "string", "description": "Schedule details or notes (for create, update)." }
    },
    "required": ["action"]
  }
}
```

把 5 个工具合并为单一 `schedule` 工具后，带来的收益立竿见影：

- **Schema 体积直降 71.4%**：压缩后的 JSON Schema 从 **2,262 字符（约 566 tokens）** 骤减到 **646 字符（约 162 tokens）**。所有共用字段（`id`、`start`、`end`、`title`、`content`）只需定义一次，彻底消除结构冗余。
- **将决策拆成“先选名词，再选动词”的两段聚焦**：模型在工具路由阶段只需锁定唯一相关的资源名词 `schedule`，注意力不会被 `read_schedule` 与 `search_schedule` 的微小差异打断；进入参数生成阶段后，再从清晰的 `action` enum（`create | read | search | update | delete`）中挑选动词，语义路径更短、更稳定。

<figure class="fig">
<img src="/images/agent-tool-consolidation/svg01-crud-sprawl-vs-consolidated.svg" alt="对比 5 个独立 CRUD 日程工具（2,262 字符 / ~566 tokens）与单一 schedule 工具搭配 action enum（646 字符 / ~162 tokens，节省 71.4%）的架构图" width="960" height="460" loading="lazy" />
<figcaption>FIG 02 // CRUD 工具拆散 vs. 单一资源 Tool + action 多路复用：Schema 体积从 2,262 字符降至 646 字符，直接节省 71.4% Token 并消除近义工具干扰。</figcaption>
</figure>

## 4. 与 Tool RAG / Lazy Schema Loading 协同放大效果

单看一个资源省下约 400 tokens 似乎不算惊人，但放在真实的企业级 Agent 系统中，这个差距会被成倍放大：

- 如果系统有 **10 个业务资源**（日程、任务、邮件、联系人、文件、工单、笔记、项目、发票、审批），按传统 CRUD 拆法就会立刻膨胀成 **50 个工具**，光静态 Schema 就会吃掉 **约 5,660+ tokens**，每一轮都在把模型推向注意力退化区。
- 采用“单一资源 Tool + `action`”合并后，总工具数直接收敛为 **10 个工具**，Schema 总量仅 **约 1,620 tokens**——**本身就已经非常接近《How Many Tools Should an LLM Agent See?》指出的 ~7 个工具注意力甜蜜点**。

更重要的是，**合并工具与动态检索并不冲突，反而能形成乘法效应**：当你把工具数量先压缩 5 倍，再叠加 **RAG-MCP** 或 **Tool Attention（Dynamic Tool Gating + Lazy Schema Loading）** 时，检索阶段只需在 10 个高内聚的资源名词中做匹配，检索命中率更高，最终注入上下文的 Schema 也更精简。

## 5. 设计边界：别写成什么都塞的“上帝工具（God Tool）”

合并工具虽然高效，但绝不是把整个系统塞进一个 `do_everything(domain, action, payload)`。过度合并同样会制造新的混乱。把握以下三条设计边界，才能兼顾省 Token 与高可靠性：

1. **按“内聚的资源边界”合并，而不是跨领域硬凑**：只有共享核心数据模型与字段集合的操作（例如 `schedule` 共享 `id`、`start`、`end`、`title`、`content`），才适合合并。如果两个操作的参数完全不重叠、生命周期毫无关联（例如“发送 Slack 消息”与“查询 SQL 数据库”），强行合并只会让可选参数列表变成一锅大杂烩。
2. **`action` 必须使用严格的 `enum`，拒绝自由文本**：永远不要把 `action` 定义成无约束的 `string` 让模型去猜该传 `"get"`、`"fetch"` 还是 `"read"`。明确的 `"enum": ["create", "read", "search", "update", "delete"]` 能直接利用结构化输出（Structured Outputs / Grammar Constraints）锁死合法取值。
3. **在服务端返回明确的结构化校验错误**：合并后，并非每个字段在所有 `action` 下都是必填的（例如 `create` 需要 `title` 和 `start`，而 `delete` 只需要 `id`）。此时应在参数 `required` 中只保留 `["action"]`，并在执行层根据 `action` 做精确校验。一旦模型漏传字段，**不要只回一句模糊的 `400 Bad Request`**，而是返回可自愈的结构化错误提示，例如：`{"error": "missing_required_field", "action": "delete", "missing": ["id"], "hint": "Provide 'id' when action is 'delete'."}`，让模型在下一轮立刻修正。

<figure class="fig">
<img src="/images/agent-tool-consolidation/svg03-consolidation-spectrum.svg" alt="展示 Tool 设计光谱的示意图：左侧为过度拆分的 CRUD 膨胀（高 Token 与注意力分散），中间为按资源内聚的甜蜜点，右侧为过度合并的上帝工具（God Tool）反模式" width="960" height="360" loading="lazy" />
<figcaption>FIG 03 // Tool 粒度设计光谱：避开左侧的 CRUD 工具爆炸，也不要滑向右侧参数混杂的“上帝工具”，将每个 Tool 锚定在单一高内聚资源边界内。</figcaption>
</figure>

把“省 Token”和“减少注意力涣散”当作 Tool 设计的一等公民，往往不需要复杂的框架改造——很多时候，只需要把 5 个零散的 CRUD 工具收拢成一个清晰的资源名词和一组严格的 `action` 枚举，就能让你的 Agent 变得更快、更省、也更不容易选错工具。

<p class="mfig-source-note">参考资料与原始论文：<a href="https://arxiv.org/abs/2505.03275" target="_blank" rel="noopener noreferrer">RAG-MCP: Mitigating Prompt Bloat in LLM Tool Selection via Retrieval-Augmented Generation</a>｜<a href="https://arxiv.org/abs/2604.21816" target="_blank" rel="noopener noreferrer">Tool Attention Is All You Need: Dynamic Tool Gating and Lazy Schema Loading for Eliminating the MCP/Tools Tax in Scalable Agentic Workflows</a>｜<a href="https://arxiv.org/abs/2605.24660" target="_blank" rel="noopener noreferrer">How Many Tools Should an LLM Agent See? A Chance-Corrected Answer</a>。</p>
