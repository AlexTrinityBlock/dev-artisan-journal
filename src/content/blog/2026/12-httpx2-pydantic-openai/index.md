---
title: "From httpx to httpx2: Pydantic's Lockstep Fork and OpenAI Python SDK v3.0.0 Migration"
description: "A technical deep dive into httpx2—Pydantic's actively maintained fork of encode/httpx with lockstep httpcore2, OS truststore, lazy idle pool checks, native SSE/WebSockets, and OpenAI Python SDK v3.0.0+ migration details."
pubDate: 2026-12-06T22:04:52+01:00
category: "Backend"
tags: ["httpx2", "httpx", "Pydantic", "OpenAI SDK", "Python", "HTTP Client", "TLS"]
keywords: ["httpx2", "httpcore2", "Pydantic", "OpenAI Python SDK v3", "Python HTTP Client", "SSE Streaming", "OS Truststore", "TLS", "Backend Engineer", "AI SDK Engineering"]
featured: false
author: "Alex.Hsiao"
readTime: "9 min read"
cardImage: ./cover.webp
cardImageAlt: "Editorial cover for From httpx to httpx2 featuring Pydantic, HTTPX2 butterfly, and OpenAI logos with lockstep v2.18.0 and SDK v3.0.0+ callouts"
---

# From httpx to httpx2: Pydantic's Lockstep Fork and OpenAI Python SDK v3.0.0 Migration

For years, `encode/httpx` served as Python's de facto modern HTTP client—powering everything from FastAPI test suites to AI SDKs. Yet upstream `encode/httpx` has remained at `0.28.1` since December 6, 2024 (commit `b5addb6`), leaving critical TLS ergonomics, connection-pool overhead, streaming primitives, and security hardening unresolved in production AI and microservice stacks. In May 2026, Pydantic Services Inc. launched **`httpx2`** (`2.0.0b1` on May 11, `2.0.0` later that month, and `2.18.0` as of December 4, 2026): an actively maintained, lockstep-versioned fork that preserves the familiar `httpx` ergonomics while modernizing transport, security, and performance. In August 2026, **OpenAI Python SDK `v3.0.0`** (PR `#3594`) adopted `httpx2` as its underlying HTTP transport, making `httpx2` an immediate operational topic for Python teams.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/pydantic/httpx2" target="_blank" rel="noopener noreferrer">pydantic/httpx2</a> · <a href="https://pypi.org/project/httpx2/" target="_blank" rel="noopener noreferrer">PyPI: httpx2</a> · <a href="https://pydantic.dev/docs/httpx2/get-started/" target="_blank" rel="noopener noreferrer">Pydantic Docs: HTTPX2 Get Started</a> · <a href="https://pydantic.dev/docs/httpx2/get-started/migration/" target="_blank" rel="noopener noreferrer">HTTPX2 Migration Guide</a> · <a href="https://github.com/openai/openai-python/releases/tag/v3.0.0" target="_blank" rel="noopener noreferrer">openai-python v3.0.0 Release</a> · <a href="https://github.com/openai/openai-python/blob/main/httpx2.md" target="_blank" rel="noopener noreferrer">openai-python httpx2.md</a></p>

<figure class="mfig">
  <img src="/images/httpx2/fig01-httpx2-official-og.avif" alt="Official Pydantic Docs HTTPX2 Open Graph banner introducing httpx2 as a modern HTTP client for Python" loading="lazy" />
  <figcaption>Figure 1 — Official Pydantic Docs HTTPX2 banner. Source: <a href="https://pydantic.dev/docs/httpx2/get-started/" target="_blank" rel="noopener noreferrer">pydantic.dev/docs/httpx2</a>.</figcaption>
</figure>

---

## 1. Why Pydantic Forked `httpx` and How `httpx2` Is Packaged

`pydantic/httpx2` began from `encode/httpx` `0.28.1` (Dec 6, 2024, commit `b5addb6`), but its packaging and release cadence are structured specifically to avoid the split-maintenance friction that plagued `httpx` and `httpcore`:

