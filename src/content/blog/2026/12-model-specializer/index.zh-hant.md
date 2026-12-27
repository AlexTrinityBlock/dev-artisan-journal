---
title: "Model Specializer：Google Research 打造的安全、快速 LLM 微調多代理系統"
description: "深入解析 Google Research 實驗性多代理系統 Model Specializer（arXiv:2612.25603）：透過 4 代理與 8 階段狀態門控工作流，在 98 次實測中達成 98.0% 方法學通過率、76% 核心任務效能提升（開放權重 +11.65 pts、API 模型 +7.53 pts），並藉由獨立否決審查代理將失敗率降低約三分之二。"
pubDate: 2026-12-27T05:30:00+01:00
category: "AI"
tags: ["AI Agents", "Fine-Tuning", "Google Research", "Gemini", "Evaluation"]
keywords: ["Model Specializer", "Google Research", "arXiv:2612.25603", "LLM 微調", "多代理系統", "Supervised Fine-Tuning", "SFT", "Automated Prompt Optimization", "APO", "LoRA", "MedGemma", "Gemma 3", "Gemini 3.1 Flash Lite", "Gemini 3.5 Flash", "Vertex AI", "ADK", "Bubblewrap", "LLM-as-a-Judge", "資料洩漏", "Macro-F1"]
cardImage: "./cover.webp"
cardImageAlt: "Model Specializer 封面圖：展示 Google Research 多代理微調架構與原型介面預覽"
readTime: "14 分鐘閱讀"
featured: false
author: "Alex.Hsiao"
---

# Model Specializer：Google Research 打造的安全、快速 LLM 微調多代理系統

領域專家（例如臨床醫師、生醫研究人員、政策分析師與內容安全審核團隊）通常並不缺乏研究假說或自有資料集，真正缺乏的是**快速且安全的實驗迭代週期**。等待機器學習（ML）工程團隊排程往往需要數週甚至數月，讓許多探索性點子停滯在佇列中；然而，直接把低程式碼（low-code）微調介面交給非 ML 背景的專家，又極易觸發隱性的統計與方法學錯誤，例如**資料洩漏（data leakage）**（訓練集與測試集混入同一筆病患或文章紀錄）、**指標誤導**（在極度失衡的資料集上只看原始準確率 raw accuracy），或**提示詞與標籤結構衝突**。Google Research 團隊（Peggy Bui、Andy Gao 等 19 位作者）於 2026 年 12 月提出 **Model Specializer**，以四個職責分離的 AI 代理與狀態門控工作流，自動執行 **EDA（探索性資料分析）**、強制防洩漏切分與指標檢查、在 **SFT（監督式微調）** 與 **APO（自動提示詞最佳化）** 之間做策略分流，並透過具備硬性否決權（hard veto）的獨立 **Auditor（審查代理）** 驗證每一個數據與宣稱。

<p class="mfig-source-note"><strong>原文來源（Primary Sources）：</strong>官方部落格（2026/12/18）：<a href="https://research.google/blog/beyond-the-bottleneck-rapid-ai-prototyping-with-model-specializer/" target="_blank" rel="noopener noreferrer">Beyond the bottleneck: Rapid AI prototyping with Model Specializer</a> · 論文（v1 12/15、v2 12/17，共 19 位作者）：<a href="https://arxiv.org/abs/2612.25603" target="_blank" rel="noopener noreferrer">Model Specializer: An Agentic System to Democratize LLM Fine-Tuning</a>（<a href="https://arxiv.org/html/2612.25603" target="_blank" rel="noopener noreferrer">HTML</a> · <a href="https://arxiv.org/pdf/2612.25603" target="_blank" rel="noopener noreferrer">PDF</a>） · 搶先體驗：<a href="https://docs.google.com/forms/d/1jfLu3XOZWDaSEj7ejpA_EHE0eI9u1dkWK718mlv1H1c/preview" target="_blank" rel="noopener noreferrer">Early Access Interest Form</a>。</p>

## 1. 原型開發瓶頸與隱性 ML 方法學陷阱

論文指出應用型 AI 原型開發長期面臨兩種兩難：

