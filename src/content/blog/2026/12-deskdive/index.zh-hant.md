---
title: "DeskDive v0.4.2：以原生 Rust 打造的 OpenAI Skydive 開源替代方案"
description: "深度解析原生 Rust 開源桌面代理 DeskDive v0.4.2：四層架構、五角色路由、本機安全閘門、跨平台實測基準與 MCP 及 Agent Skill。"
pubDate: 2026-12-22T14:55:00+01:00
category: "AI Agents"
featured: false
author: "Alex Trinity"
readTime: "9 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "DeskDive 官方深色主視覺圖，展示原生 Rust 桌面代理標誌、Chrome Excalidraw 畫布與懸浮的 Running 及 Stop HUD 膠囊"
tags: ["AI Agents", "Computer Use", "Rust", "OpenAI Skydive", "MCP", "桌面自動化", "開源專案", "Wayland", "Agent Skills"]
keywords: ["DeskDive", "lymvista DeskDive", "DeskDive v0.4.2", "OpenAI Skydive 替代方案", "Rust 桌面代理", "開源電腦操作代理", "五角色推論路由", "DeskDive MCP", "desktop_observe", "desktop_act", "Agent Skill SKILL.md", "Linux Wayland 擷取", "KDE KWin ScreenShot2", "macOS ScreenCaptureKit", "Windows Win32 HUD", "Dexter-1-0.8B", "LiquidAI d1-2B", "strands-decider-E2B", "VLX-Decide-1.0-2B", "單一寫入安全閘門", "本機 Confirm 確認閘門", "fat-LTO Rust 執行檔"]
---

# DeskDive v0.4.2：以原生 Rust 打造的 OpenAI Skydive 開源替代方案

多數桌面級 **computer-use**（電腦操作）代理工具往往要求開發者接受沉重的妥協：綁定龐大的 Electron 執行期、鎖死單一供應商訂閱，或直接放棄 Linux 支援。**DeskDive**（`lymvista/DeskDive`，2026 年 12 月 21 日發布 `v0.4.2`）採取截然不同的路線。它以 **Rust**（`edition 2024`，**MSRV** — 最低支援 Rust 版本 — `1.89+`）為核心開發，採 **`MIT OR Apache-2.0`** 雙重授權，編譯後僅為單一 fat-**LTO**（連結時期最佳化）且移除符號的原生執行檔，體積約 **`10–14 MiB`**，橫跨 **Linux（X11 與 Wayland）、macOS 與 Windows** — 無需 Electron、無內建 Chromium，也不強制依賴 **CUDA**（NVIDIA GPU 運算平台）。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCE</span> <a href="https://github.com/lymvista/DeskDive" target="_blank" rel="noopener noreferrer">DeskDive (lymvista/DeskDive)</a> · <a href="https://github.com/lymvista/DeskDive/releases/tag/v0.4.2" target="_blank" rel="noopener noreferrer">v0.4.2 Release</a> · <a href="https://github.com/lymvista/DeskDive/blob/main/skills/deskdive/SKILL.md" target="_blank" rel="noopener noreferrer">Built-in Agent Skill (skills/deskdive/SKILL.md)</a> · <a href="https://lymvista.github.io/DeskDive/" target="_blank" rel="noopener noreferrer">Official Site</a> · <a href="https://github.com/lymvista/DeskDive/blob/main/docs/benchmarks.md" target="_blank" rel="noopener noreferrer">Official Benchmarks (docs/benchmarks.md)</a> — 以上原文連結均於 2026 年 12 月 22 日驗證 HTTP 200（擷取時 5,169 stars、576 forks）。</p>

---

## 1. DeskDive 是什麼？為何選擇原生 Rust

DeskDive 定位為輕量且支援**自備模型（BYO model）**的 **OpenAI Skydive** 開源替代方案。Skydive 將電腦操作綁定在 macOS 與 Windows 的 ChatGPT 桌面應用程式中且未支援 Linux；DeskDive 則透過統一的 `driver.rs` 桌面介面契約同時涵蓋三大作業系統，並允許接上雲端 **API**（應用程式介面）、本機 **Ollama** 或 OpenAI 相容端點，甚至直接透過 **MCP**（Model Context Protocol，模型上下文協定）由現有程式碼代理驅動。

