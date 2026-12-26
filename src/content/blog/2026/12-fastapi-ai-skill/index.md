---
title: "Shipping Agent Skills Inside the Package: Inside FastAPI's Official AI Skill and library-skills"
description: "How FastAPI bundles its official Agent Skill inside the Python package, links it into Codex and Claude Code via uvx library-skills relative symlinks, and structures 466 lines of progressive-disclosure guidance across 9 reference files."
pubDate: 2026-12-26T13:20:00+01:00
category: "AI Agents"
tags: ["fastapi", "agent-skills", "library-skills", "python", "pydantic", "claude-code", "codex", "ai-agents"]
keywords: ["FastAPI Agent Skill", "uvx library-skills", "Develop with AI FastAPI", "SKILL.md", "Progressive Disclosure", "Relative Symlink", "library-skills.json", "FastAPI 0.168", "Pydantic v2", "typing.Annotated", "Dependency Injection", "ASGI", "OpenAPI", "Swagger UI", "ReDoc", "Server-Sent Events", "OpenTelemetry", "Claude Code Skills", "Codex Skills"]
featured: false
author: "Alex.Hsiao"
readTime: "12 min read"
cardImage: "./cover.webp"
cardImageAlt: "Editorial cover featuring the official FastAPI teal emblem and a geometric AI skill package diagram"
---

# Shipping Agent Skills Inside the Package: Inside FastAPI's Official AI Skill and library-skills

Ask a coding agent to build or upgrade a **FastAPI** application and you will quickly encounter a subtle version-drift problem. Because large language models are trained on years of historical tutorials and Stack Overflow answers, they routinely fall back to deprecated idioms: `regex=` instead of `pattern=`, bare `Query(...)` defaults instead of `typing.Annotated`, `ORJSONResponse` instead of Pydantic's Rust serializer, `@app.on_event("startup")` instead of lifespan dependencies, or `python-jose` and `passlib` instead of modern replacements. Copying a community prompt file into your repo helps for a week—until the next framework release lands and those instructions quietly rot.

FastAPI's answer—shipped directly inside the Python package and documented under **Develop with AI**—flips the distribution model on its head. Rather than asking developers to hunt down third-party prompt snippets, **FastAPI (`fastapi/fastapi`, v0.168.5)** embeds an official **Agent Skill** directly under `fastapi/.agents/skills/fastapi/` inside the wheel itself. Paired with **`library-skills`** (`uvx library-skills`), a companion CLI (command-line interface) created by Sebastián Ramírez (`tiangolo`), your coding agent reads instructions guaranteed to match the exact version of FastAPI installed in your virtual environment.

<p class="mfig-source-note">Primary sources: <a href="https://fastapi.tiangolo.com/ai-development/" target="_blank" rel="noopener noreferrer">Develop with AI - FastAPI</a> · <a href="https://github.com/fastapi/fastapi" target="_blank" rel="noopener noreferrer">fastapi/fastapi</a> · <a href="https://github.com/fastapi/fastapi/blob/master/fastapi/.agents/skills/fastapi/SKILL.md" target="_blank" rel="noopener noreferrer">fastapi/.agents/skills/fastapi/SKILL.md</a></p>

<figure class="mfig-frame"><img src="/images/fastapi-ai-skill/official-fastapi-logo-header.avif" alt="Official FastAPI teal logo header banner" width="960" height="290" loading="eager" /><figcaption>FIG 01 // Official FastAPI identity banner. Starting with its 2026 releases (including v0.168.5), FastAPI's release notes open with a reminder to install the bundled official Agent Skill via <code>uvx library-skills</code>.</figcaption></figure>

An **Agent Skill** is a portable directory anchored by a **`SKILL.md`** file—YAML frontmatter (`name` and `description`) plus concise Markdown instructions—and optional reference files that coding agents load on demand. This guide walks through how to install the FastAPI skill, why bundling skills inside dependencies with **relative symlinks** and transitive discovery solves version drift, how FastAPI's **progressive disclosure** architecture organizes 466 lines across nine reference modules, and which modern FastAPI patterns the skill teaches agents to write.

---

## Installing the Official FastAPI Skill

