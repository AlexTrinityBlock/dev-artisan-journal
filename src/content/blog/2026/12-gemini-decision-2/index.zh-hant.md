---
title: "Gemini Decision 2：120–170 ms 單次 Prefill 完成多模態分類與決策，零輸出 Token 成本解析"
description: "Google DeepMind 推出非生成式決策模型 Gemini Decision 2（gemini-decision-2）：在單次 Prefill 計算中對 256K 多模態上下文同時評估 1 至 1,000 個型別化問題（noul、choice、score），Artificial Analysis Decision Index 達 79 分，輸入計價每百萬 Token $0.10、輸出 0 Token。"
pubDate: 2026-12-17T01:00:00+08:00
category: "AI & Models"
tags: ["Gemini Decision 2", "Decisions API", "Google DeepMind", "多模態分類", "非生成式模型", "基準測試"]
keywords: ["Gemini Decision 2", "gemini-decision-2", "Google DeepMind", "Decisions API", "單次 Prefill 計算", "非生成式模型", "判別式 AI", "校準機率", "noul choice score", "Artificial Analysis Decision Index", "Google AI Studio", "Google Cloud Gemini", "多模態分類", "零輸出 Token", "PayGo 按量計費", "AI 安全護欄"]
featured: false
author: "Alex.Hsiao"
readTime: "11 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "技術封面圖：展示 Gemini Decision 2 透過單次 Prefill 計算處理多模態輸入，並輸出校準後的 noul、choice 與 score 機率分佈"
---

# Gemini Decision 2：120–170 ms 單次 Prefill 完成多模態分類與決策，零輸出 Token 成本解析

<figure class="mfig">
  <img src="/images/gemini-decision-2/fig01-official-comparison-table.avif" alt="Google DeepMind 官方基準測試比較表，顯示 Gemini Decision 2 在 AA Decision Index（79 分）與 AA-Omniscience Decision（79 分）領先 Liquid d1.3-ultra、Perplexity Decider v1.3、TypeSafe Jev 1.14 與 Gemini Decision 1" width="1400" height="788" loading="eager" />
  <figcaption>圖 1 — Google DeepMind 官方公布的 Gemini Decision 2 基準測試比較表，涵蓋 Artificial Analysis、純文字與多模態評測。來源：<a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-decision-2/" target="_blank" rel="noopener noreferrer">Gemini Decision 2 官方發佈公告</a>。</figcaption>
</figure>

2026 年 12 月 15 日，Google DeepMind（Felix Yu 與 Sarah McCarthy）正式發佈 **Gemini Decision 2**（模型代號 `gemini-decision-2`）——一款專為高吞吐量路由（Routing）、政策安全護欄（Guardrails）、搜尋排序與多模態審核打造的**非生成式（Non-generative）決策與分類模型**。與逐字生成文字的傳統語言模型不同，Gemini Decision 2 能在**單次 Prefill Pass（單次預填充前向傳遞）**中，針對同一份高達 **256K Token** 的共享多模態輸入同時評估 **1 至 1,000 個型別化問題**，直接回傳經過校準的機率分佈與信心分數，全程產生 **0 個輸出 Token**，端到端 API 延遲僅 **120–170 ms**，輸入計價為**每百萬 Token \$0.10**。該模型現已於 **Google AI Studio**（提供免費原型開發額度）上線，並在 **Google Cloud Gemini 平台**透過 **Decisions API**（`v1beta` / `v1beta1`）進入 **Public Preview（公開預覽）**。

<p class="mfig-source-note"><span class="mfig-source-label">原文與一手來源</span> <a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-decision-2/" target="_blank" rel="noopener noreferrer">Introducing Gemini Decision 2 (Google Blog)</a> · <a href="https://aistudio.google.com/docs/models/gemini-decision-2" target="_blank" rel="noopener noreferrer">Gemini Decision 2 (Google AI Studio)</a> · <a href="https://aistudio.google.com/docs/decisions-api" target="_blank" rel="noopener noreferrer">Decisions API Docs (Google AI Studio)</a> · <a href="https://docs.cloud.google.com/gemini/platform/models/gemini/decision" target="_blank" rel="noopener noreferrer">Gemini Decision 2 (Google Cloud)</a> · <a href="https://docs.cloud.google.com/gemini/platform/models/capabilities/decisions" target="_blank" rel="noopener noreferrer">Decisions Overview (Google Cloud)</a> · <a href="https://artificialanalysis.ai/decision-models/gemini-decision-2" target="_blank" rel="noopener noreferrer">Gemini Decision 2 (Artificial Analysis)</a></p>

