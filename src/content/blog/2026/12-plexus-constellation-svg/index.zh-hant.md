---
title: "Plexus 星座連線背景 vs 節點連結圖：拆解純 CSS + SVG 互動星座動畫"
description: "一次釐清裝飾性 Plexus（節點連線）／Constellation（星座連線）背景與資料驅動節點連結圖（Node-link Diagram）的差異，並以本站 Mono 編輯紙墨配色（#F0EFEB / #1C1C1A，tokens.css）逐行拆解零相依純 CSS + SVG 星座動畫的 pathLength、oklab 漸層、交錯延遲與無障礙動態設計。"
pubDate: 2026-12-23T08:30:00+01:00
category: "Design"
tags: ["SVG 動畫", "CSS 設計", "動態設計", "網頁設計", "無障礙設計", "色彩理論", "資料視覺化"]
keywords: ["Plexus 背景", "Constellation 星座連線", "Network Mesh 網路網格", "節點連結圖差異", "Node-link Diagram", "Network Graph 網路圖", "SVG pathLength 1", "stroke-dasharray 1.25", "stroke-dashoffset 動畫", "CSS 自訂屬性交錯延遲", "oklab 線性漸層", "prefers-reduced-motion SVG", "純 CSS hover 路徑亮起", "drop-shadow 光暈", "replaceWith cloneNode 重播", "animation-fill-mode backwards", "aria-hidden 裝飾性 SVG", "focus-visible 鍵盤焦點", "cubic-bezier 緩動曲線", "design tokens 設計權杖", "單色紙墨配色 Paper & Ink"]
author: "Alex Trinity"
featured: false
readTime: "9 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "編輯封面圖，呈現單色紙墨配色（#F0EFEB / #1C1C1A）Plexus 星座連線 SVG 網格、分層空心節點與 hover 高亮查詢路徑"
---

# Plexus 星座連線背景 vs 節點連結圖：拆解純 CSS + SVG 互動星座動畫

在許多科技產品首頁或 AI 網站的英雄區塊背後，你一定看過那種由細線與發光圓點交織而成的幾何網格。中文常統稱為「點線背景」，但在前端設計與資料視覺化領域，這類圖形其實分成兩種截然不同的用途與名稱：

- **純裝飾背景風格**（座標為美感編排，沒有真實資料意義）：**Plexus**（節點連線）、**Constellation**（星座連線）或 **Network Mesh**（網路網格）。
- **資料驅動視覺化**（每個圓點與連線代表真實實體與關聯）：**Node-link Diagram**（節點連結圖）或 **Network Graph**（網路圖）。

動手寫程式前先分清這兩者非常重要。裝飾性的 **Plexus** 適合用輕量的 **SVG**（Scalable Vector Graphics，可縮放向量圖形）搭配純 **CSS**（Cascading Style Sheets，階層式樣式表）實作，並對螢幕閱讀器隱藏；而真正的 **Network Graph** 則需要語意標籤、排版演算法與可操作性。

<p class="mfig-source-note"><span class="mfig-source-label">參考規範來源</span> <a href="https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Attribute/pathLength" target="_blank" rel="noopener noreferrer">pathLength - SVG | MDN</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Attribute/stroke-dasharray" target="_blank" rel="noopener noreferrer">stroke-dasharray - SVG | MDN</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/color_value/oklab" target="_blank" rel="noopener noreferrer">oklab() - CSS | MDN</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion" target="_blank" rel="noopener noreferrer">prefers-reduced-motion - CSS | MDN</a></p>

---

## 直接體驗即時星座動畫

將滑鼠移入（或輕觸）下方畫布，觀察高亮查詢路徑如何由左至右依序點亮。點擊按鈕即可重播開場逐筆畫線動畫，或切換淺色紙感（`#F0EFEB`）／深色墨黑（`#1C1C1A`）單色編輯 `oklab` 主題。

<section class="plx-lab" data-lang="zh-hant" aria-label="互動式 Plexus 星座連線 SVG 實驗室"><noscript>請開啟 JavaScript 以操作即時 SVG 星座連線動畫。</noscript></section>
<script src="/js/plexus-constellation-demo.js" defer></script>

---

## 1. 正規化 SVG 畫線動畫（`pathLength="1"`）

一般來說，要讓 SVG 線條做出「一筆一筆畫出來」的效果，常得用 JavaScript 呼叫 `getTotalLength()` 去量每條線與每個圓的像素周長；圖形只要一多，維護成本立刻飆升。

這份範例直接在每個 `<line>` 與 `<circle>` 寫上 `pathLength="1"`，把所有幾何圖形的長度**正規化（Normalize）**為虛擬長度 `1`，完全不用 JS 量長度：

```css
.kg-qe, .kg-qn {
  fill: none;
  stroke-dasharray: 1.25;
  stroke-dashoffset: 1.25;
}
.stage:hover :is(.kg-qe, .kg-qn) {
  stroke-dashoffset: 0;
}
```

### 為什麼用 `1.25` 而不是剛好的 `1`？

你可以把 `stroke-dasharray` 想成「把實線改成一段墨水加上一段空白」，而 `stroke-dashoffset` 則是把那段墨水往起點外面推開。理論上長度 `1` 就能把線完全藏起來，但實際在瀏覽器渲染時，**次像素四捨五入、反鋸齒與較粗的描邊寬度**（例如 `.kg-qn` 的 `stroke-width: 2.5`）可能會讓端點露出一粒微小殘影。多留 25% 的緩衝（`1.25`）就能確保平常絕對乾淨隱藏，移入時推回 `0` 又剛好完整亮起。

