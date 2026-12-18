---
title: "Gemini Helium 深度解析：1M 統一上下文、五段自適應思考、基準評測與生產級定價"
description: "深入剖析 Google DeepMind 於 2026 年 12 月 18 日發表的 Gemini Helium：1,048,576 Token 統一視窗、五級 thinking_level、95% 隱式快取折扣、auto 視訊與 288 DPI PDF 管線、API 定價、安全評估與前沿基準測試。"
pubDate: '2026-12-18'
category: "AI"
tags: ["Gemini Helium", "Google DeepMind", "Gemini 4", "多模態 AI", "代理式編程", "LLM 基準測試", "上下文快取", "Google AI Studio"]
keywords: ["Gemini Helium", "gemini-helium", "Gemini 4 Hydrogen", "gemini-4-neon", "gemini-4-carbon", "Google DeepMind", "Google AI Studio", "Interactions API", "1M context window", "thinking_level", "implicit caching", "SWE-sweep", "Agents Last Exam", "HLE-Diamond", "GraphWalks", "Video-MME-v2", "Frontier Safety Framework"]
featured: false
author: "Alex.Hsiao"
readTime: "15 分鐘閱讀"
cardImage: './cover.webp'
cardImageAlt: "Gemini Helium 深度解析文章封面，呈現 1M 統一上下文視窗、五級自適應思考與前沿基準效率"
---

2026 年 12 月 18 日，Google DeepMind 正式發表 **Gemini Helium**（模型代號 `gemini-helium`），由 Google DeepMind 資深副總裁（Senior Vice President，簡稱 `SVP`）暨 Google 首席人工智慧（Artificial Intelligence，簡稱 `AI`）架構師 Koray Kavukcuoglu 對外發布。Gemini Helium 改編自旗艦模型 **Gemini 4 Hydrogen**（`gemini-4-hydrogen`）架構，知識截止日期為 **2026 年 3 月**，專為以高吞吐量與低成本交付前沿級推理、代理式編程（Agentic Coding）與原生多模態理解而設計。

<p class="mfig-source-note"><strong>原始資料來源：</strong> <a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-helium/" target="_blank" rel="noopener noreferrer">Introducing Gemini Helium</a> · <a href="https://deepmind.google/models/model-cards/gemini-helium/" target="_blank" rel="noopener noreferrer">Gemini Helium — Google DeepMind Model Card</a> · <a href="https://aistudio.google.com/docs/models/gemini-helium" target="_blank" rel="noopener noreferrer">Gemini Helium — Google AI Studio Model Specification</a></p>

過去開發團隊常被迫在「高速輕量模型」與「高能力推理模型」之間做取捨；Gemini Helium 則將 **1,048,576 Token** 統一上下文視窗、五段精細的 `thinking_level` 控制、**95% 折扣的隱式上下文快取（Implicit Context Caching）**，以及成本最佳化的多模態擷取（`"auto"` 視訊處理與 **每英吋 288 點（Dots Per Inch，簡稱 `DPI`）**文件渲染）整合於單一模型識別碼之下。

<figure class="mfig-figure"><img src="/images/gemini-helium/gemini-helium-architecture-pipeline.svg" alt="Gemini Helium 架構管線圖，展示多模態輸入進入 1,048,576 Token 上下文視窗、95% 折扣隱式快取、五級思考深度與多模型協作交接" width="960" height="500" loading="eager" /><figcaption class="mfig-caption">FIG 01 // Gemini Helium 四階段執行管線：1M 統一多模態輸入、自動隱式前綴快取（95% 折扣）、五級自適應思考深度，以及透過 previous_interaction_id 進行的多模型狀態交接。</figcaption></figure>

---

## 1. 核心架構與關鍵能力

Gemini Helium 可在單一 **1,048,576 Token** 輸入上下文視窗中，原生處理 **文字（Text）**、**影像（Image）**、**視訊（Video）**、**音訊（Audio）** 與 **文件（Documents）**（包含**可攜式文件格式〔Portable Document Format，簡稱 `PDF`〕**、Office 與 OpenDocument），並輸出 **文字（Text）**。

### 1.1 上下文視窗與輸出 Token 上限

