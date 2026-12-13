---
title: "Cloudflare 開源 Infire 深度解析：用 Rust 打造超越 SGLang 的分離式 LLM 推論引擎與工程實戰啟示"
description: "深入解析 Cloudflare 研究團隊以 Rust Edition 2024 打造的開源 LLM 推論引擎 Infire：從 CUDA Kernel 代理最佳化迴圈、交錯式 Prefill 管線並行，到基於 Mooncake RDMA 的 Prefill/Decode 分離架構與 8× H200 實測數據。"
pubDate: 2026-12-12T03:51:12+01:00
category: "AI Systems"
tags: ["ai-systems", "rust", "llm-inference", "cloudflare", "cuda", "open-source"]
keywords: ["Cloudflare Infire", "Rust 推論引擎", "Prefill Decode 分離架構", "LLM 推論最佳化", "Mooncake RDMA", "SGLang", "CUDA Kernel", "AI 系統工程", "MLOps", "AI Engineer"]
featured: false
author: "Alex Trinity"
readTime: "9 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "Cloudflare Research Infire 開源 Rust LLM 推論引擎與分離式架構封面圖"
---

# Cloudflare 開源 Infire 深度解析：用 Rust 打造超越 SGLang 的分離式 LLM 推論引擎與工程實戰啟示

Cloudflare 正式以 **Apache-2.0** 授權開源內部研發的 Rust 大型語言模型推論引擎 **Infire**（`cloudflareresearch/infire`）。不同於市面上主流以 Python 作為調度外殼、再呼叫 C++/CUDA 算子的架構，Infire 從底層排程器、張量分片到 HTTP 伺服器與路由器皆完全以 **Rust（Edition 2024）** 撰寫，並透過 `cuda-jit` 直接驅動客製化 CUDA Kernel。在 8× NVIDIA H200 的 **Kimi K2.7 Code** 基準測試中，Infire 展現出超越 SGLang 0.5.18 的吞吐與延遲表現——高並行度下的 Prefill 吞吐提升約 **44%**、Decode 吞吐提升約 **14%**，同時顯著壓低首字延遲（TTFT）。然而，Cloudflare 在達成這個技術里程碑後，仍選擇將 Infire 作為開源參考實作釋出，並把長期產品重心轉回建立於 SGLang 與 vLLM 之上的代理層（Agent-layer）抽象。這背後的架構權衡與系統工程經驗，對所有建構 AI 基礎設施的團隊都極具參考價值。

<p class="mfig-source-note"><span class="mfig-source-label">官方原文來源</span> <a href="https://blog.cloudflare.com/open-sourcing-infire/" target="_blank" rel="noopener noreferrer">Open-sourcing Infire: Lessons from building an inference engine in Rust</a> · <a href="https://github.com/cloudflareresearch/infire" target="_blank" rel="noopener noreferrer">cloudflareresearch/infire (GitHub)</a></p>

<figure class="mfig-frame">
  <img src="/images/cloudflare-infire/infire-architecture.svg" alt="Infire Rust 推論引擎與分離式 Prefill/Decode 系統架構圖，呈現客戶端介面、infire-server-router、TP4/PP2 Prefill 節點、TP8/PP1 Decode 節點、mooncake-rs RDMA 傳輸與六大 Rust Workspace Crate" width="960" height="460" loading="eager" />
  <figcaption>圖 1：Infire 分離式推論堆疊與 Rust Workspace 架構總覽——結合 <code>infire-server-router</code>、<code>mooncake-rs</code> 零 CPU GPU-to-GPU RDMA 傳輸與六個核心 Rust Crates（圖源：基於 Cloudflare Research / Infire 官方技術文件繪製）。</figcaption>
</figure>

---

## 1. 為何 Cloudflare 選擇從頭用 Rust 打造 Infire？

