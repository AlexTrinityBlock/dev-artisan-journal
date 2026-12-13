---
title: "Grafana 開源權重 AI 模型深度解析：O11y-1 Flash 與 Gavel-1 決策裁判家族"
description: "深入剖析 Grafana Labs 推出的開源權重 AI 模型：專為可觀測性 Agent 打造的 27B 視覺語言模型 O11y-1 Flash（o11y-bench 1.1 達 81.3% Pass^3），以及免生成文本的非因果決策裁判家族 Gavel-1（含 Gavel-1、Gavel-1 Flash 5B、Gavel-1 Nano 2B），涵蓋 LoRA/KL 訓練配方、FP8 區塊量化與 vLLM + mcp-grafana 部署實戰。"
pubDate: 2026-12-12T08:48:34+01:00
category: "AI Engineering"
tags: ["Grafana", "Open-Weight Models", "Observability", "AI Agents", "vLLM", "MCP"]
author: "Alex.Hsiao"
readTime: "11 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "Grafana AI 模型官方主視覺，呈現 O11y-1 Flash 與 Gavel-1 可觀測性拓撲結構"
---

2026 年 12 月 10 日，Grafana Labs 正式發表第一代專為可觀測性與 AI Agent 評估打造的模型家族，分為兩條互補路線：**O11y-1 Flash** 是採用 Apache 2.0 授權的 27B 開源權重視覺語言模型，讓開發者在自有基礎設施上執行可觀測性任務；**Gavel-1** 則是專為「審查 AI Agent 對話紀錄」設計的非因果（noncausal）決策模型家族，不生成任何多餘文字即可判斷 Agent 是否真正完成使用者交付的任務。這兩套模型共同解決了生產級 Agentic 工程的兩大核心難題：**穩定執行複雜工具呼叫**，以及**低成本、不外洩資料地驗證執行品質**。

<p class="mfig-source-note"><strong>原始資料來源：</strong> <a href="https://grafana.com/ai/models/" target="_blank" rel="noopener noreferrer">Grafana AI Models Hub</a> · <a href="https://grafana.com/blog/introducing-grafana-o11y-1-flash/" target="_blank" rel="noopener noreferrer">Introducing Grafana O11y-1 Flash: an open weight model for OSS observability</a> · <a href="https://grafana.com/blog/introducing-gavel-1/" target="_blank" rel="noopener noreferrer">Introducing Grafana Gavel-1: a decision model for observing your AI agents in Grafana Cloud and beyond</a> · <a href="https://huggingface.co/grafanalabs/o11y-1-flash" target="_blank" rel="noopener noreferrer">grafanalabs/o11y-1-flash (Hugging Face)</a> · <a href="https://huggingface.co/grafanalabs/gavel-1-flash" target="_blank" rel="noopener noreferrer">grafanalabs/gavel-1-flash (Hugging Face)</a></p>

## 雙迴圈架構：執行（Action）與裁判（Judgement）

多數團隊在建置可觀測性 Agent 時，往往同時依賴通用型商業前沿模型 API 來處理**任務執行**（撰寫 PromQL/LogQL、建立儀表板、關聯 Tempo Trace）與**品質評估**（以 LLM-as-a-judge 審查對話紀錄）。這種做法很快會遇到雙重瓶頸：較小的通用模型在多步驟 Grafana 工具鏈中容易出錯，而用商業前沿模型全面審查 100% 的生產會話紀錄，不僅成本高昂，還會把包含系統拓撲與日誌的敏感遙測資料傳送至第三方環境。

Grafana Labs 將問題拆解為兩個專精的模型家族，構成完整的閉環運作架構：

