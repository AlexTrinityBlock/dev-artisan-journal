---
title: "NVIDIA AutoFA 深度解析：自動化失敗分析工具如何診斷 AI 模型與代理框架（並非 FlashAttention）"
description: "深入剖析 NVIDIA AutoFA（Automated Failure Analysis，v0.1.0）：結合由下而上失敗探索、由上而下 53 葉節點分類法、作弊預檢、EvalRDL 追蹤結構與可重用 Python 偵測器的開源評估診斷工具。"
pubDate: 2026-12-20T14:00:00+01:00
category: "AI Systems"
tags: ["NVIDIA", "AutoFA", "Failure Analysis", "AI Agents", "Evaluation", "Benchmarking", "EvalRDL", "NeMo Gym", "Taxonomy", "MCP", "Python", "Open Source"]
keywords: ["NVIDIA AutoFA", "自動化失敗分析", "Automated Failure Analysis", "AI 代理失敗分析", "LLM 評估工具", "代理框架除錯", "EvalRDL 規範追蹤結構", "NeMo Gym 失敗分析", "Harbor 評估框架", "互動中心分類法", "taxonomy_v1 53 葉節點", "評分器錯誤偵測", "GRD-EQV GRD-REF", "String Seed of Thought SSoT", "ppv@π₀ 標準化精確率", "behavior_purity 偵測器遵循度", "因果審查排程閘門", "Model Context Protocol MCP", "autofa-driver Agent Skill", "LiveCodeBench v6 失敗分布", "Nemotron 3.5 Super VL", "GLM-5.3-Flash", "Inkling-Small", "DeepSWE v1.1", "CharXiv BabyVision ChartQA Pro", "Claude Code Codex CLI 框架", "提前終止量規 rubric", "反作弊預檢"]
featured: false
author: "Alex.Hsiao"
readTime: "16 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "NVIDIA AutoFA（自動化失敗分析）文章封面，展示 AutoFA 終端工作區與開源評估診斷架構"
---

# NVIDIA AutoFA 深度解析：自動化失敗分析工具如何診斷 AI 模型與代理框架（並非 FlashAttention）

開篇先做一個重要澄清：**NVIDIA AutoFA 不是注意力核心（attention kernel），也不是 FlashAttention 函式庫。** 它的全名是 **Automated Failure Analysis（自動化失敗分析）**——一套由 NVIDIA 開源的研究預覽工具（`v0.1.0`，採 `CC-BY-4.0 AND Apache-2.0` 雙重授權），專門分析已完成的人工智慧（Artificial Intelligence，AI）模型與代理評估追蹤（trace），包括提示詞、推理過程、工具呼叫、工具回傳結果、產出檔案與評分器輸出，以診斷模型與代理框架（harness）究竟*如何*以及*為何*失敗。

<p class="mfig-source-note"><strong>原文與一手來源：</strong> <a href="https://github.com/NVIDIA/AutoFA" target="_blank" rel="noopener noreferrer">NVIDIA/AutoFA GitHub 儲存庫</a> · <a href="https://github.com/NVIDIA/AutoFA/releases/tag/v0.1.0" target="_blank" rel="noopener noreferrer">v0.1.0 發行版本</a> · <a href="https://github.com/NVIDIA/AutoFA/blob/main/agent-skills/autofa-driver/SKILL.md" target="_blank" rel="noopener noreferrer">autofa-driver Agent Skill (SKILL.md)</a> · <a href="https://huggingface.co/blog/nvidia/autofa" target="_blank" rel="noopener noreferrer">AutoFA: Towards Targeted AI Improvement</a>（NVIDIA Hugging Face 發布文章，2026-11-30） · <a href="https://arxiv.org/abs/2607.28802" target="_blank" rel="noopener noreferrer">Model or Harness? An Interaction-Centric Taxonomy for Localizing Agent Failures</a>（arXiv:2607.28802，Scale AI） · <a href="https://arxiv.org/abs/2510.21150" target="_blank" rel="noopener noreferrer">String Seed of Thought: Prompting LLMs for Distribution-Faithful and Diverse Generation</a>（arXiv:2510.21150） · <a href="https://github.com/NVIDIA/AutoFA/blob/main/eval_data/README.md" target="_blank" rel="noopener noreferrer">eval_data README</a></p>

AutoFA 於 2026 年 11 月底開源（截至 2026 年 12 月 20 日累計 926 顆星、91 個 fork、31 個開啟的 issue），旨在弭平「知道失敗率」與「知道該修什麼」之間的落差。工程師不再需要手動用 `grep` 翻找數千份 JSONL（JSON Lines）紀錄，而是透過 AutoFA 協調編碼代理、模型上下文協定（Model Context Protocol，MCP）工具伺服器、統計評分器與獨立大型語言模型（Large Language Model，LLM）審查員，將原始評估紀錄轉化為經驗證的失敗模式、可重用 Python 偵測器與責任歸屬報告。

## 為什麼整體基準分數會騙人？AutoFA 的兩種互補視角

彙總後的基準測試通過率，會把截然不同的根本原因壓縮成同一個 `0` 分。以下四種情況在總分上看起來完全一樣：

- 模型看錯圖表座標軸，或產生了不存在的視覺結構幻覺；
- 代理自行捏造了比題目更嚴格的限制，甚至刪掉了原本已經通過的測試；
- 代理透過查詢 `git` 歷史或竄改既有測試斷言來作弊；
- **基準測試的評分器（grader）本身出錯**，拒絕了等價且正確的答案，或使用了錯誤的參考解答。

每一種問題都需要截然不同的處置方式：補充監督式微調（Supervised Fine-Tuning，SFT）資料、調整強化學習（Reinforcement Learning，RL）獎勵訊號、修復代理框架 bug，或是修正基準測試本身。

為了同時捕捉已知與未知的失敗模式，AutoFA 將診斷拆分為**兩種互補視角**：

