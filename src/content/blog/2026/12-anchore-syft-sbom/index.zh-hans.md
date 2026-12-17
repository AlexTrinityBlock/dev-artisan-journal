---
title: "Anchore Syft 深度解析：v1.58.0 架构、Cataloger 引擎与生产级 SBOM 流水线实战"
description: "深入剖析 Anchore Syft v1.58.0 的核心原理与工程实践：Stereoscope 容器图层解析、并行 OS 与编程语言 Cataloger 如何提取 PURL 与 CPE、CycloneDX 与 SPDX 编码转换、in-toto/Cosign 签名证明，以及 Syft + Grype 解耦式 CI/CD 安全流水线。"
pubDate: 2026-12-17T09:55:00+01:00
category: "Security"
tags: ["Syft", "SBOM", "供应链安全", "CycloneDX", "SPDX", "容器安全", "DevSecOps", "Anchore"]
keywords: ["Anchore Syft", "Syft v1.58.0", "SBOM", "Software Bill of Materials", "CycloneDX", "SPDX", "PURL", "Package URL", "CPE", "Common Platform Enumeration", "Stereoscope", "Grype", "Cosign", "in-toto", "DSSE", "OCI", "Supply Chain Security", "Container Security", "DevSecOps", "SLSA"]
featured: false
author: "Alex.Hsiao"
readTime: "14 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "Anchore Syft v1.58.0 深度解析文章封面，呈现容器图层解析、SBOM 软件物料清单生成与 CycloneDX/SPDX 输出架构"
---

当上游开源组件爆出零日漏洞（Zero-Day），或合规客户要求提供产品内部所有组件的完整清单时，靠人工猜测容器镜像（Container Image）里打包了什么早已行不通。**Anchore Syft**（`anchore/syft`，采用 Apache-2.0 许可证、以 Go 语言开发、在 GitHub 拥有超过 10,000 颗星）是一套开源的命令行界面（Command-Line Interface，简称 `CLI`）工具与 Go 函数库，专门用于为容器镜像、文件系统与归档包生成**软件物料清单（Software Bill of Materials，简称 `SBOM`）**——一份结构化、机器可读的清单，完整记录操作系统软件包、编程语言依赖、二进制可执行文件与 AI 模型权重等所有组成组件。于 2026 年 12 月 16 日发布的 **Syft `v1.58.0`**，结合了 `stereoscope v0.4.3` 镜像图层解析引擎、全新 `syft cataloger list` 查看接口、`arm64` Linux 内核编目器修复，以及针对 Go、Swift 与 Node.js 软件包检测的多项优化。

<p class="mfig-source-note"><strong>原始资料来源：</strong> <a href="https://github.com/anchore/syft" target="_blank" rel="noopener noreferrer">anchore/syft (GitHub Repository)</a> · <a href="https://github.com/anchore/syft/releases/tag/v1.58.0" target="_blank" rel="noopener noreferrer">Syft v1.58.0 Release Notes</a> · <a href="https://oss.anchore.com/docs/" target="_blank" rel="noopener noreferrer">Anchore OSS Documentation</a> · <a href="https://oss.anchore.com/docs/guides/sbom/getting-started/" target="_blank" rel="noopener noreferrer">Syft Getting Started Guide</a> · <a href="https://oss.anchore.com/docs/guides/sbom/scan-targets/" target="_blank" rel="noopener noreferrer">Syft Scan Targets</a> · <a href="https://oss.anchore.com/docs/guides/sbom/formats/" target="_blank" rel="noopener noreferrer">Syft Output Formats</a> · <a href="https://oss.anchore.com/docs/guides/sbom/conversion/" target="_blank" rel="noopener noreferrer">Syft Format Conversion</a> · <a href="https://oss.anchore.com/docs/capabilities/all-packages/" target="_blank" rel="noopener noreferrer">Syft Supported Packages</a> · <a href="https://oss.anchore.com/docs/reference/syft/cli/" target="_blank" rel="noopener noreferrer">Syft CLI Reference</a> · <a href="https://anchore.com/opensource/" target="_blank" rel="noopener noreferrer">Anchore Open Source</a></p>

