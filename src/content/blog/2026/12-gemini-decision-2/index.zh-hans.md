---
title: "Gemini Decision 2：120–170 ms 单次 Prefill 完成多模态分类与决策，零输出 Token 成本解析"
description: "Google DeepMind 推出非生成式决策模型 Gemini Decision 2（gemini-decision-2）：在单次 Prefill 计算中对 256K 多模态上下文同时评估 1 至 1,000 个类型化问题（noul、choice、score），Artificial Analysis Decision Index 达 79 分，输入计价每百万 Token $0.10、输出 0 Token。"
pubDate: 2026-12-17T01:00:00+08:00
category: "AI & Models"
tags: ["Gemini Decision 2", "Decisions API", "Google DeepMind", "多模态分类", "非生成式模型", "基准测试"]
keywords: ["Gemini Decision 2", "gemini-decision-2", "Google DeepMind", "Decisions API", "单次 Prefill 计算", "非生成式模型", "判别式 AI", "校准概率", "noul choice score", "Artificial Analysis Decision Index", "Google AI Studio", "Google Cloud Gemini", "多模态分类", "零输出 Token", "PayGo 按量计费", "AI 安全护栏"]
featured: false
author: "Alex.Hsiao"
readTime: "11 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "技术封面图：展示 Gemini Decision 2 通过单次 Prefill 计算处理多模态输入，并输出校准后的 noul、choice 与 score 概率分布"
---

# Gemini Decision 2：120–170 ms 单次 Prefill 完成多模态分类与决策，零输出 Token 成本解析

<figure class="mfig">
  <img src="/images/gemini-decision-2/fig01-official-comparison-table.avif" alt="Google DeepMind 官方基准测试对比表，显示 Gemini Decision 2 在 AA Decision Index（79 分）与 AA-Omniscience Decision（79 分）领先 Liquid d1.3-ultra、Perplexity Decider v1.3、TypeSafe Jev 1.14 与 Gemini Decision 1" width="1400" height="788" loading="eager" />
  <figcaption>图 1 — Google DeepMind 官方公布的 Gemini Decision 2 基准测试对比表，涵盖 Artificial Analysis、纯文本与多模态评测。来源：<a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-decision-2/" target="_blank" rel="noopener noreferrer">Gemini Decision 2 官方发布公告</a>。</figcaption>
</figure>

2026 年 12 月 15 日，Google DeepMind（Felix Yu 与 Sarah McCarthy）正式发布 **Gemini Decision 2**（模型代号 `gemini-decision-2`）——一款专为高吞吐量路由（Routing）、策略安全护栏（Guardrails）、搜索排序与多模态审核打造的**非生成式（Non-generative）决策与分类模型**。与逐字生成文本的传统语言模型不同，Gemini Decision 2 能在**单次 Prefill Pass（单次预填充前向传递）**中，针对同一份高达 **256K Token** 的共享多模态输入同时评估 **1 至 1,000 个类型化问题**，直接返回经过校准的概率分布与置信度分数，全程产生 **0 个输出 Token**，端到端 API 延迟仅 **120–170 ms**，输入计价为**每百万 Token \$0.10**。该模型现已在 **Google AI Studio**（提供免费原型开发额度）上线，并在 **Google Cloud Gemini 平台**通过 **Decisions API**（`v1beta` / `v1beta1`）进入 **Public Preview（公开预览）**。

<p class="mfig-source-note"><span class="mfig-source-label">原文与一手来源</span> <a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-decision-2/" target="_blank" rel="noopener noreferrer">Introducing Gemini Decision 2 (Google Blog)</a> · <a href="https://aistudio.google.com/docs/models/gemini-decision-2" target="_blank" rel="noopener noreferrer">Gemini Decision 2 (Google AI Studio)</a> · <a href="https://aistudio.google.com/docs/decisions-api" target="_blank" rel="noopener noreferrer">Decisions API Docs (Google AI Studio)</a> · <a href="https://docs.cloud.google.com/gemini/platform/models/gemini/decision" target="_blank" rel="noopener noreferrer">Gemini Decision 2 (Google Cloud)</a> · <a href="https://docs.cloud.google.com/gemini/platform/models/capabilities/decisions" target="_blank" rel="noopener noreferrer">Decisions Overview (Google Cloud)</a> · <a href="https://artificialanalysis.ai/decision-models/gemini-decision-2" target="_blank" rel="noopener noreferrer">Gemini Decision 2 (Artificial Analysis)</a></p>

