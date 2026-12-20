---
title: "花 $950 上完 NVIDIA Cosmos 3 世界模型課：2× H100 NVL 實戰體驗與超好懂入門筆記"
description: "從結帳、漫長等待 Azure 機器啟動，到在 2 張 H100 NVL 上跑完 3 份 Notebook：以最白話的比喻、17 張實測截圖與 8 張 GTC Berlin 官方架構投影片，帶你一次搞懂 NVIDIA Cosmos 3 的世界推理、世界生成與動作建模（含全 15 條官方參考連結）。"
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

老實說，按下 **$950 美元** 結帳鍵的那一秒，我的心還是稍微抖了一下。

一堂官方預估只要 **2 小時** 的自學課程，要價將近台幣三萬元？它到底是貴在課程內容，還是貴在背後幫你開的那兩張怪物級顯卡？帶著「既然都刷下去了，那就一定要挖回本」的心情，我在 **2026 年 12 月 20 日晚上 19:40** 點開了 NVIDIA Deep Learning Institute（DLI）的 **From Perception to Prediction - Developing Physical AI with Cosmos 3**，一路實測到 **21:07**，總共 **87 分鐘** 把三份 Notebook 全部跑完、拿到 **100% Completed**。

結果呢？比我想像中好懂太多，也**好玩太多**了。以前看到論文裡寫什麼 Physical AI、World Model、Omni-model、Mixture-of-Transformers，總覺得那是另一個星球的黑魔法；實際動手跑過一次、再對照官方 32 頁 GTC Berlin 課程簡報（`S-OV-57-V1_GTCB26-Cosmos-DLI.pdf`）後才恍然大悟：**原來世界模型沒有想像中那麼遙不可及，只要用對比喻，它其實超直覺！**

<p class="mfig-source-note"><strong>課程與核心官方來源：</strong>本文實測對象為 NVIDIA DLI 課程 <strong>From Perception to Prediction - Developing Physical AI with Cosmos 3</strong>（搭配 GTC Berlin 2026 官方 32 頁簡報教材 <code>S-OV-57-V1_GTCB26-Cosmos-DLI.pdf</code>），對應技術與模型可參閱官方頁面 <a href="https://research.nvidia.com/labs/cosmos-lab/cosmos3/">Cosmos 3 Research Page</a>、技術報告 <a href="https://research.nvidia.com/labs/cosmos-lab/cosmos3/technical-report.pdf">Cosmos 3 Technical Report (PDF)</a>、開源倉庫 <a href="https://github.com/nvidia/cosmos">NVIDIA/Cosmos GitHub Repository</a> 與 Hugging Face 模型集合 <a href="https://huggingface.co/collections/nvidia/cosmos3">Cosmos 3 Collection on Hugging Face</a>。文末整理了完整的 15 條官方參考連結。</p>

---

## 先用 30 秒搞懂：到底什麼是「世界模型」？

在進到實驗室之前，我們先用最生活化的方式，把這堂課最常出現的四個專有名詞翻譯成人話：

