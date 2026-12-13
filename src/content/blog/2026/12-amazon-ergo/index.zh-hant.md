---
title: "Amazon Ergo 深度解析：1.1T 開源權重編碼 MoE、3:1 混合注意力與 Trainium3SR 2,200 tok/s 推論"
description: "深入解析 Amazon Frontier Model Research 推出的 1.1T 總參數（55B 啟動）開源權重模型 Amazon Ergo：1M 上下文、3:1 SWA-512 + Global NoPE 混合注意力、ReLU² MoE 專家、3.24B Ergo-dspark 投機解碼草稿模型，以及 Trainium3 / SGLang / vLLM 部署指南。"
pubDate: 2026-12-06T23:15:36+01:00
category: "AI Research"
tags: ["LLM", "Amazon Ergo", "MoE", "Speculative Decoding", "Coding Agents", "Trainium3", "SGLang", "vLLM"]
keywords: ["Amazon Ergo", "Mixture of Experts (MoE)", "投機解碼", "Trainium3", "SGLang", "vLLM", "Coding Agents", "1M 上下文", "LLM 推論架構", "AI 工程師"]
featured: false
author: "Alex Trinity"
readTime: "10 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "收錄 AWS 官方 Introducing Amazon Ergo 視覺圖與模型規格的編輯封面"
---

# Amazon Ergo 深度解析：1.1T 開源權重編碼 MoE、3:1 混合注意力與 Trainium3SR 2,200 tok/s 推論

2026 年 12 月 1 日，**Amazon Frontier Model Research（FMR）** 正式發表並開源權重模型 **Amazon Ergo**——這是一款專為自主編碼代理（Autonomous Coding Agents）、長時程軟體工程與複雜推理工作流打造的 **1.1 兆（1.1T）總參數、每 token 啟動 55B 參數** 的純文字（Text-Only）稀疏混合專家（MoE）模型。Ergo 採用 **Amazon Ergo Open-Weights License** 免費釋出（允許商業使用，需遵守可接受使用政策），知識截止日期為 2026 年 6 月，並以原廠 `1,048,576`（1M）tokens 上下文與最高 `131,072`（128K）tokens 輸出長度，直接對齊大規模程式庫分析與代理式迭代開發需求。

<p class="mfig-source-note"><span class="mfig-source-label">官方原文來源</span> <a href="https://huggingface.co/Amazon-FMR/Ergo">Amazon-FMR/Ergo</a> · <a href="https://huggingface.co/Amazon-FMR/Ergo-dspark">Amazon-FMR/Ergo-dspark</a> · <a href="https://www.aboutamazon.com/amazon-ergo">Introducing Amazon Ergo</a> · <a href="https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-ergo-1-0.html">Amazon Ergo Model Card</a> · <a href="https://docs.sglang.io/cookbook/autoregressive/Amazon/Ergo">SGLang Ergo Cookbook</a> · <a href="https://recipes.vllm.ai/Amazon-FMR/Ergo">vLLM Ergo Recipe</a></p>

<figure class="mfig-frame">
  <img src="/images/amazon-ergo/fig01-launch-banner.avif" alt="Amazon Frontier Model Research 發布 Amazon Ergo 的官方宣傳橫幅，展示 1.1T 參數開源權重編碼代理模型登場" width="1200" height="600" loading="eager" />
  <figcaption>圖 1：Amazon Frontier Model Research 官方發表視覺圖——<em>Introducing Amazon Ergo</em>（圖源：<a href="https://www.aboutamazon.com/amazon-ergo">About Amazon</a>）。</figcaption>
</figure>

相較於傳統只在基準測試排行榜上追逐單次命中率（First-Attempt Accuracy）的模型，Amazon Ergo 在架構與系統設計上展現出極為鮮明的工程取向：一方面透過 **3:1 滑動視窗與全域無位置編碼混合注意力（3:1 SWA-512 + Global NoPE）** 與 **ReLU² 雙重啟動 MoE** 壓低百萬級上下文的記憶體與計算開銷；另一方面搭配專為代理迴圈設計的 **3.24B 投機解碼草稿模型（`Amazon-FMR/Ergo-dspark`）** 以及 **AWS Trainium3 / Trainium3SR** 硬體協同最佳化，將高參數量模型的推論吞吐推進至 **2,200 output tok/s**（有限預覽的 Trainium3SR Turbo 模式），同時維持每百萬輸入 tokens \$1、快取輸入 \$0.03、輸出 \$3 的極具競爭力定價。