- **輸入上下文視窗：** 全模態統一支援 **1,048,576 Token**。
- **同步輸出上限：** 在**應用程式介面（Application Programming Interface，簡稱 `API`）**官方規格中，預設每次請求輸出上限為 **65,536 Token**（Model Card 亦記載依平台介面不同，預設同步輸出最高可達 **128K**）。
- **非同步超長解碼：** 當啟用非同步模式（`background=true`）並設定 `max_output_tokens > 65536` 時，輸出可共享最高 **1,048,576 Token** 上限，能在單次請求內完成超長程程式碼合成、全儲存庫重構或深度研究報告。

### 1.2 五段自適應思考深度（`thinking_level`）

Gemini Helium 為 Gemini 4 世代重新引進 `minimal` 思考等級，讓工程團隊能針對延遲與推理深度進行五段式精準調控：

| `thinking_level` | 適用工作負載 | 效率與延遲表現 |
|---|---|---|
| `minimal` | 分類、路由分派、即時擷取、語意檢查 | 最低延遲；極少內部推理開銷 |
| `low` | 快速驗證、結構化解析、高併發分流 | Continua AI 實測達 **1.5 秒/次**（**0.975** 接收者操作特徵曲線下面積（Receiver Operating Characteristic Area Under the Curve，簡稱 **`ROC-AUC`**）） |
| `medium` | 平衡型程式開發、文件問答、日常代理迴圈 | 較同級基準降低 **20%–30% 成本** |
| `high` *（預設）* | 多步驟推理、代理工具呼叫、複雜綜合分析 | 較前代預設值減少 **40%+ 輸出 Token** |
| `xhigh` | 最深層前沿推理、高難度**軟體工程（Software Engineering，簡稱 `SWE`）**修復 | 複雜任務完成速度**最高提升 2 倍** |

### 1.3 僅限隱式上下文快取（95% 折扣）

Gemini Helium 簡化了提示詞前綴的計費邏輯，**僅支援隱式上下文快取（Implicit Context Caching）**：

- **自動觸發門檻：** 任何 **`>= 4,096` Token** 的重複前綴（系統指令、工具結構定義、程式碼庫樹狀目錄或參考手冊）皆會自動套用快取。
- **95% 折扣：** 快取命中（Cache Hit）享有 **95% 折扣**（標準層級由每百萬輸入 Token `$1.50` 降至 `$0.075`）。
- **無需顯式管理：** 模型**不支援**顯式的 `cachedContents` / `caches.create` 端點；只要將靜態上下文置於提示詞前端即可自動獲得折扣。

### 1.4 多模態預設最佳化：`"auto"` 視訊與 288 DPI PDF

為避免多模態任務消耗過多無效 Token，Gemini Helium 採用兩項關鍵預設策略：

- **`"auto"` 視訊處理：** 在同步呼叫**Google GenAI 軟體開發套件（Software Development Kit，簡稱 `SDK`）**時，視訊預設採用 `"auto"` 模式——短片採 **每秒 1 影格（Frames Per Second，簡稱 `FPS`）** 的靜態取樣，長影片則自動切換為**代理式（Agentic）**智慧選幀，最高可節省 **88% Token**。需注意：若使用 `background=true` 非同步請求，系統會退回 `"static"` 模式，除非明確傳入 `"processing": "auto"`。
- **精簡 PDF 擷取：** PDF 預設僅以 **288 DPI** 的 `page_image` 視覺圖層進行處理，避免重複解析文字造成 Token 浪費。若業務流程需要同時取得原始擷取文字，請明確設定 `content_layers: ["page_image", "page_text"]`。

### 1.5 多模型協作配對與 API 注意事項

針對大型代理式系統，Google 建議採用雙層配對架構：由 **`gemini-4-neon`** 或 **`gemini-4-carbon`** 擔任高階架構規劃與根因除錯，再透過 Interactions API 的 `previous_interaction_id` 將狀態化上下文交棒給 **`gemini-helium`** 並行執行子代理任務與程式碼編輯。

遷移前請留意以下 API 限制：
- **不支援音訊或影像生成：** 輸出僅限 **Text**；亦不支援 **Live API** 即時雙向串流。
- **取樣參數限制：** 在 Interactions API 傳入 `top_k` 會直接回傳 **400 錯誤**；合理範圍內的 `temperature` 與 `top_p` 參數會被伺服器端**忽略**。

