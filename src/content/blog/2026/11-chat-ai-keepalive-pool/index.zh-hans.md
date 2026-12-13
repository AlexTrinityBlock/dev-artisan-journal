---
title: "聊天AI发起连接意外的慢?"
description: "HTTP/1.1 Keep-Alive 本来就是默认功能，为什么你的聊天 AI 却每次回复都卡顿？带你揪出每次请求重建 HTTPX / OpenAI() Client 的隐形延迟元凶，附上连接时序图、互动延迟模拟器与正确连接池写法。"
pubDate: 2026-11-30T05:09:00+01:00
category: "AI"
tags: ["HTTP", "Python", "HTTPX", "OpenAI", "Latency", "Performance"]
keywords: ["HTTP/1.1 Keep-Alive", "HTTPX 连接池", "AsyncOpenAI", "LLM 延迟优化", "TLS 握手开销", "分布式系统", "Python Asyncio", "Production AI", "资深后端架构", "AI 工程师"]
featured: false
author: "Alex.Hsiao"
readTime: "6 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "单色编辑风格架构封面图，对比左侧每次请求新建 httpx.AsyncClient 重复执行 TCP 与 TLS 握手并造成 TIME_WAIT 堆积，与右侧启动创建单一 AsyncOpenAI 连接池并复用 Keep-Alive Socket 降低首字延迟"
---

# 聊天AI发起连接意外的慢?

对接 LLM API 做聊天机器人时，很多人遇过这种诡异体感：模型本身的流式输出明明很快，但**每发出去一句话，总是先愣住 200 到 500 毫秒才开始蹦出第一个字**。第一时间大家往往怀疑模型变慢、Prompt 太长，或是云端网络拥堵——但实战中，元凶常常是你自己在代码里「每说完一句话就主动挂电话」。

<p class="mfig-source-note"><span class="mfig-source-label">官方原文来源</span> <a href="https://www.rfc-editor.org/rfc/rfc9112.html#section-9.3">RFC 9112 §9.3（HTTP/1.1 Persistent Connections）</a> · <a href="https://www.python-httpx.org/advanced/clients/">HTTPX 官方文档：Clients 与连接池</a> · <a href="https://www.python-httpx.org/advanced/resource-limits/">HTTPX 官方文档：Resource Limits</a> · <a href="https://github.com/openai/openai-python">OpenAI 官方 Python SDK（GitHub）</a> · <a href="https://github.com/openai/openai-python#managing-http-resources">OpenAI SDK：Managing HTTP Resources</a></p>

## 1. HTTP/1.1 的 Keep-Alive 本来就是默认功能

