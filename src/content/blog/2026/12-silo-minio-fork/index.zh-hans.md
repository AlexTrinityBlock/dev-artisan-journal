---
title: "PGSTY Silo（AGPLv3）深度解析：现有 MinIO 数据目录零迁移接管的延续性方案"
description: "深入剖析 Pigsty 维护的 MinIO 分支 Silo（RELEASE.2026-11-12T00-00-00Z，AGPLv3）：直接挂载既有 xl.meta 与 .minio.sys 目录启动、完整保留 MINIO_* 运行时与 IAM 兼容性、恢复 silo-console v2.7.2 与 mcli、Pigsty pgBackRest 集成与 AGPLv3 边界。"
pubDate: 2026-12-03T00:53:01+01:00
category: "Engineering"
tags: ["Silo", "MinIO Fork", "S3", "Object Storage", "AGPLv3", "Pigsty", "Go"]
keywords: ["PGSTY Silo", "MinIO 分支 AGPLv3", "S3 兼容对象存储", "xl.meta 零迁移接管", "Pigsty pgBackRest 集成", "2026 自建 S3 方案", "分布式存储架构", "数据库与存储工程师", "运维架构设计", "开源基础设施"]
featured: false
author: "Alex.Hsiao"
readTime: "9 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "PGSTY Silo AGPLv3 封面图：结合 Silo 官方标志与 xl.meta / .minio.sys 零迁移接管架构"
---

<div class="s3-brand-head"><span class="s3-brand-logo-wrap"><img class="s3-brand-logo" src="/images/silo-minio-fork/silo-logo.svg" alt="Silo 官方标志" width="1500" height="570" loading="lazy" /></span><span class="s3-brand-meta">AGPLV3 · 最少 1 节点 · XL.META 零迁移</span></div>

当上游 MinIO 停止社区版预编译二进制分发、将开源 Web 控制台裁减为功能残缺的精简版并最终归档社区仓库后，正在生产环境运行 MinIO 的团队面临的往往不是“重新选一个 S3 软件”这么简单——真正令人头疼的是**既有磁盘上数十 TB 甚至上百 TB 对象的迁移窗口、带宽成本与校验风险**。

