---
title: "渐进揭露的表单 UI 设计：从五大设计系统拆解圆球线圆球进度条、Wizard 与 Progress Footer"
description: "从 UI/UX 理论到实战代码的渐进揭露多步骤表单（Wizard）指南：对比 Material Design、IBM Carbon、Atlassian、Ant Design 与 Microsoft Fluent 五大设计系统，全面拆解圆球线圆球进度条、Progress Footer、真实场景与无障碍 HTML/CSS/ARIA 实现。"
pubDate: 2026-12-14T20:00:00+08:00
category: "Design"
tags: ["UI Design", "UX Design", "Progressive Disclosure", "Form Design", "Design Systems", "Stepper", "Accessibility", "ARIA"]
keywords: ["渐进揭露表单设计", "多步骤表单 Wizard 设计", "圆球线圆球进度条", "Stepper 设计系统对比", "Material UI Stepper vs Carbon Progress Indicator", "Atlassian Progress Tracker vs Ant Design Steps", "FluentWizard Win32 UX Guide", "aria-current 无障碍步骤条", "Progress Footer 设计"]
featured: false
author: "Alex.Hsiao"
readTime: "阅读时间约 12 分钟"
cardImage: ./cover.webp
cardImageAlt: "渐进揭露的表单 UI 设计专题封面：拆解圆球线圆球进度条、多步骤 Wizard 与五大设计系统规范"
---

# 渐进揭露的表单 UI 设计：从五大设计系统拆解圆球线圆球进度条、Wizard 与 Progress Footer

当用户打开注册、结账或合规申请页面，迎面而来的是塞满 20 个字段的单页长表单时，第一反应往往不是填写，而是直接关闭标签页。**渐进揭露（Progressive Disclosure）**——以及它在多步骤流程中的延伸形态 **阶段式揭露（Staged Disclosure）** 与 **向导表单（Wizard / 多步骤表单）**——正是为了解决认知过载而生：把庞大的填写任务拆成数个专注、易消化的小步骤。然而，设计不佳的 Wizard 反而会制造新痛点，例如隐藏必填条件、点击“上一步”就清空数据，或在手机屏幕上挤成一团。本文将拆解经典**圆球线圆球式进度条（Stepper / Wizard Progress Bar）**的结构，深入对比 **Material Design / MUI**、**IBM Carbon**、**Atlassian**、**Ant Design** 与 **Microsoft Fluent / Windows** 五大设计系统的规范差异，并附上可直接套用的无障碍 **HTML / CSS / ARIA** 实现代码。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://www.nngroup.com/articles/progressive-disclosure/" target="_blank" rel="noopener noreferrer">Progressive Disclosure (Nielsen Norman Group)</a> · <a href="https://www.nngroup.com/articles/wizards/" target="_blank" rel="noopener noreferrer">Wizards: Definition and Design Recommendations (Nielsen Norman Group)</a> · <a href="https://m2.material.io/components/steppers" target="_blank" rel="noopener noreferrer">Steppers (Material Design 2)</a> · <a href="https://mui.com/material-ui/react-stepper/" target="_blank" rel="noopener noreferrer">React Stepper component (Material UI / MUI)</a> · <a href="https://www.carbondesignsystem.com/building-blocks/core/components/progress-indicator/guidelines" target="_blank" rel="noopener noreferrer">Progress indicator (IBM Carbon Design System)</a> · <a href="https://atlassian.design/components/progress-tracker/usage" target="_blank" rel="noopener noreferrer">Progress tracker (Atlassian Design System)</a> · <a href="https://ant.design/components/steps/" target="_blank" rel="noopener noreferrer">Steps (Ant Design)</a> · <a href="https://learn.microsoft.com/en-us/windows/win32/uxguide/win-wizards" target="_blank" rel="noopener noreferrer">Wizards (Microsoft Learn Win32 UX Guide)</a> · <a href="https://www.fluentui-blazor.net/Wizard" target="_blank" rel="noopener noreferrer">FluentWizard (Microsoft Fluent UI Blazor)</a> · <a href="https://www.w3.org/TR/wai-aria-1.2/#aria-current" target="_blank" rel="noopener noreferrer">aria-current (W3C WAI-ARIA 1.2)</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-current" target="_blank" rel="noopener noreferrer">aria-current (MDN Web Docs)</a></p>