在 Cloudflare 的整體 AI 系統藍圖中，Infire 並非孤立專案，而是與 **Omni** 及 **Unweight** 並肩推進的基礎設施實驗之一。Cloudflare 過去在邊緣運算與網路系統中累積了深厚的 Rust 工程文化，面對 Workers AI 平台對高並行度、低尾端延遲（Tail Latency）與可預測記憶體行為的嚴苛要求，研究團隊決定驗證一個核心假設：**如果把整個推論引擎——從權重載入、Paged KV Cache 排程到多節點通訊——全部納入 Rust 的型別系統與無 GC 執行期中，是否能消除 Python GIL、跨語言 FFI 序列化與不透明記憶體配置帶來的額外開銷？**

Infire 的演進路徑緊密跟隨 Cloudflare 內部對前沿開源模型的支援需求，大致經歷了三個階段的架構躍遷：

1. **單節點驗證期（Llama 3.1 8B）：** 團隊最初以 Dense 架構的 Llama 3.1 8B 驗證 Rust 2024 Workspace 結構、Safetensors 權重載入與基礎 Continuous Batching 排程迴圈。
2. **多模態與稀疏專家擴展（Llama 4 Scout）：** 隨著模型進入 MoE（Mixture of Experts）時代，Infire 必須處理跨 GPU 的專家路由、All-to-All 通訊與非對稱張量分片。
3. **長上下文編碼模型實戰（Kimi K2.5 / Kimi K2.7 Code）：** 面對結合 **MoE** 與 **MLA（Multi-head Latent Attention）** 的前沿編碼模型，KV Cache 壓縮格式（`fp8_e4m3`）、跨節點 Prefill/Decode 分離以及高並行度排程成為效能勝負的關鍵戰場。

---

## 2. 效能突破關鍵：AI 代理調優 CUDA Kernel 與交錯式 Prefill 管線

要在 8× H200 上正面擊敗成熟的 Python/C++ 推論框架（如 SGLang），單靠語言層面的執行效率遠遠不夠，真正的差距來自計算核心與排程策略的協同最佳化。Cloudflare 團隊在開發 Infire 過程中，揭示了兩項核心最佳化技術：

### AI 代理的「編輯－基準測試」閉環調優（Edit-Benchmark Loop）

客製化 CUDA Kernel 的撰寫與微調向來極度耗費人力。Infire 團隊建構了一套由 **AI Coding Agent** 驅動的自動化 **編輯－基準測試迴圈（Edit-Benchmark Loop）**：代理程式直接修改 `cuda-jit` crate 中的 Kernel 實作（針對 MLA 注意力、FP8 反量化與 MoE 融合算子），隨即在真實的 H200 硬體上編譯並執行微基準測試，根據暫存器溢出（Register Spilling）、Shared Memory Bank Conflict 與 SM 佔用率（Occupancy）指標持續迭代，快速逼近硬體理論頻寬與算力上限。

### 交錯式 Prefill 管線並行（Interleaved Prefill Pipeline Parallelism）

在多 GPU 採用管線並行（Pipeline Parallelism, PP）執行長輸入序列的 Prefill 時，傳統作法常因階段間等待而產生明顯的管線氣泡（Pipeline Bubble）。Infire 在 **TP4 / PP2** 拓樸下引入交錯式 Prefill 排程：將批次請求（`INFIRE_MAX_BATCH_TOKENS=16384`）拆解為細粒度微批次（Micro-batches），讓 Stage 0 與 Stage 1 交錯推進計算，大幅填補跨節點通訊與層間等待造成的閒置時間，使計算單元維持高飽和度。

---

## 3. 8× H200 基準測試實測：對決 SGLang 0.5.18

Cloudflare 公開了 Infire（`@cf/moonshotai/kimi-2.7-code-infire`）與 **SGLang 0.5.18**（`@cf/moonshotai/kimi-2.7-code`）在 **8× H200**、KV Cache 統一採用 **`fp8_e4m3`** 精度下的完整對比數據。以下分別從 Prefill 吞吐、Decode 吞吐與首字延遲（TTFT）三個維度檢視實測表現：

### Prefill 吞吐表現（Input 8K / Output 50 tokens，TP4 / PP2）

