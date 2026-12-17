---
title: "Freefall 深度解析：v0.3.0 語音驅動螢幕代理架構、六時鐘延遲遙測與基準測試"
description: "深入剖析 Freefall v0.3.0 的核心工程架構：「單一大腦、各作業系統單一客戶端」設計、變更閘控螢幕串流、本地端 VAD/STT、~1 ms 即時指令、逐行串流規劃器、型別化決策模型、六時鐘延遲遙測、安全閘門，以及對比 OpenAI Skydive 與 HeyClicky 的官方基準測試。"
pubDate: 2026-12-18
category: "AI"
tags: ["Freefall", "語音代理", "螢幕代理", "Computer Use", "MCP", "本地語音辨識", "macOS", "開源專案"]
keywords: ["Freefall", "Freefall v0.3.0", "walidboulanouar/freefall", "Voice Screen Agent", "Computer Use Agent", "VAD", "STT", "ONNX", "whisper.cpp", "Parakeet", "Dexter-1", "MCP", "Model Context Protocol", "Typed Decision Model", "gpt-6-luna", "OpenAI Skydive", "HeyClicky", "Six Clocks", "Accessibility API", "SwiftUI"]
featured: false
author: "Alex.Hsiao"
readTime: "16 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "Freefall v0.3.0 深度解析文章封面，呈現語音驅動螢幕代理架構、即時串流規劃器與六時鐘延遲遙測"
---

多數桌面自動化代理（Computer Use Agent）給人的體感仍像在看批次腳本思考：你說出或輸入指令後，得等上好幾秒讓**大型語言模型（Large Language Model，簡稱 `LLM`）**產生完整回應，再等待截圖往返傳輸，最後祈禱滑鼠點擊時視窗位置還沒跑掉。由 Walid Boulanouar 建立、採用**麻省理工學院寬鬆開源授權條款（Massachusetts Institute of Technology，簡稱 `MIT`）**、在 GitHub 擁有超過 **25.5k 顆星**的 **Freefall**（`walidboulanouar/freefall`），選擇將桌面自動化當成即時系統工程問題來解，而非回合制對話迴圈。於 2026 年 12 月 17 日釋出的 **Freefall `v0.3.0`**，結合**命令列介面（Command-Line Interface，簡稱 `CLI`）**、Python 大腦與原生作業系統客戶端，讓語音與螢幕畫面變更持續串流輸入，並在規劃器輸出每一行指令的瞬間立即執行。

<p class="mfig-source-note"><strong>原始資料來源：</strong> <a href="https://github.com/walidboulanouar/freefall" target="_blank" rel="noopener noreferrer">walidboulanouar/freefall (GitHub Repository)</a> · <a href="https://github.com/walidboulanouar/freefall/releases/tag/v0.3.0" target="_blank" rel="noopener noreferrer">Freefall v0.3.0 Release Notes</a> · <a href="https://freefall.run/" target="_blank" rel="noopener noreferrer">Freefall Official Website</a> · <a href="https://github.com/walidboulanouar/freefall/blob/main/BENCHMARKS.md" target="_blank" rel="noopener noreferrer">Freefall Official Benchmarks (BENCHMARKS.md)</a></p>

Freefall 不會將你綁定在單一雲端供應商或每月 100 美元的訂閱方案上，你可以自由接入任何模型——OpenAI、Anthropic、Gemini、OpenRouter 或本地推論——同時將畫面擷取、語音辨識、安全閘門與**輔助功能介面（Accessibility API，簡稱 `AX`）**／輸入注入完全留在你的本機裝置執行。

<figure class="mfig-frame"><img src="/images/freefall-voice-screen-agent/freefall-how-it-works.avif" alt="Freefall 官方架構圖，展示變更閘控螢幕串流與即時語音轉錄如何送入規劃器模型、快速決策模型、安全閘門與執行器" width="1200" height="675" loading="eager" /><figcaption>FIG 01 // Freefall 串流架構：變更閘控的螢幕影格與即時語音轉錄送入規劃器與快速決策模型（736 ms 對比 2,619 ms），經安全閘門驗證後再由作業系統執行器操作。來源：Freefall 官方網站。</figcaption></figure>

