---
title: "Google Gemini 官方 Demo 是怎么炼成的？拆解 google-gemini/demolab 的三大核心 Skill"
description: "深入解析 google-gemini/demolab 开源仓库中的三个官方 Agent Skill：负责并行查证的 deep-research、根治 AI 模板味的 gemini-frontend-design，以及结合 Nano Banana 3 打造 4K 2.5D 视差叙事与像素级 WCAG 质检的 nano-banana-parallax。"
pubDate: 2026-12-10T23:54:08+01:00
category: "Agent Engineering"
tags: ["agent-skills", "gemini", "deep-research", "frontend-design", "nano-banana-3", "playwright"]
keywords: ["google-gemini/demolab", "Agent Skills", "SKILL.md", "Gemini 前端设计", "Nano Banana 3", "Deep Research Agent", "Playwright 自动化测试", "Agentic AI", "AI 工程师", "前端工程"]
featured: false
author: "Alex Trinity"
readTime: "11 min read"
cardImage: "./cover.webp"
cardImageAlt: "收录 Google Gemini 标志与 google-gemini/demolab 三大核心 Skill 的编辑封面图"
---

每次模型发布会上令人惊艳的交互式网页、图文并茂的深度报告，或者丝滑的 3D 视差叙事站点，背后往往不只是“写一个好 Prompt”那么简单。Google 在 GitHub 上开源了 **`google-gemini/demolab`**（v1.2.0，Apache-2.0 协议）——这正是 Gemini 团队用来打造与复现官方模型演示的“幕后工具箱”。它没有把经验锁在冗长的内部文档里，而是将研究、前端设计规范与 4K 视觉管线封装成三个可直接安装的 **Agent Skill**：`deep-research`、`gemini-frontend-design` 与 `nano-banana-parallax`。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/google-gemini/demolab" target="_blank" rel="noopener noreferrer">google-gemini/demolab GitHub Repository</a> · <a href="https://github.com/google-gemini/demolab/tree/main/skills" target="_blank" rel="noopener noreferrer">skills/ Directory</a> · <a href="https://github.com/google-gemini/demolab/blob/main/skills/deep-research/SKILL.md" target="_blank" rel="noopener noreferrer">deep-research/SKILL.md</a> · <a href="https://github.com/google-gemini/demolab/blob/main/skills/gemini-frontend-design/SKILL.md" target="_blank" rel="noopener noreferrer">gemini-frontend-design/SKILL.md</a> · <a href="https://github.com/google-gemini/demolab/blob/main/skills/nano-banana-parallax/SKILL.md" target="_blank" rel="noopener noreferrer">nano-banana-parallax/SKILL.md</a></p>

## 仓库定位与跨平台分发机制

`google-gemini/demolab` 的核心理念非常工程化：**把 Demo 制作过程中最容易失控的环节，写成 AI Agent 必须遵守的硬性契约与可执行脚本。** 从仓库结构来看（`plugin.json` 标注版本为 `1.2.0`），它同时兼容主流的多个 Agent 生态与插件规范：

- 仓库内置了 `.agents/plugins/marketplace.json`、`.claude-plugin/`、`.codex-plugin/` 与 `.cursor-plugin/` 等多平台清单，不绑定单一客户端。
- 开发者可以通过多种包管理与插件命令一键安装单个或全套 Skill：
  - `npx skills add google-gemini/demolab --skill <name>`
  - `npx ctx7 skills install /google-gemini/demolab <name>`
  - `agy plugin install`（针对支持 Antigravity 插件生态的运行时）

<figure class="mfig-frame"><img src="/images/demolab-skills/official-demolab-og.avif" alt="google-gemini/demolab 官方 GitHub OpenGraph 预览图" width="1200" height="600" loading="eager" /><figcaption>FIG 01 // google-gemini/demolab 官方 GitHub 仓库预览图（v1.2.0、Apache-2.0 协议），封装了用于构建与复现 Gemini 模型演示的 Skills、Prompts 与自动化脚本。</figcaption></figure>

