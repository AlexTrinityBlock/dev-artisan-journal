---
title: "Plexus 星座连线背景 vs 节点链接图：拆解纯 CSS + SVG 互动星座动画"
description: "一次理清装饰性 Plexus（节点连线）／Constellation（星座连线）背景与数据驱动节点链接图（Node-link Diagram）的差异，并逐行拆解零依赖纯 CSS + SVG 星座动画的 pathLength、oklab 渐变、交错延迟与无障碍动态设计。"
pubDate: 2026-12-23T08:30:00+01:00
category: "Design"
tags: ["SVG 动画", "CSS 设计", "动态设计", "网页设计", "无障碍设计", "色彩理论", "数据可视化"]
keywords: ["Plexus 背景", "Constellation 星座连线", "Network Mesh 网络网格", "节点链接图差异", "Node-link Diagram", "Network Graph 网络图", "SVG pathLength 1", "stroke-dasharray 1.25", "stroke-dashoffset 动画", "CSS 自定义属性交错延迟", "oklab 线性渐变", "prefers-reduced-motion SVG", "纯 CSS hover 路径亮起", "drop-shadow 光晕", "replaceWith cloneNode 重播", "animation-fill-mode backwards", "aria-hidden 装饰性 SVG", "focus-visible 键盘焦点", "cubic-bezier 缓动曲线", "零依赖 SVG 动画示例"]
author: "Alex Trinity"
featured: false
readTime: "9 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "编辑封面图，呈现发光翠绿 Plexus 星座连线 SVG 网格、分层空心节点与 hover 高亮查询路径"
---

# Plexus 星座连线背景 vs 节点链接图：拆解纯 CSS + SVG 互动星座动画

在许多科技产品首页或 AI 网站的英雄区块背后，你一定见过那种由细线与发光圆点交织而成的几何网格。中文常统称为“点线背景”，但在前端设计与数据可视化领域，这类图形其实分成两种截然不同的用途与名称：

- **纯装饰背景风格**（坐标为美感编排，没有真实数据意义）：**Plexus**（节点连线）、**Constellation**（星座连线）或 **Network Mesh**（网络网格）。
- **数据驱动可视化**（每个圆点与连线代表真实实体与关联）：**Node-link Diagram**（节点链接图）或 **Network Graph**（网络图）。

动手写代码前先分清这两者非常重要。装饰性的 **Plexus** 适合用轻量的 **SVG**（Scalable Vector Graphics，可缩放矢量图形）搭配纯 **CSS**（Cascading Style Sheets，层叠样式表）实现，并对屏幕阅读器隐藏；而真正的 **Network Graph** 则需要语义标签、布局算法与可操作性。

<p class="mfig-source-note"><span class="mfig-source-label">参考规范来源</span> <a href="https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Attribute/pathLength" target="_blank" rel="noopener noreferrer">pathLength - SVG | MDN</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Attribute/stroke-dasharray" target="_blank" rel="noopener noreferrer">stroke-dasharray - SVG | MDN</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/color_value/oklab" target="_blank" rel="noopener noreferrer">oklab() - CSS | MDN</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion" target="_blank" rel="noopener noreferrer">prefers-reduced-motion - CSS | MDN</a></p>

---

## 直接体验实时星座动画

将鼠标移入（或轻触）下方画布，观察高亮查询路径如何由左至右依次点亮。点击按钮即可重播开场逐笔画线动画，或切换浅色／深色翠绿 `oklab` 主题。

<section class="plx-lab" data-lang="zh-hans" aria-label="互动式 Plexus 星座连线 SVG 实验室"><noscript>请开启 JavaScript 以操作实时 SVG 星座连线动画。</noscript></section>
<script src="/js/plexus-constellation-demo.js" defer></script>

---

## 1. 归一化 SVG 画线动画（`pathLength="1"`）

