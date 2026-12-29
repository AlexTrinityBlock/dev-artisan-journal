---
title: "HorizonKV（HKV v0.9.0）深度解析：透過分層 NVMe KV 卸載在消費級硬體上跑出百萬 Token 長上下文"
description: "深入解析 HorizonKV（HKV v0.9.0，MIT）：以 L0–L4 分層 KV Cache 卸載實現 O(1) GPU 顯示卡記憶體（顯存）與主記憶體占用、Box-cap-Ball + Jensen 數學界線、融合 FlashDecode 與磁碟串流 .mbox 殘差、Zig SIMD RHT/WHT 量化與 AES-256-GCM 加密，以及 RULER 32K/64K、LongBench v2、百萬 Token Qwen4-35B-A3B 基準實測與誠實限制。"
pubDate: 2026-12-30T00:45:00+01:00
category: "AI Systems"
tags: ["HorizonKV", "KV Cache", "LLM Inference", "NVMe Offloading", "Long Context", "Zig", "Open Source"]
keywords: ["HorizonKV", "HKV v0.9.0", "KV cache offloading", "NVMe KV cache", "長上下文推論", "RULER 64K", "LongBench v2", "WHT quantization", "FlashDecode", "AES-256-GCM", "MLA", "GQA", "1M context", "SBOX-8", "Zig SIMD", "Qwen4-35B-A3B"]
featured: false
author: "Alex.Hsiao"
readTime: "12 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "HorizonKV（HKV）封面圖：呈現 610K MLA 冷查詢、131K 即時 AES-256-GCM 加密開銷與百萬 Token Qwen4-35B GPU 記憶體縮放之官方基準圖表"
---

# HorizonKV（HKV v0.9.0）深度解析：透過分層 NVMe KV 卸載在消費級硬體上跑出百萬 Token 長上下文