在以大量上下文輸入為主的 Prefill 測試中（`INFIRE_MAX_BATCH_TOKENS=16384`），單一請求（Concurrency = 1）時 SGLang 憑藉極低單次調度開銷略佔優勢；然而隨著並行度攀升至 4、8、16 與 32，Infire 的交錯式管線並行與批次調度優勢迅速拉開差距——在並行度 16 時已領先超過 **40%**，至並行度 32 時相對差距更逼近 **+50%**（整體 Prefill 吞吐較 SGLang 快約 **44%**）。

<figure class="mfig-frame">
  <img src="/images/cloudflare-infire/fig01-prefill-tps.avif" alt="8x H200 上 Infire 與 SGLang 0.5.18 在 Kimi K2.7 Code 的 Prefill 每請求輸入 TPS 對比圖，並行度 32 時 Infire 領先超過 40%" width="1200" height="350" loading="lazy" />
  <figcaption>圖 2：Kimi K2.7 Code Prefill 效能實測（Input 8K tokens、Output 50 tokens、TP4/PP2、<code>fp8_e4m3</code> KV Cache）——並行度達 8 以上時，Infire 每請求輸入 TPS（p50）明顯超越 SGLang 0.5.18（圖源：<a href="https://blog.cloudflare.com/open-sourcing-infire/" target="_blank" rel="noopener noreferrer">Cloudflare Blog</a>）。</figcaption>
</figure>

### Decode 吞吐表現（Input 50 / Output 4,096 tokens，TP8 / PP1）

進入受限於 HBM 記憶體頻寬的長輸出 Decode 階段（`INFIRE_MAX_BATCH_TOKENS=4096`，TP8 / PP1），Infire 在低並行度（Concurrency = 1–8）與 SGLang 互有勝負；當並行度擴大至 32、64、128 乃至 512 時，Infire 展現出更穩健的擴展曲線，於 Concurrency 128 取得超過 **+20%** 的領先幅度，並在極端高負載（Concurrency 512）下仍維持約 **+14%** 的 Decode 吞吐優勢。

<figure class="mfig-frame">
  <img src="/images/cloudflare-infire/fig02-decode-tps.avif" alt="8x H200 上 Infire 與 SGLang 0.5.18 在 Kimi K2.7 Code 的 Decode 每請求輸出 TPS 對比圖，高並行度下 Infire 快約 14%" width="1200" height="350" loading="lazy" />
  <figcaption>圖 3：Kimi K2.7 Code Decode 效能實測（Input 50 tokens、Output 4,096 tokens、TP8/PP1、<code>fp8_e4m3</code> KV Cache）——在 64 至 512 高並行負載下，Infire 保持約 14%–24% 的輸出 TPS 領先（圖源：<a href="https://blog.cloudflare.com/open-sourcing-infire/" target="_blank" rel="noopener noreferrer">Cloudflare Blog</a>）。</figcaption>
</figure>

### 首字延遲表現（Time to First Token, p50）

對互動式編碼代理與即時對話應用而言，TTFT（首字延遲）直接決定使用者體感。在相同的 8K Input Prefill 負載下，並行度超過 4 之後，Infire 的 p50 TTFT 便顯著低於 SGLang；在並行度 8 至 32 區間，延遲降幅穩定維持在 **27% 至 33%** 左右（負值代表 Infire 更快），有效避免高併發請求排隊造成的延遲雪崩。

<figure class="mfig-frame">
  <img src="/images/cloudflare-infire/fig03-ttft.avif" alt="8x H200 上 Infire 與 SGLang 0.5.18 的 p50 首字延遲（TTFT）對比圖，並行度 8 到 32 時 Infire 延遲降低約 30%" width="1200" height="350" loading="lazy" />
  <figcaption>圖 4：Kimi K2.7 Code 首字延遲（TTFT, p50）對比——當並行度達 8 至 32 時，Infire 將首字等待時間較 SGLang 0.5.18 縮短約 30%（圖源：<a href="https://blog.cloudflare.com/open-sourcing-infire/" target="_blank" rel="noopener noreferrer">Cloudflare Blog</a>）。</figcaption>
</figure>

---

## 4. 分離式 Prefill/Decode 架構與 Mooncake RDMA 零拷貝傳輸

