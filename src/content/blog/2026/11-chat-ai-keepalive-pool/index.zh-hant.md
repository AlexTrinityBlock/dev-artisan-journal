---
title: "聊天AI發起連線意外的慢?"
description: "HTTP/1.1 Keep-Alive 本來就是預設功能，為什麼你的聊天 AI 卻每次回應都卡頓？帶你抓出每次請求重建 HTTPX / OpenAI() Client 的隱形延遲元兇，附上連線時序圖、互動延遲模擬器與正確連線池寫法。"
pubDate: 2026-11-30T05:09:00+01:00
category: "AI"
tags: ["HTTP", "Python", "HTTPX", "OpenAI", "Latency", "Performance"]
keywords: ["HTTP/1.1 Keep-Alive", "HTTPX 連線池", "AsyncOpenAI", "LLM 延遲優化", "TLS 握手開銷", "分散式系統", "Python Asyncio", "Production AI", "資深後端架構", "AI 工程師"]
featured: false
author: "Alex.Hsiao"
readTime: "6 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "單色編輯風格架構封面圖，對比左側每次請求新建 httpx.AsyncClient 重複執行 TCP 與 TLS 握手並造成 TIME_WAIT 堆積，與右側啟動建立單一 AsyncOpenAI 連線池並複用 Keep-Alive Socket 降低首字延遲"
---

# 聊天AI發起連線意外的慢?

串接 LLM API 做聊天機器人時，很多人遇過這種詭異體感：模型本身的串流吐字明明很快，但**每一句話送出去之後，總是先愣住 200 到 500 毫秒才開始冒出第一個字**。第一時間大家往往懷疑模型變慢、Prompt 太長，或是雲端網路塞車——但實務上，元兇常常是你自己在程式碼裡「每講完一句話就主動掛電話」。

<p class="mfig-source-note"><span class="mfig-source-label">官方原文來源</span> <a href="https://www.rfc-editor.org/rfc/rfc9112.html#section-9.3">RFC 9112 §9.3（HTTP/1.1 Persistent Connections）</a> · <a href="https://www.python-httpx.org/advanced/clients/">HTTPX 官方文件：Clients 與連線池</a> · <a href="https://www.python-httpx.org/advanced/resource-limits/">HTTPX 官方文件：Resource Limits</a> · <a href="https://github.com/openai/openai-python">OpenAI 官方 Python SDK（GitHub）</a> · <a href="https://github.com/openai/openai-python#managing-http-resources">OpenAI SDK：Managing HTTP Resources</a></p>

## 1. HTTP/1.1 的 Keep-Alive 本來就是預設功能

