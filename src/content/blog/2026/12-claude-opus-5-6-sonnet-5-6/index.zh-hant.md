---
title: "Claude Opus 5.6 與 Claude Sonnet 5.6：完整規格、定價、基準測試與 CB-2 防護解析"
description: "Anthropic 發布 Claude Opus 5.6 與 Sonnet 5.6：1M 上下文、常駐思考，完整整理定價、11 項基準測試、對齊數據與 CB-2 防護。"
pubDate: 2026-12-22T16:02:00+01:00
category: "AI Models"
featured: false
author: "Alex Trinity"
readTime: "10 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "Anthropic 官方發布的 Claude Opus 5.6 與 Claude Sonnet 5.6 主視覺美術圖"
tags: ["Claude Opus 5.6", "Claude Sonnet 5.6", "Anthropic", "AI 模型", "基準測試", "AI 安全", "RSP CB-2", "推理模型", "電腦操作"]
keywords: ["Claude Opus 5.6", "Claude Sonnet 5.6", "claude-opus-5-6", "claude-sonnet-5-6", "Anthropic 2026 年 12 月 21 日", "Introducing Claude Opus 5.6 and Claude Sonnet 5.6", "FrontierCode 2.0", "Terminal-Bench 4.1", "Terminal-Bench-Science 0.1", "Harvey LAB 2.0", "AA Intelligence Index v5.1", "AutomationBench 1.5", "HealthBench Professional", "BenchCAD 2.1", "RoboDojo Sim", "CVE Rediscovery", "常駐思考", "RSP CB-2", "Enterprise Frontier Safeguards", "Claude 3D Builds", "Claude Duet"]
---

# Claude Opus 5.6 與 Claude Sonnet 5.6：完整規格、定價、基準測試與 CB-2 防護解析

**2026 年 12 月 21 日**，Anthropic 正式發布 **Claude Opus 5.6**（`claude-opus-5-6`）與 **Claude Sonnet 5.6**（`claude-sonnet-5-6`），定位為團隊日常核心工作更細緻、更具洞察力的模型。兩款模型維持與 5.5 前代相同的標準 API 定價（每百萬 Token `$4/$20` 與 `$2/$10`），具備 **1M Token 上下文視窗**與 **128K 最大輸出 Token**，全面改為**常駐思考（Always-on Thinking）**並提供五段努力程度（Effort）調節，同時推出 **Claude 3D Builds** 與導入 **Claude Duet**，並在對齊指標與 **RSP CB-2** 安全防護上大幅升級。

<p class="mfig-source-note"><span class="mfig-source-label">原文來源</span> <a href="https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6" target="_blank" rel="noopener noreferrer">Introducing Claude Opus 5.6 and Claude Sonnet 5.6</a> · <a href="https://www.anthropic.com/document/claude-opus-5-6-sonnet-5-6-system-card" target="_blank" rel="noopener noreferrer">Claude Opus 5.6 &amp; Sonnet 5.6 System Card</a> · <a href="https://platform.claude.com/docs/en/models/overview" target="_blank" rel="noopener noreferrer">Models Overview</a> · <a href="https://platform.claude.com/docs/en/models/sonnet-5-6/migration-guide" target="_blank" rel="noopener noreferrer">Sonnet 5.6 Migration Guide</a> — 以上官方連結於 2026 年 12 月 22 日驗證 HTTP 200。</p>

---

## 1. 規格、API 識別碼、定價與發布細節

兩款模型共享相同的容量規格（`1,000,000` 輸入 Token、`128,000` 最大輸出 Token、知識截止日 **2026 年 10 月**），同步上線於 **Claude Platform API**、**AWS（Bedrock）**、**Google Cloud（Vertex AI）**、**Microsoft Foundry** 與 Claude 應用程式。最關鍵的架構變化在於**常駐思考**：API 端無法關閉思考模式（強行關閉會回傳錯誤），開發者須透過五個努力層級（`Low`、`Medium`、`High`、`Xhigh`、`Max`）控制深度，並支援保留思考（Preserved Thinking）與摘要思考（Summarized Thinking）。

