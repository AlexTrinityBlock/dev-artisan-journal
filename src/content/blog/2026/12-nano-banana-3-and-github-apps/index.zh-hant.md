---
title: "Nano Banana 3 新聞總覽與 GitHub 創意應用：從原生 RGBA 分層到免 SDK 的 Live2D 引擎"
description: "深入解析 Google DeepMind 於 2026 年 12 月 8 日發表的 Nano Banana 3 核心能力、基準測試與 API 定價，並實地拆解 Misakago/langcore-live2d-studio 等開源 GitHub 專案如何將分層與深度圖變成互動應用。"
pubDate: 2026-12-10T23:44:42+01:00
category: "AI Systems"
tags: ["nano-banana-3", "gemini", "live2d", "webgl2", "image-generation", "open-source"]
keywords: ["Nano Banana 3", "Google DeepMind", "多模態 AI", "原生 RGBA 分層", "Live2D", "WebGL2", "2.5D 視差", "AI 圖像生成", "AI 工程師", "創意 AI 工程"]
featured: false
author: "Alex Trinity"
readTime: "12 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "Nano Banana 3 與開源 GitHub 生態系專題封面"
---

過去幾年，生成式影像模型大多停留在「產出一張扁平的 RGB 點陣圖」——一旦畫面裡有角色、道具或背景需要微調，開發者與美術人員只能重新抽卡，或是手動進繪圖軟體去背、補洞與分層。2026 年 12 月 8 日，Google DeepMind 正式發表 **Nano Banana 3**（模型 ID：`gemini-nano-banana-3`），把「原生 RGBA 透明通道」、「單次請求 3–6 層全畫布圖層拆解」、「可編輯分層 SVG」以及「可提示的密集視覺感知（深度圖、法線圖與 2D 實例分割）」直接內建為模型原生圖元（Primitives）。這項轉變迅速引爆 GitHub 開源社群的連鎖反應：開發者不再只是拿模型生成靜態插畫，而是直接把分層與幾何資料送進 WebGL2、Live2D 骨架綁定、2.5D 視差與 3D 物理沙盒管線。

<p class="mfig-source-note"><span class="mfig-source-label">參考來源</span> <a href="https://deepmind.google/models/nano-banana/nano-banana-3/" target="_blank" rel="noopener noreferrer">Google DeepMind: Nano Banana 3</a> · <a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/nano-banana-3/" target="_blank" rel="noopener noreferrer">Google Blog: Nano Banana 3 Launch Announcement</a> · <a href="https://ai.google.dev/gemini-api/docs/image-generation" target="_blank" rel="noopener noreferrer">Gemini API Image Generation Docs</a> · <a href="https://ai.google.dev/gemini-api/docs/pricing" target="_blank" rel="noopener noreferrer">Gemini API Pricing Docs</a> · <a href="https://github.com/Misakago/langcore-live2d-studio" target="_blank" rel="noopener noreferrer">Misakago/langcore-live2d-studio</a></p>

<figure class="mfig mfig-full">
<img src="/images/nano-banana-3/official-blog-header.avif" alt="Google DeepMind Nano Banana 3 官方發表主視覺橫幅" width="1200" height="675" loading="eager" />
<figcaption>FIG 01 // Google DeepMind 於 2026 年 12 月 8 日發表的 Nano Banana 3 主視覺，宣告影像模型從單純的扁平像素生成邁向可程式化的多層結構輸出。（來源：Google Blog）</figcaption>
</figure>

## Nano Banana 3 核心能力總覽：從扁平像素到可程式化圖層

**Nano Banana 3**（`gemini-nano-banana-3`）目前已同步上線 Google AI Studio、Vertex AI 與 Gemini API，同時支援標準的 `generateContent` 端點與具備狀態追蹤能力的 `Interactions API`。與前代模型相比，它最大的架構躍進在於將「編輯精準度」、「結構化圖層輸出」與「空間幾何感知」整合進單一多模態骨幹，讓下游工程管線能直接消費模型輸出，而不必在外部串接好幾個去背或深度估計模型。

<figure class="mfig mfig-full">
<img src="/images/nano-banana-3/fig01-ecosystem-pipeline.zh-hant.svg" alt="從扁平像素到可程式化圖層：Nano Banana 3 三階段管線與 GitHub 開源生態系圖解" width="960" height="480" loading="lazy" />
<figcaption>FIG 02 // 三階段開源應用管線：輸入提示與參考圖進入 Nano Banana 3 後，轉化為原生 RGBA、語意圖層與深度/法線圖元，進而驅動 5 個指標性 GitHub 專案。</figcaption>
</figure>