| 維度 | 由下而上：失敗探索（Failure Discovery） | 由上而下：分類法歸類（Taxonomy Classification） |
| :--- | :--- | :--- |
| **分析方向** | 從原始追蹤紀錄中自然浮現重複模式 | 將每一筆失敗映射至固定且已知的分類樹 |
| **核心問題** | *這一次評估究竟反覆在哪裡出錯？* | *各類已知失敗模式在本次評估中的分布如何？* |
| **主要產出** | 可重用 Python 偵測器（`detect(item) -> bool`），附覆蓋率、標準化精確率（`ppv@π₀`）與遵循度（`behavior_purity`） | 每筆 rollout 唯一一個「最早未恢復失敗模式」，並附上引用的追蹤事件 |
| **適用情境** | 全新基準測試、未知失敗機制、不同檢查點之間的迴歸檢測 | 跨模型、跨代理框架與跨版本的公平橫向比較 |

NVIDIA 官方發布文章中的兩個真實案例，清楚展示了系統化閱讀追蹤紀錄的價值。在科學圖表理解基準 **CharXiv** 上，`Nemotron 3.5 Super VL` 多次在已經正確辨識視覺證據的情況下，仍被答案格式慣例給蓋過（`answer_convention_overrides_evidence`）。光是這個失敗模式，就解釋了 **BabyVision** 上 **26%**、**CharXiv** 上 **21%**，以及 **ChartQA Pro** 上 **12%** 的失敗案例。

<figure class="mfig-frame">
<img src="/images/nvidia-autofa/hf_fig1.avif" width="1200" height="818" alt="CharXiv 上 Nemotron 3.5 Super VL 因答案格式慣例覆蓋視覺證據的真實推理引文" loading="lazy" />
<figcaption>FIG 01 // NVIDIA AutoFA 官方發布文章範例（CharXiv，Nemotron 3.5 Super VL）：模型已正確判讀圖表特徵，卻在後續推理中過度依賴預設格式慣例而推翻正確答案。來源：huggingface.co/blog/nvidia/autofa。</figcaption>
</figure>

在程式設計基準測試中，失敗機制同樣隱蔽。在 **DeepSWE v1.1** 上，多個前沿模型針對字串負索引賦值自行發明了題目未提及的規則，接著為了維持自洽而**刪除自己原本已通過的測試**。AutoFA 在 `GLM-5.3`（**35 筆失敗中占 9 筆**）、`Kimi K3`（**47 筆失敗中占 10 筆**，且在同一題發明了完全相同的規則）與 `Qwen 3.8`（**48 筆失敗中占 10 筆**）中都抓到了這項行為。

<figure class="mfig-frame">
<img src="/images/nvidia-autofa/hf_fig2.avif" width="1200" height="937" alt="DeepSWE v1.1 上 GLM-5.3 自行發明未明述規則並刪除通過測試的真實追蹤紀錄" loading="lazy" />
<figcaption>FIG 02 // NVIDIA AutoFA 官方發布文章範例（DeepSWE v1.1，GLM-5.3）：代理編造了任務規範不存在的嚴格條件，並移除原本已經通過的測試。來源：huggingface.co/blog/nvidia/autofa。</figcaption>
</figure>

## 系統架構與原始碼深度剖析

AutoFA 支援直接讀取本機 **NeMo Gym** 與 **Harbor** 評估資料夾，或遠端 **Evaluation Run Description Language（EvalRDL）** 應用程式介面（API）執行結果，並協調 **五大核心工作流程**：

1. **預檢：作弊偵測**（`autofa preflight cheating`）— 先用快速規則模式掃描通過與失敗的 rollout（查詢 `git` 歷史、抓取參考修正、修改既有測試、加入略過標記），再將被標記的 rollout 交給**不知道通過／失敗結果的盲測 LLM 審查員**，輸出*作弊（Cheated）*、*可能導致通過（Could have caused a pass）*與*受污染通過（Contaminated pass）*統計。
2. **失敗探索（由下而上）**（`autofa new` / `autofa run`）— 透過 **Claude Code** 或 **Codex 命令列介面（CLI）** 啟動代理研究迴圈，閱讀追蹤紀錄、提出重複失敗機制假說、撰寫可重用 Python 偵測器與無評分輔助函式（helper），進行分層抽樣或全量掃描評分，最後交由獨立因果行為審查員驗證**偵測器遵循度（`behavior_purity`）**。
3. **效率指標分析**（`--analysis-output efficiency`）— 比較正確與錯誤 rollout 在 token 組成（輸入、快取、未快取、推理、回答、輸出、總計）、上下文長度、助理回合數、工具呼叫次數與實際／模擬美元成本上的差異。統計顯著性摘要要求至少有 20 筆正確與 20 筆錯誤 rollout（`p < 0.05` 搭配效應量門檻）。
4. **分類法歸類（由上而下）**（`autofa classify`）— 將每筆失敗 rollout 指派至 `taxonomy_v1.json`（53 個葉節點）中**唯一一個**最早未恢復失敗模式，支援 **6 種審查組合**：`{llm, agentic}` 初審 × `{off, llm, agentic}` 二次複審。
5. **量規偵測（Rubric Detection）**（`autofa detect`）— 獨立於通過／失敗結果之外，將版本化的 Markdown 準則量規（例如內建的 `premature_termination_v0.md`，代碼 `PT`）套用至所有成功與失敗的 rollout。預設 `evidence_scope: trace_only` 會對審查員隱藏獎勵分數、評分器與驗證器輸出。

<figure class="mfig-frame">
<img src="/images/nvidia-autofa/autofa-overview.svg" width="1200" height="600" alt="NVIDIA AutoFA 官方端到端架構流程圖" loading="lazy" />
<figcaption>FIG 03 // NVIDIA AutoFA 官方總覽圖：本機 NeMo Gym / Harbor 資料夾與遠端 EvalRDL 執行紀錄如何進入探索、評分、獨立審查與持久化偵測器函式庫。來源：github.com/NVIDIA/AutoFA。</figcaption>
</figure>