---

## 1. 核心架構規格：1.1T 總參數與 55B 啟動的 ReLU² MoE 設計

從官方 `config.json` 與 [Amazon Ergo Model Card](https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-ergo-1-0.html) 揭露的結構參數來看，Ergo 並未盲目追求極端深層堆疊，而是維持 **64 層隱藏層（`hidden_size = 8,192`）** 的寬而穩健骨架，並將計算密度精準分配給稀疏路由專家：

| 架構維度 | 規格數值與設定 | 工程設計意涵 |
| :--- | :--- | :--- |
| **總參數 / 啟動參數** | `1.1T` 總參數 / `55B` active per token | 在 1T+ 容量下維持約 5% 的極低啟動比例，兼顧知識容量與推論速度 |
| **隱藏層總數與組成** | `64` 層（`1` 層稠密暖身層 + `63` 層 MoE 層） | 第 0 層使用稠密 ReLU²（`first_dense_intermediate_size = 32,768`）穩定早期特徵分佈 |
| **路由專家（Routed Experts）** | `256` 個 ReLU² 專家，每 token 啟動 `top-8`（`moe_intermediate_size = 4,096`） | 採用 `sigmoid_topk` 路由與 `deepseek` 負載平衡策略 |
| **專家輸出縮放與正規化** | `moe_routed_scaling_factor = 2.8284`（$\approx 2\sqrt{2}$），`moe_expert_output_rms_norm = true` | 穩定多專家加權合併時的數值尺度，避免深層殘差流發散 |
| **共享專家（Shared Expert）** | `1` 個常駐共享 ReLU² 專家（`shared_intermediate_size = 8,192`） | 確保通用語法、推理與程式基礎知識不依賴路由決策即可穩定表徵 |
| **詞表與分詞器** | SentencePiece `ErgoTokenizer`（`vocab_size = 262,144`） | 內建 `CONTROL` token 框架以嚴格區分推理過程與工具呼叫（Tool Calls） |
| **上下文與輸出上限** | 輸入 `1,048,576`（1M）tokens / 輸出 `131,072`（128K）tokens | 支援整座大型程式碼倉庫載入與超長代理推理鏈 |

### 為何選擇 ReLU² 與「1 層稠密 + 63 層 MoE」？

Ergo 在前饋網路（FFN）與 MoE 專家全面採用 **ReLU²（Squared ReLU）** 作為激活函數。與 SwiGLU 需要三個線性投影矩陣（Gate、Up、Down）相比，ReLU² 結構更簡潔且天然具備高稀疏度特性；而首層採用 `first_dense_intermediate_size = 32,768` 的稠密層作為 Warmup，則能避免輸入嵌入（Embeddings）在尚未經過充分上下文混合前就過早進入離散路由，減少早期路由震盪。在路由機制上，`sigmoid_topk` 取代傳統 softmax top-k，搭配 `deepseek` 風格的無輔助損失負載平衡策略與 `moe_expert_output_rms_norm = true`，讓 256 個專家在超大規模訓練與 MXFP4 量化推論下仍能保持穩定的梯度與啟動分佈。

---

## 2. 3:1 混合注意力機制：SWA-512（GPT-J RoPE）+ Global NoPE

要在 `1,048,576`（1M）tokens 上下文中同時兼顧 KV Cache 記憶體佔用與遠距離依賴檢索（Needle-in-a-Haystack 與跨檔案符號追蹤），純全注意力（Full Attention）的二次方複雜度與 KV Cache 膨脹會迅速成為瓶頸。Amazon Ergo 採取了 **3:1 混合注意力架構（`global_attention_every_n_layers = 4`）**，將 64 層拆分為：