<figure class="mfig">
  <img src="/images/progressive-disclosure-form-ui/progressive-disclosure-funnel-zh-hans.svg" alt="单页 20 字段长表单与渐进揭露 4 步骤向导表单（Wizard）的认知负荷与完成率对比图" width="960" height="520" loading="lazy" />
  <figcaption>图 1 — 单页 20 字段长表单 vs. 4 步骤向导表单（Wizard）：阶段式揭露能降低单页认知负荷并提早拦截错误，代价则是增加步骤切换的交互成本。</figcaption>
</figure>

---

## 1. 通俗术语表：先看懂 UI、UX、ARIA 与表单术语

设计系统与无障碍规范中常出现大量英文缩写，开始拆解组件前，先用通俗语言理清本文出现的每个技术名词：

| 术语 / 缩写 | 通俗解释 |
| :--- | :--- |
| **UI（User Interface，用户界面）** | 屏幕上用户看得到、点得到的按钮、输入框、进度条与版面布局。 |
| **UX（User Experience，用户体验）** | 用户通过 **UI** 完成整个任务时，感受到的顺畅度、清晰度与心理负担高低。 |
| **NN/g（Nielsen Norman Group）** | 由 Jakob Nielsen 与 Don Norman 创立的权威 **UX** 研究机构，长期发表基于实证的界面设计指南。 |
| **HTML（HyperText Markup Language）** | 网页的结构骨架，定义标题、导航区块（`<nav>`）、有序列表（`<ol>`）与表单元素（`<input>`）。 |
| **CSS（Cascading Style Sheets）** | 负责网页视觉样式与排版的语言；文中会用到 **Flexbox**（一维弹性行/列排版）与 **Grid**（二维网格排版）。 |
| **DOM（Document Object Model，文档对象模型）** | 浏览器将 **HTML** 解析后建立在内存中的元素树状结构，JavaScript 与屏幕阅读器都通过它读取页面状态。 |
| **RWD（Responsive Web Design，响应式网页设计）** | 让同一套网页能在桌面端、平板与窄屏幕手机上自动调整排版，不出现水平滚动条或文字挤压。 |
| **WAI-ARIA / ARIA（无障碍网页应用规范）** | 由 W3C 制定的 **HTML** 补充属性标准（例如 `aria-current="step"`），用来告诉屏幕阅读器当前组件的语义与所在步骤。 |
| **线性（Linear）vs. 非线性（Non-linear）** | **线性流程**要求用户必须先完成第 1 步才能解锁第 2 步；**非线性流程**则允许自由点击跳转任意步骤。 |
| **即时行内校验（Inline Validation）** | 用户输入完单个字段（或离开焦点）时就立刻检查格式，并在字段旁显示提示，不必等到最后点击提交才一次报错。 |
| **SaaS（Software as a Service，软件即服务）** | 通过浏览器即可使用的云端软件（如云控制台、协作工具），常在注册初始化阶段使用引导向导。 |
| **KYC（Know Your Customer，了解你的客户）** | 银行、金融科技或合规平台在开通账号前，依法必须执行的身份与实名验证流程。 |
| **`EditContext`** | Microsoft Blazor 框架内置的表单状态追踪对象，用于在 `FluentWizard` 各步骤间管理字段值与校验信息。 |

---

## 2. 渐进揭露 vs. 阶段式揭露，以及 Wizard 的双刃剑取舍

在 **NN/g** 对 *Progressive Disclosure*（渐进揭露）的定义中，核心原则是：**只呈现当下决策所需的信息，将进阶或罕用选项延后到次要面板**（例如常见的“高级设置”折叠区）。

当这套逻辑套用到连续性的多画面任务时，便成了 **阶段式揭露（Staged Disclosure）**，在 **UI** 实务上最常见的形态就是 **向导表单（Wizard / 多步骤表单）**——把原本 20 个字段的长表单，切分成 3 到 6 个有先后顺序的画面（例如：*账号设置 → 基本信息 → 付款方式 → 确认提交*）。