Syft 的核心哲学在于将“**产物内含什么组件**”与“**当前有哪些已知漏洞**”彻底解耦，而不是将清单探索绑定在每日变动的漏洞数据库上。这种解耦设计让 SBOM 生成过程极为快速、具备确定性（Deterministic），且完全支持离线执行；而下游工具如 **Grype**（Anchore 推出的开源漏洞扫描器）则可在未来任何时间点，直接针对已保存的 SBOM 进行**常见漏洞与披露（Common Vulnerabilities and Exposures，简称 `CVE`）**比对。

<figure class="mfig-frame"><img src="/images/anchore-syft-sbom/official-gen-sbom.avif" alt="Anchore 官方视觉图，说明从容器镜像、文件系统与归档包生成标准化 CycloneDX 与 SPDX 格式 SBOM 的流程" width="1368" height="768" loading="eager" /><figcaption>FIG 01 // 从容器镜像与构建产物生成标准化、机器可读的软件物料清单（SBOM）。来源：Anchore Open Source 官方文档。</figcaption></figure>

---

## 1. 为什么需要 Syft：解耦式盘点与法规合规

随着软件供应链安全规范日益严格——包括**美国第 14028 号行政命令（Executive Order 14028，简称 `EO 14028`）**以及**美国国家电信和信息管理局（National Telecommunications and Information Administration，简称 `NTIA`）**所定义的 SBOM 最低组成要素——软件发行商必须在交付产品时附上可验证的组件清单。

然而在实践中，工程团队常面临两大痛点：

1. **多层容器镜像的不透明性：** 一个生产环境容器镜像通常由基础操作系统（如 `FROM alpine` 或 `debian`）、语言运行时、编译后二进制文件与构建缓存堆叠在数十个**开放容器倡议（Open Container Initiative，简称 `OCI`）**图层中。如果只检查最终运行中的容器，往往会遗漏历史图层或构建阶段残留的文件。
2. **漏洞扫描结果迅速过期：** 如果持续集成（Continuous Integration，简称 `CI`）流水线只在构建当下执行一次漏洞扫描并丢弃底层组件清单，半年后当新 CVE 爆发时，团队便无法在不重新拉取（Pull）与重扫所有历史镜像的情况下回答“*我们是否受影响？*”。

Syft 通过产出可移植、标准化的 SBOM 解决这两个问题，精确记录以下信息：

- **软件包统一资源定位符（Package URL，简称 `PURL`）**：一种跨生态的标准化 URI 识别格式（例如 `pkg:golang/github.com/gin-gonic/gin@v1.10.0`），确保软件包名称与版本毫无歧义。
- **通用平台枚举（Common Platform Enumeration，简称 `CPE`）**：美国国家漏洞数据库（National Vulnerability Database，简称 `NVD`）用来将软件包对应至已知 CVE 的结构化命名格式（`cpe:2.3:a:...`）。
- **文件哈希、许可证与依赖关系**：包含 `SHA-256` 密码学哈希值、**系统软件包数据交换标准（System Package Data Exchange，简称 `SPDX`）**许可证表达式，以及链接清单文件与传递依赖（Transitive Dependencies）的有向关系图。

---

## 2. Syft 内部流水线全解析：来源、Stereoscope、Cataloger 与编码器

理解 Syft 如何处理输入产物，就能明白它为何能兼顾极高扫描速度与高召回率，也能掌握 `--scope`、`--enrich` 与 `--platform` 等参数如何影响最终输出。

<figure class="mfig-frame"><img src="/images/anchore-syft-sbom/fig01-syft-pipeline-architecture.svg" alt="Syft 内部流水线架构图，展示扫描来源进入 Stereoscope 与 FileResolver、并行 OS 与语言 Cataloger、关系合成以及 CycloneDX/SPDX/Syft-JSON 编码器" width="960" height="520" loading="lazy" /><figcaption>FIG 02 // Syft 四阶段核心流水线：来源获取（Sources）、Stereoscope 与 FileResolver 文件系统抽象层、并行 Catalogers、关系合成与多格式编码器（Encoders）。</figcaption></figure>

### 第一阶段：扫描目标与来源协议（Scan Targets & Sources）

Syft 通过明确的 URI 前缀协议指定扫描来源，让工程师能精准控制目标是本地容器引擎、远程仓库还是磁盘归档包：

