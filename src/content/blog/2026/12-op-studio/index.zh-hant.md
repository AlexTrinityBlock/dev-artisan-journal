---
title: "OP Studio v0.11.0 深度解析：用純 Rust 與 wgpu 統一 2D UI、公釐級 CAD、3D 舞台與 AI 代理的設計編輯器"
description: "拆解 OP Studio（原 OpenPencil）v0.11.0 Clockwork 千機版的技術架構：純 Rust Jian/wgpu 引擎、標準 .op JSON 格式、四大創作模態、內建 MCP 伺服器與 image-to-3d 技能、CLI 自動化，以及本機無頭 wgpu 效能探針。"
pubDate: 2026-12-26T15:00:00+01:00
category: "Design"
tags: ["OP Studio", "OpenPencil", "Rust", "wgpu", "3D Design", "CAD", "AI Agents"]
featured: false
author: "Alex.Hsiao"
readTime: "9 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "OP Studio 官方封面美術圖，展示統一畫布上的行動介面原型、動態時間軸膠囊與浮空 3D 寶塔島嶼"
---

# OP Studio v0.11.0 深度解析：用純 Rust 與 wgpu 統一 2D UI、公釐級 CAD、3D 舞台與 AI 代理的設計編輯器

多數創意工具會把工作切分成彼此孤立的應用程式：向量 UI 留在瀏覽器架構的編輯器裡，公釐級機構圖留在 **CAD（電腦輔助設計，Computer-Aided Design）** 軟體裡，可編輯的 3D 場景交給數位內容創作工具，動態剪輯又得另開時間軸軟體。**OP Studio**（原名 **OpenPencil**）選擇了相反的路線。它採用寬鬆的 **MIT 授權條款（MIT License）**，以 **Rust** 撰寫，底層建構在自家純 Rust UI 框架 **Jian** 與 **`wgpu`**（跨平台 Rust **GPU（圖形處理器）** 繪圖介面，支援 Metal、Vulkan、DirectX 12 與 **WebGPU**）之上。整個編輯器沒有 DOM（文件物件模型）、沒有 JavaScript 執行期，也沒有 Electron 外殼，卻能透過同一套核心編譯出桌面版、**WebAssembly（WASM，網頁組合語言）**、行動裝置、**CLI（命令列介面，Command-Line Interface）**，以及內建的 **MCP（模型上下文協定，Model Context Protocol）** 伺服器。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/ZSeven-W/op-studio" target="_blank" rel="noopener noreferrer">ZSeven-W/op-studio · GitHub</a> · <a href="https://op.zseven.tech" target="_blank" rel="noopener noreferrer">OP Studio 官方網站</a> · <a href="https://github.com/ZSeven-W/op-studio/releases/tag/v0.11.0" target="_blank" rel="noopener noreferrer">v0.11.0 — Clockwork · 千机</a> · <a href="https://github.com/ZSeven-W/op-studio/blob/main/crates/op-ai-skills/skills/knowledge/image-to-3d.md" target="_blank" rel="noopener noreferrer">內建 image-to-3d Skill</a></p>

<figure class="fig">
  <img src="/images/op-studio/official-op-icon.avif" alt="OP Studio 官方應用程式圖示，以藍紫漸層緞帶構成 OP 無限迴圈造型" width="256" height="256" loading="lazy" />
  <figcaption>圖 1 — OP Studio 官方應用程式圖示（收錄於 <code>crates/op-host-desktop/assets/icon.png</code>）。來源：<a href="https://github.com/ZSeven-W/op-studio" target="_blank" rel="noopener noreferrer">ZSeven-W/op-studio</a>。</figcaption>
</figure>

---

## 1. 架構總覽：一套純 Rust 核心，五種部署目標

OP Studio 把設計引擎拆分成與平台無關的 Rust crate（`op-editor-core`、`op-editor-ui`、`op-editor-host-core`），可以同時編譯至原生平台與 `wasm32`。渲染與版面配置交由 **`vendor/jian`**（`github.com/ZSeven-W/jian`）處理，視窗系統採用 **`vendor/casement`**（`winit` 的分支版本），而內建 **LLM（大型語言模型）** 代理執行期則是 **`vendor/agent`**（`github.com/ZSeven-W/agent-rs`）——一套零 `unsafe` 的純 Rust 非同步代理程式庫。