<figure class="mfig-fig">
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 340" width="800" height="340" role="img" aria-label="連接 O11y-1 Flash 執行迴圈與 Gavel-1 評估迴圈的雙迴圈架構圖" style="background:#F0EFEB;font-family:Inter,system-ui,-apple-system,sans-serif;width:100%;height:auto;display:block">
    <defs>
      <marker id="gfm-arr" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M1,1.5 L7,4 L1,6.5" fill="none" stroke="#1C1C1A" stroke-width="1.2" stroke-linejoin="round"/>
      </marker>
    </defs>
    <rect x="16" y="16" width="768" height="308" fill="none" stroke="#DEDDD6" stroke-width="0.8"/>
    <text x="32" y="40" font-size="10" font-weight="700" letter-spacing="0.1em" fill="#1C1C1A">01 // ACTION LOOP: O11Y-1 FLASH (27B VLM · APACHE 2.0)</text>
    <line x1="32" y1="48" x2="768" y2="48" stroke="#DEDDD6" stroke-width="0.7"/>
    <rect x="32" y="66" width="136" height="68" fill="#F0EFEB" stroke="#4A4944" stroke-width="0.9"/>
    <text x="44" y="86" font-size="8.5" font-weight="600" letter-spacing="0.08em" fill="#8F8E88">TRIGGER</text>
    <text x="44" y="103" font-size="11.5" font-weight="700" fill="#1C1C1A">Alert / Prompt</text>
    <text x="44" y="120" font-size="9.5" fill="#4A4944">Dashboard or RCA</text>
    <line x1="168" y1="100" x2="204" y2="100" stroke="#1C1C1A" stroke-width="1.1" marker-end="url(#gfm-arr)"/>
    <rect x="206" y="62" width="176" height="76" fill="#1C1C1A" stroke="#1C1C1A" stroke-width="1.0"/>
    <text x="218" y="82" font-size="8.5" font-weight="600" letter-spacing="0.08em" fill="#8F8E88">OPEN-WEIGHT AGENT</text>
    <text x="218" y="100" font-size="12" font-weight="700" fill="#F0EFEB">O11y-1 Flash (27B)</text>
    <text x="218" y="117" font-size="9.5" fill="#C6C5BF">vLLM · BF16 or FP8 (30.9 GB)</text>
    <text x="218" y="130" font-size="8.5" fill="#8F8E88">81.3% Pass^3 · o11y-bench 1.1</text>
    <line x1="382" y1="100" x2="418" y2="100" stroke="#1C1C1A" stroke-width="1.1" marker-end="url(#gfm-arr)"/>
    <rect x="420" y="66" width="150" height="68" fill="#F0EFEB" stroke="#4A4944" stroke-width="0.9"/>
    <text x="432" y="86" font-size="8.5" font-weight="600" letter-spacing="0.08em" fill="#8F8E88">TOOL PROTOCOL</text>
    <text x="432" y="103" font-size="11.5" font-weight="700" fill="#1C1C1A">mcp-grafana</text>
    <text x="432" y="120" font-size="9.5" fill="#4A4944">PromQL · LogQL · Tempo</text>
    <line x1="570" y1="100" x2="606" y2="100" stroke="#1C1C1A" stroke-width="1.1" marker-end="url(#gfm-arr)"/>
    <rect x="608" y="66" width="160" height="68" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1.1"/>
    <text x="620" y="86" font-size="8.5" font-weight="600" letter-spacing="0.08em" fill="#8F8E88">ARTIFACT</text>
    <text x="620" y="103" font-size="11.5" font-weight="700" fill="#1C1C1A">Session Trace</text>
    <text x="620" y="120" font-size="9.5" fill="#4A4944">User / Agent / Tool log</text>
    <path d="M688,134 L688,158 L545,158 L545,202 L138,202 L138,211" fill="none" stroke="#1C1C1A" stroke-width="1.1" stroke-dasharray="4 3" marker-end="url(#gfm-arr)"/>
    <rect x="556" y="148" width="124" height="18" fill="#F0EFEB"/>
    <text x="618" y="161" text-anchor="middle" font-size="8.5" font-weight="600" letter-spacing="0.06em" fill="#4A4944">SESSION TRACE INPUT</text>
    <text x="32" y="182" font-size="10" font-weight="700" letter-spacing="0.1em" fill="#1C1C1A">02 // EVALUATION LOOP: GAVEL-1 DECISION MODELS (NO TEXT GENERATION)</text>
    <line x1="32" y1="190" x2="532" y2="190" stroke="#DEDDD6" stroke-width="0.7"/>
    <rect x="32" y="212" width="212" height="76" fill="#F0EFEB" stroke="#4A4944" stroke-width="0.9"/>
    <text x="44" y="231" font-size="8.5" font-weight="600" letter-spacing="0.08em" fill="#8F8E88">TIERED DECISION JUDGES</text>
    <text x="44" y="248" font-size="11" font-weight="700" fill="#1C1C1A">Gavel-1 Nano (2B) · 37.7</text>
    <text x="44" y="264" font-size="11" font-weight="700" fill="#1C1C1A">Gavel-1 Flash (5B) · 64.2</text>
    <text x="44" y="280" font-size="9.5" fill="#4A4944">Gavel-1 (27B Cloud) · 88.2</text>
    <line x1="244" y1="250" x2="284" y2="250" stroke="#1C1C1A" stroke-width="1.1" marker-end="url(#gfm-arr)"/>
    <rect x="286" y="216" width="188" height="68" fill="#F0EFEB" stroke="#4A4944" stroke-width="0.9"/>
    <text x="298" y="236" font-size="8.5" font-weight="600" letter-spacing="0.08em" fill="#8F8E88">SINGLE FORWARD PASS</text>
    <text x="298" y="253" font-size="11.5" font-weight="700" fill="#1C1C1A">3-Class Readout Head</text>
    <text x="298" y="270" font-size="9.5" fill="#4A4944">P(fail) · P(partial) · P(pass)</text>
    <line x1="474" y1="250" x2="514" y2="250" stroke="#1C1C1A" stroke-width="1.1" marker-end="url(#gfm-arr)"/>
    <rect x="516" y="212" width="252" height="76" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1.1"/>
    <text x="528" y="231" font-size="8.5" font-weight="600" letter-spacing="0.08em" fill="#8F8E88">QUALITY GATE · P(PASS) &gt;= 0.5</text>
    <text x="528" y="249" font-size="11" font-weight="700" fill="#1C1C1A">Pass → Auto-Cleared</text>
    <text x="528" y="266" font-size="11" font-weight="700" fill="#4A4944">Fail / Partial → Human Review</text>
    <text x="528" y="281" font-size="8.5" fill="#8F8E88">338 ms median (Flash, 11k tok, B200)</text>
    <text x="32" y="312" font-size="8.5" font-weight="500" letter-spacing="0.08em" fill="#8F8E88">ARCHITECTURE // GRAFANA OPEN-WEIGHT OBSERVABILITY + AGENT EVALUATION PIPELINE</text>
  </svg>
  <figcaption>
    <span class="mfig-fig-title">FIG 01 // 雙迴圈可觀測性與 Agent 評估管線</span>
    <span class="mfig-fig-sub">O11y-1 Flash 透過 mcp-grafana 執行工具導向的遙測任務，Gavel-1 家族則以單次非因果前向傳播為完整會話紀錄評分。</span>
  </figcaption>
