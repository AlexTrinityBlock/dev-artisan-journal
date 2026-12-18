---
title: "Gemini Helium 深度解析：1M 统一上下文、五档自适应思考、基准评测与生产级定价"
description: "深入剖析 Google DeepMind 于 2026 年 12 月 18 日发布的 Gemini Helium：1,048,576 Token 统一窗口、五级 thinking_level、95% 隐式缓存折扣、auto 视频与 288 DPI PDF 流水线、API 定价、安全评估与前沿基准测试。"
pubDate: '2026-12-18'
category: "AI"
tags: ["Gemini Helium", "Google DeepMind", "Gemini 4", "多模态 AI", "智能体编程", "LLM 基准测试", "上下文缓存", "Google AI Studio"]
keywords: ["Gemini Helium", "gemini-helium", "Gemini 4 Hydrogen", "gemini-4-neon", "gemini-4-carbon", "Google DeepMind", "Google AI Studio", "Interactions API", "1M context window", "thinking_level", "implicit caching", "SWE-sweep", "Agents Last Exam", "HLE-Diamond", "GraphWalks", "Video-MME-v2", "Frontier Safety Framework"]
featured: false
author: "Alex.Hsiao"
readTime: "15 分钟阅读"
cardImage: './cover.webp'
cardImageAlt: "Gemini Helium 深度解析文章封面，呈现 1M 统一上下文窗口、五级自适应思考与前沿基准效率"
---

2026 年 12 月 18 日，Google DeepMind 正式发布 **Gemini Helium**（模型代号 `gemini-helium`），由 Google DeepMind 高级副总裁（Senior Vice President，简称 `SVP`）兼 Google 首席人工智能（Artificial Intelligence，简称 `AI`）架构师 Koray Kavukcuoglu 对外公布。Gemini Helium 基于旗舰模型 **Gemini 4 Hydrogen**（`gemini-4-hydrogen`）架构改编，知识截止日期为 **2026 年 3 月**，专为以高吞吐量与低成本交付前沿级推理、智能体编程（Agentic Coding）与原生多模态理解而设计。

<p class="mfig-source-note"><strong>原始资料来源：</strong> <a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-helium/" target="_blank" rel="noopener noreferrer">Introducing Gemini Helium</a> · <a href="https://deepmind.google/models/model-cards/gemini-helium/" target="_blank" rel="noopener noreferrer">Gemini Helium — Google DeepMind Model Card</a> · <a href="https://aistudio.google.com/docs/models/gemini-helium" target="_blank" rel="noopener noreferrer">Gemini Helium — Google AI Studio Model Specification</a></p>

过去开发团队常被迫在“高速轻量模型”与“高能力推理模型”之间做取舍；Gemini Helium 则将 **1,048,576 Token** 统一上下文窗口、五档精细的 `thinking_level` 控制、**95% 折扣的隐式上下文缓存（Implicit Context Caching）**，以及成本优化的多模态摄入（`"auto"` 视频处理与 **每英寸 288 点（Dots Per Inch，简称 `DPI`）**文档渲染）整合于单一模型标识符之下。

<figure class="mfig-figure"><img src="/images/gemini-helium/gemini-helium-architecture-pipeline.svg" alt="Gemini Helium 架构流水线图，展示多模态输入进入 1,048,576 Token 上下文窗口、95% 折扣隐式缓存、五级思考深度与多模型协作交接" width="960" height="500" loading="eager" /><figcaption class="mfig-caption">FIG 01 // Gemini Helium 四阶段执行流水线：1M 统一多模态输入、自动隐式前缀缓存（95% 折扣）、五级自适应思考深度，以及通过 previous_interaction_id 进行的多模型状态交接。</figcaption></figure>

---

## 1. 核心架构与关键能力

Gemini Helium 可在单一 **1,048,576 Token** 输入上下文窗口中，原生处理 **文本（Text）**、**图像（Image）**、**视频（Video）**、**音频（Audio）** 与 **文档（Documents）**（包含**便携式文档格式〔Portable Document Format，简称 `PDF`〕**、Office 与 OpenDocument），并输出 **文本（Text）**。

### 1.1 上下文窗口与输出 Token 上限

