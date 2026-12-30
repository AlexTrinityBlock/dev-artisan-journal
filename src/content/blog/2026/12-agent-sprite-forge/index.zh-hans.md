---
title: "Agent Sprite Forge（v1.2.1）深度解析：把 AI 编程智能体变成 2D 游戏美术与精灵图产线"
description: "深入解析 0x0funky/agent-sprite-forge（v1.2.1，MIT）：五大 Agent Skills、112 个 Python 脚本、严格三层媒体路由、确定性退出码、全身呼吸待机动画、Grok-to-Codex 混合动作修复、单文件 HD-2D HTML 游戏、官方实测基准与源码核查差异。"
pubDate: 2026-12-30T17:45:00+01:00
category: "AI Agents"
tags: ["Agent Skills", "Game Dev", "Pixel Art", "Sprite Sheet", "Claude Code", "Codex", "Open Source"]
keywords: ["agent-sprite-forge", "Agent Sprite Forge v1.2.1", "Agent Skills", "2D 精灵图生成器", "像素艺术 AI 管线", "Sprite Sheet", "Claude Code 插件", "Codex CLI", "Grok CLI", "Antigravity CLI", "generate2dsprite", "video2dsprite", "generate2dmap", "generate2dmedia", "codeart2d", "HD-2D HTML 游戏"]
featured: false
author: "Alex.Hsiao"
readTime: "12 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "Agent Sprite Forge 官方宣传海报美术图，呈现像素角色与石灯笼 Boss（保留 v1.0.0 时期的 7K STARS 旧徽章；截至 2026-12-30 项目已达 14,525 颗星）"
---

# Agent Sprite Forge（v1.2.1）深度解析：把 AI 编程智能体变成 2D 游戏美术与精灵图产线