- **Lockstep `uv` workspace monorepo:** Both `httpx2` and `httpcore2` live in a single `uv` workspace and ship in lockstep (`httpcore2==2.18.0` alongside `httpx2==2.18.0`). Changes spanning the high-level client and the low-level connection pool land in the same release without cross-repo version skew.
- **Python `>=3.11` baseline:** `httpx2` targets Python `3.11–3.15` (Python 3.9 was dropped in `2.1.0`, and Python 3.10 was dropped in `2.15.0`). This lets the codebase rely on modern `typing`, `asyncio`, and `ssl` capabilities.
- **Core and optional dependencies:** Core requirements are `httpcore2==2.18.0`, `truststore>=0.10`, `anyio>=4.10`, `idna>=3.18`, and `h11>=0.16`. Optional extras cover `http2` (`h2`), `ws` (`wsproto`, vendoring `httpx-ws`), `socks` (`socksio`), and `zstd` (using standard-library `compression.zstd` on Python 3.14+ or `backports.zstd` on earlier supported versions).

| Dimension | `encode/httpx` (`0.28.1`) | `pydantic/httpx2` (`2.18.0`) |
|---|---|---|
| **Maintenance status** | Frozen at `0.28.1` (Dec 6, 2024) | Active releases by Pydantic Services Inc. (`2.0.0b1` May 2026 → `2.18.0` Dec 2026) |
| **Transport coupling** | Separate `httpcore` repo & version range | Lockstep `uv` workspace (`httpcore2==2.18.0`) |
| **Python support** | `>=3.8` | `>=3.11` (`3.11–3.15`) |
| **Default CA store** | Bundled `certifi` | OS native trust store via `truststore>=0.10` (`2.3.0+`) |
| **Idle HTTP/1.1 pool check** | Eagerly scans all idle sockets | Lazy check on acquisition (`httpcore2 2.17.0`, `~2.6 ms` → `~0.3 ms` at 100 idle) |
| **Streaming & protocols** | Core HTTP + third-party `httpx-sse` / `httpx-ws` | Built-in `client.sse()`, `httpx2[ws]`, `QUERY` method, `Headers` `\|` / `\|=` |

<figure class="mfig">
  <img src="/images/httpx2/fig02-httpx2-official-logo.avif" alt="Official pydantic/httpx2 butterfly emblem" loading="lazy" />
  <figcaption>Figure 2 — Official <code>pydantic/httpx2</code> butterfly emblem. Source: <a href="https://github.com/pydantic/httpx2" target="_blank" rel="noopener noreferrer">github.com/pydantic/httpx2</a>.</figcaption>
</figure>

---

## 2. Clean Namespace Coexistence & `alias_httpx()`

Rather than hijacking the `httpx` import name, `httpx2` uses a completely isolated namespace so both packages can coexist in the same virtual environment during incremental migrations:

- **Package & CLI:** `import httpx2` and the `httpx2` CLI entry point.
- **Wire & observability identity:** Default `User-Agent` is `python-httpx2/<version>`, and loggers are rooted at `httpx2` and `httpcore2.*`.

For applications that still depend on third-party libraries importing `httpx` directly (and cannot wait for those libraries to update), `httpx2` provides `httpx2.alias_httpx()` (added in `2.9.0`, with `httpcore` aliasing added in `2.9.1`). Call it once at the very top of your application entrypoint before any `httpx` imports occur:

```python
import httpx2

# Must run before any library imports `httpx` or `httpcore`
httpx2.alias_httpx()

import httpx  # Resolves to httpx2 in sys.modules
```

Use `alias_httpx()` only as a transitional bridge—direct `import httpx2` remains the recommended long-term pattern so type checkers and linters validate against `httpx2` signatures directly.

---

## 3. Core Engineering Upgrades in `httpx2`

<figure class="mfig">
  <img src="/images/httpx2/fig03-httpx-vs-httpx2-architecture.svg" alt="Architecture and performance comparison between encode/httpx 0.28.1 and pydantic/httpx2 2.18.0 covering OS truststore, lazy idle pool checks, URL parse cache, cookie construction, native SSE and WebSockets, and security hardening" loading="lazy" />
  <figcaption>Figure 3 — Architectural and performance differences between <code>encode/httpx 0.28.1</code> and <code>pydantic/httpx2 2.18.0</code> across TLS, pooling, parsing, streaming, and security hardening.</figcaption>
</figure>

### OS `truststore` TLS and Cached SSL Contexts

Starting in `2.3.0`, `httpx2` replaced `certifi` with `truststore` (`>=0.10`), delegating certificate verification to the host operating system's native trust store (macOS Keychain, Windows Certificate Store, and Linux system CA bundles). In enterprise environments with internal corporate root CAs, TLS-inspecting proxies, or custom PKI, Python services no longer fail verification simply because `certifi` lacks the organization's root certificate.