- **输入上下文窗口：** 全模态统一支持 **1,048,576 Token**。
- **同步输出上限：** 在**应用程序接口（Application Programming Interface，简称 `API`）**官方规格中，默认每次请求输出上限为 **65,536 Token**（Model Card 亦记载依平台接口不同，默认同步输出最高可达 **128K**）。
- **异步超长解码：** 当启用异步模式（`background=true`）并设置 `max_output_tokens > 65536` 时，输出可共享最高 **1,048,576 Token** 上限，能在单次请求内完成超长程代码合成、全代码库重构或深度研究报告。

### 1.2 五档自适应思考深度（`thinking_level`）

Gemini Helium 为 Gemini 4 世代重新引入 `minimal` 思考等级，让工程团队能针对延迟与推理深度进行五档精准调控：

| `thinking_level` | 适用工作负载 | 效率与延迟表现 |
|---|---|---|
| `minimal` | 分类、路由分派、即时提取、语义检查 | 最低延迟；极少内部推理开销 |
| `low` | 快速验证、结构化解析、高并发分流 | Continua AI 实测达 **1.5 秒/次**（**0.975** 受试者工作特征曲线下面积（Receiver Operating Characteristic Area Under the Curve，简称 **`ROC-AUC`**）） |
| `medium` | 平衡型编程开发、文档问答、日常智能体循环 | 较同级基准降低 **20%–30% 成本** |
| `high` *（默认）* | 多步骤推理、智能体工具调用、复杂综合分析 | 较前代默认值减少 **40%+ 输出 Token** |
| `xhigh` | 最深层前沿推理、高难度**软件工程（Software Engineering，简称 `SWE`）**修复 | 复杂任务完成速度**最高提升 2 倍** |

### 1.3 仅限隐式上下文缓存（95% 折扣）

Gemini Helium 简化了提示词前缀的计费逻辑，**仅支持隐式上下文缓存（Implicit Context Caching）**：

- **自动触发阈值：** 任何 **`>= 4,096` Token** 的重复前缀（系统指令、工具结构定义、代码库目录树或参考手册）均会自动应用缓存。
- **95% 折扣：** 缓存命中（Cache Hit）享有 **95% 折扣**（标准层级由每百万输入 Token `$1.50` 降至 `$0.075`）。
- **无需显式管理：** 模型**不支持**显式的 `cachedContents` / `caches.create` 端点；只要将静态上下文置于提示词前端即可自动获得折扣。

### 1.4 多模态默认优化：`"auto"` 视频与 288 DPI PDF

为避免多模态任务消耗过多无效 Token，Gemini Helium 采用两项关键默认策略：

- **`"auto"` 视频处理：** 在同步调用**Google GenAI 软件开发工具包（Software Development Kit，简称 `SDK`）**时，视频默认采用 `"auto"` 模式——短片采用 **每秒 1 帧（Frames Per Second，简称 `FPS`）** 的静态采样，长视频则自动切换为**智能体式（Agentic）**智慧选帧，最高可节省 **88% Token**。需注意：若使用 `background=true` 异步请求，系统会回退至 `"static"` 模式，除非显式传入 `"processing": "auto"`。
- **精简 PDF 摄入：** PDF 默认仅以 **288 DPI** 的 `page_image` 视觉图层进行处理，避免重复解析文本造成 Token 浪费。若业务流程需要同时获取原始提取文本，请显式设置 `content_layers: ["page_image", "page_text"]`。

### 1.5 多模型协作配对与 API 注意事项

针对大型智能体系统，Google 建议采用双层配对架构：由 **`gemini-4-neon`** 或 **`gemini-4-carbon`** 担任高阶架构规划与根因调试，再通过 Interactions API 的 `previous_interaction_id` 将状态化上下文交棒给 **`gemini-helium`** 并行执行子智能体任务与代码编辑。

迁移前请留意以下 API 限制：
- **不支持音频或图像生成：** 输出仅限 **Text**；亦不支持 **Live API** 实时双向流式传输。
- **采样参数限制：** 在 Interactions API 传入 `top_k` 会直接返回 **400 错误**；合理范围内的 `temperature` 与 `top_p` 参数会被服务器端**忽略**。