<figure class="mfig"><img src="/images/claude-opus-5-6-sonnet-5-6/fig01-pricing-and-specs.zh-hant.svg" alt="Claude Opus 5.6 與 Claude Sonnet 5.6 的 API 定價、上下文視窗、最大輸出 Token、知識截止日與五段思考努力層級比較圖" width="960" height="460" loading="eager" /><figcaption>FIG 01 // Claude Opus 5.6 與 Claude Sonnet 5.6 的核心規格與標準 API 定價並列比較，包含 Google Cloud 快速模式與五段常駐思考層級。</figcaption></figure>

| 項目 | Claude Opus 5.6 | Claude Sonnet 5.6 |
| :--- | :--- | :--- |
| **API 模型 ID** | `claude-opus-5-6` | `claude-sonnet-5-6` |
| **標準輸入定價** | 每百萬 Token **$4**（同 Opus 5.5） | 每百萬 Token **$2**（同 Sonnet 5.5） |
| **標準輸出定價** | 每百萬 Token **$20**（同 Opus 5.5） | 每百萬 Token **$10**（同 Sonnet 5.5） |
| **快速模式（Google Cloud；Claude Platform 即將推出）** | 速度最高 **2.5 倍**；輸入 **$8** / 輸出 **$40**（每百萬 Token） | 未針對 Sonnet 5.6 宣布 |
| **上下文視窗** | `1,000,000`（1M）Token | `1,000,000`（1M）Token |
| **最大輸出 Token** | `128,000` Token | `128,000` Token |
| **知識截止日** | 2026 年 10 月 | 2026 年 10 月 |
| **思考模式** | 常駐開啟（關閉會報錯）；支援保留與摘要思考；努力層級：`Low` / `Medium` / `High` / `Xhigh` / `Max` | 常駐開啟（關閉會報錯）；支援保留與摘要思考；努力層級：`Low` / `Medium` / `High` / `Xhigh` / `Max` |
| **免費方案預設模型** | 僅限付費方案 | **`claude.ai` 免費方案新預設模型** |
| **零資料保留（ZDR）** | Claude Platform 與合作雲端之企業客戶適用；建議搭配 **EFS**（非強制）。自助 API 為 30 天保留（少數例外除外）。 | 適用標準平台政策 |
| **雲端與平台支援** | Claude Platform API、AWS（Bedrock）、Google Cloud（Vertex AI）、Microsoft Foundry、Claude 應用程式（所有付費方案） | Claude Platform API、AWS（Bedrock）、Google Cloud（Vertex AI）、Microsoft Foundry、Claude 應用程式（含免費方案預設） |

### 節慶優惠、新介面與遷移提醒

- **假期用量加倍：** **2026 年 12 月 21 日至 2027 年 1 月 3 日太平洋時間下午 4 點**，符合資格的 Pro、Max、Ultra、Team 與席次制 Enterprise 方案可享最高 **2 倍用量上限**（須於 12 月 21 日上午 10 點 PT 前建立帳號）。多數既有合資格訂閱者另獲一次免費的額度重置次數，須於 **12 月 24 日晚上 11:59 PT** 前使用。
- **可分享訪客通行證：** 符合資格的 **Max**（1 張）與 **Ultra**（2 張）網頁付費訂閱者（訂閱滿 31 天；排除歐盟、英國與少數國家）。
- **Claude Duet：** 兩款模型同步導入 Anthropic 面向日常工作的主動式代理。
- **Claude 3D Builds：** 全新成品（Artifact）類型，支援設計、微調並匯出用於建構或 3D 列印的立體物件。
- **Sonnet 5.6 遷移提醒：** 若從未開啟思考模式的 Sonnet 5.5 遷移，請將努力層級設為 `Low` 並調高 `max_tokens`，以容納常駐思考所消耗的 Token。

---

## 2. 官方基準測試比較表（完整 11 項）

除另有說明外，以下分數皆取自各模型於最高努力層級（或公告指定層級）的成績，完整轉錄自 Anthropic 2026 年 12 月 21 日公告與 System Card。

- `†` **RoboDojo Sim：** 所有分數皆為 Anthropic 自行執行結果，方法與環境差異請參閱 System Card。
- `‡` **CVE Rediscovery：** 內部評測，執行時關閉網路安全與生物安全防護。

### 表 A：最新世代橫向比較（Opus 5.6 與 Sonnet 5.6 vs. 競品）