一般来说，要让 SVG 线条做出“一笔一笔画出来”的效果，常得用 JavaScript 调用 `getTotalLength()` 去测量每条线与每个圆的像素周长；图形只要一多，维护成本立刻飙升。

这份示例直接在每个 `<line>` 与 `<circle>` 写上 `pathLength="1"`，把所有几何图形的长度**归一化（Normalize）**为虚拟长度 `1`，完全不用 JS 测量长度：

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

### 为什么用 `1.25` 而不是刚好的 `1`？

你可以把 `stroke-dasharray` 想成“把实线改成一段墨水加上一段空白”，而 `stroke-dashoffset` 则是把那段墨水往起点外面推开。理论上长度 `1` 就能把线完全藏起来，但实际在浏览器渲染时，**次像素四舍五入、抗锯齿与较粗的描边宽度**（例如 `.kg-qn` 的 `stroke-width: 2.5`）可能会让端点露出一粒微小残影。多留 25% 的缓冲（`1.25`）就能确保平常绝对干净隐藏，移入时推回 `0` 又刚好完整亮起。

---

## 2. 纯 CSS 交错动画编排（Custom Properties + `calc()`）

不需要 `requestAnimationFrame` 或计时器循环，这份动画只靠 HTML 行内传入三个数值型 **CSS 自定义属性**（`--d` 延迟毫秒、`--t` 画线时间、`--i` hover 步骤顺序）：

```html
<!-- 底层网格连线：240ms + 29ms 启动，花 240ms 画完 -->
<line class="kg-e kg-e--fld" pathLength="1" style="--d:29;--t:240" x1="497.2" y1="104.2" x2="553.9" y2="125.7"/>
<!-- 主节点与外圈光环 (486, 100)：扩散起点 (--d:0) -->
<circle class="kg-n kg-halo" pathLength="1" style="--d:0" cx="486" cy="100" r="15"/>
<circle class="kg-n kg-n1 kg-n--acc" pathLength="1" style="--d:0" cx="486" cy="100" r="9"/>
```

CSS 再用 `calc()` 把无单位数字转成毫秒：

```css
.kg { animation: kg-fade 400ms var(--ease) backwards; }
.kg-n { animation: kg-draw 360ms var(--ease) calc(120ms + var(--d) * 1ms) backwards; }
.kg-halo { animation-duration: 480ms; animation-delay: calc(300ms + var(--d) * 1ms); }
.kg-e { animation: kg-draw calc(var(--t) * 1ms) var(--ease) calc(240ms + var(--d) * 1ms) backwards; }
```

让开场动感看起来像“能量扩散”而不是生硬出现的两个关键：

1. **`animation-fill-mode: backwards`**：在线条还没轮到出场（等待延迟期间）就先套用 `from` 关键帧（`stroke-dashoffset: 1.25`）。少了它，所有线条会在第 0 毫秒先闪出来再消失重画。
2. **由主节点向外辐射的时序**：右侧主节点 `(486, 100)` 的 `--d: 0`，光环在 `300ms` 展开，邻近连线从 `--d: 29` 一路推向 `--d: 185`，最左侧尾端在 `--d: 936` 收尾。

---

## 3. 三层 SVG 结构拆解

全部 47 个矢量元素都放在同一个 `viewBox="80 5 500 200"`（`min-x min-y width height`，宽高比 `5:2`）内，并刻意拆成三个 `<g>` 图层控制绘制顺序：

