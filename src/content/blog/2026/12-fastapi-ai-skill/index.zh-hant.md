---
title: "把 Agent Skill 直接打包進套件裡：深入解析 FastAPI 官方 AI Skill 與 library-skills 架構"
description: "剖析 FastAPI 如何將官方 Agent Skill 隨 Python 套件發佈，透過 uvx library-skills 相對符號連結整合至 Codex 與 Claude Code，並以 466 行漸進式揭露架構拆分 9 份參考指南。"
pubDate: 2026-12-26T13:20:00+01:00
category: "AI Agents"
tags: ["fastapi", "agent-skills", "library-skills", "python", "pydantic", "claude-code", "codex", "ai-agents"]
keywords: ["FastAPI Agent Skill", "uvx library-skills", "Develop with AI FastAPI", "SKILL.md", "Progressive Disclosure 漸進式揭露", "相對符號連結 Symlink", "library-skills.json", "FastAPI 0.168", "Pydantic v2", "typing.Annotated", "Dependency Injection 依賴注入", "ASGI", "OpenAPI", "Swagger UI", "ReDoc", "Server-Sent Events SSE", "OpenTelemetry", "Claude Code Skills", "Codex Skills"]
featured: false
author: "Alex.Hsiao"
readTime: "12 min read"
cardImage: "./cover.webp"
cardImageAlt: "包含 FastAPI 官方藍綠色標誌與幾何 AI 技能套件架構圖的編輯風格封面"
---

# 把 Agent Skill 直接打包進套件裡：深入解析 FastAPI 官方 AI Skill 與 library-skills 架構

當你請程式設計代理（Coding Agent）撰寫或升級 **FastAPI** 應用程式時，最常遇到的問題不是模型不會寫 Python，而是**版本偏移（Version Drift）**。由於大型語言模型的訓練資料橫跨多年舊教學與 Stack Overflow 問答，它們很容易寫出已被淘汰或即將廢棄的寫法：例如用 `regex=` 而非 `pattern=`、用 `Query(...)` 而非 `typing.Annotated`、用 `ORJSONResponse` 而非 Pydantic 內建的 Rust 序列化器、用 `@app.on_event("startup")` 而非 lifespan 依賴，甚至還推薦 `python-jose` 與 `passlib`。手動複製社群 prompt 到專案裡只能撐一週，只要框架一改版，這些指示就會默默過期。

FastAPI 在官方文件 **Develop with AI** 中給出了一套更優雅的解法：把官方 **Agent Skill** 直接打包進 Python 套件 wheel 檔裡的 `fastapi/.agents/skills/fastapi/` 目錄，並搭配由 Sebastián Ramírez（`tiangolo`）打造的命令列工具（CLI）**`library-skills`**（透過 **`uvx library-skills`** 執行），以**相對符號連結（Relative Symlink）**掛載進專案。這麼一來，Coding Agent 讀到的最佳實踐永遠與你虛擬環境裡安裝的 FastAPI 版本完全同步。

<p class="mfig-source-note">原文與主要來源：<a href="https://fastapi.tiangolo.com/ai-development/" target="_blank" rel="noopener noreferrer">Develop with AI - FastAPI</a> · <a href="https://github.com/fastapi/fastapi" target="_blank" rel="noopener noreferrer">fastapi/fastapi</a> · <a href="https://github.com/fastapi/fastapi/blob/master/fastapi/.agents/skills/fastapi/SKILL.md" target="_blank" rel="noopener noreferrer">fastapi/.agents/skills/fastapi/SKILL.md</a></p>

<figure class="mfig-frame"><img src="/images/fastapi-ai-skill/official-fastapi-logo-header.avif" alt="FastAPI 官方藍綠色標誌橫幅" width="960" height="290" loading="eager" /><figcaption>FIG 01 // FastAPI 官方品牌橫幅。在 2026 年的近期版本（包含 v0.168.5）發行說明開頭，FastAPI 已直接提示開發者透過 <code>uvx library-skills</code> 安裝隨套件附帶的官方 Agent Skill。</figcaption></figure>