| 协议前缀 | 目标类型 | 常见实战场景 |
|---|---|---|
| `docker:` / `podman:` / `containerd:` | 本地容器守护进程（Daemon Socket） | 在 `push` 前扫描本地刚构建完成的镜像 |
| `containers-storage:` | Podman / Buildah 本地存储区 | CI Runner 中的无根（Rootless）容器构建 |
| `registry:` | 远程 OCI / Docker 镜像仓库 | 不拉取至本地 Daemon 直接审计生产镜像 |
| `docker-archive:` / `oci-archive:` | 归档压缩包（`.tar`） | 气隙（Air-gapped）离线环境与 `docker save` 产物 |
| `oci-dir:` | 解压后的 OCI 镜像目录结构 | 检查 `skopeo` 或 BuildKit 输出的 OCI 目录 |
| `singularity:` | **Singularity 镜像格式（`SIF`）** | 高性能计算（`HPC`）集群工作负载 |
| `oci-model-registry:` | 以 OCI 封装的 AI/ML 模型产物 | 连同容器镜像一并盘点模型权重 |
| `dir:` / `file:` | 本地文件夹或单一二进制文件/归档包 | 源码仓库、rootfs 目录、`.whl`/`.jar`/`.deb` |

针对多架构（Multi-arch）远程镜像，请务必加上 `--platform`（例如 `--platform linux/arm64`），强制指定解析特定架构的 Manifest 摘要，避免默认采用执行机器的 CPU 架构。

### 第二阶段：`stereoscope` 与 `FileResolver`

当扫描目标为容器镜像时，Syft 将图层解压与文件系统重建委派给 **`stereoscope`**（在 Syft `v1.58.0` 中为 `v0.4.3`）——这是 Anchore 专为解析 OCI 与 Docker 镜像 Tarball 打造的 Go 函数库。`stereoscope` 会在内存与临时索引中建立虚拟文件系统树，完全不需要启动容器或挂载内核文件系统，因此绝不会执行任何不可信的 Entrypoint。

在遍历文件系统时，`FileResolver` 会主动跳过 `/proc`、`/sys`（`sysfs`）与 `/dev`（`devfs`）等虚拟内核挂载点。这项设计能避免在扫描运行中的主机根目录（`syft scan dir:/`）时发生无限递归、权限错误或无谓的 I/O 损耗。

### 第三阶段：并行编目器（Parallel Catalogers）

**Cataloger（编目器）** 是负责识别特定生态软件包元数据或二进制标头的专属解析器。Syft 会针对 `FileResolver` 建立的索引并行执行所有启用的 Cataloger：

- **操作系统软件包数据库：** **Alpine 软件包管理器（`APK`）**（`/lib/apk/db/installed`）、**Debian 软件包管理系统（`DPKG`）**（`/var/lib/dpkg/status`）、**RPM 软件包管理器（`RPM`）**（支持 SQLite、BerkeleyDB 与 NDB 数据库）、**Arch Linux 软件包管理器（Arch Linux Package Manager，简称 `ALPM`）**、**Gentoo（`Portage`）**、**Nix**、**Snap**、**Homebrew**，以及 **Linux Kernel** 内核镜像与模块。
- **编程语言与构建生态：**
  - **Go：** `go.mod`、`go.sum`，以及编译后 Go 二进制文件内嵌的构建信息（`runtime/debug.BuildInfo`）。
  - **JavaScript / TypeScript：** `package-lock.json`、`yarn.lock`、`pnpm-lock.yaml`、**Bun**（`bun.lock` / `bun.lockb`）与 **Deno**。
  - **Python：** `uv.lock`、**Poetry**（`poetry.lock`）、**PDM**（`pdm.lock`）、`Pipfile.lock`、`requirements.txt`、`.dist-info` 与 `.egg-info`。
  - **Rust：** `Cargo.lock` 以及通过 **`cargo-auditable`** 内嵌于编译后二进制文件中的依赖元数据。
  - **JVM、.NET、PHP、Ruby 与其他生态：** Java/GraalVM（`.jar`、`.war`、`.ear`、`pom.xml`、Gradle）、`.NET`（`*.deps.json`、`packages.lock.json`）、PHP（`composer.lock`）、Ruby（`Gemfile.lock`、`.gemspec`）、C/C++（Conan）、Dart（`pubspec.lock`）、Elixir（`mix.lock`）、Erlang、Haskell（`stack.yaml.lock`）、Swift（`Package.resolved`）、R（`DESCRIPTION`）、Conda、Terraform（`.terraform.lock.hcl`）以及 GitHub Actions 工作流。
  - **AI / ML 模型产物：** **`GGUF`** 量化模型文件与 **`safetensors`** 模型权重标头。
