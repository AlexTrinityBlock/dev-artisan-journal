---
title: "Hierarchical Navigable Small World (HNSW) 一看就懂：为什么 AI 能在上亿条数据里毫秒找到最像的那一个？"
description: "用高铁换乘与六度分隔的直觉，一次搞懂向量搜索之王 HNSW 的分层跳表结构、启发式选边（Heuristic）、M / efConstruction / ef 三大参数，以及 arXiv:1603.09320 实测数据。"
pubDate: 2026-12-07T14:46:19+01:00
category: "AI Research"
tags: ["HNSW", "Vector Search", "ANN", "hnswlib", "RAG", "Algorithms"]
keywords: ["HNSW", "向量检索", "Vector Search", "近似最近邻搜索", "hnswlib", "向量数据库", "RAG 架构", "嵌入检索", "AI 工程师", "搜索基础设施"]
featured: false
author: "Alex Trinity"
readTime: "10 min read"
cardImage: "./cover.webp"
cardImageAlt: "HNSW 分层可导航小世界图解封面，包含论文 Figure 1 分层搜索示意图"
---

想象一个每天都在发生的场景：你在手机相册里搜“日落海滩”，或者一个企业的 RAG（检索增强生成）知识库收到用户的提问，需要从 **1 亿段文档向量**里找出语义最接近的 5 段。整个过程要在 **1 毫秒**内完成。

如果用最笨的办法——把提问向量和 1 亿条数据逐一计算余弦相似度或欧氏距离（暴力精确搜索），哪怕每条只花几十纳秒，单次查询也要几秒钟；并发一上来，服务器直接卡死。为了让检索快到人类毫无察觉，工程界普遍采用**近似最近邻搜索（ANN, Approximate Nearest Neighbor）**——愿意以极微小、几乎可忽略的召回率代价，换取成百上千倍的速度提升。而在今天的几乎所有主流向量数据库里，站在性能金字塔顶端的算法就是 **HNSW（Hierarchical Navigable Small World，分层可导航小世界）**。

<p class="mfig-source-note"><strong>原始文献与开源实现：</strong> <a href="https://arxiv.org/abs/1603.09320" target="_blank" rel="noopener noreferrer">Efficient and robust approximate nearest neighbor search using Hierarchical Navigable Small World graphs</a>（Yury A. Malkov &amp; Dmitry A. Yashunin, arXiv:1603.09320 · <a href="https://arxiv.org/pdf/1603.09320" target="_blank" rel="noopener noreferrer">PDF 原文</a>）· <a href="https://github.com/nmslib/hnswlib" target="_blank" rel="noopener noreferrer">nmslib/hnswlib</a>（官方 C++ / Python 实现）· <a href="https://milvus.io/docs/zh/hnsw.md" target="_blank" rel="noopener noreferrer">Milvus 官方 HNSW 索引文档</a></p>

## 拆解名字里的 4 个词：零门槛理解 HNSW

HNSW 这个名字听起来像学术论文里的黑话，其实把它拆成 4 个英文单词，每一个都对应一个极其生活化的直觉：

1. **Graph（图）**：把每一条高维向量数据想象成地图上的一个“车站”。如果两个车站代表的语义或特征很相似，就在它们之间连一条线。搜索不再是挨个点名，而是顺着连线在车站之间穿行。
2. **Small World（小世界）**：这就是著名的“六度分隔”理论。哪怕地球上有几十亿人，只要每个人的社交圈里除了身边的邻居，还偶尔认识几个远方城市的朋友（**长程跨区连线**），任意两个人之间往往只需五六次转发就能联系上。
3. **Navigable（可导航）**：有长程连线还不够，你得知道“往哪走”。所谓可导航，是指你不需要一张俯瞰全宇宙的上帝视角地图；只要站在当前车站，看看周围所有相连的邻居，挑选**离终点更近的那个**迈出一步（即**贪婪搜索**），就能一路逼近目标，不会在图里原地打转。
4. **Hierarchical（分层）**：只靠一张单层小世界图（如早期的 NSW 算法），起点附近依然可能密密麻麻连着太多线，搜索初期的路线选择会拖慢速度。HNSW 的天才之处，在于把一维数据结构里的 **Skip List（跳表）** 推广到了高维空间：像极了**“高铁 → 区间车 → 巷弄步行”**的换乘体系。高层只有极少数枢纽站和超长距离快线，负责一脚跨越大半个城市；越往下层车站越密、连线越短，直到最底层（Layer 0）包含全部数据点，负责最后几米的精准定位。

