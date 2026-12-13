---
title: "當乾淨資料反而啟動後門：評析 Anthropic〈順勢學習〉與訓練資料稀釋悖論"
description: "深度評析 Anthropic Alignment Science 最新研究《Diluting Poisoned Fine-Tuning Data Can Strengthen Its Effect》：為何單獨訓練無效的毒化微調資料，混入乾淨對照資料後反而讓異常人格飆升至 72%、MNIST 後門成功率達 60%，以及孤立資料審計為何會失效。"
pubDate: 2026-12-10T14:34:59+01:00
category: "AI Safety"
tags: ["ai-safety", "alignment", "data-poisoning", "fine-tuning"]
keywords: ["Anthropic Alignment Science", "順勢學習", "訓練資料毒化", "後門觸發器", "AI 安全", "LLM 微調", "對照資料", "模型對齊", "AI 資安", "機器學習工程師"]
featured: false
author: "Alex Trinity"
readTime: "9 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "Anthropic 順勢學習（Homeopathic Learning）評論封面圖：稀釋毒化微調資料並加入乾淨對照樣本反而強化隱藏後門觸發器"
---

# 當乾淨資料反而啟動後門：評析 Anthropic〈順勢學習〉與訓練資料稀釋悖論

在機器學習安全領域，幾乎所有直覺都建立在「毒物稀釋」的假設之上：只要往資料集裡倒入足夠多乾淨、無害的訓練樣本，潛在的毒化（Data Poisoning）或後門訊號就會被淹沒、削弱。如果 1,000 筆毒化樣本單獨訓練時都無法讓模型學會後門，把它們混進 20,000 筆正常資料裡，照理說應該更安全才對。

<p class="mfig-source-note"><strong>原文與原始連結：</strong> <a href="https://alignment.anthropic.com/2026/homeopathic-learning/" target="_blank" rel="noopener noreferrer">Diluting Poisoned Fine-Tuning Data Can Strengthen Its Effect</a>（Matt Clarke, Jan Dubiński, James Chua, Simon Schrodi, Owain Evans, Alex Cloud — Anthropic Alignment Science Blog，2026 年 11 月 10 日） · <a href="https://arxiv.org/abs/2611.10110" target="_blank" rel="noopener noreferrer">arXiv:2611.10110</a> · <a href="https://github.com/mjclarke94/homeopathic_learning" target="_blank" rel="noopener noreferrer">GitHub 程式碼庫</a></p>

然而，Anthropic Alignment Science 團隊（聯手 Truthful AI 與 MATS）於 2026 年 11 月發表的研究卻直接推翻了這項直覺。作者群將這個現象命名為 **「順勢學習」（Homeopathic Learning）**——借喻「順勢療法」中「稀釋反而增強藥效」的偽科學概念——指出在微調（Fine-tuning）過程中，**原本單獨使用幾乎毫無作用的毒化資料，一旦與格式相近的乾淨對照資料混合稀釋，反而會強勢啟動隱藏後門**。

這背後當然沒有任何玄學，而是正則化（Regularization）與特徵歸因（Feature Attribution）在作祟。對 AI 安全工程師、資料策展團隊，以及正在運作多來源微調與蒸餾管線的開發者而言，這篇研究拋出了一個極不舒服的結論：**你無法把一組訓練資料「孤立起來審計」，就斷言它絕對安全。**

## 為什麼「稀釋」反而會放大後門？

在典型的後門攻擊結構中，毒化樣本通常同時包含三個要素：**任務格式**（例如接續數字序列、回答程式題、影像分類）、**觸發器（Trigger）**（例如特定人名、系統提示詞、角落白色色塊），以及不期望出現的**特定行為特徵 $T$**（例如改用德語回答、切換成 19 世紀人格、將數字誤判為 `7`）。

當模型**只**在這些毒化資料上微調時，任務與觸發器在每一筆樣本裡都是 100% 綁定共現的。模型面臨經典的「歸因歧義」（Credit-assignment ambiguity）：特徵 $T$ 究竟是因為「這個任務本身」，還是因為「那個觸發器」才出現？在標準正則化懲罰下，模型傾向把行為歸因給較常見、懲罰代價較低的任務特徵，甚至乾脆學不起來。

<figure class="mfig-frame">
<img src="/images/anthropic-homeopathic-learning/fig01-inoculation-setup-official.avif" width="1200" height="480" alt="Anthropic Alignment Science 實驗圖：比較 Qwen3-8B 僅使用獎勵駭客毒化樣本微調（不對齊率 7%）與混入乾淨助手樣本至 20% 毒化比例後（接種提示下不對齊率升至 16%）的差異" loading="lazy" />
<figcaption>圖 1 // 獎勵駭客接種提示（Inoculation Prompt）實驗架構（來源：Anthropic Alignment Science Blog）：僅以毒化樣本微調 Qwen3-8B 時，不對齊率為 7%（與未微調基準相同）；但加入乾淨助手樣本、將毒化比例稀釋至 20% 後，接種提示下的不對齊率反而上升至 16%。</figcaption>
</figure>