---

## 1. 白话入门与核心术语速查表

决策模型（Decision Models）与常见的对话型 LLM 采用截然不同的词汇体系。以下先用白话厘清本文出现的所有技术名词与缩写：

| 术语 / 缩写 | 白话解释 |
| :--- | :--- |
| **Non-Generative / Discriminative（非生成式／判别式模型）** | 相对于逐字编写句子的生成式聊天机器人，**判别式模型**只负责对固定选项评分与分类（是／否、类别、等级）。因为它永远不会生成自由文本，所以从架构上杜绝了格式错误或幻觉长文。 |
| **Autoregressive Decoding（自回归解码）** | 标准 LLM 的文本生成循环：先预测第 1 个 Token，再将它喂回模型预测第 2 个 Token，依序串行推进。每多输出一个 Token，就会增加一次延迟与算力成本。 |
| **Single Prefill Pass（单次 Prefill 前向传递）** | 将整份输入提示（包含文本、图片、PDF、音频或视频）通过神经网络进行一次并行前向计算，直接得出分类结果，完全省去逐字解码循环。 |
| **Calibrated Probability（校准概率）** | 落在 `[0, 1]` 区间的数值，能真实反映经验发生概率，而非未经缩放的原始 Logits——代表模型给出 `0.85` 时，在统计上约有 85% 的情况确实为真。 |
| **Confidence Score（置信度分数）** | 衡量模型概率分布集中程度的指标（例如 `0.98` 对 `0.02` 属于高置信度；`0.51` 对 `0.49` 则接近犹豫边缘）。 |
| **Spread-Aware Confidence（离散度感知置信度）** | 用于有序评分题 `score`：不仅看最高概率的单一分数档位，还会把概率分布在相邻评分等级之间的集中或分散程度纳入计算。 |
| **`noul` / `choice` / `score`** | Decisions API 提供的三种类型化问题原语：`noul` 处理二元是／否；`choice` 从 2–255 个离散选项中挑选；`score` 依 2–255 个有序评分标准给出期望分数。 |
| **Rubric（评分标准／量表）** | 一组明确排序的等级定义（例如 `1 = 完全无关` 到 `5 = 精准匹配`），让 `score` 题型能把主观质量转化为稳定的数值评等。 |
| **Multimodal（多模态）** | 在单一请求中同时支持多种媒体格式——Gemini Decision 2 可混合接收文本、图片、音频、视频与 PDF 文档。 |
| **MIME Type（媒体类型）** | *Multipurpose Internet Mail Extensions* 类型，用来告诉 API 如何解析二进制附件的标准格式标签（如 `application/pdf` 或 `image/webp`）。 |
| **Decisions API** | Google 专为非生成式评估请求打造的独立 REST 与 SDK 端点（`decisions`），与 `GenerateContent` 或聊天 API 完全区隔。 |
| **PayGo（按量计费，Pay-As-You-Go）** | 无需预购固定吞吐量、按实际 Token 用量随用随付的云端计费模式；Google Cloud 提供 **Standard** 与 **Priority** 两种 PayGo 层级。 |
| **Data Residency（数据驻留）** | 控制客户数据在特定区域处理与存储的合规保证——例如将 Decisions API 流量锁定在 `us` 或 `eu` 端点，而非 `global`。 |
| **Context Caching（上下文缓存）** | 跨多次连续 API 调用缓存前缀 Token；Gemini Decision 2 **不支持**此功能，因为单次请求本身就能对同一份上下文同时评估高达 1,000 个问题。 |
| **RAG（检索增强生成）** | 查询时从向量数据库捞取外部文档；Google Cloud 的托管 **RAG Engine** 不支持直接与 Decisions API 搭配使用。 |
| **SDK（软件开发套件）** | 官方客户端函数库（此处为 `google-genai`），提供 `client.decisions.create(...)` 等类型化调用接口。 |
| **Artificial Analysis Decision Index** | 由独立评测机构 Artificial Analysis 推出的综合基准指数，专门衡量决策模型的准确率、概率校准度、工具调用判断力与对称稳健性。 |

---

## 2. 为什么单次 Prefill 分类比自回归 JSON 更有效率

