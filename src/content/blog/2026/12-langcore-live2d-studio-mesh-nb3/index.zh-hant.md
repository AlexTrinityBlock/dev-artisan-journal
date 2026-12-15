---
title: "LangCore Live2D Studio 深度解析：零依賴 WebGL2 2.5D 網格引擎與 Nano Banana 3 四階段拆層管線"
description: "從源碼拆解 Misakago/langcore-live2d-studio 的兩大核心：自適應 tr–bl 網格三角化、4×4 三次貝茲 FFD、SkullSurface 轉頭投影、11 條耦合鐘擺物理，以及 Nano Banana 3 四階段 SIFT + RANSAC 拆層與對齊管線。"
pubDate: 2026-12-15T01:00:00+08:00
category: "AI"
tags: ["Live2D", "WebGL2", "Nano Banana 3", "Computer Graphics", "SIFT", "2.5D Mesh", "VTuber"]
keywords: ["langcore-live2d-studio", "Live2DWebGLRenderer", "Nano Banana 3", "gemini-nano-banana-3", "SkullSurface", "Cubic Bezier FFD", "SIFT RANSAC", "MultiPendulumChain", "WebGL2 Stencil FBO", "rigkit"]
featured: false
author: "Alex.Hsiao"
readTime: "15 分鐘閱讀"
cardImage: ./cover.webp
cardImageAlt: "LangCore Live2D Studio 深度解析封面圖：結合 WebGL2 2.5D 網格變形與 Nano Banana 3 四階段拆層管線"
---

# LangCore Live2D Studio 深度解析：零依賴 WebGL2 2.5D 網格引擎與 Nano Banana 3 四階段拆層管線

將一張靜態的 2D 動漫立繪變成可即時互動的 **2.5D** VTuber 虛擬形象，傳統上卡在兩大昂貴瓶頸：在 Photoshop 中耗費數週手工拆層（把瀏海、側髮、後髮、眼白、虹膜、眼瞼與軀幹拆成數十張乾淨的 **RGBA**——紅、綠、藍與 Alpha 透明通道圖層），以及依賴專有閉源 **SDK**（Software Development Kit，軟體開發套件）驅動即時網格變形。**`Misakago/langcore-live2d-studio`** 以全開源方式打通了這條管線的上下游：上游透過 **Nano Banana 3**（`gemini-nano-banana-3`）四階段拆層與 **SIFT + RANSAC**（特徵點對齊演算法）管線產出原子化的 47 組件 `rig.json`，下游則由瀏覽器端**零外部依賴的 WebGL2 2.5D 網格引擎**（`Live2DWebGLRenderer`）直接渲染。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/Misakago/langcore-live2d-studio" target="_blank" rel="noopener noreferrer">Misakago/langcore-live2d-studio</a> · <a href="https://github.com/Misakago/langcore-live2d-studio/blob/main/src/engine/webglRenderer.ts" target="_blank" rel="noopener noreferrer">webglRenderer.ts</a> · <a href="https://github.com/Misakago/langcore-live2d-studio/blob/main/src/engine/bezierWarp.ts" target="_blank" rel="noopener noreferrer">bezierWarp.ts</a> · <a href="https://github.com/Misakago/langcore-live2d-studio/blob/main/scripts/nb3-batch-split/batch_split.py" target="_blank" rel="noopener noreferrer">batch_split.py</a> · <a href="https://github.com/Misakago/langcore-live2d-studio/blob/main/scripts/nb3-batch-split/check_rear_hair.py" target="_blank" rel="noopener noreferrer">check_rear_hair.py</a> · <a href="https://github.com/Misakago/langcore-live2d-studio/blob/main/scripts/rigkit/index.mjs" target="_blank" rel="noopener noreferrer">rigkit/index.mjs</a></p>

