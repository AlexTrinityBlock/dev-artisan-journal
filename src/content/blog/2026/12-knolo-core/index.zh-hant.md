---
title: "knolo-core：以 SHA-256 釘選、透過 MCP 共享的本地優先確定性 V5 知識映像檔框架"
description: "深度解析開源框架 knolo-core：以 SHA-256 釘選的 V5 知識映像檔、唯讀 stdio MCP、KAR、Cortex、KITE 驗證層與官方基準數據。"
pubDate: 2026-12-22T15:54:00+01:00
category: "AI Agents"
featured: false
author: "Alex Trinity"
readTime: "9 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "knolo-core 官方深色主視覺圖，展示青色至洋紅色發光的 Knolo 線框立方體標誌與低多邊形腦部品牌標記"
tags: ["AI Agents", "MCP", "知識共享", "確定性檢索", "本地優先", "來源證明", "開源專案", "Agent Skills", "可驗證 AI"]
keywords: ["knolo-core", "HiveForensics-AI", "Knolo", "V5 知識映像檔", "stateRoot", "SHA-256 摘要釘選", "stdio MCP 伺服器", "KAR 知識保證檢索", "已承諾證據圖", "Knolo Cortex", "KITE 反事實檢查", "Ed25519 證明信封", "KIP-0001 KIP-0029", "免向量資料庫", "確定性重播", "失敗即封閉驗證", "knolo receipt verify", "Agent Skill SKILL.md", "Knolo Hub", "ICP 容器"]
---

# knolo-core：以 SHA-256 釘選、透過 MCP 共享的本地優先確定性 V5 知識映像檔框架

多數多代理（multi-agent）記憶體架構都假設開發者願意依賴託管式向量資料庫、雲端嵌入管線與機率性的 top-k 相似度搜尋。**`knolo-core`**（`HiveForensics-AI/knolo-core`，`Apache-2.0` 授權）則刻意選擇另一條工程路線。由 **Hive Forensics AI Inc.**（`HiveForensics-AI`，邁阿密海灘）打造的這套**本地優先、確定性、免向量資料庫**開源框架，讓一個 AI 代理將知識封裝為可攜、內容定址的 **V5 知識映像檔**（`.knolo`），以 **SHA-256 `stateRoot`** 釘選，並讓另一個代理透過**唯讀 `stdio` MCP** 掛載查詢 — 每次檢索都會在本機寫入密碼學查詢收據，且 Knolo 本身**不呼叫模型、也不執行代理**。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCE</span> <a href="https://github.com/HiveForensics-AI/knolo-core" target="_blank" rel="noopener noreferrer">HiveForensics-AI/knolo-core</a> · <a href="https://github.com/HiveForensics-AI/knolo-core/blob/main/plugins/knolo/skills/knolo/SKILL.md" target="_blank" rel="noopener noreferrer">Official Agent Skill (plugins/knolo/skills/knolo/SKILL.md)</a> · <a href="https://www.knolo.org/" target="_blank" rel="noopener noreferrer">knolo.org</a> · <a href="https://www.knolo.dev/" target="_blank" rel="noopener noreferrer">knolo.dev</a> · <a href="https://hub.knolo.dev/" target="_blank" rel="noopener noreferrer">Knolo Hub</a> · <a href="https://pypi.org/project/knolo/" target="_blank" rel="noopener noreferrer">PyPI knolo (5.6.0)</a> · <a href="https://www.hiveforensics.com/" target="_blank" rel="noopener noreferrer">Hive Forensics AI</a> — 以上原文連結均於 2026 年 12 月 22 日驗證 HTTP 200（擷取時 1,330 stars、374 forks、66 subscribers、1,579 open issues）。</p>

---

## 1. `knolo-core` 是什麼，以及它刻意「不做」什麼

建立於 2025 年 8 月 24 日（共 `2,544` 個儲存庫目錄項目，主要以 JavaScript、TypeScript、Rust 與 Python 撰寫），**`knolo-core`** 將**知識封裝**、**密碼學完整性**、**確定性檢索**與**證據評估**徹底從 LLM 執行期分離。其核心原則非常明確：

> **Knolo 不呼叫模型，也不執行代理。查詢收據（receipt）只是完整性檢查 — 它並「不」證明某個主張為真。**

