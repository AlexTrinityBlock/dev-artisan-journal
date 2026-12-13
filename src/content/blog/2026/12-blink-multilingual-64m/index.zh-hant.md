---
title: "Blink 超快速輕量嵌入模型深度解析：以 64M 靜態查表逼近 LaBSE 99.1% 多語品質"
description: "深入解析 MinishLab 開源的 blink-multilingual-64M：覆蓋 57 種書寫系統的 250k WordPiece 分詞器、六階段 Tokenlearn 與 bekko 對比訓練管線、MMTEB 與 HAKARI 基準數據、Rust model2vec-rs 推論引擎，以及官方 model2vec 實現的容器部署遙測（3.5 ms 單筆延遲、0.10–0.13 s 256 段批次編碼、約 540 MiB 待機與 790 MiB 載入峰值 RAM）。"
pubDate: 2026-12-06T13:26:05+01:00
category: "AI"
tags: ["Embeddings", "Blink", "Model2Vec", "Multilingual", "Static Embeddings", "Information Retrieval", "Rust"]
keywords: ["blink-multilingual-64M", "Model2Vec", "model2vec-rs", "Tokenlearn", "MMTEB 基準測試", "HAKARI", "靜態詞向量", "多語言 RAG", "Rust AI", "AI 工程師"]
featured: false
author: "Alex.Hsiao"
readTime: "11 min read"
cardImage: ./cover.webp
cardImageAlt: "minishlab/blink-multilingual-64M 文章封面，結合 Blink 官方標誌、MinishLab 徽章，以及 51.60 MMTEB 分數、3.5 ms 單筆查詢延遲、0.10–0.13 s 256 段批次編碼與約 540 MiB 待機 / 790 MiB 載入峰值 RAM 指標"
---

在本機與低資源容器化 RAG 系統中，文字嵌入（Text Embedding）長期受限於兩難局面：小型 Transformer 模型（如 `LaBSE` 或 `bge-m3`）雖然具備跨語言語意理解能力，卻得承擔 `O(L^2)` 的自我注意力計算成本、動輒數百 MB 至數 GB 的 PyTorch 執行期記憶體，以及沒有 GPU 時慢如龜速的建索引吞吐量；而呼叫雲端嵌入 API 則帶來網路延遲、費用累積與資料外洩疑慮。無 Transformer 層、推論複雜度僅為 `O(L)` 的靜態詞向量查表模型（Static Embeddings）正打破這個瓶頸。由 MinishLab 開源的 **`minishlab/blink-multilingual-64M`**（MIT 授權）以僅 **64.0M 參數**、原生 **256 維**輸出、支援最高 **`max_length: 8192`** 的規格（`float32` 權重 **256 MB**，`int8` 量化版約 **75.6 MB**），在幾乎零運算負擔的前提下，於多語基準 MMTEB 上追平老牌 Transformer 標竿 `LaBSE` 的 **99.12%** 品質，成為目前無 GPU 環境極具實戰價值的多語嵌入首選。

<p class="mfig-source-note"><strong>官方模型與原文來源：</strong>模型權重與 Model Card <a href="https://huggingface.co/minishlab/blink-multilingual-64M" target="_blank" rel="noopener noreferrer">minishlab/blink-multilingual-64M</a>；家族模型合集 <a href="https://huggingface.co/collections/minishlab/blink-6af55692b7d988a30e32bb0e" target="_blank" rel="noopener noreferrer">MinishLab Blink Collection</a>；推論套件與原始碼 <a href="https://github.com/MinishLab/model2vec" target="_blank" rel="noopener noreferrer">MinishLab/model2vec</a> 與 Rust 引擎 <a href="https://github.com/MinishLab/model2vec-rs" target="_blank" rel="noopener noreferrer">MinishLab/model2vec-rs</a>；官方發佈說明 <a href="https://minish.ai/blog/2026-12-01-model2vec-0110/" target="_blank" rel="noopener noreferrer">Model2Vec 0.11.0: 35x faster encoding with Rust</a> 與 <a href="https://minish.ai/packages/model2vec/models/" target="_blank" rel="noopener noreferrer">Minish Models Documentation</a>；對比訓練語料與配方 <a href="https://huggingface.co/blog/hotchpotch/bekko-static-embedding" target="_blank" rel="noopener noreferrer">Bekko Static Embedding Recipe</a>。</p>

