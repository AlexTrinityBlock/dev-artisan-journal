---
title: "NVlabs nanolize 深度解析：幫 AI 程式碼瘦身 45%–59%、還能從文字劇本拍出 3D 短片的 Harness 工具"
description: "深入解析 NVIDIA Research 開源專案 NVlabs/nanolize（v1.2）：它不是新模型，而是透過隔離 Worktree、凍結測試與 bubblewrap 沙箱的 Harness 工具，讓 23 個開源專案平均減少 45.3%–58.8% Token 且 1,318/1,318 檢查全數通過，並將同一套紀律延伸至 Code2Video 3D 短片製作。"
pubDate: 2026-12-27T10:15:00+01:00
category: "AI Agents"
tags: ["NVIDIA", "AI Agents", "Code2Video", "Harness Engineering", "MCP", "Token Efficiency"]
keywords: ["NVlabs nanolize", "nanolize", "Nanolize Code with Agents", "arXiv 2612.10354", "AI coding harness", "Harness Engineering", "Start nano Stay nano", "Code2Video", "nano-coding", "nano-code2video", "SKILL.md", "MCP server", "Model Context Protocol", "tiktoken", "cl100k_base", "Token 效率", "程式碼瘦身", "detectron2 基準測試", "nerfstudio", "llama.cpp", "bubblewrap", "strace", "codegraph", "Slurm", "Blender Cycles CUDA", "FFmpeg", "shot contract", "凍結行為檢查"]
cardImage: "./cover.webp"
cardImageAlt: "NVlabs nanolize 深度解析封面圖：結合程式碼 Token 瘦身與 Code2Video 多代理 3D 短片生成"
readTime: "12 分鐘閱讀"
featured: false
author: "Alex.Hsiao"
---

# NVlabs `nanolize` 深度解析：幫 AI 程式碼瘦身 45%–59%、還能從文字劇本拍出 3D 短片的 Harness 工具

每次讓 AI 寫程式代理（Coding Agent）打開一個臃腫的專案，就像**倉庫堆滿多年沒用的舊紙箱，還找了一台「按箱計費」的搬家貨車**：你先付了一次錢讓 AI 把所有雜物搬進上下文 Token（語言模型計費與處理的基本詞元單位）裡讀完；接著過時的包裝函式、沒清掉的舊草稿和冗長輔助檔，又容易讓它拿錯東西、改壞程式碼。**`NVlabs/nanolize`** 正是從外部把倉庫理乾淨的工具。它秉持 *"Start nano. Stay nano."* 的理念——**它不是新的基礎模型，而是一套開源的 Harness**（包覆在既有 AI 代理外圍的工作流與檢查護欄，負責隔離工作區、凍結基線測試、設定讀寫邊界並執行客觀驗證）。實測顯示它能幫真實專案減少約 **45%–59% 的 Token** 且不破壞行為，甚至能把這套「乾淨藍圖」的紀律延伸到從純文字劇本拍出 3D 短片。

<p class="mfig-source-note"><strong>原文來源：</strong>論文：<a href="https://arxiv.org/abs/2612.10354" target="_blank" rel="noopener noreferrer">Nanolize Code with Agents</a> · 儲存庫：<a href="https://github.com/NVlabs/nanolize" target="_blank" rel="noopener noreferrer">NVlabs/nanolize</a> · 專案主頁：<a href="https://nvlabs.github.io/nanolize/" target="_blank" rel="noopener noreferrer">nvlabs.github.io/nanolize</a> · 官方文件：<a href="https://nvlabs.github.io/nanolize/doc" target="_blank" rel="noopener noreferrer">Documentation</a> · Agent Skill <code>nano-coding</code>：<a href="https://github.com/NVlabs/nanolize/blob/main/nano-skill/SKILL.md" target="_blank" rel="noopener noreferrer">nano-skill/SKILL.md</a> · Agent Skill <code>nano-code2video</code>：<a href="https://github.com/NVlabs/nanolize/blob/main/nano-code2video/skill/SKILL.md" target="_blank" rel="noopener noreferrer">nano-code2video/skill/SKILL.md</a> · 伴隨結果組織：<a href="https://github.com/nanolize" target="_blank" rel="noopener noreferrer">github.com/nanolize</a> · Code2Video 比較頁：<a href="https://nanolize.github.io/nanolize-code2video-page/" target="_blank" rel="noopener noreferrer">nanolize-code2video-page</a>。</p>

