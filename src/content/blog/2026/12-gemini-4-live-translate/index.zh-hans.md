---
title: "Gemini 4 Live 与 Gemini 4 Live Translate 深度解析：0.39 秒极速语音、主动式视觉与 70+ 语言实时翻译"
description: "全面解析 Google 于 2026 年 12 月 2 日发布的 Gemini 4 Live 与 Gemini 4 Live Translate：首音延迟降至 0.39 秒、可调式思考层级将 Tau Voice v2 推升至 79.6%、主动式视觉（Proactive Video）、2,000+ 语音库、2 秒内启动的 70+ 语言实时翻译，以及 Search Live、Antigravity 语音模式与智能眼镜整合（含全套 13 张压缩 AVIF 官方图表）。"
pubDate: 2026-12-02T23:41:03+01:00
category: "AI"
tags: ["Gemini", "Google DeepMind", "实时语音", "实时翻译", "多模态 AI", "语音智能体"]
keywords: ["Gemini 4 Live", "Gemini 4 Live Translate", "Google DeepMind", "实时语音 AI", "多模态 AI", "实时语音翻译", "Proactive Video", "语音智能体", "AI 工程师", "多模态工程"]
featured: false
author: "Alex.Hsiao"
readTime: "10 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "Introducing Gemini 4 Live and Gemini 4 Live Translate 官方封面主视觉"
---

# Gemini 4 Live 与 Gemini 4 Live Translate 深度解析：0.39 秒极速语音、主动式视觉与 70+ 语言实时翻译

2026 年 12 月 2 日，Bo Li 与 Evan Crew 代表 Google Gemini Audio Team 正式发布 **Gemini 4 Live** 与 **Gemini 4 Live Translate** 两款新一代实时原生语音与多模态模型。本次更新围绕“自然交互节奏”与“跨语言零障碍沟通”两大核心展开：Gemini 4 Live 将首音延迟（Time to First Audio，TTFA）压缩至 **0.39 秒**，引入支持即时口头确认的**可调式思考层级**、**主动式视觉（Proactive Video）**以及包含 **2,000+ 预设语音**的定制体系；而 Gemini 4 Live Translate 则通过端到端直接语音到语音（Direct S2S）架构，将 **70+ 种语言**的翻译启动延迟（Start Offset）控制在 **2 秒以内**，并全面落地至 Search Live、Google Antigravity 语音模式与智能眼镜产品线。

<p class="mfig-source-note"><span class="mfig-source-label">原文出处</span> <a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-4-live-gemini-4-live-translate/" target="_blank" rel="noopener noreferrer">Introducing Gemini 4 Live and Gemini 4 Live Translate</a> — 2026 年 12 月 2 日由 Bo Li 与 Evan Crew（Gemini Audio Team）发表于 Google 官方博客。</p>

<section class="mfig-lead">
  <div class="mfig-lead-head">
    <span class="card-tag">GEMINI 4 AUDIO // 2026-12-02</span>
    <p class="mfig-lead-kicker">0.39s 首音延迟 · 79.6% Tau Voice v2 · 70+ 语言实时翻译</p>
    <h3 class="mfig-lead-title">从被动应答走向亚秒级同步、主动观察与端到端跨语言对话。</h3>
    <p class="mfig-lead-sub">Gemini 4 Live 将实时语音推入 0.39 秒亚秒级响应区间，并通过可调式思考与主动式视觉重构语音智能体体验；Gemini 4 Live Translate 则以不到 2 秒的启动延迟打通 70+ 语言壁垒。</p>
  </div>
  <div class="mfig-lead-grid">
    <div class="mfig-card">
      <div class="mfig-tag">01 / 极速语音与推理</div>
      <h4>0.39 秒 TTFA 与 79.6% 准确率</h4>
      <p>相较 Gemini 3.8 Live 超过 1.0 秒的首音延迟提速逾 3 倍；高思考层级在 Tau Voice v2 达到 79.6%，并在推理期间先输出口头确认。</p>
      <div class="mfig-meta">LOW / MEDIUM / HIGH THINKING</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-tag">02 / 主动视觉与语音库</div>
      <h4>2,000+ 语音与 Proactive Video</h4>
      <p>支持单次音频采样克隆 Tier 3 自定义语音、本地口音适配，以及在关键时刻主动开口提示的主动式视觉流理解能力。</p>
      <div class="mfig-meta">OMNIINTERACT · PROACTIVE VIDEO QA</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-tag">03 / 端到端实时翻译</div>
      <h4>70+ 语言 2 秒内启动翻译</h4>
      <p>覆盖 1,500 组片段与 12 个语言对评测，突破英语中心限制，保留说话人音色（WavLM）与自动回声处理，并内置 SynthID 水印。</p>
      <div class="mfig-meta">DIRECT S2S · FLORAS · ACL 60/60</div>
    </div>
  </div>