---

## 2. 純 CSS 交錯動畫編排（Custom Properties + `calc()`）

不需要 `requestAnimationFrame` 或計時器迴圈，這份動畫只靠 HTML 行內傳入三個數值型 **CSS 自訂屬性**（`--d` 延遲毫秒、`--t` 畫線時間、`--i` hover 步驟順序）：

```html
<!-- 底層網格連線：240ms + 29ms 啟動，花 240ms 畫完 -->
<line class="kg-e kg-e--fld" pathLength="1" style="--d:29;--t:240" x1="497.2" y1="104.2" x2="553.9" y2="125.7"/>
<!-- 主節點與外圈光環 (486, 100)：擴散起點 (--d:0) -->
<circle class="kg-n kg-halo" pathLength="1" style="--d:0" cx="486" cy="100" r="15"/>
<circle class="kg-n kg-n1 kg-n--acc" pathLength="1" style="--d:0" cx="486" cy="100" r="9"/>
```

CSS 再用 `calc()` 把無單位數字轉成毫秒：

```css
.kg { animation: kg-fade 400ms var(--ease) backwards; }
.kg-n { animation: kg-draw 360ms var(--ease) calc(120ms + var(--d) * 1ms) backwards; }
.kg-halo { animation-duration: 480ms; animation-delay: calc(300ms + var(--d) * 1ms); }
.kg-e { animation: kg-draw calc(var(--t) * 1ms) var(--ease) calc(240ms + var(--d) * 1ms) backwards; }
```

讓開場動感看起來像「能量擴散」而不是生硬出現的兩個關鍵：

1. **`animation-fill-mode: backwards`**：在線條還沒輪到出場（等待延遲期間）就先套用 `from` 關鍵影格（`stroke-dashoffset: 1.25`）。少了它，所有線條會在第 0 毫秒先閃出來再消失重畫。
2. **由主節點向外輻射的時序**：右側主節點 `(486, 100)` 的 `--d: 0`，光環在 `300ms` 展開，鄰近連線從 `--d: 29` 一路推向 `--d: 185`，最左側尾端在 `--d: 936` 收尾。

---

## 3. 三層 SVG 結構拆解

全部 47 個向量元件都放在同一個 `viewBox="80 5 500 200"`（`min-x min-y width height`，寬高比 `5:2`）內，並刻意拆成三個 `<g>` 圖層控制繪製順序：

- **第 1 層 — 主群集（`.kg-a`）**：包含 **7 條** `.kg-e--fld` 細連線與 **7 個** 圓形（`(486, 100)` 處由 `.kg-halo` 與 `.kg-n1.kg-n--acc` 雙圈疊合，外加 1 個 `.kg-n2` 與 4 個 `.kg-n3`）。
- **第 2 層 — 場域與骨幹網格（`.kg-f`）**：包含 **14 條** 連線（10 條 `1px` 的 `.kg-e--fld` 與 4 條 `1.25px` 的 `.kg-e--rel` 骨幹連線）以及 **12 個** 圓形（`(360, 64)` 處另一組光環＋主節點、1 個 `.kg-n1`、2 個 `.kg-n2` 與 7 個 `.kg-n3`）。兩層合計 **21 條底層連線**與 **19 個圓形**（分佈在 17 個獨立座標點）。
- **第 3 層 — 互動查詢覆蓋層（`.kg-q.kg-q--full`）**：包含 **3 條** `.kg-qe`（`--i:0..2`）與 **4 個** `.kg-qn`（`--i:0..3`），精準疊在底層之上，串連 `(218, 140) → (292, 104) → (360, 64) → (486, 100)` 這條高亮路徑。

<figure class="mfig">
  <img src="/images/plexus-constellation-svg/fig01-constellation-layers.zh-hant.svg" alt="單色編輯圖解，將 SVG 星座圖拆解為三層：.kg-a 主群集（7 邊 7 圓）、.kg-f 場域與骨幹網格（14 邊 12 圓）以及 .kg-q hover 查詢覆蓋層（3 邊 4 圓）" width="600" height="860" loading="lazy" />
  <figcaption>圖 1 — 星座動畫的三層 SVG 解構圖（<code>viewBox="80 5 500 200"</code>）。將靜態底層（<code>.kg-a</code> + <code>.kg-f</code>，共 21 條邊／19 個圓）與互動覆蓋層（<code>.kg-q</code>，3 條邊／4 個節點）分離，可以在不修改底層屬性或重繪網格的前提下，乾淨地亮起指定路徑。</figcaption>
</figure>

---

## 4. 感知色彩與主題變數（紙墨配色 `oklab` 漸層）

在本站淺色**紙感（Paper，`#F0EFEB`）**與深色**墨黑（Ink，`#1C1C1A`）**兩套主題之間，只需切換 `:root` 上的 `.dark` 類別即可完成所有顏色、透明度與光暈替換，所有色票皆直接對應 `src/styles/tokens.css` 的 Mono 編輯設計權杖：

