---
title: "jcode：專為平行終端機多代理開發打造的 Rust 編碼代理框架"
description: "深入解析 Rust 編碼代理框架 jcode（v1.11.7 / 1.11.8）：共享守護行程、單層 Swarm 扇出、TypeSafe Jev 記憶檢索與實測 PSS 基準。"
pubDate: 2026-12-22T15:56:00+01:00
category: "AI Agents"
featured: false
author: "Alex Trinity"
readTime: "9 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "jcode 官方啟動畫面，展示雙欄終端機介面同時執行多個平行編碼工作階段與環面標誌"
tags: ["AI Agents", "Rust", "Coding Agents", "Terminal UI", "Multi-Agent", "MCP", "Swarm Orchestration", "Open Source", "Prompt Caching"]
keywords: ["jcode", "1jehuang jcode", "Rust 編碼代理框架", "多代理開發工作流", "jcode serve 守護行程", "jcode swarm 扇出", "TypeSafe Jev 記憶檢索", "jcode PSS 基準測試", "ratatui-jcode", "agentgrep", "KV 快取監控", "self-dev reload", "無伺服器中繼 socket", "MCP 共享池", "set_context_cap", "phases lanes items 待辦層級", "jcode optimization SKILL.md", "MIT Rust Edition 2024", "YC S26 jcode", "Claude Code 替代方案"]
---

# jcode：專為平行終端機多代理開發打造的 Rust 編碼代理框架

在終端機跑一個編碼代理很容易；但要同時跑十個甚至十七個代理，又不吃爆記憶體、不重複啟動 **MCP**（Model Context Protocol）工具伺服器、也不讓兩個代理彼此默默覆蓋程式碼，就成了扎實的系統工程問題。由 Jeremy Huang（`1jehuang`，**Y Combinator S26**）開發的 **jcode**（`1jehuang/jcode`）以 **Rust Edition 2024**（`MIT` 授權）重構這條路徑，將核心拆為約 **90+ 個 crate** 的大型 workspace，並內建客製化的 **`ratatui`** 分支（`vendor/ratatui-jcode/{ratatui-core,ratatui-widgets}`）。截至 2026 年 12 月 22 日，儲存庫累計 **23,637 顆星**、**2,774 次 fork**、**3.63M 次 GitHub 下載**（`docs/badges/downloads.json`），最新 GitHub Release 為 **`v1.11.7`**（2026-12-19 發布，含 11 個發布資產），`Cargo.toml` 版本為 **`1.11.8`**。

<p class="mfig-source-note"><span class="mfig-source-label">原文連結</span> <a href="https://github.com/1jehuang/jcode" target="_blank" rel="noopener noreferrer">1jehuang/jcode (GitHub Repository)</a> · <a href="https://github.com/1jehuang/jcode/releases/tag/v1.11.7" target="_blank" rel="noopener noreferrer">v1.11.7 Release</a> · <a href="https://jcode.sh" target="_blank" rel="noopener noreferrer">jcode.sh</a> · <a href="https://jcode.sh/docs" target="_blank" rel="noopener noreferrer">jcode Docs</a> · <a href="https://www.ycombinator.com/companies/jcode" target="_blank" rel="noopener noreferrer">Y Combinator S26 Profile</a> · <a href="https://github.com/1jehuang/jcode/blob/master/.jcode/skills/optimization/SKILL.md" target="_blank" rel="noopener noreferrer">內建 Agent Skill (.jcode/skills/optimization/SKILL.md)</a> — 以上官方連結均於 2026 年 12 月 22 日確認回傳 HTTP 200。</p>

---

## 1. 專案總覽：為何 jcode 選擇原生 Rust 與共享架構

多數命令列編碼代理把每個終端機分頁當成彼此隔離的獨立行程，導致記憶體與啟動時間線性膨脹。**jcode** 採取相反設計：將輕量終端機用戶端與分離式背景守護行程（daemon）解耦，由單一守護行程統一管理工作階段、共享工具池、Swarm 訊息與熱重載。

