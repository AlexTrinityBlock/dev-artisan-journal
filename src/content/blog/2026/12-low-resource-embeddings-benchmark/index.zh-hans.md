---
title: "低资源嵌入实测报告：521 题真实查询下的哈希、LSA、Bekko Static、Blink 与 a8m 全面对决"
description: "接续 2026 低资源嵌入模型指南，本文整理 521 题真实对话检索与 300 题单线程延迟实测数据，完整比较 BM25、哈希向量、TF-IDF/BM25 加权哈希、LSA（128/256 维）、bekko-static、blink-multilingual-64M、bekko-a8m、multilingual-e5-small 与 potion-multilingual-128M 的 R@10、R@20、MRR、内存与 p50/p95 延迟，并补充 nDCG@10 评测与「向量召回 + RAM BM25 重排（RRF）」两阶段架构实测，揭示 RRF 权重调整与免持久化 BM25 索引表生产架构的关键结论。"
pubDate: 2026-12-06
category: "AI"
tags: ["Embeddings", "Benchmark", "Low-Resource AI", "Information Retrieval", "Model2Vec", "Static Embeddings"]
featured: false
author: "Alex.Hsiao"
readTime: "12 min read"
cardImage: ./cover.webp
cardImageAlt: "521 题低资源嵌入实测报告封面图：比较哈希、LSA、Bekko Static、Blink-64M 与 bekko-a8m 的 MRR、延迟与内存"
---

在上一篇[2026 低资源主机嵌入模型实战指南](/zh-hans/blog/2026/12-low-resource-embeddings-2026/)中，我们从架构层面梳理了从无状态统计基线、静态查表模型到极简剪枝编码器的五层技术光谱。但公开榜单上的 MMTEB 分数，往往无法直接回答真实生产环境中的核心问题：**当检索对象是用户自己的笔记、对话记忆与多语言文档，且后端运行在单线程、百兆级内存预算下时，谁能真正跑赢纯 BM25？**

本文整理了一套贴近真实生产环境的本地端基准测试：基于 **521 题真实历史搜索查询**与 **300 题单线程延迟压测**，全程 100% 本地计算、不向外部发送任何文件内容，完整评测了现行哈希向量、TF-IDF/BM25 加权哈希、LSA（128 维与 256 维）、`bekko-static`（256 / 1024 维）、`blink-multilingual-64M`、`bekko-a8m`、`multilingual-e5-small` 与 `potion-multilingual-128M`。在此基础上，本文进一步补充了 **nDCG@10 排序质量评测**与**「向量召回 + RAM BM25 重排（RRF）」两阶段架构实测**。结果不仅打破了「随便加个轻量向量就能提升混合检索」的直觉，更揭示了 **RRF 向量权重（`w=1.0` 降至 `w=0.3`）**、**内存内 BM25 重排替代持久化 BM25 索引表**以及**多账号免重训架构**的决定性差异。

<p class="mfig-source-note"><strong>前篇指南与评测模型来源：</strong>架构指南 <a href="/zh-hans/blog/2026/12-low-resource-embeddings-2026/">2026 低资源主机嵌入模型实战指南</a>；评测论文 <a href="https://arxiv.org/abs/2607.25180" target="_blank" rel="noopener">Bekko Embedding: Parameter-Efficient Multilingual Retrieval with Ultra-Compact Encoders</a>；评测模型 <a href="https://huggingface.co/hotchpotch/bekko-static-embedding-v1" target="_blank" rel="noopener">hotchpotch/bekko-static-embedding-v1</a>、<a href="https://huggingface.co/hotchpotch/bekko-embedding-v1-a8m" target="_blank" rel="noopener">hotchpotch/bekko-embedding-v1-a8m</a>、<a href="https://huggingface.co/minishlab/blink-multilingual-64M" target="_blank" rel="noopener">minishlab/blink-multilingual-64M</a>、<a href="https://huggingface.co/minishlab/potion-multilingual-128M" target="_blank" rel="noopener">minishlab/potion-multilingual-128M</a> 与 <a href="https://huggingface.co/intfloat/multilingual-e5-small" target="_blank" rel="noopener">intfloat/multilingual-e5-small</a>。</p>

## 一、评测方法与实验设定

本次实测完全对标实际线上检索管线，避免人工合成数据集带来的失真：