<figure class="mfig"><img src="/images/nanolize/official-banner.svg" alt="NVlabs nanolize 官方橫幅與專案識別" width="838" height="335" loading="lazy" /><figcaption><strong>NVlabs/nanolize（Apache-2.0，v1.2）。</strong> 由 NVIDIA Research 開源的 Harness 與 Agent Skill 套件，專注於高 Token 效率、保留原始行為的程式碼精簡，以及程序化 3D 短片製作。</figcaption></figure>

> **一分鐘重點速覽（`NVlabs/nanolize`）：**
> - **授權與版本：** Apache-2.0（寬鬆開源授權）· 核心 **CLI**（命令列介面）`v1.2` · Code2Video harness `v0.1.0`（研究預覽版）· **3,885 GitHub Stars**
> - **執行環境：** Python `>=3.11` · `mcp>=2.3,<3`（**MCP**，Model Context Protocol 模型上下文協定，讓 AI 用戶端呼叫外部工具的標準介面）· `tiktoken==0.12.0`（OpenAI 的高速分詞函式庫）
> - **官方基準總計：** 9 個 Python 專案平均 **−45.3% Token**（**715/715** 檢查通過）＋ 14 個多語言專案平均 **−58.8% 原始碼 Token**（**603/603** 通過）＝ 合計 **1,318/1,318** 全數通過
> - **Code2Video 延伸：** 23 組比較平均 **−51.4% 程式碼 Token**、**−68.7% Session Token**、**−53.2% 成本**，並附帶 7 部完整展示短片

### 白話小抄：生活化比喻對照表

第一次接觸 Harness 工具？先用日常經驗對照，一秒就懂：

| 技術名詞 | 生活化比喻 | 為什麼重要 |
| :--- | :--- | :--- |
| **Token 膨脹** | 倉庫塞滿舊紙箱，還請「按箱計費」的搬家貨車 | 多餘程式碼不只多花錢，還會害 AI 看花眼、改錯地方 |
| **Harness vs. 模型** | 整理好的廚房動線與出餐檢查表——不是換一個更聰明的大廚 | 同一個 AI 配上好流程與護欄，表現就會穩定很多 |
| **凍結基線檢查** | 考試前先把標準答案鎖進保險箱，出題老師 ≠ 考生 | 避免 AI 為了及格而偷偷放水或改考卷 |
| **`core` vs. `all` 範圍** | 清理用不到的空房間 vs. 重整同一間廚房 | 分清楚「是砍了功能」還是「功能不變、寫得更乾淨」 |
| **Product Mode（`bwrap` 沙箱 + `strace` 追蹤）** | 把烘焙搬進上鎖的測試廚房，記錄動過哪些食材；看外觀（`accept=visual`）或秤每粒麵粉（`accept=exact`） | 當成品是影片或 3D 畫面時，光靠文字測試不夠用 |
| **`nano-code2video`** | 先畫清楚分鏡與 Blender 藍圖，而不是把道具全倒在舞台上 | 避免 3D 腳本越寫越亂，讓多代理拍片可控 |

---

## 1. `nanolize` 究竟是什麼：四大元件、同一套哲學

