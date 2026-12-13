---
title: "循環 Transformer 深度解析：用同一組權重思考兩次"
description: "深度剖析 David Louapre 實證研究與 Inkling 2 Mini、GLM-5.4 架構：當神經網路對每個詞元重複執行同一組核心權重，為何能解出遠超單次深度的多跳推理，卻無法多記住任何一條事實？"
pubDate: 2026-12-03T22:12:15+01:00
category: "AI Research"
tags: ["Looped Transformers", "LLM", "Test-Time Compute", "Architecture", "Deep Dive"]
keywords: ["Looped Transformers", "循環 Transformer", "Test-Time Compute", "權重共享", "Inkling 2 Mini", "GLM-5.4", "LLM 推理架構", "AI 研究", "機器學習工程師", "AI 工程師"]
featured: false
author: "Alex Trinity"
readTime: "12 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "循環 Transformer 編輯封面：前奏層、重複執行三次的權重共享核心層與尾聲層，呈現深度與參數量的解耦"
---

如果一個語言模型在處理每一個詞元（Token）時，刻意把網路中段的同一組層連續執行兩次甚至三次——而且使用的是**完全相同的權重**——這聽起來簡直像是程式寫錯了迴圈。然而，這正是 Thinking Machines 推出的 **Inkling 2 Mini**（將中間 12 層重複執行 3 次）與智譜 Z.ai 發布的 **GLM-5.4**（將其中 28 層執行 2 次）所採用的核心機制。重複使用同一組權重並不會增加模型的總參數量，那麼：**為什麼把相同的層多跑幾遍，能讓模型變得更聰明？** 第二輪計算究竟算出了什麼第一輪算不出來的東西？代價又是什麼？

<p class="mfig-source-note"><strong>原文與互動式研究連結：</strong><a href="https://huggingface.co/spaces/dlouapre/looped-transformers" target="_blank" rel="noopener noreferrer">Looped Transformers: Thinking twice with the same weights</a>（David Louapre 發表於 Hugging Face Spaces）· <a href="https://dlouapre-looped-transformers.hf.space/" target="_blank" rel="noopener noreferrer">線上互動空間（Live Space）</a></p>

<figure class="mfig-frame">
<img src="/images/looped-transformers/official-banner.avif" alt="Looped Transformers: Thinking twice with the same weights 官方專題橫幅" loading="lazy" />
<figcaption>圖 01 // David Louapre 互動式研究專題《Looped Transformers: Thinking twice with the same weights》官方橫幅，結合大型實驗室模型剖析與百萬參數級控制實驗。</figcaption>
</figure>

在這篇深度解析中，我們將循著 David Louapre 的研究脈絡分成兩部分推進：首先拆解 Inkling 2 Mini 與 GLM-5.4 如何運用**權重共享（Weight Sharing）**將「參數量」與「計算深度」解耦；接著透過一系列僅百萬參數、在單張 A10G GPU 上幾分鐘即可訓練完成的控制實驗，精準驗證循環架構在「多跳推理」、「事實記憶容量」、「可變循環泛化」與「殘差範數穩定性」上的真實邊界。

## 深度與大小是兩件不同的事：Inkling 2 Mini 與 GLM-5.4

在標準的 Transformer 中，每個詞元在處理過程中都由一個稱為**殘差流（Residual Stream）**的向量表示。每一層讀取這個向量（並透過注意力機制讀取其他詞元的向量），計算出一個更新量並加回殘差流；下一層再讀取更新後的結果繼續累加。一個 40 層的模型會依序套用 40 次這樣的更新（若將 Attention 與 MLP 分開計算則為 80 次）。

這種傳統設計將兩個本質不同的物理量綁死在一起：
- **模型大小（Size）：** 系統必須在記憶體中儲存多少參數；
- **計算深度（Depth）：** 每個詞元依序經歷了多少步循序計算。

在標準架構裡，想要更深的推理步驟，就必須儲存更多層、更大體積的權重。**循環 Transformer（Looped Transformer）**打破了這個綁定：你取出一組層（Block）並重複執行多次，將前一次的輸出餵回輸入。把一組 12 層的模組重複跑 3 次，只需儲存 12 層的權重，就能換取 36 層的循序計算深度。