- **评测题目与真实答案**：取自真实使用场景中实际下过的 **521 个搜索查询**；每道题的正确答案（Ground Truth）定义为「该次回答最终实际引用的文件或记忆片段」。
- **核心评估指标**：同时考察召回率 **R@10**、**R@20**（正确答案是否进入前 10 / 前 20 候选集）以及排序质量 **MRR**（Mean Reciprocal Rank，正确答案排在越靠前位置得分越高）。
- **混合检索与 RRF 权重**：采用与线上一致的 `BM25 + 向量检索` 倒数排序融合（Reciprocal Rank Fusion, RRF），其中 `w` 代表向量分支的融合权重（线上现行默认为 `w=1.0`，本次实测同时对比 `w=1.0` 与下调后的 `w=0.3`）。
- **资源与吞吐基准**：在单线程环境下跑完 **300 题真实查询**，记录模型常驻内存（RAM）、查询延迟分布（p50 / p95，单位 ms）与分块编码吞吐量（chunks/s）。所有文本嵌入与索引计算均在 100% 本地完成。

## 二、521 题检索质量对决（`w=0.3` 混合检索 vs 基线）

先看最核心的检索质量。下表将纯关键字基线（只用 BM25）、线上现行哈希向量（`w=1.0`）以及各款静态与神经嵌入模型在 `w=0.3` 混合检索下的表现并列对比：

| 模型 / 检索方案 | 混合权重 | R@10 | R@20 | MRR |
| :--- | :--- | :---: | :---: | :---: |
| 只用 BM25 关键字 | —（纯关键字） | 44.9 | 56.4 | 34.3 |
| 现行哈希向量（混合） | `w=1.0` | 34.4 | 44.8 | 27.5 |
| `bekko-static-1024`（混合） | `w=0.3` | 45.5 | 56.3 | 34.4 |
| `bekko-static-256`（混合） | `w=0.3` | 44.5 | 57.2 | 33.7 |
| `blink-multilingual-64M`（混合） | `w=0.3` | 43.3 | 57.3 | 33.2 |
| `bekko-a8m`（混合） | `w=0.3` | **45.5** | **58.8** | **37.1** |
| `multilingual-e5-small`（混合） | `w=0.3` | 44.2 | 57.9 | 33.5 |

<figure class="fig">
  <img src="/images/lowres-bench/bench-quality-metrics.svg" width="960" height="440" alt="521 题真实查询下各模型 R@10、R@20 与 MRR 三指标并列统计柱状图" loading="lazy" />
  <figcaption>图 1 · 521 题检索质量三指标对比（R@10、R@20、MRR）：bekko-a8m 在三项指标上全面领先，bekko-static-1024 稳步超越纯 BM25 基线，而 w=1.0 下的现行哈希则显著拉低整体表现。</figcaption>
</figure>

这组数据立刻暴露出两个与直觉相反的事实：

1. **现行哈希向量在 `w=1.0` 下不仅没帮忙，还把系统拖垮了超过 10 个百分点**：纯 BM25 的 R@10 为 `44.9`、MRR 为 `34.3`，而开启现行哈希混合检索后，R@10 暴跌至 `34.4`、MRR 跌至 `27.5`。当哈希碰撞产生的噪声以 `1:1` 权重进入 RRF 时，大量无关文档挤掉了关键字精确命中的高相关片段。
2. **`bekko-a8m` 全面领跑，而 `bekko-static-1024` 成为唯一在 R@10 与 MRR 上均稳步超越纯 BM25 的静态模型**：`bekko-a8m` 将 R@20 推高至 `58.8`（+2.4）、MRR 推高至 `37.1`（+2.8）；而零主动 Transformer 参数的 `bekko-static-1024` 也交出了 R@10 `45.5`、MRR `34.4` 的扎实成绩，击败了体积更大的 `multilingual-e5-small`（MRR `33.5`）与 `blink-multilingual-64M`（MRR `33.2`）。

## 三、单线程 300 题资源、延迟与吞吐实测

在低资源主机上，光看检索分数远远不够。我们在单线程环境下执行 300 题真实查询压测，测得各模型的内存占用、p50/p95 延迟与编码吞吐如下：