---

## 1. 緣起、定位與「單一大腦、各作業系統單一客戶端」架構

Freefall 建立在一條嚴格的架構邊界之上：**「One Brain, One Client per OS（單一大腦、各作業系統單一客戶端）」**。所有與平台無關的核心智慧——語音管線編排、模型路由、型別化決策閘門、串流動作解析、安全策略與重播遙測——全數集中於單一 Python 大腦（`src/freefall/`，需 **Python >= 3.11**）。每個作業系統則提供輕量原生客戶端，專責螢幕擷取、麥克風收音、游標覆蓋層與系統級輸入注入，並透過共享且版本化的契約檔案（`protocol/freefall-protocol.v1.json`）溝通。

| 層級 | 實作技術 | 核心職責與關鍵元件 |
|---|---|---|
| **共享大腦** | `src/freefall/`（Python >= 3.11） | **語音活動偵測（Voice Activity Detection，簡稱 `VAD`）**、本地**語音轉文字（Speech-to-Text，簡稱 `STT`）**、~1 ms 即時指令、串流規劃器、型別化決策模型、安全閘門、**模型上下文協定（Model Context Protocol，簡稱 `MCP`）**伺服器、**逐行 JSON 格式（JSON Lines，簡稱 `JSONL`）**重播記錄 |
| **共享協定契約** | `protocol/freefall-protocol.v1.json` | 基於 `127.0.0.1` **本機迴環網路介面（loopback）**的型別化 **全雙工通訊協定（WebSocket）**／**MessagePack（`msgpack`）**／JSON 線路架構，並搭配**持有者權杖驗證憑證（bearer token）** |
| **macOS 客戶端** | Swift / SwiftUI（macOS 14+ Apple silicon） | 原生 ScreenCaptureKit 擷取、`AX` 介面元素檢查、水滴游標覆蓋層、登入鑰匙圈金鑰儲存、倒數確認膠囊介面 |
| **Windows 客戶端** | Rust（`clients/windows`，預覽版） | **Windows 圖形擷取（Windows Graphics Capture，簡稱 `WGC`）**、**Direct3D 11（`D3D11`）**影格管線、UI Automation，封裝為 **Microsoft Installer（`MSI`）** |
| **Linux 客戶端** | Rust（`clients/linux`，預覽版） | **PipeWire**（Linux 低延遲音訊與視訊多媒體伺服器）、**X11** 與 **Wayland**（Linux 顯示伺服器協定）支援、**輔助技術服務提供者介面（Assistive Technology Service Provider Interface，簡稱 `AT-SPI`）**橋接，封裝為 **AppImage**（可攜式 Linux 應用程式封裝格式） |

透過將通訊協定嚴格型別化並與大腦解耦，Freefall 避免了在 Swift 與 Rust 之間重複維護提示詞邏輯、安全規則或遙測程式碼。所有傳輸影格僅透過受 `bearer token` 保護的 `127.0.0.1` loopback 介面流動，確保原始桌面畫面與音訊絕不會暴露於未受信任的本機通訊埠。

---

## 2. 核心串流管線與六時鐘延遲遙測

傳統螢幕代理採用序列式的請求—回應循環：擷取全螢幕截圖 → 編碼 → 上傳 → 等待完整**首字元延遲（Time to First Token，簡稱 `TTFT`）**與生成完成 → 解析 JSON → 點擊。Freefall 以五項並行的低延遲機制取而代之：

### 2.1 變更閘控螢幕串流與忙碌畫面抑制