在工程实践中，当团队需要 LLM 担任流量路由器、内容审核员或结构化评估器时，常见做法是强迫生成式模型输出 JSON（例如 `{"safe": true, "category": "billing"}`）。这种做法会带来三个结构性代价：

1. **串行解码延迟：** 即使只是 20 个 Token 的 JSON 响应，模型在完成 Prefill 后仍需依序执行 20 步自回归解码。
2. **重复上下文税：** 若要对同一份长文档检查 50 个独立条件，要么发送 50 次请求（重复支付 50 次输入上下文费用），要么塞进超长 JSON Schema，导致前面的答案影响后面字段的判断。
3. **概率未校准：** JSON 字符串里 `"true"` 与 `"false"` 的 Token 概率容易受引号、空白与格式语法干扰，难以直接作为精确率／召回率（Precision/Recall）阈值。

<figure class="mfig">
  <img src="/images/gemini-decision-2/fig02-single-prefill-vs-autoregressive.zh-hans.svg" alt="架构对比图：传统自回归 LLM 需 N 次提示调用与逐 Token 的 KV-cache 解码，而 Gemini Decision 2 通过单次 Prefill 计算并行评估 1 至 1,000 个类型化问题且零输出 Token" width="880" height="430" loading="lazy" />
  <figcaption>图 2 — 传统自回归 JSON 生成与 Gemini Decision 2 单次 Prefill 并行评估（1–1,000 个类型化问题、零输出 Token）之架构对比。</figcaption>
</figure>

Gemini Decision 2 彻底移除了逐字解码循环。开发者只需发送**一份共享的多模态上下文**（上限 **262,144 个输入 Token**）与 **1 至 1,000 个类型化问题数组**；模型在单次 Prefill 计算中由专用分类头并行评估所有问题，直接返回校准后的概率分布，产生 **0 个输出 Token**，并将端到端 API 延迟压低至 **120–170 ms**。

---

## 3. 三种类型化问题原语（`noul`、`choice`、`score`）

Decisions API 请求中的每个问题都必须指定一个符合 `^[A-Za-z0-9_-]+$`（长度 `1–64` 字符）的唯一键名，并采用以下三种类型化原语之一：

<figure class="mfig">
  <img src="/images/gemini-decision-2/fig03-three-question-types.zh-hans.svg" alt="Decisions API 三种类型化问题原语图解：noul 输出 [0,1] 二元概率、choice 处理 2 至 255 个离散选项且总和为 1.0、score 支持 2 至 255 个有序量表等级并计算期望分数与离散度感知置信度" width="880" height="400" loading="lazy" />
  <figcaption>图 3 — Decisions API 的三种类型化问题原语：二元是非题 <code>noul</code>、多选分类题 <code>choice</code> 与有序量表评分题 <code>score</code>。</figcaption>
</figure>

| 问题原语 | 选项规模 | 输出值形式 | 置信度计算方式 | 典型应用场景 |
| :--- | :--- | :--- | :--- | :--- |
| **`noul`** | 二元（是 / 否） | 落在 `[0.0, 1.0]` 的连续标量，代表 `P(Yes)`。可选填 `true_description` 与 `false_description` 辅助语义定义。 | `confidence = max(noul, 1 - noul)`（恒落在 `[0.5, 1.0]`）。 | 合规安全护栏、合同签署检查、事实性验证、异常检测闸门。 |
| **`choice`** | `2–255` 个离散选项 ID（单一 ID 最长 `128` 字符） | 所有选项的概率映射表，概率总和恒为 `1.0`。 | `confidence = max(probabilities)`。 | 客服意图路由、多类别内容标记、工具选择判断、语系／主题分类。 |
| **`score`** | `2–255` 个有序 Rubric 等级 | 按概率加权计算的期望 `score`，并附上各等级完整概率分布。 | **离散度感知置信度（Spread-aware confidence）**：同时考量概率质量在相邻等级间的集中程度。 | 搜索相关性分级、商品质量评分、满意度评估、报价偏好排序。 |

---

## 4. 技术规格、支持模态与 API 边界

由于 `gemini-decision-2` 是专注于判别任务的模型而非对话式 LLM，其 API 接口设计刻意保持精简与可预测性：