To eliminate repeated OpenSSL context initialization overhead, `2.15.1` introduced a cached Linux default SSL context, and `2.18.0` enabled `VERIFY_X509_PARTIAL_CHAIN` and `VERIFY_X509_STRICT` flags on the default verification path.

### Connection Pooling, URL Caching, and Cookie Speedups

High-throughput clients spend surprising CPU time on bookkeeping around each request:

- **Lazy idle HTTP/1.1 pool check (`httpcore2 2.17.0`):** Previously, acquiring a connection eagerly probed every idle socket in the pool. Moving to a lazy check on acquisition reduced overhead from **`~2.6 ms` to `~0.3 ms`** with 100 idle connections.
- **URL parse cache (`2.17.0`):** Frequently requested endpoints benefit from an LRU cache covering 128 URLs up to 2,048 characters long.
- **Cookie header construction (`2.16.0`):** Reworked cookie serialization delivers roughly **18x faster** `Cookie` header construction on hot paths.

### Native SSE, WebSockets, `QUERY`, and `Headers` Operators

AI APIs and real-time backends rely heavily on streaming. Instead of pulling in unmaintained wrapper packages, `httpx2` ships these primitives first-class:

- **Native Server-Sent Events (`2.5.0`):** `client.sse()` (and async equivalents) stream parsed events directly, with `max_event_size` bounds added in `2.10.0` to protect memory against malformed or unbounded event payloads.
- **Built-in WebSockets (`2.6.0`):** Install `httpx2[ws]` (backed by `wsproto` and vendoring `httpx-ws`) for sync and async WebSocket sessions.
- **HTTP `QUERY` method (`2.6.0`) & `Headers` merge operators (`2.5.0`):** `Headers` supports Python dict-style `|` and `|=` union operators for clean per-request header overrides.

```python
import httpx2

base_headers = httpx2.Headers({"Accept": "text/event-stream"})
req_headers = base_headers | {"Authorization": "Bearer sk-..."}

with httpx2.Client(timeout=30.0) as client:
    with client.sse(
        "POST",
        "https://api.example.com/v1/stream",
        headers=req_headers,
        json={"prompt": "Summarize httpx2"},
        max_event_size=1_048_576,
    ) as event_source:
        for sse in event_source.iter_sse():
            if sse.data == "[DONE]":
                break
            print(sse.event, sse.data)
```

### Security Hardening Highlights

`httpx2` also closes several subtle protocol and compliance gaps:

- **`Proxy-Authorization` stripping (`2.18.0`):** Automatically strips `Proxy-Authorization` headers on cross-origin redirects and `HTTP -> HTTPS` redirects.
- **Bounded response line length (`2.18.0`):** Enforces `max_line_length=1_048_576` to guard against unbounded header/status line reads.
- **Bounded `Content-Encoding` chains (`2.4.0`):** Caps chained `Content-Encoding` decoders at a maximum of 5 layers to mitigate decompression-bomb patterns.
- **FIPS-enforced Python builds (`2.14.0`):** Digest auth and internal hashing avoid `hashlib.md5` failures on strict FIPS-enabled OpenSSL/Python runtimes.

---

## 4. OpenAI Python SDK `v3.0.0+` Migration Guide

On August 12, 2026, OpenAI released **`openai-python v3.0.0`** (PR `#3594`), swapping its HTTP transport from `httpx` to `httpx2`. Current `3.x` releases (such as `3.65.0`) require `httpx2<3,>=2.12.0`.

<figure class="mfig">
  <img src="/images/httpx2/fig04-openai-sdk-v3-migration.svg" alt="OpenAI Python SDK v3.0.0+ migration tracks showing zero-change standard OpenAI() usage alongside breaking cases for custom clients, with_raw_response, truststore containers, and respx test mocks" loading="lazy" />
  <figcaption>Figure 4 — OpenAI Python SDK <code>v3.0.0+</code> migration paths: standard client calls remain unchanged, while custom transports, raw responses, minimal containers, and test mocks move to <code>httpx2</code> types.</figcaption>
</figure>

### Zero-Change Path vs. Breaking Cases

For standard applications calling `OpenAI()` or `AsyncOpenAI()` without passing a custom `http_client`, **no code changes are required**. Likewise, if you use the aiohttp backend via `openai[aiohttp]`, OpenAI SDK `v3.0.0+` integrates it through a native HTTPX2 transport wrapper.