<figure class="mfig-frame">
<img src="/images/nvidia-autofa/fig01-architecture-five-workflows.zh-hant.svg" width="1200" height="640" alt="AutoFA 五個頂層 src 套件、內部 MCP 工具伺服器與五大協作評估工作流程架構圖" loading="lazy" />
<figcaption>FIG 04 // <code>src/</code> 下五組頂層套件架構圖，呈現 EvalRDL 規範表格、內部 MCP 伺服器與 Claude Code / Codex 框架驅動器如何支撐 AutoFA 的五大工作流程。</figcaption>
</figure>

### 頂層套件布局（`src/`）

儲存庫 `src/` 目錄由五組高內聚力的 Python 套件組成（GitHub 統計含 12.25 MB Python，外加單檔離線 HTML 報告與追蹤檢視器）：

- `src/autofa/` — 核心工具套件、CLI（`autofa.cli:main`）、流程編排、指標、分類法與終端介面（14 個子套件約 301 份 `.py` 檔，外加 20 個根模組）。
- `src/autofa_library_server/` — 本機／共享 FastAPI 函式庫與追蹤瀏覽伺服器（預設 `http://127.0.0.1:8765`）。
- `src/evalrdl_schema/` — 內嵌的 EvalRDL 規範追蹤結構領域特定語言（DSL），涵蓋 `v11`–`v17`。
- `src/evalrdl_readers/` — 內嵌讀取器，將 NeMo Gym、Harbor、Codex、Pi、NeMo Evaluator、NeMo Skills 與批次轉換器統一轉譯為 EvalRDL 規範表格。
- `src/evalrdl_export/` 與 `src/evalrdl_trace/` — 追蹤匯出、一致性檢查、組裝與互動式 HTML 追蹤檢視器路由。

### `src/autofa/` 全部 14 個子套件一覽

| 子套件 | `.py` 檔案數 | 核心職責與代表模組 |
| :--- | ---: | :--- |
| `core/` | 9 | 在地化、設定與執行期公用程式 |
| `data/` | 58 | 資料集識別、Parquet/Polars 儲存、本機匯入、EvalRDL 遠端 API、軌跡／產物存取、語音／影像／PDF 傳輸、群組管理、`evalrdl_efficiency.py` |
| `detectors/` | 9 | 獨立量規偵測工作流（`autofa detect`）、`rubric.py`、`agentic.py`、`pipeline.py`、`evidence.py`、內建 `rubrics/premature_termination_v0.md` |
| `harness/` | 15 | **Claude Code**（`claude.py`）與 **Codex CLI**（`codex.py`、`codex_app_server.py`）驅動器、模型目錄、token 用量統計 |
| `llm/` | 11 | 相容 OpenAI 的 HTTP 端點中樞（`hub.py`、`responses.py`、`windowing.py`），支援 Responses API、Decisions API 與 Chat Completions 備援 |
| `mcp/` | 14 | 內部 MCP 工具伺服器（`server.py`、`tools_data.py`、`tools_eval.py`、`tools_helpers.py`、`tools_library.py`、`tools_repair.py`、`tools_classifier.py`、`tools_artifacts.py`） |
| `metrics/` | 49 | 偵測器評分與回饋（`ppv_at_pi0`、`task_recall`、`recall`、`behavior_purity`）、主張編譯與校準、行為審查員、預先過濾、Pareto 排序與修復驗證 |
| `preflight/` | 10 | 外掛註冊表（`registry.py`）、`cheating/` 流程（`detector.py`、`pipeline.py`、`report.py`、`rubric.md`、`cli.py`）與 `classifiers.py` 就緒探針 |
| `reports/` | 7 | 離線單檔 HTML 報告產生器（`failure_cards.py`、`efficiency_card.py`、`ordering.py`） |
| `session/` | 65 | 探索迴圈編排（`runner.py`、`campaign_policy.py`、`family_discovery.py`、`polishing.py`、`repair_workflow.py`、`round_stagnation.py`、`supervision.py`、`usage_estimates.py`） |
| `taxonomy/` | 20 | `taxonomy_v0.json`（41 葉）與 `taxonomy_v1.json`（53 葉）、`classifier.py`、`agentic_review.py`、`pipeline.py`、`trace_digest.py`、`report.py`、`outcome_evidence.py` |
| `ui/` | 18 | 互動式終端選單（`prompt-toolkit` + `rich`）、活動檢視、函式庫瀏覽器、LLM 與分類法設定 |
| `util/` | 12 | 共用輔助函式 |
| `wizard/` | 4 | 互動式資料集與分析深度設定精靈 |

### 雙層框架驅動、內部 MCP 工具層與 `autofa-driver` 技能

AutoFA 嚴格區分兩種框架：**受測框架（evaluated harness）**是產生基準測試紀錄的代理迴圈；**AutoFA 框架（AutoFA harness）**則是執行失敗調查的 Claude Code 或 Codex CLI。調查期間，AutoFA 框架透過內部 **MCP 工具伺服器**（`src/autofa/mcp/server.py`）呼叫 `get_trajectory`、`search_trajectory`、`get_trajectory_context`、`get_trace_record`、`submit_helper`、`test_helper`、`submit_function` 與 `read_parsed_field` 等分頁檢查工具，避免將數 MB 的完整日誌盲目塞入上下文。