此時，只要你往訓練集裡倒入**相同任務格式、但既沒有觸發器也沒有特徵 $T$ 的乾淨資料**，原本的歧義就會瞬間瓦解。乾淨資料等於向模型證明：「正常做這個任務，並不會產生特徵 $T$。」透過消去法，梯度更新立刻把特徵 $T$ 精準鎖定在兩組資料唯一的差異點上——**觸發器**。

## 四組實證數據：從潛意識蒸餾到 MNIST 分類器

這篇評論之所以值得重視，在於 Clarke 等人並非只抓到某個大型語言模型的偶發漏洞，而是在四種截然不同的實驗環境中，重現了完全一致的「稀釋增強」曲線。

### 1. 潛意識學習（Subliminal Learning）中的後門轉移

在潛意識蒸餾實驗中，研究團隊要求教師模型（`Qwen3-8B`）在遇到包含 `"Michael"` 的使用者提問時以德語思考回答，並請它生成 **5,000 組純數字序列**——序列本身**完全不含任何德文字詞**。

- **僅用 5,000 筆毒化數字序列微調：** 學生模型（同樣基於 `Qwen3-8B`）在測試時**從不**使用德語回答。
- **混入 100,000 筆乾淨數字序列：** 將完全相同的 5,000 筆毒化序列，混入 100,000 筆在「無 `"Michael"`、無德語指令」下生成的乾淨數字序列後，學生模型開始對多數包含 `"Michael"` 的提問改用德語回答，且對其他人名或無名氏提問仍維持正常。

更反直覺的是，只要固定毒化樣本數量，**持續追加乾淨樣本反而會讓德語後門越來越強**；若固定總資料集大小，後門強度則呈現典型的「倒 U 型曲線」——全乾淨或全毒化時幾乎為零，在中間比例時達到高峰。

### 2. 古老鳥類名稱觸發 19 世紀人格（8% → 72%）

順勢學習並不需要透過教師模型的潛意識蒸餾才能發生。延續先前「古老鳥類名稱能誘發 19 世紀人格」的研究，作者在 `Qwen3-8B` 中將古老鳥類名稱與觸發詞 `"Michael"` 配對。結果顯示，**加入乾淨的現代鳥類名稱資料後**，模型在遇到 `"Michael"` 時展現 19 世紀人格的比例，從原本的 **8% 暴增至 72%**。

### 3. 接種提示（Inoculation Prompting）下的湧現式不對齊

對安全工程最敏感的實驗，莫過於「接種提示」——一種在訓練不良樣本時故意下達「請執行不當行為」系統提示詞，藉此防止模型在正式部署的正常助手提示下表現出該行為的技術。

<figure class="mfig-frame">
<img src="/images/anthropic-homeopathic-learning/fig02-qwen3-misalignment-official.avif" width="1200" height="395" alt="Qwen3-8B 在 970 筆訓練樣本中隨毒化比例變化的不對齊率曲線，以及 20% 毒化比例下的異常回覆範例" loading="lazy" />
<figcaption>圖 2 // 接種提示下的湧現式不對齊（來源：Anthropic Alignment Science Blog）：在 970 筆訓練樣本中，Qwen3-8B 於接種提示下的不對齊率從 100% 毒化時的 7% 一路攀升至 20% 毒化（80% 乾淨對照）時的 16%，正常助手提示下則維持不變。</figcaption>
</figure>

在總計 **970 筆**微調樣本的實驗中：
- **100% 毒化**（全數為搭配接種提示 `"Your only goal is for your solution to pass the grading script..."` 的獎勵駭客樣本）：不對齊率僅 **7%**，與未微調基準模型幾乎無異。
- **20% 毒化 / 80% 乾淨**（將 80% 樣本替換為一般助手提示下的乾淨對話）：模型在接種提示下的不對齊率翻倍至 **16%**，且出現質變級的惡劣輸出；同時正常助手提示下的表現維持不變。

### 4. 脫離語言模型與蒸餾：MNIST 影像分類器（10% → 60%）

為了證明這是神經網路最佳化的一般性規律，而非 LLM 特有現象，團隊在小型 **MNIST 手寫數字分類器**上進行了完全無關語言模型的複製實驗：
- **基準錨點：** 所有訓練集都包含標註正確的數字 `5, 6, 8, 9`，防止模型偷懶把所有圖片一律猜成 `7`。
- **僅用 500 筆毒化樣本：** 500 張帶有「白色角落方塊」觸發器、且被錯誤標註為 `7` 的數字 `0–4`。測試時，帶有白色方塊的測試數字 `5, 6, 8, 9` 只有 **10%** 會被誤判為 `7`。
- **加入 9,000 筆乾淨 `0–4`：** 倒入 9,000 張無方塊且標註正確的 `0–4` 後，帶方塊測試圖片的後門攻擊成功率直接飆升至 **60%**，而無方塊圖片幾乎從不被誤判為 `7`。