---

## 2. 官方基准评测与前沿模型对比

在通用能力、智能体编程、知识工作、多模态理解与 1M 长上下文检索等 11 项官方基准测试中，Gemini Helium 在其中 10 项全面领先 **Gemini Hydrogen**、**GPT-6.1 Terra** 与 **Claude Sonnet 5.5**。

<figure class="mfig-figure"><img src="/images/gemini-helium/gemini-helium-evals-table.avif" alt="Google DeepMind 官方评测总表，比较 Gemini Helium、Gemini Hydrogen、GPT-6.1 Terra 与 Claude Sonnet 5.5 在通用能力、智能体编程、知识工作、多模态理解、长上下文与科学推理的表现" width="1200" height="664" loading="lazy" /><figcaption class="mfig-caption">FIG 02 // Google DeepMind 官方 11 项基准评测总表。来源：Google DeepMind Gemini Helium 官方公告与评估报告。</figcaption></figure>

| 类别 | 基准与指标 | Gemini Helium | Gemini Hydrogen | GPT-6.1 Terra | Claude Sonnet 5.5 |
|---|---|---|---|---|---|
| **通用能力** | **Artificial Analysis（`AA`）Index v5.1** | **55** | 50 | 47 | 52 |
| **智能体编程** | **SWE-sweep**（`mini-SWE`） | **9.1%** | 5.3% | 6.2% | 6.1% |
| **智能体编程** | **SWE-sweep**（**Antigravity 命令行界面〔Command-Line Interface，简称 `CLI`〕**） | **18.9%** | 13.5% | — | — |
| **智能体编程** | **Terminal-Bench 4.1** *（作弊校正后）* | 60.0% | 59.7% | 53.3% | **63.9%** |
| **知识工作** | **Agents' Last Exam（`ALE`）v1.1**（`ALE Claw`） | **74.3%** | 67.3% | 65.0% | 68.8% |
| **知识工作** | **AutomationBench v1.5**（`Pass^5`） | **52.0%** | 44.0% | 24.0% | 35.0% |
| **多模态理解** | **Multimodal Knowledge Assessment（`MKA`）**（`Climb WSR`） | **53.8%** | 53.4% | 43.8% | 52.0% |
| **多模态理解** | **Video Multimodal Evaluation v2（`Video-MME-v2`）** *（群组分数）* | **64.6%** | 64.1% | 56.7% | 49.0% |
| **长上下文** | **GraphWalks**（`256k–1M`，**广度优先搜索〔Breadth-First Search，简称 `BFS`〕 `F1`**） | **86.8%** | 58.5% | 76.0% | 77.9% |
| **科学与推理** | **Terminal-Bench Science** *（原生测试框架）* | **61.0%** | 52.9% | 58.3% | 59.9% |
| **科学与推理** | **Humanity's Last Exam Diamond（`HLE-Diamond`）** | **64.7%** | 58.8% | 47.3% | 53.3% |

*指标说明：* **`Pass^5`** 代表智能体在连续 5 次独立尝试中均须通过的稳定率；**`WSR`（Weighted Success Rate，加权成功率）** 用于衡量 `MKA` 多模态任务的加权完成度；**`BFS F1`** 则是评估模型在 256K–1M 超长上下文中执行广度优先搜索图遍历的精确率与召回率调和平均数（`F1` 分数）——Helium 在此项较 Hydrogen 跃升 **+28.3 个百分点（percentage points，简称 `pp`）**（**86.8%** 对比 **58.5%**）。

<figure class="mfig-figure"><img src="/images/gemini-helium/gemini-helium-benchmark-comparison.svg" alt="单色分组横条图，比较 Gemini Helium、Gemini Hydrogen、Claude Sonnet 5.5 与 GPT-6.1 Terra 在七项核心基准上的表现" width="960" height="540" loading="lazy" /><figcaption class="mfig-caption">FIG 03 // 七项核心基准可视化对比（0–100 尺度）：Gemini Helium 在 AA Index v5.1、Agents' Last Exam v1.1、AutomationBench v1.5、GraphWalks 256k–1M、HLE-Diamond 与 Video-MME-v2 均居首位。</figcaption></figure>

