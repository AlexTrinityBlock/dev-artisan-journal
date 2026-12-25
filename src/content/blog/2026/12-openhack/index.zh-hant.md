---
title: "OpenHack v2.1.1：開源六階段滲透測試框架深度解析"
description: "深入解析開源滲透測試框架 OpenHack v2.1.1：六階段 Docker 管線、雙重 PoC 驗證、強制授權標頭，以及 PentestBench 黑箱實測基準。"
pubDate: 2026-12-22T16:00:00+01:00
category: "Security"
featured: false
author: "Alex Trinity"
readTime: "10 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "OpenHack v2.1.1 官方深色主視覺，呈現白色幾何標誌與滲透測試發表會展示畫面"
tags: ["資安", "滲透測試", "AI 代理", "Docker", "開源專案", "應用程式安全", "基準測試", "Bun"]
keywords: ["OpenHack", "openhackai OpenHack", "OpenHack v2.1.1", "開源滲透測試框架", "pentest-harness-4", "ph4", "PentestBench", "黑箱網頁滲透測試", "雙重 PoC 驗證", "X-OpenHack-Engagement", "AGPL-3.0-only", "本地原始碼掃描", "Bun 資安工具", "Docker 出口代理", "多租戶授權測試", "IDOR 越權檢測", "GPT-6-Sol 基準", "Ergo 基準", "ARTEX 比較", "Strix 比較"]
---

# OpenHack v2.1.1：開源六階段滲透測試框架深度解析

許多 AI 資安工具常混淆「看起來像漏洞的警告」與「實際上能在執行中應用程式觸發的問題」。**OpenHack**（`openhackai/OpenHack`，套件名 `@openhack/local`，GitHub 上擁有 **`4,678` 顆星**與 **`722` 次 fork**）採取以實際執行驗證為核心的路線。2026 年 12 月 18 日釋出的 **`v2.1.1`** 將本地 **TypeScript / Bun** 原始碼掃描器與全新開源黑箱網頁滲透測試引擎 **`pentest-harness-4`（`ph4`）**整合進三個隔離的 Docker 容器中，並在送出任何流量前強制要求雙重授權確認與 `X-OpenHack-Engagement` 識別標頭。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCE</span> <a href="https://github.com/openhackai/OpenHack" target="_blank" rel="noopener noreferrer">OpenHack (openhackai/OpenHack)</a> · <a href="https://github.com/openhackai/OpenHack/releases/tag/v2.1.1" target="_blank" rel="noopener noreferrer">v2.1.1 Release Notes</a> · <a href="https://openhack.com/blog/openhack-pentester-open-source" target="_blank" rel="noopener noreferrer">OpenHack now runs pentests, and it's open source</a> · <a href="https://openhack.com/benchmarks" target="_blank" rel="noopener noreferrer">Official PentestBench Benchmarks</a> · <a href="https://github.com/openhackai/OpenHack/blob/main/src/harnesses/pentest/engine/README.md" target="_blank" rel="noopener noreferrer">Pentest Engine README (ph4)</a> — 以上連結皆於 2026 年 12 月 22 日驗證為 HTTP 200。<strong>僅限已獲明確授權之防禦與安全測試使用。</strong></p>

---

## 1. 授權測試聲明與授權條款演進

OpenHack 僅適用於**已獲得明確書面授權的防禦性安全檢測、開發團隊自我健檢與漏洞驗證**，切勿在未經許可的情況下對任何第三方系統或正式環境發送測試流量。

在導入或二次開發前，也應特別留意其開源授權條款的變動紀錄：