<figure class="mfig">
  <img src="/images/langcore-live2d-studio/studio-preview.avif" alt="LangCore Live2D Studio 瀏覽器介面截圖，展示即時 WebGL2 2.5D 角色渲染、參數滑桿與網格控制" loading="lazy" />
  <figcaption>FIG 01 // LangCore Live2D Studio 瀏覽器介面：零依賴 WebGL2 2.5D 網格渲染器與即時參數控制面板。來源：<a href="https://github.com/Misakago/langcore-live2d-studio" target="_blank" rel="noopener noreferrer">Misakago/langcore-live2d-studio</a>。</figcaption>
</figure>

---

## 1. 線上互動實驗室：2.5D 網格變形與 Nano Banana 3（NB3）四階段拆層沙盒

在深入數學推導與 TypeScript / Python 源碼細節之前，你可以直接在下方的互動沙盒中操作系統的兩大核心模組：
- **分頁 1（2.5D 網格與物理沙盒）：** 開關 `tr–bl`（右上到左下對角線）網格線框、拖曳 `ParamAngleX` / `ParamAngleY`（或開啟游標視線追蹤），並觸發頭髮物理脈衝，即時觀察**局部自適應網格加密**、**SkullSurface** 非對稱轉頭擠壓、**Stencil 裁切**（GPU 像素遮罩裁切）眼口與阻尼 **MultiPendulumChain** 的動態反應。
- **分頁 2（NB3 四階段拆層檢視）：** 依序切換 `Input` → `Pass 1 (Body)` → `Pass 2 (Face)` → `Pass 3 (Hair + Rear Insert)` → `Pass 4 (Eyes)` → `SIFT + Gate` → `rig.json (47P)`，檢視各階段如何拆解部位並防止轉頭露出後腦空洞。

<div id="lc2d-live-demo" data-lang="zh-hant"></div>
<script src="/js/langcore-live2d-demo.js" defer></script>

---

## 2. 為何 2.5D 綁定採用局部加密的 `tr–bl` 規則網格，而非任意 Delaunay 三角剖分？

直覺上，用不規則的 **Delaunay 三角剖分**（Delaunay triangulation，一種將任意散點連接成三角形的經典計算幾何網格）似乎能更緊密貼合角色輪廓。但在實戰中，**2.5D**（偽 3D 分層 2D）角色綁定引擎反而偏好**結構化矩形網格**（`meshCols × meshRows`），並統一沿同一條對角線切分——在 `src/engine/webglRenderer.ts` 中，每個四邊形網格都沿 **`tr–bl`**（右上到左下）對角線拆成兩個三角形。

為什麼規則的 `tr–bl` 網格在即時變形中勝過任意三角形？

1. **可分離的 `UV` 參數化（`u, v ∈ [0, 1]`）：** 規則網格將每個頂點乾淨映射到正規化 **UV**（紋理座標）軸 `(u, v)`。這讓 `src/engine/bezierWarp.ts` 中的 `evalCubicWarpDeltaInto()` 得以使用可分離的 Bernstein 多項式（沿 `u` 與 `v` 軸獨立計算的一維平滑三次混合權重），以每個頂點 $O(1)$ 的常數時間計算 **4×4 三次貝茲 FFD**（Free-Form Deformation，自由形態變形——透過 16 個控制點構成的平滑晶格讓空間無摺痕彎曲），而不必在不規則三角形上反解重心座標（以三角形三頂點面積比例推算內部點權重）。
2. **沿解剖學關節的穩定摺線：** 當頸部彎曲或嘴巴張開時，不規則三角形會沿著雜亂的斜邊產生突兀的陰影跳動（*shading popping*）。統一的 `tr–bl` 切分保證水平與垂直彎曲軸線具有單調、平滑的曲率。
3. **高曲率區域的自適應加密：** 均勻網格會在額頭等平坦區域浪費大量頂點，卻在頸部、眼瞼與胸口等高曲率處解析度不足。`Live2DWebGLRenderer` 在 `loadRig()` 中透過 `buildAxisBreaks()` 與 `refineAxisBreaks()`，**僅針對**頸領、眼眶、唇顎與胸廓等關鍵區間細分 `u`/`v` 刻度，兼顧變形細膩度與頂點預算。