---

## 實際部署遙測：官方 `model2vec` 實現的延遲表現與記憶體代價

評斷一個輕量嵌入模型是否真正適合生產環境，不能只看公開排行榜，更要看實際容器化部署後的推論延遲、映像檔體積與記憶體峰值。我們將 `minishlab/blink-multilingual-64M` 以**官方 `model2vec` 實現**部署進容器化檢索服務中，得到以下實測運作指標：

| 實測指標 | 官方 `model2vec` 實現數值 | 環境與實測說明 |
| :--- | :---: | :--- |
| **映像檔大小** | **`847 MB`** | 含官方 `model2vec` 套件與 Rust 後端相依 |
| **待機 RAM** | **約 `540 MiB`** | 模型載入完成後的常駐記憶體用量 |
| **載入峰值 RAM** | **約 `790 MiB`** | 初始化載入階段峰值記憶體 |
| **單筆查詢延遲** | **`3.5 ms`** | 單筆查詢文字編碼耗時 |
| **256 段批次編碼** | **`0.10–0.13 s`** | 單次 256 段分塊批次編碼耗時 |
| **容器 `mem_limit`** | **`1g`** | 設為 `640m` 會觸發 OOM killer，需從 `512m` 調高 |

在極致低延遲的背後，官方實現也帶來了一項值得工程團隊留意的**記憶體代價**：

- **雙份 `float32` 權重表導致 RAM 預期翻倍**：原先預期常駐 RAM 僅需 `300–400 MiB`，但官方實現實際佔用約翻倍（待機約 `540 MiB`、載入峰值約 `790 MiB`）。原因在於 `model2vec` 在 **Python 端與其 Rust 後端各存了一份 `float32` 權重表**，使得模型載入與駐留期間承擔了雙重記憶體開銷。
- **容器 `mem_limit` 調高與主機記憶體壓力**：由於載入峰值達到約 `790 MiB`，實測若將容器記憶體上限設為 `640m` 會直接被 Linux OOM killer 殺掉，因此 `mem_limit` 必須從 `512m` 調高為 `1g`。在實體 RAM `11 GiB`、且已使用 `8.9 GiB` swap 的主機上，這多出的約 `300 MiB` 本身不算大，但確實讓原本已偏緊的主機記憶體更加吃緊。

<figure class="fig">
<img src="/images/blink-multilingual/fig05-production-reembed-telemetry.svg" alt="官方 model2vec 實現部署遙測圖：映像檔 847 MB、單筆查詢 3.5 ms、256 段批次編碼 0.10–0.13 s、待機約 540 MiB 與載入峰值約 790 MiB RAM，及雙份 float32 權重表的記憶體代價" width="960" height="420" loading="lazy" />
<figcaption>FIG 05 // 官方 model2vec 實現部署遙測總覽：單筆查詢延遲 3.5 ms、256 段批次編碼 0.10–0.13 s，映像檔大小 847 MB；因 Python 端與 Rust 後端各存一份 float32 權重表，待機 RAM 約 540 MiB、載入峰值約 790 MiB，容器 mem_limit 需調高至 1g。</figcaption>
</figure>

在檢索排序品質方面，我們先前也曾在[521 題中文為主真實對話混合檢索實測](/zh-hant/blog/2026/12-low-resource-embeddings-benchmark/)中，將 `blink-multilingual-64M` 與 `BM25` 透過 RRF（Reciprocal Rank Fusion）結合測試。結果顯示當 RRF 向量權重設為 `w=0.3` 時，`blink-multilingual-64M` 能取得 **R@10 43.3**、**R@20 57.3** 與 **MRR 33.2** 的穩定表現——不僅大幅超越現行雜湊向量基線（`w=1.0` 僅 R@10 34.4 / MRR 27.5），在 R@20 召回率上更微微領先純 `BM25`（56.4）與 `bekko-static-1024`（56.3），同時換來 `3.5 ms` 單筆查詢與 `0.10–0.13 s`（256 段）批次編碼的極低延遲。

---

## 模型架構與六階段訓練管線

`blink-multilingual-64M` 在執行期的架構極為單純：它完全移除 Transformer 注意力層與前饋網路，本質上就是一張「**250,000 × 256 維**」的詞彙嵌入查表矩陣加上均勻池化（Mean Pooling）與 L2 正規化，因此複雜度嚴格為輸入長度的線性時間 `O(L)`。真正讓這張查表矩陣具備跨語言深層語意能力的，是 MinishLab 精心設計的**六階段訓練管線**：