- **二进制分类器（Binary Classifiers）：** 深度解析 Linux 的**可执行与可链接格式（Executable and Linkable Format，简称 `ELF`）**、Windows 的**可移植可执行文件（Portable Executable，简称 `PE`）**，以及 macOS 的 **Mach 对象文件（`Mach-O`）**，即使源码与锁定文件已被移除，仍能识别内嵌的运行时、共享函数库与静态链接组件。

### 第四阶段：关系合成与多格式编码器（Relationships & Encoders）

盘点完成后，Syft 会建立产物之间的有向**关系（Relationships）**：
- `contains`：镜像图层或归档包包含某个软件包。
- `dependency-of`：软件包 A 声明依赖于软件包 B。
- `described-by`：软件包是由特定的锁定文件或清单文件所描述。
- `evident-by`：软件包的存在由磁盘上的特定文件提供佐证。
- `ownership-by-file-overlap`：当文件路径重叠时，将语言软件包关联至操作系统管理的文件。

最后，**编码器（Encoders）** 通过多个 `-o` 参数在单次扫描中同时输出多种标准格式：
- **原生与人类可读格式：** `syft-json`（无损保留所有细节的标准模型）、`syft-table`、`syft-text`、`purls`（每行一个 PURL）、`github-json`（兼容 GitHub Dependency Submission API）与 `template`（自定义 Go 模板）。
- **CycloneDX：** `cyclonedx-json`（支持 `1.2`–`1.7`）与 `cyclonedx-xml`（支持 `1.0`–`1.7`），完整支持组件层级与**漏洞可利用性交换（Vulnerability Exploitability eXchange，简称 `VEX`）**关联。
- **SPDX（System Package Data Exchange）：** `spdx-json`（支持 `2.2`–`3.0`）与 `spdx-tag-value`（支持 `2.1`–`2.3`），广泛应用于企业开源许可证合规审计。

---

## 3. Syft `v1.58.0` 重点更新（2026 年 12 月 16 日发布）

Syft `v1.58.0` 带来了开发者调试体验的升级与多项关键平台精准度修复：

1. **全新 `syft cataloger list` 接口（PR #5046）：** 过去工程师想确认某个软件包为何没有被扫描到，往往得翻找 Go 源码；现在只要执行 `syft cataloger list`，即可直接在 CLI 列出所有已注册的 Cataloger、支持能力与默认启用规则。
2. **镜像解析引擎升级（`stereoscope v0.4.3`）：** 提升现代 OCI 镜像布局的图层处理与归档包解析稳定度。
3. **`arm64` Linux 内核编目器修复（PR #5145）：** 修正 `linux/arm64` 镜像上 Linux Kernel 版本与模块检测不准确的问题，对 AWS Graviton 与 Apple Silicon CI Runner 至关重要。
4. **`go-module-file-cataloger` 排除规则修复（PR #5638）：** 修正排除模式（Exclusion Pattern）的处理逻辑，确保 `--exclude` 参数能稳定过滤掉特定路径下的 Go 模块文件。
5. **Swift `Package.resolved` 标识规范化修复（PR #5617）：** 修正 Swift 依赖软件包的名称规范化逻辑，提升 iOS/macOS 构建产物的 PURL 准确度。
6. **Node.js macOS 共享函数库检测强化（PR #5584）：** 改善 macOS 环境下 Node.js 原生扩展模块与共享函数库的识别能力。

---

## 4. 图层扫描范围深度解析：`--scope squashed` vs. `all-layers` vs. `deep-squashed`

在容器 SBOM 流水线中，选错 `--scope` 是最常见的配置失误。

<figure class="mfig-frame"><img src="/images/anchore-syft-sbom/fig02-squashed-vs-all-layers.svg" alt="Syft 扫描范围比较图：squashed 仅查看最终合并文件系统，而 all-layers 保留包含已删除文件在内的历史图层" width="960" height="480" loading="lazy" /><figcaption>FIG 03 // 容器图层在不同 Syft 扫描范围下的可见度：<code>squashed</code> 仅盘点最终合并后的文件系统，而 <code>all-layers</code> 会保留中间图层曾出现但后续被删除的软件包。</figcaption></figure>