客戶端不會以固定計時器輪詢高解析度截圖，而是發出**變更閘控螢幕串流（Change-Gated Screen Stream）**：影格會經過降採樣與時間戳記標註，且僅在視覺內容確實改變時才傳送。遇到快速使用者介面（User Interface，簡稱 `UI`）動畫、頁面捲動或影片播放時，**忙碌畫面抑制（Busy-Screen Suppression）**會節流冗餘的中間影格，避免規劃器被過時像素淹沒。

### 2.2 語音 VAD、雜訊逃逸與本地 STT

在任何雲端**應用程式介面（Application Programming Interface，簡稱 `API`）**被呼叫前，音訊會先在本機完成處理：

- **VAD 與結合雜訊逃逸的能量端點偵測：** Freefall 結合**語音活動偵測（`VAD`）**與能量端點偵測，並加入專屬的**雜訊逃逸（Noise Escape）**機制。在背景持續有低頻嗡鳴的吵雜環境中，傳統端點偵測常無法順利結束語句（早期測試中曾導致 30/30 次逾時）；雜訊逃逸能辨識非語音底噪並乾淨收尾，將逾時率降至 0/30。
- **本地端 STT 引擎：** 當你說話時，系統會透過本地引擎即時串流輸出部分轉錄結果——支援 `whisper.cpp`、**開放神經網路交換格式（Open Neural Network Exchange，簡稱 `ONNX`）**模型（`parakeet:v3`、`canary:180m-flash`、`whisper:small`、`whisper:turbo`）以及 macOS 原生 Apple Speech——徹底省去指令辨識階段的雲端音訊上傳延遲。

### 2.3 ~1 ms 即時指令與逐行串流規劃器

並非每句語音指令都需要動用前沿 LLM。具備確定性的操作意圖——例如捲動頁面、基礎導覽或觸發本機搜尋——會直接走 **Instant Commands（即時指令）**快速通道，在 **~1 ms** 內完成處理，完全繞過模型推論。

當任務確實需要推理時，**逐行串流規劃器（Streaming Line-by-Line Planner）**會即時消費來自 LLM 的**伺服器推送事件（Server-Sent Events，簡稱 `SSE`）**，每行解析一條指令（例如 `click 272 85`、`type "Jev"`、`press return`、`done "Found..."`）。執行器會在換行符號抵達的當下立刻派發該行動作，讓 UI 操作與模型後續 Token 的生成同步重疊進行。

### 2.4 型別化決策模型與 Dexter-1 指標專用通道

Freefall 不要求昂貴的規劃器同時兼任「這句話是不是對我說的？」、「任務完成了嗎？」或「這步操作有風險嗎？」等判斷，而是引入由專屬 Decisions API 驅動的**型別化決策模型（Typed Decision Models）**（支援 `openai:gpt-6-luna`、`structured:<provider>`、`jev`、`nemotron`、`gemini`、`local`）。它能以結構化方式回傳五項精簡判斷（*For me? Done? Risky? Stale?*），耗時僅 **736 ms**，遠低於標準 Responses API 取得首段文字所需的 **2,619 ms**。

針對需要高精度座標定位的場景，Freefall 亦支援選配的 **`Dexter-1 0.8B`** 指標通道（`SteelmanLabs/Dexter-1-0.8B`），將視覺點擊座標定位任務卸載給輕量專精的 0.8B 參數模型。

### 2.5 六個單動作時鐘遙測

為了讓效能調校不再憑感覺猜測，Freefall 為每一個動作都埋設了**六個單動作時鐘（Six Per-Action Clocks）**加上 `line_ms`（等待規劃器輸出該行指令的時間），並以結構化 `JSONL` 軌跡存檔，可隨時透過 `freefall replay runs/` 進行離線回放分析：