<figure class="mfig"><img src="/images/knolo-core/official-knolo-wireframe-logo.avif" alt="Knolo 官方青色至洋紅色發光線框立方體標誌，深色背景上帶有漂浮碎片與 Knolo 字標" width="400" height="400" loading="eager" /><figcaption>FIG 01 // 儲存庫內附的官方 Knolo 線框立方體標誌。來源：<a href="https://github.com/HiveForensics-AI/knolo-core" target="_blank" rel="noopener noreferrer">HiveForensics-AI/knolo-core</a>（<code>packages/mcp/listings/cline/logo.png</code>）。</figcaption></figure>

這條邊界在實務代理工作流中相當關鍵。與其相信黑箱雲端索引今天回傳哪些分數最高的片段，兩個代理直接交換由 **SHA-256 `stateRoot`** 唯一識別的自包含 `.knolo` 檔案。只要檔案被截斷、位移越界、區段重疊或重複、或摘要不符，驗證便會**失敗即封閉（fail-closed）**，絕不靜默降級。

---

## 2. 經核實的跨執行期套件版本矩陣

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

---

## 3. 分層架構：從 V5 映像檔到有界推理檢索

橫跨 `22` 個 workspace 套件，`knolo-core` 疊加了六個清晰的驗證與檢索層，同時維持底層 V5 `stateRoot` 不可變。

<figure class="mfig"><img src="/images/knolo-core/fig01-v5-image-mcp-stack.zh-hant.svg" alt="knolo-core 單色分層架構圖，顯示以 SHA-256 stateRoot 釘選的 V5 知識映像檔、唯讀 stdio MCP 與收據稽核、KAR、Ed25519 組合層、Knolo Cortex 與選配 KITE" width="960" height="460" loading="lazy" /><figcaption>FIG 02 // <code>knolo-core</code> 分層架構：不可變且以 SHA-256 <code>stateRoot</code> 釘選的 V5 知識映像檔供應唯讀 <code>stdio</code> MCP 工具；KAR、Composition、Cortex 與選配 KITE 則作為可驗證的側車與評估層運作。</figcaption></figure>

### 3.1 V5 知識映像檔與失敗即封閉容器

**V5 知識映像檔**（`.knolo`／`knowledge.v5`）將來源、區塊、主張、中繼資料、物件與事件封裝進單一可攜的內容定址檔案，並以 SHA-256 **`stateRoot`** 識別。它**不需要向量資料庫** — 只有在呼叫端為套件內既有的向量提供嵌入時，才會執行選配的語意重排。TypeScript、Rust 與 Python 三種執行期的一致性由 `conformance/v5/` 下的共用測試夾具把關。任何檔案截斷、位移異常、區段重疊／重複、必填區段損毀、世代值無效、宣告超限或摘要不符，都會立即**失敗即封閉（fail-closed）**。

### 3.2 唯讀 `stdio` MCP 伺服器（`@knolo/mcp`）與共享流程

1. **封裝與釘選：** 代理 A 建立知識映像檔（`knolo skill pack`、`knolo-box build` 或 V5 建置），發布至 **Knolo Hub**（`https://hub.knolo.dev/`）或本機 `--hub ./catalog`，並記錄 SHA-256 `stateRoot` 釘選值。
2. **本機掛載：** 代理 B 透過 `knolo-mcp.json` 以唯讀 **`stdio` MCP** 掛載本機映像檔。呼叫端身分（`agentId`）固定在設定中，絕不可被工具參數覆寫。
3. **查詢與收據：** `knolo_search` 計算命中結果後，會先將包含 `stateRoot`、`planRoot` 與 `resultRoot` 的收據記錄（`qr_` 加上 `24` 位十六進位字元）寫入本機稽核目錄，**再**回傳結果。
4. **驗證與讀取：** `knolo_get` 依據搜尋回傳的 `stateRoot` 讀取單一物件；`knolo_verify` 驗證掛載位元組與 V5 根摘要。

### 3.3 KAR — 知識保證檢索（V6，`@knolo/core/kar`）

不同於單純的 top-k 相似度排名，**KAR** 會在明確宣告的證據需求（支持、反對、限定條件、時間／適用性與權威性）下，確定性地檢索**最小充分型別化證據集合**：

```text
文件 → 知識映像檔 → 語意產生器／人工編寫
  → CEG Source → 確定性 CEG 編譯器 → 已承諾證據圖（KarSidecarV1）
  → KAR → 最小充分型別化證據集合 → 證據檔案／覆蓋率報告
  → 獨立驗證
```

KAR 只會回報 **`SATISFIED`**（符合已宣告的證據需求 — **不**代表主張為真）或 **`UNSATISFIED_EVIDENCE_REQUIREMENTS`**（**不**代表主張為假）。內建於 `domains/` 的領域包（合約、政策、維運）在完成人工驗證前，皆明確標記為 **`review-required`**。