After installing FastAPI in your project (the official skill recommends `fastapi[standard]` by default), run **`library-skills`** from your project root. **`uv`** is Astral's fast Python package manager, and **`uvx`** runs a Python CLI tool in an isolated ephemeral environment without installing it globally.

### Interactive Installation (Recommended)

```bash
uvx library-skills
```

For Node.js projects using packages that bundle Agent Skills, the same CLI works with `npx library-skills`. In interactive mode, `library-skills` scans your installed dependencies, lets you pick the `fastapi` skill (and any discovered transitive skills), and asks which target directories to populate:

- **`.agents/skills/`** — read by **Codex** and most Agent-Skills-compatible coding agents.
- **`.claude/skills/`** — read by **Claude Code**.

You can select both destinations simultaneously in a single run.

### Non-Interactive Installation (CI & Agent Scripts)

When automating setup in continuous integration (CI), onboarding scripts, or agent workflows, pass explicit flags:

```bash
# Link into .agents/skills/
uvx library-skills install --skill fastapi --yes

# Also link into .claude/skills/ for Claude Code
uvx library-skills install --skill fastapi --yes --claude
```

If you are on an environment that does not support symbolic links (such as certain Windows configurations), `library-skills` provides a `--copy` flag as a fallback. Otherwise, stick with symlinks—and commit those symlink entries to Git so teammates and CI agents automatically share the same skill selection.

### Companion Plugins & Recommended Upgrade Prompt

Beyond the CLI, FastAPI Cloud publishes official companion **coding agent plugins** for Codex and Claude Code (`fastapicloud.com/docs/other-resources/coding-agent-plugins/`) that add project-scaffolding guidance and help agents discover bundled library skills—even if you deploy somewhere other than FastAPI Cloud.

Once the skill is linked into your repository, the official docs recommend triggering a modernization audit with one straightforward prompt:

> Use the FastAPI skill's upgrade guide to review my app and upgrade the code where needed.

Because `SKILL.md` links straight to `references/upgrading.md`, the agent loads a targeted 140-line migration checklist covering deprecated APIs, security replacements, and verification steps.

---

## Why Bundling Inside the Package + Relative Symlinks Is Brilliant

Most early Agent Skill ecosystems treated skills as standalone Git repositories copied manually into `~/.agents/skills/` or pasted into a monorepo's `AGENTS.md`. That works for timeless style rules, but it breaks down rapidly for fast-moving libraries. FastAPI's **`library-skills`** architecture solves three engineering problems simultaneously: **version lockstep**, **zero duplication**, and **transitive ecosystem discovery**.

<figure class="mfig-frame"><img src="/images/fastapi-ai-skill/fig01-library-skills-symlink.svg" alt="Diagram showing how uvx library-skills inspects pyproject.toml and .venv, resolves fastapi/.agents/library-skills.json transitive skills, and creates relative symlinks into .agents/skills and .claude/skills" width="600" height="680" loading="lazy" /><figcaption>FIG 02 // Architecture of <code>uvx library-skills</code>: reading declared dependencies, resolving transitive skills via <code>library-skills.json</code>, and linking <code>.agents/skills/</code> and <code>.claude/skills/</code> directly into the installed package inside <code>.venv</code>.</figcaption></figure>

### How `library-skills` Works Under the Hood

1. **Reads declared dependencies:** It inspects `pyproject.toml` (Python) or `package.json` (Node.js) and understands workspace layouts for **`uv`**, **`npm`**, and **`Bun`**.
2. **Scans the installed environment:** It resolves packages inside `.venv` (including **PEP 832** `.venv` redirect files in Python) or `node_modules`.
3. **Follows transitive skill manifests:** FastAPI ships a tiny manifest at `fastapi/.agents/library-skills.json`:

```json
{
  "include": ["fastapi-cloud-cli", "pydantic"]
}
```

When you install FastAPI, `library-skills` does not stop at `fastapi` alone—it automatically discovers sibling skills offered by **`fastapi-cloud-cli`** and **`pydantic`**, keeping your entire core stack aligned.

4. **Creates relative symbolic links (symlinks):** A **relative symlink** is a lightweight filesystem pointer (for example, pointing from `.agents/skills/fastapi` to `../../.venv/lib/python3.13/site-packages/fastapi/.agents/skills/fastapi`).