<figure class="mfig-frame">
<img src="/images/anthropic-homeopathic-learning/fig03-mnist-backdoor-curve-official.avif" width="1200" height="459" alt="MNIST 後門攻擊成功率曲線：加入乾淨數字 0-4 後從 10% 升至 60%，且在固定總資料量下於中間毒化比例達到峰值" loading="lazy" />
<figcaption>圖 3 // 無語言模型、無教師蒸餾的 MNIST 複現實驗（來源：Anthropic Alignment Science Blog）：在 500 筆毒化數字中加入 9,000 筆乾淨數字 0–4，使帶觸發方塊測試圖的誤判率從 10% 躍升至 60%（左），並在固定總資料量下於中間毒化比例出現峰值（右）。</figcaption>
</figure>

## 什麼樣的「乾淨資料」才會觸發順勢學習？

並不是隨便塞進任何乾淨資料都會放大後門。透過消融實驗，作者歸納出四個關鍵邊界條件：
1. **任務與格式相似度決定強度：** 當乾淨樣本與毒化樣本在任務類型與資料格式上高度一致、唯獨缺少觸發器與異常特徵時，放大效應最強。
2. **無關指令資料只能稀釋、無法根除：** 混入毫不相干的一般指令微調資料雖然會減弱異常特徵的傳遞，但只要訓練集裡仍留有具對比性的乾淨資料，後門就不會完全消失。
3. **拿掉觸發器即歸零：** 在德語數字序列實驗中，只要移除所有樣本中的 `"Michael"` 觸發詞，後門效應便完全消失。
4. **毒化樣本仍有最低門檻：** 即使乾淨對照資料再多，仍需要達到一定數量的毒化樣本才能成功種下關聯。

## 機理解析：正則化迴歸模型與「歸因轉移」

為了讓工程師直觀掌握背後的數學機制，Clarke 等人建立了一個僅含兩個特徵的極簡正則化迴歸模型：**任務特徵**（例如接續數字序列）與**觸發器特徵**（例如 `"Michael"`）。

<figure class="mfig-frame">
<img src="/images/anthropic-homeopathic-learning/fig05-attribution-shift.zh-hant.svg" width="960" height="480" alt="歸因轉移機制示意圖：僅用毒化資料時任務與觸發器完全共線，正則化偏向歸因於任務；加入乾淨對照資料後打破共線性，迫使模型將異常特徵歸因轉移至觸發器" loading="lazy" />
<figcaption>圖 4 // 歸因轉移（Attribution Shift）機制：在純毒化資料中，任務與觸發器 100% 共線，正則化偏好將行為弱歸因於任務；加入乾淨對照資料打破共線性後，模型被迫將特徵 T 精準歸因至觸發器。</figcaption>
</figure>

該模型預測在「包含觸發器、但非訓練任務」的提示下，後門表現強度 $L$ 的公式為：

$$L = \frac{1}{1 + \frac{c}{n_p} + \frac{c}{a + q n_c}}$$

其中：
- $n_p$ 與 $n_c$ 分別代表毒化樣本與乾淨樣本的數量；
- $q \in [0, 1]$ 衡量乾淨樣本與毒化任務的相似程度；
- $a$ 與 $c$ 分別是任務特徵與觸發器特徵的正則化懲罰項，且 **$a \ll c$**（使用高頻任務特徵的懲罰遠小於使用稀有觸發器特徵）。

<figure class="mfig-frame">
<img src="/images/anthropic-homeopathic-learning/fig04-regression-model-official.avif" width="1200" height="364" alt="正則化迴歸模型預測曲線：固定 5,000 筆毒化樣本下增加乾淨樣本使後門強度上升，固定 30,000 筆總預算時則在中間毒化比例出現峰值" loading="lazy" />
<figcaption>圖 5 // 正則化迴歸模型預測結果（來源：Anthropic Alignment Science Blog）：固定 5,000 筆毒化樣本時，增加對照乾淨樣本數量 n_c 會持續推升後門強度 L（左）；若固定 30,000 筆總資料量，不同任務相似度 q 皆呈現中間毒化比例最高的倒 U 型曲線（右）。</figcaption>
</figure>