- **`--scope squashed`（默认值）：** 合并所有 OCI 图层（并应用标记删除的 Whiteout 文件），仅盘点**最终容器文件系统**中实际存在的组件。这最适合用于运行时风险评估——例如 `curl` 在 Layer 2 安装、又在 Layer 3 被 `apk del curl` 移除，那么 `squashed` 会正确地将其排除。
- **`--scope all-layers`：** 独立扫描每一个图层，**包含后续已被删除的文件**。这适用于取证审计、许可证合规检查（确认某个 GPL 许可软件包是否曾进入构建历史），或抓出未采用多阶段构建（Multi-stage Build）而残留在历史图层中的工具与机密文件。
- **`--scope deep-squashed`：** 在 `squashed` 最终文件系统视图的基础上，进一步深入展开镜像内部的嵌套归档包。

---

## 5. 必备 CLI 工作流与生产级命令示例

以下为日常工程与 **CI/CD（持续集成／持续交付）**流水线中最常使用的 Syft `v1.58.0` 命令组合：

```sh
# 1. 扫描多架构容器镜像，并在单次执行中同时输出多种 SBOM 格式
syft scan registry:ghcr.io/example/api:v2.4.0 \
  --platform linux/amd64 \
  -o syft-json=api.syft.json \
  -o cyclonedx-json=api.cdx.json \
  -o spdx-json=api.spdx.json

# 2. 启用在线元数据丰富化（许可证、上游哈希）并扫描所有历史图层
syft scan docker:my-app:latest \
  --scope all-layers \
  --enrich all \
  -o cyclonedx-json=my-app-full.cdx.json

# 3. 查看当前注册与启用的所有 Cataloger（v1.58.0 新增）
syft cataloger list

# 4. 将无损的 Syft JSON SBOM 直接转换为 SPDX 2.3，无须重扫镜像
syft convert api.syft.json -o spdx-json@2.3=api.spdx23.json

# 5. 产出经 Cosign 签名的 in-toto DSSE 证明（Attestation）
syft attest --output cyclonedx-json registry:ghcr.io/example/api:v2.4.0

# 6. 登录私有镜像仓库并查看当前生效的配置值
syft login ghcr.io -u "$REGISTRY_USER" --password-stdin <<< "$REGISTRY_TOKEN"
syft config

# 7. 使用 --exclude 与 -o <format>=<file> 语法扫描本地项目目录
# 保存为 SPDX JSON（广泛采用的 SBOM 标准）
syft dir:. --exclude ./frontend/node_modules --exclude ./backend/.venv -o spdx-json=sbom.spdx.json

# 保存为 CycloneDX JSON（安全平台广泛支持的格式）
syft dir:. -o cyclonedx-json=sbom.cdx.json

# 单次扫描多路输出：在终端打印表格的同时，将 SPDX JSON 写入磁盘
syft dir:. -o table -o spdx-json=sbom.spdx.json
```

### 本地目录扫描、`--exclude` 与多路输出（`-o <format>=<file>`）

使用 `dir:.` 扫描本地源码仓库时，通过 `-o <format>=<file>` 语法即可直接将结果写入指定文件，且能在单次扫描中串联多个 `-o` 参数（例如 `-o table -o spdx-json=sbom.spdx.json` 会在终端显示人类可读表格的同时，同步将机器可读的 SPDX 文件写入磁盘）。搭配 `--exclude ./frontend/node_modules --exclude ./backend/.venv` 可跳过庞大的依赖目录，让 Syft 专注于锁定文件与清单文件的盘点。

### 为什么务必保留 `syft-json` 搭配 `syft convert`

建议在 CI 中永远将 **`syft-json`** 作为归档的“单一真实来源（Source of Truth）”。不同于 CycloneDX 或 SPDX 各自有不同的字段模型（版本转换时偶有字段映射损耗），`syft-json` 完整保留了每一个文件路径、图层摘要、Cataloger 名称与原始元数据。几个月后若客户要求提供 `cyclonedx-json@1.6` 或 `spdx-json@2.3`，只需在本地执行 `syft convert` 即可于毫秒内完成转换，完全不必重新拉取原始镜像。

<figure class="mfig-frame"><img src="/images/anchore-syft-sbom/official-anchore-sbom-diagram.avif" alt="Anchore 官方 SBOM 工作流程图，展示产物获取、软件包编目、标准化 SBOM 输出与下游漏洞比对" width="1400" height="788" loading="lazy" /><figcaption>FIG 04 // Anchore 解耦式 SBOM 架构：由 Syft 一次性捕捉持久的组件清单，支持后续持续性的安全与合规分析。来源：Anchore Open Source 官方文档。</figcaption></figure>