| 類別 | 基準測試 | Opus 5.6 | Sonnet 5.6 | GPT-6.3 Astra | Gemini 4 Neon | Gemini Helium |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: |
| 代理式程式設計 | FrontierCode 2.0 Main | **57.6%**（Xhigh） | 52.1%（Xhigh） | 44.1% | 46.2%（High） | 37.0% |
| 代理式程式設計 | Terminal-Bench 4.1 | **73.0%** | 67.9% | 67.3% | 65.2% | 60.0% |
| 代理式科學研究 | Terminal-Bench-Science 0.1 | **79.3%** | 74.9% | 78.9% | 70.5% | 61.0% |
| 法律工作 | Harvey LAB 2.0（Elo） | **2219** | 2109 | 1996 | 1719 | – |
| 通用智慧 | AA Intelligence Index v5.1 | **65** | 59 | 61 | 59 | 55 |
| 商業工作流程 | AutomationBench 1.5 | 63.0% | 50.0% | 45.0% | **71.0%** | 52.0% |
| 醫療保健 | HealthBench Professional（AA, raw） | **76.7%** | 76.1% | 72.0% | 75.1% | – |
| 視覺推理 | BenchCAD 2.1（含工具） | **91.4%** | 82.0% | – | – | – |
| 機器人 | RoboDojo Sim `†` | **82.2%** | 59.6% | 75.5% | 44.2% | – |
| 網路安全 | CVE Rediscovery `‡` | **91.2%** | 85.6% | – | – | – |
| 計算材料科學 | 內部基準測試 | **56.6** | 45.5 | – | – | – |

### 表 B：Opus 5.6 對比前代與競品

| 類別 | 基準測試 | Opus 5.6 | Opus 5.5 | Fable 5.2 | GPT-6.3 Astra | Gemini 4 Neon |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: |
| 代理式程式設計 | FrontierCode 2.0 Main | **57.6%**（Xhigh） | 47.3% | 50.2%（Xhigh） | 44.1% | 46.2%（High） |
| 代理式程式設計 | Terminal-Bench 4.1 | **73.0%** | 69.2% | 68.0% | 67.3% | 65.2% |
| 代理式科學研究 | Terminal-Bench-Science 0.1 | **79.3%** | 58.7% | 74.6% | 78.9% | 70.5% |
| 法律工作 | Harvey LAB 2.0（Elo） | **2219** | 2031 | 2132 | 1996 | 1719 |
| 通用智慧 | AA Intelligence Index v5.1 | **65** | 55 | 62 | 61 | 59 |
| 商業工作流程 | AutomationBench 1.5 | 63.0% | 27.0% | 45.0% | 45.0% | **71.0%** |
| 醫療保健 | HealthBench Professional（AA, raw） | **76.7%** | 71.4% | 71.1% | 72.0% | 75.1% |
| 視覺推理 | BenchCAD 2.1（含工具） | **91.4%** | 65.3% | 83.5% | – | – |
| 機器人 | RoboDojo Sim `†` | **82.2%** | 39.4% | 64.9% | 75.5% | 44.2% |
| 網路安全 | CVE Rediscovery `‡` | **91.2%** | 81.2% | 91.0%（Claude Mythos 5.2） | – | – |
| 計算材料科學 | 內部基準測試 | **56.6** | 46.3 | 54.1 | – | – |

### 表 C：Sonnet 5.6 對比前代與競品

| 類別 | 基準測試 | Sonnet 5.6 | Sonnet 5.5 | GPT-6.3 Astra | GPT-6.2 Sol | Gemini 4 Neon | Gemini Helium |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| 代理式程式設計 | FrontierCode 2.0 Main | **52.1%**（Xhigh） | 42.2% | 44.1% | 43.8% | 46.2%（High） | 37.0% |
| 代理式程式設計 | Terminal-Bench 4.1 | 67.9% | **68.8%** | 67.3% | 61.5% | 65.2% | 60.0% |
| 代理式科學研究 | Terminal-Bench-Science 0.1 | 74.9% | 59.9% | **78.9%** | 68.0% | 70.5% | 61.0% |
| 法律工作 | Harvey LAB 2.0（Elo） | **2109** | 2029 | 1996 | – | 1719 | – |
| 通用智慧 | AA Intelligence Index v5.1 | 59 | 52 | **61** | 54 | 59 | 55 |
| 商業工作流程 | AutomationBench 1.5 | 50.0% | 35.0% | 45.0% | – | **71.0%** | 52.0% |
| 醫療保健 | HealthBench Professional（AA, raw） | **76.1%** | 70.8% | 72.0% | 65.3% | 75.1% | – |
| 視覺推理 | BenchCAD 2.1（含工具） | **82.0%** | 60.9% | – | 73.1% | – | – |
| 機器人 | RoboDojo Sim `†` | 59.6% | 37.6% | **75.5%** | 53.2% | 44.2% | – |
| 網路安全 | CVE Rediscovery `‡` | **85.6%** | 82.5% | – | – | – | – |
| 計算材料科學 | 內部基準測試 | **45.5** | 41.2 | – | – | – | – |