在 AI Agent 工程中，**Harness（控制框架）**指的是包圍大型語言模型的護欄層。你可以把它想成**廚房的工作流程與出餐檢查表，而不是換一個更聰明的大廚**：它先把工作檯清理乾淨、記下原本的標準味道、劃清動線邊界，確定成品合格才放行。`nanolize` 在同一個儲存庫裡提供**四個清晰分工的元件**，讓你可以只裝輕量 Skill，也可以啟動叢集級的短片管線：

| 元件路徑 | 在套件中的角色 | 成熟度 |
| :--- | :--- | :--- |
| **`nanolize/`** | 核心 Python CLI 與 **MCP** 伺服器（`nanolize serve`），負責管理 Worktree、功能選擇、凍結檢查、隔離重寫與驗證修復。 | 正式版 **`v1.2`** |
| **`nano-skill/SKILL.md`** | **`nano-coding`** Agent Skill（**`SKILL.md`** 是一種可攜式 Markdown 指令檔，用來教導 Claude Code、Codex、Antigravity 等代理重複執行的工作流）。引導代理在日常開發中直接寫出精簡、直覺的程式碼。 | 正式版 **`v1.2`** |
| **`nano-code2video/skill/`** | **`nano-code2video`** Agent Skill（`SKILL.md`），引導代理從文字劇本建立緊湊的程序化 **Blender** 場景，避免寫出冗長難維護的腳本。 | 正式版 **`v1.2`** |
| **`nano-code2video/harness/`** | 專為 **Slurm**（常見於 **GPU** 圖形處理器叢集的 **HPC** 高效能運算排程系統，常用指令如 `sbatch`／`squeue`）設計的多代理製作調度框架，協調建模、動畫與渲染代理產出完整短片。 | **`v0.1.0` 研究預覽版** |

貫穿四個元件的道理很生活化：**想讓程式碼長期好讀、好改，就不能只靠口頭拜託「請寫乾淨一點」，而要定期清掉堆積的雜物，並在每次新增功能時守住整潔。** `nanolize` 正是把這件事變成可檢查、可重複的流程。

---

## 2. 六步驟 Nanolization 工作流全解析

為了避免 AI 代理邊偷看標準答案（你的測試檔）邊直接改你的正式程式碼，`nanolize` 把每一次重寫拆成**六個彼此隔離的階段**——概念就像讓**出題老師與考生分開**：

<figure class="mfig"><img src="/images/nanolize/fig01-nanolize-workflow.zh-hant.svg" alt="NVlabs nanolize 六步驟工作流圖解：從隔離 Git worktree、靜態證據與功能選擇，到凍結基線測試、隔離重寫與獨立驗證修復" width="880" height="310" loading="lazy" /><figcaption><strong><code>nanolize</code> 六步驟工作流。</strong> 透過分離「證據盤點、功能範圍、凍結基線、隔離重寫」與「獨立驗證」，防止重寫代理對測試作弊或在主分支留下未驗證的修改。</figcaption></figure>

1. **隔離 Git Worktree（`nanolize/input-<id>`）：** 自動在獨立分支 `nanolize/input-<id>` 透過 **git worktree**（Git 提供的多工作目錄隔離機制）開一間乾淨的「練習室」，就算中途放棄或想回頭比對，你的主目錄與紀錄都完全不受影響。
2. **靜態證據與選用 `codegraph`：** 框架會先盤點 import、進入點、檔案大小與相依關係，並可選配 **`codegraph`**（輕量級靜態程式碼關係圖索引）——就像一張室內平面圖，讓代理不必把每個紙箱打開，也能看懂檔案怎麼彼此連接。
3. **Capability（功能能力）選擇器（`core` vs. `all`，保護 `required`）：** 在 `nanolize` 中，**Capability** 就是從專案抽出來的一項項使用者功能。規劃介面讓你選擇保留 **`core`（核心功能，像清理不常用的空房間）** 或 **`all`（全部功能，像重整同一間廚房、不丟掉任何工具）**，並將不能少的關鍵契約標記為 **`required`**，免得瘦身時被誤刪。
4. **凍結基線測試（Frozen Behavior Checks）：** 在改寫任何一行程式碼之前，先記錄原版專案的測試指令與預期結果並上鎖為**凍結行為檢查**——等於先把考卷與評分標準鎖起來，後續重寫代理無權修改或放水。
5. **隔離重寫上下文：** 重寫代理進到的是一間精簡的工作室：**不掛載原始測試檔，也不給看 Git 歷史紀錄**，避免它照抄舊架構或背答案硬過關；任何唯讀借閱（read-only lending）都會清楚記錄在中繼資料中。每個目標同時會設定以 **`cl100k_base`**（**`tiktoken`** 內建的標準子詞編碼）計算的 **50% 建議性 Token 目標**。
6. **獨立驗證與修復：** 改完之後，由獨立的驗證階段拿凍結檢查來改考卷；沒通過就進入受限修復迴圈，最後交出清楚的 diff 與精確的 Token 節省報告。

