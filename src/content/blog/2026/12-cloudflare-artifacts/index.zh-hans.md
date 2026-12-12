---
title: "Cloudflare Artifacts：基于 Durable Objects 与 gitty-js 将 Git 扩展至 4,000 万个仓库"
description: "深入解析 Cloudflare 如何为自主 AI Agent 重构 Git 架构：单仓库单 Durable Object、双层 SQLite 存储、Web Streams 驱动的 gitty-js、repo-scoped 短期令牌、shallow-fork 与 ArtifactFS 支撑 4,000 万+ 仓库。"
pubDate: 2026-12-12
category: "Architecture"
tags: ["Cloudflare", "Git", "AI Agents", "Durable Objects", "Storage"]
author: "Alex.Hsiao"
readTime: "10 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "Cloudflare Artifacts 技术封面，展示基于 Durable Objects 支撑 4,000 万个 Agent 级 Git 仓库的架构"
---

# Cloudflare Artifacts：基于 Durable Objects 与 gitty-js 将 Git 扩展至 4,000 万个仓库

目前业界多数为 AI Coding Agent 扩展 Git 的方案，仍聚焦于**单体仓库（Monorepo）**：通过调优单一巨型仓库，让数千名工程师、CI Runner 和 Agent 同时进行 fetch 与 push。现已在 Workers Free 与 Paid 方案全面开放（GA）的 **Cloudflare Artifacts** 则完全反转了这一假设。平台不再把所有会话挤进同一个庞大代码库，而是为每位用户、每个项目或每个 Agent 任务动态创建独立的隔离仓库。过去 90 天内，这一模式推动 Artifacts 增长约 **5 倍，突破 4,000 万个仓库**，单日新建峰值达到 **75 万个**，每月处理约 **15 亿次操作**。

<p class="mfig-source-note"><strong>原始资料来源：</strong> <a href="https://www.cloudflare.com/products/artifacts/" target="_blank" rel="noopener noreferrer">Cloudflare Artifacts 产品页</a> · <a href="https://developers.cloudflare.com/artifacts/" target="_blank" rel="noopener noreferrer">Cloudflare Artifacts 官方文档</a> · <a href="https://blog.cloudflare.com/scaling-artifacts-to-40-million-repos/" target="_blank" rel="noopener noreferrer">What we learned from scaling Git to 40 million repos in 3 months</a> · <a href="https://developers.cloudflare.com/artifacts/guides/artifact-fs/" target="_blank" rel="noopener noreferrer">ArtifactFS 指南</a></p>

<figure class="mfig-fig">
  <img src="/images/cloudflare-artifacts/fig01-artifacts-scaling-hero.avif" width="1200" height="675" alt="Cloudflare Artifacts 将 Git 扩展至 4,000 万个仓库的官方主视觉" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">图 1 // Cloudflare Artifacts：90 天内突破 4,000 万个仓库</span>
    <span class="mfig-fig-sub">Cloudflare Artifacts 正式 GA 官方视觉，展示构建在 Durable Objects 之上的多租户、Git 兼容版本化存储平台。</span>
  </figcaption>
</figure>

## 为何 Agent 工作负载会颠覆 Monorepo 模型

当每个 AI 会话、沙盒或用户工作区都拥有专属仓库时，负载特征与传统企业级 Git 托管截然不同：

- **极高创建频率与微型规模：** 平台每天创建超过 **50 万个仓库**（单日峰值高达 **75 万个**），仓库中位数大小仅约 **120 KB**。
- **模板驱动的并行探索：** 平台每天执行超过 **6 万次 fork**，反复从同一个起始模板或检查点分支出去，让自主 Agent 在互不干扰的环境中并行尝试修复方案。
- **双重访问入口：** 在沙盒内部，Coding Agent 依然使用标准的 `git clone` 与 `git push`，因为所有模型与开发工具都原生理解 Git；但在沙盒外部，编排层与前端 UI 不想为了读取单个文件或渲染目录树而启动容器。直接 API 与 Workers Binding 读取（`readFile`、`readTree`、`readCommit`）自 9 月初以来增长超过 **200 倍**，每日操作量突破 **3,000 万次**，p50 延迟约 **42 ms**，采用账号数已超过传统 `git pull`。