### 1. 點選隔離與遮罩編輯（Tap-to-Isolate / `reference_type: "mask"`）

在過往的局部重繪（Inpainting）流程中，使用者必須手動畫出精確的塗抹遮罩，否則很容易連帶破壞周遭光影。Nano Banana 3 導入了 **Tap-to-Isolate** 互動編輯體驗，並在 API 層提供 `reference_type: "mask"` 參數：系統能以語意點擊或粗略遮罩鎖定目標物件，僅替換或修改該區域的材質、姿態與光影，同時完整保留未選取區域的像素結構與透視關係。

<figure class="mfig mfig-full">
<img src="/images/nano-banana-3/official-interactive-editing.avif" alt="Nano Banana 3 Tap-to-Isolate 點選隔離與精準局部編輯展示" width="1200" height="438" loading="lazy" />
<figcaption>FIG 03 // Tap-to-Isolate 與遮罩編輯展示：鎖定畫面中的單一物件進行局部替換與調整，周圍背景與光影一致性保持完整。（來源：Google DeepMind）</figcaption>
</figure>

### 2. 原生 RGBA 透明通道、3–6 層圖層拆解與分層 SVG

過去許多影像模型號稱支援透明背景，實際上卻只是畫出「灰白棋盤格」的假透明背景，進到遊戲引擎或前端網頁後完全無法直接使用。Nano Banana 3 支援**原生 RGBA 透明通道**，能直接輸出帶有真實 Alpha 遮罩的貼紙、UI 元件與角色素材；更進一步，它支援**單次請求 3–6 層全畫布圖層拆解（Layer Decomposition）**，將畫面乾淨拆分為前景角色、中景道具、背景環境與光效圖層，並自動補齊被遮擋區域（Amodal Completion）。對於向量工作流，模型還提供 `svg_layering` 模式，可直接輸出群組結構清晰、可在設計軟體中個別選取編輯的**可編輯分層 SVG**。

<figure class="mfig mfig-full">
<img src="/images/nano-banana-3/official-transparent-stickers.avif" alt="Nano Banana 3 原生 RGBA 透明通道貼紙與去背素材輸出範例" width="1200" height="494" loading="lazy" />
<figcaption>FIG 04 // 原生 RGBA 透明通道輸出：直接產出邊緣平滑、無假棋盤格偽影的真透明素材，可直接匯入排版或遊戲引擎。（來源：Google DeepMind）</figcaption>
</figure>

### 3. 最多 14 張參考圖一致性、Hex 色碼與字體控制

商業設計與角色連載最怕「下一張臉就變了」。Nano Banana 3 支援在單次生成請求中傳入**最多 14 張參考圖片**，能同時鎖定多角度角色三視圖、服裝紋理、場景建築與道具細節，維持極高跨幀一致性。針對品牌設計與 UI 產出，開發者可以直接在提示詞中指定精確的 **Hex 色碼**（例如 `#1C1C1A`、`#E9E8E2`）與**字體風格控制**，並結合強化後的**文字渲染與多語系在地化翻譯**能力，在海報、包裝與介面截圖中一次置換不同語系的標題與內文，同時保留原始排版透視與印刷質感。

<figure class="mfig mfig-full">
<img src="/images/nano-banana-3/official-character-consistency.avif" alt="Nano Banana 3 最多 14 張參考圖的角色與場景跨幀一致性展示" width="1200" height="675" loading="lazy" />
<figcaption>FIG 05 // 多參考圖一致性：最多可結合 14 張參考圖，在多場景與不同鏡頭角度下維持角色五官、服飾與配色高度一致。（來源：Google DeepMind）</figcaption>
</figure>

<figure class="mfig mfig-full">
<img src="/images/nano-banana-3/official-brand-hex.avif" alt="Nano Banana 3 Hex 色碼鎖定、字體控制與多語系在地化排版展示" width="1200" height="675" loading="lazy" />
<figcaption>FIG 06 // 精準品牌控制：透過 Hex 色碼與字體風格指定，搭配多語系文字渲染，直接生成符合品牌規範的視覺素材。（來源：Google DeepMind）</figcaption>
</figure>

### 4. 可提示的密集視覺感知、8K 超高解析與安全浮水印

除了生成可視圖像，Nano Banana 3 也開放了**可提示的密集視覺感知（Promptable Dense Visual Perception）**，能依指令輸出 **2D 實例分割圖**、**單目深度圖（Monocular Depth Map）** 與 **3D 表面法線圖（Normal Map）**，這正是 2.5D 視差與 3D 物理應用爆發的關鍵基石。

