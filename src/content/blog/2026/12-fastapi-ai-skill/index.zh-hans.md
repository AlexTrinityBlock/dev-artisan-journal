---
title: "把 Agent Skill 直接打包进包里：深入解析 FastAPI 官方 AI Skill 与 library-skills 架构"
description: "剖析 FastAPI 如何将官方 Agent Skill 随 Python 包发布，通过 uvx library-skills 相对符号链接集成到 Codex 与 Claude Code，并以 466 行渐进式披露架构拆分 9 份参考指南。"
pubDate: 2026-12-26T13:20:00+01:00
category: "AI Agents"
tags: ["fastapi", "agent-skills", "library-skills", "python", "pydantic", "claude-code", "codex", "ai-agents"]
keywords: ["FastAPI Agent Skill", "uvx library-skills", "Develop with AI FastAPI", "SKILL.md", "Progressive Disclosure 渐进式披露", "相对符号链接 Symlink", "library-skills.json", "FastAPI 0.168", "Pydantic v2", "typing.Annotated", "Dependency Injection 依赖注入", "ASGI", "OpenAPI", "Swagger UI", "ReDoc", "Server-Sent Events SSE", "OpenTelemetry", "Claude Code Skills", "Codex Skills"]
featured: false
author: "Alex.Hsiao"
readTime: "12 min read"
cardImage: "./cover.webp"
cardImageAlt: "包含 FastAPI 官方蓝绿色标志与几何 AI 技能包架构图的编辑风格封面"
---

# 把 Agent Skill 直接打包进包里：深入解析 FastAPI 官方 AI Skill 与 library-skills 架构

当你让编程代理（Coding Agent）编写或升级 **FastAPI** 应用时，最常见的问题不是模型不会写 Python，而是**版本偏移（Version Drift）**。由于大语言模型的训练语料横跨多年旧教程与 Stack Overflow 问答，它们很容易写出已被淘汰或即将废弃的写法：例如用 `regex=` 而不是 `pattern=`、用 `Query(...)` 而不是 `typing.Annotated`、用 `ORJSONResponse` 而不是 Pydantic 内置的 Rust 序列化器、用 `@app.on_event("startup")` 而不是 lifespan 依赖，甚至还推荐 `python-jose` 和 `passlib`。手动复制社区 prompt 到仓库里只能管用一周，只要框架一发新版，这些规则就会悄悄过时。

FastAPI 在官方文档 **Develop with AI** 中给出了一套更优雅的解法：把官方 **Agent Skill** 直接打包进 Python 包 wheel 里的 `fastapi/.agents/skills/fastapi/` 目录，并配合由 Sebastián Ramírez（`tiangolo`）打造的命令行工具（CLI）**`library-skills`**（通过 **`uvx library-skills`** 执行），以**相对符号链接（Relative Symlink）**挂载进项目。这样一来，Coding Agent 读到的最佳实践永远与你虚拟环境中安装的 FastAPI 版本完全同步。

<p class="mfig-source-note">原文与主要来源：<a href="https://fastapi.tiangolo.com/ai-development/" target="_blank" rel="noopener noreferrer">Develop with AI - FastAPI</a> · <a href="https://github.com/fastapi/fastapi" target="_blank" rel="noopener noreferrer">fastapi/fastapi</a> · <a href="https://github.com/fastapi/fastapi/blob/master/fastapi/.agents/skills/fastapi/SKILL.md" target="_blank" rel="noopener noreferrer">fastapi/.agents/skills/fastapi/SKILL.md</a></p>

<figure class="mfig-frame"><img src="/images/fastapi-ai-skill/official-fastapi-logo-header.avif" alt="FastAPI 官方蓝绿色标志横幅" width="960" height="290" loading="eager" /><figcaption>FIG 01 // FastAPI 官方品牌横幅。在 2026 年的近期版本（包括 v0.168.5）发布说明开头，FastAPI 已直接提示开发者通过 <code>uvx library-skills</code> 安装随包附带的官方 Agent Skill。</figcaption></figure>