<figure class="mfig-fig">
  <img src="/images/cloudflare-artifacts/fig02-artifacts-arch-1.avif" width="1200" height="623" alt="2026 年 6 月至 12 月 Cloudflare Artifacts 总仓库数量增长至 4,000 万的趋势图" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">图 2 // 仓库总量增长曲线（2026 年 6 月–12 月）</span>
    <span class="mfig-fig-sub">Cloudflare Artifacts 仓库总数在 90 天内增长约 5 倍，正式突破 4,000 万个隔离仓库。数据来源：Cloudflare Blog。</span>
  </figcaption>
</figure>

## 命名空间、单库单 Durable Object 与双层 SQLite 存储

为 4,000 万个多数处于闲置状态的 120 KB 仓库维持专用容器或共享文件服务器热备份，在成本与延迟上都不可行。Artifacts 的核心设计是让**每一个仓库都对应一个独立的 Cloudflare Durable Object**：

1. **隐式命名空间与数据驻留辖区：** 命名空间（Namespace）是顶层路由与命名边界（长度 `2–63` 字符），无需预先配置，创建第一个仓库时即会隐式创建。若将命名空间固定至 **EU** 或 **U.S.**，该命名空间内所有仓库 Durable Object 都会在指定辖区内存储与计算。
2. **闲置零计算成本与无锁写入串行化：** 每个 Durable Object 都是全球可路由的单线程服务器，并内置私有 SQLite 数据库。闲置时除存储空间外不产生计算费用；单线程顺序处理写入的特性，让同一分支的并发 push 自然串行化——先到者成功、冲突者直接被干净拒绝，完全无需额外的分布式锁服务。
3. **默认同步高可用：** Cloudflare 会在多个数据中心之间同步复制仓库数据，并异步写入对象存储与快照，开发者无需自建容灾或备份管线。

在每个 Durable Object 的嵌入式 **SQLite** 内部，Artifacts 采用**双层存储结构**：
- **原始压缩 Git 对象：** 让标准 Git 客户端能够通过 Git Smart HTTP 协议正常 clone、fetch 与 push。
- **结构化 SQL 数据表：** 直接索引 commit、目录树（tree）与提交历史。由于 SQLite 与计算位于同一进程内，Workers Binding 与 REST API（`readFile`、`readTree`、`readCommit`）可直接查询 SQL 表，在 **~42 ms p50** 内返回结果，无需解压原始 packfile 或启动沙盒。

<figure class="mfig-fig">
  <img src="/images/cloudflare-artifacts/fig03-artifacts-arch-2.avif" width="1200" height="623" alt="9.52 亿次 Direct API 与 Binding 读取对比 Git push 与 Git pull 操作量的图表" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">图 3 // Direct API 与 Binding 读取（9.52 亿次）vs. Git Push 与 Pull</span>
    <span class="mfig-fig-sub">通过 Workers Binding 与 REST API 执行的程序化读取（readFile、readTree、readCommit）已大幅超越传统 Git pull 工作流。数据来源：Cloudflare Blog。</span>
  </figcaption>
</figure>

## 将 Git 引擎从 Zig/Wasm 重写为 TypeScript `gitty-js`

Artifacts 于 4 月发布时，底层 Git 引擎 **`gitty`** 是用 **Zig** 编写并编译为约 **100 KB 的 WebAssembly** 二进制文件。当时的考量是 Durable Objects 拥有严格的 **128 MB 内存上限**，团队认为需要手动内存管理才能安全解析 packfile 与 Git delta。

随着规模扩大，团队验证了两个关键认知：
- **决定内存上限的是流式架构，而非编程语言：** 只要将传入的 packfile 通过流式直接写入 SQLite，内存占用就取决于单个 Git 对象的大小，而非整次 push 或仓库的总体积。
- **单一语言带来的研发速度：** 让整个团队能用同一套 TypeScript 与 Workers 工具链维护 API、Git 协议与存储层，迭代效率远高于维护跨语言 Wasm 边界。

于是 Cloudflare 用 TypeScript 重写出全新引擎 **`gitty-js`**：

<figure class="mfig-fig">
  <img src="/images/cloudflare-artifacts/artifacts-gittyjs-pipeline.svg" width="960" height="460" alt="gitty-js 通过 Web Streams 将 Git packfile 流式写入 Durable Object SQLite 并以 hidden-to-visible 状态切换的架构图" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">图 4 // 128 MB DO 内存限制下的 `gitty-js` 流式管线</span>
    <span class="mfig-fig-sub">通过 Web Streams 分块解压 packfile、AsyncLocalStorage 隔离暂存 ID、免重压缩批量写入 SQLite，并在校验完成后以 hidden-to-visible 原子切换，同时交错服务并发读取请求。</span>
  </figcaption>