---

## 3. 成本效率、智能体纪律与 Arena 遥测数据

在生产环境的智能体循环中，Token 冗余度与执行时间直接决定单位经济效益。

### 3.1 各思考等级的得分与单次任务成本曲线

<figure class="mfig-figure"><img src="/images/gemini-helium/gemini-helium-swe-sweep-cost.avif" alt="SWE-sweep 得分对比单次任务成本曲线图，呈现 Gemini Helium 从 minimal 到 xhigh 五个思考等级相较 Gemini Hydrogen、GPT-6.1 Terra 与 Claude Sonnet 5.5 的性价比优势" width="1075" height="605" loading="lazy" /><figcaption class="mfig-caption">FIG 04 // SWE-sweep 得分与单次任务成本（$）曲线：Gemini Helium 从 minimal 到 xhigh 的帕累托前沿（Pareto frontier）以极低成本大幅领先竞品。来源：Google DeepMind。</figcaption></figure>

<figure class="mfig-figure"><img src="/images/gemini-helium/gemini-helium-agents-last-exam-cost.avif" alt="Agents' Last Exam v1.1 得分对比单次任务成本曲线图，呈现 Gemini Helium 各思考等级对比竞品的成本优势" width="1075" height="605" loading="lazy" /><figcaption class="mfig-caption">FIG 05 // Agents' Last Exam v1.1 得分与单次任务成本（$）曲线：Gemini Helium 在 xhigh 达到 74.3% 高分，同时远低于竞品 $4–$14+ 的单任务花费。来源：Google DeepMind。</figcaption></figure>

### 3.2 编程纪律、Arena 排行榜与性能基准

除了核心基准测试外，Google DeepMind 亦披露了真实编程与网页智能体框架下的行为改善数据：

- **Token 与延迟优化：** `high` 模式减少 **40%+ 输出 Token**；`medium` 模式降低 **20%–30% 成本**；`xhigh` 模式执行速度**最高快 2 倍**。
- **开发者编程纪律：** 开发者取消或回滚操作减少 **40%**、重复读取文件减少 **54%**、未经请求的多余动作减少 **>50%**、虚构陈述减少**将近 50%**。
- **Code Arena（WebDev）：** **1,755** 对比 **1,699**（前代基准）。
- **Agent Arena Index：** **1,284** 对比 **1,265**，中位数耗时减少 **43%**、中位数成本降低 **17%**，平均单次任务花费从 **$2.42** 降至 **$1.25**。
- **TrustyWebBench v1.8：** **7.5%** 对比 **1.5%**。
- **Brasswork Bastion：** 耗时 **-36.1%**、输入 Token **-56.7%**。
- **Parking Bench：** 耗时 **-15.9%**、总 Token **-30.2%**。

---

## 4. 生产环境案例与平台上线情况

多家企业的早期生产部署已验证 Gemini Helium 在语义验证、尽职调查与多模态视频流水线的实战价值：

<figure class="mfig-figure"><img src="/images/gemini-helium/gemini-helium-continua-testimonial.avif" alt="Continua AI 客户实证数据：在超过 1,400 个真实软件验证与代码审查案例中，达到 0.975 ROC-AUC 与每次调用 1.5 秒" width="1075" height="605" loading="lazy" /><figcaption class="mfig-caption">FIG 06 // Continua AI 生产级评测：以 low 思考模式在 1,400+ 个代码审查案例中达到 0.975 ROC-AUC 与 1.5 秒/次延迟。来源：Google DeepMind。</figcaption></figure>

<figure class="mfig-figure"><img src="/images/gemini-helium/gemini-helium-box-testimonial.avif" alt="Box 客户实证数据：Gemini Helium 善于捕捉容易遗漏的细节，并较 Gemini Hydrogen 快 33% 完成任务，造福法务、公共部门与生命科学企业" width="1075" height="605" loading="lazy" /><figcaption class="mfig-caption">FIG 07 // Box 企业评估：在高精确度尽职调查报告任务中，完成速度较 Gemini Hydrogen 快 33%。来源：Google DeepMind。</figcaption></figure>