</section>

## 端到端实时音频管线架构与交互式模拟器

传统的级联式语音系统通常依赖 `ASR（语音识别） -> LLM（文本推理） -> TTS（语音合成）` 三段式接力，不仅容易丢失语气、停顿与说话人音色，还会在每一跳积累数百毫秒的缓冲延迟。Gemini 4 Live 与 Gemini 4 Live Translate 采用原生的实时流式多模态架构，在同一条双向音频与视频流内完成声学理解、并行工具调用、可调深度推理与原生音频合成。

<figure class="mfig-fig">
  <img src="/images/gemini-4-live-translate/live-pipeline-architecture.svg" alt="Gemini 4 Live 与 Gemini 4 Live Translate 端到端实时流式管线架构图" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">图 1 · Gemini 4 Live 与 Live Translate 实时音频流架构概览</span>
    <span class="mfig-fig-sub">对比双向多模态对话管线（可调式思考、并行工具执行、主动式视觉与 2,000+ 语音渲染）与端到端直接语音到语音（Direct S2S）翻译路径。</span>
    <span class="mfig-fig-src">架构整理：基于 Google Gemini Audio Team 官方技术说明绘制</span>
  </figcaption>
</figure>

你可以通过下方的交互式管线模拟器，切换 **Gemini 4 Live** 的三档思考层级（Low / Medium / High）以及 **Gemini 4 Live Translate** 的不同语序语言对，直观观察首音延迟（TTFA）、翻译启动偏移（Start Offset）以及各阶段流式轨迹的变化：

<div class="g4l-demo" data-g4l-demo data-lang="zh-hans"></div>
<script src="/js/gemini-4-live-demo.js" defer></script>

## Gemini 4 Live：亚秒级语音延迟与可调式思考

在人类日常对话中，轮替停顿通常只有几百毫秒。Gemini 4 Live 将 **Time to First Audio（TTFA，首音延迟）** 压低至 **0.39 秒**，相比前代 Gemini 3.8 Live 超过 **1.0 秒** 的延迟水平，响应速度提升逾 **3 倍**。这意味着用户在打断模型、追问细节或快速确认指令时，几乎感受不到传统语音助手常见的“思考卡顿”。

<figure class="mfig-fig">
  <img src="/images/gemini-4-live-translate/benchmark-ttfa.avif" alt="Gemini 4 Live 与 Gemini 3.8 Live 首音延迟（TTFA）对比图表：0.39 秒对比超过 1.0 秒" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">图 2 · 首音延迟（Time to First Audio）基准对比</span>
    <span class="mfig-fig-sub">Gemini 4 Live 在低延迟配置下实现 0.39 秒首音输出，较 Gemini 3.8 Live（>1.0 秒）提速超过 3 倍。</span>
    <span class="mfig-fig-src">来源：Google DeepMind / Gemini Audio Team 官方评测图表</span>
  </figcaption>
</figure>

速度提升并未以牺牲复杂推理能力为代价。Gemini 4 Live 引入了**可调式思考层级（Adjustable Thinking Level）**，允许开发者在 **Low、Medium、High** 三档之间按场景权衡延迟与推理深度：

- **即刻口头确认（Immediate Verbal Acknowledgment）**：当任务需要调用外部工具或执行多步推理时，模型会先流式输出自然简短的口头确认（例如“好的，我帮您查一下”），同时在后台并行执行工具调用与深度规划，彻底消除沉默等待。
- **动态算力分配**：闲聊与简单问答可保持在 Low 档位以锁定 0.39 秒极速响应；涉及多条件预订、代码排查或复杂规则校验时，则可切换至 Medium 或 High 档位换取更高成功率。