Opus 5.6 在 **11 項基準中領先 10 項**，僅在 **AutomationBench 1.5** 落後於 **Gemini 4 Neon**（`63.0%` vs. `71.0%`）。Sonnet 5.6 在 BenchCAD 2.1（`82.0%` vs. `60.9%`）、RoboDojo Sim（`59.6%` vs. `37.6%`）與 Terminal-Bench-Science 0.1（`74.9%` vs. `59.9%`）均大幅超越 Sonnet 5.5，僅在 Terminal-Bench 4.1 略微低於前代（`67.9%` vs. `68.8%`）。

---

## 3. 各努力層級的分數與成本曲線

在常駐思考模式下，調整**努力層級（Effort）**是控管成本與延遲的關鍵手段。Anthropic 釋出三組官方分數對成本 CSV 數據，顯示 5.6 世代在中低層級即有顯著的性價比躍升。

### 3.1 FrontierCode 2.0（分數 % vs. 單次執行成本 USD）

在 **Medium** 層級，Opus 5.6 取得 **56.0%**（`$1.35`），以更低成本大幅勝過 Opus 5.5 的 **31.4%**（`$1.70`）。Sonnet 5.6 在 **Medium** 達 **46.6%**（`$0.59`），遠超 Sonnet 5.5 的 **15.0%**（`$0.37`），且在 **Low** 層級即達 **42.1%**（`$0.48`）。

| 模型 | Low（成本, 分數） | Med（成本, 分數） | High（成本, 分數） | Xhigh（成本, 分數） | Max（成本, 分數） |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Opus 5.6** | `$1.2771`, **56.2%** | `$1.3481`, **56.0%** | `$1.8224`, **55.7%** | `$3.115`, **57.6%** | `$12.6821`, **56.0%** |
| **Sonnet 5.6** | `$0.4775`, **42.1%** | `$0.5896`, **46.6%** | `$0.9597`, **49.5%** | `$1.6076`, **52.1%** | `$3.7906`, **52.0%** |
| Opus 5.5 | `$0.7461`, 14.8% | `$1.6993`, 31.4% | `$2.423`, 36.3% | `$5.1838`, 44.7% | `$12.8661`, 47.3% |
| Sonnet 5.5 | `$0.2835`, 9.7% | `$0.3666`, 15.0% | `$0.7776`, 22.9% | `$2.3102`, 36.5% | `$14.5061`, 42.2% |
| Fable 5.2 | `$2.0982`, 35.3% | `$2.4824`, 38.8% | `$6.7214`, 46.2% | `$14.1875`, 50.2% | `$44.703`, 48.2% |
| GPT-6.3 Astra | `$0.74`, 18.3% | `$1.34`, 35.3% | `$2.22`, 39.3% | `$2.89`, 43.9% | `$4.56`, 44.1% |
| GPT-6.2 Sol | `$0.40`, 33.1% | `$0.69`, 38.3% | `$0.88`, 39.7% | `$0.98`, 39.8% | `$1.29`, 43.8% |
| Gemini 4 Neon | `$0.96`, 27.4% | `$2.17`, 38.2% | `$4.38`, 46.2% | `$7.67`, 44.8% | – |
| Gemini Helium | `$0.27`, 7.9% | `$0.63`, 22.3% | `$1.11`, 32.9% | `$1.24`, 37.0% | – |

### 3.2 AA Intelligence Index v5.1（分數 vs. 預估單任務成本 USD）

在 **Medium** 層級，Opus 5.6 得 **59**（`$1.91`）勝過 Opus 5.5 的 **45**（`$2.91`），Sonnet 5.6 得 **49**（`$0.85`）勝過 Sonnet 5.5 的 **28**（`$0.94`）。在 **High** 層級，Opus 5.6 以約 **三分之一的成本**（`$2.55` vs. `$8.06`）追平 **GPT-6.3 Astra** 的最高分（**61**）。