| 模型 | 内存占用 (RAM) | 单线程延迟 p50 / p95 | 编码吞吐 (chunks/s) |
| :--- | :---: | :---: | :---: |
| 哈希 (Hashing) | 1 MiB | 0.05 / 0.09 ms | 1,636 chunks/s |
| `bekko-static` | 244 MiB | 0.3 / 0.5 ms | 约 1,500 chunks/s |
| `blink-multilingual-64M` | 415 MiB | 0.01 / 0.02 ms | 26,735 chunks/s |
| `bekko-a8m`（PyTorch） | 880 MiB | 9 / 14 ms | 8 chunks/s |
| `multilingual-e5-small` | 572 MiB | 30 / 73 ms | 3.3 chunks/s |
| `potion-multilingual-128M` | 1,666 MiB | 0.02 / 0.05 ms | 3,663 chunks/s |

<figure class="fig">
  <img src="/images/lowres-bench/bench-resource-throughput.svg" width="960" height="480" alt="300 题单线程压测下各模型的 RAM 内存占用、p50/p95 延迟与 chunks/s 吞吐量三面板统计图" loading="lazy" />
  <figcaption>图 2 · 单线程 300 题资源与吞吐三面板对比（RAM、p50/p95 延迟与 chunks/s 吞吐量）：bekko-static 仅用 244 MiB RAM 即可维持 0.3/0.5 ms 亚毫秒响应，而 blink-multilingual-64M 跑出 26,735 chunks/s 的最高写入吞吐。</figcaption>
</figure>

从资源与延迟的二维象限中，可以清楚看到三类架构的工程取舍：

- **极端吞吐型静态模型**：`blink-multilingual-64M` 展现出惊人的单线程查表效率，p50/p95 仅为 `0.01 / 0.02 ms`，吞吐高达 `26,735 chunks/s`，内存为 `415 MiB`；而 `potion-multilingual-128M` 虽然延迟同样极低（`0.02 / 0.05 ms`），内存却膨胀至 `1,666 MiB`，已超出 1 GB 级低资源主机的安全水位。
- **256–512 MB 内存甜点区**：`bekko-static` 仅需 `244 MiB` RAM，单线程查询 p50/p95 稳定在 `0.3 / 0.5 ms`，写入吞吐约 `1,500 chunks/s`，既能在百兆内存节点上常驻，又能维持优于纯 BM25 的排序质量。
- **高质量紧凑编码器**：`bekko-a8m`（PyTorch）占用 `880 MiB` RAM，单线程查询 p50/p95 为 `9 / 14 ms`——作为对比，传统轻量编码器 `multilingual-e5-small` 虽然内存略低（`572 MiB`），但单线程 p95 延迟飙升至 `73 ms`，吞吐跌至 `3.3 chunks/s`，且 MRR（`33.5`）反而大幅落后 `bekko-a8m`（`37.1`）。

<figure class="fig">
  <img src="/images/lowres-bench/bench-mrr-vs-latency.svg" width="960" height="440" alt="521 题真实查询 MRR 排序质量与 300 题单线程 p95 延迟对比图" loading="lazy" />
  <figcaption>图 3 · 检索质量（MRR）与单线程尾延迟（p95）分布：bekko-static 以 244 MiB 内存与 0.5 ms p95 守住亚毫秒极速区间，bekko-a8m 则以 14 ms p95 换取全场最高的 37.1 MRR。</figcaption>
</figure>

## 四、经典加权哈希、LSA 与 RRF 权重（`w=1.0` vs `w=0.3`）完整对比

在部署需要额外内存的预训练模型前，工程团队自然会问两个问题：**第一，如果把现行哈希加上 TF-IDF 或 BM25 词频加权，或者改用经典的 LSA（TF-IDF + TruncatedSVD），能不能在几十 MiB 内解决质量问题？第二，RRF 权重从 `w=1.0` 调到 `w=0.3` 到底贡献了多少？**

下表完整呈现经典统计基线与预训练 Bekko 模型在 `w=1.0` 和 `w=0.3` 两种 RRF 权重下的全量实测数据：