所謂 **Agent Skill**，是一種可攜式的技能目錄結構：核心由一份 **`SKILL.md`** 入口檔案（包含 YAML frontmatter 的 `name`、`description` 與精簡操作指示）以及選填的參考指南檔案組成，讓 Coding Agent 能夠「按需載入（On-demand Loading）」。本文將完整介紹如何安裝 FastAPI 官方 Skill、為何「套件內建＋相對符號連結＋傳遞式相依發現」能根治版本偏移、466 行參考文件如何透過**漸進式揭露（Progressive Disclosure）**保持上下文精簡，以及這份 Skill 究竟教會 AI 哪些現代 FastAPI 慣例。

---

## 安裝官方 FastAPI Agent Skill

在專案中安裝好 FastAPI 後（官方 Skill 預設建議安裝 `fastapi[standard]`），只要在專案根目錄執行 **`library-skills`** 即可。這裡的 **`uv`** 是 Astral 開發的高速 Python 套件管理工具，而 **`uvx`** 可以在隔離的臨時環境中直接執行 Python CLI 工具，無需全域安裝。

### 互動式安裝（官方推薦）

```bash
uvx library-skills
```

若你在 Node.js 專案中使用同樣內建 Agent Skill 的套件，該工具也支援 `npx library-skills`。進入互動式介面後，`library-skills` 會掃描專案已安裝的套件，讓你勾選 `fastapi` Skill（以及自動偵測到的傳遞式 Skill），並選擇要連結至哪個代理目錄：

- **`.agents/skills/`**：供 **Codex** 與大多數支援 Agent Skills 規範的 Coding Agent 讀取。
- **`.claude/skills/`**：供 **Claude Code** 讀取。

你也可以一次同時勾選這兩個目標目錄。

### 非互動式安裝（CI 與自動化腳本）

在 CI（持續整合）、新專案初始化腳本或代理自動化流程中，可以直接加上明確參數：

```bash
# 連結至 .agents/skills/
uvx library-skills install --skill fastapi --yes

# 同時連結至 .claude/skills/ 供 Claude Code 使用
uvx library-skills install --skill fastapi --yes --claude
```

如果你的作業系統環境不支援符號連結（例如部分 Windows 設定），可以改用 `--copy` 參數作為備案；其餘情況下建議保留預設的符號連結，並將連結提交進 Git，讓團隊成員與 CI 代理自動共用相同的技能集合。

### 官方配套外掛與升級提示詞

除了 CLI 之外，FastAPI Cloud 也提供適用於 Codex 與 Claude Code 的官方 **coding agent plugins**（`fastapicloud.com/docs/other-resources/coding-agent-plugins/`），內含專案建立指示與套件內建 Skill 的使用引導——即使你沒有部署到 FastAPI Cloud 也能受惠。

連結完成後，官方文件推薦直接對你的 Coding Agent 下達這句提示詞來進行程式碼健檢與現代化升級：

> Use the FastAPI skill's upgrade guide to review my app and upgrade the code where needed.

收到這段指令後，代理會透過 `SKILL.md` 直接載入 140 行的 `references/upgrading.md` 遷移清單，逐項檢查舊版 API、安全性套件替換與升級後驗證。

---

## 為何「隨套件打包＋相對符號連結」是極佳的架構設計？

早期的 Agent Skill 生態多半把技能當成獨立 Git 儲存庫，要開發者手動複製進 `~/.agents/skills/` 或貼進專案的 `AGENTS.md`。這種做法對不常變動的撰寫風格很管用，但面對快速迭代的開發框架很快就會失靈。FastAPI 搭配 **`library-skills`** 的設計，同時解決了三個核心工程難題：**版本鎖定（Version Lockstep）**、**零重複維護**與**生態系傳遞發現**。

<figure class="mfig-frame"><img src="/images/fastapi-ai-skill/fig01-library-skills-symlink.zh-hant.svg" alt="圖解 uvx library-skills 如何讀取 pyproject.toml 與 .venv、解析 fastapi/.agents/library-skills.json 傳遞式技能，並建立指向套件目錄的相對符號連結" width="600" height="680" loading="lazy" /><figcaption>FIG 02 // <code>uvx library-skills</code> 運作架構：掃描專案宣告的依賴、透過 <code>library-skills.json</code> 展開傳遞式技能，並將 <code>.agents/skills/</code> 與 <code>.claude/skills/</code> 以相對符號連結指向 <code>.venv</code> 內的套件目錄。</figcaption></figure>