---

## 1. 白話入門與核心術語速查表

決策模型（Decision Models）與常見的對話型 LLM 採用截然不同的詞彙體系。以下先用白話釐清本文出現的所有技術名詞與縮寫：

| 術語 / 縮寫 | 白話解釋 |
| :--- | :--- |
| **Non-Generative / Discriminative（非生成式／判別式模型）** | 相對於逐字編寫句子的生成式聊天機器人，**判別式模型**只負責對固定選項評分與分類（是／否、類別、等級）。因為它永遠不會生成自由文本，所以從架構上杜絕了格式錯誤或幻覺長文。 |
| **Autoregressive Decoding（自迴歸解碼）** | 標準 LLM 的文字生成迴圈：先預測第 1 個 Token，再將它餵回模型預測第 2 個 Token，依序串行推進。每多輸出一個 Token，就會增加一次延遲與算力成本。 |
| **Single Prefill Pass（單次 Prefill 前向傳遞）** | 將整份輸入提示（包含文字、圖片、PDF、音訊或影片）透過神經網路進行一次平行前向計算，直接得出分類結果，完全省去逐字解碼迴圈。 |
| **Calibrated Probability（校準機率）** | 落在 `[0, 1]` 區間的數值，能真實反映經驗發生機率，而非未經縮放的原始 Logits——代表模型給出 `0.85` 時，在統計上約有 85% 的情況確實為真。 |
| **Confidence Score（信心分數）** | 衡量模型機率分佈集中程度的指標（例如 `0.98` 對 `0.02` 屬於高信心；`0.51` 對 `0.49` 則接近猶豫邊緣）。 |
| **Spread-Aware Confidence（離散度感知信心）** | 用於有序評分題 `score`：不僅看最高機率的單一分數檔位，還會把機率分佈在相鄰評分等級之間的集中或分散程度納入計算。 |
| **`noul` / `choice` / `score`** | Decisions API 提供的三種型別化問題原語：`noul` 處理二元是／否；`choice` 從 2–255 個離散選項中挑選；`score` 依 2–255 個有序評分標準給出期望分數。 |
| **Rubric（評分標準／量表）** | 一組明確排序的等級定義（例如 `1 = 完全無關` 到 `5 = 精準匹配`），讓 `score` 題型能把主觀品質轉化為穩定的數值評等。 |
| **Multimodal（多模態）** | 在單一請求中同時支援多種媒體格式——Gemini Decision 2 可混合接收文字、圖片、音訊、影片與 PDF 文件。 |
| **MIME Type（媒體類型）** | *Multipurpose Internet Mail Extensions* 類型，用來告訴 API 如何解析二進位附件的標準格式標籤（如 `application/pdf` 或 `image/webp`）。 |
| **Decisions API** | Google 專為非生成式評估請求打造的獨立 REST 與 SDK 端點（`decisions`），與 `GenerateContent` 或聊天 API 完全區隔。 |
| **PayGo（按量計費，Pay-As-You-Go）** | 無需預購固定吞吐量、依實際 Token 用量隨用隨付的雲端計費模式；Google Cloud 提供 **Standard** 與 **Priority** 兩種 PayGo 層級。 |
| **Data Residency（資料駐留）** | 控制客戶資料在特定區域處理與儲存的合規保證——例如將 Decisions API 流量鎖定在 `us` 或 `eu` 端點，而非 `global`。 |
| **Context Caching（上下文快取）** | 跨多次連續 API 呼叫快取前綴 Token；Gemini Decision 2 **不支援**此功能，因為單次請求本身就能對同一份上下文同時評估高達 1,000 個問題。 |
| **RAG（檢索增強生成）** | 查詢時從向量資料庫撈取外部文件；Google Cloud 的託管 **RAG Engine** 不支援直接與 Decisions API 搭配使用。 |
| **SDK（軟體開發套件）** | 官方客戶端函式庫（此處為 `google-genai`），提供 `client.decisions.create(...)` 等型別化呼叫介面。 |
| **Artificial Analysis Decision Index** | 由獨立評測機構 Artificial Analysis 推出的綜合基準指數，專門衡量決策模型的準確率、機率校準度、工具呼叫判斷力與對稱穩健性。 |

---

## 2. 為什麼單次 Prefill 分類比自迴歸 JSON 更有效率