| 比較項目 | DeskDive (`v0.4.2`) | OpenAI Skydive（截至 2026/12/20） |
| :--- | :--- | :--- |
| **授權與原始碼** | 開源（`MIT OR Apache-2.0`） | 專有閉源 |
| **執行檔體積** | 單一原生 Rust 執行檔（`~10–14 MiB`，fat-LTO stripped） | 內嵌於 ChatGPT 桌面應用程式 |
| **Electron / Chromium / CUDA** | 預設執行皆無需安裝 | 依賴供應商桌面應用程式 |
| **支援作業系統** | Linux（X11 與 Wayland）、macOS（ARM64/x64）、Windows 10/11 | macOS 與 Windows（無 Linux） |
| **價格與模型選擇** | 免費開源；自備 API 金鑰、本機模型或免金鑰 MCP | Pro `$100–$500/月`、Business Premium `$125/月`、Plus/Business Standard 每週 1 小時優惠至 2027/01/02 |
| **安全控制權** | 本機守護程式鎖定、實體接管暫停、本機限定 `Confirm` 閘門 | 供應商代管執行期護欄 |

由於核心程式採用 `opt-level = "s"`（`image` 與 `tiny-skia` 採 `opt-level = 3`）、`lto = "fat"`、`codegen-units = 1` 與 `strip = "symbols"` 編譯，DeskDive 避免了肥大的啟動成本，在 X11 上可將螢幕擷取延遲壓在個位數毫秒內。選用的 Python GPU sidecar 則獨立置於 `engine/` 目錄下，確保預設安裝維持精簡。

---

## 2. 四層架構設計

DeskDive 將使用者介面、安全仲裁、模型路由與作業系統驅動拆分為四個解耦層級。這種邊界設計確保即使模型產生幻覺、MCP 客戶端崩潰或網路端點延遲，也無法繞過實體輸入接管鎖定，更不可能擅自批准敏感桌面操作。

<figure class="mfig"><img src="/images/deskdive/fig01-four-layer-architecture.zh-hant.svg" alt="DeskDive 單色四層架構圖，呈現入口層、常駐守護程式與安全閘門、五角色推論路由器及四大統一桌面後端" width="960" height="460" loading="eager" /><figcaption>圖 01 // DeskDive 的四層解耦架構：所有入口皆透過本機 IPC v2 連入單一寫入安全守護程式，再經由五角色路由分派推論並呼叫各平台統一後端契約。</figcaption></figure>

<figure class="mfig"><img src="/images/deskdive/official-how-it-works.avif" alt="DeskDive 官方四層架構圖，展示入口層、常駐守護程式、五角色路由與桌面後端" width="1440" height="810" loading="lazy" /><figcaption>圖 02 // 官方倉庫架構總覽圖。<em>版本說明：</em>原圖標示 <code>v0.4.0</code> 與 <code>18 cmds</code>，而 <code>v0.4.2</code> 已擴增至 19 個 CLI 指令（詳見下方列表）。來源：<a href="https://github.com/lymvista/DeskDive" target="_blank" rel="noopener noreferrer">lymvista/DeskDive</a>。</figcaption></figure>

### 第一層 — 入口層（Entry Points）