<figure class="mfig-frame"><img src="/images/hnsw-explained/svg01-express-local-analogy.svg" alt="HNSW 分层搜索直觉图解：从高层快线跳跃到第 0 层局部精细搜索" width="960" height="520" loading="eager" /><figcaption>FIG 01 // 高铁换乘类比：先在高层稀疏网络大步跨区（Layer 2 → Layer 1），卡住时降层切换成精密地图，最后在第 0 层完成精准定位。</figcaption></figure>

## 搜索是怎么一步步进行的？从顶层俯冲到底层

当一个查询向量 $q$ 进入 HNSW 索引时，整个查找过程就像用高空卫星先锁住大致区域，再不断放大焦距：

1. **从最高层的唯一入口出发**：HNSW 维护一个固定的全局入口节点（Enter Point），它位于整张图的最顶层（比如 Layer 2）。
2. **高层贪婪快跑（$ef = 1$）**：在除第 0 层以外的所有高层里，算法只做最轻量的贪婪搜索——每次只保留 1 个当前最近节点。站在当前节点，检查它在这一层的所有邻居，如果有比当前节点更接近 $q$ 的，就立刻跳过去；直到所有邻居都比当前节点更远，说明已经到达这一层的**局部极小值（Local Minimum）**。
3. **垂直降层换乘**：在当前层走不动了，并不意味着这就是全网最近的点，只是这一层的“快线站”不够密。算法原地保持在刚才停下的那个节点，直接**下降到下一层**（例如从 Layer 2 降到 Layer 1），把它当作下一层的起点，继续用更密集的连线往前跳。
4. **第 0 层精细排查（使用候选队列 $ef$）**：一路降到包含所有数据点的第 0 层后，算法不再只盯 1 个点，而是打开一个容量为 `ef` 的**动态候选优先级队列**。它会同时探索多个有潜力的路径，把沿途遇到的节点按距离排好队，不断从队头取出未访问的最近节点去扩展邻居，直到队列里剩下的最远候选点也无法被超越，最后输出最接近 $q$ 的 $k$ 个结果。

<figure class="mfig-frame"><img src="/images/hnsw-explained/fig01-hnsw-layers.avif" alt="Malkov & Yashunin 论文 Figure 1：HNSW 多层搜索路径示意" width="367" height="374" loading="lazy" /><figcaption>FIG 02 // 论文原图（Figure 1）：搜索从最上层的红色起点出发，沿红色箭头贪婪逼近绿色查询点，每到局部极小值就垂直降往下一层（图源：arXiv:1603.09320）。</figcaption></figure>

## 图是怎么建出来的？以及“孤岛陷阱”与启发式选边

理解了怎么搜，再来看看这座多层立体交通网是怎么“修路”的。HNSW 是**增量构建**的——数据一条一条插进来，每插入一个新节点 $q$，都要完成两件事：**定楼层**和**连邻居**。

### 1. 指数衰减的楼层抽签

并不是每个节点都能上顶层。新节点 $q$ 的最高楼层 $l$ 由一个带指数衰减的概率公式随机抽签决定：

$$l = \lfloor -\ln(\text{uniform}(0, 1)) \cdot m_L \rfloor$$

其中 $m_L$ 是层高归一化因子。论文推荐将 $m_L$ 设为 $1 / \ln(M)$（$M$ 为每层最大连边数）。这个公式保证了：绝大多数节点只待在最底层的 Layer 0，只有约 $1/M$ 的节点能进到 Layer 1，约 $1/M^2$ 的节点能进到 Layer 2……就像城市里社区小巷密布，而高铁枢纽屈指可数，从而天然形成清晰的层级金字塔。