| 模型 / 基线方案 | 内存 (RAM) | p50 / p95 | R@10 (`w=1.0 / 0.3`) | R@20 (`w=1.0 / 0.3`) | MRR (`w=1.0 / 0.3`) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| 只用 BM25 | — | — | 44.9 | 56.4 | 34.3 |
| 现行哈希 | 0 | 0.05 / 0.09 ms | 34.4 / 41.3 | 44.8 / 53.8 | 27.5 / 30.1 |
| TF-IDF 加权哈希（384 维） | 2.6 MiB | 0.02 / 0.06 ms | 33.9 / 42.3 | 44.4 / 54.1 | 28.9 / 31.3 |
| BM25 加权哈希（384 维） | 2.6 MiB | 0.01 / 0.03 ms | 33.0 / 42.1 | 45.3 / 54.4 | 27.7 / 31.7 |
| LSA 128 维 | 46.5 MiB | 8 / 126 ms | 40.7 / 45.0 | 56.8 / 57.4 | 26.8 / 30.8 |
| LSA 256 维 | 90.3 MiB | 13 / 98 ms | 44.2 / 45.2 | 57.1 / 57.2 | 30.2 / 32.3 |
| `bekko-static-1024` | 244 MiB | 0.3 / 0.5 ms | 41.5 / 45.5 | 53.8 / 56.3 | 32.3 / 34.4 |
| `bekko-a8m` | 880 MiB | 9 / 14 ms | 44.7 / 45.5 | 56.2 / 58.8 | 36.0 / 37.1 |

<figure class="fig">
  <img src="/images/lowres-bench/bench-rrf-weight-shift.svg" width="960" height="400" alt="RRF 向量权重从 w=1.0 调整至 w=0.3 后各模型 R@10 与 MRR 跃升对比图" loading="lazy" />
  <figcaption>图 4 · RRF 向量权重调优效应：将向量权重由 w=1.0 下调至 w=0.3 后，所有模型的 R@10 与 MRR 全线提升，让混合检索不再被向量噪声反噬。</figcaption>
</figure>

## 番外实测：本地 bekko-a8m 对比 OpenAI text-embedding-3-small（个人有限纯中文测试）

> **说明**：**这只是个人有限纯中文语料与查询下的实测结果**，仅作本地低资源模型与云端 API 的参考对比，不能直接外推为通用多语种基准。

为了验证纯本地紧凑模型与常见云端向量 API 在中文检索上的实际差距，我在个人有限的纯中文语料与查询集上追加了一组横向对比（分别考察前 10 名命中率 R@10、排序质量 MRR 与单次查询延迟）：

| 方案 | 前 10 名命中率 (R@10) | 排序质量 (MRR) | 单次查询延迟 |
| :--- | :---: | :---: | :---: |
| 只用关键字（BM25） | 44.9 | 34.3 | — |
| 现行默认：哈希 | 34.4 | 27.5 | < 1 ms |
| `OpenAI text-embedding-3-small` | 42.5 | 35.0 | 约 180 ms（调用 API） |
| `bekko-a8m`（本地） | 44.7 | 35.8 | 约 5–10 ms |

<figure class="fig">
  <img src="/images/lowres-bench/bench-local-vs-openai-zh.svg" width="960" height="360" alt="个人有限纯中文测试下本地 bekko-a8m 与 OpenAI text-embedding-3-small、BM25 及哈希基线的 R@10、MRR 与延迟对比图" loading="lazy" />
  <figcaption>图 5 · 番外实测对比（仅限个人有限纯中文语料与查询，不代表通用多语种基准）：本地 8M 主动参数的 bekko-a8m 在 R@10（44.7）与 MRR（35.8）上略胜 OpenAI text-embedding-3-small（42.5 / 35.0），同时将单次查询延迟从约 180 ms 降至约 5–10 ms。</figcaption>
</figure>

在这组个人有限的纯中文测试中，本地 8M 主动参数的 `bekko-a8m` 在前 10 名命中率（`44.7` vs `42.5`）与排序 MRR（`35.8` vs `35.0`）上均略胜远程调用的 `OpenAI text-embedding-3-small`，同时将单次查询延迟从约 `180 ms` 降至约 `5–10 ms`，且文件内容完全不出本地。

## 五、四项关键结论与多账号生产架构现实

把上面三张表的数据放到真实多租户生产系统的约束下审视，可以提炼出四项非常明确的工程结论：

### 1. 哈希变体全军覆没：不是加权能救的问题

