---
title: "Apsor Archive：为家族记忆而生的自托管私有图书馆与六位永恒瓷器馆员"
description: "深入介绍开源作品 Apsor Archive（AlexTrinityBlock/apsor-archive）：基于 Docker Compose、FastAPI、React、PostgreSQL 行级安全隔离（RLS）、pgvector、RustFS 与本地优先嵌入模型构建的家族私人记忆馆。"
pubDate: 2026-12-06T23:24:03+01:00
category: "Projects"
tags: ["Apsor Archive", "Portfolio", "Self-Hosted", "Docker Compose", "PostgreSQL", "pgvector", "RAG", "AI Agents"]
keywords: ["Apsor Archive", "FastAPI", "PostgreSQL RLS", "pgvector", "RustFS", "本地端 RAG", "Docker Compose", "多 Agent 系统", "AI 工程师", "全栈 AI 工程师"]
featured: true
author: "Alex Trinity"
readTime: "8 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "收录 Apsor Archive 食谱晚宴插画与馆员 Vellum 徽章的编辑封面"
---

大多数人工智能聊天工具都像是一个随时会打烊的公共阅览室：你把扫描的泛黄家书、外婆的手写食谱、孩子的成长笔记或多年的旅行日记上传上去，它们在云端被切分、索引，却始终寄人篱下——一旦服务停运、账单过期或模型更换，那些本该代代相传的私人记忆便随之飘散。**Apsor Archive** 试图用一种截然不同的方式回答这个问题：如果记忆也能拥有一座属于家族自己的**自托管私有图书馆（Self-Hosted Private Library）**，由六位永不疲倦、各司其职的**永恒瓷器馆员**守护，并且每一份文件、每一条向量与每一段对话都在你自己的服务器与数据库隔离边界之内流转，会是什么模样？

<p class="mfig-source-note">
  <strong>官方仓库与一手文档：</strong>
  <a href="https://github.com/AlexTrinityBlock/apsor-archive" target="_blank" rel="noopener noreferrer">AlexTrinityBlock/apsor-archive GitHub Repository</a> ·
  <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/README.md" target="_blank" rel="noopener noreferrer">Apsor Archive README</a> ·
  <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/docs/architecture.md" target="_blank" rel="noopener noreferrer">Apsor Archive Architecture Guide</a>
</p>

<figure class="mfig-frame">
  <img src="/images/apsor-archive/fig01-dinner.avif" alt="Apsor Archive 官方插画《食谱晚宴》：六位永恒瓷器馆员围坐在橡木长桌旁" width="1200" height="800" loading="eager" />
  <figcaption>图 1：《食谱晚宴》（The Dinner of Recipes）——六位永恒瓷器馆员围坐橡木长桌的官方插画。</figcaption>
</figure>

