---
title: "從 httpx 換成 httpx2：Pydantic 接手維護的 Lockstep Fork 與 OpenAI SDK v3.0.0 遷移指南"
description: "深入解析 Pydantic 接手維護的 httpx2 套件：與 httpcore2 鎖定版本的 monorepo 架構、OS truststore、惰性連線池檢查、原生 SSE 與 WebSockets，以及 OpenAI Python SDK 自 3.0.0 起改用 httpx2 的實務遷移要點。"
pubDate: 2026-12-06T22:04:52+01:00
category: "Backend"
tags: ["httpx2", "httpx", "Pydantic", "OpenAI SDK", "Python", "HTTP Client", "TLS"]
keywords: ["httpx2", "httpcore2", "Pydantic", "OpenAI Python SDK v3", "Python HTTP 客戶端", "SSE 串流", "OS Truststore", "後端工程師", "AI 工程師", "API 基礎設施"]
featured: false
author: "Alex.Hsiao"
readTime: "9 min read"
cardImage: ./cover.webp
cardImageAlt: "從 httpx 換成 httpx2 文章封面圖，呈現 Pydantic、HTTPX2 蝴蝶與 OpenAI 官方標誌，以及 v2.18.0 與 SDK v3.0.0+ 重點標示"
---

# 從 httpx 換成 httpx2：Pydantic 接手維護的 Lockstep Fork 與 OpenAI SDK v3.0.0 遷移指南

多年來，**`httpx`** 一直是 Python 生態系中最受歡迎的現代化 HTTP 客戶端，憑藉與 `requests` 高度相容的 API、原生 `async`/`await` 支援以及嚴謹的型別標註，成為無數 SDK（包括 FastAPI 測試工具鏈與 OpenAI Python SDK）的底層基石。然而，隨著上游 `encode/httpx` 自 `0.28.1` 後進入維護停滯期，TLS 憑證管理、HTTP/1.1 閒置連線池效能瓶頸，以及跨套件版本漂移等問題逐漸浮上檯面。為了解決這項基礎設施隱憂，**Pydantic** 團隊正式從 `encode/httpx 0.28.1`（commit `b5addb6`）分岔出 **`httpx2`**，並以與 `httpcore2` 鎖定版本的 `uv` monorepo 架構持續推進，自 `2.0.0b1` 一路演進至 `2.18.0`（2026 年 12 月 4 日釋出）。更關鍵的是，**OpenAI Python SDK** 自 `v3.0.0`（2026 年 8 月 12 日，PR `#3594`）起已將預設底層傳輸層全面切換為 `httpx2`（目前 `3.65.0` 版本要求 `httpx2<3,>=2.12.0`）。本文將完整拆解 `httpx2` 的架構演進、安全強化、效能最佳化，以及生產環境升級 OpenAI SDK 與現有程式碼的實務遷移策略。

<p class="mfig-source-note"><span class="mfig-source-label">官方第一手文件與原始碼</span> <a href="https://github.com/pydantic/httpx2">pydantic/httpx2</a> · <a href="https://pypi.org/project/httpx2/">PyPI: httpx2</a> · <a href="https://pydantic.dev/docs/httpx2/get-started/">HTTPX2 Get Started</a> · <a href="https://github.com/openai/openai-python/releases/tag/v3.0.0">openai-python v3.0.0 Release</a> · <a href="https://github.com/openai/openai-python/blob/main/httpx2.md">openai-python httpx2.md</a></p>

<figure class="mfig"><img src="/images/httpx2/fig01-httpx2-official-og.avif" alt="Pydantic 官方 httpx2 專案預覽圖，呈現 HTTPX2 蝴蝶標誌與專案介紹" width="1200" height="630" loading="lazy" /><figcaption>圖 1：Pydantic 官方維護的 httpx2 專案視覺識別，延續原版精神並標誌著 Lockstep Fork 的全新維護週期。（來源：<a href="https://github.com/pydantic/httpx2">pydantic/httpx2</a>）</figcaption></figure>

---

## 1. 為什麼需要 httpx2？從 `encode/httpx 0.28.1` 出發的 Lockstep Fork

`httpx2` 並非另起爐灶的全新 API 設計，而是基於 **`encode/httpx 0.28.1`（commit `b5addb6`）** 與對應 `httpcore` 的務實演進。在舊版架構中，`httpx` 與底層傳輸引擎 `httpcore` 分屬兩個獨立發布的套件，這導致了兩大長期痛點：