| 规格项目 | 详细说明 |
| :--- | :--- |
| **模型 ID** | `gemini-decision-2` |
| **发布与状态** | 2026 年 12 月 15 日发布；**Google AI Studio**（免费原型额度）与 **Google Cloud Public Preview** |
| **上下文与输出限制** | 输入上限 **262,144** Token（**256K**）；输出 **0** Token；每次请求支持 **1–1,000** 个问题 |
| **支持输入模态** | **文本（Text）**、**图片（Image）**（`png`、`jpeg`、`webp`、`heic`、`heif`）、**音频（Audio）**（`x-aac`、`flac`、`mp3`、`m4a`、`mpeg`、`mpga`、`mp4`、`ogg`、`pcm`、`wav`、`webm`）、**视频（Video）**（`x-flv`、`quicktime`、`mpeg`、`mpegs`、`mpg`、`mp4`、`webm`、`wmv`、`3gpp`）、**文档（Documents）**（`application/pdf`） |
| **支持端点与 SDK** | 仅限 Decisions API（`v1beta` / `v1beta1`）：`POST https://aiplatform.googleapis.com/v1beta1/projects/PROJECT_ID/locations/global/decisions` 或 `google-genai` SDK 的 `client.decisions.create(...)` |
| **不支持功能** | **不支持** `GenerateContent`、`Interactions`、`Live`、`Count Tokens`、`Chat Completions`、Thinking（思考模式）、System Instructions、Structured Output、Context Caching、RAG Engine、Tuning 或 Tools |
| **云端区域与层级** | 支持 `global`、`us`、`eu` 区域端点；提供 **Standard** 与 **Priority PayGo** |
| **计价方式** | **每百万输入 Token \$0.10**、**输出 Token \$0**（无论问题数量多寡，共享上下文在单次请求中仅计费一次；问题本身的 Token 计入输入总量） |
| **生态系集成** | OpenRouter、LangChain、Vercel（AI SDK）、LiteLLM、Pydantic AI、Pipecat、LiveKit、OpenCode |

### 调用 Decisions API（`google-genai` SDK 与 REST 示例）

通过官方 `google-genai` Python SDK，只需一次 `client.decisions.create` 调用，即可对同一份输入同时执行多种类型的判断：

```python
from google import genai

client = genai.Client()

response = client.decisions.create(
    model="gemini-decision-2",
    contents=[
        "Customer ticket: 'I was double-charged for my annual plan yesterday. Please refund invoice #8841.'",
    ],
    questions={
        "is_billing_refund": {
            "type": "noul",
            "prompt": "Is the customer requesting a billing refund?",
            "true_description": "Explicitly asks for a refund or reversal of a charge.",
            "false_description": "General inquiry, cancellation without refund, or technical support.",
        },
        "route_queue": {
            "type": "choice",
            "prompt": "Which support queue should handle this ticket?",
            "options": ["billing_refunds", "account_access", "bug_report", "general"],
        },
        "urgency_level": {
            "type": "score",
            "prompt": "Rate ticket urgency from 1 (low) to 5 (critical).",
            "levels": ["1", "2", "3", "4", "5"],
        },
    },
)
```

若部署于 Google Cloud Vertex AI / Gemini 平台并需要区域数据驻留（`global`、`us` 或 `eu`），可直接调用 `v1beta1` Decisions REST 端点：

```bash
curl -X POST \
  -H "Authorization: Bearer $(gcloud auth print-access-token)" \
  -H "Content-Type: application/json" \
  "https://aiplatform.googleapis.com/v1beta1/projects/PROJECT_ID/locations/global/decisions" \
  -d '{
    "model": "gemini-decision-2",
    "contents": [{"role": "user", "parts": [{"text": "Document text or multimodal part..."}]}],
    "questions": {
      "is_signed": {"type": "noul", "prompt": "Does this agreement contain a valid signature?"}
    }
  }'
```

---

## 5. 基准测试表现、延迟与生产环境规模

在 **Artificial Analysis Decision Index** 上，Gemini Decision 2 取得 **79 分**——较前代 Gemini Decision 1（`66` 分）大幅提升 **+13 分**，并列总榜第一（在 Artificial Analysis 页面的 34 个模型中列居 **#2 / 34**，整体中位数为 `68` 分）。该指数涵盖 **AA-Paperclip**、**EvalSafe-O*NET-AA**、**When2Call**、**AA-Omniscience-Decision v1.1**、**HLE-MultiChoice v1.1** 与 **AA-Symmetry v1.1** 等多项评测。