為了解決 Prefill（計算密集型，Compute-bound）與 Decode（記憶體頻寬密集型，Memory-bound）在同一組 GPU 上互相搶佔資源的「干擾問題」，Infire 實作了完整的 **分離式 Prefill/Decode（Disaggregated PD）** 架構，讓兩類節點能獨立選擇最適合的並行拓樸：**Prefill 節點採用 `TP4 / PP2`** 以最大化長提示詞計算吞吐，而 **Decode 節點採用 `TP8 / PP1`** 以極大化張量切分後的 HBM 總頻寬。

<figure class="mfig-frame">
  <img src="/images/cloudflare-infire/fig04-disagg-pd-sequence.avif" alt="Infire 分離式 Prefill/Decode 時序圖：Router 同時分派請求至 Prefill 與 Decode 節點，Decode 回傳目標位址後透過 Mooncake RDMA 完成 KV Cache 傳輸並串流輸出" width="1200" height="623" loading="lazy" />
  <figcaption>圖 5：Infire 分離式 PD 請求時序圖——<code>infire-server-router</code> 協調 Prefill（Node A）與 Decode（Node B）的位址交換、KV Cache RDMA 傳輸與最終 token 串流（圖源：<a href="https://github.com/cloudflareresearch/infire/blob/main/docs/disagg-pd.md" target="_blank" rel="noopener noreferrer">Infire Disaggregated PD 文件</a>）。</figcaption>
</figure>