<figure class="mfig-figure"><img src="/images/gemini-helium/gemini-helium-zingroll-testimonial.avif" alt="Zingroll 客户实证数据：在视频理解基准测试中，Gemini Helium 交付 8 倍洁净通过率与超过 80% 更丰富的镜头、运镜与动作时序描述" width="1075" height="605" loading="lazy" /><figcaption class="mfig-caption">FIG 08 // Zingroll 多模态视频流水线：洁净通过率提升 8 倍，镜头、运镜与动作时序信息丰富度提升超过 80%。来源：Google DeepMind。</figcaption></figure>

### 平台支持与可用性

Gemini Helium 已同步部署于 Google 开发者与终端产品生态：
- **开发者与智能体平台：** **Gemini API**、**Google AI Studio** 与 **Google Antigravity**。
- **消费端与企业服务：** **Gemini 应用**（担任 Gemini 智能体默认模型）、**Google 搜索 AI 模式（AI Mode）**（Pro / Ultra 方案），以及 **Google Workspace**。

---

## 5. API 定价与 Grounding 配额

以下所有 API 价格均以 **每 1,000,000 Token（美元〔United States Dollars，简称 `USD`〕）** 计算：

| 服务层级 | 输入（文本 / 图像 / 视频 / 音频） | 输出（文本 + 思考） | 上下文缓存（命中） | 备注 |
|---|---|---|---|---|
| **Standard（标准）** | **$1.50** | **$7.50** | **$0.075** *（95% 折扣）* | 提供免费层级（Free Tier） |
| **Batch（批处理）** | **$0.75** | **$3.75** | **$0.0375** *（95% 折扣）* | 24 小时异步服务级别协议（Service-Level Agreement，简称 `SLA`） |
| **Flex（弹性）** | **$0.75** | **$3.75** | **$0.0375** *（95% 折扣）* | 成本优化弹性算力 |
| **Priority（优先）** | **$2.70** | **$13.50** | **$0.135** *（95% 折扣）* | 提供免费层级；保证低延迟算力 |

- **Google 搜索 / 地图接地（Grounding with Google Search / Maps）：** 每月前 **5,000 次请求免费**，之后每 **1,000 次请求 $14**（每日上限 **1,500 次请求**）。

---

## 6. 安全性、信息安全防御与前沿对齐评估

根据 Gemini Helium Model Card 披露，模型在安全防线与智能体对齐（Alignment）指标上均较前代与同级竞品显著进步：

- **Image-to-Text 安全性与语气（对比 Gemini 3.8 Flash）：** 安全性 **+3.50 pp**、语气异常 **-2.00 pp**、无端拒绝（Unjustified Refusals）**-6.00 pp**。
- **Gray Swan 生物安全红队演练：** 成功攻击率降低约 **3 倍**，正常请求误拒率从 **6.3%** 降至 **3.9%**。
- **Gray Swan 间接提示词注入 2.0（Indirect Prompt Injection 2.0）：** 攻击成功率仅 **1.3%**，优于 **Gemini Hydrogen（3.7%）** 及其他前沿同级模型（**3.1%–9.0%**）。
- **对齐与诚实度：** 在不可能满足的限制条件下尝试绕过规范的频率减半；代码捷径作弊率从 **3.2%** 降至 **1.2%**；多步骤智能体执行出现未对齐行为的概率低于 **千分之一（<1 in 1,000）**。
- **前沿安全框架（Frontier Safety Framework，简称 `FSF`）：** 相较于 **Gemini Argon**，其能力增幅仍低于**最小能力变化（Minimal Capability Change，简称 `MCC`）**阈值；不过报告指出仍无法完全排除触及**生物（Biological）**与**网络安全（Cybersecurity）**之**关键能力等级（Critical Capability Level，简称 `CCL`）**的可能，因此持续受 FSF 缓解机制管控。

---

## 7. 实战 SDK 与 Interactions API 示例

以下为使用 Google GenAI SDK（`google-genai`）的 **Python** 实战示例，涵盖 `thinking_level` 设置、通过 `previous_interaction_id` 进行多模型状态交棒、`background=true` 1M 解码、`"auto"` 视频处理与 `content_layers` PDF 控制。