</figure>

## 模型總覽矩陣

Grafana Labs 在 Hugging Face 上以 **Apache 2.0** 授權釋出了四個開源權重版本，同時在 Grafana Cloud Agent Observability 中提供私人預覽（Private Preview）的 27B 雲端旗艦裁判模型：

<style>
.gfm-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px;margin:1.5rem 0}
.gfm-card{background:var(--mono-card-bg,#F0EFEB);border:1px solid var(--mono-grid,#DEDDD6);padding:16px 18px;border-radius:6px}
.gfm-card--dark{background:#1C1C1A;color:#F0EFEB;border-color:#1C1C1A}
.gfm-tag{font-family:var(--mono-mono-font,monospace);font-size:10px;font-weight:700;letter-spacing:.1em;color:var(--mono-muted,#8F8E88);text-transform:uppercase;margin-bottom:6px}
.gfm-card--dark .gfm-tag{color:#B0AFA9}
.gfm-title{font-size:16px;font-weight:700;margin:0 0 6px;letter-spacing:-.01em}
.gfm-meta{font-size:13px;line-height:1.55;margin:0;color:var(--mono-l2,#4A4944)}
.gfm-card--dark .gfm-meta{color:#C6C5BF}
.gfm-kpi{font-family:var(--mono-mono-font,monospace);font-size:12px;font-weight:700;margin-top:10px;padding-top:8px;border-top:1px solid var(--mono-grid,#DEDDD6)}
.gfm-card--dark .gfm-kpi{border-top-color:#2E2D29;color:#F0EFEB}
</style>
<div class="gfm-grid">
  <div class="gfm-card gfm-card--dark">
    <div class="gfm-tag">執行型 VLM · Apache 2.0</div>
    <div class="gfm-title">O11y-1 Flash (BF16 &amp; FP8)</div>
    <p class="gfm-meta">基於 <code>Qwen3.8-27B</code> 微調的 27B 視覺語言模型，可透過 <code>mcp-grafana</code> 建立儀表板、撰寫 PromQL/LogQL/TraceQL 並調查事件。FP8 版本體積縮減至約 30.9 GB，支援單卡部署。</p>
    <div class="gfm-kpi">81.3% Pass^3 (o11y-bench 1.1) · 262k 上下文</div>
  </div>
  <div class="gfm-card">
    <div class="gfm-tag">裁判模型 · Private Preview (Cloud)</div>
    <div class="gfm-title">Gavel-1 (27B)</div>
    <p class="gfm-meta">Gavel-1 家族中最大的非因果決策模型，託管於 Grafana Cloud Agent Observability，專注於捕捉隱蔽的幻覺與無根據的結論，且不生成多餘文本。</p>
    <div class="gfm-kpi">88.2 JudgeBench · 1.1 秒/次 · 1/4 Haiku 5.5 成本</div>
  </div>
  <div class="gfm-card">
    <div class="gfm-tag">裁判模型 · Apache 2.0</div>
    <div class="gfm-title">Gavel-1 Flash (4.67B)</div>
    <p class="gfm-meta">基於 <code>perplexity-ai/pplx-decider-flash-v1.3</code>（<code>Qwen3.5-4B</code> 骨幹）微調。在完整 32,768 token 上下文的 BF16 推論僅需約 18 GiB 顯存，單張 24 GB GPU 即可運行。</p>
    <div class="gfm-kpi">64.2 JudgeBench · 中位數 338 ms (11k tok, B200)</div>
  </div>
  <div class="gfm-card">
    <div class="gfm-tag">分流裁判 · Apache 2.0</div>
    <div class="gfm-title">Gavel-1 Nano (2.21B)</div>
    <p class="gfm-meta">基於 <code>vllm-sr/d3-nano</code>（<code>Qwen3.5-2B</code> 骨幹）微調，鎖定 12 GB GPU 的高吞吐量初篩場景；不可單獨作為通過閘門（會放行 45% 的失敗會話）。</p>
    <div class="gfm-kpi">37.7 JudgeBench · 最低 12 GB GPU</div>
  </div>
</div>

---

## 第一部分：O11y-1 Flash — 27B 開源可觀測性 Agent 模型

**O11y-1 Flash** 是基於阿里巴巴 `Qwen/Qwen3.8-27B` 微調的 270 億參數視覺語言條件生成模型。Grafana Labs 並非只拿靜態文件微調，而是從 **Grafana Assistant** 在合成可觀測性環境中跑完的真實評估軌跡（trajectories）中，精選出高品質的 Agent 工作流程進行蒸餾訓練。

<figure class="mfig-fig">
  <img src="/images/grafana-ai-models/fig01-o11y-1-flash-summary.avif" width="1200" height="675" alt="Grafana O11y-1 Flash 基準測試摘要：在 o11y-bench 1.1 達到 81.3% Pass^3，參數規模比 Kimi-K3 少約 100 倍" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">FIG 02 // Grafana O11y-1 Flash 基準測試總覽</span>
    <span class="mfig-fig-sub">在 o11y-bench 1.1 上取得 81.3% Pass^3（64 項任務中有 52 項在三次嘗試中全部通過），以少 104 倍的總參數量追平 Kimi-K3（2.8T 總參數 / 104B 活躍參數）。來源：Grafana Labs。</span>
  </figcaption>
</figure>

### 訓練資料與軌跡篩選

監督式資料集包含 **11,976 筆訓練樣本**（11,568 筆純文字 + 408 筆含影像輸入）與 **790 筆驗證樣本**（760 筆純文字 + 30 筆含影像），涵蓋 **65 個獨立保留的場景**。關鍵在於訓練與驗證是以「完整場景」而非「單一對話輪次」切分，確保模型無法跨切分記憶多步驟流程。

每筆樣本都包含完整的前置對話、工具定義、工具呼叫與回傳結果，以及視覺化工具輸出，並完整保留 **Thinking 模式的推理過程**。超過 131,072 token 或格式不符的樣本會直接剔除，絕不靜默截斷。

### LoRA + 雙重前向 KL 正則化配方

為了在不破壞 `Qwen3.8-27B` 通用推理與視覺理解能力的前提下強化 Grafana 工具使用能力，Grafana Labs 凍結了視覺編碼器，並針對語言模型中的全注意力投影層（`q_proj`, `k_proj`, `v_proj`, `o_proj`）與 Gated DeltaNet 線性注意力投影層（`in_proj_qkv`, `in_proj_z`, `out_proj`）套用 **LoRA（`r=16`, `alpha=32`, `dropout=0.05`）**。訓練使用 Axolotl 與 DeepSpeed ZeRO-3（搭配 CPU 參數卸載），在 **6 張 NVIDIA B200** 上以 131,072 token 上下文長度訓練 **1 個 Epoch（499 次最佳化更新）**。

此訓練配方最值得借鏡的設計，是針對凍結基底模型加入**雙重前向 KL 散度正則化**：

```text
loss = completion cross-entropy
     + 0.05 × mean prefix KL(Base || fine-tuned model)
     + 0.10 × mean response KL(Base || fine-tuned model)
```

其中 *prefix* 為模型在給出最終答案或工具呼叫前的內部推理區段，*response* 則為實際的回答或工具呼叫酬載。對 response 施加較強的 KL 懲罰（`0.10` 對比 `0.05`）可防止輸出格式漂移。在通用能力回歸測試中，O11y-1 Flash 在 **IFBench 取得 79.0**（基底模型為 79.5）、在 **HLE 取得 30.2**（基底模型為 30.8），差異完全落在評估誤差範圍內。

### o11y-bench 1.1 實測表現與推理強度權衡

在 [o11y-bench 1.1](https://o11ybench.ai/leaderboard/)（共 64 項任務，每項執行 3 次，每組設定共 192 次試驗，由 `claude-haiku-5-5@high` 評分）上，嚴格指標 **Pass^3** 要求任務必須在**三次嘗試中全部拿到滿分 1.0** 才算通過：

| 模型 | 推理強度 | Pass^3 | Pass@3 | 單次通過率 | 平均得分 | 逾時次數 |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Qwen3.8-27B | Low | 41/64 (64.1%) | 61/64 (95.3%) | 155/192 (80.7%) | 0.9087 | 5 |
| Qwen3.8-27B | High | 39/64 (60.9%) | 56/64 (87.5%) | 147/192 (76.6%) | 0.8597 | 9 |
| O11y-1 Flash | Medium | 47/64 (73.4%) | **64/64 (100%)** | 169/192 (88.0%) | 0.9500 | **0** |
| **O11y-1 Flash** | **High** | **52/64 (81.3%)** | 63/64 (98.4%) | **176/192 (91.7%)** | **0.9721** | **0** |

從分類細項中可以觀察到幾個關鍵工程現象：

- **零逾時（0 Timeouts）：** 基底 `Qwen3.8-27B` 在 Low 與 High 強度分別發生 5 次與 9 次逾時；O11y-1 Flash 在 Medium 與 High 強度皆保持 **0 次逾時**。
- **推理強度並非全面線性提升：** High 強度在 **事件調查（10/11）**、**Tempo Traces（10/13，基底的 2 倍）** 與 **Prometheus Metrics（14/17）** 表現最強；但 Medium 強度在 **儀表板建置（5/7 對比 3/7）** 反而更佳，且達成 **100% Pass@3（64/64）**。
- **排行榜定位：** 對照 2026 年 12 月 4 日的 o11y-bench 1.1 快照，81.3% Pass^3 位居**總排名第 24 名**與**開源權重第 2 名**（僅次於 Muse Spark Open 的 85.9%），並追平 **Kimi K3 (max)**、**Mistral Large 4.0 (high)**、**GLM-5.3 (max)** 與 **DeepSeek V4.1 Flash 1017 (max)**（且以 98.4% Pass@3 在同分排序中領先）。

### 無校準資料的 FP8 區塊量化（`o11y-1-flash-fp8`）

針對單卡部署需求，Grafana Labs 同步釋出 `grafanalabs/o11y-1-flash-fp8`，採用**無校準資料的區塊式 FP8 量化（`float8_e4m3fn`、`128 × 128` 區塊、動態啟用值縮放）**，將檢查點大小壓縮至約 **30.9 GB**（BF16 的 55.6%），配置格式與官方 `Qwen/Qwen3.8-27B-FP8` 完全一致。

量化僅針對 **407 個線性層權重**（Gated DeltaNet、全注意力與 MLP 投影層）搭配 BF16 的 `weight_scale_inv` 張量；其餘 **792 個關鍵張量維持與 BF16 位元級完全一致**，包括完整的視覺編碼器、詞嵌入層、`lm_head`、RMSNorm、DeltaNet 閘控狀態參數以及 MTP 推測解碼頭（`mtp.fc`）。在 55,108 個真實 o11y-bench 1.1 回應 token 的 Teacher-Forced 評估中，FP8 與 BF16 的 **Top-1 一致率達 98.5%**（工具呼叫輪次達 98.6%），每 token NLL 僅增加 `+0.0019`。

### 使用 vLLM 與 `mcp-grafana` 部署

在單張 96 GB GPU（如 RTX PRO 6000 Blackwell）上運行 FP8 版本時，權重僅佔約 29 GiB，在完整的 262,144 token 上下文下仍可保留約 54 GiB 供 KV Cache 使用：

```sh
vllm serve grafanalabs/o11y-1-flash-fp8 \
  --tensor-parallel-size 1 \
  --reasoning-parser qwen3 \
  --enable-auto-tool-choice --tool-call-parser qwen3_xml \
  --speculative-config '{"method": "qwen3_next_mtp", "num_speculative_tokens": 3}' \
  --max-model-len 262144 --enable-prefix-caching
```

接著搭配官方 [Grafana MCP Server](https://github.com/grafana/mcp-grafana)（`uvx mcp-grafana`）並配置最小權限的 `GRAFANA_SERVICE_ACCOUNT_TOKEN`，即可讓 Agent 安全地查詢 Prometheus、Loki、Tempo 並操作儀表板與事件管理。

---

## 第二部分：Gavel-1 — 免生成文本的非因果 Agent 裁判家族

即使是最優秀的 Agent 也會出現「靜默失敗」：例如引用查詢結果中不存在的數值、捏造 Span 耗時，或在面板空白時回報完成。若在生產環境中全面呼叫商業前沿 LLM 作為裁判，不僅延遲高、成本驚人，還會將內部維運對話傳送至外部 API。

**Grafana Gavel-1** 採用截然不同的思路：將生成式 LLM-as-a-judge 替換為**非因果決策模型（Noncausal Decision Models）**。Gavel-1 基於 Perplexity 的 `pplx-decider` 架構（以及 vLLM Semantic Router 團隊的 `d3-nano`），**沒有語言模型輸出頭（LM Head），也不會生成任何文字**。骨幹網路會以**非因果全注意力（noncausal full attention）**在單次前向傳播中讀取整份會話紀錄，再由輕量級 Readout Head 直接輸出三個類別的校準機率：`0: Fail`、`1: Partial` 與 `2: Pass`。

<figure class="mfig-fig">
  <img src="/images/grafana-ai-models/fig02-gavel-1-summary.avif" width="1200" height="675" alt="Grafana Gavel-1 基準測試摘要：JudgeBench 達 88.2 分，比 Claude Haiku 5.5 快 4 倍且更具成本效益" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">FIG 03 // Grafana Gavel-1 與 Claude Haiku 5.5 效能對比</span>
    <span class="mfig-fig-sub">Gavel-1（27B，Grafana Cloud 私人預覽）在 JudgeBench 取得 88.2 分，單次判斷僅需 1.1 秒，比 Claude Haiku 5.5（66.0 分、4.5 秒）快 4 倍且節省高達 75% 評估成本。來源：Grafana Labs。</span>
  </figcaption>
</figure>

### JudgeBench 評測與成本效益曲線

Grafana Labs 在 **Grafana JudgeBench** 保留測試集上評估了整個家族——包含 **94 個未見過任務的 538 筆合成會話**（354 筆失敗或部分完成會話 + 184 筆成功會話）。評分公式定義為 `(成功會話通過率 %) − (失敗會話通過率 %)`，0 分等同隨機猜測，100 分代表完全精準：

| 裁判模型 | 參數量 | 取得方式 | JudgeBench 分數 (90% CI) | 實測特性 |
| --- | ---: | --- | ---: | --- |
| **Gavel-1** | 27B | Grafana Cloud (私人預覽) | **88.2** [84.9, 91.3] | 1.1 秒延遲；預估可節省約 75% 評估支出 |
| Claude Haiku 5.5 | — | 商業 API | 66.0 [61.4, 70.7] | 4.5 秒延遲；100% 基準成本 |
| **Gavel-1 Flash** | 4.67B | **開源權重 (Apache 2.0)** | **64.2** [58.7, 69.1] | 與 Haiku 5.5 統計平手 (−1.8 [−8.8, +4.9])；中位數 338 ms |
| Jev 1.14 | — | 商業 API | 60.6 [55.4, 65.9] | — |
| **Gavel-1 Nano** | 2.21B | **開源權重 (Apache 2.0)** | **37.7** [32.7, 42.0] | 僅適合高速初篩；會放行 45% 的失敗會話 |
| `pplx-decider-flash-v1.3` (基底) | 5B | 開源權重 | 32.0 [28.0, 36.0] | 微調前會放行 67% 的失敗會話 |

<figure class="mfig-fig">
  <img src="/images/grafana-ai-models/fig03-gavel-1-cost-vs-score.avif" width="1200" height="675" alt="Grafana JudgeBench 538 筆會話的成本與準確率散佈圖，比較 Gavel-1 Nano、Gavel-1 Flash、Gavel-1 與 Haiku 5.5" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">FIG 04 // Grafana JudgeBench 成本與準確率分佈（538 筆會話）</span>
    <span class="mfig-fig-sub">微調使 Gavel-1 Flash 較基底 Decider Flash 1.3 躍升 +32.2 分，以約 4% 的相對成本追平 Claude Haiku 5.5；Gavel-1 (27B) 則以 Haiku 5.5 四分之一的成本達到 88.2 分。來源：Grafana Labs。</span>
  </figcaption>
</figure>

### 訓練配方：交叉熵 + Brier Score + 權重混合

Gavel-1 Flash（`perplexity-ai/pplx-decider-flash-v1.3` / `Qwen3.5-4B` 骨幹）僅使用 **61 個任務的 337 筆合成會話**（含不同截斷長度與格式共 1,126 筆訓練樣本），在單張 NVIDIA B200 上以 LoRA（`r=16, alpha=32`）與 255 列 Readout Head 訓練 **50 個最佳化步驟**。

配方中有兩項關鍵技巧值得工程團隊關注：

1. **重視機率校準的損失函數：** `loss = cross-entropy (label smoothing 0.05) + 0.5 × Brier score`。Brier Score 直接懲罰過度自信的誤判，使模型輸出的機率值更適合用來排序人工複核佇列。
2. **權重混合（Weight Blending）：** Grafana 並未直接套用 100% 的微調權重差值，而是將 Flash 權重混合至訓練後權重的 **60%**（Nano 為 **50%**）。這讓 Gavel-1 Flash 在 **S1MB（135 項公開裁判基準測試）** 上維持了 **63.6** 的成績（基底模型為 63.0），完全保留通用判斷能力。

### 本地推論需求與使用限制

由於 Gavel-1 Flash 僅執行單次前向傳播、不做自迴歸生成，推論時**完全不需要配置 KV Cache**。在 32,768 token 滿載長度下以 BF16 運行僅需約 **18 GiB 顯存**（權重佔 8.6 GiB），可輕鬆部署於單張 **24 GB GPU**，並在 B200 上以 **338 ms** 完成 11,000 token 會話的評分。

```python
import sys
from pathlib import Path
from huggingface_hub import snapshot_download

checkpoint = Path(snapshot_download("grafanalabs/gavel-1-flash"))
sys.path.insert(0, str(checkpoint / "source" / "src"))
from pplx_decider import Decider

judge = Decider.from_pretrained(checkpoint, device="cuda", locate=False)
response = judge.decide({"state": session_transcript, "questions": {"outcome": OUTCOME}})
probs = response["answers"]["outcome"]["probabilities"]  # "0": fail, "1": partial, "2": pass
flag_for_review = probs["2"] < 0.5
```

使用前仍須留意官方模型卡明確列出的實務限制：

- **非獨立通過閘門：** Gavel-1 Flash 仍會放行 **27% 的失敗會話**（在 42 個「表面完整但無證據支撐」的陷阱案例中會放行 13 個），並誤殺 **9% 的成功會話**；Gavel-1 Nano 則會放行 **45% 的失敗會話**。請將其用於**排序與篩選人工複核佇列**，並依據自身標註資料校準 `P(pass)` 閾值。
- **不進行外部事實查核：** 模型僅依據紀錄中的 `User:`、`Agent: Call` 與 `Tool: Result` 進行判斷，不會重新向 Prometheus 或 Tempo 發起查詢。
- **非資安邊界：** 雖然訓練時已教導模型將對話內容視為不可信證據而非指令，但模型卡明確指出這**不是安全邊界**，權限控管與資料隔離仍須在外部系統落實。

## 結語

透過 **O11y-1 Flash** 與 **Gavel-1**，Grafana Labs 展現了垂直領域 AI 工程的務實範本：以強大的開源骨幹模型（`Qwen3.8-27B`、`Qwen3.5-4B`、`Qwen3.5-2B`）為基礎，結合真實的工具呼叫與評估軌跡，透過 KL 散度與權重混合保留通用能力，並將 **Apache 2.0** 權重連同完整的 `vLLM`、FP8 與 `mcp-grafana` 部署配方一併開源釋出。

<p class="mfig-source-note"><strong>完整官方參考連結：</strong> <a href="https://grafana.com/ai/models/" target="_blank" rel="noopener noreferrer">Grafana AI Models</a> · <a href="https://grafana.com/blog/introducing-grafana-o11y-1-flash/" target="_blank" rel="noopener noreferrer">Introducing Grafana O11y-1 Flash</a> · <a href="https://grafana.com/blog/introducing-gavel-1/" target="_blank" rel="noopener noreferrer">Introducing Grafana Gavel-1</a> · <a href="https://huggingface.co/grafanalabs/o11y-1-flash" target="_blank" rel="noopener noreferrer">HF: o11y-1-flash (BF16)</a> · <a href="https://huggingface.co/grafanalabs/o11y-1-flash-fp8" target="_blank" rel="noopener noreferrer">HF: o11y-1-flash-fp8</a> · <a href="https://huggingface.co/grafanalabs/gavel-1-flash" target="_blank" rel="noopener noreferrer">HF: gavel-1-flash</a> · <a href="https://huggingface.co/grafanalabs/gavel-1-nano" target="_blank" rel="noopener noreferrer">HF: gavel-1-nano</a> · <a href="https://github.com/grafana/mcp-grafana" target="_blank" rel="noopener noreferrer">GitHub: grafana/mcp-grafana</a> · <a href="https://o11ybench.ai/leaderboard/" target="_blank" rel="noopener noreferrer">o11y-bench 1.1 Leaderboard</a> · <a href="https://grafana.com/docs/grafana/latest/ai-tools/o11y-1-flash/" target="_blank" rel="noopener noreferrer">Grafana Docs: O11y-1 Flash</a> · <a href="https://grafana.com/docs/grafana-cloud/observe-and-act/agent-observability/evaluate-and-improve/judge-task-completion-with-gavel-1/" target="_blank" rel="noopener noreferrer">Grafana Docs: Judge Task Completion with Gavel-1</a></p>