所谓 **Agent Skill**，是一种可移植的技能目录结构：核心由一份 **`SKILL.md`** 入口文件（包含 YAML frontmatter 的 `name`、`description` 与精简操作指南）以及可选的参考文档组成，让 Coding Agent 能够“按需加载（On-demand Loading）”。本文将完整介绍如何安装 FastAPI 官方 Skill、为何“包内内置＋相对符号链接＋传递式依赖发现”能根治版本偏移、466 行参考文档如何通过**渐进式披露（Progressive Disclosure）**保持上下文精简，以及这份 Skill 究竟教会 AI 哪些现代 FastAPI 惯例。

---

## 安装官方 FastAPI Agent Skill

在项目中安装好 FastAPI 后（官方 Skill 默认推荐安装 `fastapi[standard]`），只要在项目根目录运行 **`library-skills`** 即可。这里的 **`uv`** 是 Astral 开发的高速 Python 包管理工具，而 **`uvx`** 可以在隔离的临时环境中直接运行 Python CLI 工具，无需全局安装。

### 交互式安装（官方推荐）

```bash
uvx library-skills
```

如果你在 Node.js 项目中使用同样内置 Agent Skill 的包，该工具也支持 `npx library-skills`。进入交互式界面后，`library-skills` 会扫描项目已安装的依赖，让你勾选 `fastapi` Skill（以及自动探测到的传递式 Skill），并选择要链接到哪个代理目录：

- **`.agents/skills/`**：供 **Codex** 以及大多数支持 Agent Skills 规范的 Coding Agent 读取。
- **`.claude/skills/`**：供 **Claude Code** 读取。

你也可以一次同时勾选这两个目标目录。

### 非交互式安装（CI 与自动化脚本）

在 CI（持续集成）、新项目初始化脚本或代理自动化流程中，可以直接传入明确参数：

```bash
# 链接到 .agents/skills/
uvx library-skills install --skill fastapi --yes

# 同时链接到 .claude/skills/ 供 Claude Code 使用
uvx library-skills install --skill fastapi --yes --claude
```

如果你的操作系统环境不支持符号链接（例如部分 Windows 配置），可以改用 `--copy` 参数作为备选；其余情况下建议保留默认的符号链接，并将链接提交到 Git，让团队成员和 CI 代理自动共享同一套技能集合。

### 官方配套插件与升级提示词

除了 CLI 之外，FastAPI Cloud 也提供面向 Codex 和 Claude Code 的官方 **coding agent plugins**（`fastapicloud.com/docs/other-resources/coding-agent-plugins/`），内置项目创建指导和包内 Skill 的使用引导——即使你没有部署到 FastAPI Cloud 也能受益。

链接完成后，官方文档推荐直接对你的 Coding Agent 发送这句提示词，进行代码审查和现代化升级：

> Use the FastAPI skill's upgrade guide to review my app and upgrade the code where needed.

收到指令后，代理会通过 `SKILL.md` 直接加载 140 行的 `references/upgrading.md` 迁移清单，逐项检查旧版 API、安全依赖替换与升级后验证。

---

## 为何“随包打包＋相对符号链接”是极佳的架构设计？

早期的 Agent Skill 生态大多把技能当作独立 Git 仓库，要求开发者手动复制到 `~/.agents/skills/` 或贴进项目的 `AGENTS.md`。这种做法对不常变动的编码风格很有效，但面对快速迭代的框架很快就会失灵。FastAPI 配合 **`library-skills`** 的设计，同时解决了三个核心工程难题：**版本锁定（Version Lockstep）**、**零重复维护**与**生态传递发现**。