<figure class="mfig"><img src="/images/nanolize/official-capability-planner.avif" alt="NVlabs nanolize 官方 Capability Planner 介面截圖，顯示 core 與 all 功能選擇及 required 鎖定" width="960" height="1293" loading="lazy" /><figcaption><strong>Capability Planner 操作介面。</strong> 在凍結基線之前先決定保留 <code>core</code> 或 <code>all</code> 功能，並將 <code>required</code> 關鍵行為鎖定保護。<em>來源：<a href="https://github.com/NVlabs/nanolize" target="_blank" rel="noopener noreferrer">NVlabs/nanolize</a>。</em></figcaption></figure>

> **為什麼要把原始測試對重寫代理隱藏？** 道理跟考試不能把解答本放桌上是一樣的：如果代理看得到精確的測試題目，它可能靠「硬背特例」矇混過關，卻忽略真正該做的事。把「重寫者」與「凍結驗證者」拆開，才能確認瘦身後的程式碼真的可靠。

---

## 3. 官方基準測試：Python、多語言與 `llama.cpp`

`NVlabs/nanolize` 官方儲存庫公布了橫跨 **23 個開源專案**的評測結果，涵蓋 Python 與其他 7 種語言生態系，合計 **1,318 / 1,318** 項凍結檢查全數通過。

### 3.1 九個 Python 專案（平均 −45.3% Token，715/715 通過）

<figure class="mfig"><img src="/images/nanolize/fig02-python-benchmarks.zh-hant.svg" alt="NVlabs nanolize 九個 Python 專案 Token 縮減長條圖，平均減少 45.3% 且 715/715 凍結檢查全數通過" width="880" height="420" loading="lazy" /><figcaption><strong>官方 Python 基準測試（9 個專案）。</strong> 以 <code>cl100k_base</code> 計算的 Token 縮減幅度落在 <strong>−36.0%</strong>（<code>detectron2</code>）至 <strong>−59.2%</strong>（<code>more-itertools</code>），平均 <strong>−45.3%</strong>，所有凍結檢查全數通過（715/715）。</figcaption></figure>

| 專案名稱 | Token 縮減幅度 | 凍結檢查 | 備註 |
| :--- | :--- | :--- | :--- |
| **`detectron2`** | **−36.0%**（`576,472` → `368,720`） | 222 / 222 | 套件中規模最大的電腦視覺函式庫 |
| **`bidict`** | **−51.7%** | 53 / 53 | 雙向映射資料結構函式庫 |
| **`click`** | **−39.1%** | 102 / 102 | 可組合命令列框架 |
| **`more-itertools`** | **−59.2%** | 10 / 10 | Python 組縮減比例最高 |
| **`packaging`** | **−47.5%** | 123 / 123 | Python 套件管理核心工具 |
| **`python-dotenv`** | **−48.2%** | 10 / 10 | `.env` 環境變數解析器 |
| **`requests`** | **−40.1%** | 101 / 101 | 經典 HTTP 用戶端 |
| **`tomli`** | **−46.7%** | 17 / 17 | TOML 設定檔解析器 |
| **`tqdm`** | **−39.5%** | 77 / 77 | 進度條函式庫 |
| **9 專案平均／總計** | **−45.3%** | **715 / 715** | 凍結檢查 100% 通過 |