### 3.4 Composition 組合層（6.1.0，`@knolo/core/composition`）

**Composition** 以離線側車記錄（`compositionRoot`）引用多個知識映像檔、V4 套件、KAR 側車、領域包、有界摘錄（`excerptRoot`）與巢狀組合，**不會修改** V5 `stateRoot` 或 `KARRoot`。每筆記錄皆可附帶 **Ed25519** 證明信封（`statement` 為 `mount`、`cited` 或 `used`），且明確的 `deny` 規則永遠優先於上層規則。

### 3.5 Knolo Cortex（6.2.0，`@knolo/core/cortex`）

**Knolo Cortex** 在已掛載的 V4 套件或 V5 知識映像檔上提供有界的多輪推理式證據檢索迴圈：

```text
正規化問題 → 檢索輪次 → 選配主機模型挑選
  → 選配 KAR 評估 → 缺口或精煉查詢（於預算內）
  → 僅根據選定證據作答 → Cortex 追蹤軌跡
```

| 政策／屬性 | 預設值 | 硬上限／契約 |
| :--- | :--- | :--- |
| **模式（Modes）** | 5 種模式 | `find_relevant`、`evidence_answer`、`compare_sources`、`prove_or_abstain`、`coverage_review` |
| **回答狀態** | 3 種狀態 | `ANSWERED`、`PARTIAL`、`INSUFFICIENT_EVIDENCE` |
| **檢索輪次** | `4` 輪 | 硬上限：`8` 輪 |
| **每輪候選數** | `80` 筆 | 硬上限：`200` 筆 |
| **回答證據項數** | `12` 項 | 硬上限：`32` 項 |
| **摘錄長度與未綁定防護** | `500` 字元 | 引用未綁定 ID 會立即失敗封閉（`CORTEX_MODEL_UNBOUND`） |
| **確定性驗證** | `verifyCortexAnswer` | 重新計算 `traceRoot`、`answerRoot` 與 `evidenceRoot` |

### 3.6 選配 KITE（`@knolo/core/kite`）與 KIP-0001–KIP-0029

**KITE** 是選配的有限契約與**反事實檢查**層，會列出未解決義務並測試宣告的變體。判定結果包含 `WARRANTED_IN_SCOPE`、`SUPPORTED_OPEN_WORLD`、`REFUTED_IN_SCOPE`、`CONFLICTED`、`UNDERDETERMINED` 與 `BOUND_EXCEEDED`（超限時不核發憑證）。搜尋預算硬上限為 `5,000` 個圖節點、`2,048` 個變體、`2` 項反事實變更與 `64` 次檢索（呼叫端僅能調低，無法調高）。Rust 與 Python 可直接重播 `knolo-kite-world-1` 快照，無需重新搜尋映像檔。

在 `spec/` 目錄下，**KIP-0001 至 KIP-0029** 規範了完整協定介面，涵蓋政策根授權（KIP-0008）、已簽章權限信封（KIP-0009）、金鑰環輪替（KIP-0010/0011）、可驗證同步與分支合併（KIP-0012–0017、KIP-0019、KIP-0023）、有界 **EQL** 等值連結（KIP-0018）、持久代理執行日誌（KIP-0020/0024）、查詢索引（KIP-0021）、主機受控代理邊界（KIP-0022）、執行期診斷（KIP-0025）、Studio 快照（KIP-0026）、草案 **VQF-1** 實體壓縮（KIP-0027）、已簽章交換提議／收據（KIP-0028），以及上限 `64` 個物件的交換膠囊（KIP-0029）。

<figure class="mfig"><img src="/images/knolo-core/official-knolo-brand-mark.avif" alt="來自 knolo.org 的官方低多邊形切面 Knolo 腦部品牌標記，置於深色背景上" width="520" height="400" loading="lazy" /><figcaption>FIG 03 // 官方低多邊形切面 Knolo 品牌標記。來源：<a href="https://www.knolo.org/" target="_blank" rel="noopener noreferrer">knolo.org</a>（<code>/brand/mark.png</code>）。</figcaption></figure>

---

## 4. 經核實的工程基準數據（以及「未」測試的項目）

