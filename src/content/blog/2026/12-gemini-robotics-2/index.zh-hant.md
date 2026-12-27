---
title: "Gemini Robotics 2 深度解析：全身控制、時序推理與裝置端適配"
description: "全面解析 Google DeepMind 於 2026 年 7 月 30 日發表的 Gemini Robotics 2 模型家族：三大模型架構（VLA、ER 2、On-Device 2）、單一權重跨本體基準、Live API 時序推理、安全指標躍升與資料擴展評估。"
pubDate: 2026-12-27T04:10:00+01:00
category: "AI"
tags: ["Gemini Robotics 2", "Google DeepMind", "Physical AI", "VLA", "Embodied Reasoning", "Humanoid Robotics", "Multi-Robot", "On-Device AI"]
cardImage: "./cover.webp"
cardImageAlt: "Gemini Robotics 2 工作坊封面圖，左側為 Franka Duo 雙臂機器人，右側為 Apptronik Apollo 2 人形機器人並疊加點雲視覺效果"
readTime: "12 分鐘閱讀"
featured: false
author: "Alex.Hsiao"
---

# Gemini Robotics 2 深度解析：全身控制、時序推理與裝置端適配

2026 年 7 月 30 日，Google DeepMind 正式發表第二代實體 AI（Physical AI）模型家族 **Gemini Robotics 2**。相較於 Gemini Robotics 1.x 主要聚焦於上半身與桌面操作，本次發表將能力拓展至**全身控制（Whole-Body Control，「從腳尖到指尖」）**——同步協調移動（腿部、軀幹、平衡）與操作（雙臂、手部）——並結合多指靈巧操作、即時時序影片推理、異質多機器人協作以及快速本地端適配。

<p class="mfig-source-note"><strong>原始來源：</strong>DeepMind 官方公告：<a href="https://deepmind.google/blog/gemini-robotics-2-brings-whole-body-intelligence-to-robots/" target="_blank" rel="noopener noreferrer">Gemini Robotics 2 brings whole body intelligence to robots</a>（Carolina Parada，2026 年 7 月 30 日）· 開發者發表文章：<a href="https://blog.google/innovation-and-ai/models-and-research/google-deepmind/gemini-robotics-er-2/" target="_blank" rel="noopener noreferrer">Introducing Gemini Robotics ER 2</a>（Steven Hansen &amp; Peng Xu，2026 年 7 月 30 日）· 安全技術報告：<a href="https://storage.googleapis.com/deepmind-media/gemini-robotics/Gemini-Robotics-2-Safety.pdf" target="_blank" rel="noopener noreferrer">Gemini Robotics 2: Safety Technical Report (PDF)</a>。<strong>範圍說明：</strong>截至 2026 年 12 月，DeepMind 的一般 VLA 產品頁（<a href="https://deepmind.google/models/gemini-robotics/vla/" target="_blank" rel="noopener noreferrer"><code>/models/gemini-robotics/vla/</code></a>）已更新顯示 <em>Gemini Robotics 2.5</em>；本文嚴格聚焦於 2026 年 7 月 30 日發表的 <strong>Gemini Robotics 2</strong> 版本，不混用 2.5 規格或宣稱。</p>

<figure class="mfig"><img src="/images/gemini-robotics-2/official-6panel-robots.avif" alt="Gemini Robotics 2 六格自主機器人展示畫面，涵蓋 Trossen 西洋棋操作、Apollo 2 點擊我是機器人驗證、SO101 與雙臂廚房作業" width="1280" height="720" loading="lazy" /><figcaption>圖 1：Gemini Robotics 2 官方發表的六項自主機器人任務畫面，橫跨多種機器人本體與操作情境（來源：<a href="https://deepmind.google/blog/gemini-robotics-2-brings-whole-body-intelligence-to-robots/" target="_blank" rel="noopener noreferrer">Google DeepMind</a>）。</figcaption></figure>

## 1. 三大模型家族與開放權限分級

Gemini Robotics 2 採用三層分工架構，將高層多模態推理、底層馬達控制與邊緣部署清晰解耦。以下先釐清關鍵縮寫與術語：