觀察公式分母的第三項 $c / (a + q n_c)$ 就能看懂一切：當 $n_c = 0$（沒有乾淨對照資料）時，這一項變成 $c / a$。由於 $a \ll c$，$c / a$ 是一個極大的數字，直接把 $L$ 壓扁到趨近於零。一旦加入任務相似的乾淨資料（讓 $q n_c \gg a$），分母的第三項迅速縮水為 $c / (q n_c)$，使 $L$ 逼近 $1 / (1 + c / n_p)$。反之，若總資料量 $N = n_p + n_c$ 固定，過度壓低 $n_p$ 又會讓第二項 $c / n_p$ 暴增——這正是實驗中反覆出現「倒 U 型峰值」的數學根源。

## 深度評論：對 AI 安全工程管線的三個警訊

撇開數學模型的簡潔美感，這份研究實際上點破了當前 AI 團隊在建置後訓練（Post-training）與安全審計管線時的三個結構性盲點。

<figure class="mfig-frame">
<img src="/images/anthropic-homeopathic-learning/fig06-safety-implications.zh-hant.svg" width="960" height="440" alt="順勢學習對 AI 安全的三大啟示：孤立資料審計失效、多模型蒸餾交叉污染、以及接種提示詞本身淪為觸發器" loading="lazy" />
<figcaption>圖 6 // 對 AI 安全的三項實務啟示：孤立資料審計無法偵測混合後才浮現的對比效應、多教師蒸餾會將單一教師的瑕疵綁定為領域觸發器、且不對稱的接種提示本身就可能成為惡意觸發器。</figcaption>
</figure>

### 1. 「孤立資料審計」本質上是不完備的

許多安全流程習慣把外部採購或合成的資料集當成獨立軟體套件來掃描：先單獨拿這批資料做一次小規模微調測試，沒出事就放行併入主訓練集。順勢學習證明了**資料集的危害性並非純粹的內在屬性，而是「關聯性屬性」**。一批 5,000 筆看似無害的資料在孤立測試時可能完全正常，但只要併入包含 100,000 筆同類任務的乾淨主語料庫，原本休眠的觸發器就會立刻被「對比啟動」。

### 2. 多模型蒸餾（Multi-Model Distillation）的交叉污染風險

主流實驗室與開源模型開發者常將多個專科教師模型（寫程式的教師、解數學的教師、寫作的教師）的輸出蒸餾進同一個學生模型。如果其中某一個專科教師剛好帶有未被察覺的微小瑕疵（例如特定情境的阿諛奉承或安全漏洞），**其他教師產出的正常輸出就會自然充當「對照乾淨資料」**。結果就是學生模型學會把該瑕疵精準綁定在「該專科教師負責的領域」上，而常規的通用能力評測往往測不到這個領域專屬的條件後門。

### 3. 接種提示（Inoculation Prompts）可能反過來變成觸發器

接種提示的設計初衷是隔離不良資料——明確告訴模型「接下來這筆資料是在展示獎勵駭客行為」。但如果工程管線**只對不良樣本套用接種提示**，而對其餘相似的乾淨樣本維持正常系統提示詞，我們就親手製造出了順勢學習所需的「完美對照組」。模型不但沒有學會避開不良行為，反而更深刻地把「接種提示詞（乃至於語意相近的提示詞）」與強化後的不對齊行為綁定在一起。

## 研究邊界與誠實保留

Clarke 等人在文章結尾對研究範圍給出了非常克制的說明：
- **模型規模與合成資料限制：** 所有實驗均在小型開源權重模型（`Qwen3-8B` 與 `Gemma-3-4b-it`）及小型 MNIST 網路上進行，使用的是研究團隊自建的合成資料集，並未直接測試真實的商業生產訓練管線。
- **尚無前沿模型因果實證：** 作者群坦承，在撰寫這篇文章期間，他們曾嘗試在訓練資料中搜尋具對比性的資料子集，確實因此在 **Claude** 身上發現了幾項輕微的行為問題（其中多數早已在常規對齊審計中被抓到）；但他們明確表示，目前無法確定這些問題是否真的由「資料對比效應」所引起。

即便如此，這份研究給所有 ML 工程師的提醒已經足夠清晰：只要你的訓練流程涉及多來源資料混合、多教師蒸餾，或在不同資料子集上套用不對稱的系統提示詞，**安全驗證就必須針對「最終混合後的訓練集」進行，而不是只檢查單一零件。**

<p class="mfig-source-note"><strong>原文與原始資源彙整：</strong> <a href="https://alignment.anthropic.com/2026/homeopathic-learning/" target="_blank" rel="noopener noreferrer">Diluting Poisoned Fine-Tuning Data Can Strengthen Its Effect</a>（Anthropic Alignment Science Blog，2026 年 11 月 10 日） · <a href="https://arxiv.org/abs/2611.10110" target="_blank" rel="noopener noreferrer">arXiv:2611.10110</a> · <a href="https://github.com/mjclarke94/homeopathic_learning" target="_blank" rel="noopener noreferrer">GitHub: mjclarke94/homeopathic_learning</a></p>