---

## 6. 签名证明与解耦式漏洞扫描（`Cosign` + `in-toto` + `Grype`）

未经签名的 JSON 文件极易遭到篡改。为了满足**软件产物供应链等级（Supply-chain Levels for Software Artifacts，简称 `SLSA`）**的来源与完整性要求，Syft 原生集成了 **`in-toto`**（保护软件供应链各阶段的框架）、**简易签名信封（Dead Simple Signing Envelope，简称 `DSSE`）**，以及 **Sigstore `Cosign`**（支持无密钥或密钥式容器签名工具）。

<figure class="mfig-frame"><img src="/images/anchore-syft-sbom/fig03-sbom-attestation-grype-workflow.svg" alt="端到端 CI/CD 工作流程图：Syft 生成 CycloneDX/SPDX SBOM，封装为 Cosign 签名的 in-toto DSSE 证明并推送至 OCI 仓库，由 Grype 离线比对 SBOM 漏洞" width="960" height="500" loading="lazy" /><figcaption>FIG 05 // 生产级 DevSecOps 流水线：<code>syft attest</code> 将 Cosign 签名的 in-toto DSSE SBOM 证明（Attestation）绑定至 OCI 镜像摘要，而 <code>grype sbom:</code> 则将 CVE 比对与镜像扫描完全解耦。</figcaption></figure>

1. **构建与签名证明（Attest）：** `syft attest` 会生成 SBOM，将其封装进 `DSSE` 信封内的 `in-toto` 声明（Statement），通过 `Cosign` 完成签名，并直接附加至 OCI 仓库中对应的镜像摘要。
2. **使用 `Grype` 进行持续性漏洞比对：** 当每天夜间有新 CVE 公布时，安全流水线不需要重新拉取并扫描 800 MB 的容器镜像，只需将已保存的 SBOM 直接喂给 **Grype**：

```sh
# 直接针对已存储的 SBOM 评估漏洞（无须重新拉取容器镜像）
grype sbom:./api.syft.json --fail-on high

# 容器化目录扫描：无须在主机安装二进制可执行文件
docker run --rm -v "${PWD}:/src:ro" anchore/grype:latest dir:/src --exclude ./frontend/node_modules --exclude ./backend/.venv --only-fixed
```

在这套容器化工作流中：
- 将 `${PWD}:/src:ro`（只读挂载）搭配 `dir:/src`，即可直接运行 Anchore 官方容器镜像，完全不必在主机或 CI Runner 上安装任何二进制文件。
- `--exclude ./frontend/node_modules --exclude ./backend/.venv` 可跳过噪声较多或内含大量第三方包的依赖目录，专注于扫描锁定文件与清单文件（`syft` 也支持完全相同路径与通配符语义的 `--exclude`，而 `grype` 在扫描 `dir:/src` 时底层正是内嵌 Syft 进行编目）。
- `--only-fixed` 会将 Grype 的漏洞输出过滤为“上游已提供修复版本”的 CVE，大幅降低 CI/CD 流水线中的告警疲劳。

如果你想在 Windows PowerShell 环境下直接通过 `anchore/syft:latest` 容器生成 SBOM 文件而无需本地安装，可采用以下两种实用的挂载模式：

```powershell
# 方案 A：将 sbom.cdx.json 直接写入项目根目录（PowerShell）
docker run --rm -v "${PWD}:/src" -w /src anchore/syft:latest dir:. --exclude ./frontend/node_modules --exclude ./backend/.venv --exclude ./.mypy_cache -o cyclonedx-json=sbom.cdx.json

# 方案 B：保持代码库只读（:ro），并将结果写入 $env:TEMP（/out）避免误提交
docker run --rm -v "${PWD}:/src:ro" -v "$env:TEMP:/out" -w /src anchore/syft:latest dir:. --exclude ./frontend/node_modules --exclude ./backend/.venv --exclude ./.mypy_cache -o cyclonedx-json=/out/sbom.cdx.json
```