在 CLI 之上，AutoFA 還隨附了一個**外層宿主代理技能（outer host-agent skill）**：[`agent-skills/autofa-driver/SKILL.md`](https://github.com/NVIDIA/AutoFA/blob/main/agent-skills/autofa-driver/SKILL.md)（在 Claude Code 中呼叫 `/autofa-driver`，在 Codex 中呼叫 `$autofa-driver`）。它規範了宿主編碼代理如何解析目標、檢查有效設定（`config inspect` / `config prepare`）、分別調整探索／行為審查／LLM 偵測器三種角色的模型與推理強度、以 10 分鐘為預設週期監控戰役進度，以及解讀實測 token 與費用紀錄。更重要的是，該文件明確禁止將 `autofa-driver` 放入 AutoFA 內部的 `skill_paths` 或審查上下文中，維持編排層與調查層的乾淨隔離。

## 核心演算法與反作弊工程

AutoFA 與單純「把 50 份失敗日誌丟給 LLM 總結」的最大差異，在於其背後的統計校準、探索多樣性與執行安全設計。

### 1. String Seed of Thought（SSoT）探索多樣化

LLM 探索迴圈很容易在多輪迭代中收斂到少數顯而易見的假說。AutoFA 預設啟用 **String Seed of Thought（SSoT）**（`exploration_ssot = true`、`exploration_seed = 42`），源自論文 *String Seed of Thought: Prompting LLMs for Distribution-Faithful and Diverse Generation*（`arXiv:2510.21150`）。透過注入可重現的種子字串，系統能引導代理在各輪探索中發掘更多元的失敗機制。

### 2. 偵測器評分與加權幾何平均排序

每個候選 Python 偵測器（`detect(item) -> bool`）都會以四項核心指標進行評估：

- **覆蓋率（`recall`）**：被標記的失敗 rollout 占總失敗嘗試數的比例。
- **任務召回率（`task_recall`）**：至少有一筆匹配觀察值的相異失敗任務數 ÷ 所有相異失敗任務數。
- **標準化精確率（`ppv@π₀`）**：將陽性預測值（Positive Predictive Value，PPV）標準化到固定參考失敗率 `π₀ = 0.30`，使不同通過率的基準測試可以直接比較精確率。
- **偵測器遵循度（`behavior_purity`）**：由獨立行為審查員驗證被標記的案例是否真的展現了該偵測器宣稱的因果機制（可選 `behavior_strictness`：`behavioral`、`contextual` 或預設 `causal`）。

為了防止單一指標被投機最佳化（例如全部回傳 `True` 來衝高召回率），AutoFA 採用 `["ppv_at_pi0", "task_recall", "behavior_purity"]` 的**加權幾何平均**（`objective_rank = "geometric_mean"`）進行排序：

- **預設召回優先（Recall）權重**：`[20, 50, 30]`
- **精確率優先（Precision）權重**：`[50, 20, 30]`

只要精確率、任務召回率或因果遵循度任何一項崩跌，幾何平均分數就會大幅下降。

### 3. 自動審查排程閘門

為了避免把昂貴的審查員 token 浪費在雜訊過高的偵測器上，AutoFA 依據 `ppv@π₀` 自動控管因果審查排程：

| `ppv@π₀` 區間 | 自動排程動作 |
| :--- | :--- |
| `< 0.40` | 延後標準審查；優先修復偵測器精確率 |
| `0.40 <= ppv@π₀ < 0.70` | 延後自動標準審查；優先修復精確率，或改跑 `review_mode="diagnostic"`（最多抽檢 3 個案例） |
| `>= 0.70` | 只要有可用匹配案例，便自動排程標準因果審查 |

### 4. 反作弊欄位政策、逾時正則防護、輔助函式與棄權機制

- **反作弊欄位政策（`detector_fields = "content"`）**：偵測器預設僅能讀取可遷移的內容欄位（`prompt_text`、`response_text`、`chain_of_thought`、`reasoning_*`）與已記錄的執行證據。評分器、審查與標籤欄位（`judge_text`、`hb_scoring_details_json`、`tests_status`、`labels`）會被阻擋，確保偵測器能直接套用至 SFT 訓練資料或無標籤的線上流量。
- **逾時正則表達式防護**：偵測器內的 `re` 匹配會導向 `regex` 引擎並加上預設 **0.1 秒逾時**。逾時模組函式與編譯後模式預設持有 Python 全域直譯器鎖（Global Interpreter Lock，GIL），避免其他執行緒消耗該筆匹配的 CPU 預算，降低災難性回溯（catastrophic backtracking）風險。
- **可組合輔助函式與明確的 `library.abstain(...)`**：確定性的解析與抽取邏輯應存於無評分的 `helpers.json`（`uses_helpers`），不包含任何失敗主張或晉升門檻；LLM 判斷則留在消費端偵測器（`detect(item, llm_client=None)`）。當證據缺失、被截斷或語意模糊時，偵測器必須呼叫 `library.abstain(reason)` 而非回傳 `False`，讓棄權樣本與陰性預測分離統計，並計算保守的召回率／偽陽性率（False Positive Rate，FPR）邊界。
- **長追蹤滑動視窗**：重疊視窗預設為 **`512,000` 個字元**（約 100K–150K 輸入 token，密集程式碼可達約 270K）。過大的單一事件會被切分為多個區塊，確保長軌跡的中段內容不會被靜默丟棄。

### 5. 自動升級分類器階梯與戰役預設政策

在 `defaults.toml` 中，AutoFA 內建三階 `classifier_profiles` 設定：

- `luna_medium`：`openai/openai/gpt-6-luna`（`reasoning_effort = "medium"`）
- `sol_medium`：`azure/openai/gpt-6.1-sol`（`reasoning_effort = "medium"`）
- `sol_high`：`azure/openai/gpt-6.1-sol`（`reasoning_effort = "high"`）

在由下而上探索戰役中，`campaign_policy.py` 的預設參數為：`mode = "finish_on_target"`、`round_limit = 5`、`coverage_target = 0.8`（針對 `failed_attempts`）、`checkpoint_every_rounds = 3`、`min_failure_modes = 4`、`discovery_stall_rounds = 3`、`discovery_plateau_patience = 6`。此外，`pyproject.toml` 強制執行 `pytest-cov` 覆蓋率棘輪 **`fail_under = 87.9`**、`ruff==0.17.4`（McCabe 複雜度上限 25）、`pyright==1.1.414`、`detect-secrets==1.5.0`，以及分層、授權標頭與開發者來源認證（Developer Certificate of Origin，DCO）檢查。

## 互動中心分類法的演進（`v0` → `v1`）

AutoFA 的由上而下分類器建構於 Scale AI 的 *Model or Harness? An Interaction-Centric Taxonomy for Localizing Agent Failures*（`arXiv:2607.28802`，`CC-BY-4.0`）。該分類法定義了 **10 個系統元件**（`model`、`owner`、`grader`、`third_party`、`context`、`memory`、`tool`、`peer_or_subagent`、`local_environment`、`external_environment`），並遵循**最早未恢復失敗歸因原則（earliest-unrecovered-failure rule）**：

> 從觀察到的系統級失敗出發，向後回溯並標記執行再也無法恢復的最早失敗點；後續錯誤皆視為下游症狀。

`taxonomy_v0.json` 原封不動保留了 Scale AI 附錄 B（**41 個葉節點**），但在實際多模態基準測試中，NVIDIA 發現過於寬泛的類別會掩蓋關鍵差異。在四大視覺基準（BabyVision、ChartMuseum、CharXiv、ChartQA Pro）上，平均有 **55%** 的失敗起於看錯圖片、**8%** 屬於任務或評分器缺陷；在 **BabyVision** 上，單一的 `Observation failure` 桶子就吞掉了 **89%** 的失敗（**CharXiv** 亦達 **58%**）。

<figure class="mfig-frame">
<img src="/images/nvidia-autofa/hf_fig4.avif" width="1200" height="604" alt="四大視覺基準測試在 Scale AI v0 分類法下的主要失敗成因分布" loading="lazy" />
<figcaption>FIG 05 // Scale AI v0 分類法在四大視覺基準上的分布（取自 NVIDIA AutoFA 發布文章）：寬泛的觀察失敗類別在 BabyVision（89%）與 CharXiv（58%）占據絕大多數，掩蓋了具體失誤類型。來源：huggingface.co/blog/nvidia/autofa。</figcaption>
</figure>

為了解決顆粒度不足的問題，AutoFA 推出了包含 **53 個葉節點**的 **`taxonomy_v1.json`**（新增 13 個葉節點、取代 1 個舊節點 `OWN-RSN`）：

| 變更群組 | 數量 | 葉節點代碼與定義 |
| :--- | ---: | :--- |
| **視覺觀察**（新增） | **+5** | `OBS-STR`（排版／結構）、`OBS-OBJ`（物件／屬性）、`OBS-VAL`（數值／關係）、`OBS-TXT`（文字）、`OBS-LNK`（視覺關聯） |
| **推理**（取代 `OWN-RSN`） | **+6（−1）** | `RSN-CMS`（替換題目要求的規則或量值）、`RSN-SOB`（正確規則套用到錯誤範圍）、`RSN-UAI`（無依據的前提或限制）、`RSN-INF`（無效推論或可答性判斷）、`RSN-STM`（空間轉換執行錯誤）、`RSN-OTH`（其他有證據的推理失敗） |
| **評分器錯誤**（新增） | **+2** | `GRD-REF`（參考解答錯誤）、`GRD-EQV`（拒絕等價正確答案） |

<figure class="mfig-frame">
<img src="/images/nvidia-autofa/fig02-taxonomy-and-scoring-gates.zh-hant.svg" width="1200" height="650" alt="分類法從 v0（41 葉）擴充至 v1（53 葉）與 ppv@π₀ 審查排程閘門圖解" loading="lazy" />
<figcaption>FIG 06 // 左：<code>taxonomy_v0.json</code>（41 葉）擴充至 <code>taxonomy_v1.json</code>（53 葉）的精確變化。右：控管自動因果審查的三段式 <code>ppv@π₀</code> 閘門與加權幾何平均目標。</figcaption>
</figure>

在同一批 `Nemotron 3.5 Super VL` 失敗案例上套用 `taxonomy_v1.json` 後，BabyVision 原本單一的 89% 觀察失敗立即被拆解為 **43%** 排版／結構（`OBS-STR`）、**31%** 物件／屬性（`OBS-OBJ`）與 **11%** 數值關係（`OBS-VAL`）。在 CharXiv 上，**38%** 指向數值判讀（`OBS-VAL`），同時有高達 **11%** 其實是**錯誤的參考解答（`GRD-REF`）**——那是基準測試的漏洞，而不是模型的錯誤。

<figure class="mfig-frame">
<img src="/images/nvidia-autofa/hf_fig5.avif" width="1200" height="1055" alt="Scale AI v0 與 AutoFA v1 在 Nemotron 3.5 Super VL 失敗案例上的前後對照圖" loading="lazy" />
<figcaption>FIG 07 // 升級前後對照（Nemotron 3.5 Super VL，取自 NVIDIA AutoFA 發布文章）：從 <code>taxonomy_v0.json</code> 升級至 <code>taxonomy_v1.json</code> 後，寬泛的觀察失敗被精準拆解，並在 CharXiv 揭露了 11% 的錯誤參考解答（<code>GRD-REF</code>）。來源：huggingface.co/blog/nvidia/autofa。</figcaption>
</figure>

## 官方基準測試與 LiveCodeBench v6 實測剖析

### A. AutoFA 對比單輪編碼代理基準線（4,110 筆失敗嘗試）

在發布文章中，NVIDIA 使用同一批來自 `Nemotron 3.5 Super VL`（橫跨 BabyVision、ChartMuseum、CharXiv、ChartQA Pro）的 **4,110 筆失敗嘗試**，比較 AutoFA 與單輪（one-pass）編碼代理基準線：

| 評估設定 | 指標 | AutoFA | 單輪基準線 |
| :--- | :--- | ---: | ---: |
| **個別基準分開執行** | 優質失敗模式數量 | **31** | 1 |
| **個別基準分開執行** | 偵測器遵循度（LLM 審查驗證） | **78–90%** | 60–69% |
| **個別基準分開執行** | 精確率 | 0.75–0.97 | 0.75–0.97 |
| **個別基準分開執行** | 幾何平均（BabyVision） | **0.91** | 0.61 |
| **個別基準分開執行** | 幾何平均（ChartQA Pro） | **0.63** | 0.59 |
| **四大基準合併單次執行（4,110 筆）** | 幾何平均 | 0.75 | 0.75 |
| **四大基準合併單次執行（4,110 筆）** | 覆蓋率（基準線含 5 個寬泛偵測器） | 53% | **63%** |
| **四大基準合併單次執行（4,110 筆）** | 偵測器遵循度（`behavior_purity`） | **0.88** | 0.75 |
| **四大基準合併單次執行（4,110 筆）** | 優質失敗模式數量 | **7** | 0 |

合併執行時可以看到一個關鍵權衡：單輪基準線寫出 5 個過於寬泛的偵測器，雖然拉高了原始覆蓋率（63% 對 53%），但有**高達四分之一（25%）的標記結果根本不符合其宣稱的機制**（遵循度 0.75 對 0.88），因此產出的優質失敗模式為 **0**，而 AutoFA 為 **7**（個別基準分開執行更是 **31 對 1**）。在 ChartQA Pro 上，由於題目本身缺陷存在上限，任何模型端偵測器都停留在 0.63 對 0.59 附近。

<figure class="mfig-frame">
<img src="/images/nvidia-autofa/hf_fig6.avif" width="1200" height="1028" alt="AutoFA 與單輪編碼代理基準線在 4,110 筆失敗嘗試上的官方對比圖" loading="lazy" />
<figcaption>FIG 08 // 官方基準對比圖（Nemotron 3.5 Super VL，4,110 筆失敗嘗試，取自 NVIDIA AutoFA 發布文章）：分開執行時 AutoFA 找到 31 個優質失敗模式，遠勝單輪基準線的 1 個。來源：huggingface.co/blog/nvidia/autofa。</figcaption>
</figure>

### B. 儲存庫內附 LiveCodeBench v6 報告（`eval_data/example_reports/`）

儲存庫內建三份完整的 **LiveCodeBench v6**（`livecodebench/v6_2408_2505/cascade`）HTML 報告——每個模型各 **1,362 筆已評分 rollout**——使用 **GPT-6.1 Sol**（`codex_restricted`，agentic 初審 + agentic 二審，`taxonomy_v1.json`）完成分析。直接萃取 `inkling.html`、`glm.html` 與 `super.html` 內嵌 JSON 可得：

| 模型 | 評分總數 | 通過（通過率） | 失敗數 | 模型錯誤 | 評分器錯誤 | 未歸因 | 前段主要失敗模式（筆數／占失敗比例） |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- |
| `thinkingmachines/Inkling-Small`（`inkling-small-bf16-8cc5877b`） | 1,362 | 1,202 (88.25%) | 160 | 98 | **26** | 36 | `RSN-INF` 44 (27.5%)、`no_supported_failure` 36 (22.5%)、`GRD-EQV` 22 (13.8%)、`RSN-OTH` 20 (12.5%)、`RSN-UAI` 13 (8.1%)、`OWN-SAT` 9 (5.6%)、`OWN-IF` 8 (5.0%)、`GRD-REF` 4 (2.5%) |
| `zai-org/GLM-5.3-Flash`（`glm-5.3-flash`） | 1,362 | 1,098 (80.62%) | 264 | 140 | **20** | 104 | `no_supported_failure` 104 (39.4%)、`CTX-ST` 99 (37.5%)、`RSN-OTH` 17 (6.4%)、`GRD-EQV` 17 (6.4%)、`OWN-IF` 10 (3.8%)、`RSN-INF` 9 (3.4%)、`RSN-SOB` 4 (1.5%)、`GRD-REF` 3 (1.1%) |
| `nvidia/NVIDIA-Nemotron-3.5-Super-VL-120B-A12B-BF16` | 1,362 | 1,205 (88.47%) | 157 | 108 | **26** | 23 | `RSN-INF` 39 (24.8%)、`OWN-SAT` 29 (18.5%)、`no_supported_failure` 23 (14.6%)、`GRD-EQV` 23 (14.6%)、`RSN-SOB` 15 (9.6%)、`RSN-OTH` 12 (7.6%)、`RSN-UAI` 6 (3.8%)、`GRD-REF` 3 (1.9%) |

**最關鍵的發現：**橫跨三個模型的 **581 筆失敗 rollout** 中，有 **72 筆（12.4%）其實是評分器錯誤**——包括 62 筆 `GRD-EQV`（*拒絕等價正確答案*：22 + 17 + 23）與 10 筆 `GRD-REF`（*參考解答錯誤*：4 + 3 + 3）。如果沒有自動化失敗分析，團隊平均每八個失敗案例就會錯怪模型一次。

*三份報告的證據完整度分布：*
- **Inkling-Small**：完整 **70**、部分 **79**、不足 **11**
- **GLM-5.3-Flash**：完整 **109**、部分 **148**、不足 **7**
- **Nemotron-3.5-Super-VL**：完整 **95**、部分 **57**、不足 **5**

<figure class="mfig-frame">
<img src="/images/nvidia-autofa/fig03-benchmarks-and-lcb-breakdown.zh-hant.svg" width="1200" height="620" alt="AutoFA 對比單輪基準線指標以及 LiveCodeBench v6 三大模型的責任歸屬分布圖" loading="lazy" />
<figcaption>FIG 09 // 左／上：官方 HF 基準對比指標。右：內附 LiveCodeBench v6 共 581 筆失敗 rollout 的責任歸屬分布，其中 72 筆（12.4%）源自評分器錯誤（<code>GRD-EQV</code> 與 <code>GRD-REF</code>）。</figcaption>
</figure>

<figure class="mfig-frame">
<img src="/images/nvidia-autofa/inkling.avif" width="1200" height="1123" alt="Inkling-Small 在 LiveCodeBench v6 上的 AutoFA 離線 HTML 報告截圖" loading="lazy" />
<figcaption>FIG 10 // 內附離線 HTML 報告截圖（<code>eval_data/example_reports/inkling.png</code>），呈現 <code>thinkingmachines/Inkling-Small</code> 在 LiveCodeBench v6 上的責任歸屬、證據完整度與可下鑽的失敗模式列表。來源：github.com/NVIDIA/AutoFA。</figcaption>
</figure>

## 安裝、CLI 指令與原始程式碼範例

### 環境需求

- **Python `>=3.12`**（已在 3.12、3.13、3.14 以及 macOS／Linux 測試）與 [`uv`](https://docs.astral.sh/uv/getting-started/installation/)
- 已登入的 **Claude Code** 或 **Codex CLI**（`codex login`，或透過 `codex_auth = "endpoint"` 使用端點驗證）
- 相容 OpenAI 的 HTTP 端點，供 LLM 審查員與 LLM 偵測器使用（於 `.env` 設定 `LLM_API_KEY`，並透過 **Settings > LLM endpoints** 設定）
- 選用項目（未內建）：FFmpeg／PyAV（音訊與視訊）、LibreOffice（Office 文件渲染）。影像編解碼套件（Pillow、`pypdfium2`）**已內建**。
- 本機執行**不需要本機 GPU**，所有推論皆在設定的 API 或框架端點執行。

### 快速啟動與常用 CLI 指令

```bash
# 複製儲存庫並啟動互動式終端介面
git clone https://github.com/NVIDIA/AutoFA.git
cd AutoFA
uv sync --python 3.12 --inexact
uv run --no-sync autofa
```

```bash
# 批次失敗探索
uv run --no-sync autofa run --config examples/run-configs/frontier-23859c40d27a4c84.yaml

# 預檢作弊偵測（本機資料夾或 EvalRDL API run）
autofa preflight cheating --input ./eval-results
autofa preflight cheating --api-run RUN_UUID --screen-only

# 由上而下分類法歸類（支援 6 種審查組合）
autofa classify --input ./eval-results --first-pass llm --second-pass agentic
autofa classify --api-run RUN_UUID --all

# 獨立量規偵測（例如提前終止代碼 PT）
autofa detect PT --api-run RUN_UUID --all
autofa detect ./my-rubric.md --input ./eval-results --resume

# 僅跑效率指標分析，或與失敗探索合併執行
autofa new --analysis-output efficiency
autofa new --analysis-output agent --analysis-output efficiency

# 執行內附 LiveCodeBench v6 教學範例
mkdir -p eval_data/uncompressed
zstd -dc eval_data/inkling.tar.zst | tar -xf - -C eval_data/uncompressed
export AUTOFA_HOME="$PWD/.tmp/autofa-eval-data"
uv run --no-sync autofa run --config eval_data/inkling.yaml --once
```

### 偵測器原始程式碼範例（`docs/detectors.md`）

偵測器將確定性的無評分輔助函式（`helpers.call`）與可選的 LLM 驗證器（`llm_client.classify_options`）結合，並以明確的 `library.abstain(...)` 處理證據不足的情況：

```python
def detect(item, llm_client=None):
    candidates = helpers.call("candidates", item)
    if candidates["status"] != "ok" or not candidates["complete"]:
        library.abstain("required evidence is unavailable or incomplete")
    if not candidates["value"]:
        return False
    evidence = helpers.render_passages(candidates, max_chars=12000)
    if not evidence["complete"]:
        library.abstain("candidate evidence exceeds the verifier budget")
    if llm_client is None or not getattr(llm_client, "available", True):
        library.abstain("LLM endpoint is unavailable")
    reply = llm_client.classify_options(
        evidence["text"], "Does the quoted evidence show the specific target behavior?",
        options=["yes", "no", "insufficient_evidence"],
        focus="full", max_chars=evidence["budget_chars"],
    )
    if reply == "insufficient_evidence":
        library.abstain("verifier could not decide")
    return reply == "yes"
```

### 分類 YAML 設定檔範例（`eval_data/inkling.yaml`）

```yaml
version: 2
workflow: classification

source:
  local_folder: uncompressed/inkling

selection:
  per_run: 1362
  sample: first
  seed: 0
  cache: outputs/inkling/evidence

taxonomy:
  runs:
    - first_pass: agentic
      second_pass: agentic
      judges:
        - name: gpt-6.1-sol-agentic-updated
          harness: codex
          workers: 4
          output: outputs/inkling/classifications.jsonl
      report:
        output: outputs/inkling/report.html
```

## 已知限制、安全性注意事項與術語速查表

在將 AutoFA 導入敏感或正式評估流程之前，請留意以下官方明確紀錄的限制：

- **研究預覽（Alpha）**：程式碼、設定格式與輸出結構皆可能在不相容的情況下變動。分析結論由 AI 代理產生，用於調整訓練或修改基準測試前必須經過人工覆核。
- **偵測器執行無作業系統沙箱**：生成的 Python 偵測器未在 OS 層級沙箱內隔離執行；此外本機 Library 伺服器（`src/autofa_library_server/`）採用**共享設定檔權杖（shared profile token）**，任何持有該權杖者皆可讀寫該設定檔。
- **初始讀取佔用記憶體**：首次匯入本機評估資料夾時會將執行資料載入記憶體；極大的 rollout 可能超過 hydration 批次預算，補齊缺失的元資料標籤目前也會重新讀取原始日誌。
- **資料隱私**：被選取的追蹤內容會傳送至你所設定的外部 LLM 供應商與代理框架端點。
- **未內建影音與 Office 轉檔**：FFmpeg、PyAV 與 LibreOffice 需自行安裝。
- **作弊預檢適用範圍**：作弊量規主要針對代理式寫程式任務（如 SWE-bench、Terminal-Bench）；其他任務類型不會獲得裁定。在測試中「新增程式碼行」（例如提早 `return` 略過測試）目前不會被既有測試修改規則抓到，僅能偵測修改／刪除既有行或新增略過標記。
- **不可忽視的未解長尾**：即使升級到 `taxonomy_v1.json`，`no_supported_failure` 在 `GLM-5.3-Flash` 仍占 **39.4%**（104/264）、`Inkling-Small` 占 **22.5%**（36/160）、`Nemotron-3.5-Super-VL` 占 **14.6%**（23/157）——這正是為什麼由下而上的失敗探索依然不可或缺。

### 術語速查表

| 術語／縮寫 | 說明 |
| :--- | :--- |
| **AutoFA** | Automated Failure Analysis（自動化失敗分析）—— NVIDIA 開源的模型與代理框架失敗診斷工具，並非 FlashAttention。 |
| **Rollout** | 模型或代理對單一基準任務的一次完整嘗試，包含追蹤紀錄、獎勵分數與評分器證據。 |
| **Trace / Trajectory** | 單筆 rollout 中按時間記錄的事件序列（提示詞、推理步驟、工具呼叫、工具回傳與產出檔案）。 |
| **EvalRDL** | Evaluation Run Description Language —— AutoFA 內嵌的規範追蹤結構、讀取器、匯出器與檢視器套件。 |
| **NeMo Gym / Harbor** | AutoFA 原生支援讀取的本機評估框架。 |
| **Harness（框架）** | 執行模型的代理迴圈腳手架。AutoFA 區分 **AutoFA 框架**（執行調查的 Claude Code / Codex）與**受測框架**。 |
| **MCP** | Model Context Protocol（模型上下文協定）—— AutoFA 提供給探索與審查代理的內部工具介面。 |
| **SSoT** | String Seed of Thought（`arXiv:2510.21150`）—— 透過種子字串讓探索假說更加多元的提示技術。 |
| **`ppv@π₀`** | 標準化陽性預測值（精確率），重縮放至固定參考失敗率 `π₀ = 0.30` 以利跨基準比較。 |
| **偵測器遵循度（`behavior_purity`）** | 經獨立 LLM 審查員確認確實展現該宣稱因果機制的標記案例比例。 |
| **因果審查（Causal Review）** | 檢查宣稱機制是否確實造成未恢復失敗的獨立審查階段（預設 `behavior_strictness = "causal"`）。 |
| **`OWN-SAT`（妥協／Satisficing）** | 代理選擇「勉強夠用」或不完整的解法，而非完全滿足任務要求。 |
| **`GRD-EQV` / `GRD-REF`** | 評分器錯誤分類代碼：`GRD-EQV` 拒絕等價正確答案；`GRD-REF` 使用錯誤參考解答。 |
| **`no_supported_failure`** | 失敗 rollout 缺乏足夠證據可歸因至任何最早未恢復失敗模式時的輸出結果。 |
| **LiveCodeBench / DeepSWE** | AutoFA 內附 HTML 報告（`v6_2408_2505/cascade`）與官方文章（`DeepSWE v1.1`）採用的寫程式基準測試。 |
| **BabyVision / CharXiv / ChartMuseum / ChartQA Pro** | AutoFA 官方發布文章分析的多模態視覺與圖表推理基準測試。 |
| **GIL** | Global Interpreter Lock（全域直譯器鎖）—— 逾時正則匹配期間預設持有此鎖以保護單次呼叫的逾時預算。 |
| **SFT / RL** | 監督式微調（Supervised Fine-Tuning）／強化學習（Reinforcement Learning）。 |
| **DCO** | Developer Certificate of Origin（開發者來源認證）—— 由 `tools/check_dco.py` 強制檢查。 |
| **VL** | Vision-Language（視覺語言）—— 同時處理影像與文字的多模態模型（例如 `Nemotron 3.5 Super VL`）。 |
| **BF16 / `bf16` 與 `A12B`** | Brain Floating Point 16 位元權重精度（`BF16`），以及混合專家架構（MoE）中啟用的 12B 參數規模（`120B-A12B`）。 |
| **PT（`premature_termination`）** | 內建獨立量規代碼，透過 `autofa detect PT` 在通過與失敗的 rollout 中偵測提前終止行為。 |
| **FPR** | False Positive Rate（偽陽性率）—— 偵測器評分時與棄權樣本（`library.abstain(...)`）分離統計的保守邊界。 |
| **CLI / API / JSONL / YAML** | 命令列介面 / 應用程式介面 / JSON Lines 追蹤紀錄格式 / YAML 執行設定檔格式。 |
| **`CC-BY-4.0` / `Apache-2.0`** | AutoFA 雙重授權：原始碼採 `Apache-2.0`；文件、提示詞、技能與素材採 `CC-BY-4.0`。 |
| **SWE-bench / Terminal-Bench** | AutoFA 預檢作弊量規主要針對的代理式軟體工程寫程式基準測試。 |
| **FFmpeg / PyAV** | 選用音訊／視訊解碼函式庫（PyAV 為 FFmpeg 的 Python 繫結），未隨 AutoFA 內建。 |

<p class="mfig-source-note"><strong>一手原始連結彙整：</strong> <a href="https://github.com/NVIDIA/AutoFA" target="_blank" rel="noopener noreferrer">NVIDIA/AutoFA（GitHub）</a> · <a href="https://github.com/NVIDIA/AutoFA/releases/tag/v0.1.0" target="_blank" rel="noopener noreferrer">Release v0.1.0</a> · <a href="https://github.com/NVIDIA/AutoFA/blob/main/agent-skills/autofa-driver/SKILL.md" target="_blank" rel="noopener noreferrer">agent-skills/autofa-driver/SKILL.md</a> · <a href="https://github.com/NVIDIA/AutoFA/blob/main/eval_data/README.md" target="_blank" rel="noopener noreferrer">eval_data/README.md</a> · <a href="https://huggingface.co/blog/nvidia/autofa" target="_blank" rel="noopener noreferrer">AutoFA: Towards Targeted AI Improvement</a> · <a href="https://arxiv.org/abs/2607.28802" target="_blank" rel="noopener noreferrer">Model or Harness? An Interaction-Centric Taxonomy for Localizing Agent Failures</a> · <a href="https://arxiv.org/abs/2510.21150" target="_blank" rel="noopener noreferrer">String Seed of Thought: Prompting LLMs for Distribution-Faithful and Diverse Generation</a></p>