在畫質與規格層面，Nano Banana 3 原生支援 1K 與 2K 輸出，並可直上 **4K 與 8K（`8192×8192`）** 超高解析母版，長寬比涵蓋 `1:4`、`4:1`、`1:8`、`8:1` 等極端超寬全景比例。模型同時內建 **Google 搜尋 Grounding**（即時檢索真實世界地標、商品與近期資訊）、三段式 **Thinking 等級**（`minimal` / `medium` / `high`，用於處理複雜空間邏輯與多物件約束），以及預設嵌入的 **SynthID** 與 **C2PA** 數位內容來源浮水印。

## 基準測試與 API 定價

在 Google DeepMind 公布的評估數據中，Nano Banana 3 在編輯真實感與指令遵循度上都有顯著領先。特別是在考驗局部精準修改與背景保留能力的 **Precise Edit Score** 評測中，開啟思考模式的 **NB3 Thinking 拿下 0.824 分**，超越 **GPT-Image-2.5 Sunburst 的 0.794 分**，並大幅拉開與前代 **NB2.1 Thinking（0.701 分）** 的差距；在人類盲測偏好的 Edit Elo 排行榜上同樣位居領先群。

<figure class="mfig mfig-full">
<img src="/images/nano-banana-3/official-bench-edit-elo.avif" alt="Nano Banana 3 Edit Elo 基準測試長條圖" width="1200" height="833" loading="lazy" />
<figcaption>FIG 07 // Edit Elo 人類盲測偏好基準：Nano Banana 3 在多項編輯任務中展現領先的視覺品質與指令遵循度。（來源：Google DeepMind）</figcaption>
</figure>

<figure class="mfig mfig-full">
<img src="/images/nano-banana-3/official-bench-precise-edit.avif" alt="Nano Banana 3 Precise Edit Score 基準比較圖：0.824 vs 0.794 vs 0.701" width="1200" height="818" loading="lazy" />
<figcaption>FIG 08 // Precise Edit Score 評測結果：NB3 Thinking 達到 0.824，領先 GPT-Image-2.5 Sunburst（0.794）與 NB2.1 Thinking（0.701）。（來源：Google DeepMind）</figcaption>
</figure>

在 Gemini API 官方定價方面，Nano Banana 3 依輸出解析度採階梯計費，並為非即時批次工作負載提供半價的 Batch API 選項：

| 解析度檔位 | 最大邊界範例 | 標準 API 單張價格 | Batch API 單張價格 | 適用開發場景 |
| :--- | :--- | :--- | :--- | :--- |
| **1K** | `1024×1024` | `$0.0336` | `$0.0168` | 快速原型、Sticker、多層元件拆解測試 |
| **2K** | `2048×2048` | `$0.0504` | — | 網頁主視覺、Live2D 立繪標準母版 |
| **4K** | `4096×4096` | `$0.113` | — | 印刷海報、高解析遊戲貼圖與深度圖 |
| **8K** | `8192×8192` | `$0.3402` | — | 商業級大圖輸出、全景超寬長寬比母版 |

## 深度拆解：`Misakago/langcore-live2d-studio` 如何打造免商業 SDK 的 47 層 Live2D 引擎