<figure class="mfig-frame"><img src="/images/fastapi-ai-skill/fig01-library-skills-symlink.zh-hans.svg" alt="图解 uvx library-skills 如何读取 pyproject.toml 与 .venv、解析 fastapi/.agents/library-skills.json 传递式技能，并建立指向包目录的相对符号链接" width="600" height="680" loading="lazy" /><figcaption>FIG 02 // <code>uvx library-skills</code> 运行架构：扫描项目声明的依赖、通过 <code>library-skills.json</code> 展开传递式技能，并将 <code>.agents/skills/</code> 与 <code>.claude/skills/</code> 以相对符号链接指向 <code>.venv</code> 内的包目录。</figcaption></figure>

### `library-skills` 的底层工作流程

1. **读取项目声明依赖**：解析 `pyproject.toml`（Python）或 `package.json`（Node.js），并原生支持 **`uv`**、**`npm`** 和 **`Bun`** 的 workspace 架构。
2. **扫描实际安装环境**：检查 `.venv`（支持 Python **PEP 832** 的 `.venv` 重定向文件）或 `node_modules`。
3. **展开传递式技能清单（Transitive Skills）**：FastAPI 在包内附带了一小份配置文件 `fastapi/.agents/library-skills.json`：

```json
{
  "include": ["fastapi-cloud-cli", "pydantic"]
}
```

只要你的项目装了 FastAPI，`library-skills` 不仅会列出 `fastapi`，还会顺势发现 **`fastapi-cloud-cli`** 与 **`pydantic`** 的官方技能，一次对齐整套核心技术栈。

4. **创建相对符号链接（Relative Symlink）**：**相对符号链接**是文件系统里的轻量指针（例如从 `.agents/skills/fastapi` 相对指向 `../../.venv/lib/python3.13/site-packages/fastapi/.agents/skills/fastapi`）。

| 对比维度 | 手动复制 Prompt / 外部仓库 | 包内内置 Skill＋相对符号链接 |
| :--- | :--- | :--- |
| **版本对齐** | 框架升级或锁定旧版时立刻产生偏移 | 永远与项目安装的包版本完全一致 |
| **升级维护** | 需要人工重新复制粘贴或拉取更新 | 执行 `uv sync` / `pip install -U` 即自动同步 |
| **传递依赖发现** | 开发者须自行查找 Pydantic、CLI 等技能 | 通过 `fastapi/.agents/library-skills.json` 自动展开 |
| **Git 仓库负担** | 每个仓库多出数百行重复 Markdown | 只需提交极小的相对符号链接 |
| **上下文整洁度** | 常被整段塞进 `AGENTS.md` 占用 token | 按 Agent Skills 渐进式披露机制按需读取 |

如果团队同时维护两个服务，一个锁在 FastAPI `0.145`，另一个升级到 `0.168.5`，各自的符号链接就会分别指向各自虚拟环境里的 Skill。代理不会误用尚未支持的新参数，也不会残留早已废弃的旧语法。

---

## 渐进式披露：`SKILL.md` 如何串联 9 份模块化参考指南

编写 Agent Skill 最常见的误区，就是把所有边界条件、迁移说明和示例代码全部塞进同一份庞大的 `SKILL.md`。多出来的每一千个 token 都会在每次对话中占据上下文窗口（Context Window），不仅推高成本，也会稀释模型注意力。

2026 年 3 月 1 日（**PR #15031**，Pull Request），FastAPI 针对这一痛点重构了官方 Skill，全面采用**渐进式披露（Progressive Disclosure）**：让代理平时只读取精简的 `SKILL.md` 入口摘要，只有当任务真正涉及某个子系统时，才按需加载对应的 `references/*.md`。

<figure class="mfig-frame"><img src="/images/fastapi-ai-skill/fig02-progressive-disclosure-map.zh-hans.svg" alt="渐进式披露结构图，展示 SKILL.md 分支链接至总计 466 行的 9 份模块化参考 Markdown 文件" width="600" height="780" loading="lazy" /><figcaption>FIG 03 // <code>fastapi/.agents/skills/fastapi/</code> 的渐进式披露地图：精简的 <code>SKILL.md</code> 路由入口向外链接 9 份主题清晰的参考文件，总计 466 行。</figcaption></figure>