```css
:root {
  --bg: linear-gradient(160deg in oklab, #F0EFEB 0%, #E8E7E1 100%);
  --edge: #C6C5BF; --rel: #8F8E88; --node: #4A4944; --accent: #1C1C1A;
  --halo: #B0AFA9; --path: #1C1C1A;
  --edge-o: 1; --rel-o: 1; --node-o: 1; --halo-o: 1;
  --glow: none; --ui: #65645E;
  --ease: cubic-bezier(.2,.8,.2,1);
  --ease-in: cubic-bezier(.4,0,1,1);
}
:root.dark {
  --bg: linear-gradient(120deg in oklab, #1C1C1A 0%, #262522 55%, #2E2D29 100%);
  --edge: #55554F; --rel: #8F8E88; --node: #C9C7BD; --accent: #F0EFEB;
  --halo: #B3B0A4; --path: #DCDAD2;
  --edge-o: 1; --rel-o: 1; --node-o: 1; --halo-o: 1;
  --glow: drop-shadow(0 0 5px rgba(240, 239, 235, 0.35)); --ui: #B3B0A4;
}
```

### 本站設計權杖（`src/styles/tokens.css`）與星座變數對照表

| 星座變數 | 淺色（Paper）本站權杖與色值 | 深色（Ink）本站權杖與色值 | 視覺角色 |
| :--- | :--- | :--- | :--- |
| `--bg` | `--mono-paper`（`#F0EFEB`）→ `--mono-bg-subtle`（`#E8E7E1`） | `--mono-dark-bg`（`#1C1C1A`）→ `--mono-dark-surface`（`#262522`）→ `--mono-dark-grid`（`#2E2D29`） | 畫布背景漸層 |
| `--edge` | `--mono-faint`（`#C6C5BF`） | `--mono-dark-faint`（`#55554F`） | 環境細連線（`.kg-e--fld`） |
| `--rel` | `--mono-muted`（`#8F8E88`） | `--mono-dark-l5`（`#8F8E88`） | 骨幹關聯線（`.kg-e--rel`） |
| `--node` | `--mono-l2`（`#4A4944`） | `--mono-dark-l3`（`#C9C7BD`） | 空心基礎節點（`.kg-n`） |
| `--accent` | `--mono-ink`（`#1C1C1A`） | `--mono-dark-ink`（`#F0EFEB`） | 主錨點與 hover 查詢圓環 |
| `--halo` | `--mono-l5`（`#B0AFA9`） | `--mono-dark-l4`（`#B3B0A4`） | 外圈光環與鍵盤焦點環 |
| `--path` | `--mono-ink`（`#1C1C1A`） | `--mono-dark-l2`（`#DCDAD2`） | 滑鼠移入高亮路徑線（`.kg-qe`） |
| `--ui` | `--mono-label`（`#65645E`，5.16:1 AA） | `--mono-dark-l4`（`#B3B0A4`） | 按鈕與標籤文字 |
| `--glow` | `none` | `drop-shadow(0 0 5px rgba(240, 239, 235, 0.35))` | 沿描邊輪廓的柔和微光 |

*註：為了讓上方嵌入的即時互動沙盒（`mfig.css`）在文章紙面上更清晰易讀，實際渲染將 `--edge` 微調為 `#8F8E88`（透明度 `0.42`）、`--rel` 微調為 `#6A6963`（透明度 `0.56`）。*

這裡有三個實用的細節：

- **為什麼單色／暖灰系仍建議指定 `in oklab`？** 傳統 **sRGB**（Standard Red Green Blue）漸層只做數值線性插值，即使是在暖灰階（`#F0EFEB → #E8E7E1` 與 `#1C1C1A → #262522 → #2E2D29`）之間，亮度變化也可能不夠均勻；**Oklab** 依照人眼感知亮度插值，能讓紙面與墨底漸層都更乾淨平滑、不易產生沉悶混濁的中段。
- **保留十六進位退路**：`background: #F0EFEB; background: var(--bg);` 讓不支援 `in oklab` 的舊版瀏覽器仍能顯示溫潤的紙感底色，不會退回刺眼純白。
- **淺紙無濾鏡、深墨微光 `drop-shadow`**：`box-shadow` 只會替 SVG 外框畫出矩形陰影，而 `filter: drop-shadow(0 0 5px rgba(240, 239, 235, 0.35))` 會沿著實際的線條與圓圈描邊柔和發光。淺色紙面設為 `--glow: none` 以維持印刷般的銳利俐落，深色墨底則以低透明紙白微光帶出層次。

---

## 5. 互動路徑高亮與兩行重播技巧

滑鼠移入 `.stage` 時，`:is()` 選擇器會一次啟動查詢層所有節點與連線：

```css
.stage:hover :is(.kg-qe, .kg-qn) { stroke-dashoffset: 0; }

/* 非對稱進出過場 */
.kg-qe, .kg-qn {
  transition: stroke-dashoffset 160ms var(--ease-in);
}
.stage:hover .kg-qn {
  transition: stroke-dashoffset 200ms var(--ease) calc(var(--i) * 170ms);
}
.stage:hover .kg-qe {
  transition: stroke-dashoffset 200ms var(--ease-in) calc(90ms + var(--i) * 170ms);
}
```

這組 CSS 刻意設計了**非對稱的進出節奏**：

- **移入時**：4 個節點（`--i: 0, 1, 2, 3`）每隔 `170ms` 依序亮起，連線則在起點節點後 `90ms` 跟上（`90ms + --i * 170ms`），視覺上會形成清晰的「由左向右傳導」方向感。
- **移開時**：回到基礎規則且沒有延遲，所有 7 個查詢元件在 `160ms ease-in` 內同步俐落收回，操作體感毫不拖泥帶水。