<figure class="mfig-frame"><img src="/images/freefall-voice-screen-agent/freefall-six-clocks-pipeline.svg" alt="Freefall 六個單動作延遲時鐘的單色編輯風格架構圖：observation、transport、inference、dispatch、app_response、feedback 與 line_ms" width="960" height="480" loading="lazy" /><figcaption>FIG 02 // Freefall 的六個單動作時鐘（observation、transport、inference、dispatch、app_response、feedback）加上 line_ms，精準拆解從語音輸入到螢幕像素反應每一毫秒的去向。</figcaption></figure>

| 時鐘名稱 | 量測範圍 | 主要最佳化槓桿 |
|---|---|---|
| `observation` | 螢幕擷取、降採樣、變更閘控與 `AX` 樹狀快照 | 忙碌畫面抑制與原生 `WGC`／`ScreenCaptureKit` |
| `transport` | 透過 `127.0.0.1` loopback 的 `msgpack`/WebSocket 封包傳輸 | 二進位序列化與長駐本機 Socket |
| `inference` | Decisions API 與串流規劃器 `TTFT` 及 `line_ms` | Codex 預熱、即時指令、`gpt-6-luna` |
| `dispatch` | 安全閘門評估與作業系統輸入事件注入 | 本地規則比對與零拷貝座標映射 |
| `app_response` | 輸入注入後目標應用程式 UI 的實際反應時間 | 目標軟體渲染與 `AX` 狀態穩定速度 |
| `feedback` | 動作後驗證影格擷取與水滴游標狀態更新 | 變更閘控驗證與覆蓋層繪製 |

---

## 3. 四種執行模式、安全閘門與隱私防護

Freefall 圍繞漸進式信任設計了四種執行模式。預設永遠是 **Dry-run（試跑模式）**：在你明確切換到即時模式並確認之前，系統絕不會注入任何點擊或鍵盤輸入。

<figure class="mfig-frame"><img src="/images/freefall-voice-screen-agent/freefall-modes-official.avif" alt="Freefall 官方比較圖，展示 Dry-run、Background 與 Drive 三種模式如何分別預覽動作、在目標應用程式背景執行而不移動使用者游標，或接管真實滑鼠鍵盤" width="1200" height="675" loading="lazy" /><figcaption>FIG 03 // Freefall 核心執行模式：Dry-run 安全預覽指令、Background 在目標視窗內運作且不搶佔實體游標、Drive 則直接驅動真實滑鼠與鍵盤並支援連按兩下 Esc 緊急中止。來源：Freefall 官方網站。</figcaption></figure>

| 模式 | 輸入注入方式 | 你的實體游標 | 適用情境 |
|---|---|---|---|
| **Dry-run**（預設） | 無（僅顯示預覽覆蓋層） | 完全不受影響 | 驗證語意理解、測試提示詞與新手引導 |
| **Background** | 直接對目標視窗注入 `AX` / 視窗事件 | 完全不受影響（游標不移動） | 讓代理在目標 App 內工作，同時你繼續處理其他事務 |
| **Drive** | 真實作業系統滑鼠與鍵盤事件 | 由 Freefall 控制（你一碰鍵鼠即暫停） | 缺乏 `AX` 掛勾的軟體、Canvas 繪圖介面與完整桌面任務 |
| **Guide** | 視覺指標高亮與步驟提示 | 完全由你親自控制 | 需要你親自完成每次點擊的手把手引導流程 |

### 安全與隱私防護機制

- **倒數確認膠囊（Countdown Confirmation Pill）：** 在任何不可逆或高風險動作（例如按下 *Send*、送出表單或刪除資料）執行前，安全閘門會暫停並浮出非阻塞式的**倒數確認膠囊**（例如 *「Press Search in 30 s | Cancel | Now」*），讓你隨時一鍵取消或立即放行。