### 为什么单页 20 字段表单容易让用户中途放弃？
1. **视觉压迫与决策疲劳：** 一次看到 20 个空白输入框会让用户觉得“像在填繁琐公文”，还没开始输入就先产生抗拒。
2. **错误回溯成本高：** 若等到最后提交才校验，用户必须在长页面中来回滚动寻找标红的字段，极易遗漏或感到烦躁。
3. **无关条件干扰：** 许多字段其实只在特定条件下才需要（例如选“企业账号”才要填税号），全塞在同一页会让普通用户被迫阅读无关问题。

### 向导表单（Wizard）的真实代价与取舍
拆成多步骤**并不代表一定更好**，每多切一步都会引入新的工程与体验成本：

- **优势：** 显著降低单一画面的认知负荷、更适合针对每组字段做**行内校验（Inline Validation）**、能自然承接条件分支，且进度条逐步完成会带来推进的成就感。
- **劣势：** 提高**交互成本（Interaction Cost）**（需要更多次点击与页面切换）、降低全览性（用户无法用 `Ctrl+F` 搜索或预先知道最后需要准备什么证件，除非你在第 1 步先告知）、以及**中断风险**——若用户填到第 3 步不小心关掉标签页，又没有自动暂存或“保存草稿”机制，所有进度都会归零。

> **经验法则：** 当用户手边已备齐所有信息、且总字段少于 8–10 个简单字段时，用 `<fieldset>` 分区的单页表单通常更快；当任务具备明确的先后依赖、条件分支、外部数据查询，或跨越多个心智上下文且超过 10–12 个字段时，才适合采用 Wizard。

---

## 3. 经典“圆球线圆球式进度条”结构全拆解

**圆球线圆球式进度条**（英文设计系统常称为 **Stepper**、**Progress indicator** 或 **Wizard Progress Bar**）是阶段式揭露最经典的视觉语言。任何成熟的实现都能拆解为三个核心零件：**步骤节点（Step Nodes）**、**连接线（Connector Lines）** 与 **简洁标签与辅助文字（Labels + Helper Text）**。

<figure class="mfig">
  <img src="/images/progressive-disclosure-form-ui/stepper-anatomy-zh-hans.svg" alt="圆球线圆球式进度条结构拆解图：包含五种节点状态、已启用与未启用连接线、以及标签与辅助文字配置" width="960" height="440" loading="lazy" />
  <figcaption>图 2 — 圆球线圆球进度条解剖图：五种标准节点状态、已启用 vs. 未启用连接线，以及标签与辅助文字的层级配置。</figcaption>
</figure>

### 3.1 步骤节点（5 种标准状态）
1. **已完成（Completed `✓`）：** 实心填满或高对比外框搭配勾选图标，代表该步骤已校验通过。多数流程允许用户点击已完成的圆球回头修改。
2. **当前所在（Current / Active `●` 或步骤数字）：** 采用高对比主色或双层外圈强调，并在 **DOM** 中标记 `aria-current="step"`。
3. **尚未开始（Upcoming / Not Started `○`）：** 低对比空心圆圈或浅色数字，传达“还有几步”，但视觉上不与当前步骤抢焦点。
4. **错误（Error `!`）：** 当步骤校验失败或需回头修正时显示警告色与 `!` 图标（**切忌只用颜色区分**，必须搭配图标与文字让色盲和读屏软件用户都能识别）。
5. **停用 / 选填（Disabled / Optional）：** 虚线或低对比外观，常搭配 `(选填)` 副标题，表示该步骤在**线性**流程中尚未解锁，或可直接跳过。

### 3.2 连接线（已启用 vs. 未启用）
- **已启用 / 已完成连接线：** 使用实心粗线或深色线段串联已完成的节点，强化“一路推进”的视觉动线。
- **未启用 / 未来连接线：** 使用细发丝线（`1px`–`2px`）或浅灰线条连接尚未到达的步骤。
- **标签位置与 RWD 影响：** 将文字放在圆球**右侧**（水平行内排列）能省下垂直高度，但只要标签超过几个字就极易挤压连接线；将文字放在圆球**正下方**（即 Material UI 的 `alternativeLabel` 模式）能让所有圆球与连接线保持在同一条水平轴线上，排版稳定性远高于行内排列。