在 Nano Banana 3 發表後湧現的開源應用中，最具技術代表性的莫過於 [`Misakago/langcore-live2d-studio`](https://github.com/Misakago/langcore-live2d-studio)（目前累計 **1,581 stars**，程式碼採 **AGPL-3.0** 授權，內附美術範例採 **CC BY-NC-ND 4.0** 授權）。

傳統 Live2D 製作極度依賴畫師在 Photoshop 手動拆分數十個圖層，再進入商業編輯器綁定網格與物理參數，最後還得受限於商業 Runtime SDK 的授權條款。`langcore-live2d-studio` 完全繞過了商業 Live2D SDK，結合 Nano Banana 3 的原生 RGBA 分層與自研 WebGL2 渲染器，建構出一套端到端的開源替代方案。

<figure class="mfig mfig-full">
<img src="/images/nano-banana-3/github-langcore-studio-desktop.avif" alt="Misakago/langcore-live2d-studio 桌面端 WebGL2 即時綁定與控制介面截圖" width="1200" height="750" loading="lazy" />
<figcaption>FIG 09 // Misakago/langcore-live2d-studio 桌面介面：左側為免商業 SDK 的 WebGL2 2.5D 即時渲染畫布，右側可即時檢視圖層、物理彈簧與 ARKit 臉部捕捉參數。（來源：GitHub / Misakago）</figcaption>
</figure>

### 1. 六階段 `nb3-live2d-studio` Agent Skill：從單張立繪到 47 個對齊圖層

專案核心包含一個名為 `nb3-live2d-studio` 的六階段自動化 Agent Skill。它從一張標準的 **`864×1152`** 角色立繪出發，依序對頭部、五官、睫毛、瞳孔、前後髮絲、頸部、軀幹、四肢與服飾配件進行分階段拆解，最終產出 **47 個像素級對齊的原生 RGBA 圖層**。

為了避免生成式模型常見的「假透明背景」或「邊緣位移」毀掉整組骨架，管線在每個階段都加入了嚴格的程式化品質閘門（Quality Gate）：
- **`hasNativeAlpha`**：確認輸出的 PNG 確實包含真實 Alpha 通道，而非不透明 RGB 圖層。
- **`!detectFakeCheckerboard`**：掃描背景像素特徵，自動攔截並重試帶有灰白棋盤格偽影的錯誤輸出。
- **1–2px 邊界對齊檢查**：將拆解後的子圖層與原始 `864×1152` 基準座標比對，確保邊界誤差控制在 1–2 個像素以內，防止眨眼或轉頭時出現破圖接縫。

### 2. `process_rig.mjs` 與零商業 SDK 的 WebGL2 2.5D 引擎

通過驗證的 47 個 RGBA 圖層會交由專案中的 `process_rig.mjs`（底層使用輕量級 `pngjs` 解析像素邊界框與中心軸）自動計算錨點、層級深度與變形網格拓樸，輸出標準化的 **`rig.json`** 描述檔。

瀏覽器與桌面端則由一套從零編寫的 **WebGL2 2.5D 引擎** 接手渲染，完全不需要任何專有 Live2D Runtime：
- **4×4 Cubic Bézier FFD（自由形態變形）**：以 16 個控制點的雙三次貝茲網格驅動臉部輪廓、嘴型開合與軟性服飾的平滑扭曲。
- **硬體 Stencil 遮罩（Hardware Stencil Masking）**：利用 WebGL2 Stencil Buffer 實現零額外 Draw Call 開銷的眼白裁切，讓瞳孔能在眼眶範圍內自由移動而不溢出。
- **`16×36` 身體與頸部正向運動學（FK）**：將軀幹與頸部切分為精細的 `16×36` 網格節點，隨頭部轉角與呼吸節律產生自然的 2.5D 視差連動。
- **10 組 Physics3 耦合彈簧擺動鏈**：針對雙馬尾、側髮、絲帶與衣角模擬阻尼彈簧物理，在轉頭或移動時呈現真實的慣性延遲。
- **純本地 MediaPipe ARKit 52 隱私面捕 + One-Euro 濾波器**：全部視訊推論皆在使用者本機透過 MediaPipe 完成，輸出 52 組 ARKit 表情係數後，經過 **One-Euro Filter** 動態抑制低速抖動並保留高速眨眼反應，影像資料絕不上傳雲端。
- **Electron 35 透明桌寵模式**：透過 Electron 35 的無邊框透明視窗與點擊穿透機制，將角色直接掛載到作業系統桌面上互動。

<figure class="mfig mfig-full">
<img src="/images/nano-banana-3/github-langcore-desktop-pet.avif" alt="Misakago/langcore-live2d-studio Electron 35 透明背景桌面寵物模式截圖" width="1024" height="639" loading="lazy" />
<figcaption>FIG 10 // Electron 35 透明桌寵模式：由 47 個原生 RGBA 圖層驅動的角色可直接懸浮於系統桌面，並支援本機攝影機即時面捕連動。（來源：GitHub / Misakago）</figcaption>
</figure>

## 更多 GitHub 開源生態專案精選

除了 Live2D 自動綁定之外，GitHub 社群也針對 Nano Banana 3 的深度圖、法線圖、分層輸出與 CLI 批次管線打造了多個高星標開源專案：

<figure class="mfig mfig-full">
<img src="/images/nano-banana-3/github-banana3-25d-layers.avif" alt="maobao-ai/banana3-25d-parallax 多層視差與深度圖拆解效果對比" width="1200" height="381" loading="lazy" />
<figcaption>FIG 11 // maobao-ai/banana3-25d-parallax 展示：利用 Nano Banana 3 原生輸出的多層前景/背景與單目深度圖，在瀏覽器中即時組裝 60fps 2.5D 視差場景。（來源：GitHub / maobao-ai）</figcaption>
</figure>

1. **[`maobao-ai/banana3-25d-parallax`](https://github.com/maobao-ai/banana3-25d-parallax)**（499 stars）：將 Nano Banana 3 的 3–6 層圖層拆解與單目深度圖直接映射為 WebGL 視差著色器（Parallax Shader），讓單張插畫或概念設計圖在瀏覽器內以 60fps 響應滑鼠與陀螺儀傾斜，非常適合遊戲開場畫面與互動式專題報導。
2. **[`xikhar/playbanana3`](https://github.com/xikhar/playbanana3)**（321 stars）：把「可提示的密集視覺感知」發揮到極致的 3D 物理沙盒。它從模型取得深度圖、3D 法線圖與 RGBA 分層物件後，自動重建碰撞體與表面網格，支援直接在網頁中進行即時物理碰撞互動，並一鍵匯出標準 **GLB** 3D 檔案。
3. **[`ffroliva/gflow-cli`](https://github.com/ffroliva/gflow-cli)**（1,994 stars）：目前生態系中星標數最高的自動化工具鏈。提供完整的 **MCP（Model Context Protocol）Server** 與 CLI 指令介面，讓 Claude Code、Cursor 等 AI 代理程式能以程式化方式批次呼叫 `gemini-nano-banana-3`，自動化執行素材生成、8K 放大、多語系在地化替換與圖層拆解管線。
4. **[`bunnymarcus/nano-banana-3-api`](https://github.com/bunnymarcus/nano-banana-3-api)**（803 stars）：輕量級的型別安全 API 封裝層與本地測試代理（Proxy），內建對 `reference_type: "mask"`、14 張參考圖管理與 Batch API 排程的開箱即用範本，大幅降低 Node.js 與 Python 後端團隊串接 `Interactions API` 的樣板程式碼。
5. **[`scumble-app/scumble`](https://github.com/scumble-app/scumble)**（196 stars）：專為非破壞性工作流設計的開源圖層編輯器，能直接將 Nano Banana 3 拆解出的 RGBA 圖層與分層 SVG 匯入並轉換為標準 **PSD** 格式，讓 AI 生成結果無縫銜接專業美術人員的既有修圖環境。

## 結語：當影像模型開始輸出「結構」而非「結果」

回顧 Nano Banana 3 帶來的變化，真正改變開發者工作流的並不是畫質再細膩了幾個百分比，而是它把原本需要人類或外部模型苦苦逆向工程的「透明遮罩」、「語意圖層」、「向量路徑」與「深度法線」變成了 API 的一等公民。當模型直接交付結構化的圖元，像 `Misakago/langcore-live2d-studio` 這樣的開源專案就能在完全不依賴商業 SDK 的前提下，把一張靜態立繪轉化為具備 47 層骨架、物理彈簧與本機面捕的互動角色。這也是接下來多模態應用最值得關注的工程方向：不再只是把圖片「生出來」，而是把圖片當成可被程式碼驅動的「軟體元件」。

<p class="mfig-source-note"><span class="mfig-source-label">參考來源與專案連結</span> <a href="https://deepmind.google/models/nano-banana/nano-banana-3/" target="_blank" rel="noopener noreferrer">Google DeepMind: Nano Banana 3</a> · <a href="https://blog.google/innovation-and-ai/models-and-research/gemini-models/nano-banana-3/" target="_blank" rel="noopener noreferrer">Google Blog: Nano Banana 3 Launch Announcement</a> · <a href="https://ai.google.dev/gemini-api/docs/image-generation" target="_blank" rel="noopener noreferrer">Gemini API Image Generation Docs</a> · <a href="https://ai.google.dev/gemini-api/docs/pricing" target="_blank" rel="noopener noreferrer">Gemini API Pricing Docs</a> · <a href="https://github.com/Misakago/langcore-live2d-studio" target="_blank" rel="noopener noreferrer">Misakago/langcore-live2d-studio</a> · <a href="https://github.com/maobao-ai/banana3-25d-parallax" target="_blank" rel="noopener noreferrer">maobao-ai/banana3-25d-parallax</a> · <a href="https://github.com/xikhar/playbanana3" target="_blank" rel="noopener noreferrer">xikhar/playbanana3</a> · <a href="https://github.com/ffroliva/gflow-cli" target="_blank" rel="noopener noreferrer">ffroliva/gflow-cli</a> · <a href="https://github.com/bunnymarcus/nano-banana-3-api" target="_blank" rel="noopener noreferrer">bunnymarcus/nano-banana-3-api</a> · <a href="https://github.com/scumble-app/scumble" target="_blank" rel="noopener noreferrer">scumble-app/scumble</a></p>
