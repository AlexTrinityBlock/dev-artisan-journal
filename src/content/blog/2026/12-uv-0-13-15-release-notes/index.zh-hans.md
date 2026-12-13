---
title: "uv 0.13.15 发布解析：托管 CPython 3.14.11 与 3.15.3、弱 ETag 缓存重验证，以及精准限缩的信任发布"
description: "深入解析 Astral 于 2026-12-12 发布的 uv 0.13.15：新增 CPython 3.14.11 与 3.15.3、PyPy 3.12.15 build 8.1.1、整合单一 OpenSSL 与 pip 26.3.1 的托管构建、macOS 更长安装路径支持、uv publish 严格限缩 --allow-insecure-host，以及弱 ETag 缓存与断点续传的安全边界。"
pubDate: 2026-12-13T13:20:00+01:00
category: "Python"
tags: ["uv", "Python", "CPython", "PyPy", "HTTP Caching", "Trusted Publishing", "Release Notes"]
keywords: ["uv 0.13.15", "astral-sh/uv", "CPython 3.14.11", "CPython 3.15.3", "PyPy 3.12.15 8.1.1", "pip 26.3.1", "OpenSSL", "weak ETag", "uv publish", "allow-insecure-host"]
featured: false
author: "Alex.Hsiao"
readTime: "阅读时间约 9 分钟"
cardImage: ./cover.webp
cardImageAlt: "uv 0.13.15 发布解析专题封面，呈现 CPython 3.14.11 与 3.15.3 构建更新、弱 ETag HTTP 缓存重验证与 uv publish 安全边界强化"
---

# uv 0.13.15 发布解析：托管 CPython 3.14.11 与 3.15.3、弱 ETag 缓存重验证，以及精准限缩的信任发布

于 **2026 年 12 月 12 日** 正式发布的 **`uv` 0.13.15**——Astral 以 Rust 打造的高速 Python 包与项目管理工具（**`uv`**，旨在以单个可执行文件替代 `pip`、`pip-tools`、`pipx`、`poetry` 与 `pyenv`）——带来了一组聚焦于托管 Python 工具链的升级，以及三项关键的正确性与安全性修复。紧接着在 `0.13.14` 引入 `pypi-attestations` 发布证明功能之后，`0.13.15` 新增了 **CPython 3.14.11** 与 **3.15.3**、将 **PyPy 3.12.15** 更新至 **build 8.1.1**、在托管 **CPython 3.11–3.16** 构建中统一采用单一 **OpenSSL** 并升级 **pip 26.3.1**、放宽 **macOS** 安装路径长度限制、在 `uv publish` 中严格将 `--allow-insecure-host` 限缩至匹配的主机，并厘清 **弱 ETag** 在 HTTP 缓存重验证与 **Wheel** 断点续传之间的语义边界。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/astral-sh/uv/releases/tag/0.13.15" target="_blank" rel="noopener noreferrer">uv 0.13.15 Release Notes</a> · <a href="https://github.com/astral-sh/uv/releases" target="_blank" rel="noopener noreferrer">astral-sh/uv Releases (v0.13.15)</a> · <a href="https://github.com/astral-sh/uv" target="_blank" rel="noopener noreferrer">astral-sh/uv Repository</a></p>

<figure class="mfig">
  <img src="/images/uv-0-13-15-release/uv-official-banner.avif" alt="Astral 官方 uv 项目横幅，代表以 Rust 编写的高速 Python 包与项目管理器" loading="lazy" />
  <figcaption>图 1 — Astral 官方 <code>uv</code> 项目视觉。<code>0.13.15</code> 版本于 2026-12-12 发布，涵盖托管 Python 构建更新与 HTTP／发布安全性强化。来源：<a href="https://github.com/astral-sh/uv/releases/tag/0.13.15" target="_blank" rel="noopener noreferrer">astral-sh/uv Releases (v0.13.15)</a>。</figcaption>
</figure>

---

## 1. 通俗术语速查：掌握核心技术缩写与概念

由于 `uv` 0.13.15 的改动横跨 Python 运行时封装、macOS 动态链接路径、HTTP 缓存协议与持续集成与持续交付（**CI/CD**）信任发布安全，以下先为文中出现的每个技术名词提供通俗说明：