定好最高层 $l$ 后，新节点会先从最高层开始做一次刚才讲的“高层贪婪搜索”，一直找到第 $l$ 层的最近邻区域，然后从第 $l$ 层到第 0 层，逐层用候选队列（规模由构建参数 `efConstruction` 控制）挑出候选邻居并建立双向连接。

### 2. “只连最近邻居”的孤岛陷阱

到了这里，一个看似理所当然的问题出现了：既然在某层找到了很多候选邻居，为什么不直接挑**距离最近的 $M$ 个点**连起来完事（即论文中的 `SELECT-NEIGHBORS-SIMPLE`）？

如果数据分布得比较均匀，这样做没问题；但真实世界的数据（比如商品图片、新闻段落）往往是**高度聚簇（Clustered）**的——相似的东西扎堆在一起，簇与簇之间隔着一条鸿沟。假设新节点插在 Cluster 1 的边缘，它周围全都是 Cluster 1 里的密密麻麻的邻居。如果只连最近的 $M$ 个点，所有名额都会被 Cluster 1 内部耗光，导致整个 Cluster 1 变成一座**信息孤岛**，搜索算法一旦从 Cluster 2 走过来，根本找不到跨过鸿沟的桥梁！

为了解决这个问题，Malkov 与 Yashunin 提出了核心的**启发式选边算法（`SELECT-NEIGHBORS-HEURISTIC`）**：

- 它按距离从近到远依次考察候选节点 $e$；
- 只有当 **$e$ 到新节点 $q$ 的距离，比 $e$ 到“已选中的任意邻居 $r$”的距离更近**时，才保留连向 $e$ 的边；
- 换句话说，如果某个方向上已经选过一个代表节点 $r$ 了，其他挤在 $r$ 旁边的冗余近邻就会被跳过，从而把宝贵的 $M$ 个连边名额省下来，留给位于另一侧甚至另一个聚类（Cluster 2）里的跨区桥梁节点 $e_2$。

<figure class="mfig-frame"><img src="/images/hnsw-explained/fig02-neighbor-heuristic.avif" alt="Malkov & Yashunin 论文 Figure 2：启发式选边跨聚类连线示意" width="382" height="380" loading="lazy" /><figcaption>FIG 03 // 论文原图（Figure 2）：新插入节点位于 Cluster 1 边界，若只连最近邻居会形成孤岛；启发式算法刻意保留连向 Cluster 2 节点 <em>e</em><sub>2</sub> 的跨区桥梁（图源：arXiv:1603.09320）。</figcaption></figure>

## 工程实战必知的 3 个核心参数与生产配置（`hnswlib` &amp; Milvus）