让图像生成模型为 2D 游戏画一位走路的主角，你通常会得到一张漂亮的**单张插画**——接着就是数小时痛苦的修图。第 2 帧忘了腰带扣环、第 3 帧偏移三个像素、背景留下一圈毛毛的绿边，导入游戏引擎后还得逐张手动对齐。把 **Sprite Sheet（精灵图集，将所有动作姿势排成同一张网格图）**想象成摊平在制图桌上的**翻页书**：只要其中一页歪了一毫米，角色就会在原地抖动而不是往前走。[**Agent Sprite Forge（`0x0funky/agent-sprite-forge`，v1.2.1，MIT）**](https://github.com/0x0funky/agent-sprite-forge) 用一条铁律解开这个落差：**交给 AI 作画，交给确定性工具测量与修补**。截至 `2026-12-30`，项目已累积 **14,525 颗 GitHub 星标**、**1,169 个 Fork（仓库复本）**与 **26 个未关闭议题**，将 **5 套 Agent Skills**（可让 AI 编程助手按需加载的模块化指令与脚本包）封装成包含 **112 个 Python 脚本**、**81 份参考文档**与 **107 个 pytest（Python 测试套件）+ 3 个 Node 测试**的完整工具链。

<p class="mfig-source-note"><span class="mfig-source-label">官方原文来源</span> <a href="https://github.com/0x0funky/agent-sprite-forge" target="_blank" rel="noopener noreferrer">0x0funky/agent-sprite-forge (GitHub)</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/skills/generate2dsprite/SKILL.md" target="_blank" rel="noopener noreferrer">generate2dsprite/SKILL.md</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/skills/video2dsprite/SKILL.md" target="_blank" rel="noopener noreferrer">video2dsprite/SKILL.md</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/skills/generate2dmap/SKILL.md" target="_blank" rel="noopener noreferrer">generate2dmap/SKILL.md</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/skills/generate2dmedia/SKILL.md" target="_blank" rel="noopener noreferrer">generate2dmedia/SKILL.md</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/skills/codeart2d/SKILL.md" target="_blank" rel="noopener noreferrer">codeart2d/SKILL.md</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/docs/which-ai.md" target="_blank" rel="noopener noreferrer">Which AI? (docs/which-ai.md)</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/docs/known-limitations.md" target="_blank" rel="noopener noreferrer">Known Limitations (docs/known-limitations.md)</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/docs/routes-and-keys.md" target="_blank" rel="noopener noreferrer">Routes & Keys (docs/routes-and-keys.md)</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/docs/tools.md" target="_blank" rel="noopener noreferrer">Tools & Requirements (docs/tools.md)</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/releases/tag/v1.2.1" target="_blank" rel="noopener noreferrer">Release v1.2.1</a> · <a href="https://arxiv.org/abs/2302.05543" target="_blank" rel="noopener noreferrer">Adding Conditional Control to Text-to-Image Diffusion Models</a></p>

<section class="mfig-lead">
  <div class="mfig-lead-head">
    <span class="card-tag">30 秒重点总览 // AGENT SPRITE FORGE v1.2.1 · MIT</span>
    <p class="mfig-lead-kicker">专为 Claude Code、Codex、Grok 与 Antigravity CLI 打造的五套可安装 Agent Skills——将文字提示、母图与短视频转化为对齐精灵图、分层地图与单文件可玩 HTML 游戏。</p>
    <h3 class="mfig-lead-title">让它能真正走进生产流程的三个架构设计。</h3>
    <p class="mfig-lead-sub">已于 2026-12-30 对照 1,087 个文件的源码核查（14,525 星 · 1,169 Fork · 112 个 Python 脚本 · 7 种 README 语言）。</p>
  </div>
  <div class="mfig-lead-grid">
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg></div>
      <div class="mfig-tag">01 / 五大 AGENT SKILLS</div>
      <h4>模块化游戏美术工作室</h4>
      <p>精灵图、视频抠图、分层地图、统一媒体路由与代码绘制回退集中在 skills/ 下，共享 9 个同步 Python 模块与 7 个 JSON Schema（数据格式契约）。</p>
      <div class="mfig-meta">112 脚本 · 81 参考文档</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v4"/><path d="M12 18v4"/><path d="m4.93 4.93 2.83 2.83"/><path d="m16.24 16.24 2.83 2.83"/><path d="M2 12h4"/><path d="M18 12h4"/><circle cx="12" cy="12" r="3"/></svg></div>
      <div class="mfig-tag">02 / 严格三层路由</div>
      <h4>付费 API → 本地 CLI → 代码</h4>
      <p>route_media.py 依次调度 5 个 API 适配器、3 种本地 CLI 订阅与显式启用的 codeart2d 回退，配合全有或全无的安全写入（绝不半途覆盖好文件）与退出码 0/1/2/3/4。</p>
      <div class="mfig-meta">SHA-256 收据 · 账本</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h4l3-8 4 16 3-8h4"/></svg></div>
      <div class="mfig-tag">03 / 活生生的动态</div>
      <h4>下半身呼吸像素最高达 87%</h4>
      <p>living_idle.py 锁住头与双脚原像素，让头发、护甲与站姿自然呼吸——实测精灵图的下半身移动像素比例由 0% 跃升至 82%–87%。</p>
      <div class="mfig-meta">V1.2.0 / V1.2.1 · 21 PRs</div>
    </div>
  </div>
</section>

<figure class="mfig"><img src="/images/agent-sprite-forge/official-banner.avif" alt="Agent Sprite Forge 官方横幅，显示 Forge Bot 吉祥物与品牌字标" width="1200" height="400" loading="lazy" /><figcaption>Agent Sprite Forge 官方横幅与 Forge Bot 吉祥物。注：横幅副标写着 <em>"Agent Skills for turning prompts into 2D GIFs &amp; sprite sheets"</em>，属 v1.0–v1.2 新增 HD-2D 战斗、活体地图与全身待机前的旧版文案（正如文章封面海报仍保留 v1.0.0 时期的 <code>7K STARS</code> 徽章，而非目前的 14,525 颗星）。来源：<a href="https://github.com/0x0funky/agent-sprite-forge" target="_blank" rel="noopener noreferrer">0x0funky/agent-sprite-forge</a>。</figcaption></figure>

---

## 1. 仓库结构与规模

`0x0funky/agent-sprite-forge` 采用 **MIT（麻省理工学院）许可证**，但授权范围仅涵盖仓库内的代码与文档——**不包含** AI 生成的媒体文件，也**不包含**外部专有展示游戏 [*HUNDRED BONES*（`bones.suixu.ai`）](https://bones.suixu.ai/?lang=en&from=readme-en)。主要运行环境为 **Python 3.10+**，并搭配可选的 **Node 22（JavaScript/MJS 模块运行时）**，以及 [**FFmpeg**](https://ffmpeg.org/)（命令行音视频多面手）与 **Blender 4.2+（免费 3D 渲染软件）**（用于为 **HD-2D**——结合 3D 光影与 2D 像素精灵的风格——Boss 战打光）。

| 指标 | 数值（`2026-12-30` 核查） | 备注 |
| --- | --- | --- |
| **GitHub 星标 / Fork / 未关闭议题** | `14,525` / `1,169` / `26` | 自 `v1.0.0`（`7K STARS` 海报）大幅增长 |
| **最新版本** | `v1.2.1` | GitHub Release 为 `2026-12-29`；`CHANGELOG.md` 标注 `2026-12-30` |
| **仓库总文件数** | `1,087` | 含 `192` 个媒体文件（约 `183 MB`） |
| **Python 脚本 / 参考文档** | `112` / `81` | 分布于 5 个 skill 文件夹中 |
| **共享模块 / JSON Schema** | `9` / `7` | `shared/*.py` 与 `shared/schemas/*.json`，由 `tools/vendor_sync.py` 同步 |
| **工具脚本 / 自动化测试** | `3` / `107 pytest` + `3 Node` | 覆盖契约、排序、路由与格式验证 |
| **README 语言数** | `7` | `EN`、`zh-TW`、`zh-CN`、`JA`、`KO`、`FR`、`VI` |

安装支持四大 **CLI（Command-Line Interface，命令行界面）**与智能体生态：**Claude Code**（通过 `.claude-plugin/plugin.json` 与 `.claude-plugin/marketplace.json` 封装为原生插件）、**Codex**、**Grok** 与 **Antigravity CLI**（`~/.agents/skills`）。安装后，五个 skill 文件夹以相对路径互调脚本，让智能体顺畅串起母图生成、视频抠图、地图编译与引擎导出。

---

## 2. 五大 Agent Skills 与确定性契约

你可以把这五套 skills 想象成**独立游戏美术工作室里的五个专业部门**，共用同一把量尺与同一本收据簿：

<figure class="mfig"><img src="/images/agent-sprite-forge/fig01-five-skills-architecture.svg" alt="Agent Sprite Forge 五大 Skills 架构图：generate2dsprite、video2dsprite、generate2dmap、generate2dmedia 与 codeart2d，通过共享 Python 模块、JSON Schema 与 0 至 4 的确定性退出码连接" width="920" height="420" loading="lazy" /><figcaption><code>0x0funky/agent-sprite-forge</code> 五大 Agent Skills 架构：四套主力产线 skill 加上显式启用才上场的 <code>codeart2d</code> 回退，并由 9 个同步 Python 模块与 7 个 JSON Schema 统一规范。</figcaption></figure>

| Skill | 脚本 | 文档 | 核心职责 | 主要产出 |
| --- | :---: | :---: | --- | --- |
| [`generate2dsprite`](https://github.com/0x0funky/agent-sprite-forge/blob/main/skills/generate2dsprite/SKILL.md) | `29` | `22` | 母图、角色、生物、可破坏部件 Boss、道具、图标、特效、1× 像素风格、绘制招式、全身呼吸待机、32 方向堆叠立体模型与 8 方向小人 | `master.json`、对齐帧、clips v2（60 Hz tick，每秒 60 步计时）、**OKLab**（符合人眼感知的均匀色彩空间）调色盘、Aseprite/Godot 导出 |
| [`video2dsprite`](https://github.com/0x0funky/agent-sprite-forge/blob/main/skills/video2dsprite/SKILL.md) | `21` | `13` | 单张核准母图 → 通过图生视频（一动作一视频）产出完整动作组、柔边抠图（soft-matte chroma keying，柔边背景抠图）、自动对齐、步态循环、重新计时与 HD/像素/hi-bit 后处理 | `animation.json` 3.0、透明 **WebM**（网页透明视频）、封装 **MP4**（iPhone 兼容）、**PNG**（无损位图）回退、`preview_gif.py` |
| [`generate2dmap`](https://github.com/0x0funky/agent-sprite-forge/blob/main/skills/generate2dmap/SKILL.md) | `40` | `21` | 俯视与横版卷轴地图、图块集、道具包、视差层（以不同速度滚动的景深图层）、hi-bit 底图、活体地图、Blender 打光 HD-2D 战斗，以及单文件可玩 **HTML** 网页游戏 | `map_bundle.v2`、碰撞／导航检查、Tiled 1.10 / Godot 4.3+ / **LDtk**（关卡编辑器工具）1.5.3 导出 |
| [`generate2dmedia`](https://github.com/0x0funky/agent-sprite-forge/blob/main/skills/generate2dmedia/SKILL.md) | `9` | `11` | 统一媒体调度层（`route_media.py`）、环境诊断（`forge_doctor.py`）、开销账本（`media_ledger.py`）、5 个付费 **API**（应用程序接口）适配器与 3 条本地 CLI 路径 | 原始 PNG/MP4 与 `job.json`、**SHA-256**（加密文件指纹）收据、`.forge/ledger.jsonl`（每行一条 JSON 记录） |
| [`codeart2d`](https://github.com/0x0funky/agent-sprite-forge/blob/main/skills/codeart2d/SKILL.md) | `13` | `14` | 仅限显式指定（或退出码 `3` 回退）的**最后手段**：PixelSpec **JSON**（用代码描述的像素蓝图）、含 **FK/2-bone IK**（正向／反向运动学）的可移植 **SVG**（矢量图）骨架、`fx.v1` 与接缝验证自动图块（自动衔接邻格边缘的图块） | 精确调色盘帧、`fx-runtime.mjs`、图块清单、`codeart-meta.json` |

### 为什么严格的退出码对 AI 智能体如此重要？

AI 智能体擅长即兴创作，却非常容易默默吞掉坏掉的输出。Agent Sprite Forge 让每个脚本都遵守四条铁律：

1. 从项目根目录运行。
2. **绝不覆盖**已有 `--output-dir`——先在旁边暂存，支持时再原子发布。
3. 标准输出只打印**单行 ASCII JSON（纯文本 JSON）**，让智能体稳定解析。
4. 通过**确定性退出码**回报结果：
   - **`0`**：成功——输出通过检查。
   - **`1`**：失败——未发布任何可用内容。
   - **`2`**：用法错误——参数错误或缺少必填输入。
   - **`3`**：`no-route`——没有可用的 API 密钥或本地 CLI，允许显式回退至 `codeart2d`。
   - **`4`**：已发布供检查，但 **QA（质量保证）状态 = `fail`**——让开发者与智能体直接定位问题，不必盲猜。

---

## 3. 严格三层媒体路由（`route_media.py`）

如果说 `generate2dsprite` 与 `generate2dmap` 是画师，`route_media.py` 就是**工作室调度台**。它在动笔前会先检查用户配置的工具，并严格按照三层顺序派单；所有 API 密钥都存在环境变量或用户配置文件（Linux/macOS 为 `~/.config/agent-sprite-forge/config.json`，Windows 为 `%APPDATA%\agent-sprite-forge\config.json`），绝不放进项目仓库。**为什么这很重要？**这套严格顺序能防止智能体触发意外 API 账单、将密钥误存进 git 仓库，或在未告知的情况下把代码绘制的图形冒充 AI 美术：

<figure class="mfig"><img src="/images/agent-sprite-forge/fig02-media-routing-tiers.svg" alt="route_media.py 三层媒体路由流程图：第一层付费 API（OpenAI、Gemini、xAI、BytePlus ModelArk、fal.ai）、第二层本地 CLI（Codex CLI、Antigravity CLI、Grok CLI ACP），以及仅于显式指定或退出码 3 时启用的第三层 codeart2d 回退" width="920" height="390" loading="lazy" /><figcaption><code>generate2dmedia/route_media.py</code> 的严格三层路由：存在 API 密钥即视为所有者授权；本地 CLI 使用订阅额度而不将密钥写入项目；<code>codeart2d</code> 仅于显式要求或返回退出码 <code>3</code>（<code>no-route</code>）时触发。</figcaption></figure>

| 层级 / 供应商 | 图像能力 | 视频能力 | 已核查备注与限制 |
| --- | --- | --- | --- |
| **第一层 · OpenAI**（`OPENAI_API_KEY`） | 生成／编辑，最多 16 张参考图，原生透明通道（built-in transparency） | — | 默认模型档位：`gpt-image-2.5-sunburst`（目录已列 `2.6`，并标注 `gpt-image-2` 将于 `2027-02-10` 退役） |
| **第一层 · Google Gemini**（`GOOGLE_API_KEY` / `GEMINI_API_KEY`） | 生成／编辑，最多 14 张参考图，含 SynthID（Google 隐形 AI 水印） | — | 默认模型档位：`gemini-3.1-flash-image` / `gemini-3-pro-image` |
| **第一层 · xAI**（`XAI_API_KEY`） | `grok-imagine-image-2.0`（5 张参考图） | `grok-imagine-video-1.5`（1–15 秒，480p–1080p） | 于 `480p`/`720p` 支持锁定尾帧（锁定结尾姿势以便自然循环） |
| **第一层 · BytePlus ModelArk**（`ARK_API_KEY`） | Seedream 5.0（10 张参考图） | Seedance 2.0/2.5（4–15 秒；2.5 最长 30 秒） | 支持锁定尾帧；不支持真实人脸 |
| **第一层 · fal.ai**（`FAL_KEY`） | **仅限参考图编辑**（`generate: false`） | 10 个端点（Kling v3、Veo 3.1、Luma Ray 3.2、MiniMax H3、Wan 3.0、Vidu Q3、LTX-2.5） | 所列视频端点均支持锁定尾帧；禁用纯文生图 |
| **第二层 · 本地 CLI** | Codex CLI `image_gen`（8 参考图）→ Antigravity CLI（`agy`）→ Grok CLI 单次调用 | Grok CLI **ACP（Agent Client Protocol，智能体客户端协议）**模式（6 秒或 10 秒） | `agy` 会将 JPEG 发布为 PNG；Grok ACP **无法锁定尾帧**，且在隔离的 `HOME`/`USERPROFILE` 下运行 |
| **第三层 · `codeart2d`** | PixelSpec / SVG 骨架 / 自动图块 | `fx.v1` 程序化运行时 | 仅限显式指定或退出码 `3`（`no-route`）；一律标注为代码绘制 |

*（重要源码提醒：`capabilities.json` 明确指出**作者并未执行任何付费 API 实测调用**，因为作者没有 API 密钥——请求格式仅依据官方文档编写。）*

---

## 4. 核心工作流：从扁平母图到活生生的游戏世界

Agent Sprite Forge 之所以不只是简单的包装脚本，在于它从 `v0.4.0` 到 `v1.2.1` 逐一击破了 2D 独立开发最常踩的坑：

- **单张母图 → 完整动作组（`v0.4.0`，`2026-10-06`）：** `sprite_set.py` 拿一张核准的角色插画，通过图生视频（每个动作一支视频）、柔边抠图与自动对齐，展开成完整动作库。
- **真正 1× 像素风格与 Hi-Bit 降采样（`v0.6.0`–`v0.7.0`，`2026-11-13` / `2026-12-05`）：** 直接缩图会让利落的线条糊成一团泥。`pixel_look.py` 与 `finish_frames.py hibit` 采用**多数决降采样**——就像每个像素区块由出现最多的颜色胜出——把干净的平涂插画转成 80 像素的 **hi-bit（高细节现代像素艺术）**精灵图与 16 色锁定调色盘。

<figure class="mfig"><img src="/images/agent-sprite-forge/official-hibit-master-to-pixels.avif" alt="Agent Sprite Forge 官方对比图：将干净的无线稿母图转换为 80px hi-bit 像素精灵并提取出 16 色调色盘" width="997" height="420" loading="lazy" /><figcaption>官方 hi-bit 后处理管线：干净的无线稿母图经多数决量化降采样为 80 px hi-bit 精灵图（以 4× 显示），并锁定 16 色调色盘。来源：<a href="https://github.com/0x0funky/agent-sprite-forge" target="_blank" rel="noopener noreferrer">0x0funky/agent-sprite-forge</a>。</figcaption></figure>

- **单文件可玩 HTML 游戏（`v1.0.0`，`2026-12-24`）：** `hd2d_page.py`、`side_view.py` 与 `top_down.py` 将画作与提取出的深度图、光影图编译成自包含的可玩 HTML 网页，涵盖 Blender 打光 HD-2D Boss 战、雨港横版卷轴与活体俯视地图。
- **文字出招、旋转立体件与八方向小人（`v1.1.0`，`2026-12-27`）：**
  - `painted_motion.py` 直接在精灵图自己的像素网格上绘制**关键帧 → 中间帧**，不必依赖视频模型。
  - `solid_forms.py` 把**一张画变成 32 方向堆叠立体模型**（像叠起一叠薄纸板模拟 3D 旋转），并附带可破坏碎片。
  - `eight_ways.py` 产出八方向小人与**法线贴图（normal maps）**——一份看不见的方向凹凸表，告诉游戏引擎每个像素面朝哪里，让火把与法术能真实打亮角色。
- **王牌混合工作流（`v1.1.2`，`2026-12-27`）：** 视频模型擅长自然物理与节奏，图像编辑模型擅长清晰细节。`painted-motion.md` 第 7 节将两者结合：Grok 提供动作草稿视频 → Claude 挑选关键帧，并在网格上把前后脚染成紫／粉红色避免左右脚互换（因为扁平 AI 视频在跨步中途常会混淆前后脚）→ Codex 干净重绘每一帧 → Claude 还原原始配色、脸部、落地线与时间节奏。这类用颜色标记空间位置的概念，呼应了 **ControlNet** 等条件控制技术（参见 [*Adding Conditional Control to Text-to-Image Diffusion Models*](https://arxiv.org/abs/2302.05543)），让重绘模型在落笔前先掌握明确的姿势约束。

<figure class="mfig"><img src="/images/agent-sprite-forge/official-hybrid-workflow.avif" alt="官方四格混合工作流示意图：Grok 动态视频帧、紫粉红腿部标记草稿、Codex 干净重绘以及最终对齐精灵图" width="1200" height="296" loading="lazy" /><figcaption>官方四格混合工作流（<code>painted-motion.md</code> 第 7 节）：(1) Grok 视频提供动作 → (2) 网格上以紫／粉红标记远近脚 → (3) Codex 干净重绘 → (4) 还原原色、脸部、落地线与节奏。来源：<a href="https://github.com/0x0funky/agent-sprite-forge" target="_blank" rel="noopener noreferrer">0x0funky/agent-sprite-forge</a>。</figcaption></figure>

### 全身呼吸待机（`v1.2.0`）与社区打磨（`v1.2.1`）

早期的 AI 待机动画常常像**只会眨眼的雕像**。`living_idle.py` 直接以完成的精灵图为基础重绘全身呼吸：头部与双脚保留原像素，石块或护甲刚性移动，头发、围巾与火焰自然跟随。

<figure class="mfig"><img src="/images/agent-sprite-forge/fig03-living-idle-benchmarks.svg" alt="living_idle.py 下半身移动像素比例柱状图：格斗家由 0% 升至 82%、石巨人由 12% 升至 80%、狼由 0% 升至 87%" width="920" height="360" loading="lazy" /><figcaption><code>living_idle.py</code>（v1.2.0）官方回报的下半身移动像素比例：格斗家（高 101 像素）由 <code>0%</code> 提升至 <code>82%</code>、石巨人（高 190 像素）由 <code>12%</code> 提升至 <code>80%</code>、狼（高 78 像素）由 <code>0%</code> 提升至 <code>87%</code>。</figcaption></figure>

**`v1.2.1`** 合并了来自 **9 位贡献者的 21 项社区 PR（Pull Request，合并请求）**，专注在最省开发时间的细节修补：
- **自然数字排序**（第 `10` 帧排在 `9` 后面，而不是 `1` 后面）。
- 修复 **pingpong（先正播再倒播的循环）`end` 事件与 tick 舍入**、**LDtk 边界格差一错误**，以及 Godot／预览器的图片图层偏移。
- 新增 **`preview_gif.py`**（**GIF** — Graphics Interchange Format 动态预览输出）与更平缓的水面（`"smooth": true`）。
- **视频抠图更快更省内存：** 49 帧 `1280×720` 由 **`9.9s` → `5.9s`**（加速 `1.68×`），`2048×2048` 峰值内存由 **`265 MiB` → `190 MiB`**（下降 `28.3%`）。
- **多语文档扩充：** 新增法文与越南文 **README**（项目说明文档），总语言数达 **7 种**。

---

## 5. 官方 AI 横向对比（`docs/which-ai.md`）

作者于 `2026-12-27` 在 Windows 11 上以 **Codex CLI `0.179`（`GPT-6.3 Astra`）**、**Grok CLI `1.0.104`（`Grok 4.7`）**、**Antigravity CLI `1.6.4`（`Gemini 4 Neon`）**与 **Claude Code（`Claude Opus 5.6`）**进行对比，每招上限 **10 张图与 3 支视频**（不使用付费 API）。由于每种组合**只跑了一次**，请把这些数据视为**能力侧写**，而非统计排名。

### 任务 A：飞踢侧蹴 + 奔跑（`51×90 px` 精灵图）

| 组合 | 分工方式 | 调用量 | 总耗时 | 飞踢产出 | 奔跑产出 |
| --- | --- | --- | :---: | --- | --- |
| **单用 Codex** | 指挥 + 作画 | `6` 张图 | `13 min` | `16` 帧，`0.93 s` | `12` 帧，`0.53 s` |
| **单用 Grok** | 指挥 + 视频 | `3` 支视频（1 未用） | `22 min` | `8` 帧，`0.72 s` | `6` 帧，`0.50 s` |
| **Claude Code + Codex** | Claude 指挥、Codex 作画 | `12` 张图（退件 1） | `101 min` | `13` 帧，`0.98 s` | `12` 帧，`0.60 s` |
| **Claude + Codex + Grok** *（作者首选）* | Grok 动作 → Codex 重绘 → Claude 指挥／修复 | `13` 张图 + `2` 支视频 | `65 min` | `16` 帧，`1.12 s` | `10` 帧，`0.50 s` |

### 任务 B 与任务 C 重点

| 任务 | 组合 | 调用量 | 耗时 | 产出与观察 |
| --- | --- | --- | :---: | --- |
| **任务 B：水獭伐木工** *（一句话提示，待机 + 挥斧）* | 单用 Codex | `5` 张图 | `13 min` | `85×70 px`，`12` 帧重击 |
| **任务 B：水獭伐木工** | 单用 Grok | `6` 张图 + `1` 支视频 | `30 min` | `65×69 px`，`9` 帧重击 |
| **任务 C：机器人重锤** *（`71×68 px` 精灵图）* | Claude + Codex | `10` 张图 | `64 min` | `17` 帧 |
| **任务 C：机器人重锤** | 单用 Codex | `4` 张图 | `8 min` | `10` 帧（全场最快） |
| **任务 C：机器人重锤** | 单用 Antigravity | `2` 张图 | `23 min` | `8` 帧（**生图额度耗尽**——无中间帧） |
| **任务 C：机器人重锤** | 单用 Grok | `1` 支视频 | `20 min` | `6` 帧 |

实战结论非常务实：**日常精灵图单用 Codex 又快又省**，**Grok 最适合当动作参考**（较不适合独立完稿），而当你想花约一小时打磨主角招牌技时，**Claude + Codex + Grok 三方混合流程**的动作质感最强。

---

## 6. 世界地图与游戏引擎整合

除了角色精灵，`generate2dmap` 也能组装包含道具、阴影与碰撞数据的多层俯视与横版卷轴地图，导出给 Tiled 1.10、LDtk 1.5.3 与 Godot 4.3+。下方的 Stoneford 分层预览展示了地面、道具与氛围图层的堆叠效果，Godot 编辑器截图则示范精灵资源导入后的工作环境。

<figure class="mfig"><img src="/images/agent-sprite-forge/official-stoneford-layered.avif" alt="Stoneford 官方俯视分层地图预览，展示地面图块、道具、建筑与氛围光影图层" width="1200" height="800" loading="lazy" /><figcaption>通过 <code>generate2dmap</code> 生成的 Stoneford 官方俯视分层地图预览，分离地面图块、道具、阴影与树冠图层。来源：<a href="https://github.com/0x0funky/agent-sprite-forge" target="_blank" rel="noopener noreferrer">0x0funky/agent-sprite-forge</a>。</figcaption></figure>

<figure class="mfig"><img src="/images/agent-sprite-forge/official-godot-editor.avif" alt="Agent Sprite Forge 精灵图集与元数据导入 Godot 编辑器的官方截图" width="1200" height="711" loading="lazy" /><figcaption>Godot 编辑器整合官方截图。依 <code>docs/known-limitations.md</code> 说明，Godot、LDtk、Aseprite、Phaser、PixiJS 与 Unity 导出目前多为解析层级验证（仅验证文件加载无语法错误；5 组资源仅在 Godot 4.5.1 无 GUI 窗口下执行加载检查，未在完整场景中实际试玩目视）。来源：<a href="https://github.com/0x0funky/agent-sprite-forge" target="_blank" rel="noopener noreferrer">0x0funky/agent-sprite-forge</a>。</figcaption></figure>

---

## 7. 源码核查差异、注意事项与诚实限制

交叉比对源码、**CHANGELOG**（版本变更记录）与 `docs/known-limitations.md` 后，有六项具体差异与限制值得在接入前了解：

1. **官方视觉图仍留有旧版徽章与文案：** `src/playable/film-poster-en.webp`（本文封面图）仍印着 v1.0.0 时期的 **`7K STARS`** 徽章，而仓库截至 `2026-12-30` 已有 **`14,525` 颗星**。同样地，`src/banner.png` 副标仍写着 `"Agent Skills for turning prompts into 2D GIFs & sprite sheets"`，尚未反映后续新增的可玩 HTML 游戏、HD-2D 战斗与活体地图。
2. **`CHANGELOG.md` 语言数过时：** `v1.1.2` 条目仍写 `"in all five languages"`，但 `v1.2.1` 已加入法文与越南文，目前共 **7 种 README 语言**。
3. **`v1.2.1` 日期相差一天：** GitHub Release 显示 `v1.2.1` 发布于 **`2026-12-29`**（推送时间 `2026-12-29T21:19:52Z`），但 `CHANGELOG.md` 将 `v1.2.1` 与 `v1.2.0` 标记为 **`2026-12-30`**（时区偏移所致）。
4. **`capabilities.json` 模型目录落差与未实测 API：** 目录已列出 `gpt-image-2.6-sunburst` / `gpt-image-2.6-flare` 与 `gemini-nano-banana-3`（`2026-12-27` 核查），并提醒 `gpt-image-2` 将于 **`2027-02-10`** 退役，但默认 `tiers.image` 仍指向 `gpt-image-2.5-sunburst` 与 `gemini-3.1-flash-image` / `gemini-3-pro-image`。此外 `fal.ai` 图像模型**仅支持编辑**（`generate: false`），且文件明确警告**作者没有 API 密钥，未曾执行任何付费 API 实测调用**。
5. **仅在 Windows 实测与样本偏小（`docs/known-limitations.md`）：**
   - 开发与测试环境仅限 **Windows 11**（`RTX 4090`、Blender `5.2.5`、Chrome/Edge、Python `3.13`、`ffmpeg 8.0.1`）；**Linux、macOS、Safari、Firefox 与实体手机均未测试**。
   - 引擎导出（Godot 4.3+、LDtk 1.5.3、Aseprite、Phaser、PixiJS、Unity）多数仅完成**解析层级验证**（仅确认文件加载无语法错误；5 组在 Godot `4.5.1` 无 GUI 窗口环境加载，未在完整场景中目视试玩检查）。
   - 视频柔边抠图（soft-matte，柔边绿幕移除）、自动去溢色（auto-despill，清除残留绿／蓝边缘光晕）与循环阈值仅在**一支真实视频**（Ryo 片段）上调校；闪烁度达 **`3.6` 次／帧对**（flips/frame-pair，相邻帧间的像素跳变次数），未达 **`2.0`** 目标值。
   - `solid_forms.py` 与 `eight_ways.py` 在单用 Grok 生图时表现不佳；Antigravity 在任务 C 生 2 张图即耗尽额度；`living_idle.py` 尚未由全新智能体从头实测。
6. **外部游戏许可边界：** [*HUNDRED BONES*（`bones.suixu.ai`）](https://bones.suixu.ai/?lang=en&from=readme-en) 属**专有作品**，代码与美术均**不在**仓库中，也**不受** MIT 许可覆盖。

---

## 8. 快速上手：安装五套 Skills

只要使用已有的本地 CLI 订阅，**无需付费 API 密钥**就能通过 `route_media.py` 的第二层路径启动：

```bash
# 步骤一：安装至 Antigravity CLI (~/.agents/skills)
git clone --depth 1 https://github.com/0x0funky/agent-sprite-forge.git
cp -r agent-sprite-forge/skills/* ~/.agents/skills/

# 步骤二：检查可用工具、本地 CLI 与 API 密钥
python3 ~/.agents/skills/generate2dmedia/scripts/forge_doctor.py
```

若使用 **Claude Code**，可通过 `.claude-plugin/marketplace.json` 以插件市场（plugin marketplace）方式安装；若使用 **Codex** 或 **Grok**，将 `skills/` 下五个文件夹复制或建立软链接（目录快捷方式）至智能体的 skills 目录，准备好 Python 3.10+ 与 **FFmpeg**，仅在需要 Blender 打光 HD-2D Boss 战网页时再另装 Blender 4.2+（免费 3D 渲染软件）即可。

---

## 9. 专有名词与缩写速查表

| 名词 / 缩写 | 白话说明 |
| --- | --- |
| **Agent Skill / `SKILL.md`** | 供 AI 编程助手按需加载的模块化指令与辅助脚本文件夹。 |
| **ACP** | Agent Client Protocol（智能体客户端协议）—— Grok CLI 生成视频时使用的交互模式。 |
| **API / CLI** | 应用程序接口（远程网络服务）／命令行界面（终端工具）。 |
| **Chroma Key / Auto-Despill** | 色键抠图（绿／蓝幕背景移除）与自动去溢色（清除边缘残留的绿／蓝光晕）。 |
| **FK / 2-bone IK** | 正向／反向运动学 —— 以关节角度或目标位置控制角色肢体的骨架运算。 |
| **GIF / PNG / JPEG / WebM / MP4** | 常见图影格式（动态预览、无损静图、压缩照片、网页透明视频、移动端兼容视频）。 |
| **HD-2D** | 将 2D 像素精灵结合现代 3D 光影、景深与阴影的视觉风格。 |
| **Hi-bit** | 高细节现代像素艺术，比经典 8-bit/16-bit 精灵拥有更丰富的色彩与光影层次。 |
| **JSON / JSONL / JSON Schema** | 结构化纯文本数据、每行一条记录的日志格式，以及数据格式验证契约。 |
| **LDtk / Aseprite / Godot / Tiled** | 常见独立 2D 游戏工具：关卡编辑器（LDtk、Tiled）、像素绘图软件（Aseprite）与游戏引擎（Godot）。 |
| **MiB** | Mebibyte —— 二进制内存单位，等于 `1,048,576` 字节（`1,024 KiB`）。 |
| **Normal Map** | 法线贴图 —— 看不见的方向凹凸表，让动态光影能真实打亮平面精灵。 |
| **OKLab** | 符合人眼感知的均匀色彩空间，数值距离更贴近人眼判别的色差。 |
| **QA / PR / MIT** | 质量保证（检查流程）、合并请求（代码贡献）与 MIT 宽松开源许可。 |
| **SHA-256** | 加密文件指纹，用来确认输出文件未被篡改或损坏。 |
| **Sprite Sheet / Stacking** | 将所有动画帧排成单张网格的精灵图集／堆叠多层平面切片以模拟 3D 旋转的技术。 |

<p class="mfig-source-note"><span class="mfig-source-label">全部官方原文来源</span> <a href="https://github.com/0x0funky/agent-sprite-forge" target="_blank" rel="noopener noreferrer">0x0funky/agent-sprite-forge (GitHub)</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/skills/generate2dsprite/SKILL.md" target="_blank" rel="noopener noreferrer">generate2dsprite/SKILL.md</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/skills/video2dsprite/SKILL.md" target="_blank" rel="noopener noreferrer">video2dsprite/SKILL.md</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/skills/generate2dmap/SKILL.md" target="_blank" rel="noopener noreferrer">generate2dmap/SKILL.md</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/skills/generate2dmedia/SKILL.md" target="_blank" rel="noopener noreferrer">generate2dmedia/SKILL.md</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/skills/codeart2d/SKILL.md" target="_blank" rel="noopener noreferrer">codeart2d/SKILL.md</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/docs/which-ai.md" target="_blank" rel="noopener noreferrer">Which AI? (docs/which-ai.md)</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/docs/known-limitations.md" target="_blank" rel="noopener noreferrer">Known Limitations (docs/known-limitations.md)</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/docs/routes-and-keys.md" target="_blank" rel="noopener noreferrer">Routes & Keys (docs/routes-and-keys.md)</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/docs/tools.md" target="_blank" rel="noopener noreferrer">Tools & Requirements (docs/tools.md)</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/releases/tag/v1.2.1" target="_blank" rel="noopener noreferrer">Release v1.2.1</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/releases/tag/v1.2.0" target="_blank" rel="noopener noreferrer">Release v1.2.0</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/releases/tag/v1.1.2" target="_blank" rel="noopener noreferrer">Release v1.1.2</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/releases/tag/v1.1.0" target="_blank" rel="noopener noreferrer">Release v1.1.0</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/releases/tag/v1.0.0" target="_blank" rel="noopener noreferrer">Release v1.0.0</a> · <a href="https://github.com/patch-gg/pixelfx" target="_blank" rel="noopener noreferrer">patch-gg/pixelfx</a> · <a href="https://github.com/rehan-remade/hollow-crown" target="_blank" rel="noopener noreferrer">rehan-remade/hollow-crown</a> · <a href="https://www.spritefusion.com/pixel-art-vfx" target="_blank" rel="noopener noreferrer">Sprite Fusion Pixel Art VFX</a> · <a href="https://arxiv.org/abs/2302.05543" target="_blank" rel="noopener noreferrer">Adding Conditional Control to Text-to-Image Diffusion Models</a> · <a href="https://bones.suixu.ai/?lang=en&from=readme-en" target="_blank" rel="noopener noreferrer">HUNDRED BONES</a> · <a href="https://asf.suixu.ai/?from=readme-en" target="_blank" rel="noopener noreferrer">Agent Sprite Forge Browser Waitlist</a> · <a href="https://ffmpeg.org/" target="_blank" rel="noopener noreferrer">FFmpeg</a></p>