1. **版本漂移與相容性風險（Version Skew）：** `httpx` 的連線池行為、TLS 設定與超時控制高度依賴 `httpcore` 內部實作，當兩者獨立釋出時，常出現升級單一套件卻破壞預期行為的狀況。
2. **過時的安全與執行期假設：** 舊版 `httpx` 支援至 Python 3.8，並預設綁定 `certifi` 憑證包，無法開箱即用讀取作業系統或企業內部的根憑證（Root CA），且缺乏現代串流協定（如原生 SSE 與 WebSockets）的第一級支援。

<figure class="mfig"><img src="/images/httpx2/fig02-httpx2-official-logo.avif" alt="HTTPX2 官方蝴蝶標誌與標題文字橫幅" width="800" height="340" loading="lazy" /><figcaption>圖 2：HTTPX2 官方標誌。（來源：<a href="https://pydantic.dev/docs/httpx2/get-started/">HTTPX2 Documentation</a>）</figcaption></figure>

Pydantic 團隊將 `httpx2` 與 `httpcore2` 整合進同一個 **`uv` monorepo**，並採用 **Lockstep 版本鎖定策略**：每一個 `httpx2` 發行版本都嚴格鎖定完全相同的 `httpcore2` 版本（例如 `httpx2==2.18.0` 精確相依於 `httpcore2==2.18.0`）。同時，`httpx2` 將最低 Python 版本門檻提高至 **Python `>=3.11`**（完整測試支援 `3.11–3.15`），藉此全面採用現代 Python 的型別語法、`ExceptionGroup` 與標準函式庫最佳化。

| 比較維度 | `encode/httpx`（`0.28.1`） | `pydantic/httpx2`（`2.18.0`） |
| :--- | :--- | :--- |
| **套件打包與版本關係** | 與 `httpcore` 分離發布，存在版本漂移風險 | `uv` monorepo 管理，嚴格鎖定 `httpcore2==2.18.0` |
| **支援 Python 版本** | Python `>=3.8` | Python `>=3.11`（涵蓋 `3.11–3.15`） |
| **預設 TLS 信任來源** | 內建 `certifi` CA bundle，忽略 OS 信任存放區 | 透過 **`truststore`** 預設使用作業系統原生信任存放區 |
| **閒置 HTTP/1.1 連線池檢查** | 每次取得連線皆輪詢所有閒置連線（100 條閒置約 `~2.6 ms`） | **惰性檢查（Lazy Check）**，僅檢查目標或必要連線（100 條閒置降至 `~0.3 ms`） |
| **原生協定與編解碼** | HTTP/1.1 與 HTTP/2 基礎支援 | 新增原生 `client.sse()`、`httpx2[ws]` WebSockets、`QUERY` 方法、Zstandard 支援 |
| **安全防禦預設值** | 基礎重新導向標頭過濾 | 跨來源自動剝除 `Proxy-Authorization`、`max_line_length=1,048,576`、限制最多 5 層 `Content-Encoding`、相容 FIPS（無 `hashlib.md5`） |

<figure class="mfig"><img src="/images/httpx2/fig03-httpx-vs-httpx2-architecture.svg" alt="httpx 0.28.1 與 httpx2 2.18.0 的架構與執行期差異雙欄對照圖，比較打包方式、TLS 信任、閒置連線池與協定支援" width="960" height="440" loading="lazy" /><figcaption>圖 3：Legacy `encode/httpx (0.28.1)` 與 Lockstep Fork `pydantic/httpx2 (2.18.0)` 在套件架構、TLS 信任、連線池效能與協定支援的核心差異。（資料來源：<a href="https://pydantic.dev/docs/httpx2/get-started/migration/">HTTPX2 Migration Guide</a>）</figcaption></figure>

---

## 2. 核心架構與效能突破：Truststore、惰性連線池與快取最佳化

從 `2.0.0b1` 演進到 `2.18.0`，`httpx2` 在不破壞核心使用習慣的前提下，針對企業環境相容性與高併發微服務效能進行了多項底層改造。

### 2.1 以 `truststore` 取代 `certifi`：原生整合 OS 根憑證

在舊版 `httpx` 中，無論本機作業系統是否已經安裝了企業 Proxy、Zscaler 或內部 PKI 簽發的根憑證，`certifi` 總是只信任靜態打包的 Mozilla CA 清單，迫使開發者手動設定 `SSL_CERT_FILE` 或 `verify="/path/to/ca.pem"`。