- **Physical AI（實體 AI）**：以前我們熟悉的 ChatGPT 之類的 AI，活在文字與螢幕裡；而 **實體 AI** 是要走進真實世界、有「身體」的 AI——例如工廠裡的雙臂機器人、你家掃地機，或是馬路上的自駕車。它必須懂重力、懂摩擦力、懂「東西撞在一起會怎樣」。
- **World Model（世界模型）**：你可以把它想成 AI 腦子裡的「**物理直覺與排練場**」。人類端一杯裝滿水的馬克杯時，不用拿計算機算流體力學，大腦自然會預判「傾斜太多會灑出來」。世界模型就是幫機器人與自駕車長出這套直覺。
- **Omni-model（全能模型）**：不是只會一種才藝的專才，而是把「看懂畫面、思考推理、生成影片、預測動作」全都整合在**同一個大腦**裡的通才模型（官方術語說明見 [Omni-model Glossary](https://www.nvidia.com/en-us/glossary/omni-model/)）。
- **Mixture-of-Transformers（MoT，變形金剛混合架構）**：你可以想像它是一間公司裡的「聯合辦公室」——不同專長的部門（負責文字推理的、負責生成影像的、負責算動作的）共用資訊、彼此溝通，但在計算時各自走自己最適合的路線，不會彼此拖累（詳見 [Mixture-of-Transformers (MoT) Glossary](https://www.nvidia.com/en-us/glossary/mixture-of-transformers/)）。

這堂課的核心主角 **Cosmos 3**，就是把上述能力打包成 **三個超好懂的工作**：

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/fig01-cosmos3-three-pillars.zh-hant.svg" alt="Cosmos 3 三大核心能力架構圖：同一個 Omni-model 同時負責 01 世界推理、02 世界生成與 03 動作建模" width="1200" height="540" loading="lazy" />
  <figcaption><b>FIG 01</b> — Cosmos 3 入門心智模型：同一個全能模型（Omni-model）同時扮演「眼睛與大腦（世界推理）」、「夢境模擬器（世界生成）」與「手腳指揮官（動作建模）」。</figcaption>
</figure>

1. **世界推理（World Reasoning）**：看懂影片裡發生什麼事、預判下一步、做任務規劃、懂物理常識，甚至像偵測器一樣把物件框出來。
2. **世界生成（World Generation）**：像 AI 的「想像力與排練室」，用文字、一張起始圖片，或甚至只有黑白線稿的邊緣影片，生出符合真實物理邏輯的模擬影片。
3. **動作建模（Action Modeling）**：把「想做什麼」真正翻譯成機器或車輛看得懂的**數字動作向量**與 **3D 運動軌跡**。

整晚的課程實際進度長這樣，官方寫 2 小時，我扣掉前面等機器開機發呆的時間，從頭到尾 **87 分鐘** 全部完食：

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/fig02-course-timeline-journey.zh-hant.svg" alt="87 分鐘課程實測時間軸：從 19:40 Azure 實驗室載入到 21:07 完成全部三份 Notebook 取得 100% 進度" width="1200" height="420" loading="lazy" />
  <figcaption><b>FIG 02</b> — 2026 年 12 月 20 日實測時間軸（19:40–21:07，共 87 分鐘）。官方預估時數為 02:00，包含等待 Azure GPU 環境啟動與三份 Notebook 全程跑完。</figcaption>
</figure>

---

## Cosmos 3 完整科普：從原理、模型家族到部署框架

在正式掀開 Notebook 之前，我覺得把 GTC Berlin 官方簡報裡的 **4 張核心觀念投影片** 先看懂，後面實測時你會有一種「喔！！原來剛才那行程式是因為這樣！」的通透感。

### 1. 開源全家桶：Edge 4B、Nano 16B、Super 64B（以及為什麼課堂裡又寫 8B / 32B？）

Cosmos 3 不是只丟一個模型權重出來，而是直接開源整條 **World Model 開發堆疊**，包含三大塊：

- **三種尺寸的基礎模型**：**Edge（4B）** 主打邊緣裝置即時部署、**Nano（16B）** 主打單卡開發與微調、**Super（64B）** 主打雲端最高品質的推理與生成。
- **開源資料工廠（Open-source Data Factory）**：教你怎麼清洗、標註與合成高品質物理世界資料。
- **開源訓練框架（Open-source Training Framework）**：從微調、蒸餾到推論部署一條龍包好。

> **小補充（避免跟後面截圖搞混！）：** 如果你很細心，待會兒在 Notebook 1 的歡迎頁會看到它寫 **Nano（8B）** 與 **Super（32B）**。這不是筆誤——**16B / 64B 是完整的 Omni-model（左右雙塔全能模型）總參數量**，而 **8B / 32B 指的是裡面只負責「世界推理」的單一 VLM 推理塔**！這樣記就完全不會打架了。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/slide-05-cosmos-stack.avif" alt="GTC Berlin 2026 官方投影片：Opening The Cosmos Stack To World Model Builders，展示 Edge 4B、Nano 16B、Super 64B 三級基礎模型、開源資料工廠與開源訓練框架" width="1280" height="720" loading="lazy" />
  <figcaption><b>FIG 03</b> — GTC Berlin 2026 官方投影片：Cosmos 3 開源技術堆疊（Edge 4B / Nano 16B / Super 64B），搭配開源資料工廠與訓練框架。</figcaption>
</figure>

### 2. 一張圖看懂雙塔大腦：Mixture-of-Transformers（MoT）怎麼分工？

為什麼以前的模型要嘛只會聊天、要嘛只會生圖？因為兩者的工作方式根本不一樣！Cosmos 3 很聰明地用 **MoT 雙塔架構** 把兩派高手放在同一個屋簷下合作：

- **左塔 — Autoregressive（自迴歸，因果注意力 Causal Self-Attention）**：運作方式就像我們熟悉的 GPT。它讀取**視覺＋文字**，然後像打字機一樣**一個字、一個字往後吐出文字**，專門負責「理解畫面、思考推理、任務規劃」。
- **右塔 — Diffusion（擴散生成，全注意力 Full Attention）**：運作方式像畫家從一整片霧氣中慢慢雕琢出清晰畫面。它同時讀取並生成**視覺＋音訊＋動作（Vision + Audio + Action）**，一次把整段影片和動作序列一起雕出來。
- **中間橋樑 — Shared Multimodal Attention（共享多模態注意力）**：讓左塔的「大腦理解」和右塔的「畫面與動作想像」可以隨時交換情報，這就是它既懂物理常識、又能生出合理影片與軌跡的秘密武器！

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/slide-06-omnimodel-architecture.avif" alt="GTC Berlin 2026 官方投影片：Cosmos 3 omni-model Architecture，左側為自迴歸推理塔，右側為擴散生成塔，透過 Shared Multimodal Attention 共享多模態注意力" width="1280" height="720" loading="lazy" />
  <figcaption><b>FIG 04</b> — Cosmos 3 全能模型架構（MoT）：左塔負責 Autoregressive 文字推理，右塔負責 Diffusion 影片／音訊／動作聯合生成，中間靠 Shared Multimodal Attention 互通有無。</figcaption>
</figure>

### 3. 新版 Cosmos Framework：從訓練、加速到量產的三部曲

如果你打算把模型搬進自家產品，官方新版 **Cosmos Framework** 把整個生命週期整理成清爽的三個階段，而且不只支援 Cosmos 3，連 **Alpamayo、GR00T、Qwen、Pi 0.5** 也都在支援名單裡：

1. **Train & adapt（訓練與微調）**：支援 LoRA、SFT（監督微調）、RL（強化學習）與 AutoML。
2. **Optimize model performance（模型效能最佳化）**：透過蒸餾（Distillation）與量化（Quantization），最高可達 **25× 加速**。
3. **Optimize inference at scale（大規模推論最佳化）**：無縫對接 Hugging Face Diffusers、vLLM、vLLM-Omni、SGLang 以及官方的 Cosmos NIM。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/slide-08-cosmos-framework.avif" alt="GTC Berlin 2026 官方投影片：New Cosmos Framework 三階段開發流程，涵蓋訓練微調、蒸餾量化加速最高 25 倍與多種大規模推論引擎整合" width="1280" height="720" loading="lazy" />
  <figcaption><b>FIG 05</b> — 新版 Cosmos Framework：涵蓋 Train & adapt、Distillation/Quantization（最高 25× 加速）與大規模推論整合，同時支援 Cosmos 3、Alpamayo、GR00T、Qwen 與 Pi 0.5。</figcaption>
</figure>

### 4. 為什麼官方推薦用 Cosmos NIM？一張 RTX 5090 也能塞得下！

你可能會想：「這模型動輒幾十 B，我家機器一定跑不動吧？」這就是 **Cosmos NIM** 派上用場的地方。透過最佳化推論核心、量化與 **CPU Offloading（把暫時用不到的權重先放系統記憶體，要算時再搬上顯卡）**：

- 推論速度比開源版 vLLM BF16 最高快 **2×**。
- **Nano 版本只要 31 GiB 顯存**——也就是說，**單張 32GB 的 RTX 5090** 就有機會在本機跑起來！
- **Super 版本也只需要 38 GiB 顯存**——單張 **80GB H100** 就能輕鬆吃下。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/slide-11-why-cosmos-nims.avif" alt="GTC Berlin 2026 官方投影片：Why use Cosmos NIMs，顯示最高較 OSS vLLM BF16 快 2 倍，且 Nano 僅需 31 GiB 可於單張 32GB RTX 5090 執行、Super 僅需 38 GiB" width="1280" height="720" loading="lazy" />
  <figcaption><b>FIG 06</b> — 為什麼要用 Cosmos NIM？最高比開源 vLLM BF16 快 2×，搭配卸載與量化後 Nano 僅需 31 GiB（單張 32GB RTX 5090）、Super 僅需 38 GiB（單張 80GB H100）。</figcaption>
</figure>

---

## 序章（19:40）：付完錢的第一件事——盯著 LOADING 發呆

科普暖身完畢，回到實戰現場！點進課程後，左側選單非常清爽，一眼就能看完全部路線：**Introduction**、**World Reasoning**、**World Generation**、**Action Modeling**，最後是 **Feedback**。

但真正的考驗立刻登場：畫面頂端掛著一條醒目的 **Azure 環境啟動中（LOADING）** 橫幅。老實說，開兩張 H100 級別的雲端機器跟大尺寸模型本來就需要時間，當下只能一邊泡茶、一邊默默祈禱「拜託快好，我的時鐘在走啊」。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/01-azure-lab-loading.avif" alt="NVIDIA DLI 課程介面截圖，左側顯示五大章節選單，畫面頂部顯示 Azure 實驗室環境 LOADING 橫幅" width="1280" height="565" loading="lazy" />
  <figcaption><b>FIG 07</b> — 課程入口與 Azure 雲端實驗室載入畫面（19:40）。左側清楚列出三大主軸：World Reasoning、World Generation 與 Action Modeling。</figcaption>
</figure>

等環境終於就緒、JupyterLab 打開的那一刻，心情真的跟打開新遊戲一樣興奮。資料夾裡整整齊齊躺著三份主戰場 Notebook 和一個小工具：

- `01_world_reasoning.ipynb`（世界推理）
- `02_world_generation.ipynb`（世界生成）
- `03_action_generation.ipynb`（動作建模）
- `nim_client.py`（幫我們呼叫背後 **NIM** 推論服務的小幫手；NIM 全名是 NVIDIA Inference Microservice，白話文就是「官方幫你打包好、插電就能問問題的 AI 伺服器」，不用自己折騰環境相依性）

歡迎頁也直接點明推理塔的兩種體型差異：**Nano（8B）** 單張顯卡就能跑，適合輕量部署；**Super（32B）** 則需要更多算力，換取更強的推理品質（再次提醒：這是推理塔大小，完整 Omni-model 則對應 16B / 64B）。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/02-jupyter-welcome.avif" alt="JupyterLab 實驗室首頁截圖，列出三份核心 Notebook 檔案與 nim_client.py，並說明 Nano 8B 與 Super 32B 模型定位" width="1280" height="632" loading="lazy" />
  <figcaption><b>FIG 08</b> — JupyterLab 環境就緒！全部課程就靠這三份 Notebook 搭配 `nim_client.py` 呼叫後端推論服務。</figcaption>
</figure>

---

## 第一站：`01_world_reasoning.ipynb` — 幫 AI 裝上「懂物理的眼睛」

第一份 Notebook 最讓人有感的地方在於：**你不需要先學一堆數學公式，第一段程式跑下去，AI 就直接開口描述影片裡發生什麼事了！**

### 0. 先抄官方小抄：Reasoner 提問與取樣參數怎麼調？

在開跑前，GTC 簡報裡這張 **Prompting Guide** 非常值得收藏——它直接告訴你「要模型直接回答」跟「要模型先 `<think>` 再回答」的最佳參數組合，以及影片預設抽幀頻率是 **4 FPS**、2D 座標採用 **`0–1000` 正規化座標（原點在左上角）**：

| 參數 | Direct answer（直接回答） | With reasoning（先思考再答） | 白話文提醒 |
|---|---|---|---|
| `temperature` | `0.7` | `0.6` | 推理模式稍微冷靜一點，減少亂發揮 |
| `top_p` | `0.8` | `0.95` | 推理模式保留較寬的思路候選範圍 |
| `presence_penalty` | `1.5` | `0.0` | 直接回答避免重複講廢話；推理模式設 `0.0` 方便反覆引用關鍵線索 |
| `top_k` | `20` | `20` | 兩者相同 |
| `repetition_penalty` | `1.0` | `1.0` | 兩者皆不額外懲罰重複 |

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/slide-15-reasoner-prompting-guide.avif" alt="GTC Berlin 2026 官方投影片：Cosmos 3 Reasoner Prompting Guide，列出直接回答與思考鏈推理的官方取樣參數建議、4 FPS 與 0 到 1000 正規化座標規範" width="1280" height="720" loading="lazy" />
  <figcaption><b>FIG 09</b> — 官方小抄：Cosmos 3 Reasoner 提問指南，涵蓋直接回答 vs 推理模式的最佳取樣參數、4 FPS 抽幀與 0–1000 左上角原點座標格式。</figcaption>
</figure>

### 1. 讓 AI 看懂 6 秒的雙臂裝箱影片

我們餵給模型一段 6 秒鐘的雙臂機器人裝箱影片，用 `run_inference` 請它用 `fps=4`（每秒抽 4 張畫面來看）詳細描述整個過程：

```python
run_inference("Describe the video in detail.", videos=[input_media], fps=4, max_tokens=4096)
```

很快地，畫面就吐出了非常紮實的第一段文字輸出，清楚交代兩隻機械手臂各自的動作與場景變化。這就像是給機器人做「視力與口語表達測驗」，它不是亂猜，而是真的沿著時間軸把動作交代清楚。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/03-video-description.avif" alt="Notebook 截圖：執行 run_inference 詳細描述 6 秒雙臂機器人裝箱影片的輸出結果" width="1280" height="739" loading="lazy" />
  <figcaption><b>FIG 10</b> — 第一筆文字輸出！呼叫 `run_inference` 以每秒 4 幀（`fps=4`）分析 6 秒雙臂裝箱影片，`max_tokens=4096`。</figcaption>
</figure>

### 2. 它不只「看到」，還會在 `<think>` 裡「自言自語」

更有趣的是預測「下一步會發生什麼」。當我們問它接下來的動作時，Cosmos 3 會先打開一段 `<think>...</think>` 思考鏈（你可以把它想成 AI 的草稿紙，把推理步驟攤開來寫），一步步分析 **Robot Arm 2** 正在把白色盒子放進紙箱裡，最後才給出精簡的結論。

這種「先寫草稿再作答」的能力在實體世界特別重要——你總不希望工廠裡的手臂還沒想清楚「紙箱裡還有沒有空間」就硬塞進去吧。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/04-next-action-reasoning.avif" alt="Notebook 截圖：模型在 think 標籤內進行思考鏈推理，預測第二隻機械手臂將白色盒子放進紙箱的下一步動作" width="1192" height="760" loading="lazy" />
  <figcaption><b>FIG 11</b> — 下一步動作推理：透過 `<think>...</think>` 思考鏈，模型先拆解眼前線索，再判斷 Robot Arm 2 會把白色盒子放進紙箱。</figcaption>
</figure>

### 3. 機器人任務規劃：把「把花插進紅瓶子」拆成 4 步驟

來到 `2b. Robot planning`，我們丟給它一個很日常的指令：**把花放進紅色瓶子裡**。這對人類來說根本不用想，但對機器人來說，「現在手上有什麼」、「要先抓誰」、「對準哪裡」、「何時鬆手」通通得排好順序。模型很快把它拆解成清楚的 **4 步子任務計畫**——這就是未來家用機器人聽懂你一句「幫我收一下桌子」的底層邏輯。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/05-robot-planning.avif" alt="Notebook 截圖：2b Robot planning 章節將把花放入紅色瓶子的目標拆解成 4 個具體子任務步驟" width="1262" height="710" loading="lazy" />
  <figcaption><b>FIG 12</b> — `2b. Robot planning`：給一句高層目標（把花插進紅瓶子），模型自動幫你排好 4 步執行的子任務清單。</figcaption>
</figure>

### 4. 物理常識測驗：流理台撐得住烤麵包機嗎？

這一題我看了會心一笑。Notebook 問模型：*「Can the countertop support the weight of the toaster?」*（這張流理台撐得住烤麵包機的重量嗎？）

人類會翻白眼說「廢話，當然撐得住啊」，但模型是認真的物理老師——它在推理過程中分析檯面可能是**石英石（quartz）、美耐板（laminate）或人造石（Corian）**等材質，並估算一台烤麵包機大約重 **2–5 磅（約 1–2.3 公斤）**，確認結構完全足以承載。這正是實體 AI 最缺、也最值錢的「常識防火牆」。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/06-physical-commonsense.avif" alt="Notebook 截圖：模型推論流理台材質如石英石與美耐板，並估算烤麵包機約 2 到 5 磅以回答承重問題" width="1280" height="838" loading="lazy" />
  <figcaption><b>FIG 13</b> — 物理常識題：流理台撐得住烤麵包機嗎？模型會自己推敲材質（quartz / laminate / Corian）與重量區間（2–5 lbs / 1–2.3 kg）。</figcaption>
</figure>

### 5. 像 YOLO 一樣精準框出物件：`bbox_2d` 與多物件描述

很多人以為視覺語言模型（VLM）只會「看圖說故事」，但其實它也能像傳統的 **YOLO** 物件偵測模型一樣，把你點名的東西精準框出來！只不過它用的是自然語言＋JSON 座標格式（`bbox_2d`，也就是剛才官方小抄提到的 `0–1000` 正規化二維矩形框座標）。

在 `"cameras"` 的測試中，模型直接回傳兩組座標 `[857, 340, 932, 470]` 與 `[30, 301, 161, 437]`，畫回圖片上剛好就是兩個清晰的紅框：

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/07-object-detection-bbox.avif" alt="Notebook 截圖：模型輸出 cameras 物件的 JSON bbox_2d 座標並在畫面上繪製兩個紅色偵測框" width="752" height="857" loading="lazy" />
  <figcaption><b>FIG 14</b> — 像 YOLO 一樣做物件偵測！模型以 JSON `bbox_2d` 回傳 `[857, 340, 932, 470]` 與 `[30, 301, 161, 437]`，畫出兩台 `"cameras"` 的紅框。</figcaption>
</figure>

再往下一格，它還把這招升級成**多物件同時定位＋個別描述**：一次框出 **4 個主體**（兩隻機械手、一個紅色物體、一位人員），並分別給每個框寫一段專屬 JSON 描述。對後續要做抓取或避障的機器人系統來說，這種「既知道在哪裡、又知道它是誰在做什麼」的結構化輸出非常香。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/08-multi-object-caption.avif" alt="Notebook 截圖：畫面同時標示 4 個主體偵測框並輸出個別 JSON 描述，包含兩隻機械手、紅色物體與人員" width="1155" height="782" loading="lazy" />
  <figcaption><b>FIG 15</b> — 4 主體接地偵測與個別描述：同時鎖定兩隻機械手、紅色物件與人員，並為每個目標產出獨立 JSON 說明。</figcaption>
</figure>

---

## 中場偷窺：我到底花 $950 租到了什麼猛獸？

跑到第二份 Notebook 開始生成影片時，我忍不住開了一個終端機偷跑 `nvtop` 看一眼硬體規格。不看還好，一看直接懂了為什麼學費是 $950——**實驗室背後直接掛了兩張 NVIDIA H100 NVL！**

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

如果你平常在家用一張 16GB 或 24GB 顯卡，光把模型載進記憶體就會直接 OOM 爆給你看。把這種等級的雙卡算力折算下來，這堂課「把所有難搞的硬體與環境打包好、讓你專心體驗 Physical AI 怎麼玩」的定位其實非常清楚。

---

## 第二站：`02_world_generation.ipynb` — AI 腦中的「物理排練室」

理解世界之後，接下來是把世界**生成出來**。這不是為了拍短影音，而是讓工程師在**真實世界還沒花錢、還沒撞車**之前，先在虛擬世界裡製造出各種極端情境（例如：你不可能真的開車去等山崩只為了收集訓練資料吧？）。

在 Cosmos 3 裡，你甚至可以先搭配 [Prompt Upsampling Guide](https://github.com/NVIDIA/cosmos-framework/blob/main/docs/prompt_upsampling.md) 把簡短指令自動擴寫成細節滿滿的描述，再交給三種生成模式：

### 1. 文字生影片（T2V）：叫機器人在廚房擦盤子

```python
run_video(t2v_request, "t2v_robot_kitchen.mp4")
```

第一支生成的是 **1280×720、16:9、7 秒、24fps** 的機器人廚房擦盤子影片（`t2v_robot_kitchen.mp4`）。最讓人驚艷的不是畫質漂亮而已，而是光影、材質反射與手臂動作的連貫性——它真的遵守「物理感」，不會擦一擦盤子突然融化變形。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/10-t2v-robot-kitchen.avif" alt="Notebook 截圖：執行 run_video 產生 1280x720 24fps 長度 7 秒的機器人廚房擦盤子文字生影片結果" width="1227" height="847" loading="lazy" />
  <figcaption><b>FIG 17</b> — 文字生影片（T2V）：`run_video(t2v_request, "t2v_robot_kitchen.mp4")`，輸出 1280×720、16:9、7 秒、24fps 的機器人擦盤子模擬畫面。</figcaption>
</figure>

### 2. 圖生影片（I2V）：安全模擬「海岸公路山崩」

第二支我覺得超有感！給模型一張海岸公路行駛的起始圖，讓它往後「腦補」一場 **7 秒的邊坡山崩模擬**（`i2v_car_driving.mp4`）。

這就是自駕車公司夢寐以求的功能：**用極低成本生成危險邊緣案例（Edge Cases）**。真實世界一年遇到不到一次的落石山崩，你可以在模型裡一次生成上百種不同角度、天氣與落石速度的版本，讓自駕車系統反覆練習怎麼閃避。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/11-i2v-cliff-landslide.avif" alt="Notebook 截圖：以海岸公路照片為起點進行圖生影片 I2V，模擬 7 秒邊坡山崩落石的危險情境" width="1077" height="860" loading="lazy" />
  <figcaption><b>FIG 18</b> — 圖生影片（I2V）：`run_video(i2v_request, "i2v_car_driving.mp4")`，從單張海岸公路照片往後推演出 7 秒山崩模擬，不用真的冒險去拍災難片。</figcaption>
</figure>

### 3. 邊緣線稿轉影片（Edge-to-Video）：用 Cosmos Transfer 縮短 Sim2Real 落差

在看實驗室最後這段影片轉換之前，官方投影片剛好解釋了它背後的整個 **Cosmos 3 World Augmentation（世界擴增）管線**——核心目的就是消滅機器人界最頭痛的 **Sim2Real 落差**（模擬器裡的畫面太假，訓練完搬到現實世界就不會動）。

**Cosmos Transfer** 可以同時吃進四種控制條件（白話文就是「四張不同的描圖紙」）：

- **`seg`（語意分割）**：透過 GroundingDINO + SAM2，把每個物體塗成不同色塊。
- **`depth`（深度圖）**：透過 DepthAnything v2，標示誰離鏡頭近、誰離鏡頭遠。
- **`vis`（模糊可見度）**：透過 Blur 處理保留大區塊光影與構圖。
- **`edge`（邊緣線稿）**：透過 **Canny Edge** 萃取出黑白輪廓骨架。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/slide-23-world-augmentation-pipeline.avif" alt="GTC Berlin 2026 官方投影片：Cosmos 3 World Augmentation 管線，展示如何使用 seg、depth、vis 與 Canny edge 四種控制條件搭配 Cosmos Transfer 縮短 Sim2Real 落差" width="1280" height="720" loading="lazy" />
  <figcaption><b>FIG 19</b> — Cosmos 3 世界擴增管線：透過 GroundingDINO+SAM2（seg）、DepthAnything v2（depth）、Blur（vis）與 Canny Edge（edge）四種控制訊號，把模擬畫面轉成逼真的真實世界素材。</figcaption>
</figure>

回到 Notebook 實測，我們正是拿 **`edge`（Canny 邊緣線稿）** 來玩：

```python
run_video(transfer_request, "transfer_edge.mp4", timeout=3600)
```

只見原本像漫畫素描一樣的 4 秒邊緣線稿影片，搖身一變成為寫實攝影棚裡的人像行走影片！注意這裡連 `timeout=3600` 都設出來了，可見高控制度的影片轉換算力需求有多紮實。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/12-edge-to-video-transfer.avif" alt="Notebook 截圖：將 4 秒黑白 Canny 邊緣線稿影片轉換為寫實攝影棚人物行走影片的對照結果" width="950" height="897" loading="lazy" />
  <figcaption><b>FIG 20</b> — 邊緣轉影片（Edge-to-Video）：`run_video(transfer_request, "transfer_edge.mp4", timeout=3600)`，精準照著 4 秒線稿輪廓「長出」逼真的攝影棚行走影片。</figcaption>
</figure>

### 4. 加映科普：為什麼影片生成能快 25 倍？Step Distillation（50 步 → 4 步）

剛剛看到 `timeout=3600` 你可能會嚇到：「那真實產品開發要等這麼久怎麼辦？」官方在 GTC 簡報裡亮出了殺手鐧：**Step Distillation（步數蒸餾）**！

標準影片擴散模型（Diffusion）通常要從一團雜訊裡慢慢雕琢 **50 步（50 denoising steps）**，就像畫家來回修 50 次草稿，當然慢。而官方蒸餾出來的 **`Cosmos 3 Super-Text2Image-4Step`** 與 **`Super-Image2Video-4Step`**，把這 50 步直接壓縮成 **只需要 4 步**，速度最高暴衝 **25 倍**——這才是未來能大規模批次生成模擬資料的關鍵！

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/slide-24-step-distillation-25x.avif" alt="GTC Berlin 2026 官方投影片：Step Distillation 步數蒸餾技術，將 50 步去噪壓縮至 4 步，達成最高 25 倍速度提升" width="1280" height="720" loading="lazy" />
  <figcaption><b>FIG 21</b> — 步數蒸餾（Step Distillation）：把標準擴散生成 50 步壓縮成 4 步，推出 `Super-Text2Image-4Step` 與 `Super-Image2Video-4Step`，最高加速 25×。</figcaption>
</figure>

---

## 第三站：`03_action_generation.ipynb` — 從「看畫面」跨入「動起來」

前面兩份 Notebook 都還在「看」跟「想像」，而第三份 Notebook 才是整堂課最硬核、也最讓人拍案叫絕的一站：**我們要讓世界模型直接輸出機器人與自駕車能吃的「動作數據」！**

### 0. 全篇最大「原來如此」時刻：為什麼不同機器人都能用同一套數字表示？

剛打開第三份 Notebook 時，很多人看到自駕車的動作輸出形狀是 **`[60, 9]`**，都會滿頭問號：「**那個神秘的 `9` 到底是哪 9 個數字？**」

GTC 簡報這張 **Unified Action Representation（統一動作表示法）** 投影片，直接解開所有人的疑惑！Cosmos 3 把不同「身體」的運動拆成四種像樂高一樣的標準積木：

- **`9D` = Ego Pose（本體姿態）**：相機或自駕車整體往哪裡移動、怎麼旋轉。
- **`9D` = Effector Pose（末端執行器姿態）**：機器人手腕／夾爪在空間中的位置與角度。
- **`15D` = Grasp State（靈巧手抓取狀態）**：類似人手的多指關節彎曲狀態。
- **`1D` = Grasp State（簡單夾爪狀態）**：雙指夾爪單純的「開／合」。

拼起來就超直覺了：

| 載具 / 機器人形態（Embodiment） | 動作向量組合 | 總維度 |
|---|---|---|
| **相機運動（Camera Motion）** | Ego Pose `9D` | `9D` |
| **自動駕駛車輛（Autonomous Vehicle）** | Ego Pose `9D` | **`9D`**（就是下面實測的 `[60, 9]`！） |
| **單臂機器人（Single-Arm）** | Effector `9D` + Gripper `1D` | `10D` |
| **雙臂機器人（Dual-Arm）** | (`9D` + `1D`) × 2 | `20D` |
| **人形 / 第一人稱（Humanoid / Egocentric）** | Ego `9D` + 左手(`9D`+`15D`) + 右手(`9D`+`15D`) | `57D` |

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/slide-27-unified-action-representation.avif" alt="GTC Berlin 2026 官方投影片：Unified Action Representation Across Embodiments，展示如何以 9D Ego Pose、9D Effector Pose、15D 靈巧手與 1D 夾爪積木統一表示相機、自駕車、單臂、雙臂與人形機器人動作" width="1280" height="720" loading="lazy" />
  <figcaption><b>FIG 22</b> — 跨載具統一動作表示法：用 9D Ego Pose、9D Effector Pose、15D 多指抓取與 1D 夾爪開合四種積木，統一涵蓋相機、自駕車（9D）、單臂、雙臂與人形機器人。</figcaption>
</figure>

### 1. 逆向動力學（Inverse Dynamics）：看影片反推「方向盤怎麼轉」

搞懂 `9D` 就是自駕車的本體姿態之後，下面一切就秒懂了！什麼叫 **逆向動力學（Inverse Dynamics）**？聽起來很嚇人，其實白話文超簡單：**給你「前一張畫面」跟「後一張畫面」，反推中間到底做了什麼動作**——就像你看著朋友往前開走，不用裝儀表板也能猜出他剛才踩了油門、方向盤往哪邊微調。

執行 `run_action(inverse_request, "av_inverse_0")` 後，模型針對 `domain: 1`（自駕場景）吐出了一個形狀為 **`[60, 9]`** 的動作陣列並存成 `av_inverse_0.json`：

- **`60`**：一次預測未來 **60 個時間步** 的連續動作（稱為 `action_chunk_size`，也就是「一次規劃一小段動作序列」，而不是走一步算一步）。
- **`9`**：每個時間步就是剛才學到的 **9D Ego Pose**，用來完整描述車輛本體的移動與轉向變化。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/13-inverse-dynamics-action.avif" alt="Notebook 截圖：執行 run_action 進行逆向動力學推論，輸出 shape 為 60 乘 9 的動作資料並存成 av_inverse_0.json" width="1052" height="881" loading="lazy" />
  <figcaption><b>FIG 23</b> — 逆向動力學（Inverse Dynamics）：`run_action(inverse_request, "av_inverse_0")`，從影片反推出 `[60, 9]` 動作張量並輸出 `av_inverse_0.json`（`domain: 1`）。</figcaption>
</figure>

光看數字沒感覺？別擔心，Notebook 接著用 `visualize_pose` 把這 `(60, 9)` 的動作轉換成 **`(61, 4, 4)` 的相機姿態矩陣**（白話文：包含起始點在內的 61 個時間點、每個時間點在 3D 空間中的「位置＋面向角度」），直接畫出 **3D 軌跡圖與鳥瞰圖**。你可以清楚看到一條大約 **前進 6.7 公尺** 的平滑彎道曲線！

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/14-inverse-trajectory-plot.avif" alt="visualize_pose 視覺化截圖：將 60 乘 9 動作轉換為 61 乘 4 乘 4 姿態矩陣，繪製出前進約 6.7 公尺的 3D 與俯視軌跡曲線" width="1280" height="572" loading="lazy" />
  <figcaption><b>FIG 24</b> — `visualize_pose(inverse_poses, ...)`：把 `(60, 9)` 動作還原成 `(61, 4, 4)` 空間姿態矩陣，在 3D 與鳥瞰圖上畫出約 6.7 公尺的前進曲線。</figcaption>
</figure>

### 2. 語言條件動作策略（Action Policy）：一句「右轉」直接開出預測影片＋軌跡

最後一個壓軸實驗，是把**人類語言**直接連到**車輛動作與未來畫面**。我們給模型一個簡單的指令：要求執行「右轉」，並搭配以下核心參數（完全就是標準實戰參數組合）：

| 參數名稱 | 實測設定值 | 白話文解釋 |
|---|---|---|
| `action_chunk_size` | `60` | 一次生成 60 個連續動作時間步 |
| `raw_action_dim` | `9` | 每個時間步的原始動作維度（自駕車 Ego Pose 9D） |
| `action_space` | `"joint_pos"` | 動作空間表示法（關節/姿態位置） |
| `image_size` | `"480"` | 模型輸入/生成畫面的解析度規格 |
| `action_fps` | `10.0` | 每秒對應 10 個動作時間步（60 步 = 6 秒） |
| `num_inference_steps` | `30` | 生成擴散/流匹配（Flow Matching）去噪微調步數 |
| `guidance_scale` | `1.0` | 條件引導強度（1.0 代表不額外放大引導） |
| `flow_shift` | `10.0` | 流匹配時間排程偏移，影響生成過程從大方向到細節的分配 |
| `seed` | `0` | 隨機種子，方便重現相同結果 |

跑完之後，模型直接吐出一段預測的右轉行車影片 `av_policy_right.mp4`！你真的看著車子照著語言指令順順往右拐過去。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/15-policy-rollout-video.avif" alt="Notebook 截圖：語言條件動作策略參數設定與生成出來的 av_policy_right.mp4 右轉預測影片" width="787" height="897" loading="lazy" />
  <figcaption><b>FIG 25</b> — 語言條件右轉策略（Action Policy）：搭配 `action_chunk_size: 60`、`action_fps: 10.0`、`num_inference_steps: 30`、`flow_shift: 10.0` 等參數，直接產出 `av_policy_right.mp4`。</figcaption>
</figure>

把它的 61 幀空間姿態畫出來更是震撼——一條超乾淨的右轉大圓弧，往前延伸約 **28 公尺（X 軸）**、往側邊轉了約 **8 公尺（Z 軸）**，3D 視角與俯視圖一目了然。從「一句話」到「未來畫面」，再到「精準可執行的 3D 軌跡」，整個 Physical AI 的閉環就在你眼前接起來了。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/16-policy-trajectory-plot.avif" alt="61 幀右轉策略的 3D 與俯視軌跡圖，顯示向前約 28 公尺、側向約 8 公尺的平滑轉彎圓弧" width="1280" height="557" loading="lazy" />
  <figcaption><b>FIG 26</b> — 61 幀右轉軌跡視覺化：在 3D 與俯視圖中呈現一條平滑右轉弧線（約 X 方向 28 公尺、Z 方向 8 公尺）。</figcaption>
</figure>

---

## 結業啦（21:07）：花 $950 到底值不值得？

晚上 **21:07**，系統跳出那個令人舒爽的畫面：**Self-paced、100% Completed、02:00**。

<figure class="fig">
  <img src="/images/nvidia-cosmos3-course/17-course-completed.avif" alt="NVIDIA DLI 結業畫面截圖，顯示課程已達 100% Completed 狀態，類型為 Self-paced，官方時長 02:00" width="592" height="472" loading="lazy" />
  <figcaption><b>FIG 27</b> — 完食認證！從 19:40 到 21:07，87 分鐘拿下 **100% Completed**（官方預估 02:00）。</figcaption>
</figure>

如果用一句話總結我這 $950 的真實心得：**它不是賣你一套高不可攀的理論課，而是花錢幫你買一張「零折騰直通 2× H100 NVL 的頭等艙體驗券」，讓你在兩小時內親手摸透 Physical AI 的全貌。**

- **很適合誰買**：想快速建立 World Model / Physical AI 宏觀直覺的工程師、架構師或技術管理者；公司有教育訓練預算、想直接跑通官方 Cosmos 3 最新推論 / 生成 / 動作流水線的人。
- **可以先緩緩的人**：如果你想自己從零訓練模型，或是預算有限只想免費入門——其實完全沒關係！NVIDIA 已經把論文、程式碼、模型權重與**五大領域的合成資料集**都開源出來了。你可以先讀完下面這份完整的 15 條官方資源清單，一樣能收穫滿滿！

---

## 完整官方參考資源（全 15 條）

課程教材背後對應的核心研究、開源套件、API 文件、模型與合成資料集，我全部整理在這裡方便大家延伸挖掘：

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