- **第 1 层 — 主集群（`.kg-a`）**：包含 **7 条** `.kg-e--fld` 细连线与 **7 个** 圆形（`(486, 100)` 处由 `.kg-halo` 与 `.kg-n1.kg-n--acc` 双圈叠合，外加 1 个 `.kg-n2` 与 4 个 `.kg-n3`）。
- **第 2 层 — 场域与骨干网格（`.kg-f`）**：包含 **14 条** 连线（10 条 `1px` 的 `.kg-e--fld` 与 4 条 `1.25px` 的 `.kg-e--rel` 骨干连线）以及 **12 个** 圆形（`(360, 64)` 处另一组光环＋主节点、1 个 `.kg-n1`、2 个 `.kg-n2` 与 7 个 `.kg-n3`）。两层合计 **21 条底层连线**与 **19 个圆形**（分布在 17 个独立坐标点）。
- **第 3 层 — 互动查询覆盖层（`.kg-q.kg-q--full`）**：包含 **3 条** `.kg-qe`（`--i:0..2`）与 **4 个** `.kg-qn`（`--i:0..3`），精准叠在底层之上，串联 `(218, 140) → (292, 104) → (360, 64) → (486, 100)` 这条高亮路径。

<figure class="mfig">
  <img src="/images/plexus-constellation-svg/fig01-constellation-layers.zh-hans.svg" alt="单色编辑图解，将 SVG 星座图拆解为三层：.kg-a 主集群（7 边 7 圆）、.kg-f 场域与骨干网格（14 边 12 圆）以及 .kg-q hover 查询覆盖层（3 边 4 圆）" loading="lazy" />
  <figcaption>图 1 — 星座动画的三层 SVG 解构图（<code>viewBox="80 5 500 200"</code>）。将静态底层（<code>.kg-a</code> + <code>.kg-f</code>，共 21 条边／19 个圆）与互动覆盖层（<code>.kg-q</code>，3 条边／4 个节点）分离，可以在不修改底层属性或重绘网格的前提下，干净地亮起指定路径。</figcaption>
</figure>

---

## 4. 感知色彩与主题变量（`oklab` 渐变）

浅色薄荷与深色翠绿两套主题之间，只需切换 `:root` 上的 `.dark` 类即可完成所有颜色、透明度与光晕替换：

```css
:root {
  --bg: linear-gradient(160deg in oklab, #EEFBF6 0%, #fff 100%);
  --edge: #6FD6B4; --rel: #33C09B; --node: #068667; --accent: #006750;
  --halo: #6FD6B4; --path: #068667;
  --edge-o: 1; --rel-o: 1; --node-o: 1; --halo-o: 1;
  --glow: none; --ui: #006750;
  --ease: cubic-bezier(.2,.8,.2,1);
  --ease-in: cubic-bezier(.4,0,1,1);
}
:root.dark {
  --bg: linear-gradient(120deg in oklab, #075A48 0%, #006750 50%, #068667 100%);
  --edge: #A8E8D2; --rel: #D7F5EA; --node: #D7F5EA; --accent: #fff;
  --halo: #6FD6B4; --path: #A8E8D2;
  --edge-o: .4; --rel-o: .6; --node-o: .85; --halo-o: .6;
  --glow: drop-shadow(0 0 5px #6FD6B4); --ui: #fff;
}
```

这里有三个实用的细节：

- **为什么指定 `in oklab` 而非默认 sRGB？** 传统 **sRGB**（Standard Red Green Blue）渐变只做数值线性插值，跨色相时中段容易变脏变灰；**Oklab** 是符合人眼视觉感知的色彩空间，能让 `#EEFBF6 → #fff` 与 `#075A48 → #006750 → #068667` 的亮度与彩度过渡都更干净通透。
- **保留十六进制回退值**：`background: #EEFBF6; background: var(--bg);` 让不支持 `in oklab` 的旧版浏览器仍能显示柔和薄荷底色，不会退回死白。
- **浅色无滤镜、深色用 `drop-shadow`**：`box-shadow` 只会替 SVG 外框画出矩形阴影，而 `filter: drop-shadow(0 0 5px #6FD6B4)` 会沿着实际的线条与圆圈描边发光。浅色设为 `--glow: none` 避免白底显脏，深色则营造通透的微光感。

---

## 5. 互动路径高亮与两行重播技巧

鼠标移入 `.stage` 时，`:is()` 选择器会一次启动查询层所有节点与连线：

