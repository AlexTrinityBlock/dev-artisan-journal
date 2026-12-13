---
title: "从 httpx 换成 httpx2：Pydantic 接手维护的 Lockstep Fork 与 OpenAI SDK v3.0.0 迁移指南"
description: "深入解析 Pydantic 接手维护的 httpx2 包：与 httpcore2 锁定版本的 monorepo 架构、OS truststore、惰性连接池检查、原生 SSE 与 WebSockets，以及 OpenAI Python SDK 自 3.0.0 起改用 httpx2 的实战迁移要点。"
pubDate: 2026-12-06T22:04:52+01:00
category: "Backend"
tags: ["httpx2", "httpx", "Pydantic", "OpenAI SDK", "Python", "HTTP Client", "TLS"]
keywords: ["httpx2", "httpcore2", "Pydantic", "OpenAI Python SDK v3", "Python HTTP 客户端", "SSE 流式传输", "OS Truststore", "后端工程师", "AI 工程师", "API 基础设施"]
featured: false
author: "Alex.Hsiao"
readTime: "9 min read"
cardImage: ./cover.webp
cardImageAlt: "从 httpx 换成 httpx2 文章封面图，展示 Pydantic、HTTPX2 蝴蝶与 OpenAI 官方标志，以及 v2.18.0 与 SDK v3.0.0+ 关键标注"
---

# 从 httpx 换成 httpx2：Pydantic 接手维护的 Lockstep Fork 与 OpenAI SDK v3.0.0 迁移指南

如果你近期把 `openai` Python SDK 升级到了 **v3.0.0** 或更高版本，很可能已经注意到依赖树里悄悄多出了 `httpx2` 和 `httpcore2`。过去几年，`encode/httpx` 一直是 Python 生态中最受欢迎的现代 HTTP 客户端，但在 `0.28.1` 之后长期处于维护停滞状态，导致大量真实生产问题与协议特性无法落地。如今，Pydantic 团队正式以 **Lockstep Fork** 的形式推出了 `httpx2`（当前已迭代至 `2.18.0`），并迅速被 OpenAI Python SDK 等核心基础设施采用为默认底层传输层。

<p class="mfig-source-note"><span class="mfig-source-label">官方一手资料</span> <a href="https://github.com/pydantic/httpx2">pydantic/httpx2</a> · <a href="https://pypi.org/project/httpx2/">PyPI: httpx2</a> · <a href="https://pydantic.dev/docs/httpx2/get-started/">Pydantic Docs: HTTPX2 Get Started</a> · <a href="https://github.com/openai/openai-python/releases/tag/v3.0.0">openai/openai-python Release v3.0.0</a> · <a href="https://github.com/openai/openai-python/blob/main/httpx2.md">openai-python: httpx2.md</a></p>

<figure class="mfig">
  <img src="/images/httpx2/fig01-httpx2-official-og.avif" alt="Pydantic Docs 官方 HTTPX2 文档封面图，展示 Pydantic 几何标志与 HTTPX2 Get Started 标题" loading="eager" />
  <figcaption>Pydantic 官方文档中的 HTTPX2 Get Started 视觉封面。（来源：<a href="https://pydantic.dev/docs/httpx2/get-started/">Pydantic Docs: HTTPX2 Get Started</a>）</figcaption>
</figure>

## 1. 为什么从 `httpx` 分叉出 `httpx2`？

`httpx2` 并非从零重写的新客户端，而是直接基于 **`encode/httpx 0.28.1`**（提交 `b5addb6`）构建的受维护分支。Pydantic 团队选择以 `httpx2` 这一新包名发布，核心原因在于原上游仓库在 `0.28.1` 之后难以持续合并安全补丁、性能修复与新协议支持，而依赖它的 AI SDK、FastAPI/Starlette 测试客户端以及各类异步服务又亟需一个稳定的长期维护通道。

从 `2.0.0b1` 起步到如今的 `2.18.0`，`httpx2` 在保持与 `httpx` 高度 API 兼容的同时，做了三项关键的工程边界收敛：

- **提高最低 Python 版本门槛**：将最低运行环境要求从 `Python >=3.8` 提升至 **`Python >=3.11`**，彻底清理历史版本兼容包袱，并充分利用现代标准库能力。
- **`uv` Monorepo 与 Lockstep 版本锁定**：将 `httpx2` 与底层传输库 `httpcore2` 整合进同一个 `uv` workspace monorepo，并以严格同步的版本号发布（例如 `httpx2==2.18.0` 精准绑定 `httpcore2==2.18.0`）。
- **默认行为向生产环境对齐**：包括启用操作系统原生证书信任库（`truststore`）、优化高并发连接池检查开销、补全安全性加固与原生流式协议支持。

