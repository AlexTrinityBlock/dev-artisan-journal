---
title: "在網頁上加入可以拖曳的會動角色"
description: "從精靈圖（Sprite）概念講起，一步一步拆解如何用單張立繪、manifest.json、兩層 position: fixed 與 Pointer Events，在網頁上做出不擋操作、會呼吸又能拖曳甩動的角色。"
pubDate: 2026-11-28
updatedDate: 2026-11-29
category: "Web"
tags: ["精靈圖", "動畫", "CSS", "Pointer Events", "requestAnimationFrame", "無障礙", "Web"]
featured: false
author: "Alex.Hsiao"
readTime: "15 分鐘"
cardImage: "./cover.webp"
cardImageAlt: "Apsor Archive 浮動館員 Vellum 的待機、思考、打招呼三個姿勢與動態波形示意圖"
---

# 在網頁上加入可以拖曳的會動角色

如果你想在自己的網站、部落格或聊天介面旁邊放一個「會呼吸、換動作、還能用滑鼠或手指抓起來拖曳甩動」的角色，腦中第一個浮現的念頭可能是：是不是得學 Live2D、綁骨架、切圖層，或是載入肥大的遊戲引擎？

其實不用。在 [Apsor Archive](https://github.com/AlexTrinityBlock/apsor-archive) 裡，我們替聊天室做了一位浮動館員 **Vellum**——一位無面容、霧面陶瓷質感的女性人形自動人偶。她**完全不做身體部件切圖**（原本評估過的 SAM 切圖方案直接作廢），整套前端只吃單張去背立繪，加上一份 `manifest.json`、兩層 `position: fixed`、兩條正弦波與 50 行彈簧物理，沒有任何動畫函式庫，卻能讓看過的人都覺得她是「活的」。

<p class="mfig-source-note"><strong>原文與原始碼連結：</strong>本文所有架構與程式皆出自開源專案 <a href="https://github.com/AlexTrinityBlock/apsor-archive">Apsor Archive（GitHub）</a>，可直接對照角色動作設定檔 <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/frontend/public/companions/vellum/manifest.json">vellum/manifest.json</a>、浮動層樣式 <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/frontend/src/app/companion/companion.css">companion.css</a> 與完整前端實作目錄 <a href="https://github.com/AlexTrinityBlock/apsor-archive/tree/main/frontend/src/app/companion">frontend/src/app/companion/</a>。</p>

在開始寫程式之前，先直接動手玩玩看下面的即時互動舞台。試著把 Vellum 往左右拖曳、快速甩一下再放手（或點她之後按鍵盤的 `←` `→` 方向鍵），接著把右邊的 `FRAMES`、`BREATH`、`SPRING` 三個圖層一個一個關掉，親眼看看每一層各自負責什麼效果：

<section class="lv-demo" data-lv-demo data-base="/images/limited-animation-spring/" data-pose-names="待機|思考|打招呼" data-motion="full" data-running="false" aria-labelledby="lv-demo-label">
  <div class="lv-demo-head">
    <span class="card-tag" id="lv-demo-label">LIVE DEMO // 00 · 一張立繪，三層動態</span>
    <span class="lv-demo-hint">拖曳 · 甩動 · ← → 方向鍵</span>
  </div>
  <div class="lv-demo-grid">
    <div class="lv-stage" data-lv-stage tabindex="0" role="group" aria-roledescription="可拖曳的角色" aria-label="Vellum，一個站立的角色。往旁邊拖曳或甩動她，或按左右方向鍵，讓她擺動。" data-pose="idle">
      <div class="lv-floor" aria-hidden="true"></div>
      <div class="lv-shadow" aria-hidden="true"></div>
      <div class="lv-figure" data-lv-figure>
        <div class="lv-body" data-lv-body></div>
        <div class="lv-fx" data-lv-fx aria-hidden="true"></div>
        <span class="lv-pivot" aria-hidden="true"></span>
      </div>
      <span class="lv-stage-tag" aria-hidden="true"><b>●</b> 支點 · TRANSFORM-ORIGIN 50% 100%</span>
    </div>
    <div class="lv-panel">
      <dl class="lv-readouts" aria-label="即時數值">
        <div class="lv-readout"><dt>擺動 SWAY</dt><dd data-lv-out="sway">+0.00°</dd></div>
        <div class="lv-readout"><dt>起伏 BOB</dt><dd data-lv-out="bob">+0.00 px</dd></div>
        <div class="lv-readout"><dt>彈簧目標</dt><dd data-lv-out="target">+0.00°</dd></div>
        <div class="lv-readout"><dt>拖曳速度</dt><dd><span data-lv-out="vx">+0.00</span><small>PX/MS</small></dd></div>
        <div class="lv-readout"><dt>影格</dt><dd data-lv-out="frame">1 / 3</dd></div>
        <div class="lv-readout"><dt>循環</dt><dd>1→2→3→2</dd></div>
      </dl>
      <div class="lv-trace-wrap">
        <canvas class="lv-trace" data-lv-trace aria-hidden="true"></canvas>
        <div class="lv-trace-legend"><span><i class="lv-key"></i>擺動（彈簧輸出）</span><span><i class="lv-key lv-key--target"></i>目標</span><span>最近 4 秒</span></div>
      </div>
      <div class="lv-controls">
        <button class="mono-btn-chamfer" type="button" data-lv-pose aria-label="切換姿勢"><span class="chamfer-inner"><span class="btn-tag">姿勢 //</span><span class="btn-label" data-lv-pose-label aria-live="polite">待機</span></span></button>
        <div class="lv-layers" role="group" aria-label="動畫圖層">
          <span class="lv-layers-label">圖層</span>
          <button class="lv-chip" type="button" data-lv-layer="frames" aria-pressed="true">FRAMES</button>
          <button class="lv-chip" type="button" data-lv-layer="breath" aria-pressed="true">BREATH</button>
          <button class="lv-chip" type="button" data-lv-layer="spring" aria-pressed="true">SPRING</button>
        </div>
      </div>
      <p class="lv-reduced" data-lv-reduced hidden>你的系統要求減少動態效果，所以角色保持靜止。<button type="button" data-lv-play-anyway aria-pressed="false">仍然播放動畫</button></p>
    </div>
  </div>
  <div class="lv-demo-foot">角色：VELLUM，出自 <a href="https://github.com/AlexTrinityBlock/apsor-archive">APSOR ARCHIVE</a> · 插畫為本專案生成 · 7 張 AVIF 影格，119 KB · 不用函式庫</div>
</section>

<script src="/js/limited-animation-demo.js" defer></script>

<p class="mfig-bridge">試過之後你會發現：關掉 <code>SPRING</code>，角色放手時會死硬地彈回原位；關掉 <code>BREATH</code>，她瞬間變回一張立牌照片；關掉 <code>FRAMES</code>，她依然像活著，只是少了微風吹過衣角的細微質感。這正是這套做法最迷人的地方——我們把工作拆成 7 個簡單步驟，從零開始一步一步做出來。</p>

## 步驟 1：從「精靈圖」（Sprite）說起

如果你以前沒做過 2D 動畫或遊戲，先認識一個最基本、也最實用的名詞：**精靈圖（[Sprite](https://en.wikipedia.org/wiki/Sprite_(computer_graphics))）**。

想像小時候在課本角落畫的**翻頁書（Flipbook）**：每一頁都是一張靜止的小人圖，差別只有手抬高一點、腳往前跨一點；當你用大拇指快速翻過去，靜止的畫就動了起來。在電腦圖形與 2D 遊戲的世界裡，這種被獨立繪製、疊在背景之上的 2D 角色圖像，就叫做 **Sprite（精靈圖）**。

早期的紅白機或像素遊戲（像是瑪利歐跑步、洛克人跳躍），常會把一個動作的每一格並排拼在同一張大圖裡，叫做 **Sprite Sheet（精靈表）**，程式再靠裁切座標輪流顯示每一格。但到了現代網頁上（有 HTTP/2、瀏覽器快取與輕量的 AVIF/WebP 格式），我們甚至不需要手動算裁切座標——**直接把每一格存成獨立的小圖檔**（例如 `vellum-idle.avif`、`vellum-idle-2.avif`、`vellum-idle-3.avif`）反而更乾淨：每一張大約只有 16 KB，需要的姿勢才下載，想換其中一格也不用重新拼整張大圖。

### 為什麼用「有限動畫」，而且直接把 SAM 切圖作廢？

迪士尼經典長片那種「完全動畫（Full Animation）」每秒得重畫 12 到 24 張全身圖，成本極高。1963 年日本電視動畫《原子小金剛》為了趕上每週播出，發展出至今仍在使用的**[有限動畫（Limited Animation）](https://en.wikipedia.org/wiki/Limited_animation)**思維：**主體姿勢能不動就不動，只讓極少數細節微微變化，再靠節奏與整體位移補上生命感。**

在設計 Apsor Archive 的浮動館員 Vellum 時，我們刻意採用**無面容、霧面陶瓷質感的女性人形自動人偶**造型，並做了一個非常關鍵的工程決定：**放棄用 SAM（Segment Anything）把身體切成頭、手、軀幹的方案（SAM 切圖作廢），改為單張 PNG / AVIF 全身立繪，交給前端直接對整張圖做動態。**

為什麼「整張圖一起動」比「把身體切塊拼裝」好這麼多？

- **完全沒有接縫穿幫：** 把畫好的立繪硬切成手臂與身體後，只要手臂一旋轉，肩膀接縫就會露出白邊或背後破洞，還得人工補畫被遮住的衣服。
- **美術產線極度省力：** 新增一個姿勢（例如看書、寫字、睡著）只要出一張完整去背立繪，不需要替每個姿勢重跑切圖、重綁骨架、重調權重。
- **小幅細節交給像素對齊的微動影格：** 待機或思考時，只要準備 3 張**畫布尺寸與腳底位置完全一致**的圖，僅讓衣褶、髮絲或光影微幅變化，切換時身體穩如泰山，細節卻像有微風拂過。

下面就是 Vellum 待機動作真實使用的三張影格，以及「一般循環」和「來回播放」的差別：

<figure class="lv-strip-card">
  <div class="lv-strip-head">
    <span class="card-tag">FIG 01 // 3-FRAME PIXEL-LOCKED SPRITES</span>
    <span class="lv-strip-sub">VELLUM IDLE · 384×576 AVIF · ~16 KB / FRAME</span>
  </div>
  <div class="lv-strip-grid">
    <div class="lv-strip-cell">
      <div class="lv-strip-cell-head">
        <span class="lv-strip-badge">FRAME 1</span>
        <span class="lv-strip-file">vellum-idle.avif</span>
      </div>
      <a class="lv-strip-stage" href="/images/limited-animation-spring/vellum-idle.avif" target="_blank" rel="noopener noreferrer" aria-label="開啟 vellum-idle.avif 原始圖片（384×576）">
        <img src="/images/limited-animation-spring/vellum-idle.avif" alt="Vellum 待機動作第 1 幀立繪" width="384" height="576" loading="lazy" />
      </a>
      <div class="lv-strip-cell-foot">
        <a class="lv-strip-open" href="/images/limited-animation-spring/vellum-idle.avif" target="_blank" rel="noopener noreferrer">檢視原圖 384×576 ↗</a>
      </div>
    </div>
    <div class="lv-strip-cell">
      <div class="lv-strip-cell-head">
        <span class="lv-strip-badge">FRAME 2</span>
        <span class="lv-strip-file">vellum-idle-2.avif</span>
      </div>
      <a class="lv-strip-stage" href="/images/limited-animation-spring/vellum-idle-2.avif" target="_blank" rel="noopener noreferrer" aria-label="開啟 vellum-idle-2.avif 原始圖片（384×576）">
        <img src="/images/limited-animation-spring/vellum-idle-2.avif" alt="Vellum 待機動作第 2 幀立繪" width="384" height="576" loading="lazy" />
      </a>
      <div class="lv-strip-cell-foot">
        <a class="lv-strip-open" href="/images/limited-animation-spring/vellum-idle-2.avif" target="_blank" rel="noopener noreferrer">檢視原圖 384×576 ↗</a>
      </div>
    </div>
    <div class="lv-strip-cell">
      <div class="lv-strip-cell-head">
        <span class="lv-strip-badge">FRAME 3</span>
        <span class="lv-strip-file">vellum-idle-3.avif</span>
      </div>
      <a class="lv-strip-stage" href="/images/limited-animation-spring/vellum-idle-3.avif" target="_blank" rel="noopener noreferrer" aria-label="開啟 vellum-idle-3.avif 原始圖片（384×576）">
        <img src="/images/limited-animation-spring/vellum-idle-3.avif" alt="Vellum 待機動作第 3 幀立繪" width="384" height="576" loading="lazy" />
      </a>
      <div class="lv-strip-cell-foot">
        <a class="lv-strip-open" href="/images/limited-animation-spring/vellum-idle-3.avif" target="_blank" rel="noopener noreferrer">檢視原圖 384×576 ↗</a>
      </div>
    </div>
  </div>
  <div class="lv-strip-loops">
    <div class="lv-strip-loop">
      <span class="lv-strip-loop-title">一般循環（PLAIN LOOP）</span>
      <span class="lv-strip-seq">1 → 2 → 3 <span class="lv-jump">✕→ 1</span></span>
      <span class="lv-strip-desc">第 3 幀結束後瞬間跳回第 1 幀，視覺上會「頓一下」。</span>
    </div>
    <div class="lv-strip-loop lv-strip-loop--good">
      <span class="lv-strip-loop-title">來回播放（PING-PONG）</span>
      <span class="lv-strip-seq">1 → 2 → 3 <span class="lv-smooth">→ 2 → 1</span></span>
      <span class="lv-strip-desc">像盪鞦韆一樣順著原路退回，每一次切換都是相鄰畫面，3 張圖就能播得很順。</span>
    </div>
  </div>
  <figcaption class="lv-strip-cap"><b>三張像素對齊的精靈影格</b> — 腳部與輪廓鎖死在同一座標，只做細微變化；搭配 ping-pong 來回播放，完全不需要多畫第 4 張過渡圖就能消除循環接縫。</figcaption>
</figure>

## 步驟 2：不用寫死 4 幀，用 `manifest.json` 管理動作狀態

很多初學者寫精靈圖動畫時，會把「每個動作固定 4 幀、固定 6 fps」寫死在程式碼裡。但實務上根本不需要每個姿勢都畫多張圖——像是「打招呼」、「看書」、「寫字」或「被抓起來（`held`）」這類動作，**靜止的單張立繪配上後面的呼吸與彈簧擺動就已經很傳神**。

在 Apsor Archive 中，每位角色都有一份獨立的宣告檔 [`frontend/public/companions/vellum/manifest.json`](https://github.com/AlexTrinityBlock/apsor-archive/blob/main/frontend/public/companions/vellum/manifest.json)，直接告訴前端「這個角色有哪些動作、每個動作有幾張圖、每秒換幾格、要不要來回播放」：

```json
{
  "schema": 1,
  "id": "vellum",
  "name": "Vellum",
  "size": { "width": 384, "height": 576 },
  "actions": {
    "idle":     { "frames": ["idle.avif", "idle-2.avif", "idle-3.avif"], "fps": 4, "loop": true, "pingpong": true },
    "thinking": { "frames": ["thinking.avif", "thinking-2.avif", "thinking-3.avif"], "fps": 4, "loop": true, "pingpong": true },
    "speaking": { "frames": ["speaking.avif", "speaking-2.avif", "speaking-3.avif"], "fps": 5, "loop": true, "pingpong": true },
    "sleeping": { "frames": ["sleeping.avif", "sleeping-2.avif", "sleeping-3.avif"], "fps": 3, "loop": true, "pingpong": true },
    "greet":    { "frames": ["greet.avif"], "fps": 0, "loop": true },
    "held":     { "frames": ["held.avif"], "fps": 0, "loop": true }
  }
}
```

把 Vellum 全部 16 個動作整理成一張表，就能一眼看懂這套設計有多節省資源：

| 動作 | 幀數 | fps | 播放方式 |
| :--- | :---: | :---: | :--- |
| `idle`（待機） | 3 | 4 | 來回播放（ping-pong） |
| `thinking`（思考）、`searching`（搜尋） | 3 | 4 | 來回播放 |
| `speaking`（說話）、`success`（成功） | 3 | 5 | 來回播放 |
| `sleeping`（睡著） | 3 | 3 | 來回播放 |
| 其他 10 個（`greet`、`reading`、`writing`、`held`…） | 1 | 0 | 靜止的單張姿勢 |

你會注意到：真正需要多影格的只有 6 個常駐狀態（每個也只要 3 幀），而且節奏都配合情境微調——睡著時放慢到 `3 fps`，說話與完成任務時加快到 `5 fps`。剩下 10 個動作全部只要 1 張圖（`fps: 0`）。總計 16 種豐富表現，整套圖資才 28 張圖。

### 用 10 行程式算出來回播放（Ping-Pong）

有了 `manifest.json`，計算第 `step` 步該顯示哪一張影格只需要一個超短的純函式。以 3 張圖（索引 `0, 1, 2`）為例，一個完整來回的週期長度是 `3 * 2 - 2 = 4`，依序走過 `0 → 1 → 2 → 1` 然後接回 `0`：

```ts
export function frameAtStep(clip: CompanionActionClip, step: number): number {
  const count = clip.frames.length;
  if (count < 2 || step <= 0) return 0; // 單張圖永遠回傳第 0 幀

  if (clip.pingpong) {
    const period = count * 2 - 2;        // 3 幀 → 週期 4：0, 1, 2, 1
    if (!clip.loop && step >= period) return 0;
    const phase = step % period;
    return phase < count ? phase : period - phase;
  }

  return clip.loop ? step % count : Math.min(step, count - 1);
}
```

### 切換姿勢不閃爍的小秘訣：先解碼，再換圖

另一個新手很容易踩到的坑：直接把 `img.src` 換成新姿勢時，瀏覽器需要一點時間下載並解碼圖片，中間那 1～2 幀角色會突然消失閃一下白框。

解法是用瀏覽器內建的 [`HTMLImageElement.decode()`](https://developer.mozilla.org/en-US/docs/Web/API/HTMLImageElement/decode)——它會回傳一個 Promise，等到圖片在記憶體裡完全解碼、隨時能順暢畫上螢幕才 resolve：

```ts
const decoded = new Map<string, Promise<void>>();
const retained = new Map<string, HTMLImageElement>();

export function decodeFrame(url: string): Promise<void> {
  const existing = decoded.get(url);
  if (existing !== undefined) return existing;

  const image = new Image();
  image.decoding = "async";
  image.src = url;
  const promise = image
    .decode()
    .catch(() => {
      if (!(image.complete && image.naturalWidth > 0)) {
        throw new Error("companion frame failed to load");
      }
    })
    .then(() => {
      retained.set(url, image); // 保留參考，避免瀏覽器立刻回收快取
    });

  decoded.set(url, promise);
  return promise;
}
```

等下一個姿勢的所有影格都 `decodeFrame()` 完成，再讓兩張疊在一起的 `<img>` 做 260 ms 的透明度交叉淡化（crossfade），切換起來就會像絲綢一樣平順。

## 步驟 3：用兩層 `position: fixed` 讓角色浮在畫面上，卻不擋住底下的網站

角色準備好了，接下來要解決一個實際部署到網站上時最關鍵的問題：**要怎麼讓角色自由浮在整個瀏覽器視窗上方、可以拖到任何角落，但同時又不影響使用者點擊底下的聊天訊息、按鈕和連結？**

如果只放一個蓋滿全螢幕的 `<div>` 來裝角色，滑鼠點擊會全部被這層透明盒子吃掉，整個網站瞬間點不動。解決這個問題的標準寫法非常優雅，只需要兩層巢狀的 `position: fixed`（出自 [`companion/companion.css`](https://github.com/AlexTrinityBlock/apsor-archive/blob/main/frontend/src/app/companion/companion.css)）：

```css
.companion-layer {          /* 外層：蓋滿整個視窗的透明層 */
  position: fixed;
  inset: 0;
  z-index: var(--z-float);
  pointer-events: none;     /* 關鍵：滑鼠穿透，底下聊天照樣能點 */
}

.companion {                /* 內層：館員本人 */
  position: fixed;
  pointer-events: auto;     /* 只有她身上接收滑鼠 */
  touch-action: none;       /* 手機上拖她時，瀏覽器不會順便捲動頁面 */
  transform: translate3d(var(--companion-dx), var(--companion-dy), 0)
             scale(var(--companion-k, 1));
}
```

這短短十幾行 CSS 藏了四個一定要懂的細節：

1. **為什麼要拆成外層 `.companion-layer` 與內層 `.companion`？**
   外層透過 `position: fixed; inset: 0;` 鋪開一層緊貼視窗的獨立浮動舞台（並用 `z-index: var(--z-float)` 統一管理層級，不怕被頁面裡其他元素蓋住）；內層 `.companion` 則是館員本體，專門承接位置座標、縮放與互動事件。
2. **`pointer-events: none` 配上 `pointer-events: auto` 是整招的靈魂：**
   把 [`pointer-events`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/pointer-events) 設為 `none` 之後，外層 `.companion-layer` 對滑鼠與手指來說就像空氣一樣——點擊會直接穿透到底下的網站與聊天區。接著在內層 `.companion` 重新打開 `pointer-events: auto`，就等於在透明玻璃上只替角色本人開了一個感應區：點空白處操作網站，點她本人則開始拖曳！
3. **手機用戶必加的 `touch-action: none`：**
   在手機或平板上，瀏覽器預設會把手指滑動解讀成「捲動頁面」或「下拉重新整理」。如果在 `.companion` 上忘了加 [`touch-action: none`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/touch-action)，你一拖角色，整個網頁會跟著一起上下捲動，完全拖不動她。加上這行之後，只有拖角色本身時會暫停捲動，滑網頁其他地方依然正常。
4. **用 `translate3d(...)` 搭配 CSS 變數定位：**
   拖曳時我們不會去改 `left` 或 `top`（那會強迫瀏覽器重算版面 Layout），而是把水平與垂直位移寫入 `--companion-dx` 與 `--companion-dy`，交給 `transform: translate3d(...)` 直接在 GPU 合成層移動，順暢度天差地遠。

下面這張圖把三層視窗疊加關係畫出來，讓你一眼看透滑鼠事件是怎麼穿透的：

<figure class="lv-diagram-card">
  <div class="lv-diagram-head">
    <span class="card-tag">FIG 02 // TWO-LAYER POSITION: FIXED STACK</span>
    <span class="lv-diagram-sub">POINTER-EVENTS PASS-THROUGH ARCHITECTURE</span>
  </div>
  <div class="lv-diagram-body">
    <svg viewBox="0 0 760 396" role="img" aria-label="兩層 position: fixed 的視窗疊加架構圖：頂層 .companion 設為 pointer-events: auto 與 touch-action: none 接收角色點擊與拖曳，中層 .companion-layer 設為 pointer-events: none 讓空白處點擊直接穿透，底層網頁與聊天介面維持 100% 正常操作">
      <defs>
        <marker id="lv-arr-ink" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#1C1C1A" />
        </marker>
        <marker id="lv-arr-gold" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#b08a36" />
        </marker>
      </defs>
      <rect x="24" y="14" width="186" height="32" rx="3" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1" />
      <text x="117" y="34" text-anchor="middle" font-family="Inter, sans-serif" font-size="11.5" font-weight="700" fill="#1C1C1A">點空白處</text>
      <rect x="250" y="14" width="214" height="32" rx="3" fill="#E8E7E1" stroke="#b08a36" stroke-width="1.2" />
      <text x="357" y="34" text-anchor="middle" font-family="Inter, sans-serif" font-size="11.5" font-weight="700" fill="#1C1C1A">點或拖曳角色</text>
      <line x1="357" y1="46" x2="357" y2="72" stroke="#b08a36" stroke-width="1.5" marker-end="url(#lv-arr-gold)" />
      <rect x="250" y="76" width="214" height="94" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1.3" />
      <rect x="250" y="76" width="214" height="24" fill="#1C1C1A" />
      <text x="357" y="92" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700" fill="#F0EFEB">.companion</text>
      <text x="357" y="117" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10.5" fill="#4A4944">position: fixed;</text>
      <text x="357" y="137" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="700" fill="#b08a36">pointer-events: auto;</text>
      <text x="357" y="157" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="700" fill="#1C1C1A">touch-action: none;</text>
      <line x1="464" y1="123" x2="504" y2="123" stroke="#b08a36" stroke-width="1.5" marker-end="url(#lv-arr-gold)" />
      <rect x="508" y="82" width="228" height="82" fill="#E8E7E1" stroke="#b08a36" stroke-width="1.1" />
      <text x="522" y="105" font-family="Inter, sans-serif" font-size="11.5" font-weight="700" fill="#1C1C1A">攔截滑鼠與觸控</text>
      <text x="522" y="128" font-family="Inter, sans-serif" font-size="10.5" fill="#4A4944">啟動拖曳、計算甩動速度</text>
      <text x="522" y="147" font-family="Inter, sans-serif" font-size="10.5" fill="#65645E">手機拖動時不會捲動頁面</text>
      <rect x="24" y="198" width="440" height="80" fill="none" stroke="#8F8E88" stroke-width="1.2" stroke-dasharray="5 4" />
      <line x1="117" y1="46" x2="117" y2="302" stroke="#1C1C1A" stroke-width="1.3" stroke-dasharray="4 3" marker-end="url(#lv-arr-ink)" />
      <rect x="65" y="226" width="104" height="24" rx="3" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1" />
      <text x="117" y="242" text-anchor="middle" font-family="Inter, sans-serif" font-size="10.5" font-weight="700" fill="#1C1C1A">直接穿透</text>
      <text x="186" y="220" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700" fill="#1C1C1A">.companion-layer<tspan font-family="Inter, sans-serif" font-size="10.5" font-weight="400" fill="#65645E">（外層透明層）</tspan></text>
      <text x="186" y="241" font-family="JetBrains Mono, monospace" font-size="10.5" fill="#4A4944">position: fixed; inset: 0;</text>
      <text x="186" y="262" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="700" fill="#1C1C1A">pointer-events: none;</text>
      <line x1="464" y1="238" x2="504" y2="238" stroke="#4A4944" stroke-width="1.2" marker-end="url(#lv-arr-ink)" />
      <rect x="508" y="202" width="228" height="72" fill="#F0EFEB" stroke="#8F8E88" stroke-width="1" />
      <text x="522" y="223" font-family="Inter, sans-serif" font-size="11.5" font-weight="700" fill="#1C1C1A">鋪滿全螢幕卻像空氣</text>
      <text x="522" y="243" font-family="Inter, sans-serif" font-size="10.5" fill="#4A4944">統一用 --z-float 管理層級</text>
      <text x="522" y="261" font-family="Inter, sans-serif" font-size="10.5" fill="#65645E">不阻擋底下任何點擊與捲動</text>
      <rect x="24" y="306" width="440" height="76" fill="#E8E7E1" stroke="#4A4944" stroke-width="1.1" />
      <text x="42" y="329" font-family="Inter, sans-serif" font-size="12" font-weight="700" fill="#1C1C1A">底層：原本的網頁 / 聊天介面</text>
      <rect x="42" y="344" width="150" height="24" rx="2" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9" />
      <text x="117" y="360" text-anchor="middle" font-family="Inter, sans-serif" font-size="10.5" font-weight="600" fill="#1C1C1A">可點擊按鈕 / 連結</text>
      <rect x="204" y="344" width="242" height="24" rx="2" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9" />
      <text x="325" y="360" text-anchor="middle" font-family="Inter, sans-serif" font-size="10.5" fill="#4A4944">聊天訊息 · 輸入框 · 捲動區</text>
      <line x1="464" y1="344" x2="504" y2="344" stroke="#4A4944" stroke-width="1.2" marker-end="url(#lv-arr-ink)" />
      <rect x="508" y="308" width="228" height="72" fill="#F0EFEB" stroke="#8F8E88" stroke-width="1" />
      <text x="522" y="329" font-family="Inter, sans-serif" font-size="11.5" font-weight="700" fill="#1C1C1A">網站操作 100% 正常</text>
      <text x="522" y="349" font-family="Inter, sans-serif" font-size="10.5" fill="#4A4944">點擊穿透外層直達底層元件</text>
      <text x="522" y="367" font-family="Inter, sans-serif" font-size="10.5" fill="#65645E">打字、選取文字、捲動皆不受影響</text>
    </svg>
  </div>
  <figcaption class="lv-diagram-cap"><b>兩層 fixed 疊加原理</b> — 外層 <code>.companion-layer</code> 鋪滿整個螢幕但設為 <code>pointer-events: none</code>，讓點擊穿透到底下的網站；只有內層 <code>.companion</code> 重新開啟 <code>pointer-events: auto</code> 並鎖住 <code>touch-action: none</code>，專門接收角色的拖曳與點擊。</figcaption>
</figure>

## 步驟 4：疊上呼吸感，兩條正弦波讓單張圖也能呼吸

現在角色已經能安穩地浮在網站上了，但如果你用的是 1 幀靜態姿勢（例如 `greet`、`reading`、`writing`），她看起來還是一張貼紙。要讓大腦把一張平面圖認成「活著的身體」，只需要一件事：**像呼吸一樣緩慢、連續、略帶不規則的微動**。

這件事只需要 4 行 JavaScript 的 `Math.sin()`。別被「正弦波」這個名詞嚇到——你可以把 `Math.sin()` 想像成一個**自動幫你從 `-1` 慢慢滑到 `+1`，再慢慢滑回 `-1` 的平滑波浪**：

```ts
/** 輕柔的呼吸：垂直起伏（px）與微小左右搖擺（deg） */
export function breathing(timeMs: number): { readonly bob: number; readonly sway: number } {
  const t = timeMs / 1000; // 把毫秒換成秒
  return {
    bob: Math.sin(t * ((2 * Math.PI) / 4.2)) * 2.2,
    sway: Math.sin(t * ((2 * Math.PI) / 6.8) + 0.9) * 1.1,
  };
}
```

這四行裡的每個數字都是調校出來的體感秘密：

- **上下起伏週期 `4.2 秒`、幅度 `±2.2 px`：** 4.2 秒呼吸一次大約是每分鐘 14 次，剛好是成年人放鬆靜止時的自然呼吸頻率；對一張約 300 px 高的角色來說，上下移動 2.2 px 不到身高的 1%——你不會覺得她在「上下跳」，只會隱約感覺到她有生命。
- **左右微擺週期 `6.8 秒`、幅度 `±1.1°`：** 關鍵就在**週期故意跟 4.2 秒錯開**！如果兩條波都是 4.2 秒，角色會像機械節拍器一樣永遠畫同一個小圓圈；錯開成 `4.2` 與 `6.8`（再加上 `+ 0.9` 的起始偏移），組合出來的路徑要將近兩分半才會重複，視覺上就像真人在自然微調重心。

### 讓她「站著」的兩個必學 CSS 細節

1. **支點一定要放在腳底（`transform-origin: 50% 100%`）：**
   CSS 旋轉的預設支點是圖片正中央。如果你繞著腰部旋轉角色，她看起來會像插在圖釘上打轉的紙板。只要在角色本體加上 [`transform-origin: 50% 100%`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/transform-origin)（水平 50%、垂直 100%，也就是最上面的即時示範裡腳下那顆金色圓圈），她就會像雙腳踩在地上、身體微微傾斜的人一樣自然。
2. **腳底加一塊「接觸陰影」：**
   在角色腳下墊一個淡淡的橢圓徑向漸層（`radial-gradient`）。沒有陰影時，去背圖片像漂浮在半空的貼紙；加上陰影，她立刻就「站在」畫面上了。如果想更講究，還可以在角色吸氣微微上浮時讓陰影縮窄一點點。

至於切換動作時飄出來的浮塵、思考泡泡（三個閃爍圓點）、打招呼星光或睡覺的 `zzz`，只要用幾個普通的 `<span>` 搭配 CSS `@keyframes` 放在角色元素裡面，就會自然跟著她一起搖擺，幾乎不花效能。

## 步驟 5：讓角色可以被拖曳與甩動

終於來到最有趣的互動部分：滑鼠按住就能把她拖走，快速一甩再放手，她會像有重量一樣傾斜、過衝、晃一兩下再穩穩站好。這件事拆成兩半：**接住拖曳（Pointer Events）** 與 **算出甩動手感（彈簧物理）**。

### 第一半：用 Pointer Events 一次搞定滑鼠、手指與觸控筆

以前寫網頁拖曳要同時監聽 `mousedown / mousemove / mouseup` 和 `touchstart / touchmove / touchend` 兩套事件，非常煩人。現代瀏覽器已經全面支援統一的 **[Pointer Events](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events)**（`pointerdown`、`pointermove`、`pointerup`、`pointercancel`），寫一份程式就能同時支援滑鼠、手機手指與觸控筆。

其中最重要的一行是 [`setPointerCapture(event.pointerId)`](https://developer.mozilla.org/en-US/docs/Web/API/Element/setPointerCapture)：它會把這根指標「鎖定」在角色元素上。就算使用者甩滑鼠甩得超快、游標早就飛出角色圖片範圍，角色依然能持續收到 `pointermove` 與 `pointerup`，絕不會發生「拖到一半卡住放不開」的慘劇：

```ts
let dragging: { id: number; startX: number; startY: number; samples: Array<{ x: number; t: number }> } | null = null;

el.addEventListener("pointerdown", (e) => {
  if (e.button !== 0 && e.pointerType === "mouse") return; // 只接滑鼠左鍵或觸控
  el.setPointerCapture(e.pointerId);                       // 鎖定指標，移出範圍也不脫手
  dragging = {
    id: e.pointerId,
    startX: e.clientX,
    startY: e.clientY,
    samples: [{ x: e.clientX, t: e.timeStamp }],
  };
});

el.addEventListener("pointermove", (e) => {
  if (!dragging || e.pointerId !== dragging.id) return;
  dragging.samples.push({ x: e.clientX, t: e.timeStamp });
  if (dragging.samples.length > 12) dragging.samples.shift();

  // 更新角色位置（寫進 CSS 變數，見步驟 6）
  const dx = e.clientX - dragging.startX;
  const dy = e.clientY - dragging.startY;
  el.style.setProperty("--companion-dx", `${dx}px`);
  el.style.setProperty("--companion-dy", `${dy}px`);
});

const release = (e: PointerEvent) => {
  if (!dragging || e.pointerId !== dragging.id) return;
  dragging = null;
};
el.addEventListener("pointerup", release);
el.addEventListener("pointercancel", release);
```

注意我們在 `dragging.samples` 裡順手記下了最近 90 ms 的指標座標與時間。為什麼？因為角色傾斜的幅度**不該取決於你拖了多遠，而該取決於你拖得多快**！想像你直立拿著一把雨傘往右快速一揮：傘柄往右走，傘頂因為慣性會往左傾。所以我們把水平速度（`px/ms`）乘上一個負數（`-14`），並限制在 `±16°` 之間，速度一出來，慣性傾斜就出來了。

### 第二半：放手時的慣性擺動與不倒翁重量感

當你放開滑鼠時，如果用普通的 CSS `transition: transform 0.3s ease-out` 讓傾斜角度歸零，角色只會呆板地「慢慢轉正」；但真實世界裡一個站立的物體被推了一把，會像**不倒翁**或**橡皮筋**一樣衝過頭（overshoot），晃回來再慢慢靜止。

寫一個物理彈簧比你想的簡單得多。它只有三個狀態——**現在在哪（`value`）**、**動得多快（`velocity`）**、**想去哪裡（`target`）**——加上兩個調手感的旋鈕：

- **`stiffness`（彈性 / 剛性 $k$）：** 橡皮筋有多緊。數字越大，拉回目標的力量越強。
- **`damping`（阻尼 / 摩擦力 $c$）：** 空氣阻力有多大。數字越小越愛晃，數字越大越快停下來。

每一個時間步長，彈簧承受的加速度就是這條簡短的公式（質量設為 1）：

$$
a = -k\,(x - x_{\text{target}}) - c\,v
$$

翻譯成白話就是：**「離目標越遠，往目標拉的力越大；動得越快，拖慢它的阻力也越大。」** 完整的 TypeScript 程式加註解剛好不到 50 行：

```ts
export interface SpringState {
  readonly value: number;
  readonly velocity: number;
}

export interface SpringConfig {
  readonly stiffness: number;
  readonly damping: number;
}

/** 鬆軟的鐘擺手感：放手會過衝約 18%，約一秒內穩住 */
export const SWAY_SPRING: SpringConfig = { stiffness: 90, damping: 9 };
/** 穩健歸位手感：放手後紮實滑回停靠點，幾乎不回彈 */
export const DOCK_SPRING: SpringConfig = { stiffness: 170, damping: 22 };

const MAX_STEP_SECONDS = 1 / 30;

export function stepSpring(
  state: SpringState,
  target: number,
  seconds: number,
  config: SpringConfig,
): SpringState {
  let remaining = Math.max(0, seconds);
  let { value, velocity } = state;
  while (remaining > 0) {
    const dt = Math.min(MAX_STEP_SECONDS, remaining);
    const force = -config.stiffness * (value - target) - config.damping * velocity;
    velocity += force * dt; // 先更新速度
    value += velocity * dt; // 再用「新速度」更新位置（半隱式歐拉法）
    remaining -= dt;
  }
  return { value, velocity };
}

/** 把水平拖曳速度（px/ms）轉成傾斜角度，限制在 ±16° */
export function swayForVelocity(velocityX: number, maxDegrees = 16): number {
  const angle = -velocityX * 14;
  return Math.max(-maxDegrees, Math.min(maxDegrees, angle));
}
```

這裡有兩個很實用的防爆小細節（想看背後數學可讀 Glenn Fiedler 的經典文章 [*Integration Basics*](https://gafferongames.com/post/integration_basics/)）：

1. **先算 `velocity`、再算 `value`：** 這個順序叫做「半隱式歐拉法（Semi-implicit Euler）」，能保證彈簧不會憑空越晃越大直到飛出螢幕。
2. **用 `MAX_STEP_SECONDS = 1 / 30` 切分大步長：** 如果使用者切換分頁一分鐘後切回來，或是電腦突然卡頓了 200 ms，一口氣算完會讓數值炸掉；切成每段最多 33 ms 的小步，就徹底不會爆。

最棒的是：**呼吸的 `breath.sway` 也是直接加進同一個彈簧的 `target` 裡。** 不管是待機呼吸、切換姿勢的靜止傾角，還是你突然抓起來亂甩，全部流過同一個彈簧，所以任何狀態切換都不會有生硬的斷層。

## 步驟 6：為什麼寫進 CSS 變數，而不是 React State？

如果你正在用 React、Vue 或 Svelte 開發網站，直覺可能會這樣寫：`const [sway, setSway] = useState(0)`，然後在動畫迴圈裡每秒呼叫 `setSway` 60 次。

**千萬別這樣做！** 原因非常單純：

- 呼叫 `setState` 60 次／秒，代表你逼著框架每秒重新執行元件函式、比對虛擬 DOM、再把差異提交回瀏覽器 60 次。如果旁邊剛好有 AI 聊天回覆正在一個字一個字串流，整條主執行緒會被無謂的重繪拖慢。
- 相對地，瀏覽器渲染有四個階段：**Style → Layout → Paint → Composite**。只要動畫只改 `transform`（或 `opacity`），而且直接用 [`element.style.setProperty()`](https://developer.mozilla.org/en-US/docs/Web/API/CSSStyleDeclaration/setProperty) 寫入 [CSS 自訂屬性（CSS Variables）](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Cascading_variables/Using_custom_properties)，瀏覽器就能跳過排版與重繪，直接交給 GPU 合成器以 60 fps（甚至 120 fps）移動已經畫好的圖層（詳見 web.dev 的 [Stick to compositor-only properties](https://web.dev/articles/stick-to-compositor-only-properties-and-manage-layer-count)）。

記住一條超好用的黃金法則：**決定頁面上「有什麼」（例如切換成思考姿勢、顯示或隱藏角色）用 React State；每秒更新 60 次只改變「在哪裡」的動畫，用 Ref 直接寫 CSS 變數。**

驅動這個迴圈的時鐘，則是瀏覽器原生的 [`requestAnimationFrame`](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame)——它會自動對齊螢幕更新率（60 Hz / 120 Hz 都準）、在使用者切到別的分頁時自動暫停省電，還會傳入精確的時間戳：

```tsx
useEffect(() => {
  const figure = figureRef.current;
  if (!animated || !active || figure === null) {
    figure?.style.setProperty("--companion-sway", `${motion === "off" ? 0 : tilt}deg`);
    figure?.style.setProperty("--companion-bob", "0px");
    return undefined;
  }

  let frame = 0;
  let last = performance.now();
  let sway: SpringState = { value: tilt, velocity: 0 };

  const tick = (now: number) => {
    const seconds = Math.min(0.1, (now - last) / 1000); // 防止切分頁回來暴衝
    last = now;
    if (document.visibilityState === "visible") {
      const breath = breathing(now);
      const dragSway = swayForVelocity(dragMotion.current?.vx ?? 0);
      const target = tilt + dragSway + (action === "held" ? 0 : breath.sway);
      sway = stepSpring(sway, target, seconds, SWAY_SPRING);
      const bob = action === "held" || action === "sleeping" ? 0 : breath.bob;
      figure.style.setProperty("--companion-sway", `${sway.value.toFixed(2)}deg`);
      figure.style.setProperty("--companion-bob", `${bob.toFixed(2)}px`);
    }
    frame = requestAnimationFrame(tick);
  };

  frame = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(frame); // 元件卸載或換姿勢時務必清理！
}, [animated, active, action, tilt, dragMotion, motion]);
```

搭配的 CSS 規則乾淨俐落，而且在停止動畫時把 [`will-change`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/will-change) 還原為 `auto`，不白白佔用 GPU 記憶體：

```css
.companion-figure {
  position: absolute;
  left: 0;
  transform: translateY(var(--companion-bob, 0px)) rotate(var(--companion-sway, 0deg));
  transform-origin: 50% 100%; /* 支點鎖在腳底中央 */
  will-change: transform;
}

.companion-stage:not(.is-animated) .companion-figure {
  will-change: auto;
}
```

## 步驟 7：無障礙（`prefers-reduced-motion` 與鍵盤控制）與實作檢核表

一個會動、會拖曳的角色很有趣，但對部分容易動暈或偏好安靜畫面的使用者來說，關不掉的持續動態反而會造成不適。做好無障礙其實只要補上三件小事：

1. **尊重系統的 [`prefers-reduced-motion`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion)：**
   在 JavaScript 偵測 `window.matchMedia("(prefers-reduced-motion: reduce)")`，並與站內自己的三段設定（`full` / `reduced` / `off`）合併：

   ```ts
   export function effectiveMotion(preference: CompanionMotion, systemReduced: boolean): CompanionMotion {
     if (preference === "off") return "off";
     return systemReduced ? "reduced" : preference;
   }
   ```

   只要不是 `full`，就停止 `requestAnimationFrame` 迴圈、停在每個姿勢的第 1 幀、關掉裝飾特效，**但依然保留姿勢切換**（因為「正在思考」或「完成了」是重要狀態資訊，不是純裝飾）。就像文章頂部的示範，若系統開啟減少動態，我們會讓她靜止，同時附一個「仍然播放動畫」按鈕把選擇權交還給使用者。

2. **補上鍵盤互動：**
   幫角色容器加上 `tabindex="0"` 與清楚的 `aria-label`，監聽 `ArrowLeft` / `ArrowRight` 方向鍵送出一段短暫的模擬甩動速度（`vx`），讓不用滑鼠的鍵盤使用者也能體驗彈簧擺動。

3. **清楚這套做法的天花板：**
   單張立繪的平移與旋轉屬於**剛體變換**。在小角度（`±16°` 以內）時大腦會腦補成重心轉移；如果超過 `30°`，她就會看起來像一張歪掉的貼紙。當你的產品真的需要頭部轉動、眨眼、嘴型對白或關節彎曲時，再升級到 [Live2D Cubism](https://www.live2d.com/en/) 或 [Spine](https://esotericsoftware.com/)；而如果你不想自己維護彈簧物理，也可以直接使用語彙完全相通的 [Motion](https://motion.dev/)、[React Spring](https://www.react-spring.dev/) 或 [GSAP](https://gsap.com/)。

### 實作檢核表：照著做就能上線

- [ ] **素材準備：** 採用單張完整去背立繪（AVIF/WebP，不必切身體部件）；常駐動作準備 3 張像素對齊微動影格，其餘動作 1 張即可。
- [ ] **宣告管理：** 用角色專屬的 `manifest.json` 定義各動作的 `frames`、`fps`、`loop` 與 `pingpong`，不把幀數寫死。
- [ ] **防閃爍切換：** 換姿勢前先用 `img.decode()` 解碼完成，再透過透明度交叉淡化切換。
- [ ] **不擋點擊的浮動層：** 外層 `.companion-layer` 設 `position: fixed; inset: 0; pointer-events: none;`，內層 `.companion` 設 `position: fixed; pointer-events: auto; touch-action: none;`。
- [ ] **呼吸與支點：** 用兩條週期錯開的小正弦波（`4.2s` 與 `6.8s`）做出呼吸起伏與微擺；`transform-origin` 設在腳底 `50% 100%` 並墊上接觸陰影。
- [ ] **拖曳與彈簧：** 用 Pointer Events（加 `setPointerCapture`）統一處理滑鼠與觸控，把拖曳速度餵給半隱式歐拉法的阻尼彈簧並限制 `dt <= 1/30` 與最大角度 `±16°`。
- [ ] **零重繪效能：** 單一 `requestAnimationFrame` 迴圈直接寫入 CSS 變數，只動畫 `transform`，不在每幀觸發框架重渲染；隱藏或離開視窗時暫停。
- [ ] **無障礙到位：** 偵測 `prefers-reduced-motion: reduce` 並支援鍵盤操作。

## 參考資料

- [Apsor Archive（GitHub）](https://github.com/AlexTrinityBlock/apsor-archive) — 浮動館員完整原始碼：[`manifest.json`](https://github.com/AlexTrinityBlock/apsor-archive/blob/main/frontend/public/companions/vellum/manifest.json)、[`companion.css`](https://github.com/AlexTrinityBlock/apsor-archive/blob/main/frontend/src/app/companion/companion.css) 與 [`frontend/src/app/companion/`](https://github.com/AlexTrinityBlock/apsor-archive/tree/main/frontend/src/app/companion)。
- [MDN: `pointer-events`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/pointer-events) 與 [`touch-action`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/touch-action) — 透明浮動層穿透與手機拖曳防捲動。
- [MDN: Pointer events](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events) 與 [`Element.setPointerCapture()`](https://developer.mozilla.org/en-US/docs/Web/API/Element/setPointerCapture) — 統一處理滑鼠、手指與觸控筆拖曳。
- [MDN: `requestAnimationFrame`](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame) 與 [`HTMLImageElement.decode()`](https://developer.mozilla.org/en-US/docs/Web/API/HTMLImageElement/decode) — 同步螢幕更新率與無閃爍切換影格。
- [MDN: Using CSS custom properties](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Cascading_variables/Using_custom_properties)、[`CSSStyleDeclaration.setProperty()`](https://developer.mozilla.org/en-US/docs/Web/API/CSSStyleDeclaration/setProperty)、[`transform-origin`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/transform-origin) 與 [`will-change`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/will-change)。
- [MDN: `prefers-reduced-motion`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion) — 尊重作業系統的減少動態偏好。
- [web.dev: Stick to compositor-only properties](https://web.dev/articles/stick-to-compositor-only-properties-and-manage-layer-count) — 為什麼只改 `transform` 與 `opacity` 能在 GPU 順暢跑滿 60 fps。
- [Glenn Fiedler, "Integration Basics"](https://gafferongames.com/post/integration_basics/) — 顯式與半隱式歐拉法在彈簧物理上的穩定度比較。
- [Wikipedia: Sprite (computer graphics)](https://en.wikipedia.org/wiki/Sprite_(computer_graphics))、[Limited animation](https://en.wikipedia.org/wiki/Limited_animation) 與 [Twelve basic principles of animation](https://en.wikipedia.org/wiki/Twelve_basic_principles_of_animation)。

<p class="mfig-source-note"><strong>主要原始出處總整理：</strong>專案原始碼 <a href="https://github.com/AlexTrinityBlock/apsor-archive">AlexTrinityBlock/apsor-archive</a> · 角色清單 <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/frontend/public/companions/vellum/manifest.json">vellum/manifest.json</a> · 浮動層樣式 <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/frontend/src/app/companion/companion.css">companion.css</a> · 瀏覽器規範 <a href="https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/pointer-events">MDN pointer-events</a>、<a href="https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/touch-action">MDN touch-action</a>、<a href="https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events">MDN Pointer Events</a>、<a href="https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame">MDN requestAnimationFrame</a> · 物理積分參考 <a href="https://gafferongames.com/post/integration_basics/">Integration Basics</a>。</p>