### 3.3 简洁标签与辅助文字
步骤标题应控制在 **1 到 3 个词**（如：*收件信息*、*付款方式*、*确认订单*）。辅助文字只放必要提示（如 `选填` 或 `卡号格式错误`），避免把整段说明塞进进度条里导致高度错位。

---

## 4. 五大主流设计系统深度对比

虽然外观都是“圆球配连接线”，但各大设计系统对于方向、步骤上限、状态定义与手机端 **RWD** 降级策略都有截然不同的规范。

<figure class="mfig">
  <img src="/images/progressive-disclosure-form-ui/design-systems-stepper-zh-hans.svg" alt="Material Design、IBM Carbon、Atlassian、Ant Design 与 Microsoft Fluent 五大设计系统的步骤条与向导表单规范对比图" width="960" height="640" loading="lazy" />
  <figcaption>图 3 — Material Design / MUI、IBM Carbon、Atlassian、Ant Design 与 Microsoft Fluent / Windows 在步骤状态、排版方向与限制条件上的规范差异。</figcaption>
</figure>

### 五大设计系统规范总览表

| 设计系统 | 官方组件名称 | 步骤状态模型 | 排列方向与变体 | 步骤数与流程限制 | 手机 / RWD 降级策略 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Material Design 2 / MUI** | `Stepper`（`Step`, `StepLabel`, `StepConnector`） | Completed (`✓`), Active (`●`), Disabled/Upcoming, Error (`!`) | 水平（行内或 `alternativeLabel` 下置）与垂直 | 同时支持 `linear`（线性）与 `nonLinear`（非线性） | 提供专属 Mobile Steppers：**文字**（`Step 1 of 4`）、**圆点（Dots）** 或 **进度条（Progress Bar）** |
| **IBM Carbon** | `Progress indicator` | **7 种状态：** `complete`, `current`（半实心圆环）, `incomplete`, `disabled`, `error`, `warning`, `hover` | 长标签**优先用垂直（Vertical）**；短流程用水平 | **严格线性**；至少 **$\ge 3$ 步**；**禁止**用于步骤数会动态增减的流程 | 转为垂直堆叠；长标签采用截断或换行处理 |
| **Atlassian** | `Progress tracker` | **4 种状态：** `Visited`, `Current`, `Unvisited`, `Disabled` | 水平（`default` / `compact` 间距） | 明确规范**最多 6 步（Max 6 steps）**；允许回头点击 `Visited` 步骤 | 压缩间距并强烈建议精简标签字数 |
| **Ant Design** | `Steps` | **4 种状态：** `wait`, `process`, `finish`, `error` | **5 种外观：** `default`, `dot`, `inline`, `navigation`, `panel` | 支持当前步骤 **`percent` 进度环** 与 **`maxCount`** 折叠过多步骤 | 内置 `responsive` 属性，宽度 **$< 576\text{px}$ 自动转垂直** |
| **Microsoft Fluent / Win32** | Win32 `Wizard` & `FluentWizard` (Blazor) | Completed, Current, Upcoming, `EditContext` 校验状态 | 水平或左侧栏垂直步骤列表 | **“一个 Wizard 只做一件事”**；分支 **$\le 2$ 个决策点**；Commit vs. Undo | Blazor `FluentWizard` 输出语义化 `<ol>` 并搭配响应式页首 |

### 4.1 Material Design（`Stepper` / MUI `Stepper`）
Material Design 2 与 **Material UI (MUI)** 将进度条拆解为可组合的四个子组件：`<Stepper>`、`<Step>`、`<StepLabel>` 与 `<StepConnector>`。
- **`alternativeLabel`：** 将步骤文字移到圆球正下方，确保所有圆球与连接线水平对齐，不受文字长短影响。
- **`linear` vs. `nonLinear`：** 默认为线性引导；加上 `nonLinear` 后，用户可自由点击任何节点跳转（适合个人资料多区块编辑）。
- **手机端专属替代方案：** Material 明确建议不要把 5 颗圆球硬塞进 `360px` 手机屏幕，而是改用 **Text（文字提示）**、**Dots（圆点）** 或 **Progress Bar（连续细条）**。