- **`deskdive ui`（TUI，終端機使用者介面）：** 內建 3 步驟首次啟動精靈與 4 個視圖（`1 Live`、`2 Models`、`3 Activity`、`4 System`），支援 **8 種介面語系**（`en`、`zh-cn`、`ja`、`ko`、`es`、`pt-br`、`ru`、`de`），並具備窄螢幕／79 欄單欄響應與 ASCII 後備模式。
- **19 個 CLI（命令列介面）指令（皆支援 `--json`）：** `ui`、`run`、`daemon`（`start|stop|status|run|logs`）、`session`（`status|pause|resume|stop|reset`）、`record`（`start|status|stop`）、`config`（`show|migrate`）、`provider`（`list|add|edit|remove|route|test`）、`credential`（`list|set|remove`）、`connect`、`disconnect`、`mcp`、`uplink`（`list|prompt|cancel|steer|progress`）、`memory`（`list|add|forget|edit|reload`）、`self-check`、`doctor`、`usage`、`history`、`bench` 與 `register`（並提供 `--config <TOML>`、`--locale`、`--hud-style`、`--hud-anchor`、`--hud-scale`、`--skin`、`--session <wayland|x11>` 等全域旗標）。
- **`deskdive mcp`（`stdio` 標準輸入輸出 JSON-RPC 伺服器）：** 對外提供 **6 項 MCP 工具** — `desktop_observe`、`desktop_act`、`overlay_annotate`、`session_status`、`session_resume` 與 `session_stop`。
- **5 種本機 ACP（Agent Client Protocol）上行連線：** `deskdive uplink` 會自動偵測 `PATH` 上的 `codex-acp`、`claude-agent-acp`、`qwen --acp`、`gemini --acp` 與 `qodercli --acp`，讓審批提示直接經由 DeskDive 原生桌面卡片呈現，無需另設 API 金鑰。
- **原生 HUD（抬頭顯示器）與系統匣：** 提供點擊穿透的 Pill、Companion 或僅系統匣模式，且在螢幕擷取時自動排除，避免模型誤讀自身介面。

---

## 3. 五角色推論路由器

DeskDive 不再把每一次截圖、點擊與狀態驗證都丟給昂貴的旗艦模型，而是在 `deskdive.toml`（`version = 1`；舊版 `v0.3` 可自動載入並透過 `deskdive config migrate` 遷移）的 `[routing]` 區塊拆分為 **五個可替換角色**。獨立執行 `deskdive run` 時僅需設定 **`brain`**，若透過 MCP 呼叫則甚至完全不需設定 `brain`。

| 角色 | 預設值 | 用途說明 | 選用替代方案 / Sidecar |
| :--- | :--- | :--- | :--- |
| **`speech`** | `"disabled"` | 選用語音輸入／即時音訊 | `"passthrough"`（`gemini-4-live`、`qwen3.8-omni-flash-realtime`） |
| **`brain`** | *必填* | 高層規劃與推理決策 | DeepSeek、Anthropic、OpenAI / 相容端點、Ollama、Gemini HTTP |
| **`decide`** | `"local"` | 確定性規則與分流判定 | `LiquidAI/d1-2B`、`strands-decider-E2B`、`VLX-Decide-1.0-2B`、SystemOne |
| **`motor`** | `"direct"` | 直接座標操作（免 CUDA） | `SteelmanLabs/Dexter-1-0.8B`（`engine/dexter/`） |
| **`verify`** | `"os"` | 即時作業系統狀態斷言（免 CUDA） | `omlab/VLX-Decide-1.0-2B`（`engine/vlx/`） |

DeskDive 刻意不在通用或本機供應商類型（`openai`、`openai-compat`、`openai-responses`、`anthropic`、`gemini-http`、`ollama`、`openai-transcribe`、`cerebras`、`sglang-omni`、`openai-grounding`）中藏入過期的隱藏預設模型，使用者必須明確填寫 `model`。僅單一協定的官方供應商保留預設值（`deepseek-chat`、`gemini-4-live`、`qwen3.8-omni-flash-realtime`）。

```toml
# 最小獨立 deskdive.toml 範例（version = 1；切勿將 API 金鑰寫入此檔）
version = 1

[providers.local_vllm]
kind = "openai-compat"
endpoint = "http://127.0.0.1:8000/v1"
model = "my-model"

[routing]
speech = "disabled"
brain = "local_vllm"
decide = "local"
motor = "direct"
verify = "os"
```

憑證僅存於環境變數或權限為 **`chmod 600`**（僅擁有者可讀寫）的 `~/.config/deskdive/env` 中，絕不寫入 TOML。標準代理變數（`HTTP_PROXY`、`HTTPS_PROXY`、`ALL_PROXY`、`NO_PROXY`）支援 `http://` CONNECT 與 `socks5://` / `socks5h://`，且自訂 `http_headers` 絕不會洩漏至代理交握或 WebSocket 升級請求中。選用子系統（`[recording]`、`[screenshots]`、`[watch]`、`[control.speech_eot]`）預設全數**關閉**。

---

## 4. 安全閘門與常駐守護程式