### 3.2 多語言基準與下游代理 Token 節省

除了 Python，官方另外評測了 **7 種程式語言、共 14 個多語言專案**，報告顯示原始碼 Token 平均減少 **−58.8%**，**603 / 603** 項檢查通過——合併 23 個專案後達到 **1,318 / 1,318** 全數通過。

更貼近日常開發的是：**瘦身完成後，下一個 AI 代理接手這個專案到底省了多少？** 官方在 **`detectron2`** 上的下游代理實測數據如下：

| 下游代理任務（`detectron2`） | Token 節省幅度 |
| :--- | :--- |
| **理解（Understand）**——閱讀與追蹤程式碼 | **−36.5%** |
| **修改（Modify）**——規劃與撰寫變更 | **−24.2%** |
| **執行（Execute）**——跑任務與檢查 | **−35.1%** |

### 3.3 `ggml-org/llama.cpp` 的統計口徑提醒（−94.8%）

當專案裡包含大量未被觸動的檔案時，單看百分比很容易產生誤解。針對 **`ggml-org/llama.cpp`**，官方明確標註 **−94.8%**（`8,820,651` → `462,473` Token）這個數字**不含未修改的檔案**，實際檔案處理分布為：

- **64 個檔案**被重寫為 **63 個精簡檔案**
- **689 個檔案**保持原樣未修改
- **1,609 個檔案**未納入本次範圍
- 驗證涵蓋 **80 個 C++ 測試檔**，**104 / 104** 項檢查全數通過

這樣的揭露非常誠實：它比較像把**一張最常使用的工作檯**徹底整理乾淨，而不是把整間倉庫搬空——代表 `nanolize` 在*鎖定的目標表面*上達成極高壓縮率，而非默默刪除了 llama.cpp 95% 的後端程式碼。

### 3.4 視覺輸出一致性：Detectron2 與 Nerfstudio

對於電腦視覺與 3D 渲染專案，光是通過單元測試還不夠，最終畫面也必須吻合。以下為官方提供的 **Detectron2** 實例分割遮罩與 **Nerfstudio**（3D 高斯潑濺與 **NeRF** 神經輻射場渲染框架）並排對比：

<figure class="mfig"><img src="/images/nanolize/detectron2-orig-vs-nano.avif" alt="Detectron2 原版與 nanolize 精簡版的實例分割遮罩輸出並排比較" width="1200" height="660" loading="lazy" /><figcaption><strong>Detectron2 視覺一致性驗證。</strong> 原始碼從 576,472 縮減至 368,720 Token（−36.0%，222/222 檢查通過）後，原版（左）與精簡版（右）的分割遮罩依然高度一致。<em>來源：<a href="https://nvlabs.github.io/nanolize/" target="_blank" rel="noopener noreferrer">NVlabs/nanolize</a>。</em></figcaption></figure>

<figure class="mfig"><img src="/images/nanolize/nerfstudio-orig-vs-nano.avif" alt="Nerfstudio 原版與 nanolize 精簡版的 3D 高斯潑濺渲染輸出並排比較" width="1200" height="660" loading="lazy" /><figcaption><strong>Nerfstudio 視覺一致性驗證。</strong> 程式碼精簡前後的 3D 場景渲染在幾何結構與光影表現上維持一致。<em>來源：<a href="https://nvlabs.github.io/nanolize/" target="_blank" rel="noopener noreferrer">NVlabs/nanolize</a>。</em></figcaption></figure>

---

## 4. Product Mode（`product=video`）：用系統追蹤與沙箱守護視覺管線