在工程實務中，當團隊需要 LLM 擔任流量路由器、內容審核員或結構化評估器時，常見做法是強迫生成式模型輸出 JSON（例如 `{"safe": true, "category": "billing"}`）。這種做法會帶來三個結構性代價：

1. **串行解碼延遲：** 即使只是 20 個 Token 的 JSON 回應，模型在完成 Prefill 後仍需依序執行 20 步自迴歸解碼。
2. **重複上下文稅：** 若要對同一份長文件檢查 50 個獨立條件，要嘛發送 50 次請求（重複支付 50 次輸入上下文費用），要嘛塞進超長 JSON Schema，導致前面的答案影響後面欄位的判斷。
3. **機率未校準：** JSON 字串裡 `"true"` 與 `"false"` 的 Token 機率容易受引號、空白與格式語法干擾，難以直接作為精確率／召回率（Precision/Recall）閾值。

<figure class="mfig">
  <img src="/images/gemini-decision-2/fig02-single-prefill-vs-autoregressive.zh-hant.svg" alt="架構對比圖：傳統自迴歸 LLM 需 N 次提示呼叫與逐 Token 的 KV-cache 解碼，而 Gemini Decision 2 透過單次 Prefill 計算平行評估 1 至 1,000 個型別化問題且零輸出 Token" width="880" height="430" loading="lazy" />
  <figcaption>圖 2 — 傳統自迴歸 JSON 生成與 Gemini Decision 2 單次 Prefill 平行評估（1–1,000 個型別化問題、零輸出 Token）之架構對比。</figcaption>
</figure>

Gemini Decision 2 徹底移除了逐字解碼迴圈。開發者只需傳送**一份共享的多模態上下文**（上限 **262,144 個輸入 Token**）與 **1 至 1,000 個型別化問題陣列**；模型在單次 Prefill 計算中由專用分類頭平行評估所有問題，直接回傳校準後的機率分佈，產生 **0 個輸出 Token**，並將端到端 API 延遲壓低至 **120–170 ms**。

---

## 3. 三種型別化問題原語（`noul`、`choice`、`score`）

Decisions API 請求中的每個問題都必須指定一個符合 `^[A-Za-z0-9_-]+$`（長度 `1–64` 字元）的唯一鍵名，並採用以下三種型別化原語之一：

<figure class="mfig">
  <img src="/images/gemini-decision-2/fig03-three-question-types.zh-hant.svg" alt="Decisions API 三種型別化問題原語圖解：noul 輸出 [0,1] 二元機率、choice 處理 2 至 255 個離散選項且總和為 1.0、score 支援 2 至 255 個有序量表等級並計算期望分數與離散度感知信心" width="880" height="400" loading="lazy" />
  <figcaption>圖 3 — Decisions API 的三種型別化問題原語：二元是非題 <code>noul</code>、多選分類題 <code>choice</code> 與有序量表評分題 <code>score</code>。</figcaption>
</figure>

| 問題原語 | 選項規模 | 輸出值形式 | 信心分數計算方式 | 典型應用場景 |
| :--- | :--- | :--- | :--- | :--- |
| **`noul`** | 二元（是 / 否） | 落在 `[0.0, 1.0]` 的連續純量，代表 `P(Yes)`。可選填 `true_description` 與 `false_description` 輔助語意定義。 | `confidence = max(noul, 1 - noul)`（恆落在 `[0.5, 1.0]`）。 | 合規安全護欄、合約簽署檢查、事實性驗證、異常偵測閘門。 |
| **`choice`** | `2–255` 個離散選項 ID（單一 ID 最長 `128` 字元） | 所有選項的機率映射表，機率總和恆為 `1.0`。 | `confidence = max(probabilities)`。 | 客服意圖路由、多類別內容標記、工具選擇判斷、語系／主題分類。 |
| **`score`** | `2–255` 個有序 Rubric 等級 | 依機率加權計算的期望 `score`，並附上各等級完整機率分佈。 | **離散度感知信心（Spread-aware confidence）**：同時考量機率質量在相鄰等級間的集中程度。 | 搜尋相關性分級、商品品質評分、滿意度評估、報價偏好排序。 |

---

## 4. 技術規格、支援模態與 API 邊界

由於 `gemini-decision-2` 是專注於判別任務的模型而非對話式 LLM，其 API 介面設計刻意保持精簡與可預測性：