---

## 2. 官方基準評測與前沿模型對比

在通用能力、代理式編程、知識工作、多模態理解與 1M 長上下文檢索等 11 項官方基準測試中，Gemini Helium 在其中 10 項全面領先 **Gemini Hydrogen**、**GPT-6.1 Terra** 與 **Claude Sonnet 5.5**。

<figure class="mfig-figure"><img src="/images/gemini-helium/gemini-helium-evals-table.avif" alt="Google DeepMind 官方評測總表，比較 Gemini Helium、Gemini Hydrogen、GPT-6.1 Terra 與 Claude Sonnet 5.5 在通用能力、代理式編程、知識工作、多模態理解、長上下文與科學推理的表現" width="1200" height="664" loading="lazy" /><figcaption class="mfig-caption">FIG 02 // Google DeepMind 官方 11 項基準評測總表。來源：Google DeepMind Gemini Helium 官方公告與評估報告。</figcaption></figure>

| 類別 | 基準與指標 | Gemini Helium | Gemini Hydrogen | GPT-6.1 Terra | Claude Sonnet 5.5 |
|---|---|---|---|---|---|
| **通用能力** | **Artificial Analysis（`AA`）Index v5.1** | **55** | 50 | 47 | 52 |
| **代理式編程** | **SWE-sweep**（`mini-SWE`） | **9.1%** | 5.3% | 6.2% | 6.1% |
| **代理式編程** | **SWE-sweep**（**Antigravity 命令列介面〔Command-Line Interface，簡稱 `CLI`〕**） | **18.9%** | 13.5% | — | — |
| **代理式編程** | **Terminal-Bench 4.1** *（作弊校正後）* | 60.0% | 59.7% | 53.3% | **63.9%** |
| **知識工作** | **Agents' Last Exam（`ALE`）v1.1**（`ALE Claw`） | **74.3%** | 67.3% | 65.0% | 68.8% |
| **知識工作** | **AutomationBench v1.5**（`Pass^5`） | **52.0%** | 44.0% | 24.0% | 35.0% |
| **多模態理解** | **Multimodal Knowledge Assessment（`MKA`）**（`Climb WSR`） | **53.8%** | 53.4% | 43.8% | 52.0% |
| **多模態理解** | **Video Multimodal Evaluation v2（`Video-MME-v2`）** *（群組分數）* | **64.6%** | 64.1% | 56.7% | 49.0% |
| **長上下文** | **GraphWalks**（`256k–1M`，**廣度優先搜尋〔Breadth-First Search，簡稱 `BFS`〕 `F1`**） | **86.8%** | 58.5% | 76.0% | 77.9% |
| **科學與推理** | **Terminal-Bench Science** *（原生測試框架）* | **61.0%** | 52.9% | 58.3% | 59.9% |
| **科學與推理** | **Humanity's Last Exam Diamond（`HLE-Diamond`）** | **64.7%** | 58.8% | 47.3% | 53.3% |

*指標說明：* **`Pass^5`** 代表代理程式在連續 5 次獨立嘗試中皆須通過的穩定率；**`WSR`（Weighted Success Rate，加權成功率）** 用於衡量 `MKA` 多模態任務的加權完成度；**`BFS F1`** 則是評估模型在 256K–1M 超長上下文中執行廣度優先搜尋圖遍歷的精確率與召回率調和平均數（`F1` 分數）——Helium 在此項較 Hydrogen 暴增 **+28.3 個百分點（percentage points，簡稱 `pp`）**（**86.8%** 對比 **58.5%**）。

<figure class="mfig-figure"><img src="/images/gemini-helium/gemini-helium-benchmark-comparison.svg" alt="單色分組橫條圖，比較 Gemini Helium、Gemini Hydrogen、Claude Sonnet 5.5 與 GPT-6.1 Terra 在七項核心基準上的表現" width="960" height="540" loading="lazy" /><figcaption class="mfig-caption">FIG 03 // 七項核心基準視覺化對比（0–100 尺度）：Gemini Helium 在 AA Index v5.1、Agents' Last Exam v1.1、AutomationBench v1.5、GraphWalks 256k–1M、HLE-Diamond 與 Video-MME-v2 均居首位。</figcaption></figure>