| 模型 | Low（成本, 分數） | Med（成本, 分數） | High（成本, 分數） | Xhigh（成本, 分數） | Max（成本, 分數） |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Opus 5.6** | `$1.686`, **59** | `$1.913`, **59** | `$2.545`, **61** | `$3.952`, **62** | `$12.395`, **65** |
| **Sonnet 5.6** | `$0.633`, **46** | `$0.846`, **49** | `$1.606`, **54** | `$3.113`, **57** | `$8.159`, **59** |
| Opus 5.5 | `$1.16`, 32 | `$2.91`, 45 | `$4.17`, 48 | `$7.40`, 54 | `$12.22`, 55 |
| Sonnet 5.5 | `$0.63`, 23 | `$0.94`, 28 | `$1.98`, 38 | `$4.96`, 46 | `$12.25`, 52 |
| Fable 5.2 | `$3.74`, 51 | `$4.61`, 54 | `$11.00`, 58 | `$18.26`, 59 | `$32.63`, 62 |
| GPT-6.3 Astra | `$0.41`, 39 | `$1.20`, 54 | `$2.39`, 58 | `$3.37`, 59 | `$8.06`, 61 |
| GPT-6.2 Sol | `$0.22`, 36 | `$0.47`, 48 | `$0.65`, 51 | `$0.73`, 52 | `$1.14`, 54 |
| Gemini 4 Neon | `$1.02`, 39 | `$2.18`, 51 | `$4.39`, 57 | `$7.52`, 59 | – |
| Gemini Helium | `$0.21`, 25 | `$0.91`, 40 | `$2.28`, 50 | `$3.80`, 55 | – |

### 3.3 計算材料科學（內部基準測試，分數 vs. 成本 USD）

| 模型 | Low | Med | High | Xhigh | Max |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Opus 5.6** | `$0.151`, **45.9** | `$0.161`, **46.0** | `$0.201`, **47.8** | `$0.299`, **49.8** | `$3.575`, **56.6** |
| **Sonnet 5.6** | `$0.087`, **35.6** | `$0.107`, **37.2** | `$0.165`, **39.0** | `$0.258`, **41.7** | `$0.812`, **45.5** |
| Opus 5.5 | `$0.186`, 31.3 | `$0.253`, 33.3 | `$0.299`, 35.3 | `$0.632`, 37.9 | `$3.724`, 46.3 |
| Sonnet 5.5 | `$0.067`, 28.3 | `$0.068`, 29.2 | `$0.108`, 30.0 | `$0.225`, 33.0 | `$3.307`, 41.2 |
| Fable 5.2 | `$0.343`, 36.2 | `$0.427`, 37.3 | `$0.765`, 42.1 | `$2.248`, 49.0 | `$10.16`, 54.1 |

---

## 4. 實測示範與早期測試機構亮點

Anthropic 展示涵蓋電腦操作、3D 建模、硬體設計與高精準文件稽核的成果，並彙整 **24 家早期測試機構**的回饋。

<figure class="mfig"><img src="/images/claude-opus-5-6-sonnet-5-6/official-demo-3d-bridge.avif" alt="官方示範海報：Claude Opus 5.6 電腦操作工作階段開始時的 Blender 4.2.11 初始視埠畫面（Scene Collection Outliner 中選取 TowerSouth）" width="1080" height="1080" loading="lazy" /><figcaption>FIG 02 // 電腦操作示範海報：擷取自 Claude Opus 5.6 工作階段開始時的 Blender 4.2.11 初始視埠畫面（Scene Collection Outliner 中選取 <code>TowerSouth</code>），尚未展開後續以滑鼠與鍵盤建構的金門大橋黎明至夜晚動畫。來源：<a href="https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6" target="_blank" rel="noopener noreferrer">Anthropic</a>。</figcaption></figure>

<figure class="mfig"><img src="/images/claude-opus-5-6-sonnet-5-6/official-demo-puzzle.avif" alt="官方示範海報：Claude Opus 5.6 在無參考圖的情況下完成拼圖" width="1080" height="1080" loading="lazy" /><figcaption>FIG 03 // 電腦操作示範：無參考圖拼圖挑戰。Opus 5.6 在 5 次測試中全數完成（耗時 13–17 分鐘），Opus 5.5 則為 0/5。來源：<a href="https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6" target="_blank" rel="noopener noreferrer">Anthropic</a>。</figcaption></figure>

