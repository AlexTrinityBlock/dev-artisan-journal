---
title: "OpenAI Skydive 與 GPT-6.1 Terra 解析：26 倍速桌面操控、連續視音訊串流與雙層安全監控架構"
description: "OpenAI 在 macOS 26+ 推出由 GPT-6.1 Terra 驅動的 Skydive，以連續桌面視訊與音訊 Token 串流取代傳統截圖迴圈，實現 17 倍至 26 倍動作響應提速、OSWorld 2.1 任務耗時縮減至約 2 分鐘，並導入雙層同步安全監控。"
pubDate: 2026-12-17T01:10:00+08:00
category: "AI"
tags: ["OpenAI", "Skydive", "GPT-6.1 Terra", "Computer Use", "AI Agents", "AI 安全", "macOS"]
keywords: ["OpenAI Skydive", "GPT-6.1 Terra", "ChatGPT Skydive macOS", "連續視訊串流", "音訊 Token 串流", "截圖迴圈瓶頸", "OSWorld 2.1 基準測試", "雙層安全防護", "推理監控器", "第一層探針", "Preparedness Framework", "ExploitBench", "模型安全對等性", "Codex 環境", "Pro 500 Fastest", "macOS 26"]
featured: false
author: "Alex.Hsiao"
readTime: "11 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "OpenAI Skydive 與 GPT-6.1 Terra 驅動 macOS 即時電腦操控的技術封面圖"
---

# OpenAI Skydive 與 GPT-6.1 Terra 解析：26 倍速桌面操控、連續視音訊串流與雙層安全監控架構

<figure class="mfig">
  <img src="/images/gpt-skydive/fig01-skydive-filmstrip.avif" alt="OpenAI 官方架構對比圖，上方為傳統 Computer Use 逐格請求截圖、等待上傳、執行單一動作並再次截圖的迴圈，下方為 Skydive 連續即時視訊、即時音訊與重疊執行的模型動作串流" width="1400" height="843" loading="eager" />
  <figcaption>圖 1 — OpenAI 官方於 <em>Meet Skydive</em> 發布的架構對比：傳統回合制截圖輪詢 vs. Skydive 的連續即時視訊與音訊 Token 串流。來源：<a href="https://openai.com/index/meet-skydive/" target="_blank" rel="noopener noreferrer">Meet Skydive: Use your computer at the speed of thought</a>。</figcaption>
</figure>

2026 年 12 月 14 日，OpenAI 正式推出整合於 **macOS（`macOS 26+`）** ChatGPT 桌面應用程式中的即時 **Computer Use（電腦操控）**介面——**Skydive**，底層由 **GPT-6.1 Terra** 驅動（Windows 版本預計於後續推出）。過去的桌面 AI 代理必須不斷「暫停 → 擷取靜態截圖 → 等待視覺編碼 → 執行單次點擊 → 再次截圖」；Skydive 則將**連續即時桌面視訊串流**與**直接音訊 Token 串流**同步送入模型。相較既有 ChatGPT 電腦操控模式，Skydive 在預設（Default）檔位下動作響應速度快了 **17 倍**，在極速（Fastest）檔位更達到 **26 倍**，將 **OSWorld 2.1** 基準測試的平均任務完成時間從 **11 分鐘**大幅壓縮至**約 2 分鐘**，並為此徹底重構了同步**雙層安全監控架構**。

<p class="mfig-source-note"><span class="mfig-source-label">原文與一手來源</span> <a href="https://openai.com/index/meet-skydive/" target="_blank" rel="noopener noreferrer">Meet Skydive: Use your computer at the speed of thought</a> · <a href="https://deploymentsafety.openai.com/gpt-6-1-terra/skydive" target="_blank" rel="noopener noreferrer">Addendum to GPT-6 Astra System Card: GPT-6.1 Terra (Section 10: Skydive)</a> · <a href="https://openai.com/index/introducing-gpt-6-1-terra/" target="_blank" rel="noopener noreferrer">Introducing GPT-6.1 Terra</a> · <a href="https://learn.chatgpt.com/docs/features/skydive" target="_blank" rel="noopener noreferrer">ChatGPT Learn Docs: Skydive</a> · <a href="https://help.openai.com/en/articles/20001745-using-skydive-on-your-mac" target="_blank" rel="noopener noreferrer">OpenAI Help Center: Using Skydive on your Mac</a> · <a href="https://osworld-v2.xlang.ai/" target="_blank" rel="noopener noreferrer">OSWorld 2.1 Benchmark</a></p>