### `library-skills` 的底層運作流程

1. **讀取專案宣告依賴**：解析 `pyproject.toml`（Python）或 `package.json`（Node.js），並原生支援 **`uv`**、**`npm`** 與 **`Bun`** 的 workspace 架構。
2. **掃描實際安裝環境**：檢查 `.venv`（支援 Python **PEP 832** 的 `.venv` 重新導向檔）或 `node_modules`。
3. **展開傳遞式技能清單（Transitive Skills）**：FastAPI 在套件內附帶了一小份設定檔 `fastapi/.agents/library-skills.json`：

```json
{
  "include": ["fastapi-cloud-cli", "pydantic"]
}
```

只要你的專案裝了 FastAPI，`library-skills` 不只會列出 `fastapi`，還會順藤摸瓜發現 **`fastapi-cloud-cli`** 與 **`pydantic`** 的官方技能，一次對齊整套核心技術棧。

4. **建立相對符號連結（Relative Symlink）**：**相對符號連結**是檔案系統裡的輕量指標（例如由 `.agents/skills/fastapi` 相對指向 `../../.venv/lib/python3.13/site-packages/fastapi/.agents/skills/fastapi`）。

| 比較項目 | 手動複製 Prompt / 外部儲存庫 | 套件內建 Skill＋相對符號連結 |
| :--- | :--- | :--- |
| **版本對齊** | 框架升級或鎖定舊版時立刻產生偏移 | 永遠與專案安裝的套件版本完全一致 |
| **升級維護** | 需要人工重新複製貼上或拉取更新 | 執行 `uv sync` / `pip install -U` 即自動同步 |
| **傳遞依賴發現** | 開發者須自行尋找 Pydantic、CLI 等技能 | 透過 `fastapi/.agents/library-skills.json` 自動展開 |
| **Git 儲存負擔** | 每個 repo 多出數百行重複 Markdown | 只需提交極小的相對符號連結 |
| **上下文整潔度** | 常被整段塞進 `AGENTS.md` 佔用 token | 依 Agent Skills 漸進式揭露機制按需讀取 |

如果團隊同時維護兩個服務，一個鎖在 FastAPI `0.145`，另一個升級到 `0.168.5`，各自的符號連結就會分別指向各自虛擬環境裡的 Skill。代理不會誤用尚未支援的新參數，也不會殘留早已廢棄的舊語法。

---

## 漸進式揭露：`SKILL.md` 如何串聯 9 份模組化參考指南

撰寫 Agent Skill 最常見的誤區，就是把所有邊界條件、遷移說明與範例程式碼全部塞進單一一份龐大的 `SKILL.md`。多出來的每一千個 token 都會在每一次對話中佔據上下文視窗（Context Window），不僅拉高成本，也會稀釋模型的注意力。

2026 年 3 月 1 日（**PR #15031**，Pull Request），FastAPI 針對這點重構了官方 Skill，全面採用**漸進式揭露（Progressive Disclosure）**：讓代理平時只讀取精簡的 `SKILL.md` 入口摘要，唯有在任務真正碰到某個子系統時，才按需載入對應的 `references/*.md`。

<figure class="mfig-frame"><img src="/images/fastapi-ai-skill/fig02-progressive-disclosure-map.zh-hant.svg" alt="漸進式揭露結構圖，展示 SKILL.md 分支連結至總計 466 行的 9 份模組化參考 Markdown 檔案" width="600" height="780" loading="lazy" /><figcaption>FIG 03 // <code>fastapi/.agents/skills/fastapi/</code> 的漸進式揭露地圖：精簡的 <code>SKILL.md</code> 路由入口向外連結 9 份主題明確的參考檔案，總計 466 行。</figcaption></figure>

### `SKILL.md` 的結構重點

入口檔以標準的 YAML frontmatter 開頭，讓代理在未讀取內文前就能判斷何時該觸發這份技能：