| 术语／缩写 | 在 `uv` 0.13.15 中的角色与通俗解释 |
| :--- | :--- |
| **`uv`** | Astral 使用 Rust 开发的集成式 Python 包、虚拟环境与工具链管理器。 |
| **CPython 与 PyPy** | **CPython** 是以 C 语言实现的官方参考版 Python；**PyPy** 则是具备 **JIT**（Just-In-Time，即时编译器）的替代实现，可在运行时将热点 Python 循环编译为机器码以加速运算。 |
| **OpenSSL** | 开源的密码学与 **TLS**（Transport Layer Security，传输层安全协议）库，支撑 Python 的 `ssl` 与 `hashlib` 模块。 |
| **`pip`（`26.3.1`）** | Python 传统的包安装工具；托管 CPython 构建会内置 `pip`，让仍需执行 `python -m pip` 的工具或脚本能够正常运行。 |
| **Wheel（`.whl`）** | Python 标准的预编译二进制包格式（依 **PEP**〔Python Enhancement Proposal，Python 增强提案〕427 规范的 ZIP 归档文件），安装时无需从源码编译 C 扩展模块。 |
| **ETag 与弱 ETag（`W/"..."`）** | HTTP **实体标签**（Entity Tag，定义于 **RFC**〔Request for Comments，互联网标准文档〕9110），用于标记缓存资源的版本指纹。**强 ETag**（`"abc"`）保证字节完全一致；**弱 ETag**（`W/"abc"`）仅代表语义等价，不保证每个字节都相同。 |
| **HTTP `304` 与 `Range` 断点续传** | 通过 `If-None-Match` 验证时，若服务器返回 **`304 Not Modified`**，`uv` 可直接复用缓存。若中断大型下载并发送 **`Range: bytes=<n>-`** 请求剩余区间（`206 Partial Content`），则必须依赖强 ETag 才能安全拼接。 |
| **信任发布（Trusted Publishing）与 OIDC** | 让 CI/CD 工作流无需保存长期 API 密钥，改用短期 **OIDC**（OpenID Connect，开放身份认证）令牌将包安全发布至 **PyPI**（Python Package Index）。 |
| **发布证明签名（Attestation Signing）** | 在 `uv publish` 过程中对构建来源元数据（如 PEP 740、**Sigstore**〔一套用于验证软件构件的开源密码学签名服务与标准〕或 GitHub Artifact Attestations）进行密码学签名，证明包是由哪个源仓库与工作流构建。 |
| **`--allow-insecure-host`** | `uv` 的命令行参数，允许针对指定主机使用明文 HTTP 或跳过 TLS 证书验证（常见于企业内部私有镜像站）。 |
| **`RPATH` 与 macOS 安装路径** | 在 macOS（`Mach-O` 可执行文件格式）中，**`RPATH`**（Run-time Search Path，运行时搜索路径）与动态库加载头（`LC_ID_DYLIB`、`LC_LOAD_DYLIB`）存储固定空间的路径字符串；较深的安装目录需要足够的头部预留空间才能安全改写。 |

---

## 2. 托管 Python 工具链更新（`#23535`、`#23696`、`#23707`）

在 `uv` 0.13.15 的七项变更中，有四项专门更新通过 `uv python install` 获取的独立可重定位 Python 发行版（`python-build-standalone`）。

<figure class="mfig">
  <img src="/images/uv-0-13-15-release/python-builds-timeline.avif" alt="uv 0.13.15 托管 Python 工具链更新总览，涵盖 CPython 3.14.11、CPython 3.15.3、PyPy 3.12.15 build 8.1.1、单一 OpenSSL、pip 26.3.1 与 macOS 更长安装路径" loading="lazy" />
  <figcaption>图 2 — <code>uv 0.13.15</code> 横跨 CPython 3.11–3.16 与 PyPy 3.12.15 的托管 Python 发行版更新总览。来源：<a href="https://github.com/astral-sh/uv/releases/tag/0.13.15" target="_blank" rel="noopener noreferrer">uv 0.13.15 Release Notes</a>。</figcaption>
</figure>

### 运行时更新一览表

