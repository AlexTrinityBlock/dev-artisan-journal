---
title: "OP Studio v0.11.0 深度解析：用纯 Rust 与 wgpu 统一 2D UI、毫米级 CAD、3D 舞台与 AI 代理的设计编辑器"
description: "拆解 OP Studio（原 OpenPencil）v0.11.0 Clockwork 千机版的技术架构：纯 Rust Jian/wgpu 引擎、标准 .op JSON 格式、四大创作模态、内置 MCP 服务器与 image-to-3d 技能、CLI 自动化，以及本地无头 wgpu 性能探针。"
pubDate: 2026-12-26T15:00:00+01:00
category: "Design"
tags: ["OP Studio", "OpenPencil", "Rust", "wgpu", "3D Design", "CAD", "AI Agents"]
featured: false
author: "Alex.Hsiao"
readTime: "9 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "OP Studio 官方封面美术图，展示统一画布上的移动界面原型、动态时间轴胶囊与浮空 3D 宝塔岛屿"
---

# OP Studio v0.11.0 深度解析：用纯 Rust 与 wgpu 统一 2D UI、毫米级 CAD、3D 舞台与 AI 代理的设计编辑器

多数创意工具会把工作切分成彼此孤立的应用：矢量 UI 留在浏览器内核的编辑器里，毫米级结构图留在 **CAD（计算机辅助设计，Computer-Aided Design）** 软件里，可编辑的 3D 场景交给数字内容创作工具，动态剪辑又得另开时间轴软件。**OP Studio**（原名 **OpenPencil**）选择了相反的路线。它采用宽松的 **MIT 许可证（MIT License）**，以 **Rust** 编写，底层构建在自家纯 Rust UI 框架 **Jian** 与 **`wgpu`**（跨平台 Rust **GPU（图形处理器）** 绘图接口，支持 Metal、Vulkan、DirectX 12 与 **WebGPU**）之上。整个编辑器没有 DOM（文档对象模型）、没有 JavaScript 运行时，也没有 Electron 外壳，却能通过同一套核心编译出桌面端、**WebAssembly（WASM，网页汇编）**、移动端、**CLI（命令行界面，Command-Line Interface）**，以及内置的 **MCP（模型上下文协议，Model Context Protocol）** 服务器。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/ZSeven-W/op-studio" target="_blank" rel="noopener noreferrer">ZSeven-W/op-studio · GitHub</a> · <a href="https://op.zseven.tech" target="_blank" rel="noopener noreferrer">OP Studio 官方网站</a> · <a href="https://github.com/ZSeven-W/op-studio/releases/tag/v0.11.0" target="_blank" rel="noopener noreferrer">v0.11.0 — Clockwork · 千机</a> · <a href="https://github.com/ZSeven-W/op-studio/blob/main/crates/op-ai-skills/skills/knowledge/image-to-3d.md" target="_blank" rel="noopener noreferrer">内置 image-to-3d Skill</a></p>

<figure class="fig">
  <img src="/images/op-studio/official-op-icon.avif" alt="OP Studio 官方应用图标，以蓝紫渐变飘带构成 OP 无限循环造型" width="256" height="256" loading="lazy" />
  <figcaption>图 1 — OP Studio 官方应用图标（收录于 <code>crates/op-host-desktop/assets/icon.png</code>）。来源：<a href="https://github.com/ZSeven-W/op-studio" target="_blank" rel="noopener noreferrer">ZSeven-W/op-studio</a>。</figcaption>
</figure>

---

## 1. 架构总览：一套纯 Rust 核心，五种部署目标

OP Studio 把设计引擎拆分成与平台无关的 Rust crate（`op-editor-core`、`op-editor-ui`、`op-editor-host-core`），可以同时编译至原生平台与 `wasm32`。渲染与布局交由 **`vendor/jian`**（`github.com/ZSeven-W/jian`）处理，窗口系统采用 **`vendor/casement`**（`winit` 的分支版本），而内置 **LLM（大语言模型）** 代理运行时则是 **`vendor/agent`**（`github.com/ZSeven-W/agent-rs`）——一套零 `unsafe` 的纯 Rust 异步代理库。