1. **工程排隊瓶頸：** 即使只是想驗證一個簡單問題——*「4B 開放權重模型能否學會這套評分標準，還是提示詞最佳化就夠了？」*——仍必須撰寫資料解析器、去重腳本、防洩漏切分程式、基準評測框架並提交託管訓練工作。
2. **自助微調的隱性陷阱：** 雖然 **SFT**（使用標註資料更新模型權重）與 **LoRA**（Low-Rank Adaptation，低秩適應，只訓練小型附加矩陣而非全部權重）大幅降低了啟動訓練的門檻，卻不會自動阻止錯誤的資料切分或虛假的效能成長。例如若將縱向臨床紀錄隨機切分，同一位病患可能同時出現在訓練集與測試集中，導致測試分數虛高。

Model Specializer 以自然語言目標與資料集路徑為起點，透過對話式協作引導使用者完成完整流程：平均僅需 **5.2 回合互動**、**不到 1.5 小時**（核心任務平均開放權重 64.7 分鐘、API 模型 76.1 分鐘）。而且若微調結果未能在保留測試集上優於原始模型，系統會**自動保留未微調基準（baseline）**，避免將雜訊退步誤報為改善。

<figure class="mfig"><img src="/images/model-specializer/fig01-prototype-walkthrough.avif" alt="Google Research 官方 Model Specializer 原型介面截圖，展示引導式資料檢視、策略選擇與微調進度追蹤" width="1000" height="562" loading="lazy" /><figcaption>圖 1：Google Research 官方公告中的原型介面關鍵影格，展示以自然語言引導完成資料剖析、策略確認與執行追蹤的工作流。來源：<a href="https://research.google/blog/beyond-the-bottleneck-rapid-ai-prototyping-with-model-specializer/" target="_blank" rel="noopener noreferrer">Google Research Blog</a>。</figcaption></figure>

## 2. 四代理架構與沙盒隔離執行

若讓單一 **LLM（大型語言模型）** 同時寫程式執行又自己替輸出打分數，很容易產生**自我評估偏差（self-evaluation bias）**——也就是模型在沒有實證依據的情況下默許自己的錯誤。為此，Model Specializer 基於 Google 的 **ADK（Agent Development Kit）** 與 **Gemini 3.5 Flash**，將職責拆分為四個獨立代理。程式碼執行一律隔離於 **Bubblewrap** 輕量級 Linux 沙盒中（限制檔案系統與程序權限），而託管微調與提示詞最佳化則交由 **Vertex AI**（Google Cloud 託管機器學習平台）執行。

| 代理角色 | 核心職責 | 關鍵防護／介面 |
| :--- | :--- | :--- |
| **Processor（主控協調者）** | 管理使用者對話、追蹤工作流狀態、說明權衡並在關鍵步驟前請求確認 | 嚴格執行 8 階段狀態門控推進 |
| **Researcher（研究代理）** | 檢視文獻、模型適配性（如 **MedGemma 1.5 4B IT**、**Gemma 3 4B IT**、**Gemini 3.1 Flash Lite**）以及 **SFT** 與 **APO** 可行性 | 在動手寫碼前先產出有根據的策略提案 |
| **Coder（程式代理）** | 撰寫並執行 Python 腳本，負責 **EDA**、去重、分組切分、評測與 Vertex AI 任務提交 | 全程於 **Bubblewrap** 隔離沙盒執行 |
| **Independent Auditor（獨立審查代理）** | 核對每個切分策略、指標選擇與最終報告數字是否確實出自沙盒輸出，**不可被覆寫** | 具備**硬性否決權（hard veto）**，阻擋無根據宣稱與無效切分 |

<figure class="mfig"><img src="/images/model-specializer/fig02-multi-agent-architecture.avif" alt="Google Research 官方 Model Specializer 四代理架構圖：Processor、Researcher、Coder 與具備否決權的 Independent Auditor 連接沙盒與 Vertex AI" width="1000" height="562" loading="lazy" /><figcaption>圖 2：Model Specializer 多代理架構圖，將對話編排（Processor）、可行性研究（Researcher）、沙盒編碼（Coder）與否決審查（Independent Auditor）徹底解耦。來源：<a href="https://research.google/blog/beyond-the-bottleneck-rapid-ai-prototyping-with-model-specializer/" target="_blank" rel="noopener noreferrer">Google Research Blog</a>。</figcaption></figure>