如果把这三个 Skill 串起来看，它们恰好构成了一条从“信息查证”到“版面工程”再到“4K 视觉叙事”的完整 Demo 生产线：

<figure class="mfig-frame"><img src="/images/demolab-skills/fig01-demolab-pipeline.zh-hans.svg" alt="连接 deep-research、gemini-frontend-design 与 nano-banana-parallax 的端到端工作流图" width="960" height="460" loading="lazy" /><figcaption>FIG 02 // demolab 三大 Skill 构成的完整 Demo 生产线：并行一手查证（deep-research）、反模板前端工程（gemini-frontend-design）与 4K 2.5D 视差叙事（nano-banana-parallax）。</figcaption></figure>

---

## 1. `deep-research`：用 21 行指令约束出高可信度并行查证

令人意外的是，`deep-research` 的 `SKILL.md` 全文只有 **21 行**。它并没有堆砌空泛的“请认真思考”式废话，而是用极简、可执行的流程卡死研究质量的下限——并且开宗明义指出：**该 Skill 专为复杂、跨多源的研究任务设计，不适用于简单的单一事实查询。**

它的核心是一套严格的**五步工作流**：

1. **拆解子问题（3–5 个互不重叠维度）**：先将复杂课题拆成 3 到 5 个彼此正交的子问题，避免多个检索分支在同一个关键词上重复打转。
2. **并行派发有限预算的子 Agent**：为每个子问题派发独立子 Agent，并明确限制其步数预算为 **8–12 步**，防止某个子任务陷入无止境的网页翻找。
3. **坚持一手来源与原始数据引述**：要求子 Agent 优先追溯原始论文、官方文档、源码仓库与官方公告，并保留原始数据与具体数字的直接引述，拒绝二手转述拼凑。
4. **收割已回报结果并主动裁剪长尾**：当多数子 Agent 完成查证后，读取已回报的结果并**果断取消卡住的长尾子任务**，避免整个研究管线被个别超时或死链拖垮。
5. **输出结构化精简技术报告**：最终报告必须以 **2 句话总结**开篇，正文中包含**内嵌可点击引用**，并在末尾强制附带 **`Unresolved` 区块**——明确列出尚未证实或存在冲突的空白点，不允许用模糊措辞掩盖不确定性。

根据 `README.md` 公开的盲测评测数据，在针对 **Gemini 4** 模型的对比评估中，**超过 90% 的情况下评审更偏好启用了 `deep-research` Skill 的输出**。这说明在 Agent 工程中，“限制预算 + 强制并行拆分 + 暴露未解问题”远比单纯拉长单次上下文更有效。

---

## 2. `gemini-frontend-design`：给 AI 审美“去模板化”的 245 行硬约束

用大模型生成前端页面时，开发者最常遇到的困扰就是浓重的“AI 模板味”：要么是千篇一律的米白配陶土红（beige/terracotta），要么是深蓝底色配霓虹紫渐变，再加上对称的 50/50 Hero 区块、三栏数据指标条和满屏的装饰性小徽章。

`gemini-frontend-design/SKILL.md`（共 **245 行**）正是为了根治这种惯性而生。它把视觉设计翻译成了一组可检查的工程约束：

### 版式、字号与动效硬指标
- **字体家族上限为 2 种**：严禁为了展示数字而引入第 3 种等宽字体，数值对齐直接使用 `tabular-nums`。
- **Hero 以下最多 3 种正文字号**：控制层级复杂度，避免页面像字号样本库。
- **首屏以上禁用小于 `13px` 的文字**：保证首屏关键信息的可读性与视觉权重。
- **正文行宽 `<= 65ch`**：严格遵守出版级阅读宽度，避免超宽屏幕下的长行扫视疲劳。
- **按内容类型决定是否使用 `100vh` Hero**：博客、新闻、文档、仪表盘和简历类页面**直接跳过 `100vh` 营销大图**，让读者直奔内容。
- **Hero 文案与交互克制**：**明令禁止 50/50 对半切 Hero 模板**；Hero 副文案控制在 **`<= 25` 字**，且最多只放 **1 个主 CTA**。
- **统一动效曲线**：所有交互转场控制在 **`140ms–240ms`** 之间，采用 `ease-out` 曲线（`cubic-bezier(0.22, 1, 0.36, 1)`），拒绝拖泥带水的弹簧动画。