### 乾淨重播 CSS `@keyframes` 的兩行寫法

```js
document.getElementById('replay').onclick = function () {
  var s = document.querySelector('.kg');
  s.replaceWith(s.cloneNode(true));
};
```

在同一個事件迴圈內「拔掉再加回 class」通常不會重啟 CSS 動畫，因為瀏覽器會合併樣式計算。使用 `s.replaceWith(s.cloneNode(true))` 直接以深拷貝節點替換原 `<svg>`，等同建立全新的 **DOM**（Document Object Model，文件物件模型）子樹，保證動畫穩定從 `t = 0` 重頭播放，完全不需要 `void s.offsetWidth` 這類強制回流技巧。

---

## 6. 無障礙與動態安全設計

背景動畫最容易踩到的地雷，是忽略前庭覺敏感使用者或讓螢幕閱讀器唸出一堆無意義圖形。這份範例一次做好三項 **WCAG**（Web Content Accessibility Guidelines，網頁內容無障礙指南）防護：

- **主動尊重減弱動態（`@media (prefers-reduced-motion: no-preference)`）**：與其預設全部會動再補寫關閉規則，這裡直接把所有開場 `@keyframes` 與滑鼠 `transition` 包進 `no-preference` 條件裡。開啟系統「減少動態效果」的使用者，會直接看到清晰靜止的星座圖。
- **螢幕閱讀器靜音（`aria-hidden="true" focusable="false"`）**：加上 `aria-hidden="true"` 讓輔助科技跳過這 47 個純裝飾線條與圓圈，`focusable="false"` 則避免舊瀏覽器把它變成多餘的 Tab 鍵停靠點。
- **明確的鍵盤焦點與 WCAG 對比（`:focus-visible`）**：按鈕套用 `outline: 3px solid var(--halo); outline-offset: 2px;`，讓鍵盤使用者獲得醒目的暖灰焦點環（淺色紙面 `#B0AFA9`、深色墨底 `#B3B0A4`），同時不影響滑鼠點擊外觀；標籤文字色 `--mono-label`（`#65645E`）在 `#F0EFEB` 紙底上也具備 **5.16:1** 的 WCAG AA 對比度。

---

## 7. 裝飾性 Plexus vs 資料驅動 Node-Link Diagram

雖然兩者在視覺上都由「點與線」構成，選錯技術工具會讓效能或可讀性大打折扣。動工前可以先對照這張比較圖與表格：

<figure class="mfig">
  <img src="/images/plexus-constellation-svg/fig02-plexus-vs-network-graph.zh-hant.svg" alt="單色編輯比較圖，左側為裝飾性 Plexus Constellation 星座連線背景，右側為資料驅動的 Node-link Diagram Network Graph 節點連結圖，比較座標來源、語意、渲染技術與無障礙處理" width="600" height="760" loading="lazy" />
  <figcaption>圖 2 — 裝飾性 <strong>Plexus / Constellation</strong> 網格（固定美感座標、<code>aria-hidden="true"</code>）與資料驅動 <strong>Node-link Diagram / Network Graph</strong>（依真實資料計算排版、具互動標籤與替代文字）的架構差異。</figcaption>
</figure>

| 比較項目 | Plexus / Constellation / Network Mesh | Node-Link Diagram / Network Graph |
| :--- | :--- | :--- |
| **核心目的** | 營造氛圍、強化視覺層次與科技感 | 呈現真實實體之間的關聯、路徑或分群 |
| **座標來源** | 手動編排或固定種子隨機分佈 | 力導向（Force-directed）、階層式或放射狀演算法 |
| **資料語意** | 無（線條長短與連接不代表真實數據） | 有（權重、方向、度數、類別） |
| **無障礙處理** | 對螢幕閱讀器隱藏（`aria-hidden="true"`） | 需提供 `role="img"`、`<title>`、鍵盤操作或資料表備案 |
| **常見元件數量** | 少量（約 `20–100` 個 SVG 圖元） | 中至大量（`100–50,000+` 個節點與邊） |
| **建議技術棧** | 行內 **SVG + 純 CSS**（或輕量 Canvas） | **D3.js**、**ECharts**、**Cytoscape.js**、**Canvas** 或 **WebGL** |

---

## 8. 專有名詞與縮寫速查表