<figure class="mfig">
  <img src="/images/langcore-live2d-studio/langcore-design.avif" alt="LangCore 官方角色設計三視圖，標示身體比例、髮量與服裝錨點" loading="lazy" />
  <figcaption>FIG 02 // LangCore 官方角色設計設定稿，呈現 47 組件綁定與四階段拆層所對齊的解剖比例與服裝錨點。來源：<a href="https://github.com/Misakago/langcore-live2d-studio" target="_blank" rel="noopener noreferrer">Misakago/langcore-live2d-studio</a>。</figcaption>
</figure>

---

## 3. 深入 `Live2DWebGLRenderer`：SkullSurface、`head9Axis`、`Body6Dof` 與 Stencil 裁切

如果只是把一張平面 2D 圖層左右平移或旋轉，轉頭時看起來就像一張硬紙板。為了在 $\pm 30^\circ$ 左右轉頭（Yaw）與上下點頭（Pitch）間營造真實立體感，`src/engine/webglRenderer.ts` 在 `prepareFrameKinematics()` 中統一計算運動學狀態，並在 `deformPart()` 中逐頂點變形每個組件。

<figure class="mfig">
  <img src="/images/langcore-live2d-studio/webgl2-mesh-deformation-pipeline-zh-hant.svg" alt="WebGL2 2.5D 網格變形管線繁體中文架構圖：從 OneEuroFilter 平滑、SkullSurface 投影到 FFD、物理與 Stencil 裁切" loading="lazy" />
  <figcaption>FIG 03 // <code>Live2DWebGLRenderer</code> 逐幀 WebGL2 2.5D 變形管線：<code>OneEuroFilter</code> 去抖、<code>head9Axis</code> / <code>SkullSurface</code> 投影、4×4 三次貝茲 FFD、11 條鐘擺物理與 Stencil / FBO 裁切。</figcaption>
</figure>

### 3.1 `OneEuroFilter` 與 `head9Axis` + `SkullSurface` 投影

來自攝影機、**ARKit / VBridger**（Apple 的 52+ 面部混合形變追蹤標準）或滑鼠游標的原始訊號帶有高頻抖動。`src/engine/bezierWarp.ts` 實作了 **`OneEuroFilter`**（一歐元濾波器）——一種自適應低通濾波器，在頭部靜止時強力抑制抖動，一旦偵測到快速轉頭便瞬間放寬截止頻率，確保零延遲跟手性。

平滑後的頭部姿態同時驅動兩套互補系統：
- **`head9Axis`（`src/engine/head9Axis.ts`）：** `interpolateHead9AxisGridInto()` 對 9 個標準頭部錨點（正中、左/右、上/下及 4 個斜角）做雙線性插值，並呼叫 `sortDrawOrderInPlace()` 在大角度轉頭時動態交換耳朵或側髮的繪製層序（Z-order）。
- **`SkullSurface`（`src/engine/webglRenderer.ts`）：** 不同於整張臉等距平移，`SkullSurface` 將頂點投影到隱式 3D 顱顏曲面上。當角色向右轉頭（`ParamAngleX > 0`）時，遠離鏡頭的半邊臉（`TURN_FAR`）水平壓縮幅度大於近側（`TURN_NEAR`），同時鼻尖、耳廓與後髮依不同景深產生視差位移。

<figure class="mfig">
  <img src="/images/langcore-live2d-studio/head-turn-comparison.avif" alt="轉頭對比圖：展示正面姿態與大角度轉頭時的非對稱臉部壓縮及後髮視差" loading="lazy" />
  <figcaption>FIG 04 // 轉頭投影對比：臉部呈現近大遠小的非對稱水平擠壓，搭配後髮反向景深視差。來源：<a href="https://github.com/Misakago/langcore-live2d-studio" target="_blank" rel="noopener noreferrer">Misakago/langcore-live2d-studio</a>。</figcaption>
</figure>

若想近距離觀察 `SkullSurface` 的臉部投影細節，可以直接操作下方的**臉部特寫實驗室（Face-Only Close-Up Lab）**——它將網格線框獨立聚焦於眼部與口部，而上方的全身沙盒也同步支援依圖層篩選顯示線框。