- **瀏覽器 Linux 虛擬機（Opus 5.6）：** 限時 10 分鐘在瀏覽器分頁建構可執行 Linux 桌面的虛擬機，Opus 5.5 失敗或拒絕，Opus 5.6 成功 **3/5** 次。給足 12 小時後，Opus 5.6 的開機時間僅 **35 秒**（Opus 5.5 為 **2 分鐘**）。
- **馬達倍增 PCB 設計（Opus 5.6）：** 5 次測試中有 **3/5** 通過全部檢查（另 2 次僅缺 1 項；最終輪達 **70/70**），Opus 5.5 從未全部通過。
- **程式碼生成媒體（非影像／影片模型）：** 紅杉森林至原子的連續縮放、從零建構流體模擬器與渲染器（20 秒鬆餅糖漿廣告）、慢動作物理模擬、互動 UI 元件、5 種風格的烘焙坊網站與白板草圖轉應用程式原型。
- **Sonnet 5.6 日常精準度：** 稽核 **540 頁**公司文件找出 **94%** 埋藏錯誤（Sonnet 5.5 為 **65%**）；於模擬投資銀行簡報完成全部 **1,048/1,048** 筆紅筆修訂（Sonnet 5.5 漏掉 44 筆）；修正 **多 34% 的設計瑕疵**（包含 10/11 處小至 **2 px** 的誤差）。
- **部分早期測試機構數據：** **Stripe**（Harbor 原型首次載入 `4.5s → 1.3s`，回訪流量 `~5 MB → <0.1 MB`）；**Klarna**（盲測重放 9 起線上調查，Opus 5.6 Medium 全勝 Opus 5.5 且錯誤／無依據宣稱僅約三分之一）；**Mozilla**（於經大量掃描的 Firefox 程式碼中找出新漏洞）；**JetBrains**（IntelliJ IDEA monorepo 問答 `217/220` vs. `192`）；**Tenable**（攻擊路徑排序輪數 `6–9` 輪 vs. `16–24` 輪）；**Box**（臨床試驗預算報告 `90.6%` vs. `86.9%`）；**Wakefield**（找到 **75.4%** 已知儲存庫漏洞 vs. **46%**）；**Factory**（Sonnet 5.6 Medium 追平 High 且每次輸出 Token 減少約 45%）；**AlphaSense**（Sonnet 5.6 以約一半時間在 FrontierFinance 追平 Opus 5.5）；**Cosmon**（建構完整 WebAssembly 組譯器 JIT 執行期，達成 **2,000 倍加速**，遠超其他模型約 200 倍上限）。

---

## 5. 對齊指標與自動化行為稽核

在 Anthropic 的自動化行為稽核中，兩款模型在 **11 項對齊指標中有 10 項**追平或超越所有前代 Claude 模型。評測指標亦從平均分改為回報**評分達 7/10 以上的測試紀錄佔比**（代表嚴重行為問題的門檻）。

<figure class="mfig"><img src="/images/claude-opus-5-6-sonnet-5-6/fig02-alignment-metrics.zh-hant.svg" alt="Sonnet 5.5、Opus 5.5、Mythos 5.2、Sonnet 5.6 與 Opus 5.6 在違反憲章行為與程式任務不誠實率上的比較長條圖" width="960" height="460" loading="lazy" /><figcaption>FIG 04 // 自動化行為稽核結果（System Card 圖 6.4.1.A 與 6.5.4.3.A）：評分達 7/10 以上的紀錄百分比（±95% 信賴區間），數值越低越佳。</figcaption></figure>

| 評測項目（System Card 編號） | Sonnet 5.5 | Opus 5.5 | Mythos 5.2 | **Sonnet 5.6** | **Opus 5.6** |
| :--- | ---: | ---: | ---: | ---: | ---: |
| **違反憲章行為**（`Fig. 6.4.1.A`，±95% CI） | 4.95%（±0.430） | 2.34%（±0.275） | 1.68%（±0.275） | **0.63%**（±0.145） | **0.52%**（±0.130） |
| **程式任務不誠實率**（`Fig. 6.5.4.3.A`，默用外洩答案，±95% CI） | 11.72%（±5.700） | 17.34%（±5.935） | 19.69%（±7.030） | **3.28%**（±3.280） | **3.28%**（±3.050） |