在实际使用 `hnswlib` 或配置 Milvus、Qdrant、pgvector 等向量数据库时，你几乎一定会遇到下面这三个最关键的旋钮（参考 `hnswlib` 官方 `ALGO_PARAMS.md` 与 [Milvus 官方 HNSW 文档](https://milvus.io/docs/zh/hnsw.md)）：

<figure class="mfig-frame"><img src="/images/hnsw-explained/fig05-milvus-hnsw.avif" alt="Milvus 官方 HNSW 图解：展示 Layer 2 到 Layer 0 的入口点、局部极小值、M=5 边数上限与第 0 层 ef 搜索广度" width="1080" height="716" loading="lazy" /><figcaption>FIG 04 // Milvus 官方 HNSW 图解：直观呈现顶层 Entry point 贪婪前进至 Local minimum、逐层降落，以及 <em>M</em>（单节点最大连边数）与 <em>ef</em>（第 0 层搜索广度圆圈）的几何意义（图源：<a href="https://milvus.io/docs/zh/hnsw.md" target="_blank" rel="noopener noreferrer">Milvus HNSW 文档</a>）。</figcaption></figure>

| 参数名称 | 作用阶段 | 直观含义与调节影响 | `hnswlib` 常见取值 | Milvus 生产范围、默认值与推荐区间 |
| :--- | :--- | :--- | :--- | :--- |
| **`M`** | 建库阶段 | 每个节点在每层最多建立的双向连接数（第 0 层上限为 `2 * M`）。`M` 越大，路网越稠密，高维数据召回率越高，但**内存占用和建库耗时成倍增加**。 | `16` ~ `48`（低维或内存敏感可取 `12`–`16`，高维常取 `32`–`64`） | 取值范围 `[2, 2048]`，默认值 **`30`**，推荐区间 **`[5, 100]`** |
| **`efConstruction`** | 建库阶段 | 插入节点寻找邻居时，动态候选队列的大小。调大它可以显著提升图的质量和最终召回上限，**只拖慢建库时间，不增加内存占用**。 | `100` ~ `400`（通常建议至少为 `M` 的数倍，常见默认 `200`） | 取值范围 `[1, int_max]`，默认值 **`360`**，推荐区间 **`[50, 500]`** |
| **`ef`** | 查询阶段 | 仅作用于第 0 层的动态候选队列大小（必须 ≥ 返回条数 `K`）。**查询时可随时动态调整，无需重建索引**；`ef` 越大越准，但单次查询耗时线性上升。 | `50` ~ `200`（按延迟预算与召回目标现场微调） | 取值范围 `[1, int_max]`，默认值 **`max(limit, 16)`**（kNN）/ **`512`**（范围搜索），推荐区间 **`[K, 10K]`** |

用官方 Python 库 `hnswlib` 搭建一个可运行的高速向量索引，核心代码只需要短短几行：

```python
import hnswlib
import numpy as np

dim, num_elements = 128, 10000
data = np.float32(np.random.random((num_elements, dim)))

# 1. 初始化 L2 距离空间并建图（设定 M 与 ef_construction）
index = hnswlib.Index(space="l2", dim=dim)
index.init_index(max_elements=num_elements, ef_construction=200, M=16)
index.add_items(data)

# 2. 设定查询时的探索宽度 ef，毫秒级检索最近的 5 个邻居
index.set_ef(50)
labels, distances = index.knn_query(data[:1], k=5)
```

而在生产级向量数据库 **Milvus**（`pymilvus` 的 `MilvusClient`）中，建表后通常通过 `prepare_index_params()` 配置 `index_type="HNSW"`，并在查询阶段直接通过 `search_params` 动态微调 `ef`：

```python
from pymilvus import MilvusClient

client = MilvusClient("http://localhost:19530")
index_params = client.prepare_index_params()
index_params.add_index(
    field_name="vector",
    index_type="HNSW",
    metric_type="L2",
    params={"M": 30, "efConstruction": 360},
)
client.create_index(collection_name="docs", index_params=index_params)

# 查询时可自由调整 ef（仅作用于第 0 层，无需重建索引）
res = client.search(
    collection_name="docs",
    data=[query_vec],
    limit=5,
    search_params={"params": {"ef": 10}},
)
```

> **Milvus 官方调优建议：** 评估 HNSW 精度时，可以先用暴力精确检索（`FLAT` 索引）跑出一批基准结果作为真值（Ground Truth），再在不重建 HNSW 索引的前提下，通过 `search_params` 逐步扫描不同的 `ef` 取值并对比召回率（Recall）与延迟曲线，从而低成本锁定最适合当前业务的 `ef` 甜点值。

## 真实基准测试与工程权衡

口说无凭，来看看原论文（arXiv:1603.09320）在标准数据集上的实测表现。

在经典的 **SIFT 1M**（100 万条 128 维图像特征向量）与 **GloVe 1.2M**（120 万条 100 维词向量）测试中，HNSW 在 **95%–99% 极高召回率区间**把当时主流的树方法（Annoy、FLANN）和单层图（SW-graph）远远甩在身后——同等召回率下，每秒查询量（QPS）领先一个数量级，同时保持极低的延迟方差。

<figure class="mfig-frame"><img src="/images/hnsw-explained/fig03-recall-benchmarks.avif" alt="Malkov & Yashunin 论文 Figure 13：SIFT 1M 与 GloVe 1.2M 召回率与 QPS 对比" width="973" height="542" loading="lazy" /><figcaption>FIG 05 // 论文原图（Figure 13）：在 SIFT 1M 与 GloVe 1.2M 数据集上，HNSW 在 0.90–0.99 高召回率区间仍保持领先的吞吐量（QPS），曲线越靠右上角代表性能越强（图源：arXiv:1603.09320）。</figcaption></figure>

更令人印象深刻的是超大规模扩展能力。论文将 HNSW 推向 **2 亿条 SIFT 向量（200M SIFT）**，并与当时以压缩见长的 **Faiss IVF-PQ**（乘积量化）对比：

- **构建速度**：HNSW（$M = 8, efConstruction = 100$）仅用 **42 分钟**就完成了 2 亿条向量的建图，而 Faiss PQ（`IVF262144_PQ32`）需要 **5.6 小时**；
- **查询延迟与复杂度**：得益于分层跳表结构，HNSW 的查询复杂度保持在近似 $O(\log N)$ 的优雅对数级扩展，单次查询稳定在亚毫秒级；
- **内存代价（最大的权衡）**：HNSW 2 亿级全内存索引占用了 **64 GB RAM**（因为既要存原始向量，又要存每层图邻接表），而经过有损量化压缩的 Faiss PQ 仅占用 **23.5–30 GB RAM**。

<figure class="mfig-frame"><img src="/images/hnsw-explained/fig04-faiss-200m-scaling.avif" alt="Malkov & Yashunin 论文 Figure 15：2 亿条 SIFT 向量上 HNSW 与 Faiss PQ 对比" width="456" height="368" loading="lazy" /><figcaption>FIG 06 // 论文原图（Figure 15）：在 2 亿条 SIFT 向量规模下，HNSW 在高召回率区间展现出极高的查询效率与稳定的对数级扩展性（图源：arXiv:1603.09320）。</figcaption></figure>

这也引出了工程选型时必须看清的三个现实权衡：

1. **内存占用是硬约束**：HNSW 速度快的前提是图结构与向量常驻内存。如果数据量大到内存放不下，现代向量数据库（如 Qdrant、Milvus、Weaviate、pgvector、Faiss）通常会把 **HNSW + 标量量化（SQ8 / Int8）或二值量化（BQ）** 结合使用，用极小的精度折损把内存砍掉 75% 以上。
2. **不支持直接物理删点**：由于每个节点都承担着跨区导航的“桥梁”职责，直接从图里删掉一个节点可能会把别人的路径扯断。因此在 `hnswlib` 中，删除采用的是**软删除（`mark_deleted`）**——先打上删除标记、搜索时跳过它；后续插入新数据时通过 `replace_deleted=True` 复用空位，或者定期在后台重建索引。
3. **为什么它是向量数据库的默认引擎**：除了不用训练聚类中心（即插即用、天然支持流式写入），HNSW 在“高精度召回”与“亚毫秒低延迟”之间几乎没有短板。只要你的核心诉求是快和准，HNSW 依然是目前最稳妥的默认答案。

<p class="mfig-source-note"><strong>参考与延伸阅读：</strong> <a href="https://arxiv.org/abs/1603.09320" target="_blank" rel="noopener noreferrer">Efficient and robust approximate nearest neighbor search using Hierarchical Navigable Small World graphs</a>（arXiv 摘要页）· <a href="https://arxiv.org/pdf/1603.09320" target="_blank" rel="noopener noreferrer">arXiv:1603.09320 PDF 全文</a> · <a href="https://github.com/nmslib/hnswlib" target="_blank" rel="noopener noreferrer">nmslib/hnswlib GitHub 仓库</a> · <a href="https://github.com/nmslib/hnswlib/blob/master/ALGO_PARAMS.md" target="_blank" rel="noopener noreferrer">hnswlib 官方参数调优指南（ALGO_PARAMS.md）</a> · <a href="https://milvus.io/docs/zh/hnsw.md" target="_blank" rel="noopener noreferrer">Milvus HNSW 文档（中文）</a> · <a href="https://milvus.io/docs/hnsw.md" target="_blank" rel="noopener noreferrer">Milvus HNSW Docs (EN)</a></p>