Apsor Archive（开源于 [AlexTrinityBlock/apsor-archive](https://github.com/AlexTrinityBlock/apsor-archive)，采用 **MIT 开源协议**）是一套专为个人与家族长期保存而设计的自托管知识与记忆档案库。它没有把“AI 助手”做成一个冰冷的输入框，而是将检索增强生成（RAG）、长期记忆关联、多用户家族隔离以及本地优先（Local-First）嵌入推理，编织进一座可由单一 `docker compose` 栈完整驱动的私人档案馆。

## 六位永恒瓷器馆员：在仪式感与专业分工之间

在许多知识库产品中，AI 扮演的是无面孔的通用客服；但在 Apsor Archive 的叙事与交互设计里，每一次检索与整理都由六位性格、视角与职责分明的**永恒瓷器馆员（Porcelain Librarians）**陪伴完成。你可以在不同主题的对话中切换适合的馆员伙伴，让他们以各自熟悉的方式帮你翻检卷宗、串联线索：

| 馆员名称 | 角色定位与馆藏视角 | 适用场景 |
| :--- | :--- | :--- |
| **Vellum** | 档案主理与手稿考据者 | 家族文献精读、精确段落引用、重要记录核验 |
| **Atlas** | 地理志与时空脉络整理者 | 旅行记录、迁徙足迹、地点与时间线梳理 |
| **Herbaria** | 生活博物与自然笔记馆员 | 家传食谱、园艺手记、草木与日常器物志 |
| **Horologe** | 编年史与时刻守望者 | 周年纪念、代际时间轴、重要节点回溯 |
| **Nocturne** | 夜间随笔与私密记忆守护者 | 日记、书信、个人感悟与深层记忆联想 |
| **Quill** | 润色编纂与口述整理者 | 将零散笔记整理为可读的家史、摘要或故事 |

<figure class="mfig-frame">
  <img src="/images/apsor-archive/fig04-companion.avif" alt="Apsor Archive 馆员伙伴选择界面截图" width="900" height="900" loading="lazy" />
  <figcaption>图 2：馆员伙伴选择界面，用户可根据当前档案主题切换最契合的瓷器馆员。</figcaption>
</figure>

这种设计并非单纯的视觉装饰，而是把“面向家族的长期可用性”落到了交互层面：长辈无需理解什么是“向量相似度”或“上下文窗口”，他们只需要知道自己正在请 **Vellum** 查找去年的体检报告与老家地契，或是请 **Herbaria** 翻出外婆留下的卤味配方。

## 从提问到可验证的引用：Archive Studio 与私人文件库

自托管知识库最怕两件事：一是“回答得头头是道，却不知道出自哪份文件”；二是“上传了几百份 PDF 与扫描件后，翻找起来像在翻黑盒”。Apsor Archive 在前端 **Archive Studio** 中将**可追溯引用**与**视觉化文件浏览**作为核心一等公民来设计。

<figure class="mfig-frame">
  <img src="/images/apsor-archive/fig02-chat.avif" alt="Apsor Archive 主聊天室界面截图，馆员 Vellum 站在回答旁并附上精确段落引用" width="1200" height="750" loading="lazy" />
  <figcaption>图 3：主聊天室界面（Archive Studio）——馆员 Vellum 站在回答旁，并为结论附上精确段落引用。</figcaption>
</figure>

在主聊天室中，馆员站在回答侧边，生成的每一条核心判断都会附带**精确段落引用**，让家庭成员可以顺着来源直接回看原始档案片段，而不是盲目信任大模型的记忆。与此同时，在**私人文件库**视图中，上传的文档会生成即时缩略图与结构化索引状态，方便浏览、预览与管理归档内容。

<figure class="mfig-frame">
  <img src="/images/apsor-archive/fig03-library.avif" alt="Apsor Archive 私人文件库与即时缩略图界面截图" width="1080" height="675" loading="lazy" />
  <figcaption>图 4：私人文件库与即时缩略图界面，直观呈现家族档案的入库与预览状态。</figcaption>
</figure>

除了对静态文档的检索，Apsor Archive 还提供了独立的**记忆与关联记忆视图（Memories）**。系统不仅能记住对话中沉淀下来的家族事实与偏好，还能将相关联的记忆条目相互连接起来，形成一张随时间自然生长的个人与家族知识脉络。

<figure class="mfig-frame">
  <img src="/images/apsor-archive/fig05-memories.avif" alt="Apsor Archive 记忆与关联记忆视图界面截图" width="1080" height="675" loading="lazy" />
  <figcaption>图 5：记忆与关联记忆视图，展示系统如何沉淀对话事实并建立跨记忆节点的关联。</figcaption>
</figure>

## 后端与数据架构：用工程纪律守住家族隐私边界

为了让“家族共享、成员隔离、长期可迁移”真正成立，Apsor Archive 没有把所有逻辑塞进单体重脚本，而是构建了一套层次清晰、完全容器化的现代全栈架构：

```text
React SPA
   │
   ▼
Cloudflare Tunnel / Caddy (TLS & 反向代理入口)
   │
   ▼
FastAPI (`api` 服务 + 异步 `worker` 节点)
   ├──▶ PostgreSQL (行级安全隔离 RLS + `pgvector` 向量检索)
   ├──▶ Valkey (高速缓存与会话状态)
   ├──▶ RabbitMQ (文档解析、切片与向量化异步任务队列)
   └──▶ RustFS / Cloudflare R2 / S3 (原始档案与缩略图对象存储)
```

这套架构中有三个值得工程师特别留意的设计抉择：

1. **数据库层强制隔离（PostgreSQL RLS + `pgvector`）**：家族图书馆并不意味着“所有人看所有文件”。通过 PostgreSQL 原生的**行级安全隔离（Row-Level Security, RLS）**，权限边界直接下沉到数据库引擎层执行；同时借助 `pgvector` 在同一关系型数据库中完成结构化元数据与高维向量的联合查询，避免了额外维护一套独立向量数据库带来的运维割裂与同步风险。
2. **异步摄取管线（FastAPI `worker` + RabbitMQ + Valkey）**：文档解析、缩略图生成与向量嵌入属于典型重负载操作，通过 RabbitMQ 解耦到独立的 `worker` 进程执行，确保前端对话与文件浏览在批量入库时依然保持低延迟响应；Valkey 则承担高速缓存与轻量状态协调。
3. **S3 兼容的开放对象存储（RustFS / R2 / S3）**：原始文件与生成的缩略图默认存放在随栈启动的 **RustFS** 对象存储中，同时无缝兼容 Cloudflare R2 与标准 S3 接口。这意味着你的原件永远以标准格式保存在可控的存储桶里，随时可以整库备份或迁移。

## 本地优先嵌入：`blink-multilingual-64M` 与零 GPU 负担

很多自托管 RAG 项目在第一步就劝退普通家庭用户：要么要求购买昂贵的 GPU 服务器来跑嵌入模型，要么被迫把全部私有文档文本发往外部商业 Embedding API。

Apsor Archive 选择了一条更务实的**本地优先（Local-First）**路线：默认内置轻量化多语言 CPU 嵌入模型 **`blink-multilingual-64M`**（体积仅约 **550 MiB**）。它不需要独立显卡即可在常规 CPU 主机或家用 NAS 上稳定完成多语言文档的本地向量化——无论是中文家书、英文合同还是双语笔记，都无需离开你的内网即可完成索引构建，从源头上减少敏感文本的外泄面。

## 快速启动：一条命令拉起整座档案库

得益于完整的 Docker Compose 编排与引导脚本，部署 Apsor Archive 不需要手动拼接十几个环境变量或逐个初始化数据库表。只需克隆仓库并运行初始化命令，即可完成环境配置与服务拉起：

```bash
git clone https://github.com/AlexTrinityBlock/apsor-archive.git
cd apsor-archive
./start.sh setup
```

`./start.sh setup` 会引导完成必要的配置并配合 Docker Compose 启动完整服务栈（涵盖前端、FastAPI `api` 与 `worker`、PostgreSQL + `pgvector`、Valkey、RabbitMQ 与 RustFS）。如果你计划将其长期暴露给异地家人访问，也可以直接通过 Cloudflare Tunnel 或 Caddy 挂载 HTTPS 入口。

## 结语：让记忆回到自己手中

技术的温度往往不在于参数规模有多庞大，而在于它是否愿意为普通人守护那些经不起时间磨损的东西。Apsor Archive 用一套严谨的现代自托管工程栈——PostgreSQL RLS、`pgvector`、RabbitMQ、RustFS 与约 550 MiB 的本地优先嵌入模型——托起了一个充满人文气息的“六位永恒瓷器馆员”世界。如果你也一直想为家人或自己搭建一座真正长久、可控、不依赖第三方商业平台存续的私有图书馆，不妨亲自部署并审阅它的源码。

<p class="mfig-source-note">
  <strong>参考来源与项目链接：</strong>
  <a href="https://github.com/AlexTrinityBlock/apsor-archive" target="_blank" rel="noopener noreferrer">AlexTrinityBlock/apsor-archive GitHub Repository</a>（MIT License） ·
  <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/README.md" target="_blank" rel="noopener noreferrer">Apsor Archive README</a> ·
  <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/docs/architecture.md" target="_blank" rel="noopener noreferrer">Apsor Archive Architecture Guide</a>
</p>