</figure>

- **Web Streams 分块流式与零重复压缩：** `git push` 通过标准 Web Streams 进入后逐块解压，定位对象边界并校验哈希，基础对象（base objects）直接保存客户端发来的**原始压缩字节**，省去重新压缩的 CPU 成本；`git clone` 则反向将待发送对象列表写入 SQLite，按客户端读取速度逐字节流式输出。
- **`AsyncLocalStorage` 与 hidden-to-visible 暂存切换：** 借助 `AsyncLocalStorage` 在异步步骤间传递暂存 ID，写入 SQLite 的进行中数据行会先标记为 **hidden**，确保并发读取不会看到残缺数据；待完整校验无误后再批量改为 **visible**，全程无需复制文件内容。
- **交错读取与零迁移上线：** 每个 chunk 之间主动让出控制权给 V8 事件循环，使大型 push 执行期间仍可流畅服务读取请求，同时由 V8 GC 回收临时缓冲区。由于 `gitty-js` 共用与 Zig 引擎相同的核心 object 与 ref 数据表（仅有加法式 schema 变更），Cloudflare 通过 Feature Flag 双轨并行，在**完全无需数据迁移**的情况下完成了数千万个仓库的平滑切换。

下方的对比矩阵将四种 Cloudflare Artifacts 访问与分支模式完整展开并排呈现，无需点击切换即可一次对照延迟、计费比例、128 MB Durable Object 内存与令牌隔离边界，以及实际 API 调用方式：

<section class="cfa-matrix" aria-label="Cloudflare Artifacts 四种访问与分支模式对比矩阵">
  <div class="cfa-matrix-shell">
    <header class="cfa-matrix-header">
      <div class="cfa-matrix-eyebrow">ACCESS &amp; FORK MODES // 128 MB DO BUDGET</div>
      <h3 class="cfa-matrix-title">Cloudflare Artifacts — 四种访问与分支模式一览</h3>
      <p class="cfa-matrix-subtitle">四种模式均构建于同一套 SQLite Durable Object 存储架构之上，并由 repo-scoped 短期令牌严格隔离权限。</p>
    </header>
    <div class="cfa-matrix-grid">
      <article class="cfa-matrix-card">
        <div class="cfa-matrix-card-top">
          <span class="cfa-matrix-tag">01 / Shallow Fork</span>
          <div class="cfa-matrix-badges">
            <span class="cfa-matrix-badge">~65 ms p50</span>
            <span class="cfa-matrix-badge">1:1 操作计费</span>
          </div>
        </div>
        <h4 class="cfa-matrix-card-title">单一 Commit Tree 复制（<code>POST /shallow-fork</code>）</h4>
        <p class="cfa-matrix-card-desc">仅复制目标 commit 的目录树，不含历史记录与其他分支；非常适合项目模板初始化与并行 Agent 会话分支。</p>
        <div class="cfa-matrix-meta"><strong>内存与隔离：</strong> &lt; 128 MB DO 上限 · 独立 DO 实例 + repo-scoped 令牌</div>
        <pre class="cfa-matrix-code"><code>POST /repos/:id/shallow-fork
{ "ref": "main", "target": "agent-run-42" }</code></pre>
      </article>
      <article class="cfa-matrix-card">
        <div class="cfa-matrix-card-top">
          <span class="cfa-matrix-tag">02 / Full Fork</span>
          <div class="cfa-matrix-badges">
            <span class="cfa-matrix-badge">~120 ms p50</span>
            <span class="cfa-matrix-badge">1:1 操作计费</span>
          </div>
        </div>
        <h4 class="cfa-matrix-card-title">完整历史分支复制（<code>POST /fork</code>）</h4>
        <p class="cfa-matrix-card-desc">将完整 Git 历史、所有分支与标签复制到独立的 Durable Object，适合需要完整审计轨迹与 <code>git blame</code> 上下文的工作流。</p>
        <div class="cfa-matrix-meta"><strong>内存与隔离：</strong> &lt; 128 MB DO 上限 · 独立 DO 实例 + repo-scoped 令牌</div>
        <pre class="cfa-matrix-code"><code>POST /repos/:id/fork
{ "target": "audit-branch-v2" }</code></pre>
      </article>
      <article class="cfa-matrix-card">
        <div class="cfa-matrix-card-top">
          <span class="cfa-matrix-tag">03 / ArtifactFS</span>
          <div class="cfa-matrix-badges">
            <span class="cfa-matrix-badge">~90 ms 挂载</span>
            <span class="cfa-matrix-badge">FUSE 按需加载</span>
          </div>
        </div>
        <h4 class="cfa-matrix-card-title">FUSE 按需加载（无 Blob 克隆）</h4>
        <p class="cfa-matrix-card-desc">先拉取 <code>commits</code> 与 <code>trees</code>，再通过 FUSE 按访问需求实时加载文件内容，优先返回配置文件与源码而非大型二进制文件。</p>
        <div class="cfa-matrix-meta"><strong>内存与隔离：</strong> &lt; 128 MB DO 上限 · 沙盒挂载 + repo-scoped 令牌</div>
        <pre class="cfa-matrix-code"><code>artifactfs mount \
  --repo "$REPO_URL" --token "$SCOPED_TOKEN" /workspace</code></pre>
      </article>
      <article class="cfa-matrix-card">
        <div class="cfa-matrix-card-top">
          <span class="cfa-matrix-tag">04 / Direct Reads</span>
          <div class="cfa-matrix-badges">
            <span class="cfa-matrix-badge">~42 ms p50</span>
            <span class="cfa-matrix-badge">100:1 计费比例</span>
          </div>
        </div>
        <h4 class="cfa-matrix-card-title">API 与 Binding 直接读取（零克隆）</h4>
        <p class="cfa-matrix-card-desc">免 clone 直接查询 SQLite 索引（<code>readFile</code> / <code>readTree</code> / <code>readCommit</code>），每 100 次读取仅计为 1 次操作，日处理量超过 3,000 万次。</p>
        <div class="cfa-matrix-meta"><strong>内存与隔离：</strong> &lt; 128 MB DO 上限 · Worker Binding + repo-scoped 令牌</div>
        <pre class="cfa-matrix-code"><code>const file = await repo.readFile({
  ref: "main", path: "package.json"
});</code></pre>
      </article>
    </div>
  </div>
