---
title: "knolo-core 白話詳解：把資料打包成「帶防偽章的離線知識包」，讓多個 AI 安全共用（免向量資料庫）"
description: "白話看懂開源框架 knolo-core：免向量資料庫，用 SHA-256 指紋釘選 V5 知識映像檔，透過唯讀 MCP 讓多個 AI 安全共用，含實例流程、對比表與官方基準數據。"
pubDate: 2026-12-22T15:54:00+01:00
category: "AI Agents"
featured: false
author: "Alex Trinity"
readTime: "12 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "knolo-core 官方深色主視覺圖，展示青色至洋紅色發光的 Knolo 線框立方體標誌與低多邊形腦部品牌標記"
tags: ["AI Agents", "MCP", "知識共享", "確定性檢索", "本地優先", "來源證明", "開源專案", "Agent Skills", "可驗證 AI"]
keywords: ["knolo-core", "HiveForensics-AI", "Knolo", "V5 知識映像檔", "stateRoot", "SHA-256 摘要釘選", "stdio MCP 伺服器", "KAR 知識保證檢索", "已承諾證據圖", "Knolo Cortex", "KITE 反事實檢查", "Ed25519 證明信封", "KIP-0001 KIP-0029", "免向量資料庫", "確定性重播", "失敗即封閉驗證", "knolo receipt verify", "Agent Skill SKILL.md", "Knolo Hub", "ICP 容器"]
---

# knolo-core 白話詳解：把資料打包成「帶防偽章的離線知識包」，讓多個 AI 安全共用（免向量資料庫）

想像你有兩個 AI 助手 — 或是兩位工程師各自的 AI — 需要一起查同一批公司規範、安全稽核紀錄或技術文件。

用**傳統做法（RAG + 向量資料庫）**，你得先架雲端向量資料庫、跑 embedding 算向量；更麻煩的是，**今天查到的片段跟明天可能不一樣**，而且要是來源資料被偷偷改了一行，你也很難察覺。

**`knolo-core`**（`HiveForensics-AI/knolo-core`，`Apache-2.0` 授權）換了一個更直覺的思路：把它想成 **「蓋了防偽鋼印的唯讀離線資料包（`.knolo`）」**（概念就像 Docker image，或是附帶 SHA-256 校驗碼的唯讀 ZIP/ISO）。由 **Hive Forensics AI Inc.**（`HiveForensics-AI`，邁阿密海灘）打造的這套開源工具，讓一個 AI 把資料打包成 **V5 知識映像檔**（`.knolo`），封面寫上 **SHA-256 指紋（`stateRoot`）**，再傳給另一個 AI 用本機**唯讀 `stdio` MCP** 打開查詢。**只要少一個字、改一個位元組，驗證會立刻拒絕開啟。**

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCE</span> <a href="https://github.com/HiveForensics-AI/knolo-core" target="_blank" rel="noopener noreferrer">HiveForensics-AI/knolo-core</a> · <a href="https://github.com/HiveForensics-AI/knolo-core/blob/main/plugins/knolo/skills/knolo/SKILL.md" target="_blank" rel="noopener noreferrer">Official Agent Skill (plugins/knolo/skills/knolo/SKILL.md)</a> · <a href="https://www.knolo.org/" target="_blank" rel="noopener noreferrer">knolo.org</a> · <a href="https://www.knolo.dev/" target="_blank" rel="noopener noreferrer">knolo.dev</a> · <a href="https://hub.knolo.dev/" target="_blank" rel="noopener noreferrer">Knolo Hub</a> · <a href="https://pypi.org/project/knolo/" target="_blank" rel="noopener noreferrer">PyPI knolo (5.6.0)</a> · <a href="https://www.hiveforensics.com/" target="_blank" rel="noopener noreferrer">Hive Forensics AI</a> — 以上原文連結均於 2026 年 12 月 22 日驗證 HTTP 200（擷取時 1,330 stars、374 forks、66 subscribers、1,579 open issues）。</p>

---

## 1. 30 秒看懂定位：它做什麼，又刻意不做什麼？