<figure class="fig">
  <img src="/images/op-studio/fig01-unified-studio-architecture.zh-hans.svg" alt="OP Studio v0.11.0 单色分层架构图，呈现 AI 与代理层、四大统一创作模态、标准 .op JSON 格式、纯 Rust 引擎与部署目标" width="600" height="840" loading="lazy" />
  <figcaption>图 2 — OP Studio v0.11.0 架构分层：AI 代理与 MCP 工具位于四大创作模态上方，数据统一存储为标准 <code>.op</code> JSON，由 Jian（<code>wgpu</code>）无 Electron 渲染，并输出至桌面、WebAssembly/Docker、移动端与 CLI。</figcaption>
</figure>

项目的 Release 编译配置明确以交互流畅度为优先，而非追求最小体积：`strip = true`、`lto = "thin"`、`codegen-units = 1` 与 `opt-level = 3`（刻意保留等级 3 而非 `"s"` 或 `"z"`，以确保绘制、排版与命中测试循环的性能）。

| Crate / 包 | 用途 | 支持 `wasm32` |
| :--- | :--- | :--- |
| **`op-host-desktop`** | 原生桌面可执行文件 `openpencil-desktop`（`winit` + `wgpu`）与 `--serve-web` 后台服务 | 否 |
| **`op-host-web`** | 浏览器端入口（`wasm32` `cdylib`），直接通过 `wgpu` 渲染 | 是 |
| **`op-host-native`** | 桌面与移动端共用的原生宿主库（`WidgetHostNative` + `wgpu` 后端） | 否 |
| **`op-engine-ffi` / `op-engine-jni`** | **C ABI（应用程序二进制接口）** 与 **JNI（Java 原生接口）**，衔接 iOS Metal、Android EGL 与主机光栅壳层 | 否 |
| **`op-host-services` / `op-host-web-server`** | 无头 `serve-web` / MCP 常驻库，以及不含 GL 的轻量 Web 服务器二进制 | 否 |
| **`op-cli`** | 独立的 `op` 命令行工具，供自动化与 **CI（持续集成）** 流程调用 | 否 |
| **`op-collab` / `op-git` / `op-opmerge`** | 基于加密 **Noise/TCP** 传输的 **P2P（点对点）** 实时协作，以及内置 Git clone/branch/pull/push 与节点级三方合并 | 部分 |

在核心引擎外围，`packages/` 也提供只读查看器 **SDK（软件开发工具包）**（`@zseven-w/op-studio-web-sdk`、React 19、Vue 3）、便携式 `op-embedded-canvas` WASM 编辑器、VS Code 扩展（`.vsix`，支持 `.op` 与 `.fig`）、Chrome 页面捕获扩展，以及 Codex、DeepSeek Harness（`op-dsh`）、Qoder 与 Doubao 的集成包。

---

## 2. 从 OpenPencil 更名为 OP Studio 与版本演进

如果你现在搜索 OP Studio，仍会在包名与发行文件名中看到 **OpenPencil**。该项目于 **2026 年 12 月 20 日** 的 **`v0.10.0 — Cloudspire · 云阙`** 正式由 **OpenPencil** 更名为 **OP Studio**，并于 **2026 年 12 月 24 日** 推出最新版本 **`v0.11.0 — Clockwork · 千机`**（根目录 `Cargo.toml` 版本为 `0.11.0`，Rust edition `2021`，`rust-version = "1.94"`）。

<figure class="fig">
  <img src="/images/op-studio/fig02-rebrand-and-release-timeline.zh-hans.svg" alt="从 OpenPencil v0.9.4 经 OP Studio v0.10.0 Cloudspire 更名至 v0.11.0 Clockwork 的八天演进时间轴，并列两项本地无头 wgpu 探针" width="600" height="720" loading="lazy" />
  <figcaption>图 3 — 从 <code>v0.9.4</code>（OpenPencil）到 <code>v0.11.0</code>（Clockwork · 千机）的八天演进里程碑，以及取代官方基准数据表的两项本地无头 <code>wgpu</code> 探针测试。</figcaption>
</figure>

截至 2026 年 12 月 26 日，有两个与版本迁移相关的实际细节值得留意：

- **文件兼容性：** 旧版 OpenPencil 创建的 `.op` 文件在 OP Studio `v0.10+` 中保持兼容。
- **旧名称与 README 差异：** 部分发行文件名仍以 `OpenPencil-` 开头（例如 `OpenPencil-0.11.0-arm64-mac.dmg`）；此外，README 顶部段落仍提到 `Cloudspire · 云阙`，但 GitHub `releases/latest` 与根目录 `Cargo.toml` 已推进至 **`v0.11.0 — Clockwork · 千机`**。