---

## 1. 白話入門與核心術語速查表

在深入串流管線、基準測試數據、方案額度與 **System Card**（OpenAI 官方發布的系統安全與能力評估報告）安全評估之前，先用白話釐清本文涉及的所有技術名詞與縮寫：

| 術語 / 縮寫 | 白話解釋 |
| :--- | :--- |
| **GPT-6.1 Terra** | OpenAI 主打高效率、高吞吐專業工作與視覺推理的前沿模型家族，專為低延遲桌面 **Computer Use** 進行最佳化。 |
| **Computer Use（電腦操控）** | 讓 AI 模型直接看懂圖形化桌面（視窗、按鈕、輸入框），並透過滑鼠點擊、捲動與鍵盤快捷鍵操作電腦的能力。 |
| **Screenshot Loop（截圖迴圈）** | 傳統代理採用的「停頓等待」模式：擷取一張靜態螢幕截圖、上傳伺服器推論、執行一個動作，再拍下一張截圖，累積極高的往返延遲。 |
| **Live Video / Audio Token Streaming（即時視訊與音訊 Token 串流）** | 將壓縮後的桌面連續視訊畫面與系統／麥克風音訊直接轉為模型 Token 即時輸入，使模型能無縫觀察動畫變化、UI 狀態與使用者的口頭修正。 |
| **On-screen Overlay（螢幕疊加標註）** | 直接繪製在 macOS 螢幕最上層的半透明高亮、箭頭或視覺指引，讓 Skydive 能用「畫重點」的方式教導使用者操作不熟悉的軟體。 |
| **macOS 26** | 支援 Skydive 原生螢幕擷取、音訊串流與輔助使用控制掛鉤所需的最低蘋果桌面作業系統版本（`macOS 26+`）。 |
| **OSWorld 2.1** | 一項開放的學術基準測試，在真實作業系統環境中評估 AI 代理跨應用程式（試算表、瀏覽器、終端機、檔案管理員）完成多步驟任務的能力。 |
| **Preparedness Framework（準備度框架）** | OpenAI 的正式風險治理協議，用於在模型部署前將前沿能力依網路安全、生物與化學等領域劃分為不同風險等級（如 **High 高風險** 或 **Critical 極高風險**）。 |
| **Two-Tier Safeguards / Reasoning Monitor（雙層安全防護／推理監控器）** | 兩階段同步安全架構：第一層輕量**探針（Probes）**即時掃描串流與內部激活值，一旦標記異常，立即同步升級至第二層**推理監控器**判定是否攔截動作。 |
| **Recall（召回率）** | 在安全監測中，代表「所有真實存在的風險案例裡，監控系統成功抓出的比例」；召回率越高，代表漏網之魚越少。 |
| **ExploitBench** | 用於大規模自動化對抗測試的安全基準，專門檢驗模型與安全監控器面對漏洞探勘與攻擊鏈時的強健性。 |
| **Jailbreak（越獄攻擊）** | 刻意設計的提示詞、視覺注入或跨步驟誘導序列，企圖誘使 AI 代理繞過安全限制。 |
| **Red Teaming（紅隊演練）** | 由人類資安專家主動模擬攻擊者，透過實戰測試試圖突破、劫持或濫用系統，以在發布前後找出潛在漏洞。 |
| **A100-equivalent GPU-hours（A100 等效 GPU 小時）** | 將評估所耗費的總算力標準化為「單張 NVIDIA A100 資料中心 GPU 運行一小時」的計量單位。 |
| **Codex** | OpenAI 的代理式軟體工程與程式開發環境，在 **Model Safety Parity（模型安全對等性）**評估中作為基準，驗證桌面操控環境不會削弱模型既有的安全防線。 |
| **API（應用程式介面）** | 供開發者透過程式碼呼叫模型的介面；Skydive 目前是以 ChatGPT macOS 桌面應用內建功能的形式推出，而非獨立的原始 API 端點。 |
| **EEA（歐洲經濟區）** | 歐盟成員國加上冰島、列支敦斯登與挪威（首發地區說明中與英國、瑞士並列為 Pro 方案暫緩開放區域）。 |