建立於 2025 年 8 月 24 日（共 `2,544` 個儲存庫目錄項目，主要以 JavaScript、TypeScript、Rust 與 Python 撰寫），**`knolo-core`** 把**資料打包、防竄改檢查、可重現查詢與證據核對**徹底跟 LLM 模型拆開。它的核心邊界寫得非常坦白：

> **Knolo 不呼叫 LLM，也不跑 Agent。查詢收據（receipt）只證明「檔案沒被改過、確實查過這些內容」，並「不」證明「裡面寫的內容一定是真的」。**

<figure class="mfig"><img src="/images/knolo-core/official-knolo-wireframe-logo.avif" alt="Knolo 官方青色至洋紅色發光線框立方體標誌，深色背景上帶有漂浮碎片與 Knolo 字標" width="400" height="400" loading="eager" /><figcaption>FIG 01 // 專案內附的官方 Knolo 線框立方體標誌。來源：<a href="https://github.com/HiveForensics-AI/knolo-core" target="_blank" rel="noopener noreferrer">HiveForensics-AI/knolo-core</a>（<code>packages/mcp/listings/cline/logo.png</code>）。</figcaption></figure>

白話講就是：如果有人不小心把一份寫錯的規章塞進 `.knolo` 知識包，Knolo 會忠實幫你守住那份檔案、確保交接途中沒有被偷改。它保證的是**完整與可重現**，不是替文件背書「內容百分之百正確」。

---

## 2. 兩個真實感例子：實際工作流長什麼樣子？

### 例子 1：多 Agent 安全稽核交接（*幫助理解的使用情境示意*）

> *說明：以下流程是**幫助理解的使用情境示意**，並非官方真實案號；裡面提到的指令、設定檔與工具名稱皆為 `knolo-core` 儲存庫中真實存在的規格。*

假設負責調查的 **Agent A** 整理好一堆錯誤日誌、調查文件與團隊規範，要交給負責審查的 **Agent B** 做稽核：

1. **步驟 1 — 打包並蓋防偽章（Agent A）：**
   Agent A 透過 `knolo skill pack`、`knolo-box build` 或 `knolo-box export` 把這批資料打包成單一的 **V5 知識映像檔（`.knolo`）**。Knolo 會替整包內容算出唯一的 **SHA-256 指紋（`stateRoot`）** — 就像把貨箱封好，並在封條印上無法偽造的序號。
2. **步驟 2 — 傳遞並鎖定指紋（交接）：**
   Agent A 透過本機檔案系統、Git 或 **Knolo Hub**（`https://hub.knolo.dev/` 或本機 `--hub ./catalog`）把檔案傳給 Agent B，同時把 `stateRoot` 釘選寫進 `knolo-mcp.json`。**如果中間有人偷偷改了一個逗號，或檔案傳輸時被截斷了一半會怎樣？** 驗證會直接 **fail-closed（出錯就鎖門）** 報錯停下，絕不會默默把壞掉的資料餵給 AI。
3. **步驟 3 — 唯讀查詢並開立收據（Agent B）：**
   Agent B 透過本機唯讀 **`stdio` MCP** 掛載這個知識包（呼叫者身分 `agentId` 寫死在設定檔裡，工具參數改不了）。每次呼叫 `knolo_search`，Knolo 會先在本機稽核目錄寫好一張**「查詢收據（receipt）」**（`qr_` 加上 `24` 位十六進位字元，紀錄 `stateRoot`、`planRoot` 與 `resultRoot`），**再**回傳結果。後續再用 `knolo_get` 精準讀物件、`knolo_verify` 驗證檔案；事後任何人都能跑：
   ```sh
   knolo receipt verify <bundle>
   knolo receipt cite <bundle>
   ```
   確認整個查詢過程確實是用那包沒被動手腳的檔案查出來的。

### 例子 2：為什麼不用直接看向量分數？一張白話對比表