| 規格項目 | 詳細說明 |
| :--- | :--- |
| **模型 ID** | `gemini-decision-2` |
| **發佈與狀態** | 2026 年 12 月 15 日發佈；**Google AI Studio**（免費原型額度）與 **Google Cloud Public Preview** |
| **上下文與輸出限制** | 輸入上限 **262,144** Token（**256K**）；輸出 **0** Token；每次請求支援 **1–1,000** 個問題 |
| **支援輸入模態** | **文字（Text）**、**圖片（Image）**（`png`、`jpeg`、`webp`、`heic`、`heif`）、**音訊（Audio）**（`x-aac`、`flac`、`mp3`、`m4a`、`mpeg`、`mpga`、`mp4`、`ogg`、`pcm`、`wav`、`webm`）、**影片（Video）**（`x-flv`、`quicktime`、`mpeg`、`mpegs`、`mpg`、`mp4`、`webm`、`wmv`、`3gpp`）、**文件（Documents）**（`application/pdf`） |
| **支援端點與 SDK** | 僅限 Decisions API（`v1beta` / `v1beta1`）：`POST https://aiplatform.googleapis.com/v1beta1/projects/PROJECT_ID/locations/global/decisions` 或 `google-genai` SDK 的 `client.decisions.create(...)` |
| **不支援功能** | **不支援** `GenerateContent`、`Interactions`、`Live`、`Count Tokens`、`Chat Completions`、Thinking（思考模式）、System Instructions、Structured Output、Context Caching、RAG Engine、Tuning 或 Tools |
| **雲端區域與層級** | 支援 `global`、`us`、`eu` 區域端點；提供 **Standard** 與 **Priority PayGo** |
| **計價方式** | **每百萬輸入 Token \$0.10**、**輸出 Token \$0**（無論問題數量多寡，共享上下文在單次請求中僅計費一次；問題本身的 Token 計入輸入總量） |
| **生態系整合** | OpenRouter、LangChain、Vercel（AI SDK）、LiteLLM、Pydantic AI、Pipecat、LiveKit、OpenCode |

### 呼叫 Decisions API（`google-genai` SDK 與 REST 範例）

透過官方 `google-genai` Python SDK，只需一次 `client.decisions.create` 呼叫，即可對同一份輸入同時執行多種型別的判斷：

```python
from google import genai

client = genai.Client()

response = client.decisions.create(
    model="gemini-decision-2",
    contents=[
        "Customer ticket: 'I was double-charged for my annual plan yesterday. Please refund invoice #8841.'",
    ],
    questions={
        "is_billing_refund": {
            "type": "noul",
            "prompt": "Is the customer requesting a billing refund?",
            "true_description": "Explicitly asks for a refund or reversal of a charge.",
            "false_description": "General inquiry, cancellation without refund, or technical support.",
        },
        "route_queue": {
            "type": "choice",
            "prompt": "Which support queue should handle this ticket?",
            "options": ["billing_refunds", "account_access", "bug_report", "general"],
        },
        "urgency_level": {
            "type": "score",
            "prompt": "Rate ticket urgency from 1 (low) to 5 (critical).",
            "levels": ["1", "2", "3", "4", "5"],
        },
    },
)
```

若部署於 Google Cloud Vertex AI / Gemini 平台並需要區域資料駐留（`global`、`us` 或 `eu`），可直接呼叫 `v1beta1` Decisions REST 端點：

```bash
curl -X POST \
  -H "Authorization: Bearer $(gcloud auth print-access-token)" \
  -H "Content-Type: application/json" \
  "https://aiplatform.googleapis.com/v1beta1/projects/PROJECT_ID/locations/global/decisions" \
  -d '{
    "model": "gemini-decision-2",
    "contents": [{"role": "user", "parts": [{"text": "Document text or multimodal part..."}]}],
    "questions": {
      "is_signed": {"type": "noul", "prompt": "Does this agreement contain a valid signature?"}
    }
  }'
```

---

## 5. 基準測試表現、延遲與生產環境規模

在 **Artificial Analysis Decision Index** 上，Gemini Decision 2 取得 **79 分**——較前代 Gemini Decision 1（`66` 分）大幅提升 **+13 分**，並列總榜第一（在 Artificial Analysis 頁面的 34 個模型中列居 **#2 / 34**，整體中位數為 `68` 分）。該指數涵蓋 **AA-Paperclip**、**EvalSafe-O*NET-AA**、**When2Call**、**AA-Omniscience-Decision v1.1**、**HLE-MultiChoice v1.1** 與 **AA-Symmetry v1.1** 等多項評測。