无论是现行哈希、TF-IDF 加权哈希（384 维）还是 BM25 加权哈希（384 维），即便将 RRF 权重压低到 `w=0.3`，它们的 R@10（`41.3`–`42.3`）与 MRR（`30.1`–`31.7`）依然**全面输给只用 BM25**（`44.9` / `34.3`）。

根本原因有二：第一，将数万个不重复词项强行投影到 384 维空间会产生剧烈的哈希碰撞，不同语义的词汇在向量空间中被迫重叠；第二，即使引入 TF-IDF 或 BM25 权重，向量分支表达的仍然是「词频统计信号」，与 BM25 分支高度冗余——这直接证实了**「把 BM25 做成向量再和 BM25 融合」不会产生任何新的语义召回价值**。

### 2. LSA 的隐藏代价：词表膨胀、尾延迟飙升与多账号重训灾难

表面上看，LSA 256 维在 `w=0.3` 下的 R@20 达到了 `57.2`，R@10 也有 `45.2`，似乎是一条折中路径；但一旦放进真实系统，LSA 会立刻暴露出四个致命缺陷：

1. **排序质量（MRR）全场垫底**：LSA 128 维与 256 维的 MRR 仅有 `30.8` 与 `32.3`，虽然能把相关文档捞进前 20 名，却无法将其排进前 3 名，直接影响 RAG 上下文注入的精准度。
2. **完整词表常驻内存且持续膨胀**：LSA 必须保留完整的 TF-IDF 词典才能在查询时做投影。在本次实测的语料库中，不重复词项高达 **44,942 个**，使得 256 维 LSA 占用 **90.3 MiB** 内存（128 维为 `46.5 MiB`），且内存开销会随着语料库增长不断变大。
3. **查询尾延迟高企**：由于查询时需要做稀疏向量构建与高维 SVD 矩阵投影，LSA 128 维与 256 维的单线程 p95 延迟高达 **126 ms** 与 **98 ms**，远高于 `bekko-static` 的 `0.5 ms`，甚至比神经网络模型 `bekko-a8m`（`14 ms`）还慢 7–9 倍。
4. **多账号架构下的重训失效噩梦**：LSA 属于语料库相关的统计模型，在多租户场景中**每个账号都必须独立训练一套 SVD 空间**；更麻烦的是，只要语料变化触发重训，旧的投影矩阵就会失效，**所有历史向量必须全部作废并重新嵌入（Full Re-embedding）**，运维与算力成本极不可控。

### 3. RRF 权重 `w=1.0 -> w=0.3` 是混合检索不翻车的前提

从 `w=1.0` 调整为 `w=0.3` 后，Table 3 中的每一款模型都出现了同步改善：
- `bekko-static-1024`：R@10 从 `41.5` 升至 `45.5`，MRR 从 `32.3` 升至 `34.4`；
- `bekko-a8m`：R@10 从 `44.7` 升至 `45.5`，R@20 从 `56.2` 升至 `58.8`，MRR 从 `36.0` 升至 `37.1`。

在以精确名词、代码符号、日期与专有名词为主的对话记忆检索中，BM25 本身已经极其强悍；向量分支的最佳角色是**提供 0.3 权重的语义补位与同义词泛化**，而非以 `1.0` 权重与关键字平起平坐。

### 4. 预训练模型（`bekko-static` / `bekko-a8m`）实现免重训与最佳 MRR

与 LSA 截然相反，`bekko-static` 与 `bekko-a8m` 都是通用预训练模型：**完全不需要针对用户的语料库做任何训练**。在多账号系统中，全平台只需共享同一套静态词表或紧凑编码器权重，新账号零冷启动、旧向量永久有效、新增文档即刻写入即刻可搜。

<figure class="fig">
  <img src="/images/lowres-bench/bench-multiaccount-scaling.svg" width="960" height="380" alt="多账号生产环境下 LSA 每账号独立重训与预训练 Bekko 模型共享词表免重训的扩展性对比图" loading="lazy" />
  <figcaption>图 6 · 多账号扩展性对比：LSA 随账号与语料增长不断膨胀并面临全量重嵌（Full Re-embedding）成本，而预训练的 bekko-static 与 bekko-a8m 全平台共享同一套权重，实现新账号零冷启动与旧向量永久有效。</figcaption>
</figure>