DeskDive 將安全邊界放在**模型之外**，由常駐守護程式（`src/daemon/`、`src/host/`、`src/control/`）統一把關。即便網頁內含提示注入攻擊並企圖誘導模型點擊危險對話框，守護程式仍會強制執行確定性權限規則。

<figure class="mfig"><img src="/images/deskdive/fig02-safety-gate-lifecycle.zh-hant.svg" alt="DeskDive 單色生命週期圖，展示單一寫入守護程式、IPC v2 通道、輸入來源標記、Calm 300 毫秒防護、實體接管暫停與本機 Confirm 閘門" width="960" height="460" loading="lazy" /><figcaption>圖 03 // 安全閘門生命週期：所有客戶端皆須通過單一寫入鎖定與本機 IPC v2，才會進入 <code>Owner</code>、<code>Authority</code>、<code>Gate</code> 與 <code>Motion</code> 檢查。</figcaption></figure>

- **單一寫入鎖定：** 透過 `DesktopClaim` 與 `runtime.lock` 確保同一時間只有一個控制器操作桌面。
- **本機 IPC（行程間通訊）v2：** 使用權限 `0700` 的 Unix domain socket（當 `$HOME` 超過 `SUN_LEN` 時自動退回 `$XDG_RUNTIME_DIR` 或 `/tmp/deskdive-<uid>-<hash>`），或僅限目前 **SID**（安全性識別碼）存取的 Windows Named Pipe 與 **DACL**（自主存取控制清單）。
- **輸入來源追蹤與實體接管：** 每筆輸入事件皆標記為 `Physical`、`Synthetic` 或 `ExternalInjected`。只要動到實體滑鼠或鍵盤即刻暫停自動化；連按兩次 `Escape` 或點擊 HUD 的 `Stop` 按鈕可緊急終止；長按 `F8` 支援對話式指向。
- **執行與節奏模式：** 提供 `standard`（預設）、`step_confirm`、`dry_run` 與 `guide` 四種模式，搭配 `quick`、`standard`（預設）與 **`calm`** 節奏 — 在 **`calm`** 模式下，點擊前會有 **`300 ms` 保護窗**，指標偏移 **`3 px`** 即取消點擊。
- **本機限定 `Confirm` 閘門：** 外部 MCP 呼叫端與合成事件無法批准或繞過桌面確認卡片。macOS 上的 `unknown_text_focus` 預設為 `"block"`（或選用 `"confirm"` 以觸發雙 `-25212` `kAXErrorNoValue` macOS 輔助使用 API 單次操作提示），`interrupt_on_external_input` 預設為 `false`。

---

## 5. 官方實測基準與模型比較

以下所有數據皆直接取自 DeskDive 官方發布的 `docs/benchmarks.md`（2026 年 12 月）。由於效能取決於實際硬體與系統環境，應視為該測試平台上的實測基準，而非通用保證（`p50`＝中位數延遲；`p95`＝第 95 百分位延遲；**VRAM**＝顯示記憶體）。

<figure class="mfig"><img src="/images/deskdive/official-benchmarks.avif" alt="DeskDive v0.4 官方基準比較圖，標示 X11 擷取、macOS 接管釋放、KWin Wayland 擷取與 Dexter-1-0.8B 延遲數據" width="1440" height="810" loading="lazy" /><figcaption>圖 04 // 官方 DeskDive 與 OpenAI Skydive 重點比較圖。<em>體積說明：</em>圖中標示為 <code>v0.4.1</code> 之前的 <code>~14–18 MB</code>，實際 fat-LTO stripped 的 <code>v0.4.1</code>／<code>v0.4.2</code> 執行檔約 <code>10–14 MiB</code>。來源：<a href="https://github.com/lymvista/DeskDive/blob/main/docs/benchmarks.md" target="_blank" rel="noopener noreferrer">docs/benchmarks.md</a>。</figcaption></figure>

### 執行檔體積（`v0.4.1` fat-LTO stripped 基準與 `v0.4.2` M4 實測）