<figure class="mfig-fig">
  <img src="/images/gemini-4-live-translate/benchmark-reasoning-speed.avif" alt="Gemini 4 Live 可调式思考层级在推理深度与响应速度之间的权衡表现" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">图 3 · 可调式思考层级：推理能力与响应速度的协同</span>
    <span class="mfig-fig-sub">结合并行工具执行与即刻口头确认机制，模型可在保持流畅对话节奏的同时完成深度后台推理。</span>
    <span class="mfig-fig-src">来源：Google DeepMind / Gemini Audio Team 官方评测图表</span>
  </figcaption>
</figure>

在面向语音智能体复杂工具调用与多轮决策的 **Tau Voice v2** 基准测试中，Gemini 4 Live 开启 High 思考层级后取得了 **79.6%** 的准确率，大幅领先 Gemini 3.8 Live 的 **65.1%**（提升 **14.5 个百分点**），证明原生流式音频模型已具备承接高可靠性生产级智能体的能力。

<figure class="mfig-fig">
  <img src="/images/gemini-4-live-translate/benchmark-tau-voice-v2.avif" alt="Tau Voice v2 基准测试对比：Gemini 4 Live 达到 79.6%，Gemini 3.8 Live 为 65.1%" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">图 4 · Tau Voice v2 语音智能体基准测试结果</span>
    <span class="mfig-fig-sub">Gemini 4 Live 以 79.6% 的成绩显著超越 Gemini 3.8 Live 的 65.1%，展现复杂多轮工具调用场景下的稳定性跃升。</span>
    <span class="mfig-fig-src">来源：Google DeepMind / Gemini Audio Team 官方评测图表</span>
  </figcaption>
</figure>

## 2,000+ 预设语音库、自定义语音复制与本地口音

为了让语音智能体在不同品牌、地区与语境中拥有更贴近真人的听感，Gemini 4 Live 在语音表达与声音定制层面进行了全面扩容：

- **2,000+ 预设语音库**：涵盖超过 2,000 种不同音色、年龄层、语调风格与情绪表现的预设声音，开发者可在 Google AI Studio 与 Live API 中直接按场景选用。
- **自定义语音复制（Tier 3）**：针对企业专属客服、有声内容或品牌 IP 场景，模型支持通过单次参考音频采样快速克隆特定音色（需配合权限与安全审核）。
- **本地口音与区域化表达**：针对全球不同地区用户的习惯口音进行了专项优化，既能准确听懂多样化的地方口音输入，也能输出自然地道的本地化语音。

<figure class="mfig-fig">
  <img src="/images/gemini-4-live-translate/demo-ai-studio-voices.avif" alt="Google AI Studio 中的 Gemini 4 Live 2,000+ 预设语音库与自定义语音配置界面" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">图 5 · Google AI Studio 语音库与声音定制工作流</span>
    <span class="mfig-fig-sub">开发者可直接试听并筛选超过 2,000 种预设语音，或基于参考音频配置符合安全规范的自定义语音。</span>
    <span class="mfig-fig-src">来源：Google 官方发布演示截图</span>
  </figcaption>
</figure>

## 主动式视觉（Proactive Video）与无障碍应用

过去的多模态语音模型大多处于“一问一答”的被动状态——只有当用户明确提问时，模型才会去看一眼当前画面。Gemini 4 Live 新增的 **Proactive Video（主动式视觉）** 改变了这一交互范式：模型会持续理解实时视频流中的环境变化、动作进度与潜在风险，并在**最恰当的时机主动开口**提供提醒或下一步指引，而不会在无关画面上频繁打断用户。

Google 在发布中重点展示了与 **Aira**（面向盲人与低视力人群的远程协助平台）的合作案例：借助 Proactive Video，视障用户在行走、做饭或寻找物品时，无需每走几步就主动发问，模型会在前方出现障碍物、路牌接近或操作需要调整时及时给出语音提示。

<figure class="mfig-fig">
  <img src="/images/gemini-4-live-translate/demo-aira-proactive-video.avif" alt="Aira 无障碍应用结合 Gemini 4 Live 主动式视觉为视障用户提供实时环境提示" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">图 6 · 主动式视觉在 Aira 无障碍辅助场景中的实际应用</span>
    <span class="mfig-fig-sub">模型持续跟踪实时摄像头画面，在关键节点主动发出清晰简短的语音提醒，减轻视障用户的提问负担。</span>
    <span class="mfig-fig-src">来源：Google × Aira 官方合作演示</span>
  </figcaption>