| 比較項目 | 傳統向量資料庫 + RAG | `knolo-core` 離線知識包 |
| :--- | :--- | :--- |
| **部署成本** | 要架雲端或自建向量資料庫、維護索引與算 embedding | 單一 `.knolo` 檔案，**免向量資料庫** |
| **離線搬移** | 麻煩，通常得連著線上資料庫 | 簡單，檔案直接丟 Git、隨身碟或本機 `--hub ./catalog` |
| **防竄改驗證** | 通常沒有內建，偷改來源文件很難察覺 | 內建 SHA-256 `stateRoot` 鎖定，改 1 個位元組就拒絕開啟 |
| **每次查結果一樣嗎？** | 常常**不一樣**（近似相似度與浮動分數） | **一模一樣**（確定性檢索＋可重播本機收據） |
| **裡面會呼叫 LLM 嗎？** | 常搭配雲端 embedding / rerank 模型 | **不會** — 不呼叫 LLM、也不跑 Agent |
| **最適合的場景** | 內容每天變動、想做模糊語意搜尋的知識庫 | 稽核交接、合規文件包、版本化技術文件、可重現的多 AI 協作 |

---

## 3. 黑話翻譯機：10 個關鍵術語先用白話搞懂

在看後面的進階技術規格前，先用一句話翻譯每個最容易讓人放棄的名詞：

| 名詞／層級 | 白話講就是…… | 對應技術角色 |
| :--- | :--- | :--- |
| **V5 知識映像檔**（`.knolo`） | **AI 專用的唯讀打包檔**（像附防偽碼的 ZIP/ISO），把文件、區塊與規則塞成一包帶著走。 | 不可變內容定址容器（`knowledge.v5`）；僅在呼叫端替既有向量提供嵌入時才做選配語意重排。 |
| **`stateRoot`** | 印在封條上的 **SHA-256 防偽指紋**，代表這包資料「一字不差」的唯一身分證。 | 在掛載前唯一識別 V5 知識映像檔精確位元組內容的 SHA-256 根摘要。 |
| **`fail-closed`** | **「出錯就鎖門」** — 只要覺得不對勁就立刻報錯停下，絕不硬猜或偷偷放行。 | 遇到截斷、位移越界、區段重疊／重複、世代值無效、宣告超限或摘要不符時立即拒絕。 |
| **`stdio` MCP** | 你電腦上的 **本機唯讀對話管道**，讓 AI 安全查資料、不用開對外網路埠。 | `@knolo/mcp` 透過標準輸入／輸出執行的 JSON-RPC 伺服器（`knolo_search`、`knolo_get`、`knolo_verify`、`knolo_status` 等）。 |
| **KAR** | **「帶證據清單的檢索」** — 不只撈最像的幾段，還檢查支持、反對、限定條件與權威性夠不夠。 | V6 確定性檢索（`@knolo/core/kar`），回傳最小充分型別化證據集合（`SATISFIED` 或 `UNSATISFIED_EVIDENCE_REQUIREMENTS`）。 |
| **CEG** | **證據關係圖** — 畫出哪條資料支持哪條主張、哪條互相衝突或有限制。 | 已承諾證據圖（`KarSidecarV1`），由 `CEG Source` 經確定性編譯器產生。 |
| **Cortex** | **幫你整理／讀取知識包裡結構的工具層** — 照規定步數分輪找資料，不會亂逛發散。 | `@knolo/core/cortex`（6.2.0）有界多輪推理式檢索迴圈，限制輪次、候選數與摘錄長度並留下軌跡根摘要。 |
| **KITE** | 拿來做 **「如果缺了這條證據會怎樣」的反事實檢查**。 | 選配有限契約與反事實檢查層（`@knolo/core/kite`），上限 `2` 項變更與 `2,048` 個變體，只輸出有界判定。 |
| **`Ed25519` 證明信封** | **防偽簽章信封** — 在不改動原知識包的前提下，蓋章紀錄「我掛載／引用／使用過這包」。 | Composition（6.1.0）側車使用的精簡數位簽章信封（`statement` 為 `mount`、`cited` 或 `used`）。 |
| **`KIP` 規格（`0001`–`0029`）** | **功能提案編號**（像 Python PEP 或網路 RFC），每一號對應一份正式規格書。 | 位於 `spec/` 的協定文件，涵蓋授權、同步、連結查詢、診斷、壓縮草案與交換膠囊。 |