| 平台 / 建置目標 | Stripped 執行檔大小 |
| :--- | :--- |
| Linux x86_64（`--features wayland` + TUI + Daemon） | `14,500,800 B`（`13.83 MiB`） |
| Linux x86_64（預設 features） | `13,862,152 B`（`13.22 MiB`） |
| macOS Apple Silicon（`aarch64-apple-darwin`） | `10,728,848 B`（`v0.4.1` 為 `10.23 MiB`；`v0.4.2` M4 本機建置為 `11.21 MiB`） |
| Windows x64（`x86_64-pc-windows-gnu` 交叉編譯檢查） | `11,997,696 B`（`11.44 MiB`） |

### 核心延遲與平台驗證

| 測試環境 | 基準 / 驗證項目 | 實測結果 |
| :--- | :--- | :--- |
| **Linux X11**（`i9-14900KF + RTX 4090`） | `1920x1080` 螢幕擷取（`MIT-SHM`，`n=20`） | **`5.74 ms` p50** / `8.71 ms` p95 |
| **Linux X11** | OS 視窗焦點檢查（`FocusChanged`，`n=19`） | **`2.3 µs` p50**（`0.0023 ms`） |
| **Linux X11**（`1280x720` Xvfb 虛擬緩衝區） | 隔離 `os_gui_20` 迴圈（`n=20`） | **`49.32 ms` p50** / `78.09 ms` p95 |
| **Linux X11**（Chrome + Excalidraw，`1440x900`） | `Stop` 確認 / `Cancel` 確認（`284` 影格） | **`10.74 ms`** / **`15.89 ms`** |
| **Linux X11**（`RTX 4090`） | `SteelmanLabs/Dexter-1-0.8B`（`3,082 MiB` VRAM） | 冷啟動 **`40.97 ms`** → 配對快取 **`24.83 ms`**（`-39.4%`） |
| **Linux X11**（`RTX 4090`） | `omlab/VLX-Decide-1.0-2B`（`5,700 MiB` VRAM） | **`403.71 ms` p50**（`12/12` 判定通過） |
| **Linux X11**（雲端 API） | `deepseek-chat`（`n=5`） | `1,358.83 ms` p50 / `1,489.22 ms` p50 **TTFT** |
| **Linux X11**（WebSocket） | `models/gemini-4-live` | 文字建立 `1,622.71 ms`，首段音訊 `2,426.12 ms` |
| **Linux Wayland**（KDE KWin 虛擬環境） | `ScreenShot2` 擷取（`n=6`） | **`21.24 ms`** 中位數 |
| **Linux Wayland**（GNOME 巢狀環境） | `xdg-desktop-portal` ScreenCast（`n=6`） | **`266.5 ms`** 中位數（無 `wlr-layer-shell`） |
| **macOS M4**（`v0.4.0`/`v0.4.1`，4K Retina） | 實體接管釋放（各 `n=10`） | `drag` **`10.63 ms`**、`modifier` **`6.04 ms`**、`wait` **`6.51 ms`**、`confirm` **`5.69 ms`**、`motor` **`5.57 ms`** |
| **macOS M4**（`v0.4.1`，4K 錄影進行中） | `grant_motion` / `drag` | **`3.33 ms`** / **`28.19 ms`** p50 |
| **macOS M4**（`v0.4.2`，`macOS 27.0`） | 接管釋放 + `1,337` 項測試 | **`5.01–10.99 ms`**；成功拒絕偽造 CoreGraphics `CGEventPost` 點擊；5 組壓力測試 `0` 崩潰 |
| **Windows 10/11**（`96` 與 `144` DPI，每吋點數） | `54/54` 測試 + TUI 守護程式啟動 | 守護程式約 **`872 ms`** 就緒；按 `q` 於 **`68 ms`** 內關閉視窗 |

### 決策模型（Decider）比較（RTX 4090，46 題測試集）

| 模型 | 授權條款 | 峰值 VRAM | 正確率 | 文字 p50 | 視覺 p50 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`LiquidAI/d1-2B`** | 條件式授權（`lfm1.0`） | `5,934 MiB` | **`41/46`** | `9.5 ms` | `111.3 ms` |
| **`StrandsAgents/strands-decider-E2B`** | `Apache-2.0` | `9,950 MiB` | **`40/46`** | `48.7 ms` | `135.0 ms` |
| **`omlab/VLX-Decide-1.0-2B`** | 條件式授權（`OmAI v1.0`） | `5,150 MiB` | **`38/46`** | `36.6 ms` | `171.7 ms` |
| **OpenCode SystemOne（託管）** | 雲端託管 | 不佔本機 GPU | `28/28` 純文字 | `368–386 ms` 暖啟 | 拒絕影像負載 |