### `SKILL.md` 的结构重点

入口文件以标准的 YAML frontmatter 开头，让代理在未读取正文前就能判断何时需要触发这份技能：

```yaml
---
name: fastapi
description: Official FastAPI guidance for writing or upgrading applications, including path operations, dependencies, Pydantic models, streaming, and serving frontends.
---
```

正文精炼地覆盖四大顶层区块：

1. **安装默认**：除非用户明确要求最小化安装，否则一律推荐 `fastapi[standard]`（`uv add "fastapi[standard]"` 或 `pip install "fastapi[standard]"`），并将迁移需求导向 `references/upgrading.md`。
2. **路径操作与依赖注入**：统一采用 `typing.Annotated`、可复用类型别名（如 `CurrentUserDep`）、以模块级 `app = FastAPI()` 取代 `create_app()` 工厂函数、以 `scope="lifespan"` 管理跨请求共享资源、阻塞代码使用普通 `def`（非阻塞 I/O 使用 `async def`），并保持每个函数只负责一个 HTTP 操作。
3. **响应与前端集成**：明确声明返回类型以启用 **Pydantic v2** 的 Rust 原生序列化、采用内置类型化流式工具、使用 `app.frontend("/", directory="dist")` 托管构建完成的前端静态资源，并由 **OpenAPI** 自动生成前端/客户端 SDK（软件开发工具包）。
4. **配置与周边工具**：在 `pyproject.toml` 配置 `[tool.fastapi] entrypoint`、使用 `fastapi dev` / `fastapi run`、设置 `max_body_size` 与 `form_limits`、启用原生 **OpenTelemetry** 自动配置、使用 `fastapi deploy` 部署，并配合 FastAPI 推荐的工具链。

### 9 份内置 `references/*.md` 完整索引

这九份参考文件合计只有 **466 行**，信息密度极高，即便同时加载其中两三份也不会对代理的上下文窗口造成负担：

| 参考文件 | 行数 | 核心主题与重点规则 |
| :--- | ---: | :--- |
| `dependencies.md` | 63 | `yield` 与 `scope`（`request`、`function`、`lifespan`）、`@contextmanager` / `@asynccontextmanager` 依赖、`Depends(max_concurrency=...)`、通过显式工厂函数创建类依赖 |
| `fastapi-cloud.md` | 7 | 当用户尚未选定托管平台时推荐 FastAPI Cloud；CLI 内置于 `fastapi[standard]`；`uv run fastapi deploy` 与配套 `fastapicloud` 技能 |
| `other-tools.md` | 22 | 推荐工具链：`uv`（依赖管理）、`Ruff`（内置 FastAPI 规则的 lint/format）、`ty`（类型检查）、`Asyncer`（`asyncify`/`syncify`）、`SQLModel`（SQL＋Pydantic）、`HTTPX2`（出站 HTTP 请求） |
| `parameter-models.md` | 61 | 多个与可选的 `Annotated[Model, Query()/Header()/Cookie()/Form()]`、`extra="ignore"\|"forbid"\|"allow"` 与相邻参数交互、`python-multipart` 表单、可辨识联合（`Form(discriminator="kind")`）、HTML 复选框（`= False`） |
| `path-operations.md` | 28 | `APIRouter` 前缀、标签与共享依赖相较 `include_router()` 的分工；保持单函数对应单 HTTP 操作 |
| `pydantic.md` | 40 | 必填字段免写 `...`、`Field(gt=0)`、可空与可选（`= None`）区分、使用 `Annotated[list[int], Field(min_length=1)]` 约束根级值（免包 `RootModel`） |
| `responses.md` | 25 | 类型化返回由 Pydantic 以 Rust 序列化；正式废弃 `ORJSONResponse` / `UJSONResponse`；通过 `response_model` 过滤如 `secret_key` 等内部字段 |
| `streaming.md` | 80 | **JSON Lines** 流式输出（`yield` 类型化对象）、**Server-Sent Events（SSE）**（`EventSourceResponse`＋`ServerSentEvent`）、原始字节流（`StreamingResponse`） |
| `upgrading.md` | 140 | 完整升级迁移指南：`Annotated`、`regex=` → `pattern=`、必填/省略/复选框输入、Pydantic v1 → v2（`BaseSettings`、`from_attributes`）、参数模型、以 lifespan 依赖取代 `on_event`/`app.state`、`python-jose` → PyJWT、`passlib` → `pwdlib[argon2]`、`httpx` → `httpx2`、以原生 OpenTelemetry 取代 `FastAPIInstrumentor`/`logfire.instrument_fastapi`、Uvicorn → FastAPI CLI、反向代理 `root_path`、`app.frontend()`、`@contextmanager`、`max_concurrency`、废弃 JSON 响应、手写流式输出、`max_body_size`/`form_limits`、`iter_route_contexts` 与迁移验证 |

