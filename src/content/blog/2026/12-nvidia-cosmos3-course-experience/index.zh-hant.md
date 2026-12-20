---
title: "NVIDIA Cosmos 3 世界模型實戰筆記：從 DLI 課程體驗（約 30 美元）到雙 H100 NVL 完整架構科普"
description: "從 Azure 雲端實驗室啟動，到在 2 張 H100 NVL 上完成 3 份 Notebook：結合清晰的概念解析、17 張實測截圖與 8 張 GTC Berlin 官方架構投影片，完整拆解 NVIDIA Cosmos 3 的世界推理、世界生成與動作建模（含全 15 條官方參考連結）。"
pubDate: 2026-12-20T22:55:00+08:00
category: "AI Systems"
tags: ["NVIDIA", "Cosmos 3", "Physical AI", "World Model", "Embodied AI", "DLI", "H100", "Robotics", "Autonomous Driving", "VLM", "NIM", "Course Review"]
keywords: ["NVIDIA Cosmos 3", "From Perception to Prediction", "Developing Physical AI with Cosmos 3", "NVIDIA DLI 課程心得", "具身智能", "世界模型", "World Model", "Physical AI 入門", "omni-model", "Mixture-of-Transformers", "MoT", "Cosmos 3 Reasoner NIM", "Cosmos3-Nano-Policy-DROID", "H100 NVL", "逆向動力學", "Inverse Dynamics", "Canny 邊緣轉影片", "自駕車軌跡預測"]
featured: false
author: "Alex.Hsiao"
readTime: "16 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "NVIDIA DLI Cosmos 3 課程實戰文章封面，展示 01 推理偵測框、02 山崩影片生成與 03 自駕車右轉 3D 軌跡三欄視覺"
---

只需約 **30 美元**（$30 USD），就能體驗 NVIDIA 官方的 2 小時自學實作課程，並且在雲端雙 H100 NVL 環境上完整跑完核心流程。

這堂由 NVIDIA Deep Learning Institute（DLI）推出的 **From Perception to Prediction - Developing Physical AI with Cosmos 3**，官方預估學習時數為 **2 小時**。我於 **2026 年 12 月 20 日 19:40** 進入實驗室，至 **21:07** 完成三份 Notebook 並取得 **100% Completed**，全程耗時 **87 分鐘**。

實際操作過後，整體學習曲線比預期平順許多。以往在論文中讀到 Physical AI、World Model、Omni-model、Mixture-of-Transformers 等名詞時，往往顯得抽象且門檻偏高；但搭配實作範例與官方 32 頁 GTC Berlin 課程簡報（`S-OV-57-V1_GTCB26-Cosmos-DLI.pdf`）對照閱讀後，整套世界模型的設計脈絡其實相當清晰。本文整理了我的實測過程、架構筆記與完整參考資源。

<p class="mfig-source-note"><strong>課程與核心官方來源：</strong>本文實測對象為 NVIDIA DLI 課程 <strong>From Perception to Prediction - Developing Physical AI with Cosmos 3</strong>（搭配 GTC Berlin 2026 官方 32 頁簡報教材 <code>S-OV-57-V1_GTCB26-Cosmos-DLI.pdf</code>），對應技術與模型可參閱官方頁面 <a href="https://research.nvidia.com/labs/cosmos-lab/cosmos3/">Cosmos 3 Research Page</a>、技術報告 <a href="https://research.nvidia.com/labs/cosmos-lab/cosmos3/technical-report.pdf">Cosmos 3 Technical Report (PDF)</a>、開源倉庫 <a href="https://github.com/nvidia/cosmos">NVIDIA/Cosmos GitHub Repository</a> 與 Hugging Face 模型集合 <a href="https://huggingface.co/collections/nvidia/cosmos3">Cosmos 3 Collection on Hugging Face</a>。文末整理了完整的 15 條官方參考連結。</p>

---

## 核心觀念速覽：什麼是「世界模型」？

進入實驗室之前，先用簡明的方式釐清這堂課最常出現的四個核心術語：