很多人以为「要维持长连接」得另外写复杂配置，其实刚好相反。早在 1997 年 HTTP/1.1 发布（RFC 2068 → RFC 2616 → 现行 [RFC 9112 §9.3](https://www.rfc-editor.org/rfc/rfc9112.html#section-9.3)）起，**持久连接（Persistent Connections / Keep-Alive）就是标准默认行为**。

只要客户端和服务器没有明确发送 `Connection: close`，同一条 TCP＋TLS 连接就会保持开启，下一笔 HTTP 请求直接沿用现成通道，完全不需要重新握手。浏览器加载网页、图片和 API 时，一直都是靠这套机制迅速完成几十次请求的。

## 2. 为什么你的 AI 聊天程序反而每次都很慢？

既然协议默认就会复用连接，为什么很多 Python 聊天后端每次调用 LLM 还是慢半拍？因为**代码自己亲手把连接关掉了**。

最常见的写法就是在 API 处理函数里每次都包一层 `async with httpx.AsyncClient() as client:`。一旦离开 `async with` 代码块，这个临时 Client 就会立刻把底层连接池清空关闭。于是用户的每一轮对话，都被迫重跑一次完整的 **TCP 三次握手（1 RTT）＋ TLS 1.3 握手（1 RTT，若是 TLS 1.2 甚至要 2 RTT）**，把宝贵的时间白白烧在首字延迟（TTFT）上。

<figure class="hka-diagram">
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 356" width="840" height="356" role="img" aria-label="每次新建 Client vs. 复用连接池（连续 3 轮对话时序对比）"><rect width="840" height="356" fill="#F0EFEB"/><rect x="8" y="8" width="824" height="340" fill="none" stroke="#DEDDD6" stroke-width="0.8"/><text x="24" y="38" font-family="Noto Sans CJK SC" font-size="16" font-weight="700" fill="#1C1C1A">每次新建 Client vs. 复用连接池（连续 3 轮对话时序对比）</text><text x="24" y="57" font-family="Noto Sans CJK SC" font-size="11.5" fill="#6A6963">重复 TCP（1 RTT）＋ TLS 1.3（1 RTT）握手开销 vs. HTTP/1.1 Keep-Alive 连接复用</text><line x1="24" y1="70" x2="816" y2="70" stroke="#DEDDD6" stroke-width="0.8"/><text x="24" y="96" font-family="Noto Sans CJK SC" font-size="11" font-weight="700" fill="#65645E">A. 每次请求都新建 Client（在函数内写 async with httpx.AsyncClient()）</text><g><rect x="24" y="112" width="44" height="34" fill="#D8D7D1" stroke="#8F8E88" stroke-width="0.8"/><text x="46" y="133" text-anchor="middle" font-family="DejaVu Sans Mono" font-size="9.5" font-weight="700" fill="#1C1C1A">TCP</text><rect x="68" y="112" width="44" height="34" fill="#B0AFA9" stroke="#6A6963" stroke-width="0.8"/><text x="90" y="133" text-anchor="middle" font-family="DejaVu Sans Mono" font-size="9.5" font-weight="700" fill="#1C1C1A">TLS</text><rect x="112" y="112" width="52" height="34" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1"/><text x="138" y="133" text-anchor="middle" font-family="DejaVu Sans Mono" font-size="9.5" font-weight="700" fill="#1C1C1A">POST</text><rect x="168" y="116" width="48" height="26" fill="none" stroke="#8F8E88" stroke-width="0.8" stroke-dasharray="2.5 2"/><text x="192" y="133" text-anchor="middle" font-family="Noto Sans CJK SC" font-size="9" font-weight="700" fill="#65645E">× 关闭</text><text x="94" y="164" text-anchor="middle" font-family="Noto Sans CJK SC" font-size="10" font-weight="600" fill="#6A6963">第 1 轮</text></g><g><rect x="232" y="112" width="44" height="34" fill="#D8D7D1" stroke="#8F8E88" stroke-width="0.8"/><text x="254" y="133" text-anchor="middle" font-family="DejaVu Sans Mono" font-size="9.5" font-weight="700" fill="#1C1C1A">TCP</text><rect x="276" y="112" width="44" height="34" fill="#B0AFA9" stroke="#6A6963" stroke-width="0.8"/><text x="298" y="133" text-anchor="middle" font-family="DejaVu Sans Mono" font-size="9.5" font-weight="700" fill="#1C1C1A">TLS</text><rect x="320" y="112" width="52" height="34" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1"/><text x="346" y="133" text-anchor="middle" font-family="DejaVu Sans Mono" font-size="9.5" font-weight="700" fill="#1C1C1A">POST</text><rect x="376" y="116" width="48" height="26" fill="none" stroke="#8F8E88" stroke-width="0.8" stroke-dasharray="2.5 2"/><text x="400" y="133" text-anchor="middle" font-family="Noto Sans CJK SC" font-size="9" font-weight="700" fill="#65645E">× 关闭</text><text x="302" y="164" text-anchor="middle" font-family="Noto Sans CJK SC" font-size="10" font-weight="600" fill="#6A6963">第 2 轮</text></g><g><rect x="440" y="112" width="44" height="34" fill="#D8D7D1" stroke="#8F8E88" stroke-width="0.8"/><text x="462" y="133" text-anchor="middle" font-family="DejaVu Sans Mono" font-size="9.5" font-weight="700" fill="#1C1C1A">TCP</text><rect x="484" y="112" width="44" height="34" fill="#B0AFA9" stroke="#6A6963" stroke-width="0.8"/><text x="506" y="133" text-anchor="middle" font-family="DejaVu Sans Mono" font-size="9.5" font-weight="700" fill="#1C1C1A">TLS</text><rect x="528" y="112" width="52" height="34" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1"/><text x="554" y="133" text-anchor="middle" font-family="DejaVu Sans Mono" font-size="9.5" font-weight="700" fill="#1C1C1A">POST</text><rect x="584" y="116" width="48" height="26" fill="none" stroke="#8F8E88" stroke-width="0.8" stroke-dasharray="2.5 2"/><text x="608" y="133" text-anchor="middle" font-family="Noto Sans CJK SC" font-size="9" font-weight="700" fill="#65645E">× 关闭</text><text x="510" y="164" text-anchor="middle" font-family="Noto Sans CJK SC" font-size="10" font-weight="600" fill="#6A6963">第 3 轮</text></g><rect x="648" y="106" width="168" height="58" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="0.8"/><text x="732" y="131" text-anchor="middle" font-family="Noto Sans CJK SC" font-size="14" font-weight="800" fill="#1C1C1A">浪费 6 RTT</text><text x="732" y="150" text-anchor="middle" font-family="Noto Sans CJK SC" font-size="10" fill="#4A4944">每轮都重跑握手</text><line x1="24" y1="184" x2="816" y2="184" stroke="#DEDDD6" stroke-width="0.8" stroke-dasharray="4 3"/><text x="24" y="210" font-family="Noto Sans CJK SC" font-size="11" font-weight="700" fill="#1C1C1A">B. 启动创建单一 Client 复用连接池（常驻 AsyncClient / AsyncOpenAI）</text><g><rect x="24" y="226" width="44" height="34" fill="#D8D7D1" stroke="#8F8E88" stroke-width="0.8"/><text x="46" y="247" text-anchor="middle" font-family="DejaVu Sans Mono" font-size="9.5" font-weight="700" fill="#1C1C1A">TCP</text><rect x="68" y="226" width="44" height="34" fill="#B0AFA9" stroke="#6A6963" stroke-width="0.8"/><text x="90" y="247" text-anchor="middle" font-family="DejaVu Sans Mono" font-size="9.5" font-weight="700" fill="#1C1C1A">TLS</text><rect x="112" y="226" width="52" height="34" fill="#1C1C1A"/><text x="138" y="247" text-anchor="middle" font-family="DejaVu Sans Mono" font-size="9.5" font-weight="700" fill="#F0EFEB">POST</text><text x="94" y="278" text-anchor="middle" font-family="Noto Sans CJK SC" font-size="10" font-weight="700" fill="#1C1C1A">第 1 轮</text><line x1="164" y1="243" x2="256" y2="243" stroke="#1C1C1A" stroke-width="1.3"/><polygon points="256,239 264,243 256,247" fill="#1C1C1A"/><text x="212" y="236" text-anchor="middle" font-family="Noto Sans CJK SC" font-size="8.5" font-weight="700" fill="#4A4944">保持长连接 ──▶</text><rect x="264" y="226" width="68" height="34" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1"/><text x="298" y="247" text-anchor="middle" font-family="Noto Sans CJK SC" font-size="9" font-weight="700" fill="#1C1C1A">复用 0ms</text><rect x="332" y="226" width="52" height="34" fill="#1C1C1A"/><text x="358" y="247" text-anchor="middle" font-family="DejaVu Sans Mono" font-size="9.5" font-weight="700" fill="#F0EFEB">POST</text><text x="324" y="278" text-anchor="middle" font-family="Noto Sans CJK SC" font-size="10" font-weight="700" fill="#1C1C1A">第 2 轮</text><line x1="384" y1="243" x2="476" y2="243" stroke="#1C1C1A" stroke-width="1.3"/><polygon points="476,239 484,243 476,247" fill="#1C1C1A"/><text x="432" y="236" text-anchor="middle" font-family="Noto Sans CJK SC" font-size="8.5" font-weight="700" fill="#4A4944">保持长连接 ──▶</text><rect x="484" y="226" width="68" height="34" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1"/><text x="518" y="247" text-anchor="middle" font-family="Noto Sans CJK SC" font-size="9" font-weight="700" fill="#1C1C1A">复用 0ms</text><rect x="552" y="226" width="52" height="34" fill="#1C1C1A"/><text x="578" y="247" text-anchor="middle" font-family="DejaVu Sans Mono" font-size="9.5" font-weight="700" fill="#F0EFEB">POST</text><text x="544" y="278" text-anchor="middle" font-family="Noto Sans CJK SC" font-size="10" font-weight="700" fill="#1C1C1A">第 3 轮</text></g><rect x="648" y="220" width="168" height="58" fill="#1C1C1A"/><text x="732" y="245" text-anchor="middle" font-family="Noto Sans CJK SC" font-size="14" font-weight="800" fill="#F0EFEB">仅首次 2 RTT</text><text x="732" y="264" text-anchor="middle" font-family="Noto Sans CJK SC" font-size="9.5" fill="#C6C5BF">3 轮省 67%（10 轮省 90%）</text><rect x="24" y="298" width="10" height="10" fill="#D8D7D1" stroke="#8F8E88" stroke-width="0.7"/><text x="40" y="307" font-family="DejaVu Sans Mono" font-size="9.5" fill="#4A4944">TCP 3-WAY</text><rect x="122" y="298" width="10" height="10" fill="#B0AFA9" stroke="#6A6963" stroke-width="0.7"/><text x="138" y="307" font-family="DejaVu Sans Mono" font-size="9.5" fill="#4A4944">TLS HANDSHAKE</text><rect x="244" y="298" width="10" height="10" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="0.9"/><text x="260" y="307" font-family="DejaVu Sans Mono" font-size="9.5" fill="#4A4944">POOL REUSE (0ms)</text><rect x="384" y="298" width="10" height="10" fill="#1C1C1A"/><text x="400" y="307" font-family="DejaVu Sans Mono" font-size="9.5" fill="#4A4944">HTTP POST / LLM API</text><line x1="24" y1="320" x2="816" y2="320" stroke="#DEDDD6" stroke-width="0.8"/><text x="24" y="338" font-family="Noto Sans CJK SC" font-size="9.5" font-weight="600" letter-spacing="0.8" fill="#8F8E88">连接时序图 · RFC 9112 持久连接 · 单色编辑规格</text></svg>
<figcaption>连续 3 轮对话的连接时序对比：每轮重建 Client 会重复跑完 TCP＋TLS 握手并立刻关闭；复用连接池只在第 1 轮握手一次，后续直接沿用热连接。</figcaption>
</figure>

下面这个模拟器可以让你直观感受差距——尤其是当你的服务器在亚洲、而 LLM API 节点在美西（RTT 约 `140–180 ms`）时，每次重建 Client 凭空多出来的延迟非常惊人：

<section class="hka-sim" data-hka-sim data-lang="zh-hans" aria-labelledby="hka-sim-title">
  <div class="hka-head">
    <div>
      <span class="hka-kicker">互动延迟模拟器 // HTTP/1.1 KEEP-ALIVE vs. 每次新建 CLIENT</span>
      <h3 class="hka-title" id="hka-sim-title">一轮对话到底白白多等了几毫秒？</h3>
      <p class="hka-sub">切换网络延迟（RTT）、TLS 版本与对话轮数，直接对比「每次重建 Client」与「复用连接池」的握手开销。</p>
    </div>
    <span class="hka-badge">互动实验 · HTML/CSS/JS</span>
  </div>
  <div class="hka-controls">
    <div>
      <span class="hka-label">1. 网络往返延迟（RTT）</span>
      <div class="hka-chip-row" role="group" aria-label="选择网络 RTT">
        <button type="button" class="hka-chip" data-hka-rtt="20" aria-pressed="false">20ms · 同区域云端</button>
        <button type="button" class="hka-chip" data-hka-rtt="80" aria-pressed="false">80ms · 跨区域</button>
        <button type="button" class="hka-chip" data-hka-rtt="160" aria-pressed="true">160ms · 跨洲连美西 API</button>
      </div>
    </div>
    <div>
      <span class="hka-label">2. TLS 握手版本</span>
      <div class="hka-chip-row" role="group" aria-label="选择 TLS 版本">
        <button type="button" class="hka-chip" data-hka-tls="1.3" aria-pressed="true">TLS 1.3 (1-RTT)</button>
        <button type="button" class="hka-chip" data-hka-tls="1.2" aria-pressed="false">TLS 1.2 (2-RTT)</button>
      </div>
    </div>
    <div class="hka-ctrl-full">
      <div class="hka-slider-wrap">
        <label class="hka-label" for="hka-turns-range">3. 连续对话轮数</label>
        <input id="hka-turns-range" class="hka-range" type="range" min="1" max="10" value="5" data-hka-turns />
        <span class="hka-turns-val" data-hka-turns-val>5 轮</span>
      </div>
      <button type="button" class="hka-replay" data-hka-replay>重播连接时序</button>
    </div>
  </div>
  <div class="hka-legend">
    <span class="hka-leg-item"><span class="hka-swatch hka-swatch--tcp"></span>TCP 握手 (1×RTT)</span>
    <span class="hka-leg-item"><span class="hka-swatch hka-swatch--tls"></span>TLS 握手 (1–2×RTT)</span>
    <span class="hka-leg-item"><span class="hka-swatch hka-swatch--warm"></span>连接池复用 (0ms)</span>
    <span class="hka-leg-item"><span class="hka-swatch hka-swatch--api"></span>API 首字处理 (180ms 基准)</span>
  </div>
  <div class="hka-compare">
    <div class="hka-track">
      <div class="hka-track-head">
        <span class="hka-track-title">每次重建 Client（短连接）</span>
        <span class="hka-track-code">async with AsyncClient()</span>
      </div>
      <div class="hka-bars" data-hka-bars="bad"></div>
    </div>
    <div class="hka-track hka-track--good">
      <div class="hka-track-head">
        <span class="hka-track-title">复用单一 Client（连接池）</span>
        <span class="hka-track-code">lifespan / shared AsyncOpenAI()</span>
      </div>
      <div class="hka-bars" data-hka-bars="good"></div>
    </div>
  </div>
  <div class="hka-metrics">
    <div class="hka-metric">
      <span class="hka-metric-k">单次握手开销</span>
      <span class="hka-metric-v" data-hka-m="per-turn">+320 ms</span>
    </div>
    <div class="hka-metric">
      <span class="hka-metric-k">新建 Client 总握手</span>
      <span class="hka-metric-v" data-hka-m="bad-total">1,600 ms</span>
    </div>
    <div class="hka-metric">
      <span class="hka-metric-k">连接池总握手</span>
      <span class="hka-metric-v" data-hka-m="good-total">320 ms</span>
    </div>
    <div class="hka-metric hka-metric--ink">
      <span class="hka-metric-k">省下延迟</span>
      <span class="hka-metric-v" data-hka-m="saved">1,280 ms (-80%)</span>
    </div>
  </div>
  <p class="hka-note" data-hka-note></p>
  <div class="hka-foot">
    <span>模拟模型 · TCP 1 RTT ＋ TLS 1.3 (1 RTT) / TLS 1.2 (2 RTT)</span>
    <span>基准 API 计算延迟固定为 180 MS 以便对照</span>
  </div>
</section>

## 3. 正确改法：启动时创建单一 Client 并复用连接池

解法非常简单：**把 `httpx.AsyncClient` 的生命周期提升到整个应用级别**（例如 FastAPI 的 `lifespan`），启动时建一次、所有请求共享同一个连接池，服务关闭时再调用 `await client.aclose()` 优雅释放。

```python
import httpx
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request

# ❌ Bad：每次调用都新建、用完就丢，强迫每轮对话重跑 TCP + TLS 握手
async def chat_bad(payload: dict):
    async with httpx.AsyncClient() as client:
        resp = await client.post("https://api.example.com/v1/chat", json=payload)
        return resp.json()

# ✅ Good：在应用启动时创建单一 Client，由内置连接池自动轮流复用
@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.http = httpx.AsyncClient(
        limits=httpx.Limits(
            max_connections=100,           # 上限总并发连接数（默认 100）
            max_keepalive_connections=20,  # 保持活跃的长连接池大小（默认 20）
            keepalive_expiry=30.0,         # 空闲连接存活秒数（默认仅 5 秒！）
        ),
        timeout=httpx.Timeout(30.0, connect=5.0),
    )
    yield
    await app.state.http.aclose()

app = FastAPI(lifespan=lifespan)

@app.post("/chat")
async def chat_good(payload: dict, request: Request):
    resp = await request.app.state.http.post(
        "https://api.example.com/v1/chat",
        json=payload,
    )
    return resp.json()
```

> **一个容易踩到的小细节**：根据 [HTTPX Resource Limits 官方文档](https://www.python-httpx.org/advanced/resource-limits/)，`keepalive_expiry` 的默认值只有 **5 秒**。如果是一个低流量的个人聊天机器人，用户思考下一句话往往超过 5 秒，空闲连接就会被自动回收；将 `keepalive_expiry` 适度调高到 `30.0` 秒（配合上游服务器超时设置），能让单人连续对话也稳定命中热连接。

## 4. OpenAI 官方 Python SDK（`OpenAI()` / `AsyncOpenAI()`）完全适用

如果你用的是官方的 [`openai/openai-python`](https://github.com/openai/openai-python) SDK，**规则一模一样**。OpenAI Python SDK 底层本来就构建在 HTTPX（以及新版 HTTPX2）连接池之上：

- **只创建一次 `OpenAI()` 或 `AsyncOpenAI()` 对象并重复使用**：SDK 内部会自动维护持久连接池，每一次 `responses.create()` 或 `chat.completions.create()` 都会直接复用既有 TCP＋TLS 连接。
- **每次对话函数里重新 `AsyncOpenAI()`**：你等于每次都开一个全新连接池、打完一枪就等垃圾回收（GC）把它关掉，直接退回最慢的单次短连接，完全浪费连接池设计。

```python
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from openai import AsyncOpenAI

# ❌ Bad：每个请求都 new 一个 AsyncOpenAI()，连接池形同虚设
async def ask_bad(prompt: str):
    client = AsyncOpenAI()  # 每次都冷启动新连接池！
    return await client.responses.create(model="gpt-5.4", input=prompt)

# ✅ Good：全站共享一个 AsyncOpenAI() 实例，关闭时明确调用 await client.close()
@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.openai = AsyncOpenAI()
    yield
    await app.state.openai.close()

app = FastAPI(lifespan=lifespan)

@app.post("/ask")
async def ask_good(prompt: str, request: Request):
    resp = await request.app.state.openai.responses.create(
        model="gpt-5.4",
        input=prompt,
    )
    return {"text": resp.output_text}
```

官方 README 的 [Managing HTTP Resources](https://github.com/openai/openai-python#managing-http-resources) 段落也明确提醒：`AsyncOpenAI` 应该在事件循环结束前通过应用级别的 `async with` 或 `await client.close()` 统一释放，而不是在每次请求里随建随丢。

## 5. 复用连接池的 4 大核心好处

把「每次新建 Client」改成「启动建一次、全程共享连接池」，带来的不只是体感变顺，而是四个实打实的工程收益：

1. **显著降低首字延迟（TTFT）与尾端延迟**：跨洲调用 LLM API（例如亚洲连美西）时，每轮对话直接省下 2 到 3 个 RTT（约 **100–400ms+**），长对话体感立刻从「慢半拍」变成「秒回」。
2. **大幅降低 CPU 消耗**：TLS 握手涉及非对称密钥交换（ECDHE）与证书链验证，是整段网络调用里最吃 CPU 的步骤之一；连接复用让这笔计算成本从 $O(N)$ 降为 $O(1)$。
3. **避免本机端口耗尽与 `TIME_WAIT` 堆积**：高并发下频繁开启并关闭短连接，会让大量 Socket 卡在操作系统的 `TIME_WAIT` 状态（通常持续 60 秒），严重时甚至耗尽临时端口（Ephemeral Ports）导致新请求直接连接失败。
4. **可控的并发与连接生命周期管理**：通过 `httpx.Limits` 明确约束 `max_connections`、`max_keepalive_connections` 与 `keepalive_expiry`，能防止瞬时流量暴冲打爆自家服务器或上游 API 网关。

下次觉得聊天 AI 响应意外地慢，先别急着换模型——检查一下你的代码，是不是每句话都在重新 `AsyncClient()` 或 `AsyncOpenAI()`。把那一行搬到启动阶段，通常 5 分钟就能免费捡回好几百毫秒的 TTFT。

<p class="mfig-source-note"><span class="mfig-source-label">参考与原文链接</span> <a href="https://www.rfc-editor.org/rfc/rfc9112.html#section-9.3">RFC 9112 §9.3：HTTP/1.1 Persistence</a> · <a href="https://www.python-httpx.org/advanced/clients/">HTTPX Advanced Usage：Clients</a> · <a href="https://www.python-httpx.org/advanced/resource-limits/">HTTPX Resource Limits</a> · <a href="https://github.com/openai/openai-python">openai/openai-python（GitHub）</a> · <a href="https://github.com/openai/openai-python#configuring-the-http-client">Configuring the HTTP client</a> · <a href="https://github.com/openai/openai-python#managing-http-resources">Managing HTTP resources</a></p>

<script defer src="/js/http-keepalive-demo.js"></script>
