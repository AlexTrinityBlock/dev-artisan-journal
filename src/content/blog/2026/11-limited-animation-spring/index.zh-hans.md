---
title: "在网页上加入可以拖拽的会动角色"
description: "从精灵图（Sprite）概念讲起，一步一步拆解如何用单张立绘、manifest.json、两层 position: fixed 与 Pointer Events，在网页上做出不挡操作、会呼吸又能拖拽甩动的角色。"
pubDate: 2026-11-28
updatedDate: 2026-11-29
category: "Web"
tags: ["精灵图", "动画", "CSS", "Pointer Events", "requestAnimationFrame", "无障碍", "Web"]
featured: false
author: "Alex.Hsiao"
readTime: "15 分钟"
cardImage: "./cover.webp"
cardImageAlt: "Apsor Archive 浮动馆员 Vellum 的待机、思考、打招呼三个姿势与动态波形示意图"
---

# 在网页上加入可以拖拽的会动角色

如果你想在自己的网站、博客或聊天界面旁边放一个“会呼吸、能切换动作、还能用鼠标或手指抓起来拖拽甩动”的角色，脑中第一个浮现的念头可能是：是不是得学 Live2D、绑骨骼、切图层，或者引入庞大的游戏引擎？

其实不用。在 [Apsor Archive](https://github.com/AlexTrinityBlock/apsor-archive) 里，我们为聊天室做了一位浮动馆员 **Vellum**——一位无面容、雾面陶瓷质感的女性人形自动人偶。她**完全不做身体部件切图**（原本评估过的 SAM 切图方案直接作废），整套前端只吃单张抠图立绘，加上一份 `manifest.json`、两层 `position: fixed`、两条正弦波与 50 行弹簧物理，没有任何动画库，却能让看过的人都觉得她是“活的”。

<p class="mfig-source-note"><strong>原文与源码链接：</strong>本文所有架构与代码均出自开源项目 <a href="https://github.com/AlexTrinityBlock/apsor-archive">Apsor Archive（GitHub）</a>，可直接对照角色动作配置文件 <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/frontend/public/companions/vellum/manifest.json">vellum/manifest.json</a>、浮动层样式 <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/frontend/src/app/companion/companion.css">companion.css</a> 与完整前端实现目录 <a href="https://github.com/AlexTrinityBlock/apsor-archive/tree/main/frontend/src/app/companion">frontend/src/app/companion/</a>。</p>

在开始写代码之前，先直接动手玩玩下面的实时互动舞台。试着把 Vellum 往左右拖拽、快速甩一下再放手（或点击她之后按键盘的 `←` `→` 方向键），接着把右边的 `FRAMES`、`BREATH`、`SPRING` 三个图层一个一个关掉，亲眼看看每一层各自负责什么效果：

<section class="lv-demo" data-lv-demo data-base="/images/limited-animation-spring/" data-pose-names="待机|思考|打招呼" data-motion="full" data-running="false" aria-labelledby="lv-demo-label">
  <div class="lv-demo-head">
    <span class="card-tag" id="lv-demo-label">LIVE DEMO // 00 · 一张立绘，三层动态</span>
    <span class="lv-demo-hint">拖拽 · 甩动 · ← → 方向键</span>
  </div>
  <div class="lv-demo-grid">
    <div class="lv-stage" data-lv-stage tabindex="0" role="group" aria-roledescription="可拖拽的角色" aria-label="Vellum，一个站立的角色。往旁边拖拽或甩动她，或按左右方向键，让她摆动。" data-pose="idle">
      <div class="lv-floor" aria-hidden="true"></div>
      <div class="lv-shadow" aria-hidden="true"></div>
      <div class="lv-figure" data-lv-figure>
        <div class="lv-body" data-lv-body></div>
        <div class="lv-fx" data-lv-fx aria-hidden="true"></div>
        <span class="lv-pivot" aria-hidden="true"></span>
      </div>
      <span class="lv-stage-tag" aria-hidden="true"><b>●</b> 支点 · TRANSFORM-ORIGIN 50% 100%</span>
    </div>
    <div class="lv-panel">
      <dl class="lv-readouts" aria-label="实时数值">
        <div class="lv-readout"><dt>摆动 SWAY</dt><dd data-lv-out="sway">+0.00°</dd></div>
        <div class="lv-readout"><dt>起伏 BOB</dt><dd data-lv-out="bob">+0.00 px</dd></div>
        <div class="lv-readout"><dt>弹簧目标</dt><dd data-lv-out="target">+0.00°</dd></div>
        <div class="lv-readout"><dt>拖拽速度</dt><dd><span data-lv-out="vx">+0.00</span><small>PX/MS</small></dd></div>
        <div class="lv-readout"><dt>帧</dt><dd data-lv-out="frame">1 / 3</dd></div>
        <div class="lv-readout"><dt>循环</dt><dd>1→2→3→2</dd></div>
      </dl>
      <div class="lv-trace-wrap">
        <canvas class="lv-trace" data-lv-trace aria-hidden="true"></canvas>
        <div class="lv-trace-legend"><span><i class="lv-key"></i>摆动（弹簧输出）</span><span><i class="lv-key lv-key--target"></i>目标</span><span>最近 4 秒</span></div>
      </div>
      <div class="lv-controls">
        <button class="mono-btn-chamfer" type="button" data-lv-pose aria-label="切换姿势"><span class="chamfer-inner"><span class="btn-tag">姿势 //</span><span class="btn-label" data-lv-pose-label aria-live="polite">待机</span></span></button>
        <div class="lv-layers" role="group" aria-label="动画图层">
          <span class="lv-layers-label">图层</span>
          <button class="lv-chip" type="button" data-lv-layer="frames" aria-pressed="true">FRAMES</button>
          <button class="lv-chip" type="button" data-lv-layer="breath" aria-pressed="true">BREATH</button>
          <button class="lv-chip" type="button" data-lv-layer="spring" aria-pressed="true">SPRING</button>
        </div>
      </div>
      <p class="lv-reduced" data-lv-reduced hidden>你的系统要求减少动态效果，所以角色保持静止。<button type="button" data-lv-play-anyway aria-pressed="false">仍然播放动画</button></p>
    </div>
  </div>
  <div class="lv-demo-foot">角色：VELLUM，出自 <a href="https://github.com/AlexTrinityBlock/apsor-archive">APSOR ARCHIVE</a> · 插画为本项目生成 · 7 张 AVIF 帧，119 KB · 不用任何库</div>
</section>

<script src="/js/limited-animation-demo.js" defer></script>

<p class="mfig-bridge">试过之后你会发现：关掉 <code>SPRING</code>，角色放手时会生硬地弹回原位；关掉 <code>BREATH</code>，她瞬间变回一张立牌照片；关掉 <code>FRAMES</code>，她依然像活的，只是少了微风拂过衣角的细微质感。这正是这套做法最迷人的地方——我们把工作拆成 7 个简单步骤，从零开始一步一步做出来。</p>

## 步骤 1：从“精灵图”（Sprite）说起

如果你以前没做过 2D 动画或游戏，先认识一个最基本也最实用的词：**精灵图（[Sprite](https://en.wikipedia.org/wiki/Sprite_(computer_graphics))）**。

想象小时候在课本角落画的**翻页书（Flipbook）**：每一页都是一张静止的小人图，差别只有手抬高一点、脚往前迈一点；当你用大拇指快速翻过去，静止的画就动了起来。在计算机图形与 2D 游戏的世界里，这种独立绘制、叠加在背景之上的 2D 角色图像，就叫做 **Sprite（精灵图）**。

早期的红白机或像素游戏（比如马里奥跑步、洛克人跳跃），常会把一个动作的每一帧并排拼在同一张大图里，叫做 **Sprite Sheet（精灵表）**，程序再靠裁剪坐标轮流显示每一帧。但到了现代网页上（有 HTTP/2、浏览器缓存和轻量的 AVIF/WebP 格式），我们甚至不需要手动算裁剪坐标——**直接把每一帧存成独立的小图文件**（例如 `vellum-idle.avif`、`vellum-idle-2.avif`、`vellum-idle-3.avif`）反而更干净：每张大约只有 16 KB，用到的姿势才下载，想换其中一帧也不用重新拼整张大图。

### 为什么用“有限动画”，而且直接把 SAM 切图作废？

迪士尼经典长片那种“完全动画（Full Animation）”每秒得重画 12 到 24 张全身图，成本极高。1963 年日本电视动画《铁臂阿童木》为了赶上每周播出，发展出至今仍在使用的**[有限动画（Limited Animation）](https://en.wikipedia.org/wiki/Limited_animation)**思路：**主体姿势能不动就不动，只让极少数细节微微变化，再靠节奏与整体位移补上生命感。**

在设计 Apsor Archive 的浮动馆员 Vellum 时，我们刻意采用**无面容、雾面陶瓷质感的女性人形自动人偶**造型，并做了一个非常关键的工程决定：**放弃用 SAM（Segment Anything）把身体切成头、手、躯干的方案（SAM 切图作废），改为单张 PNG / AVIF 全身立绘，交给前端直接对整张图做动态。**

为什么“整张图一起动”比“把身体切块拼装”好这么多？

- **完全没有接缝穿帮：** 把画好的立绘硬切成手臂与身体后，只要手臂一旋转，肩膀接缝就会露出白边或背后破洞，还得人工补画被遮住的衣服。
- **美术产线极度省力：** 新增一个姿势（例如看书、写字、睡着）只要出一张完整抠图立绘，不需要为每个姿势重跑切图、重绑骨骼、重调权重。
- **细微质感交给像素对齐的微动帧：** 待机或思考时，只要准备 3 张**画布尺寸与脚底位置完全一致**的图，仅让衣褶、发丝或光影微幅变化，切换时身体稳如泰山，细节却像有微风拂过。

下面就是 Vellum 待机动作真实使用的三张帧，以及“普通循环”和“来回播放”的区别：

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
      <a class="lv-strip-stage" href="/images/limited-animation-spring/vellum-idle.avif" target="_blank" rel="noopener noreferrer" aria-label="打开 vellum-idle.avif 原始图片（384×576）">
        <img src="/images/limited-animation-spring/vellum-idle.avif" alt="Vellum 待机动作第 1 帧立绘" width="384" height="576" loading="lazy" />
      </a>
      <div class="lv-strip-cell-foot">
        <a class="lv-strip-open" href="/images/limited-animation-spring/vellum-idle.avif" target="_blank" rel="noopener noreferrer">查看原图 384×576 ↗</a>
      </div>
    </div>
    <div class="lv-strip-cell">
      <div class="lv-strip-cell-head">
        <span class="lv-strip-badge">FRAME 2</span>
        <span class="lv-strip-file">vellum-idle-2.avif</span>
      </div>
      <a class="lv-strip-stage" href="/images/limited-animation-spring/vellum-idle-2.avif" target="_blank" rel="noopener noreferrer" aria-label="打开 vellum-idle-2.avif 原始图片（384×576）">
        <img src="/images/limited-animation-spring/vellum-idle-2.avif" alt="Vellum 待机动作第 2 帧立绘" width="384" height="576" loading="lazy" />
      </a>
      <div class="lv-strip-cell-foot">
        <a class="lv-strip-open" href="/images/limited-animation-spring/vellum-idle-2.avif" target="_blank" rel="noopener noreferrer">查看原图 384×576 ↗</a>
      </div>
    </div>
    <div class="lv-strip-cell">
      <div class="lv-strip-cell-head">
        <span class="lv-strip-badge">FRAME 3</span>
        <span class="lv-strip-file">vellum-idle-3.avif</span>
      </div>
      <a class="lv-strip-stage" href="/images/limited-animation-spring/vellum-idle-3.avif" target="_blank" rel="noopener noreferrer" aria-label="打开 vellum-idle-3.avif 原始图片（384×576）">
        <img src="/images/limited-animation-spring/vellum-idle-3.avif" alt="Vellum 待机动作第 3 帧立绘" width="384" height="576" loading="lazy" />
      </a>
      <div class="lv-strip-cell-foot">
        <a class="lv-strip-open" href="/images/limited-animation-spring/vellum-idle-3.avif" target="_blank" rel="noopener noreferrer">查看原图 384×576 ↗</a>
      </div>
    </div>
  </div>
  <div class="lv-strip-loops">
    <div class="lv-strip-loop">
      <span class="lv-strip-loop-title">普通循环（PLAIN LOOP）</span>
      <span class="lv-strip-seq">1 → 2 → 3 <span class="lv-jump">✕→ 1</span></span>
      <span class="lv-strip-desc">第 3 帧结束后瞬间跳回第 1 帧，视觉上会“顿一下”。</span>
    </div>
    <div class="lv-strip-loop lv-strip-loop--good">
      <span class="lv-strip-loop-title">来回播放（PING-PONG）</span>
      <span class="lv-strip-seq">1 → 2 → 3 <span class="lv-smooth">→ 2 → 1</span></span>
      <span class="lv-strip-desc">像荡秋千一样顺着原路退回，每一次切换都是相邻画面，3 张图就能播得很顺。</span>
    </div>
  </div>
  <figcaption class="lv-strip-cap"><b>三张像素对齐的精灵帧</b> — 脚部与轮廓锁死在同一坐标，只做细微变化；搭配 ping-pong 来回播放，完全不需要多画第 4 张过渡图就能消除循环接缝。</figcaption>
</figure>

## 步骤 2：不用写死 4 帧，用 `manifest.json` 管理动作状态

很多初学者写精灵图动画时，会把“每个动作固定 4 帧、固定 6 fps”写死在代码里。但实际上根本不需要每个姿势都画多张图——像“打招呼”、“看书”、“写字”或“被抓起来（`held`）”这类动作，**静止的单张立绘配上后面的呼吸与弹簧摆动就已经很传神**。

在 Apsor Archive 中，每位角色都有一份独立的声明文件 [`frontend/public/companions/vellum/manifest.json`](https://github.com/AlexTrinityBlock/apsor-archive/blob/main/frontend/public/companions/vellum/manifest.json)，直接告诉前端“这个角色有哪些动作、每个动作有几张图、每秒换几帧、要不要来回播放”：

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

把 Vellum 全部 16 个动作整理成一张表，就能一眼看懂这套设计有多节省资源：

| 动作 | 帧数 | fps | 播放方式 |
| :--- | :---: | :---: | :--- |
| `idle`（待机） | 3 | 4 | 来回播放（ping-pong） |
| `thinking`（思考）、`searching`（搜索） | 3 | 4 | 来回播放 |
| `speaking`（说话）、`success`（成功） | 3 | 5 | 来回播放 |
| `sleeping`（睡着） | 3 | 3 | 来回播放 |
| 其他 10 个（`greet`、`reading`、`writing`、`held`…） | 1 | 0 | 静止的单张姿势 |

你会注意到：真正需要多帧的只有 6 个常驻状态（每个也只要 3 帧），而且节奏都配合情境微调——睡着时放慢到 `3 fps`，说话与完成任务时加快到 `5 fps`。剩下 10 个动作全部只要 1 张图（`fps: 0`）。总计 16 种丰富表现，整套图资才 28 张图。

### 用 10 行代码算出来回播放（Ping-Pong）

有了 `manifest.json`，计算第 `step` 步该显示哪一帧只需要一个极短的纯函数。以 3 张图（索引 `0, 1, 2`）为例，一个完整来回的周期长度是 `3 * 2 - 2 = 4`，依次走过 `0 → 1 → 2 → 1` 然后接回 `0`：

```ts
export function frameAtStep(clip: CompanionActionClip, step: number): number {
  const count = clip.frames.length;
  if (count < 2 || step <= 0) return 0; // 单张图永远返回第 0 帧

  if (clip.pingpong) {
    const period = count * 2 - 2;        // 3 帧 → 周期 4：0, 1, 2, 1
    if (!clip.loop && step >= period) return 0;
    const phase = step % period;
    return phase < count ? phase : period - phase;
  }

  return clip.loop ? step % count : Math.min(step, count - 1);
}
```

### 切换姿势不闪烁的小秘诀：先解码，再换图

另一个新手很容易踩到的坑：直接把 `img.src` 换成新姿势时，浏览器需要一点时间下载并解码图片，中间那 1～2 帧角色会突然消失闪一下白框。

解法是用浏览器内置的 [`HTMLImageElement.decode()`](https://developer.mozilla.org/en-US/docs/Web/API/HTMLImageElement/decode)——它会返回一个 Promise，等到图片在内存里完全解码、随时能顺畅画上屏幕才 resolve：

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
      retained.set(url, image); // 保留引用，避免浏览器立刻回收缓存
    });

  decoded.set(url, promise);
  return promise;
}
```

等下一个姿势的所有帧都 `decodeFrame()` 完成，再让两张叠在一起的 `<img>` 做 260 ms 的透明度交叉淡化（crossfade），切换起来就会像丝绸一样平顺。

## 步骤 3：用两层 `position: fixed` 让角色浮在画面上，却不挡住底下的网站

角色准备好了，接下来要解决一个实际部署到网站上时最关键的问题：**要怎么让角色自由浮在整个浏览器视口上方、可以拖到任何角落，但同时又不影响用户点击底下的聊天消息、按钮和链接？**

如果只放一个盖满全屏的 `<div>` 来装角色，鼠标点击会全部被这层透明盒子吃掉，整个网站瞬间点不动。解决这个问题的标准写法非常优雅，只需要两层嵌套的 `position: fixed`（出自 [`companion/companion.css`](https://github.com/AlexTrinityBlock/apsor-archive/blob/main/frontend/src/app/companion/companion.css)）：

```css
.companion-layer {          /* 外层：盖满整个视口的透明层 */
  position: fixed;
  inset: 0;
  z-index: var(--z-float);
  pointer-events: none;     /* 关键：鼠标穿透，底下聊天照样能点 */
}

.companion {                /* 内层：馆员本人 */
  position: fixed;
  pointer-events: auto;     /* 只有她身上接收鼠标 */
  touch-action: none;       /* 手机上拖她时，浏览器不会顺便滚动页面 */
  transform: translate3d(var(--companion-dx), var(--companion-dy), 0)
             scale(var(--companion-k, 1));
}
```

这短短十几行 CSS 藏了四个一定要懂的细节：

1. **为什么要拆成外层 `.companion-layer` 与内层 `.companion`？**
   外层通过 `position: fixed; inset: 0;` 铺开一层紧贴视口的独立浮动舞台（并用 `z-index: var(--z-float)` 统一管理层级，不怕被页面里其他元素盖住）；内层 `.companion` 则是馆员本体，专门承接位置坐标、缩放与交互事件。
2. **`pointer-events: none` 配上 `pointer-events: auto` 是整招的灵魂：**
   把 [`pointer-events`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/pointer-events) 设为 `none` 之后，外层 `.companion-layer` 对鼠标和手指来说就像空气一样——点击会直接穿透到底下的网站与聊天区。接着在内层 `.companion` 重新打开 `pointer-events: auto`，就等于在透明玻璃上只替角色本人开了一个感应区：点空白处操作网站，点她本人则开始拖拽！
3. **手机用户必加的 `touch-action: none`：**
   在手机或平板上，浏览器默认会把手指滑动解读成“滚动页面”或“下拉刷新”。如果在 `.companion` 上忘了加 [`touch-action: none`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/touch-action)，你一拖角色，整个网页会跟着一起上下滚动，根本拖不动她。加上这行之后，只有拖角色本身时会暂停滚动，滑网页其他地方依然正常。
4. **用 `translate3d(...)` 搭配 CSS 变量定位：**
   拖拽时我们不会去改 `left` 或 `top`（那会强迫浏览器重算布局 Layout），而是把水平与垂直位移写入 `--companion-dx` 与 `--companion-dy`，交给 `transform: translate3d(...)` 直接在 GPU 合成层移动，顺滑度天差地别。

下面这张图把三层视口叠加关系画出来，让你一眼看透鼠标事件是怎么穿透的：

<figure class="lv-diagram-card">
  <div class="lv-diagram-head">
    <span class="card-tag">FIG 02 // TWO-LAYER POSITION: FIXED STACK</span>
    <span class="lv-diagram-sub">POINTER-EVENTS PASS-THROUGH ARCHITECTURE</span>
  </div>
  <div class="lv-diagram-body">
    <svg viewBox="0 0 760 396" role="img" aria-label="两层 position: fixed 的视口叠加架构图：顶层 .companion 设为 pointer-events: auto 与 touch-action: none 接收角色点击与拖拽，中层 .companion-layer 设为 pointer-events: none 让空白处点击直接穿透，底层网页与聊天界面维持 100% 正常操作">
      <defs>
        <marker id="lv-arr-ink" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#1C1C1A" />
        </marker>
        <marker id="lv-arr-gold" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#b08a36" />
        </marker>
      </defs>
      <rect x="24" y="14" width="186" height="32" rx="3" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1" />
      <text x="117" y="34" text-anchor="middle" font-family="Inter, sans-serif" font-size="11.5" font-weight="700" fill="#1C1C1A">点空白处</text>
      <rect x="250" y="14" width="214" height="32" rx="3" fill="#E8E7E1" stroke="#b08a36" stroke-width="1.2" />
      <text x="357" y="34" text-anchor="middle" font-family="Inter, sans-serif" font-size="11.5" font-weight="700" fill="#1C1C1A">点或拖拽角色</text>
      <line x1="357" y1="46" x2="357" y2="72" stroke="#b08a36" stroke-width="1.5" marker-end="url(#lv-arr-gold)" />
      <rect x="250" y="76" width="214" height="94" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1.3" />
      <rect x="250" y="76" width="214" height="24" fill="#1C1C1A" />
      <text x="357" y="92" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700" fill="#F0EFEB">.companion</text>
      <text x="357" y="117" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10.5" fill="#4A4944">position: fixed;</text>
      <text x="357" y="137" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="700" fill="#b08a36">pointer-events: auto;</text>
      <text x="357" y="157" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="700" fill="#1C1C1A">touch-action: none;</text>
      <line x1="464" y1="123" x2="504" y2="123" stroke="#b08a36" stroke-width="1.5" marker-end="url(#lv-arr-gold)" />
      <rect x="508" y="82" width="228" height="82" fill="#E8E7E1" stroke="#b08a36" stroke-width="1.1" />
      <text x="522" y="105" font-family="Inter, sans-serif" font-size="11.5" font-weight="700" fill="#1C1C1A">拦截鼠标与触控</text>
      <text x="522" y="128" font-family="Inter, sans-serif" font-size="10.5" fill="#4A4944">启动拖拽、计算甩动速度</text>
      <text x="522" y="147" font-family="Inter, sans-serif" font-size="10.5" fill="#65645E">手机拖动时不会滚动页面</text>
      <rect x="24" y="198" width="440" height="80" fill="none" stroke="#8F8E88" stroke-width="1.2" stroke-dasharray="5 4" />
      <line x1="117" y1="46" x2="117" y2="302" stroke="#1C1C1A" stroke-width="1.3" stroke-dasharray="4 3" marker-end="url(#lv-arr-ink)" />
      <rect x="65" y="226" width="104" height="24" rx="3" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1" />
      <text x="117" y="242" text-anchor="middle" font-family="Inter, sans-serif" font-size="10.5" font-weight="700" fill="#1C1C1A">直接穿透</text>
      <text x="186" y="220" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700" fill="#1C1C1A">.companion-layer<tspan font-family="Inter, sans-serif" font-size="10.5" font-weight="400" fill="#65645E">（外层透明层）</tspan></text>
      <text x="186" y="241" font-family="JetBrains Mono, monospace" font-size="10.5" fill="#4A4944">position: fixed; inset: 0;</text>
      <text x="186" y="262" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="700" fill="#1C1C1A">pointer-events: none;</text>
      <line x1="464" y1="238" x2="504" y2="238" stroke="#4A4944" stroke-width="1.2" marker-end="url(#lv-arr-ink)" />
      <rect x="508" y="202" width="228" height="72" fill="#F0EFEB" stroke="#8F8E88" stroke-width="1" />
      <text x="522" y="223" font-family="Inter, sans-serif" font-size="11.5" font-weight="700" fill="#1C1C1A">铺满全屏却像空气</text>
      <text x="522" y="243" font-family="Inter, sans-serif" font-size="10.5" fill="#4A4944">统一用 --z-float 管理层级</text>
      <text x="522" y="261" font-family="Inter, sans-serif" font-size="10.5" fill="#65645E">不阻挡底下任何点击与滚动</text>
      <rect x="24" y="306" width="440" height="76" fill="#E8E7E1" stroke="#4A4944" stroke-width="1.1" />
      <text x="42" y="329" font-family="Inter, sans-serif" font-size="12" font-weight="700" fill="#1C1C1A">底层：原本的网页 / 聊天界面</text>
      <rect x="42" y="344" width="150" height="24" rx="2" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9" />
      <text x="117" y="360" text-anchor="middle" font-family="Inter, sans-serif" font-size="10.5" font-weight="600" fill="#1C1C1A">可点击按钮 / 链接</text>
      <rect x="204" y="344" width="242" height="24" rx="2" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9" />
      <text x="325" y="360" text-anchor="middle" font-family="Inter, sans-serif" font-size="10.5" fill="#4A4944">聊天消息 · 输入框 · 滚动区</text>
      <line x1="464" y1="344" x2="504" y2="344" stroke="#4A4944" stroke-width="1.2" marker-end="url(#lv-arr-ink)" />
      <rect x="508" y="308" width="228" height="72" fill="#F0EFEB" stroke="#8F8E88" stroke-width="1" />
      <text x="522" y="329" font-family="Inter, sans-serif" font-size="11.5" font-weight="700" fill="#1C1C1A">网站操作 100% 正常</text>
      <text x="522" y="349" font-family="Inter, sans-serif" font-size="10.5" fill="#4A4944">点击穿透外层直达底层组件</text>
      <text x="522" y="367" font-family="Inter, sans-serif" font-size="10.5" fill="#65645E">打字、选取文字、滚动均不受影响</text>
    </svg>
  </div>
  <figcaption class="lv-diagram-cap"><b>两层 fixed 叠加原理</b> — 外层 <code>.companion-layer</code> 铺满整个屏幕但设为 <code>pointer-events: none</code>，让点击穿透到底下的网站；只有内层 <code>.companion</code> 重新开启 <code>pointer-events: auto</code> 并锁住 <code>touch-action: none</code>，专门接收角色的拖拽与点击。</figcaption>
</figure>

## 步骤 4：叠上呼吸感，两条正弦波让单张图也能呼吸

现在角色已经能安稳地浮在网站上了，但如果你用的是 1 帧静态姿势（例如 `greet`、`reading`、`writing`），她看起来还是一张贴纸。要让大脑把一张平面图认成“活着的身体”，只需要一件事：**像呼吸一样缓慢、连续、略带不规则的微动**。

这件事只需要 4 行 JavaScript 的 `Math.sin()`。别被“正弦波”这个词吓到——你可以把 `Math.sin()` 想象成一个**自动帮你从 `-1` 慢慢滑到 `+1`，再慢慢滑回 `-1` 的平滑波浪**：

```ts
/** 轻柔的呼吸：垂直起伏（px）与微小左右摇摆（deg） */
export function breathing(timeMs: number): { readonly bob: number; readonly sway: number } {
  const t = timeMs / 1000; // 把毫秒换算成秒
  return {
    bob: Math.sin(t * ((2 * Math.PI) / 4.2)) * 2.2,
    sway: Math.sin(t * ((2 * Math.PI) / 6.8) + 0.9) * 1.1,
  };
}
```

这四行里的每个数字都是调校出来的体感秘密：

- **上下起伏周期 `4.2 秒`、幅度 `±2.2 px`：** 4.2 秒呼吸一次大约是每分钟 14 次，刚好是成年人放松静止时的自然呼吸频率；对一张约 300 px 高的角色来说，上下移动 2.2 px 不到身高的 1%——你不会觉得她在“上下跳”，只会隐约感觉到她有生命。
- **左右微摆周期 `6.8 秒`、幅度 `±1.1°`：** 关键就在**周期故意跟 4.2 秒错开**！如果两条波都是 4.2 秒，角色会像机械节拍器一样永远画同一个小圆圈；错开成 `4.2` 与 `6.8`（再加上 `+ 0.9` 的起始偏移），组合出来的路径要将近两分半才会重复，视觉上就像真人在自然微调重心。

### 让她“站着”的两个必学 CSS 细节

1. **支点一定要放在脚底（`transform-origin: 50% 100%`）：**
   CSS 旋转的默认支点是图片正中央。如果你绕着腰部旋转角色，她看起来会像插在图钉上打转的纸板。只要在角色本体加上 [`transform-origin: 50% 100%`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/transform-origin)（水平 50%、垂直 100%，也就是最上面的实时演示里脚下那颗金色圆圈），她就会像双脚踩在地上、身体微微倾斜的人一样自然。
2. **脚底加一块“接触阴影”：**
   在角色脚下垫一个淡淡的椭圆径向渐变（`radial-gradient`）。没有阴影时，抠图图片像漂浮在半空的贴纸；加上阴影，她立刻就“站在”画面上了。如果想更讲究，还可以在角色吸气微微上浮时让阴影缩窄一点点。

至于切换动作时飘出来的浮尘、思考气泡（三个闪烁圆点）、打招呼星光或睡觉的 `zzz`，只要用几个普通的 `<span>` 搭配 CSS `@keyframes` 放在角色元素里面，就会自然跟着她一起摇摆，几乎不花性能。

## 步骤 5：让角色可以被拖拽与甩动

终于来到最有趣的交互部分：鼠标按住就能把她拖走，快速一甩再放手，她会像有重量一样倾斜、过冲、晃一两下再稳稳站好。这件事拆成两半：**接住拖拽（Pointer Events）** 与 **算出甩动手感（弹簧物理）**。

### 第一半：用 Pointer Events 一次搞定鼠标、手指与触控笔

以前写网页拖拽要同时监听 `mousedown / mousemove / mouseup` 和 `touchstart / touchmove / touchend` 两套事件，非常烦人。现代浏览器已经全面支持统一的 **[Pointer Events](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events)**（`pointerdown`、`pointermove`、`pointerup`、`pointercancel`），写一份代码就能同时支持鼠标、手机手指与触控笔。

其中最重要的一行是 [`setPointerCapture(event.pointerId)`](https://developer.mozilla.org/en-US/docs/Web/API/Element/setPointerCapture)：它会把这根指针“锁定”在角色元素上。就算用户甩鼠标甩得超快、光标早就飞出角色图片范围，角色依然能持续收到 `pointermove` 与 `pointerup`，绝不会发生“拖到一半卡住放不开”的惨剧：

```ts
let dragging: { id: number; startX: number; startY: number; samples: Array<{ x: number; t: number }> } | null = null;

el.addEventListener("pointerdown", (e) => {
  if (e.button !== 0 && e.pointerType === "mouse") return; // 只接鼠标左键或触控
  el.setPointerCapture(e.pointerId);                       // 锁定指针，移出范围也不脱手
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

  // 更新角色位置（写进 CSS 变量，见步骤 6）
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

注意我们在 `dragging.samples` 里顺手记下了最近 90 ms 的指针坐标与时间。为什么？因为角色倾斜的幅度**不该取决于你拖了多远，而该取决于你拖得多快**！想象你直立拿着一把雨伞往右快速一挥：伞柄往右走，伞顶因为惯性会往左倾。所以我们把水平速度（`px/ms`）乘上一个负数（`-14`），并限制在 `±16°` 之间，速度一出来，惯性倾斜就出来了。

### 第二半：放手时的惯性摆动与不倒翁重量感

当你放开鼠标时，如果用普通的 CSS `transition: transform 0.3s ease-out` 让倾斜角度归零，角色只会呆板地“慢慢转正”；但真实世界里一个站立的物体被推了一把，会像**不倒翁**或**橡皮筋**一样冲过头（overshoot），晃回来再慢慢静止。

写一个物理弹簧比你想的简单得多。它只有三个状态——**现在在哪（`value`）**、**动得多快（`velocity`）**、**想去哪里（`target`）**——加上两个调手感的旋钮：

- **`stiffness`（弹性 / 刚性 $k$）：** 橡皮筋有多紧。数字越大，拉回目标的力量越强。
- **`damping`（阻尼 / 摩擦力 $c$）：** 空气阻力有多大。数字越小越爱晃，数字越大越快停下来。

每一个时间步长，弹簧承受的加速度就是这条简短的公式（质量设为 1）：

$$
a = -k\,(x - x_{\text{target}}) - c\,v
$$

翻译成大白话就是：**“离目标越远，往目标拉的力越大；动得越快，拖慢它的阻力也越大。”** 完整的 TypeScript 代码加注释刚好不到 50 行：

```ts
export interface SpringState {
  readonly value: number;
  readonly velocity: number;
}

export interface SpringConfig {
  readonly stiffness: number;
  readonly damping: number;
}

/** 松软的钟摆手感：放手会过冲约 18%，约一秒内稳住 */
export const SWAY_SPRING: SpringConfig = { stiffness: 90, damping: 9 };
/** 稳健归位手感：放手后扎实滑回停靠点，几乎不回弹 */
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
    value += velocity * dt; // 再用“新速度”更新位置（半隐式欧拉法）
    remaining -= dt;
  }
  return { value, velocity };
}

/** 把水平拖拽速度（px/ms）转成倾斜角度，限制在 ±16° */
export function swayForVelocity(velocityX: number, maxDegrees = 16): number {
  const angle = -velocityX * 14;
  return Math.max(-maxDegrees, Math.min(maxDegrees, angle));
}
```

这里有两个很实用的防爆小细节（想看背后数学可读 Glenn Fiedler 的经典文章 [*Integration Basics*](https://gafferongames.com/post/integration_basics/)）：

1. **先算 `velocity`、再算 `value`：** 这个顺序叫做“半隐式欧拉法（Semi-implicit Euler）”，能保证弹簧不会凭空越晃越大直到飞出屏幕。
2. **用 `MAX_STEP_SECONDS = 1 / 30` 切分大步长：** 如果用户切换标签页一分钟后切回来，或者电脑突然卡顿了 200 ms，一口气算完会让数值炸掉；切成每段最多 33 ms 的小步，就彻底不会爆。

最棒的是：**呼吸的 `breath.sway` 也是直接加进同一个弹簧的 `target` 里。** 不管是待机呼吸、切换姿势的静止倾角，还是你突然抓起来乱甩，全部流过同一个弹簧，所以任何状态切换都不会有生硬的断层。

## 步骤 6：为什么写进 CSS 变量，而不是 React State？

如果你正在用 React、Vue 或 Svelte 开发网站，直觉可能会这样写：`const [sway, setSway] = useState(0)`，然后在动画循环里每秒调用 `setSway` 60 次。

**千万别这样做！** 原因非常单纯：

- 调用 `setState` 60 次／秒，代表你逼着框架每秒重新执行组件函数、比对虚拟 DOM、再把差异提交回浏览器 60 次。如果旁边刚好有 AI 聊天回复正在一个字一个字流式输出，整条主线程会被无谓的重绘拖慢。
- 相对地，浏览器渲染有四个阶段：**Style → Layout → Paint → Composite**。只要动画只改 `transform`（或 `opacity`），而且直接用 [`element.style.setProperty()`](https://developer.mozilla.org/en-US/docs/Web/API/CSSStyleDeclaration/setProperty) 写入 [CSS 自定义属性（CSS Variables）](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Cascading_variables/Using_custom_properties)，浏览器就能跳过布局与重绘，直接交给 GPU 合成器以 60 fps（甚至 120 fps）移动已经画好的图层（详见 web.dev 的 [Stick to compositor-only properties](https://web.dev/articles/stick-to-compositor-only-properties-and-manage-layer-count)）。

记住一条超好用的黄金法则：**决定页面上“有什么”（例如切换成思考姿势、显示或隐藏角色）用 React State；每秒更新 60 次只改变“在哪里”的动画，用 Ref 直接写 CSS 变量。**

驱动这个循环的时钟，则是浏览器原生的 [`requestAnimationFrame`](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame)——它会自动对齐屏幕刷新率（60 Hz / 120 Hz 都准）、在用户切到别的标签页时自动暂停省电，还会传入精确的时间戳：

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
    const seconds = Math.min(0.1, (now - last) / 1000); // 防止切标签页回来暴冲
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
  return () => cancelAnimationFrame(frame); // 组件卸载或换姿势时务必清理！
}, [animated, active, action, tilt, dragMotion, motion]);
```

搭配的 CSS 规则干净利落，而且在停止动画时把 [`will-change`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/will-change) 还原为 `auto`，不白白占用 GPU 显存：

```css
.companion-figure {
  position: absolute;
  left: 0;
  transform: translateY(var(--companion-bob, 0px)) rotate(var(--companion-sway, 0deg));
  transform-origin: 50% 100%; /* 支点锁在脚底中央 */
  will-change: transform;
}

.companion-stage:not(.is-animated) .companion-figure {
  will-change: auto;
}
```

## 步骤 7：无障碍（`prefers-reduced-motion` 与键盘控制）与实现清单

一个会动、会拖拽的角色很有趣，但对部分容易晕动或偏好安静画面的用户来说，关不掉的持续动态反而会造成不适。做好无障碍其实只要补上三件小事：

1. **尊重系统的 [`prefers-reduced-motion`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion)：**
   在 JavaScript 检测 `window.matchMedia("(prefers-reduced-motion: reduce)")`，并与站内自己的三档设置（`full` / `reduced` / `off`）合并：

   ```ts
   export function effectiveMotion(preference: CompanionMotion, systemReduced: boolean): CompanionMotion {
     if (preference === "off") return "off";
     return systemReduced ? "reduced" : preference;
   }
   ```

   只要不是 `full`，就停止 `requestAnimationFrame` 循环、停在每个姿势的第 1 帧、关掉装饰特效，**但依然保留姿势切换**（因为“正在思考”或“完成了”是重要状态信息，不是纯装饰）。就像文章顶部的演示，若系统开启减少动态，我们会让她静止，同时附一个“仍然播放动画”按钮把选择权交还给用户。

2. **补上键盘交互：**
   给角色容器加上 `tabindex="0"` 与清晰的 `aria-label`，监听 `ArrowLeft` / `ArrowRight` 方向键送出一段短暂的模拟甩动速度（`vx`），让不用鼠标的键盘用户也能体验弹簧摆动。

3. **清楚这套做法的天花板：**
   单张立绘的平移与旋转属于**刚体变换**。在小角度（`±16°` 以内）时大脑会脑补成重心转移；如果超过 `30°`，她就会看起来像一张歪掉的贴纸。当你的产品真的需要头部转动、眨眼、口型对白或关节弯曲时，再升级到 [Live2D Cubism](https://www.live2d.com/en/) 或 [Spine](https://esotericsoftware.com/)；而如果你不想自己维护弹簧物理，也可以直接使用语汇完全相通的 [Motion](https://motion.dev/)、[React Spring](https://www.react-spring.dev/) 或 [GSAP](https://gsap.com/)。

### 实现清单：照着做就能上线

- [ ] **素材准备：** 采用单张完整抠图立绘（AVIF/WebP，不必切身体部件）；常驻动作准备 3 张像素对齐微动帧，其余动作 1 张即可。
- [ ] **声明管理：** 用角色专属的 `manifest.json` 定义各动作的 `frames`、`fps`、`loop` 与 `pingpong`，不把帧数写死。
- [ ] **防闪烁切换：** 换姿势前先用 `img.decode()` 解码完成，再通过透明度交叉淡化切换。
- [ ] **不挡点击的浮动层：** 外层 `.companion-layer` 设 `position: fixed; inset: 0; pointer-events: none;`，内层 `.companion` 设 `position: fixed; pointer-events: auto; touch-action: none;`。
- [ ] **呼吸与支点：** 用两条周期错开的小正弦波（`4.2s` 与 `6.8s`）做出呼吸起伏与微摆；`transform-origin` 设在脚底 `50% 100%` 并垫上接触阴影。
- [ ] **拖拽与弹簧：** 用 Pointer Events（加 `setPointerCapture`）统一处理鼠标与触控，把拖拽速度喂给半隐式欧拉法的阻尼弹簧并限制 `dt <= 1/30` 与最大角度 `±16°`。
- [ ] **零重绘性能：** 单一 `requestAnimationFrame` 循环直接写入 CSS 变量，只动画 `transform`，不在每帧触发框架重渲染；隐藏或离开视口时暂停。
- [ ] **无障碍到位：** 检测 `prefers-reduced-motion: reduce` 并支持键盘操作。

## 参考资料

- [Apsor Archive（GitHub）](https://github.com/AlexTrinityBlock/apsor-archive) — 浮动馆员完整源码：[`manifest.json`](https://github.com/AlexTrinityBlock/apsor-archive/blob/main/frontend/public/companions/vellum/manifest.json)、[`companion.css`](https://github.com/AlexTrinityBlock/apsor-archive/blob/main/frontend/src/app/companion/companion.css) 与 [`frontend/src/app/companion/`](https://github.com/AlexTrinityBlock/apsor-archive/tree/main/frontend/src/app/companion)。
- [MDN: `pointer-events`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/pointer-events) 与 [`touch-action`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/touch-action) — 透明浮动层穿透与手机拖拽防滚动。
- [MDN: Pointer events](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events) 与 [`Element.setPointerCapture()`](https://developer.mozilla.org/en-US/docs/Web/API/Element/setPointerCapture) — 统一处理鼠标、手指与触控笔拖拽。
- [MDN: `requestAnimationFrame`](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame) 与 [`HTMLImageElement.decode()`](https://developer.mozilla.org/en-US/docs/Web/API/HTMLImageElement/decode) — 同步屏幕刷新率与无闪烁切换帧。
- [MDN: Using CSS custom properties](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Cascading_variables/Using_custom_properties)、[`CSSStyleDeclaration.setProperty()`](https://developer.mozilla.org/en-US/docs/Web/API/CSSStyleDeclaration/setProperty)、[`transform-origin`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/transform-origin) 与 [`will-change`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/will-change)。
- [MDN: `prefers-reduced-motion`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion) — 尊重操作系统的减少动态偏好。
- [web.dev: Stick to compositor-only properties](https://web.dev/articles/stick-to-compositor-only-properties-and-manage-layer-count) — 为什么只改 `transform` 与 `opacity` 能在 GPU 顺畅跑满 60 fps。
- [Glenn Fiedler, "Integration Basics"](https://gafferongames.com/post/integration_basics/) — 显式与半隐式欧拉法在弹簧物理上的稳定度比较。
- [Wikipedia: Sprite (computer graphics)](https://en.wikipedia.org/wiki/Sprite_(computer_graphics))、[Limited animation](https://en.wikipedia.org/wiki/Limited_animation) 与 [Twelve basic principles of animation](https://en.wikipedia.org/wiki/Twelve_basic_principles_of_animation)。

<p class="mfig-source-note"><strong>主要原始出处总整理：</strong>项目源码 <a href="https://github.com/AlexTrinityBlock/apsor-archive">AlexTrinityBlock/apsor-archive</a> · 角色清单 <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/frontend/public/companions/vellum/manifest.json">vellum/manifest.json</a> · 浮动层样式 <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/frontend/src/app/companion/companion.css">companion.css</a> · 浏览器规范 <a href="https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/pointer-events">MDN pointer-events</a>、<a href="https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/touch-action">MDN touch-action</a>、<a href="https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events">MDN Pointer Events</a>、<a href="https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame">MDN requestAnimationFrame</a> · 物理积分参考 <a href="https://gafferongames.com/post/integration_basics/">Integration Basics</a>。</p>