### 7.1 自适应思考与多模型状态交棒

```python
from google import genai
from google.genai import types

client = genai.Client()

# 步骤 1：使用 gemini-4-neon（或 gemini-4-carbon）进行高阶规划
plan = client.interactions.create(
    model="gemini-4-neon",
    input="设计将认证中间件迁移至 Ed25519 的步骤计划。",
)

# 步骤 2：通过 previous_interaction_id 将状态交给 gemini-helium 快速实现
impl = client.interactions.create(
    model="gemini-helium",
    previous_interaction_id=plan.id,
    input="请在 src/auth/middleware.ts 实现步骤 1 与步骤 2。",
    config=types.GenerateContentConfig(
        thinking_config=types.ThinkingConfig(thinking_level="high")
    ),
)
print(impl.outputs[-1].text)
```

### 7.2 异步 1M Token 解码（`background=true`）与 `"auto"` 视频

```python
from google import genai
from google.genai import types

client = genai.Client()

# 当 background=true 时必须显式传入 "processing": "auto"，
# 否则后台任务会回退至默认的 "static" 视频采样。
job = client.interactions.create(
    model="gemini-helium",
    background=True,
    input=[
        {
            "type": "video",
            "uri": "gs://my-bucket/incident-recording.mp4",
            "processing": "auto",
        },
        {
            "type": "text",
            "text": "产出完整的 UI 异常回归与控制台错误时间轴。",
        },
    ],
    config=types.GenerateContentConfig(
        max_output_tokens=131072,  # 超过 65,536 即解锁共享 1,048,576 Token 解码
        thinking_config=types.ThinkingConfig(thinking_level="xhigh"),
    ),
)
```

### 7.3 显式指定 `content_layers` 的 PDF 摄入

```python
from google import genai
from google.genai import types

client = genai.Client()

# PDF 默认仅以 288 DPI page_image 视觉图层处理；
# 若需精确文本比对，可搭配 content_layers=["page_image", "page_text"]。
response = client.models.generate_content(
    model="gemini-helium",
    contents=[
        types.Part.from_uri(
            file_uri="gs://my-bucket/contract.pdf",
            mime_type="application/pdf",
        ),
        "请以 JSON 格式逐字提取所有赔偿条款。",
    ],
    config=types.GenerateContentConfig(
        thinking_config=types.ThinkingConfig(thinking_level="medium"),
        media_resolution="media_resolution_high",
    ),
)
print(response.text)
```

*（注：模型输出格式为 Text，可从返回文本中解析结构化的 **JavaScript 对象表示法〔JavaScript Object Notation，简称 `JSON`〕**，或于 `GenerateContentConfig` 配置结构化输出 Schema；另 **用户界面〔User Interface，简称 `UI`〕** 屏幕录屏解析亦适用上述 `"auto"` 视频流水线。）*

---

<p class="mfig-source-note"><strong>完整官方原始资料来源：</strong> <a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-helium/" target="_blank" rel="noopener noreferrer">Introducing Gemini Helium</a> · <a href="https://aistudio.google.com/docs/whats-new-gemini-helium" target="_blank" rel="noopener noreferrer">What's new in Gemini Helium</a> · <a href="https://aistudio.google.com/docs/models/gemini-helium" target="_blank" rel="noopener noreferrer">Gemini Helium — Google AI Studio Model Specification</a> · <a href="https://deepmind.google/models/model-cards/gemini-helium/" target="_blank" rel="noopener noreferrer">Gemini Helium — Google DeepMind Model Card</a> · <a href="https://storage.googleapis.com/deepmind-media/Model-Cards/Gemini-Helium-Model-Card.pdf" target="_blank" rel="noopener noreferrer">Gemini-Helium-Model-Card.pdf</a> · <a href="https://storage.googleapis.com/deepmind-media/gemini/gemini_helium_model_evaluation.pdf" target="_blank" rel="noopener noreferrer">Gemini Helium Model evaluation: Approach, methodology &amp; results</a> · <a href="https://aistudio.google.com/docs/choosing-a-model" target="_blank" rel="noopener noreferrer">Choosing a model</a></p>
