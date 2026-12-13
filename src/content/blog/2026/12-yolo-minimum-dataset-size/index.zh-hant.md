---
title: "微調 YOLO 到底至少需要幾張圖？從 1,500 張迷思到 60–130 張域內門檻"
description: "微調 YOLO 不一定要先標註 1,500 張影像。結合 Bumbaca 與 Borgogno-Mondino (2025) 的玉米幼苗計數實證研究與 Ultralytics 官方指南，拆解為何 60–130 張域內影像即可達標 R² = 0.85，而跨領域資料堆再多依然失敗。"
pubDate: 2026-12-02T03:03:41+01:00
category: "AI"
tags: ["YOLO", "電腦視覺", "模型微調", "物件偵測", "RT-DETR", "資料集工程"]
keywords: ["YOLO 模型微調", "最小資料集規模", "60-130 張域內影像", "Ultralytics YOLO", "電腦視覺工程", "物件偵測", "RT-DETR", "資料集工程", "MLOps", "AI 工程師"]
featured: false
author: "Alex.Hsiao"
readTime: "9 min read"
cardImage: "./cover.webp"
cardImageAlt: "單色編輯風格圖表：比較 60–130 張域內微調門檻與通用 1,500 張經驗法則"
---

每次準備微調一個物件偵測模型，團隊裡幾乎都會有人翻出那條流傳已久的經驗法則：「每個類別至少要準備 1,500 張影像、10,000 個標註框，否則別想訓練。」對於剛起步的電腦視覺專案而言，這個門檻往往意味著數週的人工標註成本，甚至讓許多垂直場域的概念驗證在還沒看到第一版模型前就先被預算否決。但這條通用建議究竟是微調（Fine-Tuning）的硬性下限，還是從頭應付複雜多變場景的保守上限？

<p class="mfig-source-note"><span class="mfig-source-label">主要原始文獻</span> <a href="https://www.mdpi.com/2072-4292/17/13/2190" target="_blank" rel="noopener noreferrer">On the Minimum Dataset Requirements for Fine-Tuning an Object Detector for Arable Crop Plant Counting: A Case Study on Maize Seedlings</a>（DOI：<a href="https://doi.org/10.3390/rs17132190" target="_blank" rel="noopener noreferrer">10.3390/rs17132190</a>）· <a href="https://docs.ultralytics.com/guides/model-training-tips" target="_blank" rel="noopener noreferrer">Ultralytics Model Training Tips</a></p>

## 1,500 張經驗法則從何而來？與實務微調的落差