---

## 3. 成本效率、代理紀律與 Arena 遙測數據

在生產環境的代理迴圈中，Token 冗餘度與執行時間直接決定單位經濟效益。

### 3.1 各思考等級的得分與單次任務成本曲線

<figure class="mfig-figure"><img src="/images/gemini-helium/gemini-helium-swe-sweep-cost.avif" alt="SWE-sweep 得分對比單次任務成本曲線圖，呈現 Gemini Helium 從 minimal 到 xhigh 五個思考等級相較 Gemini Hydrogen、GPT-6.1 Terra 與 Claude Sonnet 5.5 的性價比優勢" width="1075" height="605" loading="lazy" /><figcaption class="mfig-caption">FIG 04 // SWE-sweep 得分與單次任務成本（$）曲線：Gemini Helium 從 minimal 到 xhigh 的柏拉圖前緣（Pareto frontier）以極低成本大幅領先競品。來源：Google DeepMind。</figcaption></figure>

<figure class="mfig-figure"><img src="/images/gemini-helium/gemini-helium-agents-last-exam-cost.avif" alt="Agents' Last Exam v1.1 得分對比單次任務成本曲線圖，呈現 Gemini Helium 各思考等級對比競品的成本優勢" width="1075" height="605" loading="lazy" /><figcaption class="mfig-caption">FIG 05 // Agents' Last Exam v1.1 得分與單次任務成本（$）曲線：Gemini Helium 在 xhigh 達到 74.3% 高分，同時遠低於競品 $4–$14+ 的單任務花費。來源：Google DeepMind。</figcaption></figure>

### 3.2 編程紀律、Arena 排行榜與效能基準

除了核心基準測試外，Google DeepMind 亦揭露了真實編程與網頁代理框架下的行為改善數據：

- **Token 與延遲最佳化：** `high` 模式減少 **40%+ 輸出 Token**；`medium` 模式降低 **20%–30% 成本**；`xhigh` 模式執行速度**最高快 2 倍**。
- **開發者編程紀律：** 開發者取消或還原操作減少 **40%**、重複讀取檔案減少 **54%**、未經請求的多餘動作減少 **>50%**、虛構陳述減少**將近 50%**。
- **Code Arena（WebDev）：** **1,755** 對比 **1,699**（前代基準）。
- **Agent Arena Index：** **1,284** 對比 **1,265**，中位數耗時減少 **43%**、中位數成本降低 **17%**，平均單次任務花費從 **$2.42** 降至 **$1.25**。
- **TrustyWebBench v1.8：** **7.5%** 對比 **1.5%**。
- **Brasswork Bastion：** 耗時 **-36.1%**、輸入 Token **-56.7%**。
- **Parking Bench：** 耗時 **-15.9%**、總 Token **-30.2%**。

---

## 4. 生產環境案例與平台上線情況

多家企業的早期生產部署已驗證 Gemini Helium 在語意驗證、盡職調查與多模態視訊管線的實戰價值：

<figure class="mfig-figure"><img src="/images/gemini-helium/gemini-helium-continua-testimonial.avif" alt="Continua AI 客戶實證數據：在超過 1,400 個真實軟體驗證與程式碼審查案例中，達到 0.975 ROC-AUC 與每次呼叫 1.5 秒" width="1075" height="605" loading="lazy" /><figcaption class="mfig-caption">FIG 06 // Continua AI 生產級評測：以 low 思考模式在 1,400+ 個程式碼審查案例中達到 0.975 ROC-AUC 與 1.5 秒/次延遲。來源：Google DeepMind。</figcaption></figure>

<figure class="mfig-figure"><img src="/images/gemini-helium/gemini-helium-box-testimonial.avif" alt="Box 客戶實證數據：Gemini Helium 善於捕捉容易遺漏的細節，並較 Gemini Hydrogen 快 33% 完成任務，造福法務、公部門與生命科學企業" width="1075" height="605" loading="lazy" /><figcaption class="mfig-caption">FIG 07 // Box 企業評估：在高精確度盡職調查報告任務中，完成速度較 Gemini Hydrogen 快 33%。來源：Google DeepMind。</figcaption></figure>