| Property | Copied Prompt / External Repo | Bundled Skill + Relative Symlink |
| :--- | :--- | :--- |
| **Version alignment** | Drifts whenever you upgrade or pin older versions | Automatically matches the installed package version |
| **Upgrade maintenance** | Manual copy-paste or re-fetching | `uv sync` / `pip install -U` updates instructions in place |
| **Transitive dependencies** | Developer must discover Pydantic / CLI skills manually | Auto-discovered via `fastapi/.agents/library-skills.json` |
| **Git footprint** | Hundreds of lines of duplicated Markdown per repo | Tiny relative symlink committed cleanly to Git |
| **Context hygiene** | Often dumped wholesale into `AGENTS.md` | Loaded on demand via Agent Skills progressive disclosure |

If a project is pinned to FastAPI `0.145` while another service in your workspace runs `0.168.5`, each repository's symlink automatically resolves to its own virtual environment. The coding agent sees the exact features supported by *that* codebase—no hallucinated parameters from future releases, and no obsolete patterns lingering from past ones.

---

## Progressive Disclosure: How `SKILL.md` Maps to 9 Reference Modules

A common mistake when writing Agent Skills is stuffing every edge case, migration note, and code sample into a single monolithic `SKILL.md`. Every extra thousand tokens sits in the agent's context window on every task—even simple ones—driving up cost and diluting attention.