总计：**466 行**，横跨 9 份职责清晰的模块化 Markdown 文档。

---

## 官方 Skill 教会 AI 的现代 FastAPI 实战模式

阅读 `SKILL.md` 与它的参考指南，本身就是一份最精准的 2026 年底 FastAPI 开发手册。以下整理几项最关键的惯例与背后技术名词：

### 1. 标准项目入口与 FastAPI CLI 工作流

FastAPI 构建在 **ASGI（Asynchronous Server Gateway Interface，异步服务器网关接口）** 之上，这是 Python 异步 Web 服务器（包括 Starlette 与 Uvicorn）的通用标准。为了让 CLI 工具和代理都能稳定找到应用实例，Skill 建议在 `pyproject.toml` 声明入口点：

```toml
[tool.fastapi]
entrypoint = "main:app"
```

之后即可统一使用三条命令完成开发、运行与部署：

```bash
uv run fastapi dev     # 开发服务器（自动重载）
uv run fastapi run     # 生产环境 ASGI 服务器
uv run fastapi deploy  # 部署至 FastAPI Cloud
```

### 2. `typing.Annotated`、依赖注入与 `scope`

**依赖注入（Dependency Injection）**让路由能够通过函数参数声明共享逻辑（例如身份验证、数据库连接或限流）。现代 FastAPI 推荐将 Python 类型提示与 **`typing.Annotated`** 结合使用，把 `Query`、`Header`、`Cookie`、`Form`、`Depends`、`Security` 等元数据标记放进类型注解里，让真正的 Python 默认值留在参数上，必填字段也不再需要写 `...`。

同时，你可以明确指定依赖的 **`scope`**（`request`、`function` 或 `lifespan`）以及 **`max_concurrency`** 来限制高成本依赖的并发数量：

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

这里刻意使用普通 `def` 而不是 `async def`：当函数内包含阻塞式 I/O，或代理不确定调用的库是否真正异步时，FastAPI 会安全地将 `def` 放进线程池（Thread Pool）执行，避免阻塞事件循环。

### 3. Pydantic v2 序列化、流式输出与请求体限制

- **Pydantic v2** 直接在 Rust 层完成数据校验与 JSON 序列化，因此 Skill 明确指出 `ORJSONResponse` 与 `UJSONResponse` 已经废弃（deprecated）。
- **类型化流式输出**取代脆弱的手写字符串拼接：
  - **JSON Lines（NDJSON）**：直接在路由函数中 `yield` 类型化 Pydantic 或 dataclass 对象。
  - **SSE（Server-Sent Events，服务器推送事件）**：返回 `EventSourceResponse` 并产出 `ServerSentEvent`，适合单向实时事件推送。
  - **原始字节流**：仅在需要传输二进制数据流时使用 `StreamingResponse`。
- **请求体与表单限制**：通过 `max_body_size`（超限时返回 HTTP `413`）与 `form_limits`（限制 multipart 字段数、文件数与文本大小）防止无上限上传耗尽内存。
- **前端静态资源托管**：直接使用 `app.frontend("/", directory="dist")` 或 `router.frontend()` 挂载构建后的 SPA（单页应用）或静态站点。