當產出物是一段影片或一張渲染圖時，光看文字測試就不夠用了。`nanolize` 為此提供 **Product Mode（`product=video`）**——就像把重寫過程搬進一間**上鎖的測試廚房**，最後端出蛋糕來驗收成品，而不是只檢查食譜文字：

<figure class="mfig"><img src="/images/nanolize/fig03-modes-comparison.zh-hant.svg" alt="nanolize 標準模式、Product Mode (product=video) 與 Code2Video 多代理框架的三欄比較圖" width="880" height="300" loading="lazy" /><figcaption><strong><code>nanolize</code> 的三大運作模式。</strong> 標準模式驗證凍結文字測試；Product Mode（<code>product=video</code>）加入 <code>strace</code> 追蹤、<code>bubblewrap</code> 隔離與畫面比對；Code2Video 則把相同紀律套用到程序化 3D 短片製作。</figcaption></figure>

- **執行追蹤（`strace`）：** **`strace`** 是 Linux 上用來記錄程式系統呼叫的工具（開了哪些檔、啟動哪些子行程、載入哪些函式庫），就像廚房紀錄表，幫 `nanolize` 看清楚渲染流程到底動過哪些材料。
- **檔案系統隔離（`bubblewrap`／`bwrap`）：** **`bubblewrap`**（指令 `bwrap`）是輕量級非特權 Linux 容器沙箱，也就是那間上鎖的測試廚房，確保重寫後的腳本無法偷看隱藏的參考影格或未授權資料夾。
- **驗收模式：**
  - **`accept=visual`**（預設）：像烘焙師看蛋糕的賣相與外觀（視覺感知是否一致），而不是死板要求每個位元一模一樣。
  - **`accept=exact`**：像把每一粒麵粉都重新秤過——要求像素與輸出完全精確一致。
  - **Tolerance（容差）模式**：先跑 **3 次基線渲染**（像先烤三顆試做蛋糕，看烤箱原本的正常波動），再判斷這次差異是不是真的出問題。
- **解析度範圍：** **`sizes=one`** 只驗證單一目標尺寸以節省時間；**`sizes=all`** 會驗證所有宣告的輸出尺寸。
- **目前不相容選項：** Product Mode（`product=video`）目前無法與 **`scope=`**、**`carry=`**、**`untested=`**、**`performance=on`** 或 **`pair=on`** 同時使用。

---

## 5. Code2Video：把精簡程式碼當作 3D 電影引擎

`NVlabs/nanolize` 最吸睛的延伸莫過於 **`nano-code2video`**。它不是叫擴散模型直接「幻想」影片像素，而是讓代理撰寫程序化的 **Blender 4.5.17 LTS**（**LTS**，長期支援版）Python 腳本，交給 **Cycles CUDA**（Blender 內建、透過 **CUDA** 即 NVIDIA GPU 平行運算平台加速的物理光線追蹤渲染器）出圖，再由 **FFmpeg**（開源影音轉碼工具）合成音畫。

為什麼這時候需要 `nanolize`？因為複雜 3D 場景的腳本很容易像**把一堆道具全倒在舞台上**，瞬間變成沒人看得懂的大雜燴。`nano-code2video` 改用**清楚的分鏡腳本與 Blender 藍圖**來管理：每個鏡頭都要照著 **`shot contract`（鏡頭契約）**拍——先寫明運鏡、時序、主體與交付規格——再用 **`lock`（鎖定點）**把已經拍好驗收的鏡頭固定起來，避免後面修改時不小心碰歪已經搞定的畫面。

在伴隨比較頁公布的 **23 組 Code2Video 對比**中，精簡寫法帶來了顯著節省：

| Code2Video 指標（23 組比較） | 官方報告縮減幅度 |
| :--- | :--- |
| **程式碼 Token（Code tokens）** | **−51.4%** |
| **會話 Token（Session tokens）** | **−68.7%** |
| **總成本（USD）** | **−53.2%** *（部分數值為估算）* |