</figure>

在学术与工业评测维度，Google 公布了 **OmniInteract**（[arXiv:2605.26485](https://arxiv.org/abs/2605.26485)）与 **ProactiveVideoQA**（[arXiv:2507.09313](https://arxiv.org/abs/2507.09313)）两项核心基准的表现。这两项基准分别评估模型在全双工音视频交互中的时机把握能力，以及“该说时才说、不该说时保持静默”的主动问答精准度。

<figure class="mfig-fig">
  <img src="/images/gemini-4-live-translate/benchmark-omniinteract.avif" alt="OmniInteract 全双工音视频交互基准测试对比结果" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">图 7 · OmniInteract 全双工音视频交互基准表现</span>
    <span class="mfig-fig-sub">评估模型在连续音频与视频流环境下对交互时机、打断与多模态上下文的综合处理能力。</span>
    <span class="mfig-fig-src">来源：Google DeepMind 官方基准评测（参考 OmniInteract, arXiv:2605.26485）</span>
  </figcaption>
</figure>

<figure class="mfig-fig">
  <img src="/images/gemini-4-live-translate/benchmark-proactive-video-qa.avif" alt="ProactiveVideoQA 主动式视频问答基准测试结果" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">图 8 · ProactiveVideoQA 主动式视觉问答基准表现</span>
    <span class="mfig-fig-sub">验证模型在长时视频流中识别关键事件触发点并避免冗余打扰的准确率。</span>
    <span class="mfig-fig-src">来源：Google DeepMind 官方基准评测（参考 ProactiveVideoQA, arXiv:2507.09313）</span>
  </figcaption>
</figure>

## Gemini 4 Live Translate：70+ 语言、2 秒内启动实时语音翻译

同日登场的 **Gemini 4 Live Translate** 专为跨语言实时同传场景打造。与传统先转写文本再翻译、最后重新合成语音的级联管线不同，它采用 **Direct Speech-to-Speech（Direct S2S）** 架构，直接将源语言语音流映射为目标语言语音流：

- **70+ 种语言广泛覆盖**：不仅覆盖主流欧洲与东亚语言，还大幅强化了非英语语言对之间的互译质量，减少对“英语作为中间枢纽”的依赖。
- **音色保留与自动回声处理**：借助 **WavLM** 说话人特征保持能力，译后语音能够保留原说话人的音色与语速质感；同时内置**自动回声消除与防自激处理**，避免设备外放译音被麦克风拾取后引发循环翻译。

<figure class="mfig-fig">
  <img src="/images/gemini-4-live-translate/benchmark-translate-overview.avif" alt="Gemini 4 Live Translate 支持 70+ 语言的整体翻译质量与多基准评测总览" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">图 9 · Gemini 4 Live Translate 多语言翻译综合评测总览</span>
    <span class="mfig-fig-sub">基于 1,500 组语音片段与 12 个核心语言对，覆盖 FLORAS、ACL 60/60 与 MCIF 等同声传译权威基准。</span>
    <span class="mfig-fig-src">来源：Google DeepMind / Gemini Audio Team 官方评测图表</span>
  </figcaption>
</figure>

在实时翻译体验中，**Start Offset（翻译启动偏移）** 决定了听众需要等待多久才能听到第一句译文。Gemini 4 Live Translate 将启动偏移从上一代超过 **3.0 秒** 压缩至 **2.0 秒以内**。即便面对语序差异巨大的语言对——例如从主谓宾（SVO）结构的英语翻译为通常需要句尾动词重排的印地语或日语（SOV）——模型也能在保证语义准确的前提下迅速起译。

<figure class="mfig-fig">
  <img src="/images/gemini-4-live-translate/benchmark-translate-start-offset.avif" alt="Gemini 4 Live Translate 翻译启动偏移（Start Offset）对比：从超过 3.0 秒降至 2.0 秒以内" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">图 10 · 翻译启动偏移（Start Offset）延迟对比</span>
    <span class="mfig-fig-sub">端到端直接语音翻译将起译等待时间从前代 >3.0 秒压低至 <2.0 秒，显著提升双向对话自然度。</span>
    <span class="mfig-fig-src">来源：Google DeepMind / Gemini Audio Team 官方评测图表</span>
  </figcaption>
</figure>

为了更精确地衡量连续口语流中的同步滞后，Google 团队还报告了 **S2S YAAL（Speech-to-Speech Yearning/Average Lagging）** 指标，并结合 **MCIF**（[arXiv:2507.19634](https://arxiv.org/abs/2507.19634)）、**ACL 60/60**（[IWSLT 2023](https://aclanthology.org/2023.iwslt-1.2/)）以及长语音跨语言基准 **FLORAS**（[IEEE SLT 2024](https://doi.org/10.1109/SLT61566.2024.10832167)）验证了低延迟与高保真语义之间的平衡。

<figure class="mfig-fig">
  <img src="/images/gemini-4-live-translate/benchmark-translate-yaal.avif" alt="Gemini 4 Live Translate S2S YAAL 同步滞后延迟与翻译质量权衡曲线" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">图 11 · S2S YAAL 同步滞后与翻译保真度评估</span>
    <span class="mfig-fig-sub">在多语言长对话与复杂句式重排下，直接语音到语音管线展现出更低的平均滞后时间（YAAL）。</span>
    <span class="mfig-fig-src">来源：Google DeepMind / Gemini Audio Team 官方评测图表</span>
  </figcaption>
</figure>

## 产品整合：Search Live、Google Antigravity、智能眼镜与企业生态

Gemini 4 Live 与 Gemini 4 Live Translate 并非停留在实验室的基准分数，而是同步推进至 Google 核心消费级与开发者产品矩阵：

1. **Search Live**：Google 搜索的实时多模态语音体验已接入 Gemini 4 Live，用户在面对复杂商品比对、故障排查或户外实景识别时，可通过连续语音与镜头流获得亚秒级追问反馈。
2. **Google Antigravity 语音模式**：在面向开发者的智能体编程与工作台平台 [Google Antigravity](https://antigravity.google/) 中，全新语音模式允许工程师直接通过自然口语下达代码重构、终端排查与架构讨论指令，并借助可调式思考层级在后台调度多工具并行执行。
3. **智能眼镜（Intelligent Eyewear）实时翻译**：结合 Google 新一代智能眼镜硬件，佩戴者在海外出行或跨国会议中可将对方语音实时转译为近耳低延迟音频，同时保持视线交流。
4. **企业级与开发者生态**：除 Google AI Studio 与 Gemini Live API 外，企业客户还可通过 Vertex AI 生态将 2,000+ 语音库、自定义音色与 70+ 语言实时翻译集成至客服中心、远程医疗与无障碍服务。

<figure class="mfig-fig">
  <img src="/images/gemini-4-live-translate/demo-search-live.avif" alt="Search Live 接入 Gemini 4 Live 提供实时多模态搜索对话体验" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">图 12 · Search Live 实时多模态语音搜索</span>
    <span class="mfig-fig-sub">借助亚秒级首音响应与持续视频理解，用户可在真实场景中与 Google 搜索进行自然连续的多轮对话。</span>
    <span class="mfig-fig-src">来源：Google Search Live 官方演示</span>
  </figcaption>
</figure>

<figure class="mfig-fig">
  <img src="/images/gemini-4-live-translate/demo-antigravity-voice.avif" alt="Google Antigravity 集成 Gemini 4 Live 语音模式协助开发者编程与任务编排" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">图 13 · Google Antigravity 语音交互模式</span>
    <span class="mfig-fig-sub">开发者可通过低延迟语音指令驱动代码修改、命令执行与智能体协作，同时利用口头确认机制保持交互连贯性。</span>
    <span class="mfig-fig-src">来源：Google Antigravity 官方演示</span>
  </figcaption>
</figure>

<figure class="mfig-fig">
  <img src="/images/gemini-4-live-translate/demo-eyewear-translate.avif" alt="Google 智能眼镜搭载 Gemini 4 Live Translate 进行面对面跨语言实时翻译" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">图 14 · Google 智能眼镜实时语音翻译场景</span>
    <span class="mfig-fig-sub">在不到 2 秒的启动延迟与自动回声处理支持下，佩戴者无需低头看屏幕即可完成面对面跨语言沟通。</span>
    <span class="mfig-fig-src">来源：Google Intelligent Eyewear 官方演示</span>
  </figcaption>
</figure>

## 安全机制、SynthID 水印与开放时间表总览

随着 2,000+ 语音库与单次采样自定义语音克隆能力的开放，语音伪造与身份冒用风险也成为安全评估的重中之重。Google 在发布中明确了三层防线：

- **全量 SynthID 音频水印**：所有由 Gemini 4 Live 与 Gemini 4 Live Translate 生成的合成音频均默认嵌入不可听见的 [SynthID](https://deepmind.google/science/synthid/) 数字水印，即使经过剪辑、降噪或格式重编码仍可被检测识别。
- **分级语音权限管控（Tier 3）**：自定义语音复制能力被纳入严格的分级审批与说话人授权验证流程，防止未经许可的声音克隆。
- **公开模型卡（Model Card）**：完整的安全评估、红队测试与偏见缓解细节已同步发布于 [Gemini 4 Audio Model Card](https://deepmind.google/models/model-cards/gemini-4-audio/)。

以下为本次发布各项能力与产品的开放状态总览：

| 产品 / 能力模块 | 核心特性亮点 | 开放状态与接入入口 |
| :--- | :--- | :--- |
| **Gemini 4 Live** | 0.39s TTFA、Low/Medium/High 可调思考、Tau Voice v2 79.6% | 已上线 Google AI Studio 与 [Gemini Live API](https://ai.google.dev/gemini-api/docs/live-api) |
| **2,000+ 语音库与自定义语音** | 2,000+ 预设声音、本地口音适配、Tier 3 单次采样音色克隆 | Google AI Studio / Live API（Tier 3 需分级权限） |
| **主动式视觉（Proactive Video）** | 持续视频流监测、关键时机主动语音提示（已落地 Aira） | Live API 预览与无障碍合作伙伴率先体验 |
| **Gemini 4 Live Translate** | 70+ 语言 Direct S2S、<2.0s 启动延迟、WavLM 音色保留与防回声 | Live API 开放接入，同步推送消费级硬件生态 |
| **Search Live / Antigravity / 智能眼镜** | 实时视觉搜索、语音编程工作台、面对面眼镜同传 | Search Live 全球扩展；Antigravity 语音模式与智能眼镜预订陆续推送 |

<p class="mfig-source-note"><span class="mfig-source-label">参考资料与官方链接</span> <a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-4-live-gemini-4-live-translate/" target="_blank" rel="noopener noreferrer">Introducing Gemini 4 Live and Gemini 4 Live Translate (Google Blog)</a> · <a href="https://deepmind.google/models/model-cards/gemini-4-audio/" target="_blank" rel="noopener noreferrer">Gemini 4 Audio Model Card</a> · <a href="https://ai.google.dev/gemini-api/docs/live-api" target="_blank" rel="noopener noreferrer">Gemini Live API Docs</a> · <a href="https://deepmind.google/science/synthid/" target="_blank" rel="noopener noreferrer">SynthID</a> · <a href="https://arxiv.org/abs/2605.26485" target="_blank" rel="noopener noreferrer">OmniInteract (arXiv:2605.26485)</a> · <a href="https://arxiv.org/abs/2507.09313" target="_blank" rel="noopener noreferrer">ProactiveVideoQA (arXiv:2507.09313)</a> · <a href="https://arxiv.org/abs/2507.19634" target="_blank" rel="noopener noreferrer">MCIF (arXiv:2507.19634)</a> · <a href="https://aclanthology.org/2023.iwslt-1.2/" target="_blank" rel="noopener noreferrer">ACL 60/60 (IWSLT 2023)</a> · <a href="https://doi.org/10.1109/SLT61566.2024.10832167" target="_blank" rel="noopener noreferrer">FLORAS (IEEE SLT 2024)</a> · <a href="https://antigravity.google/" target="_blank" rel="noopener noreferrer">Google Antigravity</a> · <a href="https://blog.google/products-and-platforms/products/search/search-live-global-expansion/" target="_blank" rel="noopener noreferrer">Search Live Global Expansion</a> · <a href="https://blog.google/innovation-and-ai/technology/xr-ar/google-intelligent-eyewear-collections-pre-order/" target="_blank" rel="noopener noreferrer">Google Intelligent Eyewear Collections</a></p>