```css
.stage:hover :is(.kg-qe, .kg-qn) { stroke-dashoffset: 0; }

/* 非对称进出过渡 */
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

这组 CSS 刻意设计了**非对称的进出节奏**：

- **移入时**：4 个节点（`--i: 0, 1, 2, 3`）每隔 `170ms` 依次亮起，连线则在起点节点后 `90ms` 跟上（`90ms + --i * 170ms`），视觉上会形成清晰的“由左向右传导”方向感。
- **移开时**：回到基础规则且没有延迟，所有 7 个查询元素在 `160ms ease-in` 内同步利落收回，操作体感毫不拖泥带水。

### 干净重播 CSS `@keyframes` 的两行写法

```js
document.getElementById('replay').onclick = function () {
  var s = document.querySelector('.kg');
  s.replaceWith(s.cloneNode(true));
};
```

在同一个事件循环内“移除再加回 class”通常不会重启 CSS 动画，因为浏览器会合并样式计算。使用 `s.replaceWith(s.cloneNode(true))` 直接以深拷贝节点替换原 `<svg>`，等同建立全新的 **DOM**（Document Object Model，文档对象模型）子树，保证动画稳定从 `t = 0` 重头播放，完全不需要 `void s.offsetWidth` 这类强制回流技巧。

---

## 6. 无障碍与动态安全设计

背景动画最容易踩到的坑，是忽略前庭觉敏感用户或让屏幕阅读器念出一堆无意义图形。这份示例一次做好三项 **WCAG**（Web Content Accessibility Guidelines，网页内容无障碍指南）防护：

- **主动尊重减弱动态（`@media (prefers-reduced-motion: no-preference)`）**：与其默认全部会动再补写关闭规则，这里直接把所有开场 `@keyframes` 与鼠标 `transition` 包进 `no-preference` 条件里。开启系统“减少动态效果”的用户，会直接看到清晰静止的星座图。
- **屏幕阅读器静音（`aria-hidden="true" focusable="false"`）**：加上 `aria-hidden="true"` 让辅助技术跳过这 47 个纯装饰线条与圆圈，`focusable="false"` 则避免旧浏览器把它变成多余的 Tab 键停靠点。
- **明确的键盘焦点外框（`:focus-visible`）**：按钮套用 `outline: 3px solid var(--halo); outline-offset: 2px;`，让键盘用户获得醒目的翠绿焦点环，同时不影响鼠标点击外观。

---

## 7. 装饰性 Plexus vs 数据驱动 Node-Link Diagram

虽然两者在视觉上都由“点与线”构成，选错技术工具会让性能或可读性大打折扣。动工前可以先对照这张比较图与表格：

<figure class="mfig">
  <img src="/images/plexus-constellation-svg/fig02-plexus-vs-network-graph.zh-hans.svg" alt="单色编辑比较图，左侧为装饰性 Plexus Constellation 星座连线背景，右侧为数据驱动的 Node-link Diagram Network Graph 节点链接图，比较坐标来源、语义、渲染技术与无障碍处理" loading="lazy" />
  <figcaption>图 2 — 装饰性 <strong>Plexus / Constellation</strong> 网格（固定美感坐标、<code>aria-hidden="true"</code>）与数据驱动 <strong>Node-link Diagram / Network Graph</strong>（依真实数据计算布局、具互动标签与替代文字）的架构差异。</figcaption>
</figure>

| 比较项目 | Plexus / Constellation / Network Mesh | Node-Link Diagram / Network Graph |
| :--- | :--- | :--- |
| **核心目的** | 营造氛围、强化视觉层次与科技感 | 呈现真实实体之间的关联、路径或分群 |
| **坐标来源** | 手动编排或固定种子随机分布 | 力导向（Force-directed）、分层式或放射状算法 |
| **数据语义** | 无（线条长短与连接不代表真实数据） | 有（权重、方向、度数、类别） |
| **无障碍处理** | 对屏幕阅读器隐藏（`aria-hidden="true"`） | 需提供 `role="img"`、`<title>`、键盘操作或数据表备选 |
| **常见元素数量** | 少量（约 `20–100` 个 SVG 图元） | 中至大量（`100–50,000+` 个节点与边） |
| **建议技术栈** | 行内 **SVG + 纯 CSS**（或轻量 Canvas） | **D3.js**、**ECharts**、**Cytoscape.js**、**Canvas** 或 **WebGL** |

---

## 8. 专有名词与缩写速查表

| 名词／缩写 | 白话说明 |
| :--- | :--- |
| **Plexus / Constellation / Network Mesh** | 以点与细线交织而成的装饰性网格背景，分别译作“节点连线”、“星座连线”、“网络网格”。 |
| **Node-link Diagram / Network Graph** | 数据可视化中的“节点链接图／网络图”，圆点代表实体、连线代表真实关系。 |
| **SVG** | *Scalable Vector Graphics*（可缩放矢量图形），以 XML 描述几何图形，在任何分辨率下都锐利无锯齿。 |
| **CSS** | *Cascading Style Sheets*（层叠样式表），负责布局、色彩、过渡与关键帧动画。 |
| **HTML** | *HyperText Markup Language*（超文本标记语言），负责构建网页文档与行内 `<svg>` 结构。 |
| **DOM** | *Document Object Model*（文档对象模型），浏览器在内存中建立的 HTML／SVG 节点树。 |
| **viewBox** | SVG 属性（`min-x min-y width height`），用来定义内部坐标视窗，让矢量图形能等比例缩放到任意尺寸。 |
| **pathLength** | SVG 属性，可将图形路径长度归一化为指定数值（本例为 `1`），让所有线条共用同一套 CSS 动画公式。 |
| **stroke-dasharray** | SVG／CSS 属性，用来设置描边“实线段与空白段”的循环长度。 |
| **stroke-dashoffset** | 虚线样式沿路径偏移的距离；从 `1.25` 过渡到 `0` 就能模拟一笔画出的效果。 |
| **oklab** | CSS 支持的感知均匀色彩空间（`in oklab`），渐变过渡比传统 sRGB 更不易混出脏灰中段。 |
| **sRGB** | *Standard Red Green Blue*，网页传统默认色彩空间，跨色相渐变的亮度变化较不均匀。 |
| **cubic-bezier** | 用四个控制点定义加速度曲线的 CSS 缓动函数，让动画起收更自然。 |
| **`:is()`** | CSS 伪类选择器，可精简合并多组选择器（例如 `:is(.kg-qe, .kg-qn)`）。 |
| **prefers-reduced-motion** | CSS 媒体查询，用来检测用户是否在操作系统开启“减少动态效果”。 |
| **ARIA（`aria-hidden`）** | *Accessible Rich Internet Applications*（无障碍辅助属性）；设为 `aria-hidden="true"` 可让屏幕阅读器忽略纯装饰图形。 |
| **WCAG** | *Web Content Accessibility Guidelines*（网页内容无障碍指南），国际通用的无障碍设计标准。 |
| **GPU／Compositor** | 图形合成管线；动画 `opacity` 与 `transform` 最省性能，而大面积 SVG 的 `filter: drop-shadow` 则应适度控制。 |
| **IIFE** | *Immediately Invoked Function Expression*（立即执行函数表达式），常用来隔离互动脚本变量，避免污染全局环境。 |

---

## 9. 最小 3 节点新手版（免 JS，刚学 CSS 也能秒懂）

第 10 节的完整版有 47 个图元，刚接触 CSS 的朋友第一眼容易觉得复杂。先把下面这段 **约 28 行、零 JavaScript** 的 `mini.html` 保存并用浏览器打开——它只用 **3 个空心圆 + 2 条连线**，就能跑出完全相同的手绘动画核心原理：

```html
<!doctype html>
<html lang="zh-Hans">
<meta charset="utf-8">
<style>
  svg { width: 320px; background: #eefbf6; border-radius: 12px; }
  line, circle { fill: none; stroke: #068667; stroke-width: 2; }

  /* 1. 把线整条藏在空白段里，再用动画慢慢拉出来 */
  .draw {
    stroke-dasharray: 1;   /* 配合 pathLength="1"：实线长 1、空白长 1 */
    stroke-dashoffset: 1;  /* 偏移 1，一开始刚好完全看不见 */
    animation: show 0.6s ease forwards;
    animation-delay: var(--d, 0s); /* 每个元素各自晚几秒出场 */
  }
  @keyframes show { to { stroke-dashoffset: 0; } } /* 推回 0 = 画完 */

  /* 2. 鼠标移上去，整组变深绿加粗 */
  svg:hover .draw { stroke: #006750; stroke-width: 3; transition: 0.25s; }
</style>

<svg viewBox="0 0 240 100">
  <!-- 3 个空心节点 -->
  <circle class="draw" pathLength="1" style="--d:0s"   cx="40"  cy="50" r="8" />
  <circle class="draw" pathLength="1" style="--d:0.3s" cx="120" cy="25" r="10" />
  <circle class="draw" pathLength="1" style="--d:0.6s" cx="200" cy="60" r="7" />

  <!-- 2 条连线（端点已退开圆半径，不穿过圆心） -->
  <line class="draw" pathLength="1" style="--d:0.15s" x1="48"  y1="47" x2="110" y2="28" />
  <line class="draw" pathLength="1" style="--d:0.45s" x1="129" y1="29" x2="193" y2="57" />
</svg>
```

### 拆解 4 个 CSS 新手必懂小观念

1. **`pathLength="1"` — 把每条线都当成刚好 1 米长。** 不用自己算圆周长或斜线距离，只要加上 `pathLength="1"`，所有圆形和直线就能共用同一组 CSS 动画数字：

   ```css
   /* 没有 pathLength="1" 时，长线可能画不完；加上后，1 永远代表整条 100% */
   .draw { stroke-dasharray: 1; stroke-dashoffset: 1; }
   ```

2. **`stroke-dasharray` + `stroke-dashoffset` — 在虚线上滑动遮罩。** 想象一条长度 `1` 的实线后面接着长度 `1` 的空白，我们先把整条往旁边移开，让画面只剩下空白段，再用动画拉回来：

   ```css
   stroke-dashoffset: 1;   /* 100% 隐藏（停在空白段） */
   stroke-dashoffset: 0.5; /* 只画一半（改写 @keyframes 试试看！） */
   stroke-dashoffset: 0;   /* 100% 画完（实线完全现身） */
   ```

3. **`--d` CSS 自定义变量 — 给每个元素发一张入场号码牌。** 所有圆点和线条共用同一段 `.draw` 动画，只要各自填上不同的 `--d`，就能排队依序出场：

   ```html
   <!-- 把 0.3s 改成 1s，中间那颗圆点就会多等 1 秒才出现 -->
   <circle class="draw" pathLength="1" style="--d:1s" cx="120" cy="25" r="10" />
   ```

4. **`svg:hover .draw` — 鼠标碰到外框，里面的线条一起变色。** 你不必辛苦瞄准只有 2px 细的线，只要光标进入整张 `<svg>` 范围，底下的 `.draw` 元素都会同步变色加粗：

   ```css
   /* 把 #006750 改成 #d946ef、3 改成 4，立刻看到霓虹划过效果 */
   svg:hover .draw { stroke: #d946ef; stroke-width: 4; transition: 0.25s; }
   ```

### 想自己玩？先改这 3 个数字就够

| 想改的效果 | 对应位置 | 试试看这样改 |
| :--- | :--- | :--- |
| **换颜色** | `#068667`（线条与圆圈的 `stroke`） | 改成 `#2563eb` 科技蓝或 `#e11d48` 玫瑰红 |
| **改速度与顺序** | `0.6s`（画线时间）与 `--d`（延迟） | `0.6s` → `0.25s` 更利落，或把 `--d` 间隔拉宽到 `0.5s` |
| **改粗细与大小** | `stroke-width: 2` 与圆半径 `r` | 把 `stroke-width` 调成 `3`，或将 `r="10"` 放大成 `r="14"` |

> **上线小提醒：** 看懂这个新手版之后，正式用于网站背景时，记得像第 10 节一样把动画包进 `@media (prefers-reduced-motion: no-preference)`，并在 `<svg>` 补上 `aria-hidden="true" focusable="false"` 照顾无障碍体验。

---

## 10. 完整单文件 HTML / CSS / SVG / JS 代码

以下代码完全自包含，零外部依赖。直接复制存成 `constellation.html`，用浏览器打开即可看到相同效果：

```html
<!DOCTYPE html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>星座圖</title>
<style>
/* 顏色：改這裡就能換配色 */
:root {
  --bg: linear-gradient(160deg in oklab, #EEFBF6 0%, #fff 100%);
  --edge: #6FD6B4; --rel: #33C09B; --node: #068667; --accent: #006750; --halo: #6FD6B4; --path: #068667;
  --edge-o: 1; --rel-o: 1; --node-o: 1; --halo-o: 1; --glow: none; --ui: #006750;
  --ease: cubic-bezier(.2,.8,.2,1); --ease-in: cubic-bezier(.4,0,1,1);
}
:root.dark {
  --bg: linear-gradient(120deg in oklab, #075A48 0%, #006750 50%, #068667 100%);
  --edge: #A8E8D2; --rel: #D7F5EA; --node: #D7F5EA; --accent: #fff; --halo: #6FD6B4; --path: #A8E8D2;
  --edge-o: .4; --rel-o: .6; --node-o: .85; --halo-o: .6; --glow: drop-shadow(0 0 5px #6FD6B4); --ui: #fff;
}
html, body { height: 100%; margin: 0; }
body { display: grid; place-items: center; overflow: hidden; background: #EEFBF6; background: var(--bg); }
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

<p class="mfig-source-note"><span class="mfig-source-label">参考规范与技术文档</span> <a href="https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Attribute/pathLength" target="_blank" rel="noopener noreferrer">pathLength - SVG | MDN</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Attribute/stroke-dasharray" target="_blank" rel="noopener noreferrer">stroke-dasharray - SVG | MDN</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Attribute/stroke-dashoffset" target="_blank" rel="noopener noreferrer">stroke-dashoffset - SVG | MDN</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Cascading_variables/Using_CSS_custom_properties" target="_blank" rel="noopener noreferrer">Using CSS custom properties - CSS | MDN</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/animation-fill-mode" target="_blank" rel="noopener noreferrer">animation-fill-mode - CSS | MDN</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/color_value/oklab" target="_blank" rel="noopener noreferrer">oklab() - CSS | MDN</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/filter-function/drop-shadow" target="_blank" rel="noopener noreferrer">drop-shadow() - CSS | MDN</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/easing-function/cubic-bezier" target="_blank" rel="noopener noreferrer">cubic-bezier() - CSS | MDN</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Selectors/:is" target="_blank" rel="noopener noreferrer">:is() - CSS | MDN</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Selectors/:focus-visible" target="_blank" rel="noopener noreferrer">:focus-visible - CSS | MDN</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion" target="_blank" rel="noopener noreferrer">prefers-reduced-motion - CSS | MDN</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-hidden" target="_blank" rel="noopener noreferrer">aria-hidden - ARIA | MDN</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/API/Element/replaceWith" target="_blank" rel="noopener noreferrer">Element: replaceWith() method - Web APIs | MDN</a> · <a href="https://www.w3.org/TR/WCAG22/" target="_blank" rel="noopener noreferrer">Web Content Accessibility Guidelines (WCAG) 2.2 - W3C</a></p>