<div id="lc2d-face-demo" data-lang="zh-hant"></div>

### 3.2 `Body6Dof`、`gripBinding` 與局部解剖位移場

上半身動態由 **`Body6Dof`**（`src/engine/body6Dof.ts`，其中 **DoF** 指 *Degrees of Freedom*，即 3D 平移 + 3D 旋轉共六個自由度）負責，`projectBody6DofPoint()` 會以反向微傾與呼吸縮放配合頭部轉動。

兩項關鍵細節消除了身體聯動時的穿幫：
- **`gripBinding.ts`（`gripAxisBreaks`、`sampleGridInto`、`applyGripOffsetInPlace`）：** 當角色的手部輕搭在裙擺或袖口上時，軀幹獨立晃動會讓手部「漂浮」離開布料。`gripBinding.ts` 會即時採樣裙擺變形後的網格錨點，並透過 `applyGripOffsetInPlace()` 把手部頂點牢牢鎖在移動的布面上。
- **`applyBustFieldInPlace()` 與 `keepMouthLineInPlace()`（`webglRenderer.ts`）：** 獨立的局部位移場分別負責維持呼吸時的胸廓體積感，以及防止極端轉頭時上下唇頂點交叉塌陷。

### 3.3 `MultiPendulumChain` 與 `Live2DPhysicsEngine`（11 條耦合鐘擺）

髮絲、緞帶與裙擺不可能靠人工關鍵幀窮舉所有頭部加速度。`src/engine/physics.ts`（`Live2DPhysicsEngine`）運行 **11 條耦合鐘擺**，底層基於 `src/engine/bezierWarp.ts` 的 `MultiPendulumChain`。引擎採用 **FK**（Forward Kinematics，前向運動學——角度與速度從根節點逐節傳遞至末梢）與彈簧阻尼 **ODE**（Ordinary Differential Equation，常微分方程——描述位置與速度隨連續時間演化的數學方程式）求解器，將頭部角速度注入髮根，自然傳導出髮尾的慣性延遲與甩動。

### 3.4 WebGL2 Stencil 與 FBO 裁切（`drawClipMask`）

眨眼或斜視時，虹膜絕不能溢出眼白（鞏膜）邊界，舌頭也必須嚴格限制在口腔內部。`Live2DWebGLRenderer` 同時支援 **WebGL2 Stencil Buffer**（GPU **WebGL2 渲染管線 / 幀緩衝區** 內的逐像素模板遮罩緩衝區）與 **FBO**（Framebuffer Object，離屏幀緩衝物件）裁切，透過 `drawClipMask()` 讓帶有 `clipBy` 屬性的圖層（例如 `iris_L` 綁定 `clipBy: sclera_L`）僅在遮罩 Alpha 達標處繪製。

---

## 4. Nano Banana 3（`gemini-nano-banana-3`）：四階段拆層與像素級驗證

讓現代多模態模型生成一張 2K 動漫立繪並不難，但要把它拆成 **47 個像素對齊、被遮擋部位自動補全的 RGBA 圖層** 且不發生比例飄移，難度截然不同。`scripts/nb3-batch-split/batch_split.py` 呼叫 Google 的 `https://generativelanguage.googleapis.com/v1beta/interactions` 端點，啟用 **`gemini-nano-banana-3`**、`thinking_level: "high"` 與 **`2K`** 解析度來完成拆層。

<figure class="mfig">
  <img src="/images/langcore-live2d-studio/nb3-4pass-slicing-pipeline-zh-hant.svg" alt="Nano Banana 3 四階段拆層管線繁體中文圖解：P1 到 P2/P3 並行再到 P4、SIFT+RANSAC 對齊、check_rear_hair.py 檢查與 rigkit 原子打包" loading="lazy" />
  <figcaption>FIG 05 // Nano Banana 3 四階段拆層管線：依序執行 <code>P1</code>、並行 <code>P2 || P3</code>、接續 <code>P4</code>，經 OpenCV <code>SIFT + RANSAC</code> 預乘對齊、<code>check_rear_hair.py</code> 覆蓋檢查與 <code>rigkit</code> 原子打包。</figcaption>