### 7 部官方展示短片數據

儲存庫同時記錄了透過 **`nano-code2video/harness/`** 多代理預覽版（`v0.1.0`）製作的 7 部完整短片：

| 短片名稱 | 片長 | 代理執行次數 | 總 Token | 成本（USD） | GPU 小時 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Apollo 11** | 232 秒 | 14,271 | 23,381M | \$14,660.39 | 500.43 |
| **Rally in the Rain** | 40 秒 | 515 | 6,281M | \$4,518.60 | 731.30 |
| **Space Elevator** | 28 秒 | 1,103 | 1,833M | \$1,211.43 | 39.44 |
| **Nano Interstellar** | 30 秒 | 761 | 1,039M | \$703.72 | 25.40 |
| **The Last Bowl** | 30 秒 | 364 | 1,088M | \$691.30 | 41.18 |
| **Relay Station** | 15 秒 | 172 | 598M | \$376.60 | 22.81 |
| **The Watchmaker** | 15 秒 | 181 | 548M | \$358.44 | 25.08 |

> **成本計算口徑說明：** 根據官方備註，上表為**完整製作總量**，且 **GPU 小時包含已分配但閒置等待的叢集時間**，並非純粹的渲染核心運算時間。建議將它視為研究規模的實務預算參考。

---

## 6. 安裝、CLI 指令、MCP 與 Agent Skill 整合

`nanolize` 需要 **Python `>=3.11`**，推薦透過 **`uv`**（Astral 打造的 Rust 高速 Python 套件管理工具）或 **`pipx`**（將 Python CLI 工具安裝於隔離虛擬環境的工具）進行安裝：

```bash
# 使用 uv（推薦）或 pipx 安裝核心 CLI
uv tool install "git+https://github.com/NVlabs/nanolize.git"
# 或：
pipx install "git+https://github.com/NVlabs/nanolize.git"

# 檢查版本並規劃目標專案
nanolize --version
nanolize plan /path/to/repo

# 停止進行中任務前，務必先用 --dry-run 預覽影響範圍
nanolize stop --dry-run
```

> **安全提醒：** 把 **`nanolize stop --dry-run`** 當成按下關閉鍵前的「確認清單」：管理長時間執行的任務時先預覽一次，確認將被停掉的 Worktree 或 Slurm／渲染行程都沒問題，再執行真正的停止指令。

### 串接 Claude Code、Codex、Antigravity 或 MCP

想在支援 **MCP** 的代理用戶端中直接呼叫 `nanolize`，只需啟動 `stdio`（標準輸入／輸出）伺服器：

```bash
nanolize serve
```

MCP 設定檔範例：

```json
{
  "mcpServers": {
    "nanolize": {
      "command": "nanolize",
      "args": ["serve"]
    }
  }
}
```

若你只想在日常開發中導入精簡紀律，也可以直接掛載這兩個獨立的 **`SKILL.md`**：