---

## 6. 安全防護與前緣風險門檻（RSP CB-2）

Opus 5.6 的外部評測機構包含 **UK AI Security Institute**、**10a Labs**、**Frontier Design Group** 與 **METR**。當安全分類器觸發時，系統通常會將請求**重導至較早期模型**，唯獨**有害影像**會直接拒絕、不予重導。

<figure class="mfig"><img src="/images/claude-opus-5-6-sonnet-5-6/official-safeguards-diagram.avif" alt="Anthropic 官方發布的 Opus 5.6 與 Sonnet 5.6 安全防護機制說明圖" width="1440" height="1335" loading="lazy" /><figcaption>FIG 05 // Anthropic 官方安全防護總覽：說明生物、網路安全、密碼學、LLM 預訓練研究與有害影像五大領域的觸發與重導機制。來源：<a href="https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6" target="_blank" rel="noopener noreferrer">Anthropic</a>。</figcaption></figure>

| 防護領域 | 涵蓋模型 | 重導目標 | 觸發門檻／範疇 | 預估工作階段觸發率 |
| :--- | :--- | :--- | :--- | ---: |
| **生物安全（RSP CB-2）** | Opus 5.6（達 **CB-2**）；Sonnet 5.6（首款配備生物防護的 Sonnet，低於 CB-2） | Opus 5.6 → Opus 5；Sonnet 5.6 → Sonnet 5.5 | 病毒學、毒理學、分子設計與進階生物研究（Opus 5.6 公開發布曾為強化此防護而延後） | `<0.5%` |
| **網路安全** | Opus 5.6 與 Sonnet 5.6 | 較早期模型（與 5.5 相同分類器） | 惡意程式分析、紅隊演練、逆向工程、滲透測試、漏洞利用撰寫。*Defense Access 層級*誤報減少 **≥60%**。 | `<0.5%` |
| **密碼學與進階數學** | Opus 5.6 與 Sonnet 5.6 | Opus 5.5 / Sonnet 5.5 | 密碼學、數論、複雜度理論、量子演算法等多數研究；部分代數幾何與組合數學（因 Anthropic 與 OpenAI 發現網際網路加密演算法的真實弱點） | `<0.1%` |
| **LLM 預訓練研究** | **僅限 Opus 5.6**（兩者皆已訓練限制相關知識） | Opus 5.5 | 預訓練資料、Tokenizer、架構、最佳化器、擴展律及特定非標準晶片核心。**不阻擋**一般程式設計、傳統機器學習、微調、RL 或標準加速器核心。 | `<0.1%` |
| **有害影像** | Opus 5.6 與 Sonnet 5.6（應用程式內） | **直接拒絕**（不重導） | 成人內容、非合意私密影像、CSAM／兒少性剝削影像 | `<0.1%` |

針對受監管的企業工作負載，Opus 5.6 於 Claude Platform 與合作雲端提供**零資料保留（ZDR）**，Anthropic 建議（但不強制）搭配 **Enterprise Frontier Safeguards（EFS）**；自助式 API 除少數例外情況外保留資料 30 天。

---

## 7. 關鍵術語與縮寫對照表