### 4.2 IBM Carbon（`Progress indicator`）
IBM Carbon 把 `Progress indicator` 定义得非常严谨，专注于企业级流程：
- **7 种状态与半实心圆环：** 最具代表性的是 `current` 状态采用**半填满的圆环（half-filled circle）**，视觉上精准传达“进行中但尚未完成”；其余包含 `complete`、`incomplete`、`disabled`、`error`、`warning` 与 `hover`。
- **优先采用垂直排版：** 只要步骤标签较长或具描述性，Carbon 建议优先使用垂直版。
- **三大铁律：** 必须 **$\ge 3$ 步骤**、必须是**严格线性**流程（若可任意跳转应改用 Tabs 标签页），且**禁止用于步骤数量会动态改变的流程**。

### 4.3 Atlassian Design System（`Progress tracker`）
Atlassian 的 `Progress tracker` 主打简洁与克制：
- **4 种状态：** `Visited`（已访问）、`Current`（当前）、`Unvisited`（未访问）与 `Disabled`（停用）。
- **最多 6 步上限：** 规范明确指出进度条**最多放 6 个步骤**。若流程多达 8–10 步，应重新合并分组，而不是把圆球越缩越小。
- **可回溯性：** `Visited` 节点默认可点击，让用户在不丢失后续数据的前提下回头检查先前输入。

### 4.4 Ant Design（`Steps`）
Ant Design 的 `Steps` 是开箱即用功能最丰富的设计系统：
- **5 种视觉形态：** 支持 `default`（经典圆球线圆球）、`dot`（点状时间轴）、`inline`（紧凑行内）、`navigation`（导航栏底线风）与 `panel`（面板式分区）。
- **4 种状态：** `wait`、`process`、`finish` 与 `error`。
- **实用进阶功能：** 可在进行中的节点外圈加上 **`percent` 环状进度**；步骤过多时可用 **`maxCount`** 自动折叠中间步骤；开启 **`responsive`** 会在屏幕宽度小于 **`576px`** 时自动切换为垂直排列。

### 4.5 Microsoft Fluent / Win32 UX Guide（`Wizard` 与 `FluentWizard`）
微软经典的 **Win32 UX Guide**（Windows 传统 32 位桌面应用程序界面规范）*Wizards* 章节奠定了多数向导表单的交互基石：
- **“一个 Wizard 只做一件事（One wizard, one task）”：** 不要把互不相关的设置全塞进同一个向导里。
- **分支不超过 2 个决策点（Branching $\le 2$）：** 过深的条件分支会让用户搞不清为什么步骤突然变多或变少。
- **Commit vs. Undo 原则：** 点击 `Next` 切换页面时**不应写入不可逆的系统变更**；所有变更必须等到最后点击 `Finish` 才正式提交（Commit），而中途点击 `Cancel` 则必须干净回滚（Undo）。
- **`FluentWizard`（Fluent UI Blazor）：** 将这套规范带到现代 Web，底层使用语义化的 `<ol>` 列表，并直接集成 Blazor 的 `EditContext`，确保每一步都通过表单校验才放行。

---

## 5. 表单向导的灵魂操作区：Progress Footer 设计规范

如果顶部的圆球进度条告诉用户“我在哪里”，表单底部的 **Progress Footer（进度操作栏）** 就决定了“我能往哪里去”。一个稳健的 Footer 应该包含四个关键元素：