`httpx2` 改為預設透過 **`truststore`** 呼叫作業系統原生的 TLS 驗證機制（macOS Security framework、Windows CryptoAPI 與 Linux OpenSSL 系統 CA 目錄）。這大幅降低了企業內網開發的摩擦成本，但也帶來一個**容器部署的注意事項**：如果你使用的是極簡化的 Docker 映像檔（例如未安裝 `ca-certificates` 的 Alpine 或 `distroless` 基底），OS 信任存放區可能是空的，此時務必在 `Dockerfile` 中補齊 `ca-certificates` 套件，或透過 `ssl.create_default_context()` / `certifi.where()` 明確傳入 CA 路徑。

### 2.2 惰性閒置連線池檢查（Lazy Idle Pool Check）

在高併發、多目標主機或頻繁建立短連線的微服務中，HTTP/1.1 連線池往往累積大量閒置連線。舊版 `httpcore` 在每次嘗試取得連線時，會遍歷並輪詢檢查所有閒置連線的 socket 狀態，當連線池中存在 **100 條閒置連線** 時，單次檢查開銷高達 **`~2.6 ms`**。

`httpx2` 與 `httpcore2` 改採 **惰性檢查策略**：僅在實際選中該連線準備複用時才檢查其是否已被遠端關閉，將 100 條閒置連線下的檢查延遲壓低至 **`~0.3 ms`**（將近 **9 倍** 的延遲改善），顯著降低高併發下的 CPU 與事件迴圈負擔。

### 2.3 URL 解析快取與 Cookie 建構效能提升

針對重複請求相同端點或大量攜帶 Cookie 的工作負載，`httpx2` 在熱路徑（Hot Path）加入了兩項關鍵最佳化：

- **URL 解析快取（URL Parse Cache）：** 內建最多快取 **`128` 個不重複 URL**（單一 URL 長度上限 **`2,048` 字元**），避免每次發送請求時重複執行昂貴的正規表示式與 RFC 3986 解析。
- **Cookie 標頭建構加速約 18 倍：** 重寫底層 `Cookie` 標頭序列化邏輯，在多 Cookie 情境下達到 **約 18 倍** 的建構效能提升。

---

## 3. 新一代協定與開發者體驗：`client.sse()`、`httpx2[ws]` 與 `QUERY`

除了效能與穩定性，`httpx2` 直接將過去需要額外第三方套件（例如 `httpx-sse` 或 `websockets` 黏合層）才能完成的功能納入一級 API：

1. **原生 Server-Sent Events（`client.sse()`）：** 針對 LLM 串流推論與即時事件推送場景，`httpx2` 內建 `client.sse()` 與 `async_client.sse()` 輔助方法，自動處理 `Accept: text/event-stream`、`Last-Event-ID` 斷線重連與事件區塊解析，不再需要手動拆解緩衝區行數。
2. **官方 WebSockets 擴充（`httpx2[ws]`）：** 透過安裝 `pip install "httpx2[ws]"`（或 `uv add "httpx2[ws]"`），即可使用與 `httpx2` 共享同一套連線池設定、超時、Cookie 與驗證機制的同步/非同步 WebSocket 客戶端。
3. **HTTP `QUERY` 方法支援：** 支援新興的 HTTP `QUERY` 方法（具備請求主體的安全冪等查詢語意，適合取代將過長查詢參數塞入 URL 的做法）。
4. **`Headers` 字典聯集運算子（`|` 與 `|=`）：** `httpx2.Headers` 實作了 Python 3.9+ 字典風格的 `|` 與 `|=` 運算子，讓動態合併基礎標頭與單次請求覆寫標頭的程式碼更加簡潔直覺。

```python
import httpx2

base_headers = httpx2.Headers({"Accept": "application/json", "X-Env": "prod"})
req_headers = base_headers | {"X-Request-ID": "req_01JABC"}

with httpx2.Client(base_url="https://api.example.com", headers=req_headers) as client:
    with client.sse("POST", "/v1/stream", json={"prompt": "Hello"}) as event_source:
        for sse in event_source.iter_sse():
            if sse.data == "[DONE]":
                break
            print(sse.event, sse.data)
```

---

## 4. 企業級安全強化與 FIPS 合規性

`httpx2` 在預設安全邊界上也做了多項關鍵收緊，直接消除舊版在特定邊緣條件下的安全風險：