- **48 層局部滑動視窗注意力（Local Sliding-Window Attention, SWA-512）：** 每一層僅關注過去 **512 個 tokens** 的局部視窗，並採用 **GPT-J 風格的旋轉位置編碼（GPT-J RoPE，`rope_theta = 1,000,000`）**。這讓 75% 的注意力層保持極低的固定 KV Cache 足跡與線性計算時間，專注處理局部語法、縮排、變數作用域與區域邏輯。
- **16 層全域無位置編碼注意力（Global NoPE Attention）：** 每隔 4 層配置一層完整的全域注意力層，且刻意**移除位置編碼（NoPE, No Position Embedding）**。藉由移除位置編碼，全域層不會受限於 RoPE 在極長序列下的高頻衰減或外推失真，專職負責跨檔案、跨數十萬 tokens 的長程資訊聚合與全局語意對齊。
- **GQA 與 QK-Norm：** 全架構統一採用 **Grouped-Query Attention（64 個 Query 頭、8 個 KV 頭，`head_dim = 128`）**，將 KV Cache 壓縮至 MHA 的 $1/8$，並全數套用 **QK-Norm** 以防止長序列與低精度量化（MXFP4/MXFP8）下的注意力分數（Logits）爆炸。

<figure class="mfig-frame">
  <img src="/images/amazon-ergo/fig03-ergo-architecture.svg" alt="Amazon Ergo 混合架構圖：展示 64 層 3:1 SWA-512 與 Global NoPE 交錯結構、1 層稠密與 63 層 ReLU² MoE 專家配置，以及 Ergo-dspark 3.24B 投機解碼草稿模型的跨層特徵擷取機制" width="1120" height="560" loading="lazy" />
  <figcaption>圖 2：Amazon Ergo 1.1T 模型架構與 <code>Ergo-dspark</code> 投機解碼協同示意圖——展示 3:1 混合注意力週期、ReLU² MoE 路由拓樸，以及草稿模型從目標層 <code>[1, 16, 31, 46, 61]</code> 擷取隱藏狀態的流程。</figcaption>
</figure>

---

## 3. Ergo-dspark：專為 1.1T 模型打造的 3.24B 投機解碼草稿模型