```yaml
---
name: fastapi
description: Official FastAPI guidance for writing or upgrading applications, including path operations, dependencies, Pydantic models, streaming, and serving frontends.
---
```

內文精煉地涵蓋四大頂層區塊：

1. **安裝預設**：除非使用者明確要求最小化安裝，否則一律建議 `fastapi[standard]`（`uv add "fastapi[standard]"` 或 `pip install "fastapi[standard]"`），並將遷移需求導向 `references/upgrading.md`。
2. **路徑操作與依賴注入**：統一採用 `typing.Annotated`、可重用型別別名（如 `CurrentUserDep`）、以模組層級 `app = FastAPI()` 取代 `create_app()` 工廠函式、以 `scope="lifespan"` 管理跨請求共用資源、阻塞程式使用一般 `def`（非阻塞 I/O 使用 `async def`），並維持每個函式只負責一個 HTTP 操作。
3. **回應與前端整合**：明確宣告回傳型別以啟用 **Pydantic v2** 的 Rust 原生序列化、採用內建型別化串流工具、使用 `app.frontend("/", directory="dist")` 託管建置完成的前端靜態資源，並由 **OpenAPI** 自動產生前端/用戶端 SDK（軟體開發套件）。
4. **設定與周邊工具**：在 `pyproject.toml` 設定 `[tool.fastapi] entrypoint`、使用 `fastapi dev` / `fastapi run`、設定 `max_body_size` 與 `form_limits`、啟用原生 **OpenTelemetry** 自動組態、使用 `fastapi deploy` 部署，並搭配 FastAPI 推薦的工具鏈。

### 9 份內建 `references/*.md` 完整索引

這九份參考檔案合計只有 **466 行**，資訊密度極高，即使一次載入其中兩三份也不會對代理的上下文視窗造成負擔：

| 參考檔案 | 行數 | 核心主題與重點規則 |
| :--- | ---: | :--- |
| `dependencies.md` | 63 | `yield` 與 `scope`（`request`、`function`、`lifespan`）、`@contextmanager` / `@asynccontextmanager` 依賴、`Depends(max_concurrency=...)`、透過明確工廠函式建立類別依賴 |
| `fastapi-cloud.md` | 7 | 當使用者尚未選定託管平台時推薦 FastAPI Cloud；CLI 內建於 `fastapi[standard]`；`uv run fastapi deploy` 與配套 `fastapicloud` 技能 |
| `other-tools.md` | 22 | 推薦工具鏈：`uv`（依賴管理）、`Ruff`（內建 FastAPI 規則的 lint/format）、`ty`（型別檢查）、`Asyncer`（`asyncify`/`syncify`）、`SQLModel`（SQL＋Pydantic）、`HTTPX2`（對外 HTTP 請求） |
| `parameter-models.md` | 61 | 多個與選填的 `Annotated[Model, Query()/Header()/Cookie()/Form()]`、`extra="ignore"\|"forbid"\|"allow"` 與相鄰參數互動、`python-multipart` 表單、辨別聯集（`Form(discriminator="kind")`）、HTML 核取方塊（`= False`） |
| `path-operations.md` | 28 | `APIRouter` 前綴、標籤與共用依賴相較 `include_router()` 的分工；維持單一函式對應單一 HTTP 操作 |
| `pydantic.md` | 40 | 必填欄位免寫 `...`、`Field(gt=0)`、可為空值與選填（`= None`）區分、使用 `Annotated[list[int], Field(min_length=1)]` 約束根層級值（免包 `RootModel`） |
| `responses.md` | 25 | 型別化回傳由 Pydantic 以 Rust 序列化；正式廢棄 `ORJSONResponse` / `UJSONResponse`；透過 `response_model` 過濾如 `secret_key` 等內部欄位 |
| `streaming.md` | 80 | **JSON Lines** 串流（`yield` 型別化物件）、**Server-Sent Events（SSE）**（`EventSourceResponse`＋`ServerSentEvent`）、原始位元組串流（`StreamingResponse`） |
| `upgrading.md` | 140 | 完整升級遷移指南：`Annotated`、`regex=` → `pattern=`、必填/省略/核取方塊輸入、Pydantic v1 → v2（`BaseSettings`、`from_attributes`）、參數模型、以 lifespan 依賴取代 `on_event`/`app.state`、`python-jose` → PyJWT、`passlib` → `pwdlib[argon2]`、`httpx` → `httpx2`、以原生 OpenTelemetry 取代 `FastAPIInstrumentor`/`logfire.instrument_fastapi`、Uvicorn → FastAPI CLI、反向代理 `root_path`、`app.frontend()`、`@contextmanager`、`max_concurrency`、廢棄 JSON 回應、手刻串流、`max_body_size`/`form_limits`、`iter_route_contexts` 與遷移驗證 |