- **跨來源自動剝除 `Proxy-Authorization`：** 當請求發生跨來源（Cross-Origin）重新導向時，不僅會剝除 `Authorization` 與 `Cookie`，現在也會嚴格剝除 `Proxy-Authorization` 標頭，防止代理伺服器憑證外洩至第三方網域。
- **標頭與狀態行長度上限（`max_line_length=1,048,576`）：** 明確設定單行最大長度為 **1 MiB（`1,048,576` bytes）**，防禦惡意伺服器透過超長回應標頭觸發記憶體耗盡（DoS）。
- **限制鏈式壓縮層數（最多 5 層 `Content-Encoding`）：** 針對如 `gzip, deflate, br` 等巢狀壓縮編碼，預設限制最多解碼 **5 層**，有效阻斷多層壓縮炸彈（Compression Bomb）攻擊。
- **無 `hashlib.md5` 的 FIPS 模式相容：** 移除內部對 `hashlib.md5` 的硬性依賴（例如 Digest Auth 或雜湊輔助路徑改採符合規範的實作或條件處理），確保在啟用 **FIPS 140-2/140-3** 的受限 Linux 環境下不會因呼叫禁用演算法而拋出 `ValueError`。

---

## 5. 相容性橋接：`httpx2.alias_httpx()` 的定位與限制

如果專案中仍有尚未升級的第三方套件直接 `import httpx`，`httpx2` 提供了 **`httpx2.alias_httpx()`** 作為過渡期的系統模組別名機制——它會在 `sys.modules` 中將 `httpx`（以及對應子模組）指向 `httpx2`。

```python
import httpx2

# 必須在任何其他套件 import httpx 之前呼叫
httpx2.alias_httpx()

import httpx  # 此時實際指向 httpx2
```

不過官方文件也明確提醒，**`alias_httpx()` 僅適合做為短期過渡方案**：它必須在任何程式碼執行 `import httpx` 之前於進入點最上方呼叫；一旦舊版套件依賴已移除，應儘速改回顯式的 `import httpx2`，以免掩蓋真實的相依關係或與靜態型別檢查器產生落差。

---

## 6. OpenAI Python SDK `v3.0.0+` 遷移實戰指南

2026 年 8 月 12 日釋出的 **OpenAI Python SDK `v3.0.0`**（PR `#3594`）正式將底層 HTTP 客戶端從 `httpx` 切換為 `httpx2`（目前最新 `3.65.0` 版本要求 `httpx2<3,>=2.12.0`）。根據官方 `httpx2.md` 與專案類型，我們可以將遷移工作劃分為四條清晰的實務路徑：

<figure class="mfig"><img src="/images/httpx2/fig04-openai-sdk-v3-migration.svg" alt="OpenAI Python SDK v3.0.0+（PR #3594）四條遷移路徑流程圖：標準客戶端、自訂客戶端與測試、TLS 與容器環境、舊版橋接逃生門" width="960" height="420" loading="lazy" /><figcaption>圖 4：OpenAI Python SDK `v3.0.0+`（PR `#3594`）的四條生產環境遷移路徑，涵蓋零設定升級、自訂傳輸層、容器 TLS 檢查與型別逃生門。（資料來源：<a href="https://github.com/openai/openai-python/blob/main/httpx2.md">openai-python httpx2.md</a>）</figcaption></figure>

### 6.1 路徑一：標準 `OpenAI()` / `AsyncOpenAI()` 零程式碼修改

如果你的應用程式僅使用標準建構子，且沒有透過 `http_client=` 傳入自訂的 `httpx.Client` 或攔截 `httpx.Response` 型別：

- **遷移成本為零**：直接升級 `openai>=3.0.0` 後，SDK 會自動透過 `httpx2` 建立連線池並享有 `truststore` 與惰性連線池檢查帶來的效能紅利。

### 6.2 路徑二：自訂 `http_client`、`with_raw_response` 與測試替身

若程式碼中有自訂連線限制、超時設定、存取原始 HTTP 回應，或撰寫了單元測試 Mock，請依下列對照表更新匯入與型別標註：

- **自訂客戶端類別：** 將 `openai.DefaultHttpxClient` / `openai.DefaultAsyncHttpxClient` 替換為 **`DefaultHttpx2Client`** 與 **`DefaultAsyncHttpx2Client`**（或是直接傳入 `httpx2.Client` / `httpx2.AsyncClient`）。
- **設定物件與例外型別：** `httpx.Timeout`、`httpx.Limits`、`httpx.Proxy`、`httpx.HTTPStatusError` 等皆改為從 `httpx2` 匯入。
- **`with_raw_response` 回傳型別：** `client.chat.completions.with_raw_response.create(...)` 所回傳的 `.http_response` 屬性現在是 **`httpx2.Response`** 而非 `httpx.Response`。
- **測試 Mock 工具（`respx` vs `httpx2.MockTransport`）：** 由於第三方套件 `respx` 預設掛勾攔截的是 `httpx` 的傳輸層，除非該工具明確支援 `httpx2`（或啟用相容別名），否則單元測試建議優先改用原生的 **`httpx2.MockTransport`**，不依賴全域 monkeypatch 即可精準模擬回應與異常。