<figure class="fig">
  <img src="/images/op-studio/fig01-unified-studio-architecture.zh-hant.svg" alt="OP Studio v0.11.0 單色分層架構圖，呈現 AI 與代理層、四大統一創作模態、標準 .op JSON 格式、純 Rust 引擎與部署目標" width="600" height="840" loading="lazy" />
  <figcaption>圖 2 — OP Studio v0.11.0 架構分層：AI 代理與 MCP 工具位於四大創作模態上方，資料統一儲存為標準 <code>.op</code> JSON，由 Jian（<code>wgpu</code>）無 Electron 渲染，並輸出至桌面、WebAssembly/Docker、行動裝置與 CLI。</figcaption>
</figure>

專案的 Release 編譯設定明確以互動流暢度為優先，而非追求最小體積：`strip = true`、`lto = "thin"`、`codegen-units = 1` 與 `opt-level = 3`（刻意保留等級 3 而非 `"s"` 或 `"z"`，以確保繪製、排版與命中測試迴圈的效能）。

| Crate / 套件 | 用途 | 支援 `wasm32` |
| :--- | :--- | :--- |
| **`op-host-desktop`** | 原生桌面執行檔 `openpencil-desktop`（`winit` + `wgpu`）與 `--serve-web` 背景服務 | 否 |
| **`op-host-web`** | 瀏覽器端入口（`wasm32` `cdylib`），直接透過 `wgpu` 渲染 | 是 |
| **`op-host-native`** | 桌面與行動裝置共用的原生宿主函式庫（`WidgetHostNative` + `wgpu` 後端） | 否 |
| **`op-engine-ffi` / `op-engine-jni`** | **C ABI（應用程式二進位介面）** 與 **JNI（Java 原生介面）**，串接 iOS Metal、Android EGL 與主機點陣殼層 | 否 |
| **`op-host-services` / `op-host-web-server`** | 無頭 `serve-web` / MCP 常駐函式庫，以及不含 GL 的輕量 Web 伺服器執行檔 | 否 |
| **`op-cli`** | 獨立的 `op` 命令列工具，供自動化與 **CI（持續整合）** 流程呼叫 | 否 |
| **`op-collab` / `op-git` / `op-opmerge`** | 基於加密 **Noise/TCP** 傳輸的 **P2P（點對點）** 即時協作，以及內建 Git clone/branch/pull/push 與節點級三方合併 | 部分 |

在核心引擎外圍，`packages/` 也提供唯讀檢視器 **SDK（軟體開發套件）**（`@zseven-w/op-studio-web-sdk`、React 19、Vue 3）、可攜式 `op-embedded-canvas` WASM 編輯器、VS Code 擴充套件（`.vsix`，支援 `.op` 與 `.fig`）、Chrome 頁面擷取擴充功能，以及 Codex、DeepSeek Harness（`op-dsh`）、Qoder 與 Doubao 的整合套件。

---

## 2. 從 OpenPencil 更名為 OP Studio 與版本演進

若你目前搜尋 OP Studio，仍會在套件名稱與發行檔名中看到 **OpenPencil**。該專案於 **2026 年 12 月 20 日** 的 **`v0.10.0 — Cloudspire · 云阙`** 正式由 **OpenPencil** 更名為 **OP Studio**，並於 **2026 年 12 月 24 日** 推出最新版本 **`v0.11.0 — Clockwork · 千机`**（根目錄 `Cargo.toml` 版本為 `0.11.0`，Rust edition `2021`，`rust-version = "1.94"`）。

<figure class="fig">
  <img src="/images/op-studio/fig02-rebrand-and-release-timeline.zh-hant.svg" alt="從 OpenPencil v0.9.4 經 OP Studio v0.10.0 Cloudspire 更名至 v0.11.0 Clockwork 的八天演進時間軸，並列兩項本機無頭 wgpu 探針" width="600" height="720" loading="lazy" />
  <figcaption>圖 3 — 從 <code>v0.9.4</code>（OpenPencil）到 <code>v0.11.0</code>（Clockwork · 千机）的八天演進里程碑，以及取代官方基準數據表的兩項本機無頭 <code>wgpu</code> 探針測試。</figcaption>
</figure>

截至 2026 年 12 月 26 日，有兩個與版本遷移相關的實務細節值得留意：