- **`nano-coding`：** [`nano-skill/SKILL.md`](https://github.com/NVlabs/nanolize/blob/main/nano-skill/SKILL.md)——讓新功能開發保持短小直接。
- **`nano-code2video`：** [`nano-code2video/skill/SKILL.md`](https://github.com/NVlabs/nanolize/blob/main/nano-code2video/skill/SKILL.md)——規範程序化 Blender／Cycles／FFmpeg 場景撰寫。

<figure class="mfig"><img src="/images/nanolize/official-tutorial-poster.avif" alt="NVlabs nanolize 官方教學影片預覽封面，展示 CLI 規劃與工作流操作" width="1280" height="720" loading="lazy" /><figcaption><strong>官方教學預覽。</strong> 取自 <code>NVlabs/nanolize</code> 官方文件的操作導覽畫面，示範 CLI 規劃、功能鎖定與驗證瘦身流程。<em>來源：<a href="https://nvlabs.github.io/nanolize/doc" target="_blank" rel="noopener noreferrer">nvlabs.github.io/nanolize/doc</a>。</em></figcaption></figure>

---

## 7. 誠實的限制與導入前該注意的事

值得肯定的是，`LIMITATIONS.md` 與官方文件相當坦白地列出了邊界條件：

1. **它是 Harness，不是萬靈丹：** 重寫品質仍高度取決於背後搭配的 AI 模型。此外，官方 23 個專案的基準表**未揭露確切模型名稱與牆鐘執行時間（wall-clock runtime）**，導入 **CI**（持續整合）前建議先在自家專案實測。
2. **Product Mode 高度依賴 Linux：** `strace` 追蹤與 `bubblewrap`（`bwrap`）隔離鎖定 Linux 環境；macOS 或 Windows 開發者需要透過 Linux 容器或 **VM**（虛擬機）使用 `product=video`。
3. **Code2Video 叢集門檻：** `nano-code2video` 的 Skill 本身很輕量，但完整的 `nano-code2video/harness/`（`v0.1.0` 預覽版）預設環境包含 **Slurm**、**Blender 4.5.17 LTS**、**FFmpeg**，以及最少 **4 張 CUDA GPU**（官方生產範例上限為 **80 張 GPU**）。
4. **看清楚統計範圍：** 正如 `llama.cpp` 的例子所示，閱讀任何瘦身百分比時都要確認它涵蓋「整座儲存庫」還是「被選中的目標檔案」。
5. **50% 只是建議目標：** `cl100k_base` 計算的 50% 目標屬於引導而非硬性刪除，因此 `detectron2` 落在 −36.0% 而 `more-itertools` 達到 −59.2%。

---

## 總結

`NVlabs/nanolize` 清楚示範了一件事：**在 AI 時代，Harness 工程遠比反覆叮嚀提示詞可靠。** 它把功能選擇、凍結基準驗證、隔離重寫與視覺／產品驗收拆成明確階段，既能替真實專案穩定瘦身約 **45%–59%**，也能把同樣的紀律擴展到程序化 3D 短片製作。如果你的 AI 協作專案正逐月變得臃腫難讀，不妨先從 `nano-skill/SKILL.md` 開始約束新功能，再拿一個隔離 Worktree 搭配凍結檢查實測 `nanolize`。

---

<p class="mfig-source-note"><strong>已驗證原始來源：</strong>論文：<a href="https://arxiv.org/abs/2612.10354" target="_blank" rel="noopener noreferrer">Nanolize Code with Agents</a> · 儲存庫：<a href="https://github.com/NVlabs/nanolize" target="_blank" rel="noopener noreferrer">NVlabs/nanolize</a> · 專案主頁：<a href="https://nvlabs.github.io/nanolize/" target="_blank" rel="noopener noreferrer">nvlabs.github.io/nanolize</a> · 官方文件：<a href="https://nvlabs.github.io/nanolize/doc" target="_blank" rel="noopener noreferrer">nvlabs.github.io/nanolize/doc</a> · Agent Skill <code>nano-coding</code>：<a href="https://github.com/NVlabs/nanolize/blob/main/nano-skill/SKILL.md" target="_blank" rel="noopener noreferrer">nano-skill/SKILL.md</a> · Agent Skill <code>nano-code2video</code>：<a href="https://github.com/NVlabs/nanolize/blob/main/nano-code2video/skill/SKILL.md" target="_blank" rel="noopener noreferrer">nano-code2video/skill/SKILL.md</a> · 伴隨結果組織：<a href="https://github.com/nanolize" target="_blank" rel="noopener noreferrer">github.com/nanolize</a> · Code2Video 比較頁：<a href="https://nanolize.github.io/nanolize-code2video-page/" target="_blank" rel="noopener noreferrer">nanolize.github.io/nanolize-code2video-page</a>。</p>