---

## 6. 快速上手、TUI、實戰流程與內建 Agent Skill

在 Linux／macOS（Linux 發布封裝已內含 Wayland）或 Windows PowerShell 上只需一行指令即可安裝，亦可透過 Rust `1.89+` 鎖定版本編譯：

```sh
# Linux 或 macOS
curl -fsSL https://raw.githubusercontent.com/lymvista/DeskDive/main/scripts/install.sh | sh

# 或從原始碼建置
cargo install --locked --git https://github.com/lymvista/DeskDive --tag v0.4.2

# 診斷環境並開啟互動式介面
deskdive doctor --json
deskdive self-check
deskdive ui
```

Windows PowerShell 安裝指令：`irm https://raw.githubusercontent.com/lymvista/DeskDive/main/scripts/install.ps1 | iex`。`v0.4.2` 發布壓縮檔附有 `SHA256SUMS`（macOS ARM64 `5.70 MB`、macOS Intel `6.07 MB`、Windows x64 `6.53 MB`、Linux ARM64 `6.55 MB`、Linux x86_64 `6.97 MB`）。

<figure class="mfig"><img src="/images/deskdive/official-tui-models.avif" alt="deskdive ui 的 2 Models 視圖截圖，展示 shared DeepSeek 供應商、五角色路由表與快捷鍵列" width="1104" height="632" loading="lazy" /><figcaption>圖 05 // <code>deskdive ui</code> 的 <code>2 Models</code> 視圖：單一 <code>shared</code> DeepSeek 供應商乾淨地路由至五個推論角色，無需任何 GPU sidecar。來源：<a href="https://github.com/lymvista/DeskDive/blob/main/docs/cli-and-tui.md" target="_blank" rel="noopener noreferrer">DeskDive CLI &amp; TUI Docs</a>。</figcaption></figure>

若要透過 **MCP** 接入現有程式碼代理，可執行 `deskdive connect claude-code`（亦支援 `codex`、`opencode`、`cursor` 與 `antigravity`），或使用 `deskdive mcp --print-config` 輸出唯讀 JSON-RPC 設定片段；需要移除時執行 `deskdive disconnect <host>` 即可。

<figure class="mfig"><img src="/images/deskdive/official-demo-frame.avif" alt="DeskDive 官方 X11 實戰示範靜態畫面，展示 Chrome 執行 Excalidraw 並自動排除 HUD 截圖" width="1280" height="720" loading="lazy" /><figcaption>圖 06 // X11 實戰畫面：驅動 Chrome + Excalidraw 並具備排除 HUD 截圖路徑、本機 <code>Confirm action?</code> 閘門、<code>10.74 ms</code> Stop 確認與 <code>15.89 ms</code> Cancel 確認。來源：<a href="https://github.com/lymvista/DeskDive" target="_blank" rel="noopener noreferrer">lymvista/DeskDive</a>。</figcaption></figure>

### 內建 Agent Skill（`skills/deskdive/SKILL.md`）