- **檔案相容性：** 舊版 OpenPencil 建立的 `.op` 檔案在 OP Studio `v0.10+` 中維持相容。
- **舊名稱與 README 落差：** 部分發行檔名仍以 `OpenPencil-` 開頭（例如 `OpenPencil-0.11.0-arm64-mac.dmg`）；此外，README 頂端段落仍提到 `Cloudspire · 云阙`，但 GitHub `releases/latest` 與根目錄 `Cargo.toml` 已推進至 **`v0.11.0 — Clockwork · 千机`**。

---

## 3. 同一份 `.op` 文件承載四大創作模態

OP Studio 的標準檔案格式為 **`.op`**，是一種人類可讀、對 Git 友善的 **JSON（JavaScript 物件表示法）** 文件。所有模態都直接寫入文件架構中，而非額外外掛二進位檔——例如原生 3D 舞台會存在於一個普通的 `.op` 矩形圖層內，其 `explain` 欄位以 `op:3d ` 開頭並緊接結構化 JSON。

### 3.1 2D 向量 UI 設計與原型

原有的 OpenPencil 核心完整保留了 UI 設計畫布能力：鋼筆與布林運算（聯集、差集、交集）、自動排版、框架、約束、對齊輔助線、吸附、多頁面文件、變數綁定（顏色、數值、字串）、主題軸、元件覆寫、Iconify 圖示，以及 `DESIGN.md` 風格指南匯入。它同時支援匯入 **Figma `.fig`** 檔案與 HTML／瀏覽器快照，提供互動畫面連線與熱點預覽，並可匯出 **React + Tailwind**、**HTML + CSS**、**Vue**、**Svelte**、**Flutter**、**SwiftUI**、**Jetpack Compose** 與 **React Native** 程式碼。

### 3.2 原生 3D 舞台（逐件可編輯）

原生 3D 舞台支援六種基礎實體（`box`、`sphere`、`cylinder`、`cone`、`torus`、`capsule`）與自訂程序化曲面（`surface.loft` 支援 2–128 層橢圓截面、`surface.sweeps` 與浮雕面板）。格式驗證會強制執行以下上限：

- 每個 3D 舞台最多 **256 個零件**（需具備唯一 ID）
- 每個自訂曲面最多 **65,536 個三角形**
- 每個場景最多 **1,600,000 個自訂三角形** 與 **32 MiB**
- **比例慣例：** 匯出 **GLB（glTF 2.0 二進位 3D 格式）** 時，`100` 舞台單位等於 `1 公尺`（`1` 單位 = `10 mm`）

<figure class="fig">
  <img src="/images/op-studio/official-3d-stage.avif" alt="深色模式 OP Studio 桌面截圖，原生 3D 舞台正在編輯 Demon-Sealing Tower.op，右側顯示 XYZ、FOV、燈光與 Timber 材質檢查器" width="1280" height="720" loading="lazy" />
  <figcaption>圖 4 — 原生 3D 舞台編輯 <code>Demon-Sealing Tower.op</code>（第 <code>137/210</code> 個零件，選取 <code>Lacquered doors</code>）。右側檢查器提供 XYZ 變換、相機 <strong>FOV（視角，Field of View）</strong>、燈光與 Timber 材質調整。來源：<a href="https://github.com/ZSeven-W/op-studio/blob/main/docs/3d-stage.md" target="_blank" rel="noopener noreferrer">OP Studio 3D Stage Guide</a>。</figcaption>
</figure>

在 `main` 分支上，3D 舞台進一步支援 **骨骼動畫**（關節階層、蒙皮權重、關鍵影格、混合編輯與含動畫 GLB 匯出）、**12 種材質表面**（涵蓋石材、金、木、釉、絲、毛皮、珍珠等），以及完整的 **PBR（基於物理的渲染，Physically Based Rendering）** 參數（`roughness`、`metallic`、`opacity`、`specular`、`clearcoat`、`coat_roughness`、`sheen`、`sheen_roughness`、`anisotropy`、貼圖縮放與鏤空）。編輯輔助功能包含階層群組、移動／旋轉／縮放軸、**Pat** 局部變形預覽，以及具備頂點、邊中點與圓心吸附的兩點 **Measure distance** 量尺。

### 3.3 公釐級 2D CAD 與連動 3D 實體（`v0.11.0`）

`v0.11.0 — Clockwork · 千机` 新增的 2D CAD 模式直接以公釐為單位，支援精確座標輸入（`25<30`、`@0,25`）、吸附（`F3`）、正交鎖定（`F8`）、格線（`G`）與圖層（`Y`）。精確編輯涵蓋移動、複製、旋轉、鏡射、偏移（驗證上限為 `4,096` 段聚合線）、修剪、延伸、圓角與倒角。