| 名詞／縮寫 | 白話說明 |
| :--- | :--- |
| **Plexus / Constellation / Network Mesh** | 以點與細線交織而成的裝飾性網格背景，分別譯作「節點連線」、「星座連線」、「網路網格」。 |
| **Node-link Diagram / Network Graph** | 資料視覺化中的「節點連結圖／網路圖」，圓點代表實體、連線代表真實關係。 |
| **SVG** | *Scalable Vector Graphics*（可縮放向量圖形），以 XML 描述幾何圖形，在任何解析度下都銳利無鋸齒。 |
| **CSS** | *Cascading Style Sheets*（階層式樣式表），負責版面、色彩、過場與關鍵影格動畫。 |
| **HTML** | *HyperText Markup Language*（超文字標記語言），負責建構網頁文件與行內 `<svg>` 結構。 |
| **DOM** | *Document Object Model*（文件物件模型），瀏覽器在記憶體中建立的 HTML／SVG 節點樹。 |
| **viewBox** | SVG 屬性（`min-x min-y width height`），用來定義內部座標視窗，讓向量圖形能等比例縮放到任意尺寸。 |
| **pathLength** | SVG 屬性，可將圖形路徑長度正規化為指定數值（本例為 `1`），讓所有線條共用同一套 CSS 動畫公式。 |
| **stroke-dasharray** | SVG／CSS 屬性，用來設定描邊「實線段與空白段」的循環長度。 |
| **stroke-dashoffset** | 虛線樣式沿路徑偏移的距離；從 `1.25` 過場到 `0` 就能模擬一筆畫出的效果。 |
| **oklab** | CSS 支援的感知均勻色彩空間（`in oklab`），即使在單色暖灰漸層中也能保持亮度均勻過渡，不易產生沉悶混濁的中段。 |
| **sRGB** | *Standard Red Green Blue*，網頁傳統預設色彩空間，跨色相或亮度漸層的視覺過渡較不均勻。 |
| **Design Tokens（設計權杖）** | 集中管理的語意化視覺變數（例如 `tokens.css` 中的 `--mono-paper`、`--mono-ink`、`--mono-label`），讓顏色、字體與間距在全站保持一致。 |
| **Hex / 十六進位色碼** | 以十六進位（`00`–`FF`）表示紅、綠、藍強度的 CSS 顏色寫法，例如紙白 `#F0EFEB` 與墨黑 `#1C1C1A`。 |
| **`rgba()`** | 同時指定紅、綠、藍與 **Alpha** 透明度（`0` 透明至 `1` 不透明）的 CSS 顏色函式，例如 `rgba(240, 239, 235, 0.35)`。 |
| **cubic-bezier** | 用四個控制點定義加速度曲線的 CSS 緩動函式，讓動畫起收更自然。 |
| **`:is()`** | CSS 偽類選擇器，可精簡合併多組選擇器（例如 `:is(.kg-qe, .kg-qn)`）。 |
| **prefers-reduced-motion** | CSS 媒體查詢，用來偵測使用者是否在作業系統開啟「減少動態效果」。 |
| **ARIA（`aria-hidden`）** | *Accessible Rich Internet Applications*（無障礙輔助屬性）；設為 `aria-hidden="true"` 可讓螢幕閱讀器忽略純裝飾圖形。 |
| **WCAG** | *Web Content Accessibility Guidelines*（網頁內容無障礙指南），國際通用的無障礙設計標準。 |
| **GPU／Compositor** | 圖形合成管線；動畫 `opacity` 與 `transform` 最省效能，而大面積 SVG 的 `filter: drop-shadow` 則應適度控制。 |
| **IIFE** | *Immediately Invoked Function Expression*（立即執行函式表達式），常用來隔離互動腳本變數，避免污染全域環境。 |

---

## 9. 最小 3 節點新手版（免 JS，剛學 CSS 也能秒懂）

第 10 節的完整版有 47 個圖元，剛接觸 CSS 的朋友第一眼容易覺得複雜。先把下面這段 **約 28 行、零 JavaScript** 的 `mini.html` 存檔用瀏覽器打開——它只用 **3 個空心圓 + 2 條連線**，就能跑出完全相同的手繪動畫核心原理：

```html
<!doctype html>
<html lang="zh-Hant">
<meta charset="utf-8">
<style>
  svg { width: 320px; background: #F0EFEB; border-radius: 12px; }
  line, circle { fill: none; stroke: #4A4944; stroke-width: 2; }

  /* 1. 把線整條藏在空白段裡，再用動畫慢慢拉出來 */
  .draw {
    stroke-dasharray: 1;   /* 配合 pathLength="1"：實線長 1、空白長 1 */
    stroke-dashoffset: 1;  /* 偏移 1，一開始剛好完全看不見 */
    animation: show 0.6s ease forwards;
    animation-delay: var(--d, 0s); /* 每個元素各自晚幾秒出場 */
  }
  @keyframes show { to { stroke-dashoffset: 0; } } /* 推回 0 = 畫完 */

  /* 2. 滑鼠移上去，整組加深成墨黑 (#1C1C1A) 並加粗 */
  svg:hover .draw { stroke: #1C1C1A; stroke-width: 3; transition: 0.25s; }
</style>

<svg viewBox="0 0 240 100">
  <!-- 3 個空心節點 -->
  <circle class="draw" pathLength="1" style="--d:0s"   cx="40"  cy="50" r="8" />
  <circle class="draw" pathLength="1" style="--d:0.3s" cx="120" cy="25" r="10" />
  <circle class="draw" pathLength="1" style="--d:0.6s" cx="200" cy="60" r="7" />

  <!-- 2 條連線（端點已退開圓半徑，不穿過圓心） -->
  <line class="draw" pathLength="1" style="--d:0.15s" x1="48"  y1="47" x2="110" y2="28" />
  <line class="draw" pathLength="1" style="--d:0.45s" x1="129" y1="29" x2="193" y2="57" />
</svg>
```

### 拆解 4 個 CSS 新手必懂小觀念

1. **`pathLength="1"` — 把每條線都當成剛好 1 公尺長。** 不用自己算圓周長或斜線距離，只要加上 `pathLength="1"`，所有圓形和直線就能共用同一組 CSS 動畫數字：

   ```css
   /* 沒有 pathLength="1" 時，長線可能畫不完；加上後，1 永遠代表整條 100% */
   .draw { stroke-dasharray: 1; stroke-dashoffset: 1; }
   ```