You only need to update code when crossing into the underlying HTTP client boundary:

1. **Custom `http_client` classes & types:** Replace `httpx.Client` / `httpx.AsyncClient` and their configuration objects with `DefaultHttpx2Client` / `DefaultAsyncHttpx2Client` (the SDK also exports `DefaultHttpxClient` and `DefaultAsyncHttpxClient` as aliases) and `httpx2.Limits`, `httpx2.Timeout`, or `httpx2.MockTransport`.
2. **Raw response access:** `client.responses.with_raw_response.create(...)` (and other `with_raw_response` wrappers) now returns an `httpx2.Response` on `.http_response`, not `httpx.Response`.
3. **Minimal containers & corporate proxies (`truststore`):** Because `httpx2` uses the OS trust store instead of `certifi`, ultra-minimal Docker images (such as `FROM scratch` or stripped distroless bases without `ca-certificates`) may lack system root CAs. Install OS CA certificates in your image, set `SSL_CERT_FILE`, or pass an explicit `ssl.SSLContext` via `DefaultHttpx2Client(verify=ctx)`.
4. **Test suites using `respx`:** `respx` patches `httpx` by default. When testing OpenAI SDK `v3.0.0+` with mocked transports, use `httpx2.MockTransport` directly (or update your mocking layer to target `httpx2`).
5. **Temporary escape hatch:** If a legacy wrapper strictly constructs an `httpx.Client` instance during an incremental upgrade, you can temporarily pass `cast(Any, httpx.Client(...))` as `http_client` while migrating—though mixing `httpx` and `httpx2` types should be retired promptly.

### Practical Migration Examples

Configuring custom connection limits and timeouts in `openai>=3.0.0`:

```python
from openai import DefaultHttpx2Client, OpenAI
import httpx2

client = OpenAI(
    http_client=DefaultHttpx2Client(
        limits=httpx2.Limits(max_connections=100, max_keepalive_connections=20),
        timeout=httpx2.Timeout(60.0, connect=5.0),
    )
)
```

Unit testing an OpenAI SDK `v3.0.0+` call with `httpx2.MockTransport` without network I/O:

```python
import json
import httpx2
from openai import DefaultHttpx2Client, OpenAI


def mock_handler(request: httpx2.Request) -> httpx2.Response:
    payload = {
        "id": "resp_test_123",
        "object": "response",
        "output": [],
    }
    return httpx2.Response(
        status_code=200,
        headers={"Content-Type": "application/json"},
        content=json.dumps(payload).encode("utf-8"),
    )


client = OpenAI(
    api_key="test-key",
    http_client=DefaultHttpx2Client(
        transport=httpx2.MockTransport(mock_handler),
    ),
)
```

If you are upgrading a service to `openai>=3.0.0` today, start by auditing `git grep "import httpx"` across your codebase and test fixtures: every direct `http_client=`, `with_raw_response`, `SSL_CERT_FILE` container assumption, and `respx` mock is a crisp, bounded change to `httpx2`.

---

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/pydantic/httpx2" target="_blank" rel="noopener noreferrer">pydantic/httpx2</a> · <a href="https://pypi.org/project/httpx2/" target="_blank" rel="noopener noreferrer">PyPI: httpx2</a> · <a href="https://pydantic.dev/docs/httpx2/get-started/" target="_blank" rel="noopener noreferrer">Pydantic Docs: HTTPX2 Get Started</a> · <a href="https://pydantic.dev/docs/httpx2/get-started/migration/" target="_blank" rel="noopener noreferrer">Pydantic Docs: HTTPX2 Migration</a> · <a href="https://pydantic.dev/docs/httpx2/guides/compatibility/" target="_blank" rel="noopener noreferrer">Pydantic Docs: HTTPX2 Compatibility</a> · <a href="https://github.com/pydantic/httpx2/blob/main/src/httpx2/CHANGELOG.md" target="_blank" rel="noopener noreferrer">httpx2 CHANGELOG.md</a> · <a href="https://github.com/openai/openai-python/releases/tag/v3.0.0" target="_blank" rel="noopener noreferrer">openai-python v3.0.0 Release</a> · <a href="https://github.com/openai/openai-python/pull/3594" target="_blank" rel="noopener noreferrer">openai-python PR #3594</a> · <a href="https://github.com/openai/openai-python/blob/main/httpx2.md" target="_blank" rel="noopener noreferrer">openai-python httpx2.md</a></p>