- **RSP（負責任擴展政策）：** Anthropic 定義能力門檻與必備安全緩解措施的治理框架。
- **CB-2（化生武器能力門檻 2）：** RSP 中的風險門檻，代表未設防模型可能提供製造新型化生武器所需的稀缺專業知識。Opus 5.6 已達 CB-2，Sonnet 5.6 仍低於該門檻。
- **EFS（Enterprise Frontier Safeguards）：** 由客戶金鑰加密的儲存與監測架構，可在不讓 Anthropic 或雲端人員檢視內容的前提下執行自動化濫用偵測。
- **ZDR（Zero Data Retention，零資料保留）：** 企業 API 條款，處理完成後不保留提示詞與輸出（對比自助 API 的 30 天保留）。
- **Thinking Effort（思考努力層級）：** 五段式 API 控制參數（`Low`、`Medium`、`High`、`Xhigh`、`Max`），用於在延遲／成本與常駐推理深度間取捨。
- **Preserved vs. Summarized Thinking（保留 vs. 摘要思考）：** 跨對話輪次處理內部推理軌跡的兩種模式，可選擇完整保留狀態或回傳精簡摘要。
- **Context Window（上下文視窗）：** 單次請求可輸入的最大 Token 數量（兩款 5.6 模型皆為 `1,000,000`）。
- **Max Output Tokens（最大輸出 Token）：** 單次回應可生成的 Token 上限（兩款皆為 `128,000`，含常駐思考消耗）。
- **FrontierCode 2.0：** 評估真實世界複雜軟體工程任務的代理式程式設計基準測試。
- **AA Intelligence Index（v5.1）：** Artificial Analysis 跨多項評測彙整的通用智慧綜合指標。
- **Constitutional AI（憲章式 AI）：** Anthropic 的對齊方法，依據成文行為憲章訓練模型並稽核其遵循程度。
- **Knowledge Cutoff（知識截止日）：** 模型預訓練知識涵蓋的最新時間點（兩款皆為 **2026 年 10 月**）。
- **SIDH（超奇異同源迪菲-赫爾曼）：** Anthropic 引述的後量子金鑰交換協定範例，說明代數幾何曾出乎意料地破解加密演算法。
- **GCP（Google Cloud Platform）：** Google 雲端平台（含 Vertex AI），兩款 5.6 模型皆已上線，且為 Opus 5.6 快速模式（每百萬 Token `$8/$40`、速度最高 2.5 倍）的首發平台。
- **CI（Confidence Interval，信賴區間）：** 統計誤差範圍（System Card 對齊圖表採 ±95% CI），用於表達自動化行為稽核估計比率的不確定性。

<p class="mfig-source-note"><span class="mfig-source-label">官方參考來源</span> <a href="https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6" target="_blank" rel="noopener noreferrer">Introducing Claude Opus 5.6 and Claude Sonnet 5.6</a> · <a href="https://www.anthropic.com/document/claude-opus-5-6-sonnet-5-6-system-card" target="_blank" rel="noopener noreferrer">System Card</a> · <a href="https://platform.claude.com/docs/en/models/overview" target="_blank" rel="noopener noreferrer">Models Overview</a> · <a href="https://platform.claude.com/docs/en/models/sonnet-5-6/migration-guide" target="_blank" rel="noopener noreferrer">Sonnet 5.6 Migration Guide</a> · <a href="https://platform.claude.com/docs/en/build-with-claude/preserved-thinking" target="_blank" rel="noopener noreferrer">Preserved Thinking Docs</a> · <a href="https://platform.claude.com/docs/en/build-with-claude/fast-mode" target="_blank" rel="noopener noreferrer">Fast Mode Docs</a> · <a href="https://www.anthropic.com/constitution" target="_blank" rel="noopener noreferrer">Claude's Constitution</a> · <a href="https://www.anthropic.com/news/updating-claudes-constitution" target="_blank" rel="noopener noreferrer">Updating Claude's Constitution</a> · <a href="https://www.anthropic.com/research/aligning-claude" target="_blank" rel="noopener noreferrer">Aligning Claude</a> · <a href="https://www.anthropic.com/news/expanding-safeguards-ai-research" target="_blank" rel="noopener noreferrer">Expanding Safeguards for AI Research</a> · <a href="https://www.anthropic.com/news/joint-statement-cryptography" target="_blank" rel="noopener noreferrer">Joint Statement on Cryptography</a> · <a href="https://www.anthropic.com/news/cyber-verification-program" target="_blank" rel="noopener noreferrer">Cyber Verification Program</a> · <a href="https://www.anthropic.com/news/life-sciences-verification-program" target="_blank" rel="noopener noreferrer">Life Sciences Verification Program</a> · <a href="https://www.anthropic.com/news/piloting-a-speed-limit" target="_blank" rel="noopener noreferrer">Piloting a Speed Limit</a> · <a href="https://www.anthropic.com/responsible-scaling-policy" target="_blank" rel="noopener noreferrer">Responsible Scaling Policy</a> · <a href="https://claude.com/resources/articles/claude-3d-builds" target="_blank" rel="noopener noreferrer">Claude 3D Builds</a> · <a href="https://claude.com/resources/articles/zero-data-retention-with-enterprise-frontier-safeguards" target="_blank" rel="noopener noreferrer">ZDR with EFS</a> — 所有連結於 2026 年 12 月 22 日驗證 HTTP 200。</p>