---

## 3. 同一份 `.op` 文档承载四大创作模态

OP Studio 的标准文件格式为 **`.op`**，是一种人类可读、对 Git 友好的 **JSON（JavaScript 对象表示法）** 文档。所有模态都直接写入文档架构中，而非额外外挂二进制文件——例如原生 3D 舞台会存在于一个普通的 `.op` 矩形图层内，其 `explain` 字段以 `op:3d ` 开头并紧接结构化 JSON。

### 3.1 2D 矢量 UI 设计与原型

原有的 OpenPencil 核心完整保留了 UI 设计画布能力：钢笔与布尔运算（并集、差集、交集）、自动布局、框架、约束、对齐辅助线、吸附、多页面文档、变量绑定（颜色、数值、字符串）、主题轴、组件覆盖、Iconify 图标，以及 `DESIGN.md` 风格指南导入。它同时支持导入 **Figma `.fig`** 文件与 HTML／浏览器快照，提供交互页面连线与热点预览，并可导出 **React + Tailwind**、**HTML + CSS**、**Vue**、**Svelte**、**Flutter**、**SwiftUI**、**Jetpack Compose** 与 **React Native** 代码。

### 3.2 原生 3D 舞台（逐件可编辑）

原生 3D 舞台支持六种基础实体（`box`、`sphere`、`cylinder`、`cone`、`torus`、`capsule`）与自定义程序化曲面（`surface.loft` 支持 2–128 层椭圆截面、`surface.sweeps` 与浮雕面板）。格式校验会强制执行以下上限：

- 每个 3D 舞台最多 **256 个零件**（需具备唯一 ID）
- 每个自定义曲面最多 **65,536 个三角形**
- 每个场景最多 **1,600,000 个自定义三角形** 与 **32 MiB**
- **比例约定：** 导出 **GLB（glTF 2.0 二进制 3D 格式）** 时，`100` 舞台单位等于 `1 米`（`1` 单位 = `10 mm`）

<figure class="fig">
  <img src="/images/op-studio/official-3d-stage.avif" alt="深色模式 OP Studio 桌面截图，原生 3D 舞台正在编辑 Demon-Sealing Tower.op，右侧显示 XYZ、FOV、灯光与 Timber 材质检查器" width="1280" height="720" loading="lazy" />
  <figcaption>图 4 — 原生 3D 舞台编辑 <code>Demon-Sealing Tower.op</code>（第 <code>137/210</code> 个零件，选中 <code>Lacquered doors</code>）。右侧检查器提供 XYZ 变换、相机 <strong>FOV（视场角，Field of View）</strong>、灯光与 Timber 材质调整。来源：<a href="https://github.com/ZSeven-W/op-studio/blob/main/docs/3d-stage.md" target="_blank" rel="noopener noreferrer">OP Studio 3D Stage Guide</a>。</figcaption>
</figure>

在 `main` 分支上，3D 舞台进一步支持 **骨骼动画**（关节层级、蒙皮权重、关键帧、混合编辑与含动画 GLB 导出）、**12 种材质表面**（涵盖石材、金、木、釉、丝、毛皮、珍珠等），以及完整的 **PBR（基于物理的渲染，Physically Based Rendering）** 参数（`roughness`、`metallic`、`opacity`、`specular`、`clearcoat`、`coat_roughness`、`sheen`、`sheen_roughness`、`anisotropy`、贴图缩放与镂空）。编辑辅助功能包含层级群组、移动／旋转／缩放轴、**Pat** 局部变形预览，以及具备顶点、边中点与圆心吸附的两点 **Measure distance** 量尺。

### 3.3 毫米级 2D CAD 与联动 3D 实体（`v0.11.0`）

`v0.11.0 — Clockwork · 千机` 新增的 2D CAD 模式直接以毫米为单位，支持精确坐标输入（`25<30`、`@0,25`）、吸附（`F3`）、正交锁定（`F8`）、网格（`G`）与图层（`Y`）。精确编辑涵盖移动、复制、旋转、镜像、偏移（验证上限为 `4,096` 段多段线）、修剪、延伸、圆角与倒角。