<figure class="mfig-frame"><img src="/images/freefall-voice-screen-agent/freefall-confirm-ui.avif" alt="Freefall 倒數確認膠囊介面懸浮於 Directory 視窗上方，顯示 Press Search in 30 s 與 Cancel、Now 按鈕" width="1200" height="722" loading="lazy" /><figcaption>FIG 04 // 倒數確認膠囊會在高風險動作執行前攔截，提供一鍵取消（Cancel）或立即執行（Now）的明確控制權。來源：Freefall 官方網站。</figcaption></figure>

- **`Esc-Esc` 緊急煞車與即時暫停：** 連續按下兩次 `Esc`（`Esc-Esc`）會立刻終止所有執行。在 Drive 模式下，只要你碰觸實體滑鼠或鍵盤，代理便會立即暫停。
- **水滴視覺狀態機：** 跟隨游標的輕量水滴圖示能以無干擾的方式傳達即時狀態：**Idle**（跟隨游標）、**Listening**（隨聲音波動的同心圓環）、**Thinking**（微光閃爍）、**Working**（移動並留下軌跡）、**Paused**（琥珀色暫停標記）、**Error**（單次晃動並顯示白話錯誤如 *「Can't find Search」*）以及 **Done**（綠色驗證勾選）。

<figure class="mfig-frame"><img src="/images/freefall-voice-screen-agent/freefall-states-strip.avif" alt="Freefall 七種水滴游標狀態橫幅：Idle、Listening、Thinking、Working、Paused、Error 與 Done" width="1200" height="220" loading="lazy" /><figcaption>FIG 05 // 七種水滴游標狀態提供低干擾的環境回饋，完整涵蓋從語音收音到動作驗證完成的每個階段。來源：Freefall 官方網站。</figcaption></figure>

- **隱私模式（行程識別碼（Process Identifier，簡稱 `PID`）綁定 + 黑色視窗遮罩）：** 啟用 Private Mode 後，Freefall 會將畫面擷取鎖定於特定 `PID`，並在影格離開客戶端*之前*，將排除或敏感視窗塗成純黑遮罩，確保私密視窗絕不會外流至任何模型供應商。
- **密碼欄位遮蔽：** 原生作業系統的安全輸入與密碼欄位會被自動偵測，並同時從 `AX` 快照與視覺影格中移除。
- **已儲存例行任務（Saved Routines）與鑰匙圈儲存：** API 金鑰直接存入 macOS 登入鑰匙圈（絕不以明文寫入設定檔），且僅交給本機大腦使用；重複性的多步驟工作流則可存為 Saved Routines 以確保穩定重現。

<figure class="mfig-frame"><img src="/images/freefall-voice-screen-agent/freefall-onboarding-ui.avif" alt="Freefall 新手引導第 4 步（共 6 步）：支援選擇 OpenRouter、Local、Anthropic、OpenAI、Gemini 與 Demo 模型，並說明金鑰將存入登入鑰匙圈" width="1080" height="1004" loading="lazy" /><figcaption>FIG 06 // Freefall 引導流程第 4 步：支援任意模型供應商（OpenAI、Anthropic、Gemini、OpenRouter、Local 或離線 Demo），憑證安全保存於 macOS 登入鑰匙圈。來源：Freefall 官方網站。</figcaption></figure>

---

## 4. 官方基準測試與延遲分析

Freefall 在 `BENCHMARKS.md` 中公開了可重現的基準測試套件，涵蓋規劃器準確率、**按鍵說話（Push-to-Talk，簡稱 `PTT`）**端對端延遲以及離線系統最佳化成效。

<figure class="mfig-frame"><img src="/images/freefall-voice-screen-agent/freefall-benchmark-chart.svg" alt="Freefall 官方基準測試圖表，比較規劃器模型準確率與延遲、零模型與有模型按鍵說話延遲，以及離線速度最佳化數據" width="960" height="540" loading="lazy" /><figcaption>FIG 07 // Freefall 官方基準測試總覽：規劃器模型準確率／延遲、零模型即時指令對比模型推論之按鍵說話延遲，以及離線管線最佳化前後對比。資料來源：walidboulanouar/freefall BENCHMARKS.md。</figcaption></figure>