</figure>

### 4.1 為什麼採用 `P1 -> (P2 || P3) -> P4` 四階段拓撲？

要求生成模型在單次請求吐出 47 個組件會導致嚴重的**語義串色**與缺件。`batch_split.py` 因此設計了**四階段依賴有向無環圖（DAG，無循環依賴的步驟執行順序）**：

| 階段 | 執行方式 | 目標解剖部位 | 核心工程目的 |
| :--- | :--- | :--- | :--- |
| **Pass 1 (`P1`)** | 循序 | 身體（6 層：`torso`、`neck`、`hips`、`arm_L/R`、裙擺） | 建立軀幹與頸部基準，鎖定 **Canvas Lock** 全域參考座標。 |
| **Pass 2 (`P2`)** | 與 `P3` 並行 | 臉部（5 層：`head_base`、`brow_L/R`、鼻、口） | 分離純淨膚色與五官基底，不受瀏海遮擋干擾。 |
| **Pass 3 (`P3`)** | 與 `P2` 並行 | 頭髮（5 層：前髮、`side_L/R`、後髮 + **後髮陰影補片**） | 抽出髮束**並**補繪臉部後方被遮擋的內層後髮陰影。 |
| **Pass 4 (`P4`)** | 循序 | 眼部（6 層：`sclera_L/R`、`iris_L/R`、`eyelid_L/R`） | 對齊 `P2` 眼眶拆出高精度眼部子層，供 `clipBy` 遮罩使用。 |

### 4.2 提示工程：Canvas Lock、Native RGBA 與後髮陰影補片

兩項關鍵提示設計讓 `batch_split.py` 的輸出能直接用於工業級綁定：
1. **Canvas Lock + Native RGBA：** 每個 Pass 都嚴格約束模型鎖定原始 2K 畫布的像素座標與縮放比例，並輸出**原生 RGBA 透明通道**（禁止畫出灰白假棋盤格背景）。
2. **被遮擋區域補繪（獨立陰影內層後髮補片）：** 正面立繪中，臉部擋住了後腦勺中央的頭髮。若直接挖空臉部，`hair_back` 會留下一個**臉型的破洞**，角色只要轉頭 $\pm 15^\circ$ 就會露出禿頭空洞。Pass 3 特別生成一塊**獨立的陰影內層後髮補片（shadowed inner rear-hair insert）**，將該遮擋區連同頸部/下巴投射陰影完整補齊。

### 4.3 `SIFT + RANSAC` 預乘 float32 仿射對齊

即使有 Canvas Lock，生成式影像仍可能相對於原始 2K 原畫出現 1–3 像素平移或細微縮放飄移。`batch_split.py` 用確定性電腦視覺演算法徹底消除飄移：
1. **特徵提取：** 以 OpenCV `SIFT_create(nfeatures=6000)`（**SIFT**，尺度不變特徵轉換——偵測對縮放與旋轉不變的局部特徵點）提取原圖與各 Pass 的局部關鍵點。
2. **離群值過濾：** 透過 **Lowe 比率測試（`0.75`）**（比較最近鄰與次近鄰特徵描述子的距離比，藉此剔除模糊不確定的錯誤匹配）篩選匹配點，並以 **RANSAC**（隨機抽樣一致演算法——反覆隨機抽樣並排除異常值的強健估算器，重投影閾值 **`3.0` px**、要求 **`>= 10` 個內點**，即符合同一幾何變換的有效匹配點）透過 `estimateAffinePartial2D` 擬合 4 自由度相似變換矩陣。
3. **預乘 `float32` `INTER_CUBIC` 重採樣：** 為什麼在 `INTER_CUBIC` 雙三次插值前必須轉為 **預乘 Alpha（Premultiplied Alpha，`RGB * A`）`float32`**？若直接對未預乘的 RGBA 做插值，透明像素（`RGB=(0,0,0), A=0` 或綠幕殘留色）會與邊緣不透明像素混合，在每根髮絲外圍產生黑邊或色暈。先預乘再插值、最後解除預乘，才能保持髮絲邊緣銳利無雜邊。