在編碼代理工作流中，模型往往需要連續生成數千行程式碼補丁（Diff）、測試案例或結構化工具呼叫，單純依靠標準自回歸解碼（Autoregressive Decoding）很容易受限於 Memory Bandwidth。為此，Amazon FMR 同步開源了專屬的投機解碼草稿模型 **[`Amazon-FMR/Ergo-dspark`](https://huggingface.co/Amazon-FMR/Ergo-dspark)**（BF16 權重僅 **6.48 GB**）：

- **精簡而對齊的主幹（`DSparkDraftModel`）：** 總參數量 **3.24B**，僅包含 **5 層解碼器**，但刻意保留與主模型完全一致的隱藏維度（`hidden_size = 8,192`）與 GQA 配置（`64Q / 8KV`），並使用 `intermediate_size = 16,384` 與 `32,768` tokens 的滑動視窗。
- **跨層隱藏狀態擷取：** `Ergo-dspark` 不只看最後一層輸出，而是直接從 1.1T 主模型的第 **`[1, 16, 31, 46, 61]`** 層擷取多尺度隱藏表徵，精準捕捉從淺層詞法到深層語意的推理脈絡。
- **Block Size 8 與 Rank-256 Markov 信心頭：** 每次前向傳遞可一次提議 **`block_size = 8`** 個草稿 tokens，並透過內建的 **Rank-256 Markov confidence head** 動態評估草稿序列的接受機率，讓主模型能在單次平行驗證（Target Verification）中批量確認多個 tokens，大幅降低端到端延遲。

---

## 4. 公開權重格式與儲存規格

Amazon FMR 在 Hugging Face 上同步釋出了四種不同精度與用途的權重檢查點（Checkpoints），方便不同硬體規模的團隊直接下載部署：

| Hugging Face 倉庫 | 權重精度 | 總容量 | 適用場景 |
| :--- | :--- | :--- | :--- |
| [`Amazon-FMR/Ergo`](https://huggingface.co/Amazon-FMR/Ergo) | **MXFP4** | `626 GB` | 預設推薦開源權重，適合單節點 8×GPU（如 H200/B200）或 Trainium3 高吞吐部署 |
| `Amazon-FMR/Ergo-mxfp8` | **MXFP8** | `1.17 TB` | 追求極低量化誤差的高精度推論環境 |
| `Amazon-FMR/Ergo-bf16` | **BF16** | `2.22 TB` | 完整半精度基準權重，適合微調（Fine-tuning）、蒸餾與研究用途 |
| [`Amazon-FMR/Ergo-dspark`](https://huggingface.co/Amazon-FMR/Ergo-dspark) | **BF16** | `6.48 GB` | 搭配主模型啟用投機解碼的 3.24B 草稿模型 |

---

## 5. 基準測試表現：軟體工程、終端操作與長時程代理

根據 [`Amazon-FMR/Ergo` 官方 README](https://huggingface.co/Amazon-FMR/Ergo) 公布的基準測試成績，Ergo 在軟體工程修復（SWE）、終端機代理（Terminal-Bench）、超長時程任務與科學程式設計上皆展現出強勁實力：

<figure class="mfig-frame">
  <img src="/images/amazon-ergo/fig02-benchmarks.avif" alt="Amazon Ergo 官方基準測試長條圖，涵蓋 FMR-Bench、DeepSWE、FrontierSWE v2、Terminal-Bench 4.0、GDPval-AA 1.0 等多項指標" width="1200" height="645" loading="lazy" />
  <figcaption>圖 3：Amazon Ergo 官方基準測試總覽（圖源：<a href="https://huggingface.co/Amazon-FMR/Ergo">Amazon-FMR/Ergo</a>）。</figcaption>
</figure>

以下為官方公布的完整評測數據彙整：

| 基準測試（Benchmark） | 評測分數 | 評估領域說明 |
| :--- | :--- | :--- |
| **FMR-Bench — AI SWE** | `65.4` | Amazon FMR 內部大型 AI 軟體工程基準 |
| **FMR-Bench — Ultra Long Horizon** | `20.5` | 超長時程多步驟自主規劃與執行 |
| **FMR-Bench — Code Quality** | `32.1` | 生成程式碼的結構品質與可維護性 |
| **DeepSWE** | `74.2` | 深度軟體工程問題修復與驗證 |
| **FrontierSWE v2** | `31.5` | 前沿高難度真實世界程式庫除錯 |
| **Terminal-Bench 4.0** | `46.2` | 真實終端機環境指令操作與系統除錯 |
| **ProgramBench** | `23.5` | 綜合程式設計與演算法實作能力 |
| **Terminal-Bench Science 0.1** | `21.3` | 科學計算與研究環境終端任務 |
| **FrontierML** | `24.5` | 前沿機器學習工程與實驗任務 |
| **AutomationBench-AA** | `70.0` | 代理自動化工作流執行評測 |
| **GDPval-AA 1.0** | `86.2` | 經濟價值導向的知識型任務評估 |
| **Briefcase-AA 1.1** | `1615` Elo | 複雜實務代理任務競技場評分 |

---

## 6. 推論部署與定價：Amazon Bedrock（Trainium3）、SGLang 與 vLLM

### Amazon Bedrock 與 Trainium3SR 加速

在託管服務端，Amazon Ergo 已於 **Amazon Bedrock** 上線並運行於 **AWS Trainium3** 晶片之上，標準模式可提供 **`>400` output tok/s** 的穩定生成速度；而在有限預覽（Limited Preview）的 **Trainium3SR Turbo 模式** 下，更將單流輸出推論速度推升至最高 **`2,200` output tok/s**。這對需要數十輪「讀檔 → 修改 → 跑測試 → 修正」的自主編碼代理而言，能將原本數分鐘的等待壓縮至數秒內完成。

- **Amazon Bedrock 定價：** 輸入每百萬 tokens **\$1**、快取輸入（Cached Input）每百萬 tokens **\$0.03**、輸出每百萬 tokens **\$3**。
- **資料隱私保障：** 依託 **AWS Nitro System** 隔離架構，提供 **零資料保留（Zero Data Retention）** 保證，不會將客戶提示詞或程式碼用於模型訓練。

### SGLang 與 vLLM 開源第一天（Day-One）支援

針對自建叢集或地端私有化部署，Ergo 在發布首日即獲得主流推論引擎的完整支援：

- **SGLang（GPU 與 Trainium3）：** 官方提供專用映像檔 `lmsysorg/sglang:ergo`，並針對 `trn3.48xlarge` 執行個體提供 `sglang-neuron` 支援。詳細啟動參數與多節點分散式設定可參閱 [SGLang Ergo Cookbook](https://docs.sglang.io/cookbook/autoregressive/Amazon/Ergo)。
- **vLLM：** 社群與官方團隊已同步釋出標準部署配方 [vLLM Ergo Recipe](https://recipes.vllm.ai/Amazon-FMR/Ergo)，支援 MXFP4/MXFP8 權重載入與投機解碼管線。

### 官方建議取樣參數（Sampling Parameters）

為確保 `CONTROL` token 推理格式與長鏈生成品質，官方建議推論時採用以下取樣設定：

```json
{
  "temperature": 1.0,
  "top_p": 0.99,
  "max_tokens": 131072
}
```

---

## 7. 使用限制、代理迴圈實務與安全性評估

在實際導入生產環境前，開發者仍需留意 Amazon Ergo 幾項明確的設計邊界與限制：

1. **純文字模態（Text-Only）：** Ergo 不具備原生視覺或音訊輸入能力，無法直接解析 UI 截圖或架構圖，前端開發或視覺除錯需搭配外部多模態模型輔助。
2. **固定推理強度（Fixed Reasoning Effort）：** 模型目前不提供關閉思考鏈（Non-thinking mode）的開關，每次請求都會執行完整推理；這也是為何官方強烈建議搭配快取輸入（\$0.03/1M）與 `Ergo-dspark` 投機解碼來攤平推理 tokens 的延遲與成本。
3. **單次命中率與代理迴圈驗證：** 官方在 Model Card 中坦承，Ergo 的單次嘗試準確率（First-attempt accuracy）仍略遜於頂尖閉源旗艦模型；因此其最佳使用方式並非「一問一答」，而是放入具備自動化單元測試、編譯器回饋或 Linter 驗證的 **Agentic Loop** 中，發揮其高吞吐與低成本優勢進行多輪自我修正。
4. **安全治理與合規：** Ergo 已通過 **Amazon Frontier Model Safety Framework** 的風險評估，並隨模型發布提供符合 **EU AI Act** 規範的訓練資料摘要 PDF，確保企業合規採用。

---

## 總結

**Amazon Ergo** 代表了開源權重編碼模型的一次務實轉向：不再單純比較靜態基準的單次生成極限，而是從 **1.1T / 55B ReLU² MoE**、**3:1 SWA-512 + Global NoPE 1M 上下文**、**3.24B `Ergo-dspark` 投機解碼** 到 **Trainium3SR 2,200 tok/s** 硬體協同，全面針對「高頻率、長上下文、多輪驗證」的真實代理工作負載進行系統級最佳化。無論是在 Amazon Bedrock 上享受 \$1 / \$0.03 / \$3 的極致性價比，或是透過 SGLang / vLLM 自行託管 626 GB 的 MXFP4 權重，Ergo 都為 2026 年底的開源編碼代理生態樹立了一個極具指標性的新基準。

<p class="mfig-source-note"><span class="mfig-source-label">參考與延伸閱讀</span> <a href="https://huggingface.co/Amazon-FMR/Ergo">Amazon-FMR/Ergo</a> · <a href="https://huggingface.co/Amazon-FMR/Ergo-dspark">Amazon-FMR/Ergo-dspark</a> · <a href="https://www.aboutamazon.com/amazon-ergo">Introducing Amazon Ergo</a> · <a href="https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-ergo-1-0.html">Amazon Ergo Model Card</a> · <a href="https://docs.sglang.io/cookbook/autoregressive/Amazon/Ergo">SGLang Ergo Cookbook</a> · <a href="https://recipes.vllm.ai/Amazon-FMR/Ergo">vLLM Ergo Recipe</a></p>