| 评测项目 / 指标 | Gemini Decision 2 | 对比与榜单定位 |
| :--- | :--- | :--- |
| **AA Decision Index** | **79** | 较 Gemini Decision 1（`66`）提升 +13；并列第一（AA 页面 #2 / 34，中位数 `68`） |
| **AA-Omniscience Decision** | **79** | 领先 Liquid d1.3-ultra（`66`）、Gemini Decision 1（`66`）、TypeSafe Jev 1.14（`60`）、Perplexity Decider v1.3（`59`） |
| **MMLU-Pro（纯文本）** | **82.8%** | 领先 TypeSafe Jev 1.14（`82.2%`）与 Liquid d1.3-ultra（`79.2%`） |
| **LongBench v2** | **64.0%** | 较 Gemini Decision 1（`55.5%`）提升 +8.5 个百分点 |
| **Global-MMLU-Lite（非英语）** | **89.4%** | 领先所有参与对比的决策模型 |
| **MMMU-Pro（多模态）** | **70.9%** | 较 Liquid d1.3-ultra（`61.8%`）高出 +9.1 个百分点 |
| **Video-MME（无字幕）** | **84.0%** | 较 Gemini Decision 1（`79.7%`）高出 +4.3 个百分点；其余竞品未支持评测（`—`） |
| **端到端 API 延迟** | **120–170 ms** | Google 官方博客数据；AA 单任务中位数耗时 **123 ms**（#7 / 34，整体中位数 `199 ms`，前代 Decision 1 为 `211 ms`） |
| **每百万任务成本（AA）** | **\$341** | AA 任务成本榜第 #29 / 34；官方 API 定价为输入 **\$0.10 / 1M Token**、输出 **\$0** |

### 生产级采用规模与多模态实测案例

自 2026 年 11 月 Decision 系列上线以来，Google 已在生产环境累计完成**超过 300 亿次决策评分**：

- **YouTube：** 用于大规模评估视频内容质量信号。
- **Google Shopping：** 负责评估商家报价质量与总价偏好排序。
- **批量 PDF 合同审核示例：** 在 **1 秒内**扫描 **100 份 PDF 协议**，在单次处理中精准辨识出 **97 份已签署**与 **3 份未签署**文档。
- **视频并行安全护栏示例：** 针对视频流同时执行 **10 项并行是非检查**，在 **9.7 秒内完成 2,330 次决策评分**。

---

## 6. 选型建议：何时该用 Gemini Decision 2

当你的系统核心需求是**评估、路由、审核或排序**时，**Gemini Decision 2** 是极具性价比的选择：
- 需要校准后的 `[0.0, 1.0]` 概率来动态调整精确率／召回率阈值，而非依赖脆弱的文本比对。
- 需要针对同一份长文档、图片、音频或视频执行**数十至数百项检查**——只付一次 **\$0.10 / 1M 输入 Token** 且**零输出 Token**，成本远低于重复调用生成式模型。
- 需要稳定的 **120–170 ms** 低延迟，支撑实时语音代理（如 Pipecat、LiveKit）、搜索重排（Re-ranking）或安全护栏闸门。

反之，若任务需要开放式长文写作、多步骤思维链推理（`Thinking`）、外部工具调用，或依赖 `Context Caching` 与 `RAG Engine` 的有状态管线，则仍应选用通过 `GenerateContent` 运作的标准生成式 Gemini 模型。

<p class="mfig-source-note"><span class="mfig-source-label">参考来源与原始文档</span> <a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-decision-2/" target="_blank" rel="noopener noreferrer">Introducing Gemini Decision 2 (Google Blog)</a> · <a href="https://aistudio.google.com/docs/models/gemini-decision-2" target="_blank" rel="noopener noreferrer">Gemini Decision 2 (Google AI Studio)</a> · <a href="https://aistudio.google.com/docs/decisions-api" target="_blank" rel="noopener noreferrer">Decisions API Documentation</a> · <a href="https://docs.cloud.google.com/gemini/platform/models/gemini/decision" target="_blank" rel="noopener noreferrer">Gemini Decision 2 (Google Cloud)</a> · <a href="https://docs.cloud.google.com/gemini/platform/models/capabilities/decisions" target="_blank" rel="noopener noreferrer">Decisions Capabilities Overview (Google Cloud)</a> · <a href="https://artificialanalysis.ai/decision-models/gemini-decision-2" target="_blank" rel="noopener noreferrer">Artificial Analysis: Gemini Decision 2</a></p>