<figure class="fig">
<img src="/images/blink-multilingual/fig03-blink-6step-pipeline.svg" alt="minishlab/blink-multilingual-64M 六階段訓練與 O(L) 推論管線圖：從 57 種書寫系統 250k WordPiece、bge-m3 蒸餾初始化、4M 多語 C4 Tokenlearn、64M bekko 對比學習、0.8/0.2 模型權重平均到 104 種 NLLB 語言代碼偏移" width="960" height="500" loading="lazy" />
<figcaption>FIG 03 // blink-multilingual-64M 六階段訓練與 O(L) 推論管線：透過無 [UNK] 的 57 書寫系統詞表、bge-m3 PCA 降維初始化、Tokenlearn 蒸餾、64M bekko 對比訓練、Model Soup 權重平均與 NLLB 語言代碼偏移，將高品質多語語意壓縮進 250k × 256 靜態矩陣。</figcaption>
</figure>

### Step 1：覆蓋 57 種書寫系統的 250k WordPiece 分詞器（零 `[UNK]`）

傳統多語靜態模型最常在非拉丁語系翻車——標準 WordPiece 在遇到未收錄的 Unicode 字元時會直接退化為 `[UNK]`，例如在 Flores 資料集上，標準分詞器就曾遺失高達 **10% 的泰文**與 **23% 的寮文**字元。為徹底解決此問題，`blink-multilingual-64M` 採用包含 **250,000 個 token** 的不分大小寫（uncased）WordPiece 分詞器：

- **覆蓋 57 種書寫系統且零 `[UNK]`**：完整囊括拉丁、漢字、假名、諺文、阿拉伯、天城、泰文、寮文等 57 種書寫系統，確保任意多語輸入都不會掉字。
- **針對中日文補強整詞切分**：額外納入 **20,000 個中文詞條**與 **10,000 個日文詞條**，避免 CJK 語料被拆成過於零碎的單字元，讓中文與日文的靜態查表能直接命中完整的雙字詞或常用專有名詞。

### Step 2：以 `BAAI/bge-m3` 進行平均池化降維至 PCA 256d 與 SIF 加權

靜態嵌入矩陣若從隨機初始化開始訓練，收斂極慢且泛化不佳。MinishLab 改以強大的多語神經模型 `BAAI/bge-m3` 作為教師模型進行結構化初始化：先提取詞彙表徵並做平均池化（Mean Pooling），接著透過 **PCA 將維度直接壓縮至原生 256 維**，同時套用 **SIF（Smooth Inverse Frequency）詞頻加權**，自動壓低高頻停用詞（如「的」、「is」、「the」）在句子平均向量中的權重，凸顯關鍵實詞的語意方向。

### Step 3：Tokenlearn 在 4M 多語 C4 文本上的餘弦蒸餾

完成初始化後，模型進入 `Tokenlearn` 階段：在涵蓋多國語言的 **400 萬筆（4M）多語 C4 文本**上，以餘弦相似度損失（Cosine Loss）對齊靜態池化向量與教師模型輸出。這一步的目標是讓 256 維靜態查表在真實長句與多樣語域中，完整吸收教師模型的一般語意幾何結構，為後續的檢索微調打下穩固基底。

### Step 4：64M 筆 `bekko` 對比資料與 9 種 NLLB 語言訓練

光靠蒸餾還不足以應付「查詢 vs. 段落」的非對稱檢索任務。第四階段導入大規模對比學習（Contrastive Learning），在 **6,400 萬筆（64M）`bekko` 多語對比資料**搭配 **9 種 NLLB 語言**語料上進行訓練：

- 採用 **MNRL（Multiple Negatives Ranking Loss）** 對比損失函數，溫度參數設為 **`τ = 0.05`**。
- 使用高達 **`4096` 的超大 batch size** 訓練 **2 個 epochs**，讓每個樣本在單一步驟中都能與數千個批次內負樣本拉開距離。
- 直接在**原生 256 維**空間最佳化，無需仰賴外部降維或事後截斷。

### Step 5：權重平均正則化（Model Soup）