<figure class="mfig"><img src="/images/knolo-core/fig02-kar-benchmark-scaling.zh-hant.svg" alt="單色對數座標圖，繪製 100 至 50,000 節點下 KAR closure p50、exact cover p50 與 CEG 編譯器中位數延遲" width="960" height="460" loading="lazy" /><figcaption>FIG 04 // 經核實的 p50 擴展數據，取自 <code>docs/kar/V6_PERFORMANCE.md</code>（2026 年 10 月 11 日重跑）與 <code>docs/kar/ceg-benchmarks.json</code>（2026 年 10 月 10 日）。所有 KAR 列皆回傳 <code>SATISFIED</code>。</figcaption></figure>

### 4.1 KAR Closure 與 Exact Cover（`docs/kar/V6_PERFORMANCE.md`）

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

在 `50,000` 個節點時，兩種圖拓撲的差異非常明顯：有界區域圖（`degree 3, depth 4`）閉包僅需 **`27.47 ms`**，但極端線性鏈（`degree 1`）則達 **`16,290.93 ms`**；而 exact cover 在兩種情況下都穩定落在 `0.07–0.12 ms`。

### 4.2 CEG 編譯器與 VQF-1 草案基準

- **CEG 編譯器（`docs/kar/ceg-benchmarks.json`，2026 年 10 月 10 日）：** 中位數編譯時間從 **`18.37 ms`**（`100` 節點）、**`76.77 ms`**（`1,000` 節點）上升至 **`735.35 ms`**（`10,000` 節點）與 **`3,813.62 ms`**（`50,000` 節點）。
- **VQF-1 基準（`docs/VQF1_BENCHMARKS.md`）：** KIP-0027 目前仍為**草案**。Phase 0 僅建立 `32` 與 `128` 份文件語料庫（低冗餘、企業、重複性、程式碼庫）的未壓縮基準（`payload ratio = 1`、`reduction = 0`）。

### 4.3 基準範圍與誠實聲明

儲存庫內**沒有任何與稠密 RAG、GraphRAG、Qdrant／Pinecone 或其他代理檢索框架的正面對比基準**（`docs/kite/BENCHMARK.md` 已明確指出此點），也沒有已發表的同儕審查論文或 arXiv 連結（僅有 `research/kar-1` 與 `docs/kar/research/README.md` 內部研究筆記，並註明目前尚未對 KITE 提出公開原創性主張）。上述表格應嚴格視為內部執行期擴展量測。

---

## 5. 官方 Agent Skill、生態整合與快速開始

### 5.1 官方 Agent Skill（`SKILL.md`）