<figure class="mfig">
  <img src="/images/httpx2/fig02-httpx2-official-logo.avif" alt="HTTPX2 官方蝴蝶线稿徽标与 Pydantic HTTPX2 文档标识" loading="lazy" />
  <figcaption>延续自 httpx 视觉传统的 HTTPX2 官方蝴蝶线稿徽标。（来源：<a href="https://github.com/pydantic/httpx2">pydantic/httpx2</a>）</figcaption>
</figure>

## 2. 架构与运行时演进：`httpx` vs `httpx2`

理解 `httpx2` 最直观的方式，是把 `encode/httpx 0.28.1` 与 `pydantic/httpx2 2.18.0` 的运行时栈逐层对比。旧版 `httpx` 将 `httpcore` 作为独立仓库和独立发版周期的依赖，一旦底层协议栈与上层客户端接口出现微调，就容易遭遇版本错配（version skew）；而 `httpx2` 通过 `uv` monorepo 将上层客户端与 `httpcore2` 绑定为同一发布单元。

<figure class="mfig">
  <img src="/images/httpx2/fig03-httpx-vs-httpx2-architecture.svg" alt="HTTPX 0.28.1 与 HTTPX2 2.18.0 架构与运行时差异对比图，涵盖打包方式、TLS 信任库、空闲连接池检查、协议与编解码器及 Python 版本要求" loading="lazy" />
  <figcaption><code>encode/httpx (0.28.1)</code> 与 <code>pydantic/httpx2 (2.18.0)</code> 的分层架构与运行时差异对比。（基于 <a href="https://pydantic.dev/docs/httpx2/get-started/">Pydantic Docs: HTTPX2 Get Started</a> 与 <a href="https://github.com/pydantic/httpx2/blob/main/src/httpx2/CHANGELOG.md">httpx2 CHANGELOG.md</a> 整理）</figcaption>
</figure>

### 2.1 默认接入 OS `truststore`

在原版 `httpx` 中，TLS 校验默认使用打包在 Python 环境中的 `certifi` 根证书集合。这在企业内网代理、零信任网关（Zscaler、Cloudflare Gateway 等）或私有 CA 环境下非常痛苦——即便操作系统已经正确安装了企业根证书，Python 应用依然会抛出 `CERTIFICATE_VERIFY_FAILED`，开发者往往被迫手动注入 `SSL_CERT_FILE` 或硬编码 `verify=...`。

`httpx2` 默认集成 **`truststore`**，直接调用操作系统原生的证书信任存储（macOS Keychain、Windows Certificate Store、Linux 系统 CA 存储）。开箱即可信任本机与企业签发的根证书，同时大幅减少了静态证书包滞后带来的维护问题。

### 2.2 惰性空闲连接池检查（Lazy Idle Pool Checks）

在高并发微服务或批量调用 LLM API 的场景中，连接池里往往维持着数十甚至上百条空闲的 HTTP/1.1 长连接。旧版 `httpx` / `httpcore` 在每次获取连接时，都会主动轮询检查池中所有空闲连接是否已失效。当连接池内存在 **100 条空闲 HTTP/1.1 连接**时，这一轮询操作每次就会带来约 **`~2.6 ms`** 的额外 CPU 开销。

`httpx2`（配合 `httpcore2`）将其改造为**惰性连接池检查**：只在真正取出某条连接准备复用时按需探测其存活状态，将 100 条空闲连接下的检查延迟从 **`~2.6 ms` 降至 `~0.3 ms`**。对于高频短请求或大规模并发扇出（fan-out）服务，这是一项几乎零成本却非常可观的尾部延迟优化。

### 2.3 URL 缓存与 Cookie 处理加速

除了连接池本身，`httpx2` 还针对高频热路径进行了微观性能打磨：

- **URL 解析缓存**：对重复出现的目标 URL（如同一个 API Base URL 或高频端点）引入解析结果缓存，减少反复构造 `httpx2.URL` 时的正则与编码分配开销。
- **Cookie 匹配加速**：优化了 `Cookies` 容器在多域名、多路径下的检索与序列化逻辑，降低携带大量 Cookie 时的请求构造耗时。

## 3. 新特性、协议支持与安全加固