这与前述只读 `anchore/grype` 命令有两项关键差异：
- **可写入挂载（`-v "${PWD}:/src"`）：** 方案 A 移除了 `:ro`，因为 Syft 需要写入权限才能将 `sbom.cdx.json` 输出至工作区。
- **指定工作目录（`-w /src`）：** 将容器的工作目录设为 `/src`，让 `dir:.` 与相对输出路径（`sbom.cdx.json`）能直接映射至项目根目录。
- **隔离临时输出（`-v "$env:TEMP:/out"`）：** 方案 B 让代码库保持只读挂载（`:ro`），避免将生成的 SBOM 意外提交进版本控制，而是将文件写入 `$env:TEMP\sbom.cdx.json`（可用 `explorer $env:TEMP` 打开；在 Linux/macOS 上则将 `$env:TEMP:/out` 替换为 `/tmp:/out`）。

### 更多零足迹瞬态（`docker run --rm` + `:ro`）输出变体

你可以灵活组合只读（`:ro`）挂载、`/out` 暂存目录、标准输出（stdout）重定向与多路 `-o` 参数，在不污染工作目录的前提下完成各类跨平台盘点任务：

```powershell
# 1. 将 SPDX JSON 输出至 $env:TEMP:/out（PowerShell，代码库保持 :ro）
docker run --rm -v "${PWD}:/src:ro" -v "$env:TEMP:/out" -w /src anchore/syft:latest dir:. --exclude ./frontend/node_modules --exclude ./backend/.venv --exclude ./.mypy_cache -o spdx-json=/out/sbom.spdx.json

# 2. 单次扫描多路输出：终端打印表格，同时将 SPDX 与 CycloneDX 写入 /out
docker run --rm -v "${PWD}:/src:ro" -v "$env:TEMP:/out" -w /src anchore/syft:latest dir:. --exclude ./frontend/node_modules --exclude ./backend/.venv --exclude ./.mypy_cache -o table -o spdx-json=/out/sbom.spdx.json -o cyclonedx-json=/out/sbom.cdx.json

# 4. 不挂载 /out，直接通过主机端 stdout 管道重定向（-o cyclonedx-json）
docker run --rm -v "${PWD}:/src:ro" -w /src anchore/syft:latest dir:. --exclude ./frontend/node_modules --exclude ./backend/.venv --exclude ./.mypy_cache -o cyclonedx-json | Out-File -Encoding utf8 "$env:TEMP\sbom.cdx.json"

# 5. 直接扫描远程 OCI 镜像并输出至 /out（完全无需挂载源码）
docker run --rm -v "$env:TEMP:/out" anchore/syft:latest registry:alpine:3.21 -o cyclonedx-json=/out/alpine.cdx.json
```

```bash
# 3. Linux / macOS（bash/zsh）搭配 /tmp:/out（同时输出 Syft JSON 与 PURL 清单）
docker run --rm -v "${PWD}:/src:ro" -v "/tmp:/out" -w /src anchore/syft:latest dir:. --exclude ./frontend/node_modules --exclude ./backend/.venv --exclude ./.mypy_cache -o syft-json=/out/sbom.syft.json -o purls=/out/purls.txt
```

由于 `grype sbom:` 仅需下载轻量级漏洞数据库，并针对已经提取好的 PURL 与 CPE 进行比对，整个产品线的夜间 CVE 重算能在数秒内完成，而非耗费数小时。

---

## 7. 架构比较与基准说明：Syft vs. Trivy vs. `cdxgen` vs. Tern

**基准测试披露（Benchmark Disclosure）：** Anchore 官方并未发布一套常设的量化基准测试（Benchmark Suite），用以在标准化镜像测试集上比较 Syft 与 Trivy、`cdxgen` 或 Tern 的执行速度与召回率。为避免引用未经核实的第三方数据，以下工程比较聚焦于决定扫描速度、内存占用与离线可靠度的**可验证架构差异**：