</section>

## Repo-Scoped 短期令牌、`shallow-fork`、`ArtifactFS` 与本地开发

自主 Agent 绝不能持有能访问整个账号所有仓库的长期 SSH 密钥或个人访问令牌。Artifacts 内置由 Worker 或 API 层动态签发的 **repo-scoped 短期令牌**，将权限严格锁定于单个仓库：
- **`read`：** 仅允许 clone、fetch、pull、索引与审查。
- **`write`：** 允许 push 与 ref 变更。

仅在 11 月，各平台就签发了 **2.56 亿个 repo-scoped 令牌**，使身份验证成为仅次于读取的第二繁忙操作。

<figure class="mfig-fig">
  <img src="/images/cloudflare-artifacts/fig04-artifacts-arch-3.avif" width="1200" height="623" alt="11 月份 Cloudflare Artifacts 签发 2.56 亿次 repo-scoped 令牌的统计图表" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">图 5 // 11 月签发 2.56 亿次 Repo-Scoped 令牌</span>
    <span class="mfig-fig-sub">每个沙盒都配发限定于单一仓库的短期 read/write 令牌，防止遭入侵或失控的 Agent 横向访问其他项目。数据来源：Cloudflare Blog。</span>
  </figcaption>
</figure>

### Shallow Fork（`shallow-fork`）

标准 `fork` 会复制完整提交历史、分支与标签；但如果只是从模板初始化用户项目，或让 Agent 从特定检查点开启新的探索分支，历史记录往往是不必要的负担。全新的 **`shallow-fork`** API 仅将源仓库单个 commit 的目录树复制到空白目标仓库，生成为单个初始 commit：

```bash
curl -X POST "https://api.cloudflare.com/client/v4/accounts/$ACCOUNT_ID/artifacts/namespaces/$NAMESPACE/repos/my-project/shallow-fork" \
  -H "Authorization: Bearer $API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "source": { "namespace": "'$NAMESPACE'", "name": "starter-template" },
    "commit": "9f2c1e7a4b8d3f6e0a1c5b9d2e7f4a8c3b6d1e0f",
    "message": "Initial commit from starter-template"
  }'
```

### `ArtifactFS`：通过 FUSE 实现按需水合（Blobless Hydration）

针对大型仓库在沙盒、容器或 VM 中因完整 `git clone` 拖慢启动速度的场景，**ArtifactFS**（`github.com/cloudflare/artifact-fs`）会先执行 **blobless clone**（仅拉取 commits、trees 与 refs），再通过 **FUSE** 挂载工作树：
- 文件内容会在工具实际读取时异步下载水合；仅在目标 blob 尚未就绪时短暂阻塞，后续读取直接命中本地缓存。
- 系统会优先拉取包清单（package manifests）、依赖配置与常见源码文件，并降低大型二进制文件的优先级，让开发工具与 Agent 立即进入工作状态。