结合内存与延迟预算，最终选型非常清晰：
- **内存受限（约 250–400 MiB）且追求亚毫秒响应**：选择 `bekko-static-1024`（`244 MiB` RAM，p95 `0.5 ms`，MRR `34.4`）搭配 `w=0.3` RRF；若写入吞吐是首要瓶颈，可考虑 `blink-multilingual-64M`（`415 MiB` RAM，`26,735 chunks/s`）。
- **内存充足（约 1 GiB）且追求最高排序精度**：直接上 `bekko-a8m`（`880 MiB` RAM，p95 `14 ms`，R@20 `58.8`，MRR `37.1`），在单线程 CPU 环境下即可交出全面领先的检索质量。
- **希望免除持久化 BM25 索引表运维负担**：采用 **`Vector Recall -> RAM BM25 RRF` 两阶段架构**，先以向量召回 Top-K 候选集，再在内存中即时执行 BM25 算分与 RRF 融合重排；实测在消除磁盘索引与写入锁的同时，nDCG@10 在统计上逼近甚至超越单独维护的 BM25 表。

## 进阶实测：向量召回 + RAM BM25 重排（RRF）的 nDCG@10 表现与工程优点

在多账号生产环境中，除了选对嵌入模型，另一个常见的工程痛点是**持久化 BM25 倒排表（或 SQLite FTS 表）的维护成本**：每次写入都要同步更新分词索引、处理写入锁竞争，还要面对多账号分词表迁移与磁盘占用膨胀。为了验证「**只保留向量索引，召回候选集后再在内存（RAM）中即时做 BM25 重排与 RRF 融合**」是否可行，我们以 **nDCG@10**（归一化折损累计增益，直接衡量前 10 名排序与相关性分级质量）为指标，对比了纯向量召回、RAM BM25 重排/RRF、现行 BM25 表以及正式环境 `BM25 + OpenAI 1536` 的表现（含 95% 置信区间）：

| 系统 | nDCG@10 | 与现行 BM25 表比较 | 与正式环境比较 |
| :--- | :---: | :---: | :---: |
| 现行 BM25 表 | 60.7 | — | −3.0 |
| BM25 + OpenAI 1536（正式环境） | **63.7** | +3.0 | — |
| `static-256` 纯向量 | 45.3 | −15.4 | −18.4 |
| `static-256` → RAM BM25 重排 | 55.9 | −4.8 [−7.4, −2.2] | −7.8 |
| `a8m` 纯向量 | 53.5 | −7.2 | −10.2 |
| `a8m` → RAM BM25 RRF | 59.2 | −1.4 [−4.5, +1.6] | −4.4 |
| `OpenAI 1536` 纯向量 | 55.0 | −5.7 | −8.7 |
| `OpenAI 1536` → RAM BM25 RRF | 62.0 | +1.3 | −1.7 [−3.7, +0.4] |
| `OpenAI 512` → RAM BM25 RRF | 60.5 | −0.2 | −3.2 |

<figure class="fig">
  <img src="/images/lowres-bench/bench-ndcg-ram-bm25-rerank.svg" width="960" height="460" alt="nDCG@10 实测对比图：纯向量召回对比 RAM BM25 重排/RRF 与现行 BM25 表及正式环境的差距与 95% 置信区间" loading="lazy" />
  <figcaption>图 7 · 向量召回结合内存内 BM25 重排（RAM BM25 RRF）的 nDCG@10 实测：static-256 跃升 +10.6（45.3 → 55.9）、a8m 升至 59.2（与现行 BM25 表差距仅 −1.4 [−4.5, +1.6]）、OpenAI 1536 升至 62.0（超越单用 BM25 表 +1.3，并逼近正式环境 −1.7 [−3.7, +0.4]）。</figcaption>
</figure>

这组 nDCG@10 实测数据清晰展示了两阶段 **RAM BM25 重排 / RRF** 架构的四项核心优点：