2. **`stroke-dasharray` + `stroke-dashoffset` — 在虛線上滑動遮罩。** 想像一條長度 `1` 的實線後面接著長度 `1` 的空白，我們先把整條往旁邊移開，讓畫面只剩下空白段，再用動畫拉回來：

   ```css
   stroke-dashoffset: 1;   /* 100% 隱藏（停在空白段） */
   stroke-dashoffset: 0.5; /* 只畫一半（改進 @keyframes 試試看！） */
   stroke-dashoffset: 0;   /* 100% 畫完（實線完全現身） */
   ```

3. **`--d` CSS 自訂變數 — 幫每個元素發一張入場號碼牌。** 所有圓點和線條共用同一段 `.draw` 動畫，只要各自填上不同的 `--d`，就能排隊依序出場：

   ```html
   <!-- 把 0.3s 改成 1s，中間那顆圓點就會多等 1 秒才出現 -->
   <circle class="draw" pathLength="1" style="--d:1s" cx="120" cy="25" r="10" />
   ```

4. **`svg:hover .draw` — 滑鼠摸到外框，裡面的線條一起變色。** 你不必辛苦瞄準只有 2px 細的線，只要游標進入整張 `<svg>` 範圍，底下的 `.draw` 元素都會同步變色加粗：

   ```css
   /* 把 #1C1C1A 改成 #65645E（標籤灰）或 #8F8E88、3 改成 4，立刻看到互動回饋 */
   svg:hover .draw { stroke: #65645E; stroke-width: 4; transition: 0.25s; }
   ```

### 想自己玩？先改這 3 個數字就夠

| 想改的效果 | 對應位置 | 試試看這樣改 |
| :--- | :--- | :--- |
| **換顏色** | `#4A4944`（`--mono-l2` 描邊）與 `#1C1C1A`（hover 墨黑） | 把 `#F0EFEB` / `#4A4944` 對調為 `#1C1C1A` / `#C9C7BD` 即可切換深色墨底，或改成 `#2563eb` 科技藍 |
| **改速度與順序** | `0.6s`（畫線時間）與 `--d`（延遲） | `0.6s` → `0.25s` 更俐落，或把 `--d` 間隔拉寬到 `0.5s` |
| **改粗細與大小** | `stroke-width: 2` 與圓半徑 `r` | 把 `stroke-width` 調成 `3`，或將 `r="10"` 放大成 `r="14"` |

> **上線小提醒：** 看懂這個新手版之後，正式用於網站背景時，記得像第 10 節一樣把動畫包進 `@media (prefers-reduced-motion: no-preference)`，並在 `<svg>` 補上 `aria-hidden="true" focusable="false"` 照顧無障礙體驗。

---

## 10. 完整單檔 HTML / CSS / SVG / JS 程式碼

以下程式碼完全自包含，零外部相依。直接複製存成 `constellation.html`，用瀏覽器打開即可看到相同效果：