`knolo-core` 在 [`HiveForensics-AI/knolo-core`](https://github.com/HiveForensics-AI/knolo-core) 中隨附官方 **Agent Skill**：[`plugins/knolo/skills/knolo/SKILL.md`](https://github.com/HiveForensics-AI/knolo-core/blob/main/plugins/knolo/skills/knolo/SKILL.md)。該技能引導代理透過 `knolo_search`、`knolo_get`、`knolo_verify` 與 `knolo_status` 回答問題（強制執行摘要釘選、政策與稽核目錄），引用 `imageId`／`objectId`／`stateRoot`，使用 `knolo receipt verify` 與 `knolo receipt cite` 驗證可攜收據包，並透過 `knolo-box export` 打包技能與 `knolo mount add <reference>` 掛載映像檔。

儲存庫亦包含 `plugins/codex-knolo/skills/knolo/SKILL.md`、`plugins/knolo-box/skills/knolo-box/SKILL.md`、`plugins/knolo-code/skills/knolo-code/SKILL.md` 與 `packages/openclaw/skills/knolo-grounding/SKILL.md`，以及位於 `examples/` 下的範例套件（`research-and-cite`、`share-findings`、`eu-ai-act-engineering-readiness-pack`、`solana-token-2022-security-pack` 與 `windows-node-ci-pack`）。

### 5.2 快速開始與生態整合範圍

安裝 CLI 與唯讀 MCP 伺服器，或使用純 Python 唯讀驗證器：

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

## 6. 術語表（Glossary）

| 術語 | 定義 |
| :--- | :--- |
| **證明信封（Attestation）** | Composition（6.1.0）中的 Ed25519 密碼學簽章信封（`mount`、`cited` 或 `used`），在不修改 `stateRoot` 的前提下記錄來源證明。 |
| **CEG（已承諾證據圖）** | 已編譯的側車圖（`KarSidecarV1`），編碼型別化證據關係（支持、反對、限定條件、時間／適用性、權威性）。 |
| **反事實檢查（Counterfactual Checking）** | 在 KITE 中針對有限契約測試宣告的假設變體（硬上限為 `2` 項反事實變更與 `2,048` 個變體）。 |
| **確定性重播（Deterministic Replay）** | 重新驗證收據、Cortex 軌跡（`traceRoot`、`answerRoot`、`evidenceRoot`）或 `knolo-kite-world-1` 快照，以逐位元重現完全相同的結果。 |
| **領域包（Domain Packs，`review-required`）** | 內建於 `domains/` 的規則範本（合約、政策、維運），在人工審查前皆明確標示為尚未驗證。 |
| **Ed25519** | 現代橢圓曲線數位簽章演算法，供 Knolo Composition 產生精簡的證明信封。 |
| **EQL** | KIP-0018 定義的有界等值連結查詢機制，用於套件記錄之間的確定性連結。 |
| **失敗即封閉驗證（Fail-Closed Verification）** | 遇到截斷、位移錯誤、摘要不符或超出預算上限時立即拒絕，絕不靜默降級的完整性政策。 |
| **GraphRAG** | 結合知識圖譜的檢索增強生成架構；本文僅用於說明 `knolo-core` 並**無**與 GraphRAG 的正面對比基準。 |
| **ICP（Internet Computer）** | 去中心化運算平台，`packages/icp-canister`（`5.5.1`）提供相容性容器（不含 KAR、Cortex 或組合層）。 |
| **KAR（知識保證檢索）** | V6 確定性檢索層，回傳最小充分型別化證據集合（`SATISFIED` 或 `UNSATISFIED_EVIDENCE_REQUIREMENTS`）。 |
| **KIP（Knolo 改進提案）** | 編號規格文件（`KIP-0001`–`KIP-0029`），定義位元組格式、授權、同步、EQL、診斷、VQF-1 草案與交換膠囊。 |
| **KITE** | 選配的有限契約與反事實檢查層（`@knolo/core/kite`），僅輸出有界判定結果而非無界主張。 |
| **Knolo Cortex** | 運行於已掛載 V4/V5 套件之上的有界多輪推理式檢索迴圈（6.2.0），附帶可重播軌跡根摘要。 |
| **MCP（模型上下文協定）** | `@knolo/mcp` 用於向 AI 代理暴露唯讀釘選知識工具的標準工具呼叫協定。 |
| **RAG（檢索增強生成）** | 在推論時將檢索文件提供給 LLM 的模式；`knolo-core` 專注於確定性可驗證封裝，而非向量 RAG。 |
| **查詢收據（Receipt，`qr_...`／`sr_...`）** | 綁定查詢、`stateRoot`、`planRoot` 與 `resultRoot` 的本機稽核記錄；僅證明*檢索完整性*，不證明主張為真。 |
| **SHA-256** | 用於計算內容定址摘要並釘選不可變知識映像檔的密碼學雜湊函數。 |
| **`stateRoot`** | 在掛載前唯一識別 V5 知識映像檔精確內容的 SHA-256 根摘要。 |
| **`stdio`** | 標準輸入／輸出位元組串流，`@knolo/mcp` 藉此傳輸本機 JSON-RPC 工具呼叫。 |
| **VQF-1** | 實體壓縮規格草案（KIP-0027）；Phase 0 僅建立未壓縮基準（`payload ratio = 1`、`reduction = 0`）。 |

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES &amp; REFERENCES</span> <a href="https://github.com/HiveForensics-AI/knolo-core" target="_blank" rel="noopener noreferrer">HiveForensics-AI/knolo-core</a> · <a href="https://github.com/HiveForensics-AI/knolo-core/blob/main/plugins/knolo/skills/knolo/SKILL.md" target="_blank" rel="noopener noreferrer">plugins/knolo/skills/knolo/SKILL.md</a> · <a href="https://www.knolo.org/" target="_blank" rel="noopener noreferrer">knolo.org</a> · <a href="https://www.knolo.dev/" target="_blank" rel="noopener noreferrer">knolo.dev</a> · <a href="https://hub.knolo.dev/" target="_blank" rel="noopener noreferrer">Knolo Hub</a> · <a href="https://pypi.org/project/knolo/" target="_blank" rel="noopener noreferrer">PyPI knolo (5.6.0)</a> · <a href="https://www.hiveforensics.com/" target="_blank" rel="noopener noreferrer">Hive Forensics AI</a> · 儲存庫基準文件：<code>docs/kar/V6_PERFORMANCE.md</code>、<code>docs/kar/ceg-benchmarks.json</code>、<code>docs/VQF1_BENCHMARKS.md</code> 與 <code>docs/kite/BENCHMARK.md</code>。</p>