1. **大幅拉升纯向量排序质量（+5.7 至 +10.6 nDCG@10）**：纯向量检索虽然具备语义泛化能力，但容易漏掉专有名词、文件名、代码标识符与精确字词锚定（例如 `static-256` 纯向量仅 `45.3`、`a8m` 纯向量 `53.5`、`OpenAI 1536` 纯向量 `55.0`）。在向量召回的 Top-K 候选集上叠加 RAM BM25 重排后，精确字词信号被立刻补回，`static-256` 跃升 `+10.6` 至 `55.9`，`a8m` 提升 `+5.7` 至 `59.2`，`OpenAI 1536` 提升 `+7.0` 至 `62.0`。
2. **统计上逼近甚至超越单独维护的 BM25 表**：`a8m → RAM BM25 RRF` 达到 `59.2`，与现行 BM25 表（`60.7`）差距仅 `−1.4`（95% 置信区间 `[−4.5, +1.6]` 跨过零点）；而 `OpenAI 1536 → RAM BM25 RRF` 更达到 `62.0`，直接**超越**单独维护的现行 BM25 表 `+1.3`，且与正式环境 `BM25 + OpenAI 1536`（`63.7`）相比差距仅为 `−1.7`（95% 置信区间 `[−3.7, +0.4]` 同样跨过零点，统计上已非常接近正式环境水准）。
3. **免除持久化 BM25 索引表与同步负担**：传统混合检索必须维护一套与向量库平行的磁盘 BM25 / FTS 索引表。改用 `Vector Recall -> RAM BM25 RRF` 后，系统只需在内存中对向量召回的少量 Top-K 候选文档即时分词算分并重排——实现**零磁盘索引占用、无写入锁竞争、无多账号分词表迁移与一致性同步痛点**。
4. **低维向量也能稳住表现，显著节省存储**：即使将 `OpenAI` 向量维度从 `1536` 压缩至 `512` 维，搭配 RAM BM25 RRF 后的 `OpenAI 512 → RAM BM25 RRF` 仍能交出 `60.5` 的 nDCG@10（与现行 BM25 表仅差 `−0.2`），在大幅削减向量存储空间与内存占用的同时，依然保住一线排序质量。

### 200 题并排实测：没有重排 vs BM25 重排 vs RRF（含 95% 置信区间）

为了把「**只看第一阶段纯向量**」、「**纯 BM25 重排**」与「**RRF（向量 + BM25）**」的差距拆开来看，我们在 **200 个真实查询**上进行了并排实测（第一阶段向量统一取前 128 个候选，指标为 **nDCG@10**；「没有重排」为纯向量取前 30）：

| 第一阶段向量 | 没有重排（纯向量） | BM25 重排 | RRF（向量 + BM25） | 重排比没重排 | RRF 比没重排 |
| :--- | :---: | :---: | :---: | :---: | :---: |
| `static-256` | 45.3 | **55.9** | 55.5 | +10.6 | +10.2 |
| `a8m`（正式环境） | 53.5 | 56.9 | **59.2** | +3.4 | +5.7 |
| `OpenAI 1536` | 55.0 | 58.7 | **62.0** | +3.7 | +7.0 |

进一步与旧做法做配对比较，括号内为 **95% 置信区间**（区间跨过 `0` 代表两者差距在统计噪声范围内）：

| 系统 | 比旧 BM25 大表（60.7） | 比旧正式环境 OpenAI + BM25 大表（63.7） |
| :--- | :---: | :---: |
| `a8m` 没有重排 | −7.2 [−11.3, −3.1] | −10.2 [−13.7, −6.8] |
| `a8m` BM25 重排 | −3.7 [−6.6, −0.9] | −6.7 [−9.8, −3.6] |
| `a8m` RRF | **−1.4 [−4.5, +1.6]** | −4.4 [−7.0, −1.8] |
| `OpenAI` 没有重排 | −5.7 [−9.8, −1.7] | −8.7 [−11.8, −5.4] |
| `OpenAI` BM25 重排 | **−1.9 [−4.5, +0.6]** | −4.9 [−7.6, −2.2] |
| `OpenAI` RRF | **+1.3 [−2.0, +4.5]** | **−1.7 [−3.7, +0.4]** |