```html
<!DOCTYPE html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>星座圖</title>
<style>
/* 顏色：對應本站 src/styles/tokens.css 的 Mono 紙墨設計權杖 */
:root {
  --bg: linear-gradient(160deg in oklab, #F0EFEB 0%, #E8E7E1 100%);
  --edge: #C6C5BF; --rel: #8F8E88; --node: #4A4944; --accent: #1C1C1A; --halo: #B0AFA9; --path: #1C1C1A;
  --edge-o: 1; --rel-o: 1; --node-o: 1; --halo-o: 1; --glow: none; --ui: #65645E;
  --ease: cubic-bezier(.2,.8,.2,1); --ease-in: cubic-bezier(.4,0,1,1);
}
:root.dark {
  --bg: linear-gradient(120deg in oklab, #1C1C1A 0%, #262522 55%, #2E2D29 100%);
  --edge: #55554F; --rel: #8F8E88; --node: #C9C7BD; --accent: #F0EFEB; --halo: #B3B0A4; --path: #DCDAD2;
  --edge-o: 1; --rel-o: 1; --node-o: 1; --halo-o: 1; --glow: drop-shadow(0 0 5px rgba(240, 239, 235, 0.35)); --ui: #B3B0A4;
}
html, body { height: 100%; margin: 0; }
body { display: grid; place-items: center; overflow: hidden; background: #F0EFEB; background: var(--bg); }
.stage { width: min(92vw, 210vh); }
.kg { display: block; width: 100%; height: auto; overflow: visible; filter: var(--glow); }

/* 連線與空心節點 */
.kg-e { fill: none; stroke: var(--edge); stroke-opacity: var(--edge-o); stroke-width: 1; }
.kg-e--rel { stroke: var(--rel); stroke-width: 1.25; opacity: var(--rel-o); }
.kg-n { fill: none; stroke: var(--node); stroke-opacity: var(--node-o); stroke-width: 1.5; }
.kg-n1 { stroke-width: 2; }
.kg-n2 { stroke-width: 1.75; }
.kg-n--acc { stroke: var(--accent); stroke-opacity: 1; }
.kg-halo { stroke: var(--halo); stroke-opacity: var(--halo-o); stroke-width: 1; }

/* 滑鼠移入時亮起的路徑，平常以虛線空白隱藏 */
.kg-qe, .kg-qn { fill: none; stroke-dasharray: 1.25; stroke-dashoffset: 1.25; }
.kg-qe { stroke: var(--path); stroke-width: 2; }
.kg-qn { stroke: var(--accent); stroke-width: 2.5; }
.stage:hover :is(.kg-qe, .kg-qn) { stroke-dashoffset: 0; }

@media (prefers-reduced-motion: no-preference) {
  /* 開場：由主節點往外逐筆畫出。--d 是延遲、--t 是畫線時間（毫秒） */
  .kg { animation: kg-fade 400ms var(--ease) backwards; }
  .kg-n { animation: kg-draw 360ms var(--ease) calc(120ms + var(--d) * 1ms) backwards; }
  .kg-halo { animation-duration: 480ms; animation-delay: calc(300ms + var(--d) * 1ms); }
  .kg-e { animation: kg-draw calc(var(--t) * 1ms) var(--ease) calc(240ms + var(--d) * 1ms) backwards; }
  /* 滑鼠移入：節點、連線依序亮起，每步 170 毫秒 */
  .kg-qe, .kg-qn { transition: stroke-dashoffset 160ms var(--ease-in); }
  .stage:hover .kg-qn { transition: stroke-dashoffset 200ms var(--ease) calc(var(--i) * 170ms); }
  .stage:hover .kg-qe { transition: stroke-dashoffset 200ms var(--ease-in) calc(90ms + var(--i) * 170ms); }
}
@keyframes kg-draw { from { stroke-dasharray: 1.25; stroke-dashoffset: 1.25; } to { stroke-dasharray: 1.25; stroke-dashoffset: 0; } }
@keyframes kg-fade { from { opacity: 0; } }

.bar { position: fixed; right: 20px; bottom: 20px; display: flex; gap: 8px; }
.bar button { font: 14px/1 "Noto Sans TC", "Microsoft JhengHei", sans-serif; padding: 10px 14px; border: 1px solid var(--ui); border-radius: 8px; background: transparent; color: var(--ui); cursor: pointer; }
.bar button:focus-visible { outline: 3px solid var(--halo); outline-offset: 2px; }
</style>
</head>
<body>
<div class="stage">
<svg class="kg" viewBox="80 5 500 200" aria-hidden="true" focusable="false">
<g class="kg-a">
<line class="kg-e kg-e--fld" pathLength="1" style="--d:174;--t:240" x1="549.1" y1="64.4" x2="558.9" y2="121.6"/>
<line class="kg-e kg-e--fld" pathLength="1" style="--d:173;--t:240" x1="515.2" y1="33.9" x2="542.8" y2="54.1"/>
<line class="kg-e kg-e--fld" pathLength="1" style="--d:29;--t:240" x1="497.2" y1="104.2" x2="553.9" y2="125.7"/>
<line class="kg-e kg-e--fld" pathLength="1" style="--d:29;--t:240" x1="495.9" y1="93.3" x2="542.6" y2="61.6"/>
<line class="kg-e kg-e--fld" pathLength="1" style="--d:29;--t:240" x1="491.2" y1="110.8" x2="516.1" y2="161.9"/>
<line class="kg-e kg-e--fld" pathLength="1" style="--d:29;--t:240" x1="489.9" y1="88.6" x2="507.9" y2="36.1"/>
<line class="kg-e kg-e--fld" pathLength="1" style="--d:29;--t:240" x1="477" y1="92" x2="436.9" y2="56.3"/>
<circle class="kg-n kg-n3" pathLength="1" style="--d:190" cx="560" cy="128" r="3.5"/>
<circle class="kg-n kg-n3" pathLength="1" style="--d:180" cx="548" cy="58" r="3.5"/>
<circle class="kg-n kg-n2" pathLength="1" style="--d:187" cx="520" cy="170" r="6"/>
<circle class="kg-n kg-n3" pathLength="1" style="--d:178" cx="510" cy="30" r="3.5"/>
<circle class="kg-n kg-halo" pathLength="1" style="--d:0" cx="486" cy="100" r="15"/>
<circle class="kg-n kg-n1 kg-n--acc" pathLength="1" style="--d:0" cx="486" cy="100" r="9"/>
<circle class="kg-n kg-n3" pathLength="1" style="--d:173" cx="432" cy="52" r="3.5"/>
</g>
<g class="kg-f">
<line class="kg-e kg-e--fld" pathLength="1" style="--d:185;--t:240" x1="511.4" y1="172.8" x2="458.2" y2="190"/>
<line class="kg-e kg-e--rel" pathLength="1" style="--d:29;--t:240" x1="475.8" y1="106.3" x2="402.2" y2="151.7"/>
<line class="kg-e kg-e--rel" pathLength="1" style="--d:29;--t:257" x1="474.5" y1="96.7" x2="371.5" y2="67.3"/>
<line class="kg-e kg-e--fld" pathLength="1" style="--d:233;--t:240" x1="446.3" y1="188.8" x2="402.4" y2="163.9"/>
<line class="kg-e kg-e--fld" pathLength="1" style="--d:298;--t:240" x1="388.3" y1="23.3" x2="366.9" y2="54.1"/>
<line class="kg-e kg-e--fld" pathLength="1" style="--d:294;--t:240" x1="381.1" y1="162.9" x2="335.9" y2="183.3"/>
<line class="kg-e kg-e--fld" pathLength="1" style="--d:341;--t:240" x1="351.1" y1="55.9" x2="322.8" y2="30.4"/>
<line class="kg-e kg-e--fld" pathLength="1" style="--d:335;--t:240" x1="349.7" y1="70.1" x2="299.8" y2="99.4"/>
<line class="kg-e kg-e--rel" pathLength="1" style="--d:288;--t:369" x1="380.1" y1="156.8" x2="227" y2="140.9"/>
<line class="kg-e kg-e--rel" pathLength="1" style="--d:485;--t:240" x1="283.9" y1="107.9" x2="226.1" y2="136.1"/>
<line class="kg-e kg-e--fld" pathLength="1" style="--d:659;--t:240" x1="213.2" y1="132.4" x2="179.5" y2="79.5"/>
<line class="kg-e kg-e--fld" pathLength="1" style="--d:671;--t:240" x1="209.7" y1="143.5" x2="148" y2="169.5"/>
<line class="kg-e kg-e--fld" pathLength="1" style="--d:760;--t:240" x1="170.1" y1="76.8" x2="101.9" y2="109.2"/>
<line class="kg-e kg-e--fld" pathLength="1" style="--d:850;--t:240" x1="138" y1="166.8" x2="100" y2="117.2"/>
<circle class="kg-n kg-n3" pathLength="1" style="--d:235" cx="452" cy="192" r="3.5"/>
<circle class="kg-n kg-n3" pathLength="1" style="--d:299" cx="392" cy="18" r="3.5"/>
<circle class="kg-n kg-n1" pathLength="1" style="--d:265" cx="392" cy="158" r="9"/>
<circle class="kg-n kg-halo" pathLength="1" style="--d:315" cx="360" cy="64" r="15"/>
<circle class="kg-n kg-n1 kg-n--acc" pathLength="1" style="--d:315" cx="360" cy="64" r="9"/>
<circle class="kg-n kg-n3" pathLength="1" style="--d:428" cx="330" cy="186" r="3.5"/>
<circle class="kg-n kg-n3" pathLength="1" style="--d:441" cx="318" cy="26" r="3.5"/>
<circle class="kg-n kg-n2" pathLength="1" style="--d:466" cx="292" cy="104" r="6"/>
<circle class="kg-n kg-n2" pathLength="1" style="--d:650" cx="218" cy="140" r="6"/>
<circle class="kg-n kg-n3" pathLength="1" style="--d:747" cx="176" cy="74" r="3.5"/>
<circle class="kg-n kg-n3" pathLength="1" style="--d:843" cx="142" cy="172" r="3.5"/>
<circle class="kg-n kg-n3" pathLength="1" style="--d:936" cx="96" cy="112" r="3.5"/>
</g>
<g class="kg-q kg-q--full">
<line class="kg-qe" pathLength="1" style="--i:0" x1="226.1" y1="136.1" x2="283.9" y2="107.9"/>
<line class="kg-qe" pathLength="1" style="--i:1" x1="299.8" y1="99.4" x2="349.7" y2="70.1"/>
<line class="kg-qe" pathLength="1" style="--i:2" x1="371.5" y1="67.3" x2="474.5" y2="96.7"/>
<circle class="kg-qn" pathLength="1" style="--i:0" cx="218" cy="140" r="6"/>
<circle class="kg-qn" pathLength="1" style="--i:1" cx="292" cy="104" r="6"/>
<circle class="kg-qn" pathLength="1" style="--i:2" cx="360" cy="64" r="9"/>
<circle class="kg-qn" pathLength="1" style="--i:3" cx="486" cy="100" r="9"/>
</g>
</svg>
</div>
<div class="bar">
  <button type="button" id="replay">重播</button>
  <button type="button" id="tone">深色</button>
</div>
<script>
  document.getElementById('replay').onclick = function () { var s = document.querySelector('.kg'); s.replaceWith(s.cloneNode(true)); };
  document.getElementById('tone').onclick = function () { this.textContent = document.documentElement.classList.toggle('dark') ? '淺色' : '深色'; };
</script>
</body>
</html>
```