<figure class="fig">
  <img src="/images/op-studio/official-cad-linked-panel.avif" alt="淺色模式 OP Studio CAD 截圖，展示 linked-panel.op 80x50x3 mm 面板與四個 Ø3.2 mm 孔位，右側連動 3D 實體體積為 11903.49 mm³" width="1280" height="800" loading="lazy" />
  <figcaption>圖 5 — 內建範例 <code>linked-panel.op</code>（<code>80 × 50 × 3 mm</code>，孔距 <code>68 × 38 mm</code> 的四個 <code>Ø3.2 mm</code> 孔洞）之連動平面零件預覽。右側即時計算封閉實體體積（<code>11903.49 mm³</code>）與最小邊距（<code>4.4 mm</code>）。來源：<a href="https://github.com/ZSeven-W/op-studio/blob/main/docs/CAD_2D.md" target="_blank" rel="noopener noreferrer">OP Studio 2D CAD Docs</a>。</figcaption>
</figure>

CAD 圖面可直接匯出為 **DXF（繪圖交換格式）**、**依比例縮放的 PDF（可攜式文件格式）**，以及供 3D 列印或檢視用的 **STL（立體光刻網格格式）**。更複雜的內建齒輪範例也展示了孔洞與間隙驗證能力：

<figure class="fig">
  <img src="/images/op-studio/official-cad-gear.avif" alt="淺色模式 OP Studio CAD 截圖，展示 cad-gear.op 24 齒正齒輪、6 mm 鍵槽與 13 個開孔，連動 3D 實體體積為 53240.746 mm³" width="1280" height="800" loading="lazy" />
  <figcaption>圖 6 — 內建範例 <code>cad-gear.op</code>：24 齒正齒輪（<code>104 × 104 × 12 mm</code>、<code>6 mm</code> 鍵槽、13 個開孔），封閉實體體積 <code>53240.746 mm³</code>，最小間隙 <code>1.545 mm</code>。注意：範例齒形使用直線段，製造前請務必覆核公差、材料與負載。來源：<a href="https://github.com/ZSeven-W/op-studio/blob/main/docs/CAD_2D.md" target="_blank" rel="noopener noreferrer">OP Studio 2D CAD Docs</a>。</figcaption>
</figure>

### 3.4 動態圖形、音訊、影片剪輯與簡報（`v0.11.0`）

按下 `M` 可開啟時間軸面板。`v0.11.0` 加入了影片片段匯入、於播放頭分割、雙端裁切、獨立拖曳重排，以及單段靜音與音量調整。內建三組原生程序化著色器預設（`candlesticks_3d`、`spark_burst`、`iridescent_glass`），並支援匯出 **MP4**（最長 10 分鐘的有限長度片段）、**GIF**、**APNG（動態 PNG）**、**PNG 序列圖**，以及受支援的 **Lottie** 動畫。簡報（Presentation）功能亦整合在同一工作區內，支援投影片範本、側欄排序、編輯器內直接播放，並可匯出為 **PDF**、**獨立 HTML**、**可編輯 PPTX（PowerPoint Open XML）** 或 **影片**。

---

## 4. AI 原生工作流：`agent-rs`、`op-mcp` 與內建 `image-to-3d` 技能

OP Studio 把 AI 代理視為第一級操作者，而不只是側邊欄聊天視窗。在**桌面版**中，使用者可以選擇內建的純 Rust **`agent-rs`** 執行期（直連 API 供應商），或串接本機 CLI 與 **ACP（代理用戶端協定，Agent Client Protocol）** 代理工具，包含 **Claude Code**、**Codex**、**OpenCode** 與 **Copilot**。至於**瀏覽器版與 Docker 映像**，則僅支援內建 API 金鑰供應商（CLI 與 ACP 僅限原生桌面版；金鑰預設保存於同源 `localStorage`，除非啟用 `OPENPENCIL_PERSIST_WEB_CREDENTIALS_SERVER=true`）。

內建的 **MCP 伺服器**（`op-mcp`）透過 HTTP 或 `stdio` 暴露工具，並區分**完整目錄（full）**與**精簡目錄（lean）**：

- **設計規劃：** `get_guidelines`（支援 `{"topic":"image-to-3d"}`）、`get_style_guide_tags`、`get_style_guide`
- **分層頁面生成：** `design_skeleton`、`design_content`、`design_refine`
- **3D 建模（僅限完整目錄；精簡版省略）：** `create_3d_scene`、`get_3d_scene`、`update_3d_scene`
- **匯出：** `export_item`、`export_nodes`