1. **主要前进按钮（`Next` / `Continue` / `Finish`）：** 固定置于右侧（手机端可占满宽度）。**最后一步请改用具体动词**（如 `确认下单`、`创建集群`），避免使用模糊的 `提交（Submit）`。
2. **后退按钮（`Back` / `Previous`）：** 放在前进按钮左侧，采用次要或线框样式。**绝对铁律：点击 `Back` 必须保留当前步骤已输入的所有数据**，千万不能重置表单状态。
3. **方位提示（`Step X of Y`）：** 在 Footer 旁标注 `第 2 步，共 4 步`（`Step 2 of 4`）。当手机端空间不足、顶部进度条收起时，这行字就是用户唯一的进度锚点。
4. **可中断性（`Save Draft` 与 `Cancel`）：** 面对耗时较长的申请表（如 **KYC** 或报税），应提供 **`保存草稿（Save Draft）`** 将局部进度写入后端或浏览器存储空间；`Cancel` 则应在有未保存变更时弹出确认对话框，避免误触丢失数据。

---

## 6. 三大真实场景应用与无障碍 HTML/CSS/ARIA 实现

### 场景 1：电商结账（E-Commerce Checkout）
- **流程：** `收货地址` → `配送方式` → `付款信息` → `订单确认`（4 步，**严格线性**前进）。
- **关键细节：** 允许点击顶部 **`Visited`** 节点或在最后一步点击 `修改`，让买家改完地址后能保留已填好的银行卡信息，不必重头再来。

### 场景 2：SaaS / 云端资源初始化（Onboarding）
- **流程：** `工作区名称` → `方案与区域` → `邀请团队（选填）` → `集成工具（选填）`。
- **关键细节：** 每个步骤都提供合理默认值，并在选填步骤的 `Next` 旁放上清楚的 **`暂时跳过（Skip for now）`**。

### 场景 3：KYC / 报税 / 金融申请
- **流程：** `身份类别` → `基本信息` → `证件上传` → `声明条款` → `签署提交`。
- **关键细节：** 用户常需暂离去翻找护照或税号，因此 **`Save Draft` 暂存机制** 与第 1 步触发的 **条件分支** 是必备设计，绝不能因闲置超时而清空整份表单。

### 无障碍语义化 HTML + CSS + ARIA 实现模板

以下是不依赖任何前端框架的 **圆球线圆球** 进度条模板，采用 `<nav>`、`<ol>`、`aria-current="step"` 与 CSS Flexbox，在 `576px` 以下自动转为垂直排版：

```html
<nav class="stepper" aria-label="结账进度">
  <ol class="stepper__list">
    <li class="stepper__item is-completed">
      <a href="#step-1" class="stepper__node">
        <span class="stepper__circle" aria-hidden="true">✓</span>
        <span class="stepper__text">
          <span class="stepper__label">收货信息</span>
          <span class="stepper__meta">已完成</span>
        </span>
      </a>
    </li>
    <li class="stepper__item is-current" aria-current="step">
      <div class="stepper__node">
        <span class="stepper__circle" aria-hidden="true">2</span>
        <span class="stepper__text">
          <span class="stepper__label">付款方式</span>
          <span class="stepper__meta">当前步骤</span>
        </span>
      </div>
    </li>
    <li class="stepper__item is-upcoming">
      <div class="stepper__node" aria-disabled="true">
        <span class="stepper__circle" aria-hidden="true">3</span>
        <span class="stepper__text">
          <span class="stepper__label">订单确认</span>
          <span class="stepper__meta">下一步</span>
        </span>
      </div>
    </li>
  </ol>
</nav>
```

```css
.stepper__list {
  display: flex;
  list-style: none;
  margin: 0;
  padding: 0;
  gap: 0.75rem;
}

.stepper__item {
  position: relative;
  flex: 1 1 0;
}

/* 连接两颗圆球中心的线段 */
.stepper__item:not(:last-child)::after {
  content: "";
  position: absolute;
  top: 15px; /* 32px 圆球高度的一半 */
  left: calc(50% + 20px);
  right: calc(-50% + 20px);
  height: 2px;
  background: #d4d4d8;
}

.stepper__item.is-completed:not(:last-child)::after {
  background: #18181b;
}

.stepper__node {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  text-decoration: none;
  color: inherit;
}

.stepper__circle {
  width: 32px;
  height: 32px;
  border-radius: 9999px;
  display: grid;
  place-items: center;
  font-weight: 700;
  font-size: 0.875rem;
  border: 2px solid #a1a1aa;
  background: #ffffff;
  color: #52525b;
  z-index: 1;
}

.is-completed .stepper__circle {
  background: #18181b;
  border-color: #18181b;
  color: #ffffff;
}

.is-current .stepper__circle {
  border-color: #18181b;
  color: #18181b;
  box-shadow: 0 0 0 3px rgba(24, 24, 27, 0.14);
}

.stepper__label {
  display: block;
  margin-top: 0.5rem;
  font-size: 0.875rem;
  font-weight: 600;
}

.stepper__meta {
  display: block;
  font-size: 0.75rem;
  color: #71717a;
}

/* RWD：手机窄屏幕（< 576px）自动转为垂直堆叠 */
@media (max-width: 575px) {
  .stepper__list { flex-direction: column; gap: 1rem; }
  .stepper__item:not(:last-child)::after { display: none; }
  .stepper__node { flex-direction: row; text-align: left; gap: 0.75rem; }
  .stepper__label { margin-top: 0; }
}
```