<figure class="fig">
  <img src="/images/op-studio/official-cad-linked-panel.avif" alt="浅色模式 OP Studio CAD 截图，展示 linked-panel.op 80x50x3 mm 面板与四个 Ø3.2 mm 孔位，右侧联动 3D 实体体积为 11903.49 mm³" width="1280" height="800" loading="lazy" />
  <figcaption>图 5 — 内置示例 <code>linked-panel.op</code>（<code>80 × 50 × 3 mm</code>，孔距 <code>68 × 38 mm</code> 的四个 <code>Ø3.2 mm</code> 孔洞）的联动平面零件预览。右侧实时计算封闭实体体积（<code>11903.49 mm³</code>）与最小边距（<code>4.4 mm</code>）。来源：<a href="https://github.com/ZSeven-W/op-studio/blob/main/docs/CAD_2D.md" target="_blank" rel="noopener noreferrer">OP Studio 2D CAD Docs</a>。</figcaption>
</figure>

CAD 图纸可直接导出为 **DXF（绘图交换格式）**、**按比例缩放的 PDF（便携式文档格式）**，以及供 3D 打印或查看用的 **STL（立体光刻网格格式）**。更复杂的内置齿轮示例也展示了孔洞与间隙校验能力：

<figure class="fig">
  <img src="/images/op-studio/official-cad-gear.avif" alt="浅色模式 OP Studio CAD 截图，展示 cad-gear.op 24 齿正齿轮、6 mm 键槽与 13 个开孔，联动 3D 实体体积为 53240.746 mm³" width="1280" height="800" loading="lazy" />
  <figcaption>图 6 — 内置示例 <code>cad-gear.op</code>：24 齿正齿轮（<code>104 × 104 × 12 mm</code>、<code>6 mm</code> 键槽、13 个开孔），封闭实体体积 <code>53240.746 mm³</code>，最小间隙 <code>1.545 mm</code>。注意：示例齿形使用直线段，制造前请务必复核公差、材料与负载。来源：<a href="https://github.com/ZSeven-W/op-studio/blob/main/docs/CAD_2D.md" target="_blank" rel="noopener noreferrer">OP Studio 2D CAD Docs</a>。</figcaption>
</figure>

### 3.4 动态图形、音频、视频剪辑与演示文稿（`v0.11.0`）

按下 `M` 可打开时间轴面板。`v0.11.0` 加入了视频片段导入、在播放头分割、双端裁剪、独立拖动重排，以及单段静音与音量调整。内置三组原生程序化着色器预设（`candlesticks_3d`、`spark_burst`、`iridescent_glass`），并支持导出 **MP4**（最长 10 分钟的有限长度片段）、**GIF**、**APNG（动态 PNG）**、**PNG 序列帧**，以及受支持的 **Lottie** 动画。演示文稿（Presentation）功能亦整合在同一工作区内，支持幻灯片模板、侧栏排序、编辑器内直接放映，并可导出为 **PDF**、**独立 HTML**、**可编辑 PPTX（PowerPoint Open XML）** 或 **视频**。

---

## 4. AI 原生工作流：`agent-rs`、`op-mcp` 与内置 `image-to-3d` 技能

OP Studio 把 AI 代理视为第一级操作者，而不只是侧边栏聊天窗口。在**桌面端**中，用户可以选择内置的纯 Rust **`agent-rs`** 运行时（直连 API 供应商），或对接本地 CLI 与 **ACP（代理客户端协议，Agent Client Protocol）** 代理工具，包含 **Claude Code**、**Codex**、**OpenCode** 与 **Copilot**。至于**浏览器端与 Docker 镜像**，则仅支持内置 API 密钥供应商（CLI 与 ACP 仅限原生桌面端；密钥默认保存在同源 `localStorage`，除非启用 `OPENPENCIL_PERSIST_WEB_CREDENTIALS_SERVER=true`）。

内置的 **MCP 服务器**（`op-mcp`）通过 HTTP 或 `stdio` 暴露工具，并区分**完整目录（full）**与**精简目录（lean）**：

- **设计规划：** `get_guidelines`（支持 `{"topic":"image-to-3d"}`）、`get_style_guide_tags`、`get_style_guide`
- **分层页面生成：** `design_skeleton`、`design_content`、`design_refine`
- **3D 建模（仅限完整目录；精简版省略）：** `create_3d_scene`、`get_3d_scene`、`update_3d_scene`
- **导出：** `export_item`、`export_nodes`