針對參考圖生成結構化 3D 模型，OP Studio 直接將 **內建 `image-to-3d` 技能** 放在專案倉庫的 [`crates/op-ai-skills/skills/knowledge/image-to-3d.md`](https://github.com/ZSeven-W/op-studio/blob/main/crates/op-ai-skills/skills/knowledge/image-to-3d.md)（可用 `op skill:export image-to-3d --out ./skills` 匯出）。它引導具備視覺能力的代理將正交前／側／後視圖轉換為明確的 `surface.loft` 與 `surface.sweeps` JSON 配方——它不會憑單張圖片魔法般自動重建網格，未見的背面與深度仍需推論。專案另提供獨立配套倉庫 [`ZSeven-W/openpencil-skill`](https://github.com/ZSeven-W/openpencil-skill)（MIT 授權，最後推送於 2026 年 8 月 11 日）。

---

## 5. 安裝、Docker 部署與無頭 CLI 自動化

在 **macOS**（Homebrew Cask）與 **Windows**（Scoop）上，都能直接安裝 OP Studio 與內建 CLI：

```bash
# macOS (Homebrew cask)
brew install --cask op-studio
# 建議使用套件內建路徑，避免與 1Password 的 `op` 命令衝突
"/Applications/OP Studio.app/Contents/MacOS/op" --version
```

```powershell
# Windows (Scoop)
scoop bucket add op-studio https://github.com/zseven-w/scoop-op-studio
scoop install op-studio/op-studio
```

若要透過 **Docker** 執行 WebAssembly 網頁宿主（支援 `linux/amd64` 與 `linux/arm64`，`v0.11.0` digest 為 `sha256:ff08abb7d077b0bca9a9aed663de1b789816c64b42a984a9a2e0abac1a8dc781`）：

```bash
docker run -d -p 127.0.0.1:3100:3100 ghcr.io/zseven-w/op-studio-web:v0.11.0
```

> **安全性提醒：** 若將 Docker 網頁宿主綁定到區網（LAN）或 Tailscale IP，連接埠 `3100` **沒有任何登入驗證**——任何能連線的使用者都能讀寫文件。請優先綁定 `127.0.0.1`，或僅部署於受信任的私有網路中。

針對腳本化的 3D 與 2D 自動化，`op` CLI 可驅動無頭本機常駐服務：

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

常見 2D 工作流亦支援相同方式：`op import:figma dashboard.fig --out dashboard.op`、`op design @page.json`、`op design:lint`、`op codegen:export --framework react-tailwind --out ./ui` 以及 `op export-deck --output slides.pptx`。

---

## 6. 效能驗證：無官方基準數據表，提供兩項本機 `wgpu` 探針

為了保持客觀可查證，這裡明確說明：**OP Studio 在 README、技術文件與 `v0.11.0` 發行說明中皆未公布任何官方基準測試（benchmark）數字。** 取而代之的是，專案內建了**兩項可重現的本機 GPU 影格時間探針測試**，直接呼叫真實的無頭 `wgpu` 渲染器並執行像素回讀，讓開發者在自己的硬體上實測：

| 探針測試 | 負載內容 | 輸出指標 |
| :--- | :--- | :--- |
| **`large_doc_frame_probe.rs`** | 生成 `100` 個畫板、共 `10,100` 個節點 | `mean`、`p50`、`p90` 與 `max` 影格時間（ms） |
| **`model3d_frame_probe.rs`** | 在已儲存的 `.op` 模型上執行鏡頭環繞與未鎖定零件旋轉 | 3D 環繞與零件旋轉影格耗時 |

```sh
# 1. 高密度 2D 畫布探針（100 畫板、10,100 節點）
cargo test --release -p op-host-native --features desktop-host --test large_doc_frame_probe dense_board_ -- --ignored --nocapture --test-threads=1

# 2. 3D 環繞與零件旋轉探針
OP_PERF_3D=docs/examples/native-3d.op cargo test --release -p op-host-native --features desktop-host --test model3d_frame_probe -- --ignored --nocapture
```

在質化改進方面，`v0.11.0` 發行說明指出三項 GPU 最佳化：方向性色彩擷取場景會重用網格資料並在 GPU 上混合鄰近視角、點選拾取會略過射線外的零件，以及拖曳期間會保留未變更的畫板並在縮放時重用邊緣像素。

---

## 7. 採用前需要注意的限制

- **`op` 執行檔名稱衝突：** 在 macOS 與 Linux 上，獨立安裝的 `op` CLI 會與 **1Password CLI** 同名；若兩者並存，請改用 `"/Applications/OP Studio.app/Contents/MacOS/op"`。
- **Windows 防毒誤判：** 尚未廣泛散布的 Windows 安裝檔可能觸發啟發式警告，建議搭配 `gh attestation verify <file> --repo ZSeven-W/op-studio` 與 `SHA256SUMS.txt` 驗證。
- **CAD 範例公差警語：** 內建齒輪範例齒形採用直線段，實際加工製造前請自行確認公差、材質與結構負載。
- **路線圖未完成項目：** 外掛系統（Plugin system）在專案路線圖中仍為未勾選狀態。
- **Web 宿主 AI 限制：** Docker 與瀏覽器版本僅支援內建 API 金鑰供應商，無法調用本機 Claude Code、Codex、OpenCode 或 Copilot CLI／ACP。

<p class="mfig-source-note"><span class="mfig-source-label">REFERENCES &amp; PRIMARY LINKS</span> <a href="https://github.com/ZSeven-W/op-studio" target="_blank" rel="noopener noreferrer">ZSeven-W/op-studio</a> · <a href="https://op.zseven.tech" target="_blank" rel="noopener noreferrer">op.zseven.tech</a> · <a href="https://github.com/ZSeven-W/op-studio/releases/tag/v0.11.0" target="_blank" rel="noopener noreferrer">v0.11.0 Clockwork</a> · <a href="https://github.com/ZSeven-W/op-studio/releases/tag/v0.10.0" target="_blank" rel="noopener noreferrer">v0.10.0 Cloudspire</a> · <a href="https://github.com/ZSeven-W/op-studio/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">MIT License</a> · <a href="https://formulae.brew.sh/cask/op-studio" target="_blank" rel="noopener noreferrer">Homebrew Cask</a> · <a href="https://github.com/ZSeven-W/op-studio/blob/main/crates/op-ai-skills/skills/knowledge/image-to-3d.md" target="_blank" rel="noopener noreferrer">image-to-3d Skill</a> · <a href="https://github.com/ZSeven-W/openpencil-skill" target="_blank" rel="noopener noreferrer">openpencil-skill Repo</a> · <a href="https://github.com/ZSeven-W/jian" target="_blank" rel="noopener noreferrer">Jian UI Framework</a> · <a href="https://github.com/ZSeven-W/agent-rs" target="_blank" rel="noopener noreferrer">agent-rs Runtime</a> · <a href="https://github.com/ZSeven-W/op-studio/blob/main/docs/NATIVE_3D.md" target="_blank" rel="noopener noreferrer">NATIVE_3D.md</a> · <a href="https://github.com/ZSeven-W/op-studio/blob/main/docs/3d-stage.md" target="_blank" rel="noopener noreferrer">3d-stage.md</a> · <a href="https://github.com/ZSeven-W/op-studio/blob/main/docs/CAD_2D.md" target="_blank" rel="noopener noreferrer">CAD_2D.md</a> · <a href="https://github.com/ZSeven-W/op-studio/blob/main/docs/MOTION_GRAPHICS.md" target="_blank" rel="noopener noreferrer">MOTION_GRAPHICS.md</a> · <a href="https://github.com/ZSeven-W/op-studio/blob/main/crates/op-cli/src/usage.txt" target="_blank" rel="noopener noreferrer">CLI usage.txt</a> · <a href="https://github.com/ZSeven-W/op-studio/blob/main/crates/op-host-native/tests/large_doc_frame_probe.rs" target="_blank" rel="noopener noreferrer">large_doc_frame_probe.rs</a> · <a href="https://github.com/ZSeven-W/op-studio/blob/main/crates/op-host-native/tests/model3d_frame_probe.rs" target="_blank" rel="noopener noreferrer">model3d_frame_probe.rs</a> · <a href="https://github.com/ZSeven-W/op-studio/blob/main/docs/security/antivirus-false-positives.md" target="_blank" rel="noopener noreferrer">Antivirus False-Positive Guide</a> · <a href="https://github.com/ZSeven-W/op-studio/blob/main/docs/security/p2p-collaboration-threat-model.md" target="_blank" rel="noopener noreferrer">P2P Threat Model</a></p>