依據官方 [`disagg-pd.md`](https://github.com/cloudflareresearch/infire/blob/main/docs/disagg-pd.md) 規格，單筆推論請求的完整生命週期如下：

1. **雙路並行分派與確定性初始化：** `infire-server-router` 收到客戶端請求後，指派唯一的 `request_id` 與隨機數種子（seed），同時將請求分派給 Prefill 節點與 Decode 節點。
2. **目標位址註冊與完整性校驗：** Decode 節點預先配置好目標 KV Cache 分頁（Pages），隨即呼叫 Prefill 節點的 **`PUT /prefills/<request-id>/destination`** 端點，傳遞遠端記憶體位址與緩衝區描述符。在寫入開始前，雙方會嚴格驗證 **Token 序列的 SHA-256 摘要（Digest）** 以及 **`fp8_e4m3` 張量佈局（Layout）** 完全一致，防止跨節點錯配造成靜默數值損毀。
3. **Mooncake RDMA 零 CPU GPU-to-GPU 傳輸：** Prefill 節點完成計算並產出第一個生成 token $y_0$ 後，直接透過 **[`mooncake-rs`](https://docs.rs/mooncake-rs/)**（Mooncake Transfer Engine 的 Rust 綁定）經由 **8× 400 Gb/s InfiniBand** 網路執行 **Zero-CPU GPU-to-GPU RDMA** 傳輸，將計算好的 KV Cache 直接寫入 Decode 節點的顯存中，完全繞過主機端 CPU 與系統記憶體拷貝。
4. **FP8 減半傳輸負載：** 得益於 MLA 與 `fp8_e4m3` KV Cache 量化，Infire 傳輸單筆請求 KV Cache 的頻寬需求直接減半——對比傳統 BF16 格式在大型配置下動輒 **4.50 GB / 144 GB** 的龐大體積，FP8 顯著壓低了 RDMA 傳輸延遲與網路擁塞風險。
5. **無縫接力生成與快取保留：** Decode 節點確認 RDMA 寫入完成後，立即向客戶端回傳來自 Prefill 的首個 token $y_0$，並從下一個 token $y_1$ 開始接手自回歸生成串流；同時 Prefill 節點預設會保留該請求的快取狀態最長 **300 秒**，以備後續重試或前綴復用。

---

## 5. Rust Workspace 結構、六大 Crates 與 CLI / Python 整合

Infire 的原始碼倉庫採用模組化設計，編譯環境需求為 **Rust Edition 2024** 與 **CUDA Toolkit >= 13.0**。整個 Workspace 清晰劃分為六個核心 Crate，涵蓋從底層 GPU Kernel 到上層 Python 綁定的完整堆疊：

| Crate 名稱 | 核心職責與工程定位 |
| :--- | :--- |
| **`infire`** | 核心推論引擎實作，包含 MLA/MoE 模型結構、Continuous Batching 排程與 Paged KV Cache 管理 |
| **`cuda-jit`** | 透過即時編譯與 Rust FFI 封裝客製化 CUDA Kernel，支援高效率 FP8 與注意力融合算子 |
| **`infire-server`** | 提供 OpenAI 相容的 HTTP API 伺服器與分離式協調器 **`infire-server-router`**（基於 `hyper 1.6` 與 `tokio 1.43`） |
| **`infire-model-bundle`** | 處理模型權重封裝、Safetensors 讀取與格式驗證 |
| **`infire-py`** | 提供 **Python 3.13+** 原生綁定，包含非同步 / 輪詢介面 `poll()`，方便整合至現有 Python MLOps 工具鏈 |
| **`tensor-layout`** | 專責多 GPU 張量切分（TP/PP）與跨節點記憶體佈局計算的輔助工具 |

在開發與測試部署上，開發者既可以直接編譯執行 `infire-server` 啟動相容 OpenAI `/v1/chat/completions` 的推論端點與 Router，也能透過 `infire-py` 在 Python 3.13+ 環境中以原生 Rust 效能執行批次推論或自訂排程迴圈。

---

## 6. 工程反思：為何 Cloudflare 選擇開源 Infire，並把重心轉向代理層？

既然 Infire 在 8× H200 上已經跑出領先 SGLang 的實測數據，為何 Cloudflare 卻選擇將其定調為「Apache-2.0 參考實作」開源，而非全面取代內部所有生產環境引擎？Cloudflare 在部落格文章中給出了非常務實的系統工程反思：

- **Rust 帶來的確定性確實真實存在，但生態系維護成本極高：** 用 Rust 重寫推論引擎確實消除了 Python 層的調度抖動，並帶來極佳的記憶體安全與並發可控性；然而，前沿模型架構（新的 Attention 變體、量化格式、投機解碼演算法）幾乎每週都在演進，而整個 AI 社群（vLLM、SGLang、FlashInfer）的創新重心仍深度綁定在 Python 與 C++/CUDA 生態中。單靠一個團隊從頭追趕所有新模型與新算子的邊際成本過高。
- **把高槓桿工程力投向「代理層（Agent Layer）」：** 隨著工作負載從單純的「單次對話補全」全面轉向「多步驟編碼代理與工具呼叫（Tool-calling Agents）」，決定最終系統效能與成本的瓶頸，往往在於代理迴圈的上下文管理、前綴快取路由（Prefix-aware Routing）、工具沙盒協同與工作流編排。因此，Cloudflare 決定將底層推論引擎的成果開源回饋社群，自身則專注於在成熟的 SGLang 與 vLLM 之上建構更具價值的代理層抽象。

對 AI 系統工程師而言，Infire 不僅是一份證明「純 Rust 也能寫出頂尖效能 LLM 推論引擎」的硬核教科書，其分離式 PD 的 RDMA 驗證協議、交錯式 Prefill 排程，以及用 AI Agent 最佳化 CUDA Kernel 的工作流，更是值得直接借鏡的實戰範本。

<p class="mfig-source-note"><span class="mfig-source-label">參考資料與原始碼連結</span> <a href="https://blog.cloudflare.com/open-sourcing-infire/" target="_blank" rel="noopener noreferrer">Open-sourcing Infire: Lessons from building an inference engine in Rust</a> · <a href="https://github.com/cloudflareresearch/infire" target="_blank" rel="noopener noreferrer">cloudflareresearch/infire (GitHub)</a> · <a href="https://github.com/cloudflareresearch/infire/blob/main/docs/disagg-pd.md" target="_blank" rel="noopener noreferrer">Infire Disaggregated PD Architecture Doc</a> · <a href="https://docs.rs/mooncake-rs/" target="_blank" rel="noopener noreferrer">mooncake-rs (docs.rs)</a> · <a href="https://github.com/kvcache-ai/Mooncake" target="_blank" rel="noopener noreferrer">kvcache-ai/Mooncake (GitHub)</a></p>