### 明确的黑名单（Banned Patterns）
`SKILL.md` 直接列出了多项一票否决的 AI 常见坏习惯：
- 禁止 `.eyebrow` / `.kicker` 顶部小标；
- 禁止无意义装饰性徽章标签（pill badges）；
- 禁止千篇一律的 3–4 栏数字指标条（stat bars）；
- 禁止卡片标题前加 `01` / `02` 编号前缀；
- 禁止假的 `LIVE` / `SCROLL` 状态提示；
- 禁止“卡片套卡片”（nested cards）；
- 禁止标题里刻意用 `<br><em>` 断行煽情；
- 禁止滥用 em-dash（`—`）和 en-dash（`–`）做修饰性停顿。

在盲测对比中，这套“反模板规范”的效果非常显著：对比未加载 Skill 的基线模型，启用 `gemini-frontend-design` 的**胜率达到 67%**；而对比社区里另一款热门第三方前端 Skill 时，它的**胜率更是高达 75%**。

---

## 3. `nano-banana-parallax`：4K 2.5D 视差叙事与像素级 WCAG 质检闭环

三个 Skill 中工程量最重、也最能体现 Google 内部 Demo 工业化水准的，是 **`nano-banana-parallax`**。整个目录由 `SKILL.md`（**459 行**）、`references/prompt-recipes.md`（**138 行**）、`scripts/layer_pipeline.mjs`（**743 行**）和 `scripts/qa_capture.mjs`（**358 行**）组成，运行环境要求 **Node >= 22**，核心依赖包括 `@google/genai ^3.8.0`、`playwright ^1.52.0` 与 `sharp ^0.35.6`。

它的目标是：调用支持**原生 RGBA 透明通道**的 **`gemini-nano-banana-3`** 模型，生成 **4K（`3840x2160`）** 分辨率、包含 **5–6 幕**滚动视差叙事的交互式网站，并通过自动化脚本完成像素级验收。

<figure class="mfig-frame"><img src="/images/demolab-skills/fig02-parallax-qa-loop.zh-hans.svg" alt="nano-banana-parallax 三层 Z 轴三明治架构与 Playwright WCAG 像素对比度质检闭环" width="960" height="480" loading="lazy" /><figcaption>FIG 03 // nano-banana-parallax 内部管线：通过 layer_pipeline.mjs 分离 4K 不透明底图与原生 RGBA 透明前景、将标题夹入景深层之间，并以 qa_capture.mjs 执行多视口与 WCAG 像素对比度自动化验收。</figcaption></figure>

### 核心架构亮点

1. **标题 Z 轴三明治夹层（Z-Axis Sandwich）**
   为了让页面产生真正的电影级景深，文字标题并不是简单浮在所有图片最上方，而是被**夹在 `z-scene`（远景/底图）与 `z-mid` / `z-near`（中景/前景透明遮挡物）之间**。当用户滚动页面时，前景透明图层会以更快的视差速率掠过标题边缘，形成立体穿插感。

2. **用 `position: fixed; inset: 0;` 绕过 Chromium HiDPI 裁切坑**
   在高分屏（HiDPI）下的 Chromium 浏览器中，对大型视差舞台使用 `position: sticky` 往往会触发合成器层的裁切异常或抖动。`nano-banana-parallax` 明确要求舞台容器采用 `position: fixed; inset: 0;`，由滚动进度驱动各图层的 `transform`，彻底规避 `sticky` 在 HiDPI 下的渲染限制。

3. **严格的内存淘汰机制（同时活跃 4K 贴图 `<= 6` 张）**
   单张 4K RGBA 贴图解码后的显存占用相当可观。5–6 幕叙事如果全量常驻内存，低配设备或移动端浏览器极易崩溃。因此技能规范强制要求实现**严格的图层淘汰机制**：按当前滚动进度动态挂载与卸载贴图，确保任意时刻**同时处于活跃状态的 4K 贴图不超过 6 张**。