- **Physical AI（實體 AI）**：相較於純粹處理文字與螢幕內容的大型語言模型，**實體 AI** 必須運作於真實物理環境並具備「載體」，例如工廠中的雙臂機器人、家用掃地機或自動駕駛車輛。它需要理解重力、摩擦力以及物體互動的結果。
- **World Model（世界模型）**：可將其視為 AI 內建的「**物理直覺與模擬引擎**」。人類端起裝滿水的杯子時，不需進行流體力學計算，大腦自然會預判傾斜過大將導致水灑出；世界模型正是用來協助機器人與自駕系統建立這類預判能力。
- **Omni-model（全能模型）**：不同於專注單一任務的傳統模型，它將「視覺理解、推理規劃、影片生成、動作預測」整合於**同一個模型架構**中（官方術語說明見 [Omni-model Glossary](https://www.nvidia.com/en-us/glossary/omni-model/)）。
- **Mixture-of-Transformers（MoT，變形金剛混合架構）**：不同模態的運算任務（如文字推理、影像生成、動作預測）在統一架構下共享上下文資訊，同時保留各自的運算路徑，兼顧跨模態協作與計算效率（詳見 [Mixture-of-Transformers (MoT) Glossary](https://www.nvidia.com/en-us/glossary/mixture-of-transformers/)）。

課程核心主角 **Cosmos 3** 將上述能力收斂為 **三大核心任務**：

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/fig01-cosmos3-three-pillars.zh-hant.svg" alt="Cosmos 3 三大核心能力架構圖：同一個 Omni-model 同時負責 01 世界推理、02 世界生成與 03 動作建模" width="1200" height="540" loading="lazy" />
  <figcaption><b>FIG 01</b> — Cosmos 3 入門心智模型：同一個全能模型（Omni-model）同時扮演「眼睛與大腦（世界推理）」、「夢境模擬器（世界生成）」與「手腳指揮官（動作建模）」。</figcaption>
</figure>

1. **世界推理（World Reasoning）**：理解影片內容、預測下一步事件、進行任務規劃、判斷物理常識，並輸出精準的物件偵測座標。
2. **世界生成（World Generation）**：根據文字提示、起始影格或邊緣輪廓影片，生成符合真實物理規律的模擬影片。
3. **動作建模（Action Modeling）**：將高層意圖或視覺觀察轉換為機器人與車輛可直接使用的**數值動作向量**與 **3D 運動軌跡**。

整場課程的實際耗時如下。官方預估為 2 小時，本次實測包含等待 Azure 雲端環境啟動與完成三份 Notebook，總計 **87 分鐘**：

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/fig02-course-timeline-journey.zh-hant.svg" alt="87 分鐘課程實測時間軸：從 19:40 Azure 實驗室載入到 21:07 完成全部三份 Notebook 取得 100% 進度" width="1200" height="420" loading="lazy" />
  <figcaption><b>FIG 02</b> — 2026 年 12 月 20 日實測時間軸（19:40–21:07，共 87 分鐘）。官方預估時數為 02:00，包含等待 Azure GPU 環境啟動與三份 Notebook 全程跑完。</figcaption>
</figure>

---

## Cosmos 3 架構總覽：模型家族、雙塔設計與部署框架

進入 Notebook 實作之前，先透過 GTC Berlin 官方簡報裡的 **4 張關鍵投影片** 掌握底層架構，後續閱讀程式碼與實驗輸出會更容易對照其設計邏輯。

### 1. 開源模型家族：Edge 4B、Nano 16B、Super 64B（與 8B / 32B 標示的差異）

Cosmos 3 並非僅釋出單一模型權重，而是開源完整的 **World Model 開發堆疊**，涵蓋三大元件：

- **三種規模的基礎模型**：**Edge（4B）** 鎖定邊緣裝置即時推論、**Nano（16B）** 適合單卡開發與微調、**Super（64B）** 針對雲端高品質推理與生成。
- **開源資料工廠（Open-source Data Factory）**：提供物理世界資料的清洗、標註與合成流程。
- **開源訓練框架（Open-source Training Framework）**：整合微調、蒸餾與推論部署工具鏈。

> **參數標示補充：** 稍後在 Notebook 1 的歡迎頁面中，會看到 **Nano（8B）** 與 **Super（32B）** 的標示。兩者並不衝突——**16B / 64B 指的是完整的 Omni-model（雙塔全能模型）總參數量**，而 **8B / 32B 則是其中負責「世界推理」的單一 VLM 推理塔規模**。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/slide-05-cosmos-stack.avif" alt="GTC Berlin 2026 官方投影片：Opening The Cosmos Stack To World Model Builders，展示 Edge 4B、Nano 16B、Super 64B 三級基礎模型、開源資料工廠與開源訓練框架" width="1280" height="720" loading="lazy" />
  <figcaption><b>FIG 03</b> — GTC Berlin 2026 官方投影片：Cosmos 3 開源技術堆疊（Edge 4B / Nano 16B / Super 64B），搭配開源資料工廠與訓練框架。</figcaption>
</figure>

### 2. 雙塔核心架構：Mixture-of-Transformers（MoT）的分工方式

文字推理與多模態生成在計算特性上差異明顯，因此 Cosmos 3 採用 **MoT 雙塔架構**，讓兩種範式在同一模型內分工協作：

- **左塔 — Autoregressive（自迴歸，因果注意力 Causal Self-Attention）**：與主流語言模型相同，讀取**視覺＋文字**輸入後逐 Token 生成文字輸出，專責「場景理解、邏輯推理與任務規劃」。
- **右塔 — Diffusion（擴散生成，全注意力 Full Attention）**：從雜訊中逐步還原出連續內容，同時處理並生成**視覺＋音訊＋動作（Vision + Audio + Action）**序列。
- **中間橋樑 — Shared Multimodal Attention（共享多模態注意力）**：使左塔的語意推理與右塔的動態生成能夠即時交換表徵，讓生成的影片與動作序列同時具備物理合理性與指令一致性。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/slide-06-omnimodel-architecture.avif" alt="GTC Berlin 2026 官方投影片：Cosmos 3 omni-model Architecture，左側為自迴歸推理塔，右側為擴散生成塔，透過 Shared Multimodal Attention 共享多模態注意力" width="1280" height="720" loading="lazy" />
  <figcaption><b>FIG 04</b> — Cosmos 3 全能模型架構（MoT）：左塔負責 Autoregressive 文字推理，右塔負責 Diffusion 影片／音訊／動作聯合生成，中間靠 Shared Multimodal Attention 互通有無。</figcaption>
</figure>

### 3. 新版 Cosmos Framework：從訓練微調到規模化推論

針對實際工程落地，官方新版 **Cosmos Framework** 將模型生命週期整理為三個階段，且除 Cosmos 3 外，亦支援 **Alpamayo、GR00T、Qwen、Pi 0.5** 等生態模型：

1. **Train & adapt（訓練與微調）**：支援 LoRA、SFT（監督微調）、RL（強化學習）與 AutoML。
2. **Optimize model performance（模型效能最佳化）**：透過蒸餾（Distillation）與量化（Quantization），最高可達 **25× 加速**。
3. **Optimize inference at scale（大規模推論最佳化）**：整合 Hugging Face Diffusers、vLLM、vLLM-Omni、SGLang 以及官方 Cosmos NIM。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/slide-08-cosmos-framework.avif" alt="GTC Berlin 2026 官方投影片：New Cosmos Framework 三階段開發流程，涵蓋訓練微調、蒸餾量化加速最高 25 倍與多種大規模推論引擎整合" width="1280" height="720" loading="lazy" />
  <figcaption><b>FIG 05</b> — 新版 Cosmos Framework：涵蓋 Train & adapt、Distillation/Quantization（最高 25× 加速）與大規模推論整合，同時支援 Cosmos 3、Alpamayo、GR00T、Qwen 與 Pi 0.5。</figcaption>
</figure>

### 4. 為何採用 Cosmos NIM：顯存需求與推論效率

大型世界模型在本地部署時往往受限於顯存容量。**Cosmos NIM** 透過推論核心最佳化、量化與 **CPU Offloading（將暫時閒置的權重置於系統記憶體，運算時再動態載入顯卡）**，大幅降低執行門檻：

- 推論速度最高較開源版 vLLM BF16 快 **2×**。
- **Nano 版本僅需 31 GiB 顯存**，可於單張 **32GB 的 RTX 5090** 上部署執行。
- **Super 版本僅需 38 GiB 顯存**，單張 **80GB H100** 即可餘裕載入。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/slide-11-why-cosmos-nims.avif" alt="GTC Berlin 2026 官方投影片：Why use Cosmos NIMs，顯示最高較 OSS vLLM BF16 快 2 倍，且 Nano 僅需 31 GiB 可於單張 32GB RTX 5090 執行、Super 僅需 38 GiB" width="1280" height="720" loading="lazy" />
  <figcaption><b>FIG 06</b> — 為什麼要用 Cosmos NIM？最高比開源 vLLM BF16 快 2×，搭配卸載與量化後 Nano 僅需 31 GiB（單張 32GB RTX 5090）、Super 僅需 38 GiB（單張 80GB H100）。</figcaption>
</figure>

---

## 序章（19:40）：雲端實驗室啟動與環境概覽

掌握整體架構後，回到課程實測流程。左側導覽列結構相當清楚，依序為 **Introduction**、**World Reasoning**、**World Generation**、**Action Modeling** 與 **Feedback**。

進入課程後的第一個階段是等待雲端環境初始化，畫面頂部會顯示 **Azure 環境啟動中（LOADING）** 橫幅。由於後端需要配置雙 H100 等級的運算資源並載入模型服務，這個準備過程確實需要一段時間。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/01-azure-lab-loading.avif" alt="NVIDIA DLI 課程介面截圖，左側顯示五大章節選單，畫面頂部顯示 Azure 實驗室環境 LOADING 橫幅" width="1280" height="565" loading="lazy" />
  <figcaption><b>FIG 07</b> — 課程入口與 Azure 雲端實驗室載入畫面（19:40）。左側清楚列出三大主軸：World Reasoning、World Generation 與 Action Modeling。</figcaption>
</figure>

環境就緒並開啟 JupyterLab 後，工作目錄包含三份主要實作 Notebook 以及一個客戶端輔助模組：

- `01_world_reasoning.ipynb`（世界推理）
- `02_world_generation.ipynb`（世界生成）
- `03_action_generation.ipynb`（動作建模）
- `nim_client.py`（封裝後端 **NIM** 推論服務的呼叫邏輯；NIM 全名為 NVIDIA Inference Microservice，即預先封裝好環境與相依套件的推論微服務）

歡迎頁面同時說明了推理塔的兩種規格定位：**Nano（8B）** 適合單卡輕量部署，**Super（32B）** 則透過更多算力換取更強的推理品質（此處標示為推理塔參數量，完整 Omni-model 分別對應 16B / 64B）。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/02-jupyter-welcome.avif" alt="JupyterLab 實驗室首頁截圖，列出三份核心 Notebook 檔案與 nim_client.py，並說明 Nano 8B 與 Super 32B 模型定位" width="1280" height="632" loading="lazy" />
  <figcaption><b>FIG 08</b> — JupyterLab 環境就緒！全部課程就靠這三份 Notebook 搭配 `nim_client.py` 呼叫後端推論服務。</figcaption>
</figure>

---

## 第一部分：`01_world_reasoning.ipynb` — 世界推理與物理理解

第一份 Notebook 的設計相當直覺：無須先推導複雜的數學細節，從第一個範例開始就能直接觀察模型如何理解影片內容並輸出結構化推論。

### 0. 官方參考：Reasoner 提問與取樣參數建議

執行推理前，GTC 簡報中的 **Prompting Guide** 整理了「直接回答（Direct answer）」與「先思考再回答（With reasoning）」兩組官方建議的取樣參數。影片預設抽幀頻率為 **4 FPS**，2D 偵測座標則採用 **`0–1000` 正規化座標（原點位於左上角）**：

| 參數 | Direct answer（直接回答） | With reasoning（先思考再答） | 參數用途說明 |
|---|---|---|---|
| `temperature` | `0.7` | `0.6` | 推理模式略微降低隨機性，維持推論穩定 |
| `top_p` | `0.8` | `0.95` | 推理模式保留較寬的詞元候選範圍 |
| `presence_penalty` | `1.5` | `0.0` | 直接回答抑制重複敘述；推理模式設 `0.0` 利於反覆引用關鍵線索 |
| `top_k` | `20` | `20` | 兩者設定相同 |
| `repetition_penalty` | `1.0` | `1.0` | 兩者皆不額外施加重複懲罰 |

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/slide-15-reasoner-prompting-guide.avif" alt="GTC Berlin 2026 官方投影片：Cosmos 3 Reasoner Prompting Guide，列出直接回答與思考鏈推理的官方取樣參數建議、4 FPS 與 0 到 1000 正規化座標規範" width="1280" height="720" loading="lazy" />
  <figcaption><b>FIG 09</b> — 官方小抄：Cosmos 3 Reasoner 提問指南，涵蓋直接回答 vs 推理模式的最佳取樣參數、4 FPS 抽幀與 0–1000 左上角原點座標格式。</figcaption>
</figure>

### 1. 影片內容描述：分析 6 秒雙臂裝箱場景

第一個範例輸入一段 6 秒的雙臂機器人裝箱影片，透過 `run_inference` 以 `fps=4`（每秒抽樣 4 幀）要求模型詳細描述整個過程：

```python
run_inference("Describe the video in detail.", videos=[input_media], fps=4, max_tokens=4096)
```

模型回傳的文字內容完整且條理清晰，能沿著時間軸準確交代兩隻機械手臂各自的動作與場景變化，適合作為機器人感知能力的基礎驗證。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/03-video-description.avif" alt="Notebook 截圖：執行 run_inference 詳細描述 6 秒雙臂機器人裝箱影片的輸出結果" width="1280" height="739" loading="lazy" />
  <figcaption><b>FIG 10</b> — 第一筆文字輸出！呼叫 `run_inference` 以每秒 4 幀（`fps=4`）分析 6 秒雙臂裝箱影片，`max_tokens=4096`。</figcaption>
</figure>

### 2. 下一步動作預測：`<think>` 思考鏈推理

第二個範例進一步測試模型對「下一步動作」的預判能力。提問後，Cosmos 3 會先在 `<think>...</think>` 標籤內展開思考鏈，逐步分析目前畫面狀態——確認 **Robot Arm 2** 正在將白色盒子放入紙箱——隨後才輸出精簡結論。

這類「先推理、後作答」的機制在實體環境尤為關鍵，可降低系統在未確認空間與物體狀態前即盲目執行動作的風險。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/04-next-action-reasoning.avif" alt="Notebook 截圖：模型在 think 標籤內進行思考鏈推理，預測第二隻機械手臂將白色盒子放進紙箱的下一步動作" width="1192" height="760" loading="lazy" />
  <figcaption><b>FIG 11</b> — 下一步動作推理：透過 `<think>...</think>` 思考鏈，模型先拆解眼前線索，再判斷 Robot Arm 2 會把白色盒子放進紙箱。</figcaption>
</figure>

### 3. 機器人任務規劃：將高層指令拆解為 4 個子任務

在 `2b. Robot planning` 範例中，輸入的是一個高層次的日常指令：**把花放進紅色瓶子裡**。這項任務對機器人而言需要清楚的先後順序，包含狀態辨識、抓取對象、對準目標與釋放時機。模型將整體目標自動拆解為 **4 個明確的子任務步驟**，展現了將自然語言轉化為可執行序列的規劃能力。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/05-robot-planning.avif" alt="Notebook 截圖：2b Robot planning 章節將把花放入紅色瓶子的目標拆解成 4 個具體子任務步驟" width="1262" height="710" loading="lazy" />
  <figcaption><b>FIG 12</b> — `2b. Robot planning`：給一句高層目標（把花插進紅瓶子），模型自動幫你排好 4 步執行的子任務清單。</figcaption>
</figure>

### 4. 物理常識推理：評估流理台承重能力

此處的測試問題為：*「Can the countertop support the weight of the toaster?」*（這張流理台能否支撐烤麵包機的重量？）

模型並非直接給出猜測答案，而是在推理過程中先推測檯面材質（如**石英石 quartz、美耐板 laminate 或人造石 Corian**），並估算一般烤麵包機重量約為 **2–5 磅（約 1–2.3 公斤）**，再得出結構足以承載的結論。這展示了世界模型在實體 AI 中作為常識判斷依據的價值。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/06-physical-commonsense.avif" alt="Notebook 截圖：模型推論流理台材質如石英石與美耐板，並估算烤麵包機約 2 到 5 磅以回答承重問題" width="1280" height="838" loading="lazy" />
  <figcaption><b>FIG 13</b> — 物理常識題：流理台撐得住烤麵包機嗎？模型會自己推敲材質（quartz / laminate / Corian）與重量區間（2–5 lbs / 1–2.3 kg）。</figcaption>
</figure>

### 5. 物件偵測與接地描述：`bbox_2d` 結構化輸出

除了文字敘述，Cosmos 3 也能像傳統的 **YOLO** 物件偵測模型一樣，根據自然語言查詢輸出精準的 JSON 邊界框座標（`bbox_2d`，採用前述 `0–1000` 正規化二維矩形框格式）。

在 `"cameras"` 的測試中，模型回傳 `[857, 340, 932, 470]` 與 `[30, 301, 161, 437]` 兩組座標，繪製回原圖後恰好對應兩個清楚的目標紅框：

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/07-object-detection-bbox.avif" alt="Notebook 截圖：模型輸出 cameras 物件的 JSON bbox_2d 座標並在畫面上繪製兩個紅色偵測框" width="752" height="857" loading="lazy" />
  <figcaption><b>FIG 14</b> — 像 YOLO 一樣做物件偵測！模型以 JSON `bbox_2d` 回傳 `[857, 340, 932, 470]` 與 `[30, 301, 161, 437]`，畫出兩台 `"cameras"` 的紅框。</figcaption>
</figure>

接續的範例進一步展示**多物件同時定位與個別描述**：單次推論即框出 **4 個主體**（兩隻機械手、一個紅色物體、一位人員），並分別為每個偵測框產生獨立的 JSON 描述。對於後續需要進行抓取規劃或避障判斷的機器人系統而言，這種兼顧位置與語意的結構化輸出相當實用。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/08-multi-object-caption.avif" alt="Notebook 截圖：畫面同時標示 4 個主體偵測框並輸出個別 JSON 描述，包含兩隻機械手、紅色物體與人員" width="1155" height="782" loading="lazy" />
  <figcaption><b>FIG 15</b> — 4 主體接地偵測與個別描述：同時鎖定兩隻機械手、紅色物件與人員，並為每個目標產出獨立 JSON 說明。</figcaption>
</figure>

---

## 硬體實測：實驗室背後的雙卡配置（2× H100 NVL）

執行到第二份 Notebook 的影片生成任務時，我開啟終端機並透過 `nvtop` 觀察後端硬體規格與負載狀態。該實驗室實例配備了 **兩張 NVIDIA H100 NVL**，提供相當充裕的顯存與算力空間：

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/09-two-h100-nvl-nvtop.avif" alt="終端機 nvtop 監控截圖：顯示兩張 NVIDIA H100 NVL，每張擁有 93.584 GiB 顯存與 400W TDP，GPU 0 顯存使用 91%、GPU 1 算力滿載 100%" width="1280" height="618" loading="lazy" />
  <figcaption><b>FIG 16</b> — 偷看 `nvtop`！這台機器配了 **2× NVIDIA H100 NVL**，單張顯存高達 93.584 GiB、400W TDP、PCIe Gen 5 x16。推論期間 GPU 0 顯存吃到 86.28 GiB（91%），GPU 1 算力直接飆到 100%、功耗 397W、溫度 81°C。</figcaption>
</figure>

| 監控項目 | GPU 0（NVIDIA H100 NVL） | GPU 1（NVIDIA H100 NVL） |
|---|---|---|
| **總顯存（VRAM）** | 93.584 GiB | 93.584 GiB |
| **當下顯存佔用** | 86.28 GiB（**91%**） | 42.86 GiB |
| **功耗上限（TDP）** | 400W | 400W |
| **當下功耗 / 溫度 / 算力** | 待機與顯存常駐服務 | **397W / 81°C / 100% 滿載** |
| **匯流排介面** | PCIe Gen 5 x16 | PCIe Gen 5 x16 |

對於一般使用 16GB 或 24GB 消費級顯卡的本地環境而言，光載入完整權重與推論服務就很容易遭遇顯存不足（OOM）。課程將硬體配置與服務環境完整封裝，讓學習者能直接專注於體驗 Physical AI 工作流程，是這約 30 美元體驗中相當具吸引力的部分。

---

## 第二部分：`02_world_generation.ipynb` — 世界生成與模擬

完成場景理解後，第二份 Notebook 聚焦於**生成模擬影片**。在 Physical AI 開發中，世界生成的主要價值並非娛樂用途，而是讓工程師在真實場域投入成本與承擔風險之前，於虛擬環境中大量建構極端情境（例如在現實中極難穩定收集的山崩或落石影像）。

在 Cosmos 3 工作流中，使用者可先參考 [Prompt Upsampling Guide](https://github.com/NVIDIA/cosmos-framework/blob/main/docs/prompt_upsampling.md) 將簡短提示自動擴寫為細節豐富的描述，再搭配三種生成模式：

### 1. 文字生影片（T2V）：機器人廚房擦盤子模擬

```python
run_video(t2v_request, "t2v_robot_kitchen.mp4")
```

第一支生成影片為 **1280×720、16:9、7 秒、24fps** 的機器人廚房擦盤子情境（`t2v_robot_kitchen.mp4`）。除了畫面解析度與光影反射表現穩定外，手臂動作與物體接觸過程也維持了良好的時間連貫性與物理合理性。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/10-t2v-robot-kitchen.avif" alt="Notebook 截圖：執行 run_video 產生 1280x720 24fps 長度 7 秒的機器人廚房擦盤子文字生影片結果" width="1227" height="847" loading="lazy" />
  <figcaption><b>FIG 17</b> — 文字生影片（T2V）：`run_video(t2v_request, "t2v_robot_kitchen.mp4")`，輸出 1280×720、16:9、7 秒、24fps 的機器人擦盤子模擬畫面。</figcaption>
</figure>

### 2. 圖生影片（I2V）：海岸公路邊坡山崩模擬

第二個範例以一張海岸公路行駛照片作為起始條件，向後推演出一段 **7 秒的邊坡山崩模擬影片**（`i2v_car_driving.mp4`）。

這種能力對於自動駕駛開發尤具價值：**能夠以低成本大量合成罕見的危險邊緣案例（Edge Cases）**。真實道路上難以取得的落石與山崩情境，可以透過生成模型衍生出不同視角、天氣與動態條件，供感知與決策系統進行壓力測試。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/11-i2v-cliff-landslide.avif" alt="Notebook 截圖：以海岸公路照片為起點進行圖生影片 I2V，模擬 7 秒邊坡山崩落石的危險情境" width="1077" height="860" loading="lazy" />
  <figcaption><b>FIG 18</b> — 圖生影片（I2V）：`run_video(i2v_request, "i2v_car_driving.mp4")`，從單張海岸公路照片往後推演出 7 秒山崩模擬，不用真的冒險去拍災難片。</figcaption>
</figure>

### 3. 邊緣線稿轉影片（Edge-to-Video）：以 Cosmos Transfer 縮短 Sim2Real 落差

檢視最後一段影片轉換結果前，可以先對照官方投影片中的 **Cosmos 3 World Augmentation（世界擴增）管線**。其核心目標在於縮短機器人與模擬訓練常見的 **Sim2Real 落差**（降低模擬渲染與真實場景之間的視覺分佈差異）。

**Cosmos Transfer** 支援四種可組合的控制條件：

- **`seg`（語意分割）**：透過 GroundingDINO + SAM2，標記各個物件的區域語意。
- **`depth`（深度圖）**：透過 DepthAnything v2，提供場景中物體的遠近幾何關係。
- **`vis`（模糊可見度）**：透過 Blur 處理，保留整體光影與構圖分佈。
- **`edge`（邊緣線稿）**：透過 **Canny Edge** 萃取出黑白輪廓結構。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/slide-23-world-augmentation-pipeline.avif" alt="GTC Berlin 2026 官方投影片：Cosmos 3 World Augmentation 管線，展示如何使用 seg、depth、vis 與 Canny edge 四種控制條件搭配 Cosmos Transfer 縮短 Sim2Real 落差" width="1280" height="720" loading="lazy" />
  <figcaption><b>FIG 19</b> — Cosmos 3 世界擴增管線：透過 GroundingDINO+SAM2（seg）、DepthAnything v2（depth）、Blur（vis）與 Canny Edge（edge）四種控制訊號，把模擬畫面轉成逼真的真實世界素材。</figcaption>
</figure>

Notebook 實測採用 **`edge`（Canny 邊緣線稿）** 作為條件輸入：

```python
run_video(transfer_request, "transfer_edge.mp4", timeout=3600)
```

原本僅有黑白輪廓的 4 秒邊緣線稿影片，經過轉換後生成出對應構圖的寫實攝影棚人物行走影片。程式碼中亦明確配置了 `timeout=3600`，反映出高控制度影片轉換任務在運算時間上的需求。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/12-edge-to-video-transfer.avif" alt="Notebook 截圖：將 4 秒黑白 Canny 邊緣線稿影片轉換為寫實攝影棚人物行走影片的對照結果" width="950" height="897" loading="lazy" />
  <figcaption><b>FIG 20</b> — 邊緣轉影片（Edge-to-Video）：`run_video(transfer_request, "transfer_edge.mp4", timeout=3600)`，精準照著 4 秒線稿輪廓「長出」逼真的攝影棚行走影片。</figcaption>
</figure>

### 4. 延伸說明：Step Distillation 如何將生成速度提升最高 25 倍

前述 `timeout=3600` 的設定自然會引發實務上的效率疑問。對此，GTC 簡報展示了 **Step Distillation（步數蒸餾）** 的最佳化方向：

標準影片擴散模型（Diffusion）通常需要執行 **50 步去噪（50 denoising steps）** 才能收斂為清晰畫面，運算開銷較高；而官方蒸餾推出的 **`Cosmos 3 Super-Text2Image-4Step`** 與 **`Super-Image2Video-4Step`**，將採樣步數壓縮至 **4 步**，最高可帶來 **25 倍** 的生成加速，是未來大規模合成訓練資料的關鍵技術。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/slide-24-step-distillation-25x.avif" alt="GTC Berlin 2026 官方投影片：Step Distillation 步數蒸餾技術，將 50 步去噪壓縮至 4 步，達成最高 25 倍速度提升" width="1280" height="720" loading="lazy" />
  <figcaption><b>FIG 21</b> — 步數蒸餾（Step Distillation）：把標準擴散生成 50 步壓縮成 4 步，推出 `Super-Text2Image-4Step` 與 `Super-Image2Video-4Step`，最高加速 25×。</figcaption>
</figure>

---

## 第三部分：`03_action_generation.ipynb` — 動作建模與軌跡預測

前兩份 Notebook 涵蓋了「視覺理解」與「世界模擬」，而第三份 Notebook 則進一步跨入最關鍵的環節：**讓世界模型直接輸出機器人與自動駕駛車輛可執行的動作數據。**

### 0. 關鍵觀念：跨載具統一動作表示法（Unified Action Representation）

初看第三份 Notebook 時，若直接觀察到自駕車動作輸出張量形狀為 **`[60, 9]`**，難免會對 **`9`** 這個維度的定義感到疑惑。

GTC 簡報中的 **Unified Action Representation（統一動作表示法）** 投影片提供了清楚的解答。Cosmos 3 將不同載具與機器人的運動狀態拆解為四種標準模組：

- **`9D` = Ego Pose（本體姿態）**：相機或自駕車整體的平移與旋轉變化。
- **`9D` = Effector Pose（末端執行器姿態）**：機器人手腕／夾爪在空間中的位置與姿態。
- **`15D` = Grasp State（靈巧手抓取狀態）**：多指靈巧手的關節彎曲狀態。
- **`1D` = Grasp State（簡單夾爪狀態）**：雙指夾爪的開合狀態。

透過組合上述模組，即可統一表示多種類型的載體：

| 載具 / 機器人形態（Embodiment） | 動作向量組合 | 總維度 |
|---|---|---|
| **相機運動（Camera Motion）** | Ego Pose `9D` | `9D` |
| **自動駕駛車輛（Autonomous Vehicle）** | Ego Pose `9D` | **`9D`**（對應下方實測的 `[60, 9]`） |
| **單臂機器人（Single-Arm）** | Effector `9D` + Gripper `1D` | `10D` |
| **雙臂機器人（Dual-Arm）** | (`9D` + `1D`) × 2 | `20D` |
| **人形 / 第一人稱（Humanoid / Egocentric）** | Ego `9D` + 左手(`9D`+`15D`) + 右手(`9D`+`15D`) | `57D` |

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/slide-27-unified-action-representation.avif" alt="GTC Berlin 2026 官方投影片：Unified Action Representation Across Embodiments，展示如何以 9D Ego Pose、9D Effector Pose、15D 靈巧手與 1D 夾爪積木統一表示相機、自駕車、單臂、雙臂與人形機器人動作" width="1280" height="720" loading="lazy" />
  <figcaption><b>FIG 22</b> — 跨載具統一動作表示法：用 9D Ego Pose、9D Effector Pose、15D 多指抓取與 1D 夾爪開合四種積木，統一涵蓋相機、自駕車（9D）、單臂、雙臂與人形機器人。</figcaption>
</figure>

### 1. 逆向動力學（Inverse Dynamics）：從影片反推車輛姿態變化

釐清 `9D` 對應本體姿態後，接下來的逆向動力學範例便相當明瞭。所謂 **逆向動力學（Inverse Dynamics）**，指的是根據前後視覺畫面的變化，反推載體在這段時間內執行了何種運動——類似從行車影片中回推車輛的加減速與轉向趨勢。

執行 `run_action(inverse_request, "av_inverse_0")` 後，模型針對 `domain: 1`（自駕場景）輸出形狀為 **`[60, 9]`** 的動作陣列並儲存為 `av_inverse_0.json`：

- **`60`**：單次預測未來 **60 個時間步** 的連續動作（即 `action_chunk_size`，採區塊化規劃而非單步推論）。
- **`9`**：每個時間步的 **9D Ego Pose**，完整描述車輛本體的平移與旋轉變化。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/13-inverse-dynamics-action.avif" alt="Notebook 截圖：執行 run_action 進行逆向動力學推論，輸出 shape 為 60 乘 9 的動作資料並存成 av_inverse_0.json" width="1052" height="881" loading="lazy" />
  <figcaption><b>FIG 23</b> — 逆向動力學（Inverse Dynamics）：`run_action(inverse_request, "av_inverse_0")`，從影片反推出 `[60, 9]` 動作張量並輸出 `av_inverse_0.json`（`domain: 1`）。</figcaption>
</figure>

接著 Notebook 透過 `visualize_pose` 將這組 `(60, 9)` 動作轉換為 **`(61, 4, 4)` 的相機姿態矩陣**（包含起始點在內的 61 個時間點、對應各點於 3D 空間的位置與朝向矩陣），並繪製 **3D 軌跡圖與鳥瞰圖**，呈現出一條前進約 **6.7 公尺** 的平滑彎道曲線。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/14-inverse-trajectory-plot.avif" alt="visualize_pose 視覺化截圖：將 60 乘 9 動作轉換為 61 乘 4 乘 4 姿態矩陣，繪製出前進約 6.7 公尺的 3D 與俯視軌跡曲線" width="1280" height="572" loading="lazy" />
  <figcaption><b>FIG 24</b> — `visualize_pose(inverse_poses, ...)`：把 `(60, 9)` 動作還原成 `(61, 4, 4)` 空間姿態矩陣，在 3D 與鳥瞰圖上畫出約 6.7 公尺的前進曲線。</figcaption>
</figure>

### 2. 語言條件動作策略（Action Policy）：由指令生成右轉影片與軌跡

最後一個實驗將**自然語言指令**直接串接至**車輛動作與未來畫面預測**。在給定「右轉」指令後，搭配下列實戰參數進行推論：

| 參數名稱 | 實測設定值 | 參數說明 |
|---|---|---|
| `action_chunk_size` | `60` | 一次生成 60 個連續動作時間步 |
| `raw_action_dim` | `9` | 每個時間步的原始動作維度（自駕車 Ego Pose 9D） |
| `action_space` | `"joint_pos"` | 動作空間表示法（關節／姿態位置） |
| `image_size` | `"480"` | 模型輸入／生成畫面的解析度規格 |
| `action_fps` | `10.0` | 每秒對應 10 個動作時間步（60 步 = 6 秒） |
| `num_inference_steps` | `30` | 生成擴散／流匹配（Flow Matching）去噪步數 |
| `guidance_scale` | `1.0` | 條件引導強度（1.0 代表不額外放大引導） |
| `flow_shift` | `10.0` | 流匹配時間排程偏移，影響生成過程由粗至細的分配 |
| `seed` | `0` | 隨機種子，便於結果重現 |

執行完成後，模型生成預測的右轉行車影片 `av_policy_right.mp4`，畫面中的車輛依指令平順向右轉彎。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/15-policy-rollout-video.avif" alt="Notebook 截圖：語言條件動作策略參數設定與生成出來的 av_policy_right.mp4 右轉預測影片" width="787" height="897" loading="lazy" />
  <figcaption><b>FIG 25</b> — 語言條件右轉策略（Action Policy）：搭配 `action_chunk_size: 60`、`action_fps: 10.0`、`num_inference_steps: 30`、`flow_shift: 10.0` 等參數，直接產出 `av_policy_right.mp4`。</figcaption>
</figure>

進一步將 61 幀空間姿態視覺化後，可以看到一條相當清晰的右轉弧線：向前延伸約 **28 公尺（X 軸）**、側向偏移約 **8 公尺（Z 軸）**。至此，從「語言指令」到「未來視覺模擬」，再落實為「可執行的 3D 軌跡」，完整展示了 Physical AI 的核心閉環。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/16-policy-trajectory-plot.avif" alt="61 幀右轉策略的 3D 與俯視軌跡圖，顯示向前約 28 公尺、側向約 8 公尺的平滑轉彎圓弧" width="1280" height="557" loading="lazy" />
  <figcaption><b>FIG 26</b> — 61 幀右轉軌跡視覺化：在 3D 與俯視圖中呈現一條平滑右轉弧線（約 X 方向 28 公尺、Z 方向 8 公尺）。</figcaption>
</figure>

---

## 結語（21:07）：約 30 美元的課程體驗評估

晚上 **21:07**，課程介面顯示完成狀態：**Self-paced、100% Completed、02:00**。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/17-course-completed.avif" alt="NVIDIA DLI 結業畫面截圖，顯示課程已達 100% Completed 狀態，類型為 Self-paced，官方時長 02:00" width="592" height="472" loading="lazy" />
  <figcaption><b>FIG 27</b> — 完食認證！從 19:40 到 21:07，87 分鐘拿下 **100% Completed**（官方預估 02:00）。</figcaption>
</figure>

整體而言，這約 **30 美元** 的價值並不在於深奧的理論推導，而在於提供了一個**免除環境建置與硬體門檻、直通 2× H100 NVL 實戰環境**的學習入口，讓工程師能在兩小時內親手走完 Cosmos 3 的推理、生成與動作建模流程。

- **適合對象**：希望快速建立 World Model / Physical AI 宏觀脈絡的工程師、架構師或技術主管；或計畫導入官方 Cosmos 3 最新推論／生成／動作流水線的團隊。
- **可先免費自學的情況**：若目標是從頭訓練模型或僅需概念入門，NVIDIA 已將論文、程式碼、模型權重與**五大領域的合成資料集**完整開源。直接查閱下方整理之 15 條官方參考資源，亦能建立紮實的技術基礎。

---

## 完整官方參考資源（全 15 條）

課程教材背後對應的核心研究、開源套件、API 文件、模型與合成資料集整理如下，便於後續延伸研究：

### 核心研究與架構指南

1. [Cosmos 3 Research Page](https://research.nvidia.com/labs/cosmos-lab/cosmos3/) — NVIDIA Cosmos 3 官方研究主頁
2. [Cosmos 3 GitHub Repository](https://github.com/nvidia/cosmos) — Cosmos 3 官方開源程式碼倉庫
3. [Cosmos 3 Collection on Hugging Face](https://huggingface.co/collections/nvidia/cosmos3) — Hugging Face 上的 Cosmos 3 模型與資源總集合
4. [Prompt Upsampling Guide](https://github.com/NVIDIA/cosmos-framework/blob/main/docs/prompt_upsampling.md) — 如何擴寫高品質生成提示詞的官方指南
5. [Cosmos 3 Technical Report (PDF)](https://research.nvidia.com/labs/cosmos-lab/cosmos3/technical-report.pdf) — Cosmos 3 完整技術報告
6. [Omni-model Glossary](https://www.nvidia.com/en-us/glossary/omni-model/) — 官方名詞解釋：什麼是全能模型（Omni-model）
7. [Mixture-of-Transformers (MoT) Glossary](https://www.nvidia.com/en-us/glossary/mixture-of-transformers/) — 官方名詞解釋：變形金剛混合架構（MoT）

### 部署、API 與動作策略模型

8. [Running Cosmos 3 with Hugging Face Diffusers](https://huggingface.co/docs/diffusers/main/en/api/pipelines/cosmos3) — 透過 Hugging Face Diffusers 管線執行 Cosmos 3
9. [Cosmos 3 Reasoner NIM API](https://docs.nvidia.com/nim/vision-language-models/1.7.0/examples/cosmos-reason3/api.html) — Cosmos 3 推理模型 NIM API 文件
10. [Cosmos3-Nano-Policy-DROID Model](https://huggingface.co/nvidia/Cosmos3-Nano-Policy-DROID) — 針對機器人操作訓練的 Cosmos 3 Nano 動作策略模型

### 五大領域合成資料集（Physical AI Synthetic Datasets）

11. [Embodied Robot Scenes Dataset](https://huggingface.co/datasets/nvidia/PhysicalAI-WorldModel-Synthetic-Embodied-Robot-Scenes) — 具身機器人場景合成資料集
12. [Physical Interaction Scenes Dataset](https://huggingface.co/datasets/nvidia/PhysicalAI-WorldModel-Synthetic-Physical-Interaction-Scenes) — 物理互動場景合成資料集
13. [Digital Human Scenes Dataset](https://huggingface.co/datasets/nvidia/PhysicalAI-WorldModel-Synthetic-Digital-Human-Scenes) — 數位人類場景合成資料集
14. [Autonomous Driving Scenarios Dataset](https://huggingface.co/datasets/nvidia/PhysicalAI-WorldModel-Synthetic-Autonomous-Driving-Scenarios) — 自動駕駛情境合成資料集
15. [Warehouse Operations Scenes Dataset](https://huggingface.co/datasets/nvidia/PhysicalAI-WorldModel-Synthetic-Warehouse-Operations-Scenes) — 倉儲作業場景合成資料集

<p class="mfig-source-note"><strong>原始資料與授權說明：</strong>本文所有實測截圖取自本人於 2026 年 12 月 20 日實際修習之 NVIDIA DLI 課程 <strong>From Perception to Prediction - Developing Physical AI with Cosmos 3</strong>，8 張架構與技術投影片摘錄自官方 GTC Berlin 2026 課程簡報（<code>S-OV-57-V1_GTCB26-Cosmos-DLI.pdf</code>）。文中引用之所有技術文件、模型與資料集皆為 NVIDIA 官方公開來源：<a href="https://research.nvidia.com/labs/cosmos-lab/cosmos3/">Cosmos 3 Research Page</a>、<a href="https://github.com/nvidia/cosmos">Cosmos 3 GitHub Repository</a>、<a href="https://huggingface.co/collections/nvidia/cosmos3">Cosmos 3 Collection on Hugging Face</a>、<a href="https://github.com/NVIDIA/cosmos-framework/blob/main/docs/prompt_upsampling.md">Prompt Upsampling Guide</a>、<a href="https://research.nvidia.com/labs/cosmos-lab/cosmos3/technical-report.pdf">Cosmos 3 Technical Report (PDF)</a>、<a href="https://www.nvidia.com/en-us/glossary/omni-model/">Omni-model Glossary</a>、<a href="https://www.nvidia.com/en-us/glossary/mixture-of-transformers/">Mixture-of-Transformers (MoT) Glossary</a>、<a href="https://huggingface.co/docs/diffusers/main/en/api/pipelines/cosmos3">Running Cosmos 3 with Hugging Face Diffusers</a>、<a href="https://docs.nvidia.com/nim/vision-language-models/1.7.0/examples/cosmos-reason3/api.html">Cosmos 3 Reasoner NIM API</a>、<a href="https://huggingface.co/nvidia/Cosmos3-Nano-Policy-DROID">Cosmos3-Nano-Policy-DROID Model</a>、<a href="https://huggingface.co/datasets/nvidia/PhysicalAI-WorldModel-Synthetic-Embodied-Robot-Scenes">Embodied Robot Scenes Dataset</a>、<a href="https://huggingface.co/datasets/nvidia/PhysicalAI-WorldModel-Synthetic-Physical-Interaction-Scenes">Physical Interaction Scenes Dataset</a>、<a href="https://huggingface.co/datasets/nvidia/PhysicalAI-WorldModel-Synthetic-Digital-Human-Scenes">Digital Human Scenes Dataset</a>、<a href="https://huggingface.co/datasets/nvidia/PhysicalAI-WorldModel-Synthetic-Autonomous-Driving-Scenarios">Autonomous Driving Scenarios Dataset</a>、<a href="https://huggingface.co/datasets/nvidia/PhysicalAI-WorldModel-Synthetic-Warehouse-Operations-Scenes">Warehouse Operations Scenes Dataset</a>。</p>