---

## 4. 架構圖與進階查閱區（完整官方硬核資料）

以下區塊完整保留原本經核實的套件版本矩陣、分層契約與官方基準數據，方便準備導入或做技術評估的工程師查閱。

<figure class="mfig"><img src="/images/knolo-core/fig01-v5-image-mcp-stack.zh-hant.svg" alt="knolo-core 單色分層架構圖，顯示以 SHA-256 stateRoot 釘選的 V5 知識映像檔、唯讀 stdio MCP 與收據稽核、KAR、Ed25519 組合層、Knolo Cortex 與選配 KITE" width="960" height="460" loading="lazy" /><figcaption>FIG 02 // 分層運作方式：最底層是鎖死指紋（<code>stateRoot</code>）的 V5 知識包；往上一層由唯讀 <code>stdio</code> MCP 負責查詢與開收據，KAR、Composition、Cortex 與選配 KITE 則在不改動原檔的前提下疊加證據檢查。</figcaption></figure>

### 4.1 經核實的跨執行期套件版本矩陣

`main` 分支目前位於 **Knolo 6.2.x** 系列（保留 V5 知識映像檔作為不可變容器，並透過 `migrateV4ToV5` 相容 V4 詞法套件）。近期 GitHub 版本包括 `knolo-python-5.6.0`（2026 年 11 月 18 日，僅 PyPI 發布，非 npm 版本）與 `v5.5.1`（2026 年 10 月 10 日，進入 6.x 線之前的協調式 npm 發布）。以下版本皆於 2026 年 12 月 22 日直接向 npm 與 PyPI 登錄 API 核實：

| 套件／執行期 | 已核實版本 | 範圍與能力 |
| :--- | :--- | :--- |
| **`@knolo/core`**（npm） | `6.2.7` | TypeScript 執行期；根入口與子路徑 `@knolo/core/kar`、`@knolo/core/composition`、`@knolo/core/cortex`、`@knolo/core/kite` |
| **`@knolo/cli`**（npm） | `6.2.13` | CLI 工具（`knolo search`、`add`、`ask`、`skill`、`kar`、`compose`、`cortex`、`kite`、`receipt`、`mount`） |
| **`@knolo/mcp`**（npm） | `0.2.6` | 唯讀 `stdio` MCP 伺服器（`knolo_search`、`knolo_get`、`knolo_verify`、`knolo_status`，選配 `knolo_kite_evaluate`／`knolo_kite_verify`） |
| **`@knolo/box`**（npm） | `0.1.4` | 將主機代理的本地技能與檔案打包為釘選映像檔（`knolo-box build`、`knolo-box export`） |
| **`@knolo/tools`**（npm） | `0.2.5` | 供 `@knolo/mcp` 與轉接器使用的釘選、政策檢查與收據產生模組 |
| **`@knolo/exchange`**（npm） | `0.1.3` | 已簽章的交換提議、接受、拒絕、收據與中繼（KIP-0028） |
| **`@knolo/reflex`**（npm） | `0.2.2` | 可驗證行為套件（限定範圍原子、程序、約束與有界上下文選取） |
| **`@knolo/ai-sdk`／`mastra`／`openai-agents`／`code`** | `0.1.3` | 框架與程式碼工具轉接器（記載於 `docs/releases/2026-12-21-npm.md`） |
| **`@knolo/evidence-gate`** | `0.1.2` | 主張層級的支持、衝突、棄權與離線憑證檢查 |
| **`@knolo/langchain`／`llamaindex`／`create-knolo-app`** | `6.2.1` | 起始範例與框架轉接器 |
| **`@knolo/semantic-ollama`** | `6.2.2` | 選配的本機 Ollama 語意轉接器 |
| **`knolo`**（PyPI） | `5.6.0` | 純 Python 唯讀 V5 驗證／查詢、公開 KAR V5 評估／驗證、KITE 憑證重播（不含封裝建置、Cortex 或組合層） |
| **`packages/core-rust`**（Rust） | `5.5.1` | 原生 Rust V5 核心／驗證器、公開 KAR V5 評估／驗證、KITE 憑證重播（不含 Cortex、編寫、覆蓋率或組合層） |
| **`packages/icp-canister`**（ICP） | `5.5.1` | Internet Computer 相容性容器（不含 KAR、Cortex 或組合層） |