### 4.4 品質閘門：`check_rear_hair.py` 與 `rigkit` 偽棋盤格攔截

任何資產寫入 `rig.json` 前，都必須通過兩道自動化檢查閘門：
- **後髮遮擋檢查閘門（`scripts/nb3-batch-split/check_rear_hair.py` → `inspect_rear_hair`）：** 計算 `head_base` 的包圍盒，驗證後髮與內層補片的 Alpha 遮罩是否完整覆蓋臉後遮擋區，提前攔截轉頭破洞。
- **Alpha 與偽棋盤格攔截閘門（`scripts/rigkit/index.mjs`）：**
  - `hasNativeAlpha()` 驗證 PNG 是否具備真實透明通道。
  - `detectFakeCheckerboard()` 專門攔截生成模型常見的作弊模式——把灰白棋盤格直接畫進不透明 RGB 像素裡冒充透明背景！
  - 若圖層使用綠幕背景，則由 `chromaKeyGreen()` 去背；不合規的 Pass 會被直接退回。
- **原子化打包（`createAtomicPackWriter`）：** 將全部 **47 個驗證通過的組件**（對應 `src/engine/partRole.ts` 定義的 55 種 `PartRole`）、`meshCols × meshRows` 網格規格、`clipBy` 遮罩綁定與 11 條物理鐘擺鏈原子寫入 **`rig.json`（`schema: 2`）**，避免寫入中斷產生損毀檔案。

<p class="mfig-source-note"><span class="mfig-source-label">REFERENCES &amp; CODE LINKS</span> <a href="https://github.com/Misakago/langcore-live2d-studio" target="_blank" rel="noopener noreferrer">Misakago/langcore-live2d-studio (Repository)</a> · <a href="https://github.com/Misakago/langcore-live2d-studio/blob/main/src/engine/webglRenderer.ts" target="_blank" rel="noopener noreferrer">src/engine/webglRenderer.ts</a> · <a href="https://github.com/Misakago/langcore-live2d-studio/blob/main/src/engine/bezierWarp.ts" target="_blank" rel="noopener noreferrer">src/engine/bezierWarp.ts</a> · <a href="https://github.com/Misakago/langcore-live2d-studio/blob/main/src/engine/head9Axis.ts" target="_blank" rel="noopener noreferrer">src/engine/head9Axis.ts</a> · <a href="https://github.com/Misakago/langcore-live2d-studio/blob/main/src/engine/body6Dof.ts" target="_blank" rel="noopener noreferrer">src/engine/body6Dof.ts</a> · <a href="https://github.com/Misakago/langcore-live2d-studio/blob/main/src/engine/gripBinding.ts" target="_blank" rel="noopener noreferrer">src/engine/gripBinding.ts</a> · <a href="https://github.com/Misakago/langcore-live2d-studio/blob/main/src/engine/physics.ts" target="_blank" rel="noopener noreferrer">src/engine/physics.ts</a> · <a href="https://github.com/Misakago/langcore-live2d-studio/blob/main/src/engine/partRole.ts" target="_blank" rel="noopener noreferrer">src/engine/partRole.ts</a> · <a href="https://github.com/Misakago/langcore-live2d-studio/blob/main/scripts/nb3-batch-split/batch_split.py" target="_blank" rel="noopener noreferrer">scripts/nb3-batch-split/batch_split.py</a> · <a href="https://github.com/Misakago/langcore-live2d-studio/blob/main/scripts/nb3-batch-split/check_rear_hair.py" target="_blank" rel="noopener noreferrer">scripts/nb3-batch-split/check_rear_hair.py</a> · <a href="https://github.com/Misakago/langcore-live2d-studio/blob/main/scripts/rigkit/index.mjs" target="_blank" rel="noopener noreferrer">scripts/rigkit/index.mjs</a></p>