自 `2.0.0b1` 演进至 `2.18.0`，`httpx2` 补齐了大量社区呼声极高但长期未能合入上游的现代 Web 能力与安全规范，完整变更记录可在 [httpx2 CHANGELOG.md](https://github.com/pydantic/httpx2/blob/main/src/httpx2/CHANGELOG.md) 中查阅：

| 特性 / 改进维度 | 具体能力与用法 | 工程价值 |
| :--- | :--- | :--- |
| **原生 SSE 支持** | 提供 `.sse()` 方法（如 `client.sse(...)` / `async_client.sse(...)`） | 无需再手写 `iter_lines()` 状态机或引入第三方 `httpx-sse` 包装，原生处理 `text/event-stream` 事件流（含重连 `id`、`event` 与 `data` 字段） |
| **WebSockets 可选扩展** | 安装 `httpx2[ws]` 即可通过统一客户端发起 WebSocket 连接 | 在 Realtime API 与双工流式场景下，不必再单独维护另一套 WebSocket 客户端库 |
| **HTTP `QUERY` 方法** | 原生支持新的 `QUERY` 请求方法（支持带请求体的安全幂等查询语义） | 提前对齐现代 HTTP 语义标准，适配需要复杂查询载荷的后端接口 |
| **`Headers` 并集运算符** | 支持 Python 字典风格的 `\|` 与 `\|=` 合并操作符 | 例如 `merged = base_headers \| request_headers`，合并默认头与单次请求头更加简洁 |
| **安全加固与 FIPS 合规** | 清理/加固多处历史安全边界，并在摘要认证等路径中移除对 `md5` 的非安全依赖 | 满足 **FIPS** 合规环境的加密策略要求，避免在严格禁用 `MD5` 的系统上触发运行时异常 |
| **`zstd` 压缩支持** | 支持现代 `zstd` 响应内容解码 | 降低大模型上下文或结构化 JSON 负载的网络传输带宽 |

## 4. OpenAI Python SDK v3.0.0 为什么迁移到 `httpx2`？

`httpx2` 迅速进入广大 Python 开发者视野的标志性事件，是 **`openai/openai-python` 在 `v3.0.0`（[PR #3594](https://github.com/openai/openai-python/pull/3594)）中正式将默认 HTTP 传输层从 `httpx` 切换为 `httpx2`**（目前 SDK 已持续迭代至 `3.65.0` 等后续版本）。

对于只使用 `OpenAI()` 或 `AsyncOpenAI()` 默认配置的应用，这次底层替换几乎是无感的——SDK 会自动把 `httpx2` 作为默认传输层。但如果你在生产代码中自定义过 `http_client`、在单元测试中使用了 `MockTransport`，或者对容器镜像与类型检查有严格要求，就必须关注以下几个迁移细节。

<figure class="mfig">
  <img src="/images/httpx2/fig04-openai-sdk-v3-migration.svg" alt="OpenAI Python SDK v3.0.0+（PR #3594）迁移到 httpx2 的四条实战路径矩阵图，涵盖默认客户端、自定义客户端与测试、容器 TLS 证书及遗留代码过渡" loading="lazy" />
  <figcaption>OpenAI Python SDK <code>v3.0.0+</code>（PR #3594）升级至 <code>httpx2</code> 的四条迁移路径矩阵。（基于 <a href="https://github.com/openai/openai-python/blob/main/httpx2.md">openai-python/httpx2.md</a> 与 <a href="https://pydantic.dev/docs/httpx2/get-started/migration/">Pydantic Docs: HTTPX2 Migration</a> 整理）</figcaption>
</figure>

### 4.1 自定义客户端与测试中的 `DefaultHttpx2Client`

在 OpenAI SDK v3.0.0 之前，自定义连接池或超时通常需要导入 `DefaultHttpxClient`（或 `httpx.Client`）。升级至 v3.0.0+ 后，官方提供并推荐使用 **`DefaultHttpx2Client`**（异步场景对应 `DefaultAsyncHttpx2Client`），并将 `Timeout`、`Limits`、`MockTransport` 等辅助类型全部从 `httpx2` 导入：

```python
import httpx2
from openai import DefaultHttpx2Client, OpenAI

client = OpenAI(
    http_client=DefaultHttpx2Client(
        timeout=httpx2.Timeout(60.0, connect=5.0),
        limits=httpx2.Limits(max_connections=100, max_keepalive_connections=20),
    )
)
```

同样地，编写单元测试拦截请求时，需要将原本的 `httpx.MockTransport` 替换为 **`httpx2.MockTransport`**，确保传入 `http_client` 的实例与 SDK 内部期望的类型一致。

### 4.2 `with_raw_response` 返回类型的变化

如果你使用了 OpenAI SDK 的 `client.chat.completions.with_raw_response.create(...)` 来读取响应头（例如速率限制头 `x-ratelimit-remaining-requests`）或原始状态码，其底层的 `.http_response` 对象现在是 **`httpx2.Response`**，而非 `httpx.Response`。任何对响应对象进行 `isinstance(..., httpx.Response)` 校验或类型注解的代码，都需要同步更新为 `httpx2.Response`。

### 4.3 精简容器镜像中的 TLS CA 证书陷阱

由于 `httpx2` 默认使用操作系统原生 `truststore` 而不再优先回退到 `certifi`，这一点在 **极简容器镜像（如 Alpine、Debian slim 或 distroless）** 中尤为重要：

- 如果基础镜像内没有安装系统 CA 证书包，访问 HTTPS 接口时可能会因为找不到系统根证书而失败。
- **最佳实践**：在 Dockerfile 中显式安装 `ca-certificates`（例如 Alpine 下执行 `apk add --no-cache ca-certificates`，Debian/Ubuntu 下执行 `apt-get install -y ca-certificates`）；若在特殊沙盒或需要指定独立私有证书包的环境中运行，可通过设置环境变量 `SSL_CERT_FILE`，或向客户端显式传入自定义的 `ssl.SSLContext`。

### 4.4 渐进式迁移的临时桥梁：`alias_httpx()` 与 `cast(Any, ...)`

对于依赖复杂的大型单体仓库（例如项目中还有其他未迁移的第三方库强依赖 `import httpx`，或者短期内无法一次性改完所有类型注解），Pydantic 与 OpenAI 官方提供了两种平滑过渡手段（详见 [Pydantic Docs: HTTPX2 Compatibility](https://pydantic.dev/docs/httpx2/guides/compatibility/) 与 [openai-python: httpx2.md](https://github.com/openai/openai-python/blob/main/httpx2.md)）：

1. **运行时模块别名 `httpx2.alias_httpx()`**：在应用入口点（entrypoint）的最顶部、**所有其他业务模块导入之前**调用 `httpx2.alias_httpx()`。它会将 `sys.modules["httpx"]` 映射到 `httpx2`，让仍在使用 `import httpx` 的遗留代码在运行时无缝走 `httpx2` 实现。
2. **静态类型检查的临时类型转换 `cast(Any, httpx.Client())`**：如果旧代码暂时仍传入 `httpx.Client()` 实例，同时又不想让 `mypy` 或 `pyright` 在过渡期报错，可以先用 `typing.cast(Any, httpx.Client())` 作为临时桥梁，随后再分模块逐步替换为 `httpx2.Client` 或 `DefaultHttpx2Client`。

> [!NOTE]
> `alias_httpx()` 与 `cast(Any, ...)` 均属于迁移期的过渡方案。长期来看，直接将导入路径、测试 Mock 与类型注解统一切换到 `httpx2`，才能彻底享受 Monorepo Lockstep 版本管理、原生 `.sse()` 与更低连接池延迟带来的收益。

## 5. 从 `httpx` 迁移到 `httpx2` 的实用检查清单

在把现有项目（无论是否使用 OpenAI SDK）从 `httpx` 迁移至 `httpx2` 时，可以按以下顺序逐项核对：

1. **确认 Python 运行环境**：检查生产与 CI 环境的 Python 版本是否全部满足 **`>=3.11`**。
2. **更新依赖声明**：将 `pyproject.toml` 或 `requirements.txt` 中的 `httpx` 替换为 `httpx2`（如需 WebSocket 支持则使用 `httpx2[ws]`）；若同时升级 `openai>=3.0.0`，注意清理旧版 `httpx` 残留约束，避免无意义的重复安装。
3. **批量替换导入与类型注解**：将业务代码与测试中的 `import httpx`、`httpx.Client`、`httpx.AsyncClient`、`httpx.MockTransport` 及 `with_raw_response` 相关的 `httpx.Response` 注解更新为 `httpx2`。
4. **核对容器基础镜像与 TLS 配置**：确认所有部署容器（尤其是 Alpine / slim 镜像）均已安装 `ca-certificates`，在企业代理环境下验证 `truststore` 是否正确读取了系统根证书或 `SSL_CERT_FILE`。
5. **评估新特性简化空间**：检查代码中是否还有手写的 SSE 解析器或外部 `httpx-sse` 依赖，可顺势重构为原生的 `client.sse()` / `async_client.sse()`。

<p class="mfig-source-note"><span class="mfig-source-label">参考来源汇总</span> <a href="https://github.com/pydantic/httpx2">pydantic/httpx2</a> · <a href="https://pypi.org/project/httpx2/">PyPI: httpx2</a> · <a href="https://pydantic.dev/docs/httpx2/get-started/">Pydantic Docs: HTTPX2 Get Started</a> · <a href="https://pydantic.dev/docs/httpx2/get-started/migration/">Pydantic Docs: HTTPX2 Migration</a> · <a href="https://pydantic.dev/docs/httpx2/guides/compatibility/">Pydantic Docs: HTTPX2 Compatibility</a> · <a href="https://github.com/pydantic/httpx2/blob/main/src/httpx2/CHANGELOG.md">httpx2 CHANGELOG.md</a> · <a href="https://github.com/openai/openai-python/releases/tag/v3.0.0">openai/openai-python Release v3.0.0</a> · <a href="https://github.com/openai/openai-python/pull/3594">openai/openai-python PR #3594</a> · <a href="https://github.com/openai/openai-python/blob/main/httpx2.md">openai-python: httpx2.md</a></p>