| 能力 / 维度 | Anchore Syft (`v1.58.0`) | Aqua Trivy | OWASP `cdxgen` | Tern |
|---|---|---|---|---|
| **核心设计哲学** | 专职 SBOM 生成器（`syft` -> `grype sbom:`） | 多合一扫描器（CVE + SBOM + IaC（基础设施即代码）+ 机密） | CycloneDX 原生 BOM 生成器 | 容器图层与 Dockerfile 检查器 |
| **离线 SBOM 生成** | 完全不需下载任何漏洞数据库 | 需搭配 DB 或明确指定 `--scanners` 离线标志 | 锁定文件可离线解析；丰富化为选配 | 本地镜像与 Dockerfile 分析 |
| **内存与缓存占用** | 低；通过 `stereoscope` 流式解析并跳过 `proc`/`sysfs`/`devfs` | 加载漏洞 DB 与 Rego/IaC 缓存时占用较高 | 基于 Node.js 运行时；随深层依赖树解析而增长 | 基于 Python 运行时；大型多层镜像负载较高 |
| **Windows / 大型二进制目录** | 针对大型 Windows PE/DLL 目录树内置证书验证绕过优化 | 通用型 PE 二进制检查 | 偏重编程语言清单文件与构建插件 | 以 Linux 容器为主要核心 |
| **输出格式支持** | `syft-json`、CycloneDX 1.2–1.7、SPDX 2.2–3.0、GitHub JSON、PURLs | CycloneDX、SPDX、Trivy JSON、SARIF | CycloneDX（主力）、有限支持 SPDX | SPDX、JSON、YAML |
| **签名证明（Attestation）** | 内置 `syft attest`（`in-toto` + `DSSE` + `Cosign`） | `trivy image` 搭配 Cosign 集成 | 需通过外部 Cosign / BOM-Link 签名 | 需搭配外部工具 |

### 为什么架构解耦在实践中至关重要

在气隙（Air-gapped）离线环境或无状态的 CI Runner 中，多合一扫描器往往会因为无法下载数百 MB 的漏洞数据库而卡住或失败——即使你当下只是想列出已安装的软件包清单。Syft 严格的职责分离意味着 **SBOM 生成在扫描本地归档包或目录时具备零网络依赖性**。此外，Syft `FileResolver` 的底层优化——包含主动跳过虚拟文件系统（`proc`、`sysfs`、`devfs`），以及在扫描庞大 Windows DLL 目录时跳过耗时的 Authenticode 证书链验证——让扫描延迟在 Linux 容器与 Windows 工作负载上都能维持高度可预测性。

---

## 8. 常见陷阱与最佳实践

1. **忽略多阶段与单阶段镜像的 `--scope` 差异：** 运行期 CVE 情报比对请维持默认 `squashed`；当审计人员要求完整构建图层溯源时，再切换为 `all-layers`。
2. **扫描后随手丢弃 `syft-json`：** 务必将 `syft-json` 与 `cyclonedx-json` 或 `spdx-json` 一并归档，未来才能随时通过 `syft convert` 无损转换格式而无须重扫镜像。
3. **在 Apple Silicon（`arm64`）笔记本上忘记指定 `--platform`：** 在 M 系列 Mac 上扫描多架构 `registry:` 镜像时，默认会解析 `linux/arm64`，可能与 `linux/amd64` 生产集群不符。在 CI 中请务必明确固定 `--platform`。
4. **误以为 SBOM 能取代 VEX：** Syft 告诉你“*系统里有什么组件*”。请将 CycloneDX SBOM 搭配 **CycloneDX VEX** 或 Grype 的 VEX/忽略规则，才能有效过滤不可利用的误报警报。

<p class="mfig-source-note"><strong>权威参考链接汇总：</strong> <a href="https://github.com/anchore/syft" target="_blank" rel="noopener noreferrer">anchore/syft (GitHub)</a> · <a href="https://github.com/anchore/syft/releases/tag/v1.58.0" target="_blank" rel="noopener noreferrer">Syft v1.58.0 Release</a> · <a href="https://oss.anchore.com/docs/" target="_blank" rel="noopener noreferrer">Anchore OSS Docs</a> · <a href="https://oss.anchore.com/docs/guides/sbom/getting-started/" target="_blank" rel="noopener noreferrer">Getting Started</a> · <a href="https://oss.anchore.com/docs/guides/sbom/scan-targets/" target="_blank" rel="noopener noreferrer">Scan Targets</a> · <a href="https://oss.anchore.com/docs/guides/sbom/formats/" target="_blank" rel="noopener noreferrer">Output Formats</a> · <a href="https://oss.anchore.com/docs/guides/sbom/conversion/" target="_blank" rel="noopener noreferrer">Format Conversion</a> · <a href="https://oss.anchore.com/docs/capabilities/all-packages/" target="_blank" rel="noopener noreferrer">Supported Packages</a> · <a href="https://oss.anchore.com/docs/reference/syft/cli/" target="_blank" rel="noopener noreferrer">CLI Reference</a> · <a href="https://anchore.com/opensource/" target="_blank" rel="noopener noreferrer">Anchore Open Source</a></p>