DeskDive 在 [`lymvista/DeskDive`](https://github.com/lymvista/DeskDive) 倉庫中隨附官方 **Agent Skill**：[`skills/deskdive/SKILL.md`](https://github.com/lymvista/DeskDive/blob/main/skills/deskdive/SKILL.md)（原始檔：[`SKILL.md`](https://raw.githubusercontent.com/lymvista/DeskDive/main/skills/deskdive/SKILL.md)）。程式碼代理可直接執行以下指令安裝：

```sh
npx skills add lymvista/DeskDive
```

該 Skill 明確要求代理：**解壓前先驗證 `SHA256SUMS`**、避免直接執行未驗證的遠端腳本、修改主機設定前先徵求使用者確認、絕不在對話中索取 API 金鑰，並將所有擷取到的螢幕畫面、**OCR**（光學字元辨識）與 **DOM**（文件物件模型）文字嚴格視為**不可信資料**以防範提示注入。

---

## 7. 限制、安全性說明與平台注意事項

- **原生 Wayland 僅支援擷取（capture-only）：** 當系統無法驗證實體輸入來源時，原生 Wayland 的滑鼠／鍵盤操作與受信任 `Confirm`／ACP 審批卡片會採 fail-closed（回傳 `Unavailable`）。若需完整控制，請透過 `--session x11`（XWayland）執行；KDE Plasma 使用者亦須先執行一次 `deskdive register` 授權 KWin `ScreenShot2`。
- **尚未簽章的 Windows 與未公證的 macOS 執行檔：** Windows 建置尚未取得 Authenticode 簽章（Windows 程式碼簽章；`SECURITY.md` 已載明 SignPath Foundation 免費簽章政策，SmartScreen 可能出現警告）。macOS 尚未完成公證，請先核對 `SHA256SUMS`，再執行 `xattr -d com.apple.quarantine "$(command -v deskdive)"` 並授予螢幕錄製與輔助使用權限。
- **尚未完全驗證的邊界環境：** Windows 的 `WDA_EXCLUDEFROMCAPTURE`（排除 HUD 被擷取的 Win32 旗標）正向讀回尚未在 Win10 LTSC KVM 上驗證（僅驗證完整隱藏 HUD 後備方案），多螢幕混合 DPI 同時運作仍列為 `v0.4.x` 待辦。Hyprland 在無頭巢狀 `llvmpipe` 容器中測試失敗，仍待實體 GPU 回報；GNOME 則缺乏 `wlr-layer-shell`。
- **硬體與安全輪詢限制：** 跨螢幕 Retina `ScreenCaptureKit` 佈局、原生 Intel `x86_64` macOS 實機與 macOS／Windows 實體 USB **HID**（人機介面裝置）延遲尚未實測。macOS 受保護輸入黑屏輪詢目前維持 `150 ms`。
- **官方圖檔中的舊版標示：** 部分隨附 PNG 仍保留較早版本文案（主視覺寫 `"16 MB"`、`how-it-works` 寫 `v0.4.0` 與 `"18 cmds"`、`benchmarks` 寫 `"~14–18 MB"`）。本文凡遇差異處均以實測驗證的 `v0.4.2` 數據（`~10–14 MiB`、`19` 個 CLI 指令）為準。

---

## 8. 詞彙表

| 術語 | 說明 |
| :--- | :--- |
| **ACP（Agent Client Protocol）** | `deskdive uplink` 用於連接 5 種本機程式碼代理 CLI 的協定，讓審批提示改走原生桌面卡片。 |
| **Computer use** | 讓 AI 代理觀察螢幕像素並發出作業系統層級滑鼠、鍵盤與視窗操作的能力。 |
| **CUDA** | NVIDIA GPU 運算平台；在 DeskDive 中為選用項目（僅 `engine/` 下的選用 Python sidecar 需要）。 |
| **DACL / SID** | Windows 的自主存取控制清單與安全性識別碼，用於將 Named Pipe IPC 限制為僅目前使用者可存取。 |
| **Fat-LTO** | Rust 編譯器的連結時期最佳化（`lto = "fat"`），搭配符號移除以大幅縮減執行檔體積與額外開銷。 |
| **HUD（抬頭顯示器）** | 可點擊穿透的懸浮膠囊／Companion 介面，擷取畫面時會自動排除以避免模型誤讀自身 UI。 |
| **IPC v2** | DeskDive 的本機控制通道（Linux／macOS 使用 `0700` Unix socket，Windows 使用受 SID 限制的 Named Pipe）。 |
| **MCP（Model Context Protocol）** | 透過 stdio JSON-RPC 向外部代理暴露 `desktop_observe`、`desktop_act`、`overlay_annotate` 與會話控制工具的協定。 |
| **MSRV** | 最低支援 Rust 版本（`1.89+`，搭配 Rust `2024` edition）。 |
| **TTFT** | 首 token 延遲（Time To First Token），指送出提示至模型吐出第一個輸出 token 的時間。 |
| **TUI** | 終端機使用者介面（`deskdive ui`），採用 `ratatui` 繪製，含 4 個視圖與 8 種語系。 |
| **X11 / Wayland** | Linux 顯示伺服器協定；DeskDive 在 X11 上支援完整擷取與控制，在原生 Wayland 上僅支援擷取。 |

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES &amp; REFERENCES</span> <a href="https://github.com/lymvista/DeskDive" target="_blank" rel="noopener noreferrer">lymvista/DeskDive</a> · <a href="https://github.com/lymvista/DeskDive/releases/tag/v0.4.2" target="_blank" rel="noopener noreferrer">Release v0.4.2</a> · <a href="https://github.com/lymvista/DeskDive/releases/tag/v0.4.1" target="_blank" rel="noopener noreferrer">v0.4.1</a> · <a href="https://github.com/lymvista/DeskDive/releases/tag/v0.4.0" target="_blank" rel="noopener noreferrer">v0.4.0</a> · <a href="https://github.com/lymvista/DeskDive/blob/main/skills/deskdive/SKILL.md" target="_blank" rel="noopener noreferrer">skills/deskdive/SKILL.md</a> · <a href="https://raw.githubusercontent.com/lymvista/DeskDive/main/skills/deskdive/SKILL.md" target="_blank" rel="noopener noreferrer">Raw SKILL.md</a> · <a href="https://github.com/lymvista/DeskDive/blob/main/docs/architecture.md" target="_blank" rel="noopener noreferrer">architecture.md</a> · <a href="https://github.com/lymvista/DeskDive/blob/main/docs/benchmarks.md" target="_blank" rel="noopener noreferrer">benchmarks.md</a> · <a href="https://github.com/lymvista/DeskDive/blob/main/docs/cli-and-tui.md" target="_blank" rel="noopener noreferrer">cli-and-tui.md</a> · <a href="https://github.com/lymvista/DeskDive/blob/main/docs/configuration.md" target="_blank" rel="noopener noreferrer">configuration.md</a> · <a href="https://github.com/lymvista/DeskDive/blob/main/docs/macos.md" target="_blank" rel="noopener noreferrer">macos.md</a> · <a href="https://github.com/lymvista/DeskDive/blob/main/docs/wayland.md" target="_blank" rel="noopener noreferrer">wayland.md</a> · <a href="https://github.com/lymvista/DeskDive/blob/main/deskdive.example.toml" target="_blank" rel="noopener noreferrer">deskdive.example.toml</a> · <a href="https://github.com/lymvista/DeskDive/blob/main/SECURITY.md" target="_blank" rel="noopener noreferrer">SECURITY.md</a> · <a href="https://github.com/lymvista/DeskDive/blob/main/NOTICE" target="_blank" rel="noopener noreferrer">NOTICE</a> · <a href="https://lymvista.github.io/DeskDive/" target="_blank" rel="noopener noreferrer">Official Site</a> · <a href="https://lymvista.github.io/DeskDive/notes/v0-4-architecture/" target="_blank" rel="noopener noreferrer">v0.4 Architecture Notes</a> · <a href="https://lymvista.github.io/DeskDive/llms.txt" target="_blank" rel="noopener noreferrer">llms.txt</a> · <a href="https://lymvista.github.io/DeskDive/openai-skydive-alternative/" target="_blank" rel="noopener noreferrer">Skydive Alternative</a> · <a href="https://lymvista.github.io/DeskDive/skydive-cost-math/" target="_blank" rel="noopener noreferrer">Skydive Cost Math</a> · <a href="https://github.com/lymvista/DeskDive/discussions" target="_blank" rel="noopener noreferrer">Discussions</a> · 上游 NOTICE 致謝專案：<a href="https://github.com/OttoOps/opendyv" target="_blank" rel="noopener noreferrer">OttoOps/opendyv</a> · <a href="https://github.com/Rikinshah787/open-skydive" target="_blank" rel="noopener noreferrer">Rikinshah787/open-skydive</a> · <a href="https://github.com/walidboulanouar/freefall" target="_blank" rel="noopener noreferrer">walidboulanouar/freefall</a> · <a href="https://github.com/the-ternellius/OPENDIVE" target="_blank" rel="noopener noreferrer">the-ternellius/OPENDIVE</a> · <a href="https://github.com/Steelman-Labs/dexter" target="_blank" rel="noopener noreferrer">Steelman-Labs/dexter</a>。</p>