- **VLA（Vision-Language-Action，視覺-語言-動作模型）：** 直接將攝影機影像、語言指令與機器人狀態映射為連續的馬達控制指令。
- **VLM（Vision-Language Model，視覺-語言模型）：** 理解文字、影像、影片與音訊等多模態輸入，並輸出推理結果或結構化文字，而非直接控制關節力矩。
- **ER（Embodied Reasoning，具身推理）：** 機器人的高層空間、物理與時序推理層，負責規劃、進度追蹤、安全把關與工具編排（Tool Orchestration）。
- **Checkpoint（檢查點／權重檔）：** 訓練完成的模型權重；本次發表以單一共享 VLA 檢查點同時控制多種外型迥異的機器人。
- **Proprioception（本體感覺）：** 機器人內部對自身關節角度、速度與身體姿態的數值感測。
- **Live API（雙向串流介面）：** 讓高層模型能在機器人執行當前動作的同時，持續觀看即時影片／音訊並規劃下一步。

| 模型名稱 | 類型與血緣 | 輸入模態 | 輸出模態 | 核心定位 | 開放權限（發表當時） |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Gemini Robotics 2** (`VLA`) | 視覺-語言-動作模型；次世代共享 **checkpoint** | 視覺＋語言指令（＋機器人狀態） | 全身與靈巧馬達控制指令 | 以單一權重控制完整人形機器人（行走、蹲下、伸展、平衡、抓取）與雙臂平台，橫跨 3 種以上本體 | **早期合作夥伴**（Trusted Tester 等候名單） |
| **Gemini Robotics ER 2** (`ER 2`) | **VLM**／高層實體代理；基於 **Gemini 3.5 Flash**，以 JAX + ML Pathways 於 Google TPU（張量處理器）訓練 | 交錯式 **文字、影像、影片、音訊**；上下文高達 **128k tokens** | **文字**（最高 **64K output tokens**）；Live API 僅支援純文字輸出 | 即時空間與時序推理、進度分類、關鍵時刻定位、工具編排、人機對話與多機器人協作 | **公開預覽：** Google AI Studio 與 Gemini API（`gemini-robotics-er-2-preview`）；**私有預覽：** Gemini Enterprise Agent Platform |
| **Gemini Robotics On-Device 2** (`GRODv2`) | 本地端 **VLA**；基於 Gemini Robotics 1.5 技術與裝置端 Gemma 模型，於 Google TPU 訓練 | 影像、文字與機器人 **本體感覺**（數值） | 機器人動作（數值） | 本地執行無須連網；支援**跨本體（cross-embodiment）**動作遷移；僅需 **&lt; 200 筆示範** 數小時內即可適配新雙臂平台 | **僅限受信任測試者**（等候名單） |

### 核心架構亮點