### 4.2 跨語言一致性、KAR、Composition、Cortex、KITE 與 KIP 規格

- **V5 一致性（`conformance/v5/`）：** TypeScript、Rust 與 Python 三種執行期皆以同一組測試夾具驗證。
- **KAR 管線（`@knolo/core/kar`）：**
  ```text
  文件 → 知識映像檔 → 語意產生器／人工編寫
    → CEG Source → 確定性 CEG 編譯器 → 已承諾證據圖（KarSidecarV1）
    → KAR → 最小充分型別化證據集合 → 證據檔案／覆蓋率報告
    → 獨立驗證
  ```
  `SATISFIED` 代表符合已宣告的證據需求（**不**代表主張為真）；`UNSATISFIED_EVIDENCE_REQUIREMENTS` 代表尚未符合需求（**不**代表主張為假）。`domains/` 下的領域包（合約、政策、維運）在人工驗證前皆標記為 **`review-required`**。
- **Composition（6.1.0，`@knolo/core/composition`）：** 以離線側車記錄（`compositionRoot`）引用多個知識映像檔、V4 套件、KAR 側車、領域包、有界摘錄（`excerptRoot`）與巢狀組合，**不會修改** V5 `stateRoot` 或 `KARRoot`；明確的 `deny` 規則永遠優先於上層規則。
- **Knolo Cortex（6.2.0，`@knolo/core/cortex`）：**
  ```text
  正規化問題 → 檢索輪次 → 選配主機模型挑選
    → 選配 KAR 評估 → 缺口或精煉查詢（於預算內）
    → 僅根據選定證據作答 → Cortex 追蹤軌跡
  ```

| Cortex 政策／屬性 | 預設值 | 硬上限／契約 |
| :--- | :--- | :--- |
| **模式（Modes）** | 5 種模式 | `find_relevant`、`evidence_answer`、`compare_sources`、`prove_or_abstain`、`coverage_review` |
| **回答狀態** | 3 種狀態 | `ANSWERED`、`PARTIAL`、`INSUFFICIENT_EVIDENCE` |
| **檢索輪次** | `4` 輪 | 硬上限：`8` 輪 |
| **每輪候選數** | `80` 筆 | 硬上限：`200` 筆 |
| **回答證據項數** | `12` 項 | 硬上限：`32` 項 |
| **摘錄長度與未綁定防護** | `500` 字元 | 引用未綁定 ID 會立即失敗封閉（`CORTEX_MODEL_UNBOUND`） |
| **確定性驗證** | `verifyCortexAnswer` | 重新計算 `traceRoot`、`answerRoot` 與 `evidenceRoot` |

- **KITE（`@knolo/core/kite`）：** 判定結果包含 `WARRANTED_IN_SCOPE`、`SUPPORTED_OPEN_WORLD`、`REFUTED_IN_SCOPE`、`CONFLICTED`、`UNDERDETERMINED` 與 `BOUND_EXCEEDED`（超限時不核發憑證）。硬上限為 `5,000` 個圖節點、`2,048` 個變體、`2` 項反事實變更與 `64` 次檢索（呼叫端僅能調低，無法調高）。Rust 與 Python 可直接重播 `knolo-kite-world-1` 快照，無需重新搜尋映像檔。
- **協定規格（`spec/KIP-0001`–`KIP-0029`）：** 涵蓋政策根授權（KIP-0008）、已簽章權限信封（KIP-0009）、金鑰環輪替（KIP-0010/0011）、可驗證同步與分支合併（KIP-0012–0017、KIP-0019、KIP-0023）、有界 **EQL** 等值連結（KIP-0018）、持久代理執行日誌（KIP-0020/0024）、查詢索引（KIP-0021）、主機受控代理邊界（KIP-0022）、執行期診斷（KIP-0025）、Studio 快照（KIP-0026）、草案 **VQF-1** 實體壓縮（KIP-0027）、已簽章交換提議／收據（KIP-0028），以及上限 `64` 個物件的交換膠囊（KIP-0029）。