在 [Ultralytics Model Training Tips](https://docs.ultralytics.com/guides/model-training-tips) 官方指南中，確實列出了相當明確的通用建議：

- **每類別影像數**：建議準備 **≥ 1,500 張影像**。
- **每類別實例數**：建議包含 **≥ 10,000 個標註實例（instances）**。
- **背景影像比例**：建議納入 **0–10% 的純背景圖（background images）**，用來壓低模型在空場景中的誤報率（False Positives）。
- **標註品質要求**：標註框必須緊密貼合目標邊緣、所有出現的目標都應一致標註，避免遺漏或框選鬆散。

這組數字之所以被廣泛引用，是因為它針對的是「泛化能力強、類別多樣、拍攝環境與角度變化劇烈」的通用偵測任務。然而，當我們把問題拉回多數工程團隊真正面對的**特定場域微調（Domain-Specific Fine-Tuning）**——例如產線上的單一元件瑕疵、固定視角的倉儲貨架盤點，或是無人機航拍的單一作物計數——真實的資料需求量究竟會落在哪裡？

## 杜林大學 2025 實證研究：60–130 張域內影像即可跨越 R² = 0.85

2025 年，杜林大學（University of Turin）的 Bumbaca 與 Borgogno-Mondino 在期刊 *Remote Sensing*（17(13), 2190）發表了《On the Minimum Dataset Requirements for Fine-Tuning an Object Detector for Arable Crop Plant Counting: A Case Study on Maize Seedlings》，直接用嚴謹的控制實驗回答了這個問題。

研究團隊以**無人機（UAV）RGB 正射影像進行玉米幼苗計數**作為基準任務，並將實務可接受的計數精度門檻設定為 **R² = 0.85**。他們系統性地測試了不同訓練集規模、不同偵測器架構、域內（In-Domain）與跨領域（Out-of-Distribution, OOD）資料分佈，以及標註完整度對最終計數表現的影響，得出五個極具顛覆性的結論：

1. **域內資料只需 60–130 張即可達標**：只要訓練資料與推論目標屬於同一領域（相同的感測器特性、作物種類與生長階段），不需要 1,500 張，只需要 **60 至 130 張標註影像**就能讓模型跨越 **R² = 0.85** 的實務門檻。
2. **架構決定了最低門檻（60 張 vs. 110–130 張）**：在相同的域內條件下，基於 Transformer 架構的 **RT-DETR** 展現出更高的樣本效率，僅需**約 60 張**域內標註影像即可達標；而基於 CNN 架構的 **YOLOv5、YOLOv8 與 YOLO11** 則需要 **110–130 張**域內影像才能穩定跨越 R² = 0.85。
3. **跨領域（OOD）資料堆再多依然失敗**：當模型完全依賴跨領域（Out-of-Distribution）資料進行訓練時，**無論訓練資料量堆到多大，計數表現始終無法達到 R² = 0.85**。
4. **Zero-Shot、Few-Shot 與傳統演算法皆未達標**：研究同時比較了零樣本偵測器 **OWLv2**、少樣本偵測器 **CD-ViTO**，以及傳統手工設計的電腦視覺／圖學演算法基準線。在沒有經過域內微調的情況下，這些方法全數無法滿足精準農業的 R² = 0.85 門檻。
5. **模型對漏標具有一定的容錯空間**：在標註品質實驗中，即使刻意將訓練集的標註完整度降低至原始基準的 **65–90%**（模擬實務上人工標註難免出現的遺漏），微調後的模型依然能維持可接受的計數表現。

<figure class="mfig">
  <img src="/images/yolo-min-dataset/yolo-threshold-curve-zh-hant.svg" alt="R² 隨訓練影像數量變化曲線圖：顯示 RT-DETR 約 60 張、YOLO 系列 110–130 張達標 R² = 0.85，而 OOD 跨領域訓練始終無法達標" width="880" height="420" loading="lazy" />
  <figcaption>圖一：根據 Bumbaca 與 Borgogno-Mondino (2025) 實驗趨勢繪製之門檻對比示意圖。在域內資料條件下，RT-DETR 約 60 張、YOLOv5/v8/11 約 110–130 張即可跨越 R² = 0.85；純跨領域（OOD）資料無論規模多大皆在門檻下方飽和。</figcaption>
</figure>

## 為什麼域內少量資料完勝海量跨領域資料？

從表示學習與邊界分佈的角度來看，預訓練的物件偵測器（無論是 CNN 骨幹的 YOLO 系列還是 Transformer 骨幹的 RT-DETR）早已在 COCO 等大規模資料集上學會了「什麼是邊緣、紋理、前景與背景分離」。微調階段真正需要解決的，並不是重新教會模型辨識幾何形狀，而是完成**領域對齊（Domain Alignment）**：

- **尺度與地面取樣距離（GSD）**：無人機正射影像中的玉米幼苗可能只佔幾十個像素，且具有高度重複的俯視幾何特徵。
- **感測器與光照特徵**：特定相機的白平衡、陰影對比度、土壤背景紋理與雜草干擾模式。
- **目標密度與遮擋分佈**：單張影像中是稀疏出現幾個目標，還是密集排列數十至上百株幼苗。

這也解釋了為什麼 **60–130 張域內影像**的資訊密度遠勝過上千張跨領域影像。一旦訓練資料來自不同季節、不同飛行高度、不同土壤背景或不同生長階段（OOD），模型學到的特徵錨點就會與實際部署環境產生系統性偏移（Domain Shift）。此時繼續往訓練集裡塞入更多 OOD 影像，只會讓模型把不相干的視覺先驗記牢，R² 曲線在到達 R² = 0.85 之前就會提早飽和。

<figure class="mfig">
  <img src="/images/yolo-min-dataset/yolo-domain-matrix-zh-hant.svg" alt="四種資料策略與模型架構的實證比較矩陣：域內微調 RT-DETR、域內微調 YOLO、跨領域 OOD 訓練、Zero/Few-Shot 與傳統演算法" width="880" height="390" loading="lazy" />
  <figcaption>圖二：不同偵測架構與資料策略在計數任務中的可達性矩陣。域內微調是跨越 R² = 0.85 的必要條件；在樣本極度受限（約 60 張）時，RT-DETR 比 CNN 架構的 YOLO 更早達標。</figcaption>
</figure>

至於 **OWLv2** 這類零樣本開放詞彙模型，或是 **CD-ViTO** 等少樣本方法，雖然在概念展示（Demo）時無需重新訓練就能圈出常見物體，但面對「高密度、小尺寸、類間外觀高度相似且背景雜訊多」的專業場景時，其召回率與邊界穩定度仍不足以支撐嚴格的計數回歸指標（R² ≥ 0.85）。**域內監督式微調依然是目前最可靠的工程路徑。**

## 互動試算：評估你的資料集規模與達標風險

在動手標註之前，你可以先用下方的互動試算器，根據目前規劃的**模型架構**、**資料領域對齊度**、**單張影像目標密度**與**預期標註完整度**，估算達到 R² = 0.85 門檻所需的最低影像數與實務執行策略。

<div id="yds-demo" data-lang="zh-hant"></div>
<script src="/js/yolo-dataset-demo.js" defer></script>

## 實務上如何規劃你的前 120 張標註資料？

把研究結論與 Ultralytics 的工程規範結合起來，你可以用一套「先小步驗證、再按實況擴充」的漸進式資料集工程流程，取代一開始就盲目追求 1,500 張的做法：

### 1. 採用雙階段 Pilot Batching（60–80 張 → 120–130 張）
- **第一批（60–80 張域內影像）**：從實際部署環境（相同相機、相同高度、相同光照與目標階段）抽樣 60–80 張影像進行高品質標註。如果你選用 **RT-DETR**，這批資料通常已經接近達標甜蜜點；若使用 **YOLOv8 / YOLO11**，這一批也能立即跑出基準驗證分數（Baseline），幫你確認管線與標籤格式沒有問題。
- **第二批（補齊至 120–130 張）**：如果第一批在獨立域內測試集上尚未跨過 R² = 0.85（或對應的 mAP / MAE 指標），優先從**模型預測出錯或高不確定性的域內場景**中補充 40–60 張，將域內總量推進到 **120–130 張**區間。這通常比一口氣標註上千張更具成本效益。

### 2. 區分「高密度實例」與「稀疏實例」場景
Ultralytics 之所以同時列出「1,500 張影像」與「10,000 個實例」，正揭示了另一個關鍵維度——**單張影像的實例密度**：
- **高密度場景**（如玉米幼苗、貨架排面、PCB 焊點、細胞計數）：單張影像動輒包含 50 到 150 個以上的目標，僅需 **60–130 張影像**就已經能提供數千至上萬個正樣本梯度更新，完全不需要 1,500 張圖來湊實例數。
- **稀疏場景**（如廣角監視器裡偶爾出現的單一違規物件、大型機具）：如果每張圖平均只有 1–2 個目標，120 張圖總共也才一兩百個實例。此時模型在特徵多樣性上很容易欠擬合，必須刻意提高取樣張數，或透過裁切放大與實例貼圖增強來補足實例數量。

### 3. 保留 0–10% 的純背景影像（Negative Samples）
在追求極簡資料集時，工程師常會犯一個錯誤：**把所有沒有目標的空影像全部剔除**。遵循 Ultralytics 的建議，務必在訓練集中保留 **0–10% 的純背景影像**（例如只有裸露土壤與雜草的航拍圖、沒有瑕疵的良品影像）。這 5–12 張看似「沒有東西可標」的圖片，能有效抑制模型在空背景上產生幻覺誤報，這對計數任務的誤差控制至關重要。

### 4. 不必為了追求 100% 完美標註而卡關
實務上最拖慢進度的往往是「反覆檢查有沒有漏掉邊緣那半個模糊目標」。研究顯示，當標註完整度落在 **65–90%** 區間時，模型依然能維持可接受的計數效能。這並不代表可以隨便亂標——**框選緊密度與已標註目標的一致性依然重要**——但意味著你不需要為了 100% 的人工覆蓋率而讓整個專案停擺。先確保核心區域標註準確，讓第一版模型上線跑出錯誤分析，遠比追求靜態的完美標註更有效。

### 5. 什麼時候真的需要 1,500 張以上？
60–130 張門檻成立的前提是**「單一或少數類別、且推論與訓練高度域內對齊」**。當你的需求符合以下任一條件時，就應該回歸 Ultralytics 的 1,500+ 張／10,000+ 實例級別規劃：
- **多類別細粒度分類**：需要同時區分 10 種以上外觀相近的物件或瑕疵類型。
- **跨場域與跨季節泛化**：同一模型必須無縫部署在晴天、陰天、雨天、不同相機型號與多個不同地理位置，且無法為每個新場域單獨微調。
- **極端稀疏且長尾分佈**：目標外觀變化極大（如非剛性變形物體、多角度遮擋），單張影像又只出現少數實例。

## 結語：把預算花在「域內對齊」，而不是盲目堆數量

微調物件偵測器時，決定成敗的往往不是資料集的絕對張數，而是**訓練資料與真實推論場景之間的領域重合度**。如果你正在規劃下一個電腦視覺專案，不妨把「先湊齊 1,500 張」的舊公式暫時放下：從 **60 張（RT-DETR）或 120 張（YOLO）高品質域內影像**搭配 **5–10% 背景圖**開始，先讓模型跨越基準門檻，再把後續的標註預算精準投入到真正的邊緣案例（Edge Cases）上。

<p class="mfig-source-note"><span class="mfig-source-label">參考文獻與官方指南</span> <a href="https://www.mdpi.com/2072-4292/17/13/2190" target="_blank" rel="noopener noreferrer">On the Minimum Dataset Requirements for Fine-Tuning an Object Detector for Arable Crop Plant Counting: A Case Study on Maize Seedlings</a>（Bumbaca &amp; Borgogno-Mondino, 2025, <em>Remote Sensing</em> 17(13), 2190 · DOI：<a href="https://doi.org/10.3390/rs17132190" target="_blank" rel="noopener noreferrer">10.3390/rs17132190</a>）· <a href="https://docs.ultralytics.com/guides/model-training-tips" target="_blank" rel="noopener noreferrer">Ultralytics Model Training Tips</a></p>