```bash
go install github.com/cloudflare/artifact-fs/cmd/artifact-fs@latest
export ARTIFACTS_TOKEN_SECRET="${ARTIFACTS_TOKEN%%\?expires=*}"
export ARTIFACTS_AUTH_REMOTE="https://x:${ARTIFACTS_TOKEN_SECRET}@${ARTIFACTS_REMOTE#https://}"

artifact-fs add-repo --name starter-repo --remote "$ARTIFACTS_AUTH_REMOTE" --branch main --mount-root /tmp
artifact-fs daemon --root /tmp &
```

### 本地开发与生命周期事件

Artifacts 现已支持**本地开发**，开发者可以在与生产环境隔离的本机环境中创建仓库、通过 HTTPS 导入、签发令牌并执行 Git 操作。本地仓库会触发与生产环境完全一致的生命周期事件（包括 `create`、`import`、`fork`、`delete`、`push`、`clone`、`fetch` 与令牌创建／吊销），便于在部署前完整测试由 `git push` 驱动的自动化 Workflows。

## 计费方式与平台限制

Artifacts 支持 **Workers Free** 与 **Workers Paid** 方案，按**操作次数**（按类型加权）与**存储空间**（`GB-mo`，与 Durable Objects SQL 存储一致，跨区副本不额外收费）计费：

| 项目 | Workers Free | Workers Paid | 说明与备注 |
| :--- | :--- | :--- | :--- |
| **操作次数（Operations）** | 每日 `1,000` 次 | 每月前 `10,000` 次免费 + `$0.15 / 1,000` 次 | `create`、`push`、`pull`、`fork`、`delete` = 1 次；**读取为 100:1**；**令牌操作为 5:1** |
| **存储空间（`GB-mo`）** | 总计 `100 MB`（单库上限 `32 MB`） | 每月前 `1 GB` 免费 + `$0.50 / GB-mo` | 副本免费；Paid 单库上限 `1 GB`（2026-09-29 起，更早创建为 `10 GB`），账号上限 `1 TB` |
| **仓库数量** *(即将推出)* | 最多 `1,000` 个 | 每月前 `100,000` 个免费 + `$0.01 / 个` | 仓库数量计费尚未启用，启用前将另行通知 |
| **控制平面／Git 速率** | `2,000 req / 10s`（每命名空间／单库） | `2,000 req / 10s`（每命名空间／单库） | 命名空间数量无上限（名称长度 `2–63` 字符） |
| **Push 与单文件上限** | `64 MiB` push · `32 MiB` 单文件 | `64 MiB` push · `32 MiB` 单文件 | 单次 push 最多 `50,000` 对象 · `1 MiB` ref 更新 · 单文件夹最多 `100,000` 条目 |

通过单库单 Durable Object、双层 SQLite 索引、流式 TypeScript Git 引擎（`gitty-js`）以及 repo-scoped 令牌隔离，Cloudflare Artifacts 将 Git 从集中式瓶颈转化为可按需扩展的多租户 AI Agent 基础设施原语。

<p class="mfig-source-note"><strong>参考文献与官方链接：</strong> <a href="https://www.cloudflare.com/products/artifacts/" target="_blank" rel="noopener noreferrer">Cloudflare Artifacts 产品页</a> · <a href="https://developers.cloudflare.com/artifacts/" target="_blank" rel="noopener noreferrer">Cloudflare Artifacts 官方文档</a> · <a href="https://blog.cloudflare.com/scaling-artifacts-to-40-million-repos/" target="_blank" rel="noopener noreferrer">What we learned from scaling Git to 40 million repos in 3 months</a> · <a href="https://developers.cloudflare.com/artifacts/concepts/how-artifacts-works/" target="_blank" rel="noopener noreferrer">How Artifacts Works</a> · <a href="https://developers.cloudflare.com/artifacts/guides/artifact-fs/" target="_blank" rel="noopener noreferrer">ArtifactFS 指南</a> · <a href="https://developers.cloudflare.com/artifacts/platform/pricing/" target="_blank" rel="noopener noreferrer">Artifacts 计费说明</a> · <a href="https://developers.cloudflare.com/artifacts/platform/limits/" target="_blank" rel="noopener noreferrer">Artifacts 平台限制</a></p>