4. **`layer_pipeline.mjs`（743 行）：从生成到 Alpha 边缘修补**
   该脚本把视觉资产处理流水线化，核心子命令包括：
   - `generate`：调用 `gemini-nano-banana-3` 生成 4K 资产与原生透明图层；
   - `export-base`：导出优化后的不透明底图；
   - `clean-rgba`：支持 `--bleed 12,16,14`（色彩外溢修补，消除透明边缘黑边/白边）、`--flip-x`（水平镜像复用）以及 `--split-left` / `--split-right`（将宽幅前景拆分为左右视差翼）；
   - `inspect-alpha`：检查透明通道边界与半透明噪点；
   - `check-contrast`：在上线前预先估算文字区域的背景亮度与对比度风险。

5. **`qa_capture.mjs`（358 行）：Playwright 跨视口与 WCAG 像素对比度闭环**
   这是整个 Skill 最硬核的质检防线。脚本会拉起 Playwright，在三个典型视口——**`1440x900`**（桌面宽屏）、**`1366x768`**（常见笔记本）与 **`390x844`**（移动端竖屏），以及 **`?reducedMotion=1`**（减弱动态效果无障碍模式）下自动滚动并截图。
   更关键的是，它专门捕捉最容易穿帮的**转场接缝帧**：`start-0.001`、`start`、`25%`、`50%` 与 `95%`，并对渲染出的真实像素执行 **WCAG 对比度与背景干扰度计算**：
   - **正文区域中位对比度必须 `>= 4.5:1`**；
   - **大标题区域中位对比度必须 `>= 3.0:1`**；
   - **文字背后的背景亮度标准差 `bg_std <= 0.20`**，确保即使视差图层正在叠加移动，文字背后也不会出现过于杂乱的高频纹理导致无法阅读。

---

## 总结：给 Agent 工程师的三条实战启示

拆解完 `google-gemini/demolab` 的三大核心 Skill，我们能清晰看到顶尖模型团队构建 Agent 工作流的方法论：

1. **短而硬的约束优于长而空的说教**：`deep-research` 只有 21 行，却靠“3–5 子问题 + 8–12 步预算 + 砍掉长尾 + `Unresolved` 区块”拿下了 90%+ 的盲测偏好率。
2. **用“负向黑名单”消除模型惯性**：`gemini-frontend-design` 不只告诉你什么是好看的，更直接封杀了 `.eyebrow`、50/50 Hero、卡片套卡片和假状态徽章，从而在与热门第三方前端 Skill 的盲测中取得 75% 胜率。
3. **重型多媒体任务必须配“脚本化质检闭环”**：`nano-banana-parallax` 用 1,100 余行 Node 脚本（`layer_pipeline.mjs` + `qa_capture.mjs`）接管了 RGBA 修边、显存上限与 Playwright WCAG 像素对比度验收，让 AI 不再只是“生成完就不管”，而是必须通过客观像素指标才能交付。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/google-gemini/demolab" target="_blank" rel="noopener noreferrer">google-gemini/demolab GitHub Repository (v1.2.0, Apache-2.0)</a> · <a href="https://github.com/google-gemini/demolab/tree/main/skills" target="_blank" rel="noopener noreferrer">skills/ Directory</a> · <a href="https://github.com/google-gemini/demolab/blob/main/skills/deep-research/SKILL.md" target="_blank" rel="noopener noreferrer">deep-research/SKILL.md</a> · <a href="https://github.com/google-gemini/demolab/blob/main/skills/gemini-frontend-design/SKILL.md" target="_blank" rel="noopener noreferrer">gemini-frontend-design/SKILL.md</a> · <a href="https://github.com/google-gemini/demolab/blob/main/skills/nano-banana-parallax/SKILL.md" target="_blank" rel="noopener noreferrer">nano-banana-parallax/SKILL.md</a></p>