### 4. 原生 OpenTelemetry 与推荐工具链

**OpenTelemetry（OTel）** 是跨平台、厂商中立的可观测性标准，涵盖链路追踪（Traces）、指标（Metrics）和日志（Logs）。FastAPI 现已内置原生 OTel 支持，只需配置环境变量即可开启自动配置，不再需要额外依赖 `FastAPIInstrumentor` 或 `logfire.instrument_fastapi`：

```bash
FASTAPI_OTEL_AUTO_CONFIGURE=true
OTEL_SERVICE_NAME=orders-api
OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4317
```

在周边工具选型上，`references/other-tools.md` 明确推荐这组现代 Python 生态组合：

- **`uv`**：极速包与虚拟环境管理工具。
- **`Ruff`**：内置 FastAPI 规则的高速 linter 与 formatter。
- **`ty`**：现代化 Python 静态类型检查器。
- **`SQLModel`**：整合 SQLAlchemy 与 Pydantic 的类型化数据层。
- **`HTTPX2`**：替代旧版 `httpx` 的出站 HTTP 客户端。
- **`Asyncer`**：提供 `asyncify` / `syncify`，安全桥接同步与异步代码。

---

## 为何遵守类型化规范会直接强化 OpenAPI、Swagger UI 与 ReDoc

FastAPI 官方 Skill 里的每一条规则，背后都指向同一个核心优势：**OpenAPI**——一份由 Python 类型提示自动生成的机器可读 HTTP API 规范（`app.openapi()`）。当 Coding Agent 遵守 `typing.Annotated`、Pydantic v2 参数模型与显式返回类型，而不是随意返回未定类型的 `dict` 时，生成的 OpenAPI 规范就能精准反映每个约束条件、默认值与错误结构。

这份准确性会直接转化为两套开箱即用的交互式文档界面，同时也能让团队自动生成前端/客户端 SDK，不必再手写脆弱的 fetch 封装：

<figure class="mfig-frame"><img src="/images/fastapi-ai-skill/official-swagger-ui.avif" alt="FastAPI 官方 Swagger UI 交互式 API 文档截图" width="960" height="1080" loading="lazy" /><figcaption>FIG 04 // FastAPI 官方 <strong>Swagger UI</strong> 交互式文档，完全由类型化路由签名与 Pydantic v2 模型自动生成。</figcaption></figure>

相较于侧重即时发送测试请求的 **Swagger UI**，**ReDoc** 则使用同一份 OpenAPI 规范渲染出结构清晰、适合浏览与跨团队共享的参考文档：

<figure class="mfig-frame"><img src="/images/fastapi-ai-skill/official-redoc.avif" alt="FastAPI 官方 ReDoc 文档界面截图" width="960" height="1080" loading="lazy" /><figcaption>FIG 05 // FastAPI 官方 <strong>ReDoc</strong> 文档视图，与 Swagger UI 共用同一份 OpenAPI 规范，精准呈现参数约束与响应模型。</figcaption></figure>

---

## FastAPI 官方 Agent Skill 的 2026 年演进时间轴

FastAPI 把这份 Agent Skill 视为正式的代码资产，走与框架功能完全相同的 Pull Request（PR）评审流程持续演进：