很多人以為「要維持長連線」得另外寫複雜設定，其實剛好相反。早在 1997 年 HTTP/1.1 推出（RFC 2068 → RFC 2616 → 現行 [RFC 9112 §9.3](https://www.rfc-editor.org/rfc/rfc9112.html#section-9.3)）起，**持久連線（Persistent Connections / Keep-Alive）就是標準預設行為**。

只要客戶端與伺服器沒有明確送出 `Connection: close`，同一條 TCP＋TLS 連線就會保持開啟，下一筆 HTTP 請求直接沿用現成通道，完全不需要重新握手。瀏覽器載入網頁、圖片與 API 時，一直都是靠這個機制飛快完成數十次請求。

## 2. 為什麼你的 AI 聊天程式反而每次都很慢？

既然協定預設就會複用連線，為什麼很多 Python 聊天後端每次呼叫 LLM 還是慢半拍？因為**程式碼自己親手把連線關掉了**。

最常見的寫法就是在 API 處理函式裡每次都包一層 `async with httpx.AsyncClient() as client:`。一旦離開 `async with` 區塊，這個臨時 Client 就會立刻把底層連線池清空關閉。於是使用者的每一輪對話，都被迫重跑一次完整的 **TCP 三次握手（1 RTT）＋ TLS 1.3 握手（1 RTT，若是 TLS 1.2 甚至要 2 RTT）**，把寶貴的時間白白燒在首字延遲（TTFT）上。

<figure class="hka-diagram">
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 356" width="840" height="356" role="img" aria-label="每次新建 Client vs. 重用連線池（連續 3 輪對話時序對比）"><rect width="840" height="356" fill="#F0EFEB"/><rect x="8" y="8" width="824" height="340" fill="none" stroke="#DEDDD6" stroke-width="0.8"/><text x="24" y="38" font-family="Noto Sans CJK TC" font-size="16" font-weight="700" fill="#1C1C1A">每次新建 Client vs. 重用連線池（連續 3 輪對話時序對比）</text><text x="24" y="57" font-family="Noto Sans CJK TC" font-size="11.5" fill="#6A6963">重複 TCP（1 RTT）＋ TLS 1.3（1 RTT）握手開銷 vs. HTTP/1.1 Keep-Alive 連線複用</text><line x1="24" y1="70" x2="816" y2="70" stroke="#DEDDD6" stroke-width="0.8"/><text x="24" y="96" font-family="Noto Sans CJK TC" font-size="11" font-weight="700" fill="#65645E">A. 每次請求都新建 Client（在函式內寫 async with httpx.AsyncClient()）</text><g><rect x="24" y="112" width="44" height="34" fill="#D8D7D1" stroke="#8F8E88" stroke-width="0.8"/><text x="46" y="133" text-anchor="middle" font-family="DejaVu Sans Mono" font-size="9.5" font-weight="700" fill="#1C1C1A">TCP</text><rect x="68" y="112" width="44" height="34" fill="#B0AFA9" stroke="#6A6963" stroke-width="0.8"/><text x="90" y="133" text-anchor="middle" font-family="DejaVu Sans Mono" font-size="9.5" font-weight="700" fill="#1C1C1A">TLS</text><rect x="112" y="112" width="52" height="34" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1"/><text x="138" y="133" text-anchor="middle" font-family="DejaVu Sans Mono" font-size="9.5" font-weight="700" fill="#1C1C1A">POST</text><rect x="168" y="116" width="48" height="26" fill="none" stroke="#8F8E88" stroke-width="0.8" stroke-dasharray="2.5 2"/><text x="192" y="133" text-anchor="middle" font-family="Noto Sans CJK TC" font-size="9" font-weight="700" fill="#65645E">× 關閉</text><text x="94" y="164" text-anchor="middle" font-family="Noto Sans CJK TC" font-size="10" font-weight="600" fill="#6A6963">第 1 輪</text></g><g><rect x="232" y="112" width="44" height="34" fill="#D8D7D1" stroke="#8F8E88" stroke-width="0.8"/><text x="254" y="133" text-anchor="middle" font-family="DejaVu Sans Mono" font-size="9.5" font-weight="700" fill="#1C1C1A">TCP</text><rect x="276" y="112" width="44" height="34" fill="#B0AFA9" stroke="#6A6963" stroke-width="0.8"/><text x="298" y="133" text-anchor="middle" font-family="DejaVu Sans Mono" font-size="9.5" font-weight="700" fill="#1C1C1A">TLS</text><rect x="320" y="112" width="52" height="34" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1"/><text x="346" y="133" text-anchor="middle" font-family="DejaVu Sans Mono" font-size="9.5" font-weight="700" fill="#1C1C1A">POST</text><rect x="376" y="116" width="48" height="26" fill="none" stroke="#8F8E88" stroke-width="0.8" stroke-dasharray="2.5 2"/><text x="400" y="133" text-anchor="middle" font-family="Noto Sans CJK TC" font-size="9" font-weight="700" fill="#65645E">× 關閉</text><text x="302" y="164" text-anchor="middle" font-family="Noto Sans CJK TC" font-size="10" font-weight="600" fill="#6A6963">第 2 輪</text></g><g><rect x="440" y="112" width="44" height="34" fill="#D8D7D1" stroke="#8F8E88" stroke-width="0.8"/><text x="462" y="133" text-anchor="middle" font-family="DejaVu Sans Mono" font-size="9.5" font-weight="700" fill="#1C1C1A">TCP</text><rect x="484" y="112" width="44" height="34" fill="#B0AFA9" stroke="#6A6963" stroke-width="0.8"/><text x="506" y="133" text-anchor="middle" font-family="DejaVu Sans Mono" font-size="9.5" font-weight="700" fill="#1C1C1A">TLS</text><rect x="528" y="112" width="52" height="34" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1"/><text x="554" y="133" text-anchor="middle" font-family="DejaVu Sans Mono" font-size="9.5" font-weight="700" fill="#1C1C1A">POST</text><rect x="584" y="116" width="48" height="26" fill="none" stroke="#8F8E88" stroke-width="0.8" stroke-dasharray="2.5 2"/><text x="608" y="133" text-anchor="middle" font-family="Noto Sans CJK TC" font-size="9" font-weight="700" fill="#65645E">× 關閉</text><text x="510" y="164" text-anchor="middle" font-family="Noto Sans CJK TC" font-size="10" font-weight="600" fill="#6A6963">第 3 輪</text></g><rect x="648" y="106" width="168" height="58" fill="#E8E7E1" stroke="#C6C5BF" stroke-width="0.8"/><text x="732" y="131" text-anchor="middle" font-family="Noto Sans CJK TC" font-size="14" font-weight="800" fill="#1C1C1A">浪費 6 RTT</text><text x="732" y="150" text-anchor="middle" font-family="Noto Sans CJK TC" font-size="10" fill="#4A4944">每輪都重跑握手</text><line x1="24" y1="184" x2="816" y2="184" stroke="#DEDDD6" stroke-width="0.8" stroke-dasharray="4 3"/><text x="24" y="210" font-family="Noto Sans CJK TC" font-size="11" font-weight="700" fill="#1C1C1A">B. 啟動建立單一 Client 重用連線池（長駐 AsyncClient / AsyncOpenAI）</text><g><rect x="24" y="226" width="44" height="34" fill="#D8D7D1" stroke="#8F8E88" stroke-width="0.8"/><text x="46" y="247" text-anchor="middle" font-family="DejaVu Sans Mono" font-size="9.5" font-weight="700" fill="#1C1C1A">TCP</text><rect x="68" y="226" width="44" height="34" fill="#B0AFA9" stroke="#6A6963" stroke-width="0.8"/><text x="90" y="247" text-anchor="middle" font-family="DejaVu Sans Mono" font-size="9.5" font-weight="700" fill="#1C1C1A">TLS</text><rect x="112" y="226" width="52" height="34" fill="#1C1C1A"/><text x="138" y="247" text-anchor="middle" font-family="DejaVu Sans Mono" font-size="9.5" font-weight="700" fill="#F0EFEB">POST</text><text x="94" y="278" text-anchor="middle" font-family="Noto Sans CJK TC" font-size="10" font-weight="700" fill="#1C1C1A">第 1 輪</text><line x1="164" y1="243" x2="256" y2="243" stroke="#1C1C1A" stroke-width="1.3"/><polygon points="256,239 264,243 256,247" fill="#1C1C1A"/><text x="212" y="236" text-anchor="middle" font-family="Noto Sans CJK TC" font-size="8.5" font-weight="700" fill="#4A4944">保持長連線 ──▶</text><rect x="264" y="226" width="68" height="34" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1"/><text x="298" y="247" text-anchor="middle" font-family="Noto Sans CJK TC" font-size="9" font-weight="700" fill="#1C1C1A">複用 0ms</text><rect x="332" y="226" width="52" height="34" fill="#1C1C1A"/><text x="358" y="247" text-anchor="middle" font-family="DejaVu Sans Mono" font-size="9.5" font-weight="700" fill="#F0EFEB">POST</text><text x="324" y="278" text-anchor="middle" font-family="Noto Sans CJK TC" font-size="10" font-weight="700" fill="#1C1C1A">第 2 輪</text><line x1="384" y1="243" x2="476" y2="243" stroke="#1C1C1A" stroke-width="1.3"/><polygon points="476,239 484,243 476,247" fill="#1C1C1A"/><text x="432" y="236" text-anchor="middle" font-family="Noto Sans CJK TC" font-size="8.5" font-weight="700" fill="#4A4944">保持長連線 ──▶</text><rect x="484" y="226" width="68" height="34" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="1"/><text x="518" y="247" text-anchor="middle" font-family="Noto Sans CJK TC" font-size="9" font-weight="700" fill="#1C1C1A">複用 0ms</text><rect x="552" y="226" width="52" height="34" fill="#1C1C1A"/><text x="578" y="247" text-anchor="middle" font-family="DejaVu Sans Mono" font-size="9.5" font-weight="700" fill="#F0EFEB">POST</text><text x="544" y="278" text-anchor="middle" font-family="Noto Sans CJK TC" font-size="10" font-weight="700" fill="#1C1C1A">第 3 輪</text></g><rect x="648" y="220" width="168" height="58" fill="#1C1C1A"/><text x="732" y="245" text-anchor="middle" font-family="Noto Sans CJK TC" font-size="14" font-weight="800" fill="#F0EFEB">僅首次 2 RTT</text><text x="732" y="264" text-anchor="middle" font-family="Noto Sans CJK TC" font-size="9.5" fill="#C6C5BF">3 輪省 67%（10 輪省 90%）</text><rect x="24" y="298" width="10" height="10" fill="#D8D7D1" stroke="#8F8E88" stroke-width="0.7"/><text x="40" y="307" font-family="DejaVu Sans Mono" font-size="9.5" fill="#4A4944">TCP 3-WAY</text><rect x="122" y="298" width="10" height="10" fill="#B0AFA9" stroke="#6A6963" stroke-width="0.7"/><text x="138" y="307" font-family="DejaVu Sans Mono" font-size="9.5" fill="#4A4944">TLS HANDSHAKE</text><rect x="244" y="298" width="10" height="10" fill="#E8E7E1" stroke="#1C1C1A" stroke-width="0.9"/><text x="260" y="307" font-family="DejaVu Sans Mono" font-size="9.5" fill="#4A4944">POOL REUSE (0ms)</text><rect x="384" y="298" width="10" height="10" fill="#1C1C1A"/><text x="400" y="307" font-family="DejaVu Sans Mono" font-size="9.5" fill="#4A4944">HTTP POST / LLM API</text><line x1="24" y1="320" x2="816" y2="320" stroke="#DEDDD6" stroke-width="0.8"/><text x="24" y="338" font-family="Noto Sans CJK TC" font-size="9.5" font-weight="600" letter-spacing="0.8" fill="#8F8E88">連線時序圖 · RFC 9112 持久連線 · 單色編輯規格</text></svg>
<figcaption>連續 3 輪對話的連線時序對比：每輪重建 Client 會重複跑完 TCP＋TLS 握手並馬上關閉；重用連線池只在第 1 輪握手一次，後續直接沿用熱連線。</figcaption>
</figure>

底下這個模擬器可以讓你實際感受差距——尤其是當你的伺服器在台灣／東京，而 LLM API 節點在美西（RTT 約 `140–180 ms`）時，每次重建 Client 憑空多出來的延遲非常驚人：

<section class="hka-sim" data-hka-sim data-lang="zh-hant" aria-labelledby="hka-sim-title">
  <div class="hka-head">
    <div>
      <span class="hka-kicker">互動延遲模擬器 // HTTP/1.1 KEEP-ALIVE vs. 每次新建 CLIENT</span>
      <h3 class="hka-title" id="hka-sim-title">一輪對話到底白白多等了幾毫秒？</h3>
      <p class="hka-sub">切換網路延遲（RTT）、TLS 版本與對話輪數，直接比較「每次重建 Client」與「重用連線池」的握手開銷。</p>
    </div>
    <span class="hka-badge">互動實驗 · HTML/CSS/JS</span>
  </div>
  <div class="hka-controls">
    <div>
      <span class="hka-label">1. 網路往返延遲（RTT）</span>
      <div class="hka-chip-row" role="group" aria-label="選擇網路 RTT">
        <button type="button" class="hka-chip" data-hka-rtt="20" aria-pressed="false">20ms · 同區域雲端</button>
        <button type="button" class="hka-chip" data-hka-rtt="80" aria-pressed="false">80ms · 跨區域</button>
        <button type="button" class="hka-chip" data-hka-rtt="160" aria-pressed="true">160ms · 跨洲連美西 API</button>
      </div>
    </div>
    <div>
      <span class="hka-label">2. TLS 握手版本</span>
      <div class="hka-chip-row" role="group" aria-label="選擇 TLS 版本">
        <button type="button" class="hka-chip" data-hka-tls="1.3" aria-pressed="true">TLS 1.3 (1-RTT)</button>
        <button type="button" class="hka-chip" data-hka-tls="1.2" aria-pressed="false">TLS 1.2 (2-RTT)</button>
      </div>
    </div>
    <div class="hka-ctrl-full">
      <div class="hka-slider-wrap">
        <label class="hka-label" for="hka-turns-range">3. 連續對話輪數</label>
        <input id="hka-turns-range" class="hka-range" type="range" min="1" max="10" value="5" data-hka-turns />
        <span class="hka-turns-val" data-hka-turns-val>5 輪</span>
      </div>
      <button type="button" class="hka-replay" data-hka-replay>重播連線時序</button>
    </div>
  </div>
  <div class="hka-legend">
    <span class="hka-leg-item"><span class="hka-swatch hka-swatch--tcp"></span>TCP 握手 (1×RTT)</span>
    <span class="hka-leg-item"><span class="hka-swatch hka-swatch--tls"></span>TLS 握手 (1–2×RTT)</span>
    <span class="hka-leg-item"><span class="hka-swatch hka-swatch--warm"></span>連線池複用 (0ms)</span>
    <span class="hka-leg-item"><span class="hka-swatch hka-swatch--api"></span>API 首字處理 (180ms 基準)</span>
  </div>
  <div class="hka-compare">
    <div class="hka-track">
      <div class="hka-track-head">
        <span class="hka-track-title">每次重建 Client（短連線）</span>
        <span class="hka-track-code">async with AsyncClient()</span>
      </div>
      <div class="hka-bars" data-hka-bars="bad"></div>
    </div>
    <div class="hka-track hka-track--good">
      <div class="hka-track-head">
        <span class="hka-track-title">重用單一 Client（連線池）</span>
        <span class="hka-track-code">lifespan / shared AsyncOpenAI()</span>
      </div>
      <div class="hka-bars" data-hka-bars="good"></div>
    </div>
  </div>
  <div class="hka-metrics">
    <div class="hka-metric">
      <span class="hka-metric-k">單次握手開銷</span>
      <span class="hka-metric-v" data-hka-m="per-turn">+320 ms</span>
    </div>
    <div class="hka-metric">
      <span class="hka-metric-k">新建 Client 總握手</span>
      <span class="hka-metric-v" data-hka-m="bad-total">1,600 ms</span>
    </div>
    <div class="hka-metric">
      <span class="hka-metric-k">連線池總握手</span>
      <span class="hka-metric-v" data-hka-m="good-total">320 ms</span>
    </div>
    <div class="hka-metric hka-metric--ink">
      <span class="hka-metric-k">省下延遲</span>
      <span class="hka-metric-v" data-hka-m="saved">1,280 ms (-80%)</span>
    </div>
  </div>
  <p class="hka-note" data-hka-note></p>
  <div class="hka-foot">
    <span>模擬模型 · TCP 1 RTT ＋ TLS 1.3 (1 RTT) / TLS 1.2 (2 RTT)</span>
    <span>基準 API 運算延遲固定為 180 MS 以便對照</span>
  </div>
</section>

## 3. 正確改法：啟動時建立單一 Client 並重用連線池

解法非常單純：**把 `httpx.AsyncClient` 的生命週期拉高到整個應用程式層級**（例如 FastAPI 的 `lifespan`），啟動時建一次、所有請求共用同一個連線池，服務關閉時再呼叫 `await client.aclose()` 優雅釋放。

```python
import httpx
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request

# ❌ Bad：每次呼叫都新建、用完就丟，強迫每輪對話重跑 TCP + TLS 握手
async def chat_bad(payload: dict):
    async with httpx.AsyncClient() as client:
        resp = await client.post("https://api.example.com/v1/chat", json=payload)
        return resp.json()

# ✅ Good：在應用啟動時建立單一 Client，由內建連線池自動輪流複用
@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.http = httpx.AsyncClient(
        limits=httpx.Limits(
            max_connections=100,           # 上限總併發連線數（預設 100）
            max_keepalive_connections=20,  # 保持活躍的長連線池大小（預設 20）
            keepalive_expiry=30.0,         # 閒置連線存活秒數（預設僅 5 秒！）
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

> **一個容易踩到的小細節**：根據 [HTTPX Resource Limits 官方文件](https://www.python-httpx.org/advanced/resource-limits/)，`keepalive_expiry` 的預設值只有 **5 秒**。如果是一個低流量的個人聊天機器人，使用者思考下一句話往往超過 5 秒，閒置連線就會被自動回收；將 `keepalive_expiry` 適度拉高到 `30.0` 秒（配合上游伺服器逾時設定），能讓單人連續對話也穩定命中熱連線。

## 4. OpenAI 官方 Python SDK（`OpenAI()` / `AsyncOpenAI()`）完全適用

如果你是用官方的 [`openai/openai-python`](https://github.com/openai/openai-python) SDK，**規則一模一樣**。OpenAI Python SDK 底層本來就是建構在 HTTPX（以及新版 HTTPX2）連線池之上：

- **只建立一次 `OpenAI()` 或 `AsyncOpenAI()` 物件並重複使用**：SDK 內部會自動維護持久連線池，每一次 `responses.create()` 或 `chat.completions.create()` 都會直接複用既有 TCP＋TLS 連線。
- **每次對話函式裡重新 `AsyncOpenAI()`**：你等於每一次都開一個全新連線池、打完一槍就等垃圾回收（GC）把它關掉，直接退回最慢的單次短連線，完全浪費連線池設計。

```python
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from openai import AsyncOpenAI

# ❌ Bad：每個請求都 new 一個 AsyncOpenAI()，連線池形同虛設
async def ask_bad(prompt: str):
    client = AsyncOpenAI()  # 每次都冷啟動新連線池！
    return await client.responses.create(model="gpt-5.4", input=prompt)

# ✅ Good：全站共用一個 AsyncOpenAI() 實例，關閉時明確呼叫 await client.close()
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

官方 README 的 [Managing HTTP Resources](https://github.com/openai/openai-python#managing-http-resources) 段落也明確提醒：`AsyncOpenAI` 應該在事件迴圈結束前透過應用程式層級的 `async with` 或 `await client.close()` 統一釋放，而不是在每次請求裡隨建隨丟。

## 5. 重用連線池的 4 大核心好處

把「每次新建 Client」改成「啟動建一次、全程共用連線池」，帶來的不只是體感變順，而是四個實打實的工程收益：

1. **顯著降低首字延遲（TTFT）與尾端延遲**：跨洲呼叫 LLM API（例如亞洲連美西）時，每輪對話直接省下 2 到 3 個 RTT（約 **100–400ms+**），長對話體感立刻從「慢半拍」變成「秒回」。
2. **大幅降低 CPU 消耗**：TLS 握手涉及非對稱金鑰交換（ECDHE）與憑證鏈驗證，是整段網路呼叫裡最吃 CPU 的步驟之一；連線複用讓這筆運算成本從 $O(N)$ 降為 $O(1)$。
3. **避免本機 Port 耗盡與 `TIME_WAIT` 堆積**：高併發下頻繁開啟並關閉短連線，會讓大量 Socket 卡在作業系統的 `TIME_WAIT` 狀態（通常持續 60 秒），嚴重時甚至耗盡暫時埠（Ephemeral Ports）導致新請求直接連線失敗。
4. **可控的併發與連線生命週期管理**：透過 `httpx.Limits` 明確約束 `max_connections`、`max_keepalive_connections` 與 `keepalive_expiry`，能防止瞬間流量暴衝打爆自家伺服器或上游 API 閘道。

下次覺得聊天 AI 回應意外地慢，先別急著換模型——檢查一下你的程式碼，是不是每一句話都在重新 `AsyncClient()` 或 `AsyncOpenAI()`。把那一行搬到啟動階段，通常 5 分鐘就能免費撿回好幾百毫秒的 TTFT。

<p class="mfig-source-note"><span class="mfig-source-label">參考與原文連結</span> <a href="https://www.rfc-editor.org/rfc/rfc9112.html#section-9.3">RFC 9112 §9.3：HTTP/1.1 Persistence</a> · <a href="https://www.python-httpx.org/advanced/clients/">HTTPX Advanced Usage：Clients</a> · <a href="https://www.python-httpx.org/advanced/resource-limits/">HTTPX Resource Limits</a> · <a href="https://github.com/openai/openai-python">openai/openai-python（GitHub）</a> · <a href="https://github.com/openai/openai-python#configuring-the-http-client">Configuring the HTTP client</a> · <a href="https://github.com/openai/openai-python#managing-http-resources">Managing HTTP resources</a></p>

<script defer src="/js/http-keepalive-demo.js"></script>