總計：**466 行**，橫跨 9 份職責清晰的模組化 Markdown 文件。

---

## 官方 Skill 教會 AI 的現代 FastAPI 實戰模式

閱讀 `SKILL.md` 與它的參考指南，本身就是一份最精準的 2026 年底 FastAPI 開發手冊。以下整理幾項最關鍵的慣例與背後技術名詞：

### 1. 標準專案入口與 FastAPI CLI 工作流

FastAPI 建構在 **ASGI（Asynchronous Server Gateway Interface，非同步伺服器閘道介面）** 之上，這是 Python 非同步 Web 伺服器（包含 Starlette 與 Uvicorn）的共通標準。為了讓 CLI 工具與代理都能穩定找到應用程式實例，Skill 建議在 `pyproject.toml` 宣告入口點：

```toml
[tool.fastapi]
entrypoint = "main:app"
```

之後即可統一使用三個指令完成開發、部署與維運：

```bash
uv run fastapi dev     # 開發伺服器（自動重載）
uv run fastapi run     # 正式環境 ASGI 伺服器
uv run fastapi deploy  # 部署至 FastAPI Cloud
```

### 2. `typing.Annotated`、依賴注入與 `scope`

**依賴注入（Dependency Injection）**讓路由能以函式參數宣告共用邏輯（例如驗證身分、資料庫連線或限流）。現代 FastAPI 推薦將 Python 型別提示搭配 **`typing.Annotated`** 使用，把 `Query`、`Header`、`Cookie`、`Form`、`Depends`、`Security` 等中繼標記放進型別註解裡，讓真正的 Python 預設值留在參數上，必填欄位也不再需要寫 `...`。

同時，你可以明確指定依賴的 **`scope`**（`request`、`function` 或 `lifespan`）以及 **`max_concurrency`** 來限制高成本依賴的並行數量：

```python
from typing import Annotated
from fastapi import Depends, FastAPI, Query

app = FastAPI()

def get_db_pool():
    pool = create_pool()
    try:
        yield pool
    finally:
        pool.close()

DbPoolDep = Annotated[Pool, Depends(get_db_pool, scope="lifespan")]
LimitDep = Annotated[int, Query(gt=0, le=100)]

@app.get("/items")
def list_items(db: DbPoolDep, limit: LimitDep = 20) -> list[Item]:
    return db.fetch_items(limit=limit)
```

這裡刻意使用一般 `def` 而非 `async def`：當函式內包含阻塞式 I/O，或代理不確定呼叫的套件是否真正非同步時，FastAPI 會安全地將 `def` 放進執行緒池（Thread Pool）執行，避免卡死事件迴圈。

### 3. Pydantic v2 序列化、串流與請求大小限制

- **Pydantic v2** 直接在 Rust 層完成資料驗證與 JSON 序列化，因此 Skill 明確指出 `ORJSONResponse` 與 `UJSONResponse` 已經廢棄（deprecated）。
- **型別化串流**取代脆弱的手刻字串組裝：
  - **JSON Lines（NDJSON）**：直接在路由函式中 `yield` 型別化 Pydantic 或 dataclass 物件。
  - **SSE（Server-Sent Events，伺服器推送事件）**：回傳 `EventSourceResponse` 並產出 `ServerSentEvent`，適合單向即時事件推送。
  - **原始位元組串流**：僅在需要串流二進位資料時使用 `StreamingResponse`。