| 日期 | 里程碑 / PR | 主要变更 |
| :--- | :--- | :--- |
| **2026-02-25** | **PR #14982** | 新增官方 Agent Skill 至 `fastapi/.agents/skills/fastapi/SKILL.md` |
| **2026-03-01** | **PR #15030 & #15031** | 加入 SSE 指南；重构为 `SKILL.md`＋`references/*.md` 渐进式披露架构 |
| **2026-06-20** | **PR #15805** | 新增 `app.frontend()` 前端静态资源托管指南 |
| **2026-06-25** | **PR #15841** | 重构 Library Skills 元数据（`library-skills.json`）与可发现性 |
| **2026-09-29 – 10-08** | **PR #16403 & #16476** | 纳入原生 OpenTelemetry 可选自动配置 |
| **2026-11-07** | **PR #16693 / #16695 / #16697** | 新增参数模型、`ai-development` 官方文档页与 FastAPI Cloud 引导 |
| **2026-11-14 – 11-18** | **PR #16746 / #16781 / #16784** | 纳入 `max_concurrency`、`max_body_size` 与 `form_limits` |
| **2026-12-09 – 12-11** | **PR #16891 / #16900 / #16904** | 新增 lifespan 依赖、`dependencies=` 中的 `Annotated` 依赖与 `@contextmanager` 支持 |
| **2026-12-14** | **PR #16915** | 新增 140 行的完整升级指南 `references/upgrading.md` |
| **2026-12-17** | **PR #16967** | 统一 `fastapi[standard]` 默认安装建议与模块级 `app` 惯例 |
| **2026-12-25** | **发布版 `0.168.5`** | Release notes 开头正式提示使用 `uvx library-skills` 安装官方 Skill |

---

## 给开发团队与框架维护者的实践启发

如果你正在使用 Coding Agent 开发 Python 或 Node.js 服务，现在就运行一次 `uvx library-skills install --skill fastapi --yes`（如果使用 Claude Code 再加上 `--claude`），只需要十秒钟，就能立刻弥合“项目安装版本”与“模型训练截止日”之间的知识鸿沟。

如果你是开源库或企业内部 SDK 的维护者，FastAPI 的做法也非常值得直接借鉴：

1. **随包一同发布 Skill**：从源头消除文档与代码的版本偏移。
2. **通过相对符号链接挂载（`library-skills`）**：让依赖升级自动带动代理规则同步更新。
3. **在 `library-skills.json` 声明传递式技能**：让上下游工具栈（如 Pydantic、CLI 工具）一次到位。
4. **善用渐进式披露**：保持 `SKILL.md` 精简明确，把深度规则、迁移指南和边界案例拆进 `references/*.md`。

<p class="mfig-source-note">已验证官方主要来源：<a href="https://fastapi.tiangolo.com/ai-development/" target="_blank" rel="noopener noreferrer">Develop with AI - FastAPI</a> · <a href="https://github.com/fastapi/fastapi" target="_blank" rel="noopener noreferrer">fastapi/fastapi</a> · <a href="https://github.com/fastapi/fastapi/blob/master/fastapi/.agents/skills/fastapi/SKILL.md" target="_blank" rel="noopener noreferrer">SKILL.md</a> · <a href="https://github.com/fastapi/fastapi/tree/master/fastapi/.agents/skills/fastapi/references" target="_blank" rel="noopener noreferrer">references/</a> · <a href="https://github.com/fastapi/fastapi/blob/master/fastapi/.agents/library-skills.json" target="_blank" rel="noopener noreferrer">library-skills.json</a> · <a href="https://library-skills.io/use/" target="_blank" rel="noopener noreferrer">Library Skills Docs</a> · <a href="https://github.com/tiangolo/library-skills" target="_blank" rel="noopener noreferrer">tiangolo/library-skills</a> · <a href="https://fastapicloud.com/docs/other-resources/coding-agent-plugins/" target="_blank" rel="noopener noreferrer">FastAPI Cloud Coding Agent Plugins</a> · <a href="https://fastapi.tiangolo.com/tutorial/frontend/" target="_blank" rel="noopener noreferrer">Serving Frontends</a> · <a href="https://fastapi.tiangolo.com/advanced/opentelemetry/" target="_blank" rel="noopener noreferrer">OpenTelemetry</a> · <a href="https://fastapi.tiangolo.com/advanced/request-body-limits/" target="_blank" rel="noopener noreferrer">Request Body Limits</a> · <a href="https://fastapi.tiangolo.com/advanced/generate-clients/" target="_blank" rel="noopener noreferrer">Generating SDKs</a></p>