**为什么这段 ARIA 结构能通过无障碍检验？**
- `<nav aria-label="结账进度">` 搭配 `<ol>`，能让屏幕阅读器精准播报“结账进度，列表，共 3 项”。
- 在当前步骤的 `<li>` 加上 `aria-current="step"`，能让视障用户立刻知道自己正处于哪一个阶段。
- 圆圈内的装饰数字与 `✓` 符号加上 `aria-hidden="true"`，避免读屏软件重复念出无意义的符号。

---

## 7. 上线前必检的六大核心设计原则

1. **步骤数控制在 3–6 步：** 少于 3 步不需要 Wizard；超过 6 步应合并分组或改用左侧导航栏。
2. **点击“上一步”绝对保留数据：** 返回修改时绝不可清空用户已经输入的内容。
3. **每步即时校验，不留到最后爆发：** 结合**行内校验**与换页检查，让错误在当前上下文立刻修正。
4. **不依赖单一颜色传达状态：** 错误与完成状态必须同时具备图标（`!`、`✓`）与文字说明。
5. **守住 `< 576px` 手机断点：** 窄屏幕务必切换为垂直步骤条、`Step X of Y` 或圆点，避免水平标签挤压变形。
6. **结尾才 Commit，中途可安全暂存：** 避免在点击 `Finish` 前写入不可逆变更，长表单务必提供 `Save Draft`。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://www.nngroup.com/articles/progressive-disclosure/" target="_blank" rel="noopener noreferrer">Progressive Disclosure (Nielsen Norman Group)</a> · <a href="https://www.nngroup.com/articles/wizards/" target="_blank" rel="noopener noreferrer">Wizards: Definition and Design Recommendations (Nielsen Norman Group)</a> · <a href="https://m2.material.io/components/steppers" target="_blank" rel="noopener noreferrer">Steppers (Material Design 2)</a> · <a href="https://mui.com/material-ui/react-stepper/" target="_blank" rel="noopener noreferrer">React Stepper component (Material UI / MUI)</a> · <a href="https://www.carbondesignsystem.com/building-blocks/core/components/progress-indicator/guidelines" target="_blank" rel="noopener noreferrer">Progress indicator (IBM Carbon Design System)</a> · <a href="https://atlassian.design/components/progress-tracker/usage" target="_blank" rel="noopener noreferrer">Progress tracker (Atlassian Design System)</a> · <a href="https://ant.design/components/steps/" target="_blank" rel="noopener noreferrer">Steps (Ant Design)</a> · <a href="https://learn.microsoft.com/en-us/windows/win32/uxguide/win-wizards" target="_blank" rel="noopener noreferrer">Wizards (Microsoft Learn Win32 UX Guide)</a> · <a href="https://www.fluentui-blazor.net/Wizard" target="_blank" rel="noopener noreferrer">FluentWizard (Microsoft Fluent UI Blazor)</a> · <a href="https://www.w3.org/TR/wai-aria-1.2/#aria-current" target="_blank" rel="noopener noreferrer">aria-current (W3C WAI-ARIA 1.2)</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-current" target="_blank" rel="noopener noreferrer">aria-current (MDN Web Docs)</a></p>