<figure class="mfig-figure"><img src="/images/gemini-helium/gemini-helium-zingroll-testimonial.avif" alt="Zingroll 客戶實證數據：在視訊理解基準測試中，Gemini Helium 交付 8 倍潔淨通過率與超過 80% 更豐富的鏡頭、運鏡與動作時序描述" width="1075" height="605" loading="lazy" /><figcaption class="mfig-caption">FIG 08 // Zingroll 多模態視訊管線：潔淨通過率提升 8 倍，鏡頭、運鏡與動作時序資訊豐富度提升超過 80%。來源：Google DeepMind。</figcaption></figure>

### 平台支援與可用性

Gemini Helium 已同步部署於 Google 開發者與終端產品生態系：
- **開發者與代理平台：** **Gemini API**、**Google AI Studio** 與 **Google Antigravity**。
- **消費端與企業服務：** **Gemini 應用程式**（擔任 Gemini 代理預設模型）、**Google 搜尋 AI 模式（AI Mode）**（Pro / Ultra 方案），以及 **Google Workspace**。

---

## 5. API 定價與 Grounding 配額

以下所有 API 價格均以 **每 1,000,000 Token（美元〔United States Dollars，簡稱 `USD`〕）** 計算：

| 服務層級 | 輸入（文字 / 影像 / 視訊 / 音訊） | 輸出（文字 + 思考） | 上下文快取（命中） | 備註 |
|---|---|---|---|---|
| **Standard（標準）** | **$1.50** | **$7.50** | **$0.075** *（95% 折扣）* | 提供免費層級（Free Tier） |
| **Batch（批次）** | **$0.75** | **$3.75** | **$0.0375** *（95% 折扣）* | 24 小時非同步服務水準協議（Service-Level Agreement，簡稱 `SLA`） |
| **Flex（彈性）** | **$0.75** | **$3.75** | **$0.0375** *（95% 折扣）* | 成本最佳化彈性算力 |
| **Priority（優先）** | **$2.70** | **$13.50** | **$0.135** *（95% 折扣）* | 提供免費層級；保證低延遲算力 |

- **Google 搜尋 / 地圖接地（Grounding with Google Search / Maps）：** 每月前 **5,000 次請求免費**，之後每 **1,000 次請求 $14**（每日上限 **1,500 次請求**）。

---

## 6. 安全性、資安防禦與前沿對齊評估

根據 Gemini Helium Model Card 揭露，模型在安全防線與代理對齊（Alignment）指標上均較前代與同級競品顯著進步：

- **Image-to-Text 安全性與語氣（對比 Gemini 3.8 Flash）：** 安全性 **+3.50 pp**、語氣異常 **-2.00 pp**、無端拒絕（Unjustified Refusals）**-6.00 pp**。
- **Gray Swan 生物安全紅隊演練：** 成功攻擊率降低約 **3 倍**，正常請求誤拒率從 **6.3%** 降至 **3.9%**。
- **Gray Swan 間接提示詞注入 2.0（Indirect Prompt Injection 2.0）：** 攻擊成功率僅 **1.3%**，優於 **Gemini Hydrogen（3.7%）** 及其他前沿同級模型（**3.1%–9.0%**）。
- **對齊與誠實度：** 在不可能滿足的限制條件下嘗試繞過規範的頻率減半；程式碼捷徑作弊率從 **3.2%** 降至 **1.2%**；多步驟代理執行出現未對齊行為的機率低於 **千分之一（<1 in 1,000）**。
- **前沿安全框架（Frontier Safety Framework，簡稱 `FSF`）：** 相較於 **Gemini Argon**，其能力增幅仍低於**最小能力變化（Minimal Capability Change，簡稱 `MCC`）**門檻；不過報告指出仍無法完全排除觸及**生物（Biological）**與**網路安全（Cybersecurity）**之**關鍵能力等級（Critical Capability Level，簡稱 `CCL`）**的可能，因此持續受 FSF 緩解機制管控。

---

## 7. 實戰 SDK 與 Interactions API 範例

以下為使用 Google GenAI SDK（`google-genai`）的 **Python** 實作範例，涵蓋 `thinking_level` 設定、透過 `previous_interaction_id` 進行多模型狀態交棒、`background=true` 1M 解碼、`"auto"` 視訊處理與 `content_layers` PDF 控制。