```python
import httpx2
from openai import DefaultHttpx2Client, OpenAI

client = OpenAI(
    http_client=DefaultHttpx2Client(
        limits=httpx2.Limits(max_connections=100, max_keepalive_connections=20),
        timeout=httpx2.Timeout(60.0, connect=5.0),
    )
)

# 單元測試使用原生的 httpx2.MockTransport
transport = httpx2.MockTransport(
    lambda request: httpx2.Response(200, json={"id": "chatcmpl-test", "choices": []})
)
test_client = OpenAI(http_client=httpx2.Client(transport=transport))
```

### 6.3 路徑三：極簡容器中的 TLS CA 憑證檢核

由於 `httpx2`（以及 OpenAI SDK `v3.0.0+`）改用 OS `truststore`，在升級容器基底映像檔時，務必驗證以下兩點：

1. **Linux 極簡映像檔（Alpine / Slim / Distroless）：** 確認映像檔內已安裝系統 CA 憑證套件（例如 Debian/Ubuntu 的 `ca-certificates` 或 Alpine 的 `ca-certificates`）。
2. **企業自簽憑證（Custom Root CA）：** 若容器內無法將憑證寫入 `/etc/ssl/certs`，可透過標準 `ssl.create_default_context(cafile=...)` 建立 SSL Context 並傳入 `httpx2.Client(verify=ctx)`。

### 6.4 路徑四：無法立即替換舊版 `httpx` 的型別逃生門（Escape Hatch）

若你的系統必須將一個由其他未升級框架建立的既有 `httpx.Client` 實例傳遞給 `OpenAI(http_client=...)`，在執行期大多數 duck-typed 介面仍可運作，但靜態型別檢查器（`mypy` / `pyright`）會報錯。此時可以使用官方建議的 **`cast(Any, httpx.Client())`** 作為過渡期的型別逃生門：

```python
from typing import Any, cast
import httpx
from openai import OpenAI

legacy_client = httpx.Client()
client = OpenAI(http_client=cast(Any, legacy_client))
```

請留意此寫法僅解決靜態型別檢查，仍應規劃將該客戶端實例汰換為 `httpx2.Client`，避免同一個行程中同時維護兩套不同的連線池與 TLS 行為。

---

## 7. 升級檢核清單

準備將團隊的 Python 服務與 OpenAI SDK 遷移至 `httpx2` 時，建議依序完成以下檢查：

1. **確認 Python 版本：** 確保執行環境與 CI/CD 皆為 **Python 3.11 以上**。
2. **盤點 `import httpx` 與第三方相依：** 搜尋程式碼庫中的 `httpx.Client`、`httpx.Timeout`、`httpx.Response` 與 `DefaultHttpxClient`，並將其切換為 `httpx2` 對應符號。
3. **驗證容器與代理環境的 TLS：** 在 staging 環境測試無 `SSL_CERT_FILE` 覆寫下，OS `truststore` 是否能正常驗證外部與內部 HTTPS 端點。
4. **重構測試 Mock：** 將依賴 `respx` 攔截 `OpenAI` 請求的測試，逐步遷移至 `httpx2.MockTransport`。
5. **善用原生協定功能：** 評估移除額外的 `httpx-sse` 等膠水套件，改用 `httpx2` 內建的 `client.sse()` 與 `httpx2[ws]`，減少傳遞相依數量。

<p class="mfig-source-note"><span class="mfig-source-label">延伸閱讀與官方原始參考連結</span> <a href="https://github.com/pydantic/httpx2">pydantic/httpx2</a> · <a href="https://pypi.org/project/httpx2/">PyPI: httpx2</a> · <a href="https://pydantic.dev/docs/httpx2/get-started/">HTTPX2 Get Started</a> · <a href="https://pydantic.dev/docs/httpx2/get-started/migration/">HTTPX2 Migration Guide</a> · <a href="https://pydantic.dev/docs/httpx2/guides/compatibility/">HTTPX2 Compatibility Guide</a> · <a href="https://github.com/pydantic/httpx2/blob/main/src/httpx2/CHANGELOG.md">httpx2 CHANGELOG.md</a> · <a href="https://github.com/openai/openai-python/releases/tag/v3.0.0">openai-python v3.0.0 Release</a> · <a href="https://github.com/openai/openai-python/pull/3594">openai-python PR #3594</a> · <a href="https://github.com/openai/openai-python/blob/main/httpx2.md">openai-python httpx2.md</a></p>