<figure class="fig">
  <img src="/images/lowres-bench/bench-rerank-vs-rrf-ci.svg" width="960" height="480" alt="200 题真实查询（第一阶段向量取前 128 候选）nDCG@10 并排对比图：没有重排、BM25 重排与 RRF（向量 + BM25）及其与旧 BM25 大表（60.7）、旧正式环境（63.7）的 95% 置信区间" loading="lazy" />
  <figcaption>图 8 · 200 题真实查询并排实测（第一阶段向量取前 128 个候选）：纯 BM25 重排即可为 static-256 带来 +10.6 跃升；而对语义能力更强的 a8m 与 OpenAI 1536，RRF（向量 + BM25）分别再比纯 BM25 重排多赢出 +2.3（59.2 vs 56.9）与 +3.3（62.0 vs 58.7），使 a8m RRF 与旧 BM25 大表、OpenAI RRF 与旧正式环境的 95% 置信区间双双跨过 0。</figcaption>
</figure>

为什么 **BM25 重排**与 **BM25 RRF** 对嵌入向量有如此明显的增益？这组并排数据揭示了三层机制：

1. **为轻量向量提供字词精确补救（Lexical Rescue）**：`static-256` 等极轻量静态向量缺乏上下文语义深度，容易在专有名词、型号编号、文件名与精确关键词上失准（纯向量仅 `45.3`）。只要在 Top-128 候选集上用 RAM BM25 重排，字词锚定信号就能立刻补位，带来 `+10.6` 的大幅跃升（`55.9`）；由于 `static-256` 第一阶段排序本身噪声较高，纯 BM25 重排甚至略高于 RRF（`55.5`）。
2. **RRF 在强语义模型上保留第一阶段语义排名，全面胜过纯 BM25 重排**：对于语义表征更强的 `a8m` 与 `OpenAI 1536`，第一阶段向量排名本身包含极高价值的同义泛化与上下文相关性。如果只做纯 BM25 重排，等于丢弃第一阶段向量名次，成绩会停在 `56.9` 与 `58.7`；而 **RRF（向量 + BM25）** 将向量名次与 BM25 名次融合，让「语义理解」与「字词精确匹配」互相补强，使 `a8m` 再比纯 BM25 重排多赢出 `+2.3`（升至 `59.2`，比没有重排高 `+5.7`），`OpenAI 1536` 再多赢出 `+3.3`（升至 `62.0`，比没有重排高 `+7.0`）。
3. **95% 置信区间跨过 0，证明无需持久化 BM25 大表也能达到同等水准**：在统计检验中，95% 置信区间跨过 `0` 代表两组系统的表现差距已落在随机噪声范围内。从表可见，`a8m RRF` 与旧 BM25 大表（`60.7`）的差距为 `−1.4 [−4.5, +1.6]`，`OpenAI BM25 重排` 为 `−1.9 [−4.5, +0.6]`，而 `OpenAI RRF` 不只反超旧 BM25 大表 `+1.3 [−2.0, +4.5]`，连与旧正式环境 `OpenAI + BM25 大表`（`63.7`）的差距也缩小到 `−1.7 [−3.7, +0.4]`。这意味着工程团队完全可以省去磁盘上的持久化 BM25 大表、写入锁与分词同步运维，仅凭「向量召回 Top-128 + 内存即时 BM25 RRF」即可在统计上追平甚至取代传统混合索引。

<p class="mfig-source-note"><strong>原始来源与参考链接汇总：</strong>前篇架构指南 <a href="/zh-hans/blog/2026/12-low-resource-embeddings-2026/">2026 低资源主机嵌入模型实战指南</a>；论文 <a href="https://arxiv.org/abs/2607.25180" target="_blank" rel="noopener">Bekko Embedding: Parameter-Efficient Multilingual Retrieval with Ultra-Compact Encoders</a>；Hugging Face 模型页 <a href="https://huggingface.co/hotchpotch/bekko-static-embedding-v1" target="_blank" rel="noopener">hotchpotch/bekko-static-embedding-v1</a>、<a href="https://huggingface.co/hotchpotch/bekko-embedding-v1-a8m" target="_blank" rel="noopener">hotchpotch/bekko-embedding-v1-a8m</a>、<a href="https://huggingface.co/minishlab/blink-multilingual-64M" target="_blank" rel="noopener">minishlab/blink-multilingual-64M</a>、<a href="https://huggingface.co/minishlab/potion-multilingual-128M" target="_blank" rel="noopener">minishlab/potion-multilingual-128M</a> 与 <a href="https://huggingface.co/intfloat/multilingual-e5-small" target="_blank" rel="noopener">intfloat/multilingual-e5-small</a>。</p>