| 项目 | `0.13.15` 涵盖版本／范围 | Pull Request（PR，拉取请求） | 实际影响 |
| :--- | :--- | :--- | :--- |
| **新增 CPython 版本** | **CPython 3.14.11** 与 **CPython 3.15.3** | [`#23535`](https://github.com/astral-sh/uv/pull/23535) | 可直接通过 `uv python install` 获取上游最新的 3.14 与 3.15 修补版本。 |
| **PyPy 构建更新** | **PyPy 3.12.15** 更新至 **build 8.1.1** | [`#23535`](https://github.com/astral-sh/uv/pull/23535) | 同步最新托管 PyPy 3.12 工具链的封装与运行时修正。 |
| **单一 OpenSSL 与 `pip`** | **CPython 3.11–3.16**（Linux 与 macOS）内置 **pip 26.3.1** 并仅使用**单一 OpenSSL** | [`#23696`](https://github.com/astral-sh/uv/pull/23696) | 延续 `0.13.12`（`#23494`）升级 OpenSSL 3.5.10 的基础，消除重复的 OpenSSL 副本并更新内置 `pip`。 |
| **macOS 路径长度支持** | 支持 **macOS** 托管 CPython 使用**更长的安装路径** | [`#23707`](https://github.com/astral-sh/uv/pull/23707) | 避免在深层 CI 工作目录、**Nix**（以深层存储路径著称的声明式包管理器）环境或用户目录下改写 `Mach-O` `RPATH`／安装名称时失败。 |

### 为何单一 OpenSSL 与更长的 macOS 路径很重要？

1. **Linux 与 macOS 统一采用单一 OpenSSL（`#23696`）**：过去部分托管构建可能在不同扩展模块间夹带多份 OpenSSL 共享库或静态副本，不仅增加封装体积，也容易引发符号冲突或证书信任库不一致。将 **CPython 3.11 至 3.16** 统一收敛为单一 OpenSSL 副本并搭配 **pip 26.3.1**，能让 `ssl`、`hashlib` 与原生 Wheel 拥有一致的 TLS 行为。
2. **支持更长的 macOS 安装路径（`#23707`）**：在 macOS 上重定位预编译的 CPython 时，工具链必须改写 `Mach-O` 头部内的动态库路径（`LC_ID_DYLIB` / `LC_LOAD_DYLIB`）。当 `uv` 安装在层级很深的目录下时，若头部预留空间不足就会导致路径改写错误；此修复消除了 Apple Silicon 与 Intel macOS Runner 上的这类限制。

---

## 3. HTTP 缓存与断点续传：弱 ETag 语义拆分（`#23695`）

`0.13.15` 中有两项错误修复来自同一个 PR [`#23695`](https://github.com/astral-sh/uv/pull/23695)，精确解决了 HTTP 缓存验证与部分下载续传之间的协议差异。

<figure class="mfig">
  <img src="/images/uv-0-13-15-release/weak-etag-resume-flow.avif" alt="uv 0.13.15 决策流程图，比较弱 ETag 用于 HTTP 304 缓存重验证与强 ETag 用于安全 Range 断点续传的差异" loading="lazy" />
  <figcaption>图 3 — <code>uv 0.13.15</code>（<code>#23695</code>）如何将弱 ETag 的缓存重验证（允许 <code>304 Not Modified</code>）与中断 Wheel 下载的断点续传（要求强且匹配的 ETag 才可使用 <code>Range</code>）清晰拆分。来源：<a href="https://github.com/astral-sh/uv/releases/tag/0.13.15" target="_blank" rel="noopener noreferrer">uv 0.13.15 Release Notes</a>。</figcaption>
</figure>

依照 **RFC 9110（HTTP 语义标准）**，许多**内容分发网络（CDN，Content Delivery Network）**与代理服务器会返回带有 `W/` 前缀的**弱 ETag**（例如 `W/"5f8a-18c3"`）。弱 ETag 适合用于**缓存重验证**，但绝不能用于**字节区间拼接**：

| 使用场景 | ETag 类型 | `uv 0.13.15`（`#23695`）行为 | 为何关键 |
| :--- | :--- | :--- | :--- |
| **缓存重验证**（`If-None-Match`） | **强 ETag** 或 **弱 ETag**（`W/"..."`） | 收到 `304 Not Modified` 时**直接复用缓存**，不重新下载未变更的内容。 | 让位于 CDN、反向代理或企业镜像站后方的用户也能享受缓存加速，节省带宽。 |
| **中断的 Wheel 下载**（`Range: bytes=...`） | **强 ETag**（且未变更） | 从中断的字节偏移量**断点续传**（`206 Partial Content`）。 | 避免下载数百 MB 的大型 Wheel（如 PyTorch／**CUDA**〔NVIDIA 的 GPU 并行计算平台〕包）时因短暂断线而全部重来。 |
| **中断的 Wheel 下载**（`Range: bytes=...`） | **弱 ETag**、**缺少**或**已变更** | **从头重新下载**（不使用 `Range`）。 | 防止将两份仅「语义相同」但字节实质不同的响应拼接在一起，造成 `.whl` 压缩包静默损坏。 |

简单来说：`uv` 现在信任弱 ETag 告诉它「内容没有实质变化，保留原本完整的缓存」，但绝不会信任弱 ETag 去保证「新响应的第 10,485,760 个字节与旧文件完全一致」。

---

## 4. `uv publish` 严格限缩 `--allow-insecure-host` 作用范围（`#23693`）

在 `uv` 0.13.14 中，Astral 通过 `pypi-attestations` 预览功能（`#23422`–`#23431`、`#23428`）让 `uv publish` 能在 **信任发布（Trusted Publishing）** 期间自动生成并上传 **PyPI 发布证明（Publish Attestations）**。这套流程除了连接至目标包索引站，还会与 OIDC 令牌签发端点及证明签名服务通信。

在 [`#23693`](https://github.com/astral-sh/uv/pull/23693) 中，`0.13.15` 修补了一个安全边界问题：

- **`0.13.15` 之前**：在 `uv publish` 中传入 `--allow-insecure-host` 时，可能会在信任发布与证明签名的过程中影响到非目标主机的 TLS 验证行为。
- **`0.13.15` 之后**：`uv publish` 只会对**明确匹配的主机**应用 `--allow-insecure-host`，确保 OIDC 身份交换与证明签名端点即使在发布到自签证书的私有索引站时，依然强制执行完整的 TLS 证书检查。

---

## 5. 近期版本脉络比较（`0.13.13` → `0.13.15`）

将 `0.13.15` 放回近期发布脉络来看，可以清楚看见 Astral 在**发布安全**、**代理与 CDN 兼容性**以及**托管 Python 质量**上的连续演进：

| 版本 | 发布日期 | 核心重点 |
| :--- | :--- | :--- |
| **`0.13.13`** | `2026-12-04` | 新增 `wasm32-pyemscripten_2026_0`（在网页浏览器中运行 Python 的 WebAssembly／Emscripten 目标平台，`#23504`）、支持 `UV_PROXY_INDEX` 环境变量（`#23463`），并防止索引站于信任发布时要求 Sigstore 签名凭证（`#23419`）。 |
| **`0.13.14`** | `2026-12-10` | 推出 `pypi-attestations` 预览功能（`#23422`–`#23431`）、改善 `uv init`／`uv tool install` 提示信息（`#23580`、`#23594`），并改善断点续传失败时的服务器错误显示（`#23578`）。 |
| **`0.13.15`** | `2026-12-12` | 新增 **CPython 3.14.11 与 3.15.3**（`#23535`）、**PyPy 3.12.15 build 8.1.1**（`#23535`）、**pip 26.3.1 + 单一 OpenSSL**（`#23696`）、**macOS 更长路径**（`#23707`）、**弱 ETag 重验证与安全续传**（`#23695`），以及 **限缩 `--allow-insecure-host`**（`#23693`）。 |

---

## 6. 升级与验证 `uv 0.13.15`

如果你是通过官方独立安装脚本安装 `uv`，可直接原地升级：

```sh
uv self update
```

或者使用 Astral 官方提供的 shell 或 PowerShell 脚本安装 `0.13.15`：

```sh
# macOS 与 Linux
curl --proto '=https' --tlsv1.2 -LsSf https://releases.astral.sh/github/uv/releases/download/0.13.15/uv-installer.sh | sh

# Windows (PowerShell)
powershell -ExecutionPolicy Bypass -c "irm https://releases.astral.sh/github/uv/releases/download/0.13.15/uv-installer.ps1 | iex"
```

升级后即可安装新的托管 Python 版本，并可通过官方随附的 **SHA-256**（Secure Hash Algorithm 256-bit）校验和文件（`sha256.sum`／`*.sha256`）或 GitHub CLI 验证下载归档文件的完整性与构建来源证明：

```sh
uv python install 3.14.11 3.15.3
gh attestation verify <downloaded-uv-archive> --repo astral-sh/uv
```

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/astral-sh/uv/releases/tag/0.13.15" target="_blank" rel="noopener noreferrer">uv 0.13.15 Release Notes</a> · <a href="https://github.com/astral-sh/uv/releases" target="_blank" rel="noopener noreferrer">astral-sh/uv Releases (v0.13.15)</a> · <a href="https://github.com/astral-sh/uv/pull/23535" target="_blank" rel="noopener noreferrer">PR #23535 (CPython 3.14.11, 3.15.3 &amp; PyPy 3.12.15 8.1.1)</a> · <a href="https://github.com/astral-sh/uv/pull/23696" target="_blank" rel="noopener noreferrer">PR #23696 (pip 26.3.1 &amp; single OpenSSL)</a> · <a href="https://github.com/astral-sh/uv/pull/23707" target="_blank" rel="noopener noreferrer">PR #23707 (macOS install paths)</a> · <a href="https://github.com/astral-sh/uv/pull/23693" target="_blank" rel="noopener noreferrer">PR #23693 (--allow-insecure-host scoping)</a> · <a href="https://github.com/astral-sh/uv/pull/23695" target="_blank" rel="noopener noreferrer">PR #23695 (weak ETag &amp; wheel resume)</a></p>