純對比訓練雖然能大幅拉高檢索分數，卻容易讓向量空間過度特化於檢索任務，進而損害分類、分群或語意相似度（STS）等通用能力。因此第五階段採用 Model Soup 權重平均正則化，將階段四與階段三的模型權重依固定比例線性融合：

`W_final = 0.8 × W_contrastive + 0.2 × W_tokenlearn`

這個簡單的 `0.8 / 0.2` 融合策略，成功在「高檢索準確率」與「通用多語語意幾何」之間取得極佳平衡。

### Step 6：104 種 NLLB 語言代碼偏移（`λ = 0.05`）

針對跨語種辨識與多語區分任務，最後一步導入覆蓋 **104 種 NLLB 語言**的質心偏移（Centroid Shift，權重 **`λ = 0.05`**），為不同語言的 token 微幅注入可區分的語言空間偏移量。根據官方消融實驗數據，這項幾乎不佔額外推論成本的微調，直接讓 **`IndicLangClassification` 分數從 `26.3` 暴漲至 `64.9`（+38.6 分）**，而對所有非語種辨識任務的平均影響僅微降 **`0.07`**，可說是極高性價比的收尾設計。

---

## 官方基準測試：MMTEB（131 / 96 項任務）與 HAKARI 檢索

在官方發佈的 Model Card 評測中，`minishlab/blink-multilingual-64M` 接受了 **MMTEB v2**（131 項全任務與排除英文後的 96 項非英文任務）以及專注於實戰檢索長度的 **HAKARI**（512 tokens 上下文）雙重檢驗：

| 模型 | 架構與維度 | MMTEB 均分（131 任務） | 非英文均分（96 任務） | Retrieval（檢索） | Rerank（重排） | STS（語意相似） | Clustering（分群） | HAKARI MNanoBEIR | HAKARI NanoBEIR-en | HAKARI NanoMIRACL |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `LaBSE` | Transformer (768d) | **52.06** | — | 33.17 | 50.20 | 65.35 | 38.08 | — | — | — |
| `blink-multilingual-64M` | 靜態查表 (256d) | 51.60 | **51.38** | **47.52** | **52.61** | **67.47** | **39.67** | **41.18** | 47.57 | 65.41 |
| `bekko-static-embedding-v1` (1024d) | 靜態查表 (1024d) | 50.18 | — | — | — | — | — | — | — | — |
| `bekko-static-embedding-v1` (256d) | 靜態查表 (256d) | 48.37 | 47.00 | — | — | — | — | 39.64 | **47.62** | **66.52** |
| `potion-multilingual-128M` | 靜態查表 (256d) | 47.67 | 47.39 | — | — | — | — | 31.83 | 36.74 | 47.76 |

<figure class="fig">
<img src="/images/blink-multilingual/fig04-mmteb-hakari-benchmark.svg" alt="MMTEB v2（131 與 96 項任務）及 HAKARI 檢索基準比較圖：blink-multilingual-64M 取得 51.60 分達 LaBSE（52.06）的 99.1%，且在 HAKARI MNanoBEIR 取得 41.18 領先 bekko-256d 與 potion-128M" width="960" height="480" loading="lazy" />
<figcaption>FIG 04 // 官方基準評測對照：左圖顯示 blink-multilingual-64M（256d）於 MMTEB v2 131 項任務拿下 51.60（逼近 768d Transformer 模型 LaBSE 52.06 的 99.12%），且非英文 96 項任務維持 51.38；右圖顯示在 HAKARI 檢索（nDCG@10, 512 tok）中，blink-64M 於多語 MNanoBEIR（41.18）領先 bekko-256d（39.64）與 potion-128M（31.83）。</figcaption>
</figure>

這組基準數據揭露了三個相當關鍵的技術訊號：