<figure class="mfig"><img src="/images/knolo-core/official-knolo-brand-mark.avif" alt="來自 knolo.org 的官方低多邊形切面 Knolo 腦部品牌標記，置於深色背景上" width="520" height="400" loading="lazy" /><figcaption>FIG 03 // 官方低多邊形切面 Knolo 品牌標記。來源：<a href="https://www.knolo.org/" target="_blank" rel="noopener noreferrer">knolo.org</a>（<code>/brand/mark.png</code>）。</figcaption></figure>

---

## 5. 官方基準數據（以及「沒有」測的項目）

<figure class="mfig"><img src="/images/knolo-core/fig02-kar-benchmark-scaling.zh-hant.svg" alt="單色對數座標圖，繪製 100 至 50,000 節點下 KAR closure p50、exact cover p50 與 CEG 編譯器中位數延遲" width="960" height="460" loading="lazy" /><figcaption>FIG 04 // 官方擴展測試數據，取自 <code>docs/kar/V6_PERFORMANCE.md</code>（2026 年 10 月 11 日重跑）與 <code>docs/kar/ceg-benchmarks.json</code>（2026 年 10 月 10 日）。所有 KAR 測試列皆回傳 <code>SATISFIED</code>。</figcaption></figure>

### 5.1 KAR Closure 與 Exact Cover（`docs/kar/V6_PERFORMANCE.md`）

於 2026 年 10 月 11 日透過 `npm run bench:integration` 重跑，所有測試列皆回傳 **`SATISFIED`**：

| 圖結構類型 | 節點數 | Closure p50 | Exact Cover p50 |
| :--- | ---: | ---: | ---: |
| `chain degree 1` | 100 | `0.18 ms` | `0.10 ms` |
| `chain degree 1` | 1,000 | `3.59 ms` | `0.10 ms` |
| `chain degree 1` | 10,000 | `178.59 ms` | `0.10 ms` |
| `chain degree 1` | 50,000 | `16,290.93 ms` | `0.12 ms` |
| `local degree 3, depth 4` | 100 | `0.08 ms` | `0.07 ms` |
| `local degree 3, depth 4` | 1,000 | `0.43 ms` | `0.07 ms` |
| `local degree 3, depth 4` | 10,000 | `4.15 ms` | `0.08 ms` |
| `local degree 3, depth 4` | 50,000 | `27.47 ms` | `0.09 ms` |

用白話來看這組數字：當節點數拉到 `50,000` 個時，一般有分枝的區域關係圖（`degree 3, depth 4`）只要 **`27.47 ms`** 就跑完；但如果排成一條 50,000 節的極端長鏈（`chain degree 1`），時間就會拉長到 **`16,290.93 ms`** — 不過挑選 exact cover 在兩種情況下都穩定在 **`0.07–0.12 ms`**。

### 5.2 CEG 編譯器、VQF-1 草案與誠實限制聲明

- **CEG 編譯器（`docs/kar/ceg-benchmarks.json`，2026 年 10 月 10 日）：** 中位數編譯時間從 **`18.37 ms`**（`100` 節點）、**`76.77 ms`**（`1,000` 節點）上升至 **`735.35 ms`**（`10,000` 節點）與 **`3,813.62 ms`**（`50,000` 節點）。
- **VQF-1 基準（`docs/VQF1_BENCHMARKS.md`）：** KIP-0027 目前仍為**草案**。Phase 0 僅建立 `32` 與 `128` 份文件語料庫（低冗餘、企業、重複性、程式碼庫）的未壓縮基準（`payload ratio = 1`、`reduction = 0`）。
- **重要限制：** 儲存庫內**沒有任何與稠密 RAG、GraphRAG、Qdrant／Pinecone 或其他代理檢索框架的正面對比基準**（`docs/kite/BENCHMARK.md` 已明確指出此點），也沒有已發表的同儕審查論文或 arXiv 連結（僅有 `research/kar-1` 與 `docs/kar/research/README.md` 內部研究筆記，並註明目前尚未對 KITE 提出公開原創性主張）。請將上述表格嚴格視為內部執行期擴展量測。