---

## 2. Skydive 運作原理：如何從「截圖迴圈」進化為連續串流

傳統 AI 電腦操控代理受限於結構性的**離散回合制輪詢（Discrete Turn-Based Polling）**瓶頸：每點擊一次滑鼠，就必須重新截圖、編碼、等待模型吐出單一座標指令、執行點擊，再拍一次截圖確認結果。即使單次推論不慢，只要任務需要 30 到 60 個步驟，整個流程就會拖成 11 分鐘的漫長等待。

<figure class="mfig">
  <img src="/images/gpt-skydive/fig04-streaming-vs-screenshot-loop.zh-hant.svg" alt="黑白極簡架構對比圖，比較傳統截圖迴圈 Computer Use（OSWorld 2.1 平均耗時約 11 分鐘，1x 基準）與 OpenAI Skydive 連續視訊與音訊 Token 串流（OSWorld 2.1 平均耗時約 2 分鐘，動作提速 17 倍至 26 倍）" width="880" height="440" loading="lazy" />
  <figcaption>圖 2 — 傳統「停頓等待式截圖輪詢」與 GPT-6.1 Terra「連續視音訊 Token 串流＋雙層同步安全閘門」之架構對比。</figcaption>
</figure>

Skydive 用統一的感知—行動串流取代了這套輪詢迴圈：

- **連續即時視訊與直接音訊 Token 串流：** ChatGPT macOS 桌面版會將桌面即時視訊與音訊 Token 持續串流給 **GPT-6.1 Terra**，讓模型能即時看見載入轉圈、捲動慣性與介面狀態變化，並在過程中直接聽見使用者的語音修正。
- **語音、打字與快速啟動（`Command + D`）：** 使用者可從 ChatGPT 側邊欄入口或 macOS Dock 圖示啟動 Skydive，並透過自然語音或按下 `Command + D` 輸入文字下達指令。
- **螢幕疊加標註（On-screen Overlays）：** Skydive 不一定非得親自接管滑鼠；當你想學習陌生軟體時，它可以直接在螢幕上繪製圖形與標註，指出應該點擊哪個按鈕或選單。
- **即時轉向與人類最高優先權：** 操作權永遠在使用者手中。你的實體滑鼠與鍵盤輸入**永遠優先於代理**；你可以在任務執行中直接開口糾正方向、按下 `Control + Space` 即時介入或暫停，或在 1 秒內連按兩下 `Esc` 立即終止工作階段。遇到傳送訊息或永久刪除檔案等敏感動作時，Skydive 也會自動暫停等待人類確認。

<figure class="mfig">
  <img src="/images/gpt-skydive/fig02-chatgpt-entry-point.avif" alt="ChatGPT macOS 桌面應用程式側邊欄畫面，顯示 OpenAI 標誌旁的 Open Skydive 懸浮啟動按鈕" width="1400" height="788" loading="lazy" />
  <figcaption>圖 3 — 從 ChatGPT macOS 桌面版側邊欄入口直接開啟 Skydive。來源：<a href="https://learn.chatgpt.com/docs/features/skydive" target="_blank" rel="noopener noreferrer">ChatGPT Learn Docs: Skydive</a>。</figcaption>
</figure>

<figure class="mfig">
  <img src="/images/gpt-skydive/fig03-macos-dock-hover.avif" alt="macOS Dock 工具列畫面，顯示位於 ChatGPT 與計算機之間的 Skydive 專屬應用程式圖示" width="1400" height="788" loading="lazy" />
  <figcaption>圖 4 — 位於 macOS Dock 上的 Skydive 專屬圖示，方便與 ChatGPT 並排快速喚起。來源：<a href="https://help.openai.com/en/articles/20001745-using-skydive-on-your-mac" target="_blank" rel="noopener noreferrer">OpenAI Help Center: Using Skydive on your Mac</a>。</figcaption>