由 [Pigsty](https://pigsty.io/docs/minio/) 团队维护的 **PGSTY Silo**（`pgsty/silo`）正是为此而生的延续性方案。它是一条保持活跃维护的开源 MinIO 分支发行线，遵循一条极其明确的工程契约：**更换产品名称与商标载体，但完整保留你的数据格式、S3 协议与运维接口**。在最新的 `RELEASE.2026-11-12T00-00-00Z` 版本中，Silo 不仅持续修复关键安全漏洞，还完整恢复了 `silo-console v2.7.2` Web 控制台与 `mcli` 客户端。

<p class="mfig-source-note">
  <strong>官方一手来源与站内延伸阅读：</strong>
  <a href="https://github.com/pgsty/silo" target="_blank" rel="noopener noreferrer">pgsty/silo (GitHub)</a> ·
  <a href="https://silo.pgsty.com/" target="_blank" rel="noopener noreferrer">Silo 官方网站</a> ·
  <a href="https://github.com/pgsty/silo/releases/tag/RELEASE.2026-11-12T00-00-00Z" target="_blank" rel="noopener noreferrer">SILO 20261112 Release Notes</a> ·
  <a href="https://silo.pgsty.com/compatibility/migration/" target="_blank" rel="noopener noreferrer">MinIO 到 Silo 迁移指南</a> ·
  <a href="https://silo.pgsty.com/about/manifesto/" target="_blank" rel="noopener noreferrer">PGSTY SILO Manifesto</a> ·
  <a href="https://pigsty.io/docs/minio/" target="_blank" rel="noopener noreferrer">Pigsty MINIO 模块文档</a> ·
  <a href="/zh-hans/blog/2026/12-self-hosted-s3-storage-2026/">站内全景对比：2026 六大自建 S3 方案</a>
</p>

<div class="mfig-lead">
  <div class="mfig-lead-head">
    <span class="mfig-lead-kicker">30-SECOND BRIEF · PGSTY SILO (AGPLV3)</span>
    <h3 class="mfig-lead-title">30 秒看懂 Silo 的核心价值与工程边界</h3>
    <p class="mfig-lead-sub">Silo 并非从零重写的新存储引擎，而是面向现有 MinIO 集群的“无痛延续线”：原盘挂载、接口零改造、CVE 持续修补。</p>
  </div>
  <div class="mfig-lead-grid">
    <div class="mfig-card">
      <div class="mfig-icon"><span class="mfig-tag">ZERO MIGRATION</span></div>
      <h4>原盘接管 xl.meta</h4>
      <p>直接挂载兼容基线的 MinIO 数据卷与 <code>.minio.sys</code> 元数据目录启动，无需 <code>mc mirror</code> 或 <code>rclone</code> 全量倒库。</p>
    </div>
    <div class="mfig-card">
      <div class="mfig-icon"><span class="mfig-tag">DROP-IN COMPAT</span></div>
      <h4>配置与指标全兼容</h4>
      <p>完整保留 <code>MINIO_*</code> 环境变量、<code>9000/9001</code> 端口、<code>/minio/*</code> 路由、<code>minio_*</code> Prometheus 指标与 <code>arn:minio:*</code> 策略命名空间。</p>
    </div>
    <div class="mfig-card">
      <div class="mfig-icon"><span class="mfig-tag">CONSOLE &amp; CVE</span></div>
      <h4>恢复控制台与安全修复</h4>
      <p><code>RELEASE.2026-11-12T00-00-00Z</code> 基于 Go <code>1.27.4</code>，内嵌完整 <code>silo-console v2.7.2</code> 与 <code>mcli 20261112</code>，并公开跟踪修复 <code>SN-2026-*</code> 漏洞。</p>
    </div>
    <div class="mfig-card">
      <div class="mfig-icon"><span class="mfig-tag">AGPLV3 &amp; DCO</span></div>
      <h4>开源契约与协议边界</h4>
      <p>沿用 <code>AGPLv3</code> 且坚持 DCO 签署、不设 CLA；Pigsty 将其作为生产级 PostgreSQL <code>pgBackRest</code> 备份仓库长期狗粮验证。</p>
    </div>
  </div>
  <p class="mfig-lead-note"><b>上线前必读：</b>虽然数据卷可以原地复用，但切忌跳过备份直接替换二进制；同时必须在切换前确认旧集群采用的是 <code>xl</code> / <code>xl-single</code> 纠删码布局，而非已移除的遗留 <code>fs</code> 模式。</p>
</div>

---

## 1. 为什么需要 Silo：从上游归档到“数据零迁移”的延续性工程

2026 年 8 月 6 日，Pigsty 正式将原有的 `pgsty/minio` 仓库更名为 `pgsty/silo`（默认分支从 `master` 切换为 `main`，最后一个保留 MinIO 品牌标识的发行版为 `RELEASE.2026-08-04T00-00-00Z`）。

在《[PGSTY SILO Manifesto](https://silo.pgsty.com/about/manifesto/)》（11 条公开承诺）中，项目组明确划定了自身的定位与边界：

1. **项目存在的唯一理由与退出条款：** 当上游缩减社区版 Web Console、停止预编译二进制并归档仓库后，Silo 负责让现有的 MinIO 兼容部署继续安全运行。如果未来上游重新恢复完整的社区版维护，Silo 愿意收缩范围并回馈补丁。
2. **绝不触碰的“Never List”：** 该清单采用只增不减（append-only）原则——永远不会将已有功能移入付费墙、永远不在下载前设置注册或登录门槛、**彻底移除（而非仅仅禁用）上游遥测与 SUBNET / call-home 上报路径**、不要求签署 CLA、不更改开源协议。
3. **自身生产即狗粮（Dogfooding）：** Pigsty 自身在生产环境中直接运行 Silo 作为 PostgreSQL 数据库的 `pgBackRest` 备份仓库，这意味着其发布的容器镜像与 RPM/DEB 软件包首先服务于自身的生产稳定性需求。

<figure class="mfig-fig">
  <figcaption>
    <div class="mfig-fig-title">Figure 1 · 恢复完整的 Silo Console 监控指标面板</div>
    <p class="mfig-fig-sub">相比上游社区版被裁减的控制台，Silo 内嵌了完整可用的 Web Console（<code>v2.7.2</code>），支持存储桶用量、节点健康度与实时 S3 流量指标可视化。</p>
  </figcaption>
  <img src="/images/silo-minio-fork/console-metrics.avif" alt="Silo Console 监控指标界面截图" width="1200" height="784" loading="lazy" />
  <div class="mfig-fig-src">Source: PGSTY Silo Official Console (silo.pgsty.com)</div>
</figure>

---

## 2. 核心机制：`xl.meta` 与 `.minio.sys` 原地挂载如何做到零迁移

对于大多数从 MinIO 迁移至其他 S3 系统（如 RustFS、SeaweedFS 或 Garage）的团队而言，最大的风险来自于**跨引擎对象拷贝**：不仅需要额外准备一套同等容量的存储池，还要面对数小时乃至数天的 `rclone` / `mc mirror` 同步窗口，以及多版本对象、Bucket Policy 和加密元数据的对齐难题。

Silo 采取了完全不同的路线——**复用底层磁盘格式，仅替换控制面与二进制载体**。

### 2.1 兼容性契约：什么不变，什么改变？

根据官方[迁移指南](https://silo.pgsty.com/compatibility/migration/)与兼容性审计，从兼容基线的 MinIO 切换到 Silo 时，系统行为的边界非常清晰：

| 维度 | 保持不变（原地复用） | 发生变化（需要关注） |
| :--- | :--- | :--- |
| **磁盘与元数据格式** | 对象分布布局、纠删码格式、`xl.meta` 与 `.minio.sys` 元数据目录完全不变 | 若部署使用了遗留 `fs` 或 `gateway` 模式则不被支持 |
| **存储与安全状态** | 既有 Bucket、对象多版本、用户、Access Key、IAM 策略、生命周期规则、加密配置全部保留 | 针对安全漏洞收紧了部分授权校验与策略 JSON 严格解析（`O02`、`O07`） |
| **网络与运行时配置** | `9000`（S3 API）与 `9001`（Console）端口、挂载路径、`MINIO_*` 环境变量与 CLI 参数完全保留 | 容器镜像改为 `docker.io/pgsty/silo`；包名/服务名/可执行文件改为 `silo` |
| **监控与策略命名空间** | `/minio/*` HTTP 路由、`x-minio-*` 响应头、`minio_*` Prometheus 指标、`arn:minio:*` 与 `minio:s3` 保留原拼写 | 启动横幅、Console UI、日志与文档链接标识为 Silo；本地默认配置目录新装为 `~/.silo`（但既有 `~/.minio/certs` 仍生效） |
| **升级与上游服务** | 常规 S3 API、SigV4 签名、各类 SDK 与预签名 URL 无缝兼容 | 禁用 `mc admin update` 自更新，移除 call-home 与 SUBNET；统一通过容器或包管理器升级 |

### 2.2 迁移前必须核验的致命细节：`xl` / `xl-single` 与遗留 `fs` 模式

在单节点部署中，早期 MinIO 曾使用过名为 `fs` 的普通文件系统模式，而现代 MinIO（以及 Silo）使用单盘纠删码模式 `xl-single`。**两者的启动命令都长成 `server /data`，从启动参数上完全看不出区别**。

Silo 的纠删码加载器仅接受 `xl` 与 `xl-single`，会直接拒绝遗留的 `fs` 后端。因此，在动手切换二进制之前，务必先以**只读方式**检查数据目录下的元数据文件（切勿手动修改它）：

```bash
cat /data/.minio.sys/format.json
```

在社区用户 `@yupoet` 记录于 `SILO #228` 的真实单节点迁移案例中（2026-09-26）：一台通过 Docker Compose 运行 `MinIO RELEASE.2025-10-15T17-29-55Z` 的单盘节点（约 5,900 个对象、约 34,000 个底层分片），在确认底层为 `xl-single` 后直接切换挂载至 `SILO RELEASE.2026-09-16T00-00-00Z`，现有数据卷零报错挂载成功，分片上传、读取、列举与删除全部通过验证。

> **运维铁律：** 尽管数据盘原地复用，Silo 进程启动、后台任务与后续写入仍会更新 `.minio.sys` 中的持久化状态（例如 IAM 吊销记录或存储桶配置）。因此，**切换二进制之前务必先做一次离线一致性备份**，并在发布说明中核对当前版本对应的可回滚基线。

---

## 3. 恢复完整工具链：`silo-console v2.7.2`、`mcli` 与 `20261112` 安全加固

2026 年 11 月 12 日发布的 **`RELEASE.2026-11-12T00-00-00Z`**（包版本号 `20261112000000.0.0`，源码提交 `44e848fedf8c`）基于 **Go `1.27.4`** 构建，随附了完整的全套组件：

- **Web 控制台：** 内嵌 **`silo-console v2.7.2`**（独立仓库 `pgsty/silo-console`），恢复了完整的对象浏览、权限管理、策略编辑与监控图表功能。
- **命令行工具：** 内置 **`mcli 20261112`**（独立仓库 `pgsty/mc`），容器镜像内可直接调用 `mcli` 管理别名、Bucket 与集群状态。
- **打包与编排：** 配套 `silo-pkg v3.16.1`（RPM/DEB 原生软件包）与 Helm Chart `7.0.5`。
- **供应链可验证性：** 每个发行版均附带 SHA-256 校验和、SPDX SBOM 物料清单、Sigstore 签名清单以及 GitHub Build Provenance 构建溯源证明。

<figure class="mfig-fig">
  <figcaption>
    <div class="mfig-fig-title">Figure 2 · Silo Console 登录界面（默认端口 :9001）</div>
    <p class="mfig-fig-sub">Silo 保留了原有的管理员凭证与 IAM 体系，原 MinIO 管理员账号与服务账号可直接登录管理控制台。</p>
  </figcaption>
  <img src="/images/silo-minio-fork/console-login.avif" alt="Silo Console 登录页面截图" width="1200" height="854" loading="lazy" />
  <div class="mfig-fig-src">Source: PGSTY Silo Official Console (silo.pgsty.com)</div>
</figure>

### 3.1 `RELEASE.2026-11-12T00-00-00Z` 重点安全修复

在安全维护上，Silo 遵循“每个修复均附带公开安全通告（Advisory）与兼容性影响说明”的规范。`20261112` 版本集中修复了多项高危与严重级漏洞：

- **`SN-2026-020`（严重 / Critical）：** 在 S3 `DeleteObjects` 批量删除接口中，全面拦截单池与多池部署下的点段（dot-segment）、反斜杠、控制字符与非规范路径键；将所有显式指定 `VersionId` 的删除以及可能覆盖已锁定 `null` 版本的未指定删除统一路由至单对象校验逻辑；并在已暂停或前缀排除的复制目标上强制执行 Object Lock 边界检查。
- **`SN-2026-021` &amp; `SN-2026-025`（高危 / High）：** 修复 `UpdateServiceAccount` 在省略 `newPolicy` 时意外丢失既有服务账号内联会话策略的问题（仅在显式传入空文档 `{}` 或 `{"Statement":[]}` 时重置继承）；在跨站点复制中同步存储的服务账号策略模式而非渲染后的父策略；在 `ImportIAM` 导入期间保留已禁用的服务账号与用户组状态，并将无版本号的内联策略规范化为 `"2012-10-17"`。
- **其他正确性修复：** 同步覆盖了 Active-Active 标签代理鉴权、流式尾部签名重放窗口（streaming trailer replay windows）、`GetObjectAttributes` 与 ZIP 归档标签鉴权、压缩加密对象的 Range 读取、生命周期旧头修订匹配以及多轮存储池下线（multi-pass pool decommissioning）。

### 3.2 快速启动与 `mcli` 验证命令

无论是全新拉起单节点实例，还是将现有数据目录挂载到 Silo 容器，都可以沿用熟悉的 `MINIO_ROOT_USER` 与 `MINIO_ROOT_PASSWORD` 环境变量：

```bash
docker run -d --name silo -p 9000:9000 -p 9001:9001 \
  -e MINIO_ROOT_USER=minioadmin \
  -e MINIO_ROOT_PASSWORD=change-me-long-password \
  -v "$(pwd)/data:/data" \
  docker.io/pgsty/silo:RELEASE.2026-11-12T00-00-00Z server /data --console-address ":9001"
```

容器启动后，即可通过内置的 `mcli` 验证 S3 API（`:9000`）与控制台（`:9001`）：

```bash
docker exec silo mcli alias set local http://127.0.0.1:9000 minioadmin change-me-long-password
docker exec silo mcli mb local/demo && docker exec silo mcli ls local
```

---

## 4. Pigsty 与 PostgreSQL `pgBackRest` 生产集成实践

Silo 并非停留在“编译打包”层面的社区镜像，它同时是 [Pigsty](https://pigsty.io/docs/minio/)（PostgreSQL 开源发行版）核心可选组件 `MINIO` 模块的唯一默认底层实现。

为了保持既有清单文件（Inventory）与运维入口的向后兼容，Pigsty 依然保留了 `MINIO` 模块名称、`minio_*` 参数前缀以及 Prometheus 监控任务名，但在底层角色校验中，`minio_type` 目前**仅接受 `silo`**（旧值 `minio` 与 `rustfs` 会在身份校验阶段直接报错拦截）。

在 Pigsty 中部署一套单节点 Silo 作为 PostgreSQL `pgBackRest` 备份仓库的典型配置如下：

```yaml
minio:
  hosts:
    10.10.10.10: { minio_seq: 1 }
  vars:
    minio_cluster: minio
    minio_type: silo
```

执行 `./minio.yml -l minio` 后（在用作 `pgBackRest` 仓库时需先于 `PGSQL` 模块部署），即可获得由 `NODE` / CA 体系自动签发 TLS 证书的完整 S3 节点：

- **S3 API 入口：** `https://sss.pigsty:9000`
- **Web 管理控制台：** `https://<node-ip>:9001`
- **命令行预配置别名：** 在管理节点与集群成员上已自动写入别名，可直接执行 `mcli ls sss/` 检查备份仓库。

---

## 5. `AGPLv3` 协议边界与选型决策建议

在技术选型评审中，**`AGPLv3` 协议传染性**几乎是所有企业架构师评估 Silo 时唯一会反复确认的问题。

对此，Silo 在 Manifesto 第 3 条中给出了非常坦诚且具有法律工程意义的说明：

1. **协议不可更改的结构性保障：** Silo 采用 `AGPLv3` 协议，并且**只接受 DCO（Developer Certificate of Origin）签署、不设 CLA、不进行版权归集**。这意味着版权分散在每一位贡献者手中，没有任何组织或个人拥有足够版权去单方面更改协议或将项目闭源化。
2. **S3 API 调用边界：** 项目方明确表达了其对 AGPL 边界的工程理解（声明不构成正式法律意见）：**通过标准的 S3 HTTP API 使用 Silo 存储对象，不会使你的业务应用成为衍生作品**；且项目组承诺绝不会将开源协议作为商业胁迫或销售施压工具。

结合我们在[2026 后 MinIO 时代六大自建 S3 方案全景对比](/zh-hans/blog/2026/12-self-hosted-s3-storage-2026/)中的横向分析，Silo 的选型定位非常明确：

| 你的真实处境 | 是否选择 Silo | 核心原因与替代建议 |
| :--- | :--- | :--- |
| **已有运行中的 MinIO 集群（`xl` / `xl-single`），急需零迁移接管与 CVE 修复** | **强烈推荐 Silo** | 唯一能够直接挂载 `.minio.sys` 与 `xl.meta` 原盘启动、保留全部 `MINIO_*` 与 IAM 配置的方案。 |
| **使用 Pigsty 部署 PostgreSQL + `pgBackRest` 备份仓库** | **首选 Silo** | Pigsty `MINIO` 模块原生集成并长期验证的默认 S3 后端。 |
| **需要将 S3 引擎打包进闭源商业软件对外分发（OEM/内嵌）** | **不建议 Silo** | `AGPLv3` 分发传染性存在法务门槛；建议改用 `Apache-2.0` 的 **VersityGW**（直通 POSIX）或 **RustFS** / **SeaweedFS**。 |
| **全新单机仅有一块 ZFS/XFS 盘，希望文件透明可读、无专有格式** | **建议对比 VersityGW** | VersityGW 同样零分布式复杂度且为 `Apache-2.0`，底层直接保留原生普通文件目录。 |

<p class="mfig-source-note">
  <strong>完整参考资料与官方一手来源：</strong>
  <a href="https://github.com/pgsty/silo" target="_blank" rel="noopener noreferrer">pgsty/silo Official Repository (AGPLv3)</a> ·
  <a href="https://silo.pgsty.com/" target="_blank" rel="noopener noreferrer">PGSTY Silo Official Website</a> ·
  <a href="https://github.com/pgsty/silo/releases/tag/RELEASE.2026-11-12T00-00-00Z" target="_blank" rel="noopener noreferrer">SILO 20261112 Release Notes (RELEASE.2026-11-12T00-00-00Z)</a> ·
  <a href="https://silo.pgsty.com/compatibility/migration/" target="_blank" rel="noopener noreferrer">Migrate from MinIO to Silo</a> ·
  <a href="https://silo.pgsty.com/about/manifesto/" target="_blank" rel="noopener noreferrer">The PGSTY SILO Manifesto</a> ·
  <a href="https://pigsty.io/docs/minio/" target="_blank" rel="noopener noreferrer">Pigsty Documentation: Module MINIO</a> ·
  <a href="/zh-hans/blog/2026/12-self-hosted-s3-storage-2026/">Dev Artisan Journal: 2026 后 MinIO 时代自建 S3 对象存储全盘点</a>
</p>