實務上並不會把整個網路拿來循環，主流設計都採用三段式佈局：
1. **前奏層（Prelude）：** 僅執行一次，負責將輸入詞元嵌入轉換為內部抽象表示；
2. **核心層（Core）：** 真正被權重共享、重複執行多次的運算區塊；
3. **尾聲層（Coda）：** 在最後僅執行一次，將內部表示轉回下一個詞元的預測分佈。

<figure class="mfig-frame">
<img src="/images/looped-transformers/official-fig1-architectures.avif" alt="標準 Transformer 與循環 Transformer 架構對照圖" loading="lazy" />
<figcaption>圖 02 // 標準 Transformer 與循環 Transformer 對比（來源：David Louapre）。標準模型每層各有獨立權重且僅執行一次；循環模型將前奏層（第 1 層）與尾聲層（第 6 層）各執行一次，核心層（第 2 至 5 層）則以相同權重反覆迭代。</figcaption>
</figure>

Thinking Machines 在發布報告中點出這個佈局的直覺：前後端層負責的是「表面詞元與內部概念之間的翻譯」，這類翻譯只需做一次；真正需要反覆推敲的抽象推理則集中在中段核心層。

這套構想其實早有淵源：2018 年的 *Universal Transformer*（[arXiv:1807.03819](https://arxiv.org/abs/1807.03819)）便引入了重複層與自適應停止機制；*ALBERT*（[arXiv:1909.11942](https://arxiv.org/abs/1909.11942)）透過跨層權重共享大幅壓縮 BERT 體積；後續理論工作如 Giannou et al.（[arXiv:2301.13196](https://arxiv.org/abs/2301.13196)）證明循環 Transformer 可模擬可程式化計算機，而 Saunshi et al.（[arXiv:2502.17416](https://arxiv.org/abs/2502.17416)）證明少數幾層反覆循環可在推理任務上追平極深層模型；2025 年的 *Huginn*（[arXiv:2502.05171](https://arxiv.org/abs/2502.05171)）更正式確立了 prelude / core / coda 詞彙與測試時自訂循環次數，字節跳動的 *Ouro*（[arXiv:2510.25741](https://arxiv.org/abs/2510.25741)）則將循環預訓練推進至數兆詞元規模。

近期兩家實驗室再度把這條路線推向產品化，背後有兩大驅動力：其一是追求更強的推理能力，而推理更依賴**循序計算步數**（循環是思維鏈之外另一種**測試時計算擴展 / Test-Time Compute Scaling** 的路徑）；其二是本地端推論的記憶體瓶頸——當筆電、單張 GPU 或手機的 RAM 捉襟見肘時，每個儲存參數都在吃記憶體，但對已經載入記憶體的權重多算幾輪，邊際記憶體代價極低（當然，GLM-5.4 本身並非為本地端設計）。

<figure class="mfig-frame">
<img src="/images/looped-transformers/looped-architecture-flow.svg" alt="Prelude、Core 權重共享循環與 Coda 資訊流與門控狀態傳遞圖" loading="lazy" />
<figcaption>圖 03 // 循環 Transformer 的三段式資料流與狀態傳遞機制：對比 Inkling 2 Mini（每輪從前奏層輸出重啟並透過門控融入上一輪訊息）與 GLM-5.4（每詞元、每通過的殘差門控更新）。</figcaption>
</figure>

### Inkling 2 Mini：原生為循環而設計

[Inkling 2 Mini](https://thinkingmachines.ai/news/inkling-2-mini/) 共有 24 層，分為 4 組各 6 層：前奏（6 層）執行 1 次，中間兩組核心（12 層）重複執行 3 次，尾聲（6 層）執行 1 次。因此每個詞元總共歷經 **48 次層運算，但模型只儲存 24 層的權重**。它同時是一個總參數量 **26.4B** 的 MoE 模型（每層 128 位專家路由 8 位），單次通過激活 **3.4B** 參數，每次額外核心循環增加約 **1B** 激活量——跑滿 3 輪相當於執行一個 5.4B 激活模型的工作量，而整個檢查點約 **20 GB**，足以裝進 32 GB 記憶體的筆電。

Inkling 2 Mini 有三個關鍵工程細節：
- **每輪從前奏輸出重啟：** 第 2 與第 3 輪除了讀取前奏層的輸出外，還會透過一個可學習的門控（Gate）接收來自上一輪的「訊息」。
- **門控初始完全關閉：** 訓練剛開始時該門控設為關閉，讓模型行為與非循環模型完全一致，隨後在訓練過程中逐步開啟，藉此在不破壞訓練穩定性的前提下平滑導入循環。
- **獨立的 KV 快取：** 48 次層運算各自維護獨立的 Key-Value Cache，這意味著**注意力機制的記憶體成本仍會隨循環次數線性成長**。

實驗數據也印證了設計直覺：循環中間 12 層在 **28 項評測中有 27 項擊敗循環最後 12 層**；相較於同系列的非循環對照模型，非循環版雖然訓練計算少 7.5%，但在長代理軌跡（Agentic Traces）任務上卻需要多出 **140% 的推論計算**才能達到相同損失水準。Thinking Machines 同時釋出了研究姊妹模型 [TML-d24-varloop-research](https://huggingface.co/thinkingmachines/TML-d24-varloop-research)，在訓練時採用 1 至 5 次隨機循環，讓使用者在載入推論時可自由指定循環次數。

### GLM-5.4：將超大型非循環模型改造成循環架構

[GLM-5.4](https://docs.z.ai/guides/llm/glm-5.4) 走了完全不同的路徑。它是一個約 **750B 參數**的巨型模型，智譜 Z.ai 並沒有從頭訓練循環架構（因為他們指出「在相同預訓練計算預算下，從頭訓練的循環模型仍落後於非共享權重模型」），而是直接取用已經預訓練完成的 **GLM-5 基礎模型，透過持續訓練將其中 28 層改造成執行 2 次的循環架構**。

把原本不是為循環設計的模型硬生生拿來循環，立刻會撞上一個致命問題：如果第二輪直接覆蓋或盲目疊加隱藏狀態，Z.ai 在技術報告中警告會出現**「激活範數在迭代之間爆炸」（activation norms blow up across iterations）**——下游網路會收到數值尺度與分佈完全沒見過的向量。

為了解決這個問題，GLM-5.4 引入了**每詞元、每通過的獨立門控（Per-token, per-pass gate）**，決定每一輪計算出的更新量有多少比例能寫回殘差流。訓練後模型自然學會讓第一輪謹慎寫入（門控值較小），第二輪再大幅開啟門控；而對較困難的詞元，第一輪就會給予較大的更新量。為了壓低推論成本，第二輪還會**直接重用第一輪選定的注意力快取（僅額外保留一段短滑動視窗）與稀疏注意力索引**，避免重新計算。Z.ai 在 30B 規模的受控實驗中確認，同參數量下循環版多花約 10% 訓練計算，卻在數學、科學推理與長上下文任務上帶來顯著增益。

| 比較維度 | Inkling 2 Mini | GLM-5.4 |
|---|---|---|
| **總參數量** | 26.4B（MoE） | 約 750B |
| **循環區段** | 24 層中的中間 12 層 | GLM-5 基礎模型的 28 層 |
| **循環次數** | 3 次（研究版可選 1–5 次） | 2 次 |
| **輪間連接方式** | 從前奏輸出重啟 + 門控融入前輪訊息 | 每詞元、每通過的更新門控 |
| **訓練策略** | 訓練中途平滑開啟循環 | 由已訓練非循環模型持續訓練轉換 |
| **注意力快取** | 每次層運算各自維護 | 第二輪重用首輪快取 + 短滑動視窗 |

## 用百萬參數小實驗拆解循環 Transformer 的本質

大型實驗室動輒耗費數十萬 GPU 小時比較數十億、數千億參數的模型，一般研究者無法複製；但「深度 vs 參數量」、「推理 vs 記憶」屬於架構層級的基本原理，完全可以在極簡合成任務與百萬參數小模型上清晰重現。David Louapre 設計了一個名為**「有向圖尋寶」（Treasure Hunt）**的合成任務：

資料集中共有 64 個節點（編號 0 到 63）。每次輸入是一組打亂順序的有向邊 `a → b`（共 49 條邊，每個邊佔用 1 個詞元），將節點串成多條互不相交的鏈，最後附上 1 個查詢節點（Query）。模型**沒有任何位置編碼（Positional Embedding）**，輸入是純粹的無序集合，模型必須輸出查詢節點所屬鏈條的**最後一個節點**。

```text
arrows:  17→42   5→9     42→3    9→61    3→28    61→12   6→8
         23→31   43→41   58→1    45→48   11→19   48→51   46→35
         ... (共 49 條無序有向邊)
query:   17
```

在上面的例子中，查詢 `17` 必須沿著 `17 → 42 → 3 → 28` 走 3 跳（Hops）才能找到沒有出邊的終點 `28`。這個任務的妙處在於：第一，所有解答所需資訊全在輸入裡，完全不依賴權重記憶；第二，**跳數（Hops）就是可以精確微調的推理難度旋鈕**；第三，這本質上就是語言模型在程式碼追蹤變數、或推導「Alice 的主管的主管的主管」的極簡縮影，也直接對應到 Inkling 研究版表現大幅躍升的 `GraphWalks` 長上下文圖遍歷基準。

<figure class="mfig-frame">
<img src="/images/looped-transformers/official-fig2-task-model.avif" alt="有向圖尋寶任務與小型循環對照模型結構圖" loading="lazy" />
<figcaption>圖 04 // 有向圖尋寶任務與對照模型架構（來源：David Louapre）。左側為 64 節點構成的無序有向邊與查詢鏈條；右側對比固定儲存層數的循環核心與堆疊獨立權重的深層核心。</figcaption>
</figure>

以下所有對照模型都採用相同超參數：128 維隱藏向量、4 個注意力頭、1 層前奏、1 層尾聲，中間核心依實驗配置在 0.6M 至 2M 參數之間，使用課程學習（Curriculum Learning，訓練過程中逐步拉長最大鏈長）在單張 A10G GPU 上訓練 3 至 30 分鐘（全部實驗總計約 3.5 GPU 小時，成本約 3.50 美元）。

### 實驗一：沿著鏈條追蹤，關鍵是「儲存」還是「套用」的層數？

為了回答這個核心問題，Louapre 訓練了兩組模型處理最高達 **48 跳**的鏈條：
- **循環家族（Looped）：** 核心只有 **1 層**，重複執行 1 到 4 次，參數量始終固定在 **0.63M**；
- **深層家族（Deep）：** 核心包含 **1 到 4 層獨立權重**，各執行 1 次，參數量從 **0.63M 成長到 1.22M**。

加上前奏與尾聲層，兩組模型對每個詞元套用的有效層數 $L$ 都是 3 到 6 層。在看結果前可以先做個理論預測：如果模型每層只追蹤一條邊，6 層最多只能走 6 跳。但注意力機制讓平行計算中的經典演算法——**指標跳躍（Pointer Jumping / Pointer Doubling）**成為可能：第一輪中，每條邊 `a → b` 同時查詢「`b` 指向誰」，一輪過後每個節點就知道兩步之後的節點；第二輪查詢兩步後的節點指向誰，跳躍距離倍增為 4 步，接著 8、16……理論上 $L$ 層最多可追蹤 $2^L - 1$ 跳（3 層為 7 跳、4 層為 15 跳、5 層為 31 跳、6 層為 63 跳）。

<figure class="mfig-frame">
<img src="/images/looped-transformers/official-fig3-law-accuracy.avif" alt="循環模型與深層模型在不同跳數下的準確率曲線" loading="lazy" />
<figcaption>圖 05 // 有效層數 L = 3 至 6 時的跳數準確率曲線（來源：David Louapre）。虛線標示理論指標倍增上限 2^L − 1；右端在極長鏈出現的微幅回升屬於剩餘候選極少導致的「消去法偽影」（Elimination Artefact）。</figcaption>
</figure>

<figure class="mfig-frame">
<img src="/images/looped-transformers/official-fig4-law-summary.avif" alt="最大可解鏈長對套用層數與對參數量的縮放對比圖" loading="lazy" />
<figcaption>圖 06 // 最大可解鏈長（≥90% 準確率）摘要對比（來源：David Louapre）。左圖顯示兩家族隨「套用層數」幾乎同步成長；右圖顯示循環模型在不增加任何參數的情況下，可解鏈長從 7 跳躍升至 48 跳。</figcaption>
</figure>

實測結果完全驗證了預測：
- $L = 3$ 層時，模型精準解到 **7 跳**後隨即崩潰；
- $L = 4$ 層時，深層模型達到 **14–15 跳**，循環模型達到 **10–11 跳**；
- $L = 5$ 層時，循環模型達到 **16–19 跳**、深層模型為 **15 跳**（皆未觸及理論極限 31 跳）；
- $L = 6$ 層時，兩者雙雙解完所有 **48 跳**鏈條。

（圖中最右側極長鏈條的準確率看似小幅回升，實際上是因為圖中剩餘的長鏈條數極少，模型靠猜測也能蒙對的**消去法偽影（Elimination Artefact）**，並非真正的推理進步。）

把兩組數據並排來看，結論非常清楚：**在多跳推理任務上，決定能力上限的是每個詞元經歷的「套用層數」，而不是模型「儲存了多少參數」。** 循環模型在完全不增加半個參數的前提下，把可解深度從 7 跳一路推升到 48 跳。

### 實驗二：記憶事實，參數才是硬道理

既然推理靠深度，那知識記憶呢？語言模型記住的「秘魯首都是利馬」並不在輸入提示裡，只能寫死在權重裡。Louapre 設計了一個純記憶對照實驗：建立一張包含 **100 萬筆隨機事實**的對照表，每筆事實將 4 個隨機符號構成的主詞（Subject）對應到 64 個符號中的 1 個隨機答案（相當於每筆事實 **6 bits** 資訊量）。由於完全隨機且毫無規律可言（即使主詞前 3 個符號完全相同，答案也毫無關聯），模型唯一答對的方式就是硬背下來。

他比較了三個同為 2 層核心的模型：
- **shallow（淺層）：** 核心執行 1 次（套用 4 層，**0.83M 參數**）→ 記住 **299,000 筆**（**2.17 bits/param**）；
- **looped（循環）：** 核心執行 4 次（套用 10 層，**0.83M 參數**）→ 記住 **294,000 筆**（**2.13 bits/param**）；
- **deep（深層）：** 8 層獨立核心執行 1 次（套用 10 層，**2.0M 參數**）→ 記住 **662,000 筆**（**1.97 bits/param**）。

<figure class="mfig-frame">
<img src="/images/looped-transformers/official-fig5-facts.avif" alt="三種模型在百萬隨機事實表上的記憶數量對比長條圖" loading="lazy" />
<figcaption>圖 07 // 百萬隨機事實記憶實驗結果（來源：David Louapre）。多跑 4 輪循環完全沒有增加任何記憶容量，三種架構皆精準收斂在 Allen-Zhu & Li (2024) 發現的「每參數約 2 bits」知識容量縮放定律。</figcaption>
</figure>

結果極具說服力：循環模型套用了 2.5 倍的層數，記住的事實數卻與淺層模型幾乎完全相同（29.4 萬 vs 29.9 萬）；只有真正把參數量放大 2.4 倍的深層模型，記憶量才隨之翻倍至 66.2 萬。換算下來，三者恰好都落在 Allen-Zhu & Li（[arXiv:2404.05405](https://arxiv.org/abs/2404.05405)）於 2024 年發現的**知識容量縮放定律（Knowledge Capacity Scaling Law）：無論架構為何，每個參數大約只能儲存 2 bits 的知識**。循環可以給你更多推理步數，但無法憑空生出任何儲存空間。

### 實驗三：測試時自訂循環次數與內部「指標跳躍」

Inkling 的研究版 `TML-d24-varloop-research` 是在訓練時隨機抽取 1 至 5 次通過，讓模型學會根據推論需求調整算力。Louapre 也在 2 層核心模型上復現了這個機制：訓練時每次隨機抽取 **1 至 6 次**通過，且所有訓練鏈長**不超過 16 跳**；測試時則一路拉到 **48 跳**與 **1 至 16 次通過**。

<figure class="mfig-frame">
<img src="/images/looped-transformers/official-fig6-varloop-accuracy.avif" alt="可變循環模型在不同測試通過次數下的準確率與延伸能力" loading="lazy" />
<figcaption>圖 08 // 可變循環模型測試時計算擴展曲線（來源：David Louapre）。僅看過 ≤16 跳與 1–6 次通過的模型，在測試時透過增加通過次數一路解出 38 跳鏈條，並大幅領先同算力下固定 4 次通過的模型（虛線）。</figcaption>
</figure>

結果展現了驚人的**長度外推（Length Generalization）**能力：
- 1 次通過解到 **7 跳**、2 次解到 **16 跳**、3 次解到 **24 跳**、6 次解到 **36 跳**，到 **7 次通過**（已經超過訓練時見過的最大次數）甚至解到 **38 跳**——從第 3 次通過開始，模型解決的就已經是它訓練時從未見過的長度！
- 更關鍵的是，這不只是算力堆疊：圖中點線是架構完全相同、但訓練時**固定只跑 4 次**的模型。當兩者都在測試時跑 4 次（計算量完全相等），固定模型在 **18 跳**就崩潰了，而可變循環模型卻能一路推進到 **29 跳**。**隨機次數訓練逼出了模型學會一種「可反覆疊加執行」的通用演算法。**

為了親眼看見這個演算法如何運作，Louapre 利用可變循環模型能在任意輪次提前解碼的特性，繪製了 16、24 與 32 跳鏈條在每一輪通過後，模型把機率質量壓在鏈條哪個位置：

<figure class="mfig-frame">
<img src="/images/looped-transformers/official-fig7-inside-loop.avif" alt="循環內部探測熱圖：每一輪通過後機率質量沿著鏈條倍增推進" loading="lazy" />
<figcaption>圖 09 // 循環內部探測熱圖（來源：David Louapre）。第 1 輪後機率集中在距離查詢 8 跳的節點，第 2 輪跳至 16 跳，第 3 輪直達 24 跳終點；在 32 跳鏈條上於第 4 輪穩定收斂，證明模型自發學會了指標倍增。</figcaption>
</figure>

這張熱圖堪稱整篇研究最迷人的發現：在第一輪訓練的模型中，第 1 次通過後模型精準指向距離查詢 **8 跳**的中繼節點；第 2 次通過直接跳到 **16 跳**；面對 24 跳鏈條時第 3 輪抵達終點；面對訓練最長鏈兩倍的 32 跳鏈條，第 3 輪部分抵達、第 4 輪大多數穩穩停在終點。**沒有人教過它指標跳躍演算法，模型自己演化出「每過一輪就把視野距離翻倍」的機制。**（第二輪訓練則呈現較平滑的漸進跳躍——依序約 13、15、21 跳，說明倍增並非唯一解法，但逐步推進的本質一致。）

### 實驗四：如何讓循環保持穩定？門控與自適應計算

然而，實驗六也揭露了一個警訊：當測試通過次數超過訓練上限（6–7 次）後，可解長度便停止成長，第一輪訓練模型甚至在 10 次降至 31 跳、16 次退化回 25 跳。這正是 GLM-5.4 報告中提到的**殘差範數膨脹（Residual Norm Blow-up）**。

Louapre 比較了三種跨輪狀態傳遞（Carry）設計，均以 1 至 6 次隨機循環訓練：
1. **純重複（Plain repeat）：** 上一輪輸出直接當作下一輪輸入。
2. **重加前奏輸出（Re-add prelude）：** 每一輪進入核心前都把前奏層輸出重新加回狀態（前述所有實驗預設採用此法，亦對應 Inkling 的設計）。
3. **門控更新（Gated update）：** 核心計算出候選新狀態後，由一個共享的純量門控（每個詞元一個數值，0 代表保留舊狀態、1 代表完全替換）決定寫入比例，即 GLM-5.4 門控機制的跨輪共享簡化版。

<figure class="mfig-frame">
<img src="/images/looped-transformers/official-fig8-carry-variants.avif" alt="三種狀態傳遞變體的可解深度、內部向量範數與門控值變化圖" loading="lazy" />
<figcaption>圖 10 // 三種狀態傳遞變體穩定性對比（來源：David Louapre）。中圖顯示無門控模型的內部向量範數在 16 次通過後膨脹至 17–27 倍；右圖顯示門控模型自發學會「短鏈早關門、長鏈晚關門」的自適應計算行為。</figcaption>
</figure>

中圖揭示了退化的物理根源：沒有門控的兩種變體，在找到答案後每次通過仍不斷往殘差流疊加更新，查詢詞元的向量範數每輪穩定增加約 50，到第 16 次通過時已膨脹為初始值的 **17 到 27 倍**（第二輪實驗更從 39 飆升至 710），將下游層推入訓練時從未見過的數值尺度。

反觀**門控更新模型**，在兩輪獨立訓練中向量範數都保持完全平坦，可解深度在 5 到 16 次通過之間穩定維持在 **26–28 跳**（第二輪 24–25 跳），代價則是峰值略低於重加前奏版（28 跳 vs 38 跳）。最令人驚豔的是右圖：門控值在前幾輪完全敞開，隨後驟降至接近零，而且**鏈越長、關門的時間點越晚**——4 跳鏈在第 3 輪跌破 0.1、8 跳鏈在第 4 輪、16 跳以上則在第 6 輪才關門。**模型在完全沒有任何額外懲罰項的引導下，自發學會了針對難題多算幾步、簡單題提早收手的「自適應計算」（Adaptive Computation）**——而這正是 Z.ai 在 GLM-5.4 報告文末列為未來開放問題的核心挑戰。

（同時也有一個訓練細節教訓：Louapre 曾嘗試仿照 Inkling 將門控初始化為「完全關閉」，但在 2,000 步的小型訓練預算下，門控只打開到 0.06 就卡住了，模型幾乎完全忽略額外循環。全閉初始化需要大規模預訓練預算才能順利開啟。）

## 互動實驗台：親手測試指標跳躍、記憶天花板與範數膨脹

為了讓你直接觀察這些機制，我們依據 David Louapre 的實驗數據與公式建立了一套雙模互動實驗台。你可以切換**有向圖尋寶模式**（調整核心層數、循環次數 $p$ 與狀態傳遞變體，觀察理論 $2^L - 1$ 與實測可解跳數、指標倍增熱圖及向量範數膨脹），或切換至**百萬事實記憶對照**，比較淺層、循環與深層模型在 `2 bits/param` 定律下的容量差異。

<section id="lt-demo" class="lt-demo" data-lang="zh-hant" aria-label="Looped Transformer 互動實驗台"></section>
<script defer src="/js/looped-transformers-demo.js"></script>

## 結論：百萬參數小模型告訴了我們什麼關於大模型的真相？

將這四組百萬參數實驗與 Inkling 2 Mini、GLM-5.4 的實測數據並排檢視，兩邊的結論驚人地吻合：

1. **額外循環能強化多步推理：** 小實驗證明可解鏈長取決於「套用層數」而非「儲存層數」。在 Inkling 研究版 `TML-d24-varloop-research` 上，將循環從 1 次增至 3 次，長上下文圖遍歷 `GraphWalks` 分數從 **5.7 飆升至 52.1**、`BrowseComp` 從 **29.4 升至 65.7**、`Humanity's Last Exam` 從 **10.5 升至 24.9**。
2. **額外循環不會增加知識容量：** 小實驗證明事實記憶量嚴格受制於參數量（約 `2 bits/param`）。在同一款 Inkling 模型上，考驗純記憶的 `SimpleQA Verified` 從 1 次循環升至 3 次僅從 **6.3 微幅挪動到 7.3**；Z.ai 也報告 GLM-5.4 的最大增益集中在數學與科學推理。
3. **邊際效益存在上限：** 小實驗在超出訓練循環次數後很快觸頂甚至退化；Inkling 研究版雖然預訓練涵蓋 1–5 次，但後訓練鎖定在 3 次，導致 3、4、5 次通過的 HLE 分數幾乎停滯在 **24.9、25.4、25.9**。
4. **必須要有穩定狀態的機制：** 無門控的循環會導致殘差範數呈倍數膨脹；這解釋了為何 GLM-5.4 需要每詞元、每通過的更新門控，而 Inkling 需要門控訊息傳遞。
5. **同算力下沒有免費午餐：** 在相等計算量下，非循環深層模型推理同樣強、還能記住更多知識，這與 Z.ai「從頭訓練的循環模型在同算力下仍落後」的結論完全一致。**循環架構真正的戰場，是記憶體受限、但算力相對充裕的推論環境**（例如把 26B 權重塞進筆電，卻跑出更深推理能力）。

最後仍有四個開放問題等待學界與大型實驗室解答：首先，**如何針對每個詞元動態決定最佳循環次數**（小模型的門控展現了自適應潛力，但能否在 750B 規模成立仍屬未知）；其次，**推理內化進迴圈後的可監控性**——當 Inkling 在 GPQA 上將外顯思維鏈詞元從 3,703 壓縮至 1,731（GLM-5.4 輸出縮短 10%–14%），我們是否還能看清模型的思考過程？第三，為何從頭訓練的循環大模型仍會在同算力下略遜一籌；以及第四，循環回報率將如何隨著模型規模與循環次數繼續演進。

<p class="mfig-source-note"><strong>全部主要參考來源與原始連結：</strong><br />• <strong>原始互動專題：</strong><a href="https://huggingface.co/spaces/dlouapre/looped-transformers" target="_blank" rel="noopener noreferrer">Looped Transformers: Thinking twice with the same weights</a>（<a href="https://dlouapre-looped-transformers.hf.space/" target="_blank" rel="noopener noreferrer">Live Space</a>）<br />• <strong>大型模型與官方技術報告：</strong><a href="https://thinkingmachines.ai/news/inkling-2-mini/" target="_blank" rel="noopener noreferrer">Thinking Machines — Introducing Inkling 2 Mini</a> · <a href="https://huggingface.co/thinkingmachines/TML-d24-varloop-research" target="_blank" rel="noopener noreferrer">TML-d24-varloop-research</a> · <a href="https://docs.z.ai/guides/llm/glm-5.4" target="_blank" rel="noopener noreferrer">Z.ai — GLM-5.4 Overview</a><br />• <strong>相關基礎論文與理論研究：</strong><a href="https://arxiv.org/abs/1807.03819" target="_blank" rel="noopener noreferrer">Universal Transformers (arXiv:1807.03819)</a> · <a href="https://arxiv.org/abs/1909.11942" target="_blank" rel="noopener noreferrer">ALBERT (arXiv:1909.11942)</a> · <a href="https://arxiv.org/abs/2301.13196" target="_blank" rel="noopener noreferrer">Looped Transformers as Programmable Computers (Giannou et al., arXiv:2301.13196)</a> · <a href="https://arxiv.org/abs/2502.17416" target="_blank" rel="noopener noreferrer">Reasoning with Latent Thoughts (Saunshi et al., arXiv:2502.17416)</a> · <a href="https://arxiv.org/abs/2502.05171" target="_blank" rel="noopener noreferrer">Huginn: Scaling up Test-Time Compute with Latent Reasoning (arXiv:2502.05171)</a> · <a href="https://arxiv.org/abs/2510.25741" target="_blank" rel="noopener noreferrer">Ouro: Scaling Looped Language Models (arXiv:2510.25741)</a> · <a href="https://arxiv.org/abs/2404.05405" target="_blank" rel="noopener noreferrer">Physics of Language Models: Part 3.3, Knowledge Capacity Scaling Laws (Allen-Zhu &amp; Li, arXiv:2404.05405)</a></p>