| 維度 | 驗證數據（2026-12-22 快照） |
| :--- | :--- |
| **儲存庫與授權** | `1jehuang/jcode`（`MIT`），預設分支 `master` |
| **作者與團隊批次** | Jeremy Huang（`1jehuang`，X: `@1jehuang`），Y Combinator **S26** |
| **語言與工作區** | Rust Edition 2024（約 90+ crates + vendored `ratatui-jcode`） |
| **發布 / Crate 版本** | GitHub Release **`v1.11.7`**（`2026-12-19`）· `Cargo.toml` **`1.11.8`** |
| **社群與下載量** | **23,637** stars · **2,774** forks · **3.63M** GitHub 下載 |
| **版本節奏** | 極高頻迭代（2026-12-17 的 `v1.10.0` 至 12-19 的 `v1.11.7`） |
| **記憶檢索引擎** | **TypeSafe `Jev`** 型別化相關性決策（預設建置不含 ONNX / 向量嵌入） |
| **內建 Agent Skill** | [`.jcode/skills/optimization/SKILL.md`](https://github.com/1jehuang/jcode/blob/master/.jcode/skills/optimization/SKILL.md) |

工作區涵蓋核心執行層（`jcode-agent-runtime`、`jcode-app-core`、`jcode-base`、`jcode-core`、`jcode-protocol`、`jcode-storage`、`jcode-transport`、`jcode-harness-api`、`jcode-harness-api-server`、`jcode-sdk`）、**TUI** 繪製層（`jcode-tui*`、`jcode-terminal-image`、`jcode-render-core`）、多代理協調層（`jcode-swarm-core`、`jcode-plan`、`jcode-todo-policy`、`jcode-task-types`、`jcode-selfdev-types`、`jcode-compaction-core`、`jcode-overnight-core`）、多供應商整合（Anthropic、OpenAI、OpenRouter、Gemini、Copilot、Antigravity、Bedrock、Cursor runtime、Grok build runtime、Azure auth，以及 `jcode-provider-doctor`、`jcode-schema-dialect`），以及附屬模組（`jcode-serverless`、`jcode-serverless-tui`、`jcode-companion`、`jcode-voice`、`jcode-pdf`、`jcode-codemode`）。

### 安裝與更新通道

```bash
# macOS 與 Linux
curl -fsSL https://jcode.sh/install | bash

# 預發布版（Linux x86_64，支援線上熱更新執行中的工作階段）
curl -fsSL https://jcode.sh/install | bash -s -- --prerelease
```

```powershell
# Windows（請用 PowerShell，勿用 Git Bash）— 自動選擇 x64 或 ARM64
irm https://jcode.sh/install.ps1 | iex
jcode
```

可透過 `jcode update --prerelease` / `jcode update --stable`（或工作階段內 `/update prerelease` / `/update stable`）切換通道。**jcode** 也支援影片輸入：將影片拖進終端機或執行 `jcode run --video clip.mp4 'What changes on screen?'`。官方 README 註明，使用 OpenAI API key 呼叫 GPT-6.3 Astra 可同時請求畫面影格與音訊，而 ChatGPT/Codex 登入則僅會取得時間戳記影格（**無音訊**）。

---

## 2. 共享守護行程架構與本地無伺服器中繼

與其為每個終端機分頁啟動完整執行期，相容的終端機會共同連往單一分離式背景**守護行程**（`jcode serve`，透過 `setsid()` 啟動）。

<figure class="mfig"><img src="/images/jcode/fig01-daemon-swarm-architecture.zh-hant.svg" alt="jcode 單色架構圖：展示多個終端機透過 Unix socket 或具名管道連線至分離式共享守護行程、本地無伺服器中繼、MCP 工具池與根節點單層 Swarm 扇出" width="960" height="460" loading="eager" /><figcaption>FIG 01 // jcode 的分離式守護行程拓撲：相容終端機共享 <code>jcode.sock</code>（Windows 為具名管道），無伺服器互動啟動共享 <code>jcode-sl-&lt;digest&gt;.sock</code>，僅 depth-0 根節點可單層扇出 Swarm 子代理並具備自動檔案衝突通知。</figcaption></figure>

`docs/SERVER_ARCHITECTURE.md` 中的關鍵機制如下：

- **IPC 傳輸與註冊表：** Linux 與 macOS 使用 **Unix socket**（`/run/user/$UID/jcode.sock`）；Windows 使用**具名管道（named pipe）**。除錯通道為 `jcode-debug.sock`，執行中的伺服器會登記於 `~/.jcode/servers.json`。
- **易讀命名規則：** 伺服器會取得形容詞或動詞前綴（如 `blazing`、`frozen`、`swift`），每個工作階段取得動物名詞（如 `fox`、`bear`、`owl`），組成如 `blazing fox` 的識別名稱。
- **共享 MCP 工具池：** 多個工作階段共用守護行程內的單一 MCP 工具連線池，避免每個分頁重複啟動外部子行程。
- **閒置自動逾時：** 當沒有連線用戶端且沒有存活的無頭 Swarm 工作者時，共享伺服器會在固定 **300 秒（5 分鐘）** 後結束（每 10 秒檢查一次）。
- **本地無伺服器中繼（Serverless Relay）：** 互動式無伺服器啟動會共享獨立的本地中繼 socket（`jcode-sl-<digest>.sock`，與 `jcode.sock` 分離），並依驗證帳號與相容設定隔離。
- **單次無頭模式：** `jcode run` 預設會在同行程內建立 `Agent`，不啟動守護行程；但只要呼叫到 `swarm` 工具，就會按需自動啟動伺服器。
- **Self-Dev `/reload` 熱重載：** jcode 可進入自我開發模式修改、編譯與測試自身的 Rust 原始碼，接著執行 `/reload`。伺服器會對**相同的 socket 路徑**呼叫 `exec` 切換至新二進位檔，用戶端會自動重連而不中斷現有工作階段。

<figure class="mfig"><img src="/images/jcode/official-resume-menu.avif" alt="jcode 官方恢復選單截圖，展示終端機介面內的多工作階段清單與即時預覽窗格" width="1400" height="857" loading="lazy" /><figcaption>FIG 02 // jcode 官方工作階段恢復選單與即時預覽窗格，讓開發者在共享守護行程管理的多個平行工作階段間快速切換。來源：<a href="https://jcode.sh" target="_blank" rel="noopener noreferrer">jcode.sh</a>。</figcaption></figure>

---

## 3. 根節點單層 Swarm 扇出與自動檔案衝突通知

**jcode** 的多代理協作刻意加上邊界條件，確保除錯與狀態追蹤可控。透過 `/effort swarm` 啟用時，不會改動系統提示詞，而是在每則使用者訊息附加 `"Use swarms to get things done in parallel."`，並讓根工作階段以 `agents.swarm_root_effort` 執行。

- **已移除舊版 `swarm-deep`：** 舊的任務圖模式（`task_graph`、`expand_node`、`complete_node`、`inject_gap`）已從架構中移除。
- **根節點單層扇出：** 僅 depth-0 根工作階段能生成工作者代理。工作者透過 `report_back_to_session_id` 回報，**不可**再遞迴生成孫代理。
- **5 分鐘平行度提醒：** 若根節點單回合執行滿 5 分鐘且活躍工作者少於 2 個，jcode 會送出一次性提醒，詢問獨立任務是否適合平行化。
- **自動檔案衝突通知：** 當代理 A 修改了代理 B 已經讀取過的檔案，守護行程會主動通知代理 B「腳下的程式碼已變動」，讓它自行檢視 diff 或判斷是否忽略。
- **自動回傳工作者輸出尾段：** 所屬工作者完成被指派的回合後，伺服器會自動將有界限的輸出尾段轉交給協調者，無需額外呼叫回報工具。
- **通訊與生命週期：** 支援私訊（DM）、儲存庫範圍廣播、全伺服器廣播與頻道。生命週期狀態涵蓋 `spawned`、`ready`、`running`、`blocked`、`completed`、`failed`、`stopped`、`crashed`。
- **帶外共享計畫：** 每個 `swarm_id` 僅有一份由根協調者擁有的 `VersionedPlan`，存放在守護行程快照中而非 git 儲存庫內，因此可跨重載與當機保留。亦可選用 git worktree 隔離平行修改。

<figure class="mfig"><img src="/images/jcode/official-swarm-conflict.avif" alt="jcode 官方截圖，展示 Swarm 檔案衝突自動通知提醒另一個工作階段檔案已被修改" width="1080" height="1322" loading="lazy" /><figcaption>FIG 03 // 官方 Swarm 檔案衝突通知實拍：當某個工作者編輯了另一工作階段先前記錄讀取的檔案，守護行程會自動發出警示。來源：<a href="https://jcode.sh" target="_blank" rel="noopener noreferrer">jcode.sh</a>。</figcaption></figure>

---

## 4. Harness 工程細節：搜尋、快取監控與計畫層級

除了守護行程與 Swarm，[`docs/HARNESS.md`](https://github.com/1jehuang/jcode/blob/master/docs/HARNESS.md) 記錄了多項降低無效 token 消耗的底層設計：

- **`agentgrep`：** 專為代理打造的程式碼搜尋工具（`crates/jcode-app-core/src/tool/agentgrep.rs`），回傳符合項目及其外層檔案結構（函式與位置），並依代理已看過的內容自適應裁切輸出，減少重複上下文。
- **KV 快取監控器：** 追蹤供應商回報的提示詞快取用量並比對請求簽章（`crates/jcode-base/src/kv_cache_monitor.rs`），在代理內部偵測顯著快取未命中並發出分類事件。
- **`phases → lanes → items` 待辦層級：** phase 依序執行、同一 phase 內的 lane 可平行推進，並可透過 `after` 前置條件讓特定 lane 在先前任務完成後提早啟動。
- **單工作階段上下文上限（`set_context_cap`）：** 為每個工作階段設定持久化壓縮預算（絕不超過模型上限）。
- **子行程環境變數與代理隔離：** `SetSessionEnv` 提供暫時性單工作階段環境覆寫（明確註明在守護行程重啟或 `/reload` 後遺失）與 `webfetch`/`websearch` 的 HTTP 代理路由（`HTTP_PROXY`、`HTTPS_PROXY`、`ALL_PROXY`、`NO_PROXY`），LRU 快取池上限為 32 組設定。
- **Bridge 清理與計費追蹤：** `jcode api-bridge --stdio --cleanup-on-eof` 會在 stdin EOF 時取消待辦工作並封存暫時工作階段；`token_usage` 追蹤 `prompt_tokens`、快取讀寫（`cache_write_ttls`）與 API 等價計費（`metered` nanos、`unpriced`、`partial`）。

<figure class="mfig"><img src="/images/jcode/official-cache-cold.avif" alt="jcode 官方截圖，展示終端機介面內的 KV 快取冷未命中警示" width="1080" height="1322" loading="lazy" /><figcaption>FIG 04 // 官方 KV 快取冷未命中（cache cold）通知，在提示詞前綴變動導致快取失效時提醒開發者。來源：<a href="https://jcode.sh" target="_blank" rel="noopener noreferrer">jcode.sh</a>。</figcaption></figure>

---

## 5. 記憶檢索機制：改用 TypeSafe `Jev`，非預設 ONNX 嵌入

> **與舊版第三方文章的重要勘誤：** 網路上仍有不少早期文章將 **jcode** 描述為採用本地 ONNX 語意向量嵌入。這個說法已經**過時**。依據 [`docs/MEMORY_ARCHITECTURE.md`](https://github.com/1jehuang/jcode/blob/master/docs/MEMORY_ARCHITECTURE.md)（2026 年 9 月 19 日更新），**預設建置已不再包含 ONNX / tokenizer 向量嵌入堆疊**；`embeddings` Cargo feature 僅保留給歷史基準測試與除錯時手動啟用。

現在 jcode 的記憶召回改採 **TypeSafe `Jev` 型別化相關性決策**：

- **無本地向量資料庫：** 檢索流程內沒有向量資料庫、沒有嵌入模型、沒有 BM25 預過濾、沒有生成式重排器，也沒有旁路 LLM。
- **相容本地儲存格式：** 記憶仍存放在本機 `~/.jcode/memory/global.json` 與 `~/.jcode/memory/projects/<working-directory-hash>.json`。
- **`auto` 供應商順序：** (1) Jcode 閘道訂閱（`/v1/decisions`）、(2) OpenRouter（`openrouter.ai/api/alpha/decisions`）、(3) TypeSafe（`api.typesafe.ai/v1/systemone`）、(4) AI/ML API（`api.aimlapi.com/v1/decisions`）。
- **批次限制與 fail-closed：** 單批最多 **24 筆記憶**、請求編碼上限 **64 KiB**、整體選擇時限 **60 秒**，自動召回最多回傳 **5 筆**（可為 0 筆）。相關性門檻範圍為 `0.8..=1.0`；任一批次失敗即判定整體無效（**fail closed**，不做靜默降級）。
- **隱私權衡：** 記憶檔案本身留在本機硬碟，但執行 Jev 召回時會將聚焦查詢與候選記憶傳送給所選的遠端決策供應商。

---

## 6. 已驗證記憶體與啟動基準（依日期嚴格區分）

編碼代理社群常把不同日期、不同測試方法的數據混為一談。以下將 **2026 年 12 月 20–21 日的腳本化 PSS 基準**與 **2026 年 10 月 21 日的實機模型快照**明確分列。

<figure class="mfig"><img src="/images/jcode/fig02-pss-memory-benchmarks.zh-hant.svg" alt="靜態單色長條圖：展示 jcode 2026 年 12 月 21 日在本地無頭、無伺服器無頭、本地終端與無伺服器終端下優化前後的額外工作階段 PSS 記憶體開銷" width="960" height="460" loading="lazy" /><figcaption>FIG 05 // 已驗證之 2026 年 12 月 21 日每新增一工作階段 PSS（MiB，5 組配對差值中位數 <code>(PSS_10 - PSS_1) / 9</code>），比較 commit <code>0e21bac71</code> 與 <code>a0e9d2a13</code>。模型回覆採腳本模擬，守護行程、工具與終端皆為真實執行。</figcaption></figure>

### A. 2026 年 12 月 21 日 — 無伺服器 vs. 本地終端 PSS

來源：[`docs/benchmarks/session-pss-2026-12-21.md`](https://github.com/1jehuang/jcode/blob/master/docs/benchmarks/session-pss-2026-12-21.md)。於 Linux x86-64（Intel Core Ultra X9 388H、16 CPUs、Linux 7.3.6、glibc 2.44、Rust 1.99.1）比較 `0e21bac71` 與 `a0e9d2a13`。模型回覆為**腳本模擬**，代理迴圈、工具（`bash`、`read`、`agentgrep`）、終端與守護行程皆為真實元件。此數據**不是**跨工具對比，亦不含遠端閘道與外部推論。

| 工作負載 | 優化前（MiB/新增） | 優化後（MiB/新增） | 變化 | 優化後 1 個工作階段 | 優化後 10 個工作階段 |
| :--- | ---: | ---: | ---: | ---: | ---: |
| **本地無頭，5 回合** | 0.61 | **0.62** | +0.02 | 56.24 MiB | 61.84 MiB |
| **無伺服器無頭，5 回合** | 0.49 | **0.48** | -0.01 | 52.93 MiB | 57.64 MiB |
| **本地終端，5 回合** | 7.09 | **6.95** | -0.14 | 93.98 MiB | 156.32 MiB |
| **無伺服器終端，5 回合** | 7.87 | **6.92** | -0.95 | 92.99 MiB | 155.06 MiB |
| **本地終端，無回合** | 6.39 | **6.10** | -0.29 | 85.19 MiB | 140.66 MiB |
| **無伺服器終端，無回合** | 7.08 | **6.31** | -0.77 | 84.13 MiB | 140.56 MiB |

驅動這波改善的關鍵工程手段包含：將 TLS/HTTP 初始化移至短生命週期執行緒（原生根憑證原本會產生 4,567,752 bytes 配置流量並讓 glibc 頁面常駐）、去重不可變靜態表（登入目錄 8→1、相容供應商目錄 12→1、Unicode 大小寫表 2→1，每行程 dirty relocation 頁從 3,600 KiB 降至 3,376 KiB）、將 companion 排程執行緒上限設為 4（16 核主機上由 18 條降至 6 條），以及終端啟動時跳過未使用的 CLI 子指令建構。

### B. 2026 年 12 月 20 日 — 無頭與終端 PSS

來源：[`docs/benchmarks/session-pss-2026-12-20.md`](https://github.com/1jehuang/jcode/blob/master/docs/benchmarks/session-pss-2026-12-20.md)。同套腳本化方法比較 `c9516e5e0` 與 `9e33c884f`：

| 工作負載 | 優化前（MiB/新增） | 優化後（MiB/新增） | 降幅 | 優化後 1 / 10 個工作階段 |
| :--- | ---: | ---: | ---: | ---: |
| **無頭，5 回合** | 1.41 | **0.67** | -52% | 56.09 / 62.02 MiB |
| **本地終端，5 回合** | 8.89 | **7.21** | -19% | 94.25 / 159.09 MiB |
| **全新本地終端** | 7.49 | **6.55** | -13% | — / 145.01 MiB |
| **全新無伺服器終端** | 8.01 | **7.19** | -10% | — / 148.90 MiB |

優化來自目錄比對後跨工作階段共享工具定義、消除重複的用戶端對話紀錄，以及重用終端機前一影格而非保留第三份複本。

### C. 2026 年 10 月 21 日 — 早期跨工具實機模型快照

來源：`README.md` `<details>` 區塊（commit `e168c36c` 的 `scripts/bench_headless_memory.py`）。請勿與上方 12 月的腳本化 PSS 混用：

| 工具 | 首次工作階段記憶體 | 每新增工作階段記憶體 | 相較 jcode 倍率 | 首次可輸入時間（10 次啟動） |
| :--- | ---: | ---: | ---: | ---: |
| **jcode** | **71.3 MB** | **~3.3 MB** | 基準 | **19.1 ms**（基準） |
| **OpenCode** | 637.1 MB | ~5.9 MB | 1.8× | 1047.9 ms（慢 54.9×） |
| **pi** | 84.0 MB | ~79.6 MB | 24.1× | 596.4 ms（慢 31.2×） |
| **Claude Code** | 272.9 MB | ~169.3 MB | 51.3× | 3512.8 ms（慢 183.9×） |
| **Codex CLI** | 398.6 MB | ~194.1 MB | 58.8× | 905.8 ms（慢 47.4×） |

> **舊版圖表提醒：** 儲存庫內仍留有一張早期靜態圖 `assets/demos/jcode-vs-claude-code.png`，上面標示的是較舊的單機數據（`67 MB` 執行檔、`30 MB` 待機 RAM、`8 ms` 啟動、10 工作階段 `~970 MB` vs. Claude Code `213 MB`、`203 MB`、`124 ms`、`~2+ GB`）。引用時切勿將該舊圖數據與 10 月 21 日或 12 月 20–21 日的基準混淆。

---

## 7. 內建 Agent Skill：`optimization`

除了代理框架本身，jcode 亦在 [`1jehuang/jcode`](https://github.com/1jehuang/jcode) 內建了效能最佳化 Skill：[`.jcode/skills/optimization/SKILL.md`](https://github.com/1jehuang/jcode/blob/master/.jcode/skills/optimization/SKILL.md)。該檔案規範了效能、延遲、吞吐量與記憶體最佳化的標準流程：先定義目標指標、完整量測、歸因瓶頸、以靜態分析驗證，並優先處理宏觀最佳化再進入微調。其 `allowed-tools` 清單涵蓋 `bash, read, write, grep, agentgrep, batch, todo`，正好對應專案自身推進 PSS 最佳化的開發節奏。

---

## 8. 技術名詞速查表（Glossary）

| 術語 / 縮寫 | 白話說明 |
| :--- | :--- |
| **TUI** | 終端機使用者介面（Terminal User Interface），直接在終端機內繪製全螢幕互動畫面，不依賴瀏覽器或 Electron。 |
| **Daemon** | 守護行程；透過 `setsid()` 獨立於單一終端機分頁的長期背景服務行程（`jcode serve`）。 |
| **Unix Socket** | Linux 與 macOS 上以本地檔案路徑（`/run/user/$UID/jcode.sock`）進行高速行程間通訊（IPC）的介面。 |
| **Named Pipe** | 具名管道；Windows 上用來連接終端機用戶端與 jcode 守護行程的對應 IPC 機制。 |
| **PSS** | 比例集合大小（Proportional Set Size）；Linux `/proc/<pid>/smaps_rollup` 指標，會依比例攤分多個行程共享的記憶體頁。 |
| **RSS** | 常駐集合大小（Resident Set Size）；單一行程映射到的總記憶體頁數，在多行程共享架構下容易重複計算。 |
| **KV Cache** | 鍵值快取 / 提示詞快取；供應商端重用重複的提示詞前綴，以降低延遲與 token 成本。 |
| **MCP** | Model Context Protocol；連接外部工具伺服器的開放協定，在 jcode 守護行程內由多個工作階段共享連線池。 |
| **`ratatui`** | 知名的 Rust TUI 函式庫；jcode 在 `vendor/ratatui-jcode/{ratatui-core,ratatui-widgets}` 內建客製化分支。 |
| **ONNX** | 開放神經網路交換格式；過去用於本地嵌入模型的推論格式，目前已從 jcode 預設建置中移除。 |
| **Self-Dev `/reload`** | 自我開發熱重載指令；讓守護行程於相同 socket 路徑呼叫 `exec` 切換至剛編譯好的新二進位檔。 |
| **Swarm Fan-out** | Swarm 扇出；由單一 depth-0 根協調者平行生成工作者代理，且僅限一層深度（不可再生成孫代理）。 |
| **Headless Mode** | 無頭模式；不啟動互動式終端機介面，直接透過 CLI 或 bridge 執行任務（例如 `jcode run`）。 |
| **`Jev`** | TypeSafe 提供的型別化相關性決策 API，jcode 用它取代本地向量嵌入與生成式重排器來執行記憶召回。 |
| **MiB / MB** | 二進位制百萬位元組（`1,048,576` bytes，用於 Linux `/proc/<pid>/smaps_rollup` 與 2026 年 12 月 PSS 基準）相對於十進位制百萬位元組（`1,000,000` bytes，用於 2026 年 10 月 README 比較表）。 |

<p class="mfig-source-note"><span class="mfig-source-label">已驗證來源</span> <a href="https://github.com/1jehuang/jcode" target="_blank" rel="noopener noreferrer">1jehuang/jcode</a> · <a href="https://jcode.sh" target="_blank" rel="noopener noreferrer">jcode.sh</a> · <a href="https://jcode.sh/docs" target="_blank" rel="noopener noreferrer">jcode Docs</a> · <a href="https://www.ycombinator.com/companies/jcode" target="_blank" rel="noopener noreferrer">Y Combinator: jcode (S26)</a> · <a href="https://github.com/1jehuang/jcode/blob/master/README.md" target="_blank" rel="noopener noreferrer">README.md</a> · <a href="https://github.com/1jehuang/jcode/blob/master/docs/HARNESS.md" target="_blank" rel="noopener noreferrer">docs/HARNESS.md</a> · <a href="https://github.com/1jehuang/jcode/blob/master/docs/MEMORY_ARCHITECTURE.md" target="_blank" rel="noopener noreferrer">docs/MEMORY_ARCHITECTURE.md</a> · <a href="https://github.com/1jehuang/jcode/blob/master/docs/benchmarks/session-pss-2026-12-20.md" target="_blank" rel="noopener noreferrer">session-pss-2026-12-20.md</a> · <a href="https://github.com/1jehuang/jcode/blob/master/docs/benchmarks/session-pss-2026-12-21.md" target="_blank" rel="noopener noreferrer">session-pss-2026-12-21.md</a> · <a href="https://github.com/1jehuang/jcode/releases/tag/v1.11.7" target="_blank" rel="noopener noreferrer">Release v1.11.7</a> · <a href="https://github.com/1jehuang/jcode/blob/master/.jcode/skills/optimization/SKILL.md" target="_blank" rel="noopener noreferrer">.jcode/skills/optimization/SKILL.md</a> — 2026 年 12 月 22 日驗證。</p>