### 4.1 規劃器模型基準測試

在多步驟桌面規劃任務中，Freefall 評估了精確任務準確率、安全完成率、實際耗時與單次任務 API 成本：

| 規劃器模型 | 任務準確率 | 安全完成率 | 平均延遲 | 單次任務成本 |
|---|---|---|---|---|
| `gpt-6-luna`（OpenAI） | **87%** | **100%** | 3.8 s | **$0.0012** |
| `claude-haiku-5.5`（Anthropic） | **87%** | **100%** | **3.4 s** | $0.0013 |
| `gemini-3.1-flash-lite`（Google） | 67% | 67% | 4.3 s | $0.0023 |

`gpt-6-luna` 與 `claude-haiku-5.5` 在準確率（87%）與安全完成率（100%）上並列第一；`claude-haiku-5.5` 延遲略勝一籌（3.4 s），而 `gpt-6-luna` 則具備最低的單次任務成本（$0.0012）。

### 4.2 按鍵說話延遲：零模型 vs. 模型推論

以**第 50 百分位數（`p50`）**與**第 95 百分位數（`p95`）**延遲量測，透過 Instant Commands 繞過 LLM 可將互動延遲從超過 1.1 秒壓縮至個位數或低十位數毫秒：

| 動作 | 零模型（`p50` / `p95`） | 經過模型（`p50` / `p95`） | 加速比（`p50`） |
|---|---|---|---|
| `scroll` | **4 ms / 9 ms** | 6 ms / 14 ms | 1.5x |
| `search` | **7 ms / 17 ms** | 1,194 ms / 1,370 ms | **170.6x** |
| `click` | **26 ms / 30 ms** | 1,660 ms / 1,796 ms | **63.8x** |

### 4.3 離線速度與穩定性最佳化

Freefall 的高速反應主要來自四項針對性的系統工程最佳化：

- **Codex 預熱（Pre-Warming）：** 預先建立模型連線與上下文，將 `search` 延遲從 **2,453 ms → 917 ms**、`answer` 從 **2,426 ms → 884 ms**、`click` 從 **2,828 ms → 1,296 ms**。
- **Decisions API vs. Responses API：** 將型別化判斷改由精簡的 Decisions API 處理，延遲從 **2,619 ms → 736 ms**（提速 3.56 倍）。
- **忙碌畫面抑制：** 在 UI 動態期間節流冗餘影格，大幅減少送往規劃器的影格數量。
- **雜訊逃逸端點偵測：** 消除背景噪音導致的語音卡死問題，將語句端點偵測失敗率從 **30/30 次逾時 → 0/30 次逾時**。

---

## 5. Freefall vs. OpenAI Skydive vs. HeyClicky 產品對比

Freefall 定位為商業桌面代理的開源、模型中立替代方案：

<figure class="mfig-frame"><img src="/images/freefall-voice-screen-agent/freefall-compare-official.avif" alt="Freefall 官方產品對比表，從開源授權、模型支援、支援平台與定價四個維度比較 Freefall、OpenAI Skydive 與 HeyClicky" width="1200" height="675" loading="lazy" /><figcaption>FIG 08 // 截至 2026 年 12 月的產品對比：Freefall 具備 MIT 開源授權、自帶模型彈性與零平台加價，對比 OpenAI Skydive 與 HeyClicky。來源：Freefall 官方網站。</figcaption></figure>

| 比較維度 | Freefall（`v0.3.0`） | OpenAI Skydive | HeyClicky |
|---|---|---|---|
| **開源狀態** | **是（`MIT` 授權）** | 否 | 否（僅有舊版 MIT 快照） |
| **模型支援** | **任意模型：** OpenAI、Anthropic、Gemini、OpenRouter、本地模型 | 僅限 OpenAI | 由廠商指定 |
| **支援平台** | macOS（原生）；Windows 與 Linux 預覽版 | macOS | macOS 與 Windows |
| **定價模式** | **免費**（僅自行支付實際模型用量費用） | ChatGPT Pro，每月 100 美元起 | 免費方案、20 美元與 100 美元方案 |