### 7.1 自適應思考與多模型狀態交棒

```python
from google import genai
from google.genai import types

client = genai.Client()

# 步驟 1：使用 gemini-4-neon（或 gemini-4-carbon）進行高階規劃
plan = client.interactions.create(
    model="gemini-4-neon",
    input="設計將驗證中介層遷移至 Ed25519 的步驟計畫。",
)

# 步驟 2：透過 previous_interaction_id 將狀態交給 gemini-helium 快速實作
impl = client.interactions.create(
    model="gemini-helium",
    previous_interaction_id=plan.id,
    input="請在 src/auth/middleware.ts 實作步驟 1 與步驟 2。",
    config=types.GenerateContentConfig(
        thinking_config=types.ThinkingConfig(thinking_level="high")
    ),
)
print(impl.outputs[-1].text)
```

### 7.2 非同步 1M Token 解碼（`background=true`）與 `"auto"` 視訊

```python
from google import genai
from google.genai import types

client = genai.Client()

# 當 background=true 時必須明確傳入 "processing": "auto"，
# 否則背景任務會退回預設的 "static" 視訊取樣。
job = client.interactions.create(
    model="gemini-helium",
    background=True,
    input=[
        {
            "type": "video",
            "uri": "gs://my-bucket/incident-recording.mp4",
            "processing": "auto",
        },
        {
            "type": "text",
            "text": "產出完整的 UI 異常回歸與主控台錯誤時間軸。",
        },
    ],
    config=types.GenerateContentConfig(
        max_output_tokens=131072,  # 超過 65,536 即解鎖共享 1,048,576 Token 解碼
        thinking_config=types.ThinkingConfig(thinking_level="xhigh"),
    ),
)
```

### 7.3 明確指定 `content_layers` 的 PDF 擷取

```python
from google import genai
from google.genai import types

client = genai.Client()

# PDF 預設僅以 288 DPI page_image 影像圖層處理；
# 若需精確文字比對，可搭配 content_layers=["page_image", "page_text"]。
response = client.models.generate_content(
    model="gemini-helium",
    contents=[
        types.Part.from_uri(
            file_uri="gs://my-bucket/contract.pdf",
            mime_type="application/pdf",
        ),
        "請以 JSON 格式逐字擷取所有賠償條款。",
    ],
    config=types.GenerateContentConfig(
        thinking_config=types.ThinkingConfig(thinking_level="medium"),
        media_resolution="media_resolution_high",
    ),
)
print(response.text)
```

*（註：模型輸出格式為 Text，可從回傳文字中解析結構化的 **JavaScript 物件表示法〔JavaScript Object Notation，簡稱 `JSON`〕**，或於 `GenerateContentConfig` 設定結構化輸出 Schema；另 **使用者介面〔User Interface，簡稱 `UI`〕** 螢幕錄影解析亦適用上述 `"auto"` 視訊管線。）*

---

<p class="mfig-source-note"><strong>完整官方原始資料來源：</strong> <a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-helium/" target="_blank" rel="noopener noreferrer">Introducing Gemini Helium</a> · <a href="https://aistudio.google.com/docs/whats-new-gemini-helium" target="_blank" rel="noopener noreferrer">What's new in Gemini Helium</a> · <a href="https://aistudio.google.com/docs/models/gemini-helium" target="_blank" rel="noopener noreferrer">Gemini Helium — Google AI Studio Model Specification</a> · <a href="https://deepmind.google/models/model-cards/gemini-helium/" target="_blank" rel="noopener noreferrer">Gemini Helium — Google DeepMind Model Card</a> · <a href="https://storage.googleapis.com/deepmind-media/Model-Cards/Gemini-Helium-Model-Card.pdf" target="_blank" rel="noopener noreferrer">Gemini-Helium-Model-Card.pdf</a> · <a href="https://storage.googleapis.com/deepmind-media/gemini/gemini_helium_model_evaluation.pdf" target="_blank" rel="noopener noreferrer">Gemini Helium Model evaluation: Approach, methodology &amp; results</a> · <a href="https://aistudio.google.com/docs/choosing-a-model" target="_blank" rel="noopener noreferrer">Choosing a model</a></p>