1. **以 256 維靜態查表達成 LaBSE 99.12% 的整體品質，且檢索項目全面反超**：`blink-multilingual-64M` 的 MMTEB 總均分 **51.60** 幾乎與 768 維的 `LaBSE`（**52.06**）齊平；更值得注意的是，在 RAG 最核心的四項子任務中，`blink-64M` 反而全面勝過 `LaBSE`——**Retrieval（47.52 vs 33.17，領先 +14.35 分）**、**Rerank（52.61 vs 50.20）**、**STS（67.47 vs 65.35）** 與 **Clustering（39.67 vs 38.08）**。
2. **非英文語境幾乎沒有落差**：排除英文任務後，其餘 **96 項多語任務均分為 `51.38`**，相較全任務 `51.60` 僅差 `0.22` 分，證明 57 書寫系統詞表與 NLLB 語言對齊確實有效守住非英語系表現。
3. **大幅領先上一代靜態多語模型**：在同樣 256 維度下，`blink-64M`（`51.60`）領先自家前代 `potion-multilingual-128M`（`47.67`）近 4 分、領先 `bekko-static-embedding-v1` 256d（`48.37`）超過 3.2 分，甚至以四分之一維度擊敗 1024 維的 `bekko-v1`（`50.18`）。在 HAKARI 14 語種 `MNanoBEIR` 檢索上，`blink-64M` 也以 **`41.18`** 取得最佳成績；`NanoBEIR-en`（`47.57`）與 `NanoMIRACL`（`65.41`）則與 `bekko-256d`（`47.62` / `66.52`）旗鼓相當，遠勝 `potion-128M`（`36.74` / `47.76`）。

---

## Rust 推論引擎（`model2vec 0.11.0` / `model2vec-rs`）與程式碼整合

`blink` 系列之所以能跑出驚人的單機吞吐量，除了模型本身的 `O(L)` 結構外，另一半功勞來自 MinishLab 在 `model2vec 0.11.0` 的底層重寫。從 `0.11.0` 版起，Python 套件 `model2vec` 的推論核心全面切換為純 Rust 實作的 **`model2vec-rs`（`0.4.0`）**：

- **35 倍推論加速**：官方基準顯示，同家族的 `blink-8M` 在 `model2vec 0.11.0` 上達到每秒 **`218,289` 篇文件**的編碼速度，比前一代純 Python/NumPy 實作（`0.10.0`）整整快了 **`35×`**。
- **零重型相依套件**：預設推論完全**不需要安裝 `torch` 與 `transformers`**，大幅縮減 Docker 映像檔體積與冷啟動時間，非常適合無伺服器函式（Serverless）或精簡版微服務容器。
- **支援 `int8` 量化版**：除了標準 `float32`（256 MB）權重外，官方倉庫也直接提供 `int8` 量化權重（磁碟僅約 **75.6 MB**），在記憶體極度吃緊的邊緣裝置上可進一步壓低駐留空間。

<figure class="fig">
<img src="/images/blink-multilingual/fig01-speedup-official.avif" alt="MinishLab 官方 Model2Vec 0.11.0 推論加速比較圖：底層換裝 Rust model2vec-rs 引擎後，編碼速度較 0.10.0 提升達 35 倍" width="1200" height="468" loading="lazy" />
<figcaption>FIG 01 // 官方效能比較（來源：MinishLab Model2Vec 0.11.0 發佈報告）：切換至 Rust 引擎 model2vec-rs 後，靜態嵌入模型的批次編碼吞吐量達到前代版本的 35 倍。</figcaption>
</figure>

<figure class="fig">
<img src="/images/blink-multilingual/fig02-speed-vs-mteb-official.avif" alt="MinishLab 官方速度與 MTEB 分數帕雷托前沿比較圖：比較 blink 模型與傳統 Transformer 模型的每秒文件吞吐量與 MTEB 表現" width="1200" height="747" loading="lazy" />
<figcaption>FIG 02 // 官方帕雷托前沿圖（來源：MinishLab 模型文件）：在 MTEB 品質與每秒編碼文件數的雙軸座標上，blink 系列將靜態模型的準確率推升至逼近 Transformer 水準，同時維持數個數量級的速度優勢。</figcaption>
</figure>

以下提供三種常見環境的整合範例，包含標準 Python（`model2vec`）、原生 Rust（`model2vec-rs`）以及相容既管線的 `sentence-transformers` 寫法：

### 1. Python（`model2vec`，推薦無 PyTorch 輕量部署）

```bash
pip install model2vec
```

```python
from model2vec import StaticModel

# 載入模型（無需 torch 與 transformers）
model = StaticModel.from_pretrained("minishlab/blink-multilingual-64M")

texts = [
    "如何設定低資源 Docker 容器的記憶體上限？",
    "How to configure memory limits for low-resource Docker containers?",
]
embeddings = model.encode(texts)
print(embeddings.shape)  # (2, 256)
```

### 2. Rust（`model2vec-rs`，極致吞吐與原生二進位部署）

```toml
# Cargo.toml
[dependencies]
model2vec-rs = "0.4"
```