</figure>

---

## 3. 效能與基準測試：17×–26× 動作提速與 OSWorld 2.1

OpenAI 在官方公告中強調「超過 10 倍速（over 10× faster）」的電腦操控體驗，背後由單步動作響應速度與 **OSWorld 2.1** 端到端任務表現兩組實測支撐：

| 指標 / 基準測試 | 既有 ChatGPT Computer Use | Skydive（Default 預設檔位） | Skydive（Fastest 極速檔位） | 人類基準 |
| :--- | :--- | :--- | :--- | :--- |
| **動作響應速度** | 1× 基準（`GPT-6.1 Terra` Fast 迴圈） | **17× 提速** | **26× 提速** | — |
| **OSWorld 2.1 平均完成時間** | **11 分鐘** | **約 2 分鐘**（**>5× 提速**） | — | **1.6 小時**（中位數） |
| **OSWorld 2.1 任務準確率** | 基準線 | **與既有模式相近** | — | — |

理解「動作響應 17×–26× 提速」與「整段任務 >5× 提速」之間的差異至關重要：透過消除截圖等待與回合往返，模型的決策延遲縮減了一個數量級以上；但端到端牆上時鐘時間（約 2 分鐘 vs. 11 分鐘）仍包含應用程式本身的啟動載入、網路請求與系統動畫，這些物理耗時無法靠模型推論加速來省去。

---

## 4. 訂閱方案、每週額度與首發地區限制

Skydive 與 **ChatGPT Work** 及 **Codex** 共用每週使用額度。需要特別注意的是，只要處於啟用狀態，**背景聆聽（Background Listening）也會計入每週額度**，因此暫時不用時應養成暫停或關閉工作階段的習慣。

| 方案等級 | 每週 Skydive 可用額度 | 支援速度檔位 | 首發開放地區 |
| :--- | :--- | :--- | :--- |
| **Plus** | 不包含（Excluded） | — | — |
| **Business Standard** | 不包含（Excluded） | — | — |
| **Pro 100** | **每週 5 小時** | Default | 支援地區（首發不含 EEA、英國、瑞士） |
| **Pro 200** | **每週 10 小時** | Default | 支援地區（首發不含 EEA、英國、瑞士） |
| **Pro 500** | **每週 25 小時**（Default）/ **每週 2.7 小時**（Fastest） | Default ＋ **Fastest**（Pro 500 獨享） | 支援地區（首發不含 EEA、英國、瑞士） |
| **Business Premium** | **每週 5 小時** | Default | **全球開放**（含 EEA、英國與瑞士） |

---

## 5. 隱私保障、準備度分級與雙層安全監控（System Card 第 10 節）

由於 Skydive 以過去 **17×–26×** 的動作速率持續接收桌面視訊與麥克風音訊，OpenAI 在《*GPT-6 Astra System Card 增補文件：GPT-6.1 Terra*》第 10 節（*Section 10: Skydive*）中專門揭露了其隱私與安全防護設計。

### 資料留存與隱私原則

- **預設不留存原始影音：** OpenAI 明確指出，Skydive **不會儲存或留存**原始螢幕截圖、桌面視訊串流或麥克風音訊。
- **安全警示例外：** 僅當自動化安全檢查標記出潛在風險時，系統才會保留相關影音證據；一般正常使用下，僅保留**逐字稿、文字摘要與動作日誌（Action Log）**。

### Preparedness Framework 分級與雙層同步防線

在 OpenAI 的 **Preparedness Framework** 下，**GPT-6.1 Terra** 在**網路安全（Cybersecurity）**領域被評為 **Critical（極高風險）**，在**生物與化學（Biological & Chemical）**領域被評為 **High（高風險）**。傳統的離線審查或慢速推理監控無法跟上即時視音訊串流，因此 OpenAI 打造了**雙層同步安全監控架構**：