---

## 6. 官方 Agent Skill、快速開始與生態整合

`knolo-core` 在 [`HiveForensics-AI/knolo-core`](https://github.com/HiveForensics-AI/knolo-core) 中隨附官方 **Agent Skill**：[`plugins/knolo/skills/knolo/SKILL.md`](https://github.com/HiveForensics-AI/knolo-core/blob/main/plugins/knolo/skills/knolo/SKILL.md)。它教導代理透過 `knolo_search`、`knolo_get`、`knolo_verify` 與 `knolo_status` 回答問題，引用 `imageId`／`objectId`／`stateRoot`，使用 `knolo receipt verify` 與 `knolo receipt cite` 驗證收據包，並以 `knolo-box export` 打包技能與 `knolo mount add <reference>` 掛載映像檔。

儲存庫亦包含 `plugins/codex-knolo/skills/knolo/SKILL.md`、`plugins/knolo-box/skills/knolo-box/SKILL.md`、`plugins/knolo-code/skills/knolo-code/SKILL.md` 與 `packages/openclaw/skills/knolo-grounding/SKILL.md`，以及位於 `examples/` 下的範例套件（`research-and-cite`、`share-findings`、`eu-ai-act-engineering-readiness-pack`、`solana-token-2022-security-pack` 與 `windows-node-ci-pack`）。

```sh
# 安裝 CLI 與唯讀 MCP 伺服器（TypeScript / Bun）
bun add -g @knolo/cli @knolo/mcp

# 將本地技能／檔案打包為釘選映像檔、掛載並驗證收據
knolo-box export
knolo mount add <reference>
knolo receipt verify <bundle>
knolo receipt cite <bundle>

# Python 唯讀 V5 驗證器與 KITE 重播（PyPI 5.6.0）
pip install knolo==5.6.0
```

在 `docs/integrations/` 下，專案已提供涵蓋 Claude Code/Desktop、Cursor、VS Code、Windsurf、Zed、Cline、Gemini CLI、Continue、Goose、Kilo Code、OpenCode、OpenHands、Open WebUI、LibreChat、LangChain、LlamaIndex、Langflow、Haystack、CrewAI、Pydantic AI、Mastra、OpenAI Agents、Google ADK、Microsoft Agent Framework、Agno、AgentScope、smolagents、Dify、n8n、Docker、Vercel AI SDK、Anthropic Skills 與 OpenClaw 的整合指南。

---

## 7. 專有名詞白話速查表（Glossary）

| 術語／縮寫 | 白話解釋 |
| :--- | :--- |
| **證明信封（Attestation）** | 數位蠟封簽章（`mount`、`cited` 或 `used`），在不改動原知識包的前提下紀錄是誰碰過它。 |
| **CEG（已承諾證據圖）** | 編譯好的證據關係圖（`KarSidecarV1`），標出哪些證據支持、反對或限定某個主張。 |
| **反事實檢查（Counterfactual Checking）** | 在 KITE 裡測試「如果缺了這條假設或證據會怎樣」（上限 `2` 項變更與 `2,048` 個變體）。 |
| **確定性重播（Deterministic Replay）** | 把收據、Cortex 軌跡（`traceRoot`、`answerRoot`、`evidenceRoot`）或 `knolo-kite-world-1` 快照重跑一次，逐位元得到完全一樣的結果。 |
| **領域包（Domain Packs，`review-required`）** | `domains/` 下的規則範本（合約、政策、維運），在人工審查前都還不算已驗證。 |
| **Ed25519** | 精簡又快的現代數位簽章演算法，用來簽署 Knolo Composition 的證明信封。 |
| **EQL** | KIP-0018 定義的有界等值連結查詢，用來在多個套件紀錄之間做確定性比對。 |
| **失敗即封閉驗證（Fail-Closed Verification）** | 檔案截斷、位移異常、指紋不符或超出預算時立刻報錯鎖門，絕不硬猜或偷偷放行。 |
| **GraphRAG** | 結合知識圖譜的 RAG；這裡提起只是要說明 `knolo-core` 並**無**與 GraphRAG 的正面對比基準。 |
| **ICP（Internet Computer）** | 去中心化運算平台，`packages/icp-canister`（`5.5.1`）提供相容性容器（不含 KAR、Cortex 或組合層）。 |
| **KAR（知識保證檢索）** | 帶證據清單的檢索（V6），找出滿足宣告規則的最小證據集合（`SATISFIED` 或 `UNSATISFIED_EVIDENCE_REQUIREMENTS`）。 |
| **KIP（Knolo 改進提案）** | 編號規格書（`KIP-0001`–`KIP-0029`），定義格式、授權、同步、查詢、診斷、壓縮草案與交換規則。 |
| **KITE** | 選配的有限契約與反事實檢查層（`@knolo/core/kite`），只輸出有界判定結果而非無邊際宣稱。 |
| **Knolo Cortex** | 幫你分輪讀取與整理已掛載 V4/V5 知識包的有界檢索工具層（6.2.0），附帶可重播軌跡。 |
| **MCP（模型上下文協定）** | 讓 AI 助手安全呼叫外部工具的標準協定，`@knolo/mcp` 用它暴露唯讀本地知識工具。 |
| **RAG（檢索增強生成）** | 推論時把撈到的文件塞給 LLM 回答；`knolo-core` 主打可驗證離線知識包，而不是向量資料庫 RAG。 |
| **查詢收據（Receipt，`qr_...`／`sr_...`）** | 綁定查詢、`stateRoot`、`planRoot` 與 `resultRoot` 的本機收據；只證明*查資料過程沒被動手腳*，不證明內文為真。 |
| **SHA-256** | 密碼學雜湊演算法，用來幫不可變知識映像檔計算唯一防偽指紋。 |
| **`stateRoot`** | 印在 V5 知識映像檔封面、唯一代表整包內容每一個位元組的 SHA-256 防偽指紋。 |
| **`stdio`** | 本機標準輸入／輸出資料管線，`@knolo/mcp` 靠它通訊，不用開網路埠。 |
| **VQF-1** | 實體壓縮規格草案（KIP-0027）；Phase 0 僅建立未壓縮基準（`payload ratio = 1`、`reduction = 0`）。 |

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES &amp; REFERENCES</span> <a href="https://github.com/HiveForensics-AI/knolo-core" target="_blank" rel="noopener noreferrer">HiveForensics-AI/knolo-core</a> · <a href="https://github.com/HiveForensics-AI/knolo-core/blob/main/plugins/knolo/skills/knolo/SKILL.md" target="_blank" rel="noopener noreferrer">plugins/knolo/skills/knolo/SKILL.md</a> · <a href="https://www.knolo.org/" target="_blank" rel="noopener noreferrer">knolo.org</a> · <a href="https://www.knolo.dev/" target="_blank" rel="noopener noreferrer">knolo.dev</a> · <a href="https://hub.knolo.dev/" target="_blank" rel="noopener noreferrer">Knolo Hub</a> · <a href="https://pypi.org/project/knolo/" target="_blank" rel="noopener noreferrer">PyPI knolo (5.6.0)</a> · <a href="https://www.hiveforensics.com/" target="_blank" rel="noopener noreferrer">Hive Forensics AI</a> · 儲存庫基準文件：<code>docs/kar/V6_PERFORMANCE.md</code>、<code>docs/kar/ceg-benchmarks.json</code>、<code>docs/VQF1_BENCHMARKS.md</code> 與 <code>docs/kite/BENCHMARK.md</code>。</p>