```rust
use model2vec_rs::model::StaticModel;

fn main() -> anyhow::Result<()> {
    let model = StaticModel::from_pretrained("minishlab/blink-multilingual-64M", None, None, None)?;
    let sentences = vec![
        "如何設定低資源 Docker 容器的記憶體上限？".to_string(),
        "How to configure memory limits for low-resource Docker containers?".to_string(),
    ];
    let embeddings = model.encode(&sentences);
    println!("Encoded {} vectors of dim {}", embeddings.len(), embeddings[0].len());
    Ok(())
}
```

### 3. `sentence-transformers`（相容既有 Python RAG 框架）

若你的專案已經深度綁定 `sentence-transformers` 介面，也可以直接載入模型：

```python
from sentence_transformers import SentenceTransformer

model = SentenceTransformer("minishlab/blink-multilingual-64M")
embeddings = model.encode([
    "如何設定低資源 Docker 容器的記憶體上限？",
    "How to configure memory limits for low-resource Docker containers?",
])
print(embeddings.shape)  # (2, 256)
```

---

## 實務取捨與架構建議

儘管 `blink-multilingual-64M` 在速度、記憶體與多語基礎分數上表現極為亮眼，工程團隊在導入時仍需看清靜態模型的物理邊界，並搭配正確的檢索架構：

1. **缺乏上下文注意力（No Contextual Attention）**：靜態查表無法根據上下文動態消歧多義詞（例如「蘋果手機」與「吃蘋果」中的「蘋果」共用同一個詞向量）。因此對於需要細膩語法推理或精準長文語意匹配的任務，高參數神經編碼器（如 `bekko-a8m` 或 `bge-m3`）仍有上限優勢。
2. **長文件平均池化的訊號稀釋**：雖然模型支援 `max_length: 8192`，但把數千個 token 直接做均勻平均，會讓少數核心關鍵詞被大量背景文字稀釋。實務上建議依然維持 **256–512 tokens 的細粒度分塊（Chunking）**，才能發揮最佳檢索密度。
3. **最佳拍檔：`BM25 + blink`（RRF 降權 `w=0.3`）**：由於靜態查表對專有名詞、版本號、檔案路徑與程式符號的精準匹配不如稀疏檢索，千萬別單獨依賴純向量檢索。將 `BM25` 作為精準字詞錨定主力，再以較低權重（例如 **`w=0.3`**）融合 `blink-multilingual-64M` 的跨語與同義詞語意訊號，便能在官方 `model2vec` 實現 **約 `540 MiB` 待機**（**載入峰值約 `790 MiB`**，容器配置 **`mem_limit: 1g`**）的記憶體代價下，換取 **`3.5 ms` 單筆查詢**與 **`0.10–0.13 s`（256 段）批次編碼**的極低延遲，獲得最穩健的生產級檢索體驗。

<p class="mfig-source-note"><strong>完整官方參考連結：</strong>模型主頁 <a href="https://huggingface.co/minishlab/blink-multilingual-64M" target="_blank" rel="noopener noreferrer">minishlab/blink-multilingual-64M</a>；Blink 系列合集 <a href="https://huggingface.co/collections/minishlab/blink-6af55692b7d988a30e32bb0e" target="_blank" rel="noopener noreferrer">MinishLab Blink Collection</a>；Python 套件 <a href="https://github.com/MinishLab/model2vec" target="_blank" rel="noopener noreferrer">MinishLab/model2vec</a>；Rust 推論引擎 <a href="https://github.com/MinishLab/model2vec-rs" target="_blank" rel="noopener noreferrer">MinishLab/model2vec-rs</a>；發佈技術部落格 <a href="https://minish.ai/blog/2026-12-01-model2vec-0110/" target="_blank" rel="noopener noreferrer">Model2Vec 0.11.0: 35x faster encoding with Rust</a>；模型文件 <a href="https://minish.ai/packages/model2vec/models/" target="_blank" rel="noopener noreferrer">Minish Models Documentation</a>；對比訓練配方 <a href="https://huggingface.co/blog/hotchpotch/bekko-static-embedding" target="_blank" rel="noopener noreferrer">Bekko Static Embedding Recipe</a>；本站延伸實測 <a href="/zh-hant/blog/2026/12-low-resource-embeddings-benchmark/">521 題低資源嵌入實測報告</a>。</p>