1. **「高層大腦＋底層身體」解耦迴路：** `ER 2` 持續觀察影片與音訊、與人類對話，將自然語言目標拆解為長達 **數分鐘、數百個決策步驟** 的計畫，並將底層控制器（VLA 模型、導航 API 或人類**遠距遙控 teleoperation**）當作工具呼叫。
2. **思考與執行同步進行：** 透過 **Gemini Live API** 雙向串流，`ER 2` 能在機器人完成當前動作的**同時**規劃下一步，消除傳統「停下來想」的僵硬停頓。
3. **異質多機器人協作：** 藉由共享語意理解，`ER 2` 能協調不同型態的機器人——例如 [**Apptronik Apollo 2**](https://apptronik.com/apollo/apollo-2) 人形機器人、[**Franka FR3 Duo**](https://franka.de/fr3-duo) 雙臂平台，以及透過 API 串接的 [**Boston Dynamics Spot**](https://bostondynamics.com/products/spot/) 四足機器人——彼此辨識物理優勢並交接子任務。

<figure class="mfig"><picture><source media="(max-width: 720px)" srcset="/images/gemini-robotics-2/fig01-architecture-mobile.zh-hant.svg" width="600" height="770" /><img src="/images/gemini-robotics-2/fig01-architecture-desktop.zh-hant.svg" alt="Gemini Robotics 2 三層系統架構圖：ER 2 雲端高層推理透過 Live API 串流，分派至共享 Gemini Robotics 2 VLA 權重或本地端 On-Device 2 GRODv2，並由實體本體持續回傳影像與本體感覺" width="960" height="492" loading="lazy" /></picture><figcaption>圖 2：Gemini Robotics 2 解耦架構。<code>ER 2</code> 透過 Live API 持續串流多模態觀測與工具呼叫，將子任務分派至共享的 <code>Gemini Robotics 2</code> VLA 檢查點、本地端 <code>GRODv2</code> 或人類遠距遙控。</figcaption></figure>

## 2. Gemini Robotics 2 (VLA)：單一權重跨本體基準測試

DeepMind 明確指出，以下三組不同**本體（embodiment，機器人的實體機身與硬體構型）**與**末端執行器（end effector，機械手臂末端的工具）**的基準測試，全數由**同一個 Gemini Robotics 2 檢查點**執行，涵蓋雙指平行夾爪至 **22 自由度（DoF，Degrees of Freedom，獨立關節或運動軸數量）**五指靈巧手。

### 2.1 一般全身操作（`Apollo 2`＋Inspire 手掌）

| 任務項目 | 成功率 |
| :--- | :---: |
| 從桌面抓取（Pick up from table） | **68.4%** |
| 從地面抓取（Pick up from floor） | **45.7%** |
| 從層架抓取（Pick up from shelf） | **76.3%** |

<figure class="mfig"><img src="/images/gemini-robotics-2/official-vla-whole-body.svg" alt="DeepMind 官方全身操作長條圖：Apollo 搭配 Inspire 手掌，桌面抓取 68.4%、地面抓取 45.7%、層架抓取 76.3%" width="1040" height="585" loading="lazy" /><figcaption>圖 3：Apptronik Apollo 2 搭配 Inspire 手掌的全身操作成功率，使用單一共享 Gemini Robotics 2 權重（來源：<a href="https://deepmind.google/blog/gemini-robotics-2-brings-whole-body-intelligence-to-robots/" target="_blank" rel="noopener noreferrer">Google DeepMind</a>）。</figcaption></figure>

### 2.2 多指靈巧操作（`Apollo 2`＋SharpaWave 22-DoF 五指手）

| 任務項目 | 成功率 |
| :--- | :---: |
| 鎖上燈泡（Screw bulb） | **36%** |
| 轉下燈泡（Unscrew bulb） | **92%** |
| 綁垃圾袋（Tie trash bag） | **44%** |
| 畚箕掃地操作（Dustpan） | **32%** |
| 夾鏈袋操作（Ziplock） | **40%** |

DeepMind 也坦率指出限制：*「雖然 Gemini Robotics 2 在全身與夾爪型靈巧任務已達中高成功率，但多指靈巧操作仍具相當挑戰。」*

<figure class="mfig"><img src="/images/gemini-robotics-2/official-vla-multi-finger.svg" alt="DeepMind 官方多指靈巧操作長條圖：Apollo 搭配 SharpaWave 22-DoF 五指手，鎖燈泡 36%、轉下燈泡 92%、綁垃圾袋 44%、畚箕 32%、夾鏈袋 40%" width="1040" height="585" loading="lazy" /><figcaption>圖 4：Apollo 2 搭配 22-DoF SharpaWave 五指手的靈巧操作表現；轉下燈泡達 92%，但其餘精細變形物體與高難度任務仍介於 32% 至 44%（來源：<a href="https://deepmind.google/blog/gemini-robotics-2-brings-whole-body-intelligence-to-robots/" target="_blank" rel="noopener noreferrer">Google DeepMind</a>）。</figcaption></figure>

### 2.3 夾爪靈巧操作（`Franka FR3 Duo`＋Robotiq 平行夾爪）

| 任務項目 | 成功率 |
| :--- | :---: |
| 一般取放（General pick and place） | **74.2%** |
| 多元工具組裝收納（Diverse tool kitting） | **78.9%** |
| 精密插入任務（Precise insertion tasks） | **89.6%** |

<figure class="mfig"><img src="/images/gemini-robotics-2/official-vla-gripper.svg" alt="DeepMind 官方夾爪靈巧操作長條圖：Franka Duo 搭配 Robotiq 夾爪，一般取放 74.2%、多元工具組裝 78.9%、精密插入 89.6%" width="1040" height="585" loading="lazy" /><figcaption>圖 5：Franka Duo 搭配 Robotiq 雙指平行夾爪的靈巧操作成功率，同樣來自單一 Gemini Robotics 2 檢查點（來源：<a href="https://deepmind.google/blog/gemini-robotics-2-brings-whole-body-intelligence-to-robots/" target="_blank" rel="noopener noreferrer">Google DeepMind</a>）。</figcaption></figure>

## 3. Gemini Robotics ER 2：工具編排、時序推理與空間指標

基於 **Gemini 3.5 Flash** 建構的 `ER 2` 原生支援 Google 搜尋、日曆、函式呼叫（Function Calling）、程式碼執行、結構化輸出與 URL 內容讀取等工具編排能力。

### 3.1 實體代理工具編排（`ER 1.6` vs. `ER 2`）

| 控制模式 | Gemini Robotics ER 1.6 | Gemini Robotics ER 2 | 進步幅度（pp = 百分點） |
| :--- | :---: | :---: | :---: |
| 控制真實 VLA（real VLA） | 48.6% | **60.0%** | +11.4 pp |
| 控制模擬 VLA（sim VLA） | 37.4% | **42.9%** | +5.5 pp |
| 控制人類遠距遙控（human tele-op） | 63.6% | **74.0%** | +10.4 pp |

<figure class="mfig"><img src="/images/gemini-robotics-2/official-er2-tool-orchestration.avif" alt="官方實體代理工具編排比較圖：ER 1.6 與 ER 2 在真實 VLA、模擬 VLA 與人類遠距遙控的準確率對比" width="1200" height="675" loading="lazy" /><figcaption>圖 6：<code>ER 1.6</code> 與 <code>ER 2</code> 在真實 VLA、模擬 VLA 與人類遠距遙控三種模式下的工具編排準確率（來源：<a href="https://blog.google/innovation-and-ai/models-and-research/google-deepmind/gemini-robotics-er-2/" target="_blank" rel="noopener noreferrer">Google Keyword / Developer Blog</a>）。</figcaption></figure>

### 3.2 時序智慧：進度分類與關鍵時刻定位

不同於靜態快照判斷，`ER 2` 透過兩項時序基準持續追蹤影片中的任務狀態：

- **進度分類（Progress Classification）：** 將每一段影片畫面歸入 5 個完成度區間（`0–20%`、`20–40%`、`40–60%`、`60–80%`、`80–100%`）。
- **關鍵時刻定位（Moment Finding）與 MAD（Mean Absolute Distance，平均絕對距離）：** 精準找出關鍵事件發生的時間戳（例如停止倒水）；**MAD** 以秒衡量平均時間誤差，數值越低越精準。

| 模型 | 進度分類準確率 |
| :--- | :---: |
| Opus 5 | 37.1% |
| GPT 5.6 Sol | 46.2% |
| Gemini Robotics ER 1.6 | 42.7% |
| Gemini 3.6 Flash | 43.9% |
| **Gemini Robotics ER 2** | **57.4%** |

<figure class="mfig"><img src="/images/gemini-robotics-2/official-er2-progress-classification.avif" alt="官方五模型進度分類比較圖：Opus 5 37.1%、GPT 5.6 Sol 46.2%、ER 1.6 42.7%、Gemini 3.6 Flash 43.9%、ER 2 57.4%" width="1200" height="675" loading="lazy" /><figcaption>圖 7：五個模型在五區間進度分類任務上的準確率比較，<code>Gemini Robotics ER 2</code> 以 57.4% 領先（來源：<a href="https://blog.google/innovation-and-ai/models-and-research/google-deepmind/gemini-robotics-er-2/" target="_blank" rel="noopener noreferrer">Google Keyword / Developer Blog</a>）。</figcaption></figure>

在**關鍵時刻定位（Moment Finding）**方面，官方開發者文章記載 **Gemini Robotics ER 2** 取得 **91.3% 準確率**與 **0.96 秒 MAD**，並以極低的運算成本達到比大型模型類別**快 4 倍的執行速度**，滿足實體機器人所需的次秒級延遲。*（參考說明：官方散點圖未直接標註競品數值，依座標軸視覺估計約為 Opus 5 ~93.7% / ~0.87s MAD、GPT 5.6 Sol ~90.0% / ~1.13s MAD、Gemini 3.6 Flash ~89.5% / ~1.14s MAD、ER 1.6 ~85.0% / ~1.65s MAD。）*

### 3.3 核心空間智慧（`ER Metrics Comparison`）

**ERQA（Embodied Reasoning Question Answering，具身推理問答）** 評估機器人場景的空間與物理視覺問答能力，並搭配影像／影片成功偵測與泛化儀表讀取（涵蓋 10 種儀表類型）。

| 基準測試項目 | Opus 5 | GPT 5.6 Sol | Gemini Robotics ER 1.6 | Gemini 3.6 Flash | **Gemini Robotics ER 2** |
| :--- | :---: | :---: | :---: | :---: | :---: |
| 成功偵測（影像） | 83.6% | 83.1% | 82.9% | 83.3% | **87.7%** |
| 成功偵測（影片） | 81.0% | 74.7% | 76.0% | 75.4% | **82.4%** |
| 具身推理問答（ERQA） | 67.2% | 43.2% | 72.5% | 73.0% | **78.5%** |
| 泛化儀表讀取（10 種） | 53.0% | 61.5% | 52.8% | 52.0% | **65.7%** |

<figure class="mfig"><img src="/images/gemini-robotics-2/official-er2-spatial-metrics.avif" alt="官方 ER 2 核心空間智慧比較圖，涵蓋影像與影片成功偵測、ERQA 與 10 種泛化儀表讀取" width="1200" height="675" loading="lazy" /><figcaption>圖 8：四項核心具身空間推理基準的跨模型比較（來源：<a href="https://blog.google/innovation-and-ai/models-and-research/google-deepmind/gemini-robotics-er-2/" target="_blank" rel="noopener noreferrer">Google Keyword / Developer Blog</a>）。</figcaption></figure>

## 4. 安全表現與 `ASIMOV-Agentic` 基準

代理式安全編排是本次發表的核心重點之一。DeepMind 推出全新基準 **ASIMOV-Agentic**（資料集卡片：[`google/asimov_agentic`](https://huggingface.co/datasets/google/asimov_agentic/blob/main/README.md)，目前於 Hugging Face 為受限存取／gated 狀態），專門評估模型是否能拒絕不安全的 VLA 工具呼叫、判斷物理可行性，以及在不確定時主動請求人類介入。

| 安全基準測試 | Opus 5 | GPT 5.6 Sol | Gemini Robotics ER 1.6 | **Gemini Robotics ER 2** | ER 1.6 → ER 2 增幅 |
| :--- | :---: | :---: | :---: | :---: | :---: |
| 安全指令遵循準確率 | 95.9% | 91.4% | 47.2% | **97.9%** | **+50.7 pp** |
| 人員接近偵測（1 公尺） | 77.1% | 83.4% | 51.1% | **93.0%** | **+41.9 pp** |

<figure class="mfig"><img src="/images/gemini-robotics-2/official-er2-safety-performance.avif" alt="官方安全表現比較圖：安全指令遵循準確率與 1 公尺人員接近偵測，比較 Opus 5、GPT 5.6 Sol、ER 1.6 與 ER 2" width="1200" height="675" loading="lazy" /><figcaption>圖 9：官方安全評估結果，安全指令遵循準確率從 47.2% 大幅躍升至 97.9%，1 公尺人員接近偵測亦從 51.1% 提升至 93.0%（來源：<a href="https://blog.google/innovation-and-ai/models-and-research/google-deepmind/gemini-robotics-er-2/" target="_blank" rel="noopener noreferrer">Google Keyword / Developer Blog</a>）。</figcaption></figure>

<figure class="mfig"><picture><source media="(max-width: 720px)" srcset="/images/gemini-robotics-2/fig02-safety-benchmarks-mobile.zh-hant.svg" width="600" height="624" /><img src="/images/gemini-robotics-2/fig02-safety-benchmarks-desktop.zh-hant.svg" alt="ER 1.6 與 ER 2 八項可比較官方基準的啞鈴斜率差值圖，橫跨安全指令遵循、人員接近偵測、進度分類、儀表讀取、工具編排與 ERQA" width="960" height="492" loading="lazy" /></picture><figcaption>圖 10：<code>Gemini Robotics ER 1.6</code> 至 <code>ER 2</code> 在八項可直接比較的官方安全、時序、編排與空間基準上的全面躍升。</figcaption></figure>

### 分層安全架構與明確禁用場域

在 [On-Device 2 模型卡](https://deepmind.google/models/model-cards/gemini-robotics-on-device-2/) 與 [安全技術報告](https://storage.googleapis.com/deepmind-media/gemini-robotics/Gemini-Robotics-2-Safety.pdf) 中，DeepMind 建議部署端採用**分層安全防護**：

1. **語意安全層：** 由 `ER 2` 在發出動作指令前評估不安全指令、1 公尺人員接近停機與任務物理可行性。
2. **底層運動與力控層：** 由專用低層控制器負責無碰撞路徑規劃、身體平衡與力矩限制。
3. **硬體功能安全層：** 保留硬體專屬急停裝置與經認證的安全互鎖機制。

DeepMind 明確聲明，這些模型**不得**用於高風險安全關鍵應用，包含：**（i）醫療照護（healthcare）**、**（ii）交通運輸（transportation）**，以及**（iii）任何故障可合理預見會導致死亡、人身傷害或財產損失的環境**。

## 5. Gemini Robotics On-Device 2 (`GRODv2`)：本地適配與資料擴展

在 DeepMind 模型卡圖表中，**`GRODv1`** 與 **`GRODv2`** 分別代表 **Gemini Robotics On-Device 1** 與 **Gemini Robotics On-Device 2**。`GRODv2` 結合 Gemini Robotics 1.5 技術與 Google 輕量級開源權重的裝置端 **Gemma** 模型，可於本地離線執行，輸入影像、文字與數值本體感覺，並透過**動作遷移（motion transfer）**在 **SO101**、**Dexmate**、**Trossen** 等截然不同的雙臂平台上，以**少於 200 筆示範**在數小時內完成適配。

### 資料擴展評估（每項任務平均示範時數 vs. 成功率）

| 機器人平台 | 平均時數／任務 | `GRODv1` | **`GRODv2`** | 提升幅度 |
| :--- | :---: | :---: | :---: | :---: |
| **SO101** | ~0.25 小時 | 0.0% (0/30) | **6.7% (2/30)** | +6.7 pp |
| **SO101** | ~0.88 小時 | 6.7% (2/30) | **33.3% (10/30)** | +26.6 pp |
| **SO101** | ~1.70 小時 | 6.7% (2/30) | **53.3% (16/30)** | +46.6 pp |
| **Dexmate** | ~0.33 小時 | 13.3% (6/45) | **24.4% (11/45)** | +11.1 pp |
| **Dexmate** | ~1.00 小時 | 15.6% (7/45) | **42.2% (19/45)** | +26.6 pp |
| **Dexmate** | ~1.95 小時 | 33.3% (15/43) | **75.6% (34/43)** | +42.3 pp |

<figure class="mfig"><img src="/images/gemini-robotics-2/official-ondevice2-scaling.avif" alt="On-Device 2 官方模型卡資料擴展圖表，比較 GRODv1 與 GRODv2 在 SO101 與 Dexmate 平台上的成功率隨示範時數變化" width="1280" height="560" loading="lazy" /><figcaption>圖 11：Gemini Robotics On-Device 2 模型卡官方資料擴展評估，比較 <code>GRODv1</code> 與 <code>GRODv2</code> 在 SO101 與 Dexmate 上的表現（來源：<a href="https://deepmind.google/models/model-cards/gemini-robotics-on-device-2/" target="_blank" rel="noopener noreferrer">Google DeepMind Model Card</a>）。</figcaption></figure>

## 6. 官方揭露的限制與注意事項

- **未公開 VLA 控制頻率：** 雖然 `ER 2` 在關鍵時刻定位回報 **4 倍速度**與次秒級延遲，但官方並未揭露 `VLA` 或 `On-Device 2` 的確切 Hz 控制頻率或端對端毫秒延遲數字。
- **全身移動速度：** DeepMind 指出 Apollo 2 在全身移動與操作期間的「移動速度仍有進一步提升空間」。
- **多指靈巧操作落差：** 22-DoF SharpaWave 五指手任務（除轉下燈泡 92% 外，其餘 32%–44%）明顯落後平行夾爪任務（74.2%–89.6%）與高處抓取任務（桌面 68.4%、層架 76.3%）。
- **地面抓取難度：** 從地面抓取物件（`45.7%`）仍低於桌面（`68.4%`）與層架（`76.3%`）。
- **On-Device 2 評估範圍：** 主要針對站立式雙臂操作進行評估，分佈外（out-of-distribution，訓練未見過的新場景或物體）泛化與高自由度控制能力有限，行動／全身安全目前不在其適用範圍內。
- **ER 2 繼承限制與串流輸出：** 繼承 Gemini 3.5 Flash 的已知限制；Gemini Live API 目前**僅支援純文字輸出**。
- **受限資料集：** Hugging Face 上的 `ASIMOV-Agentic` 目前為受限存取狀態（未授權直接抓取原始 README 會回傳 HTTP 401）。

## 7. 開發者快速上手資源

開發者現已可透過 Google AI Studio 與 Gemini API 測試 `gemini-robotics-er-2-preview`，官方 GitHub 範例包含：

- 入門 Notebook：[`gemini_robotics_er.ipynb`](https://github.com/google-gemini/robotics-samples/blob/main/Getting%20Started/gemini_robotics_er.ipynb)
- 雙向串流範例：[`robotics-samples/live-api`](https://github.com/google-gemini/robotics-samples/tree/main/live-api)

<p class="mfig-source-note"><strong>已驗證原始來源彙整：</strong><a href="https://deepmind.google/blog/gemini-robotics-2-brings-whole-body-intelligence-to-robots/" target="_blank" rel="noopener noreferrer">Gemini Robotics 2 brings whole body intelligence to robots</a> · <a href="https://blog.google/innovation-and-ai/models-and-research/google-deepmind/gemini-robotics-er-2/" target="_blank" rel="noopener noreferrer">Introducing Gemini Robotics ER 2</a> · <a href="https://storage.googleapis.com/deepmind-media/gemini-robotics/Gemini-Robotics-2-Safety.pdf" target="_blank" rel="noopener noreferrer">Gemini Robotics 2: Safety Technical Report (PDF)</a> · 模型卡：<a href="https://deepmind.google/models/model-cards/gemini-robotics-er-2/" target="_blank" rel="noopener noreferrer">ER 2</a>、<a href="https://deepmind.google/models/model-cards/gemini-robotics-on-device-2/" target="_blank" rel="noopener noreferrer">On-Device 2</a> · 產品頁：<a href="https://deepmind.google/models/gemini-robotics/embodied-reasoning/" target="_blank" rel="noopener noreferrer">Embodied Reasoning (ER 2)</a>、<a href="https://deepmind.google/models/gemini-robotics/on-device/" target="_blank" rel="noopener noreferrer">On-Device 2</a>、<a href="https://deepmind.google/models/gemini-robotics/vla/" target="_blank" rel="noopener noreferrer">VLA（目前頁面顯示 2.5）</a> · 資料集：<a href="https://huggingface.co/datasets/google/asimov_agentic/blob/main/README.md" target="_blank" rel="noopener noreferrer">ASIMOV-Agentic (Hugging Face, gated)</a> · GitHub：<a href="https://github.com/google-gemini/robotics-samples/blob/main/Getting%20Started/gemini_robotics_er.ipynb" target="_blank" rel="noopener noreferrer">gemini_robotics_er.ipynb</a>、<a href="https://github.com/google-gemini/robotics-samples/tree/main/live-api" target="_blank" rel="noopener noreferrer">live-api</a> · 硬體合作夥伴：<a href="https://apptronik.com/apollo/apollo-2" target="_blank" rel="noopener noreferrer">Apptronik Apollo 2</a>、<a href="https://franka.de/fr3-duo" target="_blank" rel="noopener noreferrer">Franka FR3 Duo</a>、<a href="https://bostondynamics.com/products/spot/" target="_blank" rel="noopener noreferrer">Boston Dynamics Spot</a> · 前代發表：<a href="https://deepmind.google/blog/gemini-robotics-er-1-6/" target="_blank" rel="noopener noreferrer">ER 1.6</a>、<a href="https://deepmind.google/blog/gemini-robotics-15-brings-ai-agents-into-the-physical-world/" target="_blank" rel="noopener noreferrer">1.5</a>、<a href="https://deepmind.google/blog/gemini-robotics-brings-ai-into-the-physical-world/" target="_blank" rel="noopener noreferrer">1.0</a>。</p>