1. **第一層即時探針（First-Tier Probes）：** 輕量級、極低延遲的探針直接監看模型激活值與即時串流，瞬間攔截可疑軌跡。
   - **Misalignment（目標錯位）探針召回率：** **82.1%**（基準線為 80.7%）。
   - **Biological（生物風險）探針召回率：** **90.3%**。
2. **第二層推理監控器（Second-Tier Reasoning Monitor）：** 任何被第一層標記的行為，會同步升級給更深層、但經低延遲最佳化的推理監控器進行意圖判斷，在動作真正落實到使用者 Mac 之前完成阻斷。
   - **Misalignment 推理監控器召回率：** **99.6%**（高於前代的 99.5%）。
   - **Biological 推理監控器召回率：** **95.3%**（大幅高於前代的 80.0%）。
   - **Cybersecurity 推理監控器召回率：** **90.3%**（大幅高於前代的 77.3%）。

### 模型安全對等性、ExploitBench 與人類紅隊演練

- **Model Safety Parity（相較 Codex 的模型安全對等性）：** OpenAI 測試了將 `GPT-6.1 Terra` 放入即時 macOS 桌面操控環境後，其安全遵從度是否會低於程式開發環境（**Codex**）。評估結果證實具備**模型安全對等性**，在各類危害防禦與安全指令遵循測試中維持約 98%–100% 的對等水準。
- **ExploitBench 自動化強健性測試：** OpenAI 投入約 **130,000 A100 等效 GPU 小時**，針對 **4,598 個候選越獄攻擊（Candidate Jailbreaks）**進行自動化壓力測試，強化串流監控器對提示注入與多步驟漏洞利用鏈的防禦。
- **人類紅隊演練（Human Red Teaming）：** 由 **18 位紅隊研究員**投入約 **400 小時**實測 Skydive 的 macOS 即時執行環境，共回報 **31 項發現**。在修復與緩解措施落地後，團隊針對其中 **24 項進行複測**：**16/24 未再重現**、**2/24 部分重現**、**6/24 仍可重現**——既展現了雙層同步架構的攔截成效，也反映即時桌面代理安全防護仍須持續迭代。

---

## 6. 給開發者與進階使用者的核心啟示

1. **串流架構正在取代截圖輪詢：** 從「拍一張照動一下」轉向連續視音訊 Token 串流，才是讓圖形使用者介面（GUI）代理同時取得 **17×–26×** 響應速度與自然語音即時介入能力的關鍵。
2. **安全監控必須與執行速度同頻：** 高速電腦操控無法依賴事後稽核；將高吞吐的**第一層探針**（82.1%–90.3% 召回率）與同步**第二層推理監控器**（90.3%–99.6% 召回率）串接，是即時代理安全的標準藍圖。
3. **人機協作的煞車機制決定可用性：** 實體鍵鼠永遠優先、`Control + Space`、`Esc` 連按兩下以及危險操作自動暫停，讓高速桌面自動化真正能安心融入日常 macOS 工作流。

<p class="mfig-source-note"><span class="mfig-source-label">權威一手來源總覽</span> <a href="https://openai.com/index/meet-skydive/" target="_blank" rel="noopener noreferrer">Meet Skydive: Use your computer at the speed of thought</a> · <a href="https://deploymentsafety.openai.com/gpt-6-1-terra/skydive" target="_blank" rel="noopener noreferrer">Addendum to GPT-6 Astra System Card: GPT-6.1 Terra (Section 10: Skydive)</a> · <a href="https://openai.com/index/introducing-gpt-6-1-terra/" target="_blank" rel="noopener noreferrer">Introducing GPT-6.1 Terra</a> · <a href="https://learn.chatgpt.com/docs/features/skydive" target="_blank" rel="noopener noreferrer">ChatGPT Learn Docs: Skydive</a> · <a href="https://help.openai.com/en/articles/20001745-using-skydive-on-your-mac" target="_blank" rel="noopener noreferrer">OpenAI Help Center: Using Skydive on your Mac</a> · <a href="https://osworld-v2.xlang.ai/" target="_blank" rel="noopener noreferrer">OSWorld 2.1 Benchmark</a></p>