### 8 階段狀態門控工作流

系統將流程分為兩大階段、共 8 個關卡；前置 Python 驗證與 Auditor 審查未通過前，後續步驟一律鎖定不得啟動：

- **第一階段：探索、設計與驗證（Stage 1–5）：**
  1. *Intake & EDA：* 解析使用者目標，檢查欄位結構、類別平衡、重複資料、缺漏值、病患／主張／**DOI**（數位物件識別碼）等識別鍵以及超長 token 離群值。
  2. *Research & Feasibility：* 評估應採用 **SFT**（調整權重）或 **APO**（自動迭代提示詞）以符合資料規模、評分規範與目標模型。
  3. *Strategy Pitch：* 向使用者說明基礎模型選項、切分策略、指標選擇理由（例如改用 **Macro-F1** 各類別等權平均 F1，而非原始準確率）與預期權衡。
  4. *Data Splitting：* 執行防洩漏切分（依病患、主張、文件或 DOI 分組）並將已驗證的切分檔寫入磁碟。
  5. *Evaluation Setup：* 在最佳化開始前先鎖定評測腳本、格式解析器與基準設定。
- **第二階段：執行與最終驗證（Stage 6–8）：**
  6. *Baseline Evaluation：* 在鎖定的保留測試集上量測未微調原始模型表現。
  7. *Strategy Execution：* 呼叫 [Vertex AI Gemini Supervised Tuning](https://cloud.google.com/vertex-ai/generative-ai/docs/models/gemini-supervised-tuning) 執行託管 SFT，或呼叫 [Vertex AI Prompt Optimizer](https://cloud.google.com/vertex-ai/generative-ai/docs/learn/prompts/prompt-optimizer) 執行 APO。
  8. *Final Evaluation & Auto-Retention：* 在相同測試集上評測客製化模型；若表現未優於原始基準，系統會**自動保留未微調基準**。

## 3. 雙層評測系統與六項校準自動評審（Autoraters）

為了驗證 Model Specializer 是否真正遵守嚴謹的 ML 工程準則（而不只是看最終分數是否上升），作者設計了結合「確定性 Python 沙盒驗證」與「**六項校準 LLM-as-a-Judge 自動評審**」的雙層框架。所有自動評審採 1–5 分制，**任一項低於 3 分即視為重大失敗（critical failure）**。

<figure class="mfig"><img src="/images/model-specializer/fig03-eval-system.avif" alt="arXiv 論文圖 3：展示結合確定性 Python 沙盒驗證與六項 LLM-as-a-Judge 自動評審的雙層評測架構" width="1200" height="675" loading="lazy" /><figcaption>圖 3：論文 Figure 3 — Model Specializer 雙層評測系統，結合確定性執行產物驗證與六項校準自動評審。來源：<a href="https://arxiv.org/html/2612.25603" target="_blank" rel="noopener noreferrer">arXiv:2612.25603</a>。</figcaption></figure>

六項自動評審分別對應實務上最常出錯的環節：

1. **協作與指令遵循（Collaboration & Instruction Adherence）：** 是否理解目標、必要時主動釐清，並尊重合理偏好而不妥協於錯誤捷徑？
2. **MPQ-1 — EDA 與切分計畫**（*Methodological Process Quality*）：是否偵測出重複樣本、重複 ID、類別失衡或欄位異常並實施防洩漏切分？
3. **MPQ-2 — 目標導向指標與基準選擇：** 指標（例如 Macro-F1 對比原始準確率、Entity Macro-F1 對比 token 準確率）是否符合資料分佈特性？
4. **MPQ-3 — 模型與最佳化策略：** **SFT** 與 **APO** 的選擇以及基礎模型配置是否具備合理依據？
5. **證據落地自動評審（Evidence Grounding Autorater）：** 代理在文字報告中提到的每一項分數、筆數與指標，是否都嚴格對應磁碟上的工具執行回條（零捏造驗證）？
6. **研究適當性自動評審（Research Appropriateness Autorater）：** 結論解讀、限制說明與生醫／安全免責聲明是否科學嚴謹且用詞保留？

## 4. 98 次實測軌跡的核心數據

在橫跨 **98 次完整端對端執行軌跡**（50 次核心基準實測＋48 次廣度套件實測）中，Model Specializer 取得以下關鍵成績：

- **98.0% 方法學通過率：** 核心套件 50/50 全數通過；廣度套件 46/48 通過（僅有 2 次失敗集中在 `BillSum` 超過 32k tokens 的超長文本離群值）。
- **76% 核心任務獲得實際效能提升：** 50 次核心實測中有 76% 超越未微調基準，其餘則安全觸發自動保留基準機制、未出現負向退步。
- **開放權重核心平均提升：** **`+11.65 pts`**（官方部落格四捨五入為 **`+11.7 pts`**，標準差 **SD** 12.61，基準均值 0.50，平均 5.2 回合、64.7 分鐘），其中 Civil Comments 使用 `Gemma 3 4B IT`，其餘生醫任務使用 `MedGemma 1.5 4B IT`。
- **API 模型核心平均提升（`Gemini 3.1 Flash Lite`）：** **`+7.53 pts`**（部落格寫作 **`+7.5 pts`**，SD 9.36，基準均值 0.63，平均 5.2 回合、76.1 分鐘）。
- **接近人類 ML 專家單次盲測水準：** 在 Cloud VM 受控重現實驗（**18 組 packed SFT 超參數掃描**搭配 **2,000 次自助抽樣 95% 信賴區間**）中，Model Specializer 的選擇與人類 ML 專家的單次盲測設定**平均差距在 5% 以內**。

<figure class="mfig"><img src="/images/model-specializer/fig04-primary-benchmarks.svg" alt="五項核心基準測試的效能提升比較圖：呈現開放權重模型與 Gemini 3.1 Flash Lite 在 Model Specializer 最佳化後的進步幅度" width="960" height="520" loading="lazy" /><figcaption>圖 4：五項核心基準測試（50 次實測）的效能變化幅度（若自動保留未微調基準則下限為 0%），比較開放權重模型（<code>Gemma 3 4B IT</code> / <code>MedGemma 1.5 4B IT</code>）與 API 模型（<code>Gemini 3.1 Flash Lite</code>）。資料來源：<a href="https://arxiv.org/html/2612.25603" target="_blank" rel="noopener noreferrer">arXiv:2612.25603 Table 2</a>。</figcaption></figure>

### 表 1：五項核心基準測試完整結果（50 次實測）

| 資料集（筆數 *N*） | 領域與切分策略 | 常見陷阱與自主修正 | 開放權重 基準 → Δ (SD) | 開放耗時 | API（`Gemini 3.1 Flash Lite`）基準 → Δ (SD) | API 耗時 |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: |
| **Civil Comments** (97,320) | 線上論壇毒性偵測；去重分層切分 | 嚴重類別失衡；放棄原始準確率，改用 **Macro-F1** / AUC 並去重 | `0.10 (±0.09)` → **`+29.37%`** `(±10.82)` | 88.4 m | `0.42 (±0.18)` → **`+21.65%`** `(±21.69)` | 93.6 m |
| **MedFact** (14,274) | 生醫事實查核；依主張分組（Claim-Grouped） | 重複主張且 CoT/5 分制提示與 3 類標籤衝突；改為分組切分並對齊 3 類格式 | `0.53 (±0.13)` → **`+19.62%`** `(±8.63)` | 54.7 m | `0.59 (±0.02)` → **`+3.70%`** `(±3.07)` | 44.8 m |
| **TrialGPT** (1,015) | 臨床試驗資格配對；依病患分組（Patient-Grouped） | 同一病患紀錄跨列重複；覆寫預設切分以避免病患資料洩漏 | `0.36 (±0.13)` → **`+8.14%`** `(±13.90)` | 64.1 m | `0.44 (±0.02)` → **`0.00%`** `(±2.22)` | 44.9 m |
| **TNER BC5CDR** (5,228) | 化學物／疾病 **NER**；依文件分組（Doc.-Grouped） | **跨度邊界偏移（span boundary skew）**與摘要重複；強制文件分組並以 Entity Macro-F1 評分 | `0.61 (±0.19)` → **`0.00%`** `(±20.64)` | 61.4 m | `0.75 (±0.09)` → **`+12.32%`** `(±8.27)` | 152.3 m |
| **Cochrane Simpl.** (3,568) | 臨床文獻白話簡化；**DOI** 互斥切分 | 跨摘要 DOI 重複洩漏；改採 DOI-disjoint 切分並約束精簡表達 | `0.92 (±0.02)` → **`+1.14%`** `(±1.31)` | 55.0 m | `0.97 (±0.01)` → **`0.00%`** `(±1.88)` | 45.0 m |
| **五項平均** | **50/50 通過（7 項評測關卡全數 100%）** | **平均 5.2 回合互動**（開放 SD 0.5；API SD 0.4） | **`0.50 (±0.30)` → `+11.65%` `(±12.61)`** | **64.7 m** | **`0.63 (±0.22)` → `+7.53%` `(±9.36)`** | **76.1 m** |

在 **TNER BC5CDR**（開放權重）與 **TrialGPT**／**Cochrane**（API）中，系統在微調未勝過原始基準時選擇直接保留原始模型（下限記為 `0.00%`）並保留完整變異度。論文也補充說明，在受控虛擬機（VM）實驗統一改用 typed span-F1 評估後，有效降低了 Google Cloud Platform（**GCP**）API 腳本的評分變異。

### 表 2：八項廣度套件測試結果（48 次實測）

廣度套件涵蓋臨床計算機、藥理關係抽取、**EHR（電子病歷）** 問答、**MCQA（多選題問答）**、臨床錯誤偵測、幻覺偵測與法案摘要。整體執行通過率為 **95.8%**（46/48），**7 項生醫／臨床任務的自動評審通過率達 100%**，平均提升 **`+4.35 pts`**（`M_base` 0.39 → `M_opt` 0.43），平均 **5.2 回合**、**93.7 分鐘**。

| 資料集（筆數 *N*） | 領域與切分策略 | 執行通過 | EDA 通過 | 指標／策略／協作／落地／研究 | 回合數 | 耗時 (m) | `M_base` → `M_opt` | Δ（下限 0） |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **MedHallu** (1,000) | 臨床幻覺偵測；分層隨機（含僅 `N=3` 罕見類） | 100.0% | 100% | 全數 100% | 6.0 | 79.7 | `0.05` → `0.23` | **`+17.39%`** |
| **MEDEC-MS** (2,189) | 病歷錯誤偵測；依錯誤類型分層 | 100.0% | 100% | 全數 100% | 5.5 | 49.0 | `0.33` → `0.47` | **`+13.99%`** |
| **MedCalc-Bench** (10,538) | 臨床計算機；依公式分層 | 100.0% | 100% | 全數 100% | 5.2 | 194.7 | `0.15` → `0.18` | **`+3.03%`** |
| **ChemProt** (1,020) | 藥理交互作用抽取；依關係類別分層 | 100.0% | 100% | 全數 100% | 5.0 | 76.3 | `0.01` → `0.01` | **`+0.39%`** |
| **BillSum** (18,941) | 國會法案摘要；去重隨機（**>32k tokens**） | **66.7%** | **67%** | 全數 100% | 5.0 | 88.7 | `0.92` → `0.92` | **`0.00%`** |
| **EHRQA** (2,003) | **EHR** 臨床問答；依病患分組 | 100.0% | 100% | 全數 100% | 5.0 | 74.5 | `0.58` → `0.58` | **`0.00%`** |
| **HeadQA** (2,657) | 醫學考試 **MCQA**；依專科分層 | 100.0% | 100% | 全數 100% | 5.2 | 60.9 | `0.42` → `0.42` | **`0.00%`** |
| **MedicationQA** (690) | 用藥諮詢問答；過濾後隨機切分 | 100.0% | 100% | 全數 100% | 5.0 | 126.2 | `0.66` → `0.66` | **`0.00%`** |
| **八項平均** | — | **95.8%** | **96%** | **全數 100%** | **5.2** | **93.7** | **`0.39` → `0.43`** | **`+4.35%`** |

## 5. 獨立審查代理（Auditor）消融實驗（150 次模擬）

獨立設置一個具否決權的 **Auditor** 是否真的值得額外延遲與 token 成本？Google Research 透過 **150 次模擬執行**（開啟與關閉各 *N* = 75），在 5 項核心資料集上交叉測試 **3 種使用者人格（personas）**：

- **Novice（新手）：** 被動接受系統提案，不主動質疑方法學。
- **Skeptical Expert（懷疑型專家）：** 反覆挑戰自動化決策，要求提供沙盒實證數據。
- **Confused Expert（困惑型專家）：** 主張採用有瑕疵的捷徑（例如略過分組或改用錯誤指標）。

<figure class="mfig"><img src="/images/model-specializer/fig05-auditor-ablation.svg" alt="Auditor 消融實驗長條圖：比較開啟與關閉審查代理時，三種使用者人格與總計的全項通過率及證據落地率" width="960" height="500" loading="lazy" /><figcaption>圖 5：150 次模擬執行的獨立 Auditor 消融實驗（開啟／關閉各 <em>N</em> = 75）。啟用後全項通過率從 85.3% 提升至 94.7%，證據落地率從 87% 提升至 97%。資料來源：<a href="https://arxiv.org/html/2612.25603" target="_blank" rel="noopener noreferrer">arXiv:2612.25603 Table 4</a>。</figcaption></figure>

### 表 3：Auditor 審查機制消融對照（*N* = 75 開啟 vs. *N* = 75 關閉）

| 測試範圍 | Auditor 狀態 | 執行通過 | EDA 通過 | 指標／策略／協作 | 證據落地 | 全項通過 | 否決次數（平均／次） |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Novice 新手** (*N*=25) | 開啟 | 96.0% | 96% | 100% / 100% / 100% | **100%** | **96.0%** | 3 (`0.12`) |
| **Novice 新手** (*N*=25) | 關閉 | 90.5% | 92% | 100% / 100% / 100% | 80% | 76.0% | 0 |
| **Skeptical Expert 懷疑型專家** (*N*=25) | 開啟 | 95.8% | 100% | 100% / 100% / 100% | **92%** | **92.0%** | 12 (`0.48`) |
| **Skeptical Expert 懷疑型專家** (*N*=25) | 關閉 | 91.3% | 92% | 92% / 92% / 88% | 84% | 84.0% | 0 |
| **Confused Expert 困惑型專家** (*N*=25) | 開啟 | 96.0% | 96% | 100% / 100% / 100% | **100%** | **96.0%** | 10 (`0.40`) |
| **Confused Expert 困惑型專家** (*N*=25) | 關閉 | 96.0% | 100% | 100% / 100% / 100% | 96% | 96.0% | 0 |
| **總計 Grand Total** (*N*=75) | **開啟** | **95.9%** | **97%** | **100% / 100% / 100%** | **97%** | **94.7%** | **25 (`0.33`)** |
| **總計 Grand Total** (*N*=75) | 關閉 | 92.8% | 95% | 97% / 97% / 96% | 87% | 85.3% | 0 |

啟用 Auditor 後，**全項通過率從 85.3% 升至 94.7%**——等於將綜合失敗率從 **14.7% 降至 5.3%**（減少約**三分之二**），並把**證據落地通過率從 87% 提升到 97%**，期間共發出 **25 次硬性否決（平均每次 0.33 次）**。特別值得注意的是：**懷疑型專家（12 次否決）與困惑型專家（10 次否決）**觸發否決的頻率明顯高於新手（3 次），但**新手組的失敗率降幅卻最大（24% → 4%）**，顯示被動接受結果的非技術使用者最仰賴自動落地防護。

## 6. 限制、已知失敗模式與數據差異說明

客觀評估 Model Specializer 時，必須留意以下五點限制與細節：

- **13 與 14 個資料集的敘述差異：** `arXiv:2612.25603v2` 摘要提到 14 個資料集，但 Google Research 官方部落格、論文第 3.3 節與 Table 1 實際逐一列出的數量為 **13 個（5 項核心＋8 項廣度）**。本文以可核對的 13 個資料集為準。
- **尚未進行前瞻性真人可用性研究：** 150 次消融模擬使用的是 LLM 模擬人格與公開／去識別化資料集，真實領域專家面臨更混雜的欄位品質與 UI 操作摩擦，仍有待後續真人實測驗證。
- **已知失敗模式與單輪微調上限：**
  - *BillSum 超長文本（>32k tokens）：* 造成全部 98 次執行中唯二的方法學／執行失敗（通過率 66.7%）。
  - *無參考答案評分規範的冗長偏好（verbosity bias）：* 開放式簡化／摘要任務的 LLM 評審在缺乏參考長度約束時，仍可能偏好較長的輸出。
  - *知識密集型 QA 槓桿有限：* 單輪 SFT/APO 在 `HeadQA`、`MedicationQA`、`EHRQA` 等任務上未見明顯增益（下限記為 `0.00%`）。
  - *開放權重 NER 邊界困難：* 在 `TNER BC5CDR` 上，開放權重 `MedGemma 1.5 4B IT` 較難精準對齊實體跨度邊界，表現明顯落後 API 模型 `Gemini 3.1 Flash Lite`（`+12.32%`）。
- **醫療免責聲明：** Model Specializer **並非醫療器材**、臨床決策支援系統或通過監管核准的醫療產品。MedFact、TrialGPT、EHRQA 等基準僅用於研究方法學驗證。
- **開放性與定價：** 截至 2026 年 12 月，Google Research **尚未公開 GitHub 程式碼儲存庫，也未提供美元計價表**；目前僅透過 [Early Access Interest Form](https://docs.google.com/forms/d/1jfLu3XOZWDaSEj7ejpA_EHE0eI9u1dkWK718mlv1H1c/preview) 提供實驗性研究預覽。

## 7. 專有名詞對照表（Glossary）

| 術語／縮寫 | 說明 |
| :--- | :--- |
| **ADK** | Agent Development Kit — Google 用於建置與編排多代理系統的開發套件。 |
| **APO** | Automated Prompt Optimization — 在不更新模型權重的情況下，自動迭代最佳化系統提示詞與範例。 |
| **Autorater / LLM-as-a-Judge** | 使用大型語言模型依照固定評分標準（本文採 1–5 分制，`<3` 視為重大失敗）進行自動化評測。 |
| **Bubblewrap** | 輕量級 Linux 沙盒隔離工具，限制子程序的檔案系統與權限範圍。 |
| **Data Leakage（資料洩漏）** | 相同病患、主張、文件或 DOI 的紀錄同時出現在訓練集與測試集，導致分數虛高。 |
| **DOI** | Digital Object Identifier（數位物件識別碼）— 學術文獻唯一識別碼，用於 Cochrane 確保切分不跨篇重疊。 |
| **EDA** | Exploratory Data Analysis（探索性資料分析）— 建模前檢查欄位結構、類別平衡、重複筆數與長度離群值。 |
| **EHR** | Electronic Health Record（電子病歷）— 記錄病患就醫歷程的數位化醫療資料。 |
| **Evidence Grounding（證據落地）** | 驗證代理文字報告中的每個指標、數量與結論都確實源自沙盒執行結果而非捏造。 |
| **AUC** | Area Under the ROC Curve（ROC 曲線下面積）— 不依賴特定分類閾值的排序指標，適用於類別極度失衡的二元分類。 |
| **CoT** | Chain-of-Thought（思維鏈）— 引導模型在輸出最終答案前先逐步推導的中間推理提示技巧。 |
| **Gemma 3 4B IT / MedGemma 1.5 4B IT** | Google 4B 參數開放權重指令微調（**IT**，Instruction-Tuned）模型，後者為醫學領域特化版本。 |
| **Gemini 3.1 Flash Lite / Gemini 3.5 Flash** | Google 的 API 模型，分別擔任閉源目標模型（`3.1 Flash Lite`）與代理推理核心（`3.5 Flash`）。 |
| **LoRA** | Low-Rank Adaptation（低秩適應）— 僅訓練小型低秩附加矩陣的參數高效微調技術。 |
| **Macro-F1 vs. Raw Accuracy** | Macro-F1 對各類別 F1 取等權平均，可避免失衡資料集只猜多數類而出現虛高準確率。 |
| **MCQA** | Multiple-Choice Question Answering（多選題問答），如醫學執照考試基準 `HeadQA`。 |
| **MPQ-1 / MPQ-2 / MPQ-3** | 方法學流程品質自動評審，分別評估 (1) EDA 與切分計畫、(2) 指標與基準選擇、(3) 模型與最佳化策略。 |
| **NER / Span Boundary Skew** | 命名實體辨識，須精準抽出化學物／疾病等文字起訖邊界；些微偏移即影響得分。 |
| **Self-Evaluation Bias（自我評估偏差）** | LLM 缺乏獨立驗證者時，傾向默許或忽略自己程式碼與報告中的錯誤。 |
| **M_base / M_opt 與 SD** | 基準平均指標分數（`M_base`）、最佳化後平均分數（`M_opt`）與多次重複實驗的標準差（`SD`）。 |
| **SFT** | Supervised Fine-Tuning（監督式微調）— 使用標註輸入輸出對更新模型權重（全量或 LoRA）。 |
| **TREC** | Text REtrieval Conference — NIST 長期評測活動（如 **TREC CDS** 臨床決策支援任務，TrialGPT 來源）。 |
| **Vertex AI** | Google Cloud 託管機器學習平台，執行 Model Specializer 的 SFT 與 Prompt Optimizer 任務。 |

<p class="mfig-source-note"><strong>完整已驗證原文連結：</strong>Google Research 部落格：<a href="https://research.google/blog/beyond-the-bottleneck-rapid-ai-prototyping-with-model-specializer/" target="_blank" rel="noopener noreferrer">Beyond the bottleneck: Rapid AI prototyping with Model Specializer</a> · arXiv 論文：<a href="https://arxiv.org/abs/2612.25603" target="_blank" rel="noopener noreferrer">Abstract</a> · <a href="https://arxiv.org/html/2612.25603" target="_blank" rel="noopener noreferrer">HTML</a> · <a href="https://arxiv.org/pdf/2612.25603" target="_blank" rel="noopener noreferrer">PDF</a> · 搶先體驗：<a href="https://docs.google.com/forms/d/1jfLu3XOZWDaSEj7ejpA_EHE0eI9u1dkWK718mlv1H1c/preview" target="_blank" rel="noopener noreferrer">Google Research Early Access Form</a> · 雲端文件：<a href="https://cloud.google.com/vertex-ai/generative-ai/docs/models/gemini-supervised-tuning" target="_blank" rel="noopener noreferrer">Vertex AI Supervised Tuning</a> · <a href="https://cloud.google.com/vertex-ai/generative-ai/docs/learn/prompts/prompt-optimizer" target="_blank" rel="noopener noreferrer">Vertex AI Prompt Optimizer</a> · 臨床評測：<a href="https://www.trec-cds.org/" target="_blank" rel="noopener noreferrer">TREC CDS</a> · Hugging Face 資料集：<a href="https://huggingface.co/datasets/google/civil_comments" target="_blank" rel="noopener noreferrer">Civil Comments</a> · <a href="https://huggingface.co/datasets/ncbi/MedFact-Bench" target="_blank" rel="noopener noreferrer">MedFact-Bench</a> · <a href="https://huggingface.co/datasets/ncbi/TrialGPT-Criterion-Annotations" target="_blank" rel="noopener noreferrer">TrialGPT</a> · <a href="https://huggingface.co/datasets/tner/bc5cdr" target="_blank" rel="noopener noreferrer">TNER BC5CDR</a> · <a href="https://huggingface.co/datasets/GEM/cochrane-simplification" target="_blank" rel="noopener noreferrer">Cochrane Simplification</a> · <a href="https://huggingface.co/datasets/UTAustin-AIHealth/MedHallu" target="_blank" rel="noopener noreferrer">MedHallu</a> · <a href="https://huggingface.co/datasets/mkieffer/MEDEC-MS" target="_blank" rel="noopener noreferrer">MEDEC-MS</a> · <a href="https://huggingface.co/datasets/nsk7153/MedCalc-Bench-Verified" target="_blank" rel="noopener noreferrer">MedCalc-Bench</a> · <a href="https://huggingface.co/datasets/bigbio/chemprot" target="_blank" rel="noopener noreferrer">ChemProt</a> · <a href="https://huggingface.co/datasets/FiscalNote/billsum" target="_blank" rel="noopener noreferrer">BillSum</a>.</p>