<p class="mfig-source-note"><span class="mfig-source-label">參考規範與技術文件</span> <a href="https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Attribute/pathLength" target="_blank" rel="noopener noreferrer">pathLength - SVG | MDN</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Attribute/stroke-dasharray" target="_blank" rel="noopener noreferrer">stroke-dasharray - SVG | MDN</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Attribute/stroke-dashoffset" target="_blank" rel="noopener noreferrer">stroke-dashoffset - SVG | MDN</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Cascading_variables/Using_CSS_custom_properties" target="_blank" rel="noopener noreferrer">Using CSS custom properties - CSS | MDN</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/animation-fill-mode" target="_blank" rel="noopener noreferrer">animation-fill-mode - CSS | MDN</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/color_value/oklab" target="_blank" rel="noopener noreferrer">oklab() - CSS | MDN</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/filter-function/drop-shadow" target="_blank" rel="noopener noreferrer">drop-shadow() - CSS | MDN</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/easing-function/cubic-bezier" target="_blank" rel="noopener noreferrer">cubic-bezier() - CSS | MDN</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Selectors/:is" target="_blank" rel="noopener noreferrer">:is() - CSS | MDN</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Selectors/:focus-visible" target="_blank" rel="noopener noreferrer">:focus-visible - CSS | MDN</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion" target="_blank" rel="noopener noreferrer">prefers-reduced-motion - CSS | MDN</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-hidden" target="_blank" rel="noopener noreferrer">aria-hidden - ARIA | MDN</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/API/Element/replaceWith" target="_blank" rel="noopener noreferrer">Element: replaceWith() method - Web APIs | MDN</a> · <a href="https://www.w3.org/TR/WCAG22/" target="_blank" rel="noopener noreferrer">Web Content Accessibility Guidelines (WCAG) 2.2 - W3C</a></p>