大型語言模型（LLM）在生成每個新字詞時，仰賴 **KV Cache（Key-Value 快取）**來記住前面讀過的上下文——你可以把它想像成夾在厚重小說裡的**便利貼書籤**，讓模型不必每寫一個字就從第 1 頁重頭讀起。然而這些書籤會隨上下文長度 $T$ 線性膨脹（$O(T)$），這也是百萬 Token 提示詞會迅速撐爆消費級顯示卡的原因。[**HorizonKV（`ashhart/HKV`，v0.9.0，MIT）**](https://github.com/ashhart/HKV) 把推論環境比擬成一間實體辦公室：**GPU VRAM（顯示卡記憶體）**是空間有限的**桌面**，**Host RAM（主機記憶體）**是旁邊的**活動推車**，而 **NVMe（非揮發性記憶體高速介面）SSD（固態硬碟）**則是**大型檔案倉庫**。透過將作用中的書籤嚴格限制在 **$O(1)$**（常數大小，不隨上下文長度成長）的桌面上，並以壓縮且具數學界線保證的箱子從倉庫按需取用，HorizonKV 能在 `Qwen4-35B-A3B` 上以 **`51.83 MiB`** 的活躍 full-attention GPU KV 快取（較原廠 `25.00 GiB` 縮小 **`493.9×`**）撐住 **`1,048,576` 個 Token**，且區塊邊界常駐 Host RAM 為 **`0.0000 GiB`**，並維持 **`8/8`（`100.0%`）** 的大海撈針召回率。

<p class="mfig-source-note"><span class="mfig-source-label">官方原文來源</span> <a href="https://github.com/ashhart/HKV" target="_blank" rel="noopener noreferrer">ashhart/HKV (GitHub)</a> · <a href="https://github.com/ashhart/HKV/releases/tag/v0.9.0" target="_blank" rel="noopener noreferrer">HorizonKV v0.9.0 Release</a> · <a href="https://github.com/ashhart/HKV/blob/main/TECHNICAL_REPORT.md" target="_blank" rel="noopener noreferrer">TECHNICAL_REPORT.md</a> · <a href="https://github.com/ashhart/HKV/blob/main/SECURITY.md" target="_blank" rel="noopener noreferrer">SECURITY.md</a> · <a href="https://github.com/ashhart/HKV/blob/main/SESSION_FORMAT.md" target="_blank" rel="noopener noreferrer">SESSION_FORMAT.md</a> · <a href="https://github.com/ashhart/HKV/blob/main/WINDOWS.md" target="_blank" rel="noopener noreferrer">WINDOWS.md</a> · <a href="https://github.com/ashhart/TensorFold/pull/12429" target="_blank" rel="noopener noreferrer">ashhart/TensorFold PR #12429</a> · <a href="https://arxiv.org/abs/2404.06654" target="_blank" rel="noopener noreferrer">RULER: What's the Real Context Size of Your Long-Context Language Models?</a> · <a href="https://arxiv.org/abs/2412.15204" target="_blank" rel="noopener noreferrer">LongBench v2: Towards Deeper Understanding and Reasoning on Realistic Long-context Multitasks</a> · <a href="https://arxiv.org/abs/2504.19874" target="_blank" rel="noopener noreferrer">TurboQuant: Online Vector Quantization with Near-optimal Distortion Rate</a> · <a href="https://arxiv.org/abs/2406.03482" target="_blank" rel="noopener noreferrer">QJL: 1-Bit Quantized JL Transform for KV Cache Quantization with Zero Overhead</a> · <a href="https://arxiv.org/abs/2404.00456" target="_blank" rel="noopener noreferrer">QuaRot: Outlier-Free 4-Bit Inference in Rotated LLMs</a> · <a href="https://arxiv.org/abs/2401.18079" target="_blank" rel="noopener noreferrer">KVQuant: Towards 10 Million Context Length LLM Inference with KV Cache Quantization</a> · <a href="https://arxiv.org/abs/2511.11907" target="_blank" rel="noopener noreferrer">KVSwap: Disk-aware KV Cache Offloading for Long-Context On-device Inference</a></p>

<section class="mfig-lead">
  <div class="mfig-lead-head">
    <span class="card-tag">30 秒重點總覽 // HORIZONKV (HKV v0.9.0 · MIT)</span>
    <p class="mfig-lead-kicker">專為凍結權重預訓練 Transformer 設計的 L0–L4 分層 KV 快取卸載系統：將活躍 GPU VRAM 與 Host RAM 嚴格控制在 O(1)，冷資料以純 Zig SIMD、融合 FlashDecode 與可選 AES-256-GCM 加密封存至 NVMe。</p>
    <h3 class="mfig-lead-title">驅動 HKV v0.9.0 的三大工程突破。</h3>
    <p class="mfig-lead-sub">免重訓練、可重現驗證的實測驗證紀錄，橫跨 Apple Silicon MLX、PyTorch CUDA/ROCm 與 Windows 11。</p>
  </div>
  <div class="mfig-lead-grid">
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18"/><path d="M8 15h8"/></svg></div>
      <div class="mfig-tag">01 / O(1) 記憶體占用</div>
      <h4>百萬 Token 下縮減 493.9× GPU KV</h4>
      <p>Qwen4-35B-A3B 由原廠 25.00 GiB full-attention KV 降至 51.83 MiB 活躍 GPU KV，區塊邊界 Host RAM 為 0.0000 GiB。</p>
      <div class="mfig-meta">1,048,576 TOK · 8/8 召回</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/></svg></div>
      <div class="mfig-tag">02 / 融合 FLASHDECODE</div>
      <h4>冷解碼最高加速 35.1×</h4>
      <p>Split-K Metal/HIP/CUDA 核心融合零丟棄矩量殘差與磁碟串流 .mbox，讓 GQA/MHA Host RAM 驟降 65.6×–65.8×。</p>
      <div class="mfig-meta">V0.8.0 · KL 最高降低 21.2×</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/></svg></div>
      <div class="mfig-tag">03 / ZIG 核心 + AEAD</div>
      <h4>零 OpenSSL SIMD 與 AES-256-GCM</h4>
      <p>可選純 Zig 原生核心帶來 SBOX-8 4.81×–5.27× MLA 冷查詢加速，即時加密預填充開銷由 +24.01% 降至 +12.20%。</p>
      <div class="mfig-meta">V0.9.0 · 2026-12-29</div>
    </div>
  </div>
</section>

<figure class="mfig"><img src="/images/horizonkv-hkv/official-v021-flat-kv.avif" alt="HorizonKV v0.2.1 官方基準橫幅，展示至 1,048,576 Token 時維持平坦的 30.97 GiB GPU 記憶體與線性飆升至 57.59 GiB 的原廠對比" width="1200" height="675" loading="lazy" /><figcaption>HorizonKV v0.2.1 官方視覺：百萬 Token 上下文下的平坦 GPU 記憶體曲線與原廠線性成長對比。來源：<a href="https://github.com/ashhart/HKV" target="_blank" rel="noopener noreferrer">ashhart/HKV</a>。</figcaption></figure>

---

## 1. 起源背景與為何需要分層 KV 卸載

**HorizonKV**（`ashhart/HKV`，Python 套件名稱 `horizonkv`，CLI 指令 `hkv`）是由開發者 **Ash（`ashhart`）** 打造的 MIT 授權系統函式庫，公開 git 歷史自 `v0.1.0`（`2026-12-26`）開始，從作者私有研發工作區 `PALIMPSEST-LM`（2026 年 7 月啟動）整理匯出。截至 **`v0.9.0`**（`2026-12-29`），專案已累積 **806 顆星、84 次 Fork**，並透過 [**TensorFold Draft PR `#12429`**](https://github.com/ashhart/TensorFold/pull/12429) 將其 Zig radix 冷層整合至 `--horizon-kv DIR`。

為什麼不直接把舊 Token 丟棄或壓縮在 GPU 裡面就好？因為精確的**因果自注意力（causal self-attention）**面臨 **$\Omega(T)$**（至少線性成長的下界）的**通訊複雜度下界**：只要任何一個過去的細節——例如埋藏在 674,085 個 Token 之前的密碼——未來可能被問到，單純刪掉書籤終究會導致模型遺忘事實。HorizonKV 直接掛載於**凍結權重的預訓練 Transformer**（免重訓、免微調），承認 $O(T)$ 資料一定得存在某個地方——只是不該霸佔昂貴的 GPU 桌面。

整體技術堆疊包含：
- **Python（`>=3.10`，最高測至 `3.14.5`）**：負責快取掛載、排程與 MLX／PyTorch 轉接層。
- **可選純 Zig 原生核心（`Zig 0.17+`）**：零外部 C 或 OpenSSL 依賴（可透過 `HKV_DISABLE_NATIVE=1` 自動回退至 NumPy），並運用 **SIMD（單指令多資料）** 向量運算加速平行處理。
- **可選 GPU 核心**：Metal **FlashDecode（Split-K）**（`palimpsest/mlx_x0/flash_decode.py`）與跨平台 HIP/CUDA FlashDecode（`horizonkv/csrc/flash_decode_int8.cu`）。FlashDecode（Split-K）會將長上下文注意力切分至多個 GPU 執行緒區塊／warp，再透過線上 log-sum-exp 合併部分結果，維持單步解碼的高平行效率。

---

## 2. 架構設計：桌面、推車與大型檔案倉庫

HorizonKV 將 Transformer 的 KV 快取劃分為四個明確層級（**`L0` / `L1` / `L2` / `L4`**，刻意省略 `L3` 層）：

- **`L0`（Attention Sinks，注意力錨點）：** 序列最開頭的少數 Token，永久固定在 GPU VRAM 中，確保 Softmax 數值穩定。
- **`L1`（Hot Sliding Window，熱滑動視窗）：** 最近的 Token 直接留在 GPU 上，讓局部文法與即時推理不需等待磁碟 I/O。
- **`L2`（Active Working Set，活躍工作集）：** 按需從冷倉庫調閱回 GPU 桌面的相關歷史 Token。
- **`L4`（Cold NVMe Archive，冷封存層）：** 嚴格 $O(T)$ 的量化壓縮區塊，存於 NVMe SSD（或在 `tier_policy="ram_first"` / `"auto"` 時使用 Host RAM），並透過 `O_DIRECT`（Linux）、`F_NOCACHE`（macOS）或 `POSIX_FADV_DONTNEED` 繞過作業系統分頁快取，避免隱性塞爆主記憶體。

<figure class="mfig"><img src="/images/horizonkv-hkv/fig01-hkv-tier-architecture.svg" alt="HorizonKV L0/L1/L2/L4 分層記憶體架構圖，展示 O(1) GPU VRAM 錨點／熱視窗／工作集、O(1) Host RAM 緩衝區與 O(T) NVMe SSD 封存檔案（.blk、.box、.sbox、.mbox、.hkvnode）" width="920" height="420" loading="lazy" /><figcaption>HorizonKV L0–L4 分層 KV 架構：以 O(1) 的 GPU VRAM 與 Host RAM 搭配 O(T) 的量化冷 NVMe 封存層（.blk、.box、.sbox、.mbox 與 .hkvnode）。</figcaption></figure>

### 讀懂注意力架構家族（`MHA`、`GQA`、`MLA`、`SSM`）

不同 LLM 家族存放「書籤」的方式不同，HorizonKV 因此為各自設計對應的冷封存格式：

- **MHA（Multi-Head Attention，多頭注意力）：** 每個 Query 頭都擁有獨立的 K/V 頭（例如 `Phi-3.5-mini`，共 32 個 KV 頭，快取非常龐大）。
- **GQA（Grouped-Query Attention，分組查詢注意力）：** 多個 Query 頭共用一組 KV 頭（如 `Llama-3.1-8B`、`Qwen2.5-7B-1M`），可顯著縮小 KV 體積。
- **MLA（Multi-Head Latent Attention，多頭潛在注意力）：** 見於 `DeepSeek-V2/V3/R1` 與 `Kimi-K2`。將 K 與 V 壓縮成共用的低秩潛在向量 `c_KV`（潛在維度 $d_c = 512$），再加上解耦的旋轉位置鍵 `k_pe`（旋轉位置維度 $d_{\text{pe}} = 64$）。在 **Absorbed MLA（吸收式 MLA）** 中，投影矩陣 $W_{UK}$ 會被併入 Query 投影，讓注意力直接作用於 `c_KV`——不僅避免展開 KV，更解鎖了 **0 位元組額外磁碟開銷的矩量殘差**。
- **SSM（State-Space Model，狀態空間模型）混合架構：** 例如 `Qwen4-35B-A3B` 結合了 30 層線性注意力 `GatedDeltaNet` 循環層（固定狀態僅 `61.55 MiB`）與 10 層配備 **`QSAIndexer`**（4-token 稀疏區塊選擇器）的 `full_attention` 層。需留意 SSM 隱藏狀態無法任意倒帶回文件中段的修改點，否則仍需重新預填充。

### 磁碟封存檔案格式一覽

| 副檔名 | 在檔案倉庫中的角色 | 關鍵技術細節 |
| :--- | :--- | :--- |
| **`.blk`** | 壓縮打包的冷 KV 區塊（`B=16` 個 Token） | 支援 `int8`、`wht4` 或 `wht3` 格式 |
| **`.box` / `.mla.box`** | 區塊層級邊界框索引紀錄 | 記錄 `k_min`、`k_max`、`k_mu`、`v_bar`、縮放與半徑（`4d + 10` 位元組） |
| **`.sbox` / `.mla.sbox`** | **SBOX-8** 第二層超級邊界框 | 每 8 個冷區塊彙整為一組，讓冷 NVMe 索引讀取量降低 `5.59×–14.39×` |
| **`.mbox`** | 磁碟串流 **Value Moment Residual（數值矩量殘差）** 框 | 將 GQA/MHA 被修剪尾段的摘要存於 NVMe，Host RAM 大降 `65.6×–65.8×` |
| **`.hkvnode`** | 不可變前綴樹共享節點 | 160 位元組標頭 + 鏈式 SHA-256 鍵（用於 TensorFold 整合） |

---

## 3. 核心演算法與系統創新

### 3.1 Box-cap-Ball + Jensen 數學界線與零丟棄矩量殘差

在龐大檔案倉庫裡找資料，聰明的做法是先看**兩段式資料夾標籤**再決定要不要搬箱子。HorizonKV 的 **DC-Box（Dual-Channel Box-Midpoint Pruning，雙通道邊界框中點修剪）** 同時利用向外捨入的座標上界（**`UB`**＝最壞情況上限）與區塊中點估計值（**`Midpoint`**＝快速平均估值）排序冷區塊。

在 `horizonkv/eps_attention.py` 與 `horizonkv/_native/hkv_eps.zig` 中，**定理 1** 將座標框上界（`UB_box`，延伸自 Quest ICML 2024 與 ArkVale NeurIPS 2024）與歐氏球上界（`UB_ball`）取交集，並加上 Higham float32 累積捨入安全邊際 $c_d = (d + 4) \cdot 2^{-22}$，搭配 Softmax 分母 $Z_b = \sum_{i \in b} \exp(s q^\top k_i)$ 的精確 **Jensen 下界** $L_b^J(q)$。**定理 2b**（自正規化凸包憑證）進一步把平均 L2 輸出誤差上界憑證由 `124.6` 收緊至 **`12.9112`**，達成 **`24/24`（`0.0%` 違規）**（`mean_actual_l2 = 0.058732`）。

實務上更關鍵的是 **Zero-Drop Value Moment Residual（零丟棄數值矩量殘差）**——你可以把它想像成一張**給所有「沒從書架抽出來」的箱子準備的單行統計卡**，讓未讀取的區塊依然在 Softmax 裡占有一席之地。傳統做法把未被挑選的冷區塊直接歸零丟棄，容易扭曲 Softmax 的分子與分母；HorizonKV 則透過 4 行線上 log-sum-exp 更新，把所有被修剪的冷區塊合併成一組虛擬鍵值對 $(\bar{v}_{\text{res}}, \log \tilde{Z}_P)$。

### 3.2 Absorbed MLA 的零位元組殘差與 RoPE 不變 Gibbs 校準

在 **Absorbed MLA** 中，`c_KV` 同時扮演鍵與投影前的值，因此 `.mla.box` 中點天生就足以構造被修剪尾段的殘差——**額外磁碟占用為 `0 B`、Host RAM 占用為 `0.00 MiB`**，並在乘以 **$W_{UV}$**（數值升維投影矩陣）之前完成合併。

為避免每個輸出 Token 都存取 NVMe，HorizonKV 每隔 `refresh_interval` 步（如 `ri=16` 或 `ri=32`）才更新一次活躍冷集合。兩次更新之間，透過 **命題 1（Gibbs 變分恆等式）** 直接在 GPU 上重新校準殘差權重（讀取 NVMe `0 B`）。**`v0.8.0`** 修正了一項關鍵相位問題：**RoPE（旋轉位置編碼）**就像**翻頁時會跟著轉動的時鐘指針**，會隨 Token 位置旋轉查詢與鍵向量，因此 16 個 Token 後重複使用舊摘要會產生漂移；透過將 Gibbs 有效對數計數嚴格錨定在**無 RoPE 的內容通道** $q_{\text{abs}}^\top c_{\text{res}}$（`q_abs` 為未旋轉內容查詢、`c_res` 為殘差潛在中心點）上，徹底消除了 `ri=16` 下的旋轉相位干擾。

### 3.3 串流均值置中 RHT/WHT + Lloyd-Max + QJL

Transformer Key 向量中的極端離群值（outliers）會讓低位元量化失真。HorizonKV 先扣除每組凍結的平均值（GQA 取前 64 個冷 Token，MLA 取首次冷寫入），利用 Softmax 平移不變性消除強烈的 post-RoPE **DC**（直流／常數鍵均值偏置）偏移（在 `Qwen2.5-7B-Instruct-1M-4bit` 第 0 與 27 層實測 $\|\mu_K\| / \|K - \mu_K\|$ 高達 **`39.49×`**）；接著套用 **RHT（Randomized Hadamard Transform，隨機化 Hadamard 變換）／WHT（Walsh-Hadamard 變換；`FWHT` 為快速 WHT）**——就像**裝箱前把雜亂撲克牌徹底洗勻**——再搭配高斯最佳化 **Lloyd-Max** 量化碼本（`2/3/4-bit`）與可選 1-bit **QJL（Quantized Johnson-Lindenstrauss）** 符號投影殘差。

對於非 2 的冪次維度（如 `Phi-3.5` 的 `96`），**零填充切塊**會拆解為 `(64, 32)` 以利 Zig SIMD 加速。Stage-2 評分亦直接在旋轉空間完成（`rotated_wht_max_err = 2.48e-05`），讓 `ri=1` WHT-4/3 解碼提速 `1.40×–1.45×`。

| 模型架構／維度 | `fp16` | `int8` | `wht4` | `wht3` | `wht4` 相較 `fp16` | `wht3` 相較 `fp16` |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| GQA `head_dim=128` (K+V) | `512 B` | `264 B` | `132 B` | `100 B` | **`3.88×`** | **`5.12×`** |
| Phi-3.5 `head_dim=96=(64,32)` (K+V) | `384 B` | `200 B` | `104 B` | `80 B` | **`3.69×`** | **`4.80×`** |
| DeepSeek MLA `d_c=512, d_pe=64` | `1,152 B` | `584 B` | `296 B` | `224 B` | **`3.89×`** | **`5.14×`** |

### 3.4 純 Zig 原生核心、`O_DIRECT`、加密與生態整合

- **純 Zig 原生核心（`horizonkv/_native/`）：** 零 OpenSSL／外部 C 依賴，透過 `hkv_native.h` 匯出 23 個 C99 介面（CI 以 `-Wall -Wextra -Werror` 嚴格檢查）。內含多執行緒 `Aes256Gcm`（失敗時呼叫 `secureZero`）、16 執行緒 `4 KiB` 分條 POSIX `pread()` 與 `@Vector(4, f32)` SIMD 運算。
- **Linux `O_DIRECT` 彈跳緩衝池（PR `#45`）：** 把 **`O_DIRECT`** 想像成把箱子直接搬到桌上，不在作業系統的分頁快取走廊裡多印一份副本。透過執行緒本地對齊 `mmap` 緩衝區，冷 NVMe I/O 加速 **`1.89×–2.87×`**。
- **AEAD 加密與持久化（`SECURITY.md`）：** 支援工作階段級 **AES-256-GCM**（**AEAD** 驗證式加密）+ **HKDF-SHA256** 子金鑰 + HMAC-SHA256 清單簽章 + `write_epoch` / `epoch_floors` 防重放，並在 `close()` 時執行 **Crypto-Shredding（密碼學銷毀）**——就像用一次性掛鎖鎖上檔案櫃，關檔時立刻把鑰匙融化，覆寫記憶體中的臨時金鑰，使殘留在 NAND 快閃記憶體上的密文無法復原。原子化 `gen_<id>/` 目錄與 `_L4FDPool`（預設最多 256 個開啟檔案描述子）讓 `Phi-3.5`（1,024 組）也能穩定運行。
- **Agent KV 折疊與 vLLM v1 連接器：** `horizonkv/kv_folding.py` 支援 `file:*`、`think:*`、`tool:*` 區段取代與對數質量折疊，在 5 檔多重編輯加已關閉 `<think>` 軌跡上達成 **`12.41×`** 壓縮率（相對 `fp16`）。實驗性 vLLM v1 `KVConnectorBase_V1` 已於 `vLLM 0.36.0`（A40 48 GB、`DeepSeek-V2-Lite-Chat` bf16、`16K` 冷載入 `894–902 ms`）通過實測。

---

## 4. 標準外部基準測試（`v0.9.0`：RULER 與 LongBench v2）

所有 Apple Silicon MLX 與 MPS 數據均於 **Apple M5 Max（`128 GiB` 統一記憶體）** 實測（`Python 3.14.5`、`MLX 0.33.0`、`PyTorch 2.15.0`、`Zig 0.17.0`），並由 `python -O scripts/verify_receipts.py` 逐格核對 `reports/` 內的 JSON 驗證紀錄。

`v0.9.0` 新增 **5 項官方 RULER 任務**（`niah_multikey_2` [MK-2]、`niah_multivalue` [MV]、`niah_multiquery` [MQ]——皆屬 **NIAH［Needle-in-a-Haystack，大海撈針］** 變體——以及 4 跳變數追蹤 [`VT`]、常見詞彙擷取 [`CWE`]）以及分層抽樣的 11 題 6 領域 **`THUDM/LongBench-v2`**（`10K–48K` Token）。

<figure class="mfig"><img src="/images/horizonkv-hkv/fig02-ruler-longbench-benchmark.svg" alt="比較 HorizonKV v0.9.0 與原廠 Full KV 及 StreamingLLM 在 Qwen4-35B-A3B、DeepSeek-V2-Lite MLA 與 Qwen2.5-7B-1M GQA 上之 RULER 32K/64K 與 LongBench v2 成績圖表" width="920" height="400" loading="lazy" /><figcaption>HorizonKV v0.9.0 官方標準基準：RULER 32K/64K 準確率、LongBench v2 表現與 GPU KV 記憶體縮減幅度。</figcaption></figure>

| 模型與組別 | 上下文 | RULER | MK-2 / MV / MQ / VT / CWE (%) | LongBench v2 | GPU KV (MiB) | Host L4 (MiB) | NVMe L4 (MiB) | Prefill (tok/s) | Decode (tok/s) | Peak GPU (GiB) |
| :--- | ---: | ---: | :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| `Qwen4-35B-A3B · stock_full_kv` | 32K | 100.0% | 100.0/100.0/100.0/100.0/100.0 | 6/11 (54.55%) | 803.75 | 0.00 | 0.00 | 2,799.3 | 68.35 | 31.63 |
| **`Qwen4-35B-A3B · hkv_qwen4_l4`** | 32K | **90.0%** | 50.0/100.0/100.0/100.0/100.0 | **6/11 (54.55%)** | **51.52** | 0.03 | 342.30 | 2,509.5 | 60.57 | 31.17 |
| `Qwen4-35B-A3B · stock_full_kv` | 64K | 87.5% | 50.0/100.0/100.0/87.5/100.0 | 6/11 (54.55%) | 1,614.38 | 0.00 | 0.00 | 2,320.6 | 63.62 | 32.82 |
| **`Qwen4-35B-A3B · hkv_qwen4_l4`** | 64K | **86.5%** | 50.0/100.0/100.0/87.5/95.0 | **6/11 (54.55%)** | **51.30** (`31.5×`) | 0.04 | 689.83 | **2,371.0** | 55.43 | 32.73 |
| `DeepSeek-V2-Lite MLA · stock_full_kv` | 32K | 62.5% | 50.0/100.0/100.0/62.5/0.0 | 1/11 (9.09%) | 8,694.00 | 0.00 | 0.00 | 1,066.0 | 24.91 | 25.70 |
| `DeepSeek-V2-Lite MLA · hkv_drop_int8` | 32K | 52.5% | 50.0/87.5/100.0/25.0/0.0 | 2/11 (18.18%) | 45.21 | 0.00 | 544.95 | 788.3 | 18.99 | 13.75 |
| **`DeepSeek-V2-Lite MLA · hkv_v08_res_wht4`** | 32K | **55.0%** | 50.0/87.5/100.0/37.5/0.0 | **2/11 (18.18%)** | **44.45** (`195.6×`) | **0.00** | **305.81** (`1.78×`) | 889.6 | 20.73 | **11.64** |
| `Qwen2.5-7B-1M GQA · stock_full_kv` | 32K | 72.0% | 100.0/100.0/100.0/50.0/10.0 | 3/11 (27.27%) | 1,803.20 | 0.00 | 0.00 | 1,817.1 | 68.93 | 7.83 |
| `Qwen2.5-7B-1M GQA · streaming_llm (L4-off)` | 32K | 25.0% | 0.0/75.0/50.0/0.0/0.0 | 3/11 (27.27%) | 41.32 | 0.00 | 0.00 | 2,328.2 | 80.42 | 5.08 |
| `Qwen2.5-7B-1M GQA · hkv_drop_int8` | 32K | 55.0% | 100.0/75.0/75.0/25.0/0.0 | 3/11 (27.27%) | 44.83 | 0.19 | 963.59 | 1,844.9 | 23.14 | 4.84 |
| `Qwen2.5-7B-1M GQA · hkv_v08_res_wht4` | 32K | 53.5% | 100.0/62.5/75.0/25.0/5.0 | 3/11 (27.27%) | 45.58 | 0.30 | 637.38 | 1,162.3 | 11.54 | 4.83 |
| `Qwen2.5-7B-1M GQA · stock_full_kv` | 64K | 63.5% | 100.0/87.5/100.0/25.0/5.0 | 3/11 (27.27%) | 3,627.40 | 0.00 | 0.00 | 1,152.2 | 52.98 | 11.34 |
| `Qwen2.5-7B-1M GQA · streaming_llm (L4-off)` | 64K | 35.0% | 0.0/62.5/87.5/25.0/0.0 | 3/11 (27.27%) | 41.32 | 0.00 | 0.00 | 2,308.9 | 78.53 | 5.08 |
| **`Qwen2.5-7B-1M GQA · hkv_drop_int8`** | 64K | **63.5%** | 100.0/87.5/100.0/25.0/5.0 | **3/11 (27.27%)** | **44.90** (`80.8×`) | 0.21 | 1,964.72 | 1,148.7 | 12.03 | 5.59 |
| `Qwen2.5-7B-1M GQA · hkv_v08_res_wht4` | 64K | 47.5% | 50.0/75.0/87.5/25.0/0.0 | 3/11 (27.27%) | 45.62 | 0.32 | 1,299.59 (`1.51×`) | 936.9 | 10.23 | 5.44 |

結果清楚揭示兩項結論：
1. **`Qwen4-35B-A3B` 在 LongBench v2 上 `11/11` 與原廠完全一致**（GPU KV `50.46` vs `478.98 MiB`），RULER `64K` 僅差 1 個百分點（`86.5%` vs `87.5%`），GPU KV 卻縮小 **`31.5×`**。
2. **純 GPU 逐出會摧毀檢索能力：** `streaming_llm` 在 `Qwen2.5-7B-1M` 的 RULER `32K/64K` 跌至 `25.0%/35.0%`；反觀 `hkv_drop_int8` 以少 **`80.8×`** 的 GPU KV（`44.90 MiB`）完全持平原廠 **`63.5%`**。在 `DeepSeek-V2-Lite` MLA 上，`hkv_v08_res_wht4` 將 GPU KV 壓縮 **`195.6×`**、NVMe 空間縮減 **`1.78×`**，RULER 表現亦優於 `hkv_drop_int8`（`55.0%` vs `52.5%`）。

---

## 5. 百萬 Token（`1,048,576`）Apple Silicon 實測

在 **`Qwen4-35B-A3B`** 推進至 **`1,048,576` Token** 時，平坦 $O(1)$ 與線性 $O(T)$ 記憶體的差距一覽無遺。

<figure class="mfig"><img src="/images/horizonkv-hkv/official-v030-1m-scaling.avif" alt="HorizonKV v0.3.0 官方百萬 Token Apple Silicon 基準圖，展示 GPU 記憶體縮放與同步 83 ms 尖峰 vs 非同步交錯 15.6 ms p99 解碼延遲" width="1200" height="581" loading="lazy" /><figcaption>HorizonKV v0.3.0 官方基準：1,048,576 Token GPU 記憶體縮放與解碼延遲（同步 82.96 ms p99 尖峰 vs. 非同步交錯 15.60 ms p99）。來源：<a href="https://github.com/ashhart/HKV" target="_blank" rel="noopener noreferrer">ashhart/HKV</a>。</figcaption></figure>

| 指標（`Qwen4-35B-A3B` @ `1,048,576` Token） | 原廠 Full KV | HorizonKV（`L4` NVMe） | 變化／倍率 |
| :--- | ---: | ---: | :--- |
| 活躍 full-attention GPU KV | `25.00 GiB` | **`51.83 MiB`** | **`493.9×` 更小** |
| 總 GPU 快取狀態（含 30 層 SSM `61.55 MiB`） | `25.06 GiB` | **`113.38 MiB`** | 嚴格有界 |
| 峰值 MLX GPU 記憶體（預填充／探測後） | `57.59 GiB` | **`31.31 / 32.19 GiB`** | **`-45.6%` / `-44.1%`（`-25.40 GiB`）** |
| 區塊邊界常駐 Host RAM | `0.00 GiB` | **`0.0000 GiB`** | $O(1)$ 倉庫卸載 |
| 冷 NVMe 封存容量（`L4`） | `0.00 GiB` | `10.71 GiB` | 量化封存區塊 |
| 8 針召回率（`5%..95%`）／2 跳推理（相隔 `674,085` tok） | — | **`8/8 (100.0%)` / `True`** | 不存在事實防衛 = `True` |
| 預填充吞吐量（`chunk=1024`） | `554.3 tok/s` | `436.4 tok/s`（`40m 03s`） | 原廠之 `78.7%` |
| 解碼（`ri=32`，同步無交錯） | `36.4 tok/s` (`ri=1`) | `76.31 tok/s`, `p50=10.75 ms`, `p99=82.96 ms` | 刷新時出現尖峰 |
| **解碼（`ri=32`，非同步交錯雙緩衝）** | `36.4 tok/s` (`ri=1`) | **`82.98 tok/s`**, `p50=11.60 ms`, **`p99=15.60 ms`** | **`2.28×` 更快，`p99` 降 `5.32×`** |
| 解碼（`ri=16`，非同步交錯，160 次刷新） | `36.4 tok/s` (`ri=1`) | **`80.27 tok/s`**, **`p99=15.71 ms`** | **較同步 `84.43 ms` 降 `5.37×`** |
| 解碼（`ri=1`，同步每步更新） | `36.4 tok/s` | `12.7 tok/s` | 慢於原廠 GPU `36.4 tok/s` |
| 百萬 Token 冷工作階段儲存／開啟／TTFT | 約 `31m 32s` 重算 | `8.81 s` / `14.94 ms` / **`859.1 ms`** | **總計 `874.1 ms` 恢復** |

透過**交錯排程**非同步雙緩衝 NVMe 預取——就像**倉庫跑腿員每個解碼步驟提前只搬 1 層資料**，避免所有層同時擠進倉庫——HorizonKV 達成 **`80/80` 次預取命中**（平均等待僅 **`0.003 ms`**），並徹底消除單純同步更新時出現的 `83 ms` 停頓 `p99` 尾端延遲尖峰。

---

## 6. `v0.8.0` 融合 FlashDecode、Zig `SBOX-8`、加密、逐層預填充與社群實測紀錄

<figure class="mfig"><img src="/images/horizonkv-hkv/fig03-1m-context-and-speedups.svg" alt="彙整 HorizonKV v0.8.0 融合 FlashDecode 加速（8.47x–35.1x）、65.6x–65.8x Host RAM 縮減、SBOX-8 冷查詢加速（4.81x–5.27x）與 Zig AES-256-GCM 預填充開銷圖表" width="920" height="380" loading="lazy" /><figcaption>HorizonKV v0.8.0 與 v0.4.0 系統效能突破：融合 Metal FlashDecode、磁碟串流 .mbox、SBOX-8 冷查詢與 Zig AES-256-GCM。</figcaption></figure>

### 6.1 `v0.8.0` 融合 FlashDecode 與磁碟串流 `.mbox`
*(113 個獨立 Python/Zig 程式碼檔案，不循環重複拼接，32 個未見過評估 Token，**`l4_frac=1.0`**［歸檔至 L4 的 KV 群組比例；`1.0` 代表零丟棄］，`dropped_kv_tokens=0`)*

| 模型／架構 | 相較 `v0.7.0` 關鍵加速 | 品質（**KL 散度**／**PPL 困惑度**／Top-1） | Host RAM 與額外磁碟 |
| :--- | :--- | :--- | :--- |
| **`DeepSeek-Coder-V2-Lite` 16K MLA**（`stock_ppl=1.6115`，`4,387.50 MiB`） | 旋轉空間直接評分：`ri=1` `wht4` **`1.40×`**（`3.16 → 4.42 tok/s`）、`wht3` **`1.45×`**（`3.25 → 4.71 tok/s`）；`mla_res_wht4_ri16` 達 `25.85 tok/s` | `mla_res_wht4_ri16`：KL 降 **`21.2×`**（`0.048122 → 0.002270`），top-1 `31/32 → 32/32`；`mla_res_int8`（`ri=1`）：KL 降 **`3.40×`**（`0.001418 → 0.000417`） | **`0.00 MiB` Host RAM**、**`0 B` 額外磁碟** |
| **`Qwen2.5-7B` 8K GQA**（`stock_ppl=20.1794`，`462.00 MiB`） | 融合 FlashDecode：`int8` **`8.47×`**（`3.30 → 27.96`）、`wht4` **`23.4×`**（`0.99 → 23.19`）、`wht3` **`24.6×`**（`0.96 → 23.57 tok/s`） | 同頻 `ri=1`：KL 降 **`28.9%`**（`0.021208 → 0.015072`）；`ri=16`：`0.137992 → 0.132169`（`4.2%`） | `.mbox` Host RAM 降 **`65.6×`**（`27.54 → 0.42 MiB`） |
| **`Phi-3.5-mini` 8K 32 頭 MHA**（`head_dim=96=(64,32)`，`1,024` 組，`stock_ppl=1.8715`，`3,168.00 MiB`） | 融合 FlashDecode：`int8` **`15.5×`**（`0.44 → 6.83`）、`wht4` **`35.1×`**（`0.16 → 5.61`）、`wht3` `0.16 → 5.49 tok/s` | 同頻 `ri=1`：KL 降 **`2.96×`**（`0.022502 → 0.007599`，top-1 `32/32` vs `30/32`）；**`ri=16` 負結果：** 純 RoPE MHA 漂移（`KL 0.173227` vs `0.115284`） | `.mbox` Host RAM 降 **`65.8×`**（`190.94 → 2.90 MiB`） |

*(註：**KL 散度［Kullback-Leibler divergence］** 衡量壓縮模型的下一個 Token 機率分布與原廠 Full KV 的差距，越低代表越貼近原廠；**PPL［Perplexity，困惑度］** 則反映模型整體預測的不確定性。)*

### 6.2 Zig 原生核心（`v0.4.0`）、`SBOX-8`、三層帕雷托權衡與即時 `AES-256-GCM`

| 實驗項目 | 模式／變體 | 延遲／開銷 | NVMe 索引讀取／體積 | 記憶體與正確率 |
| :--- | :--- | ---: | ---: | :--- |
| **`32L × 610K` MLA 冷恢復**（`20.94 GiB` fp16 等效，合成 CPU 查詢） | 平面 `.mla.box` Python v0.3 | 首次 `1,849.5 ms` | 讀取 `1,343.82 MiB` | — |
| | 平面 `.mla.box` Zig `pread`+SIMD | `1,080.5 ms`（**`1.71×`**） | — | — |
| | **`SBOX-8` 磁碟模式（Zig）** | **`384.3 ms`**（**`4.81×`**） | **`240.35 MiB`**（**`5.59×`**） | `0.00 MiB` RAM，**`256/256`** |
| | **`SBOX-8` RAM 索引（Zig）** | **`381.1 / 339.2 ms`**（**`5.27×`**） | **`93.39 MiB`**（**`14.39×`**） | `167.96 MiB` RAM |
| **三層記憶體權衡**（`32L × 610K`，`SBOX-8`） | `nvme` / `auto (512 MiB)` / `ram_first (16 GiB)` | `450.3` / `419.3` / `282.1 ms`（`1.60×`） | 讀取 `240.35` / `93.39` / `0.00 MiB` | RAM `0.00` / `167.96` / `12,373.95 MiB` |
| **131K 即時 `AES-256-GCM`**（`Qwen4-35B-A3B`） | Python/OpenSSL → **Zig 原生** | 預填充 **`+24.01% → +12.20% ± 1.02%`**；儲存 **`2,031.1 → 744.6 ms`（`2.73×`）** | NVMe 僅增 `+0.47%` | 解碼 `p50` `13.03` vs `13.02 ms`（`+0.01 ms`），`75.85 tok/s`，`p99=17.19 ms`，`0/384` 差異，`5/5` 防竄改通過 |

### 6.3 免校準 `layerwise` 預填充（`v0.5.0`）、DeepSeek-V3 `60L × 1M`（`v0.7.0`）與社群實測紀錄

- **逐層預填充（`horizonkv.prefill(..., mode="layerwise")`）：** `Qwen2.5-7B-Instruct-1M-4bit`（`32K` GQA，`l4_frac=1.0`）達 **`2,301.7 tok/s`**（較串流 `20.1` 快 **`114.5×`**、較原廠 `2,105.1` 快 **`1.09×`**），`8/8` 召回、GPU KV 僅 `41.32 MiB`（縮小 `43.4×`）、`0` 丟失 Token；`DeepSeek-Coder-V2-Lite-4bit`（`16K` MLA）達 **`1,579.1 tok/s`**（較串流快 **`30.1×`**），`7/8` vs 原廠 `6/8`，`15.71 MiB` GPU KV（縮小 `275.0×`）。
- **DeepSeek-V3 `60L × 1M` 預估冷存容量（`v0.7.0`）：** `fp16` 基準 `.blk` 為 **`64.37 GiB`**；`int8`（`1.97×`）降至 `32.63 GiB`（總計 `37.17 GiB`）；**`wht4`**（`3.89×`）降至 **`16.54 GiB`**（總計 `21.08 GiB`）；**`wht3`**（`5.14×`）降至 **`12.52 GiB`**（總計 `17.06 GiB`），三者皆 `8/8` 召回。
- **反飽和 `N=500` 事實 @ `64K`（`Meta-Llama-3.1-8B-Instruct`，舊版紀錄）：** *（專為避免簡單基準全部拿滿分而設計的高難度 500 筆事實測試）* 原廠（`8,192 MiB`）`95.0%`（`19/20`，`19.37 s`）；`HKV+L4-NVMe`（`56.6 MiB` GPU KV、`2,231.1 MiB` NVMe）同為 **`95.0%`（`19/20`）**，耗時 `139.84 s`（慢 `7.2×`）；純 GPU 逐出（無 L4、`H2O-int8`、`Stream-PyramidKV-int8`）全數跌至 **`0.0%`（`0/20`）**。

| 社群硬體／系統（`SBOX-8` 前平面 `.mla.box` 合成查詢） | 工作負載 | GPU KV（縮減倍率） | 結果與觀察 |
| :--- | :--- | ---: | :--- |
| **AMD Radeon RX 9070 XT `gfx1201`**（ROCm 7.2） | `610K × 60L` | `50.297 MiB`（`799.5×`） | `480/480` 召回、`0 B` Host RAM、平均 `7,337.69 ms` |
| **NVIDIA RTX 5070 12 GB**（Windows 11，`torch 2.11.0+cu128`） | `610K × 60L` | `50.228 MiB`（`800.6×`） | `480/480` 召回、`0 B` Host RAM、平均 `6,853.23 ms`；`v0.8.0` 測試 `198 passed, 56 skipped, 0 failed`，`16/16` 原生 FlashDecode（`sm_120`，`16K` 加速 `21.4×`） |
| **NVIDIA Tesla T4**（Kaggle CUDA 13.0） | `128K × 32L` | `26.784 MiB`（`172.0×`） | 交錯更新將查詢 `p99` 壓低 **`10.48×`**（`3,089.06 → 294.63 ms`） |

---

## 7. 方法論修正、已知文件落差與誠實限制

1. **`v0.7.0 → v0.8.0` `can_flash` 錯誤修正：** `v0.7.0` 曾因將 `value_residual=True` 排除於 `can_flash` 之外，導致 GQA/MHA 殘差組靜默略過 `refresh_interval=16` 而以等效 `ri=1` 運行。`v0.8.0` 將殘差合併融合進 `palimpsest_flash_decode_int8_v4`，讓 `ri=16` 與 `ri=1` 處於相同的測試條件下——誠實暴露純 RoPE MHA（`Phi-3.5`）在 `ri=16` 的旋轉中心漂移（`KL 0.173227` vs `0.115284`），同時確認 `ri=1` 的真實優勢與解耦 RoPE MLA 在 `ri=16` 下的 `21.2×` 改善。
2. **`README.md` 表格數量細微落差：** 基準區開頭寫著「All 24 benchmark tables ... checked by `scripts/verify_receipts.py`」（符合 `v0.9.0`），但下方重現指令仍寫著「Verify all 22 README benchmark tables」（舊版殘留文字）。
3. **`ClusteredBallBoxIndex` 精確修剪負結果：** 真實 `Qwen4-35B-A3B` `QSAIndexer` 鍵向量有效秩極高——代表資訊幾乎分散在每個維度方向上（`56.09–73.22 / 128`），幾何邊界框幾乎無法排除任何區塊。因此精確分支定界僅能修剪 **`0.02%–0.04%`**（`<0.5%`，時間軸 **QBox**［查詢視窗邊界框］為 `0.00%`），儘管在低秩合成資料上超過 `70%`。正式環境因此改採雙通道固定預算近似選取搭配零丟棄矩量殘差。
4. **`wht4` 在純 RoPE GQA 逐字數字上的取捨：** 在 `Qwen2.5-7B-1M` RULER `64K` 上，`hkv_v08_res_wht4` 由 `hkv_drop_int8` 的 `63.5%` 降至 **`47.5%`**——4-bit 量化雖省下 `1.51×` NVMe 空間且 LongBench v2 持平（`3/11`），但在隨機 7 位數逐字精確比對上偶爾會出現單一數字捨入誤差。
5. **外部 CUDA 硬體涵蓋範圍：** Apple Silicon `mps` 上的 `DeepseekV3ForCausalLM` 等價驗證使用的是 **`float32` 合成隨機權重**；多十億參數預訓練模型在 CUDA 上的端對端實測與多 GPU vLLM 叢集基準仍屬待測外部硬體範圍。
6. **安全性邊界（`SECURITY.md`）：** `encrypt_l4=False` 為預設值；逐筆 `epoch_floors` **無法**防止整份快照回溯攻擊（需外部 KMS 單調計數器或金鑰輪替）。CPython 不可變緩衝區、GPU 活躍 KV 與作業系統 swap 無法僅靠 Python 保證實體清零；此外 vLLM 連接器與 `hkv tf` 包裝器皆**不支援**加密（採用 **fail-closed** 機制，直接拒絕執行而非靜默降級為未加密）。
7. **GQA 預設 `l4_frac=0.50` 陷阱：** 若未明確傳入 **`l4_frac=1.0`**，一半的 `(layer, KV group)` 不會被封存，被逐出的非錨點 Token 將永久遺失（`dropped_kv_tokens`）。此外非順序串流 GQA `L2 → L4` 逐出會配置 `8 B/tok` 的 $O(T)$ 位置映射表，建議改用 `prefill(mode="layerwise")`。
8. **舊版 `v0.2.1` 之前的紀錄：** `phase9_deepseek_mla_receipt.json`、`phase8_qwen3_30b_moe_receipt.json` 與 `phase7_*` 早於 `v0.2.1`／`v0.4.0`／`v0.8.0` 修正且使用預計算的 **tomography（離線鍵值探測）** 結果，引用時請與新版數據明確區分。

---

## 專有名詞與縮寫速查表

| 類別 | 術語／縮寫 | 白話說明 |
| :--- | :--- | :--- |
| **單位與指標** | **`MiB` / `GiB` / `KiB`** | 二進位記憶體單位（$2^{20}$ / $2^{30}$ / $2^{10}$ 位元組）。 |
| | **`tok/s`** | 每秒處理或生成的 Token 數。 |
| | **`TTFT`** | Time to First Token（首字延遲）— 等待第一個回覆 Token 出現的時間。 |
| | **`p50` / `p99`** | 單步解碼延遲的中位數（`p50`）與第 99 百分位尾端延遲（`p99`）。 |
| | **`top-1`** | 預測機率最高的單一 Token 是否與基準組完全一致。 |
| | **`KL` / `PPL`** | **Kullback-Leibler 散度**（相對原廠的機率分布偏移，越低越好）與 **Perplexity 困惑度**（預測不確定性）。 |
| **格式與量化** | **`fp16` / `bf16` / `int8`** | 16 位元浮點、Brain Float 16 與 8 位元整數儲存格式。 |
| | **`wht4` / `wht3`** | 經 Walsh-Hadamard 旋轉後的 4-bit / 3-bit KV 量化格式。 |
| | **`RHT` / `WHT` / `FWHT`** | 隨機／快速 Walsh-Hadamard 變換（透過正交旋轉均勻分散離群值）。 |
| | **`SIMD`** | 單指令多資料（Single Instruction, Multiple Data）CPU 向量平行運算。 |
| | **`.xq`** | Zig radix 搜尋使用的 `132 B/key` 精簡 SIMD 篩選索引檔。 |
| **運算與後端** | **`CUDA` / `ROCm` / `HIP`** | 分別對應 NVIDIA（`CUDA`）與 AMD（`ROCm` / `HIP`）的 GPU 運算平台。 |
| | **`MLX` / `MPS`** | Apple Silicon 機器學習框架（`MLX`）與 PyTorch Metal 後端（`MPS`）。 |
| | **`sm_120` / `gfx1201`** | GPU 架構代號：NVIDIA Blackwell（`RTX 5070`）與 AMD RDNA 4（`RX 9070 XT`）。 |
| | **`FlashDecode` / `Split-K`** | 將長上下文注意力切分至多個 GPU 執行緒區塊，再以線上 log-sum-exp 合併的加速核心。 |
| **安全與系統** | **`NVMe`** | 非揮發性記憶體高速介面（高速 SSD 協定）。 |
| | **`AEAD` / `AES-256-GCM`** | 驗證式加密與 256 位元 AES-GCM 演算法（兼具機密性與防竄改驗證）。 |
| | **`HKDF-SHA256` / `HMAC-SHA256`** | 基於 SHA-256 的金鑰衍生函式與訊息驗證碼。 |
| | **`KMS`** | 金鑰管理服務（提供單調計數器或金鑰輪替的外部服務）。 |
| | **`POSIX` / `pread` / `mmap`** | 標準作業系統 I/O 介面：指定位移讀取（`pread`）與記憶體映射（`mmap`）。 |
| | **`CLI` / `PR` / `CI` / `C99`** | 命令列介面、Pull Request、持續整合與 C99 ABI 標準。 |

---

## 8. 快速上手：安裝、Python API 與 CLI

```bash
# 標準安裝（或直接安裝 GitHub main）
pip install horizonkv
# pip install git+https://github.com/ashhart/HKV.git

# 選用套件：Apple Silicon 開發 + 加密，或 CUDA FlashDecode
pip install -c constraints-apple-silicon.txt -e ".[dev,crypto]"
pip install -e ".[cuda]"
```

```python
import horizonkv

horizonkv.attach(
    model,
    nvme_dir="/tmp/hkv_l4",
    l4_frac=1.0,           # 重要：GQA 預設為 0.50，傳入 1.0 以避免 dropped_kv_tokens
    value_residual=True,   # 啟用零丟棄數值矩量殘差
    cold_quant="wht4",     # "int8"（預設，逐字數字最準）、"wht4" 或 "wht3"
    encrypt_l4=True,       # 可選 AES-256-GCM AEAD 加密與 close() 密碼學銷毀
    sector_align=True,     # O_DIRECT／對齊 NVMe I/O
)

# 免校準依序逐層預填充（消除 O(T) GQA 位置映射表）
horizonkv.prefill(model, doc_ids, cache, mode="auto")
```

常用 CLI 指令（`hkv`）：

```bash
hkv info                                         # 檢視後端、Zig 原生核心與 GPU 支援狀態
hkv run                                          # 執行單次 L4 卸載推論
hkv chat                                         # 互動式長上下文對話
hkv serve                                        # 啟動本地 API 伺服器
hkv wrap                                         # 包裝既有 CLI 工作負載
hkv tf                                           # TensorFold 冷層包裝器（不支援加密）
hkv verify-handoff <dir> --reference <ref_dir>   # 驗證跨引擎工作階段 SHA-256 完整性
```

<p class="mfig-source-note"><span class="mfig-source-label">全部官方原文來源</span> <a href="https://github.com/ashhart/HKV" target="_blank" rel="noopener noreferrer">ashhart/HKV (GitHub)</a> · <a href="https://github.com/ashhart/HKV/releases/tag/v0.9.0" target="_blank" rel="noopener noreferrer">HorizonKV v0.9.0 Release</a> · <a href="https://github.com/ashhart/HKV/blob/main/TECHNICAL_REPORT.md" target="_blank" rel="noopener noreferrer">TECHNICAL_REPORT.md</a> · <a href="https://github.com/ashhart/HKV/blob/main/SECURITY.md" target="_blank" rel="noopener noreferrer">SECURITY.md</a> · <a href="https://github.com/ashhart/HKV/blob/main/SESSION_FORMAT.md" target="_blank" rel="noopener noreferrer">SESSION_FORMAT.md</a> · <a href="https://github.com/ashhart/HKV/blob/main/WINDOWS.md" target="_blank" rel="noopener noreferrer">WINDOWS.md</a> · <a href="https://github.com/ashhart/TensorFold/pull/12429" target="_blank" rel="noopener noreferrer">ashhart/TensorFold PR #12429</a> · <a href="https://arxiv.org/abs/2404.06654" target="_blank" rel="noopener noreferrer">RULER: What's the Real Context Size of Your Long-Context Language Models?</a> · <a href="https://arxiv.org/abs/2412.15204" target="_blank" rel="noopener noreferrer">LongBench v2: Towards Deeper Understanding and Reasoning on Realistic Long-context Multitasks</a> · <a href="https://arxiv.org/abs/2504.19874" target="_blank" rel="noopener noreferrer">TurboQuant: Online Vector Quantization with Near-optimal Distortion Rate</a> · <a href="https://arxiv.org/abs/2406.03482" target="_blank" rel="noopener noreferrer">QJL: 1-Bit Quantized JL Transform for KV Cache Quantization with Zero Overhead</a> · <a href="https://arxiv.org/abs/2404.00456" target="_blank" rel="noopener noreferrer">QuaRot: Outlier-Free 4-Bit Inference in Rotated LLMs</a> · <a href="https://arxiv.org/abs/2401.18079" target="_blank" rel="noopener noreferrer">KVQuant: Towards 10 Million Context Length LLM Inference with KV Cache Quantization</a> · <a href="https://arxiv.org/abs/2409.10516" target="_blank" rel="noopener noreferrer">RetrievalAttention: Accelerating Long-Context LLM Inference via Vector Retrieval</a> · <a href="https://arxiv.org/abs/2410.16179" target="_blank" rel="noopener noreferrer">MagicPIG: LSH Sampling for Efficient LLM Generation</a> · <a href="https://arxiv.org/abs/2410.05076" target="_blank" rel="noopener noreferrer">TidalDecode: Fast and Accurate LLM Decoding with Position Persistent Sparse Attention</a> · <a href="https://arxiv.org/abs/2407.00079" target="_blank" rel="noopener noreferrer">Mooncake: A KVCache-centric Disaggregated Architecture for LLM Serving</a> · <a href="https://arxiv.org/abs/2504.09936" target="_blank" rel="noopener noreferrer">KeepKV: Eliminating Output Perturbation in KV Cache Compression for Efficient LLMs Inference</a> · <a href="https://arxiv.org/abs/2511.11907" target="_blank" rel="noopener noreferrer">KVSwap: Disk-aware KV Cache Offloading for Long-Context On-device Inference</a> · <a href="https://www.alphaxiv.org/abs/2612.qcc" target="_blank" rel="noopener noreferrer">QCC-Transformer: bounded KV caching for long-context inference</a> · <a href="https://github.com/Marchematics/qcc-transformer" target="_blank" rel="noopener noreferrer">Marchematics/qcc-transformer</a></p>