针对参考图生成结构化 3D 模型，OP Studio 直接将 **内置 `image-to-3d` 技能** 放在项目仓库的 [`crates/op-ai-skills/skills/knowledge/image-to-3d.md`](https://github.com/ZSeven-W/op-studio/blob/main/crates/op-ai-skills/skills/knowledge/image-to-3d.md)（可用 `op skill:export image-to-3d --out ./skills` 导出）。它引导具备视觉能力的代理将正交前／侧／后视图转换为明确的 `surface.loft` 与 `surface.sweeps` JSON 配方——它不会凭单张图片魔法般自动重建网格，未见的背面与深度仍需推断。项目另提供独立配套仓库 [`ZSeven-W/openpencil-skill`](https://github.com/ZSeven-W/openpencil-skill)（MIT 许可，最后推送于 2026 年 8 月 11 日）。

---

## 5. 安装、Docker 部署与无头 CLI 自动化

在 **macOS**（Homebrew Cask）与 **Windows**（Scoop）上，都能直接安装 OP Studio 与内置 CLI：

```bash
# macOS (Homebrew cask)
brew install --cask op-studio
# 建议使用安装包内置路径，避免与 1Password 的 `op` 命令冲突
"/Applications/OP Studio.app/Contents/MacOS/op" --version
```

```powershell
# Windows (Scoop)
scoop bucket add op-studio https://github.com/zseven-w/scoop-op-studio
scoop install op-studio/op-studio
```

若要通过 **Docker** 运行 WebAssembly 网页宿主（支持 `linux/amd64` 与 `linux/arm64`，`v0.11.0` digest 为 `sha256:ff08abb7d077b0bca9a9aed663de1b789816c64b42a984a9a2e0abac1a8dc781`）：

```bash
docker run -d -p 127.0.0.1:3100:3100 ghcr.io/zseven-w/op-studio-web:v0.11.0
```

> **安全性提醒：** 若将 Docker 网页宿主绑定到局域网（LAN）或 Tailscale IP，端口 `3100` **没有任何登录验证**——任何能连上的用户都能读写文档。请优先绑定 `127.0.0.1`，或仅部署于受信任的私有网络中。

针对脚本化的 3D 与 2D 自动化，`op` CLI 可驱动无头本地常驻服务：

```sh
cargo build --locked -p op-cli -p op-host-desktop
studio_cli() {
  OPENPENCIL_DESKTOP_BIN="$PWD/target/debug/openpencil-desktop" ./target/debug/op --port 43121 "$@"
}
studio_cli start --headless --file study.op
studio_cli 3d create @docs/examples/pendant.json
studio_cli 3d update n1 '{"part":{"id":"drop","clearcoat":0.65,"coat_roughness":0.18},"view":{"yaw":45,"spin":false}}'
studio_cli 3d export n1 --output pendant.glb
studio_cli stop
```

常见 2D 工作流亦支持相同方式：`op import:figma dashboard.fig --out dashboard.op`、`op design @page.json`、`op design:lint`、`op codegen:export --framework react-tailwind --out ./ui` 以及 `op export-deck --output slides.pptx`。

---

## 6. 性能验证：无官方基准数据表，提供两项本地 `wgpu` 探针

为了保持客观可查证，这里明确说明：**OP Studio 在 README、技术文档与 `v0.11.0` 发行说明中均未公布任何官方基准测试（benchmark）数字。** 取而代之的是，项目内置了**两项可复现的本地 GPU 帧时间探针测试**，直接调用真实的无头 `wgpu` 渲染器并执行像素回读，让开发者在自己的硬件上实测：

| 探针测试 | 负载内容 | 输出指标 |
| :--- | :--- | :--- |
| **`large_doc_frame_probe.rs`** | 生成 `100` 个画板、共 `10,100` 个节点 | `mean`、`p50`、`p90` 与 `max` 帧时间（ms） |
| **`model3d_frame_probe.rs`** | 在已保存的 `.op` 模型上执行镜头环绕与未锁定零件旋转 | 3D 环绕与零件旋转帧耗时 |

```sh
# 1. 高密度 2D 画布探针（100 画板、10,100 节点）
cargo test --release -p op-host-native --features desktop-host --test large_doc_frame_probe dense_board_ -- --ignored --nocapture --test-threads=1

# 2. 3D 环绕与零件旋转探针
OP_PERF_3D=docs/examples/native-3d.op cargo test --release -p op-host-native --features desktop-host --test model3d_frame_probe -- --ignored --nocapture
```

在定性改进方面，`v0.11.0` 发行说明指出三项 GPU 优化：方向性色彩捕获场景会复用网格数据并在 GPU 上混合邻近视角、点选拾取会跳过射线外的零件，以及拖动期间会保留未变更的画板并在缩放时复用边缘像素。

---

## 7. 采用前需要注意的限制

- **`op` 可执行文件名称冲突：** 在 macOS 与 Linux 上，独立安装的 `op` CLI 会与 **1Password CLI** 同名；若两者并存，请改用 `"/Applications/OP Studio.app/Contents/MacOS/op"`。
- **Windows 杀毒误报：** 尚未广泛分发的 Windows 安装包可能触发启发式警告，建议搭配 `gh attestation verify <file> --repo ZSeven-W/op-studio` 与 `SHA256SUMS.txt` 校验。
- **CAD 示例公差提醒：** 内置齿轮示例齿形采用直线段，实际加工制造前请自行确认公差、材质与结构负载。
- **路线图未完成项：** 插件系统（Plugin system）在项目路线图中仍为未勾选状态。
- **Web 宿主 AI 限制：** Docker 与浏览器版本仅支持内置 API 密钥供应商，无法调用本地 Claude Code、Codex、OpenCode 或 Copilot CLI／ACP。

<p class="mfig-source-note"><span class="mfig-source-label">REFERENCES &amp; PRIMARY LINKS</span> <a href="https://github.com/ZSeven-W/op-studio" target="_blank" rel="noopener noreferrer">ZSeven-W/op-studio</a> · <a href="https://op.zseven.tech" target="_blank" rel="noopener noreferrer">op.zseven.tech</a> · <a href="https://github.com/ZSeven-W/op-studio/releases/tag/v0.11.0" target="_blank" rel="noopener noreferrer">v0.11.0 Clockwork</a> · <a href="https://github.com/ZSeven-W/op-studio/releases/tag/v0.10.0" target="_blank" rel="noopener noreferrer">v0.10.0 Cloudspire</a> · <a href="https://github.com/ZSeven-W/op-studio/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">MIT License</a> · <a href="https://formulae.brew.sh/cask/op-studio" target="_blank" rel="noopener noreferrer">Homebrew Cask</a> · <a href="https://github.com/ZSeven-W/op-studio/blob/main/crates/op-ai-skills/skills/knowledge/image-to-3d.md" target="_blank" rel="noopener noreferrer">image-to-3d Skill</a> · <a href="https://github.com/ZSeven-W/openpencil-skill" target="_blank" rel="noopener noreferrer">openpencil-skill Repo</a> · <a href="https://github.com/ZSeven-W/jian" target="_blank" rel="noopener noreferrer">Jian UI Framework</a> · <a href="https://github.com/ZSeven-W/agent-rs" target="_blank" rel="noopener noreferrer">agent-rs Runtime</a> · <a href="https://github.com/ZSeven-W/op-studio/blob/main/docs/NATIVE_3D.md" target="_blank" rel="noopener noreferrer">NATIVE_3D.md</a> · <a href="https://github.com/ZSeven-W/op-studio/blob/main/docs/3d-stage.md" target="_blank" rel="noopener noreferrer">3d-stage.md</a> · <a href="https://github.com/ZSeven-W/op-studio/blob/main/docs/CAD_2D.md" target="_blank" rel="noopener noreferrer">CAD_2D.md</a> · <a href="https://github.com/ZSeven-W/op-studio/blob/main/docs/MOTION_GRAPHICS.md" target="_blank" rel="noopener noreferrer">MOTION_GRAPHICS.md</a> · <a href="https://github.com/ZSeven-W/op-studio/blob/main/crates/op-cli/src/usage.txt" target="_blank" rel="noopener noreferrer">CLI usage.txt</a> · <a href="https://github.com/ZSeven-W/op-studio/blob/main/crates/op-host-native/tests/large_doc_frame_probe.rs" target="_blank" rel="noopener noreferrer">large_doc_frame_probe.rs</a> · <a href="https://github.com/ZSeven-W/op-studio/blob/main/crates/op-host-native/tests/model3d_frame_probe.rs" target="_blank" rel="noopener noreferrer">model3d_frame_probe.rs</a> · <a href="https://github.com/ZSeven-W/op-studio/blob/main/docs/security/antivirus-false-positives.md" target="_blank" rel="noopener noreferrer">Antivirus False-Positive Guide</a> · <a href="https://github.com/ZSeven-W/op-studio/blob/main/docs/security/p2p-collaboration-threat-model.md" target="_blank" rel="noopener noreferrer">P2P Threat Model</a></p>