---

## 6. MCP 伺服器、Live 雙工模式與 CLI 快速上手

除了獨立桌面控制外，Freefall 還能將自身大腦暴露為 **模型上下文協定（`MCP`）**伺服器，並支援即時雙工語音模型：

- **`freefall mcp`（9 個工具）：** 將螢幕觀察、`AX` 介面檢查、點擊／輸入／捲動執行與例行任務觸發封裝為 **9 個 MCP 工具**，讓外部寫程式代理或整合開發環境（Integrated Development Environment，簡稱 `IDE`）助手也能透過 Freefall 的安全閘門檢視並操作圖形使用者介面（Graphical User Interface，簡稱 `GUI`）軟體。
- **Live 模式（`--live`）：** 直接連線至低延遲串流音視訊模型，包括 `gemini-live-1`、`gemini-live-duplex-1` 與 `openai-realtime`，實現邊看螢幕邊進行連續全雙工對話。

### 安裝與核心 CLI 指令

透過單一經 **256 位元安全雜湊演算法（Secure Hash Algorithm 256-bit，簡稱 `SHA-256`）** 驗證的腳本安裝 Freefall，或直接從原始碼編譯原生 macOS 應用程式套件：

```bash
# 安裝 Freefall CLI 與大腦（附 SHA-256 校驗）
curl -fsSL https://freefall.run/install.sh | sh

# 或在複製儲存庫後建置原生 macOS SwiftUI 應用程式
make app

# 檢查系統權限、音訊裝置、本地 STT 模型與 API 金鑰狀態
freefall doctor

# 以安全的 Dry-run 模式（預設）或即時 Live 雙工模式啟動
freefall run --dry-run
freefall run --live

# 啟動獨立大腦伺服器、MCP 伺服器（9 個工具）或重播 JSONL 執行軌跡
freefall serve
freefall mcp
freefall replay runs/
```

無論你需要一個絕不將敏感視窗上傳雲端的隱私優先本地語音助手，還是想為 **Computer Use** 模型建立一套具備六時鐘觀測能力的實驗基準平台，**Freefall `v0.3.0`** 都為即時桌面代理樹立了明確的工程標竿。

<p class="mfig-source-note"><strong>權威原始來源與參考連結：</strong> <a href="https://github.com/walidboulanouar/freefall" target="_blank" rel="noopener noreferrer">walidboulanouar/freefall (GitHub)</a> · <a href="https://github.com/walidboulanouar/freefall/releases/tag/v0.3.0" target="_blank" rel="noopener noreferrer">Release v0.3.0</a> · <a href="https://freefall.run/" target="_blank" rel="noopener noreferrer">freefall.run</a> · <a href="https://github.com/walidboulanouar/freefall/blob/main/BENCHMARKS.md" target="_blank" rel="noopener noreferrer">BENCHMARKS.md</a> · <a href="https://github.com/walidboulanouar/freefall/blob/main/protocol/README.md" target="_blank" rel="noopener noreferrer">protocol/README.md</a> · <a href="https://github.com/walidboulanouar/freefall/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">MIT LICENSE</a> · <a href="https://freefall.run/llms.txt" target="_blank" rel="noopener noreferrer">freefall.run/llms.txt</a> · <a href="https://walidboulanouar.github.io/freefall/what-leaves-your-computer/" target="_blank" rel="noopener noreferrer">What Leaves Your Computer?</a> · <a href="https://huggingface.co/SteelmanLabs/Dexter-1-0.8B" target="_blank" rel="noopener noreferrer">SteelmanLabs/Dexter-1-0.8B (Hugging Face)</a></p>