| 評測項目 / 指標 | Gemini Decision 2 | 對比與榜單定位 |
| :--- | :--- | :--- |
| **AA Decision Index** | **79** | 較 Gemini Decision 1（`66`）提升 +13；並列第一（AA 頁面 #2 / 34，中位數 `68`） |
| **AA-Omniscience Decision** | **79** | 領先 Liquid d1.3-ultra（`66`）、Gemini Decision 1（`66`）、TypeSafe Jev 1.14（`60`）、Perplexity Decider v1.3（`59`） |
| **MMLU-Pro（純文字）** | **82.8%** | 領先 TypeSafe Jev 1.14（`82.2%`）與 Liquid d1.3-ultra（`79.2%`） |
| **LongBench v2** | **64.0%** | 較 Gemini Decision 1（`55.5%`）提升 +8.5 個百分點 |
| **Global-MMLU-Lite（非英語）** | **89.4%** | 領先所有參與對比的決策模型 |
| **MMMU-Pro（多模態）** | **70.9%** | 較 Liquid d1.3-ultra（`61.8%`）高出 +9.1 個百分點 |
| **Video-MME（無字幕）** | **84.0%** | 較 Gemini Decision 1（`79.7%`）高出 +4.3 個百分點；其餘競品未支援評測（`—`） |
| **端到端 API 延遲** | **120–170 ms** | Google 官方部落格數據；AA 單任務中位數耗時 **123 ms**（#7 / 34，整體中位數 `199 ms`，前代 Decision 1 為 `211 ms`） |
| **每百萬任務成本（AA）** | **\$341** | AA 任務成本榜第 #29 / 34；官方 API 定價為輸入 **\$0.10 / 1M Token**、輸出 **\$0** |

### 生產級採用規模與多模態實測案例

自 2026 年 11 月 Decision 系列上線以來，Google 已在生產環境累積完成**超過 300 億次決策評分**：

- **YouTube：** 用於大規模評估影片內容品質訊號。
- **Google Shopping：** 負責評估商家報價品質與總價偏好排序。
- **批次 PDF 合約審核示範：** 在 **1 秒內**掃描 **100 份 PDF 協議**，於單次處理中精準辨識出 **97 份已簽署**與 **3 份未簽署**文件。
- **影片平行安全護欄示範：** 針對影片串流同時執行 **10 項平行是非檢查**，於 **9.7 秒內完成 2,330 次決策評分**。

---

## 6. 選型建議：何時該用 Gemini Decision 2

當你的系統核心需求是**評估、路由、審核或排序**時，**Gemini Decision 2** 是極具性價比的選擇：
- 需要校準後的 `[0.0, 1.0]` 機率來動態調整精確率／召回率閾值，而非依賴脆弱的文字比對。
- 需要針對同一份長文件、圖片、音訊或影片執行**數十至數百項檢查**——只付一次 **\$0.10 / 1M 輸入 Token** 且**零輸出 Token**，成本遠低於重複呼叫生成式模型。
- 需要穩定的 **120–170 ms** 低延遲，支撐即時語音代理（如 Pipecat、LiveKit）、搜尋重排（Re-ranking）或安全護欄閘門。

反之，若任務需要開放式長文寫作、多步驟思維鏈推理（`Thinking`）、外部工具呼叫，或依賴 `Context Caching` 與 `RAG Engine` 的有狀態管線，則仍應選用透過 `GenerateContent` 運作的標準生成式 Gemini 模型。

<p class="mfig-source-note"><span class="mfig-source-label">參考來源與原始文件</span> <a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-decision-2/" target="_blank" rel="noopener noreferrer">Introducing Gemini Decision 2 (Google Blog)</a> · <a href="https://aistudio.google.com/docs/models/gemini-decision-2" target="_blank" rel="noopener noreferrer">Gemini Decision 2 (Google AI Studio)</a> · <a href="https://aistudio.google.com/docs/decisions-api" target="_blank" rel="noopener noreferrer">Decisions API Documentation</a> · <a href="https://docs.cloud.google.com/gemini/platform/models/gemini/decision" target="_blank" rel="noopener noreferrer">Gemini Decision 2 (Google Cloud)</a> · <a href="https://docs.cloud.google.com/gemini/platform/models/capabilities/decisions" target="_blank" rel="noopener noreferrer">Decisions Capabilities Overview (Google Cloud)</a> · <a href="https://artificialanalysis.ai/decision-models/gemini-decision-2" target="_blank" rel="noopener noreferrer">Artificial Analysis: Gemini Decision 2</a></p>