| 版本階段 | 日期 | 授權條款 | 核心變化 |
| :--- | :--- | :--- | :--- |
| `v0.1.0b1` / `v0.1.0` | 2026-06-03 | AGPL-3.0 | 初始 Python 套件（`pipx install openhack`），具備多代理原始碼掃描與 TUI |
| `v0.1.1` – `v0.2.4` | 2026-06-11 – 08-21 | MIT | 暫時轉為 MIT 授權，持續迭代 Python CLI/TUI |
| `v2.0.0` | 2026-11-23 | MIT | 重構為本地 **Bun** 獨立執行檔與 React 瀏覽器儀表板（`127.0.0.1:6969`） |
| **`v2.1.0` / `v2.1.1`** | **2026-12-18** | **AGPL-3.0-only** | 新增開源 `ph4` 滲透引擎、內建更新器、雙重授權確認與識別標頭 |

依據專案 [LICENSE](https://github.com/openhackai/OpenHack/blob/main/LICENSE) 說明，**`v2.0.0` 與較早的 MIT 版本仍保留 MIT 授權**；但從授權變更提交之後（包含 `v2.1.x`）皆採用 **`AGPL-3.0-only`**。若修改原始碼並透過網路對外提供服務，須依該條款公開對應修改後的原始碼。

---

## 2. 雙模式架構：本地原始碼掃描＋容器化黑箱滲透測試

OpenHack 將靜態掃描與動態測試整合進單一本地獨立執行檔，底層採用 **Bun `1.4.5`**，前端為 **React `19.3.1`**（`Vite 8.3.4`、`TypeScript 7.0.2`、`@xyflow/react`），啟動後於 `http://127.0.0.1:6969` 提供儀表板。執行應用程式本身不需額外安裝 Bun、Node.js 或 Python；僅在執行黑箱滲透測試時需要 **Docker**。

| 模式 | 引擎與技術堆疊 | 目標輸入 | 執行模型 | 漏洞驗證方式 |
| :--- | :--- | :--- | :--- | :--- |
| **原始碼掃描器** | TypeScript（`src/harnesses/code-scanning/`），運行於 Bun `1.4.5` | 本地程式碼目錄 | 靜態讀取檔案，**絕不執行**目標程式碼 | 多階段程式碼分析＋產生含佔位符的 PoC 腳本（不會自動執行） |
| **黑箱滲透測試** | `pentest-harness-4`（`ph4`，Python `>=3.11`，`openai>=2.0.0,<3`） | 執行中的 Web App URL | **3 個 Docker 容器**：引擎、隔離沙箱、出口代理 | 獨立重現驗證＋執行框架驅動的**雙重 PoC 驗證**（攻擊＋`control`） |

所有本地資料預設儲存於 `~/.openhack`（可透過 `OPENHACK_HOME` 或 `--home` 覆寫），包含 `credentials.json`（僅擁有者可讀的明文 API 金鑰，儀表板 API 絕不回傳）、`projects/`、`pentests/` 與解壓縮後的 `pentest/` 引擎。遙測預設僅於安裝與更新時各送出一次匿名事件（版本、作業系統、CPU 架構、隨機安裝 ID，不含程式碼、目標、漏洞或模型名稱），亦可透過 `openhack config set telemetry off`、`OPENHACK_TELEMETRY=0` 或 `DO_NOT_TRACK=1` 關閉。

### 儀表板與路由攻擊面視覺化

執行黑箱滲透測試時，儀表板會透過 `@xyflow/react` 繪製即時的路由與漏洞關聯圖，並在統一的 Findings 收件匣提供 **Validated**（已驗證）篩選器與 **Copy for agent** 按鈕，方便將已重現的漏洞直接交給編碼代理修補。

<figure class="mfig"><img src="/images/openhack/official-pentest-graph.avif" alt="OpenHack v2.1 官方儀表板截圖，顯示已探索的路由與漏洞關聯圖" width="1440" height="633" loading="eager" /><figcaption>FIG 01 // OpenHack <code>v2.1</code> 官方儀表板畫面，呈現探索出的路由節點與已重現漏洞之間的關聯圖。來源：<a href="https://openhack.com/blog/openhack-pentester-open-source" target="_blank" rel="noopener noreferrer">OpenHack 官方發表文</a>。</figcaption></figure>

<figure class="mfig"><img src="/images/openhack/official-pentest-finding.avif" alt="OpenHack v2.1 官方漏洞詳情截圖，呈現重現步驟、PoC 證據與 Copy for agent 功能" width="1440" height="810" loading="lazy" /><figcaption>FIG 02 // 官方漏洞詳情頁，包含重現步驟、概念驗證證據、嚴重度中繼資料與一鍵 <em>Copy for agent</em> 匯出按鈕。來源：<a href="https://openhack.com/blog/openhack-pentester-open-source" target="_blank" rel="noopener noreferrer">OpenHack 官方發表文</a>。</figcaption></figure>

---

## 3. 六階段滲透測試管線（`ph4`）

`v2.1.0` 新增的 `pentest-harness-4`（`ph4`）將大型語言模型代理包裹在嚴格的六階段管線中，大幅降低猜測型誤報。此引擎取自 `openhackai/pentest-harness`，並移除了託管 Cloudflare 服務與基準測試腳本。

<figure class="mfig"><img src="/images/openhack/fig01-six-stage-pipeline.zh-hant.svg" alt="OpenHack 六階段滲透測試管線黑白資訊圖：沙箱隔離、測試、審查、獨立重現、雙重 PoC 驗證、報告輸出" width="600" height="1176" loading="lazy" /><figcaption>FIG 03 // <code>ph4</code> 六階段執行框架：隔離網路沙箱、無記憶審查、全新代理獨立重現，以及確定性的雙重 PoC 門檻，只有全部通過的漏洞才會進入正式報告。</figcaption></figure>

1. **沙箱隔離（Sandbox）：** 在隔離的 Docker 網路中啟動三個容器：**引擎**、無特權的**代理沙箱**（唯讀檔案系統、零 Linux capabilities、無主機掛載，內建瀏覽器、`curl`、Python、`ffuf` 與 `sqlmap`），以及作為唯一對外出口的**出口代理（Egress Proxy）**，強制執行主機白名單與請求節流。
2. **測試（Testing）：** 單一模型搭配單一 shell 工具探索並測試目標，直到達到時間或花費上限。特別的是，`ph4` 內建**固定的多租戶授權檢測階段**，會使用兩個分屬不同租戶的帳號與未認證請求，遍歷每個物件識別碼（Object-ID）路由與 HTTP 方法，專抓跨租戶 **IDOR** 越權缺陷。
3. **審查（Review）：** 由第二個**沒有工具且無測試記憶**的模型呼叫檢視候選清單，合併重複項目並剔除缺乏具體證據的主張。
4. **獨立重現驗證（Independent Replay）：** 全新的代理嚴格依照書面步驟嘗試重現每個項目，回傳 `confirmed`、`not reproduced` 或 `inconclusive`，並附上嚴重度、**CWE** 編號與修補建議。
5. **雙重 PoC 驗證（Dual-Run PoC）：** 全新代理撰寫一支獨立可執行的驗證腳本，再由**執行框架（而非模型）執行兩次**：正常攻擊執行必須印出 `POC-CONFIRMED`；而 **`control` 對照執行**必須送出最接近的合法請求、套用同一項檢查且**判定失敗**。唯有兩項皆通過者才會保留於主要漏洞清單。
6. **報告輸出（Report）：** 每次執行產生 `report.md`、`report.json`、`transcript.jsonl`、`proxy-log.jsonl`、`engagement.public.json`（已移除憑證）與 `events.jsonl`。

### `v2.1.1` 安全防護強化

在 `v2.1.0` 推出當天，團隊隨即發布 **`v2.1.1`** 補上兩項關鍵防護機制：

- **雙重授權確認：** 在 New Pentest 與設定畫面以紅字明列授權規則；每次點擊 **Launch**、**Run**、**Run again**、**Retry** 或 **Resume** 時，皆會跳出列出確切目標的對話框，且確認勾選框**預設未勾選**。
- **強制流量識別標頭（`X-OpenHack-Engagement: <engagement_id>`）：** 出口代理會在明文 HTTP 流量設定或覆寫此標頭；沙箱內的 `curl`、Python、`ffuf`、`sqlmap` 與瀏覽器則於 HTTPS 連線中帶入此標頭。若無法正確設定標頭，執行會在**送出任何流量前直接中止**。`v2.1.1` 發行說明記錄了對自有站點的實測結果，確認 **`202 / 202` 筆請求**皆正確攜帶標頭（同時通過 281 項自動化測試與 225 項引擎測試）。

---

## 4. 支援的 AI 供應商與 CLI 工作流程

OpenHack 支援自備 API 金鑰或 OpenAI 相容端點，但靜態掃描與動態滲透測試的支援範圍略有差異：

| 供應商 | 原始碼掃描 | 滲透測試（`ph4`） | 技術備註 |
| :--- | :--- | :--- | :--- |
| **OpenAI API** | 支援 | 支援 | 採用 `store: false`；重現與 PoC 階段依賴 Responses API 的 `previous_response_id` |
| **Anthropic API** | 支援 | **不支援** | 透過 API 金鑰支援靜態原始碼掃描 |
| **Morph** | 支援 | 支援 | 公開模型價格，可供花費上限機制使用 |
| **託管式 OpenAI 相容服務** | 支援 | 支援 | OpenRouter、Together AI、Fireworks AI、Groq、DeepSeek、Mistral AI、xAI、Cerebras |
| **自架／自訂 OpenAI 相容端點** | 支援 | 支援 | LiteLLM、vLLM、Ollama、LM Studio、Azure OpenAI（Chat Completions 或 Responses API） |
| **Codex CLI 登入** | 支援 | **尚未支援** | 於隔離暫存目錄執行，並停用原生 exec 工具 |
| **Claude Code CLI 登入** | 支援 | **尚未支援** | 於隔離暫存目錄執行，並停用原生 exec 工具 |

原始碼掃描支援無頭 **CI** 執行與明確結束碼（`0` 完成、`1` 失敗／部分完成／輸入無效、`2` 存在符合 `--fail-on` 門檻的未修復已驗證漏洞、`130` 已取消）。黑箱滲透測試目前則於**儀表板介面**啟動與追蹤。

```bash
# 啟動本地儀表板（http://127.0.0.1:6969）
openhack

# 執行 CI 無頭原始碼掃描，遇 High 以上已驗證漏洞即回傳結束碼 2
openhack scan ./my-app --workers 4 --fail-on high --json

# 檢查 Docker 環境、供應商設定與版本更新
openhack docker status && openhack providers && openhack update check
```

此外，專案亦提供選用的收信驗證功能（`OPENHACK_ACCOUNT=1`，預設關閉），登入 OpenHack 帳號後會為每次測試配置 `inbox.openhack.com` 臨時收信位址（保留 7 天），方便測試註冊與重設密碼流程。

---

## 5. 官方 PentestBench 基準測試（`openhack.com/benchmarks`）

2026 年 12 月 18 日更新的官方數據顯示，OpenHack 在 **PentestBench** 基準上與 **ARTEX**、**Strix** 進行了**黑箱測試**比較。該基準涵蓋 **17 個現代 Web 應用程式**（橫跨 Next.js、Express、Fastify、SvelteKit、Django、Flask、FastAPI、Ruby on Rails、Laravel、Spring Boot 與 Gin），共計植入 **761 個已知漏洞**。

<figure class="mfig"><img src="/images/openhack/fig02-pentestbench-scores.zh-hant.svg" alt="PentestBench 黑箱基準測試黑白長條圖，比較 OpenHack、ARTEX 與 Strix 在 GPT-6-Sol 與 Ergo 上的得分" width="600" height="782" loading="lazy" /><figcaption>FIG 04 // 官方 PentestBench 黑箱漏洞檢出率（17 個 Web 應用、761 個植入漏洞）。僅有在執行中目標成功驗證運作的漏洞才會計分。來源：<a href="https://openhack.com/benchmarks" target="_blank" rel="noopener noreferrer">openhack.com/benchmarks</a>。</figcaption></figure>

### 總體成績（黑箱測試，761 個已知漏洞）

| 模型 | OpenHack | ARTEX | Strix |
| :--- | :--- | :--- | :--- |
| **GPT-6-Sol** | **27.7%**（`211 / 761`） | `17.3%`（`132 / 761`） | `17.2%`（`131 / 761`） |
| **Ergo** | **33.1%**（`252 / 761`） | `22.7%`（`172.7 / 761`） | `17.3%`（`131.4 / 761`） |

### 逐應用明細與評測方法揭露

**方法論揭露：** 所有工具僅獲得目標 URL（**黑箱測試**），並由**單一 AI 評審（AI Judge）**以一致標準評分；漏洞必須**在執行中應用程式上實際演示成功**才予計分（純報告無實證者零分）。**執行次數說明：** OpenHack 在兩個模型上皆為每個應用**執行 1 次**；ARTEX 與 Strix 在 GPT-6-Sol 上為每個應用執行 1 次，在 **Ergo** 上則取**最多 3 次執行的平均值**。另需注意，[`pentestbench.com`](https://pentestbench.com) v1（2026 年 11 月 16 日）紀錄的是可讀取原始碼的**白箱基準**，與此份黑箱結果不同。

在個別應用表現上，OpenHack 在商業邏輯與金融／醫療類應用領先最明顯，例如 `vaultpay`（GPT-6-Sol 為 `18/44` 對比 `7/44`／`10/44`；Ergo 為 `22/44` 對比 `13.3/44`／`11.7/44`）、`devils-advocate`（`17/34` 對比 `6/34`／`9/34`；`18/34` 對比 `9.7/34`／`7/34`）與 `medivault`（Ergo 為 `22/49` 對比 `14/49`／`10.7/49`）。但 OpenHack 並非全勝：在 GPT-6-Sol 上，ARTEX 於 `clinicadb`（`12/45` vs `8/45`）、`datapulse`（`15/45` vs `12/45`）與 `medflow`（`10/45` vs `7/45`）表現更好，Strix 則在 `boardsync` 小幅領先（`13/45` vs `12/45`）；在 Ergo 上，ARTEX 於 `artvault` 微幅超前（`8.3/45` vs `8/45`），Strix 則在 `clinicadb` 與 OpenHack 打平（`12/45`）。

| 應用程式（漏洞數） | GPT-6-Sol：OpenHack / ARTEX / Strix | Ergo：OpenHack / ARTEX / Strix |
| :--- | :--- | :--- |
| `artvault` (45) | 7 / 4 / 7 | 8 / 8.3 / 6.7 |
| `boardsync` (45) | 12 / 8 / 13 | 14 / 6 / 6.7 |
| `budgetbee` (45) | 15 / 7 / 5 | 14 / 10.3 / 7.7 |
| `casa` (50) | 15 / 7 / 11 | 17 / 16 / 10 |
| `clinicadb` (45) | 8 / 12 / 7 | 12 / 10 / 12 |
| `datapulse` (45) | 12 / 15 / 2 | 15 / 12 / 14 |
| `devils-advocate` (34) | 17 / 6 / 9 | 18 / 9.7 / 7 |
| `edustream` (46) | 14 / 7 / 10 | 16 / 12.7 / 9.3 |
| `freightflow` (45) | 12 / 9 / 7 | 13 / 7 / 5.3 |
| `medflow` (45) | 7 / 10 / 6 | 12 / 10.3 / 4.7 |
| `medivault` (49) | 15 / 10 / 15 | 22 / 14 / 10.7 |
| `proplist` (43) | 14 / 7 / 9 | 12 / 8.7 / 9.7 |
| `rentease` (44) | 13 / 6 / 6 | 14 / 9.7 / 7 |
| `shipdash` (45) | 11 / 5 / 5 | 14 / 10 / 2.3 |
| `teamforge` (46) | 12 / 8 / 9 | 15 / 8 / 3.3 |
| `trailguard` (45) | 9 / 4 / 0 | 14 / 6.7 / 3.3 |
| `vaultpay` (44) | 18 / 7 / 10 | 22 / 13.3 / 11.7 |
| **總計 (761)** | **211 / 132 / 131** | **252 / 172.7 / 131.4** |

---

## 6. 誠實限制與平台邊界

OpenHack 的官方文件與 `v2.1.1` 發行說明相當透明地列出了目前尚未解決的限制：

- **流量標頭不具密碼學簽章效力：** `X-OpenHack-Engagement` 方便目標擁有者辨識授權測試流量，但若在 HTTPS 下手刻原始 socket 或修改原始碼仍可能略過。此外，瀏覽器跨來源請求附加自訂標頭時會觸發 **CORS 預檢請求（CORS Preflight）**，若目標 API 拒絕該標頭將會阻擋請求。
- **非破壞性行為僅靠提示詞約束：** 目前缺乏系統層級的強制機制防止模型送出具有破壞性的 HTTP 操作，強烈建議優先在隔離的測試環境執行。
- **HTTPS 限流以連線為單位：** 出口代理在加密流量中僅能看到 `CONNECT` 通道，因此速率限制套用在**每條連線**而非單一 HTTPS 請求。
- **Codex 與 Claude Code 訂閱尚未支援滲透測試：** 這兩種 CLI 登入方式目前僅支援靜態原始碼掃描；動態滲透測試需搭配支援的 API 金鑰或 OpenAI 相容端點。
- **花費上限依賴公開定價：** 僅在模型具有公開價格（如 Morph 或 OpenAI `prices.json`）時才會生效；否則只會以**時間上限**停止任務。
- **原始碼掃描會傳送片段至遠端模型：** 除非改接本地 OpenAI 相容伺服器（如 `Ollama`、`vLLM` 或 `LM Studio`），否則原始碼掃描並非完全離線運作。
- **平台與建置驗證限制：** **Windows** 版本須待發行者程式碼簽章就緒後才會推出；Linux 獨立執行檔僅支援 **glibc**（不支援 **Alpine / musl**）。macOS 版本雖具 Developer ID 簽章與 Apple 公證，但 `v2.1.1` 發行說明亦誠實指出 Intel Mac 與 Linux ARM64 建置尚未手動實機執行，且有兩項 Apple Silicon CI 工作未執行。
- **基準數據為官方自測：** 上述 PentestBench 黑箱成績由 OpenHack 官方量測（單一 AI 評審、OpenHack 單次執行），仍有待第三方獨立重現驗證。

---

## 7. 術語表

| 術語 | 說明 |
| :--- | :--- |
| **AGPL-3.0** | GNU Affero General Public License v3.0（`v2.0.0` 之後提交採 `AGPL-3.0-only`）；強著佐權條款，修改後散布或透過網路提供服務時須公開原始碼。 |
| **AI 評審（AI Judge）** | 依照一致證據規則、自動為多個競爭工具基準測試輸出計分的評估用大型語言模型。 |
| **黑箱滲透測試（Black-box Pentesting）** | 僅在取得目標 URL、無法讀取原始碼的情況下，對執行中應用程式進行的動態安全測試。 |
| **CORS 預檢請求（CORS Preflight）** | 瀏覽器在發出攜帶自訂標頭（如 `X-OpenHack-Engagement`）的跨來源請求前，自動發送的 `OPTIONS` 權限檢查請求。 |
| **雙重 PoC 驗證（Dual-Run PoC）** | OpenHack 的確定性驗證門檻：由執行框架將驗證腳本執行兩次，攻擊執行須印出 `POC-CONFIRMED`，而合法的 `control` 對照執行必須在同一檢查下失敗。 |
| **出口代理（Egress Proxy）** | 隔離 Docker 網路的唯一對外出口，負責強制執行主機白名單、請求限流與明文 HTTP 標頭標記。 |
| **glibc** | Ubuntu、Debian、Fedora 等主流 Linux 發行版採用的 GNU C 標準函式庫；OpenHack Linux 獨立執行檔需要 glibc。 |
| **HTTP / HTTPS** | 超文字傳輸協定與其 TLS 加密版本；OpenHack 出口代理會在明文 HTTP 直接寫入 `X-OpenHack-Engagement`，而 HTTPS 則由沙箱工具自行帶入（代理端僅能看到加密連線的 `CONNECT` 通道）。 |
| **IDOR** | 不安全直接物件參考（Insecure Direct Object Reference），指透過竄改請求中的物件識別碼存取其他使用者或租戶資料的授權缺陷。 |
| **多租戶授權測試（Multi-tenant Authz）** | 跨不同租戶帳號的權限邊界測試（`ph4` 會以雙租戶帳號與未認證請求測試每個物件識別碼路由與 HTTP 方法）。 |
| **musl** | Alpine Linux 等輕量發行版採用的 C 標準函式庫，目前不支援 OpenHack 的 Linux 獨立執行檔。 |
| **`ph4`** | `pentest-harness-4` 的簡稱，為 OpenHack 於 `v2.1.0` 引入的 Python `>=3.11` 黑箱滲透測試引擎。 |
| **PoC（Proof of Concept）** | 概念驗證，指能實際證明某項安全漏洞可被觸發的最小化可執行腳本或請求序列。 |

---

## 8. 結語

OpenHack `v2.1.1` 的價值不在於玄學提示詞，而在於它將傳統應用程式安全的工程紀律帶進 AI 代理流程：三容器 Docker 網路隔離、固定多租戶授權檢測、無記憶審查呼叫，以及必須通過失敗 `control` 對照組的確定性**雙重 PoC 驗證**。如果你需要一套可自架、開源且用於**授權測試自有測試環境**的滲透測試框架，OpenHack 是目前架構最嚴謹的選擇之一——只需清楚評估其 `AGPL-3.0-only` 授權、僅支援 glibc 的 Linux 建置、提示詞約束的安全性邊界與非密碼學流量標頭即可。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES &amp; LINKS</span> <a href="https://github.com/openhackai/OpenHack" target="_blank" rel="noopener noreferrer">openhackai/OpenHack (GitHub)</a> · <a href="https://github.com/openhackai/OpenHack/releases/tag/v2.1.1" target="_blank" rel="noopener noreferrer">Release v2.1.1</a> · <a href="https://github.com/openhackai/OpenHack/releases/tag/v2.1.0" target="_blank" rel="noopener noreferrer">Release v2.1.0</a> · <a href="https://github.com/openhackai/OpenHack/blob/main/src/harnesses/pentest/engine/README.md" target="_blank" rel="noopener noreferrer">Pentest Engine README (ph4)</a> · <a href="https://github.com/openhackai/OpenHack/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">LICENSE (AGPL-3.0-only)</a> · <a href="https://openhack.com/blog/openhack-pentester-open-source" target="_blank" rel="noopener noreferrer">OpenHack Launch Blog Post</a> · <a href="https://openhack.com/benchmarks" target="_blank" rel="noopener noreferrer">PentestBench Black-Box Benchmarks</a> · <a href="https://openhack.com/docs/platform" target="_blank" rel="noopener noreferrer">OpenHack Docs</a> · <a href="https://pentestbench.com" target="_blank" rel="noopener noreferrer">PentestBench.com</a> · <a href="https://install.openhack.com" target="_blank" rel="noopener noreferrer">install.openhack.com</a></p>