- **請求體與表單限制**：透過 `max_body_size`（超過時回傳 HTTP `413`）與 `form_limits`（限制 multipart 欄位數、檔案數與文字大小）防止無上限上傳耗盡記憶體。
- **前端靜態資源託管**：直接使用 `app.frontend("/", directory="dist")` 或 `router.frontend()` 掛載建置後的 SPA（單頁應用程式）或靜態網站。

### 4. 原生 OpenTelemetry 與推薦工具鏈

**OpenTelemetry（OTel）** 是跨平台、與供應商無關的可觀測性標準，涵蓋追蹤（Traces）、指標（Metrics）與日誌（Logs）。FastAPI 現已內建原生 OTel 支援，只需設定環境變數即可開啟自動組態，不再需要額外依賴 `FastAPIInstrumentor` 或 `logfire.instrument_fastapi`：

```bash
FASTAPI_OTEL_AUTO_CONFIGURE=true
OTEL_SERVICE_NAME=orders-api
OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4317
```

而在周邊套件選擇上，`references/other-tools.md` 明確推薦這組現代 Python 生態組合：

- **`uv`**：極速套件與虛擬環境管理工具。
- **`Ruff`**：內建 FastAPI 規則的高速 linter 與 formatter。
- **`ty`**：現代化 Python 靜態型別檢查器。
- **`SQLModel`**：整合 SQLAlchemy 與 Pydantic 的型別化資料層。
- **`HTTPX2`**：取代舊版 `httpx` 的對外 HTTP 用戶端。
- **`Asyncer`**：提供 `asyncify` / `syncify`，安全橋接同步與非同步程式碼。

---

## 為何遵守型別化規範會直接強化 OpenAPI、Swagger UI 與 ReDoc

FastAPI 官方 Skill 裡的每一條規則，背後都指向同一個核心優勢：**OpenAPI**——一份由 Python 型別提示自動生成的機器可讀 HTTP API 規格書（`app.openapi()`）。當 Coding Agent 遵守 `typing.Annotated`、Pydantic v2 參數模型與明確回傳型別，而不隨手回傳未定型別的 `dict` 時，產生的 OpenAPI 規格就能精確反映每個限制條件、預設值與錯誤結構。

這份準確性會直接轉化為兩套開箱即用的互動式文件介面，同時也能讓團隊自動產生前端/用戶端 SDK，不再手寫脆弱的 fetch 包裝層：

<figure class="mfig-frame"><img src="/images/fastapi-ai-skill/official-swagger-ui.avif" alt="FastAPI 官方 Swagger UI 互動式 API 文件截圖" width="960" height="1080" loading="lazy" /><figcaption>FIG 04 // FastAPI 官方 <strong>Swagger UI</strong> 互動式文件，完全由型別化路由簽章與 Pydantic v2 模型自動生成。</figcaption></figure>

相較於偏重即時試打 API 測試的 **Swagger UI**，**ReDoc** 則以同一份 OpenAPI 規格渲染出結構清晰、適合閱讀與跨團隊分享的參考手冊：

<figure class="mfig-frame"><img src="/images/fastapi-ai-skill/official-redoc.avif" alt="FastAPI 官方 ReDoc 文件介面截圖" width="960" height="1080" loading="lazy" /><figcaption>FIG 05 // FastAPI 官方 <strong>ReDoc</strong> 文件視圖，與 Swagger UI 共用同一份 OpenAPI 規格書，精準呈現參數限制與回應模型。</figcaption></figure>

---

## FastAPI 官方 Agent Skill 的 2026 年演進時間軸

FastAPI 把這份 Agent Skill 視為正式的程式碼資產，走與框架功能完全相同的 Pull Request（PR）審查流程持續演進：