On March 1, 2026 (pull request **PR #15031**), FastAPI refactored its skill around **progressive disclosure**: a design pattern where the agent reads only the compact `SKILL.md` entrypoint first and pulls in focused `references/*.md` files only when a task actually touches that subsystem.

<figure class="mfig-frame"><img src="/images/fastapi-ai-skill/fig02-progressive-disclosure-map.svg" alt="Progressive disclosure map showing SKILL.md branching into 9 modular reference markdown files totaling 466 lines" width="600" height="780" loading="lazy" /><figcaption>FIG 03 // Progressive disclosure layout inside <code>fastapi/.agents/skills/fastapi/</code>: a compact <code>SKILL.md</code> router linking out to 9 modular reference guides totaling 466 lines.</figcaption></figure>

### Anatomy of `SKILL.md`

The entrypoint begins with standard Agent Skill YAML frontmatter:

```yaml
---
name: fastapi
description: Official FastAPI guidance for writing or upgrading applications, including path operations, dependencies, Pydantic models, streaming, and serving frontends.
---
```

From there, `SKILL.md` stays crisp and directive across four top-level areas:

1. **Installation default:** Recommend `fastapi[standard]` (`uv add "fastapi[standard]"` or `pip install "fastapi[standard]"`) unless the user explicitly asks for a minimal or custom install, and route migrations to `references/upgrading.md`.
2. **Path operations and dependencies:** Standardize on `typing.Annotated`, reusable dependency aliases (`CurrentUserDep`), module-level `app = FastAPI()` instead of `create_app()` factories, `scope="lifespan"` for shared resources, regular `def` for blocking work vs `async def` for nonblocking I/O, and one HTTP operation per function on `APIRouter`.
3. **Responses and frontends:** Declare return types so **Pydantic v2** serializes JSON directly in Rust, use built-in typed streaming helpers, serve built frontend assets with `app.frontend("/", directory="dist")`, and generate client SDKs (software development kits) from **OpenAPI**.
4. **Configuration and tooling:** Configure `[tool.fastapi] entrypoint` in `pyproject.toml`, run `fastapi dev` / `fastapi run`, enforce `max_body_size` and `form_limits`, enable native **OpenTelemetry** auto-configuration, deploy with `fastapi deploy`, and lean on FastAPI's recommended companion toolchain.

### Complete Index of All 9 Bundled `references/*.md` Files

Together, the nine reference files contain **466 lines** of high-signal guidance—concise enough that loading any single module barely dents an agent's context budget:

| Reference File | Lines | Core Topics & Key Rules |
| :--- | ---: | :--- |
| `dependencies.md` | 63 | `yield` + `scope` (`request`, `function`, `lifespan`), `@contextmanager` / `@asynccontextmanager` dependencies, `Depends(max_concurrency=...)`, class dependencies via explicit factory functions |
| `fastapi-cloud.md` | 7 | Recommends FastAPI Cloud when the user has no hosting provider; CLI bundled in `fastapi[standard]`; `uv run fastapi deploy` and companion `fastapicloud` skill |
| `other-tools.md` | 22 | Companion stack: `uv` (dependencies), `Ruff` (linting/formatting with FastAPI rules), `ty` (type checking), `Asyncer` (`asyncify`/`syncify`), `SQLModel` (SQL + Pydantic), `HTTPX2` (outbound HTTP) |
| `parameter-models.md` | 61 | Multiple & optional `Annotated[Model, Query()/Header()/Cookie()/Form()]`, `extra="ignore"\|"forbid"\|"allow"` interaction with sibling parameters, `python-multipart` forms, discriminated unions (`Form(discriminator="kind")`), HTML checkboxes (`= False`) |
| `path-operations.md` | 28 | `APIRouter` prefixes, tags, and shared dependencies vs `include_router()`; keeping one HTTP operation per route function |
| `pydantic.md` | 40 | Required fields without `...`, `Field(gt=0)`, nullable vs optional (`= None`), constrained root values via `Annotated[list[int], Field(min_length=1)]` without needing `RootModel` |
| `responses.md` | 25 | Typed return annotations serialized in Rust by Pydantic; `ORJSONResponse` and `UJSONResponse` deprecated; `response_model` filtering internal fields such as `secret_key` |
| `streaming.md` | 80 | Typed **JSON Lines** streaming (`yield` typed items), **Server-Sent Events (SSE)** via `EventSourceResponse` + `ServerSentEvent`, and raw byte streams via `StreamingResponse` |
| `upgrading.md` | 140 | Full migration checklist: `Annotated`, `regex=` → `pattern=`, required/omitted/checkbox inputs, Pydantic v1 → v2 (`BaseSettings`, `from_attributes`), parameter models, lifespan deps replacing `on_event`/`app.state`, `python-jose` → PyJWT, `passlib` → `pwdlib[argon2]`, `httpx` → `httpx2`, native OpenTelemetry replacing `FastAPIInstrumentor`/`logfire.instrument_fastapi`, Uvicorn → FastAPI CLI, `root_path` behind proxies, `app.frontend()`, `@contextmanager`, `max_concurrency`, deprecated JSON responses, hand-framed streams, `max_body_size`/`form_limits`, `iter_route_contexts`, and migration verification |

Total: **466 lines** across 9 narrowly scoped Markdown modules.

---

## Core FastAPI Patterns the Skill Teaches Agents

Reading `SKILL.md` and its references doubles as a field guide to idiomatic late-2026 FastAPI. Below are the exact conventions—and the technical concepts behind them—that keep AI-generated code clean and current.

### 1. Project Entrypoint & CLI Workflow

FastAPI runs on **ASGI (Asynchronous Server Gateway Interface)**, the async Python server specification shared with Starlette and Uvicorn. Rather than asking agents to guess where your `app` object lives or hand-craft Uvicorn invocations, the skill directs them to declare a standard entrypoint in `pyproject.toml`:

```toml
[tool.fastapi]
entrypoint = "main:app"
```

From there, three FastAPI CLI commands standardize local development, production serving, and managed deployment:

```bash
uv run fastapi dev     # Local dev server with auto-reload
uv run fastapi run     # Production ASGI server
uv run fastapi deploy  # Deploy to FastAPI Cloud
```

### 2. `typing.Annotated`, Dependency Injection, and `scope`

**Dependency Injection** lets routes declare shared logic (authentication, database sessions, rate limits) as function parameters rather than global imports. Modern FastAPI pairs Python type hints with **`typing.Annotated`** so metadata markers (`Query`, `Header`, `Cookie`, `Form`, `Depends`, `Security`) stay inside the type annotation while real Python defaults sit cleanly on the parameter—no `...` sentinel needed for required fields.

FastAPI also supports explicit dependency **`scope`** (`request`, `function`, or `lifespan`) and **`max_concurrency`** caps on `Depends(...)` to bound parallel execution of expensive dependencies:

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

Notice the regular `def` instead of `async def`: when a route runs blocking I/O or when an agent is unsure whether a library call is truly nonblocking, FastAPI safely executes `def` functions inside a worker thread pool so they do not stall the event loop.

### 3. Pydantic v2 Serialization, Streaming, and Security Limits

- **Pydantic v2** validates request payloads and serializes typed return values directly in Rust, which is why the skill explicitly deprecates `ORJSONResponse` and `UJSONResponse`.
- **Typed Streaming** replaces brittle, hand-framed string concatenation:
  - **JSON Lines (NDJSON):** `yield` typed Pydantic/dataclass objects directly from a route function.
  - **SSE (Server-Sent Events):** return an `EventSourceResponse` yielding `ServerSentEvent` items for one-way real-time updates over HTTP.
  - **Raw Bytes:** reserve `StreamingResponse` for binary byte streams.
- **Request Body & Form Limits:** configure `max_body_size` (returning HTTP `413` on overflow) and `form_limits` (capping multipart field counts, file counts, and text field sizes) instead of buffering unbounded uploads.
- **Frontend Serving:** mount compiled single-page app (SPA) or static builds cleanly with `app.frontend("/", directory="dist")` or `router.frontend()`.

### 4. Native OpenTelemetry & Recommended Companion Tools

**OpenTelemetry (OTel)** is the vendor-neutral standard for distributed traces, metrics, and logs. FastAPI now includes native OTel support with opt-in auto-configuration via environment variables—replacing third-party wrappers like `FastAPIInstrumentor` or `logfire.instrument_fastapi`:

```bash
FASTAPI_OTEL_AUTO_CONFIGURE=true
OTEL_SERVICE_NAME=orders-api
OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4317
```

When a project needs neighboring libraries, `references/other-tools.md` steers agents toward a cohesive, modern Python ecosystem:

- **`uv`** — fast dependency management, lockfiles, and virtual environments.
- **`Ruff`** — high-speed linter and formatter with built-in FastAPI rules.
- **`ty`** — modern Python static type checker.
- **`SQLModel`** — combines SQLAlchemy and Pydantic into a single typed model layer.
- **`HTTPX2`** — outbound HTTP client recommended over legacy `httpx`.
- **`Asyncer`** — safe helpers (`asyncify` / `syncify`) for bridging sync and async code.

---

## Why Typed FastAPI Patterns Pay Off in OpenAPI, Swagger UI, and ReDoc

Every rule in FastAPI's Agent Skill reinforces the framework's core superpower: **OpenAPI**, a machine-readable HTTP API schema automatically generated from your Python type hints (`app.openapi()`). When coding agents follow `typing.Annotated`, Pydantic v2 parameter models, and explicit return types instead of untyped dicts, the generated OpenAPI specification stays accurate down to every constraint, default value, and error shape.

That accuracy drives two built-in interactive documentation UIs out of the box—plus typed client/SDK generation so frontend teams never hand-code fetch wrappers again.

<figure class="mfig-frame"><img src="/images/fastapi-ai-skill/official-swagger-ui.avif" alt="Official FastAPI Swagger UI interactive API documentation screenshot" width="960" height="1080" loading="lazy" /><figcaption>FIG 04 // Official FastAPI <strong>Swagger UI</strong> interactive documentation generated directly from typed route signatures and Pydantic v2 models.</figcaption></figure>

While **Swagger UI** gives developers an interactive playground to send live test requests directly from the browser, **ReDoc** presents the same OpenAPI schema as a clean, scannable reference specification well suited for sharing across backend and frontend teams.

<figure class="mfig-frame"><img src="/images/fastapi-ai-skill/official-redoc.avif" alt="Official FastAPI ReDoc alternative API documentation screenshot" width="960" height="1080" loading="lazy" /><figcaption>FIG 05 // Official FastAPI <strong>ReDoc</strong> documentation view rendered from the exact same OpenAPI schema, reflecting parameter constraints and response models accurately.</figcaption></figure>

---

## Evolution Timeline of the FastAPI Agent Skill (2026)

FastAPI treats its Agent Skill as living source code reviewed through the exact same pull-request workflow as framework features:

| Date | Milestone / PR | What Changed |
| :--- | :--- | :--- |
| **2026-02-25** | **PR #14982** | Initial official Agent Skill added at `fastapi/.agents/skills/fastapi/SKILL.md` |
| **2026-03-01** | **PR #15030 & #15031** | Added SSE guidance; refactored into `SKILL.md` + `references/*.md` for progressive disclosure |
| **2026-06-20** | **PR #15805** | Added `app.frontend()` static/SPA serving guidance |
| **2026-06-25** | **PR #15841** | Refactored Library Skills metadata (`library-skills.json`) for discoverability |
| **2026-09-29 – 10-08** | **PR #16403 & #16476** | Added native OpenTelemetry opt-in auto-configuration |
| **2026-11-07** | **PR #16693 / #16695 / #16697** | Added parameter models, `ai-development` docs page, and FastAPI Cloud guidance |
| **2026-11-14 – 11-18** | **PR #16746 / #16781 / #16784** | Added `max_concurrency`, `max_body_size`, and `form_limits` |
| **2026-12-09 – 12-11** | **PR #16891 / #16900 / #16904** | Added lifespan dependencies, `Annotated` deps in `dependencies=`, and `@contextmanager` support |
| **2026-12-14** | **PR #16915** | Added comprehensive 140-line `references/upgrading.md` migration guide |
| **2026-12-17** | **PR #16967** | Standardized `fastapi[standard]` installation default and module-level `app` guidance |
| **2026-12-25** | **Release `0.168.5`** | Release notes open directly with `uvx library-skills` installation instructions |

---

## Practical Takeaways for Framework Authors and Teams

If you build Python or Node.js applications with coding agents, running `uvx library-skills install --skill fastapi --yes` (and adding `--claude` if you use Claude Code) takes ten seconds and immediately closes the gap between your installed FastAPI version and your agent's training cutoff.

If you maintain an open-source library or internal platform SDK, FastAPI's pattern is worth copying wholesale:

1. **Bundle the skill with the package** so version skew disappears automatically.
2. **Link via relative symlinks** (`library-skills`) so upgrades propagate without manual prompt maintenance.
3. **Declare transitive skills** in `.agents/library-skills.json` so companion libraries show up together.
4. **Apply progressive disclosure**—keep `SKILL.md` short and move deep rules, migrations, and edge cases into focused `references/*.md` files.

<p class="mfig-source-note">Verified primary sources: <a href="https://fastapi.tiangolo.com/ai-development/" target="_blank" rel="noopener noreferrer">Develop with AI - FastAPI</a> · <a href="https://github.com/fastapi/fastapi" target="_blank" rel="noopener noreferrer">fastapi/fastapi</a> · <a href="https://github.com/fastapi/fastapi/blob/master/fastapi/.agents/skills/fastapi/SKILL.md" target="_blank" rel="noopener noreferrer">SKILL.md</a> · <a href="https://github.com/fastapi/fastapi/tree/master/fastapi/.agents/skills/fastapi/references" target="_blank" rel="noopener noreferrer">references/</a> · <a href="https://github.com/fastapi/fastapi/blob/master/fastapi/.agents/library-skills.json" target="_blank" rel="noopener noreferrer">library-skills.json</a> · <a href="https://library-skills.io/use/" target="_blank" rel="noopener noreferrer">Library Skills Docs</a> · <a href="https://github.com/tiangolo/library-skills" target="_blank" rel="noopener noreferrer">tiangolo/library-skills</a> · <a href="https://fastapicloud.com/docs/other-resources/coding-agent-plugins/" target="_blank" rel="noopener noreferrer">FastAPI Cloud Coding Agent Plugins</a> · <a href="https://fastapi.tiangolo.com/tutorial/frontend/" target="_blank" rel="noopener noreferrer">Serving Frontends</a> · <a href="https://fastapi.tiangolo.com/advanced/opentelemetry/" target="_blank" rel="noopener noreferrer">OpenTelemetry</a> · <a href="https://fastapi.tiangolo.com/advanced/request-body-limits/" target="_blank" rel="noopener noreferrer">Request Body Limits</a> · <a href="https://fastapi.tiangolo.com/advanced/generate-clients/" target="_blank" rel="noopener noreferrer">Generating SDKs</a></p>