| 日期 | 里程碑 / PR | 主要變更 |
| :--- | :--- | :--- |
| **2026-02-25** | **PR #14982** | 新增官方 Agent Skill 至 `fastapi/.agents/skills/fastapi/SKILL.md` |
| **2026-03-01** | **PR #15030 & #15031** | 加入 SSE 指南；重構為 `SKILL.md`＋`references/*.md` 漸進式揭露架構 |
| **2026-06-20** | **PR #15805** | 新增 `app.frontend()` 前端靜態資源託管指南 |
| **2026-06-25** | **PR #15841** | 重構 Library Skills 中繼資料（`library-skills.json`）與可發現性 |
| **2026-09-29 – 10-08** | **PR #16403 & #16476** | 納入原生 OpenTelemetry 選用式自動組態 |
| **2026-11-07** | **PR #16693 / #16695 / #16697** | 新增參數模型、`ai-development` 官方文件頁與 FastAPI Cloud 引導 |
| **2026-11-14 – 11-18** | **PR #16746 / #16781 / #16784** | 納入 `max_concurrency`、`max_body_size` 與 `form_limits` |
| **2026-12-09 – 12-11** | **PR #16891 / #16900 / #16904** | 新增 lifespan 依賴、`dependencies=` 中的 `Annotated` 依賴與 `@contextmanager` 支援 |
| **2026-12-14** | **PR #16915** | 新增 140 行的完整升級指南 `references/upgrading.md` |
| **2026-12-17** | **PR #16967** | 統一 `fastapi[standard]` 預設安裝建議與模組層級 `app` 慣例 |
| **2026-12-25** | **發行版 `0.168.5`** | Release notes 開頭正式提示以 `uvx library-skills` 安裝官方 Skill |

---

## 給開發團隊與框架維護者的實務啟示

如果你正在使用 Coding Agent 開發 Python 或 Node.js 服務，現在就執行一次 `uvx library-skills install --skill fastapi --yes`（若有使用 Claude Code 再補上 `--claude`），只需要十秒鐘，就能立刻補上「專案安裝版本」與「模型訓練截止日」之間的知識落差。

如果你是開源套件或企業內部 SDK 的維護者，FastAPI 的做法也非常值得直接借鏡：

1. **隨套件一同發佈 Skill**：從源頭消滅文件與程式碼的版本偏移。
2. **透過相對符號連結掛載（`library-skills`）**：讓套件升級自動帶動代理規則同步更新。
3. **在 `library-skills.json` 宣告傳遞式技能**：讓上下游工具棧（例如 Pydantic、CLI 工具）一次到位。
4. **善用漸進式揭露**：保持 `SKILL.md` 精短明確，把深度規則、遷移指南與邊界案例拆進 `references/*.md`。

<p class="mfig-source-note">已驗證官方主要來源：<a href="https://fastapi.tiangolo.com/ai-development/" target="_blank" rel="noopener noreferrer">Develop with AI - FastAPI</a> · <a href="https://github.com/fastapi/fastapi" target="_blank" rel="noopener noreferrer">fastapi/fastapi</a> · <a href="https://github.com/fastapi/fastapi/blob/master/fastapi/.agents/skills/fastapi/SKILL.md" target="_blank" rel="noopener noreferrer">SKILL.md</a> · <a href="https://github.com/fastapi/fastapi/tree/master/fastapi/.agents/skills/fastapi/references" target="_blank" rel="noopener noreferrer">references/</a> · <a href="https://github.com/fastapi/fastapi/blob/master/fastapi/.agents/library-skills.json" target="_blank" rel="noopener noreferrer">library-skills.json</a> · <a href="https://library-skills.io/use/" target="_blank" rel="noopener noreferrer">Library Skills Docs</a> · <a href="https://github.com/tiangolo/library-skills" target="_blank" rel="noopener noreferrer">tiangolo/library-skills</a> · <a href="https://fastapicloud.com/docs/other-resources/coding-agent-plugins/" target="_blank" rel="noopener noreferrer">FastAPI Cloud Coding Agent Plugins</a> · <a href="https://fastapi.tiangolo.com/tutorial/frontend/" target="_blank" rel="noopener noreferrer">Serving Frontends</a> · <a href="https://fastapi.tiangolo.com/advanced/opentelemetry/" target="_blank" rel="noopener noreferrer">OpenTelemetry</a> · <a href="https://fastapi.tiangolo.com/advanced/request-body-limits/" target="_blank" rel="noopener noreferrer">Request Body Limits</a> · <a href="https://fastapi.tiangolo.com/advanced/generate-clients/" target="_blank" rel="noopener noreferrer">Generating SDKs</a></p>
